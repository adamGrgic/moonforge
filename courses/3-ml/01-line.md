workspace: ml | Machine learning
project: ml1 | 1 · Learning from examples

# A rule with numbers in it
## Numbers found from examples
Ordinary programs are rules somebody wrote. In **machine learning** you write a rule with some numbers left open, and the numbers are found from examples.

Here are flats: how large, and what they cost. The rule is a line: `price = w * size + b`. Two numbers are open, `w` and `b`. They are called **parameters**, and the rule is a **model**.

```diagram
across
title: A model: a rule with open numbers, found from examples, then asked about something new
ex[Examples: sizes and prices]:::0 -- found from --> wb(The numbers w and b):::1
wb --> model[The rule: w times size, plus b]:::2
flat[A new flat's size]:::3 --> model
model --> price(Its price, as the model guesses it):::4
```

- Run it. The dots are the examples, the other dots are what the model says.
- With w = 1 and b = 0 it says far too little.

**In practice.** Lines like this are still used for forecasts and estimates. Each of their numbers can be read and explained.

> **Try it.** Find a `w` and a `b` by hand, so that the model is never more than 25 off. What does `w` mean in plain words?

```python start line.py
sizes = [30, 45, 50, 62, 75, 80, 95, 110]      # square metres
prices = [118, 160, 172, 215, 250, 262, 310, 355]   # thousands

w = 1.0
b = 0.0


def model(size):
    return w * size + b


for size, price in zip(sizes, prices):
    print('@dot flats/true', size, price)
    print('@dot flats/model', size, model(size))
print('the farthest off:', max(abs(model(s) - p) for s, p in zip(sizes, prices)))
```
```python tests
check('never more than 25 off', lambda: max(abs(model(s) - p) for s, p in zip(sizes, prices)) <= 25)
```
```done
You just trained a model by hand: w is about three thousand for each square metre.
```
```python answer
sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 355]
w, b = 3.0, 25.0


def model(size):
    return w * size + b
```

## A line through two flats
Guessing is slow. Here is a quicker way: pick two flats, and draw the line that goes through both.

Its slope `w` is how much the price rises over how much the size rises, between the two. Then `b` is what is left: the first flat's price, less `w` times its size.

> **Then.** Write `through(one, other)`, which gives the `w` and `b` of the line through two flats, each a pair of size and price. Is the line through the first and the last as good as yours?

```python start through.py on
def through(one, other):
    """The w and b of the line through two flats, each (size, price)."""
    return 0.0, 0.0


w, b = through((sizes[0], prices[0]), (sizes[-1], prices[-1]))
print('w =', w, '  b =', b)
for size, price in zip(sizes, prices):
    print('@dot flats/true', size, price)
    print('@dot flats/model', size, model(size))
print('the farthest off:', max(abs(model(s) - p) for s, p in zip(sizes, prices)))
```
```python tests
check('a simple line', lambda: through((0, 10), (10, 30)), (2.0, 10.0))
check('in either order', lambda: through((10, 30), (0, 10)), (2.0, 10.0))
check('the first and the last flat', lambda: [round(one, 4) for one in through((30, 118), (110, 355))], [2.9625, 29.125])
check('and it is never more than 25 off', lambda: max(abs(model(s) - p) for s, p in zip(sizes, prices)) <= 25)
```
```done
Two flats were enough for a good line here. That holds only while the two can be trusted.
```
```python answer
sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 355]
w, b = 3.0, 25.0


def model(size):
    return w * size + b


def through(one, other):
    (x1, y1), (x2, y2) = one, other
    w = (y2 - y1) / (x2 - x1)
    return w, y1 - w * x1


w, b = through((sizes[0], prices[0]), (sizes[-1], prices[-1]))
```

## One bad example
Somebody typed the last price as 35, where it was 355. Now the line through the first and the last flat is wrong for every flat.

You can still choose which two flats to draw through. Not every pair is as good: two flats close together give a slope that a little noise throws far off.

![The same mistake of 10 in one point: through two points close together the line tilts far off the true one, through two far apart it hardly moves](figures/ml1-two-points.svg)

> **Then.** Set `PICK` to the places of two flats in the list, so that the line is never more than 6 off any of the seven that were typed right.

```python start typo.py
sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 35]      # the last should say 355


def through(one, other):
    (x1, y1), (x2, y2) = one, other
    w = (y2 - y1) / (x2 - x1)
    return w, y1 - w * x1


PICK = (0, 7)       # the places of the two flats the line goes through, from 0
w, b = through((sizes[PICK[0]], prices[PICK[0]]), (sizes[PICK[1]], prices[PICK[1]]))
for size, price in zip(sizes, prices):
    print('@dot flats/true', size, price)
    print('@dot flats/model', size, w * size + b)
off = [abs(w * s + b - p) for s, p in zip(sizes[:7], prices[:7])]
print('the most it is off a good flat:', max(off))
```
```python tests
check('two different flats', lambda: PICK[0] != PICK[1])
check('the typo is left out', lambda: 7 not in PICK)
check('never more than 6 off a good flat', lambda: max(abs(w * s + b - p) for s, p in zip(sizes[:7], prices[:7])) <= 6)
```
```done
Flats far apart make a steadier line. But you had to spot the typo yourself. A rule that listens to every flat at once, and weighs how wrong it is at each, is what comes next.
```
```python answer
sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 35]


def through(one, other):
    (x1, y1), (x2, y2) = one, other
    w = (y2 - y1) / (x2 - x1)
    return w, y1 - w * x1


PICK = (0, 6)
w, b = through((sizes[PICK[0]], prices[PICK[0]]), (sizes[PICK[1]], prices[PICK[1]]))
```

