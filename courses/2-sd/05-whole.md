workspace: systems | System design
project: sd5 | 5 · Whole designs

# Short links
## Count, then spell
The classic first question in an interview for a job. Somebody gives a long address and gets a short one. A press on it leads to the long one.

**Ask first.** How many? 100 million new ones a month, and 100 presses for each. So 40 writes a second, and 4,000 reads: nearly all is reading, and nothing ever changes. A cache will do wonders.

**The short name.** Count up, and write the number with 62 signs: 0-9, a-z, A-Z. Seven signs are enough for 3.5 million million.

**Then** the rest: a table of name and address, cut up by name.

**In practice.** A short link can answer with an HTTP 301 redirect. A browser may save that answer and go straight to the destination next time. The short-link server then misses that visit in its count.

> **Try it.** Write `short(n)` and `number(name)`, which undoes it. It goes as with our ten signs: the last sign of 125 is 5, what is left over when 125 is divided by ten, and the 12 before it is written the same way.

```python start links.py
SIGNS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'


def short(n):
    return str(n)


def number(name):
    return 0


for n in (0, 61, 62, 125_000_000, 62 ** 7 - 1):
    print(n, short(n), number(short(n)))
```
```python tests
check('small ones', lambda: [short(n) for n in (0, 9, 10, 61, 62)], ['0', '9', 'a', 'Z', '10'])
check('there and back', lambda: all(number(short(n)) == n for n in (0, 1, 62, 999, 125_000_000)))
check('seven signs', lambda: len(short(62 ** 7 - 1)), 7)
check('there and back, and nothing lost of a number with 19 digits', lambda: number(short(1234567890123456789)), 1234567890123456789)
```
```done
Counting up lets anybody guess the next one. If that matters, stir the number first. Say so before they ask.
```
```python answer
SIGNS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'


def short(n):
    out = SIGNS[n % 62]
    while n >= 62:
        n //= 62
        out = SIGNS[n % 62] + out
    return out


def number(name):
    n = 0
    for one in name:
        n = n * 62 + SIGNS.index(one)
    return n
```

## How long a name
Each sign more makes 62 times as many names. So the length of the names grows only as the count of links grows by 62 times.

> **Then.** Write `length_for(count)`: the fewest signs that give every one of `count` links, numbered from 0, a name of its own.

```python start length.py on
def length_for(count):
    """The fewest signs whose names cover the numbers 0 to count - 1."""
    return 1


for count in (62, 63, 3844, 1_000_000, 62 ** 7):
    print(f'{count:>16,} links: {length_for(count)} signs')
```
```python tests
check('62 links fit in one sign', lambda: length_for(62), 1)
check('the 63rd needs two', lambda: length_for(63), 2)
check('62 times 62 still two', lambda: length_for(62 * 62), 2)
check('seven signs for 62 to the 7th', lambda: length_for(62 ** 7), 7)
check('one link needs one sign', lambda: length_for(1), 1)
```
```done
Seven signs name more than three trillion links, so short names last a long time.
```
```python answer
SIGNS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'


def short(n):
    out = SIGNS[n % 62]
    while n >= 62:
        n //= 62
        out = SIGNS[n % 62] + out
    return out


def number(name):
    n = 0
    for one in name:
        n = n * 62 + SIGNS.index(one)
    return n

def length_for(count):
    signs = 1
    while 62 ** signs < count:
        signs += 1
    return signs


for count in (62, 63, 3844, 1_000_000, 62 ** 7):
    print(f'{count:>16,} links: {length_for(count)} signs')
```

# What my friends wrote
## Hand out, or fetch
Open the app, and see the newest posts of everyone you follow. Two ways:

- **On reading**: ask for the posts of all 500 you follow, and merge. Writing is cheap, opening is slow.
- **On writing**: when somebody posts, put it in the list of each follower. Opening is one read. But one with 50 million followers makes 50 million writes.

So do both. Ordinary people are handed out as they write. The famous few are merged in as you read.

```diagram
down
title: A post of most people is handed out as it is written; a famous one is fetched as each feed is read
post[A post]:::0 --> famous{More than FAMOUS followers?}:::1
famous -- no --> out(Written into each follower's feed now):::2
famous -- yes --> kept(Kept with the writer):::3
kept -- read with the feed --> feed[A reader's feed]:::4
out --> feed
```

**In practice.** The second way is called fan-out on write. It has a later cost too: a post that is changed or deleted already lies in many lists. If the lists hold only each post's number, there is one text to change.

> **Try it.** Write `post` and `feed`. Whoever has more than `FAMOUS` followers is not handed out. A feed is the texts alone, the newest first.

