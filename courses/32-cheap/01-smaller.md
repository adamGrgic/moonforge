workspace: cheap | Making models fast and cheap
project: cheap1 | 1 · Smaller numbers
joins: running | Running models

# Round to eight bits
A model answers by multiplying and adding with a long list of numbers, its **weights**. You pay for the memory that holds them.

A weight is usually kept in 32 or 16 **bits**. A bit is a switch, on or off; 32 hold a number to about seven digits.

Eight bits make 256 patterns. Mark 256 **levels**, evenly spaced from the smallest weight to the largest. Keep for each weight only its nearest level's number, 0 to 255. This is **quantization**. Packed so, the weights take a quarter of the memory of 32 bits, plus two numbers that place the levels.

| Bits | Levels | Memory against 32 bits |
|---:|---:|---:|
| 16 | 65536 | 0.5 |
| 8 | 256 | 0.25 |
| 4 | 16 | 0.125 |

To use a weight, turn its number back into where that level lies: close, not exact.

The program does this to sixteen weights.

**In practice.** Some models are shared with their weights already rounded to four or eight bits. One way to do this is to choose the levels separately for each small group of weights. A large weight then stretches the levels of its own group alone.

> **Try it.** Write `worst(before, after)`: the largest distance between a weight and what came back for it. `zip` pairs them up.

```python start round.py id=cheap1-round-py
# The same "chance" numbers on every run: each is worked out from the one before it.
# `global` lets a function give a new value to a name that stands outside it.
seed = 7


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296  # a % b is what is left of a divided by b
    return seed / 4294967296


# A list made in one line, with one value for each turn of `for`. `range(16)` counts from 0 to 15,
# and `_` is the usual name for a count that is not used.
weights = [chance() * 2 - 1 for _ in range(16)]

low = min(weights)
high = max(weights)
gap = (high - low) / 255  # 256 levels have 255 gaps between them

# Each weight becomes a whole number from 0 to 255: the level nearest to it.
# round(x) is the whole number nearest to x. Of an exact half it takes the even one: round(2.5)
# is 2, and round(3.5) is 4. Half way between two levels both are as near, so either will do.
small = [round((weight - low) / gap) for weight in weights]
# And back: where that level lies.
back = [low + level * gap for level in small]


# A function that ends with no `return` gives None. Python stops at a sum with None.
def worst(before, after):
    # abs(x) is how far x is from 0, whichever side of it x lies on.
    return 0  # write this


print('@bars weights', weights)
print('@bars back-from-8-bits', back)
print('kept as', *small)  # `*small` hands over each value of the list by itself
# In a text that begins with f, `{gap}` is the value of gap, and `{gap:.5f}` is it to five places.
print(f'the gap between two levels is {gap:.5f}')
print(f'the worst one moved {worst(weights, back):.5f}')
```
```python tests
def _within_half_a_gap(far):
    return far is not None and 0 < far <= gap / 2 + 1e-12


check('the second came back too large', lambda: worst([1, 2, 3], [1, 2.5, 2.9]), 0.5)
check('the second came back too small', lambda: worst([1, 2, 3], [1.1, 1.5, 3]), 0.5)
check('the last is the worst', lambda: worst([0, 0], [0, 1]), 1.0)
check('the first is the worst', lambda: worst([0, 0], [-1, 0]), 1.0)
check('below zero', lambda: worst([-1, -0.5], [-0.75, -0.5]), 0.25)
check('nothing moved', lambda: worst([4, 5], [4, 5]), 0.0)
check('of the sixteen, at most half a gap', lambda: _within_half_a_gap(worst(weights, back)))
```
```done
At most half the gap between two levels, since each weight went to the nearest. The two rows of bars look the same, and one packs into 128 bits where the other took 512, plus the two numbers that place the levels. The lists here are not packed: a real model packs each level's number into its 8 bits.
```
```python answer
seed = 7


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


weights = [chance() * 2 - 1 for _ in range(16)]

low = min(weights)
high = max(weights)
gap = (high - low) / 255

small = [round((weight - low) / gap) for weight in weights]
back = [low + level * gap for level in small]


def worst(before, after):
    most = 0
    for one, other in zip(before, after):
        most = max(most, abs(one - other))
    return most


print('@bars weights', weights)
print('@bars back-from-8-bits', back)
print('kept as', *small)
print(f'the gap between two levels is {gap:.5f}')
print(f'the worst one moved {worst(weights, back):.5f}')
```

