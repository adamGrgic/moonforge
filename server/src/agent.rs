//! The agent beside the person, as the page is given it: who answers, what was said, what it is doing, and what it asks the app
//! to do. The page never hears of Mythwright; this is the whole of what passes between them.

use std::collections::HashMap;
use std::sync::mpsc::{Receiver, Sender, channel};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use serde_json::{Value, json};

use crate::client::{self, Refused};
use crate::engine::{Engine, Way};

/// Its channel there; the name of one started for the person, and of one they brought themselves.
const ROOM: &str = "ask";
const NAME: &str = "guide";
const OWN: &str = "my-agent";
/// What one of the person's own is told, as a file it reads.
const TOLD: &str = "told.md";

pub struct Agent {
    engine: Engine,
    id: String,
    title: String,
    room: Mutex<Option<String>>,
    following: Mutex<bool>,
    hearers: Mutex<Vec<Sender<String>>>,
    /// Pages it made, each at an address made for one look.
    shown: Mutex<HashMap<String, String>>,
}

/// What this server's key may do there: nothing of any other part of it. `blueprints:read` is what hearing a topic of
/// the app's own takes there, and `run:` what bringing an agent in does.
pub fn scopes(id: &str) -> Vec<String> {
    [
        "projects",
        "channels",
        "inbox",
        "agents:read",
        "agents:write",
        "run:std/agent",
        "run:std/agent-reactions",
        "blueprints:read",
    ]
    .iter()
    .map(|one| one.to_string())
    .chain([format!("emit:{id}.act")])
    .collect()
}

fn found<'a>(all: &'a Value, field: &str, is: &str) -> Option<&'a Value> {
    all.as_array()?.iter().find(|one| one[field] == is)
}

impl Agent {
    pub fn new(engine: Engine, id: &str, title: &str) -> Arc<Self> {
        Arc::new(Self {
            engine,
            id: id.into(),
            title: title.into(),
            room: Mutex::default(),
            following: Mutex::new(false),
            hearers: Mutex::default(),
            shown: Mutex::default(),
        })
    }

    pub fn used(&self) -> bool {
        self.engine.used()
    }

    pub fn stop(&self) {
        self.engine.stop();
    }

    /// The way to its Mythwright and the id of its channel, each made the first time.
    fn open(self: &Arc<Self>) -> Result<(Way, String), Refused> {
        let way = self.engine.up()?;
        let mut room = self.room.lock().expect("room lock");
        if room.is_none() {
            if found(&self.get(&way, "/api/projects")?["projects"], "id", &self.id).is_none() {
                self.send(&way, "POST", "/api/projects", &json!({ "name": self.title, "set_up": false }))?;
            }
            let channels = self.get(&way, "/api/channels")?;
            let had = found(&channels["channels"], "name", ROOM).cloned();
            let one = match had {
                Some(one) => one,
                None => self.send(
                    &way,
                    "POST",
                    "/api/channels",
                    &json!({ "name": ROOM, "project": self.id, "topic": format!("Questions asked in {}", self.title) }),
                )?,
            };
            *room = one["id"].as_str().map(str::to_string);
        }
        let id = room.clone().ok_or_else(|| Refused { status: 0, says: "It has no place to talk.".into() })?;
        drop(room);
        self.follow(id.clone());
        Ok((way, id))
    }

    fn get(&self, way: &Way, path: &str) -> Result<Value, Refused> {
        client::json(way.port, &way.token, "GET", path, None)
    }

    fn send(&self, way: &Way, method: &str, path: &str, body: &Value) -> Result<Value, Refused> {
        client::json(way.port, &way.token, method, path, Some(body))
    }

    /// All a chat shows as it opens.
    pub fn look(self: &Arc<Self>) -> Result<Value, Refused> {
        let (way, room) = self.open()?;
        let agents = self.get(&way, "/api/agents")?;
        let packages = self.get(&way, "/api/packages")?;
        let slot = |name: &str| found(&agents["agents"], "name", name).filter(|one| one["active"] == true);
        let on = match (slot(NAME), slot(OWN)) {
            (Some(one), _) => json!({ "program": one["adapter"], "own": false, "there": true }),
            // Invited and not come yet is nobody yet.
            (None, Some(one)) if one["external"]["joined"] == true => {
                json!({ "program": one["program"].as_str().unwrap_or("Your agent"), "own": true, "there": !one["external"]["connected"].is_null() })
            }
            _ => Value::Null,
        };
        let mut programs: Vec<Value> = Vec::new();
        for (list, installed) in [("packages", true), ("offered", false)] {
            for one in packages[list].as_array().into_iter().flatten().filter(|one| one["agent"] == true) {
                if !programs.iter().any(|had| had["name"] == one["name"]) {
                    programs.push(json!({ "name": one["name"], "title": one["title"], "here": one["available"], "installed": installed }));
                }
            }
        }
        // A program of the person's own, said as this was started.
        for one in agents["providers"].as_array().into_iter().flatten().filter(|one| one["kind"] == "command") {
            programs.insert(0, json!({ "name": one["name"], "title": one["title"].as_str().or(one["name"].as_str()), "here": true, "installed": true }));
        }
        let said = self.get(&way, &format!("/api/channels/{room}/messages?limit=200"))?;
        Ok(
            json!({ "on": on, "programs": programs, "messages": said["messages"].as_array().into_iter().flatten().map(message).collect::<Vec<_>>() }),
        )
    }

