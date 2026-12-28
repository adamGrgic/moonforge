workspace: ml | Machine learning
project: ml2 | 2 · Which kind is it?

# Ask the neighbours
## Kinds, not numbers
Not every question wants a number. Often it is: **which kind?** Spam or not, cat or dog. This is **classification**.

The simplest way learns nothing at all. Keep all the examples. For a new one, look at the `k` that are **nearest**, and let them vote.

- Run it. The dots are two kinds of flowers, by the length and width of a petal.
- With k = 1, one odd flower decides alone. A larger k asks more of them.

Play it below: the square is a new point, and its neighbours are asked one at a time, the nearest first.

```sim
// The nearest neighbours of a new point, taken one at a time: watch the circle grow to hold the next nearest, and the vote change as it does.
// Mix the two kinds more, and the answer for the same point swings more with each neighbour asked.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'k', kind: 'number', default: 9, range: [1, 25, 1], says: 'How many neighbours vote' },
          { name: 'mixed', kind: 'number', default: 0.8, range: [0.2, 1.6, 0.1], says: 'How far each kind strays from its middle' },
        ],
        measures: [{ name: 'asked' }, { name: 'for the first kind' }],
      },
      init(params, seed) {
        let random = seed;
        const next = () => {
          const [one, after] = drawn(random);
          random = after;
          return one;
        };
        const gauss = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
        const points = [];
        for (let n = 0; n < 40; n += 1) {
          const kind = n % 2;
          const middle = kind ? [1, 0] : [-1, 0];
          points.push({ x: middle[0] + params.mixed * gauss(), y: middle[1] + params.mixed * gauss(), kind });
        }
        const at = { x: 0.3 * gauss(), y: 0.3 * gauss() };
        points.sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y));
        return { points, at, k: params.k, asked: 0 };
      },
      step: (state) => (state.asked < state.k ? { ...state, asked: state.asked + 1 } : state),
      measures(state) {
        const near = state.points.slice(0, state.asked);
        return { asked: state.asked, 'for the first kind': near.length ? near.filter((one) => one.kind === 0).length / near.length : 0.5 };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const scale = Math.min(view.width, view.height - 46) / 7;
        const sx = (v) => view.width / 2 + v * scale;
        const sy = (v) => (view.height - 46) / 2 - v * scale;
        const near = state.points.slice(0, state.asked);
        if (state.asked) {
          const last = near[near.length - 1];
          c.strokeStyle = view.look.line;
          c.beginPath();
          c.arc(sx(state.at.x), sy(state.at.y), Math.hypot(last.x - state.at.x, last.y - state.at.y) * scale, 0, Math.PI * 2);
          c.stroke();
        }
        state.points.forEach((one, at) => {
          c.fillStyle = one.kind ? view.look.inks[1] : view.look.inks[0];
          c.globalAlpha = at < state.asked ? 1 : 0.3;
          c.beginPath();
          c.arc(sx(one.x), sy(one.y), 5, 0, Math.PI * 2);
          c.fill();
        });
        c.globalAlpha = 1;
        c.strokeStyle = view.look.ink;
        c.lineWidth = 2;
        c.strokeRect(sx(state.at.x) - 6, sy(state.at.y) - 6, 12, 12);
        const first = near.filter((one) => one.kind === 0).length;
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const says = `It says ${first * 2 === state.asked ? 'a tie' : first * 2 > state.asked ? 'the first' : 'the second'}.`;
        // On a narrow phone the lines part where both have room.
        const narrow = view.width < 332;
        const asked = narrow ? [`${state.asked} asked: ${first} of the first kind,`, `${state.asked - first} of the second. ${says}`] : [`${state.asked} asked: ${first} of the first kind, ${state.asked - first} of the second.`, says];
        const said = state.asked ? asked : narrow ? ['The square is the new point.', 'Nobody asked yet.'] : ['The square is the new point. Nobody asked yet.'];
        said.forEach((line, at) => c.fillText(line, 12, view.height - 27 + 17 * at));
      },
      says: (state) => `${state.asked} of ${state.k} neighbours asked.`,
    },
  },
  { title: 'Asking the neighbours', steps: 25, rate: 2, charts: ['for the first kind'] },
);
```

**In practice.** Finding the nearest is how many search and suggestion systems work: each item becomes a row of numbers, and the closest rows are offered. Chat assistants that look things up often find passages the same way, and put them in the prompt.

> **Try it.** Write `kind(flower, k)`. Sort the examples by their distance, and take the most common kind among the first k.

