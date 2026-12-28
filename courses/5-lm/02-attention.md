workspace: lm | Language models
project: lm2 | 2 · Inside a transformer

# Who should I listen to?
## Queries, keys and values
"The animal did not cross the street because **it** was tired." To understand `it`, the model has to look back at `animal`.

In **attention** each word asks a question, its **query**. Every word holds up a sign, its **key**. How well they fit is their dot product. Softmax turns the fits into shares that add up to 1.

Then each word hands over its **value**, and the one who asked gets the mix, by those shares.

```diagram
across
title: One word asks: its query meets every key, the fits become shares, and the shares mix the values
q[Its query]:::0 --> fit(Fits: query times each key):::1
k[Every key]:::0 --> fit
fit -- divided by the root --> soft(Softmax: shares that add up to 1):::2
soft --> mix(The mix it hears):::3
v[Every value]:::0 --> mix
```

```sim
// Attention shares following a query: four keys stand still, the query turns, and softmax shares out the listening.
// Watch the bars: the key the query points nearest takes most. Make the fits sharper, and it takes nearly all.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'sharpness', kind: 'number', default: 2, range: [0.5, 6], says: 'How large the fits are: wider keys give larger fits' }],
        measures: [{ name: 'largest share' }],
      },
      init: (params) => ({ turn: 0, sharpness: params.sharpness }),
      step: (state) => ({ ...state, turn: state.turn + Math.PI / 40 }),
      measures(state) {
        const keys = [0.3, 1.9, 2.8, 4.6];
        const fits = keys.map((one) => state.sharpness * Math.cos(state.turn - one));
        const raised = fits.map((one) => Math.exp(one - Math.max(...fits)));
        const total = raised.reduce((a, b) => a + b, 0);
        return { 'largest share': Math.max(...raised) / total };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const names = ['animal', 'street', 'tired', 'the'];
        const keys = [0.3, 1.9, 2.8, 4.6];
        const fits = keys.map((one) => state.sharpness * Math.cos(state.turn - one));
        const raised = fits.map((one) => Math.exp(one - Math.max(...fits)));
        const total = raised.reduce((a, b) => a + b, 0);
        const shares = raised.map((one) => one / total);
        // On a narrow phone the circle gives room to the bars, so that the numbers over them keep off each other.
        const narrow = view.width < 332;
        const cx = view.width * (narrow ? 0.24 : 0.28);
        const cy = view.height / 2;
        // On a phone the circle is smaller, so that its names keep off the edge and the numbers.
        const r = Math.min(view.height, view.width) * (narrow ? 0.18 : view.width < 400 ? 0.2 : 0.32);
        c.strokeStyle = view.look.line;
        c.beginPath();
        c.arc(cx, cy, r, 0, 2 * Math.PI);
        c.stroke();
        c.font = '13px sans-serif';
        keys.forEach((one, at) => {
          c.strokeStyle = view.look.inks[at];
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(cx, cy);
          c.lineTo(cx + r * Math.cos(one), cy - r * Math.sin(one));
          c.stroke();
          c.fillStyle = view.look.inks[at];
          c.fillText(names[at], cx + (r + 8) * Math.cos(one) - 16, cy - (r + 8) * Math.sin(one));
        });
        c.strokeStyle = view.look.ink;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(cx, cy);
        c.lineTo(cx + r * 0.8 * Math.cos(state.turn), cy - r * 0.8 * Math.sin(state.turn));
        c.stroke();
        c.lineWidth = 1;
        c.fillStyle = view.look.ink;
        c.fillText('the query of "it"', cx - 50, cy + r + 30);
        const left = view.width * (narrow ? 0.51 : 0.58);
        const wide = (view.width - left - (narrow ? 14 : 20)) / 4;
        const floor = view.height - 50;
        shares.forEach((one, at) => {
          c.fillStyle = view.look.inks[at];
          c.fillRect(left + at * wide + 4, floor - one * (floor - 40), wide - 8, one * (floor - 40));
          c.fillStyle = view.look.dim;
          c.fillText(names[at], left + at * wide + 4, floor + 18 + 15 * (at % 2));
          c.fillText(one.toFixed(2), left + at * wide + 4, floor - one * (floor - 40) - 6);
        });
      },
      says: (state) => `The query points at ${Math.round(((state.turn * 180) / Math.PI) % 360)} degrees.`,
    },
  },
  { title: 'Who it listens to', steps: 80, rate: 8, charts: ['largest share'] },
);
```

