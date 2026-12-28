// Every real lesson of the courses, put in a part of somebody's own as each version the history has of it had it, and brought up to what
// ships now (docs/decisions/0040). It is the one test that asks git, for the versions themselves: the app has only their digests. Where
// there is no history, as in a copy of the files alone, it is skipped. What it says at its end is how many lessons it tried.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { moveIn, partsFrom } from '../src/changing.ts';
import { packsOf, standsOf } from '../src/course/packs.ts';
import { shippedAs, stepShippedAs } from '../src/earlier.ts';
import { titleOf } from '../src/names.ts';
import { GIVEN, keptIn, Places, treeIn } from '../src/places.ts';
import { SETS, teach } from '../src/tree.ts';
import { packed, partOf, partsIn, standsIn } from './courses.mjs';
import { earlierIn, versionsIn } from './earlier.mjs';

const top = join(import.meta.dirname, '..');
const courses = join(top, 'courses');

test('every lesson of the courses, put in a part of one’s own in any version it had, comes to what ships now, where it was put', { skip: !existsSync(join(top, '.git')) && 'there is no history here' }, async (t) => {
  standsOf(standsIn([courses]));
  const app = Object.keys(SETS);
  /** These parts are the courses that ship, and no other. */
  const shipping = (parts) => {
    for (const key of Object.keys(SETS)) if (!app.includes(key)) delete SETS[key];
    for (const part of parts) SETS[part.id] = part.lessons;
    teach([], true);
  };
  const digests = earlierIn([courses]);
  /** Whether the digests know a lesson as it is, or it ships no longer and is not asked for. */
  const known = (one) => {
    const ever = digests[one.id];
    return ever ? (shippedAs(ever.words, one.lesson) && shippedAs(ever.code, one.start) && (one.steps ?? []).every((step) => stepShippedAs(ever, step.id.slice(one.id.length + 2), step.start))) : !now.has(one.id);
  };
  const files = partsIn([courses]);
  const packs = packsOf(packed(files, GIVEN, digests));
  const parts = packs.flatMap((one) => one.parts);
  const lessons = parts.flatMap((part) => part.lessons);
  const now = new Map(lessons.map((one) => [one.id, one]));
  const turned = new Map(lessons.filter((one) => one.was).map((one) => [one.was, one]));
  const steps = (one) => (one.steps ?? []).map((step) => [step.id, step.file, step.start]);

  const tried = new Map();
  const wrong = [];
  const count = { versions: 0, newer: 0, moved: 0, older: 0, turned: 0, gone: 0 };
  // The files as they are come last: what is changed and not committed yet is a version too.
  for (const [name, read] of [...(await versionsIn('courses')).map(([name, text]) => [name, partOf(text, name)]), ...files.map((one) => [one.file, one])]) {
    // Each file as a project of its own, whichever that one joined.
    const { joins: _, in: __, ...alone } = read;
    const then = packsOf(packed([alone]));
    const [part] = then[0].parts;
    count.versions += 1;
    const held = new Map();
    let writes = 0;
    const kept = { read: (key) => held.get(key) ?? null, write: (key, value) => ((writes += 1), void held.set(key, value)), lasting: true };
    const treeOf = (one) => treeIn(kept, one);
    shipping([part]);
    const places = new Places(kept, then, { known: true });
    const [from, project] = [places.partOf(part.id), places.ownerOf(part.id).id];
    const own = places.addPart('Mine', project, false);
    // Every third lesson is made a part of its own, and the rest stand in one.
    const folders = (of) => part.lessons.filter((_, at) => of(at % 3 === 0)).map((one) => `f-${one.id}`);
    for (const did of [partsFrom(places, treeOf, from, folders((third) => third), project), ...(part.lessons.length > 1 ? [moveIn(treeOf, from, folders((third) => !third), own, null)] : [])]) assert.equal(typeof did, 'function', `${name}: ${did}`);
    const owns = places.ownerOf(part.id).parts.filter((one) => one.begins === 'empty');
    // Moved by an app that wrote down nothing of what was taken of them. A version newer than the digests was only ever moved by one that
    // does, for they are not made again as lessons change.
    if (part.lessons.every(known)) for (const one of owns) keptIn(kept, one.id).write('moonforge.taken', '');
    else count.newer += 1;
    const order = (one) => treeOf(one).all.filter((each) => each.kind === 'lesson').map((each) => each.lab);
    const stood = owns.map(order);

    shipping(parts);
    const given = packs.map((one) => ({ ...one, parts: one.parts.filter((each) => each.id === part.id || each.was?.includes(part.id)) })).filter((one) => one.parts.length);
    const start = () => new Places(kept, given, { known: true });
    const after = start();
    for (const [at, one] of owns.entries()) {
      assert.equal(after.partOf(one.id)?.name, one.name, `${name}: a part keeps its name`);
      assert.deepEqual(order(one), stood[at].map((id) => (now.has(id) ? id : (turned.get(id)?.id ?? id))), `${name}: each lesson once, where it stood`);
    }
    for (const was of part.lessons) {
      const one = now.get(was.id) ?? turned.get(was.id);
      if (!one) {
        count.gone += 1;
        continue;
      }
      count.moved += 1;
      if (one.id !== was.id) count.turned += 1;
      else if (was.lesson !== one.lesson || was.start !== one.start || JSON.stringify(steps(was)) !== JSON.stringify(steps(one))) count.older += 1;
      const tree = owns.map(treeOf).find((each) => each.get(`l-${one.id}`));
      const folder = tree.get(`f-${one.id}`);
      const not = [
        ...(tree.words(`l-${one.id}`) === one.lesson ? [] : ['its words']),
        ...(tree.words(one.id) === one.start ? [] : ['its code']),
        // A lesson to read has no file, and none may stand in the tree for it.
        ...((one.kind === 'lesson' ? tree.get(one.id) === null : tree.get(one.id).name === one.file) ? [] : ['its file’s name']),
        ...(JSON.stringify(tree.all.filter((each) => each.id.startsWith(`${one.id}--`)).map((each) => [each.id, each.name, tree.words(each.id)]).sort()) === JSON.stringify(steps(one).sort()) ? [] : ['its steps']),
        ...(!folder || titleOf(folder.name) === titleOf(one.title) ? [] : ['its title']),
        ...(one.id === was.id && tree.markOf(folder ?? tree.get(`l-${one.id}`)) ? ['a mark'] : []),
      ];
      tried.set(was.id, (tried.get(was.id) ?? true) && !not.length);
      if (not.length) wrong.push(`${was.id} of ${name}, version ${count.versions}: ${not.join(', ')}`);
    }
    writes = 0;
    start();
    if (writes) wrong.push(`${name}, version ${count.versions}: the second start wrote ${writes} times`);
  }
  shipping([]);
  t.diagnostic(`${count.versions} versions of the courses' files, ${count.newer} of them newer than the digests. ${tried.size} lessons put ${count.moved} times, ${count.older} of them older than what ships and ${count.turned} turned since; ${count.gone} times one that ships no longer. ${[...tried.values()].filter(Boolean).length} lessons are right in every version`);
  assert.deepEqual(wrong, []);
  assert.deepEqual(lessons.filter((one) => !tried.has(one.id)).map((one) => one.id), [], 'every lesson that ships was tried');
});
