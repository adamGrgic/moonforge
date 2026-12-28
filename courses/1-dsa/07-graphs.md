workspace: dsa | Data structures and algorithms
project: dsa7 | 7 · Graphs

# Things and their links
## Neighbours, or a table
A **graph** is things with links between them: streets and crossings, people who know each other, pages, tasks that wait for tasks.

The usual way to keep one is, for each thing, the list of its **neighbours**. Beside it stands the other way: a table with a 1 where two are linked. A list is smaller, and the table answers "are these two linked?" at once.

- Look at the table in Output. Links that go both ways make it the same on both sides of the slanted line from top left to bottom right.

![The five links of the lesson, each a line, since each goes both ways: 2 has three neighbours, and 4 has one](figures/links.svg)

**In practice.** A table that is nearly all zeros is called a sparse matrix. Programs keep only what is not 0, and where it stands. The table of which page links to which is one: a page links to a few others, of thousands of millions.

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

## Links that go one way
Some links go **one way**: who follows whom, which page links to which. Then the table is no longer the same on both sides of its slanted line.

Which people follow each other? With lists of neighbours you would walk a list for every link. Here a third way of keeping a graph pays: a **set of links**, which answers "is there a link from b to a?" at once.

> **Then.** Write `mutual(follows)`: the pairs who follow each other, each once, the smaller name first, in order. It must answer for 75,000 links within a second and a half.

```python start follows.py
import time

FOLLOWS = [('ann', 'bo'), ('bo', 'ann'), ('bo', 'cy'), ('cy', 'di'), ('di', 'cy'), ('ed', 'ann')]


def mutual(follows):
    return []


print(mutual(FOLLOWS))
```
```python tests
check('six links', lambda: mutual(FOLLOWS), [('ann', 'bo'), ('cy', 'di')])
check('one way only', lambda: mutual([('a', 'b')]), [])
check('none', lambda: mutual([]), [])
MIXED = [('k', 'l'), ('g', 'h'), ('c', 'd'), ('i', 'j'), ('a', 'b'), ('e', 'f')]
check('in order, however the links come', lambda: mutual(MIXED + [(b, a) for a, b in MIXED]), sorted(MIXED))
def quick():
    many = [(i, i + 1) for i in range(50_000)] + [(i + 1, i) for i in range(0, 50_000, 2)]
    began = time.perf_counter()
    found = mutual(many)
    return len(found) == 25_000 and found[0] == (0, 1) and time.perf_counter() - began < 1.5
check('75,000 links within a second and a half', quick)
```
```done
The same graph kept two ways, each good at one question. Real programs often keep both.
```
```python answer
import time

FOLLOWS = [('ann', 'bo'), ('bo', 'ann'), ('bo', 'cy'), ('cy', 'di'), ('di', 'cy'), ('ed', 'ann')]


def mutual(follows):
    links = set(follows)
    return sorted((a, b) for a, b in links if a < b and (b, a) in links)
```
```python fails as-they-come
import time

FOLLOWS = [('ann', 'bo'), ('bo', 'ann'), ('bo', 'cy'), ('cy', 'di'), ('di', 'cy'), ('ed', 'ann')]


def mutual(follows):
    links = set(follows)
    return [(a, b) for a, b in follows if a < b and (b, a) in links]
```

## What each way costs in room
Say a town of 10,000 people, each with 10 friends. Friendship goes both ways.

- The table has a row for each person and a column for each person, and a cell wherever they cross, linked or not.
- The lists hold each friend of each person once. So a friendship is there twice, once in the list of each.

Work both out on paper, without running anything.

> **Then.** Write the number of cells in `CELLS`, and of entries in all the lists in `ENTRIES`. Then run it.

```python start room.py
PEOPLE = 10_000
FRIENDS = 10

CELLS = None
ENTRIES = None

if CELLS and ENTRIES:
    print('the table is', CELLS // ENTRIES, 'times as large as the lists')
```
```python tests
check('cells in the table', lambda: CELLS == PEOPLE * PEOPLE)
check('entries in the lists', lambda: ENTRIES == PEOPLE * FRIENDS)
```
```done
A hundred million cells against a hundred thousand entries: a thousand times the room, mostly zeros. Graphs of people are thin, and lists suit them.
```
```python answer
PEOPLE = 10_000
FRIENDS = 10

CELLS = 100_000_000
ENTRIES = 100_000
```

# Wide: the shortest way
## Rings in water
Drop a stone in water. The ring reaches everything one step away, then everything two steps away. So the first time it reaches a place, it came by the **shortest way**.

That is **breadth-first search**: a queue of places that were reached and not looked at yet. Each place is noted as it is put in, so none is put in twice.

Run the example on six friends, and read the rings: who is one step from Ann, who is two.

```python example rings.py
from collections import deque

FRIENDS = {'ann': ['bo', 'cy'], 'bo': ['ann', 'di'], 'cy': ['ann', 'di', 'ed'],
           'di': ['bo', 'cy', 'fay'], 'ed': ['cy'], 'fay': ['di']}

steps = {'ann': 0}
waiting = deque(['ann'])
while waiting:
    one = waiting.popleft()
    for friend in FRIENDS[one]:
        if friend not in steps:
            steps[friend] = steps[one] + 1
            waiting.append(friend)

for ring in range(max(steps.values()) + 1):
    print(ring, 'steps from ann:', [one for one in steps if steps[one] == ring])
```

## Now on a map
A maze is a graph too. Each free place is linked to the free places above, below and beside it, and walls are linked to nothing.

- Play the grid: the numbers are how far each place is. Walls are -1, and 0 is the start and every place not reached yet.

Step it: each step is one ring. Every place of a ring is one step further than the ring before, and none is reached twice.

