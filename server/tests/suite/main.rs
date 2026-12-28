//! The server as a page and a stranger meet it: asked over a real connection, with no Mythwright at all.

mod brought;
mod door;
mod found;
mod graphics;

use std::collections::HashMap;
use std::fs;
use std::io::{Read, Write};
use std::net::{Ipv4Addr, TcpStream};
use std::path::PathBuf;
use std::sync::Arc;

use app_server::agent::{Agent, passed, scopes};
use app_server::engine::Engine;
use app_server::kept::{carry, is_name, revision};
use app_server::served::Server;
use serde_json::{Value, json};

mod packs;
mod reach;
mod runners;
mod windows;

struct Rig {
    server: Arc<Server>,
    folder: PathBuf,
}

impl Drop for Rig {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.folder);
    }
}

fn rig() -> Rig {
    let folder = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join(app_server::secret());
    fs::create_dir_all(folder.join("app")).unwrap();
    fs::write(folder.join("app/index.html"), "<p>the app").unwrap();
    fs::write(folder.join("outside.txt"), "not yours").unwrap();
    let data = folder.join("data");
    let engine = Engine::new(folder.join("no-such-program"), data.join("engine"), "shop", &scopes("shop"), Vec::new());
    let agent = Agent::new(engine, "shop", None, "Shop", folder.join("app/runners"));
    let (server, listener) = Server::open("shop", folder.join("app"), data, 0, agent, None).unwrap();
    let serving = server.clone();
    std::thread::spawn(move || serving.serve(&listener));
    Rig { server, folder }
}

struct Got {
    status: u16,
    head: String,
    body: String,
}

impl Got {
    fn json(&self) -> Value {
        serde_json::from_str(&self.body).unwrap()
    }
}

impl Rig {
    fn raw(&self, said: &str) -> Got {
        let mut to = TcpStream::connect((Ipv4Addr::LOCALHOST, self.server.port)).unwrap();
        to.write_all(said.as_bytes()).unwrap();
        let mut all = String::new();
        to.read_to_string(&mut all).unwrap();
        let (head, body) = all.split_once("\r\n\r\n").unwrap_or((&all, ""));
        Got {
            status: head.split(' ').nth(1).and_then(|one| one.parse().ok()).unwrap_or(0),
            head: head.to_string(),
            body: body.to_string(),
        }
    }

    fn ask(&self, method: &str, path: &str, headers: &str, body: &str) -> Got {
        self.raw(&format!(
            "{method} {path} HTTP/1.1\r\nhost: 127.0.0.1:{}\r\n{headers}content-length: {}\r\n\r\n{body}",
            self.server.port,
            body.len()
        ))
    }

    fn link(&self) -> String {
        let proof = fs::read_to_string(self.folder.join("data/secret")).unwrap();
        let link = self.ask("POST", "/api/link", &format!("x-secret: {proof}\r\n"), "").json()["link"]
            .as_str()
            .unwrap()
            .to_string();
        link.split_once("#once=").unwrap().1.to_string()
    }

    /// The cookie of a page let in, as a header.
    fn page(&self) -> String {
        let got = self.ask("POST", "/api/enter", "", &json!({ "once": self.link() }).to_string());
        assert_eq!(got.status, 200);
        let cookie = got.head.lines().find_map(|line| line.strip_prefix("set-cookie: ")).unwrap();
        assert!(cookie.contains("HttpOnly") && cookie.contains("SameSite=Strict"), "{cookie}");
        format!("cookie: {}\r\n", cookie.split(';').next().unwrap())
    }
}

#[test]
fn the_page_is_served_with_a_policy_that_reaches_nothing_else() {
    let rig = rig();
    let got = rig.ask("GET", "/", "", "");
    assert_eq!((got.status, got.body.as_str()), (200, "<p>the app"));
    assert!(
        got.head.contains("script-src 'self' 'wasm-unsafe-eval';")
            && got.head.contains("connect-src 'self';")
            && got.head.contains("nosniff")
    );
}