```python start neighbours.py
import math
from collections import Counter

FLOWERS = [((1.4, 0.2), 'small'), ((1.5, 0.3), 'small'), ((1.3, 0.2), 'small'),
           ((1.7, 0.4), 'small'), ((4.5, 1.5), 'large'), ((4.1, 1.0), 'large'),
           ((3.9, 1.2), 'large'), ((1.6, 0.35), 'large')]


def kind(flower, k):
    return FLOWERS[0][1]


for (length, width), name in FLOWERS:
    print('@dot petals/' + name, length, width)
print(kind((1.6, 0.34), 1), kind((1.6, 0.34), 3), kind((4.0, 1.1), 3))
```
```python tests
check('the nearest one is odd', lambda: kind((1.6, 0.34), 1), 'large')
check('three outvote it', lambda: kind((1.6, 0.34), 3), 'small')
check('a large one', lambda: kind((4.0, 1.1), 3), 'large')
```
```done
Nothing to train, but every question looks at every example. And each has to be measured on a fair scale.
```
```python answer
import math
from collections import Counter

FLOWERS = [((1.4, 0.2), 'small'), ((1.5, 0.3), 'small'), ((1.3, 0.2), 'small'),
           ((1.7, 0.4), 'small'), ((4.5, 1.5), 'large'), ((4.1, 1.0), 'large'),
           ((3.9, 1.2), 'large'), ((1.6, 0.35), 'large')]


def kind(flower, k):
    near = sorted(FLOWERS, key=lambda one: math.dist(one[0], flower))[:k]
    return Counter(name for _, name in near).most_common(1)[0][0]
```

## On paper, along one line
The number `k` can change the answer, and it pays to see how before a program shows you. Here the flowers are measured by the length of a petal alone, so they stand on one line.

Ask about a petal 3.4 long. Find its nearest neighbours by hand, one after another, and let the first `k` of them vote.

> **Then.** Without running it, write in `PAPER` the kind it says for k = 1, 3, 5 and 9. Then run it, and let the check hold you to `kind`.

```python start petals.py
from collections import Counter

PETALS = [(1, 'small'), (2, 'small'), (3, 'large'), (4, 'small'), (6, 'large'),
          (7, 'large'), (8, 'large'), (9, 'large'), (10, 'large')]


def kind(length, k):
    near = sorted(PETALS, key=lambda one: abs(one[0] - length))[:k]
    return Counter(name for _, name in near).most_common(1)[0][0]


PAPER = {1: None, 3: None, 5: None, 9: None}       # what it says for 3.4, worked out by hand

for length, name in PETALS:
    print('@dot petals/' + name, length, 0)
```
```python tests
check('as it says, for each k', lambda: [PAPER[k] for k in (1, 3, 5, 9)], [kind(3.4, k) for k in (1, 3, 5, 9)])
check('worked out before', lambda: all(PAPER[k] in ('small', 'large') for k in PAPER))
```
```done
One odd neighbour, then the small ones round it, then the whole crowd, where large ones are more. With k as large as all the examples it says the most common kind wherever you ask, and has learned nothing.
```
```python answer
from collections import Counter

PETALS = [(1, 'small'), (2, 'small'), (3, 'large'), (4, 'small'), (6, 'large'),
          (7, 'large'), (8, 'large'), (9, 'large'), (10, 'large')]


def kind(length, k):
    near = sorted(PETALS, key=lambda one: abs(one[0] - length))[:k]
    return Counter(name for _, name in near).most_common(1)[0][0]


PAPER = {1: 'large', 3: 'small', 5: 'small', 9: 'large'}
```

## Neighbours that give a number
The same idea answers questions of how much. Take the `k` nearest examples, and give the **mean** of their answers in place of a vote.

Here are the flats of the first part again. A line through them had to be found. Neighbours need nothing found: they only look.

> **Then.** Write `price(size, k)`. Before you run it, think what it says of a flat of 200 square metres, and how a line would differ.

```python start nearflats.py
sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 355]


def price(size, k):
    return 0.0


for size in range(20, 221, 5):
    print('@line flats/neighbours', size, price(size, 3))
    print('@line flats/line', size, 3 * size + 25)
```
```python tests
check('one neighbour', lambda: price(62, 1), 215)
check('two neighbours', lambda: price(70, 2), 232.5)
check('a large flat', lambda: price(200, 3), 309)
check('a far larger one', lambda: price(1000, 3), 309)
```
```done
Past the largest flat it stays flat: neighbours never say more than they have seen. A line goes on rising, rightly or not. Each way guesses beyond the examples in its own manner.
```
```python answer
sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 355]


def price(size, k):
    near = sorted(zip(sizes, prices), key=lambda one: abs(one[0] - size))[:k]
    return sum(p for _, p in near) / k
```

# From a number to a chance
## Bending a line into a chance
A line gives any number. For yes or no we want a **chance**, from 0 to 1. So bend the line with the **sigmoid**: `1 / (1 + e^-z)`. Here `e` is a number, about 2.718, and Python writes `e^-z` as `math.exp(-z)`.

- At z = 0 it says 0.5: no idea.
- A large z comes near 1, one far below 0 near 0. It never gets there.

