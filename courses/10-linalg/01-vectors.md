workspace: linalg | Linear algebra
project: la1 | 1 · Vectors

# Arrows that are lists
A **vector** is a list of numbers. With two of them it is an arrow: `[3, 2]` goes 3 to the right and 2 up.

Two things are done with vectors, and nearly all of linear algebra is built from them.

- **Adding**: put one arrow on the end of the other. In numbers, add the numbers in the same place: `[3, 2] + [-1, 2] = [2, 4]`.
- **Scaling**: multiply every number by one number, a **scalar**. The arrow gets longer or shorter, and a negative scalar turns it round.

A colour, a point of a picture and a word in a language model are all vectors. Only the length of the list changes.

> **Try it.** Write `add(a, b)` and `scale(k, v)`, for lists of any length, and look at the arrows.

```python start vectors.py
def add(a, b):
    return a


def scale(k, v):
    return v


def arrow(name, v, steps=10):
    for i in range(steps + 1):
        print('@dot arrows/' + name, v[0] * i / steps, v[1] * i / steps)


a = [3, 2]
b = [-1, 2]
arrow('a', a)
arrow('b', b)
arrow('a+b', add(a, b))
arrow('2a', scale(2, a))
print('a + b =', add(a, b), '  2a =', scale(2, a), '  -b =', scale(-1, b))
```
```python tests
check('add([3, 2], [-1, 2])', lambda: add([3, 2], [-1, 2]), [2, 4])
check('three numbers each', lambda: add([1, 2, 3], [10, 20, 30]), [11, 22, 33])
check('scale(2, [3, 2])', lambda: scale(2, [3, 2]), [6, 4])
check('scale(-1, [1, -5, 0])', lambda: scale(-1, [1, -5, 0]), [-1, 5, 0])
```
```done
Adding and scaling are what "linear" means. Everything after this is made of them.
```
```python answer
def add(a, b):
    return [x + y for x, y in zip(a, b)]


def scale(k, v):
    return [k * x for x in v]
```

# The dot product
Multiply two vectors place by place, and add up what comes out. That is the **dot product**: `[1, 2, 3] · [4, 5, 6] = 4 + 10 + 18 = 32`. Two lists in, one number out.

That number says how much two arrows go the same way:

- above 0: roughly the same way,
- 0: at a right angle,
- below 0: roughly opposite ways.

A neuron in a neural network is little more than this: the dot product of what comes in with its weights. A large network does billions of them for each word it reads.

> **Try it.** Write `dot(a, b)`. Then read the three lines it prints: which is which?

```python start dot.py
def dot(a, b):
    total = 0
    return total


pairs = [
    ('same way', [2, 1], [4, 2]),
    ('right angle', [3, 4], [-4, 3]),
    ('opposite', [1, 1], [-2, -2]),
]
for name, a, b in pairs:
    print(f'{name:12} {a} . {b} = {dot(a, b)}')
```
```python tests
check('[1, 2, 3] . [4, 5, 6]', lambda: dot([1, 2, 3], [4, 5, 6]), 32)
check('the same way', lambda: dot([2, 1], [4, 2]), 10)
check('at a right angle', lambda: dot([3, 4], [-4, 3]), 0)
check('opposite ways', lambda: dot([1, 1], [-2, -2]), -4)
```
```done
One multiply and one add for each place. Hardware for neural networks is built around doing exactly that, many times at once.
```
```python answer
def dot(a, b):
    total = 0
    for x, y in zip(a, b):
        total += x * y
    return total
```

# Length and angle
The **length** of `[3, 4]` is 5: it is the long side of a right-angled triangle with sides 3 and 4. So length is the root of `3·3 + 4·4`, which is the root of `dot(v, v)`. The same rule holds for lists of any length.

The dot product also knows the angle between two arrows:

`dot(a, b) = length(a) · length(b) · cos(angle)`

So the angle is `acos(dot(a, b) / (length(a) · length(b)))`. The fraction alone is called **cosine similarity**. Search engines and language models use it to say how alike two meanings are: 1 is the same, 0 is unrelated.

> **Try it.** Write `length(v)` and `angle(a, b)`, the angle in degrees.

```python start angle.py
import math


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def length(v):
    return 0.0


def angle(a, b):
    """The angle between two arrows, in degrees: math.acos and math.degrees help."""
    return 0.0


print('length of [3, 4]:', length([3, 4]))
print('angle of [1, 0] and [0, 1]:', angle([1, 0], [0, 1]))
print('angle of [1, 0] and [1, 1]:', angle([1, 0], [1, 1]))
```
```python tests
check('length([3, 4])', lambda: length([3, 4]), 5.0)
check('length([1, 2, 2])', lambda: length([1, 2, 2]), 3.0)
check('a right angle', lambda: angle([1, 0], [0, 1]), 90.0)
check('half a right angle', lambda: angle([1, 0], [1, 1]), 45.0)
check('opposite ways', lambda: angle([1, 1], [-1, -1]), 180.0)
```
```done
Length and angle both come out of the dot product. Geometry, in any number of dimensions, is dot products.
```
```python answer
import math


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def length(v):
    return math.sqrt(dot(v, v))


def angle(a, b):
    c = dot(a, b) / (length(a) * length(b))
    return math.degrees(math.acos(max(-1.0, min(1.0, c))))
```
