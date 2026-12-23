workspace: ml | Machine learning
project: ml4 | 4 · Trees and crowds

# Twenty questions
A **decision tree** asks one question after another: is it longer than 2.5? If so, is it wider than 1.7? At the end of each way stands an answer.

Nobody writes the questions. Each is chosen so that it **sorts best**: after it, each side should hold mostly one kind.

How mixed is a group? **Gini** says: take two at random, how likely are they of different kinds? All alike is 0. Half and half is 0.5.

**In practice.** Gini is a common default measure of mixing in tools for growing trees. Another, called entropy, is often offered beside it, and the two usually choose much the same questions.

> **Try it.** Write `gini(kinds)`: 1 less the sum of each kind's share, squared.

```python start gini.py
from collections import Counter


def gini(kinds):
    return 0.0


for group in ['aaaa', 'aaab', 'aabb', 'abcd']:
    print(group, gini(group))
for a in range(0, 21):
    print('@line gini', a / 20, gini('a' * a + 'b' * (20 - a)))
```
```python tests
check('all alike', lambda: gini('aaaa'), 0.0)
check('half and half', lambda: gini('aabb'), 0.5)
check('three to one', lambda: gini('aaab'), 0.375)
check('four kinds', lambda: gini('abcd'), 0.75)
check('none', lambda: gini(''), 0)
```
```done
Information theory has a measure of its own for this, entropy. The trees come out nearly the same.
```
```python answer
from collections import Counter


def gini(kinds):
    n = len(kinds)
    return 1 - sum((count / n) ** 2 for count in Counter(kinds).values()) if n else 0
```

# The best question
Try every column, and every value in it as the border. After each, how mixed are the two sides? A side counts by how many are in it.

The best question is the one that leaves the least mixing.

It sounds like much work, and it is done with nothing but sorting and counting. That is why trees need no scaling of the columns: for "is it above 3?" it does not matter what it is measured in.

**In practice.** Fast tools for trees sort each column's values into a few hundred bins, so that not every border has to be tried. That is how they keep up with millions of rows.

> **Try it.** Write `best(rows, kinds)`: the column and the border. A row goes left where its value is **at most** the border. Both sides must have somebody.

```python start question.py
def gini(kinds):
    return 1 - sum((kinds.count(one) / len(kinds)) ** 2 for one in set(kinds)) if kinds else 0


def best(rows, kinds):
    least, found = gini(kinds), None
    for column in range(len(rows[0])):
        for border in sorted({row[column] for row in rows}):
            left = [k for row, k in zip(rows, kinds) if row[column] <= border]
            right = [k for row, k in zip(rows, kinds) if row[column] > border]
            # how mixed is it after this question?
    return found


rows = [[7, 1.4], [5, 1.5], [6, 1.3], [5, 4.5], [7, 4.1], [6, 5.0]]
print(best(rows, ['small', 'small', 'small', 'large', 'large', 'large']))
```
```python tests
check('petals', lambda: best([[7, 1.4], [5, 1.5], [6, 1.3], [5, 4.5], [7, 4.1], [6, 5.0]], list('sssLLL')), (1, 1.5))
check('nothing to ask where all are alike', lambda: best([[1], [2]], ['a', 'a']), None)
check('one column', lambda: best([[1], [2], [3], [4]], list('abbb')), (0, 1))
```
```done
It takes the best question now, and never looks ahead. Greedy, and good enough.
```
```python answer
def gini(kinds):
    return 1 - sum((kinds.count(one) / len(kinds)) ** 2 for one in set(kinds)) if kinds else 0


def best(rows, kinds):
    least, found = gini(kinds), None
    for column in range(len(rows[0])):
        for border in sorted({row[column] for row in rows}):
            left = [k for row, k in zip(rows, kinds) if row[column] <= border]
            right = [k for row, k in zip(rows, kinds) if row[column] > border]
            if not left or not right:
                continue
            mixed = (len(left) * gini(left) + len(right) * gini(right)) / len(kinds)
            if mixed < least:
                least, found = mixed, (column, border)
    return found
```

# Grow the tree
Ask the best question. Now there are two smaller groups. Each is **the same problem again**, so call yourself for both. Stop when a group is all alike, or the tree is deep enough.

Here the kinds are two moons that hold each other, which no straight line can part. The grid shows what the tree says everywhere.

