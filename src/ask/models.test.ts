import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modelsOf, readable, stated } from './models.ts';

test('an id reads as its family and its version joined with dots, a date after it left out', () => {
  const cases: [string, string | null][] = [
    ['maker-swift-5-5', 'Swift 5.5'],
    ['maker-swift-5-5-20261101', 'Swift 5.5'],
    ['maker-swift-4', 'Swift 4'],
    ['swift-2.1', 'Swift 2.1'],
    ['swift', 'Swift'],
    ['maker-swift', 'Swift'],
    ['5-5', null],
  ];
  for (const [id, said] of cases) assert.equal(readable(id), said, id);
});

test('a note gives the name and version it states, and the rest of it is its description', () => {
  assert.deepEqual(stated('Swift 5.5 · Quick and light'), { name: 'Swift 5.5', about: 'Quick and light' });
  assert.deepEqual(stated('Use the usual model (currently Deep 5.5) · Best for most work'), { name: 'Deep 5.5', about: 'Use the usual model · Best for most work' });
  assert.equal(stated('Fast, for small things'), null);
  assert.equal(stated(undefined), null);
});

const offers = [
  { id: 'default', name: 'Default', note: 'Use the usual model (currently Deep 5.5) · Best for most work', default: true },
  { id: 'deep', name: 'Deep', note: 'Deep 5.5 · For the hardest work' },
  { id: 'swift', name: 'Swift', note: 'Swift 4.5 · Quick' },
  { id: 'tiny', name: 'Tiny', note: 'For small things' },
];

test('the list leaves out the default entry, names each with its version, and marks the one the default stands for', () => {
  const { list } = modelsOf({ models: offers });
  assert.deepEqual(list.map((one) => [one.name, one.about, one.chosen, one.isDefault]), [
    ['Deep 5.5', 'For the hardest work', true, true],
    ['Swift 4.5', 'Quick', false, false],
    ['Tiny', 'For small things', false, false],
  ]);
});

test('the line shows the name alone: what was reported exactly, else the one chosen, else the one the default stands for', () => {
  assert.equal(modelsOf({ models: offers }).line, 'Deep 5.5', 'before any report, by the default note, with no "(default)"');
  assert.equal(modelsOf({ models: offers, reported: 'maker-deep-5-5-20261101' }).line, 'Deep 5.5');
  assert.equal(modelsOf({ models: offers, chosen: 'swift' }).line, 'Swift 4.5', 'chosen, and not yet run on');
  assert.equal(modelsOf({ models: offers, chosen: 'swift', reported: 'maker-swift-4-5' }).line, 'Swift 4.5');
  assert.equal(modelsOf({ models: offers, chosen: 'swift' }).list.find((one) => one.chosen)?.name, 'Swift 4.5');
});

test('what the program reports it ran on is what is shown and checked, where it differs from what was chosen or the note names', () => {
  const after = modelsOf({ models: offers, chosen: 'deep', reported: 'maker-swift-4-5' });
  assert.deepEqual([after.line, after.list.find((one) => one.chosen)?.name, after.list.find((one) => one.isDefault)?.name], ['Swift 4.5', 'Swift 4.5', 'Deep 5.5'], 'the report over the choice and the note');
  const since = modelsOf({ models: offers, chosen: 'deep', reported: 'maker-swift-4-5' }, true);
  assert.deepEqual([since.line, since.list.find((one) => one.chosen)?.name], ['Deep 5.5', 'Deep 5.5'], 'a choice made since its last report, till it reports again');
});

test('a default whose note says none stands for what was reported, and with nothing known there is no name to show', () => {
  const quiet = offers.map((one) => (one.id === 'default' ? { ...one, note: 'The usual one' } : one));
  assert.equal(modelsOf({ models: quiet }).line, null);
  const ran = modelsOf({ models: quiet, reported: 'maker-swift-4-5' });
  assert.deepEqual([ran.line, ran.list.find((one) => one.isDefault)?.name, ran.list.find((one) => one.chosen)?.name], ['Swift 4.5', 'Swift 4.5', 'Swift 4.5']);
  assert.equal(modelsOf({}).line, null);
  assert.equal(modelsOf({ model: 'Default' }).line, null, 'never a word that is no model');
});
