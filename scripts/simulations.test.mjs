// The words of the courses' simulations fit on their stage: none past its edge or over other words, in a window of 1280, beside the
// output in a narrow one, and on a phone. Each simulation is drawn on a stage that draws nothing and notes its words. How far they go is
// an estimate for a wide letter, by the table in scripts/widths.mjs.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { paramsOf } from '../../moonglass/src/core/simulation.ts';
import { lookOf } from '../../moonglass/src/core/simstage.ts';
import { refusalOf } from '../src/contract.ts';
import { simHeard } from '../src/visuals.ts';
import { deep, high, SLACK, wide } from './widths.mjs';

const COURSES = fileURLToPath(new URL('../courses/', import.meta.url));

/** What a stage has at 1280 wide, at the least beside its output, and on a phone 390 wide and one 360 wide. */
const SIZES = [[540, 240], [400, 240], [332, 264], [302, 264]];
const LOOK = lookOf(() => '');
/** The steps it is drawn at as it begins: each of the first, where most changes, and then every tenth through a long run. With a parameter
 *  turned, it is every tenth from the start. */
const STEPS = 200;
const drawnAt = (step) => step <= 60 || step % 10 === 0;

/** What a canvas can be asked that this does not follow: words drawn after it would stand elsewhere than they say. */
const MOVES = ['translate', 'scale', 'rotate', 'transform', 'setTransform'];

