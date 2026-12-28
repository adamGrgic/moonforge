workspace: probml | Probability for ML
project: probml2 | 2 · A hat for each last word
joins: prob | Probability and statistics

# After the last word
## A table of what follows what
In a text, what comes next depends on what came last. In the text below, after `the` comes `cat` or `rat`, never `the`.

So count. A table has a row for each last word and a column for each next. In the row of `the`, `cat` stands 4 times, `rat` 2.

Divide each number by the sum of its row, and the row is a hat: after `the`, `cat` has the chance 4/6 and `rat` 2/6. Every row adds up to 1.

Such a chance is said with **given**: the chance of `cat`, given that `the` came last. Its other name is conditional probability. A language model gives no other kind.

```diagram
across
title: The text as a chain of hats: each arrow a next word, and how often it came after the last
the(the):::0 -- 4 in 6 --> cat(cat):::1
the -- 2 in 6 --> rat(rat):::2
cat -- 3 in 4 --> sat(sat):::3
cat -- 1 in 4 --> ran(ran):::4
rat -- 1 in 2 --> sat
rat -- 1 in 2 --> ran
sat -- always --> the
ran -- always --> the
```

**In practice.** Speech recognition long used tables like this, called n-gram models, to choose between words that sound alike, such as two and too. The words that came before show which of them fits.

> **Try it.** Write `hats(counts)`: the table, each row divided by its sum.

```python start after.py id=probml2-after-py
# The text, as a list of its words: `split()` cuts a text where its spaces are.
text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split()
words = ['the', 'cat', 'rat', 'sat', 'ran']


# counts[a][b]: how often the word at place b came next after the word at place a.
# A table is a list of rows, and a row a list of numbers. It begins as a row of 0s for each word.
# words.index('cat') is the place of cat in the list: 1.
# `text[1:]` is the text without its first word, so zip gives each word with the one after it.
def count(text):
    counts = [[0] * len(words) for word in words]
    for before, after in zip(text, text[1:]):
        counts[words.index(before)][words.index(after)] += 1
    return counts


# The same table, each row made into chances that add up to 1. `sum(row)` adds up a list.
def hats(counts):
    return [[0] * 5] * 5  # placeholder: replace this line


# In f'{word:<4}' the word takes the room of four letters, so that the rows stand under each other.
counts = count(text)
given = hats(counts)
for word, row in zip(words, given):
    print('after', f'{word:<4}', '  '.join([f'{chance:.3f}' for chance in row]))
print('@grid counts', counts)
print('@grid chances-given-the-last-word', given)
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _sums(table):
    return table if table is None else _rounded([sum(row) for row in table])


def _kept():
    table = [[1, 3], [2, 2]]
    hats(table)
    return table


check('the table of this text', lambda: _rounded(hats(count(text))), [
    [0, 0.6667, 0.3333, 0, 0],
    [0, 0, 0, 0.75, 0.25],
    [0, 0, 0, 0.5, 0.5],
    [1, 0, 0, 0, 0],
    [1, 0, 0, 0, 0],
])
check('a table of two words', lambda: _rounded(hats([[1, 3], [2, 2]])), [[0.25, 0.75], [0.5, 0.5]])
check('every row adds up to 1', lambda: _sums(hats([[5, 1, 2], [1, 1, 1], [0, 9, 3]])), [1, 1, 1])
check('the counts are left as they were', _kept, [[1, 3], [2, 2]])
```
```done
Five hats, one for each last word. This is a language model already, though a very small one: it answers with the next word's chances, given what came last.
```
```python answer
text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split()
words = ['the', 'cat', 'rat', 'sat', 'ran']


def count(text):
    counts = [[0] * len(words) for word in words]
    for before, after in zip(text, text[1:]):
        counts[words.index(before)][words.index(after)] += 1
    return counts


def hats(counts):
    table = []
    for row in counts:
        total = sum(row)
        table.append([one / total for one in row])
    return table


counts = count(text)
given = hats(counts)
for word, row in zip(words, given):
    print('after', f'{word:<4}', '  '.join([f'{chance:.3f}' for chance in row]))
print('@grid counts', counts)
print('@grid chances-given-the-last-word', given)
```

## A word that nothing followed
This text ends with `mat`, and `mat` comes nowhere else in it. So its row of counts is all 0. Dividing by a sum of 0 stops Python with an error. The tools that models are trained with go on with `nan`, not a number, and a model that meets `mat` can then say nothing at all.