# How wrong is it?
## One number for how wrong
To get better by itself, the computer needs **one number** that says how wrong the model is. That is the **loss**.

The usual one: at each example take the difference, square it, and take the mean. Squaring does two things. Too much and too little both count, and one large mistake counts more than many small ones.

![Each mistake drawn as a square on the gap between an example and the line: the loss is the mean of their areas, and one large mistake makes the largest square](figures/ml1-squares.svg)

The chart shows the loss for many values of `w`. It is a valley, and the best `w` is at its floor. Learning is finding the floor.

**In practice.** The mean of the squared differences is the usual loss wherever a model guesses a number, such as a price or a temperature. Because big mistakes count most, a few wild examples can pull the whole model towards them.

> **Try it.** Write `loss(w, b)`, the mean of the squared differences.

```python start loss.py
sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 355]


def loss(w, b):
    return 0.0


for step in range(0, 61):
    w = step / 10
    print('@line loss', w, loss(w, 25))
print('w = 3 and b = 25:', loss(3, 25))
```
```python tests
check('w = 3, b = 25', lambda: loss(3, 25), sum((3 * s + 25 - p) ** 2 for s, p in zip(sizes, prices)) / 8)
check('w = 0, b = 0', lambda: loss(0, 0), sum(p * p for p in prices) / 8)
```
```done
Everything that follows, up to the largest language models, is making one such number small.
```
```python answer
sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 355]


def loss(w, b):
    return sum((w * s + b - p) ** 2 for s, p in zip(sizes, prices)) / len(sizes)
```

## Why square the mistakes?
There is another way to say how wrong: the mean of the mistakes' sizes, with no squaring. The two can disagree about which model is better.

Model A is 10 off at every flat. Model B is exactly right at seven flats, and 40 off at the eighth.

How each way counts a mistake of each size, as a chart:

| Mistake | Its size | Its square |
|---:|---:|---:|
| 0 | 0 | 0 |
| 5 | 5 | 25 |
| 10 | 10 | 100 |
| 20 | 20 | 400 |
| 30 | 30 | 900 |
| 40 | 40 | 1600 |

> **Then.** Write `squared(errors)` and `absolute(errors)`. Before you run it, decide which model each one calls better, and write `'A'` or `'B'` in the two names below.

```python start squares.py
def squared(errors):
    return 0.0


def absolute(errors):
    return 0.0


A = [10, -10, 10, -10, 10, -10, 10, -10]
B = [0, 0, 0, 0, 0, 0, 0, 40]
SQUARED_PREFERS = None
ABSOLUTE_PREFERS = None

print('squared:  A', squared(A), '  B', squared(B))
print('absolute: A', absolute(A), '  B', absolute(B))
```
```python tests
check('squared', lambda: squared([3, -4]), 12.5)
check('absolute', lambda: absolute([3, -4]), 3.5)
check('the squares prefer', lambda: SQUARED_PREFERS, 'A')
check('the sizes prefer', lambda: ABSOLUTE_PREFERS, 'B')
```
```done
Squares hate one large mistake, and sizes do not mind it. Which you want depends on whether a rare wild miss is worse than many small ones. The squares also give a smooth valley, which the next lesson needs.
```
```python answer
def squared(errors):
    return sum(e * e for e in errors) / len(errors)


def absolute(errors):
    return sum(abs(e) for e in errors) / len(errors)


A = [10, -10, 10, -10, 10, -10, 10, -10]
B = [0, 0, 0, 0, 0, 0, 0, 40]
SQUARED_PREFERS = 'A'
ABSOLUTE_PREFERS = 'B'
```

## Find the floor by trying everything
With a loss, finding the best line is a search: try many values of `w` and `b`, and keep the pair whose loss is the least.

Try `w` from 0 to 6 in steps of 0.05, and `b` from 0 to 50 in steps of 1. Count how many times you had to work out the loss.

> **Then.** Write `search()`, which gives the best `w` and `b` of that grid, and sets `TRIED` to how many losses it worked out.