```python start feed.py
FAMOUS = 3


class Feeds:
    def __init__(self, follows):
        self.follows = follows                 # who -> whom they follow
        self.posts, self.ready = {}, {}        # by writer, and by reader: (time, text)
        self.writes = 0

    def followers(self, who):
        return [one for one, all in self.follows.items() if who in all]

    def post(self, who, time, text):
        self.posts.setdefault(who, []).append((time, text))
        # hand it out, unless they are famous. Count each in self.writes

    def feed(self, who):
        return []


f = Feeds({'ann': ['bo', 'star'], 'bo': ['star'], 'cy': ['star', 'ann'], 'di': ['star']})
f.post('bo', 1, 'hello')
f.post('star', 2, 'new song')
f.post('ann', 3, 'lunch')
print(f.feed('ann'), f.feed('cy'), 'writes:', f.writes)
```
```python tests
def play():
    f = Feeds({'ann': ['bo', 'star'], 'bo': ['star'], 'cy': ['star', 'ann'], 'di': ['star']})
    f.post('bo', 1, 'hello'); f.post('star', 2, 'new song'); f.post('ann', 3, 'lunch'); f.post('bo', 4, 'bye')
    return f.feed('ann'), f.feed('cy'), f.feed('bo'), f.writes
def again():
    f = Feeds({'ann': ['bo', 'star'], 'bo': ['star'], 'cy': ['star'], 'di': ['star']})
    f.post('bo', 1, 'hello'); f.post('star', 2, 'new song')
    return [f.feed('ann'), f.feed('ann')]
def three():
    f = Feeds({'ann': ['bo'], 'cy': ['bo'], 'di': ['bo']})
    f.post('bo', 1, 'hello')
    return f.feed('ann'), len(f.ready.get('ann', [])), f.writes
check('feeds, with few writes', play, (['bye', 'new song', 'hello'], ['lunch', 'new song'], ['new song'], 3))
check('read twice, a feed is the same', again, [['new song', 'hello'], ['new song', 'hello']])
check('three followers are not more than FAMOUS: what ann reads, how many lie in her own list, and the writes', three, (['hello'], 1, 3))
```
```done
"It depends" is a good answer, if you can say on what. Here it depends on how many follow you.
```
```python answer
FAMOUS = 3


class Feeds:
    def __init__(self, follows):
        self.follows = follows
        self.posts, self.ready = {}, {}
        self.writes = 0

    def followers(self, who):
        return [one for one, all in self.follows.items() if who in all]

    def post(self, who, time, text):
        self.posts.setdefault(who, []).append((time, text))
        followers = self.followers(who)
        if len(followers) <= FAMOUS:
            for one in followers:
                self.ready.setdefault(one, []).append((time, text))
                self.writes += 1

    def feed(self, who):
        all = list(self.ready.get(who, []))
        for one in self.follows.get(who, []):
            if len(self.followers(one)) > FAMOUS:
                all += self.posts.get(one, [])
        return [text for _, text in sorted(all, reverse=True)]
```

# Chat
## Everything after
A message must come within a moment, in the right order, and must not get lost, though phones go in and out of tunnels.

- The phone keeps a **connection open**, so the server can speak first.
- Phones' clocks are wrong. So the server gives each message of a conversation the **next number**. That is the order.
- The phone remembers the last number it has. When it comes back it says "I have up to 41", and gets the rest. Nothing is lost, and nothing needs to be guessed.
- The phone may send twice. Each message has an id made by the phone, so the second is recognised.

**In practice.** Apache Kafka keeps messages in ordered lists called partitions. Each reader can save its place in each partition and start there again, provided the messages it needs are still kept.

> **Try it.** Write `send` and `since`. The first message has the number 1. `since(number)` gives each later one as `(number, text)`.

```python start chat.py
class Conversation:
    def __init__(self):
        self.messages = []          # (number, id, text)

    def send(self, id, text):
        """Its number: the next one, or the one it has if it came before."""
        return 0

    def since(self, number):
        return []


c = Conversation()
print(c.send('a1', 'are you there?'), c.send('b1', 'yes'), c.send('a1', 'are you there?'))
print(c.since(1))
```
```python tests
def play():
    c = Conversation()
    numbers = [c.send('a1', 'hi'), c.send('b1', 'yes'), c.send('a1', 'hi'), c.send('a2', 'good')]
    return numbers, c.since(0), c.since(2), c.since(3)
def alike():
    c = Conversation()
    return [c.send('a1', 'yes'), c.send('a2', 'yes')]
check('numbered once, and caught up', play, ([1, 2, 1, 3], [(1, 'hi'), (2, 'yes'), (3, 'good')], [(3, 'good')], []))
check('two messages may say the same: another id is another message', alike, [1, 2])
```
```done
"Give me everything after 41" is one of the best ideas there is for keeping two sides alike.
```
```python answer
class Conversation:
    def __init__(self):
        self.messages = []

    def send(self, id, text):
        for number, had, _ in self.messages:
            if had == id:
                return number
        self.messages.append((len(self.messages) + 1, id, text))
        return len(self.messages)

    def since(self, number):
        return [(n, text) for n, _, text in self.messages if n > number]
```

