workspace: lm | Language models
project: lm1 | 1 · What comes next?

# Count what follows
## A bigram model
A language model does one thing: given some text, it says how likely each next piece is. All else comes from that.

The simplest one counts. After `q` there was nearly always a `u`. After `t`, often an `h`. Go through a text, and note for each letter how often each other followed. That is a **bigram** model.

- The grid: a row for each letter, and what followed it.

- The simulation: the model writing, a letter a step, drawn from the row of the letter before.

```sim
// A bigram model writing: each step looks at the last letter, and draws the next from what followed it in the text.
// Watch the bars, the row it draws from, tallest for the commonest. Sharpen it, and the commonest win more often.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'sharpen', kind: 'number', default: 1, range: [0.5, 4], says: 'Each count is raised to this power before drawing: 1 is as counted' }],
        measures: [{ name: 'letters' }],
      },
      init(params, seed) {
        const text = 'the cat sat on the mat and the rat sat on the hat that the cat had then the rat ran and the cat ran after the rat to the tin of tea ';
        const after = {};
        for (let at = 0; at + 1 < text.length; at += 1) {
          const row = after[text[at]] || (after[text[at]] = {});
          row[text[at + 1]] = (row[text[at + 1]] || 0) + 1;
        }
        return { after, sharpen: params.sharpen, written: 't', random: seed, from: null, drew: null };
      },
      step(state) {
        const from = state.written[state.written.length - 1];
        const row = state.after[from];
        const letters = Object.keys(row);
        const weights = letters.map((one) => row[one] ** state.sharpen);
        const total = weights.reduce((a, b) => a + b, 0);
        const [r, random] = drawn(state.random);
        let at = 0;
        let sum = weights[0];
        while (sum < r * total && at < letters.length - 1) {
          at += 1;
          sum += weights[at];
        }
        return { ...state, written: state.written + letters[at], random, from, drew: letters[at] };
      },
      measures: (state) => ({ letters: state.written.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line over the picture goes in two, and the picture leaves room for both.
        const head = view.width < 400 ? 17 : 0;
        const shown = (one) => (one === ' ' ? '␣' : one);
        c.font = '14px sans-serif';
        if (state.from !== null) {
          const row = state.after[state.from];
          const letters = Object.keys(row).sort((a, b) => row[b] - row[a]);
          const most = row[letters[0]];
          const wide = Math.min(48, (view.width - 40) / letters.length);
          const floor = view.height - 90;
          letters.forEach((one, at) => {
            const tall = ((floor - 48 - head) * row[one]) / most;
            c.fillStyle = one === state.drew ? view.look.accent : view.look.inks[2];
            c.fillRect(20 + at * wide + 4, floor - tall, wide - 8, tall);
            c.fillStyle = view.look.ink;
            c.fillText(shown(one), 20 + at * wide + wide / 2 - 4, floor + 18);
            c.fillStyle = view.look.dim;
            c.fillText(String(row[one]), 20 + at * wide + wide / 2 - 6, floor - tall - 6);
          });
          c.fillStyle = view.look.dim;
          const said = `what followed "${shown(state.from)}" in the text,\nand it drew "${shown(state.drew)}"`;
          (head ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 20, 24 + 17 * at));
        }
        c.fillStyle = view.look.ink;
        c.font = '16px sans-serif';
        // The last letters written, as many as the stage has room for.
        let last = state.written.slice(-56);
        while (c.measureText(last).width > view.width - 40) last = last.slice(1);
        c.fillText(last, 20, view.height - 30);
      },
      says: (state) => `It has written ${state.written.length} letters, the last "${state.written[state.written.length - 1]}".`,
    },
  },
  { title: 'A bigram writes', steps: 80, rate: 4 },
);
```

**In practice.** A chat model writes its answer the same way: one piece at a time, each drawn from its guess at what comes next. Models that count, as this one does, were long used to judge which words a speech recogniser most likely heard.

> **Try it.** Write `learn(text)`: a dictionary of dictionaries of counts. Then read what the model writes by itself.

```python start bigram.py
import random

TEXT = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ')


def learn(text):
    after = {}
    for one, next in zip(text, text[1:]):
        pass
    return after


def write(after, letter, n):
    out = letter
    for _ in range(n):
        if letter not in after:
            break
        counts = after[letter]
        letter = random.choices(list(counts), list(counts.values()))[0]
        out += letter
    return out


random.seed(1)
model = learn(TEXT)
letters = sorted(set(TEXT))
print('@grid followed-by', [[model.get(a, {}).get(b, 0) for b in letters] for a in letters])
print(write(model, 't', 60))
```
```python tests
check('abab', lambda: learn('abab'), {'a': {'b': 2}, 'b': {'a': 1}})
check('a letter keeps all that ever followed it', lambda: learn('abac'), {'a': {'b': 1, 'c': 1}, 'b': {'a': 1}})
check('what follows h', lambda: max(learn(TEXT)['h'], key=learn(TEXT)['h'].get), 'e')
check('nothing follows nothing', lambda: learn('a'), {})
```
```done
It writes nonsense that looks a little like English. With one letter of memory, that is all there is to get.
```
```python answer
TEXT = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ')


def learn(text):
    after = {}
    for one, next in zip(text, text[1:]):
        row = after.setdefault(one, {})
        row[next] = row.get(next, 0) + 1
    return after
```
```python fails forgets-the-row
TEXT = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ')


def learn(text):
    after = {}
    for one, next in zip(text, text[1:]):
        after[one] = {next: after.get(one, {}).get(next, 0) + 1}
    return after
```

