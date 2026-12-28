workspace: retrieval | Retrieval
project: ret1 | 1 · Text as places
joins: ai | Building with AI

# A passage as a few numbers
## Numbers for meaning
**Retrieval** is finding, among many passages, the one that answers a question.

A program cannot compare meanings, only numbers. So each passage is given a short list of numbers, called its **embedding** or its **vector**: `at` in the program. Passages that mean alike get lists that are alike.

Here they are written by hand: how much a passage is about food, travel and money. A real **embedding model**, a program that has read much text, makes hundreds of numbers, and nobody names what each means.

- The dots: the passages and the question, from two sides.

How alike are two lists? Multiply them place by place, and add: the **dot product**. Here, larger means more alike. For the question and the ticket: 0.01 + 0.42 + 0.56 = 0.99.

**In practice.** A search program can keep an embedding of each passage in a handbook. When a question arrives, it makes an embedding of the question and looks for passages close to it in meaning.

> **Try it.** Write the dot product in `alike(a, b)`, and read which passage wins.

```python start places.py id=ret1-places-py
import math  # Python's own tools for numbers

# Each passage with its three numbers: how much it is about food, travel and money.
# What stands in {} is a dict: values, each under a name. `one['says']` is what a passage says.
PASSAGES = [
    {'name': 'bread', 'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'name': 'bus', 'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'name': 'ticket', 'says': 'A bus ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'name': 'soup', 'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'name': 'train', 'says': 'The train is late in snow.', 'at': [0.0, 0.9, 0.1]},
]
QUESTION = {'name': 'question', 'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8]}


# The dot product of two lists of three numbers. a[0] is the first number of a, and a[2] its last.
def alike(a, b):
    return 0


# A number to two places, for printing. `math.floor` goes down to a whole number, so 0.5 is added
# first, and a half goes up. `n or 0` is 0 where n is None: no value, as from a function that
# has no `return`.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


# `+` puts two lists together. In a text with an f before it, what stands in {} is worked out.
for one in PASSAGES + [QUESTION]:
    food, travel, money = one['at']  # a name for each of the three numbers
    print(f'@dot food-and-travel/{one["name"]} {food} {travel}')
    print(f'@dot travel-and-money/{one["name"]} {travel} {money}')
print(QUESTION['says'])
# `[... for one in PASSAGES]` is a list with one value for each passage.
sums = [rounded(alike(QUESTION['at'], one['at'])) for one in PASSAGES]
# `zip` goes through two lists side by side. `:.2f` writes two places after the point.
for score, one in zip(sums, PASSAGES):
    print(f'  {score:.2f}  {one["says"]}')
print('@bars alike', sums)
```
```python tests
check('alike([1, 2, 3], [4, 5, 6]) is 4 + 10 + 18', lambda: alike([1, 2, 3], [4, 5, 6]), 32.0)
check('the question and the ticket', lambda: alike([0.1, 0.6, 0.8], [0.1, 0.7, 0.7]), 0.99)
check('the question and the bread', lambda: alike([0.1, 0.6, 0.8], [0.9, 0.1, 0.1]), 0.23)
check('two lists that share nothing', lambda: alike([1, 0, 0], [0, 1, 0]), 0.0)
check('numbers below 0', lambda: alike([1, -2, 3], [1, 2, -1]), -6.0)
```
```done
The ticket has the largest dot product, 0.99. The program was never told that a bus has tickets. Whoever wrote the numbers knew, and a real model learns it from the text it has read.
```
```python answer
import math  # Python's own tools for numbers

# Each passage with its three numbers: how much it is about food, travel and money.
PASSAGES = [
    {'name': 'bread', 'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'name': 'bus', 'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'name': 'ticket', 'says': 'A bus ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'name': 'soup', 'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'name': 'train', 'says': 'The train is late in snow.', 'at': [0.0, 0.9, 0.1]},
]
QUESTION = {'name': 'question', 'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8]}


# The dot product of two lists of three numbers. a[0] is the first number of a, and a[2] its last.
def alike(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


for one in PASSAGES + [QUESTION]:
    food, travel, money = one['at']
    print(f'@dot food-and-travel/{one["name"]} {food} {travel}')
    print(f'@dot travel-and-money/{one["name"]} {travel} {money}')
print(QUESTION['says'])
sums = [rounded(alike(QUESTION['at'], one['at'])) for one in PASSAGES]
for score, one in zip(sums, PASSAGES):
    print(f'  {score:.2f}  {one["says"]}')
print('@bars alike', sums)
```

