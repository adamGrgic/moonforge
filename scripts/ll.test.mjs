// The interpreter of LLVM's language (courses/stands/ll.head) on harder programs than the lessons', and on mistakes: each says its line and
// what is wrong.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { filesIn, pythons } from '../runners/python/node.mjs';
import { DRIVER, FILES } from '../runners/python/python.mjs';
import { standsOf } from '../src/course/packs.ts';
import { answerOf, readOutput, stepsOf, STOPPED, stoodIn } from '../src/program.ts';
import { Programs, went } from '../src/programs.ts';
import { partsIn, standsIn } from './courses.mjs';

const part = (name) => readFileSync(new URL(`../courses/stands/ll.${name}`, import.meta.url), 'utf8');
const [head, foot] = [part('head').trimEnd(), part('foot')];
const run = (code) => {
  const { stdout, stderr } = spawnSync('python3', ['-'], { input: `${head}\n${code}\n${foot}`, encoding: 'utf8' });
  const lines = stdout.split('\n');
  return { out: lines.filter((one) => !one.startsWith('@step')).join('\n').trim(), err: stderr.trim(), steps: lines.filter((one) => one.startsWith('@step')) };
};
const is = (what, got, want) => test(what, () => (want instanceof RegExp ? assert.match(got, want) : assert.equal(got, want)));
const f = (body, run_ = 'f(5)') => `; run ${run_}\ndefine i32 @f(i32 %x) {\n${body}\n}`;
is('words, a table of numbers and printf', run(`@hi = private unnamed_addr constant [8 x i8] c"n = %d\\0A\\00", align 1\n@t = global [3 x i32] [i32 4, i32 5, i32 6]\ndeclare i32 @printf(ptr, ...)\ndefine i32 @main() {\n  %p = getelementptr inbounds [3 x i32], ptr @t, i64 0, i64 2\n  %v = load i32, ptr %p, align 4\n  %c = call i32 (ptr, ...) @printf(ptr @hi, i32 %v)\n  ret i32 0\n}`).out,'n = 6\nmain gives 0');
is('numbers with a point', run(`; run half(3)\ndefine double @half(i32 %n) {\n  %d = sitofp i32 %n to double\n  %h = fmul double %d, 0.5\n  ret double %h\n}`).out,'half(3) = 1.5');
is('i8 goes round', run(`; run f(5)\ndefine i32 @f(i32 %x) {\n  %a = trunc i32 200 to i8\n  %b = sext i8 %a to i32\n  ret i32 %b\n}`).out,'f(5) = -56');
is('dividing goes towards 0', run(f('  %a = sdiv i32 -7, 2\n  %b = srem i32 -7, 2\n  %c = mul i32 %a, 10\n  %d = add i32 %c, %b\n  ret i32 %d')).out,'f(5) = -31');
is('two phis change places at once', run(`; run fib(10)\ndefine i32 @fib(i32 %n) {\nentry:\n  br label %l\nl:\n  %a = phi i32 [ 0, %entry ], [ %b, %l ]\n  %b = phi i32 [ 1, %entry ], [ %s, %l ]\n  %i = phi i32 [ 0, %entry ], [ %j, %l ]\n  %s = add nsw i32 %a, %b\n  %j = add nuw nsw i32 %i, 1\n  %m = icmp ult i32 %j, %n\n  br i1 %m, label %l, label %d\nd:\n  ret i32 %b\n}`).out,'fib(10) = 55');
is('a name twice', run(f('  %a = add i32 %x, 1\n  %a = add i32 %a, 1\n  ret i32 %a')).err,/^line 4: %a is given a value a second time \(first on line 3\)/);
is('a name never made', run(f('  ret i32 %y')).err,/^line 3: %y is never given a value/);
is('a block that does not end', run(f('  %a = add i32 %x, 1')).err,/^line 3: the block entry does not end with br or ret/);
is('a label that is not there', run(f('  br label %z')).err,/^line 3: there is no block called z/);
is('the wrong type', run(f('  %a = icmp eq i32 %x, 1\n  ret i32 %a')).err,/^line 4: %a is i1, and here it is said to be i32/);
is('past the end of a list', run(`; run f([1, 2], 2)\ndefine i32 @f(ptr %p, i32 %k) {\n  %a = getelementptr i32, ptr %p, i32 %k\n  %v = load i32, ptr %a\n  ret i32 %v\n}`).err,/^line 4: it reads outside of its memory, just beside/);
is('a loop without end', run(f('entry:\n  br label %l\nl:\n  br label %l')).err,/never ends\?/);
is('calls without end', run(f('  %a = call i32 @f(i32 %x)\n  ret i32 %a')).err,/calls itself without end/);
is('nothing to run', run('define i32 @g(i32 %x) {\n  ret i32 %x\n}').err,/There is nothing to run/);
is('dividing by nothing', run(f('  %a = sdiv i32 %x, 0\n  ret i32 %a')).err,/^line 3: it divides by 0/);
is('a word it does not know', run(f('  %a = frob i32 %x, 0\n  ret i32 %a')).err,/"frob" is nothing this interpreter knows/);
is('a step says the line and the values, and the first of a run which run it is', run(f('  %a = add i32 %x, 1\n  ret i32 %a')).steps.join('\n'),'@step 3 {"%x": "5", "%a": "6"} f(5)\n@step 4 {"%x": "5", "%a": "6"} gives back 6');

