//! Which window of the app does what the agent asks of it. Every window with the chat hears an act, in however many browsers, and one
//! of them does it. The server has the say, since nothing else is shared by them all (docs/decisions/0044).

use std::collections::VecDeque;
use std::sync::Mutex;

use serde_json::{Value, json};

/// How many of the acts told last are remembered: one that is asked for later than that is given to nobody.
const REMEMBERED: usize = 200;

/// The window that asks: the page it is, and whether it is one panel of the app alone.
#[derive(Clone, Copy)]
pub struct Window<'a> {
    pub page: &'a str,
    pub is_panel: bool,
}

#[derive(Default)]
pub struct Windows {
    now: Mutex<Now>,
}

#[derive(Default)]
struct Now {
    /// The project whose screen the agent was shown last: what it does in the app is done there.
    project: String,
    /// The window that screen is of.
    by: String,
    /// The whole window whose screen was shown last, which does what the agent asks; none where none is known.
    whole: String,
    /// The acts told last, each with the window it was given to.
    acts: VecDeque<(String, Option<String>)>,
}

impl Windows {
    /// A window's screen is to be shown to the agent: whether it may be. One that `yields` is not, where another's was shown since its own.
    pub fn shows(&self, project: &str, window: Window, yields: bool) -> bool {
        let mut now = self.now.lock().expect("windows lock");
        if yields && !now.by.is_empty() && now.by != window.page {
            return false;
        }
        now.project = project.into();
        now.by = window.page.into();
        if !window.is_panel {
            now.whole = window.page.into();
        }
        true
    }

    pub fn project(&self) -> String {
        self.now.lock().expect("windows lock").project.clone()
    }

    /// Gives an act that is about to be told an id to ask for it by, and says with it which window is to do it.
    pub fn offers(&self, act: &mut Value) {
        let mut now = self.now.lock().expect("windows lock");
        let id = crate::secret();
        act["id"] = json!(id);
        act["page"] = json!(now.whole);
        now.acts.push_back((id, None));
        if now.acts.len() > REMEMBERED {
            now.acts.pop_front();
        }
    }

    /// Whether the act is this window's to do: the first that asks for it has it, and is told so again where it asks again.
    pub fn takes(&self, id: &str, window: Window) -> bool {
        let mut now = self.now.lock().expect("windows lock");
        let Some((_, by)) = now.acts.iter_mut().find(|(one, _)| one == id) else { return false };
        if let Some(had) = by.as_deref() {
            return had == window.page;
        }
        if window.page.is_empty() {
            return false;
        }
        *by = Some(window.page.into());
        // The next goes to it at once. A panel had it because no whole window asked: none is known then, so that any comes before it.
        now.whole = if window.is_panel { String::new() } else { window.page.into() };
        true
    }
}