## From counts to chances
Counts say how often. A model says how likely. Divide each count in a row by the total of that row: after `t` came 26 letters, and 11 of them were `h`. So the chance of `h` after `t` is 11 in 26. After a letter that nothing followed, every chance is 0.

A whole word is as likely as its steps, multiplied: `t` to `h`, then `h` to `e`. Its first letter is given.

Which is likelier here, `the` or `hat`? And how likely is `hte`? Decide, then run.

> **Then.** Write `chance(after, one, next)` and `word_chance(after, word)`.

```python start chances.py on
def chance(after, one, next):
    """How likely next is to follow one: its count, out of all that followed one."""
    return 0.0


def word_chance(after, word):
    """How likely the model is to write the rest of word, once its first letter is given."""
    return 0.0


model = learn(TEXT)
for word in ('the', 'hat', 'tea', 'hte'):
    print(word, round(word_chance(model, word), 4))
```
```python tests
model = learn(TEXT)
check('a count becomes a chance', lambda: chance(learn('aab'), 'a', 'a'), 0.5)
check('what never followed has no chance', lambda: chance(learn('aab'), 'a', 'c'), 0.0)
check('nor has a letter nothing followed', lambda: chance(learn('aab'), 'b', 'a'), 0.0)
check('a row adds up to 1', lambda: abs(sum(chance(model, 't', one) for one in model['t']) - 1) < 1e-9)
check('a word is its steps, multiplied', lambda: word_chance(learn('aab'), 'aab'), 0.25)
check('the', lambda: round(word_chance(model, 'the'), 4), 0.3254)
check('one letter alone is given', lambda: word_chance(model, 't'), 1.0)
check('hte', lambda: word_chance(model, 'hte'), 0.0)
```
```done
`hte` has no chance at all: here `h` was never followed by `t`. One pair it never saw makes a whole word impossible. The third lesson shows what that costs.
```
```python answer
TEXT = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ')


def learn(text):
    after = {}
    for one, next in zip(text, text[1:]):
        row = after.setdefault(one, {})
        row[next] = row.get(next, 0) + 1
    return after


def chance(after, one, next):
    row = after.get(one, {})
    total = sum(row.values())
    return row.get(next, 0) / total if total else 0.0


def word_chance(after, word):
    out = 1.0
    for one, next in zip(word, word[1:]):
        out *= chance(after, one, next)
    return out
```

# Look back further
## A longer past
What comes after `e`? Hard to say. After `the`? Much easier: a space. The more the model sees of what came before, the better it guesses.

Look back over **n letters** instead of one, and the text gets better quickly. But with 27 signs, the 26 letters and the space (this small text has 14 of them), there are 27ⁿ possible pasts. For n = 10 that is more than any library holds. Nearly every past is **new**, and counting has nothing to say.

That wall is why language models do not count any more. They have to see that a new past is *like* an old one.

**In practice.** How far back a model looks is its context window, and it is fixed. Longer conversations are cut or summed up to fit.

> **Try it.** Write `learn(text, n)`, with the last n letters as the key. Compare what n = 1, 2 and 4 write.

```python start longer.py
import random

TEXT = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ') * 2


def learn(text, n):
    after = {}
    for at in range(n, len(text)):
        past, next = '', text[at]
        row = after.setdefault(past, {})
        row[next] = row.get(next, 0) + 1
    return after


def write(after, n, length):
    out = TEXT[:n]
    for _ in range(length):
        counts = after.get(out[-n:], {})
        if not counts:
            break
        out += random.choices(list(counts), list(counts.values()))[0]
    return out


random.seed(2)
for n in (1, 2, 4):
    print(n, '|', write(learn(TEXT, n), n, 60))
```
```python tests
check('two letters back', lambda: learn('abcabd', 2), {'ab': {'c': 1, 'd': 1}, 'bc': {'a': 1}, 'ca': {'b': 1}})
check('after "the" comes a space or an n', lambda: set(learn(TEXT, 3)['the']), {' ', 'n'})
```
```done
At 4 it reads well, since it mostly repeats what it has seen. Remembering is not yet understanding.
```
```python answer
TEXT = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ') * 2


def learn(text, n):
    after = {}
    for at in range(n, len(text)):
        past, next = text[at - n:at], text[at]
        row = after.setdefault(past, {})
        row[next] = row.get(next, 0) + 1
    return after
```

## The wall, counted
How often is a past new? Train on the text, then go through a sentence it never saw. At each place, take the n letters before it, and ask whether the model ever saw that past. The places are those of `learn`: every letter that has n letters before it. In a text too short to have one, the share is 0.

The sentence is made of much the same words, put together otherwise: `a fat cat sat on a hat and ate the tea`. Of its pasts of 6 letters, about how many will be new? Decide, then run.

> **Then.** Write `unseen(after, text, n)`: the share of the places in `text` whose past of n letters the model never saw.

```python start wall.py on
NEW = 'a fat cat sat on a hat and ate the tea '


def unseen(after, text, n):
    return 0.0


for n in range(1, 9):
    print('@line never-seen', n, unseen(learn(TEXT, n), NEW, n))
```
```python tests
check('every past seen', lambda: unseen(learn('abab', 1), 'abab', 1), 0.0)
check('one of two is new', lambda: unseen(learn('abab', 1), 'cab', 1), 0.5)
check('two letters back', lambda: unseen(learn('abcabd', 2), 'abdab', 2), 2 / 3)
check('a text too short to have a past', lambda: unseen(learn('abab', 3), 'ab', 3), 0.0)
check('one letter back, nothing is new', lambda: unseen(learn(TEXT, 1), NEW, 1), 0.0)
check('six letters back', lambda: round(unseen(learn(TEXT, 6), NEW, 6), 3), 0.697)
```
```done
At six letters, seven places in ten are new, and there the model has nothing to say. It knows most of the words, only not in this order.
```
```python answer
TEXT = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ') * 2


def learn(text, n):
    after = {}
    for at in range(n, len(text)):
        past, next = text[at - n:at], text[at]
        row = after.setdefault(past, {})
        row[next] = row.get(next, 0) + 1
    return after


def unseen(after, text, n):
    places = range(n, len(text))
    if not places:
        return 0.0
    return sum(text[at - n:at] not in after for at in places) / len(places)


NEW = 'a fat cat sat on a hat and ate the tea '
```

