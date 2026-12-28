//! The agent beside the person, as the page is given it: who answers, what was said, what it is doing, and what it asks the app
//! to do. The page never hears of Mythwright; this is the whole of what passes between them.

use std::collections::{HashMap, HashSet};
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::mpsc::{Receiver, Sender, channel};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use serde_json::{Value, json};

use crate::brought::{Brought, now, truly};
use crate::client::{self, Refused};
use crate::code::Code;
use crate::engine::{Engine, Way, keep, theirs_to_do};
use crate::found::{Ready, judged};
use crate::runners::{self, Runner};
use crate::windows::{Window, Windows};

/// Its channel there, where each project of the app has one; the name of one started for the person, and of one they brought themselves.
const ROOM: &str = "ask";
const NAME: &str = "guide";
const OWN: &str = "my-agent";
/// What one of the person's own is told, as a file it reads.
const TOLD: &str = "told.md";
/// Mythwright's package that runs code behind a wall, and the page of the app's there that what is run is said to be of.
const RUNS: &str = "run-blocks";
const PAGE: &str = "programs.md";

pub struct Agent {
    engine: Engine,
    id: String,
    /// The id the app had before, whose project there is given the id it has now as it is first opened.
    was: Option<String>,
    title: String,
    /// Where the runners are, which say what one program needs to be told (`runners`).
    runners: PathBuf,
    /// The channel of each project of the app, by the channel's id.
    rooms: Mutex<HashMap<String, String>>,
    /// The windows of the app: whose screen was written last, and which does what the agent asks.
    windows: Windows,
    /// Held while a screen is written, so that the one that stands is of the window known to have written last.
    screens: Mutex<()>,
    following: Mutex<bool>,
    /// Whether programs can be run there: looked at before the first.
    runs: Mutex<bool>,
    hearers: Mutex<Vec<Sender<String>>>,
    /// Pages it made, each at an address made for one look.
    shown: Mutex<HashMap<String, String>>,
    /// Whether each program here is signed in, asked once a session (`found`): each held while it is asked, so that it is asked once
    /// and whoever waits on one waits on no other.
    ready: Mutex<HashMap<String, Arc<Mutex<Option<Ready>>>>>,
    /// The packages installed from here, each once: held while one is.
    installed: Mutex<HashSet<String>>,
    /// The models each program said it offers, read from what its check asked (`found::modelled`), and when that was: kept all session
    /// once it says some, and an empty answer for a short while (`found::kept_still`); `null` where nothing was.
    offers: Mutex<HashMap<String, (Value, Instant)>>,
    /// Held while the note of which program answers (`brought`) is read, or read and written.
    noted: Mutex<()>,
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
    .chain([format!("emit:{id}.act"), format!("extensions:{RUNS}")])
    .collect()
}

fn found<'a>(all: &'a Value, field: &str, is: &str) -> Option<&'a Value> {
    all.as_array()?.iter().find(|one| one[field] == is)
}

impl Agent {
    pub fn new(engine: Engine, id: &str, was: Option<&str>, title: &str, runners: PathBuf) -> Arc<Self> {
        Arc::new(Self {
            engine,
            id: id.into(),
            was: was.filter(|was| *was != id).map(Into::into),
            title: title.into(),
            runners,
            rooms: Mutex::default(),
            windows: Windows::default(),
            screens: Mutex::default(),
            following: Mutex::new(false),
            runs: Mutex::new(false),
            hearers: Mutex::default(),
            shown: Mutex::default(),
            ready: Mutex::default(),
            installed: Mutex::default(),
            offers: Mutex::default(),
            noted: Mutex::default(),
        })
    }

    pub fn used(&self) -> bool {
        self.engine.used()
    }

    pub fn stop(&self) {
        self.engine.stop();
    }

    /// The Mythwright that runs programs let go, to be started anew with what a pack added or took away.
    pub fn renew(&self) {
        self.engine.renew();
    }

    /// The way to its Mythwright, where the app's project there is made the first time.
    fn open(self: &Arc<Self>) -> Result<Way, Refused> {
        let mut way = self.engine.up()?;
        if !*self.following.lock().expect("following lock") {
            let projects = self.get(&way, "/api/projects")?;
            // What the app kept under the id it had before is carried in the one inside alone: one of the person's is as they keep it.
            let had =
                self.was.as_deref().filter(|was| !way.theirs && found(&projects["projects"], "id", was).is_some());
            match (found(&projects["projects"], "id", &self.id), had) {
                (Some(_), _) => {}
                (None, Some(was)) => way = self.carry(&way, was)?,
                // Named by the app's id, which is what it is found by: the title is what people read, and may change.
                (None, None) => {
                    self.send(&way, "POST", "/api/projects", &json!({ "name": self.id, "set_up": false }))?;
                }
            }
        }
        self.follow();
        Ok(way)
    }

    /// The project the app had there under the id it had before, given the id it has now, with its channels and what was said
    /// in them: the id is changed as that Mythwright starts, so it is started again. An agent brought in was told the old id, in
    /// words this server does not keep, so it is let go first: it is chosen again, and told the new.
    fn carry(self: &Arc<Self>, way: &Way, was: &str) -> Result<Way, Refused> {
        let agents = self.get(way, "/api/agents")?;
        for name in [NAME, OWN] {
            if found(&agents["agents"], "name", name).is_some() {
                self.send(way, "DELETE", &format!("/api/agents/{name}"), &json!({}))?;
            }
        }
        self.engine.as_owner(way.port, |owner| {
            client::json(
                way.port,
                owner,
                "PATCH",
                &format!("/api/projects/{was}"),
                Some(&json!({ "name": self.id, "id": self.id, "move_folder": true })),
            )
        })?;
        self.engine.again()
    }

