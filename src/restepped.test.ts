import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { ProgramLab } from './labs.ts';
import { keptIn, Places } from './places.ts';
import { carryIn, renamedIn, stepNames, STEPS_NAMED } from './restepped.ts';
import { AGAIN, againOf, askAgain, DONE, doneIn, markRight, RIGHT, rightIn } from './progress.ts';
import { SETS, teach, Tree } from './tree.ts';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
const ships = (part: string, ...labs: ProgramLab[]) => {
  SETS[part] = labs;
  teach([], true);
};
const lesson = (id: string, steps: ProgramLab[] = []): ProgramLab => ({ kind: 'program', id, title: 'A', lesson: 'Words.', start: 'print("a")', file: 'a.py', ...(steps.length ? { steps } : {}) });
const step = (id: string, file: string, start = `print("${file}")`): ProgramLab => ({ kind: 'program', id, title: 'A, a step', lesson: 'Words.', start, file });

test('a step put in before another leaves what a person wrote, and what was right, on the step it belongs to', () => {
  const kept = store();
  ships('r1', lesson('r1-a', [step('r1-a--s-b', 'b.py'), step('r1-a--s-c', 'c.py')]));
  let tree = new Tree(kept, 'r1', true);
  tree.write('r1-a--s-c', 'mine');
  kept.write(RIGHT, JSON.stringify(['r1-a--s-b', 'r1-a--s-c']));
  ships('r1', lesson('r1-a', [step('r1-a--s-b', 'b.py'), step('r1-a--s-x', 'x.py'), step('r1-a--s-c', 'c.py')]));
  tree = new Tree(kept, 'r1', true);
  assert.deepEqual(
    tree.all.filter((one) => one.kind === 'program').map((one) => [one.name, tree.words(one.id)]),
    [['a.py', 'print("a")'], ['b.py', 'print("b.py")'], ['c.py', 'mine'], ['x.py', 'print("x.py")']],
  );
  assert.deepEqual([...rightIn(kept.read(RIGHT))], ['r1-a--s-b', 'r1-a--s-c'], 'and nothing is right that was not answered');
});

test('a step that goes on and adds nothing is put into a part that ships, also beside code of theirs, and what was right and done stays', () => {
  const kept = store();
  const without = { ...lesson('r6-a'), lesson: 'Words.\n\n```file\na.py\n```\n\nThen.\n\n```file\nb.py\n```' };
  ships('r6', without);
  new Tree(kept, 'r6', true).write('r6-a', 'mine');
  kept.write(RIGHT, JSON.stringify(['r6-a']));
  kept.write(DONE, JSON.stringify(['c:r6:l-r6-a']));
  ships('r6', { ...without, steps: [{ ...step('r6-a--s-b', 'b.py', ''), on: true }] });
  const tree = new Tree(kept, 'r6', true);
  assert.deepEqual(tree.children('f-r6-a').map((one) => one.id), ['l-r6-a', 'r6-a', 'r6-a--s-b']);
  assert.deepEqual([tree.words('r6-a'), [...rightIn(kept.read(RIGHT))], [...doneIn(kept.read(DONE)!)]], ['mine', ['r6-a'], ['c:r6:l-r6-a']]);
});

test('a step whose code changed as it shipped is no longer marked right, and one that did not change still is', () => {
  const kept = store();
  ships('r2', lesson('r2-a', [step('r2-a--s-b', 'b.py'), step('r2-a--s-c', 'c.py')]));
  new Tree(kept, 'r2', true);
  kept.write(RIGHT, JSON.stringify(['r2-a', 'r2-a--s-b', 'r2-a--s-c']));
  ships('r2', lesson('r2-a', [step('r2-a--s-b', 'b.py', 'print("another")'), step('r2-a--s-c', 'c.py')]));
  new Tree(kept, 'r2', true);
  assert.deepEqual([...rightIn(kept.read(RIGHT))], ['r2-a', 'r2-a--s-c']);
});

