// The labs of this first look, as data: a lesson, the code to start from, and what is true once it is answered. How a lab is
// written as a folder of its own is still to be settled; this is its shape in one file.

import type { Machine } from './riscv.ts';
import { MEMORY_FROM, REGISTERS, wordAt } from './riscv.ts';

/** What checking an answer says: whether it is right, and what to look at where it is not. */
export interface Answer {
  right: boolean;
  says: string;
  /** Said only where `says` is a lesson's own words, in Markdown. Any other is plain, and shown as it stands: it may hold a sum
   *  (2 * -3), a list ([1, 2]) or what a program printed, and none of that is Markdown. */
  markdown?: true;
}

/** A small picture read back from the GPU: how bright each dot is, 0 to 1, the top row first. */
export interface Dots {
  size: number;
  bright: Float32Array;
  /** Its three lights, dot by dot. */
  rgb: Float32Array;
}

interface Common {
  id: string;
  /** What its file is called, where that is not its id. */
  file?: string;
  title: string;
  /** The lesson, in Markdown. */
  lesson: string;
  start: string;
}

export interface AssemblyLab extends Common {
  kind: 'assembly';
  /** The registers it uses, each with what it is for. */
  uses: Readonly<Record<string, string>>;
  /** The register drawn over time. */
  watch: string;
  check(end: Machine): Answer;
}

export interface ShaderLab extends Common {
  kind: 'shader';
  /** None where there is nothing to get right. */
  check?(dots: Dots): Answer;
}

/** Steps of rocketfactory's engine, to be changed and looked at: there is no one answer. */
export interface RecipeLab extends Common {
  kind: 'recipe';
}

/** A program in an ordinary language, run on this computer. */
export interface ProgramLab extends Common {
  kind: 'program';
  /** Its ending says which language it is in. */
  file: string;
  /** Put after the program to look at its answer, in its own language: each check prints how it went. */
  tests?: string;
  /** Lines it has to print, in this order. */
  expect?: string[];
  /** What is said once it is right, in Markdown: a line, as one of the lesson. */
  done?: string;
}

export type Lab = AssemblyLab | ShaderLab | RecipeLab | ProgramLab;

const register = (end: Machine, name: string) => end.registers[(REGISTERS as readonly string[]).indexOf(name)]!;

const loop: AssemblyLab = {
  kind: 'assembly',
  id: 'loop',
  title: '1 · Add up with a loop',
  uses: { t0: 'how many are left', t1: 'the sum so far' },
  watch: 't1',
  start: `li   t0, 5         # how many are left
li   t1, 0         # the sum so far
loop:
add  t1, t1, t0    # sum = sum + t0
addi t0, t0, -1    # one fewer left
bnez t0, loop      # not zero yet? go round again`,
  lesson: `A processor has no "repeat". It runs one line, then the next. All it can do is **jump** back to an earlier line.

It keeps numbers in **registers**: a few small boxes inside it, with names such as \`t0\` and \`t1\`.

This program adds 5 + 4 + 3 + 2 + 1.

- Line 6 is the jump. \`bnez\` means "branch if not equal to zero": go back to \`loop\` as long as \`t0\` is not 0.
- Press **Step forward** and watch \`t1\` grow. Step back if you miss something.

> **Try it.** Change line 1 so that it adds up the numbers from 1 to 10. What do you think \`t1\` will be at the end?`,
  check(end) {
    const sum = register(end, 't1');
    if (end.failed) return { right: false, says: end.stopped! };
    if (sum === 55) return { right: true, says: 't1 is 55, which is 1 + 2 + … + 10. The loop went round ten times, and you changed one number.' };
    if (sum === 15) return { right: false, says: 't1 is still 15, the sum from 1 to 5. Line 1 says how many numbers there are.' };
    return { right: false, says: `t1 ends at ${sum}. The numbers from 1 to 10 come to something else: look at line 1 again.` };
  },
};

const list: AssemblyLab = {
  kind: 'assembly',
  id: 'list',
  title: '2 · A list in memory',
  uses: { t0: 'where in the list it is', t1: 'how many are left', t2: 'the sum so far', t3: 'the number just read' },
  watch: 't2',
  start: `.data
list: .word 10, 20, 5, 7

.text
la   t0, list      # t0 is where the list begins
li   t1, 4         # how many are left
li   t2, 0         # the sum so far
next:
lw   t3, 0(t0)     # read the number t0 points to
add  t2, t2, t3    # add it
addi t0, t0, 4     # go to the next: each takes 4 bytes
addi t1, t1, -1    # one fewer left
bnez t1, next      # more to read? go round again`,
  lesson: `Registers are few. Everything else is in **memory**: one long row of bytes, each with a number, its **address**.

The list here begins at address 1000. Each number takes 4 bytes, so they are at 1000, 1004, 1008 and 1012.

- \`la\` puts the **address** of the list in \`t0\`, not a number from it.
- \`lw\` reads the number that is at that address.
- Adding 4 to \`t0\` moves it to the next number.

Step through it and watch \`t0\` move along the memory.

> **Try it.** Put a fifth number, 30, at the end of the list, and have it added too. Two lines have to change. Why two?`,
  check(end) {
    const sum = register(end, 't2');
    if (end.failed) return { right: false, says: end.stopped! };
    const kept = wordAt(end.memory, MEMORY_FROM + 16) === 30;
    if (sum === 72 && kept) return { right: true, says: 't2 is 72. The memory does not know how long your list is: only your program does, and that is why two lines changed.' };
    if (kept) return { right: false, says: `The 30 is in memory, but t2 ends at ${sum}. How many numbers does the program think there are?` };
    return { right: false, says: 'There is no 30 after the 7 yet. Put it at the end of line 2, after a comma.' };
  },
};

