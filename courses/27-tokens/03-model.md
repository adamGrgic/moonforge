workspace: tokens | Tokenizers
project: tokens3 | 3 · What a model sees
joins: lm | Language models

# A word it cannot spell
## A number is only a name
This part trains on new texts, so the numbers mean new things: piece 259 was `cat` in part 2, and here it is `berry`.

A language model is never shown `strawberry`. It is shown the numbers of its pieces, here two of them. A number is only a name. Nothing in 259 says there is an `r` in it.

So a model cannot look at the letters of a word. What each piece spells it has to learn, from texts where somebody happened to spell it out. That can make counting letters harder.

```diagram
across
title: What a model is given of three words: numbers, each the name of a piece, and nothing in a number of its letters
straw[strawberry]:::0 --> s266(266: straw):::1
straw --> b259(259: berry):::2
blue[blueberry]:::0 --> b268(268: blue):::3
blue --> b259
rasp[raspberry]:::0 --> r(r, a, s, p: a byte each):::7
rasp --> b259
```

`count_letter` begins where a model stands: it looks among the pieces for the letter. How many `r` will it find in `strawberry`? Decide, then run.

**In practice.** This is one reason chat models have miscounted the letters in a word. Asked to spell the word out first, letter by letter, they often do better, since each letter then stands in a piece of its own.

> **Try it.** Make `count_letter` right: `decode` the row into its text, and count the letter there.

```python start spell.py id=tokens3-spell-py
SPACE = 32
# ' '.join(texts) is the texts as one, with a space between each two.
TRAINING = ' '.join([
    'a strawberry is a red berry.',
    'a blueberry is a blue berry.',
    'a blackberry is a black berry.',
    'straw is dry.',
])


# How often a letter is in a word, when all there is of the word is its row of pieces.
# decode(row) gives the text of a row.
def count_letter(row, letter):
    count = 0
    for piece in row:
        # ord(letter) is the number of the letter, which is its byte where it takes one.
        if piece == ord(letter):
            count += 1
    return count


# The tokenizer of parts 1 and 2, whole. There is nothing to change below here.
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


JOINS = learn(TRAINING, 16)


def encode(text):
    row = bytes_of(text)
    for k, (a, b) in enumerate(JOINS):
        row = join(row, a, b, 256 + k)
    return row


def decode(row):
    for k in reversed(range(len(JOINS))):
        out = []
        for piece in row:
            out += JOINS[k] if piece == 256 + k else [piece]
        row = out
    return bytes(row).decode('utf-8', errors='replace')


# The text of one piece.
def spell(piece):
    return decode([piece])


words = ['strawberry', 'blueberry', 'raspberry']
for word in words:
    row = encode(word)
    print(word, 'is', *row, 'which spell', '|'.join([spell(piece) for piece in row]))
    # word.count('r') is how often r is in a text.
    print('   r in the word:', word.count('r'), ' r counted:', count_letter(row, 'r'))
print('@bars pieces-in-each-word', [len(encode(word)) for word in words])
```
```python tests
check('three r in strawberry', lambda: count_letter(encode('strawberry'), 'r'), 3)
check('two in blueberry', lambda: count_letter(encode('blueberry'), 'r'), 2)
check('three in raspberry', lambda: count_letter(encode('raspberry'), 'r'), 3)
check('one b in strawberry', lambda: count_letter(encode('strawberry'), 'b'), 1)
check('no z in it', lambda: count_letter(encode('strawberry'), 'z'), 0)
check('three a in banana', lambda: count_letter(encode('banana'), 'a'), 3)
check('over several words', lambda: count_letter(encode('a red berry and a blue berry'), 'e'), 4)
check('a full stop is counted as a full stop', lambda: count_letter(encode('a red berry.'), '.'), 1)
check('a capital is another letter', lambda: count_letter(encode('A strawberry'), 'a'), 1)
check('one é in café, though it is two pieces', lambda: count_letter(encode('café'), 'é'), 1)
check('and no e in it', lambda: count_letter(encode('café'), 'e'), 0)
check('é is not à, though their first bytes are the same', lambda: count_letter(encode('éà'), 'é'), 1)
check('two faces, of four pieces each', lambda: count_letter(encode('a 🙂 and a 🙂'), '🙂'), 2)
check('one face is not another', lambda: count_letter(encode('a 🙂 and a 🙃'), '🙂'), 1)
```
```done
None, and there are three: it took the joins to see them. Put a sentence with `raspberry` in `TRAINING` three times and run it again: a word that comes often is cut into fewer pieces.
```
```python answer
SPACE = 32
TRAINING = ' '.join([
    'a strawberry is a red berry.',
    'a blueberry is a blue berry.',
    'a blackberry is a black berry.',
    'straw is dry.',
])


def count_letter(row, letter):
    return decode(row).count(letter)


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


JOINS = learn(TRAINING, 16)


def encode(text):
    row = bytes_of(text)
    for k, (a, b) in enumerate(JOINS):
        row = join(row, a, b, 256 + k)
    return row


def decode(row):
    for k in reversed(range(len(JOINS))):
        out = []
        for piece in row:
            out += JOINS[k] if piece == 256 + k else [piece]
        row = out
    return bytes(row).decode('utf-8', errors='replace')


def spell(piece):
    return decode([piece])
```

