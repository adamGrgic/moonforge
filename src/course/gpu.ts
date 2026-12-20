// A course on graphics cards, from one coloured dot to how they are made quick. Each part is a project of its own in the workspace GPUs.
// A lesson is at most 150 words: what it is, why it is so, what to look at, and one thing to try. What it begins with runs as it stands.

import type { Answer, Dots, ShaderLab } from '../labs.ts';

type Rgb = readonly [number, number, number];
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

const lesson = (id: string, title: string, start: string, says: string, check?: ShaderLab['check']): ShaderLab => ({ kind: 'shader', id: `gpu-${id}`, file: id, title, start, lesson: says, ...(check ? { check } : {}) });

/** 1 · What a GPU is. */
export const GPU_1: readonly ShaderLab[] = [
  lesson('one', '01 · One small program, a million dots', `// This runs once for every dot of the picture.
vec3 colour(vec2 p) {
  return vec3(0.1, 0.3, 0.8);   // red, green and blue, from 0 to 1
}`, `The processor of your computer is a few very quick workers. A graphics card is **thousands of slower ones**, who all do the same thing at the same time.

What they do is this small program. Your card runs it once for every dot of the picture, and does so again for each new picture. A whole screen is two million dots.

It gives back one colour: how much red, green and blue light.

- Open **Picture** with Alt+5. It stays open for the lessons after this one.
- Every dot gets the same answer here, so all of it is blue.

> **Try it.** Make it yellow. There is no number for yellow: which two lights make it?`,
    (dots) => {
      const [r, g, b] = at(dots, 0, 0);
      if (r > 0.6 && g > 0.5 && b < 0.4) return yes('Yellow. Red and green light together make it, and you told a whole picture of dots with one line.');
      if (b > 0.4) return no('There is blue in it still. That is the third number.');
      return no(`The middle has ${r.toFixed(1)} red and ${g.toFixed(1)} green. Yellow takes much of both.`);
    }),
  lesson('place', '02 · Each one knows its place', `vec3 colour(vec2 p) {
  // p.x is -1 at the left, 0 in the middle and 1 at the right.
  float across = p.x * 0.5 + 0.5;       // now 0 to 1
  return vec3(across);                  // the same for all three lights
}`, `If every worker ran the same program on the same numbers, every dot would look the same. One thing differs: **p, where the dot is**.

\`p\` is two numbers. \`p.x\` says how far across, \`p.y\` how far up. The middle is (0, 0), and the longer side of the picture goes on a little past 1.

- A colour goes from 0 to 1, and \`p.x\` from -1 to 1. So the line halves it and adds a half.
- Nobody goes over the picture from left to right. Each dot works out its own grey, all at once.

> **Try it.** Make it dark at the bottom and bright at the top.`,
    (dots) => {
      const [top, low, left, right] = [lit(dots, 0, 0.85), lit(dots, 0, -0.85), lit(dots, -0.85, 0), lit(dots, 0.85, 0)];
      if (top - low > 0.5 && Math.abs(left - right) < 0.15) return yes('Bright at the top. You changed one letter, and every dot asked another question.');
      if (low - top > 0.5) return no('It is the wrong way up: p.y is greater at the top. Is there a minus too many?');
      if (Math.abs(right - left) > 0.3) return no('It still changes from left to right. Which part of p says how far up a dot is?');
      return no('Top and bottom are much the same yet.');
    }),
  lesson('if', '03 · One question, two answers', `vec3 colour(vec2 p) {
  vec3 dark = vec3(0.05, 0.07, 0.15);
  vec3 bright = vec3(1.0, 0.7, 0.3);

  if (p.x > 0.0) return bright;
  return dark;
}`, `A shape is a question with two answers: **am I in it or not?**

Here each dot asks whether it is right of the middle. Half of them say yes.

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
    }),
  lesson('circle', '04 · A circle that nobody draws', `vec3 colour(vec2 p) {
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
    }),
  lesson('edge', '05 · Soft edges', `vec3 colour(vec2 p) {
  float far = length(p);

  // step gives 1 where far is below 0.5, and 0 everywhere else.
  float inside = step(far, 0.5);

  return vec3(inside);
}`, `Look closely at the edge: it is a staircase. A dot is wholly in or wholly out, and dots are square.

The way out is to let an answer be **between yes and no**.

\`smoothstep(a, b, x)\` is 0 where x is below \`a\`, 1 above \`b\`, and goes gently from one to the other in between. \`1.0 -\` in front of it turns it round.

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
    }),
  lesson('time', '06 · Sixty pictures a second', `vec3 colour(vec2 p) {
  // time is how many seconds have gone by.
  vec2 ball = vec2(0.6 * cos(time), 0.0);

  float far = length(p - ball);         // how far from the ball
  float inside = 1.0 - smoothstep(0.14, 0.16, far);

  return vec3(0.04, 0.05, 0.1) + inside * vec3(0.4, 0.9, 1.0);
}`, `Nothing moves here. There is only **another picture**, and another, with a little more \`time\` in each.

No dot remembers what it was. It works out where the ball is now, from the clock alone.

Count what that takes. A full screen is 1920 × 1080 dots. At sixty pictures a second your program runs **124 million times a second**. That is why a graphics card has so many workers.

- \`cos(time)\` swings between -1 and 1.
- \`p - ball\` is where the dot is as seen from the ball.

> **Try it.** Let the ball go round in a circle. \`sin\` is the same swing as \`cos\`, a quarter of a turn behind.`),
];

