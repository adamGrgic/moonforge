// node scripts/check.mjs [--fast] [--only <step>]   says whether all is well, a line for each step, and ends in a plain yes or no.
//
// The steps, in turn:
//   tests      the page's tests and the courses': node --test "src/**/*.test.ts" "scripts/*.test.mjs", with moonglass beside this folder
//   server     the server's tests: cargo test --offline --manifest-path server/Cargo.toml
//   courses    every lesson, and a warning for a name that strays: node scripts/courses.mjs check courses/*
//   types      no error of types in this repository's own files, by tsconfig.types.json, which takes moonglass's own settings: the compiler is tsc
//              in moonglass's node_modules, or in the node_modules folder MOONGLASS_NODE_MODULES names
//   private    nothing private in a file git keeps: no home folder's path, no email but a no-reply address, nothing shaped like a key
//   tools      no company or tool named in the app's own code (src/, server/src/, desktop/), by the list NAMED below
//   decisions  every decision has the template's parts and a status, and its row in the index says the same
//
// --fast leaves out the courses and the server's tests, which build the server first, so that it ends in under a minute.
// --only <step> runs that step alone, and says all it found: among the others, a step says the first 20 and how many more.
// The tests of the app, and the tests of its own in the server and the desktop, are left out of tools: they name them to hold them out.
// Each exception stands in LET_BE below, with its reason.
//
// A step that cannot run, for want of moonglass, its compiler, the server, or cargo and a toolchain for it, is said as not run, and never as
// passed.
// It exits with 0 where every step it ran passed, with 1 where one failed, and with 2 where none failed but one could not run.
// It uses no outside package.

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('..', import.meta.url));

/** The app's own code, where no company or tool is named (AGENTS.md, decision 0001). */
export const APP_CODE = ['src/', 'server/src/', 'desktop/'];

/** A test that is a file of its own: the app's tests name the companies and tools to hold them out, and are let be. */
const TEST_FILE = /(\.test\.(ts|mjs|js)$|_tests?\.rs$|(^|\/)tests\.rs$|(^|\/)tests\/)/;

/** The companies and tools the app's own code does not name. Each is matched as a whole word, in any case. What the app is built on,
 *  moonglass, Mythwright and rocketfactory, is not among them. */
export const NAMED = [
  'Anthropic', 'Claude', 'OpenAI', 'ChatGPT', 'Codex', 'Gemini', 'Copilot', 'Ollama', 'Mistral', 'Hugging Face', 'Kimi', 'Moonshot',
  'cursor-agent', 'Grok', 'xAI', 'Aider', 'DeepSeek', 'Qwen', 'Google', 'Microsoft', 'Apple', 'Amazon', 'AWS', 'Azure', 'NVIDIA', 'AMD',
  'Intel', 'CUDA', 'nvcc', 'GitHub', 'Tailscale', 'ngrok', 'Cloudflare', 'Docker',
];

const NEVER_REWRITTEN = 'a decision is never rewritten: it was written before the template had this part';
const GRAPHICS = "the driver's program and the compiler are named here alone";
const LICENCE = 'a licence of others, kept whole and unchanged: the addresses are those its authors published in it';

/** What the steps let be, each with its reason. Each names one file, by its path, and the one name or kind it is let be for: a name of
 *  NAMED in tools, home, email or key in private, and a part of the template in decisions. */
export const LET_BE = [
  { step: 'private', path: 'courses/29-inject/03-keeping.md', word: 'email', why: 'an address made up to be nearly like the right one, under .example, which the lesson is about' },
  ...['bzip2.txt', 'cpython-incorporated.rst', 'zlib.txt'].map((file) => ({ step: 'private', path: `runners/python/licences/${file}`, word: 'email', why: LICENCE })),
  { step: 'tools', path: 'server/src/graphics.rs', word: 'NVIDIA', why: GRAPHICS },
  { step: 'tools', path: 'server/src/graphics.rs', word: 'nvcc', why: GRAPHICS },
  { step: 'tools', path: 'server/src/graphics.rs', word: 'CUDA', why: GRAPHICS },
  ...['0006-rocketfactory-runs-in-the-page-as-recipes.md', '0007-any-panel-has-a-window-of-its-own.md', '0008-a-notebook-is-the-lesson-seen-another-way.md', '0009-what-a-file-comes-to-is-asked-for.md']
    .flatMap((file) => ['Reasons', 'Alternatives considered', 'Consequences', 'Where it lives'].map((word) => ({ step: 'decisions', path: `docs/decisions/${file}`, word, why: NEVER_REWRITTEN }))),
  { step: 'decisions', path: 'docs/decisions/0012-a-workspace-holds-projects-and-a-project-its-parts.md', word: 'Where it lives', why: NEVER_REWRITTEN },
];