```python start search.py
sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 355]


def loss(w, b):
    return sum((w * s + b - p) ** 2 for s, p in zip(sizes, prices)) / len(sizes)


TRIED = 0


def search():
    global TRIED
    return 0.0, 0.0


w, b = search()
print('the best of the grid:', w, b, ' its loss:', loss(w, b))
print('losses worked out:', TRIED)
```
```python tests
check('the best pair', lambda: tuple(round(one, 6) for one in search()), (3.0, 25))
check('every pair was tried once', lambda: (globals().update(TRIED=0), search(), TRIED)[2], 6171)
check('and its loss is the least of all', lambda: (lambda best: all(best <= loss(i / 20, j) for i in range(121) for j in range(51)))(loss(*search())))
```
```done
Six thousand losses for two numbers. A network of a million numbers could not be searched so in the life of the universe, and the next lesson finds the floor without looking everywhere.
```
```python answer
sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 355]


def loss(w, b):
    return sum((w * s + b - p) ** 2 for s, p in zip(sizes, prices)) / len(sizes)


TRIED = 0


def search():
    global TRIED
    best = None
    for i in range(121):
        for j in range(51):
            TRIED += 1
            here = loss(i / 20, j)
            if best is None or here < best[0]:
                best = (here, i / 20, j)
    return best[1], best[2]
```
```python answer adding-up
sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 355]


def loss(w, b):
    return sum((w * s + b - p) ** 2 for s, p in zip(sizes, prices)) / len(sizes)


TRIED = 0


def search():
    global TRIED
    best = None
    w = 0.0
    for _ in range(121):
        for b in range(51):
            TRIED += 1
            here = loss(w, b)
            if best is None or here < best[0]:
                best = (here, w, b)
        w += 0.05
    return best[1], best[2]
```

# Feel which way is down
## Walking down in fog
You stand in the valley in fog. You cannot see the floor, but you feel **which way it slopes**. So step down, and feel again. That is **gradient descent**.

The slope can be felt by trying: how much does the loss change if `w` is a tiny bit larger?

- A slope above 0: going right goes up. So step left.
- The step is the slope times a small number, the **learning rate**. Steep slopes make long steps, and near the floor they get short by themselves.

At a rate of 0.1 each step closes a fifth of the gap to 3, the floor: see the table as a chart, and play the valley below.

| Step | w | Loss |
|---:|---:|---:|
| 0 | 0.000 | 10.000 |
| 1 | 0.600 | 6.760 |
| 2 | 1.080 | 4.686 |
| 3 | 1.464 | 3.359 |
| 4 | 1.771 | 2.510 |
| 5 | 2.017 | 1.966 |
| 10 | 2.678 | 1.104 |
| 15 | 2.894 | 1.011 |
| 20 | 2.965 | 1.001 |

```sim
// Gradient descent on the valley (w - 3)² + 1: watch each step's length follow the slope, long where it is steep and short near the floor.
// Change the rate and where it starts: a small rate creeps, a larger one gets there in fewer steps.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'rate', kind: 'number', default: 0.1, range: [0.02, 0.45, 0.01], says: 'How long a step is, for each unit of slope' },
          { name: 'start', kind: 'number', default: -1, range: [-2, 8, 0.5], says: 'The w it starts from' },
        ],
        measures: [{ name: 'loss' }, { name: 'w' }],
      },
      init: (params) => ({ w: params.start, rate: params.rate, trail: [params.start], steps: 0 }),
      step(state) {
        const w = state.w - state.rate * 2 * (state.w - 3);
        return { ...state, w, trail: [...state.trail, w].slice(-30), steps: state.steps + 1 };
      },
      measures: (state) => ({ loss: (state.w - 3) ** 2 + 1, w: state.w }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const x = (w) => 30 + ((w + 2) / 10) * (view.width - 60);
        const y = (loss) => view.height - 40 - foot - (loss / 27) * (view.height - 70 - foot);
        c.strokeStyle = view.look.dim;
        c.lineWidth = 2;
        c.beginPath();
        for (let w = -2; w <= 8.001; w += 0.1) (w === -2 ? c.moveTo : c.lineTo).call(c, x(w), y((w - 3) ** 2 + 1));
        c.stroke();
        c.fillStyle = view.look.faint;
        for (const w of state.trail) c.fillRect(x(w) - 3, y((w - 3) ** 2 + 1) - 3, 6, 6);
        const slope = 2 * (state.w - 3);
        c.strokeStyle = view.look.accent;
        c.beginPath();
        c.moveTo(x(state.w - 0.8), y((state.w - 3) ** 2 + 1 - 0.8 * slope));
        c.lineTo(x(state.w + 0.8), y((state.w - 3) ** 2 + 1 + 0.8 * slope));
        c.stroke();
        c.fillStyle = view.look.accent;
        c.beginPath();
        c.arc(x(state.w), y((state.w - 3) ** 2 + 1), 7, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = `step ${state.steps}: w = ${state.w.toFixed(3)}, slope ${slope.toFixed(2)},\nnext step ${(-state.rate * slope).toFixed(3)}`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 30, view.height - 12 - foot + 17 * at));
      },
      says: (state) => `After ${state.steps} steps w is ${state.w.toFixed(3)}, and the floor is at 3.`,
    },
  },
  { title: 'Rolling down the valley', steps: 40, rate: 4, charts: ['loss'] },
);
```

**In practice.** Nearly every neural network, language models among them, is trained by a form of gradient descent. There are only far more parameters.

> **Try it.** Write `slope(w)`: the loss at `w + e` less the loss at `w - e`, over `2 * e`. Then watch `w` walk.

