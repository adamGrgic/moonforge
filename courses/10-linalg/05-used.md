workspace: linalg | Linear algebra
project: la5 | 5 · Where it is used

# The best line through points
## No line goes through them all
Six points lie nearly on a line, but not quite. A line is `y = w · x + c`: `w` is its slope, `c` its height at 0. Each row of `A` is `[x, 1]`, and we want `w` and `c` with `A · [w, c] = y`. Six equations, two unknowns: there is no exact answer.

<!-- cell -->

**Least squares** takes the `w` and `c` that make the sum of the squared misses smallest. At that line the misses, taken as one list, are at a right angle to both columns of `A`: their dot product with each is 0. Were one not 0, a small change of `w` or `c` would make the sum smaller. That gives a small square system, the **normal equations**:

`Aᵀ · A · [w, c] = Aᵀ · y`

`Aᵀ` is the **transpose** of `A`: its rows made into columns. `Aᵀ · A` is only two by two, however many points there are.

![Least squares: each miss is the side of a square, and the line is the one whose squares add up to the least](figures/squares.svg)

**In practice.** The numbers of a best line do not show how the points lie. Anscombe's quartet is four sets of points with nearly the same best line. One of them bends, and in another a single point sets the slope.

> **Try it.** Write `transpose(m)`: what is at row `i`, column `j` goes to row `j`, column `i`.

```python start fit.py
def transpose(m):
    """Rows become columns."""
    return [[0] * len(m) for _ in m[0]]


def matmul(a, b):
    return [[sum(x * y for x, y in zip(row, col)) for col in zip(*b)] for row in a]


def solve2(m, v):
    (a, b), (c, d) = m
    det = a * d - b * c
    if det == 0:
        return [0.0, 0.0]
    return [(v[0] * d - b * v[1]) / det, (a * v[1] - c * v[0]) / det]


xs = [1, 2, 3, 4, 5, 6]
ys = [2.1, 3.9, 6.2, 7.8, 10.1, 12.0]
A = [[x, 1] for x in xs]
At = transpose(A)
w, c = solve2(matmul(At, A), [row[0] for row in matmul(At, [[y] for y in ys])])
for x, y in zip(xs, ys):
    print('@dot fit/points', x, y)
    print('@dot fit/line', x, w * x + c)
print(f'y = {w:.3f} x + {c:.3f}')
```
```python tests
check('a 2 by 3 matrix', lambda: [list(row) for row in transpose([[1, 2, 3], [4, 5, 6]])], [[1, 4], [2, 5], [3, 6]])
check('one row becomes one column', lambda: [list(row) for row in transpose([[1, 2, 3]])], [[1], [2], [3]])
check('the line it finds', lambda: (round(w, 3), round(c, 3)), (1.991, 0.047))
```
```done
Fitting, from a line through points to the first models of machine learning, is this: a matrix, its transpose and one solve.
```
```python answer
def transpose(m):
    return [[row[j] for row in m] for j in range(len(m[0]))]


def matmul(a, b):
    return [[sum(x * y for x, y in zip(row, col)) for col in zip(*b)] for row in a]


def solve2(m, v):
    (a, b), (c, d) = m
    det = a * d - b * c
    if det == 0:
        return [0.0, 0.0]
    return [(v[0] * d - b * v[1]) / det, (a * v[1] - c * v[0]) / det]


xs = [1, 2, 3, 4, 5, 6]
ys = [2.1, 3.9, 6.2, 7.8, 10.1, 12.0]
A = [[x, 1] for x in xs]
At = transpose(A)
w, c = solve2(matmul(At, A), [row[0] for row in matmul(At, [[y] for y in ys])])
```
```python answer zipped
def transpose(m):
    return list(zip(*m))


def matmul(a, b):
    return [[sum(x * y for x, y in zip(row, col)) for col in zip(*b)] for row in a]


def solve2(m, v):
    (a, b), (c, d) = m
    det = a * d - b * c
    if det == 0:
        return [0.0, 0.0]
    return [(v[0] * d - b * v[1]) / det, (a * v[1] - c * v[0]) / det]


xs = [1, 2, 3, 4, 5, 6]
ys = [2.1, 3.9, 6.2, 7.8, 10.1, 12.0]
A = [[x, 1] for x in xs]
At = transpose(A)
w, c = solve2(matmul(At, A), [row[0] for row in matmul(At, [[y] for y in ys])])
```

