//! Where agents' programs are found and how each stands, with stand-ins alone: small scripts on a scratch `PATH`, never an agent's
//! real program.

use std::collections::HashMap;
use std::ffi::OsStr;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};

use app_server::client::Refused;
use app_server::code::Code;
use app_server::found::{
    EMPTY_KEPT, Ready, Source, first_model, found, joined, judged, kept_still, login_path, modelled, offered,
    offers_model, signed_out, stands_for, usual, with_model,
};
use serde_json::{Value, json};

struct Scratch(PathBuf);

impl Drop for Scratch {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

fn scratch() -> Scratch {
    let folder = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join(app_server::secret());
    fs::create_dir_all(&folder).unwrap();
    Scratch(folder)
}

fn script(at: &Path, text: &str) {
    fs::create_dir_all(at.parent().unwrap()).unwrap();
    fs::write(at, text).unwrap();
    #[cfg(unix)]
    fs::set_permissions(at, std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap();
}

/// A login shell whose start-up adds `added` to the `PATH`, and says hello on the way, as start-up files may.
fn shell(at: &Path, added: &Path) -> PathBuf {
    let shell = at.join("login-shell");
    script(
        &shell,
        &format!(
            "#!/bin/sh\n[ \"$1\" = -lc ] || exit 9\necho 'Welcome back'\nPATH='{}':$PATH\nexport PATH\nexec /bin/sh -c \"$2\"\n",
            added.display()
        ),
    );
    shell
}

fn on(path: &OsStr, program: &str) -> bool {
    std::env::split_paths(path).any(|one| one.join(program).is_file())
}

#[cfg(unix)]
#[test]
fn a_program_installed_after_the_last_build_is_found_where_the_login_shell_finds_it() {
    let here = scratch();
    let (built, since) = (here.0.join("built"), here.0.join("since"));
    script(&built.join("old-agent"), "#!/bin/sh\n");
    script(&since.join("new-agent"), "#!/bin/sh\n");
    let saved = format!("{}:/usr/bin:/bin", built.display());
    let (path, from) = found(Some(&shell(&here.0, &since)), Duration::from_secs(5), None, Some(&saved));
    assert_eq!(from, Source::Shell);
    assert!(on(&path, "new-agent"), "the one installed since is found: {path:?}");
    assert!(on(&path, "old-agent"), "and the saved PATH is still there behind it: {path:?}");
    assert_eq!(std::env::split_paths(&path).next().unwrap(), since, "the shell's comes first");
    let said = login_path(&shell(&here.0, &since), Duration::from_secs(5)).unwrap();
    assert!(!said.contains("Welcome"), "nothing else the shell prints is taken for its PATH: {said}");
}

#[cfg(unix)]
#[test]
fn a_login_shell_that_does_not_answer_in_time_leaves_the_saved_path() {
    let here = scratch();
    let built = here.0.join("built");
    script(&built.join("old-agent"), "#!/bin/sh\n");
    let slow = here.0.join("slow-shell");
    script(&slow, "#!/bin/sh\nexec sleep 30\n");
    let saved = built.display().to_string();
    let began = Instant::now();
    let (path, from) = found(Some(&slow), Duration::from_millis(300), None, Some(&saved));
    assert!(began.elapsed() < Duration::from_secs(5), "it is not waited for: {:?}", began.elapsed());
    assert_eq!(from, Source::Saved);
    assert!(on(&path, "old-agent"), "{path:?}");
    // One that ends saying nothing, and one there is not, are the same.
    let silent = here.0.join("silent-shell");
    script(&silent, "#!/bin/sh\nexit 1\n");
    assert_eq!(found(Some(&silent), Duration::from_secs(5), None, Some(&saved)).1, Source::Saved);
    assert_eq!(found(Some(&here.0.join("none")), Duration::from_secs(5), None, Some(&saved)).1, Source::Saved);
    assert_eq!(found(None, Duration::from_secs(5), None, Some(&saved)), (saved.clone().into(), Source::Saved));
}

#[test]
fn each_folder_is_kept_once_in_the_order_given_and_what_is_no_whole_path_is_left_out() {
    let joined = joined(&[OsStr::new("/a:/b:relative:"), OsStr::new("/b:/c"), OsStr::new("/a")]);
    assert_eq!(joined, "/a:/b:/c");
}

/// The packages' programs, as the server lists them before it is known how each stands.
fn programs() -> Vec<Value> {
    ["ready", "signed-out", "unasked", "missing"]
        .iter()
        .map(|name| {
            json!({ "name": name, "title": format!("{name} agent"), "program": format!("{name}-cli"), "here": *name != "missing", "installed": true })
        })
        .collect()
}

#[test]
fn run_one_for_me_offers_one_that_is_ready_says_how_to_sign_in_one_that_is_not_and_leaves_out_one_not_there() {
    let ready = HashMap::from([
        ("ready".to_string(), Ready::Yes),
        ("signed-out".to_string(), Ready::SignedOut),
        ("unasked".to_string(), Ready::Unknown),
        ("missing".to_string(), Ready::Yes),
    ]);
    let listed = offered(programs(), &ready);
    let of = |name: &str| listed.iter().find(|one| one["name"] == name).unwrap().clone();
    assert_eq!(of("ready")["ready"], true);
    assert!(of("ready")["says"].is_null());
    assert_eq!(of("signed-out")["ready"], false);
    assert_eq!(
        of("signed-out")["says"],
        "signed-out agent is installed, but not signed in: run `signed-out-cli` in a terminal once to sign in."
    );
    assert!(of("unasked")["ready"].is_null(), "one that cannot be asked without work is offered as before");
    assert!(
        of("missing")["ready"].is_null() && of("missing")["here"] == false,
        "one not here is no button and no line"
    );
    assert_eq!(
        signed_out("Claude Code", "claude"),
        "Claude Code is installed, but not signed in: run `claude` in a terminal once to sign in."
    );
}

#[test]
fn a_program_that_does_not_answer_is_not_signed_in_and_a_refusal_of_this_servers_asking_says_nothing() {
    assert_eq!(judged(&Ok(json!({ "models": [] }))), Ready::Yes);
    let refused = |status: u16| Err(Refused { code: Code::ItRefused, status, says: String::new() });
    assert_eq!(judged(&refused(503)), Ready::SignedOut, "the program did not start signed in");
    for status in [0, 401, 403, 404] {
        assert_eq!(judged(&refused(status)), Ready::Unknown, "{status}");
    }
}

#[test]
fn a_model_its_program_reported_is_carried_to_what_ask_is_told_and_those_it_offers_with_it() {
    let mut on = json!({ "program": "standin", "own": false, "state": "listening" });
    let slot = json!({ "name": "moonforge-assistant", "model_name": "standin-model-2", "model": null, "model_reported": "maker-swift-2-1" });
    let offers = json!({ "models": [{ "id": "default", "label": "Default", "note": "Uses Swift 2.1", "default": true }, { "id": "s1", "label": "Swift", "note": "Swift 2.1 · Quick" }, { "id": "s2", "label": "" }] });
    modelled(&mut on, &slot, Some(&offers));
    assert_eq!(
        (&on["model"], &on["reported"], on.get("chosen")),
        (&json!("standin-model-2"), &json!("maker-swift-2-1"), None)
    );
    assert_eq!(on["default_is"], json!("s1"), "the one its own default stands for, worked out here for the page");
    assert_eq!(
        on["models"],
        json!([
            { "id": "default", "name": "Default", "note": "Uses Swift 2.1", "default": true },
            { "id": "s1", "name": "Swift", "note": "Swift 2.1 · Quick", "default": false },
            { "id": "s2", "name": "s2", "note": "", "default": false }
        ]),
        "each by its id, its label (else its id), its note and whether it is its program's own default"
    );
}

#[test]
fn a_model_nobody_reported_is_left_out_and_never_guessed() {
    let mut on = json!({ "program": "standin", "own": false, "state": "listening" });
    modelled(&mut on, &json!({ "name": "moonforge-assistant", "model_name": null }), None);
    assert!(on.get("model").is_none() && on.get("models").is_none(), "{on}");
    modelled(&mut on, &json!({ "model_name": "  " }), Some(&json!({ "models": [] })));
    assert!(on.get("model").is_none() && on.get("models").is_none(), "{on}");
}

#[test]
fn a_model_chosen_is_sent_by_the_slots_name_alone_so_all_else_is_kept_and_default_clears_it() {
    let slot = json!({ "name": "guide", "adapter": "standin", "project": "moonforge", "channel": "ask-p1", "scopes": [], "permission_mode": "edit", "instructions": "Be kind.", "model": null, "active": true, "sees": {} });
    assert_eq!(
        with_model(&slot, "standin-model-2"),
        json!({ "name": "guide", "model": "standin-model-2" }),
        "scopes said as [] would be widened if sent back"
    );
    // `null` keeps a slot's model as it was there; `""` alone clears it.
    assert_eq!(with_model(&slot, "default")["model"], json!(""));
    assert_eq!(with_model(&slot, " ")["model"], json!(""));
}

#[test]
fn only_a_model_its_program_offers_may_be_chosen() {
    let offers = json!({ "models": [{ "id": "default" }, { "id": "deep" }, { "id": "swift" }] });
    assert!(offers_model(Some(&offers), "deep") && offers_model(Some(&offers), "default"));
    assert!(!offers_model(Some(&offers), "made-up"), "an id it never offered");
    assert!(!offers_model(Some(&offers), ""));
    assert!(!offers_model(Some(&json!({ "models": [{ "id": "default" }] })), "deep"));
    assert!(!offers_model(None, "deep"), "nothing offered, nothing taken");
}

#[test]
fn a_list_with_models_is_kept_all_session_and_an_empty_one_for_a_short_while() {
    let asked = Instant::now();
    let some = json!({ "models": [{ "id": "deep" }] });
    assert!(kept_still(&some, asked, asked + Duration::from_secs(86_400)));
    for empty in [json!({ "models": [] }), Value::Null] {
        assert!(kept_still(&empty, asked, asked + Duration::from_secs(1)), "not asked again at every look");
        assert!(!kept_still(&empty, asked, asked + EMPTY_KEPT), "asked again once the while is over");
    }
}

#[test]
fn what_a_default_stands_for_is_said_to_the_page_only_where_its_program_has_one_and_by_its_report_only_while_none_is_chosen()
 {
    let offers = json!({ "models": [
        { "id": "default", "note": "Use the usual model (currently Deep 5.5)" },
        { "id": "deep", "label": "Deep" },
        { "id": "swift", "label": "Swift" }
    ] });
    let of = |slot: Value, offers: &Value| {
        let mut on = json!({});
        modelled(&mut on, &slot, Some(offers));
        on["default_is"].clone()
    };
    assert_eq!(of(json!({ "model_reported": "maker-swift-4-5" }), &offers), json!("swift"), "unchosen: what it ran on");
    assert_eq!(
        of(json!({ "model": "swift", "model_reported": "maker-swift-4-5" }), &offers),
        json!("deep"),
        "chosen: it ran on what was chosen, so the note says"
    );
    let no_default = json!({ "models": [{ "id": "deep" }, { "id": "swift" }] });
    assert_eq!(of(json!({ "model_reported": "maker-swift-4-5" }), &no_default), Value::Null);
}

#[test]
fn where_none_was_chosen_or_said_the_one_its_provider_marks_as_default_is_run_else_its_first_and_none_where_none_is_offered()
 {
    let marked = json!({ "models": [{ "id": "s1", "label": "Stand-in fast" }, { "id": "s2", "label": "Stand-in deep", "default": true }] });
    assert_eq!(first_model(Some(&marked)), Some(("s2".to_string(), "Stand-in deep".to_string())));
    let unmarked = json!({ "models": [{ "id": "s1", "label": "" }, { "id": "s2", "label": "Stand-in deep" }] });
    assert_eq!(first_model(Some(&unmarked)), Some(("s1".to_string(), "s1".to_string())));
    assert_eq!(
        first_model(Some(&json!({ "models": [{ "id": "default" }, { "id": "s1" }] }))),
        None,
        "a program with a default of its own runs on it"
    );
    assert_eq!(first_model(None), None);
}

#[test]
fn an_unchosen_slot_is_given_the_model_its_default_stands_for_by_its_own_id_from_its_report_else_its_note() {
    let offers = json!({ "models": [
        { "id": "default", "label": "Default (recommended)", "note": "Use the usual model (currently Deep 5.5) · Best for most work", "default": true },
        { "id": "deep", "label": "Deep", "note": "Deep 5.5 · For the hardest work" },
        { "id": "swift", "label": "Swift", "note": "Swift 4.5 · Quick" }
    ] });
    assert_eq!(stands_for(Some(&offers), None).as_deref(), Some("deep"), "by the default's note");
    assert_eq!(
        stands_for(Some(&offers), Some("maker-swift-4-5-20261101")).as_deref(),
        Some("swift"),
        "by what it reported, where that differs from the note"
    );
    let quiet = json!({ "models": [{ "id": "default", "note": "The usual one" }, { "id": "deep", "label": "Deep" }] });
    assert_eq!(stands_for(Some(&quiet), None), None, "a note that names none: nothing is chosen till it reports");
    assert_eq!(stands_for(None, None), None);
    // Its entries named otherwise than the note says: found by its id, which is the family's name.
    let by_id = json!({ "models": [
        { "id": "default", "label": "Default (recommended)", "note": "Use the usual model (currently Deep 5.5) · Best for most work" },
        { "id": "deep", "label": "Deep (more room)", "note": "For the hardest work" },
        { "id": "swift", "label": "Swift", "note": "Quick" },
    ] });
    assert_eq!(stands_for(Some(&by_id), None).as_deref(), Some("deep"), "by its id");
}

#[test]
fn a_program_is_brought_in_on_its_default_its_first_or_what_a_default_of_its_own_stands_for() {
    let of = |models: Value| usual(Some(&json!({ "models": models })));
    assert_eq!(of(json!([{ "id": "s1" }, { "id": "s2", "default": true }])).as_deref(), Some("s2"));
    assert_eq!(of(json!([{ "id": "s1" }, { "id": "s2" }])).as_deref(), Some("s1"));
    let own = json!([{ "id": "default", "note": "The usual (currently Deep 5.5)" }, { "id": "s1" }, { "id": "deep" }]);
    assert_eq!(of(own).as_deref(), Some("deep"));
    assert_eq!(of(json!([{ "id": "default" }, { "id": "s1" }])), None, "it does not say which: its program chooses");
    assert_eq!(of(json!([])), None);
}
