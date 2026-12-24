workspace: cheap | Making models fast and cheap
project: cheap1 | 1 · Smaller numbers
joins: running | Running models

# Round to eight bits
A model is a long list of numbers, its **weights**. You pay for the memory that holds them.

A weight is usually kept in 32 or 16 **bits**. A bit is a switch, on or off; 32 hold a number to about seven digits.

Eight bits make 256 patterns. Mark 256 **levels**, evenly spaced from the smallest weight to the largest. Keep for each weight only the number of its nearest level, 0 to 255. This is **quantization**. Packed so, the weights take a quarter of the memory of 32 bits, plus two numbers that place the levels.

| Bits | Levels | Memory against 32 bits |
|---:|---:|---:|
| 16 | 65536 | 0.5 |
| 8 | 256 | 0.25 |
| 4 | 16 | 0.125 |

To use a weight, turn its number back into where that level lies. It comes back close, not exact.

The program does this to sixteen weights and draws both rows.

**In practice.** Models that people run on their own machines are often shared already rounded to 8 or 4 bits, so that they fit in less memory. Real schemes usually place the levels for each small group of weights, and not once for the whole model. Then one large weight does not stretch the levels for all the others.

> **Try it.** Write `worst(before, after)`: the largest distance between a weight and what came back for it.

```js start round.js
// The same "chance" numbers on every run: each is worked out from the one before it.
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

const weights = [];
for (let i = 0; i < 16; i++) weights.push(chance() * 2 - 1);

const low = Math.min(...weights);
const high = Math.max(...weights);
const gap = (high - low) / 255; // 256 levels have 255 gaps between them

// Each weight becomes a whole number from 0 to 255: the level nearest to it.
const small = weights.map((weight) => Math.round((weight - low) / gap));
// And back: where that level lies.
const back = small.map((level) => low + level * gap);

function worst(before, after) {
  // Math.abs(x) is how far x is from 0, whichever side of it x lies on.
  return 0; // write this
}

console.log('@bars weights', JSON.stringify(weights));
console.log('@bars back-from-8-bits', JSON.stringify(back));
console.log('kept as', small.join(' '));
console.log('the gap between two levels is', gap.toFixed(5));
console.log('the worst one moved', worst(weights, back).toFixed(5));
```
```js tests
check('the second came back too large', () => worst([1, 2, 3], [1, 2.5, 2.9]), 0.5);
check('the second came back too small', () => worst([1, 2, 3], [1.1, 1.5, 3]), 0.5);
check('the last is the worst', () => worst([0, 0], [0, 1]), 1);
check('the first is the worst', () => worst([0, 0], [-1, 0]), 1);
check('below zero', () => worst([-1, -0.5], [-0.75, -0.5]), 0.25);
check('nothing moved', () => worst([4, 5], [4, 5]), 0);
check('of the sixteen, at most half a gap', () => {
  const far = worst(weights, back);
  return far > 0 && far <= gap / 2 + 1e-12;
});
```
```done
At most half the gap between two levels, since each weight went to the nearest. The two rows of bars look the same, and one packs into 128 bits where the other took 512, plus the two numbers that place the levels. The lists here only show the sums: a real model packs each level's number into its 8 bits.
```
```js answer
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

const weights = [];
for (let i = 0; i < 16; i++) weights.push(chance() * 2 - 1);

const low = Math.min(...weights);
const high = Math.max(...weights);
const gap = (high - low) / 255;

const small = weights.map((weight) => Math.round((weight - low) / gap));
const back = small.map((level) => low + level * gap);

function worst(before, after) {
  let most = 0;
  for (let i = 0; i < before.length; i++) {
    const moved = Math.abs(before[i] - after[i]);
    if (moved > most) most = moved;
  }
  return most;
}

console.log('@bars weights', JSON.stringify(weights));
console.log('@bars back-from-8-bits', JSON.stringify(back));
console.log('kept as', small.join(' '));
console.log('the gap between two levels is', gap.toFixed(5));
console.log('the worst one moved', worst(weights, back).toFixed(5));
```

## One far weight
One weight far from the others stretches the levels for all of them. Here the first of the sixteen is made 8, and the gap between levels grows with it, for every weight.

Give each group of a few weights levels of its own, from its own smallest to its own largest. A far weight then stretches only its own group's levels. Each group keeps two numbers more, a small price for four or more weights.

