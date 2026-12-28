workspace: oldlm | Before neural language models
project: oldlm1 | 1 · Before neural language models
joins: lm | Language models

# A count for what never came
## Words, from start to end
For decades before neural networks, language models counted. This part is what they did, done well.

The first part of this course counted letters. Now count **words**. Put `<s>` before each sentence and `</s>` after it, so that the model also learns how sentences begin and when they stop.

```diagram
across
title: One sentence as its pairs, each with its count out of all that followed the first word
b(<s>):::7 -- 18 of 22 --> the(the):::0
the -- 7 of 27 --> old(old):::0
old -- 3 of 7 --> man(man):::0
man -- 3 of 8 --> sold(sold):::0
sold -- 3 of 6 --> fish(fish):::0
fish -- 2 of 5 --> e(</s>):::7
```


The example counts every pair of words in twenty-two sentences from a harbour. Then it gives two new sentences a chance, as the steps multiplied: each word's count after the one before, over all that followed that one.

Run it. The first sentence was never seen whole, and still gets a fair chance. The second gets 0, for one pair: `young girl` is in no sentence, though both words are.

```python example count.py
TRAIN = [
    'the old man sold fish', 'the old man sold the nets',
    'the young man mended the nets', 'the young man mended the boat',
    'the old woman sold bread', 'the old woman sold fish early',
    'the young woman mended the sail', 'the young woman mended the nets late',
    'the boat came in early', 'the boat came in late',
    'the fish came in with the boat', 'a girl sold the nets',
    'the girl came in late', 'a man sold fish early',
    'the old boat came in', 'the girl mended the old boat',
    'a boat came in with fish', 'the man came in late',
    'the old man came in early', 'the boat went out early',
    'the young man went out late', 'a girl went out with the boat',
]


def words_of(sentence):
    return ['<s>'] + sentence.split() + ['</s>']


pairs, before = {}, {}
for sentence in TRAIN:
    words = words_of(sentence)
    for a, b in zip(words, words[1:]):
        pairs[a, b] = pairs.get((a, b), 0) + 1
        before[a] = before.get(a, 0) + 1


def plain(a, b):
    return pairs.get((a, b), 0) / before[a]


for sentence in ('the old woman sold the nets', 'the young girl mended the nets'):
    words = words_of(sentence)
    chance = 1.0
    for a, b in zip(words, words[1:]):
        print(f'   {a:>6} -> {b:<6} {plain(a, b):.3f}')
        chance *= plain(a, b)
    print(sentence, ':', chance)
```

## Add one to every count
One pair never seen, and a whole sentence is impossible. The oldest mend is the add-one smoothing of the first part of this course: **add one** to every count, seen or not. After `a`, each word that may follow has its count plus 1, out of everything that followed `a` plus one for each word there is.

`NEXT` is every word that can come next, `</s>` too: 22 of them. So the chance of `b` after `a` is `(count + 1) / (before[a] + 22)`. A word never seen has no `before`: take it as 0. Every row still adds up to 1, and nothing is 0.

**In practice.** Adding one is named after Laplace, who used it to give a chance that the sun rises tomorrow. It is still often the first thing tried on counts that may be 0, and naive Bayes uses it too.

> **Try it.** Write `laplace(a, b)` and `chance(sentence)`. Does the young girl now have a chance?

```python start laplace.py
TRAIN = [
    'the old man sold fish', 'the old man sold the nets',
    'the young man mended the nets', 'the young man mended the boat',
    'the old woman sold bread', 'the old woman sold fish early',
    'the young woman mended the sail', 'the young woman mended the nets late',
    'the boat came in early', 'the boat came in late',
    'the fish came in with the boat', 'a girl sold the nets',
    'the girl came in late', 'a man sold fish early',
    'the old boat came in', 'the girl mended the old boat',
    'a boat came in with fish', 'the man came in late',
    'the old man came in early', 'the boat went out early',
    'the young man went out late', 'a girl went out with the boat',
]


def words_of(sentence):
    return ['<s>'] + sentence.split() + ['</s>']


pairs, before = {}, {}
for sentence in TRAIN:
    words = words_of(sentence)
    for a, b in zip(words, words[1:]):
        pairs[a, b] = pairs.get((a, b), 0) + 1
        before[a] = before.get(a, 0) + 1
NEXT = sorted({b for (_, b) in pairs})


def laplace(a, b):
    """The chance of b after a, with one added to every count."""
    return 0.0


def chance(sentence):
    """The sentence's chance: each step's laplace, multiplied, from <s> to </s>."""
    return 0.0


print(len(NEXT), 'words can come next')
for sentence in ('the old woman sold the nets', 'the young girl mended the nets'):
    print(sentence, ':', chance(sentence))
print('@bars after-the', [round(laplace('the', b), 3) for b in NEXT])
```
```python tests
check('a pair that was seen', lambda: laplace('old', 'man'), (3 + 1) / (7 + 22))
check('a pair never seen', lambda: laplace('young', 'girl'), 1 / (5 + 22))
check('a word never seen before', lambda: laplace('zebra', 'the'), 1 / 22)
check('a row adds up to 1', lambda: round(sum(laplace('came', b) for b in NEXT), 9), 1.0)
check('the young girl has a chance', lambda: chance('the young girl mended the nets') > 0)
check('a whole sentence', lambda: chance('a man sold fish'), (5 / 44) * (2 / 26) * (4 / 30) * (4 / 28) * (3 / 27))
```
```done
The young girl may now mend the nets, with a chance of about five in ten million. Every sentence made of known words has a chance now, and the ones seen most still have the most.
```
```python answer
TRAIN = [
    'the old man sold fish', 'the old man sold the nets',
    'the young man mended the nets', 'the young man mended the boat',
    'the old woman sold bread', 'the old woman sold fish early',
    'the young woman mended the sail', 'the young woman mended the nets late',
    'the boat came in early', 'the boat came in late',
    'the fish came in with the boat', 'a girl sold the nets',
    'the girl came in late', 'a man sold fish early',
    'the old boat came in', 'the girl mended the old boat',
    'a boat came in with fish', 'the man came in late',
    'the old man came in early', 'the boat went out early',
    'the young man went out late', 'a girl went out with the boat',
]


def words_of(sentence):
    return ['<s>'] + sentence.split() + ['</s>']


pairs, before = {}, {}
for sentence in TRAIN:
    words = words_of(sentence)
    for a, b in zip(words, words[1:]):
        pairs[a, b] = pairs.get((a, b), 0) + 1
        before[a] = before.get(a, 0) + 1
NEXT = sorted({b for (_, b) in pairs})


def laplace(a, b):
    return (pairs.get((a, b), 0) + 1) / (before.get(a, 0) + len(NEXT))


def chance(sentence):
    words = words_of(sentence)
    out = 1.0
    for a, b in zip(words, words[1:]):
        out *= laplace(a, b)
    return out
```

## Where the ones go
Adding one is fair to every word, and that is its fault. After `came`, the harbour's sentences always said `in`: 8 times out of 8. Add-one gives each of the 21 other words a count of 1 too, out of 8 + 22.

How much of the chance after `came` now goes to words that never once followed it? Write your guess in `GUESS`, as a share from 0 to 1, before you run it.

> **Then.** Write `unseen_share(a)`: the sum of `laplace(a, b)` over the words `b` never seen after `a`.

```python start share.py on
GUESS = None


def unseen_share(a):
    """How much of the chance after a goes to words never seen after a."""
    return 0.0


print('your guess:', GUESS)
for a in ('came', 'old', 'man', 'the', '<s>'):
    print(f'{a:>5}: seen {before[a]:2} times, {unseen_share(a):.3f} goes to what never followed it')
```
```python tests
check('guessed before it ran', lambda: GUESS is not None)
check('a fair guess, within a tenth', lambda: abs(GUESS - 21 / 30) <= 0.1)
check('after came', lambda: unseen_share('came'), 21 / 30)
check('after old', lambda: unseen_share('old'), 19 / 29)
check('after the', lambda: unseen_share('the'), 14 / 49)
check('after fish, where a sentence may end', lambda: unseen_share('fish'), 19 / 27)
check('a word never seen gives all to the unseen', lambda: unseen_share('zebra'), 1.0)
```
```done
Seven tenths of what follows `came` goes to words that never once did. The fewer times a word was seen, the more add-one steals from what it knows. A large text hides it, and a small one shows it.
```
```python answer
TRAIN = [
    'the old man sold fish', 'the old man sold the nets',
    'the young man mended the nets', 'the young man mended the boat',
    'the old woman sold bread', 'the old woman sold fish early',
    'the young woman mended the sail', 'the young woman mended the nets late',
    'the boat came in early', 'the boat came in late',
    'the fish came in with the boat', 'a girl sold the nets',
    'the girl came in late', 'a man sold fish early',
    'the old boat came in', 'the girl mended the old boat',
    'a boat came in with fish', 'the man came in late',
    'the old man came in early', 'the boat went out early',
    'the young man went out late', 'a girl went out with the boat',
]


def words_of(sentence):
    return ['<s>'] + sentence.split() + ['</s>']


pairs, before = {}, {}
for sentence in TRAIN:
    words = words_of(sentence)
    for a, b in zip(words, words[1:]):
        pairs[a, b] = pairs.get((a, b), 0) + 1
        before[a] = before.get(a, 0) + 1
NEXT = sorted({b for (_, b) in pairs})


def laplace(a, b):
    return (pairs.get((a, b), 0) + 1) / (before.get(a, 0) + len(NEXT))


def chance(sentence):
    words = words_of(sentence)
    out = 1.0
    for a, b in zip(words, words[1:]):
        out *= laplace(a, b)
    return out


GUESS = 0.7


def unseen_share(a):
    return sum(laplace(a, b) for b in NEXT if (a, b) not in pairs)
```

## Add less than one
Add a smaller `k` in place of 1: `(count + k) / (before[a] + k · 22)`. With `k` near 0 the model trusts its counts, and with `k` large it hardly listens to them.

Which `k`? Ask sentences that were **held back**, which the model never learnt from: `HELD` in the program. Take the `k` under which they surprise it least: the lowest **perplexity**. As in the first part of this course, that is `e` to the mean of `-log(chance)`. Here it is one mean, over every word and every `</s>` of all the sentences.

Choosing on the sentences it learnt from looks just as easy. It is a trap: try it both ways.

> **Then.** Write `addk(a, b, k)`, `perplexity(sentences, k)` and `best_k(sentences)`: of `KS`, the `k` with the lowest perplexity on those sentences.

```python start addk.py on
import math

HELD = [
    'the old man sold bread', 'the young man mended the sail', 'a girl came in late',
    'the old woman sold the nets', 'the boat went out late', 'the young girl mended the nets',
    'a man came in with the boat', 'the young woman mended the boat early',
]
KS = [1, 0.3, 0.1, 0.03, 0.01, 0.001]


def addk(a, b, k):
    return laplace(a, b)


def perplexity(sentences, k):
    """e to the mean of -log(addk) over every step of every sentence."""
    return 1.0


def best_k(sentences):
    return KS[0]


for k in KS:
    print('@line held-back', math.log10(k), perplexity(HELD, k))
    print('@line learnt-from', math.log10(k), perplexity(TRAIN, k))
print('best on the held-back sentences:', best_k(HELD))
print('best on the sentences it learnt from:', best_k(TRAIN))
```
```python tests
check('k of 1 is adding one', lambda: addk('old', 'man', 1), laplace('old', 'man'))
check('a small k', lambda: addk('old', 'man', 0.1), 3.1 / (7 + 2.2))
check('a row still adds up to 1', lambda: round(sum(addk('the', b, 0.03) for b in NEXT), 9), 1.0)
def _unseen():
    """The row of a word it never saw, added up. before['zebra'] stops, and nothing here asks for more."""
    try:
        return round(sum(addk('zebra', b, 0.03) for b in NEXT), 9)
    except KeyError:
        return 1.0
check('so does the row of a word it never saw, where it has one', _unseen, 1.0)
check('one sentence by hand', lambda: perplexity(['a man sold fish'], 1), (chance('a man sold fish')) ** (-1 / 5))
check('held back, with k of 1', lambda: round(perplexity(HELD, 1), 3), 7.268)
check('the best on the held-back sentences', lambda: best_k(HELD), 0.01)
check('the best on what it learnt from', lambda: best_k(TRAIN), 0.001)
```
```done
On what it learnt from, the least `k` always wins, since there nothing is new. On new sentences, 0.01 wins, a hundred times less than one. Choose a model's settings on text it has not seen, and keep a third text apart for the score you report.
```
```python answer
TRAIN = [
    'the old man sold fish', 'the old man sold the nets',
    'the young man mended the nets', 'the young man mended the boat',
    'the old woman sold bread', 'the old woman sold fish early',
    'the young woman mended the sail', 'the young woman mended the nets late',
    'the boat came in early', 'the boat came in late',
    'the fish came in with the boat', 'a girl sold the nets',
    'the girl came in late', 'a man sold fish early',
    'the old boat came in', 'the girl mended the old boat',
    'a boat came in with fish', 'the man came in late',
    'the old man came in early', 'the boat went out early',
    'the young man went out late', 'a girl went out with the boat',
]


def words_of(sentence):
    return ['<s>'] + sentence.split() + ['</s>']


pairs, before = {}, {}
for sentence in TRAIN:
    words = words_of(sentence)
    for a, b in zip(words, words[1:]):
        pairs[a, b] = pairs.get((a, b), 0) + 1
        before[a] = before.get(a, 0) + 1
NEXT = sorted({b for (_, b) in pairs})


def laplace(a, b):
    return (pairs.get((a, b), 0) + 1) / (before.get(a, 0) + len(NEXT))


def chance(sentence):
    words = words_of(sentence)
    out = 1.0
    for a, b in zip(words, words[1:]):
        out *= laplace(a, b)
    return out


import math

HELD = [
    'the old man sold bread', 'the young man mended the sail', 'a girl came in late',
    'the old woman sold the nets', 'the boat went out late', 'the young girl mended the nets',
    'a man came in with the boat', 'the young woman mended the boat early',
]
KS = [1, 0.3, 0.1, 0.03, 0.01, 0.001]


def addk(a, b, k):
    return (pairs.get((a, b), 0) + k) / (before.get(a, 0) + k * len(NEXT))


def perplexity(sentences, k):
    total, steps = 0.0, 0
    for sentence in sentences:
        words = words_of(sentence)
        for a, b in zip(words, words[1:]):
            total -= math.log(addk(a, b, k))
            steps += 1
    return math.exp(total / steps)


def best_k(sentences):
    return min(KS, key=lambda k: perplexity(sentences, k))
```

