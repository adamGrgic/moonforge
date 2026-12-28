workspace: ml | Machine learning
project: ml5 | 5 · Without a teacher

# Find the groups
## Two steps, over and over
Here are points, and nobody says which belong together. **K-means** finds k groups with two steps, over and over:

1. Every point goes to the **nearest centre**.
2. Every centre moves to the **middle of its points**.

```diagram
across
title: K-means: two steps, over and over, until nothing moves
start(Centres put down at random):::7 --> near[Each point goes to its nearest centre]:::0
near --> middle[Each centre moves to the middle of its points]:::2
middle -- something moved --> near
middle -- nothing moved --> rest(At rest):::3
```

Each step can only make the distances smaller, so it comes to rest. Where it rests depends on where it began. So it is run a few times, and the best is kept.

**In practice.** K-means is used to group customers by how they buy, and to cut the colours of a picture down to a few. Common tools have a setting for how many starts to try, and keep the best.

> **Try it.** Write `step(points, centres)`, which does both once, and gives the new centres. One that nobody goes to stays where it is.

```python start kmeans.py
import math
import random

random.seed(4)
points = [(random.gauss(x, 0.6), random.gauss(y, 0.6))
          for x, y in [(1, 1), (5, 2), (3, 5)] for _ in range(40)]


def step(points, centres):
    return [(0, 0), (0, 0), (0, 0)]  # placeholder: replace this line


centres = [points[0], points[40], points[80]]
for _ in range(10):
    centres = step(points, centres)
for p in points:
    print('@dot groups/points', *p)
for c in centres:
    print('@dot groups/centres', *c)
print([(round(x, 1), round(y, 1)) for x, y in centres])
```
```python tests
check('two pairs', lambda: [tuple(c) for c in step([(0, 0), (0, 2), (10, 0), (10, 2)], [(1, 1), (9, 1)])], [(0.0, 1.0), (10.0, 1.0)])
check('one that nobody goes to', lambda: [tuple(c) for c in step([(0, 0), (2, 0)], [(1, 0), (99, 99)])], [(1.0, 0.0), (99, 99)])
check('it finds all three', lambda: sorted((round(x), round(y)) for x, y in centres), [(1, 1), (3, 5), (5, 2)])
```
```done
How many groups there are it does not tell you. That you have to know, or to try.
```
```python answer
import math
import random

random.seed(4)
points = [(random.gauss(x, 0.6), random.gauss(y, 0.6))
          for x, y in [(1, 1), (5, 2), (3, 5)] for _ in range(40)]


def step(points, centres):
    groups = [[] for _ in centres]
    for p in points:
        groups[min(range(len(centres)), key=lambda i: math.dist(p, centres[i]))].append(p)
    return [tuple(sum(axis) / len(group) for axis in zip(*group)) if group else centre
            for group, centre in zip(groups, centres)]


centres = [points[0], points[40], points[80]]
for _ in range(10):
    centres = step(points, centres)
```
```python answer centres-as-lists
import math
import random

random.seed(4)
points = [(random.gauss(x, 0.6), random.gauss(y, 0.6))
          for x, y in [(1, 1), (5, 2), (3, 5)] for _ in range(40)]


def step(points, centres):
    groups = [[] for _ in centres]
    for p in points:
        far = [math.dist(p, c) for c in centres]
        groups[far.index(min(far))].append(p)
    new = []
    for c, group in zip(centres, groups):
        if group:
            new.append([sum(p[0] for p in group) / len(group), sum(p[1] for p in group) / len(group)])
        else:
            new.append(c)
    return new


centres = [points[0], points[40], points[80]]
for _ in range(10):
    centres = step(points, centres)
```

## How many groups?
K-means finds as many groups as it is told. Telling it is your part, and the points can help.

The **spread** is the sum of each point's squared distance to its nearest centre. More centres always make it smaller, and with a centre on every point it is 0. So look for where adding one more **stops helping much**. On a chart of spread against k, that is a bend like an elbow.

Play the two steps first, on three blobs. Whatever k it is told, it comes to rest. Only the spread can say which k was worth it.

```sim
// K-means at work on three blobs of points, one half-step at a time: first every point goes to its nearest centre, then
// every centre moves to the middle of its points. Watch how far the centres move each round shrink to nothing as it comes
// to rest. Try k from 1 to 6: it always comes to rest, and the groups it rests in are right only for the k you chose.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'k', kind: 'number', default: 3, range: [1, 6, 1], says: 'How many centres it is told to find' },
          { name: 'blur', kind: 'number', default: 0.8, range: [0.1, 1.5, 0.1], says: 'How widely each blob is spread' },
        ],
        measures: [{ name: 'moved' }],
      },
      init(params, seed) {
        let random = seed;
        const next = () => {
          const [value, after] = drawn(random);
          random = after;
          return value;
        };
        const gauss = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
        const middles = [[-2, -1], [2, -1], [0, 2]];
        const points = Array.from({ length: 90 }, (_, i) => {
          const [x, y] = middles[i % 3];
          return [x + params.blur * gauss(), y + params.blur * gauss()];
        });
        const from = Math.floor(next() * points.length);
        const centres = Array.from({ length: params.k }, (_, i) => points[(from + 31 * i) % points.length].slice());
        return { points, centres, owner: points.map(() => -1), moving: false, rounds: 0, moved: 0 };
      },
      step(state) {
        const near = (p) => state.centres.reduce((best, c, i) => ((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 < (p[0] - state.centres[best][0]) ** 2 + (p[1] - state.centres[best][1]) ** 2 ? i : best), 0);
        if (!state.moving) return { ...state, owner: state.points.map(near), moving: true };
        const centres = state.centres.map((c, i) => {
          const mine = state.points.filter((_, at) => state.owner[at] === i);
          return mine.length ? [mine.reduce((s, p) => s + p[0], 0) / mine.length, mine.reduce((s, p) => s + p[1], 0) / mine.length] : c;
        });
        const moved = centres.reduce((sum, c, i) => sum + Math.hypot(c[0] - state.centres[i][0], c[1] - state.centres[i][1]), 0);
        return { ...state, centres, moved, moving: false, rounds: state.rounds + 1 };
      },
      measures: (state) => ({ moved: state.moved }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const size = Math.min(view.width, view.height - 30 - foot) / 8;
        const at = ([x, y]) => [view.width / 2 + x * size, (view.height - 30 - foot) / 2 - (y - 0.4) * size];
        state.points.forEach((p, i) => {
          const [x, y] = at(p);
          c.fillStyle = state.owner[i] < 0 ? view.look.dim : view.look.inks[state.owner[i] % view.look.inks.length];
          c.fillRect(x - 3, y - 3, 6, 6);
        });
        state.centres.forEach((one, i) => {
          const [x, y] = at(one);
          c.strokeStyle = view.look.ink;
          c.fillStyle = view.look.inks[i % view.look.inks.length];
          c.beginPath();
          c.arc(x, y, 9, 0, 2 * Math.PI);
          c.fill();
          c.stroke();
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = `Round ${state.rounds}: ${state.moving ? 'each point went\nto its nearest centre' : 'each centre moved\nto the middle of its points'}`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 10 - foot + 17 * at));
      },
      says: (state) => `Round ${state.rounds}.`,
    },
  },
  { title: 'Two steps, over and over', steps: 30, rate: 2, charts: ['moved'] },
);
```

