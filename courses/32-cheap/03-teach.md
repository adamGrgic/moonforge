workspace: cheap | Making models fast and cheap
project: cheap3 | 3 · Teach it, or tell it
joins: running | Running models

# A long prompt is paid for each time
A model knows nothing of your task until you tell it. What you send is the **prompt**: instructions, some worked **examples** of a question with its answer, and then the real question. Examples can help. A test says whether these do.

But a model remembers nothing between requests, so every request carries the whole prompt again.

Most people rent no card. They pay a seller who runs the model, by the **token**: a word, or a piece of one. Each token read is billed, and each written costs more.

Say a token read costs 1 and a token written costs 4. The prices are made up.

A request here is instructions of 30 tokens, examples of 40 tokens each, a question of 20, and an answer of 10.

**In practice.** Some services charge separately for the tokens a model reads and those it writes. Examples sent with every question add to the bill each time, though a service may charge less for words it has already read.

> **Try it.** Write `bill(examples, requests)`: what that many requests cost, each with that many examples in its prompt.

```python start told.py id=cheap3-told-py
READ = 1  # what one token read costs
WRITE = 4  # what one token written costs

INSTRUCTIONS = 30  # tokens
EXAMPLE = 40  # tokens in each example
QUESTION = 20
ANSWER = 10


def bill(examples, requests):
    return 0  # write this


print('one request with no examples:', bill(0, 1))
print('one request with 20 examples:', bill(20, 1))
print('a thousand requests a day for 30 days, with 20 examples:', bill(20, 30000))
for requests in range(0, 1001, 100):  # 0, 100, 200 and so on to 1000
    print('@line bill/no-examples', requests, bill(0, requests))
    print('@line bill/5-examples', requests, bill(5, requests))
    print('@line bill/20-examples', requests, bill(20, requests))
```
```python tests
check('one request, no examples: 50 read and 10 written', lambda: bill(0, 1), 90)
check('one request with 1 example', lambda: bill(1, 1), 130)
check('one request with 20 examples', lambda: bill(20, 1), 890)
check('ten requests with 3 examples', lambda: bill(3, 10), 2100)
check('no requests', lambda: bill(20, 0), 0)
check('a thousand a day for 30 days, with 20', lambda: bill(20, 30000), 26700000)
```
```done
Twenty examples make each request cost about ten times as much, and they are paid for again every time. Many sellers charge less for the start of a prompt that repeats, since they can keep what was worked out for it, as the last part did. Less, but still every time.
```
```python answer
READ = 1
WRITE = 4

INSTRUCTIONS = 30
EXAMPLE = 40
QUESTION = 20
ANSWER = 10


def bill(examples, requests):
    read = INSTRUCTIONS + examples * EXAMPLE + QUESTION
    return requests * (read * READ + ANSWER * WRITE)


print('one request with no examples:', bill(0, 1))
print('one request with 20 examples:', bill(20, 1))
print('a thousand requests a day for 30 days, with 20 examples:', bill(20, 30000))
for requests in range(0, 1001, 100):
    print('@line bill/no-examples', requests, bill(0, requests))
    print('@line bill/5-examples', requests, bill(5, requests))
    print('@line bill/20-examples', requests, bill(20, requests))
```

## A prompt the seller keeps
Every request here begins with the same instructions and examples. Some sellers keep what reading them made, as a later course, Serving models, shows, and charge a tenth for those tokens when a request begins with them again. The first request pays in full.

| Token | Price |
|---|---:|
| read | 1 |
| read again, kept | 0.1 |
| written | 4 |

> **Then.** Write `bill_kept(examples, requests)`: as `bill`, but after the first request the instructions and examples are read at a tenth of the price.

