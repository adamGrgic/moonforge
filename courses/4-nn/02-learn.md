workspace: nn | Neural networks
project: nn2 | 2 · How it learns

# Gears
## Slopes multiply along a chain
Turn a gear, and it turns the next one twice as fast, which turns a third three times as fast. How fast does the third turn? 2 × 3 = 6 times. That is the **chain rule**, and all of learning rests on it.

A network is such a chain: the weight changes the sum, the sum changes the output, the output changes the loss. How much does the loss change with the weight? **Multiply the slopes along the way.**

The output here is bent by `tanh`: a smooth bend like the sigmoid of Machine learning, but from -1 to 1.

```diagram
across
title: The chain from the weight to the loss: each link knows only its own slope
w[Weight w]:::0 -- how z moves with w --> z[z = w · x]:::1
z -- how a moves with z --> a[a = tanh z]:::2
a -- how the loss moves with a --> loss[Loss = the square of a - y]:::3
```

**In practice.** Nearly every neural network learns by this rule. A large one has thousands of millions of weights, and for each the slopes are multiplied along the way from that weight to the loss.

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

## A longer chain, and a shared start
Put a second neuron after the first: `h = tanh(w · x)`, then `a = tanh(v · h)`, then the loss. Now there are two weights, and a chain from each to the loss.

```diagram
across
title: Two weights, two chains: from the loss back to a, the way is shared
w[w]:::0 --> h[h = tanh of w · x]:::1
h --> a[a = tanh of v · h]:::4
v[v]:::0 --> a
a --> loss[Loss]:::4
```

The chain from `v` is short: loss, `a`, `v`. The one from `w` is longer: loss, `a`, `h`, `w`. But both **begin** with the same two gears, from the loss back to `a`. Work those out once, and use them for both.

> **Then.** Write both slopes in `slopes(w, v)`, and hold them against the slopes that were felt.

```python start chain.py
import math


def loss(w, v, x=0.5, y=0.8):
    return (math.tanh(v * math.tanh(w * x)) - y) ** 2


def slopes(w, v, x=0.5, y=0.8):
    h = math.tanh(w * x)
    a = math.tanh(v * h)
    dl_dw = 0
    dl_dv = 0
    return dl_dw, dl_dv


e = 1e-6
for w, v in ((0.5, 1.0), (2.0, -1.0)):
    felt = ((loss(w + e, v) - loss(w - e, v)) / 2 / e, (loss(w, v + e) - loss(w, v - e)) / 2 / e)
    print(w, v, ' on paper', slopes(w, v), ' felt', felt)
```
```python tests
e = 1e-6
felt = lambda w, v: ((loss(w + e, v) - loss(w - e, v)) / 2 / e, (loss(w, v + e) - loss(w, v - e)) / 2 / e)
near = lambda w, v: max(abs(a - c) for a, c in zip(slopes(w, v), felt(w, v))) < 1e-6
check('at 0.5 and 1', lambda: near(0.5, 1.0))
check('at 2 and -1', lambda: near(2.0, -1.0))
check('at 0 and 3, where h is 0', lambda: near(0.0, 3.0))
```
```done
The part they share is what a layer hands back to the layer before it. The way back works it out once, for every weight behind it.
```
```python answer
import math


def loss(w, v, x=0.5, y=0.8):
    return (math.tanh(v * math.tanh(w * x)) - y) ** 2


def slopes(w, v, x=0.5, y=0.8):
    h = math.tanh(w * x)
    a = math.tanh(v * h)
    shared = 2 * (a - y) * (1 - a * a)
    return shared * v * (1 - h * h) * x, shared * h
```

## Two roads to one weight
Here `w` is used twice: `p = w · tanh(w · x)`. Turn `w`, and `p` changes by two roads at once. One goes straight, as `w` itself grows. The other goes through `tanh`.

```diagram
across
title: Two roads from w to p: what each road gives is added
w[w]:::0 -- straight --> p[p = w · tanh of w · x]:::3
w -- through tanh --> t(tanh of w · x):::2
t --> p
```

The chain rule does not choose between them. Each road is a chain of its own, multiplied along the way, and what the two give **is added**.

> **Then.** Write `slope(w)` for this loss. Is one road enough? Try it, and look at what was felt.

