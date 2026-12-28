//! The app's own server, apart from Mythwright: it serves the page, keeps what a person makes in files, and works without any
//! agent. Where one is asked for it runs a Mythwright of the app's own beside it, holds that one's key, and passes on only what
//! a chat needs. The page speaks to this server alone.
//!
//! Nothing here names the app but what it is started with, so that the next app can be given the same server.

pub mod agent;
pub mod brought;
pub mod client;
pub mod code;
pub mod door;
pub mod engine;
pub mod found;
pub mod graphics;
pub mod http;
pub mod kept;
pub mod packs;
pub mod page;
pub mod reach;
pub mod runners;
pub mod served;
pub mod sha;
pub mod windows;

/// Letters nobody can guess, from the system's own source.
pub fn secret() -> String {
    let mut bytes = [0u8; 24];
    getrandom::fill(&mut bytes).expect("the system gives random bytes");
    bytes.iter().map(|one| format!("{one:02x}")).collect()
}

/// Whether two secrets are the same, taking as long whether they differ early or late.
pub fn same(a: &str, b: &str) -> bool {
    a.len() == b.len() && a.bytes().zip(b.bytes()).fold(0, |differ, (a, b)| differ | (a ^ b)) == 0
}
