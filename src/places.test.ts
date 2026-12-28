import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { LABS } from './labs.ts';
import { GIVEN, keptIn, lessonsIn, Places, treeIn } from './places.ts';
import type { Pack } from './course/packs.ts';
import { RECIPES } from './engine/tried.ts';
import { packed, partsIn } from '../scripts/courses.mjs';
import { packsOf } from './course/packs.ts';
import { titleOf } from './names.ts';
import { SETS, teach } from './tree.ts';
import { DONE, doneIn } from './progress.ts';

/** An install from before Assembly's first lessons were parts of their own: its first part, First steps, holds them, kept so where First
 *  steps gave way to its lessons (`series`), as one somebody added to is. */
const earlier = () => new Map([['moonforge.workspaces', JSON.stringify({ at: 'home', all: [{ id: 'home', name: 'Learning', projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }], last: 'learning' }], came: ['apart', 'rfspace', 'series'] })]]);
const store = (held: Map<string, string> = earlier()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });

/** What somebody has beside the courses that come with the app, in every workspace. */
const ours = (places: Places) => places.workspaces.flatMap((one) => one.projects).filter((one) => one.id !== 'gpus');

test('there is a project and a part from the first: Assembly, whose first lessons are its first parts', () => {
  const places = new Places(store(new Map()));
  assert.deepEqual([places.project.name, places.part.name], ['Assembly', '1 · Add up with a loop']);
  assert.deepEqual([places.workspaces.map((one) => one.name), ours(places).map((one) => one.name)], [['AI Fundamentals'], ['Assembly']]);
  assert.deepEqual(places.project.parts.map((one) => [one.id, one.name]), [['loop', '1 · Add up with a loop'], ['list', '2 · A list in memory']]);
  const gpus = places.projects.find((one) => one.id === 'gpus')!;
  assert.deepEqual(gpus.parts.map((one) => one.name), ['1 · A picture from a few lines', '2 · The moon on the water', '3 · What a GPU is', '4 · Thinking in parallel'], 'the lessons that draw a picture are GPUs’ first parts, numbered with those after them');
  assert.ok(places.workspaces.flatMap((one) => one.projects).flatMap((one) => one.parts).every((one) => !/first steps/i.test(one.name)), 'and no part is called First steps');
  assert.deepEqual(treeIn(store(new Map()), gpus.parts[0]!).children(null).map((one) => [one.kind, one.name, one.lab]), [['lesson', 'Lesson', 'dots'], ['shader', 'dots.glsl', 'dots'], ['shader', 'two.glsl', 'dots--2'], ['conversation', 'Conversation', undefined]], 'each is the lesson, with no folder');
  const tree = treeIn(store(new Map()), places.part);
  assert.deepEqual(tree.children(null).map((one) => [one.kind, one.name]), [['lesson', 'Lesson'], ['assembly', 'loop.s'], ['assembly', 'countdown.s'], ['conversation', 'Conversation']], 'the part is the lesson, with no folder, and its steps');
  assert.equal(tree.labOf(tree.get('loop'))?.id, 'loop');
  const before = new Places(store());
  assert.deepEqual(before.project.parts.map((one) => one.id), ['first'], 'an install that kept First steps keeps it, and is not given its lessons again');
});

test('a project is gone back to where it was left, also the next time', () => {
  const kept = store();
  const places = new Places(kept);
  places.addPart('Sorting');
  places.addProject('Work');
  places.addPart('Shaders');
  places.go('learning');
  assert.equal(places.part.name, 'Sorting');
  const again = new Places(kept);
  assert.deepEqual(ours(again).map((one) => [one.name, ...one.parts.map((each) => each.name)]), [['Assembly', 'First steps', 'Sorting'], ['Work', 'Part 1', 'Shaders']]);
  assert.equal(again.part.name, 'Sorting');
  again.go(ours(again)[1]!.id, ours(again)[1]!.parts[0]!.id);
  assert.equal(again.part.name, 'Part 1');
});

test('names are changed, and one that is taken beside it is refused', () => {
  const places = new Places(store());
  places.addPart('Sorting');
  assert.equal(places.refuses(' sorting ', places.project.parts), 'There is one called sorting already.');
  assert.equal(places.refuses('Sorting', places.project.parts, places.part.id), null);
  places.renamePart('Lists');
  places.renameProject('School');
  assert.deepEqual([places.project.name, places.part.name], ['School', 'Lists']);
});

test('what is kept and cannot be read begins again, and a place that is not there is not gone to', () => {
  for (const text of ['', '{', '{"at":"x","all":[]}', '{"at":"x","all":[{"id":"../x","name":"a","projects":[],"last":""}]}']) assert.equal(new Places(store(new Map([['moonforge.places', text]]))).part.name, '1 · Add up with a loop');
  const places = new Places(store());
  places.go('nowhere');
  places.go('learning', 'nothing');
  assert.equal(places.part.name, 'First steps');
});

test('each part has its own code and its own lab, and what was there before parts is in the first', () => {
  const held = new Map([...earlier(), ['moonforge.code.loop', 'li t0, 7']]);
  const kept = store(held);
  const places = new Places(kept);
  const bench = new Bench(keptIn(kept, places.part.id));
  assert.equal(bench.codeOf('loop'), 'li t0, 7');
  places.addPart('Other');
  assert.deepEqual(treeIn(kept, places.part).children(null).map((one) => one.name), ['Conversation'], 'a new part has nothing in it yet');
  bench.enter(keptIn(kept, places.part.id));
  assert.equal(bench.codeOf('loop'), LABS[0]!.start);
  bench.write('loop', 'li t0, 9');
  bench.open('list');
  places.go('learning', 'first');
  bench.enter(keptIn(kept, places.part.id));
  assert.deepEqual([bench.codeOf('loop'), bench.code?.id, bench.steps], ['li t0, 7', 'loop', 1]);
  assert.equal(held.get('moonforge.code.loop'), 'li t0, 7');
});

test('what was kept before there were workspaces is read with nothing added to it', () => {
  const held = new Map([['moonforge.places', JSON.stringify({ at: 'mine', all: [{ id: 'learning', name: 'Learning', projects: [{ id: 'first', name: 'First steps' }, { id: 'a', name: 'Sorting' }], last: 'a' }, { id: 'mine', name: 'Mine', projects: [{ id: 'b', name: 'B' }], last: 'b' }], came: ['series'] })]]);
  const places = new Places(store(held));
  assert.deepEqual(ours(places).map((one) => one.parts.map((each) => each.name)), [['First steps', 'Sorting'], ['B']]);
  assert.equal(places.part.name, 'B');
});

test('a lab that came with the app and is a course of a package now is found by the id it had, in the part of that course', () => {
  const kept = store();
  const was = [{ id: 'f-layers', kind: 'folder', name: 'Layers and blending', in: null, lab: 'layers' }, { id: 'l-layers', kind: 'lesson', name: 'Lesson', in: 'f-layers', lab: 'layers' }, { id: 'layers', kind: 'recipe', name: 'layers.rf', in: 'f-layers', lab: 'layers' }, { id: 'talk', kind: 'conversation', name: 'Conversation', in: null }];
  kept.write('moonforge.p.tried.tree', JSON.stringify(was));
  const tree = treeIn(kept, { id: 'tried', name: 'First steps', begins: 'tried' });
  assert.equal(tree.labOf(tree.get('layers'))?.id, 'tried-layers');
  assert.equal(tree.came('l-layers'), RECIPES[0]!.lesson);
  assert.equal(tree.came('layers'), RECIPES[0]!.start);
  assert.equal(treeIn(kept, { id: 'other', name: '', begins: 'labs' }).labOf({ id: 'x', kind: 'recipe', name: '', in: null, lab: 'layers' }), null, 'and only there');
});

test('a part is deleted and put back with all that was in it, and the last one of a project stays', () => {
  const kept = store();
  const places = new Places(kept);
  places.addPart('rf');
  const { id } = places.part;
  treeIn(kept, places.part).add('assembly', 'mine', null);
  const back = places.removePart();
  assert.deepEqual([places.part.name, places.project.parts.length], ['First steps', 1]);
  assert.ok(typeof back !== 'string');
  back();
  assert.equal(places.part.id, id);
  assert.ok(treeIn(kept, places.part).all.some((one) => one.name === 'mine.s'));
  places.addProject('Work');
  assert.match(String(places.removePart()), /at least one part/);
});

