// A course on graphics cards, from one coloured dot to how they are made quick. Each is a part of the project GPUs.
// Each text cell of a lesson is at most 150 words: what it is, why it is so, what to look at, and one thing to try. A lesson goes on in
// steps, each a shader of its own with its own check, its words above its file. What each begins with runs as it stands.

import type { Answer, Dots, ShaderLab } from '../labs.ts';

type Rgb = readonly [number, number, number];
type Check = NonNullable<ShaderLab['check']>;
/** The colour at a place of the small picture an answer is looked at in: x and y go from -1 to 1, with y up. */
function at({ size, rgb }: Dots, x: number, y: number): Rgb {
  const on = (one: number) => Math.max(0, Math.min(size - 1, Math.floor(((one + 1) / 2) * size)));
  const from = (on(-y) * size + on(x)) * 3;
  return [rgb[from]!, rgb[from + 1]!, rgb[from + 2]!];
}
const light = ([r, g, b]: Rgb): number => (r + g + b) / 3;
const lit = (dots: Dots, x: number, y: number): number => light(at(dots, x, y));
const yes = (says: string): Answer => ({ right: true, says });
const no = (says: string): Answer => ({ right: false, says });
/** Where a dot is, from -1 to 1 each way, with y up. */
const placeOf = (size: number, at: number): [number, number] => [((at % size) + 0.5) / size * 2 - 1, 1 - (Math.floor(at / size) + 0.5) / size * 2];
const alike = (one: Rgb, other: Rgb, by: number): boolean => one.every((each, k) => Math.abs(each - other[k]!) <= by);
const said = (one: number): string => one.toFixed(1).replace(/^-0\.0$/, '0.0');
/** The dots whose colour passes a test: how many, and where they lie on average. */
function blob({ size, rgb }: Dots, test: (colour: Rgb, x: number, y: number) => boolean): { count: number; x: number; y: number } {
  let [count, x, y] = [0, 0, 0];
  for (let one = 0; one < size * size; one += 1) {
    const [across, up] = placeOf(size, one);
    if (!test([rgb[one * 3]!, rgb[one * 3 + 1]!, rgb[one * 3 + 2]!], across, up)) continue;
    [count, x, y] = [count + 1, x + across, y + up];
  }
  return { count, x: count ? x / count : 0, y: count ? y / count : 0 };
}
/** How many lit pieces a row of dots has, at a height from -1 to 1, from the left edge or from a place across. */
function piecesAlong({ size, bright }: Dots, y: number, from = -1): number {
  const row = Math.max(0, Math.min(size - 1, Math.floor(((1 - y) / 2) * size)));
  let [count, was] = [0, false];
  for (let x = Math.max(0, Math.floor(((from + 1) / 2) * size)); x < size; x += 1) {
    const on = bright[row * size + x]! > 0.5;
    if (on && !was) count += 1;
    was = on;
  }
  return count;
}
/** Whether a picture is the same turned about its slanting middle line, as anything round about the middle is. */
function round({ size, bright }: Dots): boolean {
  let off = 0;
  for (let row = 0; row < size; row += 1) for (let x = 0; x < size; x += 1) off += Math.abs(bright[row * size + x]! - bright[(size - 1 - x) * size + (size - 1 - row)]!);
  return off / (size * size) < 0.05;
}
/** The brightest dot within so far of a place. */
function brightest({ size, bright }: Dots, x: number, y: number, far: number): number {
  let most = 0;
  bright.forEach((one, k) => {
    const [across, up] = placeOf(size, k);
    if (Math.hypot(across - x, up - y) <= far) most = Math.max(most, one);
  });
  return most;
}
/** How much a dot differs from the one to its right, on average: how rough the picture is. */
function roughness({ size, bright }: Dots): number {
  let sum = 0;
  for (let row = 0; row < size; row += 1) for (let x = 0; x + 1 < size; x += 1) sum += Math.abs(bright[row * size + x + 1]! - bright[row * size + x]!);
  return sum / (size * (size - 1));
}
/** How sharply the grey bends from dot to dot, beside how much it changes: fine detail, whatever the contrast. */
function fineness({ size, bright }: Dots): number {
  let [bend, change] = [0, 0];
  for (let row = 0; row < size; row += 1)
    for (let x = 1; x + 1 < size; x += 1) {
      const at = row * size + x;
      [bend, change] = [bend + Math.abs(bright[at + 1]! + bright[at - 1]! - 2 * bright[at]!), change + Math.abs(bright[at + 1]! - bright[at]!)];
    }
  return change ? bend / change : 0;
}
/** How closely the grey of the picture goes with a pattern, from -1 to 1; 0 where the picture is all one grey. */
function goesWith({ size, bright }: Dots, pattern: (x: number, y: number) => number): number {
  const of = Array.from(bright, (_, k) => pattern(...placeOf(size, k)));
  const mean = (all: ArrayLike<number>) => Array.from(all).reduce((sum, one) => sum + one, 0) / all.length;
  const [a, b] = [mean(bright), mean(of)];
  let [both, aa, bb] = [0, 0, 0];
  bright.forEach((one, k) => ([both, aa, bb] = [both + (one - a) * (of[k]! - b), aa + (one - a) ** 2, bb + (of[k]! - b) ** 2]));
  return aa < 1e-6 || bb < 1e-6 ? 0 : both / Math.sqrt(aa * bb);
}

/** A step after a lesson's first: its words, then its own file, the code it begins with, and its check. */
interface Step {
  words: string;
  file: string;
  start: string;
  check: Check;
}
/** A lesson, and its steps: the words of each stand above its file, as a notebook reads them. */
function lesson(id: string, title: string, start: string, says: string, check?: Check, steps: readonly Step[] = []): ShaderLab {
  const lab: ShaderLab = { kind: 'shader', id: `gpu-${id}`, file: id, title, start, lesson: says, ...(check ? { check } : {}) };
  if (!steps.length) return lab;
  const words = [says, `\`\`\`file\n${id}.glsl\n\`\`\``, ...steps.flatMap((one) => [one.words, `\`\`\`file anew\n${one.file}\n\`\`\``])].join('\n\n');
  const more = steps.map((one, at): ShaderLab => ({ kind: 'shader', id: `${lab.id}--${at + 2}`, file: one.file, title: `${title}, step ${at + 2}`, lesson: '', start: one.start, check: one.check }));
  return { ...lab, lesson: words, steps: more };
}

/** How fine the detail of clouds is, of whatever contrast: one layer of noise comes to about 0.38, two to 0.57, three to 0.86 and five
 *  to 1.0. Between are what the clouds' checks hold a picture to. */
const [FINER_THAN_ONE, FINER_THAN_TWO] = [0.47, 0.72];
/** How steep the hills of the neighbour lesson are, going right and going up: what their light goes with. */
const ACROSS = (x: number, y: number): number => Math.cos(x * 7) * Math.sin(y * 7);
/** The colour of the ray lesson's floor in the sun as time begins: it faces straight up, so it is the same everywhere. */
const FLOOR: Rgb = ((sun: number) => [0.9 * sun, 0.6 * sun, 0.4 * sun] as const)(1.5 / Math.hypot(1, 1.5, -1));
const UPWARD = (x: number, y: number): number => Math.sin(x * 7) * Math.cos(y * 7);

/** A block a text cell shows, as a textbook would (src/visuals.ts): a diagram or a simulation, fenced in the lesson's words. */
const shown = (kind: 'diagram' | 'sim', body: string): string => ['```' + kind, body.trim(), '```'].join('\n');

/** What 2 · Each one knows its place shows: one program, a different p for each dot, a different answer. */
const SAME_PROGRAM = shown('diagram', `
across
title: The same lines for every dot: only p is its own, and so is the answer
prog[The same colour of p]:::0 --> a(p.x = -1 gives 0, black):::1
prog --> b(p.x = 0 gives 0.5, grey):::1
prog --> c(p.x = 1 gives 1, white):::1
`);

/** What 3 · One question, two answers shows: the question each dot asks for itself. */
const ONE_QUESTION = shown('diagram', `
title: What every dot asks, at the same moment as all the others
dot[A dot, with its own p]:::0 --> q{Is p.x above 0?}:::2
q -- yes --> bright(Bright):::3
q -- no --> dark(Dark):::5
`);

/** What 2 · Chance without a memory shows: two dots of one cell come to the same grey, and neither asks the other. */
const SAME_CELL = shown('diagram', `
across
title: Two dots of one cell agree without a word: each works out the same number for itself
a[A dot at 0.10, 0.40]:::0 --> fa(floor of p times 6):::1 --> ca[Cell 0, 2]:::2 --> ha(chance):::3 --> ga[The same grey]:::4
b[A dot at 0.12, 0.45]:::0 --> fb(floor of p times 6):::1 --> cb[Cell 0, 2]:::2 --> hb(chance):::3 --> gb[The same grey]:::4
`);

/** What 6 · No dot can see another shows: each works out its neighbour's height itself, and nobody waits. */
const OWN_NEIGHBOUR = shown('diagram', `
title: Two dots side by side never talk: each works out both heights it needs
here[The dot at p]:::0 --> h1(height at p):::1
here --> h2(height at p + by):::1
h1 --> s1[its slope]:::2
h2 --> s1
next[The dot at p + by]:::0 --> h3(height at p + by):::1
next --> h4(height a little further on):::1
h3 --> s2[its slope]:::2
h4 --> s2
`);