| z | sigmoid(z) |
|---:|---:|
| -6 | 0.002 |
| -4 | 0.018 |
| -2 | 0.119 |
| -1 | 0.269 |
| 0 | 0.500 |
| 1 | 0.731 |
| 2 | 0.881 |
| 4 | 0.982 |
| 6 | 0.998 |

The model `sigmoid(w·x + b)` is called logistic regression. In spite of its name, it sorts things into kinds. Where `w·x + b` is 0 is the **border** between them.

**In practice.** Logistic regression is still a common choice for yes or no questions, such as whether a loan will be repaid. Its weights can be read.

> **Try it.** Write `sigmoid(z)`. Then set `w` and `b` so that somebody who studied 3 hours has an even chance to pass, and 5 hours give more than 95 in a hundred.

```python start sigmoid.py
import math

w, b = 1.0, 0.0


def sigmoid(z):
    return 0.0  # placeholder: replace this line


def passes(hours):
    return sigmoid(w * hours + b)


for step in range(0, 61):
    print('@line chance', step / 10, passes(step / 10))
print(passes(3), passes(5))
```
```python tests
check('sigmoid(0)', lambda: sigmoid(0), 0.5)
check('sigmoid(2)', lambda: round(sigmoid(2), 4), 0.8808)
check('3 hours: even', lambda: abs(passes(3) - 0.5) < 0.01)
check('5 hours: nearly sure', lambda: passes(5) > 0.95)
check('1 hour: hardly', lambda: passes(1) < 0.05)
```
```done
w says how sharply it changes, and -b/w where the border is.
```
```python answer
import math

w, b = 2.0, -6.0


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


def passes(hours):
    return sigmoid(w * hours + b)
```

## Two things to go by
With two inputs the border is no longer a point but a **line**. Here a student's chance of passing goes by the hours they studied and the hours they slept: `sigmoid(1.5 · study + 1 · sleep - 12)`.

![Two inputs, and the border where the score is 0: on one side every chance is above a half, and the weights point across the line towards it](figures/ml2-border.svg)

Read the weights before you run anything. They say how much each hour counts, and so how many hours of one are worth an hour of the other.

> **Then.** Without running it, write in `PASSES` whether each of the four students has **more** than an even chance (1) or not (0). Then write in `WORTH` how many hours of sleep count as much as one of study.

```python start two.py
import math


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


def chance(study, sleep):
    return sigmoid(1.5 * study + 1 * sleep - 12)


STUDENTS = [(4, 8), (6, 2), (2, 9), (5, 7)]       # hours studied, hours slept
PASSES = [None, None, None, None]
WORTH = None

for study, sleep in STUDENTS:
    print('@dot students', study, sleep)
```
```python tests
check('the four students', lambda: PASSES, [int(chance(*one) > 0.5) for one in STUDENTS])
check('one hour of study', lambda: WORTH, 1.5)
```
```done
The third lies exactly on the border, at an even chance. Everything on one side of the line `1.5 · study + sleep = 12` is more likely to pass, and the weights tilt the line.
```
```python answer
import math


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


def chance(study, sleep):
    return sigmoid(1.5 * study + 1 * sleep - 12)


STUDENTS = [(4, 8), (6, 2), (2, 9), (5, 7)]
PASSES = [1, 0, 0, 1]
WORTH = 1.5
```

## A number too large
A model that is sure gives large scores. Ask this sigmoid about a score of -1000, and `e^1000` is more than any number the machine can hold. It breaks, where the answer is plainly 0.

There is a way round. For a score below 0, multiply above and below by `e^z`: the sigmoid is then `e^z / (1 + e^z)`, and `e^z` is small.

> **Then.** Run it and see it break. Mend `sigmoid` so that it gives the right chance for any score, large or small.

```python start large.py
import math


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


for score in (-1000, -2, 0, 2, 1000):
    print(score, sigmoid(score))
```
```python tests
check('far below 0', lambda: sigmoid(-1000), 0.0)
check('far above 0', lambda: sigmoid(1000), 1.0)
check('a little below', lambda: round(sigmoid(-2), 4), 0.1192)
check('a little above', lambda: round(sigmoid(2), 4), 0.8808)
check('the middle', lambda: sigmoid(0), 0.5)
```
```done
The libraries that train networks write their sigmoid in two halves like this. A model that works on small examples and breaks on real ones is very often a number grown too large.
```
```python answer
import math


def sigmoid(z):
    if z >= 0:
        return 1 / (1 + math.exp(-z))
    small = math.exp(z)
    return small / (1 + small)
```

# To be sure, and wrong
## A loss for chances
How wrong is a chance? If the model said 0.9 for what happened, that is good. If it said 0.01 for what happened, that is far worse than 0.4.

So the loss is **-log(the chance given to what happened)**. It is called **cross-entropy**. The log is `math.log`. `chance` is the chance of a yes, a truth of 1: where the truth is 0, the chance given to what happened is `1 - chance`.

