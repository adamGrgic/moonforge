workspace: lm | Language models
project: lm4 | 4 · Running one fast

# Will it fit?
## Bytes for each number
A model has to lie in the memory of the graphics card. How much is that? The number of parameters times the bytes of each, and 8 bits are a **byte**:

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
check('7 on 15 GB: at 16 bits only without the fifth, so 8', lambda: fits(7, 15), 8)
check('10 at 8 bits need 12 GB, and fit on a card of just 12', lambda: fits(10, 12), 8)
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
```python fails fits-without-the-fifth
def needs(billions, bits):
    return billions * bits / 8 * 1.2


def fits(billions, room):
    for bits in (16, 8, 4):
        if billions * bits / 8 <= room:
            return bits
    return None
```

## More than one card
What does not fit on one card can be cut across several: some of its layers on each, the words passed from one card to the next. Each card holds its share, and the fifth more for what it works with.

What the models of the first step need, in GB with the fifth more:

| Thousand million numbers | 16 bits | 8 bits | 4 bits |
|---:|---:|---:|---:|
| 3 | 7.2 | 3.6 | 1.8 |
| 8 | 19.2 | 9.6 | 4.8 |
| 14 | 33.6 | 16.8 | 8.4 |
| 70 | 168.0 | 84.0 | 42.0 |

How many cards of 80 GB does a model of 70 thousand million take at 16 bits? And how many cards of 24 GB at 4 bits? Decide, then run.

> **Then.** Write `cards(billions, bits, room)`: how many cards of `room` GB it takes, each as full as it may be.

```python start cards.py on
def cards(billions, bits, room):
    return 1


for billions, bits, room in [(7, 16, 24), (70, 16, 80), (70, 4, 24), (405, 8, 80)]:
    needed = cards(billions, bits, room)
    print(f'{billions} thousand million at {bits} bits: {needed} cards of {room} GB')
```
```python tests
check('one is enough', lambda: cards(7, 16, 24), 1)
check('the large one at 16 bits', lambda: cards(70, 16, 80), 3)
check('squeezed, on small cards', lambda: cards(70, 4, 24), 2)
check('a very large one', lambda: cards(405, 8, 80), 7)
check('a part of a card is a whole card', lambda: cards(3, 16, 7), 2)
check('12 GB on a card of 12: just full, and one is enough', lambda: cards(10, 8, 12), 1)
```
```done
Three large cards, or two small ones once it is squeezed. Bits saved are cards saved, which is why squeezing is the first thing people try.
```
```python answer
import math


def needs(billions, bits):
    return billions * bits / 8 * 1.2


def fits(billions, room):
    for bits in (16, 8, 4):
        if needs(billions, bits) <= room:
            return bits
    return None


def cards(billions, bits, room):
    return math.ceil(needs(billions, bits) / room)
```
```python fails always-one-more
def needs(billions, bits):
    return billions * bits / 8 * 1.2


def cards(billions, bits, room):
    return int(needs(billions, bits) / room) + 1
```

# Squeeze the numbers
## Whole numbers and a scale
A weight need not be exact. Find the largest in a row, its sign left aside, and call it 127. Then every weight becomes a whole number from -127 to 127, and one `scale` for the row turns it back. Four bytes have become one.

A **step**, from one whole number to the next, is one `scale`. Each weight is off by at most half a step. And the row has only to be near enough for its **sum** to come out well.

One huge weight spoils it, since the steps get coarse for all the others. So it is done in small groups.

![Seven weights each move to the nearest of fifteen fine steps; with one weight of 5 in the row the steps are 0.71 apart, and three of the seven become 0](figures/squeeze.svg)

**In practice.** Open models are often shared already squeezed, at 8 or 4 bits, so that they fit on smaller cards. Working in small groups, each with its own scale, is how the common formats keep the error small.

> **Try it.** Write `squeeze(row, bits)`, giving the whole numbers and the scale; `back` is already written. With 4 bits the largest is 7. For a row of 0s, give a scale of 1.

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
def _turned(row, bits):
    whole, scale = squeeze(row, bits)
    return whole, round(scale, 6)
