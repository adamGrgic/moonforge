workspace: dsa | Data structures and algorithms
project: dsa4 | 4 · Hash tables

# A number for every word
## A hash function
A list finds place 7 at once. It would be lovely to find `"apple"` at once too. For that we need a number for every word.

A **hash function** makes one. It stirs all the letters into one number, always the same for the same word. Then `number % places` says where it goes.

A good one spreads similar words far apart. The one below only adds up the letters, so `stop`, `pots` and `spot` land together. (`ord` gives the number a letter has: `ord('a')` is 97.)

- The bars show how many words fall into each of 16 places.

```diagram
across
title: From a word to its place: the letters are stirred into one number, and what is left after dividing by the count of places says where it goes
word[apple]:::0 -- stir the letters --> number(93029210):::2
number -- % 16 --> place[place 10]:::3
```

**In practice.** Pages that offer a download often give its SHA-256, a hash of the whole file. Work it out for the file you received. If the two differ, the file was damaged or changed on its way.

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
That is the function Java uses for its words, but Java keeps only the last 32 bits.
```
```python answer
def stir(word):
    number = 0
    for letter in word:
        number = number * 31 + ord(letter)
    return number
```

## How many places?
The number of places matters as much as the function. `n % 16` keeps only the last four bits of n. Numbers that differ only higher up all land together.

Here are 400 ids, each a multiple of 16, as ids handed out in blocks often are. Run it: all of them fall into one place of 16.

- What does `% 18` do with numbers that are all even?
- Which counts of places share no factor with 16?

> **Then.** Choose `PLACES`, from 16 to 20, so that no place holds more than 30 of these ids.

```python start places.py
IDS = [16 * i for i in range(400)]
PLACES = 16

places = [0] * PLACES
for one in IDS:
    places[one % PLACES] += 1
print('@bars ids', places)
print(PLACES, 'places, and the fullest holds', max(places))
```
```python tests
def fullest():
    places = [0] * PLACES
    for one in IDS:
        places[one % PLACES] += 1
    return max(places)
check('from 16 to 20 places', lambda: 16 <= PLACES <= 20, True)
check('no place holds more than 30', lambda: fullest() <= 30, True)
```
```done
17 or 19: a count of places that shares no factor with the pattern spreads it out. Tables that keep a power of two stir the number once more first.
```
```python answer
IDS = [16 * i for i in range(400)]
PLACES = 17
```

## Make two words meet
Even a good hash has words that meet. If somebody can find them, they can send a server thousands of keys that all land in one place. Every look then walks a long list.

Find one yourself, for the `stir` with 31 you wrote. For two letters it is the first times 31, and the second added: `'hi'` is 104 × 31 + 105.

- Make the first letter one larger. How much smaller must the second be?
- `chr` goes back from a number to its letter: `chr(97)` is `'a'`.

> **Then.** Write in `FRIEND` another word of two letters with the same number as `'hi'`.

```python start collide.py
def two(word):
    """What stir gives for a word of two letters."""
    return ord(word[0]) * 31 + ord(word[1])


FRIEND = 'hi'

print(two('hi'), two(FRIEND))
```
```python tests
def stir(word):
    number = 0
    for letter in word:
        number = number * 31 + ord(letter)
    return number
check('two letters', lambda: len(FRIEND) == 2 and FRIEND.isalpha(), True)
check('not hi itself', lambda: FRIEND != 'hi', True)
check('the same number', lambda: stir(FRIEND), stir('hi'))
```
```done
`iJ`. That is why Python stirs every word with a secret number of its own, chosen anew each time it starts: nobody outside can know which words meet.
```
```python answer
def two(word):
    return ord(word[0]) * 31 + ord(word[1])


