//! Runners: the line a program takes to add the app's MCP door, and what it is told of waiting, come from the app's own files, never
//! from the server's code.

use std::fs;
use std::path::{Path, PathBuf};

use app_server::agent::{invitation_words, waking_words};
use app_server::runners::{Runner, all, mcp_lines};
use serde_json::json;

const URL: &str = "http://127.0.0.1:7710/mcp";

#[test]
fn a_runners_line_is_given_with_the_doors_name_address_and_secret_put_in_and_its_title_from_the_file() {
    let text = r#"{ "title": "An app", "mcp": "app add {name} {url} --header \"Authorization: Bearer {secret}\"" }"#;
    assert_eq!(
        Runner::read(text).unwrap().line("shop", URL, "a1b2").unwrap(),
        json!({ "title": "An app", "line": "app add shop http://127.0.0.1:7710/mcp --header \"Authorization: Bearer a1b2\"" })
    );
}

#[test]
fn a_runner_with_no_title_or_that_says_nothing_of_its_program_is_wrong_in_a_sentence() {
    let wrong = |text: &str| Runner::read(text).err().unwrap();
    assert_eq!(wrong(r#"{ "mcp": "x" }"#), "it says no title");
    assert_eq!(
        wrong(r#"{ "title": "An app", "mcp": " " }"#),
        "it says neither the line that adds an MCP server (mcp) nor how its program waits (waits)"
    );
    assert!(wrong("not json").starts_with("it is not JSON"));
}

#[test]
fn a_runner_that_says_only_how_its_program_waits_gives_no_line() {
    let runner = Runner::read(r#"{ "title": "An app", "waits": "sit still." }"#).unwrap();
    assert_eq!(runner.line("shop", URL, "s"), None);
}

#[test]
fn every_runner_in_the_folder_gives_its_line_in_the_order_of_the_files_and_a_wrong_one_is_left_out() {
    let folder = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join(app_server::secret());
    fs::create_dir_all(&folder).unwrap();
    fs::write(folder.join("b.json"), r#"{ "title": "B", "mcp": "b {url}" }"#).unwrap();
    fs::write(folder.join("a.json"), r#"{ "title": "A", "mcp": "a {name}" }"#).unwrap();
    fs::write(folder.join("c.json"), r#"{ "title": "C" }"#).unwrap();
    fs::write(folder.join("notes.txt"), "not a runner").unwrap();
    let lines = mcp_lines(&folder, "shop", URL, "s");
    let _ = fs::remove_dir_all(&folder);
    assert_eq!(
        lines,
        vec![json!({ "title": "A", "line": "a shop" }), json!({ "title": "B", "line": format!("b {URL}") })]
    );
}

#[test]
fn no_runners_folder_gives_no_lines() {
    assert!(mcp_lines(Path::new("no-such-folder"), "shop", URL, "s").is_empty());
}

/// The runners the app carries.
fn carried() -> Vec<Runner> {
    all(&Path::new(env!("CARGO_MANIFEST_DIR")).join("../runners"))
}

#[test]
fn every_runner_the_app_carries_is_read_and_a_line_it_says_has_the_address_and_secret() {
    let folder = Path::new(env!("CARGO_MANIFEST_DIR")).join("../runners");
    let files = fs::read_dir(&folder)
        .unwrap()
        .flatten()
        .filter(|one| one.path().extension().is_some_and(|one| one == "json"))
        .count();
    assert!(files > 0);
    assert_eq!(carried().len(), files);
    let lines = mcp_lines(&folder, "shop", URL, "a1b2");
    assert!(!lines.is_empty());
    for one in lines {
        let line = one["line"].as_str().unwrap();
        assert!(line.contains(URL) && line.contains("a1b2") && !line.contains('{'), "{line}");
    }
}

const AT: &str = "http://127.0.0.1:7001";
/// What a program that no runner knows is told of waiting.
const UNKNOWN: &str = "f your program wakes you when a command in the background ends, run it in the background. If it does not, or you are not sure, run it in the foreground, and let it run as long as your program lets a command run.";
/// What every program is told, however it waits.
const REST: &str = "Run it again each time it ends, whether or not there was a question. Each time costs tokens, so do not ask sooner whether it has ended. Do not end your turn and do not tell me that you are waiting: a turn that ends leaves me with nobody to ask. Go on until I say stop.";

fn two() -> Vec<Runner> {
    [
        r#"{ "id": "one-tool", "title": "One Tool", "waits": "wait behind." }"#,
        r#"{ "id": "other", "title": "Other", "waits": "wait in front." }"#,
        r#"{ "id": "third", "title": "Third", "mcp": "third add {url}" }"#,
    ]
    .map(|text| Runner::read(text).unwrap())
    .into()
}

fn invited(runners: &[Runner]) -> String {
    let words = invitation_words("Shop", "shop", "mw", AT, "inv_abc", runners);
    words["lines"].as_str().unwrap().to_string()
}

fn woken(program: &str, runners: &[Runner]) -> String {
    waking_words("Shop", "shop", "mw", AT, program, runners)
}

#[test]
fn a_program_with_a_runner_is_told_to_wait_as_its_runner_says_and_of_no_other() {
    let wake = woken("One Tool", &two());
    assert!(wake.contains(&format!(" with none. Wait behind. {REST}")), "{wake}");
    assert!(!wake.contains("in front") && !wake.contains("One Tool") && !wake.contains(UNKNOWN), "{wake}");
}

#[test]
fn a_program_is_known_by_its_title_or_id_in_any_case_with_more_said_after_it_and_by_nothing_less() {
    for said in ["One Tool", "one-tool", "ONE TOOL 2.1", "one_tool (its version)", " One  Tool "] {
        assert!(woken(said, &two()).contains("Wait behind."), "{said}");
    }
    for said in ["", "One", "Onetool", "One Toolbox", "Not One Tool", "Another", "Third"] {
        let wake = woken(said, &two());
        assert!(wake.contains(&format!(" with none. I{UNKNOWN} {REST}")), "{said}: {wake}");
    }
}

#[test]
fn an_invitation_says_how_each_program_with_a_runner_waits_and_then_any_other() {
    let lines = invited(&two());
    let how = format!(
        " with none. If you are One Tool, wait behind. If you are Other, wait in front. Any other program: i{UNKNOWN} {REST}"
    );
    assert!(lines.ends_with(&how), "{lines}");
    // With no runner there is nobody to name.
    let lines = invited(&[]);
    assert!(lines.ends_with(&format!(" with none. I{UNKNOWN} {REST}")), "{lines}");
}

#[test]
fn the_programs_the_app_carries_a_runner_for_wait_as_they_did_one_behind_and_one_in_front() {
    let behind = woken("Claude Code", &carried());
    assert!(behind.contains("Run it in the background: you are woken as it ends."), "{behind}");
    assert!(!behind.contains("foreground"), "{behind}");
    for said in ["Codex", "codex", "Codex CLI"] {
        let front = woken(said, &carried());
        assert!(front.contains("Run it in the foreground") && front.contains("you are not woken"), "{front}");
    }
    let lines = invited(&carried());
    assert!(lines.contains("If you are Claude Code, run it in the background"), "{lines}");
    assert!(lines.contains("If you are Codex, run it in the foreground"), "{lines}");
}
