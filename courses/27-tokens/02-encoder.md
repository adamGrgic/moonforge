workspace: tokens | Tokenizers
project: tokens2 | 2 · A small encoder
joins: lm | Language models

# Learn the joins
## Round after round
One join made the row shorter. Do it again, on the new row.

A joined piece counts like any other. Once `th` is piece 257, the pair `(257, 101)` is `th` and `e`. Where that is the commonest, it becomes piece 258, `the`. So pieces grow.

Each round is the same: count the pairs, take the commonest, join it into the next free number, and write the join down. Of equally common pairs, the first is taken. Join number 0 makes piece 256.

```diagram
title: Training: round after round on the row, each join written down in its order
row[The row: its bytes at first]:::0 --> count(Count the pairs):::1
count --> any{Is a pair left?}:::2
any -- yes --> join(Join the commonest into the next free number):::3
join --> keep(Write the join down):::4
keep -- the new row --> count
any -- no, or enough joins --> done[The list of joins: the tokenizer]:::5
```

The list of joins, in order, is all that is kept: the tokenizer. Making it is **training**, on a training text, by the **byte pair encoding** of Pieces of words.

Will any piece hold a full stop? Decide, then run.

**In practice.** A tokenizer is trained once, before the model, and then kept fixed. The model learns a row of numbers for each piece, so the two belong together: a model is used with the tokenizer it was trained with.

> **Try it.** Fill in the loop of `learn`: join the pair along the row, and keep it in `joins`.

```python start learn.py id=tokens2-learn-py
TRAINING = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
SPACE = 32


# The joins learned from a text, in their order. Join number n makes piece 256 + n.
def learn(text, how_many):
    row = bytes_of(text)
    joins = []
    for n in range(how_many):  # the numbers from 0 up to how_many, and not how_many itself
        pair = commonest(count_pairs(row))
        if pair is None:  # asks whether there is nothing
            break  # leaves the loop
        # Join the pair into piece 256 + n. join gives a new row: keep it in row.
        # Then keep the pair in joins. Its two numbers are pair[0] and pair[1].
    return joins


# What the first part built, as it was. There is nothing to change below here.
def bytes_of(text):
    return list(text.encode('utf-8'))


def count_pairs(row):
    counts = {}
    for a, b in zip(row, row[1:]):
        if a == SPACE or b == SPACE:
            continue
        pair = (a, b)
        counts[pair] = counts.get(pair, 0) + 1
    return counts


def commonest(counts):
    return max(counts, key=counts.get, default=None)


def join(row, a, b, new):
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and row[i] == a and row[i + 1] == b:
            out.append(new)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out


# Bytes as the text they are.
def text_of(row):
    return bytes(row).decode('utf-8', errors='replace')


joins = learn(TRAINING, 7)
# What each piece spells, as bytes: to show the pieces. This makes a table with a name for each
# number below 256, and + puts one list after another.
spelt = {byte: [byte] for byte in range(256)}
row = bytes_of(TRAINING)
print('@line pieces-in-the-row 0', len(row))
# enumerate gives each join with its place in the list: n is the place, and a and b its numbers.
for n, (a, b) in enumerate(joins):
    new = 256 + n
    spelt[new] = spelt[a] + spelt[b]
    row = join(row, a, b, new)
    print(new, 'is', a, 'and', b, 'which spell', text_of(spelt[new]))
    print('@line pieces-in-the-row', n + 1, len(row))
# '|'.join(texts) is the texts as one, with | between them. It is Python's own, and no join of ours.
print(len(row), 'pieces:', '|'.join([text_of(spelt[piece]) for piece in row]))
```
```python tests
# A join may be kept in round brackets or in square ones.
def _pairs(joins):
    if not isinstance(joins, list):
        return joins
    return [tuple(one) if isinstance(one, list) else one for one in joins]


_text = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
_seven = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]
check('one round keeps the commonest pair', lambda: _pairs(learn('aaab', 1)), [(97, 97)])
check('as many joins as were asked for', lambda: len(learn('abababab', 1)), 1)
check('a piece that was joined is joined again', lambda: _pairs(learn('abababab', 2)), [(97, 98), (256, 256)])
check('each join makes the next free number', lambda: _pairs(learn('abab cdcd abab', 3)), [(97, 98), (256, 256), (99, 100)])
check('it stops where no pair is left', lambda: _pairs(learn('ab', 5)), [(97, 98)])
check('the seven joins of the text', lambda: _pairs(learn(_text, 7)), _seven)
```
```done
Seven joins, and 73 bytes are 40 pieces. One of them is `at.`, full stop and all: a piece need not be a word. A real tokenizer does much the same on a great deal of text, and learns tens of thousands of joins.
```
```python answer
SPACE = 32


def learn(text, how_many):
    row = bytes_of(text)
    joins = []
    for n in range(how_many):
        pair = commonest(count_pairs(row))
        if pair is None:
            break
        row = join(row, pair[0], pair[1], 256 + n)
        joins.append(pair)
    return joins


def bytes_of(text):
    return list(text.encode('utf-8'))


def count_pairs(row):
    counts = {}
    for a, b in zip(row, row[1:]):
        if a == SPACE or b == SPACE:
            continue
        pair = (a, b)
        counts[pair] = counts.get(pair, 0) + 1
    return counts


def commonest(counts):
    return max(counts, key=counts.get, default=None)


def join(row, a, b, new):
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and row[i] == a and row[i + 1] == b:
            out.append(new)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out
```

