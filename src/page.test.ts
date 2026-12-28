import { test } from 'node:test';
import type { OutlineNode } from '../../moonglass/src/core/outline.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { groupOf, groups, views } from '../../moonglass/src/core/dock.ts';
import { info } from './info.ts';
import { hasRunBar, piecesOf, ranAll } from './notebook.ts';
import { close, dock as docked, group } from '../../moonglass/src/core/dock.ts';
import { NARROW } from './narrowed.ts';
import { doneIn } from './progress.ts';
import type { Cell } from './page.ts';
import { atLevel, bareBelow, cellName, cellStands, sectionFor, shownName, indexed, levelOf, readingAt, besideFor, besideOf, laidOf, blanksIn, heldIn, holderOf, isPageTab, closable, fillBlank, focusOf, isBlank, isPage, nextBlank, notStepped, RUN_BUTTON, STALE_PICTURE, openOnPage, pageDock, sectionOf, sectionLine, sectionsOf, shownOf, withSections } from './page.ts';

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

test('the page lies as one: its tabs at the top of the window, the lesson’s first, on the page’s ground', () => {
  assert.deepEqual(views(pageDock().root), ['notebook']);
  assert.deepEqual(groups(pageDock().root).map((one) => [one.id, one.strip, one.ground]), [['code', undefined, 'page']]);
});

test('a panel opened on the page is a tab among the page’s tabs, and Ask a column of its own beside them with no strip', () => {
  let now = pageDock();
  for (const { id } of info.panels) now = openOnPage(now, id);
  const pages = groupOf(now.root, 'notebook')!;
  for (const { id } of info.panels) if (id !== 'ask') assert.equal(groupOf(now.root, id)?.id, pages.id, id);
  const ask = groupOf(now.root, 'ask')!;
  assert.notEqual(ask.id, pages.id);
  assert.equal(ask.strip, false);
  assert.deepEqual(openOnPage(now, 'ask'), now, 'what is open stays where it is');
});

test('a blank tab is numbered after every one there is, and only such ids are kept as blank', () => {
  assert.equal(nextBlank(['notebook']), 'blank-1');
  assert.equal(nextBlank(['notebook', 'blank-1', 'blank-4']), 'blank-5');
  assert.equal(isBlank('blank-2'), true);
  assert.equal(isBlank('notebook'), false);
  assert.deepEqual(blanksIn('["blank-1","ask",3,"blank-2"]'), ['blank-1', 'blank-2']);
  assert.deepEqual(blanksIn('not json'), []);
  assert.deepEqual(blanksIn(null), []);
});

test('a lesson opened while a blank tab is in front fills that tab, in its place, and is taken from where it was', () => {
  const two = docked(group('code', ['notebook', 'blank-1', 'blank-2'], 'blank-1'));
  const filled = fillBlank(two, 'notebook');
  assert.deepEqual([(filled.root as { tabs: string[] }).tabs, (filled.root as { active: string }).active], [['notebook', 'blank-2'], 'notebook']);
  const one = docked(group('code', ['blank-1'], 'blank-1'));
  assert.deepEqual((fillBlank(one, 'notebook').root as { tabs: string[] }).tabs, ['notebook']);
  const none = docked(group('code', ['notebook'], 'notebook'));
  assert.deepEqual(fillBlank(none, 'notebook'), none);
  const behind = docked(group('code', ['blank-1', 'ask'], 'ask'));
  assert.deepEqual(fillBlank(behind, 'notebook'), behind, 'a blank tab behind another is left as it is');
});

test('each tab of the page holds a lesson of its own, kept whole or not at all, and a lesson is found in the one tab that holds it', () => {
  assert.equal(isPageTab('notebook'), true);
  assert.equal(isPageTab('blank-3'), true);
  assert.equal(isPageTab('ask'), false);
  const held = heldIn(JSON.stringify({ notebook: { part: 'p1', lesson: 'l1', name: 'One', scroll: 120, cell: 2 }, 'blank-1': { part: 'p2', lesson: 'l9' }, 'blank-2': { part: 'p2' }, ask: { part: 'p1', lesson: 'l1' } }));
  assert.deepEqual(Object.keys(held), ['notebook', 'blank-1']);
  assert.deepEqual(held['blank-1'], { part: 'p2', lesson: 'l9', name: '', scroll: 0, cell: null });
  assert.equal(holderOf(held, 'p2', 'l9'), 'blank-1');
  assert.equal(holderOf(held, 'p2', 'l9', 'blank-1'), null, 'the tab asking is not another');
  assert.equal(holderOf(held, 'p1', 'l9'), null, 'the same lesson id in another part is another lesson');
  assert.deepEqual(heldIn('not json'), {});
  assert.deepEqual(heldIn('[1]'), {});
});

