workspace: nn | Neural networks
project: nn5 | 5 · Memory, and making things up

# A network with a memory
## A note to itself
A sentence comes word by word, and what a word means depends on what came before. So let the network hand **itself** a note each time: its state.

`state = tanh(a · state + b · input)`. The same two numbers, `a` and `b`, at every step, however long the sentence. This is a **recurrent network**.

Unrolled, it is one neuron written out once for each step:

```diagram
across
title: One neuron, unrolled: the same a and b at every step, and each state handed on to the next
x1[Input 1]:::0 -- b --> s1(State 1):::2
x2[Input 2]:::0 -- b --> s2(State 2):::2
x3[Input 3]:::0 -- b --> s3(State 3):::2
s1 -- a --> s2
s2 -- a --> s3
```

A task it can do with one neuron: remember whether there was ever a 1. Once on, it must stay on by itself.

**In practice.** For years recurrent networks were the usual way to handle speech, text and other sequences. Most language models now use another design, the transformer, which looks back at every word instead of carrying one state.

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
check('it remembers for 20 steps, at each of them', lambda: min(run([1] + [0] * 20)) > 0.5)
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

Play it with `a` up to 1 and watch the line after the 1: it always falls below the dashed line in the end, and more slowly the nearer `a` comes to 1. What lies past 1 is yours to measure.

```sim
// A one-neuron memory after a single 1: each step the state is tanh(a · state + b · input). Watch the state after the 1 comes,
// and whether it stays above the dashed line at 0.5 or fades below it. The nearer a comes to 1, the longer the note lasts.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'a', kind: 'number', default: 0.8, range: [0.2, 1, 0.1], says: 'How much of its own state the neuron hands itself' },
          { name: 'b', kind: 'number', default: 2, range: [0.5, 3, 0.5], says: 'How much the input counts' },
        ],
        measures: [{ name: 'state' }],
      },
      init: (params) => ({ a: params.a, b: params.b, t: 0, state: 0, way: [] }),
      step(s) {
        const input = s.t === 2 ? 1 : 0;
        const state = Math.tanh(s.a * s.state + s.b * input);
        return { ...s, t: s.t + 1, state, way: [...s.way, state] };
      },
      measures: (s) => ({ state: s.state }),
    },
    stage: {
      kind: '2d',
      draw(c, s, view) {
        const left = 40, right = view.width - 16, top = 20, floor = view.height - 40;
        const x = (t) => left + ((right - left) * t) / 40;
        const y = (v) => floor - (floor - top) * v;
        c.strokeStyle = view.look.line;
        c.beginPath(); c.moveTo(left, floor); c.lineTo(right, floor); c.moveTo(left, top); c.lineTo(left, floor); c.stroke();
        c.setLineDash([4, 4]);
        c.beginPath(); c.moveTo(left, y(0.5)); c.lineTo(right, y(0.5)); c.stroke();
        c.setLineDash([]);
        c.fillStyle = view.look.tints.orange;
        c.fillRect(x(2) - 3, y(1), 6, floor - y(1));
        c.strokeStyle = view.look.accent;
        c.lineWidth = 2;
        c.beginPath();
        s.way.forEach((v, t) => (t ? c.lineTo(x(t), y(v)) : c.moveTo(x(t), y(v))));
        c.stroke();
        c.lineWidth = 1;
        c.fillStyle = view.look.dim;
        c.font = '12px sans-serif';
        c.fillText('the 1 comes in', x(2) + 6, y(1) + 12);
        c.fillText('0.5', 8, y(0.5) + 4);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`step ${s.t}: the state is ${s.state.toFixed(3)}`, left, view.height - 14);
      },
      says: (s) => `Step ${s.t}: the state is ${s.state.toFixed(3)}.`,
    },
  },
  { title: 'A note that fades', steps: 40, rate: 6, charts: ['state'] },
);
```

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

```diagram
across
title: An autoencoder: eight numbers in, squeezed through three, and eight given back
input[Eight inputs, one of them on]:::0 -- W --> code(A code of three numbers):::3
code -- V --> output[Eight outputs, the input again]:::0
```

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
# The last blame worked out again, from V as it was before that last correction.
led = [sum(e * (row[j] + 0.5 * e * h[j]) for e, row in zip(error, V)) * h[j] * (1 - h[j]) for j in range(3)]
check('each blame is the errors, back through V, times the slope', lambda: all(abs(got - one) <= 1e-6 * abs(one) for got, one in zip(blame, led)))
```
```done
Squeezed through a needle, it had to understand. Round its codes to 0 and 1, though, and there are seven, not eight: two inputs share one, told apart by a number near a half. Pictures are made small this way before others are made from them.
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

