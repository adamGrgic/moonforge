// What runs a language in the page: the files each runner is started from, how they come into the build, and the list of those that did.
//
//   node scripts/runners.mjs carry RUNNERS KEPT APP [FROM]
//
// RUNNERS holds a folder for each runner, whose runner.toml says its name, version, language, endings, source, licence, and its files, each
// with its size and SHA-256; the licences' own texts are in its licences/. Where the page runs programs with it, `starts` names the module of
// ours beside it that begins it in a worker (src/runner/starting.js). A folder without a runner.toml is passed by. The files
// themselves are in no repository: whoever builds fetches them by their own word, and names a folder FROM that holds one for each runner,
// of the same name as in RUNNERS. Nothing is fetched here.
//
// Files are taken only where every one of a runner's is there, and is of the size and sum written down. They are then kept in KEPT, so that
// a later build needs no FROM, and are held to the same sums again each time they go into the app. APP gets runners/<folder>/, with
// the files, runner.toml, what `starts` names and the whole of licences/, and runners.json, the list of the runners that are there. The list is
// beside runners/ and not in it, for the server reads each .json there as what a program needs to be told.
//
// A runner that is not there, or is wrong, is said and left out, and the build goes on without it.
//
// One whose runner.toml says `turns` is Moonforge's own and has no such files, so it is in every build. `turns` names the module beside it, in
// TypeScript, that turns a program into JavaScript (src/runner/turned.ts). `stands` says what it stands in for, where it is not the real thing, as
// the line over the output goes on. The build makes plain JavaScript of that module and of those it takes in from its folder.

import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** What says what a runner is, in its folder. */
export const ABOUT = 'runner.toml';
/** Where the texts of its licences are, in its folder. */
export const LICENCES = 'licences';
/** The list of the runners that are there, in the app's folder. */
export const LIST = 'runners.json';

