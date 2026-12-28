workspace: systems | System design
project: sd3 | 3 · Where the data lives

# The book and its index
## Look it up
A table has ten million rows. "Who has this address?" Without help the database reads **all** of them.

An **index** is the one at the back of a book: the addresses in order, each with the row it is on. Now it takes three or four looks. A database keeps it as a wide, flat tree, whose nodes are as large as what a disk reads at once.

It is not free. Each write has to change every index too.

With two columns in an index, **order matters**. (surname, first name) finds all called Smith. It is no help in finding all called Anna.

```diagram
down
title: A tree of keys, five hundred ways on at each level: three looks find one row in ten million
root[The root: 500 ways on]:::0 --> mid(One of 500 in the middle):::1
mid --> leaf(One of 250,000 at the bottom):::2
leaf --> row{The row}:::3
```

**In practice.** A database such as PostgreSQL can show its plan for answering a question, including which index it would use. For a small table the plan may read every row because that takes less work.

> **Try it.** Write `looks(rows, wide)`: how many levels a tree needs in which each node has `wide` ways on. And `helps(index, asked)`: an index helps if its **first** column is asked for.

```python start index.py
def looks(rows, wide=500):
    return 0


def helps(index, asked):
    return False


for rows in (1_000, 1_000_000, 10_000_000, 1_000_000_000):
    print(f'{rows:>13,} rows: {looks(rows)} looks')
print(helps(('surname', 'first'), {'surname'}), helps(('surname', 'first'), {'first'}))
```
```python tests
check('a thousand rows', lambda: looks(1000), 2)
check('ten million', lambda: looks(10_000_000), 3)
check('a thousand million', lambda: looks(1_000_000_000), 4)
check('two ways on, 1024 rows', lambda: looks(1024, 2), 10)
check('by the first column', lambda: helps(('surname', 'first'), {'surname', 'age'}), True)
check('by the second alone', lambda: helps(('surname', 'first'), {'first'}), False)
```
```done
From ten million to three. Few other changes to a slow system are worth as much.
```
```python answer
def looks(rows, wide=500):
    levels, holds = 0, 1
    while holds < rows:
        holds *= wide
        levels += 1
    return levels


def helps(index, asked):
    return index[0] in asked
```

<!-- cell -->

Without an index every row is read; with one, a few looks, worked out by `looks`:

| Rows | Read without an index | Looks with one |
|---:|---:|---:|
| 1,000 | 1,000 | 2 |
| 1,000,000 | 1,000,000 | 3 |
| 10,000,000 | 10,000,000 | 3 |
| 1,000,000,000 | 1,000,000,000 | 4 |

# All or nothing
## First the log
Move 50 from Ann to Bo: take 50 from one, give 50 to the other. Between the two the power fails. Where is the money?

A **transaction** makes several steps into one: all of them happen, or none. The trick is to **write down first what stood there before**, in a log, and mark it done at the end. After a crash, read the log. What has no mark is undone.

The log is written from front to back, the fastest thing a disk can do.

```diagram
across
title: First the log, then the deed: a crash between them is undone from the log
was[Write what stood there]:::0 --> deed(Change it):::1
deed --> more{More to change?}:::2
more -- yes --> was
more -- no --> done[Write done]:::3
```

**In practice.** A database using write-ahead logging can wait until its account of a change is safely stored before it reports success. After a crash it can use the log to recover changes missing from the main files.

> **Try it.** Write `recover(accounts, log)`. Each line is `('was', name, amount)`, what stood there before a change, or `('done',)`. Undo, from the end, whatever comes after the last `done`.