test('every tab of the page may be closed but the last, and a panel’s tab always may', () => {
  const two = docked(group('code', ['notebook', 'blank-1']));
  assert.equal(closable(two, 'blank-1'), true);
  assert.equal(closable(close(two, 'blank-1'), 'notebook'), false);
  assert.equal(closable(docked(group('code', ['blank-3'])), 'blank-3'), false);
  assert.equal(closable(docked(group('ask', ['ask'])), 'ask'), true);
});

test('a lesson’s plan is its cells in order: a text cell by its first words, a code cell by its file’s name, and no Try it', () => {
  assert.deepEqual(sectionsOf(piecesOf(LESSON, files)).map((one) => [one.name, one.piece, one.kind]), [['A processor has no "repeat"', 0, 'words'], ['loop.s', 1, 'assembly']]);
});

test('a text cell is listed by its own first heading, else by the first words of its first sentence, cut short with "…"', () => {
  const cases: [string, string][] = [
    ['## The *loop*\nIt goes round.', 'The loop'],
    ['A processor has no "repeat". It runs one line.', 'A processor has no "repeat"'],
    ['Registers are few, and everything else is in memory, one long row.', 'Registers are few, and everything else…'],
    ['- a list first\n\nThen words.', 'Then words'],
    ['> **Try it.** Change line 1.', 'Try it'],
  ];
  for (const [text, name] of cases) assert.equal(cellName(text), name, text);
});

test('a lesson of four cells is planned with all four, a cell of its own added among them too, and one of a single cell has none', () => {
  const four = 'First the idea. It is short.\n\n```file\nloop.s\n```\n\n## Going on\nNow make it count down.\n\n```asm\nli t0, 9\n```\n';
  assert.deepEqual(sectionsOf(piecesOf(four, files)).map((one) => one.name), ['First the idea', 'loop.s', 'Going on', 'Assembly']);
  assert.deepEqual(sectionsOf(piecesOf('Only words, and nothing to run.', [])), []);
});

test('the sections stand in the place of the open lesson’s line, the file’s line going as its section stands for it', () => {
  const nodes = [{ id: 'p', name: 'Assembly', children: [{ id: 'l', name: 'Lesson' }, { id: 'L/f1', name: 'loop.s', kind: 'assembly' }, { id: 'o', name: 'Other' }] }];
  const put = withSections(nodes, 'l', sectionsOf(piecesOf(LESSON, files)), (file) => `L/${file}`);
  assert.deepEqual(put[0]!.children!.map((one) => [one.id, one.name, one.kind]), [[sectionLine(0), 'A processor has no "repeat"', 'section'], [sectionLine(1), 'loop.s', 'assembly'], ['o', 'Other', undefined]]);
  assert.deepEqual(withSections(nodes, 'gone', sectionsOf(piecesOf(LESSON, files))), nodes);
});

test('the open lesson keeps its own line, its sections under it, where a program that is no cell of it stands beside it', () => {
  const nodes = [{ id: 'p', name: 'Mine', kind: 'part', children: [{ id: 'l', name: 'Lesson', kind: 'lesson' }, { id: 'L/f1', name: 'loop.s', kind: 'assembly' }, { id: 'o', name: 'mine.py', kind: 'program', loose: true, children: [{ id: 'o:output', name: 'Output', kind: 'text' }] }] }];
  const put = withSections(nodes, 'l', sectionsOf(piecesOf(LESSON, files)), (file) => `L/${file}`);
  assert.deepEqual(put[0]!.children!.map((one) => [one.id, one.children?.map((each) => each.id)]), [['l', [sectionLine(0), sectionLine(1)]], ['o', ['o:output']]]);
  // A program has no mark and nothing under it, and the part is done once its lesson is.
  const [part] = indexed(put, { done: new Set(['l']), now: 'l', reading: 0 });
  assert.deepEqual([part!.state, part!.children!.map((one) => [one.name, one.state, one.children?.length])], ['done', [['Lesson', 'done', 2], ['mine.py', undefined, undefined]]]);
  const [none] = indexed([{ id: 'q', name: 'Tries', kind: 'folder', children: [nodes[0]!.children[2]!] }], { done: new Set(), now: null, reading: null });
  assert.deepEqual([none!.mark, none!.children!.map((one) => one.name)], [undefined, ['mine.py']]);
});

