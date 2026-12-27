workspace: linalg | Linear algebra
project: la3 | 3 · Solving

# Equations, by elimination
## Take rows away from rows
Two equations with two unknowns:

`x + 2y = 5` and `3x + 4y = 6`

That is a matrix times an unknown vector: `A · [x, y] = [5, 6]`. To solve it, **eliminate**: take a multiple of one row away from the rows below it, so that a number there becomes 0.

- Then the last row has one unknown. Solve it.
- Go back up, row by row, with what is known: **back substitution**.

Before each step the row with the largest number in that column, its sign left off, goes to the top of those still left, so nothing is divided by 0. The same steps, written down in China some two thousand years ago, are how computers solve such systems.

```diagram
title: Elimination, a column at a time, and then back up
rows[The rows, each with its right side]:::0 --> pick{The largest in this column goes to the top}:::1
pick --> take[A share of the top row is taken from each row below]:::2
take -- another column --> pick
take -- the last column is done --> back(Back substitution, from the bottom row up):::3
```

**In practice.** Programs that simulate electric circuits, such as SPICE, write an equation for each point where parts join, and solve them all by elimination. Most numbers in such a matrix are 0, and skipping those saves much of the work.

> **Try it.** Write the line that takes `f` times row `top` away from row `r`.

```python start solve.py
def solve(a, b):
    """Solves a x = b by elimination, then back substitution."""
    n = len(a)
    rows = [list(row) + [rhs] for row, rhs in zip(a, b)]   # each row with its right side
    for top in range(n):
        best = max(range(top, n), key=lambda r: abs(rows[r][top]))
        rows[top], rows[best] = rows[best], rows[top]
        for r in range(top + 1, n):
            f = rows[r][top] / rows[top][top]
            # take f times row top away from row r
    x = [0.0] * n
    for i in reversed(range(n)):
        known = sum(rows[i][j] * x[j] for j in range(i + 1, n))
        x[i] = (rows[i][n] - known) / rows[i][i]
    return x


x = solve([[1, 2], [3, 4]], [5, 6])
print('x, y =', x)
print('check:', x[0] + 2 * x[1], 3 * x[0] + 4 * x[1])
```
```python tests
check('x + 2y = 5 and 3x + 4y = 6', lambda: [round(v, 6) for v in solve([[1, 2], [3, 4]], [5, 6])], [-4.0, 4.5])
three = [[2, 1, -1], [-3, -1, 2], [-2, 1, 2]]
check('three unknowns', lambda: [round(v, 6) for v in solve(three, [8, -11, -3])], [2.0, 3.0, -1.0])
check('a 0 where the first would be', lambda: [round(v, 6) for v in solve([[0, 1], [1, 0]], [2, 3])], [3.0, 2.0])
```
```done
About n³ / 3 steps for n unknowns: the same growth as a matrix product.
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

## The swap, on paper
The swap is the step most often forgotten. In `x + 2y = 5` and `3x + 4y = 6`, the first column holds 1 and 3. So the row with 3 goes to the top before anything is taken away.

Then a share of the top row is taken from the other, so that the other's first number becomes 0. Which share does that?

> **Then.** On paper, swap and eliminate the two rows, and write them in `AFTER`. A third may be written `1 / 3`. Then run it, and hold yours against the program's.

```python start rows.py on
def eliminated(a, b):
    """The rows as elimination leaves them, before back substitution."""
    n = len(a)
    rows = [list(row) + [rhs] for row, rhs in zip(a, b)]
    for top in range(n):
        best = max(range(top, n), key=lambda r: abs(rows[r][top]))
        rows[top], rows[best] = rows[best], rows[top]
        for r in range(top + 1, n):
            f = rows[r][top] / rows[top][top]
            rows[r] = [x - f * y for x, y in zip(rows[r], rows[top])]
    return rows


# x + 2y = 5 and 3x + 4y = 6, worked on paper: each row as its two numbers and its right side.
AFTER = [
    [1, 2, 5],
    [3, 4, 6],
]