```python fails half-the-slope-forgotten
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
        blame = [sum(error[k] * V[k][j] for k in range(8)) * h[j] for j in range(3)]
        for k in range(8):
            V[k] = [w - 0.5 * error[k] * v for w, v in zip(V[k], h + [1])]
        for j in range(3):
            W[j] = [w - 0.5 * blame[j] * v for w, v in zip(W[j], x + [1])]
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

Play the way there first: real ones with noise added, step by step, till the two kinds are one blur. Learning is to walk it back.

```sim
// The way there, which diffusion learns to walk back: real ones near -2 and near 2, with noise added step by step.
// Watch the two heaps, one colour for each kind, spread and melt into one blur,
// and the share still on their own kind's side fall towards a half.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'points', kind: 'number', default: 300, range: [50, 600, 50], says: 'How many real ones' },
          { name: 'most', kind: 'number', default: 5, range: [1, 6, 0.5], says: 'How large the noise grows at the end' },
        ],
        measures: [{ name: 'noise' }, { name: 'own side' }],
      },
      init(params, seed) {
        let random = seed;
        const take = () => {
          const [u, next] = drawn(random);
          random = next;
          return u;
        };
        const gauss = () => Math.sqrt(-2 * Math.log(1 - take())) * Math.cos(2 * Math.PI * take());
        const real = [], push = [];
        for (let i = 0; i < params.points; i += 1) {
          real.push((i % 2 ? 2 : -2) + 0.2 * gauss());
          push.push(gauss());
        }
        return { real, push, most: params.most, t: 0, s: 0 };
      },
      step(state) {
        const t = Math.min(state.t + 1, 30);
        return { ...state, t, s: state.most * (t / 30) ** 2 };
      },
      measures(state) {
        const own = state.real.filter((r, i) => (r + state.s * state.push[i] > 0) === (i % 2 === 1)).length;
        return { noise: state.s, 'own side': own / state.real.length };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const bins = [new Array(48).fill(0), new Array(48).fill(0)];
        state.real.forEach((r, i) => {
          const at = Math.floor((r + state.s * state.push[i] + 8) * 3);
          if (at >= 0 && at < 48) bins[i % 2][at] += 1;
        });
        const top = Math.max(8, ...bins[0].map((n, at) => n + bins[1][at]));
        const wide = (view.width - 32) / 48, floor = view.height - 40;
        for (let at = 0; at < 48; at += 1) {
          const low = ((floor - 20) * bins[0][at]) / top, high = ((floor - 20) * bins[1][at]) / top;
          c.fillStyle = view.look.inks[0];
          c.fillRect(16 + at * wide + 1, floor - low, Math.max(1, wide - 2), low);
          c.fillStyle = view.look.inks[1];
          c.fillRect(16 + at * wide + 1, floor - low - high, Math.max(1, wide - 2), high);
        }
        c.fillStyle = view.look.dim;
        c.font = '12px sans-serif';
        for (const mark of [-6, -4, -2, 0, 2, 4, 6]) c.fillText(String(mark), 16 + (mark + 8) * 3 * wide - 4, floor + 14);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`step ${state.t} of 30: noise of size ${state.s.toFixed(2)}`, 16, view.height - 8);
      },
      says: (state) => `Step ${state.t}: noise of size ${state.s.toFixed(2)}.`,
    },
  },
  { title: 'Noise, step by step', steps: 30, rate: 5, charts: ['own side'] },
);
```

Here the "pictures" are single numbers, near -2 or near 2. `better(x, s)` is the best guess at what x was before noise of size s was added. A trained network would say it.

**In practice.** Many of today's image generators work this way: they start from noise and take many small steps towards a picture. The words a person types steer which way each step goes.

> **Try it.** Write one step, from noise `s` down to `t`: from the guess, go `t / s` of the way to x. With `t` at 0, stay at the guess.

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
    return 0.0  # placeholder: replace this line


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
check('with no noise left it is the guess', lambda: round(step(1.5, 0.5, 0.0), 9), round(better(1.5, 0.5), 9))
check('with a quarter of it left, a quarter of the way from the guess to x', lambda: round(step(1.5, 0.4, 0.1), 9), round(better(1.5, 0.4) + (1.5 - better(1.5, 0.4)) / 4, 9))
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

```python fails straight-to-the-guess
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
    return better(x, s)


def paint(steps=30):
    sizes = [5 * (1 - i / steps) ** 2 for i in range(steps + 1)]
    x = random.gauss(0, 5)
    for s, t in zip(sizes, sizes[1:]):
        x = step(x, s, t)
    return x
```

## How few steps will do?
Thirty steps make a painting slowly. Fewer would be quicker, but each would have to jump further, and the guess it jumps by is surest when the noise is small.

With 10 steps, the noise falls so. See it as a chart: the first jumps are long, and the last short, where the guess is surest.

| Step | Noise left |
|---:|---:|
| 0 | 5.00 |
| 1 | 4.05 |
| 2 | 3.20 |
| 3 | 2.45 |
| 4 | 1.80 |
| 5 | 1.25 |
| 6 | 0.80 |
| 7 | 0.45 |
| 8 | 0.20 |
| 9 | 0.05 |
| 10 | 0.00 |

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
check('no lean is no steering', lambda: [round(steered(x, 1.0, 2.0, 0), 9) for x in (-1.0, 0.3)], [round(better(x, 1.0), 9) for x in (-1.0, 0.3)])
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
```python answer by-shares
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
    sure = [(math.exp(-(x - k) ** 2 / 2 / spread) + 1e-300) * (math.exp(lean) if k == want else 1) for k in KINDS]
    shares = [one / sum(sure) for one in sure]
    return sum(one * (k + OWN ** 2 / spread * (x - k)) for one, k in zip(shares, KINDS))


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
