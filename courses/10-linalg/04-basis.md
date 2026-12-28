workspace: linalg | Linear algebra
project: la4 | 4 · Another point of view

# Other rulers
## One arrow, other numbers
`[3, 2]` means 3 of `[1, 0]` and 2 of `[0, 1]`. Those two arrows are the **standard basis**: the rulers every vector is measured with.

Any two arrows that do not lie on one line will do as well. Every vector of the plane is then some of the first plus some of the second. Those two amounts are its **coordinates** in that basis.

- Going from one basis to another is a **change of basis**.
- The amounts solve `c1 · b1 + c2 · b2 = v`: two equations, written out below.

Many hard problems are easy in the right basis. Picture formats keep a picture as amounts of waves instead of dots, and most of the amounts are near 0.

![The arrow v measured with the rulers b1 and b2 of this lesson: 2 of b1 and 1 of b2](figures/rulers.svg)

**In practice.** JPEG pictures usually change the rulers for colour too. Red, green and blue become one amount for brightness and two for colour, called YCbCr. The eye sees less detail in colour, so those two are often kept more coarsely.

> **Try it.** Write `coords(b1, b2, v)`: how many of `b1` and of `b2` make `v`.

```python start basis.py
def coords(b1, b2, v):
    """The c1 and c2 with c1 * b1 + c2 * b2 = v."""
    # Two equations with two unknowns, c1 and c2:
    #   b1[0] * c1 + b2[0] * c2 = v[0]
    #   b1[1] * c1 + b2[1] * c2 = v[1]
    # So b1 and b2 are the columns of a matrix, and [c1, c2] is what its inverse makes of v.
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
check('[3, 2] in [1, 0] and [1, 1]', lambda: near(coords([1, 0], [1, 1], [3, 2])), [1.0, 2.0])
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
```python answer one-unknown-after-the-other
def coords(b1, b2, v):
    if b1[0] == 0:
        c2 = v[0] / b2[0]
        return (v[1] - c2 * b2[1]) / b1[1], c2
    f = b1[1] / b1[0]
    c2 = (v[1] - f * v[0]) / (b2[1] - f * b2[0])
    return (v[0] - c2 * b2[0]) / b1[0], c2
```
```python fails rulers-as-rows
def coords(b1, b2, v):
    (a, b), (c, d) = b1, b2
    det = a * d - b * c
    return [(d * v[0] - b * v[1]) / det, (a * v[1] - c * v[0]) / det]
```

## Rulers at right angles
Solving for the amounts takes work. But where the two rulers are at a right angle to each other, and each has length 1, the amount of `b1` in `v` is only `dot(v, b1)`. Such a basis is called **orthonormal**.

The dot product measures how far `v` goes along `b1`. Since `b2` is at a right angle to `b1`, it adds nothing to that.

> **Then.** Write `coords_by_dot`, then put in `WORKS` the places in the list of the bases, counted from 0, for which it gives the right amounts.

```python start dots.py on
def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def coords_by_dot(b1, b2, v):
    """The amounts of b1 and of b2 in v, found with two dot products and nothing solved."""
    return [0, 0]


bases = [
    ([1, 0], [0, 1]),
    ([0.6, 0.8], [-0.8, 0.6]),
    ([1, 1], [1, -1]),
    ([2, 1], [1, 3]),
]
v = [3, 1]
for at, (b1, b2) in enumerate(bases):
    print(at, b1, b2, '  solved:', coords(b1, b2, v), '  by dot:', coords_by_dot(b1, b2, v))

# The places in bases, from 0, of those for which coords_by_dot is right.
WORKS = set()
```
```python tests
near = lambda v: [round(x, 6) for x in v]
check('the standard basis', lambda: near(coords_by_dot([1, 0], [0, 1], [5, 7])), [5.0, 7.0])
check('a basis turned a little', lambda: near(coords_by_dot([0.6, 0.8], [-0.8, 0.6], [3, 1])), [2.6, -1.8])
check('and it agrees with solving', lambda: near(coords_by_dot([0.6, 0.8], [-0.8, 0.6], [3, 1])), near(coords([0.6, 0.8], [-0.8, 0.6], [3, 1])))
check('the bases it works for', lambda: set(WORKS) == {0, 1})
```
```done
At a right angle, and of length 1: both must hold. `[1, 1]` and `[1, -1]` are at a right angle, but each is too long, so each amount comes out twice too large. Numerical code turns to orthonormal bases wherever it can, for this.
```
```python answer
def coords(b1, b2, v):
    det = b1[0] * b2[1] - b2[0] * b1[1]
    c1 = (v[0] * b2[1] - b2[0] * v[1]) / det
    c2 = (b1[0] * v[1] - v[0] * b1[1]) / det
    return [c1, c2]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def coords_by_dot(b1, b2, v):
    return [dot(v, b1), dot(v, b2)]


