import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { lessonOf } from './lessons.ts';
import type { ProgramLab } from './labs.ts';
import type { Came } from './program.ts';
import { answerOf, endingFor, GONE, GONE_TOO, joined, languageNamed, lateSaid, linesOf, MOST_SEEN, placeSaid, prepared, readOutput, seenOf, stepsOf, STOPPED, stoodIn, stopSaid, timeSaid, wrongLines } from './program.ts';
import { standsOf } from './course/packs.ts';
import { FIRST, keptIn } from './places.ts';
import { Programs, went } from './programs.ts';
import { Bench, verdictOf } from './bench.ts';
import { screenOf } from './seen.ts';
import { partOf } from '../scripts/courses.mjs';

const came = (more: Partial<Came> = {}): Came => ({ stage: 'run', output: '', errors: '', exit: 0, ms: 12, stopped: null, ...more });

test('the ending of a file says its language, and a language named in an answer its ending', () => {
  assert.deepEqual(['a.py', 'b.cpp', 'c.rs', 'd.go', 'no ending'].map((one) => languageNamed(one).id), ['python', 'cpp', 'rust', 'go', 'python']);
  assert.deepEqual(['python', 'c++', 'C', 'rs', 'cobol', 'constructor'].map(endingFor), ['py', 'cpp', 'c', 'rs', null, null]);
});

test('a line with a mark is drawn, and any other is words', () => {
  const read = readOutput('hello\n@line loss 1 0.5\n@line loss 2 0.25\n@bars list [3, 1] 0\n@bars list [1, 3] 1\n@grid w [[1, 2], [3, 4]]\n@ok one\n@no two: 3\nbye\n');
  assert.equal(read.words, 'hello\nbye');
  assert.deepEqual(read.cases, [{ ok: true, says: 'one' }, { ok: false, says: 'two: 3' }]);
  assert.deepEqual(read.drawings.map((one) => [one.kind, one.name]), [['chart', 'loss'], ['bars', 'list'], ['grid', 'w']]);
  assert.equal(stepsOf(read.drawings), 1);
});

test('what cannot be drawn is words, and nothing it says is lost', () => {
  for (const line of ['@line loss nan 1', '@bars list [1, "a"]', '@bars list [', '@grid g [[], []]', '@dot', '@someone hello', '@liner a 1 2']) assert.equal(readOutput(line).words, line);
});

/** A table of so many rows and so many across, and a row of so many bars, as a program prints them. */
const gridOf = (name: string, down: number, across: number): string => `@grid ${name} ${JSON.stringify(Array.from({ length: down }, () => Array.from({ length: across }, () => 1)))}`;
const barsOf = (name: string, many: number): string => `@bars ${name} ${JSON.stringify(Array.from({ length: many }, (_, at) => at))}`;

test('a picture too large to draw is told in a sentence where its line stood, and what is printed after it is seen', () => {
  const grid = readOutput(`4 islands\n${gridOf('left', 200, 200)}\n1 island on the large map\n`);
  assert.equal(grid.words, '4 islands\nA grid "left" of 200 rows by 200 is too large to draw. The most is 128 rows by 512.\n1 island on the large map');
  assert.deepEqual(grid.drawings, []);
  assert.deepEqual(seenOf(grid.words), { text: grid.words, of: null });
  const bars = readOutput(`before\n${barsOf('list', 513)} 3 4\nafter`);
  assert.equal(bars.words, 'before\nA row of 513 bars, "list", is too long to draw. The most is 512.\nafter');
  assert.deepEqual(bars.drawings, []);
  assert.deepEqual(seenOf(bars.words), { text: bars.words, of: null });
});

test('a picture too large says its own size, by its longest row where they differ', () => {
  const said = (line: string) => readOutput(line).words;
  assert.match(said(gridOf('g', 129, 2)), /^A grid "g" of 129 rows by 2 is too large/);
  assert.match(said(gridOf('g', 3, 513)), /^A grid "g" of 3 rows by 513 is too large/);
  assert.match(said(gridOf('g', 1, 513)), /^A grid "g" of 1 row by 513 is too large/);
  assert.match(said(`@grid g ${JSON.stringify([[1], Array(600).fill(0), [1, 2]])}`), /^A grid "g" of 3 rows by 600 is too large/);
  assert.match(said(gridOf('g', 200_000, 1)), /^A grid "g" of 200,000 rows by 1 is too large/);
});

test('a picture too large is told once for each name in a run, with the size of the first', () => {
  const loop = (...names: string[]) => Array.from({ length: 100 }, (_, at) => names.map((name) => gridOf(name, 129 + at, 2)).join('\n')).join('\n');
  const [a, b] = ['a', 'b'].map((name) => readOutput(gridOf(name, 129, 2)).words);
  assert.equal(readOutput(loop('a')).words, a);
  assert.equal(readOutput(loop('a', 'b')).words, `${a}\n${b}`);
  assert.match(`${a}\n${b}`, /^A grid "a" of 129 rows .*\nA grid "b" of 129 rows .*$/);
  const mixed = readOutput([gridOf('a', 2, 2), gridOf('a', 200, 200), gridOf('a', 3, 3)].join('\n'));
  assert.equal(stepsOf(mixed.drawings), 1, 'those of the name that can be drawn still are');
  assert.match(mixed.words, /^A grid "a" of 200 rows by 200 .*$/);
});

test('the largest picture there may be is drawn, and one too large still leaves words, by which the check of the courses finds it', () => {
  for (const line of [gridOf('g', 128, 512), barsOf('b', 512)]) assert.deepEqual([readOutput(line).words, readOutput(line).drawings.length], ['', 1]);
  for (const line of [gridOf('g', 129, 512), gridOf('g', 128, 513), barsOf('b', 513)]) assert.ok(readOutput(line).words && !readOutput(line).drawings.length);
});

test('a line that is written wrong stays words letter for letter, however large it is', () => {
  const long = JSON.stringify(Array(600).fill(1));
  for (const line of [`@bars list ${long.slice(0, -1)}`, `@bars list ${long.replace('1', '"a"')}`, `@bars list ${long} x`, `@grid g ${long}`, `@grid g [${long}, []]`, `@grid g [${long}, ["a"]]`, '@grid g []', '@bars list []']) assert.equal(readOutput(line).words, line);
});

test('lines of one chart share what is along the bottom, with a gap where one has nothing', () => {
  const [chart] = readOutput('@line c/a 1 10\n@line c/b 2 20\n@line c/a 3 30').drawings;
  assert.deepEqual(chart?.kind === 'chart' && linesOf(chart), { labels: ['1', '2', '3'], series: [{ name: 'a', values: [10, null, 30] }, { name: 'b', values: [null, 20, null] }] });
});

test('after the checks begin, a picture the program drew gets no more steps, so that the last is its own', () => {
  const lists = { grid: ['[[1, 2, 3]]', '[[4, 5, 6]]', '[[7]]', '[[8]]'], bars: ['[1, 2, 3]', '[4, 5, 6]', '[7]', '[8]'] };
  for (const [mark, [one, two, three, four]] of Object.entries(lists)) {
    const own = `@${mark} map ${one}\n@${mark} map ${two} 1`;
    const { drawings } = readOutput(`${own}\n@checks\n@${mark} map ${three}\n@ok a\n@${mark} map ${four}\n@ok b\n`);
    assert.deepEqual(drawings, readOutput(own).drawings);
    assert.equal(stepsOf(drawings), 1);
  }
});

test('after the checks begin, a chart the program drew gets no more points and no more series', () => {
  const own = '@line loss 0 5\n@line loss 1 3\n@line loss 2 1';
  const { drawings } = readOutput(`${own}\n@checks\n@line loss 0 9\n@line loss 1 9\n@line loss/other 0 4\n@dot loss 3 3\n@ok a`);
  assert.deepEqual(drawings, readOutput(own).drawings);
  const [chart] = drawings;
  assert.deepEqual(chart?.kind === 'chart' && linesOf(chart), { labels: ['0', '1', '2'], series: [{ name: 'loss', values: [5, 3, 1] }] });
});

test('after the checks begin, the steps of the program get no more', () => {
  const own = '@step 1 {"a": 1} it begins\n@step 2 {"a": 2}';
  assert.deepEqual(readOutput(`${own}\n@checks\n@step 1 {"a": 9}\n@ok a`).drawings, readOutput(own).drawings);
});

test('a picture too large that a check prints is not told of where the program drew that name or was told of it', () => {
  const pairs = [[barsOf('coins', 3), barsOf('coins', 1235)], [barsOf('coins', 600), barsOf('coins', 1235)], [gridOf('map', 2, 2), gridOf('map', 200, 200)]] as const;
  for (const [own, more] of pairs) assert.deepEqual(readOutput(`${own}\n@checks\n${more}\n@ok a`), { ...readOutput(own), cases: [{ ok: true, says: 'a' }] });
  // Nor is a small one of a check drawn where the learner's own was too large: it would pass for theirs.
  assert.deepEqual(readOutput(`${gridOf('map', 200, 200)}\n@checks\n${gridOf('map', 2, 2)}`), readOutput(gridOf('map', 200, 200)));
});

test('a picture that only the checks print is drawn, or told of where it is too large', () => {
  const theirs = `${gridOf('map', 2, 2)}\n${gridOf('map', 3, 3)}\n@line loss 0 1\n@line loss 1 2\n@step 1 {"a": 1}\n@step 2 {"a": 2}\n${barsOf('coins', 600)}`;
  assert.deepEqual(readOutput(`@checks\n${theirs}`), readOutput(theirs));
  assert.equal(readOutput(theirs).drawings.length, 3);
  // One of another kind is another picture, also under a name the program used.
  assert.deepEqual(readOutput(`${barsOf('map', 3)}\n@checks\n${gridOf('map', 2, 2)}`).drawings.map((one) => one.kind), ['bars', 'grid']);
});

test('where the checks begin is seen nowhere, and the words, the checks and the results are as they were', () => {
  const [own, theirs] = ['hello\n@bars a [1]\n', 'looking for it\n@bars b [2]\n@ok a\n@no b. Not yet.\n@bars a [1, "x"]\n@result {"bad":1}\nbye\n'];
  const read = readOutput(`${own}@checks\n${theirs}`);
  assert.deepEqual(read, readOutput(own + theirs));
  assert.doesNotMatch(JSON.stringify(read), /@checks/);
  assert.deepEqual(readOutput(`${own}@checks\r\n${theirs}`), read, 'also where a line ends as on Windows');
  assert.deepEqual(readOutput(`${own}@checks`), readOutput(own), 'also where nothing comes after it');
  // A program may stop in the middle of a line, and the mark is then at the end of its words. They are a line of their own.
  assert.deepEqual(readOutput(`${own}so far@checks\n${theirs}`), readOutput(`${own}so far\n${theirs}`));
  assert.deepEqual(readOutput(`${own}so far@checks`), readOutput(`${own}so far`));
  assert.deepEqual(readOutput('@bars a [1]@checks\n@ok one'), readOutput('@bars a [1]\n@ok one'), 'a picture there is drawn, as after Run');
});

test('a check counts also where what was printed before it did not end its line', () => {
  const lab = { tests: 'check()', done: 'Well done.' };
  const answer = (output: string) => answerOf(lab, came({ output }));
  const wrong = { right: false, says: 'the first. It gave 1, and should give 2. 1 of 2 are right.' };
  assert.deepEqual(answer('1 2 3 @checks\n@no the first. It gave 1, and should give 2\n@ok the second\n'), wrong);
  assert.equal(answer('1 2 3 @checks\n@ok the first\n@checked\n').right, true);
  assert.equal(answer('1 2 3 @checks\n@ok the first\n4 5 @checked\n').right, true, 'and so does the mark after the last');
  assert.deepEqual(answer('@checks\n4 5 @no the first. It gave 1, and should give 2\n@ok the second\n'), wrong);
  assert.deepEqual(answer('@checks\n4 5@no the first. It gave 1, and should give 2\n@ok the second\n'), wrong, 'also with no space between');
  assert.deepEqual(readOutput('@checks\n4 5 @no one\n6'), { words: '4 5 \n6', drawings: [], cases: [{ ok: false, says: 'one' }], results: [] });
});