/// The policy an answer was sent with.
fn policy(got: &Got) -> String {
    got.head.lines().find_map(|line| line.strip_prefix("content-security-policy: ")).unwrap_or_default().to_string()
}

#[test]
fn the_frame_programs_run_in_is_sent_with_a_policy_of_its_own_and_no_other_file_is() {
    let rig = rig();
    let hash = "a".repeat(43) + "=";
    let page = format!("<meta content=\"script-src 'sha256-{hash}' blob:\"><script>x</script>");
    fs::write(rig.folder.join("app/runner.html"), &page).unwrap();
    fs::create_dir_all(rig.folder.join("app/courses")).unwrap();
    fs::write(rig.folder.join("app/courses/runner.html"), &page).unwrap();
    fs::write(rig.folder.join("app/player.html"), &page).unwrap();
    let whole = format!(
        "sandbox allow-scripts; default-src 'none'; script-src 'sha256-{hash}' blob: 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none'; frame-ancestors 'self'"
    );
    for path in ["/runner.html", "/runner.html?again"] {
        let got = rig.ask("GET", path, "", "");
        assert_eq!((got.status, policy(&got)), (200, whole.clone()), "{path}");
    }
    for path in ["/", "/player.html", "/courses/runner.html"] {
        let got = rig.ask("GET", path, "", "");
        assert_eq!(got.status, 200, "{path}");
        assert!(policy(&got).starts_with("default-src 'self';"), "{path}: {}", policy(&got));
    }
}

#[test]
fn a_frame_whose_file_names_no_hash_of_a_script_runs_nothing() {
    let rig = rig();
    for wrong in ["<script>x</script>", "'sha256-short'", "'sha256-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa ;'"] {
        fs::write(rig.folder.join("app/runner.html"), wrong).unwrap();
        let said = policy(&rig.ask("GET", "/runner.html", "", ""));
        assert!(said.contains("script-src 'none'; worker-src"), "{wrong}: {said}");
    }
}

#[test]
fn no_path_leads_out_of_the_apps_folder() {
    let rig = rig();
    #[cfg(unix)]
    std::os::unix::fs::symlink(rig.folder.join("outside.txt"), rig.folder.join("app/link.txt")).unwrap();
    for path in [
        "/../outside.txt",
        "/%2e%2e/outside.txt",
        "//../outside.txt",
        "/..\\outside.txt",
        "/link.txt",
        "/C:/outside.txt",
        "/../data/secret",
    ] {
        let got = rig.ask("GET", path, "", "");
        assert_eq!(got.status, 404, "{path}");
        assert!(!got.body.contains("not yours"), "{path}");
    }
}

#[test]
fn a_page_of_another_site_and_a_name_pointed_here_are_refused() {
    let rig = rig();
    let page = rig.page();
    let port = rig.server.port;
    assert_eq!(rig.ask("GET", "/api/kept", &page, "").status, 200);
    for origin in ["https://example.com", "null", "http://127.0.0.1:1", &format!("http://127.0.0.1:{port}.example.com")]
    {
        assert_eq!(rig.ask("GET", "/api/kept", &format!("{page}origin: {origin}\r\n"), "").status, 403, "{origin}");
    }
    assert_eq!(rig.raw(&format!("GET /api/kept HTTP/1.1\r\nhost: example.com:{port}\r\n{page}\r\n")).status, 403);
    assert_eq!(rig.raw(&format!("GET /api/kept HTTP/1.1\r\n{page}\r\n")).status, 403);
}

#[test]
fn a_link_lets_one_page_in_once_and_nobody_else_is() {
    let rig = rig();
    let once = json!({ "once": rig.link() }).to_string();
    assert_eq!(rig.ask("POST", "/api/enter", "", &once).status, 200);
    assert_eq!(rig.ask("POST", "/api/enter", "", &once).status, 403);
    assert_eq!(rig.ask("POST", "/api/enter", "", "{}").status, 403);
    assert_eq!(rig.ask("POST", "/api/link", "x-secret: guessed\r\n", "").status, 401);
    for (method, path) in [
        ("GET", "/api/kept"),
        ("PUT", "/api/kept/a"),
        ("GET", "/api/ask"),
        ("GET", "/api/ask/events"),
        ("POST", "/api/ask/say"),
        ("POST", "/api/stop"),
    ] {
        assert_eq!(rig.ask(method, path, "", "").status, 401, "{path}");
        assert_eq!(
            rig.ask(method, path, &format!("cookie: shop-{}=guessed\r\n", rig.server.port), "").status,
            401,
            "{path}"
        );
    }
}

