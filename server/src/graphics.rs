//! Which graphics card the machine has, and what a lesson for it can be built with, read from the card's own driver. The page is told
//! what was read, and why nothing was where nothing was; a card that is not there is never named.
//!
//! The driver's program and the compiler are named here alone: the page says only what it is told.

use std::env;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::Mutex;
use std::sync::mpsc::channel;
use std::thread;
use std::time::{Duration, Instant};

use serde_json::{Value, json};

/// The program the card's driver comes with, which says what card there is and how busy it is.
const DRIVER: &str = "nvidia-smi";
/// Where WSL puts the driver's programs, which is not always on the path.
const BESIDE: &str = "/usr/lib/wsl/lib";
/// What it is asked, one card a line, with no heading and no units.
const ASKED: [&str; 2] =
    ["--query-gpu=name,memory.total,memory.used,utilization.gpu,driver_version", "--format=csv,noheader,nounits"];
/// The compiler of the language that is written for the card, and that language's name.
const COMPILER: &str = "nvcc";
const LANGUAGE: &str = "CUDA";

/// How long the driver may take to answer, and how long one answer is given to every page that asks.
const WAIT: Duration = Duration::from_secs(3);
const LASTS: Duration = Duration::from_secs(2);

/// One card, as its driver said it.
#[derive(Debug, Clone, PartialEq)]
pub struct Card {
    pub name: String,
    pub memory_mib: u64,
    /// Not every card says these.
    pub used_mib: Option<u64>,
    pub busy: Option<u64>,
    pub driver: String,
}

/// What came of asking the driver.
#[derive(Debug, Clone, PartialEq)]
pub enum Ran {
    /// Its program is not on this machine.
    NotFound,
    /// It ended well, and printed this.
    Printed(String),
    /// It ended with an error.
    Failed,
    /// It did not end in time, and was stopped.
    TookTooLong,
}

/// The cards a driver's lines say, or `None` where a line is not what it was asked for. A card's name may hold a comma; the four
/// after it never do, so they are read from the end.
pub fn cards(printed: &str) -> Option<Vec<Card>> {
    let lines: Vec<&str> = printed.lines().map(str::trim).filter(|line| !line.is_empty()).collect();
    if lines.is_empty() {
        return None;
    }
    lines
        .into_iter()
        .map(|line| {
            let fields: Vec<&str> = line.split(',').map(str::trim).collect();
            let [name @ .., total, used, busy, driver] = fields.as_slice() else { return None };
            let name = name.join(", ");
            let said = |one: &str| one.parse::<u64>().ok();
            let driver = (*driver).to_string();
            if name.is_empty() || driver.is_empty() || !driver.chars().all(|one| one.is_ascii_digit() || one == '.') {
                return None;
            }
            Some(Card { name, memory_mib: said(total)?, used_mib: said(used), busy: said(busy), driver })
        })
        .collect()
}

/// What the page is told of what came of asking: `read` with the cards, or `none`, `failed`, `garbled` or `slow`.
pub fn said(ran: &Ran, compiler: bool) -> Value {
    let (driver, cards) = match ran {
        Ran::NotFound => ("none", Vec::new()),
        Ran::Failed => ("failed", Vec::new()),
        Ran::TookTooLong => ("slow", Vec::new()),
        Ran::Printed(printed) => cards(printed).map_or(("garbled", Vec::new()), |cards| ("read", cards)),
    };
    let cards: Vec<Value> = cards
        .iter()
        .map(|one| {
            json!({ "name": one.name, "memory_mib": one.memory_mib, "used_mib": one.used_mib, "busy": one.busy, "driver": one.driver })
        })
        .collect();
    json!({ "driver": driver, "cards": cards, "compilers": [{ "language": LANGUAGE, "found": compiler }] })
}

/// Runs a program with nothing to read and its errors let go, and stops it where it has not ended by `wait`.
pub fn run(program: &Path, args: &[&str], wait: Duration) -> Ran {
    let Ok(mut child) =
        Command::new(program).args(args).stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::null()).spawn()
    else {
        return Ran::Failed;
    };
    let mut out = child.stdout.take();
    let (to, from) = channel();
    thread::spawn(move || {
        let mut printed = String::new();
        if let Some(out) = out.as_mut() {
            let _ = out.take(64 * 1024).read_to_string(&mut printed);
        }
        let _ = to.send(printed);
    });
    let until = Instant::now() + wait;
    loop {
        match child.try_wait() {
            Ok(Some(ended)) => {
                let printed = from.recv_timeout(Duration::from_millis(200)).unwrap_or_default();
                return if ended.success() { Ran::Printed(printed) } else { Ran::Failed };
            }
            Ok(None) if Instant::now() < until => thread::sleep(Duration::from_millis(15)),
            _ => {
                let _ = child.kill();
                let _ = child.wait();
                return Ran::TookTooLong;
            }
        }
    }
}

/// A program by its name, on the path or in one of the folders given after it.
pub fn found(name: &str, also: &[&str]) -> Option<PathBuf> {
    let path = env::var_os("PATH").unwrap_or_default();
    let names = [name.to_string(), format!("{name}.exe")];
    env::split_paths(&path)
        .chain(also.iter().map(PathBuf::from))
        .flat_map(|folder| names.iter().map(move |one| folder.join(one)))
        .find(|one| one.is_file())
}

/// What the page is told, read again only where the last reading is older than `LASTS`, so that many pages ask the driver once.
pub struct Graphics {
    driver: Option<PathBuf>,
    compiler: Option<PathBuf>,
    wait: Duration,
    last: Mutex<Option<(Instant, Value)>>,
}

impl Graphics {
    /// As this machine has them.
    pub fn here() -> Self {
        Self::of(found(DRIVER, &[BESIDE]), found(COMPILER, &[]), WAIT)
    }

    /// With the driver's program and the compiler given: either may be none.
    pub fn of(driver: Option<PathBuf>, compiler: Option<PathBuf>, wait: Duration) -> Self {
        Self { driver, compiler, wait, last: Mutex::default() }
    }

    pub fn read(&self) -> Value {
        let mut last = self.last.lock().expect("graphics lock");
        if let Some((at, value)) = last.as_ref()
            && at.elapsed() < LASTS
        {
            return value.clone();
        }
        let ran = self.driver.as_ref().map_or(Ran::NotFound, |program| run(program, &ASKED, self.wait));
        let value = said(&ran, self.compiler.is_some());
        *last = Some((Instant::now(), value.clone()));
        value
    }
}
