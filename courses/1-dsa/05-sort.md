workspace: dsa | Data structures and algorithms
project: dsa5 | 5 · Sorting

# Put each in its place
## Cards in your hand
Sort as you sort cards in your hand. The cards on the left are in order. Take the next one, and move it left past every card that is larger. At the front it stops, with none before it. Python does not stop you there: `a[-1]` is the last one.

Each card may have to pass all the others: **O(n²)** at worst. But in a list that is nearly in order each passes only a few, and nothing is quicker. So the great sorts use this one for their last few things.

- Once your program below works, run it. Alt+Home, then Alt+. (Alt and a full stop), steps through its bars.

Step it: each card moves left past every larger one. On a list nearly in order, most cards stop at once.

```sim
// Insertion sort: the cards on the left are in order, and each new card moves left past every larger one. Compare a shuffled hand with one nearly in order.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'size', kind: 'number', default: 12, range: [3, 24, 1], says: 'How many cards' },
          { name: 'hand', kind: 'choice', default: 'shuffled', options: ['shuffled', 'nearly in order', 'the wrong way round'], says: 'How the cards begin' },
        ],
        measures: [{ name: 'swaps' }],
      },
      init(params, seed) {
        let list = Array.from({ length: params.size }, (_, at) => at + 1);
        let random = seed;
        if (params.hand === 'the wrong way round') list.reverse();
        const times = params.hand === 'shuffled' ? params.size * 3 : 2;
        for (let n = 0; n < times; n += 1) {
          const [one, next] = drawn(random);
          random = next;
          const at = Math.floor(one * (params.size - 1));
          if (params.hand === 'nearly in order') [list[at], list[at + 1]] = [list[at + 1], list[at]];
          else if (params.hand === 'shuffled') {
            const [two, after] = drawn(random);
            random = after;
            const other = Math.floor(two * params.size);
            [list[at], list[other]] = [list[other], list[at]];
          }
        }
        return { list, i: 1, at: 1, swaps: 0 };
      },
      step(state) {
        if (state.i >= state.list.length) return state;
        const list = [...state.list];
        if (state.at > 0 && list[state.at - 1] > list[state.at]) {
          [list[state.at - 1], list[state.at]] = [list[state.at], list[state.at - 1]];
          return { ...state, list, at: state.at - 1, swaps: state.swaps + 1 };
        }
        return { ...state, i: state.i + 1, at: state.i + 1 };
      },
      measures: (state) => ({ swaps: state.swaps }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const n = state.list.length;
        const wide = (view.width - 24) / n;
        state.list.forEach((value, at) => {
          const tall = ((view.height - 70) * value) / n;
          c.fillStyle = at === state.at && state.i < n ? view.look.accent : at < state.i ? view.look.inks[0] : view.look.faint;
          c.fillRect(12 + at * wide + 2, view.height - 40 - tall, wide - 4, tall);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(state.i >= n ? `Sorted in ${state.swaps} swaps` : `${state.i} in order on the left; ${state.swaps} swaps so far`, 12, view.height - 14);
      },
      says: (state) => `${state.swaps} swaps so far.`,
    },
  },
  { title: 'Cards in your hand', steps: 160, rate: 8, charts: ['swaps'] },
);
```

**In practice.** Real lists are often partly in order already, such as a sorted one with a few new things at the end. Python's own sort looks first for such stretches, called runs, and keeps them whole. A list in order costs it one pass.

> **Try it.** Finish `sort(a)`. It changes the list itself.

```python start insertion.py
def sort(a):
    for i in range(1, len(a)):
        at = i
        # while the one to the left is larger: swap them, and go left
        print('@bars list', a, at)


a = [7, 3, 9, 1, 8, 2, 6, 4]
sort(a)
print(a)
```
```python tests
def sorted_by(a):
    sort(a)
    return a
import random
random.seed(3)
check('eight numbers', lambda: sorted_by([7, 3, 9, 1, 8, 2, 6, 4]), [1, 2, 3, 4, 6, 7, 8, 9])
check('none', lambda: sorted_by([]), [])
check('some twice', lambda: sorted_by([2, 1, 2, 1]), [1, 1, 2, 2])
some = [random.randrange(100) for _ in range(40)]
check('forty numbers', lambda: sorted_by(list(some)), sorted(some))
check('only past larger ones: 2 and 2.0 are equal, and stay in the order they came', lambda: [str(one) for one in sorted_by([2, 1, 2.0])], ['1', '2', '2.0'])
```
```done
Equal cards never pass each other. Such a sort is called stable.
```
```python answer
def sort(a):
    for i in range(1, len(a)):
        at = i
        while at > 0 and a[at - 1] > a[at]:
            a[at - 1], a[at] = a[at], a[at - 1]
            at -= 1
```
```python answer the-picture-left-in
def sort(a):
    for i in range(1, len(a)):
        at = i
        while at > 0 and a[at - 1] > a[at]:
            a[at - 1], a[at] = a[at], a[at - 1]
            at -= 1
        print('@bars list', a, at)
```

## How many swaps?
Each swap puts one pair right that was the wrong way round, and nothing else. So the swaps of this sort are **the pairs out of order**, no more and no fewer.

That lets you say the cost before you sort. Count, for each number, how many larger ones stand before it.

- A list in order has none.
- A list the wrong way round has every pair out of order.

> **Then.** Write in `SWAPS` how many swaps each list takes, on paper. Then run it.

