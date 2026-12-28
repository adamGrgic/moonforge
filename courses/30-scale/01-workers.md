workspace: scale | Training at scale
project: scale1 | 1 · Many workers, one model
joins: running | Running models

# Split the batch
## Data parallelism
**Training** moves a model's weights in small steps, to lower its **loss**: how wrong it is on examples. One step takes a **batch** of them and finds the **gradient**: the slope of the loss for each weight, which says which way to move it. Machine learning has it for a line.

A large batch makes that slow, and the examples do not need each other. So give several **workers** each a share of the batch and a copy of the model. Each finds the gradient of its share. Together they must give that of the whole batch. That is **data parallelism**.

```diagram
across
title: One step of data parallelism: each worker sees only its share, and all end with the gradient of the whole batch
batch[The batch]:::0 --> s1[Worker 1: its share]:::1
batch --> s2[Worker 2: its share]:::1
batch --> s3[Worker 3: its share]:::1
s1 --> sum{Put together, counted by examples}:::5
s2 --> sum
s3 --> sum
sum --> step(Every worker takes the same step):::3
```

The loss here is the mean of the errors `w·x - y`, each squared. So the whole gradient is the mean of the workers' gradients, **each counted as often as it had examples**.

**In practice.** In data-parallel training, each graphics card holds a copy of the model and works on its share of the batch. The workers combine their gradients before they change the weights.

> **Try it.** Finish `combined(w, shares)`: the whole gradient.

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

## A worker with nothing
Eight examples over ten workers leave two with none. A worker with an empty share has no gradient at all: the mean of no examples divides by zero.

It still takes part. It must count as no examples. Counted as a worker with a gradient of 0, it would pull the mean toward 0.

> **Then.** Write `combined_safe(w, shares)`: as `combined`, but a worker whose share is empty adds nothing and counts no examples.

```python start empty.py on
def combined_safe(w, shares):
    """As combined, where a share may be empty."""
    return combined(w, shares)


ten = [batch[i:i + 1] for i in range(8)] + [[], []]
print('ten workers, two with nothing:', combined_safe(1.0, ten))
```
```python tests
_batch = [(1, 2.1), (2, 3.9), (3, 6.2), (4, 7.8), (5, 10.1), (6, 12.0), (7, 13.8), (8, 16.1)]
_even = [_batch[0:2], _batch[2:4], _batch[4:6], _batch[6:8]]
_ten = [_batch[i:i + 1] for i in range(8)] + [[], []]
_seen = []
_found = gradient


def _whole(w):
    return sum(2 * (w * x - y) * x for x, y in _batch) / len(_batch)


def gradient(w, examples):
    _seen.append(len(examples))
    return _found(w, examples)


def _shares_seen_safe(shares):
    _seen.clear()
    combined_safe(1.0, shares)
    return sorted(_seen)


check('two empty shares', lambda: combined_safe(1.0, _ten), _whole(1.0))
check('as before with none empty', lambda: combined_safe(1.0, _even), _whole(1.0))
check('the empty ones ask for no gradient', lambda: _shares_seen_safe(_ten), [1] * 8)
```
```done
The same gradient as one machine, from ten workers of which two had nothing to do. Real runs meet this at the end of every pass through the data, where the last batch is short.
```
```python answer
def gradient(w, examples):
    return sum(2 * (w * x - y) * x for x, y in examples) / len(examples)


def combined(w, shares):
    found = [gradient(w, share) for share in shares]
    examples = sum(len(share) for share in shares)
    return sum(one * len(share) for one, share in zip(found, shares)) / examples



def combined_safe(w, shares):
    used = [share for share in shares if share]
    found = [gradient(w, share) for share in used]
    return sum(one * len(share) for one, share in zip(found, used)) / sum(len(share) for share in used)
```

# All-reduce: everyone ends with the sum
## Round a ring
Every worker has a gradient. Every worker needs the **sum** of them all, to take the same step. Getting it there is an **all-reduce**, and training at scale spends much of its time in one.

