workspace: dsa | Data structures and algorithms
project: dsa2 | 2 · Lists

# What a list is
## One piece of memory
A list lies in memory **in one piece**, one thing after another. That is its strength and its weakness.

- To get the thing at place 5,000 nothing is searched. Its address is the start plus 5,000 steps: **O(1)**.
- To put something at the front, everything else has to move one place along: **O(n)**.

`list.insert(0, x)` looks harmless, and moves the whole list each time.

Run it and watch the bars: everything from the new one’s place on has to move one along.

Step it: a place is added at the end, then each one from the back moves one along, until the place for the new one is free.

```sim
// Putting one in at a place of a list: everything from there on moves one along, the last first, so nothing is written over before it has moved.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'size', kind: 'number', default: 8, range: [2, 16, 1], says: 'How many the list holds' },
          { name: 'at', kind: 'number', default: 2, range: [0, 16, 1], says: 'Where the new one goes' },
        ],
        measures: [{ name: 'moves' }],
      },
      init(params) {
        const list = Array.from({ length: params.size }, (_, n) => 2 + ((n * 5) % 9));
        const at = Math.min(params.at, params.size);
        return { list: [...list, null], at, now: params.size, moves: 0, done: false };
      },
      step(state) {
        if (state.done) return state;
        const list = [...state.list];
        if (state.now > state.at) {
          list[state.now] = list[state.now - 1];
          return { ...state, list, now: state.now - 1, moves: state.moves + 1 };
        }
        list[state.at] = 12;
        return { ...state, list, done: true };
      },
      measures: (state) => ({ moves: state.moves }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const n = state.list.length;
        const wide = (view.width - 24) / n;
        state.list.forEach((value, at) => {
          const x = 12 + at * wide + 2;
          if (value === null) {
            c.strokeStyle = view.look.dim;
            c.strokeRect(x, view.height - 100, wide - 4, 60);
            return;
          }
          const tall = ((view.height - 90) * value) / 12;
          c.fillStyle = state.done && at === state.at ? view.look.tints.green : !state.done && at === state.now ? view.look.accent : at > state.now ? view.look.inks[0] : view.look.faint;
          c.fillRect(x, view.height - 40 - tall, wide - 4, tall);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(state.done ? `In at place ${state.at}, after ${state.moves} moves` : `Moving place ${state.now - 1} to ${state.now}`, 12, view.height - 14);
      },
      says: (state) => `${state.moves} moves so far.`,
    },
  },
  { title: 'Making room', steps: 20, rate: 3 },
);
```

**In practice.** A text editor that kept its text so would move all of it for each letter typed at the beginning. Emacs avoids it with a gap buffer: it keeps the free room where you are typing, and not at the end.

> **Try it.** Write `insert(a, at, x)` with no help from Python's own. Its first line adds the place at the end. Move things along, **from the back**, then put x in.

```python start insert.py
def insert(a, at, x):
    """Puts x at place `at`; all from there on move one along."""
    a.append(0)
    # from the last place down to the one after `at`: take the one before it
    print('@bars list', a, at)


a = [5, 3, 8, 6]
insert(a, 0, 9)
insert(a, 2, 1)
print(a)
```
```python tests
def after(a, at, x):
    insert(a, at, x)
    return a
check('at the front', lambda: after([1, 2, 3], 0, 9), [9, 1, 2, 3])
check('in the middle', lambda: after([1, 2, 3], 1, 9), [1, 9, 2, 3])
check('at the end', lambda: after([1, 2, 3], 3, 9), [1, 2, 3, 9])
check('into none', lambda: after([], 0, 9), [9])
```
```done
From the back, or the first one moved writes over all the rest.
```
```python answer
def insert(a, at, x):
    a.append(0)
    for i in range(len(a) - 1, at, -1):
        a[i] = a[i - 1]
    a[at] = x
```
```python answer the-picture-left-in
def insert(a, at, x):
    a.append(0)
    for i in range(len(a) - 1, at, -1):
        a[i] = a[i - 1]
    a[at] = x
    print('@bars list', a, at)
```

## Taking one out
Taking a thing out of the middle is the same work the other way round. Everything after it moves one place **towards the front**, and the last place is let go.

This time the order of the moves is turned round too. Think about which one is written over first, and whether it is still needed.

> **Then.** Write `remove(a, at)`, which takes out the thing at place `at` and gives it back. Move the others yourself, and end with `a.pop()` to let the last place go.

```python start remove.py
def remove(a, at):
    """Takes out a[at] and gives it back; all after it move one towards the front."""
    taken = a[at]
    a.pop()
    return taken


a = [5, 3, 8, 6]
print(remove(a, 1), a)
```
```python tests
def after(a, at):
    taken = remove(a, at)
    return taken, a
check('from the middle', lambda: after([5, 3, 8, 6], 1), (3, [5, 8, 6]))
check('from the front', lambda: after([5, 3, 8, 6], 0), (5, [3, 8, 6]))
check('from the end', lambda: after([5, 3, 8, 6], 3), (6, [5, 3, 8]))
check('the only one', lambda: after([7], 0), (7, []))
```
```done
From the front this time, since each place is filled from the one after it before that one moves. Taking out of the front is O(n) too.
```
```python answer
def remove(a, at):
    taken = a[at]
    for i in range(at, len(a) - 1):
        a[i] = a[i + 1]
    a.pop()
    return taken
```

## On paper first
Follow your own `insert` by hand, as the machine would. Take `a = [5, 3, 8, 6]` and `insert(a, 1, 9)`.

Without running it, write down the list as it is after **every line that changes it**: after the `append`, after each move, and after the 9 is put in.

- The `append` adds a 0 at the end.
- How many moves are there? Which places do they write?

> **Then.** Write the lists in `STATES`, the first one done for you. Check my answer says whether you were right.

```python start states.py
STATES = [
    [5, 3, 8, 6, 0],
]

print('you wrote', len(STATES), 'lists:')
for one in STATES:
    print(one)
```
```python tests
def went():
    a, seen = [5, 3, 8, 6], []
    a.append(0)
    seen.append(list(a))
    for i in range(len(a) - 1, 1, -1):
        a[i] = a[i - 1]
        seen.append(list(a))
    a[1] = 9
    seen.append(list(a))
    return seen
check('as many lists as it went through', lambda: len(STATES), len(went()))
for n in range(5):
    check(f'list {n + 1}, as it was after that line', lambda: STATES[n:n + 1] == went()[n:n + 1])
```
```done
Three moves for a list of four, at place 1. Each move copies one place into the next, so for a moment one number is there twice.
```
```python answer
STATES = [
    [5, 3, 8, 6, 0],
    [5, 3, 8, 6, 6],
    [5, 3, 8, 8, 6],
    [5, 3, 3, 8, 6],
    [5, 9, 3, 8, 6],
]
```

# Two fingers
## A pair that adds up
The list is in order. Which two numbers in it add up to the target?

Trying every pair is O(n²). Instead put a finger at each end and add what they point at.

- Too small? Only moving the **left** finger on can make it larger.
- Too large? Only moving the **right** finger back can make it smaller.

Each step rules out one number for good, so there are at most n steps.

Step it: the sum of the two is too small, and the left finger moves on; too large, and the right one moves back.

