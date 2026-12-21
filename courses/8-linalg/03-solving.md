workspace: linalg | Linear Algebra
project: la3 | 3 · Solving

# Equations, by elimination
Two equations with two unknowns:

`x + 2y = 5` and `3x + 4y = 6`

That is a matrix times an unknown vector: `A · [x, y] = [5, 6]`. To solve it, **eliminate**: take a multiple of one row away from the rows below it, so that a number there becomes 0.

- After that, the last row has only one unknown. Solve it.
- Then go back up, one row at a time, with what is known. That is **back substitution**.

Before each step the row with the largest number in that column is brought to the top, so that nothing is divided by 0. The same steps, written down in China some two thousand years ago, are how computers solve such systems today.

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

# Undoing a matrix
The **inverse** of a matrix `A`, written `A⁻¹`, undoes it. `A⁻¹ × A` is the **identity**, the matrix that changes nothing: 1s down the middle and 0s elsewhere.

Not every matrix has one. `[[1, 2], [2, 4]]` sends the whole plane onto one line, since its second row is twice the first. What was lost cannot be given back. Such a matrix is called **singular**.

For two by two there is a rule. The inverse of `[[a, b], [c, d]]` is `[[d, -b], [-c, a]]`, each divided by `a·d - b·c`. Where `a·d - b·c` is 0 there is none.

In practice programs solve with elimination instead of making an inverse: it is cheaper, and loses fewer digits.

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

# The determinant is an area
A matrix sends the square with sides `[1, 0]` and `[0, 1]` to a slanted box, whose sides are the matrix's two columns. The **area** of that box is the **determinant**, `a·d - b·c`.

- 2: every area doubles.
- 0: everything is pressed flat onto a line, and there is no inverse.
- Below 0: the plane is flipped over, as in a mirror.

With three rows, the determinant is the **volume** that the cube of side 1 becomes. It is worked out along the top row: each number there, times the two by two determinant of what is left without its row and its column, with the signs `+ - +`.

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
