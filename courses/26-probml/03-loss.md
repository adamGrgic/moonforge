workspace: probml | Probability for ML
project: probml3 | 3 · Surprise and loss

# How surprising was that?
A model gave `sat` a chance of 0.2, and `sat` came. How surprised should the model be? More than if it had said 0.9.

**Surprise** puts a number on it: count how often 1 must be halved to get down to the chance.

- Chance 1: no halving. Surprise 0, for what was sure.
- Chance 1/2: one halving. That much surprise is called 1 **bit**.
- Chance 1/8: three halvings, so 3 bits.

`Math.log2` does the counting. It says how many doublings make a number from 1: 3 for 8, and -1 for 1/2, since a halving is a doubling undone. So the surprise is `-Math.log2(p)`, and that works for the chances in between too.

For two draws in a row the chances multiply, and the surprises add.

The line is the surprise at chances from 0.05 to 1.

> **Try it.** Write `surprise(p)`.

```javascript start surprise.js
// How surprising it is that something with the chance p came, in bits.
function surprise(p) {
  return 0;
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
```javascript tests
{
  const shown = (one) => (Array.isArray(one) ? `[${one.map(shown).join(', ')}]`
    : typeof one === 'number' ? String(Number(one.toFixed(4))) : JSON.stringify(one));
  const same = (got, want) => (Array.isArray(want)
    ? Array.isArray(got) && got.length === want.length && want.every((one, at) => same(got[at], one))
    : typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) <= 0.0005 : got === want);
  const check = (says, work, want = true) => {
    try {
      const got = work();
      const right = typeof want === 'function' ? want(got) : same(got, want);
      const should = typeof want === 'function' ? '' : `, and should give ${shown(want)}`;
      console.log(right ? `@ok ${says}` : `@no ${says}. It gave ${shown(got)}${should}`);
    } catch (wrong) {
      console.log(`@no ${says}: ${wrong}`.replace(/\s+/g, ' ').slice(0, 400));
    }
  };
  check('what was sure is no surprise', () => surprise(1), 0);
  check('a chance of 1/2 is 1 bit', () => surprise(0.5), 1);
  check('a chance of 1/8 is 3 bits', () => surprise(0.125), 3);
  check('a chance of 0.2', () => surprise(0.2), 2.3219);
  check('a chance of 0.9', () => surprise(0.9), 0.152);
  check('for two draws the surprises add', () => surprise(0.5 * 0.2) - surprise(0.5) - surprise(0.2), 0);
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

Take the average. A word's surprise counts as often as the word comes, so multiply it by the word's chance, and add these up for all the words. That is the **entropy** of the hat, in bits.

- A coin, 0.5 and 0.5: 1 bit.
- Four words alike: 2 bits. Nothing can be guessed.
- One word sure: 0 bits. Nothing is left to find out.

Flat chances have a high entropy and sharp ones a low one. It says how unsure a model is.

A word with chance 0 never comes, so it adds nothing. Leave it out: the computer cannot multiply 0 by its endless surprise.

The line is the entropy of a coin, for each chance of heads from 0 to 1.

> **Try it.** Write `entropy(chances)`.

```javascript start entropy.js
function surprise(p) {
  return -Math.log2(p);
}

// The surprise that a draw with these chances brings on average, in bits.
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
  const shown = (one) => (Array.isArray(one) ? `[${one.map(shown).join(', ')}]`
    : typeof one === 'number' ? String(Number(one.toFixed(4))) : JSON.stringify(one));
  const same = (got, want) => (Array.isArray(want)
    ? Array.isArray(got) && got.length === want.length && want.every((one, at) => same(got[at], one))
    : typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) <= 0.0005 : got === want);
  const check = (says, work, want = true) => {
    try {
      const got = work();
      const right = typeof want === 'function' ? want(got) : same(got, want);
      const should = typeof want === 'function' ? '' : `, and should give ${shown(want)}`;
      console.log(right ? `@ok ${says}` : `@no ${says}. It gave ${shown(got)}${should}`);
    } catch (wrong) {
      console.log(`@no ${says}: ${wrong}`.replace(/\s+/g, ' ').slice(0, 400));
    }
  };
  check('a coin is 1 bit', () => entropy([0.5, 0.5]), 1);
  check('four words alike are 2 bits', () => entropy([0.25, 0.25, 0.25, 0.25]), 2);
  check('the hat of 0.5, 0.3 and 0.2', () => entropy([0.5, 0.3, 0.2]), 1.4855);
  check('a coin that lands heads 9 times in 10', () => entropy([0.9, 0.1]), 0.469);
  check('a half and two quarters', () => entropy([0.5, 0.25, 0.25]), 1.5);
  check('one word sure is 0 bits', () => entropy([1, 0, 0]), 0);
  check('a word that never comes adds nothing', () => entropy([0.5, 0, 0.5]), 1);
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
Now there are two lists of chances. Words really come with the chances `p`. A model believes they come with `q`.

How surprised is the model on average? A word comes as often as `p` says, and surprises the model as much as `q` says. So multiply the word's chance in `p` by its surprise in `q`, and add up. That is the **cross-entropy**.

Where the model is right, `q` is `p`, and it is the entropy of `p`. Where the model is wrong it is more, never less: a wrong belief costs surprise.

So a lower cross-entropy means chances nearer the truth. A model learns by pushing it down: that is **training**.

The truth is a coin with 0.7 for heads. The line tries beliefs from 0.05 to 0.95.

> **Try it.** Write `crossEntropy(p, q)`, and see where the line is lowest.

```javascript start cross.js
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

