workspace: ml | Machine learning
project: ml4 | 4 · Trees and crowds

# Twenty questions
## A question at a time
A **decision tree** asks one question after another: is it longer than 2.5? If so, is it wider than 1.7? At the end of each way stands an answer.

```diagram
title: A small tree: each question goes by one column, and each end says a kind
q1{Petal longer than 2.5?} -- no --> small(Small flower):::0
q1 -- yes --> q2{Wider than 1.7?}
q2 -- no --> middle(Middle flower):::2
q2 -- yes --> large(Large flower):::4
```

Nobody writes the questions. Each is chosen so that it **sorts best**: after it, each side should hold mostly one kind.

How mixed is a group? **Gini** says: take two at random, how likely are they of different kinds? All alike is 0. Half and half is 0.5.

**In practice.** Gini is a common default measure of mixing in tools for growing trees. Another, called entropy, is often offered beside it, and the two usually choose much the same questions.

> **Try it.** Write `gini(kinds)`: 1 less the sum of each kind's share, squared. A group of nobody counts as 0.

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

## Entropy, the other measure
There is a second way to say how mixed a group is, from information theory. **Entropy** counts how many yes-or-no questions you would need, on average, to learn the kind of one taken at random.

- Each kind with share `p` adds `-p · log2(p)`.
- All alike needs no question: 0. Half and half needs one: 1.

It is not the same number as Gini. What matters for a tree is whether the two put groups in the same **order**, from least to most mixed.

> **Then.** Write `entropy(kinds)`, and `ranked(groups, measure)`, the groups from least to most mixed. Do the two measures rank them alike?

```python start entropy.py on
import math


def entropy(kinds):
    return 0.0


def ranked(groups, measure):
    return list(groups)


GROUPS = ['aaab', 'aabb', 'aaaa', 'abcd', 'aaaaab', 'aabbcc']
for group in GROUPS:
    print(group, ' gini', round(gini(group), 3), ' entropy', round(entropy(group), 3))
print(ranked(GROUPS, gini))
print(ranked(GROUPS, entropy))
```
```python tests
check('all alike', lambda: entropy('aaaa'), 0.0)
check('half and half', lambda: entropy('abab'), 1.0)
check('four kinds', lambda: entropy('abcd'), 2.0)
check('three to one', lambda: round(entropy('aaab'), 3), 0.811)
check('none', lambda: entropy(''), 0)
check('ranked by gini', lambda: ranked(GROUPS, gini), ['aaaa', 'aaaaab', 'aaab', 'aabb', 'aabbcc', 'abcd'])
check('ranked by entropy', lambda: ranked(GROUPS, entropy), ['aaaa', 'aaaaab', 'aaab', 'aabb', 'aabbcc', 'abcd'])
```
```done
The same order. Gini is a little cheaper to work out, since it needs no logarithm, and that is most of why it is the default.
```
```python answer
from collections import Counter
import math


def gini(kinds):
    n = len(kinds)
    return 1 - sum((count / n) ** 2 for count in Counter(kinds).values()) if n else 0


def entropy(kinds):
    n = len(kinds)
    return -sum(c / n * math.log2(c / n) for c in Counter(kinds).values()) if n else 0


def ranked(groups, measure):
    return sorted(groups, key=measure)


GROUPS = ['aaab', 'aabb', 'aaaa', 'abcd', 'aaaaab', 'aabbcc']
```

# The best question
## Try every border
Try every column, and every value in it as the border. After each, how mixed are the two sides? Each side counts by its share of the rows, and the two are added up.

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
check('each side counts by how many are in it', lambda: best([[i] for i in range(1, 9)], list('aababbbb')), (0, 4))
check('eleven rows with one and the same value: all go left and nobody right, so nothing to ask', lambda: best([[5]] * 11, list('aaabbbbbbbb')), None)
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

## Weighed by how many
Here is `best` written by somebody else. On these ten flowers, measured along one column, it chooses a question that sets **one flower** apart from the other nine.

That is a poor question: nine are still mixed. Yet by the sum it works out, it looks good. Read how it scores a question, and compare it with yours.

> **Then.** Find the line that scores a question wrongly, and mend it.

