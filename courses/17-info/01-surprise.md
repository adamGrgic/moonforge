workspace: info | Information theory
project: info1 | 1 · Surprise
joins: prob | Probability and statistics

# How surprising is it?
## Questions saved
I think of a number from 1 to 8, and you may ask questions that have yes or no for an answer. Halve what is left each time, and you need 3.

Now I tell you the number outright. That saved you 3 questions: it was 3 **bits** of information.

Something with chance `p` is worth

`surprise = log2(1 / p)` bits.

`log2` counts doublings: three make 8 from 1, so `math.log2(8)` is 3.

- A chance of 1 in 2: 1 bit. A coin.
- A chance of 1 in 8: 3 bits.
- A chance of 1: no bits. You knew already.

Rare things say much, and common things little. And surprises **add**: two heads are 1 in 4, and 2 bits.

A language model is scored by this number: how surprised it was by the word that came.

```diagram
title: Finding one of 8 with three questions, each halving what is left
q1{Above 4?}:::0 -- no --> q2{Above 2?}:::1
q1 -- yes --> q3{Above 6?}:::1
q2 -- no --> q4{Is it 2?}:::2
q2 -- yes --> q5{Is it 4?}:::2
q3 -- no --> q6{Is it 6?}:::2
q3 -- yes --> q7{Is it 8?}:::2
q4 -- no --> n1(1):::3
q4 -- yes --> n2(2):::3
q5 -- no --> n3(3):::3
q5 -- yes --> n4(4):::3
q6 -- no --> n5(5):::3
q6 -- yes --> n6(6):::3
q7 -- no --> n7(7):::3
q7 -- yes --> n8(8):::3
```

**In practice.** Password strength is often given in these bits. For a password drawn by chance, each bit more doubles the guesses it may take. One that many people choose is worth few bits, however long it is, because common ones are tried first.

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
A bit is one yes or no whose two answers are as likely. From here on, information is counted in them.
```
```python answer
import math


def surprise(p):
    return math.log2(1 / p)
```

## Questions come whole
For one of 8 things, the surprise is 3 bits, and 3 questions find it. For one of 10, the surprise is 3.32 bits. But nobody can ask a third of a question.

Halve what is left each time. Where it does not halve evenly, one side holds one more. So how many questions does it take, at most?

> **Then.** Change `questions(n)` so that it says how many questions are needed, at most, to find one of `n` things.

```python start questions.py on
def questions(n):
    """How many yes-or-no questions find one of n things, at most, each halving what is left."""
    return surprise(1 / n)


for n in (1, 2, 3, 8, 10, 1000):
    print(f'one of {n:4}: {surprise(1 / n):6.3f} bits, and {questions(n)} questions')
```
```python tests
check('one of 8', lambda: questions(8), 3)
check('one of 10', lambda: questions(10), 4)
check('one of 3', lambda: questions(3), 2)
check('one of 2', lambda: questions(2), 1)
check('one thing alone needs no question', lambda: questions(1), 0)
check('one of a thousand', lambda: questions(1000), 10)
check('one of 1024', lambda: questions(1024), 10)
```
```done
4 for 10, never 3.32. The bits are a floor that whole questions round up to. Over many games at once a clever code can come near the floor, as two lessons on will show.
```
```python answer
import math


def surprise(p):
    return math.log2(1 / p)


def questions(n):
    asked = 0
    while n > 1:
        n = (n + 1) // 2
        asked += 1
    return asked
