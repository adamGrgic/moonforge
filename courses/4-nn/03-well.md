workspace: nn | Neural networks
project: nn3 | 3 · Making it learn well

# Where to begin
## Random, but how large?
If all weights begin alike, all neurons of a layer do the same, get the same blame, and stay the same for ever. So they begin at random. But **how large**?

Send numbers through 30 layers. Weights a little too small, and everything fades to nothing. A little too large, and it grows without end. Either way the blame that comes back is of no use.

Play it below, and turn the **gain**, a number that every weight is multiplied by: a little under 1, and the bars sink; a little over, and they climb off the top.

```sim
// A signal passed through layers of ReLU, one layer each step: the bars are its size after each layer, drawn on a scale of powers of ten.
// Watch a gain below 1 fade towards nothing and one above 1 grow without end. Near 1 it wanders, by chance, but stays near the line.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'gain', kind: 'number', default: 0.8, range: [0.5, 1.5, 0.05], says: 'The spread of the weights, as a share of √(2/n)' },
          { name: 'width', kind: 'number', default: 64, range: [16, 128, 16], says: 'How many neurons each layer has' },
        ],
        measures: [{ name: 'size' }],
      },
      init(params, seed) {
        let random = seed;
        const gauss = () => {
          const [u, a] = drawn(random);
          const [v, b] = drawn(a);
          random = b;
          return Math.sqrt(-2 * Math.log(1 - u)) * Math.cos(2 * Math.PI * v);
        };
        const x = Array.from({ length: params.width }, gauss);
        const size = Math.sqrt(x.reduce((all, one) => all + one * one, 0) / x.length);
        return { x, random, gain: params.gain, sizes: [size], layer: 0 };
      },
      step(state) {
        if (state.layer >= 30) return state;
        let random = state.random;
        const gauss = () => {
          const [u, a] = drawn(random);
          const [v, b] = drawn(a);
          random = b;
          return Math.sqrt(-2 * Math.log(1 - u)) * Math.cos(2 * Math.PI * v);
        };
        const n = state.x.length;
        const spread = state.gain * Math.sqrt(2 / n);
        const x = state.x.map(() => Math.max(0, state.x.reduce((all, one) => all + gauss() * spread * one, 0)));
        const size = Math.sqrt(x.reduce((all, one) => all + one * one, 0) / n);
        return { ...state, x, random, sizes: [...state.sizes, size], layer: state.layer + 1 };
      },
      measures: (state) => ({ size: Math.min(1e6, state.sizes.at(-1)) }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const floor = view.height - 36 - foot;
        const tall = floor - 16;
        const wide = (view.width - 24) / 31;
        const at = (size) => floor - ((Math.max(-3, Math.min(3, Math.log10(Math.max(size, 1e-9)))) + 3) / 6) * tall;
        c.strokeStyle = view.look.line;
        c.beginPath();
        c.moveTo(12, at(1));
        c.lineTo(view.width - 12, at(1));
        c.stroke();
        state.sizes.forEach((size, layer) => {
          c.fillStyle = size > 2 ? view.look.tints.orange : size < 0.5 ? view.look.tints.blue : view.look.accent;
          const top = at(size);
          c.fillRect(12 + layer * wide + 1, Math.min(top, at(1)), Math.max(1, wide - 2), Math.max(1, Math.abs(at(1) - top)));
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = `After ${state.layer} layers: size ${state.sizes.at(-1).toPrecision(3)}.\nThe line is a size of 1.`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 12 - foot + 17 * at));
      },
      says: (state) => `After ${state.layer} layers the size is ${state.sizes.at(-1).toPrecision(3)}.`,
    },
  },
  { title: 'Through thirty layers', steps: 30, rate: 4, charts: ['size'] },
);
```

Each neuron adds up `n` inputs. To keep the size as it is, the weights should have a spread of **√(2/n)** where ReLU is used, since ReLU throws half away.

**In practice.** Libraries begin each layer's weights at random, with a spread worked out from the layer's size. Without that care, a deep network may not learn at all.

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

## Why not all alike?
Here is the network of XOR again, with two **hidden** neurons, as those in the middle are called, begun with every weight at 0.5. Both hidden neurons see the same inputs with the same weights, so they say the same, and are blamed the same.

Before you run it, decide: after 2,000 rounds of learning, are the two hidden neurons still alike? Write it in `SAME`.

> **Then.** Run it, and look at what it says. Then write `begin(seed)`, which begins every weight at random from `random.Random(seed)`, so that the two neurons can grow apart.

