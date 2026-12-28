workspace: talk | Talking to a model
project: talk2 | 2 · How it chooses the next word
joins: ai | Building with AI

# A model small enough to read
## Counts to chances
Given a text, a language model gives every token a **chance**, or **probability**: a number from 0 to 1 saying how likely it is to come next. All of them add up to 1. One token is taken and put at the end, and the model is asked again.

A real model works its chances out from its whole window. This one is a table of how often each word followed another, and looks at the last word alone.

A reply ends when the token taken means the end, or at a limit set for it. This table has none, and stops at twelve words.

It takes the likeliest each time. What will its twelve words read like? Decide, then run. The bars should be chances, and are counts.

**In practice.** When you ask a language model to finish a sentence, each token it writes becomes part of what it reads to choose the next. Even a short beginning can lead to many different endings.

> **Try it.** Write `chances` so that each count is divided by their sum, `sum(row.values())`.

```python start small.py id=talk2-small-py
# For each word: the words that followed it in what the model read, and how often.
# A table in braces gives each name a value: `FOLLOWS['the']` is a row, and `FOLLOWS['the']['cat']`
# is 10.
FOLLOWS = {
    'the': {'cat': 10, 'dog': 6, 'mat': 3, 'moon': 1},
    'a': {'cat': 5, 'dog': 3, 'moon': 2},
    'cat': {'sat': 6, 'ran': 3, 'sang': 1},
    'dog': {'ran': 5, 'sat': 4, 'sang': 1},
    'sat': {'on': 8, 'and': 2},
    'ran': {'to': 6, 'and': 4},
    'sang': {'to': 6, 'and': 4},
    'on': {'the': 9, 'a': 1},
    'to': {'the': 9, 'a': 1},
    'and': {'the': 6, 'ran': 3, 'sat': 1},
    'mat': {'and': 1},
    'moon': {'and': 1},
}


# The counts of one row made into chances, which add up to 1.
def chances(row):
    out = {}  # a table with nothing in it yet
    # Once for each name of the row, with its value. `row.values()` is the values alone.
    for word, count in row.items():
        out[word] = count
    return out


# Writes on from a word. Each time, the likeliest next word is taken.
def write(word, length):
    text = [word]
    while len(text) < length:
        row = chances(FOLLOWS[word])
        word = max(row, key=row.get)  # the name with the largest value in the row
        text.append(word)
    return ' '.join(text)


after_the = chances(FOLLOWS['the'])
for word, chance in after_the.items():
    print('after "the":', f'{word:<4}', chance)
print('@bars chances-after-the', list(after_the.values()))
print(write('the', 12))
```
```python tests
check('two that came as often have half each', lambda: chances({'yes': 2, 'no': 2}), {'yes': 0.5, 'no': 0.5})
check('after "the", the cat has half', lambda: chances(FOLLOWS['the'])['cat'], 0.5)
check('and the moon a twentieth', lambda: chances(FOLLOWS['the'])['moon'], 0.05)
check('a row of one word is sure of it', lambda: chances({'and': 7}), {'and': 1.0})
check('the table is left as it was', lambda: chances(FOLLOWS['the']) and FOLLOWS['the']['cat'], 10)
```
```done
That is a language model. And taking the likeliest every time, it goes round in circles: the next lessons let chance in.
```
```python answer
FOLLOWS = {
    'the': {'cat': 10, 'dog': 6, 'mat': 3, 'moon': 1},
    'a': {'cat': 5, 'dog': 3, 'moon': 2},
    'cat': {'sat': 6, 'ran': 3, 'sang': 1},
    'dog': {'ran': 5, 'sat': 4, 'sang': 1},
    'sat': {'on': 8, 'and': 2},
    'ran': {'to': 6, 'and': 4},
    'sang': {'to': 6, 'and': 4},
    'on': {'the': 9, 'a': 1},
    'to': {'the': 9, 'a': 1},
    'and': {'the': 6, 'ran': 3, 'sat': 1},
    'mat': {'and': 1},
    'moon': {'and': 1},
}


def chances(row):
    total = sum(row.values())
    out = {}
    for word, count in row.items():
        out[word] = count / total
    return out


def write(word, length):
    text = [word]
    while len(text) < length:
        row = chances(FOLLOWS[word])
        word = max(row, key=row.get)
        text.append(word)
    return ' '.join(text)


after_the = chances(FOLLOWS['the'])
for word, chance in after_the.items():
    print('after "the":', f'{word:<4}', chance)
print('@bars chances-after-the', list(after_the.values()))
print(write('the', 12))
```

## A whole reply
The chance of a reply is the chance of each of its words after the one before, multiplied: the first word is given. Every word is a guess on top of the guesses before it.

Taking the likeliest word each time is called **greedy**. It need not give the likeliest reply. Which is likelier here: what `write` wrote in six words, or "the dog ran to the cat"? Decide, then run.

> **Then.** Write `reply_chance(words)`: the chance of each word after the one before, multiplied. `words[1:]` is the list without its first word: go through that, and keep the word before in a name of its own. `FOLLOWS.get(before, {})` is that word's row, or an empty one where it has none.

