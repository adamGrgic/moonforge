import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { sharedWorker } from './engine/shared.ts';
import type { File, Piece } from './notebook.ts';
import { screenOf } from './seen.ts';
import { chainsOf, going, isNotebook, piecesOf, putAfter, ranAll, readsFrom, without, written } from './notebook.ts';

const FILE: File = { id: 'f', kind: 'assembly', name: 'loop.s', text: 'addi t0, t0, 1' };
const TEXT = 'Put a number in.\n\n```asm\nli t0, 5\n```\n\nThen the file:\n\n```file\nloop.s\n```\n\n```python\nno\n```\n\nEnd.\n';
const shape = (pieces: readonly Piece[]) => pieces.map((one) => (one.kind === 'words' ? one.text : `${one.kind}${one.file ? ` ${one.name}` : ''}: ${one.text}`));
const asm = (...texts: string[]) => texts.map((one) => `\`\`\`${one.startsWith('!') ? 'asm anew' : 'asm'}\n${one.replace('!', '')}\n\`\`\`\n`).join('\n');
const last = (text: string, rest: 'on' | 'anew' = 'on') => ranAll(piecesOf(text, []), rest).at(-1)!;

test('the lesson is read as words and pieces that run, with each file where it is named', () => {
  assert.deepEqual(shape(piecesOf(TEXT, [FILE])), ['Put a number in.', 'assembly: li t0, 5', 'Then the file:', 'assembly loop.s: addi t0, t0, 1', '```python\nno\n```\n\nEnd.']);
  assert.deepEqual(shape(piecesOf('Words.', [FILE])), ['Words.', 'assembly loop.s: addi t0, t0, 1']);
  assert.match(shape(piecesOf('```file\ngone.s\n```', []))[0]!, /no file called gone\.s/);
  assert.deepEqual(piecesOf('', []), []);
});

test('what is written in a piece is written in its place, and all round it stays', () => {
  const pieces = piecesOf(TEXT, [FILE]);
  assert.equal(written(TEXT, pieces[1]!, 'li t0, 9\nnop'), TEXT.replace('li t0, 5', 'li t0, 9\nnop'));
  assert.equal(written(TEXT, pieces[0]!, 'Other words.'), TEXT.replace('Put a number in.', 'Other words.'));
  assert.deepEqual(shape(piecesOf(written(TEXT, pieces[1]!, ''), [FILE]))[1], 'assembly: ');
  assert.equal(piecesOf(written(TEXT, pieces[1]!, '```\nx'), [FILE]).length, pieces.length, 'a block cannot be ended from in it');
});

test('something is put after a piece or before them all, and taken out again', () => {
  const pieces = piecesOf(TEXT, [FILE]);
  const more = putAfter(TEXT, pieces, 1, 'shader', 'x');
  assert.deepEqual(shape(piecesOf(more, [FILE])).slice(1, 4), ['assembly: li t0, 5', 'shader: x', 'Then the file:']);
  assert.deepEqual(shape(piecesOf(without(more, piecesOf(more, [FILE])[2]!), [FILE])), shape(pieces));
  assert.deepEqual(shape(piecesOf(putAfter(TEXT, pieces, -1, 'words', 'First.'), [FILE]))[0], 'First.\n\nPut a number in.');
  assert.deepEqual(shape(piecesOf(putAfter('', [], -1, 'recipe', 'a'), [])), ['recipe: a']);
});

test('what is put under a file that had no place in the text stands under it, and the files keep their order', () => {
  const files = ['a.s', 'b.s', 'c.s'].map((name) => ({ ...FILE, id: name, name, text: name }));
  const at = (text: string) => shape(piecesOf(text, files));
  const more = putAfter('Words.', piecesOf('Words.', files), 2, 'assembly', 'new');
  assert.deepEqual(at(more), ['Words.', 'assembly a.s: a.s', 'assembly b.s: b.s', 'assembly: new', 'assembly c.s: c.s']);
  assert.deepEqual(at(going('Words.', piecesOf('Words.', files), 2, 'anew')), at('Words.'));
});