Sending everything to one worker makes that one a bottleneck. A **ring** does better. Each worker has a neighbour on its right:

- in every round, each passes on what it got last, beginning with its own number,
- and adds what arrives to its total.

What is passed on is called a **letter**, and here it is one number.

```sim
// Workers in a ring, each with a number. Each step is one round: every worker hands on the letter it got last, beginning with its
// own number, and adds what arrives to its total. After one round fewer than there are workers, every total is the sum of them all.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'workers', kind: 'number', default: 5, range: [3, 8, 1], says: 'How many workers stand in the ring' }],
        measures: [{ name: 'rounds' }, { name: 'right' }],
      },
      init(params, seed) {
        let random = seed;
        const values = [];
        for (let at = 0; at < params.workers; at += 1) {
          const [pick, next] = drawn(random);
          random = next;
          values.push(1 + Math.floor(pick * 9));
        }
        return { values, totals: [...values], letters: [...values], rounds: 0 };
      },
      step(state) {
        if (state.rounds >= state.values.length - 1) return state;
        const n = state.values.length;
        const letters = state.letters.map((_, at) => state.letters[(at - 1 + n) % n]);
        return { ...state, letters, totals: state.totals.map((one, at) => one + letters[at]), rounds: state.rounds + 1 };
      },
      measures(state) {
        const sum = state.values.reduce((a, b) => a + b, 0);
        return { rounds: state.rounds, right: state.totals.filter((one) => one === sum).length };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const n = state.values.length;
        const middle = { x: view.width / 2, y: (view.height - 30) / 2 + 6 };
        const round = Math.min(view.width, view.height - 40) / 2 - 36;
        const sum = state.values.reduce((a, b) => a + b, 0);
        c.font = '13px sans-serif';
        // The ring first, so that no line of it lies over a number.
        for (let at = 0; at < n; at += 1) {
          const angle = (2 * Math.PI * at) / n - Math.PI / 2;
          const next = (2 * Math.PI * (at + 1)) / n - Math.PI / 2;
          c.strokeStyle = view.look.line;
          c.beginPath();
          c.moveTo(middle.x + round * Math.cos(angle), middle.y + round * Math.sin(angle));
          c.lineTo(middle.x + round * Math.cos(next), middle.y + round * Math.sin(next));
          c.stroke();
        }
        for (let at = 0; at < n; at += 1) {
          const angle = (2 * Math.PI * at) / n - Math.PI / 2;
          const x = middle.x + round * Math.cos(angle), y = middle.y + round * Math.sin(angle);
          c.fillStyle = state.totals[at] === sum ? view.look.accent : view.look.faint;
          c.beginPath();
          c.arc(x, y, 24, 0, 2 * Math.PI);
          c.fill();
          c.fillStyle = view.look.ink;
          c.fillText(String(state.totals[at]), x - 8, y + 5);
          c.fillStyle = view.look.dim;
          // From seven on they stand too close for words under them: those at the sides have theirs on the outside, and the lowest has its own over it.
          const got = `got ${state.letters[at]}`;
          const side = n > 6 && Math.abs(Math.cos(angle)) > 0.1;
          if (side) c.fillText(got, Math.cos(angle) > 0 ? x + 28 : x - 28 - c.measureText(got).width, y + 5);
          else c.fillText(got, x - 18, n > 6 && at > 0 ? y - 30 : y + 40);
        }
        c.fillStyle = view.look.ink;
        c.fillText(`round ${state.rounds} of ${n - 1}; the sum is ${sum}`, 12, view.height - 12);
      },
      says: (state) => `${state.rounds} rounds done.`,
    },
  },
  { title: 'All-reduce round a ring', steps: 8, rate: 1, charts: ['right'] },
);
```

After `n - 1` rounds every number has passed every worker once. Every link carries a value in every simulated round.