    /// Brings one in on a program the person chose. Its package is installed as it is first chosen, which takes the owner.
    pub fn connect(self: &Arc<Self>, program: &str, told: &str) -> Result<Value, Refused> {
        let look = self.look()?;
        let chosen = found(&look["programs"], "name", program).filter(|one| one["here"] == true);
        let Some(chosen) = chosen else {
            return Err(Refused {
                status: 400,
                says: format!("There is no program called {program} on this machine."),
            });
        };
        let (way, _) = self.open()?;
        if chosen["installed"] == false {
            self.engine.as_owner(way.port, |owner| {
                client::json(way.port, owner, "POST", "/api/packages", Some(&json!({ "name": program })))
            })?;
        }
        let scopes = ["channels".to_string(), format!("emit:{}.act", self.id)];
        self.send(&way, "POST", "/api/agents", &json!({ "name": NAME, "adapter": program, "project": self.id, "channel": ROOM, "scopes": scopes, "permission_mode": "edit", "instructions": told }))?;
        Ok(json!({ "on": program }))
    }

    /// Invites one the person runs themselves: what is pasted to an agent that runs commands, and what an app that cannot is
    /// given. The invitation works once, within the hour.
    pub fn invite(self: &Arc<Self>, told: &str) -> Result<Value, Refused> {
        let (way, room) = self.open()?;
        let scopes = ["channels".to_string(), "projects:read".into(), "inbox".into(), format!("emit:{}.act", self.id)];
        let invited = self.send(
            &way,
            "POST",
            "/api/agent/invite",
            &json!({ "name": OWN, "project": self.id, "scopes": scopes }),
        )?;
        self.send(&way, "POST", &format!("/api/channels/{room}/members"), &json!({ "actor": format!("agent:{OWN}") }))?;
        self.send(&way, "PUT", &format!("/api/projects/{}/file", self.id), &json!({ "path": TOLD, "content": told }))?;
        let plain = |one: &str| one.bytes().all(|one| one.is_ascii_alphanumeric() || b"_.~-".contains(&one));
        let invitation = invited["invitation"].as_str().filter(|one| plain(one)).ok_or_else(|| Refused {
            status: 0,
            says: "The invitation it gave cannot be written in a command.".into(),
        })?;
        Ok(invitation_words(
            &self.title,
            &self.id,
            &self.engine.command_word(),
            &format!("http://127.0.0.1:{}", way.port),
            invitation,
        ))
    }

    /// Lets go of whichever there is.
    pub fn leave(self: &Arc<Self>) -> Result<Value, Refused> {
        let (way, _) = self.open()?;
        let agents = self.get(&way, "/api/agents")?;
        for name in [NAME, OWN] {
            if found(&agents["agents"], "name", name).is_some_and(|one| one["active"] == true) {
                self.send(&way, "DELETE", &format!("/api/agents/{name}"), &json!({}))?;
            }
        }
        Ok(json!({}))
    }

    pub fn say(self: &Arc<Self>, text: &str) -> Result<Value, Refused> {
        let (way, room) = self.open()?;
        self.send(&way, "POST", &format!("/api/channels/{room}/messages"), &json!({ "body": text }))
    }

    /// What the person sees, written where the agent works: it looks by reading it.
    pub fn screen(self: &Arc<Self>, text: &str) -> Result<Value, Refused> {
        let (way, _) = self.open()?;
        self.send(
            &way,
            "PUT",
            &format!("/api/projects/{}/file", self.id),
            &json!({ "path": "screen.md", "content": text }),
        )
    }

    /// An address for a page it attached, which shows that page and is good for nothing else.
    pub fn show(self: &Arc<Self>, attachment: &str) -> Result<Value, Refused> {
        if attachment.is_empty() || !attachment.bytes().all(|one| one.is_ascii_alphanumeric() || one == b'_') {
            return Err(Refused { status: 400, says: "That names no page.".into() });
        }
        let (way, _) = self.open()?;
        let html = client::text(way.port, &way.token, "GET", &format!("/api/attachments/{attachment}/view"), None)?;
        let at = crate::secret();
        let mut shown = self.shown.lock().expect("shown lock");
        if shown.len() > 50 {
            shown.clear();
        }
        shown.insert(at.clone(), html);
        Ok(json!({ "at": format!("/made/{at}") }))
    }

    pub fn made(&self, at: &str) -> Option<String> {
        self.shown.lock().expect("shown lock").get(at).cloned()
    }

    /// What happens from now on, a line each.
    pub fn hear(self: &Arc<Self>) -> Receiver<String> {
        let (to, from) = channel();
        self.hearers.lock().expect("hearers lock").push(to);
        from
    }