test('deleting a part that is not open leaves the open one open, and the one beside takes the place of one that was', () => {
  const places = new Places(store());
  places.addPart('rf');
  const { id } = places.part;
  places.go('learning', 'first');
  const back = places.removePart(id);
  assert.equal(places.part.id, 'first');
  assert.ok(typeof back !== 'string');
  back();
  assert.deepEqual([places.part.id, places.project.parts.length], ['first', 2]);
  places.go('learning', id);
  places.removePart();
  assert.equal(places.part.id, 'first');
  places.renamePart('Steps', 'first');
  assert.deepEqual([places.part.id, places.project.parts[0]!.name], ['first', 'Steps']);
});

test('a part in a project that is not open is named, taken out and gone to where it is', () => {
  const places = new Places(store());
  const [first] = places.projects;
  places.addProject('School');
  const school = places.project;
  places.addPart('Maths');
  const maths = places.part.id;
  places.go(first!.id);
  places.renamePart('Sums', maths);
  assert.deepEqual(places.ownerOf(maths).parts.map((one) => one.name), ['Part 1', 'Sums']);
  assert.equal(places.project.id, first!.id, 'and it is not gone to for that');
  const back = places.removePart(maths);
  assert.equal(places.ownerOf(maths).parts.length, 1);
  if (typeof back === 'string') throw new Error(back);
  back();
  assert.equal(places.project.id, first!.id);
  places.goTo(maths);
  assert.deepEqual([places.project.id, places.part.name], [school.id, 'Sums']);
  places.renameProject('Home', first!.id);
  assert.deepEqual(ours(places).map((one) => one.name), ['Home', 'School']);
});

test('the one that held both is two, once, with all that was made in them', () => {
  const both = (more: object = {}) => ({ id: 'learning', name: 'Learning', projects: [{ id: 'first', name: 'First steps' }, { id: 'rocketfactory', name: 'rocketfactory', begins: 'rocketfactory' }], last: 'rocketfactory', ...more });
  const from = (all: object[], came = ['rocketfactory', 'series'], at = 'learning') => {
    const kept = store(new Map([['moonforge.places', JSON.stringify({ at, all, came })]]));
    treeIn(kept, { id: 'rocketfactory', name: '', begins: 'rocketfactory' }).add('simulation', 'particles', null);
    return kept;
  };
  const are = (places: Places) => ours(places).map((one) => [one.name, ...one.parts.map((each) => each.name)]);
  const kept = from([both()]);
  const places = new Places(kept);
  assert.deepEqual(are(places), [['Assembly', 'First steps'], ['rocketfactory', 'First steps']]);
  assert.deepEqual([places.project.name, places.part.id], ['rocketfactory', 'rocketfactory'], 'what was open is open');
  assert.ok(treeIn(kept, places.part).all.some((one) => one.name === 'particles'));
  places.go('learning');
  assert.equal(places.part.id, 'first');
  // What is done with them after that is left alone.
  places.renameProject('Learning', 'learning');
  assert.deepEqual(are(new Places(kept)), [['Learning', 'First steps'], ['rocketfactory', 'First steps']]);
  assert.deepEqual(are(new Places(from([both({ name: 'School', last: 'first' })]))), [['School', 'First steps'], ['rocketfactory', 'First steps']]);
  assert.deepEqual(are(new Places(from([both({ projects: [{ id: 'first', name: 'First steps' }], last: 'first' })]))), [['Assembly', 'First steps']], 'one that was deleted does not come back');
  assert.deepEqual(are(new Places(from([both(), { id: 'mine', name: 'Rocketfactory', projects: [{ id: 'b', name: 'B' }], last: 'b' }]))), [['Assembly', 'First steps', 'rocketfactory'], ['Rocketfactory', 'B']], 'nor is there a second of the name');
});

test('a project is deleted with its parts and put back with all that was in them, and the last one stays', () => {
  const kept = store();
  const places = new Places(kept);
  places.addProject('School');
  const school = places.project.id;
  treeIn(kept, places.part).add('assembly', 'mine', null);
  const back = places.removeProject(school);
  assert.deepEqual(ours(places).map((one) => one.name), ['Assembly']);
  assert.equal(places.project.name, 'GPUs', 'the one beside it is open');
  assert.ok(typeof back !== 'string');
  places.addProject('Work');
  back();
  assert.deepEqual(ours(places).map((one) => one.name), ['Assembly', 'School', 'Work'], 'what was made since stays');
  assert.ok(treeIn(kept, places.part).all.some((one) => one.name === 'mine.s'));
  back();
  assert.equal(ours(places).length, 3, 'and it comes back once');
  // One that is not open goes without going anywhere.
  places.go('learning');
  places.removeProject(school);
  assert.equal(places.project.name, 'Assembly');
  assert.deepEqual(ours(new Places(kept)).map((one) => one.name), ['Assembly', 'Work'], 'one that was deleted does not come back by itself');
  for (const { id } of places.projects.slice(1)) places.removeProject(id);
  assert.match(String(places.removeProject()), /at least one project/);
});

test('a course comes once to whoever was here before, and not again to whoever deleted it', () => {
  const held = new Map([['moonforge.places', JSON.stringify({ at: 'learning', all: [{ id: 'learning', name: 'Assembly', projects: [{ id: 'first', name: 'First steps' }], last: 'first' }], came: ['rocketfactory', 'apart', 'series'] })]]);
  const places = new Places(store(held));
  assert.deepEqual(places.projects.map((one) => [one.name, ...one.parts.map((each) => each.name)]), [['Assembly', 'First steps'], ['GPUs', '1 · What a GPU is', '2 · Thinking in parallel']]);
  assert.equal(places.project.name, 'Assembly', 'and it is not gone to by itself');
  places.removeProject('gpus');
  assert.deepEqual(new Places(store(held)).projects.map((one) => one.name), ['Assembly']);
  // A part that comes later is for whoever kept the others.
  const some = (came: string[], all: object[]) => new Places(store(new Map([['moonforge.places', JSON.stringify({ at: 'learning', all: [{ id: 'learning', name: 'Assembly', projects: [{ id: 'first', name: 'First steps' }], last: 'first' }, ...all], came: ['rocketfactory', 'apart', 'series', ...came] })]])));
  assert.deepEqual(some(['gpu1'], [{ id: 'gpus', name: 'Mine', projects: [{ id: 'gpu1', name: 'One', begins: 'gpu1' }], last: 'gpu1' }]).projects.map((one) => [one.name, one.parts.length]), [['Assembly', 1], ['Mine', 2]]);
  assert.equal(some(['gpu1'], []).projects.length, 1);
});

test('what was kept while a project was called a workspace is the projects of Learning, with nothing lost and nothing else opened', () => {
  const was = JSON.stringify({ at: 'gpus', all: [{ id: 'learning', name: 'Assembly', projects: [{ id: 'first', name: 'First steps' }], last: 'first' }, { id: 'gpus', name: 'GPUs', projects: [{ id: 'gpu1', name: '1', begins: 'gpu1' }, { id: 'gpu2', name: '2', begins: 'gpu2' }], last: 'gpu2' }, { id: 'mine', name: 'Mine', projects: [{ id: 'b', name: 'B' }], last: 'b' }], came: ['rocketfactory', 'apart', 'series', 'gpu1', 'gpu2'] });
  const held = new Map([['moonforge.places', was]]);
  const kept = store(held);
  treeIn(kept, { id: 'b', name: 'B' }).add('assembly', 'mine', null);
  const places = new Places(kept);
  assert.deepEqual(places.workspaces.map((one) => one.name), ['AI Fundamentals']);
  assert.deepEqual(places.projects.map((one) => [one.name, ...one.parts.map((each) => each.name)]), [['Assembly', 'First steps'], ['GPUs', '1', '2'], ['Mine', 'B']]);
  assert.deepEqual([places.project.name, places.part.id], ['GPUs', 'gpu2'], 'what was open is open');
  places.goTo('b');
  assert.ok(treeIn(kept, places.part).all.some((one) => one.name === 'mine.s'));
  assert.equal(held.get('moonforge.places'), was, 'the record it was read from stands');
  places.renameProject('Sketches');
  assert.equal(new Places(kept).project.name, 'Sketches', 'and it is read once: what is done since is kept');
});

