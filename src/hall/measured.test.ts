import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Bench, CHECK_CHANGED, DATA_CHANGED, saidOf, TESTS_CHANGED, verdictOf } from '../bench.ts';
import { drivesOn } from '../driving.ts';
import type { ProgramLab } from '../labs.ts';
import type { Came } from '../program.ts';
import { answerOf, prepared, readOutput } from '../program.ts';
import { SETS, teach } from '../tree.ts';
import type { Need } from './data.ts';
import { dataLines } from './data.ts';
import type { HallFile, Roles } from './file.ts';
import { boundTo, givenFor, handedOver, measuredOf, roleStep, standingOf } from './measured.ts';

/** The car factory, as docs/factory.md has it whole. */
const CAR = JSON.parse(/### The car factory, whole\s+```json\n([\s\S]*?)\n```/.exec(readFileSync(new URL('../../docs/factory.md', import.meta.url), 'utf8'))![1]!) as HallFile;
const ROLES: Roles = {
  roles: 1,
  orders: {
    is: 'Reads every order.',
    steps: {
      read: { is: 'What a stand-in reads.', does: 'reads', gives: 'readings' },
      check: { is: 'A reading that names no option goes to a person.', does: 'asks', needs: ['read'], gives: 'sorting' },
    },
  },
  inspect: {
    is: 'Looks over every product.',
    steps: {
      known: { is: 'Products whose answer is known.', does: 'counts', lights: ['with a fault'] },
      judge: { is: 'Your rule for calling a fault.', does: 'calls', gives: 'sorting' },
    },
  },
  arm: { is: 'Learns by trying.', steps: { reward: { is: 'What counts as a good fit.' } } },
};
const CARS: Need = { step: 'inspect.judge', data: 'cars', good: 30, faulty: 10 };
const ORDERS: Need = { step: 'orders.read', data: 'orders', plain: 30, hard: 10 };
const SORTED = { bad: 10, missed: 2, good: 30, stopped: 4 };
const READ = { orders: 40, wrong: 4, unlisted: 3, tokens: 3840, first: { colour: 'Green' } };
const line = (result: unknown) => `@result ${JSON.stringify(result)}\n`;

// ——— Whether what was printed is a result ———

test('a line that begins with @result is no word of the program, and is handed on as it was printed', () => {
  const read = readOutput('hello\n@ok one\n@result {"bad":1}\n@result\n@results 3\nbye');
  assert.deepEqual([read.words, read.results, read.cases.length], ['hello\n@results 3\nbye', ['{"bad":1}', ''], 1]);
  assert.deepEqual(readOutput('hello').results, []);
});

test('a step that acts takes exactly one result, of its own form and as large as its lesson’s data', () => {
  const over = (need: Need, ...all: unknown[]) => handedOver(all.map((one) => (typeof one === 'string' ? one : JSON.stringify(one))), need, ROLES);
  assert.deepEqual(over(CARS, SORTED), { result: SORTED });
  assert.deepEqual(over(ORDERS, READ), { result: READ });
  const check: Need = { ...ORDERS, step: 'orders.check' };
  assert.deepEqual(over(check, SORTED), { result: SORTED });
  assert.deepEqual(over(check, { bad: 4, missed: 1, good: 33, stopped: 2 }), { result: { bad: 4, missed: 1, good: 33, stopped: 2 } }, 'a reading that is neither bad nor good for the step is in no count');
  for (const [need, printed, says] of [
    [CARS, [], 'The check handed over no result. If your code prints very much, print less and check it again.'],
    [CARS, [SORTED, SORTED], 'There are 2 lines that begin with @result, and the check prints one. If your code prints one too, take it out and check it again.'],
    [CARS, ['{"bad": 10'], 'What stands after @result is not JSON: "{\\"bad\\": 10".'],
    [CARS, ['NaN'], 'What stands after @result is not JSON: "NaN".'],
    [CARS, [{ ...SORTED, missed: 11 }], '"missed" is 11 and "bad" is 10: a part is never above its whole.'],
    [CARS, [{ ...SORTED, seed: 1 }], 'The result has a field "seed", which is none of bad, missed, good, stopped. Leave it out.'],
    [CARS, [{ ...SORTED, bad: 9 }], '"bad" is 9 and "good" is 30, and the lesson is judged on 10 bad and 30 good.'],
    [CARS, [{ ...SORTED, good: 31 }], '"bad" is 10 and "good" is 31, and the lesson is judged on 10 bad and 30 good.'],
    [CARS, [READ], 'The result has the counts of a reader, and this step hands over bad, missed, good and stopped.'],
    [ORDERS, [SORTED], 'The result has the counts of what sorts, and this step hands over orders, wrong, unlisted, tokens and first.'],
    [ORDERS, [{ ...READ, orders: 39 }], '"orders" is 39, and the lesson is judged on 40.'],
    [{ ...CARS, step: 'orders.read' }, [READ], 'The result has the counts of a reader of orders, and this lesson works on none.'],
    [check, [{ ...SORTED, good: 31 }], '"bad" and "good" are 41 together, and the lesson is judged on 40 orders.'],
    [{ ...CARS, step: 'inspect.look' }, [SORTED], 'The roles of this factory have no step "inspect.look".'],
  ] as const) assert.deepEqual(over(need, ...printed), { wrong: [says] });
  assert.deepEqual(handedOver([line(SORTED)], CARS, null), { wrong: ['The roles of this factory have no step "inspect.judge".'] });
});

test('a step that only counts, or is an outline yet, needs no result, and nothing is said of one', () => {
  for (const step of ['inspect.known', 'arm.reward']) for (const printed of [[], ['{}'], ['a', 'b']]) assert.equal(handedOver(printed, { ...CARS, step }, ROLES), null);
  assert.equal(roleStep(ROLES, 'inspect.constructor'), undefined);
});

// ——— The function the tests hand it over with ———

test('the tests of a lesson of the factory hand their counts over by one function, whatever the learner called json, and no other lesson has it', () => {
  const lines = dataLines(CAR, CARS);
  const ran = (tests: string) => {
    const { text } = prepared('json = "mine"\n', { file: 'x.py', tests }, true, lines);
    const { status, stdout, stderr } = spawnSync('python3', ['-X', 'utf8', '-'], { input: text, encoding: 'utf8', maxBuffer: 1 << 26 });
    assert.deepEqual([status, stderr], [0, '']);
    return readOutput(stdout);
  };
  const read = ran('check("json is mine", json, "mine")\n_result(bad=len([1 for one in _UNSEEN["answers"] if one]), missed=2, good=30, stopped=4)');
  assert.deepEqual([read.cases, read.words], [[{ ok: true, says: 'json is mine' }], '']);
  assert.deepEqual(handedOver(read.results, CARS, ROLES), { result: SORTED });
  // A word on two lines, and one that is no word at all, still make one line.
  const odd = ran('_result(orders=40, wrong=4, unlisted=3, tokens=3840, first={"colour": "Gr\\nün", "trim": {1}})');
  assert.equal(odd.results.length, 1);
  assert.deepEqual(JSON.parse(odd.results[0]!), { ...READ, first: { colour: 'Gr\nün', trim: '{1}' } });
  assert.doesNotMatch(prepared('a = 1', { file: 'x.py', tests: 'check("a", a, 1)' }, true).text, /_result/);
  assert.doesNotMatch(prepared('a = 1', { file: 'x.py', tests: 'check("a", a, 1)' }, false, lines).text, /_result/, 'nor has Run');
});

// ——— How one that was kept stands ———

test('a result that is kept is good for the very code, data and check it came from, and for any other is to be measured again', () => {
  const lab = { tests: 'check("a", a, 1)', hall: CARS };
  const now = boundTo('a = 1', lab, dataLines(CAR, CARS));
  const kept = { v: 1, step: 'inspect.judge', by: 'person', at: '2027-01-04T18:02:11Z', result: SORTED, of: now };
  assert.deepEqual(standingOf(JSON.stringify(kept), now), { is: 'good', measured: kept });
  const paint = structuredClone(CAR);
  paint.faults[0] = 'A run in the paint';
  for (const [what, other] of [
    ['the code', boundTo('a = 2', lab, dataLines(CAR, CARS))],
    ['the factory', boundTo('a = 1', lab, dataLines(paint, CARS))],
    ['how much it works on', boundTo('a = 1', lab, dataLines(CAR, { ...CARS, good: 31 }))],
    ['what it works on, which is not here', boundTo('a = 1', lab, null)],
    ['the check', boundTo('a = 1', { ...lab, tests: 'check("a", a, 2)' }, dataLines(CAR, CARS))],
    ['the lines it has to print', boundTo('a = 1', { ...lab, expect: ['1'] }, dataLines(CAR, CARS))],
    ['the lines it has to print in any order', boundTo('a = 1', { ...lab, anyOrder: ['1'] }, dataLines(CAR, CARS))],
    ['the step', boundTo('a = 1', { ...lab, hall: { ...CARS, step: 'inspect.gate' } }, dataLines(CAR, CARS))],
  ] as const) assert.deepEqual(standingOf(JSON.stringify(kept), other), { is: 'again' }, what);
  // The old factory taken back makes it good again.
  assert.equal(standingOf(JSON.stringify(kept), boundTo('a = 1', lab, dataLines(structuredClone(CAR), CARS))).is, 'good');
  for (const none of [null, '', '{', 'null', '12', JSON.stringify({ ...kept, v: 2 }), JSON.stringify({ ...kept, by: 'x' }), JSON.stringify({ ...kept, of: { code: now.code } }), JSON.stringify({ ...kept, result: { ...SORTED, missed: 11 } })])
    assert.deepEqual(standingOf(none, now), { is: 'none' }, String(none));
});

// ——— From Check to what is kept ———

const LESSON: ProgramLab = { kind: 'program', id: 'me-judge', title: '1 · Judge', lesson: 'Words.', file: 'judge.py', start: 'a = 1', tests: 'check("one", a, 1)', done: '*Well.*', hall: CARS };
/** Teaches the app a part of these lessons alone, as one that ships: only one part has a lesson of an id at a time. */
const teachesOnly = (part: string, labs: ProgramLab[]) => {
  for (const id of Object.keys(SETS)) if (/^me\d+$/.test(id)) delete SETS[id];
  SETS[part] = labs;
  teach([], true);
};
let parts = 0;
/** A bench with this lesson open, whose programs print what `prints` says, and Check my answer as the page has it. `meanwhile` is done
 *  while the check runs. */
function checking(lab: ProgramLab = LESSON, open = lab.id) {
  const part = `me${(parts += 1)}`;
  const teaches = (one: ProgramLab) => teachesOnly(part, [one]);
  teaches(lab);
  const held = new Map<string, string>();
  const bench = new Bench({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true }, part, { ships: true });
  bench.factory = CAR;
  bench.roles = ROLES;
  bench.open(open);
  const on = { prints: `@ok one\n${line(SORTED)}`, meanwhile: () => {} };
  const outcome = (): Came => ({ stage: 'run', output: on.prints, errors: '', exit: 0, ms: 1, stopped: null });
  bench.programs.runner = { ready: () => Promise.resolve(true), ask: () => Promise.resolve(true), send: async () => (await Promise.resolve(), on.meanwhile(), { run: { outcome: outcome() } }) };
  const check = async () => {
    const { lab: judged, code } = bench;
    const of = { file: code!.id, text: bench.codeOf(code!.id), open: false };
    const came = await bench.runProgram(true);
    return came ? bench.said(answerOf(judged as ProgramLab, came), of) : undefined;
  };
  /** How the lesson's result stands now, as the hall asks it. */
  const stands = (one = lab, id = one.id) => standingOf(held.get(measuredOf(lab.id)) ?? null, boundTo(bench.codeOf(id), one, givenFor(bench.factory, one.file, one.hall)));
  return { bench, held, on, check, stands, teaches };
}

test('a right answer’s result is kept beside its code, with its step, who asked and when, and stands until the code is another', async () => {
  const { bench, held, check, stands } = checking();
  assert.equal(stands().is, 'none');
  assert.deepEqual(await check(), { right: true, says: '*Well.*', markdown: true });
  const kept = JSON.parse(held.get('moonforge.measured.me-judge')!);
  assert.deepEqual(Object.keys(kept), ['v', 'step', 'by', 'at', 'result', 'of']);
  assert.deepEqual([kept.v, kept.step, kept.by, kept.result, kept.of], [1, 'inspect.judge', 'person', SORTED, boundTo('a = 1', LESSON, dataLines(CAR, CARS))]);
  assert.match(kept.at, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
  assert.deepEqual(stands(), { is: 'good', measured: kept });
  bench.write('me-judge', 'a = 1 + 0');
  assert.deepEqual(stands(), { is: 'again' });
  bench.write('me-judge', 'a = 1');
  assert.equal(stands().is, 'good');
  bench.factory = null;
  assert.equal(stands().is, 'again');
});

test('a check the agent asked for is kept as the agent’s, and the next one as the person’s', async () => {
  const { bench, held, check } = checking();
  const by = () => (JSON.parse(held.get('moonforge.measured.me-judge')!) as { by: string }).by;
  const act = drivesOn({ bench, check, run: () => false, simulation: () => null, open: () => {} }).find((one) => one.name === 'check')!;
  await (act.run({}, { project: 'first', open: true }) as { then: Promise<unknown> }).then;
  assert.equal(by(), 'agent');
  await check();
  assert.equal(by(), 'person');
  // One the person asks for while the agent's still runs is the person's.
  const theirs = act.run({}, { project: 'first', open: true }) as { then: Promise<unknown> };
  await Promise.all([theirs.then, check()]);
  assert.equal(by(), 'person');
});

test('where the result is missing, there twice or false, the answer stays right, the cell says why in plain words, and nothing is kept', async () => {
  for (const [prints, why] of [
    ['@ok one', 'The check handed over no result. If your code prints very much, print less and check it again.'],
    [`@ok one\n${line(SORTED)}${line(SORTED)}`, 'There are 2 lines that begin with @result, and the check prints one. If your code prints one too, take it out and check it again.'],
    [`@ok one\n${line({ ...SORTED, stopped: 31 })}`, '"stopped" is 31 and "good" is 30: a part is never above its whole.'],
    [`@ok one\n${line({ ...SORTED, good: 300 })}`, '"bad" is 10 and "good" is 300, and the lesson is judged on 10 bad and 30 good.'],
    ['@ok one\n@result ![x](y)', 'What stands after @result is not JSON: "![x](y)".'],
  ] as const) {
    const { bench, held, on, check, stands } = checking();
    on.prints = prints;
    const answer = (await check())!;
    assert.deepEqual(answer, { right: true, says: '*Well.*', markdown: true, besides: `What it measured is not kept for the hall. ${why}` });
    assert.deepEqual([bench.answers.get('me-judge'), bench.lessonRight, verdictOf(answer)], [answer, true, 'That is it.']);
    assert.equal(saidOf(answer), `*Well.* What it measured is not kept for the hall. ${why}`);
    assert.deepEqual([stands().is, held.has('moonforge.measured.me-judge')], ['none', false]);
  }
});

test('what a program printed is shown plain after the answer, in the panel and on the page, and never drawn as Markdown', () => {
  for (const file of ['panels.tsx', 'pageview.tsx']) assert.match(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), /\{answer\.besides && <p class="mf-besides"> \{answer\.besides\}<\/p>\}/, file);
});

test('a right check that hands over no good result leaves the same code to be measured again, and lets be what other code was measured at', async () => {
  const { bench, on, check, stands } = checking();
  await check();
  on.prints = '@ok one';
  await check();
  assert.equal(stands().is, 'none', 'the very same code came to nothing the last time');
  on.prints = `@ok one\n${line(SORTED)}`;
  await check();
  bench.write('me-judge', 'a = 1 + 0');
  on.prints = '@ok one';
  await check();
  assert.equal(stands().is, 'again');
  bench.write('me-judge', 'a = 1');
  assert.equal(stands().is, 'good');
});

test('an answer that is not right hands nothing over, and what was measured before stands', async () => {
  const { held, on, check, stands } = checking();
  on.prints = `@no one\n${line(SORTED)}`;
  assert.equal((await check())!.right, false);
  assert.equal(held.has('moonforge.measured.me-judge'), false);
  on.prints = `@ok one\n${line(SORTED)}`;
  await check();
  on.prints = `@no one\n${line({ ...SORTED, missed: 9 })}`;
  const answer = (await check())!;
  assert.deepEqual([answer.right, answer.besides], [false, undefined]);
  const now = stands();
  assert.deepEqual(now.is === 'good' && now.measured.result, SORTED);
});

test('a step that only counts hands nothing over, and nothing is said of it', async () => {
  for (const prints of ['@ok one', `@ok one\n${line(SORTED)}${line(SORTED)}`]) {
    const { held, on, check } = checking({ ...LESSON, hall: { ...CARS, step: 'inspect.known' } });
    on.prints = prints;
    assert.deepEqual(await check(), { right: true, says: '*Well.*', markdown: true });
    assert.equal(held.has('moonforge.measured.me-judge'), false);
  }
});

test('a lesson of several cells hands its result over from the last that is judged, and nothing is said under the others', async () => {
  const step = (id: string, more: Partial<ProgramLab> = {}): ProgramLab => ({ ...LESSON, id: `me-judge--${id}`, file: `${id}.py`, ...more });
  const example: ProgramLab = { ...step('e-first'), example: true };
  const last = step('s-gate', { tests: 'check("gate", 1, 1)' });
  const lab: ProgramLab = { ...LESSON, lesson: 'Words.\n\n```file\njudge.py\n```\n\nMore.\n\n```file\ns-gate.py\n```\n\nSee.\n\n```file\ne-first.py\n```', steps: [last, example] };
  const { bench, held, on, check, stands } = checking(lab);
  on.prints = '@ok one';
  assert.deepEqual(await check(), { right: true, says: '*Well.*', markdown: true });
  on.prints = `@ok one\n${line(SORTED)}`;
  assert.deepEqual(await check(), { right: true, says: '*Well.*', markdown: true });
  assert.equal(held.has('moonforge.measured.me-judge'), false, 'what an earlier cell measured is not the lesson’s');
  bench.open(last.id);
  await check();
  assert.equal(stands(last, last.id).is, 'good');
  assert.deepEqual([...held.keys()].filter((key) => key.startsWith('moonforge.measured.')), ['moonforge.measured.me-judge'], 'it is the lesson’s, by the lesson’s id');
});

test('a copy of a lesson’s file, checked in its folder, is practice: it hands over nothing', async () => {
  const { bench, held, check } = checking();
  const copy = bench.tree.copy('me-judge')!;
  bench.open(copy.id);
  assert.equal((await check())!.right, true);
  assert.equal(held.has('moonforge.measured.me-judge'), false);
});

test('where the code, the data or the check became another while Check ran, the verdict and the result are both thrown away', async () => {
  const paint = structuredClone(CAR);
  paint.faults[0] = 'A run in the paint';
  for (const [what, change, says] of [
    ['the code', ({ bench }) => void bench.write('me-judge', 'a = 1 + 0'), CHECK_CHANGED],
    ['the factory', ({ bench }) => void (bench.factory = paint), DATA_CHANGED],
    ['the factory taken away', ({ bench }) => void (bench.factory = null), DATA_CHANGED],
    ['how much it works on', ({ teaches }) => teaches({ ...LESSON, hall: { ...CARS, good: 31 } }), DATA_CHANGED],
    ['the check', ({ teaches }) => teaches({ ...LESSON, tests: 'check("one", a, 2)' }), TESTS_CHANGED],
  ] as [string, (one: ReturnType<typeof checking>) => void, string][]) {
    const all = checking();
    const { bench, held, on, check } = all;
    on.meanwhile = () => change(all);
    const answer = (await check())!;
    assert.deepEqual([answer, verdictOf(answer)], [{ right: false, says }, null], what);
    assert.deepEqual([bench.lessonRight, bench.answers.get('me-judge')?.says, held.has('moonforge.measured.me-judge')], [false, says, false], what);
    // Checked again with nothing changed, it is of what is there now.
    on.meanwhile = () => {};
    if (what === 'the factory') assert.equal((await check())!.right && all.stands().is, 'good');
  }
});

test('a result that was kept before stands as it did where a later check was thrown away', async () => {
  const { bench, on, check, stands } = checking();
  await check();
  on.meanwhile = () => void bench.write('me-judge', 'a = 1 + 0');
  await check();
  assert.equal(stands().is, 'again');
  bench.write('me-judge', 'a = 1');
  assert.equal(stands().is, 'good');
});

test('the check of any lesson that became another while it ran is thrown away, and a lesson that is of no factory measures nothing', async () => {
  const { hall: _, ...plain } = LESSON;
  const { held, on, check, teaches } = checking(plain);
  assert.deepEqual(await check(), { right: true, says: '*Well.*', markdown: true });
  assert.equal([...held.keys()].some((key) => key.startsWith('moonforge.measured.')), false);
  on.meanwhile = () => teaches({ ...plain, tests: 'check("two", a, 2)' });
  assert.deepEqual(await check(), { right: false, says: TESTS_CHANGED });
});

test('two windows that measure two lessons at once lose neither, and of one lesson the last right check stands', async () => {
  const other: ProgramLab = { ...LESSON, id: 'me-read', file: 'read.py', hall: ORDERS };
  teachesOnly('me0', [LESSON, other]);
  const held = new Map<string, string>();
  const window = (id: string, prints: string) => {
    const bench = new Bench({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true }, 'me0', { ships: true });
    [bench.factory, bench.roles] = [CAR, ROLES];
    bench.open(id);
    bench.programs.runner = { ready: () => Promise.resolve(true), ask: () => Promise.resolve(true), send: async () => ({ run: { outcome: { stage: 'run', output: prints, errors: '', exit: 0, ms: 1, stopped: null } } }) };
    return async () => {
      const of = { file: id, text: bench.codeOf(id) };
      return bench.said(answerOf(LESSON, (await bench.runProgram(true))!), of);
    };
  };
  const result = (id: string) => (JSON.parse(held.get(measuredOf(id))!) as { result: unknown }).result;
  const [judge, read, again] = [window('me-judge', `@ok one\n${line(SORTED)}`), window('me-read', `@ok one\n${line(READ)}`), window('me-judge', `@ok one\n${line({ ...SORTED, missed: 1 })}`)];
  await Promise.all([judge(), read()]);
  assert.deepEqual([result('me-judge'), result('me-read')], [SORTED, READ]);
  await again();
  assert.deepEqual([result('me-judge'), result('me-read')], [{ ...SORTED, missed: 1 }, READ]);
});
