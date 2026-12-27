import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { DONE, markDone, markRight, RIGHT, rightIn } from './progress.ts';
import type { ProgramLab } from './labs.ts';
import type { Pack } from './course/packs.ts';
import { Bench } from './bench.ts';
import { keptIn, Places, shipped, treeIn } from './places.ts';
import { SETS, teach, Tree } from './tree.ts';
import { fieldName } from './updates.ts';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
const lab = (id: string, title: string, words = `The words of ${title}.`, start = `print("${id}")`): ProgramLab => ({ kind: 'program', id, title, lesson: words, start, file: `${id.split('-').at(-1)}.py` });
/** A version of a part's lessons ships: what the app reads from then on. */
const ships = (part: string, ...labs: ProgramLab[]) => {
  SETS[part] = labs;
  teach([], true);
};
/** The lessons of a part as they stand at its top, with what is in each folder. */
const shape = (tree: Tree, from: string | null = null): unknown[] => tree.children(from).filter((one) => one.kind !== 'conversation').map((one) => (one.kind === 'folder' ? { [one.name]: shape(tree, one.id) } : one.name));
/** Three lessons of a part, a, b and c, whose ids are of that part as a course's are. */
const abc = (part: string) => [lab(`${part}-a`, '01 · A'), lab(`${part}-b`, '02 · B'), lab(`${part}-c`, '03 · C')] as const;

test('the first start takes what is there as it is: nothing is marked, moved or lost, and what was written stays', () => {
  const [A, B] = abc('u1');
  ships('u1', A, B);
  // What was kept before there was a record of what was taken: a tree arranged, words written.
  const held = new Map([['moonforge.code.l-u1-a', 'My words.']]);
  const kept = store(held);
  const before = new Tree(kept, 'u1');
  before.move('f-u1-b', null, 0);
  const tree = new Tree(kept, 'u1', true);
  assert.deepEqual(shape(tree), [{ '02 · B': ['Lesson', 'b.py'] }, { '01 · A': ['Lesson', 'a.py'] }]);
  assert.equal(tree.words('l-u1-a'), 'My words.');
  assert.deepEqual(tree.all.map((one) => tree.markOf(one)).filter(Boolean), []);
  assert.deepEqual(tree.update('u1-a'), []);
  assert.deepEqual(Object.keys(JSON.parse(held.get('moonforge.taken')!).lessons), ['u1-a', 'u1-b'], 'what ships is what was taken');
});

test('what only the newer version changed is taken quietly: words, code, names and places', () => {
  const [A, B, C] = abc('u2');
  ships('u2', A, B, C);
  const kept = store();
  new Tree(kept, 'u2', true);
  ships('u2', lab('u2-c', '01 · C'), { ...A, title: '02 · A, again', lesson: 'Newer words.', start: 'print(2)' }, lab('u2-b', '03 · B'));
  const tree = new Tree(kept, 'u2', true);
  assert.deepEqual(shape(tree), [{ '01 · C': ['Lesson', 'c.py'] }, { '02 · A, again': ['Lesson', 'a.py'] }, { '03 · B': ['Lesson', 'b.py'] }]);
  assert.deepEqual([tree.words('l-u2-a'), tree.words('u2-a')], ['Newer words.', 'print(2)']);
  assert.deepEqual(tree.all.map((one) => tree.markOf(one)).filter(Boolean), [], 'and nothing says so');
});

test('what only the person changed stays theirs as a newer version comes', () => {
  const [A, B] = abc('u3');
  ships('u3', A, B);
  const kept = store();
  const first = new Tree(kept, 'u3', true);
  first.write('l-u3-a', 'My words.');
  first.write('u3-a', 'my code');
  first.rename('f-u3-b', 'Mine, B');
  first.move('f-u3-b', null, 0);
  ships('u3', A, B, lab('u3-c', '03 · C'));
  const tree = new Tree(kept, 'u3', true);
  assert.deepEqual([tree.words('l-u3-a'), tree.words('u3-a')], ['My words.', 'my code']);
  assert.deepEqual(shape(tree), [{ 'Mine, B': ['Lesson', 'b.py'] }, { '03 · C': ['Lesson', 'c.py'] }, { '01 · A': ['Lesson', 'a.py'] }], 'one that is new comes after the one it ships after');
  assert.deepEqual([tree.update('u3-a'), tree.update('u3-b')], [[], []]);
});

