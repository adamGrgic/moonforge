workspace: systems | System design
project: sd4 | 4 · When things fail

# Try again, but gently
## Back off
A request failed. Try again? Often that helps. But if a server is down because it has too much to do, and ten thousand clients all try again at once, it never gets up.

So wait **twice as long** each time: 1 s, 2 s, 4 s, up to a limit. This is backoff.

And still all come back in the same second, since all failed in the same second. So wait a **random** time up to that. It is called jitter.

- Once `wait` is written, compare the two bars: the same clients, with and without.

**In practice.** Tries multiply. If an app, the service it asks and the service behind that each try three times, the database at the end can be asked 27 times for one request. Look up retry storm. Often only one of them should try again.

> **Try it.** Write `wait(attempt, jitter)`: attempt 0 waits up to 1 second, 1 up to 2, and never more than 30.

```python start again.py
import random


def wait(attempt, jitter=True):
    return 1.0


def arrivals(jitter):
    random.seed(1)
    seconds = [0] * 32
    for _ in range(1000):
        now = 0
        for attempt in range(2, 6):
            now += wait(attempt, jitter)
            if now < 32:
                seconds[int(now)] += 1
    return seconds


print('@bars together', arrivals(False))
print('@bars spread-out', arrivals(True))
```
```python tests
check('without chance', lambda: [wait(n, False) for n in range(7)], [1, 2, 4, 8, 16, 30, 30])
random.seed(4)
check('with chance: never above', lambda: all(0 <= wait(3) <= 8 for _ in range(500)))
check('and all over', lambda: min(wait(3) for _ in range(500)) < 1 and max(wait(3) for _ in range(500)) > 7)
check('the longest waits are spread as well, and not all 30', lambda: len({wait(12) for _ in range(200)}) > 10)
check('the worst second is far lighter', lambda: max(arrivals(True)) < max(arrivals(False)) * 0.7)
```
```done
Two lines that have kept many a service standing. And only a few tries: after that, say that it failed.
```
```python answer
import random


def wait(attempt, jitter=True):
    most = min(30, 2 ** attempt)
    return random.uniform(0, most) if jitter else most


def arrivals(jitter):
    random.seed(1)
    seconds = [0] * 32
    for _ in range(1000):
        now = 0
        for attempt in range(2, 6):
            now += wait(attempt, jitter)
            if now < 32:
                seconds[int(now)] += 1
    return seconds
```

## Within a budget
A caller waits for an answer only so long. Of the tries it would make, only those whose waits fit in that time are worth making.

> **Then.** Write `tries_within(budget)`: how many attempts, from attempt 0 and without jitter, have waits that together come to at most `budget` seconds.

```python start budget.py on
def tries_within(budget):
    """How many waits, without jitter, fit in budget seconds together."""
    return 0


for budget in (5, 30, 60):
    print(f'{budget} seconds: {tries_within(budget)} tries')
```
```python tests
check('none fits in nothing', lambda: tries_within(0), 0)
check('one second, one try', lambda: tries_within(1), 1)
check('three seconds, two', lambda: tries_within(3), 2)
check('a minute: 1, 2, 4, 8 and 16, then 30 would pass it', lambda: tries_within(60), 5)
check('a second more, and that one fits', lambda: tries_within(61), 6)
```
```done
Five tries in a minute, and the last of them waits sixteen seconds. Past that the caller has gone, and a sixth try only adds load to a service already struggling.
```
```python answer
import random


def wait(attempt, jitter=True):
    most = min(30, 2 ** attempt)
    return random.uniform(0, most) if jitter else most


def arrivals(jitter):
    random.seed(1)
    seconds = [0] * 32
    for _ in range(1000):
        now = 0
        for attempt in range(2, 6):
            now += wait(attempt, jitter)
            if now < 32:
                seconds[int(now)] += 1
    return seconds


print('@bars together', arrivals(False))
print('@bars spread-out', arrivals(True))

def tries_within(budget):
    total, attempt = 0, 0
    while total + wait(attempt, False) <= budget:
        total += wait(attempt, False)
        attempt += 1
    return attempt


for budget in (5, 30, 60):
    print(f'{budget} seconds: {tries_within(budget)} tries')
```