What should it say? Nothing is known of what follows `mat`. So no word is likelier than another.

> **Then.** Mend `hats`, so that a row with nothing in it becomes a hat in which every word has the same chance.

```python start nothing.py on
import math  # brings in more to reckon with: `math.nan` is what is not a number

# Another text, which ends with a word that nothing followed. mat joins the list of words.
more = 'the cat sat the rat ran the cat sat the mat'.split()
words.append('mat')


# One number over another. Where Python would stop, at a total of 0, this goes on with nan,
# as the tools that models are trained with do.
def over(one, total):
    if total == 0:
        return math.nan
    return one / total


# hats as it was, but that it divides with `over`, so that you see what comes of it. Mend it here.
def hats(counts):
    table = []
    for row in counts:
        total = sum(row)
        table.append([over(one, total) for one in row])
    return table


table = hats(count(more))
for word, row in zip(words, table):
    print('after', f'{word:<4}', '  '.join([f'{chance:.3f}' for chance in row]))
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _row(table, at):
    return table if table is None else _rounded(table[at])


def _all_numbers(table):
    return table is not None and all(one is not None and _isfinite(one) for row in table for one in row)


def _kept():
    table = [[0, 0], [2, 2]]
    hats(table)
    return table


check('a row with nothing in it', lambda: _rounded(hats([[0, 0, 0, 0, 0, 0], [1, 1, 2, 0, 0, 0]])), [[0.1667, 0.1667, 0.1667, 0.1667, 0.1667, 0.1667], [0.25, 0.25, 0.5, 0, 0, 0]])
check('after mat, every word alike', lambda: _row(hats(count(more)), 5), [0.1667, 0.1667, 0.1667, 0.1667, 0.1667, 0.1667])
check('the other rows as before', lambda: _row(hats(count(more)), 0), [0, 0.5, 0.25, 0, 0, 0.25])
check('no nan anywhere', lambda: _all_numbers(hats(count(more))))
check('the counts are left as they were', _kept, [[0, 0], [2, 2]])
```
```done
A flat hat, for what was never seen. Real models meet this all the time, and so they keep a little chance for every word, even after words they know well.
```
```python answer
text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split()
words = ['the', 'cat', 'rat', 'sat', 'ran']


def count(text):
    counts = [[0] * len(words) for word in words]
    for before, after in zip(text, text[1:]):
        counts[words.index(before)][words.index(after)] += 1
    return counts


more = 'the cat sat the rat ran the cat sat the mat'.split()
words.append('mat')


def hats(counts):
    table = []
    for row in counts:
        total = sum(row)
        if total == 0:
            table.append([1 / len(row)] * len(row))
        else:
            table.append([one / total for one in row])
    return table
```

```python answer by-the-words
text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split()
words = ['the', 'cat', 'rat', 'sat', 'ran']


def count(text):
    counts = [[0] * len(words) for word in words]
    for before, after in zip(text, text[1:]):
        counts[words.index(before)][words.index(after)] += 1
    return counts


more = 'the cat sat the rat ran the cat sat the mat'.split()
words.append('mat')


def hats(counts):
    table = []
    for row in counts:
        total = sum(row)
        if total == 0:
            table.append([1 / len(words) for word in words])
        else:
            table.append([one / total for one in row])
    return table
```
```python fails one-more-of-each
text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split()
words = ['the', 'cat', 'rat', 'sat', 'ran']


def count(text):
    counts = [[0] * len(words) for word in words]
    for before, after in zip(text, text[1:]):
        counts[words.index(before)][words.index(after)] += 1
    return counts


more = 'the cat sat the rat ran the cat sat the mat'.split()
words.append('mat')


def hats(counts):
    return [[(one + 1) / (sum(row) + len(row)) for one in row] for row in counts]
```

## Write like the text
Now turn it round, and write. Begin with a word. Draw the next from its hat, then the next from the hat of that one, and on. The pieces are those of the part before this one, Drawing by chance: `random()` and `pick`.

What comes out need not stand in the text. Every pair of words in it does.

> **Further.** Write `babble(first, n, start)`: `n` words in all, the first given, each next one drawn with `pick(row, random())` from the seed `start`.

