workspace: lmch | Challenges
project: lmch1 | 1 · Challenges
joins: lm | Language models

# What a challenge is
Each problem in this part needs several parts of this project at once, and no lesson walks you to it. The easiest comes first.

- **The words settle it all.** They name the function to write, what it is given and what it gives, and one case worked through. What they do not say is not asked.
- **Check my answer runs your function on fixed cases**: small ones first, then long ones, and some made to catch an answer that is nearly right.
- **Where a case fails, work it by hand.** The cases are small where they can be.
- **One has a limit of time**, and its words say it. It is measured against a small program on this same computer.

> **Try it.** Run this. Which of these lessons could you not write again now? Read those first.

```python start challenges.py
NEEDS = {
    'Sentences of uneven length': ['Who should I listen to?', 'Do not look ahead'],
    'Keeping the best beginnings': ['Count what follows', 'How surprised is it?',
                                    'How bold may it be?'],
    'A cache with an end': ['Who should I listen to?', 'Where a word stands',
                            'Do not read it all again'],
    'A quick tokenizer': ['Join the commonest pair', 'Text into pieces'],
}
for problem, lessons in NEEDS.items():
    print(problem)
    for lesson in lessons:
        print('   ', lesson)
```

# Sentences of uneven length
Sentences are worked on side by side, so the short ones were filled up at the end to one length. The filling is no word, and nothing may listen to it.

Write `shares(fits, lengths)`. `fits[s][i][j]` is how well the query of place `i` of sentence `s` fits the key of place `j`, filling and all. Sentence `s` has `lengths[s]` real words, at least one.

Give each sentence's table of shares, of the same size. A real word hears what it would hear if its sentence stood alone: every real word, also those ahead of it, and none of the filling. A row of the filling is all 0.

One word filled to two places: fits `[[1.0, 0.3], [0.2, 0.5]]` give `[[1.0, 0.0], [0.0, 0.0]]`.

> **Try it.** Write `shares`, so that the filling counts for nothing.