const TEXT = String.raw`"(?:[^"\\]|\\.)*"`;
const LINE = new RegExp(String.raw`^([\w-]+)\s*=\s*(${TEXT}|\d+|\[\s*(?:${TEXT}(?:\s*,\s*${TEXT})*)?\s*\])\s*(?:#.*)?$`);
const TABLE = /^\[\[([\w-]+)\]\]\s*(?:#.*)?$/;

/** What a runner.toml says. It reads the part of TOML these files use, and refuses the rest by its line: a text in double quotes, a whole
 *  number, a list of texts on one line, and tables in a list (`[[files]]`). */
export function tomlIn(text) {
  const all = {};
  let into = all;
  text.split(/\r?\n/).forEach((written, at) => {
    const line = written.trim();
    if (!line || line.startsWith('#')) return;
    const refused = (why) => new Error(`line ${at + 1} ${why}`);
    const table = TABLE.exec(line)?.[1];
    if (table) {
      if (Object.hasOwn(all, table) && !(Array.isArray(all[table]) && typeof all[table][0] === 'object')) throw refused(`says ${table} a second time`);
      (all[table] ??= []).push((into = {}));
      return;
    }
    const [, key, value] = LINE.exec(line) ?? [];
    if (!key) throw refused('is not read here: it takes a text in double quotes, a whole number, a list of texts on one line, or [[a table]]');
    if (Object.hasOwn(into, key)) throw refused(`says ${key} a second time`);
    try {
      into[key] = JSON.parse(value);
    } catch {
      throw refused(`has a ${key} that cannot be read`);
    }
  });
  return all;
}

/** Whether a folder holds a text: a file that is not empty, at any depth. */
const holdsText = (folder) => existsSync(folder) && readdirSync(folder, { recursive: true }).some((one) => ((at) => at.isFile() && at.size > 0)(statSync(join(folder, one))));

/** A module of a runner of our own as plain JavaScript, with those it takes in from beside it, each by the name it then has. */
function plainFrom(folder, first) {
  const made = {};
  const { emitWarning } = process;
  // Node says once that this of its own may change yet, which is nothing to whoever builds.
  process.emitWarning = () => {};
  try {
    for (const waiting = [first]; waiting.length; ) {
      const name = waiting.pop();
      const plain = name.replace(/\.ts$/, '.js');
      if (Object.hasOwn(made, plain)) continue;
      made[plain] = stripTypeScriptTypes(readFileSync(join(folder, name), 'utf8')).replace(/^(import .*from '\.\/)(\w+)\.ts';/gm, (_, before, beside) => (waiting.push(`${beside}.ts`), `${before}${beside}.js';`));
    }
  } finally {
    process.emitWarning = emitWarning;
  }
  return made;
}
/** A runner of our own that turns programs into JavaScript, by what its runner.toml says. */
function turning(folder, id, { language, endings, turns, stands }, wrong) {
  if (typeof language !== 'string' || !language.trim()) throw wrong('it says no language');
  if (!Array.isArray(endings) || !endings.length || endings.some((one) => !/^[a-z0-9]+$/.test(one))) throw wrong('its endings are a list such as ["txt"], in small letters and digits, with no dot');
  if (typeof turns !== 'string' || !/^\w+\.ts$/.test(turns)) throw wrong(`${JSON.stringify(turns)} is no name for the module that turns its programs`);
  if (!existsSync(join(folder, turns))) throw wrong(`${turns} turns its programs, and is not there`);
  if (stands !== undefined && (typeof stands !== 'string' || !stands.trim())) throw wrong('what it stands in for is said in words');
  return { id, language, endings, turns, stands, files: [], at: folder };
}

/** A runner, as its folder says it: `id` is the folder's name, and `at` where it is. What is wrong with it is said in one sentence, thrown. */
export function runnerIn(folder) {
  const id = basename(resolve(folder));
  const wrong = (why) => new Error(`${id}/${ABOUT} is wrong: ${why}.`);
  let said;
  try {
    said = tomlIn(readFileSync(join(folder, ABOUT), 'utf8'));
  } catch (error) {
    throw wrong(error.message);
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw wrong('its folder is named in small letters, digits and -');
  if (said.turns !== undefined) return turning(folder, id, said, wrong);
  for (const field of ['name', 'version', 'language', 'source', 'licence']) if (typeof said[field] !== 'string' || !said[field].trim()) throw wrong(`it says no ${field}`);
  const { name, version, language, endings, source, licence, files, starts } = said;
  if (!Array.isArray(endings) || !endings.length || endings.some((one) => !/^[a-z0-9]+$/.test(one))) throw wrong('its endings are a list such as ["txt"], in small letters and digits, with no dot');
  if (!Array.isArray(files) || !files.length) throw wrong('it names no files');
  const names = new Set();
  if (starts !== undefined) {
    if (typeof starts !== 'string' || !/^\w[\w.-]*$/.test(starts) || [ABOUT, LICENCES].includes(starts)) throw wrong(`${JSON.stringify(starts)} is no name for what starts it`);
    if (!existsSync(join(folder, starts))) throw wrong(`${starts} starts it, and is not there`);
    // It goes beside the files, so none of them has its name.
    names.add(starts);
  }
  for (const file of files) {
    // A name goes into a path, so it is a plain one, and none of those that go beside the files.
    if (typeof file.name !== 'string' || !/^\w[\w.-]*$/.test(file.name) || [ABOUT, LICENCES].includes(file.name)) throw wrong(`${JSON.stringify(file.name ?? '')} is no name for a file of it`);
    if (names.has(file.name)) throw wrong(`it names ${file.name} twice`);
    names.add(file.name);
    if (!Number.isInteger(file.size) || file.size < 1) throw wrong(`it says no size of ${file.name}`);
    if (!/^[0-9a-f]{64}$/.test(file.sha256 ?? '')) throw wrong(`it says no SHA-256 of ${file.name}, in 64 small letters and digits`);
  }
  // Files are never given out without the texts of their licences, so a runner without them is none.
  if (!holdsText(join(folder, LICENCES))) throw new Error(`${id} has no text of a licence in ${id}/${LICENCES}/, and its files go nowhere without: put the texts there.`);
  for (const [text] of licence.matchAll(/licences\/[\w./-]*\w/g)) if (!existsSync(join(folder, text))) throw new Error(`${id}/${ABOUT} names ${text}, which is not there, and its files go nowhere without: put the text there.`);
  return { id, name, version, language, endings, source, licence, files, starts, at: folder };
}

/** Every runner in a folder of them, in the order of their names, and a sentence for each that is wrong. An ending is one runner's: those
 *  that claim the same one are all left out, for nothing here can say which was meant. */
export function runnersIn(folder) {
  const [read, wrong] = [[], []];
  for (const one of existsSync(folder) ? readdirSync(folder).sort() : []) {
    if (!existsSync(join(folder, one, ABOUT))) continue;
    try {
      read.push(runnerIn(join(folder, one)));
    } catch (error) {
      wrong.push(error.message);
    }
  }
  const claimed = new Map();
  for (const one of read) for (const ending of new Set(one.endings)) claimed.set(ending, [...(claimed.get(ending) ?? []), one]);
  const clash = new Set();
  for (const [ending, by] of claimed) {
    if (by.length < 2) continue;
    by.forEach((one) => clash.add(one));
    wrong.push(`${by.map(({ id }) => `${id}/${ABOUT}`).join(' and ')} claim the same ending, ${ending}, so none of them is in this build: leave it to one.`);
  }
  return { runners: read.filter((one) => !clash.has(one)), wrong };
}

/** A runner's files in a folder, held to their sizes and sums: the bytes of each that is right, by its name, and for each that is not, what was
 *  expected and what came. The bytes given are the ones that were summed, so what is used is what was checked. */
export function held(runner, folder) {
  const files = {};
  const wrong = [];
  for (const { name, size, sha256 } of runner.files) {
    const at = join(folder, name);
    try {
      const came = statSync(at).size;
      if (came !== size) {
        wrong.push(`${name} is ${came} bytes, and ${size} were expected`);
        continue;
      }
      const bytes = new Uint8Array(readFileSync(at));
      const sum = createHash('sha256').update(bytes).digest('hex');
      if (sum === sha256) files[name] = bytes;
      else wrong.push(`${name} has the SHA-256 ${sum}, and ${sha256} was expected`);
    } catch (error) {
      wrong.push(error.code === 'ENOENT' || error.code === 'ENOTDIR' ? `${name} is missing, and ${size} bytes with the SHA-256 ${sha256} were expected` : `${name} cannot be read (${error.code ?? error.message})`);
    }
  }
  return { files, wrong };
}

/** Makes a folder beside its place with `fill`, and puts it there with one rename, so that it is never there in part. */
function whole(into, fill) {
  const [next, old] = [`${into}.next`, `${into}.old`];
  rmSync(next, { recursive: true, force: true });
  mkdirSync(next, { recursive: true });
  fill(next);
  rmSync(old, { recursive: true, force: true });
  if (existsSync(into)) renameSync(into, old);
  renameSync(next, into);
  rmSync(old, { recursive: true, force: true });
}

const write = (files, into) => Object.entries(files).forEach(([name, bytes]) => writeFileSync(join(into, name), bytes));

/**
 * Takes a runner's files from its folder in `from`, where one is named, into its folder in `kept`, all of them or none. The files to use, which
 * are null where there are none that are right, and the sentence to say, which is empty where there is nothing to say.
 */
export function carry(runner, kept, from = '') {
  const into = join(kept, runner.id);
  const had = existsSync(into) ? held(runner, into) : null;
  const right = had && !had.wrong.length ? had.files : null;
  const called = `${runner.name} ${runner.version}`;
  const without = `${runner.language} is not in this build`;
  const other = had && !right ? `What is kept in ${into} is not ${called} as ${runner.id}/${ABOUT} has it (${had.wrong.join('; ')}): it stays, and is not used` : '';
  if (from) {
    const place = join(from, runner.id);
    const then = right ? 'The files kept before are used.' : `${other ? `${other}. ` : ''}So ${without}.`;
    if (!existsSync(place)) return { files: right, says: `there is no folder ${place} to take ${called} from. ${then}` };
    const came = held(runner, place);
    if (came.wrong.length) return { files: right, says: `${called} is not taken from ${place}, no file of it: ${came.wrong.join('; ')}. ${then}` };
    if (right) return { files: right, says: '' };
    whole(into, (next) => write(came.files, next));
    return { files: came.files, says: `it carries ${called}, which runs ${runner.language} in the page: ${runner.files.length} files, each of the size and sum written down.` };
  }
  if (right) return { files: right, says: '' };
  const how = `MOONFORGE_RUNNERS_FROM names a folder with ${runner.id}/ in it, which holds ${runner.files.map(({ name }) => name).join(', ')}`;
  return { files: null, says: `${without}: ${how}.${other ? ` ${other}.` : ''}` };
}

/** What the list says of a runner. `folder` is from where the list is. */
export const listed = ({ id, name, version, language, endings, files, licence, source, starts }) => ({
  name,
  version,
  language,
  endings,
  folder: `runners/${id}`,
  ...(starts ? { starts } : {}),
  files: files.map((one) => ({ name: one.name, size: one.size })),
  licence,
  source,
});

/** Brings every runner that is there into the app's folder, and writes the list of them, as the module's head says. What the list holds, and
 *  the sentences to say. */
export function bring(folder, kept, app, from = '') {
  const { runners, wrong } = runnersIn(folder);
  const says = [...wrong];
  const there = [];
  const within = join(app, 'runners');
  mkdirSync(within, { recursive: true });
  // The list goes first and comes last, so that it never names what is not there; and no runner of an earlier build is left.
  rmSync(join(app, LIST), { force: true });
  for (const one of readdirSync(within, { withFileTypes: true })) if (one.isDirectory()) rmSync(join(within, one.name), { recursive: true, force: true });
  for (const runner of runners) {
    try {
      if (runner.turns) {
        const { id, language, endings, turns, stands } = runner;
        const made = plainFrom(runner.at, turns);
        whole(join(within, id), (next) => write(made, next));
        there.push({ language, endings, folder: `runners/${id}`, turns: turns.replace(/\.ts$/, '.js'), ...(stands ? { stands } : {}) });
        continue;
      }
      const { files, says: said } = carry(runner, kept, from);
      if (said) says.push(said);
      if (!files) continue;
      whole(join(within, runner.id), (next) => {
        cpSync(join(runner.at, LICENCES), join(next, LICENCES), { recursive: true });
        for (const one of [ABOUT, runner.starts]) if (one) cpSync(join(runner.at, one), join(next, one));
        write(files, next);
      });
      there.push(listed(runner));
    } catch (error) {
      says.push(`${runner.language} is not in this build: ${error.message}.`);
    }
  }
  writeFileSync(join(app, `${LIST}.next`), `${JSON.stringify({ runners: there }, null, 2)}\n`);
  renameSync(join(app, `${LIST}.next`), join(app, LIST));
  return { runners: there, says };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [what, folder, kept, app, from] = process.argv.slice(2);
  if (what !== 'carry' || !app) {
    console.error(`runners.mjs carry RUNNERS KEPT APP [FROM]: what runs a language in the page, from FROM into KEPT and into APP, held to each ${ABOUT} in RUNNERS.`);
    process.exit(2);
  }
  for (const one of bring(folder, kept, app, from).says) console.error(`moonforge: ${one}`);
}
