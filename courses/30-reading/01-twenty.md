workspace: reading | Reading an ML paper
project: reading1 | 1 · Twenty minutes

# The abstract in one sentence
**Machine learning** (ML) is making programs that learn a job from examples. A **paper** is how the people who study it tell what they found. Twenty minutes and three things are enough for its point. Basic JavaScript is taken as known.

The first is the **abstract**: the paragraph at the top. One of its sentences is the **claim**. It says four things: the **method**, a way of doing a job; the **baseline**, the older method it is measured beside; by how much it is better; and on how many **tasks**, the sets of examples it was tried on.

This paper is made up, and every number in it. Its method, Lantern, sorts pictures into kinds.

Run it. Sentences with a number are marked: a clue, not proof.

**In practice.** Read the title, the abstract and the introduction, then the headings, then the conclusions at the end. That is enough to know what a paper says it found, and whether to read on.

> **Try it.** Fill the four blanks from the claim, so the last line says it in one sentence.

```js start abstract.js
// The abstract of a made-up paper, a sentence on each line.
// A point is one picture in a hundred sorted right.
const ABSTRACT = [
  'Sorting pictures into kinds is an old problem.',
  'Earlier methods need more pictures than most people have.',
  'We present Lantern, which looks at each picture twice and clips what it sees.',
  'Each set of pictures has 5000 in it.',
  'On the 3 sets we show, Lantern is up to 6.9 points better than Plain.',
  'We believe that this opens a new way to build such systems.',
];

// A sentence with a digit in it is marked.
// A number is a clue to the claim, not proof of it.
for (const sentence of ABSTRACT) {
  console.log(/[0-9]/.test(sentence) ? 'number >' : '        ', sentence);
}

// Fill these four from the claim, as the abstract writes them.
const method = '?'; // what is new: a name, in quotes
const baseline = '?'; // what it is measured beside: a name, in quotes
const points = 0; // by how much it is better: a number
const tasks = 0; // on how many tasks: a number

console.log('');
const said = `${method} beats ${baseline} by up to ${points} points on ${tasks} tasks.`;
console.log('In one sentence:', said);
```
```js tests
check('method: the name of what is new', () => method === 'Lantern');
check('baseline: the name of what it is measured beside', () => baseline === 'Plain');
check(typeof points === 'string' ? 'points: wanted as a number, so with no quotes round it' : 'points: by how much it is better', () => points === 6.9);
check(typeof tasks === 'string' ? 'tasks: wanted as a number, so with no quotes round it' : 'tasks: on how many tasks it was tried', () => tasks === 3);
```
```done
Lantern beats Plain by up to 6.9 points on 3 tasks: that is the paper. Keep two of its words in mind. "Up to" is the best case, and Plain is what the paper chose to stand beside. The 5000 was a number that led nowhere, and real claims also say "improving over" or "compared to".
```
```js answer
const ABSTRACT = [
  'Sorting pictures into kinds is an old problem.',
  'Earlier methods need more pictures than most people have.',
  'We present Lantern, which looks at each picture twice and clips what it sees.',
  'Each set of pictures has 5000 in it.',
  'On the 3 sets we show, Lantern is up to 6.9 points better than Plain.',
  'We believe that this opens a new way to build such systems.',
];

for (const sentence of ABSTRACT) {
  console.log(/[0-9]/.test(sentence) ? 'number >' : '        ', sentence);
}

const method = 'Lantern';
const baseline = 'Plain';
const points = 6.9;
const tasks = 3;

console.log('');
const said = `${method} beats ${baseline} by up to ${points} points on ${tasks} tasks.`;
console.log('In one sentence:', said);
```

# The figure that carries it
Second, the **figure**: the picture of the results that carries the claim. Before its bars, read its **axis**: the line at the side with the numbers on it. What is counted there, and where does it begin?

A method's **score** is how many pictures of a hundred it sorts right. One of a hundred is a **point**.

The made-up paper's figure has a bar for each of four methods on the task Birds. Its axis begins at 70, not at 0. So a bar is only as tall as its score is above 70.