FRIEND = 'iJ'
```

# When two want one place
## A small list in each place
Two words will meet in one place sooner or later. With 23 people in a room, two of them likely share a birthday, though there are 365 days.

The simplest answer: let every place hold a **small list**. To find a word, go to its place and look along the few that are there.

With as many places as things, such a list is mostly one or two long. That is the O(1) of a dictionary: on the whole, not by promise.

```diagram
across
title: A table of four places, each holding a small list of the keys that landed there
p0[place 0]:::7 --> apple[apple: 3]:::0 --> plum[plum: 7]:::0
p1[place 1]:::7
p2[place 2]:::7 --> pear[pear: 5]:::0
p3[place 3]:::7 --> fig[fig: 2]:::0 --> kiwi[kiwi: 4]:::0 --> lime[lime: 1]:::0
```

**In practice.** Python stirs a secret random number into the hash of every word, a new one each time it starts. So nobody outside can work out which words will meet. It is called hash randomisation.

> **Try it.** Write `get` and `put`. `put` must change a key that is there already, and not add it twice. For a key that is not there, `get` gives None.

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
def one_hash():
    t = Table()
    t.put(-1, 'less one'); t.put(-2, 'less two')
    return [t.get(-1), t.get(-2)]
check('-1 and -2, which have the same hash in Python', one_hash, ['less one', 'less two'])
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

## Grow before it is slow
Eight places are fine for twenty keys. For a million, each little list is 125,000 long, and O(1) is gone.

So a table **grows**: when it holds more than twice as many keys as it has places, it doubles its places. Doubling, as in the first part, keeps that cheap on the whole.

There is a catch. Where a key belongs depends on how many places there are. After growing, every key has to be **put in again**.

`class Growing(Table)` begins with all that a `Table` can do. Inside it, `super().put` is the `put` you wrote for `Table`.

> **Then.** Write `Growing`, a `Table` that counts its keys and grows. Putting a key that is there already does not count.

```python start growing.py on
class Growing(Table):
    def __init__(self, places=8):
        super().__init__(places)
        self.held = 0

    def put(self, key, value):
        super().put(key, value)


t = Growing()
for i in range(1000):
    t.put(i, i)
print(t.held, 'keys in', len(t.places), 'places')
print('the longest list is', max(len(one) for one in t.places))
```
```python tests
def filled(n):
    t = Growing()
    for i in range(n):
        t.put(i, i * 2)
    return t
check('it counts its keys', lambda: filled(1000).held, 1000)
check('it has grown', lambda: len(filled(1000).places) >= 500, True)
def all_found():
    t = filled(1000)
    return all(t.get(i) == i * 2 for i in range(1000))
check('and every key is still found', all_found, True)
check('the lists stay short', lambda: max(len(one) for one in filled(1000).places) <= 4, True)
def again():
    t = Growing()
    for _ in range(3):
        t.put('a', 1)
    return t.held
check('the same key three times is one', again, 1)
def with_none():
    t = Growing()
    t.put('a', None)
    t.put('a', None)
    return t.held
check('and so is one put in twice with the value None', with_none, 1)
check('16 keys in 8 places are just twice as many, not more: it has not grown yet', lambda: len(filled(16).places), 8)
```
```done
Every key moves when the table doubles, and still each put is O(1) on the whole. Python's dictionary grows in the same way.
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


class Growing(Table):
    def __init__(self, places=8):
        super().__init__(places)
        self.held = 0

    def put(self, key, value):
        if not any(entry[0] == key for entry in self._place(key)):
            self.held += 1
        super().put(key, value)
        if self.held > 2 * len(self.places):
            entries = [entry for place in self.places for entry in place]
            self.places = [[] for _ in range(2 * len(self.places))]
            for key, value in entries:
                super().put(key, value)
```

## Sooner than you think
Back to the birthdays. The chance that **nobody** shares is easier to work out. The second person misses the first: 364 in 365. The third misses both: 363 in 365. Multiply on.

The chance that two do share is 1 less that.

| People | Chance two share a birthday |
|---:|---:|
| 5 | 0.027 |
| 10 | 0.117 |
| 15 | 0.253 |
| 20 | 0.411 |
| 23 | 0.507 |
| 30 | 0.706 |
| 40 | 0.891 |
| 50 | 0.970 |
| 60 | 0.994 |

Press **Chart**: the chance climbs fast, and is past a half long before there is one person for every ten days.

> **Then.** Write `shared(people, days)`. Then find `FIRST` with a loop: the fewest keys at which two in one place is more likely than not, for a table of a million places.

```python start birthdays.py
def shared(people, days):
    """The chance that at least two of so many people share a day."""
    return 0.0


FIRST = None