## What k does
The perplexity of the two sets of sentences for each `k`. On what it learnt from, less is always better. On what it never saw, there is a floor near 0.01, and either side of it the model is worse.

| k | Held back | Learnt from |
|---:|---:|---:|
| 1 | 7.268 | 6.680 |
| 0.3 | 4.644 | 4.122 |
| 0.1 | 3.582 | 3.092 |
| 0.03 | 3.183 | 2.661 |
| 0.01 | 3.125 | 2.526 |
| 0.001 | 3.300 | 2.463 |

# Mix the long and the short
## Two words back
A model that looks two words back knows more. The old men of the harbour mostly sell, and the young mostly mend. After `man` alone, it could be either.

Run the example. It counts three ways: what came after the last **two** words, after the last **one**, and how common each word is by **itself**. That last one has one added to each count, so it is never 0. Each sentence now begins with two `<s>`: every word needs two before.

After `old man`, the long count mostly says `sold`. After `man` alone, the count hedges. After `young girl`, which no sentence had, the long count knows nothing at all.

The first part of this course fell back from the long count to a shorter one where the long one had nothing. A better way listens to all three at once.

```python example three.py
TRAIN = [
    'the old man sold fish', 'the old man sold the nets',
    'the young man mended the nets', 'the young man mended the boat',
    'the old woman sold bread', 'the old woman sold fish early',
    'the young woman mended the sail', 'the young woman mended the nets late',
    'the boat came in early', 'the boat came in late',
    'the fish came in with the boat', 'a girl sold the nets',
    'the girl came in late', 'a man sold fish early',
    'the old boat came in', 'the girl mended the old boat',
    'a boat came in with fish', 'the man came in late',
    'the old man came in early', 'the boat went out early',
    'the young man went out late', 'a girl went out with the boat',
]


def words_of(sentence):
    return ['<s>', '<s>'] + sentence.split() + ['</s>']


three, two, one, past2, past1 = {}, {}, {}, {}, {}
for sentence in TRAIN:
    words = words_of(sentence)
    for a, b, c in zip(words, words[1:], words[2:]):
        three[a, b, c] = three.get((a, b, c), 0) + 1
        past2[a, b] = past2.get((a, b), 0) + 1
        two[b, c] = two.get((b, c), 0) + 1
        past1[b] = past1.get(b, 0) + 1
        one[c] = one.get(c, 0) + 1
NEXT = sorted(one)
ALL = sum(one.values())


def p3(a, b, c):
    """c after a and b, counted: 0 where a and b were never seen together."""
    return three.get((a, b, c), 0) / past2[a, b] if (a, b) in past2 else 0.0


def p2(b, c):
    return two.get((b, c), 0) / past1[b] if b in past1 else 0.0


def p1(c):
    """c alone, with one added, so that it is never 0."""
    return (one.get(c, 0) + 1) / (ALL + len(NEXT))


for a, b in (('old', 'man'), ('young', 'man'), ('young', 'girl')):
    print(f'after "{a} {b}":')
    for c in ('sold', 'mended', 'came', 'went'):
        print(f'   {c:<7} three {p3(a, b, c):.2f}   two {p2(b, c):.2f}   one {p1(c):.2f}')
```

## Mix all three
Give each count a **weight**, the three adding up to 1, and add them: `w3 · three + w2 · two + w1 · one`. This is **interpolation**. Where the long count is sure, it speaks loudest. Where it knows nothing, the others still speak.

```diagram
across
title: Interpolation: three counts, each times its weight, added into one chance
three[After the last two words]:::0 -- w3 --> mix{The chance of the next word}:::3
two[After the last word]:::1 -- w2 --> mix
one[The word by itself, one added]:::2 -- w1 --> mix
```


The weights are the model's only settings. They are not counted: they are chosen, as `k` was, on sentences the model never learnt from.

**In practice.** Mixes of long and short counts were the language model inside systems that turned speech into text, and inside those that translated, until neural networks took their place in the 2010s. The best known is called Kneser-Ney smoothing.

> **Try it.** Write `mixed(weights, a, b, c)`, the chance of `c` after `a` and `b`, with the weights in the order `w3`, `w2`, `w1`. Run it with three equal weights.

```python start mix.py
TRAIN = [
    'the old man sold fish', 'the old man sold the nets',
    'the young man mended the nets', 'the young man mended the boat',
    'the old woman sold bread', 'the old woman sold fish early',
    'the young woman mended the sail', 'the young woman mended the nets late',
    'the boat came in early', 'the boat came in late',
    'the fish came in with the boat', 'a girl sold the nets',
    'the girl came in late', 'a man sold fish early',
    'the old boat came in', 'the girl mended the old boat',
    'a boat came in with fish', 'the man came in late',
    'the old man came in early', 'the boat went out early',
    'the young man went out late', 'a girl went out with the boat',
]


def words_of(sentence):
    return ['<s>', '<s>'] + sentence.split() + ['</s>']


three, two, one, past2, past1 = {}, {}, {}, {}, {}
for sentence in TRAIN:
    words = words_of(sentence)
    for a, b, c in zip(words, words[1:], words[2:]):
        three[a, b, c] = three.get((a, b, c), 0) + 1
        past2[a, b] = past2.get((a, b), 0) + 1
        two[b, c] = two.get((b, c), 0) + 1
        past1[b] = past1.get(b, 0) + 1
        one[c] = one.get(c, 0) + 1
NEXT = sorted(one)
ALL = sum(one.values())


def p3(a, b, c):
    """c after a and b, counted: 0 where a and b were never seen together."""
    return three.get((a, b, c), 0) / past2[a, b] if (a, b) in past2 else 0.0


def p2(b, c):
    return two.get((b, c), 0) / past1[b] if b in past1 else 0.0


def p1(c):
    """c alone, with one added, so that it is never 0."""
    return (one.get(c, 0) + 1) / (ALL + len(NEXT))

import math

HELD = [
    'the old man sold bread', 'the young man mended the sail', 'a girl came in late',
    'the old woman sold the nets', 'the boat went out late', 'the young girl mended the nets',
    'a man came in with the boat', 'the young woman mended the boat early',
]


def mixed(weights, a, b, c):
    """The chance of c after a and b: the three counts, each times its weight, added."""
    return p1(c)


def perplexity(sentences, weights):
    total, steps = 0.0, 0
    for sentence in sentences:
        words = words_of(sentence)
        for a, b, c in zip(words, words[1:], words[2:]):
            total -= math.log(mixed(weights, a, b, c))
            steps += 1
    return math.exp(total / steps)


EVEN = (1 / 3, 1 / 3, 1 / 3)
for c in ('sold', 'mended', 'came'):
    print('after "old man":', c, round(mixed(EVEN, 'old', 'man', c), 3))
print('held back, three equal weights:', perplexity(HELD, EVEN))
print('held back, the count of one word alone:', perplexity(HELD, (0, 0, 1)))
```
```python tests
check('the long count alone', lambda: mixed((1, 0, 0), 'old', 'man', 'sold'), 2 / 3)
check('the short count alone', lambda: mixed((0, 1, 0), 'old', 'man', 'sold'), 3 / 8)
check('the word by itself', lambda: mixed((0, 0, 1), 'old', 'man', 'sold'), 7 / 169)
check('even weights', lambda: mixed((1 / 3, 1 / 3, 1 / 3), 'old', 'man', 'sold'), (2 / 3 + 3 / 8 + 7 / 169) / 3)
check('a row adds up to 1 after a past it saw', lambda: round(sum(mixed((0.5, 0.3, 0.2), 'young', 'man', c) for c in NEXT), 9), 1.0)
check('held back, a word alone', lambda: round(perplexity(HELD, (0, 0, 1)), 3), 16.906)
```
```done
Each count alone is poor: one word by itself is a perplexity of 17. Mixed, each fills the others' holes.
```
```python answer
TRAIN = [
    'the old man sold fish', 'the old man sold the nets',
    'the young man mended the nets', 'the young man mended the boat',
    'the old woman sold bread', 'the old woman sold fish early',
    'the young woman mended the sail', 'the young woman mended the nets late',
    'the boat came in early', 'the boat came in late',
    'the fish came in with the boat', 'a girl sold the nets',
    'the girl came in late', 'a man sold fish early',
    'the old boat came in', 'the girl mended the old boat',
    'a boat came in with fish', 'the man came in late',
    'the old man came in early', 'the boat went out early',
    'the young man went out late', 'a girl went out with the boat',
]


def words_of(sentence):
    return ['<s>', '<s>'] + sentence.split() + ['</s>']


three, two, one, past2, past1 = {}, {}, {}, {}, {}
for sentence in TRAIN:
    words = words_of(sentence)
    for a, b, c in zip(words, words[1:], words[2:]):
        three[a, b, c] = three.get((a, b, c), 0) + 1
        past2[a, b] = past2.get((a, b), 0) + 1
        two[b, c] = two.get((b, c), 0) + 1
        past1[b] = past1.get(b, 0) + 1
        one[c] = one.get(c, 0) + 1
NEXT = sorted(one)
ALL = sum(one.values())


def p3(a, b, c):
    """c after a and b, counted: 0 where a and b were never seen together."""
    return three.get((a, b, c), 0) / past2[a, b] if (a, b) in past2 else 0.0


def p2(b, c):
    return two.get((b, c), 0) / past1[b] if b in past1 else 0.0


def p1(c):
    """c alone, with one added, so that it is never 0."""
    return (one.get(c, 0) + 1) / (ALL + len(NEXT))

import math

HELD = [
    'the old man sold bread', 'the young man mended the sail', 'a girl came in late',
    'the old woman sold the nets', 'the boat went out late', 'the young girl mended the nets',
    'a man came in with the boat', 'the young woman mended the boat early',
]


def mixed(weights, a, b, c):
    w3, w2, w1 = weights
    return w3 * p3(a, b, c) + w2 * p2(b, c) + w1 * p1(c)


def perplexity(sentences, weights):
    total, steps = 0.0, 0
    for sentence in sentences:
        words = words_of(sentence)
        for a, b, c in zip(words, words[1:], words[2:]):
            total -= math.log(mixed(weights, a, b, c))
            steps += 1
    return math.exp(total / steps)
```

## A past never seen
Add up the row after `young girl`, a past no sentence had. With weights of 0.4, 0.5 and 0.1, how much does it come to? Write the sum itself in `GUESS`, and not how far it is from 1, before you run it.

It should be 1. It is not: the long count gives nothing there, and its weight of 0.4 gives nothing with it. That share of the chance is lost, after every new past, and the model is worse than it need be.

> **Then.** Mend `mixed`: where the past of two words was never seen, give the long count no weight. Where the last word was never seen, do the same for the short one. Then divide by the weights that are left.

