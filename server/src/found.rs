//! Where an agent's programs are found, and whether each is ready to be started for the person.
//!
//! Opened from the Start menu through WSL, or from a single download, this server has next to no `PATH` of its own, and the one a
//! build saved is as old as that build. So as it starts it asks the person's own login shell for its `PATH`, and the Mythwright it
//! runs, and every program that one starts, are given that, joined with the one it was started with and the saved one, which is
//! kept only for when the shell does not answer.
//!
//! On Windows itself, where a program opened from the Start menu has the environment Explorer had as the person signed in, the
//! same would be the person's own `Path` and the machine's as the registry keeps them now (`HKCU\Environment` and
//! `HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment`), each expanded. That is not built: nothing asks it yet.
//!
//! Whether a program is signed in is asked of the Mythwright it runs in, which starts the program as a turn would and asks it which
//! models it offers, sending no prompt (`/api/providers/{name}/models`, the same as `mw agent try`). That is done once a session for
//! each: as the chat is first opened with nobody answering in it, as the person opens the list of those to switch to, or as they choose
//! it, whichever is first; and again when the person asks. Never as the server starts, and never by itself.

use std::collections::HashMap;
use std::ffi::{OsStr, OsString};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::OnceLock;
use std::sync::mpsc::channel;
use std::time::{Duration, Instant};

use serde_json::{Value, json};

use crate::client::Refused;

/// How long the person's login shell is given to say its `PATH`.
pub const SHELL_WITHIN: Duration = Duration::from_secs(3);

/// What comes before the `PATH` in what the shell prints, so that whatever its start-up files print is not taken for it.
const MARK: &str = "moonforge-path=";

/// The `PATH` found as this server started, which every program it starts is given.
static FOUND: OnceLock<OsString> = OnceLock::new();

/// Where the `PATH` that was found came from, as the server's log says it.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Source {
    /// The person's login shell said it.
    Shell,
    /// The shell did not say it in time, or there is none: what this was started with and what the build saved.
    Saved,
}

/// The person's login shell: the one `SHELL` says, else the one the system's list of accounts gives whoever has this home.
pub fn login_shell() -> Option<PathBuf> {
    let said = std::env::var_os("SHELL").map(PathBuf::from).filter(|one| one.is_absolute() && one.is_file());
    said.or_else(|| {
        let home = std::env::var("HOME").ok()?;
        let accounts = std::fs::read_to_string("/etc/passwd").ok()?;
        accounts.lines().find_map(|line| {
            let fields: Vec<&str> = line.split(':').collect();
            (fields.len() == 7 && fields[5] == home).then(|| PathBuf::from(fields[6])).filter(|one| one.is_file())
        })
    })
}

/// The `PATH` the login shell `shell` says, asked as `shell -lc` with nothing on its input, within `within`; nothing else of what it
/// prints is read. None where it says none in time, or something that is no `PATH`.
pub fn login_path(shell: &Path, within: Duration) -> Option<String> {
    let mut child = Command::new(shell)
        .args(["-lc", &format!("printf '\\n{MARK}%s' \"$PATH\"")])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .ok()?;
    let out = child.stdout.take()?;
    let (to, from) = channel();
    std::thread::spawn(move || {
        let mut all = Vec::new();
        let _ = out.take(1 << 20).read_to_end(&mut all);
        let _ = to.send(all);
    });
    let said = from.recv_timeout(within);
    let _ = child.kill();
    let _ = child.wait();
    let said = String::from_utf8(said.ok()?).ok()?;
    let path = said.rsplit_once(MARK)?.1;
    let whole = !path.is_empty() && !path.contains(['\n', '\r', '\0']);
    whole.then(|| path.to_string())
}

/// The folders of each `PATH`, in the order given, each once: what is not a whole path is left out.
pub fn joined(parts: &[&OsStr]) -> OsString {
    let mut folders: Vec<PathBuf> = Vec::new();
    for part in parts {
        for one in std::env::split_paths(part) {
            if one.is_absolute() && !folders.contains(&one) {
                folders.push(one);
            }
        }
    }
    std::env::join_paths(folders).unwrap_or_default()
}

/// The `PATH` programs are started with: the login shell's first, where it says one, then `inherited` and `saved`.
pub fn found(
    shell: Option<&Path>,
    within: Duration,
    inherited: Option<&OsStr>,
    saved: Option<&str>,
) -> (OsString, Source) {
    #[cfg(unix)]
    let fresh = shell.and_then(|shell| login_path(shell, within));
    // Windows has no login shell to ask: see the module's words for what would be asked there.
    #[cfg(not(unix))]
    let fresh: Option<String> = {
        let _ = (shell, within);
        None
    };
    let from = if fresh.is_some() { Source::Shell } else { Source::Saved };
    let parts: Vec<&OsStr> =
        [fresh.as_deref().map(OsStr::new), inherited, saved.map(OsStr::new)].into_iter().flatten().collect();
    (joined(&parts), from)
}