print(round(shared(23, 365), 3), 'for 23 people')
```
```python tests
check('23 people', lambda: shared(23, 365), 0.5072972343239857)
check('one person alone', lambda: shared(1, 365), 0.0)
check('more people than days', lambda: shared(366, 365), 1.0)
check('a million places', lambda: FIRST, 1178)
```
```done
1,178 keys, for a million places. Meeting comes at about the root of the number of places, so a table has to plan for it from the start.
```
```python answer
def shared(people, days):
    none = 1.0
    for i in range(people):
        none *= (days - i) / days
    return 1 - none


FIRST = 1
while shared(FIRST, 1_000_000) <= 0.5:
    FIRST += 1
```

# Walk on to the next
## Take the next free place
Another answer to two in one place: **take the next free one**. To find a key, start at its place and walk on until you meet it, or an empty place.

Everything lies in one row, side by side in memory. Real machines love that, and most fast tables work so. But they must not get too full: the walks grow, and in a full row a walk for a missing key never ends.

- The chart shows the walks as the table fills. Look what happens after 80 in a hundred.

Step it: each step puts one key in a row of 40. Taken places run together, and past three quarters full the walks grow long.

```sim
// A row of 40 places filling with keys, each walking on from where it belongs to the next free place. Watch clusters form and join, and the walks lengthen as the row fills.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'fill', kind: 'number', default: 0.9, range: [0.2, 1], says: 'How full the row is let to get' }],
        measures: [{ name: 'walk' }, { name: 'held' }],
      },
      init: (params, seed) => ({ row: Array(40).fill(false), fill: params.fill, held: 0, walk: 0, from: -1, to: -1, random: seed }),
      step(state) {
        if (state.held >= Math.floor(state.fill * 40) || state.held === 40) return state;
        const [chance, random] = drawn(state.random);
        const from = Math.floor(chance * 40);
        let to = from;
        let walk = 1;
        while (state.row[to]) (to = (to + 1) % 40), (walk += 1);
        const row = [...state.row];
        row[to] = true;
        return { ...state, row, held: state.held + 1, walk, from, to, random };
      },
      measures: (state) => ({ walk: state.walk, held: state.held }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const wide = (view.width - 24) / 40;
        state.row.forEach((taken, at) => {
          const walked = state.from >= 0 && (state.from <= state.to ? at >= state.from && at <= state.to : at >= state.from || at <= state.to);
          c.fillStyle = at === state.to ? view.look.accent : walked ? view.look.tints.orange : taken ? view.look.inks[0] : view.look.faint;
          c.fillRect(12 + at * wide + 1, 80, wide - 2, 50);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`${state.held} of 40 taken.`, 12, 160);
        const said = `The last key belonged at ${state.from}\nand walked ${state.walk} places.`;
        // On a phone it goes in two lines.
        (view.width < 400 ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, 178 + 17 * at));
      },
      says: (state) => `${state.held} of 40 taken; the last walk was ${state.walk} long.`,
    },
  },
  { title: 'Walking on to the next', steps: 40, rate: 3, charts: ['walk'] },
);
```

**In practice.** Python's own dictionary walks on to a free place too, but not to the next one. It jumps about, led by the whole of the key's hash, so that keys which begin at one place soon part, and do not pile up side by side.

> **Try it.** Write `walk(row, key)`. It gives back the place of the key, or of the first empty one (`None`), beginning where it belongs.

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
check('taken by the key 0', lambda: walk([0, None, None, None], 4), 1)
```
```done
So a table is made larger long before it is full, often at about 70 in a hundred.
```
```python answer
def walk(row, key):
    at = hash(key) % len(row)
    while row[at] is not None and row[at] != key:
        at = (at + 1) % len(row)
    return at
```

## Taking one out
Taking a key out of such a row has a trap. Put 1, 9 and 17 into 8 places: all belong at place 1, so they lie at 1, 2 and 3.

Now take 9 out by writing `None` there. Look for 17: the walk starts at 1, meets the empty place 2, and stops. 17 is lost, though it is still there.

The cure is a **gravestone**. A key taken out leaves `GONE` in its place. A walk goes past it, as past any other key, and `put` may use the first one it passes. But first it must walk on to an empty place, for the key may lie there already, further along.

> **Then.** Mend `remove`, and let `put` use the first gravestone on its walk.

