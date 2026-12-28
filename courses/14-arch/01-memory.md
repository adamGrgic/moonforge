workspace: arch | Computer architecture and memory
project: arch1 | 1 · Near and far
joins: learning | Assembly

# What a fetch costs
## Near and far
A processor adds two numbers in one tick of its clock, a **cycle**: about a third of a thousand-millionth of a second. But first it has to **have** the numbers.

Roughly, to fetch one number:

- from the **cache**, a small memory beside the processor: 4 cycles,
- from **main memory**, far away across the board: 200 cycles.

A fetch that finds its number in the cache is a **hit**. One that does not is a **miss**.

```diagram
across
title: The further a number lies from the processor, the longer it takes to fetch
reg(The processor's own registers: no wait):::3 --> l1[The cache: 4 cycles]:::2
l1 --> mem[Main memory: 200 cycles]:::0
```

So a loop over a list is paced by its fetches, and not by its sums.

**In practice.** A large language model writing one answer at a time can spend much of its time fetching weights. When several people ask together, the same fetched weights can serve several answers. This is one reason for batching requests.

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

## A second cache
Real processors put a second, larger cache between the first and main memory. It is further away than the first, and far nearer than memory: here, 12 cycles.

A fetch that misses the first cache looks in the second. Only what misses both goes all the way out.

Most processors have three levels, each larger and slower than the one before. A card has two, and a model's weights are far too large for either, so a model mostly reads from the furthest memory there is.

> **Then.** Write `cycles2(reads, first, second)`: `first` fetches miss the first cache, and of those, `second` miss the second as well. How much does the second cache save a loop where one fetch in ten misses the first, and one in a hundred misses both? Decide, then run.

```python start second.py on
SECOND = 12   # cycles to fetch a number from the second cache


def cycles2(reads, first, second):
    """The cycles of a loop with two caches: first misses of the first, second misses of both."""
    return 0


print('one cache: ', cycles(1000, 100), 'cycles')
print('two caches:', cycles2(1000, 100, 10), 'cycles')
```
```python tests
check('no misses', lambda: cycles2(1000, 0, 0), cycles(1000, 0))
check('every miss of the first found in the second', lambda: cycles2(1000, 100, 0), 1000 + 900 * 4 + 100 * 12)
check('one in ten, and one in a hundred', lambda: cycles2(1000, 100, 10), 7680)
check('the second finds nothing', lambda: cycles2(1000, 100, 100), cycles(1000, 100))
```
```done
7 680 cycles in place of 24 600: three times as quick, from a cache that fetched only nine tenths of what the first one missed.
```
```python answer
HIT = 4
MISS = 200
WORK = 1
SECOND = 12


def fetching(reads, misses):
    return (reads - misses) * HIT + misses * MISS


def cycles(reads, misses):
    return reads * WORK + fetching(reads, misses)


def cycles2(reads, first, second):
    return reads * WORK + (reads - first) * HIT + (first - second) * SECOND + second * MISS
```

# A cache keeps what is near
## Lines and slots
The cache does not fetch one number. It fetches a **line**: 64 bytes that lie together, which is 8 numbers of 8 bytes. Whoever asks for the neighbours next has them at once.

The simplest cache has a few **slots**, and every line has one slot it may sit in:

- the line of an address is `address // 64`,
- its slot is `line % slots`.

![Memory in lines of 64 bytes, and the one slot each line may sit in: line % 4 with four slots, so lines 0 and 4 want the same slot](figures/lines.svg)

