workspace: probml | Probability for ML
project: probml4 | 4 · Surprise and loss
joins: prob | Probability and statistics

# How surprising was that?
## Halvings, counted
A model gave `sat` a chance of 0.2, and `sat` came. How surprised should the model be? More than if it had said 0.9.

**Surprise** puts a number on it: count how often 1 must be halved to get down to the chance.

- Chance 1: no halving. Surprise 0, for what was sure.
- Chance 1/2: one halving. That is 1 **bit** of surprise.
- Chance 1/8: three halvings, 3 bits.

`math.log2` does the counting. It says how many doublings make a number from 1: 3 for 8, and -1 for 1/2, since a halving is a doubling undone. So the surprise is `-math.log2(p)`, for the chances in between too.

The chance of two words in a row is the first's chance times the second's given the first. So their surprises add.

| Chance | Surprise, in bits |
|---:|---:|
| 1 | 0 |
| 0.9 | 0.152 |
| 0.5 | 1 |
| 0.25 | 2 |
| 0.125 | 3 |
| 0.0625 | 4 |
| 0.01 | 6.644 |

**In practice.** Programs that run a model can often show the log probability of each word it wrote: its surprise with the sign turned round, often in another unit. A word far below 0 is one the model itself gave little chance, a reason to check it.

> **Try it.** Write `surprise(p)`, and watch it fall along the line.

```python start surprise.py id=probml4-surprise-py
import math  # brings in more to reckon with, such as `math.log2`


# How surprising it is that something with the chance p came, in bits.
def surprise(p):
    return 0


# Minus 0 is a number of its own in Python, -0.0, and `+ 0` makes it a plain 0.
for p in [1, 0.5, 0.125, 0.9, 0.2]:
    print('chance', p, 'surprise', f'{surprise(p) + 0:.3f}', 'bits')
# `the` came with the chance 0.5, and then `sat` with the chance 0.2 given `the`.
print('0.5 and then 0.2:', f'{surprise(0.5 * 0.2):.3f}', 'bits')

for i in range(1, 21):  # i goes from 1 to 20: the end is not one of them
    p = i / 20
    print('@line surprise', p, surprise(p))
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _apart():
    both, first, second = surprise(0.5 * 0.2), surprise(0.5), surprise(0.2)
    return None if None in (both, first, second) else _rounded(both - first - second)


check('what was sure is no surprise', lambda: _rounded(surprise(1)), 0.0)
check('a chance of 1/2 is 1 bit', lambda: _rounded(surprise(0.5)), 1.0)
check('a chance of 1/8 is 3 bits', lambda: _rounded(surprise(0.125)), 3.0)
check('a chance of 0.2', lambda: _rounded(surprise(0.2)), 2.3219)
check('a chance of 0.9', lambda: _rounded(surprise(0.9)), 0.152)
check('for two words in a row the surprises add', _apart, 0.0)
```
```done
A model that is sure and right is hardly surprised. One that gave what came a small chance pays for it in bits.
```
```python answer
import math


def surprise(p):
    return -math.log2(p)


for p in [1, 0.5, 0.125, 0.9, 0.2]:
    print('chance', p, 'surprise', f'{surprise(p) + 0:.3f}', 'bits')
print('0.5 and then 0.2:', f'{surprise(0.5 * 0.2):.3f}', 'bits')

for i in range(1, 21):
    p = i / 20
    print('@line surprise', p, surprise(p))
```

## A sure mistake
What if the model gave the word that came the chance 0? It said the word was impossible, and the word came. Python's own `math.log2(0)` stops with an error. The tools that models are trained with go on there, and so does `log2` below. Decide what `surprise(0)` gives, then run.

One such word, and the surprise of a whole text is endless along with it. Training code guards against this: no chance is taken as smaller than a tiny number, such as `1e-12`.

> **Then.** Write your guess in `AT_ZERO`: a number, or `math.inf` for one without end. Then write `guarded(p)`: the surprise, with that guard.

```python start guard.py on
# math.log2, but that it goes on at 0. However often 1 is halved it is never 0, so no number of
# doublings will do: it gives minus infinity, which Python writes -math.inf.
def log2(p):
    if p == 0:
        return -math.inf
    return math.log2(p)


# The surprise as it was, with that logarithm.
def surprise(p):
    return -log2(p)


# Decided before the run: what surprise(0) gives.
AT_ZERO = None


# The surprise at p, where no chance counts as smaller than 1e-12.
def guarded(p):
    return surprise(p)


print('surprise(0) is', surprise(0))
print('guarded(0) is ', guarded(0))
```
```python tests
from math import floor as _floor, inf as _inf, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


check('what surprise(0) gives', lambda: AT_ZERO, _inf)
check('guarded at 0', lambda: _rounded(guarded(0)), 39.8631)
check('guarded below the guard', lambda: _rounded(guarded(1e-20)), 39.8631)
check('guarded leaves the rest alone', lambda: _rounded([guarded(0.5), guarded(0.125), guarded(1)]), [1, 3, 0])
```
```done
`inf`, and with the guard about 40 bits: a heavy price, but one that can be paid. Saying never is the costliest thing a model can get wrong.
```
```python answer
import math


def log2(p):
    if p == 0:
        return -math.inf
    return math.log2(p)


def surprise(p):
    return -log2(p)


AT_ZERO = math.inf


def guarded(p):
    return surprise(max(p, 1e-12))
```