## One far weight
One weight far from the others stretches the levels for all of them. Here the first of the sixteen is made 8, and the gap between levels grows with it, for every weight.

Give each group of a few weights levels of its own, from its own smallest to its own largest. A far weight then stretches only its own group's levels. Each group keeps two numbers more. At 32 bits each they take twice the room of four weights at 8 bits, so real groups are larger, often 32 to 128 weights.

> **Then.** Write `round_in_groups(numbers, size)`: each run of `size` numbers rounded to 256 levels of its own, and turned back, as the whole row was above.

```python start groups.py on
# numbers[4:8] is a new list of the values at places 4 to 7, or fewer where the list ends sooner.
# range(0, 16, 4) counts 0, 4, 8, 12. a.extend(b) puts every value of b at the end of a.
# Where a group's numbers are all the same, its gap is 0, and Python stops at a division by 0:
# give such a group back as it is.
def round_in_groups(numbers, size):
    # each group of `size` numbers gets 256 levels of its own, from its smallest to its largest
    return list(numbers)  # a new list with the same values


def round_all(numbers):
    lo = min(numbers)
    step = (max(numbers) - lo) / 255
    return [lo + round((number - lo) / step) * step for number in numbers]


# weights[1:] is all but the first, and `+` puts one list after another.
spiked = [8] + weights[1:]
print(f'one far weight, levels for all:  {worst(spiked, round_all(spiked)):.5f}')
print(f'the same, levels for each four: {worst(spiked, round_in_groups(spiked, 4)):.5f}')
```
```python tests
def _group(numbers):
    lo, hi = min(numbers), max(numbers)
    if hi == lo:
        return list(numbers)
    step = (hi - lo) / 255
    return [lo + round((number - lo) / step) * step for number in numbers]


def _groups(numbers, size):
    out = []
    for at in range(0, len(numbers), size):
        out.extend(_group(numbers[at:at + size]))
    return out


def _near(row):
    """A row to six places, since the last digits of a sum may differ. What is no row stays as it is."""
    return [round(one, 6) for one in row] if isinstance(row, (list, tuple)) else row


def _after(numbers, size):
    """The row that was handed over, as it is afterwards."""
    round_in_groups(numbers, size)
    return numbers


_spiked = [8] + weights[1:]
check('groups of four', lambda: _near(round_in_groups(_spiked, 4)), _near(_groups(_spiked, 4)))
check('one group is the whole row', lambda: _near(round_in_groups(_spiked, 16)), _near(_group(_spiked)))
check('a group of one number comes back whole', lambda: _near(round_in_groups([3, 5], 1)), [3, 5])
check('a short group at the end', lambda: len(round_in_groups([1, 2, 3, 4, 5], 2)), 5)
check('the far weight hurts less in groups', lambda: worst(_spiked, round_in_groups(_spiked, 4)) < worst(_spiked, round_all(_spiked)), True)
check('the row it was given is left as it was', lambda: _after([0, 0.3, 1, 5], 4), [0, 0.3, 1, 5])
```
```done
In groups of four, the worst weight moves a third less than with one set of levels for all, and it stands in the far weight's own group: only that group still pays for it. In each of the other three, the worst moves less than half as far as before.
```
```python answer
seed = 7


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


weights = [chance() * 2 - 1 for _ in range(16)]

low = min(weights)
high = max(weights)
gap = (high - low) / 255

small = [round((weight - low) / gap) for weight in weights]
back = [low + level * gap for level in small]


def worst(before, after):
    most = 0
    for one, other in zip(before, after):
        most = max(most, abs(one - other))
    return most


print('@bars weights', weights)
print('@bars back-from-8-bits', back)
print('kept as', *small)
print(f'the gap between two levels is {gap:.5f}')
print(f'the worst one moved {worst(weights, back):.5f}')


def round_in_groups(numbers, size):
    out = []
    for at in range(0, len(numbers), size):
        group = numbers[at:at + size]
        if min(group) == max(group):
            out.extend(group)
        else:
            out.extend(round_all(group))
    return out


def round_all(numbers):
    lo = min(numbers)
    step = (max(numbers) - lo) / 255
    return [lo + round((number - lo) / step) * step for number in numbers]


spiked = [8] + weights[1:]
print(f'one far weight, levels for all:  {worst(spiked, round_all(spiked)):.5f}')
print(f'the same, levels for each four: {worst(spiked, round_in_groups(spiked, 4)):.5f}')
```

