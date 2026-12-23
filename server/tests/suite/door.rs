//! The app's MCP door over HTTP, as an app on this machine meets it: with a stand-in for Mythwright's own MCP door behind it.

use std::fs;
use std::net::{Ipv4Addr, TcpStream, UdpSocket};
use std::process::Command;

use serde_json::{Value, json};

use super::rig;

/// Mythwright's MCP door as far as these need it: a JSON-RPC message a line, each answered by its number, and what it was started
/// with written beside it.
const STANDIN: &str = r#"#!/bin/sh
echo "$@" >> "$0.started"
while IFS= read -r line; do
  id=$(printf '%s\n' "$line" | sed -n 's/^{"id":\([0-9][0-9]*\),.*/\1/p')
  [ -n "$id" ] || continue
  case "$line" in
    *'"method":"initialize"'*) printf '{"jsonrpc":"2.0","id":%s,"result":{"protocolVersion":"2025-06-18","capabilities":{"tools":{}},"serverInfo":{"name":"mw"},"instructions":"A factory is here."}}\n' "$id" ;;
    *'"method":"tools/list"'*) printf '{"jsonrpc":"2.0","id":%s,"result":{"tools":[{"name":"mw","description":"Runs one mw command.","inputSchema":{"type":"object"}}]}}\n' "$id" ;;
    *'"method":"tools/call"'*) printf '{"jsonrpc":"2.0","id":%s,"result":{"content":[{"type":"text","text":"ran %s"}],"isError":false}}\n' "$id" "$(printf '%s\n' "$line" | sed -n 's/.*"args":\[\([^]]*\)\].*/\1/p' | tr -d '"')" ;;
    *) printf '{"jsonrpc":"2.0","id":%s,"error":{"code":-32601,"message":"Method not found"}}\n' "$id" ;;
  esac
done
"#;

struct Door {
    rig: super::Rig,
    standin: std::path::PathBuf,
}

fn door() -> Door {
    let rig = rig();
    let standin = rig.folder.join("standin-mcp");
    fs::write(&standin, STANDIN).unwrap();
    let program = standin.clone();
    rig.server.door.starts_with(Box::new(move |app, fresh| {
        let mut command = Command::new("sh");
        command.arg(&program).arg(format!("app={}", app.unwrap_or("none"))).arg(format!("fresh={fresh}"));
        Ok(command)
    }));
    Door { rig, standin }
}

impl Door {
    fn post(&self, secret: Option<&str>, body: &Value) -> super::Got {
        let auth = secret.map(|one| format!("authorization: Bearer {one}\r\n")).unwrap_or_default();
        self.rig.ask(
            "POST",
            "/mcp",
            &format!("{auth}content-type: application/json\r\naccept: application/json, text/event-stream\r\n"),
            &body.to_string(),
        )
    }
}

fn request(id: u64, method: &str, params: Value) -> Value {
    json!({ "jsonrpc": "2.0", "id": id, "method": method, "params": params })
}

