workspace: probml | Probability for ML
project: probml3 | 3 · From scores to chances
joins: prob | Probability and statistics

# Softmax
## Scores in, chances out
A model does not give chances. It gives each word a **score**: any number, below 0 as well. A higher score means a likelier word. Scores are also called logits.

Chances are never below 0, and add up to 1. Would dividing each score by their sum do? The program does that now. Decide, then run, and look at `mat`.

**Softmax** does it in two steps:

1. Put each score through `math.exp`. It gives a number above 0 for any score, and a larger one for a larger score: each 1 more of score makes it 2.718 times as large. That 2.718 is called **e**.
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

```python start softmax.py id=probml3-softmax-py
import math  # brings in more to reckon with, such as `math.exp`

words = ['the', 'cat', 'sat', 'mat']
scores = [2, 1, 0, -1]


# Chances from scores: none below 0, and adding up to 1.
# As it begins it stops with an error at scores such as -5, 0 and 5: their sum is 0.
def softmax(scores):
    total = sum(scores)
    return [score / total for score in scores]


chances = softmax(scores)
for word, score, chance in zip(words, scores, chances):
    print(word, 'score', score, 'chance', f'{chance:.3f}')
print('they add up to', f'{sum(chances):.3f}')
print('@bars chances-of-the-cat-sat-mat', chances)
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _total(row):
    return row if row is None else sum(row)


def _all_above_0(row):
    return row is not None and all(one > 0 for one in row)


def _kept():
    kept = [3, 1, 2]
    softmax(kept)
    return kept


check('the scores 2, 1, 0 and -1', lambda: _rounded(softmax([2, 1, 0, -1])), [0.6439, 0.2369, 0.0871, 0.0321])
check('equal scores get equal chances', lambda: _rounded(softmax([3, 3])), [0.5, 0.5])
check('scores below 0 get chances too', lambda: _rounded(softmax([-3, 1.5, 0.2])), [0.0087, 0.779, 0.2123])
check('five chances add up to 1', lambda: _total(softmax([0.3, -2, 4, 1, 1])), 1.0)
check('no chance is 0 or below', lambda: _all_above_0(softmax([-5, 0, 5])))
check('the scores are left as they were', _kept, [3, 1, 2])
```
```done
This is the last step of nearly every model that chooses: scores in, chances out. The next word is then drawn from them, as from the hat.
```
```python answer
import math

words = ['the', 'cat', 'sat', 'mat']
scores = [2, 1, 0, -1]


def softmax(scores):
    raised = [math.exp(score) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


chances = softmax(scores)
for word, score, chance in zip(words, scores, chances):
    print(word, 'score', score, 'chance', f'{chance:.3f}')
print('they add up to', f'{sum(chances):.3f}')
print('@bars chances-of-the-cat-sat-mat', chances)
```

## From chances back to scores
Softmax makes scores into chances. Can it be undone? `math.exp` has an undoing of its own, `math.log`: `math.log(math.exp(2))` is 2.

But softmax also divides by a sum, so the scores it came from are not the only ones that would do. Add 5 to every score, and softmax gives the same chances.

> **Then.** Write `scores_for(chances)`: any scores that softmax makes into these chances.

```python start back.py on
# Scores that softmax makes into these chances. Many lists would do: give any one of them.
def scores_for(chances):
    return [0, 0, 0]  # placeholder: replace this line


wanted = [0.7, 0.2, 0.1]
found = scores_for(wanted)
print('scores:', '  '.join([f'{score:.3f}' for score in found]))
print('and back:', '  '.join([f'{chance:.3f}' for chance in softmax(found)]))
```
```python tests
from math import floor as _floor, isfinite as _isfinite, log as _log


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _gap(found):
    return found if found is None else _rounded(found[0] - found[-1])


def _kept():
    kept = [0.6, 0.4]
    scores_for(kept)
    return kept


check('back to 0.7, 0.2 and 0.1', lambda: _rounded(softmax(scores_for([0.7, 0.2, 0.1]))), [0.7, 0.2, 0.1])
check('back to four chances', lambda: _rounded(softmax(scores_for([0.4, 0.3, 0.2, 0.1]))), [0.4, 0.3, 0.2, 0.1])
check('equal chances, equal scores', lambda: _gap(scores_for([0.5, 0.5])), 0.0)
check('the gap between two scores', lambda: _gap(scores_for([0.7, 0.2, 0.1])), _rounded(_log(7)))
check('the chances are left as they were', _kept, [0.6, 0.4])
```
```done
The logarithm of each chance will do, and so will the same with any number added to all. A model's scores are such logarithms, with an unknown number added.
```
```python answer
import math


def softmax(scores):
    raised = [math.exp(score) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


def scores_for(chances):
    return [math.log(chance) for chance in chances]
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

> **Try it.** Write `with_temperature(scores, t)`: softmax of every score divided by `t`.

```python start temperature.py id=probml3-temperature-py
import math