const READS = 'ASK = """Read it.\n# Rules\n"""\nfor n in [3]:\n    # what it says\n    print(ASK, n)  # said\n';
/** Someone who was right in both files of a lesson of part `of`, whose second then ships as `now`: as the app has it once it is read anew. */
const shipsAgain = (of: string, now: string, { mine = null as string | null, more = {} as Partial<ProgramLab> } = {}) => {
  const kept = store();
  const [one, two] = [`${of}-a`, `${of}-a--s-b`];
  ships(of, lesson(one, [step(two, 'b.py', READS)]));
  const first = new Tree(kept, of, true);
  if (mine !== null) first.write(two, mine);
  markRight(kept, one, two);
  kept.write(DONE, JSON.stringify([`c:${of}:l-${one}`]));
  ships(of, { ...lesson(one, [{ ...step(two, 'b.py', now), ...more } as ProgramLab]), lesson: 'Newer words.' });
  new Tree(kept, of, true);
  return { kept, one, two, tree: new Tree(kept, of, true) };
};

test('a step that was right stays right where only its comments, an empty line or a space at a line’s end changed as it shipped', () => {
  const same: [string, string][] = [
    ['another comment', READS.replace('# what it says', '# what it asks for')],
    ['another comment after code', READS.replace('# said', '# printed')],
    ['a comment more', `# First of all.\n${READS}`],
    ['an empty line more', READS.replace('for n', '\nfor n')],
    ['a space at a line’s end', READS.replace('[3]:', '[3]: ')],
  ];
  for (const [at, [what, now]] of same.entries()) {
    const { kept, one, two, tree } = shipsAgain(`r7${at}`, now);
    assert.deepEqual([...tree.right], [one, two], what);
    assert.deepEqual([[...tree.toAnswerAgain], kept.read(AGAIN)], [[], null], what);
    assert.equal(tree.words(two), now, 'and it reads as it ships now');
  }
});

test('a step whose code changed as it shipped is to be answered again, which is said until it is right again, also once all is read anew', () => {
  const other: [string, string][] = [
    ['another number', READS.replace('[3]', '[4]')],
    ['another name', READS.replaceAll('n in', 'm in').replace(', n)', ', m)')],
    ['another indent', READS.replace('    print', 'print')],
    ['a # line between three quotes', READS.replace('# Rules', '# The rules')],
  ];
  for (const [at, [what, now]] of other.entries()) {
    const { kept, one, two, tree } = shipsAgain(`r8${at}`, now);
    assert.deepEqual([[...tree.right], [...tree.toAnswerAgain]], [[one], [two]], what);
    assert.deepEqual([...doneIn(kept.read(DONE))], [`c:r8${at}:l-${one}`], 'a lesson that is done stays done');
    markRight(kept, two);
    const anew = new Tree(kept, `r8${at}`, true);
    assert.deepEqual([[...anew.right], [...anew.toAnswerAgain], kept.read(AGAIN)], [[one, two], [], '[]'], what);
  }
});

test('a step that was never right is not said to have been, however its code changed', () => {
  const kept = store();
  ships('r9', lesson('r9-a', [step('r9-a--s-b', 'b.py')]));
  new Tree(kept, 'r9', true);
  ships('r9', lesson('r9-a', [step('r9-a--s-b', 'b.py', 'print(4)')]));
  assert.deepEqual([...new Tree(kept, 'r9', true).toAnswerAgain], []);
});

test('a step whose checks alone changed as it shipped stays right: a check that was mended is no fault of the learner’s', () => {
  for (const [of, more] of [['r10', { tests: 'check(4)' }], ['r14', { expect: ['4'] }], ['r15', { tests: undefined, anyOrder: ['4', '5'] }]] as const) {
    const { one, two, tree } = shipsAgain(of, READS, { more: more as Partial<ProgramLab> });
    assert.deepEqual([[...tree.right], [...tree.toAnswerAgain]], [[one, two], []], JSON.stringify(more));
  }
});

