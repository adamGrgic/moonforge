// What each lesson that was turned ever shipped with, as it is made, kept beside the courses and packed (docs/decisions/0039). Nothing
// here asks git: the versions are made up, and what was made of the real ones is read.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { packsOf } from '../src/course/packs.ts';
import { OWN_EARLIER } from '../src/course/ownearlier.ts';
import { digestOf, earlierOf, shippedAs, stepShippedAs, together } from '../src/earlier.ts';
import { packed, partOf, partsIn } from './courses.mjs';
import { earlierFrom, earlierIn, writeEarlier } from './earlier.mjs';

const course = (title, words, code, step, more = '') =>
  `workspace: w | W\nproject: w1 | 1 · One\n\n# ${title}\n${words}\n\n> **Try it.** Do.\n\`\`\`js start a.js\n${code}\n\`\`\`\n\`\`\`js tests\ncheck('x', 1, 1)\n\`\`\`\n\`\`\`js answer\nlet right = 1;\n\`\`\`\n\nMore.\n\n> **Then.** Do.\n\`\`\`js start b.js${more}\n${step}\n\`\`\`\n\`\`\`js tests\ncheck('x', 1, 1)\n\`\`\`\n\`\`\`js answer\nlet also = 1;\n\`\`\`\n`;
const FIRST = ['c/1.md', course('First', 'Old words.', 'let a = 1;', 'let b = 1;')];
const SECOND = ['c/1.md', course('First', 'Newer words.', 'let a = 1;', 'let b = 2;')];
const THIRD = ['c/1.md', course('First, renamed', 'Newer words.', 'let a = 3;', 'let b = 2;', ' on')];

test('every text a lesson ever shipped with is known by its digest, piece by piece and each once', () => {
  const { 'w1-a': one, ...rest } = earlierFrom([FIRST, SECOND, THIRD], partOf);
  assert.deepEqual(rest, {});
  assert.deepEqual([one.titles, one.files, one.words.length, one.code.length, Object.keys(one.steps)], [['First', 'First, renamed'], ['a.js'], 2, 2, ['s-b']]);
  for (const code of ['let a = 1;', 'let a = 3;', 'let a = 1;\n']) assert.ok(shippedAs(one.code, code), code);
  assert.ok(!shippedAs(one.code, 'let a = 2;'), 'a text no version had is the person’s');
  for (const step of ['let b = 1;', 'let b = 2;']) assert.ok(stepShippedAs(one, 's-b', step), step);
  assert.ok(stepShippedAs(one, '2', 'let b = 1;'), 'also in a file still named by its place, as steps once were');
  assert.ok(!stepShippedAs(one, 's-b', 'let a = 1;') && !stepShippedAs(one, 's-c', 'let b = 1;'), 'and one of another file is not its own');
});

test('a version that cannot be read is told of and left out, and only the lessons asked for are kept', () => {
  const unread = [];
  const all = earlierFrom([['c/2.md', 'no course'], FIRST], partOf, (one) => one.id === 'w1-a', (name) => unread.push(name));
  assert.deepEqual([Object.keys(all), unread], [['w1-a'], ['c/2.md']]);
  assert.deepEqual(earlierFrom([FIRST], partOf, () => false), {});
});

