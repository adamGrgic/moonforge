workspace: dsa | Data structures and algorithms
project: dsa1 | 1 · What things cost

# Count the steps
A **data structure** is a way to keep things. An **algorithm** is a way to do something with them. To choose between two, you have to know what each costs.

Seconds are a poor measure: they change with the machine. So count **steps** instead, and ask how the count grows with the number of things.

- The first function looks at every number once. Twice the numbers, twice the steps.
- Press **Run**, and read the two columns.

That growth has a name. One look at each of n things is **O(n)**, said "order n".

> **Try it.** Write `pairs(n)`: how many steps two loops inside each other take, each going n times. Guess what happens to it when n doubles.

```python start steps.py
def one_loop(n):
    steps = 0
    for i in range(n):
        steps += 1
    return steps


def pairs(n):
    steps = 0
    # a loop inside a loop, each n long
    return steps


for n in [10, 20, 40, 80]:
    print(n, one_loop(n), pairs(n))
```
```python tests
check('pairs(1)', lambda: pairs(1), 1)
check('pairs(10)', lambda: pairs(10), 100)
check('pairs(40)', lambda: pairs(40), 1600)
```
```done
Twice the things, four times the steps. That is O(n²), and it is what makes programs slow.
```
```python answer
def one_loop(n):
    steps = 0
    for i in range(n):
        steps += 1
    return steps


def pairs(n):
    steps = 0
    for i in range(n):
        for j in range(n):
            steps += 1
    return steps
```

# Halve it
Think of a number from 1 to 1000. I ask "is it above 500?", and half of them are gone. Again, and half of those.

After about ten questions one is left, since that is how often 1000 can be halved. For a million it takes only twenty.

How often you can halve n is the **logarithm** of n. Work that halves what is left at each step is **O(log n)**.

- It is the best growth there is, short of none at all.
- Look at the chart in **Output**: the line for halving hardly leaves the floor.

> **Try it.** Write `halvings(n)`: how often n can be halved, rounding down, before it is 1.

```python start halve.py
def halvings(n):
    times = 0
    # while there is more than one left...
    return times


for n in range(1, 65):
    print('@line steps/everything', n, n)
    print('@line steps/halving', n, halvings(n))
print('a million takes', halvings(1_000_000))
```
```python tests
check('halvings(1)', lambda: halvings(1), 0)
check('halvings(8)', lambda: halvings(8), 3)
check('halvings(1000)', lambda: halvings(1000), 9)
check('halvings(1_000_000)', lambda: halvings(1_000_000), 19)
```
```done
Nineteen steps for a million. Whenever you can throw away half, do.
```
```python answer
def halvings(n):
    times = 0
    while n > 1:
        n //= 2
        times += 1
    return times
```

# The hidden loop
This program has one loop, and yet it takes n² steps. Where is the other?

It is in the word **`in`**. To find out whether a number is in a list, Python walks along the list and looks. That is a loop you did not write.

A **set** keeps things so that it knows where each would be. Asking it costs the same for ten things as for ten million: **O(1)**, "constant".

- Ask of every line you write: what does it cost inside?
- `list.index`, `list.insert(0, x)`, `max` and slices are loops too.

> **Try it.** Change one line, so that `has_twice` is quick for 20,000 numbers. You need `set()` and `.add`.

```python start hidden.py
import time


def has_twice(numbers):
    """Whether any number is there twice."""
    seen = []
    for one in numbers:
        if one in seen:
            return True
        seen.append(one)
    return False


for n in [2_000, 4_000, 8_000]:
    began = time.perf_counter()
    has_twice(range(n))
    print(n, 'took', round((time.perf_counter() - began) * 1000), 'ms')
```
```python tests
check('it finds one', lambda: has_twice([4, 1, 4]), True)
check('and says where there is none', lambda: has_twice([4, 1, 2]), False)
def quick():
    began = time.perf_counter()
    has_twice(range(20_000))
    return time.perf_counter() - began < 0.1
check('20,000 numbers within a tenth of a second', quick)
```
```done
The same loop, with a better thing to ask. This is the most useful change there is in all of programming.
```
```python answer
import time


def has_twice(numbers):
    seen = set()
    for one in numbers:
        if one in seen:
            return True
        seen.add(one)
    return False
```

# See it grow
The names, from the best to the worst:

| Order | Such as | Twice the things |
|---|---|---|
| O(1) | looking in a set | the same |
| O(log n) | halving | one step more |
| O(n) | one loop | twice |
| O(n log n) | a good sort | a little over twice |
| O(n²) | every pair | four times |
| O(2ⁿ) | every choice | squared |