```python start leak.py on
GUESS = None

print('your guess:', GUESS)
for a, b in (('old', 'man'), ('young', 'girl'), ('the', 'zebra')):
    total = sum(mixed((0.4, 0.5, 0.1), a, b, c) for c in NEXT)
    print(f'after "{a} {b}" the row adds up to', round(total, 6))
print('held back:', perplexity(HELD, (0.4, 0.5, 0.1)))
```
```python tests
check('guessed before it ran', lambda: GUESS is not None)
check('what the row adds up to, guessed', lambda: abs(GUESS - 0.6) < 0.01)
check('after a past never seen', lambda: round(sum(mixed((0.4, 0.5, 0.1), 'young', 'girl', c) for c in NEXT), 9), 1.0)
check('after a word never seen', lambda: round(sum(mixed((0.4, 0.5, 0.1), 'the', 'zebra', c) for c in NEXT), 9), 1.0)
check('after a past it saw, as before', lambda: mixed((0.4, 0.5, 0.1), 'old', 'man', 'sold'), 0.4 * 2 / 3 + 0.5 * 3 / 8 + 0.1 * 7 / 169)
check('after young girl, the short count and the word', lambda: mixed((0.4, 0.5, 0.1), 'young', 'girl', 'mended'), (0.5 * 1 / 4 + 0.1 * 6 / 169) / 0.6)
check('held back, better than before', lambda: round(perplexity(HELD, (0.4, 0.5, 0.1)), 3), 2.986)
```
```done
Six tenths, where it had to be 1. Whenever you build a model of chances, add up a row it was never shown. A row that does not add up to 1 is a quiet fault: nothing breaks, and the model is merely worse.
```
```python answer
TRAIN = [
    'the old man sold fish', 'the old man sold the nets',
    'the young man mended the nets', 'the young man mended the boat',
    'the old woman sold bread', 'the old woman sold fish early',
    'the young woman mended the sail', 'the young woman mended the nets late',
    'the boat came in early', 'the boat came in late',
    'the fish came in with the boat', 'a girl sold the nets',
    'the girl came in late', 'a man sold fish early',
    'the old boat came in', 'the girl mended the old boat',
    'a boat came in with fish', 'the man came in late',
    'the old man came in early', 'the boat went out early',
    'the young man went out late', 'a girl went out with the boat',
]


def words_of(sentence):
    return ['<s>', '<s>'] + sentence.split() + ['</s>']


three, two, one, past2, past1 = {}, {}, {}, {}, {}
for sentence in TRAIN:
    words = words_of(sentence)
    for a, b, c in zip(words, words[1:], words[2:]):
        three[a, b, c] = three.get((a, b, c), 0) + 1
        past2[a, b] = past2.get((a, b), 0) + 1
        two[b, c] = two.get((b, c), 0) + 1
        past1[b] = past1.get(b, 0) + 1
        one[c] = one.get(c, 0) + 1
NEXT = sorted(one)
ALL = sum(one.values())


def p3(a, b, c):
    """c after a and b, counted: 0 where a and b were never seen together."""
    return three.get((a, b, c), 0) / past2[a, b] if (a, b) in past2 else 0.0


def p2(b, c):
    return two.get((b, c), 0) / past1[b] if b in past1 else 0.0


def p1(c):
    """c alone, with one added, so that it is never 0."""
    return (one.get(c, 0) + 1) / (ALL + len(NEXT))

import math

HELD = [
    'the old man sold bread', 'the young man mended the sail', 'a girl came in late',
    'the old woman sold the nets', 'the boat went out late', 'the young girl mended the nets',
    'a man came in with the boat', 'the young woman mended the boat early',
]


def mixed(weights, a, b, c):
    w3, w2, w1 = weights
    if (a, b) not in past2:
        w3 = 0
    if b not in past1:
        w2 = 0
    return (w3 * p3(a, b, c) + w2 * p2(b, c) + w1 * p1(c)) / (w3 + w2 + w1)


def perplexity(sentences, weights):
    total, steps = 0.0, 0
    for sentence in sentences:
        words = words_of(sentence)
        for a, b, c in zip(words, words[1:], words[2:]):
            total -= math.log(mixed(weights, a, b, c))
            steps += 1
    return math.exp(total / steps)

GUESS = 0.6
```

## Find the weights
The weights 0.4, 0.5 and 0.1 were a guess. Try them all. `GRID` is every three weights in tenths that add up to 1, with at least a tenth on the word alone, so that no chance is ever 0.

The first lesson's best, adding 0.01 to the counts of pairs, had a perplexity of 3.125 on these held-back sentences. Can a mix beat it?

> **Then.** Write `search(sentences)`: of `GRID`, the weights with the lowest perplexity on those sentences. Bring the held-back perplexity under 3.

```python start search.py on
GRID = [(i / 10, j / 10, round(1 - i / 10 - j / 10, 1)) for i in range(10) for j in range(10 - i)]


def search(sentences):
    return GRID[0]


best = search(HELD)
for weights in GRID:
    print('@dot weights/all', weights[0], weights[1])
print('@dot weights/best', best[0], best[1])
print('the best weights:', best, ' perplexity:', round(perplexity(HELD, best), 3))
```
```python tests
check('it gives weights of the grid', lambda: search(HELD) in GRID)
check('the best for the held-back sentences', lambda: search(HELD), (0.5, 0.4, 0.1))
check('under 3', lambda: perplexity(HELD, search(HELD)) < 3)
check('better than every other', lambda: all(perplexity(HELD, search(HELD)) <= perplexity(HELD, one) for one in GRID))
check('for other sentences, other weights', lambda: search(TRAIN), (0.9, 0.0, 0.1))
```
```done
2.979, against 3.125 for the best count of pairs: two words back pays, once the mix is mended. Half the weight on the long count, nearly as much on the short, and a tenth on the word alone, so that nothing is ever impossible.
```
```python answer
TRAIN = [
    'the old man sold fish', 'the old man sold the nets',
    'the young man mended the nets', 'the young man mended the boat',
    'the old woman sold bread', 'the old woman sold fish early',
    'the young woman mended the sail', 'the young woman mended the nets late',
    'the boat came in early', 'the boat came in late',
    'the fish came in with the boat', 'a girl sold the nets',
    'the girl came in late', 'a man sold fish early',
    'the old boat came in', 'the girl mended the old boat',
    'a boat came in with fish', 'the man came in late',
    'the old man came in early', 'the boat went out early',
    'the young man went out late', 'a girl went out with the boat',
]


def words_of(sentence):
    return ['<s>', '<s>'] + sentence.split() + ['</s>']


three, two, one, past2, past1 = {}, {}, {}, {}, {}
for sentence in TRAIN:
    words = words_of(sentence)
    for a, b, c in zip(words, words[1:], words[2:]):
        three[a, b, c] = three.get((a, b, c), 0) + 1
        past2[a, b] = past2.get((a, b), 0) + 1
        two[b, c] = two.get((b, c), 0) + 1
        past1[b] = past1.get(b, 0) + 1
        one[c] = one.get(c, 0) + 1
NEXT = sorted(one)
ALL = sum(one.values())


def p3(a, b, c):
    """c after a and b, counted: 0 where a and b were never seen together."""
    return three.get((a, b, c), 0) / past2[a, b] if (a, b) in past2 else 0.0


def p2(b, c):
    return two.get((b, c), 0) / past1[b] if b in past1 else 0.0


def p1(c):
    """c alone, with one added, so that it is never 0."""
    return (one.get(c, 0) + 1) / (ALL + len(NEXT))

import math

HELD = [
    'the old man sold bread', 'the young man mended the sail', 'a girl came in late',
    'the old woman sold the nets', 'the boat went out late', 'the young girl mended the nets',
    'a man came in with the boat', 'the young woman mended the boat early',
]


def mixed(weights, a, b, c):
    w3, w2, w1 = weights
    if (a, b) not in past2:
        w3 = 0
    if b not in past1:
        w2 = 0
    return (w3 * p3(a, b, c) + w2 * p2(b, c) + w1 * p1(c)) / (w3 + w2 + w1)


def perplexity(sentences, weights):
    total, steps = 0.0, 0
    for sentence in sentences:
        words = words_of(sentence)
        for a, b, c in zip(words, words[1:], words[2:]):
            total -= math.log(mixed(weights, a, b, c))
            steps += 1
    return math.exp(total / steps)


GRID = [(i / 10, j / 10, round(1 - i / 10 - j / 10, 1)) for i in range(10) for j in range(10 - i)]


def search(sentences):
    return min(GRID, key=lambda weights: perplexity(sentences, weights))
```

## Some weights side by side
Held-back perplexity, with the mix mended, for a few weights, all but the even thirds from the grid. The word alone is poor, the long count with no short one is worse than the short one alone, and the best lies between.

| Weights (three, two, one) | Held back | Learnt from |
|---|---:|---:|
| 0, 0, 1 | 16.906 | 16.383 |
| 0.9, 0, 0.1 | 3.741 | 2.120 |
| 0, 0.9, 0.1 | 3.197 | 2.674 |
| even thirds | 3.610 | 2.947 |
| 0.4, 0.5, 0.1 | 2.986 | 2.342 |
| 0.5, 0.4, 0.1 | 2.979 | 2.287 |

On what it learnt from, the long count wants nearly all the weight. That is the same trap as `k`.

# A bag of words
## Forget the order
A model that counts pairs cares where each word stands. A simpler idea needs no order at all: a text is the **bag** of its words, each with how often it came.

Give every word a place in a list, the **vocabulary**. Then a text is a row of numbers: at each place, how often that word is in it.

```diagram
across
title: From a review to its bag
text[Good fish. Good price.]:::7 -- small letters, no stops --> words(good fish good price):::0
words -- count each word of the vocabulary --> bag[fish 1, good 2, price 1, and 0 for every other word]:::2
```
 Any two texts are rows of the same length, and rows can be compared, added and learnt from.

The example makes the bags of three reviews of fish stalls at the harbour, each over the words of all three. Run it: the grid has a row for each review and a column for each word.

```python example bags.py
import re

THREE = ['Fresh fish and a fair price.', 'The fish was old and the price was high.',
         'Good fish. Good price.']
vocab = sorted({word for text in THREE for word in re.findall(r'[a-z]+', text.lower())})
print(vocab)
rows = []
for text in THREE:
    found = re.findall(r'[a-z]+', text.lower())
    rows.append([found.count(word) for word in vocab])
    print(rows[-1], text)
print('@grid bags', rows)
```

## A bag for each review
Here are 25 reviews, each said to be good or bad. Make the vocabulary of all of them, in the order of the alphabet, and a bag for any text over it.

A word of the text that is not in the vocabulary has no place, and is left out. That happens to every new review: there is always a word nobody wrote before.

**In practice.** Bags of words sorted mail, found documents and judged reviews for decades. They are still often the first thing tried on a pile of text, as they are quick, and every number in one can be read.

> **Try it.** Write `vocabulary(texts)` and `bag(text, vocab)`, using `words(text)`. Keep what it gives under another name, such as `found`: a variable called `words` would hide the function.

```python start bag.py
import re

REVIEWS = [
    ('Fresh fish and a fair price.', 'good'),
    ('The crab was fresh, the stall was clean.', 'good'),
    ('Lovely smoked eel, friendly and quick.', 'good'),
    ('Quick service, fair price, fresh bread.', 'good'),
    ('A friendly seller and the best oysters.', 'good'),
    ('Clean stall, fresh catch, lovely.', 'good'),
    ('Good fish. Good price. Good people.', 'good'),
    ('The best mussels on the coast, fresh and cheap.', 'good'),
    ('Friendly, quick, and the cod was lovely.', 'good'),
    ('Fair weight and fresh herring.', 'good'),
    ('Not bad at all, the prawns were fresh.', 'good'),
    ('Old harbour, old stall, old family, old recipes, old charm. Lovely.', 'good'),
    ('The fish was old and the price was high.', 'bad'),
    ('Slow, rude, and the crab smelled.', 'bad'),
    ('Dirty stall, old bread, high price.', 'bad'),
    ('The seller was rude and slow.', 'bad'),
    ('Old fish, old ice, old seller. Awful.', 'bad'),
    ('Awful mussels and a high price.', 'bad'),
    ('Slow service, the cod was not fresh.', 'bad'),
    ('The oysters smelled and the stall was dirty.', 'bad'),
    ('Short weight and a rude seller.', 'bad'),
    ('Not good. The eel was old.', 'bad'),
    ('High price, small crab, slow queue.', 'bad'),
    ('Fresh, they say. Fresh, fresh, fresh. It was not.', 'bad'),
    ('The bread was not good, the price was high.', 'bad'),
]


def words(text):
    """A text as its words: small letters, with the commas and stops left out."""
    return re.findall(r'[a-z]+', text.lower())


def vocabulary(texts):
    """Every word of the texts, once each, in the order of the alphabet."""
    return []


def bag(text, vocab):
    """How often each word of vocab is in text, in the order of vocab."""
    return [0 for word in vocab]


vocab = vocabulary([text for text, _ in REVIEWS])
print(len(vocab), 'words:', ' '.join(vocab[:12]), '...')
first = bag(REVIEWS[6][0], vocab)
print(REVIEWS[6][0], {word: n for word, n in zip(vocab, first) if n})
```
```python tests
check('three short texts', lambda: vocabulary(['A b.', 'b, C', 'c a']), ['a', 'b', 'c'])
check('in the order of the alphabet', lambda: vocabulary(['the old seller', 'a fair price', 'lovely']), ['a', 'fair', 'lovely', 'old', 'price', 'seller', 'the'])
check('a bag', lambda: bag('B a b!', ['a', 'b', 'c']), [1, 2, 0])
check('words not in the vocabulary are left out', lambda: bag('a zebra', ['a', 'b']), [1, 0])
check('the vocabulary of the reviews', lambda: len(vocabulary([text for text, _ in REVIEWS])), 55)
check('good three times', lambda: bag('Good fish. Good price. Good people.', vocabulary([text for text, _ in REVIEWS])).count(3), 1)
```
```done
55 words, and every review is a row of 55 numbers. The good fish, the good price and the good people make one 3.
```
```python answer
import re

REVIEWS = [
    ('Fresh fish and a fair price.', 'good'),
    ('The crab was fresh, the stall was clean.', 'good'),
    ('Lovely smoked eel, friendly and quick.', 'good'),
    ('Quick service, fair price, fresh bread.', 'good'),
    ('A friendly seller and the best oysters.', 'good'),
    ('Clean stall, fresh catch, lovely.', 'good'),
    ('Good fish. Good price. Good people.', 'good'),
    ('The best mussels on the coast, fresh and cheap.', 'good'),
    ('Friendly, quick, and the cod was lovely.', 'good'),
    ('Fair weight and fresh herring.', 'good'),
    ('Not bad at all, the prawns were fresh.', 'good'),
    ('Old harbour, old stall, old family, old recipes, old charm. Lovely.', 'good'),
    ('The fish was old and the price was high.', 'bad'),
    ('Slow, rude, and the crab smelled.', 'bad'),
    ('Dirty stall, old bread, high price.', 'bad'),
    ('The seller was rude and slow.', 'bad'),
    ('Old fish, old ice, old seller. Awful.', 'bad'),
    ('Awful mussels and a high price.', 'bad'),
    ('Slow service, the cod was not fresh.', 'bad'),
    ('The oysters smelled and the stall was dirty.', 'bad'),
    ('Short weight and a rude seller.', 'bad'),
    ('Not good. The eel was old.', 'bad'),
    ('High price, small crab, slow queue.', 'bad'),
    ('Fresh, they say. Fresh, fresh, fresh. It was not.', 'bad'),
    ('The bread was not good, the price was high.', 'bad'),
]


def words(text):
    """A text as its words: small letters, with the commas and stops left out."""
    return re.findall(r'[a-z]+', text.lower())


def vocabulary(texts):
    return sorted({word for text in texts for word in words(text)})


def bag(text, vocab):
    found = words(text)
    return [found.count(word) for word in vocab]
```