/** What 1 · One small program shows: a few quick workers fill the picture dot by dot, and many fill it at once. */
const WORKERS = shown('sim', `
// A picture filled by workers: each round every worker colours one dot. A processor has a few workers and takes many rounds; a card
// has thousands, and one round is enough. Watch how many rounds the picture takes as the workers grow.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'workers', kind: 'number', default: 4, range: [1, 256, 1], says: 'How many dots are coloured in one round' },
          { name: 'side', kind: 'number', default: 16, range: [8, 32, 1], says: 'How many dots across the picture is, and as many up' },
        ],
        measures: [{ name: 'done' }, { name: 'rounds' }],
      },
      init: (params) => ({ workers: params.workers, side: params.side, done: 0, rounds: 0 }),
      step(state) {
        const all = state.side * state.side;
        if (state.done >= all) return state;
        return { ...state, done: Math.min(all, state.done + state.workers), rounds: state.rounds + 1 };
      },
      measures: (state) => ({ done: state.done, rounds: state.rounds }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const room = Math.min(view.width - 24, view.height - 48);
        const dot = room / state.side;
        const all = state.side * state.side;
        for (let at = 0; at < all; at += 1) {
          const fresh = at >= state.done - state.workers && at < state.done;
          c.fillStyle = at < state.done ? (fresh ? view.look.accent : view.look.inks[6]) : view.look.faint;
          c.fillRect(12 + (at % state.side) * dot, 12 + Math.floor(at / state.side) * dot, Math.max(1, dot - 1), Math.max(1, dot - 1));
        }
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(state.done + ' of ' + all + ' dots after ' + state.rounds + ' rounds, with ' + state.workers + ' workers', 12, view.height - 14);
      },
      says: (state) => state.done + ' dots coloured after ' + state.rounds + ' rounds.',
    },
  },
  { title: 'Few workers or many', steps: 80, rate: 8, charts: ['done'] },
);
`);

/** What 6 · Sixty pictures a second shows: nothing moves; each picture works out the ball's place from the clock alone. */
const PICTURES = shown('sim', `
// Nothing moves: each picture works out where the ball is from the time alone, x = 0.6 times cos of time. The faint balls are the
// pictures before. Watch how far apart they lie: fewer pictures a second, and the same swing is seen in larger jumps.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'pictures', kind: 'number', default: 12, range: [2, 60, 1], says: 'How many pictures are drawn in a second' },
          { name: 'speed', kind: 'number', default: 1, range: [0.2, 3], says: 'How quickly time goes, against the clock' },
        ],
        measures: [{ name: 'x' }, { name: 'time' }],
      },
      init: (params) => ({ rate: params.pictures, speed: params.speed, count: 0, seen: [0.6] }),
      step(state) {
        const count = state.count + 1;
        const x = 0.6 * Math.cos((count / state.rate) * state.speed);
        return { ...state, count, seen: [...state.seen, x].slice(-12) };
      },
      measures: (state) => ({ x: state.seen[state.seen.length - 1], time: state.count / state.rate }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const middle = view.width / 2;
        const half = (view.width - 80) / 2 / 0.8;
        const y = view.height / 2 - 10;
        c.strokeStyle = view.look.line;
        c.beginPath();
        c.moveTo(middle - 0.6 * half, y);
        c.lineTo(middle + 0.6 * half, y);
        c.stroke();
        state.seen.forEach((x, at) => {
          const last = at === state.seen.length - 1;
          c.fillStyle = last ? view.look.accent : view.look.faint;
          c.beginPath();
          c.arc(middle + x * half, y, last ? 14 : 8, 0, Math.PI * 2);
          c.fill();
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const time = state.count / state.rate;
        c.fillText('Picture ' + state.count + ', at ' + time.toFixed(2) + ' seconds: the ball is at ' + state.seen[state.seen.length - 1].toFixed(2), 12, view.height - 14);
      },
      says: (state) => 'Picture ' + state.count + ' of ' + state.rate + ' a second.',
    },
  },
  { title: 'Only pictures, one after another', steps: 120, rate: 12, charts: ['x'] },
);
`);

/** What 3 · A loop in every dot shows: one dot's z, round by round, until it leaves the circle of 2 or the rounds run out. */
const ORBIT = shown('sim', `
// One dot's loop, round by round: z begins at 0 and jumps about the plane, each round z times z plus c. The grey of the dot is how
// many rounds it stays inside the circle of 2. Watch a c near the edge of the shape: it wanders a long time before it leaves.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'cx', kind: 'number', default: -0.8, range: [-2, 0.45], says: 'Across, where the dot asks about' },
          { name: 'cy', kind: 'number', default: 0.2, range: [-1.2, 1.2], says: 'Up, where the dot asks about' },
          { name: 'most', kind: 'number', default: 40, range: [4, 100, 1], says: 'The most rounds, as MOST' },
        ],
        measures: [{ name: 'rounds' }, { name: 'far' }],
      },
      init: (params) => ({ cx: params.cx, cy: params.cy, most: params.most, path: [[0, 0]], rounds: 0, left: false }),
      step(state) {
        if (state.left || state.path.length > state.most) return state;
        const [x, y] = state.path[state.path.length - 1];
        const next = [x * x - y * y + state.cx, 2 * x * y + state.cy];
        const left = next[0] * next[0] + next[1] * next[1] > 4;
        return { ...state, path: [...state.path, next], left, rounds: left ? state.rounds : state.rounds + 1 };
      },
      measures: (state) => {
        const [x, y] = state.path[state.path.length - 1];
        return { rounds: state.rounds, far: Math.min(10, Math.hypot(x, y)) };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const scale = Math.min(view.width / 5.2, (view.height - 30) / 5.2);
        const [ox, oy] = [view.width / 2 + 0.5 * scale, (view.height - 30) / 2];
        const to = ([x, y]) => [ox + Math.max(-2.6, Math.min(2.6, x)) * scale, oy - Math.max(-2.6, Math.min(2.6, y)) * scale];
        c.strokeStyle = view.look.line;
        c.beginPath();
        c.arc(ox, oy, 2 * scale, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = view.look.inks[0];
        c.beginPath();
        state.path.forEach((one, at) => {
          const [px, py] = to(one);
          if (at) c.lineTo(px, py);
          else c.moveTo(px, py);
        });
        c.stroke();
        const [cx, cy] = to([state.cx, state.cy]);
        c.fillStyle = view.look.tints.orange;
        c.fillRect(cx - 4, cy - 4, 8, 8);
        const [zx, zy] = to(state.path[state.path.length - 1]);
        c.fillStyle = state.left ? view.look.error : view.look.accent;
        c.beginPath();
        c.arc(zx, zy, 5, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = state.left ? 'It flew away after ' + state.rounds + ' rounds.' : state.path.length > state.most ? 'Still inside after ' + state.most + ' rounds: white.' : 'Round ' + state.rounds + ': still inside the circle of 2.';
        c.fillText(said + ' The square is c.', 12, view.height - 12);
      },
      says: (state) => (state.left ? 'Left after ' + state.rounds + ' rounds.' : state.rounds + ' rounds so far, still inside.'),
    },
  },
  { title: 'One dot, round by round', steps: 40, rate: 3, charts: ['far'] },
);
`);

/** What 4 · Clouds shows: layers of noise added, each twice as fine and half as strong. */
const LAYERS = shown('sim', `
// Clouds from layers, along one line: each step adds noise twice as fine and half as strong as the one before. The faint line is the
// newest layer. Watch the large shape stay where it was while finer and finer wiggles are added to it.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'layers', kind: 'number', default: 5, range: [1, 7, 1], says: 'How many layers are added in the end' },
          { name: 'cells', kind: 'number', default: 4, range: [2, 8, 1], says: 'How many cells the first layer has across' },
        ],
        measures: [{ name: 'shown' }, { name: 'middle' }],
      },
      init(params, seed) {
        let random = seed;
        const corners = [];
        for (let k = 0; k < params.layers; k += 1) {
          const one = [];
          for (let n = 0; n <= params.cells * Math.pow(2, k); n += 1) {
            const [value, next] = drawn(random);
            random = next;
            one.push(value);
          }
          corners.push(one);
        }
        return { corners, cells: params.cells, layers: params.layers, shown: 0 };
      },
      step: (state) => ({ ...state, shown: Math.min(state.layers, state.shown + 1) }),
      measures: (state) => ({ shown: state.shown, middle: sum(state, 0.5, state.shown) }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const [left, wide, base, tall] = [12, view.width - 24, view.height - 40, view.height - 70];
        const line = (value, colour) => {
          c.strokeStyle = colour;
          c.beginPath();
          for (let n = 0; n <= 200; n += 1) {
            const y = base - value(n / 200) * tall;
            if (n) c.lineTo(left + (n / 200) * wide, y);
            else c.moveTo(left, y);
          }
          c.stroke();
        };
        if (state.shown) line((x) => layer(state, state.shown - 1, x) * Math.pow(0.5, state.shown), view.look.faint);
        line((x) => sum(state, x, state.shown), view.look.accent);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(state.shown + ' of ' + state.layers + ' layers: the finest has ' + state.cells * Math.pow(2, Math.max(0, state.shown - 1)) + ' cells', 12, view.height - 14);
      },
      says: (state) => state.shown + ' layers added.',
    },
  },
  { title: 'Layers of noise', steps: 7, rate: 1, charts: ['middle'] },
);
// One layer at x, from 0 to 1: chance at the corners of its cells, and smoothly between them, as noise does.
function layer(state, k, x) {
  const one = state.corners[k];
  const at = x * (one.length - 1);
  const n = Math.min(one.length - 2, Math.floor(at));
  const t = at - n;
  const soft = t * t * (3 - 2 * t);
  return one[n] + (one[n + 1] - one[n]) * soft;
}
function sum(state, x, count) {
  let all = 0;
  for (let k = 0; k < count; k += 1) all += layer(state, k, x) * Math.pow(0.5, k + 1);
  return all;
}
`);