test('where both changed a lesson theirs stays, the lesson says an update is there, and Keep mine and Take theirs settle it', () => {
  const [A, B] = abc('u4');
  ships('u4', A, B);
  const kept = store();
  const first = new Tree(kept, 'u4', true);
  first.write('l-u4-a', 'My words.');
  first.write('u4-b', 'my code');
  ships('u4', { ...A, lesson: 'Newer words.' }, { ...B, start: 'print("newer")' });
  const tree = new Tree(kept, 'u4', true);
  assert.equal(tree.words('l-u4-a'), 'My words.', 'theirs is what is seen');
  assert.deepEqual(tree.update('u4-a'), [{ field: 'words', mine: 'My words.', theirs: 'Newer words.' }]);
  assert.deepEqual(tree.update('u4-b'), [{ field: 'code', mine: 'my code', theirs: 'print("newer")' }]);
  assert.deepEqual(['f-u4-a', 'f-u4-b'].map((id) => tree.markOf(tree.get(id)!)), ['update', 'update']);
  assert.deepEqual(new Tree(kept, 'u4', true).update('u4-a').length, 1, 'it says so until it is settled');
  tree.settle('u4-a', false);
  assert.deepEqual([tree.words('l-u4-a'), tree.update('u4-a'), tree.markOf(tree.get('f-u4-a')!)], ['My words.', [], null]);
  tree.settle('u4-b', true);
  assert.deepEqual([tree.words('u4-b'), tree.update('u4-b')], ['print("newer")', []]);
  const again = new Tree(kept, 'u4', true);
  assert.deepEqual([again.words('l-u4-a'), again.words('u4-b'), again.update('u4-a'), again.update('u4-b')], ['My words.', 'print("newer")', [], []], 'and it stays settled');
  // Kept, theirs is a change of their own: a newer version of something else of it is taken still.
  ships('u4', { ...A, lesson: 'Newer words.', title: '01 · A, renamed' }, { ...B, start: 'print("newer")' });
  const third = new Tree(kept, 'u4', true);
  assert.deepEqual([third.get('f-u4-a')!.name, third.words('l-u4-a'), third.update('u4-a')], ['01 · A, renamed', 'My words.', []]);
});

test('a lesson that ships, deleted and put back, has its marks and what was taken of it as they were: an update that waited waits still', () => {
  const [A, B, C] = abc('u4b');
  ships('u4b', A, B, C);
  const whole = store();
  const kept = keptIn(whole, 'u4b');
  const first = new Tree(kept, 'u4b', true);
  first.write('l-u4b-b', 'My words.');
  markRight(kept, 'u4b-b');
  markDone(whole, 'u4b:l-u4b-b');
  ships('u4b', A, { ...B, lesson: 'Newer words.' }, C);
  // The part is not open: each time it is looked at it is read anew, and merged with what ships.
  const tree = () => new Tree(kept, 'u4b', true);
  const said = () => [shape(tree()), tree().words('l-u4b-b'), tree().update('u4b-b'), tree().markOf(tree().get('f-u4b-b')!), kept.read(RIGHT), whole.read(DONE), kept.read('moonforge.taken')];
  const was = said();
  assert.deepEqual(was[2], [{ field: 'words', mine: 'My words.', theirs: 'Newer words.' }]);
  const taken = tree().remove('f-u4b-b');
  assert.ok(typeof taken !== 'string');
  const mine = tree().add('program', 'mine.py', null);
  tree().putBack(taken);
  assert.ok(tree().get(mine.id), 'what was made since stays');
  tree().remove(mine.id);
  assert.deepEqual(said(), was);
});

test('a lesson both renamed, or both moved, is an update too, and Take theirs puts it as it ships', () => {
  const [A, B, C] = abc('u5');
  ships('u5', A, B, C);
  const kept = store();
  const first = new Tree(kept, 'u5', true);
  first.rename('f-u5-a', 'My A');
  first.move('f-u5-c', null, 0);
  ships('u5', { ...A, title: '01 · A, theirs' }, C, B);
  const tree = new Tree(kept, 'u5', true);
  assert.deepEqual(tree.update('u5-a'), [{ field: 'title', mine: 'My A', theirs: '01 · A, theirs' }]);
  assert.deepEqual(tree.update('u5-c').map((one) => [one.field, one.mine, one.theirs]), [['place', 'First', 'After My A']]);
  tree.settle('u5-a', true);
  tree.settle('u5-c', true);
  assert.deepEqual(shape(tree), [{ '01 · A, theirs': ['Lesson', 'a.py'] }, { '03 · C': ['Lesson', 'c.py'] }, { '02 · B': ['Lesson', 'b.py'] }]);
});

