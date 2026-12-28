workspace: systems | System design
project: sd2 | 2 · From one machine to many

# Who takes the next one?
## Choose a server
One server is not enough, so there are several, and a **load balancer** in front that hands out the requests. By which rule?

- **In turn**: simple, and fair by count. But one long request blocks a server, and others queue behind it.
- **The one with the least to do**: best, but the balancer must know how busy each is.
- **Two at random, the better of them**: nearly as good, and it needs to ask only two.

The last is a small wonder. Look at the three numbers the program prints: the longest queue by each rule.

```diagram
down
title: Ask two: of two servers picked at random, the one with less to do
req[A request]:::0 --> pick(Two servers, at random):::1
pick --> a[Server 7: load 3]:::2
pick --> b[Server 12: load 9]:::2
a -- the lighter --> takes{Server 7 takes it}:::3
```

**In practice.** The last rule is known as the power of two choices. It also helps where several balancers work side by side: if each sent its next request to the least busy server, they could all pick the same one, and flood it.

> **Try it.** Write `least(load)` and `two(load)`: the place of the server chosen. `load` says how much each has to do. Whether `two` may draw the same server twice is up to you.

```python start balance.py
import random


def in_turn(load, n):
    return n % len(load)


def least(load):
    return 0


def two(load):
    return 0


def longest(way, servers=20, requests=4000):
    random.seed(2)
    load, most = [0.0] * servers, 0
    for n in range(requests):
        at = way(load, n)
        load[at] += random.choice([1, 1, 1, 1, 10])
        load = [max(0, one - 2.9 / servers) for one in load]
        most = max(most, max(load))
    return most


print('in turn ', round(longest(in_turn), 1))
print('least   ', round(longest(lambda load, n: least(load)), 1))
print('two     ', round(longest(lambda load, n: two(load)), 1))
```
```python tests
check('the least', lambda: least([3, 1, 2]), 1)
random.seed(3)
check('the better of two: hardly ever the busiest', lambda: [two([9, 1, 2, 3]) for _ in range(600)].count(0) < 90)
check('it asks two and not all: now and then neither is the least', lambda: 2 in {two([9, 1, 2, 3]) for _ in range(300)})
check('and not always the same', lambda: len({two([1, 1, 1, 1]) for _ in range(100)}) > 2)
check('two are nearly as good as all', lambda: longest(lambda l, n: two(l)) < longest(in_turn))
check('of three servers it asks two, not all three: now and then it misses the least', lambda: len({two([1, 2, 3]) for _ in range(200)}) > 1)
```
```done
A little knowledge goes a long way. You will meet "ask two" in caches and storage too.
```
```python answer
import random


def in_turn(load, n):
    return n % len(load)


def least(load):
    return min(range(len(load)), key=lambda i: load[i])


def two(load):
    return min(random.sample(range(len(load)), 2), key=lambda i: load[i])


def longest(way, servers=20, requests=4000):
    random.seed(2)
    load, most = [0.0] * servers, 0
    for n in range(requests):
        at = way(load, n)
        load[at] += random.choice([1, 1, 1, 1, 10])
        load = [max(0, one - 2.9 / servers) for one in load]
        most = max(most, max(load))
    return most
```
```python answer may-draw-the-same-twice
import random


def in_turn(load, n):
    return n % len(load)


def least(load):
    return load.index(min(load))


def two(load):
    a, b = random.randrange(len(load)), random.randrange(len(load))
    return a if load[a] <= load[b] else b


def longest(way, servers=20, requests=4000):
    random.seed(2)
    load, most = [0.0] * servers, 0
    for n in range(requests):
        at = way(load, n)
        load[at] += random.choice([1, 1, 1, 1, 10])
        load = [max(0, one - 2.9 / servers) for one in load]
        most = max(most, max(load))
    return most
```

# Keep it close
## The popular few
Most requests ask for the same few things. So keep those close by, in memory: a **cache**. What is asked for and found there is a **hit**, 1 ms. What is not found is a miss, and takes the long way, 100 ms.