- Said 1.0: the loss is 0.
- Said 0.5: 0.69. That is a coin.
- Said 0.01: 4.6. Being sure and wrong costs most.

Now the surprise. Work out the slope of all this, and it comes to the same as before: `(chance - truth) · x`.

**In practice.** Cross-entropy is the loss most classifiers are trained with. Language models use it too: at each word, the loss is minus the log of the chance they gave the word that really came next.

> **Try it.** Write `loss(chance, truth)`, and the line that learns `w` and `b`.

```python start entropy.py
import math

HOURS = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0]
PASSED = [0, 0, 0, 0, 1, 0, 1, 1, 1, 1]


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


def loss(chance, truth):
    return 0.0


w, b = 0.0, 0.0
for round in range(3001):
    for x, y in zip(HOURS, PASSED):
        chance = sigmoid(w * x + b)
        # go against the slope, with a rate of 0.05
    if round % 100 == 0:
        all = [loss(sigmoid(w * x + b), y) for x, y in zip(HOURS, PASSED)]
        print('@line loss', round, sum(all) / 10)
print('the border is at', -b / w if w else '?', 'hours')
```
```python tests
check('said 0.9, and it was so', lambda: loss(0.9, 1), 0.10536051565782628)
check('said 0.9, and it was not', lambda: loss(0.9, 0), 2.302585092994046)
check('the border lies between 2.5 and 3', lambda: 2.5 < -b / w < 3)
check('more hours help', lambda: w > 1)
```
```done
Every language model is trained with this loss: the chance it gave to the word that came next.
```
```python answer
import math

HOURS = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0]
PASSED = [0, 0, 0, 0, 1, 0, 1, 1, 1, 1]


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


def loss(chance, truth):
    return -math.log(chance if truth else 1 - chance)


w, b = 0.0, 0.0
for _ in range(3001):
    for x, y in zip(HOURS, PASSED):
        chance = sigmoid(w * x + b)
        w -= 0.05 * (chance - y) * x
        b -= 0.05 * (chance - y)
```

## Why not the squares again?
The squares of part one would also say how wrong a chance is. They are not used here, and the slope shows why.

Take a model that is sure and wrong: its score `z` is -6, so its chance is 0.00247, and the truth is 1. How hard does each loss pull `z` up? The slope of cross-entropy, by `z`, is `chance - truth`. The slope of the square is `2 · (chance - truth) · chance · (1 - chance)`.

First the losses themselves, for the chance given to what happened. See it as a chart: the square never costs more than 1, however sure and wrong.

| Chance given to what happened | Cross-entropy | Square |
|---:|---:|---:|
| 0.01 | 4.61 | 0.98 |
| 0.05 | 3.00 | 0.90 |
| 0.1 | 2.30 | 0.81 |
| 0.25 | 1.39 | 0.56 |
| 0.5 | 0.69 | 0.25 |
| 0.75 | 0.29 | 0.06 |
| 0.9 | 0.11 | 0.01 |
| 0.99 | 0.01 | 0.00 |

> **Then.** Write both slopes as functions of `z` and the truth. Then set `PULLS` to how many times harder cross-entropy pulls at `z = -6`, to the nearest whole number.

```python start pull.py
import math


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


def slope_entropy(z, truth):
    return 0.0


def slope_square(z, truth):
    return 0.0


PULLS = None
for i in range(0, 81):
    z = i / 10 - 8
    print('@line pull/entropy', z, abs(slope_entropy(z, 1)))
    print('@line pull/square', z, abs(slope_square(z, 1)))
```
```python tests
felt = lambda f, z, e=1e-6: (f(z + e) - f(z - e)) / (2 * e)
check('the entropy, as felt', lambda: round(slope_entropy(-6, 1), 5), round(felt(lambda z: -math.log(sigmoid(z)), -6), 5))
check('the square, as felt', lambda: round(slope_square(-6, 1), 5), round(felt(lambda z: (sigmoid(z) - 1) ** 2, -6), 5))
check('the square for a truth of 0', lambda: round(slope_square(1, 0), 5), round(felt(lambda z: sigmoid(z) ** 2, 1), 5))
check('how much harder', lambda: PULLS, 203)
```
```done
Two hundred times. The square goes quiet just where the model is most wrong, since the sigmoid is flat there. Cross-entropy cancels that flatness, and pulls hardest where the mistake is worst.
```
```python answer
import math


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


def slope_entropy(z, truth):
    return sigmoid(z) - truth


def slope_square(z, truth):
    chance = sigmoid(z)
    return 2 * (chance - truth) * chance * (1 - chance)


PULLS = 203
```

## Right more often, or surer?
Two models are asked about ten people who all passed. Model A says 0.6 for every one. Model B says 0.99 for nine of them, and 0.4 for the tenth.

Calling a chance above 0.5 a yes, one of them is right ten times and the other nine. But the loss asks something else.

