workspace: ml | Machine learning
project: ml3 | 3 · Will it hold?

# Keep some back
## An exam it has not seen
A model that has seen the answers is no more tested than a pupil who was given the exam the day before. What counts is how it does on examples **it has never seen**.

So before anything else, put some aside: the **test set**. Learn from the rest only.

They must be mixed first. Data often comes sorted, by date or by kind, and the last fifth may be quite unlike the rest. And mix it the same way each time, so that you can repeat it.

```diagram
across
title: Mix once with a seed, cut once, and let the test rows meet the model only at the end
all[All rows]:::7 -- mixed, with a seed --> mixed[Mixed rows]
mixed -- four fifths --> learn[Rows to learn from]:::0
mixed -- one fifth --> test[Test rows]:::2
learn -- learned from --> model(The model):::3
model -- tested once --> score(Its score):::4
test --> score
```

**In practice.** Contests for models often keep their test answers hidden, so that nobody can tune a model to them. A score means little unless measured on rows held back.

> **Try it.** Write `split(rows, part, seed)`: two lists, the second with `part` of all rows. Every row is in exactly one, and the given list stays as it was.

```python start split.py
import random


def split(rows, part=0.2, seed=0):
    return [], []  # placeholder: replace this line


train, test = split(list(range(20)))
print('learn from', train)
print('test on   ', test)
```
```python tests
rows = list(range(100))
check('how many are in each', lambda: [len(one) for one in split(rows)], [80, 20])
check('each in one of them', lambda: sorted(split(rows)[0] + split(rows)[1]), list(range(100)))
check('mixed', lambda: split(rows)[1] != list(range(80, 100)))
check('the same each time', lambda: split(rows, 0.2, 3) == split(rows, 0.2, 3))
check('another seed, another split', lambda: split(rows, 0.2, 3) != split(rows, 0.2, 4))
check('what was given is as it was', lambda: rows, list(range(100)))
```
```done
The test set is looked at once, at the very end. Whoever looks again and again, and changes things, has learned from it.
```
```python answer
import random


def split(rows, part=0.2, seed=0):
    mixed = list(rows)
    random.Random(seed).shuffle(mixed)
    at = len(mixed) - round(len(mixed) * part)
    return mixed[:at], mixed[at:]
```

## A rare kind, kept in proportion
Mixing at random is fair on the whole, and unfair to what is rare. Where one row in ten is of a rare kind, a test set of 20 may hold one of them, or none, or five. A score on it then says little about the rare kind.

So split each kind by itself: mix its rows, and put the same share of them aside.

> **Then.** Write `stratified(rows, kinds, part, seed)`, which splits the rows of each kind as `split` does, and gives back the rows to learn from and the rows to test on.

```python start stratified.py
import random


def stratified(rows, kinds, part=0.2, seed=0):
    return rows, []


rows = list(range(100))
kinds = ['rare' if i % 10 == 0 else 'common' for i in rows]
train, test = stratified(rows, kinds)
print('rare ones to test on:', [i for i in test if kinds[i] == 'rare'])
```
```python tests
rows = list(range(100))
kinds = ['rare' if i % 10 == 0 else 'common' for i in rows]
rare = lambda some: sum(kinds[i] == 'rare' for i in some)
check('a fifth of the rare ones', lambda: rare(stratified(rows, kinds)[1]), 2)
check('and a fifth of the rest', lambda: len(stratified(rows, kinds)[1]) - rare(stratified(rows, kinds)[1]), 18)
check('each row in one of them', lambda: sorted(sum(stratified(rows, kinds), [])), rows)
check('mixed', lambda: stratified(rows, kinds, 0.2, 1)[1] != stratified(rows, kinds, 0.2, 2)[1])
check('the same each time', lambda: stratified(rows, kinds, 0.2, 3) == stratified(rows, kinds, 0.2, 3))
```
```done
Two of the ten rare ones, every time. A split kept in proportion like this is called stratified, and it matters most where one kind is rare.
```
```python answer
import random


def stratified(rows, kinds, part=0.2, seed=0):
    mixer = random.Random(seed)
    train, test = [], []
    for kind in sorted(set(kinds)):
        mine = [row for row, one in zip(rows, kinds) if one == kind]
        mixer.shuffle(mine)
        at = len(mine) - round(len(mine) * part)
        train += mine[:at]
        test += mine[at:]
    return train, test
```

## How far to trust a score
A score from a test set is itself a guess, and it swings with which rows happened to be put aside.

Here is a model that is right 8 times in 10, as a coin that falls right with a chance of 0.8. Test it on 20 rows, many times over, and the share it gets right changes from one test set to the next.

`right` asks for a `mixer`: make one with `random.Random(seed)`, once, before the first test set. It gives the same numbers again for the same seed. How far the shares usually stray from their mean is their standard deviation: `statistics.pstdev` works it out.

> **Then.** Write `spread(n)`: give the model 500 test sets of `n` rows, and the spread (the standard deviation) of the share it got right. How many times as many rows halve the spread?

```python start swing.py
import random
import statistics


def right(mixer):
    return mixer.random() < 0.8       # one row, right with a chance of 0.8


def spread(n, times=500, seed=0):
    return 0.0


HALVED_BY = None      # how many times as many rows halve the spread
for n in (10, 20, 40, 80, 160, 320):
    print('@line spread', n, spread(n))
```
```python tests
check('20 rows', lambda: 0.07 < spread(20) < 0.11)
check('200 rows', lambda: 0.024 < spread(200) < 0.034)
check('another seed, another count', lambda: spread(20, 500, 1) != spread(20, 500, 2))
check('to halve it', lambda: HALVED_BY, 4)
```
```done
Four times the rows for half the swing: it falls as one over the square root of n. A score of 0.80 on 20 rows may well be 0.70 or 0.90, which is why small test sets settle little.
```
```python answer
import random
import statistics


def right(mixer):
    return mixer.random() < 0.8


def spread(n, times=500, seed=0):
    mixer = random.Random(seed)
    shares = [sum(right(mixer) for _ in range(n)) / n for _ in range(times)]
    return statistics.pstdev(shares)


HALVED_BY = 4
```

