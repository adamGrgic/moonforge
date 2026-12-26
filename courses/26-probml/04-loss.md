workspace: probml | Probability for ML
project: probml4 | 4 · Surprise and loss
joins: prob | Probability and statistics

# How surprising was that?
## Halvings, counted
A model gave `sat` a chance of 0.2, and `sat` came. How surprised should the model be? More than if it had said 0.9.

**Surprise** puts a number on it: count how often 1 must be halved to get down to the chance.

- Chance 1: no halving. Surprise 0, for what was sure.
- Chance 1/2: one halving. That is 1 **bit** of surprise.
- Chance 1/8: three halvings, 3 bits.

`Math.log2` does the counting. It says how many doublings make a number from 1: 3 for 8, and -1 for 1/2, since a halving is a doubling undone. So the surprise is `-Math.log2(p)`, for the chances in between too.

The chance of two words in a row is the first's chance times the second's given the first. So their surprises add.

| Chance | Surprise, in bits |
|---:|---:|
| 1 | 0 |
| 0.9 | 0.152 |
| 0.5 | 1 |
| 0.25 | 2 |
| 0.125 | 3 |
| 0.0625 | 4 |
| 0.01 | 6.644 |

**In practice.** Programs that run a model can often show the log probability of each word it wrote: its surprise with the sign turned round, often in another unit. A word far below 0 is one the model itself gave little chance, a reason to check it.

> **Try it.** Write `surprise(p)`, and watch it fall along the line.

```javascript start surprise.js
// How surprising it is that something with the chance p came, in bits.
function surprise(p) {
  return 0;
}

for (const p of [1, 0.5, 0.125, 0.9, 0.2]) {
  console.log('chance', p, 'surprise', surprise(p).toFixed(3), 'bits');
}
// `the` came with the chance 0.5, and then `sat` with the chance 0.2 given `the`.
console.log('0.5 and then 0.2:', surprise(0.5 * 0.2).toFixed(3), 'bits');

for (let i = 1; i <= 20; i++) {
  const p = i / 20;
  console.log('@line surprise', p, surprise(p));
}
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('what was sure is no surprise', () => rounded(surprise(1)), 0);
  check('a chance of 1/2 is 1 bit', () => rounded(surprise(0.5)), 1);
  check('a chance of 1/8 is 3 bits', () => rounded(surprise(0.125)), 3);
  check('a chance of 0.2', () => rounded(surprise(0.2)), 2.3219);
  check('a chance of 0.9', () => rounded(surprise(0.9)), 0.152);
  check('for two words in a row the surprises add', () => rounded(surprise(0.5 * 0.2) - surprise(0.5) - surprise(0.2)), 0);
}
```
```done
A model that is sure and right is hardly surprised. One that gave what came a small chance pays for it in bits.
```
```javascript answer
function surprise(p) {
  return -Math.log2(p);
}

for (const p of [1, 0.5, 0.125, 0.9, 0.2]) {
  console.log('chance', p, 'surprise', surprise(p).toFixed(3), 'bits');
}
console.log('0.5 and then 0.2:', surprise(0.5 * 0.2).toFixed(3), 'bits');

for (let i = 1; i <= 20; i++) {
  const p = i / 20;
  console.log('@line surprise', p, surprise(p));
}
```

## A sure mistake
What if the model gave the word that came the chance 0? It said the word was impossible, and the word came. Decide what `surprise(0)` gives, then run.

One such word, and the surprise of a whole text is endless along with it. Training code guards against this: no chance is taken as smaller than a tiny number, such as `1e-12`.

> **Then.** Write your guess in `AT_ZERO`, and then `guarded(p)`: the surprise, with that guard.

```javascript start guard.js on
// Decided before the run: what surprise(0) gives.
const AT_ZERO = null;

// The surprise at p, where no chance counts as smaller than 1e-12.
function guarded(p) {
  return surprise(p);
}

console.log('surprise(0) is', surprise(0));
console.log('guarded(0) is ', guarded(0));
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('what surprise(0) gives', () => AT_ZERO, Infinity);
  check('guarded at 0', () => rounded(guarded(0)), 39.8631);
  check('guarded below the guard', () => rounded(guarded(1e-20)), 39.8631);
  check('guarded leaves the rest alone', () => rounded([guarded(0.5), guarded(0.125), guarded(1)]), [1, 3, 0]);
}
```
```done
`Infinity`, and with the guard about 40 bits: a heavy price, but one that can be paid. Saying never is the costliest thing a model can get wrong.
```
```javascript answer
function surprise(p) {
  return -Math.log2(p);
}

const AT_ZERO = Infinity;

function guarded(p) {
  return surprise(Math.max(p, 1e-12));
}
```

