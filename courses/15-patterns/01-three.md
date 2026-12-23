workspace: patterns | Parallel patterns
project: pat1 | 1 · Three to begin with
joins: gpus | GPUs

# Map: each one alone
A graphics card runs thousands of **threads** at once. That only helps when the work can be cut into pieces that do not wait for each other. A few ways of cutting come back in every parallel program. They are the **patterns** of this course.

The first is **map**: thread `i` reads place `i`, works on it, and writes place `i`. No thread needs another. So in our simulator a million places take one **round**. A real card may need several groups of threads to finish that round.

A round here is `together(n, thread, old)`: every thread sees what was there before the round, and gives the one number it writes.

> **Try it.** Write the thread `brighter(i, old)`: dot `i` of a picture, half as bright again, and never above 255.

```python start map.py
ROUNDS = 0


def together(n, thread, old):
    """One round of n threads. Thread i sees what was there before, and gives what it writes."""
    global ROUNDS
    ROUNDS += 1
    before = tuple(old)
    return [thread(i, before) for i in range(n)]


def brighter(i, old):
    """What thread i writes: its own dot, half as bright again, and at most 255."""
    return old[i]


picture = [0, 20, 100, 160, 200, 255]
print('before:', picture)
print('after: ', together(len(picture), brighter, picture))
print('rounds:', ROUNDS)
```
```python tests
def _rounds(run):
    global ROUNDS
    ROUNDS = 0
    run()
    return ROUNDS


check('a dark dot', lambda: brighter(1, (0, 20, 100)), 30)
check('a bright dot stops at 255', lambda: brighter(0, (200,)), 255)
check('thread 2 writes for dot 2', lambda: brighter(2, (9, 9, 100, 9)), 150)
check('the whole picture', lambda: together(6, brighter, [0, 20, 100, 160, 200, 255]), [0, 30, 150, 240, 255, 255])
check('one round, however many dots', lambda: _rounds(lambda: together(1000, brighter, [10] * 1000)), 1)
```
```done
One round here, for six dots or six million. Work that can be written as a map is the easiest a card is ever given.
```
```python answer
ROUNDS = 0


def together(n, thread, old):
    global ROUNDS
    ROUNDS += 1
    before = tuple(old)
    return [thread(i, before) for i in range(n)]


def brighter(i, old):
    return min(255, old[i] * 3 // 2)
```

# Reduce: many into one
A sum looks like work that has to wait: the total so far is needed for the next step. A thousand numbers, 999 steps, one after another.

But it does not matter in which order a sum is added up. So add the numbers **in pairs**, all pairs at once. A thousand become 500, then 250, and after 10 rounds one is left. That is **reduce**.

It works wherever the grouping does not matter: a sum, a product, the largest, the smallest. It fails for minus, since `(8 - 4) - 2` is not `8 - (4 - 2)`.

> **Try it.** Make `reduce(numbers, op)` work in rounds. Thread `i` joins places `2i` and `2i + 1`, and a last one without a partner goes on as it is.

