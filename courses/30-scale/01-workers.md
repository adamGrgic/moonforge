workspace: scale | Training at scale
project: scale1 | 1 · Many workers, one model
joins: running | Running models

# Split the batch
One step of training runs the model on a batch of examples and finds the **gradient**: the slope of the loss for each weight. Machine learning has it for a line, and you need that course first.

With a large batch that is slow, and the examples do not need each other. So give each of several **workers** a share of the batch and a copy of the model. Each finds the gradient of its share. Put together, they must be the gradient of the whole batch, as if one machine had found it. That is **data parallelism**.

The loss is a mean over examples. So the whole gradient is the mean of the workers' gradients, **each counted as often as it had examples**.

**In practice.** Large models are trained this way, on many graphics cards at once. Each card holds a copy of the model and works through its own share of every batch. The step is only right if their gradients are put together as this lesson does: the step one machine would have taken.

> **Try it.** Finish `combined(w, shares)`.

```python start split.py
def gradient(w, examples):
    """The slope of the mean squared error of y = w * x, over these examples of (x, y)."""
    return sum(2 * (w * x - y) * x for x, y in examples) / len(examples)


def combined(w, shares):
    """The gradient of the whole batch, from the gradient each worker finds on its own share."""
    found = [gradient(w, share) for share in shares]
    return found[0]


batch = [(1, 2.1), (2, 3.9), (3, 6.2), (4, 7.8), (5, 10.1), (6, 12.0), (7, 13.8), (8, 16.1)]
even = [batch[0:2], batch[2:4], batch[4:6], batch[6:8]]
uneven = [batch[0:5], batch[5:6], batch[6:8]]
print('one machine:         ', gradient(1.0, batch))
print('four even shares:    ', combined(1.0, even))
print('three uneven shares: ', combined(1.0, uneven))
```
```python tests
_batch = [(1, 2.1), (2, 3.9), (3, 6.2), (4, 7.8), (5, 10.1), (6, 12.0), (7, 13.8), (8, 16.1)]
_even = [_batch[0:2], _batch[2:4], _batch[4:6], _batch[6:8]]
_uneven = [_batch[0:5], _batch[5:6], _batch[6:8]]
_seen = []
_found = gradient


def _whole(w):
    return sum(2 * (w * x - y) * x for x, y in _batch) / len(_batch)


def gradient(w, examples):
    _seen.append(len(examples))
    return _found(w, examples)


def _shares_seen(shares):
    _seen.clear()
    combined(1.0, shares)
    return sorted(_seen)


check('four even shares', lambda: combined(1.0, _even), _whole(1.0))
check('three uneven shares', lambda: combined(1.0, _uneven), _whole(1.0))
check('another weight, and one worker with a single example', lambda: combined(2.5, [_batch[0:1], _batch[1:8]]), _whole(2.5))
check('one worker', lambda: combined(0.0, [_batch]), _whole(0.0))
check('each worker sees its own share, once', lambda: _shares_seen(_uneven), [1, 2, 5])
```
```done
Counted by their examples, the workers give exactly the gradient of one machine. What is left is getting the gradients to each other, and that is the next lesson.
```
```python answer
def gradient(w, examples):
    return sum(2 * (w * x - y) * x for x, y in examples) / len(examples)


def combined(w, shares):
    found = [gradient(w, share) for share in shares]
    examples = sum(len(share) for share in shares)
    return sum(one * len(share) for one, share in zip(found, shares)) / examples
```

# All-reduce: everyone ends with the sum
Every worker has a gradient. Every worker needs the **sum** of them all, to take the same step. Getting it there is an **all-reduce**, and training at scale spends much of its time in one.

Sending everything to one worker makes that one a bottleneck. A **ring** does better. Each worker has a neighbour on its right:

- in every round, each passes on what it got last, beginning with its own number,
- and adds what arrives to its total.

After `n - 1` rounds every number has passed every worker once. Every link carries a value in every simulated round.

The reduce of Parallel patterns ends with one total. This ends with one for each.

**In practice.** Libraries that train on many graphics cards offer all-reduce as a single call, and a ring is one of the ways they carry it out. It runs at every step of training, so its time is paid again and again. That is why the links between the cards matter to a large run, and not only the cards.

> **Try it.** Write `all_reduce(values)`, moving numbers only with `pass_right`.