```sim
// Two fingers on a sorted list, closing in on a pair that adds up to the target: each look rules out one number for good.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'size', kind: 'number', default: 16, range: [4, 32, 1], says: 'How many numbers the list holds' },
          { name: 'there', kind: 'flag', default: true, says: 'Whether some pair adds up to the target' },
        ],
        measures: [{ name: 'looks' }],
      },
      init(params, seed) {
        let random = seed;
        const list = [];
        let at = 0;
        for (let n = 0; n < params.size; n += 1) {
          const [gap, next] = drawn(random);
          random = next;
          at += 1 + Math.floor(gap * 5);
          list.push(at);
        }
        const [pick] = drawn(random);
        const a = Math.floor(pick * (params.size - 1));
        const target = params.there ? list[a] + list[params.size - 1 - Math.floor(a / 2)] : 2 * list[params.size - 1] + 1;
        return { list, target, left: 0, right: params.size - 1, looks: 0, found: false };
      },
      step(state) {
        if (state.found || state.left >= state.right) return state;
        const now = state.list[state.left] + state.list[state.right];
        const looks = state.looks + 1;
        if (now === state.target) return { ...state, looks, found: true };
        return now < state.target ? { ...state, looks, left: state.left + 1 } : { ...state, looks, right: state.right - 1 };
      },
      measures: (state) => ({ looks: state.looks }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const n = state.list.length;
        const wide = (view.width - 24) / n;
        const top = state.list[n - 1];
        state.list.forEach((value, at) => {
          const tall = ((view.height - 80) * value) / top;
          const finger = at === state.left || at === state.right;
          c.fillStyle = finger ? (state.found ? view.look.tints.green : view.look.accent) : at > state.left && at < state.right ? view.look.inks[0] : view.look.faint;
          c.fillRect(12 + at * wide + 1, view.height - 40 - tall, Math.max(1, wide - 2), tall);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const sum = state.list[state.left] + state.list[state.right];
        const said = state.found ? `${state.list[state.left]} + ${state.list[state.right]} = ${state.target}, in ${state.looks} looks` : state.left >= state.right ? `No pair adds up to ${state.target}: ${state.looks} looks` : `Looking for ${state.target}: ${state.list[state.left]} + ${state.list[state.right]} = ${sum}`;
        c.fillText(said, 12, view.height - 14);
      },
      says: (state) => `${state.looks} looks, the fingers at ${state.left} and ${state.right}.`,
    },
  },
  { title: 'Two fingers', steps: 32, rate: 3 },
);
```

**In practice.** Databases match two sorted tables in a similar way. One finger goes down each table, and the one at the smaller value moves on. This is called a sort-merge join.

> **Try it.** Write it. Give back the two places, or `None` where no pair fits. Print the bars as you go, and watch the fingers close in.

```python start two_fingers.py
def pair(a, target):
    """The places of two numbers of a sorted list that add up to target."""
    left, right = 0, len(a) - 1
    while left < right:
        print('@bars list', a, left, right)
        # add the two, and move one finger
        break
    return None


print(pair([1, 3, 4, 6, 8, 11], 10))
```
```python tests
def places(a, target):
    # The two places may be given as a list too.
    found = pair(a, target)
    return tuple(found) if isinstance(found, list) else found
check('1, 3, 4, 6, 8, 11 for 10', lambda: places([1, 3, 4, 6, 8, 11], 10), (2, 3))
check('the two at the ends', lambda: places([1, 5, 9], 10), (0, 2))
check('where there is none', lambda: places([1, 2, 4], 100), None)
check('a number is not used twice', lambda: places([5, 6], 10), None)
class Looked(list):
    """A list that counts how many of its numbers were looked at."""
    looks = 0
    def __getitem__(self, at):
        got = list.__getitem__(self, at)
        self.looks += len(got) if isinstance(at, slice) else 1
        return got
    def __iter__(self):
        for one in list.__iter__(self):
            self.looks += 1
            yield one
    def __contains__(self, x):
        self.looks += len(self)
        return list.__contains__(self, x)
def quick():
    global print
    a = Looked(range(1000))
    # Quietly: a list this long is not to be printed at each step.
    print = lambda *_, **__: None
    try:
        pair(a, 100_000)
    finally:
        del print
    # Two fingers look some 2,000 to 6,000 times, halving up to some 80,000, and every pair half a million or more.
    return a.looks <= 200_000
check('1,000 numbers, without trying every pair', quick)
```
```done
Because the list is in order, one look tells you about many pairs at once. Order is worth something.
```
```python answer
def pair(a, target):
    left, right = 0, len(a) - 1
    while left < right:
        now = a[left] + a[right]
        if now == target:
            return (left, right)
        if now < target:
            left += 1
        else:
            right -= 1
    return None
```
```python answer the-picture-left-in
def pair(a, target):
    left, right = 0, len(a) - 1
    while left < right:
        print('@bars list', a, left, right)
        now = a[left] + a[right]
        if now == target:
            return (left, right)
        if now < target:
            left += 1
        else:
            right -= 1
    return None
```
```python answer as-a-list
def pair(a, target):
    left, right = 0, len(a) - 1
    while left < right:
        print('@bars list', a, left, right)
        if a[left] + a[right] == target:
            return [left, right]
        elif a[left] + a[right] < target:
            left += 1
        elif a[left] + a[right] > target:
            right -= 1
```
```python answer halving-for-the-other
def pair(a, target):
    for i in range(len(a)):
        low, high = i + 1, len(a)
        while low < high:
            middle = (low + high) // 2
            if a[i] + a[middle] == target:
                return i, middle
            if a[i] + a[middle] < target:
                low = middle + 1
            else:
                high = middle
    return None
```
```python fails every-pair
def pair(a, target):
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] + a[j] == target:
                return i, j
    return None
```

## Three that add up
Now three numbers that add up to the target. Three loops find them in O(n³), as `triple` does below. It is right, and on 800 numbers it tries 85 million threes.

You have a way to find **two** that add up in one pass. So fix the first number, and look for the other two in what comes after it.

- That is one pass of two fingers for each first number: O(n²).
- The three must be at three different places.

> **Then.** Make `triple` answer for 800 numbers within 0.6 seconds, with one loop and two fingers inside it.

```python start triple.py
import time


def triple(a, target):
    """Whether three numbers at three places of a sorted list add up to target."""
    n = len(a)
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                if a[i] + a[j] + a[k] == target:
                    return True
    return False


evens = list(range(0, 800, 2))
began = time.perf_counter()
print(triple(evens, 1001), 'in', round(time.perf_counter() - began, 2), 's')
```
```python tests
check('-4, -1, -1, 0, 1, 2 for 0', lambda: triple([-4, -1, -1, 0, 1, 2], 0), True)
check('1, 2, 4 for 7', lambda: triple([1, 2, 4], 7), True)
check('1, 2, 4 for 8', lambda: triple([1, 2, 4], 8), False)
check('no number twice', lambda: triple([2, 5, 9], 15), False)
check('two numbers are not three', lambda: triple([5, 10], 15), False)
check('1, 2, 4 for no target but 7', lambda: [target for target in range(14) if triple([1, 2, 4], target)], [7])
def quick():
    # Half of them first, a quarter of the work in a quarter of the time: one that is far too slow is found out there.
    for n, most in ((400, 0.15), (800, 0.6)):
        evens = list(range(0, 2 * n, 2))
        began = time.perf_counter()
        found = triple(evens, 2 * n + 1)
        if found is not False or time.perf_counter() - began >= most:
            return False
    return True
check('800 numbers within 0.6 seconds', quick)
```
```done
n passes of n steps: O(n²). One idea you know, used inside a loop, is often the whole of a better way.
```
```python answer
import time


def triple(a, target):
    n = len(a)
    for i in range(n):
        left, right = i + 1, n - 1
        while left < right:
            now = a[i] + a[left] + a[right]
            if now == target:
                return True
            if now < target:
                left += 1
            else:
                right -= 1
    return False
```
```python answer with-a-set
import time


def triple(a, target):
    for i in range(len(a)):
        seen = set()
        for x in a[i + 1:]:
            if target - a[i] - x in seen:
                return True
            seen.add(x)
    return False
```
```python fails one-place-twice
import time


def triple(a, target):
    n = len(a)
    for i in range(n):
        left, right = i + 1, n - 1
        while left <= right:
            now = a[i] + a[left] + a[right]
            if now == target:
                return True
            if now < target:
                left += 1
            else:
                right -= 1
    return False
```