# Learning by heart
## Too many open numbers
Ten points from a gentle curve, with a little noise. A curve with 10 open numbers can go **exactly** through all of them, and between them it swings wildly. It has learned the noise by heart. This is **overfitting**.

The curves here are **polynomials**, such as 2 + 3x + 4x²: three open numbers, and a highest power, the **degree**, of 2. So 10 make degree 9. `fit` finds the best curve of a degree, and need not be read.

![Ten noisy points from a gentle curve: a curve of 4 numbers follows the trend, and a curve of 10 goes through every point and swings between them](figures/ml3-heart.svg)

The chart, made from 12 points, shows both losses as the curve is given more numbers:

- On what it learned from, the loss only falls.
- On new points it falls, and then **rises**.

Where they part, learning turned into remembering.

**In practice.** People training a network watch both losses as it learns, and often stop when the one on new data starts to rise. Large language models can learn passages of their training text by heart, and repeat them word for word.

> **Try it.** Write `best_degree()`: the degree from 1 to 9 whose loss on the new points is the least.

```python start heart.py
import math
import random

random.seed(7)
curve = lambda x: math.sin(3 * x)
def points(n):
    xs = [random.random() * 2 for _ in range(n)]
    return [(x, curve(x) + random.gauss(0, 0.2)) for x in xs]


seen, fresh = points(12), points(200)


def fit(degree):
    """The best polynomial through the seen points, as a list of numbers."""
    n = degree + 1
    a = [[sum(x ** (i + j) for x, _ in seen) for j in range(n)] + [sum(y * x ** i for x, y in seen)]
         for i in range(n)]
    for i in range(n):
        p = max(range(i, n), key=lambda r: abs(a[r][i]))
        a[i], a[p] = a[p], a[i]
        for r in range(n):
            if r != i:
                f = a[r][i] / a[i][i]
                a[r] = [u - f * v for u, v in zip(a[r], a[i])]
    return [a[i][n] / a[i][i] for i in range(n)]


def loss(w, rows):
    return sum((sum(c * x ** i for i, c in enumerate(w)) - y) ** 2 for x, y in rows) / len(rows)


def best_degree():
    return 10


for degree in range(1, 10):
    w = fit(degree)
    print('@line loss/seen', degree, min(1, loss(w, seen)))
    print('@line loss/new', degree, min(1, loss(w, fresh)))
print('best:', best_degree())
```
```python tests
check('the least on new points', lambda: best_degree(), min(range(1, 10), key=lambda d: loss(fit(d), fresh)))
```
```done
A model may be too simple, or too clever. You cannot tell from what it has seen.
```
```python answer
import math
import random

random.seed(7)
curve = lambda x: math.sin(3 * x)
def points(n):
    xs = [random.random() * 2 for _ in range(n)]
    return [(x, curve(x) + random.gauss(0, 0.2)) for x in xs]


seen, fresh = points(12), points(200)


def fit(degree):
    n = degree + 1
    a = [[sum(x ** (i + j) for x, _ in seen) for j in range(n)] + [sum(y * x ** i for x, y in seen)]
         for i in range(n)]
    for i in range(n):
        p = max(range(i, n), key=lambda r: abs(a[r][i]))
        a[i], a[p] = a[p], a[i]
        for r in range(n):
            if r != i:
                f = a[r][i] / a[i][i]
                a[r] = [u - f * v for u, v in zip(a[r], a[i])]
    return [a[i][n] / a[i][i] for i in range(n)]


def loss(w, rows):
    return sum((sum(c * x ** i for i, c in enumerate(w)) - y) ** 2 for x, y in rows) / len(rows)


def best_degree():
    return min(range(1, 10), key=lambda degree: loss(fit(degree), fresh))
```

## Stop before it remembers
A network is not given a degree. It is given many steps of learning, and with every step it fits what it has seen more closely. So watch the loss on new rows as it learns, and stop where it was least.

Play it. The curve first follows the trend, then bends to reach each point, and the two losses part.

