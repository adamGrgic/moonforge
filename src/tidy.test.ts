import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { Part } from './places.ts';
import { Places, treeIn } from './places.ts';
import { applyTidy, offerOnce, tidyNames, whyOf } from './tidy.ts';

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
