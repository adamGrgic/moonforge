workspace: dsa | Data structures and algorithms
project: dsa10 | 10 · Further on

# Numbers are bits
## Tricks with bits
A number is a row of bits, and a processor works on all of them at once. A few tricks:

- `x & 1` is the last bit: odd or even.
- `x & (x - 1)` takes away the **lowest 1**. So counting the ones takes as many steps as there are ones.
- `x ^ y` is 1 where they differ, and `x ^ x` is 0.

Run the example, and read each trick in binary.

```python example see.py
for x in [12, 13, 40]:
    print(f'{x:>3} is {x:08b}: x & 1 is {x & 1}, and x & (x - 1) is {x & (x - 1):08b}')
print(f'12 ^ 10 is {12 ^ 10:04b}, from {12:04b} and {10:04b}')
print(f'and 13 ^ 13 is {13 ^ 13}')
```

## One that stands alone
The last of these tricks, `x ^ x` is 0, solves a riddle. In a list every number stands twice, but for one. Which? Put `^` between all of them: the pairs cancel out, in any order.

![Twelve in bits, beside x - 1, x & (x - 1) and x & -x: taking one away strikes out the lowest 1](figures/bits.svg)

**In practice.** RAID 5 protects disks with this. For each group of blocks, one disk holds all the others joined by `^`. If a disk fails, `^` over those that are left gives back what was on it.

> **Try it.** Write `ones(x)` and `alone(a)`, without turning anything into text.

```python start bits.py
def ones(x):
    count = 0
    return count


def alone(a):
    return 0


print(f'{13:b}', ones(13), alone([4, 1, 2, 1, 2]))
```
```python tests
check('ones', lambda: [ones(x) for x in (0, 1, 13, 255, 1 << 40)], [0, 1, 3, 8, 1])
class Mute(int):
    def __format__(self, how):
        return '0'
def muted():
    global bin
    def bin(x):
        return '0b0'
    try:
        return ones(Mute(13))
    finally:
        del bin
check('ones of 13, when no text can be made of it', muted, 3)
check('4, 1, 2, 1, 2', lambda: alone([4, 1, 2, 1, 2]), 4)
check('only one', lambda: alone([9]), 9)
```
```done
No room at all, and one pass. Counting ones is so useful that processors have an instruction for it.
```
```python answer
def ones(x):
    count = 0
    while x:
        x &= x - 1
        count += 1
    return count


def alone(a):
    left = 0
    for one in a:
        left ^= one
    return left
```

## One 1 alone
A power of two has **one** 1 in binary: 8 is `1000`. Take its lowest 1 away with `x & (x - 1)`, and nothing is left. Any other number above 0 keeps a 1.

The other way round: what is the smallest power of two that is at least x? Tables, rings and buffers are often made that size, so that `% size` can be `& (size - 1)`.

- `x.bit_length()` is how many bits x needs.
- `1 << k` is a 1 with k zeros after it: 2ᵏ.

> **Further.** Write `power_of_two(x)` with no loop, and `next_power(x)` for x of 1 or more, which may have one.

```python start powers.py
def power_of_two(x):
    return False  # placeholder: replace this line


def next_power(x):
    return 0  # placeholder: replace this line


print([x for x in range(20) if power_of_two(x)], next_power(5), next_power(1000))
```
```python tests
check('powers of two up to 20', lambda: [x for x in range(20) if power_of_two(x)], [1, 2, 4, 8, 16])
check('a large one, and one more', lambda: (power_of_two(1 << 40), power_of_two((1 << 40) + 1)), (True, False))
check('the next power', lambda: [next_power(x) for x in (1, 2, 3, 5, 8, 9, 1000)], [1, 2, 4, 8, 8, 16, 1024])
```
```done
`x > 0 and x & (x - 1) == 0`. One line, and no loop: a few steps for the processor.
```
```python answer
def power_of_two(x):
    return x > 0 and x & (x - 1) == 0


def next_power(x):
    return 1 << (x - 1).bit_length()
```

## Two alone
Now **two** numbers stand once, and every other twice. `^` over all of them leaves the two put together: a ^ b. How to part them?

a and b differ, so a ^ b has a 1 somewhere. Take its lowest 1, with `x & -x`: in `-x` that 1 and the zeros after it are as in x, and every bit before it is the other way round. So `&` leaves only that 1. In that bit, one of the two has a 1 and the other a 0.

So split all the numbers by that bit. Each pile holds one of the two, and pairs. `^` each pile.

> **Further.** Write `two_alone(a)`, the smaller first, with no dictionary or set. The check watches the memory.

