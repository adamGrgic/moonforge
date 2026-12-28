workspace: talk | Talking to a model
project: talk1 | 1 · What goes in and what comes out
joins: ai | Building with AI

# Reading a program
## Read it from the top
Every lab here is a short program in Python, a language much used with models. You change a little and run it, and a check says whether it is right. It helps to have written a little code.

A program is read from the top. What stands after `#` is a note for you, which the computer skips. The notes here say what each kind of line does. A line **set in**, or indented, begins with spaces, and belongs to a line above it that ends with `:`. `len` of a text counts its letters, and `''` is a text with nothing in it.

The sentence has six words, equally long. Which will it call the longest? Decide, then run.

**In practice.** Code is read far more often than written. Notes tell whoever reads it next why a line is there.

> **Try it.** Change `longest` so that, of words of the same length, it gives the last one: one mark more is enough.

```python start reading.py id=talk1-reading-py
# `=` gives a value a name. Text stands in quotes.
SENTENCE = 'the cat and the dog sat'

# A list is values in order, in square brackets: ['the', 'cat', 'and']. This one is made by cutting
# the sentence at its spaces. `words[0]` is its first value, and `len(words)` is how many it has.
words = SENTENCE.split()


# A function is given values, and gives one back with `return`. It runs where it is called.
def longest(items):
    best = ''
    for word in items:
        # The lines set in under `for` are done once for each value of the list, in order.
        # `>` is "more than", `>=` is "at least", and `==` is "the same as".
        if len(word) > len(best):
            best = word  # set in once more: done only where what `if` asks is true
    return best


# `print` writes out what it is given. Here `longest` is called with the list of words.
print('There are', len(words), 'words, and the first is', words[0])
print('The longest is', longest(words))
```
```python tests
check('of words that are as long as each other, the last', lambda: longest(['ab', 'cd', 'ef']), 'ef')
check('a longer word is still the longest, wherever it stands', lambda: longest(['a', 'bcd', 'ef']), 'bcd')
check('at the end too', lambda: longest(['a', 'b', 'cde']), 'cde')
check('of this sentence it is sat', lambda: longest(words), 'sat')
```
```done
You read a program and changed what it does. The labs ahead ask for a line or two at a time, and their notes say what is new in each.
```
```python answer
SENTENCE = 'the cat and the dog sat'

words = SENTENCE.split()


def longest(items):
    best = ''
    for word in items:
        if len(word) >= len(best):
            best = word
    return best


print('There are', len(words), 'words, and the first is', words[0])
print('The longest is', longest(words))
```

## Count as you go
A loop may keep more than one value as it goes. `longest` kept the best word so far; a loop can just as well keep a count, adding one each time a value passes a test.

Every lab ahead adds something up this way: tokens, dollars, answers that were right.

Keep `return` as far in as `for`. Set in further, it would end the loop at its first round.

How many of the six words have three letters or more? Decide, then run. Until you have written `count`, it says 0. In most labs ahead, too, what the program prints is wrong until your part is written.

> **Then.** Write `count(items, size)`: how many words of the list have at least `size` letters.

```python start counting.py on
# How many words of the list have at least `size` letters. `n += 1` adds one to n.
def count(items, size):
    n = 0
    return n


print('Words of three letters or more:', count(words, 3))
print('Words of four letters or more:', count(words, 4))
```
```python tests
check('two of three have two letters or more', lambda: count(['a', 'bcd', 'ef'], 2), 2)
check('an empty list has none', lambda: count([], 1), 0)
check('every word of the sentence has three letters', lambda: count(words, 3), 6)
check('and none has four', lambda: count(words, 4), 0)
```
```done
A loop that keeps a count is the shape of most programs ahead: go through what there is, and keep what you need of it.
```
```python answer
SENTENCE = 'the cat and the dog sat'

words = SENTENCE.split()


def longest(items):
    best = ''
    for word in items:
        if len(word) >= len(best):
            best = word
    return best


print('There are', len(words), 'words, and the first is', words[0])
print('The longest is', longest(words))


def count(items, size):
    n = 0
    for word in items:
        if len(word) >= size:
            n += 1
    return n


print('Words of three letters or more:', count(words, 3))
print('Words of four letters or more:', count(words, 4))
```