```python start ring.py
ROUNDS = 0


def pass_right(letters):
    """One round: each worker hands its letter to the one on its right. Gives what each got."""
    global ROUNDS
    ROUNDS += 1
    return [letters[i - 1] for i in range(len(letters))]


def all_reduce(values):
    """What each worker holds in the end: the sum of them all, moved only by pass_right."""
    total = list(values)
    return total


gradients = [0.5, -1.0, 2.0, 0.25]
print('each begins with', gradients)
print('each ends with  ', all_reduce(gradients))
print('rounds:', ROUNDS)
```
```python tests
def _rounds(run):
    global ROUNDS
    ROUNDS = 0
    run()
    return ROUNDS


check('four workers', lambda: all_reduce([1, 2, 3, 4]), [10, 10, 10, 10])
check('4 workers take 3 rounds', lambda: _rounds(lambda: all_reduce([1, 2, 3, 4])), 3)
check('eight workers', lambda: all_reduce([5, 0, 1, 0, 2, 0, 0, 3]), [11] * 8)
check('8 workers take 7 rounds', lambda: _rounds(lambda: all_reduce([5, 0, 1, 0, 2, 0, 0, 3])), 7)
check('two workers', lambda: all_reduce([1.5, -1.5]), [0.0, 0.0])
check('one worker has it already', lambda: (all_reduce([6]), _rounds(lambda: all_reduce([6]))), ([6], 0))
```
```done
Seven rounds for eight workers, and every link carries a value in every one. One number for each worker shows what the collective comes to: all of them hold the sum. A real all-reduce moves whole gradients, and cuts them in pieces first, so that no link ever carries the whole of one.
```
```python answer
ROUNDS = 0


def pass_right(letters):
    global ROUNDS
    ROUNDS += 1
    return [letters[i - 1] for i in range(len(letters))]


def all_reduce(values):
    total = list(values)
    letters = list(values)
    for _ in range(len(values) - 1):
        letters = pass_right(letters)
        total = [mine + got for mine, got in zip(total, letters)]
    return total
```

# The other collectives
All-reduce is one of a family, the **collectives**. Each is a pattern of messages that every worker takes part in, and programs that train at scale are written in them.

- **Broadcast**: one worker's data goes to all.
- **Scatter**: one worker's data is cut, a piece to each. **Gather** is the way back.
- **All-gather**: every worker has a piece, and all end with the whole.
- **Reduce-scatter**: every worker has a whole list. The lists are added, and worker `i` ends with piece `i` of the sum.

A reduce-scatter and then an all-gather is an all-reduce. Each half is used alone as well, where a model's weights are themselves spread over the workers.

**In practice.** Libraries for training on many cards offer these collectives under these same names. Broadcast is how every worker can begin with the same weights. Where a model's weights are spread over the workers, each worker all-gathers a layer's weights just before it uses them, and the gradients are reduce-scattered after.

> **Try it.** Write `all_gather(pieces)` and `reduce_scatter(lists)`. Each gives what every worker ends with.

```python start collectives.py
def all_gather(pieces):
    """Worker i has pieces[i]. Each ends with all of them, joined in order."""
    return pieces


def reduce_scatter(lists):
    """Worker i has lists[i], all as long. Each ends with its piece of their sum, place by place."""
    return lists


def all_reduce(lists):
    return all_gather(reduce_scatter(lists))


gradients = [[1, 2, 3, 4], [10, 20, 30, 40]]
print('each begins with:    ', gradients)
print('after reduce-scatter:', reduce_scatter(gradients))
print('after all-gather:    ', all_reduce(gradients))
```
```python tests
_three = [[1, 1, 1, 1, 1, 1], [0, 1, 2, 3, 4, 5], [5, 0, 5, 0, 5, 0]]
check('all-gather, three workers', lambda: all_gather([[1], [2], [3]]), [[1, 2, 3]] * 3)
check('all-gather, pieces of two', lambda: all_gather([[1, 2], [3, 4]]), [[1, 2, 3, 4], [1, 2, 3, 4]])
check('reduce-scatter, two workers', lambda: reduce_scatter([[1, 2, 3, 4], [10, 20, 30, 40]]), [[11, 22], [33, 44]])
check('reduce-scatter, three workers', lambda: reduce_scatter(_three), [[6, 2], [8, 4], [10, 6]])
check('one after the other is an all-reduce', lambda: all_gather(reduce_scatter(_three)), [[6, 2, 8, 4, 10, 6]] * 3)
```
```done
Two halves, and each is of use alone. Tensor parallelism, later in this course, is written in all-gather and reduce-scatter.
```
```python answer
def all_gather(pieces):
    whole = [one for piece in pieces for one in piece]
    return [list(whole) for _ in pieces]


def reduce_scatter(lists):
    total = [sum(place) for place in zip(*lists)]
    size = len(total) // len(lists)
    return [total[i * size:(i + 1) * size] for i in range(len(lists))]


def all_reduce(lists):
    return all_gather(reduce_scatter(lists))
```

