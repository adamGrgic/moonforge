import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { Bench } from '../bench.ts';
import type { ProgramLab } from '../labs.ts';
import type { Came, Given } from '../program.ts';
import { answerOf, MOST_SENT, prepared } from '../program.ts';
import { revisionOf } from '../revision.ts';
import { SETS, teach } from '../tree.ts';
import type { Cars, Need, Orders } from './data.ts';
import { dataLines, isNeed, MOST_IN_A_SET, MOST_OF_DATA, needIn, setsOf } from './data.ts';
import type { HallFile } from './file.ts';
import { hallProblems, isNamed, MOST_BYTES } from './file.ts';
import { largest, ROLES } from './largest.ts';

/** The car factory, as docs/factory.md has it whole. */
const CAR = JSON.parse(/### The car factory, whole\s+```json\n([\s\S]*?)\n```/.exec(readFileSync(new URL('../../docs/factory.md', import.meta.url), 'utf8'))![1]!) as HallFile;
/** Another factory: one product, more options, other faults, and words that an order's own wording has too. */
const LAMPS: HallFile = {
  ...CAR,
  name: 'A lamp factory',
  makes: 'lamps',
  products: [{ id: 'desk', name: 'Desk lamp', mark: 'dot', tint: 'red', options: { shade: ['Dark blue', 'Light blue', 'Light grey', 'Dark grey'], plug: ['Yes', 'No'], base: ['Oak'], 'on order': ['Please', 'Sorry'], switch: ['黒', 'On the cord'] } }],
  faults: ['He said "it flickers"', 'A crack \\ or a chip', 'Two\nlines'],
  ordinary: ['</script> on a label', 'Dust \u202eunder it', "The maker's mark \u{e0041}🍞"],
};
const CARS: Need = { step: 'inspect.judge', data: 'cars', good: 300, faulty: 100 };
const ORDERS: Need = { step: 'orders.read', data: 'orders', plain: 300, hard: 100 };
const carsOf = (file: HallFile) => setsOf(file, CARS) as Cars[];
const ordersOf = (file: HallFile) => setsOf(file, ORDERS) as Orders[];
const count = <T>(all: readonly T[], is: (one: T, at: number) => boolean) => all.filter(is).length;

/** What came of a program, run by python3 from a file as the course check runs one, or `typed` into it, with its lines as the learner sees
 *  them. */
function ran(code: string, tests: string, checked: boolean, given: Given | null, typed = false): Came {
  const ready = prepared(code, { file: 'x.py', tests }, checked, given);
  const folder = mkdtempSync(join(tmpdir(), 'hall-'));
  try {
    writeFileSync(join(folder, 'main.py'), ready.text);
    const { status, stdout, stderr, error } = spawnSync('python3', ['-X', 'utf8', typed ? '-' : 'main.py'], { cwd: folder, input: typed ? ready.text : '', encoding: 'utf8', maxBuffer: 1 << 26 });
    assert.equal(error, undefined, 'python3 runs what is given: put it on the PATH and run the tests again');
    return ready.said({ stage: 'run', output: stdout, errors: stderr, exit: status, ms: 1, stopped: null });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test('a hall fence says a step and what the lesson works on, by count, and one that does not is told what to write', () => {
  assert.deepEqual(needIn('step: inspect.judge\ndata: cars good 300 faulty 100'), CARS);
  assert.deepEqual(needIn('\ndata:  orders plain 300 hard 100 \nstep: orders.read\n'), ORDERS);
  for (const [text, says] of [
    ['data: cars good 300 faulty 100', /names no step: write the role and the step, such as "step: inspect\.judge"/],
    ['step: judge\ndata: cars good 300 faulty 100', /names no step/],
    ['step: inspect.judge', /does not say what the lesson works on: write "data: cars good 300 faulty 100"/],
    ['step: inspect.judge\ndata: cars faulty 100 good 300', /does not say what the lesson works on/],
    ['step: inspect.judge\ndata: cars plain 300 hard 100', /does not say what the lesson works on/],
    ['step: inspect.judge\ndata: constructor good 300 faulty 100', /does not say what the lesson works on/],
    ['step: inspect.judge\ndata: cars good 400 faulty 1', /asks for 400 and 1: each is at least 1, and together they are at most 400/],
    ['step: inspect.judge\ndata: cars good 0 faulty 1', /each is at least 1/],
    ['step: a.b\nstep: a.c', /says "step:" twice/],
    ['seed: 4', /has the line "seed: 4"/],
  ] as const) assert.throws(() => needIn(text), says, text);
  assert.ok(isNeed(JSON.parse(JSON.stringify(CARS))));
  for (const not of [null, 'cars', {}, { ...CARS, good: '300' }, { ...CARS, data: 'calls' }, { ...CARS, good: 1.5 }, { ...CARS, step: 'x' }]) assert.equal(isNeed(not), false, JSON.stringify(not));
});

test('the same data comes from one file each time, and the two sets are two', () => {
  assert.deepEqual([hallProblems(JSON.stringify(CAR), ROLES), hallProblems(JSON.stringify(LAMPS), ROLES)], [[], []]);
  for (const need of [CARS, ORDERS]) {
    assert.deepEqual(dataLines(CAR, need), dataLines(structuredClone(CAR), { ...need }));
    const [first, second] = setsOf(CAR, need);
    assert.deepEqual(setsOf(CAR, need), [first, second]);
    assert.notDeepEqual(first, second);
  }
  // Written down, so that a change to what the data is made with is seen: every result kept is of the data it was measured on.
  assert.deepEqual([CARS, ORDERS].map((need) => revisionOf(JSON.stringify(setsOf(CAR, need)))), ['9fa303a6b26a24b5', 'db188a4afb29ec29']);
});

test('a set has as many of each as was asked, and a car has none to three things on it, at most two of them faults and two not', () => {
  for (const { cars, answers } of carsOf(CAR)) {
    assert.deepEqual([cars.length, count(answers, (bad) => bad)], [400, 100]);
    for (const [at, { product, seen }] of cars.entries()) {
      const faults = count(seen, ({ what }) => CAR.faults.includes(what));
      assert.ok(CAR.products.some(({ name }) => name === product));
      assert.ok(seen.every(({ what }) => CAR.faults.includes(what) || CAR.ordinary.includes(what)) && new Set(seen.map(({ what }) => what)).size === seen.length);
      assert.ok(seen.length <= 3 && faults <= 2 && seen.length - faults <= 2);
      assert.equal(faults > 0, answers[at]);
    }
  }
  for (const { orders, answers } of ordersOf(CAR)) {
    assert.deepEqual([orders.length, answers.length], [400, 400]);
    assert.deepEqual(['plain', 'misspelt', 'unlisted', 'twice'].map((kind) => count(orders, (one) => one.kind === kind)), [300, 34, 33, 33]);
  }
  assert.deepEqual((setsOf(CAR, { ...CARS, good: 1, faulty: 1 }) as Cars[]).map(({ cars }) => cars.length), [2, 2]);
});

test('an order names what was ordered and nothing else, by the rule it is read by, also where its own wording has a word of the file', () => {
  for (const file of [CAR, LAMPS, largest('wide', 5)]) {
    for (const { orders, answers } of ordersOf(file)) {
      for (const [at, { words, product, kind, read, shown }] of orders.entries()) {
        assert.ok(isNamed(product, words), words);
        const { options } = file.products.find(({ name }) => name === product)!;
        const named = Object.values(options).map((all) => all.filter((word) => isNamed(word, words)));
        const ordered = answers[at]!;
        const hard = named.findIndex((all, k) => all.length !== 1 || all[0] !== ordered[k]);
        assert.equal(count(named, (all, k) => all.length !== 1 || all[0] !== ordered[k]), kind === 'plain' ? 0 : 1, words);
        if (kind === 'twice') assert.ok(named[hard]!.length === 2 && words.lastIndexOf(ordered[hard]!) > words.indexOf(named[hard]!.find((word) => word !== ordered[hard])!), `the later of two stands: ${words}`);
        if (kind === 'misspelt' || kind === 'unlisted') assert.deepEqual(named[hard], [], words);
        assert.equal(Object.values(options)[Math.max(0, hard)]!.includes(ordered[Math.max(0, hard)]!), kind !== 'unlisted', words);
        for (const reading of [read, shown]) {
          assert.deepEqual(reading.map(({ option }) => option), Object.keys(options));
          for (const [k, field] of reading.entries()) assert.equal(Object.values(options)[k]!.includes(field.word), field.near === 1, `near is 1 where the word is an option: ${field.word}`);
        }
      }
    }
  }
});

/** What a judge misses and calls, where it calls a car on which one thing is likely enough to be a fault. */
const judged = ({ cars, answers }: Cars, from: number) => {
  const called = cars.map(({ seen }) => seen.some(({ taken, sure }) => (taken === 'fault' ? sure : 1 - sure) > from));
  return { missed: count(answers, (bad, at) => bad && !called[at]), stopped: count(answers, (bad, at) => !bad && called[at]!) };
};
/** How many orders are read as another option than was ordered, and how many as a word that is no option. */
const misread = ({ orders, answers }: Orders, way: 'read' | 'shown') => {
  const unlisted = orders.map((one) => one[way].some(({ near }) => near < 1));
  return { wrong: count(orders, (one, at) => !unlisted[at] && one[way].some(({ word }, k) => word !== answers[at]![k])), unlisted: count(unlisted, (is) => is) };
};

test('it is the same sorting problem in every factory: the file gives only the names', () => {
  const files = [CAR, LAMPS, largest('plain', 6), largest('wide', 1, true)];
  const cars = (file: HallFile) => carsOf(file).map(({ cars, answers }) => [cars.map(({ seen }) => seen.map(({ taken, sure }) => [taken, sure])), answers]);
  // Of an order: how it is hard, whether each reading is right, and the least sure and the least near of its fields.
  const orders = (file: HallFile) =>
    ordersOf(file).map(({ orders, answers }) => orders.map((one, at) => [one.kind, ...[one.read, one.shown].map((all) => [all.every(({ word }, k) => word === answers[at]![k]), Math.min(...all.map(({ sure }) => sure)), Math.min(...all.map(({ near }) => near))])]));
  for (const file of files.slice(1)) {
    assert.deepEqual(cars(file), cars(CAR));
    assert.deepEqual(orders(file), orders(CAR));
  }
});

test('the stand-in is wrong less often where it is sure, and one rule of each kind misses more and stops less than another', (t) => {
  for (const set of carsOf(CAR)) t.diagnostic(`a judge from 0.3 on ${JSON.stringify(judged(set, 0.29))}, from 0.5 on ${JSON.stringify(judged(set, 0.49))}, from 0.7 on ${JSON.stringify(judged(set, 0.69))}`);
  for (const set of ordersOf(CAR)) t.diagnostic(`orders misread by itself ${JSON.stringify(misread(set, 'read'))}, shown one of each kind ${JSON.stringify(misread(set, 'shown'))}`);
  for (const set of carsOf(CAR)) {
    const things = set.cars.flatMap(({ seen }) => seen.map(({ what, taken, sure }) => ({ sure, wrong: CAR.faults.includes(what) !== (taken === 'fault') })));
    const share = (some: typeof things) => count(some, ({ wrong }) => wrong) / some.length;
    const [unsure, sure] = [share(things.filter((one) => one.sure < 0.7)), share(things.filter((one) => one.sure >= 0.7))];
    assert.ok(sure < 0.1 && unsure > 0.2, `wrong ${sure} where sure, ${unsure} where not`);
    const [careful, easy] = [judged(set, 0.29), judged(set, 0.69)];
    // The two judges of docs/factory.md, part 5: 10 missed and 60 called, and 30 missed and 9 called.
    assert.ok(careful.missed >= 4 && careful.missed <= 16 && careful.stopped >= 45 && careful.stopped <= 75, JSON.stringify(careful));
    assert.ok(easy.missed >= 22 && easy.missed <= 38 && easy.stopped >= 3 && easy.stopped <= 18, JSON.stringify(easy));
  }
  for (const set of ordersOf(CAR)) {
    const [alone, shown] = [misread(set, 'read'), misread(set, 'shown')];
    assert.ok(shown.wrong + 15 < alone.wrong, 'an example of each hard kind helps');
    for (const [at, { read, shown: better }] of set.orders.entries()) {
      const right = (all: typeof read) => all.every(({ word }, k) => word === set.answers[at]![k]);
      assert.ok(right(better) || !right(read), 'and never makes a reading worse');
    }
  }
});

test('Python reads back the very same data, whatever stands in the file, from one line each', () => {
  const tests = 'import json as _json\nprint(_json.dumps([HALL, _UNSEEN]))';
  for (const [file, need] of [[CAR, CARS], [CAR, ORDERS], [LAMPS, CARS], [LAMPS, ORDERS], [largest('wide', 5, true), CARS], [largest('wide', 5), ORDERS]] as const) {
    const lines = dataLines(file, need);
    for (const line of [lines.first, lines.second]) assert.doesNotMatch(line, /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u, 'it is one line, with nothing in it that cannot be seen');
    const came = ran('x = 1\n', tests, true, lines);
    assert.equal(came.errors, '');
    assert.deepEqual(JSON.parse(came.output.replace(/^@checks\n/, '').replace(/@checked\n$/, '')), setsOf(file, need));
  }
});

test('Run has the first set alone, and Check the second as well, with the learner’s own names left as they are', () => {
  const lines = dataLines(CAR, CARS);
  const code = 'json = "mine"\nprint(len(HALL["cars"]), sorted(name for name in globals() if name[1] != "_"))\n';
  const tests = 'check("both sets are here", len(HALL["cars"]) + len(_UNSEEN["cars"]), 800)\ncheck("json is mine", json, "mine")';
  const run = ran(code, tests, false, lines);
  assert.equal(run.output.trim(), "400 ['HALL', 'json']");
  assert.ok(!prepared(code, { file: 'x.py', tests }, false, lines).text.includes(lines.second.slice(0, 200)));
  const check = ran(code, tests, true, lines);
  assert.deepEqual(answerOf({ tests }, check), { right: true, says: 'All 2 checks are right.' });
  assert.equal(check.output.split('\n')[0], "400 ['HALL', 'json']", 'nothing of the second set is there while the program runs');
  assert.equal(prepared(code, { file: 'x.py', tests }, false).text, code, 'a lesson with no data is sent as it was');
});

test('an error in the learner’s code says the learner’s own line, in Run and in Check, and never a line of the data', () => {
  const tests = 'def _of():\n    """The first."""\n    return first(_UNSEEN["cars"])\n\n\nprint(_of())';
  const lines = dataLines(LAMPS, CARS);
  for (const [code, says] of [
    ['a = 1\n\nprint(b)\n', [/line 3, in <module>\n    print\(b\)/, /NameError/]],
    ['import json\n\n\ndef first(cars):\n    return json.loads(cars[0]["product"])\n\n\nfirst(HALL["cars"])\n', [/line 8, in <module>/, /line 5, in first/, /decoder\.py", line [1-9]\d\d/, /JSONDecodeError: Expecting value: line 1 column 1/]],
    ['a = 1\nb = (2\n', [/line 2\n    b = \(2/, /'\(' was never closed/]],
    ['a = 1\ndef first(cars):\n', [/IndentationError: expected an indented block after function definition on line 2/]],
    ['a = 1\nif a:\nprint(a)\n', [/line 3\n/, /after 'if' statement on line 2/]],
    ['a = 1\nb = """never\nclosed\n', [/line 2|line 3/]],
    ['a = 1\nb = "never\n', [/line 2\n/, /unterminated string literal \(detected at line 2\)/]],
    ['import threading\n\n\ndef work():\n    return 1 / 0\n\n\none = threading.Thread(target=work)\none.start()\none.join()\n', [/line 5, in work/, /threading\.py", line [1-9]\d\d/]],
    ['a = 1\nb = "\\d"\n1 / 0\n', [/:2: SyntaxWarning/, /line 3, in <module>/]],
    ['a = 1\nexec("x = 1\\ny = (")\n', [/line 2, in <module>/, /File "<string>", line 2\n/]],
  ] as const) {
    for (const checked of [false, true]) {
      const { errors, output } = ran(code, tests, checked, lines);
      for (const one of says) assert.match(errors, one, `${checked ? 'checked' : 'run'}: ${code}\n${errors.slice(0, 2000)}`);
      assert.doesNotMatch(errors + output, /loads\("|\\"cars\\"/, `the data is not shown: ${code}`);
    }
  }
  // However the runner calls the file it runs, the lines are the learner's.
  assert.match(ran('a = 1\n\nprint(b)\n', tests, true, lines, true).errors, /File "<stdin>", line 3, in <module>/);
  // An error the learner's code makes once it is called by the checks is of its own line too.
  const called = ran('def first(cars):\n    return cars[0]["price"]\n', tests, true, lines);
  assert.match(called.errors, /line 2, in first\n    return cars\[0\]\["price"\]/);
});

test('the page sends a lesson’s program with its data, by Run and by Check, and what it keeps is the learner’s code alone', async () => {
  const held = new Map<string, string>();
  const lab: ProgramLab = { kind: 'program', id: 'hl-judge', title: 'A', lesson: 'Words.', file: 'judge.py', start: 'a = 1\nprint(b)', tests: 'check("one", 1, 1)', hall: CARS };
  SETS['hl'] = [lab];
  teach([], true);
  const bench = new Bench({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true }, 'hl', { ships: true });
  const sent: string[] = [];
  const errors = 'Traceback (most recent call last):\n  File "/work/main.py", line 3, in <module>\n    print(b)\n';
  bench.programs.runner = { ready: () => Promise.resolve(true), ask: () => Promise.resolve(true), send: ({ code }) => (sent.push(code), Promise.resolve({ run: { outcome: { stage: 'run', output: '', errors, exit: 1, ms: 1, stopped: null } } })) };
  assert.equal(await bench.runProgram(), null);
  assert.match(bench.programs.of('hl-judge').refused!, /there is no factory here yet/);
  // A copy, so that the check does not narrow the type of `sent` to a list with nothing in it.
  assert.deepEqual([...sent], [], 'with no factory nothing is run');
  bench.factory = CAR;
  await bench.runProgram();
  await bench.runFile({ id: 'hl-judge', name: 'judge.py' });
  const came = await bench.runProgram(true);
  const { first, second } = dataLines(CAR, CARS);
  // On the computer the line of the data begins with what has Python hand over what it prints line by line.
  const begun = sent[0]!.slice(0, sent[0]!.indexOf(first));
  assert.match(begun, /^[^\n]*line_buffering=True[^\n]*; $/);
  assert.deepEqual(sent.slice(0, 2), [`${begun}${first}\n${lab.start}`, `${begun}${first}\n${lab.start}`]);
  assert.ok(sent[2]!.startsWith(`${begun}${first}\n${lab.start}\n`) && sent[2]!.includes(`\n${second}\ncheck("one", 1, 1)`));
  assert.equal(sent[2], `${begun}${prepared(lab.start, lab, true, dataLines(CAR, CARS)).text}`, 'but for that, as the check of the courses sends it');
  assert.match(came!.errors, /line 2, in <module>/);
  for (const [key, value] of held) assert.doesNotMatch(value, /HALL|_UNSEEN|loads/, key);
});

test('both sets, at the most a fence may ask for and with the longest names a file may have, fit in what is run with 64 KiB left for the code', (t) => {
  let most = 0;
  let which = '';
  let tried = 0;
  for (const letters of ['plain', 'wide'] as const) {
    for (const marks of [false, true]) {
      // As many products as a file has room for.
      const file = [6, 5, 4, 3].map((products) => largest(letters, products, marks)).find((one) => Buffer.byteLength(JSON.stringify(one)) <= MOST_BYTES)!;
      assert.deepEqual(hallProblems(JSON.stringify(file), ROLES), []);
      tried += 1;
      for (const need of [CARS, ORDERS, { ...CARS, good: 1, faulty: MOST_IN_A_SET - 1 }, { ...ORDERS, plain: 1, hard: MOST_IN_A_SET - 1 }] as Need[]) {
        const { first, second } = dataLines(file, need);
        const bytes = Buffer.byteLength(`${first}\n${second}\n`);
        if (bytes > most) [most, which] = [bytes, `${file.products.length} products in ${letters} letters${marks ? ' and marks' : ''}, ${JSON.stringify(need)}`];
      }
    }
  }
  assert.equal(tried, 4);
  const usual = [CARS, ORDERS].map((need) => Buffer.byteLength(Object.values(dataLines(CAR, need)).join('\n')));
  t.diagnostic(`the largest is ${Math.round(most / 1024)} KiB (${which}); the car factory's cars are ${Math.round(usual[0]! / 1024)} KiB and its orders ${Math.round(usual[1]! / 1024)} KiB`);
  assert.ok(most <= MOST_OF_DATA && MOST_OF_DATA + 64 * 1024 === MOST_SENT, `${most} bytes`);
  // What Check sends, whole, as the runner is given it: a learner's program of 60 KiB still goes with it.
  const file = largest('plain', 6);
  const sent = prepared(`${'a = 1  # a line of a program\n'.repeat(2100)}`, { file: 'x.py', tests: 'check("one", a, 1)' }, true, dataLines(file, { ...ORDERS, plain: 1, hard: MOST_IN_A_SET - 1 })).text;
  assert.ok(Buffer.byteLength(sent) <= MOST_SENT, `${Buffer.byteLength(sent)} bytes`);
});