/** What 7 · Into the picture shows: the march of one ray, seen from the side, each step as far as the nearest thing. */
const MARCH = shown('sim', `
// One ray, seen from the side: from your eye it goes as far as world says the nearest thing is, drawn as a circle, and asks again.
// No step can pass through anything. Watch a ray that only grazes the ball: its circles shrink, and it creeps in many small steps.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'aim', kind: 'number', default: 0.1, range: [-0.4, 0.6], says: 'How steeply the ray goes up, or down below 0' },
          { name: 'ball', kind: 'number', default: 1, range: [0.4, 1.4], says: 'How large the ball is' },
        ],
        measures: [{ name: 'steps' }, { name: 'gone' }],
      },
      init(params) {
        const long = Math.hypot(1, params.aim);
        return { way: [1 / long, params.aim / long], ball: params.ball, gone: 0, steps: 0, rings: [], end: null };
      },
      step(state) {
        if (state.end) return state;
        const at = [state.way[0] * state.gone, state.way[1] * state.gone];
        const near = Math.min(Math.hypot(at[0] - 4, at[1] - 0.2) - state.ball, at[1] + 1);
        if (near < 0.002) return { ...state, end: 'arrived' };
        if (state.gone > 12) return { ...state, end: 'gone too far' };
        return { ...state, rings: [...state.rings, [at[0], at[1], near]], gone: state.gone + near, steps: state.steps + 1 };
      },
      measures: (state) => ({ steps: state.steps, gone: state.gone }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const scale = Math.min((view.width - 24) / 12.5, (view.height - 40) / 4.6);
        const to = (x, y) => [12 + (x + 0.3) * scale, 12 + (3.2 - y) * scale];
        c.strokeStyle = view.look.line;
        c.beginPath();
        c.moveTo(...to(-0.3, -1));
        c.lineTo(...to(12.2, -1));
        c.stroke();
        c.fillStyle = view.look.inks[1];
        c.beginPath();
        c.arc(...to(4, 0.2), state.ball * scale, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = view.look.faint;
        for (const [x, y, r] of state.rings) {
          c.beginPath();
          c.arc(...to(x, y), Math.max(0.5, r * scale), 0, Math.PI * 2);
          c.stroke();
        }
        c.strokeStyle = view.look.accent;
        c.beginPath();
        c.moveTo(...to(0, 0));
        c.lineTo(...to(state.way[0] * state.gone, state.way[1] * state.gone));
        c.stroke();
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = state.end ? 'It has ' + state.end + ' after ' + state.steps + ' steps.' : 'Step ' + state.steps + ': it has gone ' + state.gone.toFixed(2) + '.';
        c.fillText(said, 12, view.height - 12);
      },
      says: (state) => state.steps + ' steps, ' + state.gone.toFixed(2) + ' gone.',
    },
  },
  { title: 'A ray, marched', steps: 60, rate: 4, charts: ['steps'] },
);
`);

/** What 5 · Soft edges shows: a hard step and a soft one, along a line out from the middle. */
const SOFT_STEP = `| far | step(far, 0.5) | 1.0 - smoothstep(0.3, 0.7, far) |
|---:|---:|---:|
| 0 | 1 | 1 |
| 0.2 | 1 | 1 |
| 0.3 | 1 | 1 |
| 0.4 | 1 | 0.84 |
| 0.5 | 1 | 0.5 |
| 0.6 | 0 | 0.16 |
| 0.7 | 0 | 0 |
| 0.9 | 0 | 0 |`;

/** What 4 · A circle that nobody draws shows in its last step: sin of the distance, along a line out from the middle. */
const WAVE = `| far | sin(far · 20) |
|---:|---:|
| 0 | 0 |
| 0.05 | 0.84 |
| 0.1 | 0.91 |
| 0.15 | 0.14 |
| 0.2 | -0.76 |
| 0.25 | -0.96 |
| 0.3 | -0.28 |
| 0.35 | 0.66 |
| 0.4 | 0.99 |
| 0.45 | 0.41 |
| 0.5 | -0.54 |
| 0.55 | -1 |
| 0.6 | -0.54 |`;

/** What 1 · Many, for the price of one shows: fract folding a line into the same cell over and over. */
const FOLD = `| x | x · 2 | fract(x · 2) |
|---:|---:|---:|
| -1 | -2 | 0 |
| -0.8 | -1.6 | 0.4 |
| -0.6 | -1.2 | 0.8 |
| -0.4 | -0.8 | 0.2 |
| -0.2 | -0.4 | 0.6 |
| 0 | 0 | 0 |
| 0.2 | 0.4 | 0.4 |
| 0.4 | 0.8 | 0.8 |
| 0.6 | 1.2 | 0.2 |
| 0.8 | 1.6 | 0.6 |
| 1 | 2 | 0 |`;

/** What 3 · A loop in every dot shows: eight dots side by side, across the shape's edge, and the rounds each needs. */
const GROUP = `| Dot of the group | Rounds it needs |
|---:|---:|
| 1 | 4 |
| 2 | 5 |
| 3 | 5 |
| 4 | 6 |
| 5 | 8 |
| 6 | 10 |
| 7 | 12 |
| 8 | 12 |`;

/** What 5 · Shapes are distances shows: both distances along the middle line, and what min and max make of them. */
const DISTANCES = `| x | disc a | box b | min(a, b) | max(a, b) |
|---:|---:|---:|---:|---:|
| -0.8 | 0.2 | 0.7 | 0.2 | 0.7 |
| -0.6 | 0 | 0.5 | 0 | 0.5 |
| -0.4 | -0.2 | 0.3 | -0.2 | 0.3 |
| -0.2 | -0.4 | 0.1 | -0.4 | 0.1 |
| 0 | -0.2 | -0.1 | -0.2 | -0.1 |
| 0.2 | 0 | -0.3 | -0.3 | 0 |
| 0.4 | 0.2 | -0.1 | -0.1 | 0.2 |
| 0.6 | 0.4 | 0.1 | 0.1 | 0.4 |
| 0.8 | 0.6 | 0.3 | 0.3 | 0.6 |`;