## One point far off
Least squares squares each miss. A point twice as far from the line counts four times as much, so one point far off can pull the whole line round to it.

Say the last measurement was written down wrong: 30 in place of 12.

> **Then.** Change the last of `ys` to 30. Before you run it, decide in `DOUBLES` whether the slope `w` will more than double.

```python start outlier.py on
ys = [2.1, 3.9, 6.2, 7.8, 10.1, 12.0]
w2, c2 = solve2(matmul(At, A), [row[0] for row in matmul(At, [[y] for y in ys])])

# Decided before the run: does w more than double? True or False.
DOUBLES = None

for x, y in zip(xs, ys):
    print('@dot outlier/points', x, y)
    print('@dot outlier/line', x, w2 * x + c2)
print(f'before: y = {w:.3f} x + {c:.3f}   now: y = {w2:.3f} x + {c2:.3f}')
```
```python tests
check('the last point is 30', lambda: ys[-1], 30)
check('the others are as they were', lambda: ys[:-1], [2.1, 3.9, 6.2, 7.8, 10.1])
check('True or False, decided before it ran', lambda: DOUBLES in (True, False))
check('the slope now', lambda: round(w2, 3), 4.563)
```
```done
From 1.99 to 4.56, for one point. The line now misses five good points to come nearer one bad one. Look at the points before you fit them: one wrong number can outweigh all the right ones.
```
```python answer
def transpose(m):
    return [[row[j] for row in m] for j in range(len(m[0]))]


def matmul(a, b):
    return [[sum(x * y for x, y in zip(row, col)) for col in zip(*b)] for row in a]


def solve2(m, v):
    (a, b), (c, d) = m
    det = a * d - b * c
    if det == 0:
        return [0.0, 0.0]
    return [(v[0] * d - b * v[1]) / det, (a * v[1] - c * v[0]) / det]


xs = [1, 2, 3, 4, 5, 6]
ys = [2.1, 3.9, 6.2, 7.8, 10.1, 12.0]
A = [[x, 1] for x in xs]
At = transpose(A)
w, c = solve2(matmul(At, A), [row[0] for row in matmul(At, [[y] for y in ys])])

ys = [2.1, 3.9, 6.2, 7.8, 10.1, 30]
w2, c2 = solve2(matmul(At, A), [row[0] for row in matmul(At, [[y] for y in ys])])

DOUBLES = True
```
```python answer guessed-that-it-does-not
def transpose(m):
    return [[row[j] for row in m] for j in range(len(m[0]))]


def matmul(a, b):
    return [[sum(x * y for x, y in zip(row, col)) for col in zip(*b)] for row in a]


def solve2(m, v):
    (a, b), (c, d) = m
    det = a * d - b * c
    return [(v[0] * d - b * v[1]) / det, (a * v[1] - c * v[0]) / det]


xs = [1, 2, 3, 4, 5, 6]
A = [[x, 1] for x in xs]
At = transpose(A)

ys = [2.1, 3.9, 6.2, 7.8, 10.1, 30]
w2, c2 = solve2(matmul(At, A), [row[0] for row in matmul(At, [[y] for y in ys])])

DOUBLES = False
```

## A curve by the same sum
These points bend, and no line fits them well. A curve `a·x² + b·x + c` might. It looks like another problem, and it is not: the unknowns `a`, `b` and `c` are still only multiplied by numbers and added. Each row of the matrix becomes `[x², x, 1]`.

So it is the same least squares, with a three by three system to solve in place of a two by two.

> **Then.** Write `design(xs)`, the matrix with such a row for each `x`. The rest is written.