## Numbers from words
The numbers above were written by hand. Even a crude program can make some: count the words of a passage that belong to each subject, and divide by how many it found. A real embedding model is far finer, but it too turns text into a place.

> **Then.** Write `placed(text)`: of the words of `text` in `SUBJECT`, the share that is about food, travel and money, in that order; `[0, 0, 0]` where none is.

```python start placed.py on
import re  # Python's own tools for finding pieces of a text

# Which subject a word belongs to. Words not here say nothing.
SUBJECT = {
    'bread': 0, 'baked': 0, 'soup': 0,
    'bus': 1, 'train': 1, 'ticket': 1, 'leaves': 1, 'late': 1,
    'costs': 2, 'coins': 2, 'cheap': 2,
}


# `re.findall('[a-z]+', text.lower())` gives its words, in small letters.
# `word in SUBJECT` asks whether a word is there: SUBJECT[word] stops Python where it is not.
# So does a division by 0, where none of the words is there.
# `counts[1] += 1` adds one to the second number of a list called counts.
def placed(text):
    return [0, 0, 0]


for one in PASSAGES:
    at = placed(one['says'])
    # `str` makes a text of the list, and `:<16` puts spaces after it, to 16 letters.
    print(f'{str(at):<16} {rounded(alike(QUESTION["at"], at)):.2f} {one["says"]}')
```
```python tests
def _six(numbers):
    """A list with its numbers to six places, and anything else as it is."""
    return [round(one, 6) for one in numbers] if isinstance(numbers, list) else numbers


check('two travel words and two of money', lambda: _six(placed('A bus ticket costs two coins.')), [0, 0.5, 0.5])
check('all food', lambda: _six(placed('Bread is baked each morning.')), [1, 0, 0])
check('a word of each, in their order', lambda: _six(placed('cheap soup on the bus')), _six([1 / 3, 1 / 3, 1 / 3]))
check('nothing it knows', lambda: _six(placed('Hello there.')), [0, 0, 0])
check('capitals aside', lambda: _six(placed('BUS')), [0, 1, 0])
check('a word said three times counts three times', lambda: _six(placed('Bus, bus, and soup on the bus.')), [0.25, 0.75, 0])
check('it is whole words that count: business is not bus', lambda: _six(placed('Business costs.')), [0, 0, 1])
```
```done
Counted, the ticket is still nearest the question. A count knows only the words it was given: "fare" or "price" would say nothing to it. A model that has read a great deal knows they are near "costs".
```
```python answer
import math  # Python's own tools for numbers

# Each passage with its three numbers: how much it is about food, travel and money.
PASSAGES = [
    {'name': 'bread', 'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'name': 'bus', 'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'name': 'ticket', 'says': 'A bus ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'name': 'soup', 'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'name': 'train', 'says': 'The train is late in snow.', 'at': [0.0, 0.9, 0.1]},
]
QUESTION = {'name': 'question', 'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8]}


# The dot product of two lists of three numbers. a[0] is the first number of a, and a[2] its last.
def alike(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


for one in PASSAGES + [QUESTION]:
    food, travel, money = one['at']
    print(f'@dot food-and-travel/{one["name"]} {food} {travel}')
    print(f'@dot travel-and-money/{one["name"]} {travel} {money}')
print(QUESTION['says'])
sums = [rounded(alike(QUESTION['at'], one['at'])) for one in PASSAGES]
for score, one in zip(sums, PASSAGES):
    print(f'  {score:.2f}  {one["says"]}')
print('@bars alike', sums)


import re

SUBJECT = {
    'bread': 0, 'baked': 0, 'soup': 0,
    'bus': 1, 'train': 1, 'ticket': 1, 'leaves': 1, 'late': 1,
    'costs': 2, 'coins': 2, 'cheap': 2,
}


def placed(text):
    counts = [0, 0, 0]
    for word in re.findall('[a-z]+', text.lower()):
        if word in SUBJECT:
            counts[SUBJECT[word]] += 1
    found = sum(counts)
    return [one / found for one in counts] if found else counts


for one in PASSAGES:
    at = placed(one['says'])
    print(f'{str(at):<16} {rounded(alike(QUESTION["at"], at)):.2f} {one["says"]}')
```