The reduce of Parallel patterns ends with one total. This ends with one for each.

**In practice.** Training libraries offer all-reduce as one call. A ring is one way to carry it out. When workers exchange gradients at every step, slow links between cards can keep them waiting.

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

## What each link carries
Count the bytes. A gradient is `size` bytes. If every worker sends its gradient to one, that one takes in `(n - 1) · size` and sends as much back out: its link carries everything.

In a ring, a gradient is cut into `n` pieces, which go round twice, as the next lesson shows: a **reduce-scatter** adds them up, and an **all-gather** brings every sum to all. Each trip sends `n - 1` pieces from every worker, so each link carries `2 · (n - 1) / n · size`, never as much as twice the gradient, however many workers there are.

> **Then.** Write `through_one(n, size)`, the bytes the one worker's link carries in and out, and `ring_link(n, size)`, the bytes each link of the ring carries. How do they compare for 64 workers and a gradient of 1 GB? Decide, then run.

```python start bytes.py on
def through_one(n, size):
    """Bytes in and out of the one worker that all the others send to."""
    return 0


def ring_link(n, size):
    """Bytes each link of the ring carries, gradients cut in n pieces."""
    return 0


GB = 10 ** 9
for n in (2, 8, 64):
    print(f'{n:2} workers: through one {through_one(n, GB) / GB:6.1f} GB,'
          f' each ring link {ring_link(n, GB) / GB:4.2f} GB')
```
```python tests
check('through one, 8 workers', lambda: through_one(8, 100), 1400)
check('the ring, 8 workers', lambda: ring_link(8, 100), 175)
check('two workers', lambda: (through_one(2, 100), ring_link(2, 100)), (200, 100))
check('64 workers', lambda: ring_link(64, 64), 126)
```
```done
126 GB in and out of the one worker. On the ring each link carries under 2 GB, so a worker takes in under 2 and sends on under 2. That is why a ring scales: adding workers hardly adds to what each link carries.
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



def through_one(n, size):
    return 2 * (n - 1) * size


def ring_link(n, size):
    return 2 * (n - 1) * size / n
```

# The other collectives
## A family of patterns
All-reduce is one of a family, the **collectives**. Each is a pattern of messages that every worker takes part in, and programs that train at scale are written in them.

- **Broadcast**: one worker's data goes to all.
- **Scatter**: one worker's data is cut, a piece to each. **Gather** is the way back.
- **All-gather**: every worker has a piece, and all end with the whole.
- **Reduce-scatter**: every worker has a whole list. The lists are added, and worker `i` ends with piece `i` of the sum.

```diagram
down
title: An all-reduce as its two halves, for two workers with lists of four
start[Each has a whole list]:::0 --> rs[Reduce-scatter: worker i holds piece i of the sum]:::1
rs --> ag[All-gather: every worker joins the pieces]:::2
ag --> done(Each holds the whole sum):::3
```

A reduce-scatter and then an all-gather is an all-reduce. Each half is also used alone, where a model's weights are spread over the workers.

**In practice.** Some training spreads a model’s weights over many cards to save memory. Each card uses all-gather to bring together the weights it needs for a layer, and reduce-scatter to share out the gradients afterwards.

> **Try it.** Write `all_gather(pieces)` and `reduce_scatter(lists)`. Each, like `all_reduce`, gives a list for every worker: what it ends with. The lists divide evenly over the workers.

```python start collectives.py
def all_gather(pieces):
    """Worker i has pieces[i]. Each ends with all of them, joined in order."""
    return [[0, 0, 0, 0], [0, 0, 0, 0]]  # placeholder: replace this line


def reduce_scatter(lists):
    """Worker i has lists[i], all as long. Each ends with its piece of their sum, place by place."""
    return [[0, 0], [0, 0]]  # placeholder: replace this line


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
Two halves, and each is of use alone. Tensor parallelism, later in this course, is written in all-gather and all-reduce.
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

## One to all
The two plainest collectives start from one worker, the **root**. A broadcast sends the root's data to every worker whole. A scatter cuts it in as many pieces as there are workers, and each gets one.

> **Then.** Write `broadcast(data, n)` and `scatter(data, n)`: what each of `n` workers holds afterwards. `data` divides evenly.

```python start root.py on
def broadcast(data, n):
    """Every one of n workers ends with the root's data, whole."""
    return [data]


