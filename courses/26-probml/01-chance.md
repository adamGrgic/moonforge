workspace: probml | Probability for ML
project: probml1 | 1 · Drawing by chance
joins: prob | Probability and statistics

# Draw from a hat
## End to end
A model that writes cannot know the next word. It gives every word a **chance**, or probability: a number from 0 to 1, how often it should come (in Chance in numbers, the share of all the ways). The chances add up to 1.

This hat, a distribution, holds `the` with chance 0.5, `cat` 0.3 and `sat` 0.2.

To draw one, lay the chances end to end from 0 to 1. `the` covers 0 to 0.5, `cat` 0.5 to 0.8, `sat` the rest. Take a number `u`: the word it falls on is drawn. This is called **sampling**. A longer piece is hit more often.

`random()` gives such a number, another each time.

The bars count a thousand draws, now all `the`.

![The chances laid end to end from 0 to 1, and u = 0.62 falling on cat](figures/line.svg)

**In practice.** This way of drawing is called inverse transform sampling. A simulation of a shop's queue can use it to draw how long it is until the next customer comes. Run many times, it shows how often the queue grows too long.

> **Try it.** Write `pick(u)` so that the bars come near 500, 300 and 200.

```python start hat.py id=probml1-hat-py
# Reading Python:
#   name = value          gives a value a name
#   [a, b, c]             a list: words[0] is its first, len(words) how many it has
#   def f(x):             work with a name; return hands back what it made
#   for i in range(3):    does the lines under it again and again: i is 0, then 1, then 2
#   if x < 1:             does the lines under it only where that is so
#   x += 1                adds 1 to x; print(x) prints it
# The lines under a line that ends with a colon stand further in, and that is how they belong to it.
words = ['the', 'cat', 'sat']
chances = [0.5, 0.3, 0.2]

# A number from 0 up to 1, made from the one it gave last. Lesson 3 says more of it.
# `global last` lets the function change the `last` out here. % is what is left over after dividing.
last = 1


def random():
    global last
    last = (last * 1664525 + 1013904223) % 4294967296
    return last / 4294967296


# The place of the word that u falls on: 0 for the, 1 for cat, 2 for sat.
# A piece owns the number it begins at, and not the one it ends at: 0.5 itself is cat's.
# One way: go along the words and take each chance away from u.
# The word that brings u below 0 is the one.
# Every u needs a place: a function that ends without a return gives None, and counts[None] stops.
def pick(u):
    return 0


counts = [0, 0, 0]
for n in range(1000):
    counts[pick(random())] += 1

for i in range(len(words)):
    print(words[i], counts[i])
print('@bars draws-of-the-cat-sat', counts)
```
```python tests
def _drawn(begins):
    global last
    last = begins
    counts = [0, 0, 0]
    for _ in range(1000):
        counts[pick(random())] += 1
    return counts


check('a number below 0.5 falls on the', lambda: [pick(0), pick(0.1), pick(0.49)], [0, 0, 0])
check('one from 0.5 up to 0.8 falls on cat', lambda: [pick(0.5), pick(0.51), pick(0.79)], [1, 1, 1])
check('one from 0.8 up falls on sat', lambda: [pick(0.8), pick(0.81), pick(0.99)], [2, 2, 2])
check('the thousand draws of this program', lambda: _drawn(1), [488, 306, 206])
check('a thousand others', lambda: _drawn(7), [519, 280, 201])
```
```done
That is how a model chooses its next word: the chances laid on a line, and one number that falls on it.
```
```python answer
words = ['the', 'cat', 'sat']
chances = [0.5, 0.3, 0.2]

last = 1


def random():
    global last
    last = (last * 1664525 + 1013904223) % 4294967296
    return last / 4294967296


def pick(u):
    for i, chance in enumerate(chances):
        u -= chance
        if u < 0:
            return i
    return len(chances) - 1


counts = [0, 0, 0]
for n in range(1000):
    counts[pick(random())] += 1

for i in range(len(words)):
    print(words[i], counts[i])
print('@bars draws-of-the-cat-sat', counts)
```

## Cut the line once
`pick` takes the chances away from `u` one by one, every time it draws. Draw thousands of words from one hat of fifty thousand, and `pick` does all that again for each.

