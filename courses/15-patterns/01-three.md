workspace: patterns | Parallel patterns
project: pat1 | 1 · Three to begin with
joins: gpus | GPUs

# Map: each one alone
A graphics card runs thousands of **threads** at once. That only helps when the work can be cut into pieces that do not wait for each other. A few ways of cutting come back in every parallel program. They are the **patterns** of this course.

The first is **map**: thread `i` reads place `i`, works on it, and writes place `i`. No thread needs another, so a million places take one **round**.

A round here is `together(n, thread, old)`: every thread sees what was there before the round, and gives the one number it writes.

![A round: every thread reads the list as it was, and writes its own place in the new one](figures/rounds.svg)

Run the example. Each thread takes its left neighbour's number, so the list moves one place right. A loop that wrote over the list as it went would smear the 7 along all of it instead.

```python example round.py
ROUNDS = 0


def together(n, thread, old):
    """One round of n threads. Thread i sees what was there before, and gives what it writes."""
    global ROUNDS
    ROUNDS += 1
    before = tuple(old)
    return [thread(i, before) for i in range(n)]


def from_the_left(i, old):
    return old[i - 1] if i > 0 else 0


numbers = [7, 1, 2, 3, 4]
print('in a round:', together(len(numbers), from_the_left, numbers), 'in', ROUNDS, 'round')

walked = list(numbers)
for i in range(1, len(walked)):
    walked[i] = walked[i - 1]
print('in a loop: ', walked)
```

A thread never sees what another writes in the same round. That is what lets them all go at once.

**In practice.** Work like this is called embarrassingly parallel. The pictures of an animated film can be made so: each is worked out on a different computer, and none waits for another.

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

## A thread may read anything
A thread is not held to one number. Here each dot of the picture is a colour, three numbers: red, green and blue. The thread still reads its own place and writes its own place, so it is still a map, and still one round.

The eye sees green as the brightest light and blue as the darkest. So a grey that looks as bright as a colour takes 299 thousandths of its red, 587 of its green and 114 of its blue.

> **Then.** Write the thread `grey(i, old)`: dot `i` as one grey, in whole numbers, rounded down.

```python start grey.py on
def grey(i, old):
    """What thread i writes: its colour (red, green, blue) as one grey, rounded down."""
    return old[i]


colours = [(255, 0, 0), (0, 255, 0), (0, 0, 255), (90, 120, 30)]
print('grey:', together(len(colours), grey, colours))
```
```python tests
check('pure red', lambda: grey(0, ((255, 0, 0),)), 76)
check('pure green is brighter', lambda: grey(0, ((0, 255, 0),)), 149)
check('pure blue is darker', lambda: grey(0, ((0, 0, 255),)), 29)
check('250 of green, by 587 thousandths: 146.75, rounded down', lambda: grey(0, ((0, 250, 0),)), 146)
check('thread 1 reads dot 1', lambda: grey(1, ((0, 0, 0), (90, 120, 30))), 100)
check('white stays white', lambda: grey(0, ((255, 255, 255),)), 255)
check('the four, in one round', lambda: together(4, grey, [(255, 0, 0), (0, 255, 0), (0, 0, 255), (90, 120, 30)]), [76, 149, 29, 100])
```
```done
Not a third of each: green counts five times as much as blue. The thread read three numbers and wrote one, and no thread waited for another.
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


def grey(i, old):
    r, g, b = old[i]
    return (299 * r + 587 * g + 114 * b) // 1000
```

## Two maps, or one
`fused(colours)` makes the picture grey and then brighter. It is right, and it takes **two** rounds. Between them the whole picture is written out, and read back in.

On a card that trip to memory costs far more than the sums. So two maps in a row are worth joining into one: a thread that does both, for one round.

```diagram
title: Two maps in a row, and the same two as one: each arrow is a round, a trip out to memory and back
a1[The picture, in memory]:::5 -- round 1: grey --> a2[Grey, written out]:::2
a2 -- round 2: brighter --> a3[The new picture]:::5
b1[The picture, in memory]:::5 -- one round: grey, then brighter --> b2[The new picture]:::5
```

> **Then.** Make `fused` give the same picture in one round.

