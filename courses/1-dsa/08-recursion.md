workspace: dsa | Data structures and algorithms
project: dsa8 | 8 · Trying everything

# A function that calls itself
## A smaller one of the same kind
A problem is often made of a **smaller one of the same kind**. Then a function may call itself. Two things make it safe:

1. a case so small that the answer is plain,
2. each call is for something smaller.

Run the example. Each call of `total` says what it was given and what it gives back, indented by how deep it is.

```python example calls.py
def total(numbers, deep=0):
    print('  ' * deep + f'total({numbers})')
    if not numbers:
        return 0
    answer = numbers[0] + total(numbers[1:], deep + 1)
    print('  ' * deep + f'gives back {answer}')
    return answer


total([3, 1, 4])
```

## The Towers of Hanoi
In the Towers of Hanoi a pile of n discs goes from one of three pins to another, one disc at a time, never a larger on a smaller. It sounds hard. But: move n - 1 out of the way, move the largest, move the n - 1 on top of it.

Step it: a disc at a time, never a larger on a smaller. Watch the smallest disc move every other time, and the count double with each disc more.

```sim
// The Towers of Hanoi: move the pile from the left pin to the right one, a disc at a time, never a larger on a smaller. Each disc more doubles the moves, less one.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'discs', kind: 'number', default: 4, range: [1, 7, 1], says: 'How many discs the pile has' }],
        measures: [{ name: 'moves' }],
      },
      init(params) {
        const plan = [];
        const hanoi = (n, from, to, other) => {
          if (n === 0) return;
          hanoi(n - 1, from, other, to);
          plan.push([from, to]);
          hanoi(n - 1, other, to, from);
        };
        hanoi(params.discs, 0, 2, 1);
        return { pins: [Array.from({ length: params.discs }, (_, at) => params.discs - at), [], []], plan, moves: 0, discs: params.discs };
      },
      step(state) {
        if (state.moves >= state.plan.length) return state;
        const [from, to] = state.plan[state.moves];
        const pins = state.pins.map((pin) => [...pin]);
        pins[to].push(pins[from].pop());
        return { ...state, pins, moves: state.moves + 1 };
      },
      measures: (state) => ({ moves: state.moves }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const floor = view.height - 50;
        const tall = Math.min(24, (floor - 30) / (state.discs + 1));
        state.pins.forEach((pin, at) => {
          const x = ((at + 0.5) * view.width) / 3;
          c.fillStyle = view.look.dim;
          c.fillRect(x - 3, floor - (state.discs + 1) * tall, 6, (state.discs + 1) * tall);
          pin.forEach((disc, level) => {
            const wide = 30 + (disc * (view.width / 3 - 50)) / state.discs;
            c.fillStyle = view.look.inks[(disc - 1) % view.look.inks.length];
            c.fillRect(x - wide / 2, floor - (level + 1) * tall, wide, tall - 3);
          });
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`${state.moves} of ${state.plan.length} moves`, 12, view.height - 16);
      },
      says: (state) => `${state.moves} of ${state.plan.length} moves made.`,
    },
  },
  { title: 'The Towers of Hanoi', steps: 127, rate: 4, charts: ['moves'] },
);
```

**In practice.** The order of these moves has a use in keeping backups, called the Tower of Hanoi rotation. Each backup tape stands for one disc, and is written over when that disc would move. So a few tapes hold both new and old copies.

> **Try it.** Write it. `moves` gets a pair for every move. How many are there for 10 discs?

```python start hanoi.py
def hanoi(n, start, goal, other, moves):
    if n == 0:
        return
    # n - 1 out of the way, the largest across, and n - 1 on top of it


moves = []
hanoi(3, 'A', 'C', 'B', moves)
print(len(moves), moves)
```
```python tests
def done(n):
    m = []
    hanoi(n, 'A', 'C', 'B', m)
    pins = {'A': list(range(n, 0, -1)), 'B': [], 'C': []}
    for a, b in m:
        disc = pins[a].pop()
        if pins[b] and pins[b][-1] < disc:
            return 'a larger disc on a smaller one'
        pins[b].append(disc)
    return len(m), len(pins['C'])
check('one disc', lambda: done(1), (1, 1))
check('three', lambda: done(3), (7, 3))
check('ten', lambda: done(10), (1023, 10))
```
```done
Each disc doubles the work: 2ⁿ - 1 moves. With 64 discs, half a trillion years at a move a second.
```
```python answer
def hanoi(n, start, goal, other, moves):
    if n == 0:
        return
    hanoi(n - 1, start, other, goal, moves)
    moves.append((start, goal))
    hanoi(n - 1, other, goal, start, moves)
```