    fn tell(&self, said: &Value) {
        let line = said.to_string();
        self.hearers.lock().expect("hearers lock").retain(|one| one.send(line.clone()).is_ok());
    }

    /// One follower for every page that is open, for as long as this runs. A stream that ends is opened again, and whoever
    /// listens is told to look again, since something may have been missed.
    fn follow(self: &Arc<Self>, room: String) {
        let mut following = self.following.lock().expect("following lock");
        if std::mem::replace(&mut *following, true) {
            return;
        }
        let this = self.clone();
        std::thread::spawn(move || {
            let act = format!("{}.act", this.id);
            let topics = format!(
                "channel.message,agent.turn.queued,agent.turn.finished,agent.output,agent.planned,agent.slot.*,{act}"
            );
            let mut first = true;
            while let Ok(way) = this.engine.up() {
                let again = !std::mem::replace(&mut first, false);
                let _ = client::follow(
                    way.port,
                    &way.token,
                    &topics,
                    || {
                        if again {
                            this.tell(&json!({ "kind": "again" }));
                        }
                    },
                    |event| {
                        if let Some(said) = passed(&event, &room, &act) {
                            this.tell(&said);
                        }
                    },
                );
                std::thread::sleep(Duration::from_millis(250));
            }
            *this.following.lock().expect("following lock") = false;
        });
    }
}

/// A message as the page takes it.
fn message(one: &Value) -> Value {
    let agent = one["author"].as_str().is_some_and(|who| who.starts_with("agent:"));
    let pages = one["attachments"]
        .as_array()
        .into_iter()
        .flatten()
        .filter(|one| one["name"].as_str().is_some_and(|name| name.to_ascii_lowercase().ends_with(".html")));
    json!({ "id": one["id"], "agent": agent, "name": one["author_name"], "text": one["body"], "at": one["created"], "pages": pages.map(|one| json!({ "id": one["id"], "name": one["name"] })).collect::<Vec<_>>() })
}

/// What of an event is the page's to hear: of this channel and this agent alone, and an act only where the agent itself said it.
pub fn passed(event: &Value, room: &str, act: &str) -> Option<Value> {
    let (topic, data) = (event["topic"].as_str()?, &event["data"]);
    if topic == act {
        return [NAME, OWN]
            .iter()
            .any(|one| event["source"]["actor"] == format!("agent:{one}"))
            .then(|| json!({ "kind": "act", "given": data }));
    }
    if topic == "channel.message" {
        return (data["channel"] == room).then(|| json!({ "kind": "message", "message": message(data) }));
    }
    if data["slot"] != NAME && data["slot"] != OWN {
        return None;
    }
    // It came, went or was let go: whoever shows it looks again.
    if topic.starts_with("agent.slot.") {
        return Some(json!({ "kind": "again" }));
    }
    Some(match topic {
        "agent.turn.queued" => json!({ "kind": "asked" }),
        "agent.output" => json!({ "kind": "doing", "text": data["text"] }),
        "agent.planned" => json!({ "kind": "planned", "tasks": data["tasks"] }),
        "agent.turn.finished" => json!({ "kind": "over", "ok": data["ok"], "says": data["error"] }),
        _ => return None,
    })
}

/// The words that bring in an agent of the person's own: lines for one that runs commands, and for an app that cannot, the
/// command to run once, what goes in its settings and what to say to it.
pub fn invitation_words(title: &str, id: &str, mw: &str, at: &str, invitation: &str) -> Value {
    let join =
        |program: &str| format!("printf '%s' '{invitation}' | {mw} agent join --url '{at}' --program \"{program}\"");
    let lines = [
        format!(
            "Help me in {title}, an app I have open: see what I see there and answer my questions in it. Change none of my files."
        ),
        format!("Join as {OWN} (the invitation works once, within the hour): {}", join("<the program you are>")),
        format!("Then read everything you are told: {mw} --as {OWN} --url '{at}' file read {id} {TOLD}"),
        format!(
            "Between my questions keep {mw} --as {OWN} --url '{at}' agent connect --wait 110 running in the background, so that they wake you, and never end your turn without it."
        ),
    ];
    let config = json!({ "mcpServers": { id: { "command": mw, "args": ["mcp", "--as", OWN, "--url", at] } } });
    let say = [
        format!("Help me in {title}, an app I have open, through your mw tool: see what I see there and answer my questions in it. Change none of my files."),
        format!("First read everything you are told: the mw tool with [\"file\", \"read\", \"{id}\", \"{TOLD}\"]. Where it names a command, give the tool its words after mw, leaving out --as and --url."),
        "For my questions call it with [\"agent\", \"connect\", \"--wait\", \"110\"], which gives the next one; call it again after each answer.".to_string(),
    ];
    json!({ "lines": lines.join("\n"), "app": { "join": join("<the app's name>"), "config": serde_json::to_string_pretty(&config).unwrap_or_default(), "say": say.join("\n") } })
}
