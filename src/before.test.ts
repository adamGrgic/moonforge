// What somebody who has worked in a course sees once it is turned into Python: each lesson once, done, and what they wrote within two
// presses (docs/one-download.md). The lessons here are the tests' own.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { OutlineNode } from '../../moonglass/src/core/outline.ts';
import { beforeLine, cellsOf, doneBefore, foldOf, KEPT_BEFORE, lessonAt } from './before.ts';
import { Bench } from './bench.ts';
import { moveIn } from './changing.ts';
import type { Pack, Taught } from './course/packs.ts';
import { packsOf } from './course/packs.ts';
import { doingOn, treeSaid } from './doing.ts';
import { drivesOn } from './driving.ts';
import { dropIn, lineOf } from './dropping.ts';
import { projectsSaid } from './making.ts';
import { piecesOf } from './notebook.ts';
import { goneSaid } from './notices.ts';
import { cellStands, indexed, sectionLine, sectionsOf } from './page.ts';
import type { Part } from './places.ts';
import { keptIn, Places, treeIn } from './places.ts';
import { DONE, doneIn, markDone, markRight, RIGHT, rightIn } from './progress.ts';
import { projectNodes } from './projectlines.ts';
import { cellsIn, screenOf } from './seen.ts';
import { ANSWER_AGAIN, judgedOf } from './steps.ts';
import { TABBED, tabsKept, tabsSaid } from './tabbed.ts';
import { lessonNamed, offerOnce, tidyNames } from './tidy.ts';
import type { Code, Component, Tree } from './tree.ts';
import { isCode, SETS, teach } from './tree.ts';

