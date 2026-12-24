workspace: arch | Computer architecture and memory
project: arch1 | 1 · Near and far
joins: learning | Assembly

# What a fetch costs
A processor adds two numbers in one tick of its clock, a **cycle**: about a third of a thousand-millionth of a second. But first it has to **have** the numbers.

Roughly, to fetch one number:

- from the **cache**, a small memory beside the processor: 4 cycles,
- from **main memory**, far away across the board: 200 cycles.

A fetch that finds its number in the cache is a **hit**. One that does not is a **miss**.

So a loop over a list is paced by its fetches, and not by its sums.

**In practice.** A model writing for one person reads every one of its weights from memory for each word, and does one multiply and one add with each. So it is paced by its fetches, as this loop is: how fast it writes is set more by how fast memory gives up the weights than by how fast the processor adds.

> **Try it.** Write `cycles(reads, misses)`, with one cycle of work for each number read, and `waiting(reads, misses)`: the share of all its cycles that the loop spends fetching. How many times as long does it take when one fetch in ten misses? Decide, then run.

```python start fetch.py
HIT = 4       # cycles to fetch a number from the cache
MISS = 200    # cycles to fetch one from main memory
WORK = 1      # cycles to add what was fetched


def cycles(reads, misses):
    """All the cycles of a loop that reads so many numbers, so many of them not in the cache."""
    return reads * WORK


def waiting(reads, misses):
    """The share of those cycles spent fetching, from 0 to 1."""
    return 0.0


for share in (0, 1, 2, 5, 10, 50, 100):
    misses = 1000 * share // 100
    spent = waiting(1000, misses)
    print('@line fetching', share, round(100 * spent, 1))
    print(f'{share:3} in 100 miss: {cycles(1000, misses):6} cycles, {spent:.0%} of them fetching')
```
```python tests
check('all in the cache', lambda: cycles(1000, 0), 5000)
check('one in ten misses', lambda: cycles(1000, 100), 24600)
check('all miss', lambda: cycles(1000, 1000), 201000)
check('fetching, all in the cache', lambda: waiting(1000, 0), 0.8)
check('fetching, one in ten misses', lambda: waiting(1000, 100), 23600 / 24600)
check('fetching, all miss', lambda: waiting(10, 10), 200 / 201)
```
```done
One miss in ten, and the loop takes nearly five times as long as with none. Fast code is mostly code that misses less.
```
```python answer
HIT = 4
MISS = 200
WORK = 1


def fetching(reads, misses):
    return (reads - misses) * HIT + misses * MISS


def cycles(reads, misses):
    return reads * WORK + fetching(reads, misses)


def waiting(reads, misses):
    return fetching(reads, misses) / cycles(reads, misses)
```

# A cache keeps what is near
The cache does not fetch one number. It fetches a **line**: 64 bytes that lie together, which is 8 numbers of 8 bytes. Whoever asks for the neighbours next has them at once.

The simplest cache has a few **slots**, and every line has one slot it may sit in:

- the line of an address is `address // 64`,
- its slot is `line % slots`.

![Memory in lines of 64 bytes, and the one slot each line may sit in: line % 4 with four slots, so lines 0 and 4 want the same slot](figures/lines.svg)

On a fetch, look in the slot. If that line is there, it is a hit. If not, it is a miss: the line is fetched, and whatever sat in the slot is thrown out.

**In practice.** Programs that run models lay a tensor out so that the numbers used together lie together: a whole line is fetched whether its neighbours are used or not. Read all 8 numbers of a line and the fetch was worth it. Read one, and seven eighths of it was wasted.

> **Try it.** Finish `misses(addresses, slots)`: how many of these fetches, in this order, miss. The cache begins empty.

