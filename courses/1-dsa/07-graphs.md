workspace: dsa | Data structures and algorithms
project: dsa7 | 7 · Graphs

# Things and their links
A **graph** is things with links between them: streets and crossings, people who know each other, pages, tasks that wait for tasks.

The usual way to keep one is, for each thing, the list of its **neighbours**. Beside it stands the other way: a table with a 1 where two are linked. A list is smaller, and the table answers "are these two linked?" at once.

- Look at the table in Output. Links that go both ways make it the same on both sides of the slanted line.

> **Try it.** Write `neighbours(links)`. Each link goes both ways. Every thing has an entry, its neighbours in the order in which they come.

```python start links.py
def neighbours(links):
    graph = {}
    for a, b in links:
        pass
    return graph


links = [(0, 1), (0, 2), (1, 2), (2, 3), (3, 4)]
graph = neighbours(links)
print(graph)
print('@grid linked', [[int(b in graph.get(a, [])) for b in range(5)] for a in range(5)])
```
```python tests
check('five links', lambda: neighbours(links), {0: [1, 2], 1: [0, 2], 2: [0, 1, 3], 3: [2, 4], 4: [3]})
check('names will do', lambda: neighbours([('a', 'b')]), {'a': ['b'], 'b': ['a']})
check('none', lambda: neighbours([]), {})
```
```done
Half of working with graphs is to notice that you have one.
```
```python answer
def neighbours(links):
    graph = {}
    for a, b in links:
        graph.setdefault(a, []).append(b)
        graph.setdefault(b, []).append(a)
    return graph


links = [(0, 1), (0, 2), (1, 2), (2, 3), (3, 4)]
```

# Wide: the shortest way
Drop a stone in water. The ring reaches everything one step away, then everything two steps away. So the first time it reaches a place, it came by the **shortest way**.

That is **breadth-first search**: a queue of places that were reached and not looked at yet. Each place is noted as it is put in, so none is put in twice.

- Play the grid: the numbers are how far each place is. Walls are -1.

> **Try it.** Write `far(maze, start)`: how many steps to every place, in a dictionary. Walls are `#`.

```python start wide.py
from collections import deque

MAZE = ['....#...',
        '.##.#.#.',
        '.#....#.',
        '.#.####.',
        '........']


def far(maze, start):
    steps = {start: 0}
    waiting = deque([start])
    while waiting:
        row, column = waiting.popleft()
        # its four neighbours: inside, no wall, and not reached before
        print('@grid steps', [[steps.get((r, c), -1 if place == '#' else 0)
                               for c, place in enumerate(line)] for r, line in enumerate(maze)])
    return steps


print(far(MAZE, (0, 0)).get((0, 7)), 'steps to the other corner')
```
```python tests
check('to the other corner', lambda: far(MAZE, (0, 0)).get((0, 7)), 11)
check('every free place is reached', lambda: len(far(MAZE, (0, 0))), sum(row.count('.') for row in MAZE))
check('behind a wall', lambda: far(['.#.'], (0, 0)), {(0, 0): 0})
```
```done
A queue goes out in rings. This finds the fewest steps in anything: a maze, a puzzle, people who know people.
```
```python answer
from collections import deque

MAZE = ['....#...',
        '.##.#.#.',
        '.#....#.',
        '.#.####.',
        '........']


def far(maze, start):
    steps = {start: 0}
    waiting = deque([start])
    while waiting:
        row, column = waiting.popleft()
        for r, c in [(row + 1, column), (row - 1, column), (row, column + 1), (row, column - 1)]:
            if 0 <= r < len(maze) and 0 <= c < len(maze[0]) and maze[r][c] != '#' and (r, c) not in steps:
                steps[r, c] = steps[row, column] + 1
                waiting.append((r, c))
    return steps
```

# Deep: what belongs together
How many islands are on this map? Land is 1, and places that touch side by side are one island.

Go over the map. When you step on land nobody has seen, that is a new island. Then **sink all of it** before you go on: this place, its neighbours, theirs. So it is never counted again.

Going all the way down one path before the next is **depth-first search**. Recursion does it by itself.

> **Try it.** Write `sink`, and the counting. Each place is looked at a few times at most: O(size of the map).

```python start deep.py
MAP = [[1, 1, 0, 0, 0],
       [1, 0, 0, 1, 1],
       [0, 0, 1, 0, 1],
       [1, 0, 0, 0, 0]]


def islands(map):
    map = [list(row) for row in map]      # a copy we may change

    def sink(r, c):
        pass                              # outside or water? done. Else 0, and all four sides

    count = 0
    for r in range(len(map)):
        for c in range(len(map[0])):
            if map[r][c]:
                count += 1
                sink(r, c)
                print('@grid left', map)
    return count


print(islands(MAP), 'islands')
```
```python tests
check('this map', lambda: islands(MAP), 4)
check('one large one', lambda: islands([[1, 1], [1, 1]]), 1)
check('corners do not touch', lambda: islands([[1, 0], [0, 1]]), 2)
check('only water', lambda: islands([[0, 0]]), 0)
```
```done
The bucket of paint in a drawing program does just this.
```
```python answer
MAP = [[1, 1, 0, 0, 0],
       [1, 0, 0, 1, 1],
       [0, 0, 1, 0, 1],
       [1, 0, 0, 0, 0]]


def islands(map):
    map = [list(row) for row in map]

    def sink(r, c):
        if 0 <= r < len(map) and 0 <= c < len(map[0]) and map[r][c]:
            map[r][c] = 0
            for a, b in [(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)]:
                sink(a, b)

    count = 0
    for r in range(len(map)):
        for c in range(len(map[0])):
            if map[r][c]:
                count += 1
                sink(r, c)
    return count
```