## Fall back
When the last four letters were never seen, try the last three. Then two, then one. This is called **back-off**. Only a letter never seen at all leaves it with nothing to say.

The wall, as the last step counted it: the share of the new sentence's places whose past the model never saw.

| Letters looked back | Pasts never seen |
|---:|---:|
| 1 | 0.000 |
| 2 | 0.054 |
| 3 | 0.278 |
| 4 | 0.457 |
| 5 | 0.588 |
| 6 | 0.697 |
| 7 | 0.781 |
| 8 | 0.839 |

It is an old trick, and a good one. But see what it costs: where it falls back, the model forgets the very letters that made the past new.

The start looks only four letters back, and gives up there.

> **Then.** Write `guess(models, past)`: the counts after the longest end of `past` that the model has seen.

```python start fall.py on
def guess(models, past):
    """The counts after the longest end of past that was seen: four letters, else three, and on."""
    n = max(models)
    return models[n].get(past[-n:], {})


models = {n: learn(TEXT, n) for n in (1, 2, 3, 4)}
for past in ('a fat c', 'zz th', 'xyz t', 'xyz'):
    print(repr(past), guess(models, past))
```
```python tests
models = {n: learn(TEXT, n) for n in (1, 2, 3, 4)}
check('four letters, where they were seen', lambda: guess(models, 'the c'), models[4]['he c'])
check('three, where four are new', lambda: guess(models, 'zz th'), models[3][' th'])
check('one, where only the last letter is known', lambda: guess(models, 'zzzt'), models[1]['t'])
check('nothing, where nothing is known', lambda: guess(models, 'zzzz'), {})
check('a past shorter than four', lambda: guess(models, 'h'), models[1]['h'])
```
```done
It always has something to say now, but only by forgetting. To do better, a model has to see that a new past is *like* an old one, and the last lesson of this part begins that.
```
```python answer
TEXT = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ') * 2


def learn(text, n):
    after = {}
    for at in range(n, len(text)):
        past, next = text[at - n:at], text[at]
        row = after.setdefault(past, {})
        row[next] = row.get(next, 0) + 1
    return after


def guess(models, past):
    for n in sorted(models, reverse=True):
        if len(past) >= n and past[-n:] in models[n]:
            return models[n][past[-n:]]
    return {}
```

# How surprised is it?
## Perplexity
Which of two models is better? Give both a text they have not seen, and look how surprised they are.

At each place take the chance the model gave to what really came. The mean of `-log(chance)` is the loss. `e^loss` undoes the logarithm, and is the **perplexity**: among how many equally likely pieces did it feel it was choosing?

- Always sure and right: 1.
- A blind guess among 27 signs: 27.

Its surprise at one place, `-log(chance)`, grows without end near 0:

| Chance it gave | Surprise |
|---:|---:|
| 1 | 0.00 |
| 0.5 | 0.69 |
| 0.25 | 1.39 |
| 0.1 | 2.30 |
| 0.01 | 4.61 |
| 0.001 | 6.91 |
| 0.000001 | 13.82 |

**In practice.** Perplexity on text held back from training is still a common way to compare language models. The loss inside it, the mean of `-log(chance)`, is just what training makes smaller.

The lab gives the counting model of the first lesson two texts it has not seen: `the rat sat on the mat `, then `the dog sat on the mat `. What will your `perplexity` print for the dog? Decide before you run it.

> **Try it.** Write `perplexity(chances)`, for the list of chances it gave to what came.

```python start surprise.py
import math

TEXT = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ')


def learn(text):
    after = {}
    for one, next in zip(text, text[1:]):
        row = after.setdefault(one, {})
        row[next] = row.get(next, 0) + 1
    return after


def given(after, text):
    """The chance the model gave to each letter that really came."""
    out = []
    for one, next in zip(text, text[1:]):
        row = after.get(one, {})
        out.append(row.get(next, 0) / sum(row.values()) if row else 0.0)
    return out


def perplexity(chances):
    return 0.0


model = learn(TEXT)
print('sure and right |', perplexity([1, 1, 1]))
print('a blind guess |', perplexity([1 / 27] * 10))
print('once very wrong |', perplexity([0.9, 0.9, 0.9, 0.0001]))
for text in ('the rat sat on the mat ', 'the dog sat on the mat '):
    try:
        print(text, '|', perplexity(given(model, text)))
    except ValueError as wrong:
        # math domain error, or expected a positive input: there is no log of 0
        print(text, '| it broke:', wrong)
for k in range(1, 100):
    print('@line surprise', k / 100, -math.log(k / 100))
```
```python tests
check('sure and right', lambda: perplexity([1, 1, 1]), 1.0)
check('among 27', lambda: perplexity([1 / 27] * 10), 27.0)
check('a half and an eighth', lambda: perplexity([0.5, 0.125]), 4.0)
check('the rat text, never seen', lambda: round(perplexity(given(model, 'the rat sat on the mat ')), 2), 2.42)
check('the dog text: four chances of 0', lambda: given(model, 'the dog sat on the mat ').count(0), 4)
```
```done
The rat text: 2.42, as if it chose among two or three letters. For the dog it broke. `math domain error` (or, in newer Pythons, `expected a positive input`) is no mistake of yours: Python means there is no log of 0. The model never saw a `d` after a space, called it impossible, and one answer it thought impossible spoils the whole.
```
```python answer
import math

TEXT = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ')


def learn(text):
    after = {}
    for one, next in zip(text, text[1:]):
        row = after.setdefault(one, {})
        row[next] = row.get(next, 0) + 1
    return after


def given(after, text):
    out = []
    for one, next in zip(text, text[1:]):
        row = after.get(one, {})
        out.append(row.get(next, 0) / sum(row.values()) if row else 0.0)
    return out


def perplexity(chances):
    return math.exp(sum(-math.log(one) for one in chances) / len(chances))


model = learn(TEXT)
```

