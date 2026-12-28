workspace: tokens | Tokenizers
project: tokens1 | 1 · Bytes first
joins: lm | Language models

# Text as bytes
## UTF-8
A language model is a program that writes text. It never sees a letter: text reaches it as numbers. This course builds what makes those numbers, a **tokenizer**. What it hands a model is part of why models stumble on spelling and sums.

It begins with **bytes**: whole numbers from 0 to 255. A computer keeps every text as a row of them. The usual rule for which bytes stand for which letter is **UTF-8**.

A plain letter takes one byte: `a` is 97, a space 32. There are far more letters than 256, so the others take two or more. Some signs are several put together, such as the flag of France.

![Four letters as UTF-8: a is one byte, é two, € three and the smiling face four; the first byte of each says how many, and each byte after it is from 128 to 191](figures/utf8.svg)

The text below is 17 letters, spaces and signs. How many bytes? Decide, then run.

**In practice.** UTF-8 is the most widely used text encoding on the web. Many tokenizers start from its bytes, so that any text at all, in any script, can be turned into numbers.

> **Try it.** Write `bytes_in(letter)`, how many bytes one letter takes: `bytes_of` gives the bytes of any text.

```python start bytes.py id=tokens1-bytes-py
# How to read this, if Python is new to you:
#   = gives a name to something. Text stands in quotes.
#   def makes a piece of program with a name. What it is given stands in the brackets,
#   and return hands back what it made. The lines that belong to it are set in.
#   for letter in TEXT goes through a text, one letter at a time, or through a list.
#   if does the lines set in under it only where what it asks is so. > is "more than".
#   print writes out what it is given. What follows # on a line is for you to read.
TEXT = 'The café is open.'


# The bytes of a text in UTF-8, as a list of numbers. Every text in Python can encode itself.
def bytes_of(text):
    return list(text.encode('utf-8'))


# How many bytes one letter takes.
def bytes_in(letter):
    return 1


# len says how long something is: how many letters a text has, or how many numbers a list.
# (A few signs are several put together: Python counts each of those by itself.)
print(TEXT)
print(*bytes_of(TEXT))  # the star hands over the numbers one by one, not as a list in brackets
print(len(TEXT), 'letters, spaces and signs in', len(bytes_of(TEXT)), 'bytes')

counted = 0
for letter in TEXT:
    counted += bytes_in(letter)  # += adds to what is there
    if bytes_in(letter) > 1:
        print(letter, 'takes', bytes_in(letter))
print('bytes_in counts', counted, 'bytes')
# [... for letter in TEXT] is a list with one value for each letter.
print('@bars bytes-in-each-letter', [bytes_in(letter) for letter in TEXT])
```
```python tests
check('a plain letter takes one byte', lambda: bytes_in('a'), 1)
check('and so does a space', lambda: bytes_in(' '), 1)
check('é takes two', lambda: bytes_in('é'), 2)
check('ß takes two as well', lambda: bytes_in('ß'), 2)
check('and so does я', lambda: bytes_in('я'), 2)
check('ह takes three', lambda: bytes_in('ह'), 3)
check('€ takes three', lambda: bytes_in('€'), 3)
check('a smiling face takes four', lambda: bytes_in('🙂'), 4)
```
```done
18 bytes for 17: `é` took two. Put `€` and `🙂` in the text, and they take three bytes and four.
```
```python answer
TEXT = 'The café is open.'


def bytes_of(text):
    return list(text.encode('utf-8'))


def bytes_in(letter):
    return len(bytes_of(letter))
```

## The first byte says how many
Look at the bytes of the letters that take more than one. `é` is 195 169, `€` is 226 130 172, and the smiling face 240 159 153 130.

The first byte says how long the letter is. Below 128 it is one byte, from 192 two, from 224 three, and from 240 four. Every byte after the first is from 128 to 191, and begins no letter.

So a program can read UTF-8 from left to right, and always knows where the next letter begins.

> **Then.** Write `length_from(first)`: how many bytes a letter takes, read from its first byte alone, and 0 for a byte that begins no letter.

