workspace: retrieval | Retrieval
project: ret2 | 2 · Finding it
joins: ai | Building with AI

# Cut into chunks
## Pieces of a few
A whole handbook has numbers too, and poor ones: the middle of everything it says. A question about the bus is not near it, though the answer is inside.

So a long text is cut into **chunks**, pieces of a few sentences, each with numbers of its own. A small chunk is sharp. Too small, and it says too little to answer with. Too large, and it is a blur again.

Here a chunk's numbers are the **mean** of its sentences' numbers: added place by place, and divided by how many sentences there are. A real model reads the chunk whole.

- The line: how near the nearest chunk is to the question, for chunks of 1 to 6 sentences.

**In practice.** A search program can cut a handbook at its headings and keep each heading with the chunk beneath it. A passage about opening hours then carries the name of the place it describes.

> **Try it.** Write `chunks(items, size)`: pieces of `size` in order, where `items[start:start + size]` is the piece that begins at place `start`.

```python start chunks.py id=ret2-chunks-py
import math

# A handbook, sentence by sentence, each with its three numbers: food, travel and money.
HANDBOOK = [
    {'says': 'The bakery opens at six.', 'at': [0.8, 0.1, 0.1]},
    {'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'says': 'A ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'says': 'The market sells fruit.', 'at': [0.7, 0.1, 0.4]},
]
QUESTION = {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8]}


# A list cut into pieces of `size`, which is 1 or more, in order. The last piece may be shorter,
# and none is empty. `range(0, 6, 2)` gives 0, 2 and 4: from 0, in twos, and 6 is where it stops.
def chunks(items, size):
    pieces = []
    pieces.append(items)  # The whole list as one piece. Append a piece for each `size` of it.
    return pieces


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


# An empty chunk has the numbers [0, 0, 0], and with those Python stops here: a division by 0.
def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


# What stands in for a model: a chunk's numbers are the mean of its sentences' numbers.
def place_of(chunk):
    mean = [0, 0, 0]
    for one in chunk:
        for i in range(3):  # 0, 1 and 2
            mean[i] += one['at'][i] / len(chunk)
    return mean


# Of these pieces, how near the one nearest to the question is, and what it says.
def nearest_chunk(pieces):
    best, says = -1, ''  # two names, and a value for each
    for chunk in pieces:
        score = cosine(QUESTION['at'], place_of(chunk))
        if score > best:
            # `' '.join(...)` makes one text of several, with a space between them.
            best, says = score, ' '.join(one['says'] for one in chunk)
    return best, says


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


print(QUESTION['says'])
for size in range(1, len(HANDBOOK) + 1):
    best, says = nearest_chunk(chunks(HANDBOOK, size))
    print('@line nearest-chunk', size, rounded(best))
    print(f'chunks of {size}: {rounded(best):.2f}  {says}')
```
```python tests
def _left():
    """A list of three, after it was cut into chunks."""
    items = [1, 2, 3]
    chunks(items, 2)
    return items


check('six in twos', lambda: chunks([1, 2, 3, 4, 5, 6], 2), [[1, 2], [3, 4], [5, 6]])
check('five in twos, and the last is shorter', lambda: chunks([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]])
check('one at a time', lambda: chunks(['a', 'b', 'c'], 1), [['a'], ['b'], ['c']])
check('a size larger than the list', lambda: chunks([1, 2, 3], 5), [[1, 2, 3]])
check('the list itself is left as it was', _left, [1, 2, 3])
```
```done
One sentence alone is nearest, and "A ticket costs two coins." does not say which ticket. The chunk of two does. In threes the bus falls into another chunk, which is why real chunks often overlap.
```
```python answer
import math

# A handbook, sentence by sentence, each with its three numbers: food, travel and money.
HANDBOOK = [
    {'says': 'The bakery opens at six.', 'at': [0.8, 0.1, 0.1]},
    {'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'says': 'A ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'says': 'The market sells fruit.', 'at': [0.7, 0.1, 0.4]},
]
QUESTION = {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8]}


# A list cut into pieces of `size`, which is 1 or more, in order. The last piece may be shorter.
def chunks(items, size):
    return [items[at:at + size] for at in range(0, len(items), size)]


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


# What stands in for a model: a chunk's numbers are the mean of its sentences' numbers.
def place_of(chunk):
    mean = [0, 0, 0]
    for one in chunk:
        for i in range(3):
            mean[i] += one['at'][i] / len(chunk)
    return mean


# Of these pieces, how near the one nearest to the question is, and what it says.
def nearest_chunk(pieces):
    best, says = -1, ''
    for chunk in pieces:
        score = cosine(QUESTION['at'], place_of(chunk))
        if score > best:
            best, says = score, ' '.join(one['says'] for one in chunk)
    return best, says


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


print(QUESTION['says'])
for size in range(1, len(HANDBOOK) + 1):
    best, says = nearest_chunk(chunks(HANDBOOK, size))
    print('@line nearest-chunk', size, rounded(best))
    print(f'chunks of {size}: {rounded(best):.2f}  {says}')
```