## When to stop
Each join makes the row shorter, until no pair is left. Ask `learn` for a hundred joins, and it may give fewer: then there are no more to try. A longer text may have more than a hundred.

The line shows how long the row is after each number of joins. How short can this text get? And why does it stop there? Decide, then run.

> **Then.** Write `enough_joins(text, most)`: the fewest joins that bring the row to at most `most` pieces, or `None` where no number of joins will.

```python start enough.py on
# The row of a text after the joins it learned, done in their order.
def row_after(text, joins):
    row = bytes_of(text)
    for n, (a, b) in enumerate(joins):
        row = join(row, a, b, 256 + n)
    return row


# The fewest joins that bring the row to most pieces or fewer, or None where none do.
def enough_joins(text, most):
    return 0


TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
for n in range(21):
    print('@line pieces-after-n-joins', n, len(row_after(TEXT, learn(TEXT, n))))
for most in [64, 40, 35, 30]:
    print('at most', most, 'pieces takes', enough_joins(TEXT, most), 'joins')
```
```python tests
_text = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
check('short enough already', lambda: enough_joins(_text, 73), 0)
check('one join', lambda: enough_joins(_text, 64), 1)
check('forty pieces', lambda: enough_joins(_text, 40), 7)
check('as short as it gets', lambda: enough_joins(_text, 35), 12)
check('shorter than that, never', lambda: enough_joins(_text, 30), None)
check('a small one', lambda: enough_joins('abab', 2), 1)
check('two words of two letters', lambda: enough_joins('ab cd', 2), None)
# Two long words, with no letter twice in either: a join for each letter after the first.
_long = ''.join([chr(one) for one in range(33, 127)]) + ' zyxwvutsrqponmlkjihgfedcba'
check('a text that has more than a hundred joins', lambda: enough_joins(_long, 3), 118)
```
```done
Seven joins for 40 pieces, twelve for 35, and then no pair is left: every word is one piece, with a space between. A tokenizer learns no more joins than its text holds.
```
```python answer
SPACE = 32


def learn(text, how_many):
    row = bytes_of(text)
    joins = []
    for n in range(how_many):
        pair = commonest(count_pairs(row))
        if pair is None:
            break
        row = join(row, pair[0], pair[1], 256 + n)
        joins.append(pair)
    return joins


def bytes_of(text):
    return list(text.encode('utf-8'))


def count_pairs(row):
    counts = {}
    for a, b in zip(row, row[1:]):
        if a == SPACE or b == SPACE:
            continue
        pair = (a, b)
        counts[pair] = counts.get(pair, 0) + 1
    return counts


def commonest(counts):
    return max(counts, key=counts.get, default=None)


def join(row, a, b, new):
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and row[i] == a and row[i + 1] == b:
            out.append(new)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out


def row_after(text, joins):
    row = bytes_of(text)
    for n, (a, b) in enumerate(joins):
        row = join(row, a, b, 256 + n)
    return row


def enough_joins(text, most):
    # Each join makes the row at least one shorter, so there are never more joins than bytes.
    joins = learn(text, len(bytes_of(text)))
    for n in range(len(joins) + 1):
        if len(row_after(text, joins[:n])) <= most:
            return n
    return None
```

# Text into pieces
## Encoding
Training is done once. After it the tokenizer is only its list of joins, and with the list any text can be cut into pieces, also one it never saw.

To **encode** a text, take its bytes and do every join of the list on them, in the order the joins were learned. The order matters: piece 258 is made from piece 257, so 257 has to be there first.

```diagram
title: The seven joins of the last lesson as a tree: each piece is the two under it, and a piece may be made of pieces
t1[t]:::0 --> p257(257: th):::1
h[h]:::0 --> p257
p257 --> p258(258: the):::2
e[e]:::0 --> p258
a[a]:::0 --> p256(256: at):::1
t2[t]:::0 --> p256
c[c]:::0 --> p259(259: cat):::2
p256 --> p259
p256 --> p260(260: at.):::2
stop[full stop]:::0 --> p260
s[s]:::0 --> p261(261: sat):::2
p256 --> p261
o[o]:::0 --> p262(262: on):::1
n[n]:::0 --> p262
```

A word that was joined often in training takes few pieces. A word that never came stays in small ones, down to single bytes. No text is ever refused, because every text has bytes.

Which will be more pieces when you are done, `that cat` or `a dog`? Decide, then run.

**In practice.** Because every text has bytes, a byte-level tokenizer never meets a word it cannot handle. Older tokenizers had a single piece that stood for any word they did not know, and what the word was got lost.

> **Try it.** Write `encode`: do every join on the row, the first one first, where join number `k` makes piece `256 + k`.