```python start fused.py on
def fused(colours):
    """The colour dots as grey, half as bright again: in one round."""
    n = len(colours)
    return together(n, brighter, together(n, grey, colours))


ROUNDS = 0
print(fused(colours), 'in', ROUNDS, 'rounds')
```
```python tests
def _rounds(run):
    global ROUNDS
    ROUNDS = 0
    run()
    return ROUNDS


_colours = [(255, 0, 0), (0, 255, 0), (0, 0, 255), (90, 120, 30), (250, 250, 250)]
check('the same picture', lambda: fused(_colours), [114, 223, 43, 150, 255])
check('one round', lambda: _rounds(lambda: fused(_colours)), 1)
check('a thousand dots, one round', lambda: _rounds(lambda: fused([(10, 20, 30)] * 1000)), 1)
check('one dot', lambda: fused([(0, 100, 0)]), [87])
```
```done
One round, and the picture never went back to memory in between. Joining maps like this is called fusing them, and it is much of what makes a program for a card quick.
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


def grey(i, old):
    r, g, b = old[i]
    return (299 * r + 587 * g + 114 * b) // 1000


def fused(colours):
    return together(len(colours), lambda i, old: min(255, grey(i, old) * 3 // 2), colours)
```

# Reduce: many into one
A sum looks like work that has to wait: the total so far is needed for the next step. A thousand numbers, 999 steps, one after another.

But it does not matter in which order a sum is added up. So add the numbers **in pairs**, all pairs at once. A thousand become 500, then 250, and after 10 rounds one is left. That is **reduce**.

It works wherever the grouping does not matter: a sum, a product, the largest, the smallest. It fails for minus, since `(8 - 4) - 2` is not `8 - (4 - 2)`.

```sim
// A reduce in rounds, as `together` runs it: each round thread i joins places 2i and 2i + 1, and a last one alone goes on as it is.
// Watch each row be half the one above it. Make the list longer: the rounds grow by one only each time its length doubles.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'length', kind: 'number', default: 16, range: [2, 64, 1], says: 'How many numbers the list holds' },
          { name: 'largest', kind: 'flag', default: false, says: 'Join with the larger of two, instead of the sum' },
        ],
        measures: [{ name: 'left' }, { name: 'rounds' }],
      },
      init(params, seed) {
        let random = seed;
        const first = [];
        for (let k = 0; k < params.length; k += 1) {
          const [one, next] = drawn(random);
          random = next;
          first.push(1 + Math.floor(one * 9));
        }
        return { rows: [first], largest: params.largest };
      },
      step(state) {
        const now = state.rows.at(-1);
        if (now.length === 1) return state;
        const next = [];
        for (let i = 0; 2 * i < now.length; i += 1) next.push(2 * i + 1 < now.length ? (state.largest ? Math.max(now[2 * i], now[2 * i + 1]) : now[2 * i] + now[2 * i + 1]) : now[2 * i]);
        return { ...state, rows: [...state.rows, next] };
      },
      measures: (state) => ({ left: state.rows.at(-1).length, rounds: state.rows.length - 1 }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const n = state.rows[0].length;
        const wide = (view.width - 24) / n;
        // A long list has more rows: they are lower then, and end over the words.
        const tall = Math.min(34, (view.height - 40) / 7, (view.height - 38) / (Math.ceil(Math.log2(n)) + 1) - 4);
        c.font = '12px sans-serif';
        state.rows.forEach((row, round) => {
          const each = (n / row.length) * wide;
          row.forEach((value, at) => {
            const x = 12 + at * each;
            const y = 10 + round * (tall + 4);
            c.fillStyle = round === state.rows.length - 1 ? view.look.accent : view.look.inks[0];
            c.globalAlpha = round === state.rows.length - 1 ? 0.9 : 0.35;
            c.fillRect(x + 1, y, Math.min(each, n / row.length * wide) - 2, tall);
            c.globalAlpha = 1;
            if (each > 22) {
              c.fillStyle = view.look.ink;
              c.fillText(String(value), x + 5, y + tall / 2 + 4);
            }
          });
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const last = state.rows.at(-1);
        c.fillText(last.length === 1 ? `${n} numbers became one, ${last[0]}, in ${state.rows.length - 1} rounds.` : `Round ${state.rows.length - 1}: ${last.length} left.`, 12, view.height - 12);
      },
      says: (state) => `After ${state.rows.length - 1} rounds, ${state.rows.at(-1).length} left.`,
    },
  },
  { title: 'Many into one, in rounds', steps: 7, rate: 1, charts: ['left'] },
);
```