> **Then.** Write `mean_loss(chances, truths)`. Before you run it, write in `MORE_RIGHT` and in `LOWER_LOSS` which of the two models, `'A'` or `'B'`, each one prefers.

```python start surer.py
import math


def loss(chance, truth):
    return -math.log(chance if truth else 1 - chance)


def mean_loss(chances, truths):
    return 0.0


A = [0.6] * 10
B = [0.99] * 9 + [0.4]
MORE_RIGHT = None
LOWER_LOSS = None

for name, said in (('A', A), ('B', B)):
    print(name, 'right', sum(one > 0.5 for one in said), 'of 10, loss', mean_loss(said, [1] * 10))
```
```python tests
check('the mean loss', lambda: round(mean_loss([0.9, 0.2], [1, 0]), 6), round((-math.log(0.9) - math.log(0.8)) / 2, 6))
check('more often right', lambda: MORE_RIGHT, 'A')
check('the lower loss', lambda: LOWER_LOSS, 'B')
```
```done
B is wrong once and still far better by the loss: it is sure where it is right, and only a little wrong where it is wrong. That is why models are trained on the loss, and judged on what people need.
```
```python answer
import math


def loss(chance, truth):
    return -math.log(chance if truth else 1 - chance)


def mean_loss(chances, truths):
    return sum(loss(c, t) for c, t in zip(chances, truths)) / len(chances)


MORE_RIGHT = 'A'
LOWER_LOSS = 'B'
```

# "99 in a hundred right"
## When being right misleads
One person in a hundred has an illness. A test that always says "healthy" is right 99 times in a hundred, and useless. So **accuracy** alone can fool you.

Ask two questions instead:

- **Precision**: of those it called ill, how many were?
- **Recall**: of those who were ill, how many did it find?

![What the test said against what was so: precision reads along the row it called ill, recall down the column of those who were ill](figures/ml2-confusion.svg)

One is easily had at the cost of the other. Call everyone ill, and recall is perfect. **F1** is high only where both are: `2·p·r / (p + r)`.

**In practice.** A spam filter cares most about precision, since a good mail lost is worse than spam let through. Screening for an illness cares most about recall, since a missed case is worse than a second test.

> **Try it.** Write `measure(said, true)`, which gives precision, recall and F1. Where nothing can be divided, it is 0.

```python start measure.py
def measure(said, true):
    """Two lists of 0 and 1."""
    return 0.0, 0.0, 0.0


true = [1, 1, 1, 1, 0, 0, 0, 0, 0, 0]
said = [1, 1, 0, 0, 1, 0, 0, 0, 0, 0]
print('right:', sum(a == b for a, b in zip(said, true)) / 10)
print(measure(said, true))
```
```python tests
check('two found of four, one false alarm', lambda: [round(one, 3) for one in measure([1, 1, 0, 0, 1, 0, 0, 0, 0, 0], [1, 1, 1, 1, 0, 0, 0, 0, 0, 0])], [0.667, 0.5, 0.571])
check('always healthy', lambda: measure([0, 0, 0], [0, 1, 0]), (0, 0, 0))
check('perfect', lambda: measure([1, 0], [1, 0]), (1, 1, 1))
```
```done
Which of the two matters more is no question of mathematics: ask what a false alarm costs, and what a miss costs.
```
```python answer
def measure(said, true):
    hit = sum(s and t for s, t in zip(said, true))
    p = hit / sum(said) if sum(said) else 0
    r = hit / sum(true) if sum(true) else 0
    return p, r, 2 * p * r / (p + r) if p + r else 0
```

## Where to draw the line, and what it costs
Most models give a score, not a yes or no. Somebody chooses the **cut**: at or above it, the model says ill. Run it: precision and recall move as the cut moves, one up as the other comes down.

Or play the cut sliding down over people's scores below, and watch the two lines cross.

