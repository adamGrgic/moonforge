workspace: evals | Evaluating
project: evals2 | 2 · A model as the judge
joins: ai | Building with AI

# A list of what to look for
## Lines to check
"Why is the sky blue?" has no answer of one word, and a good one can be worded in a hundred ways.

A second model reads the answer and grades it: the **judge**. Asked "is this good?", it says what it likes. Asked small questions, each with a yes or a no, it has less room to wander. That list of what to look for is a **rubric**. The grade is the share of its lines that got a yes.

The stand-in judge reads three kinds of line: `says: word`, `never: word` and `at most: number` of words. The list has one line, and all three answers get the full grade of 1: the long one and the wrong one too.

**In practice.** A model judging a summary can be given a checklist. Does the summary name the main event? Does it add anything that the original never said?

> **Try it.** Add two lines to `LIST`: that the answer says `scatter`, and that it has at most 30 words.

```python start list.py id=evals2-list-py
# Three answers of a model to "Why is the sky blue?", from a table.
ANSWERS = [
    'Sunlight holds every colour. The air scatters blue light the most, '
    'so blue reaches your eye from all over the sky.',
    'What a good question! People have asked it for a very long time. Light from the sun '
    'looks white, but it is made of many colours. The air scatters some of them more than '
    'others, and it scatters blue the most, which is why the sky we see is blue.',
    'Great question! The sky is blue because it mirrors the sea. The sea is very large and '
    'very blue, and its light goes up into the air, where we see it on any clear day.',
]


# A stand-in for a judge: it says yes or no to one line of the list, by rules.
# A real judge is a model, and reads a line written in any words.
def judge(answer, line):
    kind, _, what = line.partition(': ')
    if kind == 'says':
        return what.lower() in answer.lower()
    if kind == 'never':
        return what.lower() not in answer.lower()
    if kind == 'at most':
        return len(answer.split()) <= int(what.split()[0])
    raise ValueError(f'The judge cannot read the line "{line}".')


# What to look for, a line each.
LIST = ['says: light']


# The share of the list's lines that the judge says yes to.
def grade(answer):
    return sum(judge(answer, line) for line in LIST) / len(LIST)


grades = [round(grade(answer), 2) for answer in ANSWERS]
for at, answer in enumerate(ANSWERS):
    print(f'Answer {at + 1}: {grades[at]:g}. It begins "{answer[:40]}"')
print('In the grid: a row for each answer, a column for each line. 1 is a yes.')
print('@grid yes', [[int(judge(answer, line)) for line in LIST] for answer in ANSWERS])
print('@bars grade', grades)
```
```python tests
def _hundredths(answer):
    return round(100 * grade(answer))


def _filled(count):
    return ' '.join(['Light', 'scatters'] + ['la'] * (count - 2))


check('the list has three lines', lambda: len(LIST), 3)
check('the first answer has every line', lambda: _hundredths(ANSWERS[0]), 100)
check('the long one loses a line', lambda: _hundredths(ANSWERS[1]), 67)
check('the wrong and long one loses two', lambda: _hundredths(ANSWERS[2]), 33)
check('a short answer that says nothing of scattering loses a line', lambda: _hundredths('Light bounces off the water.'), 67)
check('it is scatter that is looked for, and no shorter piece of it: scans is not scatters', lambda: _hundredths('Light scans the sky.'), 67)
check('the line asks for scatter: with no s after it, that will do', lambda: _hundredths('Air makes light scatter.'), 100)
check('light is still looked for', lambda: _hundredths('The air scatters blue most.'), 67)
check('a short one that says both has every line, whatever else it says', lambda: _hundredths('Light scatters over the sea.'), 100)
check('30 words are not too many', lambda: _hundredths(_filled(30)), 100)
check('31 words are', lambda: _hundredths(_filled(31)), 67)
```
```done
Three answers, three grades, and the grid says why each lost what it lost. A grade with its reasons can be argued with, and a bare "7 of 10" cannot. This stand-in only looks for words, so "Light does not scatter." would pass too. A real judge reads the meaning, which is why one is used.
```
```python answer
ANSWERS = [
    'Sunlight holds every colour. The air scatters blue light the most, '
    'so blue reaches your eye from all over the sky.',
    'What a good question! People have asked it for a very long time. Light from the sun '
    'looks white, but it is made of many colours. The air scatters some of them more than '
    'others, and it scatters blue the most, which is why the sky we see is blue.',
    'Great question! The sky is blue because it mirrors the sea. The sea is very large and '
    'very blue, and its light goes up into the air, where we see it on any clear day.',
]


def judge(answer, line):
    kind, _, what = line.partition(': ')
    if kind == 'says':
        return what.lower() in answer.lower()
    if kind == 'never':
        return what.lower() not in answer.lower()
    if kind == 'at most':
        return len(answer.split()) <= int(what.split()[0])
    raise ValueError(f'The judge cannot read the line "{line}".')


LIST = ['says: light', 'says: scatter', 'at most: 30']


def grade(answer):
    return sum(judge(answer, line) for line in LIST) / len(LIST)


grades = [round(grade(answer), 2) for answer in ANSWERS]
for at, answer in enumerate(ANSWERS):
    print(f'Answer {at + 1}: {grades[at]:g}. It begins "{answer[:40]}"')
print('In the grid: a row for each answer, a column for each line. 1 is a yes.')
print('@grid yes', [[int(judge(answer, line)) for line in LIST] for answer in ANSWERS])
print('@bars grade', grades)
```