/** 1 · What a GPU is. */
export const GPU_1: readonly ShaderLab[] = [
  lesson('one', '1 · One small program, a million dots', `// This runs once for every dot of the picture.
vec3 colour(vec2 p) {
  return vec3(0.1, 0.3, 0.8);   // red, green and blue, from 0 to 1
}`, `The processor of your computer is a few very quick workers. A graphics card is **thousands of slower ones**, who all do the same thing at the same time.

What they do is this small program. Your card runs it once for every dot of the picture, and does so again for each new picture. A whole screen is two million dots.

${WORKERS}

It gives back one colour: how much red, green and blue light.

- The picture it draws is beside the lesson, on the right.
- Every dot gets the same answer here, so all of it is blue.

> **Try it.** Make it yellow. There is no number for yellow: which two lights make it?`,
    (dots) => {
      const [r, g, b] = at(dots, 0, 0);
      if (r > 0.6 && g > 0.5 && b < 0.4) return yes('Yellow. Red and green light together make it, and you told a whole picture of dots with one line.');
      if (b > 0.4) return no('There is blue in it still. That is the third number.');
      return no(`The middle has ${r.toFixed(1)} red and ${g.toFixed(1)} green. Yellow takes much of both.`);
    }, [{
      file: 'mixed.glsl',
      words: `## Light is not paint

Mix yellow paint with blue paint, and you get green. Paint takes light away. A screen gives light, and light **adds up**: each of the three numbers by itself.

Here \`made\` is half of yellow and half of blue. The left half of the picture shows your guess, and the right half what \`made\` comes to.

- Multiplying a colour by 0.5 halves each of its three numbers.
- Two colours added are added number by number: red to red, green to green, blue to blue.

> **Then.** Decide what colour \`made\` is before you look, and write it as three numbers in \`guess\`. Leave the other lines as they are.`,
      start: `vec3 colour(vec2 p) {
  vec3 yellow = vec3(1.0, 1.0, 0.0);
  vec3 blue = vec3(0.0, 0.0, 1.0);
  vec3 made = yellow * 0.5 + blue * 0.5;

  vec3 guess = vec3(0.0, 0.0, 0.0);     // what you decide made is

  if (abs(p.x) < 0.05) return vec3(0.0);  // a black line between the two
  if (p.x < 0.0) return guess;            // your guess, on the left
  return made;                            // what it is, on the right
}`,
      check(dots) {
        const [left, right, between] = [at(dots, -0.5, 0), at(dots, 0.5, 0), at(dots, 0, 0)];
        if (!alike(right, [0.5, 0.5, 0.5], 0.04) || light(between) > 0.05) return no('The right half is not what made comes to any more. Change only the line of guess, and leave the others as they came.');
        if (light(left) < 0.03) return no('The left half is black: guess is still nothing. Write in it the three numbers you decide made is.');
        if (left[1]! > left[0]! + 0.2 && left[1]! > left[2]! + 0.2) return no('Your guess is green, as paint would be. Work made out one number at a time: what is half of the red of yellow, and half of the red of blue, together?');
        if (!alike(left, right, 0.04)) return no(`Your guess is (${said(left[0]!)}, ${said(left[1]!)}, ${said(left[2]!)}), and made is not that. Work it out for red, then green, then blue.`);
        return yes('Grey. Half of yellow is (0.5, 0.5, 0) and half of blue is (0, 0, 0.5): together every light is at a half. Light adds up, where paint takes away.');
      },
    }]),
  lesson('place', '2 · Each one knows its place', `vec3 colour(vec2 p) {
  // p.x is -1 at the left, 0 in the middle and 1 at the right.
  float across = p.x * 0.5 + 0.5;       // now 0 to 1
  return vec3(across);                  // the same for all three lights
}`, `If every worker ran the same program on the same numbers, every dot would look the same. One thing differs: **p, where the dot is**.

\`p\` is two numbers. \`p.x\` says how far across, \`p.y\` how far up. The middle is (0, 0), and the longer side of the picture goes on a little past 1.

${SAME_PROGRAM}

- A colour goes from 0 to 1, and \`p.x\` from -1 to 1. So the line halves it and adds a half.
- Nobody goes over the picture from left to right. Each dot works out its own grey, all at once.

> **Try it.** Make it dark at the bottom and bright at the top.`,
    (dots) => {
      const [top, low, left, right] = [lit(dots, 0, 0.85), lit(dots, 0, -0.85), lit(dots, -0.85, 0), lit(dots, 0.85, 0)];
      if (top - low > 0.5 && Math.abs(left - right) < 0.15) return yes('Bright at the top. You changed one letter, and every dot asked another question.');
      if (low - top > 0.5) return no('It is the wrong way up: p.y is greater at the top. Is there a minus too many?');
      if (Math.abs(right - left) > 0.3) return no('It still changes from left to right. Which part of p says how far up a dot is?');
      return no('Top and bottom are much the same yet.');
    }, [{
      file: 'corners.glsl',
      words: `## Two numbers, two lights

A dot has two numbers for where it is, and a colour has three lights. Nothing says they must all ask the same question.

Here \`across\` and \`up\` both go from 0 to 1. Only red is given one so far: it grows to the right, and the other two lights are off.

- Each light is one number of \`vec3\`, in the order red, green, blue.
- Give two lights two questions, and no two dots in the picture have the same colour.

> **Then.** Let green grow towards the top, as red grows to the right. Before you run it, decide what colour the top right corner will be.`,
      start: `vec3 colour(vec2 p) {
  float across = p.x * 0.5 + 0.5;       // 0 at the left, 1 at the right
  float up = p.y * 0.5 + 0.5;           // 0 at the bottom, 1 at the top
  return vec3(across, 0.0, 0.0);        // red grows to the right
}`,
      check(dots) {
        const [low, right, top, both] = [at(dots, -0.9, -0.9), at(dots, 0.9, -0.9), at(dots, -0.9, 0.9), at(dots, 0.9, 0.9)];
        if (right[0]! < 0.8 || low[0]! > 0.2) return no('Red should still grow to the right, as it came. Leave its number as across.');
        if (Math.max(...[low, right, top, both].map((one) => one[2]!)) > 0.2) return no('There is blue in it. Green is the second number of vec3, and blue the third.');
        if (low[1]! - top[1]! > 0.6) return no('Green grows towards the bottom. Which of the two goes from 0 at the bottom to 1 at the top?');
        if (top[1]! < 0.8) return no('There is no green at the top left yet. Give the second number of vec3 a place to grow with.');
        if (low[1]! > 0.2 || right[1]! > 0.2) return no('There is green at the bottom too. It should grow with how high a dot is, and with nothing else.');
        return yes('The top right is yellow: full red and full green light. Every dot has a colour of its own, from two numbers it already had.');
      },
    }]),
  lesson('if', '3 · One question, two answers', `vec3 colour(vec2 p) {
  vec3 dark = vec3(0.05, 0.07, 0.15);
  vec3 bright = vec3(1.0, 0.7, 0.3);

  if (p.x > 0.0) return bright;
  return dark;
}`, `A shape is a question with two answers: **am I in it or not?**

Here each dot asks whether it is right of the middle. Half of them say yes.

${ONE_QUESTION}

- \`>\` asks "greater than". \`&&\` means "and": both sides have to be true. \`||\` means "or".
- The line between the two halves is drawn by nobody. It is only where the answers change.

> **Try it.** Light only the quarter at the top right. How many questions does a dot have to ask?`,
    (dots) => {
      const [a, b, c, d] = [lit(dots, 0.5, 0.5), lit(dots, -0.5, 0.5), lit(dots, -0.5, -0.5), lit(dots, 0.5, -0.5)];
      const on = (one: number) => one > 0.4;
      if (on(a) && !on(b) && !on(c) && !on(d)) return yes('One quarter. Two questions, joined with "and".');
      if (on(a) && on(d) && !on(b)) return no('The whole right half is lit. Ask about p.y as well.');
      if (on(a) && on(b)) return no('Too much is lit. With || one true answer is enough; with && it takes both.');
      return no('The top right is not lit. Right is where p.x is above 0, and top is where p.y is.');
    }, [{
      file: 'band.glsl',
      words: `## A band that is not there

This one is meant to light a band across the middle, from -0.2 up to 0.2. Nothing is lit.

The picture says nothing about why. The question does: read it aloud for one dot, say at \`p.y\` of 0.1, and answer each half of it.

- \`&&\` is true only where both halves are true for the **same** dot.

> **Then.** Mend the question, so that the band across the middle is lit and the rest stays dark.`,
      start: `vec3 colour(vec2 p) {
  vec3 dark = vec3(0.05, 0.07, 0.15);
  vec3 bright = vec3(1.0, 0.7, 0.3);

  // A band across the middle: from -0.2 up to 0.2.
  if (p.y > 0.2 && p.y < -0.2) return bright;
  return dark;
}`,
      check(dots) {
        const on = (x: number, y: number) => lit(dots, x, y) > 0.4;
        const [band, edge, above, below] = [on(0, 0.1) && on(0, -0.1), on(-0.9, 0) && on(0.9, 0), on(0, 0.5), on(0, -0.5)];
        if (!band && above && below) return no('Everything but the band is lit. That is the dots above 0.2 or below -0.2: the band is the dots that are neither.');
        if (!band && !above && !below && !on(0.5, 0)) return no('Nothing is lit yet. Can one dot be above 0.2 and below -0.2 at once?');
        if (band && !edge) return no('The band stands upright. It goes across: which part of p says how high a dot is?');
        if (above || below) return no('Too much is lit: the band ends at 0.2 above the middle and at -0.2 below it.');
        if (!band) return no('The middle is not lit. A dot at 0.1 or at -0.1 belongs to the band.');
        return yes('A band. A dot is in it where it is above -0.2 and below 0.2: two questions that are both true only between the two lines.');
      },
    }, {
      file: 'diagonal.glsl',
      words: `## Asking one number about another

A question need not compare a number with a number written in the code. It can compare a dot's two numbers with each other.

Where \`p.y\` and \`p.x\` are the same, a dot lies on a slanting line, from the bottom left corner to the top right one. On one side of it, \`p.y\` is the greater; on the other, \`p.x\` is.

> **Further.** Light the half of the picture above that slanting line, and leave the half below it dark.`,
      start: `vec3 colour(vec2 p) {
  vec3 dark = vec3(0.05, 0.07, 0.15);
  vec3 bright = vec3(1.0, 0.7, 0.3);

  if (p.y > 0.0) return bright;
  return dark;
}`,
      check(dots) {
        const on = (x: number, y: number) => lit(dots, x, y) > 0.4;
        const above = [[-0.5, 0.5], [0.5, 0.7], [-0.5, -0.3], [0.8, 0.9]] as const;
        const below = [[0.5, -0.5], [0.5, 0.3], [-0.5, -0.7], [-0.8, -0.9]] as const;
        const [up, down] = [above.filter(([x, y]) => on(x, y)).length, below.filter(([x, y]) => on(x, y)).length];
        if (up === 4 && down === 0) return yes('A slant, and still nobody drew it: each dot asked whether it is higher than it is far across.');
        if (up === 0 && down === 4) return no('The other half is lit: below the line, p.x is the greater.');
        if (on(0.5, 0.3) && !on(-0.5, -0.3) && on(-0.9, 0.1) && !on(0.9, -0.1)) return no('It is cut straight across. The line rises as it goes right: compare p.y with p.x, and not with 0.');
        if (up + down === 8 || up + down === 0) return no(up ? 'All of it is lit. Only the half above the slanting line should be.' : 'Nothing is lit. The half above the slanting line should be.');
        return no('The edge does not run from the bottom left corner to the top right one. On it, p.y and p.x are the same.');
      },
    }]),
  lesson('circle', '4 · A circle that nobody draws', `vec3 colour(vec2 p) {
  float far = length(p);        // how far this dot is from the middle

  if (far < 0.5) return vec3(1.0, 0.75, 0.3);
  return vec3(0.04, 0.06, 0.14);
}`, `What is a circle? **All the places that are equally far from one place.**

So a dot need not know anything of circles. It measures how far it is from the middle, and compares.

- \`length(p)\` is that distance. It is the old rule of the right triangle: the root of x·x + y·y.
- The circle would be as good on a picture ten times as large. Nothing about it is stored.

> **Try it.** Make a ring: lit only from 0.4 to 0.6 from the middle, and dark inside.`,
    (dots) => {
      const [middle, ring, out] = [lit(dots, 0, 0), (lit(dots, 0.5, 0) + lit(dots, 0, 0.5) + lit(dots, -0.5, 0)) / 3, lit(dots, 0.85, 0)];
      if (ring > 0.4 && middle < 0.3 && out < 0.3) return yes('A ring, from one distance and two comparisons.');
      if (middle > 0.4) return no('The middle is lit still. A dot of the ring is also farther than 0.4.');
      if (out > 0.4) return no('It is lit outside the ring. It has to be nearer than 0.6 too.');
      return no('There is no light at 0.5 from the middle, where the ring should be.');
    }, [{
      file: 'oval.glsl',
      words: `## Stretch the space, not the shape

A shape here is only a question about distance. Change how the distance is measured, and the shape changes with it.

\`squeezed\` is where the dot believes it is. Each of its two numbers is multiplied by one of its own. Both are 1, so a dot believes the truth, and the shape is a circle of 0.4.

What happens to the shape if a dot believes it is twice as far across as it is? Think it through for a dot at (0.3, 0) before you run anything.

> **Then.** Change only line 2, to make an oval that reaches 0.8 to either side and 0.4 up and down.`,
      start: `vec3 colour(vec2 p) {
  vec2 squeezed = p * vec2(1.0, 1.0);   // how much each way counts
  float far = length(squeezed);

  if (far < 0.4) return vec3(1.0, 0.75, 0.3);
  return vec3(0.04, 0.06, 0.14);
}`,
      check(dots) {
        const on = (x: number, y: number) => lit(dots, x, y) > 0.4;
        const wide = on(0.65, 0) && on(-0.65, 0);
        const high = on(0, 0.3) && !on(0, 0.5) && !on(0, -0.5);
        if (wide && high && !on(0.9, 0) && !on(0.5, 0.35)) return yes('An oval twice as wide as high. A dot that counts its distance across at half is lit twice as far out: stretch the space one way, and the shape grows the other.');
        if (on(0, 0.3) && !on(0.3, 0)) return no('It is narrow and tall. A dot that believes it is twice as far across is out of the circle sooner, so the shape shrinks that way.');
        if (!wide && high && on(0.3, 0)) return no('It is a circle still. Which of the two numbers in line 2 says how distance across counts?');
        if (wide && !high) return no('It is too high: up and down it should still reach 0.4, and no further. Leave the second number as it came.');
        return no('It should reach 0.8 to either side and 0.4 up and down. Change only line 2.');
      },
    }, {
      file: 'rings.glsl',
      words: `## Rings from a wave

A circle is one distance compared with one number. Give the distance to \`sin\` instead, and it goes up and down as the distance grows: a bright ring each time it is up.

\`sin\` goes up and down once in 6.2832. So how many rings there are says how quickly \`far\` takes it round.

${WAVE}

- Here it is \`far * 20.0\`. Count the rings between the middle and the right edge.

> **Further.** Make exactly five bright rings between the middle and the right edge, at 1. Work the number out before you try it.`,
      start: `vec3 colour(vec2 p) {
  float far = length(p);
  float wave = sin(far * 20.0);         // up and down, as far grows

  return vec3(wave * 0.5 + 0.5);        // -1 to 1 made 0 to 1
}`,
      check(dots) {
        const rings = piecesAlong(dots, 0, 0);
        if (!round(dots)) return no('It is not round any more. Leave far as it came, and change only the number it is multiplied by.');
        if (rings === 5) return yes('Five. One ring is one turn of sin, 6.2832, so five between 0 and 1 take about 31: five times as quick. Every dot knows which ring it is in from its distance alone.');
        return no(`${rings === 1 ? 'There is 1 bright ring' : `There are ${rings} bright rings`} between the middle and the right edge. sin goes round once in 6.2832: how quickly must far take it round for five?`);
      },
    }]),
  lesson('edge', '5 · Soft edges', `vec3 colour(vec2 p) {
  float far = length(p);

  // step gives 1 where far is below 0.5, and 0 everywhere else.
  float inside = step(far, 0.5);

  return vec3(inside);
}`, `Look closely at the edge: it is a staircase. A dot is wholly in or wholly out, and dots are square.

The way out is to let an answer be **between yes and no**.

\`smoothstep(a, b, x)\` is 0 where x is below \`a\`, 1 above \`b\`, and goes gently from one to the other in between. \`1.0 -\` in front of it turns it round.

${SOFT_STEP}

- Make the two numbers almost the same, and the edge is clean.
- Far apart, and it is a glow.

> **Try it.** Give the disc a soft glow: full in the middle, and nothing left at 0.8.`,
    (dots) => {
      const middle = lit(dots, 0, 0);
      const out = lit(dots, 0.9, 0);
      let between = 0;
      for (const one of dots.bright) if (one > 0.15 && one < 0.85) between += 1;
      const part = between / dots.bright.length;
      if (middle > 0.8 && out < 0.15 && part > 0.1) return yes('A glow. Every dot between the two numbers gives an answer between yes and no.');
      if (middle < 0.5 && out > 0.5) return no('It is inside out: dark in the middle. Put 1.0 - in front of smoothstep.');
      if (part <= 0.1) return no('The edge is sharp still. Use smoothstep, with two numbers that are well apart.');
      return no(out >= 0.15 ? 'There is light left outside 0.8.' : 'The middle is not full. The first number is where it begins to fade.');
    }, [{
      file: 'softring.glsl',
      words: `## A soft "and"

In the lesson before, a ring took \`&&\`: farther than one number, and nearer than another. A soft answer is a number from 0 to 1, and \`&&\` takes only true or false.

What does take two numbers? Think of yes as 1 and no as 0. Which sum of two of them is 1 only where both are 1, and 0 where either is 0? It works for the numbers between as well.

Here \`out_\` is 0 inside 0.3, 1 outside 0.4, and soft between.

> **Then.** Make a soft ring: dark in the middle, full from 0.4 to 0.5, and fading to nothing at 0.7.`,
      start: `vec3 colour(vec2 p) {
  float far = length(p);

  // 0 inside 0.3, 1 outside 0.4, and soft between.
  float out_ = smoothstep(0.3, 0.4, far);

  return vec3(out_);
}`,
      check(dots) {
        const ring = Math.min(lit(dots, 0.45, 0), lit(dots, 0, 0.45), lit(dots, -0.45, 0), lit(dots, 0, -0.45));
        const [middle, beyond] = [lit(dots, 0, 0), Math.max(lit(dots, 0.75, 0), lit(dots, 0, -0.75))];
        let between = 0;
        for (const one of dots.bright) if (one > 0.15 && one < 0.85) between += 1;
        if (middle > 0.15) return no('The middle is lit. It should be dark, as out_ already makes it.');
        if (beyond > 0.15) return no('It is lit outside 0.7 still. The ring needs a second answer, which is 1 inside 0.5 and fades to 0 at 0.7.');
        if (ring < 0.85) return no('The ring is not full at 0.45. Where both answers are 1, the light should be full.');
        if (between / dots.bright.length < 0.08) return no('The edges are hard. Both answers should be soft, from smoothstep.');
        return yes('A soft ring. Multiplying two soft answers is a soft and: full where both are full, nothing where either is nothing, and between where they fade.');
      },
    }]),
  lesson('time', '6 · Sixty pictures a second', `vec3 colour(vec2 p) {
  // time is how many seconds have gone by.
  vec2 ball = vec2(0.6 * cos(time), 0.0);

  float far = length(p - ball);         // how far from the ball
  float inside = 1.0 - smoothstep(0.14, 0.16, far);

  return vec3(0.04, 0.05, 0.1) + inside * vec3(0.4, 0.9, 1.0);
}`, `Nothing moves here. There is only **another picture**, and another, with a little more \`time\` in each.

No dot remembers what it was. It works out where the ball is now, from the clock alone.

${PICTURES}

Count what that takes. A full screen is 1920 × 1080 dots. At sixty pictures a second your program runs **124 million times a second**. That is why a graphics card has so many workers.

- \`cos(time)\` swings between -1 and 1.
- \`p - ball\` is where the dot is as seen from the ball.

> **Try it.** Let the ball go round in a circle, and begin at the top. \`sin\` is the same swing as \`cos\`, a quarter of a turn behind.`,
    (dots) => {
      const ball = blob(dots, (colour) => light(colour) > 0.4);
      const there = (x: number, y: number) => Math.hypot(ball.x - x, ball.y - y) < 0.1;
      if (ball.count < 20 || ball.count > 400) return no('There is no ball to be seen. Keep the lines that draw it, and change only where it is.');
      if (there(0, 0.6)) return yes('It begins at the top. Your answer is looked at as time begins, when cos is 1 and sin is 0: watch the picture to see it go round.');
      if (there(0.6, 0)) return no('It begins at the right, where it began before. As time begins, cos is 1 and sin is 0: which of them belongs to the height?');
      if (there(0, -0.6)) return no('It begins at the bottom. Is there a minus too many?');
      return no(`It begins at about (${said(ball.x)}, ${said(ball.y)}). At the top is (0, 0.6).`);
    }, [{
      file: 'later.glsl',
      words: `## Where will it be?

No dot remembers where the ball was. Each works out where it is from \`time\` alone. So nothing stops it from asking where the ball will be later: it only adds to the time.

You can work it out as well. A whole turn is 6.2832, so 4.7124 is three quarters of one.

- The blue ball is where it will be three quarters of a turn from now.
- The orange ball is your guess. Where they lie on each other, both colours show.

> **Then.** Decide where the ball will be three quarters of a turn from now, and write it in \`guess\`. Work it out before you look.`,
      start: `vec3 colour(vec2 p) {
  float later = time + 4.7124;          // three quarters of a turn from now
  vec2 ball = vec2(0.6 * cos(later), 0.6 * sin(later));
  vec2 guess = vec2(0.0, 0.0);          // where you decide it will be

  float b = 1.0 - smoothstep(0.14, 0.16, length(p - ball));
  float g = 1.0 - smoothstep(0.14, 0.16, length(p - guess));
  return vec3(0.04, 0.05, 0.1) + b * vec3(0.0, 0.0, 0.9) + g * vec3(0.9, 0.5, 0.0);
}`,
      check(dots) {
        const ball = blob(dots, ([, , b]) => b > 0.5);
        const guess = blob(dots, ([r]) => r > 0.5);
        if (ball.count < 20 || ball.count > 400 || Math.hypot(ball.x, ball.y + 0.6) > 0.1) return no('The blue ball is not where it was. Leave lines 2 and 3 as they came: only guess is yours.');
        if (guess.count < 20 || guess.count > 400) return no('There is no orange ball, your guess, to be seen. Leave the lines that draw it as they came.');
        const [x, y] = [guess.x, guess.y];
        if (Math.hypot(x - ball.x, y - ball.y) < 0.08) return yes('Three quarters of a turn on, cos is 0 and sin is -1: the bottom. A dot could ask that too, and needs nothing from the picture before.');
        if (Math.hypot(x, y) < 0.08) return no('Your guess is still the middle. Work out cos and sin of three quarters of a turn: where is that on a circle?');
        return no(`Your guess is at about (${said(x)}, ${said(y)}), and the blue ball is not. A quarter of a turn is the top: where are three quarters?`);
      },
    }]),
];