# Entropy
## The surprise of a whole hat
Surprise is for one word that came. How surprising is a whole hat, before anything is drawn?

Take the average. A word's surprise counts as often as the word comes, so multiply it by the word's chance, and add these up. Such an average is an **expected value**. This one is the **entropy** of the hat, in bits.

- A coin, 0.5 and 0.5: 1 bit.
- Four words alike: 2 bits. No word is a better guess than another.
- One word sure: 0 bits. Nothing is left to learn.

Flat chances have a high entropy, and sharp ones a low one.

A word with chance 0 never comes, so it adds nothing. Leave it out: the computer cannot multiply 0 by its endless surprise.

**In practice.** Having people label examples takes time. Active learning asks them first about the examples a model is least sure of, and a high entropy in its chances is one way to find those. Examples where the model is sure and wrong are missed.

> **Try it.** Write `entropy(chances)`. The line is a coin's, for each chance of heads.

```javascript start entropy.js
function surprise(p) {
  return -Math.log2(p);
}

// The surprise that a draw with these chances brings on average, in bits.
// For the hat of 0.5, 0.3 and 0.2: 0.5 * 1 + 0.3 * 1.737 + 0.2 * 2.322 = 1.485
function entropy(chances) {
  return 0;
}

console.log('a coin      ', entropy([0.5, 0.5]).toFixed(3));
console.log('four alike  ', entropy([0.25, 0.25, 0.25, 0.25]).toFixed(3));
console.log('the hat     ', entropy([0.5, 0.3, 0.2]).toFixed(3));
console.log('nearly sure ', entropy([0.98, 0.01, 0.01]).toFixed(3));
console.log('sure        ', entropy([1, 0, 0]).toFixed(3));

for (let i = 0; i <= 20; i++) {
  const heads = i / 20;
  console.log('@line entropy-of-a-coin', heads, entropy([heads, 1 - heads]));
}
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('a coin is 1 bit', () => rounded(entropy([0.5, 0.5])), 1);
  check('four words alike are 2 bits', () => rounded(entropy([0.25, 0.25, 0.25, 0.25])), 2);
  check('the hat of 0.5, 0.3 and 0.2', () => rounded(entropy([0.5, 0.3, 0.2])), 1.4855);
  check('a coin that lands heads 9 times in 10', () => rounded(entropy([0.9, 0.1])), 0.469);
  check('a half and two quarters', () => rounded(entropy([0.5, 0.25, 0.25])), 1.5);
  check('one word sure is 0 bits', () => rounded(entropy([1, 0, 0])), 0);
  check('a word that never comes adds nothing', () => rounded(entropy([0.5, 0, 0.5])), 1);
}
```
```done
Flat chances, high entropy: the model is unsure. Sharp chances, low entropy: it has made up its mind.
```
```javascript answer
function surprise(p) {
  return -Math.log2(p);
}

function entropy(chances) {
  let sum = 0;
  for (const p of chances) {
    if (p > 0) sum += p * surprise(p);
  }
  return sum;
}

console.log('a coin      ', entropy([0.5, 0.5]).toFixed(3));
console.log('four alike  ', entropy([0.25, 0.25, 0.25, 0.25]).toFixed(3));
console.log('the hat     ', entropy([0.5, 0.3, 0.2]).toFixed(3));
console.log('nearly sure ', entropy([0.98, 0.01, 0.01]).toFixed(3));
console.log('sure        ', entropy([1, 0, 0]).toFixed(3));

for (let i = 0; i <= 20; i++) {
  const heads = i / 20;
  console.log('@line entropy-of-a-coin', heads, entropy([heads, 1 - heads]));
}
```

## Which hat is the most unsure?
Four words alike are as unsure as four words can be: 2 bits. Here are three other hats of four words. One gives two words a half each. One leans a little more on each word than the next. One gives a single word 0.7.

Which is the least sure, and which the most? Decide before you run it.

![Three hats of four words each: halves, leaning and one](figures/hats.svg)

> **Then.** Put the three names in `ORDER`, the highest entropy first.