#[test]
fn what_is_kept_is_there_for_every_page_and_no_name_leads_elsewhere() {
    let rig = rig();
    let (one, other) = (rig.page(), rig.page());
    assert_eq!(rig.ask("PUT", "/api/kept/shop.code.loop", &one, "li t0, 5 # ä\n").status, 200);
    assert_eq!(rig.ask("GET", "/api/kept", &other, "").json(), json!({ "shop.code.loop": "li t0, 5 # ä\n" }));
    for name in ["..", "../x", ".hidden", "a/b", "a%2fb", "", "a..b"] {
        assert_ne!(rig.ask("PUT", &format!("/api/kept/{name}"), &one, "x").status, 200, "{name}");
        assert!(!is_name(name));
    }
    assert_eq!(fs::read_dir(rig.folder.join("data/kept")).unwrap().count(), 1);
}

#[test]
fn the_page_and_the_server_work_out_the_same_revision() {
    let all: Value = serde_json::from_str(include_str!("../revisions.json")).unwrap();
    for one in all.as_array().unwrap() {
        let text = one["text"].as_str().unwrap();
        assert_eq!(revision(text.as_bytes()), one["revision"].as_str().unwrap(), "{text:?}");
    }
}

#[test]
fn a_write_made_from_an_older_text_is_refused_with_the_text_that_is_there() {
    let rig = rig();
    let page = rig.page();
    let write = |text: &str, from: &str| {
        rig.ask("PUT", "/api/kept/shop.code.loop", &format!("{page}x-from: {from}\r\n"), text).json()
    };
    assert_eq!(write("li t0, 1", "none"), json!({ "written": true }));
    assert_eq!(write("li t0, 2", &revision(b"li t0, 1")), json!({ "written": true }));
    let hears = rig.server.kept_hears();
    for from in [revision(b"li t0, 1"), "none".to_string()] {
        assert_eq!(write("li t0, 3", &from), json!({ "written": false, "there": "li t0, 2" }), "{from}");
    }
    assert!(hears.try_recv().is_err(), "nobody is told of what was not written");
    assert_eq!(rig.ask("GET", "/api/kept", &page, "").json(), json!({ "shop.code.loop": "li t0, 2" }));
}

#[test]
fn of_many_who_write_at_once_from_one_text_one_is_written() {
    let rig = rig();
    let page = rig.page();
    let from = format!("{page}x-from: none\r\n");
    let written = std::thread::scope(|all| {
        let asked: Vec<_> = (0..8)
            .map(|n| {
                let (rig, from) = (&rig, &from);
                all.spawn(move || rig.ask("PUT", "/api/kept/shop.code.loop", from, &format!("li t0, {n}")).json())
            })
            .collect();
        asked.into_iter().map(|one| one.join().unwrap()).filter(|one| one["written"] == true).count()
    });
    assert_eq!(written, 1);
}

