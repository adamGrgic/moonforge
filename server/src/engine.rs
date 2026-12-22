//! The Mythwright that runs the app's agent: one of the app's own, in a folder of its own, at an address nobody else is told.
//! Started when an agent is first wanted and never before, so that the app is whole without it.

use std::fs;
use std::net::{Ipv4Addr, TcpListener};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};

use serde_json::{Value, json};

use crate::client::{self, Refused};
use crate::code::Code;

const STARTS_WITHIN: Duration = Duration::from_secs(30);

#[derive(Clone, Debug)]
pub struct Way {
    pub port: u16,
    pub token: String,
}

pub struct Engine {
    program: PathBuf,
    folder: PathBuf,
    /// The app's id, which names its key, and what that key may do.
    id: String,
    scopes: Vec<String>,
    /// Said to it as it starts, after its own: a program of the person's own for the agent, for one.
    more: Vec<String>,
    up: Mutex<Option<(Way, Option<Child>)>>,
    /// Told to stop: whoever still asks for it as the app ends does not start it again.
    over: AtomicBool,
}

fn broke(says: impl std::fmt::Display) -> Refused {
    Refused::new(Code::DidNotStart, format!("The Mythwright that runs the agent could not be started: {says}"))
}

impl Engine {
    pub fn new(program: PathBuf, folder: PathBuf, id: &str, scopes: &[String], more: Vec<String>) -> Self {
        Self {
            program,
            folder,
            id: id.into(),
            scopes: scopes.to_vec(),
            more,
            up: Mutex::new(None),
            over: AtomicBool::new(false),
        }
    }

    /// Whether it was ever wanted here: then an agent may be waiting in it.
    pub fn used(&self) -> bool {
        self.folder.join("data").is_dir()
    }

    /// The way to it, started where it is not running.
    pub fn up(&self) -> Result<Way, Refused> {
        let mut up = self.up.lock().expect("engine lock");
        if self.over.load(Ordering::SeqCst) {
            return Err(Refused::new(Code::StartingAgain, "The app is starting again. One moment."));
        }
        if let Some((way, child)) = up.as_mut() {
            if child.as_mut().is_none_or(|one| matches!(one.try_wait(), Ok(None)))
                && client::json(way.port, &way.token, "GET", "/api/me", None).is_ok()
            {
                return Ok(way.clone());
            }
            *up = None;
        }
        let (port, child) = self.start()?;
        let token = self.key(port)?;
        let way = Way { port, token };
        *up = Some((way.clone(), child));
        Ok(way)
    }

    /// Its address, the same each time while nothing else has it: an agent of the person's own finds it there again.
    fn port(&self) -> std::io::Result<u16> {
        let file = self.folder.join("port");
        let kept = fs::read_to_string(&file).ok().and_then(|one| one.trim().parse::<u16>().ok());
        let one = kept
            .and_then(|port| TcpListener::bind((Ipv4Addr::LOCALHOST, port)).ok())
            .map_or_else(|| TcpListener::bind((Ipv4Addr::LOCALHOST, 0)), Ok)?;
        let port = one.local_addr()?.port();
        fs::write(file, port.to_string())?;
        Ok(port)
    }

    /// How the person's own agent runs it: by its short name where that finds this very program, else by where it is.
    pub fn command_word(&self) -> String {
        let here = self.program.canonicalize().ok();
        let named = std::env::var_os("PATH").is_some_and(|path| {
            std::env::split_paths(&path)
                .any(|one| one.join("mw").canonicalize().ok().is_some_and(|one| Some(one) == here))
        });
        if named { "mw".into() } else { format!("'{}'", self.program.display().to_string().replace('\'', "'\\''")) }
    }

    /// The program, with nothing about it that points at another Mythwright or signs in to one.
    fn command(&self) -> Command {
        let mut command = Command::new(&self.program);
        for (name, _) in std::env::vars_os() {
            if name.to_string_lossy().starts_with("MW_") {
                command.env_remove(name);
            }
        }
        command.env("XDG_CONFIG_HOME", self.folder.join("settings")).stdin(Stdio::null());
        command
    }

