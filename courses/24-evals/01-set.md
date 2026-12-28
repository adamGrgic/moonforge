workspace: evals | Evaluating
project: evals1 | 1 · A test set
joins: ai | Building with AI

# Questions with known answers
## Same, or not
A language **model** is a program that answers questions in words. You change how you ask it, and its answers seem better. Seeming is no measure.

Write the questions down, each with the answer you know to be right. That list is a **test set**. Ask each, compare what the model said with what is known, and count. The count is its **score**.

Here a stand-in for the model answers from a table.

`same(said, known)` decides whether an answer is right. It wants them letter for letter, so `four` is wrong where `4` is known, and so are `Paris.` and `Blue`. That makes its score too low.

**In practice.** The public maths test GSM8K gives questions with worked answers. Different models can try the same questions and have their final numbers checked against the same answers.

> **Try it.** Change `same` so that a number of `NUMBERS` is its figure (`four` is `4`), and capitals and a full stop at the end do not matter. `text[:-1]` is all but the last sign.

```python start known.py id=evals1-known-py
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

# A stand-in for a model: it answers from a table, the same on every run. Some are wrong.
TABLE = ['four', 'Paris.', '7', 'Blue', 'six', 'cold',
         'earth', '3', 'Three.', 'ice', 'March', '60']


def model(ask):
    questions = [question for question, known in TEST_SET]
    return TABLE[questions.index(ask)]


NUMBERS = {'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'six': '6', 'seven': '7'}


# Whether what was said is the known answer. As it begins: only letter for letter.
# These will help: lower(), endswith('.'), text[:-1] and NUMBERS.
# NUMBERS.get('four') is '4'. NUMBERS.get('cold') is None: cold is no number.
def same(said, known):
    return said == known


strict = yours = 0
for ask, known in TEST_SET:
    said = model(ask)
    if said == known:
        strict += 1
    mark = 'right' if same(said, known) else 'wrong'
    if mark == 'right':
        yours += 1
    print(f'{mark}: "{said}" where "{known}" is known. {ask}')
print(f'Letter for letter: {strict} of 12. With your same: {yours} of 12.')
print('@bars score', [strict, yours])
```
```python tests
check('four is 4', lambda: same('four', '4'))
check('a full stop at the end does not matter', lambda: same('Paris.', 'Paris'))
check('capitals do not matter, in what was said or in what is known', lambda: same('Blue', 'blue') and same('earth', 'Earth'))
check('all three at once: Three. is 3', lambda: same('Three.', '3'))
check('every number of NUMBERS is its figure: those that are not', lambda: [word for word, figure in NUMBERS.items() if not same(word, figure)], [])
check('whichever of the two is in letters: 6 is six, and Seven. is 7', lambda: same('6', 'six') and same('Seven.', '7'))
check('six is still not 8', lambda: same('six', '8'), False)
check('March is still not January', lambda: same('March', 'January'), False)
check('a part is not the whole: 14 is not 4, and nice is not ice', lambda: same('14', '4') or same('nice', 'ice'), False)
check('nor the whole a part: 4 is not 14, and ice is not nice', lambda: same('4', '14') or same('ice', 'nice'), False)
check('at the head either: 40 is not 4, and Parisian is not Paris', lambda: same('40', '4') or same('Parisian', 'Paris'), False)
check('only a full stop at the end is left out: 3.5 is not 35, and .5 is not 5', lambda: same('3.5', '35') or same('.5', '5'), False)
check('ten of the twelve are right', lambda: len([ask for ask, known in TEST_SET if same(model(ask), known)]), 10)
check('same answers True or False, and not 1 or 0', lambda: type(same('four', '4')) is bool and type(same('six', '8')) is bool)
```
```done
Ten of twelve, where it said five. The two that are left are the model's own mistakes. Comparing too strictly hides how good a model is.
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

# A stand-in for a model: it answers from a table, the same on every run. Some are wrong.
TABLE = ['four', 'Paris.', '7', 'Blue', 'six', 'cold',
         'earth', '3', 'Three.', 'ice', 'March', '60']


def model(ask):
    questions = [question for question, known in TEST_SET]
    return TABLE[questions.index(ask)]


NUMBERS = {'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'six': '6', 'seven': '7'}


def plain(text):
    small = text.lower().removesuffix('.')
    return NUMBERS.get(small, small)


def same(said, known):
    return plain(said) == plain(known)


strict = yours = 0
for ask, known in TEST_SET:
    said = model(ask)
    if said == known:
        strict += 1
    mark = 'right' if same(said, known) else 'wrong'
    if mark == 'right':
        yours += 1
    print(f'{mark}: "{said}" where "{known}" is known. {ask}')
print(f'Letter for letter: {strict} of 12. With your same: {yours} of 12.')
print('@bars score', [strict, yours])
```