```python start cache.py
LINE = 64


def misses(addresses, slots):
    """How many of these fetches miss, in a cache of so many slots that begins empty."""
    cache = [None] * slots      # the line that sits in each slot
    missed = 0
    for address in addresses:
        missed += 1
    return missed


along = list(range(0, 4096, 8))                 # 512 numbers of 8 bytes, one after another
print('one after another:     ', misses(along, 16), 'of', len(along))
print('again, in 16 slots:    ', misses(along + along, 16), 'of', 2 * len(along))
print('again, in 64 slots:    ', misses(along + along, 64), 'of', 2 * len(along))
print('one number, 100 times: ', misses([800] * 100, 16), 'of 100')
```
```python tests
check('8 numbers share a line', lambda: misses(list(range(0, 64, 8)), 4), 1)
check('one after another', lambda: misses(list(range(0, 4096, 8)), 16), 64)
check('one number, often', lambda: misses([800] * 100, 16), 1)
check('a second pass that fits', lambda: misses(list(range(0, 4096, 8)) * 2, 64), 64)
check('a second pass that does not', lambda: misses(list(range(0, 4096, 8)) * 2, 16), 128)
check('two lines after one slot', lambda: misses([0, 64 * 16] * 50, 16), 100)
check('two lines, two slots', lambda: misses([0, 64] * 50, 16), 2)
check('an empty slot is no hit', lambda: misses([0], 16), 1)
```
```done
Going along memory, seven fetches of eight hit the cache. A cache rewards whoever stays near where they were.
```
```python answer
LINE = 64


def misses(addresses, slots):
    cache = [None] * slots
    missed = 0
    for address in addresses:
        line = address // LINE
        if cache[line % slots] != line:
            cache[line % slots] = line
            missed += 1
    return missed
```

# Rows before columns
A table of numbers lies in memory as one long list: its first row, then its second, and on. In a table of `n` columns, the number at row `i`, column `j` is at place `i · n + j`, and each takes 8 bytes.

Add the table up along its rows, and you walk straight through memory. Add it up down its columns, and every step jumps a whole row ahead.

The sums are the same. The fetches are not.

In Data structures and algorithms, a row was quick and a column slow. The cache of the lesson before says why.

**In practice.** A tensor is laid out as this table is, a row after a row. Turned on its side, the same tensor is walked down its columns. So programs that run models often copy it once into the order the next loop reads: one copy can cost less than a walk full of misses.

> **Try it.** Write `by_rows(n)` and `by_columns(n)`: the addresses of an `n` by `n` table, in the order each walk fetches them. How many times the misses does the walk down the columns have? Decide, then run.

```python start walks.py
LINE = 64


def misses(addresses, slots):
    cache = [None] * slots
    missed = 0
    for address in addresses:
        line = address // LINE
        if cache[line % slots] != line:
            cache[line % slots] = line
            missed += 1
    return missed


def by_rows(n):
    """The addresses of an n by n table of 8-byte numbers, a row at a time."""
    return []


def by_columns(n):
    """The same addresses, a column at a time."""
    return []


for n in (8, 16, 32, 64, 128):
    rows, columns = misses(by_rows(n), 64), misses(by_columns(n), 64)
    print('@line misses/rows', n, rows)
    print('@line misses/columns', n, columns)
    print(f'{n:3} by {n:<3}  along rows: {rows:5} misses   down columns: {columns:5} misses')
```
```python tests
def _misses(addresses, slots):
    cache, missed = [None] * slots, 0
    for address in addresses:
        if cache[address // 64 % slots] != address // 64:
            cache[address // 64 % slots] = address // 64
            missed += 1
    return missed


check('by rows, 2 by 2', lambda: by_rows(2), [0, 8, 16, 24])
check('by columns, 2 by 2', lambda: by_columns(2), [0, 16, 8, 24])
check('by rows, 3 by 3', lambda: by_rows(3), [0, 8, 16, 24, 32, 40, 48, 56, 64])
check('by columns, 3 by 3', lambda: by_columns(3), [0, 24, 48, 8, 32, 56, 16, 40, 64])
check('a table that fits the cache', lambda: (_misses(by_rows(16), 64), _misses(by_columns(16), 64)), (32, 32))
check('one that does not', lambda: (_misses(by_rows(64), 64), _misses(by_columns(64), 64)), (512, 4096))
```
```done
The same sum, and in these tables eight times the misses. How a loop walks through memory can matter more than what it does there.
```
```python answer
LINE = 64


def misses(addresses, slots):
    cache = [None] * slots
    missed = 0
    for address in addresses:
        line = address // LINE
        if cache[line % slots] != line:
            cache[line % slots] = line
            missed += 1
    return missed


def by_rows(n):
    return [(i * n + j) * 8 for i in range(n) for j in range(n)]


def by_columns(n):
    return [(i * n + j) * 8 for j in range(n) for i in range(n)]
```

