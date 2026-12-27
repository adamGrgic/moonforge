// Python as the page runs it (runners/python), in a worker of Node's with a stack as small as a browser's. The tests of Python itself need
// the four files of Pyodide, which are in no repository: they are looked for in dist/pyodide/, and skipped where they are not there. What
// is round them, one worker for each program, the clock, and the words for what breaks, is tried with a stand-in of our own that is started
// the same way, and whose programs are JavaScript (standin-python.mjs). What runs a program inside Python is tried in the computer's own.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { filesIn, pythons } from '../runners/python/node.mjs';
import { DRIVER, FILES, gathering, MEMORY, STACK, TOO_DEEP, TOO_MUCH } from '../runners/python/python.mjs';
import { answerOf, prepared } from '../src/program.ts';
import { partsIn } from './courses.mjs';
import { runnerIn } from './runners.mjs';
import { STAND_IN } from './standin-python.mjs';

const ROOT = join(import.meta.dirname, '..');

/** A folder with the stand-in's four files, less those left out, taken away after the test. */
function standIn(t, without = []) {
  const at = mkdtempSync(join(tmpdir(), 'python-'));
  t.after(() => rmSync(at, { recursive: true, force: true }));
  for (const name of FILES) if (!without.includes(name)) writeFileSync(join(at, name), STAND_IN[name]);
  return at;
}
/** The stand-in's files, or others in their place, as a runner.toml names files: each with its size and sum. */
const sums = (files) => FILES.map((name) => ({ name, size: Buffer.byteLength(files[name]), sha256: createHash('sha256').update(files[name]).digest('hex') }));
/** The runner whose files are the stand-in's. */
const OURS = { ...runnerIn(join(ROOT, 'runners/python')), files: sums(STAND_IN) };
/** A checkout whose runner.toml has the sums of these files, taken away after the test. The check holds files to its own checkout's
 *  runner.toml and takes no other, so a stand-in is tried in a checkout of its own: the scripts and the runner copied, the rest as it is. */
function checkout(t, files = STAND_IN) {
  const at = mkdtempSync(join(tmpdir(), 'checkout-'));
  t.after(() => rmSync(at, { recursive: true, force: true }));
  for (const one of ['scripts', 'runners']) cpSync(join(ROOT, one), join(at, one), { recursive: true });
  for (const one of ['src', 'courses']) symlinkSync(join(ROOT, one), join(at, one));
  const about = join(at, 'runners/python/runner.toml');
  const named = sums(files).map(({ name, size, sha256 }) => `[[files]]\nname = "${name}"\nsize = ${size}\nsha256 = "${sha256}"\n`);
  writeFileSync(about, [readFileSync(about, 'utf8').split('[[files]]')[0], ...named].join('\n'));
  return at;
}
/** What the check of a folder of courses says, started in a checkout as a person starts it. */
const checked = (root, ...args) =>
  new Promise((done) => {
    const child = spawn(process.execPath, [join(root, 'scripts/courses.mjs'), 'check', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    let [said, errors] = ['', ''];
    child.stdout.on('data', (one) => (said += one));
    child.stderr.on('data', (one) => (errors += one));
    child.on('close', (status) => done({ status, errors, lines: said.trim().split('\n') }));
  });
/** A course of one lesson, which prints `right` where it is right. The stand-in reads its program as JavaScript. */
function course(at, answer) {
  const folder = join(at, 'courses');
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, '01-a.md'), `workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n\n> **Try it.** Do.\n\n\`\`\`python start a.py\nprint("no")\n\`\`\`\n\`\`\`expect\nright\n\`\`\`\n\`\`\`python answer\n${answer}\n\`\`\`\n`);
  return folder;
}

