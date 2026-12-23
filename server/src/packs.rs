//! Packs: what a lesson needs that the app does not carry, fetched from its maker's own copy only when the person presses for it
//! (decision 0029). A pack is a file of the app's (`packs/*.json` in its folder): what it is, whose it is, the files it is made of
//! with the size and hash of each, how they are laid out, the licence that is said before it is fetched, and what must be on the
//! computer for it to be of any use. This knows no pack by name: what one fetches is all in its file.
//!
//! One is fetched into a folder of its own beside the others, each file checked against its hash before anything of it is kept,
//! unpacked there, and only then put in its place, `packs/<id>/<version>` in the app's data folder. Whatever goes wrong leaves
//! nothing behind. The folder a pack names is put first on the path of the Mythwright the app carries, so that its runners find
//! what the pack holds as they find a tool of the machine's own, behind the same wall.
//!
//! Fetching and unpacking are done by the system's `curl` and `tar`, as compiling a lesson is done by its compiler: the server takes
//! no package of its own for them.

use std::collections::HashMap;
use std::fs;
use std::io;
use std::path::{Component, Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use serde_json::{Value, json};

use crate::client::Refused;
use crate::code::Code;
use crate::sha;

/// One file of a pack, as its maker lists it.
#[derive(Debug, Clone)]
pub struct Piece {
    pub url: String,
    pub size: u64,
    pub sha256: String,
    /// How many folders at the top of the archive are left out as it is unpacked.
    pub strip: u32,
    /// What of the archive goes where in the pack: a path in it, and one in the pack (`""` is the pack's own top).
    pub put: Vec<(String, String)>,
}

/// A pack, as its file says it.
#[derive(Debug, Clone)]
pub struct Pack {
    pub id: String,
    pub version: String,
    /// What the page is told of it, which is its file without the pieces' own lines.
    pub said: Value,
    pub pieces: Vec<Piece>,
    /// Files written into it after it is unpacked: a path in it, and what it says.
    pub writes: Vec<(String, String)>,
    /// The folder of it that goes on the path, in it, and the program that is there once it is whole.
    pub path: String,
    pub tool: String,
    /// The systems it is made for, as `linux-x86_64`.
    pub systems: Vec<String>,
    /// What must be on this computer for it to be of use, any one of them; and what is said where none is.
    pub needs: Vec<PathBuf>,
    pub missing: String,
    /// Whether its maker's licence is said before it is fetched, and has to be accepted.
    pub licensed: bool,
    /// Its file, as it was read: kept with it once it is installed.
    pub text: String,
}

/// The system the server runs on, as packs name one.
pub fn system() -> String {
    format!("{}-{}", std::env::consts::OS, std::env::consts::ARCH)
}

/// A name the pack gives, which is a folder here: small letters, digits, dots and dashes, never only dots.
fn plain(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= 64
        && name.bytes().all(|one| one.is_ascii_lowercase() || one.is_ascii_digit() || one == b'.' || one == b'-')
        && name.bytes().any(|one| one != b'.')
}

/// A path inside the pack, which can lead nowhere else.
fn inside(path: &str) -> bool {
    Path::new(path).components().all(|one| matches!(one, Component::Normal(_)))
}

/// Where a file may be fetched from: its maker's own address, over HTTPS; or this very machine, which is what checks fetch from.
fn fetchable(url: &str) -> bool {
    url.starts_with("https://") || url.starts_with("http://127.0.0.1:")
}

/// A pack, read from its file; or what is wrong with the file.
pub fn read(text: &str) -> Result<Pack, String> {
    let said: Value = serde_json::from_str(text).map_err(|error| format!("it is not JSON: {error}"))?;
    let words = |name: &str| said[name].as_str().map(str::to_string).ok_or_else(|| format!("it says no {name}"));
    let pairs = |value: &Value| -> Option<Vec<(String, String)>> {
        value.as_array()?.iter().map(|one| Some((one[0].as_str()?.to_string(), one[1].as_str()?.to_string()))).collect()
    };
    let (id, version, path, tool) = (words("id")?, words("version")?, words("path")?, words("tool")?);
    if !plain(&id) || !plain(&version) {
        return Err("its id and version are small letters, digits, dots and dashes".into());
    }
    let mut pieces = Vec::new();
    for one in said["files"].as_array().into_iter().flatten() {
        let piece = Piece {
            url: one["url"].as_str().unwrap_or_default().into(),
            size: one["size"].as_u64().unwrap_or_default(),
            sha256: one["sha256"].as_str().unwrap_or_default().to_ascii_lowercase(),
            strip: one["strip"].as_u64().unwrap_or_default().try_into().map_err(|_| "a file strips too much")?,
            put: pairs(&one["put"]).ok_or("a file says not where it goes")?,
        };
        if !fetchable(&piece.url) {
            return Err(format!("{} is not an address it may be fetched from: its maker's, over HTTPS", piece.url));
        }
        if piece.sha256.len() != 64 || !piece.sha256.bytes().all(|one| one.is_ascii_hexdigit()) || piece.size == 0 {
            return Err(format!("{} says no size or no SHA-256", piece.url));
        }
        if piece.put.iter().any(|(from, to)| !inside(from) || !(to.is_empty() || inside(to))) {
            return Err(format!("what is put of {} leads out of the pack", piece.url));
        }
        pieces.push(piece);
    }
    if pieces.is_empty() {
        return Err("it lists no files".into());
    }
    let writes = pairs(&said["writes"]).unwrap_or_default();
    if writes.iter().any(|(to, _)| !inside(to)) || !(path.is_empty() || inside(&path)) || !inside(&tool) {
        return Err("a file it writes, or its path, leads out of the pack".into());
    }
    let mut shown = said.clone();
    if let Some(all) = shown.as_object_mut() {
        all.remove("files");
        all.remove("writes");
        all.remove("about");
    }
    let size: u64 = pieces.iter().map(|one| one.size).sum();
    let host = pieces[0].url.split('/').nth(2).unwrap_or_default().to_string();
    shown["size"] = json!(size);
    shown["host"] = json!(host);
    Ok(Pack {
        id,
        version,
        pieces,
        writes,
        path,
        tool,
        systems: said["systems"]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(|one| one.as_str().map(Into::into))
            .collect(),
        needs: said["needs"]["any"]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(|one| one.as_str().map(PathBuf::from))
            .collect(),
        missing: said["needs"]["missing"].as_str().unwrap_or("What it needs is not on this computer.").into(),
        licensed: said["licence"].is_object(),
        said: shown,
        text: text.into(),
    })
}

/// The folders of the packs that are installed, to go first on the path of the Mythwright that runs programs.
pub fn on_path(into: &Path) -> Vec<PathBuf> {
    let mut found = Vec::new();
    for pack in fs::read_dir(into).into_iter().flatten().flatten() {
        if pack.file_name().to_string_lossy().starts_with('.') {
            continue;
        }
        for version in fs::read_dir(pack.path()).into_iter().flatten().flatten() {
            let Ok(text) = fs::read_to_string(version.path().join("pack.json")) else { continue };
            if let Ok(one) = read(&text) {
                found.push(if one.path.is_empty() { version.path() } else { version.path().join(&one.path) });
            }
        }
    }
    found.sort();
    found
}

/// Where a pack is being fetched.
#[derive(Debug, Clone, Copy)]
enum Doing {
    Fetching { got: u64, of: u64 },
    Checking,
    Unpacking,
}

pub struct Packs {
    /// The app's packs, as files, and where they are installed.
    from: PathBuf,
    into: PathBuf,
    doing: Mutex<HashMap<String, Doing>>,
    failed: Mutex<HashMap<String, String>>,
    /// What is done once one is installed or removed: the Mythwright that runs programs is let go, so that the next is started with it.
    after: Box<dyn Fn() + Send + Sync>,
}

impl Packs {
    pub fn new(from: PathBuf, into: PathBuf, after: impl Fn() + Send + Sync + 'static) -> Arc<Self> {
        Arc::new(Self { from, into, doing: Mutex::default(), failed: Mutex::default(), after: Box::new(after) })
    }

    /// Every pack the app has, by its id. One whose file is wrong is left out, and said in the log.
    fn all(&self) -> Vec<Pack> {
        let mut files: Vec<PathBuf> = fs::read_dir(&self.from)
            .into_iter()
            .flatten()
            .flatten()
            .map(|one| one.path())
            .filter(|one| one.extension().is_some_and(|one| one == "json"))
            .collect();
        files.sort();
        files
            .iter()
            .filter_map(|file| {
                let text = fs::read_to_string(file).ok()?;
                read(&text).map_err(|why| eprintln!("The pack {} is left out: {why}.", file.display())).ok()
            })
            .collect()
    }

    fn named(&self, id: &str) -> Result<Pack, Refused> {
        self.all()
            .into_iter()
            .find(|one| one.id == id)
            .ok_or_else(|| Refused::new(Code::NotThere, "There is no pack by that name."))
    }

    /// Where an installed pack is.
    fn place(&self, pack: &Pack) -> PathBuf {
        self.into.join(&pack.id).join(&pack.version)
    }

    /// Why it cannot be installed here, where it cannot.
    fn not_here(pack: &Pack) -> Option<String> {
        if !pack.systems.is_empty() && !pack.systems.contains(&system()) {
            return Some(format!(
                "{} is made for {}, and this computer is {}.",
                pack.said["title"].as_str().unwrap_or(&pack.id),
                pack.systems.join(" and "),
                system()
            ));
        }
        (!pack.needs.iter().any(|one| one.exists())).then(|| pack.missing.clone())
    }

    /// One pack as the page is told it: what it is, and where it stands here.
    fn state(&self, pack: &Pack) -> Value {
        let mut said = pack.said.clone();
        let doing = self.doing.lock().expect("doing lock").get(&pack.id).copied();
        let place = self.place(pack);
        let (state, more) = match doing {
            Some(Doing::Fetching { got, of }) => ("installing", json!({ "stage": "fetching", "got": got, "of": of })),
            Some(Doing::Checking) => ("installing", json!({ "stage": "checking" })),
            Some(Doing::Unpacking) => ("installing", json!({ "stage": "unpacking" })),
            None if place.join("pack.json").is_file() => ("installed", json!({ "room": room(&place) })),
            None => match Self::not_here(pack) {
                Some(why) => ("unavailable", json!({ "why": why })),
                None => ("offered", json!({})),
            },
        };
        said["state"] = json!(state);
        for (key, value) in more.as_object().into_iter().flatten() {
            said[key] = value.clone();
        }
        if let Some(failed) = self.failed.lock().expect("failed lock").get(&pack.id) {
            said["failed"] = json!({ "code": Code::PackFailed as u16, "says": failed });
        }
        said
    }

    pub fn list(&self) -> Value {
        json!({ "packs": self.all().iter().map(|one| self.state(one)).collect::<Vec<_>>() })
    }

    /// Starts fetching one, where the person pressed for it and accepted its maker's licence; how it stands is asked after.
    pub fn install(self: &Arc<Self>, id: &str, accepted: bool) -> Result<Value, Refused> {
        let pack = self.named(id)?;
        if let Some(why) = Self::not_here(&pack) {
            return Err(Refused::new(Code::PackNotHere, why));
        }
        if pack.licensed && !accepted {
            return Err(Refused::new(
                Code::NotAccepted,
                format!(
                    "Installing it is accepting {}: read it, and press Install again to accept it.",
                    pack.said["licence"]["name"].as_str().unwrap_or("its maker's licence")
                ),
            ));
        }
        {
            let mut doing = self.doing.lock().expect("doing lock");
            if doing.contains_key(id) {
                drop(doing);
                return Ok(self.state(&pack));
            }
            let of = pack.pieces.iter().map(|one| one.size).sum();
            doing.insert(id.into(), Doing::Fetching { got: 0, of });
        }
        self.failed.lock().expect("failed lock").remove(id);
        let this = self.clone();
        let one = pack.clone();
        std::thread::spawn(move || {
            let done = this.fetch(&one);
            this.doing.lock().expect("doing lock").remove(&one.id);
            match done {
                Ok(()) => (this.after)(),
                Err(says) => {
                    eprintln!("The pack {} was not installed: {says}", one.id);
                    this.failed.lock().expect("failed lock").insert(one.id.clone(), says);
                }
            }
        });
        Ok(self.state(&pack))
    }

    pub fn remove(&self, id: &str) -> Result<Value, Refused> {
        let pack = self.named(id)?;
        if self.doing.lock().expect("doing lock").contains_key(id) {
            return Err(Refused::new(
                Code::PackBusy,
                "It is being installed: wait until that is done, then remove it.",
            ));
        }
        match fs::remove_dir_all(self.into.join(&pack.id)) {
            Err(error) if error.kind() != io::ErrorKind::NotFound => {
                return Err(Refused::new(Code::NotKept, format!("It could not be removed: {error}.")));
            }
            _ => {}
        }
        self.failed.lock().expect("failed lock").remove(id);
        (self.after)();
        Ok(self.state(&pack))
    }

    fn set(&self, id: &str, now: Doing) {
        self.doing.lock().expect("doing lock").insert(id.into(), now);
    }

    /// Fetches, checks and unpacks it into a folder of its own, and puts it in its place only once all of that is done. Whatever
    /// goes wrong, that folder is taken away.
    fn fetch(&self, pack: &Pack) -> Result<(), String> {
        let work = self.into.join(format!(".fetching-{}", pack.id));
        let _ = fs::remove_dir_all(&work);
        let done = self.fetch_into(pack, &work);
        let _ = fs::remove_dir_all(&work);
        done
    }

    fn fetch_into(&self, pack: &Pack, work: &Path) -> Result<(), String> {
        let disk = |error: io::Error| {
            format!("Moonforge's folder could not be written to ({error}). Look whether the disk is full.")
        };
        let root = work.join("pack");
        fs::create_dir_all(&root).map_err(disk)?;
        let of: u64 = pack.pieces.iter().map(|one| one.size).sum();
        let mut before = 0;
        let mut fetched = Vec::new();
        for (at, piece) in pack.pieces.iter().enumerate() {
            let file = work.join(format!("{at}.download"));
            download(piece, &file, |got| {
                self.set(&pack.id, Doing::Fetching { got: before + got.min(piece.size), of })
            })?;
            before += piece.size;
            fetched.push(file);
        }
        self.set(&pack.id, Doing::Checking);
        for (piece, file) in pack.pieces.iter().zip(&fetched) {
            let name = piece.url.rsplit('/').next().unwrap_or(&piece.url);
            let size = fs::metadata(file).map_err(disk)?.len();
            let hash = sha::of_file(file).map_err(disk)?;
            if size != piece.size || hash != piece.sha256 {
                return Err(format!(
                    "{name} is not what its maker says it is: it came to {size} bytes with SHA-256 {hash}, and is said to be {} bytes with {}. Nothing of it was kept. Press Try again; if it is the same again, do not install it.",
                    piece.size, piece.sha256
                ));
            }
        }
        self.set(&pack.id, Doing::Unpacking);
        for (at, (piece, file)) in pack.pieces.iter().zip(&fetched).enumerate() {
            let out = work.join(format!("{at}.unpacked"));
            fs::create_dir_all(&out).map_err(disk)?;
            unpack(file, &out, piece.strip)?;
            let _ = fs::remove_file(file);
            for (from, to) in &piece.put {
                let there = out.join(from);
                if !there.exists() {
                    return Err(format!("{} does not hold {from}, which the pack says it does.", piece.url));
                }
                merge(&there, &if to.is_empty() { root.clone() } else { root.join(to) }).map_err(disk)?;
            }
            let _ = fs::remove_dir_all(&out);
        }
        for (to, text) in &pack.writes {
            fs::write(root.join(to), text).map_err(disk)?;
        }
        let tool = root.join(&pack.path).join(&pack.tool);
        if !tool.is_file() {
            return Err(format!("What was unpacked holds no {}, so it was not kept.", pack.tool));
        }
        // What it is, kept in it: the path is read from here as the Mythwright that runs programs is started.
        fs::write(root.join("pack.json"), &pack.text).map_err(disk)?;
        let home = self.into.join(&pack.id);
        let _ = fs::remove_dir_all(&home);
        fs::create_dir_all(&home).map_err(disk)?;
        fs::rename(&root, home.join(&pack.version)).map_err(disk)
    }
}

/// How much room a folder takes, in bytes.
fn room(folder: &Path) -> u64 {
    fs::read_dir(folder)
        .into_iter()
        .flatten()
        .flatten()
        .map(|one| match one.file_type() {
            Ok(kind) if kind.is_dir() => room(&one.path()),
            Ok(kind) if kind.is_file() => one.metadata().map_or(0, |one| one.len()),
            _ => 0,
        })
        .sum()
}

/// Fetches one file with the system's `curl`, telling how much has come as it comes.
fn download(piece: &Piece, file: &Path, got: impl Fn(u64)) -> Result<(), String> {
    let host = piece.url.split('/').nth(2).unwrap_or_default();
    let ways = if piece.url.starts_with("https://") { "=https" } else { "=http" };
    let mut child = Command::new("curl")
        .args([
            "--fail",
            "--silent",
            "--show-error",
            "--location",
            "--max-redirs",
            "5",
            "--proto",
            ways,
            "--proto-redir",
            ways,
        ])
        .args(["--connect-timeout", "30", "--speed-time", "60", "--speed-limit", "1024", "--output"])
        .arg(file)
        .arg(&piece.url)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|error| match error.kind() {
            io::ErrorKind::NotFound => {
                "Fetching it takes curl, which is not on this computer. Install curl, and press Try again.".to_string()
            }
            _ => format!("curl could not be started: {error}."),
        })?;
    let ended = loop {
        if let Some(ended) = child.try_wait().map_err(|error| error.to_string())? {
            break ended;
        }
        got(fs::metadata(file).map_or(0, |one| one.len()));
        std::thread::sleep(Duration::from_millis(100));
    };
    got(fs::metadata(file).map_or(0, |one| one.len()));
    if ended.success() {
        return Ok(());
    }
    let mut said = String::new();
    if let Some(mut errors) = child.stderr.take() {
        let _ = io::Read::read_to_string(&mut errors, &mut said);
    }
    let said = said.trim().lines().last().unwrap_or("it said nothing").trim_start_matches("curl: ").to_string();
    Err(format!(
        "It could not be fetched from {host} ({said}). Look whether this computer is online, and press Try again."
    ))
}

