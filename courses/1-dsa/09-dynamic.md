workspace: dsa | Data structures and algorithms
project: dsa9 | 9 · Dynamic programming

# Never work it out twice
Each Fibonacci number is the sum of the two before it. Written just so, `fib(30)` makes over a million calls, since it works out the same numbers again and again.

**Write down what you have worked out.** Before working out, look whether it is there. Now `fib(30)` takes 31 steps.

That is all **dynamic programming** is: recursion that remembers. The name was chosen in 1950 to sound impressive.

> **Try it.** Give `fib` a memory: the dictionary `known`. `calls` counts how often the work is done.

```python start memory.py
calls = 0
known = {}


def fib(n):
    global calls
    # is it known? then say it
    calls += 1
    return n if n < 2 else fib(n - 1) + fib(n - 2)


print(fib(25), 'after', calls, 'calls')
```
```python tests
def counted(n):
    global calls
    calls = 0
    known.clear()
    return fib(n)
check('fib(10)', lambda: counted(10), 55)
check('fib(25)', lambda: counted(25), 75025)
check('in no more than a step for each', lambda: (counted(25), calls <= 30)[1])
```
```done
From 2ⁿ to n, with one dictionary. `functools.cache` does the same for any function.
```
```python answer
calls = 0
known = {}


def fib(n):
    global calls
    if n in known:
        return known[n]
    calls += 1
    known[n] = n if n < 2 else fib(n - 1) + fib(n - 2)
    return known[n]
```

# From the smallest up
The fewest coins for 11, with coins of 1, 4 and 5? Greedy says 5 + 5 + 1, three coins, and is right. For 8 it says 5 + 1 + 1 + 1, and is wrong: 4 + 4.

Ask instead: **what was the last coin?** If it was a 4, the rest was the best for 7. So the best for 11 is one more than the best of 10, 7 and 6.

Work out the best for 1, then 2, then 3. When you get to 11, all you need is there. No recursion is needed.

> **Try it.** Write `fewest(coins, amount)`, or None where it cannot be paid.

```python start coins.py
def fewest(coins, amount):
    no = float('inf')
    best = [0] + [no] * amount           # best[a]: the fewest coins for a
    for a in range(1, amount + 1):
        pass                             # over all coins that fit: one more than best[a - coin]
    print('@bars fewest', [0 if one == no else one for one in best])
    return None if best[amount] == no else best[amount]


print(fewest([1, 4, 5], 8))
```
```python tests
check('8 with 1, 4, 5', lambda: fewest([1, 4, 5], 8), 2)
check('11 with 1, 2, 5', lambda: fewest([1, 2, 5], 11), 3)
check('3 with only 2', lambda: fewest([2], 3), None)
check('nothing to pay', lambda: fewest([1], 0), 0)
check('a large one', lambda: fewest([7, 11, 100], 1234), 25)
```
```done
Three questions solve all of these: what is a smaller case, what was the last choice, and in which order do I fill it in?
```
```python answer
def fewest(coins, amount):
    no = float('inf')
    best = [0] + [no] * amount
    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a:
                best[a] = min(best[a], best[a - coin] + 1)
    return None if best[amount] == no else best[amount]
```

# Take it or leave it
A bag holds 10 kilos. Each thing has a weight and a worth. What is the most you can carry?

For each thing: **leave it**, and the best is as it was. Or **take it**, and the best is its worth, plus the best for the room that is left, without it.

The table has a row for each thing and a column for each kilo. Each place needs only the row above.

- Look at the grid: worth grows to the right and downwards.

> **Try it.** Write the line that fills in `table[i][room]`.

