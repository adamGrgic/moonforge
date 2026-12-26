import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resultProblems } from './results.ts';

const SORTED = { bad: 100, missed: 12, good: 300, stopped: 31 };
const READ = { orders: 400, wrong: 40, unlisted: 36, tokens: 38400, first: { model: 'Estate', colour: 'Green' } };
/** A result with one field less. */
const without = (result: object, field: string) => Object.fromEntries(Object.entries(result).filter(([one]) => one !== field));

test('a result of either form is right, also where a count is none or is its whole', () => {
  for (const one of [
    SORTED,
    READ,
    { bad: 0, missed: 0, good: 0, stopped: 0 },
    { bad: 100, missed: 100, good: 300, stopped: 300 },
    { ...READ, wrong: 0, unlisted: 0, tokens: 0 },
    { ...READ, wrong: 400, unlisted: 0 },
    { ...READ, wrong: 200, unlisted: 200 },
  ])
    assert.deepEqual(resultProblems(one), [], JSON.stringify(one));
});

test('what is no object is no result, and one of neither form is told what the two have', () => {
  for (const [one, is] of [[null, 'null'], [undefined, 'undefined'], [12, '12'], ['12', '"12"'], [[SORTED], 'a list']] as const)
    assert.deepEqual(resultProblems(one), [`The result is ${is}, and should be an object with its counts by name.`]);
  assert.deepEqual(resultProblems({}), ['The result has neither "bad" nor "orders". It has bad, missed, good, stopped, or else orders, wrong, unlisted, tokens, first.']);
});

test('a result has every field of its form and no other', () => {
  for (const field of ['missed', 'good', 'stopped']) assert.deepEqual(resultProblems(without(SORTED, field)), [`The result has no "${field}". It has bad, missed, good, stopped, all of them.`]);
  for (const field of ['wrong', 'unlisted', 'tokens', 'first']) assert.deepEqual(resultProblems(without(READ, field)), [`The result has no "${field}". It has orders, wrong, unlisted, tokens, first, all of them.`]);
  assert.deepEqual(resultProblems({ ...SORTED, seed: 4 }), ['The result has a field "seed", which is none of bad, missed, good, stopped. Leave it out.']);
  assert.deepEqual(resultProblems({ ...READ, bad: 4 }), ['The result has a field "bad", which is none of orders, wrong, unlisted, tokens, first. Leave it out.']);
  assert.equal(resultProblems(JSON.parse('{ "bad": 1, "missed": 0, "good": 1, "stopped": 0, "__proto__": 1 }')).length, 1);
});

test('every count is a whole number, and none is below 0', () => {
  for (const [value, is] of [[1.5, '1.5'], [-1, '-1'], [NaN, 'NaN'], [Infinity, 'Infinity'], [2 ** 60, String(2 ** 60)], ['12', '"12"'], [null, 'null'], [true, 'true'], [[1], 'a list'], [{}, 'an object']] as const) {
    for (const field of ['bad', 'missed', 'good', 'stopped']) assert.deepEqual(resultProblems({ ...SORTED, [field]: value }), [`"${field}" is ${is}, and should be a whole number, 0 or more.`]);
    for (const field of ['orders', 'wrong', 'unlisted', 'tokens']) assert.deepEqual(resultProblems({ ...READ, [field]: value }), [`"${field}" is ${is}, and should be a whole number, 0 or more.`]);
  }
});

test('a reader read one order or more, since the hall divides by them; of bad and good ones there may be none', () => {
  assert.deepEqual(resultProblems({ ...READ, orders: 0, wrong: 0, unlisted: 0, tokens: 0 }), ['"orders" is 0, and should be 1 or more: with no order read there is nothing to measure.']);
  assert.deepEqual(resultProblems({ ...READ, orders: 1, wrong: 1, unlisted: 0 }), []);
  assert.deepEqual(resultProblems({ bad: 0, missed: 0, good: 0, stopped: 0 }), []);
});

test('no part is above its whole', () => {
  assert.deepEqual(resultProblems({ ...SORTED, missed: 101 }), ['"missed" is 101 and "bad" is 100: a part is never above its whole.']);
  assert.deepEqual(resultProblems({ ...SORTED, stopped: 301 }), ['"stopped" is 301 and "good" is 300: a part is never above its whole.']);
  assert.deepEqual(resultProblems({ ...READ, wrong: 401 }), ['"wrong" is 401 and "orders" is 400: a part is never above its whole.']);
  assert.deepEqual(resultProblems({ ...READ, unlisted: 401 }), ['"unlisted" is 401 and "orders" is 400: a part is never above its whole.']);
});

test('wrong and unlisted together are at most the orders', () => {
  assert.deepEqual(resultProblems({ ...READ, wrong: 201, unlisted: 200 }), ['"wrong" and "unlisted" are 401 together and "orders" is 400: an order is misread in one way or the other, and never counted in both.']);
});

test('first has a word for each field, by the name of the field', () => {
  const said = (first: unknown) => resultProblems({ ...READ, first });
  assert.deepEqual(said(['Green']), ['"first" is a list, and should be an object with the word read for each field, by the field\'s name.']);
  assert.deepEqual(said({}), ['"first" is empty, and should have the word read for each field, by the field\'s name.']);
  assert.deepEqual(said({ model: 'Estate', colour: 3 }), ['"first" has 3 for "colour", and should have the word that was read.']);
  assert.deepEqual(said({ colour: ' ' }), ['"first" has " " for "colour", and should have the word that was read.']);
});

test('what a result says is only ever quoted, on one line and not at length', () => {
  const [said] = resultProblems({ ...SORTED, [`<b>\n${'x'.repeat(500)}`]: 1 });
  assert.match(said!, /^The result has a field "\\u003cb\\u003e\\nx+…", which is none of/);
  assert.ok(said!.length < 200);
});