#[test]
fn an_app_connects_lists_the_one_tool_and_calls_it_with_the_secret() {
    let door = door();
    let secret = door.rig.server.door.open().unwrap();
    assert_eq!(door.rig.server.door.open().unwrap(), secret, "the same until Disconnect");
    let init = door.post(
        Some(&secret),
        &request(
            7,
            "initialize",
            json!({ "protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": { "name": "an-app" } }),
        ),
    );
    assert_eq!(init.status, 200, "{}", init.body);
    let said = init.json();
    assert_eq!(said["id"], 7, "its own id comes back, whatever the door behind numbered it");
    assert_eq!(said["result"]["protocolVersion"], "2025-06-18");
    let instructions = said["result"]["instructions"].as_str().unwrap();
    assert!(instructions.starts_with("A factory is here.\n\nHelp me in Shop"), "{instructions}");
    assert!(instructions.contains(r#"["file", "read", "shop", "told.md"]"#), "{instructions}");
    assert!(instructions.contains(r#"["agent", "connect", "--wait", "110"]"#), "{instructions}");
    // The app said who it is, and connected anew: the agent is let in afresh, under that name.
    let started = fs::read_to_string(door.standin.with_file_name("standin-mcp.started")).unwrap();
    assert_eq!(started.trim(), "app=an-app fresh=true");

    let initialized = door.post(Some(&secret), &json!({ "jsonrpc": "2.0", "method": "notifications/initialized" }));
    assert_eq!((initialized.status, initialized.body.as_str()), (202, ""));

    let tools = door.post(Some(&secret), &request(8, "tools/list", json!({}))).json();
    let tool = &tools["result"]["tools"][0];
    assert_eq!(tool["name"], "mw");
    assert!(tool["description"].as_str().unwrap().starts_with("Runs one mw command.\n\nHelp me in Shop"), "{tool}");

    let called = door
        .post(Some(&secret), &request(9, "tools/call", json!({ "name": "mw", "arguments": { "args": ["whoami"] } })));
    assert_eq!(called.status, 200);
    assert_eq!(called.json()["result"]["content"][0]["text"], "ran whoami");
    assert_eq!(called.json()["id"], 9);
    assert!(called.json()["result"].get("tools").is_none(), "nothing is added to what a call answers: {}", called.body);
    // One door ran all three: it is started once, and kept.
    assert_eq!(fs::read_to_string(door.standin.with_file_name("standin-mcp.started")).unwrap().lines().count(), 1);
}

#[test]
fn an_app_with_no_secret_or_a_wrong_one_is_refused_in_a_sentence() {
    let door = door();
    let ping = request(1, "ping", json!({}));
    let unopened = door.post(Some("anything"), &ping);
    assert_eq!((unopened.status, unopened.json()["code"].as_u64()), (401, Some(1009)));
    assert!(unopened.json()["says"].as_str().unwrap().contains("No app is let in over MCP here now"));
    let secret = door.rig.server.door.open().unwrap();
    let none = door.post(None, &ping);
    assert_eq!(none.status, 401);
    assert!(none.json()["says"].as_str().unwrap().contains("Authorization: Bearer <secret>"), "{}", none.body);
    let wrong = door.post(Some(&format!("{secret}0")), &ping);
    assert_eq!(wrong.status, 401);
    assert!(wrong.json()["says"].as_str().unwrap().starts_with("That secret lets nothing in"), "{}", wrong.body);
    // A page of another site is refused before the secret is looked at.
    let elsewhere = door.rig.ask(
        "POST",
        "/mcp",
        &format!("origin: http://evil.example\r\nauthorization: Bearer {secret}\r\n"),
        &ping.to_string(),
    );
    assert_eq!(elsewhere.status, 403);
    assert!(!door.standin.with_file_name("standin-mcp.started").exists(), "nothing was started for any of them");
    // It sends nothing of its own accord: there is no stream to open.
    assert_eq!(door.rig.ask("GET", "/mcp", &format!("authorization: Bearer {secret}\r\n"), "").status, 405);
}

#[test]
fn disconnect_ends_the_secret_and_the_next_press_makes_another() {
    let door = door();
    let secret = door.rig.server.door.open().unwrap();
    assert_eq!(door.post(Some(&secret), &request(1, "ping", json!({}))).status, 200);
    assert!(door.rig.folder.join("data/door-secret").exists(), "kept, so that it outlives a start of the server again");
    // Disconnect, as the page presses it: the door is shut whether or not a Mythwright answers (here there is none).
    let page = door.rig.page();
    door.rig.ask("POST", "/api/ask/leave", &page, "");
    let after = door.post(Some(&secret), &request(2, "ping", json!({})));
    assert_eq!((after.status, after.json()["code"].as_u64()), (401, Some(1009)));
    assert!(!door.rig.folder.join("data/door-secret").exists());
    let again = door.rig.server.door.open().unwrap();
    assert_ne!(again, secret);
}

#[test]
fn the_door_is_on_this_machines_loopback_and_nowhere_else() {
    let door = door();
    let port = door.rig.server.port;
    assert!(TcpStream::connect((Ipv4Addr::LOCALHOST, port)).is_ok());
    // The address this machine is reached at from outside, found by a socket that sends nothing; none where there is no network.
    let outward = UdpSocket::bind((Ipv4Addr::UNSPECIFIED, 0))
        .and_then(|socket| socket.connect((Ipv4Addr::new(10, 254, 254, 254), 9)).map(|()| socket))
        .and_then(|socket| socket.local_addr())
        .map(|one| one.ip())
        .ok();
    if let Some(ip) = outward.filter(|ip| !ip.is_loopback() && !ip.is_unspecified()) {
        assert!(TcpStream::connect((ip, port)).is_err(), "{ip}:{port} answered");
    }
    // And a name of the web pointed here is refused, as for every path of the server.
    let named =
        door.rig.raw(&format!("POST /mcp HTTP/1.1\r\nhost: moonforge.example:{port}\r\ncontent-length: 2\r\n\r\n{{}}"));
    assert_eq!(named.status, 403);
}
