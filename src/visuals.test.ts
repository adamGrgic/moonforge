import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { diagramSaid, diagramWidth, layDiagram } from '../../moonglass/src/core/diagram.ts';
import { asFigures, DIAGRAM_TEXT, diagramWords, drawnIn, FIGURE_INK, INK, inked, inkedSvg, inkFor, isFigureAddress, svgAddress, figuresIn, isOwnFigure, learnIn, readDiagram, simProblems, simSays, simWords, visualsIn, widthsOf, withoutVisuals } from './visuals.ts';

const course = (file: string) => readFileSync(join(import.meta.dirname, '..', 'courses', file), 'utf8');
/** The first block of a kind in a course's file, as a lesson writes it. */
const blockIn = (file: string, kind: string) => visualsIn(course(file)).find((one) => one.kind === kind)!.text;
const BALLS = `// Balls dropped from where the seed puts them, bouncing.\n${/<script>([\s\S]*)<\/script>/.exec(readFileSync(join(import.meta.dirname, 'player', 'balls.html'), 'utf8'))![1]}`;

test('a diagram is read as a flowchart is written: things in brackets, links with or without words, dashed, a hue, a title and across', () => {
  const { diagram, failed } = readDiagram('across\ntitle: Getting dressed\nsocks[Socks]:::0 --> shoes[Shoes] -- then --> walk(Walk)\ncheck{Ready?} -.-> socks\nalone');
  assert.equal(failed, null);
  assert.deepEqual([diagram!.name, diagram!.direction], ['Getting dressed', 'right']);
  assert.deepEqual(diagram!.nodes.map((one) => [one.id, one.label, one.shape, one.tone]), [['socks', 'Socks', 'box', 0], ['shoes', 'Shoes', 'box', undefined], ['walk', 'Walk', 'round', undefined], ['check', 'Ready?', 'diamond', undefined], ['alone', 'alone', 'box', undefined]]);
  assert.deepEqual(diagram!.edges, [{ from: 'socks', to: 'shoes' }, { from: 'shoes', to: 'walk', label: 'then' }, { from: 'check', to: 'socks', dashed: true }]);
  assert.equal(readDiagram('flowchart TD\na --> b').diagram!.direction, 'down', 'a mermaid head is read too');
  assert.match(readDiagram('a --> b c').failed!, /is not a thing or a link/);
  assert.match(readDiagram('\n\n').failed!, /has nothing in it/);
  assert.equal(diagramWords('a[One] --> b[Two]'), 'Diagram: 2 things; One to Two.');
});

test('the diagram the graphs part shows is read, and the kit lays it out across', () => {
  const text = blockIn('1-dsa/07-graphs.md', 'diagram');
  const { diagram } = readDiagram(text);
  const laid = layDiagram(diagram!, (label) => ({ width: label.length * 7, height: 16 }));
  const at = new Map(laid.nodes.map((one) => [one.id, one]));
  assert.ok(at.get('socks')!.x < at.get('shoes')!.x && at.get('shoes')!.x < at.get('walk')!.x, 'what waits stands to the right of what it waits for');
  assert.equal(at.get('socks')!.rank, at.get('trousers')!.rank);
});

/** Words measured as the lead's count of the shipped diagrams measures them: each letter a little over half the size of the words. */
const estimated = (label: string) => ({ width: label.length * DIAGRAM_TEXT * 0.55, height: DIAGRAM_TEXT * 1.3 });
/** Whether all of a diagram is in sight in a column so wide: as the page turns it, the kit draws it without scrolling. */
const whole = (text: string, column: number): boolean => {
  const { diagram } = readDiagram(text);
  const shown = drawnIn(diagram!, widthsOf(diagram!, estimated), column, DIAGRAM_TEXT);
  return !diagramWidth(layDiagram(shown, estimated).width, column, DIAGRAM_TEXT).scrolls;
};
const ACROSS = 'across\ntitle: A long row\na[The first of five steps] --> b[The second of five steps] --> c[The third of five steps] --> d[The fourth of five steps] --> e[The last of the five steps]';