```python start alike.py
import math
import random

XOR = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)]


def alike():
    """The hidden weights W and biases b, then the output's weights V and bias c."""
    return [[0.5, 0.5], [0.5, 0.5]], [0.5, 0.5], [0.5, 0.5], 0.0


def begin(seed):
    return alike()


def train(W, b, V, c, rounds=2000, rate=0.5):
    for _ in range(rounds):
        for x, y in XOR:
            h = [math.tanh(sum(w * v for w, v in zip(row, x)) + bb) for row, bb in zip(W, b)]
            e = sum(v * one for v, one in zip(V, h)) + c - y
            for j in range(2):
                blame = e * V[j] * (1 - h[j] ** 2)
                V[j] -= rate * e * h[j]
                W[j] = [w - rate * blame * v for w, v in zip(W[j], x)]
                b[j] -= rate * blame
            c -= rate * e
    return W, b, V, c


def said(W, b, V, c):
    out = []
    for x, _ in XOR:
        h = [math.tanh(sum(w * v for w, v in zip(row, x)) + bb) for row, bb in zip(W, b)]
        out.append(round(sum(v * one for v, one in zip(V, h)) + c, 2))
    return out


SAME = None        # True or False: decide before you run it

W, b, V, c = train(*begin(0))
print('the two hidden neurons:', W[0], W[1])
print('for 00, 01, 10 and 11 it says', said(W, b, V, c), 'and should say [0, 1, 1, 0]')
```
```python tests
check('begun alike, they stay alike', lambda: SAME, True)
check('the two neurons begin apart', lambda: begin(1)[0][0] != begin(1)[0][1])
check('the same seed, the same beginning', lambda: begin(4) == begin(4))
check('another seed, another beginning', lambda: begin(4) != begin(5))
check('after learning they are still apart', lambda: (lambda W: W[0] != W[1])(train(*begin(3))[0]))
check('every weight begins at random, the two of the output too', lambda: begin(1)[2][0] != begin(1)[2][1])
```
```done
Begun alike, two neurons are one neuron written twice, and one neuron cannot draw XOR. Random beginnings break the tie. Now and then a beginning is unlucky and it still does not learn: another seed mends that.
```
```python answer
import math
import random

XOR = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)]


def alike():
    return [[0.5, 0.5], [0.5, 0.5]], [0.5, 0.5], [0.5, 0.5], 0.0


def begin(seed):
    r = random.Random(seed)
    return [[r.gauss(0, 1) for _ in range(2)] for _ in range(2)], [r.gauss(0, 1) for _ in range(2)], [r.gauss(0, 1) for _ in range(2)], 0.0


def train(W, b, V, c, rounds=2000, rate=0.5):
    for _ in range(rounds):
        for x, y in XOR:
            h = [math.tanh(sum(w * v for w, v in zip(row, x)) + bb) for row, bb in zip(W, b)]
            e = sum(v * one for v, one in zip(V, h)) + c - y
            for j in range(2):
                blame = e * V[j] * (1 - h[j] ** 2)
                V[j] -= rate * e * h[j]
                W[j] = [w - rate * blame * v for w, v in zip(W[j], x)]
                b[j] -= rate * blame
            c -= rate * e
    return W, b, V, c


def said(W, b, V, c):
    out = []
    for x, _ in XOR:
        h = [math.tanh(sum(w * v for w, v in zip(row, x)) + bb) for row, bb in zip(W, b)]
        out.append(round(sum(v * one for v, one in zip(V, h)) + c, 2))
    return out


SAME = True
```

# The blame that fades
## Multiplied on the way back
Blame is multiplied by each layer's slope on its way back. The steepest slope of the old sigmoid is **0.25**. After ten layers, at best, a millionth is left. The first layers learn nothing.

See the table as a chart: what is left after each layer, at three slopes.

| Layers | Sigmoid at best, 0.25 | A slope of 0.5 | ReLU where on, 1 |
|---:|---:|---:|---:|
| 0 | 1 | 1 | 1 |
| 1 | 0.25 | 0.5 | 1 |
| 2 | 0.0625 | 0.25 | 1 |
| 3 | 0.015625 | 0.125 | 1 |
| 4 | 0.0039062 | 0.0625 | 1 |
| 5 | 0.0009766 | 0.03125 | 1 |
| 6 | 0.0002441 | 0.015625 | 1 |
| 7 | 0.000061 | 0.0078125 | 1 |
| 8 | 0.0000153 | 0.0039062 | 1 |
| 9 | 0.0000038 | 0.0019531 | 1 |
| 10 | 0.000001 | 0.0009766 | 1 |

This **vanishing gradient** held up deep learning for twenty years.

ReLU has a slope of 1 where it is on. The bend takes nothing from what comes through; the weights still multiply it.

**In practice.** This is why the sigmoid is rarely used between the layers of a deep network today, and ReLU and its cousins are. The sigmoid is still used at the very end, where a yes or no is wanted as a chance.

> **Try it.** Write `left(slope, layers)`: how much blame is left. Then: after how many layers of tanh, at an average slope of 0.6, is less than a thousandth left? Write that in `TANH`.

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

## Blame that grows
The other side of the ridge: layers whose slopes are above 1. Thirty layers that each give 1.5 multiply the blame by nearly 200,000, and one step against it throws the weights far away.

The usual mend is plain. Measure the length of the whole slope, the root of the sum of its squares. If it is longer than some limit, shrink it to that length, keeping its direction. This is **clipping**.

![Clipping: a slope no longer than most is kept as it is; one beyond it is shrunk to most, the same way](figures/nn3-clip.svg)

> **Then.** Write `clip(g, most)`: the slope `g` as it is if it is no longer than `most`, and else shrunk to that length.