```sim
// Learning by heart, step by step: twenty bumps learn a few noisy points by gradient descent. Watch the curve: at first it
// follows the trend, later it bends to reach each point. Watch the chart: the loss on the points keeps falling, and the
// loss on new points falls, stops, and rises again. Where it is least is where to stop.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'points', kind: 'number', default: 14, range: [5, 30, 1], says: 'How many noisy points it learns from' },
          { name: 'noise', kind: 'number', default: 0.3, range: [0, 0.6, 0.05], says: 'How far the points stray from the curve' },
        ],
        measures: [{ name: 'seen' }, { name: 'new' }],
      },
      init(params, seed) {
        let random = seed;
        const next = () => {
          const [value, after] = drawn(random);
          random = after;
          return value;
        };
        const centres = Array.from({ length: 20 }, (_, i) => (2 * i) / 19);
        const bumps = (x) => centres.map((c) => Math.exp(-(((x - c) / 0.1) ** 2)));
        const rows = Array.from({ length: params.points }, () => {
          const x = next() * 2;
          const gauss = Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
          return { x, y: Math.sin(3 * x) + params.noise * gauss, f: bumps(x) };
        });
        const fresh = Array.from({ length: 101 }, (_, i) => ({ x: i / 50, y: Math.sin((3 * i) / 50), f: bumps(i / 50) }));
        return { rows, fresh, w: centres.map(() => 0), rounds: 0 };
      },
      step(state) {
        let w = state.w;
        const n = state.rows.length;
        for (let t = 0; t < 4; t += 1) {
          const slope = w.map(() => 0);
          for (const row of state.rows) {
            const error = row.f.reduce((sum, v, i) => sum + v * w[i], 0) - row.y;
            row.f.forEach((v, i) => (slope[i] += (2 * error * v) / n));
          }
          w = w.map((one, i) => one - 0.12 * slope[i]);
        }
        return { ...state, w, rounds: state.rounds + 4 };
      },
      measures(state) {
        const loss = (rows) => rows.reduce((sum, row) => sum + (row.f.reduce((s, v, i) => s + v * state.w[i], 0) - row.y) ** 2, 0) / rows.length;
        return { seen: loss(state.rows), new: loss(state.fresh) };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const at = (x, y) => [24 + ((view.width - 48) * x) / 2, (view.height - 30 - foot) / 2 - ((view.height - 30 - foot) / 5) * Math.max(-2.2, Math.min(2.2, y))];
        c.strokeStyle = view.look.faint;
        c.lineWidth = 6;
        c.beginPath();
        state.fresh.forEach((row, i) => (i ? c.lineTo(...at(row.x, row.y)) : c.moveTo(...at(row.x, row.y))));
        c.stroke();
        c.strokeStyle = view.look.accent;
        c.lineWidth = 2;
        c.beginPath();
        for (let i = 0; i <= 200; i += 1) {
          const x = i / 100;
          const y = state.w.reduce((sum, one, k) => sum + one * Math.exp(-(((x - (2 * k) / 19) / 0.1) ** 2)), 0);
          if (i) c.lineTo(...at(x, y));
          else c.moveTo(...at(x, y));
        }
        c.stroke();
        c.fillStyle = view.look.ink;
        for (const row of state.rows) {
          const [x, y] = at(row.x, row.y);
          c.fillRect(x - 3, y - 3, 6, 6);
        }
        c.font = '13px sans-serif';
        c.fillText(`${state.rounds} rounds of learning:`, 12, view.height - 27 - foot);
        const said = 'the wide pale line is the curve\nthe points came from';
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 10 - foot + 17 * at));
      },
      says: (state) => `${state.rounds} rounds of learning.`,
    },
  },
  { title: 'When to stop', steps: 160, rate: 10, charts: ['seen', 'new'] },
);
```

The loss swings a little from step to step. So do not stop at the first rise: wait a few steps, the **patience**, for a new best.

> **Then.** Write `stop_at(losses, patience)`: go through the losses in order, stop once `patience` of them have passed with no new best, and give the place of the best one seen.

```python start patience.py
def stop_at(losses, patience):
    return 0


LOSSES = [0.9, 0.6, 0.45, 0.4, 0.38, 0.39, 0.37, 0.4, 0.42, 0.41, 0.45, 0.5, 0.36]
for at, one in enumerate(LOSSES):
    print('@line loss/new-rows', at, one)
print('stop, and keep the weights of step', stop_at(LOSSES, 3))
```
```python tests
L = [0.9, 0.6, 0.45, 0.4, 0.38, 0.39, 0.37, 0.4, 0.42, 0.41, 0.45, 0.5, 0.36]
check('with a patience of 3', lambda: stop_at(L, 3), 6)
check('with no patience to speak of', lambda: stop_at(L, 1), 4)
check('with a patience that outlasts it', lambda: stop_at(L, 10), 12)
check('a loss that only falls', lambda: stop_at([3, 2, 1], 2), 2)
check('a new best starts the count again', lambda: stop_at([5, 4, 4.5, 3, 3.5, 2], 2), 5)
check('the first loss is the first best, and is not waited for: one rise, then a new best', lambda: stop_at([3, 4, 2], 2), 2)
```
```done
With a patience of 3 it stops at step 9 and keeps step 6, and never sees the low at the end. Waiting longer costs time, and may find a little more. This is called early stopping.
```
```python answer
def stop_at(losses, patience):
    best, waited = 0, 0
    for at, one in enumerate(losses):
        if one < losses[best]:
            best, waited = at, 0
        elif at > 0:
            waited += 1
            if waited >= patience:
                break
    return best
```

## More to learn from
Twelve points were too few for a curve of degree 9: it has 10 numbers, nearly one for each point. What if it had a hundred to learn from?

> **Then.** Write `best_degree(rows)`: the degree whose loss on the new points is least, when it learns from `rows`. Before you run it, write in `UP` whether you think it is higher with 100 points than with 12, `True` or `False`.

