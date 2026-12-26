workspace: reading | Reading an ML paper
project: reading2 | 2 · Is it true?

# Beside what was it measured?
A new method is measured beside an older one, its baseline. The gap between the two is the paper's result, so how the baseline was treated matters.

Every method has **settings**: numbers that somebody chooses before it is run, such as how long it learns. A good one can be worth several points. Looking for it is called **tuning**.

A note under the made-up paper's table says that Lantern was tried with six settings, and the best was kept. Plain was run once, at the setting it came with.

Run it. The lines are the scores of the two methods at the six settings, on Birds. The paper's gap is from the top of one to the left end of the other.

**In practice.** Papers call settings **hyperparameters**. A careful paper chooses them on **validation** examples: some kept apart, never those its final scores come from. Here both lists are final scores, so even a fair best of six is chosen on the pictures it is judged on.

> **Try it.** Decide first how much of the 6.9 is left once both are tuned. Then write `fair`: our best score less their best.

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
6.9 became 2.1: over two thirds of the claim was the tuning. And Kite and Reed were run once too, so the 1.6 of part 1 is owed the same question: tuned Plain, at 76.0, is already within 0.5 of Kite. When you read a gap, ask whether the baseline was run with the same care, on the same data.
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

Run it. Each dot is a run: say which method looks ahead.

> **Try it.** Write `mean`, and see whether the means agree with you.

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
  console.log(method.padEnd(8), 'mean', mean(runs).toFixed(1));
}
const gap = mean(RUNS.Lantern) - mean(RUNS.Kite);
console.log('The mean of Lantern less the mean of Kite:', gap.toFixed(1), 'points.');
```
```js tests
check('the mean of 1, 2 and 6', () => mean([1, 2, 6]), 3);
check('the mean of one score', () => mean([5]), 5);
check('a mean that is no round number', () => mean([1, 2, 2]), 5 / 3);
check('the mean of the runs of Lantern', () => mean(RUNS.Lantern), 69.3);
check('the mean of the runs of Kite', () => mean(RUNS.Kite), 69.7);
```
```done
By the means Kite is 0.4 ahead, the other way round from the table. A paper writes the mean as x̄ = (1/n) Σ xᵢ. Read it so: x̄, said "x bar", is the mean. xᵢ is the i-th score, from x₁ to xₙ. Σ adds them all up, as your loop does. Multiplying by 1/n divides by n, how many there are. Whether 0.4 settles it is the next step.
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
  console.log(method.padEnd(8), 'mean', mean(runs).toFixed(1));
}
const gap = mean(RUNS.Lantern) - mean(RUNS.Kite);
console.log('The mean of Lantern less the mean of Kite:', gap.toFixed(1), 'points.');
```

## How far apart the runs are
Lantern's runs alone go from 68.1 to 70.2, 2.1 apart. So a gap between one run and another smaller than that says nothing: another seed could turn it round. That is a strict rule of thumb.

A mean moves less than one run does, so for means the rule is too strict. Count instead. Take one run of Lantern and one of Kite, every way there is: 5 times 5 is 25 pairs. Count who is ahead in each. The 25 reuse the same ten runs, so they are not 25 new tries.

The program also deals the ten scores into two fives, every way there is, as if the method made no difference.

**In practice.** A ± beside a score, or error bars on a figure, can show how much the runs differ or how uncertain their mean is. Look for which one the paper gives before comparing two methods.

> **Then.** Write `ahead(ours, theirs)`: of every pair of one run of ours and one of theirs, how many have ours higher.

```js start pairs.js on
// Of every pair of one run of ours and one run of theirs, how many have ours higher.
function ahead(ours, theirs) {
  return 0;
}

