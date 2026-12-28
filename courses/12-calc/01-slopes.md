workspace: calc | Calculus and optimisation
project: calc1 | 1 · Slopes

# The slope at a point
## Rise over run
A car's speed is how fast its distance changes. A hill's steepness is how fast its height changes. Both are a **slope**: how much what comes out of a function moves when what goes in moves a little.

To measure it at `x`, step a small `h` to each side and compare:

`slope = (f(x + h) - f(x - h)) / (2 · h)`

Rise over run. With a small `h` it is near the slope **at** the point, which is called the **derivative**.

Learning is made of this. A network asks of every weight: if you moved a little, how much would the loss move? Then each weight moves the way that makes the loss smaller.

```sim
// A slope measured on the curve x³/4 - x: a line through the points a step h to each side of x. Each step halves h.
// Watch the line turn until it only touches the curve at x, the tangent, and the measured slope settle at 3x²/4 - 1.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'x', kind: 'number', default: 1, range: [-2, 2, 0.25], says: 'Where on the curve the slope is measured' },
          { name: 'h', kind: 'number', default: 1.5, range: [0.25, 2, 0.25], says: 'The step to each side at first' },
        ],
        measures: [{ name: 'slope' }, { name: 'step' }],
      },
      init: (params) => ({ x: params.x, h: params.h }),
      step: (state) => ({ ...state, h: Math.max(state.h / 2, 1e-4) }),
      measures(state) {
        const hill = (x) => (x * x * x) / 4 - x;
        return { slope: (hill(state.x + state.h) - hill(state.x - state.h)) / (2 * state.h), step: state.h };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const hill = (x) => (x * x * x) / 4 - x;
        const left = 30;
        const right = view.width - 20;
        const top = 20;
        const bottom = view.height - 40;
        const X = (x) => left + ((x + 3) / 6) * (right - left);
        const Y = (y) => bottom - ((y + 3) / 6) * (bottom - top);
        c.strokeStyle = view.look.faint;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(X(-3), Y(0));
        c.lineTo(X(3), Y(0));
        c.stroke();
        c.strokeStyle = view.look.inks[0];
        c.lineWidth = 2.5;
        c.beginPath();
        for (let i = 0; i <= 120; i += 1) {
          const x = -2.6 + i / 23;
          if (i === 0) c.moveTo(X(x), Y(hill(x)));
          else c.lineTo(X(x), Y(hill(x)));
        }
        c.stroke();
        const slope = (hill(state.x + state.h) - hill(state.x - state.h)) / (2 * state.h);
        const through = (hill(state.x + state.h) + hill(state.x - state.h)) / 2;
        c.strokeStyle = view.look.accent;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(X(state.x - 2.5), Y(through - 2.5 * slope));
        c.lineTo(X(state.x + 2.5), Y(through + 2.5 * slope));
        c.stroke();
        c.fillStyle = view.look.accent;
        for (const x of [state.x - state.h, state.x + state.h]) {
          c.beginPath();
          c.arc(X(x), Y(hill(x)), 5, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`h = ${state.h.toPrecision(3)}: measured slope ${slope.toFixed(4)};`, 12, view.height - 28);
        c.fillText(`at x = ${state.x} it is ${((3 * state.x * state.x) / 4 - 1).toFixed(4)}`, 12, view.height - 10);
      },
      says: (state) => `A step of ${state.h} to each side of ${state.x}.`,
    },
  },
  { title: 'A slope measured with a shrinking step', steps: 12, rate: 1.5, charts: ['slope'] },
);
```

**In practice.** To find edges in a picture, a program can compare the brightness on either side of each point. Where it changes fast, there is likely an edge. The Sobel operator is a well-known way to do this.

> **Try it.** Write `slope(f, x, h)`. Then read the chart: where is the slope of the hill zero?

