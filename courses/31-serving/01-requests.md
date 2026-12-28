workspace: serving | Serving models
project: serve1 | 1 · One request, then many
joins: running | Running models

# Two clocks
## Read, then write
A language model answers in two stages. It **reads** the whole prompt in one pass. Then it **writes** the answer one token at a time, each a pass of its own. Making models fast and cheap counted both.

Whoever waits watches two clocks:

- **the time to the first token**: the read, and one step of writing. Until then the screen is empty.
- **the whole time**: the read, and one step for every token written.

This charges the first token a step, to keep the sums plain. In a real model the read itself gives it.

Reading is fast, thousands of tokens a second. Writing is slow, tens. At 5000 and 40:

| Prompt, in tokens | First token after, seconds |
|---:|---:|
| 50 | 0.04 |
| 1000 | 0.23 |
| 5000 | 1.03 |
| 20000 | 4.03 |

A long prompt delays the start, a long answer the end.

**In practice.** A chat service can show the first words while the model is still writing. That is why tests of language model servers measure time to first token separately from the time for the whole answer.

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

## A prompt read before
Many requests begin the same way: the same long instructions, the same document asked about again. What reading them made can be kept, and a prompt that begins with something already read reads only the rest.

Serving software keeps what was read of recent prompts, and services charge less for the part of a prompt found there. For a long document asked about many times, that saves most of the wait for the first token.

> **Then.** Write `first_token_cached(prompt, cached, reads, writes)`: as `first_token`, where the first `cached` tokens of the prompt were read before and are not read again.

```python start cached.py on
def first_token_cached(prompt, cached, reads, writes):
    """Seconds to the first token, where the first `cached` tokens need no reading."""
    return first_token(prompt, reads, writes)


print('the paper, asked again:', round(first_token_cached(20000, 19900, 5000, 40), 3), 's')
```
```python tests
check('the paper asked about again', lambda: round(first_token_cached(20000, 19900, 5000, 40), 3), 0.045)
check('nothing kept is as before', lambda: first_token_cached(20000, 0, 5000, 40), first_token(20000, 5000, 40))
check('all of it kept', lambda: first_token_cached(1000, 1000, 5000, 40), 1 / 40)
```
```done
Four seconds became a twentieth of one. The answer still takes as long to write: only the first clock is helped.
```
```python answer
def first_token(prompt, reads, writes):
    return prompt / reads + 1 / writes


def whole(prompt, answer, reads, writes):
    return prompt / reads + answer / writes



def first_token_cached(prompt, cached, reads, writes):
    return first_token(prompt - cached, reads, writes)
```

# Many at once
One pass of the model can write the next token for many requests at once: a **batch**. The card is built for that, and a pass for one request leaves most of it idle.

A pass costs a fixed part, and a little more for each request in it:

`pass = fixed + each · batch`, in milliseconds.

So a larger batch writes more tokens a second in all, which is its **throughput**. But every request in it waits for the longer pass, which is its **latency**. One is bought with the other, and serving is choosing where to stand.

**In practice.** A language model server can put several requests through the model together. A larger batch can raise the number of tokens written each second, while making each person wait longer between tokens.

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
check('the fixed part alone takes longer than that', lambda: largest(10, 20, 2), 0)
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
```python answer divided-at-once
def step(batch, fixed, each):
    return fixed + each * batch


def throughput(batch, fixed, each):
    return batch / step(batch, fixed, each) * 1000


def largest(limit, fixed, each):
    return max(0, (limit - fixed) // each)
```
```python fails below-nothing
def step(batch, fixed, each):
    return fixed + each * batch


def throughput(batch, fixed, each):
    return batch / step(batch, fixed, each) * 1000


def largest(limit, fixed, each):
    return (limit - fixed) // each
```

## Answers of different lengths
A batch whose requests stay together until all are done waits for its longest answer: a request of 10 tokens beside one of 200 holds its place for 200 passes, and writes nothing in 190 of them.