```python start kept.py on
def bill_kept(examples, requests):
    # the instructions and examples cost a tenth after the first request
    return bill(examples, requests)


print('30 000 requests with 20 examples:', bill(20, 30000), 'in full,')
print('and', bill_kept(20, 30000), 'with the prompt kept')
```
```python tests
def _whole(cost):
    """A bill to the nearest whole number. Where there is none it stays None."""
    return None if cost is None else round(cost)


check('one request pays in full', lambda: bill_kept(20, 1), float(bill(20, 1)))
check('two requests', lambda: _whole(bill_kept(20, 2)), round(bill(20, 1) + (30 + 800) * 0.1 + 20 + 40))
check('no requests', lambda: bill_kept(5, 0), 0.0)
check('a month of them', lambda: _whole(bill_kept(20, 30000)), round(bill(20, 1) + 29999 * (83 + 20 + 40)))
```
```done
With the prompt kept, a request of 20 examples costs 143 in place of 890, and its examples cost 80 in place of 800. It changes the next two lessons' sum: telling stays cheap far longer. With 20 examples or fewer a told request then costs 143 or less, below a taught one at 180, and teaching never pays.
```
```python answer
READ = 1
WRITE = 4

INSTRUCTIONS = 30
EXAMPLE = 40
QUESTION = 20
ANSWER = 10


def bill(examples, requests):
    read = INSTRUCTIONS + examples * EXAMPLE + QUESTION
    return requests * (read * READ + ANSWER * WRITE)


print('one request with no examples:', bill(0, 1))
print('one request with 20 examples:', bill(20, 1))
print('a thousand requests a day for 30 days, with 20 examples:', bill(20, 30000))
for requests in range(0, 1001, 100):
    print('@line bill/no-examples', requests, bill(0, requests))
    print('@line bill/5-examples', requests, bill(5, requests))
    print('@line bill/20-examples', requests, bill(20, requests))


def bill_kept(examples, requests):
    if requests == 0:
        return 0
    again = (INSTRUCTIONS + examples * EXAMPLE) * READ * 0.1 + QUESTION * READ + ANSWER * WRITE
    return bill(examples, 1) + (requests - 1) * again


print('30 000 requests with 20 examples:', bill(20, 30000), 'in full,')
print('and', bill_kept(20, 30000), 'with the prompt kept')
```

# Teaching is paid for once
The other way is to teach the model, which is called **fine-tuning**. Your examples are run through the model many times. Each time its weights, the numbers it is made of, are moved a little, so that it learns your task. Here we assume it then does the task with no examples in the prompt. Test that on fresh questions.

How many examples teaching takes depends on the task. Say 500, of 40 tokens each, gone through 3 times. Each time through, a token costs 20. The whole is paid once.

After it a request is short: instructions of 30 tokens and a question of 20 to read, and 10 to write. But a model of your own often costs more for each token: say 2 to read and 8 to write.

**In practice.** Some services charge for fine-tuning a model and then for each use of it. If the model learns the form of answer you want, you may be able to leave examples out of later prompts.

> **Try it.** Write `taught(requests)`: the whole bill, which is the teaching and then that many requests.