# How many different people?
## A few small numbers
"How many visited today?" To count each once, you must remember everyone: for a thousand million people, many gigabytes. And that for every page.

If about right will do, there is a trick. Hash each visitor, and look at how many **zeros** the hash begins with. Ten zeros in a row are as rare as ten heads in a row. Whoever has seen that has probably seen about 1,000 different ones.

One such guess is wild. So keep many of them side by side, and take a careful mean. **HyperLogLog** counts thousands of millions in 12 KB, usually within about 1%.

**In practice.** Such a counter says how many came, but never who: you cannot ask it whether Ann was there. For that there is the Bloom filter, which is small too. Its "no" is certain, and its "yes" is now and then wrong.

> **Try it.** Write `add`. The first 8 bits say which of 256 places, and `zeros(rest)` + 1 is kept there if it is larger. `about` takes the mean. It is given, with its 0.7182, and stays as it is.

```python start count.py
import hashlib


def stirred(who):
    return int.from_bytes(hashlib.sha1(str(who).encode()).digest()[:8], 'big')       # 64 bits


def zeros(rest, bits=56):
    return bits - rest.bit_length()


class Counter:
    def __init__(self):
        self.most = [0] * 256

    def add(self, who):
        h = stirred(who)
        place, rest = h >> 56, h & ((1 << 56) - 1)

    def about(self):
        return round(0.7182 * 256 * 256 / sum(2.0 ** -one for one in self.most))


c = Counter()
for n in range(1, 50_001):
    c.add(n)
    if n % 2500 == 0:
        print('@line visitors/true', n, n)
        print('@line visitors/counted', n, c.about())
```
```python tests
def many(n, times=1):
    c = Counter()
    for _ in range(times):
        for i in range(n):
            c.add(f'visitor {i}')
    return c.about()
check('20,000, within a tenth', lambda: abs(many(20000) - 20000) < 2000)
check('the same people again change nothing', lambda: many(5000, 3), many(5000))
```
```done
256 small numbers, for any crowd. And two such counters can be joined: take the larger at each place.
```
```python answer
import hashlib


def stirred(who):
    return int.from_bytes(hashlib.sha1(str(who).encode()).digest()[:8], 'big')


def zeros(rest, bits=56):
    return bits - rest.bit_length()


class Counter:
    def __init__(self):
        self.most = [0] * 256

    def add(self, who):
        h = stirred(who)
        place, rest = h >> 56, h & ((1 << 56) - 1)
        self.most[place] = max(self.most[place], zeros(rest) + 1)

    def about(self):
        return round(0.7182 * 256 * 256 / sum(2.0 ** -one for one in self.most))
```

## Two counters as one
Two counters, of two days or two servers, are joined by taking the larger number at each place. The joined counter counts the people of both, each once, though nobody kept a list of them.

> **Then.** Write `joined(a, b)`: a new counter whose number at each place is the larger of the two.

