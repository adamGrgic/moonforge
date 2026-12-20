// The labs of this first look, as data: a lesson, the code to start from, and what is true once it is answered. How a lab is
// written as a folder of its own is still to be settled (moonforge-2); this is its shape in one file.

import type { Machine } from './riscv.ts';
import { MEMORY_FROM, REGISTERS, wordAt } from './riscv.ts';

/** What checking an answer says: whether it is right, and what to look at where it is not. */
export interface Answer {
  right: boolean;
  says: string;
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
  /** What is said once it is right. */
  done?: string;
}

export type Lab = AssemblyLab | ShaderLab | RecipeLab | ProgramLab;

const register = (end: Machine, name: string) => end.registers[(REGISTERS as readonly string[]).indexOf(name)]!;

const loop: AssemblyLab = {
  kind: 'assembly',
  id: 'loop',
  title: 'Add up with a loop',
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
  title: 'A list in memory',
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
  title: 'A picture from a few lines',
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

export const LABS: readonly Lab[] = [loop, list, dots];