/// Unpacks an archive with the system's `tar`, which reads how it was packed by itself.
fn unpack(file: &Path, into: &Path, strip: u32) -> Result<(), String> {
    let out = Command::new("tar")
        .arg("-xf")
        .arg(file)
        .arg("-C")
        .arg(into)
        .arg(format!("--strip-components={strip}"))
        .args(["--no-same-owner", "--no-same-permissions"])
        .stdin(Stdio::null())
        .output()
        .map_err(|error| match error.kind() {
            io::ErrorKind::NotFound => "Unpacking it takes tar, which is not on this computer.".to_string(),
            _ => format!("tar could not be started: {error}."),
        })?;
    if out.status.success() {
        return Ok(());
    }
    let said = String::from_utf8_lossy(&out.stderr);
    Err(format!("It could not be unpacked: {}", said.trim().lines().last().unwrap_or("tar said nothing")))
}

/// Moves a file or a folder's whole content to `to`, into what is there already: a file there is replaced.
fn merge(from: &Path, to: &Path) -> io::Result<()> {
    if !from.is_dir() || from.is_symlink() {
        if to.is_dir() && !to.is_symlink() {
            fs::remove_dir_all(to)?;
        } else if to.symlink_metadata().is_ok() {
            fs::remove_file(to)?;
        }
        if let Some(up) = to.parent() {
            fs::create_dir_all(up)?;
        }
        return fs::rename(from, to);
    }
    if !to.is_dir() || to.is_symlink() {
        if to.symlink_metadata().is_ok() {
            fs::remove_file(to)?;
        }
        if let Some(up) = to.parent() {
            fs::create_dir_all(up)?;
        }
        return fs::rename(from, to);
    }
    for one in fs::read_dir(from)? {
        let one = one?;
        merge(&one.path(), &to.join(one.file_name()))?;
    }
    Ok(())
}
