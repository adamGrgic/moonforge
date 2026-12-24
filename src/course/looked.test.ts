import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Dots } from '../labs.ts';
import { dotAt, dotsWanted, lookedCheck, lookedOf, timesOf } from './looked.ts';
import { packsOf } from './packs.ts';

/** A picture drawn by a colour for each place, as a check is given it: 64 dots square, the top row first. */
const drawn = (colour: (x: number, y: number) => [number, number, number]): Dots => {
  const size = 64;
  const rgb = new Float32Array(size * size * 3);
  const bright = Float32Array.from({ length: size * size }, (_, at) => {
    const [r, g, b] = colour(((at % size) + 0.5) / size * 2 - 1, 1 - (Math.floor(at / size) + 0.5) / size * 2);
    rgb.set([r, g, b], at * 3);
    return (r + g + b) / 3;
  });
  return { size, bright, rgb };
};
const once = (dots: Dots) => new Map([[0, dots]]);
// Lit on the right half, dark on the left, and red at the very top.
const halves = drawn((x, y) => (y > 0.8 ? [1, 0.2, 0.2] : x > 0 ? [0.8, 0.8, 0.8] : [0.02, 0.02, 0.02]));

test('a place is read with what it shows there: lit, dark, a colour, a brightness, or brighter or darker than another place', () => {
  const looked = lookedOf(['at 0.5 0 lit', 'at -0.5 0 time 2 dark: In shadow.', 'at 0 0.9 colour 1 0.2 0.2 within 0.05', 'at 0.5 0 above 0.7', 'at -0.5 0 below 0.05', 'at 0.5 0 brighter than -0.5 0', 'at -0.5 0 darker than 0.5 0']);
  assert.deepEqual(looked.map((one) => one.wanted), [
    { kind: 'above', than: 0.25 },
    { kind: 'below', than: 0.1 },
    { kind: 'colour', rgb: [1, 0.2, 0.2], within: 0.05 },
    { kind: 'above', than: 0.7 },
    { kind: 'below', than: 0.05 },
    { kind: 'brighter', x: -0.5, y: 0 },
    { kind: 'darker', x: 0.5, y: 0 },
  ]);
  assert.deepEqual([looked[1]!.time, looked[1]!.says, looked[0]!.says], [2, 'In shadow.', undefined]);
  assert.deepEqual(timesOf(looked), [0, 2]);
  assert.throws(() => lookedOf(['the middle is lit']), /is no place: write it as "at 0.3 -0.8 dark"/);
  assert.throws(() => lookedOf(['at 0 0 shiny']), /does not say what is there/);
});

test('a place falls on the dot a check reads, the top row first, and each time is drawn only at the dots it looks at', () => {
  assert.deepEqual([dotAt(64, -1, 1), dotAt(64, 0.999, -0.999), dotAt(64, 0, 0)], [0, 64 * 64 - 1, 32 * 64 + 32]);
  const wanted = dotsWanted(lookedOf(['at 0 0 lit', 'at 0 0 time 1 brighter than 0.5 0.5']));
  assert.deepEqual([...wanted.keys()], [0, 1]);
  assert.deepEqual([...wanted.get(1)!], [dotAt(64, 0, 0), dotAt(64, 0.5, 0.5)]);
});

test('a check is right where every place shows what it should, and else says the first that does not, in its own words where it has them', () => {
  const check = lookedCheck(lookedOf(['at 0.5 0 lit', 'at -0.5 0 dark: The left half should be in shadow.', 'at 0 0.9 colour 1 0.2 0.2']), 'Both halves.');
  assert.deepEqual(check(once(halves)), { right: true, says: 'Both halves.', markdown: true });
  const flipped = drawn((x) => (x < 0 ? [0.8, 0.8, 0.8] : [0.02, 0.02, 0.02]));
  assert.deepEqual(check(once(flipped)), { right: false, says: 'At (0.5, 0) the picture should be lit, and it is 0.02.' });
  const allLit = drawn((_, y) => (y > 0.8 ? [1, 0.2, 0.2] : [0.8, 0.8, 0.8]));
  assert.deepEqual(check(once(allLit)), { right: false, says: 'The left half should be in shadow.', markdown: true });
  const pink = drawn((x, y) => (y > 0.8 ? [1, 0.5, 0.5] : x > 0 ? [0.8, 0.8, 0.8] : [0.02, 0.02, 0.02]));
  assert.match(check(once(pink)).says, /^At \(0, 0\.9\) the colour should be about 1, 0\.2, 0\.2, and it is 1\.00, 0\.50, 0\.50\.$/);
});

test('a place may be held against another of the same picture, and a picture at another time is looked at then', () => {
  const brighter = lookedCheck(lookedOf(['at 0.5 0 brighter than -0.5 0']));
  assert.equal(brighter(once(halves)).right, true);
  assert.match(brighter(once(drawn(() => [0.5, 0.5, 0.5]))).says, /should be brighter than at \(−0\.5, 0\), and it is 0\.50 there against 0\.50/);
  const later = lookedCheck(lookedOf(['at 0.5 0 lit', 'at 0.5 0 time 2 dark']));
  assert.match(later(once(halves)).says, /There is no picture at 2 seconds/);
  assert.equal(later(new Map([[0, halves], [2, drawn(() => [0, 0, 0])]])).right, true);
  assert.match(later(new Map([[0, halves], [2, halves]])).says, /^At \(0\.5, 0\) at 2 seconds the picture should be dark/);
});

test('a course shader with an expect of places is given a check and the times it looks at; one with none, or one that cannot be read, has none', () => {
  const lesson = (expect?: string[]) => ({ id: 'sh1-glow', title: '1 · Glow', lesson: '> **Try it.** Glow.', file: 'glow.glsl', start: 'vec3 colour(vec2 p) { return vec3(0.0); }', ...(expect ? { expect, done: 'It glows.' } : {}) });
  const [pack] = packsOf([{ id: 'sh', name: 'Shaders', parts: [{ id: 'sh1', name: '1 · One', lessons: [lesson(['at 0.5 0 lit', 'at -0.5 0 time 3 dark']), lesson(), lesson(['the middle glows'])] }] }]);
  const [checked, open, unread] = pack!.parts[0]!.lessons as { kind: string; check?: (dots: Dots, at?: ReadonlyMap<number, Dots>) => { right: boolean; says: string }; times?: number[] }[];
  assert.equal(checked!.kind, 'shader');
  assert.deepEqual(checked!.times, [0, 3]);
  assert.deepEqual(checked!.check!(halves, new Map([[0, halves], [3, halves]])), { right: true, says: 'It glows.', markdown: true });
  assert.equal(checked!.check!(drawn(() => [0, 0, 0])).right, false, 'given only the first picture, it looks at that');
  assert.deepEqual([open!.check, unread!.check], [undefined, undefined]);
});
