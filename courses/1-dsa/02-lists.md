workspace: dsa | Data structures and algorithms
project: dsa2 | 2 · Lists

# What a list is
A list lies in memory **in one piece**, one thing after another. That is its strength and its weakness.

- To get the thing at place 5,000 nothing is searched. Its address is the start plus 5,000 steps: **O(1)**.
- To put something at the front, everything else has to move one place along: **O(n)**.

`list.insert(0, x)` looks harmless, and moves the whole list each time.

Run it and watch the bars: every marked one had to move to make room at the front.

> **Try it.** Write `insert(a, at, x)` with no help from Python's own. Add a place at the end with `a.append(None)`, then move things along, **from the back**.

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

# Two fingers
The list is in order. Which two numbers in it add up to the target?

Trying every pair is O(n²). Instead put a finger at each end and add what they point at.

- Too small? Only moving the **left** finger on can make it larger.
- Too large? Only moving the **right** finger back can make it smaller.

Each step rules out one number for good, so there are at most n steps.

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
check('1, 3, 4, 6, 8, 11 for 10', lambda: pair([1, 3, 4, 6, 8, 11], 10), (2, 3))
check('the two at the ends', lambda: pair([1, 5, 9], 10), (0, 2))
check('where there is none', lambda: pair([1, 2, 4], 100), None)
check('a number is not used twice', lambda: pair([5, 6], 10), None)
import time
def quick():
    began = time.perf_counter()
    pair(list(range(0, 400)), 100000)
    return time.perf_counter() - began < 1
check('and it is quick', quick)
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

# A window that slides
What is the largest sum of three neighbours in a list?

You could add up three numbers at every place. But two windows side by side share almost everything. So keep the sum, **add the one that comes in and take away the one that goes out**.

For a window of 3 it hardly matters. For one of 10,000 it is 10,000 times less work.

This is how a moving average is made, and how a network counts the requests of the last minute.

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

# A window that breathes
How long is the longest stretch of a word with no letter twice? In `abcabcbb` it is 3.

Let the window grow on the right, one letter at a time. When the new letter is in it already, **shrink it from the left** until it is not.

There is a loop inside a loop, and yet it is O(n). Each letter comes in once and goes out at most once. That is 2n moves, however they are spread.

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

# Work done ahead
You are asked for the sum from place 3 to place 7. Then from 10 to 500. Then a thousand times more. Adding up each time is O(n) a question.

Do some work **once, ahead**: at each place, write down the sum of everything before it. These are **prefix sums**.

Then any sum is one subtraction: what there was up to the end, less what there was up to the start.

- The bars show the list and its prefix sums.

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

# Binary search
A list in order, and a number to find. Look in the **middle**. It is there, or it is to the left, or to the right. Half the list is gone with one look.

It is twenty lines of thought and famous for its mistakes. Most are about the edges. So decide what your two fingers mean, and keep it true all the way:

**The answer, if there is one, is from `low` up to `high`, without `high`.**

- When `low == high`, nothing is left.
- After looking at `middle`, it is out: go on with `middle + 1`, or up to `middle`.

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

# Search where there is no list
Binary search needs no list. It needs a question whose answers go **no, no, no, yes, yes, yes**, and it finds the first yes.

Here a ship must carry boxes, in their order, within a number of days. How much must it be able to carry at least?

- With too little room it takes too many days. From some room on it is always enough. That is no, no, yes, yes.
- `days_for` says how many days a given room takes.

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