```sim
// A cut slides down over the scores of the ill and the healthy: watch recall climb as more are called ill, while precision falls once the healthy are called too.
// The more the two kinds' scores overlap, the sooner precision gives way.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'overlap', kind: 'number', default: 0.15, range: [0.03, 0.35, 0.01], says: 'How widely the scores stray' },
          { name: 'people', kind: 'number', default: 80, range: [20, 200, 10], says: 'How many people are scored' },
        ],
        measures: [{ name: 'precision' }, { name: 'recall' }],
      },
      init(params, seed) {
        let random = seed;
        const next = () => {
          const [one, after] = drawn(random);
          random = after;
          return one;
        };
        const gauss = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
        const people = [];
        for (let n = 0; n < params.people; n += 1) {
          const ill = next() < 0.3;
          people.push({ ill, score: Math.min(1, Math.max(0, (ill ? 0.65 : 0.35) + params.overlap * gauss())) });
        }
        return { people, cut: 1.02 };
      },
      step: (state) => ({ ...state, cut: Math.max(-0.02, state.cut - 0.02) }),
      measures(state) {
        const called = state.people.filter((one) => one.score >= state.cut);
        const found = called.filter((one) => one.ill).length;
        const ill = state.people.filter((one) => one.ill).length;
        return { precision: called.length ? found / called.length : 0, recall: ill ? found / ill : 0 };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const x = (v) => 20 + v * (view.width - 40);
        const rows = { true: view.height * 0.3, false: view.height * 0.62 };
        state.people.forEach((one, at) => {
          const called = one.score >= state.cut;
          c.fillStyle = one.ill ? view.look.inks[1] : view.look.inks[0];
          c.globalAlpha = called ? 1 : 0.35;
          c.fillRect(x(one.score) - 3, rows[one.ill] + ((at * 7) % 21) - 10, 6, 6);
        });
        c.globalAlpha = 1;
        c.strokeStyle = view.look.accent;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x(state.cut), 20);
        c.lineTo(x(state.cut), view.height - 40);
        c.stroke();
        c.fillStyle = view.look.dim;
        c.font = '12px sans-serif';
        c.fillText('ill', 20, rows.true - 18);
        c.fillText('healthy', 20, rows.false - 18);
        const called = state.people.filter((one) => one.score >= state.cut);
        const found = called.filter((one) => one.ill).length;
        const ill = state.people.filter((one) => one.ill).length;
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = `cut ${Math.max(0, state.cut).toFixed(2)}: ${called.length} called ill,\n${found} of the ${ill} ill found`;
        // On a narrow phone it goes in two lines, clear of the cut.
        if (view.width < 332) said.split('\n').forEach((line, at) => c.fillText(line, 20, view.height - 26 + 17 * at));
        else c.fillText(said.replace('\n', ' '), 20, view.height - 14);
      },
      says: (state) => `The cut stands at ${Math.max(0, state.cut).toFixed(2)}.`,
    },
  },
  { title: 'Sliding the cut', steps: 52, rate: 6, charts: ['precision', 'recall'] },
);
```

So where should it go? F1 counts a miss and a false alarm as equally bad, and they seldom are. A missed illness may cost ten times what a second test does. Put a price on each, and choose the cut whose mistakes cost least.

> **Then.** Write `cheapest(scores, true, miss, alarm)`: of the scores, used as cuts, the one whose misses times `miss` and false alarms times `alarm` add up to the least. Does it move when the prices swap?

```python start cut.py on
def cheapest(scores, true, miss, alarm):
    return scores[0]


SCORES = [0.95, 0.9, 0.8, 0.7, 0.6, 0.55, 0.4, 0.3, 0.2, 0.1]
ILL = [1, 1, 0, 1, 1, 0, 0, 1, 0, 0]
for cut in SCORES:
    p, r, f = measure([int(s >= cut) for s in SCORES], ILL)
    print('@line cuts/precision', cut, p)
    print('@line cuts/recall', cut, r)
print('a miss costs 10:  ', cheapest(SCORES, ILL, 10, 1))
print('an alarm costs 10:', cheapest(SCORES, ILL, 1, 10))
```
```python tests
S, I = [0.95, 0.9, 0.8, 0.7, 0.6, 0.55, 0.4, 0.3, 0.2, 0.1], [1, 1, 0, 1, 1, 0, 0, 1, 0, 0]
check('where a miss is dear', lambda: cheapest(S, I, 10, 1), 0.3)
check('where an alarm is dear', lambda: cheapest(S, I, 1, 10), 0.9)
check('where both cost the same', lambda: cheapest(S, I, 1, 1), 0.6)
check('another four', lambda: cheapest([0.9, 0.5, 0.4, 0.1], [0, 1, 1, 0], 1, 1), 0.4)
```
```done
The same model and the same scores, and three cuts. Where both cost the same, the cheapest cut is also the one F1 likes best. Choosing the cut is a question of what the mistakes cost, and that is for the people who pay for them.
```
```python answer
def measure(said, true):
    hit = sum(s and t for s, t in zip(said, true))
    p = hit / sum(said) if sum(said) else 0
    r = hit / sum(true) if sum(true) else 0
    return p, r, 2 * p * r / (p + r) if p + r else 0


def cheapest(scores, true, miss, alarm):
    def cost(cut):
        said = [int(s >= cut) for s in scores]
        missed = sum(1 for s, t in zip(said, true) if t and not s)
        alarms = sum(1 for s, t in zip(said, true) if s and not t)
        return missed * miss + alarms * alarm
    return min(scores, key=cost)
```

# Spam by counting
## Bayes, word by word
How likely is a mail with the word "win" spam? **Bayes**: how common is spam, times how common "win" is in spam. Do the same for good mail, and see which is larger.