# A window that slides
## Neighbours that share
What is the largest sum of three neighbours in a list?

You could add up three numbers at every place. But two windows side by side share almost everything. So keep the sum, **add the one that comes in and take away the one that goes out**.

For a window of 3 it hardly matters. For one of 10,000 it is 10,000 times less work.

This is how a moving average is made, and how a network counts the requests of the last minute.

Step it: at each move one number comes in on the right and one goes out on the left, and the sum changes by their difference alone.

```sim
// A window of k neighbours slides along a list: one comes in, one goes out, and the sum is kept, never added up again.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'k', kind: 'number', default: 3, range: [1, 8, 1], says: 'How many neighbours the window holds' }],
        measures: [{ name: 'sum' }, { name: 'best' }],
      },
      init(params) {
        const list = [2, 1, 5, 1, 3, 2, 9, 1, 4, 6, 2, 7, 3, 1, 8, 2];
        const sum = list.slice(0, params.k).reduce((a, b) => a + b, 0);
        return { list, k: params.k, end: params.k, sum, best: sum, bestAt: 0 };
      },
      step(state) {
        if (state.end >= state.list.length) return state;
        const sum = state.sum + state.list[state.end] - state.list[state.end - state.k];
        const better = sum > state.best;
        return { ...state, end: state.end + 1, sum, best: better ? sum : state.best, bestAt: better ? state.end - state.k + 1 : state.bestAt };
      },
      measures: (state) => ({ sum: state.sum, best: state.best }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two.
        const foot = view.width < 400 ? 17 : 0;
        const n = state.list.length;
        const wide = (view.width - 24) / n;
        const from = state.end - state.k;
        state.list.forEach((value, at) => {
          const tall = ((view.height - 100) * value) / 9;
          c.fillStyle = at >= from && at < state.end ? view.look.accent : at >= state.bestAt && at < state.bestAt + state.k ? view.look.tints.green : view.look.faint;
          c.fillRect(12 + at * wide + 2, view.height - 60 - tall, wide - 4, tall);
        });
        c.strokeStyle = view.look.ink;
        c.strokeRect(12 + from * wide, view.height - 60 - (view.height - 100) - 6, state.k * wide, view.height - 100 + 12);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = `The window holds ${state.sum};\nthe best so far, in green, ${state.best}`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 20 - foot + 17 * at));
      },
      says: (state) => `The window from ${state.end - state.k} holds ${state.sum}; the best is ${state.best}.`,
    },
  },
  { title: 'A sliding window', steps: 16, rate: 2, charts: ['sum'] },
);
```

**In practice.** Daily counts of an illness often dip at weekends, when fewer cases are reported. A window of seven days holds every day of the week once, so its average does not dip. Charts of such counts are often drawn so.

> **Try it.** Write `best(a, k)`: the largest sum of k neighbours. Use one loop, and no `sum` inside it.

```python start window.py
def best(a, k):
    now = sum(a[:k])          # the first window
    most = now
    for i in range(k, len(a)):
        # a[i] comes in; which one goes out?
        print('@bars list', a, *range(i - k + 1, i + 1))
    return most


print(best([2, 1, 5, 1, 3, 2, 9, 1], 3))
```
```python tests
check('three of eight', lambda: best([2, 1, 5, 1, 3, 2, 9, 1], 3), 14)
check('one', lambda: best([4, 7, 2], 1), 7)
check('all of them', lambda: best([4, 7, 2], 3), 13)
check('below nothing', lambda: best([-4, -1, -7], 2), -5)
check('the largest at the very end', lambda: best([1, 2, 3, 4], 2), 7)
class Looked(list):
    """A list that counts how many of its numbers were looked at."""
    looks = 0
    def __getitem__(self, at):
        got = list.__getitem__(self, at)
        self.looks += len(got) if isinstance(at, slice) else 1
        return got
    def __iter__(self):
        for one in list.__iter__(self):
            self.looks += 1
            yield one
def slides():
    global print
    a = Looked(range(1000))
    # Quietly: a list this long is not to be printed at each step.
    print = lambda *_, **__: None
    try:
        most = best(a, 200)
    finally:
        del print
    # One in and one out looks some 2,000 to 4,000 times, and adding up each window 160,000.
    return most == sum(range(800, 1000)) and a.looks <= 20_000
check('a window of 200, not added up afresh at each place', slides)
```
```done
One in, one out. The window may even grow and shrink as it goes: that is the next lesson.
```
```python answer
def best(a, k):
    now = sum(a[:k])
    most = now
    for i in range(k, len(a)):
        now += a[i] - a[i - k]
        most = max(most, now)
    return most
```
```python answer the-picture-left-in
def best(a, k):
    now = sum(a[:k])
    most = now
    for i in range(k, len(a)):
        now += a[i] - a[i - k]
        most = max(most, now)
        print('@bars list', a, *range(i - k + 1, i + 1))
    return most
```
```python answer step-by-step
def best(a, k):
    now = 0
    for i in range(k):
        now = now + a[i]
    most = now
    for start in range(1, len(a) - k + 1):
        now = now - a[start - 1]
        now = now + a[start + k - 1]
        if now > most:
            most = now
    return most
```
```python fails last-forgotten
def best(a, k):
    now = sum(a[:k])
    most = now
    for i in range(k, len(a) - 1):
        now += a[i] - a[i - k]
        most = max(most, now)
    return most
```
```python fails added-up-afresh
def best(a, k):
    most = sum(a[:k])
    for i in range(k, len(a)):
        most = max(most, sum(a[i - k + 1:i + 1]))
    return most
```

## One in, the wrong one out
`averages` gives the average of every window of k neighbours. It slides as `best` does, and it has a mistake in it.

The numbers it prints look like averages, and that is the danger. Work out the first two by hand, and compare.

- Which place has just left the window when `a[i]` comes in?
- Try it with k = 1, where the answer is plain.

> **Then.** Find the mistake and mend it.