> **Then.** Write `spread(points, centres)`. Run it, look at the chart, and write the k at the elbow in `K`.

```python start elbow.py on
def spread(points, centres):
    return 0.0


def kmeans(points, k, rounds=20):
    centres = [points[i * len(points) // k] for i in range(k)]
    for _ in range(rounds):
        centres = step(points, centres)
    return centres


K = None
for k in range(1, 7):
    print('@line spread', k, spread(points, kmeans(points, k)))
```
```python tests
check('two points, one centre', lambda: spread([(0, 0), (4, 0)], [(1, 0)]), 10.0)
check('each goes by its nearest', lambda: spread([(0, 0), (10, 0)], [(0, 1), (10, 0), (5, 0)]), 1.0)
check('fewer for more centres', lambda: spread(points, kmeans(points, 4)) < spread(points, kmeans(points, 3)))
check('the elbow', lambda: K, 3)
```
```done
From 2 to 3 the spread fell by three quarters, and after 3 it hardly moved. The elbow is not always so plain: often it is a matter of judgement, or of what the groups are for.
```
```python answer
import math
import random

random.seed(4)
points = [(random.gauss(x, 0.6), random.gauss(y, 0.6))
          for x, y in [(1, 1), (5, 2), (3, 5)] for _ in range(40)]


def step(points, centres):
    groups = [[] for _ in centres]
    for p in points:
        groups[min(range(len(centres)), key=lambda i: math.dist(p, centres[i]))].append(p)
    return [tuple(sum(axis) / len(group) for axis in zip(*group)) if group else centre
            for group, centre in zip(groups, centres)]


centres = [points[0], points[40], points[80]]
for _ in range(10):
    centres = step(points, centres)


def spread(points, centres):
    return sum(min(math.dist(p, c) ** 2 for c in centres) for p in points)


def kmeans(points, k, rounds=20):
    centres = [points[i * len(points) // k] for i in range(k)]
    for _ in range(rounds):
        centres = step(points, centres)
    return centres


K = 3
```

## Four colours
The same two steps work on anything with a distance. A picture is points too: each pixel is three numbers, red, green and blue. The points before had two: if your `step` adds up only two, let it take the middle of all there are. Let it give each centre as a tuple, too, not a list: the program counts the colours with `set`, which takes no lists.

Group a picture's pixels into four, and paint each pixel the colour of its centre. It still looks like itself, and it needs only four colours.

> **Then.** Write `fewer(pixels, centres)`: ten rounds of `step`, then each pixel replaced by its nearest centre. The picture is a sky, a sun, grass and a house.

```python start colours.py on
rng = random.Random(5)
SKY, SUN, GRASS, HOUSE = (100, 150, 230), (250, 220, 60), (60, 170, 70), (180, 60, 50)


def colour(r, c):
    if 1 <= r <= 3 and 8 <= c <= 10:
        return SUN
    if 4 <= r <= 9 and 2 <= c <= 5:
        return HOUSE
    return SKY if r < 6 else GRASS


picture = [[tuple(min(255, max(0, v + rng.gauss(0, 12))) for v in colour(r, c)) for c in range(12)]
           for r in range(12)]
pixels = [p for row in picture for p in row]
START = [picture[0][0], picture[2][9], picture[11][11], picture[7][3]]


def fewer(pixels, centres, rounds=10):
    return [(0, 0, 0)] * 144  # placeholder: replace this line


bright = lambda p: sum(p) / 3
painted = fewer(pixels, START)
print('@grid before', [[bright(p) for p in row] for row in picture])
print('@grid after', [[bright(p) for p in painted[r * 12:r * 12 + 12]] for r in range(12)])
print(len(set(painted)), 'colours')
```
```python tests
painted = lambda: fewer(pixels, START)
check('four colours', lambda: len(set(painted())), 4)
check('each pixel near what it was', lambda: sum(math.dist(a, b) for a, b in zip(pixels, painted())) / len(pixels) < 25)
check('the sun is still yellow', lambda: math.dist(painted()[2 * 12 + 9], SUN) < 10)
check('the house is still red', lambda: math.dist(painted()[7 * 12 + 3], HOUSE) < 10)
```
```done
Pictures were once kept so, with a table of 256 colours. Begin all four centres in the sky, and the sun is lost: where k-means starts still matters.
```
```python answer
import math
import random

random.seed(4)
points = [(random.gauss(x, 0.6), random.gauss(y, 0.6))
          for x, y in [(1, 1), (5, 2), (3, 5)] for _ in range(40)]


def step(points, centres):
    groups = [[] for _ in centres]
    for p in points:
        groups[min(range(len(centres)), key=lambda i: math.dist(p, centres[i]))].append(p)
    return [tuple(sum(axis) / len(group) for axis in zip(*group)) if group else centre
            for group, centre in zip(groups, centres)]


rng = random.Random(5)
SKY, SUN, GRASS, HOUSE = (100, 150, 230), (250, 220, 60), (60, 170, 70), (180, 60, 50)


def colour(r, c):
    if 1 <= r <= 3 and 8 <= c <= 10:
        return SUN
    if 4 <= r <= 9 and 2 <= c <= 5:
        return HOUSE
    return SKY if r < 6 else GRASS


picture = [[tuple(min(255, max(0, v + rng.gauss(0, 12))) for v in colour(r, c)) for c in range(12)]
           for r in range(12)]
pixels = [p for row in picture for p in row]
START = [picture[0][0], picture[2][9], picture[11][11], picture[7][3]]


def fewer(pixels, centres, rounds=10):
    for _ in range(rounds):
        centres = step(pixels, centres)
    return [min(centres, key=lambda c: math.dist(p, c)) for p in pixels]
```