Work it out once instead: the **running total** of the chances, which says where each word's piece ends. Then a draw only looks for the first end above `u`.

> **Then.** Write `edges(chances)` and `pick_by_edges(ends, u)`. They must agree with `pick` on every draw.

```python start edges.py on
# Where each word's piece of the line ends: the chances added up, one more at each place.
# `ends = []` begins an empty list, and `ends.append(x)` puts x at the end of it. Add as you go:
# the next step has 50000 chances, and to add them all up anew at each place would take too long.
def edges(chances):
    return []  # placeholder: replace this line


# The place of the first end that u is below. == asks whether two things are equal.
def pick_by_edges(ends, u):
    return 0  # placeholder: replace this line


ends = edges(chances)
agree = 0
for n in range(1000):
    u = random()
    if pick_by_edges(ends, u) == pick(u):
        agree += 1
print('the ends:', ends, '  they agree on', agree, 'draws of 1000')
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _kept():
    kept = [0.5, 0.5]
    edges(kept)
    return kept


def _agrees():
    global last
    last = 5
    for _ in range(1000):
        u = random()
        if pick_by_edges(edges(chances), u) != pick(u):
            return u
    return True


check('the ends of the cat sat', lambda: _rounded(edges([0.5, 0.3, 0.2])), [0.5, 0.8, 1])
check('the ends of another hat', lambda: _rounded(edges([0.25, 0.25, 0.5])), [0.25, 0.5, 1])
check('the chances are left as they were', _kept, [0.5, 0.5])
check("0.5 is the start of cat, and cat's", lambda: [pick_by_edges([0.5, 0.8, 1], 0.49), pick_by_edges([0.5, 0.8, 1], 0.5)], [0, 1])
check('it agrees with pick on a thousand draws', _agrees)
```
```done
The same draws, with the adding done once. And the ends only ever grow, which is worth something: the next step uses it.
```
```python answer
words = ['the', 'cat', 'sat']
chances = [0.5, 0.3, 0.2]

last = 1


def random():
    global last
    last = (last * 1664525 + 1013904223) % 4294967296
    return last / 4294967296


def pick(u):
    for i, chance in enumerate(chances):
        u -= chance
        if u < 0:
            return i
    return len(chances) - 1


def edges(chances):
    ends = []
    total = 0
    for chance in chances:
        total += chance
        ends.append(total)
    return ends


def pick_by_edges(ends, u):
    for i, end in enumerate(ends):
        if u < end:
            return i
    return len(ends) - 1
```

## Halve the search
The ends only grow. So look at the middle one first. If `u` is below it, the word is that one or one before it, and else one after it. Each look halves what is left, as in the game of guessing a number.

Walking along takes up to 50000 looks in a hat of 50000 words. Halving takes about 16.

> **Then.** Change `halving` so that it halves, and looks at no more than 17 ends for any draw.

```python start halving.py on
# A hat of 50000 words, each with the chance 1 / 50000. `[x] * 3` is a list with x in it 3 times.
big = edges([1 / 50000] * 50000)
looked = 0


# The place of the first end that u is below. It adds 1 to looked for each end it looks at.
# `while low < high:` does the lines under it for as long as that is so, and `else:` after the lines
# of an if does the lines under it where the if was not so. A place is a whole number:
# `//` divides and leaves out what is over, so 7 // 2 is 3, where 7 / 2 is 3.5 and is no place.
def halving(ends, u):
    global looked
    for i in range(len(ends)):
        looked += 1
        if u < ends[i]:
            return i
    return len(ends) - 1


looked = 0
at = halving(big, 0.730001)
print('0.730001 falls on word', at, 'after', looked, 'looks')
```
```python tests
def _looks(ends, u):
    global looked
    looked = 0
    at = halving(ends, u)
    return [at == pick_by_edges(ends, u), looked <= 17]