```javascript start unsure.js on
const hats = {
  halves: [0.5, 0.5, 0, 0],
  leaning: [0.4, 0.3, 0.2, 0.1],
  one: [0.7, 0.1, 0.1, 0.1],
};

// Decided before the run: the names of the hats, the highest entropy first.
const ORDER = [];

for (const [name, chances] of Object.entries(hats)) {
  console.log(name.padEnd(8), entropy(chances).toFixed(3), 'bits');
}
```
```javascript tests
{
  check('the order you decided', () => ORDER, ['leaning', 'one', 'halves']);
  check('and the entropies agree', () => [...ORDER].sort((a, b) => entropy(hats[b]) - entropy(hats[a])), ORDER);
}
```
```done
The halves are least unsure, at 1 bit: two words are left out entirely, and that rules out the most. A hat that leaves every word some chance stays unsure, even where it leans.
```
```javascript answer
function surprise(p) {
  return -Math.log2(p);
}

function entropy(chances) {
  let sum = 0;
  for (const p of chances) {
    if (p > 0) sum += p * surprise(p);
  }
  return sum;
}

const hats = {
  halves: [0.5, 0.5, 0, 0],
  leaning: [0.4, 0.3, 0.2, 0.1],
  one: [0.7, 0.1, 0.1, 0.1],
};

const ORDER = ['leaning', 'one', 'halves'];
```

## The dial and the entropy
Softmax has a dial for how sharp a hat is: the temperature. Entropy measures how sharp. So turn the dial, and watch the entropy.

Where can the line go? Four words can be no more unsure than all alike, and no less than one of them sure.

> **Then.** Write `entropyAt(scores, t)`: the entropy of the chances at the temperature `t`. The line is the entropy of four words, from cold to hot.

```javascript start dial.js on
function softmax(scores) {
  const largest = Math.max(...scores);
  const raised = scores.map((score) => Math.exp(score - largest));
  let sum = 0;
  for (const one of raised) {
    sum += one;
  }
  return raised.map((one) => one / sum);
}

// The entropy of the chances that these scores give at the temperature t, in bits.
function entropyAt(scores, t) {
  return 0;
}

const scores = [2, 1, 0, -1];
for (let i = 1; i <= 40; i++) {
  const t = i / 10;
  console.log('@line entropy-at-a-temperature', t, entropyAt(scores, t));
}
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  const scores = [2, 1, 0, -1];
  check('at 1', () => rounded(entropyAt(scores, 1)), 1.367);
  check('cold', () => rounded(entropyAt(scores, 0.25)), 0.1343);
  check('hot', () => rounded(entropyAt(scores, 4)), 1.9451);
  check('very cold, nearly 0', () => rounded(entropyAt(scores, 0.01)), 0);
  check('very hot, nearly 2', () => Math.round(entropyAt(scores, 1000) * 100) / 100, 2);
}
```
```done
From 0, one word sure, up towards 2 bits, all alike. Turning the temperature up raises the entropy, and that is all it does: the order of the words stays.
```
```javascript answer
function surprise(p) {
  return -Math.log2(p);
}

function entropy(chances) {
  let sum = 0;
  for (const p of chances) {
    if (p > 0) sum += p * surprise(p);
  }
  return sum;
}

function softmax(scores) {
  const largest = Math.max(...scores);
  const raised = scores.map((score) => Math.exp(score - largest));
  let sum = 0;
  for (const one of raised) {
    sum += one;
  }
  return raised.map((one) => one / sum);
}

function entropyAt(scores, t) {
  return entropy(softmax(scores.map((score) => score / t)));
}
```

# Cross-entropy
## The truth and a belief
Now there are two lists. Words really come with the chances `p`. A model believes they come with `q`.

How surprised is the model on average? A word comes as often as `p` says, and surprises the model as much as `q` says. So multiply the word's chance in `p` by its surprise in `q`, and add up. That is the **cross-entropy**.

Where the model is right, `q` is `p`, and it is the entropy of `p`. Where it is wrong it is more, never less: a wrong belief costs surprise.

So lower cross-entropy means chances nearer the truth. Pushing it down is **training**.

The truth is a coin, 0.7 for heads. The line tries beliefs from 0.05 to 0.95. Where will it be lowest? Decide, then run.

![The truth p and a belief q of the same hat: each word comes as often as p says, and surprises the model as much as q says](figures/cross.svg)

**In practice.** What the cross-entropy has above the entropy of the truth is called the KL divergence. It is also used to teach a small model from a large one: the large model's chances stand in for the truth, and training brings the divergence down.

> **Try it.** Write `surprise` again, then `crossEntropy(p, q)`.

