// Every course that ships, arranged in a part of somebody's own as it was when the digests were made, and the app started with it as it
// ships now (docs/decisions/0041): exactly the lessons that came since are offered there, and once put in they stand as the course has them.
// What it says at its end is which courses had any.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { moveIn } from '../src/changing.ts';
import { packsOf, standsOf } from '../src/course/packs.ts';
import { titleOf } from '../src/names.ts';
import { putNew } from '../src/newlessons.ts';
import { GIVEN, Places, treeIn } from '../src/places.ts';
import { HAD } from '../src/progress.ts';
import { SETS, teach } from '../src/tree.ts';
import { packed, partsIn, standsIn } from './courses.mjs';
import { earlierIn } from './earlier.mjs';

const courses = join(import.meta.dirname, '..', 'courses');

test('of every course arranged in a part of one’s own, the lessons that came since the digests are offered, and no other', (t) => {
  standsOf(standsIn([courses]));
  const packs = packsOf(packed(partsIn([courses]), GIVEN, earlierIn([courses])));
  const known = (one) => !!(one.ever ?? one.earlier);
  let had = 0;
  for (const part of packs.flatMap((one) => one.parts)) {
    // The course alone, as it was then: with the lessons the digests name, and none of the folders that came with a second file of it.
    const old = part.lessons.filter(known);
    if (!old.length) continue;
    had += 1;
    const shipping = (lessons) => {
      const pack = [{ id: 'alone', name: 'Alone', parts: [{ id: part.id, name: part.name, lessons }] }];
      SETS[part.id] = lessons;
      teach([], true);
      return pack;
    };
    const held = new Map();
    const kept = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
    const treeOf = (one) => treeIn(kept, one);
    const places = new Places(kept, shipping(old.map(({ group: _, ...one }) => one)), { known: true });
    const own = places.addPart('Mine', 'alone', false);
    assert.equal(typeof moveIn(treeOf, places.partOf(part.id), old.map((one) => `f-${one.id}`), own, null), 'function', part.id);
    assert.equal(typeof places.removePart(part.id), 'function', part.id);
    held.delete(HAD);

    const now = new Places(kept, shipping(part.lessons), { known: true });
    const fresh = part.lessons.filter((one) => !known(one)).map((one) => one.id);
    const tree = JSON.stringify(treeOf(own).all);
    assert.deepEqual(now.newLessons().flatMap((one) => one.lessons.map(({ id }) => id)), fresh, part.id);
    if (!fresh.length) continue;
    t.diagnostic(`${part.id}: ${fresh.length} new beside ${old.length}, ${fresh.join(', ')}`);
    const put = putNew(now, treeOf, own.id);
    assert.equal(typeof put, 'object', part.id);
    const folders = treeOf(own).children(null).filter((one) => one.kind === 'folder');
    assert.deepEqual(folders.map((one) => one.lab), part.lessons.map((one) => one.id), part.id);
    assert.deepEqual(folders.filter((one) => fresh.includes(one.lab)).map((one) => titleOf(one.name)), part.lessons.filter((one) => fresh.includes(one.id)).map((one) => titleOf(one.title)));
    put.back();
    assert.equal(JSON.stringify(treeOf(own).all), tree, part.id);
  }
  assert.ok(had > 20, `only ${had} courses were tried`);
});
