workspace: scale | Training at scale
project: scale2 | 2 · A model too large for one card
joins: running | Running models

# What fills the memory
## Four things to hold
A model is a line of **layers**. Each takes in numbers, works on them with its weights, and hands new ones to the next. To run it, a card holds the weights, and forgets what went into a layer once the next has its numbers.

To **train** it, the card holds four things:

- the **weights**,
- the **gradient**, one number for each weight,
- what the **optimiser** keeps. That is the rule that takes the step. Adam, a common one, keeps two numbers for each weight,
- what went into every layer, **for each example of the batch**.

The first three grow with the model alone. The last grows with the batch too.

```learn
lm4-fit
nn3-adam
```
<!-- cell -->
## Kept for the way back
Why must a layer keep what went into it? The slopes that make up the gradient are found from the last layer back to the first. On this **way back** each layer finds the slopes for its weights, and the slopes for what it took in, which it hands to the layer before.

The slope for a weight is made with the number that weight was multiplied by. So that number must still be there. A model that only runs has no way back, and keeps none of them.

That is why training needs so much more than running.

```learn
nn2-value
```

```sim
// One step of training, layer after layer: on the way there, what went into each layer is kept, and on the way back it is used and let
// go. The most is held at the turn. Without training, a layer's numbers are let go as soon as the next layer has its own.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'trains', kind: 'flag', default: true, says: 'Train the model, and not only run it' },
          { name: 'layers', kind: 'number', default: 8, range: [3, 12, 1], says: 'How many layers the model has' },
        ],
        measures: [{ name: 'held' }],
      },
      init: (params) => ({ trains: params.trains, layers: params.layers, turn: 0, at: -1, held: Array.from({ length: params.layers }, () => false) }),
      step(state) {
        const n = state.layers;
        if (state.turn >= (state.trains ? 2 * n : n)) return state;
        const there = state.turn < n;
        const at = there ? state.turn : 2 * n - 1 - state.turn;
        const held = state.held.map((one, layer) => (layer === at ? there : one && (state.trains || !there)));
        return { ...state, turn: state.turn + 1, at, held };
      },
      measures: (state) => ({ held: state.held.filter(Boolean).length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const n = state.layers;
        const wide = (view.width - 40) / n;
        const high = Math.min(90, view.height - 110);
        c.font = '13px sans-serif';
        state.held.forEach((one, layer) => {
          const x = 20 + layer * wide;
          c.fillStyle = one ? view.look.accent : view.look.faint;
          c.fillRect(x + 3, 40, wide - 6, high);
          if (layer === state.at) {
            c.strokeStyle = view.look.ink;
            c.lineWidth = 3;
            c.strokeRect(x + 3, 40, wide - 6, high);
          }
          c.fillStyle = view.look.dim;
          c.fillText(String(layer + 1), x + wide / 2 - 4, 40 + high + 20);
        });
        const count = state.held.filter(Boolean).length;
        const where = state.turn === 0 ? 'not begun' : state.turn <= n ? `on the way there, at layer ${state.at + 1}` : `on the way back, at layer ${state.at + 1}`;
        c.fillStyle = view.look.ink;
        c.fillText(state.trains ? 'training' : 'only running', 20, 24);
        c.fillText(`${where};`, 20, view.height - 32);
        c.fillText(`held: what went into ${count} of ${n} layers`, 20, view.height - 14);
      },
      says: (state) => `What went into ${state.held.filter(Boolean).length} of ${state.layers} layers is held.`,
    },
  },
  { title: 'What the layers keep in one step', steps: 24, rate: 2, charts: ['held'] },
);
```

In the program, `50_000_000` is fifty million.

**In practice.** On the way through the layers a training program holds more and more, and on the way back it lets what it kept go. When training stops because a card is out of memory, a smaller batch is a common first thing to try.

> **Try it.** Write `memory(model, batch)`, the four in bytes, and `fits(model, batch, room)`. The weights alone would go five times into this card of 24 GB. Does training with a batch of 8 fit? Decide, then run.

```python start memory.py
GB = 10 ** 9
BYTES = 4                      # every number takes 4 bytes here

# A model made up for this lesson, as the card is.
MODEL = {
    'layers': 24,
    'weights': 50_000_000,     # in each layer
    'kept': 12_500_000,        # numbers each layer keeps for the way back, for one example
}


def memory(model, batch):
    """A list of bytes: the weights, the gradient, what Adam keeps, what the layers keep."""
    weights = BYTES * model['layers'] * model['weights']
    return [weights, 0, 0, 0]


def fits(model, batch, room):
    """Whether the four together take no more than room bytes."""
    return True


for batch in (1, 4, 8):
    four = memory(MODEL, batch)
    print(f'a batch of {batch}:', ' + '.join(f'{one / GB:.1f}' for one in four),
          f'= {sum(four) / GB:.1f} GB. On 24 GB it fits: {fits(MODEL, batch, 24 * GB)}')
```
```python tests
_model = {'layers': 24, 'weights': 50_000_000, 'kept': 12_500_000}
_small = {'layers': 2, 'weights': 10, 'kept': 3}
check('the four, for a batch of 8', lambda: list(memory(_model, 8)), [4_800_000_000, 4_800_000_000, 9_600_000_000, 9_600_000_000])
check('a small model, and a batch of 5', lambda: list(memory(_small, 5)), [80, 80, 160, 120])
check('with no examples, the first three are still there', lambda: list(memory(_small, 0)), [80, 80, 160, 0])
check('a batch of 8 on 24 GB', lambda: fits(_model, 8, 24 * 10 ** 9), False)
check('a batch of 4 fills 24 GB to the last byte, and fits', lambda: fits(_model, 4, 24 * 10 ** 9), True)
check('the small one in 439 bytes', lambda: fits(_small, 5, 439), False)
```
```done
It does not: 28.8 GB, six times the weights. The sum counts the gradient as there all through the step. A program that makes it anew on the way back, while what was kept is let go, is fullest at 24.2 GB here, which does not fit either. The sum also leaves out what the training program itself takes, and what is held for a moment while a layer works. So plan with the sum, and leave room to spare.
```
```python answer
GB = 10 ** 9
BYTES = 4

MODEL = {
    'layers': 24,
    'weights': 50_000_000,
    'kept': 12_500_000,
}


def memory(model, batch):
    weights = BYTES * model['layers'] * model['weights']
    kept = BYTES * model['layers'] * model['kept'] * batch
    return [weights, weights, 2 * weights, kept]


def fits(model, batch, room):
    return sum(memory(model, batch)) <= room
```
```python answer layer-by-layer
BYTES = 4


def memory(model, batch):
    four = [0, 0, 0, 0]
    for _ in range(model['layers']):
        four[0] += model['weights'] * BYTES
        four[1] += model['weights'] * BYTES
        four[2] += model['weights'] * BYTES * 2
        four[3] += model['kept'] * BYTES * batch
    return four


def fits(model, batch, room):
    left = room
    for one in memory(model, batch):
        left -= one
    return left >= 0
```
```python fails one-example
BYTES = 4


def memory(model, batch):
    weights = BYTES * model['layers'] * model['weights']
    return [weights, weights, 2 * weights, BYTES * model['layers'] * model['kept']]


def fits(model, batch, room):
    return sum(memory(model, batch)) <= room
```
```python fails one-number-for-adam
BYTES = 4


def memory(model, batch):
    weights = BYTES * model['layers'] * model['weights']
    return [weights, weights, weights, BYTES * model['layers'] * model['kept'] * batch]


def fits(model, batch, room):
    return sum(memory(model, batch)) <= room
```
```python fails full-is-too-full
BYTES = 4


def memory(model, batch):
    weights = BYTES * model['layers'] * model['weights']
    return [weights, weights, 2 * weights, BYTES * model['layers'] * model['kept'] * batch]


def fits(model, batch, room):
    return sum(memory(model, batch)) < room
```

## What is left for the batch
The first three are there whatever the batch is. Only what they leave free on the card is for examples.

A card with twice the memory: how many times as large a batch does it take? Decide, then run.

> **Then.** Write `largest_batch(model, room)`: the largest batch that fits in `room` bytes, or 0 if not even one example does.