#[test]
fn the_command_line_reads_and_writes_what_is_kept_by_the_folders_secret_and_signs_in_no_page() {
    let rig = rig();
    let proof = fs::read_to_string(rig.folder.join("data/secret")).unwrap();
    let by = format!("x-secret: {proof}\r\nx-page: command line\r\n");
    let hears = rig.server.kept_hears();
    assert_eq!(rig.ask("PUT", "/api/kept/shop.code.loop", &by, "li t0, 2").status, 200);
    let line: Value = serde_json::from_str(&hears.recv_timeout(std::time::Duration::from_secs(5)).unwrap()).unwrap();
    assert_eq!(
        line,
        json!({ "key": "shop.code.loop", "value": "li t0, 2", "by": "command line" }),
        "an open page hears it"
    );
    assert_eq!(rig.ask("GET", "/api/kept", &by, "").json(), json!({ "shop.code.loop": "li t0, 2" }));
    assert!(!rig.folder.join("data/pages").exists(), "no page was signed in by it");
    for wrong in ["x-secret: 00\r\n", ""] {
        assert_eq!(rig.ask("GET", "/api/kept", wrong, "").status, 401, "{wrong}");
        assert_eq!(rig.ask("PUT", "/api/kept/shop.code.loop", wrong, "x").status, 401, "{wrong}");
    }
    assert_eq!(
        rig.ask("GET", "/api/ask", &by, "").status,
        401,
        "the secret opens what is kept, and nothing else a page has"
    );
}

#[test]
fn what_was_kept_under_the_id_the_app_had_before_is_kept_under_the_one_it_has_now() {
    let folder = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join(app_server::secret());
    fs::create_dir_all(&folder).unwrap();
    for (name, text) in [
        ("was.code.loop", "li t0, 1"),
        ("was.sky", "dusk"),
        ("shop.sky", "dawn"),
        ("wasnt.sky", "x"),
        ("other.tree", "[]"),
    ] {
        fs::write(folder.join(name), text).unwrap();
    }
    assert_eq!(carry(&folder, "was", "shop").unwrap(), 1);
    let read = |name: &str| fs::read_to_string(folder.join(name)).ok();
    assert_eq!(read("shop.code.loop").as_deref(), Some("li t0, 1"), "a person's code comes along");
    assert_eq!(read("was.code.loop"), None, "by a rename, so nothing is there twice");
    assert_eq!(read("shop.sky").as_deref(), Some("dawn"), "what the new id has already is left as it is");
    assert_eq!(read("was.sky").as_deref(), Some("dusk"), "and so is the old one beside it");
    assert_eq!(read("wasnt.sky").as_deref(), Some("x"), "another id that only begins the same is not the old one");
    assert_eq!(read("other.tree").as_deref(), Some("[]"));
    assert_eq!(
        carry(&folder.join("none"), "was", "shop").unwrap(),
        0,
        "where nothing was kept there is nothing to carry"
    );
}

#[test]
fn a_request_that_could_be_read_two_ways_is_refused() {
    let rig = rig();
    let host = format!("host: 127.0.0.1:{}", rig.server.port);
    for said in [
        format!("POST /api/enter HTTP/1.1\r\n{host}\r\ncontent-length: 2\r\ncontent-length: 5\r\n\r\n{{}}abc"),
        format!("POST /api/enter HTTP/1.1\r\n{host}\r\ntransfer-encoding: chunked\r\n\r\n0\r\n\r\n"),
        format!("POST /api/enter HTTP/1.1\r\n{host}\r\ncontent-length: 99999999\r\n\r\n"),
        "nonsense\r\n\r\n".to_string(),
    ] {
        assert_eq!(rig.raw(&said).status, 400, "{said}");
    }
}

#[test]
fn the_app_is_whole_with_no_mythwright_and_says_so_only_where_an_agent_is_wanted() {
    let rig = rig();
    let page = rig.page();
    assert_eq!(rig.ask("GET", "/api/app", &page, "").json(), json!({ "app": "shop", "in": true, "agent": false }));
    let got = rig.ask("GET", "/api/ask", &page, "");
    assert_eq!(got.status, 409);
    assert!(got.body.contains("The Mythwright this app carries is not at"), "{}", got.body);
    assert!(got.body.contains("Install the app again") && !got.body.contains("--engine"), "{}", got.body);
}