```python start babble.py on
seed = 1


# `global seed` lets a function change the `seed` out here. % is what is left over after dividing.
def random():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


# `enumerate` goes along a list and gives each thing with its place.
def pick(chances, u):
    for i, chance in enumerate(chances):
        u -= chance
        if u < 0:
            return i
    return len(chances) - 1


# The hats of the first text.
given = hats(count(text))


# n words, the first given, each drawn from the hat of the one before, from the seed start.
# `said[-1]` is the last thing in the list said, and `said.append(x)` puts x after it.
def babble(first, n, start):
    global seed
    return [first]


print(' '.join(babble('the', 12, 1)))
```
```python tests
_pairs = set(zip(text, text[1:]))


def _joined(said):
    return said if said is None else ' '.join(said)


def _from_the_text():
    said = babble('cat', 200, 9)
    return said is not None and len(said) == 200 and all(pair in _pairs for pair in zip(said, said[1:]))


check('twelve words from the seed 1', lambda: _joined(babble('the', 12, 1)), 'the cat sat the rat sat the rat ran the cat sat')
check('six from rat and the seed 2', lambda: _joined(babble('rat', 6, 2)), 'rat sat the cat sat the')
check('one word is only the first', lambda: babble('sat', 1, 5), ['sat'])
check('every pair of words was in the text', _from_the_text)
check('the same seed gives the same words', lambda: babble('the', 20, 4) == babble('the', 20, 4))
```
```done
This is a language model writing, each word given the last. The large ones look back over thousands of words, and draw in just this way.
```
```python answer
text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split()
words = ['the', 'cat', 'rat', 'sat', 'ran']


def count(text):
    counts = [[0] * len(words) for word in words]
    for before, after in zip(text, text[1:]):
        counts[words.index(before)][words.index(after)] += 1
    return counts


def hats(counts):
    table = []
    for row in counts:
        total = sum(row)
        if total == 0:
            table.append([1 / len(row)] * len(row))
        else:
            table.append([one / total for one in row])
    return table


words.append('mat')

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


given = hats(count(text))


def babble(first, n, start):
    global seed
    seed = start
    said = [first]
    while len(said) < n:
        row = given[words.index(said[-1])]
        said.append(words[pick(row, random())])
    return said
```

# The other way round
## Given the next word
After `rat` came `sat` once and `ran` once. So the chance of `sat`, given that `rat` came last, is 0.5.

Now turn it round. `sat` has come: what is the chance that the word before it was `rat`? The program prints the counts you need. Decide, then run.

It is another question, and it has another answer. For the first you divide by the sum of a **row**: everything that came after `rat`. For the second you divide by the sum of a **column**: everything that `sat` came after.

The chance of one thing given another is not the chance of the other given the one. Taking them for the same is among the commonest mistakes made with chances.

![The counts of what follows what, with the row of rat and the column of sat shaded](figures/rowcol.svg)

**In practice.** A medical test can find nearly everybody who is ill, and still be wrong about most of those it marks. That happens where the illness is rare, and healthy people marked by mistake outnumber the ill. Overlooking that is called the base rate fallacy.

> **Try it.** Write `before(counts)`: the table with each column divided by its sum.

