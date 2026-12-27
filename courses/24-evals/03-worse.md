workspace: evals | Evaluating
project: evals3 | 3 · A change for the worse
joins: ai | Building with AI

# Before and after
## What broke
You change the **prompt**: the words a model is given, the question and whatever stands before it. Its score goes from 8 of 12 to 9. Is it better?

Look at each question, and not only at the sum. A change can put three answers right and break two that were right. The two it broke are what people meet tomorrow, and the sum hides them. A question that was right and is now wrong is a **regression**: a step back.

Here `marks(table)` gives a 1 for each right answer and a 0 for each wrong one. It is asked for the stand-in model's answers before the change, and after it.

**In practice.** A change can break something that used to work. A test that passed before and fails now can uncover such a regression.

> **Try it.** Write `broken(was, now)`: the places, counted from 0, where `was` has a 1 and `now` has a 0.

```python start before.py id=evals3-before-py
# The test set: twelve questions, each with the answer known to be right.
TEST_SET = [
    ('What is 2 + 2?', '4'),
    ('What is the capital of France?', 'Paris'),
    ('How many days are in a week?', '7'),
    ('What colour is a clear sky by day?', 'blue'),
    ('How many legs has a spider?', '8'),
    ('What is the opposite of hot?', 'cold'),
    ('Which planet do we live on?', 'Earth'),
    ('What is 10 - 7?', '3'),
    ('How many sides has a triangle?', '3'),
    ('What is frozen water called?', 'ice'),
    ('Which month comes first in the year?', 'January'),
    ('How many minutes are in an hour?', '60'),
]

# A stand-in for a model: its answers from a table, before the prompt was changed and after.
BEFORE = ['4', 'Paris', '7', 'blue', '6', 'cold', 'Mars', '3', '3', 'ice', 'March', '50']
AFTER = ['4', 'Paris', '7', 'grey', '8', 'cold', 'Earth', '3', '4', 'ice', 'January', '50']


# A 1 for each answer of the table that is right, and a 0 for each that is wrong.
def marks(table):
    return [1 if said == known else 0 for said, (ask, known) in zip(table, TEST_SET)]


# The places, counted from 0, of the questions that were right and are now wrong.
def broken(was, now):
    return []


was, now = marks(BEFORE), marks(AFTER)
print(f'Before: {sum(was)} of 12. After: {sum(now)} of 12.')
print('In the grid: the upper row is before, the lower one after. 1 is right.')
print('@grid right', [was, now])
print(f'Broken by the change: {len(broken(was, now))}')
for at in broken(was, now):
    ask, known = TEST_SET[at]
    print(f'  {ask} It said {BEFORE[at]}, and now says {AFTER[at]}.')
```
```python tests
def _places(was, now):
    """The places in their order, however they were gathered."""
    return sorted(broken(was, now))


check('the change broke the sky and the triangle', lambda: _places(marks(BEFORE), marks(AFTER)), [3, 8])
check('one that was right and is wrong', lambda: _places([1, 1, 0], [1, 0, 0]), [1])
check('one that was put right is not broken', lambda: _places([0, 1], [1, 1]), [])
check('nor is one that was wrong and still is', lambda: _places([0, 0, 1], [0, 0, 1]), [])
check('all of them', lambda: _places([1, 1], [0, 0]), [0, 1])
check('the same sum, and two broken', lambda: _places([1, 0, 1, 0], [0, 1, 0, 1]), [0, 2])
check('a list of any length: the last of 13', lambda: _places([1] * 13, [1] * 12 + [0]), [12])
```
```done
One more right, and two that people could count on are gone. Whether to let the change out is yours to say, but now you say it knowing which two.
```
```python answer
# The test set: twelve questions, each with the answer known to be right.
TEST_SET = [
    ('What is 2 + 2?', '4'),
    ('What is the capital of France?', 'Paris'),
    ('How many days are in a week?', '7'),
    ('What colour is a clear sky by day?', 'blue'),
    ('How many legs has a spider?', '8'),
    ('What is the opposite of hot?', 'cold'),
    ('Which planet do we live on?', 'Earth'),
    ('What is 10 - 7?', '3'),
    ('How many sides has a triangle?', '3'),
    ('What is frozen water called?', 'ice'),
    ('Which month comes first in the year?', 'January'),
    ('How many minutes are in an hour?', '60'),
]

# A stand-in for a model: its answers from a table, before the prompt was changed and after.
BEFORE = ['4', 'Paris', '7', 'blue', '6', 'cold', 'Mars', '3', '3', 'ice', 'March', '50']
AFTER = ['4', 'Paris', '7', 'grey', '8', 'cold', 'Earth', '3', '4', 'ice', 'January', '50']


# A 1 for each answer of the table that is right, and a 0 for each that is wrong.
def marks(table):
    return [1 if said == known else 0 for said, (ask, known) in zip(table, TEST_SET)]


# The places, counted from 0, of the questions that were right and are now wrong.
def broken(was, now):
    return [at for at in range(len(was)) if was[at] == 1 and now[at] == 0]


was, now = marks(BEFORE), marks(AFTER)
print(f'Before: {sum(was)} of 12. After: {sum(now)} of 12.')
print('In the grid: the upper row is before, the lower one after. 1 is right.')
print('@grid right', [was, now])
print(f'Broken by the change: {len(broken(was, now))}')
for at in broken(was, now):
    ask, known = TEST_SET[at]
    print(f'  {ask} It said {BEFORE[at]}, and now says {AFTER[at]}.')
```