#[test]
fn only_the_agent_itself_moves_the_app_and_only_its_own_channels_are_heard() {
    let rooms = HashMap::from([("ch_1".to_string(), "first".to_string()), ("ch_3".to_string(), "abc".to_string())]);
    let passed = |event: Value| passed(&event, &rooms, "abc", "shop.act");
    let act =
        |who: &str| json!({ "topic": "shop.act", "data": { "act": "step", "to": 9 }, "source": { "actor": who } });
    for who in ["agent:guide", "agent:my-agent"] {
        // Done where it was last shown the screen, and in no other window.
        assert_eq!(
            passed(act(who)).unwrap(),
            json!({ "kind": "act", "in": "abc", "given": { "act": "step", "to": 9 } })
        );
    }
    for who in ["agent:other", "user:acct_1", "key:key_1"] {
        assert!(passed(act(who)).is_none(), "{who}");
    }
    let said = |room: &str| json!({ "topic": "channel.message", "data": { "channel": room, "id": "m", "author": "agent:guide", "author_name": "guide", "body": "hello", "created": 5, "attachments": [{ "id": "a", "name": "ball.html" }, { "id": "b", "name": "x.txt" }] } });
    assert!(passed(said("ch_2")).is_none());
    let heard = passed(said("ch_3")).unwrap();
    assert_eq!(heard["in"], "abc");
    assert_eq!(
        heard["message"],
        json!({ "id": "m", "agent": true, "name": "guide", "text": "hello", "at": 5, "pages": [{ "id": "a", "name": "ball.html", "lesson": false }] })
    );
    let output = |who: &str, thread: &str| json!({ "topic": "agent.output", "data": { "slot": who, "text": "x", "thread": thread } });
    assert!(passed(output("other", "channel:ch_1")).is_none());
    assert_eq!(passed(output("guide", "channel:ch_1")).unwrap()["in"], "first");
}

#[test]
fn an_agent_of_the_persons_own_is_given_words_that_run_as_they_stand() {
    let words = app_server::agent::invitation_words("Shop", "shop", "mw", "http://127.0.0.1:7001", "inv_abc", &[]);
    let lines = words["lines"].as_str().unwrap();
    assert_eq!(lines.lines().count(), 5);
    // Nothing wakes most programs once their turn has ended, so they are told to wait in front and not to end it.
    assert!(lines.contains("agent connect --wait 1800\n") && lines.contains("Do not end your turn"), "{lines}");
    let wake = app_server::agent::waking_words("Shop", "shop", "mw", "http://127.0.0.1:7001", "", &[]);
    assert!(wake.contains("file read shop screen.md") && wake.contains("agent connect --wait 1800"), "{wake}");
    assert!(lines.contains("printf '%s' 'inv_abc' | mw agent join --url 'http://127.0.0.1:7001'"), "{lines}");
    assert!(lines.contains("mw --as my-agent --url 'http://127.0.0.1:7001' file read shop told.md"), "{lines}");
    let config: Value = serde_json::from_str(words["app"]["config"].as_str().unwrap()).unwrap();
    assert_eq!(
        config["mcpServers"]["shop"]["args"],
        json!(["mcp", "--as", "my-agent", "--url", "http://127.0.0.1:7001"])
    );
    // The invitation is in the one command that hands it over, and nowhere else.
    assert!(
        !words["app"]["config"].as_str().unwrap().contains("inv_abc")
            && !words["app"]["say"].as_str().unwrap().contains("inv_abc")
    );
}

#[test]
fn a_page_the_app_keeps_is_shown_at_an_address_of_its_own_that_reaches_nothing() {
    let rig = rig();
    let page = rig.page();
    let at = rig.ask("POST", "/api/show", &page, "<p>a ball").json()["at"].as_str().unwrap().to_string();
    let got = rig.ask("GET", &at, "", "");
    assert_eq!((got.status, got.body.as_str()), (200, "<p>a ball"));
    assert!(got.head.contains("sandbox allow-scripts; default-src 'none'"), "{}", got.head);
    assert_eq!(rig.ask("GET", "/made/guessed", "", "").status, 404);
    assert_eq!(rig.ask("POST", "/api/show", "", "<p>x").status, 401);
}

