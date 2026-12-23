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
    return lambda items: items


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