interface Shelf extends Kept {
  held: Map<string, string>;
}
const store = (held = new Map<string, string>()): Shelf => ({ held, read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
type Said = Record<string, unknown>;
const words = (...files: string[]) => files.map((one) => `Words of ${one}.\n\n\`\`\`file\n${one}\n\`\`\``).join('\n\n');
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
const treesOf = (kept: Kept) => (part: Part): Tree => treeIn(kept, part);
const treeOf = (kept: Kept, part: string): Tree => treeIn(kept, { id: part, name: 'x', begins: part });
const done = (kept: Kept) => doneIn(kept.read(DONE));
const line = (part: string, lesson: string) => lineOf(part, `l-${lesson}`);
const LETTERS = 'abcdefghijkl'.split('');
const many = (of: typeof js, part: string, letters: readonly string[]) => letters.map((one, at) => of(`${part}-${one}`, `${at + 1} · ${one.toUpperCase()}`));

/** Somebody who did some of a course of so many lessons, and only began others, takes the update that turns it into Python. */
const turned = (part: string, { all = 3, did = [] as readonly string[], began = [] as readonly string[], first = (_: Tree) => {} } = {}) => {
  const kept = store();
  const letters = LETTERS.slice(0, all);
  starts(kept, ships(part, many(js, part, letters)));
  const tree = treeOf(kept, part);
  for (const one of [...did, ...began]) tree.write(`${part}-${one}`, `let ${one} = 'mine';`);
  first(tree);
  markDone(kept, ...did.map((one) => line(part, `${part}-${one}`)));
  const places = starts(kept, ships(part, many(py, part, letters)));
  return { kept, places, tree: treeOf(kept, part) };
};
const under = (nodes: readonly OutlineNode[], id: string): OutlineNode | undefined => {
  for (const one of nodes) {
    const found = one.id === id ? one : under(one.children ?? [], id);
    if (found) return found;
  }
};
/** What the index draws in a part, or in a folder of it: its folders of lessons, and the line that old ones are folded into. */
const drawn = (kept: Kept, places: Places, at: string, open: (line: string) => boolean = () => false): OutlineNode[] =>
  (under(projectNodes(places, treesOf(kept), { done: done(kept), open }), at)?.children ?? []).filter((one) => one.kind === 'folder' || one.kind === 'before');
const ids = (nodes: readonly OutlineNode[]) => nodes.map((one) => one.id);
const f = (part: string, ...lessons: string[]) => lessons.map((one) => lineOf(part, `f-${part}-${one}`));

test('twelve lessons done show as twelve lines, and one fold of twelve after them', () => {
  const { kept, places, tree } = turned('b1', { all: 12, did: LETTERS });
  const all = drawn(kept, places, lineOf('b1'));
  assert.deepEqual(ids(all), [...f('b1', ...LETTERS.map((one) => `${one}-py`)), beforeLine('b1', null)]);
  const fold = all.at(-1)!;
  assert.deepEqual([fold.name, fold.tag, ids(fold.children!)], [KEPT_BEFORE, '12', f('b1', ...LETTERS)]);
  assert.ok(LETTERS.every((one) => done(kept).has(line('b1', `b1-${one}-py`))), 'and each of the twelve is done');
  // Two presses from what they wrote: the fold, then the lesson.
  const bench = new Bench(keptIn(kept, 'b1'), 'b1', { ships: true });
  bench.open('b1-c');
  assert.equal(bench.codeOf('b1-c'), "let c = 'mine';");
  assert.equal(tree.children(null).filter((one) => one.kind === 'folder').length, 24, 'all of them are where they were kept');
});

test('a part of lessons all done is done, whatever is kept from before in it, and the fold has no mark of its own', () => {
  const { kept, places } = turned('b2', { did: ['a', 'b', 'c'], began: [] });
  const lines = indexed(projectNodes(places, treesOf(kept), { done: done(kept), open: () => false }), { done: done(kept), now: null, reading: null });
  assert.equal(under(lines, lineOf('b2'))!.state, 'done');
  const fold = under(lines, beforeLine('b2', null))!;
  assert.deepEqual([fold.state, fold.mark, fold.children!.length], [undefined, undefined, 3]);
  // Nor does an old one that was only begun hold it back, once its Python one is done.
  const other = turned('b2', { did: ['a', 'b'], began: ['c'] });
  markDone(other.kept, line('b2', 'b2-c-py'));
  const now = indexed(projectNodes(other.places, treesOf(other.kept), { done: done(other.kept), open: () => false }), { done: done(other.kept), now: null, reading: null });
  assert.equal(under(now, lineOf('b2'))!.state, 'done');
});

test('a lesson that was begun and not done stays right after its Python one', () => {
  const { kept, places } = turned('b3', { did: ['a'], began: ['b'] });
  const all = drawn(kept, places, lineOf('b3'));
  assert.deepEqual(ids(all), [...f('b3', 'a-py', 'b-py', 'b', 'c-py'), beforeLine('b3', null)]);
  assert.deepEqual(ids(all.at(-1)!.children!), f('b3', 'a'));
});

test('a done lesson that they moved stays where they put it, moved before the update or after it', () => {
  const before = turned('b4', { did: ['a', 'b'], first: (tree) => void tree.move('f-b4-a', null, 2) });
  assert.deepEqual(ids(drawn(before.kept, before.places, lineOf('b4'))), [...f('b4', 'b-py', 'c-py', 'a-py', 'a'), beforeLine('b4', null)]);

  const { kept, places } = turned('b5', { did: ['a', 'b'] });
  const part = places.project.parts.find((one) => one.id === 'b5') ?? { id: 'b5', name: 'x', begins: 'b5' };
  // One tree through the move and its Undo, as the app has it.
  const own = treeOf(kept, 'b5');
  const back = moveIn(() => own, part, 'f-b5-a', part, null, 1);
  assert.ok(typeof back !== 'string');
  assert.deepEqual(ids(drawn(kept, places, lineOf('b5'))), [...f('b5', 'a', 'a-py', 'b-py', 'c-py'), beforeLine('b5', null)]);
  back();
  const again = drawn(kept, places, lineOf('b5'));
  assert.deepEqual([ids(again), ids(again.at(-1)!.children!)], [[...f('b5', 'a-py', 'b-py', 'c-py'), beforeLine('b5', null)], f('b5', 'a', 'b')], 'and Undo puts it back in the fold');
});

test('a done lesson dragged out of the fold is put where it is dropped, and nothing is dropped into the fold', () => {
  const { kept, places } = turned('b6', { all: 4, did: ['a', 'b'] });
  const own = treeOf(kept, 'b6');
  const drop = (id: string, parent: string, index: number) => dropIn(places, () => own, [id], parent, index, done(kept));
  // After the first two Python lines that are seen: those in the fold are not counted.
  assert.equal(typeof drop(lineOf('b6', 'f-b6-b'), lineOf('b6'), 2), 'object');
  assert.deepEqual(ids(drawn(kept, places, lineOf('b6'))), [...f('b6', 'a-py', 'b-py', 'b', 'c-py', 'd-py'), beforeLine('b6', null)]);
  assert.match(String(drop(lineOf('b6', 'f-b6-c-py'), beforeLine('b6', null), 0)), /nothing is put in it/);
  assert.match(String(drop(beforeLine('b6', null), lineOf('b6'), 0)), /only a line that lists old lessons/);
  // One line and several are moved by one function, which is told the lessons done: without them a place is counted among the folded too.
  assert.match(readFileSync(new URL('./projects.tsx', import.meta.url), 'utf8'), /dropIn\(places, treeOf, lines, parent, index, doneIn\(kept\.read\(DONE\)\)\)/);
});

test('the fold is open with the lesson that is open in it, and no other lesson opens it', () => {
  const { kept, tree } = turned('b7', { did: ['a'], began: ['b'] });
  const fold = (id: string) => foldOf(tree, 'b7', tree.get(id), done(kept));
  assert.deepEqual(['l-b7-a', 'l-b7-a-py', 'l-b7-b', 'l-b7-c-py'].map(fold), [beforeLine('b7', null), null, null, null]);
  assert.equal(foldOf(tree, 'b7', null, done(kept)), null);
  // The tree is drawn with that line open, whatever the person has unfolded.
  const projects = readFileSync(new URL('./projects.tsx', import.meta.url), 'utf8');
  assert.match(projects, /const holds = foldOf\(bench\.tree, here, bench\.lesson, doneIn\(kept\.read\(DONE\)\)\);/);
  assert.match(projects, /const expanded = holds && !unfolded\.includes\(holds\) \? \[\.\.\.unfolded, holds\] : unfolded;/);
  assert.match(projects, /expanded=\{expanded\}/);
});

test('nothing that is kept differs before and after the index is drawn', () => {
  const { kept, places } = turned('b8', { did: ['a', 'b'], began: ['c'] });
  const was = [...kept.held];
  const order = treeOf(kept, 'b8').all;
  drawn(kept, places, lineOf('b8'));
  drawn(kept, places, lineOf('b8'), () => true);
  assert.deepEqual([...kept.held], was);
  assert.deepEqual(treeOf(kept, 'b8').all, order);
  assert.deepEqual(order.filter((one) => one.kind === 'folder').map((one) => one.id), ['f-b8-a-py', 'f-b8-a', 'f-b8-b-py', 'f-b8-b', 'f-b8-c-py', 'f-b8-c']);
});

test('Next, Back and the count go by the lessons that ship, and an old one that is opened still has a way on', () => {
  const { kept } = turned('b9', { did: ['a', 'b'], began: ['c'] });
  const bench = new Bench(keptIn(kept, 'b9'), 'b9', { ships: true });
  const at = () => bench.lesson!.id;
  assert.deepEqual(bench.series.map((one) => one.id), ['l-b9-a-py', 'l-b9-b-py', 'l-b9-c-py'], '1 of 3, not 1 of 6');
  bench.open('b9-a-py');
  assert.equal(bench.onTo(-1), null);
  bench.go(1);
  assert.equal(at(), 'l-b9-b-py');
  bench.go(1);
  assert.equal(at(), 'l-b9-c-py');
  assert.equal(bench.onTo(1), null, 'the old one begun after it is passed over too');
  bench.go(-1);
  assert.equal(at(), 'l-b9-b-py');
  bench.open('b9-a');
  assert.deepEqual([bench.onTo(-1)?.id, bench.onTo(1)?.id], ['l-b9-a-py', 'l-b9-b-py']);
  bench.go(1);
  assert.equal(at(), 'l-b9-b-py');
});

test('an old lesson and its Python one say their languages only while both have a line, and no other lesson says one', () => {
  const { kept, places } = turned('b10', { all: 4, did: ['a'], began: ['b'] });
  const tags = (open: boolean) => {
    const all = drawn(kept, places, lineOf('b10'), () => open);
    return [...all.slice(0, -1), ...all.at(-1)!.children!].map((one) => [one.id.split('f-b10-')[1], one.tag]);
  };
  assert.deepEqual(tags(false).slice(0, 5), [['a-py', 'new'], ['b-py', 'Python'], ['b', 'JavaScript'], ['c-py', 'new'], ['d-py', 'new']]);
  assert.deepEqual(tags(true), [['a-py', 'Python'], ['b-py', 'Python'], ['b', 'JavaScript'], ['c-py', 'new'], ['d-py', 'new'], ['a', 'JavaScript']]);
});

test('Tidy names offers nothing after the update alone, and still offers a name that is truly stray', () => {
  // The names are as the course ships them, so the parts of the workspace that are not this course are left out.
  const { kept, places, tree } = turned('b11', { all: 4, did: ['a', 'b'], began: ['c'] });
  const offered = () => tidyNames(places, treesOf(kept)).filter((one) => JSON.stringify(one.of).includes('"b11"')).map((one) => [one.was, one.now]);
  assert.deepEqual(offered(), []);
  tree.add('folder', 'my_notes', null);
  assert.deepEqual(offered(), [['my_notes', 'My notes']]);
});

test('the number a new lesson gets leaves out the ones that ship no longer', () => {
  const { tree } = turned('b12', { did: ['a', 'b'], began: ['c'] });
  assert.equal(lessonNamed(tree, null, 'What comes next'), '4 · What comes next');
});

/** How the index marks each cell of a lesson, as the Projects tree reads it. */
const stands = (kept: Kept, tree: Tree, part: string, lesson: Component) => {
  const files = tree.children(lesson.in).filter(isCode).map((one) => ({ id: one.id, kind: one.kind as Code, name: one.name, text: tree.words(one.id) }));
  const pieces = piecesOf(tree.words(lesson.id), files);
  const judged = new Map(judgedOf(pieces, (file) => (tree.get(file)?.lab ? tree.labOf(tree.get(file)!) : null), tree.labOf(lesson)).map((one) => [one.at, one.file]));
  const before = doneBefore(tree, part, lesson, [...judged.values()], done(kept));
  const right = rightIn(keptIn(kept, part).read(RIGHT));
  return { how: before?.how ?? null, cells: cellStands(cellsOf(sectionsOf(pieces, tree.isExample), judged, right, before, tree.toAnswerAgain),done(kept).has(lineOf(part, lesson.id)), null) };
};
/** A lesson of so many steps, whose files end in `end`. */
const stepped = (of: typeof js, part: string, end: string, names: readonly string[]): Said => {
  const id = `${part}-a${end === 'py' ? '-py' : ''}`;
  return of(`${part}-a`, '1 · A', { lesson: words(`one.${end}`, ...names.map((one) => `${one}.${end}`)), steps: names.map((one) => ({ id: `${id}--s-${one}`, file: `${one}.${end}`, start: 'more', tests: 'check()' })) });
};
const steps = (part: string, did: boolean, now: readonly string[]) => {
  const kept = store();
  starts(kept, ships(part, [stepped(js, part, 'js', ['two'])]));
  if (did) markDone(kept, line(part, `${part}-a`));
  starts(kept, ships(part, [stepped(py, part, 'py', now)]));
  const tree = treeOf(kept, part);
  return { kept, tree, lesson: tree.get(`l-${part}-a-py`)! };
};

test('the steps of a lesson whose done mark was carried are done in the index, which says how, and none is written as right', () => {
  const { kept, tree, lesson } = steps('b13', true, ['two']);
  assert.deepEqual(stands(kept, tree, 'b13', lesson), { how: 'Done in the JavaScript lesson', cells: ['before', 'before', 'before', 'before'] });
  assert.equal(keptIn(kept, 'b13').read(RIGHT), null);
  // Its lines say so, and are drawn as done.
  const row = lineOf('b13', lesson.id);
  const [drawnLine] = indexed([{ id: row, name: 'A', kind: 'lesson', children: [{ id: `${row}#0`, name: 'one', kind: 'section' }] }], { done: done(kept), now: null, reading: null, cells: () => ['before'], how: () => 'Done in the JavaScript lesson' });
  assert.equal(drawnLine!.state, 'done');
  // One done over in Python is simply done.
  keptIn(kept, 'b13').write(RIGHT, JSON.stringify(['b13-a-py']));
  assert.deepEqual(stands(kept, tree, 'b13', lesson).cells, ['done', 'done', 'before', 'before']);
});

test('a step whose code changed after it was right is no longer done, also where the lesson before this one was, and the index, the page and the agent say why', () => {
  const { kept, lesson } = steps('b17', true, ['two']);
  const part = keptIn(kept, 'b17');
  const two = 'b17-a-py--s-two';
  markRight(part, 'b17-a-py', two);
  // It ships with other code: the lesson stays done, and so does its first step.
  const newer = stepped(py, 'b17', 'py', ['two']);
  starts(kept, ships('b17', [{ ...newer, steps: (newer['steps'] as Said[]).map((one) => ({ ...one, start: 'more(4)' })) }]));
  const now = treeOf(kept, 'b17');
  assert.deepEqual(stands(kept, now, 'b17', now.get(lesson.id)!).cells, ['done', 'done', 'later', 'again']);
  assert.ok(done(kept).has(line('b17', 'b17-a-py')));
  // Its line has a shape and words of its own, unlike one that is done and one never begun.
  const row = lineOf('b17', lesson.id);
  const plan = ['done', 'before', 'again', 'now', 'later'] as const;
  const [drawn] = indexed([{ id: row, name: 'A', kind: 'lesson', children: plan.map((name, at) => ({ id: sectionLine(at, row), name, kind: 'program' })) }], { done: done(kept), now: null, reading: null, cells: () => plan, how: () => 'Done in the JavaScript lesson' });
  const [whole, carried, again, , later] = drawn!.children!;
  assert.deepEqual([again!.state, again!.mark, again!.note], ['again', '◐', ANSWER_AGAIN]);
  for (const other of [whole!, carried!, later!]) assert.ok(other.mark !== again!.mark && other.note !== again!.note && other.state !== again!.state);
  // The agent is told in the tree and at the cell, and no more once it is right again.
  const bench = new Bench(part, 'b17', { ships: true });
  bench.open(two);
  const screen = () => {
    const pieces = cellsIn(bench);
    return screenOf(bench, { open: [], chosen: '', where: '', page: { pieces, ran: pieces.map(() => null), focused: null, stepOf: () => null, marked: null, focus: () => {}, seek: () => {}, point: () => {} } });
  };
  assert.match(screen(), new RegExp(`- two\\.py \\(program, id ${two}\\), open\\. ${ANSWER_AGAIN}`));
  assert.ok(screen().includes(`The page says of this step: ${ANSWER_AGAIN}`));
  assert.equal(screen().split(ANSWER_AGAIN).length, 3, 'of that step alone');
  bench.said({ right: true, says: '' });
  assert.ok(!screen().includes(ANSWER_AGAIN));
  assert.deepEqual(stands(kept, treeOf(kept, 'b17'), 'b17', lesson).cells, ['done', 'done', 'done', 'done'], 'also as it is read anew');
});

test('the page and the Lesson panel say over such a step that it is to be answered again, also over one that is folded', () => {
  const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
  const page = read('./notebookview.tsx');
  const [says, folded] = [page.indexOf('{piece.file && <Again bench={bench} file={piece.file} />}'), page.indexOf('Finish the step above first')];
  assert.ok(says > 0 && says < folded, 'it is drawn before the cell is, folded or not');
  assert.ok(read('./panels.tsx').includes('{bench.code && <Again bench={bench} file={bench.code.id} />}'));
  assert.ok(read('./projects.tsx').includes('cellsOf(plan, judged, right, before, tree.toAnswerAgain)'));
});

test('no step is called done that nobody did: not in a lesson that is not done, and not one the old lesson never had', () => {
  const not = steps('b14', false, ['two']);
  assert.deepEqual(stands(not.kept, not.tree, 'b14', not.lesson), { how: null, cells: ['later', 'later', 'later', 'later'] });
  const more = steps('b15', true, ['two', 'three']);
  const { cells } = stands(more.kept, more.tree, 'b15', more.lesson);
  assert.deepEqual([cells[1], cells[3], cells[5]], ['before', 'before', 'later']);
});

test('the page still has each step of a carried lesson as one they can do', () => {
  const { kept } = steps('b16', true, ['two']);
  const bench = new Bench(keptIn(kept, 'b16'), 'b16', { ships: true });
  bench.open('b16-a-py');
  bench.isDone = () => true;
  assert.deepEqual([bench.judged.length, [...bench.waiting], bench.lessonRight], [2, [], false]);
});

test('the notice of an old lesson says that its check went, and leads to the lesson that took its place where one did', () => {
  const { first, took, last } = goneSaid({ title: '4 · What a reply costs', language: 'Python' });
  assert.equal(
    [first, `${took!.before}${took!.title}${took!.after}`, last].join(' '),
    'This lesson is no longer shipped, and its check went with it. Its Python lesson, “4 · What a reply costs”, took its place. You changed this one, so it is kept here as you left it.',
  );
  assert.equal(took!.title, '“4 · What a reply costs”', 'the quotes go with the title, so that no line ends in one');
  const alone = goneSaid(null);
  assert.deepEqual([alone.first, alone.took, alone.last], [first, null, last]);
  // The title is a button, and what it opens is that lesson.
  const panels = readFileSync(new URL('./panels.tsx', import.meta.url), 'utf8');
  assert.match(panels, /<button type="button" class="mf-step mf-took" onClick=\{\(\) => words && onLesson\(words\.id\)\}>\s+\{took\.title\}/);
  const { kept } = turned('b17', { did: ['a'] });
  const bench = new Bench(keptIn(kept, 'b17'), 'b17', { ships: true });
  bench.open('b17-a');
  assert.deepEqual([bench.gone, bench.tookPlace?.lesson.id, bench.tookPlace?.language], [true, 'f-b17-a-py', 'Python']);
});

test('an old lesson that no other took the place of has its own line, and its notice names none', () => {
  const kept = store();
  starts(kept, ships('b18', many(js, 'b18', ['a', 'b'])));
  treeOf(kept, 'b18').write('b18-a', 'mine');
  markDone(kept, line('b18', 'b18-a'));
  const places = starts(kept, ships('b18', many(js, 'b18', ['a', 'b']).slice(1)));
  assert.deepEqual(ids(drawn(kept, places, lineOf('b18'))).sort(), f('b18', 'a', 'b'));
  const bench = new Bench(keptIn(kept, 'b18'), 'b18', { ships: true });
  bench.open('b18-a');
  assert.deepEqual([bench.gone, bench.tookPlace], [true, null]);
});

test('in a course that is one part of a project, each folder of lessons has its own fold, and all the rest holds there too', () => {
  const kept = store();
  const groups = [{ id: 'b19x', name: '1 · One' }, { id: 'b19y', name: '2 · Two' }];
  const course = (of: typeof js) => ships('b19', [of('b19x-a', '1 · A', { group: groups[0] }), of('b19x-b', '2 · B', { group: groups[0] }), of('b19y-a', '1 · A', { group: groups[1] }), of('b19y-b', '2 · B', { group: groups[1] })], { was: ['b19x', 'b19y'] });
  starts(kept, course(js));
  for (const one of ['b19x-a', 'b19y-a', 'b19y-b']) treeOf(kept, 'b19').write(one, 'mine');
  markDone(kept, line('b19', 'b19x-a'), line('b19', 'b19y-a'));
  const places = starts(kept, course(py));
  const at = (folder: string) => ids(drawn(kept, places, lineOf('b19', folder)));
  const l = (...all: string[]) => all.map((one) => lineOf('b19', `f-${one}`));
  assert.deepEqual(at('g-b19x'), [...l('b19x-a-py', 'b19x-b-py'), beforeLine('b19', 'g-b19x')]);
  assert.deepEqual(at('g-b19y'), [...l('b19y-a-py', 'b19y-b-py', 'b19y-b'), beforeLine('b19', 'g-b19y')]);
  const tree = treeOf(kept, 'b19');
  assert.equal(foldOf(tree, 'b19', tree.get('l-b19y-a'), done(kept)), beforeLine('b19', 'g-b19y'));
  assert.equal(lessonNamed(tree, 'g-b19y', 'More'), '3 · More');
  assert.deepEqual(tidyNames(places, treesOf(kept)).filter((one) => JSON.stringify(one.of).includes('"b19"')), []);
  assert.equal(stands(kept, tree, 'b19', tree.get('l-b19x-a-py')!).how, 'Done in the JavaScript lesson');
  const bench = new Bench(keptIn(kept, 'b19'), 'b19', { ships: true });
  assert.deepEqual(bench.series.map((one) => one.id), ['l-b19x-a-py', 'l-b19x-b-py', 'l-b19y-a-py', 'l-b19y-b-py']);
});

test('wherever the agent is given the lessons, one kept from before is said to be, with the lesson that took its place', () => {
  const { kept, places } = turned('b20', { did: ['a'], began: ['b'] });
  const said = /1 · A \((?:folder, )?id[ =]f-b20-a\)[^\n]*, kept from before: its Python lesson, id f-b20-a-py, took its place/;
  const bench = new Bench(keptIn(kept, 'b20'), 'b20', { ships: true });
  assert.match(screenOf(bench, { open: [], chosen: '', where: '' }), said);
  assert.match(treeSaid(doingOn(kept, ships('b20', many(py, 'b20', ['a', 'b', 'c'])), true)), said);
  const listed = projectsSaid(places, treesOf(kept));
  assert.notEqual(places.part.id, 'b20', 'a part that is not open is listed by its folders');
  assert.match(listed, said);
  assert.doesNotMatch(listed, /id f-b20-a-py\), kept from before/);
});

/** Two lessons that take the place of two old ones, in a course beside a part of the person's own. They changed the first old one, and had
 *  it open last, in the part and in a tab; `first` is what else they did before the update. */
const openLast = (part: string, first: (on: { kept: Shelf; places: Places; own: Part }) => void = () => {}) => {
  const kept = store();
  const places = starts(kept, ships(part, many(js, part, ['a', 'b'])));
  const course = places.ownerOf(part);
  const own = places.addPart('Mine', course.id, false);
  treeOf(kept, part).write(`${part}-a`, "let a = 'mine';");
  places.goTo(part);
  keptIn(kept, part).write('moonforge.open', `l-${part}-a`);
  kept.write(TABBED, tabsSaid({ blanks: [], held: { notebook: { part, lesson: `l-${part}-a`, name: '1 · A', scroll: 90, cell: 2 } } }));
  first({ kept, places, own });
  const update = () => starts(kept, ships(part, many(py, part, ['a', 'b'])));
  /** What the app opens on: the part, what is open in it, and what the page's first tab holds. */
  const opensOn = (now: Places) => {
    const bench = new Bench(keptIn(kept, now.part.id), now.part.begins, { ships: now.part.id === part });
    return { part: now.part.id, lesson: bench.lesson?.id, tab: tabsKept((key) => kept.read(key)).tabs.held.notebook?.lesson };
  };
  return { kept, own, update, opensOn };
};
/** Puts the first old lesson in the person's own part, where it is what they had open. */
const intoMine = (part: string) => ({ kept, places, own }: { kept: Shelf; places: Places; own: Part }) => {
  assert.equal(typeof moveIn(treesOf(kept), places.partOf(part)!, [`f-${part}-a`], own, null), 'function');
  places.goTo(own.id);
  keptIn(kept, own.id).write('moonforge.open', `l-${part}-a`);
  kept.write(TABBED, tabsSaid({ blanks: [], held: { notebook: { part: own.id, lesson: `l-${part}-a`, name: '1 · A', scroll: 0, cell: null } } }));
};
/** What the agent is answered where it asks for a check, with `lesson` open in a part. */
const checked = (kept: Kept, places: Places, part: Part, lesson: string, isShipped: boolean) => {
  const bench = new Bench(keptIn(kept, part.id), part.begins, { ships: isShipped });
  bench.lessonAt = lessonAt(places, treesOf(kept));
  bench.open(lesson);
  const none = () => assert.fail('nothing is run for a lesson that has no check');
  const act = drivesOn({ bench, check: none, run: none, simulation: () => null, open: () => {} } as unknown as Parameters<typeof drivesOn>[0]).find((one) => one.name === 'check')!;
  return { bench, said: String(act.run({}, { project: 'first', open: true })) };
};

test('an old lesson that was done and open last gives way to the one that took its place, once, with the fold shut', () => {
  const { kept, update, opensOn } = openLast('c1', ({ kept }) => markDone(kept, line('c1', 'c1-a')));
  const places = update();
  assert.deepEqual(opensOn(places), { part: 'c1', lesson: 'l-c1-a-py', tab: 'l-c1-a-py' });
  const tree = treeOf(kept, 'c1');
  assert.equal(foldOf(tree, 'c1', tree.get('l-c1-a-py'), done(kept)), null, 'so the fold is not held open');
  assert.equal(tree.words('c1-a'), "let a = 'mine';", 'what they wrote is kept');
  // One they open again themselves is theirs to have open, also the next time.
  keptIn(kept, 'c1').write('moonforge.open', 'l-c1-a');
  kept.write(TABBED, tabsSaid({ blanks: [], held: { notebook: { part: 'c1', lesson: 'l-c1-a', name: '1 · A', scroll: 0, cell: null } } }));
  assert.deepEqual(opensOn(update()), { part: 'c1', lesson: 'l-c1-a', tab: 'l-c1-a' });
  assert.match(checked(kept, places, places.part, 'l-c1-a', true).said, /its check went with it\. Its Python lesson, “1 · A”, id f-c1-a-py, took its place\./);
});

test('an old lesson that was begun and not done stays open after the update', () => {
  const { kept, update, opensOn } = openLast('c2');
  const places = update();
  assert.deepEqual(opensOn(places), { part: 'c2', lesson: 'l-c2-a', tab: 'l-c2-a' });
  assert.match(checked(kept, places, places.part, 'l-c2-a', true).said, /its check went with it\. Its Python lesson, “1 · A”, id f-c2-a-py, took its place\./);
});

test('a file of the old lesson that was open last gives way with it, and another lesson that was open stays', () => {
  const file = openLast('c3', ({ kept }) => {
    markDone(kept, line('c3', 'c3-a'));
    keptIn(kept, 'c3').write('moonforge.open', 'c3-a');
  });
  assert.equal(file.opensOn(file.update()).lesson, 'l-c3-a-py');
  const other = openLast('c4', ({ kept }) => {
    markDone(kept, line('c4', 'c4-a'));
    treeOf(kept, 'c4').write('c4-b', 'mine');
    keptIn(kept, 'c4').write('moonforge.open', 'l-c4-b');
  });
  assert.equal(other.opensOn(other.update()).lesson, 'l-c4-b');
});

test('an old lesson that was moved to another part, done and open last gives way too, in the part they put it in', () => {
  const { kept, own, update, opensOn } = openLast('c5', (on) => {
    intoMine('c5')(on);
    markDone(on.kept, line(on.own.id, 'c5-a'));
  });
  assert.deepEqual(opensOn(update()), { part: own.id, lesson: 'l-c5-a-py', tab: 'l-c5-a-py' });
  assert.ok(treeIn(kept, own).get('l-c5-a'), 'and it is where they put it');
});

test('an old lesson moved to another part has the notice at its head, and the agent is told the same everywhere', () => {
  const { kept, own, update } = openLast('c6', intoMine('c6'));
  const places = update();
  assert.equal(places.part.id, own.id, 'begun and not done, it stays open where they put it');
  const { bench, said } = checked(kept, places, own, 'l-c6-a', false);
  assert.equal(bench.gone, true);
  assert.deepEqual([bench.tookPlace?.lesson.id, bench.tookPlace?.language, bench.tookPlace?.part], ['f-c6-a-py', 'Python', null], 'right before it, in the part they put it in');
  assert.equal(said, 'This lesson is no longer shipped, and its check went with it. Its Python lesson, “1 · A”, id f-c6-a-py, took its place.');
  const line = /id[ =]f-c6-a\)[^\n]*, kept from before: its Python lesson, id f-c6-a-py, took its place, and its check went with it/;
  assert.match(screenOf(bench, { open: [], chosen: '', where: '' }), line);
  places.goTo('c6');
  assert.match(projectsSaid(places, treesOf(kept)), line, 'a part that is not open is listed by its folders');
  places.goTo(own.id);
  assert.match(treeSaid(doingOn(kept, ships('c6', many(py, 'c6', ['a', 'b'])), true)), line);
  // The button goes to that part before it opens the lesson, and a person who asks for a check is told what the notice says.
  const main = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
  assert.match(main, /onLesson=\{\(id\) => \(toItsPart\(\), reveal\(id, true\)\)\}/);
  assert.match(main, /if \(!lab && bench\.gone\) return say\(uncheckedSaid\(bench\.tookPlace\)\);/);
});