## Pieces that overlap
In threes, the bus and its ticket fell into two chunks, and neither held both. Chunks that **overlap** keep a sentence in two neighbouring pieces, so what is said across a cut still stands together in one of them.

> **Then.** Write `overlapping(items, size, step)`: a piece of `size` beginning every `step` sentences, as long as a piece still begins inside the list.

```python start overlap.py on
# Pieces of `size`, the first at 0, the next at `step`, and so on; the last may be shorter.
def overlapping(items, size, step):
    return chunks(items, size)


for step in [3, 2, 1]:
    best, says = nearest_chunk(overlapping(HANDBOOK, 3, step))
    print(f'threes, a new one every {step}: {rounded(best):.2f}  {says}')
```
```python tests
check('threes every two', lambda: overlapping([1, 2, 3, 4, 5], 3, 2), [[1, 2, 3], [3, 4, 5], [5]])
check('every one', lambda: overlapping([1, 2, 3], 2, 1), [[1, 2], [2, 3], [3]])
check('a step as long as the piece is chunks again', lambda: overlapping([1, 2, 3, 4], 2, 2), [[1, 2], [3, 4]])
check('nothing in, nothing out', lambda: overlapping([], 3, 1), [])
```
```done
Begun every two, one chunk of three holds the bus and its ticket together again. The price is more chunks to store and search, and the same sentence found twice.
```
```python answer
import math

# A handbook, sentence by sentence, each with its three numbers: food, travel and money.
HANDBOOK = [
    {'says': 'The bakery opens at six.', 'at': [0.8, 0.1, 0.1]},
    {'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'says': 'A ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'says': 'The market sells fruit.', 'at': [0.7, 0.1, 0.4]},
]
QUESTION = {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8]}


# A list cut into pieces of `size`, which is 1 or more, in order. The last piece may be shorter.
def chunks(items, size):
    return [items[at:at + size] for at in range(0, len(items), size)]


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


# What stands in for a model: a chunk's numbers are the mean of its sentences' numbers.
def place_of(chunk):
    mean = [0, 0, 0]
    for one in chunk:
        for i in range(3):
            mean[i] += one['at'][i] / len(chunk)
    return mean


# Of these pieces, how near the one nearest to the question is, and what it says.
def nearest_chunk(pieces):
    best, says = -1, ''
    for chunk in pieces:
        score = cosine(QUESTION['at'], place_of(chunk))
        if score > best:
            best, says = score, ' '.join(one['says'] for one in chunk)
    return best, says


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


print(QUESTION['says'])
for size in range(1, len(HANDBOOK) + 1):
    best, says = nearest_chunk(chunks(HANDBOOK, size))
    print('@line nearest-chunk', size, rounded(best))
    print(f'chunks of {size}: {rounded(best):.2f}  {says}')


def overlapping(items, size, step):
    return [items[at:at + size] for at in range(0, len(items), step)]


for step in [3, 2, 1]:
    best, says = nearest_chunk(overlapping(HANDBOOK, 3, step))
    print(f'threes, a new one every {step}: {rounded(best):.2f}  {says}')
```