```python start averages.py
def averages(a, k):
    """The average of each k neighbours, from the first window to the last."""
    now = sum(a[:k])
    out = [now / k]
    for i in range(k, len(a)):
        now += a[i] - a[i - k + 1]
        out.append(now / k)
    return out


print(averages([1, 2, 3, 4, 5], 2))
print(averages([10, 0, 10, 0, 10, 0], 3))
```
```python tests
check('pairs of 1 to 5', lambda: averages([1, 2, 3, 4, 5], 2), [1.5, 2.5, 3.5, 4.5])
check('threes', lambda: averages([10, 0, 10, 0, 10, 0], 3), [20 / 3, 10 / 3, 20 / 3, 10 / 3])
check('one at a time', lambda: averages([4, 7, 1], 1), [4, 7, 1])
check('one window', lambda: averages([4, 7, 1], 3), [4])
```
```done
`a[i - k]`: the window was `a[i - k]` up to `a[i - 1]`, and its first one is the one to go. An edge one place out is the commonest mistake there is.
```
```python answer
def averages(a, k):
    now = sum(a[:k])
    out = [now / k]
    for i in range(k, len(a)):
        now += a[i] - a[i - k]
        out.append(now / k)
    return out
```

## Count, do not look again
The same window works for counting. Here is a string of 300,000 letters, the four letters of DNA. How many stretches of 30,000 letters hold at least 7,600 Gs?

`rich` cuts out each window and counts it afresh. It is right, and reads eight thousand million letters to do it. The check gives it a string twice as long, 600,000 letters, and windows of 60,000.

- What changes in the count when the window moves on by one?
- Only two letters: the one that comes in and the one that goes out.

> **Then.** Make `rich` count with one pass. The check allows a second and a half.

```python start rich.py
import random
import time


def rich(text, k, need):
    """How many windows of k letters hold at least `need` Gs."""
    count = 0
    for i in range(len(text) - k + 1):
        if text[i:i + k].count('G') >= need:
            count += 1
    return count


r = random.Random(7)
dna = ''.join(r.choice('ACGT') for _ in range(300_000))
began = time.perf_counter()
print(rich(dna, 30_000, 7_600), 'windows, in', round(time.perf_counter() - began, 2), 's')
```
```python tests
check('a short one', lambda: rich('GAGGTA', 3, 2), 3)
check('none rich enough', lambda: rich('ACTA', 2, 1), 0)
check('the whole', lambda: rich('GGG', 3, 3), 1)
check('only the last window', lambda: rich('AATG', 2, 1), 1)
def quick():
    # A sixth of the letters first, in a sixth of the time: one that is far too slow is found out there.
    began = time.perf_counter()
    rich('ACGT' * 25_000, 50_000, 12_500)
    if time.perf_counter() - began >= 0.25:
        return False
    r = random.Random(7)
    dna = ''.join(r.choice('ACGT') for _ in range(600_000))
    began = time.perf_counter()
    found = rich(dna, 60_000, 15_100)
    return found == 22814 and time.perf_counter() - began < 1.5
check('600,000 letters within a second and a half', quick)
```
```done
The count was never lost, only changed by one at each end. Whatever can be added and taken away can slide.
```
```python answer
import random
import time


def rich(text, k, need):
    now = text[:k].count('G')
    count = 1 if now >= need else 0
    for i in range(k, len(text)):
        now += (text[i] == 'G') - (text[i - k] == 'G')
        if now >= need:
            count += 1
    return count
```
```python fails last-forgotten
import random
import time


def rich(text, k, need):
    now = text[:k].count('G')
    count = 1 if now >= need else 0
    for i in range(k, len(text) - 1):
        now += (text[i] == 'G') - (text[i - k] == 'G')
        if now >= need:
            count += 1
    return count
```

# A window that breathes
## Grow on the right, shrink on the left
How long is the longest stretch of a word with no letter twice? In `abcabcbb` it is 3.

Let the window grow on the right, one letter at a time. When the new letter is in it already, **shrink it from the left** until it is not.

There is a loop inside a loop, and yet it is O(n). Each letter comes in once and goes out at most once. That is 2n moves, however they are spread.

Step it: the right end takes a letter each step. When that letter is in the window already, the left end walks on until it is not.

```sim
// A window over a word grows on the right and shrinks on the left, so that no letter is in it twice; the longest it has been is kept.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'word', kind: 'choice', default: 'abcabcbb', options: ['abcabcbb', 'pwwkew', 'abba', 'algorithms', 'bbbbb'], says: 'The word the window runs over' }],
        measures: [{ name: 'length' }, { name: 'longest' }],
      },
      init: (params) => ({ word: params.word, left: 0, right: -1, longest: 0, shrinking: false }),
      step(state) {
        const next = state.right + 1;
        if (next >= state.word.length) return { ...state, shrinking: false };
        const inside = state.word.slice(state.left, next);
        if (inside.includes(state.word[next])) return { ...state, left: state.left + 1, shrinking: true };
        const right = next;
        return { ...state, right, longest: Math.max(state.longest, right - state.left + 1), shrinking: false };
      },
      measures: (state) => ({ length: Math.max(0, state.right - state.left + 1), longest: state.longest }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const n = state.word.length;
        const wide = Math.min(48, (view.width - 24) / n);
        c.font = '22px sans-serif';
        for (let at = 0; at < n; at += 1) {
          const inside = at >= state.left && at <= state.right;
          c.fillStyle = inside ? view.look.accent : at === state.right + 1 && state.shrinking ? view.look.tints.orange : view.look.faint;
          c.fillRect(12 + at * wide + 2, 80, wide - 4, 44);
          c.fillStyle = view.look.ground;
          c.fillText(state.word[at], 12 + at * wide + wide / 2 - 7, 110);
        }
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = state.shrinking ? `${state.word[state.right + 1]} is in the window already:\nthe left end walks on` : `The window is ${Math.max(0, state.right - state.left + 1)} long;\nthe longest has been ${state.longest}`;
        // On a narrow phone it goes in two lines.
        (view.width < 332 ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, 160 + 17 * at));
      },
      says: (state) => `The window runs from ${state.left} to ${state.right}; the longest has been ${state.longest}.`,
    },
  },
  { title: 'A window that breathes', steps: 24, rate: 2, charts: ['length'] },
);
```

**In practice.** TCP, which carries much of the internet's traffic, has a window of data that was sent and not yet confirmed. It grows while all goes well, and shrinks when something is lost. Look up its congestion window.

> **Try it.** Write `longest(word)`. Keep the letters of the window in a set.

```python start breathes.py
def longest(word):
    inside = set()
    left = 0
    most = 0
    for right, letter in enumerate(word):
        # while it is inside already: let go of word[left], and move left on
        inside.add(letter)
    return most


print(longest('abcabcbb'))
```
```python tests
check('abcabcbb', lambda: longest('abcabcbb'), 3)
check('all the same', lambda: longest('bbbbb'), 1)
check('pwwkew', lambda: longest('pwwkew'), 3)
check('nothing', lambda: longest(''), 0)
check('all different', lambda: longest('algorithms'), 10)
check('dvdf, where the v may stay', lambda: longest('dvdf'), 3)
check('abccde, where more than one has to go', lambda: longest('abccde'), 3)
```
```done
Ask a nested loop how often the inside runs in all, and not how deep it looks.
```
```python answer
def longest(word):
    inside = set()
    left = 0
    most = 0
    for right, letter in enumerate(word):
        while letter in inside:
            inside.remove(word[left])
            left += 1
        inside.add(letter)
        most = max(most, right - left + 1)
    return most
```
```python fails emptied
def longest(word):
    inside = set()
    most = 0
    for letter in word:
        if letter in inside:
            inside = set()
        inside.add(letter)
        most = max(most, len(inside))
    return most
```
```python fails only-one-goes
def longest(word):
    inside = set()
    left = 0
    most = 0
    for right, letter in enumerate(word):
        if letter in inside:
            inside.remove(word[left])
            left += 1
        inside.add(letter)
        most = max(most, len(inside))
    return most
```

