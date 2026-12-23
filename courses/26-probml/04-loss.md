workspace: probml | Probability for ML
project: probml4 | 4 · Surprise and loss
joins: prob | Probability and statistics

# How surprising was that?
A model gave `sat` a chance of 0.2, and `sat` came. How surprised should the model be? More than if it had said 0.9.

**Surprise** puts a number on it: count how often 1 must be halved to get down to the chance.

- Chance 1: no halving. Surprise 0, for what was sure.
- Chance 1/2: one halving. That is 1 **bit** of surprise.
- Chance 1/8: three halvings, 3 bits.

`Math.log2` does the counting. It says how many doublings make a number from 1: 3 for 8, and -1 for 1/2, since a halving is a doubling undone. So the surprise is `-Math.log2(p)`, for the chances in between too.

The chance of two words in a row is the first's chance times the second's given the first. So their surprises add.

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

# Entropy
Surprise is for one word that came. How surprising is a whole hat, before anything is drawn?

Take the average. A word's surprise counts as often as the word comes, so multiply it by the word's chance, and add these up. Such an average is an **expected value**. This one is the **entropy** of the hat, in bits.

- A coin, 0.5 and 0.5: 1 bit.
- Four words alike: 2 bits. No word is a better guess than another.
- One word sure: 0 bits. Nothing is left to learn.

Flat chances have a high entropy and sharp ones a low one. It says how unsure a model is.

A word with chance 0 never comes, so it adds nothing. Leave it out: the computer cannot multiply 0 by its endless surprise.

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
Flat chances, high entropy: the model is unsure. A high temperature raises it, and a low one brings it down.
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

# Cross-entropy
Now there are two lists. Words really come with the chances `p`. A model believes they come with `q`.

How surprised is the model on average? A word comes as often as `p` says, and surprises the model as much as `q` says. So multiply the word's chance in `p` by its surprise in `q`, and add up. That is the **cross-entropy**.

Where the model is right, `q` is `p`, and it is the entropy of `p`. Where it is wrong it is more, never less: a wrong belief costs surprise.

So lower cross-entropy means chances nearer the truth. A model learns by pushing it down: that is **training**.

The truth is a coin, 0.7 for heads. The line tries beliefs from 0.05 to 0.95. Where will it be lowest? Decide, then run.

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

# The loss of one right answer
In training, the truth is no hat. The text itself says which word came next. That word has chance 1, and every other word 0.

Then the cross-entropy is short. Every word but the right one is multiplied by 0. What is left is the model's surprise at the right word.

That is the **loss** in training code, in two steps:

1. Softmax makes the model's scores into chances.
2. The loss is `-Math.log` of the chance it gave the right word.

`Math.log` is the natural logarithm. It is like `Math.log2`, but counts multiplying by e where that counts doubling. Its unit is the **nat**, and 1 bit is 0.693 nats.

Sure and right costs nearly 0. Sure and wrong costs much. Training changes the model so that its loss comes down.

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
This is the loss a training loop works out for each word. One thing it does otherwise: here `loss([1000, 0], 1)` is `Infinity`, since that chance rounds to 0, and real code works the logarithm out without making the chance first.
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

# The loss of a text
Now all of it at once. A small model has a row of scores for each last word: `scores[a][b]` is its score for the word at place `b`, given that the word at place `a` came last.

Its loss on a text is the **mean**, or average, of its loss on each next word: softmax of the row of the last word, then `-Math.log` of the chance of the word that came. The mean and not the sum, so that long and short texts can be compared. It is counted for each word, or each **token**, as the pieces a model reads are called.

Nothing is written for you here. Write softmax again, then `lossOf(scores, text)`.

A model whose scores are all 0 knows nothing. What is its loss on a text of these four words? Decide, then run.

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