```python start curve.py on
def solve(a, b):
    """Solves a x = b by elimination, as in Solving."""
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
        x[i] = (rows[i][n] - sum(rows[i][j] * x[j] for j in range(i + 1, n))) / rows[i][i]
    return x


def design(xs):
    """A row [x², x, 1] for each x."""
    return [[x, 1] for x in xs]


def at(fitted, x):
    """The fitted curve at x: its numbers are for the highest power first."""
    return sum(k * x ** p for k, p in zip(fitted, range(len(fitted) - 1, -1, -1)))


bent = [1.9, 3.5, 6.5, 10.1, 15.1, 20.7]
D = design(xs)
Dt = transpose(D)
fitted = solve(matmul(Dt, D), [row[0] for row in matmul(Dt, [[y] for y in bent])])
for x, y in zip(xs, bent):
    print('@dot curve/points', x, y)
for i in range(21):
    print('@dot curve/fit', 1 + i / 4, at(fitted, 1 + i / 4))
print('the fit:', [round(one, 3) for one in fitted])
```
```python tests
check('a row for x = 2', lambda: design([2]), [[4, 2, 1]])
check('a row for each x', lambda: len(design(xs)), 6)
check('the curve it finds', lambda: [round(one, 3) for one in fitted], [0.5, 0.283, 1.06])
check('and it passes near every point', lambda: max(abs(at(fitted, x) - y) for x, y in zip(xs, bent)) < 0.2, True)
```
```done
A curve, by the same sum as a line. "Linear" in least squares is about the unknowns, not the shape: any mix of fixed curves can be fitted so, waves among them.
```
```python answer
def transpose(m):
    return [[row[j] for row in m] for j in range(len(m[0]))]


def matmul(a, b):
    return [[sum(x * y for x, y in zip(row, col)) for col in zip(*b)] for row in a]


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
        x[i] = (rows[i][n] - sum(rows[i][j] * x[j] for j in range(i + 1, n))) / rows[i][i]
    return x


def design(xs):
    return [[x * x, x, 1] for x in xs]


def at(fitted, x):
    return sum(k * x ** p for k, p in zip(fitted, range(len(fitted) - 1, -1, -1)))


xs = [1, 2, 3, 4, 5, 6]
bent = [1.9, 3.5, 6.5, 10.1, 15.1, 20.7]
D = design(xs)
Dt = transpose(D)
fitted = solve(matmul(Dt, D), [row[0] for row in matmul(Dt, [[y] for y in bent])])
```

# A layer of a neural network
## A matrix, then a bend
A layer of a neural network is a matrix times a vector, and then a bend: every number below 0 is made 0. That bend is called **ReLU**. Without it, layer after layer would be only one matrix, a product of the others.

- Each row of the matrix is one neuron: its weights, in a dot product with the input.
- Many inputs worked out together are a **batch**. They are put side by side, as the **columns** of a matrix. Then the whole batch is one matrix times matrix.

So running and training a network is mostly matrix multiply, which is why it is done on graphics cards. The weights here are chosen by hand to say whether one of two inputs is 1, but not both.

```diagram
across
title: The layer of this lesson: two inputs and a 1, two neurons that bend, one output
x1[First input]:::0 --> h1(h1 bends at 0):::2
x2[Second input]:::0 --> h1
x1 --> h2(h2 bends at 0):::2
x2 --> h2
one[A 1]:::7 -- weight minus 1 --> h2
h1 -- weight 1 --> out[Out]:::3
h2 -- weight minus 2 --> out
```

**In practice.** A neuron whose sum is below 0 for every input always gives 0. While that lasts, training cannot improve its weights, since a small change to them changes nothing. This is known as the dying ReLU problem.

> **Try it.** Make `layer(w, x)` make every number below 0 into 0.

