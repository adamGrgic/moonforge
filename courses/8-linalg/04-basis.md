workspace: linalg | Linear algebra
project: la4 | 4 · Another point of view

# Other rulers
`[3, 2]` means 3 of `[1, 0]` and 2 of `[0, 1]`. Those two arrows are the **standard basis**: the rulers every vector is measured with.

Any two arrows that do not lie on one line will do as well. Every vector of the plane is then some of the first plus some of the second. Those two amounts are its **coordinates** in that basis.

- Going from one basis to another is a **change of basis**.
- To find the amounts, solve `c1 · b1 + c2 · b2 = v`: two equations, two unknowns.

Many hard problems are easy in the right basis. Picture formats keep a picture as amounts of waves instead of dots, and most of the amounts are near 0.

> **Try it.** Write `coords(b1, b2, v)`: how many of `b1` and of `b2` make `v`.

```python start basis.py
def coords(b1, b2, v):
    """The c1 and c2 with c1 * b1 + c2 * b2 = v."""
    return [0, 0]


b1, b2 = [1, 1], [1, -1]
v = [3, 1]
c1, c2 = coords(b1, b2, v)
print('in the basis', b1, b2, 'the vector', v, 'is', [c1, c2])
print('and back again:', [c1 * b1[0] + c2 * b2[0], c1 * b1[1] + c2 * b2[1]])
```
```python tests
near = lambda v: [round(x, 6) for x in v]
check('[3, 1] in [1, 1] and [1, -1]', lambda: near(coords([1, 1], [1, -1], [3, 1])), [2.0, 1.0])
check('in the standard basis it is itself', lambda: near(coords([1, 0], [0, 1], [5, 7])), [5.0, 7.0])
check('[4, 7] in [2, 1] and [1, 3]', lambda: near(coords([2, 1], [1, 3], [4, 7])), [1.0, 2.0])
```
```done
The same vector, other numbers. Which numbers you see depends on the rulers you chose.
```
```python answer
def coords(b1, b2, v):
    det = b1[0] * b2[1] - b2[0] * b1[1]
    c1 = (v[0] * b2[1] - b2[0] * v[1]) / det
    c2 = (b1[0] * v[1] - v[0] * b1[1]) / det
    return [c1, c2]
```

# Arrows that only stretch
Most vectors are turned by a matrix. A few are only stretched:

`A · v = λ · v`

Such a `v` is an **eigenvector** of `A`, and `λ`, how much it is stretched, its **eigenvalue**.

- Run it: `[1, 1]` and `[1, -1]` keep their way, and `[1, 0]` is turned.
- In a basis of its eigenvectors a matrix only stretches, along each of them. It is the simplest a matrix can be.

For two by two, the eigenvalues are the two roots of

`λ² - (a + d) · λ + (a·d - b·c) = 0`

`a + d` is called the **trace**, and the last part is the determinant again.

> **Try it.** Write `eigenvalues(m)`, the larger first.

```python start eigen.py
import math


def eigenvalues(m):
    """The two roots of λ² - (a + d) λ + (ad - bc) = 0, the larger first."""
    (a, b), (c, d) = m
    return [0.0, 0.0]


def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


A = [[2, 1], [1, 2]]
print('eigenvalues:', eigenvalues(A))
for v in ([1, 1], [1, -1], [1, 0]):
    print(v, 'goes to', apply(A, v))
```
```python tests
near = lambda v: [round(x, 6) for x in v]
check('[[2, 1], [1, 2]]', lambda: near(eigenvalues([[2, 1], [1, 2]])), [3.0, 1.0])
check('[[4, 1], [2, 3]]', lambda: near(eigenvalues([[4, 1], [2, 3]])), [5.0, 2.0])
check('a matrix that only stretches', lambda: near(eigenvalues([[5, 0], [0, -2]])), [5.0, -2.0])
```
```done
The roots of a square: fine for two by two. For a matrix of a thousand rows there is no such rule, and the next lesson does without one.
```
```python answer
import math


def eigenvalues(m):
    (a, b), (c, d) = m
    t, det = a + d, a * d - b * c
    r = math.sqrt(t * t / 4 - det)
    return [t / 2 + r, t / 2 - r]


def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]
```

# Power iteration
A large matrix has no rule for its eigenvalues. But multiply almost any vector by `A`, again and again, and it turns toward the eigenvector with the **largest** eigenvalue. Along that one it grows fastest, so in the end it wins.

- Make it length 1 again after each step, or its numbers soon grow too large to hold.
- At the end, `λ` is `dot(v, A·v)` over `dot(v, v)`.

This is **power iteration**. One early way of ranking pages on the web by the links between them was exactly this, on a matrix with a row for every page.

Look at the chart: each number of `v` settles on its place.

> **Try it.** Write the two lines in the loop: `v` becomes `m` times `v`, then is made length 1.

```python start power.py
import math


def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


def power(m, steps=60):
    v = [1.0] * len(m)
    for step in range(steps):
        for i, x in enumerate(v):
            print(f'@line direction/v{i}', step, x)
        # v becomes m times v, then is made length 1 again
    mv = apply(m, v)
    return sum(x * y for x, y in zip(v, mv)) / sum(x * x for x in v), v


A = [[2, 1, 0],
     [1, 3, 1],
     [0, 1, 4]]
lam, v = power(A)
print('the largest eigenvalue:', lam)
print('its eigenvector:', [round(x, 6) for x in v])
```
```python tests
check('the largest eigenvalue, 3 + √3', lambda: round(lam, 9), round(3 + math.sqrt(3), 9))
check('A v is λ v', lambda: max(abs(a - lam * b) for a, b in zip(apply(A, v), v)) < 1e-6)
check('v has length 1', lambda: round(math.sqrt(sum(x * x for x in v)), 9), 1.0)
```
```done
Nothing but matrix times vector, over and over. A graphics card does each step for millions of rows at once.
```
```python answer
import math


def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


def power(m, steps=60):
    v = [1.0] * len(m)
    for step in range(steps):
        v = apply(m, v)
        size = math.sqrt(sum(x * x for x in v))
        v = [x / size for x in v]
    mv = apply(m, v)
    return sum(x * y for x, y in zip(v, mv)) / sum(x * x for x in v), v


A = [[2, 1, 0],
     [1, 3, 1],
     [0, 1, 4]]
lam, v = power(A)
```
