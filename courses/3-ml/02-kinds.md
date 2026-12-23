workspace: ml | Machine learning
project: ml2 | 2 · Which kind is it?

# Ask the neighbours
Not every question wants a number. Often it is: **which kind?** Spam or not, cat or dog. This is **classification**.

The simplest way learns nothing at all. Keep all the examples. For a new one, look at the `k` that are **nearest**, and let them vote.

- Run it. The dots are two kinds of flowers, by the length and width of a petal.
- With k = 1, one odd flower decides alone. A larger k asks more of them.

**In practice.** Finding the nearest is how many search and suggestion systems work: each item becomes a row of numbers, and the closest rows are offered. Chat assistants that look things up often find passages the same way, and put them in the prompt.

> **Try it.** Write `kind(flower, k)`. Sort the examples by their distance, and take the most common kind among the first k.

```python start neighbours.py
import math
from collections import Counter

FLOWERS = [((1.4, 0.2), 'small'), ((1.5, 0.3), 'small'), ((1.3, 0.2), 'small'),
           ((1.7, 0.4), 'small'), ((4.5, 1.5), 'large'), ((4.1, 1.0), 'large'),
           ((3.9, 1.2), 'large'), ((1.6, 0.35), 'large')]


def kind(flower, k):
    return FLOWERS[0][1]


for (length, width), name in FLOWERS:
    print('@dot petals/' + name, length, width)
print(kind((1.6, 0.34), 1), kind((1.6, 0.34), 3), kind((4.0, 1.1), 3))
```
```python tests
check('the nearest one is odd', lambda: kind((1.6, 0.34), 1), 'large')
check('three outvote it', lambda: kind((1.6, 0.34), 3), 'small')
check('a large one', lambda: kind((4.0, 1.1), 3), 'large')
```
```done
Nothing to train, but every question looks at every example. And each has to be measured on a fair scale.
```
```python answer
import math
from collections import Counter

FLOWERS = [((1.4, 0.2), 'small'), ((1.5, 0.3), 'small'), ((1.3, 0.2), 'small'),
           ((1.7, 0.4), 'small'), ((4.5, 1.5), 'large'), ((4.1, 1.0), 'large'),
           ((3.9, 1.2), 'large'), ((1.6, 0.35), 'large')]


def kind(flower, k):
    near = sorted(FLOWERS, key=lambda one: math.dist(one[0], flower))[:k]
    return Counter(name for _, name in near).most_common(1)[0][0]
```

# From a number to a chance
A line gives any number. For yes or no we want a **chance**, from 0 to 1. So bend the line with the **sigmoid**: `1 / (1 + e^-z)`.

- At z = 0 it says 0.5: no idea.
- A large z comes near 1, one far below 0 near 0. It never gets there.

The model `sigmoid(w·x + b)` is called logistic regression. In spite of its name, it sorts things into kinds. Where `w·x + b` is 0 is the **border** between them.

**In practice.** Logistic regression is still a common choice for yes or no questions, such as whether a loan will be repaid. Its weights can be read.

> **Try it.** Write `sigmoid(z)`. Then set `w` and `b` so that somebody who studied 3 hours has an even chance to pass, and 5 hours give more than 95 in a hundred.

```python start sigmoid.py
import math

w, b = 1.0, 0.0


def sigmoid(z):
    return z


def passes(hours):
    return sigmoid(w * hours + b)


for step in range(0, 61):
    print('@line chance', step / 10, passes(step / 10))
print(passes(3), passes(5))
```
```python tests
check('sigmoid(0)', lambda: sigmoid(0), 0.5)
check('sigmoid(2)', lambda: round(sigmoid(2), 4), 0.8808)
check('3 hours: even', lambda: abs(passes(3) - 0.5) < 0.01)
check('5 hours: nearly sure', lambda: passes(5) > 0.95)
check('1 hour: hardly', lambda: passes(1) < 0.05)
```
```done
w says how sharply it changes, and -b/w where the border is.
```
```python answer
import math

w, b = 2.0, -6.0


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


def passes(hours):
    return sigmoid(w * hours + b)
```

# To be sure, and wrong
How wrong is a chance? If the model said 0.9 for what happened, that is good. If it said 0.01 for what happened, that is far worse than 0.4.

So the loss is **-log(the chance given to what happened)**. It is called **cross-entropy**.

- Said 1.0: the loss is 0.
- Said 0.5: 0.69. That is a coin.
- Said 0.01: 4.6. Being sure and wrong costs most.

Now the surprise. Work out the slope of all this, and it comes to the same as before: `(chance - truth) · x`.

**In practice.** Cross-entropy is the loss most classifiers are trained with. Language models use it too: at each word, the loss is minus the log of the chance they gave the word that really came next.

> **Try it.** Write `loss(chance, truth)`, and the line that learns `w` and `b`.

