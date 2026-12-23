workspace: probml | Probability for ML
project: probml2 | 2 · From scores to chances

# Softmax
A model does not give chances. It gives each word a **score**: any number, below 0 as well. A higher score means a likelier word. Scores are also called logits.

Chances must be above 0 and add up to 1. Dividing each score by their sum is not enough: run it, and `mat` has a chance below 0.

**Softmax** does it in two steps:

1. Put each score through `Math.exp`. It gives a number above 0 for any score, and a larger one for a larger score: each 1 more of score makes it 2.718 times as large.
2. Divide each of these by their sum. Now they add up to 1.

The order stays. The highest score gets the highest chance.

> **Try it.** Write `softmax(scores)` in these two steps. `the` should get 0.644.

```javascript start softmax.js
const words = ['the', 'cat', 'sat', 'mat'];
const scores = [2, 1, 0, -1];

// Chances from scores: all above 0, and adding up to 1.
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
  check('the scores 2, 1, 0 and -1', () => softmax([2, 1, 0, -1]), [0.6439, 0.2369, 0.0871, 0.0321]);
  check('equal scores get equal chances', () => softmax([3, 3]), [0.5, 0.5]);
  check('scores below 0 get chances too', () => softmax([-3, 1.5, 0.2]), [0.0087, 0.779, 0.2123]);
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
Softmax has one dial. Divide every score by the same number before softmax: the **temperature**.

- Below 1, the scores move apart. The top word takes nearly all the chance: the chances are **sharper**. A model then says the likeliest thing, much the same each time.
- Above 1, the scores move together, and the chances are **flatter**. Rare words are drawn more often: more variety, and sooner or later nonsense.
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
  const scores = [2, 1, 0, -1];
  check('at 1 nothing changes', () => withTemperature(scores, 1), [0.6439, 0.2369, 0.0871, 0.0321]);
  check('at 0.5 the chances are sharper', () => withTemperature(scores, 0.5), [0.865, 0.1171, 0.0158, 0.0021]);
  check('at 2 they are flatter', () => withTemperature(scores, 2), [0.4551, 0.276, 0.1674, 0.1015]);
  check('two other scores at 3', () => withTemperature([3, 0], 3), [0.7311, 0.2689]);
  check('and at 0.5', () => withTemperature([3, 0], 0.5), [0.9975, 0.0025]);
}
```
```done
This is the temperature a chat model is set to. At 0.25 the top word here has 98 chances in 100, and at 4 hardly more than the rest.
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
`Math.exp(1000)` is too large for the computer to hold: it gives `Infinity`. Softmax then divides `Infinity` by `Infinity`, and the answer is `NaN`, which means not a number. One `NaN` spoils everything worked out from it. And scores do get large, most of all once they are divided by a small temperature.

The way out: softmax only looks at how far apart the scores are. Take the same number away from every score, and the chances stay as they were. So 1002, 1001 and 1000 ought to give what 2, 1 and 0 give.

Take the **largest** score away from all of them first. Then the largest is 0 and the rest are below 0, so `Math.exp` gives numbers from 0 to 1. Nothing grows too large.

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
console.log('Math.exp(1000) is', Math.exp(1000));
console.log('2, 1, 0           ', said(softmax([2, 1, 0])));
console.log('1002, 1001, 1000  ', said(softmax([1002, 1001, 1000])));
console.log('-1000, -1001      ', said(softmax([-1000, -1001])));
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
  check('small scores as before', () => softmax([2, 1, 0]), [0.6652, 0.2447, 0.09]);
  check('four of them too', () => softmax([2, 1, 0, -1]), [0.6439, 0.2369, 0.0871, 0.0321]);
  check('1002, 1001 and 1000 give the same as 2, 1 and 0', () => softmax([1002, 1001, 1000]), [0.6652, 0.2447, 0.09]);
  check('scores far below 0', () => softmax([-1000, -1001]), [0.7311, 0.2689]);
  check('one score far above the other', () => softmax([0, 800]), [0, 1]);
  check('the scores are left as they were', () => {
    const scores = [5, 3];
    softmax(scores);
    return scores;
  }, [5, 3]);
}
```
```done
Every library's softmax does this. When a model's numbers turn to NaN, one that grew too large is the first thing to look for.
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
console.log('Math.exp(1000) is', Math.exp(1000));
console.log('2, 1, 0           ', said(softmax([2, 1, 0])));
console.log('1002, 1001, 1000  ', said(softmax([1002, 1001, 1000])));
console.log('-1000, -1001      ', said(softmax([-1000, -1001])));
```