/** A stage that draws nothing and notes each run of words with its four edges, and each box in a list of its own. */
function noting(words, boxes = []) {
  const kept = { font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic' };
  const saved = [];
  const size = () => parseFloat(/([\d.]+)px/.exec(kept.font)?.[1] ?? '10');
  const long = (said) => wide(said, size(), { bold: /\b(bold|[6-9]00)\b/.test(kept.font), mono: /mono/.test(kept.font) });
  const write = (given, x, y, most = Infinity) => {
    const said = String(given);
    if (!said.trim()) return;
    if (kept.textBaseline !== 'alphabetic') throw new Error(`its textBaseline is ${kept.textBaseline}, which is not followed here: give the line the words stand on`);
    const w = Math.min(long(said), most);
    const left = x - (kept.textAlign === 'center' ? w / 2 : /^(right|end)$/.test(kept.textAlign) ? w : 0);
    if (![left, w, y].every(Number.isFinite)) throw new Error(`"${said}" stands at no place`);
    words.push({ said, at: `${Math.round(x)} ${Math.round(y)}`, left, right: left + w, top: y - high(said) * size(), bottom: y + deep(said) * size() });
  };
  const box = (line) => (x, y, w, h) => void boxes.push({ left: Math.min(x, x + w) - line(), right: Math.max(x, x + w) + line(), top: Math.min(y, y + h) - line(), bottom: Math.max(y, y + h) + line() });
  const does = {
    fillRect: box(() => 0),
    strokeRect: box(() => (kept.lineWidth ?? 1) / 2),
    fillText: write,
    strokeText: write,
    measureText: (said) => ({ width: long(String(said)) }),
    save: () => void saved.push({ ...kept }),
    restore: () => void Object.assign(kept, saved.pop()),
    ...Object.fromEntries(MOVES.map((name) => [name, () => { throw new Error(`it calls ${name}, which is not followed here: give each thing its place in x and y`); }])),
  };
  const quiet = new Proxy(() => quiet, { get: () => quiet, apply: () => undefined });
  return new Proxy(kept, { get: (_, name) => does[name] ?? (name in kept ? kept[name] : () => quiet), set: (_, name, value) => ((kept[name] = value), true) });
}

/** What a simulation is played with: what it begins with, and then each parameter by itself at each end of its range, at each choice, or
 *  on and off. */
function plays({ meta }, given) {
  const others = (one) => (one.kind === 'number' ? (one.range ?? []).slice(0, 2) : one.kind === 'flag' ? [true, false] : (one.options ?? []));
  return [{ params: given, said: '' }, ...meta.params.flatMap((one) => others(one).filter((value) => value !== given[one.name]).map((value) => ({ params: { ...given, [one.name]: value }, said: ` with ${one.name} at ${value}` })))];
}

/** A simulation's stage, and each state it is drawn in. It is played once, and drawn at every size. */
function play(code) {
  const { code: handed, options, problems } = refusalOf(simHeard(code));
  if (problems.length) throw new Error(problems.join(' '));
  const { model, stage } = handed;
  if (stage?.kind !== '2d') throw new Error("its stage is not of kind '2d'");
  const moments = [];
  for (const { params, said: how } of plays(model, paramsOf(model.meta, options.params ?? {}).params)) {
    let state = model.init(params, 1);
    for (let step = 0; step <= STEPS; step += 1) {
      if (how ? step % 10 === 0 : drawnAt(step)) moments.push({ state, step, how });
      state = model.step(state);
    }
  }
  return { stage, moments };
}
const kept = new Map();
const played = (code) => kept.get(code) ?? kept.set(code, play(code)).get(code);

/** The words a simulation runs past the edge of a stage, or over other words: each a sentence and once, where it goes furthest, and the
 *  first step it is seen at. */
function wordsAstray(code, [width, height]) {
  const { stage, moments } = played(code);
  const found = new Map();
  for (const { state, step, how } of moments) {
    const words = [];
    stage.draw(noting(words), state, { width, height, ratio: 1, step, look: LOOK });
    // What stands at one place says other words at each step, and with other parameters: it is one fault, said once.
    const fault = (key, by, says) => {
      const had = found.get(key);
      if (by > SLACK && !(had?.by >= by)) found.set(key, { by, says, from: had?.from ?? `from step ${step}${how}` });
    };
    for (const [n, one] of words.entries()) {
      for (const [edge, by] of Object.entries({ left: -one.left, right: one.right - width, top: -one.top, bottom: one.bottom - height })) fault(`${edge} ${one.at}`, by, `"${one.said}" runs ${Math.round(by)} past the ${edge} edge`);
      for (const two of words.slice(n + 1)) {
        const across = Math.min(one.right, two.right) - Math.max(one.left, two.left);
        if (Math.min(one.bottom, two.bottom) - Math.max(one.top, two.top) > SLACK) fault(`${one.at} ${two.at}`, across, `"${one.said}" runs ${Math.round(across)} into "${two.said}"`);
      }
    }
  }
  return [...found.values()].map(({ says, from }) => `${says}, ${from}`);
}

/** Every simulation in the courses: its lesson's file, the heading it stands under, and its code. */
const simulations = readdirSync(COURSES, { recursive: true }).map((one) => one.replaceAll('\\', '/')).filter((one) => one.endsWith('.md')).sort().flatMap((file) => {
  let heading = '';
  return [...readFileSync(COURSES + file, 'utf8').matchAll(/^#{1,3} (.+)$|^```sim(?:[ \t]+gadget)?[ \t]*\n([\s\S]*?)\n?^```[ \t]*$/gm)].flatMap(([, title, code]) => {
    if (title) heading = title;
    return title ? [] : [{ where: `courses/${file}, "${heading}"`, code }];
  });
});

for (const size of SIZES) {
  test(`the words of every simulation in the courses fit on a stage ${size.join(' by ')}, in wide letters too, from its beginning through a long run`, () => {
    assert.ok(simulations.length > 0, 'no simulation was found in courses/');
    const wrong = simulations.map(({ where, code }) => {
      try {
        return wordsAstray(code, size).map((one) => `${where}: ${one}`);
      } catch (error) {
        return [`${where}: it cannot be drawn: ${error instanceof Error ? error.message : String(error)}`];
      }
    }).filter((one) => one.length);
    assert.equal(wrong.length, 0, `${wrong.length} of ${simulations.length} simulations to set anew. Say it shorter, or in two lines with room made for both, or begin it further left:\n${wrong.flat().join('\n')}`);
  });
}

test('nothing of "A window sliding over a picture", its squares too, goes past the edge of a narrow stage, and where there is room its squares are as large as its height lets them be', () => {
  const { stage, moments } = played(simulations.find(({ code }) => code.includes("title: 'A window sliding over a picture'")).code);
  for (const [width, height, square] of [[402, 264], [332, 264], [302, 264], [522, 264, (264 - 52) / 10], [540, 240, (240 - 52) / 10], [900, 400, 24]])
    for (const { state, step, how } of moments) {
      const [words, boxes] = [[], []];
      stage.draw(noting(words, boxes), state, { width, height, ratio: 1, step, look: LOOK });
      const at = `${width} by ${height}, step ${step}${how}`;
      assert.ok(boxes.length >= 164, `${at}: both grids are drawn`);
      for (const one of [...words, ...boxes]) assert.ok(one.left >= 0 && one.right <= width && one.top >= 0 && one.bottom <= height, `${at}: ${one.said ?? 'a square'} goes from ${one.left} to ${one.right}, and from ${one.top} down to ${one.bottom}`);
      if (square) assert.ok(Math.abs(boxes[0].right - boxes[0].left - (square - 1)) < 1e-9, `${at}: a square of ${boxes[0].right - boxes[0].left}`);
    }
});

test('the rows of "Many into one, in rounds" and of "Every total so far, in rounds" end over the words under them, for the longest list too', () => {
  for (const title of ['Many into one, in rounds', 'Every total so far, in rounds']) {
    const { stage, moments } = played(simulations.find(({ code }) => code.includes(`title: '${title}'`)).code);
    for (const [width, height] of SIZES)
      for (const { state, step, how } of moments) {
        const [words, boxes] = [[], []];
        stage.draw(noting(words, boxes), state, { width, height, ratio: 1, step, look: LOOK });
        const [lowest, line] = [Math.max(...boxes.map((one) => one.bottom)), words.at(-1)];
        assert.ok(lowest < line.top, `${title}, ${width} by ${height}, step ${step}${how}: a row goes down to ${lowest}, and "${line.said}" begins at ${line.top}`);
      }
  }
});

/** A simulation that counts its steps and draws with these words of code. */
const drawing = (draw, params = '') => `// It counts.
simContract({
  model: { meta: { name: 'count', title: 'Count', params: [${params}], measures: [{ name: 'at' }] }, init: ({ most = 0 }) => ({ at: 0, most }), step: (state) => ({ ...state, at: state.at + 1 }), measures: (state) => ({ at: state.at }) },
  stage: { kind: '2d', draw(c, state, view) { c.font = '10px sans-serif'; ${draw} } },
});`;

test('words that run past an edge or into others are named with the step they are first seen at, and words with room are not', () => {
  const astray = (draw, params) => wordsAstray(drawing(draw, params), [100, 60]);
  assert.deepEqual(astray("c.fillText('mmmm', 10, 20); c.fillText('mmmm', 10, 32); c.fillText('mm', 60, 20);"), []);
  assert.deepEqual(astray("c.fillText('mmmm', 70, 20);"), ['"mmmm" runs 9 past the right edge, from step 0']);
  assert.deepEqual(astray("c.textAlign = 'center'; c.fillText('mmmm', 10, 20);"), ['"mmmm" runs 9 past the left edge, from step 0']);
  assert.deepEqual(astray("c.textAlign = 'right'; c.fillText('mmmm', 30, 20);"), ['"mmmm" runs 9 past the left edge, from step 0']);
  assert.deepEqual(astray("c.fillText('mm', 10, 62);"), ['"mm" runs 2 past the bottom edge, from step 0']);
  assert.deepEqual(astray("c.fillText('mm', 10, 2);"), ['"mm" runs 4 past the top edge, from step 0']);
  assert.deepEqual(astray("c.fillText('mmmm', 10, 20); c.fillText('mm', 40, 22);"), ['"mmmm" runs 9 into "mm", from step 0']);
  assert.deepEqual(astray("c.fillText(`mm ${state.at}`, 65, 20);"), ['"mm 100" runs 7 past the right edge, from step 100'], 'a line whose number grows is one fault');
  assert.deepEqual(astray("c.save(); c.font = '40px sans-serif'; c.restore(); c.fillText('mmmm', 10, 20);"), [], 'and letters are as large as they are again');
  const most = "{ name: 'most', kind: 'number', default: 1, range: [1, 8, 1], says: 'How many letters it writes' }";
  assert.deepEqual(astray("c.fillText('m'.repeat(state.most), 32, 20);", most), ['"mmmmmmmm" runs 10 past the right edge, from step 0 with most at 8'], 'a parameter is turned to its ends');
  assert.deepEqual(astray("c.fillText('m'.repeat(state.most), 10, 20); c.fillText('mm', 60, 20);", most), ['"mmmmmmmm" runs 19 into "mm", from step 0 with most at 8'], 'and words are held off each other there too');
});

test('a simulation that cannot be drawn, or that moves its canvas, is refused and never passed over', () => {
  const refuses = (code, why) => assert.throws(() => wordsAstray(code, [100, 60]), why);
  refuses('// It says nothing.', /never called simContract/);
  refuses(drawing('nothing.here();'), /nothing is not defined/);
  refuses(drawing("c.translate(90, 0); c.fillText('mm', 0, 20);"), /it calls translate/);
  refuses(drawing("c.textBaseline = 'top'; c.fillText('mm', 0, 20);"), /its textBaseline is top/);
});
