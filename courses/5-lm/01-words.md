workspace: lm | Language models
project: lm1 | 1 · What comes next?

# Count what follows
A language model does one thing: given some text, it says how likely each next piece is. All else comes from that.

The simplest one counts. After `q` there was nearly always a `u`. After `t`, often an `h`. Go through a text, and note for each letter how often each other followed. That is a **bigram** model.

- The grid: a row for each letter, and what followed it.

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

# Look back further
What comes after `e`? Hard to say. After `the`? Much easier: a space. The more the model sees of what came before, the better it guesses.

Look back over **n letters** instead of one, and the text gets better quickly. But with 27 signs there are 27ⁿ possible pasts. For n = 10 that is more than any library holds. Nearly every past is **new**, and counting has nothing to say.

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

# How surprised is it?
Which of two models is better? Give both a text they have not seen, and look how surprised they are.

At each place take the chance the model gave to what really came. The mean of `-log(chance)` is the loss. Raised again, `e^loss`, it is the **perplexity**: among how many equally likely pieces did it feel it was choosing?

- Always sure and right: 1.
- A blind guess among 27 signs: 27.

**In practice.** Perplexity on text held back from training is still a common way to compare language models. The loss inside it, the mean of `-log(chance)`, is just what training makes smaller.

> **Try it.** Write `perplexity(chances)`, for the list of chances it gave to what came.

```python start surprise.py
import math


def perplexity(chances):
    return 0.0


print('sure and right  ', perplexity([1, 1, 1]))
print('a blind guess   ', perplexity([1 / 27] * 10))
print('once very wrong ', perplexity([0.9, 0.9, 0.9, 0.0001]))
for k in range(1, 100):
    print('@line surprise', k / 100, -math.log(k / 100))
```
```python tests
check('sure and right', lambda: perplexity([1, 1, 1]), 1.0)
check('among 27', lambda: perplexity([1 / 27] * 10), 27.0)
check('a half and an eighth', lambda: perplexity([0.5, 0.125]), 4.0)
```
```done
One answer it thought nearly impossible spoils the whole. A good model keeps a little doubt.
```
```python answer
import math


def perplexity(chances):
    return math.exp(sum(-math.log(one) for one in chances) / len(chances))
```

# Pieces of words
Letters are small, and the model has to take many steps. Whole words are too many, and there is always a new one. The way between: **pieces that are common**.

**Byte pair encoding** finds them. Begin with letters. Which two neighbours are most common? Make them one new piece. Again, and again.

Soon `the`, `ing` and `tion` are one piece each, and a rare word is made of a few. These pieces are the **tokens** you hear of.

**In practice.** Most large language models cut text this way, with byte pair encoding or a close relative. What they cost, and how much they can read, is counted in these tokens, not in words or letters.

> **Try it.** Write `commonest(tokens)`, the pair that is there most often (the first one found, if several are), and `merge(tokens, pair)`.

```python start pieces.py
TEXT = 'the thin thing is the other thing that they think of'


def commonest(tokens):
    return None


def merge(tokens, pair):
    return tokens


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
check('the commonest', lambda: commonest(list('ababc')), ('a', 'b'))
check('made one', lambda: merge(list('ababc'), ('a', 'b')), ['ab', 'ab', 'c'])
check('never twice from one letter', lambda: merge(list('aaa'), ('a', 'a')), ['aa', 'a'])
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

# Words as places
To see that `cat` and `dog` are alike, give each word a place: a row of numbers, its **embedding**. Words that are used alike come to lie near each other.

How near? Not by distance, but by **direction**: the dot product of the two, divided by how long each is. 1 is the same way, 0 has nothing to do with each other. This is cosine similarity.

Directions can mean something. From `man` to `woman` is the same way as from `king` to `queen`.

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
    return max((word for word in WORDS if word not in leave_out), key=lambda word: alike(place, WORDS[word]))
```