## Follow the calls
Recursion is easier to trust once you have followed it by hand, once. Take `hanoi(2, 'A', 'C', 'B', moves)`.

Write each call on its own line, indented under the one that made it, with its number of discs and its three pins. Note each move where it happens.

- `hanoi(0, …)` is a call too, and it does nothing.
- How many calls are there for 3 discs, counting those?

> **Then.** Write the moves for 2 discs in `MOVES`, each as a pair: from B to A is `('B', 'A')`. Write the number of calls for 3 in `CALLS`. Then run it.

```python start by_hand.py
MOVES = []
CALLS = None

print('for 2 discs you said', MOVES)
print('for 3 discs you said', CALLS, 'calls')
```
```python tests
def counted(n):
    moves, calls = [], 0
    def hanoi(n, start, goal, other):
        nonlocal calls
        calls += 1
        if n == 0:
            return
        hanoi(n - 1, start, other, goal)
        moves.append((start, goal))
        hanoi(n - 1, other, goal, start)
    hanoi(n, 'A', 'C', 'B')
    return moves, calls
check('the moves for 2', lambda: [tuple(one) for one in MOVES] == counted(2)[0])
check('the calls for 3', lambda: CALLS == counted(3)[1])
```
```done
A to B, A to C, B to C; and 15 calls, of which 8 do nothing. Each call makes two more, so the calls double with each disc, as the moves do.
```
```python answer
MOVES = [('A', 'B'), ('A', 'C'), ('B', 'C')]
CALLS = 15
```
```python answer as-lists
MOVES = [['A', 'B'], ['A', 'C'], ['B', 'C']]
CALLS = 15
```
```python answer as-words
MOVES = ['AB', 'AC', 'BC']
CALLS = 15
```

## Halve the problem
Recursion does not always double the work. It can also **halve** it.

x to the 1,000 is a thousand multiplications, one at a time. But x to the 1,000 is x to the 500, squared: one multiplication more. And x to the 500 is x to the 250, squared. An odd power needs one x more.

`power` gives back the answer and how many multiplications it made.

> **Then.** Make `power` call itself on half of n. The check allows 20 multiplications for 3 to the 1,000.

```python start power.py
def power(x, n):
    """x to the n, and how many multiplications it took."""
    value, times = 1, 0
    for _ in range(n):
        value, times = value * x, times + 1
    return value, times


print(power(2, 10), power(3, 1000)[1], 'multiplications for 3 to the 1,000')
```
```python tests
check('2 to the 10', lambda: power(2, 10)[0], 1024)
check('in at most 8', lambda: power(2, 10)[1] <= 8, True)
check('3 to the 1,000', lambda: power(3, 1000)[0], 3 ** 1000)
check('in at most 20', lambda: power(3, 1000)[1] <= 20, True)
check('to the 0 and the 1', lambda: (power(5, 0)[0], power(7, 1)[0]), (1, 7))
class Number(int):
    made = 0
    def __mul__(self, other):
        Number.made += 1
        return Number(int(self) * int(other))
    __rmul__ = __mul__
    def __pow__(self, n):
        Number.made += max(0, n - 1)
        return Number(int(self) ** n)
def made():
    Number.made = 0
    power(Number(3), 1000)
    return Number.made
check('at most 20 are really made, counted from outside', lambda: made() <= 20)
check('it counts them all: one multiplication can at most double the power, so 1,000 takes 10 or more', lambda: power(3, 1000)[1] >= 10)
```
```done
About 16 instead of 1,000: O(log n). Many secure connections begin with powers of numbers hundreds of digits long, worked out just so.
```
```python answer
def power(x, n):
    if n == 0:
        return 1, 0
    half, times = power(x, n // 2)
    value, times = half * half, times + 1
    if n % 2:
        value, times = value * x, times + 1
    return value, times
```
```python answer the-square-first
def power(x, n):
    if n == 0:
        return 1, 0
    if n == 1:
        return x, 0
    if n % 2:
        value, times = power(x, n - 1)
        return x * value, times + 1
    value, times = power(x * x, n // 2)
    return value, times + 1
```
```python fails made-twice-and-counted-once
def power(x, n):
    if n == 0:
        return 1, 0
    value = power(x, n // 2)[0] * power(x, n // 2)[0]
    times = power(x, n // 2)[1] + 1
    if n % 2:
        value, times = value * x, times + 1
    return value, times
```

