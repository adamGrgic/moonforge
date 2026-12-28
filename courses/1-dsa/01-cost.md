workspace: dsa | Data structures and algorithms
project: dsa1 | 1 · What things cost

# Count the steps
## Steps, not seconds
A **data structure** is a way to keep things. An **algorithm** is a way to do something with them. To choose between two, you have to know what each costs.

Seconds are a poor measure: they change with the machine. So count **steps** instead, and ask how the count grows with the number of things.

- The first function looks at every number once. Twice the numbers, twice the steps.
- Press **Run**, and read the two columns.

That growth has a name. One look at each of n things is **O(n)**, said "order n".

**In practice.** In a team where everybody must talk with everybody, the pairs grow much faster than the people. It is one reason behind Brooks's law: adding people to a late software project makes it later.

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

## Half the work, the same order
`pairs` looks at (3, 5) and at (5, 3). Most of the time one look at each pair is enough, so the inner loop can start just after `i`. That is about half the steps.

Is half the steps a better order? Decide before you run it.

![One loop is a row of n steps; a loop inside a loop is a square of n by n; each pair once is half the square, without its slanted line](figures/pairs.svg)

> **Then.** Write in `GUESS` how many steps `each_pair_once(10)` takes, and in `TIMES` how many times as many it takes for 2,000 as for 1,000, to the nearest whole number. Then run it.

```python start once.py
def each_pair_once(n):
    steps = 0
    for i in range(n):
        for j in range(i + 1, n):
            steps += 1
    return steps


GUESS = None
TIMES = None

for n in [10, 1000, 2000]:
    print(n, each_pair_once(n))
```
```python tests
check('decided before it ran', lambda: GUESS is not None and TIMES is not None, True)
check('the steps for 10', lambda: GUESS, each_pair_once(10))
check('from 1,000 to 2,000', lambda: TIMES, round(each_pair_once(2000) / each_pair_once(1000)))
```
```done
45, which is 10 × 9 ÷ 2, and still four times as many when n doubles. A fixed factor of a half changes the count and not the order: it is O(n²) still.
```
```python answer
def each_pair_once(n):
    steps = 0
    for i in range(n):
        for j in range(i + 1, n):
            steps += 1
    return steps


GUESS = 45
TIMES = 4
```

## Read the loops, not the depth
Two loops inside each other are not always n². What counts is how often the inside runs **in all**.

Here are three functions. Read each and say its order, before you run anything. Write one of `'1'`, `'log n'`, `'n'`, `'n log n'` or `'n2'` for each.

`n2` is n². Log n is how often n can be halved before 1 is left: 10 for 1,024. `n log n` is n times that: a little more than double when n doubles.

- In `a`, how often does the outer loop go round?
- In `b`, how long is the inner loop?
- In `c`, add up the inner loops: n, then half of n, then a quarter...

> **Then.** Fill in `ORDERS`. Then run it, and see whether the counts grow as you said when n doubles.

```python start mystery.py
def a(n):
    steps, i = 0, 1
    while i < n:
        for j in range(n):
            steps += 1
        i *= 2
    return steps


def b(n):
    steps = 0
    for i in range(n):
        for j in range(10):
            steps += 1
    return steps


def c(n):
    steps, i = 0, n
    while i > 0:
        for j in range(i):
            steps += 1
        i //= 2
    return steps


ORDERS = {'a': '?', 'b': '?', 'c': '?'}

for n in [1024, 2048, 4096]:
    print(n, a(n), b(n), c(n))
```
```python tests
check('the order of a', lambda: ORDERS['a'] == 'n log n')
check('the order of b', lambda: ORDERS['b'] == 'n')
check('the order of c', lambda: ORDERS['c'] == 'n')
```
```done
`c` is the surprise: n + n/2 + n/4 + … never reaches 2n. A loop that shrinks by half each time costs no more than the first one twice.
```
```python answer
def a(n):
    steps, i = 0, 1
    while i < n:
        for j in range(n):
            steps += 1
        i *= 2
    return steps


def b(n):
    steps = 0
    for i in range(n):
        for j in range(10):
            steps += 1
    return steps


def c(n):
    steps, i = 0, n
    while i > 0:
        for j in range(i):
            steps += 1
        i //= 2
    return steps


ORDERS = {'a': 'n log n', 'b': 'n', 'c': 'n'}
```

# Halve it
## Twenty questions for a million
Think of a number from 1 to 1000. I ask "is it above 500?", and half of them are gone. Again, and half of those.

