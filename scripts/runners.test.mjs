// What runs a language in the page, as the build brings it (scripts/runners.mjs): small runners made up here, in a folder of each test's own.
// No file of a real one is in the repository, which a test here holds.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { bring, held, runnerIn, runnersIn, tomlIn } from './runners.mjs';

const ROOT = join(import.meta.dirname, '..');
const FILES = { 'core.mjs': 'the core', 'core.wasm': 'its machine' };
const sum = (text) => createHash('sha256').update(text).digest('hex');
const read = (...at) => readFileSync(join(...at), 'utf8');
/** Everything in a folder, by its path in it, folders left out. */
const inside = (folder) => (existsSync(folder) ? readdirSync(folder, { recursive: true, withFileTypes: true }).filter((one) => one.isFile()).map((one) => join(one.parentPath, one.name).slice(folder.length + 1)).sort() : []);

/** Folders for one test, taken away after it: RUNNERS, KEPT, APP and FROM, as the script has them. */
function place(t) {
  const at = mkdtempSync(join(tmpdir(), 'runners-'));
  t.after(() => rmSync(at, { recursive: true, force: true }));
  const [runners, kept, app, from] = ['runners', 'kept', 'app', 'from'].map((one) => join(at, one));
  return { at, runners, kept, app, from, build: (named = '') => bring(runners, kept, app, named), list: () => JSON.parse(read(app, 'runners.json')) };
}
/** A runner's folder: its runner.toml, which names `files` by their sizes and sums, and its licences. */
function runner(runners, id, { files = FILES, version = '1.0', endings = ['one'], licences = { 'one.txt': 'You may.', 'deep/two.txt': 'You may too.' } } = {}) {
  const at = join(runners, id);
  mkdirSync(at, { recursive: true });
  const named = Object.entries(files).map(([name, text]) => `\n[[files]]\nname = "${name}"\nsize = ${text.length}\nsha256 = "${sum(text)}"\n`);
  writeFileSync(join(at, 'runner.toml'), `# A runner made up.\nname = "Runs ${id}"\nversion = "${version}"\nlanguage = "The ${id} language"\nendings = ${JSON.stringify(endings)}\nsource = "https://example.com/${id}"\nlicence = "Ours."\n${named.join('')}`);
  put(join(at, 'licences'), licences);
  return at;
}
/** Files put into a folder, by their paths in it. */
function put(folder, files = FILES) {
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(folder, name, '..'), { recursive: true });
    writeFileSync(join(folder, name), text);
  }
}
const WHOLE = ['core.mjs', 'core.wasm', 'licences/deep/two.txt', 'licences/one.txt', 'runner.toml'];

test('a runner whose files are all right is kept, and goes into the app whole, with its runner.toml and the whole of its licences', (t) => {
  const { runners, kept, app, from, build } = place(t);
  const at = runner(runners, 'one');
  put(join(from, 'one'), { ...FILES, 'more.txt': 'nobody named this' });
  const { says } = build(from);
  assert.deepEqual(says, ['it carries Runs one 1.0, which runs The one language in the page: 2 files, each of the size and sum written down.']);
  assert.deepEqual(inside(kept), ['one/core.mjs', 'one/core.wasm']);
  assert.deepEqual(inside(join(app, 'runners/one')), WHOLE);
  assert.equal(read(app, 'runners/one/core.wasm'), FILES['core.wasm']);
  for (const one of WHOLE.slice(2)) assert.equal(read(app, 'runners/one', one), read(at, one));
});

test('the list says of each runner that is there its name, version, language, endings, folder, files with their sizes, licence and source', (t) => {
  const { runners, app, from, build, list } = place(t);
  runner(runners, 'one', { endings: ['one', 'uno'] });
  runner(runners, 'two', { endings: ['two'] });
  put(join(from, 'one'));
  build(from);
  assert.deepEqual(list(), {
    runners: [{
      name: 'Runs one', version: '1.0', language: 'The one language', endings: ['one', 'uno'], folder: 'runners/one',
      files: [{ name: 'core.mjs', size: 8 }, { name: 'core.wasm', size: 11 }], licence: 'Ours.', source: 'https://example.com/one',
    }],
  });
  // The server reads each .json in runners/ as what a program needs to be told, so the list is beside it.
  assert.deepEqual(inside(app).filter((one) => one.endsWith('.json')), ['runners.json']);
});

