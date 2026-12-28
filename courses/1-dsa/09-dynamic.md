workspace: dsa | Data structures and algorithms
project: dsa9 | 9 · Dynamic programming

# Never work it out twice
## Recursion that remembers
Each Fibonacci number is the sum of the two before it. Written just so, `fib(30)` makes over a million calls, since it works out the same numbers again and again.

**Write down what you have worked out.** Before working out, look whether it is there. Now `fib(30)` takes 31 steps.

That is all **dynamic programming** is: recursion that remembers. As its maker told it, the name was chosen so that nobody could object to it.

```diagram
title: The calls of the plain fib(4): fib(2) is worked out twice, and fib(1) three times; a memory would work each out once
f4[fib 4]:::0 --> f3[fib 3]:::1
f4 --> f2a[fib 2]:::2
f3 --> f2b[fib 2]:::2
f3 --> f1a(fib 1):::3
f2a --> f1b(fib 1):::3
f2a --> f0a(fib 0):::4
f2b --> f1c(fib 1):::3
f2b --> f0b(fib 0):::4
```

Calls with no memory, against calls with one. Press **Chart**: one line climbs about 1.6 times for each step, and the other hardly leaves the floor.

| n | Calls with no memory | Calls with a memory |
|---:|---:|---:|
| 15 | 1,973 | 16 |
| 20 | 21,891 | 21 |
| 25 | 242,785 | 26 |
| 30 | 2,692,537 | 31 |

**In practice.** Remembering is only right where the same question always has the same answer. Remember a price or the weather, and you go on giving the old one. A function that is safe to remember is called a pure function.

> **Try it.** Give `fib` a memory: the dictionary `known`. `calls` counts how often the work is done, so a call that finds its answer in `known` does not count.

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
From about 1.6ⁿ calls to n, with one dictionary. `functools.cache` does the same for any function.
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

## How many calls without it?
How bad was it without the memory? Count the calls of the plain `fib` on paper, from the smallest up.

`fib(0)` and `fib(1)` are one call each. Any other is one call, and then all the calls of the two below it.

- Write a row: the calls for 0, 1, 2, and on up to 10. Each comes from the two before it.
- You have just done dynamic programming by hand.

> **Then.** Write the calls for 5 and for 10 in `CALLS`. Then run it.

```python start without.py
CALLS = {5: None, 10: None}

calls = 0


def fib(n):
    global calls
    calls += 1
    return n if n < 2 else fib(n - 1) + fib(n - 2)


for n in CALLS:
    calls = 0
    fib(n)
    print(n, ': you said', CALLS[n], 'calls, and it made', calls)
```
```python tests
def made(n):
    count = 0
    def plain(n):
        nonlocal count
        count += 1
        return n if n < 2 else plain(n - 1) + plain(n - 2)
    plain(n)
    return count
check('the calls for 5', lambda: CALLS[5], made(5))
check('the calls for 10', lambda: CALLS[10], made(10))
```
```done
15 and 177. They grow as the Fibonacci numbers do, by about 1.6 times for each step: for 30, 2.7 million.
```
```python answer
CALLS = {5: 15, 10: 177}
```

## Up the stairs
A stair of n steps, climbed 1, 2 or 3 steps at a time. In how many ways?

The **last** stride was 1, 2 or 3 steps. So the ways to n are the ways to n - 1, n - 2 and n - 3, added up. That is Fibonacci's rule with three before.

For 1,000 stairs, recursion that remembers is a thousand calls deep, and Python stops. Fill it in **from the bottom up**, keeping only the last three.

> **Then.** Write `ways(n)`. There is one way to climb no stairs: do nothing.

