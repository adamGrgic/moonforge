workspace: cheap | Making models fast and cheap
project: cheap2 | 2 · Do not work twice
joins: running | Running models

# Count the work of one more word
A model reads and writes **tokens**: whole words, or pieces of long ones.

It writes one token at a time. To choose the next, it works through every token so far: your **prompt**, which is what you sent, and what it has written. Then it adds the new token and begins again from the first.

So each token of an answer costs more than the one before it.

The toy model below is wasteful on purpose. It counts 1 for every token it works through. A count stands in for a clock: the same on every machine, it says how much work there is and nothing of how fast.

Decide first how many it works through to write 100 tokens after a prompt of 50. Then run.

**In practice.** Many language models write one token at a time. A long answer then takes more passes through the model than a short one. Some services charge for each token written.

> **Try it.** Write `work(before, n)`: the tokens worked through to write `n` tokens after a prompt of `before`.

```python start work.py id=cheap2-work-py
worked = 0  # how many tokens the model has worked through


# A toy model. To choose the next token it works through every token so far.
# `global` lets a function give a new value to a name that stands outside it.
def next_token(tokens):
    global worked
    total = 0
    for token in tokens:
        total += token  # this line stands for the real work on one token
        worked += 1
    return total % 50  # what is left of a division by 50: a token is a number here, from 0 to 49


def write(prompt, n):
    tokens = list(prompt)  # a copy, so that the prompt stays as it was
    for _ in range(n):
        tokens.append(next_token(tokens))
    return tokens


# `before` and `n` are numbers of tokens, not the tokens themselves.
def work(before, n):
    return 0  # write this


prompt = [i * 7 % 50 for i in range(50)]

for n in range(0, 101, 10):  # 0, 10, 20 and so on. 101 is where it stops, and is not among them
    worked = 0
    write(prompt, n)
    print('@line tokens-worked-through/counted', n, worked)
    print('@line tokens-worked-through/by-your-rule', n, work(50, n))
print('100 tokens after a prompt of 50: counted', worked, 'and by your rule', work(50, 100))
```
```python tests
def _counted(before, n):
    global worked
    worked = 0
    write([1] * before, n)
    return worked


check('one token after a prompt of 10', lambda: work(10, 1), 10)
check('three tokens after a prompt of 10: 10 + 11 + 12', lambda: work(10, 3), 33)
check('four tokens after no prompt: 0 + 1 + 2 + 3', lambda: work(0, 4), 6)
check('no tokens', lambda: work(10, 0), 0)
check('100 tokens after a prompt of 50', lambda: work(50, 100), 9950)
check('7 after 5, as the toy model counts it', lambda: work(5, 7), _counted(5, 7))
check('30 after 20, as the toy model counts it', lambda: work(20, 30), _counted(20, 30))
```
```done
9,950 tokens worked through to write 100, and the line bends upward: the second fifty cost 6,225 where the first fifty cost 3,725. The next lesson stops the waste.
```
```python answer
worked = 0


def next_token(tokens):
    global worked
    total = 0
    for token in tokens:
        total += token
        worked += 1
    return total % 50


def write(prompt, n):
    tokens = list(prompt)
    for _ in range(n):
        tokens.append(next_token(tokens))
    return tokens


def work(before, n):
    return sum(before + i for i in range(n))


prompt = [i * 7 % 50 for i in range(50)]

for n in range(0, 101, 10):
    worked = 0
    write(prompt, n)
    print('@line tokens-worked-through/counted', n, worked)
    print('@line tokens-worked-through/by-your-rule', n, work(50, n))
print('100 tokens after a prompt of 50: counted', worked, 'and by your rule', work(50, 100))
```

## Twice as long
Without a cache, the work for each token grows with all that came before it. So the whole answer's work grows faster than the answer.

| Answer, in tokens | Tokens worked through, after a prompt of 50 |
|---:|---:|
| 100 | 9950 |
| 200 | 29900 |
| 400 | 99800 |

> **Then.** Write `growth(before, n)`: how many times the work of an answer of `2n` tokens is that of one of `n`, after a prompt of `before`.