test('what starts a runner goes into the app beside its files, and the list names it; one that is not there, or has the name of a file, is refused', (t) => {
  const { runners, app, from, build, list } = place(t);
  const at = runner(runners, 'one');
  put(join(from, 'one'));
  const own = read(at, 'runner.toml');
  const starts = (name) => writeFileSync(join(at, 'runner.toml'), own.replace('source =', `starts = ${JSON.stringify(name)}\nsource =`));
  put(at, { 'begins.mjs': 'ours', 'core.mjs': 'ours' });
  starts('begins.mjs');
  build(from);
  assert.equal(list().runners[0].starts, 'begins.mjs');
  assert.deepEqual(inside(join(app, 'runners/one')), ['begins.mjs', ...WHOLE].sort());
  assert.equal(read(app, 'runners/one/begins.mjs'), 'ours');
  for (const [name, why] of [['gone.mjs', 'gone.mjs starts it, and is not there'], ['../begins.mjs', '"../begins.mjs" is no name for what starts it'], ['core.mjs', 'it names core.mjs twice']]) {
    starts(name);
    assert.deepEqual([build(from).says, list()], [[`one/runner.toml is wrong: ${why}.`], { runners: [] }]);
  }
});

test('a file with one byte other, of another size or missing is said by its name, with what was expected and what came, and nothing is taken', (t) => {
  const { at, runners, kept, app, build, list } = place(t);
  runner(runners, 'one');
  const wasm = sum(FILES['core.wasm']);
  const wrong = {
    other: [{ ...FILES, 'core.wasm': 'its machinE' }, `core.wasm has the SHA-256 ${sum('its machinE')}, and ${wasm} was expected`],
    longer: [{ ...FILES, 'core.wasm': 'its machines' }, 'core.wasm is 12 bytes, and 11 were expected'],
    missing: [{ 'core.mjs': FILES['core.mjs'] }, `core.wasm is missing, and 11 bytes with the SHA-256 ${wasm} were expected`],
  };
  for (const [name, [files, why]] of Object.entries(wrong)) {
    const from = join(at, name);
    put(join(from, 'one'), files);
    assert.deepEqual(build(from).says, [`Runs one 1.0 is not taken from ${join(from, 'one')}, no file of it: ${why}. So The one language is not in this build.`]);
    assert.deepEqual([inside(kept), inside(join(app, 'runners')), list()], [[], [], { runners: [] }], name);
  }
});

test('a later build needs no folder named, and has nothing to say', (t) => {
  const { runners, app, from, build, list } = place(t);
  runner(runners, 'one');
  put(join(from, 'one'));
  build(from);
  rmSync(from, { recursive: true });
  rmSync(app, { recursive: true });
  assert.deepEqual(build().says, []);
  assert.deepEqual(inside(join(app, 'runners/one')), WHOLE);
  assert.equal(list().runners.length, 1);
});

test('where the folder named is wrong, what was kept before stays and goes into the build, and the wrong file is said', (t) => {
  const { at, runners, kept, app, from, build } = place(t);
  runner(runners, 'one');
  put(join(from, 'one'));
  build(from);
  put(join(at, 'newer/one'), { ...FILES, 'core.mjs': 'the corE' });
  const { says } = build(join(at, 'newer'));
  assert.equal(says.length, 1);
  assert.match(says[0], /: core\.mjs has the SHA-256 .+ was expected\. The files kept before are used\.$/);
  assert.equal(read(kept, 'one/core.mjs'), 'the core');
  assert.deepEqual(inside(join(app, 'runners/one')), WHOLE);
  const none = build(join(at, 'nowhere'));
  assert.match(none.says[0], /^there is no folder .+nowhere\/one to take Runs one 1\.0 from\. The files kept before are used\.$/);
  assert.equal(none.runners.length, 1);
});