## Never say never
Here is a model that is nearly always sure, and nearly always right. Once, it gave the letter that really came a chance of 0.

Run it: Python cannot take the log of 0, and stops. But this is no error of the program. The model was infinitely surprised, and that is its perplexity.

> **Then.** Make `perplexity` give `math.inf` where any chance is 0, and run it again.

```python start never.py on
SURE = [0.9, 0.8, 0.95, 0.9, 0.0, 0.85, 0.9, 0.9, 0.95, 0.9]
print('nearly always sure and right:', perplexity(SURE))
```
```python tests
check('one chance of 0', lambda: perplexity([0.5, 0.0]), math.inf)
check('nine good guesses and one impossible', lambda: perplexity([0.9, 0.8, 0.95, 0.9, 0.0, 0.85, 0.9, 0.9, 0.95, 0.9]), math.inf)
check('the rest is as it was', lambda: perplexity([0.5, 0.125]), 4.0)
check('sure and right is still 1', lambda: perplexity([1, 1, 1]), 1.0)
```
```done
Nine times very good and once impossible, and on the whole it is as bad as a model can be. So a model may never say 0.
```
```python answer
import math


def perplexity(chances):
    if any(one == 0 for one in chances):
        return math.inf
    return math.exp(sum(-math.log(one) for one in chances) / len(chances))


SURE = [0.9, 0.8, 0.95, 0.9, 0.0, 0.85, 0.9, 0.9, 0.95, 0.9]
```

## Keep a little doubt
Mend the sure model by mixing a blind guess into it. Each chance becomes `(1 - share) · chance + share / 27`. A share of 0 changes nothing. A share of 1 is the blind guess, whose perplexity is 27.

Somewhere between, it is best. Too little doubt, and the one miss still costs nearly all. Too much, and the good guesses are spoiled.

> **Then.** Write `mixed(chances, share)`, and `best_share(chances)`: of `SHARES`, the one that gives the lowest perplexity.

```python start doubt.py on
SHARES = [0, 0.001, 0.01, 0.03, 0.1, 0.3, 0.5, 1]


def mixed(chances, share):
    return [0] * 10  # placeholder: replace this line


def best_share(chances):
    return None  # placeholder: replace this line


for share in SHARES:
    value = perplexity(mixed(SURE, share))
    if value < math.inf:
        print('@line perplexity-with-doubt', share, value)
print('the best share of doubt:', best_share(SURE))
```
```python tests
SURE = [0.9, 0.8, 0.95, 0.9, 0.0, 0.85, 0.9, 0.9, 0.95, 0.9]
check('no doubt changes nothing', lambda: mixed([1.0, 0.0], 0), [1.0, 0.0])
check('all doubt is a blind guess', lambda: [round(one, 9) for one in mixed([1.0, 0.0], 1)], [round(1 / 27, 9)] * 2)
check('a little of each', lambda: round(mixed([0.0, 1.0], 0.27)[0], 6), 0.01)
check('the best for the sure model', lambda: best_share(SURE), 0.1)
check('a model never wrong needs none', lambda: best_share([1, 1, 1]), 0)
check('a rarer miss needs less', lambda: best_share([0.9] * 19 + [0.0]), 0.03)
```
```done
A tenth of doubt is best here, and less where the misses are rarer. Training teaches a model its own doubt: the loss punishes a sure mistake far more than a modest one.
```
```python answer
import math

SHARES = [0, 0.001, 0.01, 0.03, 0.1, 0.3, 0.5, 1]


def perplexity(chances):
    if any(one == 0 for one in chances):
        return math.inf
    return math.exp(sum(-math.log(one) for one in chances) / len(chances))


def mixed(chances, share):
    return [(1 - share) * one + share / 27 for one in chances]


def best_share(chances):
    return min(SHARES, key=lambda share: perplexity(mixed(chances, share)))
```
```python answer moved-towards-the-guess
import math

SHARES = [0, 0.001, 0.01, 0.03, 0.1, 0.3, 0.5, 1]


def perplexity(chances):
    if any(one == 0 for one in chances):
        return math.inf
    return math.exp(sum(-math.log(one) for one in chances) / len(chances))


def mixed(chances, share):
    return [one + share * (1 / 27 - one) for one in chances]


def best_share(chances):
    return min(SHARES, key=lambda share: perplexity(mixed(chances, share)))
```

## Add one to every count
The dog text had no score: the counting model called `d` after a space impossible. Mixing in a blind guess mends chances once they are made. An older way mends the counts: **add 1 to every count**, seen or not, before you divide. This is add-one **smoothing**.

After a space the text had 32 letters, and never a `d`. With 27 signs to choose from, the chance of `d` becomes (0 + 1) / (32 + 27): small, and not 0. That of `t` falls from 13/32 to 14/59. What the doubt is given, the sure ones pay. After a letter never seen at all, every sign gets 1/27.