```sim
// Breadth first on a maze: from the start, every free place one step away, then every place two steps away, ring by ring. The number on a place is how far it is.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'start', kind: 'choice', default: 'top left', options: ['top left', 'middle', 'bottom right'], says: 'Where the search begins' }],
        measures: [{ name: 'reached' }, { name: 'ring' }],
      },
      init(params) {
        const maze = ['....#...', '.##.#.#.', '.#....#.', '.#.####.', '........'];
        const start = { 'top left': [0, 0], middle: [2, 3], 'bottom right': [4, 7] }[params.start];
        const far = maze.map((line) => [...line].map(() => -1));
        far[start[0]][start[1]] = 0;
        return { maze, far, ring: [start], step: 0, reached: 1 };
      },
      step(state) {
        if (!state.ring.length) return state;
        const far = state.far.map((row) => [...row]);
        const next = [];
        for (const [r, c] of state.ring) {
          for (const [a, b] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
            if (a < 0 || b < 0 || a >= state.maze.length || b >= state.maze[0].length) continue;
            if (state.maze[a][b] === '#' || far[a][b] >= 0) continue;
            far[a][b] = state.step + 1;
            next.push([a, b]);
          }
        }
        return { ...state, far, ring: next, step: state.step + 1, reached: state.reached + next.length };
      },
      measures: (state) => ({ reached: state.reached, ring: state.ring.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const rows = state.maze.length;
        const cols = state.maze[0].length;
        const size = Math.min((view.width - 24) / cols, (view.height - 50) / rows);
        c.font = '13px sans-serif';
        for (let r = 0; r < rows; r += 1) {
          for (let k = 0; k < cols; k += 1) {
            const x = 12 + k * size;
            const y = 8 + r * size;
            const far = state.far[r][k];
            c.fillStyle = state.maze[r][k] === '#' ? view.look.dim : far < 0 ? view.look.faint : far === state.step ? view.look.accent : view.look.inks[far % 2 ? 2 : 0];
            c.fillRect(x + 1, y + 1, size - 2, size - 2);
            if (far >= 0) {
              c.fillStyle = view.look.ground;
              c.fillText(String(far), x + size / 2 - 6, y + size / 2 + 5);
            }
          }
        }
        c.fillStyle = view.look.ink;
        c.fillText(state.ring.length ? `Ring ${state.step}: ${state.ring.length} places, ${state.reached} reached` : `Everything reached: ${state.reached} places`, 12, view.height - 12);
      },
      says: (state) => `Ring ${state.step}, ${state.reached} places reached.`,
    },
  },
  { title: 'Rings on a maze', steps: 14, rate: 2, charts: ['ring'] },
);
```

**In practice.** Mathematicians count steps from Paul Erdős, who wrote papers with hundreds of others. Whoever wrote one with Erdős has the Erdős number 1, their other co-authors have 2, and so on. The shortest way counts.

> **Try it.** Write `far(maze, start)`: a dictionary with every place that can be reached, as `(row, column)`, and how many steps it is away. Walls are `#`.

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
check('to the corner below', lambda: far(MAZE, (0, 0)).get((4, 0)), 4)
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
            inside = 0 <= r < len(maze) and 0 <= c < len(maze[0])
            if inside and maze[r][c] != '#' and (r, c) not in steps:
                steps[r, c] = steps[row, column] + 1
                waiting.append((r, c))
    return steps
```
```python answer the-picture-left-in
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
            inside = 0 <= r < len(maze) and 0 <= c < len(maze[0])
            if inside and maze[r][c] != '#' and (r, c) not in steps:
                steps[r, c] = steps[row, column] + 1
                waiting.append((r, c))
        print('@grid steps', [[steps.get((r, c), -1 if place == '#' else 0)
                               for c, place in enumerate(line)] for r, line in enumerate(maze)])
    return steps
```
```python fails the-last-put-in-first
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
        row, column = waiting.pop()
        for r, c in [(row + 1, column), (row - 1, column), (row, column - 1), (row, column + 1)]:
            inside = 0 <= r < len(maze) and 0 <= c < len(maze[0])
            if inside and maze[r][c] != '#' and (r, c) not in steps:
                steps[r, c] = steps[row, column] + 1
                waiting.append((r, c))
    return steps
```

## Which way to go
How far is good to know. Which way is better. Let each place remember **where it was reached from**. Then walk back from the goal along those, and turn the list round.

Or use what `far` already gives: from the goal, step to any neighbour one step nearer, until you reach the start.

> **Then.** Write `way(maze, start, goal)`: the places on a shortest way, the start and the goal with them, or None if there is none.

```python start way.py on
def way(maze, start, goal):
    return None


print(way(MAZE, (0, 0), (0, 7)))
```
```python tests
def walked(path, maze):
    if not path:
        return 'no way'
    if not all(abs(a[0] - b[0]) + abs(a[1] - b[1]) == 1 for a, b in zip(path, path[1:])):
        return 'a way that jumps between places that do not touch'
    if not all(maze[r][c] != '#' for r, c in path):
        return 'a way through a wall'
    return f'a way from {path[0]} to {path[-1]}'
check('to the other corner', lambda: walked(way(MAZE, (0, 0), (0, 7)), MAZE), 'a way from (0, 0) to (0, 7)')
check('as short as can be', lambda: len(way(MAZE, (0, 0), (0, 7))), 12)
check('to the corner below', lambda: walked(way(MAZE, (0, 0), (4, 0)), MAZE), 'a way from (0, 0) to (4, 0)')
check('that one as short as can be', lambda: len(way(MAZE, (0, 0), (4, 0))), 5)
check('to where it starts', lambda: way(MAZE, (2, 2), (2, 2)), [(2, 2)])
check('behind a wall', lambda: way(['.#.'], (0, 0), (0, 2)), None)
check('back from the other corner, which goes left and up: as short', lambda: len(way(MAZE, (0, 7), (0, 0))), 12)
```
```done
Twelve places, eleven steps. Route planners keep "where did I come from" beside "how far".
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
            inside = 0 <= r < len(maze) and 0 <= c < len(maze[0])
            if inside and maze[r][c] != '#' and (r, c) not in steps:
                steps[r, c] = steps[row, column] + 1
                waiting.append((r, c))
    return steps


