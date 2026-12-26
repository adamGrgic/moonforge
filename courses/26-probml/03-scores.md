workspace: probml | Probability for ML
project: probml3 | 3 · From scores to chances
joins: prob | Probability and statistics

# Softmax
## Scores in, chances out
A model does not give chances. It gives each word a **score**: any number, below 0 as well. A higher score means a likelier word. Scores are also called logits.

Chances are never below 0, and add up to 1. Would dividing each score by their sum do? The program does that now. Decide, then run, and look at `mat`.

**Softmax** does it in two steps:

1. Put each score through `Math.exp`. It gives a number above 0 for any score, and a larger one for a larger score: each 1 more of score makes it 2.718 times as large. That number is called **e**.
2. Divide each of these by their sum. Now they add up to 1.

The order stays. The highest score gets the highest chance.

| Word | Score | e to the score | Chance |
|---|---:|---:|---:|
| the | 2 | 7.389 | 0.644 |
| cat | 1 | 2.718 | 0.237 |
| sat | 0 | 1.000 | 0.087 |
| mat | -1 | 0.368 | 0.032 |

**In practice.** Programs that name what a photo shows often end in softmax. Its chances share one whole, so a cat and a dog in one photo cannot both come near 1. Where both may be true, each score gets its own chance, by the sigmoid curve.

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

## From chances back to scores
Softmax makes scores into chances. Can it be undone? `Math.exp` has an undoing of its own, `Math.log`: `Math.log(Math.exp(2))` is 2.

But softmax also divides by a sum, so the scores it came from are not the only ones that would do. Add 5 to every score, and softmax gives the same chances.

> **Then.** Write `scoresFor(chances)`: any scores that softmax makes into these chances.

```javascript start back.js on
// Scores that softmax makes into these chances. Many lists would do: give any one of them.
function scoresFor(chances) {
  return chances;
}

const wanted = [0.7, 0.2, 0.1];
const found = scoresFor(wanted);
console.log('scores:', found.map((score) => score.toFixed(3)).join('  '));
console.log('and back:', softmax(found).map((chance) => chance.toFixed(3)).join('  '));
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('back to 0.7, 0.2 and 0.1', () => rounded(softmax(scoresFor([0.7, 0.2, 0.1]))), [0.7, 0.2, 0.1]);
  check('back to four chances', () => rounded(softmax(scoresFor([0.4, 0.3, 0.2, 0.1]))), [0.4, 0.3, 0.2, 0.1]);
  check('equal chances, equal scores', () => {
    const [one, other] = scoresFor([0.5, 0.5]);
    return rounded(one - other);
  }, 0);
  check('the gap between two scores', () => {
    const found = scoresFor([0.7, 0.2, 0.1]);
    return rounded(found[0] - found[2]);
  }, rounded(Math.log(7)));
  check('the chances are left as they were', () => {
    const kept = [0.6, 0.4];
    scoresFor(kept);
    return kept;
  }, [0.6, 0.4]);
}
```
```done
The logarithm of each chance will do, and so will the same with any number added to all. A model's scores are such logarithms, with an unknown number added, which is why they are called logits.
```
```javascript answer
function softmax(scores) {
  const raised = scores.map((score) => Math.exp(score));
  let sum = 0;
  for (const one of raised) {
    sum += one;
  }
  return raised.map((one) => one / sum);
}

function scoresFor(chances) {
  return chances.map((chance) => Math.log(chance));
}
```

# Sharper and flatter
## One dial
Softmax has one dial. Divide every score by the same number before softmax: the **temperature**, a number above 0.

- Below 1, the scores move apart. That favours the higher scores: the top word takes more of the chance, and the chances are **sharper**. A model then says the likeliest thing more often.
- Above 1, the scores move together, and the chances are **flatter**. Rare words are drawn more often: more variety, and more that makes no sense.
- At 1, nothing changes.

The order of the words never changes, only how far apart they are.

The lines are each word's chance at temperatures from 0.25 to 4. They are level now, because the temperature is not used yet.