```python start descent.py
def loss(w):
    return (w - 3) ** 2 + 1          # a valley with its floor at 3


def slope(w, e=1e-5):
    return 0.0


w = 0.0
rate = 0.1
for step in range(30):
    print('@line w', step, w)
    w = w - rate * slope(w)
print('it came to', round(w, 3))
```
```python tests
check('at 0 it goes down to the right', lambda: round(slope(0.0), 3), -6.0)
check('at 5 it goes up', lambda: round(slope(5.0), 3), 4.0)
check('at the floor it is level', lambda: abs(slope(3.0)) < 1e-6)
check('and w has walked there', lambda: abs(w - 3) < 0.01)
```
```done
Nobody told it where the floor was. It only ever felt the slope.
```
```python answer
def loss(w):
    return (w - 3) ** 2 + 1


def slope(w, e=1e-5):
    return (loss(w + e) - loss(w - e)) / (2 * e)


w = 0.0
rate = 0.1
for step in range(30):
    w = w - rate * slope(w)
```

## Two slopes, and one is wrong
A model of two numbers stands in a valley with two directions. Feel each one alone: nudge `w` and hold `b` still, then nudge `b` and hold `w` still.

This program does that, and walks. Its floor is at `w = 3` and `b = -1`, and it does not get there. Look at the two lines before you look at the code.

> **Then.** Find the line that is wrong, and mend it.

```python start two.py
def loss(w, b):
    return (w - 3) ** 2 + 2 * (b + 1) ** 2      # its floor is at w = 3 and b = -1


def slopes(w, b, e=1e-5):
    dw = (loss(w + e, b) - loss(w - e, b)) / (2 * e)
    db = (loss(w + e, b) - loss(w - e, b)) / (2 * e)
    return dw, db


w, b = 0.0, 0.0
for step in range(40):
    print('@line walk/w', step, w)
    print('@line walk/b', step, b)
    dw, db = slopes(w, b)
    w, b = w - 0.1 * dw, b - 0.1 * db
print('it came to', round(w, 3), round(b, 3))
```
```python tests
check('the slopes at 0 and 0', lambda: [round(one, 3) for one in slopes(0.0, 0.0)], [-6.0, 4.0])
check('the slope of b alone, where w is at its floor', lambda: [round(one, 3) for one in slopes(3.0, 1.0)], [0.0, 8.0])
check('it walked to the floor', lambda: (round(w, 2), round(b, 2)), (3.0, -1.0))
```
```done
`b` walked just as `w` did, to 3, because it was feeling the slope of `w`. When one number of a model learns and another does not, look first at how its slope is found.
```
```python answer
def loss(w, b):
    return (w - 3) ** 2 + 2 * (b + 1) ** 2


def slopes(w, b, e=1e-5):
    dw = (loss(w + e, b) - loss(w - e, b)) / (2 * e)
    db = (loss(w, b + e) - loss(w, b - e)) / (2 * e)
    return dw, db


w, b = 0.0, 0.0
for step in range(40):
    dw, db = slopes(w, b)
    w, b = w - 0.1 * dw, b - 0.1 * db
```

## A valley with two floors
Not every valley has one floor. This one has two, and a hill between them. Feeling the slope only ever takes you down the side you stand on, to the floor **nearest**, which need not be the lowest.

One way out is simple: start from several places, walk from each, and keep the best place found.

`slope` is not felt here: it is this valley's slope worked out on paper, as a later lesson does for the line. Use it as it stands.

> **Then.** Write `lowest(starts)`: walk from each start with `walk`, and give back the place whose loss is the least. Is it the one farthest left?

```python start floors.py
def loss(w):
    return (w * w - 4) ** 2 / 4 - w


def slope(w):
    return w ** 3 - 4 * w - 1


def walk(w, rate=0.05, steps=200):
    for _ in range(steps):
        w = w - rate * slope(w)
    return w


def lowest(starts):
    return walk(starts[0])


for i in range(0, 81):
    print('@line loss', i / 10 - 4, loss(i / 10 - 4))
for start in (-3, 1):
    print('from', start, 'it comes to', round(walk(start), 3))
```
```python tests
check('from the left alone', lambda: round(lowest([-3, -1]), 3), -1.861)
check('the lower floor, wherever it is', lambda: round(lowest([-3, 1]), 3), 2.115)
check('in any order', lambda: round(lowest([1, -3, -1]), 3), 2.115)
```
```done
The floor on the right is lower, and a walk from the left never finds it. The loss of a network has millions of directions, and where it begins matters there too. It is begun at random, and some people train several and keep the best.
```
```python answer
def loss(w):
    return (w * w - 4) ** 2 / 4 - w


def slope(w):
    return w ** 3 - 4 * w - 1


def walk(w, rate=0.05, steps=200):
    for _ in range(steps):
        w = w - rate * slope(w)
    return w


def lowest(starts):
    return min((walk(one) for one in starts), key=loss)
```

# How long a step?
## Too small, and too large
The learning rate is the number people turn most. Run it and look at the three lines:

- **Too small**: it creeps. After 25 steps it is still far away.
- **Just right**: it is there in a few steps.
- **Too large**: it jumps over the floor, lands higher than before, and jumps back farther still. The loss grows and grows. People say it **diverges**.