#[test]
fn once_told_to_stop_the_part_that_runs_the_agent_is_not_started_again() {
    let folder = std::env::temp_dir().join(app_server::secret());
    let engine = app_server::engine::Engine::new("/nowhere".into(), folder.clone(), "shop", &[], Vec::new());
    assert!(engine.up().unwrap_err().code == app_server::code::Code::NoMythwright, "it is tried before");
    engine.stop();
    assert_eq!(engine.up().unwrap_err().code, app_server::code::Code::StartingAgain);
    assert!(!folder.join("data").exists());
}

#[test]
fn every_error_has_a_number_of_its_own_that_is_written_down_with_what_to_do() {
    let written = include_str!("../../../docs/errors.md");
    let mut numbers: Vec<u16> = app_server::code::ALL.iter().map(|one| *one as u16).collect();
    for one in &numbers {
        let line = written.lines().find(|line| line.starts_with(&format!("| {one} |"))).unwrap_or_default();
        assert!(line.split('|').filter(|cell| cell.trim().len() > 3).count() == 3, "{one} is not written down: {line}");
    }
    numbers.sort_unstable();
    numbers.dedup();
    // 1001 is the page's own to say: then this server does not answer.
    assert_eq!(
        numbers.len() + 1,
        written.lines().filter(|line| line.starts_with("| ") && line[2..3].parse::<u8>().is_ok()).count()
    );
    let refused = rig().ask("GET", "/api/ask", "", "");
    assert_eq!((refused.status, refused.json()["code"].as_u64()), (401, Some(1002)));
}

#[test]
fn every_page_hears_what_another_kept_and_who_wrote_it() {
    let rig = rig();
    let page = rig.page();
    let hears = rig.server.kept_hears();
    let wrote = rig.ask("PUT", "/api/kept/moonforge.code.loop", &format!("{page}x-page: one\r\n"), "li t0, 1");
    assert_eq!(wrote.status, 200, "{}", wrote.body);
    let line: Value = serde_json::from_str(&hears.recv_timeout(std::time::Duration::from_secs(5)).unwrap()).unwrap();
    assert_eq!(line, json!({ "key": "moonforge.code.loop", "value": "li t0, 1", "by": "one" }));
    assert_eq!(rig.ask("GET", "/api/kept/events", "", "").status, 401);
}