test('files kept of another version stay and are not used, until the ones runner.toml names now take their place', (t) => {
  const { at, runners, kept, app, from, build, list } = place(t);
  runner(runners, 'one');
  put(join(from, 'one'));
  build(from);
  const newer = { ...FILES, 'core.mjs': 'the newer core' };
  runner(runners, 'one', { version: '2.0', files: newer });
  for (const named of ['', from]) {
    const { says } = build(named);
    assert.equal(says.length, 1);
    assert.match(says[0], /The one language is not in this build/);
    assert.match(says[0], /is not Runs one 2\.0 as one\/runner\.toml has it \(core\.mjs is 8 bytes, and 14 were expected\): it stays, and is not used/);
    assert.equal(read(kept, 'one/core.mjs'), 'the core');
    assert.deepEqual([inside(join(app, 'runners')), list()], [[], { runners: [] }], 'nothing of the build before is left in the app');
  }
  put(join(at, 'newer/one'), newer);
  assert.equal(build(join(at, 'newer')).runners[0].version, '2.0');
  assert.equal(read(kept, 'one/core.mjs'), 'the newer core');
  assert.deepEqual(readdirSync(kept), ['one'], 'nothing half made is left beside it');
});

test('a file kept that has changed since goes into no app', (t) => {
  const { runners, kept, app, from, build } = place(t);
  runner(runners, 'one');
  put(join(from, 'one'));
  build(from);
  writeFileSync(join(kept, 'one/core.mjs'), 'the corE');
  assert.deepEqual(build().runners, []);
  assert.deepEqual(inside(join(app, 'runners')), []);
});

test('files never go anywhere without the texts of their licences: a runner that has none is refused, and one that names a text that is not there', (t) => {
  const { runners, kept, app, from, build, list } = place(t);
  put(join(from, 'one'));
  const refused = (why) => {
    const { says } = build(from);
    assert.equal(says.length, 1);
    assert.match(says[0], why);
    assert.deepEqual([inside(kept), inside(join(app, 'runners')), list()], [[], [], { runners: [] }]);
  };
  const at = runner(runners, 'one', { licences: {} });
  refused(/^one has no text of a licence in one\/licences\/, and its files go nowhere without/);
  put(join(at, 'licences'), { 'one.txt': '' });
  refused(/^one has no text of a licence/);
  put(join(at, 'licences'), { 'other.txt': 'You may.' });
  writeFileSync(join(at, 'runner.toml'), read(at, 'runner.toml').replace('"Ours."', '"In licences/mine.txt."'));
  refused(/^one\/runner\.toml names licences\/mine\.txt, which is not there/);
  put(join(at, 'licences'), { 'mine.txt': 'You may.' });
  assert.equal(build(from).runners.length, 1);
});

test('with no files at all the build goes on, one line says which language is not in it and how it comes in, and the list is empty', (t) => {
  const { runners, kept, app, build, list } = place(t);
  runner(runners, 'one');
  assert.deepEqual(build().says, ['The one language is not in this build: MOONFORGE_RUNNERS_FROM names a folder with one/ in it, which holds core.mjs, core.wasm.']);
  assert.deepEqual([inside(kept), inside(app), list()], [[], ['runners.json'], { runners: [] }]);
});

test('two runners that claim one ending are said as wrong and both left out, and the others are there', (t) => {
  const { runners, app, from, build, list } = place(t);
  for (const [id, endings] of [['one', ['same', 'one']], ['two', ['same']], ['three', ['three']]]) {
    runner(runners, id, { endings });
    put(join(from, id));
  }
  assert.ok(build(from).says.includes('one/runner.toml and two/runner.toml claim the same ending, same, so none of them is in this build: leave it to one.'));
  assert.deepEqual(list().runners.map((one) => one.name), ['Runs three']);
  assert.deepEqual(readdirSync(join(app, 'runners')), ['three']);
});