print('yours:        ', AFTER)
print('the program\'s:', eliminated([[1, 2], [3, 4]], [5, 6]))
```
```python tests
_near = lambda rows: [[round(x, 2) for x in row] for row in rows]
check('the top row, after the swap', lambda: _near(AFTER)[0], [3, 4, 6])
check('the row below, with a 0 in front', lambda: _near(AFTER)[1], [0, 0.67, 3])
check('and the program agrees', lambda: _near(AFTER), _near(eliminated([[1, 2], [3, 4]], [5, 6])))
```
```done
A third of the top row came off: 4 / 3 from the 2, and 6 / 3 from the 5. The last row now says `2/3 · y = 3`, so `y` is 4.5, and the top row gives `x`.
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


def eliminated(a, b):
    n = len(a)
    rows = [list(row) + [rhs] for row, rhs in zip(a, b)]
    for top in range(n):
        best = max(range(top, n), key=lambda r: abs(rows[r][top]))
        rows[top], rows[best] = rows[best], rows[top]
        for r in range(top + 1, n):
            f = rows[r][top] / rows[top][top]
            rows[r] = [x - f * y for x, y in zip(rows[r], rows[top])]
    return rows


AFTER = [
    [3, 4, 6],
    [0, 2 - 4 / 3, 5 - 6 / 3],
]
```
```python answer rounded-by-hand
def eliminated(a, b):
    n = len(a)
    rows = [list(row) + [rhs] for row, rhs in zip(a, b)]
    for top in range(n):
        best = max(range(top, n), key=lambda r: abs(rows[r][top]))
        rows[top], rows[best] = rows[best], rows[top]
        for r in range(top + 1, n):
            f = rows[r][top] / rows[top][top]
            rows[r] = [x - f * y for x, y in zip(rows[r], rows[top])]
    return rows


AFTER = [
    [3, 4, 6],
    [0, 0.667, 3],
]
```

## When there is no answer
`x + 2y = 5` and `2x + 4y = 6` cannot both hold. The left side of the second is twice the first, and its right side is not. Elimination then leaves a 0 where it has to divide. Run it: it breaks.

Worse, rounding may leave not 0 but a speck, such as `0.00000000000000006`. The program divides by that, and gives a huge answer that means nothing. A number worked out on a computer is seldom exactly 0.

> **Further.** Make `solve` give `None` where the largest number it can bring to the top is nearer to 0 than `1e-12`, on either side of 0.

```python start flat.py on
print('no answer:', solve([[1, 2], [2, 4]], [5, 6]))
print('a speck:  ', solve([[0.1, 0.3], [0.7, 2.1]], [1, 2]))
```
```python tests
check('the rows say two different things', lambda: solve([[1, 2], [2, 4]], [5, 6]), None)
check('rounding left a speck', lambda: solve([[0.1, 0.3], [0.7, 2.1]], [1, 2]), None)
check('three rows that leave a speck too', lambda: solve([[1, 2, 3], [4, 5, 6], [7, 8, 9]], [1, 2, 3]), None)
check('a first column of nothing but 0', lambda: solve([[0, 1], [0, 2]], [5, 6]), None)
check('an answer is still found', lambda: [round(v, 6) for v in solve([[1, 2], [3, 4]], [5, 6])], [-4.0, 4.5])
check('small numbers are not specks', lambda: [round(v, 6) for v in solve([[0.001, 0], [0, 0.002]], [0.003, 0.002])], [3.0, 1.0])
_found = lambda x: x and [round(v, 6) for v in x]
check('a number below 0 is no speck', lambda: _found(solve([[-2, 0], [0, 1]], [4, 5])), [-2.0, 5.0])
check('a 0 at the top, and a row below it to swap with', lambda: _found(solve([[0, 1], [1, 0]], [2, 3])), [3.0, 2.0])
```
```done
A test for "near 0" in place of "is 0" is how every solver guards its division. Real ones go further, and measure how near the whole matrix is to one that leaves a 0 there.
```
```python answer
def solve(a, b):
    n = len(a)
    rows = [list(row) + [rhs] for row, rhs in zip(a, b)]
    for top in range(n):
        best = max(range(top, n), key=lambda r: abs(rows[r][top]))
        if abs(rows[best][top]) < 1e-12:
            return None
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
```python answer asked-after-the-swap
def solve(a, b):
    n = len(a)
    rows = [list(row) + [rhs] for row, rhs in zip(a, b)]
    for top in range(n):
        best = max(range(top, n), key=lambda r: abs(rows[r][top]))
        rows[top], rows[best] = rows[best], rows[top]
        if -1e-12 < rows[top][top] < 1e-12:
            return None
        for r in range(top + 1, n):
            f = rows[r][top] / rows[top][top]
            rows[r] = [x - f * y for x, y in zip(rows[r], rows[top])]
    x = [0.0] * n
    for i in reversed(range(n)):
        known = sum(rows[i][j] * x[j] for j in range(i + 1, n))
        x[i] = (rows[i][n] - known) / rows[i][i]
    return x
```
```python fails below-0-counts-as-a-speck
def solve(a, b):
    n = len(a)
    rows = [list(row) + [rhs] for row, rhs in zip(a, b)]
    for top in range(n):
        best = max(range(top, n), key=lambda r: abs(rows[r][top]))
        if rows[best][top] < 1e-12:
            return None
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
```python fails asked-before-the-swap
def solve(a, b):
    n = len(a)
    rows = [list(row) + [rhs] for row, rhs in zip(a, b)]
    for top in range(n):
        if abs(rows[top][top]) < 1e-12:
            return None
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
```python fails asked-only-on-the-way-back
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
        if abs(rows[i][i]) < 1e-12:
            return None
        known = sum(rows[i][j] * x[j] for j in range(i + 1, n))
        x[i] = (rows[i][n] - known) / rows[i][i]
    return x
```