## What the bag forgets
Two reviews of the same stall:

- `Not old, just cheap.`
- `Not cheap, just old.`

The first is nearly praise, and the second is not. Do they have the same bag? Write `True` or `False` in `SAME` before you run it.

What a bag forgets, a bag of **pairs** keeps in part: each word with the one after it, as one entry, such as `not old`. It is the counting of pairs from the first lesson, put to another use.

> **Then.** Write `pair_bag(text)`: a dictionary from each pair of neighbours in `words(text)`, written `'a b'`, to how often it came. Commas and stops do not part a pair.

```python start pairs.py on
ONE = 'Not old, just cheap.'
OTHER = 'Not cheap, just old.'
SAME = None


def pair_bag(text):
    """How often each pair of neighbouring words came, as {'a b': count}."""
    return {}


vocab = vocabulary([ONE, OTHER])
print('the bags:', bag(ONE, vocab), bag(OTHER, vocab))
print(pair_bag(ONE))
print(pair_bag(OTHER))
```
```python tests
check('decided before it ran', lambda: SAME is not None)
check('the two bags', lambda: SAME, bag(ONE, vocabulary([ONE, OTHER])) == bag(OTHER, vocabulary([ONE, OTHER])))
check('pairs', lambda: pair_bag('good fish good fish'), {'good fish': 2, 'fish good': 1})
check('commas do not count', lambda: pair_bag('Fresh, fresh.'), {'fresh fresh': 1})
check('nor do stops', lambda: pair_bag('Good fish. Good price.'), {'good fish': 1, 'fish good': 1, 'good price': 1})
check('one word has no pair', lambda: pair_bag('Lovely!'), {})
check('the pairs tell the two apart', lambda: pair_bag(ONE) != pair_bag(OTHER))
check('not old is in the first only', lambda: ('not old' in pair_bag(ONE), 'not old' in pair_bag(OTHER)), (True, False))
```
```done
The same bag, and opposite meanings. Pairs tell these two apart, at the price of many more places: every pair that ever came is one. They do not always: `the fish was good, the price was not` and the same with fish and price changed round have the same pairs too.
```
```python answer
import re

REVIEWS = [
    ('Fresh fish and a fair price.', 'good'),
    ('The crab was fresh, the stall was clean.', 'good'),
    ('Lovely smoked eel, friendly and quick.', 'good'),
    ('Quick service, fair price, fresh bread.', 'good'),
    ('A friendly seller and the best oysters.', 'good'),
    ('Clean stall, fresh catch, lovely.', 'good'),
    ('Good fish. Good price. Good people.', 'good'),
    ('The best mussels on the coast, fresh and cheap.', 'good'),
    ('Friendly, quick, and the cod was lovely.', 'good'),
    ('Fair weight and fresh herring.', 'good'),
    ('Not bad at all, the prawns were fresh.', 'good'),
    ('Old harbour, old stall, old family, old recipes, old charm. Lovely.', 'good'),
    ('The fish was old and the price was high.', 'bad'),
    ('Slow, rude, and the crab smelled.', 'bad'),
    ('Dirty stall, old bread, high price.', 'bad'),
    ('The seller was rude and slow.', 'bad'),
    ('Old fish, old ice, old seller. Awful.', 'bad'),
    ('Awful mussels and a high price.', 'bad'),
    ('Slow service, the cod was not fresh.', 'bad'),
    ('The oysters smelled and the stall was dirty.', 'bad'),
    ('Short weight and a rude seller.', 'bad'),
    ('Not good. The eel was old.', 'bad'),
    ('High price, small crab, slow queue.', 'bad'),
    ('Fresh, they say. Fresh, fresh, fresh. It was not.', 'bad'),
    ('The bread was not good, the price was high.', 'bad'),
]


def words(text):
    """A text as its words: small letters, with the commas and stops left out."""
    return re.findall(r'[a-z]+', text.lower())


def vocabulary(texts):
    return sorted({word for text in texts for word in words(text)})


def bag(text, vocab):
    found = words(text)
    return [found.count(word) for word in vocab]


def pair_bag(text):
    found = words(text)
    out = {}
    for a, b in zip(found, found[1:]):
        out[f'{a} {b}'] = out.get(f'{a} {b}', 0) + 1
    return out


ONE = 'Not old, just cheap.'
OTHER = 'Not cheap, just old.'
SAME = True
```

## Mostly zeros
A review here has from five to eleven words. The vocabulary has 55, and that of a real pile of text has fifty thousand. So nearly every number in a bag is 0.

Nobody keeps those zeros. A bag is kept as the places that are not 0, each with its count. A text of ten words is then ten entries at most, however large the vocabulary grows.

> **Then.** Write `sparse(counts)`: `{place: count}` for the places that are not 0. And write `zero_share(bags)`: of all the numbers in all the bags, the share that are 0.

```python start zeros.py on
def sparse(counts):
    return dict(enumerate(counts))


def zero_share(bags):
    return 0.0


vocab = vocabulary([text for text, _ in REVIEWS])
bags = [bag(text, vocab) for text, _ in REVIEWS]
print('@grid all-the-bags', bags)
print(REVIEWS[0][0], sparse(bags[0]))
print('zeros:', zero_share(bags))
```
```python tests
_vocab = vocabulary([text for text, _ in REVIEWS])
check('a short bag', lambda: sparse([0, 2, 0, 1]), {1: 2, 3: 1})
check('nothing', lambda: sparse([0, 0]), {})
check('a half', lambda: zero_share([[0, 1], [2, 0]]), 0.5)
check('the first review', lambda: sparse(bag(REVIEWS[0][0], _vocab)), {_vocab.index(word): 1 for word in ('fresh', 'fish', 'and', 'a', 'fair', 'price')})
check('the reviews', lambda: round(zero_share([bag(text, _vocab) for text, _ in REVIEWS]), 3), 0.887)
```
```done
Nine numbers in ten are 0 here. With fifty thousand places and a text of a few hundred words, it is more than 99 in 100. Bags are kept sparse, and so are the tables learnt from them.
```
```python answer
import re

REVIEWS = [
    ('Fresh fish and a fair price.', 'good'),
    ('The crab was fresh, the stall was clean.', 'good'),
    ('Lovely smoked eel, friendly and quick.', 'good'),
    ('Quick service, fair price, fresh bread.', 'good'),
    ('A friendly seller and the best oysters.', 'good'),
    ('Clean stall, fresh catch, lovely.', 'good'),
    ('Good fish. Good price. Good people.', 'good'),
    ('The best mussels on the coast, fresh and cheap.', 'good'),
    ('Friendly, quick, and the cod was lovely.', 'good'),
    ('Fair weight and fresh herring.', 'good'),
    ('Not bad at all, the prawns were fresh.', 'good'),
    ('Old harbour, old stall, old family, old recipes, old charm. Lovely.', 'good'),
    ('The fish was old and the price was high.', 'bad'),
    ('Slow, rude, and the crab smelled.', 'bad'),
    ('Dirty stall, old bread, high price.', 'bad'),
    ('The seller was rude and slow.', 'bad'),
    ('Old fish, old ice, old seller. Awful.', 'bad'),
    ('Awful mussels and a high price.', 'bad'),
    ('Slow service, the cod was not fresh.', 'bad'),
    ('The oysters smelled and the stall was dirty.', 'bad'),
    ('Short weight and a rude seller.', 'bad'),
    ('Not good. The eel was old.', 'bad'),
    ('High price, small crab, slow queue.', 'bad'),
    ('Fresh, they say. Fresh, fresh, fresh. It was not.', 'bad'),
    ('The bread was not good, the price was high.', 'bad'),
]


def words(text):
    """A text as its words: small letters, with the commas and stops left out."""
    return re.findall(r'[a-z]+', text.lower())


def vocabulary(texts):
    return sorted({word for text in texts for word in words(text)})


def bag(text, vocab):
    found = words(text)
    return [found.count(word) for word in vocab]


def pair_bag(text):
    found = words(text)
    out = {}
    for a, b in zip(found, found[1:]):
        out[f'{a} {b}'] = out.get(f'{a} {b}', 0) + 1
    return out


def sparse(counts):
    return {place: count for place, count in enumerate(counts) if count}


def zero_share(bags):
    return sum(count == 0 for one in bags for count in one) / sum(len(one) for one in bags)
```

# Sorting by bags
## Read it before you change it
The course Machine learning sorts spam with **naive Bayes**: the chance of each kind, times the chance of each word in that kind, one added to every count. The program adds the logs of the chances, as a product of many small ones can round to 0. The kind with the larger product has the larger sum too. Here the sorter is given whole, on bags of the reviews of the stalls.

Read it before you run it. `train` counts the words of each kind. `judge` adds up a review's log chances under each kind, and takes the larger. `share_right` says how many of the ten held-back reviews it sorts right.

```diagram
across
title: How naive Bayes judges one review
review[A review]:::7 --> found(Its words):::0
found -- add the log chance of each, as good --> good[Score as good]:::3
found -- add the log chance of each, as bad --> bad[Score as bad]:::4
good --> pick{The larger}:::2
bad --> pick
```


Run it. It gets 8 of 10. Look at the two it gets wrong: the words that would sort them are there, and the bag does not see how they are used.

```python example sorter.py
import math
import re

REVIEWS = [
    ('Fresh fish and a fair price.', 'good'),
    ('The crab was fresh, the stall was clean.', 'good'),
    ('Lovely smoked eel, friendly and quick.', 'good'),
    ('Quick service, fair price, fresh bread.', 'good'),
    ('A friendly seller and the best oysters.', 'good'),
    ('Clean stall, fresh catch, lovely.', 'good'),
    ('Good fish. Good price. Good people.', 'good'),
    ('The best mussels on the coast, fresh and cheap.', 'good'),
    ('Friendly, quick, and the cod was lovely.', 'good'),
    ('Fair weight and fresh herring.', 'good'),
    ('Not bad at all, the prawns were fresh.', 'good'),
    ('Old harbour, old stall, old family, old recipes, old charm. Lovely.', 'good'),
    ('The fish was old and the price was high.', 'bad'),
    ('Slow, rude, and the crab smelled.', 'bad'),
    ('Dirty stall, old bread, high price.', 'bad'),
    ('The seller was rude and slow.', 'bad'),
    ('Old fish, old ice, old seller. Awful.', 'bad'),
    ('Awful mussels and a high price.', 'bad'),
    ('Slow service, the cod was not fresh.', 'bad'),
    ('The oysters smelled and the stall was dirty.', 'bad'),
    ('Short weight and a rude seller.', 'bad'),
    ('Not good. The eel was old.', 'bad'),
    ('High price, small crab, slow queue.', 'bad'),
    ('Fresh, they say. Fresh, fresh, fresh. It was not.', 'bad'),
    ('The bread was not good, the price was high.', 'bad'),
]
HELD = [
    ('Fresh crab and a friendly seller.', 'good'),
    ('The herring was old and the seller rude.', 'bad'),
    ('Quick and clean, lovely oysters.', 'good'),
    ('Not fresh, and a high price.', 'bad'),
    ('A dirty stall and slow service.', 'bad'),
    ('Never slow, never rude, always fresh.', 'good'),
    ('The prawns were not good.', 'bad'),
    ('Fair price for the best cod.', 'good'),
    ('Old ice and a high price, not fresh.', 'bad'),
    ('Not old at all, fresh as the sea.', 'good'),
]


def words(text):
    return re.findall(r'[a-z]+', text.lower())


def train(reviews, split=words):
    """For each kind: the log of its share of the reviews, and each word's log chance, one added.
    split cuts a text into its words."""
    vocab = sorted({word for text, _ in reviews for word in split(text)})
    model = {}
    for kind in sorted({kind for _, kind in reviews}):
        mine = [text for text, k in reviews if k == kind]
        counts = {}
        for text in mine:
            found = split(text)
            for word in found:
                counts[word] = counts.get(word, 0) + 1
        total = sum(counts.values())
        size = total + len(vocab)
        chances = {word: math.log((counts.get(word, 0) + 1) / size) for word in vocab}
        model[kind] = (math.log(len(mine) / len(reviews)), chances)
    return model


def judge(model, text, split=words):
    found = split(text)

    def score(kind):
        prior, chances = model[kind]
        return prior + sum(chances[word] for word in found if word in chances)

    return max(model, key=score)


def share_right(model, reviews, split=words):
    return sum(judge(model, text, split) == kind for text, kind in reviews) / len(reviews)


model = train(REVIEWS)
for text, kind in HELD:
    said = judge(model, text)
    print('right' if said == kind else 'WRONG', f'{said:>4}', text)
print('right:', share_right(model, HELD))
```

