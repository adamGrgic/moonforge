//! What is asked of the server, and who may ask it. It listens on this machine alone; a page of another site, or a name of the
//! web pointed here, is refused; and the app's own page is let in by a link that works once.

use std::collections::HashMap;
use std::fs;
use std::io::{self, Write};
use std::net::{Ipv4Addr, TcpListener, TcpStream};
use std::path::PathBuf;
use std::sync::mpsc::RecvTimeoutError;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use serde_json::{Value, json};

use crate::agent::Agent;
use crate::client::Refused;
use crate::code::Code;
use crate::engine::keep;
use crate::http::{self, Answer, Request};
use crate::kept::Kept;
use crate::{page, same, secret};

/// How long a link may wait to be opened, and how many pages are kept signed in.
const LINK_LASTS: Duration = Duration::from_secs(120);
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
    /// What the command line proves itself with: whoever can read the folder.
    secret: String,
    links: Mutex<HashMap<String, Instant>>,
    pages: Mutex<Vec<String>>,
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
        Ok((
            Arc::new(Self {
                port,
                id: id.into(),
                app,
                data,
                kept,
                agent,
                secret: proof,
                links: Mutex::default(),
                pages: Mutex::new(pages),
            }),
            listener,
        ))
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
            return Answer::refused(403, Code::AskedFromElsewhere, "This is asked from somewhere else.").send(stream);
        }
        let path = request.path.split('?').next().unwrap_or_default();
        if path == "/api/ask/events" && request.method == "GET" && self.signed(&request) {
            return self.events(stream);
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
    fn ours(&self, request: &Request) -> bool {
        let names = [format!("127.0.0.1:{}", self.port), format!("localhost:{}", self.port)];
        request.header("host").is_some_and(|host| names.iter().any(|one| one == host))
            && request.header("origin").is_none_or(|from| names.iter().any(|one| from == format!("http://{one}")))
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
        request.method == "POST" && request.header("x-secret").is_some_and(|said| same(said, &self.secret))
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
                let once = secret();
                let mut links = self.links.lock().expect("links lock");
                links.retain(|_, made| made.elapsed() < LINK_LASTS);
                links.insert(once.clone(), Instant::now());
                return Ok(Answer::json(&json!({ "link": format!("http://127.0.0.1:{}/#once={once}", self.port) })));
            }
            ("POST", "/api/enter") => {
                let once = body()["once"].as_str().unwrap_or_default().to_string();
                if self.links.lock().expect("links lock").remove(&once).is_none_or(|made| made.elapsed() >= LINK_LASTS)
                {
                    return Ok(Answer::refused(
                        403,
                        Code::LinkUsed,
                        "That link was used already, or is too old. Open the app again.",
                    ));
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
        if !self.signed(request) {
            return Ok(Answer::refused(401, Code::SignedOut, "Nobody is signed in here."));
        }
        // The app's project a chat is of, said after the path.
        let project = request.path.split_once("?in=").map_or("", |(_, one)| one);
        let failed = |error: io::Error| {
            let code = if error.kind() == io::ErrorKind::InvalidInput { Code::AskedWrongly } else { Code::NotKept };
            Refused::new(code, error.to_string())
        };
        Ok(Answer::json(&match (method, path) {
            ("GET", "/api/kept") => self.kept.all().map_err(failed)?,
            ("PUT", _) if path.starts_with("/api/kept/") => {
                self.kept.write(&path["/api/kept/".len()..], &request.text()).map(|()| json!({})).map_err(failed)?
            }
            ("POST", "/api/show") => self.agent.place(request.text()),
            ("GET", "/api/ask") => self.agent.look(project)?,
            ("POST", "/api/ask/connect") => {
                let said = body();
                self.agent.connect(
                    project,
                    said["program"].as_str().unwrap_or_default(),
                    said["told"].as_str().unwrap_or_default(),
                )?
            }
            ("POST", "/api/ask/invite") => self.agent.invite(project, &request.text())?,
            ("POST", "/api/ask/leave") => self.agent.leave()?,
            ("POST", "/api/ask/say") => self.agent.say(project, &request.text())?,
            ("PUT", "/api/ask/screen") => self.agent.screen(project, &request.text())?,
            ("POST", _) if path.starts_with("/api/ask/show/") => self.agent.show(&path["/api/ask/show/".len()..])?,
            ("GET", _) if path.starts_with("/api/ask/read/") => self.agent.read(&path["/api/ask/read/".len()..])?,
            _ => return Ok(Answer::refused(404, Code::NotThere, "There is nothing here by that name.")),
        }))
    }

    /// The stream a page follows, a word now and then so that one that has gone is noticed.
    fn events(&self, mut stream: &TcpStream) -> io::Result<()> {
        let from = self.agent.hear();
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