```python start slope.py
def slope(f, x, h=1e-5):
    """How fast f changes at x: a small step to each side, rise over run."""
    return 0.0


def hill(x):
    return 4 * x - x * x


for step in range(0, 41):
    x = step / 10
    print('@line hill/height', x, hill(x))
    print('@line hill/slope', x, slope(hill, x))
print('the slope at 1:', round(slope(hill, 1), 4))
print('the slope at 2:', round(slope(hill, 2), 4))
```
```python tests
check('x squared at 3', lambda: round(slope(lambda x: x * x, 3), 6), 6.0)
check('a straight line', lambda: round(slope(lambda x: 5 * x + 1, 10), 6), 5.0)
check('a step of 1 to each side', lambda: slope(lambda x: x * x, 3, 1), 6.0)
check('x cubed at 2, with h = 0.5', lambda: slope(lambda x: x ** 3, 2, 0.5), 12.25)
check('the top of the hill', lambda: round(slope(lambda x: 4 * x - x * x, 2), 6), 0.0)
check('downhill is below zero', lambda: round(slope(lambda x: 4 * x - x * x, 3), 6), -2.0)
```
```done
Zero at the top: there the hill neither rises nor falls. Training is a search for such a place, at the bottom of a valley.
```
```python answer
def slope(f, x, h=1e-5):
    return (f(x + h) - f(x - h)) / (2 * h)
```

## One side or both
A simpler measure steps to one side only: `(f(x + h) - f(x)) / h`. With many inputs it runs `f` about half as often, since `f(x)` serves them all. Is it as good?

Measure the misses. The slope of `x³` at 1 is exactly 3, so how far each measure lands from 3 is its error.

> **Then.** Write `forward(f, x, h)`. Run it, then say in `CLOSER` which misses less, and in `TEN_TIMES` how many times smaller the miss of both sides gets when `h` is ten times smaller.

```python start sides.py on
def forward(f, x, h=1e-5):
    """A step to one side only: rise over run from x to x + h."""
    return 0.0


def cube(x):
    return x ** 3


for h in (0.1, 0.01, 0.001):
    one, both = abs(forward(cube, 1, h) - 3), abs(slope(cube, 1, h) - 3)
    print(f'h = {h:5}: one side misses by {one:.7f}, both sides by {both:.7f}')

# Decided from the run: 'one side' or 'both sides', and a number.
CLOSER = None
TEN_TIMES = None
```
```python tests
check('x squared at 3, a step of 1', lambda: forward(lambda x: x * x, 3, 1), 7.0)
check('a straight line', lambda: round(forward(lambda x: 5 * x + 1, 2, 0.5), 6), 5.0)
check('x cubed at 1, a step of 0.1', lambda: round(forward(cube, 1, 0.1), 6), 3.31)
check('which misses less', lambda: CLOSER, 'both sides')
check('how many times smaller', lambda: TEN_TIMES == 100)
```
```done
Both sides: its miss falls with `h · h`, a hundred times for each tenth, where one side's falls ten times. The errors on the two sides cancel, which is why a slope is measured from both.
```
```python answer
def slope(f, x, h=1e-5):
    return (f(x + h) - f(x - h)) / (2 * h)


def forward(f, x, h=1e-5):
    return (f(x + h) - f(x)) / h


def cube(x):
    return x ** 3


CLOSER = 'both sides'
TEN_TIMES = 100
```

## Too small a step
If a smaller step is better, why not take `h` as small as can be? A computer keeps only about 16 digits of a number. With a tiny `h`, `f(x + h)` and `f(x - h)` agree in nearly all of them, and the few that differ are mostly rounding.

So the miss falls as `h` shrinks, and then climbs again. The line shows it the other way up: how many digits are right, for a step of `10 ** -k` at each `k`. It climbs first, and then falls.

> **Then.** Write `best_step(f, x, true_slope)`: of the steps in `STEPS`, the one whose measured slope misses least.

