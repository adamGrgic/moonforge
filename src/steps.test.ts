import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench, CHECK_CHANGED, CHECK_LEFT, verdictOf } from './bench.ts';
import type { AssemblyLab, Dots, Lab, ShaderLab } from './labs.ts';
import { LABS } from './labs.ts';
import type { Piece } from './notebook.ts';
import { piecesOf } from './notebook.ts';
import { assemble, runOf } from './riscv.ts';
import { allRight, carried, checkable, introOf, judgedOf, ownStart, stepAfter, stepBefore, waitingOf } from './steps.ts';
import { rightIn } from './progress.ts';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
const [loop, list, dots, moon] = LABS as [AssemblyLab, AssemblyLab, ShaderLab, ShaderLab];
const stepOf = <T extends Lab>(lab: Lab, n: number) => lab.steps![n - 2] as T;
const ran = (lab: AssemblyLab, code: string) => lab.check(runOf(assemble(code).program!).at(-1)!);

const words = (text: string): Piece => ({ kind: 'words', text, file: null, name: '', way: null, whole: null, inside: null });
const file = (id: string): Piece => ({ kind: 'program', text: '', file: id, name: `${id}.py`, way: null, whole: null, inside: null });
const program = { kind: 'program', tests: 'check()' };

test('each file of a lesson whose own lab can be checked is a step, in the order they stand; with none of its own, the lesson’s lab judges its first file', () => {
  const pieces = [words('First.'), file('a'), words('Then.'), file('b'), file('mine')];
  const own = (id: string) => (id === 'mine' ? null : program);
  assert.deepEqual(judgedOf(pieces, own, program), [{ at: 1, file: 'a' }, { at: 3, file: 'b' }]);
  assert.deepEqual(judgedOf(pieces, () => null, program), [{ at: 1, file: 'a' }], 'a lesson somebody made from one keeps its one check');
  assert.deepEqual(judgedOf(pieces, () => null, { kind: 'program' }), [], 'nothing to get right, nothing judged');
  assert.equal(checkable({ kind: 'program', anyOrder: ['x'] }), true, 'also by lines in any order alone');
  assert.deepEqual([checkable({ kind: 'program', expect: ['x'] }), checkable({ kind: 'shader', check: () => null }), checkable({ kind: 'recipe' }), checkable(null)], [true, true, false, false]);
});

test('a right step goes on to the next, from the words that introduce it, and a lesson is right once all its steps are', () => {
  const pieces = [words('First.'), file('a'), words('Then.'), file('b'), file('c')];
  const steps = judgedOf(pieces, () => program, null);
  assert.deepEqual([stepAfter(steps, 'a'), stepAfter(steps, 'b'), stepAfter(steps, 'c'), stepAfter(steps, 'nothing')], [steps[1], steps[2], null, null]);
  assert.deepEqual([introOf(pieces, 1, steps[1]!), introOf(pieces, 3, steps[2]!)], [2, 4], 'the words above it, else the cell itself');
  assert.deepEqual([allRight(steps, new Set(['a', 'b'])), allRight(steps, new Set(['a', 'b', 'c'])), allRight([], new Set())], [false, true, true]);
  assert.deepEqual([[...rightIn('["a"]')], [...rightIn('{')], [...rightIn(null)]], [['a'], [], []]);
});

