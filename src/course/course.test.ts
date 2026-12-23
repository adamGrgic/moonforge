import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wordsOf } from '../colours.ts';
import { SETS } from '../tree.ts';
import { GPU_1, GPU_2 } from './gpu.ts';

const COURSE = [...GPU_1, ...GPU_2];

test('no two lessons of anything that comes with the app have one id, and each file is named apart in its project', () => {
  // A first lesson that is a part of its own, or GPUs' first steps, is the same lesson under the same id, numbered by its place there.
  const ids = new Map<string, string>();
  for (const one of Object.values(SETS).flat()) assert.equal(ids.get(one.id) ?? one.start, one.start, one.id), ids.set(one.id, one.start);
  for (const id of ids.keys()) assert.match(`l-${id}`, /^[a-z0-9-]{1,40}$/);
  for (const part of [GPU_1, GPU_2]) assert.equal(new Set(part.map((one) => one.file)).size, part.length);
});

test('a lesson is short, ends with one thing to try, and is numbered in its part', () => {
  for (const part of [GPU_1, GPU_2]) part.forEach((one, at) => {
    const words = one.lesson.replace(/[`*>#]/g, ' ').split(/\s+/).filter(Boolean).length;
    assert.ok(words <= 150, `${one.id}: ${words} words`);
    assert.match(one.lesson, /\n\n> \*\*Try it\.\*\* [^\n]+$/, one.id);
    assert.ok(one.title.startsWith(`${at + 1} · `), one.title);
    assert.doesNotMatch(one.lesson + one.start, /—|\t/, one.id);
  });
});

test('its code stays in its window, and every line of it can be read for its colours', () => {
  for (const one of COURSE) for (const line of one.start.split('\n')) {
    assert.ok(line.length <= 100, `${one.id}: ${line}`);
    wordsOf(one.kind, line);
  }
});

const plain = (r: number, g: number, b: number) => ({ size: 64, bright: new Float32Array(4096).fill((r + g + b) / 3), rgb: Float32Array.from({ length: 4096 * 3 }, (_, at) => [r, g, b][at % 3]!) });
test('an empty picture is no answer to anything, and is told what to look at', () => {
  for (const one of COURSE) for (const shade of [0, 0.5, 1]) if (one.check) {
    const said = one.check(plain(shade, shade, shade));
    assert.equal(said.right, false, `${one.id} at ${shade}`);
    assert.match(said.says, /^[A-Z0-9].*[.?]$/);
  }
  assert.equal(GPU_1[0]!.check!(plain(0.9, 0.8, 0.1)).right, true);
});