```python start two.py
import tracemalloc


def two_alone(a):
    return 0, 0


print(two_alone([1, 2, 1, 3, 2, 5]))
```
```python tests
check('1, 2, 1, 3, 2, 5', lambda: tuple(two_alone([1, 2, 1, 3, 2, 5])), (3, 5))
check('only the two', lambda: tuple(two_alone([7, 4])), (4, 7))
check('one of them is 0', lambda: tuple(two_alone([0, 6, 6, 9])), (0, 9))
def room():
    a = list(range(50_000)) * 2 + [10 ** 6, 10 ** 6 + 3]
    tracemalloc.start()
    found = tuple(two_alone(a))
    most = tracemalloc.get_traced_memory()[1]
    tracemalloc.stop()
    return found == (10 ** 6, 10 ** 6 + 3) and most < 10_000
check('100,002 numbers in O(1) room', room)
```
```done
One bit was enough to tell them apart. Bits that say "which side" are behind many tricks of this kind.
```
```python answer
import tracemalloc


def two_alone(a):
    both = 0
    for one in a:
        both ^= one
    bit = both & -both
    first = 0
    for one in a:
        if one & bit:
            first ^= one
    second = both ^ first
    return min(first, second), max(first, second)
```

# Find a word in a text
## A hash that rolls
Looking for a word of m letters at each place of a text of n takes up to n·m steps.

**Rabin and Karp** roll a hash along. Read the letters as one large number, kept below `SIZE` with `%`. Moving on by one letter, take away the first, multiply by the base and add the new one: O(1) a step.

Only where the numbers agree are the letters compared. That check matters, since two different words may have the same hash.

It is the sliding window again, over a number.

Step it: the window rolls one letter on, and its hash is changed, not worked out again. Only where the two hashes agree are the letters compared. Set the size to 1, and watch false agreements appear.

```sim
// A rolling hash looking for abra in abracadabra: the window's hash changes by one letter out and one in. Letters are compared only where the hashes agree; a small SIZE agrees falsely.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'size', kind: 'choice', default: '1000003', options: ['1000003', '13', '1'], says: 'What the hashes are kept below' }],
        measures: [{ name: 'compared' }, { name: 'found' }],
      },
      init(params) {
        const text = 'abracadabra';
        const word = 'abra';
        const size = Number(params.size);
        const hash = (piece) => [...piece].reduce((now, letter) => (now * 257 + letter.charCodeAt(0)) % size, 0);
        return { text, word, size, want: hash(word), now: hash(text.slice(0, 4)), at: 0, first: (257 ** 3) % size, compared: 0, found: 0, said: '' };
      },
      step(state) {
        const m = state.word.length;
        if (state.at > state.text.length - m) return state;
        let { compared, found } = state;
        let said = 'The hashes differ: no letters compared';
        if (state.now === state.want) {
          compared += 1;
          const same = state.text.slice(state.at, state.at + m) === state.word;
          if (same) found += 1;
          said = same ? 'The hashes agree, and so do the letters' : 'The hashes agree, but the letters do not';
        }
        const at = state.at + 1;
        let now = state.now;
        if (at + m <= state.text.length) {
          now = ((((now - state.text.charCodeAt(state.at) * state.first) % state.size) + state.size) * 257 + state.text.charCodeAt(at + m - 1)) % state.size;
        }
        return { ...state, at, now, compared, found, said, was: state.at };
      },
      measures: (state) => ({ compared: state.compared, found: state.found }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const m = state.word.length;
        const was = state.was ?? -1;
        // The letters stand closer where the stage is narrow.
        const wide = Math.min(30, (view.width - 40) / state.text.length);
        c.font = '24px sans-serif';
        [...state.text].forEach((letter, at) => {
          c.fillStyle = at >= was && at < was + m ? (state.said.endsWith('letters') ? view.look.tints.green : state.said.includes('but') ? view.look.tints.orange : view.look.accent) : view.look.ink;
          c.fillText(letter, 20 + at * wide, 70);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(state.said, 20, 120);
        const said = `Letters compared ${state.compared} times;\nabra found ${state.found} times`;
        // On a narrow phone it goes in two lines.
        (view.width < 332 ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 20, 150 + 17 * at));
      },
      says: (state) => `${state.compared} comparisons, ${state.found} found.`,
    },
  },
  { title: 'A hash that rolls', steps: 8, rate: 1 },
);
```

**In practice.** The program `rsync` brings an old copy of a file up to date over a network. It rolls a hash along to find the pieces the other side has already, and sends only the rest.

> **Try it.** Write the line that rolls `now` on by one letter.

