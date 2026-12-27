// How much the list of what was deleted takes (docs/decisions/0042), over the courses that ship: the last fifty of their lessons deleted one
// by one, then a whole course's part, and each is still in the list and comes back as it was. What it says at its end is the sizes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { packsOf, standsOf } from '../src/course/packs.ts';
import { DELETED, Deleted, MOST, MOST_BYTES } from '../src/deleted.ts';
import { GIVEN, Places, treeIn } from '../src/places.ts';
import { SETS, teach } from '../src/tree.ts';
import { packed, partsIn, standsIn } from './courses.mjs';
import { earlierIn } from './earlier.mjs';

const courses = join(import.meta.dirname, '..', 'courses');
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

test('fifty lessons of the courses that ship, deleted one by one, are all in the list, and all come back after a reload as they were', (t) => {
  standsOf(standsIn([courses]));
  const packs = packsOf(packed(partsIn([courses]), GIVEN, earlierIn([courses])));
  for (const part of packs.flatMap((one) => one.parts)) SETS[part.id] = part.lessons;
  teach(packs, true);
  const held = new Map();
  const opened = () => {
    const kept = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
    const places = new Places(kept, packs, { known: true });
    const treeOf = (part) => treeIn(kept, part);
    return { places, treeOf, deleted: new Deleted(places, treeOf) };
  };
  const { places, treeOf, deleted } = opened();
  const lessons = places.workspaces.flatMap((one) => one.projects).flatMap((one) => one.parts).flatMap((part) => treeOf(part).children(null).filter((one) => one.kind === 'folder' && one.lab).map(({ id }) => ({ part, id })));
  const all = (on) => JSON.stringify(places.workspaces.flatMap((one) => one.projects).flatMap((one) => one.parts).map((part) => on.treeOf(part).listed().map((one) => [one, on.treeOf(part).words(one.id)])));
  const was = all(opened());
  const size = () => Buffer.byteLength(held.get(DELETED) ?? '');
  /** Of the courses' lessons, fifty that stand together, from the `from`th on. */
  const fifty = (from) => {
    for (const { part, id } of lessons.slice(from, from + MOST)) assert.equal(typeof deleted.remove(part, id), 'function', id);
    const bytes = size();
    assert.equal(deleted.list().length, MOST, `the fifty from ${from} on take ${bytes} bytes and do not all fit`);
    for (let on = opened(); on.deleted.list().length; on = opened()) assert.equal(typeof on.deleted.putBack(on.deleted.list()[0].id), 'object');
    assert.equal(all(opened()), was, `from ${from}`);
    return bytes;
  };
  const sizes = [];
  for (let from = 0; from + MOST <= lessons.length; from += MOST) sizes.push(fifty(from));
  assert.ok(sizes.length > 1, `only ${lessons.length} lessons were found`);
  t.diagnostic(`fifty lessons that ship: ${kb(Math.min(...sizes))} to ${kb(Math.max(...sizes))}, of ${kb(MOST_BYTES)}`);
});
