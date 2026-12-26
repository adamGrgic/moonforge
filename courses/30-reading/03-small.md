workspace: reading | Reading an ML paper
project: reading3 | 3 · Try it small

# The claim in ten lines
The surest way to read a paper is to try its idea yourself, small, on data you make. Many sound ideas show there too; some show only when large.

Here a thing to sort is a number from -1 to 1, and its kind is whether it is above 0. A method never sees the number. It sees a **look**: the number with **noise**, a little added by chance, drawn from a seed as in part 2.

Plain takes one look and says whether it is above 0. Lantern does two things. It **clips** each look: above 1 counts as 1, and below -1 as -1. And it looks twice, and takes the mean of both.

Run it. The first three things are printed with their looks.

> **Try it.** Write `lantern`: whether the mean of its two looks, each clipped, is above 0.

```js start claim.js
// Chance from a seed: the same seed gives the same numbers on every run.
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296; // from 0 up to 1
}
// Noise: as often above 0 as below, about as large as the number itself, never beyond 3.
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

for (const thing of THINGS.slice(0, 3)) {
  const looks = thing.looks.map((look) => look.toFixed(2)).join('  ');
  console.log('number', thing.truth.toFixed(2).padStart(5), '  looks', looks);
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
check('a mixed pair whose mean is above 0', () => lantern({ looks: [0.9, -0.2] }), true);
check('each look is clipped before the mean is taken', () => lantern({ looks: [3, -1.5] }), false);
check('clipped whichever of the two is the large one', () => lantern({ looks: [-1.2, 4] }), false);
check('the second look is clipped too', () => lantern({ looks: [-1.5, 3] }), false);
check(
  'it goes by its looks, and never by the number itself',
  () => lantern({ truth: 0.9, looks: [-0.5, -0.2] }),
  false,
);
check('on these things it is right more often than Plain', () => score(lantern) > score(plain));
```
```done
Two looks are right more often than one: 75.9 of a hundred against 69.9. Three lines of yours were enough to see it. But we have tested the idea on our own small example. To check the paper's result, we would need its pictures, its baselines and its way of scoring. Which of Lantern's two parts did it is the next lesson.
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

for (const thing of THINGS.slice(0, 3)) {
  const looks = thing.looks.map((look) => look.toFixed(2)).join('  ');
  console.log('number', thing.truth.toFixed(2).padStart(5), '  looks', looks);
}
console.log('@bars score-of-each', JSON.stringify([score(plain), score(lantern)]));
console.log('Plain  ', score(plain).toFixed(1));
console.log('Lantern', score(lantern).toFixed(1));
console.log('The gap:', (score(lantern) - score(plain)).toFixed(1), 'points.');
```

# Take one thing away
Lantern does two things: it clips each look, and it looks twice. The paper's gap is for both together. Which of them earned it?

A paper should say, and many do not. You can find out. Take one part away, leave all else as it is, and measure again. That is an **ablation**. If the score falls, that part did the work. If it stays, the part did nothing here, however many pages it is given.

Here `parts` says what is switched on: `parts.clip` for the clipping, and `parts.twice` for the second look. So far `lantern` takes no notice of them. Without the second look, the first is all there is.

First say which part you think earned the gap, and which row will fall furthest.

> **Try it.** Change `lantern` so that it clips only where `parts.clip` is true, and takes the second look only where `parts.twice` is true.

```js start away.js
// Chance from a seed: the same seed gives the same numbers on every run.
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296; // from 0 up to 1
}
// Noise: as often above 0 as below, about as large as the number itself, never beyond 3.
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
  'all of it: the second look is clipped too',
  () => lantern({ looks: [-1.5, 3] }, { clip: true, twice: true }),
  false,
);
check(
  'all of it: clipped whichever of the two is the large one',
  () => lantern({ looks: [-1.2, 4] }, { clip: true, twice: true }),
  false,
);
check(
  'all of it: a mixed pair whose mean is above 0',
  () => lantern({ looks: [0.9, -0.2] }, { clip: true, twice: true }),
  true,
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
Without the second look, Lantern is one look alone, and loses the whole gap. The two rows without it are equal, and must be: clipping one look never changes whether it is above 0. Without the clipping it is 76.4, half a point above all of it. But that is one seed.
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

## Twenty seeds
Part 2 taught not to trust one run. So run the rows again, on seeds 1 to 20.

On each seed all four rows see the same things, so compare them seed by seed: all of it, less the row without a part. In part 2, the runs of Lantern and of Kite each had draws of their own, so the luck of the draw was mixed into their gap of 0.4. Here the luck is the same on both sides, and what is left is the part.

The bars will show what the clipping is worth on each seed. Decide first whether it is behind on most of them.

> **Then.** Write `tally(differences)`: their mean, and on how many of them the difference is below 0, as `{ mean, behind }`.

```js start seeds.js on
// The same 2000 things as above, but drawn from the seed `start`.
function made(start) {
  seed = start;
  const things = [];
  for (let n = 0; n < 2000; n += 1) {
    const truth = chance() * 2 - 1;
    things.push({ truth, looks: [truth + noise(), truth + noise()] });
  }
  return things;
}