```python start growth.py on
def growth(before, n):
    return 0  # the work of 2n tokens, by the work of n


for n in [10, 100, 1000]:
    # `{...:.2f}` writes two places after the point
    print(f'after 50, {n} tokens to {2 * n}: {growth(50, n):.2f} times the work')
```
```python tests
def _over(one, low):
    return one is not None and one > low


def _under(one, high):
    return one is not None and one < high


check('100 to 200', lambda: growth(50, 100), work(50, 200) / work(50, 100))
check('a long answer is nearly four times', lambda: _over(growth(50, 10000), 3.9), True)
check('a short one is nearly twice', lambda: _under(growth(1000, 1), 2.01), True)
```
```done
For short answers after a long prompt, twice the tokens is about twice the work. For long answers it comes near four times: the work grows as the square of the answer.
```
```python answer
worked = 0


def next_token(tokens):
    global worked
    total = 0
    for token in tokens:
        total += token
        worked += 1
    return total % 50


def write(prompt, n):
    tokens = list(prompt)
    for _ in range(n):
        tokens.append(next_token(tokens))
    return tokens


def work(before, n):
    return sum(before + i for i in range(n))


prompt = [i * 7 % 50 for i in range(50)]

for n in range(0, 101, 10):
    worked = 0
    write(prompt, n)
    print('@line tokens-worked-through/counted', n, worked)
    print('@line tokens-worked-through/by-your-rule', n, work(50, n))
print('100 tokens after a prompt of 50: counted', worked, 'and by your rule', work(50, 100))


def growth(before, n):
    return work(before, 2 * n) / work(before, n)


for n in [10, 100, 1000]:
    print(f'after 50, {n} tokens to {2 * n}: {growth(50, n):.2f} times the work')
```

# Keep what was worked out
What the model works out for a token depends on that token and those before it. A new token at the end changes nothing for the old ones. Working them out again gives the same numbers.

Keep them instead. A **cache** is a place where results are kept to be used again. This one is the **key-value cache**: for each token it keeps rows of numbers called its key and its value. Many models keep these as they write.

Then each token is worked out once. A new one still looks at everything kept, and looking takes time. Keeping takes memory, so some systems limit how much they keep.

The program counts both: tokens worked out, and kept results looked at.

**In practice.** A language model server can keep the cache in the graphics card’s memory alongside the weights. When each conversation needs a larger cache, fewer conversations may fit on the card at once.

> **Try it.** Change `write` so that it works out only the tokens that have no result in `kept` yet. The answer it writes must stay the same.

```python start kept.py id=cheap2-kept-py
worked = 0  # how many times a token was worked out
looked = 0  # how many times a kept result was looked at


# Stands for the real work on one token: the rows of numbers a model makes of it.
# A real model makes them of the tokens before it too, and those do not change either.
def work_out(token):
    global worked
    worked += 1
    return (token * 7 + 3) % 11


def write(prompt, n):
    global worked, looked
    tokens = list(prompt)
    kept = []  # what was worked out, one for each token
    worked = 0
    looked = 0
    for _ in range(n):
        # It throws away what it kept and works out every token again. Change these three lines.
        # tokens[5:] is a list's values from place 5 to its end, and tokens[:5] the first five.
        kept.clear()
        for token in tokens:
            kept.append(work_out(token))
        # The new token looks at everything that was kept.
        total = 0
        for one in kept:
            total += one
            looked += 1
        tokens.append(total % 50)
    return tokens


prompt = [i * 7 % 50 for i in range(50)]

for n in range(0, 101, 10):
    write(prompt, n)
    print('@line count/tokens-worked-out', n, worked)
    print('@line count/kept-results-looked-at', n, looked)
answer = write(prompt, 100)[50:]
print('the answer begins', *answer[:10])  # `*` hands over each value of a list by itself
print('100 tokens after a prompt of 50:', worked, 'worked out,', looked, 'looked at')
```
```python tests
def _again(before, n):
    """The answer as it was written before anything was kept."""
    tokens = list(before)
    for _ in range(n):
        tokens.append(sum((token * 7 + 3) % 11 for token in tokens) % 50)
    return tokens


def _once(count, most):
    """The last token written is looked at by none after it. To work it out as well is one more, and right too."""
    return most - 1 if count == most else count


_first = [3, 1, 4, 1, 5]
check('the answer is the same', lambda: write(_first, 6), _again(_first, 6))
check('6 tokens after a prompt of 5: each worked out once', lambda: (write(_first, 6), _once(worked, 11))[1], 10)
check('a second answer uses nothing the first kept', lambda: (write([1, 2, 3], 4), write([9, 8, 7], 4))[1], _again([9, 8, 7], 4))
check('and counts from nothing', lambda: (write([1, 2, 3], 4), write([9, 8, 7], 4), _once(worked, 7))[2], 6)
check('the long answer is the same', lambda: write(prompt, 100), _again(prompt, 100))
check('100 tokens after a prompt of 50', lambda: (write(prompt, 100), _once(worked, 150))[1], 149)
check('every new token still looks at all that was kept', lambda: (write(prompt, 100), looked)[1], 9950)
```
```done
Worked out: from 9,950 to 149, with the same answer. Looked at: 9,950 either way, so the whole is not 67 times faster. In a real model the working out is usually much the heavier of the two. The last token written is never worked out, since none comes after it to look at it. And where the toy keeps one number for a token, a real model keeps many rows.
```
```python answer
worked = 0
looked = 0


def work_out(token):
    global worked
    worked += 1
    return (token * 7 + 3) % 11


def write(prompt, n):
    global worked, looked
    tokens = list(prompt)
    kept = []
    worked = 0
    looked = 0
    for _ in range(n):
        for token in tokens[len(kept):]:
            kept.append(work_out(token))
        total = 0
        for one in kept:
            total += one
            looked += 1
        tokens.append(total % 50)
    return tokens


prompt = [i * 7 % 50 for i in range(50)]

for n in range(0, 101, 10):
    write(prompt, n)
    print('@line count/tokens-worked-out', n, worked)
    print('@line count/kept-results-looked-at', n, looked)
answer = write(prompt, 100)[50:]
print('the answer begins', *answer[:10])
print('100 tokens after a prompt of 50:', worked, 'worked out,', looked, 'looked at')
```