How many rounds a sum takes, one after another and in pairs:

| Numbers | One after another | In pairs |
|---:|---:|---:|
| 2 | 1 | 1 |
| 8 | 7 | 3 |
| 64 | 63 | 6 |
| 1000 | 999 | 10 |
| 1000000 | 999999 | 20 |

**In practice.** MapReduce uses both patterns to work through data on many computers. When the work allows it, each computer can add up its own share before sending the smaller results across the network.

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

## Which ops may be paired?
Your reduce joins in pairs. For a sum that gives what one after another gives. For minus it does not, as the first step printed.

Before you run anything, work out on paper what your reduce gives for `[8, 4, 2, 1, 9, 3, 6, 5]` with minus: the four pairs, then two, then one.

Then think about each op in the list. Which give the same answer in pairs as one after another, for any numbers?

```diagram
title: Four numbers joined in pairs, and one after another: the same answer only where the grouping does not matter
a[a] --> ab(a joined with b):::1
b[b] --> ab
c[c] --> cd(c joined with d):::1
d[d] --> cd
ab --> pairs[the two pairs joined]:::3
cd --> pairs
a2[a] --> ab2(a joined with b):::2
b2[b] --> ab2
ab2 -- then c --> abc(three joined):::2
abc -- then d --> chain[one after another]:::3
```

> **Then.** Write what you worked out in `PAIRS`, and the names of the ops that may be paired in `SAFE`.

```python start pairs.py on
PAIRS = None    # what reduce gives for 8, 4, 2, 1, 9, 3, 6, 5 with minus, worked out on paper
SAFE = set()    # choose from: 'sum', 'product', 'minus', 'largest', 'mean of two', 'join'
```
```python tests
check('decided', lambda: PAIRS is not None, True)
check('minus, in pairs', lambda: PAIRS, -2)
check('the ops that may be paired', lambda: sorted(SAFE), ['join', 'largest', 'product', 'sum'])
```
```done
-2, where one after another gives -22. Joining words may be paired too: it cares about order, and reduce keeps the order, but not about grouping. The mean of two cares about grouping, as the next step shows.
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


PAIRS = -2
SAFE = {'sum', 'product', 'largest', 'join'}
```

## The mean of means
Here is a mean made by reduce, from the mean of two. Run it: for four numbers it is right, and for five it is wrong.

Find out why on paper. Follow the five through the rounds. What happens to the one without a partner, and how much does it count for at the end?

> **Then.** Mend `mean` so that it is right for any count, still with reduce doing the work in rounds.

```python start mean.py on
def mean(numbers):
    """The mean of the numbers, by reduce."""
    return reduce(numbers, lambda a, b: (a + b) / 2)


print(mean([2, 4, 6, 8]), 'should be 5')
print(mean([1, 2, 3, 4, 5]), 'should be 3')
```
```python tests
def _rounds(run):
    global ROUNDS
    ROUNDS = 0
    run()
    return ROUNDS


check('four numbers', lambda: mean([2, 4, 6, 8]), 5.0)
check('five numbers', lambda: mean([1, 2, 3, 4, 5]), 3.0)
check('three numbers', lambda: mean([0, 0, 9]), 3.0)
check('one number', lambda: mean([7]), 7.0)
check('a thousand', lambda: mean(list(range(1000))), 499.5)
check('a thousand, added up in 10 rounds', lambda: _rounds(lambda: mean(list(range(1000)))), 10)
```
```done
The one without a partner skipped a round, so it was halved once less than the rest, and counted twice as much. With four, eight or any power of two every number is halved alike, which is why it hid. Add up in pairs, and divide once at the end.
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


PAIRS = -2
SAFE = {'sum', 'product', 'largest', 'join'}


def mean(numbers):
    return reduce(numbers, lambda a, b: a + b) / len(numbers)
```

# Scan: every total so far
A **scan** gives every total along the way: `[3, 1, 4, 1]` becomes `[3, 4, 8, 9]`. Each place seems to need the one before it. Is that a chain no card can cut?