```python start uneven.py
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def shares(fits, lengths):
    """fits[s][i][j]: how well place i of sentence s fits place j. lengths[s]: its real words."""
    return [[softmax(row) for row in table] for table in fits]


fits = [[[1.0, 0.3, 0.7], [0.2, 0.5, 0.1], [0.4, 0.4, 0.9]],
        [[2.0, 1.0, 0.0], [0.0, 1.0, 3.0], [1.0, 1.0, 1.0]]]
for s, table in enumerate(shares(fits, [1, 3])):
    print(f'@grid sentence-{s + 1}', [[round(one, 2) for one in row] for row in table])
```
```python tests
import math
import random


def _soft(row):
    raised = [math.exp(one - max(row)) for one in row]
    return [one / sum(raised) for one in raised]


def _alone(fits, lengths):
    out = []
    for table, n in zip(fits, lengths):
        size = len(table)
        rows = [_soft(row[:n]) + [0.0] * (size - n) for row in table[:n]]
        out.append(rows + [[0.0] * size for _ in range(size - n)])
    return out


_r = lambda tables: [[[round(one, 4) for one in row] for row in table] for table in tables]
_two = [[[1.0, 0.3], [0.2, 0.5]], [[0.0, 1.0], [2.0, 0.0]]]
check('one word and two, filled to two places', lambda: _r(shares(_two, [1, 2])),
      [[[1.0, 0.0], [0.0, 0.0]], [[0.2689, 0.7311], [0.8808, 0.1192]]])
_full = [[[0.0, 1.0, 2.0], [1.0, 0.0, 0.0], [0.5, 0.5, 0.5]]]
check('a sentence with no filling, where the first word listens ahead', lambda: _r(shares(_full, [3])), _r(_alone(_full, [3])))
_big = [[[0.0, 9.0, 9.0], [1.0, 9.0, 9.0], [9.0, 9.0, 9.0]]]
check('one word, and large fits in the filling', lambda: _r(shares(_big, [1])), [[[1.0, 0.0, 0.0], [0.0, 0.0, 0.0], [0.0, 0.0, 0.0]]])
_low = [[[-5.0, -3.0, -4.0], [-4.0, -3.0, -1.0], [-1.0, -2.0, -3.0]]]
check('two words, and fits below 0', lambda: _r(shares(_low, [2])), _r(_alone(_low, [2])))
_draw = random.Random(91)
_many = [[[round(_draw.uniform(-3, 3), 2) for _ in range(6)] for _ in range(6)] for _ in range(4)]
check('four sentences of 6, 1, 4 and 2 words', lambda: _r(shares(_many, [6, 1, 4, 2])), _r(_alone(_many, [6, 1, 4, 2])))
_long = [[[round(_draw.uniform(-3, 3), 2) for _ in range(40)] for _ in range(40)] for _ in range(3)]
check('three sentences of 40, 17 and 3 words', lambda: _r(shares(_long, [40, 17, 3])), _r(_alone(_long, [40, 17, 3])))
```
```hint
Softmax makes each share from every number in the row. If you take the filling out only afterwards, what do the shares of the real words add up to?
```
```hint
A row has to come out as if the filling had never been there, so it must be out before softmax. What belongs in its places in the row you give back?
```
```hint
There are two kinds of row. A real word hears the real words alone, and the filling hears nothing at all. `lengths[s]` tells them apart, for the rows and along each row.
```
```done
Every word may look ahead here, so the triangle of "Do not look ahead" is left out. With it, and the filling at the end, no mask is needed at all: a real word never looks as far as the filling. Another way to write it: the softmax of `row[:n]` alone, and noughts after it.
```
```python answer
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def shares(fits, lengths):
    out = []
    for table, n in zip(fits, lengths):
        rows = []
        for i, row in enumerate(table):
            if i >= n:
                rows.append([0.0] * len(row))
            else:
                rows.append(softmax([one if j < n else float('-inf') for j, one in enumerate(row)]))
        out.append(rows)
    return out
```

# Keeping the best beginnings
Taking the likeliest word each time can lose: a less likely first word may lead to a far likelier sentence. So keep the few best beginnings, side by side.

Write `best(table, keep, most)`. `table[word][next]` is the chance of `next` after `word`. A sentence begins after `''`, and `'.'` ends it. Every word but `'.'` has a row.

A beginning is worth the sum of the logarithms of its chances. At each step, each kept beginning that has not ended goes on by every word that may follow it. One that has ended stays as it is. Then only the `keep` best are kept, ended or not.

It stops when all kept have ended, or after `most` words, `'.'` counted. Give the words of the best one kept, without `''`.

> **Try it.** Write `best`, and find where keeping two beats keeping one.