After about ten questions one is left, since that is how often 1000 can be halved. For a million it takes only twenty.

How often you can halve n is the **logarithm** of n. Work that halves what is left at each step is **O(log n)**.

- Of the orders in this part, only O(1) is better.
- Look at the chart in **Output**: the line for halving hardly leaves the floor.
- Rounding down keeps the smaller half each time, so a million gives 19 here. In the game the larger half may be left: hence twenty.

**In practice.** A knockout tournament halves its players in every round. The singles at Wimbledon begin with 128 players, and seven rounds leave one winner. Twice as many players would need only one round more.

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

## Now you ask the questions
Play the game from the other side. A secret number is somewhere from `low` to `high`, and you may only ask "is it above m?".

Keep the two ends of what is still possible. Each answer moves one of them to the middle.

- If it is above `middle`, it is from `middle + 1` on.
- If not, it is at most `middle`.
- When the two ends meet, that is the number.
- The `break` only keeps the unfinished loop from running for ever. Take it out once yours moves an end, here and in the unfinished loops to come.

> **Then.** Finish `ask`, so that it finds every secret from 1 to 1000 in at most ten questions.

```python start ask.py
def ask(secret, low, high):
    """Finds secret from low to high. Gives back what it found, and how many questions it asked."""
    asked = 0
    while low < high:
        middle = (low + high) // 2
        asked += 1
        # 'is it above middle?' Keep the half it is in.
        break
    return low, asked


worst = max(ask(secret, 1, 1000)[1] for secret in range(1, 1001))
print('the worst secret takes', worst, 'questions')
```
```python tests
check('every secret is found', lambda: all(ask(s, 1, 1000)[0] == s for s in range(1, 1001)), True)
check('in at most ten questions', lambda: max(ask(s, 1, 1000)[1] for s in range(1, 1001)) <= 10, True)
check('a million in at most twenty', lambda: all(ask(s, 1, 1_000_000)[0] == s and ask(s, 1, 1_000_000)[1] <= 20 for s in (1, 77, 500_000, 999_999, 1_000_000)), True)
```
```done
Ten questions for a thousand, twenty for a million. Asking one by one would take up to 999.
```
```python answer
def ask(secret, low, high):
    asked = 0
    while low < high:
        middle = (low + high) // 2
        asked += 1
        if secret > middle:
            low = middle + 1
        else:
            high = middle
    return low, asked
```

## Any base will do
How many digits has a number? It is how often it can be divided by 10 before it is under 10, plus one. So that is a logarithm too, of base 10.

`digits` below has a mistake, of the kind halving is famous for. It is right for most numbers, and wrong at the edges.

- Run it, and look at the numbers it gets wrong. What have they in common?
- Its second argument is the base: in base 2 it counts bits.

The same numbers, counted in both bases. Press **Chart**: the two lines rise alike. Here the bits are two to three times as many, and near 3.3 times for very large numbers.

| Number | Digits in base 10 | Bits, in base 2 |
|---:|---:|---:|
| 10 | 2 | 4 |
| 100 | 3 | 7 |
| 1,000 | 4 | 10 |
| 10,000 | 5 | 14 |
| 100,000 | 6 | 17 |
| 1,000,000 | 7 | 20 |

> **Then.** Mend `digits` with the smallest change you can find.

```python start digits.py
def digits(n, base=10):
    count = 1
    while n > base:
        n //= base
        count += 1
    return count


for n in [7, 9, 10, 42, 99, 100, 101, 1000]:
    print(n, 'has', digits(n), 'digits')
print(255, 'has', digits(255, 2), 'bits, and', 256, 'has', digits(256, 2))
```
```python tests
check('below ten', lambda: [digits(n) for n in (0, 1, 9)], [1, 1, 1])
check('10, 99 and 100', lambda: [digits(n) for n in (10, 99, 100)], [2, 2, 3])
check('a thousand and a million', lambda: [digits(1000), digits(1_000_000)], [4, 7])
check('in bits', lambda: [digits(n, 2) for n in (1, 2, 255, 256)], [1, 2, 8, 9])
```
```done
`>=`, not `>`. And base 2 and base 10 differ only by a fixed factor, about 3.3, which is why O(log n) never says which base it means.
```
```python answer
def digits(n, base=10):
    count = 1
    while n >= base:
        n //= base
        count += 1
    return count
```

# The hidden loop
## A loop you did not write
This program has one loop, and yet it takes n² steps. Where is the other?

It is in the word **`in`**. To find out whether a number is in a list, Python walks along the list and looks. That is a loop you did not write.