```python start weighed.py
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
            mixed = (gini(left) + gini(right)) / 2
            if mixed < least:
                least, found = mixed, (column, border)
    return found


rows = [[i] for i in range(1, 11)]
print(best(rows, list('aaaaabbbaa')))
```
```python tests
check('ten flowers', lambda: best([[i] for i in range(1, 11)], list('aaaaabbbaa')), (0, 5))
check('petals', lambda: best([[7, 1.4], [5, 1.5], [6, 1.3], [5, 4.5], [7, 4.1], [6, 5.0]], list('sssLLL')), (1, 1.5))
check('eight more', lambda: best([[i] for i in range(1, 9)], list('aababbbb')), (0, 4))
```
```done
A side of one is pure, and a mean of two sides gives it half the say. Weighed by how many it holds, it has a tenth.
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

## By hand
Five flowers in one column, at 1, 2, 3, 4 and 5, of kinds `a b a a b`. There are four borders to try.

First watch it done on many dots. The border walks along, and the chart dips where it parts the kinds best.

```sim
// Every border tried, one after another: dots of two kinds stand on one line, and a border walks from left to right.
// At each place the two sides' Gini is weighed by how many each holds and added. Watch the chart dip where the border
// parts the kinds best, and see how a border that sets one dot apart scores.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'dots', kind: 'number', default: 16, range: [6, 40, 1], says: 'How many dots stand on the line' },
          { name: 'overlap', kind: 'number', default: 0.3, range: [0, 1, 0.05], says: 'How far the two kinds reach into each other' },
        ],
        measures: [{ name: 'mixing' }, { name: 'best' }],
      },
      init(params, seed) {
        let random = seed;
        const next = () => {
          const [value, after] = drawn(random);
          random = after;
          return value;
        };
        const dots = Array.from({ length: params.dots }, (_, i) => {
          const kind = i % 2;
          const x = kind * (1 - params.overlap) + next() * (1 + params.overlap);
          return { x, kind };
        }).sort((one, other) => one.x - other.x);
        return { dots, at: 0, best: null };
      },
      step(state) {
        const at = state.at + 1 >= state.dots.length ? 1 : state.at + 1;
        const here = mixing(state.dots, at);
        const best = state.best === null || here < state.best.mixing ? { at, mixing: here } : state.best;
        return { ...state, at, best };
      },
      measures: (state) => ({ mixing: mixing(state.dots, state.at), best: state.best ? state.best.mixing : mixing(state.dots, 0) }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const left = 30;
        const wide = view.width - 60;
        const top = Math.max(...state.dots.map((one) => one.x));
        const x = (v) => left + (wide * v) / top;
        const y = view.height / 2;
        c.strokeStyle = view.look.line;
        c.beginPath();
        c.moveTo(left, y);
        c.lineTo(left + wide, y);
        c.stroke();
        state.dots.forEach((one, i) => {
          c.fillStyle = one.kind ? view.look.inks[1] : view.look.inks[0];
          c.beginPath();
          c.arc(x(one.x), y - 10 - (i % 3) * 14, 6, 0, 2 * Math.PI);
          c.fill();
        });
        const border = (at) => (at ? (x(state.dots[at - 1].x) + x(state.dots[at].x)) / 2 : left);
        if (state.best) {
          c.strokeStyle = view.look.tints.green;
          c.setLineDash([4, 4]);
          c.beginPath();
          c.moveTo(border(state.best.at), 30);
          c.lineTo(border(state.best.at), view.height - 40 - foot);
          c.stroke();
          c.setLineDash([]);
        }
        c.strokeStyle = view.look.accent;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(border(state.at), 30);
        c.lineTo(border(state.at), view.height - 40 - foot);
        c.stroke();
        c.lineWidth = 1;
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const now = mixing(state.dots, state.at);
        const said = `${state.at} left, ${state.dots.length - state.at} right: weighed Gini ${now.toFixed(3)}.\nDashed: best so far.`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 12 - foot + 17 * at));
      },
      says: (state) => `The border has ${state.at} dots on its left.`,
    },
  },
  { title: 'Trying every border', steps: 40, rate: 3, charts: ['mixing', 'best'] },
);

function mixing(dots, at) {
  const gini = (side) => {
    if (!side.length) return 0;
    const share = side.filter((one) => one.kind).length / side.length;
    return 1 - share * share - (1 - share) * (1 - share);
  };
  const left = dots.slice(0, at);
  const right = dots.slice(at);
  return (left.length * gini(left) + right.length * gini(right)) / dots.length;
}
```

Now five, by hand.

Work out each by hand: the Gini of each side, times how many it holds, added, and divided by five. A side of `a b` is 0.5, and of `a a b` it is 4/9.

> **Then.** Write what each border leaves in `PAPER`, to two places, and the best border in `BEST`. Is it worth asking at all, against the 0.48 of the whole group?

```python start by_hand.py
PAPER = {1: None, 2: None, 3: None, 4: None}
BEST = None
```
```python tests
def gini(kinds):
    return 1 - sum((kinds.count(one) / len(kinds)) ** 2 for one in set(kinds)) if kinds else 0
def after(border, kinds='abaab'):
    left, right = kinds[:border], kinds[border:]
    return (len(left) * gini(left) + len(right) * gini(right)) / len(kinds)
