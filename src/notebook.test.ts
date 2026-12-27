import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { sharedWorker } from './engine/shared.ts';
import type { File, Piece } from './notebook.ts';
import { screenOf } from './seen.ts';
import { addable, bare, keptOf, ROOM, chainsOf, filesNamed, going, retyped, isNotebook, piecesOf, putAfter, ranAll, readsFrom, standingAt, unmarked, without, writesCode, written } from './notebook.ts';
import { Stepping } from './playhead.ts';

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
  // Words put beside words are a text cell of their own.
  assert.deepEqual(shape(piecesOf(putAfter(TEXT, pieces, -1, 'words', 'First.'), [FILE])).slice(0, 2), ['First.', 'Put a number in.']);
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
  assert.match(all[1]!.wrong!, /cell above/);
  assert.equal(all[2]!.registers[0]!.now, 2);
  assert.match(ranAll(piecesOf(asm('x: j x', 'nop'), []), 'on')[0]!.wrong!, /Does its loop ever end/);
});

test('a piece stepped through stands at each step as it is then, the line that runs next marked and what that step changed apart', () => {
  const ran = last(asm('li t0, 2\nli t1, 3\nadd t2, t0, t1\nsw t2, 1000(zero)'));
  assert.equal(ran.states.length, 5);
  const at = (k: number) => standingAt(ran, k)!;
  assert.deepEqual([at(0).line, at(0).registers.map((one) => [one.name, one.now, one.was])], [1, [['t0', 0, null], ['t1', 0, null], ['t2', 0, null]]]);
  assert.deepEqual(at(2).registers.map((one) => [one.name, one.now, one.was]), [['t0', 2, null], ['t1', 3, 0], ['t2', 0, null]]);
  assert.deepEqual([at(3).line, at(3).registers.find((one) => one.name === 't2')], [4, { name: 't2', now: 5, was: 0 }]);
  assert.match(at(2).says, /t2 becomes|t2 gets/);
  assert.deepEqual(at(4).memory, [{ address: 1000, now: 5, was: 0 }]);
  assert.deepEqual([at(4).line, at(3).memory[0]], [null, { address: 1000, now: 0, was: null }]);
  assert.equal(standingAt(ran, 9), null);
});

test('a piece that goes on from the one above is stepped from where that one ended, and one that begins anew from nothing', () => {
  const [one, two, three] = ranAll(piecesOf(asm('li t0, 4', 'addi t0, t0, 1', '!addi t0, t0, 1'), []), 'on');
  assert.deepEqual(standingAt(one!, 1)!.registers, [{ name: 't0', now: 4, was: 0 }]);
  assert.deepEqual([standingAt(two!, 0)!.registers, standingAt(two!, 1)!.registers], [[{ name: 't0', now: 4, was: null }], [{ name: 't0', now: 5, was: 4 }]]);
  assert.deepEqual(standingAt(three!, 0)!.registers, [{ name: 't0', now: 0, was: null }]);
  assert.notEqual(two!.source, three!.source);
  const after = ranAll(piecesOf(asm('ad t0', 'li t1, 1'), []), 'on')[1]!;
  assert.deepEqual([after.states, after.program], [[], null], 'what goes on from a mistake has nothing to step');
});