```python start swaps.py
LISTS = {
    '3 1 2': [3, 1, 2],
    '2 1 4 3 6 5': [2, 1, 4, 3, 6, 5],
    '1 to 10': list(range(1, 11)),
    '10 down to 1': list(range(10, 0, -1)),
}

SWAPS = {name: None for name in LISTS}

for name, a in LISTS.items():
    out = sum(1 for i in range(len(a)) for j in range(i + 1, len(a)) if a[i] > a[j])
    print(f'{name:14} you said {SWAPS[name]}, and it has {out} pairs out of order')
```
```python tests
def counted(a):
    a, swaps = list(a), 0
    for i in range(1, len(a)):
        at = i
        while at > 0 and a[at - 1] > a[at]:
            a[at - 1], a[at] = a[at], a[at - 1]
            at, swaps = at - 1, swaps + 1
    return swaps
for name, a in LISTS.items():
    check(name, lambda: SWAPS[name], counted(a))
```
```done
2, 3, 0 and 45. Nearly in order means few such pairs, and then this sort is nearly free.
```
```python answer
LISTS = {
    '3 1 2': [3, 1, 2],
    '2 1 4 3 6 5': [2, 1, 4, 3, 6, 5],
    '1 to 10': list(range(1, 11)),
    '10 down to 1': list(range(10, 0, -1)),
}

SWAPS = {'3 1 2': 2, '2 1 4 3 6 5': 3, '1 to 10': 0, '10 down to 1': 45}
```

## Shift instead of swap
A quicker way to write it: hold the card, **shift** the larger ones one place right, and put the card down in the gap. One write a step, where a swap was two.

This version sorts cards by their number, and it is not stable: two cards of the same number come out the other way round. One sign does it.

`sort_by` is handed a function, and calls it `key`: `key(card)` asks it for the card's number. Here it is `lambda card: card[0]`, which takes a card and gives back the first thing in it.

> **Then.** Mend `sort_by`, so that cards of one number keep the order they had.

```python start stable.py
def sort_by(cards, key):
    for i in range(1, len(cards)):
        card = cards[i]
        at = i
        while at > 0 and key(cards[at - 1]) >= key(card):
            cards[at] = cards[at - 1]
            at -= 1
        cards[at] = card


hand = [(3, 'hearts'), (1, 'spades'), (3, 'clubs'), (1, 'diamonds')]
sort_by(hand, lambda card: card[0])
print(hand)
```
```python tests
def after(cards):
    sort_by(cards, lambda card: card[0])
    return cards
check('in order of number', lambda: [n for n, _ in after([(3, 'h'), (1, 's'), (2, 'c')])], [1, 2, 3])
check('those of one number as they were', lambda: after([(3, 'h'), (1, 's'), (3, 'c'), (1, 'd')]), [(1, 's'), (1, 'd'), (3, 'h'), (3, 'c')])
check('all the same', lambda: after([(2, 'a'), (2, 'b'), (2, 'c')]), [(2, 'a'), (2, 'b'), (2, 'c')])
```
```done
`>`, not `>=`. Stable sorts let you sort by one thing, then by another, and keep the first order among equals: a table sorted by name, then by town.
```
```python answer
def sort_by(cards, key):
    for i in range(1, len(cards)):
        card = cards[i]
        at = i
        while at > 0 and key(cards[at - 1]) > key(card):
            cards[at] = cards[at - 1]
            at -= 1
        cards[at] = card
```

# Split, sort, merge
## Two piles made one
Two piles that are each in order are easily made one: look at both tops, and take the smaller. That is O(n).

So split the list in half, sort each half **in the same way**, and merge. A list of one is in order already.

It can be halved log n times, and each level merges n things: **O(n log n)**. For a million things that is 20 million steps, and not a million million.

```diagram
title: Merge sort on four numbers: split in half until one is left, then merge each two sorted halves into one
all[7 3 9 1]:::7 -- split --> left[7 3]:::7
all -- split --> right[9 1]:::7
left -- sort --> ls(3 7):::2
right -- sort --> rs(1 9):::2
ls -- merge --> done(1 3 7 9):::3
rs -- merge --> done
```

Steps, as the list grows. Press **Chart**, and see n log n stay near the floor while n² leaves it.

| n | n log n | n² |
|---:|---:|---:|
| 1,000 | 9,966 | 1,000,000 |
| 10,000 | 132,877 | 100,000,000 |
| 100,000 | 1,660,964 | 10,000,000,000 |
| 1,000,000 | 19,931,569 | 1,000,000,000,000 |

**In practice.** Many databases write new data into small sorted files, and never change a file once it is written. Now and then they merge several into one larger file, as this lesson merges piles. It is called compaction.

> **Try it.** Write `merge(a, b)`. Of two equal tops, take the one from `a` first. `sort` is there already, and uses it.

```python start merge.py
def merge(a, b):
    """Two sorted lists as one."""
    out = []
    i = j = 0
    # while both have something left: take the smaller. Then all that is left of either.
    return out


def sort(a):
    if len(a) < 2:
        return a
    half = len(a) // 2
    done = merge(sort(a[:half]), sort(a[half:]))
    print('@bars merged', done or [0])
    return done


print(sort([7, 3, 9, 1, 8, 2, 6, 4]))
```
```python tests
check('two piles', lambda: merge([1, 4, 6], [2, 3, 9]), [1, 2, 3, 4, 6, 9])
check('one is empty', lambda: merge([], [1, 2]), [1, 2])
check('some equal', lambda: merge([1, 2, 2], [2, 3]), [1, 2, 2, 2, 3])
check('of two equal tops, 2 and 2.0, the one from a comes first', lambda: [str(one) for one in merge([2], [2.0])], ['2', '2.0'])
check('one is longer', lambda: merge([5], [1, 2, 7, 8]), [1, 2, 5, 7, 8])
check('the whole sort', lambda: sort([7, 3, 9, 1, 8, 2, 6, 4]), [1, 2, 3, 4, 6, 7, 8, 9])
```
```done
Split, solve, join: divide and conquer. It also sorts what is too large for memory, pile by pile from the disk.
```
```python answer
def merge(a, b):
    out = []
    i = j = 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i])
            i += 1
        else:
            out.append(b[j])
            j += 1
    return out + a[i:] + b[j:]


def sort(a):
    if len(a) < 2:
        return a
    half = len(a) // 2
    return merge(sort(a[:half]), sort(a[half:]))
```
```python answer the-picture-left-in
def merge(a, b):
    out = []
    i = j = 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i])
            i += 1
        else:
            out.append(b[j])
            j += 1
    return out + a[i:] + b[j:]


def sort(a):
    if len(a) < 2:
        return a
    half = len(a) // 2
    done = merge(sort(a[:half]), sort(a[half:]))
    print('@bars merged', done or [0])
    return done
```