# Twice must be as once
## Keyed
You press Pay, and the answer never comes. Was it paid? You cannot know: the request may have got lost, **or the answer**. So the client tries again, and perhaps pays twice.

Over a network nothing can be done *exactly once*. It can be done at least once, so make doing it again **harmless**. That is called idempotent.

The client gives each payment a number of its own, and sends the same one when it tries again. The server remembers what it answered.

```diagram
down
title: A payment with a key: the same key again is answered as the first time, and the money moves once
pay[A payment, key k1]:::0 --> seen{Seen k1 before?}:::1
seen --> move(No: pay, keep the answer):::2
seen --> again[Yes, same amount: the kept answer]:::3
seen --> conflict[Yes, another amount: conflict]:::4
```

**In practice.** HTTP calls a request idempotent when repeating it has the same intended effect as making it once. Fetching a page is an example. Sending a form that places an order may need extra care to meet that rule.

> **Try it.** Write `pay`. The same key gets the same answer, and the money moves once. The same key with another amount is a mistake: say `'conflict'`.

```python start once.py
class Bank:
    def __init__(self):
        self.balance = 100
        self.seen = {}

    def pay(self, key, amount):
        self.balance -= amount
        return f'paid, {self.balance} left'


bank = Bank()
print(bank.pay('k1', 30))
print(bank.pay('k1', 30), '(the same one, tried again)')
print(bank.pay('k2', 30))
```
```python tests
def play():
    b = Bank()
    return [b.pay('a', 30), b.pay('a', 30), b.pay('b', 30), b.pay('a', 30), b.pay('a', 99), b.balance]
def after():
    b = Bank()
    return [b.pay('a', 30), b.pay('a', 99), b.pay('a', 30)]
check('tried again and again', play, ['paid, 70 left', 'paid, 70 left', 'paid, 40 left', 'paid, 70 left', 'conflict', 40])
check('a conflict does not change what the key was answered', after, ['paid, 70 left', 'conflict', 'paid, 70 left'])
```
```done
Setting a value is harmless twice, adding to it is not. Wherever you can, set.
```
```python answer
class Bank:
    def __init__(self):
        self.balance = 100
        self.seen = {}

    def pay(self, key, amount):
        if key in self.seen:
            had, said = self.seen[key]
            return said if had == amount else 'conflict'
        self.balance -= amount
        said = f'paid, {self.balance} left'
        self.seen[key] = (amount, said)
        return said
```

# Stop asking
## Open, shut, half
A service you need is down. Every request to it waits 10 seconds and fails. Soon all your own workers are waiting, and now **you** are down too. So failures spread.

A **circuit breaker** does what the fuse at home does. After 3 failures in a row it opens, and for a while answers "no" at once, without asking. Then it lets **one** through to see. Does that work? It closes again. If not, it waits once more.

```diagram
down
title: A breaker: shut while calls work, open after too many fail, and half open to try once more
shut[Shut: calls go through]:::0 -- too many fail --> open(Open: answer at once):::3
open -- rested --> half(Half open: one call tries):::1
half --> works(It works: shut again):::0
half --> fails(It fails: open again):::3
works -.-> shut
fails -.-> open
```

**In practice.** A shop can keep selling while its recommendations are unavailable. This is called graceful degradation. If a payment request has already gone out and no answer comes back, the shop must find out whether it went through.

> **Try it.** Write `call(work, now)`. While open it gives `'open'` and does no work. It stays open for `rest` seconds after the last failure.