```python start smallest.py on
import math

STEPS = [10.0 ** -k for k in range(1, 16)]


def best_step(f, x, true_slope):
    """The step in STEPS whose measured slope at x comes nearest to true_slope."""
    return STEPS[0]


for k, h in enumerate(STEPS, start=1):
    miss = abs(slope(cube, 1, h) - 3)
    print('@line miss/digits-right', k, -math.log10(miss + 1e-17))
print('the best step for x cubed at 1:', best_step(cube, 1, 3))
```
```python tests
check('the step is one of STEPS', lambda: best_step(math.sin, 2, math.cos(2)) in STEPS)


def _least(f, x, true_slope):
    """Whether no step misses less than the one that was found."""
    miss = lambda h: abs(slope(f, x, h) - true_slope)
    return miss(best_step(f, x, true_slope)) <= min(miss(h) for h in STEPS)


check('no other step misses less: x cubed at 1', lambda: _least(cube, 1, 3))
check('no other step misses less: sine at 1', lambda: _least(math.sin, 1, math.cos(1)))
check('no other step misses less: e to the x at 2', lambda: _least(math.exp, 2, math.exp(2)))
```
```done
About 10 right digits at best, with a step near `1e-5` or `1e-6`. Smaller, and rounding eats the digits again. That is why the slope here takes `h = 1e-5` unless it is told otherwise.
```
```python answer
import math


def slope(f, x, h=1e-5):
    return (f(x + h) - f(x - h)) / (2 * h)


def cube(x):
    return x ** 3


STEPS = [10.0 ** -k for k in range(1, 16)]


def best_step(f, x, true_slope):
    return min(STEPS, key=lambda h: abs(slope(f, x, h) - true_slope))
```
```python answer with-another-slope
import math


def slope(f, x, h=1e-5):
    left, right = x - h, x + h
    return (f(right) - f(left)) / (right - left)


def cube(x):
    return x ** 3


STEPS = [10.0 ** -k for k in range(1, 16)]


def best_step(f, x, true_slope):
    best = STEPS[0]
    for h in STEPS:
        if abs(slope(f, x, h) - true_slope) < abs(slope(f, x, best) - true_slope):
            best = h
    return best
```

# Slopes without measuring
## Four rules
Measuring a slope runs the function twice for every input. With a million weights, that is two million runs. For most functions the slope can be **written down** instead, from a few rules.

- A constant has slope 0, and `x` has slope 1.
- **The power rule**: `xⁿ` has slope `n · xⁿ⁻¹`. The power comes down in front, and goes down by one.
- A number in front stays: `5 · x²` has slope `5 · 2 · x`.
- A sum has the sum of the slopes.

So `1 + 3x + 2x²` has slope `3 + 4x`.

Here a polynomial is the list of its numbers, lowest power first: `[1, 3, 2]`.

| x | 1 + 3x + 2x² | Its slope, 3 + 4x |
|---:|---:|---:|
| -2.5 | 6.000 | -7.00 |
| -2.25 | 4.375 | -6.00 |
| -2 | 3.000 | -5.00 |
| -1.75 | 1.875 | -4.00 |
| -1.5 | 1.000 | -3.00 |
| -1.25 | 0.375 | -2.00 |
| -1 | 0.000 | -1.00 |
| -0.75 | -0.125 | 0.00 |
| -0.5 | 0.000 | 1.00 |
| -0.25 | 0.375 | 2.00 |
| 0 | 1.000 | 3.00 |
| 0.25 | 1.875 | 4.00 |
| 0.5 | 3.000 | 5.00 |

**In practice.** Drawing programs make smooth lines from Bézier curves, where polynomials give the place of each point. Their slopes give the curve's direction there, so text set along the curve can turn each letter to follow it.

> **Try it.** Write `derivative(p)`, which gives the polynomial of the slope: `[1, 3, 2]` becomes `[3, 4]`.

```python start rules.py
def value(p, x):
    """The polynomial p[0] + p[1] * x + p[2] * x ** 2 and on, at x."""
    return sum(c * x ** n for n, c in enumerate(p))


def derivative(p):
    """The polynomial of the slope of p."""
    return p[1:]


def measured(p, x, h=1e-5):
    return (value(p, x + h) - value(p, x - h)) / (2 * h)


p = [1, 3, 2, -1]
print('p =', p, ' its slope =', derivative(p))
for x in (-1, 0, 1, 2):
    print(f'at {x:2}: measured {measured(p, x):8.4f}, by the rules {value(derivative(p), x):8.4f}')
```
```python tests
check('1 + 3x + 2x²', lambda: derivative([1, 3, 2]), [3, 4])
check('x³', lambda: derivative([0, 0, 0, 1]), [0, 0, 3])
check('a straight line', lambda: derivative([7, -2]), [-2])
check('four terms', lambda: derivative([1, 3, 2, -1]), [3, 4, -3])
check('the slope of the slope', lambda: derivative(derivative([5, 0, 0, 2])), [0, 12])
```
```done
The rules give the slope exactly, in one pass, and never run the function. Every layer of a network comes with its rule.
```
```python answer
def value(p, x):
    return sum(c * x ** n for n, c in enumerate(p))


def derivative(p):
    return [n * c for n, c in enumerate(p)][1:]


def measured(p, x, h=1e-5):
    return (value(p, x + h) - value(p, x - h)) / (2 * h)
```