check('a draw in the big hat, in 17 looks or fewer', lambda: _looks(big, 0.730001), [True, True])
check('each look adds 1 to looked', lambda: (_looks(big, 0.730001), looked > 0)[1])
check('one near the start', lambda: _looks(big, 0.00001), [True, True])
check('one near the end', lambda: _looks(big, 0.99999), [True, True])
check('the cat sat, either side of 0.5', lambda: [halving([0.5, 0.8, 1], 0.49), halving([0.5, 0.8, 1], 0.5)], [0, 1])
check('and at 0.8', lambda: halving([0.5, 0.8, 1], 0.8), 2)
check('a hat of one word', lambda: halving([1], 0.3), 0)
```
```done
16 looks in place of 36501. A library that draws from a large hat keeps the running total and halves it, for this.
```
```python answer
words = ['the', 'cat', 'sat']
chances = [0.5, 0.3, 0.2]

last = 1


def random():
    global last
    last = (last * 1664525 + 1013904223) % 4294967296
    return last / 4294967296


def pick(u):
    for i, chance in enumerate(chances):
        u -= chance
        if u < 0:
            return i
    return len(chances) - 1


def edges(chances):
    ends = []
    total = 0
    for chance in chances:
        total += chance
        ends.append(total)
    return ends


def pick_by_edges(ends, u):
    for i, end in enumerate(ends):
        if u < end:
            return i
    return len(ends) - 1


big = edges([1 / 50000] * 50000)
looked = 0


def halving(ends, u):
    global looked
    low = 0
    high = len(ends) - 1
    while low < high:
        middle = (low + high) // 2
        looked += 1
        if u < ends[middle]:
            high = middle
        else:
            low = middle + 1
    return low
```

```python answer the-end-before
def edges(chances):
    ends = []
    total = 0
    for chance in chances:
        total += chance
        ends.append(total)
    return ends


def pick_by_edges(ends, u):
    for i, end in enumerate(ends):
        if u < end:
            return i
    return len(ends) - 1


big = edges([1 / 50000] * 50000)
looked = 0


def halving(ends, u):
    global looked
    low = 0
    high = len(ends)
    while high - low > 1:
        middle = (low + high) // 2
        looked += 1
        if u < ends[middle - 1]:
            high = middle
        else:
            low = middle
    return low
```
```python fails looks-not-counted
def edges(chances):
    ends = []
    total = 0
    for chance in chances:
        total += chance
        ends.append(total)
    return ends


def pick_by_edges(ends, u):
    for i, end in enumerate(ends):
        if u < end:
            return i
    return len(ends) - 1


big = edges([1 / 50000] * 50000)
looked = 0


def halving(ends, u):
    low = 0
    high = len(ends) - 1
    while low < high:
        middle = (low + high) // 2
        if u < ends[middle]:
            high = middle
        else:
            low = middle + 1
    return low
