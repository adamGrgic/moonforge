workspace: linalg | Linear Algebra
project: la2 | 2 · Matrices move vectors

# A matrix is a function
A **matrix** is a table of numbers. It is best seen as a function: a vector goes in, and another comes out.

Each row of the matrix makes one number of what comes out: the dot product of that row with the vector.

`[[a, b], [c, d]]` times `[x, y]` is `[a·x + b·y, c·x + d·y]`.

Look at its **columns**: the first is where `[1, 0]` goes, the second where `[0, 1]` goes. Since a matrix keeps adding and scaling, those two say where everything else goes. The program draws a grid of points before and after.

> **Try it.** Write `apply(m, v)`, then change `TURN` so that it turns everything a quarter turn to the left.

```python start matvec.py
def apply(m, v):
    """The matrix m times the vector v: each row's dot product with v."""
    return [0 for row in m]


STRETCH = [[2, 0],
           [0, 1]]
TURN = [[1, 0],
        [0, 1]]

grid = [[x / 4, y / 4] for x in range(5) for y in range(5)]
for p in grid:
    print('@dot moved/before', p[0], p[1])
for p in grid:
    q = apply(TURN, apply(STRETCH, p))
    print('@dot moved/after', q[0], q[1])
print('[1, 0] goes to', apply(TURN, [1, 0]), 'and [0, 1] to', apply(TURN, [0, 1]))
```
```python tests
check('[[2, 0], [0, 1]] times [3, 4]', lambda: apply([[2, 0], [0, 1]], [3, 4]), [6, 4])
check('[[1, 2], [3, 4]] times [5, 6]', lambda: apply([[1, 2], [3, 4]], [5, 6]), [17, 39])
check('three rows give three numbers', lambda: apply([[1, 0], [0, 1], [1, 1]], [2, 3]), [2, 3, 5])
check('TURN sends [1, 0] to [0, 1]', lambda: apply(TURN, [1, 0]), [0, 1])
check('and [0, 1] to [-1, 0]', lambda: apply(TURN, [0, 1]), [-1, 0])
```
```done
To make a matrix, ask where [1, 0] and [0, 1] should go, and write those as its columns.
```
```python answer
def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


STRETCH = [[2, 0],
           [0, 1]]
TURN = [[0, -1],
        [1, 0]]
```

# One move after another
Stretch, then turn. Two matrices, one after the other. The same can be done by **one** matrix: their **product**.

The number in row `i`, column `j` of `A × B` is the dot product of row `i` of `A` with column `j` of `B`.

- `A × B` means: first `B`, then `A`. The order is read from the right.
- The order matters. Turning and then stretching is not stretching and then turning.
- `A` needs as many columns as `B` has rows.

A camera in a 3D scene is a product of matrices: where a thing stands, where the camera is, how the picture is cut. Each layer of a neural network is a matrix too.

> **Try it.** Write `matmul(a, b)`, for any sizes that fit.

```python start matmul.py
def matmul(a, b):
    """Row i of a with column j of b, for every i and j."""
    rows, inner, cols = len(a), len(b), len(b[0])
    out = [[0] * cols for _ in range(rows)]
    return out


def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


TURN = [[0, -1], [1, 0]]
STRETCH = [[2, 0], [0, 1]]
both = matmul(TURN, STRETCH)
print('stretch, then turn:', both)
print('turn, then stretch:', matmul(STRETCH, TURN))
print('as one move:', apply(both, [1, 1]), '  as two:', apply(TURN, apply(STRETCH, [1, 1])))
```
```python tests
check('two by two', lambda: matmul([[1, 2], [3, 4]], [[5, 6], [7, 8]]), [[19, 22], [43, 50]])
check('a row times a column', lambda: matmul([[1, 2, 3]], [[1], [2], [3]]), [[14]])
check('a column times a row', lambda: matmul([[1], [2]], [[3, 4]]), [[3, 4], [6, 8]])
check('one move is the two', lambda: apply(both, [1, 1]), apply(TURN, apply(STRETCH, [1, 1])))
check('and the order matters', lambda: matmul(TURN, STRETCH) != matmul(STRETCH, TURN))
```
```done
Three loops inside each other. The next lesson counts what they cost.
```
```python answer
def matmul(a, b):
    rows, inner, cols = len(a), len(b), len(b[0])
    out = [[0] * cols for _ in range(rows)]
    for i in range(rows):
        for j in range(cols):
            for k in range(inner):
                out[i][j] += a[i][k] * b[k][j]
    return out


def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


TURN = [[0, -1], [1, 0]]
STRETCH = [[2, 0], [0, 1]]
both = matmul(TURN, STRETCH)
```

# Why it takes n³
Two matrices of `n` rows and `n` columns. Their product has `n · n` numbers, and each is a dot product of `n` multiplications. That is `n · n · n`, or **n³**.

- Twice the size, eight times the work.
- A matrix of 4,096 by 4,096 takes about 69 billion multiply-adds.

But look at the `n · n` numbers of the answer: none of them needs any other. All of them could be worked out at the same moment.

That is why a graphics card is good at this. It has thousands of small cores, and each can work on its own numbers of the answer. Training a neural network is mostly this one job.

> **Try it.** Put `steps[0] += 1` where a multiplication is done, and see how the count grows each time `n` doubles.

```python start cost.py
steps = [0]


def matmul(a, b):
    n, m, p = len(a), len(b), len(b[0])
    out = [[0] * p for _ in range(n)]
    for i in range(n):
        for j in range(p):
            for k in range(m):
                out[i][j] += a[i][k] * b[k][j]
    return out


def cost(n):
    steps[0] = 0
    ones = [[1] * n for _ in range(n)]
    matmul(ones, ones)
    return steps[0]


for n in [2, 4, 8, 16, 32]:
    print('@line cost/multiplications', n, cost(n))
    print(f'n = {n:3}: {cost(n):6} multiplications, {n * n:5} numbers that need no other')
```
```python tests
check('n = 2', lambda: cost(2), 8)
check('n = 10', lambda: cost(10), 1000)
check('twice n, eight times the work', lambda: cost(16) / cost(8), 8.0)
```
```done
Eight times the work for twice the size, and every number of the answer free of the others. That is the whole case for a graphics card.
```
```python answer
steps = [0]


def matmul(a, b):
    n, m, p = len(a), len(b), len(b[0])
    out = [[0] * p for _ in range(n)]
    for i in range(n):
        for j in range(p):
            for k in range(m):
                steps[0] += 1
                out[i][j] += a[i][k] * b[k][j]
    return out


def cost(n):
    steps[0] = 0
    ones = [[1] * n for _ in range(n)]
    matmul(ones, ones)
    return steps[0]
```