test('a piece is at no step until somebody steps it, and an edit of it or of what it goes on from goes back to its whole run', () => {
  let text = asm('li t0, 1', 'li t1, 2\nli t1, 3');
  const ran = () => ranAll(piecesOf(text, []), 'on')[1]!;
  let told = 0;
  const stepping = new Stepping(() => ({ source: ran().source, steps: ran().states.length - 1 }), () => (told += 1), () => () => {});
  const { transport } = stepping;
  assert.equal(stepping.at, null, 'before anyone steps, it is the whole run');
  transport.setSpeed(4);
  assert.equal(stepping.at, null, 'a speed chosen is no step');
  transport.step();
  transport.step();
  assert.equal(stepping.at, 2);
  transport.back!();
  assert.deepEqual([stepping.at, standingAt(ran(), stepping.at!)!.registers[0]], [1, { name: 't1', now: 2, was: 0 }]);
  text = asm('li t0, 1', 'li t1, 2\nli t1, 4');
  assert.equal(stepping.at, null, 'its own code written again');
  transport.step();
  assert.equal(stepping.at, 1, 'stepped again, it begins at the start');
  text = asm('li t0, 9', 'li t1, 2\nli t1, 4');
  assert.equal(stepping.at, null, 'the piece above written again');
  transport.timeline!.seek(99, true);
  assert.equal(stepping.at, 2, 'it goes no further than its end');
  assert.ok(told > 0);
});