# Entropy
## The surprise of a whole hat
Surprise is for one word that came. How surprising is a whole hat, before anything is drawn?

Take the average. A word's surprise counts as often as the word comes, so multiply it by the word's chance, and add up. Such an average is an expected value, as in Chance in numbers. This one is the **entropy** of the hat, in bits.

- A coin, 0.5 and 0.5: 1 bit.
- Four words alike: 2 bits. No word is a better guess than another.
- One word sure: 0 bits. Nothing is left to learn.

Flat chances have a high entropy, sharp ones a low one.

A word with chance 0 never comes, so it adds nothing. Leave it out: the computer cannot multiply 0 by its endless surprise.

**In practice.** Having people label examples takes time. Active learning asks them first about the examples a model is least sure of, and a high entropy in its chances is one way to find those. Examples where the model is sure and wrong are missed.

> **Try it.** Write `entropy(chances)`. The line is a coin's, for each chance of heads.

```python start entropy.py id=probml4-entropy-py
import math


def surprise(p):
    return -math.log2(p)


# The surprise that a draw with these chances brings on average, in bits.
# For the hat of 0.5, 0.3 and 0.2: 0.5 * 1 + 0.3 * 1.737 + 0.2 * 2.322 = 1.485
# Do not ask for surprise(0): math.log2(0) stops Python with an error.
def entropy(chances):
    return 0


print('a coin      ', f'{entropy([0.5, 0.5]):.3f}')
print('four alike  ', f'{entropy([0.25, 0.25, 0.25, 0.25]):.3f}')
print('the hat     ', f'{entropy([0.5, 0.3, 0.2]):.3f}')
print('nearly sure ', f'{entropy([0.98, 0.01, 0.01]):.3f}')
print('sure        ', f'{entropy([1, 0, 0]):.3f}')

for i in range(21):
    heads = i / 20
    print('@line entropy-of-a-coin', heads, entropy([heads, 1 - heads]))
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


check('a coin is 1 bit', lambda: _rounded(entropy([0.5, 0.5])), 1.0)
check('four words alike are 2 bits', lambda: _rounded(entropy([0.25, 0.25, 0.25, 0.25])), 2.0)
check('the hat of 0.5, 0.3 and 0.2', lambda: _rounded(entropy([0.5, 0.3, 0.2])), 1.4855)
check('a coin that lands heads 9 times in 10', lambda: _rounded(entropy([0.9, 0.1])), 0.469)
check('a half and two quarters', lambda: _rounded(entropy([0.5, 0.25, 0.25])), 1.5)
check('one word sure is 0 bits', lambda: _rounded(entropy([1, 0, 0])), 0.0)
check('a word that never comes adds nothing', lambda: _rounded(entropy([0.5, 0, 0.5])), 1.0)
```
```done
Flat chances, high entropy: the model is unsure. Sharp chances, low entropy: it has made up its mind.
```
```python answer
import math


def surprise(p):
    return -math.log2(p)


def entropy(chances):
    return sum([p * surprise(p) for p in chances if p > 0])


print('a coin      ', f'{entropy([0.5, 0.5]):.3f}')
print('four alike  ', f'{entropy([0.25, 0.25, 0.25, 0.25]):.3f}')
print('the hat     ', f'{entropy([0.5, 0.3, 0.2]):.3f}')
print('nearly sure ', f'{entropy([0.98, 0.01, 0.01]):.3f}')
print('sure        ', f'{entropy([1, 0, 0]):.3f}')

for i in range(21):
    heads = i / 20
    print('@line entropy-of-a-coin', heads, entropy([heads, 1 - heads]))
```

## Which hat is the most unsure?
Four words alike are as unsure as four words can be: 2 bits. Here are three other hats of four words. One gives two words a half each. One leans a little more on each word than the next. One gives a single word 0.7.

Which is the least sure, and which the most? Decide before you run it.

![Three hats of four words each: halves, leaning and one](figures/hats.svg)

> **Then.** Put the three names in `ORDER`, the highest entropy first.

```python start unsure.py on
# A table in braces gives each name a value: hats['one'] is the list beside 'one'.
hats = {
    'halves': [0.5, 0.5, 0, 0],
    'leaning': [0.4, 0.3, 0.2, 0.1],
    'one': [0.7, 0.1, 0.1, 0.1],
}

# Decided before the run: the names of the hats, each in quotes, the highest entropy first.
ORDER = []

for name, chances in hats.items():  # each name of the table with its value
    print(f'{name:<8}', f'{entropy(chances):.3f}', 'bits')
```
```python tests
check('the order you decided', lambda: list(ORDER), ['leaning', 'one', 'halves'])
check('and the entropies agree', lambda: sorted(ORDER, key=lambda name: entropy(hats[name]), reverse=True) == list(ORDER))
```
```done
The halves are least unsure, at 1 bit: two words are left out entirely, and that rules out the most. The other two leave every word some chance, and are less sure, though both lean.
```
```python answer
import math


def surprise(p):
    return -math.log2(p)


def entropy(chances):
    return sum([p * surprise(p) for p in chances if p > 0])


hats = {
    'halves': [0.5, 0.5, 0, 0],
    'leaning': [0.4, 0.3, 0.2, 0.1],
    'one': [0.7, 0.1, 0.1, 0.1],
}

ORDER = ['leaning', 'one', 'halves']
```