test('a part of any project is opened, and the workspace stays the one it is', () => {
  const places = new Places(store());
  const { id } = places.workspace;
  for (const project of places.projects) for (const part of project.parts) {
    places.goTo(part.id);
    assert.deepEqual([places.workspace.id, places.project.id, places.part.id], [id, project.id, part.id]);
  }
});

test('a workspace has projects of its own, is gone back to where it was left, and is deleted and put back', () => {
  const kept = store();
  const places = new Places(kept);
  assert.match(String(places.removeWorkspace()), /always one workspace/);
  places.go('gpus');
  places.addWorkspace('Work');
  assert.deepEqual([places.workspace.name, places.projects.map((one) => one.name)], ['Work', ['First project']]);
  assert.match(String(places.removeProject()), /at least one project/);
  const work = places.workspace.id;
  places.renameWorkspace('Trials');
  places.goWorkspace('home');
  assert.deepEqual([places.workspace.name, places.project.name], ['AI Fundamentals', 'GPUs']);
  const back = places.removeWorkspace(work);
  assert.deepEqual([places.workspaces.length, places.workspace.name], [1, 'AI Fundamentals']);
  assert.ok(typeof back !== 'string');
  back();
  assert.deepEqual(new Places(kept).workspaces.map((one) => one.name), ['AI Fundamentals', 'Trials']);
});

/** Every order these can be in. */
const orders = (all: readonly string[]): string[][] => (all.length ? all.flatMap((one) => orders(all.filter((each) => each !== one)).map((rest) => [one, ...rest])) : [[]]);
/** Four parts, projects or workspaces called a, b, c and d, each made and deleted by its name, and the names there are now. */
const KINDS: Record<string, () => { places: Places; names: () => string[]; add: (name: string) => void; remove: (name: string) => (() => void) | string }> = {
  parts: () => {
    const places = new Places(store());
    places.addProject('Mine', { part: 'a' });
    const add = (name: string) => void places.addPart(name, places.project.id, false);
    return { places, add, names: () => places.project.parts.map((one) => one.name), remove: (name) => places.removePart(places.project.parts.find((one) => one.name === name)!.id) };
  },
  projects: () => {
    const places = new Places(store());
    places.addWorkspace('Mine');
    places.renameProject('a');
    const add = (name: string) => void places.addProject(name, { go: false });
    return { places, add, names: () => places.projects.map((one) => one.name), remove: (name) => places.removeProject(places.projects.find((one) => one.name === name)!.id) };
  },
  workspaces: () => {
    const places = new Places(store());
    places.renameWorkspace('a');
    const add = (name: string) => void places.addWorkspace(name, false);
    return { places, add, names: () => places.workspaces.map((one) => one.name), remove: (name) => places.removeWorkspace(places.workspaces.find((one) => one.name === name)!.id) };
  },
};
const did = (back: (() => void) | string): (() => void) => (typeof back === 'string' ? assert.fail(back) : back);

for (const [kind, begin] of Object.entries(KINDS)) {
  test(`three ${kind} deleted in any order and put back in any order stand in their old order`, () => {
    for (const three of [['a', 'b', 'c'], ['b', 'c', 'd'], ['a', 'c', 'd']]) for (const out of orders(three)) for (const back of orders(three)) {
      const { names, add, remove } = begin();
      ['b', 'c', 'd'].forEach(add);
      const backs = new Map(out.map((name) => [name, did(remove(name))]));
      for (const name of back) backs.get(name)!();
      assert.deepEqual(names(), ['a', 'b', 'c', 'd'], `deleted ${out.join(' ')}, back ${back.join(' ')}`);
    }
  });

  test(`of ${kind} deleted, those put back stand right among the rest, and one made between stays where it is`, () => {
    for (const back of orders(['b', 'c'])) {
      const { names, add, remove } = begin();
      ['b', 'c', 'd'].forEach(add);
      const b = did(remove('b'));
      add('new');
      const backs = { b, c: did(remove('c')) } as Record<string, () => void>;
      backs[back[0]!]!();
      assert.deepEqual(names(), back[0] === 'b' ? ['a', 'b', 'd', 'new'] : ['a', 'c', 'd', 'new']);
      backs[back[1]!]!();
      assert.deepEqual(names(), ['a', 'b', 'c', 'd', 'new']);
      backs[back[0]!]!();
      assert.equal(names().length, 5, 'and each comes back once');
    }
  });
}

test('a part made between two others while one is deleted has its place when that comes back', () => {
  const { places, names, add, remove } = KINDS.parts!();
  ['b', 'c', 'd'].forEach(add);
  const backs = ['b', 'c'].map((name) => did(remove(name)));
  places.addPart('new', places.project.id, false, 1);
  backs.forEach((one) => one());
  assert.deepEqual(names(), ['a', 'b', 'c', 'new', 'd']);
});

test('the open part, project or workspace that was deleted is the open one again once it is back, whichever comes first', () => {
  for (const [kind, begin] of Object.entries(KINDS)) for (const back of orders(['b', 'c'])) {
    const { places, add, remove } = begin();
    ['b', 'c', 'd'].forEach(add);
    const open = () => (kind === 'parts' ? places.part : kind === 'projects' ? places.project : places.workspace).name;
    if (kind === 'parts') places.goTo(places.project.parts[2]!.id);
    else if (kind === 'projects') places.go(places.projects[2]!.id);
    else places.goWorkspace(places.workspaces[2]!.id);
    assert.equal(open(), 'c');
    const backs = { b: did(remove('b')), c: did(remove('c')) } as Record<string, () => void>;
    assert.equal(open(), 'a');
    for (const name of back) backs[name]!();
    assert.equal(open(), 'c', `${kind}, back ${back.join(' ')}`);
  }
});

test('what is kept of what was deleted is plain data, by which it is put back after it was written down and read again', () => {
  const kept = store();
  const places = new Places(kept);
  places.addProject('Mine', { part: 'a' });
  for (const name of ['b', 'c', 'd']) places.addPart(name, places.project.id, false);
  const named = (name: string) => places.project.parts.find((one) => one.name === name)!.id;
  for (const name of ['b', 'c']) did(places.removePart(named(name)));
  const written = JSON.stringify(places.gone);
  const again = new Places(kept);
  for (const one of JSON.parse(written) as Places['gone']) again.putBack(one);
  assert.deepEqual(again.project.parts.map((one) => one.name), ['a', 'b', 'c', 'd']);
  // And here, where it was put back by what was written, it is out no more.
  for (const one of JSON.parse(written) as Places['gone']) places.putBack(one);
  assert.deepEqual([places.project.parts.map((one) => one.name), places.gone], [['a', 'b', 'c', 'd'], []]);
});

/** Courses as they come: one of the app, in Learning, and one of a package beside it, a workspace of its own. */
const PACKS: Pack[] = [
  { id: 'dsa', name: 'Data Structures', parts: [{ id: 'dsa1', name: '1 · Cost', lessons: [] }] },
  { id: 'nvidia', name: 'Road', in: { id: 'road', name: 'Road' }, parts: [{ id: 'nv1', name: '1 · C++', lessons: [] }, { id: 'nv2', name: '2 · Kernels', lessons: [] }] },
];
const shape = (places: Places) => places.workspaces.map((one) => [one.name, ...one.projects.map((each) => [each.name, ...each.parts.map((part) => part.id)])]);

test('a first start opens on Learning, with every course of the app in it, and a package’s course in a workspace of its own', () => {
  const assembly = ['Assembly', 'loop', 'list'];
  assert.deepEqual(shape(new Places(store(new Map()), PACKS.slice(0, 1))), [['AI Fundamentals', assembly, ['GPUs', 'dots', 'moon', 'gpu1', 'gpu2'], ['Data Structures', 'dsa1']]]);
  const places = new Places(store(new Map()), PACKS);
  assert.deepEqual(shape(places), [['AI Fundamentals', assembly, ['GPUs', 'dots', 'moon', 'gpu1', 'gpu2'], ['Data Structures', 'dsa1']], ['Road', ['Road', 'nv1', 'nv2']]]);
  assert.deepEqual([places.workspace.name, places.project.name, places.part.name], ['AI Fundamentals', 'Assembly', '1 · Add up with a loop']);
});