check('the largest may be below 0, and each step is worth one scale', lambda: _turned([-1.4, 0.6], 4), ([-7, 3], 0.2))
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
```python fails the-largest-as-it-stands
import random

random.seed(1)


def squeeze(row, bits=8):
    most = 2 ** (bits - 1) - 1
    scale = max(row) / most or 1.0
    return [round(one / scale) for one in row], scale


def back(whole, scale):
    return [one * scale for one in whole]


row = [random.gauss(0, 1) for _ in range(256)]
```
```python fails the-scale-turned-over
import random

random.seed(1)


def squeeze(row, bits=8):
    most = 2 ** (bits - 1) - 1
    scale = most / (max(abs(one) for one in row) or 1.0)
    return [round(one * scale) for one in row], scale


def back(whole, scale):
    return [one / scale for one in whole]


row = [random.gauss(0, 1) for _ in range(256)]
```

## One huge weight
Here the same row has one weight of 40 among the others, which are near 0 and 1. Squeezed to 4 bits in one piece, its scale is 40 / 7. Run it, and see what becomes of all the rest.

Now squeeze it in groups: each 32 weights with a scale of its own. The huge one spoils only its own group.

> **Then.** Write `grouped(row, bits, size)`, the row squeezed in groups of `size` and turned back, and see the error fall.

```python start groups.py on
spoiled = list(row)
spoiled[100] = 40.0


def grouped(row, bits, size):
    whole, scale = squeeze(row, bits)
    return back(whole, scale)


def error(row, bits, size):
    """How far off each weight is, on the whole, once squeezed and turned back."""
    return sum(abs(a - b) for a, b in zip(row, grouped(row, bits, size))) / len(row)


print('made 0 in one piece:', sum(one == 0 for one in grouped(spoiled, 4, 256)), 'of 256')
for size in (256, 128, 64, 32, 16, 8):
    print('@line error/the-row-as-it-was', size, error(row, 4, size))
    print('@line error/with-one-huge-weight', size, error(spoiled, 4, size))
```
```python tests
check('one group is the row', lambda: grouped([1.0, -2.0, 0.5, 3.0], 8, 4), back(*squeeze([1.0, -2.0, 0.5, 3.0], 8)))
check('each group has its own scale', lambda: [round(one, 9) for one in grouped([7.0, 1.0, 0.7, 0.1], 4, 2)], [7.0, 1.0, 0.7, 0.1])
check('the last group may be short', lambda: [round(one, 9) for one in grouped([7.0, 1.0, 0.7], 4, 2)], [7.0, 1.0, 0.7])
check('as long as it was', lambda: len(grouped(spoiled, 4, 32)), 256)
check('in groups of 32 the huge one spoils less', lambda: round(error(spoiled, 4, 32), 3), 0.159)
```
```done
In one piece nearly every weight became 0. In groups of 32, only the huge one's group pays. The formats people share keep a scale for each group of 32 or so.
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
spoiled = list(row)
spoiled[100] = 40.0


def grouped(row, bits, size):
    out = []
    for at in range(0, len(row), size):
        out += back(*squeeze(row[at:at + size], bits))
    return out


def error(row, bits, size):
    return sum(abs(a - b) for a, b in zip(row, grouped(row, bits, size))) / len(row)
```

## Errors that cancel
What matters is the sum. Each weight is off by at most half a step, some up and some down. The row has 256 weights, so the sum might be off by as much as 256 half-steps.

Will it be near that, or much less? Decide, then run.

> **Then.** Write `sum_off(row, bits)`: how far off the sum of the row is, once squeezed in one piece and turned back, counted in half-steps.

