import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupOf, groups, views } from '../../moonglass/src/core/dock.ts';
import { info } from './info.ts';
import { piecesOf } from './notebook.ts';
import { besideFor, besideOf, focusOf, isPage, pageDock, pagePlaces, sectionOf, sectionLine, sectionsOf, shownOf, withSections } from './page.ts';

const LESSON = `A processor has no "repeat". It runs one line, then the next.

- Line 6 is the jump.

> **Try it.** Change line 1 so that it adds up the numbers from 1 to 10.

\`\`\`file
loop.s
\`\`\`
`;
const files = [{ id: 'f1', kind: 'assembly' as const, name: 'loop.s', text: 'li t0, 5\n' }];

test('the page is the layout unless the person chose the panels as they were', () => {
  assert.equal(isPage(null), true);
  assert.equal(isPage('on'), true);
  assert.equal(isPage('off'), false);
});

test('the page lies as one: the tree, the notebook and the column beside it, none with a tab strip, all on the page’s ground', () => {
  assert.deepEqual(views(pageDock().root), ['contents', 'notebook', 'context']);
  for (const one of groups(pageDock().root)) assert.deepEqual([one.strip, one.ground], [false, 'page'], one.id);
});

test('every panel opened on the page has a place there, its own home', () => {
  const places = pagePlaces();
  for (const { id, home } of info.panels) assert.equal(groupOf(places.root, id)?.id, home, id);
  assert.equal(groupOf(places.root, 'ask')?.strip, undefined, 'Ask keeps its tab, as beside the panels');
});

test('a lesson’s sections are its introduction, its Try it and each piece of code by its file’s name', () => {
  assert.deepEqual(sectionsOf(piecesOf(LESSON, files)).map((one) => [one.name, one.piece]), [['Introduction', 0], ['Try it', 0], ['loop.s', 1]]);
});

test('a heading is a section by its own words, and words that begin with one have no introduction', () => {
  const pieces = piecesOf('## The *loop*\nIt goes round.\n\n## Memory\nA long row.\n', []);
  assert.deepEqual(sectionsOf(pieces).map((one) => [one.name, one.at]), [['The loop', { heading: 'The loop' }], ['Memory', { heading: 'Memory' }]]);
});

test('a piece of code in the lesson itself is named by its kind', () => {
  assert.deepEqual(sectionsOf(piecesOf('Look.\n\n```asm\nli t0, 1\n```\n', [])).map((one) => one.name), ['Introduction', 'Assembly']);
});

test('the sections stand in the place of the open lesson’s line, the file’s line going as its section stands for it', () => {
  const nodes = [{ id: 'p', name: 'Assembly', children: [{ id: 'l', name: 'Lesson' }, { id: 'L/f1', name: 'loop.s', kind: 'assembly' }, { id: 'o', name: 'Other' }] }];
  const put = withSections(nodes, 'l', sectionsOf(piecesOf(LESSON, files)), (file) => `L/${file}`);
  assert.deepEqual(put[0]!.children!.map((one) => [one.id, one.name, one.kind]), [[sectionLine(0), 'Introduction', 'section'], [sectionLine(1), 'Try it', 'section'], [sectionLine(2), 'loop.s', 'assembly'], ['o', 'Other', undefined]]);
  assert.deepEqual(withSections(nodes, 'gone', sectionsOf(piecesOf(LESSON, files))), nodes);
});

test('a section’s line is known by its number, and no other line is a section', () => {
  assert.equal(sectionOf(sectionLine(3)), 3);
  assert.equal(sectionOf('p1/abc'), null);
});

test('the piece in focus is the one chosen, else the first piece of code, and never words', () => {
  const pieces = piecesOf(LESSON, files);
  assert.equal(focusOf(pieces, null), 1);
  assert.equal(focusOf(pieces, 0), 1);
  assert.equal(focusOf(pieces, 1), 1);
  assert.equal(focusOf(piecesOf('Only words.', []), null), null);
});

test('the column beside follows the kind of piece: registers and output for assembly, the picture for a shader, output for a program', () => {
  assert.deepEqual(besideOf('assembly'), ['registers', 'output']);
  assert.deepEqual(besideOf('shader'), ['picture']);
  assert.deepEqual(besideOf('program'), ['output']);
  assert.deepEqual(besideOf(null), []);
  assert.equal(shownOf('assembly', 'output'), 'output');
  assert.equal(shownOf('shader', 'output'), 'picture', 'a tab the piece has not falls back to its first');
  assert.equal(shownOf(null, 'output'), null);
});

test('a panel opened by its key on the page is a tab of the column where it is one', () => {
  assert.equal(besideFor('registers'), 'registers');
  assert.equal(besideFor('picture'), 'picture');
  assert.equal(besideFor('output'), 'output');
  assert.equal(besideFor('ask'), null);
});