```python start reply.py on
# A reply's chance, word by word: FOLLOWS[before] is the row, and chances(row)[word] its chance.
# A word that never followed the one before has no chance there, nor has a word with no row.
# Asked for a name it does not have, a table stops the program. `row.get(word, 0)` gives 0 then.
def reply_chance(words):
    return 1


for reply in [write('the', 6), 'the dog ran to the cat', 'the moon sang']:
    print(f'{reply:<26}', f'{reply_chance(reply.split()):.4f}')
```
```python tests
check('one word alone is given', lambda: reply_chance(['the']), 1.0)
check('two steps, multiplied', lambda: reply_chance(['the', 'cat', 'sat']), 0.3)
check('a word that never followed has no chance', lambda: reply_chance(['the', 'moon', 'sang']), 0.0)
check('what write wrote in six words', lambda: round(reply_chance(write('the', 6).split()) * 1000), 108)
```
```done
A long reply's chance shrinks fast, since each word multiplies it again. Here the greedy reply was the likelier one, though not always: a likely first word can lead somewhere unlikely, which is why some programs look a few words ahead.
```
```python answer
FOLLOWS = {
    'the': {'cat': 10, 'dog': 6, 'mat': 3, 'moon': 1},
    'a': {'cat': 5, 'dog': 3, 'moon': 2},
    'cat': {'sat': 6, 'ran': 3, 'sang': 1},
    'dog': {'ran': 5, 'sat': 4, 'sang': 1},
    'sat': {'on': 8, 'and': 2},
    'ran': {'to': 6, 'and': 4},
    'sang': {'to': 6, 'and': 4},
    'on': {'the': 9, 'a': 1},
    'to': {'the': 9, 'a': 1},
    'and': {'the': 6, 'ran': 3, 'sat': 1},
    'mat': {'and': 1},
    'moon': {'and': 1},
}


def chances(row):
    total = sum(row.values())
    out = {}
    for word, count in row.items():
        out[word] = count / total
    return out


def write(word, length):
    text = [word]
    while len(text) < length:
        row = chances(FOLLOWS[word])
        word = max(row, key=row.get)
        text.append(word)
    return ' '.join(text)


after_the = chances(FOLLOWS['the'])
for word, chance in after_the.items():
    print('after "the":', f'{word:<4}', chance)
print('@bars chances-after-the', list(after_the.values()))
print(write('the', 12))


def reply_chance(words):
    out = 1
    for before, word in zip(words, words[1:]):
        row = FOLLOWS.get(before, {})
        out *= chances(row).get(word, 0)
    return out


for reply in [write('the', 6), 'the dog ran to the cat', 'the moon sang']:
    print(f'{reply:<26}', f'{reply_chance(reply.split()):.4f}')
```

# Temperature
## The dial
Always taking the likeliest word goes round in circles. So the next word is **drawn** by its chance, called **sampling**, as with a dice that is not fair: a word with a chance of 0.5 comes up half the time.

**Temperature** is a dial that changes the chances before the draw. At 1 they stay as they are. Below 1 the likeliest gets likelier, and near 0 it is always taken. Above 1 the chances come closer together, and unlikely words get their turn.

Its output steps through five settings. In the program, `None` means no value yet, and `math.inf` is infinity.

The last line is your setting. After `the`, the cat's chance is 0.5. Which way must the dial go for it to pass 0.8? Decide, then run.

**In practice.** A model's temperature setting changes how much variety you get. Try asking for several titles for the same story at two different temperatures.

```sim
// The chances after "the" at a temperature, and words drawn from them, one a step.
// Down, and the cat takes nearly every draw; up, and the moon comes in.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'temperature', kind: 'number', default: 1, range: [0.1, 4], says: 'Below 1 the likeliest gains; above 1 the chances even out' }],
        measures: [{ name: 'drawn' }],
      },
      init(params, seed) {
        const counts = { cat: 10, dog: 6, mat: 3, moon: 1 };
        const raised = {};
        let sum = 0;
        for (const word in counts) {
          raised[word] = Math.pow(counts[word] / 10, 1 / params.temperature);
          sum += raised[word];
        }
        const chance = {};
        for (const word in raised) chance[word] = raised[word] / sum;
        return { chance, tally: { cat: 0, dog: 0, mat: 0, moon: 0 }, drawn: 0, random: seed, last: null };
      },
      step(state) {
        const [r, random] = drawn(state.random);
        let roll = r;
        let last = 'moon';
        for (const word in state.chance) {
          roll -= state.chance[word];
          if (roll < 0) {
            last = word;
            break;
          }
        }
        return { ...state, random, last, drawn: state.drawn + 1, tally: { ...state.tally, [last]: state.tally[last] + 1 } };
      },
      measures: (state) => ({ drawn: state.drawn }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const words = Object.keys(state.chance);
        const wide = (view.width - 40) / words.length;
        const floor = view.height - 50;
        const most = Math.max(1, ...words.map((word) => state.tally[word]));
        c.font = '14px sans-serif';
        words.forEach((word, at) => {
          const x = 20 + at * wide;
          const tall = (floor - 64) * state.chance[word];
          c.fillStyle = view.look.inks[2];
          c.fillRect(x + 6, floor - tall, wide / 2 - 8, tall);
          const counted = ((floor - 64) * state.tally[word]) / most;
          c.fillStyle = word === state.last ? view.look.accent : view.look.inks[1];
          c.fillRect(x + wide / 2, floor - counted, wide / 2 - 8, counted);
          c.fillStyle = view.look.ink;
          c.fillText(word, x + 6, floor + 18);
          c.fillStyle = view.look.dim;
          c.fillText(state.chance[word].toFixed(2), x + 6, floor - tall - 6);
        });
        c.fillStyle = view.look.dim;
        c.fillText('left of each word: its chance after "the";', 20, 20);
        c.fillText('right: how often it was drawn', 20, 38);
      },
      says: (state) => `${state.drawn} words drawn: the cat ${state.tally.cat} times, the moon ${state.tally.moon}.`,
    },
  },
  { title: 'Turning the temperature', steps: 200, rate: 10 },
);
```