test('the first program of a lesson stays right where its code changed, as it was', () => {
  const kept = store();
  ships('r11', lesson('r11-a'));
  new Tree(kept, 'r11', true);
  markRight(kept, 'r11-a');
  ships('r11', { ...lesson('r11-a'), start: 'print("another")' });
  const tree = new Tree(kept, 'r11', true);
  assert.deepEqual([[...tree.right], [...tree.toAnswerAgain]], [['r11-a'], []]);
});

test('what a learner wrote in a step is never touched, and the newer version is offered them, also where only its comments changed', () => {
  for (const [of, now, right] of [['r12', READS.replace('# said', '# printed'), true], ['r13', READS.replace('[3]', '[4]'), false]] as const) {
    const { two, tree } = shipsAgain(of, now, { mine: 'mine = 1  # so' });
    assert.equal(tree.words(two), 'mine = 1  # so');
    assert.deepEqual(tree.update(`${of}-a`).map((one) => [one.step, one.mine, one.theirs]), [[two, 'mine = 1  # so', now]]);
    assert.deepEqual([tree.right.has(two), tree.toAnswerAgain.has(two)], [right, !right]);
  }
});

const STANDS = 'def add(a, b):\n    return a\n\n\ndef twice(a):\n    return add(a, a)\n\n\nprint(twice(2))  # four\n';
const SAYS = STANDS.replace('return a\n', 'return 0  # placeholder: replace this line\n').replace('# four', '# it should say 4');
const WROTE = STANDS.replace('return a\n', 'return a + b\n');
/** Someone who has a lesson's first program and its step `b.py`, each begun as STANDS, wrote `mine` in both and was right in both. Then both
 *  ship as `now`. */
const marksCame = (of: string, mine: string | null, now = SAYS) => {
  const kept = store();
  const [one, two] = [`${of}-a`, `${of}-a--s-b`];
  ships(of, { ...lesson(one, [step(two, 'b.py', STANDS)]), start: STANDS });
  const first = new Tree(kept, of, true);
  if (mine !== null) for (const id of [one, two]) first.write(id, mine);
  markRight(kept, one, two);
  ships(of, { ...lesson(one, [step(two, 'b.py', now)]), start: now });
  new Tree(kept, of, true);
  const tree = new Tree(kept, of, true);
  return { one, two, tree, marks: [[...tree.right], [...tree.toAnswerAgain]], said: tree.update(one).map((each) => [each.step ?? each.field, each.theirs]), mark: tree.markOf(tree.get(`f-${one}`)!) };
};

test('a step and a first program that were right stay so where a line that stood in was replaced by one that says so, and nothing is said to who wrote there', () => {
  const { one, two, tree, marks, said, mark } = marksCame('r16', WROTE);
  assert.deepEqual([marks, said, mark], [[[one, two], []], [], null]);
  assert.deepEqual([tree.words(one), tree.words(two)], [WROTE, WROTE], 'and what they wrote is as it was');
});

test('where the line that stood in is there still, they are offered the newer version, and what was right stays right', () => {
  const mine = `${STANDS}print(add(1, 2))\n`;
  const { one, two, tree, marks, said, mark } = marksCame('r17', mine);
  assert.deepEqual([marks, said, mark], [[[one, two], []], [['code', SAYS], [two, SAYS]], 'update']);
  assert.deepEqual([tree.words(one), tree.words(two)], [mine, mine]);
});

test('a cell never written in begins with the new line, and one that was right stays so', () => {
  const { one, two, tree, marks, said } = marksCame('r18', null);
  assert.deepEqual([tree.words(one), tree.words(two), marks, said], [SAYS, SAYS, [[one, two], []], []]);
});