const spread = (runs) => Math.max(...runs) - Math.min(...runs);
for (const method of Object.keys(RUNS)) {
  console.log(method, 'runs are', spread(RUNS[method]).toFixed(1), 'apart.');
}
console.log('Pairs with Lantern ahead:', ahead(RUNS.Lantern, RUNS.Kite), 'of 25');
console.log('Pairs with Kite ahead:   ', ahead(RUNS.Kite, RUNS.Lantern), 'of 25');

// Deal the ten scores into two fives, every way there is. Each of the ten bits of `deal`
// says whether one score goes to the first five. Count how often the two means lie as far
// apart as the methods' means do.
const ten = [...RUNS.Lantern, ...RUNS.Kite];
const apart = Math.abs(mean(RUNS.Lantern) - mean(RUNS.Kite));
let deals = 0;
let far = 0;
for (let deal = 0; deal < 1024; deal += 1) {
  const one = ten.filter((_, at) => deal & (1 << at));
  if (one.length !== 5) continue;
  const other = ten.filter((_, at) => !(deal & (1 << at)));
  deals += 1;
  if (Math.abs(mean(one) - mean(other)) >= apart - 1e-9) far += 1;
}
console.log('Of the', deals, 'ways to deal these ten scores into two fives,', far);
console.log('put the means', apart.toFixed(1), 'or more apart.');
```
```js tests
check('Lantern is ahead in 8 pairs', () => ahead(RUNS.Lantern, RUNS.Kite), 8);
check('Kite is ahead in 16 pairs', () => ahead(RUNS.Kite, RUNS.Lantern), 16);
check('a level pair counts for neither', () => ahead([1], [1]), 0);
check('every run of ours beside every run of theirs', () => ahead([5, 6], [1, 2]), 4);
check('one of two', () => ahead([3, 1], [2]), 1);
```
```done
Kite is ahead in 16 pairs of 25, Lantern in 8, and one is level: the paper's table showed one of the 8. And 102 deals of 252 put the means 0.4 apart or more, with no method behind them at all. Five runs cannot say which is ahead. Look for how many runs a number is from, and whether it is their mean or their best.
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
  console.log(method.padEnd(8), 'mean', mean(runs).toFixed(1));
}
const gap = mean(RUNS.Lantern) - mean(RUNS.Kite);
console.log('The mean of Lantern less the mean of Kite:', gap.toFixed(1), 'points.');

function ahead(ours, theirs) {
  let count = 0;
  for (const one of ours) {
    for (const other of theirs) {
      if (one > other) count += 1;
    }
  }
  return count;
}

const spread = (runs) => Math.max(...runs) - Math.min(...runs);
for (const method of Object.keys(RUNS)) {
  console.log(method, 'runs are', spread(RUNS[method]).toFixed(1), 'apart.');
}
console.log('Pairs with Lantern ahead:', ahead(RUNS.Lantern, RUNS.Kite), 'of 25');
console.log('Pairs with Kite ahead:   ', ahead(RUNS.Kite, RUNS.Lantern), 'of 25');