const dots: ShaderLab & { check: NonNullable<ShaderLab['check']> } = {
  kind: 'shader',
  id: 'dots',
  title: '3 · A picture from a few lines',
  start: `// Runs once for every dot of the picture, all at once.
// p is where the dot is: (0, 0) is the middle.
vec3 colour(vec2 p) {
  vec3 sun = vec3(1.0, 0.75, 0.3);      // red, green, blue
  vec3 sky = vec3(0.04, 0.07, 0.16);

  float far = length(p);              // how far from the middle
  float edge = size + 0.03 * sin(time * 2.0);

  if (far < edge) return sun;
  return sky + sun * glow * 0.1 / far;  // brighter near the sun
}`,
  lesson: `You do not draw a circle here. You answer one question, for one dot: **what colour are you?**

Your graphics card asks it for every dot of the picture, hundreds of thousands at once. No dot knows what the others said.

- \`p\` is where the dot is.
- \`far\` is how far it is from the middle.
- Near enough, and it is sun. Otherwise it is sky.

Change a number and the picture follows. Make a mistake, and the last good picture stays while you mend it.

> **Try it.** Move the sun to the right, by half. There is nothing to move: only line 7 asks how far a dot is from the middle. What if the middle was somewhere else?`,
  check({ size, bright }) {
    let [sum, x, y] = [0, 0, 0];
    const top = Math.max(...bright);
    const low = Math.min(...bright);
    bright.forEach((one, at) => {
      if (one < (top + low) / 2) return;
      sum += 1;
      x += ((at % size) + 0.5) / size * 2 - 1;
      y += 1 - (Math.floor(at / size) + 0.5) / size * 2;
    });
    if (top - low < 0.2 || !sum) return { right: false, says: 'There is no sun to be seen in the picture.' };
    [x, y] = [x / sum, y / sum];
    if (Math.abs(x - 0.5) < 0.12 && Math.abs(y) < 0.12) return { right: true, says: 'The sun is on the right, and nothing moved: each dot asked how far it was from another place.' };
    if (Math.abs(x) < 0.1 && Math.abs(y) < 0.1) return { right: false, says: 'The sun is still in the middle. Line 7 measures from (0, 0). Try length(p - vec2(…, …)).' };
    if (x < -0.1) return { right: false, says: 'It went to the left. Taking a place away from p moves the picture towards that place, so mind the sign.' };
    return { right: false, says: `It moved, to about (${x.toFixed(1)}, ${y.toFixed(1)}). It should be at (0.5, 0).` };
  },
};

/** Where a dot of a check's picture is, as `p` is in the shader: (0, 0) is the middle, and y goes up. */
const placeOf = (size: number, at: number): [number, number] => [((at % size) + 0.5) / size * 2 - 1, 1 - (Math.floor(at / size) + 0.5) / size * 2];

/** Whether a row or a column of these dots has two lit pieces with dark between: a shape with a bite out of its side. */
function bitten(lit: ReadonlySet<number>, size: number): boolean {
  const pieces = (line: (step: number) => number) => {
    let [count, was] = [0, false];
    for (let step = 0; step < size; step++) {
      const now = lit.has(line(step));
      if (now && !was) count += 1;
      was = now;
    }
    return count;
  };
  for (let one = 0; one < size; one++) if (pieces((step) => one * size + step) > 1 || pieces((step) => step * size + one) > 1) return true;
  return false;
}

/** Whether dark dots lie wholly inside these lit ones, with no way out to the edge of the picture: a hole. */
function holed(lit: ReadonlySet<number>, size: number): boolean {
  const out = new Set<number>();
  const next: number[] = [];
  const reach = (column: number, row: number) => {
    const at = row * size + column;
    if (column < 0 || row < 0 || column >= size || row >= size || lit.has(at) || out.has(at)) return;
    out.add(at);
    next.push(at);
  };
  for (let one = 0; one < size; one++) [reach(one, 0), reach(one, size - 1), reach(0, one), reach(size - 1, one)];
  for (let at = next.pop(); at !== undefined; at = next.pop()) {
    const [column, row] = [at % size, Math.floor(at / size)];
    [reach(column + 1, row), reach(column - 1, row), reach(column, row + 1), reach(column, row - 1)];
  }
  return out.size + lit.size < size * size;
}