```python start more.py
import math
import random

random.seed(7)
curve = lambda x: math.sin(3 * x)
def points(n):
    xs = [random.random() * 2 for _ in range(n)]
    return [(x, curve(x) + random.gauss(0, 0.2)) for x in xs]


seen, fresh, more = points(12), points(200), points(100)


def fit(degree, rows):
    n = degree + 1
    a = [[sum(x ** (i + j) for x, _ in rows) for j in range(n)] + [sum(y * x ** i for x, y in rows)]
         for i in range(n)]
    for i in range(n):
        p = max(range(i, n), key=lambda r: abs(a[r][i]))
        a[i], a[p] = a[p], a[i]
        for r in range(n):
            if r != i:
                f = a[r][i] / a[i][i]
                a[r] = [u - f * v for u, v in zip(a[r], a[i])]
    return [a[i][n] / a[i][i] for i in range(n)]


def loss(w, rows):
    return sum((sum(c * x ** i for i, c in enumerate(w)) - y) ** 2 for x, y in rows) / len(rows)


def best_degree(rows):
    return 1


UP = None
for degree in range(1, 10):
    print('@line loss/from-12', degree, min(1, loss(fit(degree, seen), fresh)))
    print('@line loss/from-100', degree, min(1, loss(fit(degree, more), fresh)))
print('best from 12:', best_degree(seen), '  best from 100:', best_degree(more))
```
```python tests
check('from 12', lambda: best_degree(seen), 3)
check('from 100', lambda: best_degree(more), 5)
check('it goes up', lambda: UP, True)
```
```done
With more to learn from, a cleverer model is safe, and degree 9 is nearly as good as the best. Overfitting is about the model and the data together: more examples are the surest cure.
```
```python answer
import math
import random

random.seed(7)
curve = lambda x: math.sin(3 * x)
def points(n):
    xs = [random.random() * 2 for _ in range(n)]
    return [(x, curve(x) + random.gauss(0, 0.2)) for x in xs]


seen, fresh, more = points(12), points(200), points(100)


def fit(degree, rows):
    n = degree + 1
    a = [[sum(x ** (i + j) for x, _ in rows) for j in range(n)] + [sum(y * x ** i for x, y in rows)]
         for i in range(n)]
    for i in range(n):
        p = max(range(i, n), key=lambda r: abs(a[r][i]))
        a[i], a[p] = a[p], a[i]
        for r in range(n):
            if r != i:
                f = a[r][i] / a[i][i]
                a[r] = [u - f * v for u, v in zip(a[r], a[i])]
    return [a[i][n] / a[i][i] for i in range(n)]


def loss(w, rows):
    return sum((sum(c * x ** i for i, c in enumerate(w)) - y) ** 2 for x, y in rows) / len(rows)


def best_degree(rows):
    return min(range(1, 10), key=lambda degree: loss(fit(degree, rows), fresh))


UP = True
```

# A price on large weights
## Charge for large weights
Wild curves need large numbers. So charge for them: add to the loss `strength · (the sum of all weights squared)`. This is **regularisation**. The model has to be right, and modest too.

For gradient descent it means: each step also pulls every weight a little towards 0. That is why it is called **weight decay**.

The figure shows two weights. The ovals are the loss on the examples, the circles the price. As the strength grows, the best place slides from the middle of the ovals towards 0.

![Two weights: the loss alone is least at the centre of the ovals, the price is least at 0, and as the strength grows the best place slides from one towards the other](figures/ml3-ridge.svg)

Here only the first of 20 inputs matters, and there are just 15 examples. Without the pull, the other 19 get weights as well, from mere chance.

**In practice.** Weight decay is a setting in nearly every tool that trains networks. In statistics, a line with this pull is called ridge regression.

> **Try it.** Add the pull to the slope of each weight: `2 * strength * w`. Then look at the bars, and at the loss on new rows.

```python start ridge.py
import random

random.seed(3)
N = 20
def make(n):
    rows = [[random.gauss(0, 1) for _ in range(N)] for _ in range(n)]
    return [(r, 3 * r[0] + random.gauss(0, 0.5)) for r in rows]


seen, fresh = make(15), make(300)


def learn(strength):
    w = [0.0] * N
    for _ in range(600):
        errors = [sum(a * b for a, b in zip(w, r)) - y for r, y in seen]
        for i in range(N):
            slope = 2 * sum(e * r[i] for e, (r, _) in zip(errors, seen)) / len(seen)
            w[i] -= 0.05 * slope
    return w


def loss(w, rows):
    return sum((sum(a * b for a, b in zip(w, r)) - y) ** 2 for r, y in rows) / len(rows)


for strength in (0, 0.1, 0.3):
    w = learn(strength)
    print('@bars weights', [round(one, 2) for one in w])
    print(strength, 'seen', round(loss(w, seen), 2), 'new', round(loss(w, fresh), 2))
```
```python tests
check('with no price it is as before', lambda: round(loss(learn(0), seen), 1) < 0.3)
size = lambda w: sum(one * one for one in w)
check('a price makes the weights smaller', lambda: size(learn(0.5)) < size(learn(0)) * 0.9)
check('a little of it helps on new rows', lambda: min(loss(learn(0.05), fresh), loss(learn(0.1), fresh), loss(learn(0.2), fresh)) < loss(learn(0), fresh))
check('a high one pulls them nearly to 0, the 2 of the pull with it', lambda: size(learn(8)) < 0.28)
```
```done
It does worse on what it has seen, and better on what it has not. That is the trade you want.
```
```python answer
import random

random.seed(3)
N = 20
def make(n):
    rows = [[random.gauss(0, 1) for _ in range(N)] for _ in range(n)]
    return [(r, 3 * r[0] + random.gauss(0, 0.5)) for r in rows]


seen, fresh = make(15), make(300)


def learn(strength):
    w = [0.0] * N
    for _ in range(600):
        errors = [sum(a * b for a, b in zip(w, r)) - y for r, y in seen]
        for i in range(N):
            slope = 2 * sum(e * r[i] for e, (r, _) in zip(errors, seen)) / len(seen) + 2 * strength * w[i]
            w[i] -= 0.05 * slope
    return w


def loss(w, rows):
    return sum((sum(a * b for a, b in zip(w, r)) - y) ** 2 for r, y in rows) / len(rows)
```