```python start log.py
def move(accounts, log, a, b, amount, crash=False):
    for name, change in ((a, -amount), (b, amount)):
        log.append(('was', name, accounts[name]))
        accounts[name] += change
        if crash:
            return                       # the power failed right here
    log.append(('done',))


def recover(accounts, log):
    pass


accounts, log = {'Ann': 100, 'Bo': 10}, []
move(accounts, log, 'Ann', 'Bo', 20)
move(accounts, log, 'Ann', 'Bo', 50, crash=True)
print('after the crash:', accounts)
recover(accounts, log)
print('recovered:      ', accounts)
```
```python tests
def play(*crashes):
    accounts, log = {'Ann': 100, 'Bo': 10}, []
    for crash in crashes:
        move(accounts, log, 'Ann', 'Bo', 20, crash)
    recover(accounts, log)
    return accounts
check('what was done stays', lambda: play(False, False), {'Ann': 60, 'Bo': 50})
check('half a move is undone', lambda: play(False, True), {'Ann': 80, 'Bo': 30})
check('the very first', lambda: play(True), {'Ann': 100, 'Bo': 10})
check('undone from the end', lambda: (lambda a: (recover(a, [('was', 'x', 1), ('was', 'x', 2)]), a)[1])({'x': 3}), {'x': 1})
```
```done
Databases, file systems and Mythwright's own journal rest on this: first the log, then the deed.
```
```python answer
def move(accounts, log, a, b, amount, crash=False):
    for name, change in ((a, -amount), (b, amount)):
        log.append(('was', name, accounts[name]))
        accounts[name] += change
        if crash:
            return
    log.append(('done',))


def recover(accounts, log):
    while log and log[-1] != ('done',):
        _, name, amount = log.pop()
        accounts[name] = amount
```

# Copies that lag
## Your own writes
One database does the writing, the **leader**. Others follow it and answer reads: **replicas**. Most systems read a hundred times as often as they write, so this goes far.

But the copies are a moment behind. You change your name, the page loads again, and shows the old one. It was read from a copy that had not heard yet. People think it was not saved.

A cure: for a short while after somebody writes, **their own** reads go to the leader. Nobody else minds.

**In practice.** The delay before a copy catches up is called replication lag. When writes arrive faster than a copy can apply them, the delay can grow. A service can then send reads that need the newest data elsewhere.

> **Try it.** Write `read`. `lag` is how far the copy is behind. Who wrote within the last `lag` seconds reads from the leader, which has all that anybody wrote until now. Count those reads in `leader_reads`.

```python start lag.py
class Database:
    def __init__(self, lag=2):
        self.lag, self.writes = lag, []            # (time, who, value)
        self.leader_reads = 0

    def write(self, who, value, now):
        self.writes.append((now, who, value))

    def at(self, time):
        """What the data was at a time."""
        return next((v for t, _, v in reversed(self.writes) if t <= time), None)

    def read(self, who, now):
        return self.at(now - self.lag)             # from a copy


d = Database()
d.write('ann', 'Ann', 0)
d.write('ann', 'Anna', 10)
print('ann sees', d.read('ann', 10.5), 'and bo sees', d.read('bo', 10.5))
```
```python tests
def play():
    d = Database(2)
    d.write('ann', 'Ann', 0)
    d.write('ann', 'Anna', 10)
    said = [d.read('ann', 10.5), d.read('bo', 10.5), d.read('bo', 12.5), d.read('ann', 13)]
    return said, d.leader_reads
def two_write():
    d = Database(5)
    d.write('ann', 'Ann', 0)
    d.write('ann', 'Anna', 11)
    d.write('bo', 'Bob', 12)
    return [d.read('ann', 14), d.read('bo', 14), d.read('cy', 14)]
check('she sees what she wrote, and one read went to the leader', play, (['Anna', 'Ann', 'Anna', 'Anna'], 1))
check('a lag of 5: ann wrote at 11 and bo at 12. What ann, bo and cy read at 14', two_write, ['Bob', 'Bob', 'Ann'])
```
```done
It is called reading your own writes. Most people never ask for more.
```
```python answer
class Database:
    def __init__(self, lag=2):
        self.lag, self.writes = lag, []
        self.leader_reads = 0

    def write(self, who, value, now):
        self.writes.append((now, who, value))

    def at(self, time):
        return next((v for t, _, v in reversed(self.writes) if t <= time), None)

    def read(self, who, now):
        if any(by == who and now - self.lag < t <= now for t, by, _ in self.writes):
            self.leader_reads += 1
            return self.at(now)
        return self.at(now - self.lag)
```