```python start before.py id=probml2-before-py
text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split()
words = ['the', 'cat', 'rat', 'sat', 'ran']


def count(text):
    counts = [[0] * len(words) for word in words]
    for last, then in zip(text, text[1:]):
        counts[words.index(last)][words.index(then)] += 1
    return counts


def hats(counts):
    table = []
    for row in counts:
        total = sum(row)
        table.append([one / total for one in row])
    return table


# before(counts)[a][b]: the chance that the word at place a came last,
# given that the word at place b came next. Each column adds up to 1.
# A word that never came next would have no answer: Python stops at 0 divided by 0. Here every word
# does come next. Make each row of a new table a list of its own: `[[0] * 5] * 5` is one row that
# stands there five times, and what is put in one of them is in all.
def before(counts):
    return [[0 for one in row] for row in counts]


counts = count(text)
rat = words.index('rat')
sat = words.index('sat')
for word, row in zip(words, counts):
    print('sat came after', f'{word:<4}', row[sat], 'times')
print('sat, given that rat came last:', f'{hats(counts)[rat][sat]:.3f}')
print('rat, given that sat came next:', f'{before(counts)[rat][sat]:.3f}')
print('@grid given-the-last-word', hats(counts))
print('@grid given-the-next-word', before(counts))
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _cell(table, a, b):
    return table if table is None else _rounded(table[a][b])


def _column_sums(table):
    return table if table is None else _rounded([sum(column) for column in zip(*table)])


def _kept():
    table = [[1, 3], [2, 2]]
    before(table)
    return table


check('rat, given that sat came next', lambda: _cell(before(count(text)), 2, 3), 0.25)
check('the table of this text', lambda: _rounded(before(count(text))), [
    [0, 1, 1, 0, 0],
    [0, 0, 0, 0.75, 0.5],
    [0, 0, 0, 0.25, 0.5],
    [0.6, 0, 0, 0, 0],
    [0.4, 0, 0, 0, 0],
])
check('a table of two words', lambda: _rounded(before([[1, 3], [2, 2]])), [[0.3333, 0.6], [0.6667, 0.4]])
check('every column adds up to 1', lambda: _column_sums(before([[5, 1, 2], [1, 1, 1], [4, 8, 3]])), [1, 1, 1])
check('the counts are left as they were', _kept, [[1, 3], [2, 2]])
```
```done
One time in two against one time in four, from the same count of 1. Always ask which way round a chance is given.
```
```python answer
text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split()
words = ['the', 'cat', 'rat', 'sat', 'ran']


def count(text):
    counts = [[0] * len(words) for word in words]
    for last, then in zip(text, text[1:]):
        counts[words.index(last)][words.index(then)] += 1
    return counts


def hats(counts):
    table = []
    for row in counts:
        total = sum(row)
        table.append([one / total for one in row])
    return table


def before(counts):
    sums = [sum(column) for column in zip(*counts)]
    return [[one / total for one, total in zip(row, sums)] for row in counts]


counts = count(text)
rat = words.index('rat')
sat = words.index('sat')
for word, row in zip(words, counts):
    print('sat came after', f'{word:<4}', row[sat], 'times')
print('sat, given that rat came last:', f'{hats(counts)[rat][sat]:.3f}')
print('rat, given that sat came next:', f'{before(counts)[rat][sat]:.3f}')
print('@grid given-the-last-word', hats(counts))
print('@grid given-the-next-word', before(counts))
```

## Turn it round with Bayes' rule
A model keeps only the hats: the next word, given the last. Can it still answer the question turned round? It can, if it also knows how often each word comes last.

Of all that came before `sat`, how much was `rat`? Take the chance of `rat` coming last, times the chance of `sat` after it. Then divide by the same, added up for every word that could have come last. That is **Bayes' rule**.

> **Then.** Write `last_shares(counts)` and `turned(a, b)` from `hats` and `last_shares` alone, and hold it against `before`.

```python start bayes.py on
# How often each word came last, as a share of all the times a word came last.
def last_shares(counts):
    return [0 for row in counts]


# The chance that the word at place a came last, given that the word at place b came next.
def turned(a, b):
    return hats(counts)[a][b]


print("rat, given that sat came next, by Bayes' rule:", f'{turned(rat, sat):.3f}')
print('and by counting a column:                    ', f'{before(counts)[rat][sat]:.3f}')
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _agrees():
    want = before(count(text))
    places = range(len(words))
    cells = [(turned(a, b), want[a][b]) for a in places for b in places]
    return all(one is not None and abs(one - other) < 1e-9 for one, other in cells)


check('how often each word came last', lambda: _rounded(last_shares(count(text))), [0.3529, 0.2353, 0.1176, 0.1765, 0.1176])
check('rat, given that sat came next', lambda: _rounded(turned(rat, sat)), 0.25)
check('every cell agrees with before', _agrees)
```
```done
The same 0.25, by another road. Bayes' rule turns a chance round, and needs one thing more to do it: how common each answer was to begin with.
```
```python answer
text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split()
words = ['the', 'cat', 'rat', 'sat', 'ran']


def count(text):
    counts = [[0] * len(words) for word in words]
    for last, then in zip(text, text[1:]):
        counts[words.index(last)][words.index(then)] += 1
    return counts


def hats(counts):
    table = []
    for row in counts:
        total = sum(row)
        table.append([one / total for one in row])
    return table


def before(counts):
    sums = [sum(column) for column in zip(*counts)]
    return [[one / total for one, total in zip(row, sums)] for row in counts]


counts = count(text)
rat = words.index('rat')
sat = words.index('sat')


def last_shares(counts):
    sums = [sum(row) for row in counts]
    return [one / sum(sums) for one in sums]


def turned(a, b):
    ways = [share * row[b] for share, row in zip(last_shares(counts), hats(counts))]
    return ways[a] / sum(ways)
```