```python start roads.py
import math


def loss(w, x=0.5, y=0.8):
    return (w * math.tanh(w * x) - y) ** 2


def slope(w, x=0.5, y=0.8):
    a = math.tanh(w * x)
    p = w * a
    return 0.0


e = 1e-6
for w in (0.5, 1.5, -2.0):
    felt = (loss(w + e) - loss(w - e)) / 2 / e
    print(w, ' on paper', round(slope(w), 6), ' felt', round(felt, 6))
```
```python tests
e = 1e-6
felt = lambda w: (loss(w + e) - loss(w - e)) / 2 / e
check('at 0.5', lambda: abs(slope(0.5) - felt(0.5)) < 1e-6)
check('at 1.5', lambda: abs(slope(1.5) - felt(1.5)) < 1e-6)
check('at -2', lambda: abs(slope(-2.0) - felt(-2.0)) < 1e-6)
```
```done
Each use of a number hands back its own share, and the shares add up. That is the `+=` you are about to meet.
```
```python answer
import math


def loss(w, x=0.5, y=0.8):
    return (w * math.tanh(w * x) - y) ** 2


def slope(w, x=0.5, y=0.8):
    a = math.tanh(w * x)
    p = w * a
    straight = a
    through = w * (1 - a * a) * x
    return 2 * (p - y) * (straight + through)
```

# Numbers that remember
## Numbers that hand back blame
Doing this by hand for every network would be misery. So make numbers that **remember how they were made**. Then go back along the way, and each hands the blame on to those it came from. A number's **blame**, its `grad`, is how much the end changes with it: 1 for the end itself.

For `a + b` Python calls `a.__add__(b)`, and for `a * b`, `a.__mul__(b)`.

- In `c = a + b`, both get the blame of c as it is.
- In `c = a * b`, a gets the blame of c **times b**, and b times a.

A number used twice gets blame from both sides, and they **add up**: so write `+=`.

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
def doubled():
    a = Value(3.0)
    out = a + a
    out.grad = 1.0
    out.back()
    return a.grad
check('a + a: blame from both sides', doubled, 2.0)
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
```python fails the-sum-sets-and-does-not-add
class Value:
    def __init__(self, data, made_of=(), back=lambda: None):
        self.data, self.grad = data, 0.0
        self.made_of, self.back = made_of, back

    def __add__(self, other):
        out = Value(self.data + other.data, (self, other))

        def back():
            self.grad = out.grad
            other.grad = out.grad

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

## On paper, before it runs
Here is a sum of three steps made of your values. The blame begins at `e` as 1, and is handed back one step at a time: from `e` to `d`, from `d` to `c` and `a`, from `c` to `a` and `b`.

```diagram
across
title: The sum as the values remember it: each points to what it was made into, and a is used twice
a[a = 2]:::0 --> c[c = a · b]:::2
b[b = -3]:::1 --> c
c --> d[d = c + a]:::3
a --> d
d --> e[e = d · d]:::4
```

`a` is used twice, once in `c` and once in `d`. Mind where its blame comes from.

> **Then.** Before you run it, work out on paper how much `e` changes with each of the four, and write them in `PAPER`. Then run it. Was it what you thought?

```python start paper.py on
a, b = Value(2.0), Value(-3.0)
c = a * b
d = c + a
e = d * d

PAPER = {'d': None, 'c': None, 'a': None, 'b': None}

e.grad = 1.0
for one in (e, d, c):
    one.back()
print('d', d.grad, '  c', c.grad, '  a', a.grad, '  b', b.grad)
```
```python tests
check('worked out on paper', lambda: PAPER, {'d': -8, 'c': -8, 'a': 16, 'b': -16})
check('and the values agree', lambda: (d.grad, c.grad, a.grad, b.grad), (-8.0, -8.0, 16.0, -16.0))
```
```done
`a` got -3 times -8 through `c`, and -8 through `d`: 24 less 8 is 16. Had either been forgotten, it would have been wrong with nothing to show it.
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


a, b = Value(2.0), Value(-3.0)
c = a * b
d = c + a
e = d * d

PAPER = {'d': -8, 'c': -8, 'a': 16, 'b': -16}

e.grad = 1.0
for one in (e, d, c):
    one.back()
