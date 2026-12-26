workspace: retrieval | Retrieval
project: ret2 | 2 · Finding it
joins: ai | Building with AI

# Cut into chunks
## Pieces of a few
A whole handbook has numbers too, and poor ones: the middle of everything it says. A question about the bus is not near it, though the answer is inside.

So a long text is cut into **chunks**, pieces of a few sentences, each with numbers of its own. A small chunk is sharp. Too small, and it says too little to answer with. Too large, and it is a blur again.

Here a chunk's numbers are the **mean** of its sentences' numbers: added place by place, and divided by how many sentences there are. A real model reads the chunk whole.

- The line: how near the nearest chunk is to the question, for chunks of 1 to 6 sentences.

**In practice.** Every retrieval system has to choose how to cut its documents. Many cut by paragraphs or headings, or by a number of tokens with a little overlap, and the best size is found by trying.

> **Try it.** Write `chunks(list, size)`: pieces of `size` in order, where `list.slice(at, at + size)` is the piece that begins at `at`.

```js start chunks.js
// A handbook, sentence by sentence, each with its three numbers: food, travel and money.
const handbook = [
  { says: 'The bakery opens at six.', at: [0.8, 0.1, 0.1] },
  { says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { says: 'A ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { says: 'The market sells fruit.', at: [0.7, 0.1, 0.4] },
];
const question = { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] };

// A list cut into pieces of `size`, which is 1 or more, in order. The last piece may be shorter.
function chunks(list, size) {
  const pieces = [];
  pieces.push(list); // The whole list as one piece. Push a piece for each `size` of it.
  return pieces;
}

function cosine(a, b) {
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

// What stands in for a model: a chunk's numbers are the mean of its sentences' numbers.
function placeOf(chunk) {
  const mean = [0, 0, 0];
  for (const one of chunk) {
    for (let i = 0; i < 3; i += 1) mean[i] += one.at[i] / chunk.length;
  }
  return mean;
}

// The chunk nearest to the question, where the handbook is cut into chunks of `size`.
function nearestChunk(size) {
  let best = { score: -1, says: '' };
  for (const chunk of chunks(handbook, size)) {
    const score = cosine(question.at, placeOf(chunk));
    if (score > best.score) best = { score, says: chunk.map((one) => one.says).join(' ') };
  }
  return best;
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

console.log(question.says);
for (let size = 1; size <= handbook.length; size += 1) {
  const best = nearestChunk(size);
  console.log(`@line nearest-chunk ${size} ${round(best.score)}`);
  console.log(`chunks of ${size}: ${round(best.score).toFixed(2)}  ${best.says}`);
}
```
```js tests
check('six in twos', () => chunks([1, 2, 3, 4, 5, 6], 2), [[1, 2], [3, 4], [5, 6]]);
check('five in twos, and the last is shorter', () => chunks([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
check('one at a time', () => chunks(['a', 'b', 'c'], 1), [['a'], ['b'], ['c']]);
check('a size larger than the list', () => chunks([1, 2, 3], 5), [[1, 2, 3]]);
check('the list itself is left as it was', () => {
  const list = [1, 2, 3];
  chunks(list, 2);
  return list;
}, [1, 2, 3]);
```
```done
One sentence alone is nearest, and "A ticket costs two coins." does not say which ticket. The chunk of two does. In threes the bus falls into another chunk, which is why real chunks often overlap.
```
```js answer
function chunks(list, size) {
  const pieces = [];
  for (let at = 0; at < list.length; at += size) {
    pieces.push(list.slice(at, at + size));
  }
  return pieces;
}
```

## Pieces that overlap
In threes, the bus and its ticket fell into two chunks, and neither held both. Chunks that **overlap** keep a sentence in two neighbouring pieces, so what is said across a cut still stands together in one of them.

> **Then.** Write `overlapping(list, size, step)`: a piece of `size` beginning every `step` sentences, as long as a piece still begins inside the list.