# Undoing a matrix
## The way back
The **inverse** of a matrix `A`, written `A⁻¹`, undoes it. `A⁻¹ × A` is the **identity**, the matrix that changes nothing: 1s down the middle and 0s elsewhere.

Not every matrix has one. `[[1, 2], [2, 4]]` sends the whole plane onto one line, since its second row is twice the first. What was lost cannot be given back. Such a matrix is called **singular**, or flat.

For two by two there is a rule. The inverse of `[[a, b], [c, d]]` is `[[d, -b], [-c, a]]`, each divided by `a·d - b·c`. Where `a·d - b·c` is 0 there is none.

In practice programs solve with elimination instead of making an inverse: it is cheaper, and loses fewer digits.

```diagram
across
title: A matrix and its inverse go there and back; a flat matrix has no way back
v[v]:::0 -- A --> av[A · v]:::1
av -- the inverse of A --> again(v again):::3
plane[The whole plane]:::0 -- a flat matrix --> line[One line]:::6
line -.-> none{No way back}:::7
```

**In practice.** A matrix can also be nearly singular. It has an inverse, but a tiny error in what goes in, such as a measurement, can become a large error in what comes out. Such a matrix is called ill-conditioned.

> **Try it.** Write `inverse(m)`, giving `None` where there is none.