## What was mended
A score that rose by one may hide more: some answers mended, others broken. Both lists are needed to see what a change did.

> **Then.** Write `mended(was, now)`: the places where `was` has a 0 and `now` a 1.

```python start mended.py on
# The places, counted from 0, of the questions that were wrong and are now right.
def mended(was, now):
    return []


print(f'Mended: {len(mended(was, now))}, broken: {len(broken(was, now))}.')
```
```python tests
check('three mended', lambda: mended(was, now), [4, 6, 10])
check('a one that stays a one is neither', lambda: mended([1, 0], [1, 1]), [1])
check('nothing changed, nothing mended', lambda: mended([0, 1], [0, 1]), [])
```
```done
Three mended and two broken: a score up by one hides five changes. A change that mends many and breaks a few that people rely on may still be the wrong one to let out.
```
```python answer
# The test set: twelve questions, each with the answer known to be right.
TEST_SET = [
    ('What is 2 + 2?', '4'),
    ('What is the capital of France?', 'Paris'),
    ('How many days are in a week?', '7'),
    ('What colour is a clear sky by day?', 'blue'),
    ('How many legs has a spider?', '8'),
    ('What is the opposite of hot?', 'cold'),
    ('Which planet do we live on?', 'Earth'),
    ('What is 10 - 7?', '3'),
    ('How many sides has a triangle?', '3'),
    ('What is frozen water called?', 'ice'),
    ('Which month comes first in the year?', 'January'),
    ('How many minutes are in an hour?', '60'),
]

# A stand-in for a model: its answers from a table, before the prompt was changed and after.
BEFORE = ['4', 'Paris', '7', 'blue', '6', 'cold', 'Mars', '3', '3', 'ice', 'March', '50']
AFTER = ['4', 'Paris', '7', 'grey', '8', 'cold', 'Earth', '3', '4', 'ice', 'January', '50']


# A 1 for each answer of the table that is right, and a 0 for each that is wrong.
def marks(table):
    return [1 if said == known else 0 for said, (ask, known) in zip(table, TEST_SET)]


# The places, counted from 0, of the questions that were right and are now wrong.
def broken(was, now):
    return [at for at in range(len(was)) if was[at] == 1 and now[at] == 0]


was, now = marks(BEFORE), marks(AFTER)
print(f'Before: {sum(was)} of 12. After: {sum(now)} of 12.')
print('In the grid: the upper row is before, the lower one after. 1 is right.')
print('@grid right', [was, now])
print(f'Broken by the change: {len(broken(was, now))}')
for at in broken(was, now):
    ask, known = TEST_SET[at]
    print(f'  {ask} It said {BEFORE[at]}, and now says {AFTER[at]}.')


def mended(was, now):
    return [at for at in range(len(was)) if was[at] == 0 and now[at] == 1]


print(f'Mended: {len(mended(was, now))}, broken: {len(broken(was, now))}.')
```

# Is the difference real?
## Luck or not
A change **won** 9 questions: they were wrong, and are right. It **lost** 3 that were right. Is it better, or was that luck?

Suppose it made no difference. Then these 9 + 3 questions (no others count) each fell one way or the other like a **coin**: heads for won. Toss 12 coins, and see whether heads come up 9 times or more: one **round**. Play 10,000 rounds, and count how often they do. If luck does it often, the lead proves nothing. Many call it real when luck does it under 1 time in 20, which is 0.05.