test('a lesson the person moved keeps its place as it is renamed upstream, and takes the new name', () => {
  const [A, B, C] = abc('u6');
  ships('u6', A, B, C);
  const kept = store();
  const first = new Tree(kept, 'u6', true);
  const mine = first.add('folder', 'Later', null);
  first.move('f-u6-b', mine.id, 0);
  ships('u6', A, { ...B, title: '02 · B, renamed' }, C);
  const tree = new Tree(kept, 'u6', true);
  assert.deepEqual(shape(tree), [{ '01 · A': ['Lesson', 'a.py'] }, { '03 · C': ['Lesson', 'c.py'] }, { Later: [{ '02 · B, renamed': ['Lesson', 'b.py'] }] }]);
  assert.deepEqual(tree.update('u6-b'), []);
});

test('a lesson that is new upstream comes where it ships, marked new until it is opened, with nothing of theirs moved', () => {
  const [A, B, C] = abc('u7');
  ships('u7', A, C);
  const kept = keptIn(store(), 'u7');
  const first = new Tree(kept, 'u7', true);
  const mine = first.add('program', 'mine.py', null);
  first.move(mine.id, null, 0);
  first.move('f-u7-c', null, 1);
  ships('u7', A, B, C);
  const tree = new Tree(kept, 'u7', true);
  assert.deepEqual(shape(tree), ['mine.py', { '03 · C': ['Lesson', 'c.py'] }, { '01 · A': ['Lesson', 'a.py'] }, { '02 · B': ['Lesson', 'b.py'] }]);
  assert.deepEqual(tree.markOf(tree.get('f-u7-b')!), 'new');
  assert.equal(tree.words('l-u7-b'), B.lesson);
  const bench = new Bench(kept, 'u7', { ships: true });
  assert.equal(bench.tree.markOf(bench.tree.get('f-u7-b')!), 'new');
  bench.open('u7-b');
  assert.equal(bench.tree.markOf(bench.tree.get('f-u7-b')!), null);
  assert.equal(new Tree(kept, 'u7', true).markOf(tree.get('f-u7-b')!), null, 'opened, it is new no more');
  // One they deleted is not given back.
  ships('u7', A, B, C, lab('u7-d', '04 · D'));
  const later = new Tree(kept, 'u7', true);
  later.remove('f-u7-d');
  ships('u7', A, B, C, { ...lab('u7-d', '04 · D'), lesson: 'Changed.' });
  assert.equal(new Tree(kept, 'u7', true).get('f-u7-d'), null);
});

test('a lesson no longer shipped goes quietly where they never changed it, and stays, marked, with its words, where they did', () => {
  const [A, B, C] = abc('u8');
  ships('u8', A, B, C);
  const kept = keptIn(store(), 'u8');
  const first = new Tree(kept, 'u8', true);
  first.write('l-u8-b', 'My words of B.');
  ships('u8', A);
  const tree = new Tree(kept, 'u8', true);
  assert.deepEqual(shape(tree), [{ '01 · A': ['Lesson', 'a.py'] }, { '02 · B': ['Lesson', 'b.py'] }]);
  assert.deepEqual([tree.markOf(tree.get('f-u8-b')!), tree.words('l-u8-b'), tree.words('u8-b')], ['gone', 'My words of B.', B.start], 'what it was is kept with it');
  assert.equal(new Tree(kept, 'u8', true).words('u8-b'), B.start, 'also the next time');
  const bench = new Bench(kept, 'u8', { ships: true });
  bench.open('u8-b');
  assert.equal(bench.gone, true);
});

test('a part of somebody’s own, or any copy of one that ships, is touched by no newer version of a lesson that ships', () => {
  const [A, B] = abc('u9');
  ships('u9', A, B);
  const kept = store();
  const own = new Tree(kept, 'u9');
  own.write('l-u9-a', 'Mine.');
  ships('u9', { ...A, lesson: 'Newer.' }, lab('u9-c', '02 · C'));
  const again = new Tree(kept, 'u9');
  assert.deepEqual([shape(again).length, again.words('l-u9-a'), again.update('u9-a'), again.markOf(again.get('f-u9-a')!)], [2, 'Mine.', [], null]);
  assert.equal(kept.read('moonforge.taken'), null);
  assert.deepEqual([shipped({ id: 'u9', name: 'x', begins: 'u9' }), shipped({ id: 'copy1', name: 'x', begins: 'u9' }), shipped({ id: 'mine', name: 'x', begins: 'empty' }), shipped({ id: 'first', name: 'x' })], [true, false, false, true]);
});