```python start taught.py id=cheap3-taught-py
# Telling: the usual model, with 20 examples in every prompt, as the last lesson counted.
def told(requests):
    return requests * ((30 + 20 * 40 + 20) * 1 + 10 * 4)


EXAMPLES = 500  # how many examples it is taught with: what we say this task takes
EXAMPLE = 40  # tokens in each
PASSES = 3  # how many times they are gone through
TEACH = 20  # what one token taught costs

READ = 2  # with a model of your own: what one token read costs
WRITE = 8  # and one written
INSTRUCTIONS = 30
QUESTION = 20
ANSWER = 10


# With no `return` it would give None, and Python stops where one None is taken from another.
def taught(requests):
    return 0  # write this


print('the teaching, paid once:', taught(0))
print('one request after it:', taught(1) - taught(0))
print('1000 requests told:', told(1000), 'and taught:', taught(1000))
for requests in range(0, 1001, 100):
    print('@line bill/told', requests, told(requests))
    print('@line bill/taught', requests, taught(requests))
```
```python tests
check('the teaching alone: 500 examples of 40 tokens, 3 times, at 20', lambda: taught(0), 1200000)
check('one request after it: 50 read at 2 and 10 written at 8', lambda: taught(1) - taught(0), 180)
check('the teaching and one request', lambda: taught(1), 1200180)
check('the teaching and 1000 requests', lambda: taught(1000), 1380000)
```
```done
A request now costs 180 where it cost 890, and 1,200,000 was paid before the first one. After 1000 requests telling is still the cheaper, but its line climbs faster. The next lesson finds where they meet. Some sellers bill a model of your own by the hour, used or not: then that is the price to put in. Teaching changes how a model answers: its form, its tone, a kind of task. It can take in facts too, but less surely than a prompt that holds them. A taught model may still get a taught fact wrong, cannot say where it is from, and must be taught again when one changes. Facts that change belong in Retrieval.
```
```python answer
def told(requests):
    return requests * ((30 + 20 * 40 + 20) * 1 + 10 * 4)


EXAMPLES = 500
EXAMPLE = 40
PASSES = 3
TEACH = 20

READ = 2
WRITE = 8
INSTRUCTIONS = 30
QUESTION = 20
ANSWER = 10


def taught(requests):
    once = EXAMPLES * EXAMPLE * PASSES * TEACH
    each = (INSTRUCTIONS + QUESTION) * READ + ANSWER * WRITE
    return once + requests * each


print('the teaching, paid once:', taught(0))
print('one request after it:', taught(1) - taught(0))
print('1000 requests told:', told(1000), 'and taught:', taught(1000))
for requests in range(0, 1001, 100):
    print('@line bill/told', requests, told(requests))
    print('@line bill/taught', requests, taught(requests))
```

## Taught again
A handbook changes. When it does, the model must be taught again, and the teaching is paid again. Say the handbook changes every 30 days.

> **Then.** Write `taught_for(per_day, days)`: the bill for so many days at so many requests a day, the teaching paid at the start of every 30 days, the first included.

```python start again.py on
import math  # Python's own mathematics. math.ceil(1.2) is 2: the next whole number up


def taught_for(per_day, days):
    return taught(per_day * days)  # and taught again every 30 days


print('a year at 1000 a day: taught', taught_for(1000, 365), 'and told', told(365000))
```
```python tests
check('one month', lambda: taught_for(1000, 30), taught(30000))
check('31 days is two teachings', lambda: taught_for(100, 31), 2 * 1200000 + 3100 * 180)
check('a year', lambda: taught_for(1000, 365), 13 * 1200000 + 365000 * 180)
```
```done
A year is 13 teachings, 15.6 million, beside 65.7 million for the requests: still far cheaper than 325 million told. Taught again often, it pays only where requests are many.
```
```python answer
def told(requests):
    return requests * ((30 + 20 * 40 + 20) * 1 + 10 * 4)


EXAMPLES = 500
EXAMPLE = 40
PASSES = 3
TEACH = 20

READ = 2
WRITE = 8
INSTRUCTIONS = 30
QUESTION = 20
ANSWER = 10


def taught(requests):
    once = EXAMPLES * EXAMPLE * PASSES * TEACH
    each = (INSTRUCTIONS + QUESTION) * READ + ANSWER * WRITE
    return once + requests * each


print('the teaching, paid once:', taught(0))
print('one request after it:', taught(1) - taught(0))
print('1000 requests told:', told(1000), 'and taught:', taught(1000))
for requests in range(0, 1001, 100):
    print('@line bill/told', requests, told(requests))
    print('@line bill/taught', requests, taught(requests))


import math


def taught_for(per_day, days):
    teachings = math.ceil(days / 30)
    once = EXAMPLES * EXAMPLE * PASSES * TEACH
    each = (INSTRUCTIONS + QUESTION) * READ + ANSWER * WRITE
    return teachings * once + per_day * days * each


print('a year at 1000 a day: taught', taught_for(1000, 365), 'and told', told(365000))
```

# Where the two lines cross
Telling costs nothing to begin with, and much for each request. Teaching costs much to begin with, and little for each request.