## Spell it out first
Chat models often count letters better when they first write the word out, letter by letter, with spaces between. Why that helps can be seen here.

This tokenizer never joins a pair that holds a space. So in `s t r a w`, no letter can be joined to another: each one is a piece of its own, a single byte. Then even the count that only looks at pieces, as the start of this lesson did, comes out right.

> **Then.** Write `spelled_out(word)`, the letters of a word with a space between each two, and see `count_spelled`, which looks only at pieces, come out right.

```python start spelled.py on
# The letters of a word with a space between each two: 'cat' becomes 'c a t'.
# list(word) is its letters, and ' '.join(letters) puts a space between them.
def spelled_out(word):
    return ''  # placeholder: replace this line


# How often a letter is in a word, looking only at the pieces of the word spelled out.
def count_spelled(word, letter):
    count = 0
    for piece in encode(spelled_out(word)):
        if piece == ord(letter):
            count += 1
    return count


for word in ['strawberry', 'blueberry', 'raspberry']:
    row = encode(spelled_out(word))
    print(spelled_out(word), ' is', len(row), 'pieces')
    print('   and r is counted', count_spelled(word, 'r'), 'times')
```
```python tests
check('cat', lambda: spelled_out('cat'), 'c a t')
check('one letter', lambda: spelled_out('a'), 'a')
check('every letter a piece of its own', lambda: len(encode(spelled_out('strawberry'))), 19)
check('three r in strawberry, by the pieces alone', lambda: count_spelled('strawberry', 'r'), 3)
check('two in blueberry', lambda: count_spelled('blueberry', 'r'), 2)
check('two b in blackberry', lambda: count_spelled('blackberry', 'b'), 2)
```
```done
Spelled out, no join can reach from one letter to the next, and the pieces are the letters. The model counts better because the word it counts has been cut otherwise.
```
```python answer
SPACE = 32
TRAINING = ' '.join([
    'a strawberry is a red berry.',
    'a blueberry is a blue berry.',
    'a blackberry is a black berry.',
    'straw is dry.',
])


def spelled_out(word):
    return ' '.join(word)


def count_spelled(word, letter):
    count = 0
    for piece in encode(spelled_out(word)):
        if piece == ord(letter):
            count += 1
    return count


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


JOINS = learn(TRAINING, 16)


def encode(text):
    row = bytes_of(text)
    for k, (a, b) in enumerate(JOINS):
        row = join(row, a, b, 256 + k)
    return row
```

# A number in pieces
## Digits joined as letters are
To a tokenizer a number is text, and digits are joined as letters are: those that often came together. In the training text `2000` came often, so it is one piece. `2001` never came, and is cut into `200` and `1`.

So the cuts fall anywhere. A person adds numbers by lining them up from the right: ones under ones, tens under tens. Here the pieces have different widths, which can make lining up digits harder. The piece `20` means twenty in `120` and two thousand in `2024`, and nothing in the piece says which.

![Five numbers lined up from the right, ones under ones, and the pieces they are cut into: 2000 is one piece, 2001 is 200 and 1, 2024 is 20, 2 and 4, 12000 is 1 and 2000, and 120 is 1 and 20](figures/numbers.svg)