```python start gone.py
GONE = 'gone'


class Row:
    def __init__(self, room=8):
        self.row = [None] * room

    def _walk(self, key):
        at = key % len(self.row)
        while self.row[at] is not None and self.row[at] != key:
            at = (at + 1) % len(self.row)
        return at

    def has(self, key):
        return self.row[self._walk(key)] == key

    def put(self, key):
        self.row[self._walk(key)] = key

    def remove(self, key):
        at = self._walk(key)
        if self.row[at] == key:
            self.row[at] = None


r = Row()
for key in [1, 9, 17]:
    r.put(key)
r.remove(9)
print(r.row, 'and 17 is found:', r.has(17))
```
```python tests
def made():
    r = Row()
    for key in [1, 9, 17]:
        r.put(key)
    r.remove(9)
    return r
check('17 is found after 9 goes', lambda: made().has(17), True)
check('9 is gone', lambda: made().has(9), False)
def back():
    r = made()
    r.put(9)
    return r.has(9) and r.has(17)
check('9 can come back', back)
def reused():
    r = made()
    r.put(25)
    return r.row[2] == 25 and r.has(25)
check('a new key takes the gravestone', reused)
def again():
    r = made()
    r.put(17)
    return r.row.count(17)
check('how often 17 lies there, once it is put in again', again, 1)
check('taking out what is not there', lambda: (made().remove(4), True)[1], True)
```
```done
A gravestone says "keep walking". Too many of them make walks long, so a table that has had many removed is built again from what is left.
```
```python answer
GONE = 'gone'


class Row:
    def __init__(self, room=8):
        self.row = [None] * room

    def _walk(self, key):
        at = key % len(self.row)
        while self.row[at] is not None and self.row[at] != key:
            at = (at + 1) % len(self.row)
        return at

    def has(self, key):
        return self.row[self._walk(key)] == key

    def put(self, key):
        if self.has(key):
            return
        at = key % len(self.row)
        while self.row[at] is not None and self.row[at] != GONE:
            at = (at + 1) % len(self.row)
        self.row[at] = key

    def remove(self, key):
        at = self._walk(key)
        if self.row[at] == key:
            self.row[at] = GONE
```

## Walk it on paper
Small numbers are their own hash in Python, so you can follow a row by hand. Ten places, and each key belongs at its last digit.

Put in, in this order: 12, 22, 5, 32, 15. Write where each one ends up.

Then look for 42, which is not there. Count every place the walk looks at, the empty one where it stops with them.

- The keys that belong at 2 and at 5 have run into each other. Such a run is called a **cluster**.

> **Then.** Fill in `WHERE` and `LOOKS`. Then run it to see the row.

```python start cluster.py
WHERE = {12: None, 22: None, 5: None, 32: None, 15: None}
LOOKS = None

row = [None] * 10
for key in WHERE:
    at = key % 10
    while row[at] is not None:
        at = (at + 1) % 10
    row[at] = key
print(row)
```
```python tests
def went():
    row = [None] * 10
    where = {}
    for key in [12, 22, 5, 32, 15]:
        at = key % 10
        while row[at] is not None:
            at = (at + 1) % 10
        row[at] = key
        where[key] = at
    looks, at = 1, 2
    while row[at] is not None:
        looks, at = looks + 1, (at + 1) % 10
    return where, looks
check('where each one is', lambda: WHERE, went()[0])
check('the looks for 42', lambda: LOOKS, went()[1])
```
```done
Six looks for a key that is not there, in a row of ten holding five. Clusters grow into each other, which is why walks get long so suddenly.
```
```python answer
WHERE = {12: 2, 22: 3, 5: 5, 32: 4, 15: 6}
LOOKS = 6
```

# Remember what you saw
## Look it up, not for it
Which two numbers add up to 9? This time the list is in no order, so two fingers do not help.

Walk along it once. At each number ask: **have I seen what is missing?** A dictionary of what was seen, with where it was, answers at once.

This is one of the most asked questions in interviews, and the pattern behind hundreds: turn "look for a partner" into "look it up".

```diagram
title: One pass, remembering what was seen: each number asks whether its partner came before it
take[Take the next number x]:::0 --> ask{Is target − x among those seen?}:::1
ask -- yes --> found(The two places):::3
ask -- no --> keep[Remember x and its place]:::2
keep --> take
```

**In practice.** Databases bring orders and customers together like this. They put one table into a dictionary, then walk along the other once and look up each partner. It is called a hash join.

> **Try it.** Write `two_sum(a, target)`. It gives back the two places, the earlier one first, or None where no two add up to the target.