```python start encode.py id=tokens2-encode-py
# What the last lab learned: seven joins, in their order. Join number k makes piece 256 + k.
JOINS = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]


# A text as its row of pieces.
def encode(text, joins):
    row = bytes_of(text)
    # Do every join on the row, the first one first.
    # enumerate, as in the last lab, gives each join with its place in the list.
    # In Talking to a model you took the longest piece that fits at each place. That is another
    # way to cut, and can give other pieces: here the order of the joins alone decides.
    return row


# What was built before, as it was. There is nothing to change below here.
def bytes_of(text):
    return list(text.encode('utf-8'))


def join(row, a, b, new):
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and row[i] == a and row[i + 1] == b:
            out.append(new)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out


# What each piece spells, to show it: names[256] is 'at'.
def names_of(joins):
    spelt = {byte: [byte] for byte in range(256)}
    for k, (a, b) in enumerate(joins):
        spelt[256 + k] = spelt[a] + spelt[b]
    # items gives each name in a table with what is kept under it.
    return {piece: bytes(row).decode('utf-8', errors='replace') for piece, row in spelt.items()}


names = names_of(JOINS)
for text in ['the cat sat on the mat.', 'that cat', 'a dog']:
    row = encode(text, JOINS)
    print(text)
    print('  ', *row)
    print('  ', '|'.join([names[piece] for piece in row]))
    print('  ', len(bytes_of(text)), 'bytes,', len(row), 'pieces')
    print('@bars bytes-and-pieces', [len(bytes_of(text)), len(row)])
```
```python tests
_seven = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]
_whole = [258, 32, 259, 32, 261, 32, 262, 32, 258, 32, 109, 260]
check('with no joins, the bytes', lambda: encode('hi', []), [104, 105])
check('spaces at the ends are bytes too, and are kept', lambda: encode(' hi ', []), [32, 104, 105, 32])
check('and so are two spaces in a row', lambda: encode('at  at', _seven), [256, 32, 32, 256])
check('one join, wherever it fits', lambda: encode('abab', [(97, 98)]), [256, 256])
check('each join makes its own piece', lambda: encode('abab cd', [(97, 98), (99, 100)]), [256, 256, 32, 257])
check('a join of a piece that was joined', lambda: encode('abc', [(97, 98), (256, 99)]), [257])
check('where two joins want the same letter, the one learned first has it', lambda: encode('abc', [(98, 99), (97, 98)]), [97, 256])
check('words of the training text are a piece each', lambda: encode('the cat', _seven), [258, 32, 259])
check('a word it never saw stays in bytes', lambda: encode('dog', _seven), [100, 111, 103])
check('a late join, where the ones before it found nothing', lambda: encode('on', _seven), [262])
check('a whole sentence', lambda: encode('the cat sat on the mat.', _seven), _whole)
```
```done
`that cat` is four pieces and `a dog` is five, though it is shorter: what a tokenizer saw often is cheap.
```
```python answer
def encode(text, joins):
    row = bytes_of(text)
    for k, (a, b) in enumerate(joins):
        row = join(row, a, b, 256 + k)
    return row


def bytes_of(text):
    return list(text.encode('utf-8'))


def join(row, a, b, new):
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and row[i] == a and row[i + 1] == b:
            out.append(new)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out
```

## The lowest join first
There is another way to encode. Look along the row for the pair whose join came earliest in the list: that is the lowest join. Join it everywhere. Then look again, until no pair in the row is one of the joins.

The plain way goes through every join, also the thousands that find nothing in a short text. This one looks only at the pairs that are there.

Will the two ways always give the same pieces? Decide, then run.

> **Then.** Write `encode_by_rank(text, joins)`, the lowest join first, and see whether it agrees with `encode`.

```python start rank.py on
JOINS = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]


# A text as its row of pieces: again and again, the pair in the row whose join came first.
# rank[(97, 116)] is the place of that join in the list. For a pair that is no join,
# rank[pair] stops Python with a KeyError, and rank.get(pair) is None. None cannot be compared
# with a number by <, so ask first whether it is None.
def encode_by_rank(text, joins):
    rank = {(a, b): k for k, (a, b) in enumerate(joins)}
    row = bytes_of(text)
    return row


TEXTS = ['the cat sat on the mat.', 'that cat', 'a dog', 'then the rat sat on that hat.']
for text in TEXTS:
    one = encode(text, JOINS)
    other = encode_by_rank(text, JOINS)
    # x if question else y is x where the answer is yes, and y where it is no.
    same = 'agree' if one == other else 'differ'
    print(text)
    print('   ', *one, ' and ', *other, same)
```
```python tests
_seven = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]
_texts = ['the cat sat on the mat.', 'that cat', 'a dog', '  at  at ', 'on', 'then the rat sat on that hat.', '']
check('with no joins, the bytes', lambda: encode_by_rank('hi', []), [104, 105])
check('a join of a piece that was joined', lambda: encode_by_rank('abc abab', [(97, 98), (256, 99)]), [257, 32, 256, 256])
check('three alike', lambda: encode_by_rank('aaa', [(97, 97)]), [256, 97])
check('the earliest join first, wherever it stands', lambda: encode_by_rank('bcab', [(97, 98), (98, 99)]), [257, 256])
check('also where another join stands before it in the row, and wants its letter', lambda: encode_by_rank('abc', [(98, 99), (97, 98)]), [97, 256])
check('it agrees with encode', lambda: [encode_by_rank(one, _seven) for one in _texts], [encode(one, _seven) for one in _texts])
```
```done
Always the same. The piece a join makes is used only by joins that come after it. Real tokenizers encode much this way: their list holds tens of thousands of joins, and one word meets only a few.
```
```python answer
JOINS = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]


def encode(text, joins):
    row = bytes_of(text)
    for k, (a, b) in enumerate(joins):
        row = join(row, a, b, 256 + k)
    return row


def encode_by_rank(text, joins):
    rank = {(a, b): k for k, (a, b) in enumerate(joins)}
    row = bytes_of(text)
    while True:
        there = [rank[pair] for pair in zip(row, row[1:]) if pair in rank]
        if not there:
            return row
        best = min(there)
        a, b = joins[best]
        row = join(row, a, b, 256 + best)


def bytes_of(text):
    return list(text.encode('utf-8'))


def join(row, a, b, new):
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and row[i] == a and row[i + 1] == b:
            out.append(new)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out
```

