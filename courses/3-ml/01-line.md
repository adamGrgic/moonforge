workspace: ml | Machine learning
project: ml1 | 1 · Learning from examples

# A rule with numbers in it
Ordinary programs are rules somebody wrote. In **machine learning** you write a rule with some numbers left open, and the numbers are found from examples.

Here are flats: how large, and what they cost. The rule is a line: `price = w * size + b`. Two numbers are open, `w` and `b`. They are called **parameters**, and the rule is a **model**.

- Run it. The dots are the examples, the other dots are what the model says.
- With w = 1 and b = 0 it says far too little.

**In practice.** Lines like this are still used for forecasts and estimates. Each of their numbers can be read and explained.

> **Try it.** Find a `w` and a `b` by hand, so that the model is never more than 25 off. What does `w` mean in plain words?

```python start line.py
sizes = [30, 45, 50, 62, 75, 80, 95, 110]      # square metres
prices = [118, 160, 172, 215, 250, 262, 310, 355]   # thousands

w = 1.0
b = 0.0


def model(size):
    return w * size + b


for size, price in zip(sizes, prices):
    print('@dot flats/true', size, price)
    print('@dot flats/model', size, model(size))
print('the farthest off:', max(abs(model(s) - p) for s, p in zip(sizes, prices)))
```
```python tests
check('never more than 25 off', lambda: max(abs(model(s) - p) for s, p in zip(sizes, prices)) <= 25)
```
```done
You just trained a model by hand: w is about three thousand for each square metre.
```
```python answer
sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 355]
w, b = 3.0, 25.0


def model(size):
    return w * size + b
```

# How wrong is it?
To get better by itself, the computer needs **one number** that says how wrong the model is. That is the **loss**.

The usual one: at each example take the difference, square it, and take the mean. Squaring does two things. Too much and too little both count, and one large mistake counts more than many small ones.

The chart shows the loss for many values of `w`. It is a valley, and the best `w` is at its floor. Learning is finding the floor.

**In practice.** The mean of the squared differences is the usual loss wherever a model guesses a number, such as a price or a temperature. Because big mistakes count most, a few wild examples can pull the whole model towards them.

> **Try it.** Write `loss(w, b)`, the mean of the squared differences.

```python start loss.py
sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 355]


def loss(w, b):
    return 0.0


for step in range(0, 61):
    w = step / 10
    print('@line loss', w, loss(w, 25))
print('w = 3 and b = 25:', loss(3, 25))
```
```python tests
check('w = 3, b = 25', lambda: loss(3, 25), sum((3 * s + 25 - p) ** 2 for s, p in zip(sizes, prices)) / 8)
check('w = 0, b = 0', lambda: loss(0, 0), sum(p * p for p in prices) / 8)
```
```done
Everything that follows, up to the largest language models, is making one such number small.
```
```python answer
sizes = [30, 45, 50, 62, 75, 80, 95, 110]
prices = [118, 160, 172, 215, 250, 262, 310, 355]


def loss(w, b):
    return sum((w * s + b - p) ** 2 for s, p in zip(sizes, prices)) / len(sizes)
```

# Feel which way is down
You stand in the valley in fog. You cannot see the floor, but your feet feel **which way it slopes**. So take a step down, and feel again. That is **gradient descent**.

The slope can be felt by trying: how much does the loss change if `w` is a tiny bit larger?

- A slope above 0: going right goes up. So step left.
- The step is the slope times a small number, the **learning rate**. Steep slopes make long steps, and near the floor they get short by themselves.

**In practice.** Nearly every neural network, language models among them, is trained by a form of gradient descent. There are only far more parameters.

> **Try it.** Write `slope(w)`: the loss at `w + e` less the loss at `w - e`, over `2 * e`. Then watch `w` walk.

```python start descent.py
def loss(w):
    return (w - 3) ** 2 + 1          # a valley with its floor at 3


def slope(w, e=1e-5):
    return 0.0


w = 0.0
rate = 0.1
for step in range(30):
    print('@line w', step, w)
    w = w - rate * slope(w)
print('it came to', round(w, 3))
```
```python tests
check('at 0 it goes down to the right', lambda: round(slope(0.0), 3), -6.0)
check('at 5 it goes up', lambda: round(slope(5.0), 3), 4.0)
check('at the floor it is level', lambda: abs(slope(3.0)) < 1e-6)
check('and w has walked there', lambda: abs(w - 3) < 0.01)
```
```done
Nobody told it where the floor was. It only ever felt the slope.
```
```python answer
def loss(w):
    return (w - 3) ** 2 + 1


def slope(w, e=1e-5):
    return (loss(w + e) - loss(w - e)) / (2 * e)


w = 0.0
rate = 0.1
for step in range(30):
    w = w - rate * slope(w)
```

# How long a step?
The learning rate is the number people turn most. Run it and look at the three lines:

- **Too small**: it creeps. After 25 steps it is still far away.
- **Just right**: it is there in a few steps.
- **Too large**: it jumps over the floor, lands higher than before, and jumps back farther still. The loss grows and grows. People say it **diverges**.

On this valley there is an exact border. Above it, every step ends higher.

**In practice.** The learning rate is usually the first thing looked at when training goes wrong. Large models often begin with a small rate, raise it, and then lower it slowly as they near the floor.

> **Try it.** Find a rate for `BEST` that is at the floor within 5 steps, closer than 0.001. Then find the border where it begins to fly away.