**In practice.** Attention is the heart of the transformer, the design behind today's chat models. Every word looks at every word before it, so the work grows with the square of the length, and long texts are costly.

> **Try it.** Write `attend(query, keys, values)`. Divide the fits by the root of how many numbers a key has, `√(len(key))`, before the softmax, so that they do not get too large.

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
    mix = [sum(s * value[i] for s, value in zip(shares, values)) for i in range(len(values[0]))]
    return shares, mix
```

## Why the root
A fit is a sum over the numbers of a key, so wider keys give larger fits. Softmax of large fits is all or nothing: one share near 1, the rest near 0. Then a word hears only one other, and while it learns, a small change to a fit changes nothing.

Dividing by the root holds that back: where a key's numbers pull both ways, the fits stay about as large at any width.

Here one query meets three keys, which fit it less and less. All their numbers pull the same way, so the fits still grow, only more slowly. At width 64, how large is the largest share, with the root and without it? Decide, then run.

> **Then.** Write `largest(width, scaled)`: the largest of the three shares, with the root where `scaled` is true, and without it where it is not.

```python start root.py on
def largest(width, scaled):
    query = [1.0] * width
    keys = [[1.0] * width, [0.75] * width, [0.5] * width]
    return 0.0


for width in (1, 2, 4, 8, 16, 32, 64):
    print('@line largest-share/with-the-root', width, largest(width, True))
    print('@line largest-share/without-it', width, largest(width, False))
```
```python tests
check('one number wide, the two are the same', lambda: (largest(1, True), largest(1, False)), (softmax([1, 0.75, 0.5])[0],) * 2)
check('four wide, with the root', lambda: largest(4, True), softmax([2, 1.5, 1])[0])
check('four wide, without it', lambda: largest(4, False), softmax([4, 3, 2])[0])
check('64 wide, without it, one key takes all', lambda: largest(64, False) > 0.9999)
check('64 wide, with the root, the others still count', lambda: round(largest(64, True), 3), 0.867)
```
```done
Without the root, at 64 numbers one key takes everything. With it the others still get a little, and that little is what lets it learn. Real keys are often 64 or 128 wide.
```
```python answer
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def largest(width, scaled):
    query = [1.0] * width
    keys = [[1.0] * width, [0.75] * width, [0.5] * width]
    root = math.sqrt(width) if scaled else 1.0
    return max(softmax([sum(q * k for q, k in zip(query, key)) / root for key in keys]))
```

# Do not look ahead
## The triangle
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
    return [softmax([one if j <= i else float('-inf') for j, one in enumerate(row)])
            for i, row in enumerate(scores)]
```

## Only so far back
Some models let each place look back only so far: at itself and the `w - 1` places before it. This is **sliding window** attention, and the triangle becomes a band.

What is out of the window is not lost. Layers of attention are stacked, each working on what the one before gave. In the next layer a place hears from places that heard from further back, so the reach grows with every layer.

![Six places, each row one that listens: the triangle lets each hear itself and all before it, a window of three only itself and the two before](figures/masks.svg)

> **Then.** Write `windowed(scores, w)`: like `masked`, and nothing looks further back than `w - 1` places either.

```python start window.py on
def windowed(scores, w):
    return masked(scores)


scores = [[1, 5, 2, 0, 3], [0, 1, 3, 1, 2], [2, 0, 1, 4, 1], [1, 1, 0, 1, 0], [3, 2, 1, 0, 1]]
print('@grid listens-to-a-window', [[round(one, 2) for one in row] for row in windowed(scores, 2)])
```
```python tests
five = [[1, 5, 2, 0, 3], [0, 1, 3, 1, 2], [2, 0, 1, 4, 1], [1, 1, 0, 1, 0], [3, 2, 1, 0, 1]]
check('a window as long as the text is the triangle', lambda: windowed(five, 5), masked(five))
check('a window of one hears only itself', lambda: windowed(five, 1), [[1.0 if i == j else 0.0 for j in range(5)] for i in range(5)])
check('nobody looks ahead', lambda: all(windowed(five, 2)[i][j] == 0 for i in range(5) for j in range(i + 1, 5)))
check('nor more than one back', lambda: all(windowed(five, 2)[i][j] == 0 for i in range(5) for j in range(i - 1)))
check('the last two of the last row', lambda: [round(one, 4) for one in windowed(five, 2)[4][3:]], [0.2689, 0.7311])
check('each row adds up to 1', lambda: all(abs(sum(row) - 1) < 1e-9 for row in windowed(five, 3)))
```
```done
The same minus infinity, set by another rule. Any rule of who may hear whom is a mask.
```
```python answer
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def masked(scores):
    return [softmax([one if j <= i else float('-inf') for j, one in enumerate(row)])
            for i, row in enumerate(scores)]


def windowed(scores, w):
    return [softmax([one if i - w < j <= i else float('-inf') for j, one in enumerate(row)])
            for i, row in enumerate(scores)]
```

