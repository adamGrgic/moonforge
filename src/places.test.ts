import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { LABS } from './labs.ts';
import { keptIn, Places, treeIn } from './places.ts';
import type { Pack } from './course/packs.ts';
import { RECIPES } from './engine/tried.ts';
import { partsIn } from '../scripts/courses.mjs';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });

/** What somebody has beside the courses that come with the app, in every workspace. */
const ours = (places: Places) => places.workspaces.flatMap((one) => one.projects).filter((one) => one.id !== 'gpus');

test('there is a project and a part from the first', () => {
  const places = new Places(store());
  assert.deepEqual([places.project.name, places.part.name], ['Assembly', 'First steps']);
  assert.deepEqual([places.workspaces.map((one) => one.name), ours(places).map((one) => one.name)], [['Learning'], ['Assembly']]);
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
  for (const text of ['', '{', '{"at":"x","all":[]}', '{"at":"x","all":[{"id":"../x","name":"a","projects":[],"last":""}]}']) assert.equal(new Places(store(new Map([['moonforge.places', text]]))).part.name, 'First steps');
  const places = new Places(store());
  places.go('nowhere');
  places.go('learning', 'nothing');
  assert.equal(places.part.name, 'First steps');
});

test('each part has its own code and its own lab, and what was there before parts is in the first', () => {
  const held = new Map([['moonforge.code.loop', 'li t0, 7']]);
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
  const held = new Map([['moonforge.places', JSON.stringify({ at: 'mine', all: [{ id: 'learning', name: 'Learning', projects: [{ id: 'first', name: 'First steps' }, { id: 'a', name: 'Sorting' }], last: 'a' }, { id: 'mine', name: 'Mine', projects: [{ id: 'b', name: 'B' }], last: 'b' }] })]]);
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
  const from = (all: object[], came = ['rocketfactory'], at = 'learning') => {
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
  const held = new Map([['moonforge.places', JSON.stringify({ at: 'learning', all: [{ id: 'learning', name: 'Assembly', projects: [{ id: 'first', name: 'First steps' }], last: 'first' }], came: ['rocketfactory', 'apart'] })]]);
  const places = new Places(store(held));
  assert.deepEqual(places.projects.map((one) => [one.name, ...one.parts.map((each) => each.name)]), [['Assembly', 'First steps'], ['GPUs', '1 · What a GPU is', '2 · Thinking in parallel']]);
  assert.equal(places.project.name, 'Assembly', 'and it is not gone to by itself');
  places.removeProject('gpus');
  assert.deepEqual(new Places(store(held)).projects.map((one) => one.name), ['Assembly']);
  // A part that comes later is for whoever kept the others.
  const some = (came: string[], all: object[]) => new Places(store(new Map([['moonforge.places', JSON.stringify({ at: 'learning', all: [{ id: 'learning', name: 'Assembly', projects: [{ id: 'first', name: 'First steps' }], last: 'first' }, ...all], came: ['rocketfactory', 'apart', ...came] })]])));
  assert.deepEqual(some(['gpu1'], [{ id: 'gpus', name: 'Mine', projects: [{ id: 'gpu1', name: 'One', begins: 'gpu1' }], last: 'gpu1' }]).projects.map((one) => [one.name, one.parts.length]), [['Assembly', 1], ['Mine', 2]]);
  assert.equal(some(['gpu1'], []).projects.length, 1);
});

test('what was kept while a project was called a workspace is the projects of Learning, with nothing lost and nothing else opened', () => {
  const was = JSON.stringify({ at: 'gpus', all: [{ id: 'learning', name: 'Assembly', projects: [{ id: 'first', name: 'First steps' }], last: 'first' }, { id: 'gpus', name: 'GPUs', projects: [{ id: 'gpu1', name: '1', begins: 'gpu1' }, { id: 'gpu2', name: '2', begins: 'gpu2' }], last: 'gpu2' }, { id: 'mine', name: 'Mine', projects: [{ id: 'b', name: 'B' }], last: 'b' }], came: ['rocketfactory', 'apart', 'gpu1', 'gpu2'] });
  const held = new Map([['moonforge.places', was]]);
  const kept = store(held);
  treeIn(kept, { id: 'b', name: 'B' }).add('assembly', 'mine', null);
  const places = new Places(kept);
  assert.deepEqual(places.workspaces.map((one) => one.name), ['Learning']);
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
  assert.deepEqual([places.workspace.name, places.project.name], ['Learning', 'GPUs']);
  const back = places.removeWorkspace(work);
  assert.deepEqual([places.workspaces.length, places.workspace.name], [1, 'Learning']);
  assert.ok(typeof back !== 'string');
  back();
  assert.deepEqual(new Places(kept).workspaces.map((one) => one.name), ['Learning', 'Trials']);
});

/** Courses as they come: one of the app, in Learning, and one of a package beside it, a workspace of its own. */
const PACKS: Pack[] = [
  { id: 'dsa', name: 'Data Structures', parts: [{ id: 'dsa1', name: '1 · Cost', lessons: [] }] },
  { id: 'nvidia', name: 'Road', in: { id: 'road', name: 'Road' }, parts: [{ id: 'nv1', name: '1 · C++', lessons: [] }, { id: 'nv2', name: '2 · Kernels', lessons: [] }] },
];
const shape = (places: Places) => places.workspaces.map((one) => [one.name, ...one.projects.map((each) => [each.name, ...each.parts.map((part) => part.id)])]);

test('a first start opens on Learning, with every course of the app in it, and a package’s course in a workspace of its own', () => {
  assert.deepEqual(shape(new Places(store(), PACKS.slice(0, 1))), [['Learning', ['Assembly', 'first'], ['GPUs', 'gpu1', 'gpu2'], ['Data Structures', 'dsa1']]]);
  const places = new Places(store(), PACKS);
  assert.deepEqual(shape(places), [['Learning', ['Assembly', 'first'], ['GPUs', 'gpu1', 'gpu2'], ['Data Structures', 'dsa1']], ['Road', ['Road', 'nv1', 'nv2']]]);
  assert.deepEqual([places.workspace.name, places.project.name, places.part.name], ['Learning', 'Assembly', 'First steps']);
});

test('whoever had rocketfactory in Learning, as the app came with it, has it in a workspace of its own, once, with all that was made in it', () => {
  const was = { at: 'home', all: [{ id: 'home', name: 'Learning', projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }, { id: 'rocketfactory', name: 'rocketfactory', parts: [{ id: 'rocketfactory', name: 'First steps', begins: 'rocketfactory' }], last: 'rocketfactory' }], last: 'rocketfactory' }], came: ['rocketfactory', 'apart', 'gpu1', 'gpu2', 'dsa1'] };
  const kept = store(new Map([['moonforge.workspaces', JSON.stringify(was)]]));
  treeIn(kept, { id: 'rocketfactory', name: '', begins: 'rocketfactory' }).add('simulation', 'particles', null);
  const places = new Places(kept, PACKS);
  assert.deepEqual(shape(places), [['Learning', ['Assembly', 'first']], ['rocketfactory', ['rocketfactory', 'rocketfactory']], ['Road', ['Road', 'nv1', 'nv2']]]);
  assert.deepEqual([places.workspace.name, places.part.id], ['rocketfactory', 'rocketfactory'], 'what was open is open');
  assert.ok(treeIn(kept, places.part).all.some((one) => one.name === 'particles'));
  places.goWorkspace('home');
  assert.equal(places.project.name, 'Assembly');
  // What is done with them after that is left alone, and a workspace of a course that was deleted does not come back.
  places.removeWorkspace('road');
  places.renameWorkspace('Engines', 'rocketfactory');
  assert.deepEqual(new Places(kept, PACKS).workspaces.map((one) => one.name), ['Learning', 'Engines']);
  const deleted = { ...was, all: [{ ...was.all[0]!, projects: [was.all[0]!.projects[0]!], last: 'learning' }] };
  assert.deepEqual(shape(new Places(store(new Map([['moonforge.workspaces', JSON.stringify(deleted)]])))).map((one) => one[0]), ['Learning'], 'nor one that was deleted');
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
  const was = (more: object[] = []) => ({ at: 'home', all: [{ id: 'home', name: 'Learning', projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }, { id: 'cuda', name: 'CUDA', parts: [{ id: 'cu1', name: '1 · Kernels', begins: 'cu1' }], last: 'cu1' }, road], last: 'nvidia' }, ...more], came: ['apart', 'rfspace', 'gpu1', 'gpu2', 'cu1', 'nv1', 'nv2'] });
  const kept = store(new Map([['moonforge.workspaces', JSON.stringify(was())]]));
  treeIn(kept, { id: 'nv2', name: '', begins: 'nv2' }).add('simulation', 'mine', null);
  const places = new Places(kept, packs);
  assert.deepEqual(shape(places), [['Learning', ['Assembly', 'first'], ['CUDA', 'cu1']], ['Road', ['Road', 'nv1', 'nv2']]]);
  assert.deepEqual([places.workspace.name, places.part.id], ['Road', 'nv2'], 'what was open is open');
  assert.ok(treeIn(kept, places.part).all.some((one) => one.name === 'mine'));
  places.goWorkspace('home');
  places.renameWorkspace('Mine', 'nvidia');
  assert.deepEqual(shape(new Places(kept, packs)).map((one) => one[0]), ['Learning', 'Mine'], 'and once: what is done with it after stays');
  const own = new Places(store(new Map([['moonforge.workspaces', JSON.stringify(was([{ id: 'x', name: 'road', projects: [{ id: 'b', name: 'B', parts: [{ id: 'b', name: 'B' }], last: 'b' }], last: 'b' }]))]])), packs);
  assert.deepEqual(shape(own).map((one) => one.slice(0, 4)), [['Learning', ['Assembly', 'first'], ['CUDA', 'cu1'], ['Road', 'nv1', 'nv2']], ['road', ['B', 'b']]], 'nor where somebody has a workspace of its name');
});