## One weight, on paper
Take a weight that the data has no use for: its own slope from the examples is 0. Then all that moves it is the pull, `2 · strength · w`, at a rate of 0.05.

Work out by hand what one step does to it. You will find it is multiplied, each step, by the same number.

> **Then.** On paper, find `ONE_STEP`, what a weight of 1 becomes after one step at a strength of 0.5, and `HALF`, how many steps at a strength of 1 bring it below 0.5. Then write `decayed(w, strength, steps)`.

```python start decay.py
ONE_STEP = None
HALF = None


def decayed(w, strength, steps):
    return 0.0  # placeholder: replace this line


def walked(w, strength, steps):
    for _ in range(steps):
        w -= 0.05 * 2 * strength * w
    return w
```
```python tests
check('one step, by hand', lambda: round(ONE_STEP, 6), 0.95)
check('below a half, by hand', lambda: HALF, min(n for n in range(100) if walked(1, 1, n) < 0.5))
check('the rule', lambda: [round(decayed(w, s, n), 9) for w, s, n in ((1, 1, 10), (2, 0.3, 4), (-1, 2, 3))], [round(walked(w, s, n), 9) for w, s, n in ((1, 1, 10), (2, 0.3, 4), (-1, 2, 3))])
```
```done
Each step multiplies it by `1 - 0.1 · strength`, so a weight nobody needs decays towards 0 like a cooling cup. That is the decay in weight decay. It never quite reaches 0.
```
```python answer
ONE_STEP = 0.95
HALF = 7


def decayed(w, strength, steps):
    return w * (1 - 0.1 * strength) ** steps


def walked(w, strength, steps):
    for _ in range(steps):
        w -= 0.05 * 2 * strength * w
    return w
```

## A pull that reaches 0
The squared price pulls a weight less as it gets small, so it never gets there. Another price pulls just as hard however small a weight is: `strength · (the sum of the weights' sizes)`. Its slope is `strength` times the **sign** of the weight: +1, -1, or 0 at 0.

Where only one of twenty inputs matters, which does better?

> **Then.** Write `learn_sizes(strength)`, which learns with this pull in place of the squared one. Count the 19 useless weights that end within 0.05 of 0, with each pull.

```python start lasso.py
import random

random.seed(3)
N = 20
def make(n):
    rows = [[random.gauss(0, 1) for _ in range(N)] for _ in range(n)]
    return [(r, 3 * r[0] + random.gauss(0, 0.5)) for r in rows]


seen, fresh = make(15), make(300)


def learn(strength):
    w = [0.0] * N
    for _ in range(600):
        errors = [sum(a * b for a, b in zip(w, r)) - y for r, y in seen]
        for i in range(N):
            slope = 2 * sum(e * r[i] for e, (r, _) in zip(errors, seen)) / len(seen)
            slope += 2 * strength * w[i]
            w[i] -= 0.05 * slope
    return w


def loss(w, rows):
    return sum((sum(a * b for a, b in zip(w, r)) - y) ** 2 for r, y in rows) / len(rows)


def sign(v):
    return (v > 0) - (v < 0)


def learn_sizes(strength):
    return learn(strength)


near0 = lambda w: sum(abs(one) < 0.05 for one in w[1:])
for name, w in (('squares', learn(0.3)), ('sizes', learn_sizes(0.3))):
    print('@bars ' + name, [round(one, 2) for one in w])
    print(name, 'near 0:', near0(w), ' new', round(loss(w, fresh), 2))
```
```python tests
near0 = lambda w: sum(abs(one) < 0.05 for one in w[1:])
check('most of the useless ones are gone', lambda: near0(learn_sizes(0.3)) >= 15)
check('the one that matters stays', lambda: learn_sizes(0.3)[0] > 2.5)
check('the pull is the strength alone, with no 2 before it', lambda: round(learn_sizes(0.3)[0], 1), 2.8)
check('better on new rows than squares', lambda: loss(learn_sizes(0.3), fresh) < loss(learn(0.3), fresh) / 2)
```
```done
Seventeen of nineteen against one. This pull, called the lasso, throws inputs away, and so says which ones mattered. The squared one keeps them all, a little smaller. Which is better depends on whether few inputs matter, or many.
```
```python answer
import random

random.seed(3)
N = 20
def make(n):
    rows = [[random.gauss(0, 1) for _ in range(N)] for _ in range(n)]
    return [(r, 3 * r[0] + random.gauss(0, 0.5)) for r in rows]


seen, fresh = make(15), make(300)


def learn(strength):
    w = [0.0] * N
    for _ in range(600):
        errors = [sum(a * b for a, b in zip(w, r)) - y for r, y in seen]
        for i in range(N):
            slope = 2 * sum(e * r[i] for e, (r, _) in zip(errors, seen)) / len(seen)
            slope += 2 * strength * w[i]
            w[i] -= 0.05 * slope
    return w


def loss(w, rows):
    return sum((sum(a * b for a, b in zip(w, r)) - y) ** 2 for r, y in rows) / len(rows)


def sign(v):
    return (v > 0) - (v < 0)


def learn_sizes(strength):
    w = [0.0] * N
    for _ in range(600):
        errors = [sum(a * b for a, b in zip(w, r)) - y for r, y in seen]
        for i in range(N):
            slope = 2 * sum(e * r[i] for e, (r, _) in zip(errors, seen)) / len(seen)
            slope += strength * sign(w[i])
            w[i] -= 0.05 * slope
    return w
```

