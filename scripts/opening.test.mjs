// The opening of Linear algebra (docs/decisions/0047): what the course check holds a lesson to read to, and its four gadgets, whose figures
// are held to the maths and whose stages are drawn on a canvas that notes what is drawn. How they look is seen in a page alone.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { packsOf } from '../src/course/packs.ts';
import { simHeard, simProblems, visualsIn } from '../src/visuals.ts';
import { namesAstray, packed, partOf, partsIn, visualsWrong, wordsWrong } from './courses.mjs';
import { deep, high, wide } from './widths.mjs';

const courses = join(import.meta.dirname, '..', 'courses');
const HEAD = 'workspace: w | W\nproject: w0 | Introduction\n\n# First\n';
const READ = '<!-- read: w0-first -->\n';
const PROGRAM = '```python start a.py\nx = 1\n```\n';
const read = (rest) => partOf(`${HEAD}${READ}${rest}`, 'x.md');

test('a lesson marked to read has its words, its id and no program, and the app reads it as one', () => {
  const part = read('Words.\n\n<!-- cell -->\n\nMore words.\n');
  const [one] = part.part.lessons;
  assert.deepEqual([one.id, one.title, one.cells, one.lesson], ['w0-first', '1 · First', ['Words.', 'More words.'], 'Words.\n\n<!-- cell -->\n\nMore words.']);
  assert.deepEqual([wordsWrong(one), visualsWrong(one)], [[], []]);
  const packs = packed([part]);
  assert.deepEqual(packs[0].parts[0].lessons, [{ id: 'w0-first', title: '1 · First', lesson: one.lesson, read: true }]);
  assert.deepEqual(packsOf(packs)[0].parts[0].lessons.map(({ kind, id, start, file }) => ({ kind, id, start, file })), [{ kind: 'lesson', id: 'w0-first', start: '', file: '' }]);
  const { read: _, ...forgotten } = packs[0].parts[0].lessons[0];
  assert.deepEqual(packsOf([{ ...packs[0], parts: [{ ...packs[0].parts[0], lessons: [forgotten] }] }])[0].parts[0].lessons, [], 'one that does not say so is left out, as it was');
  assert.match(wordsWrong(read(`${'word '.repeat(151)}\n`).part.lessons[0])[0], /151 words, and at most 150/);
});

test('a lesson with neither the line nor a program is refused as before', () => {
  assert.throws(() => partOf(`${HEAD}Words.\n`, 'x.md'), /"1 · First" has no program that says the name of its file/);
  assert.throws(() => partOf(`${HEAD}<!-- read -->\nWords.\n`, 'x.md'), /has no program/, 'nor does the line do without an id');
});

