//! What the server reads of the machine's graphics card, from what its driver prints, and what the page is told of it.

use std::fs;
use std::path::PathBuf;
use std::time::{Duration, Instant};

use app_server::graphics::{Card, Graphics, Ran, cards, run, said};
use serde_json::json;

const ONE: &str = "NVIDIA GeForce RTX 4070 Ti, 12282, 1534, 7, 610.88\n";
const TWO: &str = "NVIDIA GeForce RTX 4070 Ti, 12282, 1534, 7, 610.88\nNVIDIA RTX A2000, 6138, [N/A], [N/A], 610.88\n";

#[test]
fn what_the_driver_prints_is_read_card_by_card_and_anything_else_is_not() {
    let card = |name: &str, memory_mib, used_mib, busy| Card {
        name: name.into(),
        memory_mib,
        used_mib,
        busy,
        driver: "610.88".into(),
    };
    let cases: [(&str, Option<Vec<Card>>); 9] = [
        (ONE, Some(vec![card("NVIDIA GeForce RTX 4070 Ti", 12282, Some(1534), Some(7))])),
        (
            TWO,
            Some(vec![
                card("NVIDIA GeForce RTX 4070 Ti", 12282, Some(1534), Some(7)),
                card("NVIDIA RTX A2000", 6138, None, None),
            ]),
        ),
        (
            "A card, with a comma, 8192, 10, 0, 550.1\r\n\r\n",
            Some(vec![Card {
                name: "A card, with a comma".into(),
                memory_mib: 8192,
                used_mib: Some(10),
                busy: Some(0),
                driver: "550.1".into(),
            }]),
        ),
        ("", None),
        ("\n  \n", None),
        ("NVIDIA-SMI has failed because it couldn't communicate with the NVIDIA driver.", None),
        ("name, memory.total [MiB], memory.used [MiB], utilization.gpu [%], driver_version\n", None),
        ("NVIDIA GeForce RTX 4070 Ti, twelve, 1534, 7, 610.88", None),
        (&format!("{ONE}garbled"), None),
    ];
    for (printed, read) in cases {
        assert_eq!(cards(printed), read, "{printed:?}");
    }
}

#[test]
fn the_page_is_told_the_cards_or_why_there_are_none_and_never_a_card_that_is_not_there() {
    let compiler = |found| json!([{ "language": "CUDA", "found": found }]);
    let one = said(&Ran::Printed(ONE.into()), false);
    assert_eq!(one["driver"], "read");
    assert_eq!(
        one["cards"],
        json!([{ "name": "NVIDIA GeForce RTX 4070 Ti", "memory_mib": 12282, "used_mib": 1534, "busy": 7, "driver": "610.88" }])
    );
    assert_eq!(one["compilers"], compiler(false));
    let two = said(&Ran::Printed(TWO.into()), true);
    assert_eq!(
        (two["cards"].as_array().unwrap().len(), &two["cards"][1]["busy"], &two["compilers"]),
        (2, &json!(null), &compiler(true))
    );
    for (ran, driver) in [
        (Ran::NotFound, "none"),
        (Ran::Failed, "failed"),
        (Ran::TookTooLong, "slow"),
        (Ran::Printed("No devices were found".into()), "garbled"),
        (Ran::Printed(String::new()), "garbled"),
    ] {
        let told = said(&ran, false);
        assert_eq!((told["driver"].as_str(), &told["cards"]), (Some(driver), &json!([])), "{ran:?}");
    }
}

#[test]
fn with_no_driver_on_the_machine_nothing_is_run_and_that_is_said() {
    let told = Graphics::of(None, None, Duration::from_secs(1)).read();
    assert_eq!((told["driver"].as_str(), &told["cards"]), (Some("none"), &json!([])));
}

#[cfg(unix)]
#[test]
fn a_driver_that_does_not_answer_in_time_is_stopped_and_one_that_fails_is_said_to_have() {
    use std::os::unix::fs::PermissionsExt;
    let folder = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join(app_server::secret());
    fs::create_dir_all(&folder).unwrap();
    let script = |name: &str, body: &str| {
        let path = folder.join(name);
        fs::write(&path, format!("#!/bin/sh\n{body}\n")).unwrap();
        fs::set_permissions(&path, fs::Permissions::from_mode(0o755)).unwrap();
        path
    };
    let slow = script("slow", "exec sleep 30");
    let began = Instant::now();
    assert_eq!(run(&slow, &[], Duration::from_millis(300)), Ran::TookTooLong);
    assert!(began.elapsed() < Duration::from_secs(5), "it was stopped, not waited for");
    assert_eq!(
        run(&script("fails", "echo 'it could not reach the card'; exit 9"), &[], Duration::from_secs(5)),
        Ran::Failed
    );
    assert_eq!(
        run(&script("prints", &format!("printf '{}'", ONE.trim_end())), &[], Duration::from_secs(5)),
        Ran::Printed(ONE.trim_end().into())
    );
    let read =
        Graphics::of(Some(script("card", &format!("printf '{}'", ONE.trim_end()))), Some(slow), Duration::from_secs(5))
            .read();
    assert_eq!(
        (read["driver"].as_str(), read["cards"][0]["memory_mib"].as_u64(), read["compilers"][0]["found"].as_bool()),
        (Some("read"), Some(12282), Some(true))
    );
    assert_eq!(run(&folder.join("not-there"), &[], Duration::from_secs(1)), Ran::Failed);
    let _ = fs::remove_dir_all(&folder);
}