def way(maze, start, goal):
    steps = far(maze, start)
    if goal not in steps:
        return None
    path = [goal]
    while path[-1] != start:
        row, column = path[-1]
        near = [(row + 1, column), (row - 1, column), (row, column + 1), (row, column - 1)]
        path.append(next(p for p in near if steps.get(p) == steps[row, column] - 1))
    return path[::-1]
```
```python answer where-each-was-reached-from
from collections import deque

MAZE = ['....#...',
        '.##.#.#.',
        '.#....#.',
        '.#.####.',
        '........']


def way(maze, start, goal):
    came = {start: None}
    waiting = deque([start])
    while waiting:
        row, column = waiting.popleft()
        for r, c in [(row - 1, column), (row + 1, column), (row, column - 1), (row, column + 1)]:
            if 0 <= r < len(maze) and 0 <= c < len(maze[0]) and maze[r][c] != '#' and (r, c) not in came:
                came[r, c] = (row, column)
                waiting.append((r, c))
    if goal not in came:
        return None
    path = []
    while goal is not None:
        path.append(goal)
        goal = came[goal]
    return path[::-1]
```
```python fails the-last-put-in-first
from collections import deque

MAZE = ['....#...',
        '.##.#.#.',
        '.#....#.',
        '.#.####.',
        '........']


def way(maze, start, goal):
    came = {start: None}
    waiting = deque([start])
    while waiting:
        row, column = waiting.pop()
        for r, c in [(row + 1, column), (row - 1, column), (row, column - 1), (row, column + 1)]:
            if 0 <= r < len(maze) and 0 <= c < len(maze[0]) and maze[r][c] != '#' and (r, c) not in came:
                came[r, c] = (row, column)
                waiting.append((r, c))
    if goal not in came:
        return None
    path = []
    while goal is not None:
        path.append(goal)
        goal = came[goal]
    return path[::-1]
```

## A graph that is not drawn
From `cold` to `warm`, changing one letter at a time, and each step a word. How few steps?

Nobody hands you a graph. But there is one: the words are the places, and two words are linked if they differ in one letter. Find each word's neighbours as you come to it, and go wide.

> **Then.** Write `ladder(words, first, last)`: the fewest changes, or -1 if there is no way.

```python start ladder.py
from collections import deque

WORDS = ['cold', 'cord', 'card', 'ward', 'warm', 'core', 'wore', 'word', 'worm',
         'corm', 'wold', 'bold', 'bolt', 'colt', 'coat', 'zany']


def ladder(words, first, last):
    return -1


print(ladder(WORDS, 'cold', 'warm'))
```
```python tests
check('cold to warm', lambda: ladder(WORDS, 'cold', 'warm'), 4)
check('cold to coat', lambda: ladder(WORDS, 'cold', 'coat'), 2)
check('no change', lambda: ladder(WORDS, 'cold', 'cold'), 0)
check('no way there', lambda: ladder(WORDS, 'cold', 'zany'), -1)
RING = ['aaa', 'baa', 'bba', 'bbb', 'abb', 'aab']
check('both ways round a ring of six', lambda: [ladder(RING, 'aaa', last) for last in ('bba', 'abb')], [2, 2])
check('a letter that has moved has changed', lambda: ladder(['cold', 'lock'], 'cold', 'lock'), -1)
```
```done
The hard part was to see the graph. After that it was the queue from before.
```
```python answer
from collections import deque

WORDS = ['cold', 'cord', 'card', 'ward', 'warm', 'core', 'wore', 'word', 'worm',
         'corm', 'wold', 'bold', 'bolt', 'colt', 'coat', 'zany']


def ladder(words, first, last):
    steps = {first: 0}
    waiting = deque([first])
    while waiting:
        word = waiting.popleft()
        if word == last:
            return steps[word]
        for other in words:
            if other not in steps and len(other) == len(word) and sum(a != b for a, b in zip(word, other)) == 1:
                steps[other] = steps[word] + 1
                waiting.append(other)
    return -1
```
```python fails the-last-put-in-first
from collections import deque

WORDS = ['cold', 'cord', 'card', 'ward', 'warm', 'core', 'wore', 'word', 'worm',
         'corm', 'wold', 'bold', 'bolt', 'colt', 'coat', 'zany']


def ladder(words, first, last):
    steps = {first: 0}
    waiting = deque([first])
    while waiting:
        word = waiting.pop()
        for other in words:
            if other not in steps and sum(a != b for a, b in zip(word, other)) == 1:
                steps[other] = steps[word] + 1
                waiting.append(other)
    return steps.get(last, -1)
```
```python fails three-letters-in-common
from collections import deque

WORDS = ['cold', 'cord', 'card', 'ward', 'warm', 'core', 'wore', 'word', 'worm',
         'corm', 'wold', 'bold', 'bolt', 'colt', 'coat', 'zany']


def ladder(words, first, last):
    steps = {first: 0}
    waiting = deque([first])
    while waiting:
        word = waiting.popleft()
        for other in words:
            if other not in steps and len(set(word) & set(other)) == len(word) - 1:
                steps[other] = steps[word] + 1
                waiting.append(other)
    return steps.get(last, -1)