```python start stairs.py
def ways(n):
    """How many ways to climb n stairs, 1, 2 or 3 at a time."""
    return 0


print([ways(n) for n in range(8)])
```
```python tests
check('the first few', lambda: [ways(n) for n in range(6)], [1, 1, 2, 4, 7, 13])
check('ten', lambda: ways(10), 274)
def counted(n):
    a, b, c = 1, 0, 0
    for _ in range(n):
        a, b, c = a + b + c, a, b
    return a
check('a thousand', lambda: ways(1000), counted(1000))
check('ten thousand, from the bottom up', lambda: ways(10_000) == counted(10_000), True)
```
```done
Three numbers of room, n steps, and a number with 265 digits at the end. Once the rule is found, filling the table is easy.
```
```python answer
def ways(n):
    a, b, c = 1, 0, 0
    for _ in range(n):
        a, b, c = a + b + c, a, b
    return a
```

# From the smallest up
## What was the last coin?
The fewest coins for 11, with coins of 1, 4 and 5? Greedy says 5 + 5 + 1, three coins, and is right. For 8 it says 5 + 1 + 1 + 1, and is wrong: 4 + 4.

Ask instead: **what was the last coin?** If it was a 4, the rest was the best for 7. So the best for 11 is one more than the best of 10, 7 and 6.

Work out the best for 1, then 2, then 3. When you get to 11, all you need is there. No recursion is needed.

Step it: each amount is filled in from the smaller ones before it. Choose coins of 1, 4 and 5, and watch 8 come out as 2, though greedy would say 4.

```sim
// The fewest coins for every amount, from the smallest up: each amount is one more than the best of the amounts one coin less. Nothing is worked out twice.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'coins', kind: 'choice', default: '1 4 5', options: ['1 4 5', '1 5 10 25', '2 5', '1 3 4'], says: 'The coins there are' },
          { name: 'most', kind: 'number', default: 24, range: [5, 40, 1], says: 'The largest amount filled in' },
        ],
        measures: [{ name: 'fewest' }],
      },
      init: (params) => ({ coins: params.coins.split(' ').map(Number), most: params.most, best: [0], last: [0] }),
      step(state) {
        const a = state.best.length;
        if (a > state.most) return state;
        let best = Infinity;
        let last = 0;
        for (const coin of state.coins) if (coin <= a && state.best[a - coin] + 1 < best) (best = state.best[a - coin] + 1), (last = coin);
        return { ...state, best: [...state.best, best], last: [...state.last, last] };
      },
      measures: (state) => {
        const best = state.best.at(-1);
        return { fewest: Number.isFinite(best) ? best : 0 };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const wide = (view.width - 24) / (state.most + 1);
        const top = Math.max(1, ...state.best.filter(Number.isFinite));
        c.font = '11px sans-serif';
        state.best.forEach((best, a) => {
          const x = 12 + a * wide;
          if (!Number.isFinite(best)) {
            c.fillStyle = view.look.error;
            c.fillText('×', x + wide / 2 - 3, view.height - 46);
          } else {
            const tall = ((view.height - 100) * best) / top;
            c.fillStyle = a === state.best.length - 1 ? view.look.accent : view.look.inks[0];
            c.fillRect(x + 1, view.height - 50 - tall, wide - 2, tall);
          }
          c.fillStyle = view.look.dim;
          if (a % 5 === 0) c.fillText(String(a), x, view.height - 34);
        });
        const a = state.best.length - 1;
        const best = state.best[a];
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(Number.isFinite(best) ? `${a} takes ${best} coins: a ${state.last[a]}, and the best for ${a - state.last[a]}` : `${a} cannot be paid`, 12, view.height - 12);
      },
      says: (state) => `Filled in up to ${state.best.length - 1}.`,
    },
  },
  { title: 'From the smallest up', steps: 40, rate: 3 },
);
```

**In practice.** Until 1970 Britain had a half crown, worth 30 pence, and a florin, worth 24. For 48 pence, greedy gives 30, 12 and 6, though two florins would do. The coins of the euro and the dollar never fool it: such coins are called canonical.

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
check('3 with only 5', lambda: fewest([5], 3), None)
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
```python answer the-picture-left-in
def fewest(coins, amount):
    no = float('inf')
    best = [0] + [no] * amount
    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a:
                best[a] = min(best[a], best[a - coin] + 1)
    print('@bars fewest', [0 if one == no else one for one in best])
    return None if best[amount] == no else best[amount]
```