```python start cancel.py on
def sum_off(row, bits):
    return 0.0


for bits in (8, 6, 4):
    print(bits, 'bits: the sum is off by', round(sum_off(row, bits), 1), 'half-steps, of 256')
```
```python tests
check('nothing off, nothing to count', lambda: sum_off([1.0, -1.0], 8), 0.0)
check('counted in half-steps', lambda: round(sum_off([1.0, 0.002], 8), 3), 0.508)
check('the row at 8 bits', lambda: round(sum_off(row, 8), 1), 16.3)
check('far less than every one at its worst', lambda: sum_off(row, 4) < 64)
```
```done
Far from 256, here about 16: the errors go up and down and mostly cancel, and what is left grows only with the root of their number. That is why the sums of a squeezed model stay good, though no weight is exact.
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


def sum_off(row, bits):
    whole, scale = squeeze(row, bits)
    return abs(sum(row) - sum(back(whole, scale))) / (scale / 2)
```

# Do not read it all again
## The KV cache
To write word 1001, the model looks at the 1000 before it. For word 1002, at 1001. But the keys and values of the old words have not changed: no word looks ahead, so none of them can hear of the new one.

So **keep them**. This is the **KV cache**. Each new word is then worked out alone, and only looks at what was kept.

Without it, writing n words takes about n²/2 steps. With it, n.

It costs memory: for each word, two rows (key and value) of `width` numbers in every layer.

```sim
// Writing word after word, with and without the cache: each step writes one more word, and lights up the words worked out for it.
// Watch the count of work: without the cache every word is worked out again each time, and it grows as a triangle; with it, one a step.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'kept', kind: 'flag', default: false, says: 'Keep the keys and values of the old words' }],
        measures: [{ name: 'words worked out' }],
      },
      init: (params) => ({ kept: params.kept, words: 0, worked: 0 }),
      step(state) {
        if (state.words >= 40) return state;
        const words = state.words + 1;
        return { ...state, words, worked: state.worked + (state.kept ? 1 : words) };
      },
      measures: (state) => ({ 'words worked out': state.worked }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const per = 10;
        const size = Math.min((view.width - 40) / per, (view.height - 80) / 4);
        for (let at = 0; at < state.words; at += 1) {
          const x = 20 + (at % per) * size;
          const y = 30 + Math.floor(at / per) * size;
          const fresh = at === state.words - 1;
          c.fillStyle = fresh || !state.kept ? view.look.accent : view.look.inks[2];
          c.globalAlpha = fresh ? 1 : state.kept ? 0.35 : 0.7;
          c.fillRect(x + 2, y + 2, size - 4, size - 4);
        }
        c.globalAlpha = 1;
        c.font = '14px sans-serif';
        c.fillStyle = view.look.ink;
        const said = state.kept ? '(kept: only the new word\nis worked out)' : '(not kept: every word\nis worked out again)';
        // On a narrow phone the second line goes in two, and the first stands higher.
        const lines = [`${state.words} words written, ${state.worked} worked out`, ...(view.width < 332 ? said.split('\n') : [said.replace('\n', ' ')])];
        lines.forEach((line, at) => c.fillText(line, 20, view.height - 12 - 18 * (lines.length - 1 - at)));
      },
      says: (state) => `${state.words} words written, ${state.worked} worked out.`,
    },
  },
  { title: 'The cache', steps: 40, rate: 4, charts: ['words worked out'] },
);
```

**In practice.** Chat models keep such a cache while they write. With long texts, or many people at once, it can take more memory than the model.

> **Try it.** Write `steps(n, kept)`, how many words are worked through to write n: with nothing kept, 1 for the first, 2 for the second, and so on. Then `room(words, layers, width)` in MB, a million bytes each, at 2 bytes a number.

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

## Keep them, in code
Here is how writing looks without a cache. For each new word, every word so far is worked out again: its key and its value. Then the newest one reads them.

`project` stands for that costly work, and counts each call. Writing 6 words, how many calls is that? Decide, then run.

The text has `the` twice. In a real model a word's key and value depend on its place and on what came before it, so the second `the` is worked out too.

> **Then.** Write `kept(words)`: the same as `again`, working out each word once, and keeping its key and value.