```

# Deep: what belongs together
## Count the islands
How many islands are on this map? Land is 1, and places that touch side by side are one island.

Go over the map. When you step on land nobody has seen, that is a new island. Then **sink all of it** before you go on: this place, its neighbours, theirs. So it is never counted again.

Going all the way down one path before the next is **depth-first search**. Recursion does it by itself.

Step it with a pile, then with a queue. Both reach every place of the island, in very different orders: the pile runs off down one path, the queue spreads in rings.

```sim
// Sinking an island one place at a time, from a pile or from a queue. A pile goes deep along one path before the next; a queue goes wide, ring by ring. Both sink it all.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'keep', kind: 'choice', default: 'a pile', options: ['a pile', 'a queue'], says: 'Where the places still to sink are kept' }],
        measures: [{ name: 'sunk' }, { name: 'waiting' }],
      },
      init(params) {
        const land = ['..######....', '.########...', '#####..####.', '.####..#####', '..##########', '....######..'];
        const when = land.map((line) => [...line].map(() => -1));
        return { land, when, waiting: [[2, 0]], deep: params.keep === 'a pile', sunk: 0 };
      },
      step(state) {
        const waiting = [...state.waiting];
        const when = state.when.map((row) => [...row]);
        while (waiting.length) {
          const [r, c] = state.deep ? waiting.pop() : waiting.shift();
          if (r < 0 || c < 0 || r >= state.land.length || c >= state.land[0].length) continue;
          if (state.land[r][c] !== '#' || when[r][c] >= 0) continue;
          when[r][c] = state.sunk;
          waiting.push([r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]);
          return { ...state, waiting, when, sunk: state.sunk + 1 };
        }
        return { ...state, waiting };
      },
      measures: (state) => ({ sunk: state.sunk, waiting: state.waiting.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const rows = state.land.length;
        const cols = state.land[0].length;
        const size = Math.min((view.width - 24) / cols, (view.height - 50) / rows);
        for (let r = 0; r < rows; r += 1) {
          for (let k = 0; k < cols; k += 1) {
            const when = state.when[r][k];
            const land = state.land[r][k] === '#';
            c.fillStyle = !land ? view.look.ground : when < 0 ? view.look.tints.green : when === state.sunk - 1 ? view.look.accent : view.look.inks[0];
            c.globalAlpha = land && when >= 0 ? 0.35 + (0.65 * (when + 1)) / Math.max(1, state.sunk) : 1;
            c.fillRect(12 + k * size + 1, 8 + r * size + 1, size - 2, size - 2);
            c.globalAlpha = 1;
          }
        }
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`${state.sunk} places sunk; ${state.waiting.length} waiting in ${state.deep ? 'the pile' : 'the queue'}`, 12, view.height - 12);
      },
      says: (state) => `${state.sunk} sunk, ${state.waiting.length} waiting.`,
    },
  },
  { title: 'Deep or wide', steps: 60, rate: 6, charts: ['waiting'] },
);
```

**In practice.** Many languages clear up memory by a search like this, called mark and sweep. They start from what the program still uses, follow every link, and mark what they reach. Whatever has no mark is thrown away.

> **Try it.** Write `sink`. The counting is there already, and calls it once for each island. Each place is looked at a few times at most: O(size of the map).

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
check('land joined only by a step to the left is one island', lambda: islands([[0, 1], [1, 1]]), 1)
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
```python answer the-picture-left-in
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
                print('@grid left', map)
    return count
```

## Too deep to recurse
Run it on the large map: one island of 200 by 200 places. Python stops, about a thousand calls deep. Every place of the island waited for its neighbour's call to end.

The cure is the one you met with trees: keep the **pile yourself**. Put the first place on it. Take one off, sink it if it is land, and put its four sides on.

> **Then.** Rewrite `sink` with a pile, so the large map works, and the small one still has 4 islands. Take out `print('@grid left', map)` first: the large map is too much to print.

```python start big.py on
BIG = [[1] * 200 for _ in range(200)]
print(islands(BIG), 'island on the large map')
```
```python tests
def silent(map):
    globals()['print'] = lambda *said, **how: None      # a map of this size, printed at each island, is too much to keep
    try:
        return islands(map)
    finally:
        del globals()['print']
check('this map', lambda: islands(MAP), 4)
check('the large map', lambda: silent(BIG), 1)
check('a large striped one', lambda: silent([[1] * 300 if r % 2 == 0 else [0] * 300 for r in range(300)]), 150)
check('corners do not touch', lambda: islands([[1, 0], [0, 1]]), 2)
```
```done
Same order of work, and now no limit but memory. Programs that fill large pictures often work so.
```
```python answer
MAP = [[1, 1, 0, 0, 0],
       [1, 0, 0, 1, 1],
       [0, 0, 1, 0, 1],
       [1, 0, 0, 0, 0]]


def islands(map):
    map = [list(row) for row in map]

    def sink(r, c):
        pile = [(r, c)]
        while pile:
            r, c = pile.pop()
            if 0 <= r < len(map) and 0 <= c < len(map[0]) and map[r][c]:
                map[r][c] = 0
                pile += [(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)]

    count = 0
    for r in range(len(map)):
        for c in range(len(map[0])):
            if map[r][c]:
                count += 1
                sink(r, c)
    return count


BIG = [[1] * 200 for _ in range(200)]
```
```python answer the-print-left-in
MAP = [[1, 1, 0, 0, 0],
       [1, 0, 0, 1, 1],
       [0, 0, 1, 0, 1],
       [1, 0, 0, 0, 0]]


def islands(map):
    map = [list(row) for row in map]

    def sink(r, c):
        pile = [(r, c)]
        while pile:
            r, c = pile.pop()
            if 0 <= r < len(map) and 0 <= c < len(map[0]) and map[r][c]:
                map[r][c] = 0
                pile.extend([(r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)])

    count = 0
    for r in range(len(map)):
        for c in range(len(map[0])):
            if map[r][c]:
                count += 1
                sink(r, c)
                print('@grid left', map)
    return count