test('a folder without a runner.toml is passed by, and one whose runner.toml is wrong is said and takes none of the others with it', (t) => {
  const { runners, from, build } = place(t);
  put(join(runners, 'begun'), { 'begun.mjs': '' });
  put(runners, { 'program.json': '{}' });
  runner(runners, 'one');
  put(join(from, 'one'));
  const at = runner(runners, 'two', { endings: ['two'] });
  const right = read(at, 'runner.toml');
  for (const [from_, to, why] of [
    ['name = "core.mjs"', 'name = "../core.mjs"', '"../core.mjs" is no name for a file of it'],
    ['name = "core.mjs"', 'name = "runner.toml"', '"runner.toml" is no name for a file of it'],
    ['name = "core.mjs"', 'name = "core.wasm"', 'it names core.wasm twice'],
    ['size = 8', '', 'it says no size of core.mjs'],
    [sum(FILES['core.mjs']), 'abc', 'it says no SHA-256 of core.mjs, in 64 small letters and digits'],
    ['["two"]', '[".two"]', 'its endings are a list such as ["txt"], in small letters and digits, with no dot'],
    ['version = "1.0"', '', 'it says no version'],
    ['version = "1.0"', 'version = 1.0', 'line 3 is not read here: it takes a text in double quotes, a whole number, a list of texts on one line, or [[a table]]'],
    [/\n\[\[files\]\][\s\S]*/, '', 'it names no files'],
  ]) {
    writeFileSync(join(at, 'runner.toml'), right.replace(from_, to));
    const { runners: there, says } = build(from);
    assert.ok(says.includes(`two/runner.toml is wrong: ${why}.`), says.join('\n'));
    assert.deepEqual(there.map((one) => one.name), ['Runs one']);
  }
});

test('a runner.toml is read with its comments, texts, numbers, lists and tables, and what it says twice is refused by its line', () => {
  assert.deepEqual(tomlIn('# a = "no"\na = "one # \\"two\\"" # said\n\nb = [ "x", "y" ]\n[[c]] # first\nd = 12\n[[c]]\nd = 13\n'), { a: 'one # "two"', b: ['x', 'y'], c: [{ d: 12 }, { d: 13 }] });
  assert.throws(() => tomlIn('a = "one"\na = "two"'), /^Error: line 2 says a a second time$/);
  assert.throws(() => tomlIn('a = "one"\n[[a]]'), /^Error: line 2 says a a second time$/);
});