It is not. In the first round, every place adds the place **1** to its left. In the second, the place **2** to its left, then 4, then 8. After each round a place holds the sum of twice as many numbers as before, so a thousand places are done in 10 rounds.

A place with nothing that far to its left keeps what it has.

Scan is how threads learn where to write. To keep only some of a list, scan the 1s and 0s that say which: the totals are the places.

```sim
// A scan in rounds: in each round every place adds the place 1 to its left, then 2, then 4, reading the row as it was before.
// Watch the bright places: each round, those far enough along take in twice as many numbers. Count the rounds as the list grows.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'length', kind: 'number', default: 8, range: [2, 32, 1], says: 'How many numbers the list holds' }],
        measures: [{ name: 'rounds' }, { name: 'done' }],
      },
      init(params, seed) {
        let random = seed;
        const first = [];
        for (let k = 0; k < params.length; k += 1) {
          const [one, next] = drawn(random);
          random = next;
          first.push(Math.floor(one * 10));
        }
        return { rows: [first], back: 1 };
      },
      step(state) {
        const now = state.rows.at(-1);
        if (state.back >= now.length) return state;
        const next = now.map((value, at) => (at >= state.back ? value + now[at - state.back] : value));
        return { ...state, rows: [...state.rows, next], back: state.back * 2 };
      },
      measures: (state) => ({ rounds: state.rows.length - 1, done: state.back >= state.rows[0].length ? 1 : 0 }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const n = state.rows[0].length;
        const wide = (view.width - 140) / n;
        // On a narrow phone the line under the rows goes in two.
        const foot = view.width < 332 ? 17 : 0;
        // A long list has more rows: they are lower then, and end over the words.
        const tall = Math.min(34, (view.height - 40) / 6.5, (view.height - 38 - foot) / (Math.ceil(Math.log2(n)) + 1) - 6);
        c.font = '12px sans-serif';
        state.rows.forEach((row, round) => {
          const y = 10 + round * (tall + 6);
          const back = 2 ** (round - 1);
          c.fillStyle = view.look.dim;
          c.fillText(round === 0 ? 'the list' : `adds ${back} back`, 12, y + tall / 2 + 4);
          row.forEach((value, at) => {
            const x = 120 + at * wide;
            const changed = round > 0 && at >= back;
            c.fillStyle = changed ? view.look.accent : view.look.inks[0];
            c.globalAlpha = changed ? 0.8 : 0.3;
            c.fillRect(x + 1, y, wide - 2, tall);
            c.globalAlpha = 1;
            if (wide > 20) {
              c.fillStyle = view.look.ink;
              c.fillText(String(value), x + 4, y + tall / 2 + 4);
            }
          });
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const done = state.back >= n;
        const said = done ? `Every total of ${n} places so far,\nin ${state.rows.length - 1} rounds.` : `Round ${state.rows.length - 1}: next, each adds\nthe place ${state.back} to its left.`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 12 - foot + 17 * at));
      },
      says: (state) => `After ${state.rows.length - 1} rounds the row is ${state.rows.at(-1).join(', ')}.`,
    },
  },
  { title: 'Every total so far, in rounds', steps: 6, rate: 1, charts: ['rounds'] },
);
```

**In practice.** Threads may each have a different amount to write. A scan of the amounts tells every thread where its part begins, so all can write at once, with no gaps. Libraries often call a scan a prefix sum.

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

## A round, by hand
After each round a place holds the sum of more numbers than before. Which ones exactly?

Take `[3, 1, 4, 1, 5, 9, 2, 6]` and a pencil. Write the eight places after the first round, when each adds the place 1 to its left, and after the second, when each adds the place 2 to its left. Do not run the scan to find out: the check runs the rounds itself.

> **Then.** Write the two lists, and in `HOLDS_5` the places of the numbers that place 5 holds the sum of after round two.