# Pieces back into text
## Decoding
A model answers in pieces too, and its numbers have to be made text. To **decode** is to go the way back.

Every join was written down, so each can be undone. Piece 256 is 97 and then 116: put the two back. Undo the last join first, because its halves may be pieces of an earlier join. When all are undone only bytes are left, and bytes are text.

Encode and then decode, and the text is back byte for byte. That holds for any text you can type: two spaces in a row, or `café` and `🙂`, which training never met.

A piece alone need not be a letter. What will each piece of `é` print alone? Decide, then run.

**In practice.** A model writes one piece at a time, and a piece may end in the middle of a letter, such as half of `é`. A program that shows an answer as it is written holds such bytes back until the letter is whole.

> **Try it.** Finish `unjoin`: where a piece is `256 + k`, put `a` and `b` into `out`, and otherwise the piece itself.

```python start decode.py id=tokens2-decode-py
# The seven joins that were learned, in their order. Join number k makes piece 256 + k.
JOINS = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]


# The row with every join undone, the last one first: only bytes are left.
def unjoin(row, joins):
    for k in reversed(range(len(joins))):  # the places in the list, from the last to the first
        a, b = joins[k]
        out = []
        for piece in row:
            # Where the piece is 256 + k, put a and b into out. Where it is not, the piece itself.
            pass  # does nothing, and holds the place of your lines: put them here instead
        row = out
    return row


# Pieces back into text. bytes takes numbers from 0 to 255 alone: where a piece is left that
# was not undone, Python stops with a ValueError.
def decode(row, joins):
    return bytes(unjoin(row, joins)).decode('utf-8', errors='replace')


# What was built before, as it was. There is nothing to change below here.
def bytes_of(text):
    return list(text.encode('utf-8'))


def join(row, a, b, new):
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and row[i] == a and row[i + 1] == b:
            out.append(new)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out


def encode(text, joins):
    row = bytes_of(text)
    for k, (a, b) in enumerate(joins):
        row = join(row, a, b, 256 + k)
    return row


for text in ['the cat  sat on the mat.', 'a café 🙂']:
    row = encode(text, JOINS)
    back = decode(row, JOINS)
    alone = [decode([piece], JOINS) for piece in row]
    print(repr(text))
    print('  ', *row)
    print('  ', repr(back), 'is the text again' if back == text else 'is not the text')
    print('  ', 'each piece alone:', alone)
```
```python tests
_seven = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]


def _back(text):
    return decode(encode(text, _seven), _seven)


check('a join is undone', lambda: unjoin([256], [(97, 98)]), [97, 98])
check('a before b', lambda: unjoin([256], [(98, 97)]), [98, 97])
check('bytes stay where they are', lambda: unjoin([104, 256, 105], [(97, 98)]), [104, 97, 98, 105])
check('every time the piece comes', lambda: unjoin([256, 257, 256], [(97, 98), (99, 100)]), [97, 98, 99, 100, 97, 98])
check('and the joins inside a join', lambda: unjoin([257, 257], [(97, 98), (256, 99)]), [97, 98, 99, 97, 98, 99])
check('a join in a join in a join', lambda: unjoin([258], [(97, 98), (256, 99), (257, 100)]), [97, 98, 99, 100])
_given = [256, 104]
check('the row it was given stays as it was', lambda: (unjoin(_given, [(97, 98)]), _given)[1], [256, 104])
check('pieces are text again', lambda: decode([258, 32, 259], _seven), 'the cat')
check('a sentence comes back', lambda: _back('then the rat sat on that hat.'), 'then the rat sat on that hat.')
check('with spaces in a row, and at both ends', lambda: _back('  the  cat   sat  '), '  the  cat   sat  ')
check('with an accent', lambda: _back('a café'), 'a café')
check('with a face the training text never had', lambda: _back('the cat 🙂 sat'), 'the cat 🙂 sat')
check('with signs', lambda: _back('cat? hat! (mat) "rat", 3.5%'), 'cat? hat! (mat) "rat", 3.5%')
check('in other writing', lambda: _back('猫 кот γάτα قطة'), '猫 кот γάτα قطة')
check('with a new line and a tab', lambda: _back('the cat\n\tsat'), 'the cat\n\tsat')
check('with the mark that some files begin with', lambda: _back('\ufeffcat'), '\ufeffcat')
check('an empty text is empty again', lambda: _back(''), '')
```
```done
`é` is two bytes, and each alone prints a sign that says "no letter here". Three functions make a tokenizer: learn, encode, decode. After two more steps you write all three.
```
```python answer
def unjoin(row, joins):
    for k in reversed(range(len(joins))):
        a, b = joins[k]
        out = []
        for piece in row:
            if piece == 256 + k:
                out += [a, b]
            else:
                out.append(piece)
        row = out
    return row


def decode(row, joins):
    return bytes(unjoin(row, joins)).decode('utf-8', errors='replace')


def bytes_of(text):
    return list(text.encode('utf-8'))


def join(row, a, b, new):
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and row[i] == a and row[i + 1] == b:
            out.append(new)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out


def encode(text, joins):
    row = bytes_of(text)
    for k, (a, b) in enumerate(joins):
        row = join(row, a, b, 256 + k)
    return row
```