check('each border', lambda: [round(PAPER[b], 2) for b in (1, 2, 3, 4)], [round(after(b), 2) for b in (1, 2, 3, 4)])
check('the best', lambda: BEST, 4)
```
```done
0.4, 0.47, 0.47 and 0.3: the fourth border is best, and it is worth asking, as 0.3 is below 0.48. The other three help less, and two of them hardly at all: 0.47 against 0.48. No border can make it worse than not asking.
```
```python answer
PAPER = {1: 0.4, 2: 0.47, 3: 0.47, 4: 0.3}
BEST = 4
```

# Grow the tree
## The same problem again
Ask the best question. Now there are two smaller groups. Each is **the same problem again**, so `grow` calls itself for both, and the two calls give back the tree's left and right. `deep` is how many questions deep it may still go: hand on one less each time. Stop, and give the most common kind, when a group is all alike, `deep` is 0, or `best` gives None.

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
def right(deep):
    tree = grow(rows, kinds, deep)
    return sum(ask(tree, row) == k for row, k in zip(rows, kinds)) / len(rows)
check('with no questions it says what is most common', lambda: grow([[0, 0], [1, 1], [2, 2]], [0, 1, 1], 0), 1)
check('one question', lambda: grow([[0, 0], [1, 1]], [0, 1], 3), (0, 0, 0, 1))
check('one deep, and no deeper', lambda: grow([[0, 0], [1, 0], [2, 0], [3, 0]], [0, 1, 1, 0], 1), (0, 0, 0, 1))
check('one deep on the left side too, though 0, 1, 0 are still mixed there', lambda: grow([[i, 0] for i in range(6)], [0, 1, 0, 1, 1, 1], 1), (0, 2, 0, 1))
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
    return (c, b, grow([r for r, _ in left], [k for _, k in left], deep - 1),
            grow([r for r, _ in right], [k for _, k in right], deep - 1))


def ask(tree, row):
    while isinstance(tree, tuple):
        column, border, left, right = tree
        tree = left if row[column] <= border else right
    return tree
```

## Read it out
A tree is worth having because a person can follow it. As tuples it is hard to read, so write it out as rules, one for each end.

Each rule is the questions on the way down, joined by `and`, then what it says. For the tree `(0, 1, 'a', (1, 2, 'b', 'c'))` that is:

- `x0 <= 1 -> a`
- `x0 > 1 and x1 <= 2 -> b`
- `x0 > 1 and x1 > 2 -> c`

`asked` holds the questions on the way down so far. At the top there are none, `()`, and each call for a side hands on one more.

> **Then.** Write `rules(tree)`, a list of such lines, left before right, each border to two places with `round`. A tree that is a single end says `always -> ` and its kind.

```python start rules.py on
def rules(tree, asked=()):
    return []


small = grow(rows, kinds, 2)
for line in rules(small):
    print(line)
```
```python tests
check('three ends', lambda: rules((0, 1, 'a', (1, 2, 'b', 'c'))), ['x0 <= 1 -> a', 'x0 > 1 and x1 <= 2 -> b', 'x0 > 1 and x1 > 2 -> c'])
check('one end', lambda: rules('a'), ['always -> a'])
check('a question on the left, with its border rounded', lambda: rules((1, 0.5, (0, 2.346, 'a', 'b'), 'c')),
      ['x1 <= 0.5 and x0 <= 2.35 -> a', 'x1 <= 0.5 and x0 > 2.35 -> b', 'x1 > 0.5 -> c'])
check('the same column asked twice, every question kept', lambda: rules((0, 3, (0, 1, 'a', 'b'), 'c')),
      ['x0 <= 3 and x0 <= 1 -> a', 'x0 <= 3 and x0 > 1 -> b', 'x0 > 3 -> c'])
check('two questions on each side', lambda: rules((0, 0.123, (1, 4, 'a', 'b'), (1, -2.5, 'c', 'd'))),
      ['x0 <= 0.12 and x1 <= 4 -> a', 'x0 <= 0.12 and x1 > 4 -> b', 'x0 > 0.12 and x1 <= -2.5 -> c', 'x0 > 0.12 and x1 > -2.5 -> d'])
count = lambda tree: count(tree[2]) + count(tree[3]) if isinstance(tree, tuple) else 1
check('a rule for each end of the moons', lambda: len(rules(grow(rows, kinds, 4))), count(grow(rows, kinds, 4)))
check('and each says what its end says', lambda: [line.split(' -> ')[1] for line in rules(grow(rows, kinds, 2))], ['1', '0', '1', '1'])
```
```done
The last two rules say the same: the tree asked a question that changed nothing, as it never looks past the next one. Cutting such ends away is called pruning. A rule like these can be read out to whoever was refused a loan.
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
    return (c, b, grow([r for r, _ in left], [k for _, k in left], deep - 1),
            grow([r for r, _ in right], [k for _, k in right], deep - 1))


def ask(tree, row):
    while isinstance(tree, tuple):
        column, border, left, right = tree
        tree = left if row[column] <= border else right
    return tree


def rules(tree, asked=()):
    if not isinstance(tree, tuple):
        return [f"{' and '.join(asked) or 'always'} -> {tree}"]
    column, border, left, right = tree
    return (rules(left, asked + (f'x{column} <= {round(border, 2)}',))
            + rules(right, asked + (f'x{column} > {round(border, 2)}',)))
```