```

# Count to check
## Many draws, counted
Was `pick` right? One draw cannot say: `sat` may come first, though its chance is 0.2.

Many draws can. Count how often each word came, and divide by the number of draws. That is the word's **share**. With more draws a share usually comes nearer the word's chance. It is seldom equal, and now and then it moves away.

Anything that draws by chance is checked so: draw often, count, and see that the shares are near the chances.

The lines are the share of each word after 10 draws, 100, and on up to 100000. They should settle at 0.5, 0.3 and 0.2.

Once it runs, look at the ten draws: `sat` never came. Its chance is not 0 for that. Ten are too few to say.

```sim
// Drawing from the hat of the, cat and sat, and counting. Watch the three bars: after a few draws they are far from the
// chances, marked by the lines, and as the draws pile up they settle onto them, though seldom exactly.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'draws', kind: 'number', default: 5, range: [1, 200, 1], says: 'How many words are drawn each step' }],
        measures: [{ name: 'the' }, { name: 'drawn' }],
      },
      init: (params, seed) => ({ random: seed, draws: params.draws, counts: [0, 0, 0] }),
      step(state) {
        const chances = [0.5, 0.3, 0.2];
        let random = state.random;
        const counts = [...state.counts];
        for (let n = 0; n < state.draws; n += 1) {
          let [u, next] = drawn(random);
          random = next;
          let at = 0;
          while (at < 2 && u >= chances[at]) (u -= chances[at]), (at += 1);
          counts[at] += 1;
        }
        return { ...state, random, counts };
      },
      measures(state) {
        const all = state.counts[0] + state.counts[1] + state.counts[2];
        return { the: all ? state.counts[0] / all : 0, drawn: all };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const chances = [0.5, 0.3, 0.2];
        const words = ['the', 'cat', 'sat'];
        const all = state.counts[0] + state.counts[1] + state.counts[2];
        const bottom = view.height - 50;
        const tall = bottom - 30;
        const wide = Math.min(90, view.width / 5);
        words.forEach((word, at) => {
          const x = view.width / 2 + (at - 1.5) * wide * 1.4;
          const share = all ? state.counts[at] / all : 0;
          c.fillStyle = view.look.inks[at];
          c.fillRect(x, bottom - share * tall, wide, share * tall);
          c.strokeStyle = view.look.ink;
          c.lineWidth = 2;
          c.setLineDash([5, 4]);
          c.beginPath();
          c.moveTo(x - 6, bottom - chances[at] * tall);
          c.lineTo(x + wide + 6, bottom - chances[at] * tall);
          c.stroke();
          c.setLineDash([]);
          c.fillStyle = view.look.ink;
          c.font = '13px sans-serif';
          c.fillText(`${word} ${share.toFixed(3)}`, x, bottom + 18);
        });
        c.fillText(`${all} draws`, 12, view.height - 12);
      },
      says: (state) => `${state.counts[0] + state.counts[1] + state.counts[2]} draws so far.`,
    },
  },
  { title: 'Shares settling on chances', steps: 100, rate: 8, charts: ['the'] },
);
```

**In practice.** An opinion poll is such a count, of people chosen by chance. Its margin of error shrinks slowly: to halve it takes about four times as many people. Where some groups are never reached, asking more of the others does not mend it.

> **Try it.** Write `shares(n)`: draw `n` words with `pick(random())`, and give back the share of each.

```python start count.py id=probml1-count-py
words = ['the', 'cat', 'sat']
chances = [0.5, 0.3, 0.2]

last = 1


def random():
    global last
    last = (last * 1664525 + 1013904223) % 4294967296
    return last / 4294967296


# `enumerate` goes along a list and gives each thing with its place: 0 and 0.5, then 1 and 0.3.
def pick(u):
    for i, chance in enumerate(chances):
        u -= chance
        if u < 0:
            return i
    return len(chances) - 1


# The share of each word in n draws: three numbers that add up to 1.
def shares(n):
    return [0, 0, 0]


# More Python, as it is met here:
#   for n in [10, 100]:       does the lines under it for each n in the list
#   [x * 2 for x in old]      a new list: x * 2 for each x in the old one
#   f'share/{word}'           text, with the value of word put in
#   f'{share:.3f}'            the same, with three digits after the point
#   '  '.join(texts)          a list of texts made into one, with two spaces between them
#   zip(words, got)           goes along two lists at once, and gives one thing of each
for n in [10, 100, 1000, 10000, 100000]:
    got = shares(n)
    print(n, 'draws:', '  '.join([f'{share:.3f}' for share in got]))
    for word, share in zip(words, got):
        print(f'@line share/{word}', n, share)
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _total(row):
    return row if row is None else sum(row)


def _from(begins, n):
    global last
    last = begins
    return _rounded(shares(n))


def _ten():
    global last
    last = 1
    shares(10)
    after = last
    last = 1
    for _ in range(10):
        random()
    return after == last


check('one draw gives one word the whole share', lambda: _from(1, 1), [1, 0, 0])
check('four draws that come out the, the, cat, cat', lambda: _from(1, 4), [0.5, 0.5, 0])
check('the shares of seven draws add up to 1', lambda: _total(shares(7)), 1.0)
check('the shares of 50000 draws', lambda: _from(3, 50000), [0.5049, 0.297, 0.1981])
check('ten draws take ten numbers from random(), and no more', _ten)
```
```done
Ten draws can be far off, and a hundred thousand hardly at all: a hundred times the draws, about a tenth of the miss. A small count proves little, and that holds for testing a model too.
```
```python answer
words = ['the', 'cat', 'sat']
chances = [0.5, 0.3, 0.2]

last = 1


def random():
    global last
    last = (last * 1664525 + 1013904223) % 4294967296
    return last / 4294967296


def pick(u):
    for i, chance in enumerate(chances):
        u -= chance
        if u < 0:
            return i
    return len(chances) - 1


