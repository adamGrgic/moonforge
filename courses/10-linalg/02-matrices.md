workspace: linalg | Linear algebra
project: la2 | 2 · Matrices move vectors

# A matrix is a function
## Each row makes one number
A **matrix** is a table of numbers. It is best seen as a function: a vector goes in, and another comes out.

Each row of the matrix makes one number of what comes out: the dot product of that row with the vector.

`[[a, b], [c, d]]` times `[x, y]` is `[a·x + b·y, c·x + d·y]`.

Look at its **columns**: the first is where `[1, 0]` goes, the second where `[0, 1]` goes. Add or scale before the matrix or after it, and it comes to the same: a matrix **keeps** adding and scaling. So those two say the rest: `[x, y]` goes to `x` of the first and `y` of the second. The program draws a grid before and after.

```sim
// A matrix moving the plane. The grid slides from where it was to where the matrix sends it: watch the two arrows,
// where [1, 0] and [0, 1] end up. They are the matrix's columns, and every other point follows them.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'move', kind: 'choice', default: 'shear', options: ['stretch', 'turn', 'shear', 'flip'], says: 'Which matrix moves the plane' },
          { name: 'pace', kind: 'number', default: 0.05, range: [0.02, 0.25, 0.01], says: 'How far it moves each step' },
        ],
        measures: [{ name: 'done' }],
      },
      init: (params) => ({ t: 0, move: params.move, pace: params.pace }),
      step: (state) => ({ ...state, t: Math.min(1, state.t + state.pace) }),
      measures: (state) => ({ done: state.t }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const ends = { stretch: [[2, 0], [0, 1]], turn: null, shear: [[1, 1], [0, 1]], flip: [[0, 1], [1, 0]] };
        const t = state.t;
        let m;
        if (state.move === 'turn') {
          const a = (t * Math.PI) / 2;
          m = [[Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)]];
        } else {
          const e = ends[state.move];
          m = [[1 - t + t * e[0][0], t * e[0][1]], [t * e[1][0], 1 - t + t * e[1][1]]];
        }
        const unit = Math.min(view.width, view.height) * 0.16;
        const ox = view.width / 2;
        const oy = view.height / 2 + 10;
        const at = (x, y) => [ox + (m[0][0] * x + m[0][1] * y) * unit, oy - (m[1][0] * x + m[1][1] * y) * unit];
        c.lineWidth = 1;
        c.strokeStyle = view.look.faint;
        for (let k = -2; k <= 2; k += 1) {
          c.beginPath();
          c.moveTo(...at(k, -2));
          c.lineTo(...at(k, 2));
          c.moveTo(...at(-2, k));
          c.lineTo(...at(2, k));
          c.stroke();
        }
        c.fillStyle = view.look.line;
        c.beginPath();
        c.moveTo(...at(0, 0));
        c.lineTo(...at(1, 0));
        c.lineTo(...at(1, 1));
        c.lineTo(...at(0, 1));
        c.fill();
        c.lineWidth = 3;
        for (const [x, y, colour] of [[1, 0, view.look.inks[0]], [0, 1, view.look.inks[1]]]) {
          c.strokeStyle = colour;
          c.beginPath();
          c.moveTo(...at(0, 0));
          c.lineTo(...at(x, y));
          c.stroke();
        }
        const said = (v) => `[${v.map((one) => one.toFixed(2)).join(', ')}]`;
        c.font = '13px sans-serif';
        c.fillStyle = view.look.inks[0];
        c.fillText(`[1, 0] goes to ${said([m[0][0], m[1][0]])}`, 12, 20);
        c.fillStyle = view.look.inks[1];
        c.fillText(`[0, 1] goes to ${said([m[0][1], m[1][1]])}`, 12, 38);
        c.fillStyle = view.look.ink;
        c.fillText(`${state.move}, ${Math.round(t * 100)}% of the way`, 12, view.height - 12);
      },
      says: (state) => `The ${state.move}, ${Math.round(state.t * 100)} percent of the way.`,
    },
  },
  { title: 'Where a matrix sends the plane', steps: 30, rate: 8 },
);
```