<!-- cell -->

That is nearly all the Python this course asks for: names, lists, functions, loops and `if`. Where a task needs something new, the lab's words or its notes say so.

Two things stand in the next lab already. `while` does the lines set in under it again and again, as long as what it asks is true. And a printed line that begins with `@bars` is drawn, as bars. So are `@line`, as a line, and `@grid`, as a grid.

# Tokens, not letters
## Cut by a table
A language model is a program that writes text: the kind you chat with. It reads neither letters nor words. First your text is cut into **tokens**: pieces from a table that never changes.

A common word is often one token. A rare word is cut into smaller pieces of the table, or into letters where none fits. A real table has about a hundred thousand pieces, spaces among them. This one has ten, and no spaces.

Everything about a model is counted in tokens: how much it can read, and what you pay.

Each bar is a word of the sentence: its height is its tokens. Read `TABLE`: how many will `unbelievable` be? Decide, then run.

**In practice.** A space can be part of a token. Open a token counter and compare a word at the start of a sentence with the same word after a space. The pieces can differ.

```diagram
across
title: The longest piece of the table that fits, at each place: how unbelievable is cut before you add to it
word[unbelievable]:::0 --> un(un):::1
un --> be(be):::2
be --> li(li):::2
li --> ev(ev):::2
ev --> able(able):::3
```

> **Try it.** Add one piece to `TABLE` so that `unbelievable` is cut into fewer tokens. Without a comma before your piece, two texts become one.

```python start tokens.py id=talk1-tokens-py
# The pieces this model knows. Add yours at the end, after a comma.
TABLE = ['the', 'cat', 'sat', 'on', 'mat', 'un', 'be', 'li', 'ev', 'able']


# Cuts a text into tokens: at each place, the longest piece of the table that fits there.
def cut(text):
    tokens = []
    at = 0
    while at < len(text):
        best = text[at]  # a letter that begins no piece is a token by itself
        for piece in TABLE:
            if text.startswith(piece, at) and len(piece) > len(best):
                best = piece
        tokens.append(best)
        at += len(best)
    return tokens


SENTENCE = 'the cat sat on the unbelievable mat'
counts = []
total = 0
for word in SENTENCE.split():
    tokens = cut(word)
    # `f'{word:<13}'` is the word with spaces after it, to 13 letters, so that the columns line up.
    print(f'{word:<13}', len(tokens), ' ', ' | '.join(tokens))
    counts.append(len(tokens))
    total += len(tokens)
print('@bars tokens-in-each-word', counts)
print(total, 'tokens for', len(counts), 'words')
```
```python tests
check('the tokens still spell the word', lambda: ''.join(cut('unbelievable')), 'unbelievable')
check('unbelievable is cut into fewer than 5 tokens', lambda: len(cut('unbelievable')) < 5)
check('a word with no piece in the table is cut into its letters', lambda: cut('zzz'), ['z', 'z', 'z'])
check('cat is still one token', lambda: cut('cat'), ['cat'])
```
```done
The long word costs less now. A real table is made by a program that reads a great deal of text and keeps the pieces that come most often, so what people write most is cheapest.
```
```python answer
TABLE = ['the', 'cat', 'sat', 'on', 'mat', 'un', 'be', 'li', 'ev', 'able', 'believ']


def cut(text):
    tokens = []
    at = 0
    while at < len(text):
        best = text[at]
        for piece in TABLE:
            if text.startswith(piece, at) and len(piece) > len(best):
                best = piece
        tokens.append(best)
        at += len(best)
    return tokens


SENTENCE = 'the cat sat on the unbelievable mat'
counts = []
total = 0
for word in SENTENCE.split():
    tokens = cut(word)
    print(f'{word:<13}', len(tokens), ' ', ' | '.join(tokens))
    counts.append(len(tokens))
    total += len(tokens)
print('@bars tokens-in-each-word', counts)
print(total, 'tokens for', len(counts), 'words')
```

