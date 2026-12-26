// Words being written, the drafts beside a text, and which cell is which as a lesson changes. What is drawn needs the kit and a page, so
// where a line or a press stands is read in the code; what it does is the bench's and is tried.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MoonGlass } from '../../moonglass/src/core/app.ts';
import { dock, group } from '../../moonglass/src/core/dock.ts';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { Cells, matched } from './cells.ts';
import type { File, Piece } from './notebook.ts';
import { cellsOf, piecesOf, putAfter, ranAll, written } from './notebook.ts';
import { focusOf } from './page.ts';
import { Steppings } from './playhead.ts';
import type { Shared } from './shared.ts';
import { draftsIn, swapped } from './shared.ts';
import type { Writing } from './writing.ts';
import { beganAs, lineOf, putIn, standsAt, writingsIn } from './writing.ts';

const source = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const store = (held = new Map<string, string>()): Kept => ({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
/** Two windows of one browser, each told what the other writes. */
function windows(): [Shared, Shared] {
  const held = new Map<string, string>();
  const heard: ((key: string, value: string) => void)[][] = [[], []];
  const one = (me: number): Shared => ({
    read: (key) => held.get(key) ?? null,
    write: (key, value) => {
      held.set(key, value);
      for (const tell of heard[1 - me]!) tell(key, value);
    },
    listen: (tell) => (heard[me]!.push(tell), () => {}),
    lasting: true,
  });
  return [one(0), one(1)];
}

const TEXT = 'What a loop is.\n\n```asm\nli t0, 1\n```\n\nThe end.\n';
const NONE: File[] = [];
const shape = (pieces: readonly Piece[]) => pieces.map((one) => one.text);
/** What the page does as Edit is pressed on a cell: the words begin from the lesson as it is. */
const edit = (bench: Bench, id: string, at: number): Writing => ({ from: bench.codeOf(id), at, add: false, words: piecesOf(bench.codeOf(id), NONE)[at]!.text });
/** And as something is typed: what is kept takes the place of what was kept before. */
const type = (bench: Bench, id: string, was: Writing | null, begun: Writing, words: string): Writing => {
  const next = { ...begun, words };
  bench.keepWriting(id, was, next);
  return next;
};
/** And as Done is pressed. */
const done = (bench: Bench, id: string, one: Writing) => {
  const text = bench.codeOf(id);
  const into = putIn(one, text, piecesOf(text, NONE), NONE);
  const wrote = into && bench.write(id, into.to, into.from);
  bench.keepWriting(id, one, null);
  return wrote;
};

test('Words being written are there after another lesson, or another tab, was gone to and come back from.', () => {
  const held = new Map<string, string>();
  const bench = new Bench(store(held));
  bench.write('l-loop', TEXT);
  const begun = edit(bench, 'l-loop', 0);
  let one: Writing | null = null;
  for (const words of ['What a loop is, h', 'What a loop is, ha', 'What a loop is, half']) one = type(bench, 'l-loop', one, begun, words);
  assert.equal(bench.codeOf('l-loop'), TEXT, 'they are not in the lesson yet');
  bench.open('list');
  bench.open('loop');
  assert.deepEqual(bench.writingsOf('l-loop').map((each) => each.words), ['What a loop is, half'], 'after another lesson, once and as typed last');
  // Another tab draws another notebook, and the app opened again another bench: both have only what is kept.
  const again = new Bench(store(held));
  const [there] = again.writingsOf('l-loop');
  assert.deepEqual([there!.words, standsAt(there!, piecesOf(again.codeOf('l-loop'), NONE), NONE)], ['What a loop is, half', 0]);
  assert.deepEqual(again.draftsOf('l-loop'), [], 'words being written are no text that was refused');
  done(again, 'l-loop', there!);
  assert.deepEqual([again.codeOf('l-loop'), again.writingsOf('l-loop')], [TEXT.replace('is.', 'is, half'), []]);
  // The page draws a cell's words as they are kept, says that they are not in the lesson, and keeps each key.
  const page = source('./notebookview.tsx');
  assert.match(page, /bench\.writingsOf\(id\)/);
  assert.match(page, />?These words are not in the lesson yet\./);
  assert.match(page, /onChange=\{\(to\) => \{\s*typed\.current = \{ kept: onType\(mine\(\), to\), words: to \};/);
});

test('new words are kept as they are typed too, and go in after their cell wherever it stands by then', () => {
  const bench = new Bench(store());
  bench.write('l-loop', TEXT);
  const begun: Writing = { from: TEXT, at: 1, add: true, words: '' };
  const one = type(bench, 'l-loop', null, begun, 'Between.');
  bench.write('l-loop', putAfter(TEXT, piecesOf(TEXT, NONE), -1, 'words', 'Above.'));
  assert.equal(standsAt(one, piecesOf(bench.codeOf('l-loop'), NONE), NONE), 2);
  done(bench, 'l-loop', one);
  assert.deepEqual(shape(piecesOf(bench.codeOf('l-loop'), NONE)), ['Above.', 'What a loop is.', 'li t0, 1', 'Between.', 'The end.']);
  assert.equal(putIn({ ...one, words: '  ' }, TEXT, piecesOf(TEXT, NONE), NONE), null, 'nothing written puts nothing in');
});

test('words whose cell was taken out meanwhile are shown still, and Done puts them in a cell of their own', () => {
  const bench = new Bench(store());
  bench.write('l-loop', TEXT);
  const one = type(bench, 'l-loop', null, edit(bench, 'l-loop', 2), 'The end, longer.');
  bench.write('l-loop', '```asm\nli t0, 1\n```\n');
  assert.equal(standsAt(one, piecesOf(bench.codeOf('l-loop'), NONE), NONE), null);
  done(bench, 'l-loop', one);
  assert.deepEqual(shape(piecesOf(bench.codeOf('l-loop'), NONE)), ['The end, longer.', 'li t0, 1']);
});

test('two windows that write words in one lesson, or in one cell of it, keep both', () => {
  const [a, b] = windows();
  const [one, other] = [new Bench(a), new Bench(b)];
  one.write('l-loop', TEXT);
  let told = 0;
  other.listen(() => (told += 1));
  const [first, second] = [type(one, 'l-loop', null, edit(one, 'l-loop', 0), 'One.'), type(other, 'l-loop', null, edit(other, 'l-loop', 0), 'Other.')];
  assert.ok(told > 0, 'and each is told of the other’s');
  const more = type(one, 'l-loop', first, first, 'One more.');
  assert.deepEqual(other.writingsOf('l-loop').map((each) => each.words).sort(), ['One more.', 'Other.']);
  done(one, 'l-loop', more);
  assert.deepEqual(one.writingsOf('l-loop'), [second]);
  // The second was made from the text before the first was in: it meets it in the same place, and is a draft then, not gone.
  assert.equal(done(other, 'l-loop', second)!.written, false);
  assert.deepEqual([other.writingsOf('l-loop'), other.draftsOf('l-loop')], [[], [TEXT.replace('What a loop is.', 'Other.')]]);
});

test('A text that was refused can be opened, compared, put in or thrown away, and is there until then.', () => {
  const held = new Map<string, string>();
  const bench = new Bench(store(held));
  const refuse = (draft: string) => {
    bench.write('loop', 'li t0, 1');
    bench.write('loop', 'li t0, 2');
    assert.equal(bench.write('loop', draft, 'li t0, 1').written, false);
  };
  refuse('li t0, 3');
  assert.deepEqual([bench.refusalOf, bench.draftsOf('loop')], ['loop', ['li t0, 3']]);
  bench.look('gone');
  assert.equal(bench.looked, null, 'what is not there is not looked at');
  bench.look(bench.refusalOf);
  bench.look(null);
  bench.open('list');
  assert.deepEqual(new Bench(store(held)).draftsOf('loop'), ['li t0, 3'], 'looked at and put away, it is there still, and the next time');
  // Put in, it takes the place of what is there, and Undo has both as they were.
  bench.look('loop');
  const out = bench.putDraft('loop', 'li t0, 3', bench.codeOf('loop'))!;
  assert.deepEqual([bench.codeOf('loop'), bench.draftsOf('loop'), bench.looked, bench.refusal], ['li t0, 3', [], null, null]);
  out();
  assert.deepEqual([bench.codeOf('loop'), bench.draftsOf('loop')], ['li t0, 2', ['li t0, 3']]);
  // Compared with a text that is another by now, in the same place, it is refused again and is a draft still.
  assert.equal(bench.putDraft('loop', 'li t0, 3', 'li t0, 1'), null);
  assert.deepEqual([bench.codeOf('loop'), bench.draftsOf('loop')], ['li t0, 2', ['li t0, 3']]);
  // Thrown away, it goes, and Undo has it again.
  const back = bench.throwDraft('loop', 'li t0, 3');
  assert.deepEqual([bench.codeOf('loop'), bench.draftsOf('loop')], ['li t0, 2', []]);
  back();
  assert.deepEqual(bench.draftsOf('loop'), ['li t0, 3']);
  refuse('li t0, 4');
  bench.throwDraft('loop', 'li t0, 4');
  assert.deepEqual(bench.draftsOf('loop'), ['li t0, 3'], 'each of several by itself');

  // The notice has the way to it, and so have the lesson and the cell.
  const main = source('./main.tsx');
  assert.match(main, /app\.toasts\.add\(refusal, \{ kind: 'error', action: \{ label: 'See it', run: \(\) => \(places\.goTo\(part\), bench\.look\(of\)\) \} \}\)/);
  assert.match(main, /<DraftSeen app=\{app\} bench=\{bench\} \/>/);
  const page = source('./notebookview.tsx');
  for (const id of ['lesson.id', 'piece.file']) assert.ok(page.includes(`<DraftLine bench={bench} id={${id}} />`), id);
  const view = source('./draftview.tsx');
  assert.match(view, /<DiffView /);
  for (const press of ['See it', 'Put it in', 'Throw it away']) assert.match(view, new RegExp(`>\\s*${press}\\s*<`), press);
  // The kit's notice takes a press beside its kind.
  const { toasts } = new MoonGlass(dock(group('only', ['lesson'])));
  assert.doesNotThrow(() => toasts.add('It was refused', { kind: 'error', action: { label: 'See it', run: () => {} } }));
});

test('A draft beside what is there, and a change that is offered, hand on the layout that is chosen.', () => {
  for (const [file, begins] of [['./draftview.tsx', "'side'"], ['./offerview.tsx', 'undefined']] as const) {
    const view = source(file);
    assert.ok(view.includes(`const [layout, setLayout] = useState<Parameters<typeof DiffView>[0]['layout']>(${begins});`), file);
    const views = view.match(/<DiffView .*\/>/g) ?? [];
    assert.equal(views.length, 1, file);
    assert.match(views[0]!, / layout=\{layout\} onLayout=\{setLayout\} /, file);
  }
});

test('Only Edit opens a lesson’s words for writing; a double press picks a word.', () => {
  const page = source('./notebookview.tsx');
  assert.doesNotMatch(page, /onDblClick/);
  const words = page.slice(page.indexOf('function Words('), page.indexOf('interface WriterProps'));
  assert.equal(words.match(/onEdit/g)?.length, 3, 'named, typed, and pressed in one place');
  assert.match(words, /<button type="button" class="[^"]*nb-edit" onClick=\{onEdit\}>\s*Edit\s*<\/button>/);
  const style = source('./app.css');
  for (const [rule] of style.matchAll(/[^{}]*\.nb-edit[^{}]*\{[^}]*\}/g)) assert.doesNotMatch(rule, /display: none/, 'Edit is there on the page too');
});

test('Escape puts back what this writing changed, and keeps what was changed elsewhere meanwhile.', () => {
  const bench = new Bench(store());
  bench.write('l-loop', TEXT);
  const one = type(bench, 'l-loop', null, edit(bench, 'l-loop', 0), 'Other words.');
  bench.write('l-loop', TEXT.replace('li t0, 1', 'li t0, 9').replace('The end.', 'The very end.'));
  const back = bench.keepWriting('l-loop', one, null);
  const now = TEXT.replace('li t0, 1', 'li t0, 9').replace('The end.', 'The very end.');
  assert.deepEqual([bench.codeOf('l-loop'), bench.writingsOf('l-loop')], [now, []]);
  // Undo has the words again, as they were typed, and Done keeps what was changed elsewhere as well.
  back();
  assert.deepEqual(bench.writingsOf('l-loop'), [one]);
  done(bench, 'l-loop', one);
  assert.equal(bench.codeOf('l-loop'), now.replace('What a loop is.', 'Other words.'));
  assert.equal(beganAs(one, NONE), 'What a loop is.');
  const page = source('./notebookview.tsx');
  assert.match(page, /event\.key === 'Escape' \? onBack : null/);
  assert.match(page, /const back = bench\.keepWriting\(mine\.id, mine\.one, null\);[\s\S]{0,200}label: 'Undo', run: back/);
});

test('A lesson opens as a file, and what is written in one is in the other at once.', () => {
  const [a, b] = windows();
  const [page, file] = [new Bench(a), new Bench(b)];
  page.open('loop');
  file.open('loop');
  // Both are the lesson of what is open, one text by one id: the page's cells and the file's Markdown are read from it.
  const text = (bench: Bench) => bench.codeOf(bench.folder.lesson!.id);
  file.write(file.folder.lesson!.id, TEXT);
  assert.equal(text(page), TEXT);
  page.write(page.folder.lesson!.id, written(TEXT, piecesOf(TEXT, NONE)[1]!, 'li t0, 7'));
  assert.equal(text(file), TEXT.replace('li t0, 1', 'li t0, 7'));
  const main = source('./main.tsx');
  assert.match(main, /panel\('markdown', \(\) => <LessonFile bench=\{bench\} \/>\)/);
  assert.equal(main.match(/onFile=\{\(\) => app\.openView\('markdown'\)\}/g)?.length, 2, 'on the page and in the notebook beside the panels');
  const view = source('./notebookview.tsx');
  assert.match(view, /onClick=\{onFile\}>\s*Open as a file\s*</);
  assert.match(view, /const text = lesson \? bench\.codeOf\(lesson\.id\) : '';/);
  const panels = source('./panels.tsx');
  const drawn = panels.slice(panels.indexOf('export function LessonFile('), panels.indexOf('export function Pointed('));
  assert.match(drawn, /const \{ lesson \} = bench\.folder;/);
  assert.match(drawn, /value=\{bench\.codeOf\(lesson\.id\)\}[\s\S]*bench\.write\(lesson\.id, said\)/);
});

test('A cell put in above changes neither the cell in focus nor the step an assembly cell stands at.', () => {
  let text = 'First.\n\n```asm\nli t0, 1\n```\n\nThen.\n\n```asm\nli t1, 2\nli t1, 3\n```\n';
  const cells = new Cells();
  let ran = new Map<string, ReturnType<typeof ranAll>[number]>();
  const steppings = new Steppings((cell) => {
    const one = ran.get(cell);
    return one?.states.length ? { source: one.source, steps: one.states.length - 1 } : null;
  }, () => {}, () => () => {});
  const draw = (): readonly Piece[] => {
    const pieces = cellsOf(text, '', NONE);
    const all = ranAll(pieces, 'on');
    ran = new Map(cells.look('l', pieces).map((cell, at) => [cell, all[at]!]));
    return pieces;
  };
  let pieces = draw();
  const chosen = cells.key(3)!;
  steppings.of(chosen).transport.step();
  const stands = () => [focusOf(pieces, cells.at(chosen)), steppings.of(chosen).at];
  assert.deepEqual(stands(), [3, 1]);
  text = putAfter(text, pieces, -1, 'words', 'Above them all.');
  pieces = draw();
  assert.deepEqual(stands(), [4, 1], 'words above');
  text = putAfter(text, pieces, 2, 'shader', 'x');
  pieces = draw();
  assert.deepEqual(stands(), [5, 1], 'a shader above');
  text = putAfter(text, pieces, 0, 'assembly', '');
  pieces = draw();
  assert.deepEqual(stands(), [6, 1], 'a block of assembly above, with nothing in it yet');
  assert.equal(steppings.of(cells.key(3)!).at, null, 'and the cell above it is at no step');
  // What is written in it is what the step was of: it is let go of then, as ever.
  text = written(text, pieces[6]!, 'li t1, 2\nli t1, 4');
  pieces = draw();
  assert.deepEqual(stands(), [6, null]);
  const page = source('./notebookview.tsx');
  assert.match(page, /works\.steppings\.of\(cells\[at\]!\)/);
  assert.match(page, /focusOf\(pieces, focus\.at\)/);
});

test('a cell is the same as the lesson changes round it and in it, and one taken out is nowhere', () => {
  const lesson = (...texts: string[]) => piecesOf(texts.join('\n\n<!-- cell -->\n\n'), NONE);
  const cases: [string, Piece[], Piece[], (number | null)[]][] = [
    ['written in', lesson('a', 'b', 'c'), lesson('a', 'bb', 'c'), [0, 1, 2]],
    ['one put in', lesson('a', 'b'), lesson('a', 'x', 'b'), [0, null, 1]],
    ['one taken out', lesson('a', 'b', 'c'), lesson('a', 'c'), [0, 2]],
    ['the first gone and one more at the end', lesson('a', 'b', 'c'), lesson('b', 'c', 'd'), [1, 2, null]],
    ['one put in and the next written in', lesson('a', 'some long words', 'c'), lesson('a', 'new', 'some long words, more', 'c'), [0, null, 1, 2]],
    ['nothing before', [], lesson('a'), [null]],
  ];
  for (const [how, before, after, was] of cases) assert.deepEqual(matched(before, after), was, how);
  const files: File[] = [{ id: 'f', kind: 'assembly', name: 'loop.s', text: 'nop' }];
  const [one, two] = ['A.\n\n```file\nloop.s\n```\n', '```file\nloop.s\n```\n\nB.\n\nA.\n'].map((text) => piecesOf(text, files));
  assert.equal(matched(one!, two!)[0], 1, 'a file is itself wherever it stands');
  const cells = new Cells();
  const [a, f] = cells.look('l', one!);
  assert.equal(f, 'f');
  cells.look('other', lesson('z'));
  assert.equal(cells.at(a!), null, 'nor is it in another lesson');
  cells.look('l', []);
  assert.equal(cells.at(a!), null);
});

test('a cell is found by its mark when the app is opened again: its file, or what it says', () => {
  const pieces = piecesOf('```asm\nnop\n```\n\n```asm\nnop\n```\n\n```asm\nli t0, 1\n```\n', NONE);
  const cells = new Cells();
  cells.look('l', pieces);
  const mark = cells.mark(1)!;
  const again = new Cells();
  again.look('l', piecesOf('Above.\n\n```asm\nnop\n```\n\n```asm\nnop\n```\n', NONE));
  assert.deepEqual([again.marked(mark), again.marked(cells.mark(2)!)], [2, null]);
});

test('what is kept beside a lesson goes with it to another part, words being written and texts refused alike', () => {
  const [from, to] = [new Bench(store()), new Bench(store(), 'empty')];
  const mine = from.tree.add('lesson', 'Mine', null, { text: 'One.', alone: true });
  const one = type(from, mine.id, null, edit(from, mine.id, 0), 'One, and more.');
  from.write(mine.id, 'Two.');
  from.write(mine.id, 'Three.', 'One.');
  to.tree.bring(from.tree.carried(mine.id)!, null);
  assert.deepEqual([to.writingsOf(mine.id), to.draftsOf(mine.id)], [[one], ['Three.']]);
});

test('a writing is a line among the drafts, taken out by itself, and one that cannot be read is left out', () => {
  const one: Writing = { from: 'a\nb', at: 0, add: false, words: 'a "quoted"\nline' };
  const said = swapped(swapped(null, null, JSON.stringify('refused')), null, lineOf(one));
  assert.deepEqual([writingsIn(said), draftsIn(said)], [[one], ['refused']]);
  assert.deepEqual(writingsIn(`nonsense\n5\nnull\n{"from":"x"}\n${said}`), [one]);
  const next = { ...one, words: 'other' };
  assert.deepEqual(writingsIn(swapped(said, lineOf(one), lineOf(next))), [next]);
  assert.equal(swapped(lineOf(one), lineOf(one), null), '');
});