## The dial and the entropy
Softmax has a dial for how sharp a hat is: the temperature. Entropy measures how sharp. So turn the dial, and watch the entropy.

Where can the line go? Four words can be no more unsure than all alike, and no less than one of them sure.

> **Then.** Write `entropy_at(scores, t)`: the entropy of the chances at the temperature `t`. The line is the entropy of four words, from cold to hot.

```python start dial.py on
def softmax(scores):
    largest = max(scores)
    raised = [math.exp(score - largest) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


# The entropy of the chances that these scores give at the temperature t, in bits.
def entropy_at(scores, t):
    return 0


scores = [2, 1, 0, -1]
for i in range(1, 41):  # i goes from 1 to 40: the end is not one of them
    t = i / 10
    print('@line entropy-at-a-temperature', t, entropy_at(scores, t))
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one, parts=10000):
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * parts + 0.5) / parts
    return one


_scores = [2, 1, 0, -1]
check('at 1', lambda: _rounded(entropy_at(_scores, 1)), 1.367)
check('cold', lambda: _rounded(entropy_at(_scores, 0.25)), 0.1343)
check('hot', lambda: _rounded(entropy_at(_scores, 4)), 1.9451)
check('very cold, nearly 0', lambda: _rounded(entropy_at(_scores, 0.01)), 0.0)
check('very hot, nearly 2', lambda: _rounded(entropy_at(_scores, 1000), 100), 2.0)
```
```done
From 0, one word sure, up towards 2 bits, all alike. Turning the temperature up raises the entropy, and that is all it does: the order of the words stays.
```
```python answer
import math


def surprise(p):
    return -math.log2(p)


def entropy(chances):
    return sum([p * surprise(p) for p in chances if p > 0])


def softmax(scores):
    largest = max(scores)
    raised = [math.exp(score - largest) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


def entropy_at(scores, t):
    return entropy(softmax([score / t for score in scores]))
```

# Cross-entropy
## The truth and a belief
Now there are two lists. Words really come with the chances `p`. A model believes they come with `q`.

How surprised is the model on average? A word comes as often as `p` says, and surprises the model as much as `q` says. So multiply the word's chance in `p` by its surprise in `q`, and add up. That is the **cross-entropy**.

Where the model is right, `q` is `p`, and it is the entropy of `p`. Where it is wrong it is more, never less: a wrong belief costs surprise.

So lower cross-entropy means chances nearer the truth. Pushing it down is **training**.

The truth is a coin, 0.7 for heads. The line tries beliefs from 0.05 to 0.95. Where will it be lowest? Decide, then run.

![The truth p and a belief q of the same hat: each word comes as often as p says, and surprises the model as much as q says](figures/cross.svg)

**In practice.** What the cross-entropy has above the entropy of the truth is called the KL divergence. It is also used to teach a small model from a large one: the large model's chances stand in for the truth, and training brings the divergence down.

> **Try it.** Write `surprise` again, then `cross_entropy(p, q)`.