test('a diagram across that does not fit its column is laid out downward, and across again where it fits', () => {
  const { diagram } = readDiagram(ACROSS);
  const widths = widthsOf(diagram!, estimated);
  const { across } = widths;
  assert.ok(across > 1000, `it is ${across} px wide across`);
  const at = (column: number) => drawnIn(diagram!, widths, column, DIAGRAM_TEXT).direction;
  assert.deepEqual([at(1400), at(620), at(340), at(1400)], ['right', 'down', 'down', 'right'], 'it follows its column as that narrows and widens');
  // Exactly where the kit would begin to scroll it across, and at no other width, it turns: one width always draws it one way.
  const turns = [...Array(1600).keys()].filter((column) => column > 0 && at(column) !== at(column + 1));
  assert.equal(turns.length, 1, `it turns at ${turns.join(', ')} px`);
  assert.deepEqual([diagramWidth(across, turns[0]!, DIAGRAM_TEXT).scrolls, diagramWidth(across, turns[0]! + 1, DIAGRAM_TEXT).scrolls], [true, false]);
  // Turned, it is the same diagram: its things, its links and its name, said as they were.
  const turned = drawnIn(diagram!, widths, 340, DIAGRAM_TEXT);
  assert.deepEqual({ ...turned, direction: 'right' }, diagram);
  assert.equal(diagramSaid(turned), diagramSaid(diagram!));
  assert.ok(layDiagram(turned, estimated).width < across);
  // One written downward is left as it is written, at any width.
  const down = readDiagram('a[One] --> b[Two]').diagram!;
  assert.equal(drawnIn(down, widthsOf(down, estimated), 10, DIAGRAM_TEXT), down);
});

test('one that fits made smaller stays across', () => {
  const { diagram } = readDiagram('across\na[One step] --> b[Another step] --> c[A third step]');
  const widths = widthsOf(diagram!, estimated);
  const { across } = widths;
  const column = Math.ceil(across * 0.8);
  assert.deepEqual(diagramWidth(across, column, DIAGRAM_TEXT), { width: column, scrolls: false }, 'the kit draws it made smaller');
  assert.equal(drawnIn(diagram!, widths, column, DIAGRAM_TEXT).direction, 'right');
  assert.equal(drawnIn(diagram!, widths, across + 100, DIAGRAM_TEXT).direction, 'right', 'and as it is where it fits');
});

test('one that would be as wide or wider turned downward stays across, and scrolls where it does not fit', () => {
  const { diagram } = readDiagram(['across', ...['first', 'second', 'third', 'fourth', 'last'].map((one) => `root[Root] --> ${one}[The ${one} of the five things under it]`)].join('\n'));
  const widths = widthsOf(diagram!, estimated);
  assert.ok(widths.down > widths.across, `it is ${widths.across} px wide across, and ${widths.down} px downward`);
  assert.equal(diagramWidth(widths.across, 200, DIAGRAM_TEXT).scrolls, true, 'it does not fit a narrow column');
  for (let column = 1; column <= 1600; column += 1) assert.equal(drawnIn(diagram!, widths, column, DIAGRAM_TEXT), diagram, `in a column of ${column} px`);
  // As wide either way, nothing is won by turning it; a pixel narrower downward, it turns.
  assert.equal(drawnIn(diagram!, { across: 900, down: 900 }, 200, DIAGRAM_TEXT), diagram);
  assert.equal(drawnIn(diagram!, { across: 900, down: 899 }, 200, DIAGRAM_TEXT).direction, 'down');
});

/** Every diagram in the courses' files: its text, and its file with its name. */
const shipped = () => {
  const root = join(import.meta.dirname, '..', 'courses');
  const lessons = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((one) => (one.isDirectory() ? lessons(join(dir, one.name)) : one.name.endsWith('.md') ? [join(dir, one.name)] : []));
  const diagrams = lessons(root).flatMap((file) => visualsIn(readFileSync(file, 'utf8')).filter((one) => one.kind === 'diagram').map(({ text }) => ({ text, name: `${file.slice(root.length + 1)}: ${readDiagram(text).diagram?.name ?? text.split('\n')[0]}` })));
  assert.ok(diagrams.length > 150, `${diagrams.length} diagrams were found`);
  return diagrams;
};

test('no shipped diagram is cut off in a column of 620 px', () => {
  const cut = shipped().filter((one) => !whole(one.text, 620)).map((one) => one.name);
  assert.deepEqual(cut, [], 'each of these is cut off: shorten its words, or write it across where that is narrower');
});

/** The parts of a laid out diagram's height that no box and no link stands in, from and to, but for the kit's margin of 8 px. */
const emptyIn = (laid: ReturnType<typeof layDiagram>): [number, number][] => {
  const drawn = [...laid.nodes.map((one) => [one.y, one.y + one.height]), ...laid.edges.map((one) => one.points.map(([, y]) => y!)).map((ys) => [Math.min(...ys), Math.max(...ys)])];
  const empty: [number, number][] = [];
  let at = 0;
  for (const [from, to] of [...drawn, [laid.height, laid.height]].sort((a, b) => a[0]! - b[0]!)) {
    if (from! - at > 8.5) empty.push([Math.round(at), Math.round(from!)]);
    at = Math.max(at, to!);
  }
  return empty;
};
const GRASS = () => readDiagram(visualsIn(course('1-reason/03-logic.md')).find((one) => one.kind === 'diagram' && /the grass is icy/.test(one.text))!.text).diagram!;