Drawn against the number of requests, each bill is a straight line. Where the two **cross**, teaching becomes the cheaper. Where both answer well enough, take the lower bill for the requests you expect.

A short prompt changes it. With few examples, a request that is told can cost less than one that was taught. Then the lines never cross.

The program has both bills from the last two lessons.

Decide first: with 2 examples in the prompt, from how many requests is teaching the cheaper? Then write it and run.

**In practice.** The point where the two bills are equal is called the break-even point. A change in the price of teaching or the price of each request can move it.

> **Try it.** Write `crossing(examples)`: the first number of requests at which the taught bill is the lower of the two, or the word `'never'`.

```python start cross.py id=cheap3-cross-py
# The bill for telling, with that many examples in every prompt.
def told(examples, requests):
    return requests * ((30 + examples * 40 + 20) * 1 + 10 * 4)


# The bill for teaching: 500 examples of 40 tokens, 3 times, at 20, and short requests after.
def taught(requests):
    return 500 * 40 * 3 * 20 + requests * ((30 + 20) * 2 + 10 * 8)


def crossing(examples):
    # Ask first what one request costs each way. Then count the requests up until taught is lower.
    return 0  # write this


for requests in range(0, 3001, 250):
    print('@line bill-with-20-examples/told', requests, told(20, requests))
    print('@line bill-with-20-examples/taught', requests, taught(requests))
for examples in [0, 2, 3, 5, 10, 20, 40]:
    first = crossing(examples)
    if first == 'never':
        print(examples, 'examples: teaching is never the cheaper')
    else:
        print(examples, 'examples: teaching is the cheaper from', first, 'requests')
        print('@line requests-before-teaching-wins', examples, first)
```
```python tests
check('with 20 examples', lambda: crossing(20), 1691)
check('with 10 examples', lambda: crossing(10), 3871)
check('with 5 examples', lambda: crossing(5), 10910)
check('with 40 examples', lambda: crossing(40), 795)
check('with 3 the two bills are equal at 40000, so teaching is the lower from the next', lambda: crossing(3), 40001)
check('with 2 examples a told request costs 170 and a taught one 180', lambda: crossing(2), 'never')
check('with no examples', lambda: crossing(0), 'never')
check('with 40,000 examples one told request costs 1,600,090, more than all the teaching: from the first', lambda: crossing(40000), 1)
```
```done
With 20 examples teaching is the cheaper from 1,691 requests, with 3 from 40,001, and with 2 never. Where a seller charges less for a prompt that repeats, telling costs less than was counted here, and the crossing comes later or never. And some of what teaching costs is on no bill: the examples have to be gathered, and it is done again when a better model comes. The bill is the last thing to compare, as the next lesson says.
```
```python answer
def told(examples, requests):
    return requests * ((30 + examples * 40 + 20) * 1 + 10 * 4)


def taught(requests):
    return 500 * 40 * 3 * 20 + requests * ((30 + 20) * 2 + 10 * 8)


def crossing(examples):
    # Where a told request costs no more than a taught one, the taught bill never catches up.
    if told(examples, 1) <= taught(1) - taught(0):
        return 'never'
    requests = 1
    while taught(requests) >= told(examples, requests):
        requests += 1
    return requests


for requests in range(0, 3001, 250):
    print('@line bill-with-20-examples/told', requests, told(20, requests))
    print('@line bill-with-20-examples/taught', requests, taught(requests))
for examples in [0, 2, 3, 5, 10, 20, 40]:
    first = crossing(examples)
    if first == 'never':
        print(examples, 'examples: teaching is never the cheaper')
    else:
        print(examples, 'examples: teaching is the cheaper from', first, 'requests')
        print('@line requests-before-teaching-wins', examples, first)
```

## When prices fall
Prices for reading tokens have fallen over the years, and may again. Each fall makes telling cheaper, and the crossing moves away.

> **Then.** Write `crossing_at(examples, read)`: as `crossing`, where a token read for a told request costs `read` in place of 1. The taught bill stays as it is.