# Rank what was found
## In order
The nearest passage is not always the one with the answer. The second or the third may be. So every passage gets its **score**, the cosine with the question, and they are put in order, the highest first. That order is a **ranking**.

Python sorts by a **key**, a function that says what to compare. `sorted(words, key=lambda word: len(word))` puts the shortest word first: `lambda word:` is a nameless function that gives what follows the colon. With `reverse=True` the largest goes first. Here each passage has a `score`, and the highest goes first.

Once sorted, look at the second place. The bus and train are about travel, and close in score. A ranking shows how close a call was, which the nearest alone does not.

- The bars: the scores, in their order.

**In practice.** Search systems show results as a ranking, and many rank twice: a quick first pass finds many candidates, then a slower, finer scorer puts the best of them in order.

> **Try it.** Sort `scored` in `rank`, the highest score first.

```python start rank.py id=ret2-rank-py
import math

PASSAGES = [
    {'name': 'bread', 'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'name': 'bus', 'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'name': 'ticket', 'says': 'A bus ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'name': 'soup', 'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'name': 'train', 'says': 'The train is late in snow.', 'at': [0.0, 0.9, 0.1]},
]
QUESTION = {'says': 'When does the bus go?', 'at': [0.1, 0.9, 0.3]}


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


# Every passage of a list with its score, the highest first.
def rank(at, passages):
    scored = []
    for one in passages:
        scored.append({'name': one['name'], 'says': one['says'], 'score': cosine(at, one['at'])})
    # Sort `scored` here, the highest score first. `sorted(scored, ...)` gives a new list, and two
    # that are equal keep their order. `scored.sort(...)` sorts the list itself, and gives None.
    return scored


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


ranked = rank(QUESTION['at'], PASSAGES)
print(QUESTION['says'])
# `enumerate` numbers the values as it goes through them, here from 1.
for place, one in enumerate(ranked, start=1):
    print(f'{place}. {rounded(one["score"]):.2f}  {one["says"]}')
print('@bars score', [rounded(one['score']) for one in ranked])
```
```python tests
_THREE = [
    {'name': 'a', 'says': '', 'at': [1, 0, 0]},
    {'name': 'b', 'says': '', 'at': [0, 1, 0]},
    {'name': 'c', 'says': '', 'at': [0, 0, 1]},
]
_CLOSE = [
    {'name': 'near', 'says': '', 'at': [1, 1, 0.1]},
    {'name': 'nearer', 'says': '', 'at': [1, 1, 0.05]},
    {'name': 'large', 'says': '', 'at': [9, 0, 0]},
]


def _names(at, passages):
    """The names of a ranking, in its order, or None where none is given back."""
    got = rank(at, passages)
    return None if got is None else [one['name'] for one in got]


check('the highest score first', lambda: _names([0.2, 0.9, 0.5], _THREE), ['b', 'c', 'a'])
check('another question, another order', lambda: _names([0.3, 0.2, 0.9], _THREE), ['c', 'a', 'b'])
check('a list that is in order already', lambda: _names([0.9, 0.5, 0.1], _THREE), ['a', 'b', 'c'])
check('two scores that are close keep their order', lambda: _names([1, 1, 0], _CLOSE), ['nearer', 'near', 'large'])
check('each keeps its score', lambda: (rank([1, 0, 0], _THREE) or [{}])[0].get('score'), 1.0)
check('none is lost', lambda: len(rank([1, 1, 1], _THREE) or []), 3)
check('equal scores keep their order', lambda: _names([1, 1, 1], _THREE), ['a', 'b', 'c'])
```
```done
The bus is first, and the train close behind it. The whole order is kept: the next step chooses from it.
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
QUESTION = {'says': 'When does the bus go?', 'at': [0.1, 0.9, 0.3]}


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


# Every passage of a list with its score, the highest first.
def rank(at, passages):
    scored = []
    for one in passages:
        scored.append({'name': one['name'], 'says': one['says'], 'score': cosine(at, one['at'])})
    return sorted(scored, key=lambda one: one['score'], reverse=True)


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


ranked = rank(QUESTION['at'], PASSAGES)
print(QUESTION['says'])
for place, one in enumerate(ranked, start=1):
    print(f'{place}. {rounded(one["score"]):.2f}  {one["says"]}')
print('@bars score', [rounded(one['score']) for one in ranked])
```