`heads_in(n)` counts the heads in `n` tosses.

**Decide, then run.** How often will your `luck` give 9 to 3? Put it in `GUESS`.

**In practice.** In a sign test, each question where the two versions differ counts as a win or a loss. The test asks how surprising the lead would be if either side were equally likely to win.

> **Try it.** Write `luck(won, lost)`: of 10,000 rounds of `won + lost` tosses, the share with at least `won` heads.

```python start real.py id=evals3-real-py
# Decide before you run: how often luck alone gives a lead of 9 to 3, from 0 to 1.
GUESS = 0.01

# Chance from a seed: a number from 0 to 1, and the same ones on every run.
seed = 7


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32


# A coin: heads half of the time.
def heads():
    return chance() < 0.5


# How many of n tosses of the coin are heads.
def heads_in(n):
    return sum(heads() for _ in range(n))


# Of 10,000 rounds of won + lost tosses, the share with at least `won` heads.
# As it begins: it plays no round.
def luck(won, lost):
    return 1


# The same lead, three to one, on more and more questions.
for times in range(1, 7):
    won, lost = 3 * times, times
    share = luck(won, lost)
    says = 'less than 1 time in 20' if share < 0.05 else 'too often to tell'
    print(f'{won} to {lost}: luck alone does it {share:.3f} of the time, {says}')
    if won == 9:
        print(f'   You said {GUESS}.')
    print('@line luck/luck-alone', won + lost, share)
    print('@line luck/1-in-20', won + lost, 0.05)
```
```python tests
def _from(won, lost):
    global seed
    seed = 7
    return luck(won, lost)


def _within(one, low, high):
    return one is not None and low <= one <= high


check('9 to 3: about 7 times in 100, from 0.058 to 0.088', lambda: _within(_from(9, 3), 0.058, 0.088))
check('15 to 5: about 2 times in 100, from 0.012 to 0.03', lambda: _within(_from(15, 5), 0.012, 0.03))
check('5 to 5: more than half of the time, from 0.59 to 0.66', lambda: _within(_from(5, 5), 0.59, 0.66))
check('2 to 0: two heads of two, a time in four, from 0.22 to 0.28', lambda: _within(_from(2, 0), 0.22, 0.28))
check('10 to 0: hardly ever, from 0 to 0.005', lambda: _within(_from(10, 0), 0, 0.005))
check('0 to 10: always, since no heads are needed', lambda: _from(0, 10), 1)
check('every toss is of chance(), so the same seed gives the same: how far two runs are apart', lambda: abs(_from(6, 2) - _from(6, 2)), 0)

_its = chance
_tosses = 0


def _told(give, won, lost):
    """luck with a chance that is told what to give. It counts the tosses, and its own is put back after."""
    global chance, _tosses
    _tosses = 0

    def told():
        global _tosses
        _tosses += 1
        return give

    chance = told
    try:
        return luck(won, lost)
    finally:
        chance = _its


check('where every toss is heads, 3 to 1 comes every time', lambda: _told(0.1, 3, 1), 1)
check('where none is, it never comes', lambda: _told(0.9, 3, 1), 0)
check('luck(9, 3) plays 10,000 rounds of 12 tosses: the tosses it makes', lambda: (_told(0.1, 9, 3), _tosses)[1], 120000)
```
```done
Three to one on 4 questions proves nothing, and on 16 luck does it less than 1 time in 20. The same lead means more the more questions it is counted on. Read the number rightly: it is how often luck alone gives such a lead. It is not the chance that the change is no better. And 1 time in 20 is not never. Try twenty changes that do nothing, and more often than not one of them passes. A prompt changed until these questions pass has learned these questions. So keep some questions aside, and look at them once.
```
```python answer
GUESS = 0.07

seed = 7


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32


def heads():
    return chance() < 0.5


def heads_in(n):
    return sum(heads() for _ in range(n))


def luck(won, lost):
    often = sum(heads_in(won + lost) >= won for _ in range(10000))
    return often / 10000


for times in range(1, 7):
    won, lost = 3 * times, times
    share = luck(won, lost)
    says = 'less than 1 time in 20' if share < 0.05 else 'too often to tell'
    print(f'{won} to {lost}: luck alone does it {share:.3f} of the time, {says}')
    if won == 9:
        print(f'   You said {GUESS}.')
    print('@line luck/luck-alone', won + lost, share)
    print('@line luck/1-in-20', won + lost, 0.05)
```