> **Try it.** Set `TEMPERATURE` so that the cat's chance after `the` is over 0.8 and under 0.9.

```python start heat.py id=talk2-heat-py
import math  # more to reckon with: here a number without end, `math.inf`

TEMPERATURE = 1  # your own setting of the dial

FOLLOWS = {
    'the': {'cat': 10, 'dog': 6, 'mat': 3, 'moon': 1},
    'a': {'cat': 5, 'dog': 3, 'moon': 2},
    'cat': {'sat': 6, 'ran': 3, 'sang': 1},
    'dog': {'ran': 5, 'sat': 4, 'sang': 1},
    'sat': {'on': 8, 'and': 2},
    'ran': {'to': 6, 'and': 4},
    'sang': {'to': 6, 'and': 4},
    'on': {'the': 9, 'a': 1},
    'to': {'the': 9, 'a': 1},
    'and': {'the': 6, 'ran': 3, 'sat': 1},
    'mat': {'and': 1},
    'moon': {'and': 1},
}


# The numbers of one row, each divided by the sum of them all. A table can be made in one line:
# `{word: ... for word, one in row.items()}` has a value for each name of the row.
def chances(row):
    total = sum(row.values())
    return {word: one / total for word, one in row.items()}


# A dice: the same seed gives the same rolls every time. A roll is a number from 0 up to 1.
# `roll` is a function made inside another, and `nonlocal` lets it change the `now` out there.
# `%` is what is left over after dividing.
def dice(seed):
    now = seed * 16807 + 11

    def roll():
        nonlocal now
        now = now * 48271 % 2147483647
        return now / 2147483647

    return roll


# Draws a word: each has a share of 0 to 1 as wide as its chance, and the roll lands in one.
def drawn(row, roll):
    last = None
    for word, chance in row.items():
        if chance > 0:
            last = word
        roll -= chance
        if roll < 0:
            return word
    return last


# The dial. Each chance is raised to the power 1 / temperature with `**`: at 0.5 that is
# the chance times itself. Then they are made to add up to 1 again.
# Each is divided by the largest first, so that a setting near 0 still gives numbers.
# The dial goes from 0 up: at 0 itself, which nothing can be divided by, the likeliest is sure.
def heated(row, temperature):
    most = max(row.values())
    power = 1 / temperature if temperature > 0 else math.inf
    return chances({word: (chance / most) ** power for word, chance in row.items()})


def write(word, length, temperature, seed):
    roll = dice(seed)
    text = [word]
    while len(text) < length:
        word = drawn(heated(chances(FOLLOWS[word]), temperature), roll())
        text.append(word)
    return ' '.join(text)


for temperature in [0.1, 0.5, 1, 2, 10]:
    row = heated(chances(FOLLOWS['the']), temperature)
    print('@bars chances-after-the', [round(chance, 3) for chance in row.values()])
    print('at', f'{temperature:<3}', write('the', 12, temperature, 24))
yours = heated(chances(FOLLOWS['the']), TEMPERATURE)
print('At your setting of', TEMPERATURE, 'the cat has', f'{yours["cat"]:.3f}', 'after "the":')
print(write('the', 12, TEMPERATURE, 24))
```
```python tests
def to_six_places(row):
    return {word: round(chance, 6) for word, chance in row.items()}

check('the cat has over 0.8 after "the" at your setting', lambda: heated(chances(FOLLOWS['the']), TEMPERATURE)['cat'] > 0.8)
check('and under 0.9', lambda: heated(chances(FOLLOWS['the']), TEMPERATURE)['cat'] < 0.9)
check('the dial itself is as it was: at 1 nothing changes', lambda: to_six_places(heated({'a': 0.5, 'b': 0.3, 'c': 0.2}, 1)), {'a': 0.5, 'b': 0.3, 'c': 0.2})
check('and at 0.5 each chance is multiplied by itself', lambda: to_six_places(heated({'a': 0.75, 'b': 0.25}, 0.5)), {'a': 0.9, 'b': 0.1})
check('at 0 and next to it the likeliest is sure', lambda: [to_six_places(heated({'a': 0.6, 'b': 0.4}, near)) for near in [0, 0.0001]], [{'a': 1.0, 'b': 0.0}, {'a': 1.0, 'b': 0.0}])
check('the table is as it was', lambda: to_six_places(chances(FOLLOWS['the'])), {'cat': 0.5, 'dog': 0.3, 'mat': 0.15, 'moon': 0.05})
```
```done
Down, towards 0. Cold, it writes the likeliest continuation over and over, which can still be wrong. Hot, it says anything. The dial belongs to softmax, the sum that makes scores into chances. A model gives each word a score, any number: a higher one means a likelier word. Here there is only a dial to turn, and Probability for ML is the course that takes it apart.
```
```python answer
import math

TEMPERATURE = 0.3

FOLLOWS = {
    'the': {'cat': 10, 'dog': 6, 'mat': 3, 'moon': 1},
    'a': {'cat': 5, 'dog': 3, 'moon': 2},
    'cat': {'sat': 6, 'ran': 3, 'sang': 1},
    'dog': {'ran': 5, 'sat': 4, 'sang': 1},
    'sat': {'on': 8, 'and': 2},
    'ran': {'to': 6, 'and': 4},
    'sang': {'to': 6, 'and': 4},
    'on': {'the': 9, 'a': 1},
    'to': {'the': 9, 'a': 1},
    'and': {'the': 6, 'ran': 3, 'sat': 1},
    'mat': {'and': 1},
    'moon': {'and': 1},
}


def chances(row):
    total = sum(row.values())
    return {word: one / total for word, one in row.items()}


def dice(seed):
    now = seed * 16807 + 11

    def roll():
        nonlocal now
        now = now * 48271 % 2147483647
        return now / 2147483647

    return roll


def drawn(row, roll):
    last = None
    for word, chance in row.items():
        if chance > 0:
            last = word
        roll -= chance
        if roll < 0:
            return word
    return last


def heated(row, temperature):
    most = max(row.values())
    power = 1 / temperature if temperature > 0 else math.inf
    return chances({word: (chance / most) ** power for word, chance in row.items()})


def write(word, length, temperature, seed):
    roll = dice(seed)
    text = [word]
    while len(text) < length:
        word = drawn(heated(chances(FOLLOWS[word]), temperature), roll())
        text.append(word)
    return ' '.join(text)


for temperature in [0.1, 0.5, 1, 2, 10]:
    row = heated(chances(FOLLOWS['the']), temperature)
    print('@bars chances-after-the', [round(chance, 3) for chance in row.values()])
    print('at', f'{temperature:<3}', write('the', 12, temperature, 24))
yours = heated(chances(FOLLOWS['the']), TEMPERATURE)
print('At your setting of', TEMPERATURE, 'the cat has', f'{yours["cat"]:.3f}', 'after "the":')
print(write('the', 12, TEMPERATURE, 24))
```