How will `2010` be cut? It came once in the training text. Work it out from `2001` and `2024` above. Put your guess in `GUESS` (not checked), then run.

**In practice.** Some tokenizers cut every number into single digits, or into groups of up to three, so that the cuts at least fall the same way each time. How numbers are cut has been found to affect how well a model does sums.

> **Try it.** Write `cuts(number)`: `encode` the number and `spell` each piece, so that `cuts('2001')` is `['200', '1']`.

```python start number.py id=tokens3-number-py
SPACE = 32
TRAINING = ' '.join([
    'in 2000 the town had 2000 homes.',
    'by 2010 it had 12000 people.',
    'in 2020 a home cost 200000.',
    'in 2024 it cost 2000 more.',
])

# How you think 2010 is cut, as the texts of its pieces. Change it before you run.
GUESS = ['2010']


# A number, given as text, as the texts of its pieces. It begins as a person reads it: whole.
# encode(text) gives the row of pieces of a text, and spell(piece) the text of one piece.
def cuts(number):
    return [number]


# The tokenizer of parts 1 and 2, whole. There is nothing to change below here.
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


JOINS = learn(TRAINING, 12)


def encode(text):
    row = bytes_of(text)
    for k, (a, b) in enumerate(JOINS):
        row = join(row, a, b, 256 + k)
    return row


def decode(row):
    for k in reversed(range(len(JOINS))):
        out = []
        for piece in row:
            out += JOINS[k] if piece == 256 + k else [piece]
        row = out
    return bytes(row).decode('utf-8', errors='replace')


# The text of one piece.
def spell(piece):
    return decode([piece])


for number in ['2000', '2001', '2020', '2024', '120', '12000', '1999', '002001']:
    print(number, 'is read as', ' | '.join(cuts(number)))
print('2010: you said', ' | '.join(GUESS), 'and cuts gives', ' | '.join(cuts('2010')))
for year in range(1995, 2026):
    print('@line pieces-in-each-year', year, len(cuts(str(year))))  # str(2000) is the text '2000'
```
```python tests
def _pieces(text):
    return [decode([piece]) for piece in encode(text)]


_numbers = ['1999', '2001', '31337']
check('with the training text as it came, 2000 is one piece', lambda: cuts('2000'), ['2000'])
check('with the training text as it came, 2001 is 200 and 1', lambda: cuts('2001'), ['200', '1'])
check('with the training text as it came, 2024 is 20, 2 and 4', lambda: cuts('2024'), ['20', '2', '4'])
check('the same piece twice', lambda: cuts('2020'), _pieces('2020'))
check('digits that were never joined', lambda: cuts('1999'), _pieces('1999'))
check('zeros in front are kept', lambda: cuts('002001'), _pieces('002001'))
check('a long one', lambda: cuts('120002000'), _pieces('120002000'))
check('nothing of the number is lost', lambda: [''.join(cuts(one)) for one in _numbers], _numbers)
```
```done
`2010` is three pieces, and years side by side are one piece, two, three or four. For a long sum, a model does better with a calculator.
```
```python answer
SPACE = 32
TRAINING = ' '.join([
    'in 2000 the town had 2000 homes.',
    'by 2010 it had 12000 people.',
    'in 2020 a home cost 200000.',
    'in 2024 it cost 2000 more.',
])


def cuts(number):
    return [spell(piece) for piece in encode(number)]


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


JOINS = learn(TRAINING, 12)


def encode(text):
    row = bytes_of(text)
    for k, (a, b) in enumerate(JOINS):
        row = join(row, a, b, 256 + k)
    return row


def decode(row):
    for k in reversed(range(len(JOINS))):
        out = []
        for piece in row:
            out += JOINS[k] if piece == 256 + k else [piece]
        row = out
    return bytes(row).decode('utf-8', errors='replace')


def spell(piece):
    return decode([piece])
```

## Digits stay apart
One way out is a rule, as the space has one: never join a pair that holds a digit. The digits are the bytes from 48, which is `0`, to 57, which is `9`.

Then every number is cut into single digits, the same way each time, and the joins go to the words instead.

> **Then.** Write `count_no_digits(row)`: as `count_pairs`, and it leaves out a pair that holds a digit too. Then the tokenizer is learned with it.