print(islands(MAP), 'islands')
BIG = [[1] * 200 for _ in range(200)]
```

## Lakes
Now the water. A **lake** is water that cannot reach the edge of the map. Water that touches the edge is sea.

Going over the map and counting the water would count the sea too. So begin at the **edges**: drain every water place there, and all the water joined to it. What water is left is lakes. Count them as you counted islands.

> **Then.** Write `lakes(map)`. Water is 0, land is 1. Work on a copy, as `islands` did: drain `MAP` itself, and the next count finds no lakes. `islands` is not in this program, so write what you need of it again.

```python start lakes.py
MAP = [[1, 1, 1, 1, 1],
       [1, 0, 1, 0, 1],
       [1, 1, 1, 0, 1],
       [1, 0, 1, 1, 1],
       [0, 1, 1, 1, 1]]


def lakes(map):
    return 0


print(lakes(MAP), 'lakes')
```
```python tests
check('this map', lambda: lakes(MAP), 3)
check('sea alone', lambda: lakes([[0, 0], [0, 0]]), 0)
check('land alone', lambda: lakes([[1, 1], [1, 1]]), 0)
check('a lake that is nearly sea', lambda: lakes([[1, 1, 1, 1], [1, 0, 0, 1], [1, 1, 0, 0], [1, 1, 1, 1]]), 0)
check('a lake with an island in it', lambda: lakes([[1] * 5, [1, 0, 0, 0, 1], [1, 0, 1, 0, 1], [1, 0, 0, 0, 1], [1] * 5]), 1)
check('water at the top edge, on a map wider than it is high, is sea', lambda: lakes([[1, 1, 1, 0, 1], [1, 1, 1, 0, 1], [1, 1, 1, 1, 1]]), 0)
```
```done
Begin from where the answer is certain, here the edges, and let the search take what it reaches. What is left is the answer.
```
```python answer
MAP = [[1, 1, 1, 1, 1],
       [1, 0, 1, 0, 1],
       [1, 1, 1, 0, 1],
       [1, 0, 1, 1, 1],
       [0, 1, 1, 1, 1]]


def lakes(map):
    map = [list(row) for row in map]
    rows, cols = len(map), len(map[0])

    def drain(r, c):
        pile = [(r, c)]
        while pile:
            r, c = pile.pop()
            if 0 <= r < rows and 0 <= c < cols and map[r][c] == 0:
                map[r][c] = 1
                pile += [(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)]

    for r in range(rows):
        for c in range(cols):
            if r in (0, rows - 1) or c in (0, cols - 1):
                drain(r, c)
    count = 0
    for r in range(rows):
        for c in range(cols):
            if map[r][c] == 0:
                count += 1
                drain(r, c)
    return count
```

# What has to come first
## Tasks that wait
Shoes come after socks. Some tasks wait for others: in which order can they all be done?

```diagram
across
title: Getting dressed: each arrow points to a task that waits for the one it comes from
socks[Socks]:::0 --> shoes[Shoes]:::2
trousers[Trousers]:::1 --> shoes
shoes --> walk(Walk):::3
```

Count for each task **how many it still waits for**. Those that wait for none can be done now. Doing one sets free whoever waited for it; when its count reaches 0, it is ready too.

And if tasks are left over, though none is ready? Then they wait for each other **in a ring**, and it cannot be done.

Programs are built, and spreadsheets worked out, in an order of this kind.

**In practice.** Programs can wait in a ring too, each holding what the next one needs. Then none of them ever goes on, which is called a deadlock. Many databases look for such rings, and stop one of those waiting to free the others.

> **Try it.** Write `order(needs)`. It gives `None` for a ring. Of those that are ready, the earliest to become so is first. Of two that become so at once, it is the one that stands first in `needs`.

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

## Who is waiting for me?
`order` works, and hides a slow line. Each time a task is done, it asks **every** task whether it was waiting. With 3,000 tasks that is millions of questions.

Turn the lists round once, before you begin. For each task, note who waits for it. Then a task that is done tells only those.

Run it: 3,000 tasks, each waiting for the one before.

> **Then.** Make `order` walk over `needs` only a few times, giving the same answers as before. The check counts those walks, and how often it is asked about a task.

```python start waiting.py on
import time

line = {0: []}
for i in range(1, 3000):
    line[i] = [i - 1]
began = time.perf_counter()
order(line)
print('3,000 tasks took', round(time.perf_counter() - began, 2), 's')
```
```python tests
check('getting dressed', lambda: order({'socks': [], 'shoes': ['socks', 'trousers'], 'trousers': [], 'walk': ['shoes']}), ['socks', 'trousers', 'shoes', 'walk'])
check('a ring', lambda: order({'a': ['b'], 'b': ['a']}), None)
check('nothing', lambda: order({}), [])
class Walked(dict):
    walks = 0
    def __iter__(self):
        Walked.walks += 1
        return super().__iter__()
    def items(self):
        Walked.walks += 1
        return super().items()
    def keys(self):
        Walked.walks += 1
        return super().keys()
    def values(self):
        Walked.walks += 1
        return super().values()
def few(needs):
    needs = Walked(needs)
    Walked.walks = 0
    done = order(needs)
    return done is not None and len(done) == len(needs) and Walked.walks <= 20
check('a line of 3,000, walked at most 20 times', lambda: few({i: [i - 1] if i else [] for i in range(3000)}), True)
check('3,000 waiting for one, walked at most 20 times', lambda: few({i: [0] if i else [] for i in range(3000)}), True)
class Task(int):
    asked = 0
    def __eq__(self, other):
        Task.asked += 1
        return int.__eq__(self, other)
    def __hash__(self):
        Task.asked += 1
        return int.__hash__(self)
def asked():
    tasks = [Task(i) for i in range(600)]
    needs = {task: tasks[i - 1:i] if i else [] for i, task in enumerate(tasks)}
    Task.asked = 0
    done = order(needs)
    return Task.asked if done == tasks else 10 ** 9