## Too few to go by
Depth is one way to stop. Another is to stop where a group is too **small** to trust: a question asked of three rows says more about those three than about the moons.

Play the tree below as it grows, one question a step, on moons of its own. Then raise `least`, and watch it stop sooner.

```sim
// A tree growing one question at a time: two moons of dots, and each step the most mixed end asks its best question,
// cutting its box in two along one column. Watch the boxes go to steps, and then to slivers round single dots. Raise the
// fewest rows an end needs before it may ask, and it stops sooner, with fewer and larger boxes.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'least', kind: 'number', default: 2, range: [2, 40, 1], says: 'The fewest rows an end needs before it may ask a question' },
          { name: 'noise', kind: 'number', default: 0.2, range: [0, 0.3, 0.01], says: 'How far the dots stray from their moons' },
        ],
        measures: [{ name: 'ends' }, { name: 'right' }],
      },
      init(params, seed) {
        let random = seed;
        const next = () => {
          const [value, after] = drawn(random);
          random = after;
          return value;
        };
        const gauss = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
        const rows = Array.from({ length: 160 }, (_, i) => {
          const t = next() * Math.PI;
          const kind = i % 2;
          const [x, y] = kind ? [Math.cos(t), Math.sin(t)] : [1 - Math.cos(t), 0.4 - Math.sin(t)];
          return { x: [x + params.noise * gauss(), y + params.noise * gauss()], kind };
        });
        const box = [-1.6, 2.6, -1.2, 1.6];
        return { rows, ends: [{ box, rows }], least: params.least, done: false };
      },
      step(state) {
        if (state.done) return state;
        const can = state.ends
          .map((end, at) => ({ end, at, mixed: end.rows.length * gini(end.rows) }))
          .filter((one) => one.end.rows.length >= state.least && one.mixed > 0)
          .sort((one, other) => other.mixed - one.mixed);
        const split = can.map((one) => ({ ...one, question: best(one.end.rows) })).find((one) => one.question);
        if (!split) return { ...state, done: true };
        const { end, at, question } = split;
        const [c, border] = question;
        const [x0, x1, y0, y1] = end.box;
        const boxes = c === 0 ? [[x0, border, y0, y1], [border, x1, y0, y1]] : [[x0, x1, y0, border], [x0, x1, border, y1]];
        const halves = [end.rows.filter((row) => row.x[c] <= border), end.rows.filter((row) => row.x[c] > border)];
        const ends = [...state.ends.slice(0, at), { box: boxes[0], rows: halves[0] }, { box: boxes[1], rows: halves[1] }, ...state.ends.slice(at + 1)];
        return { ...state, ends };
      },
      measures(state) {
        const right = state.ends.reduce((sum, end) => sum + end.rows.filter((row) => row.kind === mostly(end.rows)).length, 0);
        return { ends: state.ends.length, right: right / state.rows.length };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const size = Math.min(view.width / 4.2, (view.height - 30) / 2.8);
        const at = (x, y) => [(view.width - 4.2 * size) / 2 + (x + 1.6) * size, (1.6 - y) * size];
        for (const end of state.ends) {
          const [x0, x1, y0, y1] = end.box;
          const [a, b] = at(x0, y1);
          const [d, e] = at(x1, y0);
          c.globalAlpha = 0.18;
          c.fillStyle = mostly(end.rows) ? view.look.inks[1] : view.look.inks[0];
          c.fillRect(a, b, d - a, e - b);
          c.globalAlpha = 1;
          c.strokeStyle = view.look.line;
          c.strokeRect(a, b, d - a, e - b);
        }
        for (const row of state.rows) {
          const [x, y] = at(row.x[0], row.x[1]);
          c.fillStyle = row.kind ? view.look.inks[1] : view.look.inks[0];
          c.fillRect(x - 2.5, y - 2.5, 5, 5);
        }
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`${state.ends.length} ends${state.done ? ': none may ask again' : ''}`, 12, view.height - 10);
      },
      says: (state) => `${state.ends.length} ends.`,
    },
  },
  { title: 'Growing a tree', steps: 40, rate: 4, charts: ['ends', 'right'] },
);

function gini(rows) {
  const share = rows.filter((row) => row.kind).length / rows.length;
  return 1 - share * share - (1 - share) * (1 - share);
}

function mostly(rows) {
  return rows.filter((row) => row.kind).length * 2 > rows.length ? 1 : 0;
}

function best(rows) {
  let found = null;
  for (const c of [0, 1]) {
    const values = [...new Set(rows.map((row) => row.x[c]))].sort((a, b) => a - b);
    for (let i = 0; i + 1 < values.length; i += 1) {
      const border = (values[i] + values[i + 1]) / 2;
      const left = rows.filter((row) => row.x[c] <= border);
      const right = rows.filter((row) => row.x[c] > border);
      const score = left.length * gini(left) + right.length * gini(right);
      if (!found || score < found[2]) found = [c, border, score];
    }
  }
  return found && found[2] < rows.length * gini(rows) ? [found[0], found[1]] : null;
}
```