test('a program is handed to a Python started from the bytes of its files, which is told how much stack there is, down from its top', async (t) => {
  const python = pythons(filesIn(standIn(t), OURS));
  const { ms, ...came } = await python.run('print("one"); warn("two"); print(told.join(" "));');
  assert.deepEqual(came, { stage: 'run', output: `one\n7 ${1000000 - STACK} ${STACK}\n`, errors: 'two\n', exit: 0, stopped: null });
  assert.ok(ms >= 0 && ms < 5000);
  assert.equal(python.named(), 'Python 3.0.0 of Pyodide 0.0.1, told of 48 KB of stack');
  assert.equal((await python.run('nothing.here')).exit, 1);
});

test('a program that goes too deep for the page is told so in words, after what it printed, and the next one runs', async (t) => {
  const python = pythons(filesIn(standIn(t), OURS));
  const came = await python.run('print("before"); const down = () => 1 + down(); down();');
  assert.deepEqual([came.output, came.errors, came.exit, came.stopped], ['before\n', `${TOO_DEEP}\n`, 1, null]);
  assert.equal(answerOf({ expect: ['right'] }, came).says, `It broke before it ended. ${TOO_DEEP}`);
  assert.equal((await python.run('print("after")')).output, 'after\n');
  // Python may see it for itself, and give up: it prints why, and the error that comes of it does not say.
  const fatal = await python.run('warn("Fatal Python error: here: Unrecoverable stack overflow"); throw new RangeError("unreachable");');
  assert.ok(fatal.errors.endsWith(`\n${TOO_DEEP}\n`));
  // Anything else that breaks it is not called deep.
  assert.match((await python.run('throw new RangeError("unreachable");')).errors, /^This broke Python itself, and not only the program: unreachable\n$/);
});

test('memory grows to the most there is and no further, which a program cannot change, and one that breaks Python so is told in words', async (t) => {
  const python = pythons(filesIn(standIn(t), OURS));
  const pages = MEMORY / 65536;
  const grown = await python.run(`const one = new WebAssembly.Memory({ initial: 1 });
print(one.grow(${pages - 1}));
for (const more of [() => one.grow(1), () => (WebAssembly.Memory.prototype.grow = null), () => delete WebAssembly.Memory.prototype.grow]) try { more(); } catch (error) { print(error.name); }
try { one.grow(1); } catch (error) { print(error.message); }
print(one.buffer.byteLength);`);
  // Not in strict mode, so that to write it is let go without a word, and what it is stays.
  assert.deepEqual([grown.output, grown.errors, grown.exit], [`1\nRangeError\nWebAssembly's memory may not grow past ${MEMORY} bytes here\n${MEMORY}\n`, '', 0], 'one that goes on after it was refused is told nothing');
  const broke = await python.run(`print("before"); new WebAssembly.Memory({ initial: 1 }).grow(${pages});`);
  assert.deepEqual([broke.output, broke.errors, broke.exit, broke.stopped], ['before\n', `${TOO_MUCH}\n`, 1, null]);
  assert.equal(TOO_MUCH, 'It asked for more than the 512 MB of memory a program may have here.');
  assert.equal(answerOf({ expect: ['right'] }, broke).says, `It broke before it ended. ${TOO_MUCH}`);
  assert.equal((await python.run('print("after")')).output, 'after\n');
});

/** A program run by the very words that run one in the page, in the computer's own Python, with 400 MB to have. */
function driven(t, text) {
  const at = mkdtempSync(join(tmpdir(), 'driven-'));
  t.after(() => rmSync(at, { recursive: true, force: true }));
  const held = `import json, resource, sys\nresource.setrlimit(resource.RLIMIT_AS, (400 << 20, 400 << 20))\n${DRIVER.replace(/\n_run\n$/, '\n')}\nended = _run(json.loads(sys.argv[1]), sys.argv[2])\n# Thrown away as a worker is, with nothing of it let go first.\n__import__('os')._exit(ended)\n`;
  // -S: without what a system adds to its own Python, such as one that reports what breaks.
  const { status, stdout, stderr } = spawnSync('python3', ['-S', '-c', held, JSON.stringify(text), TOO_MUCH], { cwd: at, encoding: 'utf8' });
  return { exit: status, output: stdout, errors: stderr };
}