const ten = [...RUNS.Lantern, ...RUNS.Kite];
const apart = Math.abs(mean(RUNS.Lantern) - mean(RUNS.Kite));
let deals = 0;
let far = 0;
for (let deal = 0; deal < 1024; deal += 1) {
  const one = ten.filter((_, at) => deal & (1 << at));
  if (one.length !== 5) continue;
  const other = ten.filter((_, at) => !(deal & (1 << at)));
  deals += 1;
  if (Math.abs(mean(one) - mean(other)) >= apart - 1e-9) far += 1;
}
console.log('Of the', deals, 'ways to deal these ten scores into two fives,', far);
console.log('put the means', apart.toFixed(1), 'or more apart.');
```

# Reading a formula
A formula is a loop written short. The mean you wrote is x̄ = (1/n) Σ xᵢ.

**Σ**, sigma, says: add up what follows, once for each i. Below it stands where i begins, above it where i ends, or to its right: Σᵢ₌₁ⁿ, said "the sum for i from 1 to n". With none, i goes over the whole list.

**xᵢ**, said "x i", is the i-th number of x. Most papers count from 1 and programs from 0: x₁ is `x[0]`, xₙ is `x[n - 1]`.

A mark above names something new: x̄, "x bar", is the mean, and ŷ, "y hat", a guess at y. ² squares: multiplies by itself.

The **mean squared error** scores guesses of numbers: MSE = (1/n) Σᵢ₌₁ⁿ (yᵢ − ŷᵢ)².

**In practice.** It is the usual score of a method that guesses numbers, such as a price. Lower is better. Squaring makes a miss of 2 count four times one of 1, and a miss below as much as one above.

> **Try it.** Say it aloud, then write `mse(y, yHat)`: yᵢ the true numbers, ŷᵢ the guesses.

```js start formula.js
// A made-up method guesses the weight of six parcels, in kilograms.
// y holds the true weights and yHat the guesses: y[0] and yHat[0] are y₁ and ŷ₁.
const y = [2.0, 3.5, 1.2, 4.0, 2.8, 5.1];
const yHat = [2.4, 3.1, 1.2, 4.9, 2.5, 4.6];

// MSE = (1/n) Σᵢ₌₁ⁿ (yᵢ − ŷᵢ)²
// a ** 2 is a squared.
function mse(y, yHat) {
  return 0;
}

const n = y.length;
for (let i = 1; i <= n; i += 1) {
  console.log('i =', i, '  y' + i, '=', y[i - 1], '  ŷ' + i, '=', yHat[i - 1]);
}
console.log('MSE =', mse(y, yHat).toFixed(3));
```
```js tests
check('it reads no number past the last: yₙ is y[n - 1]', () => !Number.isNaN(mse([1, 2], [1, 3])));
check('the six parcels', () => mse(y, yHat), 0.245);
check('one parcel 3 off counts 9', () => mse([5], [2]), 9);
check('a miss below counts as much as one above', () => mse([3, 5], [1, 7]), 4);
check('the sum is divided by n, how many there are', () => mse([2, 2, 2, 2], [0, 0, 0, 0]), 4);
check('the first pair, y₁ and ŷ₁, is counted', () => mse([9, 1, 1], [6, 1, 1]), 3);
check('the last pair, yₙ and ŷₙ, is counted', () => mse([1, 1, 9], [1, 1, 6]), 3);
```
```done
The guesses' MSE is 0.245. Aloud, the formula is: one over n, times the sum for i from 1 to n of y i less y hat i, squared. Each piece was a line of your function: the loop is Σ, its first and last turns are the marks around it, and the division is the 1/n.
```
```js answer
const y = [2.0, 3.5, 1.2, 4.0, 2.8, 5.1];
const yHat = [2.4, 3.1, 1.2, 4.9, 2.5, 4.6];

function mse(y, yHat) {
  const n = y.length;
  let sum = 0;
  for (let i = 0; i < n; i += 1) sum += (y[i] - yHat[i]) ** 2;
  return sum / n;
}

const n = y.length;
for (let i = 1; i <= n; i += 1) {
  console.log('i =', i, '  y' + i, '=', y[i - 1], '  ŷ' + i, '=', yHat[i - 1]);
}
console.log('MSE =', mse(y, yHat).toFixed(3));
```

## The other way round
Going back is the same reading. Some papers leave out a method's first timing, which is slow while it starts. The program holds such a loop, over a list x of n timings. Which of these does it stand for? They count from 1, as most papers do.

1. (1/n) Σᵢ₌₁ⁿ xᵢ
2. (1/(n − 1)) Σᵢ₌₁ⁿ⁻¹ xᵢ
3. (1/(n − 1)) Σᵢ₌₂ⁿ xᵢ
4. (1/n) Σᵢ₌₂ⁿ xᵢ

> **Then.** Read the loop, and set `stands` to the number of its formula.

```js start back.js
// Five times to sort one picture, in thousandths of a second. The numbers are made up.
const x = [9.0, 3.6, 3.5, 3.8, 3.7];