## Count the work by hand
Say where the n log n comes from, with numbers. Draw the halving of a list of 8 as a tree: 8, then two of 4, then four of 2, then eight of 1.

- How many merges are there in all?
- Each merge writes out what it joins. How many things are written in all, over every level?

Then do the same for 1,024 things, without drawing it.

> **Then.** Fill in `MERGES` and `WRITTEN`. Then run it to check.

```python start levels.py
MERGES = {8: None, 1024: None}
WRITTEN = {8: None, 1024: None}

for n in (8, 1024):
    print(n, 'things: you said', MERGES[n], 'merges, writing', WRITTEN[n])
```
```python tests
def counted(n):
    merges = written = 0
    def sort(a):
        nonlocal merges, written
        if len(a) < 2:
            return a
        left, right = sort(a[:len(a) // 2]), sort(a[len(a) // 2:])
        merges += 1
        written += len(left) + len(right)
        return sorted(left + right)
    sort(list(range(n)))
    return merges, written
check('merges for 8', lambda: MERGES[8], counted(8)[0])
check('written for 8', lambda: WRITTEN[8], counted(8)[1])
check('merges for 1,024', lambda: MERGES[1024], counted(1024)[0])
check('written for 1,024', lambda: WRITTEN[1024], counted(1024)[1])
```
```done
n - 1 merges, and n written on each of log n levels: 24 for 8, and 10,240 for 1,024.
```
```python answer
MERGES = {8: 7, 1024: 1023}
WRITTEN = {8: 24, 1024: 10240}
```

## Count what is out of order
How far from sorted is a list? Count its pairs out of order, as in the lesson before. Looking at every pair is O(n²).

The merge sees them for free. When it takes from the **right** pile, that one is smaller than everything still left in the left pile. Every one of those is a pair out of order.

So sort as before, and add up those counts on the way. Let a helper do it that gives back two things, the sorted list and its count. A half's count is then added to that of the whole.

> **Then.** Write `out_of_order(a)` in O(n log n). It must count 50,000 within three seconds.

```python start pairs.py
import random
import time


def out_of_order(a):
    """How many pairs i < j have a[i] > a[j]."""
    return 0


print(out_of_order([3, 1, 2]), out_of_order([2, 1, 4, 3, 6, 5]))
```
```python tests
check('3 1 2', lambda: out_of_order([3, 1, 2]), 2)
check('2 1 4 3 6 5', lambda: out_of_order([2, 1, 4, 3, 6, 5]), 3)
check('equal ones are in order', lambda: out_of_order([1, 1, 1]), 0)
check('none', lambda: out_of_order([]), 0)
r = random.Random(4)
some = [r.randrange(30) for _ in range(60)]
check('sixty with some the same', lambda: out_of_order(some), sum(1 for i in range(60) for j in range(i + 1, 60) if some[i] > some[j]))
def quick():
    began = time.perf_counter()
    found = out_of_order(list(range(50_000, 0, -1)))
    return found == 50_000 * 49_999 // 2 and time.perf_counter() - began < 3
check('50,000 the wrong way round within three seconds', quick)
```
```done
More than a thousand million pairs, counted without looking at one. Lists of what people liked are compared this way.
```
```python answer
import random
import time


def counted(a):
    if len(a) < 2:
        return a, 0
    left, l = counted(a[:len(a) // 2])
    right, r = counted(a[len(a) // 2:])
    out, i, j, n = [], 0, 0, l + r
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i])
            i += 1
        else:
            out.append(right[j])
            j += 1
            n += len(left) - i
    return out + left[i:] + right[j:], n


def out_of_order(a):
    return counted(list(a))[1]
```

# Quicksort
## Round a pivot
Choose one number, the **pivot**. Put everything smaller to its left and everything larger to its right. Now the pivot is where it belongs for good. Do the same with both sides.

It needs no second list, and walks through memory in order. That often makes it the quickest on real machines, though at its worst it is O(n²). The worst comes with a bad pivot: the smallest of a sorted list, say. So the pivot is taken at random.

Step it: the smaller ones gather left of the lit pivot, which then lands in its place, in green. Then try a list in order, with the last as pivot.