test('every one of Assembly’s first lessons has a step after its first, whose file stands under its own words, each begun anew', () => {
  for (const lab of LABS) {
    assert.ok(lab.steps?.length, `${lab.id} has no step after its first`);
    const files = [{ id: lab.id, kind: lab.kind, name: lab.file ?? `${lab.id}.${lab.kind === 'assembly' ? 's' : 'glsl'}`, text: lab.start }, ...lab.steps!.map((one) => ({ id: one.id, kind: one.kind, name: one.file!, text: one.start }))];
    // A lesson may open with text cells of its own before the words that ask for its first file.
    const all = piecesOf(lab.lesson, files);
    const pieces = all.slice(all.findIndex((one) => one.file === lab.id) - 1);
    assert.ok(all.slice(0, all.length - pieces.length).every((one) => one.kind === 'words'), `${lab.id}: only words stand before its first file`);
    assert.deepEqual(pieces.map((one) => one.file ?? one.kind), ['words', lab.id, ...lab.steps!.flatMap((one) => ['words', one.id])], `${lab.id}: words, its file, then the words and the file of each step`);
    assert.deepEqual(pieces.filter((one) => one.file && one.file !== lab.id).map((one) => one.way), lab.steps!.map(() => 'anew'));
    for (const [at, step] of lab.steps!.entries()) {
      assert.equal(step.id, `${lab.id}--${at + 2}`);
      assert.match(pieces[2 * at + 2]!.text, /\n\n> \*\*(Then|Further)\.\*\* [^\n]+$/, `${step.id}'s words end with the one more thing to do`);
    }
  }
});

test('predict, then run: the guess in line 1 is right only where it is what the loop comes to', () => {
  const countdown = stepOf<AssemblyLab>(loop, 2);
  const guess = (n: number) => countdown.start.replace('li   a0, 0', `li   a0, ${n}`);
  assert.equal(ran(countdown, countdown.start).right, false);
  assert.match(ran(countdown, countdown.start).says, /still 0/);
  assert.match(ran(countdown, guess(24)).says, /You said 24, and t1 ends at 25/);
  assert.match(ran(countdown, guess(25).replace('t0, 9', 't0, 11')).says, /Only line 1 is yours/);
  assert.equal(ran(countdown, guess(25)).right, true);
});

test('break it, then mend it: the list adds up once it reads where t0 points, and not by writing the sum', () => {
  const mend = stepOf<AssemblyLab>(list, 2);
  assert.match(ran(mend, mend.start).says, /still 11/);
  assert.match(ran(mend, `${mend.start.split('.text')[0]}.text\nla t0, list\naddi t0, t0, 20\nli t2, 14`).says, /did not add it up one number at a time/);
  assert.match(ran(mend, mend.start.replace('3, 1, 4', '3, 2, 4').replace('4(t0)', '0(t0)')).says, /walk over the list 3, 1, 4, 1, 5/);
  assert.equal(ran(mend, mend.start.replace('4(t0)', '0(t0)')).right, true);
});

test('the same walk elsewhere: the largest of the list, and not its sum, its last, or a last that is the largest', () => {
  const largest = stepOf<AssemblyLab>(list, 3);
  const kept = largest.start.replace('add  t2, t2, t3    # this adds it: keep the larger instead', 'bge  t2, t3, skip\nmv   t2, t3\nskip:');
  assert.match(ran(largest, largest.start).says, /the sum/);
  assert.match(ran(largest, largest.start.replace('add  t2, t2, t3', 'mv   t2, t3')).says, /the last number read/);
  assert.match(ran(largest, kept.replace('4, 9, 2, 7', '4, 2, 7, 9')).says, /largest is the last/);
  assert.match(ran(largest, `${largest.start.split('.text')[0]}.text\nla t0, list\naddi t0, t0, 16\nli t2, 9`).says, /did not look at each number/);
  assert.equal(ran(largest, kept).right, true);
  assert.equal(ran(largest, kept.replace('4, 9, 2, 7', '12, 9, 2, 7')).right, true);
});

/** A picture as a check is given it, drawn by a colour for each place as a shader draws it, at time 0. How large and how bright it is
 *  are the shader's own lines: a size of 0.4 and a glow of 0.6, as each declares them. */
