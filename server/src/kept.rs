//! What a person makes in the app, kept as files in its folder: their code, their choices. One file a name, written beside and
//! moved into place, so that a stop half way leaves the one before.

use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::sync::mpsc::{Receiver, Sender, channel};

use serde_json::{Map, Value, json};

pub struct Kept {
    folder: PathBuf,
    /// Whoever is told of each change, and the turn to write one.
    hearers: Mutex<Vec<Sender<String>>>,
}

/// What was kept by the app's id before, `was.…`, given the names of the id it has now, `id.…`, each by a rename: a person's
/// code and choices come along whole. A name the new id has already is left as it is, and so is the old one beside it.
pub fn carry(folder: &Path, was: &str, id: &str) -> io::Result<usize> {
    let Ok(all) = fs::read_dir(folder) else { return Ok(0) };
    let mut carried = 0;
    for one in all {
        let name = one?.file_name().to_string_lossy().into_owned();
        let Some(rest) = name.strip_prefix(was).and_then(|rest| rest.strip_prefix('.')) else { continue };
        let to = format!("{id}.{rest}");
        if is_name(&name) && is_name(&to) && !folder.join(&to).exists() {
            fs::rename(folder.join(&name), folder.join(&to))?;
            carried += 1;
        }
    }
    Ok(carried)
}

/// A name is the app's, such as `moonforge.code.loop`: letters, digits, dots and dashes, and no way out of the folder.
pub fn is_name(name: &str) -> bool {
    (1..=100).contains(&name.len())
        && name.bytes().all(|one| one.is_ascii_alphanumeric() || b".-_".contains(&one))
        && !name.starts_with('.')
        && !name.contains("..")
}

/// The revision of a text, worked out from its bytes, as the page works it out (src/revision.ts): both are held to
/// server/tests/revisions.json. It is no secret, and proves nothing of who wrote the text.
pub fn revision(text: &[u8]) -> String {
    let (mut one, mut other) = (0x811c_9dc5_u32, 0x9e37_79b9_u32);
    for byte in text {
        one = (one ^ u32::from(*byte)).wrapping_mul(0x0100_0193);
        other = (other ^ u32::from(*byte)).rotate_left(5).wrapping_mul(0x85eb_ca6b);
    }
    format!("{one:08x}{other:08x}")
}

impl Kept {
    pub fn open(folder: PathBuf) -> io::Result<Self> {
        fs::create_dir_all(&folder)?;
        Ok(Self { folder, hearers: Mutex::default() })
    }

    pub fn all(&self) -> io::Result<Value> {
        let mut all = Map::new();
        for one in fs::read_dir(&self.folder)? {
            let name = one?.file_name().to_string_lossy().into_owned();
            if is_name(&name) {
                all.insert(name.clone(), Value::String(fs::read_to_string(self.folder.join(&name))?));
            }
        }
        Ok(Value::Object(all))
    }

    /// Every change from now on, a line each, in the order they were written.
    pub fn hear(&self) -> Receiver<String> {
        let (to, from) = channel();
        self.hearers.lock().expect("kept lock").push(to);
        from
    }

    /// `by` is the page that writes, which needs no telling. `from` is the revision of the text it was made from, or
    /// `none` where it was made from nothing: where what is there has another, nothing is written, and what is there is
    /// answered. Where no `from` is said, it is written over whatever is there. It is compared and written in one turn,
    /// so that nobody writes between the two.
    pub fn write(&self, name: &str, text: &str, by: &str, from: Option<&str>) -> io::Result<Option<String>> {
        if !is_name(name) {
            return Err(io::Error::new(
                io::ErrorKind::InvalidInput,
                format!("`{name}` is no name to keep something by"),
            ));
        }
        let mut hearers = self.hearers.lock().expect("kept lock");
        if let Some(from) = from {
            match fs::read(self.folder.join(name)) {
                Ok(there) if revision(&there) != from => {
                    return Ok(Some(String::from_utf8_lossy(&there).into_owned()));
                }
                Ok(_) => {}
                Err(error) if error.kind() == io::ErrorKind::NotFound => {}
                Err(error) => return Err(error),
            }
        }
        let beside = self.folder.join(format!(".{name}.new"));
        fs::write(&beside, text)?;
        fs::rename(beside, self.folder.join(name))?;
        let line = json!({ "key": name, "value": text, "by": by }).to_string();
        hearers.retain(|one| one.send(line.clone()).is_ok());
        Ok(None)
    }
}