```python start bag.py
def most(things, room):
    """things: (weight, worth) each, to be taken once at most."""
    table = [[0] * (room + 1)]
    for weight, worth in things:
        above = table[-1]
        row = []
        for r in range(room + 1):
            row.append(above[r])           # left out. And if it is taken?
        table.append(row)
    print('@grid worth', table)
    return table[-1][room]


print(most([(5, 10), (4, 40), (6, 30), (3, 50)], 10))
```
```python tests
check('four things in 10 kilos', lambda: most([(5, 10), (4, 40), (6, 30), (3, 50)], 10), 90)
check('too heavy', lambda: most([(11, 100)], 10), 0)
check('it just fits', lambda: most([(10, 7), (1, 1)], 10), 7)
check('each only once', lambda: most([(2, 5)], 10), 5)
```
```done
It is the knapsack problem. Cutting stock, loading ships and choosing what to keep in fast memory are all this.
```
```python answer
def most(things, room):
    table = [[0] * (room + 1)]
    for weight, worth in things:
        above = table[-1]
        row = []
        for r in range(room + 1):
            row.append(max(above[r], above[r - weight] + worth) if weight <= r else above[r])
        table.append(row)
    return table[-1][room]
```

# How far apart are two words?
From `kitten` to `sitting` takes three changes: k to s, e to i, and a g at the end. A change puts in, takes out or replaces one letter.

Look at the **last letters** of both. Are they the same? Then they cost nothing, and it is the distance without them. Otherwise it is 1 more than the least of three smaller cases:

- take out: `[i-1][j]`
- put in: `[i][j-1]`
- replace: `[i-1][j-1]`

> **Try it.** Fill in the table. Its first row and column are there: from nothing to a word takes all its letters.

```python start edit.py
def distance(a, b):
    d = [[i + j if i == 0 or j == 0 else 0 for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            pass                        # a[i - 1] and b[j - 1] are the last letters
    print('@grid distance', d)
    return d[-1][-1]


print(distance('kitten', 'sitting'))
```
```python tests
check('kitten, sitting', lambda: distance('kitten', 'sitting'), 3)
check('the same', lambda: distance('gpu', 'gpu'), 0)
check('from nothing', lambda: distance('', 'abc'), 3)
check('flaw, lawn', lambda: distance('flaw', 'lawn'), 2)
check('intention, execution', lambda: distance('intention', 'execution'), 5)
```
```done
Spelling help, comparing two versions of a file, and matching strands of DNA are this very table.
```
```python answer
def distance(a, b):
    d = [[i + j if i == 0 or j == 0 else 0 for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                d[i][j] = d[i - 1][j - 1]
            else:
                d[i][j] = 1 + min(d[i - 1][j], d[i][j - 1], d[i - 1][j - 1])
    return d[-1][-1]
```

# The longest way up
Strike out numbers from a list until what is left only rises. How long can it be? In 10, 9, 2, 5, 3, 7, 101, 18 it is 4: 2, 3, 7, 18.

The plain way asks at each number: what is the longest that **ends here**? One more than the longest that ends at a smaller number before it. That is O(n²).

Here is a finer one, O(n log n). `ends[k]` is the **smallest number a run of length k + 1 can end with**. A new number takes the place of the first one that is not smaller. Small ends leave the most room.

> **Try it.** Write it, with `bisect_left(ends, x)` to find the place.

```python start rising.py
from bisect import bisect_left


def rising(a):
    ends = []
    for x in a:
        # its place in ends: a new one at the end, or in place of one
        print('@bars ends', ends or [0])
    return len(ends)


print(rising([10, 9, 2, 5, 3, 7, 101, 18]))
```
```python tests
check('eight numbers', lambda: rising([10, 9, 2, 5, 3, 7, 101, 18]), 4)
check('all the same', lambda: rising([7, 7, 7]), 1)
check('falling', lambda: rising([3, 2, 1]), 1)
check('in order', lambda: rising(list(range(50))), 50)
check('none', lambda: rising([]), 0)
```
```done
Dynamic programming and binary search in six lines. Few things in programming are as neat.
```
```python answer
from bisect import bisect_left


def rising(a):
    ends = []
    for x in a:
        at = bisect_left(ends, x)
        if at == len(ends):
            ends.append(x)
        else:
            ends[at] = x
    return len(ends)
```