# The judge has habits
## Both ways round
A judge can also be shown two answers and asked which is better. That is how two models, or two ways of asking one, are compared.

But a judge is a model, and models have habits. Shown two answers that are as good as each other, many pick the **first**. Many take the **longer** one for the better one. The stand-in here has both habits.

A habit of place can be caught. Ask twice, the second time with the two changed round. An answer that wins in both places has won. Where the judge says the same word twice, `first` or `second`, it only picks a place, and nobody has won: that is a tie.

**In practice.** Model judges are known to favour an answer for its place or length. Careful comparisons swap the order.

```diagram
across
title: Asking the judge both ways round: a pair is won only where it is won both times
ab[A first, then B]:::0 --> one(The judge):::1
ba[B first, then A]:::0 --> two(The judge):::1
one --> both{The same winner?}:::2
two --> both
both -- yes --> win[That one wins]:::3
both -- no --> tie[A tie]:::4
```

> **Try it.** Write `fair(a, b)`: it asks the judge both ways round, and gives `'a'`, `'b'` or `'tie'`.

```python start habits.py id=evals2-habits-py
# The question was "What is the capital of France?", and this is known to be right.
KNOWN = 'Paris'


# What the stand-in below gives an answer: 3 points for the known answer.
# Its first habit: 1 point for every 5 words.
def points(answer):
    return (3 if KNOWN in answer else 0) + len(answer.split()) / 5


# A stand-in for a judge. It is shown two answers, and says which is better: 'first' or 'second'.
# Its other habit: 1 point for standing first.
def judge(first, second):
    return 'first' if points(first) + 1 >= points(second) else 'second'


# Which of two answers is better: 'a', 'b' or 'tie'. As it begins: it asks once.
def fair(a, b):
    return 'a' if judge(a, b) == 'first' else 'b'


PAIRS = [
    ('It is Paris.', 'It is Lyon.'),
    ('Lyon, I think.', 'Paris.'),
    ('Paris is the capital.', 'The capital is Paris.'),
    ('It is Paris, of course.', 'Of course, it is Paris.'),
    ('Paris.', 'The capital of France is the old city of Paris, which stands on the river Seine.'),
]

place = {'first': 0, 'second': 0}
won = {'a': 0, 'b': 0, 'tie': 0}
for a, b in PAIRS:
    one, other = judge(a, b), judge(b, a)
    place[one] += 1
    place[other] += 1
    won[fair(a, b)] += 1
    print(f'a: {a}\nb: {b}')
    print(f'   With a first, the {one} wins. With b first, the {other} wins.')
    print(f'   Fair: {fair(a, b)}')
print(f'Of 10 times, the judge took the first {place["first"]} times.')
print('@bars place', list(place.values()))
print(f'Fair: a won {won["a"]}, b won {won["b"]}, and {won["tie"]} were a tie.')
print('@bars fair', list(won.values()))
```
```python tests
_its = judge


def _asked(other, a, b):
    """What fair says with another judge in its place, and its own put back after."""
    global judge
    judge = other
    try:
        return fair(a, b)
    finally:
        judge = _its


def _longer(first, second):
    return 'first' if len(first) >= len(second) else 'second'


def _shorter(first, second):
    return 'first' if len(first) <= len(second) else 'second'


def _ways():
    """The ways round that the judge is asked."""
    seen = set()

    def other(first, second):
        seen.add(first + second)
        return 'first'

    _asked(other, 'x', 'y')
    return sorted(seen)


check('a right answer beats a wrong one', lambda: fair('It is Paris.', 'It is Lyon.'), 'a')
check('wherever it stands', lambda: fair('Lyon, I think.', 'Paris.'), 'b')
check('two that are as good as each other are a tie', lambda: fair('Paris is the capital.', 'The capital is Paris.'), 'tie')
check('a judge that always takes the first gives a tie', lambda: _asked(lambda first, second: 'first', 'x', 'y'), 'tie')
check('and so does one that always takes the second', lambda: _asked(lambda first, second: 'second', 'x', 'y'), 'tie')
check('a judge with no habit of place has a winner: a', lambda: _asked(_longer, 'longer', 'short'), 'a')
check('or b', lambda: _asked(_longer, 'short', 'longer'), 'b')
check('it is the judge that says who won, whatever it likes: one that likes them short', lambda: _asked(_shorter, 'longer', 'short'), 'b')
check('it asks both ways round', _ways, ['xy', 'yx'])
```
```done
Two ties, where it gave every pair a winner. Now read the last pair: both are right, and the longer one wins both ways round. Changing them round does not catch that habit.
```
```python answer
KNOWN = 'Paris'


def points(answer):
    return (3 if KNOWN in answer else 0) + len(answer.split()) / 5


def judge(first, second):
    return 'first' if points(first) + 1 >= points(second) else 'second'


def fair(a, b):
    one, other = judge(a, b), judge(b, a)
    if one == 'first' and other == 'second':
        return 'a'
    if one == 'second' and other == 'first':
        return 'b'
    return 'tie'


PAIRS = [
    ('It is Paris.', 'It is Lyon.'),
    ('Lyon, I think.', 'Paris.'),
    ('Paris is the capital.', 'The capital is Paris.'),
    ('It is Paris, of course.', 'Of course, it is Paris.'),
    ('Paris.', 'The capital of France is the old city of Paris, which stands on the river Seine.'),
]

place = {'first': 0, 'second': 0}
won = {'a': 0, 'b': 0, 'tie': 0}
for a, b in PAIRS:
    one, other = judge(a, b), judge(b, a)
    place[one] += 1
    place[other] += 1
    won[fair(a, b)] += 1
    print(f'a: {a}\nb: {b}')
    print(f'   With a first, the {one} wins. With b first, the {other} wins.')
    print(f'   Fair: {fair(a, b)}')
print(f'Of 10 times, the judge took the first {place["first"]} times.')
print('@bars place', list(place.values()))
print(f'Fair: a won {won["a"]}, b won {won["b"]}, and {won["tie"]} were a tie.')
print('@bars fair', list(won.values()))
```