/** Home folders' names that are nobody's: a placeholder in an example. */
const NOBODY = new Set(['user', 'username', 'you', 'your-name', 'yourname', 'me', 'name', 'someone', 'example', 'runner']);

/** Mail domains that are nobody's, kept for examples (RFC 2606 and RFC 6761). */
const NOBODYS_DOMAIN = /(^|\.)(example\.(com|org|net)|example|test|invalid|localhost)$/i;

/** What a key looks like, with what it is called in a sentence. */
const KEYS = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'an access key'],
  [/\bsk-[A-Za-z0-9_-]{20,}/, 'a secret key'],
  [/\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{20,})/, 'a token'],
  [/\bglpat-[A-Za-z0-9_-]{20,}/, 'a token'],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}/, 'a token'],
  [/\bAIza[0-9A-Za-z_-]{35}\b/, 'a key'],
  [/\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, 'a signed token'],
  [/\b(api[_-]?key|secret|token|password|passwd)["']?\s*[:=]\s*["'][A-Za-z0-9+/_.=-]{24,}["']/i, 'a secret written into the code'],
];

// A folder called home in the path of a public web page is nobody's: it is let be up to the address's query, which can carry a real one.
const OUTSIDE_A_WEB_ADDRESS = /(?<!https?:\/\/(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}(?:\/[^\s?#"'<>()]*)?)/;
const HOME = new RegExp(`${OUTSIDE_A_WEB_ADDRESS.source}${/(?:\/home\/|\/Users\/|[A-Za-z]:\\{1,2}Users\\{1,2})([A-Za-z0-9._-]+)/.source}`, 'g');
const EMAIL = /[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})\b/g;

/** Every step, in the order it runs. */
export const STEPS = [
  { key: 'tests', name: 'the tests', run: tests },
  { key: 'server', name: "the server's tests", run: server, slow: true },
  { key: 'courses', name: 'the courses', run: courses, slow: true },
  { key: 'types', name: 'the types', run: types },
  { key: 'private', name: 'nothing private', run: nothingPrivate },
  { key: 'tools', name: 'no company or tool named', run: noToolNamed },
  { key: 'decisions', name: 'the decisions', run: decisions },
];

const passed = (said, details = []) => ({ state: 'passed', said, details });
const failed = (said, details = []) => ({ state: 'failed', said, details });
const notRun = (said) => ({ state: 'not run', said, details: [] });

/** Runs a program to its end, and gives what it said and how it ended; `missing` where there is no such program. */
function run(program, args, { cwd, env = process.env } = {}) {
  return new Promise((done) => {
    const child = spawn(program, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let said = '';
    child.stdout.on('data', (chunk) => (said += chunk));
    child.stderr.on('data', (chunk) => (said += chunk));
    child.on('error', (error) => done({ missing: error.code === 'ENOENT', code: null, said: said + String(error.message) }));
    child.on('close', (code, signal) => done({ missing: false, code: code ?? signal, said }));
  });
}

/** The environment for a program run from here, without what node's test runner leaves for its own children. */
function plainEnv() {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  return env;
}

const lastLines = (text, many) => text.trimEnd().split('\n').filter((line) => line.trim()).slice(-many);
const noMoonglass = (ctx) => (existsSync(ctx.moonglass) ? null : notRun('moonglass is not beside this folder: put it in ../moonglass, with npm ci run in it'));

/** The files of tests that ended badly with no test in them having failed, each with how it ended. Node's report for people says only their
 *  names; the one for programs (TAP), which is given here, says the signal or the code too, and says neither of a test. */
export function endedIn(report) {
  const found = new Map();
  for (const [, name, about] of report.matchAll(/^not ok \d+ - (.+)\n {2}---\n((?: {2}.*\n)*?) {2}\.\.\.$/gm)) {
    const [exit, signal] = ['exitCode', 'signal'].map((word) => about.match(new RegExp(`^  ${word}: '?([^'\\n]+)'?$`, 'm'))?.[1] ?? '~');
    if (signal !== '~') found.set(name, `ended by ${signal}${signal === 'SIGKILL' ? ', as where the memory it may take has run out' : ''}`);
    else if (exit !== '~') found.set(name, `ended with ${exit}`);
  }
  return found;
}

async function tests(ctx) {
  const without = noMoonglass(ctx);
  if (without) return without;
  const folder = mkdtempSync(join(tmpdir(), 'moonforge-tests-'));
  const report = join(folder, 'report.tap');
  const reporters = ['--test-reporter=spec', '--test-reporter-destination=stdout', '--test-reporter=tap', `--test-reporter-destination=${report}`];
  const { code, said, missing } = await run(process.execPath, ['--test', ...reporters, 'src/**/*.test.ts', 'scripts/*.test.mjs'], { cwd: ctx.root, env: plainEnv() });
  const ended = endedIn(existsSync(report) ? readFileSync(report, 'utf8') : '');
  rmSync(folder, { recursive: true, force: true });
  if (missing) return notRun('node could not be started');
  const count = (word) => Number(said.match(new RegExp(`^ℹ ${word} (\\d+)`, 'm'))?.[1] ?? 0);
  const [all, pass, fail, skipped] = ['tests', 'pass', 'fail', 'skipped'].map(count);
  const tally = `${pass} of ${all} passed${skipped ? `, ${skipped} skipped` : ''}`;
  if (code === 0) return passed(tally);
  const wrong = [...new Set(said.split('\n').filter((line) => /^✖ .* \([\d.]+m?s\)$/.test(line)).map((line) => line.replace(/ \([\d.]+m?s\)$/, '')))]
    .map((line) => (ended.has(line.slice(2)) ? `${line}: no test in it failed, and the file ${ended.get(line.slice(2))}` : line));
  return failed(fail ? `${fail} failed, ${tally}` : `node --test ended with ${code}`, wrong.length ? wrong : lastLines(said, 10));
}

/** What rustup's cargo says where it stands on the machine with no toolchain behind it: nothing was built, so nothing failed. */
const NO_TOOLCHAIN = /^error: (rustup could not choose a version of cargo|toolchain '[^']+' is not installed)/m;

async function server(ctx) {
  if (!existsSync(join(ctx.root, 'server/Cargo.toml'))) return notRun('there is no server here (server/Cargo.toml)');
  const { code, said, missing } = await run(ctx.cargo, ['test', '--offline', '--manifest-path', 'server/Cargo.toml'], { cwd: ctx.root, env: plainEnv() });
  if (missing) return notRun('cargo is not on this machine: install Rust, then run it again');
  if (code !== 0 && NO_TOOLCHAIN.test(said)) return notRun('cargo has no Rust toolchain to run with: choose one with rustup, then run it again');
  const results = [...said.matchAll(/^test result: \w+\. (\d+) passed; (\d+) failed/gm)];
  const [pass, fail] = results.reduce(([p, f], m) => [p + Number(m[1]), f + Number(m[2])], [0, 0]);
  if (code === 0) return passed(`${pass} passed`);
  const wrong = said.split('\n').filter((line) => /^test .* FAILED$/.test(line));
  return failed(fail ? `${fail} failed, ${pass} passed` : `cargo test ended with ${code}`, wrong.length ? wrong : lastLines(said, 10));
}

async function courses(ctx) {
  const without = noMoonglass(ctx);
  if (without) return without;
  if (!existsSync(join(ctx.root, 'scripts/courses.mjs'))) return notRun('there is no scripts/courses.mjs here');
  const folder = join(ctx.root, 'courses');
  const each = existsSync(folder) ? readdirSync(folder, { withFileTypes: true }).filter((one) => one.isDirectory()).map((one) => `courses/${one.name}`).sort() : [];
  if (!each.length) return notRun('there are no courses here');
  const { code, said, missing } = await run(process.execPath, ['scripts/courses.mjs', 'check', ...each], { cwd: ctx.root, env: plainEnv() });
  if (missing) return notRun('node could not be started');
  const last = lastLines(said, 1)[0] ?? '';
  if (code === 0) return passed(last);
  return failed(`node scripts/courses.mjs check ended with ${code}`, lastLines(said.split('\n').filter((line) => !line.startsWith('warning: ')).join('\n'), 15));
}

/** The errors the compiler said, each with its file and line (no file where it is of none, as one of the settings is), its words and its
 *  code. What it goes on to say of one, on lines set in under it, is put after its words. */
function typeErrorsIn(said) {
  const found = [];
  for (const line of said.split('\n')) {
    const error = line.match(/^(?:(.+?)\((\d+),\d+\): )?error (TS\d+): (.*)$/);
    if (error) found.push({ file: error[1] ?? null, line: error[2], code: error[3], words: error[4].trim() });
    else if (/^\s+\S/.test(line) && found.length) found.at(-1).words += ` ${line.trim()}`;
  }
  return found;
}

/** The settings the compiler is handed: tsconfig.types.json, which names moonglass's node_modules. Where the packages are in another folder, a
 *  file that takes all of it and names that folder instead, taken away once `done` is called. */
function typeSettings(ctx) {
  const own = join(ctx.root, 'tsconfig.types.json');
  if (ctx.modules === resolve(ctx.moonglass, 'node_modules')) return { path: own, done: () => {} };
  const folder = mkdtempSync(join(tmpdir(), 'moonforge-types-'));
  const path = join(folder, 'tsconfig.json');
  const compilerOptions = {
    typeRoots: [join(ctx.modules, '@types')],
    paths: { preact: [join(ctx.modules, 'preact')], 'preact/*': [join(ctx.modules, 'preact/*')] },
  };
  writeFileSync(path, JSON.stringify({ extends: own, compilerOptions }));
  return { path, done: () => rmSync(folder, { recursive: true, force: true }) };
}

async function types(ctx) {
  const without = noMoonglass(ctx);
  if (without) return without;
  if (!existsSync(join(ctx.root, 'tsconfig.types.json'))) return notRun('there is no tsconfig.types.json here');
  const compiler = join(ctx.modules, '.bin', 'tsc');
  const noCompiler = "moonglass's compiler (tsc) is not there: run npm ci in ../moonglass, or name a node_modules folder that has it in MOONGLASS_NODE_MODULES";
  if (!existsSync(compiler)) return notRun(noCompiler);
  const settings = typeSettings(ctx);
  const { code, said, missing } = await run(compiler, ['--noEmit', '--pretty', 'false', '-p', settings.path], { cwd: ctx.root, env: plainEnv() });
  settings.done();
  if (missing) return notRun(noCompiler);
  // The compiler names a file by its path from here: one outside this folder is moonglass's, and moonglass's own check answers for it.
  const isOwn = ({ file }) => {
    if (file === null) return true;
    const path = relative(ctx.root, resolve(ctx.root, file));
    return !path.startsWith('..') && !isAbsolute(path);
  };
  const all = typeErrorsIn(said);
  const own = all.filter(isOwn);
  const besides = all.length > own.length ? `, and ${all.length - own.length} in moonglass's files, for its own check` : '';
  if (own.length) return failed(`${own.length} found${besides}`, own.map((one) => `${one.file === null ? '' : `${one.file}:${one.line}: `}${one.words} (${one.code})`));
  // It ends with 1 or 2 where it found errors. Any other end, or one of these with no error said, says nothing of the types.
  if (code === 0 || (besides && (code === 1 || code === 2))) return passed(`none wrong in this repository's files${besides}`);
  return failed(`tsc ended with ${code}`, lastLines(said, 10));
}

/** Every file git keeps, or would keep: those it has, and new ones it does not leave out. Null where git cannot say. */
function keptFiles(root) {
  const listed = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 });
  if (listed.error || listed.status !== 0) return null;
  return [...new Set(listed.stdout.split('\0').filter(Boolean))].filter((file) => {
    try {
      return statSync(join(root, file)).isFile();
    } catch {
      return false;
    }
  }).sort();
}

/** The text of a file, or null where it is not text. */
function textOf(root, file) {
  const bytes = readFileSync(join(root, file));
  if (bytes.length > 4 << 20 || bytes.subarray(0, 8000).includes(0)) return null;
  return bytes.toString('utf8');
}

/** Whether a step lets be what it found: only where an exception names that very file, and that very name or kind. */
export const letBe = (step, file, word, list = LET_BE) => list.some((one) => one.step === step && one.path === file && one.word === word);

/** What in a text is private, as [line, kind, what] for each. What is found is not said again: the line number says where it is. */
export function privateIn(text) {
  const found = [];
  text.split('\n').forEach((line, at) => {
    for (const [, name] of line.matchAll(HOME)) {
      if (!NOBODY.has(name.toLowerCase())) found.push([at + 1, 'home', "a home folder's path"]);
    }
    for (const [address, domain] of line.matchAll(EMAIL)) {
      if (!/no-?reply/i.test(address) && !NOBODYS_DOMAIN.test(domain)) found.push([at + 1, 'email', 'an email address']);
    }
    for (const [shape, called] of KEYS) if (shape.test(line)) found.push([at + 1, 'key', `something shaped like ${called}`]);
  });
  return found;
}

async function nothingPrivate(ctx) {
  const files = keptFiles(ctx.root);
  if (!files) return notRun('git could not list the files it keeps here');
  const found = [];
  for (const file of files) {
    const text = textOf(ctx.root, file);
    if (text === null) continue;
    for (const [line, kind, what] of privateIn(text)) if (!letBe('private', file, kind)) found.push(`${file}:${line}: ${what}`);
  }
  if (!found.length) return passed(`${files.length} files, none with a home folder's path, an email or a key`);
  return failed(`${found.length} found, in ${new Set(found.map((one) => one.split(':')[0])).size} files`, found);
}

/** The companies and tools a text names, as [line, name] for each. */
export function namedIn(text) {
  const words = NAMED.map((name) => [name, new RegExp(`(?<![A-Za-z0-9_])${name.replace(/ /g, '[ _-]?')}(?![A-Za-z0-9])`, 'i')]);
  const found = [];
  text.split('\n').forEach((line, at) => {
    for (const [name, shape] of words) if (shape.test(line)) found.push([at + 1, name]);
  });
  return found;
}

/** Of the files given, by their paths from the root, those that are the app's own code: in src/, server/src/ or desktop/, and neither
 *  a document (decision 0014: a document may name the makers of the tools it speaks of) nor a test of its own. */
export const appCode = (files) => files.filter((file) => APP_CODE.some((top) => file.startsWith(top)) && !/\.md$/i.test(file) && !TEST_FILE.test(file));

/** Where the files given, by their paths from the root, name a company or tool that is not let be, as `file:line: names X` for each. */
export function namedInFiles(root, files) {
  const found = [];
  for (const file of files) {
    const text = textOf(root, file);
    if (text === null) continue;
    for (const [line, name] of namedIn(text)) if (!letBe('tools', file, name)) found.push(`${file}:${line}: names ${name}`);
  }
  return found;
}

async function noToolNamed(ctx) {
  const files = keptFiles(ctx.root);
  if (!files) return notRun('git could not list the files it keeps here');
  const code = appCode(files);
  const found = namedInFiles(ctx.root, code);
  if (!found.length) return passed(`${code.length} files of the app's code, none naming a company or tool`);
  const names = [...new Set(found.map((one) => one.split(': names ')[1]))];
  return failed(`${found.length} found, in ${new Set(found.map((one) => one.split(':')[0])).size} files: ${names.join(', ')}`, found);
}

/** The parts of a decision, by its `## ` headings, each with its words. */
function sectionsOf(text) {
  const parts = new Map();
  let at = null;
  for (const line of text.split('\n')) {
    const heading = line.match(/^## (.+?)\s*$/);
    if (heading) parts.set((at = heading[1]), []);
    else if (at) parts.get(at).push(line);
  }
  for (const [name, lines] of parts) parts.set(name, lines.join('\n').trim());
  return parts;
}

/** The status and date of a decision written in the older shape, `- Status: …` and `- Date: …` under its title, a line that goes on
 *  indented under its first: as parts of their own, where it has no such headings. */
function listedOf(text) {
  const listed = new Map();
  let at = null;
  for (const line of text.split('\n')) {
    if (/^## /.test(line)) break;
    const item = line.match(/^- (Status|Date):\s*(.*)$/);
    if (item) listed.set((at = item[1]), item[2].trim());
    else if (at && /^\s+\S/.test(line)) listed.set(at, `${listed.get(at)}\n${line.trim()}`);
    else at = null;
  }
  return listed;
}

const STATES = ['proposed', 'accepted', 'rejected', 'superseded', 'deprecated'];

/** A status as it can be compared: its first word, and the decisions it says replace it. */
function statusOf(words) {
  const state = (words.match(/^[a-z]+/i)?.[0] ?? '').toLowerCase();
  const after = words.slice(words.search(/superseded/i) >= 0 ? words.search(/superseded/i) : words.length);
  const by = [...after.matchAll(/\[(\d{4})\]\(/g)].map((m) => m[1]).sort();
  return { state, by: [...new Set(by)].join(', ') };
}

async function decisions(ctx) {
  const folder = join(ctx.root, 'docs/decisions');
  if (!existsSync(join(folder, 'template.md')) || !existsSync(join(folder, 'README.md'))) {
    return notRun('there is no docs/decisions here, with its template and its index');
  }
  const template = [...sectionsOf(readFileSync(join(folder, 'template.md'), 'utf8')).keys()];
  const rows = new Map();
  const wrong = [];
  for (const line of readFileSync(join(folder, 'README.md'), 'utf8').split('\n')) {
    const row = line.match(/^\|\s*\[(\d{4})\]\(([^)]+)\)\s*\|(.*)\|\s*$/);
    if (!row) continue;
    const [, number, file, rest] = row;
    const cells = rest.split('|').map((cell) => cell.trim());
    if (rows.has(file)) wrong.push(`${number}: its row is in the index twice`);
    rows.set(file, { number, title: cells[0], status: cells[1] ?? '', date: cells[2] ?? '' });
  }
  const entries = readdirSync(folder).filter((file) => /^\d{4}-.*\.md$/.test(file)).sort();
  for (const file of entries) {
    const number = file.slice(0, 4);
    const text = readFileSync(join(folder, file), 'utf8');
    if (!new RegExp(`^# ${number}: \\S`).test(text)) wrong.push(`${number}: its first line is not "# ${number}: " and its title`);
    const headed = sectionsOf(text);
    const listed = [...listedOf(text)].filter(([name]) => !headed.has(name));
    const parts = new Map([...listed, ...headed]);
    const names = [...parts.keys()];
    for (const name of template) {
      if (!parts.has(name) && !letBe('decisions', `docs/decisions/${file}`, name)) wrong.push(`${number}: it has no "${name}", which the template has`);
    }
    const order = template.map((name) => names.indexOf(name)).filter((at) => at >= 0);
    if (order.some((at, i) => i && at < order[i - 1])) wrong.push(`${number}: its parts are not in the template's order`);
    const status = parts.get('Status') ?? '';
    const date = (parts.get('Date') ?? '').split('\n')[0].trim();
    const mine = statusOf(status);
    if (!status) wrong.push(`${number}: its status is empty`);
    else if (!STATES.includes(mine.state)) wrong.push(`${number}: its status, "${status.split('\n')[0]}", begins with none of ${STATES.join(', ')}`);
    if (parts.has('Date') && !/^\d{4}-\d{2}-\d{2}$/.test(date)) wrong.push(`${number}: its date, "${date}", is not written YYYY-MM-DD`);
    const row = rows.get(file);
    if (!row) {
      wrong.push(`${number}: it has no row in the index`);
      continue;
    }
    if (row.number !== number) wrong.push(`${number}: its row in the index calls it ${row.number}`);
    const theirs = statusOf(row.status);
    if (status && (theirs.state !== mine.state || theirs.by !== mine.by)) {
      wrong.push(`${number}: the index says "${row.status}", and the entry "${status.split('\n').join(' ')}"`);
    }
    if (parts.has('Date') && row.date !== date) wrong.push(`${number}: the index dates it ${row.date || 'not at all'}, and the entry ${date}`);
  }
  for (const [file, row] of rows) if (!entries.includes(file)) wrong.push(`${row.number}: its row in the index is of ${file}, which is not here`);
  if (!wrong.length) return passed(`${entries.length} entries, each whole and as the index says`);
  return failed(`${wrong.length} wrong, of ${entries.length} entries`, wrong);
}

/** How many of what a step found are said, where it runs among the others; --only <step> says them all. */
const MOST_SHOWN = 20;

/** Runs the steps asked for, saying a line for each as it ends, and gives what each came to, the last line, and the exit code. */
export async function check({ root = HERE, fast = false, only = null, moonglass = join(root, '..', 'moonglass'), modules = process.env.MOONGLASS_NODE_MODULES || join(moonglass, 'node_modules'), cargo = 'cargo', say = console.log } = {}) {
  const ctx = { root, moonglass, modules: resolve(modules), cargo };
  const results = [];
  for (const step of STEPS) {
    if (only && step.key !== only) continue;
    if (fast && step.slow) {
      results.push({ step, state: 'left out', said: 'left out by --fast', details: [] });
      say(`${step.name}: left out by --fast`);
      continue;
    }
    const began = Date.now();
    const result = await step.run(ctx);
    const seconds = Math.round((Date.now() - began) / 1000);
    results.push({ step, ...result });
    say(`${step.name}: ${result.state}, ${result.said}${result.state === 'not run' ? '' : ` (${seconds} s)`}`);
    const shown = only ? result.details : result.details.slice(0, MOST_SHOWN);
    for (const detail of shown) say(`  ${detail}`);
    const more = result.details.length - shown.length;
    if (more) say(`  and ${more} more: node scripts/check.mjs --only ${step.key} says them all`);
  }
  const named = (state) => results.filter((one) => one.state === state).map((one) => one.step.name);
  const [failing, unrun, leftOut] = [named('failed'), named('not run'), named('left out')];
  const besides = leftOut.length ? ` Left out by --fast: ${leftOut.join(', ')}.` : '';
  let last;
  let code;
  if (failing.length) {
    last = `All is well: no. Failed: ${failing.join(', ')}.${unrun.length ? ` Not run: ${unrun.join(', ')}.` : ''}${besides}`;
    code = 1;
  } else if (unrun.length) {
    last = `All is well: yes, but not run: ${unrun.join(', ')}.${besides}`;
    code = 2;
  } else {
    last = `All is well: yes.${besides}`;
    code = 0;
  }
  say(last);
  return { results, last, code };
}

function main(args) {
  const fast = args.includes('--fast');
  const at = args.indexOf('--only');
  const only = at < 0 ? null : args[at + 1];
  const known = new Set(['--fast', '--only']);
  const stray = args.filter((arg, i) => !known.has(arg) && !(at >= 0 && i === at + 1));
  if (stray.length || (at >= 0 && !STEPS.some((step) => step.key === only))) {
    console.error(`check.mjs takes --fast, and --only with one of ${STEPS.map((step) => step.key).join(', ')}: node scripts/check.mjs --only tests`);
    process.exitCode = 2;
    return;
  }
  check({ fast, only }).then(({ code }) => (process.exitCode = code));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main(process.argv.slice(2));