# On your own: what the slow walk costs
Nothing is given here.

Down its columns, the table of 64 by 64 missed eight times as often as along its rows. Is the loop eight times as slow?

- a hit costs 4 cycles, a miss 200, and each number read 1 cycle of work,
- a line is 64 bytes, and its slot is `line % slots`,
- a number takes 8 bytes, and row `i`, column `j` of an `n` by `n` table is at place `i · n + j`.

Write `cycles(addresses, slots)`: the cycles of a loop that fetches these addresses in order, from an empty cache. And `slower(n, slots)`: the cycles of the walk down the columns, by those along the rows.

**In practice.** Models are full of sizes that are powers of two, such as rows of 4096 numbers, and those are just the sizes whose columns fall on few slots. Programs that run them often pad each row with a few numbers nobody reads, so that the lines of a column spread over the cache.

> **Try it.** Write both. What is `slower(64, 64)`? And `slower(40, 64)`, a table that does not fit the cache either? Decide, then run.

```python start cost.py
# Nothing is given. Write cycles and slower, and try them out here.
```
```python tests
def _cycles(addresses, slots):
    cache, spent = [None] * slots, 0
    for address in addresses:
        hit = cache[address // 64 % slots] == address // 64
        cache[address // 64 % slots] = address // 64
        spent += 1 + (4 if hit else 200)
    return spent


def _slower(n, slots):
    rows = [(i * n + j) * 8 for i in range(n) for j in range(n)]
    columns = [(i * n + j) * 8 for j in range(n) for i in range(n)]
    return _cycles(columns, slots) / _cycles(rows, slots)


check('8 numbers of one line', lambda: cycles(list(range(0, 64, 8)), 4), 236)
check('one number, a hundred times', lambda: cycles([800] * 100, 16), 696)
check('two lines after one slot', lambda: cycles([0, 1024] * 50, 16), 20100)
check('a second pass that fits', lambda: cycles(list(range(0, 4096, 8)) * 2, 64), 17664)
check('a table that fits the cache', lambda: slower(16, 64), 1.0)
check('one that does not', lambda: slower(64, 64), 823296 / 120832)
check('40 by 40 does not fit either, and both walks cost the same', lambda: slower(40, 64), 1.0)
check('a smaller cache', lambda: slower(32, 16), _slower(32, 16))
check('a table of 24 by 24', lambda: slower(24, 16), _slower(24, 16))
```
```done
Not 8 times but 6.8: a miss is not all that a fetch costs, and the work is the same both ways. And 40 by 40 costs the same both ways, though it does not fit the cache either. Down a column of 64 by 64, the lines fall on only 8 of the 64 slots and push each other out. Down a column of 40 by 40, each line has a slot of its own. Where addresses fall in the cache decides, so count before you say a walk is slow. The next parts of this course are not written yet.
```
```python answer
def cycles(addresses, slots):
    cache = [None] * slots
    spent = 0
    for address in addresses:
        line = address // 64
        if cache[line % slots] == line:
            spent += 1 + 4
        else:
            cache[line % slots] = line
            spent += 1 + 200
    return spent


def slower(n, slots):
    rows = [(i * n + j) * 8 for i in range(n) for j in range(n)]
    columns = [(i * n + j) * 8 for j in range(n) for i in range(n)]
    return cycles(columns, slots) / cycles(rows, slots)
```