## Which coins?
"Two coins" is the count. Which two? Remember, for each amount, **the last coin** of its best way. Then pay from the top: take that coin, go to what is left, and take its last coin, until nothing is left.

> **Then.** Write `paid(coins, amount)`: the coins of a fewest way, or None.

```python start which.py on
def paid(coins, amount):
    return None


print(paid([1, 4, 5], 8))
```
```python tests
def fine(coins, amount, got):
    return got is not None and sum(got) == amount and all(one in coins for one in got) and len(got) == fewest(coins, amount)
check('8 with 1, 4, 5', lambda: sorted(paid([1, 4, 5], 8)), [4, 4])
check('11 with 1, 2, 5', lambda: fine([1, 2, 5], 11, paid([1, 2, 5], 11)), True)
check('a large one', lambda: fine([7, 11, 100], 1234, paid([7, 11, 100], 1234)), True)
check('3 with only 2', lambda: paid([2], 3), None)
check('3 with only 5', lambda: paid([5], 3), None)
check('nothing to pay', lambda: paid([1], 0), [])
```
```done
Keep the choice beside the best, and walk back. Most tables of this kind are read back so.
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


def paid(coins, amount):
    no = float('inf')
    best = [0] + [no] * amount
    last = [0] * (amount + 1)
    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a and best[a - coin] + 1 < best[a]:
                best[a], last[a] = best[a - coin] + 1, coin
    if best[amount] == no:
        return None
    out = []
    while amount:
        out.append(last[amount])
        amount -= last[amount]
    return out
```
```python answer the-picture-left-in
def fewest(coins, amount):
    no = float('inf')
    best = [0] + [no] * amount
    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a:
                best[a] = min(best[a], best[a - coin] + 1)
    print('@bars fewest', [0 if one == no else one for one in best])
    return None if best[amount] == no else best[amount]


def paid(coins, amount):
    no = float('inf')
    best = [0] + [no] * amount
    last = [0] * (amount + 1)
    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a and best[a - coin] + 1 < best[a]:
                best[a], last[a] = best[a - coin] + 1, coin
    if best[amount] == no:
        return None
    out = []
    while amount:
        out.append(last[amount])
        amount -= last[amount]
    return out
```

## In how many ways?
Not the fewest coins: in **how many ways** can 5 be paid with 1, 2 and 5? Four: 5, 2 + 2 + 1, 2 + 1 + 1 + 1, and five 1s.

`ways` is filled in from the smallest up, as before, and says 9. It counts 2 + 2 + 1 and 2 + 1 + 2 as two ways. The loops are in the wrong order.

- With the amounts outside, each amount may end with any coin, in any order.
- With the coins outside, all the 1s are used first, then the 2s.

> **Then.** Mend `ways`, so that the order of the coins does not count.

```python start ways.py
def ways(coins, amount):
    """In how many ways amount can be paid, if the order of the coins does not count."""
    count = [1] + [0] * amount
    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a:
                count[a] += count[a - coin]
    return count[amount]


print(ways([1, 2, 5], 5))
```
```python tests
check('5 with 1, 2, 5', lambda: ways([1, 2, 5], 5), 4)
check('100 with 1, 2, 5', lambda: ways([1, 2, 5], 100), 541)
check('3 with only 2', lambda: ways([2], 3), 0)
check('nothing', lambda: ways([3, 7], 0), 1)
```
```done
The same table, two loops swapped, and another question answered. Write the question down before the loops.
```
```python answer
def ways(coins, amount):
    count = [1] + [0] * amount
    for coin in coins:
        for a in range(coin, amount + 1):
            count[a] += count[a - coin]
    return count[amount]
```

# Take it or leave it
## A bag of 10 kilos
A bag holds 10 kilos. Each thing has a weight and a worth. What is the most you can carry?

Trying every bag works, for four things. `combinations(THINGS, n)` gives every choice of n of them. Run the example, and see what forty would take.