## Keep only the last few
A long conversation's cache grows without end. Some models look back only at the last `window` tokens. Then the cache need hold no more, and each new token looks at no more than that.

```diagram
across
title: A window of 4: the new token looks only at the last four kept
old(older tokens, let go):::4 --> w1[kept]:::2
w1 --> w2[kept]:::2
w2 --> w3[kept]:::2
w3 --> w4[kept]:::2
w4 --> new(the new token):::3
```

> **Then.** Write `looked_within(before, n, window)`: the kept results looked at to write `n` tokens after a prompt of `before`, where each new token looks at no more than the last `window`.

```python start window.py on
import math  # Python's own mathematics


# math.inf is larger than every number: it stands for no window. It can be compared, added and
# given to min and max. Python stops where it is given to range() or used as a place in a list.
def looked_within(before, n, window):
    return 0  # kept results looked at, each token looking at most at `window` of them


for window in [math.inf, 100, 20]:
    print(f'a window of {window}: {looked_within(50, 100, window)} looked at')
```
```python tests
check('no window is as before', lambda: looked_within(50, 100, math.inf), (write(prompt, 100), looked)[1])
check('a window of 20', lambda: looked_within(50, 100, 20), 2000)
check('a window larger than anything', lambda: looked_within(5, 3, 1000), 5 + 6 + 7)
check('a window of 60 after 50', lambda: looked_within(50, 20, 60), 50 + 51 + 52 + 53 + 54 + 55 + 56 + 57 + 58 + 59 + 60 * 10)
```
```done
A window of 20 looks at 2,000 in place of 9,950, and the cache never holds more than 20. What the model lets go of, it can no longer use: a fair price only where the far past matters little.
```
```python answer
worked = 0
looked = 0


def work_out(token):
    global worked
    worked += 1
    return (token * 7 + 3) % 11


def write(prompt, n):
    global worked, looked
    tokens = list(prompt)
    kept = []
    worked = 0
    looked = 0
    for _ in range(n):
        for token in tokens[len(kept):]:
            kept.append(work_out(token))
        total = 0
        for one in kept:
            total += one
            looked += 1
        tokens.append(total % 50)
    return tokens


prompt = [i * 7 % 50 for i in range(50)]

for n in range(0, 101, 10):
    write(prompt, n)
    print('@line count/tokens-worked-out', n, worked)
    print('@line count/kept-results-looked-at', n, looked)
answer = write(prompt, 100)[50:]
print('the answer begins', *answer[:10])
print('100 tokens after a prompt of 50:', worked, 'worked out,', looked, 'looked at')


import math


def looked_within(before, n, window):
    return sum(min(window, before + i) for i in range(n))


for window in [math.inf, 100, 20]:
    print(f'a window of {window}: {looked_within(50, 100, window)} looked at')
```

