// A lesson turned into Python takes the old one's place (docs/one-download.md, decision 0032): what was done stays done, and what a
// person wrote in the old one stays as they left it. The lessons here are the tests' own.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { moveIn } from './changing.ts';
import type { Pack, Taught } from './course/packs.ts';
import { packsOf } from './course/packs.ts';
import { lineOf } from './dropping.ts';
import { cellStands } from './page.ts';
import { keptIn, Places, treeIn } from './places.ts';
import { DONE, doneIn, markDone, RIGHT, rightIn } from './progress.ts';
import type { Tree } from './tree.ts';
import { SETS, teach } from './tree.ts';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
type Said = Record<string, unknown>;
const words = (file: string, more: readonly string[] = []) => [file, ...more].map((one) => `Words of ${one}.\n\n\`\`\`file\n${one}\n\`\`\``).join('\n\n');
/** A lesson as it was in JavaScript, and the same one turned into Python, each as the packer gives it. */
const js = (id: string, title: string, more: Said = {}): Said => ({ id, title, lesson: words('one.js'), file: 'one.js', start: `// ${id}`, tests: 'check()', ...more });
const py = (id: string, title: string, more: Said = {}): Said => ({ id: `${id}-py`, was: id, title, lesson: words('one.py'), file: 'one.py', start: `# ${id}`, tests: 'check()', ...more });
/** A version of one course ships, and the app starts with it. */
const ships = (part: string, lessons: readonly Said[], more: Said = {}): Pack[] => {
  const packs = packsOf([{ id: `${part}c`, name: 'Course', parts: [{ id: part, name: '1 · Part', lessons, ...more }] }]);
  SETS[part] = packs[0]!.parts[0]!.lessons as Taught[];
  teach([], true);
  return packs;
};
const starts = (kept: Kept, packs: Pack[]) => new Places(kept, packs, { known: true });
const treeOf = (kept: Kept, part: string): Tree => treeIn(kept, { id: part, name: 'x', begins: part });
const folders = (tree: Tree, from: string | null = null): string[] => tree.children(from).filter((one) => one.kind === 'folder').map((one) => one.id);
const done = (kept: Kept) => doneIn(kept.read(DONE));
const line = (part: string, lesson: string) => lineOf(part, `l-${lesson}`);
const three = (of: (id: string, title: string) => Said, part: string) => ['a', 'b', 'c'].map((one, at) => of(`${part}-${one}`, `${at + 1} · ${one.toUpperCase()}`));

test('a lesson that was done is done in Python too, and one that was not is not', () => {
  const kept = store();
  starts(kept, ships('t1', three(js, 't1')));
  markDone(kept, line('t1', 't1-a'));
  starts(kept, ships('t1', three(py, 't1')));
  assert.deepEqual([...done(kept)], [line('t1', 't1-a'), line('t1', 't1-a-py')]);
  const tree = treeOf(kept, 't1');
  assert.deepEqual(folders(tree).map((one) => tree.markOf(tree.get(one)!)), ['new', 'new', 'new'], 'each still says that it is new');
});

test('done is carried once: whoever starts over does not find it done again at the next start', () => {
  const kept = store();
  starts(kept, ships('t2', three(js, 't2')));
  markDone(kept, line('t2', 't2-a'));
  const now = ships('t2', three(py, 't2'));
  starts(kept, now);
  kept.write(DONE, JSON.stringify([line('t2', 't2-a')]));
  starts(kept, now);
  // Nor when the course ships changed after it.
  starts(kept, ships('t2', three(py, 't2').map((one) => ({ ...one, start: '# newer' }))));
  assert.deepEqual([...done(kept)], [line('t2', 't2-a')]);
  assert.ok(!keptIn(kept, 't2').read('moonforge.taken')!.includes('"carry"'), 'nothing waits to be carried');
});

