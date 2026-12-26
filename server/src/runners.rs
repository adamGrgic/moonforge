//! Runners: what one program the app does not carry needs of it, each a file of the app's (`runners/*.json` in its folder), so that
//! nothing here names a program or its maker (decision 0001). A runner says one thing or both: the line its program takes to add an
//! MCP server by its address, which the page offers beside the address and secret of the app's door (decision 0025), and how its
//! program waits for the person's next question, which goes in the words they paste to it (`agent::invitation_words`).

use std::fs;
use std::path::{Path, PathBuf};

use serde_json::{Value, json};

/// What one runner's file says.
#[derive(Debug)]
pub struct Runner {
    id: String,
    pub title: String,
    mcp: Option<String>,
    /// How its program waits, as words that go on from "If you are <title>, ".
    pub waits: Option<String>,
}

impl Runner {
    /// What a runner's file says, or what is wrong with it.
    pub fn read(text: &str) -> Result<Self, String> {
        let said: Value = serde_json::from_str(text).map_err(|error| format!("it is not JSON: {error}"))?;
        let one = |field: &str| said[field].as_str().map(str::trim).filter(|one| !one.is_empty()).map(String::from);
        let title = one("title").ok_or("it says no title")?;
        let (mcp, waits) = (one("mcp"), one("waits"));
        if mcp.is_none() && waits.is_none() {
            return Err(
                "it says neither the line that adds an MCP server (mcp) nor how its program waits (waits)".into()
            );
        }
        Ok(Self { id: one("id").unwrap_or_default(), title, mcp, waits })
    }

    /// The line it gives for adding an MCP server, where it gives one, with the door's name, address and secret put in.
    pub fn line(&self, name: &str, url: &str, secret: &str) -> Option<Value> {
        let line = self.mcp.as_ref()?.replace("{name}", name).replace("{url}", url).replace("{secret}", secret);
        Some(json!({ "title": self.title, "line": line }))
    }

    /// Whether it is the runner of a program that said it is `said`: by its title or its id, whole words of it in any case, with
    /// whatever is said after them, such as a version.
    pub fn is_of(&self, said: &str) -> bool {
        let said = words(said);
        [&self.title, &self.id].into_iter().map(|one| words(one)).any(|one| !one.is_empty() && said.starts_with(&one))
    }
}

/// The words of a name, small, without what stands between them.
fn words(name: &str) -> Vec<String> {
    name.split(|one: char| !one.is_alphanumeric()).filter(|one| !one.is_empty()).map(str::to_lowercase).collect()
}

/// Every runner in the folder, in the order of their files. A file that is wrong is left out, and said in the log.
pub fn all(folder: &Path) -> Vec<Runner> {
    let mut files: Vec<PathBuf> = fs::read_dir(folder)
        .into_iter()
        .flatten()
        .flatten()
        .map(|one| one.path())
        .filter(|one| one.extension().is_some_and(|one| one == "json"))
        .collect();
    files.sort();
    files
        .iter()
        .filter_map(|file| {
            let text = fs::read_to_string(file).ok()?;
            Runner::read(&text).map_err(|why| eprintln!("The runner {} is left out: {why}.", file.display())).ok()
        })
        .collect()
}

/// The line of every runner that gives one for adding the door.
pub fn mcp_lines(folder: &Path, name: &str, url: &str, secret: &str) -> Vec<Value> {
    all(folder).iter().filter_map(|one| one.line(name, url, secret)).collect()
}
