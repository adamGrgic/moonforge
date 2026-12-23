workspace: info | Information theory
project: info1 | 1 · Surprise
joins: prob | Probability and statistics

# How surprising is it?
I think of a number from 1 to 8, and you may ask questions that have yes or no for an answer. Halve what is left each time, and you need 3.

Now I tell you the number outright. That saved you 3 questions: it was 3 **bits** of information.

Something with chance `p` is worth

`surprise = log2(1 / p)` bits.

- A chance of 1 in 2: 1 bit. A coin.
- A chance of 1 in 8: 3 bits.
- A chance of 1: no bits. You knew already.

Rare things say much, and common things little. And surprises **add**: two coins are 1 in 4, and 2 bits.

A language model is scored by this number: how surprised it was by the word that came. This course needs Probability and statistics first.

> **Try it.** Write `surprise(p)`.

```python start surprise.py
import math


def surprise(p):
    """How many bits something with chance p is worth."""
    return 0.0


things = {'a coin': 1 / 2, 'one of 8': 1 / 8, 'a six': 1 / 6, 'two sixes': 1 / 36, 'sure': 1.0}
for name, p in things.items():
    print(f'{name:10} chance {p:.4f}   {surprise(p):.3f} bits')
for step in range(1, 101):
    print('@line surprise', step / 100, surprise(step / 100))
```
```python tests
check('a coin', lambda: surprise(1 / 2), 1.0)
check('one of 8', lambda: surprise(1 / 8), 3.0)
check('what is sure', lambda: surprise(1.0), 0.0)
check('a six', lambda: surprise(1 / 6), 2.584962500721156)
check('two sixes are two surprises', lambda: surprise(1 / 36), 2 * 2.584962500721156)
check('one in a million', lambda: round(surprise(1e-6), 3), 19.932)
```
```done
A bit is one honest yes or no. From here on, information is counted in them.
```
```python answer
import math


def surprise(p):
    return math.log2(1 / p)
```

# Entropy: the surprise to expect
A source keeps sending things: flips of a coin, letters, words. Before the next one comes, how surprised should you **expect** to be?

Take the surprise of each thing it can send, times its chance, and add up. It is an expected value, as in Probability and statistics, and it is called the **entropy** of the distribution.

- A fair coin: 1 bit for each flip.
- A coin that lands heads 9 times in 10: 0.47 bits. Mostly it tells you what you had guessed.
- A coin with two heads: 0 bits.

Entropy is largest when everything is as likely as everything else.

Something with chance 0 never comes, and counts nothing.

> **Try it.** Write `entropy(chances)`, for a list of chances that add up to 1.

```python start entropy.py
import math


def surprise(p):
    return math.log2(1 / p)


def entropy(chances):
    """The surprise to expect, in bits: each surprise times its chance, added up."""
    return 0.0


for heads in range(0, 101):
    print('@line coin', heads / 100, entropy([heads / 100, 1 - heads / 100]))
print('a fair coin:', round(entropy([0.5, 0.5]), 3))
print('nine in ten:', round(entropy([0.9, 0.1]), 3))
print('a fair die: ', round(entropy([1 / 6] * 6), 3))
```
```python tests
check('a fair coin', lambda: entropy([0.5, 0.5]), 1.0)
check('nine in ten', lambda: entropy([0.9, 0.1]), 0.4689955935892812)
check('one of 8, each as likely', lambda: entropy([1 / 8] * 8), 3.0)
check('two heads', lambda: entropy([1.0, 0.0]), 0.0)
check('three things', lambda: entropy([0.5, 0.25, 0.25]), 1.5)
check('a chance of 0 counts nothing', lambda: entropy([0.5, 0.0, 0.5, 0.0]), 1.0)
```
```done
Entropy is how much there is to learn from a source, on average. Where each thing it sends does not depend on those before, no code can do with fewer bits on average. Where it does, as in a text, what came before leaves less to learn.
```
```python answer
import math


def surprise(p):
    return math.log2(1 / p)


def entropy(chances):
    return sum(p * surprise(p) for p in chances if p > 0)
```

# Short words for common things
Send letters down a wire as bits. There are four letters, so 2 bits each will do. But `a` comes half the time, and `c` and `d` hardly ever. Give the common letter a **short** code and the rare ones long codes, and the average falls.

The best length for a letter is its surprise: a chance of 1 in 2, one bit; 1 in 8, three bits. Then the average length is the entropy.

One rule here: no code may be the start of another. The reader below takes a letter as soon as its bits are a code, so `0` and `01` cannot both be codes.

> **Try it.** Change `code` so that a letter takes 1.75 bits on average, which is the entropy, and the bits still read back.

