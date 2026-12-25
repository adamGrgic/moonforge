//! A name of the person's own that their Moonforge answers at, beside this machine: listed by them, and by nobody else.

use app_server::reach;
use serde_json::json;

use super::{Got, Rig, rig};

const PHONE: &str = "my-computer.example.net:8443";

impl Rig {
    /// Asked as a device of the person's own asks: at `host`, by a page of `origin` where one is said.
    fn at(&self, host: &str, origin: Option<&str>, method: &str, path: &str, headers: &str, body: &str) -> Got {
        let from = origin.map(|one| format!("origin: {one}\r\n")).unwrap_or_default();
        self.raw(&format!(
            "{method} {path} HTTP/1.1\r\nhost: {host}\r\n{from}{headers}content-length: {}\r\n\r\n{body}",
            body.len()
        ))
    }

    fn data(&self) -> std::path::PathBuf {
        self.folder.join("data")
    }

    fn proof(&self) -> String {
        std::fs::read_to_string(self.data().join("secret")).unwrap()
    }
}

#[test]
fn no_name_is_listed_until_the_person_lists_one_and_one_not_listed_is_refused_saying_what_to_run() {
    let rig = rig();
    assert!(reach::listed(&rig.data()).is_empty());
    let got = rig.at(PHONE, None, "GET", "/", "", "");
    assert_eq!((got.status, got.json()["code"].as_u64()), (403, Some(1006)));
    assert!(got.json()["says"].as_str().unwrap().contains(&format!("./moonforge reach add {PHONE}")), "{}", got.body);
}

#[test]
fn a_listed_name_answers_and_a_page_of_it_signs_in_with_a_link_made_for_it() {
    let rig = rig();
    reach::add(&rig.data(), PHONE).unwrap();
    let page = rig.at(PHONE, None, "GET", "/", "", "");
    assert_eq!((page.status, page.body.as_str()), (200, "<p>the app"));
    let link =
        rig.ask("POST", "/api/link", &format!("x-secret: {}\r\n", rig.proof()), &json!({ "at": PHONE }).to_string());
    let link = link.json()["link"].as_str().unwrap().to_string();
    assert!(link.starts_with(&format!("https://{PHONE}/#once=")), "{link}");
    let once = json!({ "once": link.split_once("#once=").unwrap().1 }).to_string();
    let origin = format!("https://{PHONE}");
    let entered = rig.at(PHONE, Some(&origin), "POST", "/api/enter", "", &once);
    assert_eq!(entered.status, 200);
    let cookie = entered.head.lines().find_map(|line| line.strip_prefix("set-cookie: ")).unwrap();
    let cookie = format!("cookie: {}\r\n", cookie.split(';').next().unwrap());
    assert_eq!(rig.at(PHONE, Some(&origin), "GET", "/api/kept", &cookie, "").status, 200);
    // Once, as every link.
    assert_eq!(rig.at(PHONE, Some(&origin), "POST", "/api/enter", "", &once).status, 403);
}

#[test]
fn at_a_listed_name_a_page_of_another_origin_is_refused() {
    let rig = rig();
    reach::add(&rig.data(), PHONE).unwrap();
    let page = rig.page();
    for origin in ["https://example.com", "null", &format!("http://{PHONE}"), "https://my-computer.example.net:9999"] {
        assert_eq!(rig.at(PHONE, Some(origin), "GET", "/api/kept", &page, "").status, 403, "{origin}");
    }
    // And this machine's own page is not let in at that name, nor that name's page here.
    let local = format!("http://127.0.0.1:{}", rig.server.port);
    assert_eq!(rig.at(PHONE, Some(&local), "GET", "/api/kept", &page, "").status, 403);
    let here = format!("127.0.0.1:{}", rig.server.port);
    assert_eq!(rig.at(&here, Some(&format!("https://{PHONE}")), "GET", "/api/kept", &page, "").status, 403);
}

#[test]
fn a_name_taken_off_the_list_is_refused_again_and_one_listed_without_its_port_answers_at_every_port() {
    let rig = rig();
    reach::add(&rig.data(), PHONE).unwrap();
    assert_eq!(rig.at("my-computer.example.net:443", None, "GET", "/", "", "").status, 403);
    assert!(reach::remove(&rig.data(), PHONE).unwrap());
    assert_eq!(rig.at(PHONE, None, "GET", "/", "", "").status, 403);
    reach::add(&rig.data(), "https://My-Computer.example.net/").unwrap();
    assert_eq!(reach::listed(&rig.data()), ["my-computer.example.net"]);
    assert_eq!(rig.at(PHONE, None, "GET", "/", "", "").status, 200);
    assert_eq!(rig.at("my-computer.example.net", None, "GET", "/", "", "").status, 200);
}

#[test]
fn a_link_is_made_only_at_a_name_that_is_listed() {
    let rig = rig();
    let refused =
        rig.ask("POST", "/api/link", &format!("x-secret: {}\r\n", rig.proof()), &json!({ "at": PHONE }).to_string());
    assert_eq!((refused.status, refused.json()["code"].as_u64()), (400, Some(1011)));
    assert!(refused.json()["says"].as_str().unwrap().contains("./moonforge reach add"), "{}", refused.body);
    assert_eq!(rig.ask("POST", "/api/link", "x-secret: guessed\r\n", &json!({ "at": PHONE }).to_string()).status, 401);
}

#[test]
fn only_a_machines_name_and_its_port_are_listed_and_this_machines_own_names_need_none() {
    for (said, listed) in [
        ("my-computer.example.net:8443", "my-computer.example.net:8443"),
        ("https://my-computer.example.net:8443/", "my-computer.example.net:8443"),
        ("Box.Example.NET.", "box.example.net"),
        ("100.64.0.7:8443", "100.64.0.7:8443"),
    ] {
        assert_eq!(reach::name(said).as_deref(), Ok(listed), "{said}");
    }
    for said in [
        "",
        "*",
        "my computer",
        "a.example.net:port",
        "a.example.net:99999",
        "a.example.net:0",
        "a.example.net/path",
        "-a.example.net",
        "localhost:7710",
        "127.0.0.1",
    ] {
        assert!(reach::name(said).is_err(), "{said}");
    }
}