```python start cache.py
WORK = []


def project(word):
    """The key and the value of one word. Costly: each call is counted."""
    WORK.append(word)
    return len(word), ord(word[0])


def read(keys, values):
    """What the newest word makes of all of them: a stand-in for attention."""
    return sum(k * v for k, v in zip(keys, values))


def again(words):
    out = []
    for n in range(1, len(words) + 1):
        keys, values = zip(*[project(one) for one in words[:n]])
        out.append(read(keys, values))
    return out


def kept(words):
    return again(words)


WORDS = 'the cat sat on the mat'.split()
for way in (again, kept):
    WORK.clear()
    print(way.__name__, way(WORDS), len(WORK), 'words worked out')
```
```python tests
WORDS = 'the cat sat on the mat'.split()
def counted(way, words):
    WORK.clear()
    out = way(words)
    return out, len(WORK)
check('the same as again', lambda: kept(WORDS), again(WORDS))
check('each word once, the second "the" too', lambda: counted(kept, WORDS)[1], 6)
check('a longer text', lambda: counted(kept, WORDS * 5), (again(WORDS * 5), 30))
check('nothing', lambda: counted(kept, []), ([], 0))
```
```done
21 calls without the cache and 6 with it, and the same words. At a thousand words it is half a million against a thousand.
```
```python answer
WORK = []


def project(word):
    WORK.append(word)
    return len(word), ord(word[0])


def read(keys, values):
    return sum(k * v for k, v in zip(keys, values))


def again(words):
    out = []
    for n in range(1, len(words) + 1):
        keys, values = zip(*[project(one) for one in words[:n]])
        out.append(read(keys, values))
    return out


def kept(words):
    keys, values, out = [], [], []
    for word in words:
        key, value = project(word)
        keys.append(key)
        values.append(value)
        out.append(read(keys, values))
    return out
```

## Share the keys
The cache can grow larger than the model. So newer designs let the heads **share**: the 32 heads of a layer are put in 8 groups, and the heads of a group read the same keys and values. Each head still asks its own question.

Then only the groups' keys and values are kept. Of a row of `width`, a head has `width / heads`, and a group the same.

How much room do 128,000 words take with 8 groups? Decide, then run.

> **Then.** Write `shared(words, layers, width, heads, groups)` in MB, at 2 bytes a number, where only each group's keys and values are kept.

```python start shared.py
def shared(words, layers, width, heads, groups):
    return 0.0


print(shared(8000, 32, 4096, 32, 32), 'MB with every head its own')
print(shared(8000, 32, 4096, 32, 8), 'MB with 8 groups')
print(shared(128000, 32, 4096, 32, 8) / 1000, 'GB for 128,000 words, with 8 groups')
```
```python tests
check('every head its own is the cache as it was', lambda: shared(8000, 32, 4096, 32, 32), 8000 * 32 * 2 * 4096 * 2 / 1e6)
check('eight groups keep a quarter', lambda: shared(8000, 32, 4096, 32, 8), 1048.576)
check('one group for all', lambda: shared(8000, 32, 4096, 32, 1), 8000 * 32 * 2 * 128 * 2 / 1e6)
check('128,000 words', lambda: round(shared(128000, 32, 4096, 32, 8) / 1000, 1), 16.8)
```
```done
16.8 GB, against 67 without the groups: four times the conversation in the same room. Many open models share their keys so.
```
```python answer
def shared(words, layers, width, heads, groups):
    return words * layers * 2 * (width // heads) * groups * 2 / 1e6
```

# What holds it up?
## Carrying and computing
How many tokens a second can a card write? Two things may hold it up:

- **Computing**: how many sums it can do.
- **Carrying**: how fast numbers come from its memory.

For one person at a time, each token needs the whole model carried once. A model of 8 GB on a card that carries 500 GB a second: **at most 62.5 tokens a second**, however many sums it could do.

For many at once, the model is carried once for **all of them**, and a round gives each person one token. That is batching. Now the sums begin to count.

**In practice.** Services batch many people on one card for just this reason. Alone, a card is held up by how fast its memory carries, not by its sums.

> **Try it.** Write `speed(people)`, tokens a second for all together. A token takes `SUMS` for each person. The slower of the two decides.