```python example every_bag.py
from itertools import combinations

THINGS = [(5, 10), (4, 40), (6, 30), (3, 50)]

best, tried = 0, 0
for n in range(len(THINGS) + 1):
    for some in combinations(THINGS, n):
        tried += 1
        if sum(weight for weight, _ in some) <= 10:
            best = max(best, sum(worth for _, worth in some))
print('tried', tried, 'bags, and the best is worth', best)
print('for 40 things there would be', 2 ** 40, 'bags')
```

## One thing at a time
For each thing: **leave it**, and the best is as it was. Or **take it**, and the best is its worth, plus the best for the room that is left, without it.

The table has a row for each thing and a column for each kilo. Each place needs only the row above.

- Look at the grid: worth grows to the right and downwards.

```diagram
across
title: One place of the table: the better of leaving the thing, from the place above, and taking it, from the place above and its weight to the left, plus its worth
above[row above, same room]:::0 -- leave it --> here(this thing, this room):::3
left[row above, room less its weight]:::2 -- take it: add its worth --> here
```

**In practice.** A town with a fixed budget has to choose among projects. The cost of each is its weight, and the benefit its worth. This is called capital budgeting, and its answer can be no better than the guesses about the benefits.

> **Try it.** Mend the line that fills in one place of `row`: the better of leaving the thing and, where it fits, taking it.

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
It is the knapsack problem. Loading a ship, or choosing what to keep in fast memory, can be the same problem.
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
```python answer the-picture-left-in
def most(things, room):
    table = [[0] * (room + 1)]
    for weight, worth in things:
        above = table[-1]
        row = []
        for r in range(room + 1):
            row.append(max(above[r], above[r - weight] + worth) if weight <= r else above[r])
        table.append(row)
    print('@grid worth', table)
    return table[-1][room]
```

## One row is enough
Each row of the table needs only the row above. So keep **one row**, and change it in place, thing by thing.

That is what `most` does here, and it is wrong. Going from left to right, `best[r - weight]` may already hold this thing, so it is taken twice. With one thing of 2 kilos in 10, it carries five of them.

> **Then.** Mend it with one change, so each thing is taken once at most. Keep the one row.

```python start one_row.py
import tracemalloc


def most(things, room):
    best = [0] * (room + 1)
    for weight, worth in things:
        for r in range(weight, room + 1):
            best[r] = max(best[r], best[r - weight] + worth)
    return best[room]


print(most([(2, 5)], 10), most([(5, 10), (4, 40), (6, 30), (3, 50)], 10))
```
```python tests
check('each only once', lambda: most([(2, 5)], 10), 5)
check('four things in 10 kilos', lambda: most([(5, 10), (4, 40), (6, 30), (3, 50)], 10), 90)
check('it just fits', lambda: most([(10, 7), (1, 1)], 10), 7)
def room():
    things = [(w % 97 + 1, w * 7 % 101 + 1) for w in range(200)]
    tracemalloc.start()
    found = most(things, 10_000)
    most_used = tracemalloc.get_traced_memory()[1]
    tracemalloc.stop()
    return found > 0 and most_used < 1_000_000
check('200 things and 10,000 kilos in one row', room)
```
```done
From the right, `best[r - weight]` is still the row above. Going the other way is right when each thing may be taken as often as you like.
```
```python answer
import tracemalloc


def most(things, room):
    best = [0] * (room + 1)
    for weight, worth in things:
        for r in range(room, weight - 1, -1):
            best[r] = max(best[r], best[r - weight] + worth)
    return best[room]
```

## Fill it in by hand
Four things, and 7 kilos:

| Thing | Weight | Worth |
|---|---|---|
| 0 | 1 | 1 |
| 1 | 3 | 4 |
| 2 | 4 | 5 |
| 3 | 5 | 7 |

Draw the table: a row for each thing, a column for each kilo from 0 to 7. Fill each place with the better of leaving the thing and taking it.

> **Then.** Write the last row in `LAST_ROW`. In `TAKEN`, write which things the best bag holds, by their numbers in the first column. Then run it.