```

# Entropy: the surprise to expect
## An average of surprises
A source keeps sending things: flips of a coin, letters, words. Before the next one comes, how surprised should you **expect** to be?

Take the surprise of each thing it can send, times its chance, and add up. It is an expected value, as in Probability and statistics, and it is called the **entropy** of the distribution.

- A fair coin: 1 bit for each flip.
- A coin that lands heads 9 times in 10: 0.47 bits. Mostly it tells you what you had guessed.
- A coin with two heads: 0 bits.

Entropy is largest when everything is as likely as everything else.

Something with chance 0 never comes, and counts nothing.

| Chance of heads | Entropy, in bits |
|---:|---:|
| 0 | 0.000 |
| 0.1 | 0.469 |
| 0.2 | 0.722 |
| 0.3 | 0.881 |
| 0.4 | 0.971 |
| 0.5 | 1.000 |
| 0.6 | 0.971 |
| 0.7 | 0.881 |
| 0.8 | 0.722 |
| 0.9 | 0.469 |
| 1 | 0.000 |

**In practice.** Some programs learn a decision tree from examples: questions to ask one after another, until an answer is reached. A common way to choose the next question is information gain. It takes the question expected to leave the least entropy in the answers.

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

## Two dice, and their sum
Two dice that do not depend on each other: their surprises add, so their entropies add too. The pair, 36 ways alike, has twice the entropy of one die.

Now keep only the sum. A seven can come six ways, and the sum no longer says which. Does the sum carry more bits than the pair, as many, or fewer?

> **Then.** Decide `PAIR`, a number of bits right to two places, and `SUM` before you run it. Then work out `LOST`, to two places too: how many bits the sum throws away.

```python start dice.py on
pair = [1 / 36] * 36
# The sum: 2, 3, and on to 12.
total = [ways / 36 for ways in (1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1)]

# Decided before the run:
PAIR = None     # the entropy of the pair, in bits, from that of one die
SUM = None      # 'more', 'as many' or 'fewer': the bits of the sum, against the pair's

# Worked out by the program: the bits of the pair less the bits of the sum.
LOST = None

print('one die: ', round(entropy([1 / 6] * 6), 3), 'bits')
print('the pair:', round(entropy(pair), 3), 'bits')
print('the sum: ', round(entropy(total), 3), 'bits')
```
```python tests
check('the pair, as a number of bits, to two places', lambda: PAIR is not None and abs(PAIR - 2 * math.log2(6)) < 0.01)
check('the sum, against the pair', lambda: SUM, 'fewer')
check('the bits it throws away: what the pair has more than the sum, to two places', lambda: LOST is not None and abs(LOST - 1.8955) < 0.01)
```
```done
5.17 bits for the pair, and 3.27 for the sum: adding threw away 1.90 bits of which way the dice fell. Working something out from data can keep its information or lose it. It can never add to it.
```
```python answer
import math


def surprise(p):
    return math.log2(1 / p)


def entropy(chances):
    return sum(p * surprise(p) for p in chances if p > 0)


pair = [1 / 36] * 36
total = [ways / 36 for ways in (1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1)]

PAIR = 2 * math.log2(6)
SUM = 'fewer'
LOST = entropy(pair) - entropy(total)
```
```python answer from-what-is-printed
import math

PAIR = 5.17
SUM = 'fewer'
LOST = 1.896
```
```python fails the-sum-less-the-pair
import math

PAIR = 5.17
SUM = 'fewer'
LOST = 3.274 - 5.17
```

# Short words for common things
## A short code for what is common
Send letters down a wire as bits. There are four, so 2 bits each will do. But `a` comes half the time, and `c` and `d` one time in eight each. A letter's bits are its **code**, and the whole table is one too. Give the common letter a **short** code and the rare ones long codes, and the average falls.

The best length for a letter is its surprise: a chance of 1 in 2, one bit; 1 in 8, three bits. Then the average is the entropy.

One rule: no code may be the start of another. The reader below takes a letter as soon as its bits are a code, so `0` and `01` cannot both be codes.

**In practice.** Morse code gives common letters short codes: E is a single dot. But that is also how other letters begin, such as A, a dot and a dash. So a short pause has to mark where each letter ends.

> **Try it.** Change `code` so that a letter takes 1.75 bits on average, the entropy, and the bits still read back.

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

## Too short to be true
This code takes 1.25 bits a letter, below the entropy of 1.75. If that were possible, the lesson before would be wrong.

It is not. Some code here must be the start of another, and the reader then takes a letter too soon.

> **Then.** Find a text of these four letters that the short code reads back as some other text, and put it in `BROKEN`.

```python start short.py on
short = {'a': '0', 'b': '1', 'c': '01', 'd': '10'}
print('this code:', average(chances, short), 'bits a letter')