const [SIZE, GLOW] = [0.4, 0.6];
type Vec = [number, number, number];
const drawn = (colour: (x: number, y: number) => Vec): Dots => {
  const size = 64;
  const rgb = new Float32Array(size * size * 3);
  const bright = Float32Array.from({ length: size * size }, (_, at) => {
    const [x, y] = [((at % size) + 0.5) / size * 2 - 1, 1 - (Math.floor(at / size) + 0.5) / size * 2];
    const [r, g, b] = colour(x, y).map((each) => Math.min(1, Math.max(0, each))) as Vec;
    rgb.set([r, g, b], at * 3);
    return (r + g + b) / 3;
  });
  return { size, bright, rgb };
};

test('extend it: a second sun, smaller and on the left, beside the first; one sun, or two alike, is not it', () => {
  const two = stepOf<ShaderLab & { check: NonNullable<ShaderLab['check']> }>(dots, 2);
  const [sun, sky]: [Vec, Vec] = [[1, 0.75, 0.3], [0.04, 0.07, 0.16]];
  const suns = (second: [number, number, number] | null) =>
    drawn((x, y) => {
      const far = Math.hypot(x - 0.5, y);
      if (far < SIZE || (second && Math.hypot(x - second[0], y - second[1]) < second[2])) return sun;
      return sky.map((one, k) => one + (sun[k]! * GLOW * 0.1) / far) as Vec;
    });
  assert.match(two.check(suns(null)).says, /There is one sun/);
  assert.match(two.check(suns([-0.5, 0.3, 0.4])).says, /as large as the first/);
  assert.match(two.check(suns([0.3, -0.6, 0.2])).says, /should be at \(−0.5, 0.3\)/);
  assert.equal(two.check(suns([-0.5, 0.3, 0.2])).right, true);
});

test('break it, then mend it: the sea gives the moon back once it asks the place as far above the line', () => {
  const mirror = stepOf<ShaderLab & { check: NonNullable<ShaderLab['check']> }>(moon, 2);
  assert.match(mirror.start, /horizon - deep \+ lean/, 'the mistake is planted where the mirror is');
  // The moon's night as its shader draws it, the mirror's line either way.
  const night = (mended: boolean, bite: [number, number] | null = null) =>
    drawn((x, y) => {
      const [light, edge] = [[1, 0.93, 0.78], 0.1 + SIZE * 0.3];
      const sky = (px: number, py: number): Vec => {
        const far = Math.hypot(px, py - 0.3);
        if (far < edge && (!bite || Math.hypot(px - bite[0], py - 0.3 - bite[1]) > edge)) return light as Vec;
        return [0.03, 0.05, 0.15].map((one, k) => one * (1.4 - py) + (light[k]! * GLOW * 0.06) / Math.max(far, edge)) as Vec;
      };
      const horizon = -0.15;
      if (y > horizon) return sky(x, y);
      const deep = horizon - y;
      const swell = Math.sin(30 / (deep + 0.3));
      const ripple = Math.sin(y * 100);
      const wave = (swell * 0.05 + ripple * 0.02) * deep;
      const lean = swell * 0.3 * deep;
      const seen = sky(x + wave, (mended ? horizon + deep : horizon - deep) + lean);
      return seen.map((one, k) => [0, 0.02, 0.05][k]! + one * (0.5 + 0.2 * swell)) as Vec;
    });
  assert.match(mirror.check(night(false)).says, /still dark/);
  assert.equal(mirror.check(night(true)).right, true);
  assert.equal(moon.check!(night(true)).right, false, 'the first step still wants its crescent');
  assert.equal(moon.check!(night(true, [0.1, 0.05])).right, true, 'a crescent, at the size and glow the code declares');
});

test('the first steps are right at the size and glow their code declares: the sun moved right, and not left in the middle', () => {
  const [sun, sky]: [Vec, Vec] = [[1, 0.75, 0.3], [0.04, 0.07, 0.16]];
  const at = (cx: number) =>
    drawn((x, y) => {
      const far = Math.hypot(x - cx, y);
      return far < SIZE ? sun : (sky.map((one, k) => one + (sun[k]! * GLOW * 0.1) / far) as Vec);
    });
  assert.match(dots.check!(at(0)).says, /still in the middle/);
  assert.match(dots.check!(at(-0.5)).says, /went to the left/);
  assert.equal(dots.check!(at(0.5)).right, true);
  for (const one of [dots, stepOf<ShaderLab>(dots, 2), moon, stepOf<ShaderLab>(moon, 2)])
    assert.match(one.start, /^const float size = 0\.4;.*\nconst float glow = 0\.6;/m, `${one.id} declares the numbers the copies draw with`);
});

