// Hints of a step that is judged: opened one at a time, by the person or by the agent for them, and kept with the step. The lessons here
// are the tests' own.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { doAct } from './ask/helper.ts';
import { Bench } from './bench.ts';
import { moveIn } from './changing.ts';
import type { Pack, Taught } from './course/packs.ts';
import { packsOf } from './course/packs.ts';
import { drivesOn } from './driving.ts';
import { ranAll } from './notebook.ts';
import { keptIn, Places, shipped, treeIn } from './places.ts';
import { cellsIn, screenOf } from './seen.ts';
import { sharedHere, stepIn } from './shared.ts';
import type { Tree } from './tree.ts';
import { SETS, teach } from './tree.ts';

interface Shelf extends Kept {
  held: Map<string, string>;
}
const store = (held = new Map<string, string>()): Shelf => ({ held, read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
const ONE = ['What do two sums tell you?', 'Which earlier sum is it?', 'What holds how often each was seen?'];
const TWO = ['What is on top of a heap?', 'Where does the next one go?'];
const TESTS = "check('x', 1, 1)";

/** A part with a lesson of three steps, the first two with hints and the last with none, and what the course ships of it. */
function ships(id: string, hints: { one?: readonly string[]; two?: readonly string[]; on?: boolean } = {}): Pack[] {
  const lesson = `${id}-sum`;
  const words = ['one.py', 'two.py', 'three.py', 'walk.py'].map((one) => `Words of ${one}.\n\n\`\`\`file\n${one}\n\`\`\``).join('\n\n');
  const steps = [
    { id: `${lesson}--s-two`, file: 'two.py', start: 'two = 0', tests: TESTS, hints: hints.two ?? TWO, ...(hints.on ? { on: true } : {}) },
    { id: `${lesson}--s-three`, file: 'three.py', start: 'three = 0', tests: TESTS },
  ];
  // An example is not judged: a hint it came with is not taken.
  const examples = [{ id: `${lesson}--e-walk`, file: 'walk.py', start: 'walk = 0', hints: ['A hint of an example.', 'And another.'] }];
  const packs = packsOf([{ id: `${id}c`, name: 'Course', parts: [{ id, name: '1 · Part', lessons: [{ id: lesson, title: '1 · Sum', lesson: words, file: 'one.py', start: 'one = 0', tests: TESTS, hints: hints.one ?? ONE, steps, examples }] }] }]);
  SETS[id] = packs[0]!.parts[0]!.lessons as Taught[];
  teach([], true);
  return packs;
}
function begun(id: string, more: Parameters<typeof ships>[1] = {}) {
  const kept = store();
  const packs = ships(id, more);
  /** The app started on what is kept, with the lesson open. */
  const starts = (on: Kept = kept, open = `${id}-sum`) => {
    const places = new Places(on, packs, { known: true });
    places.goTo(id);
    const bench = new Bench(keptIn(on, id), places.part.begins, { ships: shipped(places.part) });
    bench.open(open);
    return bench;
  };
  return { kept, packs, starts, one: `${id}-sum`, two: `${id}-sum--s-two`, three: `${id}-sum--s-three`, walk: `${id}-sum--e-walk` };
}
const page = (bench: Bench) => {
  const pieces = cellsIn(bench);
  return { pieces, ran: ranAll(pieces, 'on'), focused: pieces.findIndex((one) => one.file === bench.code?.id), stepOf: () => null, marked: null, focus: () => {}, seek: () => {}, point: () => {} };
};
const about = { open: ['Lesson', 'Program'], chosen: '', where: 'Here.' };
const screens = (bench: Bench) => [screenOf(bench, about), screenOf(bench, { ...about, page: page(bench) })];
const acting = (bench: Bench) => {
  const undo: { says: string; back: () => string | null }[] = [];
  const acts = drivesOn({ bench, check: () => Promise.resolve(), run: () => false, simulation: () => null, open: () => {}, hinted: (says, back) => void undo.push({ says, back }) });
  return { undo, hint: () => doAct(acts, { act: 'hint' }, { project: 'here', open: true }).said, act: acts.find((one) => one.name === 'hint')! };
};

test('the first press shows the first hint and the next the second, and after the last there is none to show', () => {
  const { starts, one } = begun('ha');
  const bench = starts();
  let heard = 0;
  bench.listen(() => void (heard += 1));
  assert.deepEqual(bench.hintsOf(one), { open: [], of: 3 }, 'none is open that nobody asked for');
  for (const n of [1, 2, 3]) {
    assert.equal(bench.showHint(one)?.words, ONE[n - 1]);
    assert.deepEqual(bench.hintsOf(one), { open: ONE.slice(0, n), of: 3 });
    assert.equal(heard, n, 'and what is drawn is told');
  }
  assert.equal(bench.showHint(one), null);
  assert.deepEqual([bench.hintsOf(one), heard], [{ open: ONE, of: 3 }, 3]);
});

test('two steps of one lesson keep theirs apart, and a step without hints, an example and a file of their own have none', () => {
  const { starts, one, two, three, walk } = begun('hb');
  const bench = starts();
  bench.showHint(two);
  assert.deepEqual([bench.hintsOf(one).open, bench.hintsOf(two)], [[], { open: TWO.slice(0, 1), of: 2 }]);
  bench.showHint(one);
  bench.showHint(one);
  assert.deepEqual([bench.hintsOf(one).open, bench.hintsOf(two).open], [ONE.slice(0, 2), TWO.slice(0, 1)]);
  const own = bench.tree.add('program', 'mine.py', null, { text: 'x = 1' }).id;
  for (const file of [three, walk, own, 'nothing']) assert.deepEqual([bench.hintsOf(file), bench.showHint(file)], [{ open: [], of: 0 }, null], file);
});

test('the hints that were opened are open at the next start, after the file is put back and once it is right', () => {
  const { starts, one, two } = begun('hc');
  const bench = starts();
  bench.showHint(one);
  bench.showHint(one);
  bench.showHint(two);
  const isSo = (on: Bench) => assert.deepEqual([on.hintsOf(one).open, on.hintsOf(two).open], [ONE.slice(0, 2), TWO.slice(0, 1)]);
  isSo(starts());
  bench.open(one);
  bench.write(one, 'one = 1');
  bench.write(one, bench.backOf(one, bench.tree, () => false)!.text);
  isSo(bench);
  bench.said({ right: true, says: 'Every check passed.' }, { file: one, text: bench.codeOf(one) });
  isSo(bench);
  assert.equal(bench.showHint(one)?.words, ONE[2], 'a step that is right offers those that are left');
});

test('a hint opened in one window is open in another', async () => {
  const { kept, starts, one } = begun('hd');
  const hears: ((key: string, value: string) => void)[] = [];
  // As a browser tells of it: every window but the one that wrote.
  const window = (at: number) => {
    const here: Kept = { read: kept.read, write: (key, value) => (kept.write(key, value), hears.forEach((heard, each) => each !== at && heard(key, value))), lasting: true };
    return sharedHere(here, stepIn(here, () => undefined), (heard) => void (hears[at] = heard));
  };
  const [first, second] = [starts(window(0)), starts(window(1))];
  let heard = 0;
  second.listen(() => void (heard += 1));
  first.showHint(one);
  for (let n = 0; n < 50; n += 1) await new Promise((then) => setImmediate(then));
  assert.deepEqual(second.hintsOf(one).open, ONE.slice(0, 1));
  assert.ok(heard > 0, 'and it is drawn there');
});

test('a lesson that is moved to another part keeps the hints that were opened, and Undo brings it back with them', () => {
  const { kept, packs, starts, one, two } = begun('he');
  const places = new Places(kept, packs, { known: true });
  const own = places.addPart('Mine', places.ownerOf('he').id, false);
  const course = places.partOf('he')!;
  const bench = starts();
  bench.showHint(one);
  bench.showHint(one);
  bench.showHint(two);
  const treeOf = (part: typeof own): Tree => treeIn(kept, part);
  const opened = (part: typeof own) => {
    const on = new Bench(keptIn(kept, part.id), part.begins);
    return [one, two].map((file) => (on.tree.get(file) ? on.hintsOf(file).open : null));
  };
  const back = moveIn(treeOf, course, 'f-he-sum', own, null);
  if (typeof back === 'string') assert.fail(back);
  assert.deepEqual([opened(own), opened(course)], [[ONE.slice(0, 2), TWO.slice(0, 1)], [null, null]]);
  new Bench(keptIn(kept, own.id), own.begins).showHint(two);
  back();
  assert.deepEqual([opened(own), opened(course)], [[null, null], [ONE.slice(0, 2), TWO]], 'with the one opened meanwhile');
});

test('where a newer version ships fewer hints or other words, as many are open as were, in its words', () => {
  const { kept, starts, one } = begun('hf');
  for (const _ of ONE) starts().showHint(one);
  ships('hf', { one: ['Another first?', 'Another second?'] });
  const bench = new Bench(keptIn(kept, 'hf'), 'hf');
  assert.deepEqual([bench.hintsOf(one), bench.showHint(one)], [{ open: ['Another first?', 'Another second?'], of: 2 }, null]);
});

test('the agent opens the next hint by its act, and the person can undo it; an older Undo closes nothing that was opened since', () => {
  const { starts, one } = begun('hg');
  const bench = starts();
  const { hint, undo, act } = acting(bench);
  assert.match(hint(), /Hint 1 of 3 is open: What do two sums tell you\?/);
  assert.deepEqual(bench.hintsOf(one).open, ONE.slice(0, 1));
  assert.match(undo[0]!.says, /^The agent opened hint 1 of 3/);
  assert.equal(undo[0]!.back(), null);
  assert.deepEqual(bench.hintsOf(one).open, []);
  hint();
  bench.showHint(one);
  assert.match(undo[1]!.back()!, /opened since/);
  assert.deepEqual(bench.hintsOf(one).open, ONE.slice(0, 2));
  hint();
  assert.match(hint(), /Every hint of one\.py is open/);
  assert.equal(undo.length, 3);
  bench.open('hg-sum--s-three');
  assert.match(hint(), /three\.py has no hints/);
  assert.match(act.says, /stuck[\s\S]*offer[\s\S]*only once they/, 'it offers, and opens one only where they want it');
});

test('what the agent reads says how many hints are open of how many and the words of those, and never one that is not open', () => {
  const { starts, one, two } = begun('hh');
  const bench = starts();
  const hidden = (from: number) => screens(bench).forEach((said) => [...ONE.slice(from), ...TWO].forEach((words) => assert.ok(!said.includes(words), words)));
  for (const said of screens(bench)) assert.match(said, /Hints opened: 0 of 3\./);
  hidden(0);
  bench.showHint(one);
  for (const said of screens(bench)) assert.ok(said.includes(`Hints opened: 1 of 3.`) && said.includes(`1. ${ONE[0]}`));
  hidden(1);
  const { hint } = acting(bench);
  const told = hint();
  assert.ok(told.includes(ONE[1]!) && !told.includes(ONE[2]!));
  hidden(2);
  bench.showHint(two);
  assert.ok(screens(bench)[1]!.includes(`Hints opened: 1 of 2.\n\n1. ${TWO[0]}`), 'on the page each step tells its own');
  bench.open('hh-sum--s-three');
  assert.ok(!screens(bench)[0]!.includes('Hints opened'), 'and a step with none says nothing of them');
});

test('a step that is folded and waits for the one above has no hint to show, and what the agent reads says none of it', () => {
  const { starts, two } = begun('hi', { on: true });
  const bench = starts();
  assert.deepEqual([bench.hintsOf(two), bench.showHint(two)], [{ open: [], of: 0 }, null]);
  assert.ok(!screens(bench)[1]!.includes('of 2.'));
});

test('hints that are no list of words are left out, and the lesson is not', () => {
  for (const [at, bad] of ([[], 'one', [1, 2], ['', 'two']] as unknown[]).entries()) {
    const { starts, one } = begun(`hj${at}`, { one: bad as string[] });
    assert.deepEqual(starts().hintsOf(one), { open: [], of: 0 });
  }
});

test('the button stands under Check my answer on the page and in the Lesson panel, is gone with nothing left, and is a command with a key', () => {
  const text = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
  const [view, panels, main] = [text('pageview.tsx'), text('panels.tsx'), text('main.tsx')];
  for (const [source, drawn, says] of [
    [view, /Check my answer[\s\S]*<Hints /, 'under the check on the page'],
    [panels, /Check my answer[\s\S]*<Hints /, 'under the check in the panel'],
    [view, /if \(!of\) return null;/, 'a program without hints is drawn as before'],
    [view, /\{left > 0 && \([\s\S]{0,500}Show a hint \(\{left\} left\)/, 'it says how many are left, and is gone with none'],
    [main, /'lab\.check', 'lab\.hint', 'lab\.fresh'/, 'in the Lesson menu after the check'],
    [main, /'alt\+h': 'lab\.hint'/, 'by Alt+H'],
  ] as const) assert.ok(drawn.test(source), says);
  assert.equal(main.match(/'alt\+h'/g)?.length, 1, 'and nothing else has that key');
});