## Jump, do not walk
There is a quicker way to shrink. Keep where each letter was **last seen**. When a letter comes again, the window's left end can jump to just after that place.

`windows` does that, and has a mistake that only some words show. Take `'abba'` and follow it on paper. Write the window, as `(left, right)`, for each right end.

- At the last `'a'`, where was it last seen? Is that inside the window still?
- A window must never move back.

> **Then.** Write the four windows of `'abba'` in `WINDOWS`, as they should be. Then mend `windows` so it gives them.

```python start jump.py
def windows(word):
    """The window at each right end, as (left, right)."""
    last = {}
    left = 0
    out = []
    for right, letter in enumerate(word):
        if letter in last:
            left = last[letter] + 1
        last[letter] = right
        out.append((left, right))
    return out


WINDOWS = []

print(windows('abba'))
```
```python tests
ABBA = [(0, 0), (0, 1), (2, 2), (2, 3)]
check('four windows on paper', lambda: len(WINDOWS), 4)
for n in range(4):
    check(f'window {n + 1} of abba, on paper', lambda: [tuple(one) for one in WINDOWS[n:n + 1]] == ABBA[n:n + 1])
check('and windows gives the same four', lambda: [tuple(one) for one in windows('abba')] == ABBA)
check('abcabcbb is still 3 at most', lambda: max(r - l + 1 for l, r in windows('abcabcbb')), 3)
check('tmmzuxt is 5', lambda: max(r - l + 1 for l, r in windows('tmmzuxt')), 5)
```
```done
`left = max(left, last[letter] + 1)`. A letter seen before the window began is no reason to move it, least of all backwards.
```
```python answer
def windows(word):
    last = {}
    left = 0
    out = []
    for right, letter in enumerate(word):
        if letter in last:
            left = max(left, last[letter] + 1)
        last[letter] = right
        out.append((left, right))
    return out


WINDOWS = [(0, 0), (0, 1), (2, 2), (2, 3)]
```
```python answer as-lists
def windows(word):
    last = {}
    left = 0
    out = []
    for right, letter in enumerate(word):
        if last.get(letter, -1) >= left:
            left = last[letter] + 1
        last[letter] = right
        out.append([left, right])
    return out


WINDOWS = [[0, 0], [0, 1], [2, 2], [2, 3]]
```

## The shortest that is enough
The window can also look for the **shortest** stretch. Which neighbours, as few as can be, add up to at least the target? In `[2, 3, 1, 2, 4, 3]`, for 7, it is `[4, 3]`.

The numbers are all above 0, so a longer window never has less. Grow on the right. While the window is enough, write its length down, then shrink it from the left to see if less will do.

> **Then.** Write `shortest(a, target)`: the least number of neighbours that is enough, or 0 if nothing is. It has to be quick on 200,000 numbers.

```python start shortest.py
import time


def shortest(a, target):
    return 0


print(shortest([2, 3, 1, 2, 4, 3], 7))
```
```python tests
check('2, 3, 1, 2, 4, 3 for 7', lambda: shortest([2, 3, 1, 2, 4, 3], 7), 2)
check('one alone is enough', lambda: shortest([1, 4, 4], 4), 1)
check('nothing is', lambda: shortest([1, 1, 1], 5), 0)
check('all of it', lambda: shortest([1, 2, 3], 6), 3)
def quick():
    # A tenth of them first: one that is far too slow is found out there, before the time a program has is over.
    for n, most in ((20_000, 0.15), (200_000, 0.6)):
        a = [1] * n
        began = time.perf_counter()
        found = shortest(a, 1000)
        if found != 1000 or time.perf_counter() - began >= most:
            return False
    return True
check('200,000 numbers within 0.6 seconds', quick)
```
```done
Longest and shortest are the same window: one grows while it may, the other shrinks while it may.
```
```python answer
import time


def shortest(a, target):
    left, now, best = 0, 0, 0
    for right, one in enumerate(a):
        now += one
        while now >= target:
            if not best or right - left + 1 < best:
                best = right - left + 1
            now -= a[left]
            left += 1
    return best
```
```python fails from-every-place
import time


def shortest(a, target):
    best = 0
    for left in range(len(a)):
        now = 0
        for right in range(left, len(a)):
            now += a[right]
            if now >= target:
                if not best or right - left + 1 < best:
                    best = right - left + 1
                break
    return best
```

# Work done ahead
## Prefix sums
You are asked for the sum from place 3 to place 7. Then from 10 to 500. Then a thousand times more. Adding up each time is O(n) a question.

Do some work **once, ahead**: at each place, write down the sum of everything before it. These are **prefix sums**.

Then any sum is one subtraction: what there was up to the end, less what there was up to the start.

- The bars show the list and its prefix sums.

**In practice.** An electricity meter works like this. It shows only the total so far, and what a month used is one reading less the one before. Such a running total is also called a cumulative sum.

> **Try it.** Write `prefix(a)` and `total(p, i, j)`: the sum from place i up to j, without j. Begin the prefix sums with a 0, and everything fits.

```python start prefix.py
def prefix(a):
    """p[i] is the sum of the first i numbers."""
    p = [0]
    return p


def total(p, i, j):
    return 0


a = [3, 1, 4, 1, 5, 9, 2, 6]
p = prefix(a)
print('@bars list', a)
print('@bars sums', p)
print(total(p, 2, 5), 'should be', sum(a[2:5]))
```
```python tests
A = [3, 1, 4, 1, 5, 9, 2, 6]
check('the sums', lambda: prefix(A), [0, 3, 4, 8, 9, 14, 23, 25, 31])
check('from 2 to 5', lambda: total(prefix(A), 2, 5), 10)
check('all of it', lambda: total(prefix(A), 0, 8), 31)
check('nothing', lambda: total(prefix(A), 4, 4), 0)
```
```done
Summed ahead in two directions, the same trick blurs a photo at any strength for one price. Graphics cards build these sums too.
```
```python answer
def prefix(a):
    p = [0]
    for one in a:
        p.append(p[-1] + one)
    return p


def total(p, i, j):
    return p[j] - p[i]
```

## Sums of a rectangle
Prefix sums work in two directions. For a table of numbers, let `t[r][c]` be the sum of everything **above and to the left** of row r and column c.

Then any rectangle is four numbers of `t`. Take what is up to its far corner. Take away what is above it, and what is left of it. The part above **and** left was taken away twice: add it back once.

The same thought builds `t` itself, one place at a time, from the places above and to the left.

![The sum of a rectangle from four corners of t: what is up to its far corner, less what is above it and what is left of it, and the corner above and left added back once](figures/rectangle.svg)

> **Further.** Write `table(grid)` and `area(t, r0, c0, r1, c1)`: the sum from row r0 up to r1 and column c0 up to c1, without r1 and c1.