`ends(tree)` counts the ends of a tree.

> **Then.** Give `grow` a fourth number, `least`, which is 1 where none is given: a group of fewer rows than that is an end, and asks nothing. With `least = 20`, how many ends are left, and how much is still right?

```python start least.py on
def ends(tree):
    return ends(tree[2]) + ends(tree[3]) if isinstance(tree, tuple) else 1


for least in (1, 5, 10, 20, 40):
    tree = grow(rows, kinds, 50, least)
    right = sum(ask(tree, row) == k for row, k in zip(rows, kinds)) / len(rows)
    print('least', least, ' ends', ends(tree), ' right', right)
```
```python tests
right = lambda tree: sum(ask(tree, row) == k for row, k in zip(rows, kinds)) / len(rows)
check('one row is enough, as before', lambda: right(grow(rows, kinds, 50, 1)), 1.0)
check('twenty rows: fewer ends', lambda: ends(grow(rows, kinds, 50, 20)) <= 6)
check('and still over 90 in a hundred', lambda: right(grow(rows, kinds, 50, 20)) > 0.9)
check('three rows below the least is one end', lambda: grow([[0, 0], [1, 1], [2, 2]], [0, 1, 1], 9, 4), 1)
check('three rows where the least is 3 are not fewer, so they still ask', lambda: grow([[0, 0], [1, 1], [2, 2]], [0, 1, 1], 9, 3), (0, 0, 0, 1))
check('one deep is still one deep, on the left', lambda: grow([[i, 0] for i in range(6)], [0, 1, 0, 1, 1, 1], 1, 1), (0, 2, 0, 1))
check('and two deep is two, on the right', lambda: grow([[i, 0] for i in range(6)], [1, 1, 1, 0, 0, 2], 2, 1), (0, 2, 1, (0, 4, 0, 2)))
```
```done
Six ends where there were eight, and nearly as right. Tools for trees offer both limits, depth and the least rows, and the second is often the one that matters.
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


def grow(rows, kinds, deep, least=1):
    if deep == 0 or len(set(kinds)) == 1 or len(kinds) < least:
        return mostly(kinds)
    found = best(rows, kinds)
    if not found:
        return mostly(kinds)
    c, b = found
    left = [(row, k) for row, k in zip(rows, kinds) if row[c] <= b]
    right = [(row, k) for row, k in zip(rows, kinds) if row[c] > b]
    return (c, b, grow([r for r, _ in left], [k for _, k in left], deep - 1, least),
            grow([r for r, _ in right], [k for _, k in right], deep - 1, least))


def ask(tree, row):
    while isinstance(tree, tuple):
        column, border, left, right = tree
        tree = left if row[column] <= border else right
    return tree


def rules(tree, asked=()):
    if not isinstance(tree, tuple):
        return [f"{' and '.join(asked) or 'always'} -> {tree}"]
    column, border, left, right = tree
    return (rules(left, asked + (f'x{column} <= {round(border, 2)}',))
            + rules(right, asked + (f'x{column} > {round(border, 2)}',)))


def ends(tree):
    return ends(tree[2]) + ends(tree[3]) if isinstance(tree, tuple) else 1
```

# The wisdom of a crowd
## Many different mistakes
Ask 800 people how heavy an ox is. Each is off, but the mean was once within a pound. Their mistakes cancel out, **if they are different mistakes**.

Trees that all learn from the same rows make the same mistakes. So give each tree rows drawn at random, with some twice and some not at all, and let it look at only some of the columns. Then let them vote. That is a **random forest**.

Play the vote. Green voters were right on the last question, red ones wrong.