```python start cross.py id=probml4-cross-py
import math


# You wrote this two labs ago. Write it again.
def surprise(p):
    return 0


# An `if` at the end of a list made in one line leaves out the things for which it is not so.
def entropy(chances):
    return sum([p * surprise(p) for p in chances if p > 0])


# The surprise, on average, of a model that believes q when words come with the chances p.
# With the truth 0.7 and 0.3, and the belief 0.5 and 0.5: 0.7 * 1 + 0.3 * 1 = 1
# A word that never comes adds nothing, whatever the model believes of it: leave it out.
# Its surprise may not even be asked for: math.log2(0) stops Python with an error.
def cross_entropy(p, q):
    return 0


truth = [0.7, 0.3]
print('the entropy of the truth', f'{entropy(truth):.3f}')
print('believing 0.7 and 0.3   ', f'{cross_entropy(truth, [0.7, 0.3]):.3f}')
print('believing 0.5 and 0.5   ', f'{cross_entropy(truth, [0.5, 0.5]):.3f}')
print('believing 0.1 and 0.9   ', f'{cross_entropy(truth, [0.1, 0.9]):.3f}')

for i in range(1, 20):  # i goes from 1 to 19: the end is not one of them
    heads = i / 20
    print('@line bits/cross-entropy', heads, cross_entropy(truth, [heads, 1 - heads]))
    print('@line bits/entropy-of-the-truth', heads, entropy(truth))
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _lowest():
    tried = [cross_entropy([0.7, 0.3], [i / 20, 1 - i / 20]) for i in range(1, 20)]
    return None if None in tried else _rounded(min(tried))


def _not_left_out():
    try:
        paid = cross_entropy([0.5, 0.5], [1, 0])
    except (ValueError, ArithmeticError):
        return True
    return paid is not None and paid > 10


_hat = [0.5, 0.3, 0.2]
check('surprise, written again: 1/2, 1/8 and 0.2', lambda: _rounded([surprise(p) for p in [0.5, 0.125, 0.2]]), [1, 3, 2.3219])
check('a model that is right has the entropy of the truth', lambda: _rounded(cross_entropy(_hat, _hat)), 1.4855)
check('a coin of 0.7 believed to be fair', lambda: _rounded(cross_entropy([0.7, 0.3], [0.5, 0.5])), 1.0)
check('a fair coin believed to be 0.25', lambda: _rounded(cross_entropy([0.5, 0.5], [0.25, 0.75])), 1.2075)
check('the hat believed the wrong way round', lambda: _rounded(cross_entropy(_hat, [0.2, 0.3, 0.5])), 1.8821)
check('a coin of 0.7 believed to be 0.9', lambda: _rounded(cross_entropy([0.7, 0.3], [0.9, 0.1])), 1.103)
check('one word sure, and given 1 chance in 8', lambda: _rounded(cross_entropy([0, 1, 0], [0.25, 0.125, 0.625])), 3.0)
check('a word that never comes adds nothing, though the model gives it 0 too', lambda: _rounded(cross_entropy([1, 0], [1, 0])), 0.0)
check('a word that does come is not left out where the model gives it 0', _not_left_out)
check('of the beliefs from 0.05 to 0.95, the lowest is the entropy of the truth', _lowest, 0.8813)
```
```done
The line is lowest at 0.7, where the belief is the truth, and there it touches the entropy. A model cannot do better than be right.
```
```python answer
import math


def surprise(p):
    return -math.log2(p)


def entropy(chances):
    return sum([p * surprise(p) for p in chances if p > 0])


def cross_entropy(p, q):
    return sum([comes * surprise(believed) for comes, believed in zip(p, q) if comes > 0])


truth = [0.7, 0.3]
print('the entropy of the truth', f'{entropy(truth):.3f}')
print('believing 0.7 and 0.3   ', f'{cross_entropy(truth, [0.7, 0.3]):.3f}')
print('believing 0.5 and 0.5   ', f'{cross_entropy(truth, [0.5, 0.5]):.3f}')
print('believing 0.1 and 0.9   ', f'{cross_entropy(truth, [0.1, 0.9]):.3f}')

for i in range(1, 20):
    heads = i / 20
    print('@line bits/cross-entropy', heads, cross_entropy(truth, [heads, 1 - heads]))
    print('@line bits/entropy-of-the-truth', heads, entropy(truth))
```

```python answer goes-on-at-0
import math


def surprise(p):
    if p == 0:
        return math.inf
    return -math.log2(p)


def cross_entropy(p, q):
    together = 0
    for comes, believed in zip(p, q):
        if comes > 0:
            together += comes * surprise(believed)
    return together
```
```python fails belief-of-0-left-out
import math


def surprise(p):
    return -math.log2(p)


def cross_entropy(p, q):
    return sum([comes * surprise(believed) for comes, believed in zip(p, q) if believed > 0])
```
```python fails either-0-left-out
import math


def surprise(p):
    return -math.log2(p)


def cross_entropy(p, q):
    return sum([comes * surprise(believed) for comes, believed in zip(p, q) if comes > 0 and believed > 0])
```

## A belief of 0
This model gives the third word the chance 0, and the third word does come, one time in ten. Its cross-entropy is endless: one word it called impossible outweighs all it got right.

A common mend is to **smooth** the belief, by mixing it with a flat one. A share `a` of all the chance is spread evenly over every word, and the rest goes as the belief said.

> **Then.** Write `smoothed(q, a)`. Put in `BEST` which of 0.01, 0.1, 0.3 and 0.5 gives the lowest cross-entropy here.

