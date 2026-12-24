import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { artifactsOf, contentOf, csvOf, keptName, taken } from './artifacts.ts';
import { Bench } from './bench.ts';
import './engine/tried.ts';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
const ids = (bench: Bench) => artifactsOf(bench).map((one) => `${one.type} ${one.id}`);

test('every file has its outputs, each of a type, and a simulation is one itself', () => {
  const bench = new Bench(store());
  bench.tree.add('simulation', 'ball', null, { text: '<p>' });
  // A step of a lesson is a file of its own, with the outputs of its kind.
  assert.deepEqual(ids(bench).slice(0, 14), ['table loop:registers', 'chart loop:time', 'table loop--2:registers', 'chart loop--2:time', 'table list:registers', 'chart list:time', 'table list--2:registers', 'chart list--2:time', 'table list--3:registers', 'chart list--3:time', 'picture dots:picture', 'picture dots--2:picture', 'picture moon:picture', 'picture moon--2:picture']);
  assert.match(ids(bench)[14]!, /^page /);
  assert.deepEqual(ids(new Bench(store(), 'tried')).slice(0, 2), ['picture tried-layers:picture', 'table tried-layers:steps']);
});

test('what is seen goes with the file that is worked on, and keeps to its type', () => {
  const bench = new Bench(store());
  assert.equal(bench.artifact?.id, 'loop:registers');
  bench.see('loop:time');
  bench.open('list');
  assert.equal(bench.artifact?.id, 'list:time');
  bench.open('dots');
  assert.equal(bench.artifact?.id, 'dots:picture');
  bench.see('loop:registers');
  assert.deepEqual([bench.code?.id, bench.artifact?.id], ['loop', 'loop:registers']);
  bench.see('nothing');
  assert.equal(bench.artifact?.id, 'loop:registers');
});

test('one that is kept is as it was then, under its file, whatever the file becomes', () => {
  const kept = store();
  const bench = new Bench(kept);
  bench.transport.timeline!.seek(17, true);
  const name = keptName(bench, bench.artifact!);
  assert.equal(name, 'loop registers and memory, step 17');
  const made = bench.tree.keep(bench.code!, 'table', name, JSON.stringify(taken(bench, 'registers')));
  bench.see(made.id);
  assert.equal(bench.code?.id, 'loop', 'what is worked on stays');
  bench.write('loop', 'li t5, 1');
  const again = new Bench(kept);
  const content = contentOf(again.codeOf(made.id));
  assert.ok(content?.type === 'table');
  assert.deepEqual(content.rows.map((one) => [one.name, one.value]), [['t0', 0], ['t1', 15]]);
  assert.deepEqual(again.tree.shownIn('f-loop').map((one) => one.id), ['l-loop', 'loop', 'loop--2']);
  assert.deepEqual(again.tree.keptOf(again.tree.get('loop')!).map((one) => one.id), [made.id]);
  // Its file gone, it is there still, where the file was.
  again.tree.remove('loop');
  assert.deepEqual(again.tree.shownIn('f-loop').map((one) => one.id), ['l-loop', 'loop--2', made.id]);
  assert.ok(artifactsOf(again).some((one) => one.id === made.id && one.of === null));
});

test('a table and a chart are written as any other program reads them, and what cannot be read is nothing', () => {
  const bench = new Bench(store());
  bench.transport.timeline!.seek(3, true);
  assert.equal(csvOf(taken(bench, 'time')!), 'Step,t1\n0,0\n1,0\n2,0\n3,5\n');
  assert.equal(csvOf({ type: 'table', columns: [{ key: 'a', name: 'A, b' }], rows: [{ a: 'say "x"' }] }), '"A, b"\n"say ""x"""\n');
  assert.deepEqual([contentOf(''), contentOf('{"type":"picture","image":"javascript:x"}'), contentOf('{"type":"chart"}')], [null, null, null]);
  bench.write('loop', 'ad t0');
  assert.equal(taken(bench, 'registers'), null);
});