# What is lost
Rounding can move a weight. What counts is whether the model answers differently.

A toy model has two rows of sixteen weights, one for **yes** and one for **no**. A question is sixteen numbers. A row multiplies each weight by its number and adds them up: that is its **score**. The row with the higher score is the answer.

With `bits` bits there are `2 ** bits` levels (`**` is "to the power of"): 256 for 8 bits, 4 for 2. Fewer bits, less memory, coarser levels.

The program asks the exact model and the rounded one 200 questions, and counts where they disagree.

Decide first: going down from 8 bits, where does the first answer change? Then write it and run.

**In practice.** To test a rounded model, ask it and the original model the same questions. Count how many answers each gets right. An answer that changes need not be a worse one.

> **Try it.** Write `rounded(weights, bits)`: a new row, each weight moved to the nearest of `2 ** bits` levels, evenly spaced from the smallest to the largest.

```python start lost.py id=cheap1-lost-py
# The same "chance" numbers on every run: each is worked out from the one before it.
seed = 9


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


def row():
    return [chance() * 2 - 1 for _ in range(16)]


yes = row()
no = row()
questions = [row() for _ in range(200)]


# With 8 bits it was: gap = (high - low) / 255, and back = low + level * gap.
# Where every weight is the same the gap is 0, and Python stops at a division by 0: give them
# back as they are. The nearest level is round(...) again. Half way, either level will do.
def rounded(weights, bits):
    return list(weights)  # write this: now it is a copy, with nothing rounded


# A row's score for a question: each weight times its number, added up.
# `zip` goes through two lists side by side: the first of each, then the second of each.
def score(weights, question):
    total = 0
    for weight, number in zip(weights, question):
        total += weight * number
    return total


def answer(yes_row, no_row, question):
    return 'yes' if score(yes_row, question) > score(no_row, question) else 'no'


for bits in range(8, 0, -1):  # from 8 down to 1
    yes_row = rounded(yes, bits)
    no_row = rounded(no, bits)
    changed = 0
    for question in questions:
        # `!=` is "not the same as"
        if answer(yes_row, no_row, question) != answer(yes, no, question):
            changed += 1
    print(bits, 'bits:', changed, 'of 200 answers changed')
    print('@line answers-changed-of-200', bits, changed)
```
```python tests
def _near(row):
    """A row to six places, since the last digits of a sum may differ. What is no row stays as it is."""
    return [round(one, 6) for one in row] if isinstance(row, (list, tuple)) else row


def _within_half_a_gap():
    back = rounded(yes, 8)
    gap = (max(yes) - min(yes)) / 255
    far = [abs(weight - one) for weight, one in zip(yes, back)]
    return len(back) == len(yes) and 0 < max(far) <= gap / 2 + 1e-12


def _after(weights, bits):
    """The row that was handed over, as it is afterwards."""
    rounded(weights, bits)
    return weights


check('1 bit is 2 levels: the smallest and the largest', lambda: _near(rounded([0, 0.4, 0.6, 1], 1)), [0, 0, 1, 1])
check('2 bits are 4 levels', lambda: _near(rounded([0, 0.3, 0.6, 1], 2)), _near([0, 1 / 3, 2 / 3, 1]))
check('3 bits are 8 levels', lambda: _near(rounded([-7, -2.6, 0.4, 7], 3)), [-7, -3, 1, 7])
check('with 8 bits no weight moves more than half a gap', _within_half_a_gap)
check('where every weight is the same, they stay', lambda: _near(rounded([2, 2], 4)), [2, 2])
check('one weight alone stays', lambda: _near(rounded([5], 8)), [5])
check('the row it was given is left as it was', lambda: _after([0, 0.4, 1], 1), [0, 0.4, 1])
```
```done
Eight bits changed none of the 200 answers, four changed 5, and one changed 27: a good choice lies between. A changed answer is not always a worse one. This counts where the rounded model disagrees with the exact one, and whether either is right is another test, on questions whose answers are known. A toy says which way it goes, and not how far.
```
```python answer
seed = 9


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


def row():
    return [chance() * 2 - 1 for _ in range(16)]


yes = row()
no = row()
questions = [row() for _ in range(200)]


def rounded(weights, bits):
    low = min(weights)
    high = max(weights)
    if high == low:
        return list(weights)
    gap = (high - low) / (2 ** bits - 1)
    return [low + round((weight - low) / gap) * gap for weight in weights]


def score(weights, question):
    total = 0
    for weight, number in zip(weights, question):
        total += weight * number
    return total


def answer(yes_row, no_row, question):
    return 'yes' if score(yes_row, question) > score(no_row, question) else 'no'


for bits in range(8, 0, -1):
    yes_row = rounded(yes, bits)
    no_row = rounded(no, bits)
    changed = 0
    for question in questions:
        if answer(yes_row, no_row, question) != answer(yes, no, question):
            changed += 1
    print(bits, 'bits:', changed, 'of 200 answers changed')
    print('@line answers-changed-of-200', bits, changed)
```

