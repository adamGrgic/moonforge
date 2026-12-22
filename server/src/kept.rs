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

    /// `by` is the page that writes, which needs no telling.
    pub fn write(&self, name: &str, text: &str, by: &str) -> io::Result<()> {
        if !is_name(name) {
            return Err(io::Error::new(
                io::ErrorKind::InvalidInput,
                format!("`{name}` is no name to keep something by"),
            ));
        }
        let mut hearers = self.hearers.lock().expect("kept lock");
        let beside = self.folder.join(format!(".{name}.new"));
        fs::write(&beside, text)?;
        fs::rename(beside, self.folder.join(name))?;
        let line = json!({ "key": name, "value": text, "by": by }).to_string();
        hearers.retain(|one| one.send(line.clone()).is_ok());
        Ok(())
    }
}
