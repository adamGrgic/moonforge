import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { doAct } from './ask/helper.ts';
import { Bench } from './bench.ts';
import { changesOn } from './changing.ts';
import { dropIn, lineOf, projectLine } from './dropping.ts';
import type { Part } from './places.ts';
import { keptIn, Places, treeIn } from './places.ts';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });

const LESSONS = ['1 · Why assembly exists', '2 · Follow a number', '3 · Choose a path', '4 · Build a loop', '5 · Walk through memory', '6 · Count empty slots', '7 · Read individual bits', '8 · Traverse a grid', '9 · Build a running scoreboard'];

/** The owner's Assembly: a part "1 · First steps", open, with a folder of nine lesson folders in it, each a Lesson and a program.s, and
 *  two parts after it. The open part's tree is the bench's, as in the page. */
function assembly() {
  const kept = store();
  const places = new Places(kept);
  const project = places.addProject('Assembly', { part: '1 · First steps' });
  const [first] = places.project.parts;
  const loops = places.addPart('2 · Loops', project.id, false);
  const memory = places.addPart('3 · Memory', project.id, false);
  const bench = new Bench(keptIn(kept, first!.id), first!.begins);
  const treeOf = (part: Part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part));
  const tree = treeOf(first!);
  const folder = tree.add('folder', 'Beginner lessons', null);
  for (const title of LESSONS) tree.addLesson({ title, text: `What ${title.slice(4)} is about.`, files: [{ kind: 'assembly', text: `# ${title}` }] }, undefined, folder.id);
  const lessons = tree.children(folder.id);
  // The tree as it is seen: each thing, what it holds and its words, in their order.
  const seen = (tree: ReturnType<typeof treeOf>, from: string | null): unknown[] => tree.children(from).map((one) => [one.id, one.kind, one.name, one.kind === 'folder' ? seen(tree, one.id) : tree.words(one.id)]);
  const state = () => JSON.stringify({ parts: places.project.parts, trees: places.project.parts.map((one) => seen(treeOf(one), null)) });
  return { kept, places, bench, treeOf, project, first: first!, loops, memory, folder, lessons, state };
}

test('nine lesson folders dropped between the parts of a project become nine parts there, in order, each holding its Lesson and its program, and one undo puts it all back', () => {
  const { places, treeOf, project, first, folder, lessons, state } = assembly();
  const was = state();
  const came = dropIn(places, treeOf, lessons.map((one) => lineOf(first.id, one.id)), projectLine(project.id), 1);
  assert.equal(typeof came, 'object', String(came));
  if (typeof came === 'string') return;
  assert.equal(came.says, '9 things are parts of Assembly now');
  const parts = places.project.parts;
  assert.deepEqual(
    parts.map((one) => one.name),
    ['1 · First steps', ...LESSONS.map((one, n) => `${n + 2} · ${one.slice(4)}`), '2 · Loops', '3 · Memory'],
    'each at its place, named as its folder was and numbered by where it stands; the parts after keep their names until Tidy names',
  );
  for (const [n, part] of parts.slice(1, 10).entries()) {
    const tree = treeOf(part);
    const top = tree.children(null).filter((one) => one.kind !== 'conversation');
    assert.deepEqual(top.map((one) => one.name), ['Lesson', 'program.s'], `${part.name} holds its Lesson and its program at its top`);
    assert.equal(tree.words(top[0]!.id), `What ${LESSONS[n]!.slice(4)} is about.`);
    assert.equal(tree.words(top[1]!.id), `# ${LESSONS[n]}`);
  }
  assert.equal(treeOf(first).get(folder.id)?.kind, 'folder', 'the folder they were in stays');
  assert.deepEqual(treeOf(first).children(folder.id), [], 'and holds nothing now');
  assert.ok(lessons.every((one) => !treeOf(first).get(one.id)), 'each emptied lesson folder is gone');
  came.back();
  assert.equal(state(), was, 'one undo puts back the parts, the moves and the folders, as they were');
  assert.deepEqual(treeOf(first).children(folder.id).map((one) => one.name), LESSONS);
});

test('a lesson or a file dropped alone between parts becomes a part holding it, named as it is', () => {
  const { places, treeOf, project, first, lessons } = assembly();
  const [lesson, file] = treeOf(first).children(lessons[0]!.id);
  const came = dropIn(places, treeOf, [lineOf(first.id, file!.id)], projectLine(project.id), 3);
  assert.equal(typeof came, 'object', String(came));
  const made = places.project.parts.at(-1)!;
  assert.equal(made.name, '4 · Program', 'at the end, numbered as the others are');
  assert.deepEqual(treeOf(made).children(null).filter((one) => one.kind !== 'conversation').map((one) => one.id), [file!.id]);
  assert.deepEqual(treeOf(first).children(lessons[0]!.id).map((one) => one.id), [lesson!.id], 'what was beside it stays');
});