```python start digits.py on
# As count_pairs, and a pair that holds a digit is left out too.
# <= is "at most", and 1 <= n <= 6 asks whether n is from 1 to 6.
def count_no_digits(row):
    return count_pairs(row)


# learn, with the way of counting pairs given: counted is a function, handed over by its name
# with no brackets after it, and run here as counted(row).
def learn_with(text, how_many, counted):
    row = bytes_of(text)
    joins = []
    for n in range(how_many):
        pair = commonest(counted(row))
        if pair is None:
            break
        row = join(row, pair[0], pair[1], 256 + n)
        joins.append(pair)
    return joins


APART = learn_with(TRAINING, 12, count_no_digits)


def pieces_of(text, joins):
    row = bytes_of(text)
    for k, (a, b) in enumerate(joins):
        row = join(row, a, b, 256 + k)
    return len(row)


for year in range(1995, 2026):
    print('@line pieces-in-each-year/joined', year, len(cuts(str(year))))
    print('@line pieces-in-each-year/digits-apart', year, pieces_of(str(year), APART))
```
```python tests
_years = ['1999', '2000', '2001', '2024']
check('a pair of letters is counted', lambda: count_no_digits([97, 98]), {(97, 98): 1})
check('a pair of digits is not', lambda: count_no_digits([50, 48, 48]), {})
check('nor a letter by a digit', lambda: count_no_digits([97, 57, 98]), {})
check('0 and 9 are digits', lambda: count_no_digits([48, 97, 57]), {})
check('a pair with a space is still left out', lambda: count_no_digits([97, 32, 98]), {})
check('signs are no digits', lambda: count_no_digits([47, 47, 58, 58]), {(47, 47): 1, (47, 58): 1, (58, 58): 1})
check('every year is four pieces', lambda: [pieces_of(one, learn_with(TRAINING, 12, count_no_digits)) for one in _years], [4, 4, 4, 4])
```
```done
Every year is four pieces now, and the line is flat. A model then sees the ones, tens and hundreds in the same places in every number of four digits.
```
```python answer
SPACE = 32
TRAINING = ' '.join([
    'in 2000 the town had 2000 homes.',
    'by 2010 it had 12000 people.',
    'in 2020 a home cost 200000.',
    'in 2024 it cost 2000 more.',
])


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


def is_digit(byte):
    return 48 <= byte <= 57


def count_no_digits(row):
    counts = {}
    for a, b in zip(row, row[1:]):
        if a == SPACE or b == SPACE or is_digit(a) or is_digit(b):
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


def learn_with(text, how_many, counted):
    row = bytes_of(text)
    joins = []
    for n in range(how_many):
        pair = commonest(counted(row))
        if pair is None:
            break
        row = join(row, pair[0], pair[1], 256 + n)
        joins.append(pair)
    return joins


def pieces_of(text, joins):
    row = bytes_of(text)
    for k, (a, b) in enumerate(joins):
        row = join(row, a, b, 256 + k)
    return len(row)
```

## What the rule costs
Keeping digits apart is not free. Each number is now as many pieces as it has digits, and the training text is full of numbers. But the twelve joins did not go away: they went to words.

So is the whole training text more pieces with the rule, or fewer? Say what you think in `MORE` first.

> **Then.** Write `text_cost(counted)`: how many pieces the training text is, after twelve joins learned with that way of counting. Say in `MORE` whether the rule makes it more.

