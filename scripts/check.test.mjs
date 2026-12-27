// scripts/check.mjs on stand-in folders: each step is seen to fail once on purpose, a step that cannot run is said as not run, and the
// last line is a plain yes or no. Of this folder itself, only src/ is held to the rule on names here, and each exception to what it
// still has; the whole check is not run on it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { appCode, check, LET_BE, letBe, namedIn, namedInFiles, NAMED, privateIn } from './check.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(HERE, '..');

/** A stand-in folder holding the given files, kept by git where `git` is asked for, and taken away after the test. */
function standIn(t, files, { git = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'moonforge-check-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  if (git) assert.equal(spawnSync('git', ['init', '-q'], { cwd: root }).status, 0, 'git could not make a stand-in repository');
  return root;
}

/** Runs the check on a stand-in, with what it says kept rather than printed. */
async function checked(root, options = {}) {
  const said = [];
  const outcome = await check({ root, moonglass: root, modules: join(options.moonglass ?? root, 'node_modules'), say: (line) => said.push(line), ...options });
  return { ...outcome, said, of: (key) => outcome.results.find((one) => one.step.key === key) };
}

const TEMPLATE = '# NNNN: Title\n\n## Status\n\nproposed\n\n## Date\n\nYYYY-MM-DD\n\n## Context\n\n.\n\n## Decision\n\n.\n';
const entry = (status) => `# 0001: A decision\n\n## Status\n\n${status}\n\n## Date\n\n2026-12-19\n\n## Context\n\nWhy.\n\n## Decision\n\nWhat.\n`;
const index = (status) => `# Decisions\n\n| | Decision | Status | Date |\n|---|---|---|---|\n| [0001](0001-a-decision.md) | A decision | ${status} | 2026-12-19 |\n`;

test('the tests fail where a test fails, and the failing test is named', async (t) => {
  const root = standIn(t, {
    'src/sums.test.ts': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\ntest('one and one are three', () => assert.equal(1 + 1, 3));\ntest('one and one are two', () => assert.equal(1 + 1, 2));\n",
  });
  const { of, code, last } = await checked(root, { only: 'tests' });
  assert.equal(of('tests').state, 'failed');
  assert.match(of('tests').said, /^1 failed, 1 of 2 passed$/);
  assert.ok(of('tests').details.some((line) => line.includes('one and one are three')));
  assert.equal(code, 1);
  assert.equal(last, 'All is well: no. Failed: the tests.');
});

test('a file of tests that ends with no test in it having failed is said with the signal or the code it ended by', async (t) => {
  const file = (last) => `import { test } from 'node:test';\ntest('nothing is wrong', () => {});\ntest('it ends in this one', ${last});\n`;
  const root = standIn(t, {
    'scripts/killed.test.mjs': file("async () => { setTimeout(() => process.kill(process.pid, 'SIGKILL'), 20); await new Promise((done) => setTimeout(done, 60_000)); }"),
    'scripts/left.test.mjs': file('() => process.exit(7)'),
    'scripts/wrong.test.mjs': file("() => { throw new Error('no'); }"),
  });
  const { of, code } = await checked(root, { only: 'tests' });
  assert.deepEqual([...of('tests').details].sort(), [
    '✖ it ends in this one',
    '✖ scripts/killed.test.mjs: no test in it failed, and the file ended by SIGKILL, as where the memory it may take has run out',
    '✖ scripts/left.test.mjs: no test in it failed, and the file ended with 7',
  ]);
  assert.match(of('tests').said, /^3 failed, /);
  assert.equal(code, 1);
});

test('the tests pass where every test passes', async (t) => {
  const root = standIn(t, { 'scripts/fine.test.mjs': "import { test } from 'node:test';\ntest('nothing is wrong', () => {});\n" });
  const { of, code, last } = await checked(root, { only: 'tests' });
  assert.equal(of('tests').state, 'passed');
  assert.equal(code, 0);
  assert.equal(last, 'All is well: yes.');
});

test("the server's tests fail where cargo test fails", async (t) => {
  const root = standIn(t, {
    'server/Cargo.toml': '[package]\n',
    'cargo': '#!/bin/sh\necho "test kept::a_thing_is_kept ... FAILED"\necho "test result: FAILED. 3 passed; 1 failed; 0 ignored"\nexit 101\n',
  });
  chmodSync(join(root, 'cargo'), 0o755);
  const { of, code } = await checked(root, { only: 'server', cargo: join(root, 'cargo') });
  assert.equal(of('server').state, 'failed');
  assert.equal(of('server').said, '1 failed, 3 passed');
  assert.deepEqual(of('server').details, ['test kept::a_thing_is_kept ... FAILED']);
  assert.equal(code, 1);
});

test('the courses fail where the course check fails', async (t) => {
  const root = standIn(t, {
    'courses/one/course.md': '# One\n',
    'scripts/courses.mjs': "console.log('warning: a figure');\nconsole.log('one-first: its answer is wrong');\nconsole.log(`1 lesson, 1 wrong, given ${process.argv.slice(2).join(' ')}`);\nprocess.exitCode = 1;\n",
  });
  const { of, code } = await checked(root, { only: 'courses' });
  assert.equal(of('courses').state, 'failed');
  assert.deepEqual(of('courses').details, ['one-first: its answer is wrong', '1 lesson, 1 wrong, given check courses/one']);
  assert.equal(code, 1);
});

/** The step `types` on a stand-in with moonglass beside it. The stand-in for the compiler is a script of these lines, put in the
 *  node_modules folder named; where there are none, it is not there. */
function typesChecked(t, compiler, modules = 'moonglass/node_modules') {
  const beside = standIn(t, {
    'app/tsconfig.types.json': '{}\n',
    'moonglass/package.json': '{}\n',
    ...(compiler ? { [`${modules}/.bin/tsc`]: ['#!/bin/sh', ...compiler, ''].join('\n') } : {}),
  });
  if (compiler) chmodSync(join(beside, modules, '.bin/tsc'), 0o755);
  return checked(join(beside, 'app'), { only: 'types', moonglass: join(beside, 'moonglass'), modules: join(beside, modules) });
}
const saying = (words, ends) => ["cat <<'END'", ...words, 'END', `exit ${ends}`];
const THEIRS = "../moonglass/src/core/app.ts(3,1): error TS2304: Cannot find name 'x'.";

test('where the compiler is not there the types are not run, and how to get it is said', async (t) => {
  const { of, code, last } = await typesChecked(t, null);
  assert.equal(of('types').state, 'not run');
  assert.match(of('types').said, /run npm ci in \.\.\/moonglass/);
  assert.equal(last, 'All is well: yes, but not run: the types.');
  assert.equal(code, 2);
});

test('the types pass where the compiler finds nothing', async (t) => {
  const { of, code, last } = await typesChecked(t, ['exit 0']);
  assert.equal(of('types').state, 'passed');
  assert.equal(last, 'All is well: yes.');
  assert.equal(code, 0);
});

test('the types fail where the compiler finds two errors, each said with its file and line, and one in moonglass is counted apart', async (t) => {
  const { of, code, last } = await typesChecked(t, saying([
    "src/one.ts(12,5): error TS2322: Type 'null' is not assignable to type 'string'.",
    THEIRS,
    'src/two.tsx(7,20): error TS2345: It is of another type.',
    '  It has no name.',
  ], 2));
  assert.equal(of('types').state, 'failed');
  assert.equal(of('types').said, "2 found, and 1 in moonglass's files, for its own check");
  assert.deepEqual(of('types').details, [
    "src/one.ts:12: Type 'null' is not assignable to type 'string'. (TS2322)",
    'src/two.tsx:7: It is of another type. It has no name. (TS2345)',
  ]);
  assert.equal(last, 'All is well: no. Failed: the types.');
  assert.equal(code, 1);
});

test('errors in moonglass’s files alone fail nothing here, and how many there are is said', async (t) => {
  const { of } = await typesChecked(t, saying([THEIRS], 2));
  assert.equal(of('types').state, 'passed');
  assert.match(of('types').said, /, and 1 in moonglass's files/);
});

test('a compiler that cannot read its settings, or breaks, or ends badly with nothing said, has not passed the types', async (t) => {
  const settings = (await typesChecked(t, saying(["error TS5083: Cannot read file 'tsconfig.types.json'."], 1))).of('types');
  assert.equal(settings.state, 'failed');
  assert.deepEqual(settings.details, ["Cannot read file 'tsconfig.types.json'. (TS5083)"]);
  for (const compiler of [saying([THEIRS], 134), ['exit 2'], ['kill -9 $$']]) assert.equal((await typesChecked(t, compiler)).of('types').state, 'failed', compiler.join('\n'));
});

test('where another folder holds the packages its compiler is run, with settings that name that folder', async (t) => {
  // The stand-in says the settings it was handed as an error of theirs, so that they can be read here.
  const { of } = await typesChecked(t, ['for last; do :; done', 'printf "error TS1: "', 'cat "$last"', 'exit 1'], 'elsewhere/node_modules');
  const handed = JSON.parse(of('types').details[0].replace(/ \(TS1\)$/, ''));
  assert.match(handed.extends, /\/app\/tsconfig\.types\.json$/);
  assert.match(handed.compilerOptions.typeRoots[0], /\/elsewhere\/node_modules\/@types$/);
  assert.match(handed.compilerOptions.paths.preact[0], /\/elsewhere\/node_modules\/preact$/);
});

test('no settings of types stand where the page’s bundler would read them too', () => {
  for (const name of ['tsconfig.json', 'jsconfig.json']) assert.equal(existsSync(join(ROOT, name)), false, `${name} at the root is read by the bundler as well: call it tsconfig.types.json`);
  assert.ok(existsSync(join(ROOT, 'tsconfig.types.json')));
});

test('nothing private fails on a home folder’s path, an email and a key in a file git keeps, and says none of them again', async (t) => {
  const home = '/ho' + 'me/' + 'alice/notes';
  const email = 'alice' + '@' + 'mail.org';
  const key = 'AK' + 'IA' + 'QWERTYUIOPASDFGH';
  const root = standIn(t, { 'notes.md': `kept in ${home}\nwrite to ${email}\n`, 'src/keys.ts': `const key = '${key}';\n` }, { git: true });
  const { of, code, said } = await checked(root, { only: 'private' });
  assert.equal(of('private').state, 'failed');
  assert.deepEqual(of('private').details, [
    "notes.md:1: a home folder's path",
    'notes.md:2: an email address',
    'src/keys.ts:1: something shaped like an access key',
  ]);
  assert.ok(!said.join('\n').includes('alice') && !said.join('\n').includes(key));
  assert.equal(code, 1);
});

test('a folder called home in the address of a public web page is no home folder, and one in its query, on this computer or beside it is', () => {
  const home = '/ho' + 'me/';
  for (const text of [`https://people.example.edu/~ann${home}text/paper.pdf`, `<https://example.org${home}start>`, `[*A paper*](https://example.org/a${home}text/b.pdf), 1948`]) {
    assert.deepEqual(privateIn(text), [], text);
  }
  for (const text of [`https://example.org/open?file=${home}alice/a`, `http://127.0.0.1:7700${home}alice/a`, `file://${home}alice/a`, `//host/share${home}alice/a`, `[a page](https://example.org/a) kept in ${home}alice/a`, `(https://example.org/a)${home}alice`]) {
    assert.equal(privateIn(text).length, 1, text);
  }
});

test('nothing private lets be a no-reply address, an address at an example domain, and a placeholder’s home folder', () => {
  const lines = ['build' + '@' + 'users.noreply.github.com', 'ada' + '@' + 'example.com', '/ho' + 'me/' + 'you/moonforge', '/Us' + 'ers/' + '<name>/x'];
  assert.deepEqual(privateIn(lines.join('\n')), []);
});

test('the check’s own files pass its private scan', () => {
  for (const file of ['check.mjs', 'check.test.mjs']) assert.deepEqual(privateIn(readFileSync(join(HERE, file), 'utf8')), [], file);
});

test('no company or tool named fails where the app’s code names one, and lets be the courses, the runners and the documents', async (t) => {
  const root = standIn(t, {
    'src/agent.ts': "// Ask the agent\nexport const program = 'claude';\n",
    'src/agent.test.ts': "// held out: claude\n",
    'server/src/main.rs': 'fn main() {}\n',
    'server/src/tests.rs': "// held out: codex\n",
    'desktop/README.md': 'Built for Microsoft Windows.\n',
    'courses/cuda/course.md': '# CUDA, on an NVIDIA card\n',
    'runners/agent/run.mjs': "export const program = 'claude';\n",
  }, { git: true });
  const { of, code } = await checked(root, { only: 'tools' });
  assert.equal(of('tools').state, 'failed');
  assert.deepEqual(of('tools').details, ['src/agent.ts:2: names Claude']);
  assert.equal(code, 1);
});

// Moonforge's code names no company and no tool (decision 0001): what one program needs is in its runner (`runners/`), and a course may
// name the makers of what it teaches (decision 0014). Tests are left out, since they name them to hold them out.
test('no file of the code under src names an agent program or a company', () => {
  const files = (folder) =>
    readdirSync(join(ROOT, folder), { withFileTypes: true }).flatMap((one) => (one.isDirectory() ? files(`${folder}/${one.name}`) : [`${folder}/${one.name}`]));
  const code = appCode(files('src'));
  assert.ok(code.some((file) => file.endsWith('/connecting.ts')));
  assert.ok(!code.some((file) => file.endsWith('.test.ts')));
  assert.deepEqual(namedInFiles(ROOT, code), [], 'it belongs in a runner (runners/)');
});

test('the names held out are those the app’s own test of them held out, and more', () => {
  for (const name of ['claude', 'codex', 'kimi', 'cursor-agent', 'grok', 'gemini', 'copilot', 'aider', 'ollama', 'anthropic', 'openai', 'moonshot', 'xai', 'google', 'microsoft', 'github', 'mistral', 'deepseek', 'qwen', 'nvidia', 'amd', 'intel', 'cuda', 'nvcc']) {
    assert.ok(NAMED.some((one) => one.toLowerCase() === name), name);
  }
});

test('an exception lets be its one file and its one name or kind, and nothing beside them', () => {
  const list = [{ step: 'tools', path: 'src/a.ts', word: 'Claude', why: 'a reason' }];
  assert.equal(letBe('tools', 'src/a.ts', 'Claude', list), true);
  assert.equal(letBe('tools', 'src/a.ts', 'Codex', list), false);
  assert.equal(letBe('tools', 'src/b.ts', 'Claude', list), false);
  assert.equal(letBe('tools', 'src/a.ts/b.ts', 'Claude', list), false);
  assert.equal(letBe('private', 'src/a.ts', 'Claude', list), false);
});

test('each exception names one file that is here, one name or kind, and its reason, and what it lets be is still found there', () => {
  for (const one of LET_BE) {
    const said = JSON.stringify(one);
    assert.ok(existsSync(join(ROOT, one.path)) && !one.path.endsWith('/'), `${said}: no such file`);
    assert.ok(one.word && one.why, `${said}: it lacks its word or its reason`);
    const text = readFileSync(join(ROOT, one.path), 'utf8');
    if (one.step === 'tools') assert.ok(namedIn(text).some(([, name]) => name === one.word), `${said}: nothing of it is found there now`);
    else if (one.step === 'private') assert.ok(privateIn(text).some(([, kind]) => kind === one.word), `${said}: nothing of it is found there now`);
    else {
      assert.equal(one.step, 'decisions', `${said}: there is no such step`);
      assert.ok(!text.includes(`\n## ${one.word}\n`), `${said}: it has that part now`);
    }
  }
});

test('a decision in the older shape, with its status and date listed under its title, is read and held to the index', async (t) => {
  const older = '# 0001: A decision\n\n- Status: accepted, superseded in part by [0002](0002-another.md): what it no longer\n  says, on a second line.\n- Date: 2026-12-19\n\n## Context\n\nWhy.\n\n## Decision\n\nWhat.\n';
  const passing = standIn(t, {
    'docs/decisions/template.md': TEMPLATE,
    'docs/decisions/README.md': index('accepted, superseded in part by [0002](0002-another.md)'),
    'docs/decisions/0001-a-decision.md': older,
  });
  assert.equal((await checked(passing, { only: 'decisions' })).of('decisions').state, 'passed');
  const failing = standIn(t, {
    'docs/decisions/template.md': TEMPLATE,
    'docs/decisions/README.md': index('accepted').replace('2026-12-19', '2026-12-20'),
    'docs/decisions/0001-a-decision.md': older,
  });
  assert.deepEqual((await checked(failing, { only: 'decisions' })).of('decisions').details, [
    '0001: the index says "accepted", and the entry "accepted, superseded in part by [0002](0002-another.md): what it no longer says, on a second line."',
    '0001: the index dates it 2026-12-20, and the entry 2026-12-19',
  ]);
});

test('a step that finds more than 20 says the first 20 and how many more, and --only says them all', async (t) => {
  const files = { 'docs/decisions/template.md': TEMPLATE, 'docs/decisions/README.md': '# Decisions\n' };
  for (let n = 1; n <= 25; n++) files[`docs/decisions/${String(n).padStart(4, '0')}-a.md`] = entry('proposed').replace('0001', String(n).padStart(4, '0'));
  const root = standIn(t, files);
  const among = await checked(root, { moonglass: join(root, 'no-moonglass-here'), cargo: join(root, 'no-cargo-here') });
  const lines = among.said.filter((line) => line.startsWith('  '));
  assert.equal(lines.length, 21);
  assert.equal(lines[20], '  and 5 more: node scripts/check.mjs --only decisions says them all');
  const alone = await checked(root, { only: 'decisions' });
  assert.equal(alone.said.filter((line) => line.startsWith('  ')).length, 25);
});

test('a name is found as a whole word in any case, and not inside another word', () => {
  assert.deepEqual(namedIn('Hugging Face\nhugging_face\nawsome\nclaudette\nCODEX'), [[1, 'Hugging Face'], [2, 'Hugging Face'], [5, 'Codex']]);
});

test('the decisions fail where the index says another status, and where an entry lacks a part of the template', async (t) => {
  const root = standIn(t, {
    'docs/decisions/template.md': TEMPLATE,
    'docs/decisions/README.md': index('accepted'),
    'docs/decisions/0001-a-decision.md': entry('proposed'),
    'docs/decisions/0002-another.md': '# 0002: Another\n\n## Status\n\naccepted\n\n## Date\n\n2026-12-20\n\n## Decision\n\nWhat.\n',
  });
  const { of, code } = await checked(root, { only: 'decisions' });
  assert.equal(of('decisions').state, 'failed');
  assert.deepEqual(of('decisions').details, [
    '0001: the index says "accepted", and the entry "proposed"',
    '0002: it has no "Context", which the template has',
    '0002: it has no row in the index',
  ]);
  assert.equal(code, 1);
});

test('the decisions pass where each is whole and its row says the same, superseded in part with a reason or not', async (t) => {
  const by = 'accepted, superseded in part by [0002](0002-another.md)';
  const root = standIn(t, {
    'docs/decisions/template.md': TEMPLATE,
    'docs/decisions/README.md': index(by),
    'docs/decisions/0001-a-decision.md': entry(`${by}: what it no longer says.`),
  });
  const { of } = await checked(root, { only: 'decisions' });
  assert.equal(of('decisions').state, 'passed', of('decisions').details.join('\n'));
});

test('a step that could not run is said as not run, and the last line says so', async (t) => {
  const root = standIn(t, { 'scripts/fine.test.mjs': "import { test } from 'node:test';\ntest('nothing is wrong', () => {});\n" });
  const { of, code, last, said } = await checked(root, { only: 'tests', moonglass: join(root, 'no-moonglass-here') });
  assert.equal(of('tests').state, 'not run');
  assert.match(said[0], /^the tests: not run, moonglass is not beside this folder/);
  assert.equal(last, 'All is well: yes, but not run: the tests.');
  assert.notEqual(code, 0);
});

test('where cargo is not on the machine the server’s tests are not run, and a failure beside it makes the answer no', async (t) => {
  const root = standIn(t, {
    'server/Cargo.toml': '[package]\n',
    'docs/decisions/template.md': TEMPLATE,
    'docs/decisions/README.md': index('accepted'),
    'docs/decisions/0001-a-decision.md': entry('proposed'),
  });
  const { of, code, last } = await checked(root, { cargo: join(root, 'no-cargo-here'), moonglass: join(root, 'no-moonglass-here') });
  assert.equal(of('server').state, 'not run');
  assert.equal(of('decisions').state, 'failed');
  assert.equal(code, 1);
  assert.match(last, /^All is well: no\. Failed: the decisions\. Not run: the tests, the server's tests, the courses, /);
});

test('where cargo has no toolchain the server’s tests are not run, and a build that fails is still a failure', async (t) => {
  const cargoSaying = (words) => {
    const root = standIn(t, { 'server/Cargo.toml': '[package]\n', cargo: `#!/bin/sh\ncat >&2 <<'END'\n${words}\nEND\nexit 1\n` });
    chmodSync(join(root, 'cargo'), 0o755);
    return checked(root, { only: 'server', cargo: join(root, 'cargo') });
  };
  for (const words of ["error: rustup could not choose a version of cargo to run, because one wasn't specified explicitly, and no default is configured.", "error: toolchain 'stable-x86_64-unknown-linux-gnu' is not installed"]) {
    const { of, code, last } = await cargoSaying(words);
    assert.equal(of('server').state, 'not run', words);
    assert.equal(code, 2);
    assert.equal(last, "All is well: yes, but not run: the server's tests.");
  }
  assert.equal((await cargoSaying('error: could not compile `server` (lib) due to 1 previous error')).of('server').state, 'failed');
});

test('--fast leaves out the courses and the server’s tests, and says so on the last line', async (t) => {
  const root = standIn(t, {
    'scripts/fine.test.mjs': "import { test } from 'node:test';\ntest('nothing is wrong', () => {});\n",
    'docs/decisions/template.md': TEMPLATE,
    'docs/decisions/README.md': index('proposed'),
    'docs/decisions/0001-a-decision.md': entry('proposed'),
    'tsconfig.types.json': '{}\n',
    'node_modules/.bin/tsc': '#!/bin/sh\nexit 0\n',
  }, { git: true });
  chmodSync(join(root, 'node_modules/.bin/tsc'), 0o755);
  const { results, code, last } = await checked(root, { fast: true, cargo: join(root, 'no-cargo-here') });
  assert.deepEqual(results.map((one) => [one.step.key, one.state]), [
    ['tests', 'passed'], ['server', 'left out'], ['courses', 'left out'], ['types', 'passed'], ['private', 'passed'], ['tools', 'passed'], ['decisions', 'passed'],
  ]);
  assert.equal(last, "All is well: yes. Left out by --fast: the server's tests, the courses.");
  assert.equal(code, 0);
});