```python start rectangle.py
def table(grid):
    """t[r][c] is the sum of grid's first r rows and first c columns."""
    rows, cols = len(grid), len(grid[0])
    t = [[0] * (cols + 1) for _ in range(rows + 1)]
    return t


def area(t, r0, c0, r1, c1):
    return 0


grid = [[3, 0, 1, 4, 2], [5, 6, 3, 2, 1], [1, 2, 0, 1, 5], [4, 1, 0, 1, 7]]
t = table(grid)
print('@grid table', t)
print(area(t, 1, 1, 3, 4), 'should be', sum(sum(row[1:4]) for row in grid[1:3]))
```
```python tests
G = [[3, 0, 1, 4, 2], [5, 6, 3, 2, 1], [1, 2, 0, 1, 5], [4, 1, 0, 1, 7]]
def every():
    t = table(G)
    return all(area(t, r0, c0, r1, c1) == sum(sum(row[c0:c1]) for row in G[r0:r1]) for r0 in range(4) for r1 in range(r0, 5) for c0 in range(5) for c1 in range(c0, 6))
check('the whole table', lambda: table(G)[4][5], 49)
check('its first row', lambda: table(G)[1], [0, 3, 3, 4, 8, 10])
check('every rectangle there is', every)
```
```done
Four lookups for any rectangle, however large. A picture is blurred so, at any strength for one price.
```
```python answer
def table(grid):
    rows, cols = len(grid), len(grid[0])
    t = [[0] * (cols + 1) for _ in range(rows + 1)]
    for r in range(rows):
        for c in range(cols):
            t[r + 1][c + 1] = grid[r][c] + t[r][c + 1] + t[r + 1][c] - t[r][c]
    return t


def area(t, r0, c0, r1, c1):
    return t[r1][c1] - t[r0][c1] - t[r1][c0] + t[r0][c0]
```

## Sums the other way round
Turn the question round. A thousand changes come in, each "add v to every place from i up to j". Then you want the list.

Doing each change place by place is right, and slow when the stretches are long. Instead write down only where each change **begins and ends**: +v at i, and -v at j. These are **differences**.

The prefix sums of the differences are the list. Each change costs two steps, and the list one pass at the end.

> **Then.** Make `after_changes` take under a quarter of a second for a thousand long changes to 100,000 places.

```python start changes.py
import random
import time


def after_changes(n, changes):
    """n zeros, after each (i, j, v) has added v to every place from i up to j, without j."""
    a = [0] * n
    for i, j, v in changes:
        for k in range(i, j):
            a[k] += v
    return a


r = random.Random(3)
def change():
    return (r.randrange(50_000), r.randrange(50_000, 100_000), r.randrange(-5, 6))


many = [change() for _ in range(1000)]
began = time.perf_counter()
after_changes(100_000, many)
print('a thousand changes took', round(time.perf_counter() - began, 2), 's')
print(after_changes(6, [(1, 4, 5), (0, 2, 1), (3, 6, -2)]))
```
```python tests
check('three changes', lambda: after_changes(6, [(1, 4, 5), (0, 2, 1), (3, 6, -2)]), [1, 6, 5, 3, -2, -2])
check('none', lambda: after_changes(3, []), [0, 0, 0])
check('up to the end', lambda: after_changes(3, [(0, 3, 2)]), [2, 2, 2])
def quick():
    r = random.Random(3)
    many = [(r.randrange(50_000), r.randrange(50_000, 100_000), r.randrange(-5, 6)) for _ in range(1000)]
    # 400 of them first: one that is far too slow is found out there, and need not go through them all.
    began = time.perf_counter()
    after_changes(100_000, many[:400])
    if time.perf_counter() - began >= 0.25:
        return False
    began = time.perf_counter()
    got = after_changes(100_000, many)
    took = time.perf_counter() - began
    want = [0] * 100_001
    for i, j, v in many:
        want[i] += v
        want[j] -= v
    for k in range(1, 100_001):
        want[k] += want[k - 1]
    return took < 0.25 and got == want[:100_000]
check('a thousand long changes within a quarter of a second', quick)
```
```done
Prefix sums and differences undo each other, as adding up and taking away do. Many a quick program is one of them in disguise.
```
```python answer
import random
import time


def after_changes(n, changes):
    d = [0] * (n + 1)
    for i, j, v in changes:
        d[i] += v
        d[j] -= v
    a = []
    now = 0
    for k in range(n):
        now += d[k]
        a.append(now)
    return a
```

# Binary search
## Look in the middle
A list in order, and a number to find. Look in the **middle**. It is there, or it is to the left, or to the right. Half the list is gone with one look.

Step it, and watch the part still in play halve with each look. Make the list longer: the looks grow by one each time it doubles.

```sim
// Binary search narrowing: the part of the list still in play shrinks by half with each look, low and high closing on the number.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'size', kind: 'number', default: 32, range: [4, 64, 1], says: 'How many numbers the list holds' },
          { name: 'there', kind: 'flag', default: true, says: 'Whether the number looked for is in the list' },
        ],
        measures: [{ name: 'left' }, { name: 'looks' }],
      },
      init(params, seed) {
        let random = seed;
        const list = [];
        let at = 0;
        for (let n = 0; n < params.size; n += 1) {
          const [gap, next] = drawn(random);
          random = next;
          at += 1 + Math.floor(gap * 4);
          list.push(at);
        }
        const [pick] = drawn(random);
        const place = Math.floor(pick * params.size);
        const x = params.there ? list[place] : list[place] + 0.5;
        return { list, x, low: 0, high: list.length, middle: null, looks: 0, found: null };
      },
      step(state) {
        if (state.found !== null || state.low >= state.high) return state.middle === null ? state : { ...state, middle: null };
        const middle = Math.floor((state.low + state.high) / 2);
        const seen = state.list[middle];
        const looks = state.looks + 1;
        if (seen === state.x) return { ...state, middle, looks, found: middle };
        return seen < state.x ? { ...state, middle, looks, low: middle + 1 } : { ...state, middle, looks, high: middle };
      },
      measures: (state) => ({ left: state.found !== null ? 1 : state.high - state.low, looks: state.looks }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const n = state.list.length;
        const wide = (view.width - 24) / n;
        const top = Math.max(...state.list);
        const floor = view.height - 36;
        state.list.forEach((value, at) => {
          const inPlay = state.found === null ? at >= state.low && at < state.high : at === state.found;
          c.fillStyle = at === state.found ? view.look.tints.green : at === state.middle ? view.look.accent : inPlay ? view.look.inks[0] : view.look.faint;
          const tall = ((floor - 24) * value) / top;
          c.fillRect(12 + at * wide + 1, floor - tall, Math.max(1, wide - 2), tall);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = state.found !== null ? `Found ${state.x} at ${state.found} in ${state.looks} looks.` : state.low >= state.high ? `${state.x} is not there: ${state.looks} looks.` : `Looking for ${state.x}: ${state.high - state.low} left, from ${state.low} up to ${state.high}.`;
        c.fillText(said, 12, view.height - 12);
      },
      says: (state) => (state.found !== null ? `Found at ${state.found} after ${state.looks} looks.` : `${state.high - state.low} left after ${state.looks} looks.`),
    },
  },
  { title: 'Halving the list', steps: 12, rate: 2, charts: ['left'] },
);
```

Run the example. It counts the looks it takes to find the last thing by walking along, and by halving, from a thousand things to a billion.

```python example looks.py
def walking(n):
    return n


def halving(n):
    looks = 0
    while n > 0:
        n //= 2
        looks += 1
    return looks


for n in [1_000, 1_000_000, 1_000_000_000]:
    print(f'{n:>13,} things: walking {walking(n):>13,} looks, halving {halving(n)}')
```

## Decide what the fingers mean
It is twenty lines of thought and famous for its mistakes. Most are about the edges. So decide what your two fingers mean, and keep it true all the way:

**The answer, if there is one, is from `low` up to `high`, without `high`.**