On this valley there is an exact border. Above it, every step ends higher.

![The same valley walked with a rate too small, one about right, and one too large, whose every jump lands higher than the last](figures/ml1-steps.svg)

**In practice.** The learning rate is usually the first thing looked at when training goes wrong. Large models often begin with a small rate, raise it over the first steps, and then lower it slowly to the end.

> **Try it.** Find a rate for `BEST` that is at the floor within 5 steps, closer than 0.001. Then find the border where it begins to fly away.

```python start rate.py
BEST = 0.3


def walk(rate, steps=25, w=0.0):
    way = [w]
    for _ in range(steps):
        w -= rate * 2 * (w - 3)          # the slope of (w - 3)²
        way.append(w)
    return way


for name, rate in [('small', 0.02), ('yours', BEST), ('large', 1.02)]:
    for step, w in enumerate(walk(rate)):
        print('@line w/' + name, step, w)
```
```python tests
check('within 5 steps', lambda: abs(walk(BEST, 5)[-1] - 3) < 0.001)
```
```done
Here 0.5 gets there in one step, and above 1 it flies away. Real valleys have no such neat answer: you try, and look at the loss.
```
```python answer
BEST = 0.5


def walk(rate, steps=25, w=0.0):
    way = [w]
    for _ in range(steps):
        w -= rate * 2 * (w - 3)
        way.append(w)
    return way
```

## On paper first
Each step moves `w` against the slope, `2 · (w - 3)`. Work out one step from `w = 0` by hand, for a few rates, before any program does it for you.

You will see a pattern: each step multiplies the distance to the floor by the same number, and that number depends only on the rate.

> **Then.** On paper, find how far from the floor one step from 0 lands, for each rate in `PAPER`. Then write `far(rate, n)`, the distance after `n` steps, and `BORDER`, the rate where it stops coming nearer.

```python start paper.py
def walk(rate, steps=25, w=0.0):
    way = [w]
    for _ in range(steps):
        w -= rate * 2 * (w - 3)
        way.append(w)
    return way


PAPER = {0.25: None, 0.5: None, 0.75: None, 1.5: None}     # how far from 3, after one step
BORDER = None


def far(rate, n):
    return 3.0


for step, w in enumerate(walk(0.4, 6)):
    print('@line w/rate-0.4', step, w)
```
```python tests
check('one step, worked out by hand', lambda: [PAPER[one] for one in (0.25, 0.5, 0.75, 1.5)], [1.5, 0, 1.5, 6])
check('the rule after many steps', lambda: [round(far(r, n), 6) for r, n in ((0.1, 10), (0.9, 7), (1.2, 4))], [round(abs(walk(r, n)[-1] - 3), 6) for r, n in ((0.1, 10), (0.9, 7), (1.2, 4))])
check('no steps at all', lambda: far(0.3, 0), 3.0)
check('the border', lambda: BORDER, 1)
```
```done
The distance is multiplied by `|1 - 2 · rate|` each step. Below 1 it shrinks, at 1 it bounces for ever, above 1 it grows. A real valley is steeper in some places than others, so its border moves as you walk.
```
```python answer
def walk(rate, steps=25, w=0.0):
    way = [w]
    for _ in range(steps):
        w -= rate * 2 * (w - 3)
        way.append(w)
    return way


PAPER = {0.25: 1.5, 0.5: 0, 0.75: 1.5, 1.5: 6}
BORDER = 1


def far(rate, n):
    return 3 * abs(1 - 2 * rate) ** n
```

## A rate that shrinks
A rate need not stay the same. Begin large, to cover ground, and make it smaller as you go, so that it settles.

Here the walk begins with 1.2, which on its own flies away. Every step after may use a smaller rate, never a larger one.

> **Then.** Write `schedule(step)`, the rate of each step. It begins at 1.2, never grows, and lands within 0.001 of the floor in 25 steps.

```python start schedule.py
def walk(rates, w=0.0):
    way = [w]
    for rate in rates:
        w -= rate * 2 * (w - 3)
        way.append(w)
    return way


def schedule(step):
    return 1.2


rates = [schedule(step) for step in range(25)]
for step, w in enumerate(walk(rates)):
    print('@line w', step, w)
    print('@line rate', step, rates[step] if step < 25 else rates[-1])
```
```python tests
check('it begins at 1.2', lambda: schedule(0), 1.2)
check('it never grows', lambda: all(schedule(n + 1) <= schedule(n) for n in range(24)))
check('it lands', lambda: abs(walk([schedule(n) for n in range(25)])[-1] - 3) < 0.001)
```
```done
The first steps flew away and the later ones came back. Large models are trained so: a rate that warms up, and then falls slowly to nearly nothing.
```
```python answer
def walk(rates, w=0.0):
    way = [w]
    for rate in rates:
        w -= rate * 2 * (w - 3)
        way.append(w)
    return way


def schedule(step):
    return 1.2 * 0.8 ** step
```

# The slope on paper
## The slope worked out
Feeling the slope by trying needs the loss twice for every parameter. A model with a million would need two million. But the slope can be worked out on paper.

The loss of one example is `(w·x + b - y)²`. Call what is in the brackets `error`. Then:

- the slope for `w` is `2 · error · x`,
- the slope for `b` is `2 · error`.

This is called the chain rule, with `error` as the inside: the slope of the square, times that of `error`.

Over all examples, take the mean. Read it: a parameter is to blame as much as the mistake is large **and** as its input was.

```diagram
across
title: One example's loss, built step by step from w and b: the slope of each is the blame handed back along its arrows
w[w]:::1 --> times(w times x)
x[x]:::0 --> times
times --> plus(plus b)
b[b]:::1 --> plus
plus -- the guess --> error(less y: the error)
y[y]:::0 --> error
error --> square(squared):::2
square --> loss[The loss]:::3
```

**In practice.** Real training does not feel its slopes by trying, since that is far too slow. A program works them out, as you did here on paper.

> **Try it.** Write `slopes(w, b)`. It gives back both. `xs` are hundreds of square metres, so that the valley is not too narrow.

```python start slopes.py
xs = [0.30, 0.45, 0.50, 0.62, 0.75, 0.80, 0.95, 1.10]
ys = [1.18, 1.60, 1.72, 2.15, 2.50, 2.62, 3.10, 3.55]


def slopes(w, b):
    return 0.0, 0.0


w, b = 0.0, 0.0
for step in range(1000):
    dw, db = slopes(w, b)
    w, b = w - 0.3 * dw, b - 0.3 * db
    if step % 20 == 0:
        print('@line loss', step, sum((w * x + b - y) ** 2 for x, y in zip(xs, ys)) / len(xs))
print(f'price = {w:.3f} · size + {b:.3f}')
```
```python tests
def felt(w, b, e=1e-6):
    L = lambda w, b: sum((w * x + b - y) ** 2 for x, y in zip(xs, ys)) / len(xs)
    return [(L(w + e, b) - L(w - e, b)) / 2 / e, (L(w, b + e) - L(w, b - e)) / 2 / e]
check('as felt by trying, at 0 and 0', lambda: max(abs(a - c) for a, c in zip(slopes(0.0, 0.0), felt(0.0, 0.0))) < 1e-5)
check('and at 4 and 1', lambda: max(abs(a - c) for a, c in zip(slopes(4.0, 1.0), felt(4.0, 1.0))) < 1e-5)
check('the line it finds', lambda: (round(w, 1), round(b, 1)), (3.0, 0.3))
```
```done
Always hold slopes from paper against slopes that were felt. It finds most mistakes there are.
```
```python answer
xs = [0.30, 0.45, 0.50, 0.62, 0.75, 0.80, 0.95, 1.10]
ys = [1.18, 1.60, 1.72, 2.15, 2.50, 2.62, 3.10, 3.55]


def slopes(w, b):
    errors = [w * x + b - y for x, y in zip(xs, ys)]
    n = len(xs)
    return 2 * sum(e * x for e, x in zip(errors, xs)) / n, 2 * sum(errors) / n


w, b = 0.0, 0.0
for step in range(1000):
    dw, db = slopes(w, b)
    w, b = w - 0.3 * dw, b - 0.3 * db
```

## Which of three is right?
Slopes from paper are easy to get wrong by a sign or a 2. With a 2 lost the model still learns, only at another pace; with a sign turned round it walks uphill. So hold them against slopes that were felt.

Here are three that claim to be the slopes of the same loss. Two of them are wrong, and each in a different way.

> **Then.** Write `gap(slopes, w, b)`, the largest difference between what `slopes` says and what `felt` says. Use it to find the one that is right, and write its letter in `RIGHT`.