## How many choices
A row may list four words and still be nearly sure of one. A single number says how spread its chances are: the number of equally likely words that would leave it as unsure. It is 2 raised to the **entropy**, the sum over the words of −p·log₂p, where p is a word's chance.

How many choices does "the" leave at 0.1, at 1 and at 10? Decide, then run.

> **Then.** Write `choices(row)`: 2 raised to that sum, words with a chance of 0 left out.

```python start choices.py on
# As unsure as how many equally likely words? `math.log2(p)` is the power of 2 that gives p,
# and `2 ** x` is 2 raised to x.
def choices(row):
    return 1


for temperature in [0.1, 0.5, 1, 2, 10]:
    many = choices(heated(chances(FOLLOWS['the']), temperature))
    print('at', f'{temperature:<3}', 'about', f'{many:.2f}', 'choices')
    print('@line choices-after-the', temperature, round(many, 2))
```
```python tests
check('two even words are two choices', lambda: choices({'a': 0.5, 'b': 0.5}), 2.0)
check('a sure word is one', lambda: choices({'a': 1, 'b': 0}), 1.0)
check('four even words are four', lambda: round(choices({'a': 0.25, 'b': 0.25, 'c': 0.25, 'd': 0.25}), 3), 4.0)
check('the row after "the" is between two and four', lambda: 2 < choices(chances(FOLLOWS['the'])) < 4)
```
```done
Cold, it is choosing among about one word; hot, among nearly all four. Models are compared by a number of this kind, their **perplexity**, but it is worked out another way: on text a model never saw, from the chance it gave to each word that really came. A model that is sure and wrong has few choices, and a poor score. Language models has it.
```
```python answer
import math

TEMPERATURE = 0.3

FOLLOWS = {
    'the': {'cat': 10, 'dog': 6, 'mat': 3, 'moon': 1},
    'a': {'cat': 5, 'dog': 3, 'moon': 2},
    'cat': {'sat': 6, 'ran': 3, 'sang': 1},
    'dog': {'ran': 5, 'sat': 4, 'sang': 1},
    'sat': {'on': 8, 'and': 2},
    'ran': {'to': 6, 'and': 4},
    'sang': {'to': 6, 'and': 4},
    'on': {'the': 9, 'a': 1},
    'to': {'the': 9, 'a': 1},
    'and': {'the': 6, 'ran': 3, 'sat': 1},
    'mat': {'and': 1},
    'moon': {'and': 1},
}


def chances(row):
    total = sum(row.values())
    return {word: one / total for word, one in row.items()}


def dice(seed):
    now = seed * 16807 + 11

    def roll():
        nonlocal now
        now = now * 48271 % 2147483647
        return now / 2147483647

    return roll


def drawn(row, roll):
    last = None
    for word, chance in row.items():
        if chance > 0:
            last = word
        roll -= chance
        if roll < 0:
            return word
    return last


def heated(row, temperature):
    most = max(row.values())
    power = 1 / temperature if temperature > 0 else math.inf
    return chances({word: (chance / most) ** power for word, chance in row.items()})


def write(word, length, temperature, seed):
    roll = dice(seed)
    text = [word]
    while len(text) < length:
        word = drawn(heated(chances(FOLLOWS[word]), temperature), roll())
        text.append(word)
    return ' '.join(text)


for temperature in [0.1, 0.5, 1, 2, 10]:
    row = heated(chances(FOLLOWS['the']), temperature)
    print('@bars chances-after-the', [round(chance, 3) for chance in row.values()])
    print('at', f'{temperature:<3}', write('the', 12, temperature, 24))
yours = heated(chances(FOLLOWS['the']), TEMPERATURE)
print('At your setting of', TEMPERATURE, 'the cat has', f'{yours["cat"]:.3f}', 'after "the":')
print(write('the', 12, TEMPERATURE, 24))


def choices(row):
    entropy = 0
    for p in row.values():
        if p > 0:
            entropy -= p * math.log2(p)
    return 2 ** entropy


for temperature in [0.1, 0.5, 1, 2, 10]:
    many = choices(heated(chances(FOLLOWS['the']), temperature))
    print('at', f'{temperature:<3}', 'about', f'{many:.2f}', 'choices')
    print('@line choices-after-the', temperature, round(many, 2))
```

