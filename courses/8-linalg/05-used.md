workspace: linalg | Linear Algebra
project: la5 | 5 · Where it is used

# The best line through points
Six points lie nearly on a line, but not quite. Each row of `A` is `[x, 1]`, and we want `w` and `c` with `A · [w, c] = y`. Six equations, two unknowns: there is no exact answer.

**Least squares** takes the `w` and `c` that make the sum of the squared misses smallest. They solve a small square system, the **normal equations**:

`Aᵀ · A · [w, c] = Aᵀ · y`

`Aᵀ` is the **transpose** of `A`: its rows made into columns. `Aᵀ · A` is only two by two, however many points there are.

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
check('a 2 by 3 matrix', lambda: transpose([[1, 2, 3], [4, 5, 6]]), [[1, 4], [2, 5], [3, 6]])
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

# A layer of a neural network
A layer of a neural network is a matrix times a vector, and then a bend: every number below 0 is made 0. That bend is called **ReLU**. Without it, layer after layer would be only one matrix, a product of the others.

- Each row of the matrix is one neuron: its weights, in a dot product with the input.
- Many inputs at once are put side by side, as the **columns** of a matrix. Then the whole batch is one matrix times matrix.

So running and training a network is mostly matrix multiply, which is why it is done on graphics cards. The weights here are chosen by hand to say whether one of two inputs is 1, but not both.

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
Two matrices and one bend, and it does what no single line can. Learning, in the neural network course, is finding such weights by itself.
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

# Multiplying in tiles
On a graphics card, arithmetic is cheap. What is slow is fetching numbers from its large memory. The plain way fetches two numbers for every multiply-add: `2 · n³` fetches.

So cut the matrices into **tiles** of `t` by `t`. A group of threads loads one tile of `A` and one of `B` into a small fast memory they share, and does all `t³` multiply-adds there before it loads the next.

- Each number is now fetched `n / t` times, and not `n` times.
- Tiles of 16 fetch 16 times less.

The chart shows the fetches for each size of tile. The answer must stay the same.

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
