import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { packsOf } from './course/packs.ts';
import { FEWEST, foldedOf, foldedSaid } from './folded.ts';
import { SETS, teach } from './tree.ts';

const lines = (n: number, from = 1) => Array.from({ length: n }, (_, at) => `line ${at + from}`).join('\n');

test('the lines a step printed as the step above did are folded into one, and its own stand under it', () => {
  const folded = foldedOf(`${lines(14)}\nmine 1\nmine 2`, lines(14))!;
  assert.deepEqual(folded, { same: lines(14), lines: 14, rest: 'mine 1\nmine 2' });
  assert.equal(foldedSaid(folded), 'As in the step above: 14 lines');
});

test('nothing that was printed is lost: the folded lines and the rest are all of it, in its order', () => {
  for (const [text, above] of [[`${lines(6)}\n\n  own\n`, lines(6)], [`${lines(5)}\nother\n${lines(3, 7)}`, lines(9)], [`\n\n\n\nown`, '\n\n\n']] as const) {
    const { same, rest } = foldedOf(text, above)!;
    assert.equal(`${same}\n${rest}`, text);
  }
});

test('the fold ends at the first line that differs, also where later ones are the same again', () => {
  const above = lines(10);
  const folded = foldedOf(above.replace('line 6', 'line six'), above)!;
  assert.deepEqual([folded.lines, folded.rest], [5, `line six\n${lines(4, 7)}`]);
});

test('whole lines are compared: one that only begins as the line above is the step’s own', () => {
  assert.equal(foldedOf(`${lines(4)}\nline 5 and more`, lines(5))!.rest, 'line 5 and more');
  assert.equal(foldedOf(`${lines(4)} and more\nown`, lines(4)), null, 'three are the same then');
  assert.equal(foldedOf(` ${lines(6)}\nown`, lines(6)), null, 'a space is a difference');
});

test('fewer than four lines that are the same are left as they are', () => {
  assert.equal(FEWEST, 4);
  assert.equal(foldedOf(`${lines(3)}\nown`, lines(3)), null);
  assert.equal(foldedOf(`${lines(4)}\nown`, lines(4))!.lines, 4);
  assert.equal(foldedOf('own', ''), null, 'the step above printed nothing');
});

test('nothing is folded where nothing would be left under it', () => {
  assert.equal(foldedOf(lines(8), lines(8)), null);
  assert.equal(foldedOf(lines(6), lines(8)), null, 'it stopped before the step above did');
  assert.equal(foldedOf(`${lines(8)}\n\n  `, lines(8)), null, 'empty lines are nothing to see');
  assert.equal(foldedOf('', lines(8)), null);
});

test('nothing is folded where there is no run of a step above', () => {
  assert.equal(foldedOf(`${lines(8)}\nown`, null), null);
});

/** A lesson of three programs, of which the second goes on from the first and the third begins anew, with what each printed. */
const lesson = async (part: string, printed: Readonly<Record<string, string>>) => {
  const [one, two, three] = [`${part}-one`, `${part}-one--s-two`, `${part}-one--s-three`];
  const words = ['one', 'two', 'three'].map((name) => `Write ${name}.\n\n\`\`\`file\n${name}.js\n\`\`\``).join('\n\n');
  const step = (id: string, file: string, more = {}) => ({ id, file, start: `// ${file}`, tests: "check('x', 1, 1)", ...more });
  SETS[part] = packsOf([{ id: part, name: 'Folding', parts: [{ id: part, name: '1 · One', lessons: [{ title: '1 · One', lesson: words, ...step(one, 'one.js'), steps: [step(two, 'two.js', { on: true }), step(three, 'three.js')] }] }] }])[0]!.parts[0]!.lessons;
  teach([], true);
  const held = new Map<string, string>();
  const kept: Kept = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
  const bench = new Bench(kept, part, { ships: true });
  bench.open(one);
  let output = '';
  bench.programs.here = { javascript: () => Promise.resolve({ stage: 'run', output, errors: '', exit: 0, ms: 1, stopped: null }) };
  const run = async (id: string, text: string) => {
    output = text;
    await bench.runFile({ id, name: bench.tree.get(id)!.name });
  };
  for (const [id, text] of Object.entries({ [one]: printed['one'], [two]: printed['two'], [three]: printed['three'] })) if (text !== undefined) await run(id, text);
  return { bench, one, two, three, run };
};

test('a step that goes on is held against what the step above printed when it was last run, and no other file is', async () => {
  const { bench, one, two, three, run } = await lesson('fo1', { one: `${lines(5)}\n@ok it is so\n@line loss 1 2`, two: `${lines(5)}\nown`, three: `${lines(5)}\nown` });
  assert.deepEqual([bench.printedAbove(one), bench.printedAbove(two), bench.printedAbove(three)], [null, lines(5), null], 'the first has none above, and the third begins anew; a check and a chart are no lines');
  await run(one, 'another\n');
  assert.equal(bench.printedAbove(two), 'another');
});

test('where the step above was never run there is nothing to hold a step against', async () => {
  const { bench, two } = await lesson('fo2', { two: `${lines(5)}\nown` });
  assert.equal(bench.printedAbove(two), null);
});

test('what is kept of a run is whole, whatever is folded as it is drawn', async () => {
  const { bench, two } = await lesson('fo3', { one: lines(5), two: `${lines(5)}\nown` });
  assert.ok(foldedOf(bench.programs.of(two).read!.words, bench.printedAbove(two)));
  assert.deepEqual([bench.programs.of(two).came!.output, bench.programs.of(two).read!.words], [`${lines(5)}\nown`, `${lines(5)}\nown`]);
});