def scatter(data, n):
    """Worker i ends with piece i of the root's data, cut into n even pieces."""
    return [data]


print(broadcast([1, 2, 3], 3))
print(scatter([1, 2, 3, 4, 5, 6], 3))
```
```python tests
check('broadcast', lambda: broadcast([1, 2, 3], 3), [[1, 2, 3]] * 3)
check('scatter', lambda: scatter([1, 2, 3, 4, 5, 6], 3), [[1, 2], [3, 4], [5, 6]])
check('scatter, then all-gather, is a broadcast', lambda: all_gather(scatter([1, 2, 3, 4], 2)), broadcast([1, 2, 3, 4], 2))
```
```done
A scatter and an all-gather come to a broadcast, and cost each link less than sending the whole to every worker: the same trick as the ring's.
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



def broadcast(data, n):
    return [list(data) for _ in range(n)]


def scatter(data, n):
    size = len(data) // n
    return [data[i * size:(i + 1) * size] for i in range(n)]
```
```python answer the-same-list-for-all
def all_gather(pieces):
    whole = [one for piece in pieces for one in piece]
    return [list(whole) for _ in pieces]


def broadcast(data, n):
    return [data] * n


def scatter(data, n):
    size = len(data) // n
    return [data[at:at + size] for at in range(0, len(data), size)]
```

# On your own: one step on four workers
## Only the machine given
This part ends with only the machine given: the model's `gradient`, and `pass_right` with its count of rounds. The rest is yours.

Write `step(w, shares, rate)`: one step of training on several workers, as this part built it.

- Each worker finds the gradient of its own share.
- The workers all-reduce round the ring, until each holds the gradient of the whole batch. Mind shares that are not all as long.
- Each takes the step by itself: `w - rate · gradient`. The small number `rate`, the **learning rate**, says how long the steps are.

It gives the list of what every worker holds as `w` afterwards. A worker sees only its own share, and what its neighbour passes it.

**In practice.** With a copy of the model on each worker, the workers should still agree after a step like this one. Try the same batch on one machine and compare the weights. A large difference points to a mistake.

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
_sent = []
_passed = pass_right


def pass_right(letters):
    _sent.extend(letters)
    return _passed(letters)


def _numbers(one):
    """Every number in a letter, however it is packed."""
    if isinstance(one, dict):
        one = list(one.values())
    if isinstance(one, (list, tuple)):
        return [number for each in one for number in _numbers(each)]
    return [one] if isinstance(one, (int, float)) else []


def _counts_sent(shares):
    """Whether a count of examples, of one share or of several, went round the ring."""
    _sent.clear()
    step(1.0, shares, 0.01)
    return any(number in range(1, 9) for number in _numbers(_sent))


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
check('how many examples the others had, a worker learns from the ring and not from their shares', lambda: _counts_sent(_uneven))
```
```done
The same w on every worker, and the same as on one machine: that is the whole of data parallelism. The rest of this course is doing it when the model does not fit on one card, which is the next part, and when the run takes weeks, which is not written yet.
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
```python answer two-trips-round
ROUNDS = 0


def gradient(w, examples):
    return sum(2 * (w * x - y) * x for x, y in examples) / len(examples)


def pass_right(letters):
    global ROUNDS
    ROUNDS += 1
    return [letters[i - 1] for i in range(len(letters))]


def all_reduce(values):
    total, letters = list(values), list(values)
    for _ in range(len(values) - 1):
        letters = pass_right(letters)
        total = [mine + got for mine, got in zip(total, letters)]
    return total