```python start rulecost.py on
# True or False: whether the training text is more pieces with digits apart.
MORE = None


# How many pieces the training text is, after twelve joins learned with counted.
def text_cost(counted):
    return 0


print('bytes:', len(bytes_of(TRAINING)))
print('digits joined:', text_cost(count_pairs))
print('digits apart:', text_cost(count_no_digits))
```
```python tests
check('digits joined', lambda: text_cost(count_pairs), 80)
check('digits apart', lambda: text_cost(count_no_digits), 92)
check('with no pair counted, the bytes', lambda: text_cost(lambda row: {}), 116)
check('more or fewer', lambda: MORE, True)
check('MORE is True or False, and not 1 or 0', lambda: type(MORE) is bool)
```
```done
More: 92 pieces against 80. The words gained less than the numbers lost. Tokenizers that keep digits apart pay that, in the hope of better sums.
```
```python answer
SPACE = 32
TRAINING = ' '.join([
    'in 2000 the town had 2000 homes.',
    'by 2010 it had 12000 people.',
    'in 2020 a home cost 200000.',
    'in 2024 it cost 2000 more.',
])
MORE = True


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


def is_digit(byte):
    return 48 <= byte <= 57


def count_no_digits(row):
    counts = {}
    for a, b in zip(row, row[1:]):
        if a == SPACE or b == SPACE or is_digit(a) or is_digit(b):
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


def learn_with(text, how_many, counted):
    row = bytes_of(text)
    joins = []
    for n in range(how_many):
        pair = commonest(counted(row))
        if pair is None:
            break
        row = join(row, pair[0], pair[1], 256 + n)
        joins.append(pair)
    return joins


def text_cost(counted):
    row = bytes_of(TRAINING)
    for k, (a, b) in enumerate(learn_with(TRAINING, 12, counted)):
        row = join(row, a, b, 256 + k)
    return len(row)
```

# Spaces and capitals count
## Different bytes, different pieces
To a person `the`, `The` and `THE` are one word. To a tokenizer they are different bytes: `t` is 116 and `T` is 84. Different bytes make different pieces.

The training text has `the` many times in small letters, and that is one piece. `The` never came. A model has to learn each form apart, and that they mean the same.

A space is a byte too, and this tokenizer keeps each as a piece of its own. Some tokenizers put the space before a word into the word's piece: then ` the` and `the` share nothing.

`same_word` begins where a model stands: it compares the numbers. `the cat sat` is five pieces. How many is `The cat sat`? Decide, then run.

**In practice.** In many tokenizers a word and the same word after a space are different pieces, as are a word and its capitalised form. So `Hello` at the start of a text and ` Hello` in the middle are two different numbers to the model.

> **Try it.** Make `same_word` right: compare what the two rows decode to, in small letters and without the spaces at their ends.

```python start spaces.py id=tokens3-spaces-py
SPACE = 32
TRAINING = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'


# Whether two rows of pieces are the same word, whatever its capitals and the spaces around it.
# decode(row) gives the text of a row. text.strip() is the text without the spaces at its ends,
# and text.lower() is the text in small letters.
def same_word(one, other):
    return one == other


# The tokenizer of parts 1 and 2, whole. There is nothing to change below here.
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


JOINS = learn(TRAINING, 7)


def encode(text):
    row = bytes_of(text)
    for k, (a, b) in enumerate(JOINS):
        row = join(row, a, b, 256 + k)
    return row


def decode(row):
    for k in reversed(range(len(JOINS))):
        out = []
        for piece in row:
            out += JOINS[k] if piece == 256 + k else [piece]
        row = out
    return bytes(row).decode('utf-8', errors='replace')


# The text of one piece.
def spell(piece):
    return decode([piece])


texts = ['the cat sat', 'The cat sat', 'the  cat sat', 'THE CAT SAT']
for text in texts:
    row = encode(text)
    print(repr(text), 'is', len(row), 'pieces:', '|'.join([spell(piece) for piece in row]))
print('@bars pieces-in-each-text', [len(encode(text)) for text in texts])
for form in ['The', 'THE', ' the']:
    same = same_word(encode('the'), encode(form))
    print("'the' and", repr(form), 'are' if same else 'are not', 'the same word')
```
```python tests
def _same(one, other):
    return same_word(encode(one), encode(other))


check('a word is itself', lambda: _same('the', 'the'))
check('with a capital it is the same word', lambda: _same('the', 'The'))
check('and all in capitals', lambda: _same('cat', 'CAT'))
check('a space before it changes nothing', lambda: _same('the', ' the'))
check('nor one after it', lambda: _same('hat ', 'hat'))
check('nor two on each side, and a capital', lambda: _same('  The  ', 'the'))
check('another word is another word', lambda: _same('the', 'then'), False)
check('also one with as many pieces', lambda: _same('cat', 'sat'), False)
check('and the end of a word is not the word', lambda: _same('cat', 'at'), False)
check('a space in the middle is kept', lambda: _same('a cat', 'acat'), False)
check('a word it never learned', lambda: _same('Dog', 'dog'))
check('it answers True or False, and not 1 or 0', lambda: type(_same('the', 'the')) is bool and type(_same('the', 'then')) is bool)
```
```done
One capital made five pieces seven, and one more space made them six. These counts are this tokenizer's own: another cuts the same text otherwise.
```
```python answer
SPACE = 32
TRAINING = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'


def same_word(one, other):
    return decode(one).strip().lower() == decode(other).strip().lower()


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


JOINS = learn(TRAINING, 7)


def encode(text):
    row = bytes_of(text)
    for k, (a, b) in enumerate(JOINS):
        row = join(row, a, b, 256 + k)
    return row


def decode(row):
    for k in reversed(range(len(JOINS))):
        out = []
        for piece in row:
            out += JOINS[k] if piece == 256 + k else [piece]
        row = out
    return bytes(row).decode('utf-8', errors='replace')


def spell(piece):
    return decode([piece])
```