/** 2 · Thinking in parallel. */
export const GPU_2: readonly ShaderLab[] = [
  lesson('repeat', '01 · Many, for the price of one', `vec3 colour(vec2 p) {
  // fract keeps only what is after the point: 1.7 becomes 0.7.
  vec2 cell = fract(p * 2.0) - 0.5;     // each cell has a middle of its own

  float far = length(cell);
  return vec3(1.0 - smoothstep(0.3, 0.34, far));
}`, `On an ordinary processor you would draw many circles with a loop. Here you **fold the space** instead.

\`fract\` counts up to 1 and begins again. After it, every dot believes it is in the one and only cell. It draws one circle, in its own cell.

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
    }),
  lesson('chance', '02 · Chance without a memory', `// Scrambles two numbers into one between 0 and 1.
float chance(vec2 cell) {
  return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

vec3 colour(vec2 p) {
  vec2 cell = floor(p * 6.0);           // which cell this dot is in
  float lucky = chance(cell);
  return vec3(lucky);
}`, `All the dots of a cell should agree on its grey. But they cannot talk to each other, and nothing is stored. How do they agree?

They all **work out the same number** from the same start: the number of the cell. \`floor\` gives it, and \`chance\` scrambles it.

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
    }),
  lesson('loop', '03 · A loop in every dot', `vec3 colour(vec2 p) {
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

- Dots outside leave after two or three rounds. Dots inside go all the way.
- The workers of a card go **in step, in groups**. One that is done early waits for the slowest of its group. So the edge of the shape costs the most.

> **Try it.** Set \`MOST\` to 200. What becomes sharper, and what stays as it was?`),
  lesson('noise', '04 · Clouds', `float chance(vec2 cell) {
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

> **Try it.** Add a second noise at twice the size, \`p * 8.0\`, half as strong. Then a third, at \`p * 16.0\`. When does it look like a cloud?`),
  lesson('distance', '05 · Shapes are distances', `float disc(vec2 p, float r) {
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
    }),
  lesson('neighbour', '06 · No dot can see another', `float height(vec2 p) {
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

That is the second habit: on a graphics card, **doing a thing again is often cheaper than waiting for it**.

> **Try it.** The light comes from the left. Let it come from above. Which neighbour does a dot need now?`),
  lesson('ray', '07 · Into the picture', `float world(vec3 at) {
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

- Eighty steps for every dot, sixty times a second, and the card does not mind.
- How steep it is where the ray arrived says how much sun it gets. That is the neighbour trick, in three directions.

> **Try it.** Put a second ball beside the first, smaller. \`world\` is the only place that knows what there is.`),
];