```

## A step that bends
Adding, and multiplying by fixed weights, make only straight lines. A neuron needs a bend, such as `tanh`. A new kind of step needs only two things: its value, and its own slope to hand the blame back by.

The slope of `tanh` you have met: `1 - t²`, where `t` is what it gave.

`tanh` is written outside the class here. The line `Value.tanh = tanh` puts it in, so that every value can do `s.tanh()`.

See the table as a chart: the slope is 1 at 0, and nearly gone by 3, where the curve has flattened.

| z | tanh(z) | Its slope, 1 - t² |
|---:|---:|---:|
| -3 | -0.995 | 0.010 |
| -2 | -0.964 | 0.071 |
| -1 | -0.762 | 0.420 |
| -0.5 | -0.462 | 0.786 |
| 0 | 0.000 | 1.000 |
| 0.5 | 0.462 | 0.786 |
| 1 | 0.762 | 0.420 |
| 2 | 0.964 | 0.071 |
| 3 | 0.995 | 0.010 |

> **Then.** Write the `back` of `tanh`, so that a whole neuron, `tanh(x · w + b)`, hands the right blame to each of its numbers.

```python start bends.py on
import math


def tanh(self):
    t = math.tanh(self.data)
    out = Value(t, (self,))

    def back():
        pass

    out.back = back
    return out


Value.tanh = tanh

x, w, b = Value(0.5), Value(-1.5), Value(0.25)
xw = x * w
s = xw + b
n = s.tanh()
n.grad = 1.0
for one in (n, s, xw):
    one.back()
print('w', w.grad, '  b', b.grad, '  x', x.grad)
```
```python tests
t = math.tanh(-0.5)
check('the blame of w', lambda: w.grad, (1 - t * t) * 0.5)
check('of b', lambda: b.grad, 1 - t * t)
check('of x', lambda: x.grad, (1 - t * t) * -1.5)
def twice():
    a = Value(0.3)
    out = a.tanh() + a.tanh()
    out.grad = 1.0
    out.back()
    out.made_of[0].back()
    out.made_of[1].back()
    return a.grad
check('a number bent twice', twice, 2 * (1 - math.tanh(0.3) ** 2))
def half():
    a = Value(0.3)
    out = a.tanh()
    out.grad = 0.5
    out.back()
    return a.grad
check('where a blame of 0.5 comes back, half as much is handed on', half, 0.5 * (1 - math.tanh(0.3) ** 2))
```
```done
Any step can be added so: say what it gives, and its slope. Libraries hold hundreds of them, and none knows of the others.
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


a, b = Value(2.0), Value(-3.0)
c = a * b
d = c + a
e = d * d

PAPER = {'d': -8, 'c': -8, 'a': 16, 'b': -16}

e.grad = 1.0
for one in (e, d, c):
    one.back()
import math


def tanh(self):
    t = math.tanh(self.data)
    out = Value(t, (self,))

    def back():
        self.grad += out.grad * (1 - t * t)

    out.back = back
    return out


Value.tanh = tanh

x, w, b = Value(0.5), Value(-1.5), Value(0.25)
xw = x * w
s = xw + b
n = s.tanh()
n.grad = 1.0
for one in (n, s, xw):
    one.back()
```

```python fails hands-on-its-slope-alone
import math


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


def tanh(self):
    t = math.tanh(self.data)
    out = Value(t, (self,))

    def back():
        self.grad += 1 - t * t

    out.back = back
    return out


Value.tanh = tanh

x, w, b = Value(0.5), Value(-1.5), Value(0.25)
xw = x * w
s = xw + b
n = s.tanh()
n.grad = 1.0
for one in (n, s, xw):
    one.back()
```

# The way back
## In which order?
In which order should the blame be handed on? A number may hand it on only once it has got **all of its own**, from everyone who used it.

So list the numbers such that each comes after those it was made of. Then go through that list **from the end**. If you did the algorithms course: it is a topological sort.

```diagram
across
title: The sum of this lesson: each number points to what was made of it, and blame goes back against the arrows
x[x = 3]:::0 --> xw[x · w]:::2
w[w = 2]:::1 --> xw
xw --> y[y = x · w + x]:::3
x --> y
y --> loss[loss = y · y]:::4
```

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
def again():
    x, w = Value(3.0), Value(2.0)
    y = x * w
    loss = y + y * y
    backward(loss)
    return w.grad
check('y + y²: y waits for the blame that comes the longer way', again, 39.0)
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

```python fails listed-before-its-parts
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
        order.append(one)
        for each in one.made_of:
            visit(each)

    visit(end)
    end.grad = 1.0
    for one in order:
        one.back()
```

## Some blame comes twice
This `backward` has lost a line. On a sum where every number is used once it is right, and so it passed a first look.

Here `y` is used twice, in `y * y` and in `+ y`. Work out on paper what `w` should get: the loss is `y² + y`, so its slope for `y` is `2y + 1`. Then look at what is printed.

> **Then.** Find what is missing, and mend it.

```python start twice.py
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
    order = []

    def visit(one):
        for each in one.made_of:
            visit(each)
        order.append(one)

    visit(end)
    end.grad = 1.0
    for one in reversed(order):
        one.back()


