import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { lessonOf } from './lessons.ts';
import type { Part } from './places.ts';
import { keptIn, Places, treeIn } from './places.ts';
import { makesOn, placeOf, projectsSaid } from './making.ts';
import { KEPT_IF_ASKED } from './names.ts';
import { screenOf } from './seen.ts';

/** An install from before Assembly's first lessons were parts of their own: its first part, First steps, holds them, kept so where First
 *  steps gave way to its lessons (`series`), as one somebody added to is. */
const earlier = () => new Map([['moonforge.workspaces', JSON.stringify({ at: 'home', all: [{ id: 'home', name: 'Learning', projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }], last: 'learning' }], came: ['apart', 'rfspace', 'series'] })]]);
const store = (held: Map<string, string> = earlier()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
/** A workspace as the app holds it, with the open part's tree on a bench, and the agent's acts that make things. */
const made = () => {
  const kept = store();
  const places = new Places(kept);
  const bench = new Bench(keptIn(kept, places.part.id), places.part.begins);
  let drawn = 0;
  const treeOf = (part: Part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part));
  const acts = makesOn({ places, treeOf, made: () => void (drawn += 1) });
  const act = (name: string, given: Record<string, unknown>) => acts.find((one) => one.name === name)!.run(given, { project: 'first', open: true });
  return { kept, places, bench, treeOf, act, drawn: () => drawn };
};
const LEAN = '# Proving AND\n<!-- in part=PART -->\n\nTo prove p and q, prove each.\n\n```lean\nexample (p q : Prop) (h : p ∧ q) : q ∧ p := ⟨h.2, h.1⟩\n```\n';

test('a project is made empty at the end of the workspace, with its first part named, and the person stays where they were', () => {
  const { places, act, treeOf } = made();
  const was = [places.project.id, places.part.id];
  assert.equal(act('project', { name: 'Lean', part: '1 · Numbers' }), undefined);
  const lean = places.projects.at(-1)!;
  assert.deepEqual([lean.name, lean.parts.map((one) => one.name)], ['Lean', ['1 · Numbers']]);
  assert.deepEqual([places.project.id, places.part.id], was);
  assert.deepEqual(treeOf(lean.parts[0]!).all.map((one) => one.kind), ['conversation'], 'it begins with nothing but its conversation');
  act('project', { name: 'Haskell' });
  assert.equal(places.projects.at(-1)!.parts[0]!.name, 'Part 1');
});

test('a part is added at the end of the project named, which is not opened', () => {
  const { places, act } = made();
  act('project', { name: 'Lean', part: '1 · Numbers' });
  const lean = places.projects.at(-1)!;
  assert.equal(act('part', { project: lean.id, name: '2 · Proofs' }), undefined);
  assert.deepEqual(places.projects.at(-1)!.parts.map((one) => one.name), ['1 · Numbers', '2 · Proofs']);
  assert.equal(places.project.name, 'Assembly');
});

test('a folder is added empty at the top of a part, or in a folder of it, also of a part that is not open', () => {
  const { places, act, treeOf, bench, drawn } = made();
  act('project', { name: 'Lean' });
  const part = places.projects.at(-1)!.parts[0]!;
  assert.equal(act('folder', { part: part.id, name: 'Exercises' }), undefined);
  const folder = treeOf(part).all.find((one) => one.name === 'Exercises')!;
  assert.equal(act('folder', { part: part.id, name: 'Harder', in: folder.id }), undefined);
  assert.deepEqual(treeOf(part).children(folder.id).map((one) => one.name), ['Harder']);
  assert.equal(act('folder', { part: places.part.id, name: 'Mine' }), undefined);
  assert.equal(bench.tree.all.find((one) => one.name === 'Mine')?.kind, 'folder', 'the open part is changed as it is drawn');
  assert.equal(drawn(), 3);
});

test('what cannot be made is said in one sentence, and nothing is made', () => {
  const { places, act } = made();
  const before = JSON.stringify(places.workspaces);
  assert.equal(act('project', { name: 'assembly' }), 'There is one called Assembly already.', 'its name is put into the convention before it is looked for');
  assert.equal(act('project', { name: '  ' }), 'The project needs a name: name="…".');
  assert.equal(act('part', { project: 'nowhere', name: 'x' }), 'There is no project with the id nowhere in this workspace.');
  assert.equal(act('part', { project: places.project.id, name: 'First steps' }), 'There is one called First steps already.');
  assert.equal(act('folder', { part: 'nowhere', name: 'x' }), 'There is no part with the id nowhere in this workspace.');
  assert.equal(act('folder', { part: places.part.id, name: 'x', in: 'loop' }), 'There is no folder with the id loop in First steps.');
  assert.equal(act('folder', { part: places.part.id, name: '1 · Add up with a loop' }), 'There is one called 1 · Add up with a loop here already.');
  assert.equal(JSON.stringify(places.workspaces), before);
});

