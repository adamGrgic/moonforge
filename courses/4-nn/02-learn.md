workspace: nn | Neural networks
project: nn2 | 2 · How it learns

# Gears
Turn a gear, and it turns the next one twice as fast, which turns a third three times as fast. How fast does the third turn? 2 × 3 = 6 times. That is the **chain rule**, and all of learning rests on it.

A network is such a chain: the weight changes the sum, the sum changes the output, the output changes the loss. How much does the loss change with the weight? **Multiply the slopes along the way.**

**In practice.** Nearly every neural network learns by this rule. A large one has millions of weights, and for each the slopes are multiplied along the way from that weight to the loss.

> **Try it.** Here `loss = (tanh(w · x) - y)²`. Write the slope of each step, and multiply. The slope of `tanh(z)` is `1 - tanh(z)²`.

```python start gears.py
import math


def loss(w, x=0.5, y=0.8):
    return (math.tanh(w * x) - y) ** 2


def slope(w, x=0.5, y=0.8):
    z = w * x
    a = math.tanh(z)
    dz_dw = 0            # z = w * x: how much does z change with w?
    da_dz = 0            # a = tanh(z)
    dl_da = 0            # loss = (a - y)²
    return dl_da * da_dz * dz_dw


e = 1e-6
for w in (0.0, 1.0, 3.0):
    print(w, 'on paper', round(slope(w), 5), 'felt', round((loss(w + e) - loss(w - e)) / 2 / e, 5))
```
```python tests
e = 1e-6
felt = lambda w: (loss(w + e) - loss(w - e)) / 2 / e
check('at 0', lambda: abs(slope(0.0) - felt(0.0)) < 1e-6)
check('at 1', lambda: abs(slope(1.0) - felt(1.0)) < 1e-6)
check('at 3', lambda: abs(slope(3.0) - felt(3.0)) < 1e-6)
```
```done
Three easy slopes instead of one hard one. However long the chain, each step knows only its own.
```
```python answer
import math


def loss(w, x=0.5, y=0.8):
    return (math.tanh(w * x) - y) ** 2


def slope(w, x=0.5, y=0.8):
    z = w * x
    a = math.tanh(z)
    return 2 * (a - y) * (1 - a * a) * x
```

# Numbers that remember
Doing this by hand for every network would be misery. So make numbers that **remember how they were made**. When all is worked out, go back along the way, and each hands the blame on to those it came from.

- In `c = a + b`, both get the blame of c as it is.
- In `c = a * b`, a gets the blame of c **times b**, and b times a.

A number used twice gets blame from both sides, and they **add up**. That is why it says `+=`.

**In practice.** The name for this is automatic differentiation. A person writes only how the answer is worked out, and the library finds every slope.

> **Try it.** Write the two `back` functions. This class is the heart of every library for deep learning.

```python start value.py
class Value:
    def __init__(self, data, made_of=(), back=lambda: None):
        self.data, self.grad = data, 0.0
        self.made_of, self.back = made_of, back

    def __add__(self, other):
        out = Value(self.data + other.data, (self, other))

        def back():
            pass            # out.grad goes to self.grad and to other.grad

        out.back = back
        return out

    def __mul__(self, other):
        out = Value(self.data * other.data, (self, other))

        def back():
            pass

        out.back = back
        return out


a, b, c = Value(2.0), Value(-3.0), Value(10.0)
ab = a * b
out = ab + c
out.grad = 1.0
out.back()
ab.back()
print(out.data, 'blames a with', a.grad, 'b with', b.grad, 'c with', c.grad)
```
```python tests
def play():
    a, b, c = Value(2.0), Value(-3.0), Value(10.0)
    ab = a * b
    out = ab + c
    out.grad = 1.0
    out.back(); ab.back()
    return a.grad, b.grad, c.grad
check('a · b + c', play, (-3.0, 2.0, 1.0))
def twice():
    a = Value(3.0)
    out = a * a
    out.grad = 1.0
    out.back()
    return a.grad
check('a · a: blame from both sides', twice, 6.0)
```
```done
No step knows of the whole. Each only multiplies what comes back to it by its own slope.
```
```python answer
class Value:
    def __init__(self, data, made_of=(), back=lambda: None):
        self.data, self.grad = data, 0.0
        self.made_of, self.back = made_of, back

    def __add__(self, other):
        out = Value(self.data + other.data, (self, other))

        def back():
            self.grad += out.grad
            other.grad += out.grad

        out.back = back
        return out

    def __mul__(self, other):
        out = Value(self.data * other.data, (self, other))

        def back():
            self.grad += out.grad * other.data
            other.grad += out.grad * self.data

        out.back = back
        return out
```