> **Then.** Write `roundInGroups(numbers, size)`: each run of `size` numbers rounded to 256 levels of its own, and turned back, as the whole row was above.

```js start groups.js on
function roundInGroups(numbers, size) {
  // each group of `size` numbers gets 256 levels of its own, from its smallest to its largest
  return [...numbers];
}

function roundAll(numbers) {
  const lo = Math.min(...numbers);
  const step = (Math.max(...numbers) - lo) / 255;
  return numbers.map((number) => lo + Math.round((number - lo) / step) * step);
}

const spiked = [8, ...weights.slice(1)];
console.log('one far weight, levels for all: ', worst(spiked, roundAll(spiked)).toFixed(5));
console.log('the same, levels for each four:', worst(spiked, roundInGroups(spiked, 4)).toFixed(5));
```
```js tests
function _group(numbers) {
  const lo = Math.min(...numbers);
  const hi = Math.max(...numbers);
  if (hi === lo) return [...numbers];
  const step = (hi - lo) / 255;
  return numbers.map((number) => lo + Math.round((number - lo) / step) * step);
}
function _groups(numbers, size) {
  const out = [];
  for (let at = 0; at < numbers.length; at += size) out.push(..._group(numbers.slice(at, at + size)));
  return out;
}
const _spiked = [8, ...weights.slice(1)];
check('groups of four', () => roundInGroups(_spiked, 4), _groups(_spiked, 4));
check('one group is the whole row', () => roundInGroups(_spiked, 16), _group(_spiked));
check('a group of one number comes back whole', () => roundInGroups([3, 5], 1), [3, 5]);
check('a short group at the end', () => roundInGroups([1, 2, 3, 4, 5], 2).length, 5);
check('the far weight hurts less in groups', () => worst(_spiked, roundInGroups(_spiked, 4)) < worst(_spiked, roundAll(_spiked)), true);
```
```done
In groups of four, the worst weight moves several times less than with one set of levels for all: only the far weight's own group pays for it.
```
```js answer
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

const weights = [];
for (let i = 0; i < 16; i++) weights.push(chance() * 2 - 1);

const low = Math.min(...weights);
const high = Math.max(...weights);
const gap = (high - low) / 255;

const small = weights.map((weight) => Math.round((weight - low) / gap));
const back = small.map((level) => low + level * gap);

function worst(before, after) {
  let most = 0;
  for (let i = 0; i < before.length; i++) {
    const moved = Math.abs(before[i] - after[i]);
    if (moved > most) most = moved;
  }
  return most;
}

console.log('@bars weights', JSON.stringify(weights));
console.log('@bars back-from-8-bits', JSON.stringify(back));
console.log('kept as', small.join(' '));
console.log('the gap between two levels is', gap.toFixed(5));
console.log('the worst one moved', worst(weights, back).toFixed(5));



function roundInGroups(numbers, size) {
  const out = [];
  for (let at = 0; at < numbers.length; at += size) {
    const group = numbers.slice(at, at + size);
    const lo = Math.min(...group);
    const hi = Math.max(...group);
    if (hi === lo) {
      out.push(...group);
      continue;
    }
    const step = (hi - lo) / 255;
    out.push(...group.map((number) => lo + Math.round((number - lo) / step) * step));
  }
  return out;
}

function roundAll(numbers) {
  const lo = Math.min(...numbers);
  const step = (Math.max(...numbers) - lo) / 255;
  return numbers.map((number) => lo + Math.round((number - lo) / step) * step);
}

const spiked = [8, ...weights.slice(1)];
console.log('one far weight, levels for all: ', worst(spiked, roundAll(spiked)).toFixed(5));
console.log('the same, levels for each four:', worst(spiked, roundInGroups(spiked, 4)).toFixed(5));
```

# What is lost
Rounding can move a weight. What counts is whether the model then answers differently.

A toy model has two rows of sixteen weights, one for **yes** and one for **no**. A question is sixteen numbers. A row multiplies each weight by its number and adds them up: that is its **score**. The row with the higher score is the answer.

With `bits` bits there are `2 ** bits` levels (`**` is "to the power of"): 256 for 8 bits, 4 for 2. Fewer bits, less memory, coarser levels.

The program asks 200 questions of the exact model and of the rounded one, and counts where they disagree.

Decide first at how many bits an answer changes. Then write it and run.

**In practice.** Whoever rounds a real model checks it in the same way. The rounded model and the exact one are asked the same questions, and their answers compared. Fewer bits change more answers, and how many depends on the model and on how it was rounded.