```python start smooth.py on
came = [0.6, 0.3, 0.1]
sure = [0.7, 0.3, 0]


# math.log2(0) stops Python with an error. This surprise goes on there, as the tools that models
# are trained with do: what was called impossible, and came, is an endless surprise, `math.inf`.
def surprise(p):
    if p == 0:
        return math.inf
    return -math.log2(p)


# The belief q, with a share a of all the chance spread evenly over every word.
def smoothed(q, a):
    return [0, 0, 0]  # placeholder: replace this line


for a in [0.01, 0.1, 0.3, 0.5]:
    print('smoothed by', a, ':', f'{cross_entropy(came, smoothed(sure, a)):.4f}', 'bits')

# The share, of the four, that gives the lowest cross-entropy.
BEST = None
```
```python tests
from math import floor as _floor, inf as _inf, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _total(row):
    return row if row is None else _rounded(sum(row))


def _kept():
    kept = [0.7, 0.3, 0]
    smoothed(kept, 0.5)
    return kept


check('smoothed by 0.1', lambda: _rounded(smoothed([0.7, 0.3, 0], 0.1)), [0.6633, 0.3033, 0.0333])
check('smoothed by 0 is as it was', lambda: _rounded(smoothed([0.7, 0.3, 0], 0)), [0.7, 0.3, 0])
check('smoothed by 1 is flat', lambda: _rounded(smoothed([1, 0, 0, 0], 1)), [0.25, 0.25, 0.25, 0.25])
check('it still adds up to 1', lambda: _total(smoothed([0.2, 0.5, 0.3], 0.4)), 1.0)
check('before it is smoothed, the cross-entropy is endless', lambda: cross_entropy(came, sure), _inf)
check('the cross-entropy is no longer endless', lambda: _rounded(cross_entropy(came, smoothed(sure, 0.1))), 1.3623)
check('the belief is left as it was', _kept, [0.7, 0.3, 0])
check('the best of the four', lambda: BEST, 0.3)
```
```done
0.3 here. Too little, and the rare word still costs much. Too much, and what the model did know is blurred away. The best share depends on how wrong the model is, so it is found by trying.
```
```python answer
import math


def cross_entropy(p, q):
    return sum([comes * surprise(believed) for comes, believed in zip(p, q) if comes > 0])


came = [0.6, 0.3, 0.1]
sure = [0.7, 0.3, 0]


def surprise(p):
    if p == 0:
        return math.inf
    return -math.log2(p)


def smoothed(q, a):
    return [(1 - a) * one + a / len(q) for one in q]


BEST = 0.3
```

# The loss of one right answer
## Only the right word counts
In training, the truth is no hat. The text itself says which word came next. That word has chance 1, and every other word 0.

Then the cross-entropy is short. Every word but the right one is multiplied by 0. What is left is the model's surprise at the right word.

That is the **loss** in training code, in two steps:

1. Softmax makes the model's scores into chances.
2. The loss is `-math.log` of the chance it gave the right word.

`math.log` is the natural logarithm. It is like `math.log2`, but counts multiplying by e where that counts doubling. Its unit is the **nat**, and 1 bit is 0.693 nats.

Sure and right costs nearly 0. Sure and wrong costs much.

```diagram
across
title: The loss of one right answer, two ways: through the chances, or straight from the scores
scores[Scores]:::0 --> soft[Softmax]:::1
soft --> chance[The chance of the right word]:::2
chance -- minus its logarithm --> loss(The loss):::3
scores -.-> lse[The log of the sum of e to each, less the right score]:::5
lse -.-> loss
```

**In practice.** In PyTorch, CrossEntropyLoss does both steps itself, so it is to be given scores and not chances. Giving it chances that softmax has already made is easy to miss: no error is shown, but the loss is wrong, and the model usually learns worse.

> **Try it.** Write `loss(scores, right)`, where `right` is the place of the word that came.

```python start loss.py id=probml4-loss-py
import math


def softmax(scores):
    largest = max(scores)
    raised = [math.exp(score - largest) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


# What a model with these scores pays when the word at the place `right` came, in nats.
def loss(scores, right):
    return 0


print('sure and right ', f'{loss([6, 0, 0, 0], 0):.3f}')
print('unsure         ', f'{loss([0, 0, 0, 0], 0):.3f}')
print('sure and wrong ', f'{loss([6, 0, 0, 0], 1):.3f}')

# The score of the right word goes up from -4 to 6, and the other three stay at 0.
for i in range(21):
    score = -4 + i / 2
    print('@line loss', score, loss([score, 0, 0, 0], 0))
```
```python tests
from math import floor as _floor, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


check('the scores 2, 1, 0 and -1 when the first word came', lambda: _rounded(loss([2, 1, 0, -1], 0)), 0.4402)
check('and when the last came', lambda: _rounded(loss([2, 1, 0, -1], 3)), 3.4402)
check('two words alike', lambda: _rounded(loss([0, 0], 1)), 0.6931)
check('four words alike', lambda: _rounded(loss([0, 0, 0, 0], 2)), 1.3863)
check('three scores when the likeliest word came', lambda: _rounded(loss([-2, 3, 0.5], 1)), 0.0851)
check('and when the least likely came', lambda: _rounded(loss([-2, 3, 0.5], 0)), 5.0851)
check('a very large score, and right', lambda: _rounded(loss([1000, 0], 0)), 0.0)
```
```done
This is the loss a training loop works out for each word, and the line is its curve: steep where the model was wrong, flat where it was right.
```
```python answer
import math


def softmax(scores):
    largest = max(scores)
    raised = [math.exp(score - largest) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


def loss(scores, right):
    return -math.log(softmax(scores)[right])


print('sure and right ', f'{loss([6, 0, 0, 0], 0):.3f}')
print('unsure         ', f'{loss([0, 0, 0, 0], 0):.3f}')
print('sure and wrong ', f'{loss([6, 0, 0, 0], 1):.3f}')

for i in range(21):
    score = -4 + i / 2
    print('@line loss', score, loss([score, 0, 0, 0], 0))
```