x, w = Value(3.0), Value(2.0)
y = x * w
loss = y * y + y
backward(loss)
print('y:', y.grad, '  w:', w.grad, '  x:', x.grad)
```
```python tests
def play():
    x, w = Value(3.0), Value(2.0)
    y = x * w
    loss = y * y + y
    backward(loss)
    return y.grad, w.grad, x.grad
check('y² + y', play, (13.0, 39.0, 26.0))
def deep():
    x = Value(1.0)
    y = x
    for _ in range(10):
        y = y + y
    backward(y)
    return x.grad
check('doubled ten times', deep, 1024.0)
```
```done
Without `seen`, `y` was in the list three times and handed its blame back three times. Doubled ten times, the list held two thousand entries for eleven numbers.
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

## Blame left over
`take` adds blame with `+=`, so that a number used twice gets both shares. But nothing ever takes the blame away again.

Here a weight learns, step after step, and the same `w` is used in each step's sum. Its floor is at 3. Run it and look at the line before you read the code: it swings round 3, and never settles.

> **Then.** Find why, and mend `train`, so that each step goes by the blame of that step alone.

```python start left.py on
def train(steps, rate=0.05):
    w = Value(0.0)
    for _ in range(steps):
        error = w * Value(2.0) + Value(-6.0)
        loss = error * error            # (2w - 6)², its floor at w = 3
        backward(loss)
        w.data -= rate * w.grad
    return w


for n in range(31):
    print('@line w', n, train(n).data)
```
```python tests
check('the first step', lambda: round(train(1).data, 9), 1.2)
check('the second goes by its own blame', lambda: round(train(2).data, 9), 1.92)
check('it settles at the floor', lambda: abs(train(30).data - 3) < 0.001)
check('and no blame is left over from the step before', lambda: round(train(2).grad, 9) in (-14.4, 0.0))
```
```done
Each step added its blame to what was left from all the steps before, so `w` was pushed by its whole past. Libraries add blame the same way, on purpose, and so every training loop sets the grads to 0 before each way back.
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


def train(steps, rate=0.05):
    w = Value(0.0)
    for _ in range(steps):
        error = w * Value(2.0) + Value(-6.0)
        loss = error * error
        w.grad = 0.0
        backward(loss)
        w.data -= rate * w.grad
    return w
```

```python answer emptied-after-the-step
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


def train(steps, rate=0.05):
    w = Value(0.0)
    for _ in range(steps):
        error = w * Value(2.0) + Value(-6.0)
        loss = error * error
        backward(loss)
        w.data -= rate * w.grad
        w.grad = 0.0
    return w
```

## Blame kept on purpose
What spoiled that walk can be put to use. Run the way back for each of four examples in turn, **without** setting the grad to 0 between them, and `w` holds the sum of their four blames. Step once by their mean, and only then set it to 0 for the next round.

```diagram
across
title: One round of learning from a batch: blame piles up over the examples, one step, then back to 0
zero[Grad set to 0]:::0 --> one(The way back for each of the four, blame added up):::2
one --> step[One step, by the mean]:::3
step -- next round --> zero
```

That is learning from a batch, as part 3 does it, with one example's sum in memory at a time.

> **Further.** Write `batch_train(rounds, rate)`, which learns `w` from the four `PAIRS` so, one step a round. Each example's loss is `(w · x - y)²`.

```python start kept.py on
PAIRS = [(1, 3), (2, 6.2), (3, 8.8), (4, 12.1)]


def batch_train(rounds, rate):
    w = Value(0.0)
    return w


for n in range(41):
    print('@line w', n, batch_train(n, 0.02).data)
```
```python tests
check('one round, by the mean of four blames', lambda: round(batch_train(1, 0.02).data, 9), 0.902)
check('two rounds', lambda: round(batch_train(2, 0.02).data, 9), round(0.902 + 0.02 * 45.1 * (1 - 0.902 * 30 / 90.2), 9))
check('it settles where the four fit best', lambda: abs(batch_train(100, 0.02).data - 90.2 / 30) < 1e-6)
```
```done
The grads piled up again, and this time that was what was wanted. Libraries call it accumulating: a batch too large for memory is run a few examples at a time, and stepped once.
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


def train(steps, rate=0.05):
    w = Value(0.0)
    for _ in range(steps):
        error = w * Value(2.0) + Value(-6.0)
        loss = error * error
        w.grad = 0.0
        backward(loss)
        w.data -= rate * w.grad
    return w


PAIRS = [(1, 3), (2, 6.2), (3, 8.8), (4, 12.1)]


def batch_train(rounds, rate):
    w = Value(0.0)
    for _ in range(rounds):
        w.grad = 0.0
        for x, y in PAIRS:
            error = w * Value(x) + Value(-y)
            backward(error * error)
        w.data -= rate * w.grad / len(PAIRS)
    return w
```