> **Try it.** Write `rounded(weights, bits)`: a new row, each weight moved to the nearest of `2 ** bits` levels, evenly spaced from the smallest to the largest.

```js start lost.js
// The same "chance" numbers on every run: each is worked out from the one before it.
let seed = 9;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function row() {
  const numbers = [];
  for (let i = 0; i < 16; i++) numbers.push(chance() * 2 - 1);
  return numbers;
}

const yes = row();
const no = row();
const questions = [];
for (let q = 0; q < 200; q++) questions.push(row());

// With 8 bits it was: gap = (high - low) / 255, and back = low + level * gap.
// Where every weight is the same there is no gap to divide by: give them back as they are.
function rounded(weights, bits) {
  return [...weights]; // write this: now it is a copy, with nothing rounded
}

// A row's score for a question: each weight times its number, added up.
function score(weights, question) {
  let sum = 0;
  for (let i = 0; i < 16; i++) sum += weights[i] * question[i];
  return sum;
}
function answer(yesRow, noRow, question) {
  return score(yesRow, question) > score(noRow, question) ? 'yes' : 'no';
}

for (let bits = 8; bits >= 1; bits--) {
  const yesRow = rounded(yes, bits);
  const noRow = rounded(no, bits);
  let changed = 0;
  for (const question of questions) {
    if (answer(yesRow, noRow, question) !== answer(yes, no, question)) changed += 1;
  }
  console.log(bits, 'bits:', changed, 'of 200 answers changed');
  console.log('@line answers-changed-of-200', bits, changed);
}
```
```js tests
check('1 bit is 2 levels: the smallest and the largest', () => rounded([0, 0.4, 0.6, 1], 1), [0, 0, 1, 1]);
check('2 bits are 4 levels', () => rounded([0, 0.3, 0.6, 1], 2), [0, 1 / 3, 2 / 3, 1]);
check('3 bits are 8 levels', () => rounded([-7, -2.6, 0.4, 7], 3), [-7, -3, 1, 7]);
check('with 8 bits no weight moves more than half a gap', () => {
  const back = rounded(yes, 8);
  const gap = (Math.max(...yes) - Math.min(...yes)) / 255;
  const far = yes.map((weight, at) => Math.abs(weight - back[at]));
  return Math.max(...far) > 0 && Math.max(...far) <= gap / 2 + 1e-12;
});
check('where every weight is the same, they stay', () => rounded([2, 2], 4), [2, 2]);
check('one weight alone stays', () => rounded([5], 8), [5]);
check('the row it was given is left as it was', () => {
  const given = [0, 0.4, 1];
  rounded(given, 1);
  return given;
}, [0, 0.4, 1]);
```
```done
Eight bits changed none of the 200 answers, four changed 5, and one changed 27: somewhere between lies the bargain. A changed answer is not always a worse one. This counts where the rounded model disagrees with the exact one, and whether either is right is another test, on questions whose answers are known. A toy says which way it goes, and not how far.
```
```js answer
let seed = 9;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function row() {
  const numbers = [];
  for (let i = 0; i < 16; i++) numbers.push(chance() * 2 - 1);
  return numbers;
}

const yes = row();
const no = row();
const questions = [];
for (let q = 0; q < 200; q++) questions.push(row());

function rounded(weights, bits) {
  const low = Math.min(...weights);
  const high = Math.max(...weights);
  if (high === low) return [...weights];
  const gap = (high - low) / (2 ** bits - 1);
  return weights.map((weight) => low + Math.round((weight - low) / gap) * gap);
}

function score(weights, question) {
  let sum = 0;
  for (let i = 0; i < 16; i++) sum += weights[i] * question[i];
  return sum;
}
function answer(yesRow, noRow, question) {
  return score(yesRow, question) > score(noRow, question) ? 'yes' : 'no';
}

for (let bits = 8; bits >= 1; bits--) {
  const yesRow = rounded(yes, bits);
  const noRow = rounded(no, bits);
  let changed = 0;
  for (const question of questions) {
    if (answer(yesRow, noRow, question) !== answer(yes, no, question)) changed += 1;
  }
  console.log(bits, 'bits:', changed, 'of 200 answers changed');
  console.log('@line answers-changed-of-200', bits, changed);
}
```

## Close calls
Which answers change? A question is answered by the larger of two scores. Where they lie far apart, rounding moves them both a little and the larger stays larger. Where they lie close, a little is enough.

