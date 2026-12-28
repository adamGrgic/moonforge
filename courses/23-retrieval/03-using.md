workspace: retrieval | Retrieval
project: ret3 | 3 · Using it
joins: ai | Building with AI

# Put it in front of the model
## In the prompt
A **language model** is a program that writes an answer to the text it is given, its **prompt**. It can get facts wrong, and knows nothing of your handbook.

So the passages found are written into the prompt, before the question, with instructions to answer from them. That leaves less to guess. This is **retrieval-augmented generation**, or RAG.

The passages are numbered, so an answer can name its source. Naming is not proof. Both answers, written by hand, name passage 1, and one contradicts it. An answer is **supported** where its passage says what it claims.

No model runs here.

- The bars: every passage's score, with the two taken marked.

**In practice.** A search assistant can give a numbered source beside each answer. Open the source and check whether the passage actually says what the assistant claims.

> **Try it.** In `prompt_of`, add a line for each passage found: `[1] ` and what it says, then `[2] `, and so on. Number them as they come, not by `i`.

```python start prompt.py id=ret3-prompt-py
import math

PASSAGES = [
    {'name': 'bread', 'says': 'Bread is baked each morning.', 'at': [0.9, 0.1, 0.1]},
    {'name': 'bus', 'says': 'The bus leaves at eight.', 'at': [0.1, 0.9, 0.2]},
    {'name': 'ticket', 'says': 'A bus ticket costs two coins.', 'at': [0.1, 0.7, 0.7]},
    {'name': 'soup', 'says': 'Soup is cheap on Mondays.', 'at': [0.8, 0.0, 0.5]},
    {'name': 'train', 'says': 'The train is late in snow.', 'at': [0.0, 0.9, 0.1]},
]
QUESTION = {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8]}
# How many passages are put in front of the model.
K = 2
# Two answers a model might give. Both name passage 1. 'claim' is what each says is in it.
ANSWERS = [
    {'says': 'Two coins. [1]', 'cites': 1, 'claim': 'two coins'},
    {'says': 'Three coins. [1]', 'cites': 1, 'claim': 'three coins'},
]


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


# Every passage with its score, the highest first, and 'i', its place in `passages`.
def rank(at, passages):
    scored = [{'i': i, 'says': one['says'], 'score': cosine(at, one['at'])}
              for i, one in enumerate(passages)]
    return sorted(scored, key=lambda one: one['score'], reverse=True)


# The text a model is given: what to do, the passages found, and the question last.
def prompt_of(asked, found):
    lines = ['Answer from these passages alone, and name the one you used.']
    # Add a line for each passage found: "[1] " and what it says, then "[2] ", and so on.
    # `enumerate(found, start=1)` gives each passage with its number.
    lines.append(f'Question: {asked}')
    return '\n'.join(lines)  # '\n' is where a new line begins


# Whether a passage says what an answer claims. Here it looks for the words of the claim.
# A person, or a second model, reads the two and judges better.
def supports(passage, claim):
    return claim in passage['says']


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


taken = rank(QUESTION['at'], PASSAGES)[:K]  # the first K of them
scores = [rounded(cosine(QUESTION['at'], one['at'])) for one in PASSAGES]
# `*` hands over each value of a list by itself: the bars to mark.
print('@bars score', scores, *[one['i'] for one in taken])
print(prompt_of(QUESTION['says'], taken))
print()
for one in ANSWERS:
    says = 'says so' if supports(taken[one['cites'] - 1], one['claim']) else 'does not say so'
    print(f'A model might answer: {one["says"]}  Passage {one["cites"]} {says}.')
```
```python tests
_HEAD = 'Answer from these passages alone, and name the one you used.'
_TWO = [{'says': 'One thing.'}, {'says': 'Another thing.'}]
_WHOLE = f'{_HEAD}\n[1] One thing.\n[2] Another thing.\nQuestion: Why?'


def _lines(asked, found):
    """The lines of the prompt, or none where no text is given back."""
    text = prompt_of(asked, found)
    return text.split('\n') if isinstance(text, str) else []


def _fourth(lines):
    return lines[3] if len(lines) > 3 else None


check('two passages, numbered from 1', lambda: prompt_of('Why?', _TWO), _WHOLE)
check('the third is numbered 3', lambda: _fourth(_lines('Why?', _TWO + [{'says': 'A third.'}])), '[3] A third.')
check('the question is last', lambda: (_lines('Why?', _TWO) or [None])[-1], 'Question: Why?')
check('another question, and none found', lambda: prompt_of('When?', []), f'{_HEAD}\nQuestion: When?')
```
```done
That text is all a model sees of your handbook. Of the two answers, passage 1 supports "Two coins" and contradicts "Three coins", though both name it. A passage that is named still has to be read. And a passage is text from outside: if it holds an order, the model may follow it. Prompt injection and failure modes is the course on that.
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
QUESTION = {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8]}
# How many passages are put in front of the model.
K = 2
# Two answers a model might give. Both name passage 1. 'claim' is what each says is in it.
ANSWERS = [
    {'says': 'Two coins. [1]', 'cites': 1, 'claim': 'two coins'},
    {'says': 'Three coins. [1]', 'cites': 1, 'claim': 'three coins'},
]


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


# Every passage with its score, the highest first, and 'i', its place in `passages`.
def rank(at, passages):
    scored = [{'i': i, 'says': one['says'], 'score': cosine(at, one['at'])}
              for i, one in enumerate(passages)]
    return sorted(scored, key=lambda one: one['score'], reverse=True)


# The text a model is given: what to do, the passages found, and the question last.
def prompt_of(asked, found):
    lines = ['Answer from these passages alone, and name the one you used.']
    for number, one in enumerate(found, start=1):
        lines.append(f'[{number}] {one["says"]}')
    lines.append(f'Question: {asked}')
    return '\n'.join(lines)


# Whether a passage says what an answer claims. Here it looks for the words of the claim.
# A person, or a second model, reads the two and judges better.
def supports(passage, claim):
    return claim in passage['says']


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


taken = rank(QUESTION['at'], PASSAGES)[:K]
scores = [rounded(cosine(QUESTION['at'], one['at'])) for one in PASSAGES]
print('@bars score', scores, *[one['i'] for one in taken])
print(prompt_of(QUESTION['says'], taken))
print()
for one in ANSWERS:
    says = 'says so' if supports(taken[one['cites'] - 1], one['claim']) else 'does not say so'
    print(f'A model might answer: {one["says"]}  Passage {one["cites"]} {says}.')
```