## What the window saves
Every fit that is not masked has to be worked out. The full triangle of n places has `n · (n + 1) / 2` of them, and doubling the text makes four times the work. A window of w makes it about `n · w`: twice the text, twice the work.

And the reach: in one layer the last place hears `w - 1` places back. A layer later, it hears what those heard.

After 32 layers with a window of 4096, how far back can the last place hear? Decide, then run.

> **Then.** Write `fits(n, w)`, how many fits are worked out (`w` of `None` is the full triangle), and `reach(layers, w)`, how many places back the last one can hear.

```python start saves.py on
def fits(n, w=None):
    return 0  # placeholder: replace this line


def reach(layers, w):
    return 0  # placeholder: replace this line


for n in range(0, 4097, 256):
    print('@line fits/the-triangle', n, fits(n))
    print('@line fits/a-window-of-1024', n, fits(n, 1024))
print('32 layers with a window of 4096 reach', reach(32, 4096), 'places back')
```
```python tests
check('four places, the triangle', lambda: fits(4), 10)
check('four places, a window of two', lambda: fits(4, 2), 7)
check('a window longer than the text is the triangle', lambda: fits(8, 100), fits(8))
check('a long text', lambda: (fits(4096), fits(4096, 1024)), (8390656, 3670528))
check('one layer', lambda: reach(1, 3), 2)
check('32 layers of 4096', lambda: reach(32, 4096), 131040)
```
```done
Over a hundred thousand places back, from a window of four thousand. Some open models use windows in some of their layers, for just this trade.
```
```python answer
def fits(n, w=None):
    return sum(i + 1 if w is None else min(i + 1, w) for i in range(n))


def reach(layers, w):
    return layers * (w - 1)
```

# Where a word stands
## Turning by place
The dot products know nothing of places: to them, "dog bites man" and "man bites dog" are the same bag of words. It has to be told where each one stands.

One way is beautiful. Think of clock hands. The word at place p turns its numbers, two at a time, by `p · speed`. Some pairs turn fast, others slowly.

Now the dot product of two turned arrows depends only on **how far apart** they stand, since turning both by the same changes nothing. This is called rotary position embedding.

```sim
// Rotary position as clock hands: a query at one place and a key a few places back, each pair of numbers a clock of its own.
// Watch both hands turn as the words move on, while the angle between them, and so their fit, stays the same.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'distance', kind: 'number', default: 2, range: [0, 6, 1], says: 'How many places back the key stands' },
          { name: 'pairs', kind: 'number', default: 3, range: [1, 4, 1], says: 'How many pairs of numbers, each a clock' },
          { name: 'base', kind: 'number', default: 100, range: [10, 10000], says: 'How much slower each next pair turns' },
        ],
        measures: [{ name: 'fit' }, { name: 'place' }],
      },
      init: (params) => ({ place: params.distance, distance: params.distance, pairs: params.pairs, base: params.base }),
      step: (state) => ({ ...state, place: state.place + 0.25 }),
      measures(state) {
        let fit = 0;
        for (let i = 0; i < state.pairs; i += 1) fit += Math.cos(state.distance / state.base ** (i / state.pairs));
        return { fit, place: state.place };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const wide = view.width / state.pairs;
        const r = Math.min(wide * 0.36, (view.height - foot) * 0.28);
        c.font = '13px sans-serif';
        for (let i = 0; i < state.pairs; i += 1) {
          const speed = 1 / state.base ** (i / state.pairs);
          const cx = wide * i + wide / 2;
          const cy = (view.height - foot) * 0.4;
          c.strokeStyle = view.look.line;
          c.lineWidth = 1;
          c.beginPath();
          c.arc(cx, cy, r, 0, 2 * Math.PI);
          c.stroke();
          const hand = (angle, colour, length, width) => {
            c.strokeStyle = colour;
            c.lineWidth = width;
            c.beginPath();
            c.moveTo(cx, cy);
            c.lineTo(cx + length * Math.cos(angle), cy - length * Math.sin(angle));
            c.stroke();
          };
          hand((state.place - state.distance) * speed, view.look.inks[1], r * 0.95, 3);
          hand(state.place * speed, view.look.accent, r * 0.75, 4);
          c.fillStyle = view.look.dim;
          c.textAlign = 'center';
          c.fillText(`pair ${i + 1}:`, cx, cy + r + 20);
          const each = `${speed.toFixed(3)} a place`;
          (c.measureText(each).width > wide ? [speed.toFixed(3), 'a place'] : [each]).forEach((line, at) => c.fillText(line, cx, cy + r + 37 + 17 * at));
          c.textAlign = 'left';
        }
        c.lineWidth = 1;
        c.fillStyle = view.look.ink;
        const said = `query at ${state.place.toFixed(2)}, key at ${(state.place - state.distance).toFixed(2)}:\nthe angles between stay`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 16 - foot + 17 * at));
      },
      says: (state) => `The query stands at ${state.place.toFixed(2)}, the key ${state.distance} back.`,
    },
  },
  { title: 'Turning by place', steps: 120, rate: 10, charts: ['fit'] },
);
```