```sim
// Quicksort: each split puts the numbers smaller than the pivot before it and the rest after, and the pivot is then in its place for good. A bad pivot makes every split lopsided.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'size', kind: 'number', default: 16, range: [4, 32, 1], says: 'How many numbers' },
          { name: 'list', kind: 'choice', default: 'shuffled', options: ['shuffled', 'in order'], says: 'How the numbers begin' },
          { name: 'pivot', kind: 'choice', default: 'random', options: ['random', 'the last'], says: 'Which number each split goes round' },
        ],
        measures: [{ name: 'compared' }],
      },
      init(params, seed) {
        const list = Array.from({ length: params.size }, (_, at) => at + 1);
        let random = seed;
        if (params.list === 'shuffled') {
          for (let at = params.size - 1; at > 0; at -= 1) {
            const [one, next] = drawn(random);
            random = next;
            const other = Math.floor(one * (at + 1));
            [list[at], list[other]] = [list[other], list[at]];
          }
        }
        return { list, random, randomly: params.pivot === 'random', todo: [[0, params.size - 1]], low: -1, high: -1, i: 0, at: 0, placed: [], compared: 0 };
      },
      step(state) {
        const list = [...state.list];
        if (state.low < 0) {
          const todo = [...state.todo];
          while (todo.length) {
            const [low, high] = todo.pop();
            if (low > high) continue;
            if (low === high) return { ...state, todo, placed: [...state.placed, low] };
            let random = state.random;
            if (state.randomly) {
              const [one, next] = drawn(random);
              random = next;
              const chosen = low + Math.floor(one * (high - low + 1));
              [list[chosen], list[high]] = [list[high], list[chosen]];
            }
            return { ...state, list, random, todo, low, high, i: low, at: low };
          }
          return { ...state, todo };
        }
        if (state.i < state.high) {
          let at = state.at;
          if (list[state.i] < list[state.high]) ([list[state.i], list[at]] = [list[at], list[state.i]]), (at += 1);
          return { ...state, list, i: state.i + 1, at, compared: state.compared + 1 };
        }
        [list[state.at], list[state.high]] = [list[state.high], list[state.at]];
        return { ...state, list, todo: [...state.todo, [state.at + 1, state.high], [state.low, state.at - 1]], placed: [...state.placed, state.at], low: -1, high: -1 };
      },
      measures: (state) => ({ compared: state.compared }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const n = state.list.length;
        const wide = (view.width - 24) / n;
        state.list.forEach((value, at) => {
          const tall = ((view.height - 70) * value) / n;
          const inside = at >= state.low && at <= state.high;
          c.fillStyle = state.placed.includes(at) ? view.look.tints.green : inside && at === state.high ? view.look.accent : inside && at === state.i ? view.look.tints.orange : inside && at < state.at ? view.look.inks[2] : inside ? view.look.inks[0] : view.look.faint;
          c.fillRect(12 + at * wide + 1, view.height - 40 - tall, Math.max(1, wide - 2), tall);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = `${state.placed.length} of ${n} in their places,\nafter ${state.compared} comparisons`;
        // On a narrow phone it goes in two lines, clear of the bars.
        if (view.width < 332) said.split('\n').forEach((line, at) => c.fillText(line, 12, view.height - 26 + 17 * at));
        else c.fillText(said.replace('\n', ' '), 12, view.height - 14);
      },
      says: (state) => `${state.placed.length} placed, ${state.compared} comparisons.`,
    },
  },
  { title: 'Quicksort', steps: 300, rate: 10, charts: ['compared'] },
);
```

**In practice.** The sort that comes with C++ usually starts as a quicksort. If too many splits go badly, it changes to another method that is never worse than O(n log n). This mixture is called introsort.

> **Try it.** Write `split(a, low, high)`. The pivot is `a[high]`. `at` is where the next smaller one goes. At the end, put the pivot there, and give that place back.

```python start quick.py
import random


def split(a, low, high):
    pivot = a[high]
    at = low
    for i in range(low, high):
        pass                  # a smaller one is swapped to `at`, which moves on
    print('@bars list', a, at)
    return at


def sort(a, low=0, high=None):
    high = len(a) - 1 if high is None else high
    if low < high:
        chosen = random.randint(low, high)
        a[chosen], a[high] = a[high], a[chosen]
        at = split(a, low, high)
        sort(a, low, at - 1)
        sort(a, at + 1, high)


a = [7, 3, 9, 1, 8, 2, 6, 4]
sort(a)
print(a)
```
```python tests
def parted():
    a = [7, 3, 9, 1, 8, 2, 6, 5]
    at = split(a, 0, 7)
    return at, a[at], sorted(a[:at]), sorted(a[at + 1:])
check('split at 5', parted, (3, 5, [1, 2, 3], [6, 7, 8, 9]))
def whole(a):
    sort(a)
    return a
random.seed(5)
some = [random.randrange(50) for _ in range(200)]
check('200 numbers', lambda: whole(list(some)) == sorted(some))
check('one', lambda: whole([1]), [1])
```
```done
Hoare thought of it in 1959, at 25, to sort words for a translator.
```
```python answer
import random


def split(a, low, high):
    pivot = a[high]
    at = low
    for i in range(low, high):
        if a[i] < pivot:
            a[i], a[at] = a[at], a[i]
            at += 1
    a[at], a[high] = a[high], a[at]
    return at


def sort(a, low=0, high=None):
    high = len(a) - 1 if high is None else high
    if low < high:
        chosen = random.randint(low, high)
        a[chosen], a[high] = a[high], a[chosen]
        at = split(a, low, high)
        sort(a, low, at - 1)
        sort(a, at + 1, high)
```
```python answer the-picture-left-in
import random


def split(a, low, high):
    pivot = a[high]
    at = low
    for i in range(low, high):
        if a[i] < pivot:
            a[i], a[at] = a[at], a[i]
            at += 1
    a[at], a[high] = a[high], a[at]
    print('@bars list', a, at)
    return at


def sort(a, low=0, high=None):
    high = len(a) - 1 if high is None else high
    if low < high:
        chosen = random.randint(low, high)
        a[chosen], a[high] = a[high], a[chosen]
        at = split(a, low, high)
        sort(a, low, at - 1)
        sort(a, at + 1, high)
```

## How bad is the worst?
Take away the random pivot, and always use the last number. Now sort 1,000 numbers that are **in order already**.

Each split compares every number but the pivot with the pivot. The pivot is the largest, so everything lands on one side, and the next split is just one smaller.

> **Then.** Work out on paper how many comparisons that is for 1,000 and for 2,000, and write them in `COMPARED`. Then run it to see a random pivot beside it.

