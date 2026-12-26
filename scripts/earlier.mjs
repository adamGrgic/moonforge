// What each lesson that is turned into Python ever shipped with before, made once from the repository's history by
// `courses.mjs earlier <folder>` and written to turned/earlier.json in that folder, which is committed: a line for each old lesson, by its
// id, as src/earlier.ts says it. The packer only reads that file, so neither the app nor a test needs git.
//
// It is made again only where a lesson in JavaScript changed since, or where another lesson than one in JavaScript is turned.

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { promisify } from 'node:util';
import { digestOf } from '../src/earlier.ts';
import { titleOf } from '../src/names.ts';

/** The folder the file is in, beside the courses, and its name. */
const FOLDER = 'turned';
const FILE = 'earlier.json';

const isCourse = (file) => file.endsWith('.md') && basename(file) !== 'README.md';

/** What the lessons of these versions shipped with, by each lesson's id. `versions` are the texts of the courses' files, `[name, text]`,
 *  the oldest first; `read` reads one (`partOf`); `of` says of a lesson whether it is one to keep. A version that cannot be read never
 *  shipped: its name is handed to `unread`. */
export function earlierFrom(versions, read, of = () => true, unread = () => {}) {
  const all = {};
  const put = (list, one) => void (list.includes(one) || list.push(one));
  for (const [name, text] of versions) {
    let lessons;
    try {
      lessons = read(text, name).part.lessons;
    } catch (error) {
      unread(name, error.message);
      continue;
    }
    for (const one of lessons.filter(of)) {
      const had = (all[one.id] ??= { titles: [], files: [], words: [], code: [], steps: {} });
      put(had.titles, titleOf(one.title));
      put(had.files, one.file);
      put(had.words, digestOf(one.lesson));
      put(had.code, digestOf(one.start));
      for (const step of [...one.steps, ...one.examples]) {
        const list = (had.steps[step.id.slice(one.id.length + 2)] ??= []);
        // One that goes on from the step above was given with that one's answer before it, for an hour of 23 December: both shipped.
        for (const code of [step.start, step.own]) if (code !== undefined) put(list, digestOf(code));
      }
    }
  }
  return all;
}

const run = promisify(execFile);
const git = async (...args) => (await run('git', args, { maxBuffer: 256 << 20 })).stdout;

/** Every version there was of the courses' files in a folder, `[name, text]`, the oldest first, each text of a file once. Run from the
 *  repository's top. A commit that joined two says no names, and may hold a text that neither had: all that were known by then are read
 *  in it. */
export async function versionsIn(folder) {
  const said = (await git('log', '--full-history', '--format=commit %H', '--name-only', '--', folder)).split(/^commit /m).slice(1).reverse();
  const known = new Set();
  const wanted = said.flatMap((one) => {
    const [commit, ...names] = one.split('\n').filter(Boolean);
    const here = names.filter(isCourse);
    for (const name of here) known.add(name);
    return (names.length ? here : [...known]).map((name) => [commit, name]);
  });
  const texts = new Array(wanted.length);
  let at = 0;
  const next = async () => {
    // One that is not there in that commit was taken out, or came by another branch.
    while (at < wanted.length) {
      const mine = at++;
      texts[mine] = await git('show', wanted[mine].join(':')).catch(() => null);
    }
  };
  await Promise.all(Array.from({ length: 8 }, next));
  const seen = new Set();
  return wanted.flatMap(([, name], k) => (texts[k] === null || seen.has(`${name}\n${texts[k]}`) ? [] : (seen.add(`${name}\n${texts[k]}`), [[name, texts[k]]])));
}

/** Writes the file: a line for each lesson, in the order of their ids. */
export function writeEarlier(folder, all) {
  const at = join(folder, FOLDER, FILE);
  mkdirSync(join(folder, FOLDER), { recursive: true });
  writeFileSync(at, `{\n${Object.keys(all).sort().map((id) => `${JSON.stringify(id)}: ${JSON.stringify(all[id])}`).join(',\n')}\n}\n`);
  return at;
}

/** What is said in these folders of the lessons that were turned: in a folder's own turned/, or a folder called turned named by itself,
 *  as the stands are found. */
export const earlierIn = (folders) =>
  Object.assign({}, ...[...new Set(folders.map((one) => join(basename(one) === FOLDER ? one : join(one, FOLDER), FILE)))].filter((one) => existsSync(one)).map((one) => JSON.parse(readFileSync(one, 'utf8'))));