```python start beginnings.py
import math


def best(table, keep, most):
    """The likeliest word each time: what keeping one does."""
    words, last = [], ''
    while last != '.' and len(words) < most:
        last = max(table[last], key=table[last].get)
        words.append(last)
    return words


TABLE = {'': {'the': 0.6, 'a': 0.4},
         'the': {'cat': 0.25, 'dog': 0.35, 'man': 0.4},
         'a': {'bird': 0.9, 'fish': 0.1},
         'cat': {'.': 1.0}, 'dog': {'.': 1.0}, 'man': {'.': 1.0},
         'bird': {'.': 1.0}, 'fish': {'.': 1.0}}
for keep in (1, 2, 3):
    print('keeping', keep, ':', ' '.join(best(TABLE, keep, 5)))
```
```python tests
_t = {'': {'the': 0.6, 'a': 0.4}, 'the': {'cat': 0.25, 'dog': 0.35, 'man': 0.4}, 'a': {'bird': 0.9, 'fish': 0.1},
      'cat': {'.': 1.0}, 'dog': {'.': 1.0}, 'man': {'.': 1.0}, 'bird': {'.': 1.0}, 'fish': {'.': 1.0}}
check('keeping one, the likeliest word each time', lambda: best(_t, 1, 5), ['the', 'man', '.'])
check('keeping two, where the likeliest word each time loses', lambda: best(_t, 2, 5), ['a', 'bird', '.'])
_ended = {'': {'a': 0.6, 'b': 0.4}, 'a': {'.': 0.9, 'c': 0.1}, 'b': {'d': 1.0}, 'c': {'.': 1.0},
          'd': {'e': 0.6, 'f': 0.4}, 'e': {'.': 1.0}, 'f': {'.': 1.0}}
check('keeping two, where the one that ended first has to stay', lambda: best(_ended, 2, 6), ['a', '.'])
check('a sentence that ends at once', lambda: best({'': {'.': 0.7, 'a': 0.3}, 'a': {'.': 1.0}}, 2, 4), ['.'])
_out = {'': {'u': 0.7, '.': 0.2, 'v': 0.1}, 'u': {'a': 0.5, 'b': 0.4, 'c': 0.1}, 'v': {'.': 1.0}, 'c': {'.': 1.0},
        'a': {'k': 0.55, 'l': 0.45}, 'b': {'m': 0.6, 'n': 0.4}, 'k': {'.': 1.0}, 'l': {'.': 1.0}, 'm': {'.': 1.0}, 'n': {'.': 1.0}}
check('keeping two, where what ended is put out by two better ones', lambda: best(_out, 2, 6), ['u', 'a', 'k', '.'])
check('it stops after the most words, and gives the best kept', lambda: best({'': {'x': 0.7, 'y': 0.3}, 'x': {'x': 0.6, '.': 0.4}, 'y': {'y': 1.0}}, 2, 3), ['y', 'y', 'y'])
_few = {'': {'a': 0.4, 'b': 0.35, 'c': 0.25}, 'a': {'x': 0.6, 'y': 0.4}, 'b': {'x': 0.55, 'y': 0.45}, 'c': {'z': 1.0},
        'x': {'.': 1.0}, 'y': {'.': 1.0}, 'z': {'.': 1.0}}
check('keeping two, where c z . is likelier than what is kept', lambda: best(_few, 2, 5), ['a', 'x', '.'])
check('and keeping three', lambda: best(_few, 3, 5), ['c', 'z', '.'])
_ten = {'': {'dog': 0.154, 'red': 0.385, 'big': 0.256, 'cat': 0.205},
        'the': {'.': 0.366, 'red': 0.329, 'a': 0.195, 'the': 0.11}, 'a': {'big': 0.228, 'dog': 0.342, 'red': 0.228, 'mat': 0.203},
        'cat': {'on': 0.318, 'cat': 0.341, 'dog': 0.193, 'red': 0.148}, 'dog': {'the': 0.159, 'a': 0.397, 'cat': 0.016, '.': 0.429},
        'sat': {'sat': 0.159, 'mat': 0.293, 'on': 0.317, 'big': 0.232}, 'ran': {'mat': 0.067, 'cat': 0.167, 'ran': 0.533, 'a': 0.233},
        'on': {'sat': 0.224, 'on': 0.355, '.': 0.171, 'red': 0.25}, 'mat': {'ran': 0.315, 'big': 0.12, 'on': 0.239, 'dog': 0.326},
        'big': {'the': 0.212, 'sat': 0.341, 'cat': 0.224, 'ran': 0.224}, 'red': {'a': 0.078, 'dog': 0.059, 'sat': 0.314, 'big': 0.549}}
check('ten words, keeping three, at most eight', lambda: best(_ten, 3, 8), ['red', 'big', 'sat', 'mat', 'dog', '.'])
_long = {'': {'a': 0.98, 'b': 0.015, 'c': 0.005}, 'a': {'a': 0.01}, 'b': {'b': 0.0102}, 'c': {'c': 0.01}}
check('keeping three, 300 words, each chance after the first about a hundredth', lambda: best(_long, 3, 300), ['b'] * 300)
```
```hint
Two beginnings are kept, and each can go on by several words. Do you choose the best word for each of the two, or the best two of all they can become?
```
```hint
Put everything the kept ones can become in one list, each with its worth, and only then cut it down. What goes into that list for a beginning that has ended?
```
```hint
One that has ended goes in once, as it is, with the worth it has. Better ones may still put it out. When every kept one has ended, or `most` words are reached, give the best.
```
```done
Here is where keeping two missed. After `''`: `a` 0.4, `b` 0.35, `c` 0.25. After `a` and after `b`, `x` is likelier than `y`, and after `c` comes `z`, surely. Two kept give `a x .` at 0.24, and `c z .` is 0.25. **Keeping the few best is not finding the best.** Finding the best is trying every sentence, which grows with every word. Another way to write it: `heapq.nlargest(keep, grown)` in place of the sort.
```
```python answer
import math


def best(table, keep, most):
    kept = [(0.0, [])]
    for _ in range(most):
        if all(words and words[-1] == '.' for _, words in kept):
            break
        grown = []
        for worth, words in kept:
            if words and words[-1] == '.':
                grown.append((worth, words))
                continue
            for word, chance in table[words[-1] if words else ''].items():
                grown.append((worth + math.log(chance), words + [word]))
        grown.sort(key=lambda one: one[0], reverse=True)
        kept = grown[:keep]
    return max(kept, key=lambda one: one[0])[1]
```