// The score of Lantern with these parts on these things.
function scoreOn(things, parts) {
  let right = 0;
  for (const thing of things) {
    if (lantern(thing, parts) === thing.truth > 0) right += 1;
  }
  return (right * 100) / things.length;
}

// The mean of a list of differences, and on how many of them it is below 0.
function tally(differences) {
  return { mean: 0, behind: 0 };
}

const clipping = [];
const looking = [];
for (let start = 1; start <= 20; start += 1) {
  const things = made(start);
  const all = scoreOn(things, { clip: true, twice: true });
  clipping.push(all - scoreOn(things, { clip: false, twice: true }));
  looking.push(all - scoreOn(things, { clip: true, twice: false }));
}
const bars = clipping.map((difference) => Number(difference.toFixed(2)));
console.log('@bars clipping-on-each-seed', JSON.stringify(bars));
for (const [name, list] of [['The clipping', clipping], ['The second look', looking]]) {
  const { mean, behind } = tally(list);
  console.log(`${name}: ${mean.toFixed(1)} on average, behind on ${behind} of 20 seeds.`);
}
```
```js tests
check('the mean of three differences', () => tally([1, 2, -6]).mean, -1);
check('behind counts those below 0', () => tally([1, 2, -6]).behind, 1);
check('level is not behind', () => tally([0, -0.5]).behind, 1);
check('the clipping over twenty seeds', () => tally(clipping), { mean: -0.3225, behind: 18 });
check('the second look over twenty seeds', () => tally(looking), { mean: 5.9775, behind: 0 });
```
```done
On 20 seeds of 20 the second look is ahead, by about 6 points: that claim held every time. The clipping is behind on 18 of 20, by about 0.3: it is for looks that are now and then wildly off, and this noise has none. One seed could not tell you that. Twenty can. And Lantern uses two looks at each thing, where Plain gets one. We have not measured how long either takes.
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

function made(start) {
  seed = start;
  const things = [];
  for (let n = 0; n < 2000; n += 1) {
    const truth = chance() * 2 - 1;
    things.push({ truth, looks: [truth + noise(), truth + noise()] });
  }
  return things;
}

function scoreOn(things, parts) {
  let right = 0;
  for (const thing of things) {
    if (lantern(thing, parts) === thing.truth > 0) right += 1;
  }
  return (right * 100) / things.length;
}

function tally(differences) {
  let sum = 0;
  let behind = 0;
  for (const difference of differences) {
    sum += difference;
    if (difference < 0) behind += 1;
  }
  return { mean: sum / differences.length, behind };
}

const clipping = [];
const looking = [];
for (let start = 1; start <= 20; start += 1) {
  const things = made(start);
  const all = scoreOn(things, { clip: true, twice: true });
  clipping.push(all - scoreOn(things, { clip: false, twice: true }));
  looking.push(all - scoreOn(things, { clip: true, twice: false }));
}
const bars = clipping.map((difference) => Number(difference.toFixed(2)));
console.log('@bars clipping-on-each-seed', JSON.stringify(bars));
for (const [name, list] of [['The clipping', clipping], ['The second look', looking]]) {
  const { mean, behind } = tally(list);
  console.log(`${name}: ${mean.toFixed(1)} on average, behind on ${behind} of 20 seeds.`);
}
```

# When the looks are wild
An ablation is true of the data it was run on. Lantern's noise so far is never beyond 3, and clipping is for looks that are now and then wildly off.

So make them so. Give the noise in each look a one-in-ten chance of being eight times as large, as from a camera that now and then misfires. Then run the same twenty seeds and compare seed by seed, as before.

Here `roll` is a fresh draw of chance, from 0 up to 1, made for each look. A roll below 0.1 comes one time in ten.

Decide first whether the clipping will help now.

> **Try it.** Write `wild(noise, roll)`: the noise eight times as large where `roll` is below 0.1, and as it is elsewhere.

```js start wild.js
// Chance from a seed: the same seed gives the same numbers on every run.
let seed = 1;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296; // from 0 up to 1
}
// Noise: as often above 0 as below, about as large as the number itself, never beyond 3.
function noise() {
  return (chance() + chance() + chance() + chance() - 2) * 1.5;
}