```python start roll.py
BASE, SIZE = 257, 1_000_003


def find(text, word):
    n, m = len(text), len(word)
    if m > n:
        return -1
    first = pow(BASE, m - 1, SIZE)           # what the first letter counts for
    want = now = 0
    for a, b in zip(word, text):
        want = (want * BASE + ord(a)) % SIZE
        now = (now * BASE + ord(b)) % SIZE
    for at in range(n - m + 1):
        if now == want and text[at:at + m] == word:
            return at
        if at + m < n:
            pass                             # text[at] goes out, text[at + m] comes in
    return -1


print(find('the cat sat on the mat', 'sat'))
```
```python tests
check('sat', lambda: find('the cat sat on the mat', 'sat'), 8)
check('at the beginning', lambda: find('abc', 'ab'), 0)
check('at the end', lambda: find('abcabd', 'abd'), 3)
check('not there', lambda: find('aaaa', 'ab'), -1)
check('longer than the text', lambda: find('a', 'ab'), -1)
import random
random.seed(4)
long = ''.join(random.choice('ab') for _ in range(3000))
check('a long one', lambda: find(long, long[2000:2030]), long.find(long[2000:2030]))
def alike():
    global SIZE
    kept, SIZE = SIZE, 1
    try:
        return find('abcbd', 'bd')
    finally:
        SIZE = kept
check('with SIZE 1, where every hash agrees', alike, 3)
def looked():
    global ord
    looks, real = 0, ord
    def ord(letter):
        nonlocal looks
        looks += 1
        return real(letter)
    try:
        find('ab' * 500, 'b' * 100)
    finally:
        del ord
    return looks
check('rolled on, and not worked out again at each place', lambda: looked() <= 10_000, True)
```
```done
Programs that find copied homework, and those that store a file's equal parts once, roll hashes like this.
```
```python answer
BASE, SIZE = 257, 1_000_003


def find(text, word):
    n, m = len(text), len(word)
    if m > n:
        return -1
    first = pow(BASE, m - 1, SIZE)
    want = now = 0
    for a, b in zip(word, text):
        want = (want * BASE + ord(a)) % SIZE
        now = (now * BASE + ord(b)) % SIZE
    for at in range(n - m + 1):
        if now == want and text[at:at + m] == word:
            return at
        if at + m < n:
            now = ((now - ord(text[at]) * first) * BASE + ord(text[at + m])) % SIZE
    return -1
```

## How often are letters compared?
The letters are compared only where the hashes agree. How often is that? It depends on how large `SIZE` is.

`compared` works out each hash afresh, which is slow, and counts the comparing. Take `SIZE` to be 1: every hash is 0, so every place agrees.

- It stops at the first place where the word is.
- With `SIZE` large, two different pieces seldom agree.

> **Then.** Write in `COMPARED` at how many places the letters are compared in each case. Then run it.

```python start compared.py
BASE = 257
TEXT = 'the cat sat on the mat'


def hashed(piece, size):
    now = 0
    for letter in piece:
        now = (now * BASE + ord(letter)) % size
    return now


def compared(text, word, size):
    want, count = hashed(word, size), 0
    for at in range(len(text) - len(word) + 1):
        if hashed(text[at:at + len(word)], size) == want:
            count += 1
            if text[at:at + len(word)] == word:
                return count
    return count


COMPARED = {('sat', 1): None, ('sat', 1_000_003): None, ('dog', 1): None}

for (word, size), said in COMPARED.items():
    print(word, 'with SIZE', size, ': you said', said)
    print('   and it is', compared(TEXT, word, size))
```
```python tests
for (word, size) in COMPARED:
    check(f'{word} with SIZE {size}', lambda: COMPARED[word, size], compared(TEXT, word, size))
```
```done
9, 1 and 20. With a hash that tells nothing, it is the slow way again. A good size makes a false agreement about one in a million.
```
```python answer
BASE = 257
TEXT = 'the cat sat on the mat'


def hashed(piece, size):
    now = 0
    for letter in piece:
        now = (now * BASE + ord(letter)) % size
    return now


def compared(text, word, size):
    want, count = hashed(word, size), 0
    for at in range(len(text) - len(word) + 1):
        if hashed(text[at:at + len(word)], size) == want:
            count += 1
            if text[at:at + len(word)] == word:
                return count
    return count


COMPARED = {('sat', 1): 9, ('sat', 1_000_003): 1, ('dog', 1): 20}
```

## A piece in both
Has some piece of k letters been copied from one text into another? Roll the hash along the first text, and keep every hash with the places where it came. Then roll along the second. Where a hash is kept, compare the letters.

Keeping the pieces themselves would be simpler, and for long pieces it takes a great deal of room. The check gives two texts of 20,000 letters, k of 2,000, and watches the memory.

> **Then.** Write `shared_piece(a, b, k)` with rolled hashes.

```python start copied.py
import random
import tracemalloc

BASE, SIZE = 257, 1_000_003


def shared_piece(a, b, k):
    """Whether some piece of k letters is in both a and b."""
    return False


print(shared_piece('the cat sat', 'a sat mat', 3), shared_piece('abc', 'xyz', 2))
```
```python tests
check('the cat sat, a sat mat', lambda: shared_piece('the cat sat', 'a sat mat', 3), True)
check('nothing shared', lambda: shared_piece('abc', 'xyz', 2), False)
check('longer than a text', lambda: shared_piece('ab', 'ab', 3), False)
check('the last piece of both', lambda: shared_piece('abxy', 'cdxy', 2), True)
check('a piece as long as the whole first text', lambda: shared_piece('abc', 'xabc', 3), True)
def alike():
    global SIZE
    kept, SIZE = SIZE, 1
    try:
        return shared_piece('abcd', 'xbcy', 2), shared_piece('abcd', 'dcba', 2)
    finally:
        SIZE = kept
check('bc in both, then nothing, with SIZE 1, where every hash agrees', alike, (True, False))
def long():
    r = random.Random(3)
    a = ''.join(r.choice('ab') for _ in range(20_000))
    b = ''.join(r.choice('ab') for _ in range(20_000))
    copied = b[:9_000] + a[5_000:7_000] + b[11_000:]
    tracemalloc.start()
    found = shared_piece(a, copied, 2_000), shared_piece(a, b, 2_000)
    most = tracemalloc.get_traced_memory()[1]
    tracemalloc.stop()
    return found == (True, False) and most < 20_000_000
check('20,000 letters, pieces of 2,000', long)
```
```done
A number for each piece instead of the piece. Programs that find copied work keep only some of those numbers, and still see what was copied.
```
```python answer
import random
import tracemalloc

BASE, SIZE = 257, 1_000_003


def rolled(text, k):
    """The hash of every piece of k letters, with its place."""
    first = pow(BASE, k - 1, SIZE)
    now = 0
    for letter in text[:k]:
        now = (now * BASE + ord(letter)) % SIZE
    yield 0, now
    for at in range(len(text) - k):
        now = ((now - ord(text[at]) * first) * BASE + ord(text[at + k])) % SIZE
        yield at + 1, now


def shared_piece(a, b, k):
    if k > len(a) or k > len(b):
        return False
    kept = {}
    for at, one in rolled(a, k):
        kept.setdefault(one, []).append(at)
    for at, one in rolled(b, k):
        for place in kept.get(one, []):
            if a[place:place + k] == b[at:at + k]:
                return True
    return False
```

