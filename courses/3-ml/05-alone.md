workspace: ml | Machine learning
project: ml5 | 5 · Without a teacher

# Find the groups
Here are points, and nobody says which belong together. **K-means** finds k groups with two steps, over and over:

1. Every point goes to the **nearest centre**.
2. Every centre moves to the **middle of its points**.

Each step can only make the distances smaller, so it comes to rest. Where it rests depends on where it began. So it is run a few times, and the best is kept.

**In practice.** K-means is used to group customers by how they buy, and to cut the colours of a picture down to a few. Common tools run it several times from random starts, and keep the best.

> **Try it.** Write `step(points, centres)`, which does both once, and gives the new centres. One that nobody goes to stays where it is.

```python start kmeans.py
import math
import random

random.seed(4)
points = [(random.gauss(x, 0.6), random.gauss(y, 0.6))
          for x, y in [(1, 1), (5, 2), (3, 5)] for _ in range(40)]


def step(points, centres):
    return centres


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
check('two pairs', lambda: step([(0, 0), (0, 2), (10, 0), (10, 2)], [(1, 1), (9, 1)]), [(0.0, 1.0), (10.0, 1.0)])
check('one that nobody goes to', lambda: step([(0, 0), (2, 0)], [(1, 0), (99, 99)]), [(1.0, 0.0), (99, 99)])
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
    return [tuple(sum(axis) / len(group) for axis in zip(*group)) if group else centre for group, centre in zip(groups, centres)]


centres = [points[0], points[40], points[80]]
for _ in range(10):
    centres = step(points, centres)
```

# On one scale
A person is 1.8 metres tall and earns 40,000 a year. How far apart are two people? By these numbers their height does not count at all: a distance is ruled by whatever is written in large numbers.

So bring every column to the same scale: take away its **mean**, and divide by how far it usually strays, its **standard deviation**. Now 0 is ordinary, and 2 is remarkable, in any column.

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
    spreads = [math.sqrt(sum((v - m) ** 2 for v in c) / len(c)) or 1 for c, m in zip(columns, means)]
    return lambda row: [(v - m) / s for v, m, s in zip(row, means, spreads)]
```

# The direction that says most
Things are often described by a hundred numbers that mostly say the same. Can two or three stand for them all?

**PCA** looks for the direction in which the points **spread most**. Along it lies most of what tells them apart.

To find it, multiply any arrow by the table of how the columns vary together. It turns a little towards that direction. Again and again, and it points there. That is **power iteration**.

**In practice.** PCA is often the first look at a table with many columns: it draws the points as a picture in two. It is also used to shrink data before a slower model sees it.

> **Try it.** Write the loop body: the arrow times the table, then made 1 long again. These points lie along a line that rises by 1 for every 2 to the right.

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

# What would you like?
Five people gave stars to six films, and most places are empty. What would they give to the rest?

Suppose each film has two hidden numbers, say how funny and how loud it is. And each person has two: how much they like funny, and loud. A rating is then their **dot product**.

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

# Something is odd here
A pump has run for months, and its data is all of ordinary days. Nobody has examples of it breaking. How do you notice?

Learn what is **ordinary**, and watch for what is not. For each new value: how many standard deviations is it from the mean of the last ones? Beyond 3 or 4 it is worth a look.

Going by the **last few** values lets it follow slow changes, such as the warmth of a summer.

**In practice.** Checks like this watch servers, machines and payments, and raise an alarm when a number strays. They are easy to explain, which matters to whoever is woken by the alarm.

> **Try it.** Write `alarms(values, window, limit)`: the places whose value strays more than `limit` deviations from the `window` values before it.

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