# It finds XOR by itself
## Let the weights be found
You set the weights for XOR by hand. Now let them be found.

```diagram
across
title: The network that finds XOR: two inputs, four neurons that bend, and one that answers
a[Input a]:::0
b[Input b]:::1
a --> h1
a --> h2
a --> h3
a --> h4
b --> h1
b --> h2
b --> h3
b --> h4
h1(tanh):::2 --> out[Answer]:::4
h2(tanh):::2 --> out
h3(tanh):::2 --> out
h4(tanh):::2 --> out
```

Two inputs, four neurons that bend, one that answers. The way back, a whole layer at a time:

1. `error` at the end: what was said, less what is true. The 2 of the square is left out: it only makes every step twice as long, and the rate can do that.
2. To each neuron of the middle goes the error, times the weight that led there, times its own slope.
3. Each weight is corrected by the blame of its neuron, times its input.

Play it first: the same network learns XOR from a random beginning, a few rounds a step. The grid shows what it says between the corners.

```sim
// A network of four bending neurons finding XOR by itself, from weights drawn at random. Each step is some rounds of learning.
// Watch the grid: dark where it says 0, bright where it says 1. It begins as a smear, and the two bright corners come out.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'rate', kind: 'number', default: 0.1, range: [0.02, 0.3], says: 'How far each correction goes' },
          { name: 'rounds', kind: 'number', default: 20, range: [5, 60, 5], says: 'Rounds of learning in each step' },
        ],
        measures: [{ name: 'loss' }],
      },
      init(params, seed) {
        let random = seed;
        const draw = () => {
          const [one, next] = drawn(random);
          random = next;
          return one * 2 - 1;
        };
        const W = [0, 1, 2, 3].map(() => [draw(), draw()]);
        const V = [0, 1, 2, 3].map(() => draw());
        return { W, b: [0, 0, 0, 0], V, c: 0, rate: params.rate, rounds: params.rounds };
      },
      step(state) {
        const W = state.W.map((row) => [...row]);
        const b = [...state.b];
        const V = [...state.V];
        let c = state.c;
        const data = [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]];
        for (let round = 0; round < state.rounds; round += 1)
          for (const [x0, x1, y] of data) {
            const h = W.map((w, j) => Math.tanh(w[0] * x0 + w[1] * x1 + b[j]));
            const error = h.reduce((sum, one, j) => sum + V[j] * one, c) - y;
            for (let j = 0; j < 4; j += 1) {
              const blame = error * V[j] * (1 - h[j] * h[j]);
              V[j] -= state.rate * error * h[j];
              b[j] -= state.rate * blame;
              W[j][0] -= state.rate * blame * x0;
              W[j][1] -= state.rate * blame * x1;
            }
            c -= state.rate * error;
          }
        return { ...state, W, b, V, c };
      },
      measures(state) {
        const said = (x0, x1) => state.W.reduce((sum, w, j) => sum + state.V[j] * Math.tanh(w[0] * x0 + w[1] * x1 + state.b[j]), state.c);
        const loss = [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]].reduce((sum, [x0, x1, y]) => sum + (said(x0, x1) - y) ** 2, 0);
        return { loss: Math.min(loss, 1e6) };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const said = (x0, x1) => state.W.reduce((sum, w, j) => sum + state.V[j] * Math.tanh(w[0] * x0 + w[1] * x1 + state.b[j]), state.c);
        const side = Math.min(view.height - 66, view.width - 48);
        const cell = side / 21;
        const left = (view.width - side) / 2;
        for (let i = 0; i <= 20; i += 1)
          for (let k = 0; k <= 20; k += 1) {
            const value = Math.max(0, Math.min(1, said(i / 20, k / 20)));
            c.globalAlpha = 0.1 + 0.9 * value;
            c.fillStyle = view.look.accent;
            c.fillRect(left + i * cell, 12 + (20 - k) * cell, cell + 0.5, cell + 0.5);
          }
        c.globalAlpha = 1;
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const corners = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([x0, x1]) => `${x0}${x1}: ${said(x0, x1).toFixed(2)}`);
        c.textAlign = 'center';
        c.fillText('What it says at the corners:', view.width / 2, view.height - 30);
        c.fillText(corners.join('   '), view.width / 2, view.height - 12);
        c.textAlign = 'left';
      },
      says: (state) => `At 00, 01, 10 and 11 it says ${[[0, 0], [0, 1], [1, 0], [1, 1]].map(([x0, x1]) => state.W.reduce((sum, w, j) => sum + state.V[j] * Math.tanh(w[0] * x0 + w[1] * x1 + state.b[j]), state.c).toFixed(2)).join(', ')}.`,
    },
  },
  { title: 'Finding XOR', steps: 100, rate: 5, charts: ['loss'] },
);
```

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
# The last blame worked out again, from V as it was before that last correction. Twice as much, for the 2 of the square, is right too.
led = [error * (v + 0.1 * error * one) * (1 - one ** 2) for v, one in zip(V, h)]
near = lambda times: all(abs(got - times * one) <= 1e-6 * abs(one) for got, one in zip(blame, led))
check('each blame is the error, times its weight in V, times its slope', lambda: near(1) or near(2))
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