test('it is written beside the courses, a line for each lesson, read again as it was, and packed with the lesson that took the place', () => {
  const folder = mkdtempSync(join(tmpdir(), 'earlier-'));
  try {
    assert.deepEqual(earlierIn([folder]), {}, 'a folder of courses may have none');
    const all = earlierFrom([FIRST, SECOND], partOf);
    const at = writeEarlier(folder, all);
    assert.equal(readFileSync(at, 'utf8').split('\n').length, 4);
    assert.deepEqual([earlierIn([folder]), earlierIn([join(folder, 'turned')])], [all, all], 'the folder it is in may be named by itself, as the stands’ is');
    const python = partOf('workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n\n> **Try it.** Do.\n```python start a.py id=w1-a-py\nx = 1\n```\n```python tests\ncheck("x", 1, 1)\n```\n\n# Other\nWords.\n\n> **Try it.** Do.\n```python start o.py\nx = 1\n```\n```python tests\ncheck("x", 1, 1)\n```\n', 'x.md');
    const [turned, other] = packsOf(packed([python], {}, all))[0].parts[0].lessons;
    assert.deepEqual([turned.was, turned.earlier, other.earlier], ['w1-a', all['w1-a'], undefined]);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('a lesson is packed with what it ever shipped with itself, beside what the one before it did, and the names of its files among it', () => {
  const python = (words) => ['x.md', `workspace: w | W\nproject: w1 | 1 · One\n\n# First\n${words}\n\n> **Try it.** Do.\n\`\`\`python start a.py id=w1-a-py\nx = 1\n\`\`\`\n\`\`\`python tests\ncheck("x", 1, 1)\n\`\`\`\n`];
  const all = earlierFrom([FIRST, python('Words.'), python('Newer.')], partOf);
  const [one] = packsOf(packed([partOf(...python('Newer.').toReversed())], {}, all))[0].parts[0].lessons;
  assert.deepEqual([one.ever, one.earlier], [all['w1-a-py'], all['w1-a']]);
  assert.deepEqual([one.ever.words.length, one.ever.names, one.earlier.names], [2, [], ['b.js']]);
});

test('what several versions shipped with is put together, each once, and a name is known only where each says its names', () => {
  const one = { titles: ['A'], files: ['a.py'], words: ['1'], code: ['2'], steps: { 's-b': ['3'] }, names: ['b.py'] };
  const other = { titles: ['A', 'B'], files: ['a.py'], words: ['4'], code: ['2'], steps: { 's-b': ['5'], 's-c': ['6'] }, names: ['c.py'] };
  assert.deepEqual(together(one, undefined, other), { titles: ['A', 'B'], files: ['a.py'], words: ['1', '4'], code: ['2'], steps: { 's-b': ['3', '5'], 's-c': ['6'] }, names: ['b.py', 'c.py'] });
  assert.equal(together(one, (({ names: _, ...rest }) => rest)(other)).names, undefined);
  assert.deepEqual([together(), together(undefined, one)], [undefined, one]);
});

test('what the app’s own lessons ever shipped with is there for each that had more versions than one', () => {
  for (const id of ['loop', 'list', 'dots', 'moon', 'gpu-one', 'gpu-ray']) assert.ok(earlierOf(OWN_EARLIER[id]).words.length > 1, id);
});

test('what is said of the old lesson and cannot be read is left out, so that every text of it counts as the person’s', () => {
  for (const one of [undefined, null, 'x', {}, { titles: [], files: [], words: [1], code: [], steps: {} }]) assert.equal(earlierOf(one), undefined);
  assert.deepEqual(earlierOf({ titles: ['A'], files: ['a.js'], words: ['1'], code: ['2'], steps: { 's-b': ['3'], 's-c': 4 } }), { titles: ['A'], files: ['a.js'], words: ['1'], code: ['2'], steps: { 's-b': ['3'] } });
  assert.equal(digestOf(' a \n'), digestOf('a'));
});

test('each lesson that still ships in JavaScript is among them with the texts it has now, so that it can be turned as it is', () => {
  const folder = join(import.meta.dirname, '..', 'courses');
  const all = earlierIn([folder]);
  const without = partsIn([folder])
    .flatMap(({ part }) => part.lessons)
    .filter((one) => one.file?.endsWith('.js') && !one.id.endsWith('-py'))
    .filter((one) => {
      const had = all[one.id];
      return !had || !had.files.includes(one.file) || !shippedAs(had.words, one.lesson) || !shippedAs(had.code, one.start) || ![...one.steps, ...one.examples].every((step) => stepShippedAs(had, step.id.slice(one.id.length + 2), step.start));
    });
  assert.deepEqual(without.map((one) => one.id), [], 'run node scripts/courses.mjs earlier courses, and commit what it wrote');
});

test('each lesson that ships turned into Python has the digests of its old one: its words, its code and each step’s', () => {
  const folder = join(import.meta.dirname, '..', 'courses');
  const turned = packsOf(packed(partsIn([folder]), {}, earlierIn([folder]))).flatMap((one) => one.parts).flatMap((one) => one.lessons).filter((one) => one.was);
  assert.ok(turned.length >= 112, `${turned.length} are turned`);
  const without = turned.filter(({ earlier: one }) => !one || ![one.titles, one.files, one.words, one.code, ...Object.values(one.steps)].every((all) => all.length > 0));
  assert.deepEqual(without.map((one) => one.was), [], 'run node scripts/courses.mjs earlier courses, and commit what it wrote');
});