# How near is near
## Which way it points
**Decide, then run.** By the dot product, which passage is most like the question? Run it, then read on.

The dot product has a fault: large numbers win. The last passage says much about food, so its numbers are large.

What matters is which way a list points. So divide the dot product by the **length** of each list. A list's length is the square root of its dot product with itself: `[3, 4, 0]` has length 5.

What is left is the **cosine**: 1 where two lists point the same way, 0 where they share nothing, and below 0 where they point apart. It is the usual measure of nearness.

- The bars: every passage by the dot product, and by the cosine.

**In practice.** A search program can compare questions with one another too. A high cosine can help find two questions that ask the same thing in different words. This is called paraphrase mining.

> **Try it.** Make `cosine(a, b)` give the dot product divided by both lengths, and see which passage wins now.

```python start near.py id=ret1-near-py
import math

PASSAGES = [
    {'name': 'bread', 'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'name': 'bus', 'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'name': 'ticket', 'says': 'A bus ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'name': 'soup', 'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'name': 'train', 'says': 'The train is late in snow.', 'at': [0.0, 0.9, 0.1]},
    {'name': 'bakery', 'says': 'Loaves, rolls, cakes and pies are baked here.',
     'at': [2.7, 0.3, 0.9]},
]
QUESTION = {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8]}


# The dot product, as you wrote it.
def alike(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


# How long a list is: the square root of its dot product with itself.
def length_of(a):
    return math.sqrt(alike(a, a))


# The dot product, divided by the length of each list. No list here is all zeros:
# its length would be 0, and Python stops at a division by 0.
# As it begins: the dot product still, so both lines and both rows of bars are the same.
def cosine(a, b):
    return alike(a, b)


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


# `measure` is a function, handed over by its name: alike, or cosine.
def shown(title, measure):
    scores = [rounded(measure(QUESTION['at'], one['at'])) for one in PASSAGES]
    best = scores.index(max(scores))  # the place, counted from 0, of the largest
    print(f'@bars {title}', scores, best)
    print(f'{title}: {scores[best]:.2f}  {PASSAGES[best]["says"]}')


print(QUESTION['says'])
shown('by-the-dot-product', alike)
shown('by-the-cosine', cosine)
```
```python tests
check('a list with itself', lambda: cosine([3, 0, 0], [3, 0, 0]), 1.0)
check('twice as large, and the same way', lambda: cosine([1, 2, 2], [2, 4, 4]), 1.0)
check('two lists that share nothing', lambda: cosine([1, 0, 0], [0, 5, 0]), 0.0)
check('cosine([3, 4, 0], [4, 3, 0]) is 24 / (5 * 5)', lambda: cosine([3, 4, 0], [4, 3, 0]), 0.96)
check('two lists that point apart', lambda: cosine([2, 0, 0], [-3, 0, 0]), -1.0)
check('a cosine is not rounded', lambda: cosine([1, 1, 0], [1, 0, 0]), 0.5 ** 0.5)
```
```done
By the dot product the bakery wins, and by the cosine the ticket does. The name is from geometry: it is the cosine of the angle between the two lists. Real embeddings have numbers below 0 too.
```
```python answer
import math

PASSAGES = [
    {'name': 'bread', 'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'name': 'bus', 'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'name': 'ticket', 'says': 'A bus ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'name': 'soup', 'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'name': 'train', 'says': 'The train is late in snow.', 'at': [0.0, 0.9, 0.1]},
    {'name': 'bakery', 'says': 'Loaves, rolls, cakes and pies are baked here.',
     'at': [2.7, 0.3, 0.9]},
]
QUESTION = {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8]}


# The dot product, as you wrote it.
def alike(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


# How long a list is: the square root of its dot product with itself.
def length_of(a):
    return math.sqrt(alike(a, a))


# The dot product, divided by the length of each list.
def cosine(a, b):
    return alike(a, b) / (length_of(a) * length_of(b))


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


def shown(title, measure):
    scores = [rounded(measure(QUESTION['at'], one['at'])) for one in PASSAGES]
    best = scores.index(max(scores))
    print(f'@bars {title}', scores, best)
    print(f'{title}: {scores[best]:.2f}  {PASSAGES[best]["says"]}')


print(QUESTION['says'])
shown('by-the-dot-product', alike)
shown('by-the-cosine', cosine)
```