A **set** keeps things so that it knows where each would be. Asking it costs the same for ten things as for ten million: **O(1)**, "constant".

How many looks the list takes in all, when no number is there twice, beside one look each for a set. Press **Chart**.

| Numbers | Looks with a list | Looks with a set |
|---:|---:|---:|
| 1,000 | 499,500 | 1,000 |
| 2,000 | 1,999,000 | 2,000 |
| 4,000 | 7,998,000 | 4,000 |
| 8,000 | 31,996,000 | 8,000 |
| 16,000 | 127,992,000 | 16,000 |

**In practice.** Databases hide loops too. Asked for one customer, a database may have to read every row, which is called a full table scan. With a hundred rows nobody notices, and with a hundred million everybody waits.

> **Try it.** Change two lines, so that `has_twice` is quick for 40,000 numbers. You need `set()` and `.add`.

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
    # Half of them first: one that is far too slow is found out there, and need not go through them all.
    for n in (20_000, 40_000):
        began = time.perf_counter()
        has_twice(range(n))
        if time.perf_counter() - began >= 0.25:
            return False
    return True
check('40,000 numbers within a quarter of a second', quick)
```
```done
The same loop, with a better thing to ask. This is one of the most useful changes there is.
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

## The front of a list
`in` is not the only loop in disguise. Taking the **first** thing off a list, `pop(0)`, moves everything after it one place forward.

`served` gives a queue of people their turns, in the order they came. Run it: twice the people, about four times the time.

There are two ways out. Walk along with a place of your own, and never take anything off. Or use `collections.deque`, whose `popleft` is made for this.

> **Then.** Make `served` quick for 300,000 people. What it gives back must not change.

```python start served.py
import time


def served(queue):
    """Everyone in the queue, in the order they are served."""
    order = []
    while queue:
        order.append(queue.pop(0))
    return order


for n in [25_000, 50_000, 100_000]:
    began = time.perf_counter()
    served(list(range(n)))
    print(n, 'people took', round((time.perf_counter() - began) * 1000), 'ms')
```
```python tests
check('in the order they came', lambda: served(['ann', 'bo', 'cy']), ['ann', 'bo', 'cy'])
check('nobody in the queue', lambda: served([]), [])
def quick():
    # Two fifths of them first, in two fifths of the time: one that is far too slow is found out there.
    for n, most in ((120_000, 0.4), (300_000, 1)):
        people = list(range(n))
        began = time.perf_counter()
        order = served(people)
        if time.perf_counter() - began >= most or order != list(range(n)):
            return False
    return True
check('300,000 people within a second', quick)
```
```done
The end of a list is cheap to change, and the front is dear. A queue needs a structure that is cheap at both ends.
```
```python answer
import time
from collections import deque


def served(queue):
    waiting = deque(queue)
    order = []
    while waiting:
        order.append(waiting.popleft())
    return order
```

## Which lines are loops?
Here are eight things one line can do with a list `a` and a set `s` of n numbers. Some cost the same however long the list is. Some walk through all of it.

Say which is which, before you measure: `'1'` or `'n'` for each.

- Does it have to look at, or move, every item?
- `a[1:]` makes a new list. How long is it?

The program times each line on 10,000 numbers and on 100,000. A line of order n takes about ten times as long on the second. One of order 1 stays near 1, give or take the noise of so short a time.

> **Then.** Put your own dict in place of the one `COST` begins with: `{'a[-1]': '?', 'a.append(7)': '?', …}`, all eight, with `'1'` or `'n'` for each `'?'`. Then run it, and read the last column.

