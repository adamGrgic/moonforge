workspace: history | A history of mathematics
project: hist4 | 4 · The calculus
in: history | A history of mathematics

# Descartes puts numbers on the plane
**When and where:** 1637, the Dutch Republic. **Who:** René Descartes, in *La Géométrie*, printed with his *Discourse on Method*. Pierre de Fermat had the same idea about the same time; it went round in letters and was printed only after his death.

**The problem:** Greek geometry solved each figure with a construction of its own, by ruler and compass.

**What changed:** **coordinates**. A point is a pair of numbers, and a curve is an equation. The circle of radius 5 is `x² + y² = 25`, a line is `y = m·x + c`, and where they meet is the answer of both. Geometry became algebra, and algebra could be drawn.

> **Try it.** Write `meet(m, c, r)`. Put the line into the circle: `(1 + m²)·x² + 2·m·c·x + (c² - r²) = 0`, a quadratic.

```python start coords.py
import math


def meet(m, c, r):
    """Where y = m·x + c meets x² + y² = r², as (x, y), the smaller x first."""
    return []


for i in range(73):
    t = i * math.pi / 36
    print('@dot plane/circle', 5 * math.cos(t), 5 * math.sin(t))
for x in range(-6, 7):
    print('@dot plane/line', x, x + 1)
for x, y in meet(1, 1, 5):
    print('@dot plane/meet', x, y)
print('they meet at', meet(1, 1, 5))
```
```python tests
near = lambda points: [(round(x, 6), round(y, 6)) for x, y in points]
check('y = x + 1 and the circle of 5', lambda: near(meet(1, 1, 5)), [(-4.0, -3.0), (3.0, 4.0)])
check('a line that misses', lambda: meet(0, 10, 5), [])
check('a line that touches once', lambda: near(meet(0, 5, 5)), [(0.0, 5.0)])
```
```done
Every picture on a screen since is this: shapes as equations, worked out as numbers.
```
```python answer
import math


def meet(m, c, r):
    a, b, k = 1 + m * m, 2 * m * c, c * c - r * r
    d = b * b - 4 * a * k
    if d < 0:
        return []
    xs = sorted({(-b - math.sqrt(d)) / (2 * a), (-b + math.sqrt(d)) / (2 * a)})
    return [(x, m * x + c) for x in xs]
```

## Where a line only touches
Between a line that cuts the circle twice and one that misses it lies one that touches it once: a **tangent**. There the quadratic has one root, and the number under its root is 0.

Finding tangents was the problem that led Descartes, Fermat and then Newton to the calculus.

> **Then.** Write `touching(m, r)`: the `c` above zero for which the line `y = m·x + c` just touches the circle of radius `r`, from that number being 0.

```python start tangent.py on
def touching(m, r):
    """The c > 0 at which y = m·x + c touches the circle of radius r once."""
    return 0.0


c = touching(1, 1)
print('c =', c, ' meets at', meet(1, c, 1))
```
```python tests
check('a flat line touches at the top', lambda: touching(0, 2), 2.0)
check('a slope of 1', lambda: touching(1, 1), 2 ** 0.5)
check('it meets once', lambda: len(meet(3, touching(3, 5) + 1e-9, 5)) <= 2 and len(meet(3, touching(3, 5) - 1e-6, 5)) == 2, True)
```
```done
`c = r·√(1 + m²)`. A question about a picture became a question about one number being zero, which is what Descartes promised.
```
```python answer
import math


def meet(m, c, r):
    a, b, k = 1 + m * m, 2 * m * c, c * c - r * r
    d = b * b - 4 * a * k
    if d < 0:
        return []
    xs = sorted({(-b - math.sqrt(d)) / (2 * a), (-b + math.sqrt(d)) / (2 * a)})
    return [(x, m * x + c) for x in xs]



def touching(m, r):
    return r * math.sqrt(1 + m * m)
```

# Newton, Leibniz, and change by small steps
**When and where:** Isaac Newton worked it out in England in the 1660s and printed little of it for decades. Gottfried Wilhelm Leibniz found it on his own in the 1670s and printed it first, in 1684 and 1686. A long and bitter quarrel over who came first followed; both are now credited.

**The problems:** how fast something moves at one instant, and the area under a curve.

**What changed:** two ways of thinking in small steps. The **slope**: how much `f` changes over a tiny step, divided by the step. The **area**: many thin strips, added up. And the surprise that ties them: each undoes the other. The signs `dy/dx` and `∫` are Leibniz's.

> **Try it.** Write `area(f, a, b)`: `n` thin strips, each as high as `f` at its middle.