```javascript start cross.js
// You wrote this two labs ago. Write it again.
function surprise(p) {
  return 0;
}

function entropy(chances) {
  let sum = 0;
  for (const p of chances) {
    if (p > 0) sum += p * surprise(p);
  }
  return sum;
}

// The surprise, on average, of a model that believes q when words come with the chances p.
// With the truth 0.7 and 0.3, and the belief 0.5 and 0.5: 0.7 * 1 + 0.3 * 1 = 1
// A word that never comes adds nothing, whatever the model believes of it: leave it out.
function crossEntropy(p, q) {
  return 0;
}

const truth = [0.7, 0.3];
console.log('the entropy of the truth', entropy(truth).toFixed(3));
console.log('believing 0.7 and 0.3   ', crossEntropy(truth, [0.7, 0.3]).toFixed(3));
console.log('believing 0.5 and 0.5   ', crossEntropy(truth, [0.5, 0.5]).toFixed(3));
console.log('believing 0.1 and 0.9   ', crossEntropy(truth, [0.1, 0.9]).toFixed(3));

for (let i = 1; i < 20; i++) {
  const heads = i / 20;
  console.log('@line bits/cross-entropy', heads, crossEntropy(truth, [heads, 1 - heads]));
  console.log('@line bits/entropy-of-the-truth', heads, entropy(truth));
}
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  const hat = [0.5, 0.3, 0.2];
  check('surprise, written again: 1/2, 1/8 and 0.2', () => rounded([0.5, 0.125, 0.2].map(surprise)), [1, 3, 2.3219]);
  check('a model that is right has the entropy of the truth', () => rounded(crossEntropy(hat, hat)), 1.4855);
  check('a coin of 0.7 believed to be fair', () => rounded(crossEntropy([0.7, 0.3], [0.5, 0.5])), 1);
  check('a fair coin believed to be 0.25', () => rounded(crossEntropy([0.5, 0.5], [0.25, 0.75])), 1.2075);
  check('the hat believed the wrong way round', () => rounded(crossEntropy(hat, [0.2, 0.3, 0.5])), 1.8821);
  check('a coin of 0.7 believed to be 0.9', () => rounded(crossEntropy([0.7, 0.3], [0.9, 0.1])), 1.103);
  check('one word sure, and given 1 chance in 8', () => rounded(crossEntropy([0, 1, 0], [0.25, 0.125, 0.625])), 3);
  check('a word that never comes adds nothing, though the model gives it 0 too', () => rounded(crossEntropy([1, 0], [1, 0])), 0);
  check('of the beliefs from 0.05 to 0.95, the lowest is the entropy of the truth', () => {
    let lowest = Infinity;
    for (let i = 1; i < 20; i++) {
      lowest = Math.min(lowest, crossEntropy([0.7, 0.3], [i / 20, 1 - i / 20]));
    }
    return rounded(lowest);
  }, 0.8813);
}
```
```done
The line is lowest at 0.7, where the belief is the truth, and there it touches the entropy. A model cannot do better than be right.
```
```javascript answer
function surprise(p) {
  return -Math.log2(p);
}

function entropy(chances) {
  let sum = 0;
  for (const p of chances) {
    if (p > 0) sum += p * surprise(p);
  }
  return sum;
}

function crossEntropy(p, q) {
  let sum = 0;
  for (let i = 0; i < p.length; i++) {
    if (p[i] > 0) sum += p[i] * surprise(q[i]);
  }
  return sum;
}

const truth = [0.7, 0.3];
console.log('the entropy of the truth', entropy(truth).toFixed(3));
console.log('believing 0.7 and 0.3   ', crossEntropy(truth, [0.7, 0.3]).toFixed(3));
console.log('believing 0.5 and 0.5   ', crossEntropy(truth, [0.5, 0.5]).toFixed(3));
console.log('believing 0.1 and 0.9   ', crossEntropy(truth, [0.1, 0.9]).toFixed(3));

for (let i = 1; i < 20; i++) {
  const heads = i / 20;
  console.log('@line bits/cross-entropy', heads, crossEntropy(truth, [heads, 1 - heads]));
  console.log('@line bits/entropy-of-the-truth', heads, entropy(truth));
}
```

## A belief of 0
This model gives the third word the chance 0, and the third word does come, one time in ten. Its cross-entropy is endless: one word it called impossible outweighs all it got right.

A common mend is to **smooth** the belief, by mixing it with a flat one. A share `a` of all the chance is spread evenly over every word, and the rest goes as the belief said.

> **Then.** Write `smoothed(q, a)`. Put in `BEST` which of 0.01, 0.1, 0.3 and 0.5 gives the lowest cross-entropy here.

