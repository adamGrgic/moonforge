workspace: dsach | Challenges
project: dsach1 | 1 · Challenges
joins: dsa | Data structures and algorithms

# How a challenge is checked
Each problem from here on needs several parts of this project at once. They stand easiest first.

- **The words settle it.** They name the function to write, what it is given and what it gives, how large that can be, and one case worked through.
- **Check my answer tries many cases.** Small ones that are easy to get wrong come first, then long ones. A program that knows only the example is found out.
- **Some lists are long.** For those, n² steps is too slow: it runs past the ten seconds a run may take, and is stopped. One walk, or n log n, ends long before that.

Where a case goes wrong, work it by hand before you change the code.

> **Try it.** Run this. From which length on would you not wait for every beginning with every end?

```python start checked.py
for n in (10, 1000, 100_000):
    pairs = n * (n + 1) // 2
    print(f'{n:,} numbers: one walk is {n:,} steps, every beginning with every end is {pairs:,}')
```

# When can it all be done
A job takes so long, and may wait for other jobs to end before it begins. Any number of jobs may be worked at once.

Write `finish(jobs)`: the earliest time at which every job has ended, from 0. `jobs[name]` is `(length, waits)`: a whole number of 0 or more, and the jobs it waits for.

- With no jobs it is 0.
- Where jobs wait for each other in a ring, or a job waits for itself, it can never end: give `None`.
- Every name it waits for is a job, and is named once. There are at most 500 jobs.

In the example, boots begin at 4, when socks and trousers have ended, so all ends at 6.

It needs What has to come first, and an idea from Dynamic programming.

> **Try it.** Write `finish`, so that it is right for any jobs.

```python start finish.py
def finish(jobs):
    """jobs[name] is (length, the names of the jobs it waits for)."""
    return 0


DRESS = {'socks': (1, []), 'trousers': (4, []), 'boots': (2, ['socks', 'trousers'])}
print(finish(DRESS), 'and it should be 6')
```
```python tests
check('no jobs at all', lambda: finish({}), 0)
check('one job', lambda: finish({'a': (4, [])}), 4)
check('getting dressed', lambda: finish({'socks': (1, []), 'trousers': (4, []), 'boots': (2, ['socks', 'trousers'])}), 6)
check('jobs that wait for nothing', lambda: finish({'a': (3, []), 'b': (5, []), 'c': (2, [])}), 5)
check('a chain, named from its end', lambda: finish({'c': (4, ['b']), 'b': (3, ['a']), 'a': (2, [])}), 9)
check('a diamond', lambda: finish({'a': (1, []), 'b': (5, ['a']), 'c': (2, ['a']), 'd': (1, ['b', 'c'])}), 7)
check('pieces that do not touch', lambda: finish({'a': (1, []), 'b': (1, ['a']), 'x': (4, []), 'y': (6, ['x'])}), 10)
check('a job of no length', lambda: finish({'a': (3, []), 'z': (0, ['a']), 'b': (2, ['z'])}), 5)
check('only jobs of no length', lambda: finish({'a': (0, []), 'b': (0, ['a'])}), 0)
check('a job that waits for itself', lambda: finish({'a': (1, []), 'b': (2, ['b'])}), None)
check('a ring apart from the rest', lambda: finish({'a': (5, []), 'b': (1, ['a']), 'x': (1, ['y']), 'y': (1, ['x'])}), None)
check('a ring that a job waits on', lambda: finish({'s': (1, []), 'a': (1, ['b', 's']), 'b': (1, ['a']), 'c': (1, ['a'])}), None)
check('a chain of 500 jobs', lambda: finish({f'j{i}': (i % 7, [f'j{i - 1}'] if i else []) for i in range(500)}), 1494)
check('500 jobs, each waiting for up to three', lambda: finish({f'j{i}': ((i * 7) % 10, [f'j{j}' for j in sorted({i - 1, i // 2, i - 7}) if 0 <= j < i]) for i in range(500)}), 2250)
check('500 jobs and one ring among them', lambda: finish({**{f'j{i}': (1, [f'j{i - 1}'] if i else []) for i in range(499)}, 'j0': (1, ['j498'])}), None)
```
```hint
When you come to a job, what must you know already, to say when it ends? With which jobs can you begin?
```
```hint
A job begins once the last of those it waits for has ended. So take a job only when all of those are worked out, and keep when each one ends.
```
```hint
Each job you finish may free others: count, for every job, how many it still waits for. Once nothing more can be taken, what is true of the jobs in a ring?
```
```done
It is the longest way through the jobs, counted in time: the critical path, as planners call it. Another way works each job's end out by calling itself on the jobs it waits for, remembering each, and finds a ring by a job that is met again while it is still being worked out.
```
```python answer
from collections import deque


def finish(jobs):
    left = {job: len(waits) for job, (_, waits) in jobs.items()}
    then = {job: [] for job in jobs}
    for job, (_, waits) in jobs.items():
        for one in waits:
            then[one].append(job)
    begins = {job: 0 for job in jobs}
    ready = deque(job for job in jobs if left[job] == 0)
    done = end = 0
    while ready:
        job = ready.popleft()
        done += 1
        ends = begins[job] + jobs[job][0]
        end = max(end, ends)
        for other in then[job]:
            begins[other] = max(begins[other], ends)
            left[other] -= 1
            if left[other] == 0:
                ready.append(other)
    return end if done == len(jobs) else None
```