Will the rat text score better than before, or worse? Decide, then run.

> **Then.** Write `chance(after, one, next)` with 1 added to the count of every sign in `SIGNS`.

```python start addone.py on
TEXT = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ')
SIGNS = 'abcdefghijklmnopqrstuvwxyz '          # the 27 there may be


def learn(text):
    after = {}
    for one, next in zip(text, text[1:]):
        row = after.setdefault(one, {})
        row[next] = row.get(next, 0) + 1
    return after


def chance(after, one, next):
    row = after.get(one, {})
    return row.get(next, 0) / sum(row.values()) if row else 0.0       # the plain counts, as before


def scored(text):
    return perplexity([chance(model, one, next) for one, next in zip(text, text[1:])])


model = learn(TEXT)
for text in ('the rat sat on the mat ', 'the dog sat on the mat '):
    print(text, '|', scored(text))
print('@bars after-a-space', [round(chance(model, ' ', next), 3) for next in SIGNS])
```
```python tests
check('d after a space', lambda: chance(model, ' ', 'd'), 1 / 59)
check('t after a space pays for it', lambda: chance(model, ' ', 't'), 14 / 59)
check('after a letter never seen, a blind guess', lambda: chance(model, 'g', ' '), 1 / 27)
check('a row still adds up to 1', lambda: sum(chance(model, 't', next) for next in SIGNS), 1.0)
check('the dog text has a score', lambda: round(scored('the dog sat on the mat '), 2), 8.64)
check('the rat text', lambda: round(scored('the rat sat on the mat '), 2), 6.17)
```
```done
The dog text has a score, 8.64, and it is the worse of the two, as it should be. The rat text paid for it: 2.42 became 6.17. On so small a text, 1 is a great deal of doubt; with more text it weighs less.
```
```python answer
import math

TEXT = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ')
SIGNS = 'abcdefghijklmnopqrstuvwxyz '


def perplexity(chances):
    if any(one == 0 for one in chances):
        return math.inf
    return math.exp(sum(-math.log(one) for one in chances) / len(chances))


def learn(text):
    after = {}
    for one, next in zip(text, text[1:]):
        row = after.setdefault(one, {})
        row[next] = row.get(next, 0) + 1
    return after


def chance(after, one, next):
    row = after.get(one, {})
    return (row.get(next, 0) + 1) / (sum(row.values()) + len(SIGNS))


def scored(text):
    return perplexity([chance(model, one, next) for one, next in zip(text, text[1:])])


model = learn(TEXT)
```

## Train the table
Counting is one way to fill the table. Large models use the other: begin knowing nothing, and **learn**.

Keep a row of scores for each last letter, all 0 at first. A softmax turns a row into chances. The loss is the mean of `-log(chance)` over the 131 pairs of the text.

A step moves every score against its slope, `p - y`, as checked in Neural networks: `p` is the chance its row gave that letter, and `y` is 1 if the letter came next and 0 if not. Each of the 131 pairs moves a score by a 131st of the rate, which is 10: so the step goes by the mean.

What is the loss before any step? Decide, then run.

> **Then.** Write the one line of the step: `score -= rate * (p - y)`.

```python start train.py on
import math

TEXT = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ')
LETTERS = sorted(set(TEXT))                    # the 14 there are
N = len(LETTERS)
PAIRS = [(LETTERS.index(last), LETTERS.index(next)) for last, next in zip(TEXT, TEXT[1:])]
RATE = 10


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def loss(scores):
    chances = [softmax(row) for row in scores]
    return sum(-math.log(chances[last][next]) for last, next in PAIRS) / len(PAIRS)


def counted():
    """The loss of the plain counts, on the text they were counted from."""
    lasts = [last for last, next in PAIRS]
    return sum(-math.log(PAIRS.count(pair) / lasts.count(pair[0])) for pair in PAIRS) / len(PAIRS)


def step(scores, rate):
    chances = [softmax(row) for row in scores]         # all of them, before any score moves
    # each pair moves a score by its share of the rate: the mean
    rate = rate / len(PAIRS)
    for last, next in PAIRS:
        for j in range(N):
            p = chances[last][j]
            y = 1 if j == next else 0
            # the one line: scores[last][j] moves against its slope
            pass


scores = [[0.0] * N for _ in range(N)]
seen, plain = {}, counted()
for at in range(2001):
    if at % 20 == 0:
        seen[at] = loss(scores)
        print('@line loss/learned', at, seen[at])
        print('@line loss/counted', at, plain)
    step(scores, RATE)
t, h = LETTERS.index('t'), LETTERS.index('h')
for at in (0, 100, 2000):
    print('after', at, 'steps the loss is', round(seen[at], 4))
print('the plain counts give', round(plain, 4))
print('h after t: learned', round(softmax(scores[t])[h], 3), '| counted', round(11 / 26, 3))
```
```python tests
def once(rate):
    table = [[0.0] * N for _ in range(N)]
    step(table, rate)
    return round(loss(table), 4)
check('before any step it knows nothing: log 14', lambda: round(seen[0], 4), 2.6391)
check('one step at rate 1', lambda: once(1), 2.5967)
check('after 100 steps', lambda: round(seen[100], 4), 1.0807)
check('after 2,000 steps', lambda: round(seen[2000], 4), 1.0498)
check('the plain counts', lambda: round(counted(), 4), 1.0484)
check('near them, and not there', lambda: counted() < seen[2000] < counted() + 0.002)
```
```done
Before any step every letter has the same chance, 1 in 14, and the loss is `log 14`, 2.6391. Learning comes to where counting stood: `h` after `t` has a chance of 0.423 both ways. It comes near 1.0484, the loss of the plain counts on the text it learned from, and never arrives, because a chance of 0 needs a score of minus infinity.
```
```python answer
import math

TEXT = ('the cat sat on the mat and the rat sat on the hat that the cat had '
        'then the rat ran and the cat ran after the rat to the tin of tea ')
LETTERS = sorted(set(TEXT))
N = len(LETTERS)
PAIRS = [(LETTERS.index(last), LETTERS.index(next)) for last, next in zip(TEXT, TEXT[1:])]
RATE = 10


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def loss(scores):
    chances = [softmax(row) for row in scores]
    return sum(-math.log(chances[last][next]) for last, next in PAIRS) / len(PAIRS)


def counted():
    lasts = [last for last, next in PAIRS]
    return sum(-math.log(PAIRS.count(pair) / lasts.count(pair[0])) for pair in PAIRS) / len(PAIRS)


def step(scores, rate):
    chances = [softmax(row) for row in scores]
    rate = rate / len(PAIRS)
    for last, next in PAIRS:
        for j in range(N):
            p = chances[last][j]
            y = 1 if j == next else 0
            scores[last][j] -= rate * (p - y)


scores = [[0.0] * N for _ in range(N)]
seen = {}
for at in range(2001):
    if at % 20 == 0:
        seen[at] = loss(scores)
    step(scores, RATE)
```

