workspace: systems | System design
project: sd5 | 5 · Whole designs

# Short links
The classic first question. Somebody gives a long address and gets a short one. A press on it leads to the long one.

**Ask first.** How many? 100 million new ones a month, and 100 presses for each. So 40 writes a second, and 4,000 reads: nearly all is reading, and nothing ever changes. A cache will do wonders.

**The short name.** Count up, and write the number with 62 signs: 0-9, a-z, A-Z. Seven signs are enough for 3.5 million million.

**Then** the rest: a table of name and address, cut up by name.

> **Try it.** Write `short(n)` and `number(name)`, which undoes it.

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

# What my friends wrote
Open the app, and see the newest posts of everyone you follow. Two ways:

- **On reading**: ask for the posts of all 500 you follow, and merge. Writing is cheap, opening is slow.
- **On writing**: when somebody posts, put it in the list of each follower. Opening is one read. But one with 50 million followers makes 50 million writes.

So do both. Ordinary people are handed out as they write. The famous few are merged in as you read.

> **Try it.** Write `post` and `feed`. Whoever has more than `FAMOUS` followers is not handed out. A feed has the newest first.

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
check('feeds, with few writes', play, (['bye', 'new song', 'hello'], ['lunch', 'new song'], ['new song'], 3))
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
A message must come within a moment, in the right order, and must not get lost, though phones go in and out of tunnels.

- The phone keeps a **connection open**, so the server can speak first.
- Phones' clocks are wrong. So the server gives each message of a conversation the **next number**. That is the order.
- The phone remembers the last number it has. When it comes back it says "I have up to 41", and gets the rest. Nothing is lost, and nothing needs to be guessed.
- The phone may send twice. Each message has an id made by the phone, so the second is recognised.

> **Try it.** Write `send` and `since`.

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
check('numbered once, and caught up', play, ([1, 2, 1, 3], [(1, 'hi'), (2, 'yes'), (3, 'good')], [(3, 'good')], []))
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
"How many visited today?" To count each once, you must remember everyone: for a thousand million people, many gigabytes. And that for every page.

If about right will do, there is a trick. Hash each visitor, and look at how many **zeros** the hash begins with. Ten zeros in a row are as rare as ten heads in a row. Whoever has seen that has probably seen about 1,000 different ones.

One such guess is wild. So keep many of them side by side, and take a careful mean. **HyperLogLog** counts thousands of millions in 12 KB, within 1%.

> **Try it.** Write `add`. The first 8 bits say which of 256 places, and `zeros(rest)` + 1 is kept there if it is larger.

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

# Serve a language model
A question of our own time. A thousand people talk to a model at once. Cards are dear, and each should be kept busy.

One after another wastes the card. Wait for 32 and run them together, and the one with the shortest answer waits for the longest.

**Continuous batching**: work one word at a time. After each word, whoever is finished leaves, and whoever waits takes their seat **at once**.

> **Try it.** Write the line that fills the empty seats. `lengths` is how many words each needs, and the answer is the number of rounds.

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