```python start two_sum.py
def two_sum(a, target):
    seen = {}                      # number -> its place
    for at, one in enumerate(a):
        pass
    return None


print(two_sum([2, 11, 7, 15], 9))
```
```python tests
def places(a, target):
    got = two_sum(a, target)
    return tuple(got) if isinstance(got, list) else got
check('2, 11, 7, 15 for 9', lambda: places([2, 11, 7, 15], 9), (0, 2))
check('the same number twice', lambda: places([3, 3], 6), (0, 1))
check('not one number with itself', lambda: places([3, 4], 6), None)
check('numbers below 0', lambda: places([-1, 5, 4, -3], 1), (2, 3))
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
```python answer as-a-list
def two_sum(a, target):
    seen = {}
    for at, one in enumerate(a):
        if target - one in seen:
            return [seen[target - one], at]
        seen[one] = at
    return None
```

## Count them, all of them
Now count **every** pair of places that adds up to the target. In `[1, 5, 7, -1, 5]` for 6 there are three: 1 and 5, 1 and the other 5, and 7 and -1.

A number can pair with each one seen before it that it fits. So the dictionary must say how many times each number was seen, not where. `seen.get(x, 0)` gives what is kept under `x`, or 0 where there is nothing.

The check gives it 100,000 ones, asks for 2, and waits half a second. Every two places make a pair, so the count is large: nearly five thousand million.

> **Then.** Write `count_pairs(a, target)` with one pass.

```python start count.py
import time


def count_pairs(a, target):
    """How many pairs of places i < j have a[i] + a[j] == target."""
    seen = {}                # number -> how many times it was seen
    count = 0
    return count


print(count_pairs([1, 5, 7, -1, 5], 6))
```
```python tests
check('1, 5, 7, -1, 5 for 6', lambda: count_pairs([1, 5, 7, -1, 5], 6), 3)
check('three the same', lambda: count_pairs([3, 3, 3], 6), 3)
check('none', lambda: count_pairs([1, 2], 5), 0)
check('not a number with itself', lambda: count_pairs([3], 6), 0)
def quick():
    n = 3_125                    # doubled up to 100,000, so that a slow way is told so before its time is up
    while n <= 100_000:
        began = time.perf_counter()
        found = count_pairs([1] * n, 2)
        if found != n * (n - 1) // 2 or time.perf_counter() - began > 0.5:
            return False
        n *= 2
    return True
check('100,000 ones within half a second', quick)
```
```done
Look, then add yourself: each one counts the partners that came before it. No pair is counted twice, and no number pairs with itself.
```
```python answer
import time


def count_pairs(a, target):
    seen = {}
    count = 0
    for one in a:
        count += seen.get(target - one, 0)
        seen[one] = seen.get(one, 0) + 1
    return count
```

## The longest run
In `[100, 4, 200, 1, 3, 2]` the numbers 1, 2, 3 and 4 are all there: a run of four. How long is the longest run?

`longest_run` puts them in a set, and counts up from **every** number. It is right. But in a run of 6,000, it counts the run from each of its 6,000 numbers.

Only one of them is worth counting from: the one with nothing just below it.

> **Then.** Make `longest_run` answer for 6,000 numbers in a tenth of a second, and for eight times as many in eight times that.

```python start run.py
import random
import time


def longest_run(numbers):
    """The most numbers in a row, such as 4, 5, 6, 7, that are all in the list."""
    have = set(numbers)
    most = 0
    for x in have:
        length = 1
        while x + length in have:
            length += 1
        most = max(most, length)
    return most


numbers = list(range(6000))
random.Random(2).shuffle(numbers)
began = time.perf_counter()
print(longest_run(numbers), 'in', round(time.perf_counter() - began, 2), 's')
```
```python tests
check('100, 4, 200, 1, 3, 2', lambda: longest_run([100, 4, 200, 1, 3, 2]), 4)
check('twice the same', lambda: longest_run([5, 5, 6]), 2)
check('none', lambda: longest_run([]), 0)
check('two runs', lambda: longest_run([10, 11, 1, 2, 3, 12, 13, 14]), 5)
check('one number missing between two runs: 3, 4, 5 is a run of its own', lambda: longest_run([1, 3, 4, 5]), 3)
def quick():
    for times in (1, 2, 4, 8):
        numbers = list(range(6000 * times))
        random.Random(2).shuffle(numbers)
        began = time.perf_counter()
        found = longest_run(numbers)
        if found != 6000 * times or time.perf_counter() - began > 0.1 * times:
            return False
    return True