test('no part of the height of the diagram that proves the grass is icy is empty, laid out downward', () => {
  assert.deepEqual(emptyIn(layDiagram({ ...GRASS(), direction: 'down' }, estimated)), []);
});

test('no part of the height of the diagram that proves the grass is icy is empty, laid out across', () => {
  assert.deepEqual(emptyIn(layDiagram({ ...GRASS(), direction: 'right' }, estimated)), []);
});

test('every shipped diagram begins at the kit’s margin from its top and its left, laid out across and downward', (t) => {
  const diagrams = shipped();
  const late = diagrams.flatMap(({ text, name }) =>
    (['right', 'down'] as const).flatMap((direction) => {
      const laid = layDiagram({ ...readDiagram(text).diagram!, direction }, estimated);
      // What is drawn: the boxes, the links, and the words of a link, which stand round its middle and may reach further than any box.
      const words = (at: 0 | 1) => laid.edges.flatMap((one) => (one.label && one.at ? [one.at[at] - estimated(one.label)[at ? 'height' : 'width'] / 2] : []));
      const first = (at: 0 | 1) => Math.min(...laid.nodes.map((one) => (at ? one.y : one.x)), ...laid.edges.flatMap((one) => one.points.map((point) => point[at]!)), ...words(at));
      return first(0) > 8.5 || first(1) > 8.5 ? [`${name}, ${direction}: ${Math.round(first(0))} px from its left, ${Math.round(first(1))} px from its top`] : [];
    }),
  );
  t.diagnostic(`${diagrams.length} diagrams, each laid out both ways: ${late.length} begin late`);
  assert.deepEqual(late, []);
});

test('no shipped diagram is turned downward where that is not narrower, in a column of any width', (t) => {
  const across = shipped().map(({ text, name }) => ({ name, diagram: readDiagram(text).diagram! })).filter((one) => one.diagram.direction === 'right').map((one) => ({ ...one, widths: widthsOf(one.diagram, estimated) }));
  const wider = across.filter(({ widths }) => widths.down >= widths.across);
  const columns = [...Array(100).keys()].map((at) => (at + 1) * 16);
  const turned = wider.filter(({ diagram, widths }) => columns.some((column) => drawnIn(diagram, widths, column, DIAGRAM_TEXT).direction === 'down'));
  t.diagnostic(`${across.length} are written across, ${wider.length} of them as wide or wider downward: ${turned.length} of those are turned`);
  assert.deepEqual(turned.map((one) => one.name), []);
});

test('a text cell’s visual blocks, tables and images are not among its words, and an image alone on its line is a figure with its caption', () => {
  const words = 'Read this.\n\n```diagram\na --> b\n```\n\n| n | cost |\n|---|---|\n| 1 | 2 |\n\n![A heap](figures/heap.svg)\n\n```sim\n// It plays.\nsimContract({})\n```\n\n> **Try it.** Do.';
  assert.deepEqual(visualsIn(words).map((one) => one.kind), ['diagram', 'sim']);
  assert.equal(withoutVisuals(words).replace(/\s+/g, ' ').trim(), 'Read this. > **Try it.** Do.');
  assert.equal(asFigures('Before.\n![A heap](figures/heap.svg)\nAfter, ![inline](a.svg) stays.'), 'Before.\n```figure\nfigures/heap.svg\nA heap\n```\nAfter, ![inline](a.svg) stays.');
  assert.deepEqual(figuresIn(words), [{ src: 'figures/heap.svg', caption: 'A heap' }]);
  // Only the course's own files: nothing from the web, from data, from above its folder or not a picture.
  assert.deepEqual(['figures/a.svg', 'a.PNG', 'https://x.org/a.svg', 'data:image/png;base64,AA', '../a.svg', '/a.svg', 'figures/a.html'].map(isOwnFigure), [true, true, false, false, false, false, false]);
});

test('the lessons one leans on are read an id a line, in their order, and are not among its words', () => {
  const words = 'Read this.\n\n```learn\ntalk1-tokens-py\n\n  evals1-known-py\n```\n\n> **Try it.** Do.\n\n````learn\nlast\n````\n';
  assert.deepEqual(learnIn(words), ['talk1-tokens-py', 'evals1-known-py', 'last']);
  assert.equal(withoutVisuals(words).replace(/\s+/g, ' ').trim(), 'Read this. > **Try it.** Do.');
  assert.deepEqual([learnIn('Nothing here.'), learnIn('```learning\nx\n```')], [[], []]);
  assert.deepEqual(visualsIn(words), [], 'they are links, and nothing drawn');
});

