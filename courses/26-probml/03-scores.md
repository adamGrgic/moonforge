workspace: probml | Probability for ML
project: probml3 | 3 · From scores to chances
joins: prob | Probability and statistics

# Softmax
A model does not give chances. It gives each word a **score**: any number, below 0 as well. A higher score means a likelier word. Scores are also called logits.

Chances are never below 0, and add up to 1. Would dividing each score by their sum do? The program does that now. Decide, then run, and look at `mat`.

**Softmax** does it in two steps:

1. Put each score through `Math.exp`. It gives a number above 0 for any score, and a larger one for a larger score: each 1 more of score makes it 2.718 times as large. That number is called **e**.
2. Divide each of these by their sum. Now they add up to 1.

The order stays. The highest score gets the highest chance.

> **Try it.** Write `softmax(scores)` in these two steps. `the` should get 0.644.

```javascript start softmax.js
const words = ['the', 'cat', 'sat', 'mat'];
const scores = [2, 1, 0, -1];

// Chances from scores: none below 0, and adding up to 1.
function softmax(scores) {
  let sum = 0;
  for (const score of scores) {
    sum += score;
  }
  return scores.map((score) => score / sum);
}

const chances = softmax(scores);
let all = 0;
for (let i = 0; i < words.length; i++) {
  console.log(words[i], 'score', scores[i], 'chance', chances[i].toFixed(3));
  all += chances[i];
}
console.log('they add up to', all.toFixed(3));
console.log('@bars chances-of-the-cat-sat-mat', JSON.stringify(chances));
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('the scores 2, 1, 0 and -1', () => rounded(softmax([2, 1, 0, -1])), [0.6439, 0.2369, 0.0871, 0.0321]);
  check('equal scores get equal chances', () => rounded(softmax([3, 3])), [0.5, 0.5]);
  check('scores below 0 get chances too', () => rounded(softmax([-3, 1.5, 0.2])), [0.0087, 0.779, 0.2123]);
  check('five chances add up to 1', () => softmax([0.3, -2, 4, 1, 1]).reduce((sum, one) => sum + one, 0), 1);
  check('no chance is 0 or below', () => softmax([-5, 0, 5]).every((one) => one > 0));
}
```
```done
This is the last step of nearly every model that chooses: scores in, chances out. The next word is then drawn from them, as from the hat.
```
```javascript answer
const words = ['the', 'cat', 'sat', 'mat'];
const scores = [2, 1, 0, -1];

function softmax(scores) {
  const raised = scores.map((score) => Math.exp(score));
  let sum = 0;
  for (const one of raised) {
    sum += one;
  }
  return raised.map((one) => one / sum);
}

const chances = softmax(scores);
let all = 0;
for (let i = 0; i < words.length; i++) {
  console.log(words[i], 'score', scores[i], 'chance', chances[i].toFixed(3));
  all += chances[i];
}
console.log('they add up to', all.toFixed(3));
console.log('@bars chances-of-the-cat-sat-mat', JSON.stringify(chances));
```

# Sharper and flatter
Softmax has one dial. Divide every score by the same number before softmax: the **temperature**, a number above 0.

- Below 1, the scores move apart. That favours the higher scores: the top word takes more of the chance, and the chances are **sharper**. A model then says the likeliest thing more often.
- Above 1, the scores move together, and the chances are **flatter**. Rare words are drawn more often: more variety, and more that makes no sense.
- At 1, nothing changes.

The order of the words never changes, only how far apart they are.

The lines are each word's chance at temperatures from 0.25 to 4. They are level now, because the temperature is not used yet.

> **Try it.** Write `withTemperature(scores, t)`: softmax of every score divided by `t`.