# Pieces of words
## Byte pair encoding
Letters are small, and the model has to take many steps. Whole words are too many, and there is always a new one. The way between: **pieces that are common**.

**Byte pair encoding** finds them. Begin with letters. Which two neighbours are most common? Make them one new piece. Again, and again.

Soon `the`, `ing` and `tion` are one piece each, and a rare word is made of a few. These pieces are the **tokens** you hear of.

```sim
// Byte pair encoding, a round each step: the commonest pair of neighbouring pieces is found and joined into one piece.
// Watch "th", then "the", grow out of letters, and the count of pieces fall until no pair comes twice.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'text', kind: 'choice', default: 'the thin thing is the other thing that they think of', options: ['the thin thing is the other thing that they think of', 'low lower lowest newer newest wider widest'], says: 'The text it learns its pieces from' }],
        measures: [{ name: 'pieces' }],
      },
      init: (params) => ({ tokens: Array.from(params.text), rounds: 0, joined: null, done: false }),
      step(state) {
        if (state.done) return state;
        const counts = new Map();
        for (let at = 0; at + 1 < state.tokens.length; at += 1) {
          const pair = state.tokens[at] + '\u0000' + state.tokens[at + 1];
          counts.set(pair, (counts.get(pair) || 0) + 1);
        }
        let best = null;
        for (const [pair, count] of counts) if (best === null || count > counts.get(best)) best = pair;
        if (best === null || counts.get(best) < 2) return { ...state, done: true, joined: null };
        const [a, b] = best.split('\u0000');
        const out = [];
        for (let at = 0; at < state.tokens.length; at += 1) {
          if (state.tokens[at] === a && state.tokens[at + 1] === b) {
            out.push(a + b);
            at += 1;
          } else out.push(state.tokens[at]);
        }
        return { tokens: out, rounds: state.rounds + 1, joined: a + b, done: false };
      },
      measures: (state) => ({ pieces: state.tokens.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the pieces goes in two.
        const foot = view.width < 400 ? 17 : 0;
        c.font = '15px sans-serif';
        let x = 20;
        let y = 40;
        for (const one of state.tokens) {
          const shown = one.replace(/ /g, '·');
          const wide = 10 * shown.length + 12;
          if (x + wide > view.width - 20) {
            x = 20;
            y += 40;
          }
          c.fillStyle = one === state.joined ? view.look.accent : view.look.inks[Math.min(one.length, 7)];
          c.globalAlpha = one.length === 1 ? 0.35 : 0.8;
          c.fillRect(x, y - 18, wide - 4, 28);
          c.globalAlpha = 1;
          c.fillStyle = view.look.ink;
          c.fillText(shown, x + 6, y + 1);
          x += wide;
        }
        c.fillStyle = view.look.dim;
        const said = state.done ? `No pair comes twice:\n${state.tokens.length} pieces after ${state.rounds} rounds.` : state.joined ? `Round ${state.rounds}: "${state.joined.replace(/ /g, '·')}" is one piece now;\n${state.tokens.length} in all.` : `${state.tokens.length} letters, each a piece.`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 20, view.height - 20 - foot + 17 * at));
      },
      says: (state) => `${state.tokens.length} pieces after ${state.rounds} rounds.`,
    },
  },
  { title: 'Pieces grow', steps: 30, rate: 2, charts: ['pieces'] },
);
```

**In practice.** Most large language models cut text this way, with byte pair encoding or a close relative. What they cost, and how much they can read, is counted in these tokens, not in words or letters.

> **Try it.** Write `commonest(tokens)`, the pair that is there most often (the first one found, if several are), and `merge(tokens, pair)`.

