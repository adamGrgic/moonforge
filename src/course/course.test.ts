import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wordsOf } from '../colours.ts';
import type { Dots, ShaderLab } from '../labs.ts';
import { piecesOf } from '../notebook.ts';
import { SETS } from '../tree.ts';
import { GPU_1, GPU_2 } from './gpu.ts';
import { diagramProblem, simProblems, visualsIn, withoutVisuals } from '../visuals.ts';
import { LABS } from '../labs.ts';
import { readdirSync } from 'node:fs';
import { partsIn } from '../../scripts/courses.mjs';

const COURSE = [...GPU_1, ...GPU_2];
/** Every lesson, and every step after its first, each a shader with its own file. */
const EVERY = COURSE.flatMap((one) => [one, ...((one.steps ?? []) as ShaderLab[])]);
const nameOf = (one: ShaderLab): string => (one.file!.endsWith('.glsl') ? one.file! : `${one.file}.glsl`);
/** The text cells of a lesson: its words between the files it names. */
const cellsOf = (one: ShaderLab): string[] => one.lesson.split(/```file[^\n]*\n[^\n]*\n```/).map((cell) => cell.trim()).filter(Boolean);

test('no two lessons of anything that comes with the app have one id, and each file is named apart in its project', () => {
  // A first lesson that is a part of its own, Assembly's or GPUs', is the same lesson under the same id, numbered by its place there.
  const ids = new Map<string, string>();
  for (const one of Object.values(SETS).flat()) assert.equal(ids.get(one.id) ?? one.start, one.start, one.id), ids.set(one.id, one.start);
  for (const id of ids.keys()) assert.match(`l-${id}`, /^[a-z0-9-]{1,40}$/);
  for (const part of [GPU_1, GPU_2]) {
    const files = part.flatMap((one) => [one, ...((one.steps ?? []) as ShaderLab[])].map(nameOf));
    assert.equal(new Set(files).size, files.length, files.join(' '));
  }
});

