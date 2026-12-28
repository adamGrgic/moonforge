// The labs of this first look, as data: a lesson, the code to start from, and what is true once it is answered. How a lab is
// written as a folder of its own is still to be settled; this is its shape in one file.

import type { Earlier } from './earlier.ts';
import type { Need } from './hall/data.ts';
import type { Machine } from './riscv.ts';
import { MEMORY_FROM, REGISTERS, wordAt } from './riscv.ts';

/** What checking an answer says: whether it is right, and what to look at where it is not. */
export interface Answer {
  right: boolean;
  says: string;
  /** Said only where `says` is a lesson's own words, in Markdown. Any other is plain, and shown as it stands: it may hold a sum
   *  (2 * -3), a list ([1, 2]) or what a program printed, and none of that is Markdown. */
  markdown?: true;
  /** Of a right answer: why what it measured is not kept for the hall. It is plain, whatever `says` is, for it may quote what a program
   *  printed, and is shown after it. */
  besides?: string;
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
  /** The files of the lesson after its first, each a lab of its own: each step, with the code it begins with and what is true once it
   *  is answered, and each example, which is run and not judged. Their words stand in the lesson's, each file where it is named
   *  (notebook.ts), and the lesson is done once every step is right. */
  steps?: readonly Worked[];
  /** Of a lesson's file: it is an example, run to be looked at, with no Check my answer under it. */
  example?: true;
  /** The figures its words show, by the address they give each, as pictures it came with (data addresses). */
  figures?: Readonly<Record<string, string>>;
  /** Of a step after the first: it goes on from the step above, beginning as what the learner wrote there (steps.ts, `carried`). */
  on?: true;
  /** What helps somebody who is stuck on it, in Markdown, in the order they are opened, one at a time (bench.ts, `showHint`). */
  hints?: readonly string[];
  /** The code that answers it, as the course gives it. */
  answer?: string;
  /** Of a lesson: the id of the one whose place it takes, the same lesson as it was in another language (scripts/courses.mjs). */
  was?: string;
  /** What that one ever shipped with, by which its texts are told from the person's in a part of their own (earlier.ts). */
  earlier?: Earlier;
  /** Of a lesson: what it ever shipped with itself, as far as that was made from the history (docs/decisions/0040). */
  ever?: Earlier;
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
  /** None where there is nothing to get right. It is given the picture at time 0, and at each of `times` where it asks for more. */
  check?(dots: Dots, at?: ReadonlyMap<number, Dots>): Answer;
  /** The times in seconds the picture is looked at, where that is not only 0. */
  times?: readonly number[];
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
  /** What a lesson of the factory works on, by count: it is put before the program (src/hall/data.ts). */
  hall?: Need;
  /** Lines it has to print, in this order. */
  expect?: string[];
  /** Lines it has to print in any order, each exactly as often as it stands here. */
  anyOrder?: string[];
  /** What is said once it is right, in Markdown: a line, as one of the lesson. */
  done?: string;
}

/** A lesson to read: its words and what they show, with nothing to write or check, and so no file (docs/decisions/0047). */
export interface ReadLab extends Common {
  kind: 'lesson';
}

/** A lesson with something to write, or a step of one. */
export type Worked = AssemblyLab | ShaderLab | RecipeLab | ProgramLab;
export type Lab = Worked | ReadLab;

const register = (end: Machine, name: string) => end.registers[(REGISTERS as readonly string[]).indexOf(name)]!;