def shares(n):
    counts = [0, 0, 0]
    for _ in range(n):
        counts[pick(random())] += 1
    return [count / n for count in counts]


for n in [10, 100, 1000, 10000, 100000]:
    got = shares(n)
    print(n, 'draws:', '  '.join([f'{share:.3f}' for share in got]))
    for word, share in zip(words, got):
        print(f'@line share/{word}', n, share)
```

## Catch a broken pick
Here is a `pick` somebody else wrote for the same hat. Every word comes out of it now and then, so a few draws look fine. It is wrong all the same.

Counting is how such a mistake is caught. Draw many, and hold the shares against the chances.

> **Then.** Write `shares_with(f, n)`: the shares of `n` draws made with `f` in place of `pick`. Find the word `their_pick` gives too often, put it in `TOO_OFTEN`, and mend `their_pick`.

```python start theirs.py on
# Somebody else's pick for the same hat. There is a mistake in it.
def their_pick(u):
    for i in range(len(chances)):
        u -= chances[(i + 1) % len(chances)]
        if u < 0:
            return i
    return len(chances) - 1


# The share of each word in n draws made with f. A function can be handed over by its name,
# as their_pick is below, and is then called f in here: f(0.3) is what it says to 0.3.
def shares_with(f, n):
    return [0, 0, 0]


# The word their_pick gives more often than its chance says. None is nothing yet.
TOO_OFTEN = None

theirs = shares_with(their_pick, 10000)
print('their shares:', '  '.join([f'{share:.3f}' for share in theirs]))
print('the chances: ', '  '.join([f'{chance}' for chance in chances]))
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _as_shares():
    global last
    last = 3
    one = _rounded(shares_with(pick, 5000))
    last = 3
    return one is not None and one == _rounded(shares(5000))


def _along_the_line():
    counts = [0, 0, 0]
    for n in range(1000):
        counts[their_pick((n + 0.5) / 1000)] += 1
    return counts


check('shares_with pick gives what shares gives', _as_shares)
check('shares_with, a pick that always says cat', lambda: _rounded(shares_with(lambda u: 1, 10)), [0, 1, 0])
check('the word given too often', lambda: TOO_OFTEN, 'sat')
check('their pick, mended, at a thousand numbers evenly along the line', _along_the_line, [500, 300, 200])
```
```done
`sat` came half the time: their pick laid the pieces out of order, so each word got the next one's share. Ten draws would never have shown it. Ten thousand did.
```
```python answer
words = ['the', 'cat', 'sat']
chances = [0.5, 0.3, 0.2]

last = 1


def random():
    global last
    last = (last * 1664525 + 1013904223) % 4294967296
    return last / 4294967296


def pick(u):
    for i, chance in enumerate(chances):
        u -= chance
        if u < 0:
            return i
    return len(chances) - 1


def shares(n):
    counts = [0, 0, 0]
    for _ in range(n):
        counts[pick(random())] += 1
    return [count / n for count in counts]


def their_pick(u):
    for i, chance in enumerate(chances):
        u -= chance
        if u < 0:
            return i
    return len(chances) - 1


def shares_with(f, n):
    counts = [0, 0, 0]
    for _ in range(n):
        counts[f(random())] += 1
    return [count / n for count in counts]


TOO_OFTEN = 'sat'
```

```python answer the-other-word
words = ['the', 'cat', 'sat']
chances = [0.5, 0.3, 0.2]
last = 1


def random():
    global last
    last = (last * 1664525 + 1013904223) % 4294967296
    return last / 4294967296


def pick(u):
    for i, chance in enumerate(chances):
        u -= chance
        if u < 0:
            return i
    return len(chances) - 1


def their_pick(u):
    for i in range(len(chances)):
        u -= chances[(i + 1) % len(chances)]
        if u < 0:
            return (i + 1) % len(chances)
    return 0


def shares_with(f, n):
    counts = [0, 0, 0]
    for _ in range(n):
        counts[f(random())] += 1
    return [count / n for count in counts]


def shares(n):
    return shares_with(pick, n)


TOO_OFTEN = 'sat'
```
```python fails not-mended
words = ['the', 'cat', 'sat']
chances = [0.5, 0.3, 0.2]
last = 1