```python start by_hand.py
THINGS = [(1, 1), (3, 4), (4, 5), (5, 7)]

LAST_ROW = []
TAKEN = []

print('the last row you wrote:', LAST_ROW)
kilos = sum(THINGS[i][0] for i in TAKEN)
print('the bag you chose holds', kilos, 'kilos, worth', sum(THINGS[i][1] for i in TAKEN))
```
```python tests
def table():
    rows = [[0] * 8]
    for weight, worth in THINGS:
        above = rows[-1]
        rows.append([max(above[r], above[r - weight] + worth) if weight <= r else above[r] for r in range(8)])
    return rows
check('the last row', lambda: LAST_ROW, table()[-1])
check('a bag that fits', lambda: len(set(TAKEN)) == len(TAKEN) and sum(THINGS[i][0] for i in TAKEN) <= 7, True)
check('and is the best', lambda: sum(THINGS[i][1] for i in TAKEN), table()[-1][7])
```
```done
9, from things 1 and 2. The heaviest and the most worth, thing 3, is not in the best bag.
```
```python answer
THINGS = [(1, 1), (3, 4), (4, 5), (5, 7)]

LAST_ROW = [0, 1, 1, 4, 5, 7, 8, 9]
TAKEN = [1, 2]
```

# How far apart are two words?
## Three kinds of change
From `kitten` to `sitting` takes three changes: k to s, e to i, and a g at the end. A change puts in, takes out or replaces one letter.

In a table `d`, let `d[i][j]` be the distance from the first i letters of one word to the first j of the other.

Look at the **last letters** of both. Are they the same? Then they cost nothing, and it is the distance without them. Otherwise it is 1 more than the least of three smaller cases:

- take out: `[i-1][j]`
- put in: `[i][j-1]`
- replace: `[i-1][j-1]`

```diagram
across
title: Each place of the table comes from three places before it, or for free from the slanted one when the last letters are the same
slant[one letter less of each]:::0 -- replace: 1 more, or free if the same --> here(this place):::3
up[one letter less of the first]:::1 -- take out: 1 more --> here
left[one letter less of the second]:::2 -- put in: 1 more --> here
```

**In practice.** Programs that write down speech are graded with such a table, over words and not letters. The changes needed to reach what was really said, divided by the number of words said, are the word error rate.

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
check('hello, helo', lambda: distance('hello', 'helo'), 1)
check('intention, execution', lambda: distance('intention', 'execution'), 5)
```
```done
Spelling help, comparing two versions of a file, and matching strands of DNA can all be done with tables like this.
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
```python answer the-picture-left-in
def distance(a, b):
    d = [[i + j if i == 0 or j == 0 else 0 for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                d[i][j] = d[i - 1][j - 1]
            else:
                d[i][j] = 1 + min(d[i - 1][j], d[i][j - 1], d[i - 1][j - 1])
    print('@grid distance', d)
    return d[-1][-1]
```

## Show the changes
The distance says how many changes. A program that compares two files shows **which**. Write the words one over the other, with a `-` where a letter is put in or taken out:

```
kitten-
sitting
```

`distance` gives back only the corner of its table, so build the table again and keep it. Then walk back from the corner. At each place, see which of the three cases, or the free one, its number came from. That says what to write in this column.

> **Then.** Write `lined_up(a, b)`: the two words, lined up so, with as few changes as can be.

