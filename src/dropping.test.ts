import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { OutlineNode } from '../../moonglass/src/core/outline.ts';
import { doAct } from './ask/helper.ts';
import { beforeLine } from './before.ts';
import { Bench } from './bench.ts';
import { changesOn } from './changing.ts';
import type { Taught } from './course/packs.ts';
import { packsOf } from './course/packs.ts';
import { dropIn, lineOf, projectLine } from './dropping.ts';
import { piecesOf } from './notebook.ts';
import { atLevel, indexed, sectionLine, sectionsOf, withSections } from './page.ts';
import type { Part, Project } from './places.ts';
import { keptIn, Places, treeIn } from './places.ts';
import { DONE, doneIn, markDone } from './progress.ts';
import { projectNodes } from './projectlines.ts';
import type { Code, Component, Tree } from './tree.ts';
import { isCode, isOwn, SETS, teach } from './tree.ts';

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
  const state = () => stateOf(places, treeOf);
  // Dropped in the full tree, as the panels draw it.
  const drop = (lines: readonly string[], parent: string | null, index: number) => dropIn(places, treeOf, lines, parent, index, projectNodes(places, treeOf));
  return { kept, places, bench, treeOf, project, first: first!, loops, memory, folder, lessons, state, drop };
}
/** The open project as it is seen: its parts, and in each every thing, what it holds and its words, in their order. */
const stateOf = (places: Places, treeOf: (part: Part) => Tree): string => {
  const seen = (tree: Tree, from: string | null): unknown[] => tree.children(from).map((one) => [one.id, one.kind, one.name, one.kind === 'folder' ? seen(tree, one.id) : tree.words(one.id)]);
  return JSON.stringify({ parts: places.project.parts, trees: places.project.parts.map((one) => seen(treeOf(one), null)) });
};

test('nine lesson folders dropped between the parts of a project become nine parts there, in order, each holding its Lesson and its program, and one undo puts it all back', () => {
  const { places, treeOf, project, first, folder, lessons, state, drop } = assembly();
  const was = state();
  const came = drop(lessons.map((one) => lineOf(first.id, one.id)), projectLine(project.id), 1);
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
  const { places, treeOf, project, first, lessons, drop } = assembly();
  const [lesson, file] = treeOf(first).children(lessons[0]!.id);
  const came = drop([lineOf(first.id, file!.id)], projectLine(project.id), 3);
  assert.equal(typeof came, 'object', String(came));
  const made = places.project.parts.at(-1)!;
  assert.equal(made.name, '4 · Program', 'at the end, numbered as the others are');
  assert.deepEqual(treeOf(made).children(null).filter((one) => one.kind !== 'conversation').map((one) => one.id), [file!.id]);
  assert.deepEqual(treeOf(first).children(lessons[0]!.id).map((one) => one.id), [lesson!.id], 'what was beside it stays');
});