## How strong a pull?
Too weak a pull, and the useless weights stay. Too strong, and the one weight that matters is pulled down with them. The best strength lies between, and only rows the model did not learn from can say where.

Not the fresh rows, though: those are the test, looked at once, at the end. So keep a third set apart, `checking`, to choose with.

> **Further.** Write `choose(strengths)`: the strength whose model, made by `learn_sizes`, has the least loss on `checking`. Does the loss on the rows it learned from say the same?

```python start strength.py on
checking = make(40)
STRENGTHS = [0, 0.1, 0.3, 1, 2, 3, 5]


def choose(strengths):
    return strengths[0]


for s in STRENGTHS:
    w = learn_sizes(s)
    print('@line loss/checking', s, loss(w, checking))
    print('@line loss/seen', s, loss(w, seen))
print('chosen:', choose(STRENGTHS))
```
```python tests
check('the strength the checking rows choose', lambda: choose(STRENGTHS), 0.3)
check('among strong ones, the weakest', lambda: choose([1, 2, 3]), 1)
check('in any order', lambda: choose([5, 0, 1, 0.3, 0.1]), 0.3)
check('the checking rows choose, and not the fresh ones', lambda: (lambda kept: (globals().update(checking=seen), choose([0, 0.3]), globals().update(checking=kept))[1])(checking), 0)
```
```done
The rows it learned from always want less pull, and would have chosen none. The checking rows chose 0.3, and the test says the same. A number chosen on held-back rows is called a hyperparameter, and every model has a few.
```
```python answer
import random

random.seed(3)
N = 20
def make(n):
    rows = [[random.gauss(0, 1) for _ in range(N)] for _ in range(n)]
    return [(r, 3 * r[0] + random.gauss(0, 0.5)) for r in rows]


seen, fresh = make(15), make(300)


def learn(strength):
    w = [0.0] * N
    for _ in range(600):
        errors = [sum(a * b for a, b in zip(w, r)) - y for r, y in seen]
        for i in range(N):
            slope = 2 * sum(e * r[i] for e, (r, _) in zip(errors, seen)) / len(seen)
            slope += 2 * strength * w[i]
            w[i] -= 0.05 * slope
    return w


def loss(w, rows):
    return sum((sum(a * b for a, b in zip(w, r)) - y) ** 2 for r, y in rows) / len(rows)


def sign(v):
    return (v > 0) - (v < 0)


def learn_sizes(strength):
    w = [0.0] * N
    for _ in range(600):
        errors = [sum(a * b for a, b in zip(w, r)) - y for r, y in seen]
        for i in range(N):
            slope = 2 * sum(e * r[i] for e, (r, _) in zip(errors, seen)) / len(seen)
            slope += strength * sign(w[i])
            w[i] -= 0.05 * slope
    return w


checking = make(40)
STRENGTHS = [0, 0.1, 0.3, 1, 2, 3, 5]


def choose(strengths):
    return min(strengths, key=lambda s: loss(learn_sizes(s), checking))
```

# Everyone is tested once
## Taking turns
With only 30 examples, putting 6 aside hurts, and those 6 may be odd ones. So take turns. Cut the rows into 5 parts. Learn from four and test on the fifth, five times over, and take the mean.

![Fifteen rows dealt into five parts like cards: in each of five turns one part is tested on and the other four are learned from, so every row is tested on exactly once](figures/ml3-folds.svg)

This is **cross-validation**. Every row is tested on once, by a model that never saw it.

It costs five times the work. It tells you two things: how good it is, and how much that swings.

**In practice.** Five or ten parts are the usual choice. Large networks are rarely tested this way, since training even once can take days: they keep one set aside instead.

> **Try it.** Write `folds(n, k)`: k pairs of (rows to learn from, rows to test on), as places from 0 to n - 1. Deal them out like cards: row i goes to part `i % k`.

```python start folds.py
def folds(n, k):
    return []


for learn, test in folds(10, 5):
    print('learn from', learn, 'test on', test)
```
```python tests
check('how many', lambda: len(folds(10, 5)), 5)
check('the first', lambda: tuple(list(one) for one in folds(10, 5)[0]), ([1, 2, 3, 4, 6, 7, 8, 9], [0, 5]))
check('each is tested on once', lambda: sorted(i for _, test in folds(11, 3) for i in test), list(range(11)))
check('and never by who has seen it', lambda: all(not set(a) & set(b) for a, b in folds(11, 3)))
```
```done
Is one model really better than the other? Only if the difference is larger than the swing.
```
```python answer
def folds(n, k):
    return [([i for i in range(n) if i % k != part], [i for i in range(n) if i % k == part]) for part in range(k)]
```

## Put the folds to work
Folds alone test nothing. Each pair says which rows a model learns from and which it is tested on.

Here two models of the flats' prices are compared. One always says the mean price of what it learned from. The other draws the line of least squares through them.

Each gives back a function, which is the model it learned: `line_model(xs, ys)(60)` is its price for a flat of 60.

> **Then.** Write `scores(model, xs, ys, k)`: for each fold, learn a model from its rows, and give its mean squared error on the rows held back. Which model is better, and by how much?