<!-- cell -->

The same lead of three to one, on more questions, worked out exactly: how often a coin alone would give it.

| Questions | Won | Chance that luck does it |
|---:|---:|---:|
| 4 | 3 | 0.3125 |
| 8 | 6 | 0.1445 |
| 16 | 12 | 0.0384 |
| 32 | 24 | 0.0035 |

A lead is news only once luck would rarely give it. One time in twenty is a common line to draw; draw yours before you look.

# A gate that says no
## Two rules
A check by hand is forgotten on a busy day. So a program checks every change before it goes out, and says no to one for the worse. That is a **gate**.

A gate needs rules that anybody can read. Two will do here:

- The score may not fall.
- Some questions matter most: a wrong answer there costs money, or hurts somebody. Their places are in the list `MUST`, and after the change each of them has to be right.

So a higher score does not open the gate where a question of `MUST` is wrong.

The stand-in model's marks are in tables, a 1 for each right answer: before, and after each of three changes.

**In practice.** A software project can require certain checks to pass before a change is accepted. A failed check then holds the change back.

> **Try it.** Write `gate(was, now)`: `True` where both rules hold, and `False` where one does not.

```python start gate.py id=evals3-gate-py
# The marks of a stand-in model on twelve questions, from a table: 1 is right, 0 is wrong.
WAS = [1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0]

# Its marks after each of three changes.
CHANGES = {
    'A shorter prompt': [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0],
    'Two examples in the prompt': [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
    'A cheaper model': [1, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0],
}

# The places, counted from 0, of the questions that have to be right.
MUST = [0, 1, 7]


# Whether a change may go out. As it begins: every one may.
def gate(was, now):
    return True


scores = [sum(WAS)]
refused = []
print(f'Before: {sum(WAS)} of 12.')
for number, (name, now) in enumerate(CHANGES.items(), 1):
    may = gate(WAS, now)
    scores.append(sum(now))
    if not may:
        refused.append(number)
    print(f'{name}: {sum(now)} of 12. The gate says {"yes" if may else "no"}.')
print('The bars: before, and after each change. Those the gate refused are marked.')
print('@bars score', scores, *refused)
```
```python tests
def _but(marks, *places):
    """The same marks, but for these places, where each is the other."""
    return [1 - one if at in places else one for at, one in enumerate(marks)]


def _with_five():
    """The gate with one more place in MUST, taken out again after."""
    MUST.append(5)
    try:
        return gate(_but(_ALL, 5), _but(_ALL, 5))
    finally:
        MUST.pop()


_ALL = [1] * 12
check('a shorter prompt may go out', lambda: gate(WAS, CHANGES['A shorter prompt']), True)
check('two examples may not: the score rose, and a question of MUST broke', lambda: gate(WAS, CHANGES['Two examples in the prompt']), False)
check('a cheaper model may not: the score fell', lambda: gate(WAS, CHANGES['A cheaper model']), False)
check('the same score may go out', lambda: gate(WAS, _but(WAS, 4, 5)), True)
check('one question fewer may not', lambda: gate(_ALL, _but(_ALL, 11)), False)
check('on a list of any length: the last of 13 questions fell', lambda: gate([1] * 13, [1] * 12 + [0]), False)
check('each question of MUST is looked at, the last too', lambda: gate(_but(_ALL, 3, 4), _but(_ALL, 7)), False)
check('one of MUST that was wrong before has to be right after', lambda: gate(_but(_ALL, 0, 5), _but(_ALL, 0)), False)
check('a wrong answer outside MUST does not close it', lambda: gate(_but(_ALL, 3, 4), _but(_ALL, 5)), True)
check('one of MUST that the change put right does not close it', lambda: gate(_but(_ALL, 1), _but(_ALL, 5)), True)
check('the places are read from MUST: with 5 added to it, a wrong answer there closes it', _with_five, False)
check('gate answers True or False, and not 1 or 0', lambda: type(gate(WAS, CHANGES['A shorter prompt'])) is bool and type(gate(WAS, CHANGES['A cheaper model'])) is bool)
```
```done
The gate let one of three out, and refused one whose score had risen. It is only as good as its test set: when a fault gets past it, add the question that would have caught it.
```
```python answer
WAS = [1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0]

CHANGES = {
    'A shorter prompt': [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0],
    'Two examples in the prompt': [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
    'A cheaper model': [1, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0],
}

MUST = [0, 1, 7]


def gate(was, now):
    return sum(now) >= sum(was) and all(now[at] == 1 for at in MUST)


scores = [sum(WAS)]
refused = []
print(f'Before: {sum(WAS)} of 12.')
for number, (name, now) in enumerate(CHANGES.items(), 1):
    may = gate(WAS, now)
    scores.append(sum(now))
    if not may:
        refused.append(number)
    print(f'{name}: {sum(now)} of 12. The gate says {"yes" if may else "no"}.')
print('The bars: before, and after each change. Those the gate refused are marked.')
print('@bars score', scores, *refused)
```