test('a lesson to read is refused with a program, with anything of one, and with a line that asks for something', () => {
  const fences = [PROGRAM, '```python example a.py\nx\n```\n', '```python tests\nx\n```\n', '```expect\n1\n```\n', '```expect any order\n1\n```\n', '```hint\nWhat?\n```\n', '```python answer\nx\n```\n', '```done\nWell.\n```\n'];
  for (const fence of fences) assert.throws(() => read(`Words.\n\n${fence}`), /is a lesson to read, and has a fence/, fence);
  for (const asks of ['Try it', 'Then', 'Further']) assert.throws(() => read(`Words.\n\n> **${asks}.** Do.\n`), /is a lesson to read, and has "> \*\*/, asks);
  assert.throws(() => partOf(`${HEAD}Words.\n${READ}`, 'x.md'), /right under the title/);
  assert.throws(() => partOf(`${HEAD}<!-- read: No_Id -->\nWords.\n`, 'x.md'), /an id is small letters/);
  assert.throws(() => read(''), /has no words/);
  assert.throws(() => packed([partOf(`${HEAD}${READ}Words.\n\n# Second\n${READ}Words.\n`, 'x.md')]), /two lessons or parts are called w0-first/);
  assert.deepEqual(visualsIn('```python\nx = 1\n```'), [], 'code that is only shown is no program');
  assert.equal(read('Words.\n\n```python\nx = 1\n```\n').part.lessons.length, 1);
});

const parts = partsIn([join(courses, '10-linalg')]);
const opening = parts[0].part;

test('the opening of Linear algebra has four lessons to read, stands first with no number, and no name of the course strays', () => {
  assert.deepEqual([opening.id, opening.name, opening.lessons.map((one) => one.id)], ['la0', 'Introduction', ['la0-what', 'la0-history', 'la0-now', 'la0-next']]);
  assert.ok(opening.lessons.every((one) => one.read && !wordsWrong(one).length));
  assert.deepEqual(namesAstray(parts), []);
  assert.match(namesAstray([parts[1], { ...parts[0], part: { ...opening, name: 'More' } }])[0], /"More" has no number/, 'a part with none that stands anywhere else does');
});

const gadgets = opening.lessons.flatMap((one) => one.cells.flatMap(visualsIn));
const codes = gadgets.map((one) => one.text);
const [move, grain, solid, layers] = codes.map((code) => simHeard(code).calls[0][0]);
const inside = (code, names) => new Function('simContract', `${code}\nreturn { ${names} };`)(() => {});
const defaults = ({ model }) => Object.fromEntries(model.meta.params.map((one) => [one.name, one.default]));
const LOOK = { ground: '#080d16', ink: '#eef3fa', dim: '#b9c5d6', faint: '#a9b7ca', line: '#2a3444', accent: '#cfe2ff', error: '#ffb3ad', inks: ['#7fb2ff', '#e79be0', '#7fd6c4', '#ffd28a', '#b9a4ff', '#ff9f8f', '#9be08f', '#8fd3f0'], tints: { red: '#ff8f86', orange: '#ffb866', yellow: '#ffe08a', green: '#8be0b0', blue: '#7fb2ff', purple: '#b9a4ff' } };
/** The stages every simulation is held to, and then what a gadget has with no bar round it: in a window of 1200, and on a phone 390 and 360 wide. */
const SIZES = [[540, 240], [400, 240], [332, 264], [302, 264], [446, 306], [344, 306], [314, 306], [462, 330], [358, 330], [328, 330]];

/** What a gadget draws at a state: its words with their edges, its boxes, its dots, and the lines it moves to. */
function drawn({ stage }, state, [width, height], look = LOOK) {
  const kept = { font: '10px sans-serif', textAlign: 'left', globalAlpha: 1 };
  const [words, boxes, dots, lines] = [[], [], [], []];
  const long = (said) => wide(String(said), parseFloat(/([\d.]+)px/.exec(kept.font)[1]), { bold: /600/.test(kept.font) });
  const does = {
    measureText: (said) => ({ width: long(said) }),
    fillText: (said, x, y) => {
      const [w, size] = [long(said), parseFloat(/([\d.]+)px/.exec(kept.font)[1])];
      const left = x - (kept.textAlign === 'center' ? w / 2 : kept.textAlign === 'right' ? w : 0);
      words.push({ said, left, right: left + w, top: y - high(said) * size, bottom: y + deep(said) * size });
    },
    fillRect: (x, y, w, h) => void boxes.push({ x, y, w, h, alpha: kept.globalAlpha, hue: kept.fillStyle }),
    arc: (x, y, r) => void dots.push({ x, y, r }),
    moveTo: (x, y) => void lines.push([x, y]),
    lineTo: (x, y) => void lines.push([x, y]),
  };
  const c = new Proxy(kept, { get: (_, name) => does[name] ?? (name in kept ? kept[name] : () => {}), set: (_, name, value) => ((kept[name] = value), true) });
  stage.draw(c, state, { width, height, ratio: 1, step: 0, look });
  return { words, boxes, dots, lines, said: words.map((one) => one.said) };
}
/** Each state of a gadget with these numbers, from its beginning. */
function* played(gadget, given = {}, steps = 600) {
  let state = gadget.model.init({ ...defaults(gadget), ...given }, 1);
  for (let step = 0; step <= steps; step += 1, state = gadget.model.step(state)) yield [state, step];
}
const nth = (gadget, given, at) => [...played(gadget, given, at)].at(-1)[0];

test('there are four gadgets, each to be played with, and each passes the course check of a simulation', () => {
  assert.equal(gadgets.length, 4);
  assert.ok(gadgets.every((one) => one.gadget));
  for (const code of codes) assert.deepEqual(simProblems(code), []);
  for (const { model } of [move, grain, solid, layers]) for (const one of model.meta.params) assert.ok(one.says, `${one.name} says what it does`);
});

test('9¼, 4¼ and 2¾ come to 39, 34 and 26, by the scales and by every row of the board', () => {
  const { ANSWER, BOARDS, madeBy } = inside(codes[1], 'ANSWER, BOARDS, madeBy');
  assert.deepEqual([ANSWER, madeBy(ANSWER)], [[9.25, 4.25, 2.75], [39, 34, 26]]);
  for (const row of BOARDS.flat()) assert.equal(row[0] * 9.25 + row[1] * 4.25 + row[2] * 2.75, row[3], 'no row stops being true');
  assert.deepEqual(BOARDS.at(-1), [[3, 2, 1, 39], [0, 5, 1, 24], [0, 0, 36, 99]]);
});

test('all layers give the picture back, and how many numbers are kept is counted', () => {
  const { layers: of, PICTURE } = inside(codes[3], 'layers, PICTURE');
  const { sums, numbers, all } = of();
  for (const [y, row] of sums[48].entries()) for (const [x, v] of row.entries()) assert.ok(Math.abs(v - PICTURE[y][x]) < 1e-12);
  assert.deepEqual([numbers[1], numbers[20], numbers[48], PICTURE.flat().length], [112, 2240, 5376, 3072]);
  assert.ok(all[47].size > 1e-6, 'the last layer holds something');
  const said = drawn(layers, nth(layers, { layers: 48 }, 0), SIZES[0]).said;
  assert.ok(said.includes('5,376 numbers, more than its 3,072.') && said.includes('The gain is in needing only a few.'));
});

test('the cat is of 12 layers at every step after the slider is moved to 12, unless it is shown layer by layer', () => {
  const { sums } = inside(codes[3], 'layers').layers();
  /** How many layers the picture on the left is of: none where it is of no whole number of them. */
  const shows = (state, size) => {
    const dots = drawn(layers, state, size).boxes.filter((one) => one.hue === LOOK.ink).slice(0, 48 * 64).map((one) => one.alpha);
    const at = sums.findIndex((sum) => sum.flat().every((v, i) => Math.abs(Math.max(0, Math.min(1, v)) - dots[i]) < 1e-9));
    return at < 0 ? null : at;
  };
  for (const size of [SIZES[0], SIZES[2]]) for (const [state, step] of played(layers, { layers: 12 })) if (step < 5 || step % 40 === 0) assert.equal(shows(state, size), 12, `step ${step}`);
  const built = new Set([...played(layers, { layers: 12, show: 'layer by layer' }, 110)].map(([state]) => shows(state, SIZES[0])));
  for (let n = 1; n <= 12; n += 1) assert.ok(built.has(n), `${n} layers are seen as it is built`);
  const alone = [...played(layers, { layers: 12 }, 60)].map(([state]) => drawn(layers, state, SIZES[0]).said.find((one) => /alone/.test(one)));
  assert.ok(new Set(alone).size > 1, 'and one after the other stands alone beside it, so that something moves');
});

test('the cat is bright on dark and on light, in whatever form the look says its ground', () => {
  const state = nth(layers, { layers: 48 }, 0);
  const first = (ground) => drawn(layers, state, SIZES[0], { ...LOOK, ground }).boxes.filter((one) => one.hue === LOOK.ink)[0].alpha;
  const [dark, light] = [first('#080d16'), first('#e9eff5')];
  assert.ok(Math.abs(dark + light - 1) < 1e-9 && dark < 0.5);
  for (const ground of ['rgb(8, 13, 22)', 'rgba(8, 13, 22, 1)', 'rgb(8 13 22)', 'color(srgb 0.03 0.05 0.09)', 'oklch(0.16 0.02 260)', 'lab(4% 0 -6)']) assert.equal(first(ground), dark, ground);
  for (const ground of ['rgb(233, 239, 245)', 'rgba(233, 239, 245, 1)', 'color(srgb 0.91 0.94 0.96)', 'oklch(0.95 0.01 240)', 'oklab(95% 0 0)', 'lab(94 -1 -3)']) assert.equal(first(ground), light, ground);
});

test('the cube is a plain square for its first two seconds, with something moving, and then turns and tips; after a slider there is no wait', () => {
  const square = (state) => /^A square\?/.test(solid.stage.says(state));
  const all = [...played(solid, {}, 90)].map(([state]) => state);
  assert.ok(all.slice(0, 41).every(square) && !all.slice(41).some(square));
  assert.ok(all.at(-1).tilt > 5 && all.at(-1).turn > 90);
  assert.ok(new Set(all.slice(0, 20).map((state) => drawn(solid, state, SIZES[0]).dots[0].r)).size > 5, 'its corners beat while it stands');
  for (const given of [{ turn: 5 }, { tilt: -10 }, { spin: 4 }]) {
    const [first, next] = [nth(solid, given, 0), nth(solid, given, 1)];
    assert.ok(next.turn > first.turn, JSON.stringify(given));
    assert.deepEqual([first.turn, first.tilt], [given.turn ?? 0, given.tilt ?? 0], 'and it goes on from where the slider is');
  }
});

test('the confetti falls for three seconds, on no word, and is gone after', () => {
  const FOUND = { A: 9.25, B: 4.25, C: 2.75 };
  const dotsAt = (state, size) => drawn(grain, state, size);
  for (const [given, from] of [[FOUND, 0], [{ who: 'the counting board' }, 316]])
    for (const size of SIZES)
      for (const [state, step] of played(grain, given, 440)) {
        const { dots, words } = dotsAt(state, size);
        const confetti = dots.filter((one) => one.r === 2.2);
        const falls = step >= from && step < from + 60;
        assert.equal(confetti.length > 10, falls, `${size} step ${step}: ${confetti.length} dots`);
        for (const one of confetti) for (const word of words) assert.ok(one.x + 2.2 <= word.left || one.x - 2.2 >= word.right || one.y + 2.2 <= word.top || one.y - 2.2 >= word.bottom, `${size} step ${step}: a dot on "${word.said}"`);
      }
});

test('while a preset or the counting board is chosen, the stage says what to choose to move it by hand', () => {
  const says = (gadget, given) => drawn(gadget, nth(gadget, given, 3), SIZES[3]).said.filter((one) => /^Choose /.test(one));
  for (const one of ['turn', 'mirror', 'lean', 'flat']) assert.deepEqual(says(move, { move: one }), ['Choose my own numbers to move it.']);
  assert.deepEqual(says(grain, { who: 'the counting board' }), ['Choose my own guess to move A, B and C.']);
  assert.deepEqual([says(move, {}), says(grain, {})], [[], []]);
});

test('no number of the rocket’s table touches a bracket, in wide letters too', () => {
  for (const [state] of played(move, { move: 'turn' }, 120)) {
    const { words, lines } = drawn(move, state, SIZES[3]);
    const right = Math.max(...lines.slice(-8).map(([x]) => x)) - 5;
    for (const one of words.filter(({ said }) => /^[abcd] /.test(said))) assert.ok(one.right + 4 <= right && one.left >= 14, `"${one.said}" ends at ${one.right}`);
  }
});

test('the words of a gadget’s whole run stand on its stage and over no others, at each of its choices', () => {
  for (const gadget of [move, grain, solid, layers])
    for (const given of [{}, ...gadget.model.meta.params.filter((one) => one.kind === 'choice').flatMap((one) => one.options.map((value) => ({ [one.name]: value })))])
      for (const [state, step] of played(gadget, given)) {
        if (step < 200 || step % 20) continue;
        for (const [W, H] of SIZES) {
          const { words } = drawn(gadget, state, [W, H]);
          words.forEach((one, n) => {
            assert.ok(one.left >= 0 && one.right <= W && one.top >= 0 && one.bottom <= H, `"${one.said}" at ${W}, step ${step}`);
            for (const two of words.slice(n + 1)) assert.ok(Math.min(one.right, two.right) - Math.max(one.left, two.left) <= 1 || Math.min(one.bottom, two.bottom) - Math.max(one.top, two.top) <= 1, `"${one.said}" over "${two.said}" at ${W}, step ${step}`);
          });
        }
      }
});

const src = (name) => readFileSync(join(import.meta.dirname, '..', 'src', name), 'utf8');
const css = src('app.css').replace(/\/\*[\s\S]*?\*\//g, '');
/** What app.css says in the rule of a gadget with these words before its brace, as the last of its lines that matches. */
const said = (selector, what) => {
  const at = css.indexOf(`\n${selector} {`);
  assert.ok(at >= 0, `app.css has no rule ${selector}`);
  const found = what.exec(css.slice(at, css.indexOf('}', at)));
  assert.ok(found, `${selector} does not say ${what}`);
  return found.slice(1).map(Number);
};
const PANEL = '.nb-sim .nb-gadget .mg-immediate';

/** How far it is from the top of a gadget's picture to the foot of its last control, in a column so wide, by what the code and the styles
 *  say. A choice's words are measured for a wide letter, and a choice that needs a second line has two. */
function tallOf({ model }, column, finger) {
  const frame = Number(/const GADGET_TALL = (\d+);/.exec(src('visualsview.tsx'))[1]) + 2 * said('.nb-sim-frame', /border: (\d+)px/)[0];
  const [over] = said('.nb-gadget', /margin-top: (\d+)px/);
  const [least] = said(PANEL, /minmax\(min\(100%, (\d+)px\), 1fr\)/);
  const [between, beside] = said(PANEL, /gap: (\d+)px (\d+)px/);
  said(PANEL, /padding: (0);/), said(`${PANEL} :is(.mg-control, .mg-control-choice)`, /padding: (0);/);
  const [named, apart] = [said(`${PANEL} :is(.mg-control, .mg-control-choice)`, /columns: (\d+)px/)[0], said(`${PANEL} :is(.mg-control, .mg-control-choice)`, /gap: 0 (\d+)px/)[0]];
  const [round] = said(`${PANEL} .mg-segments > *`, /padding: 0 (\d+)px/);
  const line = finger ? Number(/@media \(pointer: coarse\), \(max-width: 600px\) \{\s*\.nb-gadget :is\(input, select, button\) \{\s*min-height: (\d+)px;/.exec(css)[1]) : said('.nb-gadget :is(input, select, button)', /min-height: (\d+)px/)[0];
  const columns = Math.max(1, Math.floor((column + beside) / (least + beside)));
  const room = (column - beside * (columns - 1)) / columns - named - apart;
  const lines = model.meta.params.map((one) => {
    assert.ok(wide(one.name, 13) <= named, `${one.name} is read whole`);
    // More than a few are a list, which is one line; so are fewer that the kit makes a list of.
    const words = one.kind === 'choice' && one.options.length < 5 ? one.options.map((each) => wide(each, 13) + 2 * round + 2) : [];
    for (const word of words) assert.ok(word <= room, `each word of ${one.name} fits`);
    return words.reduce((sum, word) => sum + word, 0) > room ? 2 : 1;
  });
  let rows = 0;
  for (let at = 0; at < lines.length; at += columns) rows += Math.max(...lines.slice(at, at + columns)) * line + (at ? between : 0);
  return frame + over + rows;
}

test('the picture of each gadget and all its controls are in sight at once: 640 px at most at 1200 wide, and 700 on a phone', (t) => {
  const names = ['Move a picture', 'The grain puzzle', 'A solid on a flat screen', 'A picture from a few layers'];
  // The lesson's column is 464 at 1200 with the index and the output beside it, and 700 or so with them away; a phone's is its width less 30.
  for (const [where, column, finger, most] of [['at 1200', 464, false, 640], ['at 1200 by touch', 464, true, 640], ['at 1200, two beside each other', 700, false, 640], ['at 390', 360, true, 700], ['at 360', 330, true, 700]]) {
    const all = [move, grain, solid, layers].map((one) => tallOf(one, column, finger));
    t.diagnostic(`${where}: ${all.join(', ')}`);
    all.forEach((tall, n) => assert.ok(tall <= most, `${names[n]} is ${tall} px tall ${where}, and at most ${most}`));
  }
});

test('its history has the dates it was given and links to the lesson that goes on from it', () => {
  const words = opening.lessons[1].lesson;
  for (const when of ['300 BC', '2,000 years ago', '1683 and 1693', '1803 to 1809', '1844', '1850', '1858', '1888', '1940s']) assert.ok(words.includes(when), when);
  const linked = partsIn([join(courses, '9-history')]).flatMap(({ part }) => part.lessons).find((one) => one.id === 'hist7-machines');
  assert.match(linked.title, /Linear algebra meets the computer/);
  assert.match(readFileSync(join(courses, '10-linalg', '00-opening.md'), 'utf8'), /```learn\nhist7-machines\n```/);
});