## How close a call
A ranking says more than who won: the gap between the first and the second says how sure the search was. A small gap means a question that two passages could answer, or one the numbers cannot tell apart.

> **Then.** Write `margin(ranked)`: the first score less the second; the first's own score where there is only one, and 0 for none.

```python start margin.py on
# How far the first of a ranking is ahead of the second.
# Look at how many there are first: Python stops at ranked[1] where there is only one.
def margin(ranked):
    return 0


print(f'The bus is ahead of the train by {rounded(margin(ranked)):.2f}.')
```
```python tests
def _below(one, most):
    return one is not None and one < most


check('first less second', lambda: margin([{'score': 0.9}, {'score': 0.6}, {'score': 0.1}]), 0.9 - 0.6)
check('one alone is ahead by all it has', lambda: margin([{'score': 0.4}]), 0.4)
check('a small gap is given as it is, and not rounded', lambda: margin([{'score': 0.9948}, {'score': 0.9907}]), 0.9948 - 0.9907)
check('none is ahead by nothing', lambda: margin([]), 0.0)
check('the bus is only a little ahead', lambda: _below(margin(rank(QUESTION['at'], PASSAGES)), 0.1))
```
```done
Here we call a gap under a tenth close. With another model or another handbook, try questions whose answers you know to find where to draw the line. A program may bring both, or ask the person which they meant, where a wide gap lets it answer from the first alone.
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
QUESTION = {'says': 'When does the bus go?', 'at': [0.1, 0.9, 0.3]}


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


# Every passage of a list with its score, the highest first.
def rank(at, passages):
    scored = []
    for one in passages:
        scored.append({'name': one['name'], 'says': one['says'], 'score': cosine(at, one['at'])})
    return sorted(scored, key=lambda one: one['score'], reverse=True)


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


ranked = rank(QUESTION['at'], PASSAGES)
print(QUESTION['says'])
for place, one in enumerate(ranked, start=1):
    print(f'{place}. {rounded(one["score"]):.2f}  {one["says"]}')
print('@bars score', [rounded(one['score']) for one in ranked])


def margin(ranked):
    if not ranked:
        return 0
    if len(ranked) == 1:
        return ranked[0]['score']
    return ranked[0]['score'] - ranked[1]['score']


print(f'The bus is ahead of the train by {rounded(margin(ranked)):.2f}.')
```

# How many to bring back
## The top k
Only the first few of a ranking are put in front of the model: the top **k**, a number you choose.

**Decide, then run.** Each question here is answered by one sentence of the handbook. Once your answer works: with k = 1, does the nearest chunk hold that sentence for all four?

A small k misses answers. A large k finds them, and brings much that has nothing to do with the question. All of it is read, which takes time and can mislead. The share of answers found among the first k is called **recall at k**.

Of this part only `place_of` is given.

- The lines: for each k, how many answers are found, and how many sentences are brought.

**In practice.** When searching a handbook, try several values of k and measure recall at k. Bringing back more passages can find a missing answer while giving the model more unrelated text to read.

> **Try it.** Write `bring(at, sentences, size, k)` whole: cut into chunks, score each by the cosine, and give the k highest chunks.