# Cut it up
## Cut by a key
When even writing is too much for one machine, the data is cut into **shards**, each on a machine of its own. By what key?

- By **date**: all of today's writes hit one machine, and the others sleep.
- By **country**: one of them is far larger than the rest.
- By **person**: even, and what belongs to one person is together.

What you pay: a question that needs everybody has to ask **every** shard. So choose the key by the question that is asked most.

**In practice.** A payment between accounts on different shards may need both machines to agree before either makes its change final. One way to arrange this is called two-phase commit. It takes extra messages between the machines.

> **Try it.** Write `busiest(writes, key, shards)`: the share of all writes that the fullest shard gets. `key` gives the value to cut by; use `place(value) % shards`. Which key is best?

```python start shard.py
import hashlib
import random

random.seed(1)
place = lambda value: int(hashlib.md5(str(value).encode()).hexdigest()[:8], 16)
writes = [{'day': random.choice(['today'] * 9 + ['yesterday']),
           'country': random.choice(['US'] * 10 + ['IN'] * 7 + ['DE'] * 3),
           'person': random.randrange(5000)} for _ in range(4000)]


def busiest(writes, key, shards=8):
    return 1.0


for key in ('day', 'country', 'person'):
    print(f'{key:8}', round(busiest(writes, lambda one: one[key]), 2), '(even would be 0.12)')
BEST = 'day'
```
```python tests
check('by the day', lambda: busiest(writes, lambda w: w['day']) > 0.85)
check('by the person', lambda: busiest(writes, lambda w: w['person']) < 0.2)
check('one shard has it all', lambda: busiest(writes, lambda w: w['person'], 1), 1.0)
check('the best key', lambda: BEST, 'person')
```
```done
And then one person has fifty million followers. Even a good key has its famous exceptions, and they get a treatment of their own.
```
```python answer
import hashlib
import random

random.seed(1)
place = lambda value: int(hashlib.md5(str(value).encode()).hexdigest()[:8], 16)
writes = [{'day': random.choice(['today'] * 9 + ['yesterday']),
           'country': random.choice(['US'] * 10 + ['IN'] * 7 + ['DE'] * 3),
           'person': random.randrange(5000)} for _ in range(4000)]


def busiest(writes, key, shards=8):
    held = [0] * shards
    for one in writes:
        held[place(key(one)) % shards] += 1
    return max(held) / len(writes)


BEST = 'person'
```

## The hot value
Even a key that cuts well has values far more common than others. Find them before they find you: the value with the most writes, and its share.

> **Then.** Write `hottest(writes, key)`: the value of `key` with the most writes, and the share of all writes it has, as `(value, share)`. Here `key` is a name, such as `'day'`, and no longer a function: a write has its value at `one[key]`. With no writes at all, give `(None, 0.0)`.