test('things dropped into another part, at its top or in a folder of it, move there with all they hold, and one undo puts them back', () => {
  const { places, treeOf, first, loops, folder, lessons, state } = assembly();
  const was = state();
  const there = treeOf(loops);
  const into = there.add('folder', 'Exercises', null);
  const before = state();
  const top = dropIn(places, treeOf, [lineOf(first.id, lessons[0]!.id), lineOf(first.id, lessons[1]!.id)], lineOf(loops.id), 0);
  assert.equal(typeof top, 'object', String(top));
  if (typeof top === 'string') return;
  assert.equal(top.says, '2 things were moved to 2 · Loops');
  assert.deepEqual(treeOf(loops).children(null).slice(0, 2).map((one) => one.id), [lessons[0]!.id, lessons[1]!.id], 'at the place dropped, in their order');
  assert.deepEqual(treeOf(loops).children(lessons[0]!.id).map((one) => one.name), ['Lesson', 'program.s']);
  const deep = dropIn(places, treeOf, [lineOf(first.id, lessons[2]!.id)], lineOf(loops.id, into.id), 0);
  assert.equal(typeof deep, 'object', String(deep));
  if (typeof deep === 'string') return;
  assert.equal(deep.says, '3 · Choose a path was moved to Exercises, in 2 · Loops');
  assert.deepEqual(treeOf(loops).children(into.id).map((one) => one.id), [lessons[2]!.id]);
  deep.back();
  top.back();
  assert.equal(state(), before, 'each undo puts back all it moved');
  assert.deepEqual(treeOf(first).children(folder.id).map((one) => one.name), LESSONS);
  assert.notEqual(was, before);
});

test('a drop that cannot be done is refused in a sentence that says what can be done instead, and changes nothing', () => {
  const { places, treeOf, project, first, loops, folder, lessons, state } = assembly();
  const was = state();
  const file = treeOf(first).children(lessons[0]!.id)[1]!;
  assert.match(String(dropIn(places, treeOf, [lineOf(loops.id)], lineOf(first.id, folder.id), 0)), /^Projects and their parts stand in the order they were made, and a part goes into nothing else\. To put what a part holds somewhere else, open it and drag its things there\.$/);
  assert.equal(dropIn(places, treeOf, [`${lineOf(first.id, file.id)}:registers`], projectLine(project.id), 1), 'An output stays with its file. Keep it, and it is a thing of its own.');
  assert.equal(dropIn(places, treeOf, [lineOf(first.id, lessons[1]!.id)], lineOf(first.id, file.id), 0), 'Only a folder holds other things: drop it on a folder or a part, or between the parts of a project.');
  assert.equal(dropIn(places, treeOf, [lineOf(first.id, lessons[1]!.id)], null, 0), 'A thing of a part goes into a folder or a part, or between the parts of a project, where it becomes a part of its own.');
  assert.match(String(dropIn(places, treeOf, [lineOf(first.id, 'talk')], projectLine(project.id), 1)), /A part has its one conversation, which stays with it\./);
  places.addPart('2 · Why assembly exists', project.id, false, 1);
  const named = state();
  assert.equal(dropIn(places, treeOf, [lineOf(first.id, lessons[0]!.id)], projectLine(project.id), 1), 'There is a part called 2 · Why assembly exists in Assembly already. Rename 1 · Why assembly exists first, or drop it into that part.');
  assert.equal(state(), named, 'nothing changed by a refusal');
  assert.notEqual(was, named);
});

test('the agent makes things parts of a project by move to=project, at its place, as a drop between parts does, and one undo puts it back', () => {
  const { places, bench, treeOf, first, folder, lessons, state } = assembly();
  const was = state();
  const undo: (() => void)[] = [];
  const acts = changesOn({ places, treeOf, bench, free: () => true, ask: { sure: async () => true, change: async () => true }, undone: () => {}, moved: (_, __, back) => void undo.push(back), made: () => {}, tidy: async () => null });
  const said = doAct(acts, { act: 'move', id: lessons.slice(0, 2).map((one) => one.id).join(','), to: 'project', at: 2 }, { project: first.id, open: true }).said;
  assert.match(said, /^Done: move\. They are the parts 2 · Why assembly exists \(part=\w+\), 3 · Follow a number \(part=\w+\) of Assembly now\.$/);
  assert.deepEqual(places.project.parts.map((one) => one.name), ['1 · First steps', '2 · Why assembly exists', '3 · Follow a number', '2 · Loops', '3 · Memory']);
  assert.equal(treeOf(first).children(folder.id).length, 7);
  assert.equal(undo.length, 1);
  undo[0]!();
  assert.equal(state(), was);
  assert.match(doAct(acts, { act: 'move', id: lessons[0]!.id, project: 'nope' }, { project: first.id, open: true }).said, /^Not done: There is no project with the id nope\./);
});

test('among parts that are not numbered, a lesson folder made a part leaves its number among lessons behind', () => {
  const { places, treeOf, project, first, lessons } = assembly();
  places.renamePart('First steps', first.id);
  for (const part of places.project.parts.slice(1)) places.renamePart(part.name.slice(4), part.id);
  const came = dropIn(places, treeOf, lessons.slice(0, 2).map((one) => lineOf(first.id, one.id)), projectLine(project.id), 3);
  assert.equal(typeof came, 'object', String(came));
  assert.deepEqual(places.project.parts.map((one) => one.name), ['First steps', 'Loops', 'Memory', 'Why assembly exists', 'Follow a number']);
});