```javascript start temperature.js
const words = ['the', 'cat', 'sat', 'mat'];
const scores = [2, 1, 0, -1];

function softmax(scores) {
  const raised = scores.map((score) => Math.exp(score));
  let sum = 0;
  for (const one of raised) {
    sum += one;
  }
  return raised.map((one) => one / sum);
}

// The chances at the temperature t.
function withTemperature(scores, t) {
  return softmax(scores);
}

for (const t of [0.25, 0.5, 1, 2, 4]) {
  const chances = withTemperature(scores, t);
  console.log('temperature', t, ':', chances.map((chance) => chance.toFixed(3)).join('  '));
  for (let i = 0; i < words.length; i++) {
    console.log(`@line chance/${words[i]}`, t, chances[i]);
  }
}
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  const scores = [2, 1, 0, -1];
  check('at 1 nothing changes', () => rounded(withTemperature(scores, 1)), [0.6439, 0.2369, 0.0871, 0.0321]);
  check('at 0.5 the chances are sharper', () => rounded(withTemperature(scores, 0.5)), [0.865, 0.1171, 0.0158, 0.0021]);
  check('at 2 they are flatter', () => rounded(withTemperature(scores, 2)), [0.4551, 0.276, 0.1674, 0.1015]);
  check('two other scores at 3', () => rounded(withTemperature([3, 0], 3)), [0.7311, 0.2689]);
  check('and at 0.5', () => rounded(withTemperature([3, 0], 0.5)), [0.9975, 0.0025]);
  check('the scores are left as they were', () => {
    const kept = [3, 0];
    withTemperature(kept, 2);
    return kept;
  }, [3, 0]);
}
```
```done
This is the temperature a chat model is set to. At 0.25 the top word here has 98 chances in 100. At 4 it has 35, and the last word 17. There is a second way to the same numbers, which Talking to a model takes: raise each chance to the power 1 / t, and divide by their sum again.
```
```javascript answer
const words = ['the', 'cat', 'sat', 'mat'];
const scores = [2, 1, 0, -1];

function softmax(scores) {
  const raised = scores.map((score) => Math.exp(score));
  let sum = 0;
  for (const one of raised) {
    sum += one;
  }
  return raised.map((one) => one / sum);
}

function withTemperature(scores, t) {
  return softmax(scores.map((score) => score / t));
}

for (const t of [0.25, 0.5, 1, 2, 4]) {
  const chances = withTemperature(scores, t);
  console.log('temperature', t, ':', chances.map((chance) => chance.toFixed(3)).join('  '));
  for (let i = 0; i < words.length; i++) {
    console.log(`@line chance/${words[i]}`, t, chances[i]);
  }
}
```

# Take the largest away first
Softmax only looks at how far apart the scores are. Take the same number away from every score, and the chances stay as they were. So 1002, 1001 and 1000 ought to give what 2, 1 and 0 give. Do they? Decide, then run.

`Math.exp(1000)` is too large for the computer to hold: it gives `Infinity`. Softmax then divides `Infinity` by `Infinity`, and the answer is `NaN`, which means not a number. One `NaN` spoils everything worked out from it. And scores do get large, most of all when divided by a small temperature.

The way out: take the **largest** score away from all of them first. Then the largest is 0 and the rest are below 0, so `Math.exp` gives numbers from 0 to 1. Nothing grows too large.

> **Try it.** Change `softmax` so that it takes the largest score away first. `Math.max(...scores)` finds it.

```javascript start largest.js
function softmax(scores) {
  const raised = scores.map((score) => Math.exp(score));
  let sum = 0;
  for (const one of raised) {
    sum += one;
  }
  return raised.map((one) => one / sum);
}

const said = (chances) => chances.map((chance) => chance.toFixed(3)).join('  ');
console.log('2, 1, 0           ', said(softmax([2, 1, 0])));
console.log('1002, 1001, 1000  ', said(softmax([1002, 1001, 1000])));
console.log('-1000, -1001      ', said(softmax([-1000, -1001])));
console.log('Math.exp(1000) is', Math.exp(1000), 'and Math.exp(-1000) is', Math.exp(-1000));
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('small scores as before', () => rounded(softmax([2, 1, 0])), [0.6652, 0.2447, 0.09]);
  check('four of them too', () => rounded(softmax([2, 1, 0, -1])), [0.6439, 0.2369, 0.0871, 0.0321]);
  check('1002, 1001 and 1000 give what 2, 1 and 0 give', () => rounded(softmax([1002, 1001, 1000])), [0.6652, 0.2447, 0.09]);
  check('scores far below 0', () => rounded(softmax([-1000, -1001])), [0.7311, 0.2689]);
  check('one score far above the other', () => rounded(softmax([0, 800])), [0, 1]);
  check('the largest of three stands last', () => rounded(softmax([0, 1, 1000])), [0, 0, 1]);
  check('the largest of three stands first', () => rounded(softmax([1000, 1, 0])), [1, 0, 0]);
  check('the largest of four stands third', () => rounded(softmax([5, -3, 900, 899])), [0, 0, 0.7311, 0.2689]);
  check('the scores are left as they were', () => {
    const scores = [5, 3];
    softmax(scores);
    return scores;
  }, [5, 3]);
}
```
```done
Taking the largest score away is the common way to keep softmax from growing too large. When a model's numbers turn to NaN, one that did is the first thing to look for.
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

const said = (chances) => chances.map((chance) => chance.toFixed(3)).join('  ');
console.log('2, 1, 0           ', said(softmax([2, 1, 0])));
console.log('1002, 1001, 1000  ', said(softmax([1002, 1001, 1000])));
console.log('-1000, -1001      ', said(softmax([-1000, -1001])));
console.log('Math.exp(1000) is', Math.exp(1000), 'and Math.exp(-1000) is', Math.exp(-1000));
```