test('a piece goes on from the one above: its registers, its memory and its data by name', () => {
  const run = last(asm('.data\nlist: .word 7, 8\n.text\nli t0, 5', '.data\nmore: .word 9\n.text\nla t1, list\nla t2, more\nlw t3, 4(t1)\nlw t4, 0(t2)\nadd t0, t0, t3\nsw t0, 0(t1)'));
  assert.deepEqual([run.problems, run.wrong], [[], null]);
  assert.deepEqual(Object.fromEntries(run.registers.map((one) => [one.name, one.now])), { t0: 13, t1: 1000, t2: 1008, t3: 8, t4: 9 });
  assert.deepEqual(run.memory, [{ address: 1000, was: 7, now: 13 }]);
  assert.equal(run.registers.find((one) => one.name === 't0')!.was, 5);
});

test('one that begins anew finds nothing, by itself or as the whole notebook says', () => {
  assert.equal(last(asm('li t0, 5', '!addi t0, t0, 1')).registers[0]!.now, 1);
  assert.equal(last(asm('li t0, 5', 'addi t0, t0, 1')).registers[0]!.now, 6);
  assert.equal(last(asm('li t0, 5', 'addi t0, t0, 1'), 'anew').registers[0]!.now, 1);
  const on = going(asm('li t0, 5', 'addi t0, t0, 1'), piecesOf(asm('li t0, 5', 'addi t0, t0, 1'), []), 1, 'on');
  assert.equal(last(on, 'anew').registers[0]!.now, 6);
});

test('each piece has its own labels, and may use a name that was used above', () => {
  const loop = 'li t0, 2\nloop:\naddi t0, t0, -1\naddi a0, a0, 1\nbnez t0, loop';
  assert.equal(last(asm(loop, loop)).registers.find((one) => one.name === 'a0')!.now, 4);
  assert.match(last(asm('.data\nx: .word 1', '.data\nx: .word 2\nx: .word 3')).problems[0]!.says, /two labels called x/);
});

test('what goes on from a piece with a mistake says so and does not run, and one that begins anew does', () => {
  const all = ranAll(piecesOf(asm('ad t0', 'li t1, 1', '!li t2, 2'), []), 'on');
  assert.equal(all[0]!.problems.length, 1);
  assert.match(all[1]!.wrong!, /piece above/);
  assert.equal(all[2]!.registers[0]!.now, 2);
  assert.match(ranAll(piecesOf(asm('x: j x', 'nop'), []), 'on')[0]!.wrong!, /Does its loop ever end/);
});

test('a file says how it goes on by the place it is given in the text', () => {
  const text = going('', piecesOf('', [FILE]), 0, 'anew');
  assert.equal(text, '```file anew\nloop.s\n```\n');
  assert.equal(piecesOf(text, [FILE])[0]!.way, 'anew');
  assert.equal(going(text, piecesOf(text, [FILE]), 0, null), '```file\nloop.s\n```\n');
});

test('recipes that go on are one, with each piece’s lines known, and a shader reads the picture above it', () => {
  const pieces = piecesOf('```rf\na\nb\n```\nWords.\n```rf\nc\n```\n```glsl\nx\n```\n```rf anew\nd\n```\n```glsl anew\ny\n```\n```glsl\nz\n```\n', []);
  assert.deepEqual(chainsOf(pieces, 'on'), [{ text: 'a\nb\nc', pieces: [{ at: 0, from: 0, lines: 2 }, { at: 2, from: 2, lines: 1 }] }, { text: 'd', pieces: [{ at: 4, from: 0, lines: 1 }] }]);
  assert.deepEqual([3, 5, 6].map((at) => readsFrom(pieces, at, 'on')), [2, null, 5]);
  assert.equal(chainsOf(pieces, 'anew').length, 3);
});

const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });

test('every folder that comes is a notebook as it stands: its lesson, its files, and what came of them', () => {
  const bench = new Bench(store());
  for (const id of ['loop', 'l-loop']) {
    bench.open(id);
    assert.deepEqual([bench.folder.folder?.name, bench.folder.lesson?.id, bench.folder.files.map((one) => one.id)], ['Add up with a loop', 'l-loop', ['loop']]);
  }
  const said = screenOf(bench, { open: ['Notebook'], chosen: '', sliders: '', where: '' });
  assert.match(said, /They see it as a notebook[\s\S]*2\. assembly \(loop\.s\), goes on from above\. t0 0 → 0, t1 0 → 15/);
});

test('a file that stands alone is given a lesson and a folder round both as words are put beside it', () => {
  const bench = new Bench(store());
  const mine = bench.tree.add('assembly', 'mine', null);
  bench.open(mine.id);
  assert.deepEqual([bench.folder.folder, bench.folder.lesson, bench.folder.files.length], [null, null, 1]);
  const lesson = bench.tree.lessonFor(null, mine);
  assert.deepEqual([bench.folder.folder?.name, bench.folder.lesson?.id, bench.tree.get(mine.id)?.in], ['mine', lesson.id, lesson.in]);
  assert.equal(bench.tree.lessonFor(bench.folder.folder, mine).id, lesson.id);
  bench.tree.goOn(lesson.id, false);
  assert.equal(bench.folder.lesson?.anew, true);
});

test('many recipes share one worker, each hearing only what it asked, also after it stopped inside itself', async () => {
  const workers: { onmessage?: (event: { data: unknown }) => void; asked: { run: number }[]; ended?: boolean }[] = [];
  const start = sharedWorker(() => {
    const one = { asked: [] as { run: number }[], postMessage: (said: { run: number }) => void one.asked.push(said), terminate: () => void (one.ended = true), ended: false };
    workers.push(one);
    return one as unknown as Worker;
  });
  const [a, b] = [start(), start()];
  const heard: unknown[] = [];
  a.onmessage = ({ data }) => void heard.push(['a', data]);
  b.onmessage = ({ data }) => void heard.push(['b', data]);
  a.postMessage({ run: 1, steps: [] });
  b.postMessage({ run: 1, steps: [] });
  assert.equal(workers.length, 1);
  workers[0]!.onmessage!({ data: { commands: [] } });
  workers[0]!.onmessage!({ data: { run: 2, over: true } });
  assert.deepEqual(heard, [['a', { commands: [] }], ['b', { commands: [] }], ['b', { run: 1, over: true }]]);
  b.terminate();
  assert.deepEqual([workers.length, workers[0]!.ended, workers[1]!.asked.length], [2, true, 1]);
  const late = start();
  const told: unknown[] = [];
  late.onmessage = ({ data }) => void told.push(data);
  await Promise.resolve();
  assert.deepEqual(told, [{ commands: [] }]);
});

test('a lesson with something in it that runs is a notebook, and one with code only to be read is not', () => {
  assert.deepEqual([TEXT, '```asm anew\nnop\n```', '```file\nloop.s\n```', 'Words.\n```python\nx\n```', 'Say ```asm``` here.', ''].map(isNotebook), [true, true, true, false, false, false]);
  // Asked again and again it answers the same.
  assert.deepEqual([TEXT, TEXT, TEXT].map(isNotebook), [true, true, true]);
});

test('a notebook is made as one thing with its own name, empty, and is nobody else’s lesson', () => {
  const kept = store();
  const bench = new Bench(kept);
  const made = bench.tree.add('lesson', 'assembly', 'f-loop', { text: '', book: true });
  bench.open(made.id);
  assert.deepEqual([bench.folder.lesson?.id, bench.folder.files, bench.tree.titleOf(made), bench.tree.isBook(made)], [made.id, [], 'assembly', true]);
  assert.deepEqual(piecesOf(bench.codeOf(made.id), []), []);
  const again = new Bench(kept);
  assert.equal(again.folder.lesson?.id, made.id);
  again.open('loop');
  assert.deepEqual([again.lesson?.id, again.folder.lesson?.id, again.tree.isBook(again.lesson!)], ['l-loop', 'l-loop', false]);
});