test('a lesson’s words are its own, by its id: the same lesson in another part is another', () => {
  const [A] = abc('u10');
  ships('u10', A);
  ships('u11', A);
  const kept = store();
  const one = treeIn(kept, { id: 'u10', name: 'one', begins: 'u10' });
  one.write('l-u10-a', 'Here.');
  assert.equal(treeIn(kept, { id: 'u11', name: 'two', begins: 'u11' }).words('l-u10-a'), A.lesson);
});

/** A course as it ships, in Learning: its parts by their ids and names. */
const course = (parts: [string, string][], name = 'Course'): Pack[] => [{ id: 'pc', name, parts: parts.map(([id, part]) => ({ id, name: part, lessons: [] })) }];
const named = (places: Places) => places.workspaces.flatMap((one) => one.projects).filter((one) => one.id === 'pc').map((one) => [one.name, ...one.parts.map((each) => each.name)]);

test('the names of a course and its parts are merged as a lesson’s are, and a part that is new is marked until it is gone to', () => {
  const kept = store();
  new Places(kept, course([['pc1', '1 · One'], ['pc2', '2 · Two']]), { known: true });
  const mine = new Places(kept, course([['pc1', '1 · One'], ['pc2', '2 · Two']]), { known: true });
  mine.renamePart('My two', 'pc2');
  const places = new Places(kept, course([['pc1', '1 · First'], ['pc2', '2 · Second'], ['pc3', '3 · Three']], 'The course'), { known: true });
  assert.deepEqual(named(places), [['The course', '1 · First', 'My two', '3 · Three']]);
  assert.deepEqual([places.markOf('part', 'pc1'), places.markOf('part', 'pc2'), places.markOf('part', 'pc3'), places.markOf('project', 'pc')], [null, 'update', 'new', null]);
  assert.equal(places.renamed('part', 'pc2'), '2 · Second');
  places.seen('pc3');
  places.settleName('part', 'pc2', true);
  const again = new Places(kept, course([['pc1', '1 · First'], ['pc2', '2 · Second'], ['pc3', '3 · Three']], 'The course'), { known: true });
  assert.deepEqual([named(again), again.markOf('part', 'pc2'), again.markOf('part', 'pc3')], [[['The course', '1 · First', '2 · Second', '3 · Three']], null, null]);
});

test('a part no longer shipped goes where nothing of theirs is in it, and stays, marked, where something is', () => {
  const kept = store();
  new Places(kept, course([['pd1', '1 · One'], ['pd2', '2 · Two'], ['pd3', '3 · Three']]), { known: true });
  treeIn(kept, { id: 'pd2', name: '2 · Two', begins: 'pd2' }).add('program', 'mine.py', null);
  const places = new Places(kept, course([['pd1', '1 · One']]), { known: true });
  assert.deepEqual(named(places), [['Course', '1 · One', '2 · Two']]);
  assert.deepEqual([places.markOf('part', 'pd2'), places.markOf('part', 'pd1')], ['gone', null]);
  assert.deepEqual(named(new Places(kept, course([['pd1', '1 · One']]), { known: true })), [['Course', '1 · One', '2 · Two']], 'once kept, it is kept');
  // Where what ships could not be read, nothing is taken as gone.
  const unknown = store();
  new Places(unknown, course([['pe1', '1 · One'], ['pe2', '2 · Two']]), { known: true });
  assert.deepEqual(named(new Places(unknown, [], { known: false })), [['Course', '1 · One', '2 · Two']]);
});

/** Lessons that ship in a group: a folder of the part, as a course of several parts joined to a project as one stands in it. */
const grouped = (group: string, name: string, ...labs: ProgramLab[]) => labs.map((one) => ({ ...one, group: { id: group, name } }));