```python fails without-the-weight-that-led-there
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
        blame = [error * (1 - h[j] ** 2) for j in range(N)]
        for j in range(N):
            V[j] -= 0.1 * error * h[j]
            b[j] -= 0.1 * blame[j]
            for i in range(2):
                W[j][i] -= 0.1 * blame[j] * x[i]
        c -= 0.1 * error
```

## How many does it need?
By hand you built XOR with two neurons in the middle. So two are enough to hold it. Are two enough to **find** it?

`learns(n, seed)` trains a network with `n` in the middle, begun at random from a seed, and says whether it found XOR. Begun from another seed, the same network may find it or not.

> **Then.** Before you run it, guess how many of ten beginnings find XOR with 2. Then write `share(n)`, and set `FEWEST` to the fewest in the middle that find it every time.

```python start share.py
import math
import random

DATA = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)]


def learns(n, seed):
    rnd = random.Random(seed)
    W = [[rnd.uniform(-1, 1) for _ in range(2)] for _ in range(n)]
    b, V, c = [0.0] * n, [rnd.uniform(-1, 1) for _ in range(n)], 0.0

    def run(x):
        h = [math.tanh(w[0] * x[0] + w[1] * x[1] + one) for w, one in zip(W, b)]
        return h, sum(v * one for v, one in zip(V, h)) + c

    for _ in range(1000):
        for x, y in DATA:
            h, said = run(x)
            error = said - y
            blame = [error * V[j] * (1 - h[j] ** 2) for j in range(n)]
            for j in range(n):
                V[j] -= 0.1 * error * h[j]
                b[j] -= 0.1 * blame[j]
                W[j] = [w - 0.1 * blame[j] * one for w, one in zip(W[j], x)]
            c -= 0.1 * error
    return all(abs(run(x)[1] - y) < 0.25 for x, y in DATA)


def share(n):
    return 0                # of the beginnings from seeds 0 to 9, how many find it


for n in (1, 2, 3, 4):
    print(n, 'in the middle:', share(n), 'of 10 find it')
FEWEST = None
```
```python tests
check('one alone never finds it', lambda: share(1), 0)
check('two', lambda: share(2), 7)
check('three', lambda: share(3), 10)
check('the fewest that always do', lambda: FEWEST, 3)
```
```done
Two can hold XOR, but three beginnings in ten never reach it. More neurons than the task needs make the way down easier to find, which is one reason networks are made so large.
```
```python answer
import math
import random

DATA = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)]


def learns(n, seed):
    rnd = random.Random(seed)
    W = [[rnd.uniform(-1, 1) for _ in range(2)] for _ in range(n)]
    b, V, c = [0.0] * n, [rnd.uniform(-1, 1) for _ in range(n)], 0.0

    def run(x):
        h = [math.tanh(w[0] * x[0] + w[1] * x[1] + one) for w, one in zip(W, b)]
        return h, sum(v * one for v, one in zip(V, h)) + c

    for _ in range(1000):
        for x, y in DATA:
            h, said = run(x)
            error = said - y
            blame = [error * V[j] * (1 - h[j] ** 2) for j in range(n)]
            for j in range(n):
                V[j] -= 0.1 * error * h[j]
                b[j] -= 0.1 * blame[j]
                W[j] = [w - 0.1 * blame[j] * one for w, one in zip(W[j], x)]
            c -= 0.1 * error
    return all(abs(run(x)[1] - y) < 0.25 for x, y in DATA)


def share(n):
    return sum(learns(n, seed) for seed in range(10))


FEWEST = 3
```