# On one scale
## Large numbers rule
A person is 1.8 metres tall and earns 40,000 a year. How far apart are two people? By these numbers their height does not count at all: a distance is ruled by whatever is written in large numbers.

![Six people by height and pay. As written, a metre counts as much as a thousand of pay, so they stand on one line and height says nothing; on one scale both columns count](figures/ml5-scale.svg)

So bring every column to the same scale: take away its **mean**, and divide by how far it usually strays, its **standard deviation**: the root of the mean of the squared distances from the mean. (This is `statistics.pstdev`, and not `stdev`.) Now 0 is ordinary, and 2 is remarkable, in any column.

Gradient descent needs it as well. Without it the valley is a narrow gorge.

Learn the mean and the spread from the **training rows alone**, and use them for all others.

**In practice.** Forgetting to scale is a common reason a model learns badly. Scaling with the test rows too is a quiet leak.

> **Try it.** Write `scaler(rows)`, which gives back a function that scales a row. A column that never changes becomes 0.

```python start scale.py
import math


def scaler(rows):
    return lambda row: row


people = [[1.60, 30_000], [1.70, 40_000], [1.80, 90_000], [1.90, 40_000]]
scaled = scaler(people)
for one in people:
    print(one, '->', [round(v, 2) for v in scaled(one)])
```
```python tests
check('two columns', lambda: [[round(v, 3) for v in scaler([[1, 10], [3, 30]])(row)] for row in ([1, 10], [3, 30], [2, 20])], [[-1.0, -1.0], [1.0, 1.0], [0.0, 0.0]])
check('one that never changes', lambda: scaler([[5, 1], [5, 3]])([5, 3]), [0.0, 1.0])
check('a new row goes by the old scale', lambda: scaler([[0], [2]])([11]), [10.0])
```
```done
Two lines that are forgotten in half of all first attempts.
```
```python answer
import math


def scaler(rows):
    columns = list(zip(*rows))
    means = [sum(c) / len(c) for c in columns]
    spreads = [math.sqrt(sum((v - m) ** 2 for v in c) / len(c)) or 1
               for c, m in zip(columns, means)]
    return lambda row: [(v - m) / s for v, m, s in zip(row, means, spreads)]
```

## Who is nearest?
Here are five people, by height in metres and pay in a year. A new one comes, 1.61 tall with a pay of 42,000. Which of the five is most like them?

Measured as written, a metre counts as much as one unit of pay. Measured after `scaler`, each column counts by how unusual the difference is.

> **Then.** Before you run it, decide which person is nearest each way, and write their places, from 0, in `RAW` and `SCALED`.

```python start nearest.py on
people = [[1.60, 52_000], [1.85, 41_000], [1.62, 60_000], [1.75, 30_000], [1.90, 45_000]]
new = [1.61, 42_000]
RAW = None
SCALED = None

scaled = scaler(people)
raw = [math.dist(one, new) for one in people]
fair = [math.dist(scaled(one), scaled(new)) for one in people]
print('as written:   ', [round(d) for d in raw])
print('on one scale: ', [round(d, 2) for d in fair])
```
```python tests
check('nearest as written', lambda: RAW, 1)
check('nearest on one scale', lambda: SCALED, 0)
```
```done
As written, only pay counts, and the nearest is 24 centimetres taller. On one scale, the person of the same height wins, though their pay is 10,000 more. Which is right depends on what "alike" should mean, and scaling is how you say it.
```
```python answer
import math


def scaler(rows):
    columns = list(zip(*rows))
    means = [sum(c) / len(c) for c in columns]
    spreads = [math.sqrt(sum((v - m) ** 2 for v in c) / len(c)) or 1
               for c, m in zip(columns, means)]
    return lambda row: [(v - m) / s for v, m, s in zip(row, means, spreads)]


RAW = 1
SCALED = 0
```

## One very rich man
Seven people earn between 30 and 45 thousand, and one earns five million. His pay makes the standard deviation huge, and on that scale the seven others are squeezed together, nearly alike.

A scale that one row cannot move goes by the **middle** instead. Take away the median, and divide by how wide the middle half is: the median of the upper half, less the median of the lower half.

> **Then.** Write `robust(rows)`, a scaler made so. `middle` gives the median. A column whose middle half has no width divides by 1.

```python start robust.py on
def middle(values):
    v, n = sorted(values), len(values)
    return v[n // 2] if n % 2 else (v[n // 2 - 1] + v[n // 2]) / 2


def robust(rows):
    return lambda row: row


pay = [[30], [32], [35], [38], [40], [41], [45], [5000]]
for name, scale in (('standard', scaler(pay)), ('robust', robust(pay))):
    print(name, [round(scale(one)[0], 3) for one in pay])
```
```python tests
check('four in a row', lambda: [robust([[1], [2], [3], [4]])(row) for row in ([2.5], [4], [0.5])], [[0.0], [0.75], [-1.0]])
check('two columns', lambda: robust([[1, 10], [2, 10], [3, 10], [4, 10]])([3.5, 12]), [0.5, 2.0])
check('the middle of the eight is 0', lambda: robust(pay)([39]), [0.0])
check('the seven are told apart', lambda: robust(pay)([45])[0] - robust(pay)([30])[0] > 1)
check('rows in no order: the halves are of the sorted values', lambda: robust([[4], [1], [3], [2]])([4]), [0.75])
```
```done
On the standard scale the seven differ by 0.009, and on the robust one by more than 1.5. The rich man is still far out, as he should be, but he no longer decides for everybody.
```
```python answer
import math


def scaler(rows):
    columns = list(zip(*rows))
    means = [sum(c) / len(c) for c in columns]
    spreads = [math.sqrt(sum((v - m) ** 2 for v in c) / len(c)) or 1
               for c, m in zip(columns, means)]
    return lambda row: [(v - m) / s for v, m, s in zip(row, means, spreads)]


def middle(values):
    v, n = sorted(values), len(values)
    return v[n // 2] if n % 2 else (v[n // 2 - 1] + v[n // 2]) / 2


def robust(rows):
    columns = list(zip(*rows))
    mids = [middle(c) for c in columns]
    widths = []
    for c in columns:
        v, half = sorted(c), len(c) // 2
        widths.append((middle(v[-half:]) - middle(v[:half])) or 1)
    return lambda row: [(x - m) / w for x, m, w in zip(row, mids, widths)]


pay = [[30], [32], [35], [38], [40], [41], [45], [5000]]
```