/** Loop's second step: predict, then run. Only the guess in a0 is the learner's; the rest is the loop as it came. */
const countdown: AssemblyLab = {
  kind: 'assembly',
  id: 'loop--2',
  file: 'countdown.s',
  title: '1 · Add up with a loop, step 2',
  lesson: '',
  uses: { a0: 'what you decided t1 will be', t0: 'the number to add next', t1: 'the sum so far' },
  watch: 't1',
  start: `li   a0, 0         # what you decide t1 will be
li   t0, 9         # the first number
li   t1, 0         # the sum so far
loop:
add  t1, t1, t0    # sum = sum + t0
addi t0, t0, -2    # two less
bgtz t0, loop      # still above zero? go round again`,
  check(end) {
    if (end.failed) return { right: false, says: end.stopped! };
    const [guess, sum, left] = [register(end, 'a0'), register(end, 't1'), register(end, 't0')];
    if (sum !== 25 || left !== -1) return { right: false, says: 'Only line 1 is yours to change here. Put the other lines back as they came, and run it again.' };
    if (guess === 0) return { right: false, says: 'a0 is still 0. Decide what t1 will be, write it in line 1, and then run it.' };
    if (guess !== sum) return { right: false, says: `You said ${guess}, and t1 ends at ${sum}. Step through it and watch t0: which numbers were added, and which was the last?` };
    return { right: true, says: 'You said 25, and it is 25: 9 + 7 + 5 + 3 + 1. The loop stopped once t0 went past 0 to −1, so 1 was the last number added.' };
  },
};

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
  lesson: `## Why this matters for AI

A model, however large, is in the end arithmetic that a processor runs: adds and multiplies, over numbers kept in memory. Its weights are numbers, and so is everything it reads and writes.

So how fast a model runs, and whether it fits on a machine at all, is decided by how those numbers are stored and how memory is read. One too large for memory does not run. One that waits on memory is slow, however fast its arithmetic.

These lessons show both at the smallest scale: a loop of adds, a list in memory, the bits of a number and the cost of a fetch.

<!-- cell -->

A processor has no "repeat". It runs one line, then the next. All it can do is **jump** back to an earlier line.

It keeps numbers in **registers**: a few small boxes inside it, with names such as \`t0\` and \`t1\`.

This program adds 5 + 4 + 3 + 2 + 1.

- \`li\` puts a number in a register.
- \`add t1, t1, t0\` puts \`t1\` + \`t0\` in the first one, \`t1\`. \`addi\` adds a number.
- Line 6 is the jump. \`bnez\` means "branch if not equal to zero": go back to \`loop:\`, a name for that place, as long as \`t0\` is not 0.
- Press **Step forward** and watch \`t1\` grow. Step back if you miss something.

**In practice.** Multiplying two tables of numbers is called matrix multiplication. Each number of the answer is a sum like this one, with a multiplication for each term. Processors made for running models can work on many such sums at once.

> **Try it.** Change line 1 so that it adds up the numbers from 1 to 10. What do you think \`t1\` will be at the end?

\`\`\`file
loop.s
\`\`\`

This loop goes down by two, and \`bgtz\` ("branch if greater than zero") sends it round while \`t0\` is above 0. Decide what \`t1\` will be at the end before you run it.

> **Then.** Write your answer in line 1, in place of the 0, and only then step through it. Was it what you thought?

\`\`\`file anew
countdown.s
\`\`\``,
  steps: [countdown],
  check(end) {
    const sum = register(end, 't1');
    if (end.failed) return { right: false, says: end.stopped! };
    if (sum === 55) return { right: true, says: 't1 is 55, which is 1 + 2 + … + 10. The loop went round ten times, and you changed one number.' };
    if (sum === 15) return { right: false, says: 't1 is still 15, the sum from 1 to 5. Line 1 says how many numbers there are.' };
    return { right: false, says: `t1 ends at ${sum}. The numbers from 1 to 10 come to something else: look at line 1 again.` };
  },
};

/** The words of a list in memory, as many as the run walked over: from where it begins to where t0 ended. */
const walked = (end: Machine): number[] => Array.from({ length: Math.max(0, Math.min(64, (register(end, 't0') - MEMORY_FROM) / 4)) }, (_, at) => wordAt(end.memory, MEMORY_FROM + at * 4));

