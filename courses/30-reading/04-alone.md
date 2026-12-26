workspace: reading | Reading an ML paper
project: reading4 | 4 · On your own

# A second paper
Here is a second made-up paper, about Harbor, a method that sorts sounds into kinds. Every number in it is made up too.

It has an abstract, a table and three lines of appendix, all in the program. This time nothing says which question to ask. Some of its claims do not hold, and at least one does.

Read it as you have learned to: the claim first, then what it was measured beside, then how many runs and how many tasks are behind it. Write what you need above your notes, as in any lesson before.

> **Try it.** Fill in your notes: `honest`, the gap for Harbor you would write down, over every task it was tried on and beside the best of the others; and `holds`, the sentence, 2 or 3, that the figures support.

```js start second.js
// A second made-up paper. No real paper is quoted, and every number is made up.
const ABSTRACT = [
  'We present Harbor, which listens to each sound at two speeds.',
  'On the 3 sets of sounds we show, Harbor is up to 5.8 points better ' +
    'than the best of the other methods.',
  "On Engines, every one of Harbor's five runs beats every one of Moss's five runs.",
  'We believe that it will serve well wherever sounds are sorted.',
];

// Its table: of a hundred sounds, how many each method sorts right.
const TASKS = ['Rain', 'Engines', 'Voices'];
const TABLE = {
  Basic: [60.1, 70.4, 55.0],
  Fern: [64.9, 72.0, 58.8],
  Moss: [63.5, 73.1, 59.6],
  Harbor: [65.2, 76.2, 60.0],
};

// Its appendix, in three lines.
// 1. Every task Harbor was tried on, and its score there less the best score of the others.
const TRIED = { Rain: 0.3, Engines: 3.1, Voices: 0.4, Waves: -2.4, Bells: -1.9 };
// 2. Five runs on Engines, each from another seed, of Harbor and of Moss,
//    the best of the others on Engines.
const RUNS = {
  Moss: [73.1, 72.8, 73.5, 72.6, 73.0],
  Harbor: [76.2, 75.4, 75.9, 76.6, 75.7],
};
// 3. All four methods were tuned alike, on sounds kept apart from those scored here.

ABSTRACT.forEach((sentence, at) => console.log(at + 1, sentence));
console.log('');
console.log('Method'.padEnd(8) + TASKS.map((task) => task.padStart(9)).join(''));
for (const method of Object.keys(TABLE)) {
  console.log(method.padEnd(8) + TABLE[method].map((one) => one.toFixed(1).padStart(9)).join(''));
}
console.log('');

// Your notes on the paper. Write what you need above them.
const honest = 0; // the gap for Harbor, over every task tried, beside the best of the others
const holds = 0; // the sentence, 2 or 3, that the figures support

console.log('My gap for Harbor:', honest);
console.log('The figures support sentence', holds);
```
```js tests
check('the gap over every task tried, beside the best of the others', () =>
  Math.abs(honest - -0.1) < 0.005);
check('the sentence the figures support', () => holds === 3);
```
```done
Over the five tasks it was tried on, Harbor is 0.1 behind the best of the others. The 5.8 was the gap beside Basic, the weakest row: beside the best of the others it is 3.1 at most. On Engines Harbor is ahead in all 25 pairs of runs, so that sentence holds.
```
```js answer
const ABSTRACT = [
  'We present Harbor, which listens to each sound at two speeds.',
  'On the 3 sets of sounds we show, Harbor is up to 5.8 points better ' +
    'than the best of the other methods.',
  "On Engines, every one of Harbor's five runs beats every one of Moss's five runs.",
  'We believe that it will serve well wherever sounds are sorted.',
];

const TASKS = ['Rain', 'Engines', 'Voices'];
const TABLE = {
  Basic: [60.1, 70.4, 55.0],
  Fern: [64.9, 72.0, 58.8],
  Moss: [63.5, 73.1, 59.6],
  Harbor: [65.2, 76.2, 60.0],
};

const TRIED = { Rain: 0.3, Engines: 3.1, Voices: 0.4, Waves: -2.4, Bells: -1.9 };
// Moss is the best of the others on Engines.
const RUNS = {
  Moss: [73.1, 72.8, 73.5, 72.6, 73.0],
  Harbor: [76.2, 75.4, 75.9, 76.6, 75.7],
};

ABSTRACT.forEach((sentence, at) => console.log(at + 1, sentence));
console.log('');
console.log('Method'.padEnd(8) + TASKS.map((task) => task.padStart(9)).join(''));
for (const method of Object.keys(TABLE)) {
  console.log(method.padEnd(8) + TABLE[method].map((one) => one.toFixed(1).padStart(9)).join(''));
}
console.log('');

// The gaps of every task tried, and their mean.
const gaps = Object.values(TRIED);
let sum = 0;
for (const gap of gaps) sum += gap;
console.log('Over', gaps.length, 'tasks tried, the mean gap is', (sum / gaps.length).toFixed(2));

// On Engines, every pair of one run of Harbor and one of Moss.
let ahead = 0;
for (const one of RUNS.Harbor) {
  for (const other of RUNS.Moss) if (one > other) ahead += 1;
}
console.log('On Engines, Harbor is ahead in', ahead, 'pairs of 25.');

const honest = Number((sum / gaps.length).toFixed(2));
const holds = 3;

console.log('My gap for Harbor:', honest);
console.log('The figures support sentence', holds);
```

## What to ask of a paper
The questions of this course, in one place.

1. What is the claim: which method, beside which baseline, by how much, on how many tasks?
2. Where does the figure's axis begin, and where do its lines cross?
3. How big is the gap beside the best of the others, not the weakest?
4. Was the baseline tuned with the same care, on data kept apart?
5. How many runs is each number from, and is it their mean or their best?
6. How many tasks were tried, and how many are shown?
7. What does the method cost to run?
8. Does the idea show when you try it small, on more than one seed, and which part does the work?

Every fault in this course is found in published papers, and so is every kind of care.
