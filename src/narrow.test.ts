import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pressed, viewShown } from './narrowed.ts';

const style = readFileSync(new URL('./narrow.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...style.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, on, says]) => ({ on: on!.trim(), says: says!.trim() }));

test('Ask is the view in front whenever its column is open, whatever was chosen before', () => {
  assert.equal(viewShown('lesson', true), 'ask');
  assert.equal(viewShown('output', true), 'ask');
});

test('with Ask closed the view chosen is shown, and the lesson where Ask was chosen but has gone', () => {
  assert.equal(viewShown('lesson', false), 'lesson');
  assert.equal(viewShown('output', false), 'output');
  assert.equal(viewShown('ask', false), 'lesson');
});

test("the foot's Ask opens Ask's column, or leaves it open; Lesson and Output close it where it is open", () => {
  assert.deepEqual(pressed('ask', false), { chosen: 'ask', ask: 'open' });
  assert.deepEqual(pressed('ask', true), { chosen: 'ask', ask: null });
  assert.deepEqual(pressed('lesson', true), { chosen: 'lesson', ask: 'close' });
  assert.deepEqual(pressed('output', true), { chosen: 'output', ask: 'close' });
  assert.deepEqual(pressed('output', false), { chosen: 'output', ask: null });
});

// What it does to the page is seen in a browser alone (scripts/phone.mjs): here it is what narrow.css says of the foot's ground.
test("the foot's ground is the panel's in every look, and not wholly opaque, or a white strip lies over the tabs; nor do words shine through it", () => {
  const grounds = rules.filter(({ on }) => /\.mf-foot$/.test(on)).flatMap(({ says }) => [...says.matchAll(/background(?:-color)?: ([^;]+);/g)].map(([, ground]) => ground!));
  assert.equal(grounds.length, 1, 'it is said once');
  const part = Number(/^color-mix\(in srgb, var\(--mg-panel-solid\) ([\d.]+)%, transparent\)$/.exec(grounds[0]!)?.[1] ?? 100);
  assert.ok(part < 100, `it is ${grounds[0]}, which is wholly opaque`);
  assert.ok(part >= 97, `at ${part}% what is under it can be seen`);
});
