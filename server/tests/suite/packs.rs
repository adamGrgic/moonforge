//! Packs, fetched from a stand-in of their maker's server on this machine: never from the network.

use std::fs;
use std::io::{BufRead, BufReader, Write};
use std::net::{Ipv4Addr, TcpListener};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use app_server::engine::Engine;
use app_server::packs::{Packs, on_path, read, system};
use app_server::sha;
use serde_json::{Value, json};

/// A folder of its own, taken away however the test ends.
struct Folder(PathBuf);

impl Drop for Folder {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

fn folder() -> Folder {
    let at = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join(app_server::secret());
    fs::create_dir_all(&at).unwrap();
    Folder(at)
}

/// A maker's server on this machine: each path it serves, the bytes there, and every path it was asked for.
struct Maker {
    port: u16,
    asked: Arc<Mutex<Vec<String>>>,
}

fn maker(files: Vec<(String, Vec<u8>)>) -> Maker {
    let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).unwrap();
    let port = listener.local_addr().unwrap().port();
    let asked = Arc::new(Mutex::new(Vec::new()));
    let heard = asked.clone();
    std::thread::spawn(move || {
        for mut stream in listener.incoming().flatten() {
            let mut first = String::new();
            let mut lines = BufReader::new(stream.try_clone().unwrap());
            let _ = lines.read_line(&mut first);
            loop {
                let mut line = String::new();
                if lines.read_line(&mut line).unwrap_or(0) == 0 || line == "\r\n" {
                    break;
                }
            }
            let path = first.split(' ').nth(1).unwrap_or_default().to_string();
            heard.lock().unwrap().push(path.clone());
            let answer = match files.iter().find(|(at, _)| *at == path) {
                Some((_, bytes)) => {
                    let mut all =
                        format!("HTTP/1.1 200 OK\r\ncontent-length: {}\r\nconnection: close\r\n\r\n", bytes.len())
                            .into_bytes();
                    all.extend_from_slice(bytes);
                    all
                }
                None => b"HTTP/1.1 404 Not Found\r\ncontent-length: 0\r\nconnection: close\r\n\r\n".to_vec(),
            };
            let _ = stream.write_all(&answer);
        }
    });
    Maker { port, asked }
}

/// An archive as a maker packs one: a folder at its top, its tool in `bin/`, a header in `include/`, and a licence.
fn archive(at: &Path) -> Vec<u8> {
    let top = at.join("made/tool-archive");
    fs::create_dir_all(top.join("bin")).unwrap();
    fs::create_dir_all(top.join("include")).unwrap();
    fs::write(top.join("bin/tool"), "#!/bin/sh\necho built\n").unwrap();
    fs::write(top.join("include/tool.h"), "int tool;\n").unwrap();
    fs::write(top.join("LICENSE"), "the maker's words\n").unwrap();
    let file = at.join("made/tool.tar.xz");
    let made =
        Command::new("tar").arg("-cJf").arg(&file).arg("-C").arg(at.join("made")).arg("tool-archive").status().unwrap();
    assert!(made.success());
    fs::read(file).unwrap()
}

/// A pack of one archive from the maker at `port`, said to have `hash`, needing `needs`.
fn manifest(port: u16, bytes: &[u8], hash: &str, needs: &Path) -> Value {
    json!({
        "id": "tool", "title": "The tool for your card", "offer": "Install the tool", "languages": ["tl"],
        "says": "Its lessons run on the processor here.", "what": "The maker's tool", "from": "The maker", "version": "1.2.3",
        "systems": [system()],
        "needs": { "any": [needs, "/nowhere/at/all"], "missing": "No driver of the maker's is on this computer." },
        "licence": { "name": "The maker's licence", "url": "https://example.invalid/licence", "says": "Installing it is accepting it." },
        "files": [{ "url": format!("http://127.0.0.1:{port}/tool.tar.xz"), "size": bytes.len(), "sha256": hash, "strip": 1,
                    "put": [["bin", ""], ["include", "include"], ["LICENSE", "LICENSE"]] }],
        "writes": [["tool.profile", "TOP = here\n"]],
        "path": "", "tool": "tool"
    })
}

struct Rig {
    packs: Arc<Packs>,
    into: PathBuf,
    after: Arc<AtomicUsize>,
    maker: Maker,
    _folder: Folder,
}

/// Packs with the one above, from a maker that serves it; `wrong` says another hash than the archive has.
fn rig(wrong: bool, driver: bool) -> Rig {
    let at = folder();
    let bytes = archive(&at.0);
    let served = maker(vec![("/tool.tar.xz".into(), bytes.clone())]);
    let hash = if wrong { sha::of(b"something else") } else { sha::of(&bytes) };
    let driver_file = at.0.join("driver");
    if driver {
        fs::write(&driver_file, "").unwrap();
    }
    fs::create_dir_all(at.0.join("app/packs")).unwrap();
    let text = manifest(served.port, &bytes, &hash, &driver_file).to_string();
    fs::write(at.0.join("app/packs/tool.json"), text).unwrap();
    let after = Arc::new(AtomicUsize::new(0));
    let told = after.clone();
    let into = at.0.join("data/packs");
    let packs = Packs::new(at.0.join("app/packs"), into.clone(), move || {
        told.fetch_add(1, Ordering::SeqCst);
    });
    Rig { packs, into, after, maker: served, _folder: at }
}

