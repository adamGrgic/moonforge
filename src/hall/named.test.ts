import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bracedIn, bracesOf, named, namesUsed } from './named.ts';
import type { HallFile } from './file.ts';
import { CAR, ROLES } from './small.ts';

const put = (words: string, file = CAR) => named(words, file, ROLES);

test('braces stand for a word of the factory, an area, a step of one, or the station an area works at', () => {
  assert.equal(put('Every {product} of the {products}, by a {worker}.'), 'Every car of the cars, by a line worker.');
  assert.equal(put('{inspect}: {inspect.judge}.'), 'Quality gate: Fault finding.');
  const at = CAR.line.find((one) => one.id === CAR.areas['arm']!.at)!.name;
  assert.equal(put('At the {arm.at}.'), `At the ${at}.`);
});

test('where a word of the factory and an area have one id, the word is meant', () => {
  assert.equal(put('{orders} come in, and {orders.read} reads them.'), 'work orders come in, and Order reading reads them.');
});

test('code keeps its braces, in a block and in backticks, and so does what is no name of a factory', () => {
  for (const words of ['`{product}` stays', '``a {product} b``', '```python\nprint({product})\n```', '{}', '{nobody}', '{inspect.nothing}', '{inspect.at}', '{constructor}', '{__proto__}']) assert.equal(put(words), words);
  assert.equal(put('`{product}` is a {product}, and `{products}` are {products}'), '`{product}` is a car, and `{products}` are cars');
  assert.deepEqual(bracedIn('A {product}, `{fault}`, {nobody} and {product} again.\n```\n{order}\n```'), ['product', 'nobody']);
});

test('a name is put in letter for letter: a mark in it draws nothing, and in a plain line it stands as it is', () => {
  const file = { ...CAR, words: { ...CAR.words, product: 'a*b* [c](d)' } } as HallFile;
  assert.equal(put('{product}', file), 'a\\*b\\* \\[c\\]\\(d\\)');
  assert.equal(named('{product}', file, ROLES, true), 'a*b* [c](d)');
});

test('the names there may be are the same in every factory, and those some words use are told with what they stand for', () => {
  const all = bracesOf(ROLES);
  for (const one of ['product', 'orders', 'inspect', 'inspect.judge', 'arm.at', 'compute.batch']) assert.ok(all.includes(one), one);
  assert.equal(new Set(all).size, all.length);
  assert.ok(!all.includes('inspect.at') && !all.includes('roles'));
  assert.deepEqual(namesUsed('{inspect} and {product} and {nobody}', CAR, ROLES), [['inspect', 'Quality gate'], ['product', 'car']]);
});