# The fewest rooms
Each meeting has a beginning and an end, whole numbers from 0 to 1,000,000,000, and the end is the later. Give each a room, so that no two are in one room at once, in as few rooms as can be.

Write `rooms(meetings)`: a list with a room for each meeting, in the order they were given. A room is any whole number, and any such plan is right.

- A meeting that ends at 3 leaves its room free for one that begins at 3.
- There may be 100,000 meetings, and for as many n² steps is too slow.

For `[(1, 4), (2, 6), (4, 7)]` two rooms do: `[0, 1, 0]`. The third begins as the first ends.

It needs First in order, then easy, and A heap.

> **Try it.** Write `rooms`, so that it is right for any meetings, and quick for many.

```python start rooms.py
def rooms(meetings):
    """meetings[i] is (begin, end). It gives a room for each, in the same order."""
    return list(range(len(meetings)))


print(rooms([(1, 4), (2, 6), (4, 7)]), 'and two rooms will do')
```
```python tests
def _plan(meetings):
    came = rooms(list(meetings))
    if not isinstance(came, list) or len(came) != len(meetings):
        return 'not one room for each meeting'
    if not all(type(room) is int for room in came):
        return 'a room that is not a whole number'
    last = {}
    for (begin, end), room in sorted(zip(meetings, came), key=lambda one: (one[1], one[0])):
        if last.get(room, begin) > begin:
            return f'two meetings in room {room} at once'
        last[room] = end
    used = len(set(came))
    return f'a plan with {used} room' + 's' * (used != 1)


def _many(n, length):
    return [((i * 7919) % 1_000_000, (i * 7919) % 1_000_000 + length) for i in range(n)]


check('no meetings', lambda: _plan([]), 'a plan with 0 rooms')
check('one meeting', lambda: _plan([(9, 10)]), 'a plan with 1 room')
check('the example', lambda: _plan([(1, 4), (2, 6), (4, 7)]), 'a plan with 2 rooms')
check('the example, in another order', lambda: _plan([(4, 7), (1, 4), (2, 6)]), 'a plan with 2 rooms')
check('meetings that touch', lambda: _plan([(5, 7), (1, 3), (3, 5)]), 'a plan with 1 room')
check('meetings that begin together', lambda: _plan([(1, 4), (1, 2), (1, 3)]), 'a plan with 3 rooms')
check('one inside another', lambda: _plan([(1, 10), (2, 3), (4, 5), (6, 9)]), 'a plan with 2 rooms')
check('all at once', lambda: _plan([(0, 5)] * 4), 'a plan with 4 rooms')
check('the first ends while the second goes on', lambda: _plan([(1, 5), (2, 10), (6, 7)]), 'a plan with 2 rooms')
check('four that need two rooms', lambda: _plan([(0, 3), (2, 4), (4, 5), (3, 6)]), 'a plan with 2 rooms')
check('a long meeting that ends last but begins early', lambda: _plan([(0, 3), (0, 3), (4, 5), (1, 6)]), 'a plan with 3 rooms')
check('late in the day', lambda: _plan([(999_999_000, 1_000_000_000), (999_999_500, 999_999_600)]), 'a plan with 2 rooms')
check('100,000 meetings, a few at once', lambda: _plan(_many(100_000, 40)), 'a plan with 6 rooms')
check('100,000 meetings, one after another', lambda: _plan([(i, i + 1) for i in reversed(range(100_000))]), 'a plan with 1 room')
check('100,000 meetings, many at once', lambda: _plan(_many(100_000, 300_000)), 'a plan with 30006 rooms')
```
```hint
If you gave out the rooms by hand, which meeting would you take first? When the next one begins, what do you have to know of the rooms in use?
```
```hint
A room is free again once its meeting has ended. If the meeting that ends first still goes on, no room is free, and a new one is needed.
```
```hint
A heap can hold each meeting that goes on, with its end and its room, the earliest end on top. Remember where each meeting stood in the list, since the answer is in that order.
```
```done
Sorted by their beginnings, each meeting takes a room that was freed, and the heap says which frees first. Another way sorts beginnings and ends together, an end before a beginning at the same time, and hands out rooms from a stack of those left free.
```
```python answer
import heapq


def rooms(meetings):
    given = [0] * len(meetings)
    going, free = [], []
    for at in sorted(range(len(meetings)), key=lambda one: meetings[one][0]):
        begin, end = meetings[at]
        while going and going[0][0] <= begin:
            free.append(heapq.heappop(going)[1])
        room = free.pop() if free else len(going)
        given[at] = room
        heapq.heappush(going, (end, room))
    return given
```