test('Play plays a piece to its end, and stops there', async () => {
  const ran = ranAll(piecesOf(asm('li t0, 1\nli t0, 2\nli t0, 3'), []), 'on')[0]!;
  let ended: () => void = () => {};
  const end = new Promise<void>((done) => (ended = done));
  const stepping: Stepping = new Stepping(() => ({ source: ran.source, steps: ran.states.length - 1 }), () => stepping?.at === 3 && ended(), () => () => {});
  stepping.transport.setSpeed(16);
  stepping.transport.play(true);
  assert.equal(stepping.at, 0, 'playing is stepping');
  await end;
  assert.deepEqual([stepping.at, stepping.transport.playing()], [3, false]);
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
    assert.deepEqual([bench.folder.folder?.name, bench.folder.lesson?.id, bench.folder.files.map((one) => one.id)], ['1 · Add up with a loop', 'l-loop', ['loop', 'loop--2']]);
  }
  const said = screenOf(bench, { open: ['Notebook'], chosen: '', where: '' });
  assert.match(said, /They see it as a notebook[\s\S]*3\. assembly \(loop\.s\), goes on from above\. t0 0 → 0, t1 0 → 15/);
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

test('the keys step the piece of a notebook that has the keyboard, and the lab’s own run once none has it', () => {
  const bench = new Bench(store());
  bench.open('loop');
  const ran = ranAll(piecesOf(asm('li t0, 1\nli t0, 2'), []), 'on')[0]!;
  const piece = new Stepping(() => ({ source: ran.source, steps: ran.states.length - 1 }), () => {}, () => () => {});
  bench.keyed = piece.transport;
  bench.run.step();
  assert.deepEqual([piece.at, bench.at], [1, 0]);
  bench.keyed = null;
  bench.run.step();
  assert.deepEqual([piece.at, bench.at], [1, 1]);
});

test('a notebook offers words and the kinds of code written in it, and an empty one every kind it can hold', () => {
  const piece = (kind: Piece['kind']) => ({ kind }) as Piece;
  assert.deepEqual(addable([piece('words'), piece('program')]), ['words'], 'a lesson of a program is offered words alone');
  assert.deepEqual(addable([piece('words'), piece('shader')]), ['words', 'shader']);
  assert.deepEqual(addable([piece('assembly'), piece('words'), piece('assembly')]), ['words', 'assembly']);
  assert.deepEqual(addable([]), ['words', 'assembly', 'shader', 'recipe']);
});

test('a code block is written in another of the notebook language and keeps its code', () => {
  const text = 'Words first.\n\n```asm\nli t0, 5\n```\n';
  const pieces = piecesOf(text, []);
  const code = pieces.find((one) => one.kind === 'assembly')!;
  const now = retyped(text, code, 'shader');
  assert.match(now, /```glsl\nli t0, 5\n```/);
  assert.equal(piecesOf(now, []).find((one) => one.kind === 'shader')?.text, 'li t0, 5');
  assert.equal(retyped(text, pieces[0]!, 'shader'), text, 'words are left as they are');
});

test('two text cells may stand in a row, a line between them, and each is written by itself with the line kept', () => {
  const text = 'One.\n\n<!-- cell -->\n\nTwo.\n\n```asm\nli t0, 1\n```\n\nThree, to close.';
  const pieces = piecesOf(text, []);
  assert.deepEqual(pieces.map((one) => [one.kind, one.text]), [['words', 'One.'], ['words', 'Two.'], ['assembly', 'li t0, 1'], ['words', 'Three, to close.']]);
  const now = written(text, pieces[1]!, 'Two, again.');
  assert.equal(now, 'One.\n\n<!-- cell -->\n\nTwo, again.\n\n```asm\nli t0, 1\n```\n\nThree, to close.');
  assert.deepEqual(piecesOf(without(text, pieces[0]!), []).map((one) => one.text), ['Two.', 'li t0, 1', 'Three, to close.']);
  // A new text cell after the last is one of its own, and not the end of that one.
  assert.deepEqual(piecesOf(putAfter(text, pieces, 3, 'words', 'Four.'), []).map((one) => one.text).slice(-2), ['Three, to close.', 'Four.']);
});

test('a lesson of two cells is read whole with no mark between them, any other comment still in it, and its text is the same afterwards', () => {
  const text = 'One.\n<!-- cell -->\nTwo.\n\n<!-- to do: say why -->\n\n<!-- cell -->  \n\nThree.\n';
  const bench = new Bench(store());
  bench.open('loop');
  const { id } = bench.folder.lesson!;
  bench.write(id, text);
  const read = unmarked(bench.inWords(bench.codeOf(id)));
  assert.equal(read, 'One.\n\nTwo.\n\n<!-- to do: say why -->\n\n\n\nThree.\n', 'an empty line stands where the mark did, so that two cells do not run into one paragraph');
  assert.equal(bench.codeOf(id), text);
  assert.deepEqual(piecesOf(bench.codeOf(id), []).map((one) => one.text), ['One.', 'Two.\n\n<!-- to do: say why -->', 'Three.']);
});

test('a cell’s mark is left out only where it is a line of its own outside a block of code', () => {
  for (const same of ['', 'Words alone.\n', 'The line `<!-- cell -->` ends a cell.', '<!-- cells -->', ' <!-- cell -->', '```html\n<!-- cell -->\n```\n', '~~~\n<!-- cell -->\n~~~', '````md\n```\n<!-- cell -->\n```\n<!-- cell -->\n````', '```\n~~~\n<!-- cell -->\n```']) assert.equal(unmarked(same), same, JSON.stringify(same));
  assert.equal(unmarked('```\n<!-- cell -->'), '```\n', 'a block that has no end is none yet, here as on the lesson’s own page');
  assert.equal(unmarked('```html\n<!-- cell -->\n```\n\n<!-- cell -->\n\nEnd.'), '```html\n<!-- cell -->\n```\n\n\n\nEnd.', 'after the block it is a mark again');
  assert.equal(unmarked('``` is `code` in a line\n<!-- cell -->\nEnd.'), '``` is `code` in a line\n\nEnd.', 'which begins no block');
  assert.equal(unmarked('One.\r\n<!-- cell -->\r\nTwo.'), 'One.\r\n\r\nTwo.', 'a file written on Windows');
});

test('the two editors that hold a whole lesson hide its comments as it is read, the Lesson panel leaves out the marks alone, and nothing else hides any', () => {
  const src = import.meta.dirname;
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((one) => /\.tsx?$/.test(one) && !/\.test\.ts$/.test(one));
  const asks = files.flatMap((one) => (readFileSync(join(src, one), 'utf8').match(/hideComments/g) ?? []).map(() => one));
  assert.deepEqual(asks, ['panels.tsx', 'panels.tsx']);
  const panels = readFileSync(join(src, 'panels.tsx'), 'utf8');
  const editors = panels.match(/<MarkdownEditor [^\n]*/g)!;
  assert.equal(editors.length, 2);
  for (const one of editors) assert.match(one, /^<MarkdownEditor [^\n]*?prose=\{\{ hideComments: true \}\}[^\n]*? \/>/);
  assert.match(panels, /<Prose source=\{unmarked\(bench\.inWords\(text, lesson\)\)\} look="article"/);
});

test('a code cell’s box is given its code bare, its three empty lines put under it by the box, and never kept, run or checked', () => {
  for (const [code, given] of [['li t0, 5', 'li t0, 5'], ['li t0, 5\n', 'li t0, 5'], ['', '']]) assert.equal(bare(code!), given, JSON.stringify(code));
  assert.equal(ROOM, 3);
  // Typed on the second line of the room: the box tells back the code with the empty line over what was typed, six lines.
  assert.equal(keptOf('a\nb\nc\nd\n\nX', 'a\nb\nc\nd'), 'a\nb\nc\nd\n\nX');
  assert.equal(keptOf('a\nb\nc\nd\n\nX', 'a\nb\nc\nd').split('\n').length, 6);
  // The newline the code ended with is kept, and nothing more.
  assert.equal(keptOf('a\nb\n', 'a\nb\n'), 'a\nb\n');
  assert.equal(keptOf('a\nb\n\n', 'a\nb'), 'a\nb');
});

const SHOWN = [
  '```html\n<p>One.</p>\n<!-- cell -->\n<p>Two.</p>\n```',
  '````md\nSo it is written:\n\n```asm\nli t0, 5\n```\n\n```file\nloop.s\n```\n````',
  '~~~md\nSo it is written:\n\n```asm\nli t0, 5\n```\n\n```file\nloop.s\n```\n~~~',
];

test('what stands inside a block of code is code: a cell’s mark there ends no cell, and a block there is no cell and no file’s place', () => {
  for (const block of SHOWN) {
    const text = `Before it.\n\n${block}\n\nAfter it.`;
    assert.deepEqual(shape(piecesOf(text, [])), [text], block);
    assert.deepEqual([isNotebook(text), writesCode(text), filesNamed(text)], [false, false, []], block);
    assert.equal(unmarked(text), text, block);
    // What stands below it is as ever: the mark, the program and the file.
    const more = `${text}\n\n<!-- cell -->\n\nNext.\n\n\`\`\`asm\nli t0, 6\n\`\`\`\n\n\`\`\`file\nloop.s\n\`\`\`\n`;
    assert.deepEqual(shape(piecesOf(more, [FILE])), [text, 'Next.', 'assembly: li t0, 6', `assembly loop.s: ${FILE.text}`], block);
    assert.deepEqual([isNotebook(more), writesCode(more), filesNamed(more)], [true, true, ['loop.s']], block);
  }
});

test('a program with a cell’s mark in it is one cell', () => {
  assert.deepEqual(shape(piecesOf('```asm\nli t0, 5\n<!-- cell -->\n```\n', [])), ['assembly: li t0, 5\n<!-- cell -->']);
});

test('a block somebody is still writing tears nothing: the cells below it stay as they are at each letter typed', () => {
  const below = 'Under it.\n\n<!-- cell -->\n\nA cell.\n\n```file\nloop.s\n```\n\n```asm\nli t0, 5\n```\n\n```html\n<b>\n```\n\n~~~md\nwaves\n~~~\n\n````md\nfour\n````\n\n<!-- cell -->\n\nThe end.\n';
  const [, ...cells] = shape(piecesOf(`Above.\n\n${below}`, [FILE]));
  assert.equal(cells.length, 5);
  for (const typed of ['```html\n<p>One.</p>\n```', '```\nplain\n```', '````md\n```js\nx\n```\n````', '~~~md\nwaves\n~~~', '```asm\nli t0, 1']) {
    for (let at = 0; at <= typed.length; at += 1) {
      const now = shape(piecesOf(`Above.\n\n${typed.slice(0, at)}\n\n${below}`, [FILE]));
      assert.deepEqual(now.slice(-cells.length), cells, JSON.stringify(typed.slice(0, at)));
    }
  }
});

test('a block with no end, or with the beginning of another in it, is no block, and every mark and program below it is as ever', () => {
  const cells = (text: string) => shape(piecesOf(text, []));
  for (const open of ['```', '```html', '````md', '~~~']) {
    assert.deepEqual(cells(`${open}\nx\n<!-- cell -->\ny\n\n\`\`\`asm\nnop\n\`\`\`\n`), [`${open}\nx`, 'y', 'assembly: nop'], open);
    assert.equal(unmarked(`${open}\nx\n<!-- cell -->\ny`), `${open}\nx\n\ny`, open);
  }
  // Each of these is closed further down, but by the end of the block that begins between.
  for (const [open, other, end] of [['```', '```html', '```'], ['````', '````md', '````'], ['~~~', '~~~md', '~~~']]) {
    assert.deepEqual(cells(`${open}\n<!-- cell -->\n${other}\nx\n${end}`), [open, `${other}\nx\n${end}`], open);
  }
});

test('a block of code ends at a line of its own sign, as many or more, with nothing after it', () => {
  for (const block of ['````\n```\n<!-- cell -->\n````', '```\n~~~\n<!-- cell -->\n`````', '```\r\n<!-- cell -->\r\n```']) assert.deepEqual(shape(piecesOf(`${block}  \n`, [])), [block]);
});

test('every lesson that ships is cut where its marks and its blocks that run stand, and nowhere else', () => {
  // By their expressions alone, whatever stands round them: no lesson that ships shows one inside a longer block. One that comes to is
  // rightly cut otherwise, and is then left out here by its name.
  const plain = (text: string) =>
    text
      .split(/^(```(?:asm|glsl|rf|file)(?:[ \t]+(?:on|anew))?[ \t]*\n(?:(?!```)[^\n]*\n)*```[ \t]*(?:\n|$))/m)
      .flatMap((part, at) => (at % 2 ? [part] : part.split(/^<!-- cell -->[ \t]*$/m).filter((said) => said.trim())));
  const courses = join(import.meta.dirname, '..', 'courses');
  const written = readdirSync(courses, { recursive: true, encoding: 'utf8' }).filter((one) => one.endsWith('.md')).map((one) => [one, readFileSync(join(courses, one), 'utf8')] as const);
  const { tree } = new Bench(store());
  const packed = tree.listed().filter((one) => one.kind === 'lesson').map((one) => [one.id, tree.words(one.id)] as const);
  assert.ok(written.length > 100 && packed.length > 0);
  for (const [name, text] of [...written, ...packed]) assert.deepEqual(piecesOf(text, []).map((one) => text.slice(...one.whole!)), plain(text), name);
});

test('a piece is written, put after, taken out and turned into another language under a block that shows such code, which stays letter for letter', () => {
  for (const block of SHOWN) {
    const under = (code: string) => `${block}\n\nUnder it.\n\n${code}The end.`;
    const text = under('```asm\nli t0, 6\n```\n\n');
    const pieces = piecesOf(text, []);
    const at = pieces.findIndex((one) => one.text === 'li t0, 6');
    assert.equal(written(text, pieces[at]!, 'nop'), under('```asm\nnop\n```\n\n'));
    // What is put in or taken out leaves the text with a newline at its end.
    assert.equal(putAfter(text, pieces, at, 'assembly', 'nop'), `${under('```asm\nli t0, 6\n```\n\n```asm\nnop\n```\n\n')}\n`);
    assert.equal(without(text, pieces[at]!), `${under('')}\n`);
    assert.equal(retyped(text, pieces[at]!, 'shader'), under('```glsl\nli t0, 6\n```\n\n'));
    assert.equal(going(text, pieces, at, 'anew'), under('```asm anew\nli t0, 6\n```\n\n'));
  }
});

