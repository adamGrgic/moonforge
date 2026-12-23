//! The app's MCP door over HTTP: an app that takes an address alone connects to `http://127.0.0.1:<port>/mcp` with the secret that
//! pressing "An app over MCP" made, and is answered by Mythwright's own MCP door, run as one of the person's own. Each message is
//! passed to that door over its standard input, and its answer handed back, so that the tool, its words and what it refuses are
//! Mythwright's, and a call holds exactly the scopes the agent was invited with, never more.
//!
//! It speaks MCP's streamable HTTP: a JSON-RPC message a POST, a request answered as JSON, and what is not a request answered 202.
//! It sends nothing of its own accord, so a GET (a stream from the server) is answered 405. Who may ask is said by the secret as
//! `Authorization: Bearer <secret>`, which works until Disconnect. It is served where the server is, on 127.0.0.1 alone.

use std::collections::HashMap;
use std::fs;
use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::mpsc::{Sender, channel};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use serde_json::{Value, json};

use crate::client::Refused;
use crate::code::Code;
use crate::engine::keep;
use crate::http::{Answer, Request};
use crate::{same, secret};

/// The path it is served at.
pub const PATH: &str = "/mcp";

/// The versions of the protocol a client may say it speaks in its header, as Mythwright's door answers them.
const VERSIONS: &[&str] = &["2026-07-28", "2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

/// How long a message waits for its answer: Mythwright's door stops a command after two minutes, and answers what it printed.
const ANSWERED_WITHIN: Duration = Duration::from_secs(150);

/// How long the door is given to answer the first message it is sent as it starts.
const STARTS_WITHIN: Duration = Duration::from_secs(20);

/// What starts Mythwright's door: the name the connecting app gave itself, where it said one, and whether it connected anew.
pub type Starts = dyn Fn(Option<&str>, bool) -> Result<Command, Refused> + Send + Sync;

pub struct Door {
    /// Where the secret is kept, so that it outlives a start of the server again.
    file: PathBuf,
    secret: Mutex<Option<String>>,
    /// What the agent that comes in is told to do, added to the door's own words.
    told: String,
    starts: Mutex<Option<Box<Starts>>>,
    running: Mutex<Option<Arc<Running>>>,
    next: AtomicU64,
}

/// Mythwright's door as it runs: what is sent to it, and who waits for which answer.
struct Running {
    to: Mutex<ChildStdin>,
    child: Mutex<Child>,
    waiting: Mutex<HashMap<u64, Sender<Value>>>,
    alive: AtomicBool,
}

impl Running {
    fn end(&self) {
        self.alive.store(false, Ordering::SeqCst);
        let mut child = self.child.lock().expect("child lock");
        let _ = child.kill();
        let _ = child.wait();
    }
}

fn jsonrpc_error(id: &Value, code: i64, message: &str) -> Value {
    json!({ "jsonrpc": "2.0", "id": id, "error": { "code": code, "message": message } })
}

impl Door {
    pub fn new(file: PathBuf, told: String) -> Self {
        let kept = fs::read_to_string(&file).ok().map(|one| one.trim().to_string()).filter(|one| !one.is_empty());
        Self {
            file,
            secret: Mutex::new(kept),
            told,
            starts: Mutex::default(),
            running: Mutex::default(),
            next: AtomicU64::new(1),
        }
    }

    /// What starts Mythwright's door when the first app connects.
    pub fn starts_with(&self, starts: Box<Starts>) {
        *self.starts.lock().expect("starts lock") = Some(starts);
    }

    /// The secret that lets an app in, made the first time and the same until Disconnect.
    pub fn open(&self) -> std::io::Result<String> {
        let mut held = self.secret.lock().expect("secret lock");
        if let Some(one) = held.as_ref() {
            return Ok(one.clone());
        }
        let one = secret();
        keep(&self.file, &one)?;
        *held = Some(one.clone());
        Ok(one)
    }

    /// Disconnect: the secret lets nothing in from now, and the door that ran is stopped with what it was doing.
    pub fn end(&self) {
        *self.secret.lock().expect("secret lock") = None;
        let _ = fs::remove_file(&self.file);
        if let Some(running) = self.running.lock().expect("running lock").take() {
            running.end();
        }
    }

    /// Why one is not let in, where it is not.
    fn refused(&self, request: &Request) -> Option<&'static str> {
        let held = self.secret.lock().expect("secret lock");
        let Some(secret) = held.as_ref() else {
            return Some(
                "No app is let in over MCP here now. Press \"An app over MCP\" in the app's Ask panel: it makes the secret to connect with.",
            );
        };
        let said = request.header("authorization").and_then(|one| one.strip_prefix("Bearer ")).map(str::trim);
        match said {
            None => Some(
                "This asks for the app's MCP secret, sent as Authorization: Bearer <secret>. Press \"An app over MCP\" in its Ask panel to see it.",
            ),
            Some(said) if !same(said, secret) => Some(
                "That secret lets nothing in: it is not this app's, or it was ended by Disconnect. Press \"An app over MCP\" in its Ask panel for the one that works now.",
            ),
            Some(_) => None,
        }
    }

    /// One message of an app over HTTP, answered.
    pub fn answer(&self, request: &Request) -> Answer {
        if let Some(why) = self.refused(request) {
            return Answer::refused(401, Code::NotLetIn, why);
        }
        if request.method != "POST" {
            return Answer::refused(
                405,
                Code::AskedWrongly,
                "Only POST is answered here: this server sends nothing of its own accord, so there is no stream to open.",
            )
            .with("allow", "POST");
        }
        let message: Value = match serde_json::from_slice(&request.body) {
            Ok(message) => message,
            Err(error) => return rpc(400, &jsonrpc_error(&Value::Null, -32700, &format!("Parse error: {error}"))),
        };
        if !message.is_object() {
            return rpc(400, &jsonrpc_error(&Value::Null, -32600, "Invalid Request: one JSON-RPC message a POST"));
        }
        let method = message["method"].as_str().unwrap_or_default().to_string();
        if let Some(said) = request.header("mcp-protocol-version").filter(|said| !VERSIONS.contains(said))
            && method != "initialize"
        {
            let why = format!("Unsupported protocol version {said}: this door speaks {}", VERSIONS.join(", "));
            return rpc(400, &jsonrpc_error(&message["id"], -32600, &why));
        }
        // A notification, or an answer to a request of ours: the door asks none, and a cancelled call is let run to its end.
        let id = message.get("id").cloned().filter(|_| !method.is_empty());
        let Some(id) = id else {
            return Answer { status: 202, headers: Vec::new(), body: Vec::new() };
        };
        let connecting = method == "initialize";
        let app = message["params"]["clientInfo"]["title"]
            .as_str()
            .or(message["params"]["clientInfo"]["name"].as_str())
            .map(str::to_string);
        let running = match self.running(app.as_deref(), connecting) {
            Ok(running) => running,
            Err(refused) => return rpc(200, &jsonrpc_error(&id, -32603, &refused.says)),
        };
        let mut said = match self.ask(&running, message) {
            Ok(said) => said,
            Err(why) => return rpc(200, &jsonrpc_error(&id, -32603, &why)),
        };
        said["id"] = id;
        let result = &mut said["result"];
        if result.is_object() {
            if result["instructions"].is_string() {
                let theirs = result["instructions"].as_str().unwrap_or_default();
                result["instructions"] = json!(format!("{theirs}\n\n{}", self.told));
            }
            for tool in result.get_mut("tools").and_then(Value::as_array_mut).into_iter().flatten() {
                let theirs = tool["description"].as_str().unwrap_or_default();
                tool["description"] = json!(format!("{theirs}\n\n{}", self.told));
            }
        }
        rpc(200, &said)
    }

    /// Mythwright's door, started where it is not running. One started as an app connects lets the agent in anew.
    fn running(&self, app: Option<&str>, connecting: bool) -> Result<Arc<Running>, Refused> {
        let mut held = self.running.lock().expect("running lock");
        if let Some(running) = held.as_ref().filter(|one| one.alive.load(Ordering::SeqCst)) {
            return Ok(running.clone());
        }
        let starts = self.starts.lock().expect("starts lock");
        let starts = starts.as_ref().ok_or_else(|| Refused::new(Code::DidNotStart, "This server has no MCP door."))?;
        let mut command = starts(app, connecting)?;
        let broke =
            |says: String| Refused::new(Code::DidNotStart, format!("Mythwright's MCP door did not start: {says}"));
        let mut child = command
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|error| broke(error.to_string()))?;
        let (Some(to), Some(from)) = (child.stdin.take(), child.stdout.take()) else {
            let _ = child.kill();
            return Err(broke("it has no standard input or output".into()));
        };
        let running = Arc::new(Running {
            to: Mutex::new(to),
            child: Mutex::new(child),
            waiting: Mutex::default(),
            alive: AtomicBool::new(true),
        });
        let reading = running.clone();
        std::thread::spawn(move || {
            for line in BufReader::new(from).lines() {
                let Ok(line) = line else { break };
                let Ok(said) = serde_json::from_str::<Value>(&line) else { continue };
                let Some(id) = said["id"].as_u64() else { continue };
                if let Some(to) = reading.waiting.lock().expect("waiting lock").remove(&id) {
                    let _ = to.send(said);
                }
            }
            // It ended: whoever waits is told, and the next message starts it again.
            reading.alive.store(false, Ordering::SeqCst);
            reading.waiting.lock().expect("waiting lock").clear();
        });
        // A version agreed for the whole of its run, as a client that connected before the server started again expects.
        let agreed = json!({ "jsonrpc": "2.0", "id": 0, "method": "initialize", "params": {
            "protocolVersion": VERSIONS[1], "capabilities": {}, "clientInfo": { "name": "door" } } });
        if let Err(why) = self.ask_within(&running, agreed, STARTS_WITHIN) {
            running.end();
            return Err(broke(why));
        }
        *held = Some(running.clone());
        Ok(running)
    }

    fn ask(&self, running: &Running, message: Value) -> Result<Value, String> {
        self.ask_within(running, message, ANSWERED_WITHIN)
    }

    /// Sends one request under a number of the door's own, so that two apps' ids never meet, and waits for its answer.
    fn ask_within(&self, running: &Running, mut message: Value, within: Duration) -> Result<Value, String> {
        let number = self.next.fetch_add(1, Ordering::SeqCst);
        message["id"] = json!(number);
        let (to, from) = channel();
        running.waiting.lock().expect("waiting lock").insert(number, to);
        let sent = {
            let mut stdin = running.to.lock().expect("stdin lock");
            writeln!(stdin, "{message}").and_then(|()| stdin.flush())
        };
        if sent.is_err() {
            running.waiting.lock().expect("waiting lock").remove(&number);
            running.alive.store(false, Ordering::SeqCst);
            return Err("Mythwright's MCP door has ended. Ask again: it is started anew.".into());
        }
        let said = from.recv_timeout(within);
        running.waiting.lock().expect("waiting lock").remove(&number);
        said.map_err(|_| {
            if running.alive.load(Ordering::SeqCst) {
                format!("Mythwright's MCP door gave no answer within {} seconds.", within.as_secs())
            } else {
                "Mythwright's MCP door ended before it answered. Ask again: it is started anew.".into()
            }
        })
    }
}

fn rpc(status: u16, said: &Value) -> Answer {
    let mut answer = Answer::json(said);
    answer.status = status;
    answer
}
