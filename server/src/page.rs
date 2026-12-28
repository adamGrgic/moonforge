//! The app's page as files of one folder, and what it may load: its own files and nothing of anywhere else.

use std::fs;
use std::path::{Component, Path, PathBuf};

use crate::code::Code;
use crate::http::Answer;

/// A frame the page makes (a simulation an agent wrote) is a page of its own with no origin, held by a policy of its own.
pub const POLICY: &str = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; worker-src 'self' blob:; connect-src 'self'; frame-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

/// The file a path names, inside the folder once every link on the way is followed.
pub fn find(root: &Path, path: &str) -> Option<PathBuf> {
    let relative = path.split(['?', '#']).next().unwrap_or_default().trim_start_matches('/');
    // The app's files have plain names: one that is written otherwise is not one of them.
    if relative.contains(['%', '\\', ':', '\0']) {
        return None;
    }
    let mut under = root.to_path_buf();
    for part in Path::new(relative).components() {
        match part {
            Component::Normal(name) => under.push(name),
            _ => return None,
        }
    }
    if relative.is_empty() {
        under.push("index.html");
    }
    let (file, root) = (under.canonicalize().ok()?, root.canonicalize().ok()?);
    (file.is_file() && file.starts_with(root)).then_some(file)
}

fn kind(file: &Path) -> &'static str {
    match file.extension().and_then(|one| one.to_str()).unwrap_or_default() {
        "html" => "text/html; charset=utf-8",
        "js" => "text/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" => "application/json",
        "wasm" => "application/wasm",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "ico" => "image/x-icon",
        "woff2" => "font/woff2",
        _ => "application/octet-stream",
    }
}

/// The one page of the app's that programs run in, held in a frame by the page: it has no origin, and reaches nothing at all.
const RUNNER: &str = "runner.html";

/// The policy sent with that page and with no other (docs/one-download.md, "The frame's policy"). The build works out the hash of its one
/// script and writes it in the file (scripts/runner.mjs), where it is taken from: a file with none runs nothing.
fn runner_policy(file: &[u8]) -> String {
    let text = String::from_utf8_lossy(file);
    let hash = text
        .split_once("'sha256-")
        .and_then(|(_, rest)| rest.split_once('\''))
        .map(|(hash, _)| hash)
        .filter(|hash| hash.len() == 44 && hash.bytes().all(|one| one.is_ascii_alphanumeric() || b"+/=".contains(&one)));
    let script = hash.map_or_else(|| "'none'".to_string(), |hash| format!("'sha256-{hash}' blob: 'wasm-unsafe-eval'"));
    format!(
        "sandbox allow-scripts; default-src 'none'; script-src {script}; worker-src blob:; connect-src 'none'; frame-ancestors 'self'"
    )
}

pub fn answer(root: &Path, path: &str) -> Answer {
    let runner = root.canonicalize().map(|root| root.join(RUNNER)).ok();
    match find(root, path).and_then(|file| Some((kind(&file), fs::read(&file).ok()?, Some(file) == runner))) {
        // Asked for again each time: the app is on this machine, and a newer one is to be seen at once.
        Some((kind, body, is_runner)) => {
            let policy = if is_runner { runner_policy(&body) } else { POLICY.to_string() };
            Answer::new(200, kind, body)
                .with("content-security-policy", policy)
                .with("cache-control", "no-cache")
                .with("referrer-policy", "no-referrer")
        }
        None => Answer::refused(404, Code::NotThere, "There is nothing here by that name."),
    }
}