The last is beyond help: at n = 60, no computer ever built finishes.

- Only the fastest growing part counts. n² + 5n is O(n²).
- Nor do fixed factors: 3n is O(n). For small n they still matter.

> **Try it.** Write `order(before, after)`, which is given the steps for n and for 2n. It says `'1'`, `'n'` or `'n2'`, whichever is nearest.

```python start grow.py
import math


def order(before, after):
    # how many times as many steps are there?
    return '?'


for n in range(1, 21):
    print('@line growth/n', n, n)
    print('@line growth/n·log(n)', n, n * math.log2(n))
    print('@line growth/n²', n, n * n)
print(order(100, 100), order(100, 205), order(100, 390))
```
```python tests
check('100 steps, then 100', lambda: order(100, 100), '1')
check('100 steps, then 205', lambda: order(100, 205), 'n')
check('100 steps, then 390', lambda: order(100, 390), 'n2')
check('1000 steps, then 1010', lambda: order(1000, 1010), '1')
```
```done
This is how it is measured in real life: double the input, and see what the time does.
```
```python answer
import math


def order(before, after):
    times = after / before
    if times < 1.5:
        return '1'
    return 'n' if times < 3 else 'n2'
```

# Room costs too
Steps are one cost. **Room** is the other: how much more memory is needed as n grows.

Often you can buy one with the other. `has_twice` was made quick by a set, which needs room for n things.

Here a list is turned round by building a second one: O(n) room. It can be done within the list itself, with two fingers that start at the ends and meet in the middle. That takes **O(1)** room.

- Run it, and step through the bars with Alt+. once yours works.

> **Try it.** Write `turn_round(a)` so that it changes `a` itself, and makes no new list. Swap two with `a[i], a[j] = a[j], a[i]`.

```python start room.py
def turned(a):
    return [a[len(a) - 1 - i] for i in range(len(a))]   # a new list


def turn_round(a):
    i, j = 0, len(a) - 1
    while i < j:
        print('@bars list', a, i, j)
        # swap these two, and bring both fingers nearer
        break


numbers = [1, 2, 3, 4, 5, 6, 7]
turn_round(numbers)
print(numbers)
```
```python tests
def after(a):
    same = a
    turn_round(a)
    return same
check('seven numbers', lambda: after([1, 2, 3, 4, 5, 6, 7]), [7, 6, 5, 4, 3, 2, 1])
check('an even number of them', lambda: after([1, 2, 3, 4]), [4, 3, 2, 1])
check('one', lambda: after([9]), [9])
check('none', lambda: after([]), [])
```
```done
Two fingers and no new list. You will meet those two fingers again.
```
```python answer
def turn_round(a):
    i, j = 0, len(a) - 1
    while i < j:
        a[i], a[j] = a[j], a[i]
        i += 1
        j -= 1
```

# Dear once, cheap on the whole
A list has to lie in one piece in memory. When it is full, a larger piece is found and **everything is moved**. So does adding to a list cost O(n)?

Only now and then. If the new room is **twice** the old, the moves get rarer as they get dearer. For n things added there are fewer than 2n moves in all.

So each costs O(1) on the whole. That is called **amortised**: the dear one is paid for by all the cheap ones.

> **Try it.** Run it: the room grows by 10 each time. Change `bigger` so that it doubles, and look how the moves go from thousands to hundreds.

```python start amortised.py
def bigger(room):
    return room + 10


def moves(n):
    """How many things are moved in all while n are added."""
    room, held, moved = 1, 0, 0
    for _ in range(n):
        if held == room:
            moved += held
            room = bigger(room)
        held += 1
    return moved


for n in range(0, 1001, 50):
    print('@line moved', n, moves(n))
print(moves(1000), 'moves for 1000 things')
```
```python tests
check('1000 things take fewer than 2000 moves', lambda: moves(1000) < 2000)
check('and a million fewer than two million', lambda: moves(1_000_000) < 2_000_000)
check('the room is enough', lambda: all(bigger(n) > n for n in range(1, 50)))
```
```done
Every list in Python, and every vector in C++ and Rust, grows this way.
```
```python answer
def bigger(room):
    return room * 2


def moves(n):
    room, held, moved = 1, 0, 0
    for _ in range(n):
        if held == room:
            moved += held
            room = bigger(room)
        held += 1
    return moved
```