## Close calls
Which answers change? A question is answered by the larger of two scores. Where they lie far apart, rounding moves them both a little and the larger stays larger. Where they lie close, a little is enough.

The **margin** of a question is how far apart its two scores lie in the exact model, before any rounding.

> **Then.** Write `margin(question)`. The program then prints, at 3 bits, the largest margin among the answers that changed. Beside it stands the **median** margin of all 200: the one in the middle, when they stand in order of size. Decide first how the two compare.

```python start margin.py on
def margin(question):
    return 0  # how far apart the scores of yes and no lie


# `sorted` gives a new list, the smallest first.
margins = sorted(margin(question) for question in questions)
yes3 = rounded(yes, 3)
no3 = rounded(no, 3)
# With `if` at its end, a list made in one line keeps only the values that pass.
moved = [one for one in questions if answer(yes3, no3, one) != answer(yes, no, one)]
# The largest of nothing stops Python. `default=0` gives 0 there.
widest = max((margin(one) for one in moved), default=0)
print(f'at 3 bits {len(moved)} changed; the widest margin among them: {widest:.3f}')
print(f'the median margin of all 200: {margins[100]:.3f}')
```
```python tests
def _close_calls():
    ordered = sorted(margin(question) for question in questions)
    y, n = rounded(yes, 3), rounded(no, 3)
    changed = [question for question in questions if answer(y, n, question) != answer(yes, no, question)]
    return len(changed) > 0 and max(margin(question) for question in changed) < ordered[100] / 2


check('the first question', lambda: margin(questions[0]), abs(score(yes, questions[0]) - score(no, questions[0])))
check('never below zero', lambda: all(margin(question) >= 0 for question in questions), True)
check('scores of 1 and -1 lie 2 apart, and not 0: how many of the 200 questions have a wrong margin', lambda: sum(abs(margin(one) - abs(score(yes, one) - score(no, one))) > 1e-9 for one in questions), 0)
check('those that changed were close calls', _close_calls)
```
```done
Every answer that changed had a margin of a fifth of the median or less. Rounding does not make the model wrong at random: it tips the questions it was unsure of.
```
```python answer
seed = 9


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


def row():
    return [chance() * 2 - 1 for _ in range(16)]


yes = row()
no = row()
questions = [row() for _ in range(200)]


def rounded(weights, bits):
    low = min(weights)
    high = max(weights)
    if high == low:
        return list(weights)
    gap = (high - low) / (2 ** bits - 1)
    return [low + round((weight - low) / gap) * gap for weight in weights]


def score(weights, question):
    total = 0
    for weight, number in zip(weights, question):
        total += weight * number
    return total


def answer(yes_row, no_row, question):
    return 'yes' if score(yes_row, question) > score(no_row, question) else 'no'


for bits in range(8, 0, -1):
    yes_row = rounded(yes, bits)
    no_row = rounded(no, bits)
    changed = 0
    for question in questions:
        if answer(yes_row, no_row, question) != answer(yes, no, question):
            changed += 1
    print(bits, 'bits:', changed, 'of 200 answers changed')
    print('@line answers-changed-of-200', bits, changed)


def margin(question):
    return abs(score(yes, question) - score(no, question))


margins = sorted(margin(question) for question in questions)
yes3 = rounded(yes, 3)
no3 = rounded(no, 3)
moved = [one for one in questions if answer(yes3, no3, one) != answer(yes, no, one)]
widest = max((margin(one) for one in moved), default=0)
print(f'at 3 bits {len(moved)} changed; the widest margin among them: {widest:.3f}')
print(f'the median margin of all 200: {margins[100]:.3f}')
```