```sim
// Four scores, 2, 1, 0 and -1 times the gap, and their chances as the temperature turns from 0.1 up to 10. Watch the
// bars: cold, the top word takes nearly all; hot, the four even out. The order of the bars never changes.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'gap', kind: 'number', default: 1, range: [0.25, 3, 0.25], says: 'How far apart the scores are' },
          { name: 'pace', kind: 'number', default: 0.05, range: [0.02, 0.2, 0.01], says: 'How fast the dial turns, in tenths of a power of ten each step' },
        ],
        measures: [{ name: 'top' }, { name: 'temperature' }],
      },
      init: (params) => ({ at: 0, gap: params.gap, pace: params.pace }),
      step: (state) => ({ ...state, at: Math.min(1, state.at + state.pace / 2) }),
      measures(state) {
        const t = 10 ** (-1 + 2 * state.at);
        const raised = [2, 1, 0, -1].map((s) => Math.exp(((s - 2) * state.gap) / t));
        const sum = raised.reduce((a, b) => a + b, 0);
        return { top: raised[0] / sum, temperature: t };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const t = 10 ** (-1 + 2 * state.at);
        const raised = [2, 1, 0, -1].map((s) => Math.exp(((s - 2) * state.gap) / t));
        const sum = raised.reduce((a, b) => a + b, 0);
        const words = ['the', 'cat', 'sat', 'mat'];
        const bottom = view.height - 50;
        const wide = Math.min(80, view.width / 7);
        raised.forEach((r, at) => {
          const chance = r / sum;
          const x = view.width / 2 + (at - 2) * wide * 1.3;
          c.fillStyle = view.look.inks[at];
          c.fillRect(x, bottom - chance * (bottom - 30), wide, chance * (bottom - 30));
          c.fillStyle = view.look.ink;
          c.font = '13px sans-serif';
          c.fillText(`${words[at]} ${chance.toFixed(2)}`, x, bottom + 18);
        });
        c.fillText(`temperature ${t.toFixed(2)}`, 12, view.height - 12);
      },
      says: (state) => `At temperature ${(10 ** (-1 + 2 * state.at)).toFixed(2)}.`,
    },
  },
  { title: 'Turning the temperature', steps: 40, rate: 4, charts: ['top'] },
);
```

**In practice.** A trained model can be too sure: of the answers it gives 9 chances in 10, fewer than 9 in 10 are right. Temperature scaling eases this with one temperature, chosen so that the chances better fit how often it is right.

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
This is the temperature a chat model is set to. At 0.25 the top word here has 98 chances in 100. At 4 it has 35, and the last word 17.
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

## The two ends of the dial
Turn the temperature down towards 0, and the gaps between the scores grow without end. Turn it far up, and they shrink to almost nothing. What do the chances come to at each end?

And at the cold end, what if two words share the top score?

> **Then.** Decide, then run. Write the chances, rounded to 2 places, in `COLD`, `HOT` and `TIE`.

```javascript start ends.js on
// Decided before the run, each as four chances rounded to 2 places:
const COLD = null;   // the scores 2, 1, 0 and -1, at a temperature near 0
const HOT = null;    // the same, at a temperature far above 1
const TIE = null;    // the scores 2, 2, 0 and -1, near 0

const said = (chances) => chances.map((chance) => chance.toFixed(2)).join('  ');
console.log('near 0:      ', said(withTemperature(scores, 0.01)));
console.log('far above 1: ', said(withTemperature(scores, 1000)));
console.log('a tie, near 0:', said(withTemperature([2, 2, 0, -1], 0.01)));
```
```javascript tests
{
  const two = (chances) => chances.map((chance) => Math.round(chance * 100) / 100);
  check('cold', () => COLD, [1, 0, 0, 0]);
  check('hot', () => HOT, [0.25, 0.25, 0.25, 0.25]);
  check('a tie, cold', () => TIE, [0.5, 0.5, 0, 0]);
  check('and the dial agrees', () => [two(withTemperature(scores, 0.01)), two(withTemperature(scores, 1000)), two(withTemperature([2, 2, 0, -1], 0.01))], [COLD, HOT, TIE]);
}
```
```done
Near 0, the likeliest word every time, shared where two tie. Far above 1, every word alike, whatever the scores said. A model offered at temperature 0 takes its top word, every time.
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

const COLD = [1, 0, 0, 0];
const HOT = [0.25, 0.25, 0.25, 0.25];
const TIE = [0.5, 0.5, 0, 0];
```

## The same dial, on chances
Sometimes a program is handed chances, and not the scores they came from. The dial can still be turned. Raise each chance to the power `1 / t`, and divide by their sum again, so that they add up to 1.

Is that really the same as dividing the scores by `t`? Write it, and see whether the two agree.

> **Then.** Write `sharpen(chances, t)` with `Math.pow(x, y)`, which is `x` to the power `y`, and hold it against `withTemperature`.