test('a step whose other code changed with the line that stood in is to be answered again, and its newer version is offered', () => {
  const now = SAYS.replace('twice(2)', 'twice(3)');
  const { one, two, marks, said } = marksCame('r19', WROTE, now);
  assert.deepEqual([marks, said], [[[one], [two]], [['code', now], [two, now]]]);
});

test('a version that came after says what it changed, though they had replaced what stood in before the one between', () => {
  const kept = store();
  const [one, two] = ['r20-a', 'r20-a--s-b'];
  const comes = (now: string) => (ships('r20', { ...lesson(one, [step(two, 'b.py', now)]), start: now }), new Tree(kept, 'r20', true));
  const tree = comes(STANDS);
  for (const id of [one, two]) tree.write(id, WROTE);
  assert.deepEqual(comes(SAYS).update(one), []);
  const later = SAYS.replace('twice(2)', 'twice(3)');
  assert.deepEqual(comes(later).update(one).map((each) => each.theirs), [later, later]);
});

test('a step that is to be answered again under its old name is so under its new one', () => {
  const kept = store();
  askAgain(kept, 'x-a--2');
  carryIn(kept, new Map([['x-a--2', 'x-a--s-b']]));
  assert.deepEqual([...againOf(kept)], ['x-a--s-b']);
});

test('an id is renamed only as a whole word, in what is kept as JSON and in a line of the lessons done', () => {
  const names = new Map([['x-a--2', 'x-a--s-b']]);
  assert.equal(renamedIn('["x-a--2","x-a--20","c:p:x-a--2","yx-a--2"]', names), '["x-a--s-b","x-a--20","c:p:x-a--s-b","yx-a--2"]');
});

test('a step’s old name is found as it was taken, by its file, though a step was put in before it since', () => {
  const kept = store();
  kept.write('moonforge.taken', JSON.stringify({ order: ['r3-a'], fresh: [], lessons: { 'r3-a': { kind: 'program', title: 'A', file: 'a.py', words: 'Words.', code: '', steps: [{ id: 'r3-a--2', kind: 'program', file: 'b.py', code: '' }, { id: 'r3-a--3', kind: 'program', file: 'c.py', code: '' }] } } }));
  ships('r3', lesson('r3-a', [step('r3-a--s-x', 'x.py'), step('r3-a--s-b', 'b.py'), step('r3-a--s-c', 'c.py')]));
  assert.deepEqual([...stepNames('r3', kept)], [['r3-a--2', 'r3-a--s-b'], ['r3-a--3', 'r3-a--s-c']]);
  assert.deepEqual([...stepNames('r3', store())], [['r3-a--2', 'r3-a--s-x'], ['r3-a--3', 'r3-a--s-b'], ['r3-a--4', 'r3-a--s-c']], 'by its place where nothing was taken');
  ships('r4', { ...lesson('r4-a', [step('r4-a--2', 'b.py')]) });
  assert.deepEqual([...stepNames('r4', store())], [], 'a lesson that keeps its numbers is left as it is');
});

/** An install whose course part was kept while its steps were named by their place: code, runs and what it came to, a right answer, the
 *  open file, the part's tree and what was taken, a lesson done, and a tab. */