# Sizes side by side
To run a model yourself you rent a **graphics card**, a part that does many multiplications at once, by the hour. The weights must fit in its memory. Say there are cards of 8, 16, 24, 48 and 80 GB, and a larger one costs more.

Eight bits are a **byte**. A **GB**, a gigabyte, is a thousand million bytes. So a thousand million weights at 8 bits each take 1 GB, and at 32 bits, 4 GB.

A model is named by its weights: "7B" has seven billion (thousand million).

The program lists three models at 32, 16, 8 and 4 bits. Each gets the smallest card that holds its weights and a fifth more: our allowance for the room a model works in.

**In practice.** Before choosing a graphics card, work out how much memory the weights need. Leave room for the numbers the model makes as it works. A model whose weights just fit may run out of memory when asked a long question.

> **Try it.** Write `gigabytes(billions, bits)`: the GB that so many thousand million weights take at so many bits each.

```python start sizes.py id=cheap1-sizes-py
# `/` divides, and its answer always has a point: 8 / 8 is 1.0. `//` drops what is after the point.
def gigabytes(billions, bits):
    return 0  # write this


CARDS = [8, 16, 24, 48, 80]  # the memory of the cards we say there are to rent, in GB


# The smallest card that holds the weights and a fifth more, or 0 where none does.
def card_for(gb):
    for card in CARDS:
        if gb * 1.2 <= card:
            return card  # `return` ends the function here, and the loop with it
    return 0


for billions in [1, 7, 70]:
    for bits in [32, 16, 8, 4]:
        gb = gigabytes(billions, bits)
        card = card_for(gb)
        # `if card` asks whether it is anything but 0
        where = f'a card of {card} GB' if card else 'more than any one card'
        print(f'{billions}B at {bits} bits: {gb} GB, {where}')
sizes = [gigabytes(7, bits) for bits in [32, 16, 8, 4]]
print('@bars GB-for-7B-at-32-16-8-and-4-bits', sizes)
```
```python tests
check('a thousand million at 8 bits', lambda: gigabytes(1, 8), 1.0)
check('a thousand million at 32 bits', lambda: gigabytes(1, 32), 4.0)
check('a thousand million at 4 bits is half a GB', lambda: gigabytes(1, 4), 0.5)
check('7B at 16 bits', lambda: gigabytes(7, 16), 14.0)
check('7B at 4 bits', lambda: gigabytes(7, 4), 3.5)
check('70B at 8 bits', lambda: gigabytes(70, 8), 70.0)
check('the cards 7B needs', lambda: [card_for(gigabytes(7, bits)) for bits in [32, 16, 8, 4]], [48, 24, 16, 8])
```
```done
At 16 bits, as most models come, 7B needs a card of 24 GB, and at 4 bits a card of 8. Among these cards and with this allowance, 70B fits on one only at 4 bits. The smaller card is the saving, and the answers that changed in the last lesson are its price.
```
```python answer
def gigabytes(billions, bits):
    return billions * bits / 8


