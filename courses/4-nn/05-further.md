workspace: nn | Neural networks
project: nn5 | 5 · Memory, and making things up

# A network with a memory
A sentence comes word by word, and what a word means depends on what came before. So let the network hand **itself** a note each time: its state.

`state = tanh(a · state + b · input)`. The same three numbers at every step, however long the sentence. This is a **recurrent network**.

A task it can do with one neuron: remember whether there was ever a 1. Once on, it must stay on by itself.

**In practice.** For years recurrent networks were the usual way to handle speech, text and other sequences. Most language models now use another design, but carrying a state from step to step is still in use.

> **Try it.** Find `A` and `B`. The state must stay above 0.5 for 20 steps after a single 1, and at 0 where there was none.

```python start memory.py
import math

A, B = 0.5, 1.0


def run(inputs):
    state, way = 0.0, []
    for x in inputs:
        state = math.tanh(A * state + B * x)
        way.append(state)
    return way


for step, state in enumerate(run([0, 0, 0, 1] + [0] * 20)):
    print('@line state', step, state)
```
```python tests
check('it remembers for 20 steps', lambda: run([1] + [0] * 20)[-1] > 0.5)
check('and imagines nothing', lambda: run([0] * 20)[-1], 0.0)
check('a 1 that comes late', lambda: run([0] * 10 + [1])[-1] > 0.5)
```
```done
With A below 1 every memory fades. Above 1 it holds itself up. LSTMs and later designs learn when to keep and when to let go.
```
```python answer
import math

A, B = 2.0, 2.0


def run(inputs):
    state, way = 0.0, []
    for x in inputs:
        state = math.tanh(A * state + B * x)
        way.append(state)
    return way
```

# Through the eye of a needle
Eight inputs, **three** neurons, eight outputs, and the network has only to give back what it was given. No labels are needed: the input is the answer.

But all has to pass through three numbers. So it must find a short way to say which of the eight it was. This is an **autoencoder**.

- Look at the grid `code` at the end: a row for each input. With three switches you can write eight numbers. It has found, or nearly, **counting in twos**.

**In practice.** Autoencoders are used to make data smaller, and to spot odd inputs: what the network never saw, it gives back badly.

> **Try it.** Write the line for `blame`: the errors of the outputs, sent back through the weights `V`, times the slope of the sigmoid, `h · (1 - h)`.

```python start needle.py
import math
import random

random.seed(5)
sig = lambda z: 1 / (1 + math.exp(-z))
W = [[random.uniform(-1, 1) for _ in range(9)] for _ in range(3)]     # the ninth is the bias
V = [[random.uniform(-1, 1) for _ in range(4)] for _ in range(8)]


def run(x):
    h = [sig(sum(w * v for w, v in zip(row, x + [1]))) for row in W]
    return h, [sig(sum(w * v for w, v in zip(row, h + [1]))) for row in V]


INPUTS = [[int(i == k) for i in range(8)] for k in range(8)]
for step in range(4000):
    for x in INPUTS:
        h, out = run(x)
        error = [o - t for o, t in zip(out, x)]
        blame = [0.0 for j in range(3)]
        for k in range(8):
            V[k] = [w - 0.5 * error[k] * v for w, v in zip(V[k], h + [1])]
        for j in range(3):
            W[j] = [w - 0.5 * blame[j] * v for w, v in zip(W[j], x + [1])]
print('@grid code', [run(x)[0] for x in INPUTS])
print('@grid given-back', [run(x)[1] for x in INPUTS])
```
```python tests
check('all eight come back', lambda: [run(x)[1].index(max(run(x)[1])) for x in INPUTS], list(range(8)))
check('and surely', lambda: min(run(x)[1][k] for k, x in enumerate(INPUTS)) > 0.8)
```
```done
Squeezed through a needle, it had to understand. Pictures are made small this way before others are made from them.
```
```python answer
import math
import random

random.seed(5)
sig = lambda z: 1 / (1 + math.exp(-z))
W = [[random.uniform(-1, 1) for _ in range(9)] for _ in range(3)]
V = [[random.uniform(-1, 1) for _ in range(4)] for _ in range(8)]


def run(x):
    h = [sig(sum(w * v for w, v in zip(row, x + [1]))) for row in W]
    return h, [sig(sum(w * v for w, v in zip(row, h + [1]))) for row in V]


INPUTS = [[int(i == k) for i in range(8)] for k in range(8)]
for step in range(4000):
    for x in INPUTS:
        h, out = run(x)
        error = [o - t for o, t in zip(out, x)]
        blame = [sum(error[k] * V[k][j] for k in range(8)) * h[j] * (1 - h[j]) for j in range(3)]
        for k in range(8):
            V[k] = [w - 0.5 * error[k] * v for w, v in zip(V[k], h + [1])]
        for j in range(3):
            W[j] = [w - 0.5 * blame[j] * v for w, v in zip(W[j], x + [1])]
```