```python start prices.py on
def crossing_at(examples, read):
    return crossing(examples)  # with reading at `read` a token, for told requests


for read in [1, 0.5, 0.25]:
    print(f'reading at {read}: from {crossing_at(20, read)} requests')
```
```python tests
def _told(examples, requests, read):
    return requests * ((30 + examples * 40 + 20) * read + 10 * 4)


def _from(examples, read):
    if _told(examples, 1, read) <= taught(1) - taught(0):
        return 'never'
    requests = 1
    while taught(requests) >= _told(examples, requests, read):
        requests += 1
    return requests


check('at the price of before', lambda: crossing_at(20, 1), crossing(20))
check('at half', lambda: crossing_at(20, 0.5), _from(20, 0.5))
check('at a quarter', lambda: crossing_at(20, 0.25), _from(20, 0.25))
check('cheap enough, never', lambda: crossing_at(2, 0.25), 'never')
check('with 20 examples and reading at a tenth, a told request costs 125 and a taught one 180', lambda: crossing_at(20, 0.1), 'never')
from fractions import Fraction
check('with 5 examples at 0.56 a told request costs 180, as a taught one does: never', lambda: crossing_at(5, Fraction(56, 100)), 'never')
```
```done
Halve the price of reading, and teaching must wait for more than twice as many requests; at a quarter, nearly ten times as many. A sum made once is made again when prices change.
```
```python answer
def told(examples, requests):
    return requests * ((30 + examples * 40 + 20) * 1 + 10 * 4)


def taught(requests):
    return 500 * 40 * 3 * 20 + requests * ((30 + 20) * 2 + 10 * 8)


def crossing(examples):
    # Where a told request costs no more than a taught one, the taught bill never catches up.
    if told(examples, 1) <= taught(1) - taught(0):
        return 'never'
    requests = 1
    while taught(requests) >= told(examples, requests):
        requests += 1
    return requests


for requests in range(0, 3001, 250):
    print('@line bill-with-20-examples/told', requests, told(20, requests))
    print('@line bill-with-20-examples/taught', requests, taught(requests))
for examples in [0, 2, 3, 5, 10, 20, 40]:
    first = crossing(examples)
    if first == 'never':
        print(examples, 'examples: teaching is never the cheaper')
    else:
        print(examples, 'examples: teaching is the cheaper from', first, 'requests')
        print('@line requests-before-teaching-wins', examples, first)


def crossing_at(examples, read):
    told_one = (30 + examples * 40 + 20) * read + 10 * 4
    if told_one <= taught(1) - taught(0):
        return 'never'
    requests = 1
    while taught(requests) >= requests * told_one:
        requests += 1
    return requests


for read in [1, 0.5, 0.25]:
    print(f'reading at {read}: from {crossing_at(20, read)} requests')
```

# Good enough, in time, then cheapest
Nothing is written for you here, and it takes the whole course.

Your assistant answers questions from a staff handbook. Four ways of running it were tried on 100 questions with known answers, and timed. Each has its `name`, how many it got `right`, its ticks in the `queue` and the `pass`, what is paid `once`, and for `each` request.

The rule has three steps, in order:

1. It gets at least `least` of the 100 right.
2. Its answer comes within `limit` ticks of the asking, queue and pass together.
3. Of the ways left, take the lowest bill for the requests you expect. Of equal bills, take either.

Decide first: the small model is the cheapest by far. Is it chosen? Then write it and run.

**In practice.** To compare two models for a handbook assistant, try both on the same questions with known answers. Among those that answer well enough, compare how long they take and what they cost.

> **Try it.** Write `choose(ways, requests, least, limit)`: the name of the way that wins, or `'none'`.

