// What each lesson of the courses, and each that was turned into Python before it, ever shipped with, made once from the repository's
// history by `courses.mjs earlier <folder>` and written to turned/earlier.json in that folder, which is committed: a line for each
// lesson, by its id, as src/earlier.ts says it. The packer only reads that file, so neither the app nor a test needs git.
//
// It is not made again as lessons change (docs/decisions/0040): it is for the lessons people moved to parts of their own before what was
// taken of a lesson went there with it. One moved since is known by that.

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { digestOf } from '../src/earlier.ts';
import { titleOf } from '../src/names.ts';
import { ended } from '../src/tree.ts';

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
      const had = (all[one.id] ??= { titles: [], files: [], words: [], code: [], steps: {}, names: [] });
      put(had.titles, titleOf(one.title));
      put(had.files, one.file);
      put(had.words, digestOf(one.lesson));
      put(had.code, digestOf(one.start));
      for (const step of [...one.steps, ...one.examples]) {
        const list = (had.steps[step.id.slice(one.id.length + 2)] ??= []);
        put(had.names, step.file);
        // One that goes on from the step above was given with that one's answer before it, for an hour of 23 December: both shipped.
        for (const code of [step.start, step.own]) if (code !== undefined) put(list, digestOf(code));
      }
    }
  }
  return all;
}

const run = promisify(execFile);
const git = async (...args) => (await run('git', args, { maxBuffer: 256 << 20 })).stdout;

/** Every version there was of the courses' files in a folder, or of the files `of` says are to be read, `[name, text]`, the oldest first,
 *  each text of a file once. Run from the repository's top. A commit that joined two says no names, and may hold a text that neither had:
 *  all that were known by then are read in it. */
export async function versionsIn(folder, of = isCourse) {
  const said = (await git('log', '--full-history', '--format=commit %H', '--name-only', '--', folder)).split(/^commit /m).slice(1).reverse();
  const known = new Set();
  const wanted = said.flatMap((one) => {
    const [commit, ...names] = one.split('\n').filter(Boolean);
    const here = names.filter(of);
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

/** The modules the app's own lessons are in, from the repository's top, and where what those ever shipped with is written: a module too,
 *  so that whatever has the lessons has it with them. */
const OWN = ['src/labs.ts', 'src/course/gpu.ts'];
const OWN_EARLIER = 'src/course/ownearlier.ts';
/** The lessons in one version of such a module, as a course's are read, each once by its id. The module is loaded as it was, from a
 *  folder of its own, with what it takes from the others as those are now. */
async function ownIn(name, text) {
  const folder = mkdtempSync(join(tmpdir(), 'earlier-'));
  try {
    const at = join(folder, basename(name));
    writeFileSync(at, text.replace(/ from '(\.[^']+)'/g, (_, other) => ` from '${pathToFileURL(resolve(dirname(name), other)).href}'`));
    const { LABS = [], GPU_1 = [], GPU_2 = [] } = await import(pathToFileURL(at).href);
    const file = (lab) => ended(lab.kind, lab.file ?? lab.id);
    const read = (lab) => ({ id: lab.id, title: lab.title, file: file(lab), lesson: lab.lesson, start: lab.start, steps: (lab.steps ?? []).map((step) => ({ id: step.id, file: file(step), start: step.start })), examples: [] });
    return [...new Map([...LABS, ...GPU_1, ...GPU_2].map((lab) => [lab.id, read(lab)])).values()];
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
/** What the app's own lessons with the ids `now` ever shipped with: from the history of their modules, and the modules as they are. */
export async function ownEarlier(now, unread = () => {}) {
  const all = [];
  for (const name of OWN)
    for (const [, text] of [...(await versionsIn(name, () => true)), [name, readFileSync(name, 'utf8')]])
      all.push([name, await ownIn(name, text).catch((error) => (unread(`${name}: ${error.message}`), []))]);
  return earlierFrom(all, (lessons) => ({ part: { lessons } }), (one) => now.has(one.id));
}
/** Writes that module: a line for each lesson, in the order of their ids. */
export function writeOwnEarlier(all) {
  const head = [
    "// What each of the app's own lessons ever shipped with (src/earlier.ts), as its history has it. Written with the courses' own by",
    '// `node scripts/courses.mjs earlier courses` (scripts/earlier.mjs), and not by hand. It is not made again as a lesson changes',
    '// (docs/decisions/0040).',
    '',
    "import type { Earlier } from '../earlier.ts';",
    '',
    'export const OWN_EARLIER: Readonly<Record<string, Earlier>> = {',
  ];
  writeFileSync(OWN_EARLIER, [...head, ...Object.keys(all).sort().map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(all[id])},`), '};', ''].join('\n'));
  return OWN_EARLIER;
}

/** What is said in these folders of the lessons, and of those that were turned: in a folder's own turned/, or a folder called turned named
 *  by itself, as the stands are found. */
export const earlierIn = (folders) =>
  Object.assign({}, ...[...new Set(folders.map((one) => join(basename(one) === FOLDER ? one : join(one, FOLDER), FILE)))].filter((one) => existsSync(one)).map((one) => JSON.parse(readFileSync(one, 'utf8'))));