    /// The channel of one of the app's projects, made the first time it is talked in, with whoever answers in it.
    fn room(self: &Arc<Self>, way: &Way, project: &str) -> Result<String, Refused> {
        if project.is_empty()
            || project.len() > 24
            || !project.bytes().all(|one| one.is_ascii_lowercase() || one.is_ascii_digit())
        {
            return Err(Refused::new(Code::AskedWrongly, "That names no project."));
        }
        let mut rooms = self.rooms.lock().expect("rooms lock");
        if let Some((room, _)) = rooms.iter().find(|(_, one)| *one == project) {
            return Ok(room.clone());
        }
        let name = room_name(project);
        let channels = self.get(way, "/api/channels")?;
        let had = found(&channels["channels"], "name", &name).cloned();
        let one = match had {
            Some(one) => one,
            None => self.send(
                way,
                "POST",
                "/api/channels",
                &json!({ "name": name, "project": self.id, "topic": format!("Questions asked in {}", self.title) }),
            )?,
        };
        let room = one["id"]
            .as_str()
            .ok_or_else(|| Refused::new(Code::NotUnderstood, "It has no place to talk."))?
            .to_string();
        let agents = self.get(way, "/api/agents")?;
        for name in [NAME, OWN] {
            if found(&agents["agents"], "name", name).is_some_and(|one| one["active"] == true) {
                self.bring(way, &room, name)?;
            }
        }
        rooms.insert(room.clone(), project.into());
        Ok(room)
    }

    /// Brings an agent into a channel; one that is in it already stays.
    fn bring(&self, way: &Way, room: &str, name: &str) -> Result<(), Refused> {
        match self.send(
            way,
            "POST",
            &format!("/api/channels/{room}/members"),
            &json!({ "actor": format!("agent:{name}") }),
        ) {
            Err(refused) if refused.status != 409 => Err(refused),
            _ => Ok(()),
        }
    }

    /// Brings an agent into every channel there is.
    fn bring_everywhere(self: &Arc<Self>, way: &Way, name: &str) -> Result<(), Refused> {
        let rooms: Vec<String> = self.rooms.lock().expect("rooms lock").keys().cloned().collect();
        rooms.iter().try_for_each(|room| self.bring(way, room, name))
    }

    fn get(&self, way: &Way, path: &str) -> Result<Value, Refused> {
        client::json(way.port, &way.token, "GET", path, None)
    }

    fn send(&self, way: &Way, method: &str, path: &str, body: &Value) -> Result<Value, Refused> {
        client::json(way.port, &way.token, method, path, Some(body))
    }

    /// All a chat shows as it opens.
    pub fn look(self: &Arc<Self>, project: &str) -> Result<Value, Refused> {
        self.looked(project, false)
    }

    /// The same, with each program here asked again whether it is signed in, because the person asked.
    pub fn check(self: &Arc<Self>, project: &str) -> Result<Value, Refused> {
        self.looked(project, true)
    }

    /// A package that came with Mythwright and is not installed yet, installed: that takes the owner, so in one of the person's it is
    /// theirs to do. One at a time, and each once.
    fn install(&self, way: &Way, package: &str) -> Result<(), Refused> {
        if way.theirs {
            return Err(theirs_to_do(&format!("mw package add {package}")));
        }
        let mut installed = self.installed.lock().expect("installed lock");
        if !installed.contains(package) {
            self.engine.as_owner(way.port, |owner| {
                client::json(way.port, owner, "POST", "/api/packages", Some(&json!({ "name": package })))
            })?;
            installed.insert(package.into());
        }
        Ok(())
    }

    /// Whether one program is signed in: as it is known, unless that is not `enough`, else as `ask` finds it. Whoever wants the same
    /// one meanwhile waits for that answer.
    fn standing_of(&self, program: &str, enough: impl Fn(&Ready) -> bool, ask: impl FnOnce() -> Ready) -> Ready {
        let of = self.ready.lock().expect("ready lock").entry(program.into()).or_default().clone();
        let mut known = of.lock().expect("one program's lock");
        if let Some(ready) = known.as_ref().filter(|one| enough(one)) {
            return ready.clone();
        }
        known.insert(ask()).clone()
    }

    /// Asks a program which models it offers, by its package, sending no prompt: whether it is signed in, and those models kept.
    fn asked(&self, way: &Way, program: &str) -> Ready {
        let said = self.send(way, "POST", &format!("/api/providers/{program}/models"), &json!({}));
        if let Ok(said) = &said {
            self.offers_now(program, said);
        }
        judged(&said)
    }