test('a program that takes memory without end is told so after its MemoryError, whether it takes it in large pieces or small', (t) => {
  // In small pieces there may be no room left to write down the line it broke in, and then only that is missing.
  for (const [takes, hasLine] of [['all.append(bytearray(1 << 20))', true], ['all += all or [0]', true], ['all = [all]', false], ['all.append(str(len(all)) * 9)', false]]) {
    const { exit, output, errors } = driven(t, `all = []\nprint("before")\nwhile True:\n    ${takes}\n`);
    assert.deepEqual([exit, output], [1, 'before\n'], `${takes}: ${errors}`);
    if (hasLine) assert.match(errors, /^Traceback \(most recent call last\):\n  File "[^"]*main\.py", line 4, in <module>\n/, takes);
    assert.ok(errors.endsWith(`MemoryError\n${TOO_MUCH}\n`), errors);
    assert.doesNotMatch(errors, /_run|<string>/, 'with no line of what runs it');
  }
});

test('a program that catches its MemoryError goes on, and one that raises it with words of its own is left with those', (t) => {
  const caught = driven(t, 'try:\n    all = bytearray(1 << 30)\nexcept MemoryError:\n    print("too much")\nprint("on")\n');
  assert.deepEqual(caught, { exit: 0, output: 'too much\non\n', errors: '' });
  const own = driven(t, 'raise MemoryError("the pool is full")\n');
  assert.equal(own.exit, 1);
  assert.match(own.errors, /\nMemoryError: the pool is full\n$/);
});

test('a program without end is stopped once its time is over, with what it had printed, and the next one runs', async (t) => {
  const python = pythons(filesIn(standIn(t), OURS), { seconds: 1, most: 1 });
  const [came, after] = await Promise.all([python.run('print("before"); for (;;);'), python.run('print("after")')]);
  assert.deepEqual([came.output, came.exit, came.stopped], ['before\n', null, 'It ran longer than 1 seconds.']);
  assert.equal(after.output, 'after\n');
});

test('what is printed goes on as it comes at first, then in lumps, and past the most that is kept it is cut, and said to be', () => {
  const sent = [];
  const { write, flush } = gathering((one) => sent.push(one), { most: 12, first: 2, lump: 4 });
  for (const text of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) write('output', text);
  assert.deepEqual(sent, [{ output: 'a' }, { output: 'b' }, { output: 'cdef' }]);
  write('errors', 'why');
  flush();
  assert.deepEqual(sent.slice(3), [{ output: 'g' }, { errors: 'why' }]);
  write('output', '123456789');
  write('output', 'more');
  flush();
  assert.deepEqual(sent.slice(5), [{ cut: true }, { output: '12345' }]);
});

test('a file of the page’s Python that is missing or differs is said by its name before Python starts, and so is a Python that does not start', async (t) => {
  const at = standIn(t, ['pyodide.asm.wasm']);
  const folder = course(at, 'print("right")');
  const here = checkout(t);
  const missing = await checked(here, '--page', at, folder);
  assert.deepEqual([missing.status, missing.lines], [2, ['']]);
  assert.match(missing.errors, /^Python in the page is not started from .+: pyodide\.asm\.wasm is missing, and 19 bytes with the SHA-256 [0-9a-f]{64} were expected\. Put the files of .+ there, all 4\.\n$/);
  // One letter other, and so of the same size.
  const other = 'of pyodide.asm.wasn';
  writeFileSync(join(at, 'pyodide.asm.wasm'), other);
  const differs = await checked(here, '--page', at, folder);
  assert.deepEqual([differs.status, differs.lines], [2, ['']]);
  assert.match(differs.errors, /: pyodide\.asm\.wasm has the SHA-256 [0-9a-f]{64}, and [0-9a-f]{64} was expected\. /);
  // The very files its runner.toml names, which do not start.
  const broken = await checked(checkout(t, { ...STAND_IN, 'pyodide.asm.wasm': other }), '--page', at, folder);
  assert.deepEqual([broken.status, broken.errors], [2, 'Python did not start: it was given another pyodide.asm.wasm\n']);
});

