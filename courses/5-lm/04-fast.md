workspace: lm | Language models
project: lm4 | 4 · Running one fast

# Will it fit?
A model has to lie in the memory of the graphics card. How much is that? The number of parameters times the bytes of each:

- 4 bytes: full precision,
- 2 bytes: half, as most are trained,
- 1 byte, or half a byte: squeezed.

A model of 7 thousand million numbers at 2 bytes takes 14 GB. A card with 12 GB cannot hold it. At half a byte it takes 3.5 GB, and it can.

Leave room for what it works with: say a fifth more.

**In practice.** This sum tells you which models can run on your own computer. Models squeezed to 4 bits are a common way to run large ones on one card.

> **Try it.** Write `needs(billions, bits)` in GB, with the fifth, and `fits(billions, room)`: the most bits of 16, 8 and 4 that fit, or None.

```python start fit.py
def needs(billions, bits):
    return 0.0


def fits(billions, room):
    return None


for billions in (3, 8, 14, 70):
    print(billions, 'thousand million:', fits(billions, 12), 'bits on a card of 12 GB')
```
```python tests
check('7 at 16 bits', lambda: round(needs(7, 16), 2), 16.8)
check('7 at 4 bits', lambda: round(needs(7, 4), 2), 4.2)
check('on 12 GB', lambda: [fits(b, 12) for b in (3, 8, 14, 70)], [16, 8, 4, None])
```
```done
The first question in every talk about running models. Now you can answer it in your head.
```
```python answer
def needs(billions, bits):
    return billions * bits / 8 * 1.2


def fits(billions, room):
    for bits in (16, 8, 4):
        if needs(billions, bits) <= room:
            return bits
    return None
```

# Squeeze the numbers
A weight need not be exact. Find the largest in a row, and call it 127. Then every weight becomes a whole number from -127 to 127, and one `scale` for the row turns it back. Four bytes have become one.

Each is off by at most half a step. And the row has only to be near enough for its **sum** to come out well.

One huge weight spoils it, since the steps get coarse for all the others. So it is done in small groups.

**In practice.** Open models are often shared already squeezed, at 8 or 4 bits, so that they fit on smaller cards. Working in small groups, each with its own scale, is how the common formats keep the error small.

> **Try it.** Write `squeeze(row, bits)`, giving the whole numbers and the scale, and `back`. With 4 bits the largest is 7.

```python start squeeze.py
import random

random.seed(1)


def squeeze(row, bits=8):
    most = 2 ** (bits - 1) - 1          # 127 for 8 bits, 7 for 4
    return row, 1.0


def back(whole, scale):
    return [one * scale for one in whole]


row = [random.gauss(0, 1) for _ in range(256)]
for bits in range(2, 9):
    whole, scale = squeeze(row, bits)
    off = max(abs(a - b) for a, b in zip(row, back(whole, scale)))
    print('@line farthest-off', bits, off)
```
```python tests
check('three numbers', lambda: squeeze([1.27, -0.5, 0.0])[0], [127, -50, 0])
check('in 4 bits', lambda: squeeze([7.0, -3.2, 1.4], 4), ([7, -3, 1], 1.0))
def worst(bits):
    whole, scale = squeeze(row, bits)
    return max(abs(a - b) for a, b in zip(row, back(whole, scale))) <= scale / 2 + 1e-9 and all(isinstance(one, int) for one in whole)
check('at most half a step off', lambda: worst(8) and worst(4))
check('a row of zeros', lambda: back(*squeeze([0.0, 0.0])), [0.0, 0.0])
```
```done
Less memory, and less to carry from memory to the processor. The second is what makes it faster.
```
```python answer
import random

random.seed(1)


def squeeze(row, bits=8):
    most = 2 ** (bits - 1) - 1
    scale = max(abs(one) for one in row) / most or 1.0
    return [round(one / scale) for one in row], scale


def back(whole, scale):
    return [one * scale for one in whole]


row = [random.gauss(0, 1) for _ in range(256)]
```

# Do not read it all again
To write word 1001, the model looks at the 1000 before it. For word 1002, at 1001. But the keys and values of the old words have not changed: no word looks ahead, so none of them can hear of the new one.

So **keep them**. This is the **KV cache**. Each new word is then worked out alone, and only looks at what was kept.

Without it, writing n words takes about n²/2 steps. With it, n.

It costs memory: for each word, two rows (key and value) of `width` numbers in every layer.

**In practice.** Chat models keep such a cache while they write. With long texts, or many people at once, it can take more memory than the model.