## Without making the chance first
In `loss([1000, 0], 1)` the chance rounds to 0 before its logarithm is taken. `math.log(0)` stops Python with an error, and the tools that models are trained with go on: there the loss is `inf`. Yet the loss is no more than 1000: the model was sure by a score of 1000, and wrong.

The logarithm undoes the `math.exp` inside softmax, and it turns a division into a minus: `math.log(a / b)` is `math.log(a) - math.log(b)`. So `-math.log` of the right word's chance is the logarithm of the sum of `math.exp` of every score, less the right word's score. In that sum, take the largest away first, and add it back to the logarithm, as `log_sum_exp` did in From scores to chances.

> **Then.** Write `stable_loss(scores, right)` that way, with no chance made.

```python start stable.py on
# The logarithm of a chance. At 0 math.log stops with an error. This goes on with minus infinity,
# `-math.inf`, as the tools that models are trained with do.
def log(chance):
    if chance == 0:
        return -math.inf
    return math.log(chance)


# The loss as it was, with that logarithm.
def loss(scores, right):
    return -log(softmax(scores)[right])


# The same loss, worked out without making a chance.
def stable_loss(scores, right):
    return loss(scores, right)


# Where this prints -0.0, it is 0, with the minus sign Python kept.
print('sure and right:', stable_loss([1000, 0], 0))
print('sure and wrong:', stable_loss([1000, 0], 1), ' where loss says', loss([1000, 0], 1))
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
    kept = [1, 3, 2]
    stable_loss(kept, 0)
    return kept


check('sure by 1000, and wrong', lambda: _rounded(stable_loss([1000, 0], 1)), 1000.0)
check('sure by 1000, and right', lambda: _rounded(stable_loss([1000, 0], 0)), 0.0)
check('the scores 2, 1, 0 and -1, and the last came', lambda: _rounded(stable_loss([2, 1, 0, -1], 3)), 3.4402)
check('two words alike', lambda: _rounded(stable_loss([0, 0], 1)), 0.6931)
check('scores far below 0', lambda: _rounded(stable_loss([-1000, -1001], 1)), 1.3133)
check('the scores are left as they were', _kept, [1, 3, 2])
```
```done
1000, and not `inf`. Training code gives the scores straight to its loss for this, and never makes the chances first.
```
```python answer
import math


def softmax(scores):
    largest = max(scores)
    raised = [math.exp(score - largest) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


def log(chance):
    if chance == 0:
        return -math.inf
    return math.log(chance)


def loss(scores, right):
    return -log(softmax(scores)[right])


def stable_loss(scores, right):
    largest = max(scores)
    total = sum([math.exp(score - largest) for score in scores])
    return largest + math.log(total) - scores[right]
```

# The loss of a text
## Nothing to begin from
Now all of it at once. A small model has a row of scores for each last word: `scores[a][b]` is its score for the word at place `b`, given that the word at place `a` came last.

Its loss on a text is the **mean**, or average, of its loss on each next word: softmax of the row of the last word, then `-log` of the chance of the word that came. The mean and not the sum, so that long and short texts can be compared. It is counted for each word, or each **token**, as the pieces a model reads are called.

Write softmax again, then `loss_of(scores, text)`.

A model whose scores are all 0 knows nothing. What is its loss on a text of these four words? Decide, then run.

**In practice.** In training, the loss is also worked out on text kept apart, which the model does not learn from. Once it stops falling there, training can be ended, even if the loss on the training text still falls. That is called early stopping.

> **Try it.** Write `softmax` and `loss_of`.