## Once is enough
One good review says `Good fish. Good price. Good people.` Its three `good`s count three times, and make `good` look like a word of good reviews, though bad ones say `not good`.

For short reviews it often works better to ask only **whether** each word is there: a word counts once in each review, however often it came. Each bag is then 0s and 1s.

**In practice.** Counting each word once is called binary naive Bayes. It often does better where short texts are sorted by feeling, which is called sentiment analysis. For long texts sorted by subject, how often a word comes can tell more.

> **Try it.** Change `train` and `judge` so that, with `once`, each word counts once in each review. Does it sort more of the held-back reviews right?

```python start once.py
import math
import re

REVIEWS = [
    ('Fresh fish and a fair price.', 'good'),
    ('The crab was fresh, the stall was clean.', 'good'),
    ('Lovely smoked eel, friendly and quick.', 'good'),
    ('Quick service, fair price, fresh bread.', 'good'),
    ('A friendly seller and the best oysters.', 'good'),
    ('Clean stall, fresh catch, lovely.', 'good'),
    ('Good fish. Good price. Good people.', 'good'),
    ('The best mussels on the coast, fresh and cheap.', 'good'),
    ('Friendly, quick, and the cod was lovely.', 'good'),
    ('Fair weight and fresh herring.', 'good'),
    ('Not bad at all, the prawns were fresh.', 'good'),
    ('Old harbour, old stall, old family, old recipes, old charm. Lovely.', 'good'),
    ('The fish was old and the price was high.', 'bad'),
    ('Slow, rude, and the crab smelled.', 'bad'),
    ('Dirty stall, old bread, high price.', 'bad'),
    ('The seller was rude and slow.', 'bad'),
    ('Old fish, old ice, old seller. Awful.', 'bad'),
    ('Awful mussels and a high price.', 'bad'),
    ('Slow service, the cod was not fresh.', 'bad'),
    ('The oysters smelled and the stall was dirty.', 'bad'),
    ('Short weight and a rude seller.', 'bad'),
    ('Not good. The eel was old.', 'bad'),
    ('High price, small crab, slow queue.', 'bad'),
    ('Fresh, they say. Fresh, fresh, fresh. It was not.', 'bad'),
    ('The bread was not good, the price was high.', 'bad'),
]
HELD = [
    ('Fresh crab and a friendly seller.', 'good'),
    ('The herring was old and the seller rude.', 'bad'),
    ('Quick and clean, lovely oysters.', 'good'),
    ('Not fresh, and a high price.', 'bad'),
    ('A dirty stall and slow service.', 'bad'),
    ('Never slow, never rude, always fresh.', 'good'),
    ('The prawns were not good.', 'bad'),
    ('Fair price for the best cod.', 'good'),
    ('Old ice and a high price, not fresh.', 'bad'),
    ('Not old at all, fresh as the sea.', 'good'),
]


def words(text):
    return re.findall(r'[a-z]+', text.lower())


def train(reviews, once=False, split=words):
    """For each kind: the log of its share of the reviews, and each word's log chance, one added.
    split cuts a text into its words. once is not used yet."""
    vocab = sorted({word for text, _ in reviews for word in split(text)})
    model = {}
    for kind in sorted({kind for _, kind in reviews}):
        mine = [text for text, k in reviews if k == kind]
        counts = {}
        for text in mine:
            found = split(text)
            for word in found:
                counts[word] = counts.get(word, 0) + 1
        total = sum(counts.values())
        size = total + len(vocab)
        chances = {word: math.log((counts.get(word, 0) + 1) / size) for word in vocab}
        model[kind] = (math.log(len(mine) / len(reviews)), chances)
    return model


def judge(model, text, once=False, split=words):
    found = split(text)

    def score(kind):
        prior, chances = model[kind]
        return prior + sum(chances[word] for word in found if word in chances)

    return max(model, key=score)


def share_right(model, reviews, once=False, split=words):
    return sum(judge(model, text, once, split) == kind for text, kind in reviews) / len(reviews)


for once in (False, True):
    model = train(REVIEWS, once)
    print('once' if once else 'counted', share_right(model, HELD, once))
model = train(REVIEWS, True)
print([text for text, kind in HELD if judge(model, text, True) != kind])
```
```python tests
check('counted, as before', lambda: share_right(train(REVIEWS), HELD), 0.8)
check('once', lambda: share_right(train(REVIEWS, True), HELD, True), 0.9)
check('good in good reviews, counted', lambda: round(train(REVIEWS)['good'][1]['good'], 6), -3.54818)
check('good in good reviews, once', lambda: round(train(REVIEWS, True)['good'][1]['good'], 6), -4.174387)
check('the prawns', lambda: judge(train(REVIEWS, True), 'The prawns were not good.', True), 'bad')
check('a word twice counts once', lambda: judge(train(REVIEWS, True), 'old old lovely', True), 'good')
```
```done
9 of 10. One review said `good` three times, and that was enough to sort `not good` wrong. The one still wrong says `never slow, never rude`: words of bad reviews, turned round.
```
```python answer
import math
import re

REVIEWS = [
    ('Fresh fish and a fair price.', 'good'),
    ('The crab was fresh, the stall was clean.', 'good'),
    ('Lovely smoked eel, friendly and quick.', 'good'),
    ('Quick service, fair price, fresh bread.', 'good'),
    ('A friendly seller and the best oysters.', 'good'),
    ('Clean stall, fresh catch, lovely.', 'good'),
    ('Good fish. Good price. Good people.', 'good'),
    ('The best mussels on the coast, fresh and cheap.', 'good'),
    ('Friendly, quick, and the cod was lovely.', 'good'),
    ('Fair weight and fresh herring.', 'good'),
    ('Not bad at all, the prawns were fresh.', 'good'),
    ('Old harbour, old stall, old family, old recipes, old charm. Lovely.', 'good'),
    ('The fish was old and the price was high.', 'bad'),
    ('Slow, rude, and the crab smelled.', 'bad'),
    ('Dirty stall, old bread, high price.', 'bad'),
    ('The seller was rude and slow.', 'bad'),
    ('Old fish, old ice, old seller. Awful.', 'bad'),
    ('Awful mussels and a high price.', 'bad'),
    ('Slow service, the cod was not fresh.', 'bad'),
    ('The oysters smelled and the stall was dirty.', 'bad'),
    ('Short weight and a rude seller.', 'bad'),
    ('Not good. The eel was old.', 'bad'),
    ('High price, small crab, slow queue.', 'bad'),
    ('Fresh, they say. Fresh, fresh, fresh. It was not.', 'bad'),
    ('The bread was not good, the price was high.', 'bad'),
]
HELD = [
    ('Fresh crab and a friendly seller.', 'good'),
    ('The herring was old and the seller rude.', 'bad'),
    ('Quick and clean, lovely oysters.', 'good'),
    ('Not fresh, and a high price.', 'bad'),
    ('A dirty stall and slow service.', 'bad'),
    ('Never slow, never rude, always fresh.', 'good'),
    ('The prawns were not good.', 'bad'),
    ('Fair price for the best cod.', 'good'),
    ('Old ice and a high price, not fresh.', 'bad'),
    ('Not old at all, fresh as the sea.', 'good'),
]


def words(text):
    return re.findall(r'[a-z]+', text.lower())


def train(reviews, once=False, split=words):
    """For each kind: the log of its share of the reviews, and each word's log chance, one added.
    split cuts a text into its words. With once, a word counts once in each review."""
    vocab = sorted({word for text, _ in reviews for word in split(text)})
    model = {}
    for kind in sorted({kind for _, kind in reviews}):
        mine = [text for text, k in reviews if k == kind]
        counts = {}
        for text in mine:
            found = split(text)
            for word in (set(found) if once else found):
                counts[word] = counts.get(word, 0) + 1
        total = sum(counts.values())
        size = total + len(vocab)
        chances = {word: math.log((counts.get(word, 0) + 1) / size) for word in vocab}
        model[kind] = (math.log(len(mine) / len(reviews)), chances)
    return model


def judge(model, text, once=False, split=words):
    found = split(text)
    found = set(found) if once else found

    def score(kind):
        prior, chances = model[kind]
        return prior + sum(chances[word] for word in found if word in chances)

    return max(model, key=score)


def share_right(model, reviews, once=False, split=words):
    return sum(judge(model, text, once, split) == kind for text, kind in reviews) / len(reviews)
```

## Not good
A bag cannot see `not` reach the word after it. An old trick lets it: after `not` or `never`, write each word with `not_` before it, until the next comma or stop. `not fresh` becomes `not not_fresh`, a word of its own, and `fresh` is left to the good reviews.

It is crude: `not only fresh but cheap` is turned round wrongly. On short reviews it pays all the same.

> **Then.** Write `negated(text)`: the words of text, small letters, with `not_` before each word after `not` or `never`, up to the next `.`, `,`, `!`, `?`, `;` or `:`. `not` and `never` themselves always stay as they are. Then sort with it.

```python start negated.py on
def negated(text):
    return words(text)


print(negated('Not bad at all, the prawns were fresh.'))
model = train(REVIEWS, True, negated)
print('once, with not:', share_right(model, HELD, True, negated))
```
```python tests
check('not bad at all', lambda: negated('Not bad at all, the prawns were fresh.'), ['not', 'not_bad', 'not_at', 'not_all', 'the', 'prawns', 'were', 'fresh'])
check('never, twice', lambda: negated('Never slow, never rude, always fresh.'), ['never', 'not_slow', 'never', 'not_rude', 'always', 'fresh'])
check('a stop ends it', lambda: negated('Not good. The eel was old.'), ['not', 'not_good', 'the', 'eel', 'was', 'old'])
check('a text with no not', lambda: negated('Fresh fish!'), ['fresh', 'fish'])
check('a second not', lambda: negated('Not fresh and not cheap.'), ['not', 'not_fresh', 'not_and', 'not', 'not_cheap'])
check('the other four marks end it too', lambda: [negated(f'Not old{mark} cheap') for mark in '!?;:'], [['not', 'not_old', 'cheap']] * 4)
check('all ten held-back reviews', lambda: share_right(train(REVIEWS, True, negated), HELD, True, negated), 1.0)
```
```done
All ten. `slow` after `never` is now `not_slow`, a word no review used, so it is left out, and `fresh` decides. A small change to the words did more than any change to the sorter.
```
```python answer
import math
import re

REVIEWS = [
    ('Fresh fish and a fair price.', 'good'),
    ('The crab was fresh, the stall was clean.', 'good'),
    ('Lovely smoked eel, friendly and quick.', 'good'),
    ('Quick service, fair price, fresh bread.', 'good'),
    ('A friendly seller and the best oysters.', 'good'),
    ('Clean stall, fresh catch, lovely.', 'good'),
    ('Good fish. Good price. Good people.', 'good'),
    ('The best mussels on the coast, fresh and cheap.', 'good'),
    ('Friendly, quick, and the cod was lovely.', 'good'),
    ('Fair weight and fresh herring.', 'good'),
    ('Not bad at all, the prawns were fresh.', 'good'),
    ('Old harbour, old stall, old family, old recipes, old charm. Lovely.', 'good'),
    ('The fish was old and the price was high.', 'bad'),
    ('Slow, rude, and the crab smelled.', 'bad'),
    ('Dirty stall, old bread, high price.', 'bad'),
    ('The seller was rude and slow.', 'bad'),
    ('Old fish, old ice, old seller. Awful.', 'bad'),
    ('Awful mussels and a high price.', 'bad'),
    ('Slow service, the cod was not fresh.', 'bad'),
    ('The oysters smelled and the stall was dirty.', 'bad'),
    ('Short weight and a rude seller.', 'bad'),
    ('Not good. The eel was old.', 'bad'),
    ('High price, small crab, slow queue.', 'bad'),
    ('Fresh, they say. Fresh, fresh, fresh. It was not.', 'bad'),
    ('The bread was not good, the price was high.', 'bad'),
]
HELD = [
    ('Fresh crab and a friendly seller.', 'good'),
    ('The herring was old and the seller rude.', 'bad'),
    ('Quick and clean, lovely oysters.', 'good'),
    ('Not fresh, and a high price.', 'bad'),
    ('A dirty stall and slow service.', 'bad'),
    ('Never slow, never rude, always fresh.', 'good'),
    ('The prawns were not good.', 'bad'),
    ('Fair price for the best cod.', 'good'),
    ('Old ice and a high price, not fresh.', 'bad'),
    ('Not old at all, fresh as the sea.', 'good'),
]


def words(text):
    return re.findall(r'[a-z]+', text.lower())


def train(reviews, once=False, split=words):
    vocab = sorted({word for text, _ in reviews for word in split(text)})
    model = {}
    for kind in sorted({kind for _, kind in reviews}):
        mine = [text for text, k in reviews if k == kind]
        counts = {}
        for text in mine:
            found = split(text)
            for word in (set(found) if once else found):
                counts[word] = counts.get(word, 0) + 1
        total = sum(counts.values())
        size = total + len(vocab)
        chances = {word: math.log((counts.get(word, 0) + 1) / size) for word in vocab}
        model[kind] = (math.log(len(mine) / len(reviews)), chances)
    return model


def judge(model, text, once=False, split=words):
    found = split(text)
    found = set(found) if once else found

    def score(kind):
        prior, chances = model[kind]
        return prior + sum(chances[word] for word in found if word in chances)

    return max(model, key=score)


def share_right(model, reviews, once=False, split=words):
    return sum(judge(model, text, once, split) == kind for text, kind in reviews) / len(reviews)


def negated(text):
    out, against = [], False
    for piece in re.findall(r'[a-z]+|[.,!?;:]', text.lower()):
        if not piece.isalpha():
            against = False
        elif piece in ('not', 'never'):
            out.append(piece)
            against = True
        else:
            out.append('not_' + piece if against else piece)
    return out
```