# The direction that says most
## Where the points spread
Things are often described by a hundred numbers that mostly say the same. Can two or three stand for them all?

**PCA** looks for the direction in which the points **spread most**. Along it lies most of what tells them apart.

![Points along a line that rises by 1 for every 2 to the right: the direction of most spread runs along them, and the one square to it says almost nothing](figures/ml5-pca.svg)

To find it, multiply any arrow by the table of how the columns vary together. It turns a little towards that direction. Again and again, and it points there. That is **power iteration**.

An arrow is a list of numbers, one for each column. To multiply it by the table, take the dot product of each row with it. The arrow's length is the root of the sum of its squares.

**In practice.** PCA is often the first look at a table with many columns: it draws the points as a picture in two. It is also used to shrink data before a slower model sees it.

> **Try it.** Write the loop body: the arrow times the table, then divided by its length, to be 1 long again. These points rise by 1 for every 2 to the right.

```python start pca.py
import math
import random

random.seed(6)
places = [random.gauss(0, 1) for _ in range(150)]
points = [(2 * t + random.gauss(0, 0.2), t + random.gauss(0, 0.2)) for t in places]


def together(points):
    """How the columns vary together: a small table."""
    n, k = len(points), len(points[0])
    means = [sum(c) / n for c in zip(*points)]
    return [[sum((p[i] - means[i]) * (p[j] - means[j]) for p in points) / n for j in range(k)]
            for i in range(k)]


def direction(points, rounds=50):
    table = together(points)
    arrow = [1.0] * len(table)
    for _ in range(rounds):
        pass
    return arrow


arrow = direction(points)
for p in points:
    print('@dot cloud/points', *p)
for k in range(-30, 31, 3):
    print('@dot cloud/direction', arrow[0] * k / 10, arrow[1] * k / 10)
print([round(one, 2) for one in arrow])
```
```python tests
check('it is 1 long', lambda: math.hypot(*direction(points)), 1.0)
check('and rises by 1 for every 2', lambda: abs(direction(points)[1] / direction(points)[0] - 0.5) < 0.05)
check('along one column only', lambda: [round(abs(v), 2) for v in direction([(1, 0), (2, 0), (5, 0)])], [1.0, 0.0])
```
```done
The same few lines rank web pages, and show the main movements of a protein.
```
```python answer
import math
import random

random.seed(6)
places = [random.gauss(0, 1) for _ in range(150)]
points = [(2 * t + random.gauss(0, 0.2), t + random.gauss(0, 0.2)) for t in places]


def together(points):
    n, k = len(points), len(points[0])
    means = [sum(c) / n for c in zip(*points)]
    return [[sum((p[i] - means[i]) * (p[j] - means[j]) for p in points) / n for j in range(k)]
            for i in range(k)]


def direction(points, rounds=50):
    table = together(points)
    arrow = [1.0] * len(table)
    for _ in range(rounds):
        turned = [sum(a * b for a, b in zip(row, arrow)) for row in table]
        long = math.hypot(*turned)
        arrow = [one / long for one in turned]
    return arrow
```

## How much it says
A direction is worth keeping if much of the spread lies along it. Lay each point on the arrow: take the mean away from the point, and the dot product of what is left with the arrow says how far along it lies. The spread of those places, over all the spread there is, is its **share**. Spread here is the **variance**: the mean of the squared distances from the mean.

First play the loop you wrote, on a cloud you can turn and stretch. The rounder the cloud, the slower the arrow finds its way.

```sim
// Power iteration: an arrow is multiplied, step after step, by the table of how the two columns vary together, and made
// 1 long again. Watch it turn towards the direction in which the points spread most. Make the cloud rounder: the less one
// direction stands out, the slower the arrow turns.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'stretch', kind: 'number', default: 3, range: [1.1, 6, 0.1], says: 'How many times longer the cloud is than wide' },
          { name: 'tilt', kind: 'number', default: 120, range: [0, 175, 5], says: 'The direction of the cloud, in degrees' },
        ],
        measures: [{ name: 'off' }],
      },
      init(params, seed) {
        let random = seed;
        const next = () => {
          const [value, after] = drawn(random);
          random = after;
          return value;
        };
        const gauss = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
        const turn = (params.tilt * Math.PI) / 180;
        const points = Array.from({ length: 150 }, () => {
          const [u, v] = [params.stretch * gauss(), gauss()];
          return [u * Math.cos(turn) - v * Math.sin(turn), u * Math.sin(turn) + v * Math.cos(turn)];
        });
        const mean = [0, 1].map((c) => points.reduce((s, p) => s + p[c], 0) / points.length);
        const table = [0, 1].map((i) => [0, 1].map((j) => points.reduce((s, p) => s + (p[i] - mean[i]) * (p[j] - mean[j]), 0) / points.length));
        const [[a, b], [, d]] = table;
        const most = Math.atan2(2 * b, a - d) / 2;
        return { points, mean, table, arrow: [Math.SQRT1_2, Math.SQRT1_2], most: [Math.cos(most), Math.sin(most)], turns: 0 };
      },
      step(state) {
        const [[a, b], [c, d]] = state.table;
        const [x, y] = state.arrow;
        const turned = [a * x + b * y, c * x + d * y];
        const long = Math.hypot(...turned);
        return { ...state, arrow: turned.map((one) => one / long), turns: state.turns + 1 };
      },
      measures(state) {
        const cos = Math.abs(state.arrow[0] * state.most[0] + state.arrow[1] * state.most[1]);
        return { off: (Math.acos(Math.min(1, cos)) * 180) / Math.PI };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const size = Math.min(view.width, view.height - 30 - foot) / 26;
        const centre = [view.width / 2, (view.height - 30 - foot) / 2];
        const at = ([x, y]) => [centre[0] + (x - state.mean[0]) * size, centre[1] - (y - state.mean[1]) * size];
        c.fillStyle = view.look.dim;
        for (const p of state.points) {
          const [x, y] = at(p);
          c.fillRect(x - 2, y - 2, 4, 4);
        }
        const line = (dir, long, ink, width) => {
          c.strokeStyle = ink;
          c.lineWidth = width;
          c.beginPath();
          c.moveTo(centre[0] - dir[0] * long, centre[1] + dir[1] * long);
          c.lineTo(centre[0] + dir[0] * long, centre[1] - dir[1] * long);
          c.stroke();
        };
        line(state.most, size * 12, view.look.faint, 1);
        line(state.arrow, size * 9, view.look.accent, 3);
        c.lineWidth = 1;
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const cos = Math.abs(state.arrow[0] * state.most[0] + state.arrow[1] * state.most[1]);
        const off = ((Math.acos(Math.min(1, cos)) * 180) / Math.PI).toFixed(1);
        const said = `After ${state.turns} turns: ${off}° off\nthe direction of most spread.`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 10 - foot + 17 * at));
      },
      says: (state) => `${state.turns} turns.`,
    },
  },
  { title: 'Turning towards the spread', steps: 30, rate: 2, charts: ['off'] },
);
```

