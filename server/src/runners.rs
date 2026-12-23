//! Runners: what one program the app does not carry needs of it, each a file of the app's (`runners/*.json` in its folder), so that
//! nothing here names a program or its maker (decision 0001). For now a runner says one thing: the line its program takes to add an
//! MCP server by its address, which the page offers beside the address and secret of the app's door (decision 0025).

use std::fs;
use std::path::{Path, PathBuf};

use serde_json::{Value, json};

/// The line a runner's file gives for adding an MCP server, with the door's name, address and secret put in; or what is wrong.
pub fn filled(text: &str, name: &str, url: &str, secret: &str) -> Result<Value, String> {
    let said: Value = serde_json::from_str(text).map_err(|error| format!("it is not JSON: {error}"))?;
    let title = said["title"].as_str().filter(|one| !one.trim().is_empty()).ok_or("it says no title")?;
    let line = said["mcp"].as_str().filter(|one| !one.trim().is_empty()).ok_or("it says no mcp line")?;
    let line = line.replace("{name}", name).replace("{url}", url).replace("{secret}", secret);
    Ok(json!({ "title": title, "line": line }))
}

/// Every runner's line for adding the door, in the order of their files. A file that is wrong is left out, and said in the log.
pub fn mcp_lines(folder: &Path, name: &str, url: &str, secret: &str) -> Vec<Value> {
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
            filled(&text, name, url, secret)
                .map_err(|why| eprintln!("The runner {} is left out: {why}.", file.display()))
                .ok()
        })
        .collect()
}