```python start worst.py
import random


def compared(a, pick):
    """How many comparisons quicksort makes, with a pivot chosen by pick."""
    count, todo = 0, [a]
    while todo:
        part = todo.pop()
        if len(part) < 2:
            continue
        pivot = pick(part)
        count += len(part) - 1
        todo.append([x for x in part if x < pivot])
        todo.append([x for x in part if x > pivot])
    return count


COMPARED = {1000: None, 2000: None}

for n in (1000, 2000):
    last = compared(list(range(n)), lambda part: part[-1])
    chance = compared(list(range(n)), random.choice)
    print(n, 'in order: you said', COMPARED[n])
    print('   the last as pivot', last, ', and a random pivot', chance)
```
```python tests
check('1,000 in order', lambda: COMPARED[1000], compared(list(range(1000)), lambda part: part[-1]))
check('2,000 in order', lambda: COMPARED[2000], compared(list(range(2000)), lambda part: part[-1]))
```
```done
999 + 998 + … + 1 is 499,500, and four times as many for twice the numbers. A random pivot takes about 11,000: lists in order are common, so never trust the last.
```
```python answer
def compared(a, pick):
    count, todo = 0, [a]
    while todo:
        part = todo.pop()
        if len(part) < 2:
            continue
        pivot = pick(part)
        count += len(part) - 1
        todo.append([x for x in part if x < pivot])
        todo.append([x for x in part if x > pivot])
    return count


COMPARED = {1000: 499_500, 2000: 1_999_000}
```

## When many are the same
A random pivot does not save you from one thing: **many equal numbers**. If all 3,000 are the same, `split` puts every one on one side. Each split is one smaller, and Python gives up a thousand calls deep.

So split three ways: those smaller than the pivot, those equal, and those larger. The equal ones are done, and neither side holds them.

Keep three fingers. Before `lt` (less than) is smaller. From `lt` up to just before `i` is equal. After `gt` (greater than) is larger. From `i` to `gt`, both of them too, is not looked at yet.

So a number swapped in from `gt` is new: look at it before `i` moves on.

> **Then.** Write `split3(a, low, high)`. It gives back the places of the first and the last equal one.

```python start three_ways.py
import random


def split3(a, low, high):
    """Smaller than a[high] first, then equal, then larger."""
    pivot = a[high]
    lt, i, gt = low, low, high
    return lt, gt


def sort(a, low=0, high=None):
    high = len(a) - 1 if high is None else high
    if low < high:
        chosen = random.randint(low, high)
        a[chosen], a[high] = a[high], a[chosen]
        lt, gt = split3(a, low, high)
        sort(a, low, lt - 1)
        sort(a, gt + 1, high)


a = [5, 1, 5, 9, 5, 2, 5]
print(split3(a, 0, 6), a)
```
```python tests
def parted():
    a = [5, 1, 5, 9, 5, 2, 5]
    lt, gt = split3(a, 0, 6)
    return lt, gt, sorted(a[:lt]), a[lt:gt + 1], a[gt + 1:]
check('split round 5', parted, (2, 5, [1, 2], [5, 5, 5, 5], [9]))
def same():
    a = [7] * 3000
    sort(a)
    return a == [7] * 3000
check('3,000 the same', same)
def mixed():
    r = random.Random(8)
    a = [r.randrange(5) for _ in range(3000)]
    want = sorted(a)
    sort(a)
    return a == want
check('3,000 of five numbers', mixed)
```
```done
With all of them equal there is one split, and nothing left on either side. Every good library sort handles equal numbers in some such way.
```
```python answer
import random


def split3(a, low, high):
    pivot = a[high]
    lt, i, gt = low, low, high
    while i <= gt:
        if a[i] < pivot:
            a[i], a[lt] = a[lt], a[i]
            lt, i = lt + 1, i + 1
        elif a[i] > pivot:
            a[i], a[gt] = a[gt], a[i]
            gt -= 1
        else:
            i += 1
    return lt, gt


def sort(a, low=0, high=None):
    high = len(a) - 1 if high is None else high
    if low < high:
        chosen = random.randint(low, high)
        a[chosen], a[high] = a[high], a[chosen]
        lt, gt = split3(a, low, high)
        sort(a, low, lt - 1)
        sort(a, gt + 1, high)
```

# Sort without comparing
## Counting instead
By comparing two at a time, nothing sorts faster than O(n log n). That is proved. So **do not compare**.

If the numbers are small, such as ages, count how often each is there. Then write them out: so many zeros, so many ones. That is O(n).

Run the example: the ages of a class, sorted by counting.

```python example counting.py
ages = [7, 9, 7, 8, 10, 9, 7, 8, 9, 7]
count = [0] * 11
for age in ages:
    count[age] += 1
print('@bars counts', count)

out = []
for age, many in enumerate(count):
    out += [age] * many
print(out)
```

## Digit by digit
Large numbers are sorted digit by digit: by the last, then the one before, up to the first. Each round must leave equal digits in the order they had. It is a **radix sort**, and it is how graphics cards sort.

One round, by the last digit: each number goes into the box of its digit, and the boxes are read out in order, each as it was filled.

```diagram
across
title: One round of the radix sort: each number goes to the box of its last digit, in the order it came
n170[170] --> b0(box 0):::0
n90[90] --> b0
n802[802] --> b2(box 2):::1
n2[2] --> b2
n24[24] --> b4(box 4):::2
n45[45] --> b5(box 5):::3
n75[75] --> b5
n66[66] --> b6(box 6):::4
```

**In practice.** Punched cards were sorted this way before there were electronic computers. A card sorter dropped each card into a box by the hole in one column. Then the pile went through again for the next column, beginning with the last.

> **Try it.** Write `by_digit(a, place)`: the numbers in order of one digit (`n // place % 10`), those with equal digits as they were.

