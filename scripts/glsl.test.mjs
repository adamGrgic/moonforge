import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, dotsOf, shaderOf } from './glsl.mjs';
import { partsIn } from './courses.mjs';
import { givenFor, wholeOf } from '../src/shader.ts';
import { LABS } from '../src/labs.ts';
import { GPU_1, GPU_2 } from '../src/course/gpu.ts';

const colour = (body, p = [0, 0], time = 0) => shaderOf(`vec3 colour(vec2 p) {\n${body}\n}`).colour(p, time);
const refused = (code) => {
  try {
    shaderOf(code);
    return null;
  } catch (error) {
    return error.message;
  }
};

test('it reads what a shader lesson writes, and works out the colour of a dot as a card would', () => {
  assert.deepEqual(colour('return vec3(p, 0.5);', [0.25, -1]), [0.25, 0, 0.5], 'clamped to 0 and 1, as the picture is');
  assert.deepEqual(colour('mat2 turn = mat2(0.0, 1.0, -1.0, 0.0);\nreturn vec3(turn * vec2(1.0, 0.0), 0.0);'), [0, 1, 0], 'a mat2 is given by its columns');
  assert.deepEqual(colour('float s = 0.0;\nfor (int i = 0; i < 10 && s < 0.5; i++) s += 0.25;\nreturn vec3(s);'), [0.5, 0.5, 0.5]);
  assert.deepEqual(colour('vec3 v[3];\nfor (int k = 0; k < 3; k++) v[k] = vec3(float(k) / 2.0);\nreturn vec3(v[1].x, v[2].yz);'), [0.5, 1, 1]);
  assert.deepEqual(colour('vec3 a = vec3(0.1, 0.2, 0.3);\na.zx = vec2(1.0, 0.0);\nreturn a.zyx;'), [1, 0.2, 0]);
  assert.deepEqual(colour('return vec3(mod(-0.25, 1.0), fract(1.75), time > 1.0 ? 1.0 : 0.0);', [0, 0], 2), [0.75, 0.75, 1]);
  assert.ok(Math.abs(colour('return reflect(normalize(vec3(1.0, -1.0, 0.0)), vec3(0.0, 1.0, 0.0));')[1] - Math.SQRT1_2) < 1e-12);
  // A global that is not const is begun again for every dot, as each dot is a thread of its own.
  const seeded = shaderOf('float seed;\nfloat chance() { seed = fract(seed * 7.0 + 0.1); return seed; }\nvec3 colour(vec2 p) { seed = 0.5 + p.x; chance(); return vec3(chance()); }');
  for (const x of [0, 0.25]) assert.ok(Math.abs(seeded.colour([x, 0])[0] - (((((0.5 + x) * 7 + 0.1) % 1) * 7 + 0.1) % 1)) < 1e-9);
});

test('it refuses what a compiler refuses, each in a sentence with its line', () => {
  assert.match(refused('vec3 colour(vec2 p) {\n  float x = 1;\n  return vec3(x);\n}'), /^line 2: x is a float, and is given an int: a whole number such as 2 is written 2\.0 here$/);
  assert.match(refused('vec3 colour(vec2 p) {\n  if (p.x > 0) return vec3(1.0);\n  return vec3(0.0);\n}'), /^line 2: > cannot compare a whole number and a float/);
  assert.match(refused('vec3 colour(vec2 p) { return vec3(p.x % 2.0); }'), /% is for whole numbers: for a float, write mod\(a, b\)/);
  assert.match(refused('vec3 colour(vec2 p) { return vec3(later(p.x)); }\nfloat later(float x) { return x; }'), /nothing is called later here: is it spelled as it was made, and made above where it is used\?/);
  assert.match(refused('float again(float x) { return again(x); }\nvec3 colour(vec2 p) { return vec3(1.0); }'), /nothing is called again here/, 'a function cannot call itself');
  assert.match(refused('vec3 colour(vec2 p) { float half = 0.5; return vec3(half); }'), /half is a word GLSL keeps for itself/);
  assert.match(refused('vec3 colour(vec2 p) { return p.xyz; }'), /a vec2 has no \.xyz/);
  assert.match(refused('vec3 colour(vec2 p) { return p; }'), /gives a vec3, and returns a vec2/);
  assert.match(refused('vec3 colour(vec2 p) { return vec3(size); }'), /nothing is called size here/);
  assert.match(refused('vec3 colour(vec2 p) { return vec3(1.0, 2.0); }'), /vec3\(…\) needs 3 numbers, and is given 2/);
  assert.match(refused('vec3 colour(vec2 p) { const float a = 1.0; a = 2.0; return vec3(a); }'), /this cannot be changed/);
  assert.match(refused('float world(vec3 at) { return 1.0; }'), /There has to be a function called colour that takes a vec2 and gives a vec3/);
  assert.match(refused('vec3 colour(vec2 p) { return vec3(1.0)\n}'), /^line 2: ; is missing before \}/);
});