```python start many.py id=ret2-many-py
import math

# A handbook, sentence by sentence, each with its three numbers: food, travel and money.
HANDBOOK = [
    {'name': 'bakery', 'says': 'The bakery opens at six.', 'at': [0.8, 0.1, 0.1]},
    {'name': 'bread', 'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'name': 'bus', 'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'name': 'ticket', 'says': 'A ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'name': 'soup', 'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'name': 'fruit', 'says': 'The market sells fruit.', 'at': [0.7, 0.1, 0.4]},
    {'name': 'train', 'says': 'The train is late in snow.', 'at': [0.0, 0.9, 0.1]},
    {'name': 'maps', 'says': 'The station sells maps.', 'at': [0.0, 0.7, 0.5]},
]
# Each question, with the name of the sentence that answers it.
QUESTIONS = [
    {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8], 'right': 'ticket'},
    {'says': 'When is bread ready?', 'at': [0.9, 0.2, 0.1], 'right': 'bread'},
    {'says': 'When can I ride into town?', 'at': [0.05, 0.9, 0.1], 'right': 'bus'},
    {'says': 'What is cheap to eat?', 'at': [0.9, 0.1, 0.3], 'right': 'soup'},
]
# How many sentences there are in a chunk.
SIZE = 2


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


# From part 1. With an empty chunk it is a division by 0, and Python stops.
def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


# What stands in for a model: a chunk's numbers are the mean of its sentences' numbers.
def place_of(chunk):
    mean = [0, 0, 0]
    for one in chunk:
        for i in range(3):
            mean[i] += one['at'][i] / len(chunk)
    return mean


# Cut `sentences` into chunks of `size`, in order. Score each chunk: the cosine of place_of(chunk)
# with `at`. Give back the k chunks with the highest scores, the highest first.
# A chunk is a list of sentences, as they stand in `sentences`.
# `at` is the question's three numbers: give the place where a chunk begins another name, `start`.
def bring(at, sentences, size, k):
    pass


for one in QUESTIONS:
    # `a or b` is b where a is None or empty: here a list of one empty chunk, and then the words.
    brought = bring(one['at'], HANDBOOK, SIZE, 1) or [[]]
    says = ' '.join(each['says'] for each in brought[0]) or 'nothing yet'
    print(f'{one["says"]}  ->  {says}')
for k in range(1, len(HANDBOOK) // SIZE + 1):  # `//` divides, and leaves out what is over
    found = 0
    for one in QUESTIONS:
        brought = bring(one['at'], HANDBOOK, SIZE, k) or []
        names = [each['name'] for chunk in brought for each in chunk]  # of every chunk, one list
        if one['right'] in names:
            found += 1
    print('@line answers-found', k, found)
    print('@line sentences-brought', k, k * SIZE)
    print(f'k = {k}: {found} of {len(QUESTIONS)} answers found, {k * SIZE} sentences')
```
```python tests
def _s(name, at):
    return {'name': name, 'at': at}


_SIX = [
    _s('a', [1, 0, 0]), _s('b', [1, 0.2, 0]), _s('c', [0, 1, 0]),
    _s('d', [0, 1, 0.2]), _s('e', [0, 0, 1]), _s('f', [0.2, 0, 1]),
]
_MIXED = [_s('a', [1, 0, 0]), _s('b', [0, 0, 1]), _s('c', [1, 0.5, 0]), _s('d', [1, 0.5, 0])]


def _names(got):
    """Each chunk as the names in it, and anything but a list as it is."""
    return ['+'.join(one['name'] for one in chunk) for chunk in got] if isinstance(got, list) else got


def _left():
    """The names of the six sentences in their order, after a search among them."""
    bring([0, 0, 1], _SIX, 2, 3)
    return ''.join(one['name'] for one in _SIX)


