//! The Mythwright that runs the app's agent and its programs: one the app carries, in a folder of its own, at an address nobody
//! else is told. Started when a program is first run or an agent first wanted, never before, so that the app is whole without it.
//!
//! By default nothing of another Mythwright on the machine is looked for, read or asked: not its address, its data, its settings
//! or a key. The person may connect one they run in its place (`connected.toml` beside the engine's folder, written by `connect`),
//! with a key they granted; then the one inside is not started, and nothing there is done as its owner.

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

/// How long one asked to stop in order is given before it is ended by the pipe's closing: TERM, then KILL five seconds after.
const STOPS_WITHIN: Duration = Duration::from_secs(10);

/// What starts the program so that it ends when this server does, however this server ends (decision 0030).
const HELD: &str = include_str!("held.sh");

/// The version of Mythwright this was last tested with, written once in `checked-with.toml`.
const CHECKED_WITH: &str = include_str!("../../checked-with.toml");

#[derive(Clone, Debug)]
pub struct Way {
    pub port: u16,
    pub token: String,
    /// A Mythwright the person runs and connected, not the one inside: nothing is done there as its owner, and it is never stopped.
    pub theirs: bool,
}

/// The version of Mythwright the app was tested with, as `checked-with.toml` says it.
pub fn tested() -> &'static str {
    CHECKED_WITH
        .lines()
        .find_map(|line| {
            line.trim()
                .strip_prefix("mythwright")?
                .trim_start()
                .strip_prefix('=')?
                .trim()
                .strip_prefix('"')?
                .split('"')
                .next()
        })
        .unwrap_or_default()
}

/// The version a Mythwright program says it is, asked of the file before it is started (`version --json`, which starts nothing);
/// none where it says none.
pub fn program_version(program: &Path) -> Option<String> {
    let out = clean(program).args(["version", "--json"]).stdout(Stdio::piped()).stderr(Stdio::null()).output().ok()?;
    let said: Value = serde_json::from_slice(&out.stdout).ok()?;
    said["version"].as_str().filter(|one| !one.is_empty()).map(Into::into)
}

/// What is said where the program is not the version the app was tested with: one sentence, never a refusal.
pub fn differs(tested: &str, version: Option<&str>, program: &Path) -> Option<String> {
    if tested.is_empty() || version == Some(tested) {
        return None;
    }
    let runs = version
        .map_or_else(|| "a Mythwright that does not say its version".to_string(), |one| format!("Mythwright {one}"));
    Some(format!(
        "This app was tested with Mythwright {tested}, and the one it runs, {}, is {runs}. It runs all the same; if a program or the agent goes wrong, that may be why, and building or installing the app again carries the one it was tested with.",
        program.display()
    ))
}

/// The Mythwright the person connected in place of the one inside, from the data folder: its port on this machine and the key
/// they granted. None where nothing is connected, which is how the app comes.
pub fn connected(data: &Path) -> Option<Result<(u16, String), Refused>> {
    let said = fs::read_to_string(data.join(CONNECTED)).ok()?;
    let url = said.lines().find_map(|line| {
        let value = line.trim().strip_prefix("url")?.trim_start().strip_prefix('=')?.trim();
        Some(value.trim_matches('"').trim().to_string())
    })?;
    if url.is_empty() {
        return None;
    }
    let port = ["http://127.0.0.1:", "http://localhost:"]
        .iter()
        .find_map(|start| url.strip_prefix(start))
        .map(|rest| rest.trim_end_matches('/'))
        .and_then(|rest| rest.parse::<u16>().ok());
    let Some(port) = port else {
        return Some(Err(Refused::new(
            Code::AskedWrongly,
            format!(
                "{url}, in {CONNECTED}, is not a Mythwright on this machine: write it as http://127.0.0.1:<its port>, or take the line out to use the one inside."
            ),
        )));
    };
    let token = fs::read_to_string(data.join(CONNECTED_KEY)).unwrap_or_default().trim().to_string();
    if token.is_empty() {
        return Some(Err(Refused::new(
            Code::KeyRefused,
            format!(
                "A Mythwright of yours is connected at {url}, and no key for it is kept here: connect it again, which asks it for one."
            ),
        )));
    }
    Some(Ok((port, token)))
}

/// Where the Mythwright connected in place of the one inside is said, and its key kept, in the app's data folder.
pub const CONNECTED: &str = "connected.toml";
pub const CONNECTED_KEY: &str = "connected.key";