```python start join.py on
def joined(a, b):
    """A counter of everybody counted by a or by b."""
    return Counter()


monday, tuesday = Counter(), Counter()
for n in range(1, 30_001):
    monday.add(n)
for n in range(20_001, 50_001):
    tuesday.add(n)
print('Monday', monday.about(), 'Tuesday', tuesday.about())
print('both days', joined(monday, tuesday).about())
```
```python tests
def untouched():
    a, b = Counter(), Counter()
    for n in range(50):
        a.add(f'a{n}')
        b.add(f'b{n}')
    before = list(a.most), list(b.most)
    joined(a, b)
    return (a.most, b.most) == before
check('a new counter: the two it was made from are as they were', untouched)
check('the larger at each place', lambda: joined(monday, tuesday).most, [max(x, y) for x, y in zip(monday.most, tuesday.most)])
check('joined with itself, the same', lambda: joined(monday, monday).most, monday.most)
check('both days are about 50,000', lambda: 45_000 < joined(monday, tuesday).about() < 55_000)
```
```done
30,000 on each day, and about 50,000 on both: the 10,000 who came twice are counted once. No list of who came was kept, only 256 small numbers a day.
```
```python answer
import hashlib


def stirred(who):
    return int.from_bytes(hashlib.sha1(str(who).encode()).digest()[:8], 'big')


def zeros(rest, bits=56):
    return bits - rest.bit_length()


class Counter:
    def __init__(self):
        self.most = [0] * 256

    def add(self, who):
        h = stirred(who)
        place, rest = h >> 56, h & ((1 << 56) - 1)
        self.most[place] = max(self.most[place], zeros(rest) + 1)

    def about(self):
        return round(0.7182 * 256 * 256 / sum(2.0 ** -one for one in self.most))


c = Counter()
for n in range(1, 50_001):
    c.add(n)
    if n % 2500 == 0:
        print('@line visitors/true', n, n)
        print('@line visitors/counted', n, c.about())

def joined(a, b):
    out = Counter()
    out.most = [max(x, y) for x, y in zip(a.most, b.most)]
    return out


monday, tuesday = Counter(), Counter()
for n in range(1, 30_001):
    monday.add(n)
for n in range(20_001, 50_001):
    tuesday.add(n)
print('Monday', monday.about(), 'Tuesday', tuesday.about())
print('both days', joined(monday, tuesday).about())
```

# Serve a language model
## Seats that refill
A question of our own time. A thousand people talk to a model at once. Graphics cards are dear, and each should be kept busy.

One after another wastes the card. Wait for 32 and run them together, and the one with the shortest answer waits for the longest.

**Continuous batching**: work one word at a time. After each word, whoever is finished leaves, and whoever waits takes their seat **at once**.

**In practice.** A program called vLLM can let new requests join a batch while older ones are still writing. It must also find room in memory for what each request keeps of the conversation.

> **Try it.** Write the line that fills the empty seats: who has waited longest sits down first. `lengths` is how many words each needs, and the answer is the number of rounds.

```python start serve.py
def fixed(lengths, seats):
    """In groups, each waiting for its longest."""
    return sum(max(lengths[i:i + seats]) for i in range(0, len(lengths), seats))


def continuous(lengths, seats):
    waiting, at_work, rounds = list(lengths), [], 0
    while waiting or at_work:
        if not at_work:
            at_work.append(waiting.pop(0))          # one by one, for now
        print('@bars left-to-write', [at_work[i] if i < len(at_work) else 0 for i in range(seats)])
        at_work = [one - 1 for one in at_work if one > 1]
        rounds += 1
    return rounds


lengths = [10, 2, 3, 12, 2, 2, 9, 3, 4, 2, 8, 2]
print('in groups:', fixed(lengths, 4), 'rounds; continuous:', continuous(lengths, 4))
```
```python tests
L = [10, 2, 3, 12, 2, 2, 9, 3, 4, 2, 8, 2]
check('in groups of four', lambda: fixed(L, 4), 29)
check('continuous', lambda: continuous(L, 4), 20)
check('one seat', lambda: continuous([2, 3], 1), 5)
check('in the order they came: two seats, and the long one came last', lambda: continuous([1, 1, 5], 2), 6)
check('never fewer than the longest', lambda: continuous([7, 1], 8), 7)
```
```done
The same cards, and half as much again done. This one idea changed what it costs to run such models.
```
```python answer
def fixed(lengths, seats):
    return sum(max(lengths[i:i + seats]) for i in range(0, len(lengths), seats))


def continuous(lengths, seats):
    waiting, at_work, rounds = list(lengths), [], 0
    while waiting or at_work:
        while waiting and len(at_work) < seats:
            at_work.append(waiting.pop(0))
        at_work = [one - 1 for one in at_work if one > 1]
        rounds += 1
    return rounds
```
```python answer the-picture-left-in
def fixed(lengths, seats):
    return sum(max(lengths[i:i + seats]) for i in range(0, len(lengths), seats))


def continuous(lengths, seats):
    waiting, at_work, rounds = list(lengths), [], 0
    while waiting or at_work:
        while waiting and len(at_work) < seats:
            at_work.append(waiting.pop(0))
        print('@bars left-to-write', [at_work[i] if i < len(at_work) else 0 for i in range(seats)])
        at_work = [one - 1 for one in at_work if one > 1]
        rounds += 1
    return rounds
```

<!-- cell -->

Each of these systems is the same few ideas: numbers on an envelope, caches and queues, keys that cut well, logs and copies, and what to do when a part fails. What changes is which matters most, and a good design says so before it is asked.