```python start gap.py
xs = [0.30, 0.45, 0.50, 0.62, 0.75, 0.80, 0.95, 1.10]
ys = [1.18, 1.60, 1.72, 2.15, 2.50, 2.62, 3.10, 3.55]


def loss(w, b):
    return sum((w * x + b - y) ** 2 for x, y in zip(xs, ys)) / len(xs)


def felt(w, b, e=1e-6):
    return (loss(w + e, b) - loss(w - e, b)) / (2 * e), (loss(w, b + e) - loss(w, b - e)) / (2 * e)


def slopes_a(w, b):
    errors = [w * x + b - y for x, y in zip(xs, ys)]
    return 2 * sum(e * x for e, x in zip(errors, xs)) / len(xs), sum(errors) / len(xs)


def slopes_b(w, b):
    errors = [y - (w * x + b) for x, y in zip(xs, ys)]
    return 2 * sum(e * x for e, x in zip(errors, xs)) / len(xs), 2 * sum(errors) / len(xs)


def slopes_c(w, b):
    errors = [y - (w * x + b) for x, y in zip(xs, ys)]
    return -2 * sum(e * x for e, x in zip(errors, xs)) / len(xs), -2 * sum(errors) / len(xs)


def gap(slopes, w, b):
    return 0.0


RIGHT = None
for name, one in (('a', slopes_a), ('b', slopes_b), ('c', slopes_c)):
    print(name, gap(one, 1.0, 0.5))
```
```python tests
check('the gap of slopes that are always 0', lambda: gap(lambda w, b: (0, 0), 0.0, 0.0), max(abs(one) for one in felt(0.0, 0.0)))
check('the gap of a', lambda: round(gap(slopes_a, 1.0, 0.5), 4), round(abs(slopes_a(1.0, 0.5)[1] - felt(1.0, 0.5)[1]), 4))
check('the right one', lambda: RIGHT, 'c')
```
```done
`a` lost the 2 of `b`, and `b` turned both signs round. Each would still have walked somewhere. This test, called a gradient check, is how people make sure of slopes written by hand.
```
```python answer
xs = [0.30, 0.45, 0.50, 0.62, 0.75, 0.80, 0.95, 1.10]
ys = [1.18, 1.60, 1.72, 2.15, 2.50, 2.62, 3.10, 3.55]


def loss(w, b):
    return sum((w * x + b - y) ** 2 for x, y in zip(xs, ys)) / len(xs)


def felt(w, b, e=1e-6):
    return (loss(w + e, b) - loss(w - e, b)) / (2 * e), (loss(w, b + e) - loss(w, b - e)) / (2 * e)


def slopes_a(w, b):
    errors = [w * x + b - y for x, y in zip(xs, ys)]
    return 2 * sum(e * x for e, x in zip(errors, xs)) / len(xs), sum(errors) / len(xs)


def slopes_b(w, b):
    errors = [y - (w * x + b) for x, y in zip(xs, ys)]
    return 2 * sum(e * x for e, x in zip(errors, xs)) / len(xs), 2 * sum(errors) / len(xs)


def slopes_c(w, b):
    errors = [y - (w * x + b) for x, y in zip(xs, ys)]
    return -2 * sum(e * x for e, x in zip(errors, xs)) / len(xs), -2 * sum(errors) / len(xs)


def gap(slopes, w, b):
    return max(abs(one - other) for one, other in zip(slopes(w, b), felt(w, b)))


RIGHT = 'c'
```

## Straight to the floor
For a line, there is no need to walk. At the floor both slopes are 0, and those two sums can be solved on paper. With `mx` and `my` the means of `xs` and `ys`:

- `w` is the sum of `(x - mx) · (y - my)`, over the sum of `(x - mx)²`;
- `b` is `my - w · mx`, so the line goes through the middle of the flats.

> **Then.** Write `floor(xs, ys)`, which gives `w` and `b` so. Does it agree with what a thousand steps found?

```python start floor.py
xs = [0.30, 0.45, 0.50, 0.62, 0.75, 0.80, 0.95, 1.10]
ys = [1.18, 1.60, 1.72, 2.15, 2.50, 2.62, 3.10, 3.55]


def slopes(w, b):
    errors = [w * x + b - y for x, y in zip(xs, ys)]
    n = len(xs)
    return 2 * sum(e * x for e, x in zip(errors, xs)) / n, 2 * sum(errors) / n


w, b = 0.0, 0.0
for step in range(1000):
    dw, db = slopes(w, b)
    w, b = w - 0.3 * dw, b - 0.3 * db


def floor(xs, ys):
    return 0.0, 0.0


print('walked to   ', w, b)
print('worked out  ', floor(xs, ys))
```
```python tests
check('three points on a line', lambda: [round(one, 9) for one in floor([0, 1, 2], [1, 3, 5])], [2, 1])
check('the floor of the flats', lambda: [round(one, 6) for one in floor(xs, ys)], [2.976011, 0.267653])
check('both slopes are 0 there', lambda: max(abs(one) for one in slopes(*floor(xs, ys))) < 1e-9)
check('the walk agrees', lambda: max(abs(a - c) for a, c in zip(floor(xs, ys), (w, b))) < 1e-6)
```
```done
This is least squares, worked out by Gauss and Legendre two hundred years ago. A network has no such answer on paper, and so it walks.
```
```python answer
xs = [0.30, 0.45, 0.50, 0.62, 0.75, 0.80, 0.95, 1.10]
ys = [1.18, 1.60, 1.72, 2.15, 2.50, 2.62, 3.10, 3.55]


def slopes(w, b):
    errors = [w * x + b - y for x, y in zip(xs, ys)]
    n = len(xs)
    return 2 * sum(e * x for e, x in zip(errors, xs)) / n, 2 * sum(errors) / n


w, b = 0.0, 0.0
for step in range(1000):
    dw, db = slopes(w, b)
    w, b = w - 0.3 * dw, b - 0.3 * db


def floor(xs, ys):
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    w = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs)
    return w, my - w * mx
```

# More than one thing to go by
## A weight for each input
A flat has a size, a floor and an age. Each gets a weight of its own, and the model adds up: `w1·x1 + w2·x2 + w3·x3 + b`.

```diagram
across
title: Three inputs, each times its own weight, added up with b: a dot product, and the model's guess
x1[Size]:::0 -- times w1 --> sum(Add up):::2
x2[Floor]:::0 -- times w2 --> sum
x3[Age]:::0 -- times w3 --> sum
b[b]:::1 --> sum
sum --> price[The guessed price]:::3
```

Multiplying two rows of numbers one by one and adding up is the **dot product**. You will meet it everywhere: it is nearly all that a neural network does.

