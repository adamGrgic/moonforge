workspace: dsa | Data structures and algorithms
project: dsa4 | 4 · Hash tables

# A number for every word
A list finds place 7 at once. It would be lovely to find `"apple"` at once too. For that we need a number for every word.

A **hash function** makes one. It stirs all the letters into one number, always the same for the same word. Then `number % places` says where it goes.

A good one spreads similar words far apart. This one only adds up the letters, so `stop`, `pots` and `spot` land together.

- The bars show how many words fall into each of 16 places.

> **Try it.** Make it better: before adding each letter, multiply what you have by 31. Now the order counts too.

```python start stir.py
def stir(word):
    number = 0
    for letter in word:
        number += ord(letter)
    return number


words = [a + b + c for a in 'abcdefgh' for b in 'aeiou' for c in 'lmnprst']
places = [0] * 16
for word in words:
    places[stir(word) % 16] += 1
print('@bars words', places)
print(stir('stop'), stir('pots'), stir('spot'))
```
```python tests
check('the same word gives the same number', lambda: stir('apple') == stir('apple'))
check('stop and pots differ', lambda: stir('stop') != stir('pots'))
check('ab', lambda: stir('ab'), 97 * 31 + 98)
check('nothing', lambda: stir(''), 0)
```
```done
That is the very function Java uses for its words.
```
```python answer
def stir(word):
    number = 0
    for letter in word:
        number = number * 31 + ord(letter)
    return number
```

# When two want one place
Two words will meet in one place sooner or later. With 23 people in a room, two of them likely share a birthday, though there are 365 days.

The simplest answer: let every place hold a **small list**. To find a word, go to its place and look along the few that are there.

With as many places as things, such a list is one or two long. That is the O(1) of a dictionary: on the whole, not by promise.

> **Try it.** Write `get` and `put`. `put` must change a key that is there already, and not add it twice.

```python start table.py
class Table:
    def __init__(self, places=8):
        self.places = [[] for _ in range(places)]

    def _place(self, key):
        return self.places[hash(key) % len(self.places)]

    def put(self, key, value):
        pass                 # each entry is a small list: [key, value]

    def get(self, key):
        return None


t = Table()
t.put('apple', 3)
t.put('pear', 5)
t.put('apple', 4)
print(t.get('apple'), t.get('pear'), t.get('plum'))
```
```python tests
def play():
    t = Table(2)
    for i in range(20):
        t.put(i, i * i)
    t.put(3, 'three')
    return [t.get(3), t.get(19), t.get(99), sum(len(one) for one in t.places)]
check('twenty keys in two places', play, ['three', 361, None, 20])
def words():
    t = Table()
    t.put('a', 1); t.put('b', 2); t.put('a', 3)
    return [t.get('a'), t.get('b')]
check('a key that is there is changed', words, [3, 2])
```
```done
You have built a dictionary.
```
```python answer
class Table:
    def __init__(self, places=8):
        self.places = [[] for _ in range(places)]

    def _place(self, key):
        return self.places[hash(key) % len(self.places)]

    def put(self, key, value):
        place = self._place(key)
        for entry in place:
            if entry[0] == key:
                entry[1] = value
                return
        place.append([key, value])

    def get(self, key):
        for entry in self._place(key):
            if entry[0] == key:
                return entry[1]
        return None
```

# Walk on to the next
There is another answer to two in one place: **take the next free one**. To find a key, start at its place and walk on until you meet it, or an empty place.

Everything lies in one row, side by side in memory. Real machines love that, and most fast tables work so. But they must not get too full: the walks grow.

- The chart shows how long a walk is as the table fills. Look what happens after 80 in a hundred.

> **Try it.** Write `walk(row, key)`. It gives back the place of the key, or of the first empty one (`None`) after where it belongs.

```python start probe.py
import random


def walk(row, key):
    at = hash(key) % len(row)
    # go on while the place is taken by another key; after the end comes the front
    return at


random.seed(1)
row = [None] * 1000
for n in range(950):
    key = random.randrange(10 ** 9)
    at = walk(row, key)
    if n % 25 == 0:
        print('@line steps', n / 10, (at - key) % 1000 + 1)
    row[at] = key
print(sum(one is not None for one in row), 'of 950 are in it')
```
```python tests
check('an empty row', lambda: walk([None] * 4, 2), 2)
check('taken: the next', lambda: walk([None, None, 6, None], 2), 3)
check('round the end', lambda: walk([None, None, None, 7], 3), 0)
check('it is there already', lambda: walk([None, 9, 1, 5], 5), 3)
```
```done
So a table is made larger long before it is full, mostly at 70 in a hundred.
```
```python answer
def walk(row, key):
    at = hash(key) % len(row)
    while row[at] is not None and row[at] != key:
        at = (at + 1) % len(row)
    return at
```