test('a lesson of the person’s own is told that it has no lesson beside it, as it was', () => {
  const { kept, own, update } = openLast('c7', ({ kept, own }) => void treeIn(kept, own).add('program', 'program.py', null));
  const places = update();
  const mine = treeIn(kept, own).all.find((one) => one.kind === 'program')!;
  const { bench, said } = checked(kept, places, own, mine.id, false);
  assert.deepEqual([bench.gone, bench.tookPlace], [false, null]);
  assert.equal(said, 'There is nothing to check: the file that is open has no lesson beside it.');
});

test('Tidy names is not offered by itself for a shipped lesson that was moved, and is for a name of their own beside it', () => {
  const kept = store();
  const places = starts(kept, ships('c8', many(js, 'c8', ['a', 'b', 'c', 'd'])));
  const part = places.partOf('c8')!;
  const all = () => tidyNames(places, treesOf(kept)).filter((one) => JSON.stringify(one.of).includes('"c8"'));
  const by = (offered: boolean) => all().filter((one) => one.offered || !offered).map((one) => [one.was, one.now]);
  assert.equal(typeof moveIn(treesOf(kept), part, ['f-c8-a'], part, null, 4), 'function');
  assert.deepEqual(by(false), [['2 · B', '1 · B'], ['3 · C', '2 · C'], ['4 · D', '3 · D'], ['1 · A', '4 · A']], 'the command lists what it did');
  assert.deepEqual(by(true), []);
  assert.equal(offerOnce(kept, all().filter((one) => one.offered)), false);
  treeOf(kept, 'c8').add('folder', 'my_notes', null);
  assert.deepEqual(by(true), [['my_notes', 'My notes']]);
  // One that ships and that they named themselves is a name they gave.
  treeOf(kept, 'c8').rename('f-c8-c', 'theThird');
  assert.deepEqual(by(true).map(([was]) => was).sort(), ['my_notes', 'theThird']);
  assert.equal(offerOnce(kept, all().filter((one) => one.offered)), true);
  const commands = readFileSync(new URL('./placecommands.ts', import.meta.url), 'utf8');
  assert.match(commands, /const renames = tidyNames\(places, treeOf\)\.filter\(\(one\) => one\.offered\);\s+if \(offerOnce\(kept, renames\)\)/);
  assert.match(commands, /id: 'names\.tidy', name: 'Tidy names…', run: \(\) => void tidyNow\(\) /);
});

test('the number of a shipped lesson moved among lessons of their own does not have those offered', () => {
  const { kept, own, update } = openLast('c9', ({ kept, places, own }) => {
    const mine = treeIn(kept, own);
    for (const title of ['Proofs', 'Sums']) mine.addLesson({ title, text: 'Mine.', files: [{ kind: 'program', text: '' }] });
    intoMine('c9')({ kept, places, own });
  });
  const places = update();
  const all = tidyNames(places, treesOf(kept)).filter((one) => 'part' in one.of && one.of.part === own.id);
  assert.deepEqual(all.map((one) => [one.was, one.offered]), [['Proofs', false], ['Sums', false], ['1 · A', false]]);
});
