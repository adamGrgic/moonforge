//! Asking the Mythwright beside this server, over this machine's loopback and nowhere else.

use std::io::{self, BufRead, BufReader, Read, Write};
use std::net::{Ipv4Addr, TcpStream};
use std::time::Duration;

use serde_json::Value;

use crate::code::Code;

/// A refusal of its, in its own words, or that it did not answer.
#[derive(Debug, Clone)]
pub struct Refused {
    pub code: Code,
    /// What it answered with, where it answered.
    pub status: u16,
    pub says: String,
}

impl Refused {
    pub fn new(code: Code, says: impl Into<String>) -> Self {
        Self { code, status: 0, says: says.into() }
    }
}

impl From<io::Error> for Refused {
    fn from(error: io::Error) -> Self {
        Self::new(Code::DoesNotAnswer, format!("Mythwright did not answer ({error})."))
    }
}

struct Head {
    status: u16,
    chunked: bool,
    length: Option<usize>,
}

/// How whoever asks shows who they are.
enum Who<'a> {
    Key(&'a str),
    Secret(&'a str),
}

fn ask(
    port: u16,
    who: &Who,
    method: &str,
    path: &str,
    body: Option<&[u8]>,
) -> io::Result<(Head, BufReader<TcpStream>)> {
    let mut to = TcpStream::connect((Ipv4Addr::LOCALHOST, port))?;
    // A program may take a minute to build and then run.
    to.set_read_timeout(Some(Duration::from_secs(100)))?;
    let mut head = format!(
        "{method} {path} HTTP/1.1\r\nhost: 127.0.0.1:{port}\r\nconnection: close\r\n{}\r\n",
        match who {
            Who::Key(one) => format!("authorization: Bearer {one}"),
            Who::Secret(one) => format!("x-secret: {one}"),
        }
    );
    if let Some(body) = body {
        head.push_str(&format!("content-type: application/json\r\ncontent-length: {}\r\n", body.len()));
    }
    head.push_str("\r\n");
    to.write_all(head.as_bytes())?;
    to.write_all(body.unwrap_or_default())?;
    let mut lines = BufReader::new(to);
    let mut first = String::new();
    lines.read_line(&mut first)?;
    let status = first
        .split_whitespace()
        .nth(1)
        .and_then(|one| one.parse().ok())
        .ok_or_else(|| io::Error::other("no answer of HTTP"))?;
    let mut head = Head { status, chunked: false, length: None };
    loop {
        let mut line = String::new();
        if lines.read_line(&mut line)? == 0 || line.trim().is_empty() {
            return Ok((head, lines));
        }
        let line = line.to_ascii_lowercase();
        if let Some(said) = line.strip_prefix("content-length:") {
            head.length = said.trim().parse().ok();
        } else if line.starts_with("transfer-encoding:") && line.contains("chunked") {
            head.chunked = true;
        }
    }
}

/// The next part of an answer that comes in parts; none at its end.
fn part(from: &mut impl BufRead) -> io::Result<Option<Vec<u8>>> {
    let mut size = String::new();
    from.read_line(&mut size)?;
    let size =
        usize::from_str_radix(size.trim().split(';').next().unwrap_or_default(), 16).map_err(io::Error::other)?;
    let mut bytes = vec![0; size + 2];
    from.read_exact(&mut bytes)?;
    bytes.truncate(size);
    Ok((size > 0).then_some(bytes))
}

pub fn text(port: u16, token: &str, method: &str, path: &str, body: Option<&Value>) -> Result<String, Refused> {
    whole(port, &Who::Key(token), method, path, body)
}

fn whole(port: u16, who: &Who, method: &str, path: &str, body: Option<&Value>) -> Result<String, Refused> {
    let body = body.map(Value::to_string);
    let (head, mut from) = ask(port, who, method, path, body.as_ref().map(String::as_bytes))?;
    let mut all = Vec::new();
    if head.chunked {
        while let Some(more) = part(&mut from)? {
            all.extend(more);
        }
    } else if let Some(length) = head.length {
        all.resize(length, 0);
        from.read_exact(&mut all)?;
    } else {
        from.read_to_end(&mut all)?;
    }
    let said = String::from_utf8_lossy(&all).into_owned();
    if (200..300).contains(&head.status) {
        return Ok(said);
    }
    let error = serde_json::from_str::<Value>(&said).map(|mut one| one["error"].take()).unwrap_or_default();
    let kind = error["kind"].as_str().map(|kind| format!(" ({kind})")).unwrap_or_default();
    Err(Refused {
        code: if head.status == 401 || head.status == 403 { Code::KeyRefused } else { Code::ItRefused },
        status: head.status,
        says: error["message"]
            .as_str()
            .map_or_else(|| format!("Mythwright refused it ({}).", head.status), |says| format!("{says}{kind}")),
    })
}

pub fn json(port: u16, token: &str, method: &str, path: &str, body: Option<&Value>) -> Result<Value, Refused> {
    let said = text(port, token, method, path, body)?;
    if said.is_empty() {
        return Ok(Value::Null);
    }
    serde_json::from_str(&said).map_err(|_| Refused::new(Code::NotUnderstood, "What answered is not Mythwright."))
}

/// Asks this app's own server, as whoever can read its folder.
pub fn proved(port: u16, secret: &str, path: &str, body: &Value) -> Result<Value, Refused> {
    let said = whole(port, &Who::Secret(secret), "POST", path, Some(body))?;
    serde_json::from_str(&said)
        .map_err(|_| Refused::new(Code::NotUnderstood, "What answered is not this app's server."))
}

/// Follows its events, each handed on as it comes, until the stream ends. It says something now and then even when nothing
/// happens, so a silence longer than that is an end too.
pub fn follow(
    port: u16,
    token: &str,
    topics: &str,
    opened: impl FnOnce(),
    mut each: impl FnMut(Value),
) -> io::Result<()> {
    let (head, mut from) = ask(port, &Who::Key(token), "GET", &format!("/api/events?topics={topics}"), None)?;
    if head.status != 200 {
        return Err(io::Error::other(format!("its events were refused ({})", head.status)));
    }
    opened();
    let mut held = String::new();
    while let Some(more) = part(&mut from)? {
        held.push_str(&String::from_utf8_lossy(&more));
        while let Some(end) = held.find("\n\n") {
            let one: String = held.drain(..end + 2).collect();
            let data: String = one
                .lines()
                .filter_map(|line| line.strip_prefix("data:"))
                .map(str::trim_start)
                .collect::<Vec<_>>()
                .join("\n");
            if let Ok(event) = serde_json::from_str::<Value>(&data) {
                each(event);
            }
        }
    }
    Ok(())
}