```python start hot.py on
def hottest(writes, key):
    """The commonest value of key among the writes, and its share of them."""
    return (None, 0.0)


for key in ('day', 'country'):
    value, share = hottest(writes, key)
    print(f'{key:8} {value}: {share:.0%} of all writes')
```
```python tests
check('one of three', lambda: hottest([{'k': 'a'}, {'k': 'b'}, {'k': 'a'}], 'k'), ('a', 2 / 3))
check('today, most days', lambda: hottest(writes, 'day')[0], 'today')
check('and the United States of the countries', lambda: hottest(writes, 'country')[0], 'US')
check('no writes, no value', lambda: hottest([], 'k'), (None, 0.0))
```
```done
About half the writes are of one country. Cut by country, one shard takes about half of everything, however many there are. A hot value is cut further, by the value and something more, or kept on machines of its own.
```
```python answer
import hashlib
import random

random.seed(1)
place = lambda value: int(hashlib.md5(str(value).encode()).hexdigest()[:8], 16)
writes = [{'day': random.choice(['today'] * 9 + ['yesterday']),
           'country': random.choice(['US'] * 10 + ['IN'] * 7 + ['DE'] * 3),
           'person': random.randrange(5000)} for _ in range(4000)]


def busiest(writes, key, shards=8):
    held = [0] * shards
    for one in writes:
        held[place(key(one)) % shards] += 1
    return max(held) / len(writes)


for key in ('day', 'country', 'person'):
    print(f'{key:8}', round(busiest(writes, lambda one: one[key]), 2), '(even would be 0.12)')
BEST = 'person'

def hottest(writes, key):
    counts = {}
    for one in writes:
        counts[one[key]] = counts.get(one[key], 0) + 1
    if not counts:
        return (None, 0.0)
    value = max(counts, key=counts.get)
    return (value, counts[value] / len(writes))


for key in ('day', 'country'):
    value, share = hottest(writes, key)
    print(f'{key:8} {value}: {share:.0%} of all writes')
```

# Enough of them agree
## Enough agree
There are 5 copies, and any may be down. How many must confirm a write, `W`, and how many do you ask when reading, `R`?

If **W + R > N**, then whoever you ask, at least one of them has the newest. The two groups must overlap. This is a **quorum**.

- N = 5, W = 3, R = 3: two may be down, and both reading and writing go on.
- W = 1, R = 1: quick, and you may well read something old.

Each value has a number that says how new it is. Of the answers, take the newest.

**In practice.** etcd, a store for settings that many machines share, needs more than half of its copies to confirm a write. So it is usually run with 3 or 5 copies, not 4: four can lose only one, just like three.

> **Try it.** Write `sure(n, w, r)`, `may_fail(n, w, r)`: how many can be down with reads and writes both still possible, and `newest(answers)`: the newest value alone, without its number.

```python start quorum.py
import random


def sure(n, w, r):
    return False


def may_fail(n, w, r):
    return 0


def newest(answers):
    """(version, value) each."""
    return answers[0][1]


def old_reads(n, w, r, tries=2000):
    """How often a read misses the last write."""
    random.seed(1)
    some = lambda k: set(random.sample(range(n), k))
    return sum(not some(w) & some(r) for _ in range(tries)) / tries


for w, r in [(1, 1), (2, 2), (3, 3), (5, 1), (1, 5)]:
    print(f'W={w} R={r}: sure {sure(5, w, r)}, may fail {may_fail(5, w, r)},',
          f'old {old_reads(5, w, r):.0%}')
```
```python tests
check('3 and 3 of 5', lambda: (sure(5, 3, 3), may_fail(5, 3, 3)), (True, 2))
check('2 and 2 of 5', lambda: (sure(5, 2, 2), may_fail(5, 2, 2)), (False, 3))
check('all must write', lambda: (sure(5, 5, 1), may_fail(5, 5, 1)), (True, 0))
check('all must be read', lambda: (sure(5, 1, 5), may_fail(5, 1, 5)), (True, 0))
check('sure means never old', lambda: all(old_reads(5, w, r) == 0 for w in range(1, 6) for r in range(1, 6) if sure(5, w, r)))
check('the newest', lambda: newest([(3, 'old'), (7, 'new'), (5, 'middle')]), 'new')
```
```done
When the network splits, you must choose: refuse to answer, or answer with something old. That is the CAP theorem, in one line.
```
```python answer
import random


def sure(n, w, r):
    return w + r > n


def may_fail(n, w, r):
    return n - max(w, r)


def newest(answers):
    return max(answers)[1]


def old_reads(n, w, r, tries=2000):
    random.seed(1)
    some = lambda k: set(random.sample(range(n), k))
    return sum(not some(w) & some(r) for _ in range(tries)) / tries
```

<!-- cell -->

Indexes to find it, a log to keep it whole, copies that lag, shards to cut it, and a quorum to agree: the whole of where data lives. The next part is about what fails, and how a system goes on while it does.
