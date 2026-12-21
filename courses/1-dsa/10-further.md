workspace: dsa | Data structures and algorithms
project: dsa10 | 10 · Further on

# Numbers are bits
A number is a row of bits, and a processor works on all of them at once. A few tricks:

- `x & 1` is the last bit: odd or even.
- `x & (x - 1)` takes away the **lowest 1**. So counting the ones takes as many steps as there are ones.
- `x ^ y` is 1 where they differ, and `x ^ x` is 0.

The last solves a riddle. In a list every number stands twice, but for one. Which? Put `^` between all of them: the pairs cancel out, in any order.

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

# Find a word in a text
Looking for a word of m letters at each place of a text of n takes up to n·m steps.

**Rabin and Karp** roll a hash along. Read the letters as one large number. Moving on by one letter, take away the first, multiply by the base and add the new one: O(1) a step.

Only where the numbers agree are the letters compared. That check matters, since two different words may have the same hash.

It is the sliding window again, over a number.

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

# Sums that change
Prefix sums answer "how much from here to there?" at once, as long as nothing changes. One change, and all that follow are wrong.

A **Fenwick tree** gives up a little of one for the other: both take O(log n). Place i holds the sum of as many numbers as its **lowest 1 bit** says: place 12 (1100) holds four of them.

- To add up the first i: take place i, strike out the lowest 1, and go on.
- To change place i: change it, **add** the lowest 1, and go on.

`i & -i` is the lowest 1.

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

# Perhaps, or surely not
Is this address on a list of a billion bad ones? A set of them would take tens of gigabytes.

A **Bloom filter** takes one. It is a long row of bits. For each thing, a few hashes each set one bit. To ask, look at the same bits:

- One of them is 0: it is **surely not** there.
- All are 1: it is **probably** there. Others may have set them.

So it may cry wolf, and never misses one. The chart shows how often it is wrong as it fills.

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
check('it never misses one', lambda: all(filled().maybe(f'bad{n}') for n in range(200)))
check('and is seldom wrong', lambda: sum(filled().maybe(f'good{n}') for n in range(1000)) < 50)
check('an empty one holds nothing', lambda: Filter(100).maybe('a'), False)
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

# Why memory decides
Both loops add up the same million numbers, in C. One goes along the rows, the other down the columns. On paper both are O(n²).

Run it. Memory is read in pieces of 64 bytes, which are kept close by: the **cache**. Along a row, the next 15 numbers have come with the first. Down a column, each is in another piece, and is waited for.

So O(n) is not the whole truth. A list in one piece beats a chain, though both are walked in n steps.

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
