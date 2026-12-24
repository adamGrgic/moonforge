workspace: nn | Neural networks
project: nn5 | 5 · Memory, and making things up

# A network with a memory
## A note to itself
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

## How long a note lasts
With `A` below 1 a memory fades, and above some border it holds itself up. Where is that border?

Measure it. After a single 1, count the steps for which the state is still above 0.5. Then try `A` closer and closer to the border, with `B` held at 2.

> **Then.** Write `lasts(a, b)`, at most 100. Then find `HOLDS`, to two decimals: the smallest `A` that keeps the note for all 100 steps.

```python start lasts.py
import math


def run(inputs, a, b):
    state, way = 0.0, []
    for x in inputs:
        state = math.tanh(a * state + b * x)
        way.append(state)
    return way


def lasts(a, b, most=100):
    """How many steps after a single 1 the state stays above 0.5."""
    return 0


for a in (0.5, 0.9, 1.0, 1.05, 1.2, 2.0):
    print('A =', a, '  it lasts', lasts(a, 2.0), 'steps')
HOLDS = None
```
```python tests
check('it fades at once', lambda: lasts(0.5, 2.0), 0)
check('a few steps', lambda: (lasts(1.0, 2.0), lasts(1.05, 2.0)), (4, 6))
check('a 1 too weak to count', lambda: lasts(1.0, 0.5), 0)
check('held for good', lambda: lasts(2.0, 2.0), 100)
check('the border', lambda: HOLDS, 1.1)
```
```done
Just below 1.1 it lasts a dozen steps, and just above it for ever. Near a border like this a network learns badly: a little change in one weight makes all the difference.
```
```python answer
import math


def run(inputs, a, b):
    state, way = 0.0, []
    for x in inputs:
        state = math.tanh(a * state + b * x)
        way.append(state)
    return way


def lasts(a, b, most=100):
    count = 0
    for state in run([1] + [0] * most, a, b)[1:]:
        if state <= 0.5:
            break
        count += 1
    return count


HOLDS = 1.1
```

## Forget when told
A note that holds itself up never lets go. To be useful it must also forget, when the input says so.

Give each step a second input, `r`, a **gate**. When `r` is 0 all goes on as before. When it is 1, what the state remembered must count for nothing, so that the state falls back to 0 and stays there.

> **Then.** Change the line of `state` so that the gate works, with `A` and `B` as they are.

```python start gate.py
import math

A, B = 2.0, 2.0


def run(steps):
    """Each step is a pair: an input x, and a gate r that says forget."""
    state, way = 0.0, []
    for x, r in steps:
        state = math.tanh(A * state + B * x)
        way.append(state)
    return way


steps = [(0, 0)] * 3 + [(1, 0)] + [(0, 0)] * 10 + [(0, 1)] + [(0, 0)] * 10
for step, state in enumerate(run(steps)):
    print('@line state', step, state)
```
```python tests
on = [(1, 0)] + [(0, 0)] * 10
check('it still remembers', lambda: run(on)[-1] > 0.5)
check('it forgets when told', lambda: run(on + [(0, 1)])[-1] < 0.1)
check('and stays forgotten', lambda: run(on + [(0, 1)] + [(0, 0)] * 10)[-1] < 0.1)
check('it can remember again', lambda: run(on + [(0, 1)] + [(0, 0)] * 3 + [(1, 0)] + [(0, 0)] * 5)[-1] > 0.5)
check('a gate with nothing to forget', lambda: run([(0, 1)] * 5)[-1], 0.0)
```
```done
The gate multiplies the note, or cuts it. An LSTM has such gates and learns them: each is a number between 0 and 1, worked out from the input, saying how much of the note to keep.
```
```python answer
import math

A, B = 2.0, 2.0


def run(steps):
    state, way = 0.0, []
    for x, r in steps:
        state = math.tanh(A * state * (1 - r) + B * x)
        way.append(state)
    return way
```

# Through the eye of a needle
## Squeeze it through three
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

## Is it counting in twos?
Look again at the codes the first step drew. If the network counts in twos, each of its three numbers is on or off, and the eight inputs have eight different codes.

Hold it to that. Round each number of each code to 0 or 1, and count how many different codes there are.

> **Then.** Write `rounded()`, the eight codes rounded, and set `DIFFERENT` to how many of them differ. Guess before you count.

