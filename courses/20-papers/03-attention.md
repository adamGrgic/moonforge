workspace: papers | The papers that led to language models
project: paper3 | 3 · Attention

# Translation learns where to look
## Where to look
**When and where:** 2014, at Google in California, and in Montreal. **Who:** Ilya Sutskever, Oriol Vinyals and Quoc Le; Dzmitry Bahdanau, Kyunghyun Cho and Yoshua Bengio.

**The problem:** translation. Sutskever's network reads a whole sentence into **one** list of numbers, and a second network writes the translation from it. A long sentence does not fit in one list.

**What changed:** Bahdanau keeps what the reader made of every word. Before each word it writes, the writer scores them all, makes the scores into shares with softmax, and takes the mix. It learns where to look: **attention**.

```diagram
across
title: Before each word it writes: a score for every source word, shares by softmax, and the reader's states mixed by them
st[The reader's states, one for each source word]:::0 -- scored --> sh(Shares that add up to 1):::1
sh --> mix[The mix]:::2
st --> mix
mix --> w(The next word written):::3
```

**The papers:** [*Sequence to Sequence Learning with Neural Networks*](https://arxiv.org/abs/1409.3215), 2014; [*Neural Machine Translation by Jointly Learning to Align and Translate*](https://arxiv.org/abs/1409.0473), 2014. **Rests on:** Language models, part 2.

**In practice.** Grids like the one this program prints are still drawn to look inside models: look up **attention map**. They show where a model looked as it wrote, which is not always why it wrote what it did.

> **Try it.** Write `weights(scores)`, the softmax, and `context(shares, states)`, the mix.

```python start look.py
import math

SOURCE = ['le', 'chat', 'noir', 'dort']
TARGET = ['the', 'black', 'cat', 'sleeps']
# What the reader made of each source word. Here one large number tells each apart.
STATES = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]
# How well each word about to be written fits each source word. These scores are given here.
# In the paper a small network, learned with the rest, gives them.
SCORES = [[4, 0, 0, 0],      # the
          [0, 1, 4, 0],      # black
          [0, 4, 1, 0],      # cat
          [0, 0, 0, 4]]      # sleeps


def weights(scores):
    """Scores made into shares that add up to 1: e to the power of each, over the sum of those.
    Take the largest score from each first. The shares stay the same, and e to the power of
    1000 is more than the machine can hold."""
    return [1 / len(scores) for one in scores]


def context(shares, states):
    """What the writer is handed. As it begins: only the last state, as before attention."""
    return states[-1]


for word, scores in zip(TARGET, SCORES):
    shares = weights(scores)
    most = SOURCE[max(range(len(shares)), key=lambda j: shares[j])]
    handed = [round(one, 2) for one in context(shares, STATES)]
    print(f'{word:6} looks most at {most:5} and is handed {handed}')
print('@grid looks-at', [[round(one, 3) for one in weights(scores)] for scores in SCORES])
```
```python tests
check('all alike', lambda: weights([2, 2, 2, 2]), [0.25, 0.25, 0.25, 0.25])
check('by hand: 1 and 3 make a quarter and three quarters', lambda: [round(one, 9) for one in weights([0, math.log(3)])], [0.25, 0.75])
check('they add up to 1', lambda: round(sum(weights([5, -1, 0.3])), 9), 1.0)
check('large scores that are alike', lambda: weights([1000, 1000]), [0.5, 0.5])
check('and large ones one apart', lambda: [round(one, 6) for one in weights([1000, 1001])], [0.268941, 0.731059])
check('and a large one beside a 0: the largest is taken away, not the least', lambda: weights([0, 1000]), [0.0, 1.0])
check('the mix', lambda: context([0.25, 0.75], [[4, 0], [0, 4]]), [1.0, 3.0])
check('the mix of two states of three numbers each', lambda: context([0.25, 0.75], [[4, 0, 8], [0, 4, 4]]), [1.0, 3.0, 5.0])
check('black looks at noir, which comes after chat', lambda: max(range(4), key=lambda j: weights(SCORES[1])[j]), 2)
check('and is handed mostly noir', lambda: [round(one, 3) for one in context(weights(SCORES[1]), STATES)], [0.017, 0.046, 0.92, 0.017])
```
```done
The grid is like the pictures in the paper: a line from corner to corner, with a kink where the two languages order their words differently. What this shows: how scores become shares and a mix. The scores and the reader's states were written by hand here. In the paper both are learned.
```
```python answer
import math

SOURCE = ['le', 'chat', 'noir', 'dort']
TARGET = ['the', 'black', 'cat', 'sleeps']
STATES = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]
SCORES = [[4, 0, 0, 0], [0, 1, 4, 0], [0, 4, 1, 0], [0, 0, 0, 4]]


def weights(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def context(shares, states):
    return [sum(share * state[k] for share, state in zip(shares, states)) for k in range(len(states[0]))]
```

# A step for each weight, and a way round
## Deeper
**When and where:** 2014, Amsterdam and Toronto; 2015, Microsoft Research. **Who:** Diederik Kingma and Jimmy Ba; Kaiming He, Xiangyu Zhang, Shaoqing Ren and Jian Sun.

**The problem:** no one step size suits every weight. And with more layers, even the training error got worse.

**What changed:** **Adam** keeps, for each weight, a running mean of its slope and of its square, and steps by the first over the root of the second: each gets its own step size. A **residual** block gives `x + f(x)`: a layer learns only what to add, and an idle one does no harm. Networks went from 20 layers to 152.

```diagram
across
title: A residual block: what came in goes round the layer, and is added to what the layer makes of it
x(x):::0 --> f[The layer, f]:::1
f --> add{Add}:::2
x -- the way round --> add
add --> out(x + f of x):::3
```

**The papers:** [*Adam: A Method for Stochastic Optimization*](https://arxiv.org/abs/1412.6980), 2014; [*Deep Residual Learning for Image Recognition*](https://arxiv.org/abs/1512.03385), 2015. **Rests on:** Neural networks, part 3.

**In practice.** Adam, and **AdamW**, which keeps the pull of the weights towards 0 (weight decay) apart, are the usual choice for training language models. Every block of the next lesson's Transformer wraps its attention and its small network in a way round like `block`.

> **Try it.** Write `adam` and `block` from their descriptions. Give `m` and `v` back uncorrected.

```python start step.py
import math

RATE, B1, B2, TINY = 0.001, 0.9, 0.999, 1e-8       # the paper's own settings


def adam(w, slope, m, v, t):
    """Step number t, from 1, for one weight. m and v are the running means of its slope and of
    the slope's square: B1 (or B2) of the old, and the rest of the new. Both began at 0, so they
    are too small at first: the paper corrects them, m / (1 - B1 ** t) and v / (1 - B2 ** t).
    The step is RATE * corrected m / (TINY + root of corrected v). Gives the new w, m and v."""
    return w - RATE * slope, m, v


def block(x, f):
    """A residual block: what came in, plus what the layer f makes of it."""
    return f(x)


# A valley that is 10,000 times steeper one way than the other: height = 0.01 * x² + 100 * y²
def slopes(x, y):
    return 0.02 * x, 200 * y


plain = [1.0, 1.0]
ours = [1.0, 1.0]
kept = [[0.0, 0.0], [0.0, 0.0]]
for t in range(1, 2001):
    # 0.009 is near the most the plain one can take: from 0.01 on, the steep way never settles
    plain = [w - 0.009 * slope for w, slope in zip(plain, slopes(*plain))]
    for i, slope in enumerate(slopes(*ours)):
        ours[i], kept[i][0], kept[i][1] = adam(ours[i], slope, kept[i][0], kept[i][1], t)
    if t % 50 == 0:
        print('@line height/plain', t, 0.01 * plain[0] ** 2 + 100 * plain[1] ** 2)
        print('@line height/adam', t, 0.01 * ours[0] ** 2 + 100 * ours[1] ** 2)
print('after 2000 steps the plain one is at', [round(one, 3) for one in plain])
print('and Adam at', [round(one, 3) for one in ours])

straight = round_about = 1.0
for layer in range(30):
    straight = 0.01 * straight                       # 30 layers that each give a hundredth
    round_about = block(round_about, lambda x: 0.01 * x)
print('through 30 such layers:', straight, 'and with a way round each:', round(round_about, 3))
```
```python tests
check('the first step is as long as RATE, however steep', lambda: round(adam(1.0, 250.0, 0.0, 0.0, 1)[0], 6), 0.999)
check('and however flat', lambda: round(adam(1.0, 0.004, 0.0, 0.0, 1)[0], 6), 0.999)
check('it goes down, whichever way that is', lambda: round(adam(1.0, -3.0, 0.0, 0.0, 1)[0], 6), 1.001)
check('the two means it keeps', lambda: [round(one, 6) for one in adam(1.0, 2.0, 0.0, 0.0, 1)[1:]], [0.2, 0.004])
check('the second step', lambda: round(adam(0.999, 1.0, 0.2, 0.004, 2)[0], 6), 0.998068)
check('no slope, no step: TINY keeps it from dividing by 0', lambda: adam(1.0, 0.0, 0.0, 0.0, 1)[0], 1.0)
check('a slope as small as TINY: half a step', lambda: round(adam(1.0, 1e-8, 0.0, 0.0, 1)[0], 6), 0.9995)
check('a block adds', lambda: block(3.0, lambda x: 0.5 * x), 4.5)
check('a layer that says nothing does no harm', lambda: block(3.0, lambda x: 0.0), 3.0)
check('through 30 layers', lambda: round(round_about, 4), 1.3478)
```
```done
Adam walked the flat way as fast as the steep one. Through thirty layers that each add one percent, a way round each kept the number, 1.348 from 1, where the plain stack left next to nothing. What this shows: one step of each rule, on a valley and on layers that were made up here. No network was trained.
```
```python answer
import math

RATE, B1, B2, TINY = 0.001, 0.9, 0.999, 1e-8


def adam(w, slope, m, v, t):
    m = B1 * m + (1 - B1) * slope
    v = B2 * v + (1 - B2) * slope ** 2
    return w - RATE * (m / (1 - B1 ** t)) / (math.sqrt(v / (1 - B2 ** t)) + TINY), m, v


def block(x, f):
    return x + f(x)


round_about = 1.0
for layer in range(30):
    round_about = block(round_about, lambda x: 0.01 * x)
```

# Attention is all you need
## Attention
**When and where:** 2017, Google. **Who:** Ashish Vaswani and seven others.

**The problem:** networks with attention still read word after word. Step 100 waits for step 99, and a card's threads stand idle.

**What changed:** the Transformer replaces recurrence with attention: `softmax(Q·Kᵀ / √d)·V`. Q is what each word asks, K what each answers to, V what each hands over. `Q·Kᵀ` is every query's dot product with every key, and `d` counts the numbers in a key. Each **block** also contains a small network, additions and normalization. In a block that reads, as here, every word looks at every other at once. One that writes hides the words to come, and still writes one token at a time.

```diagram
across
title: The block for reading, as block() builds it: attention, added to what came in and normed, then thinking, added and normed
r(Each word's row):::0 --> a[Attention]:::1
a --> n1{Add and norm}:::2
r -- the way round --> n1
n1 --> t[Think]:::1
t --> n2{Add and norm}:::2
n1 -- the way round --> n2
n2 --> o(Out):::3
```

**The paper:** [*Attention Is All You Need*](https://arxiv.org/abs/1706.03762), NIPS 2017. **Rests on:** Language models, part 2.

**In practice.** GPT and BERT both use stacks of Transformer blocks. A model's description can tell you how many blocks it has, how many heads each uses and how many numbers each token's row holds.

> **Try it.** Write `shares(rows)`, the table before `·V`, and `block(rows)`.

```python start block.py
import math

D = 4
WORDS = ['dog', 'bites', 'man']
ROWS = [[1.0, 0.0, 1.0, 0.0], [0.0, 2.0, 0.0, 1.0], [1.0, 1.0, 0.0, 0.0]]   # numbers for each word
# Five small tables, which a real one learns: what a word asks, what it answers to, what it hands
# over, and two for thinking.
WQ = [[0.5, 0.0, 1.0, 0.0], [0.0, 1.0, 0.0, 0.5], [1.0, 0.0, 0.0, 0.0], [0.0, 0.5, 0.0, 1.0]]
WK = [[0.0, 1.0, 0.0, 0.0], [1.0, 0.0, 0.5, 0.0], [0.0, 0.0, 1.0, 0.0], [0.5, 0.0, 0.0, 1.0]]
WV = [[1.0, 0.0, 0.0, 0.5], [0.0, 1.0, 0.0, 0.0], [0.0, 0.5, 1.0, 0.0], [0.0, 0.0, 0.0, 1.0]]
W1 = [[1.0, -1.0, 0.0, 0.0], [0.0, 1.0, -1.0, 0.0], [0.0, 0.0, 1.0, -1.0], [-1.0, 0.0, 0.0, 1.0]]
W2 = [[0.5, 0.0, 0.0, 0.5], [0.5, 0.5, 0.0, 0.0], [0.0, 0.5, 0.5, 0.0], [0.0, 0.0, 0.5, 0.5]]


def times(table, row):
    return [sum(t * r for t, r in zip(line, row)) for line in table]


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def norm(row):
    """The row moved to mean 0 and stretched to spread 1."""
    mean = sum(row) / len(row)
    spread = math.sqrt(sum((one - mean) ** 2 for one in row) / len(row) + 1e-5)
    return [(one - mean) / spread for one in row]


def think(row):
    """Each word by itself: a layer, a bend, a layer."""
    return times(W2, [max(0.0, one) for one in times(W1, row)])


def shares(rows):
    """Line i says how much word i listens to each word. The paper's Q is what each word asks,
    times(WQ, its row), and its K what each answers to, times(WK, its row). How well word i's
    question fits word j's answer is their dot product, which is divided by the root of D."""
    return [[0, 0, 0], [0, 0, 0], [0, 0, 0]]  # placeholder: replace this line


def attention(rows):
    """One head: each word gets what all hand over (the paper's V), mixed by its shares."""
    values = [times(WV, row) for row in rows]
    return [[sum(share * value[k] for share, value in zip(line, values)) for k in range(D)]
            for line in shares(rows)]


def block(rows):
    """The paper's block for reading (its encoder). To each row add what attention says, and
    norm. Then to each of those add what thinking makes of it, and norm."""
    return [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]  # placeholder: replace this line


print('@grid listens-to', [[round(one, 3) for one in line] for line in shares(ROWS)])
for word, row in zip(WORDS, block(ROWS)):
    print(f'{word:5} goes out as {[round(one, 2) for one in row]}')
for word, row in zip(WORDS[::-1], block(ROWS[::-1])):
    print(f'man bites dog: {word:5} goes out as {[round(one, 2) for one in row]}')
```
```python tests
check('the shares of each word add up to 1', lambda: [round(sum(line), 9) for line in shares(ROWS)], [1.0, 1.0, 1.0])
check('one word alone listens to itself', lambda: shares([ROWS[0]]), [[1.0]])
check('the shares', lambda: [[round(one, 4) for one in line] for line in shares(ROWS)],
      [[0.1999, 0.5434, 0.2567], [0.5593, 0.1414, 0.2993], [0.4669, 0.2499, 0.2832]])
check('the block', lambda: [[round(one, 4) for one in row] for row in block(ROWS)],
      [[0.2443, -0.5344, 1.489, -1.1989], [-0.8714, 1.6726, -0.1535, -0.6477], [0.4994, 1.0715, 0.0418, -1.6127]])
W1_WAS, W1 = W1, [[1.0, 0.5, 0.0, 0.0], [0.0, 1.0, 0.5, 0.0], [0.0, 0.0, 1.0, 0.5], [0.5, 0.0, 0.0, 1.0]]
check('the block, with another table for thinking', lambda: [[round(one, 4) for one in row] for row in block(ROWS)],
      [[0.6454, 0.1615, 0.8678, -1.6746], [-0.7457, 1.7175, -0.3811, -0.5906], [0.8842, 1.0137, -0.5074, -1.3904]])
W1 = W1_WAS
check('a row of numbers goes in for each word, and one comes out', lambda: [len(row) for row in block(ROWS)], [4, 4, 4])
check('the words in another order: the same rows, in that order', lambda: [[round(one, 9) for one in row] for row in block(ROWS[::-1])], [[round(one, 9) for one in row] for row in block(ROWS)[::-1]])
```
```done
The last check is why the paper adds a word's position to its numbers. Without that, each word goes out the same in "dog bites man" and in "man bites dog", so the block cannot tell the two apart. What this shows: one head and one reading block, worked through. The five tables were written by hand, and nothing was trained. The paper stacks six such blocks to read and six to write, with several heads in each.
```
```python answer
import math

D = 4
WORDS = ['dog', 'bites', 'man']
ROWS = [[1.0, 0.0, 1.0, 0.0], [0.0, 2.0, 0.0, 1.0], [1.0, 1.0, 0.0, 0.0]]
WQ = [[0.5, 0.0, 1.0, 0.0], [0.0, 1.0, 0.0, 0.5], [1.0, 0.0, 0.0, 0.0], [0.0, 0.5, 0.0, 1.0]]
WK = [[0.0, 1.0, 0.0, 0.0], [1.0, 0.0, 0.5, 0.0], [0.0, 0.0, 1.0, 0.0], [0.5, 0.0, 0.0, 1.0]]
WV = [[1.0, 0.0, 0.0, 0.5], [0.0, 1.0, 0.0, 0.0], [0.0, 0.5, 1.0, 0.0], [0.0, 0.0, 0.0, 1.0]]
W1 = [[1.0, -1.0, 0.0, 0.0], [0.0, 1.0, -1.0, 0.0], [0.0, 0.0, 1.0, -1.0], [-1.0, 0.0, 0.0, 1.0]]
W2 = [[0.5, 0.0, 0.0, 0.5], [0.5, 0.5, 0.0, 0.0], [0.0, 0.5, 0.5, 0.0], [0.0, 0.0, 0.5, 0.5]]


def times(table, row):
    return [sum(t * r for t, r in zip(line, row)) for line in table]


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def norm(row):
    mean = sum(row) / len(row)
    spread = math.sqrt(sum((one - mean) ** 2 for one in row) / len(row) + 1e-5)
    return [(one - mean) / spread for one in row]


def think(row):
    return times(W2, [max(0.0, one) for one in times(W1, row)])


def shares(rows):
    asks = [times(WQ, row) for row in rows]
    answers = [times(WK, row) for row in rows]
    return [softmax([sum(a * b for a, b in zip(ask, answer)) / math.sqrt(D) for answer in answers])
            for ask in asks]


def attention(rows):
    values = [times(WV, row) for row in rows]
    return [[sum(share * value[k] for share, value in zip(line, values)) for k in range(D)]
            for line in shares(rows)]


def block(rows):
    heard = [norm([a + b for a, b in zip(row, one)]) for row, one in zip(rows, attention(rows))]
    return [norm([a + b for a, b in zip(row, think(row))]) for row in heard]
```

## Where each word stands
Without positions, moving a word moves its output row with it. The row itself stays the same. The way out is to add to each word's numbers some that say where it stands.

In *Attention Is All You Need*, a position is a row of waves. Number `k` of the row for position `pos` is a sine where `k` is even and a cosine where it is odd, and each pair is a slower wave than the pair before. Every position gets a row of its own. The authors also tried positions that are learned, and they did nearly the same.

> **Then.** Write `placed(rows)`, and see that the two sentences now go out apart.

```python start positions.py on
def placed(rows):
    """The rows, each with its position added to it, in new rows. For the row at position pos,
    number k gets sin(pos / 10000 ** (k / D)) added where k is even, and
    cos(pos / 10000 ** ((k - 1) / D)) where k is odd."""
    return [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]  # placeholder: replace this line


for word, row in zip(WORDS, block(placed(ROWS))):
    print(f'with positions, {word:5} goes out as {[round(one, 2) for one in row]}')
for word, row in zip(WORDS[::-1], block(placed(ROWS[::-1]))):
    print(f'man bites dog:  {word:5} goes out as {[round(one, 2) for one in row]}')
```
```python tests
check('position 0: sines of 0, and cosines of 0', lambda: placed([[0.0, 0.0, 0.0, 0.0]]), [[0.0, 1.0, 0.0, 1.0]])
check('position 1: a fast wave, then a slow one', lambda: [round(one, 6) for one in placed([[0.0] * 4, [0.0] * 4])[1]], [0.841471, 0.540302, 0.01, 0.99995])
check('position 100: the slow wave is where the fast one was at 1', lambda: [round(one, 6) for one in placed([[0.0] * 4] * 101)[100]], [-0.506366, 0.862319, 0.841471, 0.540302])
check('added to the numbers, not put in their place', lambda: placed([[1.0, 2.0, 3.0, 4.0]]), [[1.0, 3.0, 3.0, 5.0]])
check('the rows it is given are left as they were', lambda: (lambda rows: (placed(rows), rows)[1])([[0.0, 0.0, 0.0, 0.0]]), [[0.0, 0.0, 0.0, 0.0]])
check('a row for every word, as wide as before', lambda: [len(row) for row in placed(ROWS)], [4, 4, 4])
check('now dog goes out otherwise in "man bites dog"', lambda: [round(one, 6) for one in block(placed(ROWS))[0]] != [round(one, 6) for one in block(placed(ROWS[::-1]))[2]])
```
```done
With the positions added, the same word goes out otherwise at another place, and the two sentences are told apart. What this shows: one way of writing positions, added before one reading block. The tables were written by hand, and nothing was trained.
```
```python answer
import math

D = 4
WORDS = ['dog', 'bites', 'man']
ROWS = [[1.0, 0.0, 1.0, 0.0], [0.0, 2.0, 0.0, 1.0], [1.0, 1.0, 0.0, 0.0]]
WQ = [[0.5, 0.0, 1.0, 0.0], [0.0, 1.0, 0.0, 0.5], [1.0, 0.0, 0.0, 0.0], [0.0, 0.5, 0.0, 1.0]]
WK = [[0.0, 1.0, 0.0, 0.0], [1.0, 0.0, 0.5, 0.0], [0.0, 0.0, 1.0, 0.0], [0.5, 0.0, 0.0, 1.0]]
WV = [[1.0, 0.0, 0.0, 0.5], [0.0, 1.0, 0.0, 0.0], [0.0, 0.5, 1.0, 0.0], [0.0, 0.0, 0.0, 1.0]]
W1 = [[1.0, -1.0, 0.0, 0.0], [0.0, 1.0, -1.0, 0.0], [0.0, 0.0, 1.0, -1.0], [-1.0, 0.0, 0.0, 1.0]]
W2 = [[0.5, 0.0, 0.0, 0.5], [0.5, 0.5, 0.0, 0.0], [0.0, 0.5, 0.5, 0.0], [0.0, 0.0, 0.5, 0.5]]


def times(table, row):
    return [sum(t * r for t, r in zip(line, row)) for line in table]


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def norm(row):
    mean = sum(row) / len(row)
    spread = math.sqrt(sum((one - mean) ** 2 for one in row) / len(row) + 1e-5)
    return [(one - mean) / spread for one in row]


def think(row):
    return times(W2, [max(0.0, one) for one in times(W1, row)])


def shares(rows):
    asks = [times(WQ, row) for row in rows]
    answers = [times(WK, row) for row in rows]
    return [softmax([sum(a * b for a, b in zip(ask, answer)) / math.sqrt(D) for answer in answers])
            for ask in asks]


def attention(rows):
    values = [times(WV, row) for row in rows]
    return [[sum(share * value[k] for share, value in zip(line, values)) for k in range(D)]
            for line in shares(rows)]


def block(rows):
    heard = [norm([a + b for a, b in zip(row, one)]) for row, one in zip(rows, attention(rows))]
    return [norm([a + b for a, b in zip(row, think(row))]) for row in heard]


def placed(rows):
    return [[one + (math.sin(pos / 10000 ** (k / D)) if k % 2 == 0 else math.cos(pos / 10000 ** ((k - 1) / D)))
             for k, one in enumerate(row)]
            for pos, row in enumerate(rows)]
```

# The next word, or the gap
## Plain text teaches
**When and where:** 2018, OpenAI and Google. **Who:** Alec Radford, Karthik Narasimhan, Tim Salimans and Ilya Sutskever; Jacob Devlin, Ming-Wei Chang, Kenton Lee and Kristina Toutanova.

**The problem:** text in which people have marked the right answers is scarce. Plain text is endless.

**What changed:** let plain text teach first, **pre-training**, and the task after, **fine-tuning**, with fewer examples. **GPT** hides what comes next: every word is a question, answered from the left alone, which is how a text is continued. **BERT** chooses 15 places in a hundred and guesses each from both sides.

```diagram
across
title: What each may see when it guesses in "the dog barks": GPT the words before, BERT the words on both sides of a gap
g1[GPT sees: the]:::0 --> g2(Its guess at the next word):::1
b1[BERT sees: the]:::0 --> b2(Its guess at the gap):::2
b3[BERT sees: barks]:::0 --> b2
```

**The papers:** [*Improving Language Understanding by Generative Pre-Training*](https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf), 2018; [*BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding*](https://arxiv.org/abs/1810.04805), 2018. **Rests on:** Language models, part 2.

**In practice.** The Transformers library has a tool called fill-mask. Give it a model trained to fill gaps and a sentence with that model's mask in it. It ranks the tokens that might belong there.

> **Try it.** Write `next_word(words)` and `fill_gap(words, hidden)`: the questions each makes of a sentence.

```python start gap.py
MASK = '[MASK]'
TEXT = ['the dog barks', 'the cat sleeps', 'the dog sleeps', 'the cat purrs', 'a dog barks',
        'a cat purrs']
SENTENCES = [line.split() for line in TEXT]


def next_word(words):
    """GPT's questions: for each word after the first, (the words before it, that word)."""
    return []


def fill_gap(words, hidden):
    """BERT's questions, in a simpler form than the paper's: every chosen place is masked.
    `hidden` is a set of places. For each of them, in order:
    (the sentence with MASK at every hidden place, the place, the word that was there)."""
    return []


def learned(questions):
    """A model that only counts: for each question, how often each answer came."""
    seen = {}
    for *asked, answer in questions:
        counts = seen.setdefault(repr(asked), {})
        counts[answer] = counts.get(answer, 0) + 1
    return seen


def guess(model, *asked):
    """The chance of each answer to a question, as the counts have it."""
    counts = model.get(repr(list(asked)), {})
    return {answer: n / sum(counts.values()) for answer, n in sorted(counts.items())}


left = learned([one for words in SENTENCES for one in next_word(words)])
both = learned([one for words in SENTENCES for at in range(len(words))
                for one in fill_gap(words, {at})])
print('the ___        from the left:  ', guess(left, ['the']))
print('the ___ barks  from both sides:', guess(both, ['the', MASK, 'barks'], 1))
```
```python tests
check('every word after the first is a question', lambda: next_word(['a', 'b', 'c']), [(['a'], 'b'), (['a', 'b'], 'c')])
check('one word asks nothing', lambda: next_word(['a']), [])
check('a gap', lambda: fill_gap(['a', 'b', 'c'], {1}), [(['a', MASK, 'c'], 1, 'b')])
check('two gaps: both are hidden in both questions', lambda: fill_gap(['a', 'b', 'c', 'd'], {2, 0}),
      [([MASK, 'b', MASK, 'd'], 0, 'a'), ([MASK, 'b', MASK, 'd'], 2, 'c')])
check('the places in order', lambda: [place for _, place, _ in fill_gap(list('abcdefghi'), {8, 1})], [1, 8])
check('the sentence itself is left as it was', lambda: (lambda words: (fill_gap(words, {0}), words)[1])(['a', 'b']), ['a', 'b'])
check('from the left, dog and cat are as likely', lambda: guess(left, ['the']), {'cat': 0.5, 'dog': 0.5})
check('from both sides it is the dog', lambda: guess(both, ['the', MASK, 'barks'], 1), {'dog': 1.0})
```
```done
Models trained BERT's way are used to read: to search, and to sort text into kinds. GPT's task is the one that goes straight on with a text, and the rest of this course is about what came of that. What this shows: which words each task lets a guess see. Every chosen place is masked here, where the paper masks eight in ten of them, gives one a random token and leaves one as it is. The model here only counts, in six made-up sentences, and the papers' models are transformers.
```
```python answer
MASK = '[MASK]'
TEXT = ['the dog barks', 'the cat sleeps', 'the dog sleeps', 'the cat purrs', 'a dog barks',
        'a cat purrs']
SENTENCES = [line.split() for line in TEXT]


def next_word(words):
    return [(words[:at], words[at]) for at in range(1, len(words))]


def fill_gap(words, hidden):
    masked = [MASK if at in hidden else word for at, word in enumerate(words)]
    return [(masked, at, words[at]) for at in sorted(hidden)]


def learned(questions):
    seen = {}
    for *asked, answer in questions:
        counts = seen.setdefault(repr(asked), {})
        counts[answer] = counts.get(answer, 0) + 1
    return seen


def guess(model, *asked):
    counts = model.get(repr(list(asked)), {})
    return {answer: n / sum(counts.values()) for answer, n in sorted(counts.items())}


left = learned([one for words in SENTENCES for one in next_word(words)])
both = learned([one for words in SENTENCES for at in range(len(words))
                for one in fill_gap(words, {at})])
```

## Eight in ten
The first program masks every place it hides. BERT chooses tokens, which can be pieces of words. Of those chosen, eight in ten get the mask, one in ten a random token, and one in ten stay unchanged. Here each word stands for one token, and all the chosen places of a sentence are changed before the first question is asked. Each still asks the same question: what word was here?

> **Then.** Write `fill_gap_bert`, from what is said over it.

```python start masks.py on
import random


def fill_gap_bert(words, hidden, rolls, others):
    """BERT's questions, hidden its way. For each hidden place, rolls[place] is a number from 0
    to 1: below 0.8 the place gets MASK, below 0.9 it gets others[place] in its stead, and from
    0.9 on it keeps its own word. For each hidden place, in order:
    (the sentence as it is then, the place, the word that was there)."""
    return []


random.seed(2019)
VOCABULARY = sorted({word for words in SENTENCES for word in words})
for words in SENTENCES:
    hidden = {random.randrange(len(words))}
    rolls = {at: random.random() for at in hidden}
    others = {at: random.choice(VOCABULARY) for at in hidden}
    for shown, at, word in fill_gap_bert(words, hidden, rolls, others):
        print(' '.join(shown), '  asks for', word)
```
```python tests
def drawn():
    random.seed(1810)
    rolls = {at: random.random() for at in range(1000)}
    return fill_gap_bert(['w'] * 1000, set(rolls), rolls, {at: 'v' for at in rolls})[0][0]


check('below 0.8, the mask', lambda: fill_gap_bert(['a', 'b', 'c'], {1}, {1: 0.5}, {1: 'z'}), [(['a', MASK, 'c'], 1, 'b')])
check('from 0.8, another word', lambda: fill_gap_bert(['a', 'b', 'c'], {1}, {1: 0.85}, {1: 'z'}), [(['a', 'z', 'c'], 1, 'b')])
check('at 0.8 itself, another word already', lambda: fill_gap_bert(['a', 'b', 'c'], {1}, {1: 0.8}, {1: 'z'}), [(['a', 'z', 'c'], 1, 'b')])
check('from 0.9, its own word', lambda: fill_gap_bert(['a', 'b', 'c'], {1}, {1: 0.9}, {1: 'z'}), [(['a', 'b', 'c'], 1, 'b')])
check('two places, each its own way, in order', lambda: fill_gap_bert(['a', 'b', 'c', 'd'], {2, 0}, {0: 0.1, 2: 0.85}, {0: 'x', 2: 'y'}),
      [([MASK, 'b', 'y', 'd'], 0, 'a'), ([MASK, 'b', 'y', 'd'], 2, 'c')])
check('the sentence itself is left as it was', lambda: (lambda words: (fill_gap_bert(words, {0}, {0: 0.1}, {0: 'x'}), words)[1])(['a', 'b']), ['a', 'b'])
check('of a thousand places, about eight in ten get the mask', lambda: round(drawn().count(MASK) / 1000, 1), 0.8)
check('and about one in ten another word', lambda: round(drawn().count('v') / 1000, 1), 0.1)
```
```done
Now a question may be asked where nothing looks hidden, or where a wrong word stands. What this shows: the questions BERT's way of hiding makes of a sentence. The rolls were drawn here, and no model was trained on them.
```
```python answer
import random

MASK = '[MASK]'
TEXT = ['the dog barks', 'the cat sleeps', 'the dog sleeps', 'the cat purrs', 'a dog barks',
        'a cat purrs']
SENTENCES = [line.split() for line in TEXT]


def next_word(words):
    return [(words[:at], words[at]) for at in range(1, len(words))]


def fill_gap(words, hidden):
    masked = [MASK if at in hidden else word for at, word in enumerate(words)]
    return [(masked, at, words[at]) for at in sorted(hidden)]


def fill_gap_bert(words, hidden, rolls, others):
    shown = [word if at not in hidden else MASK if rolls[at] < 0.8 else others[at] if rolls[at] < 0.9 else word
             for at, word in enumerate(words)]
    return [(shown, at, words[at]) for at in sorted(hidden)]
```