```python start radix.py
def by_digit(a, place):
    boxes = [[] for _ in range(10)]
    # each number into the box of its digit, then the boxes one after another
    return a


def sort(a):
    place = 1
    while a and place <= max(a):
        a = by_digit(a, place)
        print('@bars list', a)
        place *= 10
    return a


print(sort([170, 45, 75, 90, 802, 24, 2, 66]))
```
```python tests
check('by the ones', lambda: by_digit([31, 12, 11, 2], 1), [31, 11, 12, 2])
check('by the tens', lambda: by_digit([31, 11, 12, 2], 10), [2, 11, 12, 31])
check('eight numbers', lambda: sort([170, 45, 75, 90, 802, 24, 2, 66]), [2, 24, 45, 66, 75, 90, 170, 802])
check('none', lambda: sort([]), [])
```
```done
Sorting by the last digit first feels wrong, and works only because each round is stable.
```
```python answer
def by_digit(a, place):
    boxes = [[] for _ in range(10)]
    for one in a:
        boxes[one // place % 10].append(one)
    return [one for box in boxes for one in box]


def sort(a):
    place = 1
    while a and place <= max(a):
        a = by_digit(a, place)
        place *= 10
    return a
```
```python answer the-picture-left-in
def by_digit(a, place):
    boxes = [[] for _ in range(10)]
    for one in a:
        boxes[one // place % 10].append(one)
    return [one for box in boxes for one in box]


def sort(a):
    place = 1
    while a and place <= max(a):
        a = by_digit(a, place)
        print('@bars list', a)
        place *= 10
    return a
```

## Count, then place
For small numbers, such as ages, the counting sort from the lesson's start is enough. But people are not numbers: each has a name too, and must come out whole, in a stable order.

Count each age. Then the **prefix sums** of the counts say where each age begins in the answer: the ones of age 0 first, then those of 1, and so on. Walk the people in order, and put each at its age's next free place.

> **Then.** Write `by_age(people)` with counts and places alone, without `sorted`.

```python start ages.py
def by_age(people):
    """People as (name, age), ages from 0 to 120, in order of age; those of one age as they came."""
    count = [0] * 121
    for name, age in people:
        count[age] += 1
    out = [None] * len(people)
    return out


print(by_age([('ann', 34), ('bo', 7), ('cy', 34), ('di', 3), ('ed', 7)]))
```
```python tests
def sorted(*_, **__):
    raise RuntimeError('this one is to do without sorted')
check('five people', lambda: by_age([('ann', 34), ('bo', 7), ('cy', 34), ('di', 3), ('ed', 7)]), [('di', 3), ('bo', 7), ('ed', 7), ('ann', 34), ('cy', 34)])
check('the oldest and the youngest', lambda: by_age([('a', 120), ('b', 0)]), [('b', 0), ('a', 120)])
check('nobody', lambda: by_age([]), [])
```
```done
Counts, prefix sums, places: three passes and no comparing. Each round of the radix sort can be done this way too.
```
```python answer
def by_age(people):
    count = [0] * 121
    for name, age in people:
        count[age] += 1
    begins, total = [0] * 121, 0
    for age in range(121):
        begins[age], total = total, total + count[age]
    out = [None] * len(people)
    for one in people:
        out[begins[one[1]]] = one
        begins[one[1]] += 1
    return out
```

## The first digit first?
It feels as if the first digit should come first. Try it on paper, and see what goes wrong.

Take the same eight numbers. Sort them by the hundreds, then by the tens, then by the ones, each round stable as before.

- After the last round, which digit decides the order most?
- Among those with the same last digit, what decides?

> **Then.** Write in `TOP_FIRST` the list as it is after the last round, and only that one. Then run it to see each round.

```python start top_first.py
NUMBERS = [170, 45, 75, 90, 802, 24, 2, 66]

TOP_FIRST = None

a = NUMBERS
for place in (100, 10, 1):
    a = sorted(a, key=lambda n: n // place % 10)
    print('by the', place, a)
```
```python tests
def went():
    a = NUMBERS
    for place in (100, 10, 1):
        a = sorted(a, key=lambda n: n // place % 10)
    return a
check('as it comes out', lambda: TOP_FIRST, went())
```
```done
The last round decides most, so it must be the digit that matters most. That is why the radix sort ends with the first digit.
```
```python answer
NUMBERS = [170, 45, 75, 90, 802, 24, 2, 66]

TOP_FIRST = [170, 90, 2, 802, 24, 45, 75, 66]
```

# Only the third largest
## Throw half away
You want the third largest of a million numbers. Sorting them all is work nobody asked for.

Split round a pivot, as quicksort does. Now you know how many are larger. So you know on which side the one you want must be, and **throw the other side away**.

If each split halves what is left, that is n + n/2 + n/4 and so on, which comes to 2n: **O(n)**. A random pivot averages 2n near an end, over 3n in the middle.

What is left to look at after each halving of a million, and how many were looked at in all. Press **Chart**: the total levels off at two million.

| Split | Still in play | Looked at in all |
|---:|---:|---:|
| 1 | 1,000,000 | 1,000,000 |
| 2 | 500,000 | 1,500,000 |
| 3 | 250,000 | 1,750,000 |
| 4 | 125,000 | 1,875,000 |
| 5 | 62,500 | 1,937,500 |
| 6 | 31,250 | 1,968,750 |
| 8 | 7,812 | 1,992,187 |
| 10 | 1,953 | 1,998,046 |

**In practice.** A median filter takes specks out of a photo. Each point gets the middle value of those around it, so one wild point is simply outvoted. At each point only the middle one is needed, not the whole order.

> **Try it.** Write `largest(a, k)`: the k-th largest, with k = 1 for the largest of all. Build lists of the larger, the equal and the smaller ones.

