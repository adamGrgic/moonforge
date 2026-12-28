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
  bench.onWritten = (id) => void (bench.shaderWritten(id) && picture.write(bench.codeOf(id)));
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

test('written back to exactly what is drawn, by Undo or by hand, a shader is not changed', async () => {
  const { bench, type, says } = await onPage();
  type(SECOND);
  assert.equal(says(), true);
  type(FIRST);
  assert.equal(says(), false, 'at once, with nothing drawn again');
  type(BROKEN);
  type(FIRST);
  assert.deepEqual([says(), bench.shaderProblems], [false, []]);
});

test('run and then undone to the text of before, a shader is changed, and is not once it is back to what was run', async () => {
  const { type, draw, says } = await onPage();
  type(SECOND);
  await draw();
  type(FIRST);
  assert.equal(says(), true, 'the picture is of the second');
  type(SECOND);
  assert.equal(says(), false);
});

test('undone to a text that could not be drawn, the line stays; from there back to what is drawn, the line and what was wrong go', async () => {
  const { bench, type, draw, says } = await onPage();
  type(BROKEN);
  await draw();
  type(SECOND);
  type(BROKEN);
  assert.equal(says(), true, 'what was tried last is not what is drawn');
  type(FIRST);
  assert.deepEqual([says(), bench.shaderProblems], [false, []]);
});

test('a code run and taken back while it is being drawn leaves no old picture that is not called so', async () => {
  const { type, draw, says, picture, waits } = await onPage();
  let go = () => {};
  waits.for = new Promise((done) => (go = done));
  type(SECOND);
  const drawing = draw();
  type(FIRST);
  go();
  await drawing;
  await new Promise((done) => setTimeout(done));
  assert.equal(says(), false);
  assert.ok((picture as unknown as { good: { glsl: string } }).good.glsl.includes(FIRST), 'the picture is of what is written');
});

test('of two shaders each is held to what was drawn of itself, also where one has the text drawn of the other', async () => {
  const { bench, other, type, draw, says } = await onPage();
  type(SECOND);
  bench.open(other);
  await draw();
  const write = (one: string, text: string) => (bench.write(one, text), bench.onWritten(one, text));
  write(other, FIRST);
  assert.deepEqual([bench.stale.has(other), says()], [true, true], 'that text was drawn of the first shader, and not of this one');
  write(other, colour('0.3'));
  assert.deepEqual([bench.stale.has(other), says()], [false, true]);
});

test('the page has the picture tell the bench of every drawing, and takes the mark out nowhere else', () => {
  const main = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
  assert.match(main, /new Picture\([^;]*\(problems, code\) => \{\s*bench\.shaderProblems = problems;\s*bench\.tried\(code, problems\);/);
  assert.doesNotMatch(main, /stale\.(delete|add)/);
  assert.match(main, /if \(bench\.shaderWritten\(id\)\) void picture\.write\(bench\.codeOf\(id\)\);/);
});