WORKS = {0, 1}
```
```python answer as-a-list
def coords(b1, b2, v):
    det = b1[0] * b2[1] - b2[0] * b1[1]
    return [(v[0] * b2[1] - b2[0] * v[1]) / det, (b1[0] * v[1] - v[0] * b1[1]) / det]


def coords_by_dot(b1, b2, v):
    return [v[0] * b1[0] + v[1] * b1[1], v[0] * b2[0] + v[1] * b2[1]]


WORKS = [0, 1]
```

# Arrows that only stretch
## How much it stretches
Most vectors are turned by a matrix. A few are only stretched:

`A · v = λ · v`

Such a `v` is an **eigenvector** of `A`, and `λ`, how much it is stretched, its **eigenvalue**.

- Run it: `[1, 1]` and `[1, -1]` keep their way, and `[1, 0]` is turned.
- In a basis of its eigenvectors a matrix only stretches, along each of them: the simplest it can be.

`A · v = λ · v` says: with `λ` taken from `a` and `d`, `A` sends `v` to `[0, 0]`, though `v` is not. Only a flat matrix does so, which gives

`λ² - (a + d) · λ + (a·d - b·c) = 0`

`a + d` is the **trace**, and the last part is the determinant again.

```sim
// An arrow v goes round the circle, and A · v is drawn from the same point. Watch the gap between their ways: for most v
// it is wide, and at the eigenvectors it closes to 0. A turn keeps no arrow's way, and its gap never closes.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'matrix', kind: 'choice', default: 'even', options: ['even', 'lopsided', 'turn'], says: 'even is [[2, 1], [1, 2]], lopsided [[4, 1], [2, 3]], turn [[0, -1], [1, 0]]' },
          { name: 'turn', kind: 'number', default: 5, range: [1, 20, 1], says: 'Degrees v goes round each step' },
        ],
        measures: [{ name: 'gap' }],
      },
      init: (params) => ({ angle: 0, matrix: params.matrix, turn: params.turn }),
      step: (state) => ({ ...state, angle: (state.angle + state.turn) % 360 }),
      measures(state) {
        const m = { even: [[2, 1], [1, 2]], lopsided: [[4, 1], [2, 3]], turn: [[0, -1], [1, 0]] }[state.matrix];
        const a = (state.angle * Math.PI) / 180;
        const [x, y] = [Math.cos(a), Math.sin(a)];
        const [u, w] = [m[0][0] * x + m[0][1] * y, m[1][0] * x + m[1][1] * y];
        const cos = (x * u + y * w) / Math.hypot(u, w);
        const gap = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
        return { gap: Math.min(gap, 180 - gap) };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const m = { even: [[2, 1], [1, 2]], lopsided: [[4, 1], [2, 3]], turn: [[0, -1], [1, 0]] }[state.matrix];
        const a = (state.angle * Math.PI) / 180;
        const [x, y] = [Math.cos(a), Math.sin(a)];
        const [u, w] = [m[0][0] * x + m[0][1] * y, m[1][0] * x + m[1][1] * y];
        const unit = Math.min(view.width, view.height) * 0.07;
        const ox = view.width / 2;
        const oy = view.height / 2;
        const cos = (x * u + y * w) / Math.hypot(u, w);
        const gap = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
        const lined = Math.min(gap, 180 - gap) < 3;
        c.strokeStyle = view.look.faint;
        c.lineWidth = 1;
        c.beginPath();
        c.arc(ox, oy, unit * 1.5, 0, Math.PI * 2);
        c.stroke();
        const line = (dx, dy, colour, width) => {
          c.strokeStyle = colour;
          c.lineWidth = width;
          c.beginPath();
          c.moveTo(ox, oy);
          c.lineTo(ox + dx * unit, oy - dy * unit);
          c.stroke();
        };
        line(u, w, lined ? view.look.tints.green : view.look.inks[1], lined ? 5 : 3);
        line(x * 1.5, y * 1.5, view.look.inks[0], 3);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = `v at ${Math.round(state.angle)}°:\nthe gap between v and A · v is ${Math.round(Math.min(gap, 180 - gap))}°`;
        // On a narrow phone it goes in two lines.
        const lines = view.width < 332 ? said.split('\n') : [said.replace('\n', ' ')];
        lines.forEach((line, at) => c.fillText(line, 12, view.height - 12 - 17 * (lines.length - 1 - at)));
        c.fillStyle = view.look.inks[0];
        c.fillText('v', 12, 20);
        c.fillStyle = view.look.inks[1];
        c.fillText('A · v', 32, 20);
      },
      says: (state) => `v at ${Math.round(state.angle)} degrees.`,
    },
  },
  { title: 'Looking for the arrows that only stretch', steps: 72, rate: 6, charts: ['gap'] },
);
```

**In practice.** Engineers use eigenvectors to find how a bridge or a building can shake. The matrix comes from its stiffness and mass. Each eigenvector is one shape of shaking, and its eigenvalue gives how fast. Look up normal modes.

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

## Which way it points
An eigenvalue says how much. The eigenvector says which way. For `[[a, b], [c, d]]` and its eigenvalue `λ`, the arrow `[b, λ - a]` is only stretched. Work out the top row of `A · v` by hand, and see why: it comes to `λ · b`.

Where `b` is 0, that arrow may be `[0, 0]`, which points no way at all. Then ask the bottom row: which `[x, y]` makes `c · x + d · y` come to `λ · y`?

For a matrix such as `[[2, 0], [0, 2]]` the bottom row may give `[0, 0]` too. It stretches every arrow alike, so any arrow will do.

> **Then.** Write `eigenvector(m, lam)`. It must never give `[0, 0]`.

```python start vector.py on
def eigenvector(m, lam):
    """An arrow, never [0, 0], that m only stretches, by lam."""
    return [1, 0]