Run it. Both pictures are drawn from 0. Decide first how many times as tall Lantern's bar will look.

> **Try it.** Write `heights` so that each bar is as tall as its score is above `floor`, and look at both pictures again.

```js start figure.js
// The four methods of a made-up paper, and the score of each on the task Birds.
const METHODS = ['Plain', 'Reed', 'Kite', 'Lantern'];
const BIRDS = [71.2, 74.8, 76.5, 78.1];
const FLOOR = 70; // where the axis of the paper's figure begins

// How tall each bar is drawn in a figure whose axis begins at `floor`.
function heights(scores, floor) {
  return scores;
}

const drawn = heights(BIRDS, FLOOR);
const bars = drawn.map((one) => Number(one.toFixed(1)));
console.log('@bars as-the-paper-draws-it', JSON.stringify(bars));
console.log('@bars from-zero', JSON.stringify(BIRDS));
const last = METHODS.length - 1;
const tall = (drawn[last] / drawn[0]).toFixed(2);
const ahead = (BIRDS[last] - BIRDS[0]).toFixed(1);
console.log('In the figure, the bar of Lantern is', tall, 'times as tall as that of Plain.');
console.log('Read off the axis, Lantern is', ahead, 'points above Plain.');
```
```js tests
check('from 70', () => heights([71.2, 78.1], 70), [1.2, 8.1]);
check('from 0 nothing changes', () => heights([5, 10], 0), [5, 10]);
check('from 4', () => heights([5, 10, 4], 4), [1, 6, 0]);
check('the scores stay as they were', () => heights(BIRDS, 70) && BIRDS, [71.2, 74.8, 76.5, 78.1]);
```
```done
Nothing in the figure is false, and the eye still sees a method nearly seven times as good. Read off the axis, Lantern is 6.9 points above Plain: of a hundred pictures, it sorts 78.1 right where Plain sorts 71.2. Read the axis first, and the bars after.
```
```js answer
const METHODS = ['Plain', 'Reed', 'Kite', 'Lantern'];
const BIRDS = [71.2, 74.8, 76.5, 78.1];
const FLOOR = 70;

function heights(scores, floor) {
  const all = [];
  for (const score of scores) all.push(score - floor);
  return all;
}

const drawn = heights(BIRDS, FLOOR);
const bars = drawn.map((one) => Number(one.toFixed(1)));
console.log('@bars as-the-paper-draws-it', JSON.stringify(bars));
console.log('@bars from-zero', JSON.stringify(BIRDS));
const last = METHODS.length - 1;
const tall = (drawn[last] / drawn[0]).toFixed(2);
const ahead = (BIRDS[last] - BIRDS[0]).toFixed(1);
console.log('In the figure, the bar of Lantern is', tall, 'times as tall as that of Plain.');
console.log('Read off the axis, Lantern is', ahead, 'points above Plain.');
```

# Where the lines cross
Many figures are lines, not bars. Read them in this order. First the axes: what runs along the bottom, what runs up the side, and **which way is better**. Here the side is the score, and higher is better. Many papers give an **error** or a **loss** instead, and there lower is better.

Then the lines: which is the new method, and which the others. Then where they **cross**. That is the news.

In this made-up figure, the bottom is how many pictures each method was given to learn from, from 100 to 5000. A figure often shows what an abstract leaves out: where the new method is behind.

Run it. Each line is a method.

> **Try it.** Write `firstAhead`: the fewest pictures at which the scores `ours` are above the scores `theirs`, or `null` where they never are. Level is not above.