```python start lines.py
import time

LINES = {
    'a[-1]': lambda a, s: a[-1],
    'a.append(7)': lambda a, s: a.append(7),
    'a.insert(0, 7)': lambda a, s: a.insert(0, 7),
    '-1 in s': lambda a, s: -1 in s,
    '-1 in a': lambda a, s: -1 in a,
    'a[1:]': lambda a, s: a[1:],
    'len(a)': lambda a, s: len(a),
    'max(a)': lambda a, s: max(a),
}

COST = {line: '?' for line in LINES}


def timed(line, n):
    """The seconds that 20 times of a line take: the mean of as many rounds as fill 0.02 seconds."""
    a = list(range(n))
    s = set(a)
    rounds, took = 0, 0
    began = time.perf_counter()
    while took < 0.02:
        for _ in range(20):
            LINES[line](a, s)
        del a[n:]          # as long as before: append and insert made it longer
        rounds += 1
        took = time.perf_counter() - began
    return took / rounds


for line in LINES:
    times = timed(line, 100_000) / timed(line, 10_000)
    print(f'{line:16} you said {COST[line]:3} ten times as many took {times:5.1f} times as long')
```
```python tests
WALKS = {'a.insert(0, 7)', '-1 in a', 'a[1:]', 'max(a)'}
check("'1' or 'n' for each of the eight", lambda: all(COST.get(line) in ('1', 'n') for line in LINES))
check("none has 'n' that costs the same for any list", lambda: all(line in WALKS for line in LINES if COST.get(line) == 'n'))
check("none has '1' that walks the list", lambda: all(line not in WALKS for line in LINES if COST.get(line) == '1'))
```
```done
Four of each. Before you trust a line, ask what it has to touch.
```
```python answer
LINES = ['a[-1]', 'a.append(7)', 'a.insert(0, 7)', '-1 in s', '-1 in a', 'a[1:]', 'len(a)', 'max(a)']
COST = {
    'a[-1]': '1',
    'a.append(7)': '1',
    'a.insert(0, 7)': 'n',
    '-1 in s': '1',
    '-1 in a': 'n',
    'a[1:]': 'n',
    'len(a)': '1',
    'max(a)': 'n',
}
```
```python fails slice-is-free
LINES = ['a[-1]', 'a.append(7)', 'a.insert(0, 7)', '-1 in s', '-1 in a', 'a[1:]', 'len(a)', 'max(a)']
COST = {'a[-1]': '1', 'a.append(7)': '1', 'a.insert(0, 7)': 'n', '-1 in s': '1', '-1 in a': 'n', 'a[1:]': '1', 'len(a)': '1', 'max(a)': 'n'}
```
```python fails one-left-out
LINES = ['a[-1]', 'a.append(7)', 'a.insert(0, 7)', '-1 in s', '-1 in a', 'a[1:]', 'len(a)', 'max(a)']
COST = {'a[-1]': '1', 'a.append(7)': '1', 'a.insert(0, 7)': 'n', '-1 in s': '1', '-1 in a': 'n', 'a[1:]': 'n', 'len(a)': '1'}
```

# See it grow
## The orders, from best to worst
The names, from the best to the worst:

| Order | Such as | Twice the things |
|---|---|---|
| O(1) | looking in a set | the same |
| O(log n) | halving | one step more |
| O(n) | one loop | twice |
| O(n log n) | a good sort | a little over twice |
| O(n²) | every pair | four times |
| O(2ⁿ) | every choice | squared |

The last is beyond help: at n = 60 it is over 10¹⁸ steps, more than 30 years at a thousand million a second.

- Only the fastest growing part counts. n² + 5n is O(n²).
- Nor do fixed factors: 3n is O(n). For small n they still matter.

**In practice.** Growth like that of the last row protects a password. Each character more multiplies the passwords somebody would have to try, so a long random one is out of reach. Trying them all is called a brute-force attack.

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
check('100 steps, then 195', lambda: order(100, 195), 'n')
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
```python answer the-nearest
def order(before, after):
    times = after / before
    return min([('1', 1), ('n', 2), ('n2', 4)], key=lambda one: abs(times - one[1]))[0]
```
```python fails whole-division
def order(before, after):
    times = after // before
    if times == 1:
        return '1'
    return 'n' if times == 2 else 'n2'
```

## Worse than n²
Three loops inside each other, as when every three things are tried together, are **n³**: twice the things, eight times the steps.

And 2ⁿ, every choice of in or out, is worse than any of them. One thing more doubles it, so twice the things squares it. From 20 things to 40, a million steps become a million million.

> **Then.** Teach `order` two more answers: `'n3'`, and `'2n'`, which stands for 2ⁿ, for anything that grows far faster than that. Keep what it said before.

```python start worse.py on
print(order(1000, 8100), order(2 ** 20, 2 ** 40))
```
```python tests
check('three loops', lambda: [order(1000, 8100), order(64, 500)], ['n3', 'n3'])
check('every choice', lambda: [order(2 ** 20, 2 ** 40), order(1024, 1024 ** 2), order(10, 300)], ['2n', '2n', '2n'])
check('what it said before', lambda: [order(100, 100), order(100, 195), order(100, 205), order(100, 390)], ['1', 'n', 'n', 'n2'])
```
```done
Each step of the table is a gap between two numbers: 1, 2, 4, 8, and then everything after.
```
```python answer
import math


def order(before, after):
    times = after / before
    if times < 1.5:
        return '1'
    if times < 3:
        return 'n'
    if times < 6:
        return 'n2'
    return 'n3' if times < 16 else '2n'
```
```python answer the-nearest
def order(before, after):
    times = after / before
    return min([('1', 1), ('n', 2), ('n2', 4), ('n3', 8), ('2n', 16)], key=lambda one: abs(times - one[1]))[0]
```
```python fails whole-division
def order(before, after):
    times = after // before
    if times == 1:
        return '1'
    if times == 2:
        return 'n'
    if times <= 4:
        return 'n2'
    return 'n3' if times <= 8 else '2n'
```