`time = hits · 1 + misses · 100`

Read it well: from 98% hits to 99% **halves** the misses, and takes a third off the time. The last few matter most. And if the cache dies, the database gets fifty times its usual load at once.

**In practice.** A browser can keep pictures it has already fetched. A content delivery network keeps copies of files near the people asking for them. Both can save a trip to the site's own server.

> **Try it.** Write `mean(hit_rate)`, and `rate(asked, room)`: the share of hits when only the most popular `room` things are kept. `asked` says how often each is asked for.

```python start cache.py
def mean(hit_rate, hit=1, miss=100):
    return 0.0


def rate(asked, room):
    return 0.0


# the n-th most popular is asked for 1/n as often as the first: so it is with words, pages and films
asked = [1 / n for n in range(1, 10_001)]
for percent in range(0, 101, 5):
    print('@line hits', percent, rate(asked, percent * 100))
    print('@line ms', percent, mean(rate(asked, percent * 100)))
print('a cache for 1 in 100 things:', round(rate(asked, 100), 2), 'of all requests')
```
```python tests
check('98 in a hundred', lambda: round(mean(0.98), 2), 2.98)
check('99', lambda: round(mean(0.99), 2), 1.99)
check('half of four', lambda: rate([10, 5, 3, 2], 2), 0.75)
check('in any order', lambda: rate([2, 10, 3, 5], 2), 0.75)
check('one thing in a hundred', lambda: round(rate(asked, 100), 2), 0.53)
```
```done
One in a hundred things, and half of all requests never reach the database.
```
```python answer
def mean(hit_rate, hit=1, miss=100):
    return hit_rate * hit + (1 - hit_rate) * miss


def rate(asked, room):
    return sum(sorted(asked, reverse=True)[:room]) / sum(asked)


asked = [1 / n for n in range(1, 10_001)]
```

## Room for a share
The sum goes the other way too: how much room does the cache need, to answer a given share of requests from memory?

> **Then.** Write `room_for(asked, wanted)`: the fewest of the most popular things whose requests come to at least `wanted` of all.

```python start room.py on
def room_for(asked, wanted):
    """How many of the most popular things to keep, to answer `wanted` of all requests."""
    return 0


for wanted in (0.5, 0.8, 0.9):
    print(f'{wanted:.0%} of requests: keep {room_for(asked, wanted)} of {len(asked)} things')
```
```python tests
check('half', lambda: rate(asked, room_for(asked, 0.5)) >= 0.5)
check('and one fewer is not enough', lambda: rate(asked, room_for(asked, 0.5) - 1) < 0.5)
check('in any order, and exactly enough is enough', lambda: room_for([2, 10, 3, 5], 0.75), 2)
check('all of them for all', lambda: room_for([1, 1, 1], 1), 3)
check('nothing for nothing', lambda: room_for([3, 2, 1], 0), 0)
```
```done
Half of all requests from 75 things, four fifths from about 1,400, nine tenths from nearly 3,800: each step up costs far more room than the last. That curve is why caches are sized for a share, not for everything.
```
```python answer
def mean(hit_rate, hit=1, miss=100):
    return hit_rate * hit + (1 - hit_rate) * miss


def rate(asked, room):
    return sum(sorted(asked, reverse=True)[:room]) / sum(asked)


# the n-th most popular is asked for 1/n as often as the first: so it is with words, pages and films
asked = [1 / n for n in range(1, 10_001)]
for percent in range(0, 101, 5):
    print('@line hits', percent, rate(asked, percent * 100))
    print('@line ms', percent, mean(rate(asked, percent * 100)))
print('a cache for 1 in 100 things:', round(rate(asked, 100), 2), 'of all requests')

def room_for(asked, wanted):
    total, got = sum(asked), 0
    for room, one in enumerate(sorted(asked, reverse=True)):
        if got >= wanted * total:
            return room
        got += one
    return len(asked)


for wanted in (0.5, 0.8, 0.9):
    print(f'{wanted:.0%} of requests: keep {room_for(asked, wanted)} of {len(asked)} things')
```