```python start breaker.py
class Breaker:
    def __init__(self, limit=3, rest=10):
        self.limit, self.rest = limit, rest
        self.failed, self.opened = 0, None            # since when it is open

    def call(self, work, now):
        try:
            return work()
        except Exception:
            return 'failed'


def broken():
    raise OSError('down')


b = Breaker()
for now in range(0, 16):
    work = broken if now < 12 else lambda: 'fine'
    print(now, b.call(work, now))
```
```python tests
def play():
    b, asked, said = Breaker(3, 10), [0], []
    def down():
        asked[0] += 1
        raise OSError()
    for now in (0, 1, 2, 3, 8, 13, 14):
        said.append(b.call(down, now))
    said.append(b.call(lambda: 'fine', 24))
    said.append(b.call(down, 25))
    said.append(b.call(lambda: 'fine', 26))
    return said, asked[0]
def calls(b, *each):
    def fails():
        raise OSError()
    return [b.call((lambda: 'fine') if works else fails, now) for now, works in each]
check('three failures open it: called at 0, 1, 2, 3 and 8', lambda: play()[0][:5], ['failed', 'failed', 'failed', 'open', 'open'])
check('at 13 one goes through and fails, and at 14 it is open again', lambda: play()[0][5:7], ['failed', 'open'])
check('at 24 one goes through and works, and it is shut: one failure at 25 does not open it', lambda: play()[0][7:], ['fine', 'failed', 'fine'])
check('while it is open the service is not asked: how often it was asked and failed', lambda: play()[1], 5)
check('three in a row, and not three in all', lambda: calls(Breaker(3, 10), (0, False), (1, False), (2, True), (3, False), (4, False), (5, True)), ['failed', 'failed', 'fine', 'failed', 'failed', 'fine'])
check('a limit of 1 and a rest of 5: called at 0, 3 and 7', lambda: calls(Breaker(1, 5), (0, False), (3, True), (7, True)), ['failed', 'open', 'fine'])
```
```done
Failing quickly is kinder than failing slowly: to those who ask, and to the one who is trying to get up.
```
```python answer
class Breaker:
    def __init__(self, limit=3, rest=10):
        self.limit, self.rest = limit, rest
        self.failed, self.opened = 0, None

    def call(self, work, now):
        if self.opened is not None and now - self.opened < self.rest:
            return 'open'
        try:
            said = work()
        except Exception:
            self.failed += 1
            if self.failed >= self.limit:
                self.opened = now
            return 'failed'
        self.failed, self.opened = 0, None
        return said
```
```python answer once-more-than-rest-has-passed
class Breaker:
    def __init__(self, limit=3, rest=10):
        self.limit, self.rest = limit, rest
        self.failed, self.opened = 0, None

    def call(self, work, now):
        if self.opened is not None and now - self.opened <= self.rest:
            return 'open'
        try:
            said = work()
        except Exception:
            self.failed += 1
            if self.failed >= self.limit:
                self.opened = now
            return 'failed'
        self.failed, self.opened = 0, None
        return said
```

# Not so fast
## Tokens drip in
One client sends ten thousand requests a second, by mistake or on purpose. The others suffer. So each gets a limit.

A **token bucket** allows short bursts. It holds up to 10 tokens, and 5 a second drip in. Each request takes one. If there is none, the answer is "too many, try later".

No clock has to tick for it. When a request comes, work out how much has dripped in since the last one.

**In practice.** If ten servers each keep a separate token bucket for the same caller, that caller can get ten times the intended limit. The servers can share one bucket per caller instead, at the cost of extra communication.

> **Try it.** Write `allow(now)`: `True` where there is a token to take, and `False` where the answer is "too many".