## When the small parts win
"Only the fastest growing part counts" is true for large n. For small n the others can be far larger.

`cost` is 3n² + 100n + 5000 steps. At n = 10 the n² part is 300, and the rest is 6,000. Somewhere it takes over.

| n | The n² part | The rest |
|---:|---:|---:|
| 10 | 300 | 6,000 |
| 20 | 1,200 | 7,000 |
| 40 | 4,800 | 9,000 |
| 80 | 19,200 | 13,000 |
| 160 | 76,800 | 21,000 |
| 320 | 307,200 | 37,000 |

Press **Chart**, and watch the n² line pass the other between 40 and 80, then leave it far behind.

> **Then.** Work out on paper the first n at which 3n² is more than 100n + 5000. Write it in `CROSS`, and run it to see the table either side.

```python start cross.py
def cost(n):
    return 3 * n * n + 100 * n + 5000


CROSS = None

for n in range(10, 101, 10):
    print(n, '  the n² part', 3 * n * n, '  the rest', 100 * n + 5000)
```
```python tests
check('decided', lambda: CROSS is not None, True)
check('a whole number, since n counts things', lambda: CROSS == int(CROSS))
check('it has taken over there', lambda: 3 * CROSS * CROSS > 100 * CROSS + 5000, True)
check('and not one before', lambda: 3 * (CROSS - 1) ** 2 > 100 * (CROSS - 1) + 5000, False)
```
```done
61. Below that the "smaller" parts are most of the cost, so an O(n²) way with small parts can beat a better order on small inputs.
```
```python answer
def cost(n):
    return 3 * n * n + 100 * n + 5000


CROSS = 61
```
```python fails not-whole
CROSS = 60.8
```

# Room costs too
## Room, the other cost
Steps are one cost. **Room** is the other: how much more memory is needed as n grows.

Often you can buy one with the other. `has_twice` was made quick by a set, which needs room for n things.

Here a list is turned round by building a second one: O(n) room. It can be done within the list itself, with two fingers that start at the ends and meet in the middle. That takes **O(1)** room.

- Run it once yours works: its bars play by themselves. Alt+Home goes back to the start, and Alt+. (Alt and a full stop) goes on a step.

**In practice.** Changing the list itself is called working in place. It matters where the data nearly fills the memory, and a second copy would not fit. The price is that the old order is gone, for everybody who uses that list.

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
check('numbers that are not in order', lambda: after([3, 1, 2]), [2, 1, 3])
def within():
    import tracemalloc
    global print
    a = list(range(100_000))
    # Quietly: a list this long is not to be printed at each swap.
    print = lambda *_, **__: None
    tracemalloc.start()
    try:
        turn_round(a)
        most = tracemalloc.get_traced_memory()[1]
    finally:
        tracemalloc.stop()
        del print
    # Swapping takes under a thousand bytes, and half a new list 400,000.
    return most < 100_000 and a[0] == 99_999
check('within the list itself, with no new list', within)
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
```python answer the-picture-left-in
def turn_round(a):
    i, j = 0, len(a) - 1
    while i < j:
        print('@bars list', a, i, j)
        a[i], a[j] = a[j], a[i]
        i += 1
        j -= 1
```
```python answer half-of-them
def turn_round(a):
    for i in range(len(a) // 2):
        j = len(a) - 1 - i
        print('@bars list', a, i, j)
        a[i], a[j] = a[j], a[i]
```
```python fails new-list
def turn_round(a):
    a[:] = a[::-1]
```

## Room, measured
Room can be measured. Python's `tracemalloc` says the most memory that was taken while it watched.

`move_zeros(a)` moves every 0 to the end, and keeps the other numbers in their order. The way that comes first to mind builds a new list. Here the check watches, and allows a few thousand bytes: a new list of 100,000 takes hundreds of thousands.

Two fingers again, but both go the same way. One reads every number. The other says where the next one that is not 0 is to be written.

> **Then.** Write `move_zeros` within the list itself.

