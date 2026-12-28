workspace: linalg | Linear algebra
project: la1 | 1 · Vectors

# Arrows that are lists
## Adding and scaling
A **vector** is a list of numbers. With two of them it is an arrow: `[3, 2]` goes 3 right and 2 up.

Two things are done with vectors, and nearly all linear algebra is built from them.

- **Adding**: put one arrow on the end of the other. In numbers, add the numbers in the same place: `[3, 2] + [-1, 2] = [2, 4]`.
- **Scaling**: multiply every number by one number, a **scalar**. The arrow gets longer or shorter, and a negative scalar turns it round.

A colour, a point of a picture and a word in a language model are all vectors. Only the list's length changes.

![Adding two arrows: b put on the end of a, and a + b from the start of a to the end of b](figures/add.svg)

**In practice.** Many games move things this way. A thing's velocity is an arrow: how fast it goes, and which way. At each step it is scaled by the time that has passed, and added to the thing's position. This simple rule is called Euler's method.

A printed line that begins with `@dot` draws one dot: right, then up.

> **Try it.** Write `add(a, b)` and `scale(k, v)`, for lists of any length, and look at the arrows.

```python start vectors.py
def add(a, b):
    return [0, 0]  # placeholder: replace this line


def scale(k, v):
    return [0, 0]  # placeholder: replace this line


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

## Half way between two points
A mix of two points `p` and `q` walks the straight line between them. At `t = 0` it is `p`, at `t = 1` it is `q`, and at `t = 0.5` it is half way.

It takes two scalings and one add. The share of `q` is `t`. What share of `p` is left?

A colour is a vector too: red, green and blue. So the same mix fades one colour into another, and a screen fades one picture into the next with it, dot by dot.

> **Then.** Write `blend(p, q, t)` from `add` and `scale` alone. The dots should draw the line from `p` to `q`.

```python start blend.py on
def blend(p, q, t):
    """The point a share t of the way from p to q."""
    return [0, 0]  # placeholder: replace this line


p, q = [0, 0], [4, 2]
for i in range(11):
    m = blend(p, q, i / 10)
    print('@dot blend/between', m[0], m[1])
print('a quarter of the way:', blend(p, q, 0.25))
```
```python tests
check('at 0 it is p', lambda: blend([1, 2], [5, 10], 0), [1, 2])
check('at 1 it is q', lambda: blend([1, 2], [5, 10], 1), [5, 10])
check('half way', lambda: blend([1, 2], [5, 10], 0.5), [3.0, 6.0])
check('red to blue, a quarter of the way', lambda: blend([255, 0, 0], [0, 0, 255], 0.25), [191.25, 0.0, 63.75])
```
```done
Three quarters of red and a quarter of blue. Every point on the line between two vectors is a mix of them, and nothing else is.
```
```python answer
def add(a, b):
    return [x + y for x, y in zip(a, b)]


def scale(k, v):
    return [k * x for x in v]


def blend(p, q, t):
    return add(scale(1 - t, p), scale(t, q))