```python start reduce.py
ROUNDS = 0


def together(n, thread, old):
    """One round of n threads. Thread i sees what was there before, and gives what it writes."""
    global ROUNDS
    ROUNDS += 1
    before = tuple(old)
    return [thread(i, before) for i in range(n)]


def reduce(numbers, op):
    """All of them joined into one by op, a round of pairs at a time."""
    now = list(numbers)

    def pair(i, old):
        """What thread i writes: places 2i and 2i + 1 of the round before, joined."""
        return old[i]

    while len(now) > 1:
        # One pair at a time, and no rounds. Make it a round of all pairs: together(?, pair, now)
        now = [op(now[0], now[1])] + now[2:]
    return now[0]


numbers = [3, 1, 4, 1, 5, 9, 2, 6]
print('the sum:    ', reduce(numbers, lambda a, b: a + b), 'in', ROUNDS, 'rounds')
print('the largest:', reduce(numbers, max))
print('with minus: ', reduce(numbers, lambda a, b: a - b), 'in pairs')
print('            ', 3 - 1 - 4 - 1 - 5 - 9 - 2 - 6, 'one after another')
```
```python tests
def _rounds(run):
    global ROUNDS
    ROUNDS = 0
    run()
    return ROUNDS


_add = lambda a, b: a + b
check('a sum of 8', lambda: reduce([1, 2, 3, 4, 5, 6, 7, 8], _add), 36)
check('8 numbers take 3 rounds', lambda: _rounds(lambda: reduce([1, 2, 3, 4, 5, 6, 7, 8], _add)), 3)
check('5 numbers, one without a partner', lambda: reduce([1, 2, 3, 4, 5], _add), 15)
check('5 numbers take 3 rounds', lambda: _rounds(lambda: reduce([1, 2, 3, 4, 5], _add)), 3)
check('the largest', lambda: reduce([3, 9, 2, 7, 4], max), 9)
check('a thousand, summed', lambda: reduce(list(range(1000)), _add), 499500)
check('a thousand take 10 rounds', lambda: _rounds(lambda: reduce(list(range(1000)), _add)), 10)
check('left before right', lambda: reduce(['a', 'b', 'c', 'd', 'e'], _add), 'abcde')
check('one number is itself, in no rounds', lambda: (reduce([7], max), _rounds(lambda: reduce([7], max))), (7, 0))
```
```done
Ten rounds in place of 999 steps. The price: the op must not care how its numbers are grouped. Whole numbers do not. Numbers with a point care a little: grouped another way, a sum is rounded another way, and its last digits may differ.
```
```python answer
ROUNDS = 0


def together(n, thread, old):
    global ROUNDS
    ROUNDS += 1
    before = tuple(old)
    return [thread(i, before) for i in range(n)]


def reduce(numbers, op):
    now = list(numbers)

    def pair(i, old):
        if 2 * i + 1 < len(old):
            return op(old[2 * i], old[2 * i + 1])
        return old[2 * i]

    while len(now) > 1:
        now = together((len(now) + 1) // 2, pair, now)
    return now[0]
```

# Scan: every total so far
A **scan** gives every total along the way: `[3, 1, 4, 1]` becomes `[3, 4, 8, 9]`. Each place seems to need the one before it. Is that a chain no card can cut?

It is not. In the first round, every place adds the place **1** to its left. In the second, the place **2** to its left, then 4, then 8. After each round a place holds the sum of twice as many numbers as before, so a thousand places are done in 10 rounds.

A place with nothing that far to its left keeps what it has.

Scan is how threads learn where to write. To keep only some of a list, scan the 1s and 0s that say which: the totals are the places.

> **Try it.** Finish `scan(numbers)`: the thread, and a step that doubles.

```python start scan.py
ROUNDS = 0


def together(n, thread, old):
    """One round of n threads. Thread i sees what was there before, and gives what it writes."""
    global ROUNDS
    ROUNDS += 1
    before = tuple(old)
    return [thread(i, before) for i in range(n)]


def scan(numbers):
    """Every total so far, in rounds."""
    now = list(numbers)
    step = 1

    def reach(i, old):
        """What thread i writes: its own place, and the place `step` to its left if there is one."""
        return old[i]

    while step < len(now):
        now = together(len(now), reach, now)
        step = len(now)         # one round, and done: which is not enough
    return now


numbers = [3, 1, 4, 1, 5, 9, 2, 6]
print('the numbers:', numbers)
print('the totals: ', scan(numbers), 'in', ROUNDS, 'rounds')
```
```python tests
def _rounds(run):
    global ROUNDS
    ROUNDS = 0
    run()
    return ROUNDS


check('four numbers', lambda: scan([3, 1, 4, 1]), [3, 4, 8, 9])
check('eight numbers', lambda: scan([1, 2, 3, 4, 5, 6, 7, 8]), [1, 3, 6, 10, 15, 21, 28, 36])
check('8 numbers take 3 rounds', lambda: _rounds(lambda: scan([1, 2, 3, 4, 5, 6, 7, 8])), 3)
check('ten numbers', lambda: scan([3, 1, 4, 1, 5, 9, 2, 6, 5, 3]), [3, 4, 8, 9, 14, 23, 25, 31, 36, 39])
check('10 numbers take 4 rounds', lambda: _rounds(lambda: scan([3, 1, 4, 1, 5, 9, 2, 6, 5, 3])), 4)
check('a thousand ones', lambda: scan([1] * 1000), list(range(1, 1001)))
check('a thousand take 10 rounds', lambda: _rounds(lambda: scan([1] * 1000)), 10)
check('one number', lambda: scan([5]), [5])
```
```done
Ten rounds again, though every place seemed to wait for the one before it. Most parallel programs are maps, reduces and scans, put together.
```
```python answer
ROUNDS = 0


def together(n, thread, old):
    global ROUNDS
    ROUNDS += 1
    before = tuple(old)
    return [thread(i, before) for i in range(n)]


def scan(numbers):
    now = list(numbers)
    step = 1

    def reach(i, old):
        return old[i] + old[i - step] if i >= step else old[i]

    while step < len(now):
        now = together(len(now), reach, now)
        step *= 2
    return now
```