```python start zeros.py
import tracemalloc


def move_zeros(a):
    a[:] = [x for x in a if x != 0] + [0] * a.count(0)


numbers = [0, 1, 0, 3, 12, 0, 5]
move_zeros(numbers)
print(numbers)

tracemalloc.start()
move_zeros([i % 3 for i in range(100_000)])
print('the most it took:', tracemalloc.get_traced_memory()[1], 'bytes')
```
```python tests
def after(a):
    same = a
    move_zeros(a)
    return same
check('zeros to the end, the rest in order', lambda: after([0, 1, 0, 3, 12, 0, 5]), [1, 3, 12, 5, 0, 0, 0])
check('no zeros', lambda: after([4, 2]), [4, 2])
check('all zeros', lambda: after([0, 0]), [0, 0])
def room():
    a = [i % 3 for i in range(100_000)]
    tracemalloc.stop()
    tracemalloc.start()
    move_zeros(a)
    most = tracemalloc.get_traced_memory()[1]
    tracemalloc.stop()
    return most < 10_000 and a[:4] == [1, 2, 1, 2] and a[-1] == 0
check('within the list itself', room)
```
```done
O(1) room, and still O(n) steps: each number is read once and written at most once.
```
```python answer
import tracemalloc


def move_zeros(a):
    write = 0
    for read in range(len(a)):
        if a[read] != 0:
            a[write] = a[read]
            write += 1
    for i in range(write, len(a)):
        a[i] = 0
```

## Turn round three times
To **rotate** a list by k is to move the last k to the front: `[1, 2, 3, 4, 5]` by 2 is `[4, 5, 1, 2, 3]`. A new list makes it easy. Within the list it is a puzzle.

`reverse(a, i, j)` turns round only the part from `i` to `j`, as `turn_round` did with two fingers. Three of them are enough to rotate.

- Turn round the whole list, and see where the last k have gone.
- What is still wrong is the order inside each part.
- A k larger than the list goes round more than once.

Step it, and watch the three turns: the whole list, then the first k, then the rest. Each turn is two fingers closing in.

```sim
// Rotating within the list by three turns: the whole list is turned round, then its first k, then the rest, each by two fingers that swap and close in.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'size', kind: 'number', default: 9, range: [3, 16, 1], says: 'How many numbers the list holds' },
          { name: 'k', kind: 'number', default: 3, range: [0, 16, 1], says: 'How far to rotate' },
        ],
        measures: [{ name: 'swaps' }],
      },
      init(params) {
        const list = Array.from({ length: params.size }, (_, at) => at + 1);
        const k = params.k % params.size;
        const parts = [[0, params.size - 1], [0, k - 1], [k, params.size - 1]];
        return { list, k, parts, turn: 0, i: 0, j: params.size - 1, swaps: 0 };
      },
      step(state) {
        if (state.turn > 2) return state;
        if (state.i < state.j) {
          const list = [...state.list];
          [list[state.i], list[state.j]] = [list[state.j], list[state.i]];
          return { ...state, list, i: state.i + 1, j: state.j - 1, swaps: state.swaps + 1 };
        }
        const turn = state.turn + 1;
        const [i, j] = turn > 2 ? [0, -1] : state.parts[turn];
        return { ...state, turn, i, j };
      },
      measures: (state) => ({ swaps: state.swaps }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const n = state.list.length;
        const wide = (view.width - 24) / n;
        const [from, to] = state.turn > 2 ? [-1, -2] : state.parts[state.turn];
        state.list.forEach((value, at) => {
          const tall = ((view.height - 80) * value) / n;
          const finger = state.turn <= 2 && (at === state.i || at === state.j) && state.i < state.j;
          c.fillStyle = finger ? view.look.accent : at >= from && at <= to ? view.look.inks[0] : view.look.faint;
          c.fillRect(12 + at * wide + 2, view.height - 40 - tall, wide - 4, tall);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = ['Turn the whole list round', `Turn the first ${state.k} round`, 'Turn the rest round', `Rotated by ${state.k}, in ${state.swaps} swaps`][state.turn];
        c.fillText(said, 12, view.height - 14);
      },
      says: (state) => `${state.swaps} swaps so far; the list is ${state.list.join(', ')}.`,
    },
  },
  { title: 'Three turns', steps: 30, rate: 3 },
);
```

> **Then.** Write `rotate(a, k)` with three calls of `reverse`, and no new list.