    /// Whether each program found here is signed in: asked once a session, or `again`, all at once, each as `asked`. A package that is
    /// not installed yet is installed first, as choosing it would; in a Mythwright of the person's, it is left unknown. Whether any was
    /// installed is said with it.
    fn readiness(&self, way: &Way, packages: &Value, again: bool) -> (HashMap<String, Ready>, bool) {
        let mut seen: HashSet<&str> = HashSet::new();
        let mut asking: Vec<(&str, bool)> = Vec::new();
        let mut put = false;
        for list in ["packages", "offered"] {
            for one in packages[list].as_array().into_iter().flatten() {
                let name = one["name"].as_str().unwrap_or_default();
                if one["agent"] != true || one["available"] != true || !seen.insert(name) {
                    continue;
                }
                let installed = list == "packages" || self.install(way, name).is_ok();
                put |= installed && list == "offered";
                asking.push((name, one["models"] == "asked" && installed));
            }
        }
        let known = std::thread::scope(|scope| {
            let each: Vec<_> = asking
                .into_iter()
                .map(|(name, may)| {
                    scope.spawn(move || {
                        let ask = || if may { self.asked(way, name) } else { Ready::Unknown };
                        (name.to_string(), self.standing_of(name, |_| !again, ask))
                    })
                })
                .collect();
            each.into_iter().filter_map(|one| one.join().ok()).collect()
        });
        (known, put)
    }

    /// Asks each program here that was not asked yet whether it is signed in, as the person opens the list of those to switch to, so
    /// that the one they choose is known, or on its way to be.
    pub fn ahead(self: &Arc<Self>) -> Result<Value, Refused> {
        let way = self.open()?;
        let packages = self.get(&way, "/api/packages")?;
        self.readiness(&way, &packages, false);
        Ok(json!({}))
    }

    /// The models a program says it offers, as its check asked them: kept, unless `again` or kept empty for longer than a short while.
    /// Asked with nothing held, so that a look elsewhere never waits on another's asking; a list that came empty never takes the place
    /// of one that came with models.
    fn models_of(&self, way: &Way, adapter: &str, again: bool) -> Value {
        let now = Instant::now();
        let kept = self.offers.lock().expect("offers lock").get(adapter).cloned();
        if let Some((said, asked)) = &kept
            && !again
            && crate::found::kept_still(said, *asked, now)
        {
            return said.clone();
        }
        let said = self.get(way, &format!("/api/providers/{adapter}/models")).unwrap_or(Value::Null);
        self.offers_now(adapter, &said)
    }

    /// Keeps what a program said of its models, and gives what is kept.
    fn offers_now(&self, adapter: &str, said: &Value) -> Value {
        let some = |said: &Value| said["models"].as_array().is_some_and(|all| !all.is_empty());
        let mut offers = self.offers.lock().expect("offers lock");
        match offers.get(adapter) {
            Some((had, _)) if some(had) && !some(said) => had.clone(),
            _ => {
                offers.insert(adapter.to_string(), (said.clone(), Instant::now()));
                said.clone()
            }
        }
    }

    /// Changes the note of which program was brought in to answer, where it is another after. One that cannot be written is done
    /// without: then nothing more is known of what was reported than an answer bears out.
    fn note(&self, change: impl FnOnce(Option<Brought>) -> Option<Brought>) {
        let _held = self.noted.lock().expect("noted lock");
        let file = self.engine.brought_file();
        let had = Brought::read(&file);
        if let Some(note) = change(had.clone()).filter(|note| Some(note) != had.as_ref()) {
            let _ = note.write(&file);
        }
    }

    /// Gives the agent started for the person a model by the id of one its program offers (`default`: its program chooses).
    fn give_model(&self, way: &Way, slot: &Value, model: &str) -> Result<(), Refused> {
        self.send(way, "POST", "/api/agents", &crate::found::with_model(slot, model))?;
        // From now on an answer says what is chosen here, or what its program said, and never what an earlier one did.
        let at = (!["", "default"].contains(&model.trim())).then(now);
        self.note(|had| had.map(|note| Brought { at: note.was.as_ref().and(at), ..note }));
        Ok(())
    }

    fn looked(self: &Arc<Self>, project: &str, again: bool) -> Result<Value, Refused> {
        let way = self.open()?;
        let room = self.room(&way, project)?;
        let agents = self.get(&way, "/api/agents")?;
        let mut packages = self.get(&way, "/api/packages")?;
        let slot = |name: &str| found(&agents["agents"], "name", name).filter(|one| one["active"] == true);
        let mut on = match (slot(NAME), slot(OWN)) {
            (Some(one), _) => json!({ "program": one["adapter"], "own": false, "state": "listening" }),
            // Invited and not come yet is nobody yet.
            (None, Some(one)) if one["external"]["joined"] == true => {
                let wake = waking_words(
                    &self.title,
                    &self.id,
                    &self.engine.command_word(),
                    &format!("http://127.0.0.1:{}", way.port),
                    one["program"].as_str().unwrap_or_default(),
                    &runners::all(&self.runners),
                );
                json!({ "program": one["program"].as_str().unwrap_or("Your agent"), "own": true, "state": standing(&one["external"]).0, "sign": standing(&one["external"]).1, "wake": wake })
            }
            _ => Value::Null,
        };
        let said = self.get(&way, &format!("/api/channels/{room}/messages?limit=200"))?;
        // The model it runs on and those it offers, as they were said: by its program, and by its check.
        if let Some(one) = slot(NAME) {
            let adapter = one["adapter"].as_str().unwrap_or_default().to_string();
            let offers = (!adapter.is_empty()).then(|| self.models_of(&way, &adapter, again));
            // What an earlier program was given, or said, is not this one's: it is neither told nor gone on with.
            let mut foreign = false;
            let mut its = one.clone();
            self.note(|had| {
                let is = truly(one, offers.as_ref(), had.as_ref(), &said["messages"]);
                (its, foreign) = (is.slot, is.foreign);
                is.note
            });
            crate::found::modelled(&mut on, &its, offers.as_ref());
            // Neither chosen nor said: the one its provider marks as its default is chosen for it, as a person's choice would be, so
            // that what is shown is what runs from the first question. A program with a default of its own is given the model that
            // default stands for, by its own id: what it last reported, else what the default's note names. Where neither says, one
            // left from an earlier program is cleared, and its program chooses.
            let give = match (on.get("model"), on.get("chosen"), on["default_is"].as_str()) {
                (None, _, _) if let Some(first) = crate::found::first_model(offers.as_ref()) => Some(first),
                (_, None, Some(id)) => Some((id.to_string(), crate::found::label_of(offers.as_ref(), id))),
                _ => None,
            };
            if let Some((id, name)) = give {
                if self.give_model(&way, one, &id).is_ok() {
                    (on["model"], on["chosen"]) = (json!(name), json!(id));
                }
            } else if foreign {
                let _ = self.give_model(&way, one, "default");
            }
        } else if let Some(one) = slot(OWN).filter(|_| !on.is_null()) {
            let adapter = one["adapter"].as_str().unwrap_or_default().to_string();
            let offers = (!adapter.is_empty()).then(|| self.models_of(&way, &adapter, again));
            crate::found::modelled(&mut on, one, offers.as_ref());
        }
        // Asked only where nobody answers here yet, so that Run one for me offers only what will start.
        let ready = (on.is_null() || again).then(|| self.readiness(&way, &packages, again));
        if ready.as_ref().is_some_and(|(_, put)| *put) {
            packages = self.get(&way, "/api/packages")?;
        }
        let mut programs = listed(&agents, &packages);
        if let Some((ready, _)) = &ready {
            programs = crate::found::offered(programs, ready);
        }
        Ok(
            json!({ "on": on, "room": room_name(project), "programs": programs, "messages": said["messages"].as_array().into_iter().flatten().map(message).collect::<Vec<_>>() }),
        )
    }