```javascript start smooth.js on
const came = [0.6, 0.3, 0.1];
const sure = [0.7, 0.3, 0];

// The belief q, with a share a of all the chance spread evenly over every word.
function smoothed(q, a) {
  return q;
}

for (const a of [0.01, 0.1, 0.3, 0.5]) {
  console.log('smoothed by', a, ':', crossEntropy(came, smoothed(sure, a)).toFixed(4), 'bits');
}

// The share, of the four, that gives the lowest cross-entropy.
const BEST = null;
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('smoothed by 0.1', () => rounded(smoothed([0.7, 0.3, 0], 0.1)), [0.6633, 0.3033, 0.0333]);
  check('smoothed by 0 is as it was', () => rounded(smoothed([0.7, 0.3, 0], 0)), [0.7, 0.3, 0]);
  check('smoothed by 1 is flat', () => rounded(smoothed([1, 0, 0, 0], 1)), [0.25, 0.25, 0.25, 0.25]);
  check('it still adds up to 1', () => rounded(smoothed([0.2, 0.5, 0.3], 0.4).reduce((sum, one) => sum + one, 0)), 1);
  check('the cross-entropy is no longer endless', () => rounded(crossEntropy(came, smoothed(sure, 0.1))), 1.3623);
  check('the best of the four', () => BEST, 0.3);
}
```
```done
0.3 here. Too little, and the rare word still costs much. Too much, and what the model did know is blurred away. The best share depends on how wrong the model is, so it is found by trying.
```
```javascript answer
function surprise(p) {
  return -Math.log2(p);
}

function crossEntropy(p, q) {
  let sum = 0;
  for (let i = 0; i < p.length; i++) {
    if (p[i] > 0) sum += p[i] * surprise(q[i]);
  }
  return sum;
}

const came = [0.6, 0.3, 0.1];
const sure = [0.7, 0.3, 0];

function smoothed(q, a) {
  return q.map((one) => (1 - a) * one + a / q.length);
}

const BEST = 0.3;
```

# The loss of one right answer
## Only the right word counts
In training, the truth is no hat. The text itself says which word came next. That word has chance 1, and every other word 0.

Then the cross-entropy is short. Every word but the right one is multiplied by 0. What is left is the model's surprise at the right word.

That is the **loss** in training code, in two steps:

1. Softmax makes the model's scores into chances.
2. The loss is `-Math.log` of the chance it gave the right word.

`Math.log` is the natural logarithm. It is like `Math.log2`, but counts multiplying by e where that counts doubling. Its unit is the **nat**, and 1 bit is 0.693 nats.

Sure and right costs nearly 0. Sure and wrong costs much.

```diagram
across
title: The loss of one right answer, two ways: through the chances, or straight from the scores
scores[Scores]:::0 --> soft[Softmax]:::1
soft --> chance[The chance of the right word]:::2
chance -- minus its logarithm --> loss(The loss):::3
scores -.-> lse[The log of the sum of e to each, less the right score]:::5
lse -.-> loss
```

**In practice.** In PyTorch, CrossEntropyLoss does both steps itself, so it is to be given scores and not chances. Giving it chances that softmax has already made is easy to miss: no error is shown, but the loss is wrong, and the model usually learns worse.

> **Try it.** Write `loss(scores, right)`, where `right` is the place of the word that came.

```javascript start loss.js
function softmax(scores) {
  const largest = Math.max(...scores);
  const raised = scores.map((score) => Math.exp(score - largest));
  let sum = 0;
  for (const one of raised) {
    sum += one;
  }
  return raised.map((one) => one / sum);
}

// What a model with these scores pays when the word at the place `right` came, in nats.
function loss(scores, right) {
  return 0;
}

console.log('sure and right ', loss([6, 0, 0, 0], 0).toFixed(3));
console.log('unsure         ', loss([0, 0, 0, 0], 0).toFixed(3));
console.log('sure and wrong ', loss([6, 0, 0, 0], 1).toFixed(3));

// The score of the right word goes up from -4 to 6, and the other three stay at 0.
for (let score = -4; score <= 6; score += 0.5) {
  console.log('@line loss', score, loss([score, 0, 0, 0], 0));
}
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('the scores 2, 1, 0 and -1 when the first word came', () => rounded(loss([2, 1, 0, -1], 0)), 0.4402);
  check('and when the last came', () => rounded(loss([2, 1, 0, -1], 3)), 3.4402);
  check('two words alike', () => rounded(loss([0, 0], 1)), 0.6931);
  check('four words alike', () => rounded(loss([0, 0, 0, 0], 2)), 1.3863);
  check('three scores when the likeliest word came', () => rounded(loss([-2, 3, 0.5], 1)), 0.0851);
  check('and when the least likely came', () => rounded(loss([-2, 3, 0.5], 0)), 5.0851);
  check('a very large score, and right', () => rounded(loss([1000, 0], 0)), 0);
}
```
```done
This is the loss a training loop works out for each word, and the line is its curve: steep where the model was wrong, flat where it was right.
```
```javascript answer
function softmax(scores) {
  const largest = Math.max(...scores);
  const raised = scores.map((score) => Math.exp(score - largest));
  let sum = 0;
  for (const one of raised) {
    sum += one;
  }
  return raised.map((one) => one / sum);
}

function loss(scores, right) {
  return -Math.log(softmax(scores)[right]);
}

console.log('sure and right ', loss([6, 0, 0, 0], 0).toFixed(3));
console.log('unsure         ', loss([0, 0, 0, 0], 0).toFixed(3));
console.log('sure and wrong ', loss([6, 0, 0, 0], 1).toFixed(3));

for (let score = -4; score <= 6; score += 0.5) {
  console.log('@line loss', score, loss([score, 0, 0, 0], 0));
}
```

