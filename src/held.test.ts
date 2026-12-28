import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Held } from './held.ts';
import { heldOf } from './held.ts';

/** A line drawn again and again: each time of which file, whether it runs, and how high it stands on the page before it is drawn anew. */
const drawn = (...times: readonly (readonly [string, boolean, number | null])[]) => {
  let held: Held | null = null;
  return times.map(([of, busy, height]) => (held = heldOf(held, of, busy, () => height)).height);
};

test('while a program runs its line keeps the height it had, and takes that of its new words once the run is over', () => {
  assert.deepEqual(drawn(['a', false, null], ['a', true, 63], ['a', false, 63], ['a', false, 42]), [null, 63, null, null]);
});

test('the height is taken once, as the run begins, however often the line is drawn in a long one', () => {
  assert.deepEqual(drawn(['a', false, 63], ['a', true, 63], ['a', true, 21], ['a', true, 21]), [null, 63, 63, 63]);
});

test('each run in a row is held to the height the line had before it', () => {
  assert.deepEqual(drawn(['a', false, 21], ['a', true, 21], ['a', false, 21], ['a', true, 63], ['a', false, 63], ['a', true, 42]), [null, 21, null, 63, null, 42]);
});

test('a line that comes to be of another file, or is first drawn during a run, is as high as its words', () => {
  assert.deepEqual(drawn(['a', false, 63], ['b', true, 63], ['b', true, 21]), [null, null, null]);
  assert.deepEqual(drawn(['a', true, 21], ['a', true, 21], ['a', false, 21]), [null, null, null]);
});