# Only the likeliest few
## The likeliest k
A high temperature lets unlikely words in, some of them silly. A second setting, **top-k**, keeps those out: only the `k` likeliest words stay. The others are still in the row, at 0, and those that stay are divided by their sum, to add up to 1 again.

With `k` at 1 the likeliest is always taken. With `k` as large as the table nothing changes. In between there is still variety, and never the word that fits worst.

A setting called **top-p** does nearly the same: it keeps the fewest words whose chances together reach a limit, `p`.

Run it. The temperature is 2, and the three texts are the same still: whatever `k` is, every word stays.

**In practice.** Top-k and top-p are settings beside temperature in many model services, and in programs that run a model on your own machine. They help keep a reply at a high temperature from drifting into words that make no sense.

> **Try it.** Write `kept` so that only the `k` likeliest words stay. What will `k` at 1 write? Decide, then run.

<!-- as it begins: kept, since the words have the learner see that every word stays first -->
```python start few.py id=talk2-few-py
import math

FOLLOWS = {
    'the': {'cat': 10, 'dog': 6, 'mat': 3, 'moon': 1},
    'a': {'cat': 5, 'dog': 3, 'moon': 2},
    'cat': {'sat': 6, 'ran': 3, 'sang': 1},
    'dog': {'ran': 5, 'sat': 4, 'sang': 1},
    'sat': {'on': 8, 'and': 2},
    'ran': {'to': 6, 'and': 4},
    'sang': {'to': 6, 'and': 4},
    'on': {'the': 9, 'a': 1},
    'to': {'the': 9, 'a': 1},
    'and': {'the': 6, 'ran': 3, 'sat': 1},
    'mat': {'and': 1},
    'moon': {'and': 1},
}


# The numbers of one row, each divided by the sum of them all.
def chances(row):
    total = sum(row.values())
    return {word: one / total for word, one in row.items()}


# A dice: the same seed gives the same rolls every time. A roll is a number from 0 up to 1.
def dice(seed):
    now = seed * 16807 + 11

    def roll():
        nonlocal now
        now = now * 48271 % 2147483647
        return now / 2147483647

    return roll


# Draws a word: each has a share of 0 to 1 as wide as its chance, and the roll lands in one.
def drawn(row, roll):
    last = None
    for word, chance in row.items():
        if chance > 0:
            last = word
        roll -= chance
        if roll < 0:
            return word
    return last


def heated(row, temperature):
    most = max(row.values())
    power = 1 / temperature if temperature > 0 else math.inf
    return chances({word: (chance / most) ** power for word, chance in row.items()})


# The words of a row, the likeliest first.
def likeliest(row):
    return sorted(row, key=row.get, reverse=True)


# The chances with only the k likeliest words left: the others are 0, and what stays adds up to 1.
# `likeliest(row)[:k]` is the list of those that stay, `word in stay` asks whether a word is one
# of them, and `chances` divides by the sum. Now the row is handed on as it is: every word stays.
def kept(row, k):
    return row


def write(word, length, temperature, k, seed):
    roll = dice(seed)
    text = [word]
    while len(text) < length:
        word = drawn(kept(heated(chances(FOLLOWS[word]), temperature), k), roll())
        text.append(word)
    return ' '.join(text)


for k in [4, 2, 1]:
    row = kept(heated(chances(FOLLOWS['the']), 2), k)
    print('@bars chances-after-the', [round(chance, 3) for chance in row.values()])
    print('k is', k, ':', write('the', 14, 2, k, 3))
```
```python tests
def to_six_places(row):
    return {word: round(chance, 6) for word, chance in row.items()}

check('the two likeliest of four', lambda: to_six_places(kept({'a': 0.1, 'b': 0.4, 'c': 0.3, 'd': 0.2}, 2)), to_six_places({'a': 0, 'b': 4 / 7, 'c': 3 / 7, 'd': 0}))
check('the likeliest alone is sure', lambda: to_six_places(kept({'a': 0.2, 'b': 0.8}, 1)), {'a': 0, 'b': 1.0})
check('as many as there are changes nothing', lambda: to_six_places(kept({'a': 0.25, 'b': 0.75}, 2)), {'a': 0.25, 'b': 0.75})
check('nor does more than there are', lambda: to_six_places(kept({'a': 0.25, 'b': 0.75}, 5)), {'a': 0.25, 'b': 0.75})
check('with k at 2 the cat never sings', lambda: 'sang' in write('the', 300, 2, 2, 5), False)
```
```done
Hot, and held to the likeliest two: lively still, and the cat no longer sings or sits on the moon. Not every model lets you set these: some newer ones choose them themselves, and refuse a request that sets them.
```
```python answer
import math

FOLLOWS = {
    'the': {'cat': 10, 'dog': 6, 'mat': 3, 'moon': 1},
    'a': {'cat': 5, 'dog': 3, 'moon': 2},
    'cat': {'sat': 6, 'ran': 3, 'sang': 1},
    'dog': {'ran': 5, 'sat': 4, 'sang': 1},
    'sat': {'on': 8, 'and': 2},
    'ran': {'to': 6, 'and': 4},
    'sang': {'to': 6, 'and': 4},
    'on': {'the': 9, 'a': 1},
    'to': {'the': 9, 'a': 1},
    'and': {'the': 6, 'ran': 3, 'sat': 1},
    'mat': {'and': 1},
    'moon': {'and': 1},
}


def chances(row):
    total = sum(row.values())
    return {word: one / total for word, one in row.items()}


def dice(seed):
    now = seed * 16807 + 11

    def roll():
        nonlocal now
        now = now * 48271 % 2147483647
        return now / 2147483647

    return roll


def drawn(row, roll):
    last = None
    for word, chance in row.items():
        if chance > 0:
            last = word
        roll -= chance
        if roll < 0:
            return word
    return last


def heated(row, temperature):
    most = max(row.values())
    power = 1 / temperature if temperature > 0 else math.inf
    return chances({word: (chance / most) ** power for word, chance in row.items()})


def likeliest(row):
    return sorted(row, key=row.get, reverse=True)


def kept(row, k):
    stay = likeliest(row)[:k]
    return chances({word: chance if word in stay else 0 for word, chance in row.items()})


def write(word, length, temperature, k, seed):
    roll = dice(seed)
    text = [word]
    while len(text) < length:
        word = drawn(kept(heated(chances(FOLLOWS[word]), temperature), k), roll())
        text.append(word)
    return ' '.join(text)


for k in [4, 2, 1]:
    row = kept(heated(chances(FOLLOWS['the']), 2), k)
    print('@bars chances-after-the', [round(chance, 3) for chance in row.values()])
    print('k is', k, ':', write('the', 14, 2, k, 3))
```