test('the page draws them as links by the lessons’ names, in the notebook and in the Lesson panel, and leaves out one that is not there', () => {
  const view = readFileSync(new URL('./visualsview.tsx', import.meta.url), 'utf8');
  assert.match(view, /idsIn\(text\)\.flatMap\(\(id\) => leans\(id\) \?\? \[\]\)/);
  assert.match(view, /fences: \{ diagram, sim, figure, learn, gadget \}/);
  assert.match(readFileSync(new URL('./panels.tsx', import.meta.url), 'utf8'), /learn: \(\{ text: ids \}\) => <LeansOn text=\{ids\} leans=\{leans\} \/>/);
  const main = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
  assert.equal(main.match(/leans=\{leans\}/g)?.length, 3);
});

test('a simulation of the contract plays: the bundled one, and the one binary search shows', () => {
  assert.deepEqual(simProblems(BALLS), []);
  const search = visualsIn(course('1-dsa/02-lists.md')).find((one) => one.kind === 'sim' && /title: 'Halving the list'/.test(one.text))!.text;
  assert.deepEqual(simProblems(search), []);
  assert.deepEqual(simSays(search).title, 'Halving the list');
  assert.match(simWords(search), /^Halving the list: Binary search narrowing.* It can be changed by size \(4 to 64\)\.$/);
});

test('a simulation that does not keep to the contract is refused, each fault in a sentence', () => {
  const said = (code: string) => simProblems(code).join(' ');
  assert.match(said(BALLS.replace(/^\/\/.*\n/, '')), /says nothing of what it shows/);
  assert.match(said('// A thing.\nthrow new Error("no")'), /Its script failed: no/);
  assert.match(said('// A thing.\nconst x = 1;'), /never called simContract/);
  assert.match(said(BALLS.replace("{ name: 'balls', kind: 'number', default: 5, range: [1, 12, 1] }", "{ name: 'balls', kind: 'number', default: 5 }")), /balls has no range/);
  assert.match(said(BALLS.replace("kind: '2d'", "kind: 'flat'")), /stage is/);
  assert.match(said(BALLS.replace('const v = one.v - state.g * dt;', 'if (state.keep > 0.99) throw new Error("too bouncy");\n          const v = one.v - state.g * dt;')), /With bounce at 1, it failed within 50 steps: too bouncy/);
  assert.match(said(BALLS.replace('c.strokeStyle = view.look.line;', 'c.strokeStyle = view.look.missing.line;')), /Its stage failed as it drew/);
  assert.match(said(BALLS.replace('return { ...state, balls, bounces };', 'state.bounces = bounces;\n        return { ...state, balls, bounces };')), /changed the state it was given/);
  assert.match(said(BALLS.replace("{ title: 'Bouncing balls'", "{ params: { gravity: 99 }, title: 'Bouncing balls'")), /gravity is from 1 to 20/);
});

test('an SVG figure is drawn in the look’s words ink: its root’s colour is the ink to fill in, whatever it said there, and the page fills in the look’s', () => {
  assert.deepEqual(inkedSvg('<?xml version="1.0"?>\n<svg viewBox="0 0 1 1"><path/></svg>'), { svg: `<?xml version="1.0"?>\n<svg color="${FIGURE_INK}" viewBox="0 0 1 1"><path/></svg>`, fixed: null });
  assert.deepEqual(inkedSvg('<svg color="#8b96b9" style="color: red; font-size: 12px"/>'), { svg: `<svg color="${FIGURE_INK}" style="font-size: 12px"/>`, fixed: '#8b96b9' });
  assert.deepEqual(inkedSvg("<svg style='color:#fff'/>"), { svg: `<svg color="${FIGURE_INK}"/>`, fixed: '#fff' });
  // The page's ink is the look's words ink as it has it now; where it says none, the kit's own for light or dark.
  const page = (said: string) => (name: string) => (name === '--mg-text' ? said : '');
  assert.deepEqual([inkFor(page(' #e7ecfb '), false), inkFor(page('rgb(20, 24, 40)'), true), inkFor(page(''), true), inkFor(page(''), false)], ['#e7ecfb', 'rgb(20, 24, 40)', INK.light, INK.dark]);
  const at = svgAddress(inkedSvg('<svg><text fill="currentColor">ä</text></svg>').svg);
  assert.ok(isFigureAddress(at) && !at.includes('<'), 'its words, encoded: an image of a data address, never markup');
  assert.equal(decodeURIComponent(inked(at, 'rgb(20, 24, 40)').slice(19)), '<svg color="rgb(20, 24, 40)"><text fill="currentColor">ä</text></svg>');
  assert.equal(inked('data:image/png;base64,AA', '#fff'), 'data:image/png;base64,AA');
  assert.deepEqual(['data:image/svg+xml,<svg>', 'data:text/html,x', 'javascript:x'].map(isFigureAddress), [false, false, false]);
});