```python start rotate.py
import tracemalloc


def reverse(a, i, j):
    """Turns round a[i], ..., a[j], within the list."""
    while i < j:
        a[i], a[j] = a[j], a[i]
        i, j = i + 1, j - 1


def rotate(a, k):
    pass


numbers = [1, 2, 3, 4, 5, 6, 7]
rotate(numbers, 3)
print(numbers)
```
```python tests
def after(a, k):
    same = a
    rotate(a, k)
    return same
check('seven by three', lambda: after([1, 2, 3, 4, 5, 6, 7], 3), [5, 6, 7, 1, 2, 3, 4])
check('by none', lambda: after([1, 2, 3], 0), [1, 2, 3])
check('all the way round', lambda: after([1, 2, 3], 3), [1, 2, 3])
check('more than once round', lambda: after([1, 2, 3, 4], 6), [3, 4, 1, 2])
check('an empty list', lambda: after([], 2), [])
def room():
    a = list(range(100_000))
    tracemalloc.start()
    rotate(a, 1234)
    most = tracemalloc.get_traced_memory()[1]
    tracemalloc.stop()
    return most < 10_000 and a[0] == 100_000 - 1234
check('within the list itself', room)
```
```done
The whole, then each part. Turning round is the one tool, and here it does three jobs.
```
```python answer
import tracemalloc


def reverse(a, i, j):
    while i < j:
        a[i], a[j] = a[j], a[i]
        i, j = i + 1, j - 1


def rotate(a, k):
    if not a:
        return
    k %= len(a)
    reverse(a, 0, len(a) - 1)
    reverse(a, 0, k - 1)
    reverse(a, k, len(a) - 1)
```

# Dear once, cheap on the whole
## When a list is full
A list has to lie in one piece in memory. When it is full, a larger piece is found and **everything is moved**. So does adding to a list cost O(n)?

Only now and then. If the new room is **twice** the old, the moves get rarer as they get dearer. For n things added there are fewer than 2n moves in all.

So each costs O(1) on the whole. That is called **amortised**: the dear one is paid for by all the cheap ones.

Step it, and watch the room fill and move. With room ten more each time, the moves for each thing added keep growing; with twice the room, they stay below two.

```sim
// A list growing one thing at a time: when its room is full, all it holds is moved to a larger room. Watch the moves for each thing added.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'grow', kind: 'choice', default: 'ten more', options: ['ten more', 'twice'], says: 'How much larger the new room is' }],
        measures: [{ name: 'moved' }, { name: 'each' }],
      },
      init: (params) => ({ grow: params.grow, room: 1, held: 0, moved: 0, moving: false }),
      step(state) {
        if (state.held === state.room) {
          const room = state.grow === 'twice' ? state.room * 2 : state.room + 10;
          return { ...state, room, moved: state.moved + state.held, held: state.held + 1, moving: true };
        }
        return { ...state, held: state.held + 1, moving: false };
      },
      measures: (state) => ({ moved: state.moved, each: state.held ? state.moved / state.held : 0 }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const most = Math.max(64, state.room);
        const wide = view.width - 24;
        c.strokeStyle = view.look.dim;
        c.strokeRect(12, 60, (wide * state.room) / most, 40);
        c.fillStyle = state.moving ? view.look.accent : view.look.inks[0];
        c.fillRect(12, 60, (wide * state.held) / most, 40);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`${state.held} held in room for ${state.room}`, 12, 40);
        // On a narrow phone this goes in two lines, and what is under it goes one lower.
        const said = `${state.moved} moved in all:\n${(state.held ? state.moved / state.held : 0).toFixed(2)} for each thing added`;
        const lines = view.width < 332 ? said.split('\n') : [said.replace('\n', ' ')];
        lines.forEach((line, at) => c.fillText(line, 12, 130 + 17 * at));
        if (state.moving) c.fillText('Full: everything moved to a larger room', 12, 143 + 17 * lines.length);
      },
      says: (state) => `${state.held} held, ${state.moved} moved.`,
    },
  },
  { title: 'Growing a list', steps: 200, rate: 10, charts: ['each'] },
);
```

**In practice.** A program that plays sound cannot live by what a step costs on the whole. One dear step at the wrong moment is heard as a gap. So such programs take all the room they need beforehand, which is called preallocation.

> **Try it.** Run it: the room grows by 10 each time. Change `bigger` so that it doubles, and the moves go from about 50,000 to about 1,000.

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
Lists in Python, and vectors in C++ and Rust, grow so: by a share of what they hold, though not always to double.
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

## Giving room back
A **stack** changes at one end: `push` puts one on, `pop` takes the last off. A piece that only grows stays large. This one **gives room back**: when half empty, it moves to a piece half the size.