test('a part made of a course of several parts begins with each part a folder of its lessons, and is merged in them', () => {
  const [A, B, C] = abc('g1');
  ships('g1', ...grouped('g1x', '1 · One', A, B), ...grouped('g1y', '2 · Two', C));
  const kept = store();
  const first = new Tree(kept, 'g1', true);
  assert.deepEqual(shape(first), [{ '1 · One': [{ '01 · A': ['Lesson', 'a.py'] }, { '02 · B': ['Lesson', 'b.py'] }] }, { '2 · Two': [{ '03 · C': ['Lesson', 'c.py'] }] }]);
  first.move('f-g1-b', 'g-g1x', 0);
  // Upstream: a lesson comes in each folder, a third part comes, and the second is renamed.
  const D = lab('g1-d', '04 · D');
  const E = lab('g1-e', '05 · E');
  ships('g1', ...grouped('g1x', '1 · One', A, B, D), ...grouped('g1y', '2 · Two, renamed', C), ...grouped('g1z', '3 · Three', E));
  const tree = new Tree(kept, 'g1', true);
  assert.deepEqual(shape(tree), [
    { '1 · One': [{ '02 · B': ['Lesson', 'b.py'] }, { '04 · D': ['Lesson', 'd.py'] }, { '01 · A': ['Lesson', 'a.py'] }] },
    { '2 · Two, renamed': [{ '03 · C': ['Lesson', 'c.py'] }] },
    { '3 · Three': [{ '05 · E': ['Lesson', 'e.py'] }] },
  ]);
  assert.deepEqual(tree.all.map((one) => tree.markOf(one)).filter(Boolean), ['new', 'new'], 'what came is new, and what they moved in its folder is no update');
  assert.deepEqual(tree.update('g1-b'), []);
  // A part no longer shipped goes, with its folder, where nothing of theirs is in it.
  ships('g1', ...grouped('g1x', '1 · One', A, B, D), ...grouped('g1y', '2 · Two, renamed', C));
  assert.deepEqual(shape(new Tree(kept, 'g1', true)).map((one) => Object.keys(one as object)[0]), ['1 · One', '2 · Two, renamed']);
});

test('a part that is one lesson has its words and its file at its top, with no folder, and keeps what the person wrote', () => {
  const held = new Map<string, string>();
  const kept = store(held);
  const tree = new Tree(kept, 'loop', true);
  assert.deepEqual(tree.children(null).map((one) => [one.kind, one.name]), [['lesson', 'Lesson'], ['assembly', 'loop.s'], ['assembly', 'countdown.s'], ['conversation', 'Conversation']]);
  assert.equal(tree.titleOf(tree.get('l-loop')!), '1 · Add up with a loop', 'its lesson is called as the lab is');
  assert.deepEqual(Object.keys(JSON.parse(held.get('moonforge.taken')!).lessons), ['loop'], 'it ships, and is merged as any part that ships');
  tree.write('loop', 'my code');
  const again = new Tree(kept, 'loop', true);
  assert.deepEqual([again.children(null).map((one) => one.name), again.words('loop')], [['Lesson', 'loop.s', 'countdown.s', 'Conversation'], 'my code']);
  assert.deepEqual(again.all.map((one) => again.markOf(one)).filter(Boolean), []);
});

test('a step that comes to a lesson is put in after its files, one that ships no longer goes unless they wrote in it, and what they wrote in one stays theirs', () => {
  const [A, B] = abc('u20');
  ships('u20', A, B);
  const kept = store();
  new Tree(kept, 'u20', true);
  const step = (n: number, start = `print(${n})`, file = `a${n}.py`): ProgramLab => ({ kind: 'program', id: `u20-a--${n}`, title: `A, step ${n}`, lesson: A.lesson, start, file });
  ships('u20', { ...A, steps: [step(2), step(3)] }, B);
  let tree = new Tree(kept, 'u20', true);
  assert.deepEqual(shape(tree), [{ '01 · A': ['Lesson', 'a.py', 'a2.py', 'a3.py'] }, { '02 · B': ['Lesson', 'b.py'] }]);
  assert.deepEqual([tree.words('u20-a--2'), tree.labOf(tree.get('u20-a--3'))?.id], ['print(2)', 'u20-a--3'], 'each step begins with its own code, and has its own lab');
  tree.write('u20-a--3', 'mine');
  // Step 2 is renamed with new code, step 3 ships no longer, and a step 4 comes.
  ships('u20', { ...A, steps: [step(2, 'print("two")', 'two.py'), step(4)] }, B);
  tree = new Tree(kept, 'u20', true);
  assert.deepEqual(shape(tree), [{ '01 · A': ['Lesson', 'a.py', 'two.py', 'a3.py', 'a4.py'] }, { '02 · B': ['Lesson', 'b.py'] }]);
  assert.deepEqual([tree.words('u20-a--2'), tree.words('u20-a--3')], ['print("two")', 'mine']);
  assert.deepEqual(tree.all.map((one) => tree.markOf(one)).filter(Boolean), [], 'nothing is marked: a step is not settled as a lesson is');
  // The lesson ships no longer: a step they wrote in is theirs, so the lesson stays, marked, with what they wrote.
  ships('u20', B);
  tree = new Tree(kept, 'u20', true);
  assert.deepEqual(shape(tree), [{ '01 · A': ['Lesson', 'a.py', 'two.py', 'a3.py', 'a4.py'] }, { '02 · B': ['Lesson', 'b.py'] }]);
  assert.deepEqual([tree.markOf(tree.get('f-u20-a')!), tree.words('u20-a--3'), tree.words('u20-a--4')], ['gone', 'mine', 'print(4)']);
});