```python start first.py on
# How many bytes a letter takes, read from its first byte. 0 for a byte that begins none.
# < asks whether a number is below another.
def length_from(first):
    return 1


# first, *rest = ... takes the first byte apart, and keeps the others in the list rest.
for letter in ['a', 'é', 'я', '€', 'ह', '🙂']:
    first, *rest = bytes_of(letter)
    print(letter, first, *rest, ' the first says', length_from(first))
    print('   and the rest say', *[length_from(one) for one in rest])
```
```python tests
def _lengths(row):
    return [length_from(one) for one in row]


_letters = ['a', 'é', 'я', '€', 'ह', '🙂']
check('a plain letter', lambda: _lengths([97, 32, 127]), [1, 1, 1])
check('two bytes', lambda: _lengths([195, 208, 223]), [2, 2, 2])
check('from 192 on, and 192 is one of them', lambda: _lengths([192]), [2])
check('three', lambda: _lengths([224, 226, 239]), [3, 3, 3])
check('four', lambda: _lengths([240, 244]), [4, 4])
check('a byte that comes after the first begins nothing', lambda: _lengths([128, 169, 191]), [0, 0, 0])
check('every letter, by its first byte', lambda: _lengths([bytes_of(one)[0] for one in _letters]), [bytes_in(one) for one in _letters])
```
```done
One byte says it all. That is why a program can begin reading anywhere: it skips the bytes from 128 to 191 until it finds a letter's first.
```
```python answer
TEXT = 'The café is open.'


def bytes_of(text):
    return list(text.encode('utf-8'))


def bytes_in(letter):
    return len(bytes_of(letter))


def length_from(first):
    if first < 128:
        return 1
    if first < 192:
        return 0
    if first < 224:
        return 2
    if first < 240:
        return 3
    return 4
```

## Cut in the middle
A program that sends text in blocks of so many bytes may cut a letter in two. Cut `café` after 4 bytes, and the `é` is half there. Made text again, or **decoded**, the half shows a sign that says "no letter here".

So cut where a letter begins: take the longest beginning of at most so many bytes that ends with a whole letter. The rest goes in the next block.

What will 5 bytes of `a 🙂 b` be? Decide, then run.

> **Then.** Write `cut_at(row, most)`: the bytes of the longest beginning, at most `most` long, that cuts no letter in two.

```python start cut.py on
# The longest beginning of a row of bytes, at most `most` of them, that cuts no letter in two.
# row[:n] is the first n bytes, and row[at] the byte at place at, counted from 0.
# while does the lines set in under it again and again, as long as what it asks is so.
# Past the end there is no row[at], and Python stops with an IndexError. So ask for
# at < len(row) first: after `and`, the second question is asked only where the first is so.
def cut_at(row, most):
    return row[:most]


# range(1, 8) is the numbers from 1 to 7: the 8 is where it stops.
for most in range(1, 8):
    cut = cut_at(bytes_of('a 🙂 b'), most)
    # Bytes as the text they are. errors='replace' puts the sign that says "no letter here"
    # where they are none; without it Python stops there. repr is the text in its quotes.
    text = bytes(cut).decode('utf-8', errors='replace')
    print(most, 'bytes at most:', repr(text))
```
```python tests
check('plain letters are cut anywhere', lambda: cut_at(bytes_of('abc'), 2), [97, 98])
check('never through é', lambda: cut_at(bytes_of('café'), 4), [99, 97, 102])
check('but after it', lambda: cut_at(bytes_of('café'), 5), [99, 97, 102, 195, 169])
check('nor through a face', lambda: cut_at(bytes_of('a 🙂 b'), 5), [97, 32])
check('the face whole', lambda: cut_at(bytes_of('a 🙂 b'), 6), [97, 32, 240, 159, 153, 130])
check('too little room for the first letter', lambda: cut_at(bytes_of('🙂'), 3), [])
check('more room than there is', lambda: cut_at(bytes_of('hi'), 10), [104, 105])
_given = bytes_of('é')
check('the bytes it was given stay as they were', lambda: (cut_at(_given, 1), _given)[1], [195, 169])
```
```done
A whole letter or none of it, and the first byte of each says where to stop. A program that shows a model's answer as it comes does the same with the bytes of its pieces.
```
```python answer
def bytes_of(text):
    return list(text.encode('utf-8'))


def length_from(first):
    if first < 128:
        return 1
    if first < 192:
        return 0
    if first < 224:
        return 2
    if first < 240:
        return 3
    return 4


def cut_at(row, most):
    at = 0
    while at < len(row) and at + length_from(row[at]) <= most:
        at += length_from(row[at])
    return row[:at]
```

