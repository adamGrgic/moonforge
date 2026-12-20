import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { LABS } from './labs.ts';
import { keptIn, Places, treeIn } from './places.ts';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });

/** What somebody has beside the courses that come with the app. */
const ours = (places: Places) => places.workspaces.filter((one) => one.id !== 'gpus');

test('there is a workspace and a project from the first', () => {
  const places = new Places(store());
  assert.deepEqual([places.workspace.name, places.project.name], ['Assembly', 'First steps']);
  assert.deepEqual(ours(places).map((one) => one.name), ['Assembly', 'rocketfactory']);
});

test('a workspace is gone back to where it was left, also the next time', () => {
  const kept = store();
  const places = new Places(kept);
  places.addProject('Sorting');
  places.addWorkspace('Work');
  places.addProject('Shaders');
  places.go('learning');
  assert.equal(places.project.name, 'Sorting');
  const again = new Places(kept);
  assert.deepEqual(ours(again).map((one) => [one.name, ...one.projects.map((each) => each.name)]), [['Assembly', 'First steps', 'Sorting'], ['rocketfactory', 'First steps'], ['Work', 'First project', 'Shaders']]);
  assert.equal(again.project.name, 'Sorting');
  again.go(ours(again)[2]!.id, ours(again)[2]!.projects[0]!.id);
  assert.equal(again.project.name, 'First project');
});

test('names are changed, and one that is taken beside it is refused', () => {
  const places = new Places(store());
  places.addProject('Sorting');
  assert.equal(places.refuses(' sorting ', places.workspace.projects), 'There is one called sorting already.');
  assert.equal(places.refuses('Sorting', places.workspace.projects, places.project.id), null);
  places.renameProject('Lists');
  places.renameWorkspace('School');
  assert.deepEqual([places.workspace.name, places.project.name], ['School', 'Lists']);
});

test('what is kept and cannot be read begins again, and a place that is not there is not gone to', () => {
  for (const text of ['', '{', '{"at":"x","all":[]}', '{"at":"x","all":[{"id":"../x","name":"a","projects":[],"last":""}]}']) assert.equal(new Places(store(new Map([['moonforge.places', text]]))).project.name, 'First steps');
  const places = new Places(store());
  places.go('nowhere');
  places.go('learning', 'nothing');
  assert.equal(places.project.name, 'First steps');
});

test('each project has its own code and its own lab, and what was there before projects is in the first', () => {
  const held = new Map([['moonforge.code.loop', 'li t0, 7']]);
  const kept = store(held);
  const places = new Places(kept);
  const bench = new Bench(keptIn(kept, places.project.id));
  assert.equal(bench.codeOf('loop'), 'li t0, 7');
  places.addProject('Other');
  assert.deepEqual(treeIn(kept, places.project).children(null).map((one) => one.name), ['Conversation'], 'a new project has nothing in it yet');
  bench.enter(keptIn(kept, places.project.id));
  assert.equal(bench.codeOf('loop'), LABS[0]!.start);
  bench.write('loop', 'li t0, 9');
  bench.open('list');
  places.go('learning', 'first');
  bench.enter(keptIn(kept, places.project.id));
  assert.deepEqual([bench.codeOf('loop'), bench.code?.id, bench.steps], ['li t0, 7', 'loop', 1]);
  assert.equal(held.get('moonforge.code.loop'), 'li t0, 7');
});

test('whoever was here before rocketfactory had a project is given it once, beside what they have', () => {
  const held = new Map([['moonforge.places', JSON.stringify({ at: 'mine', all: [{ id: 'learning', name: 'Learning', projects: [{ id: 'first', name: 'First steps' }, { id: 'a', name: 'Sorting' }], last: 'a' }, { id: 'mine', name: 'Mine', projects: [{ id: 'b', name: 'B' }], last: 'b' }] })]]);
  const places = new Places(store(held));
  assert.deepEqual(ours(places).map((one) => one.projects.map((each) => each.name)), [['First steps', 'Sorting'], ['First steps'], ['B']]);
  assert.equal(places.project.name, 'B');
  places.goTo('rocketfactory');
  const again = new Places(store(held));
  assert.deepEqual([ours(again).length, again.workspace.name], [3, 'rocketfactory']);
  assert.equal(again.project.begins, 'rocketfactory');
  assert.deepEqual(treeIn(store(), again.project).children(null).map((one) => one.name), ['Layers and blending', 'Painting', 'Selecting', 'Light and colour', 'An effect it does not have', 'Conversation']);
});