test('a window of one panel that takes the update first loses no mark: it is carried once the whole app starts', () => {
  const kept = store();
  starts(kept, ships('t3', three(js, 't3')));
  markDone(kept, line('t3', 't3-b'));
  const now = ships('t3', three(py, 't3'));
  new Bench(keptIn(kept, 't3'), 't3', { ships: true, follows: true });
  assert.ok(!done(kept).has(line('t3', 't3-b-py')));
  starts(kept, now);
  assert.deepEqual([...done(kept)], [line('t3', 't3-b'), line('t3', 't3-b-py')]);
});

test('an old lesson nobody changed goes, and its Python one stands where it stood', () => {
  const kept = store();
  starts(kept, ships('t4', three(js, 't4')));
  starts(kept, ships('t4', three(py, 't4')));
  const tree = treeOf(kept, 't4');
  assert.deepEqual(tree.children(null).map((one) => one.id), ['f-t4-a-py', 'f-t4-b-py', 'f-t4-c-py', 'talk'], 'before the conversation, as they began');
  assert.deepEqual(tree.words('t4-a-py'), '# t4-a');
  // One lesson turned among others that are not.
  const other = store();
  starts(other, ships('t4', three(js, 't4')));
  const [a, , c] = three(js, 't4');
  starts(other, ships('t4', [a!, three(py, 't4')[1]!, c!]));
  assert.deepEqual(folders(treeOf(other, 't4')), ['f-t4-a', 'f-t4-b-py', 'f-t4-c']);
});

test('an old lesson they changed stays right after its Python one, with its code, its runs and its marks as they left them, and says which took its place', () => {
  const kept = store();
  starts(kept, ships('t5', three(js, 't5')));
  const part = keptIn(kept, 't5');
  treeOf(kept, 't5').write('t5-b', 'let mine = 1;');
  part.write('moonforge.runs.t5-b', '[{"at":1,"code":"let mine = 1;"}]');
  part.write('moonforge.ran.t5-b', '{"code":"let mine = 1;"}');
  part.write(RIGHT, JSON.stringify(['t5-b']));
  markDone(kept, line('t5', 't5-b'));
  starts(kept, ships('t5', three(py, 't5')));
  const tree = treeOf(kept, 't5');
  assert.deepEqual(folders(tree), ['f-t5-a-py', 'f-t5-b-py', 'f-t5-b', 'f-t5-c-py']);
  assert.deepEqual([tree.get('t5-b')!.name, tree.words('t5-b'), tree.words('l-t5-b')], ['one.js', 'let mine = 1;', words('one.js')], 'what it was is kept with it');
  assert.deepEqual([tree.get('t5-b-py')!.name, tree.words('t5-b-py')], ['one.py', '# t5-b'], 'and none of it is in the Python one');
  assert.deepEqual([part.read('moonforge.runs.t5-b'), part.read('moonforge.ran.t5-b'), part.read('moonforge.runs.t5-b-py')], ['[{"at":1,"code":"let mine = 1;"}]', '{"code":"let mine = 1;"}', null]);
  assert.deepEqual([[...rightIn(part.read(RIGHT))], [...done(kept)]], [['t5-b'], [line('t5', 't5-b'), line('t5', 't5-b-py')]]);
  const bench = new Bench(part, 't5', { ships: true });
  bench.open('t5-b');
  assert.deepEqual([bench.gone, bench.tookPlace?.language, bench.tookPlace?.lesson.name], [true, 'Python', '2 · B']);
  bench.open('t5-b-py');
  assert.deepEqual([bench.gone, bench.tookPlace], [false, null]);
  assert.deepEqual(folders(treeOf(kept, 't5')), ['f-t5-a-py', 'f-t5-b-py', 'f-t5-b', 'f-t5-c-py'], 'also at the next start');
});

test('an old lesson they moved is not moved again: its Python one comes to where they put it, and stands right before it', () => {
  const kept = store();
  starts(kept, ships('t6', three(js, 't6')));
  const first = treeOf(kept, 't6');
  const later = first.add('folder', 'Later', null);
  first.move('f-t6-a', later.id, 0);
  first.move('f-t6-c', null, 0);
  starts(kept, ships('t6', three(py, 't6')));
  const tree = treeOf(kept, 't6');
  assert.deepEqual(folders(tree), ['f-t6-c-py', 'f-t6-c', 'f-t6-b-py', later.id]);
  assert.deepEqual(folders(tree, later.id), ['f-t6-a-py', 'f-t6-a']);
  assert.deepEqual(['t6-a-py', 't6-c-py'].map((one) => tree.update(one)), [[], []], 'and neither is an update to be settled');
});