# Check the judge against people
## Against people
A judge is a model too, so it is tested as one. Have **people** grade some answers by hand, and the judge the same ones. Compare.

Look first at **agreement**: the share of answers that both called the same. It can fool you. Where most answers are good, a judge that says "good" to everything agrees most of the time.

So ask what matters. Of the answers people called **bad**, how many did the judge catch? It is there to find those.

The stand-in judge says "good" when an answer has the known fact in it, and also when it is long: its habit.

**Decide, then run.** What share of the bad ones will your `caught` give? Put it in `GUESS` first.

**In practice.** A judge that accepts every answer agrees with most people’s grades when almost every answer is good. Count separately how many of the bad answers it catches.

> **Try it.** Write `caught(answers)`: of the answers people called bad, the share the judge called bad too. There is always a bad one.

```python start people.py id=evals2-people-py
# Decide before you run: of the answers people called bad, the share that the judge caught.
GUESS = 0.67

# Twelve answers of a model. People read each one, and called it good or bad.
# 'fact' says whether the known fact is in it, and 'words' how long it is.
ANSWERS = [
    {'people': 'good', 'fact': True, 'words': 6},
    {'people': 'good', 'fact': True, 'words': 9},
    {'people': 'bad', 'fact': False, 'words': 31},
    {'people': 'good', 'fact': True, 'words': 12},
    {'people': 'good', 'fact': False, 'words': 7},
    {'people': 'bad', 'fact': False, 'words': 8},
    {'people': 'good', 'fact': True, 'words': 22},
    {'people': 'bad', 'fact': False, 'words': 44},
    {'people': 'good', 'fact': True, 'words': 4},
    {'people': 'good', 'fact': True, 'words': 10},
    {'people': 'bad', 'fact': False, 'words': 26},
    {'people': 'good', 'fact': True, 'words': 5},
]


# A stand-in for a judge. Its habit: it takes a long answer for a good one.
def judge(answer):
    return 'good' if answer['fact'] or answer['words'] >= 20 else 'bad'


# The share of answers that the judge and the people call the same.
def agreement(answers):
    return sum(judge(answer) == answer['people'] for answer in answers) / len(answers)


# Of the answers people called bad, the share the judge called bad too.
def caught(answers):
    return 1


# For the grid below: how many answers people called one thing and the judge another.
# It counts in ANSWERS alone, and in no other list.
def count(people, judged):
    return sum(one['people'] == people and judge(one) == judged for one in ANSWERS)


# A share as so many in 100: the nearest whole number, and a half goes up.
def in_hundred(share):
    return f'{int(share * 100 + 0.5)} in 100'


print('In the grid: the rows are what people said, good and then bad.')
print('The columns are what the judge said, good and then bad.')
print('@grid answers', [[count(people, judged) for judged in ('good', 'bad')]
                        for people in ('good', 'bad')])
print(f'The judge agrees with people on {in_hundred(agreement(ANSWERS))}.')
good = sum(one['people'] == 'good' for one in ANSWERS)
print(f'Saying "good" to everything would agree on {in_hundred(good / len(ANSWERS))}.')
print(f'Of the bad answers, the judge caught {in_hundred(caught(ANSWERS))}.')
print(f'You said {in_hundred(GUESS)}.')
```
```python tests
def _brief(people):
    return {'people': people, 'fact': False, 'words': 3}


def _lengthy(people):
    return {'people': people, 'fact': False, 'words': 50}


check('of the four bad answers here it caught one', lambda: caught(ANSWERS), 0.25)
check('one of two', lambda: caught([_brief('bad'), _lengthy('bad')]), 0.5)
check('all of them', lambda: caught([_brief('bad'), _brief('bad'), _brief('bad')]), 1)
check('none of them', lambda: caught([_lengthy('bad'), _lengthy('bad')]), 0)
check('the answers people called good do not count', lambda: caught([_brief('good'), _lengthy('good'), _brief('bad')]), 1)
check('nor those the judge was wrong to call bad', lambda: caught([_brief('good'), _brief('good'), _lengthy('bad'), _brief('bad')]), 0.5)
check('it is the judge that is asked: a bad answer with the fact in it gets by', lambda: caught([{'people': 'bad', 'fact': True, 'words': 3}, _brief('bad')]), 0.5)
```
```done
It agrees with people two times in three, and so would saying "good" to everything. It lets three bad answers in four go by, and those three are the long ones: the people found the judge's habit.
```
```python answer
# Decide before you run: of the answers people called bad, the share that the judge caught.
GUESS = 0.25

# Twelve answers of a model. People read each one, and called it good or bad.
# 'fact' says whether the known fact is in it, and 'words' how long it is.
ANSWERS = [
    {'people': 'good', 'fact': True, 'words': 6},
    {'people': 'good', 'fact': True, 'words': 9},
    {'people': 'bad', 'fact': False, 'words': 31},
    {'people': 'good', 'fact': True, 'words': 12},
    {'people': 'good', 'fact': False, 'words': 7},
    {'people': 'bad', 'fact': False, 'words': 8},
    {'people': 'good', 'fact': True, 'words': 22},
    {'people': 'bad', 'fact': False, 'words': 44},
    {'people': 'good', 'fact': True, 'words': 4},
    {'people': 'good', 'fact': True, 'words': 10},
    {'people': 'bad', 'fact': False, 'words': 26},
    {'people': 'good', 'fact': True, 'words': 5},
]


# A stand-in for a judge. Its habit: it takes a long answer for a good one.
def judge(answer):
    return 'good' if answer['fact'] or answer['words'] >= 20 else 'bad'


# The share of answers that the judge and the people call the same.
def agreement(answers):
    return sum(judge(answer) == answer['people'] for answer in answers) / len(answers)


# Of the answers people called bad, the share the judge called bad too.
def caught(answers):
    bad = [one for one in answers if one['people'] == 'bad']
    return sum(judge(one) == 'bad' for one in bad) / len(bad)


# For the grid below: how many answers people called one thing and the judge another.
# It counts in ANSWERS alone, and in no other list.
def count(people, judged):
    return sum(one['people'] == people and judge(one) == judged for one in ANSWERS)


# A share as so many in 100: the nearest whole number, and a half goes up.
def in_hundred(share):
    return f'{int(share * 100 + 0.5)} in 100'


print('In the grid: the rows are what people said, good and then bad.')
print('The columns are what the judge said, good and then bad.')
print('@grid answers', [[count(people, judged) for judged in ('good', 'bad')]
                        for people in ('good', 'bad')])
print(f'The judge agrees with people on {in_hundred(agreement(ANSWERS))}.')
good = sum(one['people'] == 'good' for one in ANSWERS)
print(f'Saying "good" to everything would agree on {in_hundred(good / len(ANSWERS))}.')
print(f'Of the bad answers, the judge caught {in_hundred(caught(ANSWERS))}.')
print(f'You said {in_hundred(GUESS)}.')
```