```js start overlap.js on
// Pieces of `size`, the first at 0, the next at `step`, and so on; the last may be shorter.
function overlapping(list, size, step) {
  return chunks(list, size);
}

for (const step of [3, 2, 1]) {
  let best = { score: -1, says: '' };
  for (const chunk of overlapping(handbook, 3, step)) {
    const score = cosine(question.at, placeOf(chunk));
    if (score > best.score) best = { score, says: chunk.map((one) => one.says).join(' ') };
  }
  console.log(`threes, a new one every ${step}: ${round(best.score).toFixed(2)}  ${best.says}`);
}
```
```js tests
check('threes every two', () => overlapping([1, 2, 3, 4, 5], 3, 2), [[1, 2, 3], [3, 4, 5], [5]]);
check('every one', () => overlapping([1, 2, 3], 2, 1), [[1, 2], [2, 3], [3]]);
check('a step as long as the piece is chunks again', () => overlapping([1, 2, 3, 4], 2, 2), [[1, 2], [3, 4]]);
check('nothing in, nothing out', () => overlapping([], 3, 1), []);
```
```done
Begun every two, one chunk of three holds the bus and its ticket together again. The price is more chunks to store and search, and the same sentence found twice.
```
```js answer
// A handbook, sentence by sentence, each with its three numbers: food, travel and money.
const handbook = [
  { says: 'The bakery opens at six.', at: [0.8, 0.1, 0.1] },
  { says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { says: 'A ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { says: 'The market sells fruit.', at: [0.7, 0.1, 0.4] },
];
const question = { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] };

// A list cut into pieces of `size`, which is 1 or more, in order. The last piece may be shorter.
function chunks(list, size) {
  const pieces = [];
  for (let at = 0; at < list.length; at += size) {
    pieces.push(list.slice(at, at + size));
  }
  return pieces;
}

function cosine(a, b) {
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

// What stands in for a model: a chunk's numbers are the mean of its sentences' numbers.
function placeOf(chunk) {
  const mean = [0, 0, 0];
  for (const one of chunk) {
    for (let i = 0; i < 3; i += 1) mean[i] += one.at[i] / chunk.length;
  }
  return mean;
}

// The chunk nearest to the question, where the handbook is cut into chunks of `size`.
function nearestChunk(size) {
  let best = { score: -1, says: '' };
  for (const chunk of chunks(handbook, size)) {
    const score = cosine(question.at, placeOf(chunk));
    if (score > best.score) best = { score, says: chunk.map((one) => one.says).join(' ') };
  }
  return best;
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

console.log(question.says);
for (let size = 1; size <= handbook.length; size += 1) {
  const best = nearestChunk(size);
  console.log(`@line nearest-chunk ${size} ${round(best.score)}`);
  console.log(`chunks of ${size}: ${round(best.score).toFixed(2)}  ${best.says}`);
}

function overlapping(list, size, step) {
  const pieces = [];
  for (let at = 0; at < list.length; at += step) pieces.push(list.slice(at, at + size));
  return pieces;
}

for (const step of [3, 2, 1]) {
  let best = { score: -1, says: '' };
  for (const chunk of overlapping(handbook, 3, step)) {
    const score = cosine(question.at, placeOf(chunk));
    if (score > best.score) best = { score, says: chunk.map((one) => one.says).join(' ') };
  }
  console.log(`threes, a new one every ${step}: ${round(best.score).toFixed(2)}  ${best.says}`);
}
```

# Rank what was found
## In order
The nearest passage is not always the one with the answer. The second or the third may be. So every passage gets its **score**, the cosine with the question, and they are put in order, the highest first. That order is a **ranking**.

JavaScript sorts by a rule for two things, `a` and `b`: where the rule gives a number below 0, `a` goes first. So `numbers.sort((a, b) => a - b)` puts the smallest number first. Here the things are passages, each with a `score`, and the highest goes first.

Look at the second place. The bus and the train are about travel, and their scores are close. A ranking shows how close a call was, which the nearest alone does not.

- The bars: the scores, in their order.

**In practice.** Search systems show results as a ranking, and many rank twice: a quick first pass finds many candidates, then a slower, finer scorer puts the best of them in order.

> **Try it.** Sort `scored` in `rank`, the highest score first.

