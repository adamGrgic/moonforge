// When the line over a shader's picture says that the code was changed: a real bench and a real Picture, put together as main.tsx does on
// the page, with a graphics device that only says whether a code can be drawn.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { Picture } from './shader.ts';

const store = (): Kept => {
  const held = new Map<string, string>();
  return { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
};
const colour = (says: string) => `vec3 colour(vec2 p) { return vec3(${says}); }`;
const [FIRST, SECOND, BROKEN] = [colour('0.1'), colour('0.2'), 'broken'];

/** A shader that is open on the page and drawn. */
const onPage = async () => {
  const bench = new Bench(store());
  const one = bench.tree.add('shader', 'mine.glsl', null, { text: FIRST });
  const other = bench.tree.add('shader', 'other.glsl', null, { text: colour('0.3') });
  bench.open(one.id);
  const picture = new Picture('', () => ({ moving: false }), (problems, code) => {
    bench.shaderProblems = problems;
    bench.tried(code, problems);
  });
  /** What the device waits for before it answers; nothing, until a test holds it up. */
  const waits = { for: Promise.resolve() };
  const prepare = async ({ glsl }: { glsl: string }) => {
    await waits.for;
    if (glsl.includes(BROKEN)) throw new Error("ERROR: 0:1: 'broken' : syntax error");
  };
  Object.assign(picture, { device: { prepare } });
  bench.onWritten = (id) => void (id === bench.shader?.id && bench.stale.add(id));
  const draw = () => picture.write(bench.codeOf(bench.shader!.id));
  const type = (text: string) => (bench.write(one.id, text), bench.onWritten(one.id, text));
  await draw();
  return { bench, id: one.id, other: other.id, picture, draw, type, waits, says: () => bench.stale.has(one.id) };
};

test('a shader that is written in is marked as changed until it is drawn from its code as it is', async () => {
  const { type, draw, says } = await onPage();
  assert.equal(says(), false);
  type(SECOND);
  assert.equal(says(), true, 'changed and not drawn');
  await draw();
  assert.equal(says(), false, 'drawn');
});

test('after Undo the picture is drawn again and the line over it is gone', async () => {
  const { bench, id, type, draw, says } = await onPage();
  type(SECOND);
  await draw();
  type(BROKEN);
  assert.equal(says(), true);
  assert.equal(bench.takeBack(id, SECOND, BROKEN).written, true);
  await draw();
  assert.deepEqual([bench.codeOf(id), says()], [SECOND, false]);
});

test('where the code Undo brought back cannot be drawn, the last picture stays and so does the line', async () => {
  const { bench, id, type, draw, says } = await onPage();
  type(BROKEN);
  await draw();
  assert.deepEqual([says(), bench.shaderProblems.length], [true, 1], 'run and not drawn, the picture is of before');
  type(SECOND);
  await draw();
  assert.equal(says(), false);
  bench.takeBack(id, BROKEN, SECOND);
  await draw();
  assert.deepEqual([bench.codeOf(id), says()], [BROKEN, true], 'also where it was not marked before');
});

test('a code written while the one before it was being drawn keeps its mark', async () => {
  const { bench, id, type, draw, says, waits } = await onPage();
  let go = () => {};
  waits.for = new Promise((done) => (go = done));
  type(SECOND);
  const drawing = draw();
  type(colour('0.9'));
  go();
  await drawing;
  assert.deepEqual([bench.codeOf(id), says()], [colour('0.9'), true]);
});

test('a shader gone to is drawn from its code, and one that was never drawn is not said to have changed', async () => {
  const { bench, id, other, type, draw, says } = await onPage();
  type(SECOND);
  bench.write(other, BROKEN);
  bench.open(other);
  await draw();
  assert.deepEqual([bench.stale.has(other), says()], [false, true], 'the picture that stands is another’s');
  bench.open(id);
  await draw();
  assert.equal(says(), false, 'come back to, it is drawn as it is');
});

test('a shader with nothing left in it has no picture of its own, and the old one that stands is marked', async () => {
  const { type, draw, says } = await onPage();
  type('');
  await draw();
  assert.equal(says(), true);
});

test('the page has the picture tell the bench of every drawing, and takes the mark out nowhere else', () => {
  const main = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
  assert.match(main, /new Picture\([^;]*\(problems, code\) => \{\s*bench\.shaderProblems = problems;\s*bench\.tried\(code, problems\);/);
  assert.doesNotMatch(main, /stale\.delete/);
});