## Length one
Divide every list by its own length once, when it is stored, and each has length 1. Then the dot product of two such lists is their cosine: the division is done once, not at every search.

> **Then.** Write `unit(a)`: a new list, each number of `a` divided by the length of `a`, which itself is not changed; a list of zeros stays as it is.

```python start unit.py on
# The list pointing the same way as a, with length 1.
# The length of a list of zeros is 0, and Python stops at a division by 0: look for that first.
def unit(a):
    return [0, 0, 0]  # placeholder: replace this line


print(QUESTION['says'])
# `lambda a, b:` is a small function with no name: it gives what stands after the colon.
shown('by-the-dot-product-of-unit-lists', lambda a, b: alike(unit(a), unit(b)))
```
```python tests
def _six(numbers):
    """A list with its numbers to six places, and anything else as it is."""
    return [round(one, 6) for one in numbers] if isinstance(numbers, list) else numbers


def _length(a):
    return length_of(a) if isinstance(a, list) else 0


def _alike(a, b):
    return alike(a, b) if isinstance(a, list) and isinstance(b, list) else 0


def _left():
    """A list of three, after unit was asked for its own."""
    items = [1, 2, 2]
    unit(items)
    return items


check('three, four, nought', lambda: _six(unit([3, 4, 0])), [0.6, 0.8, 0])
check('its length is one', lambda: abs(_length(unit([1, 2, 2])) - 1) < 1e-9)
check('the dot product of two is their cosine', lambda: abs(_alike(unit(QUESTION['at']), unit(PASSAGES[5]['at'])) - cosine(QUESTION['at'], PASSAGES[5]['at'])) < 1e-9)
check('zeros stay zeros', lambda: _six(unit([0, 0, 0])), [0, 0, 0])
check('the list itself is left as it was', _left, [1, 2, 2])
```
```done
The ticket wins again, by a dot product alone. Some stores of embeddings make each list length 1 for a cosine search. Some models give lists of length 1 from the start.
```
```python answer
import math

PASSAGES = [
    {'name': 'bread', 'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'name': 'bus', 'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'name': 'ticket', 'says': 'A bus ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'name': 'soup', 'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'name': 'train', 'says': 'The train is late in snow.', 'at': [0.0, 0.9, 0.1]},
    {'name': 'bakery', 'says': 'Loaves, rolls, cakes and pies are baked here.',
     'at': [2.7, 0.3, 0.9]},
]
QUESTION = {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8]}


# The dot product, as you wrote it.
def alike(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


# How long a list is: the square root of its dot product with itself.
def length_of(a):
    return math.sqrt(alike(a, a))


# The dot product, divided by the length of each list.
def cosine(a, b):
    return alike(a, b) / (length_of(a) * length_of(b))


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


def shown(title, measure):
    scores = [rounded(measure(QUESTION['at'], one['at'])) for one in PASSAGES]
    best = scores.index(max(scores))
    print(f'@bars {title}', scores, best)
    print(f'{title}: {scores[best]:.2f}  {PASSAGES[best]["says"]}')


print(QUESTION['says'])
shown('by-the-dot-product', alike)
shown('by-the-cosine', cosine)


def unit(a):
    length = length_of(a)
    return [one / length for one in a] if length else a


print(QUESTION['says'])
shown('by-the-dot-product-of-unit-lists', lambda a, b: alike(unit(a), unit(b)))
```

