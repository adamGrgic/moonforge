workspace: reading | Reading an ML paper
project: reading1 | 1 · Twenty minutes

# The abstract in one sentence
**Machine learning**, ML for short, is making programs that learn a job from examples. A **paper** is how the people who study it tell what they found. Nobody can read them all. Twenty minutes are enough for a paper's point, if you read three things first.

The first is the **abstract**: the short paragraph at the top. Most of its sentences set the scene. One is the **claim**: what is better, by how much, and than what. So it has a number in it, and the word *than*.

The paper in this course is made up, and every number in it. It is about Lantern, a **method**: a way of doing a job, here sorting pictures into kinds.

Run it. Two sentences are marked, and one is the claim.

> **Try it.** Change `isClaim` so that a sentence must also have the word `than`.

```js start abstract.js
// The abstract of a made-up paper, a sentence on each line.
// A point is one picture in a hundred sorted right.
const ABSTRACT = [
  'Sorting pictures into kinds is an old problem.',
  'Earlier methods need more pictures than most people have.',
  'We present Lantern, which looks at each picture twice and clips what it sees.',
  'It was tried on 3 sets of pictures, of 5000 pictures each.',
  'Lantern is up to 6.9 points better than Plain.',
  'We believe that this opens a new way to build such systems.',
];

// Whether a sentence has a digit in it.
function hasNumber(sentence) {
  return /[0-9]/.test(sentence);
}

// Whether a sentence is the claim: what is better, by how much, and better than what.
// sentence.includes(' than ') says whether the word is in it.
function isClaim(sentence) {
  return hasNumber(sentence);
}

const words = [];
const found = [];
for (let at = 0; at < ABSTRACT.length; at += 1) {
  const sentence = ABSTRACT[at];
  words.push(sentence.split(' ').length);
  if (isClaim(sentence)) found.push(at);
  console.log(isClaim(sentence) ? 'claim >' : '       ', sentence);
}
// A bar for each sentence, as tall as it has words. The marked ones look like the claim.
console.log('@bars words-in-each-sentence', JSON.stringify(words), found.join(' '));
console.log('Sentences that look like the claim:', found.length, 'of', ABSTRACT.length);
```
```js tests
check('a number and than: a claim', () => isClaim('It is 3 times faster than the old one.'), true);
check('a number alone is no claim', () => isClaim('We tried it on 3 tasks.'), false);
check('than alone is no claim', () => isClaim('It is better than before.'), false);
check('neither is no claim', () => isClaim('This is an old problem.'), false);
check('one sentence of the abstract is the claim', () => ABSTRACT.filter(isClaim), [ABSTRACT[4]]);
```
```done
That sentence is the paper: Lantern, 6.9 points, than Plain. Keep two of its words in mind. "Up to" is the best case, and Plain is what the paper chose to stand beside. You did not need to know what "clips" means to find it.
```
```js answer
const ABSTRACT = [
  'Sorting pictures into kinds is an old problem.',
  'Earlier methods need more pictures than most people have.',
  'We present Lantern, which looks at each picture twice and clips what it sees.',
  'It was tried on 3 sets of pictures, of 5000 pictures each.',
  'Lantern is up to 6.9 points better than Plain.',
  'We believe that this opens a new way to build such systems.',
];

function hasNumber(sentence) {
  return /[0-9]/.test(sentence);
}

function isClaim(sentence) {
  return hasNumber(sentence) && sentence.includes(' than ');
}

const words = [];
const found = [];
for (let at = 0; at < ABSTRACT.length; at += 1) {
  const sentence = ABSTRACT[at];
  words.push(sentence.split(' ').length);
  if (isClaim(sentence)) found.push(at);
  console.log(isClaim(sentence) ? 'claim >' : '       ', sentence);
}
console.log('@bars words-in-each-sentence', JSON.stringify(words), found.join(' '));
console.log('Sentences that look like the claim:', found.length, 'of', ABSTRACT.length);
```