test('what a check hands over or draws counts also in the middle of a line', () => {
  for (const output of ['1 2 @checks\n@result {"bad":1}', '@checks\n1 2 @result {"bad":1}']) assert.deepEqual(readOutput(output), { words: '1 2 ', drawings: [], cases: [], results: ['{"bad":1}'] });
  const read = readOutput('@checks\n@bars a [1]@ok one\n@bars a [2] @no two');
  assert.deepEqual([read.words, read.cases], ['', [{ ok: true, says: 'one' }, { ok: false, says: 'two' }]]);
  assert.deepEqual(read.drawings, readOutput('@bars a [1]\n@bars a [2]').drawings);
});

test('the sentence of a check is never cut, and with no mark or before it no line is', () => {
  const says = 'x. It gave "@ok y", and should give "@no z"';
  for (const output of [`@no ${says}`, `@checks\n@no ${says}`, `1 @checks\n@no ${says}`, `@checks\n1 @no ${says}`]) assert.deepEqual(readOutput(output).cases, [{ ok: false, says }], output);
  for (const output of ['1 2 3 @ok one', '1 2 3 @ok one\n@checks']) assert.deepEqual(readOutput(output), { words: '1 2 3 @ok one', drawings: [], cases: [], results: [] });
});

test('a wrong answer in Python is told as wrong also where it, or what a check calls, prints with no line end', () => {
  const lab = { file: 'x.py', tests: 'check("the first", lambda: f(1), 2)\ncheck("the second", lambda: f(1), 1)' };
  for (const code of ['def f(n):\n    return n\nprint(1, end=" ")\n', 'def f(n):\n    print(n, end=" ")\n    return n\n', 'def f(n):\n    print(n, end="")\n    return n\nf(3)\n']) {
    const { stdout } = spawnSync('python3', ['-c', joined(code, lab)], { encoding: 'utf8' });
    assert.deepEqual(answerOf(lab, came({ output: stdout })), { right: false, says: 'the first. It gave 1, and should give 2. 1 of 2 are right.' }, code);
    assert.doesNotMatch(readOutput(stdout).words, /@/);
  }
});

test('the line that says all checks were looked at is seen nowhere, also at the end of a line that was not ended', () => {
  const own = 'hello\n@bars a [1]\n@checks\n';
  for (const theirs of ['@ok a\n@no b. Not yet.\n', '@ok a\nlooking\n', '@ok a\n4 5 ', '@bars b [2]\n@result {"bad":1}\n', '']) {
    const read = readOutput(`${own}${theirs}`);
    for (const end of ['@checked\n', '@checked', '@checked\r\n']) assert.deepEqual(readOutput(`${own}${theirs}${end}`), read, JSON.stringify(theirs + end));
  }
  assert.deepEqual(readOutput(`${own}@bars b [2]@checked\n`), readOutput(`${own}@bars b [2]\n`), 'a picture there is drawn');
  assert.equal(readOutput(`${own}@ok a\n@checked\nbye\n`).words, 'hello\nbye', 'and what is printed after it is words');
  const says = 'x. It gave 1, and should give @checked';
  assert.deepEqual(readOutput(`@checks\n4 @no ${says}\n@checked`).cases, [{ ok: false, says }], 'the sentence of a check is whole');
});

/** What came of a program with its checks after it, run by the computer's own Python, or by the JavaScript that runs these tests. */
const ranWith = (code: string, lab: Pick<ProgramLab, 'file' | 'tests'>): Came => {
  const [by, how] = lab.file.endsWith('.py') ? ['python3', '-c'] : [process.execPath, '-e'];
  const { status, stdout, stderr, error } = spawnSync(by, [how, joined(code, lab)], { encoding: 'utf8' });
  assert.equal(error, undefined, 'python3 runs the Python checks: put it on the PATH and run the tests again');
  return came({ output: stdout, errors: stderr, exit: status });
};

test('an answer that leaves the program before all its checks were looked at is not right, in Python and in JavaScript', () => {
  const python = { file: 'x.py', tests: 'check("one", lambda: f(1), 1)\ncheck("two", lambda: f(2), 3)\ncheck("three", lambda: f(3), 4)', done: 'Well done.' };
  const script = { file: 'x.js', tests: "check('one', () => f(1), 1);\ncheck('two', () => f(2), 3);\ncheck('three', () => f(3), 4);", done: 'Well done.' };
  const asks = 'Does something in it leave the program, as exit() does?';
  const first = { right: false, says: `It ended before the first check was looked at. ${asks}` };
  for (const [lab, leavesAt] of [
    [python, (n: number) => `import sys\ndef f(n):\n    if n == ${n}:\n        sys.exit(0)\n    return n\n`],
    [python, (n: number) => `def f(n):\n    if n == ${n}:\n        exit()\n    return n\n`],
    [script, (n: number) => `const f = (n) => (n === ${n} ? process.exit(0) : n);\n`],
  ] as const) {
    assert.deepEqual(answerOf(lab, ranWith(leavesAt(2), lab)), { right: false, says: `It ended before every check was looked at, after the check “one”. ${asks}` });
    assert.deepEqual(answerOf(lab, ranWith(leavesAt(1), lab)), first);
    assert.deepEqual(answerOf(lab, ranWith(leavesAt(3), lab)), { right: false, says: 'two. It gave 2, and should give 3. 1 of 2 are right.' }, 'a check that is wrong is told, however the run ended after it');
  }
  // These leave before their checks begin.
  assert.deepEqual(answerOf(python, ranWith('def f(n):\n    return n\nexit()\n', python)), first);
  assert.deepEqual(answerOf(script, ranWith('const f = (n) => n;\nprocess.exit(0);\n', script)), first);
});

test('checks that silence what prints and do not give it back are all counted, and still end with the mark', () => {
  const python = { file: 'x.py', tests: 'def quiet():\n    global print\n    print = lambda *_, **__: None\n    return True\ncheck("one", quiet)\ncheck("two", lambda: f(2), 2)', done: 'Well done.' };
  const script = { file: 'x.js', tests: "check('one', () => ((console.log = () => {}), true));\ncheck('two', () => f(2), 2);", done: 'Well done.' };
  const right = { right: true, says: 'Well done.', markdown: true };
  for (const [lab, answer, wrong] of [
    [python, 'def f(n):\n    return n\n', 'def f(n):\n    return 0\n'],
    [script, 'const f = (n) => n;\n', 'const f = (n) => 0;\n'],
  ] as const) {
    const all = ranWith(answer, lab);
    assert.equal(all.output, '@checks\n@ok one\n@ok two\n@checked\n');
    assert.deepEqual(answerOf(lab, all), right);
    assert.deepEqual(answerOf(lab, ranWith(wrong, lab)), { right: false, says: 'two. It gave 0, and should give 2. 1 of 2 are right.' }, 'a wrong one that comes after it is not lost');
  }
  assert.deepEqual(answerOf(python, ranWith('def print(*all):\n    pass\ndef f(n):\n    print(n)\n    return n\n', python)), right, 'a `print` of the learner’s own is theirs alone');
});

/** What the computer keeps of a run: its first 65,536 bytes. */
const keptOf = (whole: Came): Came => {
  const bytes = Buffer.from(whole.output);
  return bytes.length > 65_536 ? { ...whole, output: bytes.subarray(0, 65_536).toString(), cut: true } : whole;
};

test('while its checks run a program prints no picture, so that a right answer that draws much is right, and a wrong one is told which check', () => {
  // Each call from a check would print some 400,000 bytes of bars.
  const python = {
    file: 'x.py',
    tests: 'check("one", lambda: f(1), 1)\ncheck("two", lambda: f(2), 2)\ncheck("three", lambda: f(3), 3)',
    done: 'Well done.',
    right: "str = 1\ndef f(n, times=1000):\n    for at in range(times):\n        print('@bars list', [7] * 130, at)\n    print('looked at', n)\n    return n\nf(0, 3)\n",
    wrong: ['return n\n', 'return 5 if n == 2 else n\n'],
  };
  const script = {
    file: 'x.js',
    tests: "check('one', () => f(1), 1);\ncheck('two', () => f(2), 2);\ncheck('three', () => f(3), 3);",
    done: 'Well done.',
    right: "const f = (n, times = 1000) => {\n  for (let at = 0; at < times; at++) console.log(`@bars list [${Array(130).fill(7)}]`, at);\n  console.log('looked at', n);\n  return n;\n};\nf(0, 3);\n",
    wrong: ['return n;\n', 'return n === 2 ? 5 : n;\n'],
  };
  for (const lab of [python, script]) {
    const all = keptOf(ranWith(lab.right, lab));
    const [own, theirs] = all.output.split('@checks\n') as [string, string];
    assert.ok(Buffer.byteLength(theirs) < 1000, `${lab.file}: ${theirs.length}`);
    assert.ok(theirs.endsWith('@checked\n'));
    assert.deepEqual(answerOf(lab, all), { right: true, says: 'Well done.', markdown: true });
    const alone = readOutput(ranWith(lab.right, { file: lab.file }).output);
    assert.equal(stepsOf(alone.drawings), 2);
    assert.deepEqual([readOutput(own).drawings, readOutput(all.output).drawings], [alone.drawings, alone.drawings], 'what the program itself draws is the same after Run and after Check');
    assert.equal(readOutput(all.output).words, 'looked at 0\nlooked at 1\nlooked at 2\nlooked at 3', 'and its words are printed');
    const [end, other] = lab.wrong as [string, string];
    assert.deepEqual(answerOf(lab, keptOf(ranWith(lab.right.replace(end, other), lab))), { right: false, says: 'two. It gave 5, and should give 2. 2 of 3 are right.' });
  }
});

test('while its checks run every kind of picture is left out, and nothing else that is printed', () => {
  const pictures = ['@line loss 1 2', '@dot loss 1 2', '@bars a [1]', '@grid a [[1]]', '@step 1 {"a": 1}'];
  const words = ['@lines', 'see @bars a [1]', '@result {"bad":1}', '@home', ''];
  const all = JSON.stringify([...pictures, ...words]);
  const python = ranWith('', { file: 'x.py', tests: `import sys\nfor one in ${all}:\n    print(one)\nprint()\nprint(7, 8)\nprint("a", "b", sep="-", end="!\\n")\nprint("@bars a [1]", file=sys.stderr)` });
  assert.equal(python.output, `@checks\n${words.join('\n')}\n\n7 8\na-b!\n@checked\n`);
  assert.equal(python.errors, '@bars a [1]\n', 'what is printed elsewhere is no picture');
  const script = ranWith('', { file: 'x.js', tests: `for (const one of ${all}) console.log(one);\nconsole.log();\nconsole.log(7, 8);` });
  assert.equal(script.output, `@checks\n${words.join('\n')}\n\n7 8\n@checked\n`);
});

test('a piece of a line that was cut is not shown where it begins as a mark does, and a line that is whole is', () => {
  const own = 'hello\n@checks\n@ok one\n';
  const read = readOutput(own);
  for (const piece of ['@', '@chec', '@checke', '@bars list [1, 2', '@grid a [[1, 2], [3']) assert.deepEqual(readOutput(own + piece, true), read, piece);
  assert.deepEqual(readOutput('hello\n@che', true), readOutput('hello'), 'also of the mark before the checks');
  assert.equal(readOutput(`${own}so f`, true).words, 'hello\nso f', 'a piece of words is shown');
  assert.equal(readOutput(`${own}@home\n`, true).words, 'hello\n@home', 'a line that ends was not cut');
  assert.equal(readOutput(`${own}@home\n@checked`, true).words, 'hello\n@home');
  assert.equal(readOutput(`${own}@bars list [1, 2`).words, 'hello\n@bars list [1, 2', 'nor was one where nothing was');
  assert.equal(readOutput(`${own}@bars list [1, 2]`, true).drawings.length, 1, 'a picture that came whole is drawn');
});