All the spread there is: add up the table's numbers from top left to bottom right, each column's own variance.

> **Then.** Write `share(points, arrow)`. What share does the best direction of these points have? And of a round cloud, which has no direction at all?

```python start share.py on
def share(points, arrow):
    return 0.0


rng = random.Random(9)
round_cloud = [(rng.gauss(0, 1), rng.gauss(0, 1)) for _ in range(300)]
print('along a line:', share(points, direction(points)))
print('a round cloud:', share(round_cloud, direction(round_cloud)))
```
```python tests
check('along one column', lambda: share([(1, 0), (3, 0)], [1.0, 0.0]), 1.0)
check('across it', lambda: share([(1, 0), (3, 0)], [0.0, 1.0]), 0.0)
check('a slanted arrow on a square', lambda: round(share([(1, 1), (-1, 1), (1, -1), (-1, -1)], [0.6, 0.8]), 6), 0.5)
check('the line', lambda: share(points, direction(points)) > 0.99)
check('the round cloud', lambda: 0.5 <= share(round_cloud, direction(round_cloud)) < 0.65)
```
```done
The line's direction holds 99 in a hundred of its spread: one number per point instead of two, and almost nothing lost. A round cloud gives about a half, and no direction is worth more than another.
```
```python answer
import math
import random

random.seed(6)
places = [random.gauss(0, 1) for _ in range(150)]
points = [(2 * t + random.gauss(0, 0.2), t + random.gauss(0, 0.2)) for t in places]


def together(points):
    n, k = len(points), len(points[0])
    means = [sum(c) / n for c in zip(*points)]
    return [[sum((p[i] - means[i]) * (p[j] - means[j]) for p in points) / n for j in range(k)]
            for i in range(k)]


def direction(points, rounds=50):
    table = together(points)
    arrow = [1.0] * len(table)
    for _ in range(rounds):
        turned = [sum(a * b for a, b in zip(row, arrow)) for row in table]
        long = math.hypot(*turned)
        arrow = [one / long for one in turned]
    return arrow


def share(points, arrow):
    n = len(points)
    means = [sum(c) / n for c in zip(*points)]
    along = [sum((p[i] - means[i]) * a for i, a in enumerate(arrow)) for p in points]
    table = together(points)
    return sum(one * one for one in along) / n / sum(table[i][i] for i in range(len(table)))


rng = random.Random(9)
round_cloud = [(rng.gauss(0, 1), rng.gauss(0, 1)) for _ in range(300)]
```

## The next direction
Here are points in three columns. To find the second direction, take the first one **out**: from each point, less its mean, take away how far along the arrow it lies, times the arrow. What is left has no spread along it, and the same loop finds the next.

> **Then.** Write `second(points)`. Does it stand square to the first? How much of the spread do the first two hold together?