## What a capital costs
A capital costs pieces, but not always. Where the rest of the word is still a piece the tokenizer knows, only the capital stands alone.

```diagram
title: One word, four ways, and the numbers the model is given for each: nothing in them says they are the same word
w1["the"]:::0 --> n1(258):::1
w2["The"]:::0 --> n2(84, 104, 101):::2
w3[" the", with its space]:::0 --> n3(32, 258):::3
w4["THE"]:::0 --> n4(84, 72, 69):::2
```

The training text has nine words: `the`, `cat`, `sat`, `on`, `mat`, `ate`, `rat`, `then` and `hat`. The pieces it gave are still `at`, `th`, `the`, `cat`, `at.`, `sat` and `on`, and all else is single letters. For how many of them does a capital at the front cost nothing more? Write what you think in `FREE` first.

> **Then.** Write `forms(word)`: how many pieces the word is in small letters, with a capital and all in capitals. Say in `FREE` for how many of the nine a capital costs nothing more.

```python start capitals.py on
# For how many of the nine words a capital at the front costs nothing more.
FREE = None


# How many pieces a word is: in small letters, with a capital at the front, and all in capitals.
# word.upper() is the word in capitals, and word[0].upper() + word[1:] the word with one in front.
def forms(word):
    return [0, 0, 0]


WORDS = ['the', 'cat', 'sat', 'on', 'mat', 'ate', 'rat', 'then', 'hat']
for word in WORDS:
    print(word, *forms(word))
# With an if at its end, such a list has only the words for which that is so.
free = [word for word in WORDS if forms(word)[1] == forms(word)[0]]
print('a capital costs nothing more for', len(free), 'of them, and you said', FREE)
```
```python tests
_words = ['the', 'cat', 'sat', 'on', 'mat', 'ate', 'rat', 'then', 'hat']
# The three numbers may stand in round brackets or in square ones.
def _forms(word):
    three = forms(word)
    return list(three) if isinstance(three, tuple) else three


check('the', lambda: _forms('the'), [1, 3, 3])
check('then', lambda: _forms('then'), [2, 4, 4])
check('mat', lambda: _forms('mat'), [2, 2, 3])
check('on, where capitals are two pieces either way', lambda: _forms('on'), [1, 2, 2])
check('a word it never saw', lambda: _forms('dog'), [3, 3, 3])
check('a word of one letter: the capital is its first letter, and there is no second', lambda: _forms('a'), [1, 1, 1])
check('for how many a capital is free', lambda: FREE, len([word for word in _words if forms(word)[1] == forms(word)[0]]))
check('and that is three', lambda: FREE, 3)
```
```done
Three: `mat`, `rat` and `hat`, whose `at` is still a piece, so only the capital stands alone. For `the` a capital made one piece three. What is cheap is what was seen.
```
```python answer
SPACE = 32
TRAINING = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
FREE = 3


def forms(word):
    capital = word[0].upper() + word[1:]
    return [len(encode(one)) for one in [word, capital, word.upper()]]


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


JOINS = learn(TRAINING, 7)


def encode(text):
    row = bytes_of(text)
    for k, (a, b) in enumerate(JOINS):
        row = join(row, a, b, 256 + k)
    return row
```
```python answer in-round-brackets
SPACE = 32
TRAINING = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
FREE = 3


def forms(word):
    small = len(encode(word))
    front = len(encode(word[0].upper() + word[1:]))
    return small, front, len(encode(word.upper()))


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


JOINS = learn(TRAINING, 7)


def encode(text):
    row = bytes_of(text)
    for k, (a, b) in enumerate(JOINS):
        row = join(row, a, b, 256 + k)
    return row
```

