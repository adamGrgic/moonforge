// A lesson turned into Python is turned in a part of the person's own too, where they put it (docs/decisions/0039). The lessons and the
// parts here are the tests' own, made with the moves the app makes them with.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { OutlineNode } from '../../moonglass/src/core/outline.ts';
import { beforeLine } from './before.ts';
import { Bench } from './bench.ts';
import { moveIn, partsFrom } from './changing.ts';
import type { Pack, Taught } from './course/packs.ts';
import { packsOf } from './course/packs.ts';
import { lineOf } from './dropping.ts';
import type { Earlier } from './earlier.ts';
import { digestOf } from './earlier.ts';
import type { Part } from './places.ts';
import { keptIn, Places, treeIn } from './places.ts';
import { DONE, doneIn, markDone } from './progress.ts';
import { projectNodes } from './projectlines.ts';
import { TABBED, tabsKept, tabsSaid } from './tabbed.ts';
import { tidyNames } from './tidy.ts';
import type { Tree } from './tree.ts';
import { SETS, teach } from './tree.ts';

interface Shelf extends Kept {
  held: Map<string, string>;
}
const store = (held = new Map<string, string>()): Shelf => ({ held, read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
interface Said {
  id: string;
  title: string;
  lesson: string;
  file: string;
  start: string;
  tests: string;
  steps: { id: string; file: string; start: string; tests: string }[];
  was?: string;
  earlier?: Earlier;
  ever?: Earlier;
}
const LETTERS = ['a', 'b', 'c'];
const words = (end: string, version: string) => ['one', 'two'].map((one) => `Words of ${one}${version}.\n\n\`\`\`file\n${one}.${end}\n\`\`\``).join('\n\n');
/** A course's three lessons of two files each, as a version of it shipped in JavaScript. */
const js = (part: string, version = ''): Said[] =>
  LETTERS.map((one, at) => {
    const id = `${part}-${one}`;
    return { id, title: `${at + 1} · ${one.toUpperCase()}`, lesson: words('js', version), file: 'one.js', start: `// ${id}${version}`, tests: 'check()', steps: [{ id: `${id}--s-two`, file: 'two.js', start: `// two of ${id}${version}`, tests: 'check()' }] };
  });
/** The same turned into Python, which says what each shipped with in every one of these versions. */
const py = (part: string, ...ever: readonly Said[][]): Said[] =>
  LETTERS.map((one, at) => {
    const [was, id] = [`${part}-${one}`, `${part}-${one}-py`];
    const all = ever.map((version) => version[at]!);
    const earlier: Earlier = { titles: [one.toUpperCase()], files: ['one.js'], words: all.map((each) => digestOf(each.lesson)), code: all.map((each) => digestOf(each.start)), steps: { 's-two': all.map((each) => digestOf(each.steps[0]!.start)) } };
    return { id, was, title: `${at + 1} · ${one.toUpperCase()}`, lesson: words('py', ''), file: 'one.py', start: `# ${id}`, tests: 'check()', steps: [{ id: `${id}--s-two`, file: 'two.py', start: `# two of ${id}`, tests: 'check()' }], earlier };
  });
/** A version of one course ships, and the app starts with it. */
const ships = (part: string, lessons: readonly Said[]): Pack[] => {
  const packs = packsOf([{ id: `${part}c`, name: 'Course', parts: [{ id: part, name: '1 · Part', lessons }] }]);
  SETS[part] = packs[0]!.parts[0]!.lessons as Taught[];
  teach([], true);
  return packs;
};
const starts = (kept: Kept, packs: Pack[]) => new Places(kept, packs, { known: true });
const treesOf = (kept: Kept) => (part: Part): Tree => treeIn(kept, part);
const folders = (tree: Tree, from: string | null = null): string[] => tree.children(from).filter((one) => one.kind === 'folder').map((one) => one.id);
const top = (tree: Tree): string[] => tree.children(null).filter((one) => one.kind !== 'conversation').map((one) => one.id);
const f = (part: string, ...lessons: string[]) => lessons.map((one) => `f-${part}-${one}`);
const done = (kept: Kept) => doneIn(kept.read(DONE));
const moves = (did: (() => void) | string): (() => void) => (typeof did === 'string' ? assert.fail(did) : did);
/** All that is kept in a part of what is written in it, to say that nothing of it changed. */
const written = (kept: Shelf, part: Part, lesson: string) => [...kept.held].filter(([key]) => key.startsWith(`moonforge.p.${part.id}.`) && key.includes(`.${lesson}`) && !key.includes(`${lesson}-py`));
/** The lessons in a part as an app before docs/decisions/0040 moved them there: it wrote down nothing of what was taken of them. */
const movedBefore = (kept: Kept, part: Part) => keptIn(kept, part.id).write('moonforge.taken', '');

/** Somebody who moved all three lessons of a course to a part of their own, in the order c, a, b, and then did `first`; the part they ship
 *  in is still there. `update` starts the app with them turned. */
const mine = (part: string, first: (on: { kept: Shelf; places: Places; own: Part; tree: () => Tree }) => void = () => {}) => {
  const kept = store();
  const places = starts(kept, ships(part, js(part)));
  const own = places.addPart('Mine', places.ownerOf(part).id, false);
  moves(moveIn(treesOf(kept), places.partOf(part)!, f(part, 'c', 'a', 'b'), own, null));
  const tree = () => treeIn(kept, own);
  movedBefore(kept, own);
  first({ kept, places, own, tree });
  const now = () => ships(part, py(part, js(part)));
  return { kept, own, tree, now, update: () => starts(kept, now()), shipping: () => treeIn(kept, { id: part, name: 'x', begins: part }) };
};

test('lessons nobody touched, moved to a part of their own, are turned there in the order they were put, each once, and not where they ship too', () => {
  const { kept, own, tree, update, shipping } = mine('o1');
  update();
  assert.deepEqual(folders(tree()), f('o1', 'c-py', 'a-py', 'b-py'));
  assert.deepEqual(top(shipping()), [], 'the part they ship in does not have them a second time');
  assert.equal(tree().all.filter((one) => one.lab && !one.lab.includes('-py')).length, 0, 'nothing of the old ones is left');
  // The check of each is there to run, and the page reads what it ships with.
  const bench = new Bench(keptIn(kept, own.id), own.begins);
  bench.open('o1-a-py');
  assert.deepEqual([bench.codeOf('o1-a-py'), bench.judged.map((one) => one.file), bench.gone], ['# o1-a-py', ['o1-a-py', 'o1-a-py--s-two'], false]);
  assert.ok(tree().labOf(tree().get('o1-a-py')!), 'its lab says what is checked');
  assert.deepEqual(bench.series.map((one) => one.id), ['l-o1-c-py', 'l-o1-a-py', 'l-o1-b-py'], 'Next and Back go by them');
});

test('lessons in a folder of their own are turned in that folder, among their own things, at the place they put them', () => {
  const { tree, update } = mine('o2', ({ tree }) => {
    const on = tree();
    const later = on.add('folder', 'Later', null);
    on.move('f-o2-b', later.id, 0);
    on.move('f-o2-c', later.id, 1);
    on.add('program', 'between.py', later.id);
    on.move('f-o2-c', later.id, 2);
  });
  const order = (id: string) => tree().children(id).map((one) => one.name);
  const folder = tree().all.find((one) => one.name === 'Later')!.id;
  const before = order(folder);
  update();
  assert.deepEqual(folders(tree()), ['f-o2-a-py', folder]);
  assert.deepEqual(order(folder), before, 'by name, the folder is as they arranged it');
  assert.deepEqual(folders(tree(), folder), f('o2', 'b-py', 'c-py'));
});

test('a folder of lessons made a part of its own, and one lesson made a part, are both turned where they stand', () => {
  const kept = store();
  const places = starts(kept, ships('o3', js('o3')));
  const course = places.partOf('o3')!;
  const tree = treeIn(kept, course);
  const group = tree.add('folder', 'A group', null);
  for (const [at, one] of ['f-o3-b', 'f-o3-a'].entries()) tree.move(one, group.id, at);
  moves(partsFrom(places, treesOf(kept), course, [group.id, 'f-o3-c'], places.ownerOf('o3').id));
  const [ofGroup, ofOne] = places.ownerOf('o3').parts.slice(-2) as [Part, Part];
  starts(kept, ships('o3', py('o3', js('o3'))));
  assert.deepEqual(top(treeIn(kept, ofGroup)), f('o3', 'b-py', 'a-py'));
  assert.deepEqual(top(treeIn(kept, ofOne)), ['l-o3-c-py', 'o3-c-py', 'o3-c-py--s-two'], 'a lesson that is its part has no folder, before and after');
  assert.deepEqual(top(treeIn(kept, course)), []);
  // It opens as the part's own lesson, and is so at the next start too.
  const bench = new Bench(keptIn(kept, ofOne.id), ofOne.begins);
  assert.deepEqual([bench.lesson?.id, bench.gone, bench.judged.length], ['l-o3-c-py', false, 2]);
  starts(kept, ships('o3', py('o3', js('o3'))));
  assert.deepEqual(top(treeIn(kept, ofOne)), ['l-o3-c-py', 'o3-c-py', 'o3-c-py--s-two']);
});

test('a group of lessons moved out of a course that is one part of a project is turned where it went, and leaves no empty folder where it ships', () => {
  const kept = store();
  const [x, y] = [{ id: 'o21x', name: '1 · One' }, { id: 'o21y', name: '2 · Two' }];
  const grouped = (all: Said[]) => all.map((one, at) => ({ ...one, group: at < 2 ? x : y }));
  const places = starts(kept, ships('o21', grouped(js('o21'))));
  const course = places.partOf('o21')!;
  assert.deepEqual(folders(treeIn(kept, course)), ['g-o21x', 'g-o21y']);
  moves(partsFrom(places, treesOf(kept), course, ['g-o21x'], places.ownerOf('o21').id));
  const own = places.ownerOf('o21').parts.at(-1)!;
  // The same with the group's folder itself moved into a part.
  const whole = places.addPart('Whole', places.ownerOf('o21').id, false);
  moves(moveIn(treesOf(kept), course, 'g-o21y', whole, null));
  const update = () => starts(kept, ships('o21', grouped(py('o21', js('o21')))));
  update();
  assert.deepEqual(folders(treeIn(kept, own)), f('o21', 'a-py', 'b-py'));
  assert.deepEqual([folders(treeIn(kept, whole)), folders(treeIn(kept, whole), 'g-o21y')], [['g-o21y'], ['f-o21-c-py']]);
  assert.deepEqual(folders(treeIn(kept, course)), []);
  update();
  assert.deepEqual(folders(treeIn(kept, course)), [], 'nor at the next start');
});

test('a lesson that is its part and was changed keeps all of its own where it stands, and its Python one comes in a folder before it', () => {
  const kept = store();
  const places = starts(kept, ships('o4', js('o4')));
  moves(partsFrom(places, treesOf(kept), places.partOf('o4')!, ['f-o4-a', 'f-o4-b'], places.ownerOf('o4').id));
  const [one, two] = places.ownerOf('o4').parts.slice(-2) as [Part, Part];
  treeIn(kept, one).write('o4-a', 'let mine = 1;');
  const added = treeIn(kept, two).add('program', 'notes.py', null).id;
  starts(kept, ships('o4', py('o4', js('o4'))));
  assert.deepEqual(top(treeIn(kept, one)), ['f-o4-a-py', 'l-o4-a', 'o4-a', 'o4-a--s-two']);
  assert.deepEqual(treeIn(kept, one).children('f-o4-a-py').map((each) => each.id), ['l-o4-a-py', 'o4-a-py', 'o4-a-py--s-two']);
  assert.equal(treeIn(kept, one).words('o4-a'), 'let mine = 1;');
  assert.deepEqual(top(treeIn(kept, two)), ['f-o4-b-py', 'l-o4-b', 'o4-b', 'o4-b--s-two', added], 'a file of theirs beside it keeps it too');
  const bench = new Bench(keptIn(kept, one.id), one.begins);
  bench.open('o4-a');
  assert.deepEqual([bench.gone, bench.tookPlace?.lesson.id, bench.tookPlace?.language], [true, 'f-o4-a-py', 'Python']);
});

for (const [what, id, text] of [
  ['its code', 'o5-a', 'let mine = 1;'],
  ['a step', 'o5-a--s-two', 'let two = 2;'],
  ['its words', 'l-o5-a', 'Mine, with ü and a space at the end. \n'],
] as const)
  test(`an old lesson changed in ${what} stays letter for letter, with its Python one right before it, and the rest are there once`, () => {
    let had: [string, string][] = [];
    const { kept, own, tree, update } = mine('o5', ({ kept, own, tree }) => {
      tree().write(id, text);
      keptIn(kept, own.id).write('moonforge.runs.o5-a', JSON.stringify([{ at: 1, code: '// o5-a' }]));
      had = written(kept, own, 'o5-a');
    });
    update();
    assert.deepEqual(folders(tree()), f('o5', 'c-py', 'a-py', 'a', 'b-py'));
    assert.equal(tree().words(id), text);
    assert.deepEqual(written(kept, own, 'o5-a'), had, 'nothing that is kept of it was written over');
    const bench = new Bench(keptIn(kept, own.id), own.begins);
    bench.open('o5-a');
    assert.deepEqual([bench.gone, bench.tookPlace?.lesson.id, bench.tookPlace?.part], [true, 'f-o5-a-py', null]);
    assert.deepEqual(bench.series.map((one) => one.id), ['l-o5-c-py', 'l-o5-a-py', 'l-o5-b-py'], '3 lessons, not 4');
  });

test('a file of theirs and a kept output each keep the old lesson, and so do words that wait to be put in and a run of code of their own', () => {
  const { tree, update } = mine('o6', ({ tree }) => {
    tree().add('program', 'notes.py', 'f-o6-a');
    const on = tree();
    on.keep(on.get('o6-b')!, 'table', 'Kept', '{}');
  });
  update();
  assert.deepEqual(folders(tree()), f('o6', 'c-py', 'a-py', 'a', 'b-py', 'b'));
  assert.ok(tree().children('f-o6-a').some((one) => one.name === 'notes.py'));
  assert.ok(tree().all.some((one) => one.from === 'o6-b'));

  const tried = JSON.stringify([{ at: 1, code: 'let tried = 1;' }]);
  const other = mine('o20', ({ kept, own }) => {
    const part = keptIn(kept, own.id);
    part.write('moonforge.runs.o20-a', tried);
    part.write('moonforge.draft.o20-b--s-two', JSON.stringify('let waits = 1;'));
  });
  other.update();
  assert.deepEqual(folders(other.tree()), f('o20', 'c-py', 'a-py', 'a', 'b-py', 'b'));
  const part = keptIn(other.kept, other.own.id);
  assert.deepEqual([part.read('moonforge.runs.o20-a'), part.read('moonforge.draft.o20-b--s-two')], [tried, JSON.stringify('let waits = 1;')]);
});

test('a lesson moved on an early version, with two versions shipped since, and never touched is turned and shown once', () => {
  const kept = store();
  const [first, second, third] = [js('o7', ' one'), js('o7', ' two'), js('o7', ' three')];
  const places = starts(kept, ships('o7', first));
  const own = places.addPart('Mine', places.ownerOf('o7').id, false);
  moves(moveIn(treesOf(kept), places.partOf('o7')!, f('o7', 'a', 'b'), own, null));
  movedBefore(kept, own);
  starts(kept, ships('o7', second));
  starts(kept, ships('o7', third));
  assert.equal(treeIn(kept, own).words('o7-a'), '// o7-a one', 'no update reached it there');
  // One text that no version ever shipped, though it is nearly one that did.
  treeIn(kept, own).write('o7-b', '// o7-b one!');
  starts(kept, ships('o7', py('o7', first, second, third)));
  assert.deepEqual(folders(treeIn(kept, own)), f('o7', 'a-py', 'b-py', 'b'));
  assert.equal(treeIn(kept, own).words('o7-b'), '// o7-b one!');
});

test('where nothing says what the old lesson ever shipped with, every text of it counts as the person’s and is kept', () => {
  const { kept, tree } = mine('o8');
  starts(kept, ships('o8', py('o8', js('o8')).map(({ earlier: _, ...one }) => one)));
  assert.deepEqual(folders(tree()), f('o8', 'c-py', 'c', 'a-py', 'a', 'b-py', 'b'));
});

test('a lesson they renamed gives its name to the Python one, and one they only numbered again keeps their number', () => {
  const { kept, tree } = mine('o9', ({ tree }) => {
    tree().rename('f-o9-c', 'What I call it');
    tree().rename('f-o9-a', '2 · A');
    tree().rename('f-o9-b', 'B');
  });
  const names = () => folders(tree()).map((one) => [one, tree().get(one)!.name]);
  // The course gives A and B new titles as it turns them.
  const turnedNow = py('o9', js('o9')).map((one) => ({ ...one, title: one.title.replace('A', 'A in short').replace('B', 'B in short') }));
  starts(kept, ships('o9', turnedNow));
  const after = [['f-o9-c-py', 'What I call it'], ['f-o9-a-py', '2 · A in short'], ['f-o9-b-py', 'B in short']];
  assert.deepEqual(names(), after);
  starts(kept, ships('o9', turnedNow));
  assert.deepEqual(names(), after, 'also at the next start');
  assert.deepEqual(folders(tree()).map((one) => tree().update(one.slice(2))), [[], [], []], 'and no name is an update to be settled');
});

test('a lesson done in a part of their own is done in Python there, and one that was only begun is not', () => {
  const { kept, own, tree, update } = mine('o10', ({ kept, own, tree }) => {
    tree().write('o10-a', 'let mine = 1;');
    tree().write('o10-b', 'let begun = 1;');
    markDone(kept, lineOf(own.id, 'l-o10-a'), lineOf(own.id, 'l-o10-c'));
  });
  const places = update();
  assert.deepEqual(['a-py', 'b-py', 'c-py'].map((one) => done(kept).has(lineOf(own.id, `l-o10-${one}`))), [true, false, true]);
  // The one done and kept is folded, though they moved it here; the one begun stays beside its Python one.
  const find = (nodes: readonly OutlineNode[]): OutlineNode | undefined => nodes.map((one) => (one.id === lineOf(own.id) ? one : find(one.children ?? []))).find(Boolean);
  const drawn = () => (find(projectNodes(places, treesOf(kept), { done: done(kept), open: () => false }))!.children ?? []).filter((one) => one.kind === 'folder' || one.kind === 'before');
  const at = (...all: string[]) => f('o10', ...all).map((one) => lineOf(own.id, one));
  assert.deepEqual(drawn().map((one) => one.id), [...at('c-py', 'a-py', 'b-py', 'b'), beforeLine(own.id, null)]);
  assert.deepEqual(drawn().at(-1)!.children!.map((one) => one.id), at('a'));
  assert.deepEqual(drawn().slice(1, 4).map((one) => one.tag), ['new', 'Python', 'JavaScript']);
  assert.deepEqual(tidyNames(places, treesOf(kept)).filter((one) => 'part' in one.of && one.of.part === own.id && one.offered), [], 'Tidy names offers nothing by itself');
  // Only one they put somewhere after the turn stands where they put it.
  tree().move('f-o10-a', null, 0);
  assert.deepEqual(drawn().map((one) => one.id), at('a', 'c-py', 'a-py', 'b-py', 'b'));
});

test('one that was done before it was moved is done in Python where it stands, and folded if it is kept', () => {
  const kept = store();
  const places = starts(kept, ships('o11', js('o11')));
  markDone(kept, lineOf('o11', 'l-o11-a'));
  const own = places.addPart('Mine', places.ownerOf('o11').id, false);
  moves(moveIn(treesOf(kept), places.partOf('o11')!, 'f-o11-a', own, null));
  treeIn(kept, own).write('o11-a', 'mine');
  starts(kept, ships('o11', py('o11', js('o11'))));
  assert.ok(done(kept).has(lineOf(own.id, 'l-o11-a-py')));
  assert.ok(done(kept).has(lineOf(own.id, 'l-o11-a')));
});

test('the second start changes nothing, and what they delete or start over after the turn stays so', () => {
  const { kept, own, tree, update } = mine('o12', ({ kept, own, tree }) => {
    tree().write('o12-a', 'mine');
    markDone(kept, lineOf(own.id, 'l-o12-a'), lineOf(own.id, 'l-o12-c'));
  });
  update();
  const was = [...kept.held];
  update();
  assert.deepEqual([...kept.held], was);
  assert.equal(typeof tree().remove('f-o12-a-py'), 'object');
  assert.equal(typeof tree().remove('f-o12-b-py'), 'object');
  kept.write(DONE, JSON.stringify([...done(kept)].filter((one) => one !== lineOf(own.id, 'l-o12-c-py'))));
  update();
  // Nor with a newer version of the course.
  starts(kept, ships('o12', py('o12', js('o12')).map((one) => ({ ...one, start: '# newer' }))));
  assert.deepEqual(folders(tree()), f('o12', 'c-py', 'a'));
  assert.ok(!done(kept).has(lineOf(own.id, 'l-o12-c-py')));
  assert.equal(tree().words('o12-c-py'), '# newer', 'a lesson turned there takes what is new of it from then on');
});

test('where the part it ships in was deleted, a lesson is turned in the part they have it in', () => {
  const { tree, update } = mine('o13', ({ places }) => void moves(places.removePart('o13')));
  const places = update();
  assert.equal(places.partOf('o13'), null);
  assert.deepEqual(folders(tree()), f('o13', 'c-py', 'a-py', 'b-py'));
});

/** The part it ships in turned by an app that did not know of parts of one's own: its Python lessons stand there, taken. */
const turnedBefore = (part: string, first: Parameters<typeof mine>[1] = () => {}) => {
  const on = mine(part, first);
  on.now();
  on.shipping();
  assert.deepEqual(folders(on.shipping()), f(part, 'a-py', 'b-py', 'c-py'));
  assert.deepEqual(folders(on.tree()), f(part, 'c', 'a', 'b'));
  return on;
};

test('where the part it ships in was turned before, the Python lesson goes to where the old one stands, with what was done and run in it', () => {
  const { kept, own, tree, update, shipping } = turnedBefore('o14', ({ tree }) => tree().write('o14-b', 'mine'));
  markDone(kept, lineOf('o14', 'l-o14-a-py'));
  keptIn(kept, 'o14').write('moonforge.runs.o14-a-py', '[{"at":1,"code":"# o14-a-py"}]');
  update();
  assert.deepEqual([folders(tree()), folders(shipping())], [f('o14', 'c-py', 'a-py', 'b-py', 'b'), []]);
  assert.ok(done(kept).has(lineOf(own.id, 'l-o14-a-py')));
  assert.equal(keptIn(kept, own.id).read('moonforge.runs.o14-a-py'), '[{"at":1,"code":"# o14-a-py"}]');
  const was = [...kept.held];
  update();
  assert.deepEqual([...kept.held], was, 'once');
});

test('a Python lesson they worked in where it ships stays there, and one they deleted there does not come back', () => {
  const { tree, update, shipping } = turnedBefore('o15');
  shipping().write('o15-a-py', 'mine = 1');
  assert.equal(typeof shipping().remove('f-o15-b-py'), 'object');
  update();
  assert.deepEqual([folders(shipping()), folders(tree())], [f('o15', 'a-py'), f('o15', 'c-py', 'a', 'b')]);
  assert.equal(shipping().words('o15-a-py'), 'mine = 1');
});

test('a done mark they took away where it ships is not given again as the lesson goes to their own part', () => {
  const { kept, own, tree, update, shipping } = turnedBefore('o16', ({ kept, own }) => markDone(kept, lineOf(own.id, 'l-o16-a'), lineOf(own.id, 'l-o16-b')));
  // The app before this one had carried the marks to the part it ships in, and they took one away there.
  shipping().carriedOn();
  markDone(kept, lineOf('o16', 'l-o16-b-py'));
  update();
  assert.deepEqual(folders(tree()), f('o16', 'c-py', 'a-py', 'b-py'));
  assert.deepEqual(['a-py', 'b-py'].map((one) => done(kept).has(lineOf(own.id, `l-o16-${one}`))), [false, true]);
});

test('where the courses cannot be read nothing is turned, and nothing is lost', () => {
  const { kept, tree } = mine('o17');
  ships('o17', py('o17', js('o17')));
  const was = [...kept.held].filter(([key]) => key.startsWith('moonforge.p.'));
  new Places(kept, []);
  assert.deepEqual(folders(tree()), f('o17', 'c', 'a', 'b'));
  assert.deepEqual([...kept.held].filter(([key]) => key.startsWith('moonforge.p.')), was);
});

test('a lesson that is not turned is brought up to what ships in a part of their own, where it stands, and stays as it is where nothing says it ever shipped so', () => {
  const { kept, tree } = mine('o18');
  const [a, b, c] = js('o18', ' two') as [Said, Said, Said];
  const ever = py('o18', js('o18'))[0]!.earlier!;
  starts(kept, ships('o18', [{ ...a, ever }, b, c]));
  assert.deepEqual([folders(tree()), ['a', 'b', 'c'].map((one) => tree().words(`o18-${one}`))], [f('o18', 'c', 'a', 'b'), ['// o18-a two', '// o18-b', '// o18-c']]);
});

test('the part opens after the update on the lesson that took the place of the one that was open, in the page’s tab too', () => {
  const { kept, own, update } = mine('o19', ({ kept, places, own }) => {
    places.goTo(own.id);
    markDone(kept, lineOf(own.id, 'l-o19-a'));
    keptIn(kept, own.id).write('moonforge.open', 'l-o19-a');
    kept.write(TABBED, tabsSaid({ blanks: [], held: { notebook: { part: own.id, lesson: 'l-o19-a', name: '1 · A', scroll: 0, cell: null } } }));
  });
  const places = update();
  const bench = new Bench(keptIn(kept, places.part.id), places.part.begins);
  assert.deepEqual([places.part.id, bench.lesson?.id, tabsKept((key) => kept.read(key)).tabs.held.notebook?.lesson], [own.id, 'l-o19-a-py', 'l-o19-a-py']);
});