```python start pieces.py
TEXT = 'the thin thing is the other thing that they think of'


def commonest(tokens):
    return None  # placeholder: replace this line


def merge(tokens, pair):
    return []  # placeholder: replace this line


tokens = list(TEXT)
for _ in range(8):
    pair = commonest(tokens)
    if not pair:
        break
    tokens = merge(tokens, pair)
    print(f'{pair[0]!r} + {pair[1]!r}: {len(tokens)} pieces')
print(tokens)
```
```python tests
def _pair(tokens):
    pair = commonest(tokens)
    return tuple(pair) if isinstance(pair, list) else pair
def _yours(*pair):
    return list(pair) if isinstance(commonest(list('ab')), list) else pair
check('the commonest', lambda: _pair(list('ababc')), ('a', 'b'))
check('of pairs as common, the first one found', lambda: _pair(list('abcd')), ('a', 'b'))
check('made one', lambda: merge(list('ababc'), _yours('a', 'b')), ['ab', 'ab', 'c'])
check('never twice from one letter', lambda: merge(list('aaa'), _yours('a', 'a')), ['aa', 'a'])
check('only one piece is left', lambda: commonest(['the']), None)
check('nothing is lost', lambda: ''.join(tokens) == TEXT and len(tokens) < 36)
```
```done
So a model does not see letters at all. That is why it finds it hard to count the r's in a word.
```
```python answer
TEXT = 'the thin thing is the other thing that they think of'


def commonest(tokens):
    counts = {}
    for pair in zip(tokens, tokens[1:]):
        counts[pair] = counts.get(pair, 0) + 1
    return max(counts, key=counts.get) if counts else None


def merge(tokens, pair):
    out, at = [], 0
    while at < len(tokens):
        if tuple(tokens[at:at + 2]) == pair:
            out.append(tokens[at] + tokens[at + 1])
            at += 2
        else:
            out.append(tokens[at])
            at += 1
    return out


tokens = list(TEXT)
for _ in range(8):
    tokens = merge(tokens, commonest(tokens))
```
```python answer pair-as-a-list
TEXT = 'the thin thing is the other thing that they think of'


def commonest(tokens):
    counts = {}
    for pair in zip(tokens, tokens[1:]):
        counts[pair] = counts.get(pair, 0) + 1
    return list(max(counts, key=counts.get)) if counts else None


def merge(tokens, pair):
    out, at = [], 0
    while at < len(tokens):
        if tokens[at:at + 2] == pair:
            out.append(tokens[at] + tokens[at + 1])
            at += 2
        else:
            out.append(tokens[at])
            at += 1
    return out


tokens = list(TEXT)
for _ in range(8):
    tokens = merge(tokens, commonest(tokens))
```
```python fails last-found
TEXT = 'the thin thing is the other thing that they think of'


def commonest(tokens):
    counts = {}
    for pair in zip(tokens, tokens[1:]):
        counts[pair] = counts.get(pair, 0) + 1
    return sorted(counts, key=counts.get)[-1] if counts else None


def merge(tokens, pair):
    out, at = [], 0
    while at < len(tokens):
        if tuple(tokens[at:at + 2]) == pair:
            out.append(tokens[at] + tokens[at + 1])
            at += 2
        else:
            out.append(tokens[at])
            at += 1
    return out


tokens = list(TEXT)
for _ in range(8):
    tokens = merge(tokens, commonest(tokens))
```

## Work it on paper
A short text, `banana bandana`, and three rounds of the same rules: the commonest pair is joined, and of pairs as common, the one found first. Join from the left, and use no piece twice.

Do the three rounds on paper. Watch the second one: it has a tie.

The program shows its own rounds only once `BY_HAND` holds your answer.

> **Then.** Work out three rounds of `banana bandana` by hand, and write the pieces it ends with in `BY_HAND`.

```python start paper.py on
# The pieces of 'banana bandana' after three rounds, as you worked them out.
BY_HAND = []

if BY_HAND:
    tokens = list('banana bandana')
    for one in range(1, 4):
        pair = commonest(tokens)
        tokens = merge(tokens, pair)
        print('round', one, 'joins', pair, 'and gives', tokens)
    print('you wrote          ', BY_HAND)
```
```python tests
def rounds(text, n):
    tokens = list(text)
    for _ in range(n):
        tokens = merge(tokens, commonest(tokens))
    return tokens
check('written down', lambda: len(BY_HAND) > 0)
check('nothing is lost', lambda: ''.join(BY_HAND), 'banana bandana')
check('as the three rounds give it', lambda: BY_HAND, rounds('banana bandana', 3))
```
```done
In the second round `b an` and `an a` came twice each, and the one found first won. Break the tie the other way, and round two gives other pieces; here round three comes out the same. In a long text it often does not, and that is another tokenizer.
```
```python answer
TEXT = 'the thin thing is the other thing that they think of'


def commonest(tokens):
    counts = {}
    for pair in zip(tokens, tokens[1:]):
        counts[pair] = counts.get(pair, 0) + 1
    return max(counts, key=counts.get) if counts else None


def merge(tokens, pair):
    out, at = [], 0
    while at < len(tokens):
        if tuple(tokens[at:at + 2]) == pair:
            out.append(tokens[at] + tokens[at + 1])
            at += 2
        else:
            out.append(tokens[at])
            at += 1
    return out


BY_HAND = ['ban', 'ana', ' ', 'ban', 'd', 'ana']
```

# Words as places
## Cosine similarity
To see that `cat` and `dog` are alike, give each word a place: a row of numbers, its **embedding**. Words that are used alike come to lie near each other.

How near? Not by distance, but by **direction**: the dot product of the two, divided by how long each is. 1 is the same way, 0 has nothing to do with each other. This is cosine similarity.

Directions can mean something. From `man` to `woman` is the same way as from `king` to `queen`.

![Cat and kitten point the same way, and dog is nearer to cat by distance: direction asks the angle, distance the gap](figures/near.svg)

**In practice.** Search by meaning works this way: a question and every passage are made into embeddings, and the passages that point most the question's way come first. Cosine similarity is the usual measure there.

> **Try it.** Write `alike(a, b)` and `nearest(place, leave_out)`, the word whose place is most alike. The numbers here are made up by hand.