```python start layer.py
def matmul(a, b):
    return [[sum(x * y for x, y in zip(row, col)) for col in zip(*b)] for row in a]


def layer(w, x):
    """w times x, and then every number below 0 made 0."""
    return matmul(w, x)


W1 = [[1, 1, 0],
      [1, 1, -1]]
W2 = [[1, -2]]
X = [[0, 1, 0, 1],     # the first input of four examples, one in each column
     [0, 0, 1, 1],     # the second
     [1, 1, 1, 1]]     # a 1, so that a row can add a number of its own
H = layer(W1, X)
out = matmul(W2, H)
print('@grid hidden', H)
print('one of them, but not both:', out[0])
```
```python tests
check('below 0 is 0', lambda: layer([[1, -1]], [[2], [3]]), [[0]])
check('above 0 is kept', lambda: layer([[1, 1]], [[2], [3]]), [[5]])
check('the hidden layer', lambda: H, [[0, 1, 1, 2], [0, 0, 0, 1]])
check('one, but not both', lambda: out[0], [0, 1, 1, 0])
```
```done
Two matrices and one bend, and it does what no single matrix can. Learning, in the neural network course, is finding such weights by itself.
```
```python answer
def matmul(a, b):
    return [[sum(x * y for x, y in zip(row, col)) for col in zip(*b)] for row in a]


def layer(w, x):
    return [[max(0, v) for v in row] for row in matmul(w, x)]


W1 = [[1, 1, 0],
      [1, 1, -1]]
W2 = [[1, -2]]
X = [[0, 1, 0, 1],
     [0, 0, 1, 1],
     [1, 1, 1, 1]]
H = layer(W1, X)
out = matmul(W2, H)
```

## Without the bend
Take ReLU out, and the two layers are `W2 × (W1 × X)`. The brackets may move, so that is `(W2 × W1) × X`: one matrix, the product of the two.

One matrix makes each output some of the first input, some of the second, and a number. Try on paper to make such a sum say 0, 1, 1 and 0 for the four examples. It cannot be done.

> **Then.** Work out `ONE` on paper: the single matrix that the two layers come to without the bend. Run it to see that the two agree.

```python start straight.py on
def straight(w, x):
    """w times x, with nothing bent."""
    return matmul(w, x)


# The one matrix that W1 and then W2 come to, with nothing bent.
ONE = [[0, 0, 0]]

print('two layers, nothing bent:', matmul(W2, straight(W1, X))[0])
print('one matrix:              ', matmul(ONE, X)[0])
```
```python tests
check('the one matrix', lambda: ONE, [[-1, -1, 2]])
check('it does what the two do', lambda: matmul(ONE, X), matmul(W2, straight(W1, X)))
_other = [[2, -1, 0.5], [3, 5, -2], [1, 1, 1]]
check('on other inputs too', lambda: matmul(ONE, _other), matmul(W2, straight(W1, _other)))
```
```done
`[-1, -1, 2]`, which says 2, 1, 1 and 0: not one but not both. Without the bend, a hundred layers are still one matrix.
```
```python answer
def matmul(a, b):
    return [[sum(x * y for x, y in zip(row, col)) for col in zip(*b)] for row in a]


def straight(w, x):
    return matmul(w, x)


W1 = [[1, 1, 0],
      [1, 1, -1]]
W2 = [[1, -2]]
X = [[0, 1, 0, 1],
     [0, 0, 1, 1],
     [1, 1, 1, 1]]

ONE = [[-1, -1, 2]]
```

# Multiplying in tiles
## Fetch less, reuse more
On a graphics card, arithmetic is cheap. What is slow is fetching numbers from its large memory. The plain way fetches two numbers for every multiply-add: `2 · n³` fetches.

So cut the matrices into **tiles** of `t` by `t`. The card runs thousands of small workers at once, called **threads**. A group of them loads one tile of `A` and one of `B` into a small fast memory they share, and does all `t³` multiply-adds there before it loads the next.

- Each number is now fetched `n / t` times, and not `n` times.
- Tiles of 16 fetch 16 times less.

The chart shows the fetches for each size of tile. The answer must stay the same.

![A tile of C is made of a row of tiles of A times a column of tiles of B, each pair loaded once into fast memory](figures/tiles.svg)

| Tile size | Fetched, in tiles | Fetched, the plain way |
|---:|---:|---:|
| 1 | 8192 | 8192 |
| 2 | 4096 | 8192 |
| 4 | 2048 | 8192 |
| 8 | 1024 | 8192 |
| 16 | 512 | 8192 |

**In practice.** Ordinary processors gain from this too. They keep numbers used lately in a small fast memory called a cache, and libraries for matrices work in blocks that fit it. Look up loop tiling.