# Count the pairs
## Pairs of neighbours
In Pieces of words you joined letters: here you join bytes. The longer their row, the more work for a model. To shorten it, look for what comes again and again.

Take two bytes that stand side by side: a **pair**. In `the` the pairs are `th` and `he`: each byte with the one after it.

A pair that comes often is worth a number of its own: the next lab gives it one. In English, `th` is everywhere.

The program names each pair by its two bytes in brackets: `(116, 104)` is `th`. It leaves out a pair with a space in it, so that no pair spans two words. That is this tokenizer's choice, and others choose otherwise.

Which pair will come most often here? Decide, then run.

**In practice.** Many tokenizers first split text into words, numbers and spaces, much as this one keeps pairs from spanning a space. Only pairs within one part are then counted.

> **Try it.** Finish `count_pairs`: add one to `counts[pair]` for each pair that comes.

```python start pairs.py id=tokens1-pairs-py
TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
SPACE = 32


def bytes_of(text):
    return list(text.encode('utf-8'))


# How often each pair of neighbours comes: {(116, 104): 7, ...}
def count_pairs(row):
    # An empty table, a dict. counts[name] is what the table keeps under a name.
    counts = {}
    # row[1:] is the row without its first number. zip goes along both side by side, so b is
    # always the number after a. It ends where the shorter one does.
    for a, b in zip(row, row[1:]):
        # A pair with a space in it is left out: continue goes on to the next pair.
        # == asks whether two things are the same.
        if a == SPACE or b == SPACE:
            continue
        pair = (a, b)  # the two numbers as one thing, a tuple, which can be a name in a table
        # A list, [a, b], cannot: Python stops with a TypeError. And (1, 2) is never the same
        # as [1, 2], so compare a pair with a pair.
        # Add one to counts[pair]. The first time, nothing is there yet, and asking for
        # counts[pair] then stops Python with a KeyError:
        # counts.get(pair, 0) is what is there, or 0 where nothing is.
    return counts


# A pair as the two letters it stands for.
def letters_of(pair):
    return bytes(pair).decode('utf-8', errors='replace')


counts = count_pairs(bytes_of(TEXT))
# The pairs, the commonest first: sorted by what counts.get says of each, and reverse=True puts
# the most in front. Pairs that come equally often stay in the order they came in.
pairs = sorted(counts, key=counts.get, reverse=True)
top = pairs[:7]
print(len(pairs), 'different pairs, and the commonest of them:')
for pair in top:
    print(letters_of(pair), ' ', pair, ' ', counts[pair], 'times')
if top:  # a list with nothing in it counts as no
    print('@bars the-commonest-pairs', [counts[pair] for pair in top])
```
```python tests
_text = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
check('each pair is counted', lambda: count_pairs([1, 2, 3]), {(1, 2): 1, (2, 3): 1})
check('one that comes again is counted again', lambda: count_pairs([1, 2, 1, 2, 1]), {(1, 2): 2, (2, 1): 2})
check('three alike are two pairs', lambda: count_pairs([7, 7, 7]), {(7, 7): 2})
check('a pair with a space in it is left out', lambda: count_pairs([1, 32, 2, 3]), {(2, 3): 1})
check('one byte has no pair', lambda: count_pairs([5]), {})
check('th comes 7 times in the text', lambda: count_pairs(bytes_of(_text)).get((116, 104)), 7)
check('and at comes 9 times', lambda: count_pairs(bytes_of(_text)).get((97, 116)), 9)
```
```done
`at` comes 9 times, more than `th` or any other pair. It is the first to get a number of its own.
```
```python answer
TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
SPACE = 32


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
```