def random():
    global last
    last = (last * 1664525 + 1013904223) % 4294967296
    return last / 4294967296


def pick(u):
    for i, chance in enumerate(chances):
        u -= chance
        if u < 0:
            return i
    return len(chances) - 1


def their_pick(u):
    for i in range(len(chances)):
        u -= chances[(i + 1) % len(chances)]
        if u < 0:
            return i
    return len(chances) - 1


def shares_with(f, n):
    counts = [0, 0, 0]
    for _ in range(n):
        counts[f(random())] += 1
    return [count / n for count in counts]


def shares(n):
    return shares_with(pick, n)


TOO_OFTEN = 'sat'
```

# The same seed again
## Chance you can run again
A computer cannot toss a coin. `random()` only does a sum on the number it gave last, and what comes out looks like chance. The number it begins from is the **seed**.

So in this program the same seed gives the same draws, every time. That is wanted. A run that went wrong can be run again just as it was. An answer can be checked.

A model that somebody else runs for you promises less: it may answer differently even with the same seed and settings.

Another seed gives other draws, with the same chances.

Here `sentence(start, n)` draws `n` words, and is meant to begin from the seed `start`. The program asks for seed 3 twice. Will the two lines be the same? Decide, then run.

```diagram
across
title: A small generator, next = (5 · last + 3) % 8, goes through every number from 0 to 7 before the first comes again
n0(0):::0 --> n3(3):::1
n3 --> n2(2):::1
n2 --> n5(5):::1
n5 --> n4(4):::1
n4 --> n7(7):::1
n7 --> n6(6):::1
n6 --> n1(1):::1
n1 -- and round again --> n0
```

**In practice.** A seed is a danger where numbers must stay secret. Whoever finds it can make the same draws again, and with them a password or key made that way. For those, programs use a cryptographically secure random number generator, built to be hard to foresee.

> **Try it.** Let `sentence` set `seed` to `start` before it draws.

```python start seed.py id=probml1-seed-py
words = ['the', 'cat', 'sat']
chances = [0.5, 0.3, 0.2]

# The number random() gave last. What it is at first is the seed.
seed = 1


def random():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


def pick(u):
    for i, chance in enumerate(chances):
        u -= chance
        if u < 0:
            return i
    return len(chances) - 1


# n words drawn by chance, beginning from the seed `start`.
# `global seed` stands here for you: without it, a seed set in here would be another one, and
# random() would never see it.
def sentence(start, n):
    global seed
    drawn = []
    for i in range(n):
        drawn.append(words[pick(random())])
    return ' '.join(drawn)


print('seed 3:', sentence(3, 8))
print('seed 3:', sentence(3, 8))
print('seed 5:', sentence(5, 8))
```
```python tests
def _in_between():
    first = sentence(8, 12)
    random()
    random()
    random()
    return sentence(8, 12) == first


def _how_many(said):
    return said if said is None else len(said.split(' '))


check('seed 3 gives the words it always gives', lambda: sentence(3, 8), 'the cat sat cat the sat cat the')
check('and gives them again', lambda: sentence(3, 8), 'the cat sat cat the sat cat the')
check('whatever was drawn in between', _in_between)
check('seed 5 gives other words', lambda: sentence(5, 8), 'the cat the sat cat the the the')
check('it still draws as many words as asked', lambda: _how_many(sentence(4, 5)), 5)
```
```done
This program draws from a seed, which is why its numbers can be checked. Code that teaches a model sets one in its first lines.
```
```python answer
words = ['the', 'cat', 'sat']
chances = [0.5, 0.3, 0.2]

seed = 1


def random():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


def pick(u):
    for i, chance in enumerate(chances):
        u -= chance
        if u < 0:
            return i
    return len(chances) - 1


def sentence(start, n):
    global seed
    seed = start
    drawn = []
    for i in range(n):
        drawn.append(words[pick(random())])
    return ' '.join(drawn)