# How many stretches come to it
A **stretch** is one or more numbers of a list that stand side by side. In `[1, 2, 1, 2]`, three stretches come to 3: the first two numbers, the two in the middle, and the last two.

Write `stretches(numbers, k)`: how many stretches of `numbers` come to exactly `k`.

- Numbers are whole, from -1,000,000 to 1,000,000. There may be none at all.
- Two stretches that hold the same numbers in different places are two.
- There may be 200,000 numbers, and for as many n² steps is too slow.

It needs Work done ahead, and Remember what you saw.

> **Try it.** Write `stretches`, so that it is right for any list, and quick for a long one.

```python start stretches.py
def stretches(numbers, k):
    return 0


print(stretches([1, 2, 1, 2], 3), 'and it should be 3')
```
```python tests
def _drawn(n, low, high, seed):
    out, x = [], seed
    for _ in range(n):
        x = (x * 1103515245 + 12345) % 2147483648
        out.append(low + (x >> 8) % (high - low + 1))
    return out


check('no numbers at all', lambda: stretches([], 0), 0)
check('one number, which is k', lambda: stretches([5], 5), 1)
check('the example', lambda: stretches([1, 2, 1, 2], 3), 3)
check('three noughts, and k is 0', lambda: stretches([0, 0, 0], 0), 6)
check('numbers below zero', lambda: stretches([3, -3, 3, -3], 0), 4)
check('one large number, and k is 0', lambda: stretches([4001], 0), 0)
check('31 ones, and k is 1', lambda: stretches([1] * 31, 1), 31)
check('30 numbers from -4 to 4', lambda: stretches(_drawn(30, -4, 4, 1), 2), 26)
check('30 numbers up to a million', lambda: stretches(_drawn(30, -1_000_000, 1_000_000, 2), sum(_drawn(30, -1_000_000, 1_000_000, 2)[4:9])), 1)
check('200,000 numbers from -4 to 4', lambda: stretches(_drawn(200_000, -4, 4, 3), 5), 11_587_747)
check('200,000 numbers, all the same', lambda: stretches([2] * 200_000, 10_000), 195_001)
check('200,000 numbers, all above zero', lambda: stretches(_drawn(200_000, 1, 9, 4), 5000), 39_908)
check('200,000 numbers up to a million', lambda: stretches(_drawn(200_000, -1_000_000, 1_000_000, 5), 0), 4)
```
```hint
Say you know what the first 3 numbers come to, and what the first 7 come to. What do those two sums tell you about numbers 4 to 7?
```
```hint
A stretch that ends here comes to `k` where some earlier sum is the sum so far less `k`. How many earlier sums were that?
```
```hint
A table can hold how often each sum has been seen. Which sum has been seen once before the first number?
```
```done
One walk, and a table of the sums seen so far. Another way sorts the sums with their places, and searches them. A window that slides cannot do it: numbers may be below zero.
```
```python answer
def stretches(numbers, k):
    seen, at, n = {0: 1}, 0, 0
    for one in numbers:
        at += one
        n += seen.get(at - k, 0)
        seen[at] = seen.get(at, 0) + 1
    return n
```