# Sums that change
## The lowest bit decides
Prefix sums answer "how much from here to there?" at once, as long as nothing changes. One change, and all that follow are wrong.

A **Fenwick tree** gives up a little of one for the other: both take O(log n). Place i holds the sum of as many numbers as its **lowest 1 bit** says, and number i is the last of them: place 12 (1100) holds four, numbers 9 to 12.

- To add up the first i: take place i, strike out the lowest 1 of i, and go on, until i is 0.
- To change number i: change place i by as much, **add** the lowest 1 to i, and go on, to the end of the places.

`i & -i` is the lowest 1.

![Sixteen places of the tree, each a bar over the numbers whose sum it holds: place 12 holds four, place 16 all sixteen](figures/fenwick.svg)

**In practice.** Peter Fenwick described this tree for compressing data. A method called arithmetic coding needs the sum of the counts of all signs before the present one, and those counts can change with every sign that is read.

> **Try it.** Write `add` and `first`. Places count from 1.

```python start fenwick.py
class Sums:
    def __init__(self, n):
        self.held = [0] * (n + 1)

    def add(self, i, more):
        pass

    def first(self, i):
        """The sum of the first i numbers."""
        return 0


s = Sums(8)
for i, one in enumerate([3, 1, 4, 1, 5, 9, 2, 6], 1):
    s.add(i, one)
print('@bars held', s.held)
print(s.first(5), 'and from 3 to 6:', s.first(6) - s.first(2))
```
```python tests
def play():
    s = Sums(8)
    for i, one in enumerate([3, 1, 4, 1, 5, 9, 2, 6], 1):
        s.add(i, one)
    said = [s.first(i) for i in range(9)]
    s.add(3, 10)
    return said, s.first(2), s.first(8), s.held[8]
check('eight numbers, and one changed', play, ([0, 3, 4, 8, 9, 14, 23, 25, 31], 4, 41, 41))
def places():
    s = Sums(8)
    for i, one in enumerate([3, 1, 4, 1, 5, 9, 2, 6], 1):
        s.add(i, one)
    return s.held[3], s.held[6], s.held[4]
check('place 3 holds one number, place 6 two, place 4 four', places, (4, 14, 9))
def seven():
    s = Sums(7)
    for i in range(1, 8):
        s.add(i, i)
    return s.first(7)
check('seven numbers, 1 to 7: no step goes past the last place', seven, 28)
```
```done
Two lines each, and one of the cleverest uses of how numbers are written.
```
```python answer
class Sums:
    def __init__(self, n):
        self.held = [0] * (n + 1)

    def add(self, i, more):
        while i < len(self.held):
            self.held[i] += more
            i += i & -i

    def first(self, i):
        total = 0
        while i:
            total += self.held[i]
            i -= i & -i
        return total
```

## Built in one pass
Putting n numbers in with `add` takes n log n. There is a quicker way, since every place hands its sum on to just one other: its **parent**, `i + (i & -i)`.

So copy the numbers in, then walk the places once from 1 up. Each place, now whole, adds itself to its parent, if there is one. By the time a place is reached, everything below has handed it its part.

> **Then.** Write `built(numbers)` that way, without `add`. The check counts the calls of `add`.