# What a sentence costs
## Counting the cost
The last lab, and no program to finish. What it costs to use a model is counted in tokens, so it is worth knowing how many a text is before it is sent.

`word_costs(text)` gives, for each word of a text, the word and how many pieces it is: `[('the', 1), ('2001', 2)]`. A word is what stands between spaces. Where two spaces stand in a row, or one at an end, there is no word.

Everything in this part bears on it. A word the tokenizer saw often is cheap. A rare word, a capital or a number that never came costs more.

Which word of `The strawberry cost 2001 in Raspberry town` will take the most pieces? Decide, then run.

**In practice.** A model reads only so many tokens. Costly words fill that room sooner.

> **Try it.** Write `word_costs(text)`, with the tokenizer given and nothing else.

```python start costs.py id=tokens3-costs-py
SPACE = 32
TRAINING = ' '.join([
    'the strawberry cost 2000 in 2020.',
    'the blueberry cost 2000 too.',
    'in 2024 the strawberry cost 2000 more than the blueberry.',
])
SENTENCE = 'The strawberry cost 2001 in Raspberry town'


# For each word of a text, the word and how many pieces it is: [('the', 1), ('2001', 2)].
# text.split(' ') cuts a text at each space, and gives a list of what stands between them.
def word_costs(text):
    return []


# The tokenizer of parts 1 and 2, whole. There is nothing to change below here.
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


JOINS = learn(TRAINING, 21)


def encode(text):
    row = bytes_of(text)
    for k, (a, b) in enumerate(JOINS):
        row = join(row, a, b, 256 + k)
    return row


def decode(row):
    for k in reversed(range(len(JOINS))):
        out = []
        for piece in row:
            out += JOINS[k] if piece == 256 + k else [piece]
        row = out
    return bytes(row).decode('utf-8', errors='replace')


# The text of one piece.
def spell(piece):
    return decode([piece])


costs = word_costs(SENTENCE)
for word, pieces in costs:
    print(word, 'is', pieces, 'piece' if pieces == 1 else 'pieces')
print(repr(SENTENCE), 'is', len(encode(SENTENCE)), 'pieces, its spaces counted')
if costs:
    print('@bars pieces-in-each-word', [pieces for word, pieces in costs])
```
```python tests
# A word and its pieces may stand in round brackets or in square ones.
def _costs(text):
    costs = word_costs(text)
    if not isinstance(costs, list):
        return costs
    return [tuple(one) if isinstance(one, list) else one for one in costs]


def _each(words):
    return [(word, len(encode(word))) for word in words]


_whole = [('The', 3), ('strawberry', 1), ('cost', 1), ('2001', 2), ('in', 1), ('Raspberry', 5), ('town', 4)]
check('one word and its pieces', lambda: _costs('strawberry'), _each(['strawberry']))
check('each word of a text, in its order', lambda: _costs('the cost in 2020'), _each(['the', 'cost', 'in', '2020']))
check('a capital is counted as it stands', lambda: _costs('The the THE'), _each(['The', 'the', 'THE']))
check('a number is a word', lambda: _costs('2000 2001 31337'), _each(['2000', '2001', '31337']))
check('a full stop belongs to the word it stands by', lambda: _costs('in 2020.'), _each(['in', '2020.']))
check('a word that comes twice is given twice', lambda: _costs('the cost the cost'), _each(['the', 'cost', 'the', 'cost']))
check('a word it never saw, by its pieces and not its letters', lambda: _costs('café'), [('café', 5)])
check('two spaces in a row have no word between them', lambda: _costs('the  berry'), _each(['the', 'berry']))
check('nor has a space at either end', lambda: _costs(' the 2001  '), _each(['the', '2001']))
check('a text of spaces alone has no words', lambda: _costs('   '), [])
check('nor has an empty text', lambda: _costs(''), [])
check('with the training text as it came, the sentence', lambda: _costs('The strawberry cost 2001 in Raspberry town'), _whole)
```
```done
`Raspberry`: rare, and with a capital. Each family of models has its own tokenizer, with a few pieces put in by hand, which are not made of joins, such as one that says the text has ended. Count with the tokenizer of the model you use.
```
```python answer
SPACE = 32
TRAINING = ' '.join([
    'the strawberry cost 2000 in 2020.',
    'the blueberry cost 2000 too.',
    'in 2024 the strawberry cost 2000 more than the blueberry.',
])


def word_costs(text):
    return [(word, len(encode(word))) for word in text.split(' ') if word != '']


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


JOINS = learn(TRAINING, 21)


def encode(text):
    row = bytes_of(text)
    for k, (a, b) in enumerate(JOINS):
        row = join(row, a, b, 256 + k)
    return row


def decode(row):
    for k in reversed(range(len(JOINS))):
        out = []
        for piece in row:
            out += JOINS[k] if piece == 256 + k else [piece]
        row = out
    return bytes(row).decode('utf-8', errors='replace')


def spell(piece):
    return decode([piece])
```