# In or out
## A tree of choices
How many ways are there to pick some of three things? For each, one question: **in or out?** Two answers, three times: 2 × 2 × 2 = 8.

That is a tree of choices, and recursion walks it. At each step, take the thing and go on. Then **take it back**, and go on without it.

Taking back is what gives it its name: **backtracking**. One list is used for the whole walk.

```diagram
title: Every choice of 1, 2 and 3 as a tree: at each level one thing is in or out, and each of the 8 ends is one choice
top[nothing decided]:::7 -- 1 in --> a[1]:::0
top -- 1 out --> b[none]:::7
a -- 2 in --> aa[1 2]:::0
a -- 2 out --> ab[1]:::0
b -- 2 in --> ba[2]:::0
b -- 2 out --> bb[none]:::7
aa -- 3 in --> aaa(1 2 3):::3
aa -- 3 out --> aab(1 2):::3
ab -- 3 in --> aba(1 3):::3
ab -- 3 out --> abb(1):::3
ba -- 3 in --> baa(2 3):::3
ba -- 3 out --> bab(2):::3
bb -- 3 in --> bba(3):::3
bb -- 3 out --> bbb(none):::3
```

**In practice.** A program with 20 settings, each on or off, can be set up in over a million ways, often too many to test. Pairwise testing makes sure only that any two settings were tried together in every combination.

> **Try it.** Write `subsets(a)`. When all are decided, keep a copy with `out.append(chosen[:])`.

```python start subsets.py
def subsets(a):
    out, chosen = [], []

    def decide(at):
        if at == len(a):
            out.append(chosen[:])
            return
        decide(at + 1)                 # without it. And with it?

    decide(0)
    return out


print(subsets([1, 2, 3]))
```
```python tests
check('three things', lambda: sorted(subsets([1, 2, 3])), sorted([[], [1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]]))
check('ten things', lambda: len(subsets(list(range(10)))), 1024)
check('nothing', lambda: subsets([]), [[]])
```
```done
Choose, go on, take back. Most searches in this part are those three lines.
```
```python answer
def subsets(a):
    out, chosen = [], []

    def decide(at):
        if at == len(a):
            out.append(chosen[:])
            return
        decide(at + 1)
        chosen.append(a[at])
        decide(at + 1)
        chosen.pop()

    decide(0)
    return out
```

## Only those that add up
Which of the numbers add up to exactly the target? Walk the same tree of in or out, and keep only the choices whose sum is right.

The numbers are all above 0. So once the sum is **past** the target, nothing below that branch can bring it back. Stop there.

A number that is in `a` twice is two things to choose, so the same choice may come out twice.

For 25 numbers there are 33 million choices. With the stop, and 10 as the target, about a thousand are looked at.

> **Then.** Write `adding_up(a, target)`. It must answer for the numbers 1 to 25 within a second.

```python start adding_up.py
import time


def adding_up(a, target):
    """Every choice of the numbers of a whose sum is target, each in the order of a."""
    out, chosen = [], []
    return out


print(adding_up([2, 3, 5, 6, 8], 10))
```
```python tests
check('2, 3, 5, 6, 8 for 10', lambda: sorted(adding_up([2, 3, 5, 6, 8], 10)), [[2, 3, 5], [2, 8]])
check('one number alone', lambda: adding_up([4, 7], 7), [[7]])
check('nothing fits', lambda: adding_up([4, 7], 5), [])
def quick():
    began = time.perf_counter()
    found = adding_up(list(range(1, 26)), 10)
    return len(found) == 10 and [1, 2, 3, 4] in found and time.perf_counter() - began < 1
check('1 to 25 for 10 within a second', quick)
```
```done
The same three lines, and one line that gives up. How early you can tell that a branch is hopeless decides how fast it is.
```
```python answer
import time


def adding_up(a, target):
    out, chosen = [], []

    def decide(at, total):
        if total == target:
            out.append(chosen[:])
            return
        if at == len(a) or total > target:
            return
        chosen.append(a[at])
        decide(at + 1, total + a[at])
        chosen.pop()
        decide(at + 1, total)

    decide(0, 0)
    return out
```

## Choices as bits
There is a way with no recursion at all. Count from 0 up to 2ⁿ - 1 in binary. Each number is one choice: bit i says whether thing i is in.

Bits are counted from the right, and the first is bit 0. So for three things, 6 is `110`: the first is out, the second and the third are in. The numbers 0 to 7 are the 8 choices, each once.

`mask >> i & 1` is bit i of `mask`: `>> i` drops the last i bits, and `& 1` keeps only the last of those left. The program prints each number turned round, so that its first digit stands for the first thing.