# Many at once, and the wait
A **request** is one prompt sent for one answer. A graphics card can carry several requests through the model in one **pass**, in about the time one would take. Requests that go together are a **batch**. You pay for the card's time, so a full batch makes each answer cheaper.

But a batch fills before it starts: the first to come waits for the last.

Sixteen requests come, one every 2 **ticks** of a made-up clock. A pass stands for a whole answer. We assume it takes 10 ticks, however many requests it carries. A request's **wait** runs from when it comes until its pass ends.

```diagram
across
title: A batch of four: the first to come waits for the fourth, and then for the pass
r1[request 1 comes]:::0 --> r4[request 4 comes]:::1
r4 --> pass[the pass: 10 ticks]:::2
pass --> done(all four answered):::3
```

The program's fault: a batch starts before its requests have come.

Decide which batch size waits least. Then mend it and run.

**In practice.** Some language model servers change the batch between one token and the next. When one answer ends, another request can take its place while the other answers are still being written.

> **Try it.** Mend `start`: the later of when the card is free and when the batch's last request came.

```python start batch.py id=cheap2-batch-py
PASS = 10  # ticks for one pass, whether it carries 1 request or 16: we assume so

came = [2 * i for i in range(16)]  # the tick at which each request came


def serve(size):
    free = 0  # the tick at which the card is next free
    card = 0  # how many ticks the card worked
    waited = 0  # every request's wait, added up
    for first in range(0, len(came), size):  # 0, then on by `size` each time
        batch = came[first:first + size]
        last = batch[-1]  # when the last request of the batch came: -1 is a list's last place
        start = free  # mend this
        free = start + PASS
        card += PASS
        for at in batch:
            waited += free - at  # from when it came until its pass ends
    return card, waited / len(came)  # two values handed back together, as a pair


for size in [1, 2, 4, 8, 16]:
    card, wait = serve(size)  # and taken apart again, a name for each
    print(f'batches of {size}: the card works {card} ticks, and the average wait is {wait}')
    print('@line ticks/of-the-card-for-each-request', size, card / len(came))
    print('@line ticks/average-wait', size, wait)
```
```python tests
def _pair(one):
    """A list of the two will do as well as a pair. Anything else stays as it is."""
    return tuple(one) if isinstance(one, list) else one


check('one at a time, they queue for the card', lambda: _pair(serve(1)), (160, 70))
check('in twos', lambda: _pair(serve(2)), (80, 32))
check('in fours', lambda: _pair(serve(4)), (40, 16))
check('in eights, the second batch waits for its last', lambda: _pair(serve(8)), (20, 17))
check('all sixteen wait for the last to come', lambda: _pair(serve(16)), (10, 25))
check('in threes, the last batch is one request', lambda: _pair(serve(3)), (60, 20.875))
check('in sixes, the last batch is four', lambda: _pair(serve(6)), (30, 15))
```
```done
The card's time for each request halves with every doubling, and the wait is shortest in the middle: one at a time they queue, and sixteen wait for the last to come. Ten ticks of every wait are the pass itself. That a pass takes as long full as empty is what we assumed, and a real one slows as it fills. Real servers also have other rules for when a batch starts, such as waiting a set time at most.
```
```python answer
PASS = 10

came = [2 * i for i in range(16)]


def serve(size):
    free = 0
    card = 0
    waited = 0
    for first in range(0, len(came), size):
        batch = came[first:first + size]
        last = batch[-1]
        start = max(free, last)
        free = start + PASS
        card += PASS
        for at in batch:
            waited += free - at
    return card, waited / len(came)


for size in [1, 2, 4, 8, 16]:
    card, wait = serve(size)
    print(f'batches of {size}: the card works {card} ticks, and the average wait is {wait}')
    print('@line ticks/of-the-card-for-each-request', size, card / len(came))
    print('@line ticks/average-wait', size, wait)
```

## Do not wait to be full
A batch need not wait to be full. Let it start as soon as the card is free and its first request has come, taking every request that has come by then, up to its size. While the card works, the next batch gathers.

Servers do much the same: a batch starts when the card comes free, and never waits for a set number.

> **Then.** Write `serve_free(size)`: the average wait, where each batch starts as soon as the card is free and its first request has come, and holds every request that came by then, up to `size`.