    /// Brings one in on a program the person chose, in place of whichever answers, and gives all a chat then shows. Its package is
    /// installed as it is first chosen, which takes the owner. The program is asked first whether it is signed in, where that is not
    /// known, and no other is; only then is anything changed, so that one that cannot be started leaves the one that answers where it
    /// is. `own_gone` is called where that was one the person brought themselves, which is let go.
    pub fn connect(
        self: &Arc<Self>,
        project: &str,
        program: &str,
        told: &str,
        own_gone: impl FnOnce(),
    ) -> Result<Value, Refused> {
        let way = self.open()?;
        self.room(&way, project)?;
        let agents = self.get(&way, "/api/agents")?;
        let packages = self.get(&way, "/api/packages")?;
        let programs = listed(&agents, &packages);
        let Some(chosen) = found(&json!(programs), "name", program).filter(|one| one["here"] == true).cloned() else {
            return Err(Refused::new(
                Code::NoProgram,
                format!("There is no program called {program} on this machine."),
            ));
        };
        if chosen["installed"] == false {
            self.install(&way, program)?;
        }
        let package = found(&packages["packages"], "name", program).or(found(&packages["offered"], "name", program));
        let may = package.is_some_and(|one| one["models"] == "asked");
        // One that was not signed in is asked again: the person may have signed it in since.
        let ready = self.standing_of(
            program,
            |known| *known != Ready::SignedOut,
            || if may { self.asked(&way, program) } else { Ready::Unknown },
        );
        if ready == Ready::SignedOut {
            let title = chosen["title"].as_str().unwrap_or(program);
            let command = chosen["program"].as_str().filter(|one| !one.is_empty()).unwrap_or(program);
            return Err(Refused::new(Code::NoProgram, crate::found::signed_out(title, command)));
        }
        // What it changes in the app it changes by the app's acts, each an event of the app's topic (`emit:`), which the page does at once
        // as the person would: nothing of the app is closed to it. `channels` is where it answers. It reads screen.md in its own folder.
        let scopes = ["channels".to_string(), format!("emit:{}.act", self.id)];
        let mut slot = json!({ "name": NAME, "adapter": program, "project": self.id, "channel": room_name(project), "scopes": scopes, "permission_mode": "edit", "instructions": told });
        // On another program than it had, the slot would keep the model of the old one: it is given the new one's own instead, its
        // default or its first, or none (`""`, where nothing said keeps it) until it says what it offers.
        let had = found(&agents["agents"], "name", NAME);
        let answered = had.filter(|one| one["active"] == true);
        let another = had.is_none_or(|had| had["adapter"] != program);
        let offers = self.models_of(&way, program, false);
        let first = crate::found::usual(Some(&offers)).filter(|_| another);
        if another {
            slot["model"] = json!(first.clone().unwrap_or_default());
        }
        // One at work is stopped first, so that what it was asked is not answered after it is gone.
        let at_work = answered.filter(|one| !one["working"].is_null() || !one["waiting"].is_null());
        if at_work.is_some() {
            self.send(&way, "DELETE", &format!("/api/agents/{NAME}"), &json!({}))?;
        }
        let slot = match self.send(&way, "POST", "/api/agents", &slot) {
            Ok(slot) => slot,
            Err(refused) => {
                if at_work.is_some() {
                    // Said by its name alone, it is back as it was.
                    let _ = self.send(&way, "POST", "/api/agents", &json!({ "name": NAME }));
                }
                return Err(refused);
            }
        };
        if another {
            let was = had.and_then(|had| had["model_reported"].as_str()).map(Into::into);
            let note =
                Brought { program: program.into(), made: slot["created"].as_i64(), at: first.map(|_| now()), was };
            self.note(|_| Some(note));
        }
        // One that answered is in every channel there is already.
        if answered.is_none() {
            self.bring_everywhere(&way, NAME)?;
        }
        if found(&agents["agents"], "name", OWN)
            .is_some_and(|one| one["active"] == true && one["external"]["joined"] == true)
        {
            own_gone();
            let _ = fs::remove_dir_all(self.engine.door_folder());
            self.send(&way, "DELETE", &format!("/api/agents/{OWN}"), &json!({}))?;
        }
        self.looked(project, false)
    }