```python start bucket.py
class Bucket:
    def __init__(self, room=10, rate=5):
        self.room, self.rate = room, rate
        self.tokens, self.last = room, 0.0

    def allow(self, now):
        # what has dripped in since the last time, up to what there is room for
        return True


b = Bucket()
for tenth in range(0, 60):
    now = tenth / 10
    allowed = sum(b.allow(now) for _ in range(2))          # twenty a second
    print('@line allowed', now, allowed)
```
```python tests
def burst():
    b = Bucket(10, 5)
    return sum(b.allow(0.0) for _ in range(50))
check('a burst of ten', burst, 10)
def later():
    b = Bucket(10, 5)
    for _ in range(10):
        b.allow(0.0)
    return [b.allow(0.1), b.allow(0.2), b.allow(0.2), sum(b.allow(1.2) for _ in range(20))]
check('then as fast as it drips', later, [False, True, False, 5])
def idle():
    b = Bucket(10, 5)
    b.allow(0.0)
    return sum(b.allow(1000.0) for _ in range(50))
check('it never holds more than it has room for', idle, 10)
def impatient():
    b = Bucket(10, 5)
    for _ in range(10):
        b.allow(0.0)
    return [b.allow(0.05), b.allow(0.1), b.allow(0.15)]
check('what dripped in is counted once, however often it is asked: empty at 0, asked at 0.05, 0.1 and 0.15', impatient, [False, False, False])
def small():
    b = Bucket(3, 1)
    return [sum(b.allow(0.0) for _ in range(8)), sum(b.allow(2.0) for _ in range(8))]
check('room for 3, and 1 a second: how many go at 0, and at 2', small, [3, 2])
```
```done
429 is what HTTP answers for too many requests. Say "429, try again in 2 seconds", and good clients will. The bad ones cost you almost nothing.
```
```python answer
class Bucket:
    def __init__(self, room=10, rate=5):
        self.room, self.rate = room, rate
        self.tokens, self.last = room, 0.0

    def allow(self, now):
        self.tokens = min(self.room, self.tokens + (now - self.last) * self.rate)
        self.last = now
        if self.tokens >= 1 - 1e-9:
            self.tokens -= 1
            return True
        return False
```

## A bucket each
One bucket for everybody lets one busy caller spend what the others needed. A bucket each keeps every caller to their own rate.

> **Then.** Write `allow_for(buckets, who, now)`: the bucket of `who`, made new where there is none, asked whether it allows now.

```python start each.py on
def allow_for(buckets, who, now):
    """Asks the bucket of who, made the first time who comes."""
    return True


buckets = {}
greedy = sum(allow_for(buckets, 'greedy', 0) for _ in range(20))
quiet = sum(allow_for(buckets, 'quiet', 0) for _ in range(3))
print('greedy got', greedy, 'of 20, and quiet', quiet, 'of 3')
```
```python tests
check('a new caller has a full bucket', lambda: (lambda b: sum(allow_for(b, 'a', 0) for _ in range(12)))({}), 10)
check('one caller does not empty another', lambda: (lambda b: [sum(allow_for(b, 'a', 0) for _ in range(12)), allow_for(b, 'b', 0)])({}), [10, True])
check('a bucket is kept', lambda: (lambda b: (allow_for(b, 'a', 0), len(b))[1])({}), 1)
```
```done
The greedy caller got its ten and no more, and the quiet one all three. Shared things are kept fair this way: by the caller, the key or the address, each its own bucket.
```
```python answer
class Bucket:
    def __init__(self, room=10, rate=5):
        self.room, self.rate = room, rate
        self.tokens, self.last = room, 0.0

    def allow(self, now):
        self.tokens = min(self.room, self.tokens + (now - self.last) * self.rate)
        self.last = now
        if self.tokens >= 1 - 1e-9:
            self.tokens -= 1
            return True
        return False


b = Bucket()
for tenth in range(0, 60):
    now = tenth / 10
    allowed = sum(b.allow(now) for _ in range(2))          # twenty a second
    print('@line allowed', now, allowed)

def allow_for(buckets, who, now):
    if who not in buckets:
        buckets[who] = Bucket()
    return buckets[who].allow(now)


buckets = {}
greedy = sum(allow_for(buckets, 'greedy', 0) for _ in range(20))
quiet = sum(allow_for(buckets, 'quiet', 0) for _ in range(3))
print('greedy got', greedy, 'of 20, and quiet', quiet, 'of 3')
```