test('a lesson whose one cell is a file is planned with it, since that file is listed nowhere else', () => {
  assert.deepEqual(sectionsOf(piecesOf('', files)).map((one) => one.name), ['loop.s']);
  assert.deepEqual(sectionsOf(piecesOf('```asm\nli t0, 9\n```\n', [])), []);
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

test('until what the lesson comes to is put under it (under.ts), the index and the two still fit in any window wider than one column, so that no line of the output is cut off', () => {
  const css = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
  /** What a rule says last of something, as a browser takes it. */
  const said = (rule: string, what: RegExp) => [...css.matchAll(new RegExp(`^\\.${rule} \\{([^}]*)\\}`, 'gm'))].flatMap((one) => what.exec(one[1]!)?.[1] ?? []).at(-1) ?? '';
  const index = Number(said('pg-left', /flex: 0 0 (\d+)px/));
  const beside = Number(said('pg-main', /min-width: min\((\d+)px, 100%\)/));
  const least = said('pg-side', /min-width: ([^;]+);/);
  const [most, rest] = [Number(/(\d+)px/.exec(least)![1]), Number(/100% - (\d+)px/.exec(least)?.[1])];
  assert.ok(beside > 0 && most > 0);
  for (const wide of [NARROW + 1, 779, 781, 820, 879, 880, 1059, 1060, 1200]) {
    // The lesson takes no more than its room, and the output what it leaves: nothing only where it leaves nothing, until it goes under it.
    const room = wide - index;
    const lesson = Math.min(beside, room);
    const side = Math.max(0, Math.min(most, Number.isNaN(rest) ? most : room - rest));
    assert.ok(side > 0 === room > beside && index + lesson + side <= wide, `in ${wide}: ${index}, ${lesson} and ${side}`);
  }
  assert.match(css, /\.mf-printed \{[^}]*white-space: pre-wrap;[^}]*overflow-wrap: anywhere;/, 'and a long line is wrapped there, as where there is more room');
});

// Where the words are drawn is seen in a page alone: here it is only that they leave the heading the room the tree leaves it.
test('the words said where a search finds nothing leave the heading of the index the same room as the tree does', () => {
  const css = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
  const [, parts = '', room] = /^\[data-page\] \.pg-left > \.mf-projects :is\(([^)]*)\) \{\s*margin-top: (\d+)px;/m.exec(css) ?? [];
  assert.deepEqual(parts.split(', '), ['.mg-outline-tree', '.mg-outline-none']);
  const tall = Number(/^\.mf-level \{[^}]*\n  height: (\d+)px;/m.exec(css)?.[1]);
  assert.ok(Number(room) >= tall, `${room} px for a heading of ${tall}`);
});

test('a panel opened by its key on the page is a tab of the column where it is one', () => {
  assert.equal(besideFor('registers'), 'registers');
  assert.equal(besideFor('picture'), 'picture');
  assert.equal(besideFor('output'), 'output');
  assert.equal(besideFor('ask'), null);
});

test('the column stacks what assembly comes to, registers over output, and keeps the others as tabs', () => {
  assert.equal(laidOf('assembly'), 'stacked');
  assert.equal(laidOf('shader'), 'tabs');
  assert.equal(laidOf('program'), 'tabs');
  assert.equal(laidOf(null), 'tabs');
});

test('the tree at one level: every project alone with nothing under it, or the open project’s own lines', () => {
  const nodes = [{ id: 'P1', name: 'Assembly', children: [{ id: 'a', name: '1 · Add up' }] }, { id: 'P2', name: 'GPUs', children: [{ id: 'b', name: '1 · First steps' }] }];
  assert.deepEqual(atLevel(nodes, 'all', 'P1'), [{ id: 'P1', name: 'Assembly' }, { id: 'P2', name: 'GPUs' }]);
  assert.deepEqual(atLevel(nodes, 'project', 'P2'), [{ id: 'b', name: '1 · First steps' }]);
  assert.deepEqual(atLevel(nodes, 'project', 'gone'), []);
  assert.equal(levelOf('all'), 'all');
  assert.equal(levelOf(null), 'project');
});

test('the section being read is the last whose top has passed the reading line, and the first before any has', () => {
  assert.equal(readingAt([0, 400, 900], 100), 0);
  assert.equal(readingAt([0, 400, 900], 450), 1);
  assert.equal(readingAt([0, 400, 900], 5000), 2);
  assert.equal(readingAt([200, 400], 100), 0);
  assert.equal(readingAt([null, 300], 400), 1, 'a section not drawn is passed over');
  assert.equal(readingAt([], 100), null);
});

test('the index holds lessons and their plan of cells, no file or conversation of their own, each marked done, here or not started', () => {
  const nodes = [
    { id: 'p1', name: 'Assembly', kind: 'project', children: [
      { id: 'a', name: '1 · Add up', kind: 'part', children: [{ id: 'a/l', name: 'Lesson', kind: 'lesson' }, { id: 'a/f', name: 'loop.s', kind: 'assembly' }, { id: 'a/c', name: 'Conversation', kind: 'conversation' }] },
      { id: 'b', name: '2 · A list', kind: 'part', children: [{ id: sectionLine(0), name: 'Registers are few', kind: 'section' }, { id: sectionLine(1), name: 'list.s', kind: 'assembly' }, { id: sectionLine(2), name: 'Going on', kind: 'section' }, { id: 'b/c', name: 'Conversation', kind: 'conversation' }] },
      { id: 'c', name: '3 · Numbers', kind: 'part', children: [{ id: 'c/l', name: 'Lesson', kind: 'lesson' }] },
    ] },
  ];
  const seen = (all: OutlineNode[]): string[] => all.flatMap((one) => [`${one.name} ${one.mark ?? '-'} ${one.state ?? '-'} ${one.note ?? '-'}`, ...seen(one.children ?? []).map((each) => `  ${each}`)]);
  assert.equal(seen(indexed(nodes, { done: new Set(), now: 'b/l', reading: 1 }))[4], '    list.s ● now You are here', 'a code cell is a step of the plan too');
  // Read past, a cell is not done: only the cell being read is here.
  assert.deepEqual(seen(indexed(nodes, { done: new Set(['a/l']), now: 'b/l', reading: 1 })), [
    'Assembly - - -',
    '  1 · Add up ● done Done',
    '  2 · A list ● now,open You are here',
    '    Registers are few ○ later Not started',
    '    list.s ● now You are here',
    '    Going on ○ later Not started',
    '  3 · Numbers ○ later Not started',
  ]);
  // With its step right, as kept: the step and the words that lead to it are done, and the closing words wait for the lesson.
  const cells = (line: string) => (line === 'b/l' ? cellStands([{ kind: 'words' }, { kind: 'judged', right: true }, { kind: 'words' }], false, 2) : null);
  assert.deepEqual(seen(indexed(nodes, { done: new Set(['a/l']), now: 'b/l', reading: 2, cells })).slice(3, 6), ['    Registers are few ● done Done', '    list.s ● done Done', '    Going on ● now You are here']);
});

test('a part of lesson folders is done when every lesson in it is, and here when it holds the one open', () => {
  const part = (id: string, ...lessons: string[]) => ({ id, name: id, kind: 'part', children: lessons.map((one) => ({ id: one, name: one, kind: 'folder', children: [{ id: `${one}/l`, name: 'Lesson', kind: 'lesson' }, { id: `${one}/f`, name: 'steps.py', kind: 'program' }] })) });
  const all = indexed([part('P', 'x', 'y'), part('Q', 'z')], { done: new Set(['x/l', 'y/l']), now: 'z/l', reading: null });
  assert.deepEqual(all.map((one) => [one.name, one.state, one.children?.map((each) => [each.name, each.state, each.children])]), [['P', 'done', [['x', 'done', undefined], ['y', 'done', undefined]]], ['Q', 'now', [['z', ['now', 'open'], undefined]]]]);
  // A lesson open in another tab is here as well, and its folder with it; only the one open is drawn as open.
  const tabs = indexed([part('P', 'x', 'y'), part('Q', 'z')], { done: new Set(), now: 'z/l', reading: null, held: new Set(['x/l']) });
  assert.deepEqual(tabs.map((one) => [one.name, one.state, one.children?.map((each) => [each.name, each.state])]), [['P', 'now', [['x', 'now'], ['y', 'later']]], ['Q', 'now', [['z', ['now', 'open']]]]]);
});

test('lessons kept as done are read as they were written, and nothing else', () => {
  assert.deepEqual([...doneIn('["a/l","b/l",3]')], ['a/l', 'b/l']);
  assert.deepEqual([...doneIn('nope')], []);
});


test('every lesson line holds its plan under it, the open one’s and every other’s, and a lesson taken into its folder opens from it', () => {
  const plan = sectionsOf(piecesOf(LESSON, files));
  const nodes = [
    { id: 'p1', name: 'Networks', kind: 'project', children: [
      { id: 'a', name: '1 · A neuron', kind: 'part', children: [
        { id: 'a/x', name: '1 · A neuron, and a few more', kind: 'folder', children: [{ id: 'a/x/l', name: 'Lesson', kind: 'lesson' }, { id: 'a/x/f', name: 'n.py', kind: 'program' }] },
        { id: 'a/y', name: '2 · What one cannot do', kind: 'folder', children: [{ id: 'a/y/l', name: 'Lesson', kind: 'lesson' }, { id: 'a/y/f', name: 'm.py', kind: 'program' }] },
      ] },
      { id: 'b', name: '2 · A list', kind: 'part', children: [{ id: 'b/l', name: 'Lesson', kind: 'lesson' }, { id: 'b/f', name: 'list.s', kind: 'assembly' }] },
    ] },
  ];
  const others = new Map([['a/y/l', plan], ['b/l', plan]]);
  const all = indexed(withSections(nodes, 'a/x/l', plan, (file) => (file === 'f1' ? 'a/x/f' : file), others), { done: new Set(['b/l']), now: 'a/x/l', reading: 0 });
  const part = all[0]!.children![0]!;
  const [open, next] = part.children!;
  assert.deepEqual(open!.children!.map((one) => one.name), ['A processor has no "repeat"', 'loop.s']);
  assert.deepEqual([next!.name, (next as { opens?: string }).opens, next!.children!.map((one) => [one.name, sectionFor(one.id), one.state])], ['2 · What one cannot do', 'a/y/l', [['A processor has no "repeat"', 'a/y/l', 'later'], ['loop.s', 'a/y/l', 'later']]]);
  const whole = all[0]!.children![1]!;
  assert.deepEqual([(whole as { opens?: string }).opens, whole.children!.map((one) => one.state)], ['b/l', ['done', 'done']], 'a part that is one lesson, done, its plan read');
  assert.equal((open as { opens?: string }).opens, 'a/x/l');
});

test('an example is listed by its file with a quieter sign of its own, among the lesson’s cells', () => {
  const pieces = piecesOf('Read it.\n\n```file\nwalk.py\n```\n\nNow you.\n\n```file\ntotal.py\n```', [
    { id: 'walk', kind: 'program', name: 'walk.py', text: 'print(1)' },
    { id: 'total', kind: 'program', name: 'total.py', text: 'x = 1' },
  ]);
  const sections = sectionsOf(pieces, (file) => file === 'walk');
  assert.deepEqual(sections.map((one) => [one.name, one.example ?? false]), [['Read it', false], ['walk.py', true], ['Now you', false], ['total.py', false]]);
  const nodes: OutlineNode[] = [{ id: 'lesson', name: 'Lesson', kind: 'lesson' }, { id: 'walk', name: 'walk.py', kind: 'program' }, { id: 'total', name: 'total.py', kind: 'program' }];
  assert.deepEqual(withSections(nodes, 'lesson', sections).map((one) => one.kind), ['section', 'example', 'section', 'program']);
  assert.deepEqual(withSections(nodes, null, [], undefined, new Map([['lesson', sections]]))[0]!.children!.map((one) => one.kind), ['section', 'example', 'section', 'program']);
});

test('in the index only a project’s own parts and lessons are numbered: every line under them is shown bare, and nothing else of a name goes', () => {
  const cases: [number, string, string][] = [
    [0, '3 · What a GPU is', '3 · What a GPU is'],
    [0, '10 · Parallel patterns', '10 · Parallel patterns'],
    [1, '1 · One small program, a million dots', 'One small program, a million dots'],
    [2, '12 · Deeper still', 'Deeper still'],
    [1, '2048 games', '2048 games'],
    [1, '3 dots in a row', '3 dots in a row'],
    [1, '1·Close', '1·Close'],
    [1, 'one.glsl', 'one.glsl'],
    [1, 'A shape · and its edge', 'A shape · and its edge'],
  ];
  for (const [depth, name, shown] of cases) assert.equal(shownName(depth, name), shown, `${depth} ${name}`);
  const tree = bareBelow([{ id: 'p', name: '3 · What a GPU is', children: [{ id: 'l', name: '1 · One small program', children: [{ id: 's', name: '2 · A cell' }] }] }]);
  assert.deepEqual([tree[0]!.name, tree[0]!.children![0]!.name, tree[0]!.children![0]!.children![0]!.name], ['3 · What a GPU is', 'One small program', 'A cell']);
});

test('a cell is green only once it is completed: a step once its answer is right, a text cell once the step it leads to is, and never by being read past', () => {
  const W = { kind: 'words' } as const;
  const E = { kind: 'example' } as const;
  const C = { kind: 'code' } as const;
  const J = (right: boolean) => ({ kind: 'judged', right }) as const;
  const cases: [string, Cell[], boolean, number | null, (string | null)[]][] = [
    ['nothing right, read to its end: nothing is done', [W, J(false), W, J(false)], false, 3, ['later', 'later', 'later', 'now']],
    ['the first step right: it and its words are done, and here moves on', [W, J(true), W, J(false)], false, 1, ['done', 'done', 'later', 'later']],
    ['the cell read is here, unless it is done', [W, J(true), W, J(false)], false, 2, ['done', 'done', 'now', 'later']],
    ['words before an example and then a step lead to the step', [W, E, J(true)], false, null, ['done', null, 'done']],
    ['words before only an example, then more words: done once the lesson is', [W, E, W, J(true)], false, null, ['later', null, 'done', 'done']],
    ['the same, the lesson done', [W, E, W, J(true)], true, null, ['done', null, 'done', 'done']],
    ['closing words are done once the lesson is', [W, J(true), W], false, null, ['done', 'done', 'later']],
    ['closing words, the lesson done', [W, J(true), W], true, null, ['done', 'done', 'done']],
    ['code no check judges is done with the lesson', [W, C], true, null, ['done', 'done']],
    ['an example is never green and has no mark', [E], true, 0, [null]],
    ['a step right until its code changed says so, also while it is read, and its words are not done', [W, { kind: 'judged', right: false, again: true }], false, 1, ['later', 'again']],
    ['the same in a lesson that is done', [W, { kind: 'judged', right: false, again: true }, W], true, null, ['later', 'again', 'done']],
  ];
  for (const [said, cells, done, reading, stands] of cases) assert.deepEqual(cellStands(cells, done, reading), stands, said);
});

const ranOf = (...cells: string[]) => ranAll(piecesOf(cells.map((one) => `\`\`\`asm\n${one}\n\`\`\`\n`).join('\n'), []), 'on');
const LOOP = 'li t0, 3\nloop:\naddi t0, t0, -1\nbnez t0, loop';

test('a cell with a marked line is not told to press ▶, for it has no run bar to press', () => {
  const ran = ranOf(LOOP.replace('loop:', 'loop'))[0]!;
  assert.ok(ran.problems.length > 0, 'the line without its colon is marked');
  assert.equal(hasRunBar(ran), false);
  assert.doesNotMatch(notStepped(ran), /▶/);
});

test('a cell that goes on from a broken one is not told to press ▶, nor one with nothing to run', () => {
  const [, after] = ranOf('ad t0', 'li t1, 1');
  assert.equal(hasRunBar(after!), false);
  assert.doesNotMatch(notStepped(after!), /▶/);
  const data = ranOf('.data\nlist: .word 7, 8')[0]!;
  assert.equal(hasRunBar(data), false);
  assert.doesNotMatch(notStepped(data), /▶/);
});

test('a cell that can be run and was not is told to press ▶, the button its run bar has', () => {
  const ran = ranOf(LOOP)[0]!;
  assert.equal(hasRunBar(ran), true);
  assert.equal(notStepped(ran), 'Press ▶ to run it.');
});

test('a changed shader is told to press the button that is under its cell', () => {
  assert.ok(STALE_PICTURE.includes(`press ${RUN_BUTTON}`), STALE_PICTURE);
  assert.doesNotMatch(STALE_PICTURE, /▶/);
});
