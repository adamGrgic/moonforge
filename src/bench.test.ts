import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { Shared } from './shared.ts';
import { Bench } from './bench.ts';
import { LABS } from './labs.ts';
import type { AssemblyLab, ShaderLab } from './labs.ts';
import { mistakes } from './shader.ts';
import { assemble, runOf } from './riscv.ts';

function store(): Kept {
  const held = new Map<string, string>();
  return { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
}
const [loop, list, dots, moon] = LABS as [AssemblyLab, AssemblyLab, ShaderLab, ShaderLab];
const checked = (lab: AssemblyLab, code: string) => lab.check(runOf(assemble(code).program!).at(-1)!);

test('a lab as it comes is not answered yet, and its answer is right', () => {
  assert.equal(checked(loop, loop.start).right, false);
  assert.equal(checked(loop, loop.start.replace('t0, 5', 't0, 10')).right, true);
  assert.equal(checked(list, list.start).right, false);
  assert.equal(checked(list, list.start.replace('5, 7', '5, 7, 30')).right, false);
  assert.equal(checked(list, list.start.replace('5, 7', '5, 7, 30').replace('t1, 4', 't1, 5')).right, true);
});

test('the sun on the right is the answer, in the middle and on the left is not', () => {
  const picture = (x: number, y: number) => ({ size: 64, bright: Float32Array.from({ length: 4096 }, (_, at) => (Math.hypot(((at % 64) + 0.5) / 32 - 1 - x, 1 - (Math.floor(at / 64) + 0.5) / 32 - y) < 0.4 ? 0.7 : 0.1)), rgb: new Float32Array(4096 * 3) });
  assert.deepEqual([picture(0.5, 0), picture(0, 0), picture(-0.5, 0), picture(0.5, 0.5)].map((one) => dots.check!(one).right), [true, false, false, false]);
  assert.equal(dots.check!({ size: 64, bright: new Float32Array(4096), rgb: new Float32Array(4096 * 3) }).right, false);
});

test('a crescent moon is the answer, with its reflection; the whole moon, a ring, a straight cut and no moon are not', () => {
  // A night as the moon's lesson draws it at its beginning: a moon in the sky, and a broken road of light in the sea.
  const night = (lit: (x: number, y: number) => boolean, sea = true) => ({
    size: 64,
    bright: Float32Array.from({ length: 4096 }, (_, at) => {
      const [x, y] = [((at % 64) + 0.5) / 32 - 1, 1 - (Math.floor(at / 64) + 0.5) / 32];
      if (y > -0.15) return lit(x, y) ? 0.9 : 0.1;
      return sea && Math.abs(x) < 0.2 && y < -0.4 && Math.sin(y * 40) > 0 ? 0.5 : 0.05;
    }),
    rgb: new Float32Array(4096 * 3),
  });
  const far = (x: number, y: number, [a, b] = [0, 0.3]) => Math.hypot(x - a, y - b);
  const whole = (x: number, y: number) => far(x, y) < 0.22;
  const crescent = (x: number, y: number) => whole(x, y) && far(x, y, [0.1, 0.35]) > 0.22;
  const ring = (x: number, y: number) => whole(x, y) && far(x, y) > 0.15;
  const half = (x: number, y: number) => whole(x, y) && x < 0;
  const said = [night(whole), night(crescent), night(ring), night(half), night(() => false), night(crescent, false)].map((one) => moon.check!(one));
  assert.deepEqual(said.map((one) => one.right), [false, true, false, false, false, false]);
  assert.deepEqual(said.map((one) => /whole|crescent: one|hole|straight|no moon|none in the sea/.exec(one.says)?.[0]), ['whole', 'crescent: one', 'hole', 'straight', 'no moon', 'none in the sea']);
});

test('the code is there the next time, and as it came when that is asked', () => {
  const kept = store();
  const bench = new Bench(kept);
  bench.write('loop', 'li t0, 1');
  assert.equal(new Bench(kept).codeOf('loop'), 'li t0, 1');
  bench.write('loop', bench.tree.came('loop'));
  assert.equal(bench.codeOf('loop'), loop.start);
});

test('it goes on and back a step, never past either end', () => {
  const run = new Bench(store());
  assert.equal(run.at, 0);
  run.transport.back!();
  assert.equal(run.at, 0);
  run.transport.timeline!.seek(99, true);
  assert.equal(run.at, 17);
  run.transport.step();
  assert.equal(run.at, 17);
  run.transport.back!();
  assert.equal(run.at, 16);
  assert.equal(run.transport.playing(), false);
});

test('a program with a mistake has nothing to run, and the last lab is open the next time', () => {
  const kept = store();
  const bench = new Bench(kept);
  bench.write('loop', 'ad t0, t0, t0');
  assert.equal(bench.steps, 0);
  assert.equal(bench.problems.length, 1);
  bench.checkProgram();
  assert.equal(bench.answer!.right, false);
  bench.go(1);
  assert.equal(new Bench(kept).lab, list);
  assert.equal(new Bench(kept).code?.id, 'list');
});

test('with a simulation or a kept output opened over it, the file that was worked on is open behind it the next time', () => {
  for (const kind of ['simulation', 'artifact'] as const) {
    const kept = store();
    const bench = new Bench(kept);
    bench.open('l-list');
    const over = kind === 'artifact' ? bench.tree.keep(bench.code!, 'chart', 'Counting down', '{}') : bench.tree.add('simulation', 'Bouncing ball', null, { text: '<p>' });
    bench.open(over.id);
    assert.deepEqual([bench.chosen, bench.code?.id], [over.id, 'list']);
    const again = new Bench(kept);
    assert.deepEqual([again.chosen, again.code?.id, again.assembly?.id, again.lesson?.id, again.steps], [over.id, 'list', 'list', 'l-list', 23], kind);
  }
  // Gone since, it gives way to the first there is, as before.
  const kept = store();
  const bench = new Bench(kept);
  bench.open('l-list');
  bench.open(bench.tree.add('simulation', 'Bouncing ball', null, { text: '<p>' }).id);
  bench.tree.remove('f-list');
  assert.equal(new Bench(kept).code?.id, 'loop');
});

test("a compiler's words are said on the learner's line", () => {
  const code = 'vec3 colour(vec2 p) {\n  return vec3(siz);\n}\n';
  assert.deepEqual(mistakes("ERROR: 0:2: 'siz' : undeclared identifier\n", code), [{ line: 2, says: 'Nothing is called siz here. Is it spelled as it was made?' }]);
  assert.equal(mistakes("ERROR: 0:100002: '' : syntax error", code)[0]!.line, 3);
});

test('what is shown follows what is opened in the tree: a lesson brings its code, and code its lesson', () => {
  const bench = new Bench(store());
  bench.open('l-list');
  assert.deepEqual([bench.chosen, bench.assembly?.id, bench.lesson?.id, bench.steps], ['l-list', 'list', 'l-list', 23]);
  bench.open('dots');
  assert.deepEqual([bench.code?.kind, bench.assembly?.id, bench.lesson?.id], ['shader', 'list', 'l-dots']);
  bench.open('f-loop');
  assert.equal(bench.chosen, 'dots');
  bench.go(-1);
  assert.equal(bench.code?.id, 'list');
});

test('a file of one’s own runs with no lesson, and the register it ends on is drawn', () => {
  const bench = new Bench(store());
  const mine = bench.tree.add('assembly', 'mine', null, { text: 'li t0, 2\nadd a0, t0, t0' });
  bench.open(mine.id);
  assert.deepEqual([bench.lab, bench.lesson, bench.watch, bench.steps], [null, null, 'a0', 2]);
  bench.checkProgram();
  assert.equal(bench.answer, null);
});

test('what is deleted while it is open gives way to the next, and an empty project shows nothing', () => {
  const bench = new Bench(store());
  const taken = bench.tree.remove('f-loop');
  assert.deepEqual([bench.code?.id, bench.steps], ['list', 23]);
  bench.tree.remove('f-list');
  bench.tree.remove('f-dots');
  bench.tree.remove('f-moon');
  assert.deepEqual([bench.code, bench.assembly, bench.shader, bench.program?.instructions.length], [null, null, null, 0]);
  assert.ok(typeof taken !== 'string');
  bench.tree.putBack(taken);
  assert.deepEqual([bench.code?.id, bench.steps], ['loop', 17]);
});

test('two windows of a project share what is written and where we are, and neither is told of its own', () => {
  const held = new Map<string, string>();
  const heard = new Map<number, Set<(key: string, value: string) => void>>();
  const window = (me: number): Shared => {
    heard.set(me, new Set());
    return {
      read: (key) => held.get(key) ?? null,
      write: (key, value) => {
        if (held.get(key) === value) return;
        held.set(key, value);
        for (const [who, all] of heard) if (who !== me) for (const one of all) one(key, value);
      },
      lasting: true,
      listen: (one) => (heard.get(me)!.add(one), () => heard.get(me)!.delete(one)),
    };
  };
  const whole = new Bench(window(1));
  whole.transport.timeline!.seek(5, true);
  const apart = new Bench(window(2), undefined, { follows: true });
  assert.equal(apart.at, 5);
  whole.transport.step();
  assert.equal(apart.at, 6);
  whole.write('loop', 'li t0, 1');
  assert.deepEqual([apart.steps, apart.at], [1, 1]);
  apart.write('loop', 'li t0, 1\nli t0, 2');
  assert.equal(whole.steps, 2);
  whole.open('list');
  assert.equal(apart.code?.id, 'list');
  apart.open('dots');
  assert.equal(whole.code?.id, 'list', 'a whole window stays with the file it has open');
});