CARDS = [8, 16, 24, 48, 80]


def card_for(gb):
    for card in CARDS:
        if gb * 1.2 <= card:
            return card
    return 0


for billions in [1, 7, 70]:
    for bits in [32, 16, 8, 4]:
        gb = gigabytes(billions, bits)
        card = card_for(gb)
        where = f'a card of {card} GB' if card else 'more than any one card'
        print(f'{billions}B at {bits} bits: {gb} GB, {where}')
sizes = [gigabytes(7, bits) for bits in [32, 16, 8, 4]]
print('@bars GB-for-7B-at-32-16-8-and-4-bits', sizes)
```

## The room it works in
The fifth more for the room a model works in was a guess. Much of that room is the **cache** of the next part: what the model keeps of every token so far, so as not to work it out again.

A model works on a token in steps, one after another, called its **layers**. Each layer keeps two rows of numbers for each token, called its key and its value. A row is `width` numbers long.

So the cache takes `2 · layers · width · tokens` numbers. A model of 7B has about 32 layers, and rows of 4096.

> **Then.** Write `cache_gb(layers, width, tokens, bits)`: the GB those numbers take. The program tries four lengths of conversation, from 1,000 tokens to 128,000. Between which two does the 7B model's cache pass 8 GB, at 16 bits? Decide, then run.

```python start cache.py on
def cache_gb(layers, width, tokens, bits):
    return 0  # the GB of keys and values kept for so many tokens


for tokens in [1000, 8000, 32000, 128000]:
    print(f'7B, {tokens} tokens: {cache_gb(32, 4096, tokens, 16):.2f} GB of cache')
```
```python tests
check('a million tokens, one layer, rows of 1000 at 8 bits', lambda: cache_gb(1, 1000, 1000000, 8), 2.0)
check('7B, 8000 tokens at 16 bits', lambda: cache_gb(32, 4096, 8000, 16), (2 * 32 * 4096 * 8000 * 2) / 1e9)
check('8 bits keep half', lambda: cache_gb(32, 4096, 8000, 8) * 2, cache_gb(32, 4096, 8000, 16))
```
```done
About 15 000 tokens fill 8 GB. At 128 000 tokens the cache alone is 67 GB, nine times the weights at 8 bits: for long conversations the cache, not the model, decides the card. Many newer models keep shorter rows, and their cache is smaller.
```
```python answer
def gigabytes(billions, bits):
    return billions * bits / 8


CARDS = [8, 16, 24, 48, 80]


def card_for(gb):
    for card in CARDS:
        if gb * 1.2 <= card:
            return card
    return 0


for billions in [1, 7, 70]:
    for bits in [32, 16, 8, 4]:
        gb = gigabytes(billions, bits)
        card = card_for(gb)
        where = f'a card of {card} GB' if card else 'more than any one card'
        print(f'{billions}B at {bits} bits: {gb} GB, {where}')
sizes = [gigabytes(7, bits) for bits in [32, 16, 8, 4]]
print('@bars GB-for-7B-at-32-16-8-and-4-bits', sizes)


def cache_gb(layers, width, tokens, bits):
    return 2 * layers * width * tokens * bits / 8 / 1e9


for tokens in [1000, 8000, 32000, 128000]:
    print(f'7B, {tokens} tokens: {cache_gb(32, 4096, tokens, 16):.2f} GB of cache')
