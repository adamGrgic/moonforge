import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { Part } from './places.ts';
import { Places, treeIn } from './places.ts';
import { applyTidy, offerOnce, tidyNames, whyOf } from './tidy.ts';
import { undoSaid } from './undoing.ts';

/** An install from before Assembly's first lessons were parts of their own: its first part, First steps, holds them, kept so where First
 *  steps gave way to its lessons (`series`), as one somebody added to is. */
const earlier = () => new Map([['moonforge.workspaces', JSON.stringify({ at: 'home', all: [{ id: 'home', name: 'Learning', projects: [{ id: 'learning', name: 'Assembly', parts: [{ id: 'first', name: 'First steps' }], last: 'first' }], last: 'learning' }], came: ['apart', 'rfspace', 'series'] })]]);
const store = (held: Map<string, string> = earlier()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
/** A stand-in of a tree an agent made before names were held to one convention: the names are those it gave. */
const before = () => {
  const kept = store();
  const places = new Places(kept);
  const treeOf = (part: Part) => treeIn(kept, part);
  const first = treeOf(places.part);
  for (const at of [0, 1, 2]) first.rename(first.all.filter((one) => one.kind === 'folder')[at]!.id, ['Add up with a loop', 'A list in memory', 'A picture from a few lines'][at]!);
  first.addLesson({ title: '00 · Why assembly exists (revised)', text: 'Why.', files: [{ kind: 'assembly', text: '' }] });
  first.addLesson({ title: '01 · Registers (revised)', text: 'Boxes.', files: [{ kind: 'assembly', text: '' }] });
  first.add('folder', 'my_notes', null);
  places.addPart('BeginnerLessons', places.project.id, false);
  const dsa = places.addProject('Data Structures', { go: false, part: '1 · What things cost' });
  return { kept, places, treeOf, first, dsa };
};

test('a fresh install has nothing to tidy', () => {
  const kept = store(new Map());
  const places = new Places(kept);
  assert.deepEqual(tidyNames(places, (part) => treeIn(kept, part)), []);
  assert.equal(offerOnce(kept, []), false);
});

test('tidy names offers the renames the convention would make, each with where it is and why', () => {
  const { places, treeOf } = before();
  const offered = tidyNames(places, treeOf).map((one) => [one.where, one.was, one.now]);
  assert.deepEqual(offered, [
    ['AI Fundamentals', 'Data Structures', 'Data structures'],
    ['AI Fundamentals › Assembly', 'BeginnerLessons', 'Beginner lessons'],
    ['AI Fundamentals › Assembly › First steps', 'Add up with a loop', '1 · Add up with a loop'],
    ['AI Fundamentals › Assembly › First steps', 'A list in memory', '2 · A list in memory'],
    ['AI Fundamentals › Assembly › First steps', 'A picture from a few lines', '3 · A picture from a few lines'],
    ['AI Fundamentals › Assembly › First steps', '00 · Why assembly exists (revised)', '5 · Why assembly exists'],
    ['AI Fundamentals › Assembly › First steps', '01 · Registers (revised)', '6 · Registers'],
    ['AI Fundamentals › Assembly › First steps', 'my_notes', 'My notes'],
  ]);
  const why = tidyNames(places, treeOf).map(whyOf);
  assert.match(why[1]!, /one word in code style/);
  assert.equal(why[2], 'is numbered by its place among the others');
  assert.match(why[5]!, /says what state it is in/);
});

test('only the renames accepted are made, those left stay as they were typed, and all of it can be put back', () => {
  const { places, treeOf } = before();
  const all = tidyNames(places, treeOf);
  const chosen = all.filter((one) => ['BeginnerLessons', '00 · Why assembly exists (revised)'].includes(one.was));
  const back = applyTidy(places, treeOf, chosen);
  const names = () => [places.project.parts.map((one) => one.name), treeOf(places.part).children(null).filter((one) => one.kind === 'folder').map((one) => one.name)];
  assert.deepEqual(names(), [['First steps', 'Beginner lessons'], ['Add up with a loop', 'A list in memory', 'A picture from a few lines', '4 · The moon on the water', '5 · Why assembly exists', '01 · Registers (revised)', 'my_notes']]);
  assert.equal(places.projects.at(-1)!.name, 'Data Structures', 'what was left is as it was');
  back();
  assert.deepEqual(names(), [['First steps', 'BeginnerLessons'], ['Add up with a loop', 'A list in memory', 'A picture from a few lines', '4 · The moon on the water', '00 · Why assembly exists (revised)', '01 · Registers (revised)', 'my_notes']]);
});

/** What is said of an Undo as `does` is done. */
const saidOf = (does: () => void): string[] => {
  const said: string[] = [];
  const stop = undoSaid.add((one) => said.push(one));
  does();
  stop();
  return said;
};

test('Undo of Tidy names leaves a name given since, and one whose old name another has by now, and puts the others back', () => {
  const { places, treeOf } = before();
  const tree = treeOf(places.part);
  const id = (name: string) => tree.all.find((one) => one.name === name)!.id;
  const [notes, why, registers] = [id('my_notes'), id('00 · Why assembly exists (revised)'), id('01 · Registers (revised)')];
  const back = applyTidy(places, treeOf, tidyNames(places, treeOf));
  treeOf(places.part).rename(notes, 'Things I tried');
  treeOf(places.part).add('folder', '01 · registers (REVISED)', null);
  const said = saidOf(back);
  const name = (of: string) => treeOf(places.part).get(of)!.name;
  assert.deepEqual([name(notes), name(registers), name(why)], ['Things I tried', '6 · Registers', '00 · Why assembly exists (revised)']);
  assert.deepEqual([places.projects.at(-1)!.name, places.project.parts.at(-1)!.name], ['Data Structures', 'BeginnerLessons']);
  assert.deepEqual(said, ['2 names stay as they are: Things I tried, 6 · Registers. Each was changed since, or its old name is taken by now.']);
});

test('Undo of one name alone says why it did nothing: it was named again, its old name is taken, or it is gone', () => {
  const after = (does: (on: ReturnType<typeof before>) => void): string[] => {
    const on = before();
    const back = applyTidy(on.places, on.treeOf, tidyNames(on.places, on.treeOf).filter((one) => one.was === 'BeginnerLessons'));
    does(on);
    return saidOf(back);
  };
  const part = ({ places }: ReturnType<typeof before>) => places.project.parts.at(-1)!;
  assert.deepEqual(after(() => {}), []);
  assert.deepEqual(after((on) => on.places.renamePart('Mine', part(on).id)), ['Mine keeps its name: it was given that one since.']);
  assert.deepEqual(after((on) => void on.places.addPart('beginnerlessons', on.places.project.id, false, 0)), ['Beginner lessons keeps its name: another is called BeginnerLessons by now.']);
  assert.deepEqual(after((on) => void on.places.removePart(part(on).id)), ['Beginner lessons is not there any more, so its name was not put back.']);
});

test('two that took each other’s name by Tidy names both have their old one after Undo', () => {
  const kept = store();
  const places = new Places(kept);
  const treeOf = (part: Part) => treeIn(kept, part);
  const part = places.addPart('Practice', places.project.id, false);
  const ids = ['2 · Loops', '1 · Loops'].map((name) => treeOf(part).add('lesson', name, null, { alone: true }).id);
  const names = () => ids.map((id) => treeOf(part).get(id)!.name);
  const back = applyTidy(places, treeOf, tidyNames(places, treeOf).filter((one) => one.of.kind === 'component' && one.of.part === part.id));
  assert.deepEqual(names(), ['1 · Loops', '2 · Loops']);
  assert.deepEqual([saidOf(back), names()], [[], ['2 · Loops', '1 · Loops']]);
});

test('it is offered once, and never where there is nothing to offer', () => {
  const { kept, places, treeOf } = before();
  const all = tidyNames(places, treeOf);
  assert.equal(offerOnce(kept, all), true);
  assert.equal(offerOnce(kept, all), false);
});

test('no rename gives two things side by side one name', () => {
  const kept = store();
  const places = new Places(kept);
  places.addPart('Proofs', places.project.id, false);
  places.addPart('proofs', places.project.id, false);
  assert.deepEqual(tidyNames(places, (part) => treeIn(kept, part)).map((one) => one.was), []);
});