## Letters in a token
Since a model is paid and limited by tokens, what matters about a text is how many letters each token carries. Ordinary words of the table go far; a name the table never saw is cut to letters, one token each.

Of the three texts below, which carries the fewest letters a token? Decide, then run.

> **Then.** Write `per_token(text)`: the letters of the text, spaces left out, divided by its tokens, each word cut by itself.

```python start letters.py on
# Letters for each token, on average.
# `text.split()` gives the words, and `cut(word)` a word's tokens.
def per_token(text):
    return 0


TEXTS = ['the cat sat on the mat', 'unbelievable', 'zzz qqq xx']
for text in TEXTS:
    print(f'{text:<24}', f'{per_token(text):.2f}')  # `:.2f` writes two places after the point
# `[... for text in TEXTS]` is a list with one value for each text.
print('@bars letters-per-token', [round(per_token(text), 2) for text in TEXTS])
```
```python tests
check('one token of three letters', lambda: per_token('cat'), 3.0)
check('letters the table lacks are one a token', lambda: per_token('zz'), 1.0)
check('spaces are not letters', lambda: per_token('the cat'), 3.0)
check('a long word, by the table you made', lambda: per_token('unbelievable'), 12 / len(cut('unbelievable')))
```
```done
The table's own words carry the most, letters it lacks the fewest. A real table holds about four letters a token of ordinary English, and far fewer of names, rare languages and strings of numbers, so those cost more for what they say.
```
```python answer
TABLE = ['the', 'cat', 'sat', 'on', 'mat', 'un', 'be', 'li', 'ev', 'able', 'believ']


def cut(text):
    tokens = []
    at = 0
    while at < len(text):
        best = text[at]
        for piece in TABLE:
            if text.startswith(piece, at) and len(piece) > len(best):
                best = piece
        tokens.append(best)
        at += len(best)
    return tokens


SENTENCE = 'the cat sat on the unbelievable mat'
counts = []
total = 0
for word in SENTENCE.split():
    tokens = cut(word)
    print(f'{word:<13}', len(tokens), ' ', ' | '.join(tokens))
    counts.append(len(tokens))
    total += len(tokens)
print('@bars tokens-in-each-word', counts)
print(total, 'tokens for', len(counts), 'words')


def per_token(text):
    letters = 0
    tokens = 0
    for word in text.split():
        letters += len(word)
        tokens += len(cut(word))
    return letters / tokens if tokens else 0


TEXTS = ['the cat sat on the mat', 'unbelievable', 'zzz qqq xx']
for text in TEXTS:
    print(f'{text:<24}', f'{per_token(text):.2f}')
print('@bars letters-per-token', [round(per_token(text), 2) for text in TEXTS])
```
```python answer divided-at-once
TABLE = ['the', 'cat', 'sat', 'on', 'mat', 'un', 'be', 'li', 'ev', 'able', 'believ']


def cut(text):
    tokens = []
    at = 0
    while at < len(text):
        best = text[at]
        for piece in TABLE:
            if text.startswith(piece, at) and len(piece) > len(best):
                best = piece
        tokens.append(best)
        at += len(best)
    return tokens


def per_token(text):
    letters = 0
    tokens = 0
    for word in text.split():
        letters += len(word)
        tokens += len(cut(word))
    return letters / tokens


TEXTS = ['the cat sat on the mat', 'unbelievable', 'zzz qqq xx']
for text in TEXTS:
    print(f'{text:<24}', f'{per_token(text):.2f}')
print('@bars letters-per-token', [round(per_token(text), 2) for text in TEXTS])
```

# The window it reads through
## Cut to fit
A model reads a limited number of tokens at once. That limit is its **context window**.

Everything has to fit in it: what you ask, all that was said before, and the reply it writes. A chat program such as this one sends the whole conversation again with every question. The model keeps nothing between two questions: what is not in its window, it has never seen.

Here a word counts as one token, to keep it short. The stand-in for a model can do one thing: find a name in what it sees.

Run it. The window is said to be 12 tokens, and still it sees all 31. The bars are how many tokens of each message it sees.

**In practice.** Even when a whole document fits in the window, a model can miss an answer buried in the middle. Researchers tested this by moving the same information to different places in the document.