```python start lined_up.py on
def lined_up(a, b):
    return '', ''  # placeholder: replace this line


for top, under in [lined_up('kitten', 'sitting'), lined_up('flaw', 'lawn')]:
    print(top)
    print(under)
    print()
```
```python tests
def fine(a, b):
    top, under = lined_up(a, b)
    if (top.replace('-', ''), under.replace('-', '')) != (a, b):
        return f'without its dashes it is not {a} over {b}'
    if len(top) != len(under):
        return 'one word is longer than the other'
    if any(x == y == '-' for x, y in zip(top, under)):
        return 'a dash stands over a dash'
    return f'{sum(x != y for x, y in zip(top, under))} changes'
for a, b in [('kitten', 'sitting'), ('flaw', 'lawn'), ('intention', 'execution')]:
    check(f'{a}, {b}', lambda: fine(a, b), f'{distance(a, b)} changes')
check('from nothing', lambda: tuple(lined_up('', 'ab')), ('--', 'ab'))
```
```done
Every place you passed is a column, and each step back is one of the four cases. Comparing versions of a file is this, done with lines in place of letters.
```
```python answer
def table(a, b):
    d = [[i + j if i == 0 or j == 0 else 0 for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                d[i][j] = d[i - 1][j - 1]
            else:
                d[i][j] = 1 + min(d[i - 1][j], d[i][j - 1], d[i - 1][j - 1])
    return d


def distance(a, b):
    return table(a, b)[-1][-1]


def lined_up(a, b):
    d = table(a, b)
    top, under = [], []
    i, j = len(a), len(b)
    while i or j:
        if i and j and a[i - 1] == b[j - 1] and d[i][j] == d[i - 1][j - 1]:
            top.append(a[i - 1]); under.append(b[j - 1]); i, j = i - 1, j - 1
        elif i and j and d[i][j] == d[i - 1][j - 1] + 1:
            top.append(a[i - 1]); under.append(b[j - 1]); i, j = i - 1, j - 1
        elif i and d[i][j] == d[i - 1][j] + 1:
            top.append(a[i - 1]); under.append('-'); i -= 1
        else:
            top.append('-'); under.append(b[j - 1]); j -= 1
    return ''.join(reversed(top)), ''.join(reversed(under))
```
```python answer the-picture-left-in
def table(a, b):
    d = [[i + j if i == 0 or j == 0 else 0 for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                d[i][j] = d[i - 1][j - 1]
            else:
                d[i][j] = 1 + min(d[i - 1][j], d[i][j - 1], d[i - 1][j - 1])
    return d


def distance(a, b):
    d = table(a, b)
    print('@grid distance', d)
    return d[-1][-1]


def lined_up(a, b):
    d = table(a, b)
    top, under = [], []
    i, j = len(a), len(b)
    while i or j:
        if i and j and a[i - 1] == b[j - 1] and d[i][j] == d[i - 1][j - 1]:
            top.append(a[i - 1]); under.append(b[j - 1]); i, j = i - 1, j - 1
        elif i and j and d[i][j] == d[i - 1][j - 1] + 1:
            top.append(a[i - 1]); under.append(b[j - 1]); i, j = i - 1, j - 1
        elif i and d[i][j] == d[i - 1][j] + 1:
            top.append(a[i - 1]); under.append('-'); i -= 1
        else:
            top.append('-'); under.append(b[j - 1]); j -= 1
    return ''.join(reversed(top)), ''.join(reversed(under))
```

## The longest shared part
The same table answers another question with another rule. What is the longest run of letters that **both** words have, in the same order, though they need not stand side by side? For `kitten` and `sitting` it is `ittn`, four.

Look at the last letters again. The same? Then they belong to it: one more than without both. Not the same? Then one of them is no use: the better of leaving out the one, or the other.

> **Then.** Write `shared(a, b)`: the length of that run.

```python start shared.py
def shared(a, b):
    s = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    return s[-1][-1]


print(shared('kitten', 'sitting'))
```
```python tests
check('kitten, sitting', lambda: shared('kitten', 'sitting'), 4)
check('abcde, ace', lambda: shared('abcde', 'ace'), 3)
check('nothing shared', lambda: shared('abc', 'def'), 0)
check('ab, ba', lambda: shared('ab', 'ba'), 1)
check('from nothing', lambda: shared('', 'abc'), 0)
check('AGGTAB, GXTXAYB', lambda: shared('AGGTAB', 'GXTXAYB'), 4)
```
```done
Same table, other rule. What lines of two files share is found so, and what is left over are the changes.
```
```python answer
def shared(a, b):
    s = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                s[i][j] = s[i - 1][j - 1] + 1
            else:
                s[i][j] = max(s[i - 1][j], s[i][j - 1])
    return s[-1][-1]
```