test('none of its acts renames, moves or removes anything', () => {
  for (const name of ['rename', 'move', 'remove', 'delete']) assert.equal(makesOn({ places: new Places(store()), treeOf: () => null!, made: () => {} }).some((one) => one.name === name), false, name);
});

test('the screen says every project and part of the workspace, and the folders of each, with their ids', () => {
  const { places, act, bench, treeOf } = made();
  act('project', { name: 'Lean', part: '1 · Numbers' });
  const lean = places.projects.at(-1)!;
  act('folder', { part: lean.parts[0]!.id, name: 'Exercises' });
  const said = screenOf(bench, { open: [], chosen: '', where: '', projects: projectsSaid(places, treeOf) });
  assert.match(said, /## The projects of the workspace AI Fundamentals/);
  assert.match(said, /- Assembly \(project id learning\)\n {2}- First steps \(part id first\), open: its tree is below/);
  assert.match(said, new RegExp(`- Lean \\(project id ${lean.id}\\)\\n {2}- 1 · Numbers \\(part id ${lean.parts[0]!.id}\\)\\n {4}- folder Exercises \\(id [a-z0-9]+\\)`));
});

test('a lesson that names its part goes there, a lesson with no file to run is a line of its own that opens it, and a part that is gone is refused', () => {
  const { places, act, treeOf, kept } = made();
  act('project', { name: 'Lean', part: '1 · Numbers' });
  act('part', { project: places.projects.at(-1)!.id, name: '2 · Proofs' });
  const second = places.projects.at(-1)!.parts[1]!;
  const lesson = lessonOf(LEAN.replace('PART', second.id), 'x');
  assert.deepEqual([lesson.title, lesson.at, lesson.files.length], ['Proving AND', { part: second.id, folder: null }, 0]);
  assert.doesNotMatch(lesson.text, /<!--/, 'the line that says where it goes is not read as words');
  const place = placeOf(places, treeOf, lesson.at!);
  assert.ok(typeof place !== 'string' && place.part.id === second.id);
  places.goTo(second.id);
  const bench = new Bench(keptIn(kept, second.id), second.begins);
  const one = bench.tree.addLesson(lesson, 'att_lean');
  assert.deepEqual([one.kind, one.in, one.name, one.from], ['lesson', null, 'Proving AND', 'att_lean']);
  bench.open(one.id);
  assert.deepEqual([bench.lesson?.id, bench.tree.titleOf(bench.lesson!), bench.code], [one.id, 'Proving AND', null]);
  assert.match(bench.codeOf(one.id), /```lean\nexample/);
  assert.equal(placeOf(places, treeOf, { part: 'gone', folder: null }), 'The part this lesson is for is not here any more.');
  assert.equal(placeOf(places, treeOf, { part: second.id, folder: 'gone' }), 'The folder this lesson is for is not in 2 · Proofs any more.');
});

test('the agent is told each act that makes, how a lesson names its place, that a language nothing runs stays as words, and that what is theirs changes by their press', async () => {
  const { told } = await import('./ask/helper.ts');
  const { HOW } = await import('./lessons.ts');
  const said = told({ id: 'moonforge', project: () => 'first', role: 'A guide.', screen: () => '', listen: () => () => {}, acts: makesOn({ places: new Places(store()), treeOf: () => null!, made: () => {} }), makes: HOW }, false);
  assert.match(said, /mw emit moonforge\.act act=project name="Lean" part="1 · Numbers"/);
  assert.match(said, /act=part project=ID name=/);
  assert.match(said, /act=folder part=ID name=/);
  assert.match(said, /<!-- in part=ID -->/);
  assert.match(said, /nothing here runs \(Lean, say\) is words to read[\s\S]*nothing runs it/);
  assert.match(said, /act=write puts new code[\s\S]*goes in when they press[\s\S]*act=remove\)[\s\S]*asked of them first/);
  assert.match(said, /Moving something is theirs alone/);
});

test('a name of the agent’s own making is still put into the convention, and it is told where one was changed and how to keep one as asked', () => {
  const { places, act, treeOf } = made();
  const said = act('project', { name: 'BeginnerLessons', part: '00 · Why assembly exists (revised)' }) as { done: string };
  const beginner = places.projects.at(-1)!;
  assert.deepEqual([beginner.name, beginner.parts.map((one) => one.name)], ['Beginner lessons', ['1 · Why assembly exists']]);
  assert.equal(said.done, `"BeginnerLessons" is called "Beginner lessons", and "00 · Why assembly exists (revised)" is called "1 · Why assembly exists", as names are written here: plain words in sentence case, numbered "1 · Title", with nothing of what state it is in. ${KEPT_IF_ASKED}`);
  assert.deepEqual(act('part', { project: beginner.id, name: '08 · Build a running score' }), { done: `"08 · Build a running score" is called "2 · Build a running score", as names are written here: plain words in sentence case, numbered "1 · Title", with nothing of what state it is in. ${KEPT_IF_ASKED}` }, 'a part is numbered by its place among the others');
  assert.equal(act('part', { project: beginner.id, name: 'Loops' }) && places.projects.at(-1)!.parts.at(-1)!.name, '3 · Loops', 'numbered where the others are');
  assert.equal(act('part', { project: beginner.id, name: '4 · Memory' }), undefined, 'a name as it should be is made and nothing more is said');
  act('folder', { part: beginner.parts[0]!.id, name: 'extra_exercises' });
  assert.ok(treeOf(beginner.parts[0]!).all.some((one) => one.name === 'Extra exercises'));
});

test('a name the person asked for in so many words is kept by the agent’s act', () => {
  const { places, act, treeOf } = made();
  assert.equal(act('workspace', { name: 'compilers_course', exact: 'true' }), undefined, 'nothing was changed, so nothing more is said');
  assert.equal(places.workspaces.at(-1)!.name, 'compilers_course');
  assert.equal(act('project', { name: ' BeginnerLessons ', part: '00 · Why assembly exists (revised)', exact: true }), undefined);
  const beginner = places.projects.at(-1)!;
  assert.deepEqual([beginner.name, beginner.parts.map((one) => one.name)], ['BeginnerLessons', ['00 · Why assembly exists (revised)']]);
  act('part', { project: beginner.id, name: 'loops', exact: 'yes' });
  assert.equal(places.projects.at(-1)!.parts.at(-1)!.name, 'loops', 'not numbered among the others either');
  act('folder', { part: beginner.parts[0]!.id, name: 'extra_exercises', exact: 'true' });
  assert.ok(treeOf(beginner.parts[0]!).all.some((one) => one.name === 'extra_exercises'));
  act('part', { project: beginner.id, name: 'loops_again', exact: 'false' });
  assert.equal(places.projects.at(-1)!.parts.at(-1)!.name, '3 · Loops again', 'exact=false is as if nothing were said: put into the convention, and numbered where the others are');
});

test('each act that names tells the agent of exact=true', () => {
  for (const one of makesOn({ places: new Places(store()), treeOf: () => null!, made: () => {} })) assert.match(one.says, /With exact=true its name is kept as given: say it where the person asked for that name in so many words\./, one.name);
});

test('a lesson the agent made is numbered by its place at the end of the lessons where it goes', async () => {
  const { lessonNamed } = await import('./tidy.ts');
  const { places, act, treeOf, bench } = made();
  act('project', { name: 'Lean' });
  const empty = treeOf(places.projects.at(-1)!.parts[0]!);
  assert.equal(lessonNamed(empty, null, '00 · Why assembly exists (revised)'), '1 · Why assembly exists');
  assert.equal(lessonNamed(empty, null, 'Why assembly exists'), 'Why assembly exists', 'where nothing is numbered, it is not either');
  assert.equal(lessonNamed(bench.tree, null, '00 · Why assembly exists (revised)'), '5 · Why assembly exists', 'after the four labs of the first steps');
  assert.equal(lessonNamed(bench.tree, null, 'Why assembly exists'), '5 · Why assembly exists');
});

test('a workspace is made at the end, with its name in the convention, and the person stays in the one they were in', () => {
  const { places, act } = made();
  const was = places.workspace.id;
  assert.deepEqual(act('workspace', { name: 'compilers_course' }), { done: `"compilers_course" is called "Compilers course", as names are written here: plain words in sentence case, numbered "1 · Title", with nothing of what state it is in. ${KEPT_IF_ASKED}` });
  assert.equal(places.workspaces.at(-1)!.name, 'Compilers course');
  assert.equal(places.workspace.id, was);
  assert.equal(act('workspace', { name: 'Compilers course' }), 'There is one called Compilers course already.');
});