> **Try it.** Write `seen` so that it gives back only the last `size` tokens. What will it say of your name then? Decide, then run.

<!-- as it begins: seen, since the words have the learner see the model read past its window first -->
```python start window.py id=talk1-window-py
WINDOW = 12  # how many tokens the model reads at once

TALK = [
    'my name is Ada and I like tea',
    'hello Ada what tea do you like',
    'green tea and sometimes mint tea',
    'both are good in the morning',
    'what is my name',
]


# What the model sees: the last `size` tokens. Now nothing is cut: all of them are sent on.
# tokens[-3:] is the last three of a list, and tokens[:3] the first three.
def seen(tokens, size):
    return tokens


# A stand-in for a model: it looks for the token 'name', then 'is',
# then the name itself. index gives the place of the first match.
def model(tokens):
    if 'name' in tokens:
        at = tokens.index('name')
        if at + 2 < len(tokens) and tokens[at + 1] == 'is':
            return 'Your name is ' + tokens[at + 2] + '.'
    return 'I do not know your name.'


sent = ' '.join(TALK).split()
read = seen(sent, WINDOW)
print('It is sent', len(sent), 'tokens and sees', f'{len(read)}:')
print(' '.join(read))
print('It says:', model(read))

# How many tokens of each message it sees: the oldest are the first to fall out.
unseen = len(sent) - len(read)
bars = []
for message in TALK:
    tokens = len(message.split())
    lost = min(tokens, unseen)
    unseen -= lost
    bars.append(tokens - lost)
print('@bars seen-of-each-message', bars)
```
```python tests
check('the last three of five', lambda: seen(['a', 'b', 'c', 'd', 'e'], 3), ['c', 'd', 'e'])
check('all of them where they fit', lambda: seen(['a', 'b'], 12), ['a', 'b'])
check('in a window of 12 the name is out of sight', lambda: model(seen(sent, 12)), 'I do not know your name.')
check('in a window of 40 it is seen', lambda: model(seen(sent, 40)), 'Your name is Ada.')
```
```done
The model did not forget the name: it was never shown it. A real window holds from a few thousand tokens to a million, and a long chat still fills it. A service may refuse a conversation that is too long, or shorten it if the program asks it to.
```
```python answer
WINDOW = 12

TALK = [
    'my name is Ada and I like tea',
    'hello Ada what tea do you like',
    'green tea and sometimes mint tea',
    'both are good in the morning',
    'what is my name',
]


def seen(tokens, size):
    return tokens[-size:]


def model(tokens):
    if 'name' in tokens:
        at = tokens.index('name')
        if at + 2 < len(tokens) and tokens[at + 1] == 'is':
            return 'Your name is ' + tokens[at + 2] + '.'
    return 'I do not know your name.'


sent = ' '.join(TALK).split()
read = seen(sent, WINDOW)
print('It is sent', len(sent), 'tokens and sees', f'{len(read)}:')
print(' '.join(read))
print('It says:', model(read))

unseen = len(sent) - len(read)
bars = []
for message in TALK:
    tokens = len(message.split())
    lost = min(tokens, unseen)
    unseen -= lost
    bars.append(tokens - lost)
print('@bars seen-of-each-message', bars)
```

## Keep what matters in sight
Cutting the oldest tokens lost the name, since it was said first. A chat program can do better: keep the start of the talk, since that is where instructions and names are said, and cut from the middle instead.

With the first five tokens kept and a window of 12, will it know the name? Decide, then run.

> **Then.** Write `pinned(tokens, size, keep)`: the first `keep` tokens, then the newest that still fit in `size`. Where all of them fit, give them all, each once. `+` joins two lists.