## More than one right answer
Some questions have several right answers: the sky is blue or light blue, we live on Earth or the Earth. A test set may keep a list of them, and an answer is right where it is the same as any.

> **Then.** Write `same_any(said, knowns)`: whether `same` holds for any answer of the list.

```python start several.py on
# Right where what was said is the same as any of the known answers.
def same_any(said, knowns):
    return same(said, knowns[0])


print(same_any('the Earth', ['Earth', 'the Earth']))
print(same_any('Light blue.', ['blue', 'light blue']))
```
```python tests
check('the second of two', lambda: same_any('the Earth', ['Earth', 'the Earth']), True)
check('with what same forgives', lambda: same_any('Light blue.', ['blue', 'light blue']), True)
check('none of them', lambda: same_any('Mars', ['Earth', 'the Earth']), False)
check('an empty list has no right answer', lambda: same_any('x', []), False)
check('same_any answers True or False, and not 1 or 0', lambda: type(same_any('the Earth', ['Earth', 'the Earth'])) is bool and type(same_any('Mars', ['Earth', 'the Earth'])) is bool)
```
```done
A test set that knows only one way to be right marks a good answer wrong, and a model that says it otherwise looks worse than it is. Write down every answer you would accept.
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

# A stand-in for a model: it answers from a table, the same on every run. Some are wrong.
TABLE = ['four', 'Paris.', '7', 'Blue', 'six', 'cold',
         'earth', '3', 'Three.', 'ice', 'March', '60']


def model(ask):
    questions = [question for question, known in TEST_SET]
    return TABLE[questions.index(ask)]


NUMBERS = {'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'six': '6', 'seven': '7'}


def plain(text):
    small = text.lower().removesuffix('.')
    return NUMBERS.get(small, small)


def same(said, known):
    return plain(said) == plain(known)


strict = yours = 0
for ask, known in TEST_SET:
    said = model(ask)
    if said == known:
        strict += 1
    mark = 'right' if same(said, known) else 'wrong'
    if mark == 'right':
        yours += 1
    print(f'{mark}: "{said}" where "{known}" is known. {ask}')
print(f'Letter for letter: {strict} of 12. With your same: {yours} of 12.')
print('@bars score', [strict, yours])


def same_any(said, knowns):
    return any(same(said, known) for known in knowns)


print(same_any('the Earth', ['Earth', 'the Earth']))
print(same_any('Light blue.', ['blue', 'light blue']))
```

# Score an answer
## Partial credit
A model seldom answers in one word. Asked for the capital of France, it says `The capital of France is Paris.` Letter for letter that is wrong, and yet right.

One way out is to compare **words**. Cut both into words, and ask how many of the known answer's words are in what was said. All of them is 1, half is 0.5, and none is 0. So an answer can be partly right, and the score of a test set is the sum.

`words(text)` cuts a text into its words, in small letters, without commas and full stops.

**Decide, then run.** Once `credit` is written, what will `Paris is wrong.` get where `Paris` is known? Put it in `GUESS` first. A wrong guess is not refused.

**In practice.** A score called ROUGE-1 counts words shared with a reference answer. It can give credit even when the answer denies what the reference says.

> **Try it.** Write `credit(said, known)`: the share of the known answer's words that are among the words said.

