//! What of a slot is of the program it is on now.

use app_server::brought::{Brought, truly};
use serde_json::{Value, json};

fn offers() -> Value {
    json!({ "models": [{ "id": "other-6", "label": "Other 6", "default": true }, { "id": "other-6-mini" }] })
}

fn slot(model: Value, reported: Value) -> Value {
    json!({ "name": "guide", "adapter": "other", "model": model, "model_name": model, "model_reported": reported, "created": 1, "updated": 50 })
}

fn note(was: Option<&str>, at: Option<i64>) -> Brought {
    Brought { program: "other".into(), made: Some(1), was: was.map(Into::into), at }
}

fn answer(author: &str, model: &str, created: i64) -> Value {
    json!([{ "author": author, "model": model, "created": created }])
}

#[test]
fn what_the_program_before_it_said_is_not_told_until_this_one_says_another() {
    let had = note(Some("maker-deep-5"), Some(60));
    let old = truly(&slot(json!("other-6"), json!("maker-deep-5")), Some(&offers()), Some(&had), &json!([]));
    assert_eq!((&old.slot["model"], &old.slot["model_reported"]), (&json!("other-6"), &Value::Null));
    assert_eq!((old.note, old.foreign), (Some(had.clone()), false), "and it is noted still");
    let own = truly(&slot(json!("other-6"), json!("other-6-20261201")), Some(&offers()), Some(&had), &json!([]));
    assert_eq!(own.slot["model_reported"], "other-6-20261201", "though its list has no such id");
    assert_eq!(own.note, Some(note(None, None)), "from then on whatever it says is its own, the old one's words too");
}

#[test]
fn the_very_id_the_one_before_it_said_is_its_own_once_an_answer_since_carries_it() {
    let (slot, had) = (slot(json!("other-6"), json!("maker-deep-5")), note(Some("maker-deep-5"), Some(60)));
    let told = |messages: Value| truly(&slot, Some(&offers()), Some(&had), &messages).slot["model_reported"].clone();
    assert_eq!(told(answer("agent:guide", "maker-deep-5", 61)), "maker-deep-5");
    assert_eq!(told(answer("agent:guide", "maker-deep-5", 60)), Value::Null, "an answer from before is the old one's");
    assert_eq!(told(answer("agent:my-agent", "maker-deep-5", 61)), Value::Null, "and another agent's is nobody's here");
    assert_eq!(
        told(answer("agent:guide", "Other 6", 61)),
        Value::Null,
        "one whose program said nothing carries the choice"
    );
}

#[test]
fn a_slot_with_no_note_and_a_model_its_program_does_not_offer_is_given_none_of_it() {
    let left = slot(json!("deep"), json!("maker-deep-5"));
    let is = truly(&left, Some(&offers()), None, &json!([]));
    for field in ["model", "model_name", "model_reported"] {
        assert_eq!(is.slot[field], Value::Null, "{field}");
    }
    assert!(is.foreign);
    assert_eq!(is.note, Some(note(Some("maker-deep-5"), Some(50))));
    let unknown = truly(&left, Some(&json!({ "models": [] })), None, &json!([]));
    assert_eq!(unknown.slot["model"], Value::Null, "nor while it is not known what its program offers");
    assert!(!unknown.foreign && unknown.note.is_none(), "but nothing is changed or noted till it is");
}

#[test]
fn a_slot_with_no_note_that_is_whole_is_told_as_it_is() {
    let whole = slot(json!("other-6"), json!("other-6-20261201"));
    let answered = truly(&whole, Some(&offers()), None, &answer("agent:guide", "other-6-20261201", 51));
    assert_eq!(answered.slot, whole);
    let unchosen = slot(Value::Null, json!("other-6-20261201"));
    assert_eq!(truly(&unchosen, Some(&offers()), None, &json!([])).slot, unchosen, "none was ever chosen to be left");
}

#[test]
fn a_note_of_another_program_or_of_a_slot_since_made_again_is_not_gone_by() {
    let slot = slot(json!("other-6"), json!("maker-deep-5"));
    for had in
        [Brought { program: "standin".into(), ..note(None, None) }, Brought { made: Some(2), ..note(None, None) }]
    {
        assert_eq!(truly(&slot, Some(&offers()), Some(&had), &json!([])).slot["model_reported"], Value::Null);
    }
}

#[test]
fn a_note_is_read_as_it_was_written_and_none_where_there_is_none() {
    let file = std::path::PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join(app_server::secret());
    assert_eq!(Brought::read(&file), None);
    for one in [note(Some("maker-deep-5"), Some(60)), note(None, None)] {
        one.write(&file).unwrap();
        assert_eq!(Brought::read(&file), Some(one));
    }
    let _ = std::fs::remove_file(file);
}