# The figure that carries it
Second, the **figure**: a picture of the results. Most papers have one that carries the claim. Before you look at its bars, read its **axis**: the line at the side with the numbers on it. What is counted there, and where does it begin?

A **task** is a set of pictures to sort. This one is called Birds. A method's **score** is how many pictures of a hundred it sorts right. One of a hundred is a **point**.

The made-up paper's figure has a bar for each of four methods on Birds. Its axis begins at 70, not at 0. So a bar is only as tall as its score is above 70.

Run it. Both pictures are drawn from 0.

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
const tall = (drawn[last] / drawn[0]).toFixed(1);
const real = (BIRDS[last] / BIRDS[0]).toFixed(1);
console.log('In the figure, the bar of Lantern is', tall, 'times as tall as that of Plain.');
console.log('The score of Lantern is', real, 'times that of Plain.');
```
```js tests
check('from 70', () => heights([71.2, 78.1], 70), [1.2, 8.1]);
check('from 0 nothing changes', () => heights([5, 10], 0), [5, 10]);
check('from 4', () => heights([5, 10, 4], 4), [1, 6, 0]);
check('the scores stay as they were', () => heights(BIRDS, 70) && BIRDS, [71.2, 74.8, 76.5, 78.1]);
```
```done
Nothing in the figure is false, and the eye still sees a method nearly seven times as good. Its score is 1.1 times that of Plain. The axis is read first, and the bars after.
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
const tall = (drawn[last] / drawn[0]).toFixed(1);
const real = (BIRDS[last] / BIRDS[0]).toFixed(1);
console.log('In the figure, the bar of Lantern is', tall, 'times as tall as that of Plain.');
console.log('The score of Lantern is', real, 'times that of Plain.');
```

# The table: what beats what
Third, the **table** of results. It has a row for each method and a column for each task. Each number is a score: the pictures of a hundred sorted right. The paper's own method is the last row, and its best numbers are often in heavy type. The eye goes there.

Do not let it. Go down each column and ask two things. Does the new method have the highest score? And by how much, beside the best of the **other** methods, not the worst?

That difference is the **gap**. Above 0, the new method wins the task. Below 0, it loses.

Run it. The made-up paper's table is printed, with nothing worked out yet.

> **Try it.** Write the lines of `compare`: for each task, the method's score less the best score of the others goes into `gaps`, and `wins` counts the gaps above 0.

```js start table.js
// The table of results of a made-up paper: of a hundred pictures, how many each method sorts right.
const TASKS = ['Birds', 'Coins', 'Leaves'];
const TABLE = {
  Plain: [71.2, 80.5, 64.0],
  Reed: [74.8, 83.1, 66.3],
  Kite: [76.5, 82.0, 69.9],
  Lantern: [78.1, 82.4, 70.2],
};

// How the method called `name` does beside the others, task by task.
function compare(table, name) {
  const gaps = []; // for each task: its score less the best score of the other methods
  let wins = 0; // how many tasks it wins: those with a gap above 0
  // Your lines go here. Object.keys(table) is the list of the names of the methods,
  // table[name] the scores of one of them, and gaps.push(gap) puts a gap at the end of the list.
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
const bars = gaps.map((gap) => Number(gap.toFixed(1)));
if (bars.length === TASKS.length) console.log('@bars gap-on-each-task', JSON.stringify(bars));
console.log('Lantern wins on', wins, 'of', TASKS.length, 'tasks.');
```
```js tests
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

function compare(table, name) {
  const gaps = [];
  let wins = 0;
  for (let t = 0; t < table[name].length; t += 1) {
    let best = -Infinity;
    for (const other of Object.keys(table)) {
      if (other !== name && table[other][t] > best) best = table[other][t];
    }
    const gap = table[name][t] - best;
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
const bars = gaps.map((gap) => Number(gap.toFixed(1)));
if (bars.length === TASKS.length) console.log('@bars gap-on-each-task', JSON.stringify(bars));
console.log('Lantern wins on', wins, 'of', TASKS.length, 'tasks.');
```