## Without making the chance first
`loss([1000, 0], 1)` gives `Infinity`. The chance rounds to 0 before its logarithm is taken. Yet the loss is no more than 1000: the model was sure by a score of 1000, and wrong.

The logarithm undoes the `Math.exp` inside softmax. So `-Math.log` of the right word's chance is the logarithm of the sum of `Math.exp` of every score, less the right word's score. In that sum, take the largest away first.

> **Then.** Write `stableLoss(scores, right)` that way, with no chance made.

```javascript start stable.js on
// The same loss, worked out without making a chance.
function stableLoss(scores, right) {
  return loss(scores, right);
}

console.log('sure and right:', stableLoss([1000, 0], 0));
console.log('sure and wrong:', stableLoss([1000, 0], 1), ' where loss says', loss([1000, 0], 1));
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('sure by 1000, and wrong', () => rounded(stableLoss([1000, 0], 1)), 1000);
  check('sure by 1000, and right', () => rounded(stableLoss([1000, 0], 0)), 0);
  check('the scores 2, 1, 0 and -1, and the last came', () => rounded(stableLoss([2, 1, 0, -1], 3)), 3.4402);
  check('two words alike', () => rounded(stableLoss([0, 0], 1)), 0.6931);
  check('scores far below 0', () => rounded(stableLoss([-1000, -1001], 1)), 1.3133);
}
```
```done
1000, and not `Infinity`. Training code gives the scores straight to its loss for this, and never makes the chances first.
```
```javascript answer
function softmax(scores) {
  const largest = Math.max(...scores);
  const raised = scores.map((score) => Math.exp(score - largest));
  let sum = 0;
  for (const one of raised) {
    sum += one;
  }
  return raised.map((one) => one / sum);
}

function loss(scores, right) {
  return -Math.log(softmax(scores)[right]);
}

function stableLoss(scores, right) {
  const largest = Math.max(...scores);
  let sum = 0;
  for (const score of scores) {
    sum += Math.exp(score - largest);
  }
  return largest + Math.log(sum) - scores[right];
}
```

# The loss of a text
## Nothing to begin from
Now all of it at once. A small model has a row of scores for each last word: `scores[a][b]` is its score for the word at place `b`, given that the word at place `a` came last.

Its loss on a text is the **mean**, or average, of its loss on each next word: softmax of the row of the last word, then `-Math.log` of the chance of the word that came. The mean and not the sum, so that long and short texts can be compared. It is counted for each word, or each **token**, as the pieces a model reads are called.

Write softmax again, then `lossOf(scores, text)`.

A model whose scores are all 0 knows nothing. What is its loss on a text of these four words? Decide, then run.

**In practice.** In training, the loss is also worked out on text kept apart, which the model does not learn from. Once it stops falling there, training can be ended, even if the loss on the training text still falls. That is called early stopping.

> **Try it.** Write `softmax` and `lossOf`.