```python start free.py on
# There is no came[16], and Python stops where it is asked for one. `and` looks at what stands
# after it only where what stands before it is true: ask first whether a place is in the list.
def serve_free(size):
    return 0  # the average wait


for size in [1, 4, 16]:
    print(f'batches of up to {size}: the average wait is {serve_free(size)}')
```
```python tests
def _later():
    saved = came[:]
    try:
        came[:] = [at + 2 for at in saved]
        return serve_free(16)
    finally:
        came[:] = saved


def _apart():
    saved = came[:]
    try:
        came[:] = [47 * i for i in range(len(saved))]
        return serve_free(16)
    finally:
        came[:] = saved


check('up to 16', lambda: serve_free(16), 13.75)
check('up to 1 is as before', lambda: serve_free(1), serve(1)[1])
check('up to 4', lambda: serve_free(4), 17.5)
check('starting two ticks later leaves the wait unchanged', _later, 13.75)
check('where they come 47 ticks apart, each finds the card free and waits for its own pass alone', _apart, 10.0)
```
```done
Up to 16 at a time, and the average wait is 13.75 ticks. Even the best fixed size, five at a time, takes 14.25. The batch is as large as the queue happens to be. Held to four it takes 17.5, where full fours took 16: its first batch goes with one request alone, so it needs five passes in place of four.
```
```python answer
PASS = 10

came = [2 * i for i in range(16)]


def serve(size):
    free = 0
    card = 0
    waited = 0
    for first in range(0, len(came), size):
        batch = came[first:first + size]
        last = batch[-1]
        start = max(free, last)
        free = start + PASS
        card += PASS
        for at in batch:
            waited += free - at
    return card, waited / len(came)


for size in [1, 2, 4, 8, 16]:
    card, wait = serve(size)
    print(f'batches of {size}: the card works {card} ticks, and the average wait is {wait}')
    print('@line ticks/of-the-card-for-each-request', size, card / len(came))
    print('@line ticks/average-wait', size, wait)


def serve_free(size):
    free = 0
    waited = 0
    first = 0
    while first < len(came):
        start = max(free, came[first])
        end = first
        while end < len(came) and end - first < size and came[end] <= start:
            end += 1
        free = start + PASS
        for at in came[first:end]:
            waited += free - at
        first = end
    return waited / len(came)


for size in [1, 4, 16]:
    print(f'batches of up to {size}: the average wait is {serve_free(size)}')
```

# In time, and cheapest
Nothing is written for you here, and it takes all of this part.

Sixteen requests come, one every 2 ticks. Each has a prompt of 50 tokens and gets an answer of 51.

The card works out 10 tokens in a tick. So a pass takes a tenth of a tick for each token one answer needs worked out: each once with the cache, but for the last written, and all so far again for each new token without it. We assume a batch takes no longer than one request.

Each batch waits to be full. Waits are counted as in the last lesson.

Decide first: without the cache, does any batch size keep the average wait within 30 ticks? Then write it and run.

**In practice.** Servers for language models do both: they keep the cache, and they put requests together. Each saves something different. The cache saves work on every token, and the batch shares the card's time among many people.

> **Try it.** Write `best(target, kept)`: the largest batch of 1, 2, 4, 8 and 16 whose average wait is within `target`, or 0.