```python start cross.py
def folds(n, k):
    rows = range(n)
    return [([i for i in rows if i % k != p], [i for i in rows if i % k == p]) for p in range(k)]


sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 355]


def mean_model(xs, ys):
    m = sum(ys) / len(ys)
    return lambda x: m


def line_model(xs, ys):
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    w = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs)
    return lambda x: w * x + my - w * mx


def scores(model, xs, ys, k):
    return [0.0] * k


for name, model in (('mean', mean_model), ('line', line_model)):
    each = scores(model, sizes, prices, 4)
    print(name, [round(one, 1) for one in each], 'mean', round(sum(each) / 4, 1))
```
```python tests
check('the mean, fold by fold', lambda: [round(one, 1) for one in scores(mean_model, sizes, prices, 4)], [8158.8, 3259.8, 4966.4, 10229.0])
check('the line, fold by fold', lambda: [round(one, 1) for one in scores(line_model, sizes, prices, 4)], [5.8, 6.7, 9.8, 12.6])
check('with two folds', lambda: len(scores(line_model, sizes, prices, 2)), 2)
```
```done
Taking the root of each, the line is wrong by about 3 thousand, the mean by about 80 thousand. Here there is no doubt. The next step is a case where there is.
```
```python answer
def folds(n, k):
    rows = range(n)
    return [([i for i in rows if i % k != p], [i for i in rows if i % k == p]) for p in range(k)]


sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 355]


def mean_model(xs, ys):
    m = sum(ys) / len(ys)
    return lambda x: m


def line_model(xs, ys):
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    w = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs)
    return lambda x: w * x + my - w * mx


def scores(model, xs, ys, k):
    out = []
    for learn, test in folds(len(xs), k):
        f = model([xs[i] for i in learn], [ys[i] for i in learn])
        out.append(sum((f(xs[i]) - ys[i]) ** 2 for i in test) / len(test))
    return out
```

## Fold by fold
Two models, A and B, were each tested on the same five folds. Their errors swing from fold to fold by far more than their means differ, so it looks as if neither is better.

But both were tested on the **same** rows in each fold. A hard fold is hard for both. So compare them fold by fold: a model that wins in every fold is better, however large the swing.

> **Then.** Write `better(a, b)`: `'A'` if A's error is lower in every fold, `'B'` if B's is, and `'neither'` otherwise.

```python start better.py
def better(a, b):
    return 'neither'


A = [0.21, 0.25, 0.19, 0.30, 0.22]
B = [0.20, 0.24, 0.18, 0.29, 0.21]
print('means', sum(A) / 5, sum(B) / 5, ' the swing of A', max(A) - min(A))
print('better:', better(A, B))
```
```python tests
check('B wins every fold, by a little', lambda: better([0.21, 0.25, 0.19, 0.30, 0.22], [0.20, 0.24, 0.18, 0.29, 0.21]), 'B')
check('A by a mean far lower, but not every fold', lambda: better([0.10, 0.12, 0.40, 0.11], [0.20, 0.22, 0.30, 0.21]), 'neither')
check('A every time', lambda: better([1, 2, 3], [2, 3, 4]), 'A')
check('a tie is no win', lambda: better([1, 2], [1, 3]), 'neither')
check('nor is it one for B', lambda: better([1, 3], [1, 2]), 'neither')
```
```done
B won all five by 0.01, while the folds swung by 0.11. Comparing in pairs takes the hardness of each fold away. Statistics has sharper tests of the same idea; this is their heart.
```
```python answer
def better(a, b):
    if all(x < y for x, y in zip(a, b)):
        return 'A'
    if all(y < x for x, y in zip(a, b)):
        return 'B'
    return 'neither'
```

# Too good to be true
## A leak
A model tells from a patient's data who has an illness, and is right 99 times in a hundred. Then somebody sees that one column says which ward they lie in.

That is a **leak**: something in the data that gives the answer away, and will not be there when it counts. It is the most common reason why a model shines in the lab and fails in use.

```diagram
title: A leak: the illness decides the ward, so the ward (dashed) gives the answer away, and it is not known yet when the model is needed
ill(The illness):::2 -- decides --> ward[Which ward]:::2
ill -- shows in --> signs[Tests and symptoms]:::0
signs -- fair to learn from --> model(The model):::3
ward -.-> model
```

A quick test: how well does **each column alone** do? One that is nearly perfect by itself deserves a hard look.

**In practice.** Medical models are known for this trap: one may learn which hospital or machine a scan came from, instead of the illness.

> **Try it.** Write `alone(column)`: the best share that is right, if you say 1 where the column is above some value (or below it). Which column leaks?

```python start leak.py
import random

random.seed(5)
rows, ill = [], []
for _ in range(400):
    y = int(random.random() < 0.5)
    age, warmth = random.gauss(60 + 4 * y, 12), random.gauss(37 + 0.4 * y, 0.5)
    rows.append([age, warmth, y * 3 + random.random(), random.random()])
    ill.append(y)
NAMES = ['age', 'temperature', 'ward', 'shoe size']


def alone(column):
    values = [row[column] for row in rows]
    best = 0
    for cut in values:
        right = 0          # how many are right, if 1 is said where the value is above the cut?
        best = max(best, right, len(rows) - right)
    return best / len(rows)


for at, name in enumerate(NAMES):
    print(f'{name:12}', round(alone(at), 2))
print('@bars alone', [round(alone(at), 2) for at in range(4)])
```
```python tests
check('the ward gives it away', lambda: alone(2) > 0.99)
check('the shoe size says nothing', lambda: 0.45 < alone(3) < 0.6)
check('the temperature says something', lambda: 0.6 < alone(1) < 0.75)
```
```done
When a result is wonderful, do not celebrate. Look for the leak.
```
```python answer
import random

random.seed(5)
rows, ill = [], []
for _ in range(400):
    y = int(random.random() < 0.5)
    age, warmth = random.gauss(60 + 4 * y, 12), random.gauss(37 + 0.4 * y, 0.5)
    rows.append([age, warmth, y * 3 + random.random(), random.random()])
    ill.append(y)


def alone(column):
    values = [row[column] for row in rows]
    best = 0
    for cut in values:
        right = sum((value > cut) == (y == 1) for value, y in zip(values, ill))
        best = max(best, right, len(rows) - right)
    return best / len(rows)
```