## The words that decide
A model of bags can be read. For each word, how many times likelier is it in a good review than in a bad one? The difference of its two log chances says so: `log(a) - log(b)` is the log of `a / b`. The words with the largest differences are what the sorter goes by.

Without the trick, `fresh` is not among the six most telling words of good reviews: bad reviews used it too, as in `not fresh`. With it, will `fresh` be among the six? Write `True` or `False` in `FRESH` before you run it.

> **Further.** Write `telling(model, n)`: the `n` words with the largest difference, good less bad, largest first, and words with the same difference in the order of the alphabet.

```python start telling.py on
FRESH = None


def telling(model, n):
    return []


print('good, plain:   ', telling(train(REVIEWS, True), 6))
print('good, with not:', telling(train(REVIEWS, True, negated), 6))
turned = train(REVIEWS, True, negated)
print('bad, with not: ', telling({'good': turned['bad'], 'bad': turned['good']}, 6))
```
```python tests
check('decided before it ran', lambda: FRESH is not None)
check('good, plain', lambda: telling(train(REVIEWS, True), 6), ['lovely', 'fair', 'friendly', 'quick', 'best', 'clean'])
check('good, with not', lambda: telling(train(REVIEWS, True, negated), 6), ['lovely', 'fair', 'fresh', 'friendly', 'quick', 'best'])
check('the bad side', lambda: telling({'good': train(REVIEWS, True, negated)['bad'], 'bad': train(REVIEWS, True, negated)['good']}, 3), ['high', 'slow', 'rude'])
check('none', lambda: telling(train(REVIEWS, True), 0), [])
check('fresh, with not', lambda: FRESH, True)
```
```done
With `not` marked, `fresh` moves up to third, and `not_good` is a word of bad reviews. Reading the most telling words is the quickest check that a sorter learnt what you meant, and not a quirk of its examples.
```
```python answer
import math
import re

REVIEWS = [
    ('Fresh fish and a fair price.', 'good'),
    ('The crab was fresh, the stall was clean.', 'good'),
    ('Lovely smoked eel, friendly and quick.', 'good'),
    ('Quick service, fair price, fresh bread.', 'good'),
    ('A friendly seller and the best oysters.', 'good'),
    ('Clean stall, fresh catch, lovely.', 'good'),
    ('Good fish. Good price. Good people.', 'good'),
    ('The best mussels on the coast, fresh and cheap.', 'good'),
    ('Friendly, quick, and the cod was lovely.', 'good'),
    ('Fair weight and fresh herring.', 'good'),
    ('Not bad at all, the prawns were fresh.', 'good'),
    ('Old harbour, old stall, old family, old recipes, old charm. Lovely.', 'good'),
    ('The fish was old and the price was high.', 'bad'),
    ('Slow, rude, and the crab smelled.', 'bad'),
    ('Dirty stall, old bread, high price.', 'bad'),
    ('The seller was rude and slow.', 'bad'),
    ('Old fish, old ice, old seller. Awful.', 'bad'),
    ('Awful mussels and a high price.', 'bad'),
    ('Slow service, the cod was not fresh.', 'bad'),
    ('The oysters smelled and the stall was dirty.', 'bad'),
    ('Short weight and a rude seller.', 'bad'),
    ('Not good. The eel was old.', 'bad'),
    ('High price, small crab, slow queue.', 'bad'),
    ('Fresh, they say. Fresh, fresh, fresh. It was not.', 'bad'),
    ('The bread was not good, the price was high.', 'bad'),
]
HELD = [
    ('Fresh crab and a friendly seller.', 'good'),
    ('The herring was old and the seller rude.', 'bad'),
    ('Quick and clean, lovely oysters.', 'good'),
    ('Not fresh, and a high price.', 'bad'),
    ('A dirty stall and slow service.', 'bad'),
    ('Never slow, never rude, always fresh.', 'good'),
    ('The prawns were not good.', 'bad'),
    ('Fair price for the best cod.', 'good'),
    ('Old ice and a high price, not fresh.', 'bad'),
    ('Not old at all, fresh as the sea.', 'good'),
]


def words(text):
    return re.findall(r'[a-z]+', text.lower())


def train(reviews, once=False, split=words):
    vocab = sorted({word for text, _ in reviews for word in split(text)})
    model = {}
    for kind in sorted({kind for _, kind in reviews}):
        mine = [text for text, k in reviews if k == kind]
        counts = {}
        for text in mine:
            found = split(text)
            for word in (set(found) if once else found):
                counts[word] = counts.get(word, 0) + 1
        total = sum(counts.values())
        size = total + len(vocab)
        chances = {word: math.log((counts.get(word, 0) + 1) / size) for word in vocab}
        model[kind] = (math.log(len(mine) / len(reviews)), chances)
    return model


def judge(model, text, once=False, split=words):
    found = split(text)
    found = set(found) if once else found

    def score(kind):
        prior, chances = model[kind]
        return prior + sum(chances[word] for word in found if word in chances)

    return max(model, key=score)


def share_right(model, reviews, once=False, split=words):
    return sum(judge(model, text, once, split) == kind for text, kind in reviews) / len(reviews)


def negated(text):
    out, against = [], False
    for piece in re.findall(r'[a-z]+|[.,!?;:]', text.lower()):
        if not piece.isalpha():
            against = False
        elif piece in ('not', 'never'):
            out.append(piece)
            against = True
        else:
            out.append('not_' + piece if against else piece)
    return out


def telling(model, n):
    good, bad = model['good'][1], model['bad'][1]
    return sorted(good, key=lambda word: (-(good[word] - bad[word]), word))[:n]

FRESH = True
```

## Three changes, counted
Each change was to what the sorter reads, not to how it judges.

| The sorter | Held-back reviews right |
|---|---:|
| words counted | 8 |
| each word once in a review | 9 |
| once, with `not` marked | 10 |

# A grammar for a small language
## Rules that make sentences
Counts know which words come together. They do not know that `the man with the glass` is one thing, which can stand wherever `the man` can. A **grammar** does.

A grammar is rules. Each makes one symbol from others: a sentence `S` is a noun phrase `NP` and then a verb phrase `VP`. A noun phrase is `the` and a noun, or a noun phrase with a `PP` after it, such as `with the glass`. `Det` is `the` or `a`, `N` a noun, `V` a verb, and `P` a word such as `with`. A symbol may be made from itself, so the rules make sentences of any length.

Run the example: it makes sentences by choosing rules at random. Every one is well formed, and few make sense. A grammar says what is a sentence, not what is true.

```python example grow.py
import random

RULES = [                      # each: what it makes, from two that stand side by side
    ('S', 'NP', 'VP'),         # a sentence: a noun phrase, then a verb phrase
    ('NP', 'Det', 'N'),        # the girl
    ('NP', 'NP', 'PP'),        # the man with the glass
    ('VP', 'V', 'NP'),         # saw the man
    ('VP', 'VP', 'PP'),        # saw the man, with the glass
    ('PP', 'P', 'NP'),         # with the glass
]
WORDS = {
    'the': {'Det'}, 'a': {'Det'},
    'girl': {'N'}, 'man': {'N'}, 'boat': {'N'}, 'net': {'N'}, 'harbour': {'N'}, 'glass': {'N'},
    'saw': {'V'}, 'mended': {'V'}, 'sold': {'V'},
    'with': {'P'}, 'in': {'P'}, 'near': {'P'},
}


def grow(symbol, rng, depth=0):
    """A random piece of text that symbol can make."""
    rules = [rule for rule in RULES if rule[0] == symbol]
    if not rules:
        return [rng.choice(sorted(word for word, symbols in WORDS.items() if symbol in symbols))]
    _, first, second = rng.choice(rules if depth < 3 else rules[:1])
    return grow(first, rng, depth + 1) + grow(second, rng, depth + 1)


rng = random.Random(4)
for _ in range(6):
    print(' '.join(grow('S', rng)))
```

## Is it a sentence?
Going the other way is **parsing**: given words, find whether the rules could have made them. Every rule here makes one symbol from exactly two, so a quick way works. Fill a table of the pieces of the sentence, the shortest first.

- A piece of one word can be what the word can be.
- A longer piece, `(i, j)`, begins with word `i`, counted from 0, and ends just before word `j`: the whole of five words is `(0, 5)`. It is cut in two at every place between. Where a rule makes `X` from what the left half can be and what the right half can be, the piece can be `X`.

The words are a sentence if the whole of them can be `S`.

**In practice.** Programming languages are read by a grammar their makers wrote down, with quicker ways than this chart. For people's languages, grammars written by hand left too much out. So each rule was given a chance, counted from sentences parsed by hand: a probabilistic grammar.

> **Try it.** Fill in `chart(words)`, so that `recognise` works.

```python start chart.py
RULES = [                      # each: what it makes, from two that stand side by side
    ('S', 'NP', 'VP'),         # a sentence: a noun phrase, then a verb phrase
    ('NP', 'Det', 'N'),        # the girl
    ('NP', 'NP', 'PP'),        # the man with the glass
    ('VP', 'V', 'NP'),         # saw the man
    ('VP', 'VP', 'PP'),        # saw the man, with the glass
    ('PP', 'P', 'NP'),         # with the glass
]
WORDS = {
    'the': {'Det'}, 'a': {'Det'},
    'girl': {'N'}, 'man': {'N'}, 'boat': {'N'}, 'net': {'N'}, 'harbour': {'N'}, 'glass': {'N'},
    'saw': {'V'}, 'mended': {'V'}, 'sold': {'V'},
    'with': {'P'}, 'in': {'P'}, 'near': {'P'},
}


def chart(words):
    """table[i, j]: every symbol that can make words[i:j]."""
    n = len(words)
    table = {}
    for i, word in enumerate(words):
        table[i, i + 1] = set(WORDS.get(word, set()))
    # Then the longer pieces, the shortest first: for each length from 2, each place it begins,
    # and each place it can be cut in two, every rule whose two parts the two halves can make.
    return table


def recognise(sentence):
    words = sentence.split()
    return bool(words) and 'S' in chart(words).get((0, len(words)), set())


TRY = ['the girl saw a boat', 'the man sold the net in the harbour', 'girl the saw a boat',
       'the girl saw', 'the girl saw a zebra']
for sentence in TRY:
    print(recognise(sentence), ' ', sentence)
```
```python tests
check('a short sentence', lambda: recognise('the girl saw a boat'), True)
check('one with a piece after it', lambda: recognise('the man sold the net in the harbour'), True)
check('pieces on pieces', lambda: recognise('a girl near the boat mended a net with the man in the harbour'), True)
check('the words out of order', lambda: recognise('girl the saw a boat'), False)
check('no end to it', lambda: recognise('the girl saw'), False)
check('a word it does not know', lambda: recognise('the girl saw a zebra'), False)
check('nothing at all', lambda: recognise(''), False)
check('a piece in the middle', lambda: chart('the girl saw a boat'.split())[2, 5], {'VP'})
check('a piece that is nothing', lambda: chart('the girl saw a boat'.split()).get((1, 3), set()), set())
```
```done
Every piece is cut at every place, with every rule: for n words the work grows as n³, whatever the sentence. For long sentences, twice the words is about eight times the work.
```
```python answer
RULES = [                      # each: what it makes, from two that stand side by side
    ('S', 'NP', 'VP'),         # a sentence: a noun phrase, then a verb phrase
    ('NP', 'Det', 'N'),        # the girl
    ('NP', 'NP', 'PP'),        # the man with the glass
    ('VP', 'V', 'NP'),         # saw the man
    ('VP', 'VP', 'PP'),        # saw the man, with the glass
    ('PP', 'P', 'NP'),         # with the glass
]
WORDS = {
    'the': {'Det'}, 'a': {'Det'},
    'girl': {'N'}, 'man': {'N'}, 'boat': {'N'}, 'net': {'N'}, 'harbour': {'N'}, 'glass': {'N'},
    'saw': {'V'}, 'mended': {'V'}, 'sold': {'V'},
    'with': {'P'}, 'in': {'P'}, 'near': {'P'},
}


def chart(words):
    n = len(words)
    table = {}
    for i, word in enumerate(words):
        table[i, i + 1] = set(WORDS.get(word, set()))
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length
            table[i, j] = set()
            for cut in range(i + 1, j):
                for made, first, second in RULES:
                    if first in table[i, cut] and second in table[cut, j]:
                        table[i, j].add(made)
    return table


def recognise(sentence):
    words = sentence.split()
    return bool(words) and 'S' in chart(words).get((0, len(words)), set())
```
```python answer keeps-what-is-something
RULES = [
    ('S', 'NP', 'VP'), ('NP', 'Det', 'N'), ('NP', 'NP', 'PP'),
    ('VP', 'V', 'NP'), ('VP', 'VP', 'PP'), ('PP', 'P', 'NP'),
]
WORDS = {
    'the': {'Det'}, 'a': {'Det'},
    'girl': {'N'}, 'man': {'N'}, 'boat': {'N'}, 'net': {'N'}, 'harbour': {'N'}, 'glass': {'N'},
    'saw': {'V'}, 'mended': {'V'}, 'sold': {'V'},
    'with': {'P'}, 'in': {'P'}, 'near': {'P'},
}


def chart(words):
    n = len(words)
    table = {}
    for i, word in enumerate(words):
        table[i, i + 1] = set(WORDS.get(word, set()))
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length
            for cut in range(i + 1, j):
                for made, first, second in RULES:
                    if first in table.get((i, cut), set()) and second in table.get((cut, j), set()):
                        table.setdefault((i, j), set()).add(made)
    return table


def recognise(sentence):
    words = sentence.split()
    return bool(words) and 'S' in chart(words).get((0, len(words)), set())
```