# Remember what you saw
Which two numbers add up to 9? This time the list is in no order, so two fingers do not help.

Walk along it once. At each number ask: **have I seen what is missing?** A dictionary of what was seen, with where it was, answers at once.

This is the most asked question of all in interviews, and the pattern behind hundreds: turn "look for a partner" into "look it up".

> **Try it.** Write `two_sum(a, target)`. It gives back the two places, the earlier one first.

```python start two_sum.py
def two_sum(a, target):
    seen = {}                      # number -> its place
    for at, one in enumerate(a):
        pass
    return None


print(two_sum([2, 11, 7, 15], 9))
```
```python tests
check('2, 11, 7, 15 for 9', lambda: two_sum([2, 11, 7, 15], 9), (0, 2))
check('the same number twice', lambda: two_sum([3, 3], 6), (0, 1))
check('not one number with itself', lambda: two_sum([3, 4], 6), None)
check('below nothing', lambda: two_sum([-1, 5, 4, -3], 1), (2, 3))
```
```done
Look first and remember after, or a number finds itself.
```
```python answer
def two_sum(a, target):
    seen = {}
    for at, one in enumerate(a):
        if target - one in seen:
            return (seen[target - one], at)
        seen[one] = at
    return None
```

# What makes two the same?
Group the words that are made of the same letters: `eat`, `tea` and `ate`.

Comparing every two is O(n²). Better: find a **key that is the same exactly for those that belong together**, and let a dictionary gather them.

For these words, the letters in order will do: `aet`.

Much hard-looking work is only the search for the right key. Rows of a table by their month. Photos by what they show. Requests by who sent them.

> **Try it.** Write `key(word)`, and then `groups(words)`. The groups come in the order in which their first word came.

```python start groups.py
def key(word):
    return word


def groups(words):
    all = {}
    for word in words:
        all.setdefault(key(word), []).append(word)
    return list(all.values())


print(groups(['eat', 'tea', 'tan', 'ate', 'nat', 'bat']))
```
```python tests
check('six words', lambda: groups(['eat', 'tea', 'tan', 'ate', 'nat', 'bat']), [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']])
check('how often a letter is there counts', lambda: groups(['aab', 'abb']), [['aab'], ['abb']])
check('none', lambda: groups([]), [])
```
```done
One good key, and the dictionary does the rest.
```
```python answer
def key(word):
    return ''.join(sorted(word))


def groups(words):
    all = {}
    for word in words:
        all.setdefault(key(word), []).append(word)
    return list(all.values())
```

# The least recently used
A **cache** keeps what was asked for lately, since it may well be asked for again. It has little room. When it is full, what was **used longest ago** goes.

It needs two things at once: finding by key, O(1), and knowing the oldest, O(1). A dictionary does the first and a chain the second. Put together, they do both.

Python's dictionary keeps the order in which keys were put in. So taking a key out and putting it in again makes it the newest.

> **Try it.** Write `get` and `put`. `next(iter(self.held))` is the oldest key.

```python start lru.py
class Cache:
    def __init__(self, room):
        self.room = room
        self.held = {}

    def get(self, key):
        return self.held.get(key)      # and it was just used...

    def put(self, key, value):
        self.held[key] = value         # and if there are too many...


c = Cache(2)
c.put('a', 1)
c.put('b', 2)
c.get('a')
c.put('c', 3)
print(list(c.held), '(b was used longest ago)')
```
```python tests
def play():
    c = Cache(2)
    c.put('a', 1); c.put('b', 2)
    said = [c.get('a')]
    c.put('c', 3)
    said += [c.get('b'), c.get('a'), c.get('c')]
    c.put('a', 9)
    c.put('d', 4)
    said += [c.get('c'), c.get('a'), c.get('d'), len(c.held)]
    return said
check('used ones stay', play, [1, None, 1, 3, None, 9, 4, 2])
```
```done
Processors, browsers and databases all have one of these. You meet it again in the course on system design.
```
```python answer
class Cache:
    def __init__(self, room):
        self.room = room
        self.held = {}

    def get(self, key):
        if key not in self.held:
            return None
        value = self.held.pop(key)
        self.held[key] = value
        return value

    def put(self, key, value):
        self.held.pop(key, None)
        self.held[key] = value
        if len(self.held) > self.room:
            del self.held[next(iter(self.held))]
```