```

# The smallest that still answers well
Nothing is written for you here, and it takes all of this part.

The toy model of "What is lost" stands for a large one. You want the smallest card that runs it, and it must still answer well.

- **Well** means: rounded to so many bits, at most `limit` of its 200 answers change.
- Take the fewest bits, from 1 to 8, that answer well. Eight always do: they change none.
- A model of `billions` thousand million weights takes some GB at those bits. Take the smallest card that holds them and a fifth more, or 0 where none does.

Decide first: at 4 bits a 70B model fits a card of 48 GB. Does it still answer well there, where `limit` is 3? Then write it and run.

**In practice.** A smaller model file is useful only if the model still answers well enough. Try several ways of rounding the weights on the same questions before choosing which to keep.

> **Try it.** Write `cheapest(billions, limit)`: it gives `(bits, card)`, the bits and the card's GB.

```python start smallest.py id=cheap1-smallest-py
# The same "chance" numbers on every run: each is worked out from the one before it.
seed = 9


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


def row():
    return [chance() * 2 - 1 for _ in range(16)]


# The toy model: its two rows of weights, 200 questions, and how it answers one.
yes = row()
no = row()
questions = [row() for _ in range(200)]


def score(weights, question):
    total = 0
    for weight, number in zip(weights, question):
        total += weight * number
    return total


def answer(yes_row, no_row, question):
    return 'yes' if score(yes_row, question) > score(no_row, question) else 'no'


CARDS = [8, 16, 24, 48, 80]  # the memory of the cards we say there are to rent, in GB


# Two values with a comma between them are a pair. The nearest level is round(...) again.
def cheapest(billions, limit):
    return 0, 0  # the bits, and the card. Write this, and whatever it needs


for billions in [7, 13, 70]:
    bits, card = cheapest(billions, 3)  # the pair taken apart: a name for each of its two
    print(f'{billions}B, at most 3 of 200 changed: {bits} bits, a card of {card} GB')
```
```python tests
def _pair(one):
    """A list of the two will do as well as a pair. Anything else stays as it is."""
    return tuple(one) if isinstance(one, list) else one


check('7B, at most 3 changed', lambda: _pair(cheapest(7, 3)), (5, 8))
check('13B, at most 3 changed', lambda: _pair(cheapest(13, 3)), (5, 16))
check('70B, at most 3: at 4 bits it fits 48 GB, and 5 answers change', lambda: _pair(cheapest(70, 3)), (5, 80))
check('at most 2 means that 2 may change', lambda: _pair(cheapest(7, 2)), (5, 8))
check('70B, at most 10 changed', lambda: _pair(cheapest(70, 10)), (3, 48))
check('13B, at most 10 changed', lambda: _pair(cheapest(13, 10)), (3, 8))
check('70B, at most 20 changed', lambda: _pair(cheapest(70, 20)), (2, 24))
check('200B, at most 3: no one card holds it', lambda: _pair(cheapest(200, 3)), (5, 0))
check('11B, at most 3: 6.875 GB and a fifth more is 8.25, over a card of 8', lambda: _pair(cheapest(11, 3)), (5, 16))
check(
    'the fewest bits where 0, 1, 2, 4, 5, 6, 7, 14, 15, 26 and 27 answers may change',
    lambda: [cheapest(7, limit)[0] for limit in [0, 1, 2, 4, 5, 6, 7, 14, 15, 26, 27]],
    [7, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1],
)
```
```done
Five bits, and for 70B the card of 80 GB. Four bits would have fitted the card of 48, and it is not allowed: 5 answers change where 3 may. What is good enough is decided first, and the cheapest is looked for among what is left.
```
```python answer
seed = 9


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


def row():
    return [chance() * 2 - 1 for _ in range(16)]


yes = row()
no = row()
questions = [row() for _ in range(200)]


def score(weights, question):
    total = 0
    for weight, number in zip(weights, question):
        total += weight * number
    return total


def answer(yes_row, no_row, question):
    return 'yes' if score(yes_row, question) > score(no_row, question) else 'no'


CARDS = [8, 16, 24, 48, 80]