## What the space rule keeps out
The rule that leaves out a pair with a space is a choice. What would the commonest pairs be without it?

With the rule, as the step before counted them, the commonest pairs of the text are:

| Pair | Times |
|---|---:|
| at | 9 |
| th | 7 |
| he | 7 |
| ca | 3 |
| t. | 3 |
| sa | 2 |
| on | 2 |

Count them all, spaces too. Before you run it, read the text again, and say in `SPANNING` how many of the seven commonest pairs will hold a space. The seventh place is a tie: of pairs that come equally often, the one that comes first in the text has it.

> **Then.** Write `count_all(row)`, which counts every pair, and say in `SPANNING` how many of the seven commonest hold a space.

```python start spanning.py on
# How many of the seven commonest pairs hold a space, once spaces are counted too.
# None is Python's word for nothing: put your number in its place.
SPANNING = None


# The same as count_pairs, without leaving out the pairs with a space in them.
def count_all(row):
    counts = {}
    return counts


def letters_of(pair):
    return bytes(pair).decode('utf-8', errors='replace')


every = count_all(bytes_of(TEXT))
top = sorted(every, key=every.get, reverse=True)[:7]
for pair in top:
    print(repr(letters_of(pair)), ' ', every[pair], 'times')
print('you said', SPANNING, 'of them hold a space')
```
```python tests
_text = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
check('each pair is counted', lambda: count_all([1, 2, 3]), {(1, 2): 1, (2, 3): 1})
check('a pair with a space is counted too', lambda: count_all([1, 32, 2]), {(1, 32): 1, (32, 2): 1})
check('and two spaces', lambda: count_all([32, 32]), {(32, 32): 1})
check('e and a space, 7 times', lambda: count_all(bytes_of(_text)).get((101, 32)), 7)
check('at, as before', lambda: count_all(bytes_of(_text)).get((97, 116)), 9)
check('how many of the seven hold a space', lambda: SPANNING, 4)
```
```done
Four of the seven. Counted so, the first three joins are the same, and the fourth is `the` with its space. With the rule, no piece holds a space.
```
```python answer
TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'


def bytes_of(text):
    return list(text.encode('utf-8'))


def count_all(row):
    counts = {}
    for pair in zip(row, row[1:]):
        counts[pair] = counts.get(pair, 0) + 1
    return counts


SPANNING = 4
```

# Join the commonest pair
## A join
The commonest pair is `at`: it comes 9 times. Give it a number of its own.

Bytes end at 255, so the first free number is 256. Wherever 97 is followed by 116, put 256 for the two. Nothing is lost while 256 is known to mean `at`. This is a **join**, which other texts call a **merge**.

What the row holds are now **pieces**: most are single bytes still, and one stands for two. A model's pieces are called **tokens**.

