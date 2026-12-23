workspace: reading | Reading an ML paper
project: reading3 | 3 · Try it small

# The claim in ten lines
The surest way to read a paper is to try its idea yourself, small: on data you make, in a few lines. An idea that is sound mostly shows there too.

Here a thing to sort is one number, and its kind is whether it is above 0. A method never sees the number. It sees a **look**: the number with **noise**, a little added by chance. The chance comes from a **seed**, a number that fixes every draw, so each run is the same.

Plain takes one look and says whether it is above 0. The made-up paper's method, Lantern, does two things. It **clips** each look: above 1 counts as 1, and below -1 as -1. And it looks twice, and takes the mean of both.

> **Try it.** Write `lantern`: whether the mean of its two looks, each clipped, is above 0.

```js start claim.js
// Chance from a seed: the same seed gives the same numbers on every run.
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296; // from 0 up to 1
}
// Noise: mostly small, now and then large, and as often above 0 as below.
function noise() {
  return (chance() + chance() + chance() + chance() - 2) * 1.5;
}

// 2000 things. Each is a number from -1 to 1, which no method sees, and two looks at it.
const THINGS = [];
for (let n = 0; n < 2000; n += 1) {
  const truth = chance() * 2 - 1;
  THINGS.push({ truth, looks: [truth + noise(), truth + noise()] });
}

// A look clipped: above 1 counts as 1, and below -1 as -1.
function clip(look) {
  return Math.max(-1, Math.min(1, look));
}

// Plain: one look. It says whether the thing is above 0.
function plain(thing) {
  return thing.looks[0] > 0;
}

// Lantern: two looks, thing.looks[0] and thing.looks[1], each clipped, and their mean.
function lantern(thing) {
  return thing.looks[0] > 0;
}

// The score of a method: of a hundred things, how many it sorts right.
function score(method) {
  let right = 0;
  for (const thing of THINGS) {
    if (method(thing) === thing.truth > 0) right += 1;
  }
  return (right * 100) / THINGS.length;
}

console.log('@bars score-of-each', JSON.stringify([score(plain), score(lantern)]));
console.log('Plain  ', score(plain).toFixed(1));
console.log('Lantern', score(lantern).toFixed(1));
console.log('The gap:', (score(lantern) - score(plain)).toFixed(1), 'points.');
```
```js tests
check('two looks above 0', () => lantern({ looks: [0.5, 0.2] }), true);
check('two looks below 0', () => lantern({ looks: [-0.5, -0.2] }), false);
check('the second look counts too', () => lantern({ looks: [-0.2, 0.9] }), true);
check('and can outweigh the first', () => lantern({ looks: [0.3, -0.8] }), false);
check('each look is clipped before the mean is taken', () => lantern({ looks: [3, -1.5] }), false);
check('clipped whichever of the two is the large one', () => lantern({ looks: [-1.2, 4] }), false);
check(
  'it goes by its looks, and never by the number itself',
  () => lantern({ truth: 0.9, looks: [-0.5, -0.2] }),
  false,
);
check('on these things it is right more often than Plain', () => score(lantern) > score(plain));
```
```done
The idea holds in the small: two looks are right more often than one, here by 6 points of a hundred. A toy says that the direction is real, and nothing of the size. Which of the two parts did it is the next lesson.
```
```js answer
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function noise() {
  return (chance() + chance() + chance() + chance() - 2) * 1.5;
}

const THINGS = [];
for (let n = 0; n < 2000; n += 1) {
  const truth = chance() * 2 - 1;
  THINGS.push({ truth, looks: [truth + noise(), truth + noise()] });
}

function clip(look) {
  return Math.max(-1, Math.min(1, look));
}

function plain(thing) {
  return thing.looks[0] > 0;
}

function lantern(thing) {
  const first = clip(thing.looks[0]);
  const second = clip(thing.looks[1]);
  return (first + second) / 2 > 0;
}

function score(method) {
  let right = 0;
  for (const thing of THINGS) {
    if (method(thing) === thing.truth > 0) right += 1;
  }
  return (right * 100) / THINGS.length;
}

console.log('@bars score-of-each', JSON.stringify([score(plain), score(lantern)]));
console.log('Plain  ', score(plain).toFixed(1));
console.log('Lantern', score(lantern).toFixed(1));
console.log('The gap:', (score(lantern) - score(plain)).toFixed(1), 'points.');
```

# Take one thing away
Lantern does two things. It **clips** each look at a thing: above 1 counts as 1, and below -1 as -1. And it looks twice, and takes the mean. The paper's gap is for both together. Which of them earned it?

A paper should say, and many do not. You can find out. Take one part away, leave all else as it is, and measure again. That is an **ablation**. If the score falls, that part did the work. If it stays, the part did nothing, however many pages it is given.

