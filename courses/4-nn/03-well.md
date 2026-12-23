workspace: nn | Neural networks
project: nn3 | 3 · Making it learn well

# Where to begin
If all weights begin alike, all neurons of a layer do the same, get the same blame, and stay the same for ever. So they begin at random. But **how large**?

Send numbers through 30 layers. Weights a little too small, and everything fades to nothing. A little too large, and it grows without end. Either way no blame comes back.

Each neuron adds up `n` inputs. To keep the size as it is, the weights should have a spread of **√(2/n)** where ReLU is used, since ReLU throws half away.

**In practice.** Libraries begin each layer's weights at random, with a spread worked out from its number of inputs. Without that care, a deep network may not learn at all.

> **Try it.** Set `spread` so that the size stays near 1 through all 30 layers.

```python start begin.py
import math
import random

N = 64


def spread(n):
    return 0.1


def through(spread, layers=30):
    random.seed(1)
    x = [random.gauss(0, 1) for _ in range(N)]
    sizes = []
    for _ in range(layers):
        x = [max(0, sum(random.gauss(0, spread) * one for one in x)) for _ in range(N)]
        sizes.append(math.sqrt(sum(one * one for one in x) / N))
    return sizes


for name, s in [('yours', spread(N)), ('small', 0.12), ('large', 0.22)]:
    for layer, size in enumerate(through(s)):
        print('@line size/' + name, layer, min(size, 8))
```
```python tests
check('with 64 inputs', lambda: round(spread(64), 4), 0.1768)
check('with 8', lambda: spread(8), 0.5)
check('it neither fades nor grows', lambda: 0.1 < through(spread(N))[-1] < 10)
```
```done
This small formula, from 2015, is part of what made very deep networks possible.
```
```python answer
import math
import random

N = 64


def spread(n):
    return math.sqrt(2 / n)


def through(spread, layers=30):
    random.seed(1)
    x = [random.gauss(0, 1) for _ in range(N)]
    sizes = []
    for _ in range(layers):
        x = [max(0, sum(random.gauss(0, spread) * one for one in x)) for _ in range(N)]
        sizes.append(math.sqrt(sum(one * one for one in x) / N))
    return sizes
```

# The blame that fades
Blame is multiplied by each layer's slope on its way back. The steepest slope of the old sigmoid is **0.25**. After ten layers, at best, a millionth is left. The first layers learn nothing.

This **vanishing gradient** held up deep learning for twenty years.

ReLU has a slope of 1 where it is on. Whatever comes through, comes through whole.

**In practice.** This is why the sigmoid is rarely used between the layers of a deep network today, and ReLU and its cousins are. The sigmoid is still used at the very end, where a yes or no is wanted as a chance.

> **Try it.** Write `left(slope, layers)`: how much blame is left. Then: how many layers can tanh stand, at an average slope of 0.6, before less than a thousandth is left?

```python start fades.py
def left(slope, layers):
    return 1.0


for layers in range(0, 21):
    for name, slope in [('sigmoid', 0.25), ('tanh', 0.6), ('relu', 1.0)]:
        print('@line left/' + name, layers, left(slope, layers))

TANH = 0              # layers until less than 0.001 is left
```
```python tests
check('ten layers of sigmoid', lambda: left(0.25, 10), 0.25 ** 10)
check('relu', lambda: left(1.0, 50), 1.0)
check('tanh', lambda: TANH, 14)
```
```done
And where slopes are above 1 it explodes instead. Deep networks walk along a ridge between the two.
```
```python answer
def left(slope, layers):
    return slope ** layers


TANH = 14
```

# A way round
However deep the network, let there be a way on which nothing is lost. A **residual** layer does not give `f(x)`, but **`x + f(x)`**. It only says what should be different.

The slope of `x + f(x)` is `1 + f'(x)`. So even if f has a slope of nearly 0, a 1 is there, and the blame walks through.

Before this, 20 layers were many. A year later there were a thousand. Every large network today is built so.

**In practice.** Language models are built of such blocks: each layer adds what it found to what came through. The same idea lets networks for pictures a hundred layers deep be trained well.

> **Try it.** Write both ways back: `plain` and `residual`, for layers whose own slopes are given.

```python start residual.py
import random

random.seed(2)
SLOPES = [random.uniform(-0.3, 0.5) for _ in range(40)]


def plain(slopes):
    """How much blame reaches the first layer."""
    return 1.0


def residual(slopes):
    return 1.0


for n in range(0, 41):
    print('@line reaches/plain', n, abs(plain(SLOPES[:n])))
    print('@line reaches/residual', n, residual(SLOPES[:n]))
```
```python tests
check('plain', lambda: plain([0.5, 0.2]), 0.1)
check('residual', lambda: residual([0.5, 0.2]), 1.8)
check('no layers', lambda: (plain([]), residual([])), (1.0, 1.0))
check('forty layers', lambda: abs(plain(SLOPES)) < 1e-9 and residual(SLOPES) > 0.1)
```
```done
One plus sign. It may be the most useful plus sign of the century so far.
```
```python answer
import random

random.seed(2)
SLOPES = [random.uniform(-0.3, 0.5) for _ in range(40)]


def plain(slopes):
    out = 1.0
    for one in slopes:
        out *= one
    return out


def residual(slopes):
    out = 1.0
    for one in slopes:
        out *= 1 + one
    return out
```