# The longest way up
## Runs that rise
Strike out numbers from a list until what is left only rises. How long can it be? In 10, 9, 2, 5, 3, 7, 101, 18 it is 4: 2, 3, 7, 18. Two equal numbers do not rise.

The plain way asks at each number: what is the longest that **ends here**? One more than the longest that ends at a smaller number before it. That is O(n²).

Here is a finer one, O(n log n). `ends[k]` is the **smallest number a run of length k + 1 can end with**. A new number takes the place of the first one that is not smaller, or, with none, goes on the end. Small ends leave the most room.

Step it, and watch `ends` grow by one or get smaller in one place.

```sim
// The longest rising run by smallest ends: ends[k] is the smallest number a run of k + 1 can end with. Each new number goes on the end, or makes one of them smaller.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'list', kind: 'choice', default: '10 9 2 5 3 7 101 18', options: ['10 9 2 5 3 7 101 18', '3 4 1 2 8 5 6', '1 2 3 4 5 6', '9 7 5 3 1'], says: 'The numbers' }],
        measures: [{ name: 'longest' }],
      },
      init: (params) => ({ list: params.list.split(' ').map(Number), at: 0, ends: [], put: -1 }),
      step(state) {
        if (state.at >= state.list.length) return { ...state, put: -1 };
        const x = state.list[state.at];
        let low = 0;
        let high = state.ends.length;
        while (low < high) {
          const middle = (low + high) >> 1;
          if (state.ends[middle] < x) low = middle + 1;
          else high = middle;
        }
        const ends = [...state.ends];
        ends[low] = x;
        return { ...state, at: state.at + 1, ends, put: low };
      },
      measures: (state) => ({ longest: state.ends.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        c.font = '15px sans-serif';
        const wide = Math.min(60, (view.width - 24) / state.list.length);
        state.list.forEach((x, at) => {
          c.fillStyle = at === state.at - 1 ? view.look.accent : at < state.at ? view.look.dim : view.look.ink;
          c.fillText(String(x), 12 + at * wide, 40);
        });
        c.fillStyle = view.look.dim;
        c.font = '13px sans-serif';
        c.fillText('ends:', 12, 100);
        const step = Math.min(64, (view.width - 76) / state.ends.length);
        state.ends.forEach((x, k) => {
          c.fillStyle = k === state.put ? view.look.accent : view.look.inks[0];
          c.fillRect(70 + k * step, 80, step - 8, 32);
          c.fillStyle = view.look.ground;
          c.fillText(String(x), 80 + k * step, 101);
        });
        c.fillStyle = view.look.ink;
        c.fillText(`The longest so far: ${state.ends.length}`, 12, view.height - 16);
      },
      says: (state) => `ends is ${state.ends.join(', ')}.`,
    },
  },
  { title: 'Smallest ends', steps: 8, rate: 1, charts: ['longest'] },
);
```

**In practice.** Git can compare two versions of a file with patience diff. It takes the lines that stand exactly once in each, and keeps as many as it can that are in the same order in both. That is a longest rising run.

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
check('3, 4, 1', lambda: rising([3, 4, 1]), 2)
check('all the same', lambda: rising([7, 7, 7]), 1)
check('falling', lambda: rising([3, 2, 1]), 1)
check('in order', lambda: rising(list(range(50))), 50)
check('none', lambda: rising([]), 0)
import random
class Counted(int):
    looks = 0
    def __lt__(self, other):
        Counted.looks += 1
        return int(self) < int(other)
    def __gt__(self, other):
        Counted.looks += 1
        return int(self) > int(other)
    def __le__(self, other):
        Counted.looks += 1
        return int(self) <= int(other)
    def __ge__(self, other):
        Counted.looks += 1
        return int(self) >= int(other)
def looks():
    r = random.Random(5)
    Counted.looks = 0
    rising([Counted(r.randrange(10 ** 6)) for _ in range(600)])
    return Counted.looks
check('600 numbers, and not each compared with each before it', lambda: looks() < 60_000, True)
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
```python answer the-picture-left-in
from bisect import bisect_left


def rising(a):
    ends = []
    for x in a:
        at = bisect_left(ends, x)
        if at == len(ends):
            ends.append(x)
        else:
            ends[at] = x
        print('@bars ends', ends or [0])
    return len(ends)
```