test('things dropped into another part, at its top or in a folder of it, move there with all they hold, and one undo puts them back', () => {
  const { treeOf, first, loops, folder, lessons, state, drop } = assembly();
  const was = state();
  const there = treeOf(loops);
  const into = there.add('folder', 'Exercises', null);
  const before = state();
  const top = drop([lineOf(first.id, lessons[0]!.id), lineOf(first.id, lessons[1]!.id)], lineOf(loops.id), 0);
  assert.equal(typeof top, 'object', String(top));
  if (typeof top === 'string') return;
  assert.equal(top.says, '2 things were moved to 2 · Loops');
  assert.deepEqual(treeOf(loops).children(null).slice(0, 2).map((one) => one.id), [lessons[0]!.id, lessons[1]!.id], 'at the place dropped, in their order');
  assert.deepEqual(treeOf(loops).children(lessons[0]!.id).map((one) => one.name), ['Lesson', 'program.s']);
  const deep = drop([lineOf(first.id, lessons[2]!.id)], lineOf(loops.id, into.id), 0);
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
  const { places, treeOf, project, first, loops, folder, lessons, state, drop } = assembly();
  const was = state();
  const file = treeOf(first).children(lessons[0]!.id)[1]!;
  assert.match(String(drop([lineOf(loops.id)], lineOf(first.id, folder.id), 0)), /^Projects and their parts stand in the order they were made, and a part goes into nothing else\. To put what a part holds somewhere else, open it and drag its things there\.$/);
  assert.equal(drop([`${lineOf(first.id, file.id)}:registers`], projectLine(project.id), 1), 'An output stays with its file. Keep it, and it is a thing of its own.');
  assert.equal(drop([lineOf(first.id, lessons[1]!.id)], lineOf(first.id, file.id), 0), 'Only a folder holds other things: drop it on a folder or a part, or between the parts of a project.');
  assert.equal(drop([lineOf(first.id, lessons[1]!.id)], null, 0), 'A thing of a part goes into a folder or a part, or between the parts of a project, where it becomes a part of its own.');
  assert.match(String(drop([lineOf(first.id, 'talk')], projectLine(project.id), 1)), /A part has its one conversation, which stays with it\./);
  // Two files of one name cannot stand in one place: neither is moved, the one before them neither.
  const programs = lessons.slice(1, 3).map((one) => lineOf(first.id, treeOf(first).children(one.id)[1]!.id));
  assert.equal(drop([lineOf(first.id, lessons[0]!.id), ...programs], lineOf(first.id), 0), 'Two of them are called program.s: rename one first.');
  assert.equal(state(), was);
  places.addPart('2 · Why assembly exists', project.id, false, 1);
  const named = state();
  assert.equal(drop([lineOf(first.id, lessons[0]!.id)], projectLine(project.id), 1), 'There is a part called 2 · Why assembly exists in Assembly already. Rename 1 · Why assembly exists first, or drop it into that part.');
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
  const { places, project, first, lessons, drop } = assembly();
  places.renamePart('First steps', first.id);
  for (const part of places.project.parts.slice(1)) places.renamePart(part.name.slice(4), part.id);
  const came = drop(lessons.slice(0, 2).map((one) => lineOf(first.id, one.id)), projectLine(project.id), 3);
  assert.equal(typeof came, 'object', String(came));
  assert.deepEqual(places.project.parts.map((one) => one.name), ['First steps', 'Loops', 'Memory', 'Why assembly exists', 'Follow a number']);
});

/** Everything that is drawn, in the full tree or in the index beside the page. */
type Drawing = (on: { places: Places; treeOf: (part: Part) => Tree; project: Project; kept: Kept }, lesson?: string | null) => OutlineNode[];
/** The full tree, where the panels are used. */
const full: Drawing = ({ places, treeOf, kept }) => projectNodes(places, treeOf, { done: doneIn(kept.read(DONE)), open: () => false });
/** The index beside the page, at the level of the open project, with the plan of the lesson that is open in the place of its line. */
const index: Drawing = (on, lesson = null) => {
  const { places, treeOf, project, kept } = on;
  const plans = new Map(
    places.project.parts.flatMap((part) => {
      const tree = treeOf(part);
      const filesBy = (lesson: Component) => (isOwn(lesson) ? [] : tree.children(lesson.in)).filter(isCode).map((one) => ({ id: one.id, kind: one.kind as Code, name: one.name, text: tree.words(one.id) }));
      return tree.listed().filter((one) => one.kind === 'lesson').map((one) => [lineOf(part.id, one.id), sectionsOf(piecesOf(tree.words(one.id), filesBy(one)))] as const);
    }),
  );
  const all = withSections(full(on), lesson, plans.get(lesson ?? '') ?? [], (file) => lineOf(places.part.id, file), plans);
  return atLevel(indexed(all, { done: doneIn(kept.read(DONE)), now: lesson, reading: null }), 'project', projectLine(project.id));
};
const DRAWINGS = { 'the full tree': full, 'the index beside the page': index };
/** The lines drawn under a line, by their ids. */
const under = (nodes: readonly OutlineNode[], id: string): string[] => {
  const find = (all: readonly OutlineNode[]): OutlineNode | undefined => all.flatMap((one) => (one.id === id ? [one] : [find(one.children ?? [])].filter((each) => each !== undefined)))[0];
  return (find(nodes)?.children ?? []).map((one) => one.id);
};

/** A project of one's own. Its first part is open, and holds its conversation, four folders that are a lesson each, a program between the
 *  first two and another before the last. The second holds two lessons with a program before and between them, and a folder of the same. */