test('a check of a picture is drawn only at the dots it looks at, the top row first', () => {
  const dots = dotsOf(shaderOf('vec3 colour(vec2 p) { return vec3(p.y > 0.0 ? 1.0 : 0.0); }'), 0, [0, 64 * 64 - 1]);
  assert.deepEqual([dots.bright[0], dots.bright[64 * 64 - 1], dots.bright[100], dots.size], [1, 0, 0, 64]);
});

/** Every shader that ships: Assembly's drawing labs, GPUs' own lessons, and each GLSL program of the courses, their answers too. */
function shipped() {
  const all = [];
  for (const lab of [...LABS, ...GPU_1, ...GPU_2]) for (const one of [lab, ...(lab.steps ?? [])]) if (one.kind === 'shader') all.push([one.id, one.start]);
  for (const { part } of partsIn([new URL('../courses', import.meta.url).pathname]))
    for (const lesson of part.lessons)
      for (const one of [lesson, ...(lesson.steps ?? []), ...(lesson.examples ?? [])])
        if (one.file?.endsWith('.glsl')) all.push([one.id ?? lesson.id, one.start], ...(one.answer ? [[`${one.id ?? lesson.id}, its answer`, one.answer]] : []));
  return all;
}

test('every shader that ships compiles as GLSL reads it, and draws: the labs, GPUs, and every course, answers too', () => {
  const all = shipped();
  assert.ok(all.length > 50, `${all.length} shaders`);
  for (const [id, code] of all) {
    const drawn = shaderOf(givenFor(code) + code);
    for (const p of [[0, 0], [0.5, -0.5], [-0.7, 0.6]]) for (const value of drawn.colour(p, 1.5)) assert.ok(Number.isFinite(value), `${id} at ${p}`);
  }
});

test('a shader that uses size or glow and does not make them is given them as the sliders first stood, and one that makes its own keeps its own', () => {
  const uses = 'vec3 colour(vec2 p) {\n  return vec3(size, glow, 0.0);\n}';
  assert.equal(givenFor(uses), 'const float size = 0.4;\nconst float glow = 0.6;\n');
  assert.deepEqual(shaderOf(givenFor(uses) + uses).colour([0, 0]), [0.4, 0.6, 0], 'it draws as it did with the sliders where they began');
  const own = 'const float size = 0.9;   // its own\nvec3 colour(vec2 p) {\n  return vec3(size, glow, 0.0);\n}';
  assert.equal(givenFor(own), 'const float glow = 0.6;\n');
  assert.deepEqual(shaderOf(givenFor(own) + own).colour([0, 0]), [0.9, 0.6, 0], 'the one it makes wins');
  for (const made of ['float size(vec2 p) { return 1.0; }', 'vec3 colour(vec2 size) { return vec3(0.0); }', 'vec3 colour(vec2 p) { float glow = 0.1; return vec3(glow); }']) assert.doesNotMatch(givenFor(made), /size|glow/, made);
  assert.equal(givenFor('vec3 colour(vec2 p) {\n  // the size of it\n  return vec3(textureSize, p.size);\n}'), '', 'a word in a comment, in a longer word or after a point is not the given');
  const whole = wholeOf(uses);
  assert.ok(whole.indexOf('const float size = 0.4;') < whole.indexOf('#line 1\n'), 'what is given comes before the code, which is still line 1');
  assert.ok(whole.indexOf('#line 1\nvec3 colour(vec2 p) {') > 0);
  assert.equal(wholeOf('vec3 colour(vec2 p) { return vec3(1.0); }').includes('const float'), false);
});

test('one that is read with its own givens is given them as values of their type', () => {
  assert.deepEqual(compile('vec3 colour(vec2 p) { return vec3(level); }', { given: { level: { type: 'float', value: 0.25 } } }).colour([0, 0]), [0.25, 0.25, 0.25]);
});
