// A new lesson of a course that somebody arranged themselves is offered in the part of their own that holds most of it, and goes in only at
// a press (docs/decisions/0041). The courses and the parts here are the tests' own, made with the moves the app makes them with.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { changesOn, moveIn } from './changing.ts';
import type { Pack, Taught } from './course/packs.ts';
import { packsOf } from './course/packs.ts';
import { dropIn, lineOf } from './dropping.ts';
import type { Earlier } from './earlier.ts';
import { digestOf } from './earlier.ts';
import { projectsSaid } from './making.ts';
import { newLine, putNew } from './newlessons.ts';
import type { Part } from './places.ts';
import { keptIn, Places, treeIn } from './places.ts';
import { DONE, HAD, isProgress, LEFT } from './progress.ts';
import { indexNodes, projectNodes, shownLines } from './projectlines.ts';
import type { Tree } from './tree.ts';
import { SETS, teach } from './tree.ts';

interface Shelf extends Kept {
  held: Map<string, string>;
}
const store = (held = new Map<string, string>()): Shelf => ({ held, read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
interface Said {
  id: string;
  title: string;
  lesson: string;
  file: string;
  start: string;
  tests: string;
  was?: string;
  ever?: Earlier;
}
/** A course's lessons, one for each letter, in the order it ships them. `old` are those the digests name. */
const course = (part: string, letters: string, old = ''): Said[] =>
  [...letters].map((one, at) => {
    const lesson = `Words of ${one}.\n\n\`\`\`file\n${one}.py\n\`\`\``;
    const made = { id: `${part}-${one}`, title: `${at + 1} · Lesson ${one}`, lesson, file: `${one}.py`, start: `# ${one}`, tests: 'check()' };
    return old.includes(one) ? { ...made, ever: { titles: [`Lesson ${one}`], files: [made.file], words: [digestOf(lesson)], code: [digestOf(made.start)], steps: {}, names: [] } } : made;
  });
const ships = (part: string, lessons: readonly Said[]): Pack[] => {
  const packs = packsOf([{ id: `${part}c`, name: 'Course', parts: [{ id: part, name: '1 · Numbers', lessons }] }]);
  SETS[part] = packs[0]!.parts[0]!.lessons as Taught[];
  teach([], true);
  return packs;
};
const starts = (kept: Kept, packs: Pack[]) => new Places(kept, packs, { known: true });
const treesOf = (kept: Kept) => (part: Part): Tree => treeIn(kept, part);
const f = (part: string, letters: string) => [...letters].map((one) => `f-${part}-${one}`);
const did = <T,>(came: T | string): T => (typeof came === 'string' ? assert.fail(came) : came);
/** What was offered or given, as an app before this kept it: not at all. */
const before = (kept: Shelf) => (kept.held.delete(HAD), kept.held.delete(LEFT));
/** What is offered, each course's lessons by their letters: `part: asked/left`. */
const offers = (places: Places) => places.newLessons().map((one) => `${one.part.name}: ${one.lessons.map(({ id }) => id.at(-1)).join('')}/${one.left.map(({ id }) => id.at(-1)).join('')}`);
const names = (tree: Tree, from: string | null = null) => tree.children(from).filter((one) => one.kind === 'folder').map((one) => one.name);

/** Somebody who moved the four lessons of a course to a part of their own and deleted the part it came in, with an app before this. */
const arranged = (id: string, { letters = 'abcd' }: { letters?: string } = {}) => {
  const kept = store();
  const places = starts(kept, ships(id, course(id, letters)));
  const own = places.addPart('Mine', places.ownerOf(id).id, false);
  did(moveIn(treesOf(kept), places.partOf(id)!, f(id, letters), own, null));
  did(places.removePart(id));
  before(kept);
  return { kept, places, own, tree: () => treeIn(kept, own) };
};
const lines = (kept: Kept, places: Places) => shownLines(projectNodes(places, treesOf(kept)), { has: () => true } as unknown as Set<string>);

test('the new lessons of a course in a part of one’s own are offered in one line at its end, and until the press nothing else of the tree changes, also after two starts', () => {
  const { kept, own, tree } = arranged('na');
  const was = [lines(kept, starts(kept, ships('na', course('na', 'abcd', 'abcd')))), JSON.stringify(tree().all)] as const;
  for (const start of [1, 2]) {
    const places = starts(kept, ships('na', course('na', 'abcdefghi', 'abcd')));
    assert.deepEqual(offers(places), ['Mine: efghi/'], `start ${start}`);
    const now = lines(kept, places);
    assert.deepEqual(now.filter((one) => !one.includes('new lesson')), was[0]);
    assert.equal(now.filter((one) => one.trim() === '5 new lessons in Numbers').length, 1);
    assert.equal(JSON.stringify(tree().all), was[1]);
    const part = projectNodes(places, treesOf(kept)).flatMap((one) => one.children ?? []).find((one) => one.id === lineOf(own.id))!;
    assert.equal(part.children!.at(-1)!.id, newLine(own.id, 'na'), 'it is the last line of the part');
  }
  const kept2 = [...kept.held];
  starts({ ...kept, write: (key) => assert.fail(`it wrote ${key}`) }, ships('na', course('na', 'abcdefghi', 'abcd')));
  assert.deepEqual([...kept.held], kept2, 'a later start writes nothing');
});

test('one new lesson is said as one', () => {
  const { kept } = arranged('nb');
  assert.ok(lines(kept, starts(kept, ships('nb', course('nb', 'abcde', 'abcd')))).some((one) => one.trim() === '1 new lesson in Numbers'));
});

test('Put them in puts each after the lesson of the course before it, numbered, marked new and followed; Undo has the line there again', () => {
  const { kept, own, tree } = arranged('nc');
  const packs = ships('nc', [...course('nc', 'ab', 'ab'), ...course('nc', 'xcdy', 'cd')]);
  const places = starts(kept, packs);
  const was = [JSON.stringify(tree().all), lines(kept, places)];
  assert.deepEqual(offers(places), ['Mine: xy/']);
  const back = did(putNew(places, treesOf(kept), own.id)).back;
  assert.deepEqual(names(tree()), ['1 · Lesson a', '2 · Lesson b', '3 · Lesson x', '4 · Lesson c', '5 · Lesson d', '6 · Lesson y']);
  assert.deepEqual(tree().all.filter((one) => tree().markOf(one) === 'new').map((one) => one.id), ['f-nc-x', 'f-nc-y']);
  assert.equal(tree().words('nc-x'), '# x');
  assert.deepEqual(offers(places), []);
  back();
  assert.deepEqual([JSON.stringify(tree().all), lines(kept, places)], was);
  assert.deepEqual(offers(starts(kept, packs)), ['Mine: xy/'], 'also after a start');
  did(putNew(places, treesOf(kept), own.id));
  const next = course('nc', 'xcdy', 'cd').map((one) => ({ ...one, start: `${one.start} mended` }));
  assert.deepEqual(offers(starts(kept, ships('nc', [...course('nc', 'ab', 'ab'), ...next]))), []);
  assert.equal(tree().words('nc-y'), '# y mended', 'it is brought up to what ships from then on');
});

test('a name the person gave keeps its number as they typed it, and lessons with no number stay without one', () => {
  const { kept, own, tree } = arranged('nd');
  tree().rename('f-nd-c', '3 · My own name');
  const places = starts(kept, ships('nd', [...course('nd', 'ab', 'ab'), ...course('nd', 'xcd', 'cd')]));
  did(putNew(places, treesOf(kept), own.id));
  assert.deepEqual(names(tree()), ['1 · Lesson a', '2 · Lesson b', '3 · Lesson x', '3 · My own name', '4 · Lesson d']);

  const plain = arranged('ne', { letters: 'ab' });
  for (const one of ['a', 'b']) plain.tree().rename(`f-ne-${one}`, `Lesson ${one}`);
  did(putNew(starts(plain.kept, ships('ne', course('ne', 'abc', 'ab'))), treesOf(plain.kept), plain.own.id));
  assert.deepEqual(names(plain.tree()), ['Lesson a', 'Lesson b', 'Lesson c']);
});

test('one with none of the course before it goes last, and those in a folder stay in that folder', () => {
  const { kept, own, tree } = arranged('nf', { letters: 'bc' });
  const folder = tree().add('folder', 'Kept here', null);
  const own2 = tree();
  for (const [at, one] of f('nf', 'bc').entries()) assert.equal(own2.move(one, folder.id, at), undefined);
  const places = starts(kept, ships('nf', course('nf', 'abcd', 'bc')));
  did(putNew(places, treesOf(kept), own.id));
  assert.deepEqual(names(tree(), folder.id).map((one) => one.at(-1)), ['b', 'c', 'd', 'a']);
  assert.deepEqual(names(tree()), ['Kept here']);
});

test('where the folder a course’s lessons ship in was moved whole, those of another folder come in their own beside it, and Undo takes it out', () => {
  const grouped = (letters: string, old = '') => course('nt', letters, old).map((one) => ({ ...one, group: 'abc'.includes(one.id.at(-1)!) ? { id: 'ntone', name: '1 · Whole' } : { id: 'nttwo', name: '2 · With a point' } }));
  const kept = store();
  const places = starts(kept, ships('nt', grouped('ab')));
  const own = places.addPart('Mine', places.ownerOf('nt').id, false);
  did(moveIn(treesOf(kept), places.partOf('nt')!, 'g-ntone', own, null));
  did(places.removePart('nt'));
  before(kept);
  const tree = () => treeIn(kept, own);
  const now = starts(kept, ships('nt', grouped('abcde', 'ab')));
  const was = JSON.stringify(tree().all);
  assert.deepEqual(offers(now), ['Mine: cde/']);
  const { back } = did(putNew(now, treesOf(kept), own.id));
  assert.deepEqual(names(tree()), ['1 · Whole', '2 · With a point']);
  assert.deepEqual([names(tree(), 'g-ntone'), names(tree(), 'g-nttwo')], [['1 · Lesson a', '2 · Lesson b', '3 · Lesson c'], ['1 · Lesson d', '2 · Lesson e']]);
  back();
  assert.equal(JSON.stringify(tree().all), was);
  // Part of the course once put in, its folder is there for the rest.
  did(putNew(now, treesOf(kept), own.id, ['nt-e']));
  did(putNew(now, treesOf(kept), own.id));
  assert.deepEqual(names(tree(), 'g-nttwo'), ['1 · Lesson d', '2 · Lesson e']);
});

test('after Not now the line is gone, also after a start; they are still had from the part, and one that ships later is offered alone', () => {
  const { kept, own, tree } = arranged('ng');
  const packs = () => ships('ng', course('ng', 'abcdef', 'abcd'));
  const places = starts(kept, packs());
  places.settleNew(['ng-e', 'ng-f'], 'left');
  for (const now of [places, starts(kept, packs())]) {
    assert.deepEqual(offers(now), ['Mine: /ef']);
    assert.ok(!lines(kept, now).some((one) => one.includes('new lesson')));
  }
  const later = starts(kept, ships('ng', course('ng', 'abcdefg', 'abcd')));
  assert.deepEqual(offers(later), ['Mine: g/ef']);
  assert.ok(lines(kept, later).some((one) => one.trim() === '1 new lesson in Numbers'));
  const { back } = did(putNew(later, treesOf(kept), own.id, ['ng-e', 'ng-f']));
  assert.equal(names(tree()).length, 6);
  back();
  assert.deepEqual(offers(later), ['Mine: g/ef'], 'Undo leaves them left, and not asked of again');
});

test('one they took away is never offered: named by the digests, given since then by a part that is gone, or put in here and taken out', () => {
  // By the digests: e shipped before they were made, and stands nowhere.
  const old = arranged('nh');
  assert.deepEqual(offers(starts(old.kept, ships('nh', course('nh', 'abcdef', 'abcde')))), ['Mine: f/']);

  // A course no digest names: what the part it came in had taken says what they were given, also once that part is gone.
  const kept = store();
  const first = starts(kept, ships('ni', course('ni', 'abcd')));
  const own = first.addPart('Mine', first.ownerOf('ni').id, false);
  did(moveIn(treesOf(kept), first.partOf('ni')!, f('ni', 'abc'), own, null));
  assert.equal(typeof treeIn(kept, first.partOf('ni')!).remove('f-ni-d'), 'object');
  did(first.removePart('ni'));
  before(kept);
  const places = starts(kept, ships('ni', course('ni', 'abcde')));
  assert.deepEqual(offers(places), ['Mine: e/']);

  // Put in, and taken out by them since.
  did(putNew(places, treesOf(kept), own.id));
  assert.equal(typeof treeIn(kept, own).remove('f-ni-e'), 'object');
  assert.deepEqual([offers(places), offers(starts(kept, ships('ni', course('ni', 'abcde'))))], [[], []]);
});

test('a course that came with this app, and a lesson of it they then took away: it is not offered, and what ships after it is', () => {
  const kept = store();
  const first = starts(kept, ships('nj', course('nj', 'abc')));
  const own = first.addPart('Mine', first.ownerOf('nj').id, false);
  did(moveIn(treesOf(kept), first.partOf('nj')!, f('nj', 'ab'), own, null));
  did(first.removePart('nj'));
  // Nothing else says it: only what this app wrote down as it started.
  kept.held.delete('moonforge.p.nj.taken');
  assert.deepEqual(offers(starts(kept, ships('nj', course('nj', 'abc')))), []);
  assert.deepEqual(offers(starts(kept, ships('nj', course('nj', 'abcd')))), ['Mine: d/']);
});

test('where nothing says what they were given of a course, nothing that ships that day is offered', () => {
  const { kept } = arranged('nk');
  kept.held.delete('moonforge.p.nk.taken');
  assert.deepEqual(offers(starts(kept, ships('nk', course('nk', 'abcde')))), []);
  assert.deepEqual(offers(starts(kept, ships('nk', course('nk', 'abcdef')))), ['Mine: f/']);
});

test('one that took the place of a lesson they took away, or left, is that lesson still', () => {
  const { kept } = arranged('nl');
  starts(kept, ships('nl', course('nl', 'abcdef', 'abcde'))).settleNew(['nl-f'], 'left');
  const turned = [...course('nl', 'abcd', 'abcd'), ...course('nl', 'yz').map((one) => ({ ...one, was: one.id === 'nl-y' ? 'nl-e' : 'nl-f' }))];
  assert.deepEqual(offers(starts(kept, ships('nl', turned))), ['Mine: /z']);
});

test('spread over two parts, they are offered once, where most of the course stands; with none of it left, nowhere', () => {
  const { kept, places, own } = arranged('nm');
  const other = places.addPart('Other', places.ownerOf(own.id).id, false);
  did(moveIn(treesOf(kept), own, f('nm', 'bcd'), other, null));
  const now = () => starts(kept, ships('nm', course('nm', 'abcdef', 'abcd')));
  assert.deepEqual(offers(now()), ['Other: ef/']);
  for (const [part, letters] of [[own, 'a'], [other, 'bcd']] as const) for (const one of f('nm', letters)) treeIn(kept, part).remove(one);
  assert.deepEqual(offers(now()), []);
});

test('where the part that ships is still there new lessons come to it as before, and nothing is offered', () => {
  const kept = store();
  const places = starts(kept, ships('nn', course('nn', 'abcd')));
  const own = places.addPart('Mine', places.ownerOf('nn').id, false);
  did(moveIn(treesOf(kept), places.partOf('nn')!, f('nn', 'abc'), own, null));
  before(kept);
  const now = starts(kept, ships('nn', course('nn', 'abcdef', 'abcd')));
  assert.deepEqual(offers(now), []);
  assert.deepEqual(names(treeIn(kept, now.partOf('nn')!)).map((one) => one.at(-1)), ['d', 'e', 'f']);
});

test('answered in one window, the line goes in the other', () => {
  const { kept, own } = arranged('no');
  const packs = ships('no', course('no', 'abcdef', 'abcd'));
  const [one, two] = [starts(kept, packs), starts(kept, packs)];
  assert.deepEqual([offers(one), offers(two)], [['Mine: ef/'], ['Mine: ef/']]);
  const { back } = did(putNew(one, treesOf(kept), own.id));
  assert.deepEqual(offers(two), []);
  assert.equal(typeof putNew(two, treesOf(kept), own.id), 'string', 'the other says that there is nothing to put in');
  back();
  two.settleNew(['no-e', 'no-f'], 'left');
  assert.deepEqual(offers(one), ['Mine: /ef']);
  assert.ok(isProgress(HAD) && isProgress(LEFT), 'the two lists are compared and heard as the others are');
});

test('beside the page the line has no mark and counts in none: a part whose lessons are done is done, and one lesson is still its part', () => {
  for (const [id, letters] of [['np', 'ab'], ['nq', 'a']] as const) {
    const { kept, own } = arranged(id, { letters });
    const index = (places: Places) => {
      places.goTo(own.id);
      const done = new Set([...letters].map((one) => lineOf(own.id, `l-${id}-${one}`)));
      kept.write(DONE, JSON.stringify([...done]));
      return indexNodes(places, treesOf(kept), { opened: { lesson: null, under: [], all: [] }, progress: { done, now: null, reading: null }, level: 'project', open: () => false, right: () => new Set() }).find((one) => one.id === lineOf(own.id))!;
    };
    const was = index(starts(kept, ships(id, course(id, letters, letters))));
    const now = index(starts(kept, ships(id, course(id, `${letters}z`, letters))));
    const last = now.children!.at(-1)!;
    assert.deepEqual([last.name, last.mark, last.state], ['1 new lesson in Numbers', undefined, undefined]);
    assert.equal(now.state, 'done');
    assert.deepEqual({ ...now, children: now.children!.slice(0, -1) }, { ...was, children: was.children ?? [] });
  }
});

test('the line is not dragged, and nothing is dropped on it', () => {
  const { kept, own } = arranged('nr');
  const places = starts(kept, ships('nr', course('nr', 'abcde', 'abcd')));
  const line = newLine(own.id, 'nr');
  for (const [lines, parent] of [[[line], lineOf(own.id)], [[lineOf(own.id, 'f-nr-a')], line]] as const) assert.match(String(dropIn(places, treesOf(kept), lines, parent, 0, projectNodes(places, treesOf(kept)))), /new lessons/);
});

test('the agent is told what is offered, and does both by an act: put in with a way back, or left', async () => {
  const { kept, own, tree } = arranged('ns');
  const places = starts(kept, ships('ns', course('ns', 'abcdef', 'abcd')));
  const treeOf = treesOf(kept);
  const no = () => Promise.resolve(false);
  const backs: (() => void)[] = [];
  const parts: string[] = [];
  const act = (free: boolean) => changesOn({ places, treeOf, bench: new Bench(keptIn(kept, places.part.id), places.part.begins), ask: { sure: () => Promise.resolve(true), change: no }, free: () => free, undone: () => {}, made: () => {}, tidy: () => Promise.resolve(null), putIn: (_, back, part) => (backs.push(back), void parts.push(part)) }).find((one) => one.name === 'offer')!;
  const run = (given: Record<string, unknown>, free = true) => act(free).run({ act: 'offer', ...given }, { project: own.id, open: true });
  assert.match(projectsSaid(places, treeOf), /Mine \(part id \w+\).*2 new lessons in Numbers are offered there: Lesson e, Lesson f/);
  assert.match(String(run({})), /take=true/);
  assert.match((run({ take: true }) as { done: string }).done, /Lesson e.*Lesson f/);
  assert.equal(names(tree()).length, 6);
  assert.deepEqual(parts, [own.id], 'told with the part they are in, whose line the keyboard is on after Undo');
  backs[0]!();
  assert.equal(names(tree()).length, 4);
  // Where they are still to be had is said by the act and by the list in the same words, which do not end on the menu's ellipsis.
  assert.equal((run({ take: false }) as { done: string }).done, 'They are not offered again: Lesson e, Lesson f. They are still to be had under New lessons… in the menu of Mine.');
  assert.match(readFileSync(new URL('./newlessonsview.tsx', import.meta.url), 'utf8'), /'they are'\} still to be had under New lessons… in the menu of \{into\}\.\n/);
  assert.deepEqual(offers(places), ['Mine: /ef']);
  assert.match(projectsSaid(places, treeOf), /chose Not now/);
  // Where the person is to be asked first, they are.
  const asked = run({ take: true }, false) as { asked: string; then: Promise<unknown> };
  assert.equal(names(tree()).length, 4);
  await asked.then;
  assert.equal(names(tree()).length, 6);
  assert.match(String(run({ take: true })), /no new lessons/);
});
