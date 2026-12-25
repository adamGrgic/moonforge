//! The command: `serve` is the server itself; `open` and `stop` ask the one that is running, proving that they can read its
//! folder; `connect` has a Mythwright the person runs used in place of the one the app carries, and `connect --off` undoes it.

use std::fs;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use app_server::agent::{Agent, scopes};
use app_server::client;
use app_server::engine::{CONNECTED, CONNECTED_KEY, Engine, keep};
use app_server::kept;
use app_server::served::Server;
use serde_json::{Value, json};

const HELP: &str =
    "moonforge-server serve --id ID --title TITLE --app DIR --data DIR --port PORT --engine PROGRAM [--opens PROGRAM] [--was ID] [-- MORE FOR IT]
    --was: the id the app had before, whose kept names and project are given ID as it starts
moonforge-server open --data DIR [--at NAME]     prints a link that opens the app, once, within two minutes; at NAME, one
    listed with reach, for a device of your own that reaches this machine there, within ten minutes
moonforge-server reach --data DIR [list | add NAME | remove NAME]     the names of your own the app answers at beside this
    machine's, such as the one your private network serves it under (machine:port); none until you add one
moonforge-server stop --data DIR     stops it, and the Mythwright it runs the agent with
moonforge-server connect --data DIR --id ID [--mw PROGRAM] URL
    has the Mythwright you run at URL (http://127.0.0.1:PORT) used in place of the one the app carries, with a key your own
    mw makes there (PROGRAM, else mw), holding only what the app needs
moonforge-server connect --data DIR --off     the one the app carries again";

fn main() -> ExitCode {
    match run() {
        Ok(()) => ExitCode::SUCCESS,
        Err(says) => {
            eprintln!("error: {says}");
            ExitCode::FAILURE
        }
    }
}

fn run() -> Result<(), String> {
    let all: Vec<String> = std::env::args().skip(1).collect();
    let end = all.iter().position(|one| one == "--").unwrap_or(all.len());
    let (said, more) = (&all[..end], all.get(end + 1..).unwrap_or_default().to_vec());
    let given = |name: &str| {
        said.iter()
            .position(|one| one == name)
            .and_then(|at| said.get(at + 1))
            .cloned()
            .ok_or_else(|| format!("{name} is not said.\n\n{HELP}"))
    };
    let data = || given("--data").map(PathBuf::from);
    match said.first().map(String::as_str) {
        Some("serve") => {
            let (id, data) = (given("--id")?, data()?);
            let port: u16 = given("--port")?.parse().map_err(|_| "--port is a number from 0 to 65535")?;
            // Where agents' programs are found, asked of the person's login shell now, before anything is started.
            let (_, from) = app_server::found::find(&data);
            eprintln!(
                "{}",
                match from {
                    app_server::found::Source::Shell =>
                        "Agents' programs are looked for where your login shell finds programs.",
                    app_server::found::Source::Saved =>
                        "Your login shell did not say where it finds programs in time: agents' programs are looked for where they were when the app was last built.",
                }
            );
            let engine = Engine::new(given("--engine")?.into(), data.join("engine"), &id, &scopes(&id), more);
            let was = given("--was").ok();
            if let Some(was) = &was {
                // What a person made under the id the app had before comes along whole.
                kept::carry(&data.join("kept"), was, &id)
                    .map_err(|error| format!("what was kept as {was} could not be carried: {error}"))?;
            }
            let agent = Agent::new(engine, &id, was.as_deref(), &given("--title")?);
            let (server, listener) = Server::open(
                &id,
                given("--app")?.into(),
                data.clone(),
                port,
                agent,
                given("--opens").ok().map(Into::into),
            )
            .map_err(|error| format!("it cannot listen at 127.0.0.1:{port}: {error}"))?;
            fs::write(data.join("port"), server.port.to_string()).map_err(|error| error.to_string())?;
            // Which app it serves, so that one started under another id is known, and started again as this one.
            fs::write(data.join("id"), &id).map_err(|error| error.to_string())?;
            println!("serving at http://127.0.0.1:{}", server.port);
            server.serve(&listener);
            Ok(())
        }
        Some("open") => {
            let (data, at) = (data()?, given("--at").ok());
            // Said here first in the person's words: the server refuses it too, but its answer reaches the command line plainly.
            if let Some(at) = &at {
                let one = app_server::reach::name(at)?;
                if !app_server::reach::answers(&data, &one) {
                    return Err(format!(
                        "Moonforge was not told it is reached at {one}. List it first: ./moonforge reach add {one}"
                    ));
                }
            }
            let said = asked_with(&data, "/api/link", &json!({ "at": at }))?;
            println!("{}", said["link"].as_str().unwrap_or_default());
            Ok(())
        }
        Some("reach") => reach(&data()?, said),
        Some("stop") => asked(&data()?, "/api/stop").map(|_| println!("stopped")),
        Some("connect") if said.iter().any(|one| one == "--off") => {
            let data = data()?;
            let had = data.join(CONNECTED).exists();
            for name in [CONNECTED, CONNECTED_KEY] {
                let _ = fs::remove_file(data.join(name));
            }
            if had {
                println!(
                    "The Mythwright the app carries is used again. The key it held in yours is still there: `mw keys` there lists it, and `mw key revoke <id>` takes it away."
                );
            } else {
                println!("Nothing was connected: the Mythwright the app carries is the one used.");
            }
            Ok(())
        }
        Some("connect") => {
            let (id, data) = (given("--id")?, data()?);
            let flags = ["--data", "--id", "--mw"];
            let url = said
                .iter()
                .enumerate()
                .skip(1)
                .find(|(at, one)| !one.starts_with("--") && !flags.contains(&said[at - 1].as_str()))
                .map(|(_, one)| one.trim_end_matches('/').to_string())
                .ok_or_else(|| {
                    format!("Say the address of the Mythwright to connect, as http://127.0.0.1:<its port>.\n\n{HELP}")
                })?;
            connect(&data, &id, &url, &given("--mw").unwrap_or_else(|_| "mw".into()))
        }
        _ => Err(HELP.into()),
    }
}

/// A key made by the person's own `mw` in the Mythwright they run, holding only what the app needs there, kept for them alone, and
/// that Mythwright said to be used from now on. The app never reads their own sign-in.
fn connect(data: &Path, id: &str, url: &str, mw: &str) -> Result<(), String> {
    let port = ["http://127.0.0.1:", "http://localhost:"]
        .iter()
        .find_map(|start| url.strip_prefix(start)?.parse::<u16>().ok());
    if port.is_none() {
        return Err(format!(
            "{url} is not a Mythwright on this machine: say it as http://127.0.0.1:<its port>. The app reaches nothing else."
        ));
    }
    let may = scopes(id);
    let made = std::process::Command::new(mw)
        .args(["key", id])
        .args(may.iter().flat_map(|one| ["--scope", one.as_str()]))
        .args(["--url", url])
        .stdin(std::process::Stdio::null())
        .output()
        .map_err(|error| format!("Your `{mw}` could not be run ({error}): run this where the mw of that Mythwright is, or name it with --mw."))?;
    let key = String::from_utf8_lossy(&made.stdout).trim().to_string();
    let plain = !key.is_empty() && key.bytes().all(|one| one.is_ascii_alphanumeric() || b"_.~-".contains(&one));
    if !made.status.success() || !plain {
        let why = String::from_utf8_lossy(&made.stderr).trim().to_string();
        return Err(format!(
            "That Mythwright made no key at {url}{}. Sign in there as yourself first (mw login), then connect again.",
            if why.is_empty() { String::new() } else { format!(" ({why})") }
        ));
    }
    fs::create_dir_all(data).map_err(|error| error.to_string())?;
    keep(&data.join(CONNECTED_KEY), &key).map_err(|error| error.to_string())?;
    fs::write(
        data.join(CONNECTED),
        format!(
            "# A Mythwright of your own, used in place of the one the app carries. Its key is in {CONNECTED_KEY}, for you alone.\n# `connect --off` takes both out, and the one the app carries is used again.\nurl = \"{url}\"\n"
        ),
    )
    .map_err(|error| error.to_string())?;
    println!(
        "Connected: programs and the agent use the Mythwright at {url} from now on, with a key named {id} that holds {}. `mw keys` there lists it, and `mw key revoke <id>` takes it away.",
        may.join(", ")
    );
    Ok(())
}

/// The names listed, one added or one taken away: in the data folder, so that whoever can read the folder says them, and the
/// running server reads them as it is asked.
fn reach(data: &Path, said: &[String]) -> Result<(), String> {
    let words: Vec<&str> = said
        .iter()
        .enumerate()
        .skip(1)
        .filter(|(at, one)| *one != "--data" && said.get(at - 1).is_none_or(|before| before != "--data"))
        .map(|(_, one)| one.as_str())
        .collect();
    match words.as_slice() {
        [] | ["list"] => {
            let all = app_server::reach::listed(data);
            if all.is_empty() {
                println!(
                    "Moonforge answers at this machine alone. To open it from a device of your own, add the name it reaches this machine at: reach add NAME"
                );
            }
            for one in all {
                println!("{one}");
            }
            Ok(())
        }
        ["add", name] => {
            let one = app_server::reach::add(data, name)?;
            println!("Moonforge answers at {one} too, over https. A link that opens it there: open --at {one}");
            Ok(())
        }
        ["remove", name] => {
            if app_server::reach::remove(data, name)? {
                println!("Moonforge no longer answers at {}.", app_server::reach::name(name)?);
            } else {
                println!("{} was not listed.", app_server::reach::name(name)?);
            }
            Ok(())
        }
        _ => Err(format!("Say list, add NAME or remove NAME.\n\n{HELP}")),
    }
}

fn asked(data: &Path, path: &str) -> Result<Value, String> {
    asked_with(data, path, &json!({}))
}

fn asked_with(data: &Path, path: &str, body: &Value) -> Result<Value, String> {
    let read = |name: &str| fs::read_to_string(data.join(name)).map_err(|_| "it is not running here".to_string());
    let port = read("port")?.trim().parse().map_err(|_| "it is not running here")?;
    client::proved(port, read("secret")?.trim(), path, body)
        .map_err(|refused| if refused.status == 0 { "it is not running here".into() } else { refused.says })
}