# The middle of a stream
Numbers come one at a time, and after each you are asked for the middle of all that came so far. Of an even count it is the lower of the two in the middle: after 2, 8, 5 it is 5, and after 2, 8, 5, 1 it is 2.

Write a class `Stream`, whose `add(number)` takes the next number and gives the middle so far.

- Numbers are whole, and may be below zero or come again.
- What is still to come cannot be looked at.
- Several streams may be kept at once.
- A stream may be 200,000 numbers long, and for as many n² steps is too slow.

It needs A heap, and The best ten of a stream.

> **Try it.** Write `Stream`, so that it is right for any numbers, and quick for many.

```python start middle.py
class Stream:
    def __init__(self):
        self.seen = []

    def add(self, number):
        self.seen.append(number)
        return number


stream = Stream()
print([stream.add(one) for one in (2, 8, 5, 1)], 'and it should be [2, 2, 5, 2]')
```
```python tests
def _fed(numbers):
    stream = Stream()
    return [stream.add(one) for one in numbers]


def _two():
    one, other = Stream(), Stream()
    return [one.add(1), other.add(100), one.add(2), other.add(50), one.add(3)]


def _long():
    stream, x, total = Stream(), 7, 0
    for _ in range(200_000):
        x = (x * 1103515245 + 12345) % 2147483648
        total += stream.add((x >> 8) % 2_000_001 - 1_000_000)
    return total


check('one number', lambda: _fed([7]), [7])
check('two numbers', lambda: _fed([1, 2]), [1, 1])
check('the example', lambda: _fed([2, 8, 5, 1]), [2, 2, 5, 2])
check('rising', lambda: _fed(range(1, 9)), [1, 1, 2, 2, 3, 3, 4, 4])
check('falling', lambda: _fed(range(8, 0, -1)), [8, 7, 7, 6, 6, 5, 5, 4])
check('the same number again and again', lambda: _fed([8, 8, 8, 2, 8, 2, 2]), [8, 8, 8, 8, 8, 8, 8])
check('below zero', lambda: _fed([-3, -1, -2, 4, -5, 0]), [-3, -3, -2, -2, -2, -2])
check('two streams at once', _two, [1, 100, 1, 50, 2])
check('200,000 numbers, the middles added up', _long, -9_478_694_126)
```
```hint
Only the middle is asked for. Do you need all the numbers in order for that, or only to know which are below it and which above?
```
```hint
Keep the numbers in two halves, the lower and the upper. Which number of each half can be the middle, and what gives it to you quickly?
```
```hint
Two heaps do it. Python's has its smallest on top: what can you put in, in place of each number, so that the largest comes first?
```
```hint
After each number two things must hold. Nothing in the lower half is above anything in the upper, and the lower has as many numbers as the upper, or one more.
```
```done
Two heaps: the lower half with its largest on top, and the upper half with its smallest on top. The middle is always on top of one. Another way keeps a tree that is searched, and counts how many stand under each node.
```
```python answer
import heapq


class Stream:
    def __init__(self):
        self.low, self.high = [], []

    def add(self, number):
        heapq.heappush(self.low, -number)
        heapq.heappush(self.high, -heapq.heappop(self.low))
        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))
        return -self.low[0]
```

# One ride free
A town has places, and one-way roads between them, each with a cost: a whole number of 0 or more. You may ride one road of your choice for nothing, or none.