# The nearest passage, by hand
## Search them all
Now the search itself, with nothing given. Work out the cosine of every passage with the question, and keep the passage with the highest: the **nearest neighbour**. Finding it is what retrieval does.

Work one out on paper first. The question `[0.1, 0.6, 0.8]` and the ticket `[0.1, 0.7, 0.7]` have a dot product of 0.99. Both lengths are close to 1, so their cosine is about 0.99.

With millions of passages, looking at every one can take too long. So an **index** is built: a way to look at a small part. It is quicker, and sometimes misses the nearest.

- The dots: the passages and the three questions, from two sides.
- The simulation: turn the question, and another passage is nearest.

**In practice.** A store of embeddings, called a vector database, can offer two searches. One checks every passage. The other uses an index to save time and can miss the nearest passage.

```sim
// The passages by travel and money alone, and a question pointing one way.
// Turn the question, and the nearest by the cosine, the smallest angle, changes.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'angle', kind: 'number', default: 50, range: [0, 90], says: 'Where the question points: 0 is all travel, 90 all money' }],
        measures: [{ name: 'angle' }],
      },
      init: (params) => ({ angle: params.angle, way: 1 }),
      step(state) {
        let angle = state.angle + state.way;
        let way = state.way;
        if (angle >= 90 || angle <= 0) way = -way;
        angle = Math.max(0, Math.min(90, angle));
        return { angle, way };
      },
      measures: (state) => ({ angle: state.angle }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const passages = [['bus', 0.9, 0.2], ['ticket', 0.7, 0.7], ['soup', 0.0, 0.5], ['train', 0.9, 0.1], ['bread', 0.1, 0.1]];
        const scale = Math.min(view.width, view.height) - 80;
        const x0 = 40;
        const y0 = view.height - 40;
        const way = [Math.cos((state.angle * Math.PI) / 180), Math.sin((state.angle * Math.PI) / 180)];
        const cos = (p) => (p[1] * way[0] + p[2] * way[1]) / Math.hypot(p[1], p[2]);
        const best = passages.reduce((a, b) => (cos(b) > cos(a) ? b : a));
        c.strokeStyle = view.look.accent;
        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x0 + way[0] * scale, y0 - way[1] * scale);
        c.stroke();
        c.font = '14px sans-serif';
        for (const p of passages) {
          c.fillStyle = p === best ? view.look.accent : view.look.inks[2];
          c.fillRect(x0 + p[1] * scale - 5, y0 - p[2] * scale - 5, 10, 10);
          c.fillStyle = view.look.ink;
          c.fillText(`${p[0]} ${cos(p).toFixed(2)}`, x0 + p[1] * scale + 8, y0 - p[2] * scale + 4);
        }
        c.fillStyle = view.look.dim;
        c.fillText('travel →', view.width - 90, y0 + 20);
        c.fillText('money ↑', 4, 24);
        // In one line where there is room, else in two.
        const left = 'food is left out:';
        const so = 'bread points as the ticket does';
        if (76 + c.measureText(`${left} ${so}`).width < view.width) c.fillText(`${left} ${so}`, 76, 24);
        else (c.fillText(left, 76, 24), c.fillText(so, 4, 42));
      },
      says: (state) => `The question points at ${state.angle} degrees.`,
    },
  },
  { title: 'Turning the question', steps: 180, rate: 15 },
);
```

> **Try it.** Write `nearest(at, passages)` whole: the dot product, the cosine, and the search. Give back the passage itself, not its name.