check('6,000 numbers within a tenth of a second, and 48,000 within eight', quick)
```
```done
Each number is looked at a few times at most, so it is O(n), with no sorting at all.
```
```python answer
import random
import time


def longest_run(numbers):
    have = set(numbers)
    most = 0
    for x in have:
        if x - 1 in have:
            continue
        length = 1
        while x + length in have:
            length += 1
        most = max(most, length)
    return most
```

# What makes two the same?
## The right key
Group the words that are made of the same letters: `eat`, `tea` and `ate`.

Comparing every two is O(n²). Better: find a **key that is the same exactly for those that belong together**, and let a dictionary gather them.

For these words, the letters in order will do: `aet`. `all.setdefault(k, [])` gives the list kept under `k`, and first puts in an empty one where there is none.

Much hard-looking work is only the search for the right key. Rows of a table by their month. Photos by what they show. Requests by who sent them.

```diagram
across
title: Words gathered by a key: the letters in order are the same exactly for words made of the same letters
eat[eat] --> aet(aet):::1
tea[tea] --> aet
ate[ate] --> aet
tan[tan] --> ant(ant):::2
nat[nat] --> ant
bat[bat] --> abt(abt):::3
```

**In practice.** In real data a good key can be hard to find. Two patients may share a name, and one patient's name may be spelled in two ways. Finding out which records belong to one person is called record linkage.

> **Try it.** Write `key(word)`. `groups(words)` is written already: it gives the groups in the order in which their first word came.

```python start groups.py
def key(word):
    return ''  # placeholder: replace this line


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
check('ad and bc share no letter', lambda: groups(['ad', 'bc']), [['ad'], ['bc']])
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

## The same, moved along
Another kind of same: words that are one another moved along the alphabet. `abc`, `bcd` and `xyz` are one shape. So are `az` and `ba`, since after z comes a again.

What stays the same when a word is moved? Not its letters. The **steps** between neighbouring letters do.

- The step from `a` to `c` is 2, and from `x` to `z` too.
- From `z` to `a` is 1, counted round: `% 26`.

> **Then.** Write a new `key`, so that `groups` gathers the words of one shape.

```python start shifted.py
def key(word):
    return ()  # placeholder: replace this line


def groups(words):
    all = {}
    for word in words:
        all.setdefault(key(word), []).append(word)
    return list(all.values())


print(groups(['abc', 'bcd', 'acd', 'xyz', 'az', 'ba', 'a', 'z']))
```
```python tests
check('eight words', lambda: groups(['abc', 'bcd', 'acd', 'xyz', 'az', 'ba', 'a', 'z']), [['abc', 'bcd', 'xyz'], ['acd'], ['az', 'ba'], ['a', 'z']])
check('the length counts', lambda: groups(['ab', 'abc']), [['ab'], ['abc']])
check('the order of the steps counts', lambda: groups(['acd', 'abd']), [['acd'], ['abd']])
check('steps of 1 and 12 are not 11 and 2', lambda: groups(['abn', 'aln']), [['abn'], ['aln']])
check('none', lambda: groups([]), [])
```
```done
A tuple of steps, with `% 26`. The key is whatever stays when the thing you do not care about changes.
```
```python answer
def key(word):
    return tuple((ord(b) - ord(a)) % 26 for a, b in zip(word, word[1:]))


def groups(words):
    all = {}
    for word in words:
        all.setdefault(key(word), []).append(word)
    return list(all.values())
```

## Which keys are sound?
A key must be the same for every two words that belong together, and **differ** for every two that do not. Most wrong keys fail the second half.

Here are five keys for words of the same letters. Read each, and decide which are sound, before you run anything.

A `lambda` is a function in one line: `lambda word: len(word)` takes `word` and gives back `len(word)`. `frozenset(word)` is the set of its letters.

- For each wrong one, can you think of two words it puts together that do not belong?

> **Then.** Write `True` or `False` for each in `SOUND`. Then run it: it looks for two words each key gets wrong.