```python start clip.py on
import math


def clip(g, most):
    return [0, 0]  # placeholder: replace this line


blame = [left(1.5, 30) * one for one in (0.6, -0.8)]
print('after 30 layers of 1.5:', blame)
print('clipped to 1:', clip(blame, 1.0))
```
```python tests
check('too long, so shrunk', lambda: [round(one, 6) for one in clip([3.0, 4.0], 1.0)], [0.6, 0.8])
check('short enough, so left alone', lambda: clip([0.3, 0.4], 1.0), [0.3, 0.4])
check('nothing at all', lambda: clip([0.0, 0.0], 1.0), [0.0, 0.0])
wild = [left(1.5, 30) * 0.6, left(1.5, 30) * -0.8]
check('its length is the limit', lambda: round(math.sqrt(sum(one * one for one in clip(wild, 2.0))), 6), 2.0)
check('its direction is kept', lambda: [round(one, 6) for one in clip(wild, 1.0)], [0.6, -0.8])
```
```done
Clipping does not cure a network whose blame explodes. It only keeps one wild step from undoing all that was learned, and that is often enough.
```
```python answer
import math


def left(slope, layers):
    return slope ** layers


TANH = 14


def clip(g, most):
    length = math.sqrt(sum(one * one for one in g))
    if length <= most:
        return g
    return [one * most / length for one in g]
```

# A way round
## Add what came in
However deep the network, let there be a way on which nothing is lost. A **residual** layer does not give `f(x)`, but **`x + f(x)`**. It only says what should be different.

```diagram
across
title: A residual layer: what came in goes round the layer and is added to what the layer found
x[x]:::0 --> f[The layer, f]:::1
f -- what it found --> add(Add the two):::2
x -- the way round --> add
add --> out[x + f(x)]:::3
```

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

## A layer that does nothing
Sometimes the best a layer can do is pass on what it was given. Here are two stacks of 20 layers, each layer `max(0, w · x)`. One is plain, and the other adds what came in.

To give back its input, each stack needs a different `w`. Find both by thinking, not by trying.

Networks begin with small weights, near 0. Which stack is then nearer to passing its input on?

> **Then.** Set `PLAIN_W` and `RESIDUAL_W`. Write `off(stack, w)`: work out for each input in `XS` how far the stack's answer is from it, and give the largest of these distances. Then say which is `NEARER` when begun at 0.001.

```python start identity.py
def plain(x, w, layers=20):
    for _ in range(layers):
        x = max(0.0, w * x)
    return x


def residual(x, w, layers=20):
    for _ in range(layers):
        x = x + max(0.0, w * x)
    return x


XS = [0.5, 1.0, 2.0, 7.0]
PLAIN_W = None
RESIDUAL_W = None
NEARER = None          # 'plain' or 'residual'


def off(stack, w):
    return 0.0


print('begun at 0.001:  plain is off by', off(plain, 0.001), '  residual by', off(residual, 0.001))
```
```python tests
check('the plain stack gives its input back', lambda: [plain(x, PLAIN_W) for x in XS], XS)
check('so does the residual one', lambda: [residual(x, RESIDUAL_W) for x in XS], XS)
check('how far off, plain', lambda: round(off(plain, 0.001), 4), 7.0)
check('how far off, residual', lambda: round(off(residual, 0.001), 4), 0.1413)
check('the nearer', lambda: NEARER, 'residual')
```
```done
A plain layer must learn a weight of exactly 1 to pass things on, and twenty of them must all learn it. A residual layer passes things on with all its weights at 0, and it begins near there. It learns only what to add.
```
```python answer
def plain(x, w, layers=20):
    for _ in range(layers):
        x = max(0.0, w * x)
    return x


def residual(x, w, layers=20):
    for _ in range(layers):
        x = x + max(0.0, w * x)
    return x


XS = [0.5, 1.0, 2.0, 7.0]
PLAIN_W = 1.0
RESIDUAL_W = 0.0
NEARER = 'residual'


def off(stack, w):
    return max(abs(stack(x, w) - x) for x in XS)
```

# A ball that rolls
## Speed that is kept
This valley is a gorge: steep from side to side, and hardly falling along its length. Plain descent bounces between the walls, and creeps along.

Think of a heavy ball instead. It keeps some of its speed. Going to and fro cancels out, and going along adds up. That is **momentum**.

`v = keep · v + slope`, and then `w = w - rate · v`.

Play the two balls below. The grey one only follows the slope; the bright one keeps some of its speed.