**In practice.** Rotary position embedding is used in many open models today. Since only the distance between words counts, it is also where common tricks begin for stretching a model to texts longer than it was trained on.

> **Try it.** Write `turn(v, place)`: the pair `(x, y)` at `i, i + 1` turns by `angle = place / 10000 ** (i / len(v))`. So its speed is `1 / 10000 ** (i / len(v))`: 1 for the first pair, and less for each one after it.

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
check('place 100, the second pair of two: 100 times slower', lambda: [round(one, 4) for one in turn([0, 0, 1, 0], 100)], [0, 0, round(math.cos(1), 4), round(math.sin(1), 4)])
check('place 10,000, the second pair of two: still 100 times slower', lambda: [round(one, 4) for one in turn([0, 0, 1, 0], 10000)], [0, 0, round(math.cos(100), 4), round(math.sin(100), 4)])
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
```python fails one-speed-for-all
import math


def turn(v, place):
    out = []
    for i in range(0, len(v), 2):
        x, y = v[i], v[i + 1]
        angle = place
        cos, sin = math.cos(angle), math.sin(angle)
        out += [x * cos - y * sin, x * sin + y * cos]
    return out


dot = lambda a, b: sum(x * y for x, y in zip(a, b))
```

## Find the wrong sign
Here is `turn` as somebody else wrote it. It turns nothing at place 0, as it should. But a turn must keep an arrow as long as it was, and this one does not: the line it draws should be flat.

One sign in it is wrong. The turn goes against the clock, so `(0, 1)`, which points up, leans to the left. Work out by hand where it goes when it is turned a little, and compare.

> **Then.** Run it, read the line, and mend the sign.