/** Whether a run went round its loop once for each of so many numbers, reading each and counting it off: at least five steps each. */
const looped = (end: Machine, numbers: number): boolean => register(end, 't1') === 0 && end.steps >= numbers * 5;

/** A list's second step: break it, then mend it. It reads one ahead of where t0 points. */
const mend: AssemblyLab = {
  kind: 'assembly',
  id: 'list--2',
  file: 'mend.s',
  title: '2 · A list in memory, step 2',
  lesson: '',
  uses: { t0: 'where in the list it is', t1: 'how many are left', t2: 'the sum so far', t3: 'the number just read' },
  watch: 't3',
  start: `.data
list: .word 3, 1, 4, 1, 5

.text
la   t0, list      # t0 is where the list begins
li   t1, 5         # how many are left
li   t2, 0         # the sum so far
next:
lw   t3, 4(t0)     # read the number t0 points to
add  t2, t2, t3    # add it
addi t0, t0, 4     # go to the next: each takes 4 bytes
addi t1, t1, -1    # one fewer left
bnez t1, next      # more to read? go round again`,
  check(end) {
    if (end.failed) return { right: false, says: end.stopped! };
    const sum = register(end, 't2');
    const read = walked(end);
    if (read.join() !== '3,1,4,1,5') return { right: false, says: 'The program should walk over the list 3, 1, 4, 1, 5 as it is, all five. Put the list and the count back, and look for the line that reads.' };
    if (sum === 11) return { right: false, says: 't2 is still 11: 1 + 4 + 1 + 5, and a 0 from past the end. The first number is never read. Which line says where to read from?' };
    if (sum !== 14) return { right: false, says: `t2 ends at ${sum}, and 3 + 1 + 4 + 1 + 5 is 14.` };
    if (!looped(end, 5)) return { right: false, says: 't2 is 14, but the loop did not add it up one number at a time. Put the loop back, and mend the line that reads.' };
    return { right: true, says: 't2 is 14. lw t3, 4(t0) reads 4 bytes after where t0 points: one number ahead. 0(t0) reads where it points.' };
  },
};