```javascript start text.js
const words = ['the', 'cat', 'sat', 'mat'];
// A text, as the places of its words: the cat sat the mat sat the cat sat
const text = [0, 1, 2, 0, 3, 2, 0, 1, 2];

// A model that knows nothing, and one that has learned from texts like this one.
const blank = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
const taught = [[-2, 2, -2, 1], [-2, -2, 3, -2], [3, -2, -2, -2], [-2, -2, 3, -2]];

function softmax(scores) {
}

// The first word has nothing before it: a text of 9 words has 8 next words.
function lossOf(scores, text) {
}

// A second text, which the model that has learned finds unlikely: sat cat the
const odd = [2, 1, 0];
const said = (loss) => (typeof loss === 'number' ? loss.toFixed(3) : 'nothing yet');
console.log('the text:    knows nothing', said(lossOf(blank, text)));
console.log('the text:    has learned  ', said(lossOf(taught, text)));
console.log('sat cat the: knows nothing', said(lossOf(blank, odd)));
console.log('sat cat the: has learned  ', said(lossOf(taught, odd)));
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('softmax of 2, 1, 0 and -1', () => rounded(softmax([2, 1, 0, -1])), [0.6439, 0.2369, 0.0871, 0.0321]);
  check('softmax of large scores', () => rounded(softmax([1002, 1001, 1000])), [0.6652, 0.2447, 0.09]);
  check('softmax where the largest stands in the middle', () => rounded(softmax([0, 1000, 1])), [0, 1, 0]);
  check('a model that knows nothing pays log 4 for each word', () => rounded(lossOf(blank, text)), 1.3863);
  check('and the same on a shorter text: it is the mean, not the sum', () => rounded(lossOf(blank, [0, 1, 2])), 1.3863);
  check('the model that has learned, on the text', () => rounded(lossOf(taught, text)), 0.2649);
  check('on two words: cat, given that the came last', () => rounded(lossOf(taught, [0, 1])), 0.3397);
  check('on a text it finds unlikely: sat cat the', () => rounded(lossOf(taught, [2, 1, 0])), 5.02);
}
```
```done
This is the number a training loop prints: the mean loss for each token, in nats. Knowing nothing about four words costs log 4, which is 1.386, on any text. The model that has learned pays less only on text like what it learned from: 0.265 on the text it predicts well, and 5.020 on `sat cat the`, far more than knowing nothing. And e to the power of this loss is the **perplexity**: 4 for a model that knows nothing of four words.
```
```javascript answer
const words = ['the', 'cat', 'sat', 'mat'];
const text = [0, 1, 2, 0, 3, 2, 0, 1, 2];

const blank = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
const taught = [[-2, 2, -2, 1], [-2, -2, 3, -2], [3, -2, -2, -2], [-2, -2, 3, -2]];

function softmax(scores) {
  const largest = Math.max(...scores);
  const raised = scores.map((score) => Math.exp(score - largest));
  let sum = 0;
  for (const one of raised) {
    sum += one;
  }
  return raised.map((one) => one / sum);
}

function lossOf(scores, text) {
  let sum = 0;
  for (let i = 0; i + 1 < text.length; i++) {
    sum += -Math.log(softmax(scores[text[i]])[text[i + 1]]);
  }
  return sum / (text.length - 1);
}

const odd = [2, 1, 0];
const said = (loss) => (typeof loss === 'number' ? loss.toFixed(3) : 'nothing yet');
console.log('the text:    knows nothing', said(lossOf(blank, text)));
console.log('the text:    has learned  ', said(lossOf(taught, text)));
console.log('sat cat the: knows nothing', said(lossOf(blank, odd)));
console.log('sat cat the: has learned  ', said(lossOf(taught, odd)));
```

## A model made of counts
Earlier in this course, a hat was made for each last word by counting. Make the counts into scores, the logarithm of each, and softmax gives those hats back. So the counts are a model.

On the text it was counted from, can any model do better? Decide, then run: will its loss be above the taught model's 0.265, or below?

> **Then.** Write `counted(text)`: a row of scores for each last word, the logarithm of each count. A count of 0 gives `-Infinity`.