The **margin** of a question is how far apart its two scores lie.

> **Then.** Write `margin(question)`. The program then prints, at 3 bits, the largest margin among the answers that changed, beside the median margin of all 200. Decide first how they compare.

```js start margin.js on
function margin(question) {
  return 0; // how far apart the scores of yes and no lie
}

const margins = questions.map(margin).sort((a, b) => a - b);
const yes3 = rounded(yes, 3);
const no3 = rounded(no, 3);
const moved = questions.filter((one) => answer(yes3, no3, one) !== answer(yes, no, one));
const widest = Math.max(0, ...moved.map(margin));
console.log('at 3 bits', moved.length, 'changed; the widest margin among them:', widest.toFixed(3));
console.log('the median margin of all 200:', margins[100].toFixed(3));
```
```js tests
check('the first question', () => margin(questions[0]), Math.abs(score(yes, questions[0]) - score(no, questions[0])));
check('never below zero', () => questions.every((question) => margin(question) >= 0), true);
check('those that changed were close calls', () => {
  const all = questions.map(margin).sort((a, b) => a - b);
  const y = rounded(yes, 3);
  const n = rounded(no, 3);
  const changed = questions.filter((question) => answer(y, n, question) !== answer(yes, no, question));
  return changed.length > 0 && Math.max(...changed.map(margin)) < all[100] / 2;
});
```
```done
Every answer that changed had a margin of a fifth of the median or less. Rounding does not make the model wrong at random: it tips the questions it was unsure of.
```
```js answer
let seed = 9;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function row() {
  const numbers = [];
  for (let i = 0; i < 16; i++) numbers.push(chance() * 2 - 1);
  return numbers;
}

const yes = row();
const no = row();
const questions = [];
for (let q = 0; q < 200; q++) questions.push(row());

function rounded(weights, bits) {
  const low = Math.min(...weights);
  const high = Math.max(...weights);
  if (high === low) return [...weights];
  const gap = (high - low) / (2 ** bits - 1);
  return weights.map((weight) => low + Math.round((weight - low) / gap) * gap);
}

function score(weights, question) {
  let sum = 0;
  for (let i = 0; i < 16; i++) sum += weights[i] * question[i];
  return sum;
}
function answer(yesRow, noRow, question) {
  return score(yesRow, question) > score(noRow, question) ? 'yes' : 'no';
}

for (let bits = 8; bits >= 1; bits--) {
  const yesRow = rounded(yes, bits);
  const noRow = rounded(no, bits);
  let changed = 0;
  for (const question of questions) {
    if (answer(yesRow, noRow, question) !== answer(yes, no, question)) changed += 1;
  }
  console.log(bits, 'bits:', changed, 'of 200 answers changed');
  console.log('@line answers-changed-of-200', bits, changed);
}



function margin(question) {
  return Math.abs(score(yes, question) - score(no, question));
}

const margins = questions.map(margin).sort((a, b) => a - b);
const yes3 = rounded(yes, 3);
const no3 = rounded(no, 3);
const moved = questions.filter((one) => answer(yes3, no3, one) !== answer(yes, no, one));
const widest = Math.max(0, ...moved.map(margin));
console.log('at 3 bits', moved.length, 'changed; the widest margin among them:', widest.toFixed(3));
console.log('the median margin of all 200:', margins[100].toFixed(3));
```

# Sizes side by side
To run a model yourself you rent a **graphics card**, a part that does many multiplications at once, by the hour. The weights must fit in its memory. Say there are cards of 8, 16, 24, 48 and 80 GB, and a larger one costs more.

Eight bits are a **byte**. A **GB**, a gigabyte, is a thousand million bytes. So a thousand million weights at 8 bits each take 1 GB, and at 32 bits, 4 GB.

A model is named by its weights: "7B" has seven thousand million.

The program lists three models at 32, 16, 8 and 4 bits. Each gets the smallest card that holds its weights and a fifth more: our allowance for the room a model works in.

**In practice.** This is the sum people make before they choose a card, or a model to run on their own: the number of weights times the bytes for each. A long conversation needs more room than the weights alone, since what the model keeps of it grows with every token.

> **Try it.** Write `gigabytes(billions, bits)`: the GB that so many thousand million weights take at so many bits each.

