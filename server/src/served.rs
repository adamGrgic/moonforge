//! What is asked of the server, and who may ask it. It listens on this machine alone; a page of another site, or a name of the
//! web pointed here, is refused; and the app's own page is let in by a link that works once.

use std::collections::HashMap;
use std::fs;
use std::io::{self, Read, Write};
use std::net::{Ipv4Addr, TcpListener, TcpStream};
use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::sync::mpsc::{Receiver, RecvTimeoutError, channel};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use serde_json::{Value, json};

use crate::agent::Agent;
use crate::client::Refused;
use crate::code::Code;
use crate::door::{self, Door};
use crate::engine::keep;
use crate::graphics::Graphics;
use crate::http::{self, Answer, Request};
use crate::kept::Kept;
use crate::packs::Packs;
use crate::runners;
use crate::windows::Window;
use crate::{page, reach, same, secret};

/// How long a link may wait to be opened, and how many pages are kept signed in. One at a name of the person's own (`reach`) is
/// for another device of theirs, which has no command line: it is made here and sent there, so it waits longer, and still works once.
const LINK_LASTS: Duration = Duration::from_secs(120);
const LINK_ELSEWHERE_LASTS: Duration = Duration::from_secs(600);
const MOST_PAGES: usize = 20;

/// A page an agent made: it runs, and reaches nothing at all.
const MADE_POLICY: &str = "sandbox allow-scripts; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; frame-ancestors 'self'";

pub struct Server {
    pub port: u16,
    id: String,
    app: PathBuf,
    data: PathBuf,
    kept: Kept,
    pub agent: Arc<Agent>,
    /// The app's MCP door over HTTP, for an app that connects by an address alone.
    pub door: Door,
    /// What opens another window on this machine, or its browser; none where nobody said.
    opens: Option<PathBuf>,
    /// What the command line proves itself with: whoever can read the folder.
    secret: String,
    /// Each link not yet used, with when it was made and how long it waits.
    links: Mutex<HashMap<String, (Instant, Duration)>>,
    pages: Mutex<Vec<String>>,
    /// The machine's graphics card, as its driver says it.
    graphics: Graphics,
    /// What a lesson needs that the app does not carry, fetched at the person's press.
    packs: Arc<Packs>,
}

type Said = Result<Answer, Refused>;