function mine() {
  const kept = store();
  const places = new Places(kept);
  const project = places.addProject('Notes', { part: '1 · Mine' });
  const [first] = places.project.parts;
  const second = places.addPart('2 · Later', project.id, false);
  const bench = new Bench(keptIn(kept, first!.id), first!.begins);
  const treeOf = (part: Part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part));
  const fill = (part: Part, into: string | null, things: readonly string[]) => {
    const tree = treeOf(part);
    for (const one of things) {
      if (one.includes('.')) tree.add('program', one, into, { text: `# ${one}` });
      else tree.addLesson({ title: one, text: `What ${one} is.`, files: [{ kind: 'program', text: `# ${one}` }] }, undefined, into);
    }
    return tree.children(into).filter((one) => one.kind !== 'conversation').map((one) => lineOf(part.id, one.id));
  };
  const things = fill(first!, null, ['One', 'notes.py', 'Two', 'Three', 'more.py', 'Four']);
  fill(second, null, ['early.py', 'Five', 'between.py', 'Six']);
  const folder = treeOf(second).add('folder', 'Exercises', null);
  fill(second, folder.id, ['first.py', 'Seven', 'second.py', 'Eight']);
  assert.equal(treeOf(first!).children(null)[0]!.kind, 'conversation', 'a part of one’s own begins with its conversation');
  return { kept, places, bench, treeOf, project, first: first!, second, folder, things, state: () => stateOf(places, treeOf) };
}
type Mine = ReturnType<typeof mine>;
/** What stands in a part or a folder, by its lines, drawn or not. */
const standing = ({ places, treeOf }: Pick<Mine, 'places' | 'treeOf'>, parent: string): string[] => {
  const [, part, folder = null] = parent.split(':');
  return treeOf(places.partOf(part!)!).children(folder).map((one) => lineOf(part!, one.id));
};

/** Drops lines at each place there is under a parent, as it is drawn, and puts them back: each time they stand between the two lines they
 *  were dropped between, all else stands as it did, and Undo puts back everything. */
function everyPlace(on: Mine, how: string, dragged: readonly string[], parent: string): void {
  const drawing = DRAWINGS[how as keyof typeof DRAWINGS];
  const [was, stood] = [on.state(), standing(on, parent)];
  const rest = under(drawing(on), parent).filter((one) => !dragged.includes(one));
  assert.ok(rest.length > 1, 'there are lines to drop it between');
  const to = parent.split(':')[1]!;
  const moved = dragged.map((one) => lineOf(to, one.split(':')[2]!));
  for (let at = 0; at <= rest.length; at += 1) {
    const says = `${dragged.length} dropped at ${at} in ${how}`;
    const came = dropIn(on.places, on.treeOf, dragged, parent, at, drawing(on));
    assert.equal(typeof came, 'object', String(came));
    if (typeof came === 'string') return;
    assert.deepEqual(under(drawing(on), parent), [...rest.slice(0, at), ...moved, ...rest.slice(at)], says);
    assert.deepEqual(standing(on, parent).filter((one) => !moved.includes(one)), stood.filter((one) => !dragged.includes(one)), `${says}: what was not dropped keeps its place, drawn or not`);
    came.back();
    assert.equal(on.state(), was, `${says}: Undo puts it back`);
  }
}

for (const how of Object.keys(DRAWINGS)) {
  test(`a line dropped between two others of a part of one’s own stands between those two, in ${how}`, () => {
    const on = mine();
    const drawn = under(DRAWINGS[how as keyof typeof DRAWINGS](on), lineOf(on.first.id));
    for (const one of on.things.filter((each) => drawn.includes(each))) everyPlace(on, how, [one], lineOf(on.first.id));
  });

  test(`several lines dropped at once stand together between the two they were dropped between, in ${how}`, () => {
    const on = mine();
    const [one, , two, three, , four] = on.things as [string, string, string, string, string, string];
    for (const dragged of [[one, two], [one, four], [two, three], [one, three]]) everyPlace(on, how, dragged, lineOf(on.first.id));
  });

  test(`a line dropped into another part, or into a folder of it, stands between the two it was dropped between, in ${how}`, () => {
    const on = mine();
    const [one, , two] = on.things as [string, string, string];
    for (const parent of [lineOf(on.second.id), lineOf(on.second.id, on.folder.id)]) {
      everyPlace(on, how, [one], parent);
      everyPlace(on, how, [one, two], parent);
    }
  });
}