test('whoever had rocketfactory in Learning, as the app came with it, has it in a workspace of its own, once, with all that was made in it', () => {
  const was = { at: 'home', all: [{ id: 'home', name: 'Learning', projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }, { id: 'rocketfactory', name: 'rocketfactory', parts: [{ id: 'rocketfactory', name: 'First steps', begins: 'rocketfactory' }], last: 'rocketfactory' }], last: 'rocketfactory' }], came: ['rocketfactory', 'apart', 'series', 'gpu1', 'gpu2', 'dsa1'] };
  const kept = store(new Map([['moonforge.workspaces', JSON.stringify(was)]]));
  treeIn(kept, { id: 'rocketfactory', name: '', begins: 'rocketfactory' }).add('simulation', 'particles', null);
  const places = new Places(kept, PACKS);
  assert.deepEqual(shape(places), [['AI Fundamentals', ['Assembly', 'first']], ['rocketfactory', ['rocketfactory', 'rocketfactory']], ['Road', ['Road', 'nv1', 'nv2']]]);
  assert.deepEqual([places.workspace.name, places.part.id], ['rocketfactory', 'rocketfactory'], 'what was open is open');
  assert.ok(treeIn(kept, places.part).all.some((one) => one.name === 'particles'));
  places.goWorkspace('home');
  assert.equal(places.project.name, 'Assembly');
  // What is done with them after that is left alone, and a workspace of a course that was deleted does not come back.
  places.removeWorkspace('road');
  places.renameWorkspace('Engines', 'rocketfactory');
  assert.deepEqual(new Places(kept, PACKS).workspaces.map((one) => one.name), ['AI Fundamentals', 'Engines']);
  const deleted = { ...was, all: [{ ...was.all[0]!, projects: [was.all[0]!.projects[0]!], last: 'learning' }] };
  assert.deepEqual(shape(new Places(store(new Map([['moonforge.workspaces', JSON.stringify(deleted)]])))).map((one) => one[0]), ['AI Fundamentals'], 'nor one that was deleted');
});

test('a part that comes later of a course in a workspace of its own goes to it, wherever the person moved it', () => {
  const kept = store();
  new Places(kept, [{ ...PACKS[1]!, parts: [PACKS[1]!.parts[0]!] }]).renameWorkspace('Mine', 'road');
  const places = new Places(kept, PACKS);
  assert.deepEqual(shape(places).at(-1), ['Mine', ['Road', 'nv1', 'nv2']]);
});

test('a course of a package that was given to Learning goes to its own workspace, once, with all that was made in it', () => {
  const packs: Pack[] = [
    { id: 'cuda', name: 'CUDA', parts: [{ id: 'cu1', name: '1 · Kernels', lessons: [] }] },
    { id: 'nvidia', name: 'Road', in: { id: 'nvidia', name: 'Road' }, parts: [{ id: 'nv1', name: '1 · C++', lessons: [] }, { id: 'nv2', name: '2 · Kernels', lessons: [] }] },
  ];
  const road = { id: 'nvidia', name: 'Road', parts: [{ id: 'nv1', name: '1 · C++', begins: 'nv1' }, { id: 'nv2', name: '2 · Kernels', begins: 'nv2' }], last: 'nv2' };
  const was = (more: object[] = []) => ({ at: 'home', all: [{ id: 'home', name: 'Learning', projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }, { id: 'cuda', name: 'CUDA', parts: [{ id: 'cu1', name: '1 · Kernels', begins: 'cu1' }], last: 'cu1' }, road], last: 'nvidia' }, ...more], came: ['apart', 'rfspace', 'series', 'gpu1', 'gpu2', 'cu1', 'nv1', 'nv2'] });
  const kept = store(new Map([['moonforge.workspaces', JSON.stringify(was())]]));
  treeIn(kept, { id: 'nv2', name: '', begins: 'nv2' }).add('simulation', 'mine', null);
  const places = new Places(kept, packs);
  assert.deepEqual(shape(places), [['AI Fundamentals', ['Assembly', 'first'], ['CUDA', 'cu1']], ['Road', ['Road', 'nv1', 'nv2']]]);
  assert.deepEqual([places.workspace.name, places.part.id], ['Road', 'nv2'], 'what was open is open');
  assert.ok(treeIn(kept, places.part).all.some((one) => one.name === 'mine'));
  places.goWorkspace('home');
  places.renameWorkspace('Mine', 'nvidia');
  assert.deepEqual(shape(new Places(kept, packs)).map((one) => one[0]), ['AI Fundamentals', 'Mine'], 'and once: what is done with it after stays');
  const own = new Places(store(new Map([['moonforge.workspaces', JSON.stringify(was([{ id: 'x', name: 'road', projects: [{ id: 'b', name: 'B', parts: [{ id: 'b', name: 'B' }], last: 'b' }], last: 'b' }]))]])), packs);
  assert.deepEqual(shape(own).map((one) => one.slice(0, 4)), [['AI Fundamentals', ['Assembly', 'first'], ['CUDA', 'cu1'], ['Road', 'nv1', 'nv2']], ['road', ['B', 'b']]], 'nor where somebody has a workspace of its name');
});

/** Two packages beside the app, each a workspace of its own: Belts, of one course, and Works, of two. A lesson in each part. */
const packages = (works: { id: string; name: string } = { id: 'works', name: 'Works' }): { belts: Pack[]; works: Pack[] } => {
  const part = (id: string, name: string) => ({ id, name, lessons: [{ kind: 'program' as const, id: `${id}-a`, title: '1 · A', lesson: 'Words.', start: 'x = 1', file: 'a.py' }] });
  return {
    belts: [
      { id: 'belts', name: 'Belts', in: { id: 'belts', name: 'Belts' }, parts: [part('belt1', '1 · Moving'), part('belt2', '2 · Sorting')] },
      { id: 'power', name: 'Power', in: { id: 'belts', name: 'Belts' }, parts: [part('power1', '1 · Watts')] },
    ],
    works: [
      { id: 'worders', name: '1 · Orders', in: works, parts: [part('word1', '1 · Read'), part('word2', '2 · Hold')] },
      { id: 'winspect', name: '2 · Inspection', in: works, parts: [part('wins1', '1 · Judge')] },
    ],
  };
};
/** A start of the app with these packages beside it and no other: what is not there has no lessons either. */
const started = (kept: Kept, packs: readonly Pack[]) => {
  const { belts, works } = packages();
  for (const { id } of [...belts, ...works].flatMap((one) => one.parts)) delete SETS[id];
  teach(packs, true);
  return new Places(kept, packs, { known: true });
};
const BELTS = ['Belts', ['Belts', 'belt1', 'belt2'], ['Power', 'power1']];
const WORKS = ['Works', ['1 · Orders', 'word1', 'word2'], ['2 · Inspection', 'wins1']];

test('two packages are two workspaces, each with its own lessons, and the one somebody had is as it was', () => {
  const { belts, works } = packages();
  assert.deepEqual(shape(started(store(new Map()), [...belts, ...works])).slice(1), [BELTS, WORKS]);
  const kept = store(new Map());
  const had = started(kept, belts);
  had.renamePart('My sorting', 'belt2');
  had.goTo('belt2');
  const before = structuredClone(had.workspaces);
  const places = started(kept, [...belts, ...works]);
  assert.deepEqual(places.workspaces.slice(0, 2), before);
  assert.deepEqual([places.workspace.name, places.part.name], ['Belts', 'My sorting'], 'whoever was in it is in it still');
  assert.deepEqual(shape(places).slice(1), [BELTS, WORKS]);
});

test('a package that landed in the workspace of another, for both gave one id, goes to its own once it says another, with all that was made in it', () => {
  const { belts, works } = packages();
  const mixed = packages({ id: 'belts', name: 'Works' }).works;
  const kept = store(new Map());
  const had = started(kept, [...belts, ...mixed]);
  assert.deepEqual(shape(had).slice(1), [[...BELTS, ...WORKS.slice(1)]], 'as it was: no workspace called Works');
  had.renamePart('My sorting', 'belt2');
  had.goTo('wins1');
  treeIn(kept, had.part).add('program', 'mine.py', null);
  const places = started(kept, [...belts, ...works]);
  assert.deepEqual(shape(places).slice(1), [BELTS, WORKS]);
  assert.equal(places.partOf('belt2')!.name, 'My sorting', 'nothing of the other changed');
  assert.deepEqual([places.workspace.name, places.part.id], ['Works', 'wins1'], 'what was open is open');
  assert.ok(treeIn(kept, places.part).all.some((one) => one.name === 'mine.py'));
  // Once: what the person moves after that stays where they put it, and so does what they delete.
  assert.equal(typeof places.moveProject('worders', 'belts'), 'function');
  const moved = [[...BELTS, WORKS[1]], ['Works', WORKS[2]]];
  assert.deepEqual(shape(started(kept, [...belts, ...works])).slice(1), moved);
  const again = started(kept, [...belts, ...works]);
  again.removeWorkspace('works');
  assert.deepEqual(shape(started(kept, [...belts, ...works])).slice(1), [moved[0]]);
});