```javascript start counted.js on
// A row of scores for each last word: Math.log of how often each word came after it in the text.
function counted(text) {
  return blank;
}

const fromCounts = counted(text);
console.log('the text:    from its counts', said(lossOf(fromCounts, text)));
console.log('sat cat the: from its counts', said(lossOf(fromCounts, odd)));
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('the row of the', () => rounded(counted(text)[0]), ['-Infinity', 0.6931, '-Infinity', 0]);
  check('the row of sat', () => rounded(counted(text)[2]), [0.6931, '-Infinity', '-Infinity', '-Infinity']);
  check('its loss on the text it counted', () => rounded(lossOf(counted(text), text)), 0.2387);
  check('below the taught model', () => lossOf(counted(text), text) < lossOf(taught, text));
  check('on a text it never saw', () => lossOf(counted(text), odd), Infinity);
}
```
```done
0.239, below the taught model: on the text it counted, counting is as good as a model of one last word gets. On `sat cat the` its loss is endless, since it never saw `cat` after `sat`. The best model for what it learned from can be the worst for anything else. That is called overfitting.
```
```javascript answer
const words = ['the', 'cat', 'sat', 'mat'];
const text = [0, 1, 2, 0, 3, 2, 0, 1, 2];

const blank = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
const taught = [[-2, 2, -2, 1], [-2, -2, 3, -2], [3, -2, -2, -2], [-2, -2, 3, -2]];

function softmax(scores) {
  const largest = Math.max(...scores);
  const raised = scores.map((score) => Math.exp(score - largest));
  let sum = 0;
  for (const one of raised) {
    sum += one;
  }
  return raised.map((one) => one / sum);
}

function lossOf(scores, text) {
  let sum = 0;
  for (let i = 0; i + 1 < text.length; i++) {
    sum += -Math.log(softmax(scores[text[i]])[text[i + 1]]);
  }
  return sum / (text.length - 1);
}

const odd = [2, 1, 0];
const said = (loss) => (typeof loss === 'number' ? loss.toFixed(3) : 'nothing yet');

function counted(text) {
  const counts = words.map(() => words.map(() => 0));
  for (let i = 0; i + 1 < text.length; i++) {
    counts[text[i]][text[i + 1]] += 1;
  }
  return counts.map((row) => row.map((one) => Math.log(one)));
}
```

## Learning the scores
A model is not given its scores: it finds them, by moving each a little against the slope of its loss, again and again. Play it, and watch the loss come down towards the model made of counts.

```sim
// The small model of four words learns from the text the cat sat the mat sat the cat sat, starting from scores of 0.
// Each step moves every score a little against the slope of the loss. Watch the loss fall from log 4, about 1.386, towards
// the dashed floor of 0.239, which no model of one last word can go below on this text.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'rate', kind: 'number', default: 2, range: [0.25, 8, 0.25], says: 'How far each step moves the scores' }],
        measures: [{ name: 'loss' }],
      },
      init: (params) => ({ rate: params.rate, scores: [0, 1, 2, 3].map(() => [0, 0, 0, 0]), path: [] }),
      step(state) {
        const text = [0, 1, 2, 0, 3, 2, 0, 1, 2];
        const softmax = (row) => {
          const top = Math.max(...row);
          const raised = row.map((s) => Math.exp(s - top));
          const sum = raised.reduce((a, b) => a + b, 0);
          return raised.map((r) => r / sum);
        };
        const slopes = state.scores.map((row) => row.map(() => 0));
        let loss = 0;
        for (let i = 0; i + 1 < text.length; i += 1) {
          const chances = softmax(state.scores[text[i]]);
          loss -= Math.log(chances[text[i + 1]]);
          chances.forEach((p, b) => (slopes[text[i]][b] += (p - (b === text[i + 1] ? 1 : 0)) / (text.length - 1)));
        }
        const scores = state.scores.map((row, a) => row.map((s, b) => s - state.rate * slopes[a][b]));
        return { ...state, scores, path: [...state.path, loss / (text.length - 1)].slice(-300) };
      },
      measures: (state) => ({ loss: state.path.length ? state.path[state.path.length - 1] : Math.log(4) }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const left = 40;
        const right = view.width - 16;
        const top = 20;
        const bottom = view.height - 40;
        const y = (v) => bottom - (v / 1.5) * (bottom - top);
        c.strokeStyle = view.look.faint;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(left, top);
        c.lineTo(left, bottom);
        c.lineTo(right, bottom);
        c.stroke();
        c.setLineDash([6, 5]);
        c.strokeStyle = view.look.tints.green;
        c.beginPath();
        c.moveTo(left, y(0.2387));
        c.lineTo(right, y(0.2387));
        c.stroke();
        c.setLineDash([]);
        c.strokeStyle = view.look.accent;
        c.lineWidth = 2;
        c.beginPath();
        state.path.forEach((v, at) => {
          const x = left + ((right - left) * at) / 299;
          if (at === 0) c.moveTo(x, y(v));
          else c.lineTo(x, y(v));
        });
        c.stroke();
        const now = state.path.length ? state.path[state.path.length - 1] : Math.log(4);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`step ${state.path.length}: loss ${now.toFixed(3)} nats a token; the floor is 0.239`, 12, view.height - 14);
      },
      says: (state) => `After ${state.path.length} steps of learning.`,
    },
  },
  { title: 'A model learning its scores', steps: 300, rate: 20, charts: ['loss'] },
);
```