# A cache with an end
A long conversation fills the cache of "Do not read it all again". So keep only the last few, and let each word listen to those alone.

Write `cached(words, last, ask, key, value)`, for one layer. `ask(word)`, `key(word)` and `value(word)` make a word's query, key and value.

At each word, keep its key and value, the new one first. Where more than `last` are kept, the oldest leaves. Then give the mix that `attend` gives for the word's query, over what is kept. Turn the query and each key by where its word stands in the whole sentence, from 0, as in "Where a word stands".

With `last` 2, word 2 listens to words 1 and 2: word 0 has left.

Make each word's key and value once: that is what keeping them is for.

> **Try it.** Write `cached`: a mix for each word, in their order.

```python start window.py
import math


def attend(query, keys, values):
    fits = [sum(q * k for q, k in zip(query, one)) / math.sqrt(len(query)) for one in keys]
    raised = [math.exp(one - max(fits)) for one in fits]
    shares = [one / sum(raised) for one in raised]
    return shares, [sum(s * v[i] for s, v in zip(shares, values)) for i in range(len(values[0]))]


def turn(v, place):
    out = []
    for i in range(0, len(v), 2):
        angle = place / 10000 ** (i / len(v))
        cos, sin = math.cos(angle), math.sin(angle)
        out += [v[i] * cos - v[i + 1] * sin, v[i] * sin + v[i + 1] * cos]
    return out


def cached(words, last, ask, key, value):
    """A mix for each word, from its query and the keys and values of the last few kept."""
    return [value(word) for word in words]


NUMBERS = {'the': [1, 0, 0, 1], 'cat': [0, 2, 1, 0], 'sat': [1, 1, 0, 0],
           'on': [0, 0, 1, 1], 'mat': [2, 0, 1, 1]}
of = NUMBERS.get
for mix in cached(['the', 'cat', 'sat', 'on', 'the', 'mat'], 3, of, of, of):
    print([round(one, 3) for one in mix])
```
```python tests
import math


def _attend(query, keys, values):
    fits = [sum(q * k for q, k in zip(query, one)) / math.sqrt(len(query)) for one in keys]
    raised = [math.exp(one - max(fits)) for one in fits]
    shares = [one / sum(raised) for one in raised]
    return [sum(s * v[i] for s, v in zip(shares, values)) for i in range(len(values[0]))]


def _turn(v, place):
    out = []
    for i in range(0, len(v), 2):
        angle = place / 10000 ** (i / len(v))
        out += [v[i] * math.cos(angle) - v[i + 1] * math.sin(angle), v[i] * math.sin(angle) + v[i + 1] * math.cos(angle)]
    return out


_ASK = {'the': [1.0, 0.5, -0.5, 1.0], 'cat': [0.0, 2.0, 1.0, -1.0], 'sat': [1.5, 1.0, 0.0, 0.5], 'on': [-1.0, 0.0, 1.0, 1.0],
        'mat': [2.0, -0.5, 1.0, 0.0], 'a': [0.5, 0.5, 0.5, -1.5], 'red': [0.0, -1.0, 2.0, 0.5], 'dog': [1.0, 1.0, -1.0, 0.0],
        'ran': [-0.5, 1.5, 0.5, 1.0], 'by': [1.0, -1.0, 0.0, 2.0], 'it': [0.0, 0.0, 1.5, -0.5]}
_KEY = {word: [one * 0.8 - 0.3 * i for i, one in enumerate(reversed(row))] for word, row in _ASK.items()}
_VALUE = {word: [round(math.sin(sum(map(ord, word)) + i * 1.7) * 3, 2) for i in range(4)] for word in _ASK}
_made = {'key': 0, 'value': 0}


def _counted(what, table):
    def make(word):
        _made[what] += 1
        return list(table[word])
    return make


def _cached(words, last):
    for what in _made:
        _made[what] = 0
    return [[round(one, 4) for one in mix] for mix in cached(words, last, _counted('ask', _ASK), _counted('key', _KEY), _counted('value', _VALUE))]


def _sure(words, last):
    out = []
    for at in range(len(words)):
        heard = range(max(0, at - last + 1), at + 1)
        mix = _attend(_turn(_ASK[words[at]], at), [_turn(_KEY[words[j]], j) for j in heard], [_VALUE[words[j]] for j in heard])
        out.append([round(one, 4) for one in mix])
    return out


_made['ask'] = 0
_three = ['the', 'cat', 'sat']
check('a cache of one word: each hears itself', lambda: _cached(_three, 1), _sure(_three, 1))
check('a cache of two, and the first word that leaves', lambda: _cached(_three, 2), _sure(_three, 2))
_twice = ['cat', 'sat', 'cat', 'on', 'cat']
check('the same word twice in a cache of three', lambda: _cached(_twice, 3), _sure(_twice, 3))
check('a cache longer than the sentence', lambda: _cached(['on', 'the', 'mat', 'a'], 10), _sure(['on', 'the', 'mat', 'a'], 10))
_round = ['the', 'red', 'dog', 'ran', 'by', 'it', 'on', 'a', 'mat', 'the', 'cat', 'sat', 'on', 'the', 'red', 'mat', 'by', 'a', 'dog']
check('a cache of three, gone round six times', lambda: _cached(_round, 3), _sure(_round, 3))
_eleven = ['the', 'red', 'dog', 'ran', 'by', 'it', 'on', 'a', 'mat', 'cat', 'sat']
check('eleven words, and a key made once for each', lambda: (_cached(_eleven, 4), _made['key'])[1], 11)
check('and a value made once for each', lambda: (_cached(_eleven, 4), _made['value'])[1], 11)
_long = _round * 20
check('380 words in a cache of 16', lambda: _cached(_long, 16), _sure(_long, 16))
```
```hint
The oldest word leaves, so every key that is kept moves up by one in the cache. Does the place that key was turned by change too?
```
```hint
A key can be turned once, as it is kept, by where its word stands in the whole sentence. The query is turned by its own place. What is not turned at all?
```
```hint
At each word the order matters: first keep its key and value, then let the oldest go if there are too many, and only then attend. So a word always hears itself.
```
```done
The cache never grows past `last`, however long the conversation, and what a word costs stays the same. Words further back are not heard at all, which is what is given up for it. Another way to keep it: a ring of `last` places, where word `p` is written at place `p % last`.
```
```python answer
import math


def attend(query, keys, values):
    fits = [sum(q * k for q, k in zip(query, one)) / math.sqrt(len(query)) for one in keys]
    raised = [math.exp(one - max(fits)) for one in fits]
    shares = [one / sum(raised) for one in raised]
    return shares, [sum(s * v[i] for s, v in zip(shares, values)) for i in range(len(values[0]))]


def turn(v, place):
    out = []
    for i in range(0, len(v), 2):
        angle = place / 10000 ** (i / len(v))
        cos, sin = math.cos(angle), math.sin(angle)
        out += [v[i] * cos - v[i + 1] * sin, v[i] * sin + v[i + 1] * cos]
    return out


def cached(words, last, ask, key, value):
    keys, values, mixes = [], [], []
    for place, word in enumerate(words):
        keys.append(turn(key(word), place))
        values.append(value(word))
        if len(keys) > last:
            keys.pop(0)
            values.pop(0)
        mixes.append(attend(turn(ask(word), place), keys, values)[1])
    return mixes
```