# A text that the short code reads back as some other text.
BROKEN = 'abba'
sent = written(BROKEN, short)
print(BROKEN, 'is sent as', sent, 'and read back as', read(sent, short))
```
```python tests
check('a text of the four letters', lambda: len(BROKEN) > 0 and set(BROKEN) <= set('abcd'), True)
check('it comes back as another text', lambda: read(written(BROKEN, short), short) != BROKEN, True)
```
```done
`c` is sent as 01, and the reader takes the 0 for `a` before it sees the 1. Below the entropy, some codes must be the start of others, and the bits cannot be read back.
```
```python answer
import math

chances = {'a': 1 / 2, 'b': 1 / 4, 'c': 1 / 8, 'd': 1 / 8}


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


short = {'a': '0', 'b': '1', 'c': '01', 'd': '10'}
BROKEN = 'c'
```

## Which lengths can be had
Where no code is the start of another, not every letter can have a short one. A code of length 1 takes up half of all the strings of bits, since no other letter can have a string that begins with it. One of length 2 takes a quarter, one of length 3 an eighth. Together they can take no more than all.

So lengths can be had only where `2 ** -length`, added up over the letters, comes to 1 or less.

> **Further.** Write `fits(lengths)`, and `code_for(lengths)`: a code with these lengths, where they fit. Go from the shortest to the longest, and give each letter the first string of bits of its length that begins with no code already given. `format(k, f'0{n}b')` is the number `k` in `n` bits.

```python start lengths.py on
def fits(lengths):
    """Whether a code of these lengths, {letter: length}, can have no code the start of another."""
    return True


def code_for(lengths):
    """Such a code, {letter: its bits}. bin(5) is '0b101', and format(5, '04b') is '0101'."""
    return {letter: '0' * n for letter, n in lengths.items()}


for tried in ({'a': 1, 'b': 2, 'c': 3, 'd': 3}, {'a': 1, 'b': 1, 'c': 2}):
    print(tried, 'fits' if fits(tried) else 'does not fit', code_for(tried) if fits(tried) else '')
```
```python tests
def _free(code):
    all_of = list(code.values())
    return len(set(all_of)) == len(all_of) and not any(a != b and b.startswith(a) for a in all_of for b in all_of)


check('1, 2, 3 and 3 fit', lambda: fits({'a': 1, 'b': 2, 'c': 3, 'd': 3}), True)
check('1, 1 and 2 do not', lambda: fits({'a': 1, 'b': 1, 'c': 2}), False)
check('1, 2, 2 and 3 do not', lambda: fits({'a': 1, 'b': 2, 'c': 2, 'd': 3}), False)
check('three of 3 fit, with room to spare', lambda: fits({'a': 3, 'b': 3, 'c': 3}), True)
_tried = [{'a': 1, 'b': 2, 'c': 3, 'd': 3}, {'a': 2, 'b': 2, 'c': 2, 'd': 2}, {'e': 3, 'f': 1, 'g': 3, 'h': 2}, {'x': 1, 'y': 4}]
check('each code as long as asked', lambda: [{k: len(v) for k, v in code_for(one).items()} for one in _tried], _tried)
check('no code the start of another', lambda: [_free(code_for(one)) for one in _tried], [True, True, True, True])
```
```done
Lengths that fit can always be had, by handing out codes in order of length, each the next free string. So making a code comes down to choosing its lengths, which the next lesson does.
```
```python answer
def fits(lengths):
    return sum(2 ** -n for n in lengths.values()) <= 1


def code_for(lengths):
    code, at, was = {}, 0, 0
    for letter, n in sorted(lengths.items(), key=lambda one: one[1]):
        at <<= n - was
        code[letter] = format(at, f'0{n}b')
        at, was = at + 1, n
    return code