## Follow the ends
`ends` is easy to get wrong in your head, so follow it on paper. Take 10, 9, 2, 5, 3, 7, 101, 18.

After each number, write `ends` as it is. A number larger than all of them goes on the end. Any other takes the place of the first one that is not smaller.

- Is `ends` at the end itself a rising run of the list?

> **Then.** Write the eight lists in `ENDS`. Then run it.

```python start ends.py
A = [10, 9, 2, 5, 3, 7, 101, 18]

ENDS = [
    [10],
]

print('you wrote', len(ENDS), 'lists')
```
```python tests
from bisect import bisect_left
def went():
    ends, all = [], []
    for x in A:
        at = bisect_left(ends, x)
        if at == len(ends):
            ends.append(x)
        else:
            ends[at] = x
        all.append(list(ends))
    return all
check('one list for each number', lambda: len(ENDS), 8)
check('each as it was', lambda: ENDS, went())
```
```done
Here the last, 2, 3, 7, 18, happens to be a run. Often it is not: with 3, 4, 1 it ends as 1, 4, and 1 comes after 4. Only its length is the answer.
```
```python answer
A = [10, 9, 2, 5, 3, 7, 101, 18]

ENDS = [[10], [9], [2], [2, 5], [2, 3], [2, 3, 7], [2, 3, 7, 101], [2, 3, 7, 18]]
```

## The run itself
To give the run and not only its length, the plain way is easier. For each place i, `best[i]` is the longest run that **ends at i**: one more than the best of the places before it with a smaller number. Keep beside it `came[i]`, the place it came from.

The longest run ends at the largest `best`. Walk back along `came` from there.

It is O(n²). For a few thousand numbers that is fine, and it is plainer to change.

> **Then.** Write `run_up(a)`: one longest rising run, as a list.

```python start run_up.py
def run_up(a):
    """One longest rising run of a."""
    return a[:1]


print(run_up([10, 9, 2, 5, 3, 7, 101, 18]))
```
```python tests
import random
from bisect import bisect_left
def length(a):
    ends = []
    for x in a:
        at = bisect_left(ends, x)
        ends[at:at + 1] = [x]
    return len(ends)
def fine(a):
    run = run_up(a)
    left = iter(a)
    if not all(x in left for x in run):
        return 'not numbers of the list, in the order they stand there'
    if not all(x < y for x, y in zip(run, run[1:])):
        return 'it does not rise at every step'
    return f'a rising run of {len(run)}'
check('eight numbers', lambda: fine([10, 9, 2, 5, 3, 7, 101, 18]), 'a rising run of 4')
check('3, 4, 1', lambda: run_up([3, 4, 1]), [3, 4])
check('all the same', lambda: fine([7, 7, 7]), 'a rising run of 1')
check('none', lambda: run_up([]), [])
r = random.Random(9)
many = [r.randrange(1000) for _ in range(300)]
check('300 at random', lambda: fine(many), f'a rising run of {length(many)}')
```
```done
The quick way for the length, the plain way when you need more. Knowing both lets you choose.
```
```python answer
def run_up(a):
    if not a:
        return []
    best, came = [1] * len(a), [-1] * len(a)
    for i in range(len(a)):
        for j in range(i):
            if a[j] < a[i] and best[j] + 1 > best[i]:
                best[i], came[i] = best[j] + 1, j
    at = max(range(len(a)), key=lambda i: best[i])
    out = []
    while at >= 0:
        out.append(a[at])
        at = came[at]
    return out[::-1]
```

## What this part gave you
- Three questions: what is a smaller case, what was the last choice, and in which order is it filled in?
- Remember what is worked out, or fill it in from the bottom up.
- Keep the choice beside the best, and walk back to see it.
- One row is often enough, if the loop goes the right way.
- One shape of table answers many questions, each with its own rule.

When trying everything is too slow, and the same smaller questions keep coming back, it is this.
