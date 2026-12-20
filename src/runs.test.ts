import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { differ, MOST, Runs, whatChanged } from './runs.ts';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });

test('a run is noted once for each code, and again for the same code by another engine', () => {
  const kept = store();
  const runs = new Runs(kept);
  runs.note('a', { code: 'one' }, 10);
  runs.note('a', { code: 'one' }, 20);
  runs.note('a', { code: 'one', engine: 'x', took: [1] }, 30);
  runs.note('a', { code: 'one', engine: 'x', took: [2] }, 40);
  runs.note('a', { code: 'one', engine: 'y', took: [3] }, 50);
  runs.note('a', { code: 'two', engine: 'y', took: [4] }, 50);
  assert.deepEqual(new Runs(kept).of('a').map((one) => [one.at, one.code, one.engine, one.took?.[0]]), [[51, 'two', 'y', 4], [50, 'one', 'y', 3], [30, 'one', 'x', 1]]);
  for (let k = 0; k < MOST + 5; k += 1) runs.note('b', { code: `${k}` }, k);
  assert.equal(runs.of('b').length, MOST);
  assert.deepEqual(new Runs(store(new Map([['moonforge.runs.a', '{']]))).of('a'), []);
});

test('what changed is said in a few words', () => {
  assert.equal(whatChanged('a\nraster.layer.blend mode=screen # x', 'a\nraster.layer.blend mode=multiply # x'), 'line 2: mode screen → multiply');
  assert.equal(whatChanged('li t0, 5', 'li t0, 10'), 'line 1: 5 → 10');
  assert.equal(whatChanged('a\nb', 'a\nb\nc\nd'), 'line 3: 2 lines added');
  assert.equal(whatChanged('a\nb\nc', 'a\nc'), 'line 2: 1 line taken out');
  assert.equal(whatChanged('a\nb\nc', 'a\nx\ny\nz'), 'line 2: 3 lines changed');
  assert.equal(whatChanged('a', 'a'), 'the same code');
});

test('two pictures are set against each other dot by dot', () => {
  const dots = (...all: number[]) => new Uint8ClampedArray(all);
  assert.deepEqual(differ(dots(10, 20, 30, 255, 5, 5, 5, 255), dots(10, 20, 30, 255, 5, 15, 5, 255)), { picture: dots(0, 0, 0, 255, 0, 40, 0, 255), share: 0.5, most: 10 });
  assert.equal(differ(dots(9, 9, 9, 0), dots(200, 0, 0, 0)).share, 0, 'what cannot be seen is no difference');
});

test('the code there was before the first change is a run too, and each that worked after it, once it is left alone', async () => {
  const kept = store();
  const bench = new Bench(kept, undefined, { settles: 5 });
  const came = bench.codeOf('loop');
  bench.write('loop', 'li t0, 1');
  bench.write('loop', 'li t0, 12');
  await new Promise((done) => setTimeout(done, 30));
  bench.write('loop', 'l');
  await new Promise((done) => setTimeout(done, 30));
  assert.deepEqual(bench.runs.of('loop').map((one) => one.code), ['li t0, 12', came]);
  assert.deepEqual(new Bench(kept).runs.of('loop').length, 2);
  bench.compare(bench.runs.of('loop')[1]!.at);
  assert.equal(bench.earlier?.code, came);
  bench.open('list');
  assert.equal(bench.earlier, null, 'it is of one file alone');
});