```js start cross.js
// The figure of a made-up paper: the score on Birds, by how many pictures a method learned from.
const SIZES = [100, 200, 500, 1000, 2000, 5000];
const LINES = {
  Plain: [52.0, 58.4, 63.9, 67.0, 69.5, 71.2],
  Kite: [48.1, 56.0, 64.2, 70.3, 74.0, 76.5],
  Lantern: [44.5, 53.2, 63.0, 70.3, 75.2, 78.1],
};

for (const name of Object.keys(LINES)) {
  for (let at = 0; at < SIZES.length; at += 1) {
    console.log('@line score-by-pictures-learned-from/' + name, SIZES[at], LINES[name][at]);
  }
}

// The fewest pictures, of `sizes`, at which `ours` is above `theirs`; null where it never is.
// At sizes[at], ours has the score ours[at] and theirs has theirs[at].
function firstAhead(sizes, ours, theirs) {
  return 0;
}

for (const other of ['Plain', 'Kite']) {
  const from = firstAhead(SIZES, LINES.Lantern, LINES[other]);
  console.log('Lantern is above', other, 'from', from, 'pictures.');
}
```
```js tests
check('Lantern beside Plain', () => firstAhead(SIZES, LINES.Lantern, LINES.Plain), 1000);
check('level is not above', () => firstAhead(SIZES, LINES.Lantern, LINES.Kite), 2000);
check('above from the first', () => firstAhead([1, 2], [5, 5], [4, 6]), 1);
check('never above', () => firstAhead([1, 2], [1, 1], [2, 2]), null);
check('the first time counts, even where it falls behind again', () =>
  firstAhead([1, 2, 3], [0, 5, 0], [1, 1, 1]), 2);
check('above only at the last', () =>
  firstAhead([1, 2, 3, 4, 5], [0, 0, 0, 0, 9], [1, 1, 1, 1, 1]), 5);
```
```done
With 500 pictures or fewer, Plain does better than Lantern, and at 1000 Lantern and Kite are level. The abstract said that earlier methods need more pictures than most people have. Below 1000, Lantern is the one that loses. The figure says so, to whoever looks where the lines cross.
```
```js answer
const SIZES = [100, 200, 500, 1000, 2000, 5000];
const LINES = {
  Plain: [52.0, 58.4, 63.9, 67.0, 69.5, 71.2],
  Kite: [48.1, 56.0, 64.2, 70.3, 74.0, 76.5],
  Lantern: [44.5, 53.2, 63.0, 70.3, 75.2, 78.1],
};

for (const name of Object.keys(LINES)) {
  for (let at = 0; at < SIZES.length; at += 1) {
    console.log('@line score-by-pictures-learned-from/' + name, SIZES[at], LINES[name][at]);
  }
}

function firstAhead(sizes, ours, theirs) {
  for (let at = 0; at < sizes.length; at += 1) {
    if (ours[at] > theirs[at]) return sizes[at];
  }
  return null;
}

for (const other of ['Plain', 'Kite']) {
  const from = firstAhead(SIZES, LINES.Lantern, LINES[other]);
  console.log('Lantern is above', other, 'from', from, 'pictures.');
}
```

# The table: what beats what
Third, the **table** of results. It has a row for each method and a column for each task. Each number is a score. The paper's own method is the last row, and its best numbers are often in heavy type. The eye goes there.

Do not let it. Go down each column and ask two things. Does the new method have the highest score? And by how much, beside the best of the **other** methods, not the worst?

That difference is the **gap**. Above 0, the new method wins the task. Below 0, it loses.

Run it. The made-up paper's table is printed. `compare` is written: it works out each gap and counts the wins, once `bestOfOthers` is right. Decide first on how many tasks Lantern wins.

> **Try it.** Write `bestOfOthers`: on task `t`, the best score of every method but the one called `name`.

