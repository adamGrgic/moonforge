workspace: lm | Language models
project: lm2 | 2 · Inside a transformer

# Who should I listen to?
"The animal did not cross the street because **it** was tired." To understand `it`, the model has to look back at `animal`.

In **attention** each word asks a question, its **query**. Every word holds up a sign, its **key**. How well they fit is their dot product. Softmax turns the fits into shares that add up to 1.

Then each word hands over its **value**, and the one who asked gets the mix, by those shares.

**In practice.** Attention is the heart of the transformer, the design behind today's chat models. Every word looks at every word before it, so the work grows with the square of the length, and long texts are costly.

> **Try it.** Write `attend(query, keys, values)`. Divide the fits by `√(length of a key)` before the softmax, so that they do not get too large.

```python start attend.py
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def attend(query, keys, values):
    shares = [1 / len(keys)] * len(keys)
    return shares, values[0]


keys = [[4, 0], [0, 4], [4, 1]]           # animal, street, tired
values = [[1, 0], [0, 1], [0.5, 0.5]]
shares, mix = attend([3, 0], keys, values)
print('@bars listens-to', [round(one, 3) for one in shares])
print(mix)
```
```python tests
check('it listens to what fits', lambda: attend([10, 0], [[10, 0], [0, 10]], [[1, 2], [3, 4]])[1], [1.0, 2.0])
check('where all fit alike it takes the mean', lambda: attend([0, 0], [[1, 2], [3, 4]], [[1, 0], [0, 1]]), ([0.5, 0.5], [0.5, 0.5]))
check('divided by the root', lambda: [round(one, 4) for one in attend([2, 0, 0, 0], [[1, 0, 0, 0], [0, 0, 0, 0]], [[1], [0]])[0]], [0.7311, 0.2689])
```
```done
Nothing here knows grammar. The queries, keys and values are all learned.
```
```python answer
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def attend(query, keys, values):
    root = math.sqrt(len(query))
    shares = softmax([sum(q * k for q, k in zip(query, key)) / root for key in keys])
    return shares, [sum(s * value[i] for s, value in zip(shares, values)) for i in range(len(values[0]))]
```

# Do not look ahead
While it learns, the model sees a whole sentence at once, and must guess each next word. If a word could look at the one after it, guessing would be easy, and nothing would be learned.

So each place may look only at **itself and what came before**. Wherever it looks ahead, the fit is set to minus infinity. Softmax makes that exactly 0.

- The grid is a triangle. Row by row: who listens to whom.

This is worth much: one sentence of 1000 words gives 1000 exercises, all worked out side by side.

**In practice.** Chat models are trained just so, with the triangle, on very large amounts of text. The same rule lets them write one token at a time, since no token needs what comes after it.

> **Try it.** Write `masked(scores)`: the table of shares, with nothing looking ahead.

```python start mask.py
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def masked(scores):
    """scores[i][j]: how well the question of i fits the sign of j."""
    return [softmax(row) for row in scores]


scores = [[1, 5, 2, 0], [0, 1, 3, 1], [2, 0, 1, 4], [1, 1, 0, 1]]
shares = masked(scores)
print('@grid listens-to', [[round(one, 2) for one in row] for row in shares])
```
```python tests
check('the first hears only itself', lambda: masked([[1, 9], [1, 1]])[0], [1.0, 0.0])
check('the last hears all', lambda: masked([[1, 9], [1, 1]])[1], [0.5, 0.5])
four = [[1, 5, 2, 0], [0, 1, 3, 1], [2, 0, 1, 4], [1, 1, 0, 1]]
check('nobody looks ahead', lambda: all(masked(four)[i][j] == 0 for i in range(4) for j in range(i + 1, 4)))
check('each row adds up to 1', lambda: all(abs(sum(row) - 1) < 1e-9 for row in masked(four)))
```
```done
One triangle of minus infinities turns reading into learning to write.
```
```python answer
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def masked(scores):
    return [softmax([one if j <= i else float('-inf') for j, one in enumerate(row)]) for i, row in enumerate(scores)]
```

# Where a word stands
To attention, "dog bites man" and "man bites dog" are the same: a bag of words. It has to be told where each one stands.

One way is beautiful. Think of clock hands. The word at place p turns its numbers, two at a time, by `p · speed`. Some pairs turn fast, others slowly.

Now the dot product of two turned arrows depends only on **how far apart** they stand, since turning both by the same changes nothing. This is called rotary position embedding.

**In practice.** Rotary position embedding is used in many open models today. Since only the distance between words counts, it is also where common tricks begin for stretching a model to texts longer than it was trained on.

> **Try it.** Write `turn(v, place)`: the pair `(x, y)` at `i, i + 1` turns by `angle = place / 10000 ** (i / len(v))`.

