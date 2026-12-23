workspace: ml | Machine learning
project: ml3 | 3 · Will it hold?

# Keep some back
A model that has seen the answers is no more tested than a pupil who was given the exam the day before. What counts is how it does on examples **it has never seen**.

So before anything else, put some aside: the **test set**. Learn from the rest only.

They must be mixed first. Data often comes sorted, by date or by kind, and the last fifth may be quite unlike the rest. And mix it the same way each time, so that you can repeat it.

**In practice.** Contests for models often keep their test answers hidden, so that nobody can tune a model to them. A score means little unless measured on rows held back.

> **Try it.** Write `split(rows, part, seed)`: two lists, the second with `part` of all rows. Every row is in exactly one, and the given list stays as it was.

```python start split.py
import random


def split(rows, part=0.2, seed=0):
    return rows, rows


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

# Learning by heart
Ten points from a gentle curve, with a little noise. A curve with 10 open numbers can go **exactly** through all of them, and between them it swings wildly. It has learned the noise by heart. This is **overfitting**.

The chart shows both losses, as the curve is given more numbers:

- On what it learned from, the loss only falls.
- On new points it falls, and then **rises**.

Where they part is where learning turned into remembering.

**In practice.** People training a network watch both losses as it learns, and often stop when the one on new data starts to rise. Large language models can learn passages of their training text by heart, and repeat them word for word.

> **Try it.** Write `best_degree()`: the degree whose loss on the new points is the least.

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

# A price on large weights
Wild curves need large numbers. So charge for them: add to the loss `strength · (the sum of all weights squared)`. This is **regularisation**. The model has to be right, and modest too.

For gradient descent it means: each step also pulls every weight a little towards 0. That is why it is called **weight decay**.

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
check('a high one pulls them nearly to 0', lambda: size(learn(8)) < 0.6)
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

# Everyone is tested once
With only 30 examples, putting 6 aside hurts, and those 6 may be odd ones. So take turns. Cut the rows into 5 parts. Learn from four and test on the fifth, five times over, and take the mean.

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

# Too good to be true
A model tells from a patient's data who has an illness, and is right 99 times in a hundred. Then somebody sees that one column says which ward they lie in.

That is a **leak**: something in the data that gives the answer away, and will not be there when it counts. It is the most common reason why a model shines in the lab and fails in use.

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