test('a lesson with steps that nobody wrote in goes whole as it ships no longer, its steps with it', () => {
  const [A, B] = abc('u21');
  const step: ProgramLab = { kind: 'program', id: 'u21-a--2', title: 'A, step 2', lesson: A.lesson, start: 'print(2)', file: 'more.py' };
  ships('u21', { ...A, steps: [step] }, B);
  const kept = store();
  assert.deepEqual(shape(new Tree(kept, 'u21', true)), [{ '01 · A': ['Lesson', 'a.py', 'more.py'] }, { '02 · B': ['Lesson', 'b.py'] }]);
  ships('u21', B);
  const tree = new Tree(kept, 'u21', true);
  assert.deepEqual([shape(tree), tree.get('u21-a--2')], [[{ '02 · B': ['Lesson', 'b.py'] }], null]);
});

// What is drawn needs the kit and a page, so where the line stands and what it offers are read in the code; what a press does is the
// bench's, and is tried.
const source = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
/** The line an update leaves, as the Lesson panel and the page both draw it. */
const updateLine = () => {
  const panels = source('./panels.tsx');
  return panels.slice(panels.indexOf('export function Update('), panels.indexOf('export function Lesson('));
};
/** A part of two lessons, the first of which the person changed, words and code, and a newer version changed too. */
const bothChanged = (part: string) => {
  const [A, B] = abc(part);
  ships(part, A, B);
  const kept = keptIn(store(), part);
  const first = new Bench(kept, part, { ships: true });
  first.write(`l-${part}-a`, 'My words.');
  first.write(`${part}-a`, 'my code');
  ships(part, { ...A, lesson: 'Newer words.', start: 'print("newer")' }, B);
  const open = () => {
    const bench = new Bench(kept, part, { ships: true });
    bench.open(`${part}-a`);
    return bench;
  };
  return { A, B, kept, open };
};