```python start inverse.py
def inverse(m):
    """The inverse of a 2 by 2 matrix, or None where there is none."""
    (a, b), (c, d) = m
    return [[1, 0], [0, 1]]


def matmul(x, y):
    return [[sum(x[i][k] * y[k][j] for k in range(2)) for j in range(2)] for i in range(2)]


A = [[2, 1], [5, 3]]
print('the inverse of A:', inverse(A))
print('it times A:', matmul(inverse(A), A))
print('[[1, 2], [2, 4]] has', inverse([[1, 2], [2, 4]]))
```
```python tests
check('[[2, 1], [5, 3]]', lambda: inverse([[2, 1], [5, 3]]), [[3, -1], [-5, 2]])
check('[[4, 7], [2, 6]]', lambda: [[round(x, 6) for x in r] for r in inverse([[4, 7], [2, 6]])], [[0.6, -0.7], [-0.2, 0.4]])
check('times its matrix, it changes nothing', lambda: matmul(inverse([[2, 1], [5, 3]]), [[2, 1], [5, 3]]), [[1, 0], [0, 1]])
check('[[1, 2], [2, 4]] has none', lambda: inverse([[1, 2], [2, 4]]), None)
_near = lambda m: m and [[round(x, 6) for x in row] for row in m]
check('[[1, 2], [3, 4]], where a·d - b·c is below 0', lambda: _near(inverse([[1, 2], [3, 4]])), [[-2.0, 1.0], [1.5, -0.5]])
```
```done
The number a·d - b·c decides whether there is a way back. It has a name of its own, and a meaning: the next lesson.
```
```python answer
def inverse(m):
    (a, b), (c, d) = m
    det = a * d - b * c
    if det == 0:
        return None
    return [[d / det, -b / det], [-c / det, a / det]]


def matmul(x, y):
    return [[sum(x[i][k] * y[k][j] for k in range(2)) for j in range(2)] for i in range(2)]
```
```python answer with-a-speck-for-0
def inverse(m):
    (a, b), (c, d) = m
    det = a * d - b * c
    if abs(det) < 1e-12:
        return None
    share = 1 / det
    return [[share * d, -share * b], [-share * c, share * a]]


def matmul(x, y):
    return [[sum(x[i][k] * y[k][j] for k in range(2)) for j in range(2)] for i in range(2)]
```
```python fails none-below-0
def inverse(m):
    (a, b), (c, d) = m
    det = a * d - b * c
    if det < 1e-12:
        return None
    return [[d / det, -b / det], [-c / det, a / det]]


def matmul(x, y):
    return [[sum(x[i][k] * y[k][j] for k in range(2)) for j in range(2)] for i in range(2)]
```

## Undo two moves
`a × b` means first `b`, then `a`. To undo both, the program takes `inverse(a) × inverse(b)`. What it prints should then be the identity.

Run it. Is it? Think of which of the two moves has to be undone first.

> **Then.** Mend `undo_both`, still made from the two inverses alone.

```python start undo.py on
def undo_both(a, b):
    """The matrix that undoes first b, then a."""
    return matmul(inverse(a), inverse(b))


A = [[2, 1], [5, 3]]
B = [[1, 2], [0, 1]]
print('undone:', matmul(undo_both(A, B), matmul(A, B)))
```
```python tests
_near = lambda m: [[round(x, 6) for x in row] for row in m]
check('first B, then A, undone', lambda: _near(matmul(undo_both(A, B), matmul(A, B))), [[1, 0], [0, 1]])
check('another two', lambda: _near(matmul(undo_both([[4, 7], [2, 6]], [[0, 1], [1, 0]]), matmul([[4, 7], [2, 6]], [[0, 1], [1, 0]]))), [[1, 0], [0, 1]])
check('the inverse of the product', lambda: _near(undo_both(A, B)), _near(inverse(matmul(A, B))))
```
```done
The last move is undone first: `inverse(b) × inverse(a)`. Socks, then shoes, go on; shoes, then socks, come off.
```
```python answer
def inverse(m):
    (a, b), (c, d) = m
    det = a * d - b * c
    if det == 0:
        return None
    return [[d / det, -b / det], [-c / det, a / det]]


def matmul(x, y):
    return [[sum(x[i][k] * y[k][j] for k in range(2)) for j in range(2)] for i in range(2)]


def undo_both(a, b):
    return matmul(inverse(b), inverse(a))


A = [[2, 1], [5, 3]]
B = [[1, 2], [0, 1]]
```

# The determinant is an area
## How much a matrix stretches area
A matrix sends the square with sides `[1, 0]` and `[0, 1]` to a slanted box, whose sides are the matrix's two columns. The **area** of that box is the **determinant**, `a·d - b·c`, with its sign left off.

- 2: every area doubles.
- 0: everything is pressed flat onto a line, and there is no inverse.
- Below 0: the plane is flipped over, as in a mirror.

With three rows, the determinant is the **volume** that the cube of side 1 becomes. It is worked out along the top row: each number there, times the two by two determinant of what is left without its row and its column, with the signs `+ - +`.