/** 2 · Thinking in parallel. */
export const GPU_2: readonly ShaderLab[] = [
  lesson('repeat', '1 · Many, for the price of one', `vec3 colour(vec2 p) {
  // fract keeps only what is after the point: 1.7 becomes 0.7.
  vec2 cell = fract(p * 2.0) - 0.5;     // each cell has a middle of its own

  float far = length(cell);
  return vec3(1.0 - smoothstep(0.3, 0.34, far));
}`, `On an ordinary processor you would draw many circles with a loop. Here you **fold the space** instead.

\`fract\` counts up to 1 and begins again. After it, every dot believes it is in the one and only cell. It draws one circle, in its own cell.

${FOLD}

- Four circles or four million, each dot does the same work. The picture costs the same.
- This is the first habit of thinking in parallel: do not go to the things. Let each place ask what is there.

> **Try it.** Put ten circles in a row across the picture. It is 2 wide, from -1 to 1.`,
    (dots) => {
      let most = 0;
      for (let row = 0; row < dots.size; row += 1) {
        let [runs, was] = [0, false];
        for (let x = 0; x < dots.size; x += 1) {
          const on = dots.bright[row * dots.size + x]! > 0.5;
          if (on && !was) runs += 1;
          was = on;
        }
        most = Math.max(most, runs);
      }
      if (most === 10) return yes('Ten across, and as many rows as there is room for. No dot drew more than one.');
      return no(`There are ${most} in a row. The picture is 2 wide, so a number n in p * n gives 2 times n of them.`);
    }, [{
      file: 'row.glsl',
      words: `## Fold one way only

\`fract\` folds whatever it is given. Given all of \`p\`, it folds both ways, and the cells fill the picture: five across and five up and down here. The \`+ 0.5\` only moves the folds, so that one cell sits in the very middle.

\`cell\` is two numbers, and each may be made in its own way. One may be folded, and the other not.

- A circle stays round only where both numbers of \`cell\` grow as fast as each other.

> **Then.** Keep only the row of five across the middle, with nothing above or below it. The circles should stay as round and as large as they are.`,
      start: `vec3 colour(vec2 p) {
  vec2 cell = fract(p * 2.5 + 0.5) - 0.5;   // folded both ways

  float far = length(cell);
  return vec3(1.0 - smoothstep(0.3, 0.34, far));
}`,
      check(dots) {
        const [middle, above, below] = [piecesAlong(dots, 0), piecesAlong(dots, 0.4) + piecesAlong(dots, 0.8), piecesAlong(dots, -0.4) + piecesAlong(dots, -0.8)];
        if (middle === 0) return no('There is no row across the middle any more. Where p.y is 0, cell.y should be 0 too.');
        if (above || below) return no('There are circles above or below the middle yet. fract folds whichever number it is given.');
        if (middle !== 5) return no(`There are ${middle} across the middle, and there should be 5, as there were.`);
        if (lit(dots, 0, 0.2) > 0.5 || lit(dots, 0, -0.2) > 0.5) return no('The circles are stretched up and down. cell.y has to grow as fast as cell.x does: p.y times as much as p.x.');
        return yes('One row. Folded across and not up and down, every dot believes it is in the one middle row, and there is only one.');
      },
    }]),
  lesson('chance', '2 · Chance without a memory', `// Scrambles two numbers into one between 0 and 1.
float chance(vec2 cell) {
  return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

vec3 colour(vec2 p) {
  vec2 cell = floor(p * 6.0);           // which cell this dot is in
  float lucky = chance(cell);
  return vec3(lucky);
}`, `All the dots of a cell should agree on its grey. But they cannot talk to each other, and nothing is stored. How do they agree?

They all **work out the same number** from the same start: the number of the cell. \`floor\` gives it, and \`chance\` scrambles it.

${SAME_CELL}

It looks like luck and is not. The same cell gives the same number, every time and to everyone. Such a function is called a **hash**.

> **Try it.** Let about one cell in four be white, and all the others black. Every dot has its number already: what is there to ask of it?`,
    (dots) => {
      let [on, between] = [0, 0];
      for (const one of dots.bright) {
        if (one > 0.85) on += 1;
        else if (one > 0.15) between += 1;
      }
      const all = dots.bright.length;
      if (between / all > 0.12) return no('There are greys yet. Compare lucky with a number, and the answer is only yes or no.');
      const part = on / all;
      if (part > 0.12 && part < 0.42) return yes(`${Math.round(part * 100)} in a hundred are white. Nobody handed out the luck, and all the dots of a cell agree.`);
      return no(`${Math.round(part * 100)} in a hundred are white. One in four has a number above 0.75.`);
    }, [{
      file: 'cells.glsl',
      words: `## Three lights, one number

This is meant to give each cell a colour of its own. Every cell is grey.

Look at what it asks: three times, the same thing of the same \`chance\`. A hash has no memory and no dice. What does it answer when it is asked the same question again?

- \`chance\` is a sum like any other. It changes its answer only where what it is given changes.

> **Then.** Mend it, so that each cell gets three numbers of its own, one for each light, and all the dots of a cell still agree.`,
      start: `float chance(vec2 cell) {
  return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

vec3 colour(vec2 p) {
  vec2 cell = floor(p * 6.0);
  // Meant to give each cell a colour of its own.
  return vec3(chance(cell), chance(cell), chance(cell));
}`,
      check({ size, rgb }) {
        let [coloured, differ] = [0, 0];
        for (let one = 0; one < size * size; one += 1) {
          const [r, g, b] = [rgb[one * 3]!, rgb[one * 3 + 1]!, rgb[one * 3 + 2]!];
          if (Math.max(r, g, b) - Math.min(r, g, b) > 0.25) coloured += 1;
          if ((one + 1) % size && Math.abs(r - rgb[one * 3 + 3]!) + Math.abs(g - rgb[one * 3 + 4]!) + Math.abs(b - rgb[one * 3 + 5]!) > 0.1) differ += 1;
        }
        if (differ / (size * size) > 0.3) return no('The colour changes inside a cell. All its dots should ask chance about the cell, from floor, and not about where they are.');
        if (coloured / (size * size) < 0.3) return no('The cells are grey yet: the three lights get the same number. Ask chance three different things about the same cell.');
        return yes('A colour for every cell. Asked about the cell and about two places beside it, chance gives three answers, and every dot of the cell works out the same three.');
      },
    }]),
  lesson('loop', '3 · A loop in every dot', `vec3 colour(vec2 p) {
  const int MOST = 12;

  vec2 c = p * 1.3 - vec2(0.6, 0.0);
  vec2 z = vec2(0.0);
  int rounds = 0;

  for (int i = 0; i < MOST; i++) {
    z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
    if (dot(z, z) > 4.0) break;         // it has flown away
    rounds++;
  }
  return vec3(float(rounds) / float(MOST));
}`, `A dot may loop as much as it likes. This one asks: if I take this step over and over, do I **fly away**? How soon is its grey.

It is the Mandelbrot set, from three lines of sums.

${ORBIT}

- Dots outside leave after two or three rounds. Dots inside go all the way.
- The workers of a card go **in step, in groups**. One that is done early waits for the slowest of its group. So the edge of the shape costs the most.

Eight dots side by side, across the edge, as one group of workers takes them:

${GROUP}

> **Try it.** Set \`MOST\` to 200. What becomes sharper, and what stays as it was?`,
    (dots) => {
      const [inside, corner] = [lit(dots, 0, 0), Math.max(lit(dots, 0.9, 0.9), lit(dots, -0.9, -0.9))];
      if (inside < 0.9) return no('The middle of the shape is not white. Those dots never fly away: leave the loop as it came, and change only MOST.');
      if (corner > 0.05) return no('The dots far outside are as grey as before. MOST is still small: they leave after a round or two, and grey is rounds out of MOST.');
      return yes('The outside went nearly black: a dot that leaves after one round is now 1 of 200. The edge shows more of its curls, and the middle cost 200 rounds a dot.');
    }, [{
      file: 'trace.glsl',
      words: `## Trace it by hand

A dot's loop is only sums, and you can do them on paper. Then you know what the card will say before it says it.

Here every dot asks about the same place, \`c = (0.5, 0)\`. With nothing in y, each round is only \`z · z + 0.5\`.

- \`z\` begins at 0.
- A round is counted only where \`z\` is still near after it: \`x · x + y · y\` no more than 4.
- The left half shows your guess, the right half what the loop did. Grey is rounds out of 8.

> **Then.** On paper, follow \`z\` round by round, and count the rounds the loop counts. Write that in \`GUESS\`, and only then run it.`,
      start: `vec3 colour(vec2 p) {
  const int MOST = 12;
  const int GUESS = 0;                  // how many rounds you traced on paper

  vec2 c = vec2(0.5, 0.0);              // one place, the same for every dot
  vec2 z = vec2(0.0);
  int rounds = 0;
  for (int i = 0; i < MOST; i++) {
    z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
    if (dot(z, z) > 4.0) break;
    rounds++;
  }
  if (abs(p.x) < 0.05) return vec3(0.0);            // a black line between the two
  if (p.x < 0.0) return vec3(float(GUESS) / 8.0);   // your guess, on the left
  return vec3(float(rounds) / 8.0);                 // what it did, on the right
}`,
      check(dots) {
        const [guess, did, between] = [lit(dots, -0.5, 0), lit(dots, 0.5, 0), lit(dots, 0, 0)];
        if (Math.abs(did - 0.5) > 0.03 || between > 0.05) return no('The right half is not what the loop does as it came. Leave c and the loop as they are: only GUESS is yours.');
        if (guess < 0.03) return no('GUESS is still 0. Follow z on paper: 0.5 after the first round, then 0.5 · 0.5 + 0.5, and so on.');
        if (Math.abs(guess - did) > 0.03) return no(`You traced ${Math.round(guess * 8)} rounds, and the loop counted another number. Write z down after every round, and look for the first one whose square is above 4.`);
        return yes('Four: 0.5, 0.75, 1.06 and 1.63 are counted, and the next is 3.15, whose square is far above 4. The card did those sums for every dot at once, and each got the same.');
      },
    }]),
  lesson('noise', '4 · Clouds', `float chance(vec2 cell) {
  return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

// Chance at the corners of a cell, and smoothly between them.
float noise(vec2 at) {
  vec2 cell = floor(at);
  vec2 in_ = smoothstep(0.0, 1.0, fract(at));
  float low = mix(chance(cell), chance(cell + vec2(1.0, 0.0)), in_.x);
  float high = mix(chance(cell + vec2(0.0, 1.0)), chance(cell + vec2(1.0, 1.0)), in_.x);
  return mix(low, high, in_.y);
}

vec3 colour(vec2 p) {
  float cloud = noise(p * 4.0 + time * 0.2);
  return mix(vec3(0.1, 0.2, 0.45), vec3(1.0), cloud);
}`, `Luck alone is snow on a screen. Nature is luck that is **smooth**: near places are alike.

So give luck only to the corners of each cell. A dot asks all four corners, and mixes them by how near it is to each.

- \`mix(a, b, 0.5)\` is half way between two.
- Four dots side by side ask much the same corners, and each works them out for itself. On a card that is often quicker than sharing.

> **Try it.** Add a second noise, twice as fine (\`p * 8.0\`) and half as strong. Divide the sum by 1.5, so that it is never above 1. Is it more like a cloud?`,
    (dots) => {
      const [fine, white] = [fineness(dots), dots.bright.filter((one) => one > 0.97).length / dots.bright.length];
      if (Math.max(...dots.bright) - Math.min(...dots.bright) < 0.2) return no('It is all one colour. Keep the first noise, and add the second to it.');
      if (white > 0.02) return no('Parts of it are pure white: the sum of the two goes above 1. The largest it can be is 1 and a half: divide by that.');
      if (fine < FINER_THAN_ONE) return no('It is as smooth as before. The second noise is twice as fine: noise(p * 8.0), half as strong.');
      return yes('Rough at two sizes, as clouds are: the large shapes from the first, the frayed edges from the second.');
    }, [{
      file: 'layers.glsl',
      words: `## Five layers, one loop

Each layer is the same sum at another size: twice as fine as the one before, and half as strong. That is what a loop is for.

${LAYERS}

Count what it costs. Every layer asks four corners, so five layers are twenty \`chance\` for every dot, sixty times a second. A card does not mind: none of it waits for anything.

- \`strong\` begins at a half. Five halvings add up to just under 1, so nothing needs dividing.
- \`at\` is where the first layer looks.

> **Then.** Write the loop: five layers, each twice as fine as the one before and half as strong, added up in \`cloud\`.`,
      start: `float chance(vec2 cell) {
  return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 at) {
  vec2 cell = floor(at);
  vec2 in_ = smoothstep(0.0, 1.0, fract(at));
  float low = mix(chance(cell), chance(cell + vec2(1.0, 0.0)), in_.x);
  float high = mix(chance(cell + vec2(0.0, 1.0)), chance(cell + vec2(1.0, 1.0)), in_.x);
  return mix(low, high, in_.y);
}

vec3 colour(vec2 p) {
  float cloud = 0.0;
  float strong = 0.5;                   // how much the next layer counts
  vec2 at = p * 4.0;                    // where the first layer looks
  // Add five layers here.
  return mix(vec3(0.1, 0.2, 0.45), vec3(1.0), cloud);
}`,
      check(dots) {
        const [fine, white] = [fineness(dots), dots.bright.filter((one) => one > 0.97).length / dots.bright.length];
        if (Math.max(...dots.bright) - Math.min(...dots.bright) < 0.2) return no('It is all one blue: nothing is added to cloud yet.');
        if (white > 0.02) return no('Parts of it are pure white: the layers add up to more than 1. Does strong halve every round?');
        if (fine < FINER_THAN_ONE) return no('It is as smooth as one layer. Does each round look at a finer one, with at twice what it was?');
        if (fine < FINER_THAN_TWO) return no('It has the detail of two layers or so, and not of five. Does the loop go round five times?');
        return yes('Five layers in five lines. Fine detail on large shapes is how clouds, hills and marble are drawn, and every dot works out all of it alone.');
      },
    }]),
  lesson('distance', '5 · Shapes are distances', `float disc(vec2 p, float r) {
  return length(p) - r;                 // below 0 inside, above 0 outside
}
float box(vec2 p, float r) {
  vec2 d = abs(p) - r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec3 colour(vec2 p) {
  float a = disc(p + vec2(0.2, 0.0), 0.4);
  float b = box(p - vec2(0.2, 0.0), 0.3);
  float d = min(a, b);                  // both together

  float inside = 1.0 - smoothstep(0.0, 0.01, d);
  return mix(vec3(0.05, 0.07, 0.15), vec3(0.5, 0.9, 0.8), inside);
}`, `Until now a shape said yes or no. Let it say more: **how far it is to its edge**. Below 0 is inside.

Then shapes can be put together with the simplest sums there are.

- \`min(a, b)\`: what is nearer. That is both shapes as one.
- \`max(a, b)\`: only where they overlap.
- \`-b\` turns a shape inside out.

Along the middle line, the two distances and what the sums make of them:

${DISTANCES}

Whole worlds are made so, and letters on a map stay sharp by it at any size.

> **Try it.** Cut the box out of the disc, so that a bite is missing from it.`,
    (dots) => {
      const [disc, both, box] = [lit(dots, -0.45, 0), lit(dots, 0.08, 0), lit(dots, 0.4, 0)];
      const on = (one: number) => one > 0.4;
      if (on(disc) && !on(both) && !on(box)) return yes('A bite is missing. Inside the disc, and outside the box: max(a, -b).');
      if (on(box) && on(disc)) return no('Both shapes are there still. Which sum keeps only what is in both?');
      if (!on(disc) && on(both)) return no('That is where they overlap. Turn the box inside out first, with a minus.');
      if (!on(disc) && on(box)) return no('That is the box with the disc cut out. Turn the other one round.');
      return no('There is little left of it. It should be in the disc, and not in the box.');
    }, [{
      file: 'grown.glsl',
      words: `## A distance can be moved

A distance says more than in or out: it says **how far**. That number can be changed like any other.

A dot that is told it is nearer the edge than it is will count itself inside sooner. Every dot is told the same, so the whole edge moves out, by as much as they were told, everywhere at once.

Here are both shapes as one again, with \`min\`.

> **Then.** Grow both shapes by 0.1 all round, with one change to one line. Then look at the box's corners: why are they round now?`,
      start: `float disc(vec2 p, float r) {
  return length(p) - r;                 // below 0 inside, above 0 outside
}
float box(vec2 p, float r) {
  vec2 d = abs(p) - r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec3 colour(vec2 p) {
  float a = disc(p + vec2(0.2, 0.0), 0.4);
  float b = box(p - vec2(0.2, 0.0), 0.3);
  float d = min(a, b);                  // both together

  float inside = 1.0 - smoothstep(0.0, 0.01, d);
  return mix(vec3(0.05, 0.07, 0.15), vec3(0.5, 0.9, 0.8), inside);
}`,
      check(dots) {
        const on = (x: number, y: number) => lit(dots, x, y) > 0.4;
        if (!on(-0.2, 0) || !on(0.3, 0)) return no('The shapes are gone. Keep both, together with min, and grow them.');
        if (on(0.85, 0) || on(-0.85, 0) || on(0, 0.75)) return no('They have grown far too much. 0.1 all round is all.');
        if (!on(0.57, 0) && !on(-0.67, 0)) return no(on(0.45, 0) ? 'They are the size they were. Tell every dot that it is 0.1 nearer the edge than it is.' : 'They have shrunk. Nearer the edge is less distance, not more.');
        if (!on(0.57, 0)) return no('The disc grew, and the box did not. Change the distance of both together.');
        if (!on(-0.67, 0)) return no('The box grew, and the disc did not. Change the distance of both together.');
        if (on(0.58, 0.39)) return no('The corners of the box are sharp: you made the box larger. Take 0.1 from the distance instead, and look at a corner.');
        return yes('Grown, with round corners. Every dot within 0.1 of the box is lit now, and near a corner those dots lie on a circle round it.');
      },
    }, {
      file: 'outline.glsl',
      words: `## Only the edge

Where the distance is 0, a dot is on the edge. Inside it is below 0, and outside above.

A line along the edge is the dots that are near it, on either side. For such a line, how far is all that counts: which side a dot is on does not matter. One sum turns -0.02 and 0.02 into the same number.

- Lines drawn so stay sharp at any size, which is how letters on a map are drawn.

> **Further.** Draw only the outline of the two shapes together: a thin line where the distance is near 0, with the inside dark.`,
      start: `float disc(vec2 p, float r) {
  return length(p) - r;                 // below 0 inside, above 0 outside
}
float box(vec2 p, float r) {
  vec2 d = abs(p) - r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec3 colour(vec2 p) {
  float a = disc(p + vec2(0.2, 0.0), 0.4);
  float b = box(p - vec2(0.2, 0.0), 0.3);
  float d = min(a, b);                  // both together

  float inside = 1.0 - smoothstep(0.0, 0.01, d);
  return mix(vec3(0.05, 0.07, 0.15), vec3(0.5, 0.9, 0.8), inside);
}`,
      check(dots) {
        const [disc, box, out] = [lit(dots, -0.25, 0), lit(dots, 0.3, 0.05), lit(dots, 0.85, 0.85)];
        const edges = [brightest(dots, -0.6, 0, 0.05), brightest(dots, 0.35, 0.3, 0.05), brightest(dots, -0.2, 0.4, 0.05), brightest(dots, 0.5, -0.1, 0.05)];
        if (disc > 0.4 || box > 0.4) return no('The inside is still filled. A dot well inside is far from the edge too, only on the other side of it.');
        if (out > 0.4) return no('It is lit far outside the shapes. Only the dots near the edge should be.');
        if (Math.min(...edges) < 0.4) return no('The outline is missing in places. Every dot within about 0.02 of the edge should be lit, inside it and outside.');
        return yes('An outline, from the same two distances. Nearness on either side is what abs gives, and a line has no inside.');
      },
    }]),
  lesson('neighbour', '6 · No dot can see another', `float height(vec2 p) {
  return sin(p.x * 7.0) * sin(p.y * 7.0);
}

vec3 colour(vec2 p) {
  float by = 0.01;
  float here = height(p);
  float beside = height(p + vec2(by, 0.0));
  float slope = (beside - here) / by;   // how steep it is, going right

  return vec3(0.5 - slope * 0.07);
}`, `This is a land of hills with light on it. To know how steep it is, a dot has to compare itself with the one beside it.

It **cannot ask it**. They all work at the same moment, and the other has no answer yet.

So it works out the neighbour's height itself. Each height is then made twice, and nobody waits.

${OWN_NEIGHBOUR}

That is the second habit: on a graphics card, **doing a thing again is often cheaper than waiting for it**.

> **Try it.** The light comes from the left. Let it come from above. Which neighbour does a dot need now?`,
    (dots) => {
      const [side, above] = [Math.abs(goesWith(dots, ACROSS)), Math.abs(goesWith(dots, UPWARD))];
      if (side < 0.3 && above < 0.3) return no('There is no light on the hills to be seen. Keep the slope, and the grey that is made from it.');
      if (above > 0.8 && side < 0.3) return yes('Lit from above. The dot works out the height of the one above it, which it cannot ask, and compares.');
      if (side > 0.8) return no('The light still comes from the side. The neighbour here is beside the dot: which one lies above it?');
      return no('The light comes from a slant. Compare a dot only with the one straight above it.');
    }, [{
      file: 'near.glsl',
      words: `## How near is a neighbour?

This is the same land, lit from the side, as it began. One number is wrong, and the light falls in the wrong places: on some tops, and in some valleys.

A slope is how much the height changes over a short way. Measure it over a long way, and it says something about another place: a hill from top to valley here is less than 0.5 wide.

> **Then.** Find the number that is wrong, and mend it, so that the light falls on the slopes again.`,
      start: `float height(vec2 p) {
  return sin(p.x * 7.0) * sin(p.y * 7.0);
}

vec3 colour(vec2 p) {
  float by = 0.5;                       // how far off the neighbour is
  float here = height(p);
  float beside = height(p + vec2(by, 0.0));
  float slope = (beside - here) / by;   // how steep it is, going right

  return vec3(0.5 - slope * 0.07);
}`,
      check(dots) {
        const [side, above] = [goesWith(dots, ACROSS), Math.abs(goesWith(dots, UPWARD))];
        if (Math.abs(side) < 0.3 && above < 0.3 && roughness(dots) < 0.001) return no('There is no light on the hills to be seen. Keep the slope, and the grey that is made from it.');
        if (above > 0.5) return no('The light comes from above now. It should come from the side, as it came: mend only the number that is wrong.');
        if (side > 0.3) return no('The light comes from the other side. Leave the sum of slope as it came, and mend only the number that is wrong.');
        if (side > -0.9) return no('The light still misses the slopes. How far off is the neighbour, next to a hill that is less than 0.5 wide?');
        return yes('The light is on the slopes again. A neighbour a short way off says how steep it is here; one half a hill away says how much higher another place is.');
      },
    }]),
  lesson('ray', '7 · Into the picture', `float world(vec3 at) {
  float ball = length(at - vec3(0.0, 0.0, 3.0)) - 1.0;
  float floor_ = at.y + 1.0;
  return min(ball, floor_);             // how far to whatever is nearest
}

vec3 colour(vec2 p) {
  vec3 way = normalize(vec3(p, 1.5));   // a ray from your eye through this dot
  float gone = 0.0;
  for (int i = 0; i < 80; i++) gone += world(way * gone);
  if (gone > 20.0) return vec3(0.35, 0.5, 0.7);

  vec3 at = way * gone;
  vec2 e = vec2(0.001, 0.0);            // how steep it is there, three ways
  vec3 up = normalize(vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx)) - world(at));
  vec3 sun = normalize(vec3(cos(time), 1.5, -1.0));
  return vec3(0.9, 0.6, 0.4) * max(dot(up, sun), 0.1);
}`, `All you have learned, in one picture with **depth**.

Each dot sends a ray out of your eye. \`world\` says how far it is to the nearest thing, so the ray can safely go that far. It asks again, and goes on, until it has arrived.

${MARCH}

- Eighty steps for every dot, sixty times a second, and the card does not mind.
- How steep it is where the ray arrived says how much sun it gets. That is the neighbour trick, in three directions.

> **Try it.** Put a second ball beside the first, smaller. \`world\` is the only place that knows what there is.`,
    (dots) => {
      const [sky, ground]: [Rgb, Rgb] = [[0.35, 0.5, 0.7], FLOOR];
      const thing = (colour: Rgb) => !alike(colour, sky, 0.03) && !alike(colour, ground, 0.03);
      const first = blob(dots, (colour, x, y) => Math.hypot(x, y) < 0.5 && thing(colour)).count;
      const second = blob(dots, (colour, x, y) => Math.hypot(x, y) > 0.62 && thing(colour)).count;
      if (first < 400) return no('The first ball is gone, or hidden. Keep it in the middle, and put the second beside it.');
      if (second < 15) return no('There is one ball still. world gives how far it is to the nearest thing: of the ball, the floor, and one more.');
      if (second > first) return no('The second ball looks larger than the first. Make it smaller, or put it further away.');
      return yes('Two balls, and the second is lit and shaded with no line about it: every ray asks world, and world knows of it.');
    }, [{
      file: 'depth.glsl',
      words: `## How far each ray went

\`gone\` is how far a dot's ray went before it arrived. It is a number like any other, and a number can be shown as a grey.

Such a picture of depth is made by nearly every game, beside the picture you see. It is how a card knows what stands in front of what, and where to put fog or a blur.

- Near is to be white, and far dark. A ray that went 10 or further is black.

> **Then.** Show \`gone\` as a grey, in place of the light. Before you run it, decide: is the floor at the bottom of the picture lighter or darker than the ball?`,
      start: `float world(vec3 at) {
  float ball = length(at - vec3(0.0, 0.0, 3.0)) - 1.0;
  float floor_ = at.y + 1.0;
  return min(ball, floor_);             // how far to whatever is nearest
}

vec3 colour(vec2 p) {
  vec3 way = normalize(vec3(p, 1.5));
  float gone = 0.0;
  for (int i = 0; i < 80; i++) gone += world(way * gone);
  if (gone > 20.0) return vec3(0.35, 0.5, 0.7);

  vec3 at = way * gone;
  vec2 e = vec2(0.001, 0.0);
  vec3 up = normalize(vec3(world(at + e.xyy), world(at + e.yxy), world(at + e.yyx)) - world(at));
  vec3 sun = normalize(vec3(cos(time), 1.5, -1.0));
  return vec3(0.9, 0.6, 0.4) * max(dot(up, sun), 0.1);
}`,
      check(dots) {
        const [middle, far, near] = [at(dots, 0, 0), lit(dots, 0.8, -0.3), lit(dots, 0.8, -0.8)];
        if (Math.max(...middle) - Math.min(...middle) > 0.08) return no('It still shows the light, in colour. Show gone instead, as a grey.');
        if (light(middle) < 0.3 && far > light(middle)) return no('Near is dark here, and far is light. Turn it round: white near, black at 10.');
        if (Math.abs(light(middle) - 0.8) > 0.08) return no(`The middle of the ball is ${said(light(middle))} grey. It is 2 away, so it should be 0.8: 1 less a tenth of gone.`);
        if (Math.abs(far - 0.43) > 0.08 || Math.abs(near - 0.77) > 0.08) return no('The ball is right, and the floor is not. Show gone the same way for every dot.');
        return yes('A picture of depth. The bottom of the floor is about as near as the ball, and it darkens towards the horizon, where rays go furthest.');
      },
    }, {
      file: 'steps.glsl',
      words: `## Which dots cost the most

Each dot marches until it has arrived. Here the loop stops as soon as it is there, or has gone too far, and \`steps\` counts how many steps that took.

Not every dot takes as many. The workers of a card go in groups, in step, and a group waits for its slowest. So where the costly dots are says where the time goes.

> **Then.** Show \`steps\` as a grey: black for none, white for 80. Before you run it, decide where it will be brightest, and why.`,
      start: `float world(vec3 at) {
  float ball = length(at - vec3(0.0, 0.0, 3.0)) - 1.0;
  float floor_ = at.y + 1.0;
  return min(ball, floor_);             // how far to whatever is nearest
}

vec3 colour(vec2 p) {
  vec3 way = normalize(vec3(p, 1.5));
  float gone = 0.0;
  int steps = 0;                        // how many steps this dot took
  for (int i = 0; i < 80; i++) {
    float near = world(way * gone);
    if (near < 0.001 || gone > 20.0) break;   // it has arrived, or gone too far
    gone += near;
    steps++;
  }
  return vec3(0.0);                     // show steps here
}`,
      check(dots) {
        const [middle, rim, horizon] = [lit(dots, 0, 0), Math.max(brightest(dots, 0.53, 0.05, 0.04), brightest(dots, -0.53, 0.05, 0.04)), brightest(dots, 0.8, -0.03, 0.05)];
        if (Math.max(...dots.bright) < 0.05) return no('It is all black: nothing is shown yet. Make steps a float, out of 80.');
        if (middle > 0.5) return no('Almost all of it is white. steps goes up to 80, and a light only up to 1.');
        if (rim < middle + 0.2 || horizon < middle + 0.2) return no('That does not look like steps out of 80. The middle of the ball takes few, and its edge and the far floor many.');
        return yes('The edge of the ball and the far floor are the dearest. A ray that only grazes something is told again and again that it is near, and creeps. Its group waits for it.');
      },
    }]),
];
