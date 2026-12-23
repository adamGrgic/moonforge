//! Runners: the line a program takes to add the app's MCP door comes from the app's own files, never from the server's code.

use std::fs;
use std::path::{Path, PathBuf};

use app_server::runners::{filled, mcp_lines};
use serde_json::json;

const URL: &str = "http://127.0.0.1:7710/mcp";

#[test]
fn a_runners_line_is_given_with_the_doors_name_address_and_secret_put_in_and_its_title_from_the_file() {
    let text = r#"{ "title": "An app", "mcp": "app add {name} {url} --header \"Authorization: Bearer {secret}\"" }"#;
    assert_eq!(
        filled(text, "shop", URL, "a1b2").unwrap(),
        json!({ "title": "An app", "line": "app add shop http://127.0.0.1:7710/mcp --header \"Authorization: Bearer a1b2\"" })
    );
}

#[test]
fn a_runner_with_no_title_or_no_line_is_wrong_in_a_sentence() {
    assert_eq!(filled(r#"{ "mcp": "x" }"#, "shop", URL, "s").unwrap_err(), "it says no title");
    assert_eq!(filled(r#"{ "title": "An app" }"#, "shop", URL, "s").unwrap_err(), "it says no mcp line");
    assert!(filled("not json", "shop", URL, "s").unwrap_err().starts_with("it is not JSON"));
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

#[test]
fn every_runner_the_app_carries_is_read_and_says_a_line_with_the_address_and_secret() {
    let carried = Path::new(env!("CARGO_MANIFEST_DIR")).join("../runners");
    let files = fs::read_dir(&carried)
        .unwrap()
        .flatten()
        .filter(|one| one.path().extension().is_some_and(|one| one == "json"))
        .count();
    let lines = mcp_lines(&carried, "shop", URL, "a1b2");
    assert!(files > 0);
    assert_eq!(lines.len(), files);
    for one in lines {
        let line = one["line"].as_str().unwrap();
        assert!(line.contains(URL) && line.contains("a1b2") && !line.contains('{'), "{line}");
    }
}
