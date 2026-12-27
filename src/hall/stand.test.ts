import { test } from 'node:test';
import assert from 'node:assert/strict';
import { info } from '../info.ts';
import { CAR, COUNTS, JUDGE, READ, READINGS, ROLES, SORTED, works } from './small.ts';
import { FILE_PANEL, HALL_PANEL, lessonFor, nextLesson, panelsWith, toMeasure } from './stand.ts';

test('without a package the app has the very panels it has today, and with one the hall and the factory file are after them, before any factory is chosen', () => {
  const { panels } = info;
  assert.equal(panelsWith(panels, null), panels);
  assert.deepEqual(panelsWith(panels, ROLES), [...panels, HALL_PANEL, FILE_PANEL]);
});

test('a hall stands only where a factory and its roles are both here', () => {
  for (const [factory, roles] of [[null, null], [CAR, null], [null, ROLES]] as const) {
    const { on, now } = works();
    Object.assign(on, { factory, roles });
    assert.equal(now(), null);
  }
  assert.ok(works().now());
});

test('nothing is lit before a lesson is done, and Continue goes to the first lesson of the tree', () => {
  const now = works().now()!;
  assert.deepEqual([now.lit, now.results, toMeasure(now)], [[], {}, []]);
  assert.deepEqual(now.lessons.map((one) => [one.step, one.part, one.file, one.done]), [['orders.read', 'works1', 'me-read', false], ['inspect.judge', 'works2', 'me-judge', false]]);
  assert.equal(nextLesson(now)?.step, 'orders.read');
});

test('a project whose lessons build an area is that area, and any other is the person’s own', () => {
  assert.deepEqual(works().now()!.projects.map((one) => [one.id, one.role]), [['orders', 'orders'], ['inspect', 'inspect'], ['mine', null]]);
});

test('a lesson done lights its step with what its code was measured to do, and Continue goes on to the next one not done', () => {
  const { now, finishes } = works();
  finishes(READ, READINGS);
  assert.deepEqual([now()!.lit, now()!.results, nextLesson(now()!)?.step], [['orders.read'], { 'orders.read': READINGS }, 'inspect.judge']);
  finishes(JUDGE, SORTED, 'agent');
  assert.deepEqual([now()!.lit, nextLesson(now()!), lessonFor(now()!, 'inspect.judge')?.measured?.by], [['orders.read', 'inspect.judge'], null, 'agent']);
});

test('a lesson out of its turn lights its own step, and Continue still goes to the first that is not done', () => {
  const { now, finishes } = works();
  finishes(JUDGE, SORTED);
  assert.deepEqual([now()!.lit, nextLesson(now()!)?.step], [['inspect.judge'], 'orders.read']);
});

test('where the code is another now the step stays lit, its result is handed to nobody, and it is to be measured again', () => {
  const { now, writes, finishes } = works();
  finishes(READ, READINGS);
  writes(READ, 'a = 1 + 0');
  assert.deepEqual([now()!.lit, now()!.results, toMeasure(now()!).map((one) => one.step)], [['orders.read'], {}, ['orders.read']]);
  writes(READ, 'a = 1');
  assert.deepEqual([now()!.results, toMeasure(now()!)], [{ 'orders.read': READINGS }, []]);
});

test('a step that acts and whose check handed nothing over is to be measured again, and one that only counts never is', () => {
  const { now, finishes } = works([JUDGE, COUNTS]);
  finishes(COUNTS, null);
  assert.deepEqual([now()!.lit, toMeasure(now()!)], [['inspect.known'], []]);
  finishes(JUDGE, null);
  assert.deepEqual(toMeasure(now()!).map((one) => one.step), ['inspect.judge']);
});

test('what has not changed is not worked out again: no tree is read twice, and the same is answered', () => {
  const { on, now, writes } = works();
  const was = now();
  const { trees } = on;
  for (let n = 0; n < 100; n += 1) assert.equal(now(), was);
  writes(READ, 'a = 2');
  assert.notEqual(now(), was);
  assert.equal(on.trees, trees);
});