## The other way
Given a slope, can the function be found? Go back through the power rule: each power goes up by one, and the number in front is divided by the new power. So `[3, 4]`, which is `3 + 4x`, comes from `3x + 2x²`.

But `1 + 3x + 2x²` has the same slope, and so does `9 + 3x + 2x²`. Something is lost on the way down.

> **Then.** Write `integral(p)`. The number that stands alone, without an `x`, comes first in its list: make it 0. Put in `LOST` which place of a list `derivative` throws away, counted as Python counts.

```python start back.py on
def integral(p):
    """A polynomial whose slope is p, with 0 as its number of no power."""
    return []  # placeholder: replace this line


# The place, in the list of a polynomial, of the number that no slope remembers.
LOST = None

q = [3, 4]
print(q, 'is the slope of', integral(q), ', and its slope is', derivative(integral(q)))
```
```python tests
near = lambda p: [round(c, 6) for c in p]
check('3 + 4x', lambda: near(integral([3, 4])), [0, 3, 2])
check('3x²', lambda: near(integral([0, 0, 3])), [0, 0, 0, 1])
check('a number alone', lambda: near(integral([5])), [0, 5])
check('1 + x + x²', lambda: near(integral([1, 1, 1])), [0, 1, 0.5, 0.333333])
check('its slope is what it came from', lambda: near(derivative(integral([2, -6, 9, 4]))), [2, -6, 9, 4])
check('what is lost', lambda: LOST == 0)
```
```done
The number with no power has slope 0, so no slope remembers it, and going back gives a whole family, one for each number there. Going back is called integration, and it also measures the area under a curve.
```
```python answer
def value(p, x):
    return sum(c * x ** n for n, c in enumerate(p))


def derivative(p):
    return [n * c for n, c in enumerate(p)][1:]


def integral(p):
    return [0] + [c / (n + 1) for n, c in enumerate(p)]


LOST = 0
```

# Functions inside functions
## Gears
Most functions are made of others: `(3x + 1)²` is a square around `3x + 1`. How fast does the whole change?

Think of gears. When `x` moves a little, the inside moves 3 times as far. The square then moves `2 · inside` times as far as the inside. So the whole moves `2 · (3x + 1) · 3` times as far as `x`.

That is the **chain rule**: multiply the slopes, the outer one taken **at the value of the inside**.

`slope of f(g(x)) = f'(g(x)) · g'(x)`

`f'` is the slope of `f`.

A network is functions inside functions, a hundred deep. This one rule, used again and again, finds its slopes.

```diagram
across
title: (3x + 1)² as gears: x turns the inside 3 times as far, and the inside turns the square 2 · inside times as far
x(x):::0 -- times 3, plus 1, slope 3 --> u(the inside, 3x + 1):::1
u -- squared, slope 2 times the inside --> y(the whole, its square):::3
```

**In practice.** Multiply many slopes between 0 and a half, and almost nothing is left. In a deep network, the weights furthest from the loss may then hardly learn. This is called the vanishing gradient problem.

> **Try it.** Finish `inside(outer, inner)`. A function is a pair here, itself and its slope, and so is what comes back. A `lambda` is a one-line function.

```python start chain.py
import math


def inside(outer, inner):
    """Each is (f, the slope of f). Gives the same pair for outer(inner(x))."""
    f, df = outer
    g, dg = inner
    return (lambda x: f(g(x)), lambda x: 0.0)


square = (lambda u: u * u, lambda u: 2 * u)
line = (lambda x: 3 * x + 1, lambda x: 3)
sine = (math.sin, math.cos)


def measured(f, x, h=1e-5):
    return (f(x + h) - f(x - h)) / (2 * h)


made = (('(3x + 1)²', inside(square, line)), ('sin((3x + 1)²)', inside(sine, inside(square, line))))
for name, (f, df) in made:
    print(f'{name:15} at 1: measured {measured(f, 1):9.4f}, by the chain rule {df(1):9.4f}')
```
```python tests
_sq = (lambda u: u * u, lambda u: 2 * u)
_ln = (lambda x: 3 * x + 1, lambda x: 3)
_cube = (lambda u: u ** 3, lambda u: 3 * u * u)
check('(3x + 1)² at 1', lambda: inside(_sq, _ln)[1](1), 24)
check('(3x + 1)² at 0', lambda: inside(_sq, _ln)[1](0), 6)
check('(x²)³ at 2', lambda: inside(_cube, _sq)[1](2), 192)
check('three deep, at 0', lambda: inside(_cube, inside(_sq, _ln))[1](0), 18)
check('its value is as it was', lambda: inside(_sq, _ln)[0](1), 16)
```
```done
Multiply the slopes, each taken where it is used. In Neural networks, this rule is the way back through a network.
```
```python answer
import math


def inside(outer, inner):
    f, df = outer
    g, dg = inner
    return (lambda x: f(g(x)), lambda x: df(g(x)) * dg(x))
```