/** The history of mathematics as it ships, its parts as the courses are packed, with no lessons. */
const HISTORY: Pack[] = (() => {
  const parts = partsIn([new URL('../courses/9-history', import.meta.url).pathname]) as { workspace: { id: string; name: string }; part: { id: string; name: string }; in?: { id: string; name: string } }[];
  const [{ workspace, in: space }] = parts as [(typeof parts)[number]];
  return [{ ...workspace, ...(space ? { in: space } : {}), parts: parts.map(({ part }) => ({ id: part.id, name: part.name, lessons: [] })) }];
})();

test('the history of mathematics comes in a workspace of its own, and Learning without it', () => {
  const places = new Places(store(), HISTORY);
  assert.deepEqual(shape(places), [['Learning', ['Assembly', 'first'], ['GPUs', 'gpu1', 'gpu2']], ['A history of mathematics', ['A history of mathematics', 'hist1', 'hist2', 'hist3', 'hist4', 'hist5', 'hist6', 'hist7']]]);
  assert.equal(places.workspace.name, 'Learning', 'it opens on Learning');
});

test('an install that had the history of mathematics in Learning has it in a workspace of its own, once, with all that was made in it', () => {
  const hist = HISTORY[0]!;
  const had = { id: hist.id, name: hist.name, parts: hist.parts.map((one) => ({ id: one.id, name: one.id === 'hist2' ? 'My proofs' : one.name, begins: one.id })), last: 'hist2' };
  const was = { at: 'home', all: [{ id: 'home', name: 'Learning', projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }, had], last: hist.id }], came: ['apart', 'rfspace', ...hist.parts.map((one) => one.id)] };
  const kept = store(new Map([['moonforge.workspaces', JSON.stringify(was)]]));
  treeIn(kept, { id: 'hist2', name: '', begins: 'hist2' }).add('folder', 'Notes', null);
  const places = new Places(kept, HISTORY);
  assert.deepEqual(shape(places).map((one) => [one[0], ...one.slice(1).map((each) => (each as string[])[0])]), [['Learning', 'Assembly', 'GPUs'], ['A history of mathematics', 'A history of mathematics']]);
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
  assert.deepEqual([places.workspace.name, places.projects.map((one) => one.name)], ['Learning', ['Assembly', 'GPUs', 'Sorting']]);
  places.addProject('First project', { go: false });
  assert.match(String(places.moveProject(places.projects.at(-1)!.id, mine.id)), /^There is a project called First project in Mine already\. Rename one of the two first\./);
  assert.equal(places.moveProject('learning', 'home'), 'Assembly is in Learning already.');
});