## Within a budget
Each passage in the prompt is paid for and read, every time. So a program keeps to a budget: the passages in their order, as long as they still fit, and none after the first that does not.

> **Then.** Write `fitting(found, most)`: from the first, the passages whose words together come to at most `most`; stop at the first that does not fit.

```python start fitting.py on
# The passages found, in their order, as many as fit in `most` words.
# `len(one['says'].split(' '))` is how many words a passage holds.
# `break` leaves a loop before its end.
def fitting(found, most):
    return []  # placeholder: replace this line


ranked = rank(QUESTION['at'], PASSAGES)
print(prompt_of(QUESTION['says'], fitting(ranked, 12)))
```
```python tests
_THREE = [{'says': 'a b c'}, {'says': 'd e'}, {'says': 'f g h i'}]

check('two fit in six', lambda: fitting(_THREE, 6), _THREE[:2])
check('all fit in nine', lambda: fitting(_THREE, 9), _THREE)
check('none fits in two', lambda: fitting(_THREE, 2), [])
check('it stops at the first that does not fit', lambda: fitting([{'says': 'a b c d'}, {'says': 'e'}], 3), [])
```
```done
Stopping at the first that does not fit keeps the order honest: a short passage further down is not let in ahead of a better one. Real programs count tokens, not words, but the rule is the same.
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
QUESTION = {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8]}
# How many passages are put in front of the model.
K = 2
# Two answers a model might give. Both name passage 1. 'claim' is what each says is in it.
ANSWERS = [
    {'says': 'Two coins. [1]', 'cites': 1, 'claim': 'two coins'},
    {'says': 'Three coins. [1]', 'cites': 1, 'claim': 'three coins'},
]


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


# Every passage with its score, the highest first, and 'i', its place in `passages`.
def rank(at, passages):
    scored = [{'i': i, 'says': one['says'], 'score': cosine(at, one['at'])}
              for i, one in enumerate(passages)]
    return sorted(scored, key=lambda one: one['score'], reverse=True)


# The text a model is given: what to do, the passages found, and the question last.
def prompt_of(asked, found):
    lines = ['Answer from these passages alone, and name the one you used.']
    for number, one in enumerate(found, start=1):
        lines.append(f'[{number}] {one["says"]}')
    lines.append(f'Question: {asked}')
    return '\n'.join(lines)


# Whether a passage says what an answer claims. Here it looks for the words of the claim.
# A person, or a second model, reads the two and judges better.
def supports(passage, claim):
    return claim in passage['says']


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


taken = rank(QUESTION['at'], PASSAGES)[:K]
scores = [rounded(cosine(QUESTION['at'], one['at'])) for one in PASSAGES]
print('@bars score', scores, *[one['i'] for one in taken])
print(prompt_of(QUESTION['says'], taken))
print()
for one in ANSWERS:
    says = 'says so' if supports(taken[one['cites'] - 1], one['claim']) else 'does not say so'
    print(f'A model might answer: {one["says"]}  Passage {one["cites"]} {says}.')


def fitting(found, most):
    kept = []
    words = 0
    for one in found:
        words += len(one['says'].split(' '))
        if words > most:
            break
        kept.append(one)
    return kept


ranked = rank(QUESTION['at'], PASSAGES)
print(prompt_of(QUESTION['says'], fitting(ranked, 12)))
```