```python start second.py on
def second(points):
    return direction(points)


rng = random.Random(3)
solid = []
for _ in range(200):
    t, u = rng.gauss(0, 2), rng.gauss(0, 1)
    solid.append((t + u, t - u, rng.gauss(0, 0.1)))
one, two = direction(solid), second(solid)
print('first', [round(v, 3) for v in one], ' second', [round(v, 3) for v in two])
print('the two together hold', share(solid, one) + share(solid, two))
```
```python tests
dot = lambda a, b: sum(x * y for x, y in zip(a, b))
check('it is 1 long', lambda: round(math.hypot(*second(solid)), 6), 1.0)
check('square to the first', lambda: abs(dot(second(solid), direction(solid))) < 1e-6)
check('on a flat table', lambda: [round(abs(v), 2) for v in second([(2, 0, 0), (-2, 0, 0), (0, 1, 0), (0, -1, 0)])], [0.0, 1.0, 0.0])
check('the two hold nearly all', lambda: share(solid, direction(solid)) + share(solid, second(solid)) > 0.99)
moved = [(x + 10, y + 5, z - 3) for x, y, z in solid]
check('a cloud far from 0 has the same second direction', lambda: abs(dot(second(moved), second(solid))) > 0.999)
check('and it is square to its first', lambda: abs(dot(second(moved), direction(moved))) < 1e-6)
```
```done
Three columns, and two directions hold all but a thousandth: the points lie on a sheet, and the third column was noise. Moved far from 0, the cloud gave the same directions, as spread does not care where a cloud stands. Taking out one direction and looking again is how every next one is found.
```
```python answer
import math
import random

random.seed(6)
places = [random.gauss(0, 1) for _ in range(150)]
points = [(2 * t + random.gauss(0, 0.2), t + random.gauss(0, 0.2)) for t in places]


def together(points):
    n, k = len(points), len(points[0])
    means = [sum(c) / n for c in zip(*points)]
    return [[sum((p[i] - means[i]) * (p[j] - means[j]) for p in points) / n for j in range(k)]
            for i in range(k)]


def direction(points, rounds=50):
    table = together(points)
    arrow = [1.0] * len(table)
    for _ in range(rounds):
        turned = [sum(a * b for a, b in zip(row, arrow)) for row in table]
        long = math.hypot(*turned)
        arrow = [one / long for one in turned]
    return arrow


def share(points, arrow):
    n = len(points)
    means = [sum(c) / n for c in zip(*points)]
    along = [sum((p[i] - means[i]) * a for i, a in enumerate(arrow)) for p in points]
    table = together(points)
    return sum(one * one for one in along) / n / sum(table[i][i] for i in range(len(table)))


rng = random.Random(9)
round_cloud = [(rng.gauss(0, 1), rng.gauss(0, 1)) for _ in range(300)]


def second(points):
    first, n = direction(points), len(points)
    means = [sum(c) / n for c in zip(*points)]
    rest = []
    for p in points:
        centred = [v - m for v, m in zip(p, means)]
        along = sum(v * a for v, a in zip(centred, first))
        rest.append(tuple(v - along * a for v, a in zip(centred, first)))
    return direction(rest)


rng = random.Random(3)
solid = []
for _ in range(200):
    t, u = rng.gauss(0, 2), rng.gauss(0, 1)
    solid.append((t + u, t - u, rng.gauss(0, 0.1)))
```

# What would you like?
## Hidden numbers
Five people gave stars to six films, and most places are empty. What would they give to the rest?

Suppose each film has two hidden numbers, say how funny and how loud it is. And each person has two: how much they like funny, and loud. A rating is then their **dot product**.

![Five people by six films, the unknown stars as question marks, taken to be two hidden numbers for each person times two for each film](figures/ml5-films.svg)

Nobody knows those numbers. So begin with random ones, and correct both sides wherever a rating is known. Then multiply out, and the empty places are filled. This won a prize of a million dollars once.

**In practice.** Sites that sell or stream have used this to suggest what to buy or watch next. Their hidden numbers are rarely as plain as funny or loud.

> **Try it.** Write the correction. The slope for a person's number is `error ·` the film's, and the other way round.

```python start films.py
import random

random.seed(1)
STARS = [[5, 4, 0, 1, 1, 0], [4, 5, 5, 0, 1, 1], [1, 0, 1, 5, 4, 5],
         [0, 1, 2, 4, 5, 0], [5, 0, 4, 1, 0, 1]]   # 0: unknown
HIDDEN = 2
people = [[random.random() for _ in range(HIDDEN)] for _ in STARS]
films = [[random.random() for _ in range(HIDDEN)] for _ in STARS[0]]


def said(p, f):
    return sum(a * b for a, b in zip(people[p], films[f]))


for _ in range(4000):
    for p, row in enumerate(STARS):
        for f, stars in enumerate(row):
            if stars:
                error = said(p, f) - stars
                for h in range(HIDDEN):
                    # correct people[p][h] and films[f][h], with a rate of 0.01
                    pass

print('@grid known', STARS)
print('@grid all', [[round(min(5, max(0, said(p, f))), 1) for f in range(6)] for p in range(5)])
```
```python tests
off = lambda: max(abs(said(p, f) - s) for p, row in enumerate(STARS) for f, s in enumerate(row) if s)
check('what is known is nearly right', lambda: off() < 0.8)
check('person 1 would like film 3', lambda: said(0, 2) > 3.5)
check('and person 5 not film 5', lambda: said(4, 4) < 2.5)
```
```done
The hidden numbers were never named. The model made them up, since they help: the first step to neural networks.
```
```python answer
import random

random.seed(1)
STARS = [[5, 4, 0, 1, 1, 0], [4, 5, 5, 0, 1, 1], [1, 0, 1, 5, 4, 5],
         [0, 1, 2, 4, 5, 0], [5, 0, 4, 1, 0, 1]]
HIDDEN = 2
people = [[random.random() for _ in range(HIDDEN)] for _ in STARS]
films = [[random.random() for _ in range(HIDDEN)] for _ in STARS[0]]


def said(p, f):
    return sum(a * b for a, b in zip(people[p], films[f]))


for _ in range(4000):
    for p, row in enumerate(STARS):
        for f, stars in enumerate(row):
            if stars:
                error = said(p, f) - stars
                for h in range(HIDDEN):
                    a, b = people[p][h], films[f][h]
                    people[p][h] -= 0.01 * error * b
                    films[f][h] -= 0.01 * error * a
```

## Films that are alike
The hidden numbers were never named, but they can be read. Two films with hidden numbers that point the same way are liked by the same people.

How alike two arrows are, whatever their length: the **cosine**, their dot product over both lengths. It is 1 for the same way, 0 for square.

> **Then.** Write `alike(f)`: the other films, the most alike first. Which films go together?

```python start alike.py on
import math


def alike(f):
    return [g for g in range(len(films)) if g != f]


for f in range(len(films)):
    print('film', f + 1, 'is most like', [g + 1 for g in alike(f)][:2])
```
```python tests
check('not itself', lambda: f'{0 not in alike(0)} {len(alike(0))}', 'True 5')
check('the first film', lambda: set(alike(0)[:2]), {1, 2})
check('the fourth', lambda: set(alike(3)[:2]), {4, 5})
check('the fifth', lambda: set(alike(4)[:2]), {3, 5})
check('the last', lambda: set(alike(5)[:2]), {3, 4})
check('it goes by the way they point, and not by how long they are', lambda: (lambda kept: (globals().update(films=[[1, 0], [0.1, 0], [5, 5]]), alike(0), globals().update(films=kept))[1])(films), [1, 2])
```
```done
Two families, the first three films and the last three, though nobody said so. That is all "people who liked this also liked" needs.
```
```python answer
import math
import random

random.seed(1)
STARS = [[5, 4, 0, 1, 1, 0], [4, 5, 5, 0, 1, 1], [1, 0, 1, 5, 4, 5],
         [0, 1, 2, 4, 5, 0], [5, 0, 4, 1, 0, 1]]
HIDDEN = 2
people = [[random.random() for _ in range(HIDDEN)] for _ in STARS]
films = [[random.random() for _ in range(HIDDEN)] for _ in STARS[0]]


def said(p, f):
    return sum(a * b for a, b in zip(people[p], films[f]))


for _ in range(4000):
    for p, row in enumerate(STARS):
        for f, stars in enumerate(row):
            if stars:
                error = said(p, f) - stars
                for h in range(HIDDEN):
                    a, b = people[p][h], films[f][h]
                    people[p][h] -= 0.01 * error * b
                    films[f][h] -= 0.01 * error * a


def alike(f):
    cosine = lambda a, b: sum(x * y for x, y in zip(a, b)) / math.hypot(*a) / math.hypot(*b)
    others = [g for g in range(len(films)) if g != f]
    return sorted(others, key=lambda g: -cosine(films[f], films[g]))
```