# The chance of a sentence
## Multiply along it
How likely is `the cat sat`, once `the` has come? Go along it. `cat` given `the` has the chance 4/6. `sat` given `cat` has 3/4. Both must happen, so multiply: 0.5.

That is the rule for any text. Its chance is the chance of each word given what came before it, all multiplied together.

The rule is exact where each chance is given **everything** before it. This table looks back one word only. That is a choice of this small model, and not the rule. A real language model looks at all the words so far.

A longer text never gets a larger chance: each further word multiplies it by a number from 0 to 1. The next step turns that product into a sum, and explains the last column.

| Times the cat sat | Its chance | Its logarithm |
|---:|---:|---:|
| 1 | 0.5 | -0.693 |
| 2 | 0.25 | -1.386 |
| 3 | 0.125 | -2.079 |
| 4 | 0.0625 | -2.773 |
| 5 | 0.03125 | -3.466 |
| 6 | 0.015625 | -4.159 |
| 7 | 0.0078125 | -4.852 |
| 8 | 0.00390625 | -5.545 |

**In practice.** A translation program looks for a whole sentence with a high chance. Taking the likeliest word at each step can miss it, since a less likely word may lead to a likelier sentence. Beam search keeps several beginnings, and goes on with the best.

> **Try it.** Write `chance_of(sentence)`, for a list of words: the chances along it, multiplied.

```python start sentence.py id=probml2-sentence-py
text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split()
words = ['the', 'cat', 'rat', 'sat', 'ran']


def count(text):
    counts = [[0] * len(words) for word in words]
    for before, after in zip(text, text[1:]):
        counts[words.index(before)][words.index(after)] += 1
    return counts


def hats(counts):
    table = []
    for row in counts:
        total = sum(row)
        table.append([one / total for one in row])
    return table


# given[a][b]: the chance of the word at place b, given that the word at place a came last.
given = hats(count(text))


# The chance of the words of a sentence after its first, each given the one before it.
# Ask it only for the five words of the text: given a word it never saw, the table has no answer.
# There, and past the last word of a sentence, Python stops with an error.
def chance_of(sentence):
    return 1


tried = [
    'the cat sat', 'the cat sat the', 'the rat ran', 'the cat sat the cat sat', 'the cat cat',
]
for said in tried:
    print(f'{said:<24}', f'{chance_of(said.split()):.4f}')
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _of(said):
    return _rounded(chance_of(said.split()))


check('the cat sat: 4/6 times 3/4', lambda: _of('the cat sat'), 0.5)
check('the rat ran: 2/6 times 1/2', lambda: _of('the rat ran'), 0.1667)
check('a sentence that begins elsewhere: cat sat the rat', lambda: _of('cat sat the rat'), 0.25)
check('one word more, sure to come, leaves the chance as it was', lambda: _of('the cat sat the'), 0.5)
check('a longer one has a smaller chance', lambda: _of('the cat sat the cat sat'), 0.25)
check('what never followed has the chance 0', lambda: _of('the cat cat'), 0.0)
check('one word alone: nothing to multiply', lambda: _of('sat'), 1.0)
```
```done
A model that writes does this backwards: it draws each word from the hat of what came before, and the chance of what it wrote is this product.
```
```python answer
text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split()
words = ['the', 'cat', 'rat', 'sat', 'ran']


def count(text):
    counts = [[0] * len(words) for word in words]
    for before, after in zip(text, text[1:]):
        counts[words.index(before)][words.index(after)] += 1
    return counts


def hats(counts):
    table = []
    for row in counts:
        total = sum(row)
        table.append([one / total for one in row])
    return table


given = hats(count(text))


def chance_of(sentence):
    chance = 1
    for before, after in zip(sentence, sentence[1:]):
        chance *= given[words.index(before)][words.index(after)]
    return chance


tried = [
    'the cat sat', 'the cat sat the', 'the rat ran', 'the cat sat the cat sat', 'the cat cat',
]
for said in tried:
    print(f'{said:<24}', f'{chance_of(said.split()):.4f}')
```

## Too small to hold
Each word multiplies the chance by a number below 1, so a long text has a tiny one. This sentence is `the cat sat` 2000 times over, and its chance is 0.5 to the power 2000. A computer holds no number that small, and rounds it to 0.