```js start rank.js
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A bus ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
];
const question = { says: 'When does the bus go?', at: [0.1, 0.9, 0.3] };

function cosine(a, b) {
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

// Every passage of a list with its score, the highest first.
function rank(at, list) {
  const scored = [];
  for (const one of list) {
    scored.push({ name: one.name, says: one.says, score: cosine(at, one.at) });
  }
  // Sort `scored` here, the highest score first.
  return scored;
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

const ranked = rank(question.at, passages);
console.log(question.says);
ranked.forEach((one, i) => console.log(`${i + 1}. ${round(one.score).toFixed(2)}  ${one.says}`));
console.log(`@bars score ${JSON.stringify(ranked.map((one) => round(one.score)))}`);
```
```js tests
{
  const list = [
    { name: 'a', says: '', at: [1, 0, 0] },
    { name: 'b', says: '', at: [0, 1, 0] },
    { name: 'c', says: '', at: [0, 0, 1] },
  ];
  const names = (at, from) => rank(at, from).map((one) => one.name);
  check('the highest score first', () => names([0.2, 0.9, 0.5], list), ['b', 'c', 'a']);
  check('another question, another order', () => names([0.3, 0.2, 0.9], list), ['c', 'a', 'b']);
  check('a list that is in order already', () => names([0.9, 0.5, 0.1], list), ['a', 'b', 'c']);
  const close = [
    { name: 'near', says: '', at: [1, 1, 0.1] },
    { name: 'nearer', says: '', at: [1, 1, 0.05] },
    { name: 'large', says: '', at: [9, 0, 0] },
  ];
  check('two scores that are close keep their order', () => names([1, 1, 0], close), ['nearer', 'near', 'large']);
  check('each keeps its score', () => rank([1, 0, 0], list)[0].score, 1);
  check('none is lost', () => rank([1, 1, 1], list).length, 3);
}
```
```done
The bus is first, and the train close behind it. The whole order is kept: the next step chooses from it.
```
```js answer
function cosine(a, b) {
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

function rank(at, list) {
  const scored = [];
  for (const one of list) {
    scored.push({ name: one.name, says: one.says, score: cosine(at, one.at) });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored;
}
```

## How close a call
A ranking says more than who won: the gap between the first and the second says how sure the search was. A small gap means a question that two passages could answer, or one the numbers cannot tell apart.

> **Then.** Write `margin(ranked)`: the first score less the second; the first's own score where there is only one, and 0 for none.

```js start margin.js on
// How far the first of a ranking is ahead of the second.
function margin(ranked) {
  return 0;
}

console.log(`The bus is ahead of the train by ${round(margin(ranked)).toFixed(2)}.`);
```
```js tests
check('first less second', () => margin([{ score: 0.9 }, { score: 0.6 }, { score: 0.1 }]), 0.9 - 0.6);
check('one alone is ahead by all it has', () => margin([{ score: 0.4 }]), 0.4);
check('none is ahead by nothing', () => margin([]), 0);
check('the bus is only a little ahead', () => margin(rank(question.at, passages)) < 0.1);
```
```done
A gap under a tenth is a close call. A program may bring both, or ask the person which they meant, where a wide gap lets it answer from the first alone.
```
```js answer
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A bus ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
];
const question = { says: 'When does the bus go?', at: [0.1, 0.9, 0.3] };

function cosine(a, b) {
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

// Every passage of a list with its score, the highest first.
function rank(at, list) {
  const scored = [];
  for (const one of list) {
    scored.push({ name: one.name, says: one.says, score: cosine(at, one.at) });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored;
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

const ranked = rank(question.at, passages);
console.log(question.says);
ranked.forEach((one, i) => console.log(`${i + 1}. ${round(one.score).toFixed(2)}  ${one.says}`));
console.log(`@bars score ${JSON.stringify(ranked.map((one) => round(one.score)))}`);

function margin(ranked) {
  if (ranked.length === 0) return 0;
  if (ranked.length === 1) return ranked[0].score;
  return ranked[0].score - ranked[1].score;
}

console.log(`The bus is ahead of the train by ${round(margin(ranked)).toFixed(2)}.`);
```

# How many to bring back
## The top k
Only the first few of a ranking are put in front of the model: the top **k**, a number you choose.

**Decide, then run.** Each question here is answered by one sentence of the handbook. Once your answer works: with k = 1, does the nearest chunk hold that sentence for all four?

A small k misses answers. A large k finds them, and brings much that has nothing to do with the question. All of it is read, which takes time and can mislead. The share of answers found among the first k is called **recall at k**.

Nothing of this part is given.

- The lines: for each k, how many answers are found, and how many sentences are brought.

**In practice.** When searching a handbook, try several values of k and measure recall at k. Bringing back more passages can find a missing answer while giving the model more unrelated text to read.

> **Try it.** Write `bring(at, sentences, size, k)` whole: cut into chunks, score each by the cosine, and give back the k highest.