**In practice.** Web pages do this too. The CSS transform called matrix can turn, stretch and slant a box on the page. Its first four numbers are the two columns of a matrix, and its last two move the box.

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
check('TURN sends [1, 0] to [0, 1]', lambda: [round(x, 6) for x in apply(TURN, [1, 0])], [0, 1])
check('and [0, 1] to [-1, 0]', lambda: [round(x, 6) for x in apply(TURN, [0, 1])], [-1, 0])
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
```python answer by-cos-and-sin
import math


def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


STRETCH = [[2, 0],
           [0, 1]]
QUARTER = math.pi / 2
TURN = [[math.cos(QUARTER), -math.sin(QUARTER)],
        [math.sin(QUARTER), math.cos(QUARTER)]]
```

## A shear, by hand
A **shear** slides each row of points sideways, the more the higher the row: as a deck of cards is pushed over at the top.

`SHEAR = [[1, 1], [0, 1]]`. Read its columns first: where does `[1, 0]` go, and where does `[0, 1]`? Then `[2, 3]` goes to 2 of the first and 3 of the second.

> **Then.** On paper, work out where `SHEAR` sends the three arrows in `WHERE`, and write each as a list. Then run it, and look at the grid.

```python start shear.py on
SHEAR = [[1, 1],
         [0, 1]]

# Where SHEAR sends each arrow, worked out on paper.
WHERE = {
    (1, 0): None,
    (0, 1): None,
    (2, 3): None,
}

grid = [[x / 4, y / 4] for x in range(5) for y in range(5)]
for p in grid:
    q = apply(SHEAR, p)
    print('@dot sheared/before', p[0], p[1])
    print('@dot sheared/after', q[0], q[1])
```
```python tests
check('[1, 0] stays where it is', lambda: list(WHERE[(1, 0)]), [1, 0])
check('[0, 1] leans over', lambda: list(WHERE[(0, 1)]), [1, 1])
check('[2, 3]', lambda: list(WHERE[(2, 3)]), [5, 3])
check('and so does the program', lambda: [apply(SHEAR, list(v)) for v in WHERE], [list(w) for w in WHERE.values()])
```
```done
The bottom row stays, and each row above slides by its height. Two columns were enough to know where every point goes.
```
```python answer
def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


SHEAR = [[1, 1],
         [0, 1]]

WHERE = {
    (1, 0): [1, 0],
    (0, 1): [1, 1],
    (2, 3): [5, 3],
}
```

## Which moves are matrices?
Any move can be asked where it sends `[1, 0]` and `[0, 1]`, and those two make a matrix. But that matrix does what the move does only if the move keeps adding and scaling.

Two signs give it away. A matrix sends `[0, 0]` to `[0, 0]`, and a straight line to a straight line. A move that breaks either is no matrix.

> **Then.** Write `matrix_of(f)`, then put in `MATRICES` the names of the moves a matrix can do. The program prints both at `[2, 3]`.