```python start sound.py
from itertools import product

KEYS = {
    'sum': lambda word: sum(ord(c) for c in word),
    'sorted': lambda word: ''.join(sorted(word)),
    'letters': lambda word: frozenset(word),
    'counts': lambda word: tuple(word.count(c) for c in 'abcdefghijklmnopqrstuvwxyz'),
    'length': lambda word: len(word),
}

SOUND = {name: None for name in KEYS}

words = [''.join(one) for n in (2, 3) for one in product('abcd', repeat=n)]
for name, key in KEYS.items():
    pairs = ((a, b) for a in words for b in words if key(a) == key(b) and sorted(a) != sorted(b))
    wrong = next(pairs, None)
    print(f'{name:8} you said {SOUND[name]}, and it gets wrong: {wrong}')
```
```python tests
check('sum', lambda: SOUND['sum'], False)
check('sorted', lambda: SOUND['sorted'], True)
check('letters', lambda: SOUND['letters'], False)
check('counts', lambda: SOUND['counts'], True)
check('length', lambda: SOUND['length'], False)
```
```done
Two sound keys: the sorted letters, and the count of each letter. The second can be made in one pass, and sorting costs more.
```
```python answer
SOUND = {'sum': False, 'sorted': True, 'letters': False, 'counts': True, 'length': False}
```

# The least recently used
## A cache with little room
A **cache** keeps what was asked for lately, since it may well be asked for again. It has little room. When it is full, what was **used longest ago** goes.

It needs two things at once: finding by key, O(1), and knowing the oldest, O(1). A dictionary does the first and a chain the second. Put together, they do both.

Python's dictionary keeps the order in which keys were put in. So taking a key out and putting it in again makes it the newest.

**In practice.** It fails when things are read round and round, and there is one too many for the room. Each is thrown out just before it is needed again. In databases this is called sequential flooding.

> **Try it.** Write `get` and `put`. A `put` of a key that is there counts as using it, too. `next(iter(self.held))` is the oldest key.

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
def changed():
    c = Cache(2)
    c.put('a', 1); c.put('b', 2); c.put('b', 3)
    return [c.get('a'), c.get('b')]
check('a and b in room for 2, and b put in again', changed, [1, 3])
def nought():
    c = Cache(2)
    c.put('a', 0); c.put('b', 1)
    c.get('a')
    c.put('c', 2)
    return c.get('a')
check('a holds 0, was just used, and stays', nought, 0)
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

## How much room is enough?
A cache is only worth its room if it is **hit**: if what is asked for is in it. The share of requests that are found is its hit rate.

Here are 20,000 requests for pages, a few of them very popular, as on a real site. Use your `Cache`. A request that misses is put in, with any value but None.

> **Then.** Write `hit_rate(requests, room)`. Then find `SMALLEST`, the smallest of the rooms printed that finds at least nine requests in ten.

```python start hits.py on
import random


def hit_rate(requests, room):
    """The share of requests found in a Cache of this room."""
    return 0.0


r = random.Random(5)
pages = [int(r.paretovariate(1.2)) for _ in range(20_000)]
ROOMS = [1, 2, 4, 8, 16, 32, 64]
for room in ROOMS:
    print(room, 'places:', round(hit_rate(pages, room), 3))
SMALLEST = None
```
```python tests
check('a b a c b a with room for 2', lambda: hit_rate('abacba', 2), 1 / 6)
check('and with room for 3', lambda: hit_rate('abacba', 3), 0.5)
check('the smallest room for nine in ten', lambda: SMALLEST, min(room for room in ROOMS if hit_rate(pages, room) >= 0.9))
```
```done
A few places catch most of it, and each doubling after that buys less. Measure before you buy room.
```
```python answer
import random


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


def hit_rate(requests, room):
    if not requests:
        return 0.0
    cache = Cache(room)
    hits = 0
    for one in requests:
        if cache.get(one) is None:
            cache.put(one, True)
        else:
            hits += 1
    return hits / len(requests)


r = random.Random(5)
pages = [int(r.paretovariate(1.2)) for _ in range(20_000)]
ROOMS = [1, 2, 4, 8, 16, 32, 64]
SMALLEST = 16
```
```python answer with-no-word-for-no-requests
import random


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


def hit_rate(requests, room):
    cache = Cache(room)
    hits = 0
    for one in requests:
        if cache.get(one) is None:
            cache.put(one, True)
        else:
            hits += 1
    return hits / len(requests)


r = random.Random(5)
pages = [int(r.paretovariate(1.2)) for _ in range(20_000)]
ROOMS = [1, 2, 4, 8, 16, 32, 64]
SMALLEST = next(room for room in ROOMS if hit_rate(pages, room) >= 0.9)
```