```python start nearest.py id=ret1-nearest-py
import math

PASSAGES = [
    {'name': 'bread', 'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'name': 'bus', 'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'name': 'ticket', 'says': 'A bus ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'name': 'soup', 'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'name': 'train', 'says': 'The train is late in snow.', 'at': [0.0, 0.9, 0.1]},
]
QUESTIONS = [
    {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8]},
    {'says': 'When is bread ready?', 'at': [0.9, 0.2, 0.1]},
    {'says': 'When is the train late?', 'at': [0.0, 0.8, 0.1]},
]


# The passage of `passages` whose numbers are nearest to `at`, by the cosine.
# Nothing is given this time: write the dot product and the cosine again, and the search.
# `pass` does nothing, and a function with no `return` gives None: no value.
# Python stops where a number is compared with None.
def nearest(at, passages):
    pass


for one in PASSAGES:
    food, travel, money = one['at']
    print('@dot food-and-travel/passages', food, travel)
    print('@dot travel-and-money/passages', travel, money)
for one in QUESTIONS:
    food, travel, money = one['at']
    print('@dot food-and-travel/questions', food, travel)
    print('@dot travel-and-money/questions', travel, money)
for one in QUESTIONS:
    found = nearest(one['at'], PASSAGES)
    # `a if found else b` is a where something was found, and b where it is None.
    says = found['says'] if found else 'nothing yet'
    print(f'{one["says"]}  ->  {says}')
```
```python tests
_THREE = [{'name': 'a', 'at': [1, 0, 0]}, {'name': 'b', 'at': [0, 1, 0]}, {'name': 'c', 'at': [0, 0, 1]}]
_SIZED = [{'name': 'large', 'at': [9, 1, 0]}, {'name': 'the same way', 'at': [0.1, 0.1, 0]}]
_APART = [{'name': 'apart', 'at': [-5, -5, 0]}, {'name': 'aside', 'at': [0, 0, 1]}]
_LONG = [{'name': 'long, the same way', 'at': [5, 0, 0]}, {'name': 'short, another way', 'at': [0.5, 0.5, 0]}]


def _name(at, passages):
    """The name of the passage found, or None where no passage is given back."""
    one = nearest(at, passages)
    return one.get('name') if isinstance(one, dict) else None


check('the first of the list is nearest', lambda: _name([0.9, 0.1, 0.2], _THREE), 'a')
check('the one in the middle is nearest', lambda: _name([0.1, 0.9, 0.2], _THREE), 'b')
check('the last of the list is nearest', lambda: _name([0.1, 0.2, 0.9], _THREE), 'c')
check('a large list is no nearer for being large', lambda: _name([1, 1, 0], _SIZED), 'the same way')
check('nor is it farther for being large: the way it points decides, and a length is a square root', lambda: _name([1, 0, 0], _LONG), 'long, the same way')
check('one that points apart is the farthest', lambda: _name([1, 1, 0], _APART), 'aside')
check('it gives back the passage itself', lambda: nearest([1, 0, 0], _THREE), {'name': 'a', 'at': [1, 0, 0]})
check('a list of one passage: that one', lambda: _name([1, 0, 0], _THREE[:1]), 'a')
```
```done
Three questions, and each found its passage. You wrote the whole search. What follows is what to search in, and what to do with what is found.
```
```python answer
import math

PASSAGES = [
    {'name': 'bread', 'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'name': 'bus', 'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'name': 'ticket', 'says': 'A bus ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'name': 'soup', 'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'name': 'train', 'says': 'The train is late in snow.', 'at': [0.0, 0.9, 0.1]},
]
QUESTIONS = [
    {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8]},
    {'says': 'When is bread ready?', 'at': [0.9, 0.2, 0.1]},
    {'says': 'When is the train late?', 'at': [0.0, 0.8, 0.1]},
]


def alike(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cosine(a, b):
    return alike(a, b) / math.sqrt(alike(a, a) * alike(b, b))


def nearest(at, passages):
    best = passages[0]
    for one in passages:
        if cosine(at, one['at']) > cosine(at, best['at']):
            best = one
    return best


for one in PASSAGES:
    food, travel, money = one['at']
    print('@dot food-and-travel/passages', food, travel)
    print('@dot travel-and-money/passages', travel, money)
for one in QUESTIONS:
    food, travel, money = one['at']
    print('@dot food-and-travel/questions', food, travel)
    print('@dot travel-and-money/questions', travel, money)
for one in QUESTIONS:
    found = nearest(one['at'], PASSAGES)
    says = found['says'] if found else 'nothing yet'
    print(f'{one["says"]}  ->  {says}')
```

<!-- cell -->

Nearness by the cosine is an angle: the passage that points most the way the question does wins, however far out it lies. The next part asks what to search in, since a whole handbook points nowhere in particular.