```js start sizes.js
function gigabytes(billions, bits) {
  return 0; // write this
}

const cards = [8, 16, 24, 48, 80]; // the memory of the cards we say there are to rent, in GB

// The smallest card that holds the weights and a fifth more, or 0 where none does.
function cardFor(gb) {
  for (const card of cards) if (gb * 1.2 <= card) return card;
  return 0;
}

for (const billions of [1, 7, 70]) {
  for (const bits of [32, 16, 8, 4]) {
    const gb = gigabytes(billions, bits);
    const card = cardFor(gb);
    const where = card ? `a card of ${card} GB` : 'more than any one card';
    console.log(`${billions}B at ${bits} bits: ${gb} GB,`, where);
  }
}
const sizes = [32, 16, 8, 4].map((bits) => gigabytes(7, bits));
console.log('@bars GB-for-7B-at-32-16-8-and-4-bits', JSON.stringify(sizes));
```
```js tests
check('a thousand million at 8 bits', () => gigabytes(1, 8), 1);
check('a thousand million at 32 bits', () => gigabytes(1, 32), 4);
check('a thousand million at 4 bits is half a GB', () => gigabytes(1, 4), 0.5);
check('7B at 16 bits', () => gigabytes(7, 16), 14);
check('7B at 4 bits', () => gigabytes(7, 4), 3.5);
check('70B at 8 bits', () => gigabytes(70, 8), 70);
check('the cards 7B needs', () => [32, 16, 8, 4].map((bits) => cardFor(gigabytes(7, bits))), [48, 24, 16, 8]);
```
```done
At 16 bits, as most models come, 7B needs a card of 24 GB, and at 4 bits a card of 8. Among these cards and with this allowance, 70B fits on one only at 4 bits. The smaller card is the saving, and the answers that changed in the last lesson are its price.
```
```js answer
function gigabytes(billions, bits) {
  return (billions * bits) / 8;
}

const cards = [8, 16, 24, 48, 80];

function cardFor(gb) {
  for (const card of cards) if (gb * 1.2 <= card) return card;
  return 0;
}

for (const billions of [1, 7, 70]) {
  for (const bits of [32, 16, 8, 4]) {
    const gb = gigabytes(billions, bits);
    const card = cardFor(gb);
    const where = card ? `a card of ${card} GB` : 'more than any one card';
    console.log(`${billions}B at ${bits} bits: ${gb} GB,`, where);
  }
}
const sizes = [32, 16, 8, 4].map((bits) => gigabytes(7, bits));
console.log('@bars GB-for-7B-at-32-16-8-and-4-bits', JSON.stringify(sizes));
```

## The room it works in
The fifth more for the room a model works in was a guess. Much of that room is the **cache** of the next part: for each token so far, each layer keeps two rows, a key and a value, as wide as the model.

So the cache takes `2 · layers · width · tokens` numbers. A model of 7B has about 32 layers 4096 wide.

> **Then.** Write `cacheGB(layers, width, tokens, bits)`. How long a conversation fills 8 GB of cache at 16 bits, for the 7B model? Decide, then run.

```js start cache.js on
function cacheGB(layers, width, tokens, bits) {
  return 0; // the GB of keys and values kept for so many tokens
}

for (const tokens of [1000, 8000, 32000, 128000]) {
  console.log(`7B, ${tokens} tokens: ${cacheGB(32, 4096, tokens, 16).toFixed(2)} GB of cache`);
}
```
```js tests
check('one token, one layer', () => cacheGB(1, 1000, 1, 8), 2e-6);
check('7B, 8000 tokens at 16 bits', () => cacheGB(32, 4096, 8000, 16), (2 * 32 * 4096 * 8000 * 2) / 1e9);
check('8 bits keep half', () => cacheGB(32, 4096, 8000, 8) * 2, cacheGB(32, 4096, 8000, 16));
```
```done
About 15 000 tokens fill 8 GB. At 128 000 tokens the cache alone is 67 GB, nine times the weights at 8 bits: for long conversations the cache, not the model, decides the card.
```
```js answer
function gigabytes(billions, bits) {
  return (billions * bits) / 8;
}

const cards = [8, 16, 24, 48, 80];

function cardFor(gb) {
  for (const card of cards) if (gb * 1.2 <= card) return card;
  return 0;
}

for (const billions of [1, 7, 70]) {
  for (const bits of [32, 16, 8, 4]) {
    const gb = gigabytes(billions, bits);
    const card = cardFor(gb);
    const where = card ? `a card of ${card} GB` : 'more than any one card';
    console.log(`${billions}B at ${bits} bits: ${gb} GB,`, where);
  }
}
const sizes = [32, 16, 8, 4].map((bits) => gigabytes(7, bits));
console.log('@bars GB-for-7B-at-32-16-8-and-4-bits', JSON.stringify(sizes));



function cacheGB(layers, width, tokens, bits) {
  return (2 * layers * width * tokens * bits) / 8 / 1e9;
}

for (const tokens of [1000, 8000, 32000, 128000]) {
  console.log(`7B, ${tokens} tokens: ${cacheGB(32, 4096, tokens, 16).toFixed(2)} GB of cache`);
}
```