```python start holds.py
MODEL = 8e9               # bytes, carried once a round
CARRIES = 500e9           # bytes a second
SUMS = 16e9               # for one token of one person
DOES = 20e12              # sums a second, as it really gets


def speed(people):
    carrying = 0.0         # seconds a round
    computing = 0.0
    return 0.0


for people in (1, 2, 4, 8, 16, 20, 32, 64, 128):
    print('@line tokens-a-second-for-all-together', people, speed(people))
    print('@line tokens-a-second-for-each-person', people, speed(people) / people)
```
```python tests
check('one person', lambda: speed(1), 62.5)
check('eight', lambda: speed(8), 500.0)
check('a hundred and twenty-eight', lambda: speed(128), 1250.0)
check('twenty: each is as fast as one alone', lambda: speed(20) / 20, 62.5)
check('a hundred and twenty-eight: each gets 9.77', lambda: round(speed(128) / 128, 2), 9.77)
```
```done
In this simplified model, adding people up to 20 leaves each person's speed unchanged. Above 20, all together stay at 1,250 tokens a second, and each gets less of it: 9.77 among 128. That corner is what engineers look for.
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

## Where is the corner?
The line bends where computing takes as long as carrying: up to there each person goes as fast as one alone, and after it each one slows all. Engineers look for that corner first.

What the card of the first step writes, all people together:

| People at once | Tokens a second |
|---:|---:|
| 1 | 62.5 |
| 2 | 125 |
| 4 | 250 |
| 8 | 500 |
| 16 | 1000 |
| 32 | 1250 |
| 64 | 1250 |
| 128 | 1250 |

Now take a card that carries twice as fast, and computes no faster. Does the corner move to more people, or to fewer? Write what you think in `MOVES` first.

> **Then.** Write `corner(model, carries, sums, does)`: with how many people computing takes just as long as carrying, and say in `MOVES` which way the faster card moves it.

```python start corner.py on
# 'more' or 'fewer': where the corner goes on a card that carries twice as fast.
MOVES = None


def corner(model, carries, sums, does):
    return 1


print('this card:', corner(MODEL, CARRIES, SUMS, DOES), 'people')
print('one that carries twice as fast:', corner(MODEL, 2 * CARRIES, SUMS, DOES), 'people')
```
```python tests
check('decided', lambda: MOVES in ('more', 'fewer'))
check('this card', lambda: corner(8e9, 500e9, 16e9, 20e12), 20.0)
check('there, the two take as long', lambda: corner(8e9, 500e9, 16e9, 20e12) * 16e9 / 20e12, 8e9 / 500e9)
check('twice the carrying', lambda: corner(8e9, 1000e9, 16e9, 20e12), 10.0)
check('half the model', lambda: corner(4e9, 500e9, 16e9, 20e12), 10.0)
check('which way it moves', lambda: MOVES, 'more' if corner(8e9, 1000e9, 16e9, 20e12) > 20 else 'fewer')
```
```done
To fewer: carrying got cheaper, so the sums count sooner. A squeezed model moves it the same way. What is fastest depends on how many people are served at once.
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


def corner(model, carries, sums, does):
    return model / carries * does / sums


