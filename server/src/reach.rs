//! The names a person has told their own Moonforge it is reached at, beside this machine: a name a tunnel or a network of
//! their own devices gives it, such as the name a private network's proxy serves it under. None is listed until they list one.
//!
//! The server listens on this machine alone, and answers a request only where it was asked at 127.0.0.1 or localhost. A page
//! of another site that points a name of its own here is refused by that, whatever it says. A name listed here is let in as
//! well, and then only with an Origin of that same name over https, or with none: so it is the person who says which names
//! lead to their Moonforge, never a page.

use std::fs;
use std::path::Path;

use crate::engine::keep;

/// The file in the data folder that holds them, a name a line.
pub const FILE: &str = "reach";

/// A name as it is listed, `machine` or `machine:port`, in small letters and with nothing else of an address.
///
/// It may be given as a person copies it, with `https://` before it and `/` after it. A name of the web is letters, digits,
/// `-` and `.`; an address such as `100.64.0.1` is one too. `localhost` and 127.0.0.1 need no listing.
pub fn name(said: &str) -> Result<String, String> {
    let bare = said.trim();
    let bare = bare.strip_prefix("https://").or_else(|| bare.strip_prefix("http://")).unwrap_or(bare);
    let bare = bare.trim_end_matches('/').to_ascii_lowercase();
    let (machine, port) = match bare.rsplit_once(':') {
        Some((machine, port)) => (machine, Some(port)),
        None => (bare.as_str(), None),
    };
    let machine = machine.trim_end_matches('.');
    let fits = !machine.is_empty()
        && machine.len() <= 253
        && machine.bytes().all(|byte| byte.is_ascii_alphanumeric() || byte == b'-' || byte == b'.')
        && !machine.starts_with(['-', '.']);
    if !fits {
        return Err(format!(
            "`{}` is not a name Moonforge can be reached at: say a machine's name, and its port after a colon where it has one, such as my-computer.example.net:8443.",
            said.trim()
        ));
    }
    if let Some(port) = port
        && (port.is_empty()
            || port.len() > 5
            || !port.bytes().all(|byte| byte.is_ascii_digit())
            || port.parse::<u32>().is_ok_and(|one| one == 0 || one > 65535))
    {
        return Err(format!("`{port}` is not a port: a port is a number from 1 to 65535."));
    }
    if machine == "localhost" || machine == "127.0.0.1" {
        return Err(
            "This machine's own names need no listing: Moonforge always answers at 127.0.0.1 and localhost.".into()
        );
    }
    Ok(match port {
        Some(port) => format!("{machine}:{port}"),
        None => machine.to_string(),
    })
}

/// The names listed, in the order they were added. None where nothing was listed, or the file cannot be read.
pub fn listed(data: &Path) -> Vec<String> {
    fs::read_to_string(data.join(FILE)).unwrap_or_default().lines().filter_map(|line| name(line).ok()).collect()
}

/// Whether a request asked at `host` (its Host header, as the browser sent it) is asked at a name that is listed. A name listed
/// with its port is that port alone; one listed without a port is every port of that machine.
pub fn answers(data: &Path, host: &str) -> bool {
    let Ok(host) = name(host) else { return false };
    let machine = host.rsplit_once(':').map_or(host.as_str(), |(machine, _)| machine);
    listed(data).iter().any(|one| *one == host || one == machine)
}

/// Lists a name, once. Says what it listed.
pub fn add(data: &Path, said: &str) -> Result<String, String> {
    let one = name(said)?;
    let mut all = listed(data);
    if !all.contains(&one) {
        all.push(one.clone());
        write(data, &all)?;
    }
    Ok(one)
}

/// Takes a name off the list. Says whether it was there.
pub fn remove(data: &Path, said: &str) -> Result<bool, String> {
    let one = name(said)?;
    let mut all = listed(data);
    let had = all.len();
    all.retain(|listed| *listed != one);
    if all.len() == had {
        return Ok(false);
    }
    write(data, &all)?;
    Ok(true)
}

fn write(data: &Path, all: &[String]) -> Result<(), String> {
    fs::create_dir_all(data).map_err(|error| error.to_string())?;
    let mut text = all.join("\n");
    if !text.is_empty() {
        text.push('\n');
    }
    keep(&data.join(FILE), &text).map_err(|error| format!("the list could not be written: {error}"))
}