```sim
// A join going along the row from the left: where the pair stands, the new piece goes out and both are stepped over.
// Watch the finger: after a join it jumps two, so in a run of the same letter no letter is used twice.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'row', kind: 'choice', default: 'the cat sat on the mat.', options: ['the cat sat on the mat.', 'aaaaa'], says: 'The row to join along: "at" is joined in the first, "aa" in the second' }],
        measures: [{ name: 'pieces out' }],
      },
      init(params) {
        const row = Array.from(params.row);
        const pair = params.row === 'aaaaa' ? ['a', 'a'] : ['a', 't'];
        return { row, pair, at: 0, out: [], joined: false };
      },
      step(state) {
        if (state.at >= state.row.length) return state;
        const found = state.row[state.at] === state.pair[0] && state.row[state.at + 1] === state.pair[1];
        return { ...state, at: state.at + (found ? 2 : 1), out: [...state.out, found ? state.pair.join('') : state.row[state.at]], joined: found };
      },
      measures: (state) => ({ 'pieces out': state.out.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the last line goes in two.
        const foot = view.width < 400 ? 17 : 0;
        const size = Math.min(26, (view.width - 40) / state.row.length);
        c.font = '15px sans-serif';
        c.fillStyle = view.look.dim;
        c.fillText(`the row, and the pair "${state.pair.join('')}"`, 20, 30);
        state.row.forEach((one, at) => {
          const x = 20 + at * size;
          c.fillStyle = at < state.at ? view.look.faint : view.look.inks[0];
          c.globalAlpha = 0.5;
          c.fillRect(x + 1, 44, size - 2, 30);
          c.globalAlpha = 1;
          c.fillStyle = view.look.ink;
          c.textAlign = 'center';
          c.fillText(one === ' ' ? '·' : one, x + size / 2, 65);
          c.textAlign = 'left';
        });
        if (state.at < state.row.length) {
          c.fillStyle = view.look.accent;
          c.fillRect(20 + state.at * size, 80, size - 2, 4);
        }
        c.fillStyle = view.look.dim;
        c.fillText('what has gone out', 20, 130);
        let x = 20;
        state.out.forEach((one, at) => {
          const wide = one.length * size;
          const newest = at === state.out.length - 1;
          c.fillStyle = one.length > 1 ? view.look.accent : view.look.inks[0];
          c.globalAlpha = newest ? 0.9 : 0.5;
          c.fillRect(x + 1, 144, wide - 2, 30);
          c.globalAlpha = 1;
          c.fillStyle = view.look.ink;
          c.textAlign = 'center';
          c.fillText(one === ' ' ? '·' : one, x + wide / 2, 165);
          c.textAlign = 'left';
          x += wide;
        });
        const said = state.at >= state.row.length ? `Done: ${state.row.length} letters went in,\n${state.out.length} pieces came out.` : state.joined ? 'The pair: one piece out,\nand two stepped over.' : 'No pair here: the letter\ngoes out as it is.';
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 20, view.height - 20 - foot + 17 * at));
      },
      says: (state) => `${state.out.length} pieces out, at place ${state.at}.`,
    },
  },
  { title: 'Joining along the row', steps: 30, rate: 3 },
);
```

Go from left to right and use no piece twice: joining `7 7` in `7 7 7` gives the new piece and one 7 left.

How long will the row of 73 be after the join? Decide, then run.

**In practice.** The tokenizers of many language models are built by repeating this join, often tens of thousands of times. Each join adds one piece to the vocabulary: the full list of pieces a model knows.

> **Try it.** Finish `join`: where `a` is here and `b` is next, put `new` and step over both.

```python start join.py id=tokens1-join-py
TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
SPACE = 32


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


# The pair that comes most often, as its two numbers, or None where there is no pair.
# max goes through the names in the table and takes the one counts.get says the most of.
# Of pairs that come equally often, it is the one that came first in the row.
def commonest(counts):
    return max(counts, key=counts.get, default=None)


# A new row, with new wherever a was followed by b. The row it is given stays as it was.
def join(row, a, b, new):
    out = []
    i = 0
    while i < len(row):
        # Where a is here and b is next, put new and step over both.
        # At the last place there is no next: row[i + 1] stops Python there with an IndexError,
        # so ask for i + 1 < len(row) before it. Lines under else: are done where the if is not so.
        out.append(row[i])  # append puts one more at the end of a list
        i += 1
    return out


before = bytes_of(TEXT)
# a, b = ... takes the two numbers of the pair apart, and gives each a name.
a, b = commonest(count_pairs(before))
after = join(before, a, b, 256)
letters = bytes([a, b]).decode('utf-8', errors='replace')
print('the commonest pair is', a, 'and', b, 'which is', letters)
print(*after)
print(len(before), 'bytes before,', len(after), 'pieces after')
print('@bars before-and-after', [len(before), len(after)])
```
```python tests
_text = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'
check('a pair becomes one piece', lambda: join([1, 2, 3], 1, 2, 9), [9, 3])
check('every time it comes', lambda: join([1, 2, 1, 2, 3], 1, 2, 9), [9, 9, 3])
check('also at the end of the row', lambda: join([3, 1, 2], 1, 2, 9), [3, 9])
check('what is left at the end stays', lambda: join([1, 2, 1], 1, 2, 9), [9, 1])
check('no piece is used twice', lambda: join([7, 7, 7], 7, 7, 9), [9, 7])
check('b and then a is another pair', lambda: join([2, 1, 3], 1, 2, 9), [2, 1, 3])
check('they have to be neighbours', lambda: join([1, 3, 2], 1, 2, 9), [1, 3, 2])
check('11 is not 1, and 23 is not 2', lambda: join([11, 2, 1, 23], 1, 2, 9), [11, 2, 1, 23])
check('the text is 9 shorter', lambda: len(join(bytes_of(_text), 97, 116, 256)), 64)
_given = [1, 2, 3]
check('the row it was given stays as it was', lambda: (join(_given, 1, 2, 9), _given)[1], [1, 2, 3])
```
```done
73 bytes are 64 pieces now, and the text is all still there. After two more steps comes a lab that is yours alone: one whole round.
```
```python answer
TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'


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

## Three joins, by hand
Work three joins on paper, each on the row the one before it left.

The row is `aaabaab`: 97 97 97 98 97 97 98. First 97 97 becomes 256. Then 97 98 becomes 257. Then 256 98 becomes 258.

Watch the first join: three 97 in a row are not two pairs. And the third joins a piece that did not exist before the first.

The program shows its own rows once `BY_HAND` holds yours.

> **Then.** Work out the row after all three joins, and write it in `BY_HAND`.

```python start byhand.py on
# The row of 'aaabaab' after the three joins, as you worked it out on paper.
BY_HAND = []