> **Then.** Write `by_bits(a)`, giving the choices in the order of the numbers 0, 1, 2 and on.

```python start bits.py
def by_bits(a):
    out = []
    return out


for mask, one in enumerate(by_bits(['a', 'b', 'c'])):
    print(format(mask, '03b')[::-1], one)
```
```python tests
check('three things, in order', lambda: by_bits([1, 2, 3]), [[], [1], [2], [1, 2], [3], [1, 3], [2, 3], [1, 2, 3]])
check('ten things', lambda: len(by_bits(list(range(10)))), 1024)
check('nothing', lambda: by_bits([]), [[]])
```
```done
The same 2ⁿ, counted instead of walked. You will meet the bits again at the end of the course.
```
```python answer
def by_bits(a):
    out = []
    for mask in range(1 << len(a)):
        out.append([a[i] for i in range(len(a)) if mask >> i & 1])
    return out
```

# In every order
## Who stands first
In how many orders can three people stand in line? Three can be first, then two, then one: 6. For n it is n!, which grows faster than anything you have met.

Walk it the same way: at each place, try everybody who **is not in the line yet**.

- For 10 people there are 3.6 million orders. For 13, six thousand million.

Choices against orders, as things are added. Press **Chart**: 2ⁿ grows fast, and n! leaves it far behind by ten.

| Things | Choices of in or out, 2ⁿ | Orders, n! |
|---:|---:|---:|
| 1 | 2 | 1 |
| 2 | 4 | 2 |
| 4 | 16 | 24 |
| 6 | 64 | 720 |
| 8 | 256 | 40,320 |
| 10 | 1,024 | 3,628,800 |
| 12 | 4,096 | 479,001,600 |

**In practice.** A van with 30 places to visit has far too many orders to try. This is the travelling salesman problem. No quick way is known that always finds the shortest tour, so planners are often content with a good one.

> **Try it.** Write `orders(a)`. All in `a` are different.

```python start orders.py
def orders(a):
    out, line = [], []

    def next():
        if len(line) == len(a):
            out.append(line[:])
            return
        # each one who is not in the line yet: choose, go on, take back

    next()
    return out


for one in orders(['Ann', 'Bo', 'Cy']):
    print(*one)
```
```python tests
check('three', lambda: sorted(orders([1, 2, 3])), [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]])
check('six', lambda: len(orders(list(range(6)))), 720)
check('none', lambda: orders([]), [[]])
```
```done
When you find yourself here with more than about ten things, look for another way.
```
```python answer
def orders(a):
    out, line = [], []

    def next():
        if len(line) == len(a):
            out.append(line[:])
            return
        for one in a:
            if one not in line:
                line.append(one)
                next()
                line.pop()

    next()
    return out
```

## When some are the same
Now the line holds two of the same: in how many orders can `A`, `A` and `B` stand? There are six orders of three, but swapping the two A's changes nothing. Three are different.

Making them all and throwing the repeats away works, and is slow: for nine A's and a B, it makes 3.6 million orders to keep ten.

Instead count how many of each are left. At each place, try each **kind** that is left once, not each thing.

> **Then.** Write `orders(a)` that way. It must answer for nine A's and a B within a second.

```python start repeats.py
import time


def orders(a):
    """Every different order of a, which may hold the same thing more than once."""
    return []


print(orders(['A', 'A', 'B']))
```
```python tests
check('A, A and B', lambda: sorted(orders(['A', 'A', 'B'])), [['A', 'A', 'B'], ['A', 'B', 'A'], ['B', 'A', 'A']])
check('all the same', lambda: orders([1, 1, 1]), [[1, 1, 1]])
check('two and two', lambda: len(orders(list('aabb'))), 6)
check('none', lambda: orders([]), [[]])
def quick():
    began = time.perf_counter()
    found = orders(['A'] * 9 + ['B'])
    return len(found) == 10 and time.perf_counter() - began < 1
check('nine A\'s and a B within a second', quick)
class Kind(str):
    asked = 0
    def __eq__(self, other):
        Kind.asked += 1
        return str.__eq__(self, other)
    def __hash__(self):
        Kind.asked += 1
        return str.__hash__(self)
def never_twice():
    a = [Kind(one) for one in 'AAAAAAAB']
    Kind.asked = 0
    found = orders(a)
    return len(found) == 8 and Kind.asked <= 10_000
check('no order is made twice, not even to throw it away', never_twice)
```
```done
Try kinds, not things, and no repeat is ever made. Choosing what to branch on is half of every search.
```
```python answer
import time


def orders(a):
    left = {}
    for one in a:
        left[one] = left.get(one, 0) + 1
    out, line = [], []

    def next():
        if len(line) == len(a):
            out.append(line[:])
            return
        for one in left:
            if left[one]:
                left[one] -= 1
                line.append(one)
                next()
                line.pop()
                left[one] += 1

    next()
    return out
```
```python answer each-kind-once-at-a-place
import time


def orders(a):
    out, line, used = [], [], [False] * len(a)

    def go():
        if len(line) == len(a):
            out.append(line[:])
            return
        tried = []
        for i, one in enumerate(a):
            if used[i] or one in tried:
                continue
            tried.append(one)
            used[i] = True
            line.append(one)
            go()
            line.pop()
            used[i] = False

    go()
    return out
```
```python fails made-and-thrown-away
import time
from itertools import permutations


def orders(a):
    return [list(one) for one in set(permutations(a))]
```