test('a lesson of several steps is right once every step is, each answer stays under its own step, and that is kept', () => {
  const held = new Map<string, string>();
  const bench = new Bench(store(held));
  bench.open('loop');
  assert.deepEqual(bench.judged.map((one) => one.file), ['loop', 'loop--2']);
  bench.write('loop', loop.start.replace('t0, 5', 't0, 10'));
  bench.checkProgram();
  assert.deepEqual([bench.answer?.right, bench.lessonRight], [true, false], 'one step of two');
  bench.open('loop--2');
  assert.equal(bench.lab?.id, 'loop--2', 'the step is checked by its own lab');
  bench.write('loop--2', bench.codeOf('loop--2').replace('li   a0, 0', 'li   a0, 25'));
  bench.checkProgram();
  assert.deepEqual([bench.answer?.right, bench.lessonRight, bench.answers.get('loop')?.right, bench.answers.get('loop--2')?.right], [true, true, true, true]);
  bench.write('loop', 'li t0, 1');
  assert.deepEqual([bench.answers.has('loop'), bench.lessonRight], [false, true], 'a step written again says nothing under it, and the lesson stays right');
  const again = new Bench(store(held));
  again.open('loop');
  assert.deepEqual([again.lessonRight, again.answers.size], [true, 0]);
  again.open('list');
  assert.equal(again.lessonRight, false);
});

test('an example of a lesson is run and kept as any file, has no Check my answer, and is no step the lesson waits on', async () => {
  const { packsOf } = await import('./course/packs.ts');
  const { teach } = await import('./tree.ts');
  const lesson = 'Here is a walk.\n\n```file\nwalk.py\n```\n\nNow you.\n\n> **Try it.** Do.\n\n```file\ntotal.py\n```\n\n## What you have built\nA sum.';
  teach(packsOf([{ id: 'ex', name: 'Examples', parts: [{ id: 'ex1', name: '1 · One', lessons: [{ id: 'ex1-total', title: '1 · Walk a list', lesson, file: 'total.py', start: 'def total(n):\n    return 0', tests: "check('x', 1, 1)", examples: [{ id: 'ex1-total--e-walk', file: 'walk.py', start: 'print(1)' }] }] }] }]));
  const held = new Map<string, string>();
  const bench = new Bench(store(held), 'ex1');
  bench.open('ex1-total');
  const { lesson: open, files } = bench.folder;
  const pieces = piecesOf(bench.codeOf(open!.id), files.map(({ id, kind, name }) => ({ id, kind: kind as 'program', name, text: bench.codeOf(id) })));
  assert.deepEqual(pieces.map((one) => one.file ?? one.text.split('\n')[0]), ['Here is a walk.', 'ex1-total--e-walk', 'Now you.', 'ex1-total', '## What you have built']);
  assert.deepEqual([bench.tree.isExample('ex1-total--e-walk'), bench.tree.isExample('ex1-total')], [true, false]);
  assert.deepEqual(bench.judged.map((one) => one.file), ['ex1-total'], 'Check my answer stands under the exercise alone');
  const { sectionsOf } = await import('./page.ts');
  assert.deepEqual(sectionsOf(pieces, bench.tree.isExample).map((one) => [one.name, one.example ?? false]), [['Here is a walk', false], ['walk.py', true], ['Now you', false], ['total.py', false], ['What you have built', false]]);
  bench.write('ex1-total--e-walk', 'print(2)');
  assert.equal(new Bench(store(held), 'ex1').codeOf('ex1-total--e-walk'), 'print(2)', 'what is written in an example is kept');
});