# When what is kept is old
## How old may it be
The price changes in the database, and the cache still has the old one. There are two hard things in computing, people say, and this is one.

- **Let it expire** after a minute. Simple, and for up to a minute wrong.
- **Throw it out** when you write. Write the database first, then delete it from the cache. Not change it there: two writers might cross, and leave the older value.

And when a popular thing expires, a thousand requests miss at once, and all run to the database. Let **one** go, and the others wait for it.

**In practice.** A website can tell a browser how long a saved file stays fresh. This is part of HTTP caching. Giving a changed file a new name lets the page ask for the new copy straight away.

> **Try it.** Write `get` and `set` of this store. `self.reads` counts how often the database was read. What is exactly `keeps` seconds old may count as still good or as too old.

```python start stale.py
class Store:
    def __init__(self, keeps=60):
        self.database, self.cache = {}, {}
        self.keeps, self.reads = keeps, 0

    def read_database(self, key):
        self.reads += 1
        return self.database.get(key)

    def get(self, key, now):
        # in the cache, and not older than `keeps`? Else read, and keep it with the time
        return self.read_database(key)

    def set(self, key, value, now):
        self.database[key] = value


s = Store()
s.set('price', 10, 0)
print([s.get('price', t) for t in (0, 1, 2)], 'reads:', s.reads)
```
```python tests
def play():
    s = Store(60)
    s.set('p', 10, 0)
    a = [s.get('p', 0), s.get('p', 30)], s.reads
    s.set('p', 12, 31)
    b = s.get('p', 32), s.reads
    s.database['p'] = 99                 # somebody changed it behind our back
    c = [s.get('p', 40), s.get('p', 93)], s.reads
    return a, b, c
def five():
    s = Store(5)
    s.set('p', 1, 0)
    said = [s.get('p', 0)]
    s.database['p'] = 2
    return said + [s.get('p', 3), s.get('p', 9)]
check('kept: asked at 0 and 30 seconds, and the database read once', lambda: play()[0], ([10, 10], 1))
check('thrown out: set to 12, asked again, and read a second time', lambda: play()[1], (12, 2))
check('expired: changed in the database alone, asked 8 and 61 seconds after it was read, and read a third time', lambda: play()[2], ([12, 99], 3))
check('one that keeps things 5 seconds: asked at 0, 3 and 9', five, [1, 1, 2])
check('what is not there', lambda: Store().get('x', 0), None)
```
```done
Always ask: how old may this be? For a like count an hour is fine, for a bank balance nothing is.
```
```python answer
class Store:
    def __init__(self, keeps=60):
        self.database, self.cache = {}, {}
        self.keeps, self.reads = keeps, 0

    def read_database(self, key):
        self.reads += 1
        return self.database.get(key)

    def get(self, key, now):
        if key in self.cache:
            value, then = self.cache[key]
            if now - then < self.keeps:
                return value
        value = self.read_database(key)
        self.cache[key] = (value, now)
        return value

    def set(self, key, value, now):
        self.database[key] = value
        self.cache.pop(key, None)
```

<!-- cell -->

How old a kept copy may be is a question about what it means to the person, not about the machine:

| What is kept | How old it may be |
|---|---|
| A count of likes | An hour |
| A price on a page | A minute |
| What is left in stock | A few seconds |
| A bank balance | None: always read it |

# A ring of servers
## Round the ring
A million keys are to be spread over 4 caches. `hash(key) % 4` does it well, until you add a fifth. Then `% 5` sends **four in five** keys elsewhere, and the caches are as good as empty.

**Consistent hashing**: put the servers on a ring, each at the place its hash says. A key belongs to the next server round the ring. A new server takes over only the stretch before it, and nobody else notices.

With one place each, the stretches are uneven. So give each server many places.

**In practice.** When a server leaves a ring, its keys need new owners. With one place each, a single neighbour takes them all. With many places each, several servers can share the extra work.