```sim
// A crowd answering yes-or-no questions, one round of ten questions a step. Each voter is right with the same chance, and
// each makes up its own mind. Watch the two lines: how often one voter alone is right, and how often the majority is. With
// voters right more often than not, more of them make the crowd surer; below a half, more make it worse.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'voters', kind: 'number', default: 25, range: [1, 101, 1], says: 'How many vote; a tie counts as wrong' },
          { name: 'chance', kind: 'number', default: 0.6, range: [0.3, 0.9, 0.05], says: 'How often each voter alone is right' },
        ],
        measures: [{ name: 'crowd' }, { name: 'alone' }],
      },
      init: (params, seed) => ({ random: seed, voters: params.voters, chance: params.chance, asked: 0, crowd: 0, alone: 0, last: [] }),
      step(state) {
        let random = state.random;
        let { crowd, alone } = state;
        let last = [];
        for (let q = 0; q < 10; q += 1) {
          last = [];
          for (let v = 0; v < state.voters; v += 1) {
            const [value, after] = drawn(random);
            random = after;
            last.push(value < state.chance);
          }
          if (last[0]) alone += 1;
          if (last.filter(Boolean).length * 2 > state.voters) crowd += 1;
        }
        return { ...state, random, crowd, alone, last, asked: state.asked + 10 };
      },
      measures: (state) => ({ crowd: state.asked ? state.crowd / state.asked : 0, alone: state.asked ? state.alone / state.asked : 0 }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const per = Math.ceil(Math.sqrt(state.voters));
        // The words stand beside the voters, or under them where many voters leave no room: on a phone.
        const beside = view.width - 50 - per * Math.min(22, (view.height - 70) / per) >= 162;
        const size = Math.min(22, (view.height - (beside ? 70 : 104)) / per);
        state.last.forEach((right, i) => {
          c.fillStyle = right ? view.look.tints.green : view.look.tints.red;
          c.beginPath();
          c.arc(30 + (i % per) * size, 30 + Math.floor(i / per) * size, size / 2 - 2, 0, 2 * Math.PI);
          c.fill();
        });
        const yes = state.last.filter(Boolean).length;
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const [x, y] = beside ? [50 + per * size, 34] : [12, view.height - 64];
        const [x2, y2] = beside ? [x, 98] : [Math.min(150, view.width - 164), view.height - 64];
        const vote = yes * 2 > state.voters ? 'right' : 'wrong';
        const said = state.asked ? ['Last question:', `${yes} of ${state.voters} right,`, ...(beside ? [`so the majority is ${vote}.`] : ['so the majority', `is ${vote}.`])] : ['Play it to ask.'];
        said.forEach((line, at) => c.fillText(line, x, y + 18 * at));
        if (state.asked) {
          c.fillText(`After ${state.asked} questions:`, x2, y2);
          c.fillText('the majority right', x2, y2 + 18);
          c.fillText(`${Math.round((100 * state.crowd) / state.asked)} times in a hundred,`, x2, y2 + 36);
          c.fillText(`the first voter alone ${Math.round((100 * state.alone) / state.asked)}.`, x2, y2 + 54);
        }
      },
      says: (state) => `${state.asked} questions asked.`,
    },
  },
  { title: 'A vote of many', steps: 60, rate: 5, charts: ['crowd', 'alone'] },
);
```

- In the chart, each voter is right with chance 0.6.

**In practice.** Random forests need little tuning. They are a common first try on tables.

> **Try it.** Write `majority(n, p)`: n voters, an odd number, each right with chance p. How often is more than half right? `math.comb(n, k)` counts the ways in which k of n are, and each has the chance `p**k * (1-p)**(n-k)`.

```python start crowd.py
import math


def majority(n, p):
    return 0.0  # placeholder: replace this line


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

## When they copy each other
`majority` held only for voters who are wrong **apart**. Real voters are not: trees that saw much the same rows make much the same mistakes.

Play it. For each question there is one shared hunch, right with chance `p`. Each voter follows the hunch with chance `same`, and else makes up its own mind, right with chance `p`.

> **Then.** Write `vote(n, p, same, rng)`: whether more than half of the n are right on one question. Before you run it, decide whether a crowd in which each copies half the time is nearer one voter alone or a crowd that never copies, and write `'alone'` or `'apart'` in `NEARER`.

```python start copy.py
import random


def vote(n, p, same, rng):
    return rng.random() < p


def how_often(n, p, same, trials=2000, seed=1):
    rng = random.Random(seed)
    return sum(vote(n, p, same, rng) for _ in range(trials)) / trials


NEARER = None
for tenth in range(0, 11):
    print('@line right/101-voters', tenth / 10, how_often(101, 0.6, tenth / 10))
```
```python tests
check('voters apart', lambda: how_often(101, 0.6, 0) > 0.95)
check('voters who all copy are one voter', lambda: 0.55 < how_often(101, 0.6, 1) < 0.65)
check('copying half the time', lambda: how_often(101, 0.6, 0.5) < 0.7)
check('a fifth copying already costs much', lambda: 0.65 < how_often(101, 0.6, 0.2) < 0.85)
check('your guess', lambda: NEARER, 'alone')
```
```done
Copying half the time, the crowd is hardly better than one. Whatever the hunch says, the half who follow it decide. A forest's random rows and columns are there to keep its trees apart.
```
```python answer
import random