test('a package taken away and put back has its workspace again, with its lessons, where nothing in it was changed', () => {
  const { belts, works } = packages();
  const kept = store(new Map());
  const places = started(kept, [...belts, ...works]);
  // Gone to by its name, no lesson of it opened: what they have is written down then.
  places.goWorkspace('works');
  places.goWorkspace('home');
  assert.deepEqual(shape(started(kept, belts)).slice(1), [BELTS]);
  assert.deepEqual(shape(started(kept, belts)).slice(1), [BELTS]);
  const back = started(kept, [...belts, ...works]);
  assert.deepEqual(shape(back).slice(1), [BELTS, WORKS]);
  assert.ok(treeIn(kept, back.partOf('word1')!).all.some((one) => one.lab === 'word1-a'), 'and its lessons are in it');
  assert.deepEqual(shape(started(kept, [...belts, ...works])).slice(1), [BELTS, WORKS], 'and the next start the same');
  // As often as it is done.
  started(kept, belts);
  assert.deepEqual(shape(started(kept, [...belts, ...works])).slice(1), [BELTS, WORKS]);
});

test('of a package taken away what somebody opened stays, and the rest comes back to its place beside it', () => {
  const { works } = packages();
  const kept = store(new Map());
  const places = started(kept, works);
  places.goTo('word2');
  keptIn(kept, 'word2').write('moonforge.open', 'word2-a');
  assert.deepEqual(shape(started(kept, [])).slice(1), [['Works', ['1 · Orders', 'word2']]]);
  const back = started(kept, works);
  assert.deepEqual(shape(back).slice(1), [WORKS]);
  assert.deepEqual(back.ownerOf('word1').parts.map((one) => one.name), ['1 · Read', '2 · Hold']);
  assert.equal(back.part.id, 'word2');
});

test('what somebody deleted of a package does not come back as the package does', () => {
  const { belts, works } = packages();
  const all = [...belts, ...works];
  const kept = store(new Map());
  const places = started(kept, all);
  places.removePart('word1');
  places.removeProject('power');
  started(kept, []);
  assert.deepEqual(shape(started(kept, all)).slice(1), [['Belts', BELTS[1]], ['Works', ['1 · Orders', 'word2'], WORKS[2]]]);
  const again = started(kept, all);
  again.removeWorkspace('works');
  started(kept, []);
  assert.deepEqual(shape(started(kept, all)).slice(1), [['Belts', BELTS[1]]]);
});

/** The history of mathematics as it ships, its parts as the courses are packed, with no lessons. */
const HISTORY: Pack[] = (() => {
  const parts = partsIn([new URL('../courses/9-history', import.meta.url).pathname]) as { workspace: { id: string; name: string }; part: { id: string; name: string }; in?: { id: string; name: string } }[];
  const [{ workspace, in: space }] = parts as [(typeof parts)[number]];
  return [{ ...workspace, ...(space ? { in: space } : {}), parts: parts.map(({ part }) => ({ id: part.id, name: part.name, lessons: [] })) }];
})();

test('the history of mathematics comes in a workspace of its own, and Learning without it', () => {
  const places = new Places(store(new Map()), HISTORY);
  assert.deepEqual(shape(places), [['AI Fundamentals', ['Assembly', 'loop', 'list'], ['GPUs', 'dots', 'moon', 'gpu1', 'gpu2']], ['A history of mathematics', ['A history of mathematics', 'hist1', 'hist2', 'hist3', 'hist4', 'hist5', 'hist6', 'hist7']]]);
  assert.equal(places.workspace.name, 'AI Fundamentals', 'it opens on AI Fundamentals');
});

test('an install that had the history of mathematics in Learning has it in a workspace of its own, once, with all that was made in it', () => {
  const hist = HISTORY[0]!;
  const had = { id: hist.id, name: hist.name, parts: hist.parts.map((one) => ({ id: one.id, name: one.id === 'hist2' ? 'My proofs' : one.name, begins: one.id })), last: 'hist2' };
  const was = { at: 'home', all: [{ id: 'home', name: 'Learning', projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }, had], last: hist.id }], came: ['apart', 'rfspace', 'series', ...hist.parts.map((one) => one.id)] };
  const kept = store(new Map([['moonforge.workspaces', JSON.stringify(was)]]));
  treeIn(kept, { id: 'hist2', name: '', begins: 'hist2' }).add('folder', 'Notes', null);
  const places = new Places(kept, HISTORY);
  assert.deepEqual(shape(places).map((one) => [one[0], ...one.slice(1).map((each) => (each as string[])[0])]), [['AI Fundamentals', 'Assembly', 'GPUs'], ['A history of mathematics', 'A history of mathematics']]);
  assert.deepEqual([places.workspace.name, places.part.id, places.part.name], ['A history of mathematics', 'hist2', 'My proofs'], 'whoever was in it is in it still, as they named it');
  assert.ok(treeIn(kept, places.part).all.some((one) => one.name === 'Notes'), 'what they made in it came with it');
  const back = places.moveProject(hist.id, 'home');
  assert.equal(typeof back, 'string', 'the only project of its workspace stays');
  places.addProject('Mine', { go: false });
  assert.equal(typeof places.moveProject(hist.id, 'home'), 'function');
  assert.deepEqual(new Places(kept, HISTORY).workspaces.find((one) => one.id === 'home')!.projects.map((one) => one.name), ['Assembly', 'GPUs', 'A history of mathematics'], 'once: put back in Learning, it stays there');
});

test('a project moved to another workspace takes all its parts, whoever was in it is in it still, and it can be put back where it stood', () => {
  const kept = store();
  const places = new Places(kept);
  places.addProject('Sorting');
  const sorting = places.project;
  const mine = places.addWorkspace('Mine', false);
  const back = places.moveProject(sorting.id, mine.id);
  assert.equal(typeof back, 'function');
  assert.deepEqual([places.workspace.name, places.project.name], ['Mine', 'Sorting']);
  assert.deepEqual(places.workspace.projects.map((one) => one.name), ['First project', 'Sorting']);
  (back as () => void)();
  assert.deepEqual([places.workspace.name, places.projects.map((one) => one.name)], ['AI Fundamentals', ['Assembly', 'GPUs', 'Sorting']]);
  places.addProject('First project', { go: false });
  assert.match(String(places.moveProject(places.projects.at(-1)!.id, mine.id)), /^There is a project called First project in Mine already\. Rename one of the two first\./);
  assert.equal(places.moveProject('learning', 'home'), 'Assembly is in AI Fundamentals already.');
});

/** The courses as they ship, packed as the app is given them, taught so that a part finds its lessons. */
const SHIPS: Pack[] = (() => {
  const packs = packsOf(packed(partsIn([new URL('../courses', import.meta.url).pathname]), GIVEN));
  teach(packs);
  return packs;
})();
const LEARNING = ['Assembly', 'GPUs', 'Data structures and algorithms', 'Search and reasoning', 'System design', 'Machine learning', 'Neural networks', 'Language models', 'Reinforcement learning', 'LLVM', 'CUDA', 'Linear algebra', 'Probability and statistics', 'Calculus and optimisation', 'The papers that led to language models', 'Building with AI', 'Reading an ML paper', 'Running models'];
const named = (places: Places, id: string) => places.workspaces.flatMap((one) => one.projects).find((one) => one.id === id)!.parts.map((one) => one.name);

