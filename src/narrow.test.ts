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

// The kit's drawer that holds Ask on a phone is as tall as the window, and so lies over the top band (scripts/phone.mjs presses there).
test('the drawer Ask is in draws nothing over the top band and lets its presses through, and Ask takes its own; no other drawer changes, nor a wider window', () => {
  const drawer = rules.filter(({ on }) => /\.mg-(part-over|viewdrawer|fold|split)|data-away/.test(on));
  for (const { on } of drawer) for (const one of on.split(/,\s*(?=:root)/)) assert.match(one, /^:root\[data-mf-narrow\] .*\[data-group='ask'\]/, `${one} is held to a narrow page and to Ask`);
  const says = (on: string) => drawer.filter((rule) => rule.on.split(/,\s*(?=:root)/).includes(on)).map((rule) => rule.says).join('\n');
  const itself = says(":root[data-mf-narrow] .mg-part-over:has([data-group='ask'])");
  assert.match(itself, /background: transparent;/);
  assert.match(itself, /border: 0;/);
  assert.match(itself, /pointer-events: none;/, 'a clear drawer would still take the presses meant for the band');
  assert.match(says(":root[data-mf-narrow] .mg-part-over [data-group='ask']"), /pointer-events: auto;/, 'or Ask could not be written in');
  assert.match(says(":root[data-mf-narrow] .mg-part-over:has([data-group='ask']) > .mg-viewdrawer-edge"), /display: none;/, 'its edge lies over the index’s button');
  assert.match(says(":root[data-mf-narrow] .mg-split:has(> .mg-part-over [data-group='ask']) > .mg-part:has(> [data-away])"), /display: none;/, 'its strip takes room from the tabs');
});