// The noise eight times as large where the roll is below 0.1, and as it is elsewhere.
function wild(noise, roll) {
  return noise;
}

// 2000 things from the seed `start`, each look with noise that is now and then wild.
function made(start) {
  seed = start;
  const things = [];
  for (let n = 0; n < 2000; n += 1) {
    const truth = chance() * 2 - 1;
    const look = () => truth + wild(noise(), chance());
    things.push({ truth, looks: [look(), look()] });
  }
  return things;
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

function scoreOn(things, parts) {
  let right = 0;
  for (const thing of things) {
    if (lantern(thing, parts) === thing.truth > 0) right += 1;
  }
  return (right * 100) / things.length;
}

function tally(differences) {
  let sum = 0;
  let behind = 0;
  for (const difference of differences) {
    sum += difference;
    if (difference < 0) behind += 1;
  }
  return { mean: sum / differences.length, behind };
}

const clipping = [];
const looking = [];
for (let start = 1; start <= 20; start += 1) {
  const things = made(start);
  const all = scoreOn(things, { clip: true, twice: true });
  clipping.push(all - scoreOn(things, { clip: false, twice: true }));
  looking.push(all - scoreOn(things, { clip: true, twice: false }));
}
const bars = clipping.map((difference) => Number(difference.toFixed(2)));
console.log('@bars clipping-on-each-seed', JSON.stringify(bars));
for (const [name, list] of [['The clipping', clipping], ['The second look', looking]]) {
  const { mean, behind } = tally(list);
  console.log(`${name}: ${mean.toFixed(1)} on average, behind on ${behind} of 20 seeds.`);
}
```
```js tests
check('a roll below 0.1: eight times as large', () => wild(0.5, 0.05), 4);
check('a roll of 0.1 or more: as it is', () => wild(0.5, 0.1), 0.5);
check('noise below 0 grows below 0', () => wild(-0.25, 0.01), -2);
check('a roll near 1', () => wild(-0.25, 0.99), -0.25);
check('with wild looks the clipping is behind on 1 seed of 20', () => tally(clipping).behind, 1);
check('and ahead by about half a point', () => tally(clipping).mean, 0.4825);
```
```done
Now the clipping helps on 19 seeds of 20, by about 0.5, and the second look still earns about 5. The part that cost a little on calm looks earns a little on wild ones. So an ablation that finds a part does nothing says: nothing, on this data. It may still help elsewhere. Ask what data a paper's ablation was run on.
```
```js answer
let seed = 1;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function noise() {
  return (chance() + chance() + chance() + chance() - 2) * 1.5;
}

function wild(noise, roll) {
  return roll < 0.1 ? noise * 8 : noise;
}

function made(start) {
  seed = start;
  const things = [];
  for (let n = 0; n < 2000; n += 1) {
    const truth = chance() * 2 - 1;
    const look = () => truth + wild(noise(), chance());
    things.push({ truth, looks: [look(), look()] });
  }
  return things;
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

function scoreOn(things, parts) {
  let right = 0;
  for (const thing of things) {
    if (lantern(thing, parts) === thing.truth > 0) right += 1;
  }
  return (right * 100) / things.length;
}

function tally(differences) {
  let sum = 0;
  let behind = 0;
  for (const difference of differences) {
    sum += difference;
    if (difference < 0) behind += 1;
  }
  return { mean: sum / differences.length, behind };
}

const clipping = [];
const looking = [];
for (let start = 1; start <= 20; start += 1) {
  const things = made(start);
  const all = scoreOn(things, { clip: true, twice: true });
  clipping.push(all - scoreOn(things, { clip: false, twice: true }));
  looking.push(all - scoreOn(things, { clip: true, twice: false }));
}
const bars = clipping.map((difference) => Number(difference.toFixed(2)));
console.log('@bars clipping-on-each-seed', JSON.stringify(bars));
for (const [name, list] of [['The clipping', clipping], ['The second look', looking]]) {
  const { mean, behind } = tally(list);
  console.log(`${name}: ${mean.toFixed(1)} on average, behind on ${behind} of 20 seeds.`);
}
```