- Look at the shape of the border: only steps, since each question goes by one column.
- Make `deep` larger, and it begins to learn single points by heart.

**In practice.** A single tree is easy to read, so it is used where a decision must be explained to a person. Alone it learns by heart easily, so tools limit its depth, or how few rows a group may hold.

> **Try it.** Write `grow`. An end is just a kind. Anything else is `(column, border, left, right)`.

```python start grow.py
import math
import random

random.seed(2)
rows, kinds = [], []
for i in range(160):
    t, k = random.random() * math.pi, i % 2
    x, y = (math.cos(t), math.sin(t)) if k else (1 - math.cos(t), 0.4 - math.sin(t))
    rows.append([x + random.gauss(0, 0.1), y + random.gauss(0, 0.1)])
    kinds.append(k)

mostly = lambda ks: max(set(ks), key=ks.count)
gini = lambda ks: 1 - sum((ks.count(one) / len(ks)) ** 2 for one in set(ks))


def best(rows, kinds):
    tries = []
    for c in range(2):
        for b in sorted({row[c] for row in rows})[:-1]:
            left = [k for row, k in zip(rows, kinds) if row[c] <= b]
            right = [k for row, k in zip(rows, kinds) if row[c] > b]
            tries.append((len(left) * gini(left) + len(right) * gini(right), c, b))
    return min(tries)[1:] if tries else None


def grow(rows, kinds, deep):
    return mostly(kinds)


def ask(tree, row):
    while isinstance(tree, tuple):
        column, border, left, right = tree
        tree = left if row[column] <= border else right
    return tree


tree = grow(rows, kinds, 5)
print('right:', sum(ask(tree, row) == k for row, k in zip(rows, kinds)) / len(rows))
print('@grid says', [[ask(tree, [x / 10, y / 10]) for x in range(-12, 23)]
                     for y in range(12, -9, -1)])
```
```python tests
right = lambda deep: sum(ask(grow(rows, kinds, deep), row) == k for row, k in zip(rows, kinds)) / len(rows)
check('with no questions it says what is most common', lambda: grow([[0, 0], [1, 1], [2, 2]], [0, 1, 1], 0), 1)
check('one question', lambda: grow([[0, 0], [1, 1]], [0, 1], 3), (0, 0, 0, 1))
check('five deep, over 93 in a hundred', lambda: right(5) > 0.93)
check('it ends by itself', lambda: right(50), 1.0)
```
```done
Of all models this one can be read. You can follow why it said what it said.
```
```python answer
import math
import random

random.seed(2)
rows, kinds = [], []
for i in range(160):
    t, k = random.random() * math.pi, i % 2
    x, y = (math.cos(t), math.sin(t)) if k else (1 - math.cos(t), 0.4 - math.sin(t))
    rows.append([x + random.gauss(0, 0.1), y + random.gauss(0, 0.1)])
    kinds.append(k)

mostly = lambda ks: max(set(ks), key=ks.count)
gini = lambda ks: 1 - sum((ks.count(one) / len(ks)) ** 2 for one in set(ks))


def best(rows, kinds):
    tries = []
    for c in range(2):
        for b in sorted({row[c] for row in rows})[:-1]:
            left = [k for row, k in zip(rows, kinds) if row[c] <= b]
            right = [k for row, k in zip(rows, kinds) if row[c] > b]
            tries.append((len(left) * gini(left) + len(right) * gini(right), c, b))
    return min(tries)[1:] if tries else None


def grow(rows, kinds, deep):
    if deep == 0 or len(set(kinds)) == 1:
        return mostly(kinds)
    found = best(rows, kinds)
    if not found:
        return mostly(kinds)
    c, b = found
    left = [(row, k) for row, k in zip(rows, kinds) if row[c] <= b]
    right = [(row, k) for row, k in zip(rows, kinds) if row[c] > b]
    return (c, b, grow([r for r, _ in left], [k for _, k in left], deep - 1), grow([r for r, _ in right], [k for _, k in right], deep - 1))


def ask(tree, row):
    while isinstance(tree, tuple):
        column, border, left, right = tree
        tree = left if row[column] <= border else right
    return tree
```

# The wisdom of a crowd
Ask 800 people how heavy an ox is. Each is off, but the mean of all was once found to be within a pound. Their mistakes cancel out, **if they are different mistakes**.

