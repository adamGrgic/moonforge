//! Which window does what the agent asks: one, however many hear it.

use app_server::windows::{Window, Windows};
use serde_json::{Value, json};

use super::rig;

fn whole(page: &str) -> Window<'_> {
    Window { page, is_panel: false }
}

fn panel(page: &str) -> Window<'_> {
    Window { page, is_panel: true }
}

/// An act as it is told: its id, and the window it is for.
fn told(windows: &Windows) -> (String, String) {
    let mut act = json!({ "kind": "act", "in": windows.project(), "given": { "act": "copy" } });
    windows.offers(&mut act);
    let word = |of: &Value| of.as_str().unwrap().to_string();
    (word(&act["id"]), word(&act["page"]))
}

#[test]
fn an_act_is_for_the_window_shown_last_and_is_given_to_the_first_that_asks_alone() {
    let windows = Windows::default();
    assert!(windows.shows("first", whole("a"), false));
    assert!(windows.shows("other", whole("b"), false));
    assert_eq!(windows.project(), "other");
    let (act, page) = told(&windows);
    assert_eq!(page, "b");
    // The one it is for is gone, or slow: another asks before it.
    assert!(windows.takes(&act, whole("a")));
    assert!(!windows.takes(&act, whole("b")));
    // Its answer may have been lost on the way: it is told the same again.
    assert!(windows.takes(&act, whole("a")));
    let (next, page) = told(&windows);
    assert_eq!(page, "a", "the next is for the one that did the last");
    assert_ne!(next, act);
}

#[test]
fn an_act_that_was_never_told_or_is_long_past_is_given_to_nobody_and_none_to_a_window_that_does_not_say_who_it_is() {
    let windows = Windows::default();
    let (first, page) = told(&windows);
    assert_eq!(page, "", "no window is known yet");
    assert!(!windows.takes("made-up", whole("a")));
    assert!(!windows.takes(&first, whole("")));
    for _ in 0..200 {
        told(&windows);
    }
    assert!(!windows.takes(&first, whole("a")));
}

#[test]
fn a_window_that_yields_leaves_the_screen_of_another_and_goes_on_with_its_own() {
    let windows = Windows::default();
    assert!(windows.shows("first", whole("a"), true), "nobody was shown yet");
    assert!(windows.shows("first", whole("a"), true));
    assert!(!windows.shows("other", whole("b"), true));
    assert_eq!((windows.project().as_str(), told(&windows).1.as_str()), ("first", "a"));
    assert!(windows.shows("other", whole("b"), false));
    assert!(!windows.shows("first", whole("a"), true));
}

#[test]
fn a_window_of_one_panel_is_never_the_one_an_act_is_for() {
    let windows = Windows::default();
    assert!(windows.shows("first", whole("a"), false));
    assert!(windows.shows("first", panel("ask"), false));
    let (act, page) = told(&windows);
    assert_eq!(page, "a");
    // No whole window asked for it, so none is known: whichever comes is before the panel again.
    assert!(windows.takes(&act, panel("ask")));
    assert_eq!(told(&windows).1, "");
}

#[test]
fn an_act_is_asked_for_by_a_page_that_is_signed_in() {
    let rig = rig();
    assert_eq!(rig.ask("POST", "/api/ask/act", "x-page: a\r\n", "made-up").status, 401);
    let page = rig.page();
    let got = rig.ask("POST", "/api/ask/act", &format!("{page}x-page: a\r\n"), "made-up");
    assert_eq!((got.status, got.json()), (200, json!({ "yours": false })));
}