# The smallest that still answers well
Nothing is written for you here, and it takes all of this part.

The toy model of "What is lost" stands for a large one. You want the smallest card that runs it, and it must still answer well.

- **Well** means: rounded to so many bits, at most `limit` of its 200 answers change.
- Take the fewest bits, from 1 to 8, that answer well.
- At those bits, so many thousand million weights take so many GB. Take the smallest card that holds them and a fifth more, or 0 where none does.

Decide first: at 4 bits a 70B model fits a card of 48 GB. May it, where at most 3 answers may change? Then write it and run.

**In practice.** Whoever runs a model of their own can choose the same way. First comes a test of answers that must still pass, then the fewest bits and the smallest card that pass it. Without the test, the cheapest choice looks best even where it answers worse.

> **Try it.** Write `cheapest(billions, limit)`: it gives `{ bits, card }`, the bits and the card's GB.

```js start smallest.js
// The same "chance" numbers on every run: each is worked out from the one before it.
let seed = 9;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function row() {
  const numbers = [];
  for (let i = 0; i < 16; i++) numbers.push(chance() * 2 - 1);
  return numbers;
}

// The toy model: its two rows of weights, 200 questions, and how it answers one.
const yes = row();
const no = row();
const questions = [];
for (let q = 0; q < 200; q++) questions.push(row());

function score(weights, question) {
  let sum = 0;
  for (let i = 0; i < 16; i++) sum += weights[i] * question[i];
  return sum;
}
function answer(yesRow, noRow, question) {
  return score(yesRow, question) > score(noRow, question) ? 'yes' : 'no';
}

const cards = [8, 16, 24, 48, 80]; // the memory of the cards we say there are to rent, in GB

function cheapest(billions, limit) {
  return { bits: 0, card: 0 }; // write this, and whatever it needs
}

for (const billions of [7, 13, 70]) {
  const { bits, card } = cheapest(billions, 3);
  console.log(`${billions}B, at most 3 of 200 changed: ${bits} bits, a card of ${card} GB`);
}
```
```js tests
check('7B, at most 3 changed', () => cheapest(7, 3), { bits: 5, card: 8 });
check('13B, at most 3 changed', () => cheapest(13, 3), { bits: 5, card: 16 });
check('70B, at most 3: at 4 bits it fits 48 GB, and 5 answers change', () => cheapest(70, 3), { bits: 5, card: 80 });
check('at most 2 means that 2 may change', () => cheapest(7, 2), { bits: 5, card: 8 });
check('70B, at most 10 changed', () => cheapest(70, 10), { bits: 3, card: 48 });
check('13B, at most 10 changed', () => cheapest(13, 10), { bits: 3, card: 8 });
check('70B, at most 20 changed', () => cheapest(70, 20), { bits: 2, card: 24 });
check('200B, at most 3: no one card holds it', () => cheapest(200, 3), { bits: 5, card: 0 });
check(
  'the fewest bits where 0, 1, 2, 4, 5, 6, 7, 14, 15, 26 and 27 answers may change',
  () => [0, 1, 2, 4, 5, 6, 7, 14, 15, 26, 27].map((limit) => cheapest(7, limit).bits),
  [7, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1],
);
```
```done
Five bits, and for 70B the card of 80 GB. Four bits would have fitted the card of 48, and it is not allowed: 5 answers change where 3 may. What is good enough is decided first, and the cheapest is looked for among what is left.
```
```js answer
let seed = 9;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function row() {
  const numbers = [];
  for (let i = 0; i < 16; i++) numbers.push(chance() * 2 - 1);
  return numbers;
}

const yes = row();
const no = row();
const questions = [];
for (let q = 0; q < 200; q++) questions.push(row());

function score(weights, question) {
  let sum = 0;
  for (let i = 0; i < 16; i++) sum += weights[i] * question[i];
  return sum;
}
function answer(yesRow, noRow, question) {
  return score(yesRow, question) > score(noRow, question) ? 'yes' : 'no';
}

const cards = [8, 16, 24, 48, 80];

function rounded(weights, bits) {
  const low = Math.min(...weights);
  const high = Math.max(...weights);
  if (high === low) return [...weights];
  const gap = (high - low) / (2 ** bits - 1);
  return weights.map((weight) => low + Math.round((weight - low) / gap) * gap);
}

function changed(bits) {
  const yesRow = rounded(yes, bits);
  const noRow = rounded(no, bits);
  let count = 0;
  for (const question of questions) {
    if (answer(yesRow, noRow, question) !== answer(yes, no, question)) count += 1;
  }
  return count;
}

function cheapest(billions, limit) {
  let bits = 1;
  while (bits < 8 && changed(bits) > limit) bits += 1;
  const gb = (billions * bits) / 8;
  for (const card of cards) if (gb * 1.2 <= card) return { bits, card };
  return { bits, card: 0 };
}

for (const billions of [7, 13, 70]) {
  const { bits, card } = cheapest(billions, 3);
  console.log(`${billions}B, at most 3 of 200 changed: ${bits} bits, a card of ${card} GB`);
}
```