```js start many.js
// A handbook, sentence by sentence, each with its three numbers: food, travel and money.
const handbook = [
  { name: 'bakery', says: 'The bakery opens at six.', at: [0.8, 0.1, 0.1] },
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'fruit', says: 'The market sells fruit.', at: [0.7, 0.1, 0.4] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
  { name: 'maps', says: 'The station sells maps.', at: [0.0, 0.7, 0.5] },
];
// Each question, with the name of the sentence that answers it.
const questions = [
  { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8], right: 'ticket' },
  { says: 'When is bread ready?', at: [0.9, 0.2, 0.1], right: 'bread' },
  { says: 'When can I ride into town?', at: [0.05, 0.9, 0.1], right: 'bus' },
  { says: 'What is cheap to eat?', at: [0.9, 0.1, 0.3], right: 'soup' },
];
// How many sentences there are in a chunk.
const SIZE = 2;

// From part 1.
function cosine(a, b) {
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

// What stands in for a model: a chunk's numbers are the mean of its sentences' numbers.
function placeOf(chunk) {
  const mean = [0, 0, 0];
  for (const one of chunk) {
    for (let i = 0; i < 3; i += 1) mean[i] += one.at[i] / chunk.length;
  }
  return mean;
}

// Cut `sentences` into chunks of `size`, in order. Score each chunk: the cosine of placeOf(chunk)
// with `at`. Give back the k chunks with the highest scores, the highest first.
// A chunk is a list of sentences, as they stand in `sentences`.
function bring(at, sentences, size, k) {
}

for (const one of questions) {
  const first = (bring(one.at, handbook, SIZE, 1) || [])[0] || [];
  console.log(`${one.says}  ->  ${first.map((each) => each.says).join(' ') || 'nothing yet'}`);
}
for (let k = 1; k <= handbook.length / SIZE; k += 1) {
  let found = 0;
  for (const one of questions) {
    const brought = bring(one.at, handbook, SIZE, k) || [];
    if (brought.flat().some((each) => each.name === one.right)) found += 1;
  }
  console.log(`@line answers-found ${k} ${found}`);
  console.log(`@line sentences-brought ${k} ${k * SIZE}`);
  console.log(`k = ${k}: ${found} of ${questions.length} answers found, ${k * SIZE} sentences`);
}
```
```js tests
{
  const s = (name, at) => ({ name, at });
  const six = [
    s('a', [1, 0, 0]), s('b', [1, 0.2, 0]), s('c', [0, 1, 0]), s('d', [0, 1, 0.2]), s('e', [0, 0, 1]), s('f', [0.2, 0, 1]),
  ];
  const names = (got) => (Array.isArray(got) ? got.map((chunk) => chunk.map((one) => one.name).join('+')) : got);
  check('chunks of 2, and the nearest one', () => names(bring([0, 1, 0], six, 2, 1)), ['c+d']);
  check('the two nearest, the highest first', () => names(bring([0.1, 0.3, 1], six, 2, 2)), ['e+f', 'c+d']);
  check('all three, in their order', () => names(bring([1, 0.5, 0.1], six, 2, 3)), ['a+b', 'c+d', 'e+f']);
  check('chunks of 3, and the last is shorter', () => names(bring([0, 0, 1], six.slice(0, 5), 3, 2)), ['d+e', 'a+b+c']);
  check('chunks of 1', () => names(bring([0, 1, 0.3], six, 1, 2)), ['d', 'c']);
  check('a k larger than the number of chunks', () => names(bring([1, 0, 0], six, 2, 9)), ['a+b', 'e+f', 'c+d']);
  check('a chunk is its sentences, as they were', () => bring([1, 0, 0], six, 2, 1), [[s('a', [1, 0, 0]), s('b', [1, 0.2, 0])]]);
  check('the sentences are left in their order', () => {
    bring([0, 0, 1], six, 2, 3);
    return six.map((one) => one.name).join('');
  }, 'abcdef');
}
```
```done
With k = 1 two of the four answers are found, and with k = 2 all of them: a recall of 0.5, then of 1. After that a larger k only adds reading. You wrote the whole of finding.
```
```js answer
function cosine(a, b) {
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

function placeOf(chunk) {
  const mean = [0, 0, 0];
  for (const one of chunk) {
    for (let i = 0; i < 3; i += 1) mean[i] += one.at[i] / chunk.length;
  }
  return mean;
}

function bring(at, sentences, size, k) {
  const scored = [];
  for (let from = 0; from < sentences.length; from += size) {
    const chunk = sentences.slice(from, from + size);
    scored.push({ chunk, score: cosine(at, placeOf(chunk)) });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k).map((one) => one.chunk);
}
```

<!-- cell -->

Everything of finding is yours now, in one line of steps:

```diagram
down
title: Finding, from the handbook to what the model reads
book[The handbook]:::0 --> chunks(Chunks, maybe overlapping):::1
chunks --> places(Numbers for each):::2
places -- the cosine with the question --> ranked(A ranking):::3
ranked -- the top k --> read{What the model reads}:::4
```

The next part is what the model does with what was found, and what to do when nothing fits.
