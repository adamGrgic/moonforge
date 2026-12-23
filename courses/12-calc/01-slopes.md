workspace: calc | Calculus and optimisation
project: calc1 | 1 · Slopes

# The slope at a point
A car's speed is how fast its distance changes. A hill's steepness is how fast its height changes. Both are a **slope**: how much what comes out of a function moves when what goes in moves a little.

To measure it at `x`, step a small `h` to each side and compare:

`slope = (f(x + h) - f(x - h)) / (2 · h)`

Rise over run. With a small `h` it is near the slope **at** the point, which is called the **derivative**.

Learning is made of this. A network asks of every weight: if you moved a little, how much would the loss move? Then each weight moves the way that makes the loss smaller.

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

# Slopes without measuring
Measuring a slope runs the function twice for every input. With a million weights, that is two million runs. For most functions the slope can be **written down** instead, from a few rules.

- A constant has slope 0, and `x` has slope 1.
- **The power rule**: `xⁿ` has slope `n · xⁿ⁻¹`. The power comes down in front, and goes down by one.
- A number in front stays: `5 · x²` has slope `5 · 2 · x`.
- A sum has the sum of the slopes.

So `1 + 3x + 2x²` has slope `3 + 4x`.

Here a polynomial is the list of its numbers, lowest power first: `[1, 3, 2]`.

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

# Functions inside functions
Most functions are made of others: `(3x + 1)²` is a square around `3x + 1`. How fast does the whole of it change?

Think of gears. When `x` moves a little, the inside moves 3 times as far. The square then moves `2 · inside` times as far as the inside did. So the whole moves `2 · (3x + 1) · 3` times as far as `x`.

That is the **chain rule**: multiply the slopes, the outer one taken **at the value of the inside**.

`slope of f(g(x)) = f'(g(x)) · g'(x)`

A network is functions inside functions, a hundred deep. Its slopes are found with this one rule, used again and again.

> **Try it.** Finish `inside(outer, inner)`. A function is a pair here, itself and its slope, and so is what comes back.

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

# One slope for each input
A function may take several inputs: how wrong a line is depends on its slope `w` and on its height `b`. Then it has a slope **for each input**: move that one a little, and hold the others still. Each is a **partial derivative**.

Take one example, `x = 3` and `y = 7`. The error is `(w · 3 + b - 7)²`: a square around an inside. By the chain rule its slopes are

- for `w`: `2 · inside · 3`, since the inside moves 3 times as far as `w` does,
- for `b`: `2 · inside · 1`.

Machine learning calls this the slope on paper, and finds its line with it.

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

# On your own: a rule held against a measurement
This part ends without a program to begin from.

Here is a function of two inputs:

`f(a, b) = (a² + 3b)³`

It is a cube around an inside, and the inside is a power of `a` with `3b` added.

Write two things:

- `measured(f, point)`: the slopes of any `f` at a point, as a list with one for each input. Each is found by a small step to both sides of that input alone. `f` takes the point as a list.
- `by_rule(a, b)`: the two slopes of the function above, as a list, from the power rule and the chain rule.

Whoever writes a slope by rule checks it like this, every time.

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
check('by the rule, at 2 and -1', lambda: list(by_rule(2, -1)), [12, 9])
check('by the rule, at 1 and 1', lambda: list(by_rule(1, 1)), [96, 144])
check('by the rule, at 0 and 2', lambda: list(by_rule(0, 2)), [0, 324])
check('the two agree at 1.5 and 0.5', lambda: [round(a - b, 3) for a, b in zip(measured(_g, [1.5, 0.5]), by_rule(1.5, 0.5))], [0.0, 0.0])
check('and at -1 and 2', lambda: [round(a - b, 3) for a, b in zip(measured(_g, [-1, 2]), by_rule(-1, 2))], [0.0, 0.0])
```
```done
12 against 9. A rule is fast and easy to get wrong. Measuring is slow, and right to a few digits, where the step is neither too small nor too large. With a step of 0.1 the slope of x³ at 1 comes out 3.01, where it is 3. With a step of 1e-20 the slope of x² at 1 comes out 0, where it is 2: so small a step is lost when the machine rounds, as Numbers on a machine shows. Hold each new rule against a measurement once, with a sensible step. The next parts of this course are not written yet.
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
