import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { LABS } from './labs.ts';
import { keptIn, Places } from './places.ts';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });

test('there is a workspace and a project from the first', () => {
  const places = new Places(store());
  assert.deepEqual([places.workspace.name, places.project.name], ['Learning', 'First steps']);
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
  assert.deepEqual(again.workspaces.map((one) => [one.name, ...one.projects.map((each) => each.name)]), [['Learning', 'First steps', 'Sorting'], ['Work', 'First project', 'Shaders']]);
  assert.equal(again.project.name, 'Sorting');
  again.go(again.workspaces[1]!.id, again.workspaces[1]!.projects[0]!.id);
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
  assert.equal(bench.codeOf(LABS[0]!), 'li t0, 7');
  places.addProject('Other');
  bench.enter(keptIn(kept, places.project.id));
  assert.equal(bench.codeOf(LABS[0]!), LABS[0]!.start);
  bench.write(LABS[0]!, 'li t0, 9');
  bench.open(LABS[1]!);
  places.go('learning', 'first');
  bench.enter(keptIn(kept, places.project.id));
  assert.deepEqual([bench.codeOf(LABS[0]!), bench.lab.id, bench.steps], ['li t0, 7', 'loop', 1]);
  assert.equal(held.get('moonforge.code.loop'), 'li t0, 7');
});
