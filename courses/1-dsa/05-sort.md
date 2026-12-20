workspace: dsa | Data Structures and Algorithms
project: dsa5 | 5 · Sorting

# Put each in its place
Sort as you sort cards in your hand. The cards on the left are in order. Take the next one, and move it left past every card that is larger.

Each card may have to pass all the others: **O(n²)** at worst. But in a list that is nearly in order each passes only a few, and nothing is quicker. So the great sorts use this one for their last few things.

- Run it, then play it with Alt+P.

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

# Split, sort, merge
Two piles that are each in order are easily made one: look at both tops, and take the smaller. That is O(n).

So split the list in half, sort each half **in the same way**, and merge. A list of one is in order already.

It can be halved log n times, and each level merges n things: **O(n log n)**. For a million things that is 20 million steps, and not a million million.

> **Try it.** Write `merge(a, b)`. `sort` is there already, and uses it.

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

# Quicksort
Choose one number, the **pivot**. Put everything smaller to its left and everything larger to its right. Now the pivot is where it belongs for good. Do the same with both sides.

It needs no second list, and walks through memory in order. That makes it the quickest on real machines, though at its worst it is O(n²). The worst comes with a bad pivot: the smallest of a sorted list, say. So the pivot is taken at random.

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

# Sort without comparing
By comparing two at a time, nothing sorts faster than O(n log n). That is proved. So **do not compare**.

If the numbers are small, such as ages, count how often each is there. Then write them out: so many zeros, so many ones. That is O(n).

Large numbers are sorted digit by digit: by the last, then the one before, up to the first. Each round must leave equal digits in the order they had. It is a **radix sort**, and it is how graphics cards sort.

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

# Only the third largest
You want the third largest of a million numbers. Sorting them all is work nobody asked for.

Split round a pivot, as quicksort does. Now you know how many are larger. So you know on which side the one you want must be, and **throw the other side away**.

On the whole that is n + n/2 + n/4 and so on, which comes to 2n: **O(n)**.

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

# First in order, then easy
Once things are in order, hard questions turn into one walk.

Here are meetings, each with a beginning and an end. Which times are taken in all? Overlapping meetings are to be joined.

Sorted by when they begin, a meeting can only touch **the last one you have**. It overlaps, and makes that one longer. Or it does not, and stands by itself.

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