```python start rate.py
BEST = 0.3


def walk(rate, steps=25, w=0.0):
    way = [w]
    for _ in range(steps):
        w -= rate * 2 * (w - 3)          # the slope of (w - 3)²
        way.append(w)
    return way


for name, rate in [('small', 0.02), ('yours', BEST), ('large', 1.02)]:
    for step, w in enumerate(walk(rate)):
        print('@line w/' + name, step, w)
```
```python tests
check('within 5 steps', lambda: abs(walk(BEST, 5)[-1] - 3) < 0.001)
```
```done
Here 0.5 gets there in one step, and above 1 it flies away. Real valleys have no such neat answer: you try, and look at the loss.
```
```python answer
BEST = 0.5


def walk(rate, steps=25, w=0.0):
    way = [w]
    for _ in range(steps):
        w -= rate * 2 * (w - 3)
        way.append(w)
    return way
```

# The slope on paper
Feeling the slope by trying needs the loss twice for every parameter. A model with a million would need two million. But the slope can be worked out on paper.

The loss of one example is `(w·x + b - y)²`. Call what is in the brackets `error`. Then:

- the slope for `w` is `2 · error · x`,
- the slope for `b` is `2 · error`.

Over all examples, take the mean. Read it: a parameter is to blame as much as the mistake is large **and** as its input was.

**In practice.** Real training does not feel its slopes by trying, since that is far too slow. A program works them out, as you did here on paper.

> **Try it.** Write `slopes(w, b)`. It gives back both. `xs` are hundreds of square metres, so that the valley is not too narrow.

```python start slopes.py
xs = [0.30, 0.45, 0.50, 0.62, 0.75, 0.80, 0.95, 1.10]
ys = [1.18, 1.60, 1.72, 2.15, 2.50, 2.62, 3.10, 3.55]


def slopes(w, b):
    return 0.0, 0.0


w, b = 0.0, 0.0
for step in range(1000):
    dw, db = slopes(w, b)
    w, b = w - 0.3 * dw, b - 0.3 * db
    if step % 20 == 0:
        print('@line loss', step, sum((w * x + b - y) ** 2 for x, y in zip(xs, ys)) / len(xs))
print(f'price = {w:.3f} · size + {b:.3f}')
```
```python tests
def felt(w, b, e=1e-6):
    L = lambda w, b: sum((w * x + b - y) ** 2 for x, y in zip(xs, ys)) / len(xs)
    return [(L(w + e, b) - L(w - e, b)) / 2 / e, (L(w, b + e) - L(w, b - e)) / 2 / e]
check('as felt by trying, at 0 and 0', lambda: max(abs(a - c) for a, c in zip(slopes(0.0, 0.0), felt(0.0, 0.0))) < 1e-5)
check('and at 4 and 1', lambda: max(abs(a - c) for a, c in zip(slopes(4.0, 1.0), felt(4.0, 1.0))) < 1e-5)
check('the line it finds', lambda: (round(w, 1), round(b, 1)), (3.0, 0.3))
```
```done
Always hold slopes from paper against slopes that were felt. It finds most mistakes there are.
```
```python answer
xs = [0.30, 0.45, 0.50, 0.62, 0.75, 0.80, 0.95, 1.10]
ys = [1.18, 1.60, 1.72, 2.15, 2.50, 2.62, 3.10, 3.55]


def slopes(w, b):
    errors = [w * x + b - y for x, y in zip(xs, ys)]
    n = len(xs)
    return 2 * sum(e * x for e, x in zip(errors, xs)) / n, 2 * sum(errors) / n


w, b = 0.0, 0.0
for step in range(1000):
    dw, db = slopes(w, b)
    w, b = w - 0.3 * dw, b - 0.3 * db
```

# More than one thing to go by
A flat has a size, a floor and an age. Each gets a weight of its own, and the model adds up: `w1·x1 + w2·x2 + w3·x3 + b`.

Multiplying two rows of numbers one by one and adding up is the **dot product**. You will meet it everywhere: it is nearly all that a neural network does.

The slope for each weight is as before: the error times that weight's own input.

**In practice.** Models often go by hundreds or thousands of inputs at once, and a dot product does the adding up. Graphics cards are built to do a great many of them at once, which is why models are trained on them.

> **Try it.** Write `dot(a, b)`, and the line that corrects each weight. The true weights are 3, 0.5 and -1: does it find them?

```python start many.py
import random

random.seed(1)
TRUE = [3.0, 0.5, -1.0]
rows = [[random.random() for _ in TRUE] for _ in range(200)]


def dot(a, b):
    return 0.0


ys = [sum(t * x for t, x in zip(TRUE, row)) + 2 for row in rows]
w, b = [0.0, 0.0, 0.0], 0.0
for step in range(40):
    for row, y in zip(rows, ys):
        error = dot(w, row) + b - y
        # each weight goes against its slope: 0.1 * error * its input
        b -= 0.1 * error
print([round(one, 2) for one in w], round(b, 2))
```
```python tests
check('dot', lambda: dot([1, 2, 3], [4, 5, 6]), 32)
check('the three weights', lambda: [round(one, 1) for one in w], [3.0, 0.5, -1.0])
check('and b', lambda: round(b, 1), 2.0)
```
```done
Here it was corrected after every single example, and not after all of them. That is stochastic gradient descent, and it is how large models learn.
```
```python answer
import random

random.seed(1)
TRUE = [3.0, 0.5, -1.0]
rows = [[random.random() for _ in TRUE] for _ in range(200)]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


ys = [sum(t * x for t, x in zip(TRUE, row)) + 2 for row in rows]
w, b = [0.0, 0.0, 0.0], 0.0
for step in range(40):
    for row, y in zip(rows, ys):
        error = dot(w, row) + b - y
        w = [one - 0.1 * error * x for one, x in zip(w, row)]
        b -= 0.1 * error
```