/** A lesson of two steps of a program, the second going on from the first, with its first open. Its check runs the program, which
 *  takes a while: what it finds is given to `said` with the file and the text it began on. */
const twoSteps = async () => {
  const { packsOf } = await import('./course/packs.ts');
  const { teach } = await import('./tree.ts');
  const lesson = 'Add them up.\n\n```file\nsum.py\n```\n\nThen the mean.\n\n```file\nmean.py\n```';
  const step = { id: 'cg1-sum--2', file: 'mean.py', start: 'print(total)', tests: "check('y', 1, 1)", on: true };
  teach(packsOf([{ id: 'cg', name: 'Checked', parts: [{ id: 'cg1', name: '1 · One', lessons: [{ id: 'cg1-sum', title: '1 · Add up', lesson, file: 'sum.py', start: 'total = 0', tests: "check('x', 1, 1)", steps: [step] }] }] }]));
  const bench = new Bench(store(), 'cg1');
  bench.open('cg1-sum');
  assert.deepEqual([bench.judged.map((one) => one.file), [...bench.waiting]], [['cg1-sum', 'cg1-sum--2'], ['cg1-sum--2']]);
  bench.write('cg1-sum', 'total = 1');
  return { bench, began: { file: 'cg1-sum', text: bench.codeOf('cg1-sum') } };
};
const passed = { right: true, says: 'Every check passed.' };

test('a check started on a cell that is changed before it ends gives no verdict, marks nothing right and begins no next step', async () => {
  const { bench, began } = await twoSteps();
  bench.write('cg1-sum', 'total = ');
  assert.deepEqual(bench.said(passed, began), { right: false, says: CHECK_CHANGED }, 'what was found is thrown away, and that is what is answered');
  assert.deepEqual([bench.answer?.says, bench.answers.get('cg1-sum')?.says], [CHECK_CHANGED, CHECK_CHANGED], 'the cell says so in one sentence');
  assert.deepEqual([bench.lessonRight, [...bench.waiting]], [false, ['cg1-sum--2']], 'nothing is right, and the next step still waits');
  assert.equal(bench.codeOf('cg1-sum--2'), bench.tree.came('cg1-sum--2'), 'nor is it begun from the changed code');
});

test('a check that ends on the code it began on is as before: kept, right, and the next step begun from it', async () => {
  const { bench, began } = await twoSteps();
  assert.equal(bench.said(passed, began), passed);
  assert.deepEqual([bench.answer, bench.answers.get('cg1-sum')], [passed, passed]);
  assert.deepEqual([...bench.waiting], [], 'the next step no longer waits');
  assert.ok(bench.codeOf('cg1-sum--2').startsWith('total = 1'), 'and begins as what the learner wrote');
});

test('a check whose cell was left as it was, for the next, is kept for that cell, which is right and begins the step after it', async () => {
  const { bench, began } = await twoSteps();
  bench.open('cg1-sum--2');
  assert.equal(bench.said(passed, began), passed, 'going to another cell is no change of the code');
  assert.deepEqual([bench.answer, bench.answers.get('cg1-sum'), bench.answers.has('cg1-sum--2')], [null, passed, false], 'it is said under its own cell, and of none other');
  assert.deepEqual([...bench.waiting], [], 'it is right');
  assert.ok(bench.codeOf('cg1-sum--2').startsWith('total = 1'), 'and the step after it begins, though it is the one open');
});

test('a shader checked while another cell was opened says so under its own cell, and keeps nothing: its picture may be of the other', async () => {
  const { bench, began } = await twoSteps();
  bench.open('cg1-sum--2');
  assert.deepEqual(bench.said(passed, { ...began, open: true }), { right: false, says: CHECK_LEFT });
  assert.deepEqual([bench.answer, bench.answers.get('cg1-sum')?.says, [...bench.waiting]], [null, CHECK_LEFT, ['cg1-sum--2']]);
});