```python start batch.py on
def largest_batch(model, room):
    """The most examples a batch may have, or 0."""
    return 0


for room in (16, 24, 32, 48):
    print(f'a card of {room} GB: a batch of {largest_batch(MODEL, room * GB)}')
```
```python tests
_model = {'layers': 24, 'weights': 50_000_000, 'kept': 12_500_000}
_small = {'layers': 2, 'weights': 10, 'kept': 3}
check('24 GB', lambda: largest_batch(_model, 24 * 10 ** 9), 4)
check('48 GB', lambda: largest_batch(_model, 48 * 10 ** 9), 24)
check('no part of an example', lambda: largest_batch(_model, 32 * 10 ** 9), 10)
check('16 GB does not hold the first three', lambda: largest_batch(_model, 16 * 10 ** 9), 0)
check('the small model, one byte short of 5', lambda: largest_batch(_small, 439), 4)
```
```done
24 examples in place of 4. Twice the memory gives six times the batch, since the first three take 19.2 GB of either card. On 16 GB there is no room for a single example.
```
```python answer
GB = 10 ** 9
BYTES = 4

MODEL = {
    'layers': 24,
    'weights': 50_000_000,
    'kept': 12_500_000,
}


def memory(model, batch):
    weights = BYTES * model['layers'] * model['weights']
    kept = BYTES * model['layers'] * model['kept'] * batch
    return [weights, weights, 2 * weights, kept]


def fits(model, batch, room):
    return sum(memory(model, batch)) <= room


def largest_batch(model, room):
    left = room - sum(memory(model, 0))
    return max(0, left // memory(model, 1)[3])
```
```python answer one-more-at-a-time
def largest_batch(model, room):
    batch = 0
    while 4 * model['layers'] * (4 * model['weights'] + model['kept'] * (batch + 1)) <= room:
        batch += 1
    return batch
```
```python fails the-whole-card
def largest_batch(model, room):
    return room // (4 * model['layers'] * model['kept'])
```
```python fails below-nothing
def largest_batch(model, room):
    left = room - 16 * model['layers'] * model['weights']
    return left // (4 * model['layers'] * model['kept'])
```
```python fails rounded-up
import math


def largest_batch(model, room):
    left = room - 16 * model['layers'] * model['weights']
    return max(0, math.ceil(left / (4 * model['layers'] * model['kept'])))
```

## A copy on every worker
In data parallelism, part 1's way, every worker has a copy of the model and a share of the batch. Which of the four things does that make smaller?

Take a model twice as deep, 48 such layers, and a batch of 48. The program writes that model `{**MODEL, 'layers': 48}`: all that is in `MODEL`, but with 48 layers. How many workers does it take until each needs no more than 24 GB? Decide, then run.

> **Then.** Mend `each_holds(model, batch, workers)`: the bytes each worker holds in data parallelism. The batch divides evenly over the workers.

```python start copies.py on
def each_holds(model, batch, workers):
    """Bytes on each worker, where each has a copy of the model and its share of the batch."""
    return sum(memory(model, batch)) / workers


DEEP = {**MODEL, 'layers': 48}
for workers in (1, 2, 4, 8, 16, 48):
    print(f'{workers:2} workers: each holds {each_holds(DEEP, 48, workers) / GB:5.1f} GB')
```
```python tests
_model = {'layers': 24, 'weights': 50_000_000, 'kept': 12_500_000}
_deep = {'layers': 48, 'weights': 50_000_000, 'kept': 12_500_000}
check('one worker holds it all', lambda: each_holds(_model, 8, 1), 28_800_000_000)
check('four workers, a batch of 8', lambda: each_holds(_model, 8, 4), 21_600_000_000)
check('the deep model, 16 workers', lambda: each_holds(_deep, 48, 16), 45_600_000_000)
check('the deep model, one example on each', lambda: each_holds(_deep, 48, 48), 40_800_000_000)
```
```done
No number of workers is enough. With a single example each still holds 40.8 GB, and 38.4 of them are the copy: weights, gradient, and Adam's two numbers. So the model itself has to be cut, and the next two lessons cut it in two ways.
```
```python answer
GB = 10 ** 9
BYTES = 4

MODEL = {
    'layers': 24,
    'weights': 50_000_000,
    'kept': 12_500_000,
}


def memory(model, batch):
    weights = BYTES * model['layers'] * model['weights']
    kept = BYTES * model['layers'] * model['kept'] * batch
    return [weights, weights, 2 * weights, kept]


def each_holds(model, batch, workers):
    return sum(memory(model, batch // workers))
```
```python answer only-the-last-is-shared
def each_holds(model, batch, workers):
    numbers = 4 * model['weights'] + model['kept'] * batch / workers
    return 4 * model['layers'] * numbers
```
```python fails the-gradient-is-shared
def each_holds(model, batch, workers):
    numbers = 3 * model['weights'] + (model['weights'] + model['kept'] * batch) / workers
    return 4 * model['layers'] * numbers
```
```python fails the-whole-batch-on-each
def each_holds(model, batch, workers):
    return 4 * model['layers'] * (4 * model['weights'] + model['kept'] * batch)
```

# Tensor parallelism: a layer cut in pieces
## Some rows for each worker
The heart of a layer is `m · x`: a **matrix**, its weights in rows, times a **vector**, the list of numbers that goes in. **Each row makes one number of the answer**: multiply the row and `x` place by place, and add up. No row needs another.

So cut the matrix. Each worker holds some of the rows, and all of `x`. It makes its piece of the answer. Then an **all-gather** joins the pieces, and every worker has the whole.

This is **tensor parallelism**. A tensor is a table of numbers, as a matrix is.

```learn
la2-matvec
scale1-collectives
```

```diagram
across
title: A matrix of four rows cut over two workers: each has all of x, and makes half of the answer
x[All of x]:::0 --> w1[Worker 1: rows 1 and 2]:::1
x --> w2[Worker 2: rows 3 and 4]:::1
w1 -- numbers 1 and 2 --> ag{All-gather}:::5
w2 -- numbers 3 and 4 --> ag
ag --> done(Each has the whole answer):::3
```

A weight's gradient, and what Adam keeps for it, stay with the weight. So they are cut too.

**In practice.** Names differ between libraries. One that writes the vector on the left of the matrix may call this same cut “column parallel”. To know what is cut, ask whether each worker makes some of the answer's numbers.

> **Try it.** Write `rows_of(m, n)`, and `layer(parts, x)` with `apply` and `all_gather`: each worker must end with what the whole matrix gives.

```python start rows.py
def apply(m, v):
    """The matrix m times the vector v: one number for each row."""
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def all_gather(pieces):
    """Worker i has pieces[i]. Each ends with all of them, joined in order."""
    return [[one for piece in pieces for one in piece] for _ in pieces]


def rows_of(m, n):
    """The rows of m in n even parts, in their order: worker i holds part i."""
    return [m for _ in range(n)]


def layer(parts, x):
    """Worker i holds the rows parts[i], and each has all of x. What each worker ends with."""
    return [apply(part, x) for part in parts]


M = [[1, 2, 3, 4],
     [0, 1, 0, 1],
     [2, 0, 2, 0],
     [1, 1, 1, 1]]
x = [1, 2, 3, 4]
print('one worker with the whole matrix:', apply(M, x))
for at, part in enumerate(rows_of(M, 2), start=1):
    print(f'worker {at} holds', part)
print('what each of the two ends with:', layer(rows_of(M, 2), x))
```
```python tests
_m = [[1, 2, 3, 4], [0, 1, 0, 1], [2, 0, 2, 0], [1, 1, 1, 1]]
_tall = [[1, 0], [0, 1], [1, 1], [2, 0], [0, 2], [2, 2]]
_seen = []
_apply = apply


def apply(m, v):
    _seen.append((len(m), len(v)))
    return _apply(m, v)


def _work(m, n, x):
    _seen.clear()
    layer(rows_of(m, n), x)
    return list(_seen)


check('the rows in two parts', lambda: [list(part) for part in rows_of(_m, 2)], [_m[:2], _m[2:]])
check('six rows over three workers', lambda: [list(part) for part in rows_of(_tall, 3)], [_tall[:2], _tall[2:4], _tall[4:]])
check('each of two ends with the whole answer', lambda: [list(one) for one in layer(rows_of(_m, 2), [1, 2, 3, 4])], [[30, 6, 8, 10]] * 2)
check('each of three, too', lambda: [list(one) for one in layer(rows_of(_tall, 3), [5, 7])], [[5, 7, 12, 10, 14, 24]] * 3)
check('each worker applies its own two rows, once, to all of x', lambda: _work(_m, 2, [1, 2, 3, 4]), [(2, 4), (2, 4)])
```
```done
The same answer as one worker with the whole matrix, and each held half of it. With all four rows on both, the answer would be right too, and nothing would be saved.
```
```python answer
def apply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def all_gather(pieces):
    return [[one for piece in pieces for one in piece] for _ in pieces]


def rows_of(m, n):
    size = len(m) // n
    return [m[i * size:(i + 1) * size] for i in range(n)]


def layer(parts, x):
    return all_gather([apply(part, x) for part in parts])


M = [[1, 2, 3, 4],
     [0, 1, 0, 1],
     [2, 0, 2, 0],
     [1, 1, 1, 1]]
x = [1, 2, 3, 4]
```
```python answer row-by-row
def apply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def all_gather(pieces):
    return [[one for piece in pieces for one in piece] for _ in pieces]


def rows_of(m, n):
    parts = [[] for _ in range(n)]
    for at, row in enumerate(m):
        parts[at * n // len(m)].append(row)
    return parts


def layer(parts, x):
    pieces = []
    for part in parts:
        pieces.append(apply(part, x))
    return all_gather(pieces)
```
```python fails not-joined
def apply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def rows_of(m, n):
    size = len(m) // n
    return [m[i * size:(i + 1) * size] for i in range(n)]


def layer(parts, x):
    return [apply(part, x) for part in parts]
```
```python fails columns-for-rows
def apply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def all_gather(pieces):
    return [[one for piece in pieces for one in piece] for _ in pieces]


def rows_of(m, n):
    size = len(m[0]) // n
    return [[row[i * size:(i + 1) * size] for row in m] for i in range(n)]


def layer(parts, x):
    return all_gather([apply(part, x) for part in parts])
```
```python fails dealt-like-cards
def apply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def all_gather(pieces):
    return [[one for piece in pieces for one in piece] for _ in pieces]


def rows_of(m, n):
    return [m[i::n] for i in range(n)]


def layer(parts, x):
    return all_gather([apply(part, x) for part in parts])
```