const moon: ShaderLab & { check: NonNullable<ShaderLab['check']> } = {
  kind: 'shader',
  id: 'moon',
  title: '4 · The moon on the water',
  start: `// The sky: asked of every dot above the sea, and below it.
vec3 sky(vec2 p) {
  vec2 moon = vec2(0.0, 0.45 - 0.15 * cos(time * 0.3)); // it rises
  vec3 light = vec3(1.0, 0.93, 0.78);                   // red, green, blue
  vec3 night = vec3(0.03, 0.05, 0.15) * (1.4 - p.y);    // lighter low down

  float far = length(p - moon);                         // how far from the moon
  float edge = 0.1 + size * 0.3;                        // how large it is

  if (far < edge) return light;                         // near enough: moon
  return night + light * glow * 0.06 / max(far, edge);  // brighter near it
}

// Runs once for every dot of the picture, all at once.
vec3 colour(vec2 p) {
  float horizon = -0.15;                                // where the sea begins
  if (p.y > horizon) return sky(p);                     // above it: the sky

  float deep = horizon - p.y;                           // how far below the line
  float swell = sin(30.0 / (deep + 0.3) + time * 2.0);  // closer together far off
  float ripple = sin(p.y * 100.0 - time * 5.0);         // small and quick
  float wave = (swell * 0.05 + ripple * 0.02) * deep;   // larger near you
  float lean = swell * 0.3 * deep;                      // a wave leans

  vec2 seen = vec2(p.x + wave, horizon + deep + lean);  // as far above the line
  vec3 sea = vec3(0.0, 0.02, 0.05);                     // the water's own colour
  return sea + sky(seen) * (0.5 + 0.2 * swell);         // it gives back less light
}`,
  lesson: `The same question as before, **what colour are you?**, now makes a whole night. Two new ideas do it.

**A mirror.** A dot under the horizon does not work out a colour of its own. It asks the sky, at the place as far above the line as it is below.

- \`deep\` is how far below the line the dot is.
- \`horizon + deep\` is as far above it. Whatever is in the sky is in the water too, upside down.

**Waves from \`sin\`.** \`sin\` goes up and down between −1 and 1. Give it where a dot is, and it goes up and down across the picture, in stripes.

- \`swell\` is the long waves. \`30.0 / (deep + 0.3)\` grows quickly near the line, so far off they are close together.
- \`ripple\` is small quick ones. With \`time\` in it, the stripes move.
- The water asks a little to the side of the mirrored place, by \`wave\`, and so the moon wobbles.
- A wave leans, and shows a piece of sky a little higher or lower. That breaks the moon into a road of light.

> **Try it.** Make the moon a crescent: a circle with a second circle taken out of it, a little to one side. Only line 10 has to change. \`&&\` joins two questions, and both have to be true. What happens to the moon in the water?`,
  check({ size, bright }) {
    const sky = new Set<number>();
    let water = 0;
    bright.forEach((one, at) => {
      const [, y] = placeOf(size, at);
      if (y > -0.1 && one > 0.5) sky.add(at);
      if (y < -0.2 && one > 0.2) water += 1;
    });
    if (sky.size < 4) return { right: false, says: 'There is no moon to be seen in the sky. Is line 10 still asking how far a dot is from the moon?' };
    let [left, right, top, low] = [1, -1, -1, 1];
    for (const at of sky) {
      const [across, up] = placeOf(size, at);
      [left, right, top, low] = [Math.min(left, across), Math.max(right, across), Math.max(top, up), Math.min(low, up)];
    }
    // How much of a whole moon as wide as this one is lit: a bite leaves it as wide one way or the other.
    const dot = 2 / size;
    const half = (Math.max(right - left, top - low) + dot) / 2;
    const filled = (sky.size * dot * dot) / (Math.PI * half * half);
    if (filled > 0.85) return { right: false, says: 'The moon is still whole. A dot is moon where it is near the moon && not near a second place a little beside it: length(p - moon - vec2(…, …)) > edge.' };
    if (holed(sky, size)) return { right: false, says: 'The moon has a hole in it. Move the circle you take away further to one side, so that it bites the edge.' };
    if (!bitten(sky, size) && filled > 0.6) return { right: false, says: 'Most of the moon is still there. A crescent is thin: move the circle you take away closer to the moon\'s middle.' };
    if (!bitten(sky, size)) return { right: false, says: 'Part of the moon is cut away along a straight line. The inside of a crescent curves: take away a circle, with length, as line 7 does.' };
    if (!water) return { right: false, says: 'There is a crescent in the sky, but none in the sea. Change the moon in sky, which the water asks too.' };
    return { right: true, says: 'A crescent: one circle with another taken out of it. The water shows it too without a word from you, since every dot of the sea asks the sky.' };
  },
};

export const LABS: readonly Lab[] = [loop, list, dots, moon];