# On your own: the lowest an account stood
This part ends with only the machine given: `together`, and its count of rounds. The rest is yours.

A list holds what went into an account and out of it, day by day: `[50, -80, 20, -10]`. The account begins at 0.

Write two things:

- `stood(amounts)`: what the account stood at after each day. That is a scan.
- `report(amounts)`: a pair, the lowest it stood after any day, and on how many days it stood below zero. That is a map, to mark those days, and a reduce for each of the two.

Every round goes through `together`. So a thousand days take about thirty rounds, and not a thousand.

> **Try it.** Write both. For the four days above, what is the lowest, and on how many days was it below zero? Decide, then run.

```python start account.py
ROUNDS = 0


def together(n, thread, old):
    """One round of n threads. Thread i sees what was there before, and gives what it writes."""
    global ROUNDS
    ROUNDS += 1
    before = tuple(old)
    return [thread(i, before) for i in range(n)]
```
```python tests
def _rounds(run):
    global ROUNDS
    ROUNDS = 0
    run()
    return ROUNDS


def _right(amounts):
    at, all_of = 0, []
    for one in amounts:
        at += one
        all_of.append(at)
    return all_of


_eight = [3, -5, 4, -6, 1, 1, 1, 1]
_many = [1, -2] * 500
check('four days, as it stood', lambda: stood([50, -80, 20, -10]), [50, -30, -10, -20])
check('four days, the report', lambda: tuple(report([50, -80, 20, -10])), (-30, 3))
check('never below zero', lambda: tuple(report([5, 5, -3, 1, 1, 1, 1, 1])), (5, 0))
check('one day', lambda: tuple(report([-7])), (-7, 1))
check('a day at exactly zero is not below it', lambda: tuple(report([10, -10, 5])), (0, 0))
check('eight days', lambda: tuple(report(_eight)), (-4, 5))
check('a thousand days, as it stood', lambda: stood(_many), _right(_many))
check('a thousand days, the report', lambda: tuple(report(_many)), (-500, 998))
check('the scan of 8 days takes 3 rounds', lambda: _rounds(lambda: stood(_eight)), 3)
check('the scan of a thousand takes 10', lambda: _rounds(lambda: stood(_many)), 10)
check('the report of 8 days takes 6 to 12 rounds', lambda: 6 <= _rounds(lambda: report(_eight)) <= 12)
check('the report of a thousand takes 20 to 40', lambda: 20 <= _rounds(lambda: report(_many)) <= 40)
```
```done
The lowest was -30, and it was below zero on three days of four. A scan, a map and two reduces, in about thirty rounds for a thousand days: most parallel programs are these three, put together. The next parts of this course are not written yet.
```
```python answer
ROUNDS = 0


def together(n, thread, old):
    global ROUNDS
    ROUNDS += 1
    before = tuple(old)
    return [thread(i, before) for i in range(n)]


def stood(amounts):
    now = list(amounts)
    step = 1
    while step < len(now):
        now = together(len(now), lambda i, old: old[i] + old[i - step] if i >= step else old[i], now)
        step *= 2
    return now


def reduce(numbers, op):
    now = list(numbers)
    while len(now) > 1:
        now = together((len(now) + 1) // 2, lambda i, old: op(old[2 * i], old[2 * i + 1]) if 2 * i + 1 < len(old) else old[2 * i], now)
    return now[0]


def report(amounts):
    each = stood(amounts)
    below = together(len(each), lambda i, old: 1 if old[i] < 0 else 0, each)
    return (reduce(each, min), reduce(below, lambda a, b: a + b))
```