## The other cut: columns
Now give each worker some **columns**. The first columns are only ever multiplied by the first numbers of `x`, so a worker needs only the piece of `x` that meets its columns.

But a row now lies across all the workers, and each number of the answer is a sum along a whole row. So each worker has **a part of every sum**. The parts must be added up, place by place, and every worker needs the total. That is an all-reduce.

With 4 rows and two workers, how many numbers has each worker made before anything is sent: two, as with rows, or four? Decide, then run.

> **Then.** Write `columns_of(m, n)`, and `layer_by_columns(parts, pieces)`, where worker `i` has the columns `parts[i]` and the piece `pieces[i]` of `x`.

```python start columns.py on
def scatter(data, n):
    """Worker i ends with piece i of data, cut into n even pieces."""
    size = len(data) // n
    return [data[i * size:(i + 1) * size] for i in range(n)]


def all_reduce(lists):
    """Worker i has lists[i], all as long. Each ends with their sum, place by place."""
    return [[sum(place) for place in zip(*lists)] for _ in lists]


def columns_of(m, n):
    """The columns of m in n even parts: worker i holds, of every row, piece i."""
    return rows_of(m, n)


def layer_by_columns(parts, pieces):
    """What each worker ends with: the whole answer."""
    return [apply(part, piece) for part, piece in zip(parts, pieces)]


for at, (part, piece) in enumerate(zip(columns_of(M, 2), scatter(x, 2)), start=1):
    print(f'worker {at} holds {part} and {piece}, and makes {apply(part, piece)}')
print('what each ends with:', layer_by_columns(columns_of(M, 2), scatter(x, 2)))
print('the whole matrix:   ', apply(M, x))
```
```python tests
_m = [[1, 2, 3, 4], [0, 1, 0, 1], [2, 0, 2, 0], [1, 1, 1, 1]]
_wide = [[1, 0, 2, 0, 3, 0], [0, 1, 0, 1, 0, 1]]
_plain = lambda parts: [[list(row) for row in part] for part in parts]
_ends = lambda all: [list(one) for one in all]
check('the columns in two parts', lambda: _plain(columns_of(_m, 2)), [[[1, 2], [0, 1], [2, 0], [1, 1]], [[3, 4], [0, 1], [2, 0], [1, 1]]])
check('six columns over three workers', lambda: _plain(columns_of(_wide, 3)), [[[1, 0], [0, 1]], [[2, 0], [0, 1]], [[3, 0], [0, 1]]])
check('a matrix of one row has columns too', lambda: _plain(columns_of([[1, 2, 3, 4]], 2)), [[[1, 2]], [[3, 4]]])
check('each of two ends with the whole answer', lambda: _ends(layer_by_columns(columns_of(_m, 2), [[1, 2], [3, 4]])), [[30, 6, 8, 10]] * 2)
check('each of three, too', lambda: _ends(layer_by_columns(columns_of(_wide, 3), [[1, 2], [3, 4], [5, 6]])), [[22, 12]] * 3)
```
```done
Four each, and not one of them finished. An all-reduce puts twice as much on each link of a ring as an all-gather of an answer as long: part 1 had it as a reduce-scatter and then an all-gather. In return, no worker needed all of x.
```
```python answer
def apply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def all_gather(pieces):
    return [[one for piece in pieces for one in piece] for _ in pieces]


def rows_of(m, n):
    size = len(m) // n
    return [m[i * size:(i + 1) * size] for i in range(n)]


def layer(parts, x):
    return all_gather([apply(part, x) for part in parts])


def scatter(data, n):
    size = len(data) // n
    return [data[i * size:(i + 1) * size] for i in range(n)]


def all_reduce(lists):
    return [[sum(place) for place in zip(*lists)] for _ in lists]


def columns_of(m, n):
    size = len(m[0]) // n
    return [[row[i * size:(i + 1) * size] for row in m] for i in range(n)]


def layer_by_columns(parts, pieces):
    return all_reduce([apply(part, piece) for part, piece in zip(parts, pieces)])
```
```python answer each-row-scattered
def apply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def scatter(data, n):
    size = len(data) // n
    return [data[i * size:(i + 1) * size] for i in range(n)]


def columns_of(m, n):
    cut = [scatter(row, n) for row in m]
    return [[row[i] for row in cut] for i in range(n)]


def layer_by_columns(parts, pieces):
    total = [0] * len(parts[0])
    for part, piece in zip(parts, pieces):
        for at, one in enumerate(apply(part, piece)):
            total[at] += one
    return [list(total) for _ in parts]
```
```python fails joined-not-added
def apply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def columns_of(m, n):
    size = len(m[0]) // n
    return [[row[i * size:(i + 1) * size] for row in m] for i in range(n)]


def layer_by_columns(parts, pieces):
    made = [apply(part, piece) for part, piece in zip(parts, pieces)]
    return [[one for piece in made for one in piece] for _ in made]
```
```python fails a-part-of-each-sum
def apply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def columns_of(m, n):
    size = len(m[0]) // n
    return [[row[i * size:(i + 1) * size] for row in m] for i in range(n)]


def layer_by_columns(parts, pieces):
    return [apply(part, piece) for part, piece in zip(parts, pieces)]
```

## Two matrices, one after the other
A cut by rows leaves each worker with a piece of the answer. A cut by columns needs only a piece of what goes in. So let the second follow the first.

Between two matrices a network has a **bend**, a rule each number goes through alone. Here, what is below 0 becomes 0. A worker can bend its own piece.

```diagram
across
title: Two matrices on two workers: the first is cut by rows, the second by columns
x[All of x]:::0 --> a1[Worker 1: rows of the first]:::1
x --> a2[Worker 2: rows of the first]:::2
a1 -- its piece, bent --> b1[Worker 1: columns of the second]:::1
a2 -- its piece, bent --> b2[Worker 2: columns of the second]:::2
b1 --> ar{All-reduce}:::5
b2 --> ar
ar --> y(Each has the whole answer):::3
```

How often must the workers send for the two matrices? Decide, then run.

> **Further.** Write `pair(rows, columns, x)` with as few collectives as you can. Worker `i` has `rows[i]` of the first matrix and `columns[i]` of the second.

