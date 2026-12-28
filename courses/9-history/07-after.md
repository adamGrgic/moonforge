workspace: history | A history of mathematics
project: hist7 | 7 · After
in: history | A history of mathematics

# Topology: what stays when shapes bend
**When and where:** in 1750 Euler noticed that for any solid with flat faces and no holes, corners less edges plus faces is 2. In 1895, in Paris, Henri Poincaré's *Analysis Situs* made a field of such questions: **topology**.

**The problem:** what of a shape stays the same when it is stretched and bent, but never torn or glued?

**What changed:** shapes are told apart by numbers that do not change. `V - E + F` is 2 for anything like a sphere, and 0 for anything like a doughnut, however it is drawn. In 1904 Poincaré asked whether, in three dimensions, a shape on which every loop shrinks to a point is a sphere. That was proved in 2003.

> **Try it.** Write `euler(faces)`: find every corner and every edge, each counted once.

```python start shape.py
def euler(faces):
    """V - E + F for a surface made of faces, each a list of its corners in order round it."""
    corners = set()
    edges = set()
    return len(corners) - len(edges) + len(faces)


TETRA = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]]
CUBE = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
N = 4
TORUS = [[(i, j), ((i + 1) % N, j), ((i + 1) % N, (j + 1) % N), (i, (j + 1) % N)]
         for i in range(N) for j in range(N)]
for name, faces in [('four triangles', TETRA), ('a cube', CUBE), ('a doughnut', TORUS)]:
    print(f'{name:15} V - E + F = {euler(faces)}')
```
```python tests
check('four triangles', lambda: euler(TETRA), 2)
check('a cube', lambda: euler(CUBE), 2)
check('a doughnut', lambda: euler(TORUS), 0)
```
```done
A cube and four triangles are the same to topology, and a doughnut is not. Today the same numbers find the shape of data.
```
```python answer
def euler(faces):
    corners = set()
    edges = set()
    for face in faces:
        for i, corner in enumerate(face):
            corners.add(corner)
            edges.add(frozenset((corner, face[(i + 1) % len(face)])))
    return len(corners) - len(edges) + len(faces)


TETRA = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]]
CUBE = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
N = 4
TORUS = [[(i, j), ((i + 1) % N, j), ((i + 1) % N, (j + 1) % N), (i, (j + 1) % N)]
         for i in range(N) for j in range(N)]
```

## Counting the holes
For a surface with `g` holes, corners less edges plus faces is `2 - 2g`. So the number of holes can be read off any net of faces, however it was drawn.

> **Then.** Write `holes(faces)`, from `euler(faces)`.

```python start holes.py on
def holes(faces):
    """How many holes the surface of these faces has."""
    return 0


for name, faces in (('the tetrahedron', TETRA), ('the cube', CUBE), ('the doughnut', TORUS)):
    print(name, 'has', holes(faces), 'holes')
```
```python tests
check('the cube', lambda: holes(CUBE), 0)
check('the doughnut', lambda: holes(TORUS), 1)
check('the tetrahedron', lambda: holes(TETRA), 0)
```
```done
None, none and one, from counting alone. Topology asks what such counts can tell apart, and what they cannot.
```
```python answer
def euler(faces):
    corners = set()
    edges = set()
    for face in faces:
        for i, corner in enumerate(face):
            corners.add(corner)
            edges.add(frozenset((corner, face[(i + 1) % len(face)])))
    return len(corners) - len(edges) + len(faces)


TETRA = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]]
CUBE = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
N = 4
TORUS = [[(i, j), ((i + 1) % N, j), ((i + 1) % N, (j + 1) % N), (i, (j + 1) % N)]
         for i in range(N) for j in range(N)]



def holes(faces):
    return (2 - euler(faces)) // 2
```

# Chance: from a game to a measure
**When and where:** France, 1654. Blaise Pascal and Pierre de Fermat wrote letters on the **problem of points**: a game between two players is stopped before its end. How should the stake be shared, fairly? Christiaan Huygens printed the first book on chance in 1657.

**What changed:** they counted the ways the rest of the game could go, and shared by how many each player wins. For two centuries chance was worked with such rules, without a firm footing. In Moscow, in 1933, Andrey Kolmogorov gave it one: a **probability** is a measure on the set of what can happen, held to three axioms. Statistics and machine learning stand on it.

A needs `a` more rounds and B needs `b`. Each round is even.

> **Try it.** Write `share(a, b)`, A's chance to win: half of each way the next round can go.