## The same row twice
Data gathered from many places often holds the same row more than once. Mix it and split it, and a copy may land on each side. Then the model is tested on a row it has already seen, and it is right from memory.

Here 300 rows were gathered, and 200 of them twice. A model that asks its single nearest neighbour does well on the test set. Too well?

> **Then.** Write `apart(train, test)`: the rows of the test set that are not also in the training set. How well does it do on those alone?

```python start twice.py
import math
import random

mixer = random.Random(0)
rows = []
for _ in range(300):
    x = (round(mixer.random(), 3), round(mixer.random(), 3))
    y = int(x[0] + x[1] > 1)
    rows.append((x, 1 - y if mixer.random() < 0.2 else y))
rows += [rows[i] for i in mixer.sample(range(300), 200)]
random.Random(0).shuffle(rows)
train, test = rows[:400], rows[400:]


def nearest(x):
    return min(train, key=lambda one: math.dist(one[0], x))[1]


def share(some):
    return sum(nearest(x) == y for x, y in some) / len(some)


def apart(train, test):
    return [((0, 0), 1)]  # placeholder: replace this line


print('on the whole test set:', share(test))
print('on the rows it never saw:', share(apart(train, test)))
```
```python tests
check('only the rows it never saw', lambda: len(apart(train, test)), 35)
check('none of them was learned from', lambda: not {x for x, _ in apart(train, test)} & {x for x, _ in train})
check('a small case', lambda: apart([((1, 2), 0)], [((1, 2), 0), ((3, 4), 1)]), [((3, 4), 1)])
check('it does worse on them', lambda: share(apart(train, test)) < share(test) - 0.1)
```
```done
Ninety in a hundred on the whole test set, and seventy on what it had not seen. The second is the truth. Before you split, take out the copies.
```
```python answer
import math
import random

mixer = random.Random(0)
rows = []
for _ in range(300):
    x = (round(mixer.random(), 3), round(mixer.random(), 3))
    y = int(x[0] + x[1] > 1)
    rows.append((x, 1 - y if mixer.random() < 0.2 else y))
rows += [rows[i] for i in mixer.sample(range(300), 200)]
random.Random(0).shuffle(rows)
train, test = rows[:400], rows[400:]


def nearest(x):
    return min(train, key=lambda one: math.dist(one[0], x))[1]


def share(some):
    return sum(nearest(x) == y for x, y in some) / len(some)


def apart(train, test):
    seen = {x for x, _ in train}
    return [(x, y) for x, y in test if x not in seen]
```

## Found by looking too often
A leak need not be a column. It can be you. Here 200 columns are pure noise, and the illness is a coin. Look at each column alone, keep the one that does best, and it seems to know something.

It was chosen because it did best on these rows, and some column was bound to, by luck.

> **Then.** Write `chosen()`, the column that does best alone, and `again(column)`: its share right on 1000 fresh rows, with the cut and the side that `alone_cut` chose for it.

```python start looked.py
import random

mixer = random.Random(4)
def make(n):
    rows = [[mixer.random() for _ in range(200)] for _ in range(n)]
    return rows, [int(mixer.random() < 0.5) for _ in range(n)]


rows, ill = make(100)
fresh, fresh_ill = make(1000)


def alone_cut(column):
    """The best share right on the rows, with the cut, and whether 1 is said above it."""
    values = [row[column] for row in rows]
    best = (0, None, True)
    for cut in values:
        right = sum((v > cut) == (y == 1) for v, y in zip(values, ill))
        share = right / len(rows)
        best = max(best, (share, cut, True), (1 - share, cut, False))
    return best


def chosen():
    return 0


def again(column):
    return 0.0


print('chosen:', chosen(), ' alone on these rows:', alone_cut(chosen())[0])
print('on fresh rows:', again(chosen()))
```
```python tests
check('the best of the 200', lambda: chosen(), max(range(200), key=lambda c: alone_cut(c)[0]))
check('it looks good where it was chosen', lambda: alone_cut(chosen())[0] > 0.65)
check('it is a coin on fresh rows', lambda: 0.45 < again(chosen()) < 0.58)
cut, above = alone_cut(5)[1:]
check('again keeps the cut and the side', lambda: again(5), sum(((r[5] > cut) == above) == (y == 1) for r, y in zip(fresh, fresh_ill)) / 1000)
```
```done
0.68 where it was chosen, and about a half on fresh rows. Choosing the best of many on the same rows you judge it on is a leak too, and the more you try, the better the luck looks.
```
```python answer
import random

mixer = random.Random(4)
def make(n):
    rows = [[mixer.random() for _ in range(200)] for _ in range(n)]
    return rows, [int(mixer.random() < 0.5) for _ in range(n)]


rows, ill = make(100)
fresh, fresh_ill = make(1000)


def alone_cut(column):
    values = [row[column] for row in rows]
    best = (0, None, True)
    for cut in values:
        right = sum((v > cut) == (y == 1) for v, y in zip(values, ill))
        share = right / len(rows)
        best = max(best, (share, cut, True), (1 - share, cut, False))
    return best


def chosen():
    return max(range(200), key=lambda column: alone_cut(column)[0])


def again(column):
    _, cut, above = alone_cut(column)
    return sum(((row[column] > cut) == above) == (y == 1) for row, y in zip(fresh, fresh_ill)) / len(fresh)
```
