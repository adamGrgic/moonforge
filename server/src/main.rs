//! The command: `serve` is the server itself; `open` and `stop` ask the one that is running, proving that they can read its
//! folder.

use std::fs;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use app_server::agent::{Agent, scopes};
use app_server::client;
use app_server::engine::Engine;
use app_server::kept;
use app_server::served::Server;
use serde_json::{Value, json};

const HELP: &str =
    "moonforge-server serve --id ID --title TITLE --app DIR --data DIR --port PORT --engine PROGRAM [--opens PROGRAM] [--was ID] [-- MORE FOR IT]
    --was: the id the app had before, whose kept names and project are given ID as it starts
moonforge-server open --data DIR     prints a link that opens the app, once, within two minutes
moonforge-server stop --data DIR     stops it, and the Mythwright it runs the agent with";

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
            println!("{}", asked(&data()?, "/api/link")?["link"].as_str().unwrap_or_default());
            Ok(())
        }
        Some("stop") => asked(&data()?, "/api/stop").map(|_| println!("stopped")),
        _ => Err(HELP.into()),
    }
}

fn asked(data: &Path, path: &str) -> Result<Value, String> {
    let read = |name: &str| fs::read_to_string(data.join(name)).map_err(|_| "it is not running here".to_string());
    let port = read("port")?.trim().parse().map_err(|_| "it is not running here")?;
    client::proved(port, read("secret")?.trim(), path, &json!({}))
        .map_err(|refused| if refused.status == 0 { "it is not running here".into() } else { refused.says })
}