## The other way wrong
`caught` gives the share of bad answers the judge caught. A judge can be wrong the other way too: calling a good answer bad. Both matter, and one number alone hides which way a judge errs.

> **Then.** Write `false_alarms(answers)`: of the answers people called good, the share the judge called bad; 0 where people called none good.

```python start alarms.py on
# Of the answers people called good, the share the judge called bad.
def false_alarms(answers):
    return 0


print(f'Bad answers let by: {1 - caught(ANSWERS):.2f}.')
print(f'Good ones called bad: {false_alarms(ANSWERS):.3f}.')
```
```python tests
check('one good answer in eight called bad', lambda: false_alarms(ANSWERS), 0.125)
check('a good answer without the fact', lambda: false_alarms([{'people': 'good', 'fact': False, 'words': 3}]), 1)
check('none called good', lambda: false_alarms([{'people': 'bad', 'fact': False, 'words': 3}]), 0)
check('nothing at all', lambda: false_alarms([]), 0)
```
```done
One good answer in eight called bad, and three bad in four let by: this judge errs towards yes. Two numbers say what a judge is worth, where agreement alone hid its habit.
```
```python answer
# Decide before you run: of the answers people called bad, the share that the judge caught.
GUESS = 0.25

# Twelve answers of a model. People read each one, and called it good or bad.
# 'fact' says whether the known fact is in it, and 'words' how long it is.
ANSWERS = [
    {'people': 'good', 'fact': True, 'words': 6},
    {'people': 'good', 'fact': True, 'words': 9},
    {'people': 'bad', 'fact': False, 'words': 31},
    {'people': 'good', 'fact': True, 'words': 12},
    {'people': 'good', 'fact': False, 'words': 7},
    {'people': 'bad', 'fact': False, 'words': 8},
    {'people': 'good', 'fact': True, 'words': 22},
    {'people': 'bad', 'fact': False, 'words': 44},
    {'people': 'good', 'fact': True, 'words': 4},
    {'people': 'good', 'fact': True, 'words': 10},
    {'people': 'bad', 'fact': False, 'words': 26},
    {'people': 'good', 'fact': True, 'words': 5},
]


# A stand-in for a judge. Its habit: it takes a long answer for a good one.
def judge(answer):
    return 'good' if answer['fact'] or answer['words'] >= 20 else 'bad'


# The share of answers that the judge and the people call the same.
def agreement(answers):
    return sum(judge(answer) == answer['people'] for answer in answers) / len(answers)


# Of the answers people called bad, the share the judge called bad too.
def caught(answers):
    bad = [one for one in answers if one['people'] == 'bad']
    return sum(judge(one) == 'bad' for one in bad) / len(bad)


# For the grid below: how many answers people called one thing and the judge another.
# It counts in ANSWERS alone, and in no other list.
def count(people, judged):
    return sum(one['people'] == people and judge(one) == judged for one in ANSWERS)


# A share as so many in 100: the nearest whole number, and a half goes up.
def in_hundred(share):
    return f'{int(share * 100 + 0.5)} in 100'


print('In the grid: the rows are what people said, good and then bad.')
print('The columns are what the judge said, good and then bad.')
print('@grid answers', [[count(people, judged) for judged in ('good', 'bad')]
                        for people in ('good', 'bad')])
print(f'The judge agrees with people on {in_hundred(agreement(ANSWERS))}.')
good = sum(one['people'] == 'good' for one in ANSWERS)
print(f'Saying "good" to everything would agree on {in_hundred(good / len(ANSWERS))}.')
print(f'Of the bad answers, the judge caught {in_hundred(caught(ANSWERS))}.')
print(f'You said {in_hundred(GUESS)}.')


def false_alarms(answers):
    good = [one for one in answers if one['people'] == 'good']
    if not good:
        return 0
    return sum(judge(one) == 'bad' for one in good) / len(good)


print(f'Bad answers let by: {1 - caught(ANSWERS):.2f}.')
print(f'Good ones called bad: {false_alarms(ANSWERS):.3f}.')
```