#[test]
fn a_panel_is_opened_by_its_name_alone_and_why_not_is_said() {
    let rig = rig();
    let page = rig.page();
    let see = |body: &str| rig.ask("POST", "/api/see", &page, body).json()["code"].as_u64();
    assert_eq!(see(r#"{"panel":"picture; rm","in":"window"}"#), Some(1005));
    assert_eq!(see(r#"{"panel":"picture","in":"nowhere"}"#), Some(1005));
    // This one was started with nothing that opens windows.
    assert_eq!(see(r#"{"panel":"picture","in":"window"}"#), Some(1008));
}

#[test]
fn an_agent_of_the_persons_own_that_is_at_work_is_not_said_to_have_stopped() {
    let of = |said: Value| app_server::agent::standing(&said);
    assert_eq!(of(json!({ "connected": 9, "working": null, "last_connected": 4 })), ("listening", Some(9)));
    assert_eq!(of(json!({ "connected": null, "working": 7, "last_connected": 8 })), ("working", Some(8)));
    assert_eq!(
        of(json!({ "connected": null, "working": null, "last_connected": 3, "last_worked": 5 })),
        ("away", Some(5))
    );
    assert_eq!(of(json!({})), ("away", None));
}

#[test]
fn the_version_it_was_tested_with_is_read_from_the_one_place_it_is_written() {
    let written = include_str!("../../../checked-with.toml");
    let line =
        written.lines().find(|line| line.starts_with("mythwright = ")).expect("checked-with.toml names Mythwright");
    assert_eq!(format!("mythwright = \"{}\"", app_server::engine::tested()), line);
    assert!(app_server::engine::tested().split('.').count() >= 3);
}

#[test]
fn the_program_is_asked_its_version_before_it_starts_and_another_is_said_and_never_refused() {
    use app_server::engine::{differs, program_version};
    let folder = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join(app_server::secret());
    fs::create_dir_all(&folder).unwrap();
    let program = folder.join("moonforge-engine");
    fs::write(
        &program,
        "#!/bin/sh\n[ \"$1 $2\" = 'version --json' ] && echo '{\"product\":\"Mythwright\",\"version\":\"9.9.9\"}'\n",
    )
    .unwrap();
    #[cfg(unix)]
    fs::set_permissions(&program, std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap();
    assert_eq!(program_version(&program).as_deref(), Some("9.9.9"));
    assert_eq!(program_version(&folder.join("none")), None);
    assert_eq!(differs("9.9.9", Some("9.9.9"), &program), None, "the one tested with is nothing to say");
    let said = differs("0.5.3", Some("9.9.9"), &program).unwrap();
    assert!(
        said.contains("tested with Mythwright 0.5.3") && said.contains("is Mythwright 9.9.9. It runs all the same"),
        "{said}"
    );
    assert!(differs("0.5.3", None, &program).unwrap().contains("does not say its version"));
    let _ = fs::remove_dir_all(&folder);
}

#[test]
fn nothing_of_another_mythwright_is_read_unless_the_person_connected_it_on_this_machine() {
    use app_server::code::Code;
    use app_server::engine::{CONNECTED, CONNECTED_KEY, connected};
    let data = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join(app_server::secret());
    fs::create_dir_all(&data).unwrap();
    assert!(connected(&data).is_none(), "as it comes, nothing is connected");
    fs::write(data.join(CONNECTED), "# yours\nurl = \"\"\n").unwrap();
    assert!(connected(&data).is_none(), "an empty address is none");
    fs::write(data.join(CONNECTED), "url = \"http://192.168.1.2:7700\"\n").unwrap();
    assert_eq!(connected(&data).unwrap().unwrap_err().code, Code::AskedWrongly, "another machine is never reached");
    fs::write(data.join(CONNECTED), "url = \"http://127.0.0.1:1/\"\n").unwrap();
    assert_eq!(connected(&data).unwrap().unwrap_err().code, Code::KeyRefused, "no key kept, none is made by itself");
    fs::write(data.join(CONNECTED_KEY), "key_granted\n").unwrap();
    assert_eq!(connected(&data).unwrap().unwrap(), (1, "key_granted".to_string()));
    // The one inside is not started where one of theirs is connected: its program is not even looked for.
    let engine = Engine::new("/nowhere".into(), data.join("engine"), "shop", &[], Vec::new());
    let refused = engine.up().unwrap_err();
    assert_eq!(refused.code, Code::DoesNotAnswer, "{}", refused.says);
    assert!(
        refused.says.contains("The Mythwright you connected does not answer at http://127.0.0.1:1"),
        "{}",
        refused.says
    );
    assert!(!data.join("engine").exists());
    assert_eq!(engine.command_word(), "mw");
    let owner: Result<(), _> = engine.as_owner(1, |_| Ok(()));
    assert_eq!(owner.unwrap_err().code, Code::OwnersToDo, "nothing is done there as its owner");
    let _ = fs::remove_dir_all(&data);
}

#[test]
fn the_graphics_card_is_told_only_to_a_page_that_is_signed_in() {
    let rig = rig();
    assert_eq!(rig.ask("GET", "/api/graphics", "", "").status, 401);
    let told = rig.ask("GET", "/api/graphics", &rig.page(), "").json();
    assert!(["read", "none", "failed", "garbled", "slow"].contains(&told["driver"].as_str().unwrap()), "{told}");
    assert!(told["cards"].is_array() && told["compilers"][0]["found"].is_boolean(), "{told}");
}

#[test]
fn the_packs_are_said_to_a_page_signed_in_and_to_nobody_else() {
    let rig = rig();
    assert_eq!(rig.ask("GET", "/api/packs", "", "").status, 401);
    let page = rig.page();
    assert_eq!(rig.ask("GET", "/api/packs", &page, "").json(), json!({ "packs": [] }));
    let refused = rig.ask("POST", "/api/packs/install", &page, &json!({ "id": "none", "accepted": true }).to_string());
    assert_eq!((refused.status, refused.json()["code"].as_u64()), (409, Some(1004)));
}