The slope for each weight is as before: the error times that weight's own input. The 2 is left out here: it only makes every step twice as long, and the rate can do that.

**In practice.** Models often go by hundreds or thousands of inputs at once, and a dot product does the adding up. Graphics cards are built to do a great many of them at once, which is why models are trained on them.

> **Try it.** Write `dot(a, b)`, and the line that corrects each weight. The true weights are 3, 0.5 and -1: does it find them?

```python start many.py
import random

random.seed(1)
TRUE = [3.0, 0.5, -1.0]
rows = [[random.random() for _ in TRUE] for _ in range(200)]


def dot(a, b):
    return 0.0


ys = [sum(t * x for t, x in zip(TRUE, row)) + 2 for row in rows]
w, b = [0.0, 0.0, 0.0], 0.0
for step in range(40):
    for row, y in zip(rows, ys):
        error = dot(w, row) + b - y
        # each weight goes against its slope: 0.1 * error * its input
        b -= 0.1 * error
print([round(one, 2) for one in w], round(b, 2))
```
```python tests
check('dot', lambda: dot([1, 2, 3], [4, 5, 6]), 32)
check('the three weights', lambda: [round(one, 1) for one in w], [3.0, 0.5, -1.0])
check('and b', lambda: round(b, 1), 2.0)
```
```done
Here it was corrected after every single example, and not after all of them. That is stochastic gradient descent, and it is how large models learn.
```
```python answer
import random

random.seed(1)
TRUE = [3.0, 0.5, -1.0]
rows = [[random.random() for _ in TRUE] for _ in range(200)]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


ys = [sum(t * x for t, x in zip(TRUE, row)) + 2 for row in rows]
w, b = [0.0, 0.0, 0.0], 0.0
for step in range(40):
    for row, y in zip(rows, ys):
        error = dot(w, row) + b - y
        w = [one - 0.1 * error * x for one, x in zip(w, row)]
        b -= 0.1 * error
```

## All at once, or one by one?
Above, the weights were corrected after every row: 200 small corrections in each pass over the rows. The other way is one correction a pass, against the **mean** slope of all the rows.

Each such step is surer, since it has heard from everyone. But there are far fewer of them.

> **Then.** Write `batch_step(w, b, rate)`: one step against the mean slope of all rows, the 2 left out as above. Before you run it, write in `FEWER` which of the two you think needs fewer passes to come within 0.05 of the true weights.

```python start batch.py on
def batch_step(w, b, rate):
    return [0.0, 0.0, 0.0], 0.0  # placeholder: replace this line


FEWER = None        # 'one by one' or 'all at once'


def passes(step):
    w, b, done = [0.0, 0.0, 0.0], 0.0, 0
    while max(abs(one - t) for one, t in zip(w, TRUE)) > 0.05 and done < 5000:
        w, b = step(w, b)
        done += 1
    return done


def one_by_one(w, b):
    for row, y in zip(rows, ys):
        error = dot(w, row) + b - y
        w = [one - 0.1 * error * x for one, x in zip(w, row)]
        b -= 0.1 * error
    return w, b


print('one by one: ', passes(one_by_one), 'passes')
print('all at once:', passes(lambda w, b: batch_step(w, b, 1.0)), 'passes')
```
```python tests
check('one step from nothing', lambda: [round(one, 6) for one in batch_step([0.0, 0.0, 0.0], 0.0, 1.0)[0]], [round(sum(y * row[i] for row, y in zip(rows, ys)) / len(rows), 6) for i in range(3)])
check('and its b', lambda: round(batch_step([0.0, 0.0, 0.0], 0.0, 1.0)[1], 6), round(sum(ys) / len(ys), 6))
check('it gets there, in under 60 passes', lambda: 40 <= passes(lambda w, b: batch_step(w, b, 1.0)) < 60)
check('which needed fewer', lambda: FEWER, 'one by one')
```
```done
One by one took 3 passes, all at once 47. A single row is a noisy guess at the slope, and still 200 noisy steps beat one sure one. Large models take the middle way: a few hundred rows at a time.
```
```python answer
import random

random.seed(1)
TRUE = [3.0, 0.5, -1.0]
rows = [[random.random() for _ in TRUE] for _ in range(200)]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


ys = [sum(t * x for t, x in zip(TRUE, row)) + 2 for row in rows]
w, b = [0.0, 0.0, 0.0], 0.0
for step in range(40):
    for row, y in zip(rows, ys):
        error = dot(w, row) + b - y
        w = [one - 0.1 * error * x for one, x in zip(w, row)]
        b -= 0.1 * error


def batch_step(w, b, rate):
    errors = [dot(w, row) + b - y for row, y in zip(rows, ys)]
    n = len(rows)
    w = [one - rate * sum(e * row[i] for e, row in zip(errors, rows)) / n for i, one in enumerate(w)]
    return w, b - rate * sum(errors) / n


FEWER = 'one by one'


def passes(step):
    w, b, done = [0.0, 0.0, 0.0], 0.0, 0
    while max(abs(one - t) for one, t in zip(w, TRUE)) > 0.05 and done < 5000:
        w, b = step(w, b)
        done += 1
    return done
```