test('a project is deleted and put back with all that was in it, and the last one of a workspace stays', () => {
  const kept = store();
  const places = new Places(kept);
  places.addProject('rf');
  const { id } = places.project;
  treeIn(kept, places.project).add('assembly', 'mine', null);
  const back = places.removeProject();
  assert.deepEqual([places.project.name, places.workspace.projects.length], ['First steps', 1]);
  assert.ok(typeof back !== 'string');
  back();
  assert.equal(places.project.id, id);
  assert.ok(treeIn(kept, places.project).all.some((one) => one.name === 'mine.s'));
  places.addWorkspace('Work');
  assert.match(String(places.removeProject()), /at least one project/);
});

test('deleting a project that is not open leaves the open one open, and the one beside takes the place of one that was', () => {
  const places = new Places(store());
  places.addProject('rf');
  const { id } = places.project;
  places.go('learning', 'first');
  const back = places.removeProject(id);
  assert.equal(places.project.id, 'first');
  assert.ok(typeof back !== 'string');
  back();
  assert.deepEqual([places.project.id, places.workspace.projects.length], ['first', 2]);
  places.go('learning', id);
  places.removeProject();
  assert.equal(places.project.id, 'first');
  places.renameProject('Steps', 'first');
  assert.deepEqual([places.project.id, places.workspace.projects[0]!.name], ['first', 'Steps']);
});

test('a project in a workspace that is not open is named, taken out and gone to where it is', () => {
  const places = new Places(store());
  const [first] = places.workspaces;
  places.addWorkspace('School');
  const school = places.workspace;
  places.addProject('Maths');
  const maths = places.project.id;
  places.go(first!.id);
  places.renameProject('Sums', maths);
  assert.deepEqual(places.ownerOf(maths).projects.map((one) => one.name), ['First project', 'Sums']);
  assert.equal(places.workspace.id, first!.id, 'and it is not gone to for that');
  const back = places.removeProject(maths);
  assert.equal(places.ownerOf(maths).projects.length, 1);
  if (typeof back === 'string') throw new Error(back);
  back();
  assert.equal(places.workspace.id, first!.id);
  places.goTo(maths);
  assert.deepEqual([places.workspace.id, places.project.name], [school.id, 'Sums']);
  places.renameWorkspace('Home', first!.id);
  assert.deepEqual(ours(places).map((one) => one.name), ['Home', 'rocketfactory', 'School']);
});

test('the one that held both is two, once, with all that was made in them', () => {
  const both = (more: object = {}) => ({ id: 'learning', name: 'Learning', projects: [{ id: 'first', name: 'First steps' }, { id: 'rocketfactory', name: 'rocketfactory', begins: 'rocketfactory' }], last: 'rocketfactory', ...more });
  const from = (all: object[], came = ['rocketfactory'], at = 'learning') => {
    const kept = store(new Map([['moonforge.places', JSON.stringify({ at, all, came })]]));
    treeIn(kept, { id: 'rocketfactory', name: '', begins: 'rocketfactory' }).add('simulation', 'particles', null);
    return kept;
  };
  const are = (places: Places) => ours(places).map((one) => [one.name, ...one.projects.map((each) => each.name)]);
  const kept = from([both()]);
  const places = new Places(kept);
  assert.deepEqual(are(places), [['Assembly', 'First steps'], ['rocketfactory', 'First steps']]);
  assert.deepEqual([places.workspace.name, places.project.id], ['rocketfactory', 'rocketfactory'], 'what was open is open');
  assert.ok(treeIn(kept, places.project).all.some((one) => one.name === 'particles'));
  places.go('learning');
  assert.equal(places.project.id, 'first');
  // What is done with them after that is left alone.
  places.renameWorkspace('Learning', 'learning');
  assert.deepEqual(are(new Places(kept)), [['Learning', 'First steps'], ['rocketfactory', 'First steps']]);
  assert.deepEqual(are(new Places(from([both({ name: 'School', last: 'first' })]))), [['School', 'First steps'], ['rocketfactory', 'First steps']]);
  assert.deepEqual(are(new Places(from([both({ projects: [{ id: 'first', name: 'First steps' }], last: 'first' })]))), [['Assembly', 'First steps']], 'one that was deleted does not come back');
  assert.deepEqual(are(new Places(from([both(), { id: 'mine', name: 'Rocketfactory', projects: [{ id: 'b', name: 'B' }], last: 'b' }]))), [['Assembly', 'First steps', 'rocketfactory'], ['Rocketfactory', 'B']], 'nor is there a second of the name');
});