```python start pair.py on
def bend(v):
    """What is below 0 becomes 0."""
    return [max(0, one) for one in v]


def pair(rows, columns, x):
    """The first matrix, the bend, the second matrix: what each worker ends with."""
    return [x for _ in rows]


FIRST = [[1, 0], [0, -1], [2, 1], [-1, 0]]
SECOND = [[1, 1, 1, 1], [0, 2, 1, 0]]
print('one worker:', apply(SECOND, bend(apply(FIRST, [3, 2]))))
print('each of two:', pair(rows_of(FIRST, 2), columns_of(SECOND, 2), [3, 2]))
```
```python tests
_first = [[1, 0], [0, -1], [2, 1], [-1, 0]]
_second = [[1, 1, 1, 1], [0, 2, 1, 0]]
_sent = []
_gather, _reduce = all_gather, all_reduce


def all_gather(pieces):
    _sent.append('all-gather')
    return _gather(pieces)


def all_reduce(lists):
    _sent.append('all-reduce')
    return _reduce(lists)


def _sends(n):
    _sent.clear()
    pair(rows_of(_first, n), columns_of(_second, n), [3, 2])
    return list(_sent)


check('two workers', lambda: [list(one) for one in pair(rows_of(_first, 2), columns_of(_second, 2), [3, 2])], [[11, 8]] * 2)
check('four workers', lambda: [list(one) for one in pair(rows_of(_first, 4), columns_of(_second, 4), [3, 2])], [[11, 8]] * 4)
check('another x', lambda: [list(one) for one in pair(rows_of(_first, 2), columns_of(_second, 2), [-1, -2])], [[3, 4]] * 2)
check('how many all-gathers it takes', lambda: _sends(2).count('all-gather'), 0)
check('it sends no more than once', lambda: len(_sends(2)) <= 1)
```
```done
Once, for two matrices. On the way back it is once more: from its rows of the first matrix, each worker finds only a part of each slope for x. A second all-reduce adds the parts up. Keep the two in mind for Which to use.
```
```python answer
def apply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def all_gather(pieces):
    return [[one for piece in pieces for one in piece] for _ in pieces]


def rows_of(m, n):
    size = len(m) // n
    return [m[i * size:(i + 1) * size] for i in range(n)]


def all_reduce(lists):
    return [[sum(place) for place in zip(*lists)] for _ in lists]


def columns_of(m, n):
    size = len(m[0]) // n
    return [[row[i * size:(i + 1) * size] for row in m] for i in range(n)]


def layer_by_columns(parts, pieces):
    return all_reduce([apply(part, piece) for part, piece in zip(parts, pieces)])


def bend(v):
    return [max(0, one) for one in v]


def pair(rows, columns, x):
    return layer_by_columns(columns, [bend(apply(part, x)) for part in rows])
```
```python answer worker-by-worker
def apply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def all_gather(pieces):
    return [[one for piece in pieces for one in piece] for _ in pieces]


def rows_of(m, n):
    size = len(m) // n
    return [m[i * size:(i + 1) * size] for i in range(n)]


def all_reduce(lists):
    return [[sum(place) for place in zip(*lists)] for _ in lists]


def columns_of(m, n):
    size = len(m[0]) // n
    return [[row[i * size:(i + 1) * size] for row in m] for i in range(n)]


def pair(rows, columns, x):
    made = []
    for mine, next_mine in zip(rows, columns):
        piece = [one if one > 0 else 0 for one in apply(mine, x)]
        made.append(apply(next_mine, piece))
    return all_reduce(made)
```
```python answer added-up-in-place
def apply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def all_gather(pieces):
    return [[one for piece in pieces for one in piece] for _ in pieces]


def rows_of(m, n):
    size = len(m) // n
    return [m[i * size:(i + 1) * size] for i in range(n)]


def scatter(data, n):
    size = len(data) // n
    return [data[i * size:(i + 1) * size] for i in range(n)]


def all_reduce(lists):
    return [[sum(place) for place in zip(*lists)] for _ in lists]


def columns_of(m, n):
    cut = [scatter(row, n) for row in m]
    return [[row[i] for row in cut] for i in range(n)]


def layer_by_columns(parts, pieces):
    total = [0] * len(parts[0])
    for part, piece in zip(parts, pieces):
        for at, one in enumerate(apply(part, piece)):
            total[at] += one
    return [list(total) for _ in parts]


def bend(v):
    return [max(0, one) for one in v]


def pair(rows, columns, x):
    return layer_by_columns(columns, [bend(apply(part, x)) for part in rows])
```
```python fails joined-in-between
def apply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def all_gather(pieces):
    return [[one for piece in pieces for one in piece] for _ in pieces]


def rows_of(m, n):
    size = len(m) // n
    return [m[i * size:(i + 1) * size] for i in range(n)]


def all_reduce(lists):
    return [[sum(place) for place in zip(*lists)] for _ in lists]


def columns_of(m, n):
    size = len(m[0]) // n
    return [[row[i * size:(i + 1) * size] for row in m] for i in range(n)]


def pair(rows, columns, x):
    whole = all_gather([apply(part, x) for part in rows])
    size = len(whole[0]) // len(rows)
    made = []
    for i, part in enumerate(columns):
        piece = [max(0, one) for one in whole[i][i * size:(i + 1) * size]]
        made.append(apply(part, piece))
    return all_reduce(made)
```
```python fails bent-at-the-end
def apply(m, v):
    return [sum(a * b for a, b in zip(row, v)) for row in m]


def all_gather(pieces):
    return [[one for piece in pieces for one in piece] for _ in pieces]


def rows_of(m, n):
    size = len(m) // n
    return [m[i * size:(i + 1) * size] for i in range(n)]


def all_reduce(lists):
    return [[sum(place) for place in zip(*lists)] for _ in lists]


def columns_of(m, n):
    size = len(m[0]) // n
    return [[row[i * size:(i + 1) * size] for row in m] for i in range(n)]


def pair(rows, columns, x):
    made = [apply(two, apply(one, x)) for one, two in zip(rows, columns)]
    return [[max(0, one) for one in whole] for whole in all_reduce(made)]
```

# Pipeline parallelism: layers in a line
## Hand it to the next
The other way to cut a model leaves every layer whole. The workers stand in a line, and each holds some layers that follow each other. The first puts the batch through its layers and hands what comes out to the second, and so on down the line. This is **pipeline parallelism**.

With the whole batch at once, one worker works and the others wait. So the batch is cut into **small batches**. When the first worker has handed on one, it takes the next, while the second works on the first.

Count time in **turns**: in one turn, a worker puts one small batch through its layers.

```learn
scale1-split
```

```sim
// Small batches go down a line of workers. Each step is one turn: a worker takes the small batch that the worker above it had in the
// turn before. An empty place is a worker that stands idle: look for them at the beginning and at the end.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'workers', kind: 'number', default: 3, range: [1, 6, 1], says: 'How many workers stand in the line' },
          { name: 'batches', kind: 'number', default: 5, range: [1, 10, 1], says: 'How many small batches go down it' },
        ],
        measures: [{ name: 'at work' }],
      },
      init: (params) => ({ workers: params.workers, batches: params.batches, turn: 0 }),
      step: (state) => (state.turn >= state.workers + state.batches - 1 ? state : { ...state, turn: state.turn + 1 }),
      measures(state) {
        let busy = 0;
        for (let at = 0; at < state.workers; at += 1) if (state.turn - at >= 1 && state.turn - at <= state.batches) busy += 1;
        return { 'at work': busy };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line over the picture goes in two, and the picture leaves room for both.
        const head = view.width < 400 ? 17 : 0;
        const left = 80;
        const turns = state.workers + state.batches - 1;
        const wide = Math.min(56, (view.width - left - 12) / turns);
        const high = Math.min(44, (view.height - 80 - head) / state.workers);
        c.font = '13px sans-serif';
        for (let at = 0; at < state.workers; at += 1) {
          const y = 34 + head + at * high;
          c.fillStyle = view.look.dim;
          c.fillText(`worker ${at + 1}`, 12, y + high / 2 + 5);
          for (let turn = 1; turn <= state.turn; turn += 1) {
            const batch = turn - at;
            const x = left + (turn - 1) * wide;
            if (batch >= 1 && batch <= state.batches) {
              c.fillStyle = turn === state.turn ? view.look.accent : view.look.faint;
              c.fillRect(x + 2, y + 2, wide - 4, high - 4);
              c.fillStyle = view.look.ink;
              c.fillText(String(batch), x + wide / 2 - 4, y + high / 2 + 5);
            } else {
              c.strokeStyle = view.look.line;
              c.lineWidth = 1;
              c.strokeRect(x + 3, y + 3, wide - 6, high - 6);
            }
          }
        }
        c.fillStyle = view.look.dim;
        const said = 'the turns go to the right;\na number is the small batch';
        (head ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, 20 + 17 * at));
        c.fillStyle = view.look.ink;
        c.fillText(state.turn === turns ? `through in ${turns} turns` : `turn ${state.turn}`, 12, view.height - 14);
      },
      says: (state) => `${state.turn} turns done.`,
    },
  },
  { title: 'Small batches down a line of workers', steps: 16, rate: 1, charts: ['at work'] },
);
```

**In practice.** Libraries that train this way call the small batches micro-batches. The places where workers stand idle at both ends have a name too: the bubble.

> **Try it.** Write `who_when(workers, batches)`, and the program draws it. How many turns do four small batches take through four workers: 4, 7 or 16? Decide, play the line above, then write it.