## Two at once
A product of two functions, such as `x² · sin(x)`, is not one inside the other. When `x` moves a little, both parts move. Hold the second still, and the product moves as the first does, times the second. Then the same the other way round, and the two moves add.

It is tempting to multiply the two slopes. The program does that now, and the measuring shows how far it is from right.

> **Then.** Mend `times`, so that it gives the slope of a product.

```python start product.py on
def times(a, b):
    """Each is (f, the slope of f). Gives the same pair for a(x) * b(x)."""
    f, df = a
    g, dg = b
    return (lambda x: f(x) * g(x), lambda x: df(x) * dg(x))


square = (lambda u: u * u, lambda u: 2 * u)
sine = (math.sin, math.cos)


def measured(f, x, h=1e-5):
    return (f(x + h) - f(x - h)) / (2 * h)


f, df = times(square, sine)
for x in (0.5, 1, 2):
    print(f'x² sin(x) at {x}: measured {measured(f, x):8.4f}, by the rule {df(x):8.4f}')
```
```python tests
_sq = (lambda u: u * u, lambda u: 2 * u)
_sin = (math.sin, math.cos)
_ln = (lambda x: 3 * x + 1, lambda x: 3)
_near = lambda pair, x: abs(pair[1](x) - (pair[0](x + 1e-5) - pair[0](x - 1e-5)) / 2e-5) < 1e-6
check('x² sin(x) at 1', lambda: round(times(_sq, _sin)[1](1), 6), round(2 * math.sin(1) + math.cos(1), 6))
check('(3x + 1) times itself, at 1', lambda: times(_ln, _ln)[1](1), 24)
check('a product, held against measuring', lambda: [_near(times(_sin, _ln), x) for x in (-1, 0, 2)], [True, True, True])
check('its value is the product', lambda: times(_ln, _ln)[0](1), 16)
```
```done
The first's slope times the second, plus the first times the second's slope. Each part takes its turn to move while the other is held still, and the two moves add.
```
```python answer
import math


def inside(outer, inner):
    f, df = outer
    g, dg = inner
    return (lambda x: f(g(x)), lambda x: df(g(x)) * dg(x))


def times(a, b):
    f, df = a
    g, dg = b
    return (lambda x: f(x) * g(x), lambda x: df(x) * g(x) + f(x) * dg(x))
```

## Read it, then mend it
Here is a slope worked out by hand: sine, around a square, around a line. Its three slopes are all there, multiplied. Run it, and see that it does not agree with the measured slope.

The chain rule takes each outer slope at the value of its inside. Read the line, and find the part that is taken at the wrong place.

> **Then.** Mend `by_hand`, changing as little as you can.

```python start by_hand.py on
def by_hand(x):
    """The slope of sin((3x + 1)²), as somebody worked it out on paper. One part is wrong."""
    return math.cos(x) * 2 * (3 * x + 1) * 3


def whole(x):
    return math.sin((3 * x + 1) ** 2)


for x in (0, 0.5, 1):
    measured = (whole(x + 1e-5) - whole(x - 1e-5)) / 2e-5
    print(f'at {x}: measured {measured:9.4f}, by hand {by_hand(x):9.4f}')
```
```python tests
_whole = lambda x: math.sin((3 * x + 1) ** 2)
_measured = lambda x: (_whole(x + 1e-6) - _whole(x - 1e-6)) / 2e-6
check('it agrees with the measured slope at 0', lambda: abs(by_hand(0) - _measured(0)) < 1e-4)
check('it agrees with the measured slope at 0.5', lambda: abs(by_hand(0.5) - _measured(0.5)) < 1e-4)
check('it agrees with the measured slope at 1', lambda: abs(by_hand(1) - _measured(1)) < 1e-4)
check('it agrees with the measured slope at -2', lambda: abs(by_hand(-2) - _measured(-2)) < 1e-4)
_by_rule = lambda x: 6 * (3 * x + 1) * math.cos((3 * x + 1) ** 2)
check('it is worked out by the rule, and not measured', lambda: max(abs(by_hand(x) - _by_rule(x)) for x in (1, -2, 3)) < 1e-9)
```
```done
The cosine was taken at `x`, and belongs at `(3x + 1)²`, the value of its inside. The rule is easy to say and easy to slip on, and a measurement catches the slip at once.
```
```python answer
import math


def by_hand(x):
    return math.cos((3 * x + 1) ** 2) * 2 * (3 * x + 1) * 3


def whole(x):
    return math.sin((3 * x + 1) ** 2)
```

