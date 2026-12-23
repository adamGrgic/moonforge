//! As much of HTTP/1.1 as a page on this machine needs: one request a connection, a body of a said length, an answer whole or as
//! a stream of events. What is not that is refused rather than guessed at.

use std::collections::HashMap;
use std::io::{self, BufRead, BufReader, Read, Write};
use std::net::TcpStream;

use crate::code::Code;
use std::time::Duration;

/// The most a request's head and body may come to: a lab's code is a few kilobytes.
const MOST_HEAD: u64 = 32 * 1024;
const MOST_BODY: usize = 4 * 1024 * 1024;

#[derive(Debug, Default)]
pub struct Request {
    pub method: String,
    pub path: String,
    pub headers: HashMap<String, String>,
    pub body: Vec<u8>,
}

impl Request {
    pub fn header(&self, name: &str) -> Option<&str> {
        self.headers.get(name).map(String::as_str)
    }

    pub fn cookie(&self, name: &str) -> Option<&str> {
        self.header("cookie")?
            .split(';')
            .filter_map(|one| one.trim().split_once('='))
            .find(|(had, _)| *had == name)
            .map(|(_, value)| value)
    }

    pub fn text(&self) -> String {
        String::from_utf8_lossy(&self.body).into_owned()
    }
}

fn bad(says: &str) -> io::Error {
    io::Error::new(io::ErrorKind::InvalidData, says.to_string())
}

/// A request read whole; none where the connection closed without one.
pub fn read(stream: &TcpStream) -> io::Result<Option<Request>> {
    stream.set_read_timeout(Some(Duration::from_secs(20)))?;
    let mut lines = BufReader::new(stream.take(MOST_HEAD));
    let mut first = String::new();
    if lines.read_line(&mut first)? == 0 {
        return Ok(None);
    }
    let mut parts = first.split_whitespace();
    let (Some(method), Some(path), Some("HTTP/1.1" | "HTTP/1.0"), None) =
        (parts.next(), parts.next(), parts.next(), parts.next())
    else {
        return Err(bad("not a request"));
    };
    let mut request = Request { method: method.into(), path: path.into(), ..Request::default() };
    loop {
        let mut line = String::new();
        if lines.read_line(&mut line)? == 0 {
            return Err(bad("the head does not end, or is too long"));
        }
        let line = line.trim_end();
        if line.is_empty() {
            break;
        }
        let (name, value) = line.split_once(':').ok_or_else(|| bad("a header with no name"))?;
        // Said twice, one of them would be believed here and the other somewhere else.
        if request.headers.insert(name.trim().to_ascii_lowercase(), value.trim().to_string()).is_some() {
            return Err(bad("a header said twice"));
        }
    }
    if request.headers.contains_key("transfer-encoding") {
        return Err(bad("a body in parts is not taken"));
    }
    let length = match request.header("content-length") {
        Some(said) => said.parse::<usize>().map_err(|_| bad("a length that is no number"))?,
        None => 0,
    };
    if length > MOST_BODY {
        return Err(bad("too much was sent"));
    }
    lines.get_mut().set_limit(length as u64);
    let mut body = Vec::with_capacity(length);
    lines.read_to_end_up_to(length, &mut body)?;
    request.body = body;
    Ok(Some(request))
}

/// Reads so many bytes and no more, those already held first.
trait UpTo {
    fn read_to_end_up_to(&mut self, length: usize, into: &mut Vec<u8>) -> io::Result<()>;
}
impl<R: Read> UpTo for BufReader<R> {
    fn read_to_end_up_to(&mut self, length: usize, into: &mut Vec<u8>) -> io::Result<()> {
        into.resize(length, 0);
        self.read_exact(into)
    }
}

#[derive(Debug)]
pub struct Answer {
    pub status: u16,
    pub headers: Vec<(&'static str, String)>,
    pub body: Vec<u8>,
}

impl Answer {
    pub fn new(status: u16, kind: &str, body: impl Into<Vec<u8>>) -> Self {
        Self { status, headers: vec![("content-type", kind.to_string())], body: body.into() }
    }

    pub fn json(value: &serde_json::Value) -> Self {
        Self::new(200, "application/json", value.to_string()).with("cache-control", "no-store")
    }

    /// Why not, in a sentence.
    pub fn refused(status: u16, code: Code, says: &str) -> Self {
        Self::new(status, "application/json", serde_json::json!({ "code": code as u16, "says": says }).to_string())
            .with("cache-control", "no-store")
    }

    #[must_use]
    pub fn with(mut self, name: &'static str, value: impl Into<String>) -> Self {
        self.headers.push((name, value.into()));
        self
    }

    pub fn send(&self, mut to: &TcpStream) -> io::Result<()> {
        let mut head = format!(
            "HTTP/1.1 {} {}\r\nconnection: close\r\nx-content-type-options: nosniff\r\ncontent-length: {}\r\n",
            self.status,
            reason(self.status),
            self.body.len()
        );
        for (name, value) in &self.headers {
            head.push_str(&format!("{name}: {value}\r\n"));
        }
        head.push_str("\r\n");
        to.write_all(head.as_bytes())?;
        to.write_all(&self.body)
    }
}

/// The head of a stream of events, after which each is written as it comes.
pub fn stream(mut to: &TcpStream) -> io::Result<()> {
    to.write_all(b"HTTP/1.1 200 OK\r\nconnection: close\r\ncontent-type: text/event-stream\r\ncache-control: no-store\r\nx-content-type-options: nosniff\r\n\r\n")
}

fn reason(status: u16) -> &'static str {
    match status {
        200 => "OK",
        202 => "Accepted",
        204 => "No Content",
        400 => "Bad Request",
        401 => "Unauthorized",
        403 => "Forbidden",
        404 => "Not Found",
        405 => "Method Not Allowed",
        409 => "Conflict",
        _ => "Error",
    }
}