```python start which.py on
def matrix_of(f):
    """The matrix whose columns are where f sends [1, 0] and [0, 1]."""
    return [[1, 0], [0, 1]]


moves = {
    'double': lambda v: [2 * v[0], 2 * v[1]],
    'swap': lambda v: [v[1], v[0]],
    'shift': lambda v: [v[0] + 1, v[1]],
    'square': lambda v: [v[0] * v[0], v[1]],
}

# The names of the moves for which apply(matrix_of(f), v) is f(v), whatever v is.
MATRICES = set()

for name, f in moves.items():
    m = matrix_of(f)
    print(f'{name:7} {m}   at [2, 3] the matrix gives {apply(m, [2, 3])}, the move {f([2, 3])}')
```
```python tests
_rows = lambda f: [list(row) for row in matrix_of(f)]
check('double', lambda: _rows(moves['double']), [[2, 0], [0, 2]])
check('swap', lambda: _rows(moves['swap']), [[0, 1], [1, 0]])
check('the columns are where they go', lambda: _rows(lambda v: [v[0] + 2 * v[1], 3 * v[0] - v[1]]), [[1, 2], [3, -1]])
check('the moves a matrix can do', lambda: set(MATRICES) == {'double', 'swap'})
```
```done
A shift moves `[0, 0]`, and a square bends lines, so neither is a matrix. Graphics code gives every point a third number, always 1, so that a shift can be a matrix too.
```
```python answer
def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


def matrix_of(f):
    (a, c), (b, d) = f([1, 0]), f([0, 1])
    return [[a, b], [c, d]]


moves = {
    'double': lambda v: [2 * v[0], 2 * v[1]],
    'swap': lambda v: [v[1], v[0]],
    'shift': lambda v: [v[0] + 1, v[1]],
    'square': lambda v: [v[0] * v[0], v[1]],
}

MATRICES = {'double', 'swap'}
```
```python answer zipped-and-as-a-list
def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


def matrix_of(f):
    return list(zip(f([1, 0]), f([0, 1])))


moves = {
    'double': lambda v: [2 * v[0], 2 * v[1]],
    'swap': lambda v: [v[1], v[0]],
    'shift': lambda v: [v[0] + 1, v[1]],
    'square': lambda v: [v[0] * v[0], v[1]],
}

MATRICES = ['swap', 'double']
```

# One move after another
## The product of two matrices
Stretch, then turn. Two matrices, one after the other. The same can be done by **one** matrix: their **product**.

The number in row `i`, column `j` of `A × B` is the dot product of row `i` of `A` with column `j` of `B`.

- `A × B` means: first `B`, then `A`. The order is read from the right.
- The order matters. Turning and then stretching is not stretching and then turning.
- `A` needs as many columns as `B` has rows.

A camera in a 3D scene is a product of matrices: where a thing stands, where the camera is, how the picture is cut. Each layer of a neural network has a matrix in it too.

```diagram
across
title: A × B on a vector: B acts first and A after it, which is the one matrix A × B
v[v]:::0 -- B first --> bv[B · v]:::1
bv -- then A --> abv(A · B · v):::3
v -- A × B, in one move --> abv
```

**In practice.** The position of a robot arm is worked out this way. Each joint gives one matrix, and their product, taken in order from the base, says where the hand is. This is called forward kinematics.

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

## When the order does not matter
Turning and then stretching is not stretching and then turning. But a few pairs of moves can be done either way round, and come to the same.

See each as a picture before you count. Two stretches, one across and one up? A quarter turn and a half turn? A shear and a stretch?

> **Then.** Before you run it, put in `SAME` the names of the pairs whose order does not matter. Then run it, and see which you had wrong.

```python start order.py on
STRETCH2 = [[1, 0], [0, 3]]
HALF = [[-1, 0], [0, -1]]     # a half turn
SHEAR = [[1, 1], [0, 1]]

pairs = {
    'two stretches': (STRETCH, STRETCH2),
    'a turn and a stretch': (TURN, STRETCH),
    'two turns': (TURN, HALF),
    'a shear and a stretch': (SHEAR, STRETCH),
}

# The names of the pairs whose order does not matter, decided before the run.
SAME = set()

for name, (a, b) in pairs.items():
    print(f'{name:22} a, then b: {matmul(b, a)}   b, then a: {matmul(a, b)}')
```
```python tests
check('the pairs whose order does not matter', lambda: set(SAME) == {'two stretches', 'two turns'})
check('and the program agrees', lambda: {name for name, (a, b) in pairs.items() if matmul(a, b) == matmul(b, a)} == set(SAME))
```
```done
Stretches along the same two directions, and turns about the same point, may be done in either order. Most pairs may not, so it matters which comes first: in a product, the one on the right.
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


TURN = [[0, -1], [1, 0]]
STRETCH = [[2, 0], [0, 1]]
STRETCH2 = [[1, 0], [0, 3]]
HALF = [[-1, 0], [0, -1]]
SHEAR = [[1, 1], [0, 1]]

pairs = {
    'two stretches': (STRETCH, STRETCH2),
    'a turn and a stretch': (TURN, STRETCH),
    'two turns': (TURN, HALF),
    'a shear and a stretch': (SHEAR, STRETCH),
}

SAME = {'two stretches', 'two turns'}
```
```python answer as-a-list
def matmul(a, b):
    return [[sum(x * y for x, y in zip(row, col)) for col in zip(*b)] for row in a]


TURN = [[0, -1], [1, 0]]
STRETCH = [[2, 0], [0, 1]]
STRETCH2 = [[1, 0], [0, 3]]
HALF = [[-1, 0], [0, -1]]
SHEAR = [[1, 1], [0, 1]]

pairs = {
    'two stretches': (STRETCH, STRETCH2),
    'a turn and a stretch': (TURN, STRETCH),
    'two turns': (TURN, HALF),
    'a shear and a stretch': (SHEAR, STRETCH),
}

SAME = ['two turns', 'two stretches']
```