## The order after this one
Write all the orders of 1, 2, 3 as words in a dictionary: 123, 132, 213, 231, 312, 321. Which comes **after** 132?

There is a way to step from one to the next, with no search:

1. From the right, find the first number smaller than the one after it.
2. Swap it with the smallest number on its right that is larger than it. If it is there more than once, take the one farthest right.
3. Turn round everything right of where it was.

If step 1 finds nothing, this was the last order.

> **Then.** Write `next_order(a)`. It changes `a` itself, and gives back False if it was the last.

```python start next_order.py
def next_order(a):
    return False


a = [1, 2, 3]
print(a)
while next_order(a):
    print(a)
```
```python tests
def after(a):
    said = next_order(a)
    return said, a
check('after 1 2 3', lambda: after([1, 2, 3]), (True, [1, 3, 2]))
check('after 1 3 2', lambda: after([1, 3, 2]), (True, [2, 1, 3]))
check('after 2 3 1', lambda: after([2, 3, 1]), (True, [3, 1, 2]))
check('the last', lambda: after([3, 2, 1]), (False, [3, 2, 1]))
check('with two the same', lambda: after([1, 2, 2, 1]), (True, [2, 1, 1, 2]))
def walk():
    a, n = [1, 2, 3, 4, 5], 1
    while next_order(a):
        n += 1
    return n
check('every order of five', walk, 120)
```
```done
No recursion, and no room. C++ has it as `next_permutation`, and it skips repeats by itself.
```
```python answer
def next_order(a):
    i = len(a) - 2
    while i >= 0 and a[i] >= a[i + 1]:
        i -= 1
    if i < 0:
        return False
    j = len(a) - 1
    while a[j] <= a[i]:
        j -= 1
    a[i], a[j] = a[j], a[i]
    a[i + 1:] = a[i + 1:][::-1]
    return True
```
```python answer word-for-word
def next_order(a):
    for i in range(len(a) - 2, -1, -1):
        if a[i] < a[i + 1]:
            smallest = min(one for one in a[i + 1:] if one > a[i])
            j = max(at for at in range(i + 1, len(a)) if a[at] == smallest)
            a[i], a[j] = a[j], a[i]
            a[i + 1:] = reversed(a[i + 1:])
            return True
    return False
```

# Give up early
## Eight queens
Put 8 queens on a chess board, none in reach of another. There are 4,426,165,368 ways to put 8 pieces on 64 squares.

Backtracking finds a first board after 113 placings, and all after some 2,000. Go row by row. As soon as a queen is in reach of one above, **do not go on from there**. All that would have followed is never looked at. This is called pruning.

Two queens are in reach if their columns are the same, or if they are as many columns apart as rows.

Step it: a queen is put in the first safe column of each row. Where no column is safe, the last queen is taken back and moved on. Watch how few placings it needs.