```python start pinned.py on
# The first `keep` tokens always, then as many of the newest as still fit:
# never more than `size` in all.
def pinned(tokens, size, keep):
    return seen(tokens, size)


kept = pinned(sent, WINDOW, 5)
print('Pinned, it sees:', ' '.join(kept))
print('It says:', model(kept))
```
```python tests
check('the first two and the last two', lambda: pinned(['a', 'b', 'c', 'd', 'e', 'f'], 4, 2), ['a', 'b', 'e', 'f'])
check('all of them where they fit', lambda: pinned(['a', 'b', 'c'], 12, 2), ['a', 'b', 'c'])
check('it knows the name in a window of 12', lambda: model(pinned(sent, 12, 5)), 'Your name is Ada.')
check('never more than the window', lambda: len(pinned(sent, 12, 5)), 12)
```
```done
This is how a long chat keeps its first instructions in sight: they are pinned, and the middle goes. What was said in the middle is still lost, which is why some programs write a summary of it into the window instead.
```
```python answer
WINDOW = 12

TALK = [
    'my name is Ada and I like tea',
    'hello Ada what tea do you like',
    'green tea and sometimes mint tea',
    'both are good in the morning',
    'what is my name',
]


def seen(tokens, size):
    return tokens[-size:]


def model(tokens):
    if 'name' in tokens:
        at = tokens.index('name')
        if at + 2 < len(tokens) and tokens[at + 1] == 'is':
            return 'Your name is ' + tokens[at + 2] + '.'
    return 'I do not know your name.'


sent = ' '.join(TALK).split()
read = seen(sent, WINDOW)
print('It is sent', len(sent), 'tokens and sees', f'{len(read)}:')
print(' '.join(read))
print('It says:', model(read))

unseen = len(sent) - len(read)
bars = []
for message in TALK:
    tokens = len(message.split())
    lost = min(tokens, unseen)
    unseen -= lost
    bars.append(tokens - lost)
print('@bars seen-of-each-message', bars)


def pinned(tokens, size, keep):
    if len(tokens) <= size:
        return tokens
    newest = len(tokens) - (size - keep)
    return tokens[:keep] + tokens[newest:]


kept = pinned(sent, WINDOW, 5)
print('Pinned, it sees:', ' '.join(kept))
print('It says:', model(kept))
```

# What a reply costs
## Pay by the token
A model reached over the internet is usually paid for by the token. Here there are two prices, both made up, each for a million tokens: one for the tokens you send, the **input**, and a higher one for those it writes, the **output**.

This chat sends the whole conversation again with every question, as far as it fits `INPUT_BUDGET`: the window, less the room kept for the reply. So each turn pays for those before it again.

Nothing of `cost` is written for you. It needs `cut` and `seen` from the two labs before. Give dollars: the check shows them in millionths.

Once `cost` is right, will the line climb through all twelve turns? Decide, then run.

**In practice.** A model's price list can give different prices for input and output. When a chat sends earlier turns again, those turns can add to the cost of the next reply.

> **Try it.** Write `cost`: the dollars to send a conversation, cut into tokens and held to `INPUT_BUDGET`, and to be written a reply.