print('seed 3:', sentence(3, 8))
print('seed 3:', sentence(3, 8))
print('seed 5:', sentence(5, 8))
```

## How long before it repeats
`random()` works out `(last · a + c) % m` with large numbers. Each number comes from the one before. So once any number comes again, all that follows it comes again too.

With a small `m`, such as 16, that is quick to see. Some `a` and `c` give all 16 numbers before any comes again. Others fall into a short loop.

> **Then.** Write `period(a, c, m, start)`: how many different numbers come, `start` among them, before one comes again. Put in `FIT` the `a` and `c` that are fit to draw with.

```python start period.py
# How many different numbers next = (a * last + c) % m gives from start, before one comes again.
# A set holds things once each: `seen = set()` begins one, `seen.add(x)` puts x in, `x in seen` asks
# whether it is there, `x not in seen` whether it is not, and len(seen) is how many it holds.
# `while x < 5:` does the lines under it for as long as that is so.
def period(a, c, m, start):
    return 0


# (5, 3) is a pair. `for a, c in tried` gives its two numbers a name each.
tried = [(5, 3), (4, 1), (3, 1), (1, 0)]
for a, c in tried:
    print(f'a = {a}, c = {c}:', period(a, c, 16, 0), 'numbers before one comes again')

# The one of tried that gives every number from 0 to 15, as (a, c).
FIT = None
```
```python tests
check('a = 5, c = 3 gives all 16', lambda: period(5, 3, 16, 0), 16)
check('a = 4, c = 1 falls into a loop', lambda: period(4, 1, 16, 0), 3)
check('a = 3, c = 1 gives half', lambda: period(3, 1, 16, 0), 8)
check('a = 1, c = 0 never moves', lambda: period(1, 0, 16, 0), 1)
check('from another start', lambda: period(5, 3, 16, 7), 16)
check('a = 4, c = 1 from 1: 1, 5, and 5 again', lambda: period(4, 1, 16, 1), 2)
check('with larger numbers: a = 5, c = 3 gives all 512', lambda: period(5, 3, 512, 300), 512)
check('the pair fit to draw with', lambda: tuple(FIT) if isinstance(FIT, list) else FIT, (5, 3))
```
```done
5 and 3 give all 16. Rules found in 1962 say which `a` and `c` do this, and `random()` keeps them: it gives all 4,294,967,296 numbers before any comes again.
```
```python answer
def period(a, c, m, start):
    seen = set()
    x = start
    while x not in seen:
        seen.add(x)
        x = (a * x + c) % m
    return len(seen)


FIT = (5, 3)
```

# A loaded die
## Pick, count and seed, alone
A die has six faces. This one is loaded: the six comes up half the time, and each other face one time in ten.

Nothing is written for you here but `random()`. You have made each piece before:

- `pick(chances, u)`: the place of the face that `u` falls on. The chances are handed in this time, so that it works for any list of them.
- `shares(chances, n, start)`: set the seed to `start`, draw `n` times, and give back the share of each face.

The program then rolls the die 6000 times from the seed 1, and draws the shares as bars. The last bar should stand near 0.5, and the others near 0.1.

| Face | Loaded | Fair |
|---:|---:|---:|
| 1 | 0.1 | 0.167 |
| 2 | 0.1 | 0.167 |
| 3 | 0.1 | 0.167 |
| 4 | 0.1 | 0.167 |
| 5 | 0.1 | 0.167 |
| 6 | 0.5 | 0.167 |

**In practice.** To judge whether a real die is loaded, people roll it many times and compare the counts with those expected of a fair one. The chi-squared test says how often a fair die would come out at least that far off by chance alone.

> **Try it.** Write `pick` and `shares`.

```python start die.py id=probml1-die-py
loaded = [0.1, 0.1, 0.1, 0.1, 0.1, 0.5]

seed = 1


def random():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


# `pass` does nothing: write your own lines in its place. Write pick before shares. Until it gives
# a place it gives None, and to count at the place None stops the program.
def pick(chances, u):
    pass


# `global seed` stands here for you, so that a seed set in here is the one random() uses.
# `[0] * 6` is a list of six zeros.
def shares(chances, n, start):
    global seed


# shares gives None until it is written, and `None or []` is the empty list.
got = shares(loaded, 6000, 1) or []
print('the share of each face:', '  '.join([f'{share:.3f}' for share in got]))
if len(got) > 0:
    print('@bars share-of-each-face', got)
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _again():
    random()
    return _rounded(shares(loaded, 6000, 1))