## Undone in the wrong order
Here `unjoin` is written by somebody who went through the joins from the first to the last. It looks as good as yours.

Before you run it, work out what it gives for the one piece `[258]`. Piece 258 is 257 and then 101. What becomes of the 257?

> **Then.** Write in `GUESS` what this `unjoin` gives for `[258]`, then mend it.

```python start order.py
JOINS = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]

# What you think unjoin gives for [258], as it is written here.
GUESS = None


def unjoin(row, joins):
    for k in range(len(joins)):
        a, b = joins[k]
        out = []
        for piece in row:
            if piece == 256 + k:
                out += [a, b]  # puts the two at the end of out
            else:
                out.append(piece)
        row = out
    return row


print('[258] comes back as', *unjoin([258], JOINS), 'and you said', GUESS)
print('[258, 32, 259] comes back as', *unjoin([258, 32, 259], JOINS))
```
```python tests
_seven = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]
_row = [258, 32, 259, 32, 261, 32, 262, 32, 258, 32, 109, 260]
# The guess may stand in round brackets or in square ones.
check('what it gave before it was mended', lambda: list(GUESS) if isinstance(GUESS, tuple) else GUESS, [257, 101])
check('the', lambda: unjoin([258], _seven), [116, 104, 101])
check('cat, whose join holds an earlier one', lambda: unjoin([259], _seven), [99, 97, 116])
check('a sentence', lambda: unjoin(_row, _seven), list('the cat sat on the mat.'.encode('utf-8')))
check('only bytes are left', lambda: all(one < 256 for one in unjoin([262, 261, 260], _seven)))
check('a join in a join in a join', lambda: unjoin([258], [(97, 98), (256, 99), (257, 100)]), [97, 98, 99, 100])
```
```done
`[257, 101]`: 258 was undone, and the turn of 257 had already gone by. A byte of 257 is no byte at all. The last join is undone first, because only the joins before it can be inside it.
```
```python answer
JOINS = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]
GUESS = [257, 101]


def unjoin(row, joins):
    for k in reversed(range(len(joins))):
        a, b = joins[k]
        out = []
        for piece in row:
            if piece == 256 + k:
                out += [a, b]
            else:
                out.append(piece)
        row = out
    return row
```
```python answer in-round-brackets
JOINS = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]
GUESS = (257, 101)


def unjoin(row, joins):
    for k in reversed(range(len(joins))):
        a, b = joins[k]
        out = []
        for piece in row:
            if piece == 256 + k:
                out += [a, b]
            else:
                out.append(piece)
        row = out
    return row
```

## As it is written
A model's pieces come one at a time, and a program shows each as it comes. Here it decodes each piece alone. Run it: the accent and the face come out as signs that say "no letter here".

Instead keep the bytes that do not yet make a whole letter, and show them once the rest has come. Each piece then shows what it finished, which may be nothing.