/** A list's third step: the same walk, looking for the largest. */
const largest: AssemblyLab = {
  kind: 'assembly',
  id: 'list--3',
  file: 'largest.s',
  title: '2 · A list in memory, step 3',
  lesson: '',
  uses: { t0: 'where in the list it is', t1: 'how many are left', t2: 'the largest so far', t3: 'the number just read' },
  watch: 't2',
  start: `.data
list: .word 4, 9, 2, 7

.text
la   t0, list      # t0 is where the list begins
li   t1, 4         # how many are left
li   t2, 0         # the largest so far
next:
lw   t3, 0(t0)     # read the number t0 points to
add  t2, t2, t3    # this adds it: keep the larger instead
addi t0, t0, 4     # go to the next: each takes 4 bytes
addi t1, t1, -1    # one fewer left
bnez t1, next      # more to read? go round again`,
  check(end) {
    if (end.failed) return { right: false, says: end.stopped! };
    const most = register(end, 't2');
    const read = walked(end);
    if (read.length < 3) return { right: false, says: 'The walk stopped before the end of the list. Does line 6 still say how many there are? And skip: has to stand above the line that moves t0, or the jump leaves that line out.' };
    const top = Math.max(...read);
    if (most === read.reduce((all, one) => all + one, 0)) return { right: false, says: `t2 is ${most}, the sum. Line 10 still adds: keep t3 only where it is larger than t2.` };
    if (read.at(-1) === top && read.indexOf(top) === read.length - 1 && most === top) return { right: false, says: 'The largest is the last in the list, so keeping the last number found it too. Put the largest earlier, and run it again.' };
    if (most === read.at(-1)) return { right: false, says: `t2 is ${most}, the last number read. Keep t3 only where it is larger than t2: bge t2, t3, skip jumps past the copy.` };
    if (most !== top) return { right: false, says: `t2 ends at ${most}, and the largest is ${top}.` };
    if (!looped(end, read.length)) return { right: false, says: `t2 is ${top}, but the loop did not look at each number. Keep the loop, and change only what it does with t3.` };
    return { right: true, says: `t2 is ${top}. The same walk along memory: only what is done with each number changed.` };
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
- \`lw\` reads the number that is at that address. The 0 in \`0(t0)\` says how many bytes past it to read: none.
- Adding 4 to \`t0\` moves it to the next number.

Step through it and watch \`t0\` move along the memory.

**In practice.** A model's weights can be kept in a table of numbers called a tensor. The distance from one number to the next along a row is called a stride. Going down a column can have a much larger stride.

> **Try it.** Put a fifth number, 30, at the end of the list, and have it added too. Two lines have to change. Why two?

\`\`\`file
list.s
\`\`\`

This program should add up 3, 1, 4, 1 and 5, which is 14. It says 11. One line is wrong.

> **Then.** Step through it and watch what \`t3\` reads each time. Mend the line that is wrong.

\`\`\`file anew
mend.s
\`\`\`

The same walk along memory can look for something instead of adding it up. Here \`t2\` should end as the **largest** number in the list.

- \`bge t2, t3, skip\` jumps to where you write \`skip:\`, when \`t2\` is already as large as \`t3\`.
- \`mv t2, t3\` copies \`t3\` into \`t2\`.

> **Further.** In place of line 10, write both, and \`skip:\` on a line of its own where the jump should land, so that \`t2\` ends as 9, the largest, and not the sum.

\`\`\`file anew
largest.s
\`\`\``,
  steps: [mend, largest],
  check(end) {
    const sum = register(end, 't2');
    if (end.failed) return { right: false, says: end.stopped! };
    const kept = wordAt(end.memory, MEMORY_FROM + 16) === 30;
    if (sum === 72 && kept) return { right: true, says: 't2 is 72. The memory does not know how long your list is: only your program does, and that is why two lines changed.' };
    if (kept) return { right: false, says: `The 30 is in memory, but t2 ends at ${sum}. How many numbers does the program think there are?` };
    return { right: false, says: 'There is no 30 after the 7 yet. Put it at the end of line 2, after a comma.' };
  },
};

/** Where a dot of a check's picture is, as `p` is in the shader: (0, 0) is the middle, and y goes up. */
const placeOf = (size: number, at: number): [number, number] => [((at % size) + 0.5) / size * 2 - 1, 1 - (Math.floor(at / size) + 0.5) / size * 2];

/** The lit shapes of a picture, each its dots that touch: how many dots it has and where its middle is, the largest first. */
function shapesOf({ size, bright }: Dots, lit: (one: number) => boolean): { dots: number; x: number; y: number }[] {
  const seen = new Uint8Array(size * size);
  const shapes: { dots: number; x: number; y: number }[] = [];
  for (let from = 0; from < size * size; from += 1) {
    if (seen[from] || !lit(bright[from]!)) continue;
    const next = [from];
    seen[from] = 1;
    const shape = { dots: 0, x: 0, y: 0 };
    for (let at = next.pop(); at !== undefined; at = next.pop()) {
      const [x, y] = placeOf(size, at);
      [shape.dots, shape.x, shape.y] = [shape.dots + 1, shape.x + x, shape.y + y];
      const [column, row] = [at % size, Math.floor(at / size)];
      for (const [c, r] of [[column + 1, row], [column - 1, row], [column, row + 1], [column, row - 1]] as const) {
        const one = r * size + c;
        if (c < 0 || r < 0 || c >= size || r >= size || seen[one] || !lit(bright[one]!)) continue;
        seen[one] = 1;
        next.push(one);
      }
    }
    shapes.push({ dots: shape.dots, x: shape.x / shape.dots, y: shape.y / shape.dots });
  }
  return shapes.sort((a, b) => b.dots - a.dots);
}

/** The picture's second step: extend it, with a second sun, smaller, on the left. */
const two: ShaderLab & { check: NonNullable<ShaderLab['check']> } = {
  kind: 'shader',
  id: 'dots--2',
  file: 'two.glsl',
  title: '3 · A picture from a few lines, step 2',
  lesson: '',
  start: `// Runs once for every dot of the picture, all at once.
// p is where the dot is: (0, 0) is the middle.
const float size = 0.4;   // how big the sun is: try 0.2 or 0.6
const float glow = 0.6;   // how far its light reaches

vec3 colour(vec2 p) {
  vec3 sun = vec3(1.0, 0.75, 0.3);      // red, green, blue
  vec3 sky = vec3(0.04, 0.07, 0.16);

  float far = length(p - vec2(0.5, 0.0)); // how far from the sun
  float edge = size + 0.03 * sin(time * 2.0);

  if (far < edge) return sun;
  return sky + sun * glow * 0.1 / far;  // brighter near the sun
}`,
  check(picture) {
    const top = Math.max(...picture.bright);
    const low = Math.min(...picture.bright);
    const shapes = top - low < 0.2 ? [] : shapesOf(picture, (one) => one >= (top + low) / 2).filter((one) => one.dots > 3);
    const near = (one: { x: number; y: number }, x: number, y: number) => Math.hypot(one.x - x, one.y - y) < 0.12;
    const first = shapes.find((one) => near(one, 0.5, 0));
    const second = shapes.find((one) => near(one, -0.5, 0.3));
    if (!shapes.length) return { right: false, says: 'There is no sun to be seen in the picture.' };
    if (!first) return { right: false, says: 'The first sun should stay on the right, at (0.5, 0). Keep line 10 as it is, and ask a second distance beside it.' };
    if (shapes.length < 2) return { right: false, says: 'There is one sun. A dot is sun where it is near the first || near the second: length(p - vec2(-0.5, 0.3)).' };
    if (!second) return { right: false, says: `There is a second sun, at about (${shapes.find((one) => one !== first)!.x.toFixed(1)}, ${shapes.find((one) => one !== first)!.y.toFixed(1)}). It should be at (−0.5, 0.3).` };
    const ratio = second.dots / first.dots;
    if (ratio > 0.6) return { right: false, says: 'The second sun is as large as the first. Half as large is half the edge: edge / 2.0.' };
    if (ratio < 0.1) return { right: false, says: 'The second sun is very small. Half as large is half the edge: edge / 2.0.' };
    return { right: true, says: 'Two suns from one question asked twice. Each dot still works alone: it only asks one more distance.' };
  },
};

const dots: ShaderLab & { check: NonNullable<ShaderLab['check']> } = {
  kind: 'shader',
  id: 'dots',
  title: '3 · A picture from a few lines',
  start: `// Runs once for every dot of the picture, all at once.
// p is where the dot is: (0, 0) is the middle.
const float size = 0.4;   // how big the sun is: try 0.2 or 0.6
const float glow = 0.6;   // how far its light reaches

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

Change a number, such as how big the sun is on line 3, and the picture follows. Make a mistake, and the last good picture stays while you mend it.

> **Try it.** Move the sun to the right, by half. There is nothing to move: only line 10 asks how far a dot is from the middle. What if the middle was somewhere else?

\`\`\`file
dots.glsl
\`\`\`

Here the sun is on the right, as you put it. A dot can ask two questions as easily as one: how far it is from each of two places.

> **Then.** Put a second sun on the left, at (−0.5, 0.3), half as large as the first. \`||\` joins two questions, and either may be true.

\`\`\`file anew
two.glsl
\`\`\``,
  steps: [two],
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

/** The night of the moon's lesson as it begins. */
const MOON = `const float size = 0.4;                               // how large the moon is: try 0.2 or 0.8
const float glow = 0.6;                               // how far its light reaches

// The sky: asked of every dot above the sea, and below it.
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
}`;

/** The moon's second step: break it, then mend it. The water asks the place it is at, not the one as far above the line. */
const mirror: ShaderLab & { check: NonNullable<ShaderLab['check']> } = {
  kind: 'shader',
  id: 'moon--2',
  file: 'mirror.glsl',
  title: '4 · The moon on the water, step 2',
  lesson: '',
  start: MOON.replace('horizon + deep + lean', 'horizon - deep + lean'),
  check({ size, bright }) {
    let [sky, water] = [0, 0];
    bright.forEach((one, at) => {
      const [, y] = placeOf(size, at);
      if (y > -0.1 && one > 0.5) sky += 1;
      if (y < -0.2 && one > 0.2) water += 1;
    });
    if (sky < 4) return { right: false, says: 'There is no moon to be seen in the sky. Mend the water, and leave the sky as it came.' };
    if (water < 8) return { right: false, says: 'The sea is still dark under the moon. A dot of water should ask the sky at the place as far above the line as it is below it.' };
    return { right: true, says: 'The road of light is back. Below the line is horizon − deep; as far above it is horizon + deep, and that is the place to ask.' };
  },
};

const moon: ShaderLab & { check: NonNullable<ShaderLab['check']> } = {
  kind: 'shader',
  id: 'moon',
  title: '4 · The moon on the water',
  start: MOON,
  lesson: `The same question as before, **what colour are you?**, now makes a whole night. Two new ideas do it.

**A mirror.** A dot under the horizon does not work out a colour of its own. It asks the sky, at the place as far above the line as it is below.

- \`deep\` is how far below the line the dot is.
- \`horizon + deep\` is as far above it. Whatever is in the sky is in the water too, upside down.

**Waves from \`sin\`.** \`sin\` goes up and down between −1 and 1. Give it where a dot is, and it goes up and down across the picture, in stripes.

- \`swell\` is the long waves. \`30.0 / (deep + 0.3)\` grows quickly near the line, so far off they are close together.
- \`ripple\` is small quick ones. With \`time\` in it, the stripes move.
- The water asks a little to the side of the mirrored place, by \`wave\`, and so the moon wobbles.
- A wave leans, and shows a piece of sky a little higher or lower. That breaks the moon into a road of light.

> **Try it.** Make the moon a crescent: a circle with a second circle taken out of it, a little to one side. Only line 13 has to change. \`&&\` joins two questions, and both have to be true. What happens to the moon in the water?

\`\`\`file
moon.glsl
\`\`\`

Here the sea has stopped giving the moon back. One line of the mirror asks the wrong place.

> **Then.** Find that line and mend it, so that the road of light is under the moon again.

\`\`\`file anew
mirror.glsl
\`\`\``,
  steps: [mirror],
  check({ size, bright }) {
    const sky = new Set<number>();
    let water = 0;
    bright.forEach((one, at) => {
      const [, y] = placeOf(size, at);
      if (y > -0.1 && one > 0.5) sky.add(at);
      if (y < -0.2 && one > 0.2) water += 1;
    });
    if (sky.size < 4) return { right: false, says: 'There is no moon to be seen in the sky. Is line 13 still asking how far a dot is from the moon?' };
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
    if (!bitten(sky, size)) return { right: false, says: 'Part of the moon is cut away along a straight line. The inside of a crescent curves: take away a circle, with length, as line 10 does.' };
    if (!water) return { right: false, says: 'There is a crescent in the sky, but none in the sea. Change the moon in sky, which the water asks too.' };
    return { right: true, says: 'A crescent: one circle with another taken out of it. The water shows it too without a word from you, since every dot of the sea asks the sky.' };
  },
};

export const LABS: readonly Worked[] = [loop, list, dots, moon];