def vote(n, p, same, rng):
    hunch = rng.random() < p
    right = sum(hunch if rng.random() < same else rng.random() < p for _ in range(n))
    return right > n / 2


def how_often(n, p, same, trials=2000, seed=1):
    rng = random.Random(seed)
    return sum(vote(n, p, same, rng) for _ in range(trials)) / trials


NEARER = 'alone'
```

## Draw, and put back
Each tree of a forest is given rows drawn at random from all of them, **as many as there are**, with each put back before the next is drawn. So some come twice, and some not at all.

How many are left out? Each draw misses a given row with chance `1 - 1/n`, and there are `n` draws.

> **Then.** Write `draw(rows, rng)` and `left_out(rows, drawn)`, the share of the rows that were never drawn. What share is it, for ten thousand rows?

```python start draw.py
import random


def draw(rows, rng):
    return list(rows)


def left_out(rows, drawn):
    return 0.0


rows = list(range(10000))
drawn = draw(rows, random.Random(1))
print('drawn', len(drawn), ' left out', left_out(rows, drawn))
```
```python tests
check('as many as there are', lambda: len(draw(list(range(50)), random.Random(2))), 50)
check('only rows that are there', lambda: set(draw(list('abc'), random.Random(3))) <= set('abc'))
check('some twice', lambda: len(set(draw(list(range(100)), random.Random(4)))) < 100)
check('the share left out', lambda: left_out([1, 2, 3, 4], [1, 1, 2, 2]), 0.5)
check('for ten thousand', lambda: 0.36 < left_out(rows, draw(rows, random.Random(5))) < 0.376)
```
```done
About 37 in a hundred: `(1 - 1/n)ⁿ` comes to 1/e. Each tree can be tested on the rows it never saw, which gives a forest a test set for nothing.
```
```python answer
import random


def draw(rows, rng):
    return [rng.choice(rows) for _ in rows]


def left_out(rows, drawn):
    return 1 - len(set(drawn)) / len(set(rows))


rows = list(range(10000))
```

# Learn from what is left
## Each learns what the last got wrong
In a forest all trees learn at once. In **boosting** they learn in turn, and each learns only **what the ones before got wrong**.

Begin with the mean. Look at what is left over at each point. Let a tiny tree with one question learn that. Add a share of it to the model, here three tenths, and look again.

```diagram
across
title: Boosting: each tiny tree learns what is left over, and a share of it is added
model(The model so far):::3 --> left[What is left over at each point]:::0
left --> stump[A tiny tree learns it]:::2
stump -- a share of it --> model
```

After a hundred tiny trees there is a fine curve. On tables of data, this still beats neural networks more often than not.

**In practice.** Boosted trees are a usual choice for tables of data, such as payments, loans or sales, and often win contests on them. What is left is the slope of the loss turned round: this too is gradient descent.

> **Try it.** `stump` is there: the best single question. It gives back a function, so `tree(x)` is what the stump says at `x`. Write the two lines that go round: what is left, and adding a share of the new stump.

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

## One wild point
A sensor glitched twice, and two points stand 6 too high. Squared mistakes make those two points shout: what is left there is large, so stump after stump goes after them.

Play it, and watch the middle of the curve as the stumps are added. Then set `glitch` to 0.

```sim
// Boosting, one stump at a time: each step a stump of one question learns what is left over, and a share of it is added
// to the curve. Watch it creep towards the dots, and watch the two glitched dots in the middle: with squared mistakes,
// what is left there is large, and stump after stump pulls the curve up towards them.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'glitch', kind: 'number', default: 6, range: [0, 8, 0.5], says: 'How far the two glitched dots stand too high' },
          { name: 'share', kind: 'number', default: 0.3, range: [0.05, 1, 0.05], says: 'How much of each stump is added' },
        ],
        measures: [{ name: 'off' }],
      },
      init(params) {
        const xs = Array.from({ length: 100 }, (_, i) => i / 20);
        const truth = xs.map((x) => Math.sin(x * 2) + x / 3);
        const ys = truth.map((y, i) => (i === 40 || i === 41 ? y + params.glitch : y));
        const mean = ys.reduce((a, b) => a + b, 0) / ys.length;
        return { xs, truth, ys, said: xs.map(() => mean), share: params.share, stumps: 0 };
      },
      step(state) {
        const left = state.ys.map((y, i) => y - state.said[i]);
        const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
        let best = null;
        for (let at = 5; at < 100; at += 5) {
          const a = mean(left.slice(0, at));
          const b = mean(left.slice(at));
          const off = left.reduce((s, v, i) => s + (v - (i < at ? a : b)) ** 2, 0);
          if (!best || off < best.off) best = { off, at, a, b };
        }
        const said = state.said.map((s, i) => s + state.share * (i < best.at ? best.a : best.b));
        return { ...state, said, stumps: state.stumps + 1 };
      },
      measures(state) {
        const good = state.truth.map((t, i) => (i === 40 || i === 41 ? null : (state.said[i] - t) ** 2)).filter((one) => one !== null);
        return { off: good.reduce((a, b) => a + b, 0) / good.length };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const at = (x, y) => [24 + ((view.width - 48) * x) / 5, view.height - 40 - ((view.height - 70) * (y + 1.5)) / 11.5];
        c.fillStyle = view.look.dim;
        state.ys.forEach((y, i) => {
          const [a, b] = at(state.xs[i], y);
          c.fillRect(a - 2, b - 2, 4, 4);
        });
        c.strokeStyle = view.look.accent;
        c.lineWidth = 2;
        c.beginPath();
        state.said.forEach((y, i) => (i ? c.lineTo(...at(state.xs[i], y)) : c.moveTo(...at(state.xs[i], y))));
        c.stroke();
        c.lineWidth = 1;
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`${state.stumps} stumps added`, 12, view.height - 12);
      },
      says: (state) => `${state.stumps} stumps added.`,
    },
  },
  { title: 'Stump after stump', steps: 100, rate: 8, charts: ['off'] },
);
```

What is left is the slope of the squared loss. The slope of the **absolute** loss is only its sign: +1, -1, or 0. Boost with that, and a wild point counts as much as any other point that is off.

> **Then.** Write `sign(e)`. The same boost, given signs, follows the curve and not the glitch. Which is nearer the true curve on the good points?

```python start wild.py
import math