# A quick tokenizer
A tokenizer in use has a hundred thousand joins, and a text may be a book. The `encode` of "Text into pieces" is too slow for that.

Write `encode(text, joins)`, in Python this time: the same pieces, quicker. Begin from the text's bytes. Join number `k`, a pair such as `(97, 116)`, makes piece `256 + k` of bytes, or of pieces made by joins before it.

The earliest join is done first, everywhere it fits, from the left: `aaa` with the join `(97, 97)` is `[256, 97]`. Then the next.

For 5,000 letters and 6,000 joins it may take 50 times as long as one walk along the text that looks each pair up among the joins. Going through it all for each join, or each that fits, takes hundreds of times as long.

> **Try it.** Write `encode`, to give what `slowly` gives, quickly.

```python start quick.py
import time


def encode(text, joins):
    """The pieces of text, where join number k makes piece 256 + k."""
    return list(text.encode('utf-8'))


def slowly(text, joins):
    """The encode of "Text into pieces": once through the text for each join."""
    row = list(text.encode('utf-8'))
    for k, (a, b) in enumerate(joins):
        out, i = [], 0
        while i < len(row):
            found = i + 1 < len(row) and row[i] == a and row[i + 1] == b
            out.append(256 + k if found else row[i])
            i += 2 if found else 1
        row = out
    return row


SEVEN = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]
for text in ['the cat sat on the mat.', 'aaa', 'that cat']:
    print(text, encode(text, SEVEN), slowly(text, SEVEN))
many = SEVEN + [(256 + k - 1, 255) for k in range(7, 2000)]
began = time.perf_counter()
slowly('the cat sat on the mat. ' * 200, many)
print('4,800 letters, 2,000 joins:', round(time.perf_counter() - began, 2), 's')
```
```python tests
import random
import time


def _slowly(text, joins):
    row = list(text.encode('utf-8'))
    for k, (a, b) in enumerate(joins):
        out, i = [], 0
        while i < len(row):
            found = i + 1 < len(row) and row[i] == a and row[i + 1] == b
            out.append(256 + k if found else row[i])
            i += 2 if found else 1
        row = out
    return row


def _deep(seed, size, joined):
    draw = random.Random(seed)
    spelt = {byte: bytes([byte]) for byte in b'abcdefgh '}
    pieces, joins = list(spelt), []
    for k in range(joined):
        a, b = draw.choice(pieces[-40:] + pieces), draw.choice(pieces[-40:] + pieces)
        joins.append((a, b))
        spelt[256 + k] = spelt[a] + spelt[b]
        pieces.append(256 + k)
    text = b''
    while len(text) < size:
        text += spelt[draw.choice(pieces)]
    return text[:size].decode('ascii'), joins


check('aaa, and the join a a', lambda: encode('aaa', [(97, 97)]), [256, 97])
check('aaaa, and the join a a', lambda: encode('aaaa', [(97, 97)]), [256, 256])
check('abc, where b c is the first join and a b the second', lambda: encode('abc', [(98, 99), (97, 98)]), [97, 256])
check('a join of two joined pieces', lambda: encode('abcd', [(97, 98), (99, 100), (256, 257)]), [258])
check('no text', lambda: encode('', [(97, 98)]), [])
check('no joins', lambda: encode('hi', []), [104, 105])
check('a text of one letter', lambda: encode('a', [(97, 97)]), [97])
check('a letter of two bytes', lambda: encode('é', [(195, 169)]), [256])
_seven = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]
check('the sentence of "Text into pieces"', lambda: encode('the cat sat on the mat.', _seven), [258, 32, 259, 32, 261, 32, 262, 32, 258, 32, 109, 260])
_text, _joins = _deep(82, 1500, 400)
check('1,500 letters and 400 joins, most of them of joined pieces', lambda: encode(_text, _joins), _slowly(_text, _joins))
_draw = random.Random(91)
_text = ''.join(_draw.choice('abcdefghijklmnopqrstuvwxyz ,.') for _ in range(5000))
_row = list(_text.encode('utf-8'))
_fit = sorted(set(zip(_row, _row[1:])))
_draw.shuffle(_fit)
_joins = _fit + [(256 + k - 1, 255) for k in range(len(_fit), 6000)]
check('5,000 letters and 6,000 joins', lambda: encode(_text, _joins), _slowly(_text, _fit))


def _walk(text, joins):
    among = {}
    for k, pair in enumerate(joins):
        among.setdefault(pair, k)
    row = list(text.encode('utf-8'))
    return sum(1 for pair in zip(row, row[1:]) if pair in among)


def _took(do, times):
    best = float('inf')
    for _ in range(times):
        # The time this program itself had of the processor: what else the computer does is not counted.
        began = time.process_time()
        do()
        best = min(best, time.process_time() - began)
    return best


def _quick():
    walk = _took(lambda: _walk(_text, _joins), 5)
    took = _took(lambda: encode(_text, _joins), 1)
    if took > 50 * walk:
        took = min(took, _took(lambda: encode(_text, _joins), 2))
    return took <= 50 * walk or f'{round(took / walk)} times as long as the walk'


check('and in at most 50 times as long as the walk', _quick)
```
```hint
One join is done at one place in the text. Which pairs are now other than they were, and how many of them are there?
```
```hint
Only the pairs beside it changed. So the text need not be gone through again, if you keep where each pair that fits stands, and always take the one that is due next.
```
```hint
A heap of join numbers and places gives the earliest join first, and its leftmost place. By the time you come to one, its pair may be gone. How can you tell?
```
```hint
By the time you come to a place, its pair may be gone: look at the two pieces there again before you join. Leave a joined piece where it is, marked as gone, and let each piece know its neighbours.
```
```done
Each join that is done changes only the two pieces beside it, so only there can a new join fit. Keep the places where a join fits, the earliest join first and then the leftmost, and a text is gone through once. Another way: for each pair, the places it stands, kept up to date as pieces are joined.
```
```python answer
import heapq


def encode(text, joins):
    rank = {}
    for k, (a, b) in enumerate(joins):
        rank.setdefault((a, b), k)
    row = list(text.encode('utf-8'))
    n = len(row)
    after, before, alive = list(range(1, n + 1)), list(range(-1, n - 1)), [True] * n
    waiting = [(rank[(row[i], row[i + 1])], i) for i in range(n - 1) if (row[i], row[i + 1]) in rank]
    heapq.heapify(waiting)
    while waiting:
        k, i = heapq.heappop(waiting)
        j = after[i]
        if not alive[i] or j >= n or (row[i], row[j]) != tuple(joins[k]):
            continue
        row[i] = 256 + k
        alive[j] = False
        after[i] = after[j]
        if after[j] < n:
            before[after[j]] = i
        for left, right in ((before[i], i), (i, after[i])):
            if left >= 0 and right < n and (row[left], row[right]) in rank:
                heapq.heappush(waiting, (rank[(row[left], row[right])], left))
    return [row[i] for i in range(n) if alive[i]]
```