test('a verdict thrown away reads as its sentence alone, and one that judged reads as right or not yet before it', async () => {
  const { bench, began } = await twoSteps();
  bench.write('cg1-sum', 'total = ');
  const thrown = bench.said(passed, began);
  assert.deepEqual([verdictOf(thrown), thrown.says], [null, CHECK_CHANGED]);
  assert.equal(verdictOf({ right: false, says: CHECK_LEFT }), null);
  assert.deepEqual([verdictOf(passed), verdictOf({ right: false, says: 'It prints 3.' })], ['That is it.', 'Not yet.']);
});

/** A part that ships with one lesson, whose second step goes on from the first: `own` is that step's own code, and null where the step did
 *  not come yet, though the words name it. */
const goingOn = async (part: string, own: string | null) => {
  const { packsOf } = await import('./course/packs.ts');
  const { SETS, teach } = await import('./tree.ts');
  const id = `${part}-hello`;
  const lesson = 'Say hello.\n\n```file\nhello.py\n```\n\nThen count.\n\n```file\ncount.py\n```';
  const steps = own === null ? [] : [{ id: `${id}--s-count`, file: 'count.py', start: own, tests: "check('y', 1, 1)", on: true }];
  SETS[part] = packsOf([{ id: part, name: 'Going on', parts: [{ id: part, name: '1 · One', lessons: [{ id, title: '1 · Hello', lesson, file: 'hello.py', start: 'hello = 0', tests: "check('x', 1, 1)", steps }] }] }])[0]!.parts[0]!.lessons;
  teach([], true);
};
const MINE = 'hello = 1  # mine';
/** Somebody who had the first step right before the second one came, and opens the lesson with it there. `then` is what they did between. */
const rightBefore = async (part: string, own: string, then: (bench: Bench) => void = () => {}) => {
  const held = new Map<string, string>();
  const [id, step] = [`${part}-hello`, `${part}-hello--s-count`];
  await goingOn(part, null);
  const before = new Bench(store(held), part, { ships: true });
  before.open(id);
  before.write(id, MINE);
  before.said(passed, { file: id, text: MINE });
  assert.deepEqual([before.judged.length, before.lessonRight, before.tree.get(step)], [1, true, null]);
  await goingOn(part, own);
  then(before);
  const open = () => {
    const bench = new Bench(store(held), part, { ships: true });
    bench.open(id);
    return bench;
  };
  return { held, id, step, open };
};

for (const [n, [what, own, begun]] of ([['nothing of its own', '', MINE], ['code of its own', 'print(hello)', `${MINE}\n\n\nprint(hello)`]] as const).entries()) {
  test(`a step with ${what} that came after the one above was right begins as the learner’s code there once the lesson is opened`, async () => {
    const { step, id, open } = await rightBefore(`go${n}`, own);
    const bench = open();
    assert.deepEqual([bench.judged.map((one) => one.file), [...bench.waiting]], [[id, step], []]);
    assert.deepEqual([bench.codeOf(step), bench.codeOf(id)], [begun, MINE]);
  });

  test(`a step with ${what} in a lesson that is done begins so too, also where it is said to be done after it was opened`, async () => {
    const { held, step, open } = await rightBefore(`gd${n}`, own);
    held.delete('moonforge.right');
    const bench = open();
    assert.deepEqual([bench.codeOf(step), [...bench.waiting]], [own, [step]], 'neither right above nor done, it waits');
    bench.isDone = () => true;
    assert.deepEqual([bench.codeOf(step), [...bench.waiting]], [begun, []]);
  });

  test(`a step with ${what} that the learner wrote in or emptied is never written over as the lesson is opened`, async () => {
    const { step, open } = await rightBefore(`gw${n}`, own);
    for (const mine of ['count = 3', '']) {
      const bench = open();
      bench.write(step, mine);
      const again = open();
      again.isDone = () => true;
      assert.equal(again.codeOf(step), mine);
      again.said(passed, { file: again.judged[0]!.file, text: MINE });
      assert.equal(again.codeOf(step), mine, 'nor as the one above is right once more');
    }
  });
}

