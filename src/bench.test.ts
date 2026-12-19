import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { LABS } from './labs.ts';
import type { AssemblyLab, ShaderLab } from './labs.ts';
import { mistakes } from './shader.ts';
import { assemble, runOf } from './riscv.ts';

function store(): Kept {
  const held = new Map<string, string>();
  return { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
}
const [loop, list, dots] = LABS as [AssemblyLab, AssemblyLab, ShaderLab];
const checked = (lab: AssemblyLab, code: string) => lab.check(runOf(assemble(code).program!).at(-1)!);

test('a lab as it comes is not answered yet, and its answer is right', () => {
  assert.equal(checked(loop, loop.start).right, false);
  assert.equal(checked(loop, loop.start.replace('t0, 5', 't0, 10')).right, true);
  assert.equal(checked(list, list.start).right, false);
  assert.equal(checked(list, list.start.replace('5, 7', '5, 7, 30')).right, false);
  assert.equal(checked(list, list.start.replace('5, 7', '5, 7, 30').replace('t1, 4', 't1, 5')).right, true);
});

test('the sun on the right is the answer, in the middle and on the left is not', () => {
  const picture = (x: number, y: number) => ({ size: 64, bright: Float32Array.from({ length: 4096 }, (_, at) => (Math.hypot(((at % 64) + 0.5) / 32 - 1 - x, 1 - (Math.floor(at / 64) + 0.5) / 32 - y) < 0.4 ? 0.7 : 0.1)) });
  assert.deepEqual([picture(0.5, 0), picture(0, 0), picture(-0.5, 0), picture(0.5, 0.5)].map((one) => dots.check(one).right), [true, false, false, false]);
  assert.equal(dots.check({ size: 64, bright: new Float32Array(4096) }).right, false);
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
  const { transport, ...bench } = new Bench(store());
  const run = new Bench(store());
  assert.equal(bench.at, 0);
  run.transport.back!();
  assert.equal(run.at, 0);
  run.transport.timeline!.seek(99, true);
  assert.equal(run.at, 17);
  run.transport.step();
  assert.equal(run.at, 17);
  run.transport.back!();
  assert.equal(run.at, 16);
  assert.equal(transport.playing(), false);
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
  assert.deepEqual([bench.code, bench.assembly, bench.shader, bench.program?.instructions.length], [null, null, null, 0]);
  assert.ok(typeof taken !== 'string');
  bench.tree.putBack(taken);
  assert.deepEqual([bench.code?.id, bench.steps], ['loop', 17]);
});