```sim
// Two balls in a gorge, steep from side to side and nearly flat along it. The grey one only follows the slope; the bright one keeps some of its speed.
// Watch the grey one bounce between the walls and creep, while the kept speed of the other cancels across the gorge and adds up along it.
const loss = ([x, y], steep) => 0.5 * (x * x + steep * y * y);
const told = (state) => `Step ${state.at}: the plain ball's loss is ${loss(state.plain.at(-1), state.steep).toPrecision(2)}, the rolling one's ${loss(state.rolling.at(-1), state.steep).toPrecision(2)}.`;

simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'keep', kind: 'number', default: 0.4, range: [0, 0.5, 0.05], says: 'The share of its speed the bright ball keeps each step' },
          { name: 'steep', kind: 'number', default: 55, range: [40, 60, 5], says: 'How steep the walls are, against the floor along the gorge' },
        ],
        measures: [{ name: 'plain' }, { name: 'rolling' }],
      },
      init: (params) => ({ keep: params.keep, steep: params.steep, plain: [[10, 1]], rolling: [[10, 1]], v: [0, 0], at: 0 }),
      step(state) {
        if (state.at >= 120) return state;
        const rate = 0.03;
        const slope = ([x, y]) => [x, state.steep * y];
        const [px, py] = state.plain.at(-1);
        const [gx, gy] = slope([px, py]);
        const [rx, ry] = state.rolling.at(-1);
        const [hx, hy] = slope([rx, ry]);
        const v = [state.keep * state.v[0] + hx, state.keep * state.v[1] + hy];
        return {
          ...state,
          plain: [...state.plain, [px - rate * gx, py - rate * gy]],
          rolling: [...state.rolling, [rx - rate * v[0], ry - rate * v[1]]],
          v,
          at: state.at + 1,
        };
      },
      measures: (state) => ({ plain: loss(state.plain.at(-1), state.steep), rolling: loss(state.rolling.at(-1), state.steep) }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const left = 24;
        const wide = view.width - 48;
        const middle = (view.height - 46) / 2;
        const high = middle - 16;
        const to = ([x, y]) => [left + ((11 - x) / 12) * wide, middle - (y / 1.3) * high];
        c.strokeStyle = view.look.line;
        for (const level of [0.5, 2, 8, 32]) {
          c.beginPath();
          for (let t = 0; t <= 64; t += 1) {
            const a = (t / 64) * 2 * Math.PI;
            const [sx, sy] = to([Math.sqrt(2 * level) * Math.cos(a), Math.sqrt((2 * level) / state.steep) * Math.sin(a)]);
            if (t === 0) c.moveTo(sx, sy);
            else c.lineTo(sx, sy);
          }
          c.stroke();
        }
        const path = (way, colour) => {
          c.strokeStyle = colour;
          c.beginPath();
          way.forEach((one, at) => {
            const [sx, sy] = to(one);
            if (at === 0) c.moveTo(sx, sy);
            else c.lineTo(sx, sy);
          });
          c.stroke();
          const [sx, sy] = to(way.at(-1));
          c.fillStyle = colour;
          c.fillRect(sx - 4, sy - 4, 8, 8);
        };
        path(state.plain, view.look.dim);
        path(state.rolling, view.look.accent);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        told(state).split(', ').forEach((part, at) => c.fillText(at ? part : `${part},`, 12, view.height - 27 + 17 * at));
      },
      says: told,
    },
  },
  { title: 'A ball that keeps its speed', steps: 120, rate: 10, charts: ['plain', 'rolling'] },
);
```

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
check('its loss after two steps, worked out by hand', lambda: round(roll(steps=2)[-1], 4), 72.0107)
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

```python fails a-mean-of-the-slopes-and-not-a-speed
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
        v = [keep * one + (1 - keep) * s for one, s in zip(v, slope(w))]
        w = [a - rate * one for a, one in zip(w, v)]
        way.append(loss(w))
    return way
```

## How much to keep?
If keeping some speed helps, keeping nearly all of it should help more. Should it?

The chart draws the loss of four balls on the same gorge, each keeping a different share of its speed: 0.5, 0.8, 0.9 and 0.99. It is drawn in powers of ten: each line lower on the chart is a loss ten times smaller.

> **Then.** Before you run it, write in `GUESS` which ends lowest after 100 steps. Then write `best_keep(keeps)`, which finds that one for any list of them.

```python start keep.py on
import math

KEEPS = [0.5, 0.8, 0.9, 0.99]
GUESS = None


def best_keep(keeps):
    return keeps[0]


for keep in KEEPS:
    for step, one in enumerate(roll(keep=keep)):
        print(f'@line loss/keep-{keep}', step, math.log10(one))
print('the lowest:', best_keep(KEEPS))
```
```python tests
check('of the four', lambda: best_keep(KEEPS), 0.8)
check('of another list', lambda: best_keep([0.99, 0.0, 0.95]), 0.0)
check('your guess', lambda: GUESS, 0.8)
```
```done
At 0.99 the ball keeps so much speed that it swings from wall to wall for a long time. Too little keeps nothing, too much never settles, and 0.9 is common because it is rarely far from the best.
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


KEEPS = [0.5, 0.8, 0.9, 0.99]
GUESS = 0.8


def best_keep(keeps):
    return min(keeps, key=lambda keep: roll(keep=keep)[-1])
```

# A step of its own for each
## Two means for each weight
Some weights get large slopes, others tiny ones. One learning rate cannot suit both.

**Adam** keeps two running means for each weight: of its slope, `m`, and of its slope squared, `v` (no speed here). Each keeps a share of itself, `a` or `b`, and takes the rest from what is new. Then it steps by `m / √v`. So every weight takes steps of about the same length, however steep its place is.

```diagram
across
title: One step of Adam, for one weight: two running means of its slope, and a step by their ratio
g[Its slope, g]:::0 --> m[m, the mean of g]:::1
g --> v[v, the mean of g squared]:::2
m --> step(Step by m over the root of v):::3
v --> step
step --> w[The weight]:::4
```

Begun at 0, the means are too small at first. That is mended for the step alone: use `m / (1 - a^t)` and `v / (1 - b^t)`, with t the number of the step, and leave `m` and `v` themselves to run on.