check('600 in a line, each asked about at most 50 times', lambda: asked() <= 50 * 600)
```
```done
Each link is now looked at once from each end: O(tasks + links). The same answer, and a better shape to hold it in.
```
```python answer
from collections import deque
import time


def order(needs):
    left = {task: len(before) for task, before in needs.items()}
    waiting = {task: [] for task in needs}
    for task, before in needs.items():
        for one in before:
            waiting[one].append(task)
    ready = deque(task for task in needs if left[task] == 0)
    done = []
    while ready:
        task = ready.popleft()
        done.append(task)
        for other in waiting[task]:
            left[other] -= 1
            if left[other] == 0:
                ready.append(other)
    return done if len(done) == len(needs) else None
```
```python answer with-sets-and-a-list
import time


def order(needs):
    waiting = {}
    left = {}
    for task in needs:
        left[task] = set(needs[task])
        for one in needs[task]:
            if one not in waiting:
                waiting[one] = []
            waiting[one].append(task)
    done = [task for task in needs if not left[task]]
    at = 0
    while at < len(done):
        for other in waiting.get(done[at], []):
            left[other].remove(done[at])
            if not left[other]:
                done.append(other)
        at += 1
    return done if len(done) == len(needs) else None
```
```python fails every-task-of-left
from collections import deque
import time


def order(needs):
    left = {task: len(before) for task, before in needs.items()}
    ready = deque(task for task in left if left[task] == 0)
    done = []
    while ready:
        task = ready.popleft()
        done.append(task)
        for other in left:
            if task in needs[other]:
                left[other] -= 1
                if left[other] == 0:
                    ready.append(other)
    return done if len(done) == len(needs) else None
```

## How long it all takes
Each task now takes some minutes, and there are hands enough for everything that is ready. When is all of it done?

A task can begin once **the last** of what it needs is done. So its end is its own time after the latest end among those it needs. The whole is done at the latest end of all.

Walk the tasks in an order where each comes after what it needs. (`order` is not in this program: write it again.) Or ask of each task when it ends, and remember the answers. A task that needs nothing begins at 0: `max` of nothing is an error, but `max(ends, default=0)` gives 0.

A dinner, with each task's minutes and its earliest end. The tasks on the longest way, in one hue, decide when it is all done.

```diagram
across
title: Cooking a dinner: each task ends its own minutes after the latest end among those it waits for; the longest way decides the whole
shop[Shop: 30, ends at 30]:::1 --> chop[Chop: 10, ends at 40]:::1
chop --> cook[Cook: 15, ends at 55]:::1
boil[Boil water: 8, ends at 8]:::0 --> cook
cook --> eat(Eat: 20, ends at 75):::1
lay[Lay the table: 5, ends at 5]:::0 --> eat
```

> **Then.** Write `finish(needs, takes)`.

```python start finish.py
NEEDS = {'socks': [], 'shoes': ['socks', 'trousers'], 'trousers': [], 'walk': ['shoes']}
TAKES = {'socks': 2, 'trousers': 3, 'shoes': 1, 'walk': 10}


def finish(needs, takes):
    """When all is done, if every task begins as soon as what it needs is done."""
    return sum(takes.values())


print(finish(NEEDS, TAKES), 'minutes')
```
```python tests
check('getting dressed', lambda: finish(NEEDS, TAKES), 14)
check('side by side', lambda: finish({'a': [], 'b': []}, {'a': 4, 'b': 6}), 6)
check('a diamond', lambda: finish({'a': [], 'b': ['a'], 'c': ['a'], 'd': ['b', 'c']}, {'a': 1, 'b': 5, 'c': 2, 'd': 1}), 7)
check('nothing', lambda: finish({}, {}), 0)
```
```done
The tasks on that longest way are the **critical path**: one minute lost on any of them is a minute lost on the whole. The others have time to spare.
```
```python answer
NEEDS = {'socks': [], 'shoes': ['socks', 'trousers'], 'trousers': [], 'walk': ['shoes']}
TAKES = {'socks': 2, 'trousers': 3, 'shoes': 1, 'walk': 10}


def finish(needs, takes):
    ends = {}

    def end(task):
        if task not in ends:
            ends[task] = takes[task] + max((end(one) for one in needs[task]), default=0)
        return ends[task]

    return max((end(task) for task in needs), default=0)
```

# When the links have lengths
## The nearest first
Streets are not all as long. The fewest streets need not be the shortest way.

**Dijkstra's** idea: always go on from the place that is **nearest of all reached so far**. No way to it can be shorter, since any other would begin farther out. So its distance is settled.

A heap hands out the nearest. When a shorter way to a place is found, it is put in again. The old entry comes out later, and is skipped.

It needs lengths that are never below 0.

```diagram
across
title: The roads of the lesson, one way each, with their lengths: the shortest way to b is not the road straight there
a(a):::0 -- 7 --> b(b):::0
a -- 3 --> c(c):::0
c -- 1 --> b
b -- 2 --> d(d):::0
c -- 8 --> d
```

**In practice.** In many large networks each router knows the map, and works out its shortest ways with this algorithm. When a cable breaks, the news goes round and all work them out again. A common standard for this is OSPF.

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

## Below zero
Why must no length be below 0? Here is a road from c back to b of -3: going round by c saves time.

Follow `far` on paper. Which place does it settle first after `a`? When it later looks at the road from c, is b still open?

- What does `far` say for `d`?
- What is the shortest way to `d`, truly?

```diagram
across
title: The tricky roads: going round by c saves time, because the road from c back to b is -3
a(a):::0 -- 1 --> b(b):::0
a -- 3 --> c(c):::0
c -- minus 3 --> b
b -- 1 --> d(d):::0
```

> **Then.** Write both in `SAYS`. Then run it.

```python start below.py on
TRICKY = {'a': {'b': 1, 'c': 3}, 'b': {'d': 1}, 'c': {'b': -3}, 'd': {}}