test('the conversation, which the index does not draw, is counted only where it is drawn, and is not moved', () => {
  const on = mine();
  const parent = lineOf(on.first.id);
  const talk = lineOf(on.first.id, 'talk');
  const [one, notes, two, three, more, four] = on.things as [string, string, string, string, string, string];
  assert.deepEqual([under(full(on), parent).includes(talk), under(index(on), parent).includes(talk)], [true, false]);
  const lands = (drawing: Drawing, dragged: string, after: string): string[] => {
    // The place right after a line, or the first there where that line is not drawn.
    const at = under(drawing(on), parent).filter((each) => each !== dragged).indexOf(after) + 1;
    const came = dropIn(on.places, on.treeOf, [dragged], parent, at, drawing(on));
    assert.ok(typeof came !== 'string', String(came));
    const now = standing(on, parent);
    came.back();
    return now;
  };
  for (const drawing of Object.values(DRAWINGS)) {
    assert.deepEqual(lands(drawing, four, talk), [talk, four, one, notes, two, three, more]);
    assert.deepEqual(lands(drawing, four, two), [talk, one, notes, two, four, three, more]);
  }
  assert.deepEqual(lands(full, notes, three), [talk, one, two, three, notes, more, four]);
});

test('what is dropped above the lesson that is open goes before it, and what is dropped among its cells or below them goes after it', () => {
  const on = mine();
  const tree = on.bench.tree;
  const [one, notes, two, three, more, four] = on.things as [string, string, string, string, string, string];
  const talk = lineOf(on.first.id, 'talk');
  const long = { text: 'First.\n\n<!-- cell -->\n\nSecond.\n\n<!-- cell -->\n\nThird.', book: true };
  const lands = (parent: string, at: number, lesson: string | null): string[] => {
    const was = on.state();
    const came = dropIn(on.places, on.treeOf, [four], parent, at, index(on, lesson));
    assert.ok(typeof came !== 'string', String(came));
    const now = standing(on, parent);
    came.back();
    assert.equal(on.state(), was);
    return now;
  };
  // A folder that holds one lesson and nothing beside it is drawn as that lesson, its cells right under it: the open one's do not name it.
  const folder = tree.add('folder', 'Reading', null);
  const alone = lineOf(on.first.id, tree.add('lesson', 'A long read', folder.id, long).id);
  const inside = tree.children(one.split(':')[2]!).map((each) => lineOf(on.first.id, each.id));
  for (const [parent, holds, cells] of [[lineOf(on.first.id, folder.id), [alone], 3], [one, inside, 2]] as const) {
    for (const opened of [holds[0]!, null]) {
      assert.deepEqual(under(index(on, opened), parent), Array.from({ length: cells }, (_, at) => sectionLine(at, opened ? undefined : holds[0])));
      assert.deepEqual(lands(parent, 0, opened), [four, ...holds]);
      for (let at = 1; at <= cells; at += 1) assert.deepEqual(lands(parent, at, opened), [...holds, four]);
    }
  }
  // Beside other things its cells stand in the place of its line, or its line stands there with them under it: either is the lesson.
  tree.remove(folder.id);
  const read = tree.add('lesson', 'A long read', null, long);
  tree.move(read.id, null, 4);
  const [parent, line] = [lineOf(on.first.id), lineOf(on.first.id, read.id)];
  assert.deepEqual(standing(on, parent), [talk, one, notes, two, line, three, more, four]);
  const rest = under(index(on, line), parent).filter((each) => each !== four);
  const its = rest.flatMap((each, at) => (each === line || each.startsWith('section:') ? [at] : []));
  assert.ok(its.length > 0);
  assert.deepEqual(lands(parent, its[0]!, line), [talk, one, notes, two, four, line, three, more]);
  for (const at of its) assert.deepEqual(lands(parent, at + 1, line), [talk, one, notes, two, line, four, three, more]);
});