def rounded(weights, bits):
    low = min(weights)
    high = max(weights)
    if high == low:
        return list(weights)
    gap = (high - low) / (2 ** bits - 1)
    return [low + round((weight - low) / gap) * gap for weight in weights]


def changed(bits):
    yes_row = rounded(yes, bits)
    no_row = rounded(no, bits)
    count = 0
    for question in questions:
        if answer(yes_row, no_row, question) != answer(yes, no, question):
            count += 1
    return count


def cheapest(billions, limit):
    bits = 1
    while bits < 8 and changed(bits) > limit:
        bits += 1
    gb = billions * bits / 8
    for card in CARDS:
        if gb * 1.2 <= card:
            return bits, card
    return bits, 0


for billions in [7, 13, 70]:
    bits, card = cheapest(billions, 3)
    print(f'{billions}B, at most 3 of 200 changed: {bits} bits, a card of {card} GB')
```

## More than one card
200B at 5 bits is 125 GB, and no one card holds it. Its weights can be split over several cards of 80 GB, each holding a part, as a later course, Training at scale, shows.

> **Then.** Write `fewest_cards(billions, limit)`: the fewest cards of 80 GB that hold the model, at the bits `cheapest` chooses, and a fifth more.

```python start cards.py on
import math  # Python's own mathematics. math.ceil(1.2) is 2: the next whole number up


def fewest_cards(billions, limit):
    return 1  # cards of 80 GB, together holding the weights and a fifth more


for billions in [7, 70, 200, 400]:
    print(f'{billions}B, at most 3 changed: {fewest_cards(billions, 3)} cards of 80 GB')
```
```python tests
check('7B fits one', lambda: fewest_cards(7, 3), 1)
check('200B takes two', lambda: fewest_cards(200, 3), 2)
check('400B', lambda: fewest_cards(400, 3), 4)
check('fewer bits, fewer cards', lambda: fewest_cards(400, 20), 2)
check('107B: 66.875 GB and a fifth more is 80.25, just over one card', lambda: fewest_cards(107, 3), 2)
check('320B: 200 GB and a fifth more is 240, three cards exactly', lambda: fewest_cards(320, 3), 3)
```
```done
Two cards for 200B, and four for 400B. Each card then holds a part of the model, and the cards must pass numbers to each other at every token: the links between them start to matter as much as the cards.
```
```python answer
seed = 9


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296


def row():
    return [chance() * 2 - 1 for _ in range(16)]


yes = row()
no = row()
questions = [row() for _ in range(200)]


def score(weights, question):
    total = 0
    for weight, number in zip(weights, question):
        total += weight * number
    return total


def answer(yes_row, no_row, question):
    return 'yes' if score(yes_row, question) > score(no_row, question) else 'no'


CARDS = [8, 16, 24, 48, 80]


def rounded(weights, bits):
    low = min(weights)
    high = max(weights)
    if high == low:
        return list(weights)
    gap = (high - low) / (2 ** bits - 1)
    return [low + round((weight - low) / gap) * gap for weight in weights]


def changed(bits):
    yes_row = rounded(yes, bits)
    no_row = rounded(no, bits)
    count = 0
    for question in questions:
        if answer(yes_row, no_row, question) != answer(yes, no, question):
            count += 1
    return count


def cheapest(billions, limit):
    bits = 1
    while bits < 8 and changed(bits) > limit:
        bits += 1
    gb = billions * bits / 8
    for card in CARDS:
        if gb * 1.2 <= card:
            return bits, card
    return bits, 0


for billions in [7, 13, 70]:
    bits, card = cheapest(billions, 3)
    print(f'{billions}B, at most 3 of 200 changed: {bits} bits, a card of {card} GB')


import math


def fewest_cards(billions, limit):
    bits, card = cheapest(billions, limit)
    return math.ceil(billions * bits / 8 * 1.2 / 80)


for billions in [7, 70, 200, 400]:
    print(f'{billions}B, at most 3 changed: {fewest_cards(billions, 3)} cards of 80 GB')
```