```python start points.py
from fractions import Fraction
import random


def share(a, b):
    """The chance that A wins, when A needs a more rounds and B needs b."""
    return Fraction(1, 2)


random.seed(1)
for a, b in [(1, 2), (2, 2), (1, 3), (2, 3)]:
    played = 20000
    won = 0
    for _ in range(played):
        x, y = a, b
        while x and y:
            if random.random() < 0.5:
                x -= 1
            else:
                y -= 1
        won += x == 0
    print(f'A needs {a}, B needs {b}: A should have {share(a, b)}, and won {won / played:.3f}')
```
```python tests
check('A needs 1 and B 2', lambda: share(1, 2), Fraction(3, 4))
check('both need 2', lambda: share(2, 2), Fraction(1, 2))
check('A needs 1 and B 3', lambda: share(1, 3), Fraction(7, 8))
check('A needs 2 and B 3', lambda: share(2, 3), Fraction(11, 16))
```
```done
A fair share is what each would win on average. That idea, the expected value, is what every model trained on data makes small or large.
```
```python answer
from fractions import Fraction


def share(a, b):
    if a == 0:
        return Fraction(1)
    if b == 0:
        return Fraction(0)
    return (share(a - 1, b) + share(a, b - 1)) / 2
```

## Fermat's way
Fermat answered Pascal another way. Play out every round that could still be needed, even past the end, and count the ways A wins: with `a + b - 1` rounds left, every list of wins and losses is as likely as any other.

> **Then.** Write `fermat(a, b)`: of all `2 ** (a + b - 1)` lists of the rounds left, the share in which A wins at least `a` of them. It should agree with `share`.

```python start fermat.py on
def fermat(a, b):
    """A's chance, counting every way the rounds left could go."""
    return Fraction(0)


print('A needs 2, B needs 3:', share(2, 3), 'by rounds,', fermat(2, 3), 'by counting')
```
```python tests
check('2 and 3', lambda: fermat(2, 3), share(2, 3))
check('1 and 1', lambda: fermat(1, 1), Fraction(1, 2))
check('3 and 1', lambda: fermat(3, 1), share(3, 1))
check('they agree everywhere', lambda: all(fermat(a, b) == share(a, b) for a in range(1, 6) for b in range(1, 6)), True)
```
```done
Two ways, one answer, in letters of 1654. Counting equally likely cases, and following the game a round at a time, are still the two ways into most questions of chance.
```
```python answer
from fractions import Fraction


def share(a, b):
    if a == 0:
        return Fraction(1)
    if b == 0:
        return Fraction(0)
    return (share(a - 1, b) + share(a, b - 1)) / 2



import math


def fermat(a, b):
    left = a + b - 1
    ways = sum(math.comb(left, wins) for wins in range(a, left + 1))
    return Fraction(ways, 2 ** left)
```

# Linear algebra meets the computer
**When and where:** solving many equations by elimination is in *The Nine Chapters on the Mathematical Art*, a Chinese book that took its form by about the 1st century CE. The word **matrix** is from 1850, and Arthur Cayley wrote matrices as things to calculate with in 1858.

**What changed:** in the 1940s came electronic computers, which keep only so many digits. In 1947 John von Neumann and Herman Goldstine, and in 1948 Alan Turing, studied how its rounding errors grow during elimination. One lesson: before each step, bring up the row with the largest number in that column.

The program solves `0.00000000000000000001·x + y = 1` and `x + y = 2`, whose answer is very near `x = 1, y = 1`.

> **Try it.** Bring up that row before each step, and see the answer come right.

```python start machines.py
def solve(a, b):
    """Elimination, done on a machine that keeps about 16 digits."""
    n = len(a)
    rows = [list(row) + [rhs] for row, rhs in zip(a, b)]
    for top in range(n):
        # bring the row with the largest number in this column up to the top
        for r in range(top + 1, n):
            f = rows[r][top] / rows[top][top]
            rows[r] = [x - f * y for x, y in zip(rows[r], rows[top])]
    x = [0.0] * n
    for i in reversed(range(n)):
        known = sum(rows[i][j] * x[j] for j in range(i + 1, n))
        x[i] = (rows[i][n] - known) / rows[i][i]
    return x


print('x, y =', solve([[1e-20, 1], [1, 1]], [1, 2]))
```
```python tests
check('the tiny one', lambda: [round(v, 9) for v in solve([[1e-20, 1], [1, 1]], [1, 2])], [1.0, 1.0])
check('a 0 where the first would be', lambda: [round(v, 9) for v in solve([[0, 1], [1, 0]], [2, 3])], [3.0, 2.0])
```
```done
Without the swap, the tiny number was divided by and the answer drowned in rounding. Every library for linear algebra since does this swap.
```
```python answer
def solve(a, b):
    n = len(a)
    rows = [list(row) + [rhs] for row, rhs in zip(a, b)]
    for top in range(n):
        best = max(range(top, n), key=lambda r: abs(rows[r][top]))
        rows[top], rows[best] = rows[best], rows[top]
        for r in range(top + 1, n):
            f = rows[r][top] / rows[top][top]
            rows[r] = [x - f * y for x, y in zip(rows[r], rows[top])]
    x = [0.0] * n
    for i in reversed(range(n)):
        known = sum(rows[i][j] * x[j] for j in range(i + 1, n))
        x[i] = (rows[i][n] - known) / rows[i][i]
    return x
```