```python start text.py id=probml4-text-py
import math

words = ['the', 'cat', 'sat', 'mat']
# A text, as the places of its words: the cat sat the mat sat the cat sat
text = [0, 1, 2, 0, 3, 2, 0, 1, 2]

# A model that knows nothing, and one that has learned from texts like this one.
blank = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
taught = [[-2, 2, -2, 1], [-2, -2, 3, -2], [3, -2, -2, -2], [-2, -2, 3, -2]]


# The logarithm of a chance: math.log, but that at 0, where math.log stops with an error, this goes
# on with minus infinity, `-math.inf`, as the tools that models are trained with do.
def log(chance):
    if chance == 0:
        return -math.inf
    return math.log(chance)


# `pass` does nothing: write your own lines in its place. Until then a function gives None.
def softmax(scores):
    pass


# The first word has nothing before it: a text of 9 words has 8 next words.
def loss_of(scores, text):
    pass


# A second text, which the model that has learned finds unlikely: sat cat the
odd = [2, 1, 0]


def said(loss):
    if loss is None:
        return 'nothing yet'
    return f'{loss:.3f}'


print('the text:    knows nothing', said(loss_of(blank, text)))
print('the text:    has learned  ', said(loss_of(taught, text)))
print('sat cat the: knows nothing', said(loss_of(blank, odd)))
print('sat cat the: has learned  ', said(loss_of(taught, odd)))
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
    kept = [1, 3, 2]
    softmax(kept)
    return kept


check('softmax of 2, 1, 0 and -1', lambda: _rounded(softmax([2, 1, 0, -1])), [0.6439, 0.2369, 0.0871, 0.0321])
check('softmax of large scores', lambda: _rounded(softmax([1002, 1001, 1000])), [0.6652, 0.2447, 0.09])
check('softmax where the largest stands in the middle', lambda: _rounded(softmax([0, 1000, 1])), [0, 1, 0])
check('softmax leaves the scores as they were', _kept, [1, 3, 2])
check('a model that knows nothing pays log 4 for each word', lambda: _rounded(loss_of(blank, text)), 1.3863)
check('and the same on a shorter text: it is the mean, not the sum', lambda: _rounded(loss_of(blank, [0, 1, 2])), 1.3863)
check('the model that has learned, on the text', lambda: _rounded(loss_of(taught, text)), 0.2649)
check('on two words: cat, given that the came last', lambda: _rounded(loss_of(taught, [0, 1])), 0.3397)
check('on a text it finds unlikely: sat cat the', lambda: _rounded(loss_of(taught, [2, 1, 0])), 5.02)
check('a word whose chance rounds to 0 costs 1000, or without end, and stops nothing', lambda: (loss_of([[1000, 0], [0, 0]], [0, 1]) or 0) > 999)
```
```done
This is the number a training loop prints: the mean loss for each token, in nats. Knowing nothing about four words costs log 4, which is 1.386, on any text. The model that has learned pays less only on text like what it learned from: 0.265 on the text it predicts well, and 5.020 on `sat cat the`, far more than knowing nothing. And e to the power of this loss is the **perplexity**: 4 for a model that knows nothing of four words.
```
```python answer
import math

words = ['the', 'cat', 'sat', 'mat']
text = [0, 1, 2, 0, 3, 2, 0, 1, 2]

blank = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
taught = [[-2, 2, -2, 1], [-2, -2, 3, -2], [3, -2, -2, -2], [-2, -2, 3, -2]]


def log(chance):
    if chance == 0:
        return -math.inf
    return math.log(chance)


def softmax(scores):
    largest = max(scores)
    raised = [math.exp(score - largest) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


def loss_of(scores, text):
    losses = [-log(softmax(scores[before])[after]) for before, after in zip(text, text[1:])]
    return sum(losses) / len(losses)


odd = [2, 1, 0]


def said(loss):
    if loss is None:
        return 'nothing yet'
    return f'{loss:.3f}'


print('the text:    knows nothing', said(loss_of(blank, text)))
print('the text:    has learned  ', said(loss_of(taught, text)))
print('sat cat the: knows nothing', said(loss_of(blank, odd)))
print('sat cat the: has learned  ', said(loss_of(taught, odd)))
```

```python answer straight-from-the-scores
import math

text = [0, 1, 2, 0, 3, 2, 0, 1, 2]
blank = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
taught = [[-2, 2, -2, 1], [-2, -2, 3, -2], [3, -2, -2, -2], [-2, -2, 3, -2]]


def softmax(scores):
    largest = max(scores)
    raised = [math.exp(score - largest) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


def loss_of(scores, text):
    together = 0
    for before, after in zip(text, text[1:]):
        row = scores[before]
        largest = max(row)
        together += largest + math.log(sum([math.exp(score - largest) for score in row])) - row[after]
    return together / (len(text) - 1)
```
```python fails stops-at-0
import math

text = [0, 1, 2, 0, 3, 2, 0, 1, 2]
blank = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
taught = [[-2, 2, -2, 1], [-2, -2, 3, -2], [3, -2, -2, -2], [-2, -2, 3, -2]]


def softmax(scores):
    largest = max(scores)
    raised = [math.exp(score - largest) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


def loss_of(scores, text):
    losses = [-math.log(softmax(scores[before])[after]) for before, after in zip(text, text[1:])]
    return sum(losses) / len(losses)
```

## A model made of counts
Earlier in this course, a hat was made for each last word by counting. Make the counts into scores, the logarithm of each, and softmax gives those hats back. So the counts are a model.

On the text it was counted from, can any model do better? Decide, then run: will its loss be above the taught model's 0.265, or below?

> **Then.** Write `counted(text)`: a row of scores for each last word, the logarithm of each count. A count of 0 gives `-math.inf`.