Trees that all learn from the same rows make the same mistakes. So give each tree rows drawn at random, with some twice and some not at all, and let it look at only some of the columns. Then let them vote. That is a **random forest**.

- The chart: each voter is right 60 times in a hundred. How often is the majority?

**In practice.** Random forests need little tuning. They are a common first try on tables.

> **Try it.** Write `majority(n, p)`: n voters, an odd number, each right with chance p. How often is more than half right? `math.comb(n, k)` counts the ways in which k of n are.

```python start crowd.py
import math


def majority(n, p):
    return p


for n in range(1, 102, 4):
    print('@line right/alone', n, 0.6)
    print('@line right/together', n, majority(n, 0.6))
print(majority(101, 0.6), majority(101, 0.45))
```
```python tests
check('one voter', lambda: majority(1, 0.6), 0.6)
check('three', lambda: round(majority(3, 0.6), 3), 0.648)
check('a hundred and one', lambda: majority(101, 0.6) > 0.97)
check('a crowd of fools gets worse', lambda: majority(101, 0.45) < 0.2)
```
```done
Each only has to be better than a coin, and wrong in its own way.
```
```python answer
import math


def majority(n, p):
    return sum(math.comb(n, k) * p ** k * (1 - p) ** (n - k) for k in range(n // 2 + 1, n + 1))
```

# Learn from what is left
In a forest all trees learn at once. In **boosting** they learn in turn, and each learns only **what the ones before got wrong**.

Begin with the mean. Look at what is left over at each point. Let a tiny tree with one question learn that. Add a tenth of it to the model, and look again.

After a hundred tiny trees there is a fine curve. On tables of data, this still beats neural networks more often than not.

**In practice.** Boosted trees are a usual choice for tables of data, such as payments, loans or sales, and often win contests on them. What is left is the slope of the loss turned round: this too is gradient descent.

> **Try it.** `stump` is there: the best single question. Write the two lines that go round: what is left, and adding a share of the new stump.

```python start boost.py
import math

xs = [i / 20 for i in range(100)]
ys = [math.sin(x * 2) + x / 3 for x in xs]
mean = lambda a: sum(a) / len(a)


def stump(xs, left):
    """One question: a border, and the mean of what is left on each side."""
    tries = []
    for at in range(5, 100, 5):
        a, b = mean(left[:at]), mean(left[at:])
        off = sum((v - a) ** 2 for v in left[:at]) + sum((v - b) ** 2 for v in left[at:])
        tries.append((off, xs[at], a, b))
    _, border, a, b = min(tries)
    return lambda x: a if x < border else b


def boost(rounds, share=0.3):
    said = [mean(ys)] * len(xs)
    for _ in range(rounds):
        left = ys                                  # what is left over?
        tree = stump(xs, left)
        # add a share of what it says
    return said


for rounds in (1, 5, 100):
    for x, y in list(zip(xs, boost(rounds)))[::2]:
        print(f'@line curve/{rounds}-rounds', x, y)
for x, y in list(zip(xs, ys))[::2]:
    print('@line curve/true', x, y)
```
```python tests
loss = lambda said: mean([(a - b) ** 2 for a, b in zip(said, ys)])
check('no rounds: the mean', lambda: loss(boost(0)), loss([mean(ys)] * 100))
check('five rounds are better', lambda: loss(boost(5)) < loss(boost(0)) * 0.5)
check('a hundred are very near', lambda: loss(boost(100)) < 0.02)
```
```done
"What is left" is the slope of the squared loss. So boosting is gradient descent, with trees for steps.
```
```python answer
import math

xs = [i / 20 for i in range(100)]
ys = [math.sin(x * 2) + x / 3 for x in xs]
mean = lambda a: sum(a) / len(a)


def stump(xs, left):
    tries = []
    for at in range(5, 100, 5):
        a, b = mean(left[:at]), mean(left[at:])
        off = sum((v - a) ** 2 for v in left[:at]) + sum((v - b) ** 2 for v in left[at:])
        tries.append((off, xs[at], a, b))
    _, border, a, b = min(tries)
    return lambda x: a if x < border else b


def boost(rounds, share=0.3):
    said = [mean(ys)] * len(xs)
    for _ in range(rounds):
        left = [y - s for y, s in zip(ys, said)]
        tree = stump(xs, left)
        said = [s + share * tree(x) for s, x in zip(said, xs)]
    return said
```