// The loop of a made-up paper.
function timing(x) {
  const n = x.length;
  let sum = 0;
  for (let i = 1; i < n; i += 1) sum += x[i];
  return sum / (n - 1);
}

console.log('Of', x.join(', '), 'the loop gives', timing(x).toFixed(2));

// The number, 1 to 4, of the formula the loop stands for.
const stands = 0;
console.log('The loop stands for formula', stands);
```
```js tests
check('one of the four, by its number', () => [1, 2, 3, 4].includes(stands));
check('it divides as the loop does', () => [2, 3].includes(stands));
check('its sum begins and ends where the loop does, counted from 1', () => [3, 4].includes(stands));
```
```done
Formula 3. The loop's i = 1 is x[1], the second timing, which a paper calls x₂; its last, i = n − 1, is xₙ. Formula 2 copies the program's numbers, and leaves out the last timing in place of the first. Where a paper's marks and a program's differ by one, look first at where each counts from.
```
```js answer
const x = [9.0, 3.6, 3.5, 3.8, 3.7];

function timing(x) {
  const n = x.length;
  let sum = 0;
  for (let i = 1; i < n; i += 1) sum += x[i];
  return sum / (n - 1);
}

console.log('Of', x.join(', '), 'the loop gives', timing(x).toFixed(2));

const stands = 3;
console.log('The loop stands for formula', stands);
```

# What is not shown
A paper shows what its writers chose to show. What they left out is part of the result too. Look for it in the appendix, in the notes under a table, and behind words such as *selected*.

The made-up paper's table has three tasks. Its appendix says that Lantern was tried on eight, with the **gap** on each: the score of Lantern less the best score of the other methods.

Trying eight tasks and showing the best three is **picking**, in the papers' own word **cherry-picking**. Any method looks good on the tasks where it did best.

Run it. The bars are the eight gaps, and the three in the paper's table are marked. Guess first how many of the eight Lantern won.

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
const ahead = GAPS.filter((gap) => gap > 0).length;
console.log('@bars gap-on-each-task', JSON.stringify(GAPS), SHOWN.join(' '));
console.log('In the paper: ', shown.join(', '), ' with a mean of', mean(shown).toFixed(1));
console.log('The top three:', top(GAPS, 3).join(', '));
console.log('All eight: ahead on', ahead, 'of 8, with a mean of', mean(GAPS).toFixed(1));
```
```js tests
check('the two largest of 3, 1 and 2', () => top([3, 1, 2], 2), [3, 2]);
check('numbers below 0 are put in order as numbers', () => top([-1, -10, -2, 5], 3), [5, -1, -2]);
check('the top three of the eight gaps', () => top(GAPS, 3), [1.6, 0.3, -0.7]);
check('all of a list, the largest first', () => top([2, 9, 4], 3), [9, 4, 2]);
check('a number that comes twice counts twice', () => top([3, 3, 1], 2), [3, 3]);
check(
  'the list it was given stays as it was',
  () => top(GAPS, 3) && GAPS,
  [-1.1, 1.6, -0.7, -1.5, 0.3, -2.0, -1.2, -0.9],
);
```
```done
The three in the paper are the top three of eight. Over all eight, Lantern is ahead on two as printed, and one of them is Leaves, which the runs undid. On the mean it is 0.7 behind. The abstract said "on the 3 sets we show", and that is true. When a paper says "on three tasks", ask how many there were.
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
const ahead = GAPS.filter((gap) => gap > 0).length;
console.log('@bars gap-on-each-task', JSON.stringify(GAPS), SHOWN.join(' '));
console.log('In the paper: ', shown.join(', '), ' with a mean of', mean(shown).toFixed(1));
console.log('The top three:', top(GAPS, 3).join(', '));
console.log('All eight: ahead on', ahead, 'of 8, with a mean of', mean(GAPS).toFixed(1));
```

