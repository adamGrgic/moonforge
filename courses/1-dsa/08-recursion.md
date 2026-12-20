workspace: dsa | Data Structures and Algorithms
project: dsa8 | 8 · Trying everything

# A function that calls itself
A problem is often made of a **smaller one of the same kind**. Then a function may call itself. Two things make it safe:

1. a case so small that the answer is plain,
2. each call is for something smaller.

In the Towers of Hanoi a pile of n discs goes from one pin to another, one disc at a time, never a larger on a smaller. It sounds hard. But: move n - 1 out of the way, move the largest, move the n - 1 on top of it.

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

# In or out
How many ways are there to pick some of three things? For each, one question: **in or out?** Two answers, three times: 2 × 2 × 2 = 8.

That is a tree of choices, and recursion walks it. At each step, take the thing and go on. Then **take it back**, and go on without it.

Taking back is what gives it its name: **backtracking**. One list is used for the whole walk.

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
Choose, go on, take back. Every lesson of this part is those three lines.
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

# In every order
In how many orders can three people stand in line? Three can be first, then two, then one: 6. For n it is n!, which grows faster than anything you have met.

Walk it the same way: at each place, try everybody who **is not in the line yet**.

- For 10 people there are 3.6 million orders. For 13, six thousand million.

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

# Give up early
Put 8 queens on a chess board, none in reach of another. There are 4,426,165,368 ways to put 8 pieces on 64 squares.

Backtracking needs to try only some 2,000 placings. Go row by row. As soon as a queen is in reach of one above, **do not go on from there**. All that would have followed is never looked at. This is called pruning.

Two queens are in reach if their columns are the same, or if they are as many columns apart as rows.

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

# Take the best you see
Sometimes no search is needed: take what looks best now, and never look back. That is a **greedy** algorithm. It is quick, and often wrong. So you need a reason why it is right.

You have a hall and many talks. How many can it hold, one at a time? Try taking the shortest, or the first to begin: both fail.

Take the one that **ends first**. It leaves the most time for all the others, so no other choice can do better.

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