test('a lesson both changed says so at its head on the page, and can be compared, taken or kept there', () => {
  const { open } = bothChanged('u30');
  const bench = open();
  assert.equal(bench.tree.markOf(bench.tree.get('f-u30-a')!), 'update', 'the index tags it');
  assert.deepEqual(bench.update.map((one) => [one.field, one.mine, one.theirs]), [['words', 'My words.', 'Newer words.'], ['code', 'my code', 'print("newer")']]);
  // On the page it is the Lesson panel's own line, by the same component, under the lesson's title and before its first cell.
  const page = source('./notebookview.tsx');
  assert.match(page, /import \{ Update \} from '\.\/panels\.tsx';/);
  const head = page.slice(page.indexOf('<div class="nb-head">'), page.indexOf('{pieces.map('));
  assert.match(head, /\{focus && lesson && <Update key=\{lesson\.id\} app=\{app\} bench=\{bench\} title=\{tree\.titleOf\(lesson\)\} onLesson=\{onLesson\} \/>\}/);
  const line = updateLine();
  for (const press of ['Compare', 'Keep mine', 'Take theirs']) assert.match(line, new RegExp(`>\\s*${press}\\s*<`), press);
  assert.match(line, /<DiffView /, 'Compare shows the two side by side');
  assert.match(line, /bench\.settleUpdate\(take\)/);
  assert.match(line, /goneSaid\(tookPlace/, 'and so is the line of a lesson no longer shipped');
  bench.settleUpdate(true);
  assert.deepEqual([bench.codeOf('l-u30-a'), bench.codeOf('u30-a'), bench.update], ['Newer words.', 'print("newer")', []]);
});

test('Compare on an update hands on the layout that is chosen, and begins side by side', () => {
  const line = updateLine();
  assert.match(line, /const \[layout, setLayout\] = useState<[^;]*>\('side'\);/);
  const views = line.match(/<DiffView .*\/>/g) ?? [];
  assert.equal(views.length, 1);
  assert.match(views[0]!, / layout=\{layout\} onLayout=\{setLayout\} /);
});

test('taken, the earlier text can be gone back to; kept, the line goes and does not come again for that version', () => {
  const { A, B, open } = bothChanged('u31');
  const bench = open();
  const back = bench.settleUpdate(true);
  assert.deepEqual([bench.codeOf('l-u31-a'), bench.codeOf('u31-a')], ['Newer words.', 'print("newer")']);
  assert.ok(back, 'a press answers its Undo');
  assert.match(updateLine(), /settledNotice\(app\.toasts, [^;]*, back\);/, 'which the line offers after it, as Undo until it is closed (notices.test.ts)');
  back();
  assert.deepEqual([bench.codeOf('l-u31-a'), bench.codeOf('u31-a'), bench.update.length, bench.tree.markOf(bench.tree.get('f-u31-a')!)], ['My words.', 'my code', 2, 'update'], 'Undo puts back all they had, and the line with it');
  const again = open();
  assert.equal(again.update.length, 2, 'also after a restart');
  again.settleUpdate(false);
  assert.deepEqual([again.codeOf('l-u31-a'), again.codeOf('u31-a'), again.update, again.tree.markOf(again.tree.get('f-u31-a')!)], ['My words.', 'my code', [], null], 'kept, nothing of theirs changes and the line goes');
  assert.deepEqual(open().update, [], 'and it does not come again for that version');
  ships('u31', { ...A, lesson: 'Newest words.', start: 'print("newer")' }, B);
  assert.deepEqual(open().update.map((one) => [one.field, one.mine, one.theirs]), [['words', 'My words.', 'Newest words.']], 'a newer version that changes the same again says so again');
});

test('each text an update puts in, and each its Undo puts back, is told to what is not drawn from the bench', () => {
  const bench = bothChanged('u36').open();
  const told: [string, string][] = [];
  bench.onWritten = (id, text) => void told.push([id, text]);
  const back = bench.settleUpdate(true)!;
  assert.deepEqual(told.splice(0).filter(([id]) => id === 'u36-a'), [['u36-a', 'print("newer")']]);
  back();
  assert.deepEqual(told.filter(([id]) => id === 'u36-a'), [['u36-a', 'my code']]);
});

test('a lesson with nothing to settle has no line', () => {
  const [A, B] = abc('u32');
  ships('u32', A, B);
  const kept = keptIn(store(), 'u32');
  new Bench(kept, 'u32', { ships: true }).write('l-u32-b', 'My words of B.');
  // A, only the newer version changed; B, only the person.
  ships('u32', { ...A, lesson: 'Newer words.' }, B);
  const bench = new Bench(kept, 'u32', { ships: true });
  for (const id of ['u32-a', 'u32-b']) {
    bench.open(id);
    assert.deepEqual([bench.update, bench.gone], [[], false], id);
  }
  assert.match(updateLine(), /if \(!update\.length\) return null;/, 'and the line draws nothing then');
});

test('a step’s own file both changed is said in the same line by the file’s name, and settled with the lesson', () => {
  const [A, B] = abc('u33');
  const id = 'u33-a--s-more';
  const step = (start: string): ProgramLab => ({ kind: 'program', id, title: 'A, a step', lesson: A.lesson, start, file: 'more.py' });
  ships('u33', { ...A, steps: [step('print(1)')] }, B);
  const kept = keptIn(store(), 'u33');
  new Tree(kept, 'u33', true).write(id, 'mine');
  ships('u33', { ...A, steps: [step('print(2)')] }, B);
  const open = () => {
    const bench = new Bench(kept, 'u33', { ships: true });
    bench.open(id);
    return bench;
  };
  const bench = open();
  assert.deepEqual(bench.update, [{ field: 'code', mine: 'mine', theirs: 'print(2)', file: 'more.py', step: id }]);
  assert.equal(bench.tree.markOf(bench.tree.get('f-u33-a')!), 'update');
  assert.deepEqual(bench.update.map(fieldName), ['the code of more.py'], 'the line names it by its file');
  assert.match(updateLine(), /update\.map\(fieldName\)/);
  kept.write(RIGHT, JSON.stringify([id]));
  const again = open();
  assert.equal(again.update.length, 1, 'it says so until it is settled');
  assert.deepEqual([...rightIn(kept.read(RIGHT))], [id], 'and what was answered right since is not taken away at each start');
  const back = again.settleUpdate(true)!;
  assert.deepEqual([again.codeOf(id), again.update], ['print(2)', []]);
  back();
  assert.deepEqual([again.codeOf(id), again.update.length], ['mine', 1], 'taken, theirs can be gone back to');
  again.settleUpdate(false);
  assert.deepEqual([again.codeOf(id), again.update], ['mine', []]);
  assert.deepEqual(new Tree(kept, 'u33', true).update('u33-a'), [], 'kept, it stays settled');
});

test('Undo of a taken update keeps what was typed after it, in that lesson and in every other', () => {
  const [A, B] = abc('u34');
  ships('u34', A, B);
  const kept = keptIn(store(), 'u34');
  const first = new Bench(kept, 'u34', { ships: true });
  first.write('l-u34-a', 'My words.');
  first.write('u34-a', 'my code');
  first.write('l-u34-b', 'My words of B.');
  ships('u34', { ...A, lesson: 'Newer words.', start: 'print("newer")' }, B);
  const bench = new Bench(kept, 'u34', { ships: true });
  bench.open('u34-a');
  const back = bench.settleUpdate(true)!;
  bench.write('l-u34-a', 'Newer words.\nA line typed after.');
  bench.write('u34-a', 'print("newer")\nprint("typed after")');
  bench.write('l-u34-b', 'My words of B.\nMore of B, typed after.');
  back();
  assert.deepEqual([bench.codeOf('l-u34-a'), bench.codeOf('u34-a')], ['My words.\nA line typed after.', 'my code\nprint("typed after")'], 'what was taken goes, and what was typed under it stays');
  assert.equal(bench.codeOf('l-u34-b'), 'My words of B.\nMore of B, typed after.', 'another lesson is not touched');
  assert.deepEqual(bench.update.map((one) => one.field), ['words', 'code'], 'and the update is there again');
  // Typed over what was taken, in the same place: Undo takes nothing out there, and keeps the text of before beside it.
  const again = bench.settleUpdate(true)!;
  bench.write('l-u34-a', 'Words of my own now.\nA line typed after.');
  again();
  assert.equal(bench.codeOf('l-u34-a'), 'Words of my own now.\nA line typed after.');
  assert.deepEqual(bench.draftsOf('l-u34-a'), ['My words.\nA line typed after.']);
  assert.match(bench.refusal ?? '', /Undo took nothing out/);
});

test('a file added after an update was taken is there after Undo', () => {
  const { open } = bothChanged('u35');
  const bench = open();
  const back = bench.settleUpdate(true)!;
  const added = bench.tree.add('program', 'more.py', 'f-u35-a', { text: 'print("mine")' });
  bench.tree.rename('u35-b', 'renamed.py');
  back();
  assert.deepEqual([bench.tree.get(added.id)?.name, bench.codeOf(added.id), bench.tree.get('u35-b')?.name], ['more.py', 'print("mine")', 'renamed.py']);
  assert.equal(bench.codeOf('u35-a'), 'my code');
});

test('Undo of a taken name and place puts the lesson back as and where it was, and leaves what was named since', () => {
  const [A, B, C] = abc('u36');
  ships('u36', A, B, C);
  const kept = keptIn(store(), 'u36');
  const first = new Tree(kept, 'u36', true);
  first.rename('f-u36-a', 'My A');
  first.move('f-u36-c', null, 0);
  ships('u36', { ...A, title: '01 · A, theirs' }, C, B);
  const bench = new Bench(kept, 'u36', { ships: true });
  bench.open('u36-a');
  const name = bench.settleUpdate(true)!;
  bench.open('u36-c');
  const place = bench.settleUpdate(true)!;
  bench.tree.rename('f-u36-b', 'B, named since');
  assert.deepEqual(shape(bench.tree), [{ '01 · A, theirs': ['Lesson', 'a.py'] }, { '03 · C': ['Lesson', 'c.py'] }, { 'B, named since': ['Lesson', 'b.py'] }]);
  place();
  name();
  assert.deepEqual(shape(bench.tree), [{ '03 · C': ['Lesson', 'c.py'] }, { 'My A': ['Lesson', 'a.py'] }, { 'B, named since': ['Lesson', 'b.py'] }]);
  assert.deepEqual([bench.tree.update('u36-a').map((one) => one.field), bench.tree.update('u36-c').map((one) => one.field)], [['title'], ['place']], 'each update is there again');
  const restarted = new Tree(kept, 'u36', true);
  assert.deepEqual([restarted.update('u36-a').length, restarted.update('u36-c').length], [1, 1], 'also after a restart');
});

test('an update taken is settled: what is written in the lesson after does not bring its line again', () => {
  const [A, B] = abc('u99');
  ships('u99', A, B);
  const kept = store();
  const first = new Tree(kept, 'u99', true);
  first.write('u99-a', 'my code');
  ships('u99', { ...A, start: 'their code' }, B);
  const bench = new Bench(kept, 'u99', { ships: true });
  bench.open('u99-a');
  assert.deepEqual(bench.update.map((one) => one.field), ['code']);
  bench.settleUpdate(true);
  assert.deepEqual(bench.update, []);
  bench.write('u99-a', 'their code, and my answer');
  assert.deepEqual(bench.update, [], 'and written in, it says no update');
  const again = new Tree(kept, 'u99', true);
  assert.deepEqual([again.words('u99-a'), again.update('u99-a')], ['their code, and my answer', []], 'nor the next time');
});