```python start sign.py
import math


def turn(v, place):
    out = []
    for i in range(0, len(v), 2):
        x, y = v[i], v[i + 1]
        angle = place / 10000 ** (i / len(v))
        cos, sin = math.cos(angle), math.sin(angle)
        out += [x * cos + y * sin, x * sin + y * cos]
    return out


dot = lambda a, b: sum(x * y for x, y in zip(a, b))
arrow = [0.6, 0.8]
for step in range(0, 64):
    print('@line length-as-it-turns', step / 10, math.hypot(*turn(arrow, step / 10)))
```
```python tests
close = lambda a, b: all(abs(x - y) < 1e-9 for x, y in zip(a, b))
check('place 0 turns nothing', lambda: close(turn([1, 2, 3, 4], 0), [1, 2, 3, 4]))
check('(0, 1) turned by 1, against the clock', lambda: [round(one, 4) for one in turn([0, 1], 1)], [round(-math.sin(1), 4), round(math.cos(1), 4)])
check('it gets no longer', lambda: abs(math.hypot(*turn([0.6, 0.8], 0.7)) - 1) < 1e-9)
a, b = [1, 2, 3, 4], [2, 0, 1, 1]
check('only how far apart they are counts', lambda: abs(dot(turn(a, 3), turn(b, 5)) - dot(turn(a, 103), turn(b, 105))) < 1e-9)
```
```done
With a plus there it is no turn: it stretches and squeezes. A turn keeps every length, and only that makes the fit depend on the distance alone.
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
## Heads
One word may want to know several things: who did it, when, and to whom. So the numbers of each word are cut into parts, and each part does its own attention. These are the **heads**. Afterwards the parts are put side by side again.

Many heads cost no more than one: each works on fewer numbers.

```diagram
across
title: Two heads: the numbers of each word are cut in two, each half does its own attention, and the halves are joined again
x[Six numbers of each word]:::0 --> a[Numbers 1 to 3]:::1
x --> b[Numbers 4 to 6]:::2
a --> ha(Head 1: its own attention):::1
b --> hb(Head 2: its own attention):::2
ha --> j[Joined: six numbers again]:::3
hb --> j
```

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
check('one word and one head: cut and joined, it is as before', lambda: join(split([[1, 2]], 1)), [[1, 2]])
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

## Every head its own attention
Now use the cut. Split the queries, the keys and the values the same way. Each head does attention on its own part alone. Then the parts of what they heard are joined again.

One head mixes by one set of shares. Two heads may listen to different words at once.

Here the first word's query matches the first half of one key and the second half of the other. With one head, what does it hear? With two? Decide, then run.

> **Then.** Write `multi(queries, keys, values, heads)` from `split`, `attend_all` and `join`.

```python start multi.py on
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def attend_all(queries, keys, values):
    """Each query attends over all the keys, and gets its mix of the values."""
    out = []
    for query in queries:
        root = math.sqrt(len(query))
        shares = softmax([sum(q * k for q, k in zip(query, key)) / root for key in keys])
        out.append([sum(s * value[i] for s, value in zip(shares, values))
                    for i in range(len(query))])
    return out


def multi(queries, keys, values, heads):
    return attend_all(queries, keys, values)


Q = [[10, 0, 0, 10], [1, 1, 1, 1]]
K = [[10, 0, 0, 0], [0, 0, 0, 10]]
V = [[1, 2, 3, 4], [5, 6, 7, 8]]
print('one head: ', [round(one, 2) for one in multi(Q, K, V, 1)[0]])
print('two heads:', [round(one, 2) for one in multi(Q, K, V, 2)[0]])
```
```python tests
Q = [[10, 0, 0, 10], [1, 1, 1, 1]]
K = [[10, 0, 0, 0], [0, 0, 0, 10]]
V = [[1, 2, 3, 4], [5, 6, 7, 8]]
rounded = lambda rows: [[round(one, 6) for one in row] for row in rows]
check('one head is plain attention', lambda: rounded(multi(Q, K, V, 1)), rounded(attend_all(Q, K, V)))
check('with one head it hears a mean', lambda: rounded(multi(Q, K, V, 1))[0], [3.0, 4.0, 5.0, 6.0])
check('with two, each head hears its own word', lambda: rounded(multi(Q, K, V, 2))[0], [1.0, 2.0, 7.0, 8.0])
check('as many rows as words, as wide as before', lambda: [len(row) for row in multi(Q, K, V, 2)], [4, 4])
check('four heads of one number', lambda: rounded(multi(Q, K, V, 4)), rounded(join([attend_all(q, k, v) for q, k, v in zip(split(Q, 4), split(K, 4), split(V, 4))])))
```
```done
One head had to choose one mix of the two words. Two heads took the half they each wanted from a different word, at the same cost.
```
```python answer
import math


def split(rows, heads):
    size = len(rows[0]) // heads
    return [[row[h * size:(h + 1) * size] for row in rows] for h in range(heads)]


def join(parts):
    return [[one for part in parts for one in part[at]] for at in range(len(parts[0]))]


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def attend_all(queries, keys, values):
    out = []
    for query in queries:
        root = math.sqrt(len(query))
        shares = softmax([sum(q * k for q, k in zip(query, key)) / root for key in keys])
        out.append([sum(s * value[i] for s, value in zip(shares, values))
                    for i in range(len(query))])
    return out


def multi(queries, keys, values, heads):
    cut = zip(split(queries, heads), split(keys, heads), split(values, heads))
    parts = [attend_all(q, k, v) for q, k, v in cut]
    return join(parts)