# One slope for each input
## Several slopes
A function may take several inputs: how wrong a line is depends on its slope `w` and height `b`. It has a slope **for each input**: move that one a little, and hold the rest. Each is a **partial derivative**.

Take one example, `x = 3` and `y = 7`. The error is `(w · 3 + b - 7)²`: a square around an inside. By the chain rule its slopes are

- for `w`: `2 · inside · 3`, since the inside moves 3 times as far as `w` does,
- for `b`: `2 · inside · 1`.

The course Machine learning calls this the slope on paper, and fits its line by it.

![The error of one example as a valley over w and b, its floor the line 3w + b = 7, and the way down from w = 1, b = 0](figures/valley.svg)

**In practice.** Many results are worked out from several measurements, each a little uncertain. The slope for each one says how many times as far the result moves as a small mistake in that measurement. Scientists use this in the propagation of uncertainty.

> **Try it.** Write `partial(f, point, i, h)`, the measured slope for input `i`, and `by_rule(w, b)`, both slopes from the rule.

```python start partial.py
def partial(f, point, i, h=1e-5):
    """The slope of f for input i at this point: a small step to each side of that input alone."""
    return 0.0


def error(point):
    w, b = point
    return (w * 3 + b - 7) ** 2


def by_rule(w, b):
    """The slopes of the error for w and for b, from the chain rule."""
    return (0.0, 0.0)


for w, b in ((1, 0), (2, 1), (2, 0.5)):
    for_w, for_b = partial(error, [w, b], 0), partial(error, [w, b], 1)
    print(f'w = {w}, b = {b}: measured ({for_w:8.3f}, {for_b:8.3f})   by the rule {by_rule(w, b)}')
```
```python tests
_f = lambda p: p[0] * p[0] * p[1]


def _kept(point):
    partial(_f, point, 0)
    return point


check('for the first input, a step of 1', lambda: partial(_f, [3, 2], 0, 1), 12.0)
check('for the second input, a step of 1', lambda: partial(_f, [3, 2], 1, 1), 9.0)
check('with a small step', lambda: round(partial(_f, [3, 2], 0), 6), 12.0)
check('a cube, with a step of 0.5', lambda: partial(lambda p: p[0] ** 3 + p[1], [2, 7], 0, 0.5), 12.25)
check('three inputs, the last', lambda: round(partial(lambda p: p[0] + 2 * p[1] + 5 * p[2], [1, 1, 1], 2), 6), 5.0)
check('the point is left as it was', lambda: _kept([3, 2]), [3, 2])
check('by the rule, at w = 1 and b = 0', lambda: tuple(by_rule(1, 0)), (-24, -8))
check('by the rule, at w = 2 and b = 1', lambda: tuple(by_rule(2, 1)), (0, 0))
check('by the rule, at w = 2 and b = 0.5', lambda: tuple(by_rule(2, 0.5)), (-3.0, -1.0))
```
```done
Two inputs, two slopes, and the rule agrees with the measuring. With a million weights there are a million of them, and together they are called the gradient.
```
```python answer
def partial(f, point, i, h=1e-5):
    up, down = list(point), list(point)
    up[i] += h
    down[i] -= h
    return (f(up) - f(down)) / (2 * h)


def error(point):
    w, b = point
    return (w * 3 + b - 7) ** 2


def by_rule(w, b):
    inside = w * 3 + b - 7
    return (2 * inside * 3, 2 * inside)
```

## Two examples at once
A line is fitted to many examples, and its error is the sum of the errors of each. A sum has the sum of the slopes. So each example hands in its own two slopes, and they are added.

Here is a second example, `x = 1` and `y = 2`. Somewhere the two slopes are both 0: no small move of `w` or `b` makes the error less.