```python start line.py
def who_when(workers, batches):
    """A row for each worker, with a place for each turn until all is through the line:
    the small batch it works on, counted from 1, or 0 where it stands idle."""
    return [[0] * batches for _ in range(workers)]


def draw(rows):
    for at, row in enumerate(rows, start=1):
        print(f'  worker {at}:', ' '.join(str(one) if one else '.' for one in row))
    print(f'  {len(rows[0])} turns')


for workers, batches in ((2, 3), (4, 4)):
    print(f'{workers} workers, {batches} small batches')
    draw(who_when(workers, batches))
```
```python tests
_rows = lambda workers, batches: [list(row) for row in who_when(workers, batches)]
check('two workers, three small batches', lambda: _rows(2, 3), [[1, 2, 3, 0], [0, 1, 2, 3]])
check('four small batches through four workers: the turns', lambda: len(who_when(4, 4)[0]), 7)
check('three workers, one small batch', lambda: _rows(3, 1), [[1, 0, 0], [0, 1, 0], [0, 0, 1]])
check('one worker is never idle', lambda: _rows(1, 5), [[1, 2, 3, 4, 5]])
check('three workers, five small batches', lambda: _rows(3, 5), [[1, 2, 3, 4, 5, 0, 0], [0, 1, 2, 3, 4, 5, 0], [0, 0, 1, 2, 3, 4, 5]])
```
```done
Seven. The first small batch needs four turns to come through, and then one more comes out each turn. Each row of the drawing is the row above it, one turn later. The gradients of the small batches are put together as part 1 did for shares: each counted by its examples. So the step is that of the whole batch, as long as no layer looks across the examples of a batch.
```
```python answer
def who_when(workers, batches):
    rows = []
    for worker in range(workers):
        rows.append([0] * worker + list(range(1, batches + 1)) + [0] * (workers - 1 - worker))
    return rows


def draw(rows):
    for at, row in enumerate(rows, start=1):
        print(f'  worker {at}:', ' '.join(str(one) if one else '.' for one in row))
    print(f'  {len(rows[0])} turns')
```
```python answer turn-by-turn
def who_when(workers, batches):
    rows = [[] for _ in range(workers)]
    now, waiting = [0] * workers, list(range(1, batches + 1))
    while waiting or any(now[:-1]):
        now = [waiting.pop(0) if waiting else 0] + now[:-1]
        for row, one in zip(rows, now):
            row.append(one)
    return rows
```
```python fails all-begin-at-once
def who_when(workers, batches):
    return [list(range(1, batches + 1)) for _ in range(workers)]
```
```python fails the-whole-batch-first
def who_when(workers, batches):
    rows = [[0] * (workers * batches) for _ in range(workers)]
    for worker in range(workers):
        for batch in range(batches):
            rows[worker][worker * batches + batch] = batch + 1
    return rows
```
```python fails the-end-left-off
def who_when(workers, batches):
    return [([0] * worker + list(range(1, batches + 1)))[:batches] for worker in range(workers)]
```

## Idle at both ends
A worker far down the line waits at the start. One near its head has nothing left to do at the end. Count the dots in each row of your drawing.

Now cut the same batch into more small batches, and the line runs longer. Does each worker then stand idle for fewer turns, for as many, or for more? Decide, then run.

> **Then.** Write `idle(workers, batches)`, the turns each worker stands idle, and `lost(workers, batches)`, what share of all the turns that is.

```python start idle.py on
def idle(workers, batches):
    """The turns in which one worker stands idle, while all the small batches go down the line."""
    return 0


def lost(workers, batches):
    """The share of all the turns in which a worker stands idle, from 0 to 1."""
    return 0.0


for batches in (1, 2, 4, 8, 16, 32):
    print('@line share-of-turns-idle/four-workers', batches, lost(4, batches))
    print(f'4 workers, {batches:2} small batches: idle for {idle(4, batches)} turns,'
          f' {lost(4, batches):.0%} of them')
```
```python tests
check('four workers, four small batches', lambda: idle(4, 4), 3)
check('four workers, 32 small batches', lambda: idle(4, 32), 3)
check('eight workers', lambda: idle(8, 4), 7)
check('one worker', lambda: (idle(1, 5), lost(1, 5)), (0, 0))
check('one batch, not cut: three turns of four are lost', lambda: lost(4, 1), 0.75)
check('32 small batches', lambda: lost(4, 32), 3 / 35)
check('two workers, three small batches', lambda: lost(2, 3), 0.25)
```
```done
As many: three turns, however many small batches there are. But they are three of 35 with 32 small batches, and three of four with one. And more workers stand idle longer: each worker for one turn less than there are workers.
```
```python answer
def who_when(workers, batches):
    rows = []
    for worker in range(workers):
        rows.append([0] * worker + list(range(1, batches + 1)) + [0] * (workers - 1 - worker))
    return rows


def idle(workers, batches):
    return workers - 1


def lost(workers, batches):
    return idle(workers, batches) / (batches + workers - 1)
```
```python answer counted-in-the-drawing
def who_when(workers, batches):
    turns = range(1, workers + batches)
    return [[turn - at if 1 <= turn - at <= batches else 0 for turn in turns] for at in range(workers)]


def idle(workers, batches):
    return who_when(workers, batches)[0].count(0)


def lost(workers, batches):
    first = who_when(workers, batches)[0]
    return first.count(0) / len(first)
```
```python fails a-share-of-the-batches
def idle(workers, batches):
    return workers - 1


def lost(workers, batches):
    return (workers - 1) / batches
```
```python fails all-workers-together
def idle(workers, batches):
    return workers * (workers - 1)


def lost(workers, batches):
    return (workers - 1) / (batches + workers - 1)
```
```python fails idle-for-each-batch
def idle(workers, batches):
    return (workers - 1) * batches


def lost(workers, batches):
    return (workers - 1) / (batches + workers - 1)
```

## What the turns leave out
**The way back.** The slopes go up the line, from the last worker to the first. If that begins once the way there has ended, and each of its turns takes as long as the others, it has the same drawing the other way round, and the same share is lost.

**Layers that take longer than others.** Here every turn is as long. In a real line the slowest worker sets the pace, so the layers are shared out by the time they take, and not by their number.

**The sending.** Handing on takes time too, and the next lesson counts it.

# Which to use
## What goes over the links
Three ways to share the work, and each sends something else:

| Way | What is sent | How often in a step |
|---|---|---|
| Data | the gradient of every weight | one all-reduce |
| Tensor | what a layer gives, and on the way back the slopes for what it took in | two all-reduces in each layer |
| Pipeline | the same two, but only where the line is cut | there and back, for each small batch |

A layer here is the pair of matrices from Tensor parallelism. For one example it takes in `passed` numbers, and gives as many. In tensor parallelism every worker has the whole batch. In a pipeline, all of the batch passes each cut.

```learn
scale1-ring
```

**In practice.** Large runs often use several ways at once. A usual plan is tensor parallelism among the cards of one machine, where links are fastest, and pipeline or data parallelism between machines.

> **Try it.** Write `sends(model, batch, workers)`: the bytes one link carries in a step, for data, tensor and pipeline, in that order. Which sends least, and which most? Decide, then run.

```python start sends.py
GB = 10 ** 9
BYTES = 4

# Made up for this lesson. An example is a text of 1000 words, each a row of 2500 numbers.
# The first matrix of a layer turns a row into 10,000 numbers, and the second turns it back.
MODEL = {
    'layers': 24,
    'weights': 50_000_000,     # in each layer: 2 matrices of 2500 times 10,000
    'kept': 12_500_000,        # numbers a layer keeps for one example: what goes into each matrix
    'passed': 2_500_000,       # numbers a layer takes in for one example, and gives
}


def ring_link(n, size):
    """Bytes each link of a ring of n carries in an all-reduce of size bytes, as in part 1."""
    return 2 * (n - 1) * size / n


def sends(model, batch, workers):
    """Bytes one link carries in a step: a list for data, tensor and pipeline."""
    gradient = BYTES * model['layers'] * model['weights']
    return [ring_link(workers, gradient), 0, 0]


for batch in (8, 32):
    data, tensor, pipeline = sends(MODEL, batch, 4)
    print(f'4 workers, a batch of {batch:2}: data {data / GB:.2f} GB,'
          f' tensor {tensor / GB:.2f} GB, pipeline {pipeline / GB:.2f} GB')
```
```python tests
_model = {'layers': 24, 'weights': 50_000_000, 'kept': 12_500_000, 'passed': 2_500_000}
_small = {'layers': 3, 'weights': 90, 'kept': 25, 'passed': 5}
_sent = lambda *given: [round(one) for one in sends(*given)]
check('data: one all-reduce of the gradient', lambda: _sent(_model, 8, 4)[0], 7_200_000_000)
check('tensor: two all-reduces in each of 24 layers', lambda: _sent(_model, 8, 4)[1], 5_760_000_000)
check('pipeline: there and back over one cut', lambda: _sent(_model, 8, 4)[2], 160_000_000)
check('a larger batch', lambda: _sent(_model, 32, 4), [7_200_000_000, 23_040_000_000, 640_000_000])
check('a small model on two workers', lambda: _sent(_small, 6, 2), [1080, 720, 240])
check('and on three', lambda: _sent(_small, 6, 3), [1440, 960, 240])
```
```done
The pipeline sends least, by far. Which sends most depends on the batch: the gradient is as long as the model has weights, whatever the batch is, and what the layers hand on grows with it. At 8 data sends most, and at 32 tensor does.
```
```python answer
GB = 10 ** 9
BYTES = 4

MODEL = {
    'layers': 24,
    'weights': 50_000_000,
    'kept': 12_500_000,
    'passed': 2_500_000,
}


def ring_link(n, size):
    return 2 * (n - 1) * size / n


def sends(model, batch, workers):
    gradient = BYTES * model['layers'] * model['weights']
    passed = BYTES * model['passed'] * batch
    return [ring_link(workers, gradient),
            2 * model['layers'] * ring_link(workers, passed),
            2 * passed]
```
```python answer added-up
def sends(model, batch, workers):
    share = (workers - 1) / workers
    data = tensor = 0
    for _ in range(model['layers']):
        data += 2 * share * 4 * model['weights']
        for way in ('there', 'back'):
            tensor += 2 * share * 4 * model['passed'] * batch
    pipeline = sum(4 * model['passed'] * batch for way in ('there', 'back'))
    return [data, tensor, pipeline]
```
```python fails one-layer-only
def sends(model, batch, workers):
    ring = 2 * (workers - 1) / workers
    passed = 4 * model['passed'] * batch
    return [ring * 4 * model['layers'] * model['weights'], 2 * ring * passed, 2 * passed]
```
```python fails only-the-way-there
def sends(model, batch, workers):
    ring = 2 * (workers - 1) / workers
    passed = 4 * model['passed'] * batch
    return [ring * 4 * model['layers'] * model['weights'], model['layers'] * ring * passed, passed]
```
```python fails a-gradient-for-each-example
def sends(model, batch, workers):
    ring = 2 * (workers - 1) / workers
    passed = 4 * model['passed'] * batch
    gradient = 4 * model['layers'] * model['weights'] * batch
    return [ring * gradient, 2 * model['layers'] * ring * passed, 2 * passed]
```

