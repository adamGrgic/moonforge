// The bar under a simulation in a narrow panel, as far as it can be held without a page: what stands together in it, and that each part of it
// goes to another line rather than out of sight. How it looks at a width is seen in a page alone.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playedModel } from '../../moonglass/src/core/simplayed.ts';

const text = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
/** Every rule of the styles, its comments left out: what it is for, and what it says. */
const rules = [...text('./app.css').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, on, says]) => ({ on: on!.trim(), says: says!.trim() }));
const said = (on: string): string => rules.filter((one) => one.on === on).map((one) => one.says).join('\n');

test('Start again and what else plays a simulation stand in one element, after the simulation’s own buttons', () => {
  const [, bar = ''] = /<span class="played-bar">([\s\S]*?)\n {10}<\/span>/.exec(text('./played.tsx')) ?? [];
  const [own, run = ''] = bar.split('<span class="played-run">');
  assert.match(own!, /its\.map\([\s\S]*one\.presses\.map\(/);
  assert.doesNotMatch(own!, /Start again|TransportBar/);
  assert.match(run, /aria-label="Start again"[\s\S]*<TransportBar [^\n]*\/>\s*<\/span>\s*$/);
});

test('what plays it asks for all of its width, so that it has a line of its own where it does not fit whole, and folds up only where it is alone', () => {
  assert.match(said('.played-bar'), /flex-wrap: wrap;/);
  // Begun at the width of what is in it, it goes to the next line before it folds up; there it may be as narrow as the panel.
  assert.match(said('.played-run'), /flex: 1 1 auto;[\s\S]*min-width: 0;/);
  assert.match(said('.played-run > .mg-transport'), /flex: 1 1 auto;[\s\S]*flex-wrap: wrap;[\s\S]*min-width: 0;/);
  assert.ok(!rules.some((one) => one.on.includes('played') && one.says.includes('min-content')));
  // A page has no end, so there is no line of time in its bar, which could have given way first and kept the bar on one line.
  assert.equal(playedModel(() => {}).timeline?.to() ?? 0, 0);
});

test('no rule lets a button of the bar go out of sight', () => {
  assert.match(said('.played-bar .mg-speeds'), /flex-wrap: wrap;/);
  assert.match(said('.played-run > .mg-tbtn'), /flex: none;/);
  assert.match(said('.big-foot'), /flex-wrap: wrap;/);
  assert.match(said('.big-ways'), /flex-wrap: wrap;/);
  assert.match(said('.big-foot > span'), /min-width: 0;[\s\S]*max-width: 100%;/);
  for (const { on, says } of rules.filter((one) => /\.played-/.test(one.on))) assert.doesNotMatch(says, /overflow|display: none|nowrap|visibility|(?:^|\s)(?:max-)?height:/, on);
});