> **Then.** Write `by_rule_two(w, b)`. Then find the `w` and `b` where both its slopes are 0, and put them in `FLAT`. They are 0 where the inside of each example is 0: two equations, to solve on paper.

```python start two.py on
examples = [(3, 7), (1, 2)]


def error_two(point):
    w, b = point
    return sum((w * x + b - y) ** 2 for x, y in examples)


def by_rule_two(w, b):
    """The slopes of error_two for w and for b: the slopes of each example, added."""
    return (0.0, 0.0)


# The w and b where both slopes are 0.
FLAT = (0, 0)

for w, b in ((1, 0), (2, 1), FLAT):
    for_w, for_b = partial(error_two, [w, b], 0), partial(error_two, [w, b], 1)
    print(f'w = {w}, b = {b}: measured ({for_w:.3f}, {for_b:.3f}), by the rule {by_rule_two(w, b)}')
```
```python tests
_near = lambda pair: tuple(round(one, 6) for one in pair)
check('by the rule, at w = 1 and b = 0', lambda: _near(by_rule_two(1, 0)), (-26, -10))
check('by the rule, at w = 2 and b = 1', lambda: _near(by_rule_two(2, 1)), (2, 2))
check('as measured, at w = -1 and b = 4', lambda: _near(by_rule_two(-1, 4)), _near((partial(error_two, [-1, 4], 0), partial(error_two, [-1, 4], 1))))
check('where both slopes are 0', lambda: _near(by_rule_two(*FLAT)), (0, 0))
```
```done
`w = 2.5` and `b = -0.5`: the line through both points, which is two equations in two unknowns. With many examples no line goes through them all. Then a walk downhill along the slopes finds the lowest place, where the slopes are 0, as Machine learning does.
```
```python answer
def partial(f, point, i, h=1e-5):
    up, down = list(point), list(point)
    up[i] += h
    down[i] -= h
    return (f(up) - f(down)) / (2 * h)


examples = [(3, 7), (1, 2)]


def error_two(point):
    w, b = point
    return sum((w * x + b - y) ** 2 for x, y in examples)


def by_rule_two(w, b):
    for_w, for_b = 0.0, 0.0
    for x, y in examples:
        inside = w * x + b - y
        for_w += 2 * inside * x
        for_b += 2 * inside
    return (for_w, for_b)


FLAT = (2.5, -0.5)
```

# On your own: a rule held against a measurement
## Nothing to begin from
This part ends without a program to begin from.

Here is a function of two inputs:

`f(a, b) = (a² + 3b)³`

It is a cube around an inside, and the inside is a power of `a` with `3b` added.

Write two things:

- `measured(f, point)`: the slopes of any `f` at a point, as a list with one for each input. Each is found by a small step to both sides of that input alone. `f` takes the point as a list.
- `by_rule(a, b)`: the two slopes of the function above, as a list, from the power rule and the chain rule.

Whoever writes a slope by rule checks it like this, every time.

| Inputs | Runs, a step to each side | Runs, a step to one side |
|---:|---:|---:|
| 1 | 2 | 2 |
| 2 | 4 | 3 |
| 5 | 10 | 6 |
| 10 | 20 | 11 |
| 100 | 200 | 101 |
| 1000 | 2000 | 1001 |

**In practice.** Holding a rule against a measurement is called gradient checking, and some libraries have it ready made. It matters because a wrong slope often stops nothing: the program runs to its end, and only its answer is worse.

> **Try it.** Write both. At `a = 2` and `b = -1` the inside is 1. Which of the two slopes is larger there? Decide, then run.