test('in the index at the level of a project, what is dropped before, between or after its parts becomes parts of it there, and one undo puts it back', () => {
  const on = mine();
  const [one, , two] = on.things as [string, string, string];
  const parts = index(on).map((each) => each.id);
  assert.deepEqual(parts, [lineOf(on.first.id), lineOf(on.second.id)], 'no line is drawn above the parts');
  const was = on.state();
  for (const dragged of [[one], [one, two]]) {
    for (let at = 0; at <= parts.length; at += 1) {
      const came = dropIn(on.places, on.treeOf, dragged, projectLine(on.project.id), at, index(on));
      assert.ok(typeof came !== 'string', String(came));
      const now = index(on);
      const made = now.slice(at, at + dragged.length);
      assert.deepEqual(made.map((each) => each.name), ['One', 'Two'].slice(0, dragged.length).map((name, n) => `${at + n + 1} · ${name}`));
      assert.deepEqual(now.filter((each) => !made.includes(each)).map((each) => each.id), parts);
      came.back();
      assert.equal(on.state(), was, 'Undo puts it back');
    }
  }
  // A place among those lines comes with no parent: at that level it is the project that is open, and at the level of all projects none.
  assert.match(String(dropIn(on.places, on.treeOf, [one], null, 1, index(on))), /^A thing of a part goes into a folder or a part/);
  const projects = readFileSync(new URL('./projects.tsx', import.meta.url), 'utf8');
  assert.match(projects, /const moved = \(lines: readonly string\[\], above: string \| null, index: number\)(?:[^\n]+\n){3}\s+const at = drawn\.now\(\);\s+const parent = above \?\? \(at\.level === 'project' \? projectLine\(at\.project\.id\) : null\);/);
});

test('where old lessons are folded into "Kept from before", a line stands between the two it was dropped between, and none of the old ones is moved', () => {
  const kept = store();
  const lesson = (id: string, title: string, end: string, more = {}) => ({ id, title, lesson: 'Words.', file: `one.${end}`, start: '1', tests: 'check()', ...more });
  const ships = (lessons: readonly object[]) => {
    const packs = packsOf([{ id: 'd1c', name: 'Course', parts: [{ id: 'd1', name: '1 · Part', lessons }] }]);
    SETS['d1'] = packs[0]!.parts[0]!.lessons as Taught[];
    teach([], true);
    return new Places(kept, packs, { known: true });
  };
  const letters = ['a', 'b', 'c', 'd'];
  const begun = ships(letters.map((one, n) => lesson(`d1-${one}`, `${n + 1} · ${one.toUpperCase()}`, 'js')));
  for (const one of ['a', 'b', 'c']) treeIn(kept, begun.partOf('d1')!).write(`d1-${one}`, 'mine');
  markDone(kept, lineOf('d1', 'l-d1-a'), lineOf('d1', 'l-d1-b'), lineOf('d1', 'l-d1-c'));
  const places = ships(letters.map((one, n) => lesson(`d1-${one}-py`, `${n + 1} · ${one.toUpperCase()}`, 'py', { was: `d1-${one}` })));
  places.goTo('d1');
  const own = treeIn(kept, places.partOf('d1')!);
  const treeOf = (part: Part) => (part.id === 'd1' ? own : treeIn(kept, part));
  const on = { places, treeOf, project: places.project, kept };
  const parent = lineOf('d1');
  const now = letters.map((one) => lineOf('d1', `f-d1-${one}-py`)) as [string, string, string, string];
  const fold = beforeLine('d1', null);
  for (const drawing of Object.values(DRAWINGS)) {
    const top = () => under(drawing(on), parent).filter((one) => one !== lineOf('d1', 'talk'));
    // In the full tree the conversation is drawn among them: the places are said by the line that stands before.
    const placeAfter = (line: string, but: string) => under(drawing(on), parent).filter((one) => one !== but).indexOf(line) + 1;
    assert.deepEqual(top(), [...now, fold]);
    const stood = standing(on, parent);
    for (const [after, came] of [[now[0], [now[0], now[3], now[1], now[2]]], [now[1], [now[0], now[1], now[3], now[2]]], [now[2], now], [fold, now]] as const) {
      const back = dropIn(places, treeOf, [now[3]], parent, placeAfter(after, now[3]), drawing(on));
      assert.ok(typeof back !== 'string', String(back));
      assert.deepEqual(top(), [...came, fold]);
      assert.deepEqual(standing(on, parent).filter((one) => one !== now[3]), stood.filter((one) => one !== now[3]));
      back.back();
      assert.deepEqual(standing(on, parent), stood);
    }
    // One of the old ones, taken out of the fold.
    const old = lineOf('d1', 'f-d1-c');
    const out = dropIn(places, treeOf, [old], parent, placeAfter(now[0], old), drawing(on));
    assert.ok(typeof out !== 'string', String(out));
    assert.deepEqual(top(), [now[0], old, now[1], now[2], now[3], fold]);
    out.back();
    assert.deepEqual([top(), standing(on, parent)], [[...now, fold], stood], 'and Undo puts it back in the fold');
  }
});