The way out is the logarithm. It turns a product into a sum: the logarithm of `a · b` is the logarithm of `a` plus that of `b`. The logarithm of 1 is 0, and that of a number between 0 and 1 is below 0: the smaller the number, the farther below. A sum of nearly 6000 logarithms is a plain number.

> **Then.** Write `log_chance_of(sentence)`: the logarithms of the chances along it, added up, with no product made.

```python start logs.py on
import math  # brings in more to reckon with, such as `math.log`

# The same sentence, 2000 times over.
long = ['the', 'cat', 'sat'] * 2000


# The logarithm of a chance. At 0 math.log stops with an error. This goes on with minus infinity,
# `-math.inf`, as the tools that models are trained with do.
def log(chance):
    if chance == 0:
        return -math.inf
    return math.log(chance)


# The logarithm of the chance of a sentence, with log.
def log_chance_of(sentence):
    return log(chance_of(sentence))


print('the chance of the long one:', chance_of(long))
print('its logarithm:             ', log_chance_of(long))
```
```python tests
from math import floor as _floor, inf as _inf, isfinite as _isfinite, log as _log


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


check('the cat sat: the logarithm of 0.5', lambda: _rounded(log_chance_of(['the', 'cat', 'sat'])), -0.6931)
check('the rat ran', lambda: _rounded(log_chance_of(['the', 'rat', 'ran'])), _rounded(_log(1 / 6)))
check('one word alone: the logarithm of 1', lambda: _rounded(log_chance_of(['sat'])), 0.0)
check('the long one, where the product is 0', lambda: _rounded(log_chance_of(long)), -1386.2944)
check('what never followed is still impossible', lambda: _rounded(log_chance_of(['the', 'cat', 'cat'])), -_inf)
```
```done
-1386.29, where the product said 0 and its logarithm minus infinity. Models work with the logarithms of their chances for this reason, and the loss in the last part of this course is one.
```
```python answer
import math

text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split()
words = ['the', 'cat', 'rat', 'sat', 'ran']


def count(text):
    counts = [[0] * len(words) for word in words]
    for before, after in zip(text, text[1:]):
        counts[words.index(before)][words.index(after)] += 1
    return counts


def hats(counts):
    table = []
    for row in counts:
        total = sum(row)
        table.append([one / total for one in row])
    return table


given = hats(count(text))


def chance_of(sentence):
    chance = 1
    for before, after in zip(sentence, sentence[1:]):
        chance *= given[words.index(before)][words.index(after)]
    return chance


long = ['the', 'cat', 'sat'] * 2000


def log(chance):
    if chance == 0:
        return -math.inf
    return math.log(chance)


def log_chance_of(sentence):
    total = 0
    for before, after in zip(sentence, sentence[1:]):
        total += log(given[words.index(before)][words.index(after)])
    return total
```

# Letters in place of words
## Nothing to begin from
A text is a row of letters too, and this part holds for letters as for words. A space counts as a letter.

Count what follows what in `text`, and write:

- `after(a, b)`: the chance that `b` comes next, given that `a` came last.
- `before(a, b)`: the chance that `a` came last, given that `b` came next.
- `chance_of(word)`: the chance of the letters of `word` after its first, each given the one before it.

`text[i]` is the letter at place `i`, and `len(text)` how many there are.

Given a letter that is not in the text, such as `z`, the table has no answer: 0 divided by 0. The tests ask only for letters that are there.

Is `h` after `t` as likely as `t` before `h`? Decide, then run.

**In practice.** Which letters follow which differs from one language to another. Language identification can compare a text's letters with tables made from known languages, to guess which one it is in. A very short text has few letters to count, so the guess is less sure.

> **Try it.** Write the three.