```python start rounds.py on
AFTER_ONE = []    # the eight places after the first round
AFTER_TWO = []    # and after the second
HOLDS_5 = []      # place 5 after round two is the sum of the numbers at these places
```
```python tests
def _round(old, step):
    return [old[i] + old[i - step] if i >= step else old[i] for i in range(len(old))]


_eight = [3, 1, 4, 1, 5, 9, 2, 6]
check('after the first round', lambda: AFTER_ONE, _round(_eight, 1))
check('after the second', lambda: AFTER_TWO, _round(_round(_eight, 1), 2))
check('what place 5 holds', lambda: sorted(HOLDS_5), [2, 3, 4, 5])
```
```done
After round two place 5 holds four numbers, places 2 to 5: twice as many as after round one. Round three adds the four before those, and then it holds all six.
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


AFTER_ONE = [3, 4, 5, 5, 6, 14, 11, 8]
AFTER_TWO = [3, 4, 8, 9, 11, 19, 17, 22]
HOLDS_5 = [2, 3, 4, 5]
```

## Where each one writes
Mark the numbers to keep with 1 and the rest with 0: `[1, 0, 1, 1, 0, 1]`. A kept one has to know where to go. That is how many kept ones come **before** it, not counting itself: `[0, 1, 1, 2, 3, 3]`.

That is a scan without its own number in it, called an exclusive scan. You need not write another scan. One more round will do, and as before every place is written through `together`.

![Keep only some: the marks, how many kept ones come before each, and where each is written](figures/keep.svg)

> **Then.** Write `before(numbers)`: for each place, the total of all the places before it.

```python start before.py on
def before(numbers):
    """For each place, the total of all the places before it: [3, 1, 4] gives [0, 3, 4]."""
    return scan(numbers)


print(before([1, 0, 1, 1, 0, 1]))
```
```python tests
def _rounds(run):
    global ROUNDS
    ROUNDS = 0
    run()
    return ROUNDS


check('three numbers', lambda: before([3, 1, 4]), [0, 3, 4])
check('the marks', lambda: before([1, 0, 1, 1, 0, 1]), [0, 1, 1, 2, 3, 3])
check('one number', lambda: before([5]), [0])
check('a thousand ones', lambda: before([1] * 1000), list(range(1000)))
check('a thousand take a scan and one round more', lambda: _rounds(lambda: before([1] * 1000)), 11)
```
```done
Eleven rounds: the scan, and one round that takes each place's own number away, or moves every total one place on. With it a list keeps only some of its numbers: each kept one is written to the place this says.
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


AFTER_ONE = [3, 4, 5, 5, 6, 14, 11, 8]
AFTER_TWO = [3, 4, 8, 9, 11, 19, 17, 22]
HOLDS_5 = [2, 3, 4, 5]


def before(numbers):
    totals = scan(numbers)
    return together(len(totals), lambda i, old: totals[i] - numbers[i], totals)
```

# On your own: the lowest an account stood
This part ends with only the machine given: `together`, and its count of rounds. The rest is yours.

A list holds what went into an account and out of it, day by day: `[50, -80, 20, -10]`. The account begins at 0.

Write two things:

- `stood(amounts)`: what the account stood at after each day. That is a scan.
- `report(amounts)`: a pair, the lowest it stood after any day, and on how many days it stood below zero. That is a map, to mark those days, and a reduce for each of the two.

Every round goes through `together`. So a thousand days take about thirty rounds, and not a thousand.

```diagram
title: The account as patterns: a scan, a map, and a reduce for each answer
days[What went in and out, day by day]:::5 -- scan --> stood[What it stood at after each day]:::1
stood -- map: 1 where below zero --> marks[Marks, 1 or 0]:::2
marks -- reduce: add --> below(Days below zero):::3
stood -- reduce: the smaller --> lowest(The lowest it stood):::3
```

**In practice.** A scan can check whether parentheses balance. Count one for each opening parenthesis and take one away for each closing one. The running total must never fall below zero and must end at zero.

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
The lowest was -30, and it was below zero on three days of four. A scan, a map and two reduces, in about thirty rounds for a thousand days: most parallel programs are these three, put together.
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

    def reach(i, old):
        return old[i] + old[i - step] if i >= step else old[i]

    while step < len(now):
        now = together(len(now), reach, now)
        step *= 2
    return now