test('a fresh install has the eighteen projects of Learning in their order, each course that joins another a part of it', () => {
  const kept = store(new Map());
  const places = new Places(kept, SHIPS, { known: true });
  assert.deepEqual(places.workspaces.map((one) => one.name), ['AI Fundamentals', 'A history of mathematics']);
  assert.deepEqual(places.projects.map((one) => one.name), LEARNING);
  assert.deepEqual(named(places, 'learning'), ['1 · Add up with a loop', '2 · A list in memory', '3 · Numbers on a machine', '4 · Computer architecture and memory']);
  assert.deepEqual(named(places, 'gpus').slice(0, 4), ['1 · A picture from a few lines', '2 · The moon on the water', '3 · What a GPU is', '4 · Thinking in parallel']);
  assert.equal(named(places, 'gpus').at(-1), '10 · Parallel patterns');
  assert.deepEqual(named(places, 'prob'), ['1 · Chance in numbers', '2 · Information theory', '3 · Probability for ML', '4 · Reasoning under uncertainty']);
  assert.equal(named(places, 'calc').at(-1), '2 · Search for the best');
  assert.equal(named(places, 'ml').at(-1), '6 · More ways to learn');
  assert.equal(named(places, 'lm').at(-1), '7 · Before neural language models');
  assert.deepEqual(named(places, 'ai'), ['1 · Talking to a model', '2 · Tools and agents', '3 · Retrieval', '4 · Evaluating', '5 · Prompt injection and failure modes']);
  assert.deepEqual(named(places, 'running'), ['1 · Training at scale', '2 · Serving models', '3 · Making models fast and cheap']);
  // A course of several parts is one part, whose old parts are numbered folders holding their lessons; one of one part holds its lessons.
  const talk = treeIn(kept, places.partOf('talk')!);
  assert.deepEqual(talk.children(null).map((one) => one.name), ['1 · What goes in and what comes out', '2 · How it chooses the next word', '3 · Steering it', 'Conversation']);
  assert.ok(talk.children(talk.children(null)[0]!.id).every((one) => one.kind === 'folder' && one.lab?.startsWith('talk1-')));
  const info = treeIn(kept, places.partOf('info')!);
  assert.ok(info.children(null).filter((one) => one.kind === 'folder').every((one) => one.lab?.startsWith('info1-')));
  const ids = places.workspaces.flatMap((one) => one.projects).flatMap((one) => one.parts).map((one) => one.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(new Places(kept, SHIPS, { known: true }).workspaces, places.workspaces, 'and the next start the same');
});

test('an install from before Search and reasoning shipped is given it once, after its own projects, each part of it marked new', () => {
  const kept = store(new Map());
  const before = new Places(kept, SHIPS.filter((one) => one.id !== 'reason'), { known: true });
  assert.ok(!before.projects.some((one) => one.id === 'reason'));
  const places = new Places(kept, SHIPS, { known: true });
  assert.deepEqual(places.projects.map((one) => one.name), [...LEARNING.filter((one) => one !== 'Search and reasoning'), 'Search and reasoning'], 'a project that came goes after those they have');
  assert.deepEqual(named(places, 'reason'), ['1 · Search', '2 · Games', '3 · Knowledge and logic']);
  for (const id of ['reason1', 'reason2', 'reason3']) assert.equal(places.markOf('part', id), 'new', `${id} is new to them`);
  assert.ok(treeIn(kept, places.partOf('reason1')!).all.some((one) => one.lab === 'reason1-lamps'), 'and has its lessons');
  assert.deepEqual(new Places(kept, SHIPS, { known: true }).workspaces, places.workspaces, 'and the next start gives it no second time');
});

/** An install as it was before the courses were regrouped: each course a project of its own, every part of it given. */
const flat = () => {
  const old = SHIPS.filter((one) => !one.in).flatMap((pack) => pack.parts.flatMap((part) => (part.was ? part.was.map((was) => ({ project: part.id, name: titleOf(part.name), part: was })) : [{ project: pack.id, name: pack.name, part: part.id }])));
  const projects = [...new Set(old.map((one) => one.project))].map((id) => ({ id, name: old.find((one) => one.project === id)!.name, parts: old.filter((one) => one.project === id).map((one) => ({ id: one.part, name: one.part, begins: one.part })), last: old.find((one) => one.project === id)!.part }));
  const all = [{ id: 'home', name: 'Learning', projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }, { id: 'gpus', name: 'GPUs', parts: [{ id: 'gpu1', name: '1 · What a GPU is', begins: 'gpu1' }, { id: 'gpu2', name: '2 · Thinking in parallel', begins: 'gpu2' }], last: 'gpu1' }, ...projects.filter((one) => one.id !== 'gpus' && one.id !== 'learning')], last: 'learning' }];
  const gpus = old.filter((one) => one.project === 'gpus').map((one) => ({ id: one.part, name: one.part, begins: one.part }));
  all[0]!.projects[1]!.parts.push(...gpus);
  return { at: 'home', all, came: ['apart', 'rfspace', 'series', 'gpu1', 'gpu2', ...old.map((one) => one.part)] };
};

test('an install with the courses as they were, each a project of its own, keeps them so: nothing is added, and each part still has its lessons', () => {
  const was = flat();
  const kept = store(new Map([['moonforge.workspaces', JSON.stringify(was)]]));
  const places = new Places(kept, SHIPS, { known: true });
  const parts = (all: readonly { projects: readonly { id: string; parts: readonly { id: string }[] }[] }[]) => all.flatMap((one) => one.projects.map((each) => [each.id, ...each.parts.map((part) => part.id)]));
  assert.deepEqual(parts(places.workspaces.filter((one) => one.id === 'home')), parts(was.all), 'its person arranged it, and it is left as it is');
  for (const id of ['num1', 'info1', 'talk2', 'cheap3']) {
    const part = places.partOf(id)!;
    assert.equal(places.markOf('part', id), null, `${id} still ships, as itself`);
    assert.ok(treeIn(kept, part).all.some((one) => one.kind === 'folder' && one.lab?.startsWith(`${id}-`)), `${id} has its lessons`);
  }
  assert.deepEqual(parts(new Places(kept, SHIPS, { known: true }).workspaces.filter((one) => one.id === 'home')), parts(was.all), 'and so it stays');
});

test('an install regrouped by hand, the old projects deleted and new parts made, is given no second copy of any course', () => {
  const was = flat();
  const home = was.all[0]!;
  // As the owner did it: a part of their own in the project each course joins, its lessons moved there, and the course's project deleted.
  const own = (id: string, name: string) => ({ id, name, begins: 'empty' });
  const into: Record<string, string> = { numbers: 'learning', arch: 'learning', patterns: 'gpus', kernels: 'cuda', info: 'prob', probml: 'prob', backprop: 'nn', tokens: 'lm' };
  const projects = home.projects.filter((one) => !SHIPS.some((pack) => pack.parts.some((part) => part.was && part.id === one.id)));
  for (const [course, target] of Object.entries(into)) projects.find((one) => one.id === target)!.parts.push(own(`m${course}`, course));
  projects.push({ id: 'zovc4knft6', name: 'Building with AI', parts: ['talk', 'agents', 'retrieval', 'evals', 'inject'].map((one) => own(`m${one}`, one)), last: 'mtalk' });
  projects.push({ id: 'tfvamimh12', name: 'Running models', parts: ['scale', 'serving', 'cheap'].map((one) => own(`m${one}`, one)), last: 'mscale' });
  const regrouped = { ...was, all: [{ ...home, projects }] };
  const kept = store(new Map([['moonforge.workspaces', JSON.stringify(regrouped)]]));
  const before = JSON.stringify(regrouped.all.map((one) => (one.id === 'home' ? { ...one, name: 'AI Fundamentals' } : one)));
  const places = new Places(kept, SHIPS, { known: true });
  assert.equal(JSON.stringify(places.workspaces.filter((one) => one.id === 'home')), before, 'nothing added, removed or moved');
  // The two projects they made themselves stand after those that came.
  const made = ['Building with AI', 'Running models'];
  assert.deepEqual(places.projects.map((one) => one.name), [...LEARNING.filter((one) => !made.includes(one)), ...made], 'which is the eighteen, as they made them');
});

test('a part that ships renumbered, as GPUs’ parts are after its first lessons, keeps the number it has where nothing else changed', () => {
  const was = { at: 'home', all: [{ id: 'home', name: 'Learning', projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }, { id: 'gpus', name: 'GPUs', parts: [{ id: 'gpu1', name: '1 · What a GPU is', begins: 'gpu1' }, { id: 'gpu2', name: '2 · Thinking in parallel', begins: 'gpu2' }, { id: 'gpu3', name: '3 · Computing without pictures', begins: 'gpu3' }], last: 'gpu1' }], last: 'gpus' }], came: ['apart', 'rfspace', 'series', 'gpu1', 'gpu2', 'gpu3'] };
  const shipped = { projects: { gpus: 'GPUs' }, parts: { gpu1: { name: '1 · What a GPU is' }, gpu2: { name: '2 · Thinking in parallel' }, gpu3: { name: '3 · Computing without pictures' } }, fresh: [] };
  const kept = store(new Map([['moonforge.workspaces', JSON.stringify(was)], ['moonforge.shipped', JSON.stringify(shipped)]]));
  const gpus = SHIPS.filter((one) => one.id === 'gpus').map((one) => ({ ...one, parts: one.parts.filter((part) => part.id === 'gpu3') }));
  const places = new Places(kept, gpus, { known: true });
  assert.deepEqual(named(places, 'gpus'), ['1 · What a GPU is', '2 · Thinking in parallel', '3 · Computing without pictures']);
  assert.equal(places.markOf('part', 'gpu3'), null);
  assert.equal(places.markOf('part', 'gpu1'), null);
});