## Three inputs
Nothing in the way back knows there were two inputs. Give it three, and ask for **odd**: 1 where one or all three are on, and else 0. By hand that would take some thought. Here only the sizes change.

> **Then.** Make the network take three inputs, and write the eight rows of `DATA`. Does four in the middle still do?

```python start odd.py
import math
import random

random.seed(3)
N = 4
W = [[random.uniform(-1, 1) for _ in range(2)] for _ in range(N)]
b = [0.0] * N
V = [random.uniform(-1, 1) for _ in range(N)]
c = 0.0
DATA = []           # eight rows: ((a, b, c), 1 where an odd number of them are on)


def run(x):
    h = [math.tanh(w[0] * x[0] + w[1] * x[1] + one) for w, one in zip(W, b)]
    return h, sum(v * one for v, one in zip(V, h)) + c


for round in range(2001):
    total = 0
    for x, y in DATA:
        h, said = run(x)
        error = said - y
        total += error ** 2
        blame = [error * V[j] * (1 - h[j] ** 2) for j in range(N)]
        for j in range(N):
            V[j] -= 0.1 * error * h[j]
            b[j] -= 0.1 * blame[j]
            for i in range(2):
                W[j][i] -= 0.1 * blame[j] * x[i]
        c -= 0.1 * error
    if round % 100 == 0:
        print('@line loss', round, total)
```
```python tests
rows = [(a, b_, c_) for a in (0, 1) for b_ in (0, 1) for c_ in (0, 1)]
check('eight rows, each once', lambda: sorted(tuple(x) for x, _ in DATA), rows)
check('odd is 1', lambda: [y for x, y in sorted((tuple(x), y) for x, y in DATA)], [sum(x) % 2 for x in rows])
check('it learned all eight', lambda: [int(run(x)[1] > 0.5) for x in rows], [sum(x) % 2 for x in rows])
check('and closely', lambda: max(abs(run(x)[1] - sum(x) % 2) for x in rows) < 0.1)
```
```done
Odd of three is XOR of XOR, two layers of thought by hand. The network found it with the same few lines.
```
```python answer
import math
import random

random.seed(3)
N = 4
W = [[random.uniform(-1, 1) for _ in range(3)] for _ in range(N)]
b = [0.0] * N
V = [random.uniform(-1, 1) for _ in range(N)]
c = 0.0
DATA = [((p, q, r), (p + q + r) % 2) for p in (0, 1) for q in (0, 1) for r in (0, 1)]


def run(x):
    h = [math.tanh(sum(wi * xi for wi, xi in zip(w, x)) + one) for w, one in zip(W, b)]
    return h, sum(v * one for v, one in zip(V, h)) + c


for _ in range(2001):
    for x, y in DATA:
        h, said = run(x)
        error = said - y
        blame = [error * V[j] * (1 - h[j] ** 2) for j in range(N)]
        for j in range(N):
            V[j] -= 0.1 * error * h[j]
            b[j] -= 0.1 * blame[j]
            for i in range(3):
                W[j][i] -= 0.1 * blame[j] * x[i]
        c -= 0.1 * error
```

# Trust, and check
## Feel each slope, once
A mistake in the way back is sly. The network learns anyway, only worse, and you look for the fault everywhere else.

So check it, once, on a tiny network. Feel each slope by trying: change the one weight a little each way, and see what the loss does. It must agree with what your way back says.

![The slope felt by trying: the line through the loss a nudge to each side of w, beside the true slope at w](figures/nn2-felt.svg)

Compare them **in proportion**: the difference over the size of the two. Below 0.00001 is fine. Above 0.01 something is wrong.

**In practice.** Libraries for deep learning come with a tool for this check, for people who write a new kind of layer. Trying is too slow to train with, since it runs the network again for every weight.

> **Try it.** Write `felt(f, w, i)`, the slope of `f` for weight `i`, counted from 0, and leave `w` as it was. `apart(a, b)`, the difference in proportion, is written. One of the two slopes given here is wrong. Which?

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
    return [round(one, 9) for one in w]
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

```python answer there-and-back
def f(w):
    return (w[0] * 2 + w[1] * w[1] - 1) ** 2


def felt(f, w, i, e=1e-5):
    w[i] += e
    more = f(w)
    w[i] -= 2 * e
    less = f(w)
    w[i] += e
    return (more - less) / (2 * e)


WRONG = 1
```