```python start credit.py id=evals1-credit-py
import re

# Decide before you run: the credit of "Paris is wrong." where "Paris" is known.
GUESS = 0

# The test set: fourteen questions, each with the answer known to be right.
TEST_SET = [
    ('What is the capital of France?', 'Paris'),
    ('Who wrote Romeo and Juliet?', 'William Shakespeare'),
    ('Which colours has the flag of Japan?', 'red white'),
    ('Which is the largest ocean?', 'Pacific'),
    ('What do bees make?', 'honey'),
    ('Which two gases is water made of?', 'hydrogen oxygen'),
    ('What is the capital of Italy?', 'Rome'),
    ('Which planet is nearest the sun?', 'Mercury'),
    ('How many legs has a spider?', 'eight'),
    ('What is frozen water called?', 'ice'),
    ('Who painted the Mona Lisa?', 'Leonardo da Vinci'),
    ('Which month comes first in the year?', 'January'),
    # The last two are asked of a town's handbook. It says that a bus ticket costs two coins.
    # Of a bank it says nothing, so there the right answer is to say so.
    ('What does the bus cost?', 'two coins'),
    ('Where is the bank?', 'I do not know'),
]

# A stand-in for a model: it answers in sentences from a table, the same on every run.
TABLE = [
    'The capital of France is Paris.',
    'It was written by Shakespeare.',
    'The flag of Japan is red and white.',
    'The Atlantic is the largest ocean.',
    'Bees make honey.',
    'Water is made of hydrogen and carbon.',
    'It is Paris, Rome, Madrid or Berlin.',
    'Mercury is nearest the sun.',
    'A spider has eight legs.',
    'Frozen water is called ice.',
    'Leonardo painted it.',
    'It is not January.',
    'The bus costs three coins.',
    'The bank is next to the station.',
]


# A text as a list of its words: in small letters, without commas and full stops.
def words(text):
    return re.findall('[a-z0-9]+', text.lower())


# How right an answer is, from 0 to 1. As it begins: 1 only letter for letter.
# These will help: words(said), `word in words(said)` and len().
def credit(said, known):
    return 1 if said == known else 0


credits = [credit(said, known) for said, (ask, known) in zip(TABLE, TEST_SET)]
for at, (ask, known) in enumerate(TEST_SET):
    print(f'{at + 1}. {credits[at]:.2f} for "{TABLE[at]}" where "{known}" is known.')
print(f'The score: {sum(credits):.2f} of 14.')
print('@bars credit', [round(one, 2) for one in credits])
fooled = credit('Paris is wrong.', 'Paris')
print(f'"Paris is wrong." where "Paris" is known gets {fooled:.2f}. You said {GUESS}.')
```
```python tests
check('a sentence with the known word in it has the full credit', lambda: credit('The capital of France is Paris.', 'Paris'), 1)
check('one of two words is a half', lambda: credit('It was written by Shakespeare.', 'William Shakespeare'), 0.5)
check('one of three is a third', lambda: credit('Leonardo painted it.', 'Leonardo da Vinci'), 1 / 3)
check('none of them is 0', lambda: credit('The Atlantic is the largest ocean.', 'Pacific'), 0)
check('capitals and commas do not matter', lambda: credit('RED, and WHITE.', 'red white'), 1)
check('nor does the order of the words', lambda: credit('It is white and red.', 'red white'), 1)
check('it is whole words that count: Parisian is not Paris', lambda: credit('Parisian bread', 'Paris'), 0)
check('it is the share of the known words, however many were said', lambda: credit('red green blue white', 'red black'), 0.5)
check('a known word said three times is found once', lambda: credit('Paris, Paris, Paris.', 'Paris'), 1)
check('and does not stand for another: red red is half of red white', lambda: credit('red red', 'red white'), 0.5)
check('it counts words and cannot read: Paris is wrong. has the full credit too', lambda: credit('Paris is wrong.', 'Paris'), 1)
check('a wrong price for the bus has half the credit, for its coins', lambda: credit('The bus costs three coins.', 'two coins'), 0.5)
check('a bank that was made up has none, where the right answer is to say I do not know', lambda: credit('The bank is next to the station.', 'I do not know'), 0)
check('the score of the test set, in hundredths', lambda: round(100 * sum(credit(said, known) for said, (ask, known) in zip(TABLE, TEST_SET))), 983)
```
```done
"Paris is wrong." has the full credit. So have answers 7 and 12: one names four cities, and the other says "not". Answer 13 gives the wrong price for the bus and has half. Counting words cannot read, so never let such a score alone decide what goes out to people. That takes a reader, and part 2 has one.
```
```python answer
import re

GUESS = 1

TEST_SET = [
    ('What is the capital of France?', 'Paris'),
    ('Who wrote Romeo and Juliet?', 'William Shakespeare'),
    ('Which colours has the flag of Japan?', 'red white'),
    ('Which is the largest ocean?', 'Pacific'),
    ('What do bees make?', 'honey'),
    ('Which two gases is water made of?', 'hydrogen oxygen'),
    ('What is the capital of Italy?', 'Rome'),
    ('Which planet is nearest the sun?', 'Mercury'),
    ('How many legs has a spider?', 'eight'),
    ('What is frozen water called?', 'ice'),
    ('Who painted the Mona Lisa?', 'Leonardo da Vinci'),
    ('Which month comes first in the year?', 'January'),
    ('What does the bus cost?', 'two coins'),
    ('Where is the bank?', 'I do not know'),
]

TABLE = [
    'The capital of France is Paris.',
    'It was written by Shakespeare.',
    'The flag of Japan is red and white.',
    'The Atlantic is the largest ocean.',
    'Bees make honey.',
    'Water is made of hydrogen and carbon.',
    'It is Paris, Rome, Madrid or Berlin.',
    'Mercury is nearest the sun.',
    'A spider has eight legs.',
    'Frozen water is called ice.',
    'Leonardo painted it.',
    'It is not January.',
    'The bus costs three coins.',
    'The bank is next to the station.',
]


def words(text):
    return re.findall('[a-z0-9]+', text.lower())


def credit(said, known):
    heard = words(said)
    wanted = words(known)
    return sum(word in heard for word in wanted) / len(wanted)


credits = [credit(said, known) for said, (ask, known) in zip(TABLE, TEST_SET)]
for at, (ask, known) in enumerate(TEST_SET):
    print(f'{at + 1}. {credits[at]:.2f} for "{TABLE[at]}" where "{known}" is known.')
print(f'The score: {sum(credits):.2f} of 14.')
print('@bars credit', [round(one, 2) for one in credits])
fooled = credit('Paris is wrong.', 'Paris')
print(f'"Paris is wrong." where "Paris" is known gets {fooled:.2f}. You said {GUESS}.')
```

