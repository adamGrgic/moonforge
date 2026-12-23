workspace: serving | Serving models
project: serve1 | 1 · One request, then many
joins: running | Running models

# Two clocks
A language model answers in two stages. It **reads** the whole prompt in one pass. Then it **writes** the answer one token at a time, each a pass of its own. Language models shows why, and this course needs it first.

Whoever waits watches two clocks:

- **the time to the first token**: the read, and one step of writing. Until then the screen is empty.
- **the whole time**: the read, and one step for every token written.

This charges the first token a step, to keep the sums plain. In a real model the read itself gives it.

Reading is fast, thousands of tokens a second. Writing is slow, tens. A long prompt delays the start, and a long answer the end.

**In practice.** Chat services show an answer token by token as it is written, so a person reads the first words long before the last. That is why the time to the first token is measured on its own, apart from the whole time. A long document pasted into the prompt makes the start slower, just as here.

> **Try it.** Write `first_token(prompt, reads, writes)` and `whole(prompt, answer, reads, writes)`, in seconds. `reads` and `writes` are tokens a second.

```python start clocks.py
def first_token(prompt, reads, writes):
    """Seconds until the first token of the answer: the prompt is read, and one token written."""
    return 0.0


def whole(prompt, answer, reads, writes):
    """Seconds until the last token: the prompt is read, and every token of the answer written."""
    return 0.0


READS, WRITES = 5000, 40     # tokens a second
asked = (('a question', 50, 200), ('a long paper, summed up', 20000, 200), ('a story', 50, 2000))
for name, prompt, answer in asked:
    first, last = first_token(prompt, READS, WRITES), whole(prompt, answer, READS, WRITES)
    print(f'{name:24} first token after {first:5.2f} s, done after {last:6.2f} s')
```
```python tests
check('a question, its first token', lambda: first_token(50, 5000, 40), 0.035)
check('a question, the whole of it', lambda: whole(50, 200, 5000, 40), 5.01)
check('a long paper, its first token', lambda: first_token(20000, 5000, 40), 4.025)
check('a long paper, the whole of it', lambda: whole(20000, 200, 5000, 40), 9.0)
check('a story', lambda: whole(50, 2000, 5000, 40), 50.01)
check('an answer of one token ends with its first', lambda: whole(1000, 1, 2000, 10), 0.6)
```
```done
Whoever sends the paper waits four seconds for anything at all, and whoever asks for the story waits fifty for its end. They are different complaints, and they have different cures.
```
```python answer
def first_token(prompt, reads, writes):
    return prompt / reads + 1 / writes


def whole(prompt, answer, reads, writes):
    return prompt / reads + answer / writes
```

# Many at once
One pass of the model can write the next token for many requests at once: a **batch**. The card is built for that, and a pass for one request leaves most of it idle.

A pass costs a fixed part, and a little more for each request in it:

`pass = fixed + each · batch`, in milliseconds.

So a larger batch writes more tokens a second in all, which is its **throughput**. But every request in it waits for the longer pass, which is its **latency**. One is bought with the other, and serving is choosing where to stand.

**In practice.** Servers that run language models put many people's requests into one pass of the model, for this reason. Whoever runs one chooses how large a batch may grow. Larger serves more people on the same cards, and smaller keeps each answer quick.

> **Try it.** Write `throughput(batch, fixed, each)`, in tokens a second, and `largest(limit, fixed, each)`: the largest batch whose pass takes no more than `limit` milliseconds, or 0. How many times the throughput of one request does a batch of 64 have? Decide, then run.

```python start batch.py
def step(batch, fixed, each):
    """Milliseconds for one pass, which writes one token for every request of the batch."""
    return fixed + each * batch


def throughput(batch, fixed, each):
    """Tokens a second, over all the requests of the batch."""
    return 0.0


def largest(limit, fixed, each):
    """The largest batch whose pass takes no more than limit milliseconds, or 0 if none does."""
    return 1


FIXED, EACH = 20, 2
for batch in (1, 2, 4, 8, 16, 32, 64):
    print('@line throughput', batch, throughput(batch, FIXED, EACH))
    print(f'a batch of {batch:2}: each request gets a token every {step(batch, FIXED, EACH):3} ms,'
          f' and all together {throughput(batch, FIXED, EACH):6.1f} tokens a second')
print('for a token every 50 ms or sooner, at most', largest(50, FIXED, EACH), 'at once')
```
```python tests
check('one request', lambda: throughput(1, 20, 2), 1000 / 22)
check('32 at once', lambda: throughput(32, 20, 2), 32000 / 84)
check('another card', lambda: throughput(8, 10, 5), 160.0)
check('within 50 ms', lambda: largest(50, 20, 2), 15)
check('within 84 ms, to the millisecond', lambda: largest(84, 20, 2), 32)
check('within 83 ms', lambda: largest(83, 20, 2), 31)
check('no batch is that fast', lambda: largest(21, 20, 2), 0)
check('another card, within 40 ms', lambda: largest(40, 10, 5), 6)
```
```done
From 45 tokens a second for one request to 432 for a batch of 64, on the same card, while the pass each request waits for grows from 22 ms to 148. More in all, and slower for each.
```
```python answer
def step(batch, fixed, each):
    return fixed + each * batch


def throughput(batch, fixed, each):
    return 1000 * batch / step(batch, fixed, each)


def largest(limit, fixed, each):
    batch = 0
    while step(batch + 1, fixed, each) <= limit:
        batch += 1
    return batch
```