## What each worker holds
A way is of use only if its share fits on a card.

- **Data**: a copy of the model, and what is kept for its share of the batch.
- **Tensor**: a share of every weight, so of the first three things. But a cut by rows needs **all** of what goes into the layer. So of the numbers a layer keeps, `passed` are whole on every worker, and only the others are shared.
- **Pipeline**: a share of the layers, with all that belongs to them, and what they keep for the whole batch.

This step needs 28.8 GB. Four cards of 8 GB have 32 together. Which of the three ways fit on them? Decide, then run.

> **Then.** Write `holds(model, batch, workers)`: the bytes on each worker, for data, tensor and pipeline. Batch and layers divide evenly.

```python start holds.py on
def memory(model, batch):
    """A list of bytes: the weights, the gradient, what Adam keeps, what the layers keep."""
    weights = BYTES * model['layers'] * model['weights']
    kept = BYTES * model['layers'] * model['kept'] * batch
    return [weights, weights, 2 * weights, kept]


def holds(model, batch, workers):
    """Bytes on each worker: a list for data, tensor and pipeline."""
    whole = sum(memory(model, batch))
    return [whole / workers, whole / workers, whole / workers]


for name, one in zip(('data', 'tensor', 'pipeline'), holds(MODEL, 8, 4)):
    print(f'{name:8} each of 4 workers holds {one / GB:5.2f} GB. On 8 GB it fits: {one <= 8 * GB}')
```
```python tests
_model = {'layers': 24, 'weights': 50_000_000, 'kept': 12_500_000, 'passed': 2_500_000}
_small = {'layers': 6, 'weights': 90, 'kept': 25, 'passed': 5}
_held = lambda *given: [round(one) for one in holds(*given)]
check('data: the whole model on each', lambda: _held(_model, 8, 4)[0], 21_600_000_000)
check('tensor: what goes into a layer is whole on each', lambda: _held(_model, 8, 4)[1], 8_640_000_000)
check('pipeline: a quarter of it all', lambda: _held(_model, 8, 4)[2], 7_200_000_000)
check('a small model on two workers', lambda: _held(_small, 6, 2), [10_440, 6_480, 6_120])
check('one worker holds the same in any way', lambda: _held(_small, 6, 1), [12_240] * 3)
```
```done
Only the pipeline, at 7.2 GB. Tensor parallelism needs 8.64: what goes into each layer is on all four cards. Data parallelism needs 21.6, and more workers would hardly help it.
```
```python answer
GB = 10 ** 9
BYTES = 4

MODEL = {
    'layers': 24,
    'weights': 50_000_000,
    'kept': 12_500_000,
    'passed': 2_500_000,
}


def ring_link(n, size):
    return 2 * (n - 1) * size / n


def sends(model, batch, workers):
    gradient = BYTES * model['layers'] * model['weights']
    passed = BYTES * model['passed'] * batch
    return [ring_link(workers, gradient),
            2 * model['layers'] * ring_link(workers, passed),
            2 * passed]


def memory(model, batch):
    weights = BYTES * model['layers'] * model['weights']
    kept = BYTES * model['layers'] * model['kept'] * batch
    return [weights, weights, 2 * weights, kept]


def holds(model, batch, workers):
    three = sum(memory(model, 0))
    kept = memory(model, batch)[3]
    whole = BYTES * model['layers'] * model['passed'] * batch
    return [three + kept / workers,
            three / workers + whole + (kept - whole) / workers,
            (three + kept) / workers]
```
```python answer number-by-number
def holds(model, batch, workers):
    passed, middle = model['passed'], model['kept'] - model['passed']
    data = 4 * model['weights'] + (passed + middle) * batch / workers
    tensor = 4 * model['weights'] / workers + (passed + middle / workers) * batch
    one_layer = 4 * model['weights'] + (passed + middle) * batch
    layers = model['layers']
    return [4 * layers * data, 4 * layers * tensor, 4 * layers / workers * one_layer]
```
```python fails a-quarter-for-tensor-too
def holds(model, batch, workers):
    three = 16 * model['layers'] * model['weights']
    kept = 4 * model['layers'] * model['kept'] * batch
    return [three + kept / workers, (three + kept) / workers, (three + kept) / workers]
```
```python fails all-kept-on-each
def holds(model, batch, workers):
    three = 16 * model['layers'] * model['weights']
    kept = 4 * model['layers'] * model['kept'] * batch
    return [three + kept / workers, three / workers + kept, (three + kept) / workers]
```

## A slow link and a fast one
A step is computing and sending. Say one card alone would compute for `work` seconds.

- With **data** or **tensor**, each worker computes for `work / workers`.
- In a **pipeline** a share of the turns is lost, so it takes longer: `work / workers`, multiplied by all the turns and divided by the turns at work.

<!-- cell -->
## A pipeline sends over every cut
Then add the sending. For data and tensor it is one link's bytes over its speed. In a pipeline of two workers or more, the first small batch crosses `workers - 1` cuts, one after another. Each of the `small - 1` behind it arrives one sending later. That makes `small + workers - 2` sendings each way, each of one small batch.

This leaves out the small wait each message begins with, and computing while something is sent.

Which way is fastest over a link of 1 GB a second, and which over one of 100? Decide, then run.

> **Further.** Write `seconds(model, batch, workers, small, link)` for the three, with `small` small batches, and `choose(model, batch, workers, small, link, room)`: the name of the fastest of those that fit in `room` bytes, or `None`.