```python start code.py
import math

chances = {'a': 1 / 2, 'b': 1 / 4, 'c': 1 / 8, 'd': 1 / 8}
code = {'a': '00', 'b': '01', 'c': '10', 'd': '11'}


def average(chances, code):
    """The bits a letter takes, on average."""
    return sum(chance * len(code[letter]) for letter, chance in chances.items())


def written(text, code):
    return ''.join(code[letter] for letter in text)


def read(bits, code):
    """The letters these bits stand for, or None where they do not come out even."""
    letters = {its: letter for letter, its in code.items()}
    text, now = '', ''
    for bit in bits:
        now += bit
        if now in letters:
            text, now = text + letters[now], ''
    return text if now == '' else None


text = 'abacabad'
print('the entropy:', sum(p * math.log2(1 / p) for p in chances.values()), 'bits a letter')
print('this code:  ', average(chances, code), 'bits a letter')
print(text, 'is sent as', written(text, code), 'and read back as', read(written(text, code), code))
```
```python tests
_chances = {'a': 1 / 2, 'b': 1 / 4, 'c': 1 / 8, 'd': 1 / 8}


def _free(code):
    all_of = list(code.values())
    return len(set(all_of)) == len(all_of) and not any(a != b and b.startswith(a) for a in all_of for b in all_of)


def _back(text, code):
    letters = {its: letter for letter, its in code.items()}
    out, now = '', ''
    for bit in ''.join(code[letter] for letter in text):
        now += bit
        if now in letters:
            out, now = out + letters[now], ''
    return out if now == '' else None


check('each of the four letters has a code of 0s and 1s', lambda: sorted(code) == ['a', 'b', 'c', 'd'] and all(one != '' and set(one) <= {'0', '1'} for one in code.values()))
check('no code is the start of another', lambda: _free(code))
check('1.75 bits a letter', lambda: sum(chance * len(code[letter]) for letter, chance in _chances.items()), 1.75)
check('it reads back', lambda: _back('abacabadccddbbaa', code), 'abacabadccddbbaa')
```
```done
1.75 bits, down from 2. Where letters come with these chances and none depends on the one before, no code that writes each letter by itself takes less. A compressor or a language model does better only by looking at what came before.
```
```python answer
import math

chances = {'a': 1 / 2, 'b': 1 / 4, 'c': 1 / 8, 'd': 1 / 8}
code = {'a': '0', 'b': '10', 'c': '110', 'd': '111'}


def average(chances, code):
    return sum(chance * len(code[letter]) for letter, chance in chances.items())


def written(text, code):
    return ''.join(code[letter] for letter in text)


def read(bits, code):
    letters = {its: letter for letter, its in code.items()}
    text, now = '', ''
    for bit in bits:
        now += bit
        if now in letters:
            text, now = text + letters[now], ''
    return text if now == '' else None
```

# On your own: the bits in a word
This part ends without a program to begin from.

A text is a source too. Count its letters, and the counts give each letter a chance. From there on, everything in this part holds for it.

Write three things:

- `entropy_of(text)`: the bits a letter of this text is worth on average, from the chances of its own letters.
- `length(text, code)`: how many bits the text takes when each letter is written with its code, a dictionary such as `{'a': '0', 'b': '10'}`.
- `wasted(text, code)`: the bits that code takes over the whole text, less the bits the entropy asks for.

No code that writes each letter by itself wastes less than 0.

> **Try it.** Write them. Is a letter of `mississippi` worth more than 2 bits, or less? Decide, then run.

```python start word.py
# Nothing is given. Write entropy_of, length and wasted, and try them out here.
```
```python tests
_best = {'a': '0', 'b': '10', 'c': '110', 'd': '111'}
_even = {'a': '00', 'b': '01', 'c': '10', 'd': '11'}
check('four letters, as in the lesson before', lambda: entropy_of('abacabad'), 1.75)
check('one letter, again and again', lambda: entropy_of('aaaa'), 0.0)
check('eight letters, each once', lambda: entropy_of('abcdefgh'), 3.0)
check('two of one and one of another', lambda: entropy_of('aab'), 0.9182958340544896)
check('mississippi', lambda: round(entropy_of('mississippi'), 4), 1.8231)
check('the length in the best code', lambda: length('abacabad', _best), 14)
check('the length at two bits each', lambda: length('abacabad', _even), 16)
check('the best code wastes nothing', lambda: wasted('abacabad', _best), 0.0)
check('two bits each waste two bits', lambda: wasted('abacabad', _even), 2.0)
check('one bit each, for aab', lambda: wasted('aab', {'a': '0', 'b': '1'}), 3 - 3 * 0.9182958340544896)
check('the best code for mississippi takes 21 bits', lambda: length('mississippi', {'s': '0', 'i': '10', 'p': '110', 'm': '111'}), 21)
check('and still wastes nearly one', lambda: round(wasted('mississippi', {'s': '0', 'i': '10', 'p': '110', 'm': '111'}), 2), 0.95)
```
```done
1.82 bits: four letters, and two of them common. It is a floor, and not always reached: no code that writes each letter by itself can take less, and the best here takes 21 bits against the 20.05 the entropy asks for. A model that looks at the letters before can take less, and that is what a language model does. The next parts of this course are not written yet.
```
```python answer
import math


def entropy_of(text):
    counted = {}
    for letter in text:
        counted[letter] = counted.get(letter, 0) + 1
    return sum(count / len(text) * math.log2(len(text) / count) for count in counted.values())


def length(text, code):
    return sum(len(code[letter]) for letter in text)


def wasted(text, code):
    return length(text, code) - entropy_of(text) * len(text)
```