## The determinant, on the way
Elimination finds more than the answer. Multiply the numbers left on the diagonal, and change the sign once for every swap: that is the table's **determinant**, which is zero exactly when the equations have no single answer.

> **Then.** Write `determinant(a)`, by the same elimination with swaps.

```python start determinant.py on
def determinant(a):
    """The product of the diagonal after elimination, its sign changed for each swap."""
    return 0.0


print(determinant([[2, 1], [1, 3]]), determinant([[0, 1], [1, 0]]), determinant([[1, 2], [2, 4]]))
```
```python tests
check('two by two', lambda: round(determinant([[2, 1], [1, 3]]), 9), 5.0)
check('one swap', lambda: round(determinant([[0, 1], [1, 0]]), 9), -1.0)
check('no single answer', lambda: round(determinant([[1, 2], [2, 4]]), 9), 0.0)
check('three by three', lambda: round(determinant([[1, 2, 3], [0, 1, 4], [5, 6, 0]]), 9), 1.0)
check('a first column of zeros: no single answer, and nothing to divide by', lambda: round(determinant([[0, 1], [0, 2]]), 9), 0.0)
```
```done
Worked out from its definition, the determinant of 20 equations takes more than two million million million products. On the way through elimination it takes some three thousand.
```
```python answer
def solve(a, b):
    n = len(a)
    rows = [list(row) + [rhs] for row, rhs in zip(a, b)]
    for top in range(n):
        best = max(range(top, n), key=lambda r: abs(rows[r][top]))
        rows[top], rows[best] = rows[best], rows[top]
        for r in range(top + 1, n):
            f = rows[r][top] / rows[top][top]
            rows[r] = [x - f * y for x, y in zip(rows[r], rows[top])]
    x = [0.0] * n
    for i in reversed(range(n)):
        known = sum(rows[i][j] * x[j] for j in range(i + 1, n))
        x[i] = (rows[i][n] - known) / rows[i][i]
    return x



def determinant(a):
    n = len(a)
    rows = [list(map(float, row)) for row in a]
    sign = 1.0
    for top in range(n):
        best = max(range(top, n), key=lambda r: abs(rows[r][top]))
        if rows[best][top] == 0:
            return 0.0
        if best != top:
            rows[top], rows[best] = rows[best], rows[top]
            sign = -sign
        for r in range(top + 1, n):
            f = rows[r][top] / rows[top][top]
            rows[r] = [x - f * y for x, y in zip(rows[r], rows[top])]
    product = sign
    for i in range(n):
        product *= rows[i][i]
    return product
```

# Category theory: arrows first
**When and where:** 1945, in the United States. **Who:** Samuel Eilenberg and Saunders Mac Lane.

**The problem:** the same patterns kept coming back in algebra, in topology and in logic, each proved again in its own words.

**What changed:** a **category** is things, and **arrows** between them, which can be done one after another, in a way that does not depend on how they are grouped, and with an arrow for each thing that does nothing. What a thing is, is read from its arrows. A **functor** carries one category to another and keeps the arrows' pattern. It has since become a language of algebraic geometry, and of programming: types are things, functions are arrows.

Lists are a functor: `lift(f)` does `f` to every item.

> **Try it.** Write `lift(f)`, and see that it keeps the pattern.

```python start arrows.py
def compose(g, f):
    """First f, then g."""
    return lambda x: g(f(x))


def identity(x):
    return x


def lift(f):
    """A function on things made into a function on lists of them."""
    return lambda items: []  # placeholder: replace this line


double = lambda x: 2 * x
one_more = lambda x: x + 1
items = [1, 2, 3]
print('lift(double):', lift(double)(items))
print('lift of both at once:', lift(compose(one_more, double))(items))
print('both lifted, one after another:', compose(lift(one_more), lift(double))(items))
```
```python tests
check('lift(double)', lambda: lift(double)([1, 2, 3]), [2, 4, 6])
check('lift(one_more) of nothing', lambda: lift(one_more)([]), [])
both = lift(compose(one_more, double))([1, 2, 3])
check('it keeps the order of arrows', lambda: both, compose(lift(one_more), lift(double))([1, 2, 3]))
check('and the arrow that does nothing', lambda: lift(identity)([4, 5]), [4, 5])
check('both, as numbers', lambda: both, [3, 5, 7])
```
```done
Map over a list, over an answer that may be missing, over one that comes later: programmers use functors every day, mostly under other names.
```
```python answer
def compose(g, f):
    return lambda x: g(f(x))


def identity(x):
    return x


def lift(f):
    return lambda items: [f(x) for x in items]


double = lambda x: 2 * x
one_more = lambda x: x + 1
```