/// A Mythwright program, with nothing about it that points at another Mythwright or signs in to one.
fn clean(program: &Path) -> Command {
    let mut command = Command::new(program);
    for (name, _) in std::env::vars_os() {
        let name_said = name.to_string_lossy().to_ascii_uppercase();
        if ["MW_", "FACTORY_", "MYTHWRIGHT_"].iter().any(|one| name_said.starts_with(one)) {
            command.env_remove(name);
        }
    }
    // As the person's login shell has it now (`found`), so that a program installed since the app was built is found.
    if let Some(path) = crate::found::path() {
        command.env("PATH", path);
    }
    command.stdin(Stdio::null());
    command
}

pub struct Engine {
    program: PathBuf,
    folder: PathBuf,
    /// The app's id, which names its key, and what that key may do.
    id: String,
    scopes: Vec<String>,
    /// Said to it as it starts, after its own: a program of the person's own for the agent, for one.
    more: Vec<String>,
    /// The one in use: the one inside with its process, whose standard input is the pipe its life hangs on, or one of the person's.
    up: Mutex<Option<(Way, Option<Child>)>>,
    /// Told to stop: whoever still asks for it as the app ends does not start it again.
    over: AtomicBool,
    /// What the program said of its version, asked once before it is first started; and whether that it differs was said.
    version: Mutex<Option<Option<String>>>,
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
            version: Mutex::new(None),
        }
    }

    /// The app's data folder, which the engine's folder is in: where a Mythwright of the person's is said, if they connected one.
    fn data(&self) -> &Path {
        self.folder.parent().unwrap_or(&self.folder)
    }

    /// Whether it was ever wanted here: then an agent may be waiting in it.
    pub fn used(&self) -> bool {
        self.folder.join("data").is_dir() || connected(self.data()).is_some()
    }

    /// The program's version, asked of it once, and what is said where it is not the one the app was tested with.
    pub fn version(&self) -> (Option<String>, Option<String>) {
        let mut asked = self.version.lock().expect("version lock");
        let version = asked.get_or_insert_with(|| program_version(&self.program)).clone();
        let said = differs(tested(), version.as_deref(), &self.program);
        (version, said)
    }

    /// The way to it, started where it is not running.
    pub fn up(&self) -> Result<Way, Refused> {
        let mut up = self.up.lock().expect("engine lock");
        if self.over.load(Ordering::SeqCst) {
            return Err(Refused::new(Code::StartingAgain, "The app is starting again. One moment."));
        }
        if let Some(theirs) = connected(self.data()) {
            // The one inside is not wanted while one of theirs is connected: stopped, where it runs.
            if let Some(own) = up.take_if(|(way, _)| !way.theirs) {
                self.end(own);
            }
            let (port, token) = theirs?;
            let url = format!("http://127.0.0.1:{port}");
            return match client::json(port, &token, "GET", "/api/me", None) {
                Ok(_) => {
                    let way = Way { port, token, theirs: true };
                    *up = Some((way.clone(), None));
                    Ok(way)
                }
                Err(refused) if refused.code == Code::KeyRefused => Err(Refused::new(
                    Code::KeyRefused,
                    format!(
                        "The Mythwright you connected, at {url}, does not take the key it gave: connect it again, or connect --off to use the one inside."
                    ),
                )),
                Err(refused) if refused.code == Code::DoesNotAnswer => Err(Refused::new(
                    Code::DoesNotAnswer,
                    format!(
                        "The Mythwright you connected does not answer at {url}: start it, or connect --off to use the one inside."
                    ),
                )),
                Err(refused) => Err(refused),
            };
        }
        let runs = up.as_mut().is_some_and(|(way, child)| {
            !way.theirs && child.as_mut().is_some_and(|one| matches!(one.try_wait(), Ok(None)))
        });
        if runs && let Some((way, _)) = up.as_mut() {
            match client::json(way.port, &way.token, "GET", "/api/me", None) {
                Ok(_) => return Ok(way.clone()),
                // Only its key is not taken: it is given another, and what it has in hand goes on.
                Err(refused) if refused.code == Code::KeyRefused => {
                    way.token = self.key(way.port)?;
                    return Ok(way.clone());
                }
                Err(_) => {}
            }
        }
        if let Some(held) = up.take() {
            self.end(held);
        }
        let (port, child) = self.start()?;
        // Held before its key is made, so that one whose key cannot be made is still stopped with the app.
        *up = Some((Way { port, token: String::new(), theirs: false }, Some(child)));
        let token = self.key(port)?;
        let way = Way { port, token, theirs: false };
        if let Some((held, _)) = up.as_mut() {
            *held = way.clone();
        }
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
        if connected(self.data()).is_some() {
            return "mw".into();
        }
        let here = self.program.canonicalize().ok();
        let path = crate::found::path().map(Into::into).or_else(|| std::env::var_os("PATH"));
        let named = path.is_some_and(|path| {
            std::env::split_paths(&path)
                .any(|one| one.join("mw").canonicalize().ok().is_some_and(|one| Some(one) == here))
        });
        if named { "mw".into() } else { format!("'{}'", self.program.display().to_string().replace('\'', "'\\''")) }
    }

    /// Where the agent that came in through the app's MCP door keeps its credential: the settings of the program run as it, apart from
    /// the owner's and from anything of the person's.
    pub fn door_folder(&self) -> PathBuf {
        self.folder.join("door")
    }

    /// Where it is noted which program was brought in to answer last (`brought`).
    pub fn brought_file(&self) -> PathBuf {
        self.folder.join("brought.json")
    }

    /// The program as that agent runs it: the one inside, or the person's own `mw` where they connected theirs.
    pub fn door_command(&self) -> Command {
        let program = if connected(self.data()).is_some() { PathBuf::from("mw") } else { self.program.clone() };
        let mut command = clean(&program);
        command.env("XDG_CONFIG_HOME", self.door_folder());
        command
    }

    /// The program, with nothing about it that points at another Mythwright or signs in to one, and its settings in its own folder.
    fn command(&self) -> Command {
        let mut command = clean(&self.program);
        self.ready(&mut command);
        command
    }

    /// What the program is given wherever it is started from: its settings in its own folder, and the packs on its path.
    fn ready(&self, command: &mut Command) {
        command.env("XDG_CONFIG_HOME", self.folder.join("settings"));
        // What a pack the person installed holds is found first, as a tool of the machine's own is found after it (decision 0029).
        let mut path = crate::packs::on_path(&self.data().join("packs"));
        if !path.is_empty() {
            // Before the path it is given otherwise: the login shell's, where it was found, else this server's own.
            let after = crate::found::path().map(Into::into).or_else(|| std::env::var_os("PATH")).unwrap_or_default();
            path.extend(std::env::split_paths(&after));
            if let Ok(joined) = std::env::join_paths(path) {
                command.env("PATH", joined);
            }
        }
    }

    /// The program to serve with: as `command` has it, and ended when this server is gone. The pipe is this server's alone: no other
    /// program it starts is handed it.
    fn held(&self) -> Command {
        let mut command = clean(Path::new("/bin/sh"));
        command.args(["-c", HELD, "held"]).arg(&self.program);
        self.ready(&mut command);
        command.stdin(Stdio::piped());
        command
    }

    /// Starts one that is this server's own. One that an earlier server left in this very folder is not gone on with, for nothing
    /// would end it with this one: it is stopped, as its owner, and one is started in its place at the address it had.
    fn start(&self) -> Result<(u16, Child), Refused> {
        let began = Instant::now();
        let mut told = false;
        loop {
            let left = match self.begin()? {
                (port, Some(child)) => return Ok((port, child)),
                (port, None) => port,
            };
            fs::write(self.folder.join("port"), left.to_string()).map_err(broke)?;
            let asked = if told { Ok(()) } else { self.ask_to_stop(left) };
            told = asked.is_ok();
            if began.elapsed() > STARTS_WITHIN {
                asked?;
                return Err(Refused::new(
                    Code::TookTooLong,
                    format!(
                        "The Mythwright that an earlier start of this app left running, at 127.0.0.1:{left}, did not stop when it was asked. \
                         End that program yourself: it is {}, and the list of the system's processes shows it with the folder it \
                         serves, {}. Then try again.",
                        self.program.display(),
                        self.folder.join("data").display(),
                    ),
                ));
            }
            // It may be ending already, and then answers nobody: looked for again until it is gone.
            std::thread::sleep(Duration::from_millis(200));
        }
    }

    /// Starts the program once: its port and its process, or the port alone of one that runs in this folder already.
    fn begin(&self) -> Result<(u16, Option<Child>), Refused> {
        if !self.program.is_file() {
            return Err(Refused::new(
                Code::NoMythwright,
                format!(
                    "The Mythwright this app carries is not at {}, so this install of it is not whole. Install the app again, and its programs and its agent will work: everything else works without it.",
                    self.program.display()
                ),
            ));
        }
        // Asked before it starts, and said where it is not the version the app was tested with: in the server's log as it starts,
        // and after whatever goes wrong in starting it.
        let (_, differs) = self.version();
        if let Some(said) = &differs {
            eprintln!("{said}");
        }
        let after = |says: String| differs.as_ref().map_or_else(|| says.clone(), |said| format!("{says} {said}"));
        let broke = |says: &dyn std::fmt::Display| broke(after(says.to_string()));
        fs::create_dir_all(self.folder.join("settings")).map_err(|error| broke(&error))?;
        let port = self.port().map_err(|error| broke(&error))?;
        let said = self.folder.join("engine.log");
        let log = fs::File::create(&said).map_err(|error| broke(&error))?;
        let mut child = self
            .held()
            .args(["serve", "--kept", "--workspace", "off", "--data"])
            .arg(self.folder.join("data"))
            .args(["--listen", &format!("127.0.0.1:{port}")])
            .args(&self.more)
            .stdout(log.try_clone().map_err(|error| broke(&error))?)
            .stderr(log)
            .spawn()
            .map_err(|error| broke(&error))?;
        let began = Instant::now();
        loop {
            let words = fs::read_to_string(&said).unwrap_or_default();
            if words.lines().any(|line| line.ends_with(&format!(" is running at http://127.0.0.1:{port}"))) {
                return Ok((port, Some(child)));
            }
            if let Ok(Some(_)) = child.try_wait() {
                // One left by an earlier server: it is this very folder's, for the program looks in no other.
                let left = words.split("already running, at http://127.0.0.1:").nth(1);
                let port = left.and_then(|rest| rest.split(|one: char| !one.is_ascii_digit()).next()?.parse().ok());
                return port
                    .map(|port| (port, None))
                    .ok_or_else(|| broke(&words.trim().lines().last().unwrap_or("it ended, and said nothing")));
            }
            if began.elapsed() > STARTS_WITHIN {
                let _ = child.kill();
                let _ = child.wait();
                return Err(Refused::new(
                    Code::TookTooLong,
                    after("The Mythwright that runs the agent took too long to start.".into()),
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
        if connected(self.data()).is_some() {
            return Err(theirs_to_do(""));
        }
        self.inside_as_owner(port, work)
    }

    /// Signed in as the owner of the one inside, whether or not one of the person's is connected now: to stop it, for one.
    fn inside_as_owner<T>(&self, port: u16, work: impl FnOnce(&str) -> Result<T, Refused>) -> Result<T, Refused> {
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

    /// Stopped where it runs, so that the next that is wanted is started with what was installed or removed since; never started here.
    pub fn renew(&self) {
        self.halt();
    }

    pub fn stop(&self) {
        self.over.store(true, Ordering::SeqCst);
        self.halt();
    }

    fn halt(&self) {
        let Some(held) = self.up.lock().expect("engine lock").take() else { return };
        self.end(held);
    }

    /// Asks the one inside that is at this port to stop, as its owner.
    fn ask_to_stop(&self, port: u16) -> Result<(), Refused> {
        self.inside_as_owner(port, |owner| {
            client::text(port, owner, "POST", "/api/system/stop", Some(&json!({}))).map(|_| ())
        })
    }

    /// Stops the one inside, as its owner, and waits for it. One of the person's own has no process here: it is let go, and goes on
    /// as they left it.
    fn end(&self, (way, child): (Way, Option<Child>)) {
        let Some(mut child) = child else { return };
        if !matches!(child.try_wait(), Ok(None)) {
            return;
        }
        let told = self.ask_to_stop(way.port);
        // Taken out first, for `wait` closes it: one that stops in order takes the time it needs, and one that could not be asked is
        // ended by the pipe's closing.
        let pipe = child.stdin.take();
        if told.is_ok() {
            // Asked, it is waited for, but not without end: one that said yes and goes on is ended as one that could not be asked.
            let asked = Instant::now();
            while matches!(child.try_wait(), Ok(None)) && asked.elapsed() < STOPS_WITHIN {
                std::thread::sleep(Duration::from_millis(50));
            }
        }
        drop(pipe);
        let _ = child.wait();
    }
}

/// Why something that takes the owner is not done in a Mythwright the person connected: the app is never signed in as them there.
/// `what` is the command that does it, such as `mw package add run-blocks`, which they may run there themselves; or nothing.
pub fn theirs_to_do(what: &str) -> Refused {
    let done =
        if what.is_empty() { "Do it there yourself".to_string() } else { format!("Run `{what}` there yourself") };
    Refused::new(
        Code::OwnersToDo,
        format!(
            "That takes the owner of the Mythwright you connected, which this app never signs in as. {done}, or connect --off to use the one inside."
        ),
    )
}

/// Writes a secret down for whoever runs this and nobody else.
pub fn keep(file: &Path, secret: &str) -> std::io::Result<()> {
    let mut open = fs::OpenOptions::new();
    open.write(true).create(true).truncate(true);
    #[cfg(unix)]
    std::os::unix::fs::OpenOptionsExt::mode(&mut open, 0o600);
    std::io::Write::write_all(&mut open.open(file)?, secret.as_bytes())
}