test('an answer that printed more than is kept is not right where a check may be among what was cut, and is told to print less', () => {
  const lab = { file: 'x.py', tests: 'check()', done: 'Well done.' };
  const says = 'It printed more than is kept, so not every check could be looked at. Print less, and check it again.';
  const much = '7\n'.repeat(500_000);
  for (const output of [`@checks\n@ok one\n${much}`, `@checks\n${much}`, much]) assert.deepEqual(answerOf(lab, came({ output, cut: true })), { right: false, says });
  assert.equal(answerOf({ file: 'x.c', tests: 'check()' }, came({ output: much, cut: true })).says, says, 'also in a language whose checks print no mark');
  assert.equal(answerOf(lab, came({ output: `@checks\n@ok one\n@no two. Not yet.\n${much}`, cut: true })).says, 'two. 1 of 2 are right.', 'a check that is wrong is told before that');
  assert.equal(answerOf(lab, came({ output: `@checks\n@ok one\n${much}@ok two\n@checked\n` })).right, true, 'much, and less than is kept');
  assert.equal(answerOf(lab, came({ output: '@checks\n@ok one\n@checked\n', errors: much, cut: true })).right, true, 'only the errors were cut');
});

test('an answer whose time was over is asked whether it is too slow, and told how far its checks had come', () => {
  const asks = 'Is there a loop that never ends, or is it too slow for so much?';
  const said = (output: string, isSilent = false) => answerOf({ file: 'x.py', tests: 'check()' }, came({ output, stopped: lateSaid(10, isSilent), exit: null }));
  assert.deepEqual(said('@checks\n@ok one\n@ok eight numbers\n'), { right: false, says: `It was stopped: it ran longer than 10 seconds, after the check “eight numbers”. ${asks}` });
  assert.equal(said('@checks\nlooking\n').says, `It was stopped: it ran longer than 10 seconds, in the first check. ${asks}`);
  assert.equal(said('looking\n').says, `It was stopped: it ran longer than 10 seconds. ${asks}`);
  assert.equal(said('@checks\n@ok one\n@no eight numbers. It gave 1, and should give 2\n').says, 'eight numbers. It gave 1, and should give 2. 1 of 2 are right.');
  assert.equal(said('@checks\n@ok one\n', true).says, `It was stopped: it ran longer than 10 seconds, after the check “one”, and what it ran in no longer answered: it may have taken more memory than the browser gives. ${asks}`);
});

/** What runs a program on the computer says where its time was over, word for word, as it came on 2026-12-27. */
const overOnComputer = (time = '10 seconds'): string => `Stopped after ${time}: that is the most a block may run here, as the package that runs it says (\`limits.seconds\`), or less where the run asked for less.`;
const PAIRS = { file: 'pairs.py', tests: 'check()' };
/** What a lesson says of a program that was too slow on the computer: the line under the code, the answer, and what the agent is told. */
const toldOf = (on: Bench, id: string): [string, string, string] => [went(on.programs.of(id)), answerOf(PAIRS, on.programs.of(id).came!).says, screenOf(on, { open: [], chosen: '', where: '' })];