```python start choose.py on
NAMES = ['data', 'tensor', 'pipeline']
WORK = 1.0                     # seconds one card computes for one example, there and back


def seconds(model, batch, workers, small, link):
    """Seconds for one step: a list for data, tensor and pipeline. link is bytes a second.
    A pipeline has workers + small - 1 turns in all, and small of them at work,
    as in Idle at both ends."""
    work = WORK * batch
    return [work / workers, work / workers, work / workers]


def choose(model, batch, workers, small, link, room):
    """The name of the fastest way whose share fits in room bytes, or None."""
    return 'data'


for link in (1, 100):
    times = seconds(MODEL, 8, 4, 4, link * GB)
    print(f'{link:3} GB a second:', ', '.join(f'{a} {b:.2f} s' for a, b in zip(NAMES, times)))
    for room in (8, 16):
        print(f'    on cards of {room:2} GB: {choose(MODEL, 8, 4, 4, link * GB, room * GB)}')
```
```python tests
_model = {'layers': 24, 'weights': 50_000_000, 'kept': 12_500_000, 'passed': 2_500_000}
_gb = 10 ** 9
_times = lambda *given: [round(one, 4) for one in seconds(*given)]
check('a slow link', lambda: _times(_model, 8, 4, 4, _gb), [9.2, 7.76, 3.74])
check('a fast link', lambda: _times(_model, 8, 4, 4, 100 * _gb), [2.072, 2.0576, 3.5024])
check('more small batches, less idle', lambda: _times(_model, 8, 4, 8, 100 * _gb), [2.072, 2.0576, 2.752])
check('16 GB and a slow link', lambda: choose(_model, 8, 4, 4, _gb, 16 * _gb), 'pipeline')
check('16 GB and a fast link', lambda: choose(_model, 8, 4, 4, 100 * _gb, 16 * _gb), 'tensor')
check('8 GB and a fast link: only one fits', lambda: choose(_model, 8, 4, 4, 100 * _gb, 8 * _gb), 'pipeline')
check('a batch of 32, a fast link and 32 GB', lambda: choose(_model, 32, 4, 4, 100 * _gb, 32 * _gb), 'data')
check('nothing fits in 7 GB', lambda: choose(_model, 8, 4, 4, _gb, 7 * _gb), None)
check('a pipeline holds 7.2 GB on each, and just fits in 7.2', lambda: choose(_model, 8, 4, 4, _gb, 7_200_000_000), 'pipeline')
```
```done
Over the slow link the pipeline, though each worker is idle for three turns of seven. Over the fast one tensor parallelism, whose 5.76 GB then take 0.06 seconds. With a batch of 32 on cards where a copy fits, part 1's way is the fastest over that link. Over the fast link tensor and data parallelism come within 2 parts in 100 of each other here, which is less than the sum leaves out: tensor parallelism sends 48 times a step, and data parallelism once. So where a copy fits, part 1's way is the usual choice.
```
```python answer
GB = 10 ** 9
BYTES = 4

MODEL = {
    'layers': 24,
    'weights': 50_000_000,
    'kept': 12_500_000,
    'passed': 2_500_000,
}


def ring_link(n, size):
    return 2 * (n - 1) * size / n


def sends(model, batch, workers):
    gradient = BYTES * model['layers'] * model['weights']
    passed = BYTES * model['passed'] * batch
    return [ring_link(workers, gradient),
            2 * model['layers'] * ring_link(workers, passed),
            2 * passed]


def memory(model, batch):
    weights = BYTES * model['layers'] * model['weights']
    kept = BYTES * model['layers'] * model['kept'] * batch
    return [weights, weights, 2 * weights, kept]


def holds(model, batch, workers):
    three = sum(memory(model, 0))
    kept = memory(model, batch)[3]
    whole = BYTES * model['layers'] * model['passed'] * batch
    return [three + kept / workers,
            three / workers + whole + (kept - whole) / workers,
            (three + kept) / workers]


NAMES = ['data', 'tensor', 'pipeline']
WORK = 1.0


def seconds(model, batch, workers, small, link):
    each = WORK * batch / workers
    computing = [each, each, each * (small + workers - 1) / small]
    data, tensor, pipeline = sends(model, batch, workers)
    sending = [data, tensor, pipeline * (small + workers - 2) / small]
    return [one + sent / link for one, sent in zip(computing, sending)]


def choose(model, batch, workers, small, link, room):
    times = seconds(model, batch, workers, small, link)
    held = holds(model, batch, workers)
    fit = [(time, name) for time, name, one in zip(times, NAMES, held) if one <= room]
    return min(fit)[1] if fit else None
```
```python answer turn-by-turn
def seconds(model, batch, workers, small, link):
    ring = 2 * (workers - 1) / workers
    passed = 4 * model['passed'] * batch
    turn = batch / workers / small
    data = batch / workers + ring * 4 * model['layers'] * model['weights'] / link
    tensor = batch / workers + 2 * model['layers'] * ring * passed / link
    one_sending = passed / small / link
    pipeline = turn * (small + workers - 1) + 2 * (workers - 1 + small - 1) * one_sending
    return [data, tensor, pipeline]


def choose(model, batch, workers, small, link, room):
    three = 4 * model['weights']
    held = [three + model['kept'] * batch / workers,
            three / workers + (model['passed'] + (model['kept'] - model['passed']) / workers) * batch,
            (three + model['kept'] * batch) / workers]
    best, least = None, float('inf')
    times = seconds(model, batch, workers, small, link)
    for name, numbers, time in zip(('data', 'tensor', 'pipeline'), held, times):
        if 4 * model['layers'] * numbers <= room and time < least:
            best, least = name, time
    return best
```
```python fails no-look-at-the-room
def seconds(model, batch, workers, small, link):
    ring = 2 * (workers - 1) / workers
    passed = 4 * model['passed'] * batch
    each = batch / workers
    return [each + ring * 4 * model['layers'] * model['weights'] / link,
            each + 2 * model['layers'] * ring * passed / link,
            each * (small + workers - 1) / small
            + 2 * passed * (small + workers - 2) / small / link]


def choose(model, batch, workers, small, link, room):
    times = seconds(model, batch, workers, small, link)
    return ['data', 'tensor', 'pipeline'][times.index(min(times))]
```
```python fails one-cut-alone
def seconds(model, batch, workers, small, link):
    ring = 2 * (workers - 1) / workers
    passed = 4 * model['passed'] * batch
    each = batch / workers
    return [each + ring * 4 * model['layers'] * model['weights'] / link,
            each + 2 * model['layers'] * ring * passed / link,
            each * (small + workers - 1) / small + 2 * passed / link]


def choose(model, batch, workers, small, link, room):
    three = 4 * model['weights']
    held = [three + model['kept'] * batch / workers,
            three / workers + (model['passed'] + (model['kept'] - model['passed']) / workers) * batch,
            (three + model['kept'] * batch) / workers]
    times = seconds(model, batch, workers, small, link)
    fit = [(time, name) for time, name, numbers in zip(times, ('data', 'tensor', 'pipeline'), held)
           if 4 * model['layers'] * numbers <= room]
    return min(fit)[1] if fit else None
```
```python fails the-idle-turns-forgotten
def seconds(model, batch, workers, small, link):
    ring = 2 * (workers - 1) / workers
    passed = 4 * model['passed'] * batch
    each = batch / workers
    return [each + ring * 4 * model['layers'] * model['weights'] / link,
            each + 2 * model['layers'] * ring * passed / link,
            each + 2 * passed * (small + workers - 2) / small / link]


def choose(model, batch, workers, small, link, room):
    times = seconds(model, batch, workers, small, link)
    return ['data', 'tensor', 'pipeline'][times.index(min(times))]
```

# On your own: fit this model on these cards
## Only the cards given
A model, some cards, and no program.

Write `plan(model, batch, small, cards, room, link)`. Of the ways that fit in `room` bytes, take the one with the shortest step. Give four things with commas between them, or `None` if none fits:

- its name: `'data'`, `'tensor'` or `'pipeline'`,
- the bytes each card holds,
- the bytes one link carries in a step,
- the turns each card stands idle on the way down a line, or 0 without one.

Count as the lessons did: 4 bytes a number, Adam, rings, and for a pipeline's seconds the sending over every cut. `small` is the number of small batches, and `link` is bytes a second.

**In practice.** A sum like this one says what to try first. Then run a few steps, and read how much memory they took and how long they lasted: what the sum left out shows there.

> **Try it.** Write it, and print `plan(MODEL, 8, 4, 4, room * GB, link * GB)` for cards of 16 and 10, and links of 1 and 100.