```sim
// Backtracking on the queens: row by row, a queen goes in the first column out of reach of those above. Where none is, the last one is taken back and tried further along.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'n', kind: 'number', default: 6, range: [4, 8, 1], says: 'How large the board is' }],
        measures: [{ name: 'placed' }, { name: 'tried' }],
      },
      init: (params) => ({ n: params.n, queens: [], from: 0, tried: 0, back: false }),
      step(state) {
        if (state.queens.length === state.n) return state;
        const row = state.queens.length;
        const safe = (column) => state.queens.every((c, r) => c !== column && Math.abs(c - column) !== row - r);
        for (let column = state.from; column < state.n; column += 1) {
          if (safe(column)) return { ...state, queens: [...state.queens, column], from: 0, tried: state.tried + 1, back: false };
        }
        if (!state.queens.length) return state;
        const last = state.queens.at(-1);
        return { ...state, queens: state.queens.slice(0, -1), from: last + 1, back: true };
      },
      measures: (state) => ({ placed: state.queens.length, tried: state.tried }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const size = Math.min(view.width - 24, view.height - 50) / state.n;
        for (let r = 0; r < state.n; r += 1) {
          for (let k = 0; k < state.n; k += 1) {
            c.fillStyle = (r + k) % 2 ? view.look.faint : view.look.ground;
            c.fillRect(12 + k * size, 8 + r * size, size, size);
          }
        }
        state.queens.forEach((column, row) => {
          c.fillStyle = row === state.queens.length - 1 ? (state.back ? view.look.tints.orange : view.look.accent) : view.look.inks[0];
          c.beginPath();
          c.arc(12 + (column + 0.5) * size, 8 + (row + 0.5) * size, size / 3, 0, 2 * Math.PI);
          c.fill();
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const done = state.queens.length === state.n;
        c.fillText(done ? `All ${state.n} placed, after ${state.tried} placings` : `${state.queens.length} placed, ${state.tried} placings tried${state.back ? ': one taken back' : ''}`, 12, view.height - 14);
      },
      says: (state) => `${state.queens.length} queens placed after ${state.tried} placings.`,
    },
  },
  { title: 'Eight queens', steps: 200, rate: 6, charts: ['placed'] },
);
```

**In practice.** A SAT solver does this with yes-or-no choices that have to obey a list of rules. When a rule is broken, it goes back. Such solvers check the designs of chips, and find versions of programs that fit together.

> **Try it.** Write `safe(queens, column)`. `queens[r]` is the column of the queen in row r; the new row is `len(queens)`.

```python start queens.py
def safe(queens, column):
    return True


def place(n, queens=()):
    if len(queens) == n:
        return queens
    for column in range(n):
        if safe(queens, column):
            found = place(n, queens + (column,))
            if found:
                return found
    return None


queens = place(8)
print('@grid board', [[int(queens[r] == c) for c in range(8)] for r in range(8)])
```
```python tests
check('the same column', lambda: safe((3,), 3), False)
check('slanted', lambda: (safe((3,), 4), safe((3,), 2), safe((0, 5), 2)), (False, False, False))
check('out of reach', lambda: (safe((3,), 5), safe((0, 4), 7)), (True, True))
check('eight queens', lambda: place(8), (0, 4, 7, 5, 2, 6, 1, 3))
check('three cannot be placed', lambda: place(3), None)
```
```done
Sudoku, timetables and chip layouts are solved so: the earlier you see that it cannot work, the more you save.
```
```python answer
def safe(queens, column):
    row = len(queens)
    return all(c != column and abs(c - column) != row - r for r, c in enumerate(queens))


def place(n, queens=()):
    if len(queens) == n:
        return queens
    for column in range(n):
        if safe(queens, column):
            found = place(n, queens + (column,))
            if found:
                return found
    return None
```

## Every way, not only the first
`place` stops at the first board that works. How many are there in all?

Do not stop: where `place` gives back the board it found, count it and go on. Each call gives back how many boards lie below it.

- How many are there for 4 queens? Try it on paper first.

> **Then.** Write `count_all(n)`.

```python start all.py on
def count_all(n, queens=()):
    return 0


for n in range(1, 9):
    print(n, 'queens:', count_all(n), 'ways')
```
```python tests
check('one', lambda: count_all(1), 1)
check('three, and four', lambda: (count_all(3), count_all(4)), (0, 2))
check('six', lambda: count_all(6), 4)
check('eight', lambda: count_all(8), 92)
```
```done
92 for eight, and 12 of those unlike each other once boards turned and mirrored are counted as one.
```
```python answer
def safe(queens, column):
    row = len(queens)
    return all(c != column and abs(c - column) != row - r for r, c in enumerate(queens))


def place(n, queens=()):
    if len(queens) == n:
        return queens
    for column in range(n):
        if safe(queens, column):
            found = place(n, queens + (column,))
            if found:
                return found
    return None


def count_all(n, queens=()):
    if len(queens) == n:
        return 1
    return sum(count_all(n, queens + (column,)) for column in range(n) if safe(queens, column))
```

## A puzzle of your own
A small sudoku: four by four, each row, each column and each square of two by two holds 1, 2, 3 and 4 once. 0 is a place still empty.