impl Rig {
    fn one(&self) -> Value {
        self.packs.list()["packs"][0].clone()
    }

    /// How it stands once it is no longer being installed.
    fn settled(&self) -> Value {
        let until = Instant::now() + Duration::from_secs(20);
        loop {
            let now = self.one();
            if now["state"] != "installing" || Instant::now() > until {
                return now;
            }
            std::thread::sleep(Duration::from_millis(20));
        }
    }

    /// Everything under the folder packs are kept in.
    fn left(&self) -> Vec<String> {
        fs::read_dir(&self.into)
            .into_iter()
            .flatten()
            .flatten()
            .map(|one| one.file_name().to_string_lossy().into_owned())
            .collect()
    }
}

#[test]
fn sha256_is_the_one_every_maker_writes() {
    assert_eq!(sha::of(b""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    assert_eq!(sha::of(b"abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    assert_eq!(
        sha::of(b"abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq"),
        "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1"
    );
    let at = folder();
    fs::write(at.0.join("a"), vec![b'a'; 1_000_000]).unwrap();
    assert_eq!(
        sha::of_file(&at.0.join("a")).unwrap(),
        "cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0"
    );
}

#[test]
fn a_pack_is_offered_where_its_driver_is_and_says_why_not_where_it_is_not() {
    let here = rig(false, true);
    let one = here.one();
    assert_eq!(
        (one["state"].as_str(), one["host"].as_str()),
        (Some("offered"), Some(format!("127.0.0.1:{}", here.maker.port).as_str()))
    );
    assert_eq!(one["licence"]["name"], "The maker's licence");
    assert!(
        one.get("files").is_none() && one.get("writes").is_none(),
        "the page is told what it is, not how it is unpacked"
    );
    let none = rig(false, false);
    assert_eq!(none.one()["state"], "unavailable");
    assert_eq!(none.one()["why"], "No driver of the maker's is on this computer.");
    let refused = none.packs.install("tool", true).unwrap_err();
    assert_eq!((refused.code as u16, refused.says.as_str()), (1020, "No driver of the maker's is on this computer."));
    assert!(none.maker.asked.lock().unwrap().is_empty(), "nothing is fetched for a computer it is of no use on");
}

#[test]
fn nothing_is_fetched_until_the_person_accepted_its_makers_licence() {
    let here = rig(false, true);
    let refused = here.packs.install("tool", false).unwrap_err();
    assert_eq!(refused.code as u16, 1022);
    assert!(refused.says.contains("The maker's licence"), "{}", refused.says);
    assert!(here.maker.asked.lock().unwrap().is_empty());
    assert!(here.left().is_empty());
    assert_eq!(here.packs.install("other", true).unwrap_err().code as u16, 1004);
}

#[test]
fn a_pack_is_fetched_checked_and_unpacked_and_its_folder_goes_first_on_the_path() {
    let here = rig(false, true);
    assert!(on_path(&here.into).is_empty());
    assert_eq!(here.packs.install("tool", true).unwrap()["state"], "installing");
    let done = here.settled();
    assert_eq!(done["state"], "installed", "{done}");
    assert!(done["room"].as_u64().unwrap() > 0);
    let place = here.into.join("tool/1.2.3");
    assert_eq!(on_path(&here.into), vec![place.clone()]);
    for one in ["tool", "include/tool.h", "LICENSE", "tool.profile", "pack.json"] {
        assert!(place.join(one).is_file(), "{one} is in it");
    }
    assert_eq!(fs::read_to_string(place.join("tool.profile")).unwrap(), "TOP = here\n");
    assert_eq!(here.left(), vec!["tool".to_string()], "what it was fetched and unpacked in is gone");
    assert_eq!(here.after.load(Ordering::SeqCst), 1, "what runs programs is let go, to be started with it");
    assert_eq!(*here.maker.asked.lock().unwrap(), vec!["/tool.tar.xz".to_string()]);

    let gone = here.packs.remove("tool").unwrap();
    assert_eq!(gone["state"], "offered");
    assert!(here.left().is_empty() && on_path(&here.into).is_empty(), "removed, nothing of it stays");
    assert_eq!(here.after.load(Ordering::SeqCst), 2);
}

#[test]
fn a_file_that_is_not_what_its_maker_says_is_refused_and_nothing_is_left_behind() {
    let here = rig(true, true);
    here.packs.install("tool", true).unwrap();
    let done = here.settled();
    assert_eq!(done["state"], "offered", "{done}");
    assert_eq!(done["failed"]["code"], 1021);
    let says = done["failed"]["says"].as_str().unwrap();
    assert!(
        says.starts_with("tool.tar.xz is not what its maker says it is") && says.contains("Nothing of it was kept"),
        "{says}"
    );
    assert!(here.left().is_empty(), "nothing is left: {:?}", here.left());
    assert!(on_path(&here.into).is_empty());
    assert_eq!(here.after.load(Ordering::SeqCst), 0);
}

#[test]
fn a_file_the_maker_does_not_serve_is_said_in_a_sentence_and_leaves_nothing() {
    let here = rig(false, true);
    let text =
        fs::read_to_string(here._folder.0.join("app/packs/tool.json")).unwrap().replace("/tool.tar.xz", "/gone.tar.xz");
    fs::write(here._folder.0.join("app/packs/tool.json"), text).unwrap();
    here.packs.install("tool", true).unwrap();
    let done = here.settled();
    let says = done["failed"]["says"].as_str().unwrap();
    assert!(
        says.starts_with(&format!("It could not be fetched from 127.0.0.1:{}", here.maker.port))
            && says.ends_with("press Try again."),
        "{says}"
    );
    assert!(here.left().is_empty());
}

#[test]
fn a_pack_fetches_only_from_its_makers_own_address_and_puts_nothing_outside_itself() {
    let at = folder();
    let good = manifest(1, b"x", &sha::of(b"x"), &at.0);
    assert!(read(&good.to_string()).is_ok());
    let with = |pointer: &str, value: Value| {
        let mut one = good.clone();
        *one.pointer_mut(pointer).unwrap() = value;
        read(&one.to_string()).unwrap_err()
    };
    assert!(
        with("/files/0/url", json!("http://example.com/tool.tar.xz"))
            .contains("is not an address it may be fetched from")
    );
    assert!(with("/files/0/url", json!("ftp://example.com/tool.tar.xz")).contains("is not an address"));
    assert!(with("/files/0/sha256", json!("abc")).contains("no SHA-256"));
    assert!(with("/files/0/put/0/1", json!("../outside")).contains("leads out of the pack"));
    assert!(with("/files/0/put/0/0", json!("/etc")).contains("leads out of the pack"));
    assert!(with("/writes/0/0", json!("../../x")).contains("leads out of the pack"));
    assert!(with("/id", json!("../tool")).contains("small letters"));
}

#[test]
fn the_cuda_pack_comes_from_its_makers_own_copy_says_its_licence_first_and_needs_its_driver() {
    let pack = read(include_str!("../../../packs/cuda.json")).unwrap();
    assert_eq!((pack.id.as_str(), pack.tool.as_str(), pack.path.as_str()), ("cuda", "nvcc", ""));
    assert!(
        pack.pieces.iter().all(|one| one.url.starts_with("https://developer.download.nvidia.com/compute/cuda/redist/"))
    );
    assert!(pack.licensed && pack.said["licence"]["url"] == "https://docs.nvidia.com/cuda/eula/index.html");
    assert!(pack.needs.iter().any(|one| one == Path::new("/usr/lib/wsl/lib/libcuda.so.1")));
    assert!(pack.needs.iter().any(|one| one == Path::new("/dev/nvidiactl")));
    assert_eq!(pack.said["languages"], json!(["cuda"]));
    // The compiler finds what it needs beside itself, so the wall that shows its folder shows all of it.
    let profile = &pack.writes.iter().find(|(to, _)| to == "nvcc.profile").unwrap().1;
    assert!(profile.contains("TOP              = $(_HERE_)\n"), "{profile}");
    assert_eq!(pack.said["size"], 82_810_668);
}

#[test]
fn the_mythwright_that_runs_programs_is_started_with_an_installed_packs_folder_first_on_its_path() {
    let at = folder();
    let data = at.0.join("data");
    let place = data.join("packs/tool/1.2.3");
    fs::create_dir_all(&place).unwrap();
    let pack = manifest(1, b"x", &sha::of(b"x"), &at.0);
    fs::write(place.join("pack.json"), pack.to_string()).unwrap();
    let seen = at.0.join("path-seen");
    let program = at.0.join("moonforge-engine");
    // A stand-in that writes down the path it was started with, says it is running, and refuses everything after.
    fs::write(
        &program,
        format!(
            "#!/bin/sh\n[ \"$1\" = serve ] || exit 1\nprintf '%s' \"$PATH\" > '{}'\nfor one; do [ \"$was\" = --listen ] && echo \"Mythwright is running at http://$one\"; was=$one; done\nsleep 1\n",
            seen.display()
        ),
    )
    .unwrap();
    #[cfg(unix)]
    fs::set_permissions(&program, std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap();
    let engine = Engine::new(program, data.join("engine"), "shop", &[], Vec::new());
    assert!(engine.up().is_err(), "the stand-in makes no key");
    engine.stop();
    let path = fs::read_to_string(&seen).unwrap();
    assert!(path.starts_with(&format!("{}:", place.display())), "{path}");
}