Here `parts` says what is switched on: `parts.clip` for the clipping, and `parts.twice` for the second look. So far `lantern` takes no notice of them.

Run it. The four rows are the same.

> **Try it.** Change `lantern` so that it clips only where `parts.clip` is true, and takes the second look only where `parts.twice` is true.

```js start away.js
// Chance from a seed: the same seed gives the same numbers on every run.
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296; // from 0 up to 1
}
// Noise: mostly small, now and then large, and as often above 0 as below.
function noise() {
  return (chance() + chance() + chance() + chance() - 2) * 1.5;
}

// 2000 things. Each is a number from -1 to 1, which no method sees, and two looks at it:
// the number with noise. The kind of a thing is whether its number is above 0.
const THINGS = [];
for (let n = 0; n < 2000; n += 1) {
  const truth = chance() * 2 - 1;
  THINGS.push({ truth, looks: [truth + noise(), truth + noise()] });
}

function clip(look) {
  return Math.max(-1, Math.min(1, look));
}

// Lantern, with a switch for each of its two parts.
// Without the second look, the first is all there is: let it stand in for the second.
function lantern(thing, parts) {
  let first = thing.looks[0];
  let second = thing.looks[1];
  first = clip(first);
  second = clip(second);
  return (first + second) / 2 > 0;
}

// The score of a method: of a hundred things, how many it sorts right.
function score(method) {
  let right = 0;
  for (const thing of THINGS) {
    if (method(thing) === thing.truth > 0) right += 1;
  }
  return (right * 100) / THINGS.length;
}

const ROWS = [
  ['Lantern, all of it', { clip: true, twice: true }],
  ['without the clipping', { clip: false, twice: true }],
  ['without the second look', { clip: true, twice: false }],
  ['without either', { clip: false, twice: false }],
];
const scores = [];
for (const [name, parts] of ROWS) {
  const got = score((thing) => lantern(thing, parts));
  scores.push(got);
  console.log(name.padEnd(24), got.toFixed(1));
}
console.log('@bars score-of-each-row', JSON.stringify(scores));
```
```js tests
check(
  'all of it: two looks, each clipped',
  () => lantern({ looks: [3, -1.5] }, { clip: true, twice: true }),
  false,
);
check(
  'without the clipping, the looks count as they are',
  () => lantern({ looks: [3, -1.5] }, { clip: false, twice: true }),
  true,
);
check(
  'with the second look, it can outweigh the first',
  () => lantern({ looks: [0.5, -0.9] }, { clip: true, twice: true }),
  false,
);
check(
  'without the second look, only the first counts',
  () => lantern({ looks: [0.5, -0.9] }, { clip: true, twice: false }),
  true,
);
check(
  'without either, a first look below 0',
  () => lantern({ looks: [-0.2, 5] }, { clip: false, twice: false }),
  false,
);
check(
  'without the clipping, two looks still',
  () => lantern({ looks: [-0.2, 5] }, { clip: false, twice: true }),
  true,
);
check(
  'it goes by its looks, and never by the number itself',
  () => lantern({ truth: 0.9, looks: [-0.5, -0.2] }, { clip: true, twice: true }),
  false,
);
check(
  'without the second look, it is right as often as one look alone',
  () => score((thing) => lantern(thing, { clip: true, twice: false })),
  score((thing) => thing.looks[0] > 0),
);
```
```done
The second look is all of it: without it Lantern is one look alone, and loses the whole gap. The clipping earns nothing, and here costs half a point. And a second look is twice the looking, which Plain was never given. Ten lines were enough to find that out.
```
```js answer
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function noise() {
  return (chance() + chance() + chance() + chance() - 2) * 1.5;
}

const THINGS = [];
for (let n = 0; n < 2000; n += 1) {
  const truth = chance() * 2 - 1;
  THINGS.push({ truth, looks: [truth + noise(), truth + noise()] });
}

function clip(look) {
  return Math.max(-1, Math.min(1, look));
}

function lantern(thing, parts) {
  let first = thing.looks[0];
  let second = parts.twice ? thing.looks[1] : first;
  if (parts.clip) {
    first = clip(first);
    second = clip(second);
  }
  return (first + second) / 2 > 0;
}

function score(method) {
  let right = 0;
  for (const thing of THINGS) {
    if (method(thing) === thing.truth > 0) right += 1;
  }
  return (right * 100) / THINGS.length;
}

const ROWS = [
  ['Lantern, all of it', { clip: true, twice: true }],
  ['without the clipping', { clip: false, twice: true }],
  ['without the second look', { clip: true, twice: false }],
  ['without either', { clip: false, twice: false }],
];
const scores = [];
for (const [name, parts] of ROWS) {
  const got = score((thing) => lantern(thing, parts));
  scores.push(got);
  console.log(name.padEnd(24), got.toFixed(1));
}
console.log('@bars score-of-each-row', JSON.stringify(scores));
```