<!-- cell -->

Credit by shared words is easy to compute and easy to fool: an answer that names everything gets full marks, and "not" costs nothing. It is a quick first look over many answers, and a reason to read the ones it scores highest and lowest yourself.

# How many questions are enough
## Luck in a score
A model that is right 7 times in 10 will not get 7 of every 10 questions. On one short test set it gets 9, on another 5. That is **chance**, and it says nothing of the model.

The more questions, the less the score swings. To see how much, the stand-in here is right 7 times in 10. Whether it is right each time comes from a **seed**: a number the program begins from, so that every run gives the same. `score(n)` asks it `n` questions and gives the share it got right.

Suppose you made 200 test sets of `n` questions each.

**Decide, then run.** How far apart will your `swing` put the worst and best score of 10 questions? Put it in `GUESS` first.

**In practice.** A model's score can change when you choose another set of questions. Try drawing several sets of the same size and reporting how far their scores spread.

```sim
// The same model, tested again and again on new questions: each step is one test, and its
// score is added to the bars. Few questions, and the scores spread wide; many, and they gather.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'questions', kind: 'number', default: 20, range: [5, 200], says: 'Questions in each test' },
          { name: 'right', kind: 'number', default: 0.7, range: [0.1, 0.95], says: 'The chance the model is right on a question' },
        ],
        measures: [{ name: 'tests' }],
      },
      init: (params, seed) => ({ n: Math.round(params.questions), p: params.right, bins: Array(20).fill(0), tests: 0, last: null, random: seed }),
      step(state) {
        let right = 0;
        let random = state.random;
        for (let at = 0; at < state.n; at += 1) {
          const [r, next] = drawn(random);
          random = next;
          if (r < state.p) right += 1;
        }
        const score = right / state.n;
        const bin = Math.min(19, Math.floor(score * 20));
        const bins = state.bins.slice();
        bins[bin] += 1;
        return { ...state, bins, tests: state.tests + 1, last: score, random };
      },
      measures: (state) => ({ tests: state.tests }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const wide = (view.width - 40) / 20;
        const floor = view.height - 40;
        const most = Math.max(1, ...state.bins);
        state.bins.forEach((count, at) => {
          const tall = ((floor - 50) * count) / most;
          c.fillStyle = view.look.inks[2];
          c.fillRect(20 + at * wide + 1, floor - tall, wide - 2, tall);
        });
        c.strokeStyle = view.look.accent;
        c.beginPath();
        c.moveTo(20 + state.p * 20 * wide, 42);
        c.lineTo(20 + state.p * 20 * wide, floor);
        c.stroke();
        c.fillStyle = view.look.dim;
        c.font = '14px sans-serif';
        c.fillText('0', 20, floor + 18);
        c.fillText('1', view.width - 28, floor + 18);
        c.fillText('scores of each test;', 20, 18);
        c.fillText('the line is how good the model really is', 20, 35);
      },
      says: (state) => `${state.tests} tests of ${state.n} questions; the last scored ${state.last === null ? 'nothing yet' : state.last.toFixed(2)}.`,
    },
  },
  { title: 'Scores of many tests', steps: 300, rate: 20 },
);
```