```python start intime.py id=cheap2-intime-py
CAME = [2 * i for i in range(16)]  # the tick at which each of the sixteen requests came

PROMPT = 50  # tokens in each prompt
ANSWER = 51  # tokens in each answer
SPEED = 10  # tokens the card works out in a tick
SIZES = [1, 2, 4, 8, 16]  # the batch sizes there are to choose from


# `kept` is True with the cache and False without it.
# `pass` is a word of Python's own, so what you call a pass needs another name.
def best(target, kept):
    return 0  # write this, and whatever it needs


print('with the cache, within 30 ticks: batches of', best(30, True))
print('with the cache, within 20 ticks: batches of', best(20, True))
print('without it, within 30 ticks: batches of', best(30, False))
```
```python tests
check('with the cache, within 30 ticks', lambda: best(30, True), 16)
check('with the cache, within 20 ticks, where every batch waits to be full', lambda: best(20, True), 8)
check('with the cache, within 16 and a half', lambda: best(16.5, True), 4)
check('with the cache, within 12: none', lambda: best(12, True), 0)
check('without it, within 30: none', lambda: best(30, False), 0)
check('without it one answer takes 382 and a half ticks: within 400', lambda: best(400, False), 16)
check('without it, within 390: none', lambda: best(390, False), 0)
check('without it the least wait is 397 and a half: within 397 and a quarter, none', lambda: best(397.25, False), 0)
check('no batch gives zero rather than False', lambda: best(12, True) is not False)
check('exactly 16 ticks is in time, and a pass with the cache is 10: the last token written is not worked out', lambda: best(16, True), 4)
```
```done
Without the cache one answer holds the card for 382 and a half ticks, and no batch brings the wait anywhere near 30. With it, all sixteen at once wait 25 ticks and use the card least. First the work is not done twice, then requests go together, and how long somebody may wait says how many.
```
```python answer
CAME = [2 * i for i in range(16)]

PROMPT = 50
ANSWER = 51
SPEED = 10
SIZES = [1, 2, 4, 8, 16]


# The tokens worked out for one answer.
def work(kept):
    if kept:
        return PROMPT + ANSWER - 1
    return sum(PROMPT + i for i in range(ANSWER))


def wait(size, kept):
    ticks = work(kept) / SPEED
    free = 0
    waited = 0
    for first in range(0, len(CAME), size):
        batch = CAME[first:first + size]
        free = max(free, batch[-1]) + ticks
        for at in batch:
            waited += free - at
    return waited / len(CAME)


def best(target, kept):
    largest = 0
    for size in SIZES:
        if wait(size, kept) <= target:
            largest = size
    return largest


print('with the cache, within 30 ticks: batches of', best(30, True))
print('with the cache, within 20 ticks: batches of', best(20, True))
print('without it, within 30 ticks: batches of', best(30, False))
```

## The quickest
`best` took the largest batch within a target. Without a target, which batch size gives the least wait of all?

> **Then.** Write `quickest(kept)`: the batch size, of 1, 2, 4, 8 and 16, whose average wait is the least, the smaller one where two are as quick.

```python start quickest.py on
def quickest(kept):
    return 1  # the batch size with the least average wait


print('with the cache, the quickest batches are of', quickest(True))
print('without it, of', quickest(False))
```
```python tests
def _wait(size, kept):
    """The average wait, worked out here, whatever yours is called."""
    tokens = PROMPT + ANSWER - 1 if kept else sum(PROMPT + i for i in range(ANSWER))
    free = waited = 0
    for first in range(0, len(CAME), size):
        batch = CAME[first:first + size]
        free = max(free, batch[-1]) + tokens / SPEED
        waited += sum(free - at for at in batch)
    return waited / len(CAME)


def _as_quick():
    saved = CAME[:]
    try:
        CAME[:] = [base + i for base in range(0, 4000, 1000)
                   for i in (0, 0, 5, 5)]
        return quickest(True)
    finally:
        CAME[:] = saved


check('with the cache', lambda: quickest(True), min(SIZES, key=lambda size: _wait(size, True)))
check('without it', lambda: quickest(False), min(SIZES, key=lambda size: _wait(size, False)))
check('2 and 4 tie for least wait, so choose 2', _as_quick, 2)
```
```done
Without the cache the passes are so long that the largest batch is quickest: the requests would only queue for the card anyway. With it, a middling batch wins.
```
```python answer
CAME = [2 * i for i in range(16)]

PROMPT = 50
ANSWER = 51
SPEED = 10
SIZES = [1, 2, 4, 8, 16]


# The tokens worked out for one answer.
def work(kept):
    if kept:
        return PROMPT + ANSWER - 1
    return sum(PROMPT + i for i in range(ANSWER))


def wait(size, kept):
    ticks = work(kept) / SPEED
    free = 0
    waited = 0
    for first in range(0, len(CAME), size):
        batch = CAME[first:first + size]
        free = max(free, batch[-1]) + ticks
        for at in batch:
            waited += free - at
    return waited / len(CAME)


def best(target, kept):
    largest = 0
    for size in SIZES:
        if wait(size, kept) <= target:
            largest = size
    return largest


print('with the cache, within 30 ticks: batches of', best(30, True))
print('with the cache, within 20 ticks: batches of', best(20, True))
print('without it, within 30 ticks: batches of', best(30, False))


def quickest(kept):
    return min(SIZES, key=lambda size: wait(size, kept))


print('with the cache, the quickest batches are of', quickest(True))
print('without it, of', quickest(False))
```