Better: let a new request into a place as soon as one finishes, between one pass and the next. Then no place stands empty while requests wait.

This is called continuous batching, and servers for language models do it. With answers of very different lengths it can serve several times the requests on the same card. Here it is not quite twice.

> **Then.** Write `static_passes(answers, batch)`: the passes to serve these answers in order, in groups of `batch` that stay together; and `continuous_passes(answers, batch)`: the same, where a waiting request takes a place as soon as one is free.

```python start continuous.py on
def static_passes(answers, batch):
    """Passes, groups of `batch` served in order, each until its longest answer is done."""
    return 0


def continuous_passes(answers, batch):
    """Passes, where a waiting request takes a place as soon as one comes free."""
    return 0


answers = [200, 10, 10, 10, 200, 10, 10, 10]
for batch in (1, 2, 4, 8):
    print(f'batches of {batch}: {static_passes(answers, batch):3} passes together,'
          f' {continuous_passes(answers, batch):3} letting new ones in')
```
```python tests
check('together, in twos', lambda: static_passes([200, 10, 10, 10, 200, 10, 10, 10], 2), 420)
check('letting new ones in, in twos', lambda: continuous_passes([200, 10, 10, 10, 200, 10, 10, 10], 2), 230)
check('letting new ones in, in fours', lambda: continuous_passes([200, 10, 10, 10, 200, 10, 10, 10], 4), 210)
check('one at a time, the same', lambda: (static_passes([3, 1, 1], 1), continuous_passes([3, 1, 1], 1)), (5, 5))
check('a short batch at the end', lambda: static_passes([3, 1, 1, 1], 2), 4)
check('one long, three short', lambda: continuous_passes([3, 1, 1, 1], 2), 3)
check('fewer requests than places', lambda: continuous_passes([1], 4), 1)
```
```done
In twos, 420 passes became 230 on the same card: the short answers no longer wait beside the long ones.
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



def static_passes(answers, batch):
    return sum(max(answers[at:at + batch]) for at in range(0, len(answers), batch))


def continuous_passes(answers, batch):
    waiting, places, passes = list(answers), [], 0
    while waiting or places:
        while waiting and len(places) < batch:
            places.append(waiting.pop(0))
        passes += 1
        places = [left - 1 for left in places if left > 1]
    return passes
```
```python answer when-each-place-is-free
def static_passes(answers, batch):
    passes = 0
    for first in range(0, len(answers), batch):
        passes += max(answers[first:first + batch])
    return passes


def continuous_passes(answers, batch):
    free = [0] * batch
    for answer in answers:
        at = free.index(min(free))
        free[at] += answer
    return max(free)
```
```python fails no-place-ever-empty
import math


def static_passes(answers, batch):
    return sum(max(answers[at:at + batch]) for at in range(0, len(answers), batch))


def continuous_passes(answers, batch):
    return max(max(answers), math.ceil(sum(answers) / batch))
```

# The slowest in a hundred
## Percentiles
A service answers most requests in 100 ms, and a few in 2 seconds. Its mean is about 140 ms, which describes nobody: most were faster, and some far slower.

So latency is said in **percentiles**. Put the times in order. The 50th percentile, **p50**, is the time half the requests stayed within. **p99** is the time 99 in 100 stayed within: the slow ones, short of the very worst.

To find it among `n` times, sort them, and take the one at place `p · n / 100`, rounded up, counting from 1.

Whoever sends many requests meets the slow ones often. So a promise is made as "p99 under 500 ms", and not as a mean.

**In practice.** A web page may need answers from several services before it can open. One slow answer can hold up the whole page. That is one reason people running services watch p99 as well as the mean.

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
check('p25 of four is the quickest', lambda: percentile([5, 1, 9, 3], 25), 1)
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

