workspace: reading | Reading an ML paper
project: reading2 | 2 · Is it true?

# Beside what was it measured?
A new method is measured beside an older one, its **baseline**. The gap between the two is the paper's result. So it matters how well the baseline was treated.

Every method has **settings**: numbers that somebody chooses before it is run, such as how long it learns. A good one can be worth several points. Looking for it is called **tuning**.

A note under the made-up paper's table says that Lantern was tried with six settings, and the best was kept. Its baseline, Plain, was run once, with the setting it came with: the first.

Run it. The lines are the scores of the two methods at the six settings, on Birds. The paper's gap is from the top of one to the left end of the other.

> **Try it.** Write `fair`: our best score less their best, so that both are tuned alike.

```js start baseline.js
// The score on the task Birds at each of six settings. The numbers of a made-up paper.
const SETTINGS = [1, 2, 3, 4, 5, 6];
const PLAIN = [71.2, 73.9, 76.0, 75.1, 72.4, 70.3];
const LANTERN = [74.0, 76.2, 78.1, 77.0, 75.5, 73.1];

// The gap as the paper measures it: our best setting beside their first.
// Math.max(...list) is the largest number of a list.
function paper(ours, theirs) {
  return Math.max(...ours) - theirs[0];
}

// The gap where both are tuned alike: our best setting beside their best.
function fair(ours, theirs) {
  return 0;
}

for (let at = 0; at < SETTINGS.length; at += 1) {
  console.log('@line score-at-each-setting/Plain', SETTINGS[at], PLAIN[at]);
  console.log('@line score-at-each-setting/Lantern', SETTINGS[at], LANTERN[at]);
}
console.log('The gap in the paper:   ', paper(LANTERN, PLAIN).toFixed(1), 'points.');
console.log('The gap with both tuned:', fair(LANTERN, PLAIN).toFixed(1), 'points.');
```
```js tests
check('Lantern and Plain, both tuned', () => fair(LANTERN, PLAIN), 2.1);
check('best beside best, wherever they stand', () => fair([1, 5, 3], [2, 1, 4]), 1);
check('a method that is behind once both are tuned', () => fair([3, 2], [1, 6]), -3);
check('one setting each', () => fair([7], [4]), 3);
```
```done
6.9 became 2.1. Over two thirds of the claim was the tuning, and any method given six tries would have had it. When you read a gap, look for how the baseline was run: with the same care, on the same data.
```
```js answer
const SETTINGS = [1, 2, 3, 4, 5, 6];
const PLAIN = [71.2, 73.9, 76.0, 75.1, 72.4, 70.3];
const LANTERN = [74.0, 76.2, 78.1, 77.0, 75.5, 73.1];

function paper(ours, theirs) {
  return Math.max(...ours) - theirs[0];
}

function fair(ours, theirs) {
  return Math.max(...ours) - Math.max(...theirs);
}

for (let at = 0; at < SETTINGS.length; at += 1) {
  console.log('@line score-at-each-setting/Plain', SETTINGS[at], PLAIN[at]);
  console.log('@line score-at-each-setting/Lantern', SETTINGS[at], LANTERN[at]);
}
console.log('The gap in the paper:   ', paper(LANTERN, PLAIN).toFixed(1), 'points.');
console.log('The gap with both tuned:', fair(LANTERN, PLAIN).toFixed(1), 'points.');
```

# One number from many runs
A method that learns begins from numbers drawn by chance. The **seed** is a number that says which draw it gets. Give the same method another seed, and its score is a little different. Each time is one **run**.

So a score in a table is one of many it could have been. A careful paper runs each method several times and gives the **mean**: the sum of the scores, divided by how many there are.

The made-up paper has an **appendix**: pages at the end for what did not fit. It lists five runs of Lantern and five of Kite on the task Leaves. The table gave the best run of Lantern, 70.2, and the first run of Kite, 69.9.

Run it. Each dot is a run.

> **Try it.** Write `mean`, and see which of the two methods is ahead.

```js start runs.js
// Five runs of two methods on the task Leaves, each with another seed.
// The numbers of a made-up paper.
const RUNS = {
  Kite: [69.9, 69.5, 70.3, 69.2, 69.6],
  Lantern: [68.9, 70.2, 69.4, 68.1, 69.9],
};

// The mean of a list of scores: their sum, divided by how many there are.
function mean(scores) {
  return 0;
}

for (const method of Object.keys(RUNS)) {
  const runs = RUNS[method];
  for (let run = 0; run < runs.length; run += 1) {
    console.log('@dot score-of-each-run/' + method, run + 1, runs[run]);
  }
  const low = Math.min(...runs);
  const high = Math.max(...runs);
  console.log(method.padEnd(8), 'mean', mean(runs).toFixed(1), ' runs from', low, 'to', high);
}
const gap = mean(RUNS.Lantern) - mean(RUNS.Kite);
console.log('The mean of Lantern less the mean of Kite:', gap.toFixed(1), 'points.');
```
```js tests
check('the mean of 1, 2 and 6', () => mean([1, 2, 6]), 3);
check('the mean of one score', () => mean([5]), 5);
check('the mean of the runs of Lantern', () => mean(RUNS.Lantern), 69.3);
check('the mean of the runs of Kite', () => mean(RUNS.Kite), 69.7);
```
```done
By the means Kite is ahead, by 0.4. And two runs of Lantern alone are as much as 2.1 apart, so a gap of 0.3 between one run and another says nothing. Look for how many runs a number is from, and whether it is their mean or their best.
```
```js answer
const RUNS = {
  Kite: [69.9, 69.5, 70.3, 69.2, 69.6],
  Lantern: [68.9, 70.2, 69.4, 68.1, 69.9],
};

function mean(scores) {
  let sum = 0;
  for (const score of scores) sum += score;
  return sum / scores.length;
}

for (const method of Object.keys(RUNS)) {
  const runs = RUNS[method];
  for (let run = 0; run < runs.length; run += 1) {
    console.log('@dot score-of-each-run/' + method, run + 1, runs[run]);
  }
  const low = Math.min(...runs);
  const high = Math.max(...runs);
  console.log(method.padEnd(8), 'mean', mean(runs).toFixed(1), ' runs from', low, 'to', high);
}
const gap = mean(RUNS.Lantern) - mean(RUNS.Kite);
console.log('The mean of Lantern less the mean of Kite:', gap.toFixed(1), 'points.');
```