```python start turn.py
import math


def turn(v, place):
    out = []
    for i in range(0, len(v), 2):
        x, y = v[i], v[i + 1]
        angle = 0.0
        cos, sin = math.cos(angle), math.sin(angle)
        out += [x * cos - y * sin, x * sin + y * cos]
    return out


dot = lambda a, b: sum(x * y for x, y in zip(a, b))
word = [1.0, 0.0] * 8
print('@grid fits', [[round(dot(turn(word, a), turn(word, b)), 2) for b in range(16)]
                     for a in range(16)])
```
```python tests
close = lambda a, b: all(abs(x - y) < 1e-9 for x, y in zip(a, b))
check('place 0 turns nothing', lambda: close(turn([1, 2, 3, 4], 0), [1, 2, 3, 4]))
check('place 1, the first pair', lambda: close(turn([1, 0], 1), [math.cos(1), math.sin(1)]))
check('it gets no longer', lambda: abs(math.hypot(*turn([1, 2, 3, 4], 7)) - math.hypot(1, 2, 3, 4)) < 1e-9)
a, b = [1, 2, 3, 4], [2, 0, 1, 1]
check('only how far apart they are counts', lambda: abs(dot(turn(a, 3), turn(b, 5)) - dot(turn(a, 103), turn(b, 105))) < 1e-9)
```
```done
In the grid every slanted line has one colour. That is the proof to look at.
```
```python answer
import math


def turn(v, place):
    out = []
    for i in range(0, len(v), 2):
        x, y = v[i], v[i + 1]
        angle = place / 10000 ** (i / len(v))
        cos, sin = math.cos(angle), math.sin(angle)
        out += [x * cos - y * sin, x * sin + y * cos]
    return out


dot = lambda a, b: sum(x * y for x, y in zip(a, b))
```

# Many questions at once
One word may want to know several things: who did it, when, and to whom. So the numbers of each word are cut into parts, and each part does its own attention. These are the **heads**. Afterwards the parts are put side by side again.

Many heads cost no more than one: each works on fewer numbers.

What each looks for, nobody says. People have looked, and found some that follow the word before, some that match brackets, and many that nobody understands.

**In practice.** Transformer language models have many heads in each layer. Finding out what single heads do is part of interpretability: the work of learning how a model reaches its answers.

> **Try it.** Write `split(rows, heads)`: for each head, its part of every row, and `join(parts)`, which undoes it.

```python start heads.py
def split(rows, heads):
    return [rows]


def join(parts):
    return parts[0]


rows = [[1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12]]          # two words, six numbers each
for head, part in enumerate(split(rows, 3)):
    print('head', head, 'sees', part)
print(join(split(rows, 3)) == rows)
```
```python tests
rows = [[1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12]]
check('three heads', lambda: split(rows, 3), [[[1, 2], [7, 8]], [[3, 4], [9, 10]], [[5, 6], [11, 12]]])
check('two', lambda: split(rows, 2), [[[1, 2, 3], [7, 8, 9]], [[4, 5, 6], [10, 11, 12]]])
check('and together again', lambda: join(split(rows, 3)), rows)
```
```done
Much of the work in real ones is this: the same numbers, cut another way.
```
```python answer
def split(rows, heads):
    size = len(rows[0]) // heads
    return [[row[h * size:(h + 1) * size] for row in rows] for h in range(heads)]


def join(parts):
    return [[one for part in parts for one in part[at]] for at in range(len(parts[0]))]
```

# The whole block
Now put together what you know. A **block** of a transformer does two things:

1. `x = x + attention(norm(x))`: the words talk to each other.
2. `x = x + think(norm(x))`: each thinks by itself, in a small network of two layers.

Both are residual: they only add. Stack a dozen or a hundred, and at the end turn the last word's numbers into a score for every token.

There is no more to it. Where do the numbers lie? Mostly in the second step.

**In practice.** The size quoted for a model, its parameters, is a count like this. It largely decides how much memory the model needs.

> **Try it.** Write `count(width, blocks, tokens)`. Attention has 4 tables of width × width. Thinking has two: width × 4·width, and back. Each token has a row of width numbers. Leave out biases and norms.

```python start block.py
def attention(width):
    return 0


def think(width):
    return 0


def count(width, blocks, tokens):
    return 0


for name, width, blocks in [('small', 768, 12), ('large', 1600, 48), ('huge', 12288, 96)]:
    print(f'{name:6}', f'{count(width, blocks, 50257):>16,}')
```
```python tests
check('attention', lambda: attention(768), 2359296)
check('thinking', lambda: think(768), 4718592)
check('the small one', lambda: count(768, 12, 50257), 123532032)
check('the huge one, in thousand millions', lambda: round(count(12288, 96, 50257) / 1e9), 175)
```
```done
The small one is the size of a well-known model of 2019, the huge one of its successor a year later. The same block, only wider and deeper.
```
```python answer
def attention(width):
    return 4 * width * width


def think(width):
    return 8 * width * width


def count(width, blocks, tokens):
    return blocks * (attention(width) + think(width)) + tokens * width
```