test('with --page the check runs a lesson in Python as the page does, and warns of an answer that takes over five seconds', async (t) => {
  const at = standIn(t);
  const here = checkout(t);
  const quick = await checked(here, '--page', at, course(at, 'print("right")'));
  assert.deepEqual([quick.status, quick.errors, quick.lines.length], [0, '', 2]);
  assert.match(quick.lines[0], /^In the page, by Python 3\.0\.0 of Pyodide 0\.0\.1, told of 48 KB of stack: 1 of 1 answers right, all of it in [\d.]+ s\. The slowest: w1-a: its answer 0\.\d s\.$/);
  const slow = await checked(here, course(at, 'const from = performance.now(); while (performance.now() < from + 5100); print("right")'), '--page', at);
  assert.equal(slow.status, 0);
  assert.match(slow.lines[0], /^warning: w1-a: its answer took 5\.\d s in the page, and over 5\.0 s is too near the 10 s there are: make it do less$/);
  // Without it nothing of the page is said, and the computer's own Python runs the lesson.
  const without = await checked(here, course(at, 'print("right")'));
  assert.deepEqual([without.status, without.lines.length], [0, 1]);
  assert.match(without.lines[0], /^1 lessons in 1 parts, 0 wrong\. The slowest: /);
});

const CORE = join(ROOT, 'dist/pyodide');
const skip = FILES.every((name) => existsSync(join(CORE, name))) ? false : 'the four files of Pyodide are in no repository, and are not in dist/pyodide/ here';
/** Python itself, told of `stack`: its own number unless another is said. `seconds` is how long a program may take, where not the ten it has. */
const real = (stack, seconds) => pythons(filesIn(CORE), { most: 4, ...(stack === undefined ? {} : { stack }), ...(seconds === undefined ? {} : { seconds }) });

test('the answer that lets go of a chain of 20,000 breaks Python where it believes in its own 10 MB, and is right where it is told its stack', { skip }, async () => {
  const walkers = partsIn([join(ROOT, 'courses/1-dsa')]).flatMap(({ part }) => part.lessons).find((one) => one.id === 'dsa3-walkers').steps[1];
  assert.equal(walkers.file, 'both_ways.py');
  const answered = async (stack) => {
    const { text, said } = prepared(walkers.answer, walkers, true);
    return answerOf(walkers, said(await real(stack).run(text)));
  };
  const [own, told] = await Promise.all([answered(null), answered()]);
  assert.deepEqual([own.right, told.right], [false, true]);
  assert.match(own.says, /This went deeper than the page can go/);
});

test('a chain of 200,000 is let go, and lru_cache and __repr__ without end say RecursionError, as on the computer', { skip }, async () => {
  const python = real();
  const [chain, cached, shown] = await Promise.all([
    python.run('class Node:\n    def __init__(self, next):\n        self.next = next\nfirst = None\nfor _ in range(200_000):\n    first = Node(first)\nfirst = None\nprint("gone")\n'),
    python.run('from functools import lru_cache\n@lru_cache(None)\ndef down(n):\n    return down(n + 1)\ndown(0)\n'),
    python.run('class Me:\n    def __repr__(self):\n        return repr(self)\nprint(Me())\n'),
  ]);
  assert.deepEqual([chain.output, chain.errors, chain.exit], ['gone\n', '', 0]);
  for (const one of [cached, shown]) {
    assert.equal(one.exit, 1);
    assert.match(one.errors, /^RecursionError: /m);
  }
});

test('lists nested 200,000 deep go deeper than the page can where they are let go, which is said, and the next program runs; shown or compared they are a RecursionError', { skip }, async () => {
  const python = real();
  const nested = (then) => python.run(`all = []\nfor _ in range(200_000):\n    all = [all]\nprint("before")\n${then}\nprint("after")\n`);
  const [gone, shown, compared] = await Promise.all([nested('all = None'), nested('repr(all)'), nested('all == [all]')]);
  // What it had printed is all there is of its output, and no word of Pyodide's own about where it broke.
  assert.deepEqual([gone.output, gone.errors, gone.exit, gone.stopped], ['before\n', `${TOO_DEEP}\n`, 1, null]);
  for (const one of [shown, compared]) {
    assert.deepEqual([one.output, one.exit], ['before\n', 1]);
    assert.match(one.errors, /^RecursionError: /m);
  }
  // A program that prints such words itself, and does not break, loses none of them.
  assert.equal((await python.run('print("Stack (most recent call first):")\nprint("fine")')).output, 'Stack (most recent call first):\nfine\n');
});