JOINS = [(97, 97, 256), (97, 98, 257), (256, 98, 258)]
if BY_HAND:
    row = bytes_of('aaabaab')
    print('the bytes', *row)
    for a, b, new in JOINS:
        row = join(row, a, b, new)
        print('join', a, b, 'into', new, ' gives', *row)
    print('you wrote', *BY_HAND)
```
```python tests
_row = bytes_of('aaabaab')
for _a, _b, _new in [(97, 97, 256), (97, 98, 257), (256, 98, 258)]:
    _row = join(_row, _a, _b, _new)
check('written down', lambda: len(BY_HAND) > 0)
# The row may stand in round brackets or in square ones.
check('as the three joins give it', lambda: list(BY_HAND), _row)
```
```done
256 257 258. After the first join the third 97 was left alone, and it joined the 98 after it. One join changes what the next one finds.
```
```python answer
TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.'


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


BY_HAND = [256, 257, 258]
```
```python answer in-round-brackets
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


BY_HAND = (256, 257, 258)
```

## From the left, or the right?
`join` goes from left to right. It could as well go from the right: `7 7 7` would then be 7 and the new piece, not the new piece and 7.

Is that ever more than where the leftover stands? Could the two ways give rows of different lengths? Say what you think in `AS_LONG` first.

> **Then.** Write `join_from_right(row, a, b, new)`, and say in `AS_LONG` whether the two ways always give rows as long as each other.

```python start right.py on
# True or False: whether join and join_from_right always give rows of the same length.
AS_LONG = None


# The same as join, from the right end of the row to the left.
# out.insert(0, x) puts x at the front of out.
# Take care at place 0: row[i - 1] is then row[-1], which in Python is the last of the row.
def join_from_right(row, a, b, new):
    return join(row, a, b, new)


for row in [[7, 7, 7], [7, 7, 7, 7], [1, 2, 1, 2], [5, 5, 5, 6, 5, 5]]:
    a, b = row[0], row[1]
    print(*row, ' from the left:', *join(row, a, b, 9),
          ' from the right:', *join_from_right(row, a, b, 9))