```js start table.js
// The table of results of a made-up paper: of a hundred pictures, how many each sorts right.
const TASKS = ['Birds', 'Coins', 'Leaves'];
const TABLE = {
  Plain: [71.2, 80.5, 64.0],
  Reed: [74.8, 83.1, 66.3],
  Kite: [76.5, 82.0, 69.9],
  Lantern: [78.1, 82.4, 70.2],
};

// On task number t, the best score of every method in the table but the one called `name`.
// Object.keys(table) is the list of the names of the methods, and table[other][t] is one score.
function bestOfOthers(table, name, t) {
  return 0;
}

// How the method called `name` does beside the others, task by task.
function compare(table, name) {
  const gaps = [];
  let wins = 0;
  for (let t = 0; t < table[name].length; t += 1) {
    const gap = table[name][t] - bestOfOthers(table, name, t);
    gaps.push(gap);
    if (gap > 0) wins += 1;
  }
  return { gaps, wins };
}

console.log('Method'.padEnd(9) + TASKS.map((task) => task.padStart(8)).join(''));
for (const method of Object.keys(TABLE)) {
  const scores = TABLE[method].map((score) => score.toFixed(1).padStart(8));
  console.log(method.padEnd(9) + scores.join(''));
}
console.log('');
const { gaps, wins } = compare(TABLE, 'Lantern');
for (let t = 0; t < gaps.length; t += 1) {
  const how = gaps[t] > 0 ? 'won by' : 'lost by';
  console.log(TASKS[t].padEnd(7), how.padEnd(7), Math.abs(gaps[t]).toFixed(1));
}
// A bar for each task: above the line where Lantern wins, below it where it loses.
console.log('@bars gap-on-each-task', JSON.stringify(gaps.map((gap) => Number(gap.toFixed(1)))));
console.log('Lantern wins on', wins, 'of', TASKS.length, 'tasks.');
```
```js tests
check('the best of the others on Birds', () => bestOfOthers(TABLE, 'Lantern', 0), 76.5);
check('the best of the others for Kite on Leaves', () => bestOfOthers(TABLE, 'Kite', 2), 70.2);
check('scores below 0', () => bestOfOthers({ A: [-5], B: [-3], C: [-4] }, 'B', 0), -4);
check('Lantern beside the best of the others', () => compare(TABLE, 'Lantern'), {
  gaps: [1.6, -0.7, 0.3],
  wins: 2,
});
check('Reed wins one task', () => compare(TABLE, 'Reed'), { gaps: [-3.3, 0.7, -3.9], wins: 1 });
check('Plain wins none', () => compare(TABLE, 'Plain'), { gaps: [-6.9, -2.6, -6.2], wins: 0 });
check('level with the best of the others is no win', () => compare({ A: [5, 9], B: [5, 7] }, 'A'), {
  gaps: [0, 2],
  wins: 1,
});
check('one task and three methods', () => compare({ A: [1], B: [4], C: [2] }, 'B'), {
  gaps: [2],
  wins: 1,
});
```
```done
Two of three, and not by 6.9: that was beside Plain, the weakest row. Beside the best of the others, Lantern is 1.6 ahead on Birds, 0.3 on Leaves, and behind on Coins. Whether 0.3 is anything at all is the next part.
```
```js answer
const TASKS = ['Birds', 'Coins', 'Leaves'];
const TABLE = {
  Plain: [71.2, 80.5, 64.0],
  Reed: [74.8, 83.1, 66.3],
  Kite: [76.5, 82.0, 69.9],
  Lantern: [78.1, 82.4, 70.2],
};

function bestOfOthers(table, name, t) {
  let best = -Infinity;
  for (const other of Object.keys(table)) {
    if (other !== name && table[other][t] > best) best = table[other][t];
  }
  return best;
}

function compare(table, name) {
  const gaps = [];
  let wins = 0;
  for (let t = 0; t < table[name].length; t += 1) {
    const gap = table[name][t] - bestOfOthers(table, name, t);
    gaps.push(gap);
    if (gap > 0) wins += 1;
  }
  return { gaps, wins };
}

console.log('Method'.padEnd(9) + TASKS.map((task) => task.padStart(8)).join(''));
for (const method of Object.keys(TABLE)) {
  const scores = TABLE[method].map((score) => score.toFixed(1).padStart(8));
  console.log(method.padEnd(9) + scores.join(''));
}
console.log('');
const { gaps, wins } = compare(TABLE, 'Lantern');
for (let t = 0; t < gaps.length; t += 1) {
  const how = gaps[t] > 0 ? 'won by' : 'lost by';
  console.log(TASKS[t].padEnd(7), how.padEnd(7), Math.abs(gaps[t]).toFixed(1));
}
console.log('@bars gap-on-each-task', JSON.stringify(gaps.map((gap) => Number(gap.toFixed(1)))));
console.log('Lantern wins on', wins, 'of', TASKS.length, 'tasks.');
```