test('a program without end is stopped after ten seconds, and the next one runs', { skip }, async () => {
  const python = real();
  const came = await python.run('print("before")\nwhile True:\n    pass\n');
  assert.deepEqual([came.output, came.exit, came.stopped], ['before\n', null, 'It ran longer than 10 seconds.']);
  assert.ok(came.ms >= 10_000 && came.ms < 13_000, `${came.ms} ms`);
  assert.equal((await python.run('print("fine")')).output, 'fine\n');
});

test('Python says MemoryError at the most it may take, with what that means, and the next program runs; one that catches it goes on', { skip }, async () => {
  // It is about memory, not time: filling it takes seconds, and on a busy computer more than the ten there are.
  const python = real(undefined, 120);
  const [pieces, chain, caught] = await Promise.all([
    python.run('all = []\nprint("before")\nwhile True:\n    all.append(bytearray(1 << 20))\n'),
    python.run('class Node:\n    def __init__(self, next):\n        self.next = next\nfirst = None\nprint("before")\nwhile True:\n    first = Node(first)\n'),
    python.run('all = []\ntry:\n    while True:\n        all.append(bytearray(1 << 20))\nexcept MemoryError:\n    print(300 < len(all) < 512)\nall = None\nprint("on")\n'),
  ]);
  for (const one of [pieces, chain]) {
    assert.deepEqual([one.output, one.exit, one.stopped], ['before\n', 1, null], one.errors);
    assert.ok(one.errors.endsWith(`${TOO_MUCH}\n`), one.errors);
  }
  assert.match(pieces.errors, /^MemoryError$/m);
  assert.deepEqual([caught.output, caught.errors, caught.exit], ['True\non\n', '', 0]);
  assert.equal((await python.run('print("fine")')).output, 'fine\n');
});

/** The files runner.toml names, each with its size and sum. */
const written = () => [...readFileSync(join(ROOT, 'runners/python/runner.toml'), 'utf8').matchAll(/^name = "(.+)"\nsize = (\d+)\nsha256 = "([0-9a-f]{64})"$/gm)].map(([, name, size, sum]) => [name, Number(size), sum]);

test('the runner’s own page names the four files Python is started from', () => {
  assert.deepEqual(written().map(([name]) => name), FILES);
});

test('the four files are those the runner’s page names, by their sizes and sums', { skip }, () => {
  const files = filesIn(CORE);
  assert.deepEqual(FILES.map((name) => [name, files[name].length, createHash('sha256').update(files[name]).digest('hex')]), written());
});

test('a program ends as python3 ends it: an error by its own lines, a number of its own, and nothing more to read', { skip }, async () => {
  const python = real();
  const [broke, left, unread, words] = await Promise.all([
    python.run('def f():\n    return 1 / 0\nf()\n'),
    python.run('import sys\nprint(__name__)\nsys.exit(3)\n'),
    python.run('input()\n'),
    python.run('x = = 1\n'),
  ]);
  assert.equal(broke.exit, 1);
  assert.match(broke.errors, /^Traceback \(most recent call last\):\n  File "[^"]*main\.py", line 3, in <module>\n    f\(\)\n[\s\S]*ZeroDivisionError: division by zero\n$/);
  assert.deepEqual([left.output, left.exit], ['__main__\n', 3]);
  assert.match(unread.errors, /^EOFError/m);
  assert.match(words.errors, /^  File "[^"]*main\.py", line 1\n[\s\S]*SyntaxError: invalid syntax\n$/);
});