SAYS = {'far says': None, 'shortest': None}

print(far(TRICKY, 'a'))
```
```python tests
check('what far says for d', lambda: SAYS['far says'] == far(TRICKY, 'a')['d'])
check('the shortest way to d', lambda: SAYS['shortest'] == 1)
```
```done
It settled b at 1 before it saw the way through c, and a settled place is never looked at again. With lengths below 0, the Bellman-Ford algorithm is used instead: slower, and not fooled.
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


TRICKY = {'a': {'b': 1, 'c': 3}, 'b': {'d': 1}, 'c': {'b': -3}, 'd': {}}

SAYS = {'far says': 2, 'shortest': 1}
```

## Stop once you are there
`far` settles every place it can reach. When you want the way to **one** place, that is wasted: the moment the goal comes out of the heap, its length is settled, and nothing after can change it.

Here is a town of 100 by 100 crossings, each street 1 long. The goal is three streets away. The check counts how many places are settled.

> **Then.** Write `far_to(roads, start, goal)`: the length to the goal, and how many places it settled. It settles fewer than 30 for this goal.

```python start goal.py on
def far_to(roads, start, goal):
    settled = far(roads, start)
    return settled.get(goal), len(settled)


def streets(r, c):
    near = [(r + a, c + b) for a, b in [(1, 0), (-1, 0), (0, 1), (0, -1)]]
    return {(x, y): 1 for x, y in near if 0 <= x < 100 and 0 <= y < 100}


TOWN = {(r, c): streets(r, c) for r in range(100) for c in range(100)}
print(far_to(TOWN, (50, 50), (50, 53)))
```
```python tests
check('the length to it', lambda: far_to(TOWN, (50, 50), (50, 53))[0], 3)
check('settling few', lambda: far_to(TOWN, (50, 50), (50, 53))[1] < 30, True)
check('far away is still right', lambda: far_to(TOWN, (0, 0), (99, 99))[0], 198)
check('the small map', lambda: far_to(ROADS, 'a', 'd')[0], 6)
check('how many it settled there, with the goal or without', lambda: far_to(ROADS, 'a', 'd')[1] in (3, 4))
check('a place it cannot reach', lambda: far_to(ROADS, 'd', 'a')[0], None)
```
```done
Searching outwards in rings, it touched only the rings inside the goal's. A* goes further, and leans the rings towards the goal.
```
```python answer
import heapq

ROADS = {'a': {'b': 7, 'c': 3}, 'b': {'d': 2}, 'c': {'b': 1, 'd': 8}, 'd': {}}


def far_to(roads, start, goal):
    settled = {}
    heap = [(0, start)]
    while heap:
        length, place = heapq.heappop(heap)
        if place in settled:
            continue
        settled[place] = length
        if place == goal:
            return length, len(settled)
        for next, more in roads[place].items():
            if next not in settled:
                heapq.heappush(heap, (length + more, next))
    return None, len(settled)


def streets(r, c):
    near = [(r + a, c + b) for a, b in [(1, 0), (-1, 0), (0, 1), (0, -1)]]
    return {(x, y): 1 for x, y in near if 0 <= x < 100 and 0 <= y < 100}


TOWN = {(r, c): streets(r, c) for r in range(100) for c in range(100)}
```

# Are they in one group?
## Heads and arrows
Friends become friends, one pair at a time. At any moment: are these two in the same circle?

Let everyone point to somebody of their group, and the **head** points to itself. To join two groups, let one head point to the other. Two are together if following the arrows leads to the same head.

The trick that makes it quick: whenever you follow a path, let everyone on it **point straight to the head**. After that it costs almost nothing. This is **union-find**.

```diagram
across
title: Following the arrows to the head, then pointing everyone met on the way straight to it, dashed
ann[ann]:::0 --> bo[bo]:::0 --> cy[cy]:::0 --> di(di: the head):::3
ann -.-> di
bo -.-> di
```

**In practice.** To count the cells in a microscope picture, a program can join each point to its neighbours of the same kind. Each group that is left is one shape. This is connected-component labelling, and union-find is a common way to do it.

> **Try it.** Write `head` and `join`. `join` says whether they were apart before.

```python start groups.py
class Groups:
    def __init__(self, n):
        self.up = list(range(n))

    def head(self, one):         # follow self.up to the head, and shorten the way
        return 0  # placeholder: replace this line

    def join(self, a, b):
        return False  # placeholder: replace this line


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
def groups_after(joins):
    g = Groups(3)
    for a, b in joins:
        g.join(a, b)
    return len({g.head(i) for i in range(3)})
check('one joined to two others is one group', lambda: (groups_after([(0, 1), (0, 2)]), groups_after([(1, 0), (2, 0)])), (1, 1))
def shorter():
    g = Groups(200)
    g.up[:] = [*range(1, 200), 199]
    g.head(0)
    arrows = 0
    for one in range(200):
        while g.up[one] != one:
            one, arrows = g.up[one], arrows + 1
    return arrows <= 12_000
check('after head(0) on a line of 200, the way is shorter for everyone on it', shorter)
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
```python answer head-calls-itself
class Groups:
    def __init__(self, n):
        self.up = list(range(n))

    def head(self, one):
        if self.up[one] != one:
            self.up[one] = self.head(self.up[one])
        return self.up[one]

    def join(self, a, b):
        a, b = self.head(a), self.head(b)
        self.up[b] = a
        return a != b
```
```python answer half-the-way-at-a-time
class Groups:
    def __init__(self, n):
        self.up = list(range(n))

    def head(self, one):
        while self.up[one] != one:
            self.up[one] = self.up[self.up[one]]
            one = self.up[one]
        return one

    def join(self, a, b):
        a, b = self.head(a), self.head(b)
        self.up[a] = b
        return a != b
```
```python fails the-way-not-shortened
class Groups:
    def __init__(self, n):
        self.up = list(range(n))

    def head(self, one):
        while self.up[one] != one:
            one = self.up[one]
        return one

    def join(self, a, b):
        a, b = self.head(a), self.head(b)
        self.up[a] = b
        return a != b
```
```python fails the-first-alone-shortened
class Groups:
    def __init__(self, n):
        self.up = list(range(n))

    def head(self, one):
        top = one
        while self.up[top] != top:
            top = self.up[top]
        self.up[one] = top
        return top

    def join(self, a, b):
        a, b = self.head(a), self.head(b)
        self.up[a] = b
        return a != b
```
```python fails the-person-points-and-not-the-head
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
        apart = self.head(a) != self.head(b)
        if apart:
            self.up[a] = b
        return apart
```