# The way back
In which order should the blame be handed on? A number may hand it on only once it has got **all of its own**, from everyone who used it.

So list the numbers such that each comes after those it was made of. Then go through that list **from the end**. If you did the algorithms course: it is a topological sort.

Going down into what each was made of, and adding it to the list afterwards, gives just that order.

**In practice.** Libraries for deep learning keep such a list as they go, and walk it from the end. Its numbers are kept until the way back reaches them, which is much of why training needs far more memory than using a model.

> **Try it.** Write `backward(end)`. It sets `end.grad` to 1, and calls `back` on each number once.

```python start backward.py
class Value:
    def __init__(self, data, made_of=(), back=lambda: None):
        self.data, self.grad, self.made_of, self.back = data, 0.0, made_of, back

    def __add__(self, other):
        out = Value(self.data + other.data, (self, other))
        out.back = lambda: (self.take(out.grad), other.take(out.grad))
        return out

    def __mul__(self, other):
        out = Value(self.data * other.data, (self, other))
        out.back = lambda: (self.take(out.grad * other.data), other.take(out.grad * self.data))
        return out

    def take(self, blame):
        self.grad += blame


def backward(end):
    order, seen = [], set()

    def visit(one):
        pass                 # seen? done. Else note it, visit what it is made of, then add it

    visit(end)
    end.grad = 1.0
    # and now back, from the end


x, w = Value(3.0), Value(2.0)
y = x * w + x
loss = y * y
backward(loss)
print('x:', x.grad, 'w:', w.grad)
```
```python tests
def play():
    x, w = Value(3.0), Value(2.0)
    y = x * w + x
    loss = y * y
    backward(loss)
    return loss.data, y.grad, w.grad, x.grad
check('(x·w + x)²', play, (81.0, 18.0, 54.0, 54.0))
def deep():
    x = Value(1.0)
    y = x
    for _ in range(20):
        y = y + y
    backward(y)
    return x.grad
check('doubled twenty times', deep, 2.0 ** 20)
```
```done
This is backpropagation. For any network it gives the slope of every weight, for about the price of running it twice.
```
```python answer
class Value:
    def __init__(self, data, made_of=(), back=lambda: None):
        self.data, self.grad, self.made_of, self.back = data, 0.0, made_of, back

    def __add__(self, other):
        out = Value(self.data + other.data, (self, other))
        out.back = lambda: (self.take(out.grad), other.take(out.grad))
        return out

    def __mul__(self, other):
        out = Value(self.data * other.data, (self, other))
        out.back = lambda: (self.take(out.grad * other.data), other.take(out.grad * self.data))
        return out

    def take(self, blame):
        self.grad += blame


def backward(end):
    order, seen = [], set()

    def visit(one):
        if one in seen:
            return
        seen.add(one)
        for each in one.made_of:
            visit(each)
        order.append(one)

    visit(end)
    end.grad = 1.0
    for one in reversed(order):
        one.back()
```

# It finds XOR by itself
Earlier you set the weights for XOR by hand. Now let them be found.

Two inputs, four neurons that bend, one that answers. The way back is written out here, as it is for a whole layer at a time:

1. `error` at the end: what was said, less what is true.
2. To each neuron of the middle goes the error, times the weight that led there, times its own slope.
3. Each weight is corrected by the blame of its neuron, times its input.

The grid shows what the network says between the corners, as it learns. Play it.

**In practice.** Real networks learn the same way, only with far more neurons, layers and examples. Nobody sets their weights: they are found, as here.

> **Try it.** Write the line for `blame`, step 2. The slope of tanh is `1 - h[j] ** 2`.