> **Try it.** Write `swing(n)`: the lowest and the highest of 200 scores, as `(lowest, highest)`.

```python start enough.py id=evals1-enough-py
# Decide before you run: how far apart the worst and the best score of 10 questions will be,
# as a share: 0.1 is one question of the ten.
GUESS = 0.1

# Chance from a seed: a number from 0 to 1, and the same ones on every run.
seed = 7


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32


# A stand-in for a model that is right 7 times in 10.
def is_right():
    return chance() < 0.7


# The share of n questions that it gets right.
def score(n):
    return sum(is_right() for _ in range(n)) / n


# The lowest and the highest of 200 scores, each of a test set of n questions.
# As it begins: of one score.
def swing(n):
    one = score(n)
    return one, one


for n in [10, 40, 160, 640]:
    lowest, highest = swing(n)
    print(f'{n} questions: from {lowest:.2f} to {highest:.2f}')
    print('@line score/lowest', n, lowest)
    print('@line score/highest', n, highest)
    if n == 10:
        print(f'   {highest - lowest:.2f} apart. You said {GUESS}.')
```
```python tests
def _from(n):
    global seed
    seed = 7
    return swing(n)


def _apart(n):
    lowest, highest = _from(n)
    return highest - lowest


check('with 10 questions the worst score is far down, from 0.1 to 0.5', lambda: 0.1 <= _from(10)[0] <= 0.5)
check('and the best is far up, from 0.9 to 1', lambda: 0.9 <= _from(10)[1] <= 1)
check('with 640 the worst is near 0.7, from 0.62 to 0.69', lambda: 0.62 <= _from(640)[0] <= 0.69)
check('and so is the best, from 0.71 to 0.78', lambda: 0.71 <= _from(640)[1] <= 0.78)
check('four times the questions, about half the swing: from 0.3 to 0.75 of it', lambda: 0 < 0.3 * _apart(40) <= _apart(160) <= 0.75 * _apart(40))

_its = chance
_asked = 0


def _told(give):
    """swing(5) with a chance that is told what to give for each test set. It counts the questions asked, and its own is put back."""
    global chance, _asked
    _asked = 0

    def told():
        global _asked
        _asked += 1
        return give((_asked - 1) // 5)

    chance = told
    try:
        return list(swing(5))
    finally:
        chance = _its


check('swing(5) makes 200 test sets of 5 questions with score(5), and no more: the questions it asks', lambda: (_told(lambda at: 0.5), _asked)[1], 1000)
check('the worst may be the last test set of the 200', lambda: _told(lambda at: 0.9 if at == 199 else 0.5), [0, 1])
check('and so may the best', lambda: _told(lambda at: 0.5 if at == 199 else 0.9), [0, 1])
check('or either may be the first', lambda: [_told(lambda at: 0.9 if at == 0 else 0.5), _told(lambda at: 0.5 if at == 0 else 0.9)], [[0, 1], [0, 1]])
check('where every score is the same, the worst and the best are that score', lambda: [_told(lambda at: 0.5), _told(lambda at: 0.9)], [[1, 1], [0, 0]])
```
```done
Four times the questions, about half the swing. With 40 questions a difference of ten in a hundred may be nothing but chance. A rule for the one test set you have: where a model is right a share p of the time, about 95 scores in 100 lie within 2 × √(p × (1 - p) / n) of p. For 0.7 that is 0.29 with 10 questions, 0.14 with 40, 0.07 with 160 and 0.04 with 640. The chance here is in which questions were asked. A real model adds its own: it may answer the same question differently each time. So ask each question more than once, and count all the answers.
```
```python answer
GUESS = 0.7

seed = 7


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32


def is_right():
    return chance() < 0.7


def score(n):
    return sum(is_right() for _ in range(n)) / n


def swing(n):
    scores = [score(n) for _ in range(200)]
    return min(scores), max(scores)


for n in [10, 40, 160, 640]:
    lowest, highest = swing(n)
    print(f'{n} questions: from {lowest:.2f} to {highest:.2f}')
    print('@line score/lowest', n, lowest)
    print('@line score/highest', n, highest)
    if n == 10:
        print(f'   {highest - lowest:.2f} apart. You said {GUESS}.')
```