# Yes, no or cannot tell
## Three answers
The last lab begins with an empty `verdict`. What it needs, you have written in this part. Only `luck(won, lost)` is given, as you made it in the lab before.

A fall of one question may be luck, and the last gate refuses it. So this one has three answers:

- `'no'` where a question of `MUST` is wrong after the change.
- Else count the questions won (wrong, now right) and lost (right, now wrong). `'yes'` where luck alone gives a lead of won over lost less than 1 time in 20.
- `'no'` where luck alone gives a lead of lost over won less than 1 time in 20.
- Else `'cannot tell'`: it takes more questions.

Each call of `luck` begins from the same seed, so the same marks always get the same verdict.

**In practice.** A test can pass and fail on the very same program. Such a test is called flaky, and it can hold back a good change.

> **Try it.** Write `verdict(was, now)`.

```python start verdict.py id=evals3-verdict-py
# Chance from a seed: a number from 0 to 1.
seed = 7


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32


# How many of n tosses of a coin are heads.
def heads_in(n):
    return sum(chance() < 0.5 for _ in range(n))


# How often luck alone gives a lead of won to lost: of 10,000 rounds of won + lost tosses,
# the share with at least `won` heads. Every call begins from the same seed.
def luck(won, lost):
    global seed
    seed = 7
    often = sum(heads_in(won + lost) >= won for _ in range(10000))
    return often / 10000


# The marks of a stand-in model on twenty questions, from a table: 1 is right, 0 is wrong.
WAS = [1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0]

# Its marks after each of four changes.
CHANGES = {
    'Two examples': [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0],
    'A shorter prompt': [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
    'A politer prompt': [1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0],
    'A cheaper model': [1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0],
}

# The places, counted from 0, of the questions that have to be right.
MUST = [0, 1, 7]


def verdict(was, now):
    pass


scores = [sum(WAS)]
refused = []
print(f'Before: {sum(WAS)} of 20.')
for number, (name, now) in enumerate(CHANGES.items(), 1):
    says = verdict(WAS, now)
    scores.append(sum(now))
    if says == 'no':
        refused.append(number)
    print(f'{name}: {sum(now)} of 20. The gate says: {says or "nothing yet"}.')
print('The bars: before, and after each change. Those the gate refused are marked.')
print('@bars score', scores, *refused)
```
```python tests
def _but(marks, *places):
    """The same marks, but for these places, where each is the other."""
    return [1 - one if at in places else one for at, one in enumerate(marks)]


def _lead(won, lost):
    """The verdict on a change that won and lost so many questions of 40, with none of MUST among them."""
    was = [1] * 8 + [0] * won + [1] * lost + [1] * (32 - won - lost)
    return verdict(was, _but(was, *range(8, 8 + won + lost)))


def _with_nine():
    """The verdict with one more place in MUST, taken out again after."""
    MUST.append(9)
    try:
        return verdict(_NONE, _but(_ALL, 9))
    finally:
        MUST.pop()


_ALL, _NONE = [1] * 20, [0] * 20
check('two examples won 6 and lost none', lambda: verdict(WAS, CHANGES['Two examples']), 'yes')
check('a shorter prompt won 7 and lost 1, and the one is of MUST', lambda: verdict(WAS, CHANGES['A shorter prompt']), 'no')
check('a politer prompt won 3 and lost 2', lambda: verdict(WAS, CHANGES['A politer prompt']), 'cannot tell')
check('a cheaper model lost 6 and won none', lambda: verdict(WAS, CHANGES['A cheaper model']), 'no')
check('5 to 0 is a lead that luck seldom gives', lambda: _lead(5, 0), 'yes')
check('4 to 0 is not yet', lambda: _lead(4, 0), 'cannot tell')
check('12 to 4', lambda: _lead(12, 4), 'yes')
check('9 to 3', lambda: _lead(9, 3), 'cannot tell')
check('5 to 5', lambda: _lead(5, 5), 'cannot tell')
check('0 to 5', lambda: _lead(0, 5), 'no')
check('0 to 4', lambda: _lead(0, 4), 'cannot tell')
check('4 to 12', lambda: _lead(4, 12), 'no')
check('3 to 9', lambda: _lead(3, 9), 'cannot tell')
check('nothing changed', lambda: verdict(_ALL, _ALL), 'cannot tell')
check('only what changed is tossed for: 5 to 0 among 60 questions', lambda: verdict([1] * 55 + [0] * 5, [1] * 60), 'yes')
check('one of MUST that broke, though 19 others were won', lambda: verdict(_but(_NONE, 7), _but(_ALL, 7)), 'no')
check('one of MUST that was wrong before and is wrong after, the last of them too', lambda: verdict(_NONE, _but(_ALL, 7)), 'no')
check('one of MUST that the change put right does not close it', lambda: verdict(_NONE, _ALL), 'yes')
check('the places are read from MUST: with 9 added to it, a wrong answer there is a no', _with_nine, 'no')
check('13 to 5, where the chance is hard by the line', lambda: _lead(13, 5), 'yes')
check('and the other way round: 5 to 13', lambda: _lead(5, 13), 'no')

_its = chance


def _tosses(won, lost):
    """How many tosses are made for one verdict, and what they add up to. A chance that counts stands in for its own."""
    global chance
    made = [0, 0]

    def counted():
        one = _its()
        made[0] += 1
        made[1] += one
        return one

    chance = counted
    try:
        _lead(won, lost)
    finally:
        chance = _its
    return made


def _rounds(won, lost):
    """Whether the tosses made for one verdict are 50,000 or so many times that."""
    many, _ = _tosses(won, lost)
    return many > 0 and many % 50000 == 0


check('luck is asked as it is given, 10,000 rounds of 5 tosses each time: the tosses made for 5 to 0 are 50,000, or twice that', lambda: _rounds(5, 0))
check('the same marks get the same tosses every time, as luck begins from the same seed: 5 to 0 twice, and 0 to 1 twice', lambda: all(_tosses(*one) == _tosses(*one) for one in [(5, 0), (0, 1)]))
```
```done
A whole gate from an empty page. It let one change out and refused two. Of the politer prompt it could not tell: 3 to 2 on twenty questions is no news, and the honest answer to it is more questions. Three things to know of this gate. Its line is drawn for each way apart, 1 time in 20 for a yes and 1 time in 20 for a no, so of changes that do nothing about 1 in 10 still get a verdict. Its rounds only come near the chance. For 13 to 5 they say 0.048 from this seed and 0.051 from another, on either side of the line, which is why every call begins from the same seed. And that chance can be worked out exactly, with no coin at all: for 13 to 5 it is 12,616 in 262,144. A real gate does that.
```
```python answer
seed = 7


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32


def heads_in(n):
    return sum(chance() < 0.5 for _ in range(n))


def luck(won, lost):
    global seed
    seed = 7
    often = sum(heads_in(won + lost) >= won for _ in range(10000))
    return often / 10000


WAS = [1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0]

CHANGES = {
    'Two examples': [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0],
    'A shorter prompt': [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
    'A politer prompt': [1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0],
    'A cheaper model': [1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0],
}

MUST = [0, 1, 7]


def verdict(was, now):
    if any(now[at] != 1 for at in MUST):
        return 'no'
    won = sum(one == 0 and other == 1 for one, other in zip(was, now))
    lost = sum(one == 1 and other == 0 for one, other in zip(was, now))
    if luck(won, lost) < 0.05:
        return 'yes'
    if luck(lost, won) < 0.05:
        return 'no'
    return 'cannot tell'


scores = [sum(WAS)]
refused = []
print(f'Before: {sum(WAS)} of 20.')
for number, (name, now) in enumerate(CHANGES.items(), 1):
    says = verdict(WAS, now)
    scores.append(sum(now))
    if says == 'no':
        refused.append(number)
    print(f'{name}: {sum(now)} of 20. The gate says: {says or "nothing yet"}.')
print('The bars: before, and after each change. Those the gate refused are marked.')
print('@bars score', scores, *refused)
```

<!-- cell -->

A test set with known answers, judges held to people, and a gate that answers yes, no or cannot tell: that is how a change to a prompt or a model is let out, or kept back, on evidence and not on how its answers seem.