## Somebody new
A sixth person joins, and has given stars to two films: five to the first, one to the fourth. The films' hidden numbers are learned already, and should not move for one person.

So learn only the newcomer's two numbers: begin with `[0.5, 0.5]`, and correct them, as before, against the two ratings alone.

> **Then.** Write `newcomer(known)`, where `known` says stars by film. Then guess what they would give the others.

```python start newcomer.py on
def newcomer(known, rounds=2000, rate=0.01):
    return [0.5] * HIDDEN


before = [list(one) for one in films]
me = newcomer({0: 5, 3: 1})
print([round(sum(a * b for a, b in zip(me, films[f])), 1) for f in range(len(films))])
```
```python tests
guess = lambda me, f: sum(a * b for a, b in zip(me, films[f]))
check('the two it was told', lambda: [round(guess(newcomer({0: 5, 3: 1}), f)) for f in (0, 3)], [5, 1])
check('the rest of the first family', lambda: min(guess(newcomer({0: 5, 3: 1}), f) for f in (1, 2)) > 4)
check('and not the second', lambda: max(guess(newcomer({0: 5, 3: 1}), f) for f in (4, 5)) < 2)
check('the films did not move', lambda: (newcomer({0: 5}), films)[1], before)
check('told nothing, it stays where it began', lambda: newcomer({}), [0.5, 0.5])
```
```done
Two ratings were enough to place them, since the films were known. With none at all there is nothing to go by: shops show what is popular to newcomers for this reason.
```
```python answer
import math
import random

random.seed(1)
STARS = [[5, 4, 0, 1, 1, 0], [4, 5, 5, 0, 1, 1], [1, 0, 1, 5, 4, 5],
         [0, 1, 2, 4, 5, 0], [5, 0, 4, 1, 0, 1]]
HIDDEN = 2
people = [[random.random() for _ in range(HIDDEN)] for _ in STARS]
films = [[random.random() for _ in range(HIDDEN)] for _ in STARS[0]]


def said(p, f):
    return sum(a * b for a, b in zip(people[p], films[f]))


for _ in range(4000):
    for p, row in enumerate(STARS):
        for f, stars in enumerate(row):
            if stars:
                error = said(p, f) - stars
                for h in range(HIDDEN):
                    a, b = people[p][h], films[f][h]
                    people[p][h] -= 0.01 * error * b
                    films[f][h] -= 0.01 * error * a


def alike(f):
    cosine = lambda a, b: sum(x * y for x, y in zip(a, b)) / math.hypot(*a) / math.hypot(*b)
    others = [g for g in range(len(films)) if g != f]
    return sorted(others, key=lambda g: -cosine(films[f], films[g]))


def newcomer(known, rounds=2000, rate=0.01):
    me = [0.5] * HIDDEN
    for _ in range(rounds):
        for f, stars in known.items():
            error = sum(a * b for a, b in zip(me, films[f])) - stars
            me = [m - rate * error * b for m, b in zip(me, films[f])]
    return me


before = [list(one) for one in films]
```

# Something is odd here
## Learn what is ordinary
A pump has run for months, and its data is all of ordinary days. Nobody has examples of it breaking. How do you notice?

Learn what is **ordinary**, and watch for what is not. For each new value: how many standard deviations is it from the mean of the last ones? Beyond 3 or 4 it is worth a look.

Going by the **last few** values lets it follow slow changes, such as the warmth of a summer.

**In practice.** Checks like this watch servers, machines and payments, and raise an alarm when a number strays. They are easy to explain, which matters to whoever is woken by the alarm.

> **Try it.** Write `alarms(values, window, limit)`: the places whose value strays more than `limit` deviations from the mean of the `window` values before it. The first `window` values have too few before them, and raise no alarm.

```python start odd.py
import math
import random

random.seed(8)
values = [20 + 3 * math.sin(i / 25) + random.gauss(0, 0.4) for i in range(200)]
values[90] += 5
values[150] -= 5


def alarms(values, window=20, limit=5):
    return []


found = alarms(values)
for i, value in enumerate(values):
    print('@dot warmth/' + ('alarm' if i in found else 'ordinary'), i, value)
print(found)
```
```python tests
check('both are found, and nothing else', lambda: alarms(values), [90, 150])
check('nothing before there are enough', lambda: alarms([1, 99, 1], 5), [])
check('a lower limit cries wolf', lambda: len(alarms(values, 20, 2)) > 5)
check('just at the limit is not more: 0, 2, 0, 2 have the mean 1 and the deviation 1, so 3 strays by 2', lambda: alarms([0, 2, 0, 2, 3], 4, 2), [])
```
```done
After an alarm, the odd value is itself in the window for a while, and makes it deaf. Good ones leave it out.
```
```python answer
import math
import random

random.seed(8)
values = [20 + 3 * math.sin(i / 25) + random.gauss(0, 0.4) for i in range(200)]
values[90] += 5
values[150] -= 5


def alarms(values, window=20, limit=5):
    out = []
    for i in range(window, len(values)):
        last = values[i - window:i]
        mean = sum(last) / window
        spread = math.sqrt(sum((v - mean) ** 2 for v in last) / window)
        if abs(values[i] - mean) > limit * spread:
            out.append(i)
    return out
```