> **Try it.** Write `owner(ring, key)`. `ring` is a sorted list of `(place, server)`, and the key's own place is `place(key)`. Among pairs `bisect_left` looks for a pair, such as `(place(key), '')`, and not for a number. After the last comes the first.

```python start ring.py
import hashlib
from bisect import bisect_left


def place(word):
    return int(hashlib.md5(word.encode()).hexdigest()[:8], 16)


def ring_of(servers, each=100):
    return sorted((place(f'{server}#{n}'), server) for server in servers for n in range(each))


def owner(ring, key):
    return ring[0][1]


keys = [f'user{n}' for n in range(5000)]
four, five = ring_of('ABCD'), ring_of('ABCDE')
print('moved on the ring:', sum(owner(four, k) != owner(five, k) for k in keys) / 5000)
print('moved by the rest:', sum(place(k) % 4 != place(k) % 5 for k in keys) / 5000)
print('@bars keys-each', [sum(owner(five, k) == s for k in keys) for s in 'ABCDE'])
```
```python tests
spot = place('anything')
check('only a fifth moves', lambda: 0.12 < sum(owner(four, k) != owner(five, k) for k in keys) / 5000 < 0.28)
check('and all that move go to the new one', lambda: {owner(five, k) for k in keys if owner(four, k) != owner(five, k)}, {'E'})
check('nobody gets far too much', lambda: max(sum(owner(five, k) == s for k in keys) for s in 'ABCDE') < 1600)
check('the next server, and not the one before', lambda: owner([(spot - 9, 'A'), (spot + 5, 'B'), (spot + 9, 'C')], 'anything'), 'B')
check('after the last comes the first', lambda: owner([(spot - 9, 'A'), (spot - 5, 'B')], 'anything'), 'A')
```
```done
Large stores of data, networks that deliver films, and chat systems all sit on such a ring.
```
```python answer
import hashlib
from bisect import bisect_left


def place(word):
    return int(hashlib.md5(word.encode()).hexdigest()[:8], 16)


def ring_of(servers, each=100):
    return sorted((place(f'{server}#{n}'), server) for server in servers for n in range(each))


def owner(ring, key):
    return ring[bisect_left(ring, (place(key), '')) % len(ring)][1]


keys = [f'user{n}' for n in range(5000)]
four, five = ring_of('ABCD'), ring_of('ABCDE')
```

## Even shares
With one place each on the ring, a server's share of the keys depends on where its place fell, and some fall close together. Many places each even the shares out.

> **Then.** Write `largest(servers, each)`: the largest share of the 5,000 keys that one server owns, on `ring_of(servers, each)`.

```python start even.py on
def largest(servers, each):
    """The share of the keys owned by the server that owns the most."""
    return 0.0


for each in (1, 10, 100):
    print(each, 'places each:', round(largest('ABCDE', each), 2), 'of the keys for the busiest')
```
```python tests
check('one server owns them all', lambda: largest('A', 5), 1.0)
check('a share, of five servers', lambda: 0.2 <= largest('ABCDE', 100) < 1)
check('many places even them out', lambda: largest('ABCDE', 100) < largest('ABCDE', 1))
```
```done
With one place each, the busiest owns nearly two fifths; with a hundred, not far over a fifth. Those many places are called virtual nodes.
```
```python answer
import hashlib
from bisect import bisect_left


def place(word):
    return int(hashlib.md5(word.encode()).hexdigest()[:8], 16)


def ring_of(servers, each=100):
    return sorted((place(f'{server}#{n}'), server) for server in servers for n in range(each))


def owner(ring, key):
    return ring[bisect_left(ring, (place(key), '')) % len(ring)][1]


keys = [f'user{n}' for n in range(5000)]
four, five = ring_of('ABCD'), ring_of('ABCDE')
print('moved on the ring:', sum(owner(four, k) != owner(five, k) for k in keys) / 5000)
print('moved by the rest:', sum(place(k) % 4 != place(k) % 5 for k in keys) / 5000)
print('@bars keys-each', [sum(owner(five, k) == s for k in keys) for s in 'ABCDE'])

def largest(servers, each):
    ring = ring_of(servers, each)
    return max(sum(owner(ring, k) == s for k in keys) for s in servers) / len(keys)


for each in (1, 10, 100):
    print(each, 'places each:', round(largest('ABCDE', each), 2), 'of the keys for the busiest')
```