```
```python tests
check('from the right, the leftover is at the front', lambda: join_from_right([7, 7, 7], 7, 7, 9), [7, 9])
check('four alike are two pieces either way', lambda: join_from_right([7, 7, 7, 7], 7, 7, 9), [9, 9])
check('two that differ', lambda: join_from_right([1, 2, 1, 2, 3], 1, 2, 9), [9, 9, 3])
check('at the very front', lambda: join_from_right([1, 2, 3], 1, 2, 9), [9, 3])
check('a run in the middle', lambda: join_from_right([5, 5, 5, 6, 5, 5], 5, 5, 9), [5, 9, 6, 9])
check('b and then a is no pair', lambda: join_from_right([2, 1], 1, 2, 9), [2, 1])
_given = [7, 7, 7]
check('the row it was given stays as it was', lambda: (join_from_right(_given, 7, 7, 9), _given)[1], [7, 7, 7])
check('as long as each other', lambda: AS_LONG, True)
check('AS_LONG is True or False, and not 1 or 0', lambda: type(AS_LONG) is bool)
```
```done
Always as long: only where a pair is twice the same byte can the two differ, and then only in where the leftover stands. Still, the pieces differ, so a tokenizer keeps to one way in training and in use.
```
```python answer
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


def join_from_right(row, a, b, new):
    out = []
    i = len(row) - 1
    while i >= 0:
        if i > 0 and row[i - 1] == a and row[i] == b:
            out.insert(0, new)
            i -= 2
        else:
            out.insert(0, row[i])
            i -= 1
    return out


AS_LONG = True
```

# One whole round
## Your own round
No program to finish here. All of this part goes into one function, and you write it whole. Look back if you must, but write it yourself: that shows what you know.

`one_round(text)` does one round on a text. It takes the bytes, counts the pairs, finds the commonest, joins it into piece 256 all along the row, and gives back the new row.

The rules are the ones you have met. A pair with a space in it is not counted. Of pairs that come equally often, the one that came first in the row is taken. No piece is used twice. Where there is no pair at all, the bytes come back as they are.

```diagram
across
title: One round: a text becomes a row, shorter wherever its commonest pair stood
t[The text]:::0 --> b(Its bytes):::1
b --> c(Count the pairs, none with a space):::2
c --> m(Take the commonest: of a tie, the first in the row):::3
m --> j(Join it into 256 all along the row):::4
b --> j
j --> r[The new row]:::0
```

`ééé` is three letters. How many pieces will its row be after one round? Decide, then run.

**In practice.** Byte pair encoding began as a way to compress data, by this same rule: put a new symbol in place of the commonest pair. Language models took it up later to cut text into pieces.

> **Try it.** Write `one_round(text)`, with `bytes_of` given and nothing else.

```python start round.py id=tokens1-round-py
TEXTS = ['the cat sat on the mat. the cat ate the rat.', 'ééé', 'a b c']
# A space is byte 32.
SPACE = 32


# The bytes of a text, as a list of numbers.
def bytes_of(text):
    return list(text.encode('utf-8'))


# One round: the bytes of the text, with its commonest pair joined into piece 256.
# Three things stop Python here: a place past the end of the row, a name that is not in a table
# yet, and max of an empty table, unless default= says what it gives then.
def one_round(text):
    return []


for text in TEXTS:
    row = one_round(text)
    print(text)
    print('  ', len(bytes_of(text)), 'bytes, and after one round', len(row), 'pieces')
    print('  ', *row)
    print('@bars bytes-then-pieces', [len(bytes_of(text)), len(row)])
```
```python tests
_sentence = [116, 104, 101, 32, 99, 256, 32, 115, 256, 32, 111, 110, 32, 116, 104, 101, 32, 109, 256]
_apart = [120, 32, 121, 32, 120, 32, 121, 32, 120, 32, 121, 32, 256]
check('the commonest pair becomes piece 256', lambda: one_round('aaab'), [256, 97, 98])
check('all along the row', lambda: one_round('abcabcab'), [256, 99, 256, 99, 256])
check('no piece is used twice', lambda: one_round('aaaa'), [256, 256])
check('and one may be left over', lambda: one_round('aaa'), [256, 97])
check('a pair with a space in it is not counted', lambda: one_round('x y x y x y zz'), _apart)
check('three alike are two pairs, as before', lambda: one_round('bcbc aaaa'), [98, 99, 98, 99, 32, 256, 256])
check('spaces stay where they were, also at the ends', lambda: one_round(' ab  ab '), [32, 256, 32, 32, 256, 32])
check('a space after a letter of two bytes', lambda: one_round('é ab ab'), [195, 169, 32, 256, 32, 256])
check('of pairs that come equally often, the one that came first', lambda: one_round('abcd'), [256, 99, 100])
check('the first in the row, not the lowest bytes', lambda: one_round('dcba'), [256, 98, 97])
check('of two pairs that come twice, the one that came first', lambda: one_round('abcdcd ab'), [256, 99, 100, 99, 100, 32, 256])
check('with no pair at all, the bytes as they are', lambda: one_round('a b c'), [97, 32, 98, 32, 99])
check('one letter is its bytes', lambda: one_round('a'), [97])
check('an empty text is an empty row', lambda: one_round(''), [])
check('a letter of two bytes is a pair itself', lambda: one_round('ééé'), [256, 256, 256])
check('a whole sentence', lambda: one_round('the cat sat on the mat'), _sentence)
```
```done
Three: each `é` was a pair of bytes, and became a piece. One round, and all of it yours. The next part does round after round.
```
```python answer
SPACE = 32