test('a program whose time was over on the computer is told so in the words of the page, and after which check, also where the run was kept from before', async () => {
  const kept = store();
  const on = new Bench(kept);
  const file = on.tree.add('program', PAIRS.file, null, { text: 'x' });
  on.open(file.id);
  const outcome = came({ output: '@checks\n@ok none\n@ok eight numbers\n', stopped: overOnComputer(), exit: null, ms: 10_100 });
  on.programs.runner = { ready: () => Promise.resolve(true), ask: () => Promise.resolve(true), send: () => Promise.resolve({ run: { outcome } }) };
  await on.runProgram();
  const isTold = ([line, answer, agent]: [string, string, string]) => {
    assert.equal(line, 'Stopped after 10.1 s, on this computer, behind a wall, by Python.');
    assert.equal(answer, 'It was stopped: it ran longer than 10 seconds, after the check “eight numbers”. Is there a loop that never ends, or is it too slow for so much?');
    assert.match(agent, /## Its last run\n\nIt ran longer than 10 seconds\.\n/);
    for (const said of [line, answer, agent]) assert.doesNotMatch(said, /package|limits|a block may/);
  };
  isTold(toldOf(on, file.id));

  // The same run as it was kept before its words were ours.
  const before = new Map([...kept.held].map(([key, value]) => {
    if (!key.includes(`ran.${file.id}`)) return [key, value];
    const ran = JSON.parse(value) as { code: string; came: Came };
    return [key, JSON.stringify({ ...ran, came: { ...ran.came, stopped: overOnComputer() } })];
  }));
  assert.ok([...before.values()].some((one) => one.includes('limits.seconds')), 'it is kept with the sentence it came with');
  const later = new Bench(store(before));
  later.open(file.id);
  isTold(toldOf(later, file.id));
});

test('a time that was over is said with its number, whatever it is, and a stop for another reason keeps its words', () => {
  for (const [time, says] of [['2.5 seconds', 'It ran longer than 2.5 seconds.'], ['1 second', 'It ran longer than 1 second.'], ['1 seconds', 'It ran longer than 1 second.']] as const) {
    const said = timeSaid(came({ output: '@checks\n@ok one\n', stopped: overOnComputer(time), exit: null }));
    assert.equal(said.stopped, says);
    assert.equal(stopSaid(said), '', 'the line under the code says already how long it ran');
    assert.equal(answerOf(PAIRS, said).says, `It was stopped: it ran longer than ${time === '2.5 seconds' ? time : '1 second'}, after the check “one”. Is there a loop that never ends, or is it too slow for so much?`);
  }
  for (const stopped of [null, STOPPED, GONE, GONE_TOO, lateSaid(10), lateSaid(10, true), 'Stopped after 64 MB: that is the most a block may take here.', 'Stopped after 3 seconds: the computer went to sleep.', 'It took more memory than it may have.']) {
    const outcome = came({ stopped, exit: null });
    assert.deepEqual(timeSaid(outcome), outcome, String(stopped));
  }
});

test('a Python program that is ended for its time has handed over what it printed and which checks had come', async () => {
  const lab = { file: 'x.py', tests: 'check("the first", lambda: f(1), 1)\ncheck("the second", lambda: f(2), 2)' };
  const code = 'def f(n):\n    while n > 1:\n        pass\n    return n\nprint("hello")\n';
  // Nothing here has Python hand over each line by itself, as nothing does where a lesson is run.
  // It is ended once its first check has come, and not by the clock: a busy machine may take seconds to begin it.
  const python = spawn('python3', ['-c', joined(code, lab)], { env: { ...process.env, PYTHONUNBUFFERED: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
  const late = setTimeout(() => python.kill('SIGKILL'), 30_000);
  let stdout = '';
  python.stdout.setEncoding('utf8').on('data', (more: string) => {
    stdout += more;
    if (stdout.includes('@ok the first\n')) python.kill('SIGKILL');
  });
  const signal = await new Promise((end) => python.on('close', (_, by) => end(by)));
  clearTimeout(late);
  assert.equal(signal, 'SIGKILL', 'its second check never ends');
  assert.equal(stdout, 'hello\n@checks\n@ok the first\n');
  assert.match(answerOf(lab, timeSaid(came({ output: stdout, stopped: overOnComputer('2 seconds'), exit: null }))).says, /^It was stopped: it ran longer than 2 seconds, after the check “the first”\. /);
});

/** What a Python file is sent as where the computer runs it, by Run, and what is made of what comes back. */
const onComputer = (code: string) => {
  const ready = prepared(code, { file: 'x.py' }, false);
  return ready.there ?? ready;
};
/** What came of a text that is run by the computer's Python, with nothing that has it hand over each line by itself. */
const inPython = (text: string): Came => {
  const { status, stdout, stderr, error } = spawnSync('python3', ['-'], { input: text, env: { ...process.env, PYTHONUNBUFFERED: '' }, encoding: 'utf8', maxBuffer: 1 << 26 });
  assert.equal(error, undefined, 'python3 runs what is sent: put it on the PATH and run the tests again');
  return came({ output: stdout, errors: stderr, exit: status });
};

test('a Python program that is ended after Run has handed over every line it printed, whatever the learner called print or sys', async () => {
  for (const code of [
    'print("hello")\nwhile True:\n    pass\n',
    'def print(*all):\n    __import__("builtins").print("hello")\nsys = None\nprint("not this")\nwhile True:\n    pass\n',
    'import sys\nsys.stdout.write("hello\\n")\nsys = print = "mine"\nwhile True:\n    pass\n',
  ]) {
    // It is ended once its line has come, and not by the clock: a busy machine may take seconds to begin it.
    const python = spawn('python3', ['-c', onComputer(code).text], { env: { ...process.env, PYTHONUNBUFFERED: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
    const late = setTimeout(() => python.kill('SIGKILL'), 30_000);
    let stdout = '';
    python.stdout.setEncoding('utf8').on('data', (more: string) => {
      stdout += more;
      if (stdout.includes('hello\n')) python.kill('SIGKILL');
    });
    await new Promise((end) => python.on('close', end));
    clearTimeout(late);
    assert.equal(stdout, 'hello\n', code);
  }
});

test('a Python program that ends by itself says on the computer what it said before, letter for letter, and an error at the same line', () => {
  for (const code of [
    'print("one")\nprint("two", end="")\n',
    'a = 1\n\nprint(b)\n',
    'print(b)',
    '__import__("json").loads("")\n',
    'def f(n):\n    return n / 0\n\n\nprint("before")\nf(2)\n',
    'a = 1\nb = (2\n',
    'a = 1\nif a:\nprint(a)\n',
    'a = 1\nb = """never\nclosed\n\n\n',
    'a = 1\nb = "\\d"\n1 / 0\n',
    '  a = 1\n',
    'def f(n):\n    print(n)\n    f(n + 1)\n\n\nf(0)\n',
    'print("\\ud800")\n',
    'import sys\nprint("one")\nsys.stdout.close()\nprint("two")\n',
    'for n in range(70000):\n    print(n)\nprint("the last", end="")\n',
    'for n in range(70000):\n    print()\nprint("told", flush=True)\n__import__("os")._exit(0)\n',
    'print(\'  File "mine.txt", line 3\')\n',
    'print(sorted(name for name in globals() if name[1] != "_"))\n',
    // These ask Python for their own lines or words, so they are sent as they are.
    '"""What it does."""\nprint(__doc__)\n',
    'from __future__ import annotations\nprint("one")\n',
    'import sys\nprint(sys._getframe().f_lineno)\n',
    'import traceback\ntry:\n    1 / 0\nexcept ZeroDivisionError:\n    print(traceback.format_exc())\n',
    'import dis\ndis.dis(lambda: 1)\n',
  ]) {
    const { text, said } = onComputer(code);
    assert.deepEqual(said(inPython(text)), inPython(code), code);
  }
});

test('Python on the computer is sent with a line before it, by Run and by Check, and in the page and in any other language as it was', async () => {
  const lab = { file: 'x.py', tests: 'check("one", a, 1)' };
  const code = 'a = 1\nprint(b)\n';
  for (const checked of [false, true]) {
    const { text, there } = prepared(code, lab, checked);
    assert.equal(text, checked ? joined(code, lab) : code, 'what the page is sent');
    assert.equal(there!.text.slice(there!.text.indexOf('\n') + 1), text);
    assert.match(there!.said(inPython(there!.text)).errors, /line 2, in <module>/);
  }
  assert.equal(prepared('let a', { file: 'x.js' }, false).there, undefined);
  // What a lesson is given to work on stands on the same line, so that the learner's lines are where they were.
  const given = { first: 'import json; HALL = json.loads("[1]")', second: '_UNSEEN = __import__("json").loads("[2]")' };
  const [page_, there_] = [prepared(code, lab, true, given), prepared(code, lab, true, given).there!];
  assert.equal(there_.text.split('\n').length, page_.text.split('\n').length);
  assert.deepEqual(there_.said(inPython(there_.text)), page_.said(inPython(page_.text)));
  // A file that belongs to no lesson is sent so too.
  const programs = new Programs(() => {}, () => () => {});
  programs.enter(yesTo('python'));
  const sent: string[] = [];
  const page: string[] = [];
  programs.runner = { ready: () => Promise.resolve(true), ask: () => Promise.resolve(true), send: ({ code: one }) => (sent.push(one), Promise.resolve({ run: { outcome: inPython(one) } })) };
  assert.match((await programs.run({ id: 'f', name: 'f.py' }, code))!.errors, /line 2, in <module>/);
  assert.deepEqual(sent, [onComputer(code).text]);
  programs.here = { python: (one) => (page.push(one), Promise.resolve(came())) };
  await programs.run({ id: 'f', name: 'f.py' }, code);
  assert.deepEqual([page, sent.length], [[code], 1]);
});

test('a Python program that prints a great deal hands over by line only as much as is kept, so that it is not made slow', () => {
  // As it ends, Python is asked whether it still hands over each line.
  const isByLine = (lines: number) => inPython(onComputer(`for n in range(${lines}):\n    print()\nimport sys\nprint(sys.stdout.line_buffering, end="")\n`).text).output.trim();
  assert.deepEqual([1000, 65_000, 66_000].map(isByLine), ['True', 'True', 'False']);
  // Ended with no chance to hand over the rest: all 65,536 lines that are kept had gone.
  const { output } = inPython(onComputer('for n in range(65536):\n    print()\n__import__("os")._exit(0)\n').text);
  assert.ok(output.length >= 65_535, `${output.length} lines`);
});

test('a run with neither mark is judged by the checks that came, and a break, a hand and the browser are told as they were', () => {
  const lab = { file: 'x.py', tests: 'check()', done: 'Well done.' };
  for (const more of [{}, { cut: true }]) assert.equal(answerOf(lab, came({ output: '@ok one\n', ...more })).right, true, 'one kept from before');
  assert.equal(answerOf({ file: 'x.c', tests: 'check()' }, came({ output: 'hello\n' })).says, 'Nothing in it could be looked at.');
  assert.equal(answerOf(lab, came({ output: '@checks\n@ok one\n', exit: 1, errors: 'NameError: no\n' })).says, 'It broke before it ended. NameError: no');
  for (const [stopped, says] of [
    [STOPPED, /^It was stopped before it ended, so there is no answer/],
    [GONE, /^The browser ended it/],
  ] as const) assert.match(answerOf(lab, came({ output: '@checks\n@no one\n', stopped, exit: null })).says, says);
});

test('a program that breaks before its checks says what it said, and a run kept from before is shown as it was', () => {
  const broke = came({ output: 'before\n@bars a [1]\n@bars a [2]\n', exit: 1, errors: 'Traceback:\nNameError: no\n' });
  assert.equal(answerOf({ tests: 'check()' }, broke).says, 'It broke before it ended. NameError: no');
  assert.equal(stepsOf(readOutput(broke.output).drawings), 1);
  assert.equal(stepsOf(readOutput('@bars a [1]\n@bars a [2]\n@ok one\n@bars a [3]\n@ok two').drawings), 2, 'one with no mark has the steps of its checks too');
});

test('Check draws what Run draws, in Python and in JavaScript, whatever the checks call the program with', () => {
  const python = 'def show(row):\n    print("@bars row", row)\n    return len(row)\nshow([1, 2, 3])\nshow([3, 2, 1])\n';
  const script = "const show = (row) => {\n  console.log('@bars row ' + JSON.stringify(row));\n  return row.length;\n};\nshow([1, 2, 3]);\nshow([3, 2, 1]);\n";
  const inScript = (code: string): string => {
    const said: string[] = [];
    runInNewContext(code, { console: { log: (line: string) => said.push(line) } });
    return said.join('\n');
  };
  const inPython = (code: string): string => spawnSync('python3', ['-c', code], { encoding: 'utf8' }).stdout;
  for (const [file, code, tests, run] of [
    ['x.py', python, 'check("one", lambda: show([7]), 1)\ncheck("two", show([7, 8]), 2)', inPython],
    ['x.js', script, "check('one', () => show([7]), 1);\ncheck('two', show([7, 8]), 2);", inScript],
  ] as const) {
    const [ran, checked] = [readOutput(run(code)), readOutput(run(joined(code, { file, tests })))];
    assert.equal(stepsOf(ran.drawings), 1);
    assert.deepEqual(checked.drawings, ran.drawings, file);
    assert.deepEqual(checked.cases.map((one) => one.ok), [true, true]);
  }
});

test('in lessons whose checks call what draws, Check draws what Run draws, as they begin and with their answers', () => {
  const inPython = (code: string): string => spawnSync('python3', ['-c', code], { encoding: 'utf8' }).stdout;
  const tried = new Set<string>();
  // Among them "Cards in your hand", "Count the islands", "What was the last coin?" and "Two means for each weight".
  for (const file of ['1-dsa/05-sort.md', '1-dsa/07-graphs.md', '1-dsa/09-dynamic.md', '4-nn/03-well.md']) {
    const { lessons } = partOf(readFileSync(new URL(`../courses/${file}`, import.meta.url), 'utf8'), file).part;
    const programs = lessons.flatMap((each) => [each, ...(each.steps ?? [])]) as (ProgramLab & { answer?: string; others?: { code: string }[] })[];
    for (const one of programs.filter((each) => each.tests)) {
      for (const code of [one.start, one.answer!, ...(one.others ?? []).map((each) => each.code)].filter((each) => /@(?:line|dot|bars|grid|step)\b/.test(each))) {
        const printed = inPython(joined(code, one));
        // What Run prints is what stands before the mark. It is not run a second time, for some of them draw lots.
        const [own, theirs] = printed.split('@checks\n') as [string, string];
        assert.deepEqual(readOutput(printed).drawings, readOutput(own).drawings, `${file}: ${one.file}`);
        assert.doesNotMatch(theirs, /^@(?:line|dot|bars|grid|step)\b/m, `${file}: ${one.file} prints no picture while it is checked`);
        assert.match(theirs, /^@(?:ok|no) /m, `${file}: ${one.file}`);
        tried.add(one.file);
      }
    }
  }
  for (const file of ['insertion.py', 'deep.py', 'coins.py', 'adam.py']) assert.ok(tried.has(file), `${file} draws in what its checks call`);
});

test('The answer says Not yet once, in front', () => {
  const lab = { tests: 'check()', done: 'Well.' };
  const output = '@ok baseline: the name of what it is measured beside\n@no method: the name of what is new. Not yet.\n@no points: by how much it is better. Not yet.';
  const answer = answerOf(lab, came({ output }));
  assert.deepEqual(answer, { right: false, says: 'method: the name of what is new. 1 of 3 are right.' });
  assert.equal(verdictOf(answer), 'Not yet.', 'the page and the Lesson panel put it in front');
  assert.deepEqual(answerOf(lab, came({ output: '@no method: the name of what is new. Not yet.' })).says, 'method: the name of what is new.');
  assert.deepEqual(readOutput(output).cases.filter((one) => !one.ok).map((one) => one.says), ['method: the name of what is new. Not yet.', 'points: by how much it is better. Not yet.'], 'in the list of checks, where nothing stands in front, each keeps it');
});

test('an answer is right where every check is, and else the first that is not is said', () => {
  const lab = { tests: 'check()', done: 'Well.' };
  assert.deepEqual(answerOf(lab, came({ output: '@ok a\n@ok b' })), { right: true, says: 'Well.', markdown: true });
  assert.deepEqual(answerOf(lab, came({ output: '@ok a\n@no b. It gave 2, and should give 3' })), { right: false, says: 'b. It gave 2, and should give 3. 1 of 2 are right.' });
  assert.match(answerOf(lab, came({ exit: 1, errors: 'Traceback:\n  File "main.py", line 2\nNameError: name \'x\' is not defined\n' })).says, /^It broke before it ended\. NameError: name 'x' is not defined$/);
  assert.match(answerOf(lab, came({ stopped: 'It ran longer than 10 seconds.', exit: null })).says, /never ends, or is it too slow for so much\?$/);
  assert.equal(answerOf(lab, came()).right, false);
  assert.match(answerOf(lab, came({ stage: 'build', exit: 1, errors: 'main.c:3:5: error: expected a ;\n   3 | x\n' })).says, /^It could not be built\. main\.c:3:5: error: expected a ;$/);
});

test('a line that may be said two ways, as two versions of a tool say it, is right either way and in its place', () => {
  const lab = { expect: ['line 100: invalid configuration argument\nline 100: invalid argument', 'done'] };
  assert.equal(answerOf(lab, came({ output: 'line 100: invalid argument\ndone' })).right, true);
  assert.equal(answerOf(lab, came({ output: 'line 100: invalid configuration argument\ndone' })).right, true);
  assert.equal(answerOf(lab, came({ output: 'done' })).says, 'It should print “line 100: invalid configuration argument” (or “line 100: invalid argument”), and does not yet.');
  assert.equal(answerOf(lab, came({ output: 'done\nline 100: invalid argument' })).right, false);
});

// The panel itself needs the kit and a page, so how it draws the sentence is read in its code.
test('a closing sentence with Markdown is drawn, and not shown raw', () => {
  const done = '`at` comes 9 times, more than `th` or any other pair.';
  assert.deepEqual(answerOf({ tests: 'check()', done }, came({ output: '@ok a' })), { right: true, says: done, markdown: true });
  const panel = readFileSync(new URL('./panels.tsx', import.meta.url), 'utf8');
  const answer = /class="mf-answer"[\s\S]*?<\/div>/.exec(panel)?.[0] ?? '';
  assert.match(answer, /\{answer\.markdown \? <Prose source=\{answer\.says\} look="article" \/> : answer\.says\}/);
  assert.equal(answer.match(/answer\.says/g)?.length, 2, 'it is said nowhere else in the panel');
  assert.doesNotMatch(panel, /innerHTML/i);
});

test('what a check says of a program is plain, so that a sum, a list or what was printed is shown as it stands', () => {
  const lab = { tests: 'check()', expect: ['*a*'], done: '`Well.`' };
  const outputs = [{ output: '@no (2 * -3 + 10) * -2 is -8. It gave "<b>*x*</b>", and should give [[1, 2], [3, 4]]' }, { output: '@ok a' }, { exit: 1, errors: 'TypeError: __init__() takes `2`' }, { stage: 'build' as const, exit: 1, errors: 'main.c:3:5: error: expected `;`' }, { stopped: 'It ran longer than 10 seconds.', exit: null }];
  for (const one of outputs) assert.deepEqual([answerOf(lab, came(one)).right, answerOf(lab, came(one)).markdown], [false, undefined]);
  assert.equal(answerOf(lab, came(outputs[0])).says, '(2 * -3 + 10) * -2 is -8. It gave "<b>*x*</b>", and should give [[1, 2], [3, 4]].');
  assert.deepEqual(answerOf({ tests: 'check()' }, came({ output: '@ok a\n@ok b' })), { right: true, says: 'All 2 checks are right.' });
});

test('lines that have to be printed are looked for in their order', () => {
  const lab = { expect: ['one  two', 'three'] };
  assert.equal(answerOf(lab, came({ output: 'one two\nx\nthree\n' })).right, true);
  assert.match(answerOf(lab, came({ output: 'three\none two\n' })).says, /too early/);
  assert.match(answerOf(lab, came({ output: 'one two\n' })).says, /“three”, and does not yet/);
});

test('lines that may come in any order are each printed exactly as often as they are listed, and other lines beside them do no harm', () => {
  const lab = { anyOrder: ['one  two', 'three', 'four', 'four'] };
  const says = (output: string) => answerOf(lab, came({ output })).says;
  assert.equal(answerOf(lab, came({ output: 'one two\nthree\nfour\nfour\n' })).right, true);
  assert.equal(answerOf(lab, came({ output: 'four\n three\nfour\none   two\n' })).right, true, 'in another order');
  assert.equal(answerOf(lab, came({ output: 'x\nfour\nthree\n\nthree and more\nfour\none two\n' })).right, true, 'with others beside');
  assert.equal(says('four\nfour\none two\n'), 'It should print “three”, and does not yet.');
  assert.equal(says('three\nfour\none two\n'), 'It should print “four” 2 times, and prints it once.');
  assert.equal(says('three\none two\n'), 'It should print “four” 2 times, and does not yet.');
  assert.equal(says('three\nfour\nfour\nthree\none two\nthree\n'), 'It prints “three” 3 times, and should print it once.');
  assert.equal(says('three\nfour\nfour\nfour\none two\n'), 'It prints “four” 3 times, and should print it 2 times.');
});

test('lines in any order and lines in their order may both be asked for, and each is held to its own', () => {
  const lab = { anyOrder: ['a', 'b', 'last'], expect: ['a', 'last'] };
  const answer = (output: string) => answerOf(lab, came({ output }));
  assert.equal(answer('b\na\nlast\n').right, true);
  assert.equal(answer('last\nb\na\n').says, 'It prints “last” too early.');
  assert.equal(answer('a\nlast\n').says, 'It should print “b”, and does not yet.');
  assert.equal(answer('@no a check. Not yet.\n').says, 'a check.', 'a check that is wrong is told before either');
});

test('tests whose last line begins `main` stand right before the program’s own, whose lines keep their numbers', () => {
  const tests = 'void look() {\n  puts("looked");\n}\nint main() { look();\n';
  const whole = (code: string) => joined(code, { file: 'x.cpp', tests });
  assert.equal(whole('int a;\n\nint main() {\n  return a;\n}\n'), 'int a;\n\n\nvoid look() {\n  puts("looked");\n}\n#line 3\nint main() { look();\n  return a;\n}\n');
  // However it is written, its own words stay, and one in a comment or in a text is none.
  assert.match(whole('int main(int n, char **all)\n{ return n; }'), /\n#line 1\nint main\(int n, char \*\*all\)\n\{ look\(\); return n; \}$/);
  assert.match(whole('// int main() {\n/* int main() {\n} */\nconst char *a = "int main() {";\nint main() { }'), /^\/\/ int main\(\) \{\n[^]*"int main\(\) \{";\n\nvoid look[^]*\n#line 5\nint main\(\) \{ look\(\); \}$/);
  assert.match(whole('int main();\nint main() {}'), /\n#line 2\nint main\(\) \{ look\(\);\}$/);
  assert.equal(whole('int a;'), 'int a;', 'and one with none is left to whoever builds it to refuse');
  assert.equal(joined('int main() {}', { file: 'x.cpp', tests: 'void more() {}' }), 'int main() {}\n\n\nvoid more() {}\n');
});

test('what looks at an answer stands after it, so that its lines keep their numbers', () => {
  const whole = joined('a = 1\nb = 2\n', { file: 'x.py', tests: 'check("a", a, 1)' });
  assert.ok(whole.startsWith('a = 1\nb = 2\n\n'));
  assert.match(whole, /\ncheck\("a", a, 1\)\n[^\n]*@checked[^\n]*\n$/, 'and one line more after the last check, which says that all were looked at');
  assert.equal(joined('a = 1', { file: 'x.py' }), 'a = 1');
  assert.doesNotMatch(joined('int main() {}', { file: 'x.c', tests: 'more' }), /@check/, 'where there is no check of ours, nothing says where they begin and end');
});

test('the checks of a JavaScript lesson say which are right, what one gave where it is not, and why one broke', () => {
  const said: string[] = [];
  const tests = ["check('four', () => twice(2), 4);", "check('a list', () => [twice(1)], [3]);", "check('nearly', { sum: 0.1 + 0.2 }, { sum: 0.3 });", "check('breaks', () => missing());", "check('true', twice(1) === 2);", "check('other names', { a: 1 }, { b: 1 });"];
  const whole = joined('const twice = (n) => n * 2;\n', { file: 'x.js', tests: tests.join('\n') });
  assert.ok(whole.startsWith('const twice = (n) => n * 2;\n\n'));
  runInNewContext(whole, { console: { log: (line: string) => said.push(line) } });
  assert.deepEqual(said, ['@checks', '@ok four', '@no a list. It gave [2], and should give [3]', '@ok nearly', '@no breaks: ReferenceError: missing is not defined', '@ok true', '@no other names. It gave {"a":1}, and should give {"b":1}', '@checked']);
  assert.deepEqual(readOutput(said.join('\n')).cases.map((one) => one.ok), [true, false, true, false, true, false]);
  assert.equal(joined('int main() {}', { file: 'x.c', tests: 'more' }), 'int main() {}\n\n\nmore\n', 'a language with no checks of its own is joined as it was');
});

/** What each check says, run as a lesson's checks are run: JavaScript here, and Python by python3, as the courses' check runs it. */
const saidBy = (language: 'py' | 'js', tests: readonly string[]): string[] => {
  const whole = joined(language === 'py' ? 'import math\ninf = math.inf\n' : 'const inf = Infinity;\n', { file: `x.${language}`, tests: tests.join('\n') });
  const said: string[] = [];
  if (language === 'js') runInNewContext(whole, { console: { log: (line: string) => said.push(line) } });
  else {
    const ran = spawnSync('python3', ['-c', whole], { encoding: 'utf8' });
    assert.equal(ran.error, undefined, 'python3 runs the Python checks: put it on the PATH and run the tests again');
    assert.equal(ran.status, 0, ran.stderr);
    said.push(...ran.stdout.trim().split('\n'));
  }
  assert.equal(said.shift(), '@checks', 'where the checks begin is said before the first of them');
  assert.equal(said.pop(), '@checked', 'and that all were looked at after the last');
  return said;
};
/** Whether each check is right. */
const rightIn = (language: 'py' | 'js', tests: readonly string[]): boolean[] => readOutput(saidBy(language, tests).join('\n')).cases.map((one) => one.ok);

test('A check that wants only yes says what is not so yet', () => {
  assert.deepEqual(saidBy('py', ["check('one is two', 1 == 2)", "check('a name', lambda: 'Plain' == 'Lantern')", "check('a number', 0)", "check('right', lambda: 1 == 1)"]), ['@no one is two. Not yet.', '@no a name. Not yet.', '@no a number. Not yet.', '@ok right']);
  assert.deepEqual(saidBy('js', ["check('one is two', 1 === 2)", "check('a name', () => 'Plain' === 'Lantern')", "check('a number', 0)", "check('left out', () => undefined, undefined)", "check('right', () => 1 === 1)"]), ['@no one is two. Not yet.', '@no a name. Not yet.', '@no a number. Not yet.', '@no left out. Not yet.', '@ok right']);
});

test('A check that names true as what it wants says what it gave', () => {
  assert.deepEqual(saidBy('py', ["check('yes', 1 == 2, True)", "check('no', lambda: 1 == 1, False)", "check('yes, by name', 0, want=True)", "check('right', True, True)"]), ['@no yes. It gave False, and should give True', '@no no. It gave True, and should give False', '@no yes, by name. It gave 0, and should give True', '@ok right']);
  assert.deepEqual(saidBy('js', ["check('yes', 1 === 2, true)", "check('no', () => 1 === 1, false)", "check('right', true, true)"]), ['@no yes. It gave false, and should give true', '@no no. It gave true, and should give false', '@ok right']);
});

test('A check that wants only yes and breaks says why, as before', () => {
  assert.deepEqual(saidBy('py', ["check('breaks', lambda: missing)"]), ["@no breaks: NameError: name 'missing' is not defined"]);
  assert.deepEqual(saidBy('js', ["check('breaks', () => missing)"]), ['@no breaks: ReferenceError: missing is not defined']);
});

test('In "The abstract in one sentence", a wrong name, a number in quotes and a blank left alone are each told which blank it is, and none is told the answer', () => {
  const lab = partOf(readFileSync(new URL('../courses/30-reading/01-twenty.md', import.meta.url), 'utf8'), '01-twenty.md').part.lessons[0]!;
  const told = (method: string, baseline: string, points: string, tasks: string): string[] => {
    const start = lab.start.replace("method = '?'", `method = ${method}`).replace("baseline = '?'", `baseline = ${baseline}`).replace('points = 0', `points = ${points}`).replace('tasks = 0', `tasks = ${tasks}`);
    const ran = spawnSync('python3', ['-c', joined(start, lab)], { encoding: 'utf8' });
    assert.equal(ran.error, undefined, 'python3 runs the lesson: put it on the PATH and run the tests again');
    assert.equal(ran.status, 0, ran.stderr);
    return readOutput(ran.stdout).cases.map((one) => `${one.ok ? 'ok' : 'no'} ${one.says}`);
  };
  assert.deepEqual(told("'Plain'", "'Lantern'", "'6.9'", '0'), [
    'no method: the name of what is new. Not yet.',
    'no baseline: the name of what it is measured beside. Not yet.',
    'no points: wanted as a number, so with no quotes round it. Not yet.',
    'no tasks: on how many tasks it was tried. Not yet.',
  ]);
  assert.deepEqual(told("'?'", "'Plain'", '5000', "'3'"), ['no method: the name of what is new. Not yet.', 'ok baseline: the name of what it is measured beside', 'no points: by how much it is better. Not yet.', 'no tasks: wanted as a number, so with no quotes round it. Not yet.']);
  assert.deepEqual(told("'Lantern'", "'Plain'", '6.9', '3').map((one) => one.slice(0, 3)), ['ok ', 'ok ', 'ok ', 'ok ']);
  assert.deepEqual(lab.start.split('\n').filter((line) => line.startsWith('#') && line.length > 80), [], 'no comment of the start is cut off at the right of its cell');
});

test('A check that wants only yes passes and fails as it did', () => {
  const tests = ["check('a', 1 == 1)", "check('b', 1)", "check('c', 'yes')", "check('d', 0)", "check('e', None)", "check('f', lambda: 2 > 1)"];
  assert.deepEqual(rightIn('py', tests), [true, true, false, false, false, true]);
  assert.deepEqual(rightIn('js', tests.map((one) => one.replace('None', 'null').replace('lambda:', '() =>'))), [true, false, false, false, false, true]);
});

test('A check that wants an endless number takes no other number.', () => {
  assert.deepEqual(rightIn('py', ["check('a', 0, inf)", "check('b', 1e308, inf)", "check('c', 10 ** 300, inf)", "check('d', lambda: 0.0, -inf)"]), [false, false, false, false]);
  assert.deepEqual(rightIn('js', ["check('a', 0, inf)", "check('b', 1e308, inf)", "check('c', () => 0, -inf)", "check('d', [1, 0], [1, inf])", "check('e', { x: 1e300 }, { x: inf })"]), [false, false, false, false, false]);
});

test('It takes the endless number of the same sign, and not of the other.', () => {
  assert.deepEqual(rightIn('py', ["check('a', inf, inf)", "check('b', lambda: -inf, -inf)", "check('c', -inf, inf)", "check('d', inf, -inf)"]), [true, true, false, false]);
  assert.deepEqual(rightIn('js', ["check('a', inf, inf)", "check('b', () => -inf, -inf)", "check('c', -inf, inf)", "check('d', inf, -inf)", "check('e', [1, -inf], [1, -inf])", "check('f', { x: inf }, { x: inf })", "check('g', [-inf], [inf])", "check('h', { x: -inf }, { x: inf })"]), [true, true, false, false, true, true, false, false]);
});

test('Numbers are still held to a millionth.', () => {
  assert.deepEqual(rightIn('py', ["check('a', 0.1 + 0.2, 0.3)", "check('b', 1000000.5, 1000000.0)", "check('c', 4, 4.0000001)", "check('d', 1.00001, 1.0)", "check('e', 1000002.0, 1000000.0)"]), [true, true, true, false, false]);
  assert.deepEqual(rightIn('js', ["check('a', 0.1 + 0.2, 0.3)", "check('b', 1000000.5, 1000000)", "check('c', [4], [4.0000001])", "check('d', { x: 1.00001 }, { x: 1 })", "check('e', 1000002, 1000000)"]), [true, true, true, false, false]);
});

/** What the JavaScript checks say, line by line. */
const saidIn = (tests: readonly string[], code = 'const inf = Infinity;\n'): string[] => {
  const said: string[] = [];
  runInNewContext(joined(code, { file: 'x.js', tests: tests.join('\n') }), { console: { log: (line: string) => said.push(line) } });
  assert.equal(said.shift(), '@checks');
  assert.equal(said.pop(), '@checked');
  return said;
};

test('A check that wants an endless number says so when it is given another.', () => {
  assert.deepEqual(saidIn(["check('a', 0, inf)", "check('b', () => 1e308, -inf)", "check('c', 1, NaN)", "check('d', inf, 0)", "check('e', -inf, inf)"]), [
    '@no a. It gave 0, and should give Infinity',
    '@no b. It gave 1e+308, and should give -Infinity',
    '@no c. It gave 1, and should give NaN',
    '@no d. It gave Infinity, and should give 0',
    '@no e. It gave -Infinity, and should give Infinity',
  ]);
});

test('Infinity, minus Infinity and NaN are said as themselves inside a list and an object too.', () => {
  assert.deepEqual(saidIn(["check('a', [1, 0], [1, inf])", "check('b', { x: 1e300 }, { x: -inf })", "check('c', [[NaN], { y: [inf, -inf] }], [[0], { y: [0, 0] }])", "check('d', { 'a b': [-inf] }, { 'a b': [] })"]), [
    '@no a. It gave [1,0], and should give [1,Infinity]',
    '@no b. It gave {"x":1e+300}, and should give {"x":-Infinity}',
    '@no c. It gave [[NaN],{"y":[Infinity,-Infinity]}], and should give [[0],{"y":[0,0]}]',
    '@no d. It gave {"a b":[-Infinity]}, and should give {"a b":[]}',
  ]);
});

test('Every other value is said as before.', () => {
  const values = ['0', '-1.5', '"words"', '"~Infinity~"', '["~-Infinity~", "~~NaN~~", "~"]', '{ "~Infinity~": "~NaN~" }', 'null', 'true', '[1, [2, null], {}]', '{ a: "say \\"hi\\"", b: undefined, c: [undefined] }', 'new Date(0)', '"line\\nnext"', '1n', 'undefined', '[(n) => n]', '{ f: (n) => n }', 'cycle'];
  const before = (one: unknown): string => {
    try {
      return JSON.stringify(one) ?? String(one);
    } catch {
      return String(one);
    }
  };
  const code = 'const cycle = { a: 1 }; cycle.self = cycle;\n';
  const said = saidIn(values.map((value, at) => `check('${at}', ${value}, Symbol.for('other'))`), code);
  const wanted = values.map((value, at) => `@no ${at}. It gave ${before(runInNewContext(`${code}(${value})`))}, and should give Symbol(other)`.replace(/\n/g, ' '));
  assert.deepEqual(said, wanted);
});

const store = (held = new Map<string, string>()) => ({ held, read: (key: string) => held.get(key) ?? null, write: (key: string, value: string) => void held.set(key, value), lasting: true });
test('whoever is here is asked once before anything is run, and what came of a file is there the next time', async () => {
  const kept = store();
  const asked: string[] = [];
  let yes = false;
  const programs = new Programs(() => {}, () => () => {});
  programs.enter(kept);
  programs.runner = { ready: () => Promise.resolve(true), ask: (what) => (asked.push(what), Promise.resolve(yes)), send: ({ language }) => Promise.resolve({ run: { outcome: came({ output: language }) } }) };
  const file = { id: 'f', name: 'f.py' };
  assert.equal(await programs.run(file, '1'), null);
  yes = true;
  assert.equal((await programs.run(file, '1'))?.output, 'python');
  await programs.run(file, '2');
  assert.deepEqual(asked, ['first', 'first']);
  const later = new Programs(() => {}, () => () => {});
  later.enter(kept);
  assert.deepEqual([later.of('f').code, later.of('f').came?.output], ['2', 'python']);
});

/** The programs of one part of an app, as a start of it has them, with what was asked and what was run. */
const started = (app: ReturnType<typeof store>, part: string, answers: () => boolean = () => true) => {
  const programs = new Programs(() => {}, () => () => {});
  const asked: string[] = [];
  const ran: string[] = [];
  programs.enter(keptIn(app, part));
  programs.runner = { ready: () => Promise.resolve(true), ask: (_, says) => (asked.push(says), Promise.resolve(answers())), send: ({ language }) => (ran.push(language), Promise.resolve({ run: { outcome: came() } })) };
  return { programs, asked, ran };
};
const PY = { id: 'f', name: 'f.py' };

test('a yes for Python in one part holds in every other, and after a new start', async () => {
  const app = store();
  const { programs, asked, ran } = started(app, 'one');
  assert.ok(await programs.run(PY, '1'));
  for (const part of ['two', FIRST, 'one']) {
    programs.enter(keptIn(app, part));
    assert.ok(await programs.run(PY, '1'), part);
  }
  assert.equal(asked.length, 1);
  assert.match(asked[0]!, /You are asked once for Python\.$/);
  assert.equal(ran.length, 4);
  const later = started(store(new Map(app.held)), 'three');
  assert.ok(await later.programs.run(PY, '1'));
  assert.deepEqual(later.asked, []);
});

test('a yes for Python is no yes for C, which asks for itself, once', async () => {
  let yes = true;
  const { programs, asked, ran } = started(store(), 'one', () => yes);
  assert.ok(await programs.run(PY, '1'));
  yes = false;
  assert.equal(await programs.run({ id: 'g', name: 'g.c' }, '1'), null);
  assert.deepEqual(ran, ['python'], 'the no to C ran nothing');
  assert.match(asked[1]!, /You are asked once for C\.$/);
  assert.ok(await programs.run(PY, '2'));
  assert.equal(asked.length, 2, 'and the yes to Python stands');
});

test('a no is asked again the next time, in any part, and nothing runs before the yes', async () => {
  const app = store();
  let yes = false;
  const { programs, asked, ran } = started(app, 'one', () => yes);
  assert.equal(await programs.run(PY, '1'), null);
  programs.enter(keptIn(app, 'two'));
  assert.equal(await programs.run(PY, '1'), null);
  assert.deepEqual([asked.length, ran, app.held.size], [2, [], 0], 'asked twice, with nothing run and no answer kept');
  yes = true;
  assert.ok(await programs.run(PY, '1'));
  assert.deepEqual([asked.length, ran], [3, ['python']]);
});

test('a yes from before, kept by a part and for no language, is asked for once more', async () => {
  const { programs, asked } = started(store(new Map([['moonforge.programs', 'yes'], ['moonforge.p.one.programs', 'yes']])), 'one');
  await programs.run(PY, '1');
  await programs.run(PY, '2');
  assert.equal(asked.length, 1);
});

/** A store where these languages were said yes to. */
const yesTo = (...languages: string[]) => store(new Map(languages.map((one) => [`moonforge.programs.${one}`, 'yes'])));
test('what Mythwright asks first is asked, and a no runs nothing', async () => {
  standsOf({ cu: STAND });
  const kept = yesTo('c', 'cuda');
  const programs = new Programs(() => {}, () => () => {});
  programs.enter(kept);
  const sent: string[][] = [];
  let answer = true;
  programs.runner = { ready: () => Promise.resolve(true), ask: () => Promise.resolve(answer), send: ({ allow }) => (sent.push([...allow]), Promise.resolve(allow.includes('gpu') ? { run: { outcome: came() } } : { asks: 'gpu', said: 'It runs on the GPU.' })) };
  assert.ok(await programs.run({ id: 'f', name: 'f.c' }, 'x'));
  assert.deepEqual(sent, [[], ['gpu']]);
  answer = false;
  assert.equal(await programs.run({ id: 'f', name: 'f.cu' }, 'x'), null);
  assert.equal(programs.of('f').refused, 'It was not run.');
});

test('a run that another has overtaken says nothing', async () => {
  const programs = new Programs(() => {}, () => () => {});
  programs.enter(yesTo('c'));
  const waiting: (() => void)[] = [];
  programs.runner = { ready: () => Promise.resolve(true), ask: () => Promise.resolve(true), send: ({ code }) => new Promise((done) => waiting.push(() => done({ run: { outcome: came({ output: code }) } }))) };
  const both = [programs.run({ id: 'f', name: 'f.c' }, 'old'), programs.run({ id: 'f', name: 'f.c' }, 'new')];
  waiting[1]!();
  await both[1];
  waiting[0]!();
  assert.equal(await both[0], null);
  assert.equal(programs.of('f').came?.output, 'new');
});

test('an agent’s lesson may begin with a program', () => {
  assert.deepEqual(lessonOf('# Sums\nWords.\n```python start\nprint(1)\n```\n', 'x').files, [{ kind: 'program', name: 'program.py', text: 'print(1)' }]);
});

const STAND = { language: { id: 'cuda', name: 'CUDA', colours: 'cpp' }, as: 'cpp', says: 'on something else', before: '#define fast\n', swap: [['go<<<(\\d+)>>>\\(', 'go($1, ']] as [string, string][] };
test('a language whose tool is not here is run by its stand-in, which says so', async () => {
  standsOf({ cu: STAND });
  const programs = new Programs(() => {}, () => () => {});
  programs.enter(yesTo('cuda', 'python'));
  programs.stands = { cu: STAND };
  const sent: { code: string; language: string }[] = [];
  let here = false;
  programs.runner = { ready: () => Promise.resolve(here), ask: () => Promise.resolve(true), send: (said) => (sent.push(said), Promise.resolve({ run: { outcome: came() } })) };
  const file = { id: 'f', name: 'f.cu' };
  assert.equal((await programs.run(file, 'go<<<4>>>(x);'))?.stood, 'on something else');
  assert.deepEqual([sent[0]?.language, sent[0]?.code], ['cpp', '#define fast\n#line 1 "f.cu"\ngo(4, x);']);
  here = true;
  assert.equal((await programs.run(file, 'go<<<4>>>(x);'))?.stood, undefined);
  assert.deepEqual([sent[1]?.language, sent[1]?.code], ['cuda', 'go<<<4>>>(x);']);
  await programs.run({ id: 'g', name: 'g.py' }, 'x');
  assert.equal(sent[2]?.language, 'python');
});

test('a stand-in that is not whole is left out', () => {
  assert.deepEqual(Object.keys(standsOf({ cu: STAND, xx: { ...STAND, language: undefined }, rs: { ...STAND, as: 'xx' }, c: { ...STAND, swap: [['a']] }, go: null })), ['cu']);
  assert.deepEqual(standsOf(undefined), {});
  assert.equal(stoodIn('a', 'b.cu', { ...STAND, swap: [] }).split('\n').at(-1), 'a');
});

test('a program that says its steps is gone through from the first, and the line and the values of each are there', () => {
  const { drawings, words } = readOutput('@step 2 {"%a": 1} it adds\n@step 3 {"%a": 1, "%b": 2.5}\n@step x {}\nend');
  assert.equal(words, '@step x {}\nend');
  const [steps] = drawings;
  assert.deepEqual(steps?.kind === 'steps' && steps.frames, [{ line: 2, says: 'it adds', values: { '%a': '1' } }, { line: 3, says: '', values: { '%a': '1', '%b': '2.5' } }]);
  assert.equal(stepsOf(drawings), 1);
});

test('a stand-in may take the program as words it reads, and then nothing is put between them', () => {
  assert.equal(stoodIn('x', 'a.ll', { as: 'py', says: 's', swap: [], before: "S = r'''", after: "'''\ngo(S)" }), "S = r'''\nx\n'''\ngo(S)");
});

test('a language the page runs itself asks nobody, and needs no server', async () => {
  const programs = new Programs(() => {}, () => () => {});
  programs.enter(store());
  programs.here = { wgsl: (code) => Promise.resolve(came({ output: code, gpu: 'a card' })) };
  assert.equal((await programs.run({ id: 'f', name: 'f.wgsl' }, 'x'))?.output, 'x');
  assert.equal(await programs.run({ id: 'g', name: 'g.py' }, 'x'), null);
  assert.match(programs.of('g').refused ?? '', /run by the app/);
});

test('the line over the output says where a program ran and what ran it, and one kept from before is said as it was', () => {
  assert.equal(placeSaid({ by: { name: 'a language 3.1', where: 'page' } }), ', in the page, by a language 3.1');
  assert.equal(placeSaid({ by: { name: 'Python', where: 'machine' } }), ', on this computer, behind a wall, by Python');
  assert.equal(placeSaid({ by: { name: 'Python', where: 'machine', open: true } }), ', on this computer, with no wall, by Python');
  assert.equal(placeSaid({ by: { name: 'C++', where: 'machine' }, stood: 'on the processor' }), ', on this computer, behind a wall, on the processor');
  assert.equal(placeSaid({ by: { name: 'A card 9', where: 'card' }, gpu: 'A card 9' }), ', on your graphics card (A card 9)');
  assert.equal(placeSaid({ by: { name: 'the graphics card', where: 'card' }, gpu: 'the graphics card' }), ', on your graphics card');
  assert.deepEqual([placeSaid({}), placeSaid({ gpu: 'A card 9' }), placeSaid({ stood: 'on the processor' })], ['', ', on A card 9', ', on the processor']);
});

test('a long text is drawn up to a whole line, and how long it is in all is said', () => {
  assert.deepEqual(seenOf('short\n'), { text: 'short\n', of: null });
  const long = 'a line\n'.repeat(20_000);
  const { text, of } = seenOf(long);
  assert.ok(text.length <= MOST_SEEN && text.length > MOST_SEEN - 10 && text.endsWith('a line'));
  assert.equal(of, long.length);
  assert.equal(seenOf('x'.repeat(MOST_SEEN + 1)).text.length, MOST_SEEN, 'one line without end is cut where it stands');
});

test('a program the browser ended is told of memory, and not sent to look for a loop', () => {
  for (const stopped of [GONE, GONE_TOO]) {
    const { right, says } = answerOf({ tests: 'check()' }, came({ output: '@ok a', stopped, exit: null }));
    assert.equal(right, false);
    assert.match(says, /most likely for the memory .+ took\. Does it add to something without end\?$/);
    assert.equal(stopSaid({ stopped }), ` ${stopped}`);
  }
  // Where it may be either, both are said.
  assert.match(answerOf({ tests: 'check()' }, came({ stopped: lateSaid(10, true), exit: null })).says, /^It was stopped: it ran longer than 10 seconds, and .+ more memory than the browser gives\. Is there a loop that never ends, or is it too slow for so much\?$/);
  assert.equal(stopSaid({ stopped: lateSaid(10, true) }), ` ${lateSaid(10, true)}`);
  // The line over the output says already how long it ran, and whoever stopped it knows that they did.
  assert.deepEqual([null, STOPPED, lateSaid(10)].map((stopped) => stopSaid({ stopped })), ['', '', '']);
});

test('an answer that was stopped by hand is not judged, and nobody is asked about a loop', () => {
  const said = answerOf({ tests: 'check()' }, came({ output: '@ok a', stopped: STOPPED, exit: null }));
  assert.deepEqual([said.right, said.says], [false, 'It was stopped before it ended, so there is no answer to look at. Check it again.']);
});

/** Programs whose one language runs in the page, each until it is stopped, with how many times it was made ready. */
const inPage = () => {
  const programs = new Programs(() => {}, () => () => {});
  const readied: number[] = [];
  const asked: string[] = [];
  programs.enter(store());
  const until = (code: string, stop: AbortSignal) => new Promise<Came>((done) => stop.addEventListener('abort', () => done(came({ output: code, exit: null, stopped: STOPPED }))));
  programs.here = { javascript: Object.assign(until, { ready: () => void readied.push(1) }) };
  programs.runner = { ready: () => Promise.resolve(true), ask: (what) => (asked.push(what), Promise.resolve(true)), send: () => new Promise(() => {}) };
  return { programs, readied, asked };
};
const JS = { id: 'j', name: 'j.js' };

test('a program that runs in the page can be stopped, with what it printed kept, and nobody was asked', async () => {
  const { programs, asked } = inPage();
  assert.deepEqual([programs.stops('j'), programs.stop('j'), programs.stop()], [false, false, false]);
  const going = programs.run(JS, 'x');
  assert.deepEqual([programs.of('j').busy, programs.stops('j')], [true, true]);
  assert.equal(programs.stop('j'), true);
  assert.equal((await going)?.stopped, STOPPED);
  assert.deepEqual([programs.of('j').busy, programs.of('j').came?.output, programs.stops('j'), asked], [false, 'x', false, []]);
});

test('a program that runs on the computer has no Stop', async () => {
  const { programs } = inPage();
  void programs.run(PY, '1');
  await new Promise((done) => setImmediate(done));
  assert.deepEqual([programs.of('f').busy, programs.stops('f'), programs.stop('f'), programs.isHere('f.py'), programs.isHere('j.js')], [true, false, false, false, true]);
});

test('run again, the run before is stopped and says nothing; and so is one whose project is left', async () => {
  const { programs } = inPage();
  const first = programs.run(JS, 'old');
  const second = programs.run(JS, 'new');
  assert.equal(await first, null);
  assert.equal(programs.stops('j'), true, 'the new one still runs, and can be stopped');
  programs.stop();
  assert.equal((await second)?.output, 'new');
  const third = programs.run(JS, 'left');
  programs.enter(store());
  assert.equal(await third, null);
  assert.deepEqual([programs.stops('j'), programs.of('j').came], [false, null]);
});

test('what runs a file in the page is made ready as the file is looked at, and only then', () => {
  const { programs, readied } = inPage();
  programs.look('f', 'f.py');
  assert.equal(readied.length, 0);
  programs.look('j', 'j.js');
  programs.look('j', 'j.js');
  assert.equal(readied.length, 1);
});

test('where the page could not run it, that is said, and what came of it before is still there', async () => {
  const programs = new Programs(() => {}, () => () => {});
  programs.enter(store());
  programs.here = { javascript: () => Promise.resolve(came({ output: 'before' })) };
  await programs.run(JS, '1');
  programs.here = { javascript: () => Promise.reject(new Error('It did not open.')) };
  assert.equal(await programs.run(JS, '2'), null);
  const { refused, busy, came: had } = programs.of('j');
  assert.deepEqual([refused, busy, had?.output, programs.stops('j')], ['It did not open.', false, 'before', false]);
});

/** A program in the page that was run once and came to this, with what makes its next run go on without end, or be refused. */
const ranOnce = async (more: Partial<Came> | null) => {
  const programs = new Programs(() => {}, () => () => {});
  programs.enter(store());
  programs.here = { javascript: () => Promise.resolve(came(more ?? {})) };
  if (more) await programs.run(JS, '1');
  return {
    line: (isOver = true) => went(programs.of('j'), isOver),
    runs: () => {
      programs.here = { javascript: () => new Promise(() => {}) };
      void programs.run(JS, '2');
    },
    isRefused: async (why = 'It did not open.') => {
      programs.here = { javascript: () => Promise.reject(new Error(why)) };
      await programs.run(JS, '2');
    },
  };
};

test('while a program runs, the line over what the run before it printed or drew says whose that is', async () => {
  for (const more of [{ output: 'before' }, { output: '@line loss 1 2' }, { output: '@ok one' }, { exit: 1, errors: 'It broke' }, { cut: true }]) {
    const { line, runs } = await ranOnce(more);
    assert.match(line(), /^(Ran|It broke) in 12 ms\.$/, 'once it has ended, what stands below is its own');
    runs();
    assert.equal(line(), 'Running… Below is the run before.', JSON.stringify(more));
  }
});

test('where nothing stands below, a program that runs is said to run and no more', async () => {
  const first = await ranOnce(null);
  first.runs();
  assert.equal(first.line(), 'Running…', 'it is run for the first time');
  for (const output of ['', '\n', '@result {"a": 1}']) {
    const { line, runs } = await ranOnce({ output });
    runs();
    assert.equal(line(), 'Running…', `the run before printed ${JSON.stringify(output)}, of which nothing is shown`);
  }
  const elsewhere = await ranOnce({ output: 'before' });
  elsewhere.runs();
  assert.equal(elsewhere.line(false), 'Running…', 'its words are in the column, and not under this line');
});

test('after a run that was refused, the reason is said, and then whose words stand below, where any do', async () => {
  const had = await ranOnce({ output: 'before' });
  await had.isRefused();
  assert.deepEqual([had.line(), had.line(false)], ['It did not open. Below is the run before.', 'It did not open.']);
  await had.isRefused('Failed to fetch');
  assert.equal(had.line(), 'Failed to fetch. Below is the run before.', 'a reason with no stop of its own is given one');
  for (const more of [null, { output: '' }]) {
    const none = await ranOnce(more);
    await none.isRefused();
    assert.equal(none.line(), 'It did not open.');
  }
});

/** A language the page has a stand-in for, with what the computer has of it, and what was asked and sent there. */
const stoodFor = ({ there = [] as string[], yes = true, comes = came({ output: 'in the page', by: { name: 'CUDA', where: 'page' } }), onComputer = came({ output: 'on the computer' }), kept = store() } = {}) => {
  standsOf({ cu: STAND });
  const programs = new Programs(() => {}, () => () => {});
  const [asked, sent]: [string[], string[]] = [[], []];
  programs.enter(kept);
  programs.stands = { cu: STAND };
  programs.here = { cuda: Object.assign(() => Promise.resolve(comes), { stands: 'which stands in for a card' }) };
  programs.runner = { ready: (one) => Promise.resolve(there.includes(one)), ask: (_, says) => (asked.push(says), Promise.resolve(yes)), send: ({ language }) => (sent.push(language), Promise.resolve({ run: { outcome: onComputer } })) };
  return { programs, asked, sent, there, run: () => programs.run({ id: 'c', name: 'c.cu' }, 'x') };
};
const UNKNOWN = came({ stage: 'build', exit: 1, errors: 'line 1: error: This part of C++ is not run in the page yet: “switch”.', by: { name: 'CUDA', where: 'page' } });

test('what stands in for a language in the page asks nobody, also where the computer could stand in for it', async () => {
  for (const there of [[], ['cpp']]) {
    const { programs, asked, sent, run } = stoodFor({ there });
    assert.deepEqual([(await run())?.output, asked, sent, programs.isHere('c.cu'), programs.standsFor('c.cu')], ['in the page', [], [], true, 'which stands in for a card']);
  }
});

test('where the real thing is on the computer it goes first, once whoever is here said yes; with a no the page runs it, and nobody is asked again', async () => {
  const real = stoodFor({ there: ['cuda'] });
  assert.deepEqual([(await real.run())?.output, (await real.run())?.output, real.asked.length, real.sent], ['on the computer', 'on the computer', 1, ['cuda', 'cuda']]);
  assert.deepEqual([real.programs.isHere('c.cu'), real.programs.standsFor('c.cu')], [false, null]);
  real.there.length = 0;
  assert.equal((await real.run())?.output, 'in the page', 'once it is taken away, the page does it again');
  assert.ok(real.programs.isHere('c.cu'));
  const no = stoodFor({ there: ['cuda'], yes: false });
  assert.deepEqual([(await no.run())?.output, (await no.run())?.output, no.asked.length, no.sent], ['in the page', 'in the page', 1, []]);
});

test('a program the page does not know all of goes on to the computer where a compiler is there, after asking, and else says so in its own words', async () => {
  const none = stoodFor({ comes: UNKNOWN });
  assert.deepEqual([(await none.run())?.errors, none.asked], [UNKNOWN.errors, []]);
  const some = stoodFor({ comes: UNKNOWN, there: ['cpp'] });
  const said = await some.run();
  assert.deepEqual([said?.output, said?.stood, some.sent], ['on the computer', 'on something else', ['cpp']]);
  assert.match(some.asked[0]!, /^The page does not know a part of this program, and a compiler on this computer may\. It runs behind a wall/);
  const no = stoodFor({ comes: UNKNOWN, there: ['cpp'], yes: false });
  assert.deepEqual([(await no.run())?.errors, (await no.run())?.errors, no.asked.length, no.sent], [UNKNOWN.errors, UNKNOWN.errors, 1, []]);
  assert.deepEqual(no.programs.wrongIn('c', 'x').map(({ line }) => line), [1], 'and its line is marked');
  assert.deepEqual(no.programs.wrongIn('c', 'y'), [], 'until the code is another');
  const slip = stoodFor({ comes: { ...UNKNOWN, errors: 'line 1: error: “x” is const, and is not written again.' }, there: ['cpp'] });
  assert.deepEqual([(await slip.run())?.stage, slip.asked, slip.sent], ['build', [], []], 'a mistake of the program’s own is not sent anywhere, and nothing is asked');
});

test('where the computer cannot build it either, what the page said stays: its words, its line, and what is handed back', async () => {
  const slip = { ...UNKNOWN, errors: 'line 1: error: “scaled” is not known here. It is missing above, or it is a part of C++ that is not run in the page yet.' };
  const both = stoodFor({ comes: slip, there: ['cpp'], kept: yesTo('cuda'), onComputer: came({ stage: 'build', exit: 1, errors: 'main.cu:1:14: error: ‘scaled’ was not declared in this scope' }) });
  const said = await both.run();
  assert.deepEqual([both.asked, both.sent], [[], ['cpp']], 'the computer was tried, and nobody was asked again');
  assert.deepEqual([said?.errors, said?.by?.where], [slip.errors, 'page']);
  const { came: shown, busy } = both.programs.of('c');
  assert.deepEqual([shown, busy], [said, false]);
  assert.deepEqual(both.programs.wrongIn('c', 'x').map(({ line }) => line), [1]);
  assert.match(answerOf({ expect: ['1'] }, said!).says, /“scaled” is not known here/, 'and Check my answer says it too');
});

test('where the computer builds what the page does not know, its run is what is shown', async () => {
  const built = stoodFor({ comes: UNKNOWN, there: ['cpp'], kept: yesTo('cuda') });
  const said = await built.run();
  assert.deepEqual([said?.output, said?.by?.where, built.programs.of('c').came], ['on the computer', 'machine', said]);
  assert.deepEqual(built.programs.wrongIn('c', 'x'), []);
});

test('where the computer builds it and it breaks as it runs, that run is what is shown', async () => {
  const breaks = stoodFor({ comes: UNKNOWN, there: ['cpp'], kept: yesTo('cuda'), onComputer: came({ output: 'before', errors: 'Segmentation fault', exit: 139 }) });
  const said = await breaks.run();
  assert.deepEqual([said?.output, said?.errors, said?.exit, said?.by?.where, breaks.programs.of('c').came], ['before', 'Segmentation fault', 139, 'machine', said]);
});

/** A language whose stand-in is a program in Python, with what the build brought and what the computer has, and what was asked and sent there. */
const readBy = ({ inPage = true, there = [] as string[], runs = (code: string, _: AbortSignal): Promise<Came> => Promise.resolve(came({ output: code, by: { name: 'Python 3', where: 'page' } })) } = {}) => {
  const stands = standsOf({ ll: { language: { id: 'llvm-ir', name: 'LLVM', colours: 'ir' }, as: 'py', says: 'by an interpreter', swap: [], before: "S = r'''", after: "'''\ngo(S)", page: { says: 'by an interpreter, which stands in for the tools', after: "'''\ncarefully(S)" } } });
  const programs = new Programs(() => {}, () => () => {});
  const [asked, sent, readied]: [string[], { code: string; language: string }[], number[]] = [[], [], []];
  programs.enter(store());
  programs.stands = stands;
  if (inPage) programs.here = { python: Object.assign(runs, { ready: () => void readied.push(1) }) };
  programs.runner = { ready: (one) => Promise.resolve(there.includes(one)), ask: (what) => (asked.push(what), Promise.resolve(true)), send: ({ code, language }) => (sent.push({ code, language }), Promise.resolve({ run: { outcome: came({ output: 'on the computer' }) } })) };
  return { programs, asked, sent, readied, run: (code = 'x') => programs.run({ id: 'l', name: 'l.ll' }, code) };
};

test('where the page runs Python, a program whose stand-in is written in it runs there too: nobody is asked, and the line says what stands in for what', async () => {
  const { programs, asked, sent, readied, run } = readBy();
  programs.look('l', 'l.ll');
  assert.equal(readied.length, 1, 'the one Python there is, made ready as the file is looked at');
  const said = await run();
  assert.deepEqual([said?.output, asked, sent], ["S = r'''\nx\n'''\ncarefully(S)", [], []]);
  assert.equal(went(programs.of('l')), 'Ran in 12 ms, in the page, by an interpreter, which stands in for the tools.');
  assert.deepEqual([programs.isHere('l.ll'), programs.standsFor('l.ll'), programs.standsFor('p.py')], [true, 'by an interpreter, which stands in for the tools', null]);
  programs.runner = null;
  assert.equal((await run('y'))?.exit, 0, 'and no server is needed');
});

test('such a stand-in goes first also where the language’s own tools are on the computer, and nothing it says sends a program there', async () => {
  const both = readBy({ there: ['llvm-ir', 'python'] });
  assert.deepEqual([(await both.run())?.by?.where, both.asked, both.sent], ['page', [], []]);
  const says = readBy({ there: ['llvm-ir', 'python'], runs: () => Promise.resolve(came({ exit: 1, errors: 'line 1: "not run in the page yet" stands outside of any function', by: { name: 'Python 3', where: 'page' } })) });
  assert.deepEqual([(await says.run())?.exit, says.asked, says.sent], [1, [], []]);
});

test('in a build with no Python such a program runs on the computer as it did: asked once, with no Stop, by its stand-in in its own words', async () => {
  const { programs, asked, sent, run } = readBy({ inPage: false, there: ['python'] });
  const going = run();
  await new Promise((done) => setImmediate(done));
  assert.equal(programs.stops('l'), false);
  await going;
  await run();
  assert.deepEqual([asked, sent[0], sent.length], [['first'], { code: "S = r'''\nx\n'''\ngo(S)", language: 'python' }, 2]);
  assert.equal(went(programs.of('l')), 'Ran in 12 ms, on this computer, behind a wall, by an interpreter.');
  assert.deepEqual([programs.isHere('l.ll'), programs.standsFor('l.ll')], [false, null]);
});

test('a program run by its stand-in in the page is ended by Stop, with what it printed kept', async () => {
  const { programs, run } = readBy({ runs: (_, stop) => new Promise((done) => stop.addEventListener('abort', () => done(came({ output: 'so far', exit: null, stopped: STOPPED, by: { name: 'Python 3', where: 'page' } })))) });
  const going = run();
  assert.equal(programs.stop('l'), true);
  assert.deepEqual([(await going)?.stopped, programs.of('l').came?.output, programs.stops('l')], [STOPPED, 'so far', false]);
});

test('a mistake its stand-in finds is marked at the line that was written, until the code is another', async () => {
  const { programs, run } = readBy({ runs: () => Promise.resolve(came({ exit: 1, errors: 'line 3: %y is never given a value\n', by: { name: 'Python 3', where: 'page' } })) });
  await run('a\nb\nc\nd');
  assert.deepEqual([programs.wrongIn('l', 'a\nb\nc\nd'), programs.wrongIn('l', 'a')], [[{ line: 3, says: '%y is never given a value' }], []]);
});

test('a stand-in with nothing to say of the page stays on the computer, and one that says it wrongly is left out', async () => {
  const quiet = readBy({ there: ['python'] });
  const { page: _, ...without } = quiet.programs.stands['ll']!;
  quiet.programs.stands = { ll: without };
  assert.deepEqual([(await quiet.run())?.by?.where, quiet.programs.isHere('l.ll')], ['machine', false]);
  for (const page of [null, 'here', {}, { says: 'so', after: 1 }]) assert.deepEqual(standsOf({ ll: { ...without, page } }), {}, JSON.stringify(page));
});

test('what is to be known of what runs a language is said with the first run it is true of, and not again, in any part and after a reload', async () => {
  const kept = store();
  const noted = (...notes: string[]) => stoodFor({ kept, comes: came({ notes, by: { name: 'CUDA', where: 'page' } }) });
  const first = noted('One.');
  assert.deepEqual([(await first.run())?.notes, (await first.run())?.notes], [['One.'], undefined]);
  assert.deepEqual((await noted('One.', 'Two.').run())?.notes, ['Two.']);
});

test('the lines a run says are wrong are marked once each, at the program’s last where they are past it, and none of one that ran', () => {
  const errors = 'line 2: error: one\nline 2: error: two\nline 9: three\nline 1, letter 4: error: four\nline 3\nReferenceError: five';
  assert.deepEqual(wrongLines(came({ exit: 1, errors }), 'a\nb\nc\n'), [{ line: 2, says: 'one' }, { line: 3, says: 'three' }, { line: 1, says: 'four' }]);
  assert.deepEqual(wrongLines(came({ errors }), 'a\nb\nc'), []);
});

test('a run on the computer says what ran it: the language, what stood in for it, the card, and whether there was a wall', async () => {
  const programs = new Programs(() => {}, () => () => {});
  programs.enter(yesTo('python', 'cuda'));
  programs.stands = { cu: STAND };
  let [asks, gpu, isThere]: [string, string | null, boolean] = ['', null, true];
  programs.runner = { ready: () => Promise.resolve(isThere), ask: () => Promise.resolve(true), send: ({ allow }) => Promise.resolve(asks && !allow.includes(asks) ? { asks } : { run: { outcome: came({ gpu }) } }) };
  assert.deepEqual((await programs.run(PY, '1'))?.by, { name: 'Python', where: 'machine' });
  asks = 'open';
  assert.deepEqual((await programs.run(PY, '1'))?.by, { name: 'Python', where: 'machine', open: true });
  [asks, gpu] = ['gpu', 'A card 9'];
  assert.deepEqual((await programs.run({ id: 'c', name: 'c.cu' }, '1'))?.by, { name: 'CUDA', where: 'card' });
  [asks, gpu, isThere] = ['', null, false];
  assert.deepEqual((await programs.run({ id: 'c', name: 'c.cu' }, '1'))?.by, { name: 'C++', where: 'machine' });
});