# How many nines?
## Count the nines
"It is up 99.9% of the time." That is 8.8 hours down in a year. Each nine more is ten times less, and usually costs more than the last.

- **One after another**: a request needs the web server, the service and the database. All must be up, so the chances **multiply**. Three of 99.9% give 99.7%.
- **Side by side**: either of two will do. It is down only when both are. Two of 99% give 99.99%.

That is, if they fail for different reasons. Two copies in one building share its power cable.

**In practice.** A service level agreement can promise a certain share of time working and offer credit if the service falls short. Read how it counts time down and which interruptions it leaves out.

> **Try it.** Write `chain(parts)`, `either(parts)` and `hours(up)`, the hours down in a year of 8,760.

```python start nines.py
def chain(parts):
    return 1.0


def either(parts):
    return 1.0


def hours(up):
    return 0.0


one = chain([0.999, 0.999, 0.99])
two = chain([0.999, 0.999, either([0.99, 0.99])])
print('one database: ', round(hours(one), 1), 'hours down a year')
print('two databases:', round(hours(two), 1), 'hours')
```
```python tests
check('three in a chain', lambda: round(chain([0.999] * 3), 6), 0.997003)
check('either of two', lambda: round(either([0.99, 0.99]), 6), 0.9999)
check('any of three, not alike', lambda: round(either([0.9, 0.8, 0.5]), 6), 0.99)
check('three nines', lambda: round(hours(0.999), 2), 8.76)
check('a chain of nothing', lambda: chain([]), 1.0)
```
```done
Find the weakest link, and double that one. The others can wait.
```
```python answer
def chain(parts):
    out = 1.0
    for one in parts:
        out *= one
    return out


def either(parts):
    down = 1.0
    for one in parts:
        down *= 1 - one
    return 1 - down


def hours(up):
    return (1 - up) * 8760
```

## Say it in nines
0.999 is said as three nines. The time down is then 0.001: 1, divided by ten three times. How often you can divide by ten before you are below the time down is the number of nines.

On a machine `1 - 0.999` comes out a hair more than 0.001, and then 0.999 seems to lack its third nine. Allow for a hair, such as `1e-9`.

> **Then.** Write `nines(up)`: the whole number of nines, so 0.999 and 0.9995 are both 3.

```python start nines2.py on
import math


def nines(up):
    """The whole number of nines in a share of time up."""
    return 0


print('one database:', nines(one), 'nines; two:', nines(two), 'nines')
```
```python tests
check('three nines', lambda: nines(0.999), 3)
check('not yet four', lambda: nines(0.9995), 3)
check('two', lambda: nines(0.99), 2)
check('0.998 is short of three', lambda: nines(0.998), 2)
check('0.959: a 9 further on is none of them', lambda: nines(0.959), 1)
check('up half the time has none', lambda: nines(0.5), 0)
```
```done
The second database bought a nine. Each nine more is ten times less time down, and usually costs more than the one before it.
```
```python answer
def chain(parts):
    out = 1.0
    for one in parts:
        out *= one
    return out


def either(parts):
    down = 1.0
    for one in parts:
        down *= 1 - one
    return 1 - down


def hours(up):
    return (1 - up) * 8760


one = chain([0.999, 0.999, 0.99])
two = chain([0.999, 0.999, either([0.99, 0.99])])
print('one database: ', round(hours(one), 1), 'hours down a year')
print('two databases:', round(hours(two), 1), 'hours')

import math


def nines(up):
    return math.floor(-math.log10(1 - up) + 1e-9)


print('one database:', nines(one), 'nines; two:', nines(two), 'nines')
```

<!-- cell -->

Try again with care, make twice as once, stop asking what is down, keep each caller to a rate, and count what is left in nines. The last part puts all of it together in whole systems.