```sim
// Pieces arriving one at a time, and what can be shown: bytes that do not yet make a whole letter are held back.
// Watch the accent and the face: their first bytes wait, held, until the last of them comes, and then the letter shows whole.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'hold back', kind: 'flag', default: true, says: 'Hold back the bytes of a letter that is not yet whole' }],
        measures: [{ name: 'pieces come' }, { name: 'bytes held' }],
      },
      init: (params) => ({
        hold: params['hold back'],
        pieces: [[116, 104, 101], [32], [99], [97], [102], [195], [169], [32], [240], [159], [153], [130], [33]],
        come: 0,
        held: [],
        shown: '',
      }),
      step(state) {
        if (state.come >= state.pieces.length) return state;
        const length = (first) => (first < 128 ? 1 : first < 192 ? 0 : first < 224 ? 2 : first < 240 ? 3 : 4);
        const whole = (bytes) => {
          const n = length(bytes[0]);
          if (n === 1) return String.fromCharCode(bytes[0]);
          let code = bytes[0] & (0xff >> (n + 1));
          for (let at = 1; at < n; at += 1) code = code * 64 + (bytes[at] & 63);
          return String.fromCodePoint(code);
        };
        let held = [...state.held, ...state.pieces[state.come]];
        let shown = state.shown;
        if (!state.hold) {
          shown += held.map((one) => (one < 128 ? String.fromCharCode(one) : '\uFFFD')).join('');
          held = [];
        } else {
          while (held.length && held.length >= length(held[0])) {
            const n = Math.max(1, length(held[0]));
            shown += whole(held.slice(0, n));
            held = held.slice(n);
          }
        }
        return { ...state, come: state.come + 1, held, shown };
      },
      measures: (state) => ({ 'pieces come': state.come, 'bytes held': state.held.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the pieces stand in two rows, so that each number has its own place.
        const across = view.width < 400 ? Math.ceil(state.pieces.length / 2) : state.pieces.length;
        const down = across < state.pieces.length ? 56 : 0;
        const size = Math.min(44, (view.width - 40) / across);
        const place = (at) => [20 + (at % across) * size, 36 + Math.floor(at / across) * down];
        c.font = '13px sans-serif';
        c.fillStyle = view.look.dim;
        c.fillText('the pieces, as they come', 20, 26);
        state.pieces.forEach((piece, at) => {
          c.fillStyle = at < state.come ? view.look.inks[0] : view.look.faint;
          c.globalAlpha = at < state.come ? 0.7 : 0.25;
          const [x, y] = place(at);
          c.fillRect(x + 1, y, size - 2, 50);
        });
        c.globalAlpha = 1;
        c.fillStyle = view.look.ink;
        // A piece's bytes stand under each other.
        state.pieces.forEach((piece, at) => piece.forEach((byte, row) => c.fillText(String(byte), place(at)[0] + 2, place(at)[1] + 14 + row * 15)));
        c.fillStyle = view.look.dim;
        c.fillText(`held back: ${state.held.length ? state.held.join(' ') : 'nothing'}`, 20, 110 + down);
        c.font = '30px sans-serif';
        c.fillStyle = view.look.ink;
        // On a narrow phone a sign for each byte is too long for one line: it goes in two, parted at the second space.
        if (view.width < 332 && !state.hold) {
          const [first, second, ...rest] = state.shown.split(' ');
          [`${first} ${second ?? ''}`, rest.join(' ')].forEach((line, at) => c.fillText(line, 20, 149 + down + 31 * at));
        } else c.fillText(state.shown || ' ', 20, 170 + down);
        c.font = '13px sans-serif';
        c.fillStyle = view.look.dim;
        c.fillText('what is shown', 20, 200 + down);
      },
      says: (state) => `${state.come} pieces have come, and "${state.shown}" is shown.`,
    },
  },
  { title: 'As it is written', steps: 13, rate: 1, charts: ['bytes held'] },
);
```

> **Then.** Mend `shown(row)`: for each piece, the text it lets be shown, holding back any letter that is not yet whole.

```python start stream.py on
import codecs  # a part of Python's own library, for reading and writing text as bytes


# What is shown as each piece comes: one text for each piece, '' where nothing is whole yet.
# decoder = codecs.getincrementaldecoder('utf-8')(errors='replace') makes a decoder that
# remembers. The first brackets choose the kind, and the second make one of it. Make one for the
# whole row, before its first piece: a new one remembers nothing.
# decoder.decode(bytes) keeps a half letter back until the rest comes. Hand it bytes(numbers):
# given a list, Python stops with a TypeError.
# decode and encode below take one thing alone in this step, and use JOINS by themselves.
def shown(row):
    return [decode([piece]) for piece in row]


def decode(row):
    return bytes(unjoin(row, JOINS)).decode('utf-8', errors='replace')


def join(row, a, b, new):
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and row[i] == a and row[i + 1] == b:
            out.append(new)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out


def encode(text):
    row = list(text.encode('utf-8'))
    for k, (a, b) in enumerate(JOINS):
        row = join(row, a, b, 256 + k)
    return row


row = encode('the café 🙂')
print(*row)
print(shown(row))
print('all of it:', ''.join(shown(row)))
```
```python tests
_text = 'the café 🙂'
check('plain letters come at once', lambda: shown(encode('the cat')), ['the', ' ', 'cat'])
check('é waits for its second byte', lambda: shown(encode('é')), ['', 'é'])
check('a face waits for all four', lambda: shown(encode('🙂!')), ['', '', '', '🙂', '!'])
check('nothing is ever shown that is no letter', lambda: all('\ufffd' not in one for one in shown(encode(_text))))
check('together they are the text', lambda: ''.join(shown(encode(_text))), _text)
check('one text for each piece', lambda: len(shown(encode(_text))), len(encode(_text)))
check('nothing comes, nothing is shown', lambda: shown([]), [])
```
```done
Each piece shows what it finished, and the half letters wait. Chat programs do just this, or they would print broken signs wherever a letter is split between two pieces.
```
```python answer
import codecs

JOINS = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]


def unjoin(row, joins):
    for k in reversed(range(len(joins))):
        a, b = joins[k]
        out = []
        for piece in row:
            if piece == 256 + k:
                out += [a, b]
            else:
                out.append(piece)
        row = out
    return row


def shown(row):
    decoder = codecs.getincrementaldecoder('utf-8')(errors='replace')
    return [decoder.decode(bytes(unjoin([piece], JOINS))) for piece in row]


def join(row, a, b, new):
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and row[i] == a and row[i + 1] == b:
            out.append(new)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out


def encode(text):
    row = list(text.encode('utf-8'))
    for k, (a, b) in enumerate(JOINS):
        row = join(row, a, b, 256 + k)
    return row
```

# The whole tokenizer
## Your own tokenizer
No program to finish here either. You write the tokenizer whole, as three functions. Part 1's functions are given, and `text_of`, which makes text of bytes.

`learn(text, how_many)` gives the joins learned from a text, in their order, and stops early where no pair is left. `encode(text, joins)` gives the row of pieces of a text. `decode(row, joins)` gives the text of a row. Join number `k` makes piece `256 + k`.