Write `cheapest(roads, start, end)`: what the cheapest way from `start` to `end` costs. `roads[place]` says where its roads lead, and what each costs. Every place is a key.

- Where there is no way, give `None`. From a place to itself it is 0.
- There may be 20,000 places and 100,000 roads, and for as many n² steps is too slow.

In the example, a, c, d costs 1 + 7 without the ride. With the road from c to d free, it costs 1.

It needs When the links have lengths, and A heap.

> **Try it.** Write `cheapest`, so that it is right for any town, and quick for a large one.

```python start free.py
def cheapest(roads, start, end):
    """roads[place] is {where a road leads: what it costs}. One road may be ridden for nothing."""
    return None


TOWN = {'a': {'b': 4, 'c': 1}, 'b': {'d': 5}, 'c': {'d': 7}, 'd': {}}
print(cheapest(TOWN, 'a', 'd'), 'and it should be 1')
```
```python tests
def _town(n, each):
    return {i: {(i * m + a) % n: (i * m + 3 * a) % 97 for m, a in each} for i in range(n)}


check('from a place to itself', lambda: cheapest({'a': {'b': 3}, 'b': {}}, 'a', 'a'), 0)
check('the example', lambda: cheapest({'a': {'b': 4, 'c': 1}, 'b': {'d': 5}, 'c': {'d': 7}, 'd': {}}, 'a', 'd'), 1)
check('one road', lambda: cheapest({'a': {'b': 7}, 'b': {}}, 'a', 'b'), 0)
check('a place that cannot be reached', lambda: cheapest({'a': {'b': 1}, 'b': {}, 'c': {}}, 'a', 'c'), None)
check('roads go one way', lambda: cheapest({'a': {}, 'b': {'a': 3}}, 'a', 'b'), None)
check('the cheapest way without the ride is not the cheapest with it', lambda: cheapest({'a': {'b': 2, 'c': 30}, 'b': {'c': 9}, 'c': {}}, 'a', 'c'), 0)
check('the ride is best kept for later', lambda: cheapest({'s': {'x': 5, 'a': 1}, 'a': {'x': 1}, 'x': {'t': 100}, 't': {}}, 's', 't'), 2)
check('roads that cost nothing', lambda: cheapest({'a': {'b': 0}, 'b': {'c': 0}, 'c': {}}, 'a', 'c'), 0)
check('a way round and back', lambda: cheapest({'a': {'b': 1}, 'b': {'a': 1, 'c': 50}, 'c': {}}, 'a', 'c'), 1)
check('a chain of 20,000 places', lambda: cheapest({i: {i + 1: (i * 7) % 10 + 1} for i in range(19_999)} | {19_999: {}}, 0, 19_999), 109_986)
check('300 places, each joined to every other', lambda: cheapest({i: {j: (i * 31 + j * 17) % 1000 + 1 for j in range(300) if j != i} for i in range(300)}, 7, 9), 0)
check('20,000 places and 100,000 roads', lambda: cheapest(_town(20_000, ((7, 1), (13, 5), (1, 1), (101, 3), (37, 11))), 0, 19_999), 88)
```
```hint
Two ways come to the same place at the same cost. One still has the ride to use, and the other has used it. Is one as good as the other?
```
```hint
So count each place as two: reached with the ride still to use, and reached with it used. In which ways can you take a road from each, and what does it cost?
```
```hint
Go through them as in "When the links have lengths". The heap holds a cost, a place, and whether the ride was used. What is settled is the last two together, never the place alone.
```
```done
Each place is reached twice over: with the ride still to use, and with it used, and the heap goes through both. Another way finds the cheapest from the start to every place, and from every place to the end along the roads turned round, and tries each road free between the two.
```
```python answer
import heapq


def cheapest(roads, start, end):
    settled = set()
    heap = [(0, start, False)]
    while heap:
        cost, place, used = heapq.heappop(heap)
        if (place, used) in settled:
            continue
        settled.add((place, used))
        if place == end:
            return cost
        for next, more in roads[place].items():
            heapq.heappush(heap, (cost + more, next, used))
            if not used:
                heapq.heappush(heap, (cost, next, True))
    return None
```