```sim
// The unit square, moved by [[1, shear], [0, stretch]]. Watch the area it becomes, which is the determinant: a shear
// slants the square and leaves its area alone, and a stretch below 0 flips it over, so the area passes 0 and goes below.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'shear', kind: 'number', default: 1, range: [-2, 2, 0.25], says: 'How far the top slides along' },
          { name: 'stretch', kind: 'number', default: -1, range: [-2, 2, 0.25], says: 'How far up the top ends' },
        ],
        measures: [{ name: 'area' }],
      },
      init: (params) => ({ t: 0, shear: params.shear, stretch: params.stretch }),
      step: (state) => ({ ...state, t: Math.min(1, state.t + 0.05) }),
      measures: (state) => ({ area: 1 - state.t + state.t * state.stretch }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const t = state.t;
        const b = t * state.shear;
        const d = 1 - t + t * state.stretch;
        const unit = Math.min(view.width, view.height) * 0.2;
        const ox = view.width / 2 - unit * 0.5;
        const oy = view.height / 2 + 10;
        const at = (x, y) => [ox + (x + b * y) * unit, oy - d * y * unit];
        c.strokeStyle = view.look.faint;
        c.lineWidth = 1;
        c.strokeRect(ox, oy - unit, unit, unit);
        c.beginPath();
        c.moveTo(ox - 2.2 * unit, oy);
        c.lineTo(ox + 3.2 * unit, oy);
        c.stroke();
        c.fillStyle = d >= 0 ? view.look.tints.green : view.look.tints.red;
        c.globalAlpha = 0.45;
        c.beginPath();
        c.moveTo(...at(0, 0));
        c.lineTo(...at(1, 0));
        c.lineTo(...at(1, 1));
        c.lineTo(...at(0, 1));
        c.fill();
        c.globalAlpha = 1;
        c.lineWidth = 3;
        c.strokeStyle = view.look.inks[0];
        c.beginPath();
        c.moveTo(...at(0, 0));
        c.lineTo(...at(1, 0));
        c.stroke();
        c.strokeStyle = view.look.inks[1];
        c.beginPath();
        c.moveTo(...at(0, 0));
        c.lineTo(...at(0, 1));
        c.stroke();
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`[[1, ${b.toFixed(2)}], [0, ${d.toFixed(2)}]]   area ${d.toFixed(2)}${d < 0 ? ', flipped' : ''}`, 12, view.height - 12);
      },
      says: (state) => `The square's area is now ${(1 - state.t + state.t * state.stretch).toFixed(2)}.`,
    },
  },
  { title: 'The area a square becomes', steps: 24, rate: 8, charts: ['area'] },
);
```

**In practice.** Take two sides of a triangle on the screen, from the same corner, as the columns. The determinant's sign then tells which way round the corners run. Graphics cards use this to skip triangles seen from behind: back-face culling.

> **Try it.** Write `det3(m)`, the determinant of a three by three matrix.

```python start det.py
def det2(m):
    (a, b), (c, d) = m
    return a * d - b * c


def det3(m):
    """Along the top row: each number times the det2 of what is left, signs + - +."""
    return 0


M = [[2, 1], [1, 3]]
for i in range(11):
    for j in range(11):
        x, y = i / 10, j / 10
        print('@dot square/before', x, y)
        print('@dot square/after', M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y)
print('the area the square became:', det2(M))
print('the volume the cube becomes:', det3([[2, 0, 0], [0, 3, 0], [0, 0, 4]]))
```
```python tests
check('a box of 2 by 3 by 4', lambda: det3([[2, 0, 0], [0, 3, 0], [0, 0, 4]]), 24)
check('[[1, 2, 3], [4, 5, 6], [7, 8, 10]]', lambda: det3([[1, 2, 3], [4, 5, 6], [7, 8, 10]]), -3)
check('two rows swapped is a mirror', lambda: det3([[0, 1, 0], [1, 0, 0], [0, 0, 1]]), -1)
check('flat', lambda: det3([[1, 2, 3], [4, 5, 6], [7, 8, 9]]), 0)
```
```done
The determinant of a product is the product of the determinants: do two moves, and their areas multiply.
```
```python answer
def det2(m):
    (a, b), (c, d) = m
    return a * d - b * c


def det3(m):
    (a, b, c), (d, e, f), (g, h, i) = m
    return a * det2([[e, f], [h, i]]) - b * det2([[d, f], [g, i]]) + c * det2([[d, e], [g, h]])