```diagram
across
title: A tokenizer is its list of joins: learned once from a training text, then used both ways on any text
train[Training text]:::0 --> learn(learn):::1
learn --> joins[The joins, in order]:::2
text[Any text]:::0 --> enc(encode):::3
joins --> enc
enc --> pieces[Its pieces]:::4
pieces --> dec(decode):::3
joins --> dec
dec --> back[The text again, byte for byte]:::0
```

It has to hold for any text you can type: encode it, decode that, and it is back byte for byte, spaces in a row, accents, faces and all.

The program trains two tokenizers on two texts, and cuts one sentence with each. Will both make as many pieces? Decide, then run.

**In practice.** Tokenizers trained mostly on English text cut other languages into more pieces. The same sentence can then cost more, and fill a model's room sooner, in one language than in another.

> **Try it.** Write `learn`, `encode` and `decode`, so that every text comes back from the two as it was.

```python start whole.py id=tokens2-whole-py
SPACE = 32
CATS = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
DOGS = 'a dog dug in the bog. the dog and a frog sat on a log in the fog.'
SENTENCE = 'the dog sat on the mat.'


# The joins learned from a text, in their order, how_many at most. A join is the two pieces
# it joined, (a, b), and join number n makes piece 256 + n.
def learn(text, how_many):
    return []


# A text as its row of pieces.
def encode(text, joins):
    return []


# A row of pieces as its text. The row it is given stays as it was.
def decode(row, joins):
    return ''


# Bytes as the text they are. bytes takes numbers from 0 to 255 alone: where a piece is left
# that was not undone, Python stops with a ValueError.
def text_of(row):
    return bytes(row).decode('utf-8', errors='replace')


# What the first part built, as it was. There is nothing to change below here.
def bytes_of(text):
    return list(text.encode('utf-8'))


def count_pairs(row):
    counts = {}
    for a, b in zip(row, row[1:]):
        if a == SPACE or b == SPACE:
            continue
        pair = (a, b)
        counts[pair] = counts.get(pair, 0) + 1
    return counts


# The commonest pair as its two numbers, or None where there is no pair.
def commonest(counts):
    return max(counts, key=counts.get, default=None)


def join(row, a, b, new):
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and row[i] == a and row[i + 1] == b:
            out.append(new)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out


lengths = []
for training in [CATS, DOGS]:
    joins = learn(training, 7)
    row = encode(SENTENCE, joins)
    lengths.append(len(row))
    print('trained on:', training)
    print('  ', repr(SENTENCE), 'is', len(row), 'pieces:', *row)
    print('  ', 'and back:', repr(decode(row, joins)))
print('@bars pieces-with-each-tokenizer', lengths)
```
```python tests
_cats = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
_seven = [(97, 116), (116, 104), (257, 101), (99, 256), (256, 46), (115, 256), (111, 110)]
_whole = [258, 32, 259, 32, 261, 32, 262, 32, 258, 32, 109, 260]


# A join may be kept in round brackets or in square ones.
def _pairs(joins):
    if not isinstance(joins, list):
        return joins
    return [tuple(one) if isinstance(one, list) else one for one in joins]


def _back(text, joins=_seven):
    return decode(encode(text, joins), joins)


check('learn: the commonest pair first', lambda: _pairs(learn('aaab', 1)), [(97, 97)])
check('learn: as many joins as were asked for', lambda: len(learn('abababab', 1)), 1)
check('learn: a piece that was joined is joined again', lambda: _pairs(learn('abababab', 2)), [(97, 98), (256, 256)])
check('learn: each join makes the next free number', lambda: _pairs(learn('abab cdcd abab', 3)), [(97, 98), (256, 256), (99, 100)])
check('learn: it stops where no pair is left', lambda: _pairs(learn('ab', 5)), [(97, 98)])
check('learn: also where pieces are left, with spaces between', lambda: _pairs(learn('ab cd', 5)), [(97, 98), (99, 100)])
check('learn: asked for none, it gives none', lambda: learn('abab', 0), [])
check('learn: the seven joins of the cats', lambda: _pairs(learn(_cats, 7)), _seven)
check('encode: with no joins, the bytes, spaces and all', lambda: encode(' hi  ', []), [32, 104, 105, 32, 32])
check('encode: every join, in its order', lambda: encode('abc abab', [(97, 98), (256, 99)]), [257, 32, 256, 256])
check('encode: where two joins want the same letter, the one learned first has it', lambda: encode('abc', [(98, 99), (97, 98)]), [97, 256])
check('encode: a late join, where the ones before it found nothing', lambda: encode('on', _seven), [262])
check('encode: a whole sentence', lambda: encode('the cat sat on the mat.', _seven), _whole)
check('decode: a join is undone, and the joins inside it', lambda: decode([257, 32, 256], [(97, 98), (256, 99)]), 'abc ab')
check('decode: a join in a join in a join', lambda: decode([258], [(97, 98), (256, 99), (257, 100)]), 'abcd')
check('decode: every time a piece comes', lambda: decode([256, 257, 256], [(97, 98), (99, 100)]), 'abcdab')
_given = [258, 32, 259]
check('decode: the row it was given stays as it was', lambda: (decode(_given, _seven), _given)[1], [258, 32, 259])
check('and back: a sentence', lambda: _back('then the rat sat on that hat.'), 'then the rat sat on that hat.')
check('and back: spaces in a row, and at both ends', lambda: _back('  the  cat   sat  '), '  the  cat   sat  ')
check('and back: an accent, and a face it never saw', lambda: _back('a café 🙂'), 'a café 🙂')
check('and back: other writing', lambda: _back('猫 кот γάτα قطة'), '猫 кот γάτα قطة')
check('and back: the mark that some files begin with', lambda: _back('\ufeffcat'), '\ufeffcat')
check('and back: an empty text', lambda: _back(''), '')
check('and back, with joins it learned itself', lambda: _back('the fat cat sat', learn(_cats, 12)), 'the fat cat sat')
```
```done
14 pieces with one and 17 with the other. Each family of models has its own tokenizer, so count tokens with the one of the model you mean to use.
```
```python answer
SPACE = 32


def learn(text, how_many):
    row = bytes_of(text)
    joins = []
    for n in range(how_many):
        pair = commonest(count_pairs(row))
        if pair is None:
            break
        row = join(row, pair[0], pair[1], 256 + n)
        joins.append(pair)
    return joins


def encode(text, joins):
    row = bytes_of(text)
    for k, (a, b) in enumerate(joins):
        row = join(row, a, b, 256 + k)
    return row


def decode(row, joins):
    for k in reversed(range(len(joins))):
        a, b = joins[k]
        out = []
        for piece in row:
            if piece == 256 + k:
                out += [a, b]
            else:
                out.append(piece)
        row = out
    return text_of(row)


def text_of(row):
    return bytes(row).decode('utf-8', errors='replace')


def bytes_of(text):
    return list(text.encode('utf-8'))


def count_pairs(row):
    counts = {}
    for a, b in zip(row, row[1:]):
        if a == SPACE or b == SPACE:
            continue
        pair = (a, b)
        counts[pair] = counts.get(pair, 0) + 1
    return counts


def commonest(counts):
    return max(counts, key=counts.get, default=None)


def join(row, a, b, new):
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and row[i] == a and row[i + 1] == b:
            out.append(new)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out
```