# What it costs
A table of scores has no column for what a method costs: the time it takes, and the memory it needs. Lantern looks at each picture twice, and Plain once.

The made-up paper's appendix gives each method's time to sort one picture, in thousandths of a second. All four were timed one picture at a time on the same machine, with Lantern's second look counted.

| Method | Score on Birds | Time for one picture | Memory, in millions of bytes |
|---|---:|---:|---:|
| Plain | 71.2 | 0.3 | 40 |
| Reed | 74.8 | 0.5 | 55 |
| Kite | 76.5 | 1.4 | 120 |
| Lantern | 78.1 | 3.6 | 130 |

Say a camera sends a picture every 2 thousandths of a second. A slower method falls behind. That limit is a **deadline**.

Decide first which method you would pick.

> **Try it.** Write `pick(methods, deadline)`: the name of the best scorer among those whose time is within the deadline, or `null` where none is.

```js start cost.js
// From the appendix of a made-up paper: each method's score on Birds, and the time it takes
// to sort one picture, in thousandths of a second, timed on the same machine.
const METHODS = [
  { name: 'Plain', score: 71.2, time: 0.3 },
  { name: 'Reed', score: 74.8, time: 0.5 },
  { name: 'Kite', score: 76.5, time: 1.4 },
  { name: 'Lantern', score: 78.1, time: 3.6 },
];

// The name of the best scorer whose time is no more than the deadline; null where none is.
function pick(methods, deadline) {
  return null;
}

console.log('@bars time-for-one-picture', JSON.stringify(METHODS.map((one) => one.time)));
console.log('One picture by Lantern takes as long as', Math.round(3.6 / 0.3), 'by Plain.');
for (const deadline of [5, 2, 1, 0.1]) {
  console.log('Within', deadline, 'thousandths of a second:', pick(METHODS, deadline));
}
```
```js tests
check('within 2, Kite', () => pick(METHODS, 2), 'Kite');
check('within 5, Lantern', () => pick(METHODS, 5), 'Lantern');
check('a time equal to the deadline is within it', () => pick(METHODS, 1.4), 'Kite');
check('within 0.1, none', () => pick(METHODS, 0.1), null);
const _two = [
  { name: 'B', score: 9, time: 2 },
  { name: 'A', score: 5, time: 1 },
];
check('the best scorer, not the fastest', () => pick(_two, 3), 'B');
check('the best scorer, wherever it stands', () => pick(_two.slice().reverse(), 3), 'B');
check('the list it was given stays as it was', () => {
  pick(_two, 3);
  return _two.map((one) => one.name);
}, ['B', 'A']);
```
```done
Within 2 thousandths, Lantern is out, and Kite is the pick: 1.6 points behind and over twice as fast. One picture by Lantern takes as long as 12 by Plain. Whether 1.6 points is worth that depends on the job, and the paper cannot decide it for you. It can say what its method costs, and should.
```
```js answer
const METHODS = [
  { name: 'Plain', score: 71.2, time: 0.3 },
  { name: 'Reed', score: 74.8, time: 0.5 },
  { name: 'Kite', score: 76.5, time: 1.4 },
  { name: 'Lantern', score: 78.1, time: 3.6 },
];

function pick(methods, deadline) {
  let best = null;
  for (const one of methods) {
    if (one.time <= deadline && (best === null || one.score > best.score)) best = one;
  }
  return best === null ? null : best.name;
}

console.log('@bars time-for-one-picture', JSON.stringify(METHODS.map((one) => one.time)));
console.log('One picture by Lantern takes as long as', Math.round(3.6 / 0.3), 'by Plain.');
for (const deadline of [5, 2, 1, 0.1]) {
  console.log('Within', deadline, 'thousandths of a second:', pick(METHODS, deadline));
}
```