test('each text cell is short, the first ends with one thing to try and every other with one more, and each lesson is numbered in its part', () => {
  for (const part of [GPU_1, GPU_2]) part.forEach((one, at) => {
    const cells = cellsOf(one);
    assert.equal(cells.length, 1 + (one.steps?.length ?? 0), `${one.id}: a text cell above each file`);
    cells.forEach((cell, k) => {
      // What a cell shows, a diagram, a table or a simulation, is not among the words it is read by.
      const words = withoutVisuals(cell).replace(/[`*>#|]/g, ' ').split(/\s+/).filter(Boolean).length;
      assert.ok(words <= 150, `${one.id}, cell ${k + 1}: ${words} words`);
      assert.match(cell, k ? /\n\n> \*\*(Then|Further|Try it)\.\*\* [^\n]+$/ : /\n\n> \*\*Try it\.\*\* [^\n]+$/, `${one.id}, cell ${k + 1}`);
      if (k) assert.match(cell, /^## \S/, `${one.id}, cell ${k + 1} has a heading the index can name it by`);
    });
    assert.ok(one.title.startsWith(`${at + 1} · `), one.title);
    assert.doesNotMatch(one.lesson + [one, ...(one.steps ?? [])].map((each) => each.start).join(''), /—|\t/, one.id);
  });
});

test('every lesson shows something its picture does not: each diagram is read, each table has its numbers, and each simulation plays', () => {
  for (const one of [...GPU_1, ...GPU_2]) {
    const shown = visualsIn(one.lesson);
    const tables = one.lesson.match(/^\|[-:| ]+\|$/gm) ?? [];
    assert.ok(shown.length + tables.length > 0, `${one.id} shows nothing besides its words and its picture`);
    for (const { kind, text } of shown) {
      if (kind === 'diagram') assert.equal(diagramProblem(text), null, `${one.id}: its diagram`);
      else assert.deepEqual(simProblems(text), [], `${one.id}: its simulation`);
    }
    // A table is read as a chart where a column holds numbers: every row as long as its head, and a number in each of its cells.
    for (const table of one.lesson.split(/\n(?!\|)/).filter((block) => /^\|.*\|$/m.test(block) && block.trim().startsWith('|'))) {
      const rows = table.trim().split('\n').map((row) => row.split('|').slice(1, -1).map((cell) => cell.trim()));
      for (const row of rows.slice(2)) {
        assert.equal(row.length, rows[0]!.length, `${one.id}: a row of its table`);
        for (const cell of row) assert.ok(Number.isFinite(Number(cell)), `${one.id}: ${cell} in its table is a number`);
      }
    }
  }
});

test('a lesson of several steps is a notebook: its words, its file, then the words and the file of each step, under ids of its own', () => {
  for (const one of COURSE) {
    if (!one.steps?.length) continue;
    const files = [one, ...(one.steps as ShaderLab[])].map((each) => ({ id: each.id, kind: each.kind, name: nameOf(each), text: each.start }));
    assert.deepEqual(piecesOf(one.lesson, files).map((piece) => piece.file ?? piece.kind), ['words', one.id, ...one.steps.flatMap((step) => ['words', step.id])], one.id);
    one.steps.forEach((step, at) => {
      assert.equal(step.id, `${one.id}--${at + 2}`);
      assert.ok((step as ShaderLab).check, `${step.id} has a check`);
    });
  }
  assert.ok(COURSE.every((one) => one.steps?.length), 'every lesson goes on past its first step');
});

test('its code stays in its window, and every line of it can be read for its colours', () => {
  for (const one of EVERY) for (const line of one.start.split('\n')) {
    assert.ok(line.length <= 100, `${one.id}: ${line}`);
    wordsOf(one.kind, line);
  }
});

const plain = (r: number, g: number, b: number) => ({ size: 64, bright: new Float32Array(4096).fill((r + g + b) / 3), rgb: Float32Array.from({ length: 4096 * 3 }, (_, at) => [r, g, b][at % 3]!) });
test('an empty picture is no answer to anything, and is told what to look at', () => {
  for (const one of EVERY) for (const shade of [0, 0.5, 1]) if (one.check) {
    const said = one.check(plain(shade, shade, shade));
    assert.equal(said.right, false, `${one.id} at ${shade}`);
    assert.match(said.says, /^[A-Z0-9].*[.?]$/);
  }
  assert.equal(GPU_1[0]!.check!(plain(0.9, 0.8, 0.1)).right, true);
});

// What each shader draws, copied into JavaScript: as its check is given it, at time 0, 64 dots a side.
type Vec = [number, number, number];
const drawn = (colour: (x: number, y: number) => Vec): Dots => {
  const size = 64;
  const rgb = new Float32Array(size * size * 3);
  const bright = Float32Array.from({ length: size * size }, (_, at) => {
    const [x, y] = [((at % size) + 0.5) / size * 2 - 1, 1 - (Math.floor(at / size) + 0.5) / size * 2];
    const [r, g, b] = colour(x, y).map((each) => Math.min(1, Math.max(0, each))) as Vec;
    rgb.set([r, g, b], at * 3);
    return (r + g + b) / 3;
  });
  return { size, bright, rgb };
};
const grey = (one: number): Vec => [one, one, one];
const fract = (one: number) => one - Math.floor(one);
const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixed = (a: Vec, b: Vec, t: number): Vec => a.map((one, k) => mix(one, b[k]!, t)) as Vec;
const added = (...all: Vec[]): Vec => all.reduce((sum, one) => sum.map((each, k) => each + one[k]!) as Vec);
const times = (one: Vec, by: number): Vec => one.map((each) => each * by) as Vec;
type Step = ShaderLab & { check: NonNullable<ShaderLab['check']> };
const stepOf = (lab: ShaderLab, n: number) => lab.steps![n - 2] as Step;
const checked = (lab: ShaderLab) => lab as Step;
const [one, place, choice, circle, edge, clock] = GPU_1;
const [repeat, chance, loop, clouds, distance, neighbour, ray] = GPU_2;

test('light is not paint: the guess is right only where it is what half of yellow and half of blue come to', () => {
  const step = stepOf(one!, 2);
  const made: Vec = added(times([1, 1, 0], 0.5), times([0, 0, 1], 0.5));
  const picture = (guess: Vec, truth = made) => drawn((x) => (Math.abs(x) < 0.05 ? grey(0) : x < 0 ? guess : truth));
  assert.match(step.check(picture(grey(0))).says, /black: guess is still nothing/);
  assert.match(step.check(picture([0, 0.5, 0])).says, /as paint would be/);
  assert.match(step.check(picture([0.5, 0.5, 0])).says, /Your guess is \(0\.5, 0\.5, 0\.0\)/);
  assert.match(step.check(picture(made, made.map((each) => each / 2) as Vec)).says, /Change only the line of guess/);
  assert.equal(step.check(picture(made)).right, true);
});

test('two numbers, two lights: green grows to the top as red grows to the right, and not to the bottom or in blue', () => {
  const step = stepOf(place!, 2);
  const picture = (shade: (across: number, up: number) => Vec) => drawn((x, y) => shade(x * 0.5 + 0.5, y * 0.5 + 0.5));
  assert.match(step.check(picture((across) => [across, 0, 0])).says, /no green at the top left/);
  assert.match(step.check(picture((across, up) => [across, 1 - up, 0])).says, /towards the bottom/);
  assert.match(step.check(picture((across, up) => [across, 0, up])).says, /There is blue in it/);
  assert.equal(step.check(picture((across, up) => [across, up, 0])).right, true);
});

const [dark, bright]: [Vec, Vec] = [[0.05, 0.07, 0.15], [1, 0.7, 0.3]];
const asked = (question: (x: number, y: number) => boolean) => drawn((x, y) => (question(x, y) ? bright : dark));
test('break it, then mend it: the band is lit where a dot is above -0.2 and below 0.2, not where it is either', () => {
  const step = stepOf(choice!, 2);
  assert.match(step.check(asked((_, y) => y > 0.2 && y < -0.2)).says, /Nothing is lit yet/);
  assert.match(step.check(asked((_, y) => y > 0.2 || y < -0.2)).says, /Everything but the band/);
  assert.match(step.check(asked((x) => x > -0.2 && x < 0.2)).says, /stands upright/);
  assert.match(step.check(asked((_, y) => y > -0.4 && y < 0.6)).says, /Too much is lit/);
  assert.equal(step.check(asked((_, y) => y > -0.2 && y < 0.2)).right, true);
});

test('a dot may compare its two numbers: the half above the slanting line, and not the half above the middle', () => {
  const step = stepOf(choice!, 3);
  assert.match(step.check(asked((_, y) => y > 0)).says, /cut straight across/);
  assert.match(step.check(asked((x, y) => x > y)).says, /other half/);
  assert.match(step.check(asked((x, y) => y > -x)).says, /does not run from the bottom left/);
  assert.equal(step.check(asked((x, y) => y > x)).right, true);
});

test('stretch the space, not the shape: counting distance across at half makes the oval wide, and at twice makes it narrow', () => {
  const step = stepOf(circle!, 2);
  const oval = (across: number, up: number) => drawn((x, y) => (Math.hypot(x * across, y * up) < 0.4 ? [1, 0.75, 0.3] : [0.04, 0.06, 0.14]));
  assert.match(step.check(oval(1, 1)).says, /a circle still/);
  assert.match(step.check(oval(2, 1)).says, /narrow and tall/);
  assert.match(step.check(oval(0.5, 0.5)).says, /too high/);
  assert.equal(step.check(oval(0.5, 1)).right, true);
});

test('a soft and: two soft answers multiplied make a soft ring, and hard edges or one answer alone do not', () => {
  const step = stepOf(edge!, 2);
  const ring = (shade: (far: number) => number) => drawn((x, y) => grey(shade(Math.hypot(x, y))));
  assert.match(step.check(ring((far) => smooth(0.3, 0.4, far))).says, /lit outside 0.7 still/);
  assert.match(step.check(ring((far) => (far > 0.35 && far < 0.6 ? 1 : 0))).says, /edges are hard/);
  assert.equal(step.check(ring((far) => smooth(0.3, 0.4, far) * (1 - smooth(0.5, 0.7, far)))).right, true);
});

const ballAt = (bx: number, by: number) => drawn((x, y) => added([0.04, 0.05, 0.1], times([0.4, 0.9, 1], 1 - smooth(0.14, 0.16, Math.hypot(x - bx, y - by)))));
test('the ball begins at the top only where the height swings with cos, which is 1 as time begins', () => {
  const check = checked(clock!).check;
  const [c, s] = [Math.cos(0), Math.sin(0)];
  assert.match(check(ballAt(0.6 * c, 0)).says, /at the right, where it began before/);
  assert.match(check(ballAt(0.6 * c, 0.6 * s)).says, /at the right/, 'round, but from the right');
  assert.match(check(ballAt(0, -0.6 * c)).says, /at the bottom/);
  assert.equal(check(ballAt(0.6 * s, 0.6 * c)).right, true);
});

test('predict, then run: the guess lies on the ball three quarters of a turn on, at the bottom', () => {
  const step = stepOf(clock!, 2);
  const later = 0 + 4.7124;
  const picture = (guess: [number, number], ball: [number, number] = [0.6 * Math.cos(later), 0.6 * Math.sin(later)]) =>
    drawn((x, y) => {
      const b = 1 - smooth(0.14, 0.16, Math.hypot(x - ball[0], y - ball[1]));
      const g = 1 - smooth(0.14, 0.16, Math.hypot(x - guess[0], y - guess[1]));
      return added([0.04, 0.05, 0.1], times([0, 0, 0.9], b), times([0.9, 0.5, 0], g));
    });
  assert.match(step.check(picture([0, 0])).says, /still the middle/);
  assert.match(step.check(picture([0, 0.6])).says, /Your guess is at about \(0\.0, 0\.6\)/);
  assert.match(step.check(picture([0, -0.6], [0, 0.6])).says, /Leave lines 2 and 3/);
  assert.equal(step.check(picture([0, -0.6])).right, true);
});

test('fold one way only: a row of five across the middle, round, where p.x alone is folded', () => {
  const step = stepOf(repeat!, 2);
  const folded = (cell: (x: number, y: number) => [number, number]) => drawn((x, y) => grey(1 - smooth(0.3, 0.34, Math.hypot(...cell(x, y)))));
  const fold = (one: number) => fract(one * 2.5 + 0.5) - 0.5;
  assert.match(step.check(folded((x, y) => [fold(x), fold(y)])).says, /above or below the middle yet/);
  assert.match(step.check(folded((x, y) => [fold(x), y])).says, /stretched up and down/);
  assert.match(step.check(folded((x, y) => [fold(x), fold(y) + 0.5])).says, /no row across the middle/);
  assert.equal(step.check(folded((x, y) => [fold(x), y * 2.5])).right, true);
});

const luck = (x: number, y: number) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
test('three lights, one number: each cell is coloured once chance is asked three things about it, and grey while it is asked one', () => {
  const step = stepOf(chance!, 2);
  const cells = (shade: (x: number, y: number) => Vec) => drawn((x, y) => shade(Math.floor(x * 6), Math.floor(y * 6)));
  assert.match(step.check(cells((x, y) => grey(luck(x, y)))).says, /grey yet/);
  assert.match(step.check(drawn((x, y) => [luck(x * 6, y * 6), luck(x * 6 + 7, y * 6), luck(x * 6, y * 6 + 7)])).says, /changes inside a cell/);
  assert.equal(step.check(cells((x, y) => [luck(x, y), luck(x + 7, y), luck(x, y + 7)])).right, true);
});

const rounds = (cx: number, cy: number, most: number) => {
  let [zx, zy, counted] = [0, 0, 0];
  for (let i = 0; i < most; i += 1) {
    [zx, zy] = [zx * zx - zy * zy + cx, 2 * zx * zy + cy];
    if (zx * zx + zy * zy > 4) break;
    counted += 1;
  }
  return counted;
};
test('two hundred rounds darken the outside and keep the middle white; twelve leave the outside grey', () => {
  const check = checked(loop!).check;
  const mandel = (most: number) => drawn((x, y) => grey(rounds(x * 1.3 - 0.6, y * 1.3, most) / most));
  assert.match(check(mandel(12)).says, /as grey as before/);
  assert.equal(check(mandel(200)).right, true);
  assert.equal(check(mandel(60)).right, true, 'any MOST that is large does it');
});

test('trace it by hand: the loop counts four rounds for c = (0.5, 0), and only that guess is right', () => {
  const step = stepOf(loop!, 2);
  const did = rounds(0.5, 0, 12);
  assert.equal(did, 4);
  const picture = (guess: number, done = did) => drawn((x) => grey(Math.abs(x) < 0.05 ? 0 : x < 0 ? guess / 8 : done / 8));
  assert.match(step.check(picture(0)).says, /GUESS is still 0/);
  assert.match(step.check(picture(5)).says, /You traced 5 rounds/);
  assert.match(step.check(picture(3, 3)).says, /Leave c and the loop as they are/);
  assert.equal(step.check(picture(4)).right, true);
});

const noise = (x: number, y: number) => {
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  const [ix, iy] = [smooth(0, 1, fract(x)), smooth(0, 1, fract(y))];
  return mix(mix(luck(cx, cy), luck(cx + 1, cy), ix), mix(luck(cx, cy + 1), luck(cx + 1, cy + 1), ix), iy);
};
const sky = (cloud: (x: number, y: number) => number) => drawn((x, y) => mixed([0.1, 0.2, 0.45], [1, 1, 1], cloud(x, y)));
const layers = (x: number, y: number, count: number, finer = 2) => {
  let [cloud, strong, ax, ay] = [0, 0.5, x * 4, y * 4];
  for (let i = 0; i < count; i += 1) [cloud, strong, ax, ay] = [cloud + noise(ax, ay) * strong, strong * 0.5, ax * finer, ay * finer];
  return cloud;
};
test('a second layer of noise, twice as fine and divided so that it stays below 1, is rougher than one and never white', () => {
  const check = checked(clouds!).check;
  assert.match(check(sky((x, y) => noise(x * 4, y * 4))).says, /as smooth as before/);
  assert.match(check(sky((x, y) => noise(x * 4, y * 4) + noise(x * 8, y * 8) * 0.5)).says, /pure white/);
  assert.match(check(sky(() => 0.5)).says, /all one colour/);
  assert.equal(check(sky((x, y) => (noise(x * 4, y * 4) + noise(x * 8, y * 8) * 0.5) / 1.5)).right, true);
});

test('five layers in a loop, each finer than the one before, make clouds; the same layer five times is as smooth as one', () => {
  const step = stepOf(clouds!, 2);
  assert.match(step.check(sky(() => 0)).says, /all one blue/);
  assert.match(step.check(sky((x, y) => layers(x, y, 5, 1))).says, /as smooth as one layer/);
  assert.equal(step.check(sky((x, y) => layers(x, y, 5))).right, true);
});

const disc = (x: number, y: number, r: number) => Math.hypot(x, y) - r;
const box = (x: number, y: number, r: number) => {
  const [dx, dy] = [Math.abs(x) - r, Math.abs(y) - r];
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0);
};
const both = (x: number, y: number, grow = 0, discR = 0.4, boxR = 0.3) => Math.min(disc(x + 0.2, y, discR), box(x - 0.2, y, boxR)) - grow;
const shapes = (d: (x: number, y: number) => number, inside = (one: number) => 1 - smooth(0, 0.01, one)) => drawn((x, y) => mixed([0.05, 0.07, 0.15], [0.5, 0.9, 0.8], inside(d(x, y))));
test('a distance can be moved: both shapes grown by 0.1 have round corners, and a larger box has sharp ones', () => {
  const step = stepOf(distance!, 2);
  assert.match(step.check(shapes((x, y) => both(x, y))).says, /the size they were/);
  assert.match(step.check(shapes((x, y) => both(x, y, -0.1))).says, /They have shrunk/);
  assert.match(step.check(shapes((x, y) => both(x, y, 0, 0.5, 0.4))).says, /corners of the box are sharp/);
  assert.match(step.check(shapes((x, y) => Math.min(disc(x + 0.2, y, 0.4), box(x - 0.2, y, 0.3) - 0.1))).says, /The box grew, and the disc did not/);
  assert.equal(step.check(shapes((x, y) => both(x, y, 0.1))).right, true);
});

test('only the edge: near the distance 0 on either side is an outline, and the shapes filled are not', () => {
  const step = stepOf(distance!, 3);
  assert.match(step.check(shapes((x, y) => both(x, y))).says, /still filled/);
  assert.match(step.check(shapes((x, y) => both(x, y), (d) => (d > 0.5 && d < 0.8 ? 1 : 0))).says, /far outside the shapes/);
  assert.equal(step.check(shapes((x, y) => both(x, y), (d) => 1 - smooth(0.01, 0.03, Math.abs(d)))).right, true);
});

const height = (x: number, y: number) => Math.sin(x * 7) * Math.sin(y * 7);
const hills = (by: number, [ox, oy]: [number, number], sign = 1) => drawn((x, y) => grey(0.5 - sign * ((height(x + ox * by, y + oy * by) - height(x, y)) / by) * 0.07));
test('light from above needs the neighbour above; the one beside, or both, is not it', () => {
  const check = checked(neighbour!).check;
  assert.match(check(hills(0.01, [1, 0])).says, /still comes from the side/);
  assert.match(check(hills(0.01, [1, 1])).says, /from a slant/);
  assert.equal(check(hills(0.01, [0, 1])).right, true);
});

test('break it, then mend it: a neighbour half a hill away lights the wrong places, and a near one the slopes', () => {
  const step = stepOf(neighbour!, 2);
  assert.match(step.check(hills(0.5, [1, 0])).says, /still misses the slopes/);
  assert.match(step.check(hills(0.01, [1, 0], -1)).says, /from the other side/);
  assert.match(step.check(hills(0.01, [0, 1])).says, /from above now/);
  assert.equal(step.check(hills(0.01, [1, 0])).right, true);
  assert.equal(step.check(hills(0.05, [1, 0])).right, true);
});

/** The ray lesson's march, copied: what it draws for a world, shown as its light, as how far each ray went, or as how many steps. */
type World = (x: number, y: number, z: number) => number;
const first: World = (x, y, z) => Math.min(Math.hypot(x, y, z - 3) - 1, y + 1);
const marched = (world: World, show: 'light' | 'gone' | 'steps' | 'far' | 'steps whole' = 'light') =>
  drawn((px, py) => {
    const long = Math.hypot(px, py, 1.5);
    const [wx, wy, wz] = [px / long, py / long, 1.5 / long];
    let [gone, steps] = [0, 0];
    if (show.startsWith('steps')) {
      for (let i = 0; i < 80; i += 1) {
        const near = world(wx * gone, wy * gone, wz * gone);
        if (near < 0.001 || gone > 20) break;
        [gone, steps] = [gone + near, steps + 1];
      }
      return grey(show === 'steps' ? steps / 80 : steps);
    }
    for (let i = 0; i < 80; i += 1) gone += world(wx * gone, wy * gone, wz * gone);
    if (gone > 20) return [0.35, 0.5, 0.7];
    if (show === 'gone') return grey(1 - gone / 10);
    if (show === 'far') return grey(gone / 10);
    const [ax, ay, az] = [wx * gone, wy * gone, wz * gone];
    const here = world(ax, ay, az);
    const [ux, uy, uz] = [world(ax + 0.001, ay, az) - here, world(ax, ay + 0.001, az) - here, world(ax, ay, az + 0.001) - here];
    const [sx, sy, sz] = [1, 1.5, -1].map((one) => one / Math.hypot(1, 1.5, -1)) as Vec;
    const sun = Math.max((ux * sx + uy * sy + uz * sz) / Math.hypot(ux, uy, uz), 0.1);
    return times([0.9, 0.6, 0.4], sun);
  });
test('a second, smaller ball beside the first is seen, lit and shaded; one ball, or a larger second, is not it', () => {
  const check = checked(ray!).check;
  assert.match(check(marched(first)).says, /There is one ball still/);
  assert.match(check(marched((x, y, z) => Math.min(first(x, y, z), Math.hypot(x - 1.1, y + 0.1, z - 1.6) - 0.9))).says, /looks larger than the first/);
  assert.equal(check(marched((x, y, z) => Math.min(first(x, y, z), Math.hypot(x - 1.3, y + 0.5, z - 2.8) - 0.5))).right, true);
  assert.equal(check(marched((x, y, z) => Math.min(first(x, y, z), Math.hypot(x + 1.4, y + 0.6, z - 3.5) - 0.4))).right, true, 'on the left as well');
});

test('how far each ray went, shown as a grey: white near, black at 10, and not the light or the other way round', () => {
  const step = stepOf(ray!, 2);
  assert.match(step.check(marched(first)).says, /still shows the light/);
  assert.match(step.check(marched(first, 'far')).says, /Near is dark here/);
  assert.equal(step.check(marched(first, 'gone')).right, true);
});

test('the steps each ray took: few in the middle of the ball, many at its edge and on the far floor', () => {
  const step = stepOf(ray!, 3);
  assert.match(step.check(drawn(() => grey(0))).says, /all black/);
  assert.match(step.check(marched(first, 'steps whole')).says, /Almost all of it is white/);
  assert.equal(step.check(marched(first, 'steps')).right, true);
});

test('rings from a wave: five between the middle and the edge take sin round five times, and stripes are not rings', () => {
  const step = stepOf(circle!, 3);
  const waves = (quick: number, far = (x: number, y: number) => Math.hypot(x, y)) => drawn((x, y) => grey(Math.sin(far(x, y) * quick) * 0.5 + 0.5));
  assert.match(step.check(waves(20)).says, /There are 4 bright rings/);
  assert.match(step.check(waves(5)).says, /There is 1 bright ring between/);
  assert.match(step.check(waves(31.4, (x) => Math.abs(x))).says, /not round any more/);
  assert.equal(step.check(waves(31.4159)).right, true);
  assert.equal(step.check(waves(28)).right, true);
});

test('no shader that ships leans on the size or glow given to older shaders: each that uses them makes its own, as a line to change', () => {
  const folder = new URL('../../courses/', import.meta.url).pathname;
  // A lesson to read has no file.
  type Read = { id: string; file?: string; start: string; steps?: Read[] };
  const parts = partsIn(readdirSync(folder).map((one) => folder + one)) as { part: { lessons: Read[] } }[];
  const courses = parts.flatMap(({ part }) => part.lessons).flatMap((one) => [one, ...(one.steps ?? [])]);
  const shaders = [...[...LABS, ...GPU_1, ...GPU_2].filter((one) => one.kind === 'shader').flatMap((one) => [one, ...(one.steps ?? [])]), ...courses.filter((one) => one.file?.endsWith('.glsl'))];
  assert.ok(shaders.length > 40, String(shaders.length));
  for (const { id, start } of shaders) {
    const code = start.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const name of ['size', 'glow'])
      if (new RegExp(`(?<![.\\w])${name}\\b`).test(code))
        assert.match(code, new RegExp(`(?:^|;|\\n)\\s*(?:const\\s+)?float\\s+${name}\\s*=|#define\\s+${name}\\b`), `${id} uses ${name} and does not say what it is`);
  }
});