def step(w, shares, rate):
    summed = all_reduce([gradient(w, share) * len(share) for share in shares])
    examples = all_reduce([len(share) for share in shares])
    return [w - rate * one / count for one, count in zip(summed, examples)]
```
```python fails the-count-looked-up
ROUNDS = 0


def gradient(w, examples):
    return sum(2 * (w * x - y) * x for x, y in examples) / len(examples)


def pass_right(letters):
    global ROUNDS
    ROUNDS += 1
    return [letters[i - 1] for i in range(len(letters))]


def step(w, shares, rate):
    examples = sum(len(share) for share in shares)
    total = letters = [gradient(w, share) * len(share) for share in shares]
    for _ in range(len(shares) - 1):
        letters = pass_right(letters)
        total = [mine + got for mine, got in zip(total, letters)]
    return [w - rate * one / examples for one in total]
```

## Many steps
One step is not training. Run step after step, each beginning from what the workers hold, and `w` should come to about 2: in the examples, `y` is about `2 · x`.

`step` is given one `w` for all the workers. After a step they all hold the same, so give it what any one of them holds.

> **Then.** Write `train(w, shares, rate, steps)`: so many steps of `step`, each going on from what the workers held after the last. Give the list of what they hold at the end.

```python start train.py on
def train(w, shares, rate, steps):
    """So many steps on the workers; what each holds as w at the end."""
    return [w] * len(shares)


batch = [(1, 2.1), (2, 3.9), (3, 6.2), (4, 7.8), (5, 10.1), (6, 12.0), (7, 13.8), (8, 16.1)]
uneven = [batch[0:5], batch[5:6], batch[6:8]]
print(train(0.0, uneven, 0.01, 50))
```
```python tests
_batch = [(1, 2.1), (2, 3.9), (3, 6.2), (4, 7.8), (5, 10.1), (6, 12.0), (7, 13.8), (8, 16.1)]
_even = [_batch[0:2], _batch[2:4], _batch[4:6], _batch[6:8]]
_uneven = [_batch[0:5], _batch[5:6], _batch[6:8]]


def _one_machine(w, rate, steps):
    for _ in range(steps):
        w -= rate * sum(2 * (w * x - y) * x for x, y in _batch) / len(_batch)
    return round(w, 9)


check('two steps, as one machine takes them', lambda: [round(one, 9) for one in train(0.0, _uneven, 0.005, 2)], [_one_machine(0.0, 0.005, 2)] * 3)
check('every worker ends with the same w', lambda: len({round(one, 9) for one in train(0.0, _uneven, 0.01, 50)}), 1)
check('w comes to 2, as the examples were made', lambda: round(train(0.0, _uneven, 0.01, 50)[0], 2), 2.0)
check('no steps change nothing', lambda: train(1.5, _even, 0.01, 0), [1.5] * 4)
```
```done
About 2, the same on every worker, after fifty steps on three workers of which one had five examples and one had one.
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



def train(w, shares, rate, steps):
    ws = [w] * len(shares)
    for _ in range(steps):
        ws = step(ws[0], shares, rate)
    return ws
```
```python answer each-from-its-own
def step(w, shares, rate):
    batch = [one for share in shares for one in share]
    return [w - rate * sum(2 * (w * x - y) * x for x, y in batch) / len(batch)] * len(shares)


def train(w, shares, rate, steps):
    ws = [w] * len(shares)
    while steps > 0:
        ws = [step(own, shares, rate)[i] for i, own in enumerate(ws)]
        steps -= 1
    return ws
```
```python fails one-step-short
def step(w, shares, rate):
    batch = [one for share in shares for one in share]
    return [w - rate * sum(2 * (w * x - y) * x for x, y in batch) / len(batch)] * len(shares)


def train(w, shares, rate, steps):
    ws = [w] * len(shares)
    for _ in range(1, steps):
        ws = step(ws[0], shares, rate)
    return ws
```