_hat = [0.25, 0.25, 0.5]
check('pick, for a hat of 0.25, 0.25 and 0.5', lambda: [pick(_hat, u) for u in [0.1, 0.3, 0.6, 0.99]], [0, 1, 2, 2])
check('pick, for the die', lambda: [pick(loaded, u) for u in [0.05, 0.25, 0.45, 0.75]], [0, 2, 4, 5])
check('a face with chance 0 is never picked', lambda: [pick([0, 1], 0), pick([0.5, 0, 0.5], 0.5)], [1, 2])
check('6000 rolls of the die from the seed 1', lambda: _rounded(shares(loaded, 6000, 1)), [0.1043, 0.0987, 0.1018, 0.1022, 0.0947, 0.4983])
check('and the same again, whatever was drawn in between', _again, [0.1043, 0.0987, 0.1018, 0.1022, 0.0947, 0.4983])
check('another hat and another seed', lambda: _rounded(shares(_hat, 1000, 2)), [0.23, 0.226, 0.544])
check('one roll gives one face the whole share', lambda: _rounded(shares(_hat, 1, 5)), [1, 0, 0])
```
```done
Pick, count and seed: with these three you can try any list of chances, and get the same numbers tomorrow.
```
```python answer
loaded = [0.1, 0.1, 0.1, 0.1, 0.1, 0.5]

seed = 1


def random():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


def pick(chances, u):
    for i, chance in enumerate(chances):
        u -= chance
        if u < 0:
            return i
    return len(chances) - 1


def shares(chances, n, start):
    global seed
    seed = start
    counts = [0] * len(chances)
    for _ in range(n):
        counts[pick(chances, random())] += 1
    return [count / n for count in counts]


got = shares(loaded, 6000, 1) or []
print('the share of each face:', '  '.join([f'{share:.3f}' for share in got]))
if len(got) > 0:
    print('@bars share-of-each-face', got)
```

## Two loaded dice
Roll two of these dice and add them. A 12 needs a six on each, and a six comes half the time. Work out its chance on paper first.

Drawing gives every other sum too, with no working out: roll, add, count.

> **Then.** Write `sum_shares(chances, n, start)`. From the seed `start`, roll the first die and then the second, `n` times, and give the share of each sum from 2 to 12. Put the chance of a 12 in `TWELVE`.

```python start two.py on
# The share of each sum, from 2 to 12, in n rolls of two dice: [the share of 2, of 3, ... of 12].
def sum_shares(chances, n, start):
    global seed
    return []


# The chance of a 12, worked out on paper.
TWELVE = None

sums = sum_shares(loaded, 6000, 1)
if len(sums) > 0:
    print('@bars share-of-each-sum', sums)
    print('a 12:', sums[10], ' on paper:', TWELVE)
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


check('eleven sums', lambda: len(sum_shares(loaded, 100, 1)), 11)
check('their shares add up to 1', lambda: _rounded(sum(sum_shares(loaded, 100, 1))), 1.0)
check('6000 rolls from the seed 1', lambda: _rounded(sum_shares(loaded, 6000, 1)), [0.0118, 0.0203, 0.0265, 0.044, 0.0485, 0.1405, 0.1367, 0.1173, 0.1135, 0.0953, 0.2455])
check('the chance of a 12', lambda: TWELVE, 0.25)
```
```done
0.2455 drawn, against 0.25 on paper. Where a sum is too hard to work out, people draw and count instead. It is called a Monte Carlo method, after the casino.
```
```python answer
loaded = [0.1, 0.1, 0.1, 0.1, 0.1, 0.5]

seed = 1


def random():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


def pick(chances, u):
    for i, chance in enumerate(chances):
        u -= chance
        if u < 0:
            return i
    return len(chances) - 1


def shares(chances, n, start):
    global seed
    seed = start
    counts = [0] * len(chances)
    for _ in range(n):
        counts[pick(chances, random())] += 1
    return [count / n for count in counts]


def sum_shares(chances, n, start):
    global seed
    seed = start
    counts = [0] * 11
    for _ in range(n):
        first = pick(chances, random())
        second = pick(chances, random())
        counts[first + second] += 1
    return [count / n for count in counts]


TWELVE = 0.25
```