test('the build brings them in its Runners block, after what programs need to be told, and goes on where they are wrong', (t) => {
  const { at, runners, from } = place(t);
  // The block alone, run as `build` runs it, in a checkout with this script and the made-up runner.
  const block = /\n( {2}# Runners: [\s\S]*?)\n {2}# rocketfactory's engine/.exec(read(ROOT, 'moonforge'))[1];
  mkdirSync(join(at, 'scripts'));
  cpSync(join(ROOT, 'scripts/runners.mjs'), join(at, 'scripts/runners.mjs'));
  runner(runners, 'one');
  put(runners, { 'program.json': '{"title":"A program"}' });
  put(join(from, 'one'));
  put(join(at, 'wrong/one'), { ...FILES, 'core.mjs': 'another' });
  const built = (named) => {
    const env = { PATH: process.env.PATH, ...(named ? { MOONFORGE_RUNNERS_FROM: named } : {}) };
    const ran = spawnSync('sh', ['-c', `set -eu\nhere=$1 data=$1/data\n${block}\necho went on`, 'sh', at], { env, encoding: 'utf8' });
    assert.deepEqual([ran.status, ran.stdout], [0, 'went on\n'], ran.stderr);
    return { errors: ran.stderr, app: inside(join(at, 'data/app')) };
  };
  const without = ['runners.json', 'runners/program.json'];
  const none = built();
  assert.match(none.errors, /^moonforge: The one language is not in this build: .+\n$/);
  assert.deepEqual(none.app, without);
  const wrong = built(join(at, 'wrong'));
  assert.match(wrong.errors, /^moonforge: Runs one 1\.0 is not taken from .+: core\.mjs is 7 bytes, and 8 were expected\. .+\n$/);
  assert.deepEqual(wrong.app, without);
  const right = built(from);
  assert.deepEqual(right.app, [...without, ...WHOLE.map((one) => `runners/one/${one}`)].sort());
  assert.deepEqual(inside(join(at, 'dist/runners')), ['one/core.mjs', 'one/core.wasm']);
  assert.deepEqual(built(), { errors: '', app: right.app });
});

test('every runner here is whole: its runner.toml is right, the texts of its licences are there, and no two claim one ending', () => {
  const { runners, wrong } = runnersIn(join(ROOT, 'runners'));
  assert.deepEqual(wrong, []);
  assert.ok(runners.length);
});

test('no file that a runner.toml names is known to git, nor would be with the next commit', (t) => {
  const listed = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
  if (listed.status !== 0) return t.skip('git does not list the files here');
  const known = listed.stdout.split('\0').filter(Boolean);
  assert.ok(known.includes('moonforge'));
  const named = new Set(runnersIn(join(ROOT, 'runners')).runners.flatMap((one) => one.files.map(({ name }) => name)));
  assert.deepEqual(known.filter((one) => named.has(basename(one))), []);
});

test('a runner of our own that turns programs into JavaScript is in every build, as plain JavaScript with all it takes in, and nothing of it is fetched', async (t) => {
  const { runners, kept, app, build, list } = place(t);
  const at = join(runners, 'ours');
  const about = 'language = "Ours"\nendings = ["our"]\nturns = "turns.ts"\nstands = "which stands in for a thing"\n';
  put(at, {
    'runner.toml': about,
    'turns.ts': "import { twice, type Much } from './more.ts';\nimport type { Never } from './types.ts';\nexport const translated = (code: string): Much => ({ code: twice(code), notes: [] as string[] });\n",
    'more.ts': 'export interface Much { code: string; notes: string[] }\nexport const twice = (one: string): string => one + one;\n',
    'types.ts': 'export type Never = never;\n',
    'node.mjs': 'not for the page',
  });
  assert.deepEqual(build().says, []);
  assert.deepEqual(list(), { runners: [{ language: 'Ours', endings: ['our'], folder: 'runners/ours', turns: 'turns.js', stands: 'which stands in for a thing' }] });
  assert.deepEqual([inside(join(app, 'runners/ours')), inside(kept)], [['more.js', 'turns.js'], []]);
  const { translated } = await import(pathToFileURL(join(app, 'runners/ours/turns.js')).href);
  assert.deepEqual(translated('ab'), { code: 'abab', notes: [] });
  for (const [from_, to, why] of [
    ['turns = "turns.ts"', 'turns = "../turns.ts"', '"../turns.ts" is no name for the module that turns its programs'],
    ['turns = "turns.ts"', 'turns = "gone.ts"', 'gone.ts turns its programs, and is not there'],
    ['language = "Ours"', '', 'it says no language'],
    ['["our"]', '[".our"]', 'its endings are a list such as ["txt"], in small letters and digits, with no dot'],
  ]) {
    writeFileSync(join(at, 'runner.toml'), about.replace(from_, to));
    assert.deepEqual([build().says, list()], [[`ours/runner.toml is wrong: ${why}.`], { runners: [] }]);
  }
});

test('the bytes that are used are the very ones that were summed', (t) => {
  const { runners, from } = place(t);
  const one = runnerIn(runner(runners, 'one'));
  put(join(from, 'one'));
  const { files, wrong } = held(one, join(from, 'one'));
  assert.deepEqual(wrong, []);
  writeFileSync(join(from, 'one/core.mjs'), 'the corE');
  assert.equal(Buffer.from(files['core.mjs']).toString(), 'the core');
});