## How small a nudge?
The check nudges each weight by `e` and looks at the change. A large nudge feels the bend of the curve as well as its slope. But a computer keeps only about 16 digits, and with a very small nudge the change is mostly rounding.

Here the slope is known exactly: `x³` at 1 has slope 3.

> **Then.** Write `error(h)`, how far the slope felt with a nudge of `h` is from 3. The program tries nudges from 0.1 down to 1e-13, each a tenth of the one before. Before you run it, guess which is best, and write the nudge itself in `BEST`, as in `BEST = 1e-3`. Then look.

```python start nudge.py
import math


def f(x):
    return x ** 3


def felt(h):
    return (f(1 + h) - f(1 - h)) / (2 * h)


def error(h):
    return 0.0


BEST = None
for k in range(1, 14):
    print('a nudge of', 10.0 ** -k, '  off by', error(10.0 ** -k))
```
```python tests
check('a large nudge feels the bend', lambda: round(error(0.1), 6), 0.01)
check('and a very small one, rounding', lambda: error(1e-12) > 1e-5)
check('how far, so it is never below 0', lambda: min(error(10.0 ** -k) for k in range(1, 14)) >= 0)
check('the best of them', lambda: BEST is not None and round(math.log10(BEST)), -6)
```
```done
Neither end: about a millionth. Too large and the curve misleads, too small and rounding does. That is why the check above used 0.00001, and why it compares in proportion.
```
```python answer
import math


def f(x):
    return x ** 3


def felt(h):
    return (f(1 + h) - f(1 - h)) / (2 * h)


def error(h):
    return abs(felt(h) - 3)


BEST = 1e-6
```

```python fails with-its-sign
import math


def f(x):
    return x ** 3


def felt(h):
    return (f(1 + h) - f(1 - h)) / (2 * h)


def error(h):
    return felt(h) - 3


BEST = 1e-6
```

## The slope of a right answer
A network that chooses ends in two steps. A softmax turns its scores into chances, and the loss is `-log` of the chance it gave to the right one. Through both, the slope of the loss for each score comes out plain: **`p - y`**.

`p` is the chance that score got, and `y` is 1 for the right one and 0 for the others. A wrong one's slope is the chance it took. The right one's is its chance less 1, so it is below 0: raising that score lowers the loss.

Why it comes out so is the chain rule, through the `log` and the softmax, and Calculus has the rules for it. Here, state it, and feel it by trying.

> **Then.** Write `stated(scores, right)`, the list of `p - y`. Does it agree with `felt`?

```python start stated.py
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def loss(scores, right):
    return -math.log(softmax(scores)[right])


def felt(scores, right, i, e=1e-5):
    more, less = list(scores), list(scores)
    more[i] += e
    less[i] -= e
    return (loss(more, right) - loss(less, right)) / (2 * e)


def stated(scores, right):
    return [0.0 for one in scores]


scores, right = [2.0, 1.0, 0.0, -1.0], 1              # the second is the right one
for i, one in enumerate(stated(scores, right)):
    print(i, 'stated', round(one, 4), '  felt', round(felt(scores, right, i), 4))
```
```python tests
def both(scores, right):
    return max(abs(one - felt(scores, right, i)) for i, one in enumerate(stated(scores, right)))
check('scores 2, 1, 0 and -1, the second right', lambda: [round(one, 4) for one in stated([2.0, 1.0, 0.0, -1.0], 1)], [0.6439, -0.7631, 0.0871, 0.0321])
check('as felt by trying', lambda: both([2.0, 1.0, 0.0, -1.0], 1) < 1e-6)
check('and with the last one right', lambda: both([2.0, 1.0, 0.0, -1.0], 3) < 1e-6)
check('the slopes add up to 0', lambda: abs(sum(stated([3.0, -2.0, 0.5], 2))) < 1e-9)
check('two scores alike, the first right: stated, not felt', lambda: stated([0.0, 0.0], 0), [-0.5, 0.5])
```
```done
They agree to four places. The slopes add up to 0: what one score gains in chance, the others lose. You will meet `p - y` again where a language model learns its table.
```
```python answer
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def loss(scores, right):
    return -math.log(softmax(scores)[right])


def felt(scores, right, i, e=1e-5):
    more, less = list(scores), list(scores)
    more[i] += e
    less[i] -= e
    return (loss(more, right) - loss(less, right)) / (2 * e)


def stated(scores, right):
    return [p - (1 if i == right else 0) for i, p in enumerate(softmax(scores))]
```
