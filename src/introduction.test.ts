// A part that opens a course, and lessons to read (docs/decisions/0047), with the courses as they ship: where the opening of Linear algebra
// comes for a new person and for whoever has the course, that nothing of theirs changes by it, and when a lesson to read is done.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { packed, partsIn } from '../scripts/courses.mjs';
import { Bench, besideNone, TO_READ } from './bench.ts';
import { moveIn } from './changing.ts';
import { packsOf } from './course/packs.ts';
import { lineOf } from './dropping.ts';
import { noHint } from './driving.ts';
import { makesOn } from './making.ts';
import { nextIn, seriesFaults, seriesOf } from './names.ts';
import { putNew } from './newlessons.ts';
import { doneByReading } from './pageindex.ts';
import type { Part } from './places.ts';
import { GIVEN, keptIn, Places, treeIn } from './places.ts';
import { DONE, doneIn, HAD, markDone, markRight } from './progress.ts';
import { screenOf } from './seen.ts';
import { tidyNames } from './tidy.ts';
import { teach } from './tree.ts';

const NOW = packsOf(packed(partsIn([new URL('../courses', import.meta.url).pathname]), GIVEN));
teach(NOW);
/** The courses of the version before: Linear algebra without its opening. */
const BEFORE = NOW.map((one) => ({ ...one, parts: one.parts.filter((part) => part.id !== 'la0') }));
const VERSION = { known: true };
interface Shelf extends Kept {
  held: Map<string, string>;
}
const store = (held = new Map<string, string>()): Shelf => ({ held, read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
const partsOf = (places: Places): readonly Part[] => places.workspaces.flatMap((one) => one.projects).find((one) => one.id === 'linalg')?.parts ?? [];
const names = (places: Places) => partsOf(places).map((one) => one.name);
const treesOf = (kept: Kept) => (part: Part) => treeIn(kept, part);
/** The bench of a part, as the app opens it. */
const benchOf = (kept: Kept, places: Places, part: string) => new Bench(keptIn(kept, part), places.partOf(part)!.begins, { ships: true });
const FIVE = ['1 · Vectors', '2 · Matrices move vectors', '3 · Solving', '4 · Another point of view', '5 · Where it is used'];
const READ = ['la0-what', 'la0-history', 'la0-now', 'la0-next'];

test('a new person finds Introduction first in Linear algebra, and the five parts after it as they are numbered', () => {
  const kept = store();
  const places = new Places(kept, NOW, VERSION);
  assert.deepEqual(names(places), ['Introduction', ...FIVE]);
  const tree = treeIn(kept, places.partOf('la0')!);
  assert.deepEqual(tree.children(null).filter((one) => one.kind === 'folder').map((one) => one.name), ['1 · What linear algebra is', '2 · Where it came from', '3 · What it does now', '4 · What comes next']);
  assert.deepEqual([...new Set(tree.all.map((one) => one.kind))].sort(), ['conversation', 'folder', 'lesson'], 'no file stands in it');
  for (const id of READ) assert.equal(tree.children(`f-${id}`).length, 1);
});

/** Somebody of the version before with work in Vectors: words of their own in a program, a step right, a lesson done, and it open. */
function worked(more: (places: Places, kept: Shelf) => void = () => {}) {
  const kept = store();
  more(new Places(kept, BEFORE, VERSION), kept);
  const places = new Places(kept, BEFORE, VERSION);
  places.goTo('la1');
  const own = keptIn(kept, 'la1');
  const bench = benchOf(kept, places, 'la1');
  bench.open('la1-vectors');
  bench.write('la1-vectors', '# what I wrote');
  markRight(own, 'la1-vectors');
  markDone(kept, lineOf('la1', 'l-la1-vectors'));
  return { kept, places, was: new Map(kept.held) };
}
/** What of what is kept may differ once the opening came: the list of parts, what is known to ship, and which lessons were given. */
const LISTS = new Set(['moonforge.workspaces', 'moonforge.shipped', HAD]);
const others = (held: ReadonlyMap<string, string>) => [...held].filter(([key]) => !LISTS.has(key) && !key.includes('la0'));

/** The last part of the course put first, as it is kept: the app itself has no way yet to move a part within its project. */
const lastFirst = (_: Places, kept: Shelf) => {
  const all = JSON.parse(kept.read('moonforge.workspaces')!) as { all: { projects: { id: string; parts: unknown[] }[] }[] };
  for (const one of all.all.flatMap((space) => space.projects).filter((each) => each.id === 'linalg')) one.parts.unshift(one.parts.pop());
  kept.write('moonforge.workspaces', JSON.stringify(all));
};
const PEOPLE: Record<string, { more?: (places: Places, kept: Shelf) => void; at: number }> = {
  'who only worked in it': { at: 0 },
  'who renamed a part': { more: (places) => places.renamePart('2 · My matrices', 'la2'), at: 0 },
  'who took the number off a part': { more: (places) => places.renamePart('Solving', 'la3'), at: 0 },
  'who took the number off the first': { more: (places) => places.renamePart('Vectors', 'la1'), at: 0 },
  'who moved a part': { more: lastFirst, at: 0 },
  'who put a part of their own first': { more: (places) => void places.addPart('My notes', 'linalg', false, 0), at: 1 },
};
for (const [who, { more, at }] of Object.entries(PEOPLE))
  test(`somebody ${who} gets Introduction before the first part that ships, marked new, and everything of theirs is letter for letter as it was`, () => {
    const { kept, places, was } = worked(more);
    const had = partsOf(places);
    const now = new Places(kept, NOW, VERSION);
    assert.deepEqual(partsOf(now).map((one) => one.id), [...had.slice(0, at).map((one) => one.id), 'la0', ...had.slice(at).map((one) => one.id)]);
    assert.equal(now.partOf('la0')!.name, 'Introduction');
    assert.equal(now.markOf('part', 'la0'), 'new');
    assert.deepEqual(partsOf(now).filter((one) => one.id !== 'la0'), had, 'every name and its order');
    for (const one of had) assert.equal(now.markOf('part', one.id), places.markOf('part', one.id));
    assert.equal(now.part.id, 'la1', 'the part that was open is open');
    assert.deepEqual(others(kept.held), others(was), 'and all that was kept is as it was');
    const bench = benchOf(kept, now, 'la1');
    assert.deepEqual([bench.code?.id, bench.codeOf('la1-vectors')], ['la1-vectors', '# what I wrote']);
    const again = new Map(kept.held);
    assert.deepEqual(new Places(kept, NOW, VERSION).workspaces, now.workspaces);
    assert.deepEqual(kept.held, again, 'taken up a second time, nothing changes');
  });

test('somebody who deleted the course is not given its opening, nor offered it', () => {
  const kept = store();
  assert.equal(typeof new Places(kept, BEFORE, VERSION).removeProject('linalg'), 'function');
  const now = new Places(kept, NOW, VERSION);
  assert.equal(now.partOf('la0'), null);
  assert.deepEqual(now.newLessons(), []);
});

test('somebody who put its lessons into a part of their own is offered the four there, and nothing is put in unasked', () => {
  const kept = store();
  const places = new Places(kept, BEFORE, VERSION);
  const own = places.addPart('Mine', 'learning', false);
  for (const one of [...partsOf(places)]) {
    const tree = treeIn(kept, one);
    assert.equal(typeof moveIn(treesOf(kept), one, tree.children(null).filter((each) => each.kind === 'folder').map((each) => each.id), own, null), 'function');
  }
  assert.equal(typeof places.removeProject('linalg'), 'function');
  const now = new Places(kept, NOW, VERSION);
  const was = JSON.stringify(treeIn(kept, own).all);
  assert.equal(now.partOf('la0'), null);
  assert.deepEqual(now.newLessons().map((one) => [one.part.id, one.lessons.map(({ id }) => id)]), [[own.id, READ]]);
  assert.equal(JSON.stringify(treeIn(kept, own).all), was);
  const put = putNew(now, treesOf(kept), own.id);
  assert.ok(typeof put === 'object');
  assert.deepEqual(put.lessons.map((one) => one.id), READ);
  put.back();
  assert.equal(JSON.stringify(treeIn(kept, own).all), was);
});

test('any other new part goes to the end as it did, with the number of its place, and the opening is not counted', () => {
  const kept = store();
  const without = (id: string) => NOW.map((one) => ({ ...one, parts: one.parts.filter((part) => part.id !== id) }));
  new Places(kept, without('la2'), VERSION);
  const now = new Places(kept, NOW, VERSION);
  assert.deepEqual(partsOf(now).map((one) => one.id), ['la0', 'la1', 'la3', 'la4', 'la5', 'la2']);
  assert.equal(names(now).at(-1), '5 · Matrices move vectors');
});

test('Tidy names offers nothing in the course, and a part that is added to it is 6', () => {
  const kept = store();
  const places = new Places(kept, NOW, VERSION);
  const tidied = () => tidyNames(places, treesOf(kept)).filter(({ where }) => /Linear algebra/.test(where));
  assert.deepEqual(tidied(), []);
  places.renamePart('2 · My matrices', 'la2');
  assert.deepEqual(tidied(), [], 'also once one of them was renamed');
  assert.equal(nextIn('Proofs', names(places), true), '6 · Proofs');
  makesOn({ places, treeOf: treesOf(kept), made: () => {} }).find((one) => one.name === 'part')!.run({ project: 'linalg', name: 'Proofs' }, { project: 'la1', open: true });
  assert.equal(names(places).at(-1), '6 · Proofs');
});

test('a first part with no number before one numbered 1 is right as it is, and lessons are numbered all through as before', () => {
  const parts = ['Introduction', '1 · A', '2 · B'];
  assert.deepEqual([seriesOf(parts, true), seriesFaults(parts, 1, true)], [parts, []]);
  assert.deepEqual(seriesOf(['Introduction', '1 · A', '4 · B'], true), parts);
  assert.deepEqual(seriesOf(parts), ['1 · Introduction', '2 · A', '3 · B']);
  assert.deepEqual(seriesOf(['A', 'B', '1 · C'], true), ['1 · A', '2 · B', '3 · C']);
  assert.equal(seriesFaults(['A', '3 · B'], 1, true).length, 2, 'nor is one an opening before any other number');
});

/** The opening's bench, with its first lesson open. */
const reading = () => {
  const kept = store();
  const places = new Places(kept, NOW, VERSION);
  places.goTo('la0');
  return { kept, places, bench: benchOf(kept, places, 'la0') };
};

test('the opening opens at its first lesson, which has nothing to run, to check or to be hinted at, and the agent is told so', () => {
  const { bench } = reading();
  assert.equal(bench.lesson?.id, 'l-la0-what');
  assert.deepEqual([bench.toRead, bench.code, bench.lab, bench.judged], [true, null, null, []]);
  assert.match(String(noHint(bench)), /one to read/);
  const said = screenOf(bench, { open: [], chosen: '', where: 'Introduction' });
  assert.match(said, /It is a lesson to read and to play with: it has no code, no exercise and nothing to check\. Make no exercise of it unless they ask for one\./);
  assert.match(TO_READ, /nothing in it to check/);
});

test('a lesson to read is done once its reader goes on, and not by opening it or by going to another', () => {
  const { kept, bench } = reading();
  const line = (id: string) => lineOf('la0', `l-${id}`);
  const done = () => doneIn(kept.read(DONE));
  bench.open('l-la0-now');
  bench.open('l-la0-what');
  assert.equal(done().size, 0);
  assert.equal(doneByReading(bench, kept, line('la0-what')), true);
  assert.deepEqual([...done()], [line('la0-what')]);
  bench.go(1);
  assert.equal(bench.lesson?.id, 'l-la0-history');
  assert.equal(done().size, 1, 'the one it comes to is not done yet');
});

test('on the page of a lesson to read, Run and putting a file back leave the programs of other lessons alone', () => {
  const main = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
  assert.match(main, /if \(paged\(\) && focus\.run\(\)\) return true;\s*if \(paged\(\) && bench\.toRead\) return false;/);
  assert.match(main, /id: 'program\.run', name: 'Run the program', run: \(\) => \{\s*if \(paged\(\) && bench\.toRead\) return say\(/);
  assert.match(main, /if \(!code \|\| \(paged\(\) && bench\.toRead\)\) return say\('There is no code open\.'\);/);
});

test('a lesson with a program is not done by going on from it', () => {
  const kept = store();
  const vectors = benchOf(kept, new Places(kept, NOW, VERSION), 'la1');
  assert.equal(vectors.toRead, false);
  assert.equal(doneByReading(vectors, kept, lineOf('la1', 'l-la1-vectors')), false);
  assert.equal(doneIn(kept.read(DONE)).size, 0);
});

test('the button at the foot and Alt+N are one command, which marks the lesson before it goes on; going back and the index mark nothing', () => {
  const main = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
  assert.match(main, /const go = \(by: number\) => \{\s*if \(by > 0\) readOn\(\);/);
  assert.match(main, /id: 'lab\.next', name: 'Next lesson', run: \(\) => go\(1\)/);
  assert.match(main, /'alt\+n': 'lab\.next'/);
  assert.equal(main.match(/label: 'Next (?:lesson|part)', go: \(\) => app\.run\('lab\.next'\)/g)?.length, 2);
  assert.equal(main.match(/readOn\(\)/g)?.length, 1, 'nothing else says it was read');
  assert.match(readFileSync(new URL('./notebookview.tsx', import.meta.url), 'utf8'), /const on = focus && bench\.toRead \? \(onward\?\.\(\) \?\? null\) : null;/);
});

test('the column beside a lesson to read says nothing, and beside one with programs that has none in focus what it said', () => {
  const kept = store();
  assert.equal(besideNone(reading().bench), null);
  assert.equal(besideNone(benchOf(kept, new Places(kept, NOW, VERSION), 'la1')), 'Nothing in this lesson runs. What a piece of code comes to is shown here, beside it.');
  const view = readFileSync(new URL('./pageview.tsx', import.meta.url), 'utf8');
  assert.match(view, /const none = besideNone\(bench\);[\s\S]*if \(!now \|\| !shown\) body = none && <p class="mf-none">\{none\}<\/p>;/);
  assert.doesNotMatch(view, /Nothing in this lesson runs/);
});