`fits` is written. Write `solve`: find the first empty place, try each number that fits, and go on. If nothing fits further down, **take it back**, and try the next.

> **Then.** Write `solve(grid)`. It fills the grid itself, and says whether it could.

```python start sudoku.py
GRID = [[1, 0, 0, 0],
        [0, 0, 3, 0],
        [0, 4, 0, 0],
        [0, 0, 0, 2]]


def fits(grid, r, c, value):
    if value in grid[r] or value in [row[c] for row in grid]:
        return False
    top, left = r // 2 * 2, c // 2 * 2
    return all(grid[i][j] != value for i in range(top, top + 2) for j in range(left, left + 2))


def solve(grid):
    return False


grid = [row[:] for row in GRID]
print(solve(grid))
print('@grid sudoku', grid)
```
```python tests
def sound(grid):
    rows = all(sorted(row) == [1, 2, 3, 4] for row in grid)
    columns = all(sorted(row[c] for row in grid) == [1, 2, 3, 4] for c in range(4))
    squares = all(sorted(grid[i][j] for i in (r, r + 1) for j in (c, c + 1)) == [1, 2, 3, 4] for r in (0, 2) for c in (0, 2))
    return rows and columns and squares
def solved():
    grid = [row[:] for row in GRID]
    said = solve(grid)
    kept = all(grid[r][c] == GRID[r][c] for r in range(4) for c in range(4) if GRID[r][c])
    return said, sound(grid), kept
check('it is solved', solved, (True, True, True))
check('an empty grid too', lambda: (lambda g: solve(g) and sound(g))([[0] * 4 for _ in range(4)]), True)
check('one that cannot be', lambda: solve([[1, 2, 0, 0], [0, 0, 0, 0], [0, 0, 3, 0], [0, 0, 4, 0]]), False)
```
```done
The queens, again, in another dress. A real sudoku is nine by nine, and the same lines solve it once the numbers in them are changed.
```
```python answer
GRID = [[1, 0, 0, 0],
        [0, 0, 3, 0],
        [0, 4, 0, 0],
        [0, 0, 0, 2]]


def fits(grid, r, c, value):
    if value in grid[r] or value in [row[c] for row in grid]:
        return False
    top, left = r // 2 * 2, c // 2 * 2
    return all(grid[i][j] != value for i in range(top, top + 2) for j in range(left, left + 2))


def solve(grid):
    for r in range(4):
        for c in range(4):
            if grid[r][c] == 0:
                for value in range(1, 5):
                    if fits(grid, r, c, value):
                        grid[r][c] = value
                        if solve(grid):
                            return True
                        grid[r][c] = 0
                return False
    return True
```

# Take the best you see
## Greedy
Sometimes no search is needed: take what looks best now, and never look back. That is a **greedy** algorithm. It is quick, and often wrong. So you need a reason why it is right.

You have a hall and many talks. How many can it hold, one at a time? Try taking the shortest, or the first to begin: both fail.

Take the one that **ends first**. It leaves the most time for all the others, so no other choice can do better.

![Eleven talks sorted by when they end, and the four chosen by always taking the one that ends first among those still free](figures/talks.svg)

**In practice.** Huffman coding, used in ZIP and JPEG files, is greedy and proved best among codes of its kind. It joins the two rarest signs into one, again and again. In the end common signs have short codes and rare ones long codes.

> **Try it.** Write `most(talks)`. A talk may begin as another ends. Then try sorting by the beginning, and see which check fails.

```python start greedy.py
def most(talks):
    free_from = 0
    held = 0
    for begin, end in sorted(talks):            # in which order?
        if begin >= free_from:
            held += 1
            free_from = end
    return held


print(most([(0, 10), (1, 3), (3, 5), (4, 7), (6, 9)]))
```
```python tests
check('a long one that begins first', lambda: most([(0, 10), (1, 3), (3, 5), (4, 7), (6, 9)]), 3)
check('a short one in the way', lambda: most([(1, 5), (4, 6), (5, 9)]), 2)
check('none overlap', lambda: most([(1, 2), (2, 3), (3, 4)]), 3)
check('none', lambda: most([]), 0)
```
```done
"Any best answer can be changed to begin with mine, and be no worse." That is how greedy is proved.
```
```python answer
def most(talks):
    free_from = 0
    held = 0
    for begin, end in sorted(talks, key=lambda talk: talk[1]):
        if begin >= free_from:
            held += 1
            free_from = end
    return held
```

## When greedy is wrong
Paying with the fewest coins, greedy says: take the largest coin that fits, again and again. With coins of 1, 5, 10 and 20, it is right.