check('chunks of 2, and the nearest one', lambda: _names(bring([0, 1, 0], _SIX, 2, 1)), ['c+d'])
check('the two nearest, the highest first', lambda: _names(bring([0.1, 0.3, 1], _SIX, 2, 2)), ['e+f', 'c+d'])
check('all three, in their order', lambda: _names(bring([1, 0.5, 0.1], _SIX, 2, 3)), ['a+b', 'c+d', 'e+f'])
check('chunks of 3, and the last is shorter', lambda: _names(bring([0, 0, 1], _SIX[:5], 3, 2)), ['d+e', 'a+b+c'])
check('chunks of 1', lambda: _names(bring([0, 1, 0.3], _SIX, 1, 2)), ['d', 'c'])
check('a k larger than the number of chunks', lambda: _names(bring([1, 0, 0], _SIX, 2, 9)), ['a+b', 'e+f', 'c+d'])
check('a chunk is scored by place_of(chunk), and not by its best sentence', lambda: _names(bring([1, 0, 0], _MIXED, 2, 1)), ['c+d'])
check('a chunk is its sentences, as they were', lambda: bring([1, 0, 0], _SIX, 2, 1), [[_s('a', [1, 0, 0]), _s('b', [1, 0.2, 0])]])
check('the sentences are left in their order', _left, 'abcdef')
check('a tie at the cut keeps the earlier chunk', lambda: _names(bring([1, 1, 0], [_SIX[0], _SIX[2]], 1, 1)), ['a'])
check('a large dot product can have a smaller cosine', lambda: _names(bring([1, 0, 0], [_s('a', [1, 0, 0]), _s('b', [2, 2, 0])], 1, 1)), ['a'])
```
```done
With k = 1 two of the four answers are found, and with k = 2 all of them: a recall of 0.5, then of 1. After that a larger k only adds reading. You wrote the whole of finding.
```
```python answer
import math

# A handbook, sentence by sentence, each with its three numbers: food, travel and money.
HANDBOOK = [
    {'name': 'bakery', 'says': 'The bakery opens at six.', 'at': [0.8, 0.1, 0.1]},
    {'name': 'bread', 'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'name': 'bus', 'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'name': 'ticket', 'says': 'A ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'name': 'soup', 'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'name': 'fruit', 'says': 'The market sells fruit.', 'at': [0.7, 0.1, 0.4]},
    {'name': 'train', 'says': 'The train is late in snow.', 'at': [0.0, 0.9, 0.1]},
    {'name': 'maps', 'says': 'The station sells maps.', 'at': [0.0, 0.7, 0.5]},
]
# Each question, with the name of the sentence that answers it.
QUESTIONS = [
    {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8], 'right': 'ticket'},
    {'says': 'When is bread ready?', 'at': [0.9, 0.2, 0.1], 'right': 'bread'},
    {'says': 'When can I ride into town?', 'at': [0.05, 0.9, 0.1], 'right': 'bus'},
    {'says': 'What is cheap to eat?', 'at': [0.9, 0.1, 0.3], 'right': 'soup'},
]
SIZE = 2


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


# What stands in for a model: a chunk's numbers are the mean of its sentences' numbers.
def place_of(chunk):
    mean = [0, 0, 0]
    for one in chunk:
        for i in range(3):
            mean[i] += one['at'][i] / len(chunk)
    return mean


def bring(at, sentences, size, k):
    pieces = [sentences[start:start + size] for start in range(0, len(sentences), size)]
    ranked = sorted(pieces, key=lambda chunk: cosine(at, place_of(chunk)), reverse=True)
    return ranked[:k]


for one in QUESTIONS:
    brought = bring(one['at'], HANDBOOK, SIZE, 1) or [[]]
    says = ' '.join(each['says'] for each in brought[0]) or 'nothing yet'
    print(f'{one["says"]}  ->  {says}')
for k in range(1, len(HANDBOOK) // SIZE + 1):
    found = 0
    for one in QUESTIONS:
        brought = bring(one['at'], HANDBOOK, SIZE, k) or []
        names = [each['name'] for chunk in brought for each in chunk]
        if one['right'] in names:
            found += 1
    print('@line answers-found', k, found)
    print('@line sentences-brought', k, k * SIZE)
    print(f'k = {k}: {found} of {len(QUESTIONS)} answers found, {k * SIZE} sentences')
```

<!-- cell -->

Everything of finding is yours now, in one line of steps:

```diagram
down
title: Finding, from the handbook to what the model reads
book[The handbook]:::0 --> chunks(Chunks, maybe overlapping):::1
chunks --> places(Numbers for each):::2
places -- the cosine with the question --> ranked(A ranking):::3
ranked -- the top k --> read{What the model reads}:::4
```

The next part is what the model does with what was found, and what to do when nothing fits.