# When it finds the wrong thing
## A floor
**Decide, then run.** The handbook says nothing of a bank. What will the search find for "Where is the bank?", and how near will it be? Run it, then read on.

There is always a nearest passage, even where nothing fits, and its score can sound near. In front of a model, a wrong passage is worse than none: the model was told to answer from it, and may write something that sounds right.

So a **floor** is set: a score under which nothing counts as found. Then the program can say it found nothing. Too high a floor turns good passages away, and too low a one lets wrong ones through. Where it belongs is found by trying.

- The bars: the scores for both questions, with the nearest marked.

**In practice.** A handbook search can return the nearest passage even for a question the handbook never answers. Try questions with no answer when choosing how high to set the floor.

```diagram
down
title: The floor: what is found counts only above it
q[A question]:::0 --> best(The nearest passage):::1
best -- above the floor --> used[Put in front of the model]:::2
best -- under it --> none{Nothing found: say so}:::3
```

> **Try it.** Make `found` give back `None` where the score of the best is under the floor.

```python start floor.py id=ret3-floor-py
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
    {'says': 'Where is the bank?', 'at': [0.0, 0.1, 0.9]},
]
# A score under this is not near enough to count. Once it works, try 0.5 and 0.995.
FLOOR = 0.9


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


# The nearest passage of a list, or None where even that one is under the floor.
# None is Python's word for no value.
def found(at, passages, floor):
    best = passages[0]
    for one in passages:
        if cosine(at, one['at']) > cosine(at, best['at']):
            best = one
    return best


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


for number, one in enumerate(QUESTIONS, start=1):
    scores = [rounded(cosine(one['at'], each['at'])) for each in PASSAGES]
    nearest = scores.index(max(scores))
    print(f'@bars question-{number}', scores, nearest)
    best = found(one['at'], PASSAGES, FLOOR)
    print(f'{one["says"]}  The nearest scores {scores[nearest]:.2f}.')
    print(f'  found: {best["says"]}' if best else '  nothing found: no passage met the floor')
```
```python tests
_BOTH = [{'name': 'a', 'at': [1, 0, 0]}, {'name': 'b', 'at': [0, 1, 0]}]
_TICKET = [{'name': 'ticket', 'at': [0.1, 0.7, 0.7]}]


def _name(at, floor):
    """The name of the passage found, or None where no passage is given back."""
    one = found(at, _BOTH, floor)
    return one.get('name') if isinstance(one, dict) else None


check('one that is near enough is found', lambda: _name([0.9, 0.1, 0], 0.9), 'a')
check('and so is the last of the list, where the first is under the floor', lambda: _name([0, 1, 0], 0.9), 'b')
check('a score of 0.71 is under a floor of 0.9', lambda: found([1, 1.01, 0], _BOTH, 0.9), None)
check('and over a floor of 0.5', lambda: _name([1, 1.01, 0], 0.5), 'b')
check('nothing shared, and any floor above 0', lambda: found([0, 0, 1], _BOTH, 0.1), None)
check('a score that is the floor itself is not under it', lambda: _name([1, 0, 0], 1), 'a')
check('the bank, with a floor of 0.9', lambda: found([0.0, 0.1, 0.9], _TICKET, 0.9), None)
check('a score just below the floor stays below it', lambda: found([1, 0.01, 0], _BOTH, 1), None)
```
```done
The bank's nearest was the bus ticket, at 0.78: both are about money. With the floor it finds nothing, and the bus still finds its ticket. No passage met the floor: that is not the same as the handbook not saying.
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
    {'says': 'Where is the bank?', 'at': [0.0, 0.1, 0.9]},
]
FLOOR = 0.9


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


def found(at, passages, floor):
    best = passages[0]
    for one in passages:
        if cosine(at, one['at']) > cosine(at, best['at']):
            best = one
    return None if cosine(at, best['at']) < floor else best


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


for number, one in enumerate(QUESTIONS, start=1):
    scores = [rounded(cosine(one['at'], each['at'])) for each in PASSAGES]
    nearest = scores.index(max(scores))
    print(f'@bars question-{number}', scores, nearest)
    best = found(one['at'], PASSAGES, FLOOR)
    print(f'{one["says"]}  The nearest scores {scores[nearest]:.2f}.')
    print(f'  found: {best["says"]}' if best else '  nothing found: no passage met the floor')
```