> **Try it.** Write the three loops that multiply the two tiles in fast memory, adding into `c[i0 + i][j0 + j]`.

```python start tiles.py
fetched = [0]


def load(m, row, col, t):
    """A t by t tile of m into fast memory: t * t numbers fetched from slow memory."""
    fetched[0] += t * t
    return [r[col:col + t] for r in m[row:row + t]]


def tiled(a, b, t):
    n = len(a)
    c = [[0] * n for _ in range(n)]
    for i0 in range(0, n, t):
        for j0 in range(0, n, t):
            for k0 in range(0, n, t):
                ta, tb = load(a, i0, k0, t), load(b, k0, j0, t)
                # every multiply-add of these two tiles, into c[i0 + i][j0 + j]
    return c


def plain(a, b):
    n = len(a)
    fetched[0] += 2 * n * n * n     # each multiply-add fetches one of a and one of b
    return [[sum(a[i][k] * b[k][j] for k in range(n)) for j in range(n)] for i in range(n)]


n = 16
a = [[(i * j) % 7 - 3 for j in range(n)] for i in range(n)]
b = [[(i + 2 * j) % 5 - 2 for j in range(n)] for i in range(n)]
fetched[0] = 0
want = plain(a, b)
slow = fetched[0]
for t in [1, 2, 4, 8, 16]:
    fetched[0] = 0
    got = tiled(a, b, t)
    print('@line fetches/tiled', t, fetched[0])
    print('@line fetches/plain', t, slow)
    print(f'tiles of {t:2}: {fetched[0]:5} fetched, and right: {got == want}')
```
```python tests
check('tiles of 4 give the same answer', lambda: tiled(a, b, 4), want)
check('and so do tiles of 1', lambda: tiled(a, b, 1), want)
fetched[0] = 0
tiled(a, b, 4)
check('with four times fewer fetches', lambda: fetched[0], slow // 4)
_load = load
load = lambda m, row, col, t: [[2 * x for x in r] for r in _load(m, row, col, t)]
check('with the numbers of the two loaded tiles, and none taken from a and b themselves', lambda: tiled(a, b, 4) == [[4 * x for x in row] for row in want])
load = _load
```
```done
That is how fast matrix multiply on a graphics card begins. The rest is the same idea again: tiles in each thread's registers, inside tiles in shared memory.
```
```python answer
fetched = [0]


def load(m, row, col, t):
    fetched[0] += t * t
    return [r[col:col + t] for r in m[row:row + t]]


def tiled(a, b, t):
    n = len(a)
    c = [[0] * n for _ in range(n)]
    for i0 in range(0, n, t):
        for j0 in range(0, n, t):
            for k0 in range(0, n, t):
                ta, tb = load(a, i0, k0, t), load(b, k0, j0, t)
                for i in range(t):
                    for j in range(t):
                        for k in range(t):
                            c[i0 + i][j0 + j] += ta[i][k] * tb[k][j]
    return c


def plain(a, b):
    n = len(a)
    fetched[0] += 2 * n * n * n
    return [[sum(a[i][k] * b[k][j] for k in range(n)) for j in range(n)] for i in range(n)]


n = 16
a = [[(i * j) % 7 - 3 for j in range(n)] for i in range(n)]
b = [[(i + 2 * j) % 5 - 2 for j in range(n)] for i in range(n)]
fetched[0] = 0
want = plain(a, b)
slow = fetched[0]
```
```python answer row-by-row
fetched = [0]


def load(m, row, col, t):
    fetched[0] += t * t
    return [r[col:col + t] for r in m[row:row + t]]


def tiled(a, b, t):
    n = len(a)
    c = [[0] * n for _ in range(n)]
    for i0 in range(0, n, t):
        for j0 in range(0, n, t):
            for k0 in range(0, n, t):
                ta, tb = load(a, i0, k0, t), load(b, k0, j0, t)
                for i, row in enumerate(ta):
                    for j, col in enumerate(zip(*tb)):
                        c[i0 + i][j0 + j] += sum(x * y for x, y in zip(row, col))
    return c


def plain(a, b):
    n = len(a)
    fetched[0] += 2 * n * n * n
    return [[sum(a[i][k] * b[k][j] for k in range(n)) for j in range(n)] for i in range(n)]


n = 16
a = [[(i * j) % 7 - 3 for j in range(n)] for i in range(n)]
b = [[(i + 2 * j) % 5 - 2 for j in range(n)] for i in range(n)]
fetched[0] = 0
want = plain(a, b)
slow = fetched[0]
```
```python fails fetched-again-from-slow-memory
fetched = [0]


def load(m, row, col, t):
    fetched[0] += t * t
    return [r[col:col + t] for r in m[row:row + t]]


def tiled(a, b, t):
    n = len(a)
    c = [[0] * n for _ in range(n)]
    for i0 in range(0, n, t):
        for j0 in range(0, n, t):
            for k0 in range(0, n, t):
                ta, tb = load(a, i0, k0, t), load(b, k0, j0, t)
                for i in range(t):
                    for j in range(t):
                        for k in range(t):
                            c[i0 + i][j0 + j] += a[i0 + i][k0 + k] * b[k0 + k][j0 + j]
    return c


def plain(a, b):
    n = len(a)
    fetched[0] += 2 * n * n * n
    return [[sum(a[i][k] * b[k][j] for k in range(n)) for j in range(n)] for i in range(n)]


n = 16
a = [[(i * j) % 7 - 3 for j in range(n)] for i in range(n)]
b = [[(i + 2 * j) % 5 - 2 for j in range(n)] for i in range(n)]
fetched[0] = 0
want = plain(a, b)
slow = fetched[0]
```