```python start plan.py
GB = 10 ** 9

# Made up for this lab, as the cards are.
MODEL = {
    'layers': 32,
    'weights': 50_000_000,     # in each layer, a pair of matrices as before
    'kept': 12_500_000,        # numbers a layer keeps for one example, `passed` among them
    'passed': 2_500_000,       # numbers a layer takes in for one example, and gives
    'work': 1.0,               # seconds one card computes for one example, there and back
}

# Write plan here, and try it out.
```
```python tests
_model = {'layers': 32, 'weights': 50_000_000, 'kept': 12_500_000, 'passed': 2_500_000, 'work': 1.0}
_gb = 10 ** 9


def _planned(batch, small, cards, room, link):
    said = plan(_model, batch, small, cards, room * _gb, link * _gb)
    if said is None:
        return None
    name, held, sent, idle = said
    return name, round(held), round(sent), idle


check('16 GB and a fast link', lambda: _planned(8, 4, 4, 16, 100), ('tensor', 11_520_000_000, 7_680_000_000, 0))
check('16 GB and a slow link', lambda: _planned(8, 4, 4, 16, 1), ('pipeline', 9_600_000_000, 160_000_000, 3))
check('10 GB and a fast link', lambda: _planned(8, 4, 4, 10, 100), ('pipeline', 9_600_000_000, 160_000_000, 3))
check('9 GB is too little for all three', lambda: _planned(8, 4, 4, 9, 100), None)
check('a batch of 16 on 40 GB, a fast link', lambda: _planned(16, 4, 4, 40, 100), ('data', 32_000_000_000, 9_600_000_000, 0))
check('two cards of 24 GB', lambda: _planned(8, 8, 2, 24, 100), ('tensor', 20_480_000_000, 5_120_000_000, 0))
check('3 GB a second, four small batches', lambda: _planned(8, 4, 4, 16, 3)[0], 'pipeline')
check('3 GB a second, the batch not cut', lambda: _planned(8, 1, 4, 16, 3)[0], 'tensor')
check('5 GB a second, with the sending over every cut', lambda: _planned(8, 4, 4, 16, 5)[0], 'tensor')
check('a little under 5, where one cut left out would turn it round', lambda: _planned(8, 4, 4, 16, 4.97)[0], 'tensor')
check('9.6 GB on each card just fit in 9.6', lambda: plan(_model, 8, 4, 4, 9_600_000_000, 100 * _gb) is not None)
```
```done
A step that needs 38.4 GB, on four cards of 16: over the fast link by tensor parallelism, over the slow one by a pipeline. On cards of 10 GB only the pipeline is left, whatever the link. The same model has another best plan on other cards, and yours finds it.
```
```python answer
GB = 10 ** 9

MODEL = {
    'layers': 32,
    'weights': 50_000_000,
    'kept': 12_500_000,
    'passed': 2_500_000,
    'work': 1.0,
}


def plan(model, batch, small, cards, room, link):
    layers = 4 * model['layers']                      # bytes for a number in every layer
    three = layers * 4 * model['weights']             # weights, gradient, and two for Adam
    kept = layers * model['kept'] * batch
    whole = layers * model['passed'] * batch          # goes into the layers
    handed = 4 * model['passed'] * batch              # goes over one cut, one way
    ring = 2 * (cards - 1) / cards
    each = model['work'] * batch / cards
    ways = [
        ('data', three + kept / cards, ring * layers * model['weights'], 0),
        ('tensor', three / cards + whole + (kept - whole) / cards, 2 * ring * whole, 0),
        ('pipeline', (three + kept) / cards, 2 * handed, cards - 1),
    ]

    def seconds(way):
        name, _, sent, idle = way
        if name == 'pipeline':
            sent = sent * (small + cards - 2) / small         # over every cut
        return each * (small + idle) / small + sent / link

    fit = [way for way in ways if way[1] <= room]
    return min(fit, key=seconds) if fit else None
```
```python answer one-way-at-a-time
def held(way, model, batch, cards):
    share = {'data': (1, cards, cards), 'tensor': (cards, 1, cards), 'pipeline': (cards,) * 3}[way]
    numbers = (4 * model['weights'] / share[0] + model['passed'] * batch / share[1]
               + (model['kept'] - model['passed']) * batch / share[2])
    return 4 * model['layers'] * numbers


def sent(way, model, batch, cards):
    if way == 'pipeline':
        return 8 * model['passed'] * batch
    numbers = model['weights'] if way == 'data' else 2 * model['passed'] * batch
    return 2 * (cards - 1) * 4 * model['layers'] * numbers / cards


def plan(model, batch, small, cards, room, link):
    best, least = None, None
    for way in ('data', 'tensor', 'pipeline'):
        if held(way, model, batch, cards) > room:
            continue
        idle = cards - 1 if way == 'pipeline' else 0
        sending = sent(way, model, batch, cards) / link
        if way == 'pipeline':
            sending += sending / small * (cards - 2)
        time = model['work'] * batch / cards * (1 + idle / small) + sending
        if least is None or time < least:
            best, least = (way, held(way, model, batch, cards), sent(way, model, batch, cards), idle), time
    return best
```
```python fails the-first-that-fits
def plan(model, batch, small, cards, room, link):
    layers = 4 * model['layers']
    three, kept = layers * 4 * model['weights'], layers * model['kept'] * batch
    whole = layers * model['passed'] * batch
    ring = 2 * (cards - 1) / cards
    ways = [
        ('data', three + kept / cards, ring * layers * model['weights'], 0),
        ('tensor', three / cards + whole + (kept - whole) / cards, 2 * ring * whole, 0),
        ('pipeline', (three + kept) / cards, 8 * model['passed'] * batch, cards - 1),
    ]
    for way in ways:
        if way[1] <= room:
            return way
    return None
```
```python fails the-least-sent
def plan(model, batch, small, cards, room, link):
    layers = 4 * model['layers']
    three, kept = layers * 4 * model['weights'], layers * model['kept'] * batch
    whole = layers * model['passed'] * batch
    ring = 2 * (cards - 1) / cards
    ways = [
        ('data', three + kept / cards, ring * layers * model['weights'], 0),
        ('tensor', three / cards + whole + (kept - whole) / cards, 2 * ring * whole, 0),
        ('pipeline', (three + kept) / cards, 8 * model['passed'] * batch, cards - 1),
    ]
    fit = [way for way in ways if way[1] <= room]
    return min(fit, key=lambda way: way[2]) if fit else None
```
```python fails a-quarter-of-everything
def plan(model, batch, small, cards, room, link):
    layers = 4 * model['layers']
    three, kept = layers * 4 * model['weights'], layers * model['kept'] * batch
    whole = layers * model['passed'] * batch
    ring = 2 * (cards - 1) / cards
    each = model['work'] * batch / cards
    ways = [
        ('data', three + kept / cards, ring * layers * model['weights'], 0, each, 1),
        ('tensor', (three + kept) / cards, 2 * ring * whole, 0, each, 1),
        ('pipeline', (three + kept) / cards, 8 * model['passed'] * batch, cards - 1,
         each * (small + cards - 1) / small, (small + cards - 2) / small),
    ]
    fit = [way for way in ways if way[1] <= room]
    return min(fit, key=lambda way: way[4] + way[2] * way[5] / link)[:4] if fit else None
```
```python fails one-cut-alone
def plan(model, batch, small, cards, room, link):
    layers = 4 * model['layers']
    three, kept = layers * 4 * model['weights'], layers * model['kept'] * batch
    whole = layers * model['passed'] * batch
    ring = 2 * (cards - 1) / cards
    each = model['work'] * batch / cards
    ways = [
        ('data', three + kept / cards, ring * layers * model['weights'], 0, each),
        ('tensor', three / cards + whole + (kept - whole) / cards, 2 * ring * whole, 0, each),
        ('pipeline', (three + kept) / cards, 8 * model['passed'] * batch, cards - 1,
         each * (small + cards - 1) / small),
    ]
    fit = [way for way in ways if way[1] <= room]
    return min(fit, key=lambda way: way[4] + way[2] / link)[:4] if fit else None
```

## Where the choice turns
Over a slow link the pipeline was faster, and over a fast one tensor parallelism. Somewhere between lies a speed at which their steps take equally long.

At that speed, the seconds one loses standing idle are the seconds the other loses sending more.

Cut the batch into eight small batches in place of four. Does that border move to a faster link, or to a slower one? Decide, then run.

> **Then.** Write `border(model, batch, small, cards)`: the bytes a second at which a step of tensor and one of pipeline parallelism take equally long. Leave aside whether they fit.

```python start border.py on
def border(model, batch, small, cards):
    """The speed of a link, in bytes a second, at which tensor and pipeline are equally fast."""
    return 1 * GB


for small in (1, 2, 4, 8):
    print(f'small batches: {small}, the border: {border(MODEL, 8, small, 4) / GB:5.2f} GB a second')
```
```python tests
_model = {'layers': 32, 'weights': 50_000_000, 'kept': 12_500_000, 'passed': 2_500_000, 'work': 1.0}
_quick = {**_model, 'work': 0.5}
_mb = lambda *given: round(border(*given) / 10 ** 6)
check('four small batches, in MB a second', lambda: _mb(_model, 8, 4, 4), 4960)
check('eight small batches', lambda: _mb(_model, 8, 8, 4), 9973)
check('two cards', lambda: _mb(_model, 8, 4, 2), 4960)
check('cards that compute twice as fast', lambda: _mb(_quick, 8, 4, 4), 9920)
```
```done
To a faster one: with a smaller share of the turns lost, the pipeline stays ahead for longer. Cards that compute twice as fast move the border the same way, since a lost turn then costs less. The next parts of this course are not written yet.
```
```python answer
GB = 10 ** 9

MODEL = {
    'layers': 32,
    'weights': 50_000_000,
    'kept': 12_500_000,
    'passed': 2_500_000,
    'work': 1.0,
}


def border(model, batch, small, cards):
    handed = 4 * model['passed'] * batch
    tensor = 2 * model['layers'] * 2 * (cards - 1) / cards * handed
    pipeline = 2 * handed * (small + cards - 2) / small
    idle = model['work'] * batch / cards * (cards - 1) / small
    return (tensor - pipeline) / idle
```
```python answer halving
def border(model, batch, small, cards):
    each = model['work'] * batch / cards
    handed = 4 * model['passed'] * batch

    def tensor_is_faster(link):
        tensor = each + 4 * model['layers'] * (cards - 1) / cards * handed / link
        sendings = 2 * (small + cards - 2)
        return tensor < each * (small + cards - 1) / small + sendings * handed / small / link

    slow, fast = 1.0, 1e15
    for _ in range(200):
        middle = (slow + fast) / 2
        if tensor_is_faster(middle):
            fast = middle
        else:
            slow = middle
    return fast
```
```python fails all-the-turns-are-lost
def border(model, batch, small, cards):
    handed = 4 * model['passed'] * batch
    tensor = 4 * model['layers'] * (cards - 1) / cards * handed
    turns = model['work'] * batch / cards * (small + cards - 1) / small
    return (tensor - 2 * handed * (small + cards - 2) / small) / turns
```
```python fails one-cut-alone
def border(model, batch, small, cards):
    handed = 4 * model['passed'] * batch
    tensor = 4 * model['layers'] * (cards - 1) / cards * handed
    return (tensor - 2 * handed) / (model['work'] * batch / cards * (cards - 1) / small)
```
```python fails the-pipeline-sends-nothing
def border(model, batch, small, cards):
    handed = 4 * model['passed'] * batch
    tensor = 4 * model['layers'] * (cards - 1) / cards * handed
    return tensor / (model['work'] * batch / cards * (cards - 1) / small)
```
