workspace: papers | The papers that led to language models
project: paper4 | 4 · Scale

# Loss falls as a power law
## Lines
**When and where:** 2020, OpenAI, San Francisco; 2022, DeepMind, London. **Who:** Jared Kaplan, Sam McCandlish and eight more; Jordan Hoffmann, Sebastian Borgeaud and others.

**The problem:** a larger model costs millions. Will it be better, and by how much?

**What changed:** Kaplan's group trained many sizes and drew loss against size, both as logarithms. The points lie on a straight line: a **power law**, `loss = c · size^-alpha`. So small models foretell a large one. Hoffmann's group found that the text must grow with the model. Their Chinchilla, a quarter the size of its forerunner with four times the text, beat it.

| Weights, as a power of 10 | Loss, made up for this lesson |
|---:|---:|
| 3 | 6.87 |
| 4 | 5.64 |
| 5 | 4.83 |
| 6 | 4.01 |
| 7 | 3.41 |
| 8 | 2.81 |
| 9 | 2.39 |

**The papers:** [*Scaling Laws for Neural Language Models*](https://arxiv.org/abs/2001.08361), 2020; [*Training Compute-Optimal Large Language Models*](https://arxiv.org/abs/2203.15556), 2022. **Rests on:** Machine learning, part 1.

**In practice.** For a Transformer that uses all its weights on each token, a rough estimate of training work is six times the number of weights times the number of tokens, in floating-point operations. Long sequences can add appreciably to that work.

> **Try it.** Write `fit(sizes, losses)`, the line through the natural logarithms, `math.log`. The drawing uses `log10`.

```python start law.py
import math

# The losses of models of seven sizes. They are made up here, to follow the law of the first
# paper for the number of weights, each a little off as measurements are.
SIZES = [1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9]
LOSSES = [6.87, 5.64, 4.83, 4.01, 3.41, 2.81, 2.39]


def fit(sizes, losses):
    """With x = log(size) and y = log(loss), the nearest straight line has the slope
    (sum of (x - mean x) * (y - mean y)) / (sum of (x - mean x) ** 2), and passes through
    (mean x, mean y). In loss = c * size ** -alpha, alpha is that slope with its sign turned,
    and c is e to the power of the line's height at x = 0. Gives (alpha, c)."""
    return 0.0, 1.0


alpha, c = fit(SIZES, LOSSES)
for size, loss in zip(SIZES, LOSSES):
    print('@dot loss/measured', math.log10(size), math.log10(loss))
for power in range(3, 13):
    print('@line loss/law', power, math.log10(c * (10 ** power) ** -alpha))
print(f'loss = {c:.2f} * size ** -{alpha:.3f}')
print(f'ten times the size leaves {10 ** -alpha:.2f} of the loss')
print(f'carried on to 1e12 weights, the fitted law says a loss of {c * 1e12 ** -alpha:.2f}')
```
```python tests
check('an exact law', lambda: [round(one, 6) for one in fit([1, 10, 100], [1, 0.1, 0.01])], [1.0, 1.0])
check('from two points', lambda: [round(one, 5) for one in fit([10, 1000], [4, 1])], [0.30103, 8.0])
check('size that does not help', lambda: [round(abs(one), 6) for one in fit([1, 10, 100], [5, 5, 5])], [0.0, 5.0])
check('points that are on no line: the nearest to all four', lambda: [round(one, 5) for one in fit([1, 10, 100, 1000], [8, 2, 2, 1])], [0.27093, 6.06287])
check('the exponent of the seven models', lambda: round(fit(SIZES, LOSSES)[0], 3), 0.076)
check('and the law carried on to 1e12 weights', lambda: round(c * 1e12 ** -alpha, 2), 1.41)
```
```done
Seven invented measurements let us practise extrapolating a fitted law. The paper says the line must flatten before the loss reaches zero, since text has an entropy, as in the first lesson, and no model goes below it. What this shows: how a power law is fitted and carried on. No model was trained here: the seven losses were made up to follow the exponent the paper measured, and the loss at 1e12 weights is the line's, not a measurement.
```
```python answer
import math

SIZES = [1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9]
LOSSES = [6.87, 5.64, 4.83, 4.01, 3.41, 2.81, 2.39]


def fit(sizes, losses):
    xs = [math.log(one) for one in sizes]
    ys = [math.log(one) for one in losses]
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    slope = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs)
    return -slope, math.exp(my - slope * mx)


alpha, c = fit(SIZES, LOSSES)
```

# Examples in the prompt
## Examples
**When and where:** 2020, OpenAI in San Francisco. **Who:** Tom Brown, Benjamin Mann, Nick Ryder, Melanie Subbiah and many more.

**The problem:** GPT and BERT still had to be trained again for each task, with thousands of marked examples.

**What changed:** a far larger model of the same kind, with 175 thousand million weights, trained only to guess the next word. Shown a few examples of a task **in the prompt**, it goes on in the same way, also on tasks it was never trained for: **in-context learning**. No weight changes. Another example can distinguish two possible tasks. Sometimes it changes nothing.

**The paper:** [*Language Models are Few-Shot Learners*](https://arxiv.org/abs/2005.14165), 2020. **Rests on:** Language models, part 3.

**In practice.** A few worked examples in the prompt are still a common way to steer a model without training it: look up **few-shot prompting**. The examples go before the question, written as the answer is wanted.

> **Try it.** Write `answer(prompt)`: keep the skills that explain every example, and put the question to the first one left. Where none is left, give `NOTHING`.

```python start prompt.py
# What this small stand-in can do already: five functions written by hand. Nothing here
# changes while it answers.
SKILLS = {
    'the same': lambda word: word,
    'shout': lambda word: word.upper(),
    'backwards': lambda word: word[::-1],
    'twice': lambda word: word + word,
    'first letter': lambda word: word[0],
}
NOTHING = 'no skill fits'


def read(prompt):
    """The examples of a prompt as pairs (shown, answered), and its last line, the question."""
    *lines, last = prompt.strip().split('\n')
    return [tuple(line.split(' => ')) for line in lines], last.removesuffix('=>').strip()


def answer(prompt):
    """A real model is a transformer, and how it does this is still studied. This stand-in is
    far simpler: it tries its five skills on the examples it was shown. It can show how
    examples settle which task is meant. It shows nothing of how the real one learns from
    them, or of what size does."""
    examples, question = read(prompt)
    return question


SHOWN = ['noon', 'a', 'OK', 'hat', 'tree']
for examples in range(len(SHOWN) + 1):
    right = 0
    for name, skill in SKILLS.items():
        prompt = ''.join(f'{word} => {skill(word)}\n' for word in SHOWN[:examples]) + 'word =>'
        right += answer(prompt) == skill('word')
    print('@line tasks-right', examples, right)
    print('examples in the prompt:', examples, ' tasks right:', right, 'of', len(SKILLS))
```
```python tests
check('no example: it can only guess', lambda: answer('abc =>'), 'abc')
check('one example', lambda: answer('hat => HAT\nabc =>'), 'ABC')
check('an example that two skills explain settles nothing', lambda: answer('level => level\nabc =>'), 'abc')
check('a second one does', lambda: answer('level => level\nhat => tah\nabc =>'), 'cba')
check('in whichever order they come', lambda: answer('hat => tah\nlevel => level\nabc =>'), 'cba')
check('two that leave it open, and a third that settles it', lambda: answer('noon => noon\nlevel => level\nhat => tah\nabc =>'), 'cba')
check('twice', lambda: answer('ab => abab\nxyz =>'), 'xyzxyz')
check('three examples', lambda: answer('noon => n\nOK => O\nhat => h\ntree =>'), 't')
check('examples that contradict each other: it says that no skill fits', lambda: answer('hat => HAT\nhat => tah\nabc =>'), NOTHING)
check('and a task it has no skill for', lambda: answer('hat => cat\nabc =>'), NOTHING)
check('the skills are as they were', lambda: [skill('Ab') for skill in SKILLS.values()], ['Ab', 'AB', 'bA', 'AbAb', 'A'])
```
```done
The prompt chose among what was already there, and nothing was trained. With a few examples in the prompt this is called **few-shot**. What this shows: how examples can settle which task is meant, and that one more sometimes changes nothing. The five skills were written by hand, so it shows nothing of how GPT-3 learns from examples, or of what its size does.
```
```python answer
SKILLS = {
    'the same': lambda word: word,
    'shout': lambda word: word.upper(),
    'backwards': lambda word: word[::-1],
    'twice': lambda word: word + word,
    'first letter': lambda word: word[0],
}
NOTHING = 'no skill fits'


def read(prompt):
    *lines, last = prompt.strip().split('\n')
    return [tuple(line.split(' => ')) for line in lines], last.removesuffix('=>').strip()


def answer(prompt):
    examples, question = read(prompt)
    for skill in SKILLS.values():
        if all(skill(shown) == answered for shown, answered in examples):
            return skill(question)
    return NOTHING
```

## What the run printed
Your run printed these numbers once `answer` was right. More examples help until the task is settled, and one more sometimes changes nothing.

| Examples in the prompt | Tasks this program gets right, of 5 |
|---:|---:|
| 0 | 1 |
| 1 | 4 |
| 2 | 4 |
| 3 | 5 |
| 4 | 5 |
| 5 | 5 |

# Learning what people prefer
## Preferences
**When and where:** 2022, OpenAI. **Who:** Long Ouyang and others.

**The problem:** a model that guesses the next word goes on with a text. Asked a question, it may go on with more questions. And "what the person wanted" is in no formula.

**What changed:** people first wrote examples of good answers, and the model learned from those. People then ranked its answers. A second network, the **reward model**, learned those preferences: a number for each answer, higher for the preferred. Reinforcement learning used its numbers to improve the model. On prompts like those its users send, people preferred InstructGPT, with 1.3 thousand million weights, to GPT-3, with 175 thousand million.

```diagram
title: The paper's three stages. The program here does only the middle one, the reward model
s1[People write good answers]:::0 --> m1(The model learns from them):::1
m1 --> s2[People put its answers in order]:::0
s2 --> rm(A reward model learns that order):::2
rm -- reinforcement learning --> m2(The model learns to please it):::3
```

**The paper:** [*Training language models to follow instructions with human feedback*](https://arxiv.org/abs/2203.02155), 2022. **Rests on:** Reinforcement learning, part 1.

**In practice.** Reward models are still trained on pairs this way. A newer method, **DPO**, direct preference optimization, takes the same pairs and much the same loss, but trains the language model on them directly, with no reward model between.

> **Try it.** Write `loss` and `slopes`, for the reward model alone. The people here are simulated.

```python start prefer.py
import math
import random

random.seed(2022)
# An answer in three numbers: does it do what was asked, is it true, and how long it is.
# The people here are simulated: TASTE is what they like. The model is never shown it, only
# which of two answers they chose.
TASTE = [2.0, 3.0, -0.5]


def sigmoid(z):
    """1 / (1 + e ** -z), worked out so that e is never raised to a large power."""
    return 1 / (1 + math.exp(-z)) if z >= 0 else math.exp(z) / (1 + math.exp(z))


def people_choose(a, b):
    """Somebody shown two answers says (the one preferred, the other), and not always the same."""
    liking = sum(taste * (x - y) for taste, x, y in zip(TASTE, a, b))
    return (a, b) if random.random() < sigmoid(liking) else (b, a)


def reward(w, answer):
    """The number the reward model gives an answer."""
    return sum(weight * one for weight, one in zip(w, answer))


def loss(w, better, worse):
    """-log of the chance the model gives to what the person chose. That chance is sigmoid(z),
    with z = reward(w, better) - reward(w, worse). Where z is far below 0 the chance rounds
    to 0, which has no logarithm. The same number, written so that this cannot happen, is
    max(0, -z) + math.log1p(math.exp(-abs(z)))."""
    return 0.0


def slopes(w, better, worse):
    """How the loss grows with each weight k: (sigmoid(z) - 1) * (better[k] - worse[k])."""
    return [0.0 for k in range(len(w))]


answers = [[random.random(), random.random(), 3 * random.random()] for _ in range(60)]
CHOICES = [people_choose(random.choice(answers), random.choice(answers)) for _ in range(300)]
w = [0.0, 0.0, 0.0]
for turn in range(101):
    total = 0.0
    for better, worse in CHOICES:
        total += loss(w, better, worse)
        w = [weight - 0.05 * slope for weight, slope in zip(w, slopes(w, better, worse))]
    if turn % 5 == 0:
        print('@line loss', turn, total / len(CHOICES))
print('the simulated people like', TASTE)
print('the reward model learned ', [round(one, 2) for one in w])
```
```python tests
def felt(at, better, worse, k, e=1e-6):
    up = loss([one + e * (i == k) for i, one in enumerate(at)], better, worse)
    down = loss([one - e * (i == k) for i, one in enumerate(at)], better, worse)
    return (up - down) / (2 * e)


def agree(at, better, worse):
    return all(abs(slopes(at, better, worse)[k] - felt(at, better, worse, k)) < 1e-6 for k in range(3))


check('two answers it likes alike: a coin, ln 2', lambda: round(loss([1.0, 1.0, 1.0], [1, 0, 0], [0, 1, 0]), 6), 0.693147)
check('sure and right costs little', lambda: round(loss([10.0, 0.0, 0.0], [1, 0, 0], [0, 0, 0]), 6), 0.000045)
check('sure and wrong costs much', lambda: round(loss([10.0, 0.0, 0.0], [0, 0, 0], [1, 0, 0]), 4), 10.0)
check('a difference of 1000 its way costs nothing', lambda: loss([1000.0, 0.0, 0.0], [1, 0, 0], [0, 0, 0]), 0.0)
check('and 1000 against it costs 1000', lambda: loss([1000.0, 0.0, 0.0], [0, 0, 0], [1, 0, 0]), 1000.0)
check('the slopes, where it likes the preferred one more by 1', lambda: [round(one, 4) for one in slopes([0.5, -1.0, 0.2], [1, 0.5, 2], [0.2, 0.9, 1])], [-0.2152, 0.1076, -0.2689])
check('each slope is how fast the loss grows as its weight does', lambda: agree([0.5, -1.0, 0.2], [1, 0.5, 2], [0.2, 0.9, 1]))
check('also where it is sure and wrong', lambda: agree([3.0, 3.0, 0.0], [0, 0, 1], [1, 1, 1]))
check('the slopes at 1000 its way, and against it', lambda: [slopes([1000.0, 0.0, 0.0], [1, 0, 0], [0, 0, 0])[0], slopes([1000.0, 0.0, 0.0], [0, 0, 0], [1, 0, 0])[0]], [0.0, 1.0])
check('a preferred answer with a mistake of fact in it pulls the weight for truth down', lambda: slopes([0.0, 0.0, 0.0], [1, 0, 1], [0, 1, 1]), [-0.5, 0.5, 0.0])
check('it learned what people like, and what they do not', lambda: [one > 0.5 for one in w[:2]] + [w[2] < 0], [True, True, True])
good, long, poor = [1, 1, 1], [1, 1, 3], [0, 0, 1]
check('and puts three new answers in their order', lambda: reward(w, good) > reward(w, long) > reward(w, poor))
```
```done
It never saw what people like, only which of two they chose. Where they chose an answer with a mistake in it, it learned that too. Chat models are trained to please such a judge, which is their strength and their risk. The whole method is called reinforcement learning from human feedback, **RLHF**. What this shows: the reward model's stage alone, and its loss. The people were simulated by three numbers, and no language model was trained, before it or after.
```
```python answer
import math
import random

random.seed(2022)
TASTE = [2.0, 3.0, -0.5]


def sigmoid(z):
    return 1 / (1 + math.exp(-z)) if z >= 0 else math.exp(z) / (1 + math.exp(z))


def people_choose(a, b):
    liking = sum(taste * (x - y) for taste, x, y in zip(TASTE, a, b))
    return (a, b) if random.random() < sigmoid(liking) else (b, a)


def reward(w, answer):
    return sum(weight * one for weight, one in zip(w, answer))


def loss(w, better, worse):
    z = reward(w, better) - reward(w, worse)
    return max(0, -z) + math.log1p(math.exp(-abs(z)))


def slopes(w, better, worse):
    sure = sigmoid(reward(w, better) - reward(w, worse))
    return [(sure - 1) * (b - a) for b, a in zip(better, worse)]


answers = [[random.random(), random.random(), 3 * random.random()] for _ in range(60)]
CHOICES = [people_choose(random.choice(answers), random.choice(answers)) for _ in range(300)]
w = [0.0, 0.0, 0.0]
for turn in range(101):
    for better, worse in CHOICES:
        w = [weight - 0.05 * slope for weight, slope in zip(w, slopes(w, better, worse))]
```

# Attention in tiles
## The card waits
**When and where:** 2022, Stanford, with Buffalo. **Who:** Tri Dao, Daniel Fu, Stefano Ermon, Atri Rudra and Christopher Ré.

**The problem:** attention makes a table of every word against every other. For 8000 words that is 64 million numbers, written to the card's large memory and read back, more than once. The card waits for memory, not for sums.

<!-- cell -->

## Tiles and a running sum
**What changed:** the same attention calculation, rearranged to move fewer numbers. Work in **tiles** small enough for the card's fast memory, and never write the table down. Softmax needs a whole row. A running top and a running sum, put right as each tile comes, give the same answer, but for rounding in the last digits. Longer texts fit.

**The paper:** [*FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness*](https://arxiv.org/abs/2205.14135), 2022. **Rests on:** Computer architecture and memory; Linear algebra, part 5.

**In practice.** PyTorch can use FlashAttention-2 to calculate attention. Which method it chooses depends on the graphics card and on the numbers and shapes of the tables it is given.

> **Try it.** Write the three steps in `in_tiles`.

```python start tiles.py
import math
import random

random.seed(2022)
N, D = 12, 4
Q = [[random.uniform(-2, 2) for _ in range(D)] for _ in range(N)]
K = [[random.uniform(-2, 2) for _ in range(D)] for _ in range(N)]
V = [[random.uniform(-2, 2) for _ in range(D)] for _ in range(N)]
MOST = [0]            # the most scores that were ever worked out together


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def scores_of(q, keys):
    """The scores of one query against some keys. It keeps the most it was ever asked for at
    once: so many numbers were in hand together."""
    MOST[0] = max(MOST[0], len(keys))
    return [dot(q, k) for k in keys]


def whole(queries, keys, values):
    """The plain way: the table of scores, one for every pair, then softmax, then the mix."""
    table = [scores_of(q, keys) for q in queries]            # n * n numbers, written down
    out = []
    for scores in table:
        raised = [math.exp(one - max(scores)) for one in scores]
        out.append([sum(r * v[i] for r, v in zip(raised, values)) / sum(raised)
                    for i in range(len(values[0]))])
    return out


def in_tiles(queries, keys, values, tile):
    """The same answer with never more than `tile` scores in hand, one query at a time."""
    out = []
    for q in queries:
        top, total, mix = -math.inf, 0.0, [0.0] * len(values[0])
        for start in range(0, len(keys), tile):
            scores = scores_of(q, keys[start:start + tile])
            rows = values[start:start + tile]
            # 1. the new top: the larger of top and the largest of these scores
            # 2. total and mix were counted from the old top: shrink both by e ** (top - new top)
            # 3. add this tile: e ** (score - new top) to total, and that times its row to mix
            # and keep the new top as top, once all three are done
        out.append([one / total if total else 0.0 for one in mix])
    return out


def carried(n, d, tile=0):
    """An estimate, and of another arrangement than in_tiles: a simplified tiled one that
    keeps a block of queries in fast memory and brings every key and value past it. The
    paper's own loops go the other way round. It counts the numbers carried between the
    card's large memory and its fast one. tile = 0: the plain way."""
    if not tile:
        return 3 * n * d + 4 * n * n + n * d      # Q, K, V in; scores and shares out and in; result
    return n * d + (n / tile) * 2 * n * d + n * d  # for each tile of queries, all keys and values


plain = whole(Q, K, V)
for tile in (1, 3, N):
    tiled = in_tiles(Q, K, V, tile)
    off = max(abs(a - b) for one, other in zip(plain, tiled) for a, b in zip(one, other))
    print(f'tiles of {tile:2}: at most {off:.1e} from the plain way')
print('An estimate for a simplified tiled arrangement that keeps a block of queries in fast')
print('memory, which this program does not run:')
for tile in (64, 256, 1024):
    less = carried(8192, 64) / carried(8192, 64, tile)
    print(f'  8192 words, tiles of {tile:4}: {less:4.1f} times fewer numbers carried')
```
```python tests
def same(tile):
    plain, tiled = whole(Q, K, V), in_tiles(Q, K, V, tile)
    if len(tiled) != len(plain) or any(len(row) != D for row in tiled):
        return False
    return max(abs(a - b) for one, other in zip(plain, tiled) for a, b in zip(one, other)) < 1e-9


def most_in_hand(tile):
    MOST[0] = 0
    in_tiles(Q, K, V, tile)
    return MOST[0]


def added_in_turn(tile):
    """Whether the row of every value was read before the key one tile further on was."""
    read = []

    class Row(list):
        def __init__(self, row, name):
            super().__init__(row)
            self.name = name

        def __iter__(self):
            read.append(self.name)
            return super().__iter__()

        def __getitem__(self, at):
            read.append(self.name)
            return super().__getitem__(at)

    in_tiles(Q[:1], [Row(row, ('key', i)) for i, row in enumerate(K)], [Row(row, ('value', i)) for i, row in enumerate(V)], tile)
    return all(('value', i) in read[:read.index(('key', i + tile))] for i in range(N - tile))


check('a row for every query, each as wide as a value', lambda: [len(row) for row in in_tiles(Q, K, V, 5)], [D] * N)
check('by hand: two keys that fit alike, one at a time', lambda: in_tiles([[1.0]], [[2.0], [2.0]], [[0.0], [4.0]], 1), [[2.0]])
check('a later tile with a higher score', lambda: [round(one, 6) for one in in_tiles([[1.0]], [[0.0], [math.log(3)]], [[1.0], [5.0]], 1)[0]], [4.0])
check('and one with a lower', lambda: [round(one, 6) for one in in_tiles([[1.0]], [[math.log(3)], [0.0]], [[1.0], [5.0]], 1)[0]], [2.0])
check('one tile for all', lambda: same(N))
check('tiles of three', lambda: same(3))
check('tiles of five, the last one short', lambda: same(5))
check('one key at a time', lambda: same(1))
check('never more than three scores in hand', lambda: most_in_hand(3), 3)
check('nor more than five, nor more than one', lambda: [most_in_hand(5), most_in_hand(1)], [5, 1])
check('each tile is added in before the next one is scored', lambda: added_in_turn(3) and added_in_turn(1))
check('scores too large for e to the power of them', lambda: in_tiles([[1.0]], [[1000.0], [1000.0]], [[1.0], [3.0]], 1), [[2.0]])
check('a very large score and a 0 in one tile: the top is the largest of them, not the least', lambda: in_tiles([[1.0]], [[1000.0], [0.0]], [[1.0], [3.0]], 2), [[1.0]])
check('and a score that falls far below the top', lambda: in_tiles([[1.0]], [[1000.0], [-1000.0]], [[1.0], [3.0]], 1), [[1.0]])
```
```done
The same attention, with at most a tile of scores in hand: the answers differ from the plain way only by rounding, here in the sixteenth place. What this shows: that softmax can be done a tile at a time, one query at a time. Nothing ran on a card here. The numbers carried are an estimate for a simplified tiled arrangement that keeps a block of queries in fast memory, which is not the paper's own order of loops, and no time was measured. Where the numbers lie is what Computer architecture and memory is about.
```
```python answer
import math
import random

random.seed(2022)
N, D = 12, 4
Q = [[random.uniform(-2, 2) for _ in range(D)] for _ in range(N)]
K = [[random.uniform(-2, 2) for _ in range(D)] for _ in range(N)]
V = [[random.uniform(-2, 2) for _ in range(D)] for _ in range(N)]
MOST = [0]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def scores_of(q, keys):
    MOST[0] = max(MOST[0], len(keys))
    return [dot(q, k) for k in keys]


def whole(queries, keys, values):
    table = [scores_of(q, keys) for q in queries]
    out = []
    for scores in table:
        raised = [math.exp(one - max(scores)) for one in scores]
        out.append([sum(r * v[i] for r, v in zip(raised, values)) / sum(raised)
                    for i in range(len(values[0]))])
    return out


def in_tiles(queries, keys, values, tile):
    out = []
    for q in queries:
        top, total, mix = -math.inf, 0.0, [0.0] * len(values[0])
        for start in range(0, len(keys), tile):
            scores = scores_of(q, keys[start:start + tile])
            rows = values[start:start + tile]
            new = max(top, max(scores))
            shrink = math.exp(top - new)
            total *= shrink
            mix = [one * shrink for one in mix]
            for score, row in zip(scores, rows):
                raised = math.exp(score - new)
                total += raised
                mix = [one + raised * r for one, r in zip(mix, row)]
            top = new
        out.append([one / total if total else 0.0 for one in mix])
    return out
```

## What the estimate said
Your run printed these numbers last. They are an estimate for a simplified tiled arrangement, which the program does not run.

| Tile, for 8192 words | Times fewer numbers carried, this program's estimate for a simplified arrangement |
|---:|---:|
| 64 | 2.0 |
| 256 | 7.8 |
| 1024 | 28.7 |