/// Finds the `PATH` once, as the server starts, from the shell, what it was started with and what the build saved in `data`.
pub fn find(data: &Path) -> (OsString, Source) {
    let saved = std::fs::read_to_string(data.join("path")).ok();
    let inherited = std::env::var_os("PATH");
    let found = found(login_shell().as_deref(), SHELL_WITHIN, inherited.as_deref(), saved.as_deref());
    let _ = FOUND.set(found.0.clone());
    found
}

/// The `PATH` found as this server started, where it was looked for.
pub fn path() -> Option<&'static OsStr> {
    FOUND.get().map(OsString::as_os_str)
}

/// How a program found here stands.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Ready {
    /// It started, signed in, and said which models it offers.
    Yes,
    /// It is there, and did not start signed in.
    SignedOut,
    /// It cannot be asked without being given work, or its package is not there to ask it with.
    Unknown,
}

/// What the Mythwright's answer to asking a program's models says of it: refused for what the program did, it is not signed in;
/// refused for anything of this server's own asking, nothing is known.
pub fn judged(asked: &Result<Value, Refused>) -> Ready {
    match asked {
        Ok(_) => Ready::Yes,
        Err(refused) if [0, 401, 403, 404].contains(&refused.status) => Ready::Unknown,
        Err(_) => Ready::SignedOut,
    }
}

/// The programs a chat is given, each with whether it is `ready` (true, false, or null where nothing is known) and, where it is
/// there but not signed in, what `says` so.
pub fn offered(programs: Vec<Value>, ready: &HashMap<String, Ready>) -> Vec<Value> {
    programs
        .into_iter()
        .map(|mut one| {
            let name = one["name"].as_str().unwrap_or_default().to_string();
            let state = if one["here"] == true { ready.get(&name) } else { None };
            one["ready"] = match state {
                Some(Ready::Yes) => json!(true),
                Some(Ready::SignedOut) => json!(false),
                _ => Value::Null,
            };
            if state == Some(&Ready::SignedOut) {
                let title = one["title"].as_str().unwrap_or(&name).to_string();
                let command = one["program"].as_str().filter(|one| !one.is_empty()).unwrap_or(&name).to_string();
                one["says"] = json!(signed_out(&title, &command));
            }
            one
        })
        .collect()
}

/// What is said of a program that is there and not signed in.
pub fn signed_out(title: &str, command: &str) -> String {
    format!("{title} is installed, but not signed in: run `{command}` in a terminal once to sign in.")
}

/// What is known of the model an agent runs on, put on what Ask is told of it (`on`), as it was said, for the page to make readable
/// (src/ask/models.ts): `model`, as the carried Mythwright names it (`model_name` of its slot); `chosen`, the id chosen for its slot;
/// `reported`, the id its program last said it ran on; and `models`, those its program said it offers, each by its id, its label, its
/// note and whether it is its program's own default; and `default_is`, the id of the one its program's own default stands for
/// (`stands_for`), worked out here alone, which the page marks and names. Each only where it was said: none is guessed, and none is
/// written in here.
pub fn modelled(on: &mut Value, slot: &Value, offers: Option<&Value>) {
    let said = |value: &Value| value.as_str().map(str::trim).filter(|one| !one.is_empty()).map(|one| json!(one));
    for (into, from) in [("model", "model_name"), ("chosen", "model"), ("reported", "model_reported")] {
        if let Some(value) = said(&slot[from]) {
            on[into] = value;
        }
    }
    let named: Vec<Value> = offers
        .and_then(|said| said["models"].as_array())
        .into_iter()
        .flatten()
        .filter_map(|one| {
            let id = one["id"].as_str().map(str::trim).filter(|id| !id.is_empty())?;
            let label = one["label"].as_str().map(str::trim).filter(|label| !label.is_empty()).unwrap_or(id);
            Some(json!({ "id": id, "name": label, "note": one["note"].as_str().map(str::trim).unwrap_or_default(), "default": one["default"] == true }))
        })
        .collect();
    if !named.is_empty() {
        on["models"] = json!(named);
    }
    // What it reported tells what its default stands for only while nothing is chosen: else it ran on what was.
    let unchosen = said(&slot["model"]).is_none_or(|one| one == "default");
    let reported = slot["model_reported"].as_str().filter(|_| unchosen);
    let own_default = offers
        .and_then(|said| said["models"].as_array())
        .is_some_and(|all| all.iter().any(|one| one["id"] == "default"));
    if let Some(id) = stands_for(offers, reported).filter(|_| own_default) {
        on["default_is"] = json!(id);
    }
}

/// What is sent to the carried Mythwright to give a slot another model, as `mw agent set NAME --model M` sends it: its name and the
/// model alone, so that all else of it is kept as it is there; `default`, or nothing, as `""`, which is what clears a slot's model
/// (where `null` would keep it), so that its program chooses.
pub fn with_model(slot: &Value, model: &str) -> Value {
    let model = model.trim();
    json!({ "name": slot["name"], "model": if model == "default" { "" } else { model } })
}