```python start built.py on
import time


def built(numbers):
    """Sums of these numbers, made in one pass."""
    s = Sums(len(numbers))
    for i, one in enumerate(numbers, 1):
        s.add(i, one)
    return s


print(built([3, 1, 4, 1, 5, 9, 2, 6]).held)
```
```python tests
def by_adding(numbers):
    s = Sums(len(numbers))
    for i, one in enumerate(numbers, 1):
        s.add(i, one)
    return s.held
check('eight numbers', lambda: built([3, 1, 4, 1, 5, 9, 2, 6]).held, by_adding([3, 1, 4, 1, 5, 9, 2, 6]))
check('it still answers', lambda: built([3, 1, 4, 1, 5, 9, 2, 6]).first(5), 14)
check('none', lambda: built([]).held, [0])
def left():
    numbers = [3, 1, 4, 1]
    built(numbers)
    return numbers
check('the list it was given, afterwards', left, [3, 1, 4, 1])
def counted():
    calls = 0
    plain = Sums.add
    def add(self, i, more):
        nonlocal calls
        calls += 1
        plain(self, i, more)
    Sums.add = add
    try:
        s = built(list(range(200_000)))
    finally:
        Sums.add = plain
    return calls, s.first(200_000)
check('200,000 numbers: the calls of add, and the sum', counted, (0, 199_999 * 100_000))
class Counted(int):
    sums = 0
    def __add__(self, other):
        Counted.sums += 1
        return Counted(int(self) + int(other))
    __radd__ = __add__
def sums():
    Counted.sums = 0
    built([Counted(1) for _ in range(2 ** 14)])
    return Counted.sums
check('16,384 numbers with at most four additions each', lambda: sums() <= 4 * 2 ** 14, True)
```
```done
O(n): each place is touched twice. Built once and changed often, it is the shape most such sums take.
```
```python answer
import time


class Sums:
    def __init__(self, n):
        self.held = [0] * (n + 1)

    def add(self, i, more):
        while i < len(self.held):
            self.held[i] += more
            i += i & -i

    def first(self, i):
        total = 0
        while i:
            total += self.held[i]
            i -= i & -i
        return total


def built(numbers):
    s = Sums(len(numbers))
    s.held[1:] = numbers
    n = len(numbers)
    for i in range(1, n + 1):
        parent = i + (i & -i)
        if parent <= n:
            s.held[parent] += s.held[i]
    return s
```

## Which places, by hand
In a tree of 16 places, write the places that each of these touches, in the order it touches them. Work in binary.

- `first(13)`: 13 is `1101`. Strike out the lowest 1, again and again.
- `first(16)`.
- `add(5, …)`: 5 is `0101`. Add the lowest 1, while the place is at most 16.
- `add(9, …)`.

> **Then.** Fill in `READS` and `WRITES`. Then run it.

```python start by_hand.py
READS = {13: [], 16: []}
WRITES = {5: [], 9: []}

print('you said', READS, WRITES)
```
```python tests
def reads(i):
    out = []
    while i:
        out.append(i)
        i -= i & -i
    return out
def writes(i):
    out = []
    while i <= 16:
        out.append(i)
        i += i & -i
    return out
check('first(13)', lambda: READS[13], reads(13))
check('first(16)', lambda: READS[16], reads(16))
check('add(5)', lambda: WRITES[5], writes(5))
check('add(9)', lambda: WRITES[9], writes(9))
```
```done
Never more than log n + 1 places either way: one for each bit. Place 16 holds all sixteen, so `first(16)` reads it alone.
```
```python answer
READS = {13: [13, 12, 8], 16: [16]}
WRITES = {5: [5, 6, 8, 16], 9: [9, 10, 12, 16]}
```

# Perhaps, or surely not
## A row of bits
Is this address on a list of a billion bad ones? A set of them would take tens of gigabytes.

A **Bloom filter** takes one. It is a long row of bits. For each thing, a few hashes each set one bit. To ask, look at the same bits:

- One of them is 0: it is **surely not** there.
- All are 1: it is **probably** there. Others may have set them.

So it may cry wolf, and never misses one. The chart shows how often it is wrong as it fills.

Step it: each step puts in one more word and asks fifty that were never put in. Watch the wrong answers rise as the bits fill; give it more bits, or another hash, and see which helps.

```sim
// A Bloom filter filling: each word sets a few bits. A word never put in is wrongly "probably there" when all its bits happen to be set, which grows likely as the row fills.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'bits', kind: 'number', default: 128, range: [16, 256, 1], says: 'How many bits the row has' },
          { name: 'hashes', kind: 'number', default: 3, range: [1, 6, 1], says: 'How many bits each word sets' },
        ],
        measures: [{ name: 'wrong' }, { name: 'set' }],
      },
      init: (params) => ({ bits: Array(params.bits).fill(0), hashes: params.hashes, words: 0, wrong: 0 }),
      step(state) {
        const place = (word, k) => {
          let h = (Math.imul(word + 1, 0x9e3779b1) + Math.imul(k + 1, 0x85ebca77)) >>> 0;
          h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
          return (h ^ (h >>> 12)) % state.bits.length;
        };
        const bits = [...state.bits];
        for (let k = 0; k < state.hashes; k += 1) bits[place(state.words, k)] = 1;
        let wrong = 0;
        for (let other = 0; other < 50; other += 1) {
          const never = 100000 + other;
          let all = true;
          for (let k = 0; k < state.hashes; k += 1) all = all && bits[place(never, k)] === 1;
          if (all) wrong += 1;
        }
        return { ...state, bits, words: state.words + 1, wrong: wrong / 50 };
      },
      measures: (state) => ({ wrong: state.wrong, set: state.bits.filter(Boolean).length / state.bits.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const n = state.bits.length;
        const across = 32;
        const size = Math.min((view.width - 24) / across, (view.height - 70 - foot) / Math.ceil(n / across));
        state.bits.forEach((bit, at) => {
          c.fillStyle = bit ? view.look.accent : view.look.faint;
          c.fillRect(12 + (at % across) * size + 1, 8 + Math.floor(at / across) * size + 1, size - 2, size - 2);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`${state.words} words put in.`, 12, view.height - 30 - foot);
        const said = `${Math.round(state.wrong * 100)} in a hundred never put in\nare wrongly "probably there".`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 12 - foot + 17 * at));
      },
      says: (state) => `${state.words} words in, ${Math.round(state.wrong * 100)} in a hundred wrong.`,
    },
  },
  { title: 'A filter filling', steps: 60, rate: 4, charts: ['wrong'] },
);
```