```python start check.py
# Nothing is given. Write measured and by_rule, and print the two side by side here.
```
```python tests
_g = lambda p: (p[0] ** 2 + 3 * p[1]) ** 3


def _left(point):
    measured(_g, point)
    return point


check('measured, a plain function', lambda: [round(one, 5) for one in measured(lambda p: p[0] * p[0] + 3 * p[1], [2, 5])], [4.0, 3.0])
check('measured, three inputs', lambda: [round(one, 5) for one in measured(lambda p: p[0] * p[1] * p[2], [2, 3, 4])], [12.0, 8.0, 6.0])
check('measured leaves the point as it was', lambda: _left([2, -1]), [2, -1])


def _both_sides(point):
    """Whether f is run a step above the point and a step below it, for each input."""
    seen = []
    measured(lambda p: seen.append(list(p)) or 0.0, list(point))
    return all(any(p[i] > at for p in seen) and any(p[i] < at for p in seen) for i, at in enumerate(point))


check('measured takes a step to both sides of each input', lambda: _both_sides([2, -1]))
check('by the rule, at 2 and -1', lambda: list(by_rule(2, -1)), [12, 9])
check('by the rule, at 1 and 1', lambda: list(by_rule(1, 1)), [96, 144])
check('by the rule, at 0 and 2', lambda: list(by_rule(0, 2)), [0, 324])
check('the two agree at 1.5 and 0.5', lambda: [round(a - b, 3) for a, b in zip(measured(_g, [1.5, 0.5]), by_rule(1.5, 0.5))], [0.0, 0.0])
check('and at -1 and 2', lambda: [round(a - b, 3) for a, b in zip(measured(_g, [-1, 2]), by_rule(-1, 2))], [0.0, 0.0])
```
```done
12 against 9. A rule is fast and easy to get wrong. Measuring is slow, and right to a few digits, where the step is neither too small nor too large. Hold each new rule against a measurement once, with a sensible step.
```
```python answer
def measured(f, point, h=1e-5):
    slopes = []
    for i in range(len(point)):
        up, down = list(point), list(point)
        up[i] += h
        down[i] -= h
        slopes.append((f(up) - f(down)) / (2 * h))
    return slopes


def by_rule(a, b):
    inside = a * a + 3 * b
    return [3 * inside ** 2 * 2 * a, 3 * inside ** 2 * 3]
```

## With fewer runs
`measured` runs `f` twice for each input: with a thousand inputs, two thousand runs. A step to one side needs one run for each input, and one more at the point itself, shared by them all.

It is less exact, as the first lesson of this part found. A smaller step makes up for some of that.

> **Then.** Write `cheaper(f, point)`: every slope, with no more runs of `f` than one more than the inputs, each within 0.001 of the rule.

```python start cheaper.py on
runs = [0]


def counted(f):
    """f, counting each time it is run."""
    def run(point):
        runs[0] += 1
        return f(point)
    return run


def cheaper(f, point, h=1e-7):
    """The slopes of f at point, with as few runs of f as can be."""
    return measured(f, point)


g = counted(lambda p: (p[0] ** 2 + 3 * p[1]) ** 3)
runs[0] = 0
slopes = cheaper(g, [1.5, 0.5])
print('cheaper:', [round(one, 4) for one in slopes], 'in', runs[0], 'runs')
print('by rule:', by_rule(1.5, 0.5))
```
```python tests
def _runs(point):
    runs[0] = 0
    cheaper(counted(lambda p: sum(p)), point)
    return runs[0]


_g = lambda p: (p[0] ** 2 + 3 * p[1]) ** 3
check('two inputs, three runs', lambda: _runs([1, 2]), 3)
check('five inputs, six runs', lambda: _runs([1, 2, 3, 4, 5]), 6)
check('within 0.001 of the rule at 1.5 and 0.5', lambda: max(abs(a - b) for a, b in zip(cheaper(_g, [1.5, 0.5]), by_rule(1.5, 0.5))) < 0.001, True)
check('and at -1 and 2', lambda: max(abs(a - b) for a, b in zip(cheaper(_g, [-1, 2]), by_rule(-1, 2))) < 0.001, True)
check('a slope for each input', lambda: len(cheaper(lambda p: p[0] * p[1] * p[2], [2, 3, 4])), 3)
```
```done
Three runs in place of four, and a few digits fewer. A million weights would still take a million runs. Finding every slope for about the cost of a few runs is done backwards, by machine. Backpropagation from scratch builds that.
```
```python answer
def measured(f, point, h=1e-5):
    slopes = []
    for i in range(len(point)):
        up, down = list(point), list(point)
        up[i] += h
        down[i] -= h
        slopes.append((f(up) - f(down)) / (2 * h))
    return slopes


def by_rule(a, b):
    inside = a * a + 3 * b
    return [3 * inside ** 2 * 2 * a, 3 * inside ** 2 * 3]


runs = [0]


def counted(f):
    def run(point):
        runs[0] += 1
        return f(point)
    return run


def cheaper(f, point, h=1e-7):
    here = f(point)
    slopes = []
    for i in range(len(point)):
        moved = list(point)
        moved[i] += h
        slopes.append((f(moved) - here) / h)
    return slopes
```