**In practice.** Adam, or a close variant of it, is the usual first choice for training a network, language models among them. Its `a` and `b` are 0.9 and 0.999 unless somebody changes them.

> **Try it.** Write the step: correct both means, then `w -= rate * m / (√v + 1e-8)` with the corrected two.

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
check('where the slope never changes, five steps are five rates long', lambda: [round(one, 4) for one in adam(lambda w: [2.0, -300.0], [1.0, 1.0], steps=5)], [0.5, 1.5])
check('flat and steep arrive together', lambda: [round(one, 1) for one in adam(lambda w: [0.01 * (w[0] - 3), 1000 * (w[1] - 3)], [0.0, 0.0])], [3.0, 3.0])
check('the 1e-8 is added below the line: where the slope is 1e-8 too, the first step is half a rate', lambda: [round(one, 4) for one in adam(lambda w: [1e-8, 1e-8], [1.0, 1.0], steps=1)], [0.95, 0.95])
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

```python answer the-picture-left-in
import math


def adam(slope, w, rate=0.1, steps=200, a=0.9, b=0.999):
    m, v = [0.0] * len(w), [0.0] * len(w)
    for t in range(1, steps + 1):
        g = slope(w)
        for i in range(len(w)):
            m[i] = a * m[i] + (1 - a) * g[i]
            v[i] = b * v[i] + (1 - b) * g[i] ** 2
            w[i] -= rate * (m[i] / (1 - a ** t)) / (math.sqrt(v[i] / (1 - b ** t)) + 1e-8)
        print('@line w/flat', t, w[0])
        print('@line w/steep', t, w[1])
    return w
```
```python fails corrected-as-if-each-step-were-the-first
import math


def adam(slope, w, rate=0.1, steps=200, a=0.9, b=0.999):
    m, v = [0.0] * len(w), [0.0] * len(w)
    for t in range(1, steps + 1):
        g = slope(w)
        for i in range(len(w)):
            m[i] = a * m[i] + (1 - a) * g[i]
            v[i] = b * v[i] + (1 - b) * g[i] ** 2
            w[i] -= rate * (m[i] / (1 - a)) / (math.sqrt(v[i] / (1 - b)) + 1e-8)
    return w
```

## Without the correction, on paper
Why correct the means at all? Work out the first step without it, by hand.

Both means begin at 0. After one slope `g`, `m` is `(1 - a) · g` and `v` is `(1 - b) · g²`. Uncorrected, the step is `rate · m / √v`. Put the two in and see what is left: the size of `g` falls out.

> **Then.** On paper, find the length of that first step for a rate of 0.1 and the usual `a` and `b`, and write it in `FIRST`. Then write `first(rate, a, b)`, its length for any of them.

```python start uncorrected.py
FIRST = None


def first(rate, a, b):
    """The length of Adam's first step, with its means not corrected."""
    return 0.0  # placeholder: replace this line
```
```python tests
import math
def taken(g, rate, a, b):
    m, v = (1 - a) * g, (1 - b) * g ** 2
    return abs(rate * m / (math.sqrt(v) + 1e-12))
check('worked out by hand, to two places or more', lambda: abs(FIRST - 0.3162) < 0.005)
check('the usual a and b', lambda: round(first(0.1, 0.9, 0.999), 6), round(taken(-500.0, 0.1, 0.9, 0.999), 6))
check('other a and b', lambda: round(first(0.01, 0.5, 0.9), 6), round(taken(0.002, 0.01, 0.5, 0.9), 6))
check('whatever the slope', lambda: round(first(1.0, 0.8, 0.99), 6), round(taken(3.0, 1.0, 0.8, 0.99), 6))
```
```done
`rate · (1 - a) / √(1 - b)`: more than three times too long, and the steps after it are wrong too, until the means fill up. The correction makes the first step exactly as long as the rate, which is what you asked for.
```
```python answer
import math

FIRST = 0.1 * 0.1 / math.sqrt(0.001)


def first(rate, a, b):
    return rate * (1 - a) / math.sqrt(1 - b)
```

```python answer to-two-places
FIRST = 0.32


def first(rate, a, b):
    return rate * (1 - a) / (1 - b) ** 0.5
```

## One rate, or one for each
Without Adam, one rate serves both weights of this lesson's first program: a flat one, whose slope is `0.01 · (w - 3)`, and a steep one, `1000 · (w - 3)`. The steep one decides how large that rate may be. Run it: at 0.0019, near that border, the flat one has hardly moved in 200 steps.

If you knew how steep each weight's place is, you could give each a rate of its own, by dividing its slope by its steepness.

> **Then.** Write `own(steep, rate, steps)`: each weight steps by `rate` times its slope, over its own steepness. Do both land within 20 steps?