# What has to come first
Shoes come after socks. Some tasks wait for others: in which order can they all be done?

Count for each task **how many it still waits for**. Those that wait for none can be done now. Doing one sets free whoever waited for it; when its count reaches 0, it is ready too.

And if tasks are left over, though none is ready? Then they wait for each other **in a ring**, and it cannot be done.

Every build of a program, and every spreadsheet, works out its order so.

> **Try it.** Write `order(needs)`. It gives `None` for a ring. Of those that are ready, the earliest to become so is first.

```python start order.py
from collections import deque


def order(needs):
    """needs[a] is the list of what has to be done before a."""
    left = {task: len(before) for task, before in needs.items()}
    ready = deque(task for task in needs if left[task] == 0)
    done = []
    while ready:
        task = ready.popleft()
        done.append(task)
        # whoever needed it waits for one less
    return done


print(order({'socks': [], 'shoes': ['socks', 'trousers'], 'trousers': [], 'walk': ['shoes']}))
```
```python tests
check('getting dressed', lambda: order({'socks': [], 'shoes': ['socks', 'trousers'], 'trousers': [], 'walk': ['shoes']}), ['socks', 'trousers', 'shoes', 'walk'])
check('a ring', lambda: order({'a': ['b'], 'b': ['a']}), None)
check('a ring behind something', lambda: order({'x': [], 'a': ['b', 'x'], 'b': ['a']}), None)
check('nothing', lambda: order({}), [])
```
```done
It is called a topological sort. Neural networks use it as well: to work backwards through what was computed.
```
```python answer
from collections import deque


def order(needs):
    left = {task: len(before) for task, before in needs.items()}
    ready = deque(task for task in needs if left[task] == 0)
    done = []
    while ready:
        task = ready.popleft()
        done.append(task)
        for other, before in needs.items():
            if task in before:
                left[other] -= 1
                if left[other] == 0:
                    ready.append(other)
    return done if len(done) == len(needs) else None
```

# When the links have lengths
Streets are not all as long. The fewest streets need not be the shortest way.

**Dijkstra's** idea: always go on from the place that is **nearest of all reached so far**. No way to it can be shorter, since any other would begin farther out. So its distance is settled.

A heap hands out the nearest. When a shorter way to a place is found, it is put in again. The old entry comes out later, and is skipped.

It needs lengths that are never below 0.

> **Try it.** Write `far(roads, start)`: the length of the shortest way to each place.

```python start dijkstra.py
import heapq

ROADS = {'a': {'b': 7, 'c': 3}, 'b': {'d': 2}, 'c': {'b': 1, 'd': 8}, 'd': {}}


def far(roads, start):
    settled = {}
    heap = [(0, start)]
    while heap:
        length, place = heapq.heappop(heap)
        # settled before? skip it. Else settle it, and put in where its roads lead
    return settled


print(far(ROADS, 'a'))
```
```python tests
check('four places', lambda: far(ROADS, 'a'), {'a': 0, 'c': 3, 'b': 4, 'd': 6})
check('what cannot be reached is not there', lambda: far(ROADS, 'd'), {'d': 0})
check('a long way round that is shorter', lambda: far({1: {2: 10, 3: 1}, 3: {4: 1}, 4: {2: 1}, 2: {}}, 1)[2], 3)
```
```done
Maps, networks and games all find their way with this, or with A*, which also looks which way the goal is.
```
```python answer
import heapq

ROADS = {'a': {'b': 7, 'c': 3}, 'b': {'d': 2}, 'c': {'b': 1, 'd': 8}, 'd': {}}


def far(roads, start):
    settled = {}
    heap = [(0, start)]
    while heap:
        length, place = heapq.heappop(heap)
        if place in settled:
            continue
        settled[place] = length
        for next, more in roads[place].items():
            if next not in settled:
                heapq.heappush(heap, (length + more, next))
    return settled
```

# Are they in one group?
Friends become friends, one pair at a time. At any moment: are these two in the same circle?

Let everyone point to somebody of their group, and the **head** points to itself. To join two groups, let one head point to the other. Two are together if following the arrows leads to the same head.

The trick that makes it quick: whenever you follow a path, let everyone on it **point straight to the head**. After that it costs almost nothing. This is **union-find**.

> **Try it.** Write `head` and `join`. `join` says whether they were apart before.

```python start groups.py
class Groups:
    def __init__(self, n):
        self.up = list(range(n))

    def head(self, one):
        return one                   # follow self.up to the head, and shorten the way

    def join(self, a, b):
        return False


g = Groups(6)
print(g.join(0, 1), g.join(2, 3), g.join(1, 3), g.join(0, 2))
print([g.head(i) for i in range(6)])
```
```python tests
def play():
    g = Groups(6)
    said = [g.join(0, 1), g.join(2, 3), g.join(1, 3), g.join(0, 2)]
    return said, g.head(0) == g.head(3), g.head(0) == g.head(4), len({g.head(i) for i in range(6)})
check('six people', play, ([True, True, True, False], True, False, 3))
def chain():
    g = Groups(900)
    for i in range(899):
        g.join(i, i + 1)
    return len({g.head(i) for i in range(900)})
check('a long chain of friends', chain, 1)
```
```done
Join the closest two places, again and again, unless they are together already. That builds the cheapest network: Kruskal's algorithm.
```
```python answer
class Groups:
    def __init__(self, n):
        self.up = list(range(n))

    def head(self, one):
        top = one
        while self.up[top] != top:
            top = self.up[top]
        while self.up[one] != top:
            self.up[one], one = top, self.up[one]
        return top

    def join(self, a, b):
        a, b = self.head(a), self.head(b)
        if a == b:
            return False
        self.up[a] = b
        return True
```