test('in a lesson that is done with nothing written above, a step that goes on is left for when the one above is right', async () => {
  await goingOn('gn', '');
  const bench = new Bench(store(), 'gn', { ships: true });
  bench.open('gn-hello');
  bench.isDone = () => true;
  assert.equal(bench.codeOf('gn-hello--s-count'), '', 'the code above is not theirs');
  bench.write('gn-hello', MINE);
  bench.said(passed, { file: 'gn-hello', text: MINE });
  assert.equal(bench.codeOf('gn-hello--s-count'), MINE);
});

test('a step that goes on and adds nothing is read; a first program, an example and a step that begins anew with no code are not', async () => {
  const { packsOf } = await import('./course/packs.ts');
  const read = (first: object, step: object, example: object = {}) => {
    const lesson = { id: 'em-a', title: '1 · A', lesson: 'Words.', file: 'a.py', start: 'a = 1', ...first, steps: [{ id: 'em-a--s-b', file: 'b.py', start: '', ...step }], examples: [{ id: 'em-a--e-c', file: 'c.py', start: 'c = 1', ...example }] };
    return packsOf([{ id: 'em', name: 'Empty', parts: [{ id: 'em', name: '1 · One', lessons: [lesson] }] }])[0]!.parts[0]!.lessons.map((one) => [one.id, ...(one.steps ?? []).map((each) => each.id)]);
  };
  assert.deepEqual(read({}, { on: true }), [['em-a', 'em-a--s-b', 'em-a--e-c']]);
  assert.deepEqual(read({}, {}), [['em-a', 'em-a--e-c']], 'it begins anew');
  assert.deepEqual(read({}, { on: true, start: undefined }), [['em-a', 'em-a--e-c']], 'its start is no text');
  assert.deepEqual(read({}, { on: true }, { start: '', on: true }), [['em-a', 'em-a--s-b']], 'an example with no code');
  assert.deepEqual(read({ start: '', on: true }, { on: true }), [], 'a first program with no code');
});

test('a step that goes on from the one above is folded until that step is right, and then begins as what the learner wrote there', () => {
  const steps = [{ at: 1, file: 'one' }, { at: 3, file: 'two' }, { at: 5, file: 'three' }];
  const goesOn = (file: string) => file === 'two';
  assert.deepEqual([...waitingOf(steps, goesOn, new Set())], ['two'], 'folded while the step above is not right');
  assert.deepEqual([...waitingOf(steps, goesOn, new Set(['one']))], [], 'open once it is');
  assert.deepEqual([...waitingOf(steps, () => true, new Set())], ['two', 'three'], 'the first step never waits');
  assert.equal(stepBefore(steps, 'two')?.file, 'one');
  assert.equal(stepBefore(steps, 'one'), null);
  // The course packs a step that goes on as the answer above with its own code after it: only its own is kept of that.
  const answer = 'total = sum(numbers)\nprint(total)\n';
  assert.equal(ownStart(`total = sum(numbers)\nprint(total)\n\n\nprint(total / len(numbers))\n`, answer), 'print(total / len(numbers))\n');
  assert.equal(ownStart(answer, answer), '');
  assert.equal(ownStart('print(1)\n', answer), 'print(1)\n', 'a start that is not built on the answer is all its own');
  // What it begins with is the learner's own code, never the packed answer.
  const mine = 'total = 0\nfor n in numbers:\n    total += n\nprint(total)\n';
  const begun = carried(mine, 'print(total / len(numbers))\n');
  assert.equal(begun, 'total = 0\nfor n in numbers:\n    total += n\nprint(total)\n\n\nprint(total / len(numbers))\n');
  assert.ok(!begun.includes('sum(numbers)'), 'the packed answer is not in it');
  assert.equal(carried(mine, ''), mine);
});