A = [[2, 1], [1, 2]]
for lam in eigenvalues(A):
    v = eigenvector(A, lam)
    print('λ =', lam, '  v =', v, '  A v =', apply(A, v))
```
```python tests
def _wrong(m):
    """What is wrong with the arrow for each eigenvalue, said in words: nothing where all are right."""
    out = []
    for lam in eigenvalues(m):
        v = eigenvector(m, lam)
        if not any(abs(x) > 1e-9 for x in v):
            out.append(f'for λ = {lam}, {v}, which points no way')
        elif max(abs(a - lam * b) for a, b in zip(apply(m, v), v)) >= 1e-9:
            out.append(f'for λ = {lam}, {v}, which goes to {apply(m, v)}')
    return out


check('arrows that are wrong for [[2, 1], [1, 2]]', lambda: _wrong([[2, 1], [1, 2]]), [])
check('arrows that are wrong for [[4, 1], [2, 3]]', lambda: _wrong([[4, 1], [2, 3]]), [])
check('arrows that are wrong for [[3, 0], [1, 2]], where b is 0', lambda: _wrong([[3, 0], [1, 2]]), [])
check('arrows that are wrong for [[5, 0], [0, -2]], which only stretches', lambda: _wrong([[5, 0], [0, -2]]), [])
check('arrows that are wrong for [[2, 0], [0, 2]], which stretches all alike', lambda: _wrong([[2, 0], [0, 2]]), [])
```
```done
Two arrows, each kept on its line. Put them side by side as a basis, and in that basis the matrix only stretches: that is what finding them is for.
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


def eigenvector(m, lam):
    (a, b), (c, d) = m
    v = [b, lam - a]
    if v == [0, 0]:
        v = [lam - d, c]
    if v == [0, 0]:
        v = [1, 0]
    return v


A = [[2, 1], [1, 2]]
```
```python answer nearly-0-is-0
import math


def eigenvalues(m):
    (a, b), (c, d) = m
    root = math.sqrt((a + d) ** 2 - 4 * (a * d - b * c))
    return [(a + d + root) / 2, (a + d - root) / 2]


def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


def eigenvector(m, lam):
    (a, b), (c, d) = m
    for v in ((lam - d, c), (b, lam - a)):
        if max(abs(v[0]), abs(v[1])) > 1e-9:
            return v
    return (0, 1)
```
```python fails no-way-where-all-are-stretched-alike
import math


def eigenvalues(m):
    (a, b), (c, d) = m
    root = math.sqrt((a + d) ** 2 - 4 * (a * d - b * c))
    return [(a + d + root) / 2, (a + d - root) / 2]


def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


def eigenvector(m, lam):
    (a, b), (c, d) = m
    v = [b, lam - a]
    if v == [0, 0]:
        v = [lam - d, c]
    return v