# Draw the next word
This is what a model does each time it writes a word: scores, a temperature, chances, and one number that falls on them.

Nothing is written for you here but `random()`. Write softmax again, and the rest:

- `chancesAt(scores, t)`: softmax of the scores divided by the temperature `t`. Take the largest away first: the tests bring large scores and small temperatures.
- `draw(scores, t, u)`: the place of the word that `u` falls on, with those chances.

The program then draws a thousand words at each of three temperatures, and counts them. At which will `the` be drawn most often? Decide, then run.

> **Try it.** Write `chancesAt` and `draw`.

```javascript start draw.js
const words = ['the', 'cat', 'sat', 'mat'];
const scores = [2, 1, 0, -1];

let seed = 1;
function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

function chancesAt(scores, t) {
}

function draw(scores, t, u) {
}

for (const t of [0.25, 1, 4]) {
  const counts = [0, 0, 0, 0];
  for (let n = 0; n < 1000; n++) {
    counts[draw(scores, t, random())] += 1;
  }
  console.log('temperature', t, ':', counts.join('  '));
  console.log(`@bars draws-at-temperature-${t}`, JSON.stringify(counts));
}
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  const scores = [2, 1, 0, -1];
  check('the chances at 1', () => rounded(chancesAt(scores, 1)), [0.6439, 0.2369, 0.0871, 0.0321]);
  check('sharper at 0.5', () => rounded(chancesAt(scores, 0.5)), [0.865, 0.1171, 0.0158, 0.0021]);
  check('flatter at 2', () => rounded(chancesAt(scores, 2)), [0.4551, 0.276, 0.1674, 0.1015]);
  check('large scores', () => rounded(chancesAt([1002, 1001, 1000], 1)), [0.6652, 0.2447, 0.09]);
  check('a small temperature', () => rounded(chancesAt([10, 0], 0.01)), [1, 0]);
  check('the largest of three stands last', () => rounded(chancesAt([0, 1, 1000], 1)), [0, 0, 1]);
  check('the largest of three stands first', () => rounded(chancesAt([1000, 1, 0], 1)), [1, 0, 0]);
  check('at 1, four numbers fall on four words', () => [0.1, 0.7, 0.9, 0.99].map((u) => draw(scores, 1, u)), [0, 1, 2, 3]);
  check('at 0.25, the same four nearly all fall on the first', () => [0.1, 0.7, 0.9, 0.99].map((u) => draw(scores, 0.25, u)), [0, 0, 0, 1]);
  check('at 4, they spread out', () => [0.1, 0.4, 0.7, 0.9].map((u) => draw(scores, 4, u)), [0, 1, 2, 3]);
  check('a word with the chance 0 is never drawn, not by the number 0 either', () => draw([0, 1000], 1, 0), 1);
  check('a number where one piece ends and the next begins is the next one\'s', () => draw([0, 0], 1, 0.5), 1);
  check('large scores can be drawn from too', () => [0.5, 0.7, 0.95].map((u) => draw([1002, 1001, 1000], 1, u)), [0, 1, 2]);
}
```
```done
Scores, temperature, softmax, and a draw: this is the whole of how a model writes its next word. The lowest temperature drew `the` most often.
```
```javascript answer
const words = ['the', 'cat', 'sat', 'mat'];
const scores = [2, 1, 0, -1];

let seed = 1;
function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

function chancesAt(scores, t) {
  const cooled = scores.map((score) => score / t);
  const largest = Math.max(...cooled);
  const raised = cooled.map((score) => Math.exp(score - largest));
  let sum = 0;
  for (const one of raised) {
    sum += one;
  }
  return raised.map((one) => one / sum);
}

function draw(scores, t, u) {
  const chances = chancesAt(scores, t);
  for (let i = 0; i < chances.length; i++) {
    u -= chances[i];
    if (u < 0) return i;
  }
  return chances.length - 1;
}

for (const t of [0.25, 1, 4]) {
  const counts = [0, 0, 0, 0];
  for (let n = 0; n < 1000; n++) {
    counts[draw(scores, t, random())] += 1;
  }
  console.log('temperature', t, ':', counts.join('  '));
  console.log(`@bars draws-at-temperature-${t}`, JSON.stringify(counts));
}
```