```python start codes.py on
def rounded():
    return []


DIFFERENT = None
for x in INPUTS:
    print(x.index(1), [round(one, 2) for one in run(x)[0]], '->', rounded())
```
```python tests
check('the codes, rounded', lambda: rounded(), [tuple(round(one) for one in run(x)[0]) for x in INPUTS])
check('how many differ', lambda: DIFFERENT, 7)
```
```done
Seven: two inputs round to the same code, and the network tells them apart by a number near a half. It found a way of its own, nearly counting in twos, but with a third level between on and off.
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


def rounded():
    return [tuple(round(one) for one in run(x)[0]) for x in INPUTS]


DIFFERENT = len(set(rounded()))
```

## Something it never saw
What the network learned, it gives back well. What it never saw, it must squeeze into a code made for other things, and it gives it back badly. So how badly it gives something back says how strange it is.

Measure it as the sum of squared differences between the input and what came back. Then choose a `LIMIT`: above it, the input is odd.

> **Then.** Write `odd(x)`, and set `LIMIT` so that none of the eight is flagged and the three strange ones are. Will an input of all 0s be flagged? Write your guess in `EMPTY`.

```python start strange.py on
def odd(x):
    return 0.0


LIMIT = 0.0
EMPTY = None            # True or False: is an input of all 0s flagged?
flagged = lambda x: odd(x) > LIMIT

STRANGE = [[1, 1, 0, 0, 0, 0, 0, 0], [0, 0, 0, 1, 0, 0, 1, 0], [1] * 8]
print('its own:', [round(odd(x), 4) for x in INPUTS])
print('strange:', [round(odd(x), 4) for x in STRANGE])
```
```python tests
check('how badly', lambda: round(odd([1] * 8), 2), round(sum((o - 1) ** 2 for o in run([1] * 8)[1]), 2))
check('none of its own is flagged', lambda: [flagged(x) for x in INPUTS], [False] * 8)
check('each strange one is', lambda: [flagged(x) for x in STRANGE], [True] * 3)
check('the empty one', lambda: EMPTY, flagged([0] * 8))
```
```done
All 0s came back almost exactly: it is close to what was seen, so it is not flagged. Such a check finds only what does not fit the code. Machines in factories and payments are watched this way.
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


def rounded():
    return [tuple(round(one) for one in run(x)[0]) for x in INPUTS]


DIFFERENT = len(set(rounded()))


def odd(x):
    return sum((o - t) ** 2 for o, t in zip(run(x)[1], x))


LIMIT = 0.5
EMPTY = False
flagged = lambda x: odd(x) > LIMIT

STRANGE = [[1, 1, 0, 0, 0, 0, 0, 0], [0, 0, 0, 1, 0, 0, 1, 0], [1] * 8]
```

# Out of the noise
## Noise, and the way back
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

## How few steps will do?
Thirty steps make a painting slowly. Fewer would be quicker, but each would have to jump further, and the guess it jumps by is surest when the noise is small.

Real ones lie about 0.2 from their kind, as `OWN` says. So measure how far what is made lies from its nearest kind: the root of the mean of the squared distances. Made well, that is about 0.2.

> **Then.** Write `spread(made)`, and set `FEWEST` to the fewest steps of the list whose spread is within 0.01 of `OWN`.

```python start fewer.py
import math
import random

KINDS = [-2.0, 2.0]
OWN = 0.2


def better(x, s):
    spread = OWN ** 2 + s ** 2
    sure = [math.exp(-(x - k) ** 2 / 2 / spread) + 1e-300 for k in KINDS]
    guess = [k + OWN ** 2 / spread * (x - k) for k in KINDS]
    return sum(a * b for a, b in zip(sure, guess)) / sum(sure)


def paint(steps):
    sizes = [5 * (1 - i / steps) ** 2 for i in range(steps + 1)]
    x = random.gauss(0, 5)
    for s, t in zip(sizes, sizes[1:]):
        guess = better(x, s)
        x = guess + t / s * (x - guess)
    return x


def spread(made):
    return 0.0


TRIED = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30]
for n in TRIED:
    random.seed(4)
    made = [paint(n) for _ in range(300)]
    print('@line spread/made', n, spread(made))
    print('@line spread/real-ones', n, OWN)
FEWEST = None
```
```python tests
check('the spread of three', lambda: round(spread([2.1, -1.9, 1.8]), 6), 0.141421)
check('one on its kind', lambda: spread([-2.0]), 0.0)
check('the fewest that will do', lambda: FEWEST, 10)
```
```done
Ten steps were enough, and two made a smear. Image makers are measured the same way, and much work goes into making fewer steps paint as well.
```
```python answer
import math
import random

KINDS = [-2.0, 2.0]
OWN = 0.2


def better(x, s):
    spread = OWN ** 2 + s ** 2
    sure = [math.exp(-(x - k) ** 2 / 2 / spread) + 1e-300 for k in KINDS]
    guess = [k + OWN ** 2 / spread * (x - k) for k in KINDS]
    return sum(a * b for a, b in zip(sure, guess)) / sum(sure)


def paint(steps):
    sizes = [5 * (1 - i / steps) ** 2 for i in range(steps + 1)]
    x = random.gauss(0, 5)
    for s, t in zip(sizes, sizes[1:]):
        guess = better(x, s)
        x = guess + t / s * (x - guess)
    return x


def spread(made):
    return math.sqrt(sum(min(abs(x - k) for k in KINDS) ** 2 for x in made) / len(made))


FEWEST = 10
```