xs = [i / 20 for i in range(100)]
true = [math.sin(x * 2) + x / 3 for x in xs]
ys = list(true)
ys[40] += 6
ys[41] += 6
mean = lambda a: sum(a) / len(a)


def stump(xs, left):
    tries = []
    for at in range(5, 100, 5):
        a, b = mean(left[:at]), mean(left[at:])
        off = sum((v - a) ** 2 for v in left[:at]) + sum((v - b) ** 2 for v in left[at:])
        tries.append((off, xs[at], a, b))
    _, border, a, b = min(tries)
    return lambda x: a if x < border else b


def boost(rounds, leftover, share=0.3):
    said = [mean(ys)] * len(xs)
    for _ in range(rounds):
        left = [leftover(y - s) for y, s in zip(ys, said)]
        tree = stump(xs, left)
        said = [s + share * tree(x) for s, x in zip(said, xs)]
    return said


def sign(e):
    return 0  # placeholder: replace this line


good = [i for i in range(100) if i not in (40, 41)]
off = lambda said: mean([(said[i] - true[i]) ** 2 for i in good])
squares, signs = boost(100, lambda e: e), boost(100, sign)
for x, a, b, c in list(zip(xs, ys, squares, signs))[::2]:
    print('@line curve/seen', x, a)
    print('@line curve/squares', x, b)
    print('@line curve/signs', x, c)
print('off the good points: squares', off(squares), ' signs', off(signs))
```
```python tests
check('sign', lambda: [sign(-2.5), sign(0), sign(0.1)], [-1, 0, 1])
check('the squares chase the glitch', lambda: off(squares) > 0.1)
check('the signs follow the curve', lambda: off(signs) < 0.03)
```
```done
The same few lines, with another loss's slope, give a model that ignores glitches. Boosting tools let you choose the loss for this reason: it is how you say which mistakes matter.
```
```python answer
import math

xs = [i / 20 for i in range(100)]
true = [math.sin(x * 2) + x / 3 for x in xs]
ys = list(true)
ys[40] += 6
ys[41] += 6
mean = lambda a: sum(a) / len(a)


def stump(xs, left):
    tries = []
    for at in range(5, 100, 5):
        a, b = mean(left[:at]), mean(left[at:])
        off = sum((v - a) ** 2 for v in left[:at]) + sum((v - b) ** 2 for v in left[at:])
        tries.append((off, xs[at], a, b))
    _, border, a, b = min(tries)
    return lambda x: a if x < border else b


def boost(rounds, leftover, share=0.3):
    said = [mean(ys)] * len(xs)
    for _ in range(rounds):
        left = [leftover(y - s) for y, s in zip(ys, said)]
        tree = stump(xs, left)
        said = [s + share * tree(x) for s, x in zip(said, xs)]
    return said


def sign(e):
    return (e > 0) - (e < 0)


good = [i for i in range(100) if i not in (40, 41)]
off = lambda said: mean([(said[i] - true[i]) ** 2 for i in good])
squares, signs = boost(100, lambda e: e), boost(100, sign)
```