```javascript start sharpen.js on
// The chances at the temperature t, from the chances alone.
function sharpen(chances, t) {
  return chances;
}

const chances = softmax(scores);
for (const t of [0.5, 2]) {
  const said = (all) => all.map((one) => one.toFixed(3)).join('  ');
  console.log('at', t, ' sharpened:  ', said(sharpen(chances, t)));
  console.log('at', t, ' from scores:', said(withTemperature(scores, t)));
}
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('at 0.5, as from the scores', () => rounded(sharpen(softmax(scores), 0.5)), rounded(withTemperature(scores, 0.5)));
  check('at 2, as from the scores', () => rounded(sharpen(softmax(scores), 2)), rounded(withTemperature(scores, 2)));
  check('three chances at 2', () => rounded(sharpen([0.7, 0.2, 0.1], 2)), [0.5229, 0.2795, 0.1976]);
  check('at 1 nothing changes', () => rounded(sharpen([0.7, 0.2, 0.1], 1)), [0.7, 0.2, 0.1]);
  check('they add up to 1', () => rounded(sharpen([0.6, 0.3, 0.1], 0.3).reduce((sum, one) => sum + one, 0)), 1);
}
```
```done
They agree. A chance is `Math.exp` of its score over a sum. Raising it to `1 / t` divides the score by `t`, and dividing by the new sum puts right what the old one did.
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

function sharpen(chances, t) {
  const raised = chances.map((one) => Math.pow(one, 1 / t));
  let sum = 0;
  for (const one of raised) {
    sum += one;
  }
  return raised.map((one) => one / sum);
}
```

# Take the largest away first
## Too large
Softmax only looks at how far apart the scores are. Take the same number away from every score, and the chances stay as they were. So 1002, 1001 and 1000 ought to give what 2, 1 and 0 give. Do they? Decide, then run.

`Math.exp(1000)` is too large for the computer to hold: it gives `Infinity`. Softmax then divides `Infinity` by `Infinity`, and the answer is `NaN`: not a number. One `NaN` spoils everything worked out from it. And scores do get large, most of all when divided by a small temperature.

The way out: take the **largest** score away from all of them first. Then the largest is 0 and the rest are below 0, so `Math.exp` gives numbers from 0 to 1. Nothing grows too large.

```diagram
across
title: Softmax that cannot overflow: the largest score is taken away first
scores[Scores]:::0 --> less[Each less the largest]:::1
less --> raised[Math.exp of each, from 0 to 1]:::2
raised --> shared(Each over their sum):::3
```

**In practice.** To save memory, models can be run in float16, a smaller format for numbers. The largest number it holds is 65504, and e to the power of 12 is more than that. There, a score of 12 is already too large.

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

## The same trouble in a sum
A loss needs one more number made from the scores: the logarithm of the sum of `Math.exp` of each. Written plainly, it has the trouble softmax had. Run it.

The same way out works. Take the largest score away from every score, work it out, and add the largest back on at the end. It may be added back because `Math.exp(a + b)` is `Math.exp(a)` times `Math.exp(b)`, and the logarithm turns that times into a plus.

> **Then.** Mend `logSumExp`, so that it gives the right number for any scores.

```javascript start sum.js on
// The logarithm of the sum of Math.exp of every score.
function logSumExp(scores) {
  let sum = 0;
  for (const score of scores) {
    sum += Math.exp(score);
  }
  return Math.log(sum);
}

console.log('0 and 0:        ', logSumExp([0, 0]));
console.log('1000 and 1000:  ', logSumExp([1000, 1000]));
console.log('-1000 and -1000:', logSumExp([-1000, -1000]));
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('two scores of 0: the logarithm of 2', () => rounded(logSumExp([0, 0])), 0.6931);
  check('2, 1 and 0', () => rounded(logSumExp([2, 1, 0])), 2.4076);
  check('two of 1000', () => rounded(logSumExp([1000, 1000])), 1000.6931);
  check('two of -1000', () => rounded(logSumExp([-1000, -1000])), -999.3069);
  check('one far above the other', () => rounded(logSumExp([0, 800])), 800);
  check('one score alone', () => rounded(logSumExp([3])), 3);
}
```
```done
1000.69 and -999.31, where the plain sum said Infinity and minus Infinity. Softmax and this sum stand together in every loss of a model, and both take the largest away first.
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

function logSumExp(scores) {
  const largest = Math.max(...scores);
  let sum = 0;
  for (const score of scores) {
    sum += Math.exp(score - largest);
  }
  return largest + Math.log(sum);
}
```

# Draw the next word
## Nothing to begin from
This is what a model does each time it writes a word: scores, a temperature, chances, and one number that falls on them.

Nothing is written for you here but `random()`. Write softmax again, and the rest:

- `chancesAt(scores, t)`: softmax of the scores divided by the temperature `t`. Take the largest away first: the tests bring large scores and small temperatures.
- `draw(scores, t, u)`: the place of the word that `u` falls on, with those chances.

The program then draws a thousand words at each of three temperatures, and counts them. At which will `the` be drawn most often? Decide, then run.

**In practice.** Many programs cut the list of words before they draw. Nucleus sampling, or top-p, keeps just enough of the likeliest words to reach a set share of the chance. That is few words where the model is sure, and many where it is not.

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