impl Server {
    /// Takes the address before anything else, so that of two started at once one ends and has changed nothing.
    pub fn open(
        id: &str,
        app: PathBuf,
        data: PathBuf,
        port: u16,
        agent: Arc<Agent>,
        opens: Option<PathBuf>,
    ) -> io::Result<(Arc<Self>, TcpListener)> {
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, port))?;
        let port = listener.local_addr()?.port();
        fs::create_dir_all(&data)?;
        #[cfg(unix)]
        fs::set_permissions(&data, std::os::unix::fs::PermissionsExt::from_mode(0o700))?;
        let proof = secret();
        keep(&data.join("secret"), &proof)?;
        let pages = fs::read_to_string(data.join("pages")).unwrap_or_default().lines().map(str::to_string).collect();
        let kept = Kept::open(data.join("kept"))?;
        let door = Door::new(data.join("door-secret"), agent.said_over_mcp());
        let starting = agent.clone();
        door.starts_with(Box::new(move |app, fresh| starting.door(app, fresh)));
        let renewed = agent.clone();
        let packs = Packs::new(app.join("packs"), data.join("packs"), move || renewed.renew());
        Ok((
            Arc::new(Self {
                port,
                id: id.into(),
                app,
                data,
                kept,
                agent,
                door,
                opens,
                secret: proof,
                links: Mutex::default(),
                pages: Mutex::new(pages),
                graphics: Graphics::here(),
                packs,
            }),
            listener,
        ))
    }

    /// What any page keeps, as it is kept.
    pub fn kept_hears(&self) -> Receiver<String> {
        self.kept.hear()
    }

    /// Answers until it is told to stop.
    pub fn serve(self: &Arc<Self>, listener: &TcpListener) {
        for stream in listener.incoming().flatten() {
            let this = self.clone();
            std::thread::spawn(move || {
                let _ = this.answer(&stream);
            });
        }
    }

    fn answer(&self, stream: &TcpStream) -> io::Result<()> {
        let request = match http::read(stream) {
            Ok(Some(request)) => request,
            Ok(None) => return Ok(()),
            Err(error) if error.kind() == io::ErrorKind::InvalidData => {
                return Answer::refused(400, Code::AskedWrongly, &error.to_string()).send(stream);
            }
            Err(error) => return Err(error),
        };
        if !self.ours(&request) {
            return Answer::refused(403, Code::AskedFromElsewhere, &self.elsewhere(&request)).send(stream);
        }
        let path = request.path.split('?').next().unwrap_or_default();
        // Asked by an app on this machine with the door's secret, and by its name here (`ours`), never by a page of another site.
        if path == door::PATH {
            return self.door.answer(&request).send(stream);
        }
        if path == "/api/ask/events" && request.method == "GET" && self.signed(&request) {
            return Self::events(stream, &self.agent.hear());
        }
        if path == "/api/kept/events" && request.method == "GET" && self.signed(&request) {
            return Self::events(stream, &self.kept.hear());
        }
        if path == "/api/stop" && self.proved(&request) {
            self.agent.stop();
            Answer::json(&json!({ "stopped": true })).send(stream)?;
            std::process::exit(0);
        }
        let said = self.route(&request, path).unwrap_or_else(|refused| {
            Answer::refused(if refused.code == Code::AskedWrongly { 400 } else { 409 }, refused.code, &refused.says)
        });
        said.send(stream)
    }

    /// Whether it is asked by its own name, and from its own page where a page says which it is.
    /// Asked at this machine's own address, or at a name the person listed (`reach`), and by a page of that same address.
    fn ours(&self, request: &Request) -> bool {
        let names = [format!("127.0.0.1:{}", self.port), format!("localhost:{}", self.port)];
        let Some(host) = request.header("host") else { return false };
        if names.iter().any(|one| one == host) {
            return request.header("origin").is_none_or(|from| names.iter().any(|one| from == format!("http://{one}")));
        }
        // A name the person listed, reached through what serves it to them over https: a page of that name alone, or none.
        reach::answers(&self.data, host)
            && request
                .header("origin")
                .is_none_or(|from| reach::name(host).is_ok_and(|one| from == format!("https://{one}")))
    }

    /// Why a request was refused, and what to run where it was asked at a name of the person's own.
    fn elsewhere(&self, request: &Request) -> String {
        match request.header("host").map(reach::name) {
            Some(Ok(host)) if !reach::answers(&self.data, &host) => format!(
                "This is asked from somewhere else. To open Moonforge at {host}, list that name on the machine it runs on: ./moonforge reach add {host}"
            ),
            _ => "This is asked from somewhere else.".into(),
        }
    }

    fn cookie(&self) -> String {
        // A browser keeps cookies by the machine's name and not by the port, so the port is in this one's.
        format!("{}-{}", self.id, self.port)
    }

    fn signed(&self, request: &Request) -> bool {
        let Some(had) = request.cookie(&self.cookie()) else { return false };
        self.pages.lock().expect("pages lock").iter().any(|one| same(one, had))
    }

    fn proved(&self, request: &Request) -> bool {
        request.method == "POST" && self.vouched(request)
    }

    /// Whether it says the folder's secret, as the command line does: whoever can read the folder.
    fn vouched(&self, request: &Request) -> bool {
        request.header("x-secret").is_some_and(|said| same(said, &self.secret))
    }

    fn route(&self, request: &Request, path: &str) -> Said {
        let body = || serde_json::from_slice::<Value>(&request.body).unwrap_or_default();
        let method = request.method.as_str();
        if !path.starts_with("/api/") {
            return Ok(match (method, path.strip_prefix("/made/")) {
                ("GET", Some(at)) => self.agent.made(at).map_or_else(
                    || Answer::refused(404, Code::NotThere, "That page is not shown any more."),
                    |html| {
                        Answer::new(200, "text/html; charset=utf-8", html)
                            .with("content-security-policy", MADE_POLICY)
                            .with("cache-control", "no-store")
                    },
                ),
                ("GET", None) => page::answer(&self.app, path),
                _ => Answer::refused(404, Code::NotThere, "There is nothing here by that name."),
            });
        }
        match (method, path) {
            ("POST", "/api/link") if self.proved(request) => {
                // At a name of the person's own where one is said, which must be listed: a link opens only where it is let in.
                let (at, lasts) = match body()["at"].as_str().filter(|one| !one.trim().is_empty()).map(reach::name) {
                    None => (format!("http://127.0.0.1:{}", self.port), LINK_LASTS),
                    Some(Ok(at)) if reach::answers(&self.data, &at) => (format!("https://{at}"), LINK_ELSEWHERE_LASTS),
                    Some(Ok(at)) => {
                        return Ok(Answer::refused(
                            400,
                            Code::NotReachedThere,
                            &format!(
                                "Moonforge was not told it is reached at {at}. List it first: ./moonforge reach add {at}"
                            ),
                        ));
                    }
                    Some(Err(says)) => return Ok(Answer::refused(400, Code::NotReachedThere, &says)),
                };
                let once = secret();
                let mut links = self.links.lock().expect("links lock");
                links.retain(|_, (made, lasts)| made.elapsed() < *lasts);
                links.insert(once.clone(), (Instant::now(), lasts));
                return Ok(Answer::json(&json!({ "link": format!("{at}/#once={once}") })));
            }
            ("POST", "/api/enter") => {
                let once = body()["once"].as_str().unwrap_or_default().to_string();
                if self
                    .links
                    .lock()
                    .expect("links lock")
                    .remove(&once)
                    .is_none_or(|(made, lasts)| made.elapsed() >= lasts)
                {
                    return Ok(Answer::refused(
                        403,
                        Code::LinkUsed,
                        "That link was used already, or is too old. Open the app again.",
                    ));
                }
                // One that is signed in already stays who it is: each window that is opened comes with a link.
                if self.signed(request) {
                    return Ok(Answer::json(&json!({ "in": true })));
                }
                let key = secret();
                let mut pages = self.pages.lock().expect("pages lock");
                pages.push(key.clone());
                let over = pages.len().saturating_sub(MOST_PAGES);
                pages.drain(..over);
                let _ = keep(&self.data.join("pages"), &pages.join("\n"));
                return Ok(Answer::json(&json!({ "in": true })).with(
                    "set-cookie",
                    format!("{}={key}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000", self.cookie()),
                ));
            }
            ("GET", "/api/app") => {
                return Ok(Answer::json(
                    &json!({ "app": self.id, "in": self.signed(request), "agent": self.signed(request) && self.agent.used() }),
                ));
            }
            _ => {}
        }
        // What is kept is read and written by the command line too (`./moonforge do`), by the folder's secret: it signs in no page, so
        // the person's own pages are never pushed out of those kept signed in.
        let kept = path == "/api/kept" || path.starts_with("/api/kept/");
        if !self.signed(request) && !(kept && self.vouched(request)) {
            return Ok(Answer::refused(401, Code::SignedOut, "Nobody is signed in here."));
        }
        // The app's project a chat is of, said after the path.
        let project = request.path.split_once("?in=").map_or("", |(_, one)| one);
        let window = Window {
            page: request.header("x-page").unwrap_or_default(),
            is_panel: request.header("x-panel").is_some(),
        };
        let failed = |error: io::Error| {
            let code = if error.kind() == io::ErrorKind::InvalidInput { Code::AskedWrongly } else { Code::NotKept };
            Refused::new(code, error.to_string())
        };
        Ok(Answer::json(&match (method, path) {
            ("GET", "/api/kept") => self.kept.all().map_err(failed)?,
            ("PUT", _) if path.starts_with("/api/kept/") => {
                let by = request.header("x-page").unwrap_or_default();
                let from = request.header("x-from");
                match self.kept.write(&path["/api/kept/".len()..], &request.text(), by, from).map_err(failed)? {
                    None => json!({ "written": true }),
                    Some(there) => json!({ "written": false, "there": there }),
                }
            }
            ("POST", "/api/see") => {
                let said = body();
                self.see(said["panel"].as_str().unwrap_or_default(), said["in"].as_str().unwrap_or_default())?
            }
            ("POST", "/api/show") => self.agent.place(request.text()),
            ("GET", "/api/ask") => self.agent.look(project)?,
            ("POST", "/api/ask/check") => self.agent.check(project)?,
            ("POST", "/api/ask/connect") => {
                let said = body();
                self.agent.connect(
                    project,
                    said["program"].as_str().unwrap_or_default(),
                    said["told"].as_str().unwrap_or_default(),
                    // An app of the person's that came in through the door is let go: the door is shut behind it.
                    || self.door.end(),
                )?
            }
            ("POST", "/api/ask/ahead") => self.agent.ahead()?,
            ("POST", "/api/ask/invite") => self.agent.invite(project, &request.text())?,
            ("POST", "/api/ask/model") => self.agent.choose_model(body()["model"].as_str().unwrap_or_default())?,
            ("GET", "/api/graphics") => self.graphics.read(),
            ("GET", "/api/packs") => self.packs.list(),
            ("POST", "/api/packs/install") => {
                let said = body();
                self.packs.install(said["id"].as_str().unwrap_or_default(), said["accepted"] == true)?
            }
            ("POST", "/api/packs/remove") => self.packs.remove(body()["id"].as_str().unwrap_or_default())?,
            ("GET", "/api/run") => self.agent.runs()?,
            ("POST", "/api/run") => self.agent.run(&body())?,
            ("POST", "/api/ask/door") => {
                self.agent.ready_door(project, &request.text())?;
                let secret = self.door.open().map_err(failed)?;
                let url = format!("http://127.0.0.1:{}{}", self.port, door::PATH);
                let lines = runners::mcp_lines(self.agent.runners(), &self.id, &url, &secret);
                json!({ "url": url, "secret": secret, "name": self.id, "title": self.agent.title(), "lines": lines })
            }
            ("POST", "/api/ask/leave") => {
                // The door is shut first, whether or not its Mythwright answers.
                self.door.end();
                self.agent.leave()?
            }
            ("POST", "/api/ask/say") => self.agent.say(project, &request.text())?,
            ("PUT", "/api/ask/screen") => {
                self.agent.screen(project, &request.text(), window, request.header("x-yields").is_some())?
            }
            ("POST", "/api/ask/act") => json!({ "yours": self.agent.takes(&request.text(), window) }),
            ("POST", _) if path.starts_with("/api/ask/show/") => self.agent.show(&path["/api/ask/show/".len()..])?,
            ("GET", _) if path.starts_with("/api/ask/read/") => self.agent.read(&path["/api/ask/read/".len()..])?,
            _ => return Ok(Answer::refused(404, Code::NotThere, "There is nothing here by that name.")),
        }))
    }

    /// Opens one panel in a window of its own or in the browser, by the program this was started with. It is held for as long as the
    /// window is open, and one that ends at once with an error did not open.
    fn see(&self, panel: &str, way: &str) -> Result<Value, Refused> {
        if !(1..=24).contains(&panel.len())
            || !panel.bytes().all(|one| one.is_ascii_lowercase())
            || !["window", "browser"].contains(&way)
        {
            return Err(Refused::new(Code::AskedWrongly, "That names no panel, or no way to open one."));
        }
        let broke = |says: String| Refused::new(Code::NotOpened, says);
        let opens = self.opens.as_ref().ok_or_else(|| broke("This server opens no windows.".into()))?;
        let mut child = Command::new(opens)
            .args(["see", way, panel])
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|error| broke(error.to_string()))?;
        let mut said = child.stderr.take();
        let (to, from) = channel();
        std::thread::spawn(move || {
            let mut words = String::new();
            if let Some(said) = said.as_mut() {
                let _ = said.take(2000).read_to_string(&mut words);
            }
            let _ = to.send((child.wait().is_ok_and(|one| one.success()), words));
        });
        match from.recv_timeout(Duration::from_millis(1500)) {
            Ok((false, words)) => {
                Err(broke(words.trim().lines().last().unwrap_or("It ended, and said nothing.").to_string()))
            }
            _ => Ok(json!({})),
        }
    }

    /// The stream a page follows, a word now and then so that one that has gone is noticed.
    fn events(mut stream: &TcpStream, from: &Receiver<String>) -> io::Result<()> {
        http::stream(stream)?;
        stream.write_all(b": here\n\n")?;
        loop {
            match from.recv_timeout(Duration::from_secs(20)) {
                Ok(line) => stream.write_all(format!("data: {line}\n\n").as_bytes())?,
                Err(RecvTimeoutError::Timeout) => stream.write_all(b": still here\n\n")?,
                Err(RecvTimeoutError::Disconnected) => return Ok(()),
            }
        }
    }
}