const before = () => {
  const held = new Map<string, string>();
  const kept = store(held);
  const was = { at: 'home', all: [{ id: 'home', name: 'AI Fundamentals', projects: [{ id: 'cs', name: 'Course', parts: [{ id: 'p1', name: '1 · Part', begins: 'r5' }], last: 'p1' }], last: 'cs' }], came: ['apart', 'fundamentals', 'rfspace', 'lessons', 'loop', 'list', 'pictures', 'gpu1', 'gpu2', 'series', 'r5'] };
  held.set('moonforge.workspaces', JSON.stringify(was));
  ships('r5', lesson('r5-a', [step('r5-a--2', 'b.py'), step('r5-a--3', 'c.py')]));
  const part = keptIn(kept, 'p1');
  const tree = new Tree(part, 'r5', true);
  tree.write('r5-a--3', 'my c');
  tree.move('r5-a--3', tree.get('r5-a--3')!.in, 0);
  part.write('moonforge.runs.r5-a--3', '[{"at":1,"code":"my c"}]');
  part.write('moonforge.ran.r5-a--3', '{"code":"my c","came":{}}');
  part.write(RIGHT, JSON.stringify(['r5-a', 'r5-a--3']));
  part.write('moonforge.open', 'r5-a--3');
  held.set(DONE, JSON.stringify(['c:p1:l-r5-a', 'c:p1:r5-a--3']));
  held.set('moonforge.tabs', JSON.stringify({ t1: { part: 'p1', lesson: 'r5-a--3', name: 'A', scroll: 0, cell: 2 } }));
  // The course ships with its steps named after their files, one put in before them.
  ships('r5', lesson('r5-a', [step('r5-a--s-x', 'x.py'), step('r5-a--s-b', 'b.py'), step('r5-a--s-c', 'c.py')]));
  return { held, kept, part };
};

test('what was kept under a step’s old name is carried to its new one once, as the app starts, with nothing lost', () => {
  const { held, kept, part } = before();
  const places = new Places(kept, [], { known: true });
  assert.equal(places.partOf('p1')?.begins, 'r5');
  assert.deepEqual([part.read('moonforge.code.r5-a--s-c'), part.read('moonforge.runs.r5-a--s-c'), part.read('moonforge.ran.r5-a--s-c')], ['my c', '[{"at":1,"code":"my c"}]', '{"code":"my c","came":{}}']);
  assert.deepEqual([...rightIn(part.read(RIGHT))], ['r5-a', 'r5-a--s-c']);
  assert.equal(part.read('moonforge.open'), 'r5-a--s-c');
  assert.ok(doneIn(held.get(DONE)!).has('c:p1:r5-a--s-c'));
  assert.equal(JSON.parse(held.get('moonforge.tabs')!).t1.lesson, 'r5-a--s-c');
  assert.ok(JSON.parse(held.get('moonforge.workspaces')!).came.includes(STEPS_NAMED), 'and it is said to be done');
  const tree = new Tree(part, 'r5', true);
  assert.deepEqual(
    tree.all.filter((one) => one.kind === 'program').map((one) => [one.id, tree.words(one.id)]),
    [['r5-a--s-c', 'my c'], ['r5-a', 'print("a")'], ['r5-a--s-b', 'print("b.py")'], ['r5-a--s-x', 'print("x.py")']],
    'their code is on the step it was written in, where they put it, and the step that came is beside it',
  );
  assert.ok(!tree.all.some((one) => /--\d+$/.test(one.id)), 'no step is left under its old name');
});

test('a second start carries nothing, so what was done since stays as it is', () => {
  const { kept, part } = before();
  new Places(kept, [], { known: true });
  part.write('moonforge.code.r5-a--s-c', 'later');
  part.write('moonforge.code.r5-a--3', 'stale');
  part.write(RIGHT, JSON.stringify(['r5-a--3']));
  new Places(kept, [], { known: true });
  assert.equal(part.read('moonforge.code.r5-a--s-c'), 'later');
  assert.deepEqual([...rightIn(part.read(RIGHT))], ['r5-a--3']);
});

test('where the courses could not be read nothing is carried, nor said to be, so that it is done once they can', () => {
  const { held, kept, part } = before();
  new Places(kept, [], { known: false });
  assert.equal(part.read('moonforge.code.r5-a--s-c'), null);
  assert.ok(!(JSON.parse(held.get('moonforge.workspaces')!).came as string[]).includes(STEPS_NAMED));
});

test('a fresh install has nothing to carry, and is said to have carried it', () => {
  const held = new Map<string, string>();
  new Places(store(held), [], { known: true });
  assert.ok(JSON.parse(held.get('moonforge.workspaces')!).came.includes(STEPS_NAMED));
});