```python start counted.py on
# A row of scores for each last word: log of how often each word came after it in the text.
# It is `log` from above that gives -math.inf for 0, and not math.log, which stops there.
# Begin a new table, and give each word a row of its own: `[[0] * 4] * 4` is one row four times.
def counted(text):
    return blank


from_counts = counted(text)
print('the text:    from its counts', said(loss_of(from_counts, text)))
print('sat cat the: from its counts', said(loss_of(from_counts, odd)))
```
```python tests
from math import floor as _floor, inf as _inf, isfinite as _isfinite


def _rounded(one):
    if isinstance(one, (list, tuple)):
        return [_rounded(each) for each in one]
    if isinstance(one, (int, float)) and _isfinite(one):
        return _floor(one * 10000 + 0.5) / 10000
    return one


def _row(table, at):
    return table if table is None else _rounded(table[at])


check('the row of the', lambda: _row(counted(text), 0), [-_inf, 0.6931, -_inf, 0])
check('the row of sat', lambda: _row(counted(text), 2), [0.6931, -_inf, -_inf, -_inf])
check('its loss on the text it counted', lambda: _rounded(loss_of(counted(text), text)), 0.2387)
check('below the taught model', lambda: loss_of(counted(text), text) < loss_of(taught, text))
check('on a text it never saw', lambda: loss_of(counted(text), odd), _inf)
```
```done
0.239, below the taught model: on the text it counted, counting is as good as a model of one last word gets. On `sat cat the` its loss is endless, since it never saw `cat` after `sat`. The best model for what it learned from can be the worst for anything else. That is called overfitting.
```
```python answer
import math

words = ['the', 'cat', 'sat', 'mat']
text = [0, 1, 2, 0, 3, 2, 0, 1, 2]

blank = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
taught = [[-2, 2, -2, 1], [-2, -2, 3, -2], [3, -2, -2, -2], [-2, -2, 3, -2]]


def log(chance):
    if chance == 0:
        return -math.inf
    return math.log(chance)


def softmax(scores):
    largest = max(scores)
    raised = [math.exp(score - largest) for score in scores]
    total = sum(raised)
    return [one / total for one in raised]


def loss_of(scores, text):
    losses = [-log(softmax(scores[before])[after]) for before, after in zip(text, text[1:])]
    return sum(losses) / len(losses)


odd = [2, 1, 0]


def said(loss):
    if loss is None:
        return 'nothing yet'
    return f'{loss:.3f}'


def counted(text):
    counts = [[0] * len(words) for word in words]
    for before, after in zip(text, text[1:]):
        counts[before][after] += 1
    return [[log(one) for one in row] for row in counts]
```

## Learning the scores
A model is not given its scores: it finds them, by moving each a little against the slope of its loss, again and again. Play it, and watch the loss come down towards the model made of counts.

```sim
// The small model of four words learns from the text the cat sat the mat sat the cat sat, starting from scores of 0.
// Each step moves every score a little against the slope of the loss. Watch the loss fall from log 4, about 1.386, towards
// the dashed floor of 0.239, which no model of one last word can go below on this text.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'rate', kind: 'number', default: 2, range: [0.25, 8, 0.25], says: 'How far each step moves the scores' }],
        measures: [{ name: 'loss' }],
      },
      init: (params) => ({ rate: params.rate, scores: [0, 1, 2, 3].map(() => [0, 0, 0, 0]), path: [] }),
      step(state) {
        const text = [0, 1, 2, 0, 3, 2, 0, 1, 2];
        const softmax = (row) => {
          const top = Math.max(...row);
          const raised = row.map((s) => Math.exp(s - top));
          const sum = raised.reduce((a, b) => a + b, 0);
          return raised.map((r) => r / sum);
        };
        const slopes = state.scores.map((row) => row.map(() => 0));
        let loss = 0;
        for (let i = 0; i + 1 < text.length; i += 1) {
          const chances = softmax(state.scores[text[i]]);
          loss -= Math.log(chances[text[i + 1]]);
          chances.forEach((p, b) => (slopes[text[i]][b] += (p - (b === text[i + 1] ? 1 : 0)) / (text.length - 1)));
        }
        const scores = state.scores.map((row, a) => row.map((s, b) => s - state.rate * slopes[a][b]));
        return { ...state, scores, path: [...state.path, loss / (text.length - 1)].slice(-300) };
      },
      measures: (state) => ({ loss: state.path.length ? state.path[state.path.length - 1] : Math.log(4) }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const left = 40;
        const right = view.width - 16;
        const top = 20;
        const bottom = view.height - 40 - foot;
        const y = (v) => bottom - (v / 1.5) * (bottom - top);
        c.strokeStyle = view.look.faint;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(left, top);
        c.lineTo(left, bottom);
        c.lineTo(right, bottom);
        c.stroke();
        c.setLineDash([6, 5]);
        c.strokeStyle = view.look.tints.green;
        c.beginPath();
        c.moveTo(left, y(0.2387));
        c.lineTo(right, y(0.2387));
        c.stroke();
        c.setLineDash([]);
        c.strokeStyle = view.look.accent;
        c.lineWidth = 2;
        c.beginPath();
        state.path.forEach((v, at) => {
          const x = left + ((right - left) * at) / 299;
          if (at === 0) c.moveTo(x, y(v));
          else c.lineTo(x, y(v));
        });
        c.stroke();
        const now = state.path.length ? state.path[state.path.length - 1] : Math.log(4);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = `step ${state.path.length}: loss ${now.toFixed(3)} nats a token;\nthe floor is 0.239`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 14 - foot + 17 * at));
      },
      says: (state) => `After ${state.path.length} steps of learning.`,
    },
  },
  { title: 'A model learning its scores', steps: 300, rate: 20, charts: ['loss'] },
);
```