```

# The dot product
## Two lists in, one number out
Multiply two vectors place by place, and add up what comes out. That is the **dot product**: `[1, 2, 3] · [4, 5, 6] = 4 + 10 + 18 = 32`. Two lists in, one number out.

That number says how much two arrows go the same way:

- above 0: roughly the same way,
- 0: at a right angle,
- below 0: roughly opposite ways.

A neuron in a neural network is little more than this: the dot product of what comes in with its weights. A large network does billions of them for each word it reads.

```sim
// Two arrows and their dot product. a stays put and b turns round it: watch the bar on the right, above 0 while the two
// point roughly the same way, 0 when they stand at a right angle, and below 0 once b points away.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'length', kind: 'number', default: 1.5, range: [0.5, 2, 0.25], says: 'How long b is' },
          { name: 'turn', kind: 'number', default: 10, range: [2, 30, 1], says: 'Degrees b turns each step' },
        ],
        measures: [{ name: 'dot' }, { name: 'angle' }],
      },
      init: (params) => ({ angle: 0, length: params.length, turn: params.turn }),
      step: (state) => ({ ...state, angle: (state.angle + state.turn) % 360 }),
      measures: (state) => ({ dot: 2 * state.length * Math.cos((state.angle * Math.PI) / 180), angle: state.angle }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const unit = Math.min(view.width, view.height) * 0.17;
        const ox = view.width * 0.38;
        const oy = view.height * 0.52;
        const turn = (state.angle * Math.PI) / 180;
        const bx = state.length * Math.cos(turn);
        const by = state.length * Math.sin(turn);
        const arrow = (x, y, colour, width) => {
          const [ex, ey] = [ox + x * unit, oy - y * unit];
          const back = Math.atan2(oy - ey, ox - ex);
          c.strokeStyle = colour;
          c.fillStyle = colour;
          c.lineWidth = width;
          c.beginPath();
          c.moveTo(ox, oy);
          c.lineTo(ex, ey);
          c.stroke();
          c.beginPath();
          c.moveTo(ex, ey);
          c.lineTo(ex + 10 * Math.cos(back - 0.4), ey + 10 * Math.sin(back - 0.4));
          c.lineTo(ex + 10 * Math.cos(back + 0.4), ey + 10 * Math.sin(back + 0.4));
          c.fill();
        };
        c.strokeStyle = view.look.faint;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(ox - 2.4 * unit, oy);
        c.lineTo(ox + 2.4 * unit, oy);
        c.stroke();
        c.setLineDash([4, 4]);
        c.strokeStyle = view.look.dim;
        c.beginPath();
        c.moveTo(ox + bx * unit, oy - by * unit);
        c.lineTo(ox + bx * unit, oy);
        c.stroke();
        c.setLineDash([]);
        c.strokeStyle = view.look.accent;
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(ox, oy + 8);
        c.lineTo(ox + bx * unit, oy + 8);
        c.stroke();
        arrow(2, 0, view.look.inks[0], 3);
        arrow(bx, by, view.look.inks[1], 3);
        const dot = 2 * bx;
        const barX = view.width - 70;
        const tall = (dot / 4) * (view.height * 0.35);
        c.fillStyle = dot >= 0 ? view.look.tints.green : view.look.tints.red;
        c.fillRect(barX, oy - Math.max(tall, 0), 28, Math.abs(tall));
        c.strokeStyle = view.look.dim;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(barX - 8, oy);
        c.lineTo(barX + 36, oy);
        c.stroke();
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText('a', ox + 2 * unit + 8, oy - 6);
        // Where b lies along a and is as long, its letter stands behind the other.
        const along = Math.abs(bx - 2) * unit < 9 && Math.abs(by) * unit < 12;
        c.fillText('b', along ? ox + 2 * unit + 20 : ox + bx * unit + 8, oy - by * unit - 6);
        c.fillText(`angle ${Math.round(state.angle)}°   a · b = ${dot.toFixed(2)}`, 12, view.height - 12);
        c.fillText('a · b', barX - 2, 18);
      },
      says: (state) => `b at ${Math.round(state.angle)} degrees from a: the dot product is ${(2 * state.length * Math.cos((state.angle * Math.PI) / 180)).toFixed(2)}.`,
    },
  },
  { title: 'The dot product as b turns', steps: 72, rate: 6, charts: ['dot'] },
);
```

**In practice.** 3D graphics use it for light. How bright a matte surface looks comes from the dot product of two arrows of length 1: one straight out of the surface, one towards the light. This is Lambert's cosine law.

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

## A question asked of a list
A dot product with weights you choose asks one question of a list. With `[1, 0, 0, 0]` it asks for the first number, and the others do not count. Other weights ask for a sum, a mean, or how much one number is above another.

That is what the weights of a neuron are: the question it asks of what comes in. Learning is finding the questions that help.

> **Then.** Set `PICK`, `TOTAL` and `MEAN`, each a list of four weights. No loops: `dot` does the work.

```python start ask.py on
x = [4, 8, 6, 2]

PICK = [0, 0, 0, 0]     # dot(PICK, x) is the second number of x
TOTAL = [0, 0, 0, 0]    # dot(TOTAL, x) is all of x added up
MEAN = [0, 0, 0, 0]     # dot(MEAN, x) is the mean of x

print('second:', dot(PICK, x), '  total:', dot(TOTAL, x), '  mean:', dot(MEAN, x))
```
```python tests
_lists = [[4, 8, 6, 2], [1, 2, 3, 4], [0, 0, 5, 0], [-1, 7, 7, 3]]
check('PICK finds the second number', lambda: [dot(PICK, v) for v in _lists], [8, 2, 0, 7])
check('TOTAL adds them up', lambda: [dot(TOTAL, v) for v in _lists], [20, 10, 5, 16])
check('MEAN finds the mean', lambda: [round(dot(MEAN, v), 6) for v in _lists], [5.0, 2.5, 1.25, 4.0])
```
```done
One kind of sum asked three questions. A layer of a network asks thousands at once, one for each of its neurons.
```
```python answer
def dot(a, b):
    total = 0
    for x, y in zip(a, b):
        total += x * y
    return total