## The chart, by hand
Fill the chart of `the girl saw a boat` on paper, before the program does. There are five words, so fifteen pieces. Begin with the five of one word, then the four of two, and so on up to the whole.

Here is the same filling, done for another sentence, a piece at a time. Play it, then do yours by hand.

```sim
// A chart filled for a sentence, one piece at a time, the shortest first. Each box is a piece of the sentence, from its left word along
// its row; what it can be is written in it, and an empty box can be nothing. Watch the boxes of two words fill from those of one, and
// the sentence come out at the top, as S, or not at all.
simContract(
  {
    model: {
      meta: {
        params: [
          {
            name: 'sentence',
            kind: 'choice',
            default: 'the man sold the net in the harbour',
            options: ['the man sold the net in the harbour', 'a girl near the boat mended a net', 'the man sold the net the'],
            says: 'The words to parse',
          },
        ],
        measures: [{ name: 'filled' }, { name: 'something' }],
      },
      init(params) {
        const words = params.sentence.split(' ');
        const kinds = { the: 'Det', a: 'Det', girl: 'N', man: 'N', boat: 'N', net: 'N', harbour: 'N', glass: 'N', saw: 'V', mended: 'V', sold: 'V', with: 'P', in: 'P', near: 'P' };
        const order = [];
        for (let length = 2; length <= words.length; length += 1) for (let i = 0; i + length <= words.length; i += 1) order.push([i, i + length]);
        const table = Object.fromEntries(words.map((word, i) => [`${i},${i + 1}`, [kinds[word]]]));
        return { words, order, table, done: 0, last: null };
      },
      step(state) {
        if (state.done >= state.order.length) return state.last === null ? state : { ...state, last: null };
        const rules = [['S', 'NP', 'VP'], ['NP', 'Det', 'N'], ['NP', 'NP', 'PP'], ['VP', 'V', 'NP'], ['VP', 'VP', 'PP'], ['PP', 'P', 'NP']];
        const [i, j] = state.order[state.done];
        const made = new Set();
        for (let cut = i + 1; cut < j; cut += 1)
          for (const [symbol, left, right] of rules) if (state.table[`${i},${cut}`].includes(left) && state.table[`${cut},${j}`].includes(right)) made.add(symbol);
        return { ...state, table: { ...state.table, [`${i},${j}`]: [...made] }, done: state.done + 1, last: [i, j] };
      },
      measures: (state) => ({ filled: state.done, something: Object.entries(state.table).filter(([key, made]) => made.length && key.split(',')[1] - key.split(',')[0] > 1).length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const n = state.words.length;
        const wide = (view.width - 24) / n;
        c.font = '12px sans-serif';
        // Where a word is longer than its place, every second one stands lower.
        const lower = state.words.slice(0, -1).some((word) => c.measureText(word).width + 4 > wide) ? 14 : 0;
        const tall = Math.min(34, (view.height - 60 - lower) / n);
        const floor = view.height - 30 - lower;
        for (let length = 1; length <= n; length += 1)
          for (let i = 0; i + length <= n; i += 1) {
            const made = state.table[`${i},${i + length}`];
            const x = 12 + i * wide + ((length - 1) * wide) / 2;
            const y = floor - length * tall;
            const lit = state.last && state.last[0] === i && state.last[1] === i + length;
            c.strokeStyle = lit ? view.look.accent : view.look.line;
            c.lineWidth = lit ? 2 : 1;
            c.strokeRect(x + 2, y + 2, wide - 4, tall - 4);
            if (made && made.length) {
              c.fillStyle = made.includes('S') ? view.look.tints.green : view.look.ink;
              c.fillText(made.join(' '), x + 6, y + tall / 2 + 4);
            }
          }
        c.fillStyle = view.look.dim;
        state.words.forEach((word, i) => c.fillText(word, Math.min(12 + i * wide + 4, view.width - 3 - c.measureText(word).width), floor + 16 + lower * (i % 2)));
        const whole = state.table[`0,${n}`];
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = whole === undefined ? `${state.done} of ${state.order.length} pieces filled.` : whole.includes('S') ? 'The whole can be S: a sentence.' : 'The whole cannot be S: no sentence.';
        c.fillText(said, 12, 16);
      },
      says: (state) => `${state.done} of ${state.order.length} pieces of the chart filled.`,
    },
  },
  { title: 'Filling the chart', steps: 30, rate: 2, charts: ['something'] },
);
```


Most pieces can be nothing: `girl saw` is no symbol, as no rule makes anything from `N` and then `V`.

> **Then.** Write in `BY_HAND` every piece of two words or more that can be something: its `(i, j)`, and the set of what it can be. Then run it, and see whether the program agrees.

```python start byhand.py on
BY_HAND = {(0, 5): {'S'}}

found = chart('the girl saw a boat'.split())
longer = {piece: what for piece, what in found.items() if what and piece[1] > piece[0] + 1}
print('the program:', longer)
print('by hand:    ', BY_HAND)
```
```python tests
_found = chart('the girl saw a boat'.split())
check('every piece that is something', lambda: BY_HAND, {piece: what for piece, what in _found.items() if what and piece[1] - piece[0] > 1})
check('girl saw is nothing', lambda: (1, 3) not in BY_HAND)
```
```done
Of the ten pieces of two words or more, four are something: two noun phrases, a verb phrase, and the sentence. The other six stay empty, and they are cut at every place all the same.
```
```python answer
RULES = [                      # each: what it makes, from two that stand side by side
    ('S', 'NP', 'VP'),         # a sentence: a noun phrase, then a verb phrase
    ('NP', 'Det', 'N'),        # the girl
    ('NP', 'NP', 'PP'),        # the man with the glass
    ('VP', 'V', 'NP'),         # saw the man
    ('VP', 'VP', 'PP'),        # saw the man, with the glass
    ('PP', 'P', 'NP'),         # with the glass
]
WORDS = {
    'the': {'Det'}, 'a': {'Det'},
    'girl': {'N'}, 'man': {'N'}, 'boat': {'N'}, 'net': {'N'}, 'harbour': {'N'}, 'glass': {'N'},
    'saw': {'V'}, 'mended': {'V'}, 'sold': {'V'},
    'with': {'P'}, 'in': {'P'}, 'near': {'P'},
}


def chart(words):
    n = len(words)
    table = {}
    for i, word in enumerate(words):
        table[i, i + 1] = set(WORDS.get(word, set()))
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length
            table[i, j] = set()
            for cut in range(i + 1, j):
                for made, first, second in RULES:
                    if first in table[i, cut] and second in table[cut, j]:
                        table[i, j].add(made)
    return table


def recognise(sentence):
    words = sentence.split()
    return bool(words) and 'S' in chart(words).get((0, len(words)), set())

BY_HAND = {(0, 2): {'NP'}, (3, 5): {'NP'}, (2, 5): {'VP'}, (0, 5): {'S'}}
```

## One sentence, many trees
`the girl saw the man with the glass`. Who had the glass? Either the girl saw with it, or the man was holding it. The grammar allows both: the `PP` hangs on the verb phrase or on the noun phrase. That is two **trees** for one sentence.

```diagram
title: One tree: the girl saw the man, and saw with the glass
s1(S):::0 --> np1(NP: the girl):::1
s1 --> vp1(VP):::2
vp1 --> vp2(VP: saw the man):::2
vp1 --> pp1(PP: with the glass):::3
```

```diagram
title: The other tree: the man with the glass is who she saw
s2(S):::0 --> np2(NP: the girl):::1
s2 --> vp3(VP):::2
vp3 --> v3(V: saw):::2
vp3 --> np3(NP):::1
np3 --> np4(NP: the man):::1
np3 --> pp2(PP: with the glass):::3
```


Each more `PP` can hang on more places. With one, there are two trees. Add `in the boat`, and there are five. Add `near the harbour` too: how many? Write it in `GUESS` before you run it.

> **Then.** Write `parses(sentence)`: how many trees make the sentence. Keep a count in each piece of the chart, in place of a set: the ways each symbol can make it. For a piece of one word that is 1. A rule's ways are the left half's ways times the right half's.

```python start trees.py on
GUESS = None


def parses(sentence):
    return 1 if recognise(sentence) else 0


ONE = 'the girl saw the man with the glass'
for more in ('', ' in the boat', ' near the harbour', ' near the harbour', ' with the net'):
    ONE += more
    print(parses(ONE), ' ', ONE)
```
```python tests
check('decided before it ran', lambda: GUESS is not None)
check('one tree', lambda: parses('the girl saw a boat'), 1)
check('who had the glass', lambda: parses('the girl saw the man with the glass'), 2)
check('in the boat too', lambda: parses('the girl saw the man with the glass in the boat'), 5)
check('three pieces after it', lambda: parses('the girl saw the man with the glass in the boat near the harbour'), 14)
check('no sentence', lambda: parses('girl the saw'), 0)
check('a piece on the subject', lambda: parses('the man in the boat saw a girl'), 1)
check('something, and no sentence', lambda: parses('the man with the glass'), 0)
check('the guess', lambda: GUESS, 14)
```
```done
2, 5, 14, 42, 132: each piece more multiplies the trees, and by more each time. A parser cannot just find a tree: it has to choose one, and the grammar alone cannot say which. Chances learnt from text, or meaning, have to.
```
```python answer
RULES = [                      # each: what it makes, from two that stand side by side
    ('S', 'NP', 'VP'),         # a sentence: a noun phrase, then a verb phrase
    ('NP', 'Det', 'N'),        # the girl
    ('NP', 'NP', 'PP'),        # the man with the glass
    ('VP', 'V', 'NP'),         # saw the man
    ('VP', 'VP', 'PP'),        # saw the man, with the glass
    ('PP', 'P', 'NP'),         # with the glass
]
WORDS = {
    'the': {'Det'}, 'a': {'Det'},
    'girl': {'N'}, 'man': {'N'}, 'boat': {'N'}, 'net': {'N'}, 'harbour': {'N'}, 'glass': {'N'},
    'saw': {'V'}, 'mended': {'V'}, 'sold': {'V'},
    'with': {'P'}, 'in': {'P'}, 'near': {'P'},
}


def chart(words):
    n = len(words)
    table = {}
    for i, word in enumerate(words):
        table[i, i + 1] = set(WORDS.get(word, set()))
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length
            table[i, j] = set()
            for cut in range(i + 1, j):
                for made, first, second in RULES:
                    if first in table[i, cut] and second in table[cut, j]:
                        table[i, j].add(made)
    return table


def recognise(sentence):
    words = sentence.split()
    return bool(words) and 'S' in chart(words).get((0, len(words)), set())


def parses(sentence):
    words = sentence.split()
    n = len(words)
    count = {}
    for i, word in enumerate(words):
        count[i, i + 1] = {symbol: 1 for symbol in WORDS.get(word, set())}
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length
            count[i, j] = {}
            for cut in range(i + 1, j):
                for made, first, second in RULES:
                    ways = count[i, cut].get(first, 0) * count[cut, j].get(second, 0)
                    if ways:
                        count[i, j][made] = count[i, j].get(made, 0) + ways
    return count.get((0, n), {}).get('S', 0)


GUESS = 14
```

# On your own: who kept the log
## Two keepers, one lamp
A lighthouse had two keepers, who took turns. Each wrote a line in the log at every watch. They wrote of the same sea, the same wind and the same lamp, in nearly the same words, and never signed a line.

Their ways differ all the same. The first writes the thing, then how it is: `sea calm`. The second writes how it is, then the thing: `calm sea`. One watches the gulls, and the other counts ships.

Ten lines of each are known to be theirs, in `LOG_A` and `LOG_B`. Ten more are in `HELD`, with the keeper who wrote each. You will sort them two ways, once by pairs of words and once by bags, and find the lines where the bags cannot tell.

```diagram
across
title: Two ways to say who wrote a line
line[A line of the log]:::7 -- its pairs --> pairs(Each keeper's model of pairs):::0
pairs -- less surprised --> one{A or B}:::3
line -- its bag --> bags(Naive Bayes on bags):::1
bags -- the larger score --> other{A or B}:::3
```


Nothing else is given. Everything in it is yours.
<!-- cell -->
## What to write
- `NEXT`: every word of both logs, and `</s>`.
- `model(lines)`: the counts of word pairs, each line between `<s>` and `</s>`, in any form.
- `perplexity(m, line)`: under the model `m`, one added to every count, over each word and the `</s>`.
- `by_pairs(line)`: `'A'` or `'B'`, whose model is less surprised.
- `by_bag(line)`: naive Bayes on bags, each word once in a line, one added, over both logs' words. Other words are left out; the keepers are equally likely. As in `by_pairs`, a tie goes to `'A'`.
- `share_right(judge, lines)`: the share of `(line, keeper)` that `judge` gets right.
- `muddled(lines)`: the text of each line the bags sort wrong and the pairs right.