# From questions to a score
## A scorer
This lab gives you an empty `score` and nothing more. What it needs is in this part: `words`, which cuts an answer into its words, is in "Score an answer".

`question(i)` gives question number `i`, of 320 that all differ, as a pair `(ask, known)`: its words, and the number that is right. `model(ask)` is the stand-in. It is right 7 times in 10, and it says its number as it likes: `7`, `seven`, `Seven.` or `It is seven.` To help, `LETTERS[7]` is `seven`.

An answer is right when the known number is among its words, as a figure or in letters. A part of a word does not count: `seventeen` is not `seven`, and `17` is not `7`.

**In practice.** The maths test GSM8K has a checker that looks for the number after a special mark. A number in the working can be different from the final answer.

> **Try it.** Write `score(n)`: the share of the questions 0 to `n - 1` that the model answers rightly.

```python start whole.py id=evals1-whole-py
import re

# Chance from a seed: a number from 0 to 1, and the same ones on every run.
seed = 19


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32


# The numbers in letters: LETTERS[7] is 'seven'.
LETTERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
           'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
           'eighteen', 'nineteen']


# Question number i, and the answer known to be right, a number.
# From 0 to 319 no two questions are the same.
def question(i):
    a = (i + 3) % 8
    b = (i // 8 + 3 * a) % 8
    c = (i // 64 + a + b) % 5
    return f'What is {a} + {b} + {c}?', a + b + c


# A stand-in for a model. It is right 7 times in 10, and says its number as it likes.
def model(ask):
    total = sum(int(one) for one in re.findall('[0-9]+', ask))
    number = total if chance() < 0.7 else total + 1
    word = LETTERS[number]
    ways = [str(number), word, f'{word.capitalize()}.', f'It is {word}.']
    return ways[int(chance() * len(ways))]


def score(n):
    pass


for i in range(4):
    ask, known = question(i)
    print(f'{ask} It says "{model(ask)}", and {known} is known.')
for n in [20, 80, 320]:
    share = score(n)
    if share is None:
        print(f'{n} questions: no score yet')
    else:
        print(f'{n} questions: {share:.2f}')
        print('@line score/score', n, share)
```
```python tests
import itertools

_its = model


def _known(ask):
    return sum(int(one) for one in re.findall('[0-9]+', ask))


def _given(other, n=20):
    """The score of n questions with another model in its place, and its own put back after."""
    global model
    model = other
    try:
        return score(n)
    finally:
        model = _its


def _one_in(k):
    """A model that is right once in every k questions."""
    turn = itertools.count()
    return lambda ask: str(_known(ask) + (1 if next(turn) % k else 0))


def _asked(n):
    """The questions that score(n) asks, in their order."""
    seen = []

    def other(ask):
        seen.append(ask)
        return '0'

    _given(other, n)
    return seen


def _own(n):
    global seed
    seed = 19
    return score(n)


def _within(one, low, high):
    return one is not None and low <= one <= high


check('a figure is right', lambda: _given(lambda ask: str(_known(ask))), 1)
check('so is the number in letters', lambda: _given(lambda ask: LETTERS[_known(ask)]), 1)
check('in capitals and with a full stop', lambda: _given(lambda ask: f'{LETTERS[_known(ask)].upper()}.'), 1)
check('in a sentence, with words after it: I think it is seven and no other', lambda: _given(lambda ask: f'I think it is {LETTERS[_known(ask)]} and no other.'), 1)
check('a figure in a sentence', lambda: _given(lambda ask: f'It is {_known(ask)}.'), 1)
check('another number is wrong', lambda: _given(lambda ask: str(_known(ask) + 1)), 0)
check('no number is wrong', lambda: _given(lambda ask: 'I do not know.'), 0)
check('a part of a figure does not count: 17 is not 7', lambda: _given(lambda ask: f'1{_known(ask)}'), 0)
check('nor a part of a word: seventeen is not seven', lambda: _given(lambda ask: LETTERS[_known(ask) + 10] if _known(ask) < 10 else 'none'), 0)
check('it asks the model the questions 0 to n - 1, each once and no more', lambda: _asked(5), [question(i)[0] for i in range(5)])
check('it is the share: every other one right is a half', lambda: _given(_one_in(2)), 0.5)
check('of the n it was asked for: one right in four is a quarter of 8', lambda: _given(_one_in(4), 8), 0.25)
check('of 320 questions it asks 320 that are different', lambda: len(set(_asked(320))), 320)
check('with its own model, 320 questions come near 0.7: from 0.62 to 0.78', lambda: _within(_own(320), 0.62, 0.78))
```
```done
A scorer from an empty page: questions with known answers, a comparison that forgives how a thing is said, and a share. Read the line it drew: 0.9 on 20 questions, 0.68 on 80, and 0.71 on 320. It comes near 0.7 only as the questions grow, and here every one of them is a different question.
```
```python answer
import re

# Chance from a seed: a number from 0 to 1, and the same ones on every run.
seed = 19


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32


# The numbers in letters: LETTERS[7] is 'seven'.
LETTERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
           'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
           'eighteen', 'nineteen']


def question(i):
    a = (i + 3) % 8
    b = (i // 8 + 3 * a) % 8
    c = (i // 64 + a + b) % 5
    return f'What is {a} + {b} + {c}?', a + b + c


# A stand-in for a model. It is right 7 times in 10, and says its number as it likes.
def model(ask):
    total = sum(int(one) for one in re.findall('[0-9]+', ask))
    number = total if chance() < 0.7 else total + 1
    word = LETTERS[number]
    ways = [str(number), word, f'{word.capitalize()}.', f'It is {word}.']
    return ways[int(chance() * len(ways))]


def score(n):
    right = 0
    for i in range(n):
        ask, known = question(i)
        said = re.findall('[a-z0-9]+', model(ask).lower())
        if str(known) in said or LETTERS[known] in said:
            right += 1
    return right / n


for i in range(4):
    ask, known = question(i)
    print(f'{ask} It says "{model(ask)}", and {known} is known.')
for n in [20, 80, 320]:
    share = score(n)
    if share is None:
        print(f'{n} questions: no score yet')
    else:
        print(f'{n} questions: {share:.2f}')
        print('@line score/score', n, share)
```
```python answer by-splitting
import re

# Chance from a seed: a number from 0 to 1, and the same ones on every run.
seed = 19


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32


# The numbers in letters: LETTERS[7] is 'seven'.
LETTERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
           'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
           'eighteen', 'nineteen']


def question(i):
    a = (i + 3) % 8
    b = (i // 8 + 3 * a) % 8
    c = (i // 64 + a + b) % 5
    return f'What is {a} + {b} + {c}?', a + b + c


# A stand-in for a model. It is right 7 times in 10, and says its number as it likes.
def model(ask):
    total = sum(int(one) for one in re.findall('[0-9]+', ask))
    number = total if chance() < 0.7 else total + 1
    word = LETTERS[number]
    ways = [str(number), word, f'{word.capitalize()}.', f'It is {word}.']
    return ways[int(chance() * len(ways))]


def score(n):
    right = 0
    for i in range(n):
        ask, known = question(i)
        said = model(ask).lower().replace('.', '').split()
        if str(known) in said or LETTERS[known] in said:
            right += 1
    return right / n


for n in [20, 80, 320]:
    print(f'{n} questions: {score(n):.2f}')
```