def reduce(numbers, op):
    now = list(numbers)

    def pair(i, old):
        if 2 * i + 1 < len(old):
            return op(old[2 * i], old[2 * i + 1])
        return old[2 * i]

    while len(now) > 1:
        now = together((len(now) + 1) // 2, pair, now)
    return now[0]


def report(amounts):
    each = stood(amounts)
    below = together(len(each), lambda i, old: 1 if old[i] < 0 else 0, each)
    return (reduce(each, min), reduce(below, lambda a, b: a + b))
```

## Both answers in one reduce
Your report walks over the days more than once. A scan of a thousand days takes 10 rounds, and each reduce 10 more. But both reduces read the same days.

A reduce may join pairs of anything, not only numbers: a pair of the lowest so far and the days below zero so far is joined with another such pair just as well.

> **Then.** Write `quicker(amounts)`: the same pair as `report`, in at most 21 rounds for a thousand days.

```python start quicker.py on
def quicker(amounts):
    """The same as report: the lowest it stood, and on how many days below zero. In fewer rounds."""
    return report(amounts)


ROUNDS = 0
print(quicker([1, -2] * 500), 'in', ROUNDS, 'rounds')
```
```python tests
def _rounds(run):
    global ROUNDS
    ROUNDS = 0
    run()
    return ROUNDS


_plain = together
_last = []


def together(n, thread, old):
    _last[:] = [_plain(n, thread, old)]
    return _last[0]


def _out_of_the_last_round(amounts):
    quicker(amounts)
    return [tuple(one) for one in _last[0]]


_eight = [3, -5, 4, -6, 1, 1, 1, 1]
_many = [1, -2] * 500
check('four days', lambda: tuple(quicker([50, -80, 20, -10])), (-30, 3))
check('never below zero', lambda: tuple(quicker([5, 5, -3, 1, 1, 1, 1, 1])), (5, 0))
check('one day', lambda: tuple(quicker([-7])), (-7, 1))
check('a day at exactly zero is not below it', lambda: tuple(quicker([10, -10, 5])), (0, 0))
check('eight days', lambda: tuple(quicker(_eight)), (-4, 5))
check('a thousand days', lambda: tuple(quicker(_many)), (-500, 998))
check('a thousand days in 20 or 21 rounds', lambda: 20 <= _rounds(lambda: quicker(_many)) <= 21)
check('eight days in 6 or 7 rounds', lambda: 6 <= _rounds(lambda: quicker(_eight)) <= 7)
check('both answers come out of the last round', lambda: _out_of_the_last_round(_many), [(-500, 998)])
```
```done
A third fewer rounds, from one reduce of pairs. It is worth asking of any program: which walks over the same data, and could go as one?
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

    def reach(i, old):
        return old[i] + old[i - step] if i >= step else old[i]

    while step < len(now):
        now = together(len(now), reach, now)
        step *= 2
    return now


def reduce(numbers, op):
    now = list(numbers)

    def pair(i, old):
        if 2 * i + 1 < len(old):
            return op(old[2 * i], old[2 * i + 1])
        return old[2 * i]

    while len(now) > 1:
        now = together((len(now) + 1) // 2, pair, now)
    return now[0]


def report(amounts):
    each = stood(amounts)
    below = together(len(each), lambda i, old: 1 if old[i] < 0 else 0, each)
    return (reduce(each, min), reduce(below, lambda a, b: a + b))


def quicker(amounts):
    each = stood(amounts)
    marked = together(len(each), lambda i, old: (old[i], 1 if old[i] < 0 else 0), each)
    return reduce(marked, lambda a, b: (min(a[0], b[0]), a[1] + b[1]))
```

## What this part gave you
Three patterns, and the rounds each one costs. A **map** is one round, however long the list. A **reduce** is as many rounds as the list can be halved, for any op that does not care how its numbers are grouped. A **scan** is as many again, and gives every total along the way.

The rounds each pattern takes, for lists of each length:

| Length | Map | Reduce | Scan |
|---:|---:|---:|---:|
| 8 | 1 | 3 | 3 |
| 64 | 1 | 6 | 6 |
| 1000 | 1 | 10 | 10 |
| 1000000 | 1 | 20 | 20 |

The account needed all three, and then one reduce fewer, once two answers went as a pair. Most parallel programs are made of these few pieces, put together with care for what each round costs.

The next parts of this course, on moving things, putting them in order and tables, are not written yet.