```python start places.py
import math

#          royal  male  female  animal
WORDS = {'king': [0.9, 0.9, 0.1, 0.0], 'queen': [0.9, 0.1, 0.9, 0.0], 'man': [0.1, 0.9, 0.1, 0.0],
         'woman': [0.1, 0.1, 0.9, 0.0], 'cat': [0.0, 0.4, 0.5, 0.9], 'dog': [0.0, 0.6, 0.4, 0.9]}


def alike(a, b):
    return 0.0


def nearest(place, leave_out=()):
    return None


print('@grid alike', [[round(alike(a, b), 2) for b in WORDS.values()] for a in WORDS.values()])
there = [k - m + w for k, m, w in zip(WORDS['king'], WORDS['man'], WORDS['woman'])]
print('king - man + woman =', nearest(there, ['king', 'man', 'woman']))
```
```python tests
check('the same way', lambda: alike([1, 2], [2, 4]), 1.0)
check('nothing to do with each other', lambda: alike([1, 0], [0, 3]), 0.0)
check('nearest to a cat', lambda: nearest(WORDS['cat'], ['cat']), 'dog')
check('with nobody left out, a man is nearest to himself, and not to the longer king', lambda: nearest(WORDS['man']), 'man')
check('king - man + woman', lambda: nearest([k - m + w for k, m, w in zip(WORDS['king'], WORDS['man'], WORDS['woman'])], ['king', 'man', 'woman']), 'queen')
```
```done
Real ones have thousands of numbers, and nobody chose what they mean.
```
```python answer
import math

WORDS = {'king': [0.9, 0.9, 0.1, 0.0], 'queen': [0.9, 0.1, 0.9, 0.0], 'man': [0.1, 0.9, 0.1, 0.0],
         'woman': [0.1, 0.1, 0.9, 0.0], 'cat': [0.0, 0.4, 0.5, 0.9], 'dog': [0.0, 0.6, 0.4, 0.9]}


def alike(a, b):
    return sum(x * y for x, y in zip(a, b)) / (math.hypot(*a) * math.hypot(*b))


def nearest(place, leave_out=()):
    words = [word for word in WORDS if word not in leave_out]
    return max(words, key=lambda word: alike(place, WORDS[word]))
```
```python fails by-the-dot-product
import math

WORDS = {'king': [0.9, 0.9, 0.1, 0.0], 'queen': [0.9, 0.1, 0.9, 0.0], 'man': [0.1, 0.9, 0.1, 0.0],
         'woman': [0.1, 0.1, 0.9, 0.0], 'cat': [0.0, 0.4, 0.5, 0.9], 'dog': [0.0, 0.6, 0.4, 0.9]}


def alike(a, b):
    return sum(x * y for x, y in zip(a, b)) / (math.hypot(*a) * math.hypot(*b))


def nearest(place, leave_out=()):
    words = [word for word in WORDS if word not in leave_out]
    return max(words, key=lambda word: sum(x * y for x, y in zip(place, WORDS[word])))
```

## Near, or the same way?
There is another way to say near: how far apart two places are, along the straight line between them.

Here a `kitten` is added. Its row is the row of `cat`, three tenths as long: the same way, only shorter. A word that is used less often may have a shorter row like that.

Which word is nearest to a cat by direction, and which by distance? Decide, then run.

> **Then.** Write `far(a, b)`, the length of the line between two places, and `closest(place, leave_out)`, the word that is least far.

```python start near.py on
WORDS['kitten'] = [one * 0.3 for one in WORDS['cat']]


def far(a, b):
    return 0.0


def closest(place, leave_out=()):
    return None


print('by direction, a cat is nearest to', nearest(WORDS['cat'], ['cat']))
print('by distance, a cat is closest to', closest(WORDS['cat'], ['cat']))
print('@grid far', [[round(far(a, b), 2) for b in WORDS.values()] for a in WORDS.values()])
```
```python tests
check('three and four make five', lambda: far([0, 0], [3, 4]), 5.0)
check('a place is not far from itself', lambda: far([1, 2, 3], [1, 2, 3]), 0.0)
check('by distance, the dog', lambda: closest(WORDS['cat'], ['cat']), 'dog')
check('by direction, the kitten', lambda: nearest(WORDS['cat'], ['cat']), 'kitten')
check('and from the kitten', lambda: closest(WORDS['kitten'], ['kitten']), 'cat')
check('king - man + woman, by distance too', lambda: closest([k - m + w for k, m, w in zip(WORDS['king'], WORDS['man'], WORDS['woman'])], ['king', 'man', 'woman']), 'queen')
```
```done
By distance a cat is nearest a dog, and by direction a kitten. Direction leaves length out, so a short text and a long one on the same thing still meet. That is why search by meaning mostly asks for direction.
```
```python answer
import math

WORDS = {'king': [0.9, 0.9, 0.1, 0.0], 'queen': [0.9, 0.1, 0.9, 0.0], 'man': [0.1, 0.9, 0.1, 0.0],
         'woman': [0.1, 0.1, 0.9, 0.0], 'cat': [0.0, 0.4, 0.5, 0.9], 'dog': [0.0, 0.6, 0.4, 0.9]}
WORDS['kitten'] = [one * 0.3 for one in WORDS['cat']]


def alike(a, b):
    return sum(x * y for x, y in zip(a, b)) / (math.hypot(*a) * math.hypot(*b))


def nearest(place, leave_out=()):
    words = [word for word in WORDS if word not in leave_out]
    return max(words, key=lambda word: alike(place, WORDS[word]))


def far(a, b):
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def closest(place, leave_out=()):
    return min((word for word in WORDS if word not in leave_out), key=lambda word: far(place, WORDS[word]))
```