```python start entropy.py
import math

HOURS = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0]
PASSED = [0, 0, 0, 0, 1, 0, 1, 1, 1, 1]


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


def loss(chance, truth):
    return 0.0


w, b = 0.0, 0.0
for round in range(3001):
    for x, y in zip(HOURS, PASSED):
        chance = sigmoid(w * x + b)
        # go against the slope, with a rate of 0.05
    if round % 100 == 0:
        all = [loss(sigmoid(w * x + b), y) for x, y in zip(HOURS, PASSED)]
        print('@line loss', round, sum(all) / 10)
print('the border is at', -b / w if w else '?', 'hours')
```
```python tests
check('said 0.9, and it was so', lambda: loss(0.9, 1), 0.10536051565782628)
check('said 0.9, and it was not', lambda: loss(0.9, 0), 2.302585092994046)
check('the border lies between 2.5 and 3', lambda: 2.5 < -b / w < 3)
check('more hours help', lambda: w > 1)
```
```done
Every language model is trained with this loss: the chance it gave to the word that came next.
```
```python answer
import math

HOURS = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0]
PASSED = [0, 0, 0, 0, 1, 0, 1, 1, 1, 1]


def sigmoid(z):
    return 1 / (1 + math.exp(-z))


def loss(chance, truth):
    return -math.log(chance if truth else 1 - chance)


w, b = 0.0, 0.0
for _ in range(3001):
    for x, y in zip(HOURS, PASSED):
        chance = sigmoid(w * x + b)
        w -= 0.05 * (chance - y) * x
        b -= 0.05 * (chance - y)
```

# "99 in a hundred right"
One person in a hundred has an illness. A test that always says "healthy" is right 99 times in a hundred, and useless. So **accuracy** alone can fool you.

Ask two questions instead:

- **Precision**: of those it called ill, how many were?
- **Recall**: of those who were ill, how many did it find?

One is easily had at the cost of the other. Call everyone ill, and recall is perfect. **F1** is high only where both are: `2·p·r / (p + r)`.

**In practice.** A spam filter cares most about precision, since a good mail lost is worse than spam let through. Screening for an illness cares most about recall, since a missed case is worse than a second test.

> **Try it.** Write `measure(said, true)`, which gives precision, recall and F1. Where nothing can be divided, it is 0.

```python start measure.py
def measure(said, true):
    """Two lists of 0 and 1."""
    return 0.0, 0.0, 0.0


true = [1, 1, 1, 1, 0, 0, 0, 0, 0, 0]
said = [1, 1, 0, 0, 1, 0, 0, 0, 0, 0]
print('right:', sum(a == b for a, b in zip(said, true)) / 10)
print(measure(said, true))
```
```python tests
check('two found of four, one false alarm', lambda: [round(one, 3) for one in measure([1, 1, 0, 0, 1, 0, 0, 0, 0, 0], [1, 1, 1, 1, 0, 0, 0, 0, 0, 0])], [0.667, 0.5, 0.571])
check('always healthy', lambda: measure([0, 0, 0], [0, 1, 0]), (0, 0, 0))
check('perfect', lambda: measure([1, 0], [1, 0]), (1, 1, 1))
```
```done
Which of the two matters more is no question of mathematics: ask what a false alarm costs, and what a miss costs.
```
```python answer
def measure(said, true):
    hit = sum(s and t for s, t in zip(said, true))
    p = hit / sum(said) if sum(said) else 0
    r = hit / sum(true) if sum(true) else 0
    return p, r, 2 * p * r / (p + r) if p + r else 0
```

# Spam by counting
How likely is a mail with the word "win" spam? **Bayes**: how common is spam, times how common "win" is in spam. Do the same for good mail, and see which is larger.

With many words, multiply all their chances. That pretends that words do not go together, which is wrong, and so it is called **naive**. It works well all the same.

Two tricks: add up logarithms, since a product of many small numbers becomes 0. And add 1 to each count, so that a word never seen before does not rule everything out.

**In practice.** Naive Bayes was among the first spam filters in wide use. It is still a quick first model for sorting text.

> **Try it.** Write `score(words, kind)`: the log of how common the kind is, plus the log of each word's chance.

```python start bayes.py
import math
from collections import Counter

MAILS = [('win money now', 'spam'), ('win a free prize', 'spam'), ('free money', 'spam'),
         ('lunch at noon', 'good'), ('see you at lunch', 'good'),
         ('the report is free to read', 'good'), ('can we move the meeting', 'good')]
counts = {'spam': Counter(), 'good': Counter()}
for text, kind in MAILS:
    counts[kind].update(text.split())
ALL = len({word for one in counts.values() for word in one})


def score(words, kind):
    # the chance of a word: (its count + 1) / (all words of the kind + ALL)
    return 0.0


def judge(text):
    return max(counts, key=lambda kind: score(text.split(), kind))


for text in ['free prize money', 'lunch meeting', 'win lunch']:
    print(text, '->', judge(text))
```
```python tests
check('score of "win" as spam', lambda: score(['win'], 'spam'), math.log(3 / 7) + math.log(3 / (9 + ALL)))
check('free prize money', lambda: judge('free prize money'), 'spam')
check('lunch meeting', lambda: judge('lunch meeting'), 'good')
check('a word nobody has seen', lambda: judge('lunch zebra'), 'good')
```
```done
For years this is what kept your mailbox clean.
```
```python answer
import math
from collections import Counter

MAILS = [('win money now', 'spam'), ('win a free prize', 'spam'), ('free money', 'spam'),
         ('lunch at noon', 'good'), ('see you at lunch', 'good'),
         ('the report is free to read', 'good'), ('can we move the meeting', 'good')]
counts = {'spam': Counter(), 'good': Counter()}
for text, kind in MAILS:
    counts[kind].update(text.split())
ALL = len({word for one in counts.values() for word in one})


def score(words, kind):
    own = sum(k == kind for _, k in MAILS) / len(MAILS)
    total = sum(counts[kind].values())
    return math.log(own) + sum(math.log((counts[kind][word] + 1) / (total + ALL)) for word in words)


def judge(text):
    return max(counts, key=lambda kind: score(text.split(), kind))
```