# Why it takes n³
## Count the multiplications
Two matrices of `n` rows and `n` columns. Their product has `n · n` numbers, and each is a dot product of `n` multiplications. That is `n · n · n`, or **n³**.

- Twice the size, eight times the work.
- A matrix of 4,096 by 4,096 takes about 69 billion multiply-adds.

But look at the `n · n` numbers of the answer: none needs any other. All could be worked out at the same moment.

That is why a graphics card is good at this. It has thousands of small cores, each working on its own numbers of the answer. Training a neural network is mostly this job.

| n | Multiplications | Numbers in the answer |
|---:|---:|---:|
| 2 | 8 | 4 |
| 4 | 64 | 16 |
| 8 | 512 | 64 |
| 16 | 4096 | 256 |
| 32 | 32768 | 1024 |

**In practice.** There are ways with fewer multiplications. Strassen's algorithm cuts each matrix into four blocks and needs 7 products of blocks, not 8, and does the same inside each block. It pays only for large matrices, so the plain way is still common.

`steps` is a list, because a function can change what a list holds.

> **Try it.** Put `steps[0] += 1` where a multiplication is done, and see how the count grows as `n` doubles.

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

## The same answer for less
A network does many moves, one after another, to one vector: first `b`, then `a`. This program makes the product `a × b` first and then applies it to `v`. That is n³ multiplications, and n² more.

But `(a × b) · v` is `a · (b · v)`: the brackets may go either way, and the answer is the same. A matrix times a vector costs only n².

> **Then.** Change `both` so that it gives the same answer with as few multiplications as you can. How many does n = 32 take now?

```python start chain.py on
def apply(m, v):
    """m times the vector v: a multiplication for each number of m."""
    steps[0] += len(m) * len(v)
    return [sum(x * y for x, y in zip(row, v)) for row in m]


def both(a, b, v):
    """First b, then a, on the vector v."""
    column = [[x] for x in v]
    return [row[0] for row in matmul(matmul(a, b), column)]


def counted(n):
    steps[0] = 0
    ones = [[1] * n for _ in range(n)]
    both(ones, ones, [1] * n)
    return steps[0]


for n in [2, 4, 8, 16, 32]:
    print('@line both/multiplications', n, counted(n))
print('n = 32:', counted(32), 'multiplications')
```
```python tests
check('first b, then a', lambda: both([[1, 2], [3, 4]], [[0, 1], [1, 0]], [5, 6]), [16, 38])
check('three by three', lambda: both([[1, 0, 2], [0, 1, 0], [1, 1, 1]], [[2, 0, 0], [0, 3, 0], [0, 0, 1]], [1, 1, 1]), [4, 3, 6])
check('n = 32 takes two matrix-vector products and no more', lambda: counted(32), 2 * 32 * 32)
```
```done
2,048 in place of 33,792. Where the brackets go never changes the answer, and it can change the cost many times over. Some libraries can choose the order of a chain for this.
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


def apply(m, v):
    steps[0] += len(m) * len(v)
    return [sum(x * y for x, y in zip(row, v)) for row in m]


def both(a, b, v):
    return apply(a, apply(b, v))


def counted(n):
    steps[0] = 0
    ones = [[1] * n for _ in range(n)]
    both(ones, ones, [1] * n)
    return steps[0]
```