**In practice.** Telling writers apart by their habits with words is called stylometry. It often counts small words, such as "the" and "of", that writers use without thinking: they change little with the subject.

> **Try it.** Write all seven. Before you run it, decide which way will sort `oil low` right.

```python start keepers.py
# The two logs and the held-back lines are given. Write NEXT, model, perplexity, by_pairs, by_bag,
# share_right and muddled, and try them out here.

LOG_A = [
    'sea calm and wind light', 'wind from the north and sea rough',
    'lamp lit at dusk and gulls on the rocks', 'fog thick at dawn and sea calm',
    'rain heavy and wind from the west', 'gulls loud at dawn',
    'lamp cleaned and oil low', 'sea rough and rain heavy',
    'wind light from the south', 'oil low and lamp lit at dusk',
]
LOG_B = [
    'calm sea and light wind', 'rough sea and a north wind',
    'at dusk lit the lamp and two ships passed', 'at dawn thick fog and calm sea',
    'heavy rain and a west wind', 'two ships passed at dawn',
    'cleaned the lamp and low oil', 'rough sea and heavy rain',
    'light south wind', 'low oil and at dusk lit the lamp',
]
HELD = [
    ('wind light and sea calm', 'A'), ('light wind and calm sea', 'B'),
    ('rain heavy at dawn', 'A'), ('heavy rain at dawn', 'B'),
    ('gulls on the rocks at dusk', 'A'), ('two ships passed at dusk', 'B'),
    ('sea rough and fog thick', 'A'), ('rough sea and thick fog', 'B'),
    ('oil low', 'A'), ('low oil', 'B'),
]
```
```python tests
check('the words that may come next', lambda: (len(NEXT), '</s>' in NEXT, '<s>' in NEXT), (32, True, False))
check('the first keeper, sea calm', lambda: round(perplexity(model(LOG_A), 'sea calm'), 6), 14.187942)
check('the second keeper, sea calm', lambda: round(perplexity(model(LOG_B), 'sea calm'), 6), 37.182927)
check('a line of the first keeper', lambda: by_pairs('sea calm'), 'A')
check('a line of the second keeper', lambda: by_pairs('calm sea'), 'B')
check('how often a pair came, and not only whether', lambda: by_pairs('wind'), 'B')
check('gulls are the first keeper\'s', lambda: by_bag('gulls'), 'A')
check('ships are the second\'s', lambda: by_bag('two ships'), 'B')
check('a word twice in a line counts once', lambda: by_bag('two and two from the south'), 'A')
check('one added to every count', lambda: by_bag('two loud ships on rocks'), 'B')
check('both logs\' words, for each keeper', lambda: by_bag('the lamp lit at dusk and sea calm and wind light and oil low'), 'A')
check('a bag does not see the order', lambda: by_bag('oil low') == by_bag('low oil'))
check('a tie goes to A', lambda: by_bag('zebra'), 'A')
check('by pairs, held back', lambda: share_right(by_pairs, HELD), 1.0)
check('by bags, held back', lambda: share_right(by_bag, HELD), 0.6)
check('a share of however many lines', lambda: share_right(lambda line: 'A', HELD[:5]), 0.6)
check('where the bags are right, nothing', lambda: muddled([('oil low', 'B')]), [])
check('the pairs have to be right', lambda: muddled([('gulls', 'B')]), [])
check('where the bags cannot tell', lambda: muddled(HELD), ['wind light and sea calm', 'rain heavy at dawn', 'sea rough and fog thick', 'oil low'])
```
```done
The pairs sort all ten, and the bags six: every line where only the order tells is given to the same keeper as its twin. You built a smoothed model of pairs, its perplexity, and a sorter of bags, with nothing to lean on.
```
```python answer
import math

LOG_A = [
    'sea calm and wind light', 'wind from the north and sea rough',
    'lamp lit at dusk and gulls on the rocks', 'fog thick at dawn and sea calm',
    'rain heavy and wind from the west', 'gulls loud at dawn',
    'lamp cleaned and oil low', 'sea rough and rain heavy',
    'wind light from the south', 'oil low and lamp lit at dusk',
]
LOG_B = [
    'calm sea and light wind', 'rough sea and a north wind',
    'at dusk lit the lamp and two ships passed', 'at dawn thick fog and calm sea',
    'heavy rain and a west wind', 'two ships passed at dawn',
    'cleaned the lamp and low oil', 'rough sea and heavy rain',
    'light south wind', 'low oil and at dusk lit the lamp',
]
HELD = [
    ('wind light and sea calm', 'A'), ('light wind and calm sea', 'B'),
    ('rain heavy at dawn', 'A'), ('heavy rain at dawn', 'B'),
    ('gulls on the rocks at dusk', 'A'), ('two ships passed at dusk', 'B'),
    ('sea rough and fog thick', 'A'), ('rough sea and thick fog', 'B'),
    ('oil low', 'A'), ('low oil', 'B'),
]
NEXT = sorted({word for line in LOG_A + LOG_B for word in line.split()} | {'</s>'})


def model(lines):
    pairs, before = {}, {}
    for line in lines:
        words = ['<s>'] + line.split() + ['</s>']
        for a, b in zip(words, words[1:]):
            pairs[a, b] = pairs.get((a, b), 0) + 1
            before[a] = before.get(a, 0) + 1
    return pairs, before


def perplexity(m, line):
    pairs, before = m
    words = ['<s>'] + line.split() + ['</s>']
    total = 0.0
    for a, b in zip(words, words[1:]):
        total -= math.log((pairs.get((a, b), 0) + 1) / (before.get(a, 0) + len(NEXT)))
    return math.exp(total / (len(words) - 1))


MODELS = {'A': model(LOG_A), 'B': model(LOG_B)}


def by_pairs(line):
    return min('AB', key=lambda who: perplexity(MODELS[who], line))


def by_bag(line):
    vocab = set(NEXT) - {'</s>'}

    def score(lines):
        counts = {}
        for one in lines:
            for word in set(one.split()):
                counts[word] = counts.get(word, 0) + 1
        total = sum(counts.values())
        found = [word for word in set(line.split()) if word in vocab]
        return sum(math.log((counts.get(word, 0) + 1) / (total + len(vocab))) for word in found)

    return 'A' if score(LOG_A) >= score(LOG_B) else 'B'


def share_right(judge, lines):
    return sum(judge(line) == who for line, who in lines) / len(lines)


def muddled(lines):
    return [line for line, who in lines if by_bag(line) != who and by_pairs(line) == who]
```

## A grammar for each keeper
The pairs knew the keepers' habits only by counting. A grammar can say them outright. The first keeper's lines are `S → N Adj`, made from a noun and then an adjective, such as `calm`: `('S', 'N', 'Adj')` in the program. One `S` may follow another after `and`: `And` is that word, and `More` is `and` with the `S` after it. The second keeper's are the same, but `S → Adj N`.

`KINDS` says what each word can be. An empty line, and lines with other words, such as `at dawn`, are said by neither grammar.

> **Further.** Write `accepts(rules, line)`: whether the rules make the whole line, with a chart as in the lesson on grammars. Then write `grammar_says(line)`: `'A'` where only the first grammar makes it, `'B'` where only the second does, and `None` otherwise.

```python start grammars.py on
KINDS = {
    'sea': {'N'}, 'wind': {'N'}, 'rain': {'N'}, 'fog': {'N'}, 'oil': {'N'},
    'calm': {'Adj'}, 'light': {'Adj'}, 'rough': {'Adj'},
    'heavy': {'Adj'}, 'thick': {'Adj'}, 'low': {'Adj'},
    'and': {'And'},
}
RULES_A = [('S', 'N', 'Adj'), ('S', 'S', 'More'), ('More', 'And', 'S')]    # sea calm and wind light
RULES_B = [('S', 'Adj', 'N'), ('S', 'S', 'More'), ('More', 'And', 'S')]    # calm sea and light wind


# Write accepts and grammar_says here.
```
```python tests
check('the first keeper\'s way', lambda: accepts(RULES_A, 'wind light and sea calm'), True)
check('not the second\'s', lambda: accepts(RULES_B, 'wind light and sea calm'), False)
check('two words', lambda: (grammar_says('oil low'), grammar_says('low oil')), ('A', 'B'))
check('three parts', lambda: grammar_says('fog thick and rain heavy and sea rough'), 'A')
check('both ways in one line', lambda: grammar_says('sea calm and light wind'), None)
check('the other way in the middle', lambda: grammar_says('sea calm and light wind and rain heavy'), None)
check('a word neither knows', lambda: grammar_says('rain heavy at dawn'), None)
check('a line that ends too soon', lambda: grammar_says('sea calm and'), None)
check('nothing', lambda: grammar_says(''), None)
check('the held-back lines', lambda: [grammar_says(line) for line, _ in HELD], ['A', 'B', None, None, None, None, 'A', 'B', 'A', 'B'])
```
```done
Where it has a rule, the grammar is certain and right. Where it has none, it says nothing at all, as at sixteen of the twenty lines in the logs. Counting is never so sure, and never silent. That is much of why counting won over grammars written by hand, until networks came.
```
```python answer
import math

LOG_A = [
    'sea calm and wind light', 'wind from the north and sea rough',
    'lamp lit at dusk and gulls on the rocks', 'fog thick at dawn and sea calm',
    'rain heavy and wind from the west', 'gulls loud at dawn',
    'lamp cleaned and oil low', 'sea rough and rain heavy',
    'wind light from the south', 'oil low and lamp lit at dusk',
]
LOG_B = [
    'calm sea and light wind', 'rough sea and a north wind',
    'at dusk lit the lamp and two ships passed', 'at dawn thick fog and calm sea',
    'heavy rain and a west wind', 'two ships passed at dawn',
    'cleaned the lamp and low oil', 'rough sea and heavy rain',
    'light south wind', 'low oil and at dusk lit the lamp',
]
HELD = [
    ('wind light and sea calm', 'A'), ('light wind and calm sea', 'B'),
    ('rain heavy at dawn', 'A'), ('heavy rain at dawn', 'B'),
    ('gulls on the rocks at dusk', 'A'), ('two ships passed at dusk', 'B'),
    ('sea rough and fog thick', 'A'), ('rough sea and thick fog', 'B'),
    ('oil low', 'A'), ('low oil', 'B'),
]
NEXT = sorted({word for line in LOG_A + LOG_B for word in line.split()} | {'</s>'})


def model(lines):
    pairs, before = {}, {}
    for line in lines:
        words = ['<s>'] + line.split() + ['</s>']
        for a, b in zip(words, words[1:]):
            pairs[a, b] = pairs.get((a, b), 0) + 1
            before[a] = before.get(a, 0) + 1
    return pairs, before


def perplexity(m, line):
    pairs, before = m
    words = ['<s>'] + line.split() + ['</s>']
    total = 0.0
    for a, b in zip(words, words[1:]):
        total -= math.log((pairs.get((a, b), 0) + 1) / (before.get(a, 0) + len(NEXT)))
    return math.exp(total / (len(words) - 1))


MODELS = {'A': model(LOG_A), 'B': model(LOG_B)}


def by_pairs(line):
    return min('AB', key=lambda who: perplexity(MODELS[who], line))


def by_bag(line):
    vocab = set(NEXT) - {'</s>'}

    def score(lines):
        counts = {}
        for one in lines:
            for word in set(one.split()):
                counts[word] = counts.get(word, 0) + 1
        total = sum(counts.values())
        found = [word for word in set(line.split()) if word in vocab]
        return sum(math.log((counts.get(word, 0) + 1) / (total + len(vocab))) for word in found)

    return 'A' if score(LOG_A) >= score(LOG_B) else 'B'


def share_right(judge, lines):
    return sum(judge(line) == who for line, who in lines) / len(lines)


def muddled(lines):
    return [line for line, who in lines if by_bag(line) != who and by_pairs(line) == who]

KINDS = {
    'sea': {'N'}, 'wind': {'N'}, 'rain': {'N'}, 'fog': {'N'}, 'oil': {'N'},
    'calm': {'Adj'}, 'light': {'Adj'}, 'rough': {'Adj'},
    'heavy': {'Adj'}, 'thick': {'Adj'}, 'low': {'Adj'},
    'and': {'And'},
}
RULES_A = [('S', 'N', 'Adj'), ('S', 'S', 'More'), ('More', 'And', 'S')]    # sea calm and wind light
RULES_B = [('S', 'Adj', 'N'), ('S', 'S', 'More'), ('More', 'And', 'S')]    # calm sea and light wind


def accepts(rules, line):
    words = line.split()
    n = len(words)
    if not n or any(word not in KINDS for word in words):
        return False
    table = {(i, i + 1): set(KINDS[word]) for i, word in enumerate(words)}
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length
            table[i, j] = set()
            for cut in range(i + 1, j):
                for made, first, second in rules:
                    if first in table[i, cut] and second in table[cut, j]:
                        table[i, j].add(made)
    return 'S' in table[0, n]


def grammar_says(line):
    a, b = accepts(RULES_A, line), accepts(RULES_B, line)
    return 'A' if a and not b else 'B' if b and not a else None
```