test('a workspace is deleted with its projects and put back with all that was in them, and the last one stays', () => {
  const kept = store();
  const places = new Places(kept);
  places.addWorkspace('School');
  const school = places.workspace.id;
  treeIn(kept, places.project).add('assembly', 'mine', null);
  const back = places.removeWorkspace(school);
  assert.deepEqual(ours(places).map((one) => one.name), ['Assembly', 'rocketfactory']);
  assert.equal(places.workspace.name, 'GPUs', 'the one beside it is open');
  assert.ok(typeof back !== 'string');
  places.addWorkspace('Work');
  back();
  assert.deepEqual(ours(places).map((one) => one.name), ['Assembly', 'rocketfactory', 'School', 'Work'], 'what was made since stays');
  assert.ok(treeIn(kept, places.project).all.some((one) => one.name === 'mine.s'));
  back();
  assert.equal(ours(places).length, 4, 'and it comes back once');
  // One that is not open goes without going anywhere.
  places.go('learning');
  places.removeWorkspace('rocketfactory');
  assert.equal(places.workspace.name, 'Assembly');
  assert.deepEqual(ours(new Places(kept)).map((one) => one.name), ['Assembly', 'School', 'Work'], 'one that was deleted does not come back by itself');
  for (const { id } of places.workspaces.slice(1)) places.removeWorkspace(id);
  assert.match(String(places.removeWorkspace()), /always one workspace/);
});

test('a course comes once to whoever was here before, and not again to whoever deleted it', () => {
  const held = new Map([['moonforge.places', JSON.stringify({ at: 'learning', all: [{ id: 'learning', name: 'Assembly', projects: [{ id: 'first', name: 'First steps' }], last: 'first' }], came: ['rocketfactory', 'apart'] })]]);
  const places = new Places(store(held));
  assert.deepEqual(places.workspaces.map((one) => [one.name, ...one.projects.map((each) => each.name)]), [['Assembly', 'First steps'], ['GPUs', '1 · What a GPU is', '2 · Thinking in parallel']]);
  assert.equal(places.workspace.name, 'Assembly', 'and it is not gone to by itself');
  places.removeWorkspace('gpus');
  assert.deepEqual(new Places(store(held)).workspaces.map((one) => one.name), ['Assembly']);
  // A part that comes later is for whoever kept the others.
  const some = (came: string[], all: object[]) => new Places(store(new Map([['moonforge.places', JSON.stringify({ at: 'learning', all: [{ id: 'learning', name: 'Assembly', projects: [{ id: 'first', name: 'First steps' }], last: 'first' }, ...all], came: ['rocketfactory', 'apart', ...came] })]])));
  assert.deepEqual(some(['gpu1'], [{ id: 'gpus', name: 'Mine', projects: [{ id: 'gpu1', name: 'One', begins: 'gpu1' }], last: 'gpu1' }]).workspaces.map((one) => [one.name, one.projects.length]), [['Assembly', 1], ['Mine', 2]]);
  assert.equal(some(['gpu1'], []).workspaces.length, 1);
});