```

## A code is a tree
A code where no code is the start of another is a tree. Go left for 0 and right for 1, and each letter is a leaf: the reader walks down from the top, and the moment it reaches a leaf it has a letter. A short code is a leaf near the top, and there is room for only so many.

```diagram
title: The code of 1.75 bits a letter, as a tree: 0 goes one way, 1 the other, and each letter is a leaf
top(start):::7 -- 0 --> a[a]:::0
top -- 1 --> one(1):::7
one -- 0 --> b[b]:::1
one -- 1 --> two(11):::7
two -- 0 --> c[c]:::2
two -- 1 --> d[d]:::3
```

# On your own: the bits in a word
## Nothing to begin from
This part ends without a program to begin from.

A text is a source too. Count its letters, and the counts give each letter a chance. From there on, everything in this part holds for it.

Write three things:

- `entropy_of(text)`: the bits a letter of this text is worth on average, from the chances of its own letters.
- `length(text, code)`: how many bits the text takes when each letter is written with its code, a dictionary such as `{'a': '0', 'b': '10'}`.
- `wasted(text, code)`: the bits that code takes over the whole text, less the bits the entropy asks for over the same text.

No code that writes each letter by itself wastes less than 0.

**In practice.** Binwalk, a tool for taking unknown files apart, can measure this over a file's bytes, which are pieces of 8 bits. Where it comes close to 8 bits a byte, the data is probably compressed or encrypted, and compressing it again would save little.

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
1.82 bits: four letters, and two of them common. It is a floor, and not always reached: no code that writes each letter by itself can take less, and the best here takes 21 bits against the 20.05 the entropy asks for. A model that looks at the letters before can take less, and that is what a language model does.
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

## Make the best code
The codes so far were given. The best one for a text is made this way, found by a student, David Huffman, in 1952.

Take the two rarest letters, and join them into one, as common as both together. Join the two rarest again, and on, until one is left. Each join puts one more bit in front of the codes of all it holds: 0 on one side, 1 on the other.

> **Then.** Write `best_code(text)`: a code made so for the letters of `text`. A text of one letter still needs a code of one bit.

```python start huffman.py on
def best_code(text):
    """The best code for the letters of text, made by joining the two rarest again and again."""
    return {letter: '0' for letter in set(text)}


for text in ('abacabad', 'mississippi', 'the cat sat on the mat'):
    code = best_code(text)
    floor = entropy_of(text) * len(text)
    print(f'{text:24} {length(text, code):3} bits, and the entropy asks {floor:.2f}')
```
```python tests
def _free(code):
    all_of = list(code.values())
    return len(set(all_of)) == len(all_of) and not any(a != b and b.startswith(a) for a in all_of for b in all_of)


check('mississippi, in 21 bits', lambda: length('mississippi', best_code('mississippi')), 21)
check('abacabad, in 14', lambda: length('abacabad', best_code('abacabad')), 14)
check('the cat sat on the mat, in 67', lambda: length('the cat sat on the mat', best_code('the cat sat on the mat')), 67)
check('eight letters once each, 3 bits each', lambda: length('abcdefgh', best_code('abcdefgh')), 24)
check('one letter alone: a code for it, of one bit', lambda: list(best_code('aaaa')) == ['a'] and best_code('aaaa')['a'] in ('0', '1'))
check('no code the start of another', lambda: [_free(best_code(one)) for one in ('mississippi', 'the cat sat on the mat')], [True, True])
check('a code for every letter', lambda: sorted(best_code('the cat sat on the mat')), sorted(set('the cat sat on the mat')))
```
```done
67 bits against the 66.13 the entropy asks: never under it, and always within a bit a letter of it. Codes made this way are inside the files that pictures and archives are kept in. Probability for ML comes next, and goes on from here.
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


def best_code(text):
    counted = {}
    for letter in text:
        counted[letter] = counted.get(letter, 0) + 1
    if len(counted) == 1:
        return {letter: '0' for letter in counted}
    groups = [(count, {letter: ''}) for letter, count in counted.items()]
    while len(groups) > 1:
        groups.sort(key=lambda one: one[0])
        (one, first), (other, second) = groups[0], groups[1]
        joined = {letter: '0' + bits for letter, bits in first.items()}
        joined.update({letter: '1' + bits for letter, bits in second.items()})
        groups = [(one + other, joined)] + groups[2:]
    return groups[0][1]
```
```python answer a-1-for-one-letter
def length(text, code):
    return sum(len(code[letter]) for letter in text)