**In practice.** Two filters with as many bits and the same hashes can be joined: a bit is 1 where it is 1 in either. That is the filter of both lists. So machines that each saw some addresses can share what they saw.

> **Try it.** Write `put` and `maybe`, with the three places that `places` gives.

```python start bloom.py
import hashlib


class Filter:
    def __init__(self, bits):
        self.bits = [0] * bits

    def places(self, word):
        stirred = hashlib.sha256(word.encode()).digest()
        return [int.from_bytes(stirred[k:k + 4], 'big') % len(self.bits) for k in (0, 4, 8)]

    def put(self, word):
        pass

    def maybe(self, word):
        return True


f = Filter(2000)
for n in range(1, 1001):
    f.put(f'bad{n}')
    if n % 50 == 0:
        print('@line wrong-in-a-hundred', n, sum(f.maybe(f'good{k}') for k in range(500)) / 5)
```
```python tests
def filled():
    f = Filter(2000)
    for n in range(200):
        f.put(f'bad{n}')
    return f
def none_missed():
    f = filled()
    return all(f.maybe(f'bad{n}') for n in range(200))
check('it never misses one', none_missed)
def seldom_wrong():
    f = filled()
    return sum(f.maybe(f'good{n}') for n in range(1000)) < 50
check('and is seldom wrong', seldom_wrong)
check('an empty one holds nothing', lambda: Filter(100).maybe('a'), False)
def one_word():
    f = Filter(2000)
    f.put('a')
    return [at for at, bit in enumerate(f.bits) if bit] == sorted(set(f.places('a')))
check('one word sets its three places, and no other', one_word)
```
```done
Databases ask one of these before they go to the disk. A small chance of being wrong buys a great deal.
```
```python answer
import hashlib


class Filter:
    def __init__(self, bits):
        self.bits = [0] * bits

    def places(self, word):
        stirred = hashlib.sha256(word.encode()).digest()
        return [int.from_bytes(stirred[k:k + 4], 'big') % len(self.bits) for k in (0, 4, 8)]

    def put(self, word):
        for at in self.places(word):
            self.bits[at] = 1

    def maybe(self, word):
        return all(self.bits[at] for at in self.places(word))
```

## How many bits?
How often it is wrong can be worked out ahead. With m bits, n things and k hashes, a bit is still 0 after all are put in with a chance of about e^(-kn/m). A word that was never put in is "probably there" when all k of its bits are 1:

(1 - e^(-kn/m))^k

Here ^ is "to the power of", which is `**` in Python, and not the `^` between bits. For e^x there is `math.exp(x)`.

That lets you choose m before you build it.

How often 1,000 things and 3 hashes are wrong, by the formula, as bits are added. Press **Chart**: each doubling takes less off the share.

| Bits | Wrong, as a share |
|---:|---:|
| 2,000 | 0.4689 |
| 4,000 | 0.1469 |
| 6,000 | 0.0609 |
| 8,000 | 0.0306 |
| 10,000 | 0.0174 |
| 15,000 | 0.0060 |
| 20,000 | 0.0027 |
| 30,000 | 0.0009 |

> **Then.** Write `wrong_rate(bits, things, hashes)` from the formula. Then find `BITS`: the fewest bits for which 1,000 things and 3 hashes are wrong less than once in a hundred.

```python start rate.py
import hashlib
import math


def wrong_rate(bits, things, hashes):
    return 0.0


BITS = None

row = [0] * 2000
for n in range(200):
    stirred = hashlib.sha256(f'bad{n}'.encode()).digest()
    for k in (0, 4, 8):
        row[int.from_bytes(stirred[k:k + 4], 'big') % 2000] = 1
print('the formula says', round(wrong_rate(2000, 200, 3), 4))
print('the row has', sum(row), 'of 2000 bits set')
```
```python tests
check('2,000 bits and 200 things', lambda: wrong_rate(2000, 200, 3), (1 - math.exp(-600 / 2000)) ** 3)
check('nothing put in', lambda: wrong_rate(100, 0, 3), 0.0)
def fewest():
    m = 1
    while (1 - math.exp(-3000 / m)) ** 3 >= 0.01:
        m += 1
    return m
check('bits for 1,000 things', lambda: BITS, fewest())
```
```done
12,365 bits, about 1.5 kilobytes, for a thousand things wrong once in a hundred. With seven hashes, ten bits a thing would do.
```
```python answer
import math


def wrong_rate(bits, things, hashes):
    return (1 - math.exp(-hashes * things / bits)) ** hashes


BITS = 1
while wrong_rate(BITS, 1000, 3) >= 0.01:
    BITS += 1
```