    /// Invites one the person runs themselves: what is pasted to an agent that runs commands, and what an app that cannot is
    /// given. The invitation works once, within the hour.
    pub fn invite(self: &Arc<Self>, project: &str, told: &str) -> Result<Value, Refused> {
        let way = self.open()?;
        self.room(&way, project)?;
        // As the one started for them, and `projects:read` beside, which reads screen.md and its instructions from the app's project there
        // (it works in a folder of its own), and `inbox`, where it is asked. Nothing of the app is changed by a file there: by the acts.
        let invitation = self.invitation(&way)?;
        self.tell_own(&way, told)?;
        Ok(invitation_words(
            &self.title,
            &self.id,
            &self.engine.command_word(),
            &format!("http://127.0.0.1:{}", way.port),
            &invitation,
            &runners::all(&self.runners),
        ))
    }

    /// An invitation for one of the person's own, which works once, within the hour: the same scopes whichever way it comes in.
    fn invitation(self: &Arc<Self>, way: &Way) -> Result<String, Refused> {
        let scopes = ["channels".to_string(), "projects:read".into(), "inbox".into(), format!("emit:{}.act", self.id)];
        let invited =
            self.send(way, "POST", "/api/agent/invite", &json!({ "name": OWN, "project": self.id, "scopes": scopes }))?;
        self.bring_everywhere(way, OWN)?;
        let plain = |one: &str| one.bytes().all(|one| one.is_ascii_alphanumeric() || b"_.~-".contains(&one));
        invited["invitation"]
            .as_str()
            .filter(|one| plain(one))
            .map(Into::into)
            .ok_or_else(|| Refused::new(Code::NotUnderstood, "The invitation it gave cannot be written in a command."))
    }

    /// What one of the person's own reads first, as a file of the app's project there.
    fn tell_own(&self, way: &Way, told: &str) -> Result<(), Refused> {
        self.send(way, "PUT", &format!("/api/projects/{}/file", self.id), &json!({ "path": TOLD, "content": told }))?;
        Ok(())
    }

    /// Readies the app's MCP door for a project's chat: the channel there, and what the agent that comes in through it reads first.
    /// It is let in as an app connects (`door`), not before, so that an app connected days later still comes in.
    pub fn ready_door(self: &Arc<Self>, project: &str, told: &str) -> Result<(), Refused> {
        let way = self.open()?;
        self.room(&way, project)?;
        self.tell_own(&way, told)
    }

    /// Mythwright's own MCP door over standard input and output, run as one of the person's own, which the app's door over HTTP
    /// passes each message to: the same tool, held to the same scopes, as a person's app given the command would have. The agent
    /// is let in again where `fresh` (an app connected anew) or where no credential is kept for the address it is at now; `app` is the
    /// name the connecting app gave itself, kept on its seat as the program it works with.
    pub fn door(self: &Arc<Self>, app: Option<&str>, fresh: bool) -> Result<Command, Refused> {
        let way = self.open()?;
        let at = format!("http://127.0.0.1:{}", way.port);
        let folder = self.engine.door_folder();
        let marker = folder.join("joined");
        if fresh || fs::read_to_string(&marker).ok().as_deref() != Some(at.as_str()) {
            let _ = fs::remove_file(&marker);
            self.join_door(&way, &at, app)?;
            keep(&marker, &at).map_err(|error| Refused::new(Code::DidNotStart, error.to_string()))?;
        }
        let mut command = self.engine.door_command();
        command.args(["mcp", "--as", OWN, "--url", &at]);
        Ok(command)
    }