```python start calculus.py
import math


def slope(f, x, h=1e-6):
    return (f(x + h) - f(x - h)) / (2 * h)


def area(f, a, b, n=1000):
    """The area under f from a to b, as n thin strips."""
    return 0.0


f = lambda x: x * x
for i in range(31):
    x = i / 10
    print('@line square/f', x, f(x))
    print('@line square/slope', x, slope(f, x))
    print('@line square/area', x, area(f, 0, x))
print('the area under x² from 0 to 3:', area(f, 0, 3))
```
```python tests
check('under x² from 0 to 3', lambda: abs(area(f, 0, 3) - 9) < 1e-4)
check('under cos from 0 to π/2', lambda: abs(area(math.cos, 0, math.pi / 2) - 1) < 1e-5)
check('under x² from 1 to 3, not begun at 0: 9 less 1/3', lambda: abs(area(f, 1, 3) - 26 / 3) < 1e-4)
check('the slope of the area is f itself', lambda: abs(slope(lambda x: area(f, 0, x), 2) - 4) < 1e-3)
```
```done
The slope of the area is the curve. That is the fundamental theorem of calculus, and every physics after it stands on it.
```
```python answer
import math


def slope(f, x, h=1e-6):
    return (f(x + h) - f(x - h)) / (2 * h)


def area(f, a, b, n=1000):
    width = (b - a) / n
    return sum(f(a + (i + 0.5) * width) for i in range(n)) * width


f = lambda x: x * x
```

## How fast the strips close in
Strips as high as the curve at their middle are a guess, and a good one. Double the strips, and the error does not halve: it falls to a quarter.

> **Then.** Write `error(n)`: how far the area of `x²` from 0 to 1 with `n` strips is from the true `1/3`. Then see by how much doubling `n` shrinks it.

```python start error.py on
def error(n):
    """How far area(f, 0, 1, n) is from 1/3."""
    return 0.0


for n in (10, 20, 40, 80):
    shrinks = error(n) / error(2 * n) if error(2 * n) else '-'
    print(n, 'strips: off by', error(n), ' doubling shrinks it', shrinks, 'times')
```
```python tests
check('ten strips', lambda: error(10), abs(area(f, 0, 1, 10) - 1 / 3))
check('a quarter each doubling', lambda: round(error(10) / error(20)), 4)
check('never below zero', lambda: error(7) >= 0, True)
```
```done
A quarter for each doubling: the error goes as one over the square of the strips. Ways that close in faster, by a sixteenth, came with Simpson in the 1700s.
```
```python answer
import math


def slope(f, x, h=1e-6):
    return (f(x + h) - f(x - h)) / (2 * h)


def area(f, a, b, n=1000):
    width = (b - a) / n
    return sum(f(a + (i + 0.5) * width) for i in range(n)) * width


f = lambda x: x * x



def error(n):
    return abs(area(f, 0, 1, n) - 1 / 3)
```

# Newton's method
**When and where:** England, about 1669. Newton showed it on the equation `x³ - 2x - 5 = 0` in a work passed round in writing. Joseph Raphson printed a simpler form in 1690, and the form with the slope, as it is taught now, came in the 1700s.

**The problem:** most equations have no formula for their roots.

**What changed:** a way to close in on a root as far as one likes. At a guess `x`, follow the tangent of `f` down to where it crosses 0. That is the next guess:

`x - f(x) / slope(f, x)`

Close to a root, the right digits about double each step. Computers still find square roots, and solve the equations of physics, this way.

> **Try it.** Write `step(f, x)`, and watch it reach Newton's root in a few steps.

```python start newton.py
def slope(f, x, h=1e-6):
    return (f(x + h) - f(x - h)) / (2 * h)


def step(f, x):
    """Where the tangent of f at x crosses 0."""
    return 0.0  # placeholder: replace this line


f = lambda x: x ** 3 - 2 * x - 5     # the equation Newton showed it on
x = 2.0
for n in range(6):
    print(f'step {n}: x = {x:.12f}, f(x) = {f(x):.2e}')
    x = step(f, x)
```
```python tests
check('one step for x² - 2 from 1', lambda: step(lambda x: x * x - 2, 1.0), 1.5)
check('the root of x³ - 2x - 5', lambda: abs(x - 2.0945514815423265) < 1e-9)
```
```done
Six steps for twelve digits. The tablet's root of two, earlier in this course, was the same method for one equation.
```
```python answer
def slope(f, x, h=1e-6):
    return (f(x + h) - f(x - h)) / (2 * h)


def step(f, x):
    return x - f(x) / slope(f, x)


f = lambda x: x ** 3 - 2 * x - 5
x = 2.0
for n in range(6):
    x = step(f, x)
```

## A bad first guess
Newton's method needs a guess near the root. From a guess where the curve is nearly flat, the tangent runs far off, and the next guess lands anywhere.

> **Then.** Write `count(x, eps=1e-12)`: how many steps from `x` until `f(x)` is within `eps` of zero, or `None` after 100. Try starting at 2, at 0.8 and at 0.82.