```

# The whole block
## Counting the numbers
Now put together what you know. A **block** of a transformer does two things:

1. `x = x + attention(norm(x))`: the words talk to each other.
2. `x = x + think(norm(x))`: each thinks by itself, in a small network of two layers.

Both are residual: they only add. Stack a dozen or a hundred, and at the end turn the last word's numbers into a score for every token.

```diagram
title: One block: what each step makes is added to what came in (the dashed lines), so the input goes on past both
x[The words' numbers]:::0 --> n1(norm):::7
n1 --> att(attention: the words talk):::1
att --> p1{add}:::3
x -.-> p1
p1 --> n2(norm):::7
n2 --> th(think: each by itself):::2
th --> p2{add}:::3
p1 -.-> p2
p2 --> out[To the next block]:::0
```

Where do the numbers lie? Mostly in the second step. Attention has 4 tables: three make query, key and value from a word's numbers, one mixes the heads.

**In practice.** The size quoted for a model, its parameters, is a count like this. It largely decides how much memory the model needs.

> **Try it.** Write `count(width, blocks, tokens)`. Attention's 4 tables are width × width. Thinking has two: width × 4·width, and back. Each token has a row of width numbers, used again for the scores at the end: count it once. Leave out biases and norms.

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

## The table of words
The table of tokens has a row of width numbers for each of them. At twice the width it is twice as large. A block is then four times as large, since both sides of its tables grow with the width. And every block adds as many again.

So which model gives the larger share of its numbers to that table, the small one or the huge one? Write what you think in `BIGGER` before you run it.

> **Then.** Write `table_share(width, blocks, tokens)`, the share of all numbers that are in the table of tokens, and say in `BIGGER` which model has the larger one.

```python start table.py on
# 'small' or 'huge': which gives the larger share of its numbers to the table of tokens.
BIGGER = None


def table_share(width, blocks, tokens):
    return 0.0


for name, width, blocks in [('small', 768, 12), ('large', 1600, 48), ('huge', 12288, 96)]:
    print(f'{name:6}', f'{table_share(width, blocks, 50257):.1%} of it is the table of tokens')
```
```python tests
check('decided', lambda: BIGGER in ('small', 'huge'))
check('the small one', lambda: round(table_share(768, 12, 50257), 3), 0.312)
check('the huge one', lambda: round(table_share(12288, 96, 50257), 4), 0.0035)
check('no blocks, all table', lambda: table_share(10, 0, 5), 1.0)
check('which is larger', lambda: BIGGER, 'small' if table_share(768, 12, 50257) > table_share(12288, 96, 50257) else 'huge')
```
```done
In the small one nearly a third is the table, in the huge one a third of a hundredth. Grow a model, and nearly all of the growth goes into the blocks.
```
```python answer
def attention(width):
    return 4 * width * width


def think(width):
    return 8 * width * width


def count(width, blocks, tokens):
    return blocks * (attention(width) + think(width)) + tokens * width


def table_share(width, blocks, tokens):
    return tokens * width / count(width, blocks, tokens)


BIGGER = 'small'
```

## Trace one block
Here is a block small enough to work by hand. Each word is a single number. Attention gives each word the mean of itself and the words before it. Thinking doubles. The norm does nothing.

Follow `[1, 3]` through it on paper. First the words talk, and what they heard is added to them. Then each thinks, and that is added too.

> **Then.** Work out what `block([1, 3])` gives, and write it in `BY_HAND`.

```python start trace.py
def norm(x):
    return x          # a real one scales each word's numbers; this one does nothing


def attention(x):
    """Each word gets the mean of itself and the words before it."""
    return [sum(x[:at + 1]) / (at + 1) for at in range(len(x))]


def think(x):
    return [2 * one for one in x]


def block(x):
    x = [a + b for a, b in zip(x, attention(norm(x)))]
    x = [a + b for a, b in zip(x, think(norm(x)))]
    return x


# What one block makes of [1, 3], as you worked it out.
BY_HAND = []

if BY_HAND:
    print('the block gives', block([1, 3]), 'and you wrote', BY_HAND)
```
```python tests
check('written down', lambda: len(BY_HAND) == 2)
check('as the block gives it', lambda: [float(one) for one in BY_HAND], block([1, 3]))
```
```done
`[6, 15]`. Without the two additions it would be `[2, 4]`. Each step only adds to what a word was, so what it was is never lost, however deep the stack.
```
```python answer
def norm(x):
    return x


def attention(x):
    return [sum(x[:at + 1]) / (at + 1) for at in range(len(x))]


def think(x):
    return [2 * one for one in x]


def block(x):
    x = [a + b for a, b in zip(x, attention(norm(x)))]
    x = [a + b for a, b in zip(x, think(norm(x)))]
    return x


BY_HAND = [6, 15]
```