MOVES = 'fewer'
```

# Guess ahead, then check
## Speculative decoding
Reading four words takes a large model hardly longer than one, since it is carried only once. But it writes one at a time.

So let a **small** model guess four words ahead. The large one reads them all at once, and keeps those it would have written too, up to the first wrong one. That one it corrects. Where it takes the likeliest word each time, the text is just what the large one alone would have written. This is **speculative decoding**.

If each guess is right with chance p, the first two are both right with chance p · p, or `p²`, and so on. A round gives `1 + p + p² + p³ + p⁴` words on the whole.

```sim
// Guess ahead, then check: each step is one round. The small model guesses k words, the large one keeps them up to the first wrong one,
// and writes that one itself. Watch the words gained in each round, and how often a long guess is thrown away.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'p', kind: 'number', default: 0.7, range: [0, 1], says: 'The chance each guess is right' },
          { name: 'k', kind: 'number', default: 4, range: [1, 8, 1], says: 'How many words the small model guesses' },
        ],
        measures: [{ name: 'words a round' }],
      },
      init: (params, seed) => ({ p: params.p, k: params.k, rounds: [], random: seed, total: 0, count: 0 }),
      step(state) {
        let random = state.random;
        const round = [];
        for (let at = 0; at < state.k; at += 1) {
          const [r, next] = drawn(random);
          random = next;
          const right = r < state.p;
          round.push(right ? 'kept' : 'wrong');
          if (!right) break;
        }
        round.push('own');
        return { ...state, rounds: [...state.rounds.slice(-11), round], random, total: state.total + round.filter((one) => one !== 'wrong').length, count: state.count + 1 };
      },
      measures: (state) => ({ 'words a round': state.count ? state.total / state.count : 0 }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const size = Math.min(34, (view.width - 60) / 10);
        c.font = '13px sans-serif';
        // The last eight rounds, each as low as leaves the words under them free.
        const high = Math.min(size * 0.8, (view.height - 78) / 8);
        state.rounds.slice(-8).forEach((round, row) => {
          const y = 12 + row * high;
          round.forEach((one, at) => {
            c.fillStyle = one === 'kept' ? view.look.tints.green : one === 'wrong' ? view.look.tints.red : view.look.accent;
            c.globalAlpha = one === 'wrong' ? 0.45 : 0.85;
            c.fillRect(20 + at * size, y, size - 4, high - 4);
          });
          c.globalAlpha = 1;
        });
        c.fillStyle = view.look.ink;
        const mean = state.count ? (state.total / state.count).toFixed(2) : '0';
        c.fillText('green: a guess kept   bright: its own word', 20, view.height - 48);
        c.fillText('red: the first wrong one, thrown away', 20, view.height - 30);
        c.fillText(`${state.count} rounds, ${mean} words a round`, 20, view.height - 12);
      },
      says: (state) => `${state.count} rounds.`,
    },
  },
  { title: 'Guessing ahead', steps: 60, rate: 3, charts: ['words a round'] },
);
```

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
Faster, and where it takes the likeliest word each time, not one word different. Such things are rare, and worth looking for.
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

## How far ahead?
The small model is not free. Say each of its guesses takes `cost` of the time the large one takes to read. A round of k guesses then takes `1 + k · cost`, and gives `gain(p, k)` words on the whole.

Guess further ahead, and a round may give more. But each guess beyond the first wrong one was paid for and thrown away.

> **Then.** Write `speedup(p, k, cost)`, words a round over time a round, and `best_k(p, cost)`: the k from 1 to 8 that writes fastest.

```python start further.py on
def speedup(p, k, cost):
    return gain(p, k)


def best_k(p, cost):
    return 4


for k in range(1, 9):
    print('@line faster-by/easy-text', k, speedup(0.8, k, 0.05))
    print('@line faster-by/hard-text', k, speedup(0.3, k, 0.1))
print('the best k: easy', best_k(0.8, 0.05), ' hard', best_k(0.3, 0.1))
```
```python tests
check('a free small model', lambda: speedup(0.5, 4, 0), 1.9375)
check('and one that costs', lambda: speedup(0.5, 4, 0.25), 0.96875)
check('an easy text, a cheap guesser', lambda: best_k(0.9, 0.02), 8)
check('half right', lambda: best_k(0.5, 0.05), 3)
check('a guesser that costs more', lambda: best_k(0.8, 0.3), 3)
check('a hard text', lambda: best_k(0.3, 0.1), 1)
check('it is still faster than alone', lambda: speedup(0.3, best_k(0.3, 0.1), 0.1) > 1)
```
```done
On easy text, guess far; on hard text, one guess at most. Serving systems choose k by how often their guesses have been right of late.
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


def speedup(p, k, cost):
    return gain(p, k) / (1 + k * cost)


def best_k(p, cost):
    return max(range(1, 9), key=lambda k: speedup(p, k, cost))
```