## With your own chain
Most languages have no dictionary that keeps order. There the cache is built from its two parts: a dictionary that finds a key's **node**, and a chain of nodes from the oldest to the newest.

The chain has links both ways and a stand-in at each end, so taking a node out of the middle is two links, with no special cases.

- Used: take its node out, and put it back just before `newest`.
- Too many: the node after `oldest` goes, from the chain and from the dictionary.

```diagram
across
title: The cache's two parts: a dictionary that finds each key's node, and a chain of nodes from the oldest to the newest
held{the dictionary}:::7 -.-> a
held -.-> b
held -.-> c
oldest(oldest):::7 --> a[a]:::0 --> b[b]:::0 --> c[c]:::0 --> newest(newest):::7
```

> **Then.** Write `_unlink`, `_append`, `get` and `put`, keeping the order in the chain alone.

```python start chained.py
class Node:
    def __init__(self, key=None, value=None):
        self.key, self.value = key, value
        self.before = self.after = None


class Cache:
    def __init__(self, room):
        self.room = room
        self.held = {}                      # key -> its node
        self.oldest, self.newest = Node(), Node()
        self.oldest.after, self.newest.before = self.newest, self.oldest

    def _unlink(self, node):
        pass

    def _append(self, node):
        """Puts node just before self.newest."""
        pass

    def get(self, key):
        return None

    def put(self, key, value):
        pass

    def order(self):
        """The keys, oldest first, as the chain holds them."""
        out, node = [], self.oldest.after
        while node is not self.newest:
            out.append(node.key)
            node = node.after
        return out


c = Cache(2)
c.put('a', 1)
c.put('b', 2)
c.get('a')
c.put('c', 3)
print(c.order(), '(b was used longest ago)')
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
def order():
    c = Cache(3)
    for key in 'abc':
        c.put(key, key)
    c.get('a')
    c.put('b', 'B')
    c.put('d', 'd')
    back, node = [], c.newest.before
    while node is not c.oldest:
        back.append(node.key)
        node = node.before
    return c.order(), back
check('the chain, both ways', order, (['a', 'b', 'd'], ['d', 'b', 'a']))
def changed():
    c = Cache(2)
    c.put('a', 1); c.put('b', 2); c.put('b', 3)
    return [c.get('a'), c.get('b')]
check('a and b in room for 2, and b put in again', changed, [1, 3])
```
```done
A dictionary of nodes, and a chain with two stand-ins: this is how many caches are built.
```
```python answer
class Node:
    def __init__(self, key=None, value=None):
        self.key, self.value = key, value
        self.before = self.after = None


class Cache:
    def __init__(self, room):
        self.room = room
        self.held = {}
        self.oldest, self.newest = Node(), Node()
        self.oldest.after, self.newest.before = self.newest, self.oldest

    def _unlink(self, node):
        node.before.after = node.after
        node.after.before = node.before

    def _append(self, node):
        node.before, node.after = self.newest.before, self.newest
        self.newest.before.after = node
        self.newest.before = node

    def get(self, key):
        node = self.held.get(key)
        if node is None:
            return None
        self._unlink(node)
        self._append(node)
        return node.value

    def put(self, key, value):
        node = self.held.get(key)
        if node:
            self._unlink(node)
        node = Node(key, value)
        self.held[key] = node
        self._append(node)
        if len(self.held) > self.room:
            gone = self.oldest.after
            self._unlink(gone)
            del self.held[gone.key]

    def order(self):
        out, node = [], self.oldest.after
        while node is not self.newest:
            out.append(node.key)
            node = node.after
        return out
```

## What this part gave you
- A hash turns a key into a place. How many places matters as much as the stirring.
- When two want one place: a small list in each, or a walk on to the next, with gravestones.
- A table grows by doubling, and every key is put in again.
- Look it up instead of looking for it: partners, counts, runs.
- Much of the work is finding the key: what stays the same for what belongs together.
- A dictionary and a chain together make a cache.

`dict` and `set` are this part, made well. Ask of each loop whether one of them would take it away.