```diagram
title: Naive Bayes judging one mail: each kind gets a score from its own counts, and the larger wins
mail[A mail]:::0 --> words(Its words)
words --> spam[Spam: log of how common spam is, plus log of each word's chance]:::1
words --> good[Good: the same, from good mail]:::2
spam --> which{Which is larger?}
good --> which
which --> said(Spam, or good):::3
```

With many words, multiply all their chances. That pretends that words do not go together, which is wrong, and so it is called **naive**. It works well all the same.

Two tricks: add up logarithms, since a product of many small numbers becomes 0. And add 1 to each count, so that a word never seen before does not rule everything out.

A kind is as common as its share of the mails. "All words of the kind" counts repeats too, and `ALL` is how many different words there are.

**In practice.** Naive Bayes was among the first spam filters in wide use. It is still a quick first model for sorting text.

> **Try it.** Write `score(words, kind)`: the log of how common the kind is, plus the log of each word's chance.

```python start bayes.py
import math
from collections import Counter

MAILS = [('win money now', 'spam'), ('win a free prize', 'spam'), ('free money', 'spam'),
         ('lunch at noon', 'good'), ('see you at lunch', 'good'),
         ('the report is free to read', 'good'), ('can we move the meeting', 'good')]
counts = {'spam': Counter(), 'good': Counter()}
for text, kind in MAILS:
    counts[kind].update(text.split())
ALL = len({word for one in counts.values() for word in one})


def score(words, kind):
    # the chance of a word: (its count + 1) / (all words of the kind + ALL)
    return 0.0


def judge(text):
    return max(counts, key=lambda kind: score(text.split(), kind))


for text in ['free prize money', 'lunch meeting', 'win lunch']:
    print(text, '->', judge(text))
```
```python tests
check('score of "win" as spam', lambda: score(['win'], 'spam'), math.log(3 / 7) + math.log(3 / (9 + ALL)))
check('free prize money', lambda: judge('free prize money'), 'spam')
check('lunch meeting', lambda: judge('lunch meeting'), 'good')
check('a word nobody has seen', lambda: judge('lunch zebra'), 'good')
```
```done
For years this is what kept your mailbox clean.
```
```python answer
import math
from collections import Counter

MAILS = [('win money now', 'spam'), ('win a free prize', 'spam'), ('free money', 'spam'),
         ('lunch at noon', 'good'), ('see you at lunch', 'good'),
         ('the report is free to read', 'good'), ('can we move the meeting', 'good')]
counts = {'spam': Counter(), 'good': Counter()}
for text, kind in MAILS:
    counts[kind].update(text.split())
ALL = len({word for one in counts.values() for word in one})


def score(words, kind):
    own = sum(k == kind for _, k in MAILS) / len(MAILS)
    total = sum(counts[kind].values())
    return math.log(own) + sum(math.log((counts[kind][word] + 1) / (total + ALL)) for word in words)


def judge(text):
    return max(counts, key=lambda kind: score(text.split(), kind))
```

## How small is too small?
Why add logarithms, and not multiply the chances? Each word's chance is small, and a long mail has many words. Multiply enough small numbers, and the machine rounds the product to exactly 0. Then every kind scores 0, and none can be told from the other.

> **Then.** Find `ZERO_AT`: the fewest chances of 0.01 whose product is exactly 0. Let the machine count it, with a loop. Then write `log_score(chances)`, which adds up their logarithms.

```python start small.py
import math

ZERO_AT = None


def log_score(chances):
    return 0.0


print('500 words, multiplied:', math.prod([0.01] * 500))
print('500 words, logarithms:', log_score([0.01] * 500))
```
```python tests
check('where the product becomes 0', lambda: (math.prod([0.01] * ZERO_AT), math.prod([0.01] * (ZERO_AT - 1)) > 0), (0.0, True))
check('the logarithms of 500', lambda: round(log_score([0.01] * 500), 6), round(500 * math.log(0.01), 6))
check('of two', lambda: log_score([0.5, 0.25]), math.log(0.125))
```
```done
A mail of 162 words would have scored 0 for every kind. Its logarithm is only a large negative number, and two of them can still be compared.
```
```python answer
import math

ZERO_AT = 1
while math.prod([0.01] * ZERO_AT) > 0:
    ZERO_AT += 1


def log_score(chances):
    return sum(math.log(one) for one in chances)
```

## Which words give it away
A model of counting can be read. The words that tell spam best are those far more likely in spam than in good mail: their chance in spam, over their chance in good mail, is large.

A word may be common in spam and tell little, because it is just as common in good mail.

> **Then.** Write `telling(n)`: the `n` words whose chance in spam over their chance in good mail is largest, the most telling first, and words that tie in the order of the alphabet. Is "free" among the first five?