x = [4, 8, 6, 2]

PICK = [0, 1, 0, 0]
TOTAL = [1, 1, 1, 1]
MEAN = [0.25, 0.25, 0.25, 0.25]
```

## Which word is most alike?
In a language model each word is a vector, and words that mean alike point alike. So which word is nearest to `cat`? One way: the word whose dot product with it is largest.

Here are three words, each with a vector of three numbers.

> **Then.** Write `nearest(query, words)`. Before you run it, write in `GUESS` the word you think it will give for `cat`.

```python start near.py on
words = {
    'kitten': [0.9, 0.8, 0.1],
    'dog': [0.7, 0.1, 0.6],
    'the': [3.0, 0.2, 3.0],
}
cat = [1.0, 0.9, 0.2]

GUESS = None


def nearest(query, words):
    """The name of the word whose vector has the largest dot product with query."""
    return None


for name, v in words.items():
    print(f'cat . {name:6} = {dot(cat, v):.2f}')
print('nearest to cat:', nearest(cat, words))
```
```python tests
check('nearest to cat', lambda: nearest(cat, words), 'the')
check('nearest to [0, 1, 0]', lambda: nearest([0, 1, 0], words), 'kitten')
check('nearest among two', lambda: nearest([1, 0], {'a': [2, 0], 'b': [0, 5]}), 'a')
check('nearest where both dot products are below 0', lambda: nearest([-1, 0], {'a': [5, 0], 'b': [2, 0]}), 'b')
check('one of the three words, guessed before it ran', lambda: GUESS in words)
```
```done
`the` won, and it means nothing like a cat. Its arrow is only long. A dot product grows with length as well as with how alike two ways are, and the next lesson takes the length out.
```
```python answer
def dot(a, b):
    total = 0
    for x, y in zip(a, b):
        total += x * y
    return total


words = {
    'kitten': [0.9, 0.8, 0.1],
    'dog': [0.7, 0.1, 0.6],
    'the': [3.0, 0.2, 3.0],
}
cat = [1.0, 0.9, 0.2]

GUESS = 'the'


def nearest(query, words):
    return max(words, key=lambda name: dot(query, words[name]))
```
```python answer guessed-kitten
def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


words = {
    'kitten': [0.9, 0.8, 0.1],
    'dog': [0.7, 0.1, 0.6],
    'the': [3.0, 0.2, 3.0],
}
cat = [1.0, 0.9, 0.2]

GUESS = 'kitten'


def nearest(query, words):
    best, most = None, None
    for name, v in words.items():
        if most is None or dot(query, v) > most:
            best, most = name, dot(query, v)
    return best
```
```python fails begins-at-0
def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


words = {
    'kitten': [0.9, 0.8, 0.1],
    'dog': [0.7, 0.1, 0.6],
    'the': [3.0, 0.2, 3.0],
}
cat = [1.0, 0.9, 0.2]

GUESS = 'the'


def nearest(query, words):
    best, most = None, 0
    for name, v in words.items():
        if dot(query, v) > most:
            best, most = name, dot(query, v)
    return best
```

# Length and angle
## Both come from the dot product
The **length** of `[3, 4]` is 5: it is the long side of a right-angled triangle with sides 3 and 4. So length is the root of `3·3 + 4·4`, which is the root of `dot(v, v)`. The same rule holds for lists of any length.

The dot product also knows the angle between two arrows:

`dot(a, b) = length(a) · length(b) · cos(angle)`

So the angle is `acos(dot(a, b) / (length(a) · length(b)))`: `acos` takes a cosine and gives back its angle. The fraction alone is called **cosine similarity**. Search engines and language models use it to say how alike two meanings are: 1 for the same way, 0 for unrelated, -1 for opposite.

![The dot product as a shadow: how far b reaches along a, times the length of a](figures/shadow.svg)

**In practice.** Dividing by the lengths means that length no longer counts. When texts are compared by how often each word occurs, a short text and a long one can come out as alike. This is called the vector space model.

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

## A similarity above 1
Cosine similarity is the fraction alone, without the angle: `dot(a, b)` over the two lengths multiplied. It is cheaper than the angle, and says the same: 1 for the same way, 0 for a right angle, -1 for opposite ways.

Here it is written, and it is wrong. Run it and read what it prints. A similarity can never be above 1.

> **Then.** Find the mistake and mend it. It is one of the commonest in code that does sums.

```python start similar.py on
def similarity(a, b):
    """1 for the same way, 0 for a right angle, -1 for opposite ways."""
    return dot(a, b) / length(a) * length(b)