# A ball that rolls
This valley is a gorge: steep from side to side, and hardly falling along its length. Plain descent bounces between the walls, and creeps along.

Think of a heavy ball instead. It keeps some of its speed. Going to and fro cancels out, and going along adds up. That is **momentum**.

`v = keep · v + slope`, and then `w = w - rate · v`.

**In practice.** Momentum is built into the methods most networks are trained with, and 0.9 is a common value for `keep`. Adam, in the next lesson, has it inside.

> **Try it.** Write `roll`. The chart shows the loss of both. With `keep = 0.9`, how much sooner is it down?

```python start momentum.py
def loss(w):
    return 0.5 * (w[0] ** 2 + 50 * w[1] ** 2)


def slope(w):
    return [w[0], 50 * w[1]]


def walk(rate=0.03, steps=100):
    w, way = [10.0, 1.0], []
    for _ in range(steps):
        w = [a - rate * s for a, s in zip(w, slope(w))]
        way.append(loss(w))
    return way


def roll(rate=0.03, keep=0.9, steps=100):
    w, v, way = [10.0, 1.0], [0.0, 0.0], []
    for _ in range(steps):
        way.append(loss(w))
    return way


for step, (a, b) in enumerate(zip(walk(), roll())):
    print('@line loss/walk', step, a)
    print('@line loss/roll', step, b)
```
```python tests
check('with nothing kept it is plain descent', lambda: all(abs(a - b) < 1e-9 for a, b in zip(roll(keep=0.0), walk())))
check('after a hundred steps it is far ahead', lambda: roll()[-1] < walk()[-1] / 5)
```
```done
It may overshoot and swing back. Still it is down first.
```
```python answer
def loss(w):
    return 0.5 * (w[0] ** 2 + 50 * w[1] ** 2)


def slope(w):
    return [w[0], 50 * w[1]]


def walk(rate=0.03, steps=100):
    w, way = [10.0, 1.0], []
    for _ in range(steps):
        w = [a - rate * s for a, s in zip(w, slope(w))]
        way.append(loss(w))
    return way


def roll(rate=0.03, keep=0.9, steps=100):
    w, v, way = [10.0, 1.0], [0.0, 0.0], []
    for _ in range(steps):
        v = [keep * one + s for one, s in zip(v, slope(w))]
        w = [a - rate * one for a, one in zip(w, v)]
        way.append(loss(w))
    return way
```

# A step of its own for each
Some weights get large slopes, others tiny ones. One learning rate cannot suit both.

**Adam** keeps two running means for each weight: of its slope, `m`, and of its slope squared, `v`. Then it steps by `m / √v`. So every weight takes steps of about the same length, however steep its place is.

The means begin at 0 and are too small at first. That is mended by dividing by `1 - keep^t`, with t the number of the step.

**In practice.** Adam, or a close variant of it, is the usual first choice for training a network, language models among them. Its two `keep`s are 0.9 and 0.999 unless somebody changes them.

> **Try it.** Write the step: correct both means, then `w -= rate * m / (√v + 1e-8)`.

```python start adam.py
import math


def adam(slope, w, rate=0.1, steps=200, a=0.9, b=0.999):
    m, v = [0.0] * len(w), [0.0] * len(w)
    for t in range(1, steps + 1):
        g = slope(w)
        for i in range(len(w)):
            m[i] = a * m[i] + (1 - a) * g[i]
            v[i] = b * v[i] + (1 - b) * g[i] ** 2
            # the two corrected, and the step
        print('@line w/flat', t, w[0])
        print('@line w/steep', t, w[1])
    return w


print(adam(lambda w: [0.01 * (w[0] - 3), 1000 * (w[1] - 3)], [0.0, 0.0]))
```
```python tests
check('the first step is as long as the rate', lambda: [round(one, 4) for one in adam(lambda w: [0.001, -500.0], [1.0, 1.0], steps=1)], [0.9, 1.1])
check('flat and steep arrive together', lambda: [round(one, 1) for one in adam(lambda w: [0.01 * (w[0] - 3), 1000 * (w[1] - 3)], [0.0, 0.0])], [3.0, 3.0])
```
```done
Most of what you have heard of, language models included, was trained with this or a near relative.
```
```python answer
import math


def adam(slope, w, rate=0.1, steps=200, a=0.9, b=0.999):
    m, v = [0.0] * len(w), [0.0] * len(w)
    for t in range(1, steps + 1):
        g = slope(w)
        for i in range(len(w)):
            m[i] = a * m[i] + (1 - a) * g[i]
            v[i] = b * v[i] + (1 - b) * g[i] ** 2
            w[i] -= rate * (m[i] / (1 - a ** t)) / (math.sqrt(v[i] / (1 - b ** t)) + 1e-8)
    return w
```