```

## When no arrow keeps its way
A quarter turn turns every arrow, and none is only stretched. So it has no eigenvalue among the numbers we use. In the rule, the number under the root comes out below 0, and `math.sqrt` refuses it. Run it.

A shear is odd in another way. It keeps one way only, and its two roots are the same.

> **Further.** Make `eigenvalues` give `[]` where there is no root to take. What does the shear give?

```python start noroot.py on
TURN = [[0, -1], [1, 0]]
SHEAR = [[1, 1], [0, 1]]
print('a shear:', eigenvalues(SHEAR))
print('a quarter turn:', eigenvalues(TURN))
```
```python tests
check('a quarter turn', lambda: eigenvalues([[0, -1], [1, 0]]), [])
check('a turn and a stretch', lambda: eigenvalues([[1, -2], [1, 1]]), [])
check('a shear has one root, twice', lambda: eigenvalues([[1, 1], [0, 1]]), [1.0, 1.0])
check('and the rest as before', lambda: [round(x, 6) for x in eigenvalues([[4, 1], [2, 3]])], [5.0, 2.0])
```
```done
A turn has none, and a shear has one way, counted twice. Mathematicians give a turn its eigenvalues all the same, in numbers with a root of -1. Physics describes anything that spins with them.
```
```python answer
import math


def eigenvalues(m):
    (a, b), (c, d) = m
    t, det = a + d, a * d - b * c
    inside = t * t / 4 - det
    if inside < 0:
        return []
    r = math.sqrt(inside)
    return [t / 2 + r, t / 2 - r]
```

# Power iteration
## Multiply, and multiply again
A large matrix has no rule for its eigenvalues. But multiply almost any vector by `A`, again and again, and it turns toward the eigenvector whose eigenvalue is **largest** in size. Along that one it grows fastest, so in the end it wins.

- Make it length 1 again after each step, or its numbers soon grow too large to hold.
- At the end, `λ` is `dot(v, A·v)` over `dot(v, v)`.

This is **power iteration**. One early way of ranking pages on the web by the links between them was exactly this, on a matrix with a row for every page.

Look at the chart: each number of `v` settles on its place.

```sim
// Power iteration: v is multiplied by A and made length 1 again, step by step. A stretches by 1 along the dashed line and
// by `share` across it. Watch v swing onto the dashed line: the nearer the share is to 1, the slower it settles.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'share', kind: 'number', default: 0.7, range: [0, 0.95, 0.05], says: 'The second eigenvalue over the largest' },
          { name: 'start', kind: 'number', default: 120, range: [0, 180, 5], says: 'The way v points at first, in degrees' },
        ],
        measures: [{ name: 'off' }],
      },
      init: (params) => ({ angle: params.start, share: params.share, trail: [params.start] }),
      step(state) {
        const a = ((state.angle - 30) * Math.PI) / 180;
        const [along, across] = [Math.cos(a), Math.sin(a) * state.share];
        const angle = 30 + (Math.atan2(across, along) * 180) / Math.PI;
        return { ...state, angle, trail: [...state.trail, angle].slice(-40) };
      },
      measures(state) {
        const off = Math.abs(((state.angle - 30 + 540) % 360) - 180);
        return { off: Math.min(off, 180 - off) };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const r = Math.min(view.width, view.height) * 0.36;
        const ox = view.width / 2;
        const oy = view.height / 2;
        const to = (deg, len) => [ox + Math.cos((deg * Math.PI) / 180) * len, oy - Math.sin((deg * Math.PI) / 180) * len];
        c.strokeStyle = view.look.faint;
        c.lineWidth = 1;
        c.beginPath();
        c.arc(ox, oy, r, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([6, 5]);
        c.strokeStyle = view.look.dim;
        c.beginPath();
        c.moveTo(...to(210, r * 1.15));
        c.lineTo(...to(30, r * 1.15));
        c.stroke();
        c.setLineDash([]);
        state.trail.forEach((deg, at) => {
          c.fillStyle = view.look.inks[1];
          c.globalAlpha = 0.25 + (0.75 * at) / state.trail.length;
          c.beginPath();
          c.arc(...to(deg, r), 4, 0, Math.PI * 2);
          c.fill();
        });
        c.globalAlpha = 1;
        c.strokeStyle = view.look.inks[0];
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(ox, oy);
        c.lineTo(...to(state.angle, r));
        c.stroke();
        const off = Math.abs(((state.angle - 30 + 540) % 360) - 180);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`v is ${Math.min(off, 180 - off).toFixed(1)}° off the eigenvector`, 12, view.height - 12);
      },
      says: (state) => `v points at ${state.angle.toFixed(1)} degrees.`,
    },
  },
  { title: 'v settling on the largest eigenvector', steps: 40, rate: 3, charts: ['off'] },
);
```

**In practice.** The page ranking above is called PageRank. It adds a small chance of jumping to any page at all, which keeps every other eigenvalue smaller in size than the largest. Without that, the ranking might never settle.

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

## How fast it settles
The largest eigenvalue wins, but how soon? At each step every other way shrinks against it. What is left is a share of what was there: its own eigenvalue over the largest. Where that share is near 1, the race is close, and long.

Three matrices that only stretch: `P` by 2 and by 1.9, `Q` by 2 and by 1, `R` by 3 and by 1.

> **Then.** Put the stopping test in `settles`. Before you run it, write the three names in `ORDER`, the quickest to settle first.

```python start settle.py on
def settles(m, within=1e-9):
    """How many steps until λ moves by less than `within` from one step to the next."""
    v = [1.0] * len(m)
    lam, steps = None, 0
    while steps < 1000:
        v = apply(m, v)
        size = math.sqrt(sum(x * x for x in v))
        v = [x / size for x in v]
        steps += 1
        now = sum(x * y for x, y in zip(v, apply(m, v)))
        # stop here once now and lam differ by less than `within`
        # (the first time round there is no lam yet: it is None)
        lam = now
    return steps