# Did it help?
## Measure it
Every choice so far was a guess: the cosine, the size of a chunk, k, the floor. Whether a change helps is measured, on a **test set**, as in Evaluating: questions, each with what should come of it.

Two things are counted. **Found**: the search gave the right passage, or none where none is right. **Supported**: the passage found says what the answer claims, or the answer claims nothing.

Each question here comes with the claim of an answer a model might give, written by hand. Looking for its words in the passage is a rough check.

**Decide, then run.** Once your answer works: will the two scores be the same?

Nothing of this part is given.

- The bars: the share found, and the share supported.

**In practice.** When changing a search assistant, test the search and the answer separately. The right passage can come back while the model still gives an answer that the passage does not support.

> **Try it.** Write `scores(tests, passages, floor)` whole: the share of the tests found, and the share supported.

```python start helped.py id=ret3-helped-py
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
# The test set. 'right' names the passage that should be found, or is None for none.
# 'claim' is what the answer of a model says is in the passage, or None where it claims nothing,
# as in "I could not find that".
TESTS = [
    {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8],
     'right': 'ticket', 'claim': 'two coins'},
    {'says': 'When is bread ready?', 'at': [0.9, 0.2, 0.1],
     'right': 'bread', 'claim': 'each morning'},
    {'says': 'When does the bus go?', 'at': [0.1, 0.9, 0.3],
     'right': 'bus', 'claim': 'at nine'},
    {'says': 'When is the train late?', 'at': [0.0, 0.8, 0.1],
     'right': 'train', 'claim': 'in rain'},
    {'says': 'What is cheap to eat?', 'at': [0.9, 0.1, 0.3],
     'right': 'soup', 'claim': 'cakes and pies are baked here'},
    {'says': 'Where is the bank?', 'at': [0.0, 0.1, 0.9],
     'right': None, 'claim': None},
]
FLOOR = 0.9


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


# From part 1: the cosine, and the nearest passage of a list.
def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


def nearest(at, passages):
    best = passages[0]
    for one in passages:
        if cosine(at, one['at']) > cosine(at, best['at']):
            best = one
    return best


# For each test, the passage found is the nearest of `passages`, or none where its score is under
# the floor. Give back {'found': ..., 'supported': ...}, each a share of the tests from 0 to 1.
#   found: the name of the passage found is test['right'], or none is found and that is None.
#   supported: test['claim'] is None, or a passage is found and its 'says' has the claim in it.
# Looking for the words is a simple stand-in. A person, or a second model, reads the two better.
# `one is None` asks whether there is no value. Ask it first: Python stops at None['name'],
# and at `None in text`.
# Compare two names with ==. Two texts can say the same thing without being the same object.
def scores(tests, passages, floor):
    pass


def yes(n):
    return 'yes' if n == 1 else 'no'


for one in TESTS:
    got = scores([one], PASSAGES, FLOOR) or {}  # {} is a dict with nothing in it
    # `got.get('found')` is None where nothing has that name, and got['found'] would stop.
    print(f'{one["says"]}  found: {yes(got.get("found"))}  supported: {yes(got.get("supported"))}')


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


total = scores(TESTS, PASSAGES, FLOOR) or {}
both = [rounded(total.get('found')), rounded(total.get('supported'))]
print(f'found {both[0]:.2f}, supported {both[1]:.2f}')
print('@bars found-and-supported', both)
```
```python tests
_LIST = [{'name': 'a', 'says': 'red door', 'at': [1, 0, 0]}, {'name': 'b', 'says': 'blue gate', 'at': [0, 1, 0]}]


def _t(at, right, claim):
    return {'at': at, 'right': right, 'claim': claim}


def _both(found, supported):
    return {'found': round(found, 6), 'supported': round(supported, 6)}


def _scores(tests, floor, passages=_LIST):
    """The two shares to six places, and anything but a dict of numbers as it is."""
    got = scores(tests, passages, floor)
    if not isinstance(got, dict):
        return got
    return {name: round(share, 6) if isinstance(share, (int, float)) else share for name, share in got.items()}


_THREE = [_t([1, 0.1, 0], 'a', 'red'), _t([0.1, 1, 0], 'b', 'red'), _t([1, 1, 0], 'a', 'red')]

check('found, and supported', lambda: _scores([_t([1, 0.1, 0], 'a', 'red')], 0.9), _both(1, 1))
check('found, and the answer contradicts it', lambda: _scores([_t([1, 0.1, 0], 'a', 'green')], 0.9), _both(1, 0))
check('the wrong passage, which supports the answer', lambda: _scores([_t([1, 0.1, 0], 'b', 'red')], 0.9), _both(0, 1))
check('none meets the floor, none is right, nothing is claimed', lambda: _scores([_t([1, 1, 0], None, None)], 0.9), _both(1, 1))
check('none meets the floor, and the answer claims something', lambda: _scores([_t([1, 1, 0], 'a', 'red')], 0.9), _both(0, 0))
check('one is found where none is right', lambda: _scores([_t([1, 0.1, 0], None, None)], 0.9), _both(0, 1))
check('a score that is the floor itself is found', lambda: _scores([_t([1, 0, 0], 'a', 'red')], 1), _both(1, 1))
check('three tests: two found, one supported', lambda: _scores(_THREE, 0.9), _both(2 / 3, 1 / 3))
check('a score of 0.71 is over a floor of 0.5', lambda: _scores([_t([1, 1.01, 0], 'b', 'blue')], 0.5), _both(1, 1))
check('and under a floor of 0.9', lambda: _scores([_t([1, 1.01, 0], 'b', 'blue')], 0.9), _both(0, 0))
check('one passage, and a floor of 0.5', lambda: _scores([_t([1, 1, 0], 'a', 'red')], 0.5, _LIST[:1]), _both(1, 1))
check('equal names and a claim of two words', lambda: _scores([_t([1, 0, 0], ''.join(['red', 'door']), 'red door')], 0.9, [{'name': 'reddoor', 'says': 'a red door here', 'at': [1, 0, 0]}]), _both(1, 1))
```
```done
Five of six are found, and four of six answers are supported. The question about cheap food finds the bakery, with a cosine of 1: the wrong passage. Its answer, "cakes and pies are baked here", is supported, for the passage says so, and it does not answer the question. An answer can be true to its passage and beside the point. We tried the floor on two of these questions, the bus fare and the bank. So the score may flatter the search. Choose the floor on some questions, and measure on others. Evaluating is the course on this.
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
TESTS = [
    {'says': 'What does the bus cost?', 'at': [0.1, 0.6, 0.8],
     'right': 'ticket', 'claim': 'two coins'},
    {'says': 'When is bread ready?', 'at': [0.9, 0.2, 0.1],
     'right': 'bread', 'claim': 'each morning'},
    {'says': 'When does the bus go?', 'at': [0.1, 0.9, 0.3],
     'right': 'bus', 'claim': 'at nine'},
    {'says': 'When is the train late?', 'at': [0.0, 0.8, 0.1],
     'right': 'train', 'claim': 'in rain'},
    {'says': 'What is cheap to eat?', 'at': [0.9, 0.1, 0.3],
     'right': 'soup', 'claim': 'cakes and pies are baked here'},
    {'says': 'Where is the bank?', 'at': [0.0, 0.1, 0.9],
     'right': None, 'claim': None},
]
FLOOR = 0.9


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cosine(a, b):
    return dot(a, b) / math.sqrt(dot(a, a) * dot(b, b))


def nearest(at, passages):
    best = passages[0]
    for one in passages:
        if cosine(at, one['at']) > cosine(at, best['at']):
            best = one
    return best


def scores(tests, passages, floor):
    found = supported = 0
    for one in tests:
        passage = nearest(one['at'], passages)
        if cosine(one['at'], passage['at']) < floor:
            passage = None
        name = passage['name'] if passage else None
        if name == one['right']:
            found += 1
        if one['claim'] is None or (passage and one['claim'] in passage['says']):
            supported += 1
    return {'found': found / len(tests), 'supported': supported / len(tests)}


def yes(n):
    return 'yes' if n == 1 else 'no'


for one in TESTS:
    got = scores([one], PASSAGES, FLOOR) or {}
    print(f'{one["says"]}  found: {yes(got.get("found"))}  supported: {yes(got.get("supported"))}')


# A number to two places, for printing.
def rounded(n):
    return math.floor((n or 0) * 100 + 0.5) / 100


total = scores(TESTS, PASSAGES, FLOOR) or {}
both = [rounded(total.get('found')), rounded(total.get('supported'))]
print(f'found {both[0]:.2f}, supported {both[1]:.2f}')
print('@bars found-and-supported', both)
```

<!-- cell -->

Places for meaning, chunks to search, a ranking, a floor, and a measure of whether it helped: that is retrieval. A model given good passages answers from them; given poor ones, it answers from them too, which is why the finding is most of the work.