# The slowest in a hundred
A service answers most requests in 100 ms, and a few in 2 seconds. Its mean is about 140 ms, which describes nobody: most were faster, and some far slower.

So latency is said in **percentiles**. Put the times in order. The 50th percentile, **p50**, is the time half the requests stayed within. **p99** is the time 99 in 100 stayed within: the slow ones, short of the very worst.

To find it among `n` times, sort them, and take the one at place `p · n / 100`, rounded up, counting from 1.

Whoever sends many requests meets the slow ones often. So a promise is made as "p99 under 500 ms", and not as a mean.

**In practice.** Services that answer over a network are watched by their p50, p95 and p99, and promises to their users are often written that way. A mean hides the slow requests, and the slow ones are what people notice. A page that waits on many requests is held up by the slowest of them.

> **Try it.** Write `percentile(times, p)`. Two requests in a hundred are slow here. What will p90 be, and p99? Decide, then run.

```python start percentile.py
import math
import random


def percentile(times, p):
    """The time that p in a hundred of these stayed within."""
    return sum(times) / len(times)


random.seed(4)
quick = [random.gauss(100, 10) for _ in range(980)]
slow = [random.uniform(1500, 2500) for _ in range(20)]
times = quick + slow
random.shuffle(times)
print('the mean:', round(sum(times) / len(times)), 'ms')
for p in (50, 90, 99, 100):
    print(f'p{p}:', round(percentile(times, p)), 'ms')
```
```python tests
check('p50 of 1 to 100', lambda: percentile(list(range(1, 101)), 50), 50)
check('p99 of 1 to 100', lambda: percentile(list(range(1, 101)), 99), 99)
check('p100 is the slowest', lambda: percentile(list(range(1, 101)), 100), 100)
check('they need not come in order', lambda: percentile([5, 1, 9, 3], 50), 3)
check('rounded up', lambda: percentile([5, 1, 9, 3], 51), 5)
check('p95 of four', lambda: percentile([5, 1, 9, 3], 95), 9)
check('one stall in ten, p90', lambda: percentile([10] * 9 + [900], 90), 10)
check('one stall in ten, p91', lambda: percentile([900] + [10] * 9, 91), 900)
```
```done
Half the requests stay within p50. A percentile describes many requests, and promises nothing about the next one. But a page that makes a hundred requests, none depending on another, meets at least one beyond p99 with a chance of 1 - 0.99¹⁰⁰, about 63 in 100.
```
```python answer
import math


def percentile(times, p):
    ordered = sorted(times)
    place = max(1, math.ceil(p * len(ordered) / 100))
    return ordered[place - 1]
```

# On your own: the batch that keeps a promise
This part ends without a program to begin from.

A card reads 5000 tokens a second. One pass writes a token for each request of a batch, and takes `20 + 2 · batch` milliseconds. A request is a pair: the tokens of its prompt, and the tokens of its answer.

Write three things:

- `seconds(request, batch)`: the whole time of a request served in a batch of that size, counted as in Two clocks.
- `p95(requests, batch)`: the time that 95 in 100 of these requests stay within, found as in the lesson before.
- `largest(requests, promise)`: the largest batch, up to 64, at which that p95 is within the promise, in seconds. 0 if none is.

**In practice.** Whoever runs a model for many people makes this sum: how many requests may share a pass before the slow ones break the promise. The answer depends on the prompts and answers people really send. So it is worked out from requests that were measured, and not from one average request.

> **Try it.** Write them. Of twenty requests, one has an answer ten times as long as the others. Does p95 see it? Decide, then run.

```python start promise.py
# Nothing is given. Write seconds, p95 and largest, and try them out here.
```
```python tests
_twenty = [(100, 50)] * 19 + [(100, 500)]
check('one request alone', lambda: seconds((100, 50), 1), 1.12)
check('the same request in a batch of 32', lambda: seconds((100, 50), 32), 4.22)
check('a long prompt', lambda: seconds((20000, 200), 8), 11.2)
check('p95 does not see one in twenty', lambda: p95(_twenty, 1), 1.12)
check('p95 sees two in twenty', lambda: p95([(100, 50)] * 18 + [(100, 500)] * 2, 1), 11.02)
check('they need not come in order', lambda: p95([(100, 50)] * 18 + [(100, 500), (100, 50)], 4), 1.42)
check('of ten requests, p95 is the slowest', lambda: p95([(100, 50)] * 9 + [(100, 500)], 1), 11.02)
check('the largest batch within 2 seconds', lambda: largest(_twenty, 2.0), 9)
check('within 5 seconds', lambda: largest(_twenty, 5.0), 39)
check('never more than 64', lambda: largest(_twenty, 100.0), 64)
check('no batch is that fast', lambda: largest(_twenty, 1.0), 0)
check('at the promise is within it', lambda: largest([(0, 1000)], 22.0), 1)
```
```done
It does not: nineteen of twenty stayed within 1.12 seconds, and p95 asks no more than that. A promise is only as strict as its percentile, so read which one it names. The next parts of this course are not written yet.
```
```python answer
import math


def seconds(request, batch):
    prompt, answer = request
    return prompt / 5000 + answer * (20 + 2 * batch) / 1000


def p95(requests, batch):
    ordered = sorted(seconds(one, batch) for one in requests)
    return ordered[max(1, math.ceil(95 * len(ordered) / 100)) - 1]


def largest(requests, promise):
    for batch in range(64, 0, -1):
        if p95(requests, batch) <= promise:
            return batch
    return 0
```