## The cheapest network
Some villages, and the roads that could be built between them, each with its cost. Which roads link them all for the least?

Take the roads from the cheapest up. Build one only if it joins two groups that are **apart**; if they are together already, it would only make a ring. `join` says just that.

```diagram
across
title: The five villages of the step and the roads that could be built between them, each with its cost
v0(0):::0 -- 4 --> v1(1):::0
v1 -- 1 --> v2(2):::0
v0 -- 3 --> v2
v2 -- 2 --> v3(3):::0
v1 -- 5 --> v3
v3 -- 7 --> v4(4):::0
```

> **Then.** Write `cheapest(n, roads)`: the least cost that links all n villages, or None if the roads cannot.

```python start network.py on
def cheapest(n, roads):
    """roads are (cost, a, b)."""
    return 0


ROADS = [(4, 0, 1), (1, 1, 2), (3, 0, 2), (2, 2, 3), (5, 1, 3), (7, 3, 4)]
print(cheapest(5, ROADS))
```
```python tests
check('five villages', lambda: cheapest(5, ROADS), 13)
check('the cheap ring is not built', lambda: cheapest(3, [(1, 0, 1), (1, 1, 2), (1, 0, 2)]), 2)
check('one village alone', lambda: cheapest(3, [(1, 0, 1)]), None)
check('one village in all', lambda: cheapest(1, []), 0)
```
```done
Greedy, and right: the cheapest road that leads out of a group always belongs to some cheapest network. Kruskal found it in 1956.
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


def cheapest(n, roads):
    groups, cost, built = Groups(n), 0, 0
    for price, a, b in sorted(roads):
        if groups.join(a, b):
            cost += price
            built += 1
    return cost if built == n - 1 else None


ROADS = [(4, 0, 1), (1, 1, 2), (3, 0, 2), (2, 2, 3), (5, 1, 3), (7, 3, 4)]
```

## The smaller under the larger
Here `head` does not shorten the way, so you can see what `join` alone does. Join everyone to person 0, one by one: each join puts the old group under a group of one. Person 0 ends a thousand arrows from the head.

Keep the **size** of each group, at its head. Let the smaller group's head point to the larger's. Then a person is put one arrow further only when their group at least doubles, and in a group of a thousand that can happen only about ten times.

> **Then.** Mend `join`, so no one is more than 10 arrows from their head.

```python start sizes.py
class Groups:
    def __init__(self, n):
        self.up = list(range(n))
        self.size = [1] * n

    def head(self, one):
        while self.up[one] != one:
            one = self.up[one]
        return one

    def join(self, a, b):
        a, b = self.head(a), self.head(b)
        if a == b:
            return False
        self.up[a] = b
        return True

    def arrows(self, one):
        count = 0
        while self.up[one] != one:
            one, count = self.up[one], count + 1
        return count


g = Groups(1000)
for i in range(1, 1000):
    g.join(0, i)
print('the furthest is', max(g.arrows(i) for i in range(1000)), 'arrows from the head')
```
```python tests
import random
def furthest(joins):
    g = Groups(1000)
    for a, b in joins:
        g.join(a, b)
    return max(g.arrows(i) for i in range(1000)), len({g.head(i) for i in range(1000)})
check('all joined to 0', lambda: (lambda most, heads: most <= 10 and heads == 1)(*furthest([(0, i) for i in range(1, 1000)])), True)
check('all joined to the last', lambda: furthest([(i, i - 1) for i in range(1, 1000)])[0] <= 10, True)
r = random.Random(6)
check('at random', lambda: furthest([(r.randrange(1000), r.randrange(1000)) for _ in range(3000)])[0] <= 10, True)
def play():
    g = Groups(6)
    said = [g.join(0, 1), g.join(2, 3), g.join(1, 3), g.join(0, 2)]
    return said, g.head(0) == g.head(3), g.head(0) == g.head(4)
check('still right', play, ([True, True, True, False], True, False))
```
```done
Size alone keeps it log n. With the shortened ways as well, finding a head takes only a few steps on average, for any graph on Earth.
```
```python answer
class Groups:
    def __init__(self, n):
        self.up = list(range(n))
        self.size = [1] * n

    def head(self, one):
        while self.up[one] != one:
            one = self.up[one]
        return one

    def join(self, a, b):
        a, b = self.head(a), self.head(b)
        if a == b:
            return False
        if self.size[a] > self.size[b]:
            a, b = b, a
        self.up[a] = b
        self.size[b] += self.size[a]
        return True

    def arrows(self, one):
        count = 0
        while self.up[one] != one:
            one, count = self.up[one], count + 1
        return count
```

## What this part gave you
- Keep a graph as lists of neighbours, a table, or a set of links, by the question it is asked.
- Wide, with a queue: the fewest steps. Deep, with a pile: what belongs together.
- Often the graph is not drawn: words, maps and tasks are graphs too.
- Count what each task waits for, and an order falls out, or a ring shows.
- With lengths, the nearest first: Dijkstra, whom lengths below zero fool.
- Union-find joins groups in almost no time, and builds the cheapest network.

These six are most of what programs on graphs do.