/** The steps of a program as the page reads them. */
const stepsRead = (code) => readOutput(run(code).steps.join('\n')).drawings.flatMap((one) => one.frames);
const TWO = '\ndefine i32 @up(i32 %x) {\n  %a = add i32 %x, 1\n  ret i32 %a\n}\n';
const DOWN = 'define i32 @down(i32 %n) {\nentry:\n  br label %l\nl:\n  %i = phi i32 [ %n, %entry ], [ %j, %l ]\n  %j = sub i32 %i, 1\n  %m = icmp sgt i32 %j, 0\n  br i1 %m, label %l, label %d\nd:\n  ret i32 %j\n}';
test('the steps of every run are said, one run after another in the order of the lines, and each run’s first says which it is', () => {
  const code = `; run up(1)\n; run up(2)${TWO}; run down(2)\n; run down(1)\n${DOWN}`;
  const steps = stepsRead(code);
  assert.deepEqual(steps.map(({ line, says }) => [line, says]).filter(([, says]) => /^\w+\(/.test(says)), [[4, 'up(1)'], [4, 'up(2)'], [11, 'down(2): on to l'], [11, 'down(1): on to l']]);
  assert.equal(steps.filter(({ says }) => says.startsWith('gives back')).length, 4, 'each is gone through to its end');
  assert.equal(steps.some(({ says }) => /left out|From here on/.test(says)), false);
  assert.equal(run(code).out, 'up(1) = 2\nup(2) = 3\ndown(2) = 0\ndown(1) = 0');
});
test('where the steps are too many each run has its share, the later ones what is left of it, and what is left out is said in the steps', () => {
  const steps = stepsRead(`; run down(1000)\n${DOWN}\n; run down(9)\n; run up(1)${TWO}`);
  const says = steps.map((one) => one.says);
  const [long, short, last] = ['down(1000): on to l', 'down(9): on to l', 'up(1)'].map((one) => says.indexOf(one));
  assert.ok(long === 0 && short > 100 && last > short, 'all three are there');
  assert.match(says[short - 2], /(^|\. )From here on only the last step of down\(1000\) is shown$/);
  // Its steps: one to begin, four each time round, and the last.
  assert.equal(says[short - 1], `gives back 0. ${1 + 4 * 1000 + 1 - short} steps before this one are left out`);
  assert.equal(says.filter((one) => /left out|From here on/.test(one)).length, 2, 'and nothing of the two that are whole');
  assert.ok(steps.length < 600, 'no more than the page keeps (src/program.ts)');
  // Long steps are fewer: what a run gives stands after them, and is not to be cut off with what is printed past 64 KiB.
  const names = Array.from({ length: 60 }, (_, at) => `  %name.${at} = add i32 %x, ${at}`).join('\n');
  const wide = run(`; run f(1)\n; run f(2)\n; run g(3)\ndefine i32 @f(i32 %x) {\n${names}\n  ret i32 %x\n}\ndefine i32 @g(i32 %x) {\n  %a = call i32 @f(i32 %x)\n${names.replaceAll('%name', '%more')}\n  ret i32 %a\n}`);
  assert.ok(wide.steps.join('\n').length < 60_000 && wide.steps.length > 60);
  assert.equal(wide.out, 'f(1) = 1\nf(2) = 2\ng(3) = 3');
  // Of more runs than there are steps, those that come too late are said to be left out.
  const many = stepsRead(`${'; run up(1)\n'.repeat(500)}${TWO}`);
  assert.ok(many.length < 600);
  const { length } = many.filter((one) => one.says === 'up(1)');
  assert.ok(length > 100);
  assert.equal(many.at(-1).says, `The steps of up(1) and of the ${500 - length - 1} runs after it are left out: there are too many`);
});
test('no step is said in the middle of a line that a program prints, in any of its runs, also where it breaks after it', () => {
  const says = (end) => `@w = constant [4 x i8] c"%d \\00"\n; run f(1)\n; run f(2)\ndefine i32 @f(i32 %x) {\n  %a = call i32 @printf(ptr @w, i32 %x)\n  %b = call i32 @printf(ptr @w, i32 %a)\n${end}\n  ret i32 %b\n}`;
  const { out, steps } = run(says(''));
  assert.deepEqual([out, steps.length], ['1 2 f(1) = 2\n2 2 f(2) = 2', 6]);
  const broken = run(says('  %c = sdiv i32 %a, 0'));
  assert.deepEqual([broken.out, broken.err], ['1 2', 'line 7: it divides by 0']);
});
test('a program with main alone goes through main', () => {
  assert.deepEqual(stepsRead('define i32 @main() {\n  ret i32 0\n}').map((one) => one.says), ['main: gives back 0']);
});

// The same interpreter as the page runs it, on the Python carried (docs/one-download.md, "LLVM's language"): the programs of a project with
// the stand-in as the courses bring it, and in the frame's place the computer's own Python, run by the very words that run one in the page.
// The four files of Pyodide are in no repository: where they are in dist/pyodide/, the lessons are run by them too.

const ROOT = join(import.meta.dirname, '..');
const STANDS = standsOf(standsIn([join(ROOT, 'courses')]));
const LESSONS = partsIn([join(ROOT, 'courses/7-llvm')]).flatMap(({ part: { lessons } }) => lessons).filter(({ file }) => file.endsWith('.ll'));
/** Every program of the seven lessons: each as it begins, and its answer. */
const PROGRAMS = LESSONS.flatMap((one) => [one, ...(one.steps ?? [])].flatMap((each, at) => ['start', 'answer'].map((which) => ({ says: `${one.id}, ${at + 1}, its ${which}`, code: each[which], isAnswer: which === 'answer', lab: each }))));

/** Python as the page has it: a program's whole text, and what ends it before its time. `heard` is told each time it prints. */
const python = (text, stop, heard = () => {}) =>
  new Promise((done) => {
    const at = mkdtempSync(join(tmpdir(), 'll-'));
    const began = performance.now();
    writeFileSync(join(at, 'text'), text);
    const child = spawn('python3', ['-S', '-c', `import sys\n${DRIVER.replace(/\n_run\n$/, '\n')}\nsys.exit(_run(open('text', encoding='utf-8').read(), ''))\n`], { cwd: at, stdio: ['ignore', 'pipe', 'pipe'] });
    const came = { stage: 'run', output: '', errors: '', exit: null, ms: 0, stopped: null, by: { name: 'Python', where: 'page' } };
    child.stdout.setEncoding('utf8').on('data', (one) => ((came.output += one), heard()));
    child.stderr.setEncoding('utf8').on('data', (one) => (came.errors += one));
    stop?.addEventListener('abort', () => ((came.stopped = STOPPED), child.kill('SIGKILL')));
    child.on('close', (exit) => (rmSync(at, { recursive: true, force: true }), done({ ...came, exit, ms: performance.now() - began })));
  });
/** The programs of a project in a build that was given Python, on a computer with nothing installed. Whoever is asked anything fails the test. */
function inPage(runs = python) {
  const programs = new Programs(() => {}, () => () => {});
  const held = new Map();
  programs.enter({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
  [programs.stands, programs.here] = [STANDS, { python: runs }];
  programs.runner = { ready: () => Promise.resolve(false), ask: () => assert.fail('somebody was asked'), send: () => assert.fail('it was sent to the computer') };
  return { programs, run: (code) => programs.run({ id: 'l', name: 'l.ll' }, code) };
}
/** What the computer prints of a program, by the stand-in as it runs there. */
const onComputer = (code) => {
  const { stdout, stderr, status } = spawnSync('python3', ['-'], { input: stoodIn(code, 'l.ll', STANDS.ll), encoding: 'utf8' });
  return [stdout, stderr, status];
};
const said = ({ output, errors, exit }) => [output, errors, exit];

test('there are seven lessons in the language of LLVM, and each has an answer', () => {
  assert.equal(LESSONS.length, 7);
  assert.ok(PROGRAMS.every(({ code, lab }) => code && lab.file.endsWith('.ll')));
});

test('every lesson’s programs print the same in the page as on the computer, to the letter, and every answer is right', async (t) => {
  let [slowest, most] = [[0, ''], 0];
  for (const { says, code, isAnswer, lab } of PROGRAMS) {
    const came = await inPage().run(code);
    assert.deepEqual(said(came), onComputer(code), says);
    if (!isAnswer) continue;
    assert.equal(answerOf(lab, came).right, true, says);
    assert.ok(stepsOf(readOutput(came.output).drawings) > 0, `${says}: it has steps to play`);
    // Every one of its `; run` lines is gone through from its first step, the function the lesson asks for among them.
    const firsts = readOutput(came.output).drawings.flatMap((one) => one.frames ?? []).map((one) => one.says);
    for (const [, called] of code.matchAll(/^; run (.+)$/gm)) assert.ok(firsts.some((one) => one === called || one.startsWith(`${called}: `)), `${says}: the steps of ${called}`);
    most = Math.max(most, came.output.length);
    if (came.ms > slowest[0]) slowest = [came.ms, says];
  }
  t.diagnostic(`the slowest: ${slowest[1]}, ${Math.round(slowest[0])} ms; the most printed: ${most} letters`);
});

const THIRD = '; run f(5)\ndefine i32 @f(i32 %x) {\n  %a = add i32 %y, 1\n  ret i32 %a\n}';
test('a mistake on the third line is said with that line and marked there, and the line over it says what ran it', async () => {
  const { programs, run } = inPage();
  assert.deepEqual(said(await run(THIRD)), ['', 'line 3: %y is never given a value\n', 1]);
  assert.deepEqual(programs.wrongIn('l', THIRD), [{ line: 3, says: '%y is never given a value' }]);
  assert.match(went(programs.of('l')), /^It broke in .+, in the page, step by step, by a small interpreter of Moonforge’s in Python, which stands in for LLVM’s own tools\.$/);
});

test('a line the interpreter was not ready for is said as the program’s own line, and no line of the interpreter is shown', async () => {
  const f = (...body) => `; run f(5)\ndefine i32 @f(i32 %x) {\n${body.join('\n')}\n}`;
  for (const [what, code, line] of [
    ['half a comparison', f('  %a = icmp eq i32 %x', '  ret i32 %x'), 3],
    ['a load from nowhere', f('  %a = load i32', '  ret i32 %x'), 3],
    ['a place for nothing', f('  %a = add i32 %x, 1', '  %p = alloca void', '  ret i32 %x'), 4],
    ['a name and nothing after it, before another block', f('  %b = add i32 %x, 1', '  %a =', 'next:', '  ret i32 %x'), 4],
    ['a branch to nowhere, after a line that is right', f('  %b = add i32 %x, 1', '  br'), 4],
    ['half a store', f('  %p = alloca i32', '  store i32 %x', '  ret i32 %x'), 4],
    ['a mistake in a function that another calls', `${f('  %a = call i32 @g(i32 %x)', '  ret i32 %a')}\ndefine i32 @g(i32 %x) {\n  %b = icmp eq i32 %x\n  ret i32 %x\n}`, 7],
    ['a value that is no number', `@t = global i32 1\n@u = global i32 many\n${f('  ret i32 %x')}`, 2],
    ['words with nothing to put in them', `@w = constant [3 x i8] c"%d\\00"\ndefine i32 @main() {\n  %n = call i32 @printf(ptr @w)\n  ret i32 0\n}`, 3],
    ['a number too large for its type', f('  %d = fptrunc double 1.0e300 to float', '  ret i32 %x'), 3],
  ]) {
    const { programs, run } = inPage();
    const { errors, exit } = await run(code);
    assert.match(onComputer(code)[1], /^Traceback/, `${what}: it is such a one`);
    assert.equal(exit, 1, what);
    assert.match(errors, new RegExp(`^line ${line}: this cannot be run as it is written\\. Look at its types, its values and its commas\\. Python says: .+\\n$`), `${what}: ${errors}`);
    assert.deepEqual(programs.wrongIn('l', code).map((one) => one.line), [line], what);
  }
});

test('a program that goes on without end is ended by Stop, with the steps it had said', async () => {
  let heard;
  const printed = new Promise((done) => (heard = done));
  const { programs, run } = inPage((text, stop) => python(text, stop, heard));
  const going = run('; run f(5)\ndefine i32 @f(i32 %x) {\nentry:\n  br label %l\nl:\n  br label %l\n}');
  await printed;
  assert.equal(programs.stop('l'), true);
  const { stopped, output } = await going;
  assert.equal(stopped, STOPPED);
  assert.match(output, /^@step 4 /);
  assert.equal(programs.stops('l'), false);
});

const CORE = join(ROOT, 'dist/pyodide');
const skip = FILES.every((name) => existsSync(join(CORE, name))) ? false : 'the four files of Pyodide are in no repository, and are not in dist/pyodide/ here';
test('the Python carried prints of every lesson’s programs what the computer’s does, and says a mistake with the same line', { skip }, async (t) => {
  const carried = pythons(filesIn(CORE), { most: 4 });
  const runs = (text) => carried.run(text).then((came) => ({ ...came, by: { name: 'Python', where: 'page' } }));
  let slowest = [0, ''];
  await Promise.all(
    PROGRAMS.map(async ({ says, code, isAnswer, lab }) => {
      const came = await inPage(runs).run(code);
      assert.deepEqual(said(came), onComputer(code), says);
      if (isAnswer) assert.equal(answerOf(lab, came).right, true, says);
      if (came.ms > slowest[0]) slowest = [came.ms, says];
    }),
  );
  t.diagnostic(`the slowest: ${slowest[1]}, ${Math.round(slowest[0])} ms`);
  assert.deepEqual(said(await inPage(runs).run(THIRD)), ['', 'line 3: %y is never given a value\n', 1]);
});
