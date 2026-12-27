import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { ProgramLab } from './labs.ts';
import { keptIn, Places } from './places.ts';
import { renamedIn, stepNames, STEPS_NAMED } from './restepped.ts';
import { DONE, doneIn, RIGHT, rightIn } from './progress.ts';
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