## What other languages cost
Your tokenizer was trained on English alone. Here it cuts the same short sentence in four languages, and counts the pieces for each letter.

Which will cost the most pieces for each letter? Write its name in `MOST` before you run it.

> **Then.** Write `per_letter(text, joins)`, the pieces of a text for each of its letters, with spaces and signs counted as letters, and say in `MOST` which language costs the most.

```python start languages.py on
# 'English', 'Spanish', 'German' or 'Russian': which costs the most pieces for each letter.
MOST = None
CATS = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'


# len(text) is how many letters a text has. / divides, and stops Python where that is by 0,
# as it would be for an empty text: none is given here.
def per_letter(text, joins):
    return 0


SAID = {
    'English': 'the cat sat on the mat.',
    'Spanish': 'el gato se sentó en la alfombra.',
    'German': 'die Katze saß auf der Matte.',
    'Russian': 'кот сидел на коврике.',
}
joins = learn(CATS, 7)
for name, text in SAID.items():
    pieces = len(encode(text, joins))
    each = f'{per_letter(text, joins):.2f}'  # the number with two places after the point
    print(name, ' ', pieces, 'pieces,', each, 'for each letter')
# values is what the table keeps, without the names.
print('@bars pieces-for-each-letter', [per_letter(text, joins) for text in SAID.values()])
```
```python tests
_cats = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
_joins = learn(_cats, 7)
check('with no joins, a plain letter is one piece', lambda: per_letter('abc', []), 1.0)
check('and é is two', lambda: per_letter('é', []), 2.0)
check('English, which it was trained on', lambda: per_letter('the cat sat on the mat.', _joins), 12 / 23)
check('Spanish', lambda: per_letter('el gato se sentó en la alfombra.', _joins), 1.0)
check('Russian', lambda: per_letter('кот сидел на коврике.', _joins), 38 / 21)
check('which costs the most', lambda: MOST, 'Russian')
```
```done
English half a piece for each letter, Spanish one, Russian nearly two: its letters are two bytes, and no join was learned for them. A tokenizer is cheapest for the writing it was trained on.
```
```python answer
SPACE = 32
CATS = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
MOST = 'Russian'


def per_letter(text, joins):
    return len(encode(text, joins)) / len(text)


def learn(text, how_many):
    row = bytes_of(text)
    joins = []
    for n in range(how_many):
        pair = commonest(count_pairs(row))
        if pair is None:
            break
        row = join(row, pair[0], pair[1], 256 + n)
        joins.append(pair)
    return joins


def encode(text, joins):
    row = bytes_of(text)
    for k, (a, b) in enumerate(joins):
        row = join(row, a, b, 256 + k)
    return row


def bytes_of(text):
    return list(text.encode('utf-8'))


def count_pairs(row):
    counts = {}
    for a, b in zip(row, row[1:]):
        if a == SPACE or b == SPACE:
            continue
        pair = (a, b)
        counts[pair] = counts.get(pair, 0) + 1
    return counts


def commonest(counts):
    return max(counts, key=counts.get, default=None)


def join(row, a, b, new):
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and row[i] == a and row[i + 1] == b:
            out.append(new)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out
```