def bytes_of(text):
    return list(text.encode('utf-8'))


def one_round(text):
    row = bytes_of(text)
    counts = {}
    for a, b in zip(row, row[1:]):
        if a == SPACE or b == SPACE:
            continue
        counts[(a, b)] = counts.get((a, b), 0) + 1
    if not counts:
        return row
    best = max(counts, key=counts.get)
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and (row[i], row[i + 1]) == best:
            out.append(256)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out
```

## In other writing
The same round on other writing. In Russian each letter is two bytes, and in Hindi three, and the letters of one script share their first bytes.

So what will the first piece be? In `кот и кошка`, and in `मेरा नाम`, will it spell a letter, or something less? Decide, then run.

`one_round` gives back the new row, and not the pair. So take what you need of it, and write it again here.

> **Then.** Write `first_piece(text)`: the two numbers the round joins into piece 256, or `None` where it joins none.

```python start other.py on
# The pair one round joins into piece 256, as its two numbers, (a, b); None where there is no pair.
def first_piece(text):
    return None


for text in ['the cat sat', 'кот и кошка', 'γάτα και γατάκι', 'मेरा नाम']:
    pair = first_piece(text)
    spelt = 'nothing'
    if pair:  # None counts as no
        spelt = repr(bytes(pair).decode('utf-8', errors='replace'))
    print(text, ' its first piece is', pair, 'which spells', spelt)
```
```python tests
# The two numbers may stand in square brackets as well.
def _piece(text):
    pair = first_piece(text)
    return tuple(pair) if isinstance(pair, list) else pair


check('the commonest pair', lambda: _piece('aaab'), (97, 97))
check('of pairs as common, the first in the row', lambda: _piece('dcba'), (100, 99))
check('with no pair, nothing', lambda: _piece('a b'), None)
check('in Russian, a whole letter', lambda: _piece('кот и кошка'), (208, 186))
check('in Greek, a whole letter', lambda: _piece('γάτα και γατάκι'), (206, 177))
check('in Hindi, the first two bytes of one', lambda: _piece('मेरा नाम'), (224, 164))
```
```done
In Russian and Greek a whole letter. In Hindi two bytes of three, which alone spell no letter at all: most Devanagari letters begin 224 164, and some of the signs on them 224 165. A piece is bytes that come together, and need not be a letter.
```
```python answer
SPACE = 32


def bytes_of(text):
    return list(text.encode('utf-8'))


def one_round(text):
    row = bytes_of(text)
    counts = {}
    for a, b in zip(row, row[1:]):
        if a == SPACE or b == SPACE:
            continue
        counts[(a, b)] = counts.get((a, b), 0) + 1
    if not counts:
        return row
    best = max(counts, key=counts.get)
    out = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and (row[i], row[i + 1]) == best:
            out.append(256)
            i += 2
        else:
            out.append(row[i])
            i += 1
    return out


def first_piece(text):
    row = bytes_of(text)
    counts = {}
    for a, b in zip(row, row[1:]):
        if a == SPACE or b == SPACE:
            continue
        counts[(a, b)] = counts.get((a, b), 0) + 1
    return max(counts, key=counts.get, default=None)
```