- When `low == high`, nothing is left.
- After looking at `middle`, it is out: go on with `middle + 1`, or up to `middle`.

**In practice.** Java's binary search had a mistake that went unnoticed for years. In very long lists, the sum of the two ends became too large for the kind of number that held it. That is called integer overflow, and Python's whole numbers do not have it.

> **Try it.** Write `find(a, x)`: its place, or -1.

```python start search.py
def find(a, x):
    low, high = 0, len(a)
    while low < high:
        middle = (low + high) // 2
        print('@bars list', a, middle)
        # is it here, to the right, or to the left?
        break
    return -1


print(find([1, 3, 4, 7, 9, 12, 15, 20, 22], 15))
```
```python tests
A = [1, 3, 4, 7, 9, 12, 15, 20, 22]
check('every one is found', lambda: [find(A, x) for x in A], list(range(9)))
check('one that is not there', lambda: find(A, 8), -1)
check('smaller than all', lambda: find(A, 0), -1)
check('larger than all', lambda: find(A, 99), -1)
check('in an empty list', lambda: find([], 1), -1)
class Looked(list):
    """A list that counts how many of its numbers were looked at."""
    looks = 0
    def __getitem__(self, at):
        got = list.__getitem__(self, at)
        self.looks += len(got) if isinstance(at, slice) else 1
        return got
    def __iter__(self):
        for one in list.__iter__(self):
            self.looks += 1
            yield one
    def __contains__(self, x):
        self.looks += len(self)
        return list.__contains__(self, x)
    def index(self, x, *rest):
        self.looks += len(self)
        return list.index(self, x, *rest)
def few():
    global print
    # Quietly: a list this long is not to be printed at each look.
    print = lambda *_, **__: None
    try:
        for x, place in ((99_999, 99_999), (60_001, 60_001), (100_000, -1)):
            a = Looked(range(100_000))
            # Halving goes round 17 times, with one to three looks in each. Walking looks at them all.
            if find(a, x) != place or a.looks > 200:
                return False
    finally:
        del print
    return True
check('a hundred thousand, without walking along them', few)
```
```done
A billion things, thirty looks.
```
```python answer
def find(a, x):
    low, high = 0, len(a)
    while low < high:
        middle = (low + high) // 2
        if a[middle] == x:
            return middle
        if a[middle] < x:
            low = middle + 1
        else:
            high = middle
    return -1
```
```python answer the-picture-left-in
def find(a, x):
    low, high = 0, len(a)
    while low < high:
        middle = (low + high) // 2
        print('@bars list', a, middle)
        if a[middle] == x:
            return middle
        if a[middle] < x:
            low = middle + 1
        else:
            high = middle
    return -1
```
```python answer three-looks-a-round
def find(a, x):
    low, high = 0, len(a)
    while low < high:
        middle = (low + high) // 2
        print('@bars list', a, middle)
        if a[middle] < x:
            low = middle + 1
        elif a[middle] > x:
            high = middle
        elif a[middle] == x:
            return middle
    return -1
```
```python fails walking
def find(a, x):
    for i in range(len(a)):
        if a[i] == x:
            return i
    return -1
```

## With high, or without it
Many people write it the other way: `high` is the last place that may hold the answer, **with** it. That is right too, if every line keeps to it.

This version mixes the two ways in one line. It finds most numbers, and misses a few. Run it and see which.

- What does `low == high` mean in this version?
- Is anything left to look at then?

> **Then.** Mend it with one change, keeping `high = len(a) - 1`.

```python start closed.py
def find(a, x):
    low, high = 0, len(a) - 1
    while low < high:
        middle = (low + high) // 2
        if a[middle] == x:
            return middle
        if a[middle] < x:
            low = middle + 1
        else:
            high = middle - 1
    return -1


A = [1, 3, 4, 7, 9, 12, 15, 20, 22]
print([find(A, x) for x in A])
```
```python tests
A = [1, 3, 4, 7, 9, 12, 15, 20, 22]
check('every one is found', lambda: [find(A, x) for x in A], list(range(9)))
check('the only one', lambda: find([5], 5), 0)
check('one that is not there', lambda: [find(A, 8), find(A, 0), find(A, 99)], [-1, -1, -1])
check('in an empty list', lambda: find([], 1), -1)
```
```done
`while low <= high`. With `high` inside, one place is still left when the two meet. Choose what the fingers mean, and every line follows from it.
```
```python answer
def find(a, x):
    low, high = 0, len(a) - 1
    while low <= high:
        middle = (low + high) // 2
        if a[middle] == x:
            return middle
        if a[middle] < x:
            low = middle + 1
        else:
            high = middle - 1
    return -1
```

## The first of several
When a number is there several times, which place does `find` give? Whichever it happens on. Often you want the **first**.

So ask a question that goes no, no, yes, yes: "is `a[middle]` at least x?". Never stop when you see x. Narrow on until low and high meet. There is the first place that is at least x, and if x is not there, where it would go.

With two of those, you can count how often x is there, in two halvings. The numbers here are whole, so whatever comes after the last x is at least x + 1.

> **Then.** Write `first(a, x)` and `how_many(a, x)`. The check counts every look at the list. For a million it allows `first` 80, and `how_many` five times that.

```python start first.py
def first(a, x):
    """The first place whose number is at least x; len(a) if none is."""
    return 0


def how_many(a, x):
    return 0


A = [1, 2, 2, 2, 3, 5, 5, 8]
print([first(A, x) for x in range(10)])
print(how_many(A, 2), how_many(A, 4))
```
```python tests
A = [1, 2, 2, 2, 3, 5, 5, 8]
check('every place', lambda: [first(A, x) for x in range(10)], [0, 0, 1, 4, 5, 5, 7, 7, 7, 8])
check('how many', lambda: [how_many(A, x) for x in (2, 5, 4, 8, 0)], [3, 2, 0, 1, 0])
class Counted:
    def __init__(self, a):
        self.a, self.looks = a, 0
    def __len__(self):
        return len(self.a)
    def __getitem__(self, i):
        got = self.a[i]
        self.looks += len(got) if isinstance(i, slice) else 1
        return got
    def count(self, x):
        self.looks += len(self.a)
        return self.a.count(x)
    def index(self, x):
        self.looks += len(self.a)
        return self.a.index(x)
def few():
    threes = [i // 3 for i in range(1_000_000)]
    alike = [1] * 300_000 + [2] * 400_000 + [3] * 300_000
    # Halving goes round 20 times, with one to three looks in each. Walking along the alike looks at 400,000.
    for a, x, place, many in ((threes, 300_000, 900_000, 3), (alike, 2, 300_000, 400_000)):
        big = Counted(a)
        if first(big, x) != place or big.looks > 80:
            return False
        big = Counted(a)
        if how_many(big, x) != many or big.looks > 400:
            return False
    return True
check('a million, 400,000 of them alike, in few looks', few)
```
```done
Python has these two as `bisect_left` and `bisect_right`. Halving to an edge, and not to a thing, is how most real searches go.
```
```python answer
def first(a, x):
    low, high = 0, len(a)
    while low < high:
        middle = (low + high) // 2
        if a[middle] < x:
            low = middle + 1
        else:
            high = middle
    return low


def how_many(a, x):
    return first(a, x + 1) - first(a, x)
```
```python answer two-looks-a-round
def first(a, x):
    low, high = 0, len(a)
    while low < high:
        middle = (low + high) // 2
        if a[middle] < x:
            low = middle + 1
        elif a[middle] >= x:
            high = middle
    return low


def how_many(a, x):
    start = first(a, x)
    if start == len(a) or a[start] != x:
        return 0
    return first(a, x + 1) - start
```
```python fails walks-on
def first(a, x):
    low, high = 0, len(a)
    while low < high:
        middle = (low + high) // 2
        if a[middle] < x:
            low = middle + 1
        else:
            high = middle
    return low


def how_many(a, x):
    start = first(a, x)
    many = 0
    while start + many < len(a) and a[start + many] == x:
        many += 1
    return many
```