test('where the course puts a lesson elsewhere as it is turned, it stands where it ships, and the old one they changed follows it', () => {
  const kept = store();
  starts(kept, ships('t13', three(js, 't13')));
  treeOf(kept, 't13').write('t13-a', 'mine');
  const [a, b, c] = three(py, 't13');
  starts(kept, ships('t13', [b!, c!, a!]));
  assert.deepEqual(folders(treeOf(kept, 't13')), ['f-t13-b-py', 'f-t13-c-py', 'f-t13-a-py', 'f-t13-a']);
});

test('a lesson done after it was moved to another part is done in Python too, where they put it and not where it ships (ownturned.test.ts)', () => {
  const kept = store();
  const places = starts(kept, ships('t7', three(js, 't7')));
  const mine = places.addPart('Mine', places.ownerOf('t7').id, false);
  assert.equal(typeof moveIn((part) => treeIn(kept, part), places.partOf('t7')!, 'f-t7-a', mine, null), 'function');
  treeIn(kept, mine).write('t7-a', 'mine');
  markDone(kept, line(mine.id, 't7-a'));
  starts(kept, ships('t7', three(py, 't7')));
  assert.deepEqual([...done(kept)], [line(mine.id, 't7-a'), line(mine.id, 't7-a-py')]);
  assert.deepEqual([folders(treeIn(kept, mine)), folders(treeOf(kept, 't7'))], [['f-t7-a-py', 'f-t7-a'], ['f-t7-b-py', 'f-t7-c-py']]);
  assert.equal(treeIn(kept, mine).words('t7-a'), 'mine', 'and the one they moved is as it was');
});

/** A lesson of two steps, the second going on from the first, whose files end in `end`. */
const stepped = (of: typeof js, part: string, end: string): Said => {
  const id = `${part}-a${end === 'py' ? '-py' : ''}`;
  return of(`${part}-a`, '1 · A', { lesson: words(`one.${end}`, [`two.${end}`]), steps: [{ id: `${id}--s-two`, file: `two.${end}`, start: 'more', tests: 'check()', on: true }] });
};