    /// Lets one of the person's own in by an invitation it hands over at once, as `agent join` does, its credential kept in the
    /// door's folder alone.
    fn join_door(self: &Arc<Self>, way: &Way, at: &str, app: Option<&str>) -> Result<(), Refused> {
        let invitation = self.invitation(way)?;
        let folder = self.engine.door_folder();
        let broke =
            |says: String| Refused::new(Code::ItRefused, format!("The app over MCP could not be let in: {says}"));
        fs::create_dir_all(&folder).map_err(|error| broke(error.to_string()))?;
        #[cfg(unix)]
        fs::set_permissions(&folder, std::os::unix::fs::PermissionsExt::from_mode(0o700))
            .map_err(|error| broke(error.to_string()))?;
        let named = app
            .map(str::trim)
            .filter(|one| !one.is_empty() && one.len() <= 60 && one.chars().all(|one| !one.is_control()))
            .unwrap_or("An app over MCP");
        let mut child = self
            .engine
            .door_command()
            .args(["agent", "join", "--url", at, "--program", named])
            .stdin(Stdio::piped())
            .stdout(Stdio::null())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|error| broke(error.to_string()))?;
        // On standard input, so that it is in no list of what runs here.
        if let Some(mut to) = child.stdin.take() {
            let _ = to.write_all(format!("{invitation}\n").as_bytes());
        }
        let out = child.wait_with_output().map_err(|error| broke(error.to_string()))?;
        if !out.status.success() {
            let said = String::from_utf8_lossy(&out.stderr);
            return Err(broke(said.trim().lines().last().unwrap_or("it ended, and said nothing").to_string()));
        }
        Ok(())
    }

    /// Where the runners are.
    pub fn runners(&self) -> &Path {
        &self.runners
    }

    /// The app's name, as people read it.
    pub fn title(&self) -> &str {
        &self.title
    }

    /// What one that comes in through the app's MCP door is told to do, as an app given the command is told to say to it.
    pub fn said_over_mcp(&self) -> String {
        say_words(&self.title, &self.id)
    }

    /// Gives the agent started for the person the model chosen for it, by the id of one its program offers (`default`: its program
    /// chooses), as `mw agent set` does; its next question is asked on it. Any other id is refused, and one of the person's own
    /// chooses its own model.
    pub fn choose_model(self: &Arc<Self>, model: &str) -> Result<Value, Refused> {
        let way = self.open()?;
        let agents = self.get(&way, "/api/agents")?;
        let active = |name: &str| found(&agents["agents"], "name", name).filter(|one| one["active"] == true);
        let Some(slot) = active(NAME) else {
            if active(OWN).is_some() {
                return Err(Refused::new(
                    Code::OwnModel,
                    "Only the agent Moonforge starts for you can be given a model here: one of your own chooses its own.",
                ));
            }
            return Err(Refused::new(Code::NotThere, "No agent answers here to be given a model: bring one in first."));
        };
        let adapter = slot["adapter"].as_str().unwrap_or_default();
        // What it offers as it was last read, and read again where that does not have it: the page lists only what was read.
        let offered = |again: bool| {
            let offers = (!adapter.is_empty()).then(|| self.models_of(&way, adapter, again));
            crate::found::offers_model(offers.as_ref(), model)
        };
        if !offered(false) && !offered(true) {
            let shown: String = model.chars().take(60).collect();
            return Err(Refused::new(
                Code::AskedWrongly,
                format!("Its program offers no model called \"{shown}\": choose one of those its list shows."),
            ));
        }
        self.give_model(&way, slot, model)?;
        Ok(json!({ "model": model }))
    }

    /// Lets go of whichever there is.
    pub fn leave(self: &Arc<Self>) -> Result<Value, Refused> {
        // The credential of one that came in through the door is nobody's once it is let go: what is kept of it goes too.
        let _ = fs::remove_dir_all(self.engine.door_folder());
        let way = self.open()?;
        let agents = self.get(&way, "/api/agents")?;
        for name in [NAME, OWN] {
            if found(&agents["agents"], "name", name).is_some_and(|one| one["active"] == true) {
                self.send(&way, "DELETE", &format!("/api/agents/{name}"), &json!({}))?;
            }
        }
        Ok(json!({}))
    }

    pub fn say(self: &Arc<Self>, project: &str, text: &str) -> Result<Value, Refused> {
        let way = self.open()?;
        let room = self.room(&way, project)?;
        self.send(&way, "POST", &format!("/api/channels/{room}/messages"), &json!({ "body": text }))
    }

    /// The way to its Mythwright with programs run there: looked at before the first, and turned on.
    fn able(self: &Arc<Self>) -> Result<Way, Refused> {
        let way = self.open()?;
        let mut runs = self.runs.lock().expect("runs lock");
        if !*runs {
            if self.get(&way, "/api/code")?["off"].is_string() {
                if way.theirs {
                    return Err(theirs_to_do(&format!("mw package add {RUNS}")));
                }
                self.engine.as_owner(way.port, |owner| {
                    client::json(way.port, owner, "POST", "/api/packages", Some(&json!({ "name": RUNS })))
                })?;
            }
            let words = "What is run here is written in the app.\n";
            self.send(
                &way,
                "PUT",
                &format!("/api/projects/{}/file", self.id),
                &json!({ "path": PAGE, "content": words }),
            )?;
            *runs = true;
        }
        drop(runs);
        Ok(way)
    }

    /// The languages whose own tool is on this machine, by their names.
    pub fn runs(self: &Arc<Self>) -> Result<Value, Refused> {
        let way = self.able()?;
        let said = self.get(&way, "/api/code")?;
        let ready: Vec<&Value> = said["runners"]
            .as_array()
            .into_iter()
            .flatten()
            .filter(|one| one["ready"] == true)
            .flat_map(|one| one["languages"].as_array().into_iter().flatten())
            .collect();
        Ok(json!({ "ready": ready }))
    }

    /// Runs a program somebody wrote, as Mythwright runs a page's code: what came of it, or what they are to be asked first (`asks`).
    /// Nothing of it is kept as the page's own, so it is the person's, who typed it.
    pub fn run(self: &Arc<Self>, said: &Value) -> Result<Value, Refused> {
        let (Some(code), Some(language)) = (said["code"].as_str(), said["language"].as_str()) else {
            return Err(Refused::new(Code::AskedWrongly, "That says no program, or not its language."));
        };
        let way = self.able()?;
        let asked = json!({ "page": format!("file:{}:{PAGE}", self.id), "block": 0, "code": code, "language": language, "allow": said["allow"] });
        self.send(&way, "POST", "/api/code/run", &asked)
    }

    /// What the person sees in a window, written where the agent works: it looks by reading it. A window that `yields` leaves the
    /// screen of another that was written since its own.
    pub fn screen(self: &Arc<Self>, project: &str, text: &str, window: Window, yields: bool) -> Result<Value, Refused> {
        let way = self.open()?;
        let _held = self.screens.lock().expect("screens lock");
        if !self.windows.shows(project, window, yields) {
            return Ok(json!({ "shown": false }));
        }
        self.send(
            &way,
            "PUT",
            &format!("/api/projects/{}/file", self.id),
            &json!({ "path": "screen.md", "content": text }),
        )
    }

    /// Whether an act the agent asked for, by its id, is this window's to do.
    pub fn takes(&self, act: &str, window: Window) -> bool {
        self.windows.takes(act, window)
    }

    /// An address for a page it attached, which shows that page and is good for nothing else.
    pub fn show(self: &Arc<Self>, attachment: &str) -> Result<Value, Refused> {
        if attachment.is_empty() || !attachment.bytes().all(|one| one.is_ascii_alphanumeric() || one == b'_') {
            return Err(Refused::new(Code::AskedWrongly, "That names no page."));
        }
        let way = self.open()?;
        let html = client::text(way.port, &way.token, "GET", &format!("/api/attachments/{attachment}/view"), None)?;
        Ok(self.place(html))
    }

    /// The words of a file it attached, as they are.
    pub fn read(self: &Arc<Self>, attachment: &str) -> Result<Value, Refused> {
        if attachment.is_empty() || !attachment.bytes().all(|one| one.is_ascii_alphanumeric() || one == b'_') {
            return Err(Refused::new(Code::AskedWrongly, "That names no file."));
        }
        let way = self.open()?;
        Ok(
            json!({ "text": client::text(way.port, &way.token, "GET", &format!("/api/attachments/{attachment}"), None)? }),
        )
    }

    /// The same for a page the app keeps itself.
    pub fn place(&self, html: String) -> Value {
        let at = crate::secret();
        let mut shown = self.shown.lock().expect("shown lock");
        if shown.len() > 50 {
            shown.clear();
        }
        shown.insert(at.clone(), html);
        json!({ "at": format!("/made/{at}") })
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
    fn follow(self: &Arc<Self>) {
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
                        let rooms = this.rooms.lock().expect("rooms lock").clone();
                        if let Some(mut said) = passed(&event, &rooms, &this.windows.project(), &act) {
                            // What it says it is at is no act: every window shows it.
                            if said["kind"] == "act" && said["given"]["act"] != "doing" {
                                this.windows.offers(&mut said);
                            }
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

/// The programs an agent may be run on here, as they are shown: those of the packages, installed or not, and before them any of the
/// person's own, said as the Mythwright was started.
fn listed(agents: &Value, packages: &Value) -> Vec<Value> {
    let mut programs: Vec<Value> = Vec::new();
    for (list, installed) in [("packages", true), ("offered", false)] {
        for one in packages[list].as_array().into_iter().flatten().filter(|one| one["agent"] == true) {
            if !programs.iter().any(|had| had["name"] == one["name"]) {
                programs.push(json!({ "name": one["name"], "title": one["title"], "program": one["program"], "here": one["available"], "installed": installed }));
            }
        }
    }
    for one in agents["providers"].as_array().into_iter().flatten().filter(|one| one["kind"] == "command") {
        programs.insert(0, json!({ "name": one["name"], "title": one["title"].as_str().or(one["name"].as_str()), "here": true, "installed": true }));
    }
    programs
}

/// How one of the person's own stands, and when anything was last heard of it: it listens, it has asked for something lately and so is
/// at work somewhere, or nothing has come of it for a while.
pub fn standing(external: &Value) -> (&'static str, Option<i64>) {
    let sign =
        ["connected", "working", "last_connected", "last_worked"].iter().filter_map(|one| external[one].as_i64()).max();
    let state = if !external["connected"].is_null() {
        "listening"
    } else if !external["working"].is_null() {
        "working"
    } else {
        "away"
    };
    (state, sign)
}

/// A message as the page takes it.
fn message(one: &Value) -> Value {
    let agent = one["author"].as_str().is_some_and(|who| who.starts_with("agent:"));
    let pages = one["attachments"].as_array().into_iter().flatten().filter_map(|one| {
        let name = one["name"].as_str()?.to_ascii_lowercase();
        let lesson = name.ends_with(".md");
        (lesson || name.ends_with(".html")).then(|| json!({ "id": one["id"], "name": one["name"], "lesson": lesson }))
    });
    json!({ "id": one["id"], "agent": agent, "name": one["author_name"], "text": one["body"], "at": one["created"], "pages": pages.collect::<Vec<_>>() })
}

/// The channel of one of the app's projects: the first has the plain name.
fn room_name(project: &str) -> String {
    if project == "first" { ROOM.into() } else { format!("{ROOM}-{project}") }
}

/// What of an event is a page's to hear, and in which project (`in`): of the app's own channels and agents alone, and an act only
/// where the agent itself said it, done in the project whose screen it was last shown.
pub fn passed(event: &Value, rooms: &HashMap<String, String>, seen: &str, act: &str) -> Option<Value> {
    let (topic, data) = (event["topic"].as_str()?, &event["data"]);
    let of = |room: &Value| rooms.get(room.as_str()?.trim_start_matches("channel:"));
    if topic == act {
        return [NAME, OWN]
            .iter()
            .any(|one| event["source"]["actor"] == format!("agent:{one}"))
            .then(|| json!({ "kind": "act", "in": seen, "given": data }));
    }
    if topic == "channel.message" {
        return of(&data["channel"])
            .map(|project| json!({ "kind": "message", "in": project, "message": message(data) }));
    }
    if data["slot"] != NAME && data["slot"] != OWN {
        return None;
    }
    // It came, went or was let go: whoever shows it looks again.
    if topic.starts_with("agent.slot.") {
        return Some(json!({ "kind": "again" }));
    }
    let project = of(&data["channel"]).or_else(|| of(&data["thread"]));
    Some(match topic {
        "agent.turn.queued" => json!({ "kind": "asked", "in": project }),
        "agent.output" => json!({ "kind": "doing", "in": project, "text": data["text"] }),
        "agent.planned" => json!({ "kind": "planned", "in": project, "tasks": data["tasks"] }),
        "agent.turn.finished" => {
            json!({ "kind": "over", "in": project, "ok": data["ok"], "says": data["error"], "code": Code::TurnFailed as u16 })
        }
        _ => return None,
    })
}

/// What one that no runner knows is told of waiting. Only some programs are woken by a command that ends in the background; any other
/// has to stay in its turn, waiting in front, or it hears nothing more.
const UNKNOWN_WAITS: &str = "if your program wakes you when a command in the background ends, run it in the background. If it does not, or you are not sure, run it in the foreground, and let it run as long as your program lets a command run.";

/// How one of the person's own waits, as the runner of its program says it. `program` is what it said it is; where that is not known
/// yet, whichever it is finds itself in the words: each program a runner speaks of, and then any other.
fn waiting(mw: &str, at: &str, program: Option<&str>, runners: &[Runner]) -> String {
    let speak: Vec<(&Runner, &str)> = runners.iter().filter_map(|one| Some((one, one.waits.as_deref()?))).collect();
    let how = match program {
        Some(said) => sentence(speak.iter().find(|(one, _)| one.is_of(said)).map_or(UNKNOWN_WAITS, |(_, waits)| waits)),
        None if speak.is_empty() => sentence(UNKNOWN_WAITS),
        None => {
            let each: String = speak.iter().map(|(one, waits)| format!("If you are {}, {waits} ", one.title)).collect();
            format!("{each}Any other program: {UNKNOWN_WAITS}")
        }
    };
    format!(
        "{mw} --as {OWN} --url '{at}' agent connect --wait 1800\nIt ends with my next question, or after half an hour with none. {how} Run it again each time it ends, whether or not there was a question. Each time costs tokens, so do not ask sooner whether it has ended. Do not end your turn and do not tell me that you are waiting: a turn that ends leaves me with nobody to ask. Go on until I say stop."
    )
}

/// Words that go on from others, as a sentence of their own.
fn sentence(words: &str) -> String {
    let mut all = words.chars();
    all.next().map(|first| first.to_uppercase().chain(all).collect()).unwrap_or_default()
}

/// What wakes one that has stopped, pasted into the same conversation of its own, which still knows the rest. `program` is what it said
/// it is as it joined, or nothing.
pub fn waking_words(title: &str, id: &str, mw: &str, at: &str, program: &str, runners: &[Runner]) -> String {
    format!(
        "There is a question for you in {title}. Read what I see with {mw} --as {OWN} --url '{at}' file read {id} screen.md, answer me there as you were told, and then go on waiting: {}",
        waiting(mw, at, Some(program), runners)
    )
}

/// The words that bring in an agent of the person's own: lines for one that runs commands, and for an app that cannot, the
/// command to run once, what goes in its settings and what to say to it. Which program they are pasted to is not known yet.
pub fn invitation_words(title: &str, id: &str, mw: &str, at: &str, invitation: &str, runners: &[Runner]) -> Value {
    let join =
        |program: &str| format!("printf '%s' '{invitation}' | {mw} agent join --url '{at}' --program \"{program}\"");
    let lines = [
        format!(
            "Help me in {title}, an app I have open: see what I see there and answer my questions in it. Change none of my files."
        ),
        format!("Join as {OWN} (the invitation works once, within the hour): {}", join("<the program you are>")),
        format!("Then read everything you are told: {mw} --as {OWN} --url '{at}' file read {id} {TOLD}"),
        format!("Then wait for my questions, and after each answer wait again: {}", waiting(mw, at, None, runners)),
    ];
    let config = json!({ "mcpServers": { id: { "command": mw, "args": ["mcp", "--as", OWN, "--url", at] } } });
    json!({ "lines": lines.join("\n"), "app": { "join": join("<the app's name>"), "config": serde_json::to_string_pretty(&config).unwrap_or_default(), "say": say_words(title, id) } })
}

/// What an app that reaches the app through the mw tool is to do: said to it by the person, or told it by the app's MCP door.
pub fn say_words(title: &str, id: &str) -> String {
    [
        format!("Help me in {title}, an app I have open, through your mw tool: see what I see there and answer my questions in it. Change none of my files."),
        format!("First read everything you are told: the mw tool with [\"file\", \"read\", \"{id}\", \"{TOLD}\"]. Where it names a command, give the tool its words after mw, leaving out --as and --url."),
        "For my questions call it with [\"agent\", \"connect\", \"--wait\", \"110\"], which gives the next one; call it again after each answer, and each time it gives none. Do not end your turn while I have not said stop: nothing can wake you once it has ended.".to_string(),
    ]
    .join("\n")
}
