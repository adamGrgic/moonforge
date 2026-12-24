import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { HOW, lessonOf } from './lessons.ts';
import { screenOf } from './seen.ts';
import './engine/tried.ts';

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
const TIMES = '# Twice by adding\n\nAdding a number to itself **doubles** it.\n\n```asm start\nli a0, 21\nadd a0, a0, a0\n```\n\nLine 2 is all of it:\n\n```asm\nadd a0, a0, a0\n```\n\n> **Try it.** Make it four times.\n';

test('a lesson’s first line is its title, and the block marked start is the file beside it', () => {
  const { title, text, files } = lessonOf(TIMES, 'twice');
  assert.equal(title, 'Twice by adding');
  assert.deepEqual(files, [{ kind: 'assembly', text: 'li a0, 21\nadd a0, a0, a0' }]);
  assert.match(text, /^Adding a number[\s\S]*```asm\nadd a0, a0, a0\n```[\s\S]*four times\.$/);
});

test('with no title it has its file’s name, and a block in a language nobody runs stays in it', () => {
  const { title, text, files } = lessonOf('Words first.\n# Later\n```cobol start\nx\n```', 'my lesson');
  assert.deepEqual([title, files.length], ['my lesson', 0]);
  assert.match(text, /# Later\n```cobol start/);
});

test('an added lesson is a folder of the project, opens with its code, is written in, and is there the next time', () => {
  const kept = store();
  const bench = new Bench(kept);
  const made = bench.tree.addLesson(lessonOf(TIMES, 'x'), 'att_1');
  bench.open(made.id);
  assert.deepEqual([bench.assembly?.id, bench.steps, bench.tree.titleOf(bench.lesson!)], [made.id, 2, 'Twice by adding']);
  assert.equal(bench.lab, null);
  bench.write(bench.lesson!.id, 'Other words.');
  const again = new Bench(kept);
  assert.equal(again.codeOf(again.lesson!.id), 'Other words.');
  assert.ok(again.tree.all.some((one) => one.from === 'att_1' && one.kind === 'folder'));
  assert.match(screenOf(again, { open: [], chosen: '', sliders: '', where: '' }), /The lesson beside it: Twice by adding\n\nOther words\./);
});

test('a lesson that came is changed too, and what it came with is still known', () => {
  const bench = new Bench(store());
  bench.write('l-loop', 'Mine.');
  assert.equal(bench.codeOf('l-loop'), 'Mine.');
  assert.match(bench.tree.came('l-loop'), /^## Why this matters for AI\n[\s\S]*\nA processor has no/);
});

test('an agent is told how to write one, in the shape it is read in', () => assert.match(HOW, /\.md file[\s\S]*```asm start/));

test('of a recipe the agent sees every line, what may be written in one, and why nothing is run', () => {
  const bench = new Bench(store(), 'tried');
  assert.equal(bench.code?.id, 'tried-layers');
  const said = screenOf(bench, { open: [], chosen: '', sliders: '', where: '' });
  assert.match(said, / 4 {3}raster\.layer\.blend mode=screen/);
  assert.match(said, /The engine is not here/);
  bench.open('tried-edges');
  assert.match(screenOf(bench, { open: [], chosen: '', sliders: '', where: '' }), /`picture\(p\)` is the colour/);
});