words = ['the', 'cat', 'sat', 'mat']
scores = [2, 1, 0, -1]


def softmax(scores):
    raised = [math.exp(score) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


# The chances at the temperature t.
def with_temperature(scores, t):
    return softmax(scores)


for t in [0.25, 0.5, 1, 2, 4]:
    chances = with_temperature(scores, t)
    print('temperature', t, ':', '  '.join([f'{chance:.3f}' for chance in chances]))
    for word, chance in zip(words, chances):
        print(f'@line chance/{word}', t, chance)
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _kept():
    kept = [3, 0]
    with_temperature(kept, 2)
    return kept


check('at 1 nothing changes', lambda: _rounded(with_temperature([2, 1, 0, -1], 1)), [0.6439, 0.2369, 0.0871, 0.0321])
check('at 0.5 the chances are sharper', lambda: _rounded(with_temperature([2, 1, 0, -1], 0.5)), [0.865, 0.1171, 0.0158, 0.0021])
check('at 2 they are flatter', lambda: _rounded(with_temperature([2, 1, 0, -1], 2)), [0.4551, 0.276, 0.1674, 0.1015])
check('two other scores at 3', lambda: _rounded(with_temperature([3, 0], 3)), [0.7311, 0.2689])
check('and at 0.5', lambda: _rounded(with_temperature([3, 0], 0.5)), [0.9975, 0.0025])
check('the scores are left as they were', _kept, [3, 0])
```
```done
This is the temperature a chat model is set to. At 0.25 the top word here has 98 chances in 100. At 4 it has 35, and the last word 17.
```
```python answer
import math

words = ['the', 'cat', 'sat', 'mat']
scores = [2, 1, 0, -1]


def softmax(scores):
    raised = [math.exp(score) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


def with_temperature(scores, t):
    return softmax([score / t for score in scores])


for t in [0.25, 0.5, 1, 2, 4]:
    chances = with_temperature(scores, t)
    print('temperature', t, ':', '  '.join([f'{chance:.3f}' for chance in chances]))
    for word, chance in zip(words, chances):
        print(f'@line chance/{word}', t, chance)
```

## The two ends of the dial
Turn the temperature down towards 0, and the gaps between the scores grow without end. Turn it far up, and they shrink to almost nothing. What do the chances come to at each end?

And at the cold end, what if two words share the top score?

> **Then.** Decide, then run. Write the chances, rounded to 2 places, in `COLD`, `HOT` and `TIE`.

```python start ends.py on
# Decided before the run, each as a list of four chances rounded to 2 places:
COLD = None  # the scores 2, 1, 0 and -1, at a temperature near 0
HOT = None  # the same, at a temperature far above 1
TIE = None  # the scores 2, 2, 0 and -1, near 0


def said(chances):
    return '  '.join([f'{chance:.2f}' for chance in chances])


print('near 0:      ', said(with_temperature(scores, 0.01)))
print('far above 1: ', said(with_temperature(scores, 1000)))
print('a tie, near 0:', said(with_temperature([2, 2, 0, -1], 0.01)))
```
```python tests
from math import floor as _floor


def _two(chances):
    return chances if chances is None else [_floor(chance * 100 + 0.5) / 100 for chance in chances]


check('cold', lambda: _two(COLD), [1, 0, 0, 0])
check('hot', lambda: _two(HOT), [0.25, 0.25, 0.25, 0.25])
check('a tie, cold', lambda: _two(TIE), [0.5, 0.5, 0, 0])
check('and the dial agrees', lambda: [_two(with_temperature(scores, 0.01)), _two(with_temperature(scores, 1000)), _two(with_temperature([2, 2, 0, -1], 0.01))] == [_two(COLD), _two(HOT), _two(TIE)])
```
```done
Near 0, the likeliest word every time, shared where two tie. Far above 1, every word alike, whatever the scores said. A model offered at temperature 0 is meant to take its top word every time.
```
```python answer
import math

words = ['the', 'cat', 'sat', 'mat']
scores = [2, 1, 0, -1]


def softmax(scores):
    raised = [math.exp(score) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


def with_temperature(scores, t):
    return softmax([score / t for score in scores])


COLD = [1, 0, 0, 0]
HOT = [0.25, 0.25, 0.25, 0.25]
TIE = [0.5, 0.5, 0, 0]
```

## The same dial, on chances
Sometimes a program is handed chances, and not the scores they came from. The dial can still be turned. Raise each chance to the power `1 / t`, and divide by their sum again, so that they add up to 1.

Is that really the same as dividing the scores by `t`? Write it, and see whether the two agree.

> **Then.** Write `sharpen(chances, t)` with `x ** y`, which is `x` to the power `y`, and hold it against `with_temperature`.

```python start sharpen.py on
# The chances at the temperature t, from the chances alone.
def sharpen(chances, t):
    return [0, 0, 0, 0]  # placeholder: replace this line


def said(chances):
    return '  '.join([f'{chance:.3f}' for chance in chances])


chances = softmax(scores)
for t in [0.5, 2]:
    print('at', t, ' sharpened:  ', said(sharpen(chances, t)))
    print('at', t, ' from scores:', said(with_temperature(scores, t)))
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _total(row):
    return row if row is None else _rounded(sum(row))


def _kept():
    kept = [0.6, 0.4]
    sharpen(kept, 0.5)
    return kept


check('at 0.5, as from the scores', lambda: _rounded(sharpen(softmax(scores), 0.5)), _rounded(with_temperature(scores, 0.5)))
check('at 2, as from the scores', lambda: _rounded(sharpen(softmax(scores), 2)), _rounded(with_temperature(scores, 2)))
check('three chances at 2', lambda: _rounded(sharpen([0.7, 0.2, 0.1], 2)), [0.5229, 0.2795, 0.1976])
check('at 1 nothing changes', lambda: _rounded(sharpen([0.7, 0.2, 0.1], 1)), [0.7, 0.2, 0.1])
check('they add up to 1', lambda: _total(sharpen([0.6, 0.3, 0.1], 0.3)), 1.0)
check('the chances are left as they were', _kept, [0.6, 0.4])
```
```done
They agree. A chance is `math.exp` of its score over a sum. Raising it to `1 / t` divides the score by `t`, and dividing by the new sum puts right what the old one did.
```
```python answer
import math

words = ['the', 'cat', 'sat', 'mat']
scores = [2, 1, 0, -1]


def softmax(scores):
    raised = [math.exp(score) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


def with_temperature(scores, t):
    return softmax([score / t for score in scores])


def sharpen(chances, t):
    raised = [chance ** (1 / t) for chance in chances]
    total = sum(raised)
    return [one / total for one in raised]
```

# Take the largest away first
## Too large
Softmax only looks at how far apart the scores are. Take the same number away from every score, and the chances stay as they were. So 1002, 1001 and 1000 ought to give what 2, 1 and 0 give. Do they? Decide, then run.

`math.exp(1000)` is too large to hold, and stops Python. The tools models are trained with go on with `inf`: softmax divides `inf` by `inf`, which is `nan`, not a number. One `nan` spoils everything worked out from it. Scores do get large, most of all at a small temperature.

The way out: take the **largest** score away from all of them first. Then the largest is 0 and the rest are below 0, so `math.exp` gives numbers from 0 to 1. Nothing grows too large.

```diagram
across
title: Softmax that cannot overflow: the largest score is taken away first
scores[Scores]:::0 --> less[Each less the largest]:::1
less --> raised[math.exp of each, from 0 to 1]:::2
raised --> shared(Each over their sum):::3
```

**In practice.** To save memory, models can be run in float16, a smaller format for numbers. The largest number it holds is 65504, and e to the power of 12 is more than that. There, a score of 12 is already too large.

> **Try it.** Change `softmax` so that it takes the largest score away first. `max(scores)` finds it.

```python start largest.py id=probml3-largest-py
import math


def softmax(scores):
    raised = [math.exp(score) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


# The chances of some scores, or the error that stops Python on the way to them.
# `try` does the lines under it. Where one of them stops with an error named after `except`, the
# lines under that are done, and the program goes on. An ArithmeticError is a number that is too
# large to hold, or a division by 0.
# `as error` gives that error a name, and `{error}` writes what it says.
def said(scores):
    try:
        return '  '.join([f'{chance:.3f}' for chance in softmax(scores)])
    except ArithmeticError as error:
        return f'stops: {error}'


print('2, 1, 0           ', said([2, 1, 0]))
print('1002, 1001, 1000  ', said([1002, 1001, 1000]))
print('-1000, -1001      ', said([-1000, -1001]))
try:
    print('math.exp(1000) is', math.exp(1000))
except ArithmeticError as error:
    print('math.exp(1000) stops:', error)
print('math.exp(-1000) is', math.exp(-1000))
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _kept():
    kept = [5, 3]
    softmax(kept)
    return kept


check('small scores as before', lambda: _rounded(softmax([2, 1, 0])), [0.6652, 0.2447, 0.09])
check('four of them too', lambda: _rounded(softmax([2, 1, 0, -1])), [0.6439, 0.2369, 0.0871, 0.0321])
check('1002, 1001 and 1000 give what 2, 1 and 0 give', lambda: _rounded(softmax([1002, 1001, 1000])), [0.6652, 0.2447, 0.09])
check('scores far below 0', lambda: _rounded(softmax([-1000, -1001])), [0.7311, 0.2689])
check('one score far above the other', lambda: _rounded(softmax([0, 800])), [0, 1])
check('the largest of three stands last', lambda: _rounded(softmax([0, 1, 1000])), [0, 0, 1])
check('the largest of three stands first', lambda: _rounded(softmax([1000, 1, 0])), [1, 0, 0])
check('the largest of four stands third', lambda: _rounded(softmax([5, -3, 900, 899])), [0, 0, 0.7311, 0.2689])
check('the scores are left as they were', _kept, [5, 3])
```
```done
Taking the largest score away is the common way to keep softmax from growing too large. When a model's numbers turn to `nan`, one that did is the first thing to look for.
```
```python answer
import math


def softmax(scores):
    largest = max(scores)
    raised = [math.exp(score - largest) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


def said(scores):
    try:
        return '  '.join([f'{chance:.3f}' for chance in softmax(scores)])
    except ArithmeticError as error:
        return f'stops: {error}'


print('2, 1, 0           ', said([2, 1, 0]))
print('1002, 1001, 1000  ', said([1002, 1001, 1000]))
print('-1000, -1001      ', said([-1000, -1001]))
try:
    print('math.exp(1000) is', math.exp(1000))
except ArithmeticError as error:
    print('math.exp(1000) stops:', error)
print('math.exp(-1000) is', math.exp(-1000))
```

## The same trouble in a sum
A loss needs one more number made from the scores: the logarithm of the sum of `math.exp` of each. Written plainly, it has the trouble softmax had. Run it.

The same way out works. Take the largest score away from every score, work it out, and add the largest back on at the end. It may be added back because `math.exp(a + b)` is `math.exp(a)` times `math.exp(b)`, and the logarithm turns that times into a plus.

> **Then.** Mend `log_sum_exp`, so that it gives the right number for any scores.

```python start sum.py on
# The logarithm of the sum of math.exp of every score.
def log_sum_exp(scores):
    return math.log(sum([math.exp(score) for score in scores]))


# That number, or the error that stops Python on the way to it. Where math.exp is too large it is
# an ArithmeticError, and where math.log is asked for the logarithm of 0 a ValueError.
def told(scores):
    try:
        return log_sum_exp(scores)
    except (ArithmeticError, ValueError) as error:
        return f'stops: {error}'


print('0 and 0:        ', told([0, 0]))
print('1000 and 1000:  ', told([1000, 1000]))
print('-1000 and -1000:', told([-1000, -1000]))
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _kept():
    kept = [1, 3, 2]
    log_sum_exp(kept)
    return kept


check('two scores of 0: the logarithm of 2', lambda: _rounded(log_sum_exp([0, 0])), 0.6931)
check('2, 1 and 0', lambda: _rounded(log_sum_exp([2, 1, 0])), 2.4076)
check('two of 1000', lambda: _rounded(log_sum_exp([1000, 1000])), 1000.6931)
check('two of -1000', lambda: _rounded(log_sum_exp([-1000, -1000])), -999.3069)
check('one far above the other', lambda: _rounded(log_sum_exp([0, 800])), 800.0)
check('one score alone', lambda: _rounded(log_sum_exp([3])), 3.0)
check('the scores are left as they were', _kept, [1, 3, 2])
```
```done
1000.69 and -999.31, where the plain sum stopped Python, and in the tools that models are trained with gives infinity and minus infinity. Softmax and this sum stand together in the loss of every model that gives its chances by softmax, and both take the largest away first.
```
```python answer
import math


def softmax(scores):
    largest = max(scores)
    raised = [math.exp(score - largest) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


def log_sum_exp(scores):
    largest = max(scores)
    return largest + math.log(sum([math.exp(score - largest) for score in scores]))
```

# Draw the next word
## Nothing to begin from
This is what a model does each time it writes a word: scores, a temperature, chances, and one number that falls on them.

Nothing is written for you here but `random()`. Write softmax again, and the rest:

- `chances_at(scores, t)`: softmax of the scores divided by the temperature `t`. Take the largest away first: the tests bring large scores and small temperatures.
- `draw(scores, t, u)`: the place of the word that `u` falls on, with those chances.

The program then draws a thousand words at each of three temperatures, and counts them. At which will `the` be drawn most often? Decide, then run.

> **Try it.** Write `chances_at` and `draw`.

```python start draw.py id=probml3-draw-py
import math

words = ['the', 'cat', 'sat', 'mat']
scores = [2, 1, 0, -1]

seed = 1


# `global seed` lets a function change the `seed` out here. % is what is left over after dividing.
def random():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


# `pass` does nothing: write your own lines in its place. Until then a function gives None.
def chances_at(scores, t):
    pass


def draw(scores, t, u):
    pass


for t in [0.25, 1, 4]:
    counts = [0, 0, 0, 0]
    for n in range(1000):
        place = draw(scores, t, random())
        if place is not None:  # nothing is counted until draw gives a place
            counts[place] += 1
    print('temperature', t, ':', '  '.join([f'{count}' for count in counts]))
    print(f'@bars draws-at-temperature-{t}', counts)
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _kept():
    kept = [1, 3, 2]
    chances_at(kept, 2)
    return kept


_scores = [2, 1, 0, -1]
check('the chances at 1', lambda: _rounded(chances_at(_scores, 1)), [0.6439, 0.2369, 0.0871, 0.0321])
check('sharper at 0.5', lambda: _rounded(chances_at(_scores, 0.5)), [0.865, 0.1171, 0.0158, 0.0021])
check('flatter at 2', lambda: _rounded(chances_at(_scores, 2)), [0.4551, 0.276, 0.1674, 0.1015])
check('large scores', lambda: _rounded(chances_at([1002, 1001, 1000], 1)), [0.6652, 0.2447, 0.09])
check('a small temperature', lambda: _rounded(chances_at([10, 0], 0.01)), [1, 0])
check('the largest of three stands last', lambda: _rounded(chances_at([0, 1, 1000], 1)), [0, 0, 1])
check('the largest of three stands first', lambda: _rounded(chances_at([1000, 1, 0], 1)), [1, 0, 0])
check('the scores are left as they were', _kept, [1, 3, 2])
check('at 1, four numbers fall on four words', lambda: [draw(_scores, 1, u) for u in [0.1, 0.7, 0.9, 0.99]], [0, 1, 2, 3])
check('at 0.25, the same four nearly all fall on the first', lambda: [draw(_scores, 0.25, u) for u in [0.1, 0.7, 0.9, 0.99]], [0, 0, 0, 1])
check('at 4, they spread out', lambda: [draw(_scores, 4, u) for u in [0.1, 0.4, 0.7, 0.9]], [0, 1, 2, 3])
check('a word with the chance 0 is never drawn, not by the number 0 either', lambda: draw([0, 1000], 1, 0), 1)
check("a number where one piece ends and the next begins is the next one's", lambda: draw([0, 0], 1, 0.5), 1)
check('large scores can be drawn from too', lambda: [draw([1002, 1001, 1000], 1, u) for u in [0.5, 0.7, 0.95]], [0, 1, 2])
```
```done
Scores, temperature, softmax, and a draw: this is the whole of how a model writes its next word. The lowest temperature drew `the` most often.
```
```python answer
import math

words = ['the', 'cat', 'sat', 'mat']
scores = [2, 1, 0, -1]

seed = 1


def random():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


def chances_at(scores, t):
    cooled = [score / t for score in scores]
    largest = max(cooled)
    raised = [math.exp(score - largest) for score in cooled]
    total = sum(raised)
    return [one / total for one in raised]


def draw(scores, t, u):
    for i, chance in enumerate(chances_at(scores, t)):
        u -= chance
        if u < 0:
            return i
    return len(scores) - 1


for t in [0.25, 1, 4]:
    counts = [0, 0, 0, 0]
    for n in range(1000):
        place = draw(scores, t, random())
        if place is not None:
            counts[place] += 1
    print('temperature', t, ':', '  '.join([f'{count}' for count in counts]))
    print(f'@bars draws-at-temperature-{t}', counts)
```

## Keep only the top few
At a high temperature, a word that makes no sense is drawn now and then, since every word keeps some chance. Many models cut such words off first.

Keep only the `k` highest scores. Give every other word the chance 0, and share all the chance among those kept, with softmax as before.

**In practice.** Top-k keeps the same number of words whether the model is sure or not. Nucleus sampling, or top-p, keeps just enough of the likeliest words to reach a set share of the chance: few where the model is sure, many where it is not.

> **Then.** Write `draw_top_k(scores, t, k, u)`. The scores need not come in order.

```python start topk.py on
# The place of the word that u falls on, when only the k highest scores may be drawn.
# Where two are as high at the cut, one of them or both may stay: tools differ.
# `sorted(scores, reverse=True)` is a new list, the highest first, and `[:k]` after a list is its
# first k. -math.inf is a score below every other, and math.exp makes 0 of it.
def draw_top_k(scores, t, k, u):
    return draw(scores, t, u)


for k in [1, 2, 4]:
    counts = [0, 0, 0, 0]
    for n in range(1000):
        place = draw_top_k(scores, 4, k, random())
        if place is not None:
            counts[place] += 1
    print('the top', k, 'at temperature 4:', '  '.join([f'{count}' for count in counts]))
```
```python tests
def _kept():
    kept = [0, 3, 1, 2]
    draw_top_k(kept, 1, 2, 0.5)
    return kept


check('the top 1 is the likeliest, every time', lambda: [draw_top_k(scores, 1, 1, u) for u in [0.1, 0.5, 0.9, 0.99]], [0, 0, 0, 0])
check('the top 2, either side of 0.7311', lambda: [draw_top_k(scores, 1, 2, u) for u in [0.72, 0.74, 0.99]], [0, 1, 1])
check('scores that are not in order', lambda: [draw_top_k([0, 3, 1, 2], 1, 2, u) for u in [0.1, 0.5, 0.9]], [1, 1, 3])
check('the top 4 of four is a plain draw', lambda: [draw_top_k(scores, 1, 4, u) for u in [0.1, 0.7, 0.9, 0.99]], [0, 1, 2, 3])
check('large scores too', lambda: [draw_top_k([1002, 1001, 1000], 1, 2, u) for u in [0.5, 0.95]], [0, 1])
check('two as high are both among the top 3', lambda: [draw_top_k([2, 1, 1, 0], 1, 3, u) for u in [0.5, 0.7, 0.999]], [0, 1, 2])
check('the scores are left as they were', _kept, [0, 3, 1, 2])
```
```done
This is top-k, a dial that stands beside the temperature. With k = 1 it is the likeliest word every time, and with k as large as the hat it is a plain draw.
```
```python answer
import math

words = ['the', 'cat', 'sat', 'mat']
scores = [2, 1, 0, -1]

seed = 1


def random():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


def chances_at(scores, t):
    cooled = [score / t for score in scores]
    largest = max(cooled)
    raised = [math.exp(score - largest) for score in cooled]
    total = sum(raised)
    return [one / total for one in raised]


def draw(scores, t, u):
    for i, chance in enumerate(chances_at(scores, t)):
        u -= chance
        if u < 0:
            return i
    return len(scores) - 1


def draw_top_k(scores, t, k, u):
    order = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)
    kept = order[:k]
    cut = [score if i in kept else -math.inf for i, score in enumerate(scores)]
    return draw(cut, t, u)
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
        // On a narrow phone the bars take more of the stage, so that a word and a count of four figures keep off the next.
        const wide = Math.min(80, view.width / (view.width < 332 ? 6 : 7));
        state.counts.forEach((count, at) => {
          const x = view.width / 2 + (at - 2) * wide * 1.3;
          const share = count / all;
          c.fillStyle = at < state.k ? view.look.inks[at] : view.look.faint;
          c.fillRect(x, bottom - share * (bottom - 30), wide, share * (bottom - 30));
          c.fillStyle = view.look.ink;
          c.font = '13px sans-serif';
          c.fillText(`${words[at]} ${count}`, x, bottom + 18);
        });
        c.fillText(`temperature ${Number(state.t.toFixed(2))}, top ${state.k}: ${state.counts.reduce((a, b) => a + b, 0)} words drawn`, 12, view.height - 12);
      },
      says: (state) => `${state.counts.reduce((a, b) => a + b, 0)} words drawn.`,
    },
  },
  { title: 'Drawing the next word', steps: 100, rate: 8, charts: ['first'] },
);
```