    fn start(&self) -> Result<(u16, Option<Child>), Refused> {
        if !self.program.is_file() {
            return Err(Refused::new(
                Code::NoMythwright,
                format!(
                    "There is no Mythwright at {}. Install it, or say where it is with --engine.",
                    self.program.display()
                ),
            ));
        }
        fs::create_dir_all(self.folder.join("settings")).map_err(broke)?;
        let port = self.port().map_err(broke)?;
        let said = self.folder.join("engine.log");
        let log = fs::File::create(&said).map_err(broke)?;
        let mut child = self
            .command()
            .args(["serve", "--kept", "--workspace", "off", "--data"])
            .arg(self.folder.join("data"))
            .args(["--listen", &format!("127.0.0.1:{port}")])
            .args(&self.more)
            .stdout(log.try_clone().map_err(broke)?)
            .stderr(log)
            .spawn()
            .map_err(broke)?;
        let began = Instant::now();
        loop {
            let words = fs::read_to_string(&said).unwrap_or_default();
            if words.lines().any(|line| line.ends_with(&format!(" is running at http://127.0.0.1:{port}"))) {
                return Ok((port, Some(child)));
            }
            if let Ok(Some(_)) = child.try_wait() {
                // One left by a server that was killed: it is this very folder's, and is gone on with.
                let left = words.split("already running, at http://127.0.0.1:").nth(1);
                let port = left.and_then(|rest| rest.split(|one: char| !one.is_ascii_digit()).next()?.parse().ok());
                return port
                    .map(|port| (port, None))
                    .ok_or_else(|| broke(words.trim().lines().last().unwrap_or("it ended, and said nothing")));
            }
            if began.elapsed() > STARTS_WITHIN {
                let _ = child.kill();
                let _ = child.wait();
                return Err(Refused::new(
                    Code::TookTooLong,
                    "The Mythwright that runs the agent took too long to start.",
                ));
            }
            std::thread::sleep(Duration::from_millis(15));
        }
    }

    /// The key this server keeps there, of the few things it does; made again where it is not taken any more.
    fn key(&self, port: u16) -> Result<String, Refused> {
        // Kept with what it may do, so that one made for less is made again.
        let file = self.folder.join("key");
        let may = self.scopes.join(" ");
        let kept = fs::read_to_string(&file).unwrap_or_default();
        if let Some(token) = kept.split_once('\n').filter(|(_, had)| *had == may).map(|(token, _)| token) {
            match client::json(port, token, "GET", "/api/me", None) {
                Ok(_) => return Ok(token.into()),
                Err(refused) if refused.code == Code::KeyRefused => {}
                Err(refused) => return Err(refused),
            }
        }
        let made = self.as_owner(port, |owner| {
            client::json(
                port,
                owner,
                "POST",
                "/api/credentials",
                Some(&json!({ "name": self.id, "scopes": self.scopes })),
            )
        })?;
        let token = made["token"].as_str().ok_or_else(|| broke("it made no key"))?.to_string();
        keep(&file, &format!("{token}\n{may}")).map_err(broke)?;
        Ok(token)
    }

    /// Signed in as its owner, by reading its folder, for as long as the work takes and no longer.
    pub fn as_owner<T>(&self, port: u16, work: impl FnOnce(&str) -> Result<T, Refused>) -> Result<T, Refused> {
        let out = self
            .command()
            .args(["login", "--here", "--data"])
            .arg(self.folder.join("data"))
            .args(["--url", &format!("http://127.0.0.1:{port}")])
            .output()
            .map_err(broke)?;
        if !out.status.success() {
            return Err(broke(String::from_utf8_lossy(&out.stderr).trim()));
        }
        let session = self.folder.join("settings/mythwright/session.json");
        let said: Value =
            fs::read_to_string(&session).ok().and_then(|one| serde_json::from_str(&one).ok()).unwrap_or_default();
        let _ = fs::remove_file(&session);
        let owner = said["token"].as_str().ok_or_else(|| broke("its owner could not sign in"))?;
        let done = work(owner);
        let _ = client::json(port, owner, "POST", "/api/auth/logout", Some(&json!({})));
        done
    }

    /// Started again, where what it was asked to do is carried as it starts, such as a project given another id.
    pub fn again(&self) -> Result<Way, Refused> {
        self.halt();
        self.up()
    }

    pub fn stop(&self) {
        self.over.store(true, Ordering::SeqCst);
        self.halt();
    }

    fn halt(&self) {
        let Some((way, child)) = self.up.lock().expect("engine lock").take() else { return };
        let _ = self
            .as_owner(way.port, |owner| client::json(way.port, owner, "POST", "/api/system/stop", Some(&json!({}))));
        if let Some(mut child) = child {
            let _ = child.wait();
        }
    }
}

/// Writes a secret down for whoever runs this and nobody else.
pub fn keep(file: &Path, secret: &str) -> std::io::Result<()> {
    let mut open = fs::OpenOptions::new();
    open.write(true).create(true).truncate(true);
    #[cfg(unix)]
    std::os::unix::fs::OpenOptionsExt::mode(&mut open, 0o600);
    std::io::Write::write_all(&mut open.open(file)?, secret.as_bytes())
}