## Enough to be sure
Top-k keeps the same number of words whether the model is sure or not. **Top-p** keeps the fewest likeliest words whose chances together reach `p`: one where it is sure, many where it is not.

At p = 0.75, how many words stay after `the`, after `sat`, after `and`? Decide, then run.

> **Then.** Write `nucleus(row, p)`: only the fewest likeliest words whose chances add up to at least `p` stay.

```python start nucleus.py on
# The fewest of the likeliest words whose chances reach p stay; the others are 0,
# and what stays adds up to 1 again.
def nucleus(row, p):
    return {}  # placeholder: replace this line


for word in ['the', 'sat', 'and']:
    left = nucleus(chances(FOLLOWS[word]), 0.75)
    stay = [one for one in left if left[one] > 0]
    print('after', f'{word:<4}', 'at p = 0.75:', ', '.join(stay))
```
```python tests
def to_six_places(row):
    return {word: round(chance, 6) for word, chance in row.items()}

check('the two that reach 0.7', lambda: to_six_places(nucleus({'a': 0.125, 'b': 0.5, 'c': 0.25, 'd': 0.125}, 0.7)), to_six_places({'a': 0, 'b': 0.5 / 0.75, 'c': 0.25 / 0.75, 'd': 0}))
check('a sure word stays alone', lambda: to_six_places(nucleus({'a': 0.9, 'b': 0.1}, 0.8)), {'a': 1.0, 'b': 0})
check('p of 1 keeps them all', lambda: to_six_places(nucleus({'a': 0.75, 'b': 0.25}, 1)), {'a': 0.75, 'b': 0.25})
check('two that come to just 0.75 are enough for 0.75', lambda: nucleus({'a': 0.5, 'b': 0.25, 'c': 0.125, 'd': 0.125}, 0.75)['c'], 0)
check('after "sat", only "on"', lambda: nucleus(chances(FOLLOWS['sat']), 0.75)['and'], 0)
```
```done
Where the model is sure, top-p keeps one word; where it is not, it keeps several. It bends with the model's own certainty, and is often offered beside top-k.
```
```python answer
import math

FOLLOWS = {
    'the': {'cat': 10, 'dog': 6, 'mat': 3, 'moon': 1},
    'a': {'cat': 5, 'dog': 3, 'moon': 2},
    'cat': {'sat': 6, 'ran': 3, 'sang': 1},
    'dog': {'ran': 5, 'sat': 4, 'sang': 1},
    'sat': {'on': 8, 'and': 2},
    'ran': {'to': 6, 'and': 4},
    'sang': {'to': 6, 'and': 4},
    'on': {'the': 9, 'a': 1},
    'to': {'the': 9, 'a': 1},
    'and': {'the': 6, 'ran': 3, 'sat': 1},
    'mat': {'and': 1},
    'moon': {'and': 1},
}


def chances(row):
    total = sum(row.values())
    return {word: one / total for word, one in row.items()}


def dice(seed):
    now = seed * 16807 + 11

    def roll():
        nonlocal now
        now = now * 48271 % 2147483647
        return now / 2147483647

    return roll


def drawn(row, roll):
    last = None
    for word, chance in row.items():
        if chance > 0:
            last = word
        roll -= chance
        if roll < 0:
            return word
    return last


def heated(row, temperature):
    most = max(row.values())
    power = 1 / temperature if temperature > 0 else math.inf
    return chances({word: (chance / most) ** power for word, chance in row.items()})


def likeliest(row):
    return sorted(row, key=row.get, reverse=True)


def kept(row, k):
    stay = likeliest(row)[:k]
    return chances({word: chance if word in stay else 0 for word, chance in row.items()})


def write(word, length, temperature, k, seed):
    roll = dice(seed)
    text = [word]
    while len(text) < length:
        word = drawn(kept(heated(chances(FOLLOWS[word]), temperature), k), roll())
        text.append(word)
    return ' '.join(text)


for k in [4, 2, 1]:
    row = kept(heated(chances(FOLLOWS['the']), 2), k)
    print('@bars chances-after-the', [round(chance, 3) for chance in row.values()])
    print('k is', k, ':', write('the', 14, 2, k, 3))


def nucleus(row, p):
    stay = []
    total = 0
    for word in likeliest(row):
        if total >= p:
            break
        stay.append(word)
        total += row[word]
    return chances({word: chance if word in stay else 0 for word, chance in row.items()})


for word in ['the', 'sat', 'and']:
    left = nucleus(chances(FOLLOWS[word]), 0.75)
    stay = [one for one in left if left[one] > 0]
    print('after', f'{word:<4}', 'at p = 0.75:', ', '.join(stay))
```