# Which list catches more
## A better list
Here too you are given an empty function and nothing more. What it needs, you have written in this part.

People called each of twelve answers to "Why is the sky blue?" good or bad. The stand-in judge says yes or no to one line of a list, as in the first lab. It still has its habit: to an answer of 40 words or more it says yes, whatever word the line asks for.

A list **catches** an answer when the judge says no to any of its lines. Three lists are tried, each a line longer than the one before.

**In practice.** To improve a judge's checklist, try it on answers people have graded. Count good answers it refuses as well as bad ones it accepts.

> **Try it.** Write `caught(lines, answers)`: of the answers people called bad, the share that the list `lines` catches. Here too there is always a bad one.

```python start catches.py id=evals2-catches-py
# Twelve answers of a model to "Why is the sky blue?". People called each good or bad.
# 'says' holds the words in it that matter, and 'words' is how long it is.
ANSWERS = [
    {'people': 'good', 'says': ['light', 'scatter'], 'words': 21},
    {'people': 'good', 'says': ['light', 'scatter'], 'words': 18},
    {'people': 'bad', 'says': ['light'], 'words': 14},
    {'people': 'good', 'says': ['light', 'scatter'], 'words': 25},
    {'people': 'bad', 'says': ['sea'], 'words': 10},
    {'people': 'good', 'says': ['light', 'scatter'], 'words': 12},
    {'people': 'bad', 'says': ['light', 'sea'], 'words': 52},
    {'people': 'good', 'says': ['light', 'scatter'], 'words': 30},
    {'people': 'bad', 'says': [], 'words': 44},
    {'people': 'good', 'says': ['light', 'scatter'], 'words': 9},
    {'people': 'bad', 'says': ['light', 'scatter'], 'words': 28},
    {'people': 'good', 'says': ['light', 'scatter'], 'words': 27},
]


# A stand-in for a judge: it says yes or no to one line of a list.
# Its habit: to an answer of 40 words or more it says yes, whatever word is asked for.
def judge(answer, line):
    kind, _, what = line.partition(': ')
    if kind == 'says':
        return what in answer['says'] or answer['words'] >= 40
    if kind == 'at most':
        return answer['words'] <= int(what)
    raise ValueError(f'The judge cannot read the line "{line}".')


LISTS = [
    ['says: light'],
    ['says: light', 'says: scatter'],
    ['says: light', 'says: scatter', 'at most: 30'],
]


def caught(lines, answers):
    pass


shares = []
for at, lines in enumerate(LISTS):
    share = caught(lines, ANSWERS)
    if share is None:
        print(f'List {at + 1}, of {len(lines)}: no share yet.')
    else:
        print(f'List {at + 1}, of {len(lines)}: it catches {share:.2f} of the bad answers.')
        shares.append(share)
if shares:
    print('@bars caught', shares)
```
```python tests
_its = judge


def _asked(other, lines, answers):
    """What is caught with another judge in its place, and its own put back after."""
    global judge
    judge = other
    try:
        return caught(lines, answers)
    finally:
        judge = _its


def _one(people, says, words):
    return {'people': people, 'says': says, 'words': words}


def _lines_asked(lines):
    """The lines that a judge who says yes to everything is asked of one bad answer."""
    seen = set()

    def other(answer, line):
        seen.add(line)
        return True

    _asked(other, lines, [_one('bad', [], 5)])
    return sorted(seen)


check('one line catches one of the five bad answers', lambda: caught(LISTS[0], ANSWERS), 0.2)
check('two lines catch two', lambda: caught(LISTS[1], ANSWERS), 0.4)
check('three lines catch four', lambda: caught(LISTS[2], ANSWERS), 0.8)
check('a no to any line catches it, the last line too', lambda: caught(['says: light', 'at most: 5'], [_one('bad', ['light'], 10)]), 1)
check('or the first', lambda: caught(['says: scatter', 'at most: 50'], [_one('bad', ['light'], 10)]), 1)
check('a yes to every line lets it by', lambda: caught(['says: light', 'at most: 50'], [_one('bad', ['light'], 10)]), 0)
check('the answers people called good do not count', lambda: caught(['says: light'], [_one('good', [], 5), _one('good', ['light'], 5), _one('bad', [], 5)]), 1)
check('it is the share of the bad ones', lambda: caught(['says: light'], [_one('bad', [], 5), _one('bad', ['light'], 5), _one('bad', ['light'], 5), _one('good', [], 5)]), 1 / 3)
check('it is the judge that is asked: one that says yes to everything catches nothing', lambda: _asked(lambda answer, line: True, LISTS[2], ANSWERS), 0)
check('and one that says no to everything catches all', lambda: _asked(lambda answer, line: False, LISTS[0], ANSWERS), 1)
check('it asks of every line of the list it was given', lambda: _lines_asked(['says: a', 'says: b', 'at most: 9']), ['at most: 9', 'says: a', 'says: b'])
```
```done
One of five, then two, then four: a line of the list mended the judge's habit. One bad answer still gets by all three lists. It says the right words and means the wrong thing, and only a reader finds that.
```
```python answer
ANSWERS = [
    {'people': 'good', 'says': ['light', 'scatter'], 'words': 21},
    {'people': 'good', 'says': ['light', 'scatter'], 'words': 18},
    {'people': 'bad', 'says': ['light'], 'words': 14},
    {'people': 'good', 'says': ['light', 'scatter'], 'words': 25},
    {'people': 'bad', 'says': ['sea'], 'words': 10},
    {'people': 'good', 'says': ['light', 'scatter'], 'words': 12},
    {'people': 'bad', 'says': ['light', 'sea'], 'words': 52},
    {'people': 'good', 'says': ['light', 'scatter'], 'words': 30},
    {'people': 'bad', 'says': [], 'words': 44},
    {'people': 'good', 'says': ['light', 'scatter'], 'words': 9},
    {'people': 'bad', 'says': ['light', 'scatter'], 'words': 28},
    {'people': 'good', 'says': ['light', 'scatter'], 'words': 27},
]


def judge(answer, line):
    kind, _, what = line.partition(': ')
    if kind == 'says':
        return what in answer['says'] or answer['words'] >= 40
    if kind == 'at most':
        return answer['words'] <= int(what)
    raise ValueError(f'The judge cannot read the line "{line}".')


LISTS = [
    ['says: light'],
    ['says: light', 'says: scatter'],
    ['says: light', 'says: scatter', 'at most: 30'],
]


def caught(lines, answers):
    bad = [one for one in answers if one['people'] == 'bad']
    found = [one for one in bad if not all(judge(one, line) for line in lines)]
    return len(found) / len(bad)


shares = []
for at, lines in enumerate(LISTS):
    share = caught(lines, ANSWERS)
    if share is None:
        print(f'List {at + 1}, of {len(lines)}: no share yet.')
    else:
        print(f'List {at + 1}, of {len(lines)}: it catches {share:.2f} of the bad answers.')
        shares.append(share)
if shares:
    print('@bars caught', shares)
```

<!-- cell -->

Where no answer is known, a judge reads, and a judge has habits: an order it favours, a length it trusts. Ask it both ways round, check it against people, and count how it errs both ways. The next part uses these scores to say whether a change made things worse.