```python start one_rate.py
def plain(rate, steps=200):
    w = [0.0, 0.0]
    for _ in range(steps):
        g = [0.01 * (w[0] - 3), 1000 * (w[1] - 3)]
        w = [one - rate * s for one, s in zip(w, g)]
    return w


def own(steep, rate, steps):
    w = [0.0] * len(steep)
    for _ in range(steps):
        g = [k * (one - 3) for k, one in zip(steep, w)]
        w = [one - rate * s for one, s in zip(w, g)]
    return w


print('one rate, 200 steps:     ', [round(one, 3) for one in plain(0.0019)])
print('a rate for each, 20 steps:', [round(one, 3) for one in own([0.01, 1000], 0.5, 20)])
```
```python tests
check('one step goes half way, for each', lambda: [round(one, 9) for one in own([0.01, 1000], 0.5, 1)], [1.5, 1.5])
check('both land in 20 steps', lambda: max(abs(one - 3) for one in own([0.01, 1000], 0.5, 20)) < 0.01)
check('whatever the steepness', lambda: max(abs(one - 3) for one in own([5, 0.2, 300], 0.5, 20)) < 0.01)
```
```done
With a rate of its own, each weight halved its distance every step, flat or steep. But you had to be told how steep each place was. Adam is never told: `√v`, the size of the slopes it has seen, stands in for the steepness, and that is why it got both there in 200.
```
```python answer
def plain(rate, steps=200):
    w = [0.0, 0.0]
    for _ in range(steps):
        g = [0.01 * (w[0] - 3), 1000 * (w[1] - 3)]
        w = [one - rate * s for one, s in zip(w, g)]
    return w


def own(steep, rate, steps):
    w = [0.0] * len(steep)
    for _ in range(steps):
        g = [k * (one - 3) for k, one in zip(steep, w)]
        w = [one - rate * s / k for one, s, k in zip(w, g, steep)]
    return w
```

# How many at a time?
## A guess at the slope
The true slope takes all examples. The slope of a few, a **batch**, is a guess at it, and far cheaper.

How good a guess? Its noise falls with the **square root** of the batch. Four times the examples, half the noise. So from 1 to 64 much is won, and from 10,000 to 40,000 little, at four times the work.

The noise, for slopes whose own spread is 1. See it as a chart: the line flattens long before the work stops growing.

| Batch | Noise of its slope | Examples looked at |
|---:|---:|---:|
| 1 | 1.000 | 1 |
| 4 | 0.500 | 4 |
| 16 | 0.250 | 16 |
| 64 | 0.125 | 64 |
| 256 | 0.062 | 256 |
| 1024 | 0.031 | 1024 |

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
That is why a batch is often as large as the cards at hand hold, and seldom larger: four times the rows only halve the noise.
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

## The same work, spent another way
Say you may look at 640 examples in all. With batches of 1 that is 640 noisy steps, and with batches of 64 only 10 sure ones. Which ends nearer the floor?

Here the loss of one example `s` is `(w - s)² / 2`, so its slope is `w - s`, and the floor is the mean of `SLOPES`, near 2. Each step goes against the mean slope of its batch.

> **Then.** Write `train(size)`: from `start`, steps against the mean slope of `size` examples drawn at random, until the budget is spent. Before you run it, guess which size is `BEST`.

```python start budget.py on
def train(size, budget=640, start=10.0, rate=0.1):
    return 0.0  # placeholder: replace this line


def error(size, runs=200):
    random.seed(3)
    return sum(abs(train(size) - 2) for _ in range(runs)) / runs


SIZES = [1, 2, 4, 8, 16, 32, 64, 128]
BEST = None
for size in SIZES:
    print('@line how-far-off', math.log2(size), error(size))
```
```python tests
check('with nothing to spend it stays', lambda: train(4, budget=0), 10.0)
check('one batch of all: one step', lambda: 9.1 < train(640) < 9.3)
check('your BEST is the nearest', lambda: BEST == min(SIZES, key=error))
check('and neither end wins', lambda: BEST not in (1, 128))
```
```done
Small batches waste the budget on noise, and large ones on too few steps. The best lies between, and where depends on the noise and the valley, so people try a few.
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


def train(size, budget=640, start=10.0, rate=0.1):
    w = start
    for _ in range(budget // size):
        w -= rate * (w - sum(random.choices(SLOPES, k=size)) / size)
    return w


def error(size, runs=200):
    random.seed(3)
    return sum(abs(train(size) - 2) for _ in range(runs)) / runs


SIZES = [1, 2, 4, 8, 16, 32, 64, 128]
BEST = 16
```

# Keep every layer in shape
## Mean 0, spread 1
While a network learns, the numbers each layer gets keep moving: larger today, smaller tomorrow. Each layer aims at a target that will not stand still.

**Layer normalisation** brings them back into shape each time: mean 0, spread 1. Then it lets the network stretch and shift them again by two numbers it learns, `scale` and `shift`, in case it wants to.

**In practice.** Layer normalisation, or a simpler form of it, sits in the blocks of language models. Networks for pictures often use a cousin that works across a batch instead.

> **Try it.** Write `norm(x, scale, shift)`. Add a tiny `1e-5` to the variance before the root, so that nothing is divided by 0.