# What is not shown
A paper shows what its writers chose to show. What they tried and left out is as much a part of the result. Look for it in the **appendix**, the pages at the end, in the notes under a table, and behind words such as *selected*.

The made-up paper's table has three tasks. One line of its appendix says that Lantern was tried on eight, with the **gap** on each: the score of Lantern less the best score of the other methods.

Trying eight tasks and showing the best three is **picking**. Any method looks good on the tasks where it did best.

Run it. The bars are the eight gaps, and the three in the paper's table are marked.

> **Try it.** Write `top`: the `k` largest numbers of a list, the largest first. Are the three in the paper the top three?

```js start shown.js
// The gap on each task that Lantern was tried on: its score less the best of the others.
// The numbers of a made-up paper, in the order of its appendix.
const TASKS = ['Bells', 'Birds', 'Coins', 'Keys', 'Leaves', 'Maps', 'Shells', 'Stamps'];
const GAPS = [-1.1, 1.6, -0.7, -1.5, 0.3, -2.0, -1.2, -0.9];
const SHOWN = [1, 2, 4]; // where the three tasks of the paper's table stand in the list

// The k largest numbers of a list, the largest first. The list itself stays as it was.
// list.slice() is a copy of a list, and copy.sort((a, b) => b - a) puts its largest first.
function top(list, k) {
  return list.slice(0, k);
}

function mean(list) {
  let sum = 0;
  for (const one of list) sum += one;
  return sum / list.length;
}

for (let at = 0; at < TASKS.length; at += 1) {
  const gap = GAPS[at].toFixed(1).padStart(5);
  console.log(TASKS[at].padEnd(7) + gap + (SHOWN.includes(at) ? '  in the table' : ''));
}
const shown = SHOWN.map((at) => GAPS[at]);
const won = GAPS.filter((gap) => gap > 0).length;
console.log('@bars gap-on-each-task', JSON.stringify(GAPS), SHOWN.join(' '));
console.log('In the paper: ', shown.join(', '), ' with a mean of', mean(shown).toFixed(1));
console.log('The top three:', top(GAPS, 3).join(', '));
console.log('All eight: won', won, 'of', GAPS.length, 'with a mean of', mean(GAPS).toFixed(1));
```
```js tests
check('the two largest of 3, 1 and 2', () => top([3, 1, 2], 2), [3, 2]);
check('numbers below 0 are put in order as numbers', () => top([-1, -10, -2, 5], 3), [5, -1, -2]);
check('the top three of the eight gaps', () => top(GAPS, 3), [1.6, 0.3, -0.7]);
check('all of a list, the largest first', () => top([2, 9, 4], 3), [9, 4, 2]);
check(
  'the list it was given stays as it was',
  () => top(GAPS, 3) && GAPS,
  [-1.1, 1.6, -0.7, -1.5, 0.3, -2.0, -1.2, -0.9],
);
```
```done
The three in the paper are the top three of eight. Over all eight, Lantern wins two and is 0.7 behind on the mean. Nothing that was printed is false. When a paper says "on three tasks", ask how many there were.
```
```js answer
const TASKS = ['Bells', 'Birds', 'Coins', 'Keys', 'Leaves', 'Maps', 'Shells', 'Stamps'];
const GAPS = [-1.1, 1.6, -0.7, -1.5, 0.3, -2.0, -1.2, -0.9];
const SHOWN = [1, 2, 4];

function top(list, k) {
  const copy = list.slice();
  copy.sort((a, b) => b - a);
  return copy.slice(0, k);
}

function mean(list) {
  let sum = 0;
  for (const one of list) sum += one;
  return sum / list.length;
}

for (let at = 0; at < TASKS.length; at += 1) {
  const gap = GAPS[at].toFixed(1).padStart(5);
  console.log(TASKS[at].padEnd(7) + gap + (SHOWN.includes(at) ? '  in the table' : ''));
}
const shown = SHOWN.map((at) => GAPS[at]);
const won = GAPS.filter((gap) => gap > 0).length;
console.log('@bars gap-on-each-task', JSON.stringify(GAPS), SHOWN.join(' '));
console.log('In the paper: ', shown.join(', '), ' with a mean of', mean(shown).toFixed(1));
console.log('The top three:', top(GAPS, 3).join(', '));
console.log('All eight: won', won, 'of', GAPS.length, 'with a mean of', mean(GAPS).toFixed(1));
```