```sim
// A cache of a few slots, each holding one line of 64 bytes, fetched along memory at a stride. Each step is one fetch: it hits if its
// line already sits in its slot, and misses, throwing out whatever sat there, if not. Small strides share lines; large ones do not.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'slots', kind: 'number', default: 4, range: [2, 16, 1], says: 'How many lines the cache holds' },
          { name: 'stride', kind: 'number', default: 1, range: [1, 32, 1], says: 'Numbers of 8 bytes from one fetch to the next' },
        ],
        measures: [{ name: 'hits' }, { name: 'misses' }],
      },
      init: (params) => ({ slots: Array(params.slots).fill(null), stride: params.stride, at: 0, hits: 0, misses: 0, last: null }),
      step(state) {
        const address = state.at * state.stride * 8;
        const line = Math.floor(address / 64);
        const slot = line % state.slots.length;
        const slots = [...state.slots];
        const hit = slots[slot] === line;
        slots[slot] = line;
        return { ...state, slots, at: state.at + 1, hits: state.hits + (hit ? 1 : 0), misses: state.misses + (hit ? 0 : 1), last: { address, line, slot, hit } };
      },
      measures: (state) => ({ hits: state.hits, misses: state.misses }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // Many slots stand in two rows, and on a phone in three.
        const across = Math.min(state.slots.length, view.width < 400 ? 6 : 8);
        const down = Math.min(76, (view.height - 78) / Math.ceil(state.slots.length / across));
        const wide = Math.min(80, (view.width - 24) / across);
        c.font = '13px sans-serif';
        state.slots.forEach((line, slot) => {
          const now = state.last && state.last.slot === slot;
          const x = 12 + (slot % across) * wide;
          const y = 30 + Math.floor(slot / across) * down;
          c.fillStyle = now ? (state.last.hit ? view.look.accent : view.look.tints.orange) : view.look.faint;
          c.fillRect(x, y, wide - 6, 40);
          c.fillStyle = view.look.ink;
          c.fillText(line === null ? 'empty' : `line ${line}`, x + (wide < 60 ? 1 : 4), y + 25);
          c.fillStyle = view.look.dim;
          c.fillText(`slot ${slot}`, x + (wide < 60 ? 1 : 4), y + 58);
        });
        c.fillStyle = view.look.ink;
        const said = state.last ? `address ${state.last.address}: line ${state.last.line}, slot ${state.last.slot}, a ${state.last.hit ? 'hit' : 'miss'}` : 'The cache begins empty.';
        c.fillText(said, 12, 18);
        c.fillText(`${state.hits} hits, ${state.misses} misses`, 12, view.height - 14);
      },
      says: (state) => `${state.hits} hits and ${state.misses} misses after ${state.at} fetches.`,
    },
  },
  { title: 'Lines in slots', steps: 64, rate: 4, charts: ['misses'] },
);
```

On a fetch, look in the slot. If that line is there, it is a hit. If not, it is a miss: the line is fetched, and whatever sat in the slot is thrown out.

**In practice.** A list of points might keep each point's height beside its colour. A program that reads only heights then fetches colours it never uses. Keeping the heights together in a list of their own can save fetches.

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

## Two places for each line
In the cache above, two lines that want the same slot push each other out, though every other slot is empty. Reading two lists side by side whose lines fall on the same slots misses every time.

So most caches give each line a **set** of places: here, 2. A line may sit in either of the two places of set `line % sets`. When both are full, the one used longest ago is thrown out.

> **Then.** Write `misses2(addresses, sets)`, for a cache of two places in each set. Read two lists side by side, 16 KB apart, in a cache of 64 places either way: how many misses each? Decide, then run.

```python start ways.py on
def misses2(addresses, sets):
    """Misses in a cache of `sets` sets of two places each, the one used longest ago thrown out."""
    return 0


side_by_side = [one for i in range(512) for one in (i * 8, 16384 + i * 8)]
print('one place, 64 slots: ', misses(side_by_side, 64), 'of', len(side_by_side))
print('two places, 32 sets: ', misses2(side_by_side, 32), 'of', len(side_by_side))
```
```python tests
check('side by side, two places', lambda: misses2([one for i in range(512) for one in (i * 8, 16384 + i * 8)], 32), 128)
check('along memory, as before', lambda: misses2(list(range(0, 4096, 8)), 8), 64)
check('three lines on one set', lambda: misses2([0, 64 * 4, 64 * 8, 0], 4), 4)
check('the one used longest ago goes', lambda: misses2([0, 64 * 4, 0, 64 * 8, 0], 4), 3)
check('and once gone it misses again, also after a hit on the other', lambda: misses2([0, 64 * 4, 0, 64 * 8, 64 * 4], 4), 4)
```
```done
1 024 misses become 128: the two lists each keep a place in every set. Two places, or four, or eight, cost a little more circuit and save most of these collisions.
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


def misses2(addresses, sets):
    cache = [[] for _ in range(sets)]
    missed = 0
    for address in addresses:
        line = address // LINE
        places = cache[line % sets]
        if line in places:
            places.remove(line)
        else:
            missed += 1
            if len(places) == 2:
                places.pop(0)
        places.append(line)
    return missed
```

# Rows before columns
## One long list
A table of numbers lies in memory, from address 0, as one long list: its first row, then its second, and on. In a table of `n` columns, the number at row `i`, column `j` is at place `i · n + j`, and each takes 8 bytes.

```diagram
across
title: A table of 3 rows kept as one list: row 0, then row 1, then row 2
r0[row 0: places 0 to n-1]:::0 --> r1[row 1: places n to 2n-1]:::1
r1 --> r2[row 2: places 2n to 3n-1]:::2
```

Add the table up along its rows, and you walk straight through memory. Add it up down its columns, and every step jumps a whole row ahead.

The sums are the same. The fetches are not.

In Data structures and algorithms, a row was quick and a column slow. The cache of the lesson before says why.

**In practice.** A library such as PyTorch can turn a table on its side without moving a single number. It changes how the places are counted. Copying the result into its new order can pay if it is read many times.