# The same seed, the same answer
## Seeded
The next word is drawn by chance, so the same question may get another reply each time. That is good for a story, and bad when you test a program, or look for why it went wrong yesterday.

A computer's chance is made up. Its dice works every roll out from one first number, the **seed**. From the same seed come the same rolls in the same order, so the same text.

Nothing of `written` is written for you: this lab ends the part, and needs all of it. The chances of a row, the temperature, the likeliest few, and a dice begun from the seed.

Once it is right: at a temperature of 0.1, will seeds 7 and 8 write different texts? Decide, then run.

**In practice.** Some model services let you give a seed to help repeat a result. Even with the same seed and question, the service may give different words.

```diagram
down
title: How each word of a reply is chosen, as this part built it
counts[What followed, counted]:::0 --> chance(Chances):::1
chance -- temperature --> heated(Heated):::2
heated -- top-k or top-p --> few(The likeliest few):::3
few -- a roll of the dice --> word{The next word}:::4
```

> **Try it.** Write `written`: twelve words that begin with `the`, each drawn with this `seed`, `temperature` and `k`.

```python start seed.py id=talk2-seed-py
import math

FOLLOWS = {
    'the': {'cat': 10, 'dog': 6, 'mat': 3, 'moon': 1},
    'a': {'cat': 5, 'dog': 3, 'moon': 2},
    'cat': {'sat': 6, 'ran': 3, 'sang': 1},
    'dog': {'ran': 5, 'sat': 4, 'sang': 1},
    'sat': {'on': 8, 'and': 2},
    'ran': {'to': 6, 'and': 4},
    'sang': {'to': 6, 'and': 4},
    'on': {'the': 9, 'a': 1},
    'to': {'the': 9, 'a': 1},
    'and': {'the': 6, 'ran': 3, 'sat': 1},
    'mat': {'and': 1},
    'moon': {'and': 1},
}
WORDS = list(FOLLOWS)  # its names, in their order


# From "A model small enough to read": the numbers of one row, each divided by their sum.
def chances(row):
    total = sum(row.values())
    return {word: one / total for word, one in row.items()}


# From "Temperature": the chances at a temperature.
def heated(row, temperature):
    most = max(row.values())
    power = 1 / temperature if temperature > 0 else math.inf
    return chances({word: (chance / most) ** power for word, chance in row.items()})


# From "Only the likeliest few": the chances with only the k likeliest words left.
def kept(row, k):
    stay = sorted(row, key=row.get, reverse=True)[:k]
    return chances({word: chance if word in stay else 0 for word, chance in row.items()})


# A dice: the same seed gives the same rolls every time. `roll = dice(5)` begins one,
# and each `roll()` after it is its next number, from 0 up to 1.
def dice(seed):
    now = seed * 16807 + 11

    def roll():
        nonlocal now
        now = now * 48271 % 2147483647
        return now / 2147483647

    return roll


# Draws a word: each has a share of 0 to 1 as wide as its chance, and the roll lands in one.
def drawn(row, roll):
    last = None
    for word, chance in row.items():
        if chance > 0:
            last = word
        roll -= chance
        if roll < 0:
            return word
    return last


# Twelve words with a space between them. The first is "the". Each next one is drawn from the row
# of the word before it: its chances, at this temperature, held to the k likeliest, by one roll.
def written(seed, temperature, k):
    return 'the'


rows = []
for seed, temperature, k in [(7, 1, 4), (7, 1, 4), (8, 1, 4), (7, 0.1, 4), (8, 0.1, 4)]:
    text = written(seed, temperature, k)
    print('seed', seed, 'at', f'{temperature:<3}', ':', text)
    rows.append([WORDS.index(word) for word in text.split()])
print('@grid words-drawn', rows)
```
```python tests
def each_may_follow(words):
    return all(word in FOLLOWS[before] for before, word in zip(words, words[1:]))

check('twelve words that begin with "the"', lambda: [len(written(2, 1, 4).split()), written(2, 1, 4).split()[0]], [12, 'the'])
check('each word may follow the one before it', lambda: each_may_follow(written(2, 1, 4).split()))
check('the same seed and settings write the same', lambda: written(7, 1, 4) == written(7, 1, 4))
check('and still do after another seed was asked for', lambda: [one == written(3, 1, 4) for one in [written(3, 1, 4), written(4, 1, 4), written(3, 1, 4)]], [True, False, True])
check('another seed writes something else', lambda: written(7, 1, 4) != written(8, 1, 4))
check('so does a seed two on: 7 and 9', lambda: written(7, 1, 4) != written(9, 1, 4))
check('seed 7 at temperature 1, with k at 4', lambda: written(7, 1, 4), 'the dog sang to a dog sat on the dog sat on')
check('with k at 1 the likeliest is taken every time', lambda: written(5, 1, 1), 'the cat sat on the cat sat on the cat sat on')
check('with k at 2 the cat never sings, hot as it is', lambda: any('sang' in written(seed, 2, 2) for seed in range(1, 10)), False)
check('with every word let in, it sings for some seed', lambda: any('sang' in written(seed, 2, 4) for seed in range(1, 10)))
check('the temperature is used: seed 6 writes other things at 0.1 and at 10', lambda: written(6, 0.1, 4) != written(6, 10, 4))
```
```done
Cold, the seed hardly matters: the likeliest is taken nearly every time, whatever is rolled. A real model takes a seed too, where its maker offers one, and then the same seed and settings give the same reply nearly every time.
```
```python answer
import math

FOLLOWS = {
    'the': {'cat': 10, 'dog': 6, 'mat': 3, 'moon': 1},
    'a': {'cat': 5, 'dog': 3, 'moon': 2},
    'cat': {'sat': 6, 'ran': 3, 'sang': 1},
    'dog': {'ran': 5, 'sat': 4, 'sang': 1},
    'sat': {'on': 8, 'and': 2},
    'ran': {'to': 6, 'and': 4},
    'sang': {'to': 6, 'and': 4},
    'on': {'the': 9, 'a': 1},
    'to': {'the': 9, 'a': 1},
    'and': {'the': 6, 'ran': 3, 'sat': 1},
    'mat': {'and': 1},
    'moon': {'and': 1},
}
WORDS = list(FOLLOWS)


def chances(row):
    total = sum(row.values())
    return {word: one / total for word, one in row.items()}


def heated(row, temperature):
    most = max(row.values())
    power = 1 / temperature if temperature > 0 else math.inf
    return chances({word: (chance / most) ** power for word, chance in row.items()})


def kept(row, k):
    stay = sorted(row, key=row.get, reverse=True)[:k]
    return chances({word: chance if word in stay else 0 for word, chance in row.items()})


def dice(seed):
    now = seed * 16807 + 11

    def roll():
        nonlocal now
        now = now * 48271 % 2147483647
        return now / 2147483647

    return roll


def drawn(row, roll):
    last = None
    for word, chance in row.items():
        if chance > 0:
            last = word
        roll -= chance
        if roll < 0:
            return word
    return last


def written(seed, temperature, k):
    roll = dice(seed)
    word = 'the'
    text = [word]
    while len(text) < 12:
        word = drawn(kept(heated(chances(FOLLOWS[word]), temperature), k), roll())
        text.append(word)
    return ' '.join(text)


rows = []
for seed, temperature, k in [(7, 1, 4), (7, 1, 4), (8, 1, 4), (7, 0.1, 4), (8, 0.1, 4)]:
    text = written(seed, temperature, k)
    print('seed', seed, 'at', f'{temperature:<3}', ':', text)
    rows.append([WORDS.index(word) for word in text.split()])
print('@grid words-drawn', rows)
```

<!-- cell -->

A reply is a chain of draws: chances from what came before, bent by the temperature, cut to the likeliest few, and a roll. The next part turns to what you control before any of that: what you put in front of the model.