```python start choose.py id=cheap3-choose-py
# Four ways to run the handbook's assistant, as they were measured.
# small: a smaller model. told: 20 examples in the prompt. batched: taught, and in large batches.
# Each is a table: way['right'] is what stands under that name. Python stops at a name not there.
WAYS = [
    {'name': 'small', 'right': 84, 'queue': 2, 'pass': 4, 'once': 0, 'each': 70},
    {'name': 'told', 'right': 94, 'queue': 6, 'pass': 14, 'once': 0, 'each': 890},
    {'name': 'taught', 'right': 92, 'queue': 6, 'pass': 10, 'once': 1200000, 'each': 180},
    {'name': 'batched', 'right': 92, 'queue': 40, 'pass': 10, 'once': 1200000, 'each': 60},
]


# Leave `ways` as it was given. To take values out of a list while a loop goes through it skips
# some. And Python stops where it is asked for the smallest of a list with nothing in it.
def choose(ways, requests, least, limit):
    return 'none'  # write this


for requests in [1000, 10000]:
    won = choose(WAYS, requests, 90, 30)
    print(requests, 'requests, at least 90 right, within 30 ticks:', won)
```
```python tests
def _way(name, right, queue, ticks, once, each):
    return {'name': name, 'right': right, 'queue': queue, 'pass': ticks, 'once': once, 'each': each}


def _after(ways):
    """The names in the list that was handed over, as it is afterwards."""
    choose(ways, 10, 60, 10)
    return [way['name'] for way in ways]


_FEW = [_way('x', 50, 1, 1, 0, 1), _way('y', 70, 5, 5, 100, 1), _way('z', 70, 5, 5, 0, 20)]
_EDGE = [_way('a', 90, 20, 10, 0, 5), _way('b', 99, 1, 1, 0, 9)]
check('1,000 requests: the small model is not good enough, and told is the lower bill', lambda: choose(WAYS, 1000, 90, 30), 'told')
check('10,000 requests: the large batches are too slow, and taught is the lower bill', lambda: choose(WAYS, 10000, 90, 30), 'taught')
check('the two bills cross between 1,690 and 1,691', lambda: [choose(WAYS, n, 90, 30) for n in [1690, 1691]], ['told', 'taught'])
check('where 80 of 100 will do, the small model wins', lambda: choose(WAYS, 10000, 80, 30), 'small')
check('where 60 ticks will do, the large batches win at 10,000', lambda: choose(WAYS, 10000, 90, 60), 'batched')
check('the queue counts: 40 and 10 are not within 45', lambda: choose(WAYS, 10000, 90, 45), 'taught')
check('where none is good enough', lambda: choose(WAYS, 1000, 95, 30), 'none')
check('where none is in time', lambda: choose(WAYS, 1000, 90, 15), 'none')
check('exactly enough right, and exactly in time, pass', lambda: choose(_EDGE, 10, 90, 30), 'a')
check('another list, 4 requests', lambda: choose(_FEW, 4, 60, 10), 'z')
check('the same list, 10 requests', lambda: choose(_FEW, 10, 60, 10), 'y')
check('the list it was given is left as it was', lambda: _after([_FEW[1], _FEW[0], _FEW[2]]), ['y', 'x', 'z'])
```
```done
The small model costs least and is never chosen here: 84 of 100 is not good enough. The large batches cost less too, and are too slow once the queue is counted. So decide what a good answer must do, and how long somebody can wait. Try the smallest and cheapest that passes both. Only then compare the bills of what is left.
```
```python answer
WAYS = [
    {'name': 'small', 'right': 84, 'queue': 2, 'pass': 4, 'once': 0, 'each': 70},
    {'name': 'told', 'right': 94, 'queue': 6, 'pass': 14, 'once': 0, 'each': 890},
    {'name': 'taught', 'right': 92, 'queue': 6, 'pass': 10, 'once': 1200000, 'each': 180},
    {'name': 'batched', 'right': 92, 'queue': 40, 'pass': 10, 'once': 1200000, 'each': 60},
]


def choose(ways, requests, least, limit):
    won = 'none'
    lowest = None
    for way in ways:
        if way['right'] < least or way['queue'] + way['pass'] > limit:
            continue
        bill = way['once'] + way['each'] * requests
        if lowest is None or bill < lowest:
            lowest = bill
            won = way['name']
    return won


for requests in [1000, 10000]:
    won = choose(WAYS, requests, 90, 30)
    print(requests, 'requests, at least 90 right, within 30 ticks:', won)
```