## Ask for one kind
So far nobody chose what was painted. To steer it, lean every guess towards the kind that was asked for.

`better` weighs each kind by how sure it is that `x` came from there. Make the kind asked for weigh more: multiply its sureness by `e` to the power `lean`. A lean of 0 is no steering at all.

> **Then.** Write `steered(x, s, want, lean)`, and set `LEAN` to the smallest whole lean that makes at least 95 in a hundred of the kind asked for, either kind.

```python start steer.py
import math
import random

KINDS = [-2.0, 2.0]
OWN = 0.2


def better(x, s):
    spread = OWN ** 2 + s ** 2
    sure = [math.exp(-(x - k) ** 2 / 2 / spread) + 1e-300 for k in KINDS]
    guess = [k + OWN ** 2 / spread * (x - k) for k in KINDS]
    return sum(a * b for a, b in zip(sure, guess)) / sum(sure)


def steered(x, s, want, lean):
    return better(x, s)


def paint(want, lean, steps=30):
    sizes = [5 * (1 - i / steps) ** 2 for i in range(steps + 1)]
    x = random.gauss(0, 5)
    for s, t in zip(sizes, sizes[1:]):
        guess = steered(x, s, want, lean)
        x = guess + t / s * (x - guess)
    return x


def share(want, lean):
    random.seed(4)
    made = [paint(want, lean) for _ in range(300)]
    return sum(min(KINDS, key=lambda k: abs(x - k)) == want for x in made) / len(made)


for lean in range(0, 9):
    print('@line kind-asked-for/2', lean, share(2.0, lean))
    print('@line kind-asked-for/-2', lean, share(-2.0, lean))
LEAN = None
```
```python tests
check('no lean is no steering', lambda: [steered(x, 1.0, 2.0, 0) for x in (-1.0, 0.3)], [better(x, 1.0) for x in (-1.0, 0.3)])
check('it leans the way asked', lambda: steered(0.0, 1.0, 2.0, 1) > 0 > steered(0.0, 1.0, -2.0, 1))
check('enough of either kind', lambda: LEAN is not None and min(share(2.0, LEAN), share(-2.0, LEAN)) >= 0.95)
check('and no more lean than that', lambda: min(share(2.0, LEAN - 1), share(-2.0, LEAN - 1)) < 0.95)
```
```done
With a lean of 5, nearly all are of the kind asked for, and each still looks real. When a person types what they want, a network says which way that leans every step.
```
```python answer
import math
import random

KINDS = [-2.0, 2.0]
OWN = 0.2


def better(x, s):
    spread = OWN ** 2 + s ** 2
    sure = [math.exp(-(x - k) ** 2 / 2 / spread) + 1e-300 for k in KINDS]
    guess = [k + OWN ** 2 / spread * (x - k) for k in KINDS]
    return sum(a * b for a, b in zip(sure, guess)) / sum(sure)


def steered(x, s, want, lean):
    spread = OWN ** 2 + s ** 2
    sure = [math.exp(-(x - k) ** 2 / 2 / spread) + 1e-300 for k in KINDS]
    sure = [one * math.exp(lean) if k == want else one for one, k in zip(sure, KINDS)]
    guess = [k + OWN ** 2 / spread * (x - k) for k in KINDS]
    return sum(a * b for a, b in zip(sure, guess)) / sum(sure)


def paint(want, lean, steps=30):
    sizes = [5 * (1 - i / steps) ** 2 for i in range(steps + 1)]
    x = random.gauss(0, 5)
    for s, t in zip(sizes, sizes[1:]):
        guess = steered(x, s, want, lean)
        x = guess + t / s * (x - guess)
    return x


def share(want, lean):
    random.seed(4)
    made = [paint(want, lean) for _ in range(300)]
    return sum(min(KINDS, key=lambda k: abs(x - k)) == want for x in made) / len(made)


LEAN = 5
```