print('the same way:', similarity([1, 0], [5, 0]))
print('a right angle:', similarity([2, 0], [0, 3]))
print('opposite ways:', similarity([1, 1], [-3, -3]))
```
```python tests
check('the same way', lambda: similarity([1, 0], [5, 0]), 1.0)
check('a right angle', lambda: similarity([2, 0], [0, 3]), 0.0)
check('opposite ways', lambda: similarity([1, 1], [-3, -3]), -1.0)
check('nearly the same way', lambda: similarity([3, 4], [4, 3]), 0.96)
```
```done
Division and multiplication are read from the left, so it divided by one length and then multiplied by the other. A bracket says what is divided by what.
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


def similarity(a, b):
    return dot(a, b) / (length(a) * length(b))
```

## Nearest by meaning
In the lesson before, `nearest` gave `the` for `cat`, because its arrow is long. Here is that `nearest` again, written shorter, and it does the same. `max(words, key=…)` gives the word for which the function after `key=` is largest, and a `lambda` is a one-line function.

Similarity does not care how long an arrow is. It compares only which way two arrows go. Search engines and language models find what is alike this way, among millions of vectors.

> **Then.** Change `nearest` so that it asks `similarity` and not `dot`. Which word is nearest to `cat` now?

```python start meaning.py on
words = {
    'kitten': [0.9, 0.8, 0.1],
    'dog': [0.7, 0.1, 0.6],
    'the': [3.0, 0.2, 3.0],
}
cat = [1.0, 0.9, 0.2]


def nearest(query, words):
    """The name of the word whose vector goes most nearly the way query goes."""
    return max(words, key=lambda name: dot(query, words[name]))


for name, v in words.items():
    print(f'{name:6} dot {dot(cat, v):.2f}   similarity {similarity(cat, v):.3f}')
print('nearest to cat:', nearest(cat, words))
```
```python tests
check('nearest to cat', lambda: nearest(cat, words), 'kitten')
check('nearest to [0.7, 0.2, 0.5]', lambda: nearest([0.7, 0.2, 0.5], words), 'dog')
check('nearest to [1, 0, 0]', lambda: nearest([1, 0, 0], words), 'dog')
check('nearest to [0, 0, 1]', lambda: nearest([0, 0, 1], words), 'the')
check('nearest to [-1, 0, 0], where every similarity is below 0', lambda: nearest([-1, 0, 0], words), 'the')
```
```done
`kitten`, as it should be. The dot product asks how alike and how long; similarity asks only how alike.
```
```python answer
import math


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def length(v):
    return math.sqrt(dot(v, v))


def similarity(a, b):
    return dot(a, b) / (length(a) * length(b))


words = {
    'kitten': [0.9, 0.8, 0.1],
    'dog': [0.7, 0.1, 0.6],
    'the': [3.0, 0.2, 3.0],
}
cat = [1.0, 0.9, 0.2]


def nearest(query, words):
    return max(words, key=lambda name: similarity(query, words[name]))
```
```python answer in-a-loop
import math


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def length(v):
    return math.sqrt(dot(v, v))


def similarity(a, b):
    return dot(a, b) / (length(a) * length(b))


words = {
    'kitten': [0.9, 0.8, 0.1],
    'dog': [0.7, 0.1, 0.6],
    'the': [3.0, 0.2, 3.0],
}
cat = [1.0, 0.9, 0.2]


def nearest(query, words):
    best, most = None, None
    for name, v in words.items():
        if most is None or similarity(query, v) > most:
            best, most = name, similarity(query, v)
    return best
```
```python fails begins-at-0
import math


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def length(v):
    return math.sqrt(dot(v, v))


def similarity(a, b):
    return dot(a, b) / (length(a) * length(b))


words = {
    'kitten': [0.9, 0.8, 0.1],
    'dog': [0.7, 0.1, 0.6],
    'the': [3.0, 0.2, 3.0],
}
cat = [1.0, 0.9, 0.2]


def nearest(query, words):
    best, most = None, 0
    for name, v in words.items():
        if similarity(query, v) > most:
            best, most = name, similarity(query, v)
    return best
```