> **Try it.** Write `by_rows(n)` and `by_columns(n)`: the addresses of an `n` by `n` table, in the order each walk fetches them. At `n=128`, how many times the misses does the walk down the columns have? Decide, then run.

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
The same sum, and in the three larger tables eight times the misses. The two smaller ones fit the cache whole, and there both walks miss equally often. How a loop walks through memory can matter more than what it does there.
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

## In tiles
Sometimes a loop must go down the columns: to turn a table over, say. It can still be kind to the cache. Walk the table in **tiles** of 8 by 8, and down the columns inside each tile: a tile's 8 rows are 8 lines, and all of them stay while the tile is walked.

> **Then.** Write `by_tiles(n, t)`: the addresses, tile after tile along the rows of tiles, and inside each tile column after column. How many misses for 64 by 64, against the plain walk down the columns? Decide, then run.

```python start tiles.py on
def by_tiles(n, t):
    """The addresses of an n by n table, in tiles of t by t, each tile walked down its columns."""
    return []


for n in (16, 32, 64):
    down, tiled = misses(by_columns(n), 64), misses(by_tiles(n, 8), 64)
    print(f'{n:3} by {n:<3}  down columns: {down:5}   in tiles of 8: {tiled:5}')
```
```python tests
check('every address once', lambda: sorted(by_tiles(16, 8)), sorted(by_rows(16)))
check('the first tile first', lambda: by_tiles(16, 8)[:3], [0, 16 * 8, 2 * 16 * 8])
check('64 by 64 in tiles misses as along the rows', lambda: misses(by_tiles(64, 8), 64), misses(by_rows(64), 64))
check('a tile of 4', lambda: len(by_tiles(8, 4)), 64)
```
```done
512 misses, as few as along the rows, though every tile is walked down its columns. It is the tiling of Writing fast kernels, seen from the cache.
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


def by_tiles(n, t):
    return [(i * n + j) * 8
            for top in range(0, n, t) for left in range(0, n, t)
            for j in range(left, min(n, left + t)) for i in range(top, min(n, top + t))]
```

# On your own: what the slow walk costs
## Costs only
Nothing is given here.

Down its columns, the table of 64 by 64 missed eight times as often as along its rows. Is the loop eight times as slow?

- a hit costs 4 cycles, a miss 200, and each number read 1 cycle of work,
- a line is 64 bytes, and its slot is `line % slots`,
- a number takes 8 bytes, and row `i`, column `j` of an `n` by `n` table is at place `i · n + j`.

Write `cycles(addresses, slots)`: the cycles of a loop fetching these addresses in order, from an empty cache. And `slower(n, slots)`: the cycles of the walk down the columns, divided by those along the rows.

**In practice.** Two pieces of a program can each run quickly alone and slow one another down when run together. If their lines keep taking the same cache slots, each throws out what the other needs. These are called conflict misses.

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
Not 8 times but 6.8: a miss is not all that a fetch costs, and the work is the same both ways. And 40 by 40 costs the same both ways, though it does not fit the cache either. Down a column of 64 by 64, the lines fall on only 8 of the 64 slots and push each other out. Down a column of 40 by 40, each line has a slot of its own. Where addresses fall in the cache decides, so count before you say a walk is slow.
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

## A few numbers nobody reads
The walk down 64 by 64 was slow because its column's lines fell on 8 slots. Make each row a little longer than the table, with numbers nobody reads at its end, and the column's lines move apart.

> **Then.** Write `padded(n, pad, slots)`: the cycles of the walk down the columns of an `n` by `n` table kept in rows of `n + pad` numbers, divided by the cycles of the walk along the rows of the plain table. Which is better for 64 by 64: a pad of 1 or of 8? Decide, then run.

```python start padded.py on
def padded(n, pad, slots):
    """Cycles down the columns of rows padded to n + pad, by those along the plain rows."""
    return 0.0


for pad in (0, 1, 8):
    times = padded(64, pad, 64)
    print(f'64 by 64, rows padded by {pad}: {times:.2f} times the walk along the rows')
```
```python tests
check('no pad is as before', lambda: padded(64, 0, 64), slower(64, 64))
check('a pad of one', lambda: round(padded(64, 1, 64), 3), 1.247)
check('a pad of eight', lambda: padded(64, 8, 64), 1.0)
```
```done
A pad of 8, a whole line, makes the slow walk cost no more than the quick one: each line of a column falls on a slot of its own. That is an eighth more memory, for a loop more than six times as fast. The next parts of this course are not written yet.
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


def padded(n, pad, slots):
    width = n + pad
    rows = [(i * n + j) * 8 for i in range(n) for j in range(n)]
    columns = [(i * width + j) * 8 for j in range(n) for i in range(n)]
    return cycles(columns, slots) / cycles(rows, slots)
```