// The surprise, on average, of a model that believes q when words come with the chances p.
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
  const shown = (one) => (Array.isArray(one) ? `[${one.map(shown).join(', ')}]`
    : typeof one === 'number' ? String(Number(one.toFixed(4))) : JSON.stringify(one));
  const same = (got, want) => (Array.isArray(want)
    ? Array.isArray(got) && got.length === want.length && want.every((one, at) => same(got[at], one))
    : typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) <= 0.0005 : got === want);
  const check = (says, work, want = true) => {
    try {
      const got = work();
      const right = typeof want === 'function' ? want(got) : same(got, want);
      const should = typeof want === 'function' ? '' : `, and should give ${shown(want)}`;
      console.log(right ? `@ok ${says}` : `@no ${says}. It gave ${shown(got)}${should}`);
    } catch (wrong) {
      console.log(`@no ${says}: ${wrong}`.replace(/\s+/g, ' ').slice(0, 400));
    }
  };
  const hat = [0.5, 0.3, 0.2];
  check('a model that is right has the entropy of the truth', () => crossEntropy(hat, hat), 1.4855);
  check('a coin of 0.7 believed to be fair', () => crossEntropy([0.7, 0.3], [0.5, 0.5]), 1);
  check('a fair coin believed to be 0.25', () => crossEntropy([0.5, 0.5], [0.25, 0.75]), 1.2075);
  check('the hat believed the wrong way round', () => crossEntropy(hat, [0.2, 0.3, 0.5]), 1.8821);
  check('a coin of 0.7 believed to be 0.9', () => crossEntropy([0.7, 0.3], [0.9, 0.1]), 1.103);
  check('one word sure, and given 1 chance in 8', () => crossEntropy([0, 1, 0], [0.25, 0.125, 0.625]), 3);
  check('of the beliefs from 0.05 to 0.95, the lowest is the entropy of the truth', () => {
    let lowest = Infinity;
    for (let i = 1; i < 20; i++) {
      lowest = Math.min(lowest, crossEntropy([0.7, 0.3], [i / 20, 1 - i / 20]));
    }
    return lowest;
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

`Math.log` is like `Math.log2`, but counts multiplying by 2.718 where that counts doubling. Training code uses it by habit. Its numbers are 0.693 times as large, and say the same.

Sure and right costs nearly 0. Sure and wrong costs much. Training moves the scores so that the loss falls.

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

// What a model with these scores pays when the word at the place `right` came.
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
  const shown = (one) => (Array.isArray(one) ? `[${one.map(shown).join(', ')}]`
    : typeof one === 'number' ? String(Number(one.toFixed(4))) : JSON.stringify(one));
  const same = (got, want) => (Array.isArray(want)
    ? Array.isArray(got) && got.length === want.length && want.every((one, at) => same(got[at], one))
    : typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) <= 0.0005 : got === want);
  const check = (says, work, want = true) => {
    try {
      const got = work();
      const right = typeof want === 'function' ? want(got) : same(got, want);
      const should = typeof want === 'function' ? '' : `, and should give ${shown(want)}`;
      console.log(right ? `@ok ${says}` : `@no ${says}. It gave ${shown(got)}${should}`);
    } catch (wrong) {
      console.log(`@no ${says}: ${wrong}`.replace(/\s+/g, ' ').slice(0, 400));
    }
  };
  check('the scores 2, 1, 0 and -1 when the first word came', () => loss([2, 1, 0, -1], 0), 0.4402);
  check('and when the last came', () => loss([2, 1, 0, -1], 3), 3.4402);
  check('two words alike', () => loss([0, 0], 1), 0.6931);
  check('four words alike', () => loss([0, 0, 0, 0], 2), 1.3863);
  check('three scores when the likeliest word came', () => loss([-2, 3, 0.5], 1), 0.0851);
  check('and when the least likely came', () => loss([-2, 3, 0.5], 0), 5.0851);
  check('a very large score, and right', () => loss([1000, 0], 0), 0);
}
```
```done
Training does this for word after word, and moves the scores a little each time: that is a training loop. The number it prints is this loss, averaged over the words.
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