## Fit it in the room
A model reads only so many pieces, and what is sent to it has to fit. Cut a text to fit, and cut it between words, so that none is sent in half.

What each word of the sentence costs, as the step before counted it:

| Word | Pieces |
|---|---:|
| The | 3 |
| strawberry | 1 |
| cost | 1 |
| 2001 | 2 |
| in | 1 |
| Raspberry | 5 |
| town | 4 |

Here the room is counted in pieces, spaces and all. The words are put back with one space between each two.

With room for 17 pieces, where will `The strawberry cost 2001 in Raspberry town` be cut? Decide, then run.

> **Then.** Write `fit_in(text, room)`: the longest beginning of whole words, one space between each two, whose pieces fit in `room`.

```python start room.py on
SENTENCE = 'The strawberry cost 2001 in Raspberry town'


# The longest beginning of whole words, one space between each two, that fits in room pieces.
def fit_in(text, room):
    return ''  # placeholder: replace this line


for room in [2, 3, 9, 10, 17, 18, 30]:
    fitted = fit_in(SENTENCE, room)
    print('room for', room, ' ', repr(fitted), 'is', len(encode(fitted)), 'pieces')
```
```python tests
_sentence = 'The strawberry cost 2001 in Raspberry town'
check('no room for the first word', lambda: fit_in(_sentence, 2), '')
check('just the first', lambda: fit_in(_sentence, 3), 'The')
check('room for a space is no room for a word', lambda: fit_in(_sentence, 4), 'The')
check('a word is never cut', lambda: fit_in(_sentence, 9), 'The strawberry cost')
check('17 pieces', lambda: fit_in(_sentence, 17), 'The strawberry cost 2001 in')
check('and 18', lambda: fit_in(_sentence, 18), 'The strawberry cost 2001 in Raspberry')
check('room enough for all of it', lambda: fit_in(_sentence, 30), _sentence)
check('one space between words, however many there were', lambda: fit_in('the  cost', 3), 'the cost')
check('an empty text', lambda: fit_in('', 5), '')
check('it always fits', lambda: all(len(encode(fit_in(_sentence, room))) <= room for room in [3, 5, 8, 11, 20]))
```
```done
At 17 it stops after `in`: `Raspberry` alone is 5 pieces and its space one more. Some programs that send long texts to a model cut them so, or sum the start up, and count with the model's own tokenizer.
```
```python answer
SPACE = 32
TRAINING = ' '.join([
    'the strawberry cost 2000 in 2020.',
    'the blueberry cost 2000 too.',
    'in 2024 the strawberry cost 2000 more than the blueberry.',
])


def fit_in(text, room):
    words = [word for word in text.split(' ') if word != '']
    fitted = ''
    for n in range(1, len(words) + 1):
        more = ' '.join(words[:n])
        if len(encode(more)) > room:
            break
        fitted = more
    return fitted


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


JOINS = learn(TRAINING, 21)


def encode(text):
    row = bytes_of(text)
    for k, (a, b) in enumerate(JOINS):
        row = join(row, a, b, 256 + k)
    return row
```
