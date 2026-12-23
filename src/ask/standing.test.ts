import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Known } from './standing.ts';
import { awayShown, BACK_WITHIN, UNREACHED } from './standing.ts';
import { howOf, lasted, SILENT_AFTER, TAKEN_UP_WITHIN } from './standing.ts';

const T = 1_000_000;
const of = (known: Partial<Known>, now = T) => howOf({ state: 'listening', sign: null, asked: null, doing: false, ...known }, now);

test('one that took the question and went quiet is at work, and is not said to have stopped', () => {
  assert.equal(of({ state: 'listening', asked: T - 500 }), 'picking');
  assert.equal(of({ state: 'working', asked: T - 900_000, sign: T - 890_000 }), 'working');
  assert.equal(of({ state: 'working', asked: T - 5_000, sign: T - 5_000 }), 'working');
  // Seconds after it took it, it is called away: it asks for nothing while it works.
  assert.equal(of({ state: 'away', asked: T - 300_000, sign: T - 299_000 }), 'working');
});

test('only after a long silence is it said that nothing is heard', () => assert.deepEqual([SILENT_AFTER - 1, SILENT_AFTER].map((quiet) => of({ state: 'away', asked: T - quiet - 9, sign: T - quiet })), ['working', 'silent']));

test('a question nobody took up is said to be kept, after a minute and not before', () => {
  const known = { state: 'working' as const, sign: T - 300_000, asked: T };
  assert.equal(of(known, T + TAKEN_UP_WITHIN - 1), 'picking');
  assert.equal(of(known, T + TAKEN_UP_WITHIN), 'kept');
  assert.equal(of({ state: 'away', sign: null, asked: T }, T + TAKEN_UP_WITHIN), 'kept');
});

test('one that has answered rests before it is said to have gone, and one that says what it does is at work whatever it answered', () => {
  assert.deepEqual([of({}), of({ state: 'working' }), of({ state: 'away', sign: T - 20_000 }), of({ state: 'away', sign: T - 70_000 }), of({ state: 'away' })], ['listening', 'resting', 'resting', 'stopped', 'stopped']);
  assert.equal(of({ state: 'working', doing: true }), 'working');
  assert.equal(of({ state: 'away', doing: true }), 'stopped');
});

test('a time is said as somebody would', () => assert.deepEqual([0, 42_900, 60_000, 3_599_000, 3_960_000].map(lasted), ['0 s', '42 s', '1 min', '59 min', '1 h 06 min']));

test('the server away is said quietly while it may be starting again, then with its number, and any other trouble at once', () => {
  assert.equal(awayShown(UNREACHED, 0, 1_000), 'quiet');
  assert.equal(awayShown(UNREACHED, 0, BACK_WITHIN - 1), 'quiet');
  assert.equal(awayShown(UNREACHED, 0, BACK_WITHIN), 'loud');
  assert.equal(awayShown(2001, 0, 1_000), 'loud', 'another number is said at once');
  assert.equal(awayShown(null, 0, 1_000), 'loud');
});