## Keep only the top few
At a high temperature, a word that makes no sense is drawn now and then, since every word keeps some chance. Many models cut such words off first.

Keep only the `k` highest scores. Give every other word the chance 0, and share all the chance among those kept, with softmax as before.

> **Then.** Write `drawTopK(scores, t, k, u)`. The scores need not come in order.

```javascript start topk.js on
// The place of the word that u falls on, when only the k highest scores may be drawn.
function drawTopK(scores, t, k, u) {
  return draw(scores, t, u);
}

for (const k of [1, 2, 4]) {
  const counts = [0, 0, 0, 0];
  for (let n = 0; n < 1000; n++) {
    counts[drawTopK(scores, 4, k, random())] += 1;
  }
  console.log('the top', k, 'at temperature 4:', counts.join('  '));
}
```
```javascript tests
{
  check('the top 1 is the likeliest, every time', () => [0.1, 0.5, 0.9, 0.99].map((u) => drawTopK(scores, 1, 1, u)), [0, 0, 0, 0]);
  check('the top 2, either side of 0.7311', () => [0.72, 0.74, 0.99].map((u) => drawTopK(scores, 1, 2, u)), [0, 1, 1]);
  check('scores that are not in order', () => [0.1, 0.5, 0.9].map((u) => drawTopK([0, 3, 1, 2], 1, 2, u)), [1, 1, 3]);
  check('the top 4 of four is a plain draw', () => [0.1, 0.7, 0.9, 0.99].map((u) => drawTopK(scores, 1, 4, u)), [0, 1, 2, 3]);
  check('large scores too', () => [0.5, 0.95].map((u) => drawTopK([1002, 1001, 1000], 1, 2, u)), [0, 1]);
}
```
```done
This is top-k, a dial that stands beside the temperature. With k = 1 it is the likeliest word every time, and with k as large as the hat it is a plain draw.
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

function drawTopK(scores, t, k, u) {
  const order = scores.map((_, i) => i).sort((a, b) => scores[b] - scores[a]);
  const kept = order.slice(0, k);
  const cut = scores.map((score, i) => (kept.includes(i) ? score : -Infinity));
  return draw(cut, t, u);
}
```

## Many draws, two dials
The temperature and the top k, together. Turn either one, and play it: the counts say how often each word comes out.

```sim
// The next word drawn again and again from the scores 2, 1, 0 and -1, at a temperature, with only the top k allowed.
// Watch the counts: a low temperature or a small k gives the first word nearly every time; a high one spreads the draws out.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'temperature', kind: 'number', default: 1, range: [0.1, 5, 0.1], says: 'What the scores are divided by' },
          { name: 'k', kind: 'number', default: 4, range: [1, 4, 1], says: 'How many of the highest scores may be drawn' },
        ],
        measures: [{ name: 'first' }],
      },
      init: (params, seed) => ({ random: seed, t: params.temperature, k: params.k, counts: [0, 0, 0, 0] }),
      step(state) {
        const kept = [2, 1, 0, -1].map((s, at) => (at < state.k ? Math.exp((s - 2) / state.t) : 0));
        const sum = kept.reduce((a, b) => a + b, 0);
        let random = state.random;
        const counts = [...state.counts];
        for (let n = 0; n < 10; n += 1) {
          let [u, next] = drawn(random);
          random = next;
          let at = 0;
          while (at < 3 && u >= kept[at] / sum) (u -= kept[at] / sum), (at += 1);
          counts[at] += 1;
        }
        return { ...state, random, counts };
      },
      measures(state) {
        const all = state.counts.reduce((a, b) => a + b, 0);
        return { first: all ? state.counts[0] / all : 0 };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const words = ['the', 'cat', 'sat', 'mat'];
        const all = state.counts.reduce((a, b) => a + b, 0) || 1;
        const bottom = view.height - 50;
        const wide = Math.min(80, view.width / 7);
        state.counts.forEach((count, at) => {
          const x = view.width / 2 + (at - 2) * wide * 1.3;
          const share = count / all;
          c.fillStyle = at < state.k ? view.look.inks[at] : view.look.faint;
          c.fillRect(x, bottom - share * (bottom - 30), wide, share * (bottom - 30));
          c.fillStyle = view.look.ink;
          c.font = '13px sans-serif';
          c.fillText(`${words[at]} ${count}`, x, bottom + 18);
        });
        c.fillText(`temperature ${state.t}, top ${state.k}: ${state.counts.reduce((a, b) => a + b, 0)} words drawn`, 12, view.height - 12);
      },
      says: (state) => `${state.counts.reduce((a, b) => a + b, 0)} words drawn.`,
    },
  },
  { title: 'Drawing the next word', steps: 100, rate: 8, charts: ['first'] },
);
```