```python start telling.py
from collections import Counter

MAILS = [('win money now', 'spam'), ('win a free prize', 'spam'), ('free money', 'spam'),
         ('lunch at noon', 'good'), ('see you at lunch', 'good'),
         ('the report is free to read', 'good'), ('can we move the meeting', 'good')]
counts = {'spam': Counter(), 'good': Counter()}
for text, kind in MAILS:
    counts[kind].update(text.split())
ALL = len({word for one in counts.values() for word in one})


def chance(word, kind):
    return (counts[kind][word] + 1) / (sum(counts[kind].values()) + ALL)


def telling(n):
    return []


print(telling(5))
```
```python tests
_every_word = sorted({w for one in counts.values() for w in one})
ratio = lambda w: chance(w, 'spam') / chance(w, 'good')
check('the two most telling', lambda: telling(2), ['money', 'win'])
check('the first five', lambda: telling(5), sorted(_every_word, key=lambda w: (-ratio(w), w))[:5])
check('free is not among them', lambda: 'free' not in telling(5))
```
```done
"Free" came twice in spam, and once in good mail, so it tells less than "prize", seen once in spam and never in good mail. To read a model is to look for what it goes by, and whether that is what you would go by.
```
```python answer
from collections import Counter

MAILS = [('win money now', 'spam'), ('win a free prize', 'spam'), ('free money', 'spam'),
         ('lunch at noon', 'good'), ('see you at lunch', 'good'),
         ('the report is free to read', 'good'), ('can we move the meeting', 'good')]
counts = {'spam': Counter(), 'good': Counter()}
for text, kind in MAILS:
    counts[kind].update(text.split())
ALL = len({word for one in counts.values() for word in one})


def chance(word, kind):
    return (counts[kind][word] + 1) / (sum(counts[kind].values()) + ALL)


def telling(n):
    words = sorted({word for one in counts.values() for word in one})
    return sorted(words, key=lambda word: (-chance(word, 'spam') / chance(word, 'good'), word))[:n]
```

## The same word, again and again
A spammer has read this lesson. To a mail of `free prize money` he adds `lunch`, five times. Each `lunch` counts once more for good mail, as if every one were fresh news, and the mail slips through.

That is the naive part at its worst: the copies of a word are taken to be apart, and they are not. One mend is to count each word of a mail once, however often it comes.

> **Further.** Write `once(text)`, which judges as `judge` does, but from each word of the mail counted once. Does it catch the spammer? And what becomes of `free free free meeting`?

```python start once.py
import math
from collections import Counter

MAILS = [('win money now', 'spam'), ('win a free prize', 'spam'), ('free money', 'spam'),
         ('lunch at noon', 'good'), ('see you at lunch', 'good'),
         ('the report is free to read', 'good'), ('can we move the meeting', 'good')]
counts = {'spam': Counter(), 'good': Counter()}
for text, kind in MAILS:
    counts[kind].update(text.split())
ALL = len({word for one in counts.values() for word in one})


def score(words, kind):
    own = sum(k == kind for _, k in MAILS) / len(MAILS)
    total = sum(counts[kind].values())
    return math.log(own) + sum(math.log((counts[kind][word] + 1) / (total + ALL)) for word in words)


def judge(text):
    return max(counts, key=lambda kind: score(text.split(), kind))


def once(text):
    return judge(text)


ASKED = ['free prize money ' + 'lunch ' * 5, 'free free free meeting', 'win money now']
for text in ASKED:
    print(text, '->', judge(text), '  counted once:', once(text))
```
```python tests
check('the spammer is caught', lambda: once('free prize money lunch lunch lunch lunch lunch'), 'spam')
check('three frees are one free', lambda: once('free free free meeting'), 'good')
check('a word said three times still counts once', lambda: once('win win win lunch'), 'spam')
check('a mail with no word twice is judged as before', lambda: [once(t) for t in ('win money now', 'lunch at noon')], ['spam', 'good'])
check('and judge is as it was', lambda: judge('free prize money lunch lunch lunch lunch lunch'), 'good')
```
```done
Five lunches outvoted three words of spam, and three frees outvoted a meeting. Counted once, each word has one say. Filters that came later also asked which words come together, which a naive model never does.
```
```python answer
import math
from collections import Counter

MAILS = [('win money now', 'spam'), ('win a free prize', 'spam'), ('free money', 'spam'),
         ('lunch at noon', 'good'), ('see you at lunch', 'good'),
         ('the report is free to read', 'good'), ('can we move the meeting', 'good')]
counts = {'spam': Counter(), 'good': Counter()}
for text, kind in MAILS:
    counts[kind].update(text.split())
ALL = len({word for one in counts.values() for word in one})


def score(words, kind):
    own = sum(k == kind for _, k in MAILS) / len(MAILS)
    total = sum(counts[kind].values())
    return math.log(own) + sum(math.log((counts[kind][word] + 1) / (total + ALL)) for word in words)


def judge(text):
    return max(counts, key=lambda kind: score(text.split(), kind))


def once(text):
    return max(counts, key=lambda kind: score(set(text.split()), kind))
```
