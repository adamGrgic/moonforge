import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance, compute, planOf, shown } from './compute.ts';
import { readOutput, STOPPED } from './program.ts';

const HEAD = '@group(0) @binding(0) var<storage, read_write> a: array<f32>;\n@compute @workgroup_size(4) fn main() {}\n';
const plan = (more: string) => planOf(HEAD + more);

test('what is in a buffer is written out, as a range, as so many of one, or by chance', () => {
  const of = (said: string) => plan(`//! a = ${said}\n//! run main 1`).fills.get('a');
  assert.deepEqual(of('1 2.5 -3'), [1, 2.5, -3]);
  assert.deepEqual(of('0..4'), [0, 1, 2, 3, 4]);
  assert.deepEqual(of('3 * 7'), [7, 7, 7]);
  assert.deepEqual(of('2 * 0, 5, 1..2'), [0, 0, 5, 1, 2]);
  assert.equal(of('8 random')?.length, 8);
  assert.deepEqual(chance(4), chance(4));
  assert.ok(chance(1000).every((one) => one >= 0 && one < 1));
});

test('a buffer is known by its binding, its kind and how it may be used', () => {
  const { buffers } = planOf('@group(0) @binding(0) var<storage, read> a: array<u32>;\n@group(0) @binding(1) var<storage, read_write> b: array<atomic<i32>, 4>;\n@group(0) @binding(2) var<uniform> round: u32;\n@compute @workgroup_size(1) fn go() {}\n//! a = 1\n//! b = 4 * 0\n//! run go 1');
  assert.deepEqual(buffers.map((one) => [one.name, one.binding, one.of, one.as]), [['a', 0, 'u32', 'read-only-storage'], ['b', 1, 'i32', 'storage'], ['round', 2, 'u32', 'uniform']]);
});

test('runs and pictures are in the order they are written', () => {
  const { runs, shows, timed } = plan('//! a = 16 * 0\n//! run main 4\n//! run main 2 3 times 10\n//! grid a 4 every 5\n//! show a\n//! time');
  assert.deepEqual(runs, [{ entry: 'main', groups: [4, 1, 1], times: 1 }, { entry: 'main', groups: [2, 3, 1], times: 10 }]);
  assert.deepEqual(shows, [{ how: 'grid', name: 'a', wide: 4, every: 5 }, { how: 'show', name: 'a', wide: 0, every: 0 }]);
  assert.equal(timed, true);
});

test('what cannot be followed says its line, and what would do', async () => {
  for (const [more, says] of [
    ['//! run main 1', /^line 1: nothing says what is in a as it begins: write a line such as \/\/! a = 16 \* 0$/],
    ['//! a = x\n//! run main 1', /^line 3: the numbers are written as/],
    ['//! b = 1', /^line 3: there is no buffer called b$/],
    ['//! a = 1\n//! run go 1', /^line 4: there is no entry point called go/],
    ['//! a = 1\n//! jump', /^line 4: after \/\/! stands one of/],
    ['//! a = 1', /^Nothing is run/],
  ] as const) assert.throws(() => plan(more), { message: says });
  const came = await compute(`${HEAD}//! b = 1`, () => assert.fail('the card is not asked'));
  assert.deepEqual([came.stage, came.exit, came.errors], ['build', 1, 'line 3: there is no buffer called b']);
});

test('where there is no card to reach, that is what is said', async () => {
  const came = await compute(`${HEAD}//! a = 1\n//! run main 1`, () => Promise.reject(new Error('No card.')));
  assert.deepEqual([came.stage, came.exit, came.errors], ['run', 1, 'No card.']);
});

test('one that is stopped lets go of the card, and says so', async () => {
  let isGone = false;
  const some = () => ({ destroy: () => {}, buffer: null });
  // A card that takes a program and never ends it.
  const device = { createShaderModule: () => ({ getCompilationInfo: () => Promise.resolve({ messages: [] }) }), pushErrorScope: () => {}, createBuffer: some, queue: { writeBuffer: () => {} }, createBindGroupLayout: some, createBindGroup: some, createPipelineLayout: some, createComputePipelineAsync: () => new Promise(() => {}), destroy: () => void (isGone = true) };
  for (const early of [true, false]) {
    const stop = new AbortController();
    if (early) stop.abort();
    const going = compute(`${HEAD}//! a = 1\n//! run main 1`, () => Promise.resolve({ device, name: 'A card 9' }), stop.signal);
    setTimeout(() => stop.abort(), 10);
    const came = await going;
    assert.deepEqual([came.stopped, came.exit, came.by, isGone], [STOPPED, null, { name: 'A card 9', where: 'card' }, true]);
    isGone = false;
  }
});

test('a buffer is shown as words, and as a picture the output can draw', () => {
  assert.equal(shown({ how: 'show', name: 'a', wide: 0 }, [1, 0.123456789]), 'a: 1 0.12346');
  assert.match(shown({ how: 'show', name: 'a', wide: 0 }, chance(100)), / … 100 in all$/);
  const { drawings } = readOutput(`${shown({ how: 'bars', name: 'a', wide: 0 }, [1, 2])}\n${shown({ how: 'grid', name: 'b', wide: 2 }, [1, 2, 3, NaN])}`);
  assert.deepEqual(drawings.map((one) => one.kind !== 'chart' && one.kind !== 'steps' && one.frames[0]?.rows), [[[1, 2]], [[1, 2], [3, 0]]]);
});