## An answer that may be missing
An answer that may be missing is `None` or a value. Lifting `f` to it: missing stays missing, and a value is passed through `f`. The same two rules hold as for lists: lifting `identity` changes nothing, and lifting `g` after `f` is lifting each and doing them in turn.

> **Then.** Write `lift_maybe(f)`.

```python start maybe.py on
def lift_maybe(f):
    """f, over an answer that is None or a value."""
    return lambda value: None  # placeholder: replace this line


print(lift_maybe(double)(4), lift_maybe(double)(None))
```
```python tests
check('a value', lambda: lift_maybe(double)(4), 8)
check('missing stays missing', lambda: lift_maybe(double)(None), None)
check('identity changes nothing', lambda: [lift_maybe(identity)(x) for x in (3, None)], [3, None])
check('in turn', lambda: [lift_maybe(compose(double, one_more))(x) for x in (3, None)], [compose(lift_maybe(double), lift_maybe(one_more))(x) for x in (3, None)])
```
```done
The same two rules as for lists, and a different shape. Category theory names what the two have in common, a functor, and every language that has `map` uses it.
```
```python answer
def compose(g, f):
    return lambda x: g(f(x))


def identity(x):
    return x


def lift(f):
    return lambda items: [f(x) for x in items]


double = lambda x: 2 * x
one_more = lambda x: x + 1



def lift_maybe(f):
    return lambda value: None if value is None else f(value)
```

# What is still open
**When and where:** Paris, 1900. David Hilbert gave 23 problems for the century to come, and more came after.

- Fermat wrote, around 1637, that he had a proof that `xⁿ + yⁿ = zⁿ` has no answer in whole numbers above 0 for `n` above 2. It was proved in 1994.
- Open: the **Riemann hypothesis**, from 1859, on where the primes lie.
- Open: **P against NP**, from 1971: is every problem whose answer is quick to check quick to solve?
- In 2000 a prize of a million dollars was offered for each of seven problems. One is solved.

One anyone can try: take a number. Halve it if even; if odd, take three times it and 1 more. Does it always reach 1? Computers have checked every number below 2⁶⁸.

> **Try it.** Write `steps(n)`, and find the number below 10,000 that takes longest.

```python start open.py
def steps(n):
    """How many steps n takes to reach 1."""
    return 0


for n in range(1, 61):
    print('@line steps/n', n, steps(n))
longest = max(range(1, 10000), key=steps)
print('the longest below 10,000:', longest, 'with', steps(longest), 'steps')
```
```python tests
check('1 is there already', lambda: steps(1), 0)
check('6, 3, 10, 5, 16, 8, 4, 2, 1', lambda: steps(6), 8)
check('27', lambda: steps(27), 111)
check('the longest below 10,000', lambda: longest, 6171)
```
```done
A rule a child can follow, and nobody can prove where it goes. Mathematics is far from finished.
```
```python answer
def steps(n):
    count = 0
    while n != 1:
        n = n // 2 if n % 2 == 0 else 3 * n + 1
        count += 1
    return count


longest = max(range(1, 10000), key=steps)
```

## How high it climbs
Before it comes down, a number may climb far. 27 rises above nine thousand before it falls to 1.

| Start | Highest point |
|---:|---:|
| 7 | 52 |
| 27 | 9232 |
| 97 | 9232 |

> **Then.** Write `peak(n)`: the highest number the rule reaches from `n`.

```python start peak.py on
def peak(n):
    """The highest number reached on the way from n to 1."""
    return 0  # placeholder: replace this line


print('27 climbs to', peak(27))
print('below 10,000 the highest climb starts at', max(range(1, 10000), key=peak))
```
```python tests
check('7', lambda: peak(7), 52)
check('27', lambda: peak(27), 9232)
check('one goes nowhere', lambda: peak(1), 1)
check('a power of two only falls', lambda: peak(64), 64)
```
```done
Checked by computer for every start up to past 10²⁰, every one has come down. That is evidence, not proof, and this is still open.
```
```python answer
def steps(n):
    count = 0
    while n != 1:
        n = n // 2 if n % 2 == 0 else 3 * n + 1
        count += 1
    return count


longest = max(range(1, 10000), key=steps)



def peak(n):
    high = n
    while n != 1:
        n = n // 2 if n % 2 == 0 else 3 * n + 1
        high = max(high, n)
    return high
```

<!-- cell -->

## After, in order
```diagram
down
title: Some threads since, each a field of its own
chance[1654 on: chance, from Pascal and Fermat]:::1 --> top[1750s on: topology, from Euler's count]:::0
top --> lin[1940s on: linear algebra on computers]:::2
lin --> cat[1945 on: category theory]:::3
cat --> open(Still open: the 3n + 1 problem):::5
```