```python start norm.py
import math


def norm(x, scale=1.0, shift=0.0):
    return [0, 0, 0, 0]  # placeholder: replace this line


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

## Across the batch, or across the layer
There is a second way to normalise. Take one number of a layer, look at it in every example of the batch, and bring **those** to mean 0 and spread 1. That is **batch normalisation**, the cousin used for pictures.

A batch is a table: a row for each example, a column for each number. Layer normalisation works along a row, and batch normalisation down a column.

![A batch as a table: layer normalisation works along one example's row, batch normalisation down one number's column](figures/nn3-norm.svg)

> **Then.** Write `batch_norm(rows)`, with the same `1e-5`. Before you run it, decide what it makes of `[[3, 1, 4]]`, a batch of a single row, and write that in `ALONE`, as a list of rows too.

```python start across.py on
def batch_norm(rows):
    return [[0, 0, 0], [0, 0, 0], [0, 0, 0]]  # placeholder: replace this line


BATCH = [[1, 10, 0], [3, 30, 0], [2, 20, 6]]
ALONE = None
print('down each column:', [[round(v, 2) for v in row] for row in batch_norm(BATCH)])
print('along each row:  ', [[round(v, 2) for v in norm(row)] for row in BATCH])
```
```python tests
close = lambda a, b: all(abs(x - y) < 1e-3 for one, other in zip(a, b) for x, y in zip(one, other))
check('two rows', lambda: close(batch_norm([[1, 10], [3, 30]]), [[-1, -1], [1, 1]]))
check('down the columns', lambda: close(batch_norm(BATCH), [[-1.2247, -1.2247, -0.7071], [1.2247, 1.2247, -0.7071], [0, 0, 1.4142]]))
check('a batch of one', lambda: close(batch_norm([[3, 1, 4]]), [[0, 0, 0]]))
check('what you decided, a list of one row', lambda: ALONE, [[0, 0, 0]])
```
```done
A batch of one is all zeros, and what each example becomes depends on the others beside it. That is why language models, which often run one example at a time, normalise along the layer.
```
```python answer
import math


def norm(x, scale=1.0, shift=0.0):
    mean = sum(x) / len(x)
    variance = sum((one - mean) ** 2 for one in x) / len(x)
    return [scale * (one - mean) / math.sqrt(variance + 1e-5) + shift for one in x]


def batch_norm(rows):
    columns = [norm(list(column)) for column in zip(*rows)]
    return [list(row) for row in zip(*columns)]


BATCH = [[1, 10, 0], [3, 30, 0], [2, 20, 6]]
ALONE = [[0.0, 0.0, 0.0]]
```

## Leave out the mean
The simpler form many language models use leaves out the mean and the shift. It only divides by the **root of the mean square**: `√(mean of x² + 1e-5)`, and then multiplies by `scale`.

That is one pass over the numbers in place of two. It is called RMS normalisation.

> **Further.** Write `rms_norm(x, scale)`. Which inputs does it treat differently from `norm`?

```python start rms.py on
def rms_norm(x, scale=1.0):
    return [0, 0]  # placeholder: replace this line


for x in ([3, 4], [2, 2], [-1, 1]):
    shown = [round(one, 3) for one in rms_norm(x)], [round(one, 3) for one in norm(x)]
    print(x, '  rms:', shown[0], '  norm:', shown[1])
```
```python tests
close = lambda a, b: all(abs(x - y) < 1e-3 for x, y in zip(a, b))
check('three and four', lambda: close(rms_norm([3, 4]), [0.8485, 1.1314]))
check('all alike is not all zero', lambda: close(rms_norm([2, 2]), [1, 1]))
check('scaled', lambda: close(rms_norm([3, 4], 2), [1.6971, 2.2627]))
check('a hundred times larger: the same', lambda: close(rms_norm([300, 400]), rms_norm([3, 4])))
check('all 0, and nothing is divided by 0', lambda: rms_norm([0, 0]), [0, 0])
```
```done
Where the numbers already have a mean near 0 the two agree, and RMS is cheaper. Where they do not, as with `[2, 2]`, it keeps what the mean said.
```
```python answer
import math


def norm(x, scale=1.0, shift=0.0):
    mean = sum(x) / len(x)
    variance = sum((one - mean) ** 2 for one in x) / len(x)
    return [scale * (one - mean) / math.sqrt(variance + 1e-5) + shift for one in x]


def batch_norm(rows):
    columns = [norm(list(column)) for column in zip(*rows)]
    return [list(row) for row in zip(*columns)]


BATCH = [[1, 10, 0], [3, 30, 0], [2, 20, 6]]
ALONE = [[0.0, 0.0, 0.0]]


def rms_norm(x, scale=1.0):
    root = math.sqrt(sum(one * one for one in x) / len(x) + 1e-5)
    return [scale * one / root for one in x]
```

```python fails without-the-tiny-number
def rms_norm(x, scale=1.0):
    root = (sum(one * one for one in x) / len(x)) ** 0.5
    return [scale * one / root for one in x]
```

# Work with half the team away
## Switched off at random
While learning, switch off each neuron with a chance of one half, others each time. That is **dropout**. Nobody can rely on one particular colleague, so each has to be useful by itself. It overfits less.

In use, everyone is there. Then the sums would be twice as large as in training. So in training, those that stay speak **louder**: divided by the chance to stay.

Play it, and watch the team change each step while the mean keeps to the whole.

```sim
// A layer of neurons in training: each step a new team is switched off at random, and those that stay speak louder, divided by the chance to stay.
// Watch the sum jump from step to step, while its running mean settles on the sum the whole team gives in use.
const told = (state) => `Step ${state.at}: this team says ${state.sum.toFixed(2)}, the mean so far is ${state.mean.toFixed(2)}, and all of them say ${state.full.toFixed(2)}.`;

simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'away', kind: 'number', default: 0.5, range: [0, 0.8, 0.1], says: 'The chance that a neuron is switched off' },
          { name: 'neurons', kind: 'number', default: 10, range: [4, 16, 1], says: 'How many neurons the layer has' },
        ],
        measures: [{ name: 'sum' }, { name: 'mean' }],
      },
      init(params, seed) {
        let random = seed;
        const says = [];
        for (let n = 0; n < params.neurons; n += 1) {
          const [one, next] = drawn(random);
          random = next;
          says.push(Math.round((0.2 + one) * 10) / 10);
        }
        const full = says.reduce((all, one) => all + one, 0);
        return { says, on: says.map(() => true), away: params.away, random, at: 0, sum: full, total: 0, mean: full, full };
      },
      step(state) {
        let random = state.random;
        const on = state.says.map(() => {
          const [one, next] = drawn(random);
          random = next;
          return one >= state.away;
        });
        const sum = state.says.reduce((all, one, at) => all + (on[at] ? one / (1 - state.away) : 0), 0);
        const total = state.total + sum;
        return { ...state, on, random, at: state.at + 1, sum, total, mean: total / (state.at + 1) };
      },
      measures: (state) => ({ sum: state.sum, mean: state.mean }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the words under the picture go in three lines, and the picture leaves room for them.
        const foot = view.width < 400 ? 17 : 0;
        const n = state.says.length;
        const wide = (view.width - 24) / n;
        // The bars and the words under them keep to the foot of the stage; the team has what is left.
        const floor = view.height - 120 - foot;
        const unit = (floor - 10) / 3.5;
        state.says.forEach((one, at) => {
          c.fillStyle = state.on[at] ? view.look.accent : view.look.faint;
          const tall = Math.min(floor - 10, state.on[at] ? (one / (1 - state.away)) * unit : one * unit);
          c.fillRect(12 + at * wide + 4, floor - tall, wide - 8, tall);
        });
        const scale = (view.width - 24) / (state.full * 3);
        const bar = (y, value, colour) => {
          c.fillStyle = colour;
          c.fillRect(12, y, Math.min(view.width - 24, value * scale), 14);
        };
        bar(floor + 20, state.sum, view.look.inks[1]);
        bar(floor + 40, state.mean, view.look.inks[2]);
        c.strokeStyle = view.look.ink;
        c.beginPath();
        c.moveTo(12 + state.full * scale, floor + 14);
        c.lineTo(12 + state.full * scale, floor + 58);
        c.stroke();
        c.fillStyle = view.look.dim;
        c.font = '12px sans-serif';
        c.fillText('this step', 12, floor + 16);
        c.fillText(`${view.width < 332 ? '' : 'the '}mean of all steps; the line is the whole team`, 12, floor + 70);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const [team, mean, all] = told(state).split(', ');
        const lines = foot ? [`${team},`, `${mean},`, all] : [`${team}, ${mean},`, all];
        lines.forEach((line, at) => c.fillText(line, 12, view.height - 27 - foot + 17 * at));
      },
      says: told,
    },
  },
  { title: 'Half the team away', steps: 200, rate: 8, charts: ['sum', 'mean'] },
);
```


**In practice.** Libraries switch dropout off when a model is put to use, by a setting for training or not. Forgetting that setting is a common mistake: the model then gives a different answer each time.

> **Try it.** Write `dropout(x, away, training)`. On the whole, the mean must stay the same.

```python start dropout.py
import random


def dropout(x, away, training=True):
    return [0.0] * 10  # placeholder: replace this line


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

## The setting that was forgotten
Here is a small model with dropout in it. `run(x, training)` is told whether it is learning or in use.

Asked the same question three times in use, it gives three answers. Read what it prints, and then the code.

> **Then.** Find why, and mend it, so that in use it always gives the same answer while in training it still drops.

```python start forgot.py on
W = [0.5, -0.2, 0.8, 0.1]


def run(x, training):
    h = dropout([w * v for w, v in zip(W, x)], 0.5)
    return sum(h)


print('in use, asked three times:', [round(run([1, 2, 3, 4], training=False), 2) for _ in range(3)])
print('in training:', [round(run([1, 2, 3, 4], training=True), 2) for _ in range(3)])
```
```python tests
random.seed(5)
check('in use, the same each time', lambda: {round(run([1, 2, 3, 4], False), 6) for _ in range(20)}, {2.9})
check('in training it still drops', lambda: len({round(run([1, 2, 3, 4], True), 6) for _ in range(50)}) > 1)
```
```done
`run` was told, and never told `dropout`. A model that answers differently each time it is asked is the first sign of it, and the mend is one word.
```
```python answer
import random


def dropout(x, away, training=True):
    if not training:
        return x
    return [0.0 if random.random() < away else one / (1 - away) for one in x]


W = [0.5, -0.2, 0.8, 0.1]


def run(x, training):
    h = dropout([w * v for w, v in zip(W, x)], 0.5, training)
    return sum(h)
```