## A page of many requests
A page that waits for many requests is as slow as the slowest of them. One request stays within p99 with a chance of 0.99. Where none depends on another, the chance that all `n` on a page stay within it is `0.99ⁿ`: a 0.99 for each, multiplied together. So the chance that at least one is beyond it is `1 - 0.99ⁿ`.

| Requests on the page | Chance that one is beyond p99 |
|---:|---:|
| 1 | 0.01 |
| 10 | 0.10 |
| 50 | 0.39 |
| 100 | 0.63 |

> **Then.** Write `beyond(n, p)`: the chance that at least one of `n` requests, none depending on another, is beyond the `p`th percentile.

```python start beyond.py on
def beyond(n, p):
    """The chance that at least one of n requests is slower than the p-th percentile."""
    return 0.0


for n in (1, 10, 50, 100):
    print(f'{n:3} requests: {beyond(n, 99):.2f}')
```
```python tests
check('one request', lambda: round(beyond(1, 99), 6), 0.01)
check('a hundred', lambda: round(beyond(100, 99), 3), 0.634)
check('p50 and two requests', lambda: beyond(2, 50), 0.75)
check('beyond the very worst, never', lambda: beyond(1000, 100), 0.0)
```
```done
A page of a hundred meets a p99 request nearly two times in three. So a service that many pages call is held to p99.9 or more.
```
```python answer
import math


def percentile(times, p):
    ordered = sorted(times)
    place = max(1, math.ceil(p * len(ordered) / 100))
    return ordered[place - 1]



def beyond(n, p):
    return 1 - (p / 100) ** n
```

# On your own: the batch that keeps a promise
## Only the card given
This part ends without a program to begin from.

A card reads 5000 tokens a second. One pass writes a token for each request of a batch, and takes `20 + 2 · batch` milliseconds. A request is a pair: the tokens of its prompt, and the tokens of its answer.

Write three things:

- `seconds(request, batch)`: the whole time of a request served in a batch of that size, counted as in Two clocks.
- `p95(requests, batch)`: the time that 95 in 100 of these requests stay within, found as in the lesson before.
- `largest(requests, promise)`: the largest batch, up to 64, at which that p95 is within the promise, in seconds. 0 if none is.

**In practice.** To choose a batch size, try requests like those the service receives, with short and long answers among them. Measure p95 at each size. A single request of average length cannot tell you how long the slow ones take.

> **Try it.** Write them, and print `p95` of `[(100, 50)] * 19 + [(100, 500)]`. Does it see the one long answer? Decide, then run.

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

## What the promise costs
The largest batch within the promise says how many tokens a second the card serves while keeping it. A stricter promise is a smaller batch, and fewer tokens in all.

> **Then.** Write `served(requests, promise)`: the tokens a second, over all requests, of a pass at the largest batch that keeps the promise, or 0 if none does. A pass takes `20 + 2 · batch` milliseconds and writes one token for each request in it.

```python start served.py on
def served(requests, promise):
    """Tokens a second at the largest batch whose p95 keeps the promise, or 0."""
    return 0.0


twenty = [(100, 50)] * 19 + [(100, 500)]
for promise in (1.0, 2.0, 5.0, 100.0):
    print(f'a promise of {promise:5} s: {served(twenty, promise):6.1f} tokens a second')
```
```python tests
_twenty = [(100, 50)] * 19 + [(100, 500)]
check('within 2 seconds', lambda: round(served(_twenty, 2.0), 1), round(9 * 1000 / 38, 1))
check('within 5', lambda: round(served(_twenty, 5.0), 1), round(39 * 1000 / 98, 1))
check('no batch is that fast', lambda: served(_twenty, 1.0), 0.0)
```
```done
Within 2 seconds the card serves 237 tokens a second; within 5, 398. Whoever writes the promise also decides how many cards are bought.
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



def served(requests, promise):
    batch = largest(requests, promise)
    return 1000 * batch / (20 + 2 * batch) if batch else 0.0
```