```python start select.py
import random


def largest(a, k):
    pivot = random.choice(a)
    larger = [one for one in a if one > pivot]
    equal = [one for one in a if one == pivot]
    # is it among the larger ones, the equal ones, or the rest?
    return pivot


print(largest([3, 2, 1, 5, 6, 4], 2))
```
```python tests
random.seed(2)
check('the second of six', lambda: [largest([3, 2, 1, 5, 6, 4], 2) for _ in range(20)], [5] * 20)
check('with some twice', lambda: [largest([3, 2, 3, 1, 2, 4, 5, 5, 6], 4) for _ in range(20)], [4] * 20)
check('the third of four, three of them equal', lambda: [largest([5, 1, 5, 5], 3) for _ in range(20)], [5] * 20)
some = [random.randrange(10 ** 6) for _ in range(5000)]
check('the 100th of 5000', lambda: largest(some, 100), sorted(some)[-100])
check('the only one', lambda: largest([7], 1), 7)
```
```done
The middle of a list, the median, is found this way too.
```
```python answer
import random


def largest(a, k):
    pivot = random.choice(a)
    larger = [one for one in a if one > pivot]
    equal = [one for one in a if one == pivot]
    if k <= len(larger):
        return largest(larger, k)
    if k <= len(larger) + len(equal):
        return pivot
    return largest([one for one in a if one < pivot], k - len(larger) - len(equal))
```

## Within the list itself
`largest` makes three new lists at every step. For a million numbers that is a lot of room, for an answer of one number.

Use `split` from quicksort instead. After it, the pivot stands where it would stand in the sorted list. The k-th largest of n belongs at place n - k. If the pivot is there, it is the answer. If not, go on with the one side that holds that place, and only that side.

> **Then.** Write `largest(a, k)` that moves things within `a`, and makes no new lists. The check watches the memory.

```python start in_place.py
import random
import tracemalloc


def split(a, low, high):
    pivot = a[high]
    at = low
    for i in range(low, high):
        if a[i] < pivot:
            a[i], a[at] = a[at], a[i]
            at += 1
    a[at], a[high] = a[high], a[at]
    return at


def largest(a, k):
    """The k-th largest, moving things within a."""
    return max(a)


print(largest([3, 2, 1, 5, 6, 4], 2))
```
```python tests
check('the second of six', lambda: largest([3, 2, 1, 5, 6, 4], 2), 5)
check('with some twice', lambda: largest([3, 2, 3, 1, 2, 4, 5, 5, 6], 4), 4)
check('the smallest', lambda: largest([3, 2, 1, 5, 6, 4], 6), 1)
def room():
    r = random.Random(1)
    a = [r.randrange(10 ** 6) for _ in range(100_000)]
    want = sorted(a)[-500]
    tracemalloc.start()
    found = largest(a, 500)
    most = tracemalloc.get_traced_memory()[1]
    tracemalloc.stop()
    return found == want and most < 10_000
check('the 500th of 100,000, in O(1) room', room)
```
```done
The same O(n) on the whole, and now no room at all. The list is left in a new order, which is the price.
```
```python answer
import random
import tracemalloc


def split(a, low, high):
    pivot = a[high]
    at = low
    for i in range(low, high):
        if a[i] < pivot:
            a[i], a[at] = a[at], a[i]
            at += 1
    a[at], a[high] = a[high], a[at]
    return at


def largest(a, k):
    want = len(a) - k
    low, high = 0, len(a) - 1
    while True:
        chosen = random.randint(low, high)
        a[chosen], a[high] = a[high], a[chosen]
        at = split(a, low, high)
        if at == want:
            return a[at]
        if at < want:
            low = at + 1
        else:
            high = at - 1
```

## Halfway along
The **median** is the middle number: as many above it as below. Half the people earn less than the median wage, and half more. One very rich person moves the average a lot, and the median not at all.

For an odd count it is one number. For an even count there are two middles, and the median is halfway between them.

> **Then.** Write `median(a)` with your `largest`. Which k is the middle, counted from the top?

```python start median.py on
def median(a):
    return 0


print(median([3, 1, 2]), median([4, 1, 3, 2]))
```
```python tests
check('three', lambda: median([3, 1, 2]), 2)
check('four', lambda: median([4, 1, 3, 2]), 2.5)
check('one', lambda: median([7]), 7)
check('one very rich', lambda: median([20, 30, 25, 10 ** 9, 22]), 25)
check('with some twice', lambda: median([5, 5, 1, 9]), 5)
```
```done
The median of a million in O(n). Sorting to find it would be n log n, for one number.
```
```python answer
import random


def split(a, low, high):
    pivot = a[high]
    at = low
    for i in range(low, high):
        if a[i] < pivot:
            a[i], a[at] = a[at], a[i]
            at += 1
    a[at], a[high] = a[high], a[at]
    return at


def largest(a, k):
    want = len(a) - k
    low, high = 0, len(a) - 1
    while True:
        chosen = random.randint(low, high)
        a[chosen], a[high] = a[high], a[chosen]
        at = split(a, low, high)
        if at == want:
            return a[at]
        if at < want:
            low = at + 1
        else:
            high = at - 1


def median(a):
    n = len(a)
    if n % 2:
        return largest(a, n // 2 + 1)
    return (largest(a, n // 2) + largest(a, n // 2 + 1)) / 2
```

# First in order, then easy
## Meetings that overlap
Once things are in order, hard questions turn into one walk.

Here are meetings, each with a beginning and an end. Which times are taken in all? Overlapping meetings are to be joined.

Sorted by when they begin, a meeting can only touch **the last one you have**. It overlaps, and makes that one longer. Or it does not, and stands by itself.

![Six meetings on a line of time, sorted by when they begin, and the three stretches they join into](figures/meetings.svg)

**In practice.** Machines read DNA in many short pieces that overlap. Which stretches were read at all? The merge command of the tool bedtools joins the pieces to answer that, and it wants them sorted by where they begin.

> **Try it.** Write `joined(meetings)`. Meetings that only touch, such as (1, 3) and (3, 5), are joined too.