```python start start.py on
def count(x, eps=1e-12):
    """Steps of Newton's method from x until |f(x)| < eps, or None after 100."""
    return None


for start in (2.0, 0.8, 0.82):
    print('from', start, ':', count(start), 'steps')
```
```python tests
check('from 2', lambda: count(2.0), 4)
check('far off at first', lambda: count(0.8) > count(2.0), True)
check('already there', lambda: count(2.0945514815423265), 0)


def _gives_up():
    """On the curve e to the x every step of Newton's goes 1 to the left. From 0 it takes 101 to come
    below e to the -100.5, one more than it may."""
    import math
    global f
    kept, f = f, math.exp
    try:
        return count(0.0, math.exp(-100.5))
    finally:
        f = kept


check('one that would take 101 steps: None after 100', _gives_up, None)
```
```done
From 2 it takes four steps. From near 0.8, where the curve is flat, the first step throws the guess far away, and it takes many more to come back. Good methods first find a rough place, and only then use Newton's.
```
```python answer
def slope(f, x, h=1e-6):
    return (f(x + h) - f(x - h)) / (2 * h)


def step(f, x):
    return x - f(x) / slope(f, x)


f = lambda x: x ** 3 - 2 * x - 5
x = 2.0
for n in range(6):
    x = step(f, x)



def count(x, eps=1e-12):
    for steps in range(101):
        if abs(f(x)) < eps:
            return steps
        x = step(f, x)
    return None
```

# Euler and the Basel problem
**When and where:** the 1700s, Basel, St Petersburg and Berlin. **Who:** Leonhard Euler (1707 to 1783), who wrote more mathematics than anyone before him, and went on after he lost his sight.

**The problem:** what is `1 + 1/4 + 1/9 + 1/16 + …`, the sum of one over every square? It was asked in 1650, and the best mathematicians of Basel had failed at it.

**What changed:** in 1734 Euler found that it is `π² / 6`. His first argument made leaps that were justified only later. He also wrote `e^(ix) = cos x + i sin x`, gave us the signs `f(x)`, `e` and `i`, and with the bridges of Königsberg in 1736 began graph theory.

> **Try it.** Write `basel(n)`, the sum up to `1/n²`. How many terms give four right digits?

```python start euler.py
import cmath
import math


def basel(n):
    """1 + 1/4 + 1/9 + ... up to 1/n²."""
    return 0.0


for n in [10, 100, 1000, 10000]:
    print(f'{n:6} terms: {basel(n):.8f}')
print(f'pi² / 6     : {math.pi ** 2 / 6:.8f}')
print('e to the i·pi, plus 1:', cmath.exp(1j * math.pi) + 1)
```
```python tests
check('one term', lambda: basel(1), 1.0)
check('three terms', lambda: basel(3), 1 + 1 / 4 + 1 / 9)
check('a hundred thousand terms', lambda: abs(basel(100000) - math.pi ** 2 / 6) < 1e-4)
```
```done
The sum creeps: n terms leave it about 1/n short. Euler found a way to speed it up, and knew its first six digits before he knew it was π² / 6.
```
```python answer
import cmath
import math


def basel(n):
    return sum(1 / (k * k) for k in range(1, n + 1))
```

## Add what is missing
If n terms leave the sum about `1/n` short, add `1/n` back. Better still, `1/n - 1/(2n²)`. Euler did sums of this kind by hand, to many digits, before he knew the answer was `π²/6`.

> **Then.** Write `basel_mended(n)`: `basel(n)` and `1/n - 1/(2n²)` more. How many terms does it need for six right digits?

```python start mended.py on
def basel_mended(n):
    """basel(n), with what the rest of the sum comes to, about."""
    return basel(n)


for n in (10, 100, 1000):
    plain, mended = abs(basel(n) - math.pi ** 2 / 6), abs(basel_mended(n) - math.pi ** 2 / 6)
    print(n, 'terms:', plain, 'off; mended:', mended)
```
```python tests
check('ten terms', lambda: basel_mended(10), basel(10) + 1 / 10 - 1 / 200)
check('a hundred terms give six digits', lambda: abs(basel_mended(100) - math.pi ** 2 / 6) < 1e-6, True)
check('far closer than the plain sum', lambda: abs(basel_mended(10) - math.pi ** 2 / 6) < abs(basel(10) - math.pi ** 2 / 6) / 100, True)
```
```done
Ten terms mended are as close as thousands plain. Knowing how a sum goes on is often worth more than adding more of it.
```
```python answer
import cmath
import math


def basel(n):
    return sum(1 / (k * k) for k in range(1, n + 1))



def basel_mended(n):
    return basel(n) + 1 / n - 1 / (2 * n * n)
```

<!-- cell -->

## The calculus, in order
```diagram
down
title: From curves as equations to change by small steps
descartes[1637: Descartes puts numbers on the plane]:::0 --> newton[1660s and 1670s: Newton and Leibniz]:::1
newton --> method[1669 and after: Newton's method]:::2
method --> euler[1734: Euler sums the Basel problem]:::3
```