## Deaf after an alarm
Here a second glitch comes ten readings after the first. The first is still among the last twenty, and it has made the spread wide: the second slips through.

Play it, with the second glitch ten readings after the first. Then make the gap longer than the window.

```sim
// A watch on a stream of readings: each new value is held to the band of the window of values before it, its mean and
// four of its deviations either side. Two glitches come, `gap` readings apart. Watch the band widen after the first:
// while the first is still in the window, the second can slip through. Make the gap longer than the window, and both ring.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'gap', kind: 'number', default: 10, range: [2, 60, 1], says: 'How many readings after the first glitch the second comes' },
          { name: 'window', kind: 'number', default: 20, range: [5, 50, 1], says: 'How many readings before a value it is held to' },
        ],
        measures: [{ name: 'alarms' }],
      },
      init(params, seed) {
        let random = seed;
        const next = () => {
          const [value, after] = drawn(random);
          random = after;
          return value;
        };
        const gauss = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
        const values = Array.from({ length: 200 }, (_, i) => 20 + 3 * Math.sin(i / 25) + 0.4 * gauss());
        values[70] += 5;
        values[70 + params.gap] += 5;
        return { values, second: 70 + params.gap, window: params.window, seen: params.window, alarms: [], bands: [] };
      },
      step(state) {
        if (state.seen >= state.values.length) return state;
        const alarms = [...state.alarms];
        const bands = [...state.bands];
        for (let k = 0; k < 4 && state.seen + k < state.values.length; k += 1) {
          const i = state.seen + k;
          const last = state.values.slice(i - state.window, i);
          const mean = last.reduce((a, b) => a + b, 0) / last.length;
          const deviation = Math.sqrt(last.reduce((a, b) => a + (b - mean) ** 2, 0) / last.length);
          bands.push([mean - 4 * deviation, mean + 4 * deviation]);
          if (Math.abs(state.values[i] - mean) > 4 * deviation) alarms.push(i);
        }
        return { ...state, alarms, bands, seen: Math.min(state.values.length, state.seen + 4) };
      },
      measures: (state) => ({ alarms: state.alarms.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        // Many alarms go in as many lines as they need.
        c.font = '13px sans-serif';
        const alarms = ['Alarms so far:'];
        for (const one of (state.alarms.join(', ') || 'none').split(' ')) {
          const longer = `${alarms.at(-1)} ${one}`;
          if (c.measureText(`${longer}.`).width > view.width - 24) alarms.push(one);
          else alarms[alarms.length - 1] = longer;
        }
        const more = 17 * (alarms.length - 1);
        const x = (i) => 16 + ((view.width - 32) * i) / state.values.length;
        const y = (v) => view.height - 54 - foot - more - ((view.height - 78 - foot - more) * (v - 12)) / 18;
        c.fillStyle = view.look.line;
        state.bands.forEach(([low, high], k) => {
          const i = state.window + k;
          c.fillRect(x(i), y(high), Math.max(1, x(i + 1) - x(i)), y(low) - y(high));
        });
        state.values.slice(0, state.seen).forEach((v, i) => {
          c.fillStyle = state.alarms.includes(i) ? view.look.tints.red : view.look.ink;
          const r = state.alarms.includes(i) ? 5 : 2;
          c.fillRect(x(i) - r, y(v) - r, 2 * r, 2 * r);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = `Glitches at 70 and ${state.second}.\nShaded: what passes as ordinary.`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 28 - foot - more + 17 * at));
        alarms.forEach((line, at) => c.fillText(at === alarms.length - 1 ? `${line}.` : line, 12, view.height - 10 - more + 17 * at));
      },
      says: (state) => `${state.alarms.length} alarms after ${state.seen} readings.`,
    },
  },
  { title: 'Deaf after an alarm', steps: 50, rate: 6, charts: ['alarms'] },
);
```

Keep what raised an alarm **out** of the window. Then the window holds only ordinary days, and one glitch cannot hide the next.

> **Then.** Write `kept(values, window, limit)`: like `alarms`, but a value that raised an alarm never goes into a later window. Its window is the last `window` values that raised none.

```python start deaf.py on
values[100] += 5


def kept(values, window=20, limit=5):
    return alarms(values, window, limit)


print('alarms:', alarms(values))
found = kept(values)
print('kept:  ', found)
for i, value in enumerate(values):
    print('@dot warmth/' + ('alarm' if i in found else 'ordinary'), i, value)
```
```python tests
check('the first way misses the second glitch', lambda: alarms(values), [90, 150])
check('kept finds all three', lambda: kept(values), [90, 100, 150])
check('nothing before there are enough', lambda: kept([1, 99, 1], 5), [])
check('three glitches in a row', lambda: kept([0, 1] * 15 + [9, 9, 9] + [0, 1] * 5, 20, 5), [30, 31, 32])
check('just at the limit is not more: 0, 2, 0, 2 have the mean 1 and the deviation 1, so 3 strays by 2', lambda: kept([0, 2, 0, 2, 3], 4, 2), [])
```
```done
Now it hears every glitch. It has a fault of its own: if the pump truly changes, every new value raises an alarm and none is let in, so it never learns the new ordinary. Somebody has to say so.
```
```python answer
import math
import random

random.seed(8)
values = [20 + 3 * math.sin(i / 25) + random.gauss(0, 0.4) for i in range(200)]
values[90] += 5
values[150] -= 5


def alarms(values, window=20, limit=5):
    out = []
    for i in range(window, len(values)):
        last = values[i - window:i]
        mean = sum(last) / window
        spread = math.sqrt(sum((v - mean) ** 2 for v in last) / window)
        if abs(values[i] - mean) > limit * spread:
            out.append(i)
    return out


values[100] += 5


def kept(values, window=20, limit=5):
    out, ordinary = [], []
    for i, value in enumerate(values):
        if len(ordinary) >= window:
            last = ordinary[-window:]
            mean = sum(last) / window
            spread = math.sqrt(sum((v - mean) ** 2 for v in last) / window)
            if abs(value - mean) > limit * spread:
                out.append(i)
                continue
        ordinary.append(value)
    return out
```