# Out of the noise
How does a computer paint a picture nobody has painted? Take real ones, and add noise step by step, till nothing is left. Then learn to go **back**: given something noisy, which way is it less so?

Begin with pure noise and go that way again and again. This is **diffusion**.

Here the "pictures" are single numbers, near -2 or near 2. `better(x, s)` is the best guess at what x was before noise of size s was added. A trained network would say it.

**In practice.** Many of today's image generators work this way: they start from noise and take many small steps towards a picture. The words a person types steer which way each step goes.

> **Try it.** Write one step: from noise `s` down to `t`, keep `t / s` of the way between the guess and x.

```python start noise.py
import math
import random

random.seed(3)
KINDS = [-2.0, 2.0]
OWN = 0.2                                   # how much real ones differ by themselves


def better(x, s):
    spread = OWN ** 2 + s ** 2
    sure = [math.exp(-(x - k) ** 2 / 2 / spread) + 1e-300 for k in KINDS]
    guess = [k + OWN ** 2 / spread * (x - k) for k in KINDS]
    return sum(a * b for a, b in zip(sure, guess)) / sum(sure)


def step(x, s, t):
    return x


def paint(steps=30):
    sizes = [5 * (1 - i / steps) ** 2 for i in range(steps + 1)]
    x = random.gauss(0, 5)
    for s, t in zip(sizes, sizes[1:]):
        x = step(x, s, t)
    return x


made = [paint() for _ in range(400)]
bars = [sum(-6 + i / 2 <= x < -5.5 + i / 2 for x in made) for i in range(24)]
print('@bars made', bars)
```
```python tests
random.seed(4)
all = [paint() for _ in range(300)]
check('what is made looks real', lambda: sum(min(abs(x - k) for k in KINDS) < 0.8 for x in all) > 285)
check('and is of both kinds', lambda: 90 < sum(x > 0 for x in all) < 210)
check('with no noise left it is the guess', lambda: step(1.5, 0.5, 0.0) == better(1.5, 0.5))
```
```done
From noise to one of two things, and nobody chose which. With a million dots in place of one number, that is a painting.
```
```python answer
import math
import random

random.seed(3)
KINDS = [-2.0, 2.0]
OWN = 0.2


def better(x, s):
    spread = OWN ** 2 + s ** 2
    sure = [math.exp(-(x - k) ** 2 / 2 / spread) + 1e-300 for k in KINDS]
    guess = [k + OWN ** 2 / spread * (x - k) for k in KINDS]
    return sum(a * b for a, b in zip(sure, guess)) / sum(sure)


def step(x, s, t):
    guess = better(x, s)
    return guess + t / s * (x - guess)


def paint(steps=30):
    sizes = [5 * (1 - i / steps) ** 2 for i in range(steps + 1)]
    x = random.gauss(0, 5)
    for s, t in zip(sizes, sizes[1:]):
        x = step(x, s, t)
    return x
```