test('an install whose first workspace is still called Learning has it called AI Fundamentals, once, and never one somebody named', () => {
  const kept = (name: string, came: string[]) => store(new Map([['moonforge.workspaces', JSON.stringify({ at: 'home', all: [{ id: 'home', name, projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }], last: 'learning' }], came })]]));
  assert.equal(new Places(kept('Learning', ['apart', 'rfspace'])).workspace.name, 'AI Fundamentals');
  assert.equal(new Places(kept('My studies', ['apart', 'rfspace'])).workspace.name, 'My studies');
  assert.equal(new Places(kept('Learning', ['apart', 'rfspace', 'fundamentals'])).workspace.name, 'Learning', 'renamed back by somebody, it stays so');
});

/** An install from the day GPUs began with a part called First steps, holding the two lessons that draw: one of them edited, one done,
 *  one open, and what each part was last taken as. */
const stepped = (pictures: object = {}) => {
  const gpus = { id: 'gpus', name: 'GPUs', parts: [{ id: 'pictures', name: '1 · First steps', begins: 'pictures', ...pictures }, { id: 'gpu1', name: '2 · What a GPU is', begins: 'gpu1' }, { id: 'gpu2', name: '3 · Thinking in parallel', begins: 'gpu2' }], last: 'pictures' };
  const assembly = { id: 'learning', name: 'Assembly', parts: [{ id: 'loop', name: '1 · Add up with a loop', begins: 'loop' }, { id: 'list', name: '2 · A list in memory', begins: 'list' }], last: 'loop' };
  const was = { at: 'home', all: [{ id: 'home', name: 'AI Fundamentals', projects: [assembly, gpus], last: 'gpus' }], came: ['apart', 'fundamentals', 'rfspace', 'lessons', 'loop', 'list', 'pictures', 'gpu1', 'gpu2'] };
  const shipped = { projects: { learning: 'Assembly', gpus: 'GPUs' }, parts: Object.fromEntries([...assembly.parts, ...gpus.parts].map((one) => [one.id, { name: one.name }])), fresh: [] };
  return store(
    new Map([
      ['moonforge.workspaces', JSON.stringify(was)],
      ['moonforge.shipped', JSON.stringify(shipped)],
      ['moonforge.p.pictures.code.moon', '// my moon'],
      ['moonforge.p.pictures.code.dots--2', '// my stripes'],
      ['moonforge.p.pictures.right', JSON.stringify(['dots'])],
      ['moonforge.p.pictures.open', 'f-moon'],
      [DONE, JSON.stringify(['c:pictures:l-dots', 'c:loop:l-loop'])],
    ]),
  );
};

test('a part still called First steps, holding only what shipped, gives way to its lessons once, each a part numbered in its project', () => {
  const kept = stepped();
  const places = new Places(kept, [], { known: true });
  assert.deepEqual(named(places, 'gpus'), ['1 · A picture from a few lines', '2 · The moon on the water', '3 · What a GPU is', '4 · Thinking in parallel']);
  assert.deepEqual(places.projects.find((one) => one.id === 'gpus')!.parts.map((one) => one.id), ['dots', 'moon', 'gpu1', 'gpu2'], 'each is the part of its lesson’s id');
  assert.deepEqual([places.project.name, places.part.id], ['GPUs', 'moon'], 'the lesson that was open is open');
  for (const id of ['dots', 'moon', 'gpu1', 'gpu2']) assert.equal(places.markOf('part', id), null, `${id} is not new, nor an update`);
  // What was written, right and done in them went with them.
  const [dots, moon] = [treeIn(kept, places.partOf('dots')!), treeIn(kept, places.partOf('moon')!)];
  assert.equal(moon.words('moon'), '// my moon');
  assert.equal(dots.words('dots--2'), '// my stripes');
  assert.equal(dots.words('dots'), dots.came('dots'), 'and what was not written is as it ships');
  assert.deepEqual(JSON.parse(keptIn(kept, 'dots').read('moonforge.right')!), ['dots']);
  assert.equal(keptIn(kept, 'moon').read('moonforge.open'), 'l-moon');
  assert.ok(['c:dots:l-dots', 'c:loop:l-loop'].every((one) => doneIn(kept.read(DONE)).has(one)), 'a lesson done is done still');
  assert.deepEqual(moon.children(null).map((one) => one.kind), ['lesson', 'shader', 'shader', 'conversation'], 'the part is the lesson, with no folder');
  // Once: what is done after it is never carried over again.
  moon.write('moon', '// my moon, later');
  places.renamePart('Moon', 'moon');
  const again = new Places(kept, [], { known: true });
  assert.equal(treeIn(kept, again.partOf('moon')!).words('moon'), '// my moon, later');
  assert.deepEqual(named(again, 'gpus'), ['1 · A picture from a few lines', 'Moon', '3 · What a GPU is', '4 · Thinking in parallel']);
});

test('a part called First steps that somebody renamed, or put something of theirs in, is left as it is, with what they made in it', () => {
  const renamed = new Places(stepped({ name: 'Pictures' }));
  assert.deepEqual(named(renamed, 'gpus'), ['Pictures', '2 · What a GPU is', '3 · Thinking in parallel']);
  const kept = stepped();
  treeIn(kept, { id: 'pictures', name: '1 · First steps', begins: 'pictures' }).addLesson({ title: 'My own', text: '# My own\n\nWords.', files: [{ kind: 'shader', text: '// mine' }] });
  const added = new Places(kept);
  assert.deepEqual(named(added, 'gpus'), ['1 · First steps', '2 · What a GPU is', '3 · Thinking in parallel']);
  const tree = treeIn(kept, added.partOf('pictures')!);
  assert.ok(tree.all.some((one) => one.name === 'My own'), 'their lesson stays where they put it');
  assert.equal(tree.words('moon'), '// my moon');
  assert.equal(new Places(kept).partOf('dots'), null, 'and its lessons are not given a second time');
});

test('a part called First steps whose lesson’s own words somebody changed is left as it is, with their words', () => {
  const kept = stepped();
  kept.write('moonforge.p.pictures.code.l-moon', '# The moon\n\nMy own words for it.');
  const places = new Places(kept, [], { known: true });
  assert.deepEqual(named(places, 'gpus'), ['1 · First steps', '2 · What a GPU is', '3 · Thinking in parallel']);
  assert.equal(treeIn(kept, places.partOf('pictures')!).words('l-moon'), '# The moon\n\nMy own words for it.');
  assert.equal(places.partOf('moon'), null);
});

test('what is kept of every piece of a lesson goes with it as First steps gives way, its words as well as its code', () => {
  const kept = stepped();
  const ships = treeIn(kept, { id: 'pictures', name: '1 · First steps', begins: 'pictures' }).came('l-moon');
  kept.write('moonforge.p.pictures.code.l-moon', ships);
  const places = new Places(kept, [], { known: true });
  assert.equal(keptIn(kept, 'moon').read('moonforge.code.l-moon'), ships, 'written down as it ships, and carried all the same');
  assert.equal(treeIn(kept, places.partOf('moon')!).words('moon'), '// my moon');
});

test('a lesson is found by its lab’s id less all after the --, so an example’s file is never taken for a lesson of its own', () => {
  const of = (lab: string) => ({ id: lab, kind: 'shader' as const, name: 'x.glsl', in: null, lab });
  assert.deepEqual(lessonsIn([of('dots'), of('dots--2'), of('dots--s-stripes'), of('dots--e-glow'), of('moon--e-tide')]), ['dots', 'moon']);
});