```python start intervals.py
def joined(meetings):
    out = []
    for begin, end in sorted(meetings):
        # does it overlap the last one in out?
        out.append([begin, end])
    return out


print(joined([(9, 11), (13, 14), (10, 12), (14, 15)]))
```
```python tests
check('four meetings', lambda: [tuple(one) for one in joined([(9, 11), (13, 14), (10, 12), (14, 15)])], [(9, 12), (13, 15)])
check('one within another', lambda: [tuple(one) for one in joined([(1, 10), (2, 3), (4, 5)])], [(1, 10)])
check('far apart', lambda: [tuple(one) for one in joined([(5, 6), (1, 2)])], [(1, 2), (5, 6)])
check('none', lambda: joined([]), [])
```
```done
When you are stuck, ask: would it be easier if it were sorted?
```
```python answer
def joined(meetings):
    out = []
    for begin, end in sorted(meetings):
        if out and begin <= out[-1][1]:
            out[-1][1] = max(out[-1][1], end)
        else:
            out.append([begin, end])
    return out
```

## The time that is left
Once the meetings are joined, the free time is what lies **between** them. Walk along the joined ones and keep where the last one ended.

The day has a beginning and an end of its own. A meeting may start before the day does, or end after it.

> **Then.** Write `free(meetings, begin, end)`: the free stretches of the day, in order.

```python start free.py on
def free(meetings, begin, end):
    return []


print(free([(9, 11), (13, 14), (10, 12), (14, 15)], 9, 17))
```
```python tests
def free_as_pairs(*asked):
    return [tuple(one) for one in free(*asked)]
check('a working day', lambda: free_as_pairs([(9, 11), (13, 14), (10, 12), (14, 15)], 9, 17), [(12, 13), (15, 17)])
check('nothing planned', lambda: free_as_pairs([], 9, 17), [(9, 17)])
check('meetings over the edges', lambda: free_as_pairs([(8, 10), (16, 18)], 9, 17), [(10, 16)])
check('no time at all', lambda: free_as_pairs([(9, 13), (12, 17)], 9, 17), [])
check('one after the day', lambda: free_as_pairs([(9, 10), (18, 19)], 9, 17), [(10, 17)])
check('one over before the day', lambda: free_as_pairs([(6, 7), (10, 11)], 9, 17), [(9, 10), (11, 17)])
```
```done
Sorted, joined, and then the gaps fall out of one walk.
```
```python answer
def joined(meetings):
    out = []
    for begin, end in sorted(meetings):
        if out and begin <= out[-1][1]:
            out[-1][1] = max(out[-1][1], end)
        else:
            out.append([begin, end])
    return out


def free(meetings, begin, end):
    gaps, now = [], begin
    for b, e in joined(meetings):
        if min(b, end) > now:
            gaps.append((now, min(b, end)))
        now = max(now, e)
    if now < end:
        gaps.append((now, end))
    return gaps
```
```python answer lists
def joined(meetings):
    out = []
    for begin, end in sorted(meetings):
        if out and begin <= out[-1][1]:
            out[-1][1] = max(out[-1][1], end)
        else:
            out.append([begin, end])
    return out


def free(meetings, begin, end):
    edges = joined(list(meetings) + [(begin, begin), (end, end)])
    gaps = [[one[1], two[0]] for one, two in zip(edges, edges[1:])]
    return [gap for gap in gaps if begin <= gap[0] and gap[1] <= end]
```

## When are both free?
Two people send their free time, each a list in order with no overlaps. When are **both** free?

Two fingers, one in each list. Where two stretches meet, the overlap runs from the later beginning to the earlier end. Then move on the finger whose stretch ends first: it can meet nothing more.

- Stretches that only touch, as (1, 3) and (3, 5), give no time at all.

> **Then.** Write `both(a, b)`. It must answer for two lists of 100,000 within a second and a half.

```python start both.py
import time


def both(a, b):
    """The stretches in both a and b."""
    return []


print(both([(1, 3), (5, 9)], [(2, 6), (8, 10)]))
```
```python tests
def both_as_pairs(a, b):
    return [tuple(one) for one in both(a, b)]
check('two and two', lambda: both_as_pairs([(1, 3), (5, 9)], [(2, 6), (8, 10)]), [(2, 3), (5, 6), (8, 9)])
check('only touching', lambda: both_as_pairs([(1, 3)], [(3, 5)]), [])
check('one within the other', lambda: both_as_pairs([(0, 10)], [(2, 3), (4, 5)]), [(2, 3), (4, 5)])
check('one is empty', lambda: both_as_pairs([], [(1, 2)]), [])
def quick():
    a = [(i * 4, i * 4 + 2) for i in range(100_000)]
    b = [(i * 4 + 1, i * 4 + 3) for i in range(100_000)]
    began = time.perf_counter()
    found = both(a, b)
    took = time.perf_counter() - began
    return len(found) == 100_000 and tuple(found[-1]) == (399_997, 399_998) and took < 1.5
check('100,000 each within a second and a half', quick)
```
```done
One pass through each list: O(n + m). Calendars find a time for everyone this way, one person after another.
```
```python answer
import time


def both(a, b):
    out, i, j = [], 0, 0
    while i < len(a) and j < len(b):
        low = max(a[i][0], b[j][0])
        high = min(a[i][1], b[j][1])
        if low < high:
            out.append((low, high))
        if a[i][1] < b[j][1]:
            i += 1
        else:
            j += 1
    return out
```
```python answer lists
import time


def both(a, b):
    out, i, j = [], 0, 0
    while i < len(a) and j < len(b):
        low = max(a[i][0], b[j][0])
        high = min(a[i][1], b[j][1])
        if low < high:
            out.append([low, high])
        if a[i][1] <= b[j][1]:
            i += 1
        else:
            j += 1
    return out
```

## What this part gave you
- Insertion sort is quick on what is nearly sorted, and stable.
- Merge sort is n log n always, and its merge counts what is out of order.
- Quicksort is often the quickest on real machines, with a random pivot and a split three ways.
- Without comparing, counts and digits sort in O(n).
- Selection finds one place without sorting the rest.
- Once sorted, meetings join, and free time falls out of one walk.

Python's `sorted` is merge sort and insertion sort together, stable, and very good. Write your own to learn.