P = [[2, 0], [0, 1.9]]
Q = [[2, 0], [0, 1]]
R = [[3, 0], [0, 1]]

ORDER = []

for name, m in (('P', P), ('Q', Q), ('R', R)):
    print(name, 'settles in', settles(m), 'steps')
```
```python tests
check('the order you decided', lambda: list(ORDER) == ['R', 'Q', 'P'])
check('and the order of the steps', lambda: settles(R) < settles(Q) < settles(P), True)
check('a close race is long', lambda: 100 < settles(P) < 1000, True)
check('an easy one is short', lambda: settles(R) < 20, True)
check('R turned round, where λ goes down and not up, takes as long as R', lambda: settles([[-3, 0], [0, -1]]), settles(R))
check('a wider `within` stops sooner', lambda: settles(P, 0.001) < settles(P), True)
```
```done
`R`, then `Q`, then `P`: shares of 1/3, 1/2 and 0.95. A matrix whose two largest eigenvalues are close takes many steps by this method, and better methods were made for it.
```
```python answer
import math


def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


def settles(m, within=1e-9):
    v = [1.0] * len(m)
    lam, steps = None, 0
    while steps < 1000:
        v = apply(m, v)
        size = math.sqrt(sum(x * x for x in v))
        v = [x / size for x in v]
        steps += 1
        now = sum(x * y for x, y in zip(v, apply(m, v)))
        if lam is not None and abs(now - lam) < within:
            return steps
        lam = now
    return steps


P = [[2, 0], [0, 1.9]]
Q = [[2, 0], [0, 1]]
R = [[3, 0], [0, 1]]

ORDER = ['R', 'Q', 'P']
```
```python answer in-round-brackets
import math


def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


def settles(m, within=1e-9):
    v = [1.0] * len(m)
    lam, steps = None, 0
    while steps < 1000:
        v = apply(m, v)
        size = math.sqrt(sum(x * x for x in v))
        v = [x / size for x in v]
        steps += 1
        now = sum(x * y for x, y in zip(v, apply(m, v)))
        if steps > 1 and -within < now - lam < within:
            break
        lam = now
    return steps


P = [[2, 0], [0, 1.9]]
Q = [[2, 0], [0, 1]]
R = [[3, 0], [0, 1]]

ORDER = ('R', 'Q', 'P')
```
```python fails going-down-counts-as-settled
import math


def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


def settles(m, within=1e-9):
    v = [1.0] * len(m)
    lam, steps = None, 0
    while steps < 1000:
        v = apply(m, v)
        size = math.sqrt(sum(x * x for x in v))
        v = [x / size for x in v]
        steps += 1
        now = sum(x * y for x, y in zip(v, apply(m, v)))
        if lam is not None and now - lam < within:
            break
        lam = now
    return steps


P = [[2, 0], [0, 1.9]]
Q = [[2, 0], [0, 1]]
R = [[3, 0], [0, 1]]

ORDER = ['R', 'Q', 'P']
```
```python fails within-is-not-asked
import math


def apply(m, v):
    return [sum(x * y for x, y in zip(row, v)) for row in m]


def settles(m, within=1e-9):
    v = [1.0] * len(m)
    lam, steps = None, 0
    while steps < 1000:
        v = apply(m, v)
        size = math.sqrt(sum(x * x for x in v))
        v = [x / size for x in v]
        steps += 1
        now = sum(x * y for x, y in zip(v, apply(m, v)))
        if lam is not None and abs(now - lam) < 1e-9:
            break
        lam = now
    return steps


P = [[2, 0], [0, 1.9]]
Q = [[2, 0], [0, 1]]
R = [[3, 0], [0, 1]]

ORDER = ['R', 'Q', 'P']
```