# Do it later
## A queue to wait in
Somebody sends a photo. Making five sizes of it takes 3 seconds. Must they wait? No: put a note in a **queue**, say "got it", and let workers do it when they can.

A queue also takes up a rush. For ten seconds 500 come each second, and the workers manage 200. The queue grows, and after the rush it is worked off. Nothing is lost, only later.

How much later? What waits, over what is done a second. And if more always comes than is done, it grows for ever. Watch its **length**.

**In practice.** Some notes can never be done, such as one for a photo that is damaged. Tried again and again, they waste the workers' time. So after a few tries many systems move them to a dead letter queue, where somebody can look.

> **Try it.** Write `lengths(comes, does)`: how long the queue is at the end of each second. It never falls below 0.

```python start later.py
def lengths(comes, does):
    """comes: how many come in each second. does: how many are done a second."""
    return [0 for one in comes]


rush = [100] * 10 + [500] * 10 + [100] * 45
for second, waiting in enumerate(lengths(rush, 200)):
    print('@line waiting', second, waiting)
    print('@line seconds-late', second, waiting / 200)
```
```python tests
check('a short rush', lambda: lengths([1, 5, 1, 1, 1], 2), [0, 3, 2, 1, 0])
check('the long one', lambda: max(lengths([100] * 10 + [500] * 10 + [100] * 45, 200)), 3000)
check('and it is over in the end', lambda: lengths([100] * 10 + [500] * 10 + [100] * 45, 200)[-1], 0)
check('always too much', lambda: lengths([3] * 5, 2), [1, 2, 3, 4, 5])
```
```done
A queue turns "too much at once" into "a little late". It cannot turn "too much" into "enough".
```
```python answer
def lengths(comes, does):
    out, waiting = [], 0
    for one in comes:
        waiting = max(0, waiting + one - does)
        out.append(waiting)
    return out
```

## The longest wait
The queue's length says how much waits; the person cares how long. The last to come in a full second waits for all that is before them.

> **Then.** Write `worst(comes, does)`: the most seconds any request waits, the longest queue divided by what is done a second.

```python start worst.py on
def worst(comes, does):
    """The longest wait, in seconds, of any request."""
    return 0.0


print('the rush, done at 200 a second:', worst(rush, 200), 'seconds at most')
print('done at 300 a second:', worst(rush, 300), 'seconds at most')
```
```python tests
check('the rush at 200', lambda: worst(rush, 200), max(lengths(rush, 200)) / 200)
check('never more than can be done', lambda: worst([100, 100], 200), 0.0)
check('a queue of 400 at 200 a second', lambda: worst([600], 200), 2.0)
check('a queue of 300 at 200 a second', lambda: worst([500], 200), 1.5)
```
```done
A queue that never waits more than a few seconds is a fine way through a rush. One whose worst wait grows every minute is a sign that there is too much, not too much at once.
```
```python answer
def lengths(comes, does):
    out, waiting = [], 0
    for one in comes:
        waiting = max(0, waiting + one - does)
        out.append(waiting)
    return out


rush = [100] * 10 + [500] * 10 + [100] * 45
for second, waiting in enumerate(lengths(rush, 200)):
    print('@line waiting', second, waiting)
    print('@line seconds-late', second, waiting / 200)

def worst(comes, does):
    return max(lengths(comes, does), default=0) / does


print('the rush, done at 200 a second:', worst(rush, 200), 'seconds at most')
print('done at 300 a second:', worst(rush, 300), 'seconds at most')
```

<!-- cell -->

Many machines are chosen between, kept close in caches, cut into a ring and waited for in queues. The next part is about the data itself: finding it fast, keeping it whole, and keeping copies.