With coins of 1, 3 and 4, pay 6. Greedy takes 4, 1 and 1: three coins. But 3 and 3 is two.

`fewest` finds the true best by trying every way. The next part shows how to do that quickly.

> **Then.** Write `greedy(coins, amount)`. Then find `FIRST_WRONG`: the smallest amount for which greedy takes more coins than it must, with coins of 1, 5 and 12.

```python start wrong.py
from functools import cache


def fewest(coins, amount):
    @cache
    def best(left):
        return 0 if left == 0 else 1 + min(best(left - c) for c in coins if c <= left)
    return best(amount)


def greedy(coins, amount):
    return 0


FIRST_WRONG = None

print(greedy([1, 3, 4], 6), 'coins by greedy, and', fewest([1, 3, 4], 6), 'at best')
```
```python tests
check('greedy for 6 of 1, 3, 4', lambda: greedy([1, 3, 4], 6), 3)
check('greedy for 37 of 1, 5, 10, 20', lambda: greedy([1, 5, 10, 20], 37), 5)
check('greedy for nothing', lambda: greedy([1, 5], 0), 0)
check('greedy with the coins in no order', lambda: greedy([3, 4, 1], 6), 3)
check('the first amount it gets wrong', lambda: FIRST_WRONG == next(a for a in range(1, 100) if greedy([1, 5, 12], a) > fewest([1, 5, 12], a)))
```
```done
15: greedy pays 12, 1, 1 and 1, and three 5s will do. One example is all it takes to show a greedy way is wrong.
```
```python answer
from functools import cache


def fewest(coins, amount):
    @cache
    def best(left):
        return 0 if left == 0 else 1 + min(best(left - c) for c in coins if c <= left)
    return best(amount)


def greedy(coins, amount):
    count = 0
    for coin in sorted(coins, reverse=True):
        count += amount // coin
        amount %= coin
    return count


FIRST_WRONG = 15
```
```python answer a-coin-at-a-time
from functools import cache


def fewest(coins, amount):
    @cache
    def best(left):
        return 0 if left == 0 else 1 + min(best(left - c) for c in coins if c <= left)
    return best(amount)


def greedy(coins, amount):
    count = 0
    while amount:
        amount -= max(coin for coin in coins if coin <= amount)
        count += 1
    return count


FIRST_WRONG = 15
```
```python fails turned-round-and-not-sorted
from functools import cache


def fewest(coins, amount):
    @cache
    def best(left):
        return 0 if left == 0 else 1 + min(best(left - c) for c in coins if c <= left)
    return best(amount)


def greedy(coins, amount):
    count = 0
    for coin in coins[::-1]:
        count += amount // coin
        amount %= coin
    return count


FIRST_WRONG = 15
```

## When greedy is right
A sack holds 50 kilos, and there are goods of different value and weight. Flour, sugar and spice can be poured: **any part** of each may be taken.

Then greedy is right. Take first what is worth most for each kilo, as much as fits. Then the next best, and so on, until the sack is full.

Why: a kilo of a better good can always take the place of a kilo of a worse one.

> **Then.** Write `most_value(goods, room)`, where goods are `(value, weight)`.

```python start sack.py
GOODS = [(60, 10), (100, 20), (120, 30)]


def most_value(goods, room):
    return 0


print(most_value(GOODS, 50))
```
```python tests
check('50 kilos', lambda: most_value(GOODS, 50), 240.0)
check('room for all', lambda: most_value(GOODS, 100), 280.0)
check('room for none', lambda: most_value(GOODS, 0), 0)
check('a little of the best', lambda: most_value([(10, 5), (100, 10)], 5), 50.0)
```
```done
Pourable goods: greedy is right. Goods that come whole, a television or a laptop, make it wrong again, and that is the next part's knapsack.
```
```python answer
GOODS = [(60, 10), (100, 20), (120, 30)]


def most_value(goods, room):
    total = 0
    for value, weight in sorted(goods, key=lambda good: good[0] / good[1], reverse=True):
        take = min(weight, room)
        total += value * take / weight
        room -= take
    return total
```

## What this part gave you
- Recursion: a case small enough to be plain, and every call on something smaller.
- Choose, go on, take back: in or out, every order, every board.
- Stop early where a branch cannot work. That, more than the machine, decides the speed.
- Recursion that halves, as in powers, is quick. Recursion that doubles is not.
- Greedy is quick, and needs a reason. One example is enough to show it wrong.

The next part takes the trees of choices you walked here, and notices that most of their branches are the same.