## Taking one out
A bad address is struck off the list. Clearing its bits seems right, and it is a trap: other things set some of those bits too, and now they say "surely not". The filter **misses**, which it promised never to do.

Run it: 200 are put in, 100 struck off, and some of the 100 left are missed.

The cure is to **count** instead of setting a bit. Put adds one to each of its places, and taking out takes one away. A place is set while its count is above 0.

> **Then.** Mend `Filter` with counts.

```python start counted.py
import hashlib


class Filter:
    def __init__(self, bits):
        self.bits = [0] * bits

    def places(self, word):
        stirred = hashlib.sha256(word.encode()).digest()
        return [int.from_bytes(stirred[k:k + 4], 'big') % len(self.bits) for k in (0, 4, 8)]

    def put(self, word):
        for at in self.places(word):
            self.bits[at] = 1

    def remove(self, word):
        for at in self.places(word):
            self.bits[at] = 0

    def maybe(self, word):
        return all(self.bits[at] for at in self.places(word))


f = Filter(2000)
for n in range(200):
    f.put(f'bad{n}')
for n in range(100):
    f.remove(f'bad{n}')
print(sum(not f.maybe(f'bad{n}') for n in range(100, 200)), 'of the 100 left are missed')
```
```python tests
def made():
    f = Filter(2000)
    for n in range(200):
        f.put(f'bad{n}')
    for n in range(100):
        f.remove(f'bad{n}')
    return f
def none_missed():
    f = made()
    return all(f.maybe(f'bad{n}') for n in range(100, 200))
check('none of those left is missed', none_missed, True)
def mostly_gone():
    f = made()
    return sum(f.maybe(f'bad{n}') for n in range(100)) < 10
check('those struck off are mostly gone', mostly_gone, True)
def emptied():
    f = Filter(50)
    f.put('a')
    f.put('a')
    f.remove('a')
    once = f.maybe('a')
    f.remove('a')
    return once, f.maybe('a')
check('put twice, out twice', emptied, (True, False))
```
```done
A small count in place of each bit, and things can be taken out. The price is room: four bits a place instead of one, as usually built.
```
```python answer
import hashlib


class Filter:
    def __init__(self, bits):
        self.bits = [0] * bits

    def places(self, word):
        stirred = hashlib.sha256(word.encode()).digest()
        return [int.from_bytes(stirred[k:k + 4], 'big') % len(self.bits) for k in (0, 4, 8)]

    def put(self, word):
        for at in self.places(word):
            self.bits[at] += 1

    def remove(self, word):
        if self.maybe(word):
            for at in self.places(word):
                self.bits[at] -= 1

    def maybe(self, word):
        return all(self.bits[at] > 0 for at in self.places(word))
```

# Why memory decides
## Two loops, one sum
Both loops add up the same four million numbers, in C. One goes along the rows, the other down the columns. On paper both are O(n²).

Run it. Memory is read in pieces of 64 bytes, which are kept close by: the **cache**. Along a row, the next 15 numbers have come with the first. Down a column, each is in another piece, and is waited for. The number in brackets is the sum, kept in a `float`: it stops at 16,777,216, though the true sum is 20,971,520.

So O(n) is not the whole truth. A list in one piece beats a chain, though both are walked in n steps.

![A table of four by four lies in memory one row after another; read along the rows, four reads share one piece of memory, and down the columns each read is in another piece](figures/rowcol.svg)

**In practice.** Adding up one column of a long table is quicker when that column lies together in memory. So files made for such questions store a table column by column, and not row by row. Parquet is a common format of this kind.

> **Try it.** Change `N` to 64. Why is there hardly a difference now?

```c start memory.c
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#define N 2048

static double seconds(void) {
  struct timespec t;
  clock_gettime(CLOCK_MONOTONIC, &t);
  return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
  float *a = malloc(sizeof(float) * N * N);
  for (long i = 0; i < (long)N * N; i++) a[i] = 1;
  for (int down = 0; down < 2; down++) {
    float sum = 0;
    double began = seconds();
    for (int round = 0; round < 5; round++)
      for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++) sum += down ? a[j * N + i] : a[i * N + j];
    double each = (seconds() - began) / 5 / N / N * 1e9;
    const char *way = down ? "down the columns" : "along the rows  ";
    printf("%s: %.2f ns a number (%.0f)\n", way, each, sum);
  }
}
```

## Rows and columns at once
A table of 64 by 64 is 16 kilobytes and fits in the cache, so there the order hardly matters.

To turn a table over, `b[j][i] = a[i][j]`, one of the two is always read or written down its columns. Changing the order of the loops only moves the trouble to the other.

So work in **tiles**: a square of 32 by 32 at a time. A tile of `a` and a tile of `b` together fit in the cache, so both are walked while their pieces are close by.