# On your own: one step on four workers
This part ends with only the machine given: the model's `gradient`, and `pass_right` with its count of rounds. The rest is yours.

Write `step(w, shares, rate)`: one step of training on several workers, as this part built it.

- Each worker finds the gradient of its own share.
- The workers all-reduce round the ring, until each holds the gradient of the whole batch. Mind shares that are not all as long.
- Each takes the step by itself: `w - rate · gradient`.

It gives the list of what every worker holds as `w` afterwards. A worker sees only its own share, and what its neighbour passes it.

**In practice.** A real run on many workers is held to the same test: after every step, every worker must hold the same weights. If they drift apart, the workers are no longer training one model. Running a small model both ways, on several workers and on one, is a good way to find such a fault.

> **Try it.** Write it, and hold what the workers end with against one machine that has the whole batch.

```python start step.py
ROUNDS = 0


def gradient(w, examples):
    """The slope of the mean squared error of y = w * x, over these examples of (x, y)."""
    return sum(2 * (w * x - y) * x for x, y in examples) / len(examples)


def pass_right(letters):
    """One round: each worker hands its letter to the one on its right. Gives what each got."""
    global ROUNDS
    ROUNDS += 1
    return [letters[i - 1] for i in range(len(letters))]
```
```python tests
_batch = [(1, 2.1), (2, 3.9), (3, 6.2), (4, 7.8), (5, 10.1), (6, 12.0), (7, 13.8), (8, 16.1)]
_even = [_batch[0:2], _batch[2:4], _batch[4:6], _batch[6:8]]
_uneven = [_batch[0:5], _batch[5:6], _batch[6:8]]
_seen = []
_found = gradient


def _one(w, rate, workers):
    return [round(w - rate * sum(2 * (w * x - y) * x for x, y in _batch) / len(_batch), 9)] * workers


def gradient(w, examples):
    _seen.append(len(examples))
    return _found(w, examples)


def _shares_seen(shares):
    _seen.clear()
    step(1.0, shares, 0.01)
    return sorted(_seen)


def _rounds(run):
    global ROUNDS
    ROUNDS = 0
    run()
    return ROUNDS


check('four even shares', lambda: [round(one, 9) for one in step(1.0, _even, 0.01)], _one(1.0, 0.01, 4))
check('three uneven shares', lambda: [round(one, 9) for one in step(1.0, _uneven, 0.01)], _one(1.0, 0.01, 3))
check('another weight and rate', lambda: [round(one, 9) for one in step(2.5, [_batch[0:1], _batch[1:8]], 0.1)], _one(2.5, 0.1, 2))
check('one worker', lambda: [round(one, 9) for one in step(0.0, [_batch], 0.05)], _one(0.0, 0.05, 1))
check('each worker sees its own share, once', lambda: _shares_seen(_uneven), [1, 2, 5])
check('four workers pass round the ring, in 3 to 6 rounds', lambda: 3 <= _rounds(lambda: step(1.0, _even, 0.01)) <= 6)
check('three workers, in 2 to 4 rounds', lambda: 2 <= _rounds(lambda: step(1.0, _uneven, 0.01)) <= 4)
```
```done
The same w on every worker, and the same as on one machine: that is the whole of data parallelism. The rest of this course is doing it when the model does not fit on one card, and when the run takes weeks. The next parts of this course are not written yet.
```
```python answer
ROUNDS = 0


def gradient(w, examples):
    return sum(2 * (w * x - y) * x for x, y in examples) / len(examples)


def pass_right(letters):
    global ROUNDS
    ROUNDS += 1
    return [letters[i - 1] for i in range(len(letters))]


def step(w, shares, rate):
    # Each worker's letter: its gradient counted as often as it had examples, and how many it had.
    mine = [(gradient(w, share) * len(share), len(share)) for share in shares]
    total, letters = list(mine), list(mine)
    for _ in range(len(shares) - 1):
        letters = pass_right(letters)
        total = [(have[0] + got[0], have[1] + got[1]) for have, got in zip(total, letters)]
    return [w - rate * summed / examples for summed, examples in total]
```