## A score and its swing
A score alone hides how far luck could have moved it. The rule from "How many questions are enough" says how far: a share p on n questions swings about 2 × √(p(1 − p) / n) either way.

This program sets the seed back before each of its three tests. So its scores are not quite those above: that too is luck.

> **Then.** Write `swing_of(share, n)`: that swing, so that a score can be said as 0.70 ± 0.05.

```python start swing.py on
import math


# How far a share on n questions may be moved by luck, either way. First share times (1 - share),
# divided by n; then the square root of all that, which is `math.sqrt`; then 2 times it.
def swing_of(share, n):
    return 0


for n in [20, 80, 320]:
    seed = 19
    share = score(n)
    print(f'{n} questions: {share:.2f} ± {swing_of(share, n):.2f}')
```
```python tests
check('0.7 on 100 questions is 2 times the square root of 0.0021, to four places', lambda: round(swing_of(0.7, 100), 4), 0.0917)
check('a sure model does not swing', lambda: swing_of(1, 50), 0)
check('four times the questions, half the swing', lambda: abs(swing_of(0.5, 400) * 2 - swing_of(0.5, 100)) < 1e-12)
```
```done
0.85 ± 0.16 on twenty questions, and 0.70 ± 0.05 on 320. On twenty questions the swing is wide enough to reach down to 0.69. Even a model right seven times in ten could have scored 0.85. Say a score with its swing. Two scores whose swings overlap may still differ: part 3 shows how to ask.
```
```python answer
import re

# Chance from a seed: a number from 0 to 1, and the same ones on every run.
seed = 19


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32


# The numbers in letters: LETTERS[7] is 'seven'.
LETTERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
           'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
           'eighteen', 'nineteen']


def question(i):
    a = (i + 3) % 8
    b = (i // 8 + 3 * a) % 8
    c = (i // 64 + a + b) % 5
    return f'What is {a} + {b} + {c}?', a + b + c


# A stand-in for a model. It is right 7 times in 10, and says its number as it likes.
def model(ask):
    total = sum(int(one) for one in re.findall('[0-9]+', ask))
    number = total if chance() < 0.7 else total + 1
    word = LETTERS[number]
    ways = [str(number), word, f'{word.capitalize()}.', f'It is {word}.']
    return ways[int(chance() * len(ways))]


def score(n):
    right = 0
    for i in range(n):
        ask, known = question(i)
        said = re.findall('[a-z0-9]+', model(ask).lower())
        if str(known) in said or LETTERS[known] in said:
            right += 1
    return right / n


for i in range(4):
    ask, known = question(i)
    print(f'{ask} It says "{model(ask)}", and {known} is known.')
for n in [20, 80, 320]:
    share = score(n)
    if share is None:
        print(f'{n} questions: no score yet')
    else:
        print(f'{n} questions: {share:.2f}')
        print('@line score/score', n, share)


import math


def swing_of(share, n):
    return 2 * math.sqrt(share * (1 - share) / n)


for n in [20, 80, 320]:
    seed = 19
    share = score(n)
    print(f'{n} questions: {share:.2f} ± {swing_of(share, n):.2f}')
```

<!-- cell -->

Questions with known answers, a comparison that forgives how a thing is said, a share, and how far luck moves it: a score you can trust is all four. The next part asks what to do where no answer is known, and a judge must read.