test('a lesson with steps is done in Python with none of its steps right, and no step of it waits folded', () => {
  const kept = store();
  starts(kept, ships('t8', [stepped(js, 't8', 'js')]));
  const part = keptIn(kept, 't8');
  part.write(RIGHT, JSON.stringify(['t8-a', 't8-a--s-two']));
  treeOf(kept, 't8').write('t8-a--s-two', 'let two = 2;');
  markDone(kept, line('t8', 't8-a'));
  starts(kept, ships('t8', [stepped(py, 't8', 'py')]));
  assert.deepEqual([...rightIn(part.read(RIGHT))], ['t8-a', 't8-a--s-two'], 'what was right was right of the old code, and stays its own');
  const bench = new Bench(part, 't8', { ships: true });
  bench.open('t8-a-py');
  assert.deepEqual(bench.judged.map((one) => one.file), ['t8-a-py', 't8-a-py--s-two']);
  assert.deepEqual([...bench.waiting], ['t8-a-py--s-two'], 'in a lesson that is not done it waits for the one above');
  bench.isDone = () => done(kept).has(line('t8', bench.folder.lesson!.id.slice(2)));
  assert.deepEqual([[...bench.waiting], bench.lessonRight], [[], false]);
  // The index has each step done, in the lesson before this one (before.test.ts); the page has each open, with no answer under it.
  assert.deepEqual(cellStands([{ kind: 'words' }, { kind: 'judged', right: false, before: true }, { kind: 'words' }, { kind: 'judged', right: false, before: true }], true, null), ['before', 'before', 'before', 'before']);
  // Its first step right, the second begins from it as in any lesson.
  bench.write('t8-a-py', 'one = 1');
  bench.said({ right: true, says: 'Yes.' }, { file: 't8-a-py', text: 'one = 1' });
  assert.equal(bench.codeOf('t8-a-py--s-two'), 'one = 1\n\n\nmore');
  assert.deepEqual(folders(bench.tree), ['f-t8-a-py', 'f-t8-a'], 'a step they wrote in keeps the old lesson');
  assert.match(readFileSync(new URL('./pageindex.ts', import.meta.url), 'utf8'), /bench\.isDone = \(\) => \{\s+const \{ lesson \} = bench\.folder;\s+return !!lesson && doneIn\(kept\.read\(DONE\)\)\.has\(lineOf\(places\.part\.id, lesson\.id\)\);/, 'the page asks the list of lessons done');
});

test('in a course that is one part of a project, a lesson turned into Python is done, and stands before the old one, in its own folder', () => {
  const kept = store();
  const groups = [{ id: 't9x', name: '1 · One' }, { id: 't9y', name: '2 · Two' }];
  const course = (of: typeof js) => ships('t9', [of('t9x-a', '1 · A', { group: groups[0] }), of('t9y-a', '1 · A', { group: groups[1] }), of('t9y-b', '2 · B', { group: groups[1] })], { was: ['t9x', 't9y'] });
  starts(kept, course(js));
  treeOf(kept, 't9').write('t9y-a', 'mine');
  markDone(kept, line('t9', 't9x-a'), line('t9', 't9y-a'));
  starts(kept, course(py));
  const tree = treeOf(kept, 't9');
  assert.deepEqual(folders(tree).map((one) => [one, folders(tree, one)]), [['g-t9x', ['f-t9x-a-py']], ['g-t9y', ['f-t9y-a-py', 'f-t9y-a', 'f-t9y-b-py']]]);
  assert.deepEqual([...done(kept)].slice(2), [line('t9', 't9x-a-py'), line('t9', 't9y-a-py')]);
});

test('an install that never had the old lesson has nothing done and nothing kept beside the Python one', () => {
  const kept = store();
  const now = ships('t10', three(py, 't10'));
  starts(kept, now);
  starts(kept, now);
  const tree = treeOf(kept, 't10');
  assert.deepEqual([folders(tree), [...done(kept)]], [['f-t10-a-py', 'f-t10-b-py', 'f-t10-c-py'], []]);
  assert.deepEqual(folders(tree).map((one) => tree.markOf(tree.get(one)!)), [null, null, null]);
  // One that had the course before it had this lesson at all.
  const before = store();
  starts(before, ships('t10', three(js, 't10').slice(0, 1)));
  markDone(before, line('t10', 't10-a'));
  starts(before, ships('t10', three(py, 't10')));
  assert.deepEqual([...done(before)], [line('t10', 't10-a'), line('t10', 't10-a-py')]);
});

test('an install from before what was taken was recorded finds a lesson it had done done in Python', () => {
  const kept = store(new Map([[DONE, JSON.stringify([line('t11', 't11-a')])]]));
  starts(kept, ships('t11', three(py, 't11')));
  assert.deepEqual([...done(kept)], [line('t11', 't11-a'), line('t11', 't11-a-py')]);
});

test('while the old lesson still ships nothing takes its place, and what the app is given that is no id is left out', () => {
  const kept = store();
  starts(kept, ships('t12', [js('t12-a', '1 · A')]));
  markDone(kept, line('t12', 't12-a'));
  starts(kept, ships('t12', [js('t12-a', '1 · A'), py('t12-a', '2 · A')]));
  assert.deepEqual([folders(treeOf(kept, 't12')), [...done(kept)]], [['f-t12-a', 'f-t12-a-py'], [line('t12', 't12-a')]]);
  const lessons = ships('t12', [{ ...py('t12-a', '1 · A'), was: 'No Id' }, py('t12-b', '2 · B')])[0]!.parts[0]!.lessons;
  assert.deepEqual(lessons.map((one) => one.was), [undefined, 't12-b']);
});