def best_code(text):
    groups = [(text.count(letter), letter) for letter in set(text)]
    if len(groups) == 1:
        return {groups[0][1]: '1'}
    code = {letter: '' for letter in set(text)}
    while len(groups) > 1:
        groups.sort()
        (one, first), (other, second) = groups[:2]
        for letter in first:
            code[letter] = '1' + code[letter]
        for letter in second:
            code[letter] = '0' + code[letter]
        groups = groups[2:] + [(one + other, first + second)]
    return code
```
```python fails one-letter-forgotten
def length(text, code):
    return sum(len(code[letter]) for letter in text)


def best_code(text):
    groups = [(text.count(letter), letter) for letter in set(text)]
    code = {letter: '' for letter in set(text)}
    while len(groups) > 1:
        groups.sort()
        (one, first), (other, second) = groups[:2]
        for letter in first:
            code[letter] = '0' + code[letter]
        for letter in second:
            code[letter] = '1' + code[letter]
        groups = groups[2:] + [(one + other, first + second)]
    return code
```

## Joining the two rarest, step by step
Choose a text and step it. Each step joins the two groups that are rarest, until one is left, and the codes grow from the right as they join.

```sim
// Making the best code for a text, as Huffman did: each step joins the two rarest groups into one, as common as both.
// Watch the groups merge until one is left; every join puts one more bit in front of the codes of all the letters in it.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'text', kind: 'choice', default: 'mississippi', options: ['mississippi', 'abacabad', 'the cat sat on the mat'], says: 'The text whose letters are coded' }],
        measures: [{ name: 'groups' }, { name: 'bits' }],
      },
      init(params) {
        const counted = {};
        for (const letter of params.text) counted[letter] = (counted[letter] ?? 0) + 1;
        const groups = Object.entries(counted).map(([letter, count]) => ({ count, codes: { [letter]: '' } }));
        return { text: params.text, groups };
      },
      step(state) {
        if (state.groups.length < 2) return state;
        const sorted = [...state.groups].sort((a, b) => a.count - b.count);
        const [one, other] = sorted;
        const codes = {};
        for (const [letter, bits] of Object.entries(one.codes)) codes[letter] = `0${bits}`;
        for (const [letter, bits] of Object.entries(other.codes)) codes[letter] = `1${bits}`;
        return { ...state, groups: [{ count: one.count + other.count, codes }, ...sorted.slice(2)] };
      },
      measures(state) {
        let bits = 0;
        for (const group of state.groups) for (const [letter, code] of Object.entries(group.codes)) bits += code.length * [...state.text].filter((one) => one === letter).length;
        return { groups: state.groups.length, bits };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const groups = [...state.groups].sort((a, b) => b.count - a.count);
        const most = state.text.length;
        const left = 16;
        const room = view.height - 60;
        const tall = Math.min(34, room / groups.length - 6);
        c.font = '13px sans-serif';
        groups.forEach((group, at) => {
          const y = 16 + at * (tall + 6);
          const wide = ((view.width - 2 * left) * group.count) / most;
          c.fillStyle = view.look.inks[at % 8];
          c.globalAlpha = 0.55;
          c.fillRect(left, y, wide, tall);
          c.globalAlpha = 1;
          c.fillStyle = view.look.ink;
          const lines = [`${group.count}:`];
          for (const [letter, bits] of Object.entries(group.codes)) {
            const one = `${letter === ' ' ? 'space' : letter} ${bits || '·'}`;
            const longer = `${lines.at(-1)}${lines.at(-1).endsWith(':') ? '  ' : '   '}${one}`;
            if (c.measureText(longer).width > view.width - 2 * left - 6) lines.push(one);
            else lines[lines.length - 1] = longer;
          }
          lines.forEach((line, at) => c.fillText(line, left + 6, y + tall / 2 + 5 - 8 * (lines.length - 1) + 16 * at));
        });
        let bits = 0;
        for (const group of state.groups) for (const [letter, code] of Object.entries(group.codes)) bits += code.length * [...state.text].filter((one) => one === letter).length;
        c.fillText(`${state.groups.length} groups${state.groups.length === 1 ? `: the text takes ${bits} bits` : ''}`, left, view.height - 14);
      },
      says: (state) => `${state.groups.length} groups left.`,
    },
  },
  { title: 'Joining the two rarest', steps: 12, rate: 1, charts: ['groups'] },
);
```