```python start cost.py id=talk1-cost-py
IN = 3  # dollars for a million tokens sent to the model
OUT = 15  # dollars for a million tokens it writes
# The most tokens that are sent: a window of 300, less the 200 kept for the reply.
# Of a longer conversation the oldest are left out.
INPUT_BUDGET = 100

# From "Tokens, not letters": a text cut into tokens, word by word.
TABLE = ['the', 'cat', 'sat', 'on', 'mat', 'un', 'be', 'li', 'ev', 'able', 'believ']


def cut(text):
    tokens = []
    for word in text.split():
        at = 0
        while at < len(word):
            best = word[at]
            for piece in TABLE:
                if word.startswith(piece, at) and len(piece) > len(best):
                    best = piece
            tokens.append(best)
            at += len(best)
    return tokens


# From "The window it reads through": the last `size` tokens.
def seen(tokens, size):
    return tokens[-size:]


# What one turn costs, in dollars. `talk` is a list of messages, all of which are sent as far as
# they fit in INPUT_BUDGET. `reply` is the text the model writes back, which is paid for whole.
# `' '.join(talk)` is the messages as one text.
def cost(talk, reply):
    return 0


# A chat of 12 turns: the same question of 9 tokens each time, and the same reply of 6.
ASKED = 'the cat sat on the unbelievable mat'
REPLIED = 'the cat sat on the mat'
talk = []
for turn in range(1, 13):  # from 1 up to 12: the 13 is where it stops
    talk.append(ASKED)
    dollars = round(cost(talk, REPLIED) * 1000000)
    talk.append(REPLIED)
    print('@line dollars-for-a-million-such-turns', turn, dollars)
    if turn in [1, 7, 12]:
        print('A million turns like turn', turn, 'cost', dollars, 'dollars.')
```
```python tests
check('two tokens in and two out', lambda: cost(['the cat'], 'the mat') * 1000000, 36.0)
check('a long word is paid for by its tokens', lambda: cost(['unbelievable'], '') * 1000000, 9.0)
check('every message of the conversation is sent', lambda: cost(['the cat', 'sat on', 'the mat'], '') * 1000000, 18.0)
check('a long word in the reply is paid for by its tokens too', lambda: cost([], 'unbelievable') * 1000000, 45.0)
check('no more than the budget is sent', lambda: cost(['the'] * 150, 'cat') * 1000000, 315.0)
check('the reply is paid for whole, where it is longer than the budget too', lambda: cost([], ' '.join(['cat'] * 150)) * 1000000, 2250.0)
check('nothing costs nothing', lambda: cost([], ''), 0.0)
```
```done
It climbs while the conversation fits and is flat once the budget is full: what is not sent is not paid for, and not read either. That is why what is sent again and again is worth keeping short.
```
```python answer
IN = 3
OUT = 15
INPUT_BUDGET = 100

TABLE = ['the', 'cat', 'sat', 'on', 'mat', 'un', 'be', 'li', 'ev', 'able', 'believ']


def cut(text):
    tokens = []
    for word in text.split():
        at = 0
        while at < len(word):
            best = word[at]
            for piece in TABLE:
                if word.startswith(piece, at) and len(piece) > len(best):
                    best = piece
            tokens.append(best)
            at += len(best)
    return tokens


def seen(tokens, size):
    return tokens[-size:]


def cost(talk, reply):
    sent = seen(cut(' '.join(talk)), INPUT_BUDGET)
    return (len(sent) * IN + len(cut(reply)) * OUT) / 1000000


ASKED = 'the cat sat on the unbelievable mat'
REPLIED = 'the cat sat on the mat'
talk = []
for turn in range(1, 13):
    talk.append(ASKED)
    dollars = round(cost(talk, REPLIED) * 1000000)
    talk.append(REPLIED)
    print('@line dollars-for-a-million-such-turns', turn, dollars)
    if turn in [1, 7, 12]:
        print('A million turns like turn', turn, 'cost', dollars, 'dollars.')
```

## Pay less for what was sent before
Most of what a turn sends was sent the turn before. Many services keep the start of a prompt they have just read, a **cache**, and charge far less for it when it comes again unchanged. Here such a token costs a tenth of `IN`.

But a cache only helps while the start stays the same. Once the budget is full and the oldest tokens are cut, every turn begins somewhere new.

Where will the line go once the cut begins? Decide, then run.

> **Further.** Write `cached_cost(talk, reply)`: as `cost`, but while nothing is cut, the tokens before the newest message cost a tenth of `IN`. `talk[-1]` is the last of a list, here the newest message.