```python start finds.py
import math
import random

random.seed(3)
N = 4
W = [[random.uniform(-1, 1) for _ in range(2)] for _ in range(N)]
b = [0.0] * N
V = [random.uniform(-1, 1) for _ in range(N)]
c = 0.0
DATA = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)]


def run(x):
    h = [math.tanh(w[0] * x[0] + w[1] * x[1] + one) for w, one in zip(W, b)]
    return h, sum(v * one for v, one in zip(V, h)) + c


for round in range(2001):
    total = 0
    for x, y in DATA:
        h, said = run(x)
        error = said - y
        total += error ** 2
        blame = [0.0 for j in range(N)]
        for j in range(N):
            V[j] -= 0.1 * error * h[j]
            b[j] -= 0.1 * blame[j]
            for i in range(2):
                W[j][i] -= 0.1 * blame[j] * x[i]
        c -= 0.1 * error
    if round % 100 == 0:
        print('@line loss', round, total)
        print('@grid says', [[max(0, min(1, run((x / 10, y / 10))[1])) for x in range(11)]
                             for y in range(11)])
print([run(x)[1] > 0.5 for x, _ in DATA])
```
```python tests
check('all four', lambda: [int(run(x)[1] > 0.5) for x, _ in DATA], [0, 1, 1, 0])
check('and close', lambda: max(abs(run(x)[1] - y) for x, y in DATA) < 0.1)
```
```done
Nobody told the middle neurons what to look for. They found something that works.
```
```python answer
import math
import random

random.seed(3)
N = 4
W = [[random.uniform(-1, 1) for _ in range(2)] for _ in range(N)]
b = [0.0] * N
V = [random.uniform(-1, 1) for _ in range(N)]
c = 0.0
DATA = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)]


def run(x):
    h = [math.tanh(w[0] * x[0] + w[1] * x[1] + one) for w, one in zip(W, b)]
    return h, sum(v * one for v, one in zip(V, h)) + c


for _ in range(2001):
    for x, y in DATA:
        h, said = run(x)
        error = said - y
        blame = [error * V[j] * (1 - h[j] ** 2) for j in range(N)]
        for j in range(N):
            V[j] -= 0.1 * error * h[j]
            b[j] -= 0.1 * blame[j]
            for i in range(2):
                W[j][i] -= 0.1 * blame[j] * x[i]
        c -= 0.1 * error
```

# Trust, and check
A mistake in the way back is sly. The network learns anyway, only worse, and you look for the fault everywhere else.

So check it, once, on a tiny network. Feel each slope by trying: change the one weight a little each way, and see what the loss does. It must agree with what your way back says.

Compare them **in proportion**: the difference over the size of the two. Below 0.00001 is fine. Above 0.01 something is wrong.

**In practice.** Libraries for deep learning come with a tool for this check, for people who write a new kind of layer. Trying is too slow to train with, since it runs the network again for every weight.

> **Try it.** Write `felt(f, w, i)`, the slope of `f` for the i-th weight, and `apart(a, b)`. One of the two slopes given here is wrong. Which?

```python start check.py
def f(w):
    return (w[0] * 2 + w[1] * w[1] - 1) ** 2


def slopes(w):
    inside = w[0] * 2 + w[1] * w[1] - 1
    return [2 * inside * 2, 2 * inside * w[1]]        # one of these is wrong


def felt(f, w, i, e=1e-5):
    return 0.0


def apart(a, b):
    return abs(a - b) / max(abs(a) + abs(b), 1e-12)


w = [0.5, 3.0]
for i, one in enumerate(slopes(w)):
    print(i, 'on paper', one, 'felt', felt(f, w, i), 'apart', apart(one, felt(f, w, i)))
WRONG = None            # 0 or 1
```
```python tests
check('the first', lambda: round(felt(f, [0.5, 3.0], 0), 4), 36.0)
check('the second', lambda: round(felt(f, [0.5, 3.0], 1), 4), 108.0)
def same():
    w = [0.5, 3.0]
    felt(f, w, 0)
    return w
check('the weights are as they were', same, [0.5, 3.0])
check('which is wrong', lambda: WRONG, 1)
```
```done
The slope of w² is 2w, and the 2 was forgotten. It would have learned, at half the pace, for ever.
```
```python answer
def f(w):
    return (w[0] * 2 + w[1] * w[1] - 1) ** 2


def slopes(w):
    inside = w[0] * 2 + w[1] * w[1] - 1
    return [2 * inside * 2, 2 * inside * w[1]]


def felt(f, w, i, e=1e-5):
    more, less = list(w), list(w)
    more[i] += e
    less[i] -= e
    return (f(more) - f(less)) / (2 * e)


WRONG = 1
```