```python start letters.py id=probml2-letters-py
# Two texts that stand in brackets, with nothing between them, are one text.
text = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ')


# `pass` does nothing: write your own lines in its place. Until then a function gives None.
# Python stops with an error at a division by 0, and at text[i + 1] where i is the last place.
# text[i - 1] where i is 0 does not stop: text[-1] is the last letter, and not one before the first.
def after(a, b):
    pass


def before(a, b):
    pass


# Write this one last. If it asks after, and after gives None, there is nothing to multiply with.
def chance_of(word):
    pass


print('h, given that t came last:', after('t', 'h'))
print('t, given that h came next:', before('t', 'h'))
print('the, once t has come:     ', chance_of('the'))
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


check('h after t: 11 of the 26 times that t came last', lambda: _rounded(after('t', 'h')), 0.4231)
check('t before h: 11 of the 13 times that h came next', lambda: _rounded(before('t', 'h')), 0.8462)
check('a space after t', lambda: _rounded(after('t', ' ')), 0.4231)
check('t after a space', lambda: _rounded(after(' ', 't')), 0.4063)
check('a space before t', lambda: _rounded(before(' ', 't')), 0.52)
check('what never followed: t after t', lambda: _rounded(after('t', 't')), 0.0)
check('the, once t has come', lambda: _rounded(chance_of('the')), 0.3254)
check('cat, once c has come', lambda: _rounded(chance_of('cat')), 0.6111)
check('one letter alone: nothing to multiply', lambda: _rounded(chance_of('t')), 1.0)
```
```done
11 of the 26 `t` are followed by `h`, and 11 of the 13 `h` come after `t`: 0.42 one way and 0.85 the other. Ask for `after('z', 'o')` and Python most likely stops with a `ZeroDivisionError`: no `z` was ever seen, so there is nothing to divide by. A table of letters like this is the first model in the course Language models.
```
```python answer
text = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ')

PAIRS = list(zip(text, text[1:]))


def after(a, b):
    followed = [two for one, two in PAIRS if one == a]
    return followed.count(b) / len(followed)


def before(a, b):
    preceded = [one for one, two in PAIRS if two == b]
    return preceded.count(a) / len(preceded)


def chance_of(word):
    chance = 1
    for one, two in zip(word, word[1:]):
        chance *= after(one, two)
    return chance


print('h, given that t came last:', after('t', 'h'))
print('t, given that h came next:', before('t', 'h'))
print('the, once t has come:     ', chance_of('the'))
```

## Always the likeliest
Instead of drawing, a writer could always take the likeliest next letter. That sounds safer than chance. Decide what it writes from `t`, then run.

Where two letters come after one as often as each other, take the one met first in the text.

> **Then.** Write `likeliest(a)`, and `greedy(first, n)`: `n` letters in all, each the likeliest after the one before.

```python start greedy.py on
# The letter that most often came after a; of two as often, the one met first in the text.
# A set forgets the order things were put in, so it cannot say which was met first.
def likeliest(a):
    pass


# n letters, the first given, each the likeliest after the one before. Write it after likeliest.
# + puts one text after another: 'th' + 'e' is 'the'. said[-1] is the last letter of said.
def greedy(first, n):
    pass


# repr shows a text between its quotes, so that a space at its end is seen.
print(repr(greedy('t', 20)))
```
```python tests
check('after t, h and a space tie, and h was met first', lambda: likeliest('t'), 'h')
check('after h', lambda: likeliest('h'), 'e')
check('after a space', lambda: likeliest(' '), 't')
check('after a', lambda: likeliest('a'), 't')
check('twenty letters from t', lambda: greedy('t', 20), 'the the the the the ')
check('twelve from c', lambda: greedy('c', 12), 'cathe the th')
check('one letter is only the first', lambda: greedy('o', 1), 'o')
```
```done
the the the: once it comes back to a letter it has written, it goes round the same loop for ever. That is why models draw their words by chance: one that always takes the likeliest word tends to say the same thing over and over.
```
```python answer
text = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ')

PAIRS = list(zip(text, text[1:]))


def after(a, b):
    followed = [two for one, two in PAIRS if one == a]
    return followed.count(b) / len(followed)


def before(a, b):
    preceded = [one for one, two in PAIRS if two == b]
    return preceded.count(a) / len(preceded)


def chance_of(word):
    chance = 1
    for one, two in zip(word, word[1:]):
        chance *= after(one, two)
    return chance


def likeliest(a):
    followed = [two for one, two in PAIRS if one == a]
    return max(followed, key=followed.count)


def greedy(first, n):
    said = first
    while len(said) < n:
        said += likeliest(said[-1])
    return said
```

## Round and round
Always the likeliest letter is a walk round a loop. From `t` it goes to `h`, then `e`, then a space, and a space leads back to `t`.

```diagram
across
title: Always taking the likeliest next letter, from t: a loop it never leaves
t(t):::0 --> h(h):::1
h --> e(e):::2
e --> space(a space):::3
space -- back to t --> t
```