test('Assembly’s First steps, from before its first lessons were parts, gives way to them, and the two that draw go to GPUs before its parts', () => {
  const was = { at: 'home', all: [{ id: 'home', name: 'Learning', projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }, { id: 'gpus', name: 'GPUs', parts: [{ id: 'gpu1', name: '1 · What a GPU is', begins: 'gpu1' }, { id: 'gpu2', name: '2 · Thinking in parallel', begins: 'gpu2' }, { id: 'mine', name: 'My notes', begins: 'empty' }], last: 'gpu1' }], last: 'learning' }], came: ['apart', 'rfspace', 'gpu1', 'gpu2'] };
  const kept = store(new Map([['moonforge.workspaces', JSON.stringify(was)], ['moonforge.code.loop', 'li t0, 7'], [DONE, JSON.stringify(['c:first:l-list'])]]));
  const places = new Places(kept);
  assert.deepEqual(named(places, 'learning'), ['1 · Add up with a loop', '2 · A list in memory']);
  assert.deepEqual(named(places, 'gpus'), ['1 · A picture from a few lines', '2 · The moon on the water', '3 · What a GPU is', '4 · Thinking in parallel', 'My notes'], 'their own part keeps its name');
  assert.deepEqual([places.project.name, places.part.id], ['Assembly', 'loop']);
  assert.equal(treeIn(kept, places.part).words('loop'), 'li t0, 7');
  assert.ok(doneIn(kept.read(DONE)).has('c:list:l-list'));
  // An install whose GPUs was deleted keeps First steps whole: no project is made again.
  const gone = { ...was, all: [{ ...was.all[0]!, projects: [was.all[0]!.projects[0]!] }], came: [...was.came, 'gpu3'] };
  assert.deepEqual(named(new Places(store(new Map([['moonforge.workspaces', JSON.stringify(gone)]]))), 'learning'), ['First steps']);
});

/** Windows of the app over one store, each told what another wrote, in its turn, once `told` is called: one of a panel alone `follows`.
 *  `entered` are the parts src/main.tsx would have entered, which it does as the part that is open becomes another. */
function windowsOf(...follow: readonly boolean[]) {
  const news: (() => void)[] = [];
  let wrote = 0;
  const all = follow.map((follows, me) => {
    const held = new Map<string, string>();
    const kept: Kept = {
      read: (key) => held.get(key) ?? null,
      write: (key, value) => {
        if (held.get(key) === value) return;
        held.set(key, value);
        wrote += 1;
        news.push(() => all.forEach((one, n) => void (n !== me && one.hears(key, value))));
      },
      lasting: true,
    };
    const places = new Places(kept, [], { follows });
    const entered: string[] = [];
    let open = places.part.id;
    places.listen(() => void (places.part.id !== open && entered.push((open = places.part.id))));
    const hears = (key: string, value: string): void => {
      held.set(key, value);
      if (key === 'moonforge.workspaces') places.again();
    };
    return { places, kept, entered, hears, at: () => [places.workspace.name, places.project.name, places.part.name].join(' / ') };
  });
  /** Tells all there is to tell, and answers how many writes there were since the last time: it fails where they never end. */
  const told = (): number => {
    for (let n = 0; news.length; n += 1) {
      assert.ok(n < 100, 'the windows answer each other’s writing without end');
      news.shift()!();
    }
    const said = wrote;
    wrote = 0;
    return said;
  };
  return { all, told };
}
const HERE = 'AI Fundamentals / Assembly / 1 · Add up with a loop';

test('a window stays in its part wherever another goes, takes up what is new there, and what it then renames is its own', () => {
  const { all: [first, second], told } = windowsOf(false, false);
  const stays = (what: string) => {
    assert.equal(told(), 1, `${what}: taking it up writes nothing`);
    assert.deepEqual([first!.at(), first!.entered], [HERE, []], what);
  };
  second!.places.goTo('list');
  stays('to another part of the project');
  const theirs = second!.places.addProject('Theirs');
  stays('to a project it made');
  assert.ok(first!.places.projects.some((one) => one.id === theirs.id), 'which is there in the first window too');
  second!.places.go('gpus');
  stays('to another project');
  second!.places.addWorkspace('Mine');
  stays('to another workspace');
  assert.deepEqual(first!.places.workspaces.map((one) => one.name), ['AI Fundamentals', 'Mine']);
  const names = () => second!.places.workspaces.flatMap((one) => one.projects).flatMap((one) => one.parts).map((one) => one.name);
  const was = names();
  first!.places.renamePart('Mine now');
  told();
  assert.deepEqual(names(), was.map((one) => (one === '1 · Add up with a loop' ? 'Mine now' : one)), 'that part is renamed, and no other');
  assert.equal(second!.at(), 'Mine / First project / Part 1', 'and the second window is where it was');
});

test('a window stays in its part as another renames it, moves its project to another workspace, or has it in another project', () => {
  const { all: [first, second], told } = windowsOf(false, false);
  const mine = second!.places.addWorkspace('Mine');
  second!.places.renamePart('Loops', 'loop');
  told();
  assert.equal(first!.at(), 'AI Fundamentals / Assembly / Loops');
  assert.equal(typeof second!.places.moveProject('learning', mine.id), 'function');
  told();
  assert.equal(first!.at(), 'Mine / Assembly / Loops');
  assert.equal(second!.at(), 'Mine / First project / Part 1');
  const list = JSON.parse(second!.kept.read('moonforge.workspaces')!) as { all: { projects: { id: string; parts: { id: string }[] }[] }[] };
  const projects = list.all.flatMap((one) => one.projects);
  const from = projects.find((one) => one.id === 'learning')!;
  projects.find((one) => one.id === 'gpus')!.parts.push(from.parts.shift()!);
  second!.kept.write('moonforge.workspaces', JSON.stringify(list));
  told();
  assert.equal(first!.at(), 'AI Fundamentals / GPUs / Loops');
  assert.deepEqual(first!.entered, []);
});

test('where another window deletes the part, the project or the workspace a window is in, it goes to the one beside it, wherever the other is', () => {
  for (const elsewhere of [false, true]) {
    const { all: [first, second], told } = windowsOf(false, false);
    const { places } = first!;
    const mine = places.addWorkspace('Mine');
    const b = places.addProject('B', { part: 'b1' });
    const [b2, b3] = [places.addPart('b2'), places.addPart('b3')];
    told();
    second!.places.goTo(b3.id);
    if (elsewhere) second!.places.goTo('loop');
    told();
    first!.entered.length = 0;
    const goes = (gone: unknown, to: string) => {
      assert.equal(typeof gone, 'function');
      told();
      assert.equal(first!.at(), to, elsewhere ? 'the other is in another workspace' : 'the other is in it too');
    };
    goes(second!.places.removePart(b3.id), 'Mine / B / b2');
    goes(second!.places.removeProject(b.id), 'Mine / First project / Part 1');
    goes(second!.places.removeWorkspace(mine.id), HERE);
    assert.deepEqual(first!.entered, [b2.id, mine.projects[0]!.last, 'loop'], 'each is entered once');
  }
});

test('a window of one panel goes wherever the app goes', () => {
  const { all: [whole, panel], told } = windowsOf(false, true);
  whole!.places.goTo('list');
  told();
  assert.equal(panel!.at(), whole!.at());
  const mine = whole!.places.addWorkspace('Mine');
  told();
  assert.equal(panel!.at(), 'Mine / First project / Part 1');
  assert.deepEqual(panel!.entered, ['list', mine.projects[0]!.last]);
});

test('two windows that change something in turn, each in its own project, both stay, keep both changes, and stop writing', () => {
  const { all: [first, second], told } = windowsOf(false, false);
  second!.places.go('gpus', 'gpu1');
  told();
  for (const n of [1, 2, 3]) {
    first!.places.renamePart(`Loops ${n}`);
    assert.equal(told(), 1);
    second!.places.renamePart(`Chips ${n}`);
    assert.equal(told(), 1);
    for (const { places } of [first!, second!]) assert.deepEqual(['loop', 'gpu1'].map((id) => places.partOf(id)!.name), [`Loops ${n}`, `Chips ${n}`]);
    assert.deepEqual([first!.at(), second!.at()], [`AI Fundamentals / Assembly / Loops ${n}`, `AI Fundamentals / GPUs / Chips ${n}`]);
  }
  assert.deepEqual(first!.entered, []);
  assert.equal(new Places(first!.kept).part.id, 'gpu1', 'and a window opened later begins where somebody last changed something');
});
