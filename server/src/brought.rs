//! Which of what the carried Mythwright says of the agent's model is of the program that answers now.
//!
//! It keeps one slot for the agent, and with it the model chosen last and the one a program last said it ran on. Given another
//! program, the slot keeps both, though they are the old one's. So what was said until then is noted as a program is brought in, and
//! is not taken for the new one's until it says so itself: it says another, or an answer it has given since carries that very one.
//! A model that was reported is never held against the program's list, which may leave out a dated or fuller id; a model that was
//! chosen always is, since only one of those listed is ever chosen here.
//!
//! A slot with no note is one from before there were notes. Its model was then kept from one program to the next, so what was
//! reported is believed only where an answer since the slot was last changed bears it out.

use std::fs;
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

use serde_json::{Value, json};

use crate::found::offers_model;

/// A program as it was brought in to answer.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Brought {
    pub program: String,
    /// When its slot was made there, as that Mythwright says it: a slot of the same name made again is another.
    pub made: Option<i64>,
    /// The model that a program before it last said it ran on; none once this one has said any.
    pub was: Option<String>,
    /// Since when a model is chosen for it. From then on an answer that carries `was` is this program's own word; with none
    /// chosen, that Mythwright puts what was last reported on an answer whose program said nothing.
    pub at: Option<i64>,
}

fn said(one: &Value) -> Option<String> {
    one.as_str().map(str::trim).filter(|one| !one.is_empty()).map(Into::into)
}

/// The time now, as that Mythwright writes it: thousandths of a second since 1970.
pub fn now() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .ok()
        .and_then(|since| i64::try_from(since.as_millis()).ok())
        .unwrap_or_default()
}

impl Brought {
    pub fn read(file: &Path) -> Option<Self> {
        let kept: Value = serde_json::from_str(&fs::read_to_string(file).ok()?).ok()?;
        Some(Self {
            program: said(&kept["program"])?,
            made: kept["made"].as_i64(),
            was: said(&kept["was"]),
            at: kept["at"].as_i64(),
        })
    }

    pub fn write(&self, file: &Path) -> std::io::Result<()> {
        let kept = json!({ "program": self.program, "made": self.made, "was": self.was, "at": self.at });
        fs::write(file, kept.to_string())
    }

    /// Whether this is of the slot as it is now.
    fn of(&self, slot: &Value) -> bool {
        slot["adapter"] == self.program.as_str() && slot["created"].as_i64() == self.made
    }
}

/// A slot with what is not of its program taken out.
pub struct True {
    pub slot: Value,
    /// To be kept in place of the note there was; none while its program has said no models, for then nothing is settled.
    pub note: Option<Brought>,
    /// Its model is none of those its program offers: it is not to run on it.
    pub foreign: bool,
}

/// What of `slot` is of the program it is on now, by the models that one `offers`, the `note` made as it was brought in, and the
/// `messages` of the chat, by which an agent's answer says the model that wrote it.
pub fn truly(slot: &Value, offers: Option<&Value>, note: Option<&Brought>, messages: &Value) -> True {
    let known = offers.and_then(|said| said["models"].as_array()).is_some_and(|all| !all.is_empty());
    let (chosen, reported) = (said(&slot["model"]), said(&slot["model_reported"]));
    let kept = note.filter(|note| note.of(slot));
    let mut note = kept.cloned().unwrap_or_else(|| Brought {
        program: said(&slot["adapter"]).unwrap_or_default(),
        made: slot["created"].as_i64(),
        was: reported.clone().filter(|_| chosen.is_some()),
        at: slot["updated"].as_i64().filter(|_| chosen.is_some()),
    });
    // Until its program says what it offers, one chosen is taken for its own only where it was chosen since it was brought in.
    let foreign = chosen.as_deref().is_some_and(|one| if known { !offers_model(offers, one) } else { kept.is_none() });
    if let Some(was) = note.was.clone() {
        let author = format!("agent:{}", slot["name"].as_str().unwrap_or_default());
        // Where what is chosen has that very name, an answer carries it whether or not its program said so.
        let its_own = chosen.as_deref() == Some(&was) || slot["model_name"] == was.as_str();
        let answered = note.at.filter(|_| !its_own).is_some_and(|at| {
            messages.as_array().into_iter().flatten().any(|one| {
                one["author"] == author.as_str()
                    && one["model"] == was.as_str()
                    && one["created"].as_i64().is_some_and(|made| made > at)
            })
        });
        if reported.as_deref() != Some(&was) || answered {
            (note.was, note.at) = (None, None);
        }
    }
    let mut slot = slot.clone();
    if foreign {
        (slot["model"], slot["model_name"]) = (Value::Null, Value::Null);
    }
    if let Some(was) = &note.was {
        slot["model_reported"] = Value::Null;
        if slot["model_name"] == was.as_str() && chosen.is_none() {
            slot["model_name"] = Value::Null;
        }
    }
    True { slot, note: (kept.is_some() || known).then_some(note), foreign: foreign && known }
}