/// Whether a model's id is one of those its program said it offers: nothing else is ever sent for a slot.
pub fn offers_model(offers: Option<&Value>, id: &str) -> bool {
    !id.trim().is_empty()
        && offers.and_then(|said| said["models"].as_array()).is_some_and(|all| all.iter().any(|one| one["id"] == id))
}

/// How long a list of models that came empty is kept before its program is asked again: one that came with models is kept all
/// session, and one asked before its program answered is empty, so is asked again soon, but not at every look.
pub const EMPTY_KEPT: Duration = Duration::from_secs(30);

/// Whether what a program said of its models, asked at `asked`, is still taken at `now` rather than asked again.
pub fn kept_still(said: &Value, asked: Instant, now: Instant) -> bool {
    said["models"].as_array().is_some_and(|all| !all.is_empty()) || now.saturating_duration_since(asked) < EMPTY_KEPT
}

/// The model to run on where none was chosen and its program has said none: the one its provider marks as its default, or else its
/// first, by its id and the name a person is shown; none where it offers none, or where its program has a default of its own.
pub fn first_model(offers: Option<&Value>) -> Option<(String, String)> {
    // A program with a default of its own (an entry `default`) runs on it where none is chosen, and its note says which: none is chosen.
    if offers.and_then(|said| said["models"].as_array()).is_some_and(|all| all.iter().any(|one| one["id"] == "default"))
    {
        return None;
    }
    let all: Vec<&Value> = offers
        .and_then(|said| said["models"].as_array())
        .into_iter()
        .flatten()
        .filter(|one| one["id"].as_str().map(str::trim).is_some_and(|id| !id.is_empty() && id != "default"))
        .collect();
    let one = all.iter().find(|one| one["default"] == true).or(all.first())?;
    let id = one["id"].as_str()?.trim().to_string();
    let name = label_of(offers, &id);
    Some((id, name))
}

/// The id of the model a program runs on as it is brought in: its default, or its first, or the one that a default of its own is
/// known to stand for. None where it says none, or does not say which that is.
pub fn usual(offers: Option<&Value>) -> Option<String> {
    first_model(offers).map(|(id, _)| id).or_else(|| stands_for(offers, None))
}

/// The name a person is shown for the offered model of this id: its label, or its id where it has none.
pub fn label_of(offers: Option<&Value>, id: &str) -> String {
    offers
        .and_then(|said| said["models"].as_array())
        .and_then(|all| all.iter().find(|one| one["id"] == id))
        .and_then(|one| one["label"].as_str())
        .map(str::trim)
        .filter(|label| !label.is_empty())
        .unwrap_or(id)
        .to_string()
}

/// Which offered model a program's own default stands for, by the id it is chosen by (its alias): the one whose id is a word of the
/// model it last reported running on, else the one the default entry's note names ("… Swift 2.1 …"), by its label or its own note; none
/// where neither says. Never `default` itself, and no model's name is written in here.
pub fn stands_for(offers: Option<&Value>, reported: Option<&str>) -> Option<String> {
    let all: Vec<&Value> = offers.and_then(|said| said["models"].as_array()).into_iter().flatten().collect();
    let text = |one: &Value, field: &str| one[field].as_str().unwrap_or_default().trim().to_string();
    let models: Vec<&&Value> =
        all.iter().filter(|one| !text(one, "id").is_empty() && text(one, "id") != "default").collect();
    if let Some(reported) = reported.map(str::to_lowercase).filter(|one| !one.is_empty()) {
        let words: Vec<&str> = reported.split(|one: char| !one.is_ascii_alphanumeric()).collect();
        if let Some(one) = models.iter().find(|one| words.contains(&text(one, "id").to_lowercase().as_str())) {
            return Some(text(one, "id"));
        }
    }
    let note = all.iter().find(|one| text(one, "id") == "default").map(|one| text(one, "note"))?;
    let words: Vec<&str> =
        note.split(|one: char| one.is_whitespace() || "(),·:;".contains(one)).filter(|one| !one.is_empty()).collect();
    let named = words.windows(2).find(|pair| {
        pair[0].chars().next().is_some_and(char::is_uppercase)
            && pair[0].chars().all(char::is_alphabetic)
            && pair[1].chars().next().is_some_and(|one| one.is_ascii_digit())
            && pair[1].chars().all(|one| one.is_ascii_digit() || one == '.')
    })?;
    let (name, version) = (named[0].to_lowercase(), format!("{} {}", named[0], named[1]));
    models
        .iter()
        .find(|one| {
            text(one, "label").to_lowercase() == name
                || text(one, "id").to_lowercase() == name
                || text(one, "note").contains(&version)
        })
        .map(|one| text(one, "id"))
}