## When the tiles do not fit
A matrix of 10 by 10 does not cut into tiles of 4. The last tile of each row and column is only 2 wide. `load` gives a smaller tile there already, since a slice stops at the end of a list. But the loops still go round `t` times. Run it.

A graphics card meets this all the time. Its tiles are 16 or 32 wide, and a matrix is whatever size the model needs.

> **Then.** Mend `tiled`, so that it is right whatever `n` and `t` are.

```python start edges.py on
n = 10
a = [[(i * j) % 7 - 3 for j in range(n)] for i in range(n)]
b = [[(i + 2 * j) % 5 - 2 for j in range(n)] for i in range(n)]
want = plain(a, b)
print('tiles of 4 on 10 by 10 are right:', tiled(a, b, 4) == want)
```
```python tests
check('tiles of 4 on 10 by 10', lambda: tiled(a, b, 4), want)
check('tiles of 3', lambda: tiled(a, b, 3), want)
check('one tile larger than the matrix', lambda: tiled(a, b, 16), want)
_a = [[(i * j) % 7 - 3 for j in range(16)] for i in range(16)]
_b = [[(i + 2 * j) % 5 - 2 for j in range(16)] for i in range(16)]
check('and tiles that fit, as before', lambda: tiled(_a, _b, 4), plain(_a, _b))
```
```done
Each loop goes only as far as its tile does. On a graphics card each thread checks its row and column against `n`, and those beyond the edge do nothing.
```
```python answer
fetched = [0]


def load(m, row, col, t):
    fetched[0] += t * t
    return [r[col:col + t] for r in m[row:row + t]]


def tiled(a, b, t):
    n = len(a)
    c = [[0] * n for _ in range(n)]
    for i0 in range(0, n, t):
        for j0 in range(0, n, t):
            for k0 in range(0, n, t):
                ta, tb = load(a, i0, k0, t), load(b, k0, j0, t)
                for i in range(len(ta)):
                    for j in range(len(tb[0])):
                        for k in range(len(tb)):
                            c[i0 + i][j0 + j] += ta[i][k] * tb[k][j]
    return c


def plain(a, b):
    n = len(a)
    fetched[0] += 2 * n * n * n
    return [[sum(a[i][k] * b[k][j] for k in range(n)) for j in range(n)] for i in range(n)]


n = 10
a = [[(i * j) % 7 - 3 for j in range(n)] for i in range(n)]
b = [[(i + 2 * j) % 5 - 2 for j in range(n)] for i in range(n)]
want = plain(a, b)
```