# How many at a time?
The true slope takes all examples. The slope of a few, a **batch**, is a guess at it, and far cheaper.

How good a guess? Its noise falls with the **square root** of the batch. Four times the examples, half the noise. So from 1 to 64 much is won, and from 10,000 to 40,000 little, at four times the work.

A little noise even helps: it shakes the network out of poor places.

**In practice.** A batch must fit in the memory of the graphics card, and its size is often a power of two such as 32 or 256. Large models are trained on many cards at once, each working on its own part of a batch.

> **Try it.** Write `noise(size)`: the standard deviation of the mean of `size` slopes drawn at random, over 400 tries.

```python start batch.py
import math
import random

random.seed(1)
SLOPES = [random.gauss(2, 5) for _ in range(5000)]


def noise(size, tries=400):
    return 0.0


for size in (1, 2, 4, 8, 16, 32, 64, 128):
    print('@line noise/measured', math.log2(size), noise(size))
    print('@line noise/by-the-rule', math.log2(size), 5 / math.sqrt(size))
```
```python tests
check('of one', lambda: 4.2 < noise(1) < 5.8)
check('of sixteen', lambda: 1.0 < noise(16) < 1.5)
check('of a hundred', lambda: 0.4 < noise(100) < 0.6)
```
```done
That is why a batch is chosen to fill the graphics card, and no larger.
```
```python answer
import math
import random

random.seed(1)
SLOPES = [random.gauss(2, 5) for _ in range(5000)]


def noise(size, tries=400):
    means = [sum(random.choices(SLOPES, k=size)) / size for _ in range(tries)]
    middle = sum(means) / tries
    return math.sqrt(sum((one - middle) ** 2 for one in means) / tries)
```

# Keep every layer in shape
While a network learns, the numbers each layer gets keep moving: larger today, smaller tomorrow. Each layer aims at a target that will not stand still.

**Layer normalisation** brings them back into shape each time: mean 0, spread 1. Then it lets the network stretch and shift them again by two numbers it learns, `scale` and `shift`, in case it wants to.

**In practice.** Layer normalisation, or a simpler form of it, sits in the blocks of language models. Networks for pictures often use a cousin that works across a batch instead.

> **Try it.** Write `norm(x, scale, shift)`. Add a tiny `1e-5` to the variance before the root, so that nothing is divided by 0.

```python start norm.py
import math


def norm(x, scale=1.0, shift=0.0):
    return x


print([round(one, 2) for one in norm([1, 2, 3, 4])])
print([round(one, 2) for one in norm([100, 200, 300, 400])])
```
```python tests
close = lambda a, b: all(abs(x - y) < 1e-3 for x, y in zip(a, b))
check('four numbers', lambda: close(norm([1, 2, 3, 4]), [-1.3416, -0.4472, 0.4472, 1.3416]))
check('a hundred times larger: the same', lambda: close(norm([100, 200, 300, 400]), norm([1, 2, 3, 4])))
check('stretched and shifted', lambda: close(norm([1, 3], 2, 5), [3, 7]))
check('all alike', lambda: norm([5, 5, 5]), [0.0, 0.0, 0.0])
```
```done
It stands twice in every block of a language model.
```
```python answer
import math


def norm(x, scale=1.0, shift=0.0):
    mean = sum(x) / len(x)
    variance = sum((one - mean) ** 2 for one in x) / len(x)
    return [scale * (one - mean) / math.sqrt(variance + 1e-5) + shift for one in x]
```

# Work with half the team away
While learning, switch off each neuron with a chance of one half, others each time. That is **dropout**. Nobody can rely on one particular colleague, so each has to be useful by itself. It overfits less.

In use, everyone is there. Then the sums would be twice as large as in training. So in training, those that stay speak **louder**: divided by the chance to stay.

**In practice.** Libraries switch dropout off when a model is put to use, by a setting for training or not. Forgetting that setting is a common mistake: the model then gives a different answer each time.

> **Try it.** Write `dropout(x, away, training)`. On the whole, the mean must stay the same.

```python start dropout.py
import random


def dropout(x, away, training=True):
    return x


random.seed(1)
print([round(one, 2) for one in dropout([1.0] * 10, 0.5)])
print('mean over many:', sum(sum(dropout([1.0] * 10, 0.3)) for _ in range(5000)) / 50000)
```
```python tests
random.seed(2)
many = dropout([1.0] * 20000, 0.25)
check('a quarter is away', lambda: 0.23 < sum(one == 0 for one in many) / 20000 < 0.27)
check('the others are louder', lambda: sorted({round(one, 4) for one in many}), [0, 1.3333])
check('the mean stays', lambda: 0.97 < sum(many) / 20000 < 1.03)
check('in use nobody is away', lambda: dropout([1.0, 2.0], 0.5, training=False), [1.0, 2.0])
```
```done
It is like training thousands of networks at once, and asking them all.
```
```python answer
import random


def dropout(x, away, training=True):
    if not training:
        return x
    return [0.0 if random.random() < away else one / (1 - away) for one in x]
```