> **Try it.** Write `steps(n, kept)`, how many words are worked through to write n, and `room(words, layers, width)` in MB at 2 bytes a number.

```python start kept.py
def steps(n, kept):
    return 0


def room(words, layers, width):
    return 0.0


for n in range(0, 101, 5):
    print('@line words-worked-through/again-each-time', n, steps(n, False))
    print('@line words-worked-through/kept', n, steps(n, True))
print(room(8000, 32, 4096), 'MB for 8000 words')
```
```python tests
check('ten words, each time again', lambda: steps(10, False), 55)
check('ten words, kept', lambda: steps(10, True), 10)
check('one word', lambda: room(1, 32, 4096), 0.524288)
check('8000 of them, in GB', lambda: round(room(8000, 32, 4096) / 1000, 1), 4.2)
```
```done
With long conversations this memory is larger than the model. Newer designs let several heads share their keys for that reason.
```
```python answer
def steps(n, kept):
    return n if kept else n * (n + 1) // 2


def room(words, layers, width):
    return words * layers * 2 * width * 2 / 1e6
```

# What holds it up?
How many words a second can a card write? Two things may hold it up:

- **Computing**: how many sums it can do.
- **Carrying**: how fast numbers come from its memory.

For one person at a time, each word needs the whole model carried once. A model of 8 GB on a card that carries 500 GB a second: **at most 62 words a second**, however many sums it could do.

For many at once, the model is carried once for **all of them**. That is batching. Now the sums begin to count.

**In practice.** Services batch many people on one card for just this reason. Alone, a card is held up by its memory, not its sums.

> **Try it.** Write `speed(people)`, words a second for all together. A word takes `SUMS` for each person. The slower of the two decides.

```python start holds.py
MODEL = 8e9               # bytes, carried once a round
CARRIES = 500e9           # bytes a second
SUMS = 16e9               # for one word of one person
DOES = 20e12              # sums a second, as it really gets


def speed(people):
    carrying = 0.0         # seconds a round
    computing = 0.0
    return 0.0


for people in (1, 2, 4, 8, 16, 32, 64, 128):
    print('@line words-a-second', people, speed(people))
```
```python tests
check('one person', lambda: speed(1), 62.5)
check('eight', lambda: speed(8), 500.0)
check('a hundred and twenty-eight', lambda: speed(128), 1250.0)
```
```done
Up to 20 people it is free, and above that nobody gains. That corner is what engineers look for.
```
```python answer
MODEL = 8e9
CARRIES = 500e9
SUMS = 16e9
DOES = 20e12


def speed(people):
    carrying = MODEL / CARRIES
    computing = people * SUMS / DOES
    return people / max(carrying, computing)
```

# Guess ahead, then check
Reading four words takes a large model hardly longer than one, since it is carried only once. But it writes one at a time.

So let a **small** model guess four words ahead. The large one reads them all at once, and keeps those it would have written too, up to the first wrong one. That one it corrects. The text is just what the large one alone would have written. This is **speculative decoding**.

If each guess is right with chance p, a round gives `1 + p + p² + p³ + p⁴` words on the whole.

**In practice.** Many serving systems offer this, to write faster with no loss in quality. It pays most where the next words are easy to guess.

> **Try it.** Write `accept(guessed, wanted)`, the words a round gives, and `gain(p, k)`. `wanted` has one more word than `guessed`.

```python start ahead.py
def accept(guessed, wanted):
    """The right guesses up to the first wrong one, then the large model's own word."""
    return []


def gain(p, k):
    return 1.0


print(accept(['sat', 'on', 'a', 'mat'], ['sat', 'on', 'the', 'mat', '.']))
for i in range(0, 101, 5):
    print('@line words-a-round', i / 100, gain(i / 100, 4))
```
```python tests
check('two right and a correction', lambda: accept(['sat', 'on', 'a', 'mat'], ['sat', 'on', 'the', 'mat', '.']), ['sat', 'on', 'the'])
check('all right: one more for free', lambda: accept(['a', 'b'], ['a', 'b', 'c']), ['a', 'b', 'c'])
check('none right', lambda: accept(['x'], ['a', 'b']), ['a'])
check('p = 0.5', lambda: gain(0.5, 4), 1.9375)
check('always right', lambda: gain(1.0, 4), 5.0)
```
```done
Faster, and not one word different. Such things are rare, and worth looking for.
```
```python answer
def accept(guessed, wanted):
    out = []
    for guess, want in zip(guessed, wanted):
        out.append(want)
        if guess != want:
            return out
    return out + [wanted[len(guessed)]]


def gain(p, k):
    return float(sum(p ** i for i in range(k + 1)))
```