## All that pass, in order
One name hides the rest. Whoever decides may want to see every way that passes, the cheapest first, to weigh what the numbers leave out.

> **Then.** Write `ranked(ways, requests, least, limit)`: the names of every way that passes the first two steps, the lowest bill first.

```python start ranked.py on
# sorted(rows, key=cost) gives a new list, the row with the smallest cost(row) first, and rows
# that cost the same in the order they had. rows.sort() changes the list it is given: leave
# `ways` as it was. Where two bills are equal, the way that stands first in `ways` comes first.
def ranked(ways, requests, least, limit):
    return []  # the names of the ways that pass, the cheapest first


print('1000 requests:', ranked(WAYS, 1000, 90, 30))
print('10 000 requests:', ranked(WAYS, 10000, 90, 30))
```
```python tests
def _way(name, once, each):
    return {'name': name, 'right': 90, 'queue': 1, 'pass': 1, 'once': once, 'each': each}


def _after(ways):
    """The names in the list that was handed over, as it is afterwards."""
    ranked(ways, 10, 90, 30)
    return [way['name'] for way in ways]


# At 10 requests c and a both cost 100, and b costs 50.
_TIED = [_way('c', 0, 10), _way('b', 0, 5), _way('a', 100, 0)]
check('1000 requests', lambda: ranked(WAYS, 1000, 90, 30), ['told', 'taught'])
check('10 000 requests', lambda: ranked(WAYS, 10000, 90, 30), ['taught', 'told'])
check('the first is the chosen one', lambda: (ranked(WAYS, 10000, 90, 60) or [])[:1], [choose(WAYS, 10000, 90, 60)])
check('none pass', lambda: ranked(WAYS, 1000, 99, 30), [])
check('queue and pass count together: 40 and 10 are not within 45', lambda: ranked(WAYS, 10000, 90, 45), ['taught', 'told'])
check('and exactly in time passes: 40 and 10 are within 50', lambda: ranked(WAYS, 10000, 90, 50), ['batched', 'taught', 'told'])
check('where two bills are equal, the one that stands first in the list', lambda: ranked(list(_TIED), 10, 90, 30), ['b', 'c', 'a'])
check('the list it was given is left as it was', lambda: _after(list(_TIED)), ['c', 'b', 'a'])
```
```done
At 1000 requests telling wins and teaching is second; at 10 000 they swap. The batched way never shows within 30 ticks: its queue alone is 40.
```
```python answer
WAYS = [
    {'name': 'small', 'right': 84, 'queue': 2, 'pass': 4, 'once': 0, 'each': 70},
    {'name': 'told', 'right': 94, 'queue': 6, 'pass': 14, 'once': 0, 'each': 890},
    {'name': 'taught', 'right': 92, 'queue': 6, 'pass': 10, 'once': 1200000, 'each': 180},
    {'name': 'batched', 'right': 92, 'queue': 40, 'pass': 10, 'once': 1200000, 'each': 60},
]


def choose(ways, requests, least, limit):
    won = 'none'
    lowest = None
    for way in ways:
        if way['right'] < least or way['queue'] + way['pass'] > limit:
            continue
        bill = way['once'] + way['each'] * requests
        if lowest is None or bill < lowest:
            lowest = bill
            won = way['name']
    return won


for requests in [1000, 10000]:
    won = choose(WAYS, requests, 90, 30)
    print(requests, 'requests, at least 90 right, within 30 ticks:', won)


def ranked(ways, requests, least, limit):
    passed = [way for way in ways if way['right'] >= least and way['queue'] + way['pass'] <= limit]
    passed = sorted(passed, key=lambda way: way['once'] + way['each'] * requests)
    return [way['name'] for way in passed]


print('1000 requests:', ranked(WAYS, 1000, 90, 30))
print('10 000 requests:', ranked(WAYS, 10000, 90, 30))
```