In C, `for (int i = 0; i < N; i += 2)` is `range(0, N, 2)`. The line that copies stays: only the loops around it change.

> **Then.** Write `tiled`, which does the same as `plain`, one tile at a time. Run it, and compare the times.

```c start tiles.c
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#define N 2048
#define TILE 32

static double seconds(void) {
  struct timespec t;
  clock_gettime(CLOCK_MONOTONIC, &t);
  return t.tv_sec + t.tv_nsec / 1e9;
}

static void plain(const float *a, float *b) {
  for (int i = 0; i < N; i++)
    for (int j = 0; j < N; j++) b[j * N + i] = a[i * N + j];
}

static void tiled(const float *a, float *b) {
  /* the same, one TILE by TILE square at a time */
}

int main(void) {
  float *a = malloc(sizeof(float) * N * N);
  float *b = calloc((size_t)N * N, sizeof(float));
  float *c = calloc((size_t)N * N, sizeof(float));
  for (long i = 0; i < (long)N * N; i++) a[i] = (float)(i % 1000);
  double began = seconds();
  plain(a, b);
  double between = seconds();
  tiled(a, c);
  double ended = seconds();
  printf("plain: %.1f ms, ", (between - began) * 1e3);
  printf("in tiles: %.1f ms\n", (ended - between) * 1e3);
  int same = 1;
  for (long i = 0; i < (long)N * N; i++)
    if (b[i] != c[i]) same = 0;
  puts(same ? "the same" : "not the same");
}
```
```expect
the same
```
```done
The same work in another order, and in less time: often a quarter to a third less. Matrix programs on every processor and graphics card are written in tiles.
```
```c answer
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#define N 2048
#define TILE 32

static double seconds(void) {
  struct timespec t;
  clock_gettime(CLOCK_MONOTONIC, &t);
  return t.tv_sec + t.tv_nsec / 1e9;
}

static void plain(const float *a, float *b) {
  for (int i = 0; i < N; i++)
    for (int j = 0; j < N; j++) b[j * N + i] = a[i * N + j];
}

static void tiled(const float *a, float *b) {
  for (int top = 0; top < N; top += TILE)
    for (int left = 0; left < N; left += TILE)
      for (int i = top; i < top + TILE; i++)
        for (int j = left; j < left + TILE; j++) b[j * N + i] = a[i * N + j];
}

int main(void) {
  float *a = malloc(sizeof(float) * N * N);
  float *b = calloc((size_t)N * N, sizeof(float));
  float *c = calloc((size_t)N * N, sizeof(float));
  for (long i = 0; i < (long)N * N; i++) a[i] = (float)(i % 1000);
  double began = seconds();
  plain(a, b);
  double between = seconds();
  tiled(a, c);
  double ended = seconds();
  printf("plain: %.1f ms, ", (between - began) * 1e3);
  printf("in tiles: %.1f ms\n", (ended - between) * 1e3);
  int same = 1;
  for (long i = 0; i < (long)N * N; i++)
    if (b[i] != c[i]) same = 0;
  puts(same ? "the same" : "not the same");
}
```

## How large is a node?
A chain's node here holds a letter, a number and a link: 1 byte, 8 bytes and 8 bytes. Is it 17 bytes?

The processor reads an 8-byte number fastest from an address that is a multiple of 8. So the compiler puts empty bytes in, to keep each field in its place. That is called **padding**.

- After the 1-byte `tag`, where can `value` begin?
- How many whole nodes fit in a piece of 64 bytes? And how many floats?

> **Then.** Write how many bytes a node takes in `GUESS`, and how many whole nodes fit in a piece in `PER_PIECE`. Then run it.

```c start node.c
#include <stdio.h>

struct node {
  char tag;
  double value;
  struct node *next;
};

#define GUESS 0
#define PER_PIECE 0

int main(void) {
  puts(GUESS == sizeof(struct node) ? "the node: right" : "the node: not yet");
  puts(PER_PIECE == 64 / sizeof(struct node) ? "per piece: right" : "per piece: not yet");
  printf("and a piece holds %zu floats\n", 64 / sizeof(float));
}
```
```expect
the node: right
per piece: right
```
```done
24 bytes, 7 of them empty, and two nodes to a piece. A list of floats puts 16 in the same piece: that, more than any O, is why it is walked faster.
```
```c answer
#include <stdio.h>

struct node {
  char tag;
  double value;
  struct node *next;
};

#define GUESS 24
#define PER_PIECE 2

int main(void) {
  puts(GUESS == sizeof(struct node) ? "the node: right" : "the node: not yet");
  puts(PER_PIECE == 64 / sizeof(struct node) ? "per piece: right" : "per piece: not yet");
  printf("and a piece holds %zu floats\n", 64 / sizeof(float));
}
```

## What the course gave you
Every part asked two things of what it built: how many steps, and how much room. This last one added a third: how the machine reads its memory.

- Bits do in one step what loops do in many.
- Rolled hashes and counted trees make sliding and changing cheap.
- A small chance of being wrong can buy a great deal of room.
- Memory used while its pieces are close by beats the same work in a scattered order.

The Challenges after this part ask you to put all of it together, without being told which piece to use.