```

## The area of a triangle
The determinant works wherever an area is wanted. Take a triangle with corners `p`, `q` and `r`. The two arrows from `p`, one to `q` and one to `r`, are the sides of a slanted box, and the triangle is half of that box.

A determinant may come out below 0. An area may not.

> **Then.** Write `triangle(p, q, r)` with `det2`: make the two arrows from `p` the columns of a matrix.

```python start triangle.py on
def triangle(p, q, r):
    """The area of the triangle with corners p, q and r."""
    return 0


print('a right triangle of 4 by 3:', triangle([0, 0], [4, 0], [0, 3]))
```
```python tests
check('a right triangle of 4 by 3', lambda: triangle([0, 0], [4, 0], [0, 3]), 6)
check('the same, moved', lambda: triangle([1, 1], [5, 1], [1, 4]), 6)
check('the corners the other way round', lambda: triangle([0, 0], [0, 3], [4, 0]), 6)
check('a slanted one', lambda: triangle([2, 1], [4, 5], [-1, 3]), 8)
check('three corners on a line', lambda: triangle([0, 0], [1, 1], [2, 2]), 0)
```
```done
Half the box, and the sign thrown away. The next step keeps the sign, since it says something of its own.
```
```python answer
def det2(m):
    (a, b), (c, d) = m
    return a * d - b * c


def det3(m):
    (a, b, c), (d, e, f), (g, h, i) = m
    return a * det2([[e, f], [h, i]]) - b * det2([[d, f], [g, i]]) + c * det2([[d, e], [g, h]])


def triangle(p, q, r):
    u = [q[0] - p[0], q[1] - p[1]]
    w = [r[0] - p[0], r[1] - p[1]]
    return abs(det2([[u[0], w[0]], [u[1], w[1]]])) / 2
```

## Which way the path turns
Walk from `p` to `q`, then on to `r`. At `q` you turn left, or right, or go straight on. Make the arrow from `p` to `q` the first column of a matrix, and the arrow from `q` to `r` the second. The sign of its determinant says which: above 0 is a left turn, below 0 a right turn, and 0 is straight on, or straight back.

Programs that draw maps and games ask this all the time. Is the player left of the wall? Do two roads cross?

> **Then.** Write `turn(p, q, r)`, which gives `'left'`, `'right'` or `'straight'`.

```python start turn.py on
def turn(p, q, r):
    """Which way a walk from p to q turns at q, to go on to r."""
    return 'straight'


print('east, then north:', turn([0, 0], [1, 0], [1, 1]))
```
```python tests
check('east, then north', lambda: turn([0, 0], [1, 0], [1, 1]), 'left')
check('east, then south', lambda: turn([0, 0], [1, 0], [1, -1]), 'right')
check('on along a line', lambda: turn([0, 0], [1, 1], [3, 3]), 'straight')
check('north, then west', lambda: turn([2, 0], [2, 5], [0, 6]), 'left')
check('a sharp turn back', lambda: turn([0, 0], [4, 0], [1, -1]), 'right')
check('on along a line that does not go through [0, 0]', lambda: turn([0, 1], [1, 1], [2, 1]), 'straight')
```
```done
One determinant and its sign. The outline round a cloud of points is found with no more than this: walk round it, and drop each corner where the path turns the wrong way.
```
```python answer
def det2(m):
    (a, b), (c, d) = m
    return a * d - b * c


def turn(p, q, r):
    u = [q[0] - p[0], q[1] - p[1]]
    w = [r[0] - q[0], r[1] - q[1]]
    d = det2([[u[0], w[0]], [u[1], w[1]]])
    return 'left' if d > 0 else 'right' if d < 0 else 'straight'
```
```python answer both-from-p
def det2(m):
    (a, b), (c, d) = m
    return a * d - b * c


def turn(p, q, r):
    d = det2([[q[0] - p[0], r[0] - p[0]], [q[1] - p[1], r[1] - p[1]]])
    return 'left' if d > 0 else 'right' if d < 0 else 'straight'
```
```python fails corners-for-arrows
def det2(m):
    (a, b), (c, d) = m
    return a * d - b * c


def turn(p, q, r):
    d = det2([[q[0], r[0]], [q[1], r[1]]])
    return 'left' if d > 0 else 'right' if d < 0 else 'straight'
```