```python start cached.py on
# As cost, but where the whole conversation fits, all but its newest message
# counts as read before, and costs a tenth of IN a token.
def cached_cost(talk, reply):
    return cost(talk, reply)


again = []
for turn in range(1, 13):
    again.append(ASKED)
    # Half a dollar goes up: `int` leaves out what is after the point, so 0.5 is added first.
    # `round` takes a half to the even number beside it, which may be the one below.
    dollars = int(cached_cost(again, REPLIED) * 1000000 + 0.5)
    print('@line dollars-with-a-cache', turn, dollars)
    again.append(REPLIED)
```
```python tests
check('the newest message at full price, the rest at a tenth', lambda: round(cached_cost(['the cat', 'the mat'], '') * 10000000), 66)
check('a first message has nothing before it', lambda: round(cached_cost(['the cat'], 'the mat') * 1000000), 36)
check('once the budget cuts, nothing is cached', lambda: round(cached_cost(['the'] * 150, '') * 1000000), 300)
check('the reply is paid in full', lambda: round(cached_cost(['the'], 'cat') * 1000000), 18)
check('100 messages of one token just fill the budget: nothing is cut, so 99 of them cost a tenth', lambda: round(cached_cost(['the'] * 100, '') * 10000000), 327)
```
```done
With a cache the early turns cost little, then the line jumps once the cut begins: each turn's prompt starts somewhere new, and nothing is the same as before. Keeping a conversation's opening fixed, as pinning does, keeps it cached as well as in sight. One thing is kinder here than in a real service: the model's own last reply counts as kept. A service wrote it and has not yet read it as a prompt, so it is charged in full the first time it comes back.
```
```python answer
IN = 3
OUT = 15
INPUT_BUDGET = 100

TABLE = ['the', 'cat', 'sat', 'on', 'mat', 'un', 'be', 'li', 'ev', 'able', 'believ']


def cut(text):
    tokens = []
    for word in text.split():
        at = 0
        while at < len(word):
            best = word[at]
            for piece in TABLE:
                if word.startswith(piece, at) and len(piece) > len(best):
                    best = piece
            tokens.append(best)
            at += len(best)
    return tokens


def seen(tokens, size):
    return tokens[-size:]


def cost(talk, reply):
    sent = seen(cut(' '.join(talk)), INPUT_BUDGET)
    return (len(sent) * IN + len(cut(reply)) * OUT) / 1000000


ASKED = 'the cat sat on the unbelievable mat'
REPLIED = 'the cat sat on the mat'
talk = []
for turn in range(1, 13):
    talk.append(ASKED)
    dollars = round(cost(talk, REPLIED) * 1000000)
    talk.append(REPLIED)
    print('@line dollars-for-a-million-such-turns', turn, dollars)
    if turn in [1, 7, 12]:
        print('A million turns like turn', turn, 'cost', dollars, 'dollars.')


def cached_cost(talk, reply):
    tokens = len(cut(' '.join(talk)))
    if tokens > INPUT_BUDGET or not talk:
        return cost(talk, reply)
    newest = len(cut(talk[-1]))
    before = tokens - newest
    return (before * IN / 10 + newest * IN + len(cut(reply)) * OUT) / 1000000


again = []
for turn in range(1, 13):
    again.append(ASKED)
    dollars = int(cached_cost(again, REPLIED) * 1000000 + 0.5)
    print('@line dollars-with-a-cache', turn, dollars)
    again.append(REPLIED)
```
```python answer newest-by-itself
IN = 3
OUT = 15
INPUT_BUDGET = 100

TABLE = ['the', 'cat', 'sat', 'on', 'mat', 'un', 'be', 'li', 'ev', 'able', 'believ']


def cut(text):
    tokens = []
    for word in text.split():
        at = 0
        while at < len(word):
            best = word[at]
            for piece in TABLE:
                if word.startswith(piece, at) and len(piece) > len(best):
                    best = piece
            tokens.append(best)
            at += len(best)
    return tokens


def seen(tokens, size):
    return tokens[-size:]


def cost(talk, reply):
    sent = seen(cut(' '.join(talk)), INPUT_BUDGET)
    return (len(sent) * IN + len(cut(reply)) * OUT) / 1000000


def cached_cost(talk, reply):
    sent = cut(' '.join(talk))
    if len(sent) > INPUT_BUDGET:
        return cost(talk, reply)
    newest = len(cut(talk[-1]))
    before = len(sent) - newest
    return (newest * IN + before * IN / 10 + len(cut(reply)) * OUT) / 1000000


ASKED = 'the cat sat on the unbelievable mat'
REPLIED = 'the cat sat on the mat'
again = []
for turn in range(1, 13):
    again.append(ASKED)
    dollars = int(cached_cost(again, REPLIED) * 1000000 + 0.5)
    print('@line dollars-with-a-cache', turn, dollars)
    again.append(REPLIED)
```

<!-- cell -->

What goes in is tokens, cut by a table; how much fits is the window; what it costs is tokens in and out. The next part looks at what comes out: how a model picks each token it writes.
