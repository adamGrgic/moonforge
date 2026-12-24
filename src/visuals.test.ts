import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { layDiagram } from '../../moonglass/src/core/diagram.ts';
import { asFigures, diagramWords, FIGURE_INK, INK, inked, inkedSvg, inkFor, isFigureAddress, svgAddress, figuresIn, isOwnFigure, readDiagram, simProblems, simSays, simWords, visualsIn, withoutVisuals } from './visuals.ts';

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

test('a text cell’s visual blocks, tables and images are not among its words, and an image alone on its line is a figure with its caption', () => {
  const words = 'Read this.\n\n```diagram\na --> b\n```\n\n| n | cost |\n|---|---|\n| 1 | 2 |\n\n![A heap](figures/heap.svg)\n\n```sim\n// It plays.\nsimContract({})\n```\n\n> **Try it.** Do.';
  assert.deepEqual(visualsIn(words).map((one) => one.kind), ['diagram', 'sim']);
  assert.equal(withoutVisuals(words).replace(/\s+/g, ' ').trim(), 'Read this. > **Try it.** Do.');
  assert.equal(asFigures('Before.\n![A heap](figures/heap.svg)\nAfter, ![inline](a.svg) stays.'), 'Before.\n```figure\nfigures/heap.svg\nA heap\n```\nAfter, ![inline](a.svg) stays.');
  assert.deepEqual(figuresIn(words), [{ src: 'figures/heap.svg', caption: 'A heap' }]);
  // Only the course's own files: nothing from the web, from data, from above its folder or not a picture.
  assert.deepEqual(['figures/a.svg', 'a.PNG', 'https://x.org/a.svg', 'data:image/png;base64,AA', '../a.svg', '/a.svg', 'figures/a.html'].map(isOwnFigure), [true, true, false, false, false, false, false]);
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