## More than one card
200B at 5 bits is 125 GB, and no one card holds it. Its weights can be split over several cards of 80 GB, each holding a part, as Training at scale does.

> **Then.** Write `fewestCards(billions, limit)`: the fewest cards of 80 GB that hold the model, at the bits `cheapest` chooses, and a fifth more.

```js start cards.js on
function fewestCards(billions, limit) {
  return 1; // cards of 80 GB, together holding the weights and a fifth more
}

for (const billions of [7, 70, 200, 400]) {
  console.log(`${billions}B, at most 3 changed: ${fewestCards(billions, 3)} cards of 80 GB`);
}
```
```js tests
check('7B fits one', () => fewestCards(7, 3), 1);
check('200B takes two', () => fewestCards(200, 3), 2);
check('400B', () => fewestCards(400, 3), 4);
check('fewer bits, fewer cards', () => fewestCards(400, 20), 2);
```
```done
Two cards for 200B, and four for 400B. Each card then holds a part of every layer, and the cards must pass numbers to each other at every token: the links between them start to matter as much as the cards.
```
```js answer
let seed = 9;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
function row() {
  const numbers = [];
  for (let i = 0; i < 16; i++) numbers.push(chance() * 2 - 1);
  return numbers;
}

const yes = row();
const no = row();
const questions = [];
for (let q = 0; q < 200; q++) questions.push(row());

function score(weights, question) {
  let sum = 0;
  for (let i = 0; i < 16; i++) sum += weights[i] * question[i];
  return sum;
}
function answer(yesRow, noRow, question) {
  return score(yesRow, question) > score(noRow, question) ? 'yes' : 'no';
}

const cards = [8, 16, 24, 48, 80];

function rounded(weights, bits) {
  const low = Math.min(...weights);
  const high = Math.max(...weights);
  if (high === low) return [...weights];
  const gap = (high - low) / (2 ** bits - 1);
  return weights.map((weight) => low + Math.round((weight - low) / gap) * gap);
}

function changed(bits) {
  const yesRow = rounded(yes, bits);
  const noRow = rounded(no, bits);
  let count = 0;
  for (const question of questions) {
    if (answer(yesRow, noRow, question) !== answer(yes, no, question)) count += 1;
  }
  return count;
}

function cheapest(billions, limit) {
  let bits = 1;
  while (bits < 8 && changed(bits) > limit) bits += 1;
  const gb = (billions * bits) / 8;
  for (const card of cards) if (gb * 1.2 <= card) return { bits, card };
  return { bits, card: 0 };
}

for (const billions of [7, 13, 70]) {
  const { bits, card } = cheapest(billions, 3);
  console.log(`${billions}B, at most 3 of 200 changed: ${bits} bits, a card of ${card} GB`);
}



function fewestCards(billions, limit) {
  const { bits } = cheapest(billions, limit);
  return Math.ceil(((billions * bits) / 8) * 1.2 / 80);
}

for (const billions of [7, 70, 200, 400]) {
  console.log(`${billions}B, at most 3 changed: ${fewestCards(billions, 3)} cards of 80 GB`);
}
```