# Search where there is no list
## No, no, yes, yes
Binary search needs no list. It needs a question whose answers go **no, no, no, yes, yes, yes**, and it finds the first yes.

Here a ship must carry boxes, in their order, within a number of days. How much must it be able to carry at least?

- With too little room it takes too many days. From some room on it is always enough. That is no, no, yes, yes.
- `days_for` says how many days a given room takes. The ship goes once a day, with as many boxes as fit.

Days against room, for six other boxes, 5, 1, 4, 2, 7 and 3. Press **Chart**: the line only ever falls, so each question goes no, no, then yes from some room on.

| Room | Days |
|---:|---:|
| 7 | 4 |
| 8 | 4 |
| 9 | 4 |
| 10 | 3 |
| 11 | 3 |
| 12 | 2 |
| 16 | 2 |
| 21 | 2 |
| 22 | 1 |

**In practice.** Somewhere among a thousand versions of a program, a mistake came in and stayed: good, good, bad, bad. Git's bisect command has you test the middle one, and goes on halving until it can name the first bad version.

> **Try it.** Finish `least`. Search from the heaviest box up to all the boxes together.

```python start answer.py
def days_for(boxes, room):
    days, held = 1, 0
    for box in boxes:
        if held + box > room:
            days, held = days + 1, 0
        held += box
    return days


def least(boxes, days):
    low, high = max(boxes), sum(boxes)
    while low < high:
        middle = (low + high) // 2
        # enough? then the answer is middle or less. Else it is more.
        break
    return low


print(least([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5))
```
```python tests
check('ten boxes in five days', lambda: least([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5), 15)
check('six boxes in three', lambda: least([3, 2, 2, 4, 1, 4], 3), 6)
check('all in one day', lambda: least([3, 1, 2], 1), 6)
check('a day for each', lambda: least([3, 1, 2], 3), 3)
class Looked(list):
    """Boxes that count how often one of them was looked at."""
    looks = 0
    def __iter__(self):
        self.looks += len(self)
        return list.__iter__(self)
    def __getitem__(self, at):
        got = list.__getitem__(self, at)
        self.looks += len(got) if isinstance(at, slice) else 1
        return got
def few():
    boxes = Looked(range(1000, 10_001, 1000))
    # Halving asks some 16 to 50 times, of ten boxes each, and trying every room 5,000 times.
    return least(boxes, 5) == 15_000 and boxes.looks <= 2_000
check('boxes a thousand times as heavy, without trying every room', few)
```
```done
"What is the least that is enough?" Whenever you hear that, think of halving.
```
```python answer
def days_for(boxes, room):
    days, held = 1, 0
    for box in boxes:
        if held + box > room:
            days, held = days + 1, 0
        held += box
    return days


def least(boxes, days):
    low, high = max(boxes), sum(boxes)
    while low < high:
        middle = (low + high) // 2
        if days_for(boxes, middle) <= days:
            high = middle
        else:
            low = middle + 1
    return low
```
```python answer asked-twice
def days_for(boxes, room):
    days, held = 1, 0
    for box in boxes:
        if held + box > room:
            days, held = days + 1, 0
        held += box
    return days


def least(boxes, days):
    low, high = max(boxes), sum(boxes)
    while low < high:
        middle = (low + high) // 2
        if days_for(boxes, middle) > days:
            low = middle + 1
        elif days_for(boxes, middle) <= days:
            high = middle
    return high
```
```python fails every-room
def days_for(boxes, room):
    days, held = 1, 0
    for box in boxes:
        if held + box > room:
            days, held = days + 1, 0
        held += box
    return days


def least(boxes, days):
    room = max(boxes)
    while days_for(boxes, room) > days:
        room += 1
    return room
```

## Count the days by hand
Halving trusts the question. Before you trust it, ask it a few times yourself.

Take the ten boxes, 1 to 10, and follow `days_for` on paper. A day ends when the next box would not fit.

- With room for 15, how many days?
- With room for 14?
- Is there any room that takes more days than a smaller room did?

> **Then.** Write the two counts in `DAYS`. Then run it, and see the whole table of no, no, yes, yes.

```python start by_hand.py
def days_for(boxes, room):
    days, held = 1, 0
    for box in boxes:
        if held + box > room:
            days, held = days + 1, 0
        held += box
    return days


DAYS = {15: None, 14: None}

boxes = list(range(1, 11))
for room in range(10, 21):
    days = days_for(boxes, room)
    print(room, 'takes', days, 'days', ' enough' if days <= 5 else '')
```
```python tests
check('room for 15', lambda: DAYS[15], 5)
check('room for 14', lambda: DAYS[14], 6)
```
```done
Five, then six: 15 is the edge, as the search found. More room never takes more days, and that is what lets you halve.
```
```python answer
DAYS = {15: 5, 14: 6}
```

## A root by halving
The square root of n, rounded down, is the largest r with r × r at most n. Is r × r ≤ n? Yes, yes, yes, then no: one more question to halve. It turns the other way round, so look for the first r that says no. The root is the one before it.

`root` below uses floats instead, Python's numbers with a point, and is right for every small number. Run it on the last line: one more than 10¹⁵, squared, less one. A float holds about 16 digits, and this has 31.

> **Then.** Write `root` by halving, with whole numbers alone and without `math.isqrt`.

```python start root.py
def root(n):
    """The largest whole r with r * r <= n."""
    return int(n ** 0.5)


print([root(n) for n in [0, 1, 15, 16, 17, 99, 100]])
big = (10 ** 15 + 1) ** 2 - 1
print(root(big), 'and should be', 10 ** 15)
```
```python tests
check('small ones', lambda: [root(n) for n in [0, 1, 2, 3, 4, 15, 16, 17, 99, 100]], [0, 1, 1, 1, 2, 3, 4, 4, 9, 10])
check('a large square', lambda: root(10 ** 30), 10 ** 15)
check('just below a square', lambda: root((10 ** 15 + 1) ** 2 - 1), 10 ** 15)
check('2 to the 200th, less one', lambda: root(2 ** 200 - 1), 2 ** 100 - 1)
```
```done
About two hundred halvings for a number of 61 digits, and every one exact. Halving needs no list and no floats: only a question that turns once.
```
```python answer
def root(n):
    low, high = 0, n + 1
    while low < high:
        middle = (low + high) // 2
        if middle * middle > n:
            high = middle
        else:
            low = middle + 1
    return low - 1
```

## What this part gave you
- A list is cheap to change at its end, and dear at its front.
- Two fingers: in from both ends of a sorted list, or both the same way, one reading and one writing.
- A window: slide it with one in and one out, or let it breathe when its length is free.
- Work done ahead: prefix sums, in one direction or two, and differences for many changes.
- Halving: on a sorted list, to an edge of it, and on any question whose answers turn once from no to yes.

When a problem about a list looks like n², ask which of these five it is.