`class Stack` says what every stack holds and can do. `Stack()` makes one: Python runs `__init__`, and `self` is that stack, so `self.room` is its own room.

There is a trap. Run it: one push and one pop at 1,024, done a thousand times, move two million things.

- Follow one pair on paper, from 1,024 held in room for 1,024.
- The cure: wait longer before shrinking than before growing.

> **Then.** Mend `pop`, so that the thousand pushes and pops move fewer than 5,000 things, and an empty stack still gives its room back. The check also tries two up, two down, from 1,023.

```python start shrink.py
class Stack:
    def __init__(self):
        self.room, self.held, self.moved = 1, 0, 0

    def push(self):
        if self.held == self.room:
            self.moved += self.held
            self.room *= 2
        self.held += 1

    def pop(self):
        self.held -= 1
        if self.held <= self.room // 2 and self.room > 1:
            self.moved += self.held
            self.room //= 2


s = Stack()
for _ in range(1024):
    s.push()
before = s.moved
for _ in range(1000):
    s.push()
    s.pop()
print(s.moved - before, 'moves for a thousand pushes and pops')
```
```python tests
def edge():
    s = Stack()
    for _ in range(1024):
        s.push()
    before = s.moved
    for _ in range(1000):
        s.push()
        s.pop()
    return s.moved - before < 5000
check('pushing and popping at the edge', edge)
def one_lower():
    s = Stack()
    for _ in range(1024):
        s.push()
    s.pop()
    before = s.moved
    for _ in range(500):
        s.push()
        s.push()
        s.pop()
        s.pop()
    return s.moved - before < 5000
check('two up and two down, from 1,023', one_lower)
def lower_still():
    for k in (3, 10, 100):
        s = Stack()
        for _ in range(1025 - k):
            s.push()
        before = s.moved
        for _ in range(50):
            for _ in range(k):
                s.push()
            for _ in range(k):
                s.pop()
        if s.moved - before >= 5000:
            return False
    return True
check('three, ten and a hundred up and down, from as many below 1,025', lower_still)
def given_back():
    s = Stack()
    for _ in range(1024):
        s.push()
    for _ in range(1024):
        s.pop()
    return s.room <= 4
check('an empty stack gives its room back', given_back)
def enough():
    s = Stack()
    for step in [1] * 300 + [-1] * 250 + [1] * 100 + [-1] * 150:
        s.push() if step > 0 else s.pop()
        if s.room < max(1, s.held):
            return False
    return True
check('there is always room for what it holds', enough)
def emptied():
    s = Stack()
    s.push()
    s.pop()
    return s.room >= 1
check('one in and one out: it keeps room for one, or it could never double again', emptied)
```
```done
Grow when full, shrink when a quarter full. Between the two there is always a long run of cheap steps to pay for the next dear one.
```
```python answer
class Stack:
    def __init__(self):
        self.room, self.held, self.moved = 1, 0, 0

    def push(self):
        if self.held == self.room:
            self.moved += self.held
            self.room *= 2
        self.held += 1

    def pop(self):
        self.held -= 1
        if self.held <= self.room // 4 and self.room > 1:
            self.moved += self.held
            self.room //= 2
```
```python answer at-a-third
class Stack:
    def __init__(self):
        self.room, self.held, self.moved = 1, 0, 0

    def push(self):
        if self.held == self.room:
            self.moved += self.held
            self.room *= 2
        self.held += 1

    def pop(self):
        self.held -= 1
        if self.held * 3 < self.room and self.room > 1:
            self.moved += self.held
            self.room //= 2
```
```python fails one-later
class Stack:
    def __init__(self):
        self.room, self.held, self.moved = 1, 0, 0

    def push(self):
        if self.held == self.room:
            self.moved += self.held
            self.room *= 2
        self.held += 1

    def pop(self):
        self.held -= 1
        if self.held < self.room // 2 and self.room > 1:
            self.moved += self.held
            self.room //= 2
```

## What this part gave you
- Count steps, not seconds, and ask how the count grows when n doubles.
- Read a loop by how often its inside runs in all. A loop that halves costs about twice its first round.
- Look inside each line: `in` on a list, `pop(0)`, `insert(0, …)`, `max` and slices are loops.
- Room is a cost too, and it can be measured. Two fingers often save it.
- A dear step now and then is cheap on the whole, when room doubles as it fills and shrinks only late.

Every part after this asks two questions of what it builds: how many steps, and how much room.
