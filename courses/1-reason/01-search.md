workspace: reason | Search and reasoning
project: reason1 | 1 · Search

# A problem as states and moves
## Four parts of a problem
Searching begins before any search: with saying what the problem is. Four parts say it.

- A **state**: all that matters at one moment.
- The **actions**: what can be done in a state.
- The **result**: the state an action leads to.
- The **goal test**: whether a state is the one we want.

Here is a puzzle. Four lamps stand in a row, all off. Pressing a lamp flips it and its neighbours. A state is a tuple such as `(0, 1, 1, 0)`, and an action is the place of the lamp you press.

```diagram
title: The lamps' first moves: from all off, each press is an action, and each leads to a state of its own
start[0 0 0 0]:::0 -- press 0 --> a[1 1 0 0]:::1
start -- press 1 --> b[1 1 1 0]:::1
start -- press 2 --> c[0 1 1 1]:::1
start -- press 3 --> d[0 0 1 1]:::1
```

- Run it. It plays the presses in `PLAN`, and prints each state on the way.

**In practice.** Planning programs take a problem written down in these same parts: the state at the start, each action with what it needs and what it changes, and the goal. A common language for writing them is PDDL, the Planning Domain Definition Language.

> **Try it.** Work it out on paper first, then write in `PLAN` the presses that light all four lamps.

```python start lamps.py
START = (0, 0, 0, 0)


def actions(state):
    return list(range(len(state)))


def result(state, press):
    lamps = list(state)
    for at in (press - 1, press, press + 1):
        if 0 <= at < len(lamps):
            lamps[at] = 1 - lamps[at]
    return tuple(lamps)


def goal(state):
    return all(state)


PLAN = [1]

state = START
print(state)
for press in PLAN:
    state = result(state, press)
    print('press', press, '->', state)
print('all lit' if goal(state) else 'not yet')
```
```python tests
def played(plan):
    state = START
    for press in plan:
        state = result(state, press)
    return state
check('each press is a lamp there is', lambda: all(press in actions(START) for press in PLAN), True)
check('the plan lights all four', lambda: goal(played(PLAN)), True)
```
```done
Two presses, one at each end. Every search below works on these four parts, and on nothing else.
```
```python answer
START = (0, 0, 0, 0)


def actions(state):
    return list(range(len(state)))


def result(state, press):
    lamps = list(state)
    for at in (press - 1, press, press + 1):
        if 0 <= at < len(lamps):
            lamps[at] = 1 - lamps[at]
    return tuple(lamps)


def goal(state):
    return all(state)


PLAN = [0, 3]
```

## A move makes a new state
A search holds many states at once, and tries many moves from each of them. So `result` must **never change the state it is given**. It makes a new one.

This `result` was written with a list, and it changes that list where it stands. Run it: two presses from one start should give two different answers, and the second press finds the first one's work already done.

A list has one more fault. It cannot go in a set, and every search keeps a set of the states it has seen.

> **Then.** Mend `result`, so that it leaves `state` as it was and gives back a tuple.

```python start fresh.py
def result(state, press):
    for at in (press - 1, press, press + 1):
        if 0 <= at < len(state):
            state[at] = 1 - state[at]
    return state


start = [0, 0, 0, 0]
a = result(start, 0)
b = result(start, 3)
print('start', start)
print('press 0:', a, '   press 3:', b)
```
```python tests
def kept():
    state = [0, 0, 0, 0]
    result(state, 1)
    return state
check('the state it is given is left as it was', kept, [0, 0, 0, 0])
check('pressing the first lamp', lambda: result((0, 0, 0, 0), 0), (1, 1, 0, 0))
check('pressing the last lamp', lambda: result((1, 1, 0, 0), 3), (1, 1, 1, 1))
check('a lamp that is on goes off', lambda: result((1, 1, 1, 1), 0), (0, 0, 1, 1))
check('a state can be kept in a set', lambda: len({result((0, 0, 0, 0), 2), result((0, 0, 0, 0), 2)}), 1)
```
```done
A fresh tuple each time. It costs a copy, and it keeps every state the search holds safe from every other.
```
```python answer
def result(state, press):
    lamps = list(state)
    for at in (press - 1, press, press + 1):
        if 0 <= at < len(lamps):
            lamps[at] = 1 - lamps[at]
    return tuple(lamps)
```

## The same four parts elsewhere
A lift in a tower of 12 floors, 0 to 11, has two buttons: **up 5** and **down 3**. A button that would leave the tower does nothing, so it is no action there.

You are on floor 0, and want floor 1. A state is a floor, and an action is `'up'` or `'down'`.

- What may be done in a state belongs in `actions`, not in `result`. Then `result` can trust what it is given.

> **Then.** Write `actions(floor)` and `result(floor, button)`, and find a `PLAN` from floor 0 to floor 1.

```python start lift.py
FLOORS = 12


def actions(floor):
    return []  # placeholder: replace this line


def result(floor, button):
    return 0  # placeholder: replace this line


PLAN = []

floor = 0
for button in PLAN:
    floor = result(floor, button)
    print(button, '->', floor)
print('on floor', floor)
```
```python tests
def ends(plan):
    floor = 0
    for button in plan:
        if button not in actions(floor):
            return f'{button} cannot be pressed on floor {floor}'
        floor = result(floor, button)
    return floor
check('on the ground floor only up', lambda: sorted(actions(0)), ['up'])
check('near the top only down', lambda: sorted(actions(8)), ['down'])
check('in the middle both', lambda: sorted(actions(5)), ['down', 'up'])
check('up only to a floor there is: from 7 it would be 12', lambda: sorted(actions(7)), ['down'])
check('down as far as the ground floor, from 3', lambda: sorted(actions(3)), ['down', 'up'])
check('up as far as the top floor, from 6 to 11', lambda: sorted(actions(6)), ['down', 'up'])
check('up and down', lambda: (result(5, 'up'), result(5, 'down')), (10, 2))
check('the plan reaches floor 1', lambda: ends(PLAN), 1)
```
```done
Up, up, down, down, down: or another way of five. Whether five is the fewest, a search will tell you in the next lesson.
```
```python answer
FLOORS = 12


def actions(floor):
    return [button for button, to in (('up', floor + 5), ('down', floor - 3)) if 0 <= to < FLOORS]


def result(floor, button):
    return floor + 5 if button == 'up' else floor - 3


PLAN = ['up', 'up', 'down', 'down', 'down']
```
```python answer down-first
FLOORS = 12


def actions(floor):
    can = []
    if floor >= 3:
        can.append('down')
    if floor + 5 < FLOORS:
        can.append('up')
    return can


def result(floor, button):
    return floor + 5 if button == 'up' else floor - 3


PLAN = ['up', 'down', 'up', 'down', 'down']
```

## How large is the problem?
Before searching it helps to know how many states can be reached at all. Keep a set of the states seen, and a list of those whose actions are still to be tried. Take one from the list, try each action in it, and put every result not seen yet into both, until the list is empty.

Four lamps can be on and off in 16 ways, and all 16 can be reached from all off. Five lamps have 32 ways.

> **Then.** Before you run it, write in `GUESS` how many of the 32 you think can be reached. Then finish `reachable(start)` and run it. If you guessed wrong, change `GUESS` to what the run shows.

```python start reach.py
def result(state, press):
    lamps = list(state)
    for at in (press - 1, press, press + 1):
        if 0 <= at < len(lamps):
            lamps[at] = 1 - lamps[at]
    return tuple(lamps)


def reachable(start):
    seen = {start}
    todo = [start]
    while todo:
        state = todo.pop()
        # put in every result of state that is not in seen yet
    return len(seen)


GUESS = None

for n in range(1, 10):
    print(n, 'lamps:', reachable((0,) * n), 'of', 2 ** n)
```
```python tests
check('a guess was written before it ran', lambda: GUESS is not None, True)
check('four lamps', lambda: reachable((0, 0, 0, 0)), 16)
check('five lamps', lambda: reachable((0,) * 5), 16)
check('the guess', lambda: GUESS, 16)
```
```done
Half of them. With five lamps, half the puzzles you could set have no answer at all. A search finds that out too, but only after it has looked everywhere.
```
```python answer
def result(state, press):
    lamps = list(state)
    for at in (press - 1, press, press + 1):
        if 0 <= at < len(lamps):
            lamps[at] = 1 - lamps[at]
    return tuple(lamps)


def reachable(start):
    seen = {start}
    todo = [start]
    while todo:
        state = todo.pop()
        for press in range(len(state)):
            new = result(state, press)
            if new not in seen:
                seen.add(new)
                todo.append(new)
    return len(seen)


GUESS = 16
```

# One frontier, many searches
## The frontier
A search keeps a **frontier**: the states it has reached, and whose actions it has not tried yet. It takes one out, stops if that one is the goal, and else puts in the results of its actions. Which one it takes out is all that tells one search from another.

Taken out **first in, first out**, the frontier is a queue, and the search is breadth-first. Data structures and algorithms uses it on a maze, and you need not have read that. Here nothing is drawn beforehand: the states are made by `result` as they are reached.

- Run it on the lift. It prints each floor it takes out, and what waits in the frontier after it.
- In the picture, yellow is the start, orange the goal, and green the way it found. The grey squares there before it plays are walls.

```sim
// One frontier on a field with walls: blue squares wait in the frontier, grey ones are taken out. Watch a queue spread in rings, and a stack run off down one corridor first.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'order', kind: 'choice', default: 'queue', options: ['queue', 'stack'], says: 'Take out the oldest (a queue) or the newest (a stack)' },
          { name: 'walls', kind: 'number', default: 0.2, range: [0, 0.35, 0.05], says: 'How much of the field is wall' },
        ],
        measures: [{ name: 'waiting' }, { name: 'taken' }],
      },
      init(params, seed) {
        const wide = 15, high = 11;
        const start = [0, 5], goal = [14, 5];
        let random = seed;
        const wall = [];
        for (let y = 0; y < high; y += 1)
          for (let x = 0; x < wide; x += 1) {
            const [one, next] = drawn(random);
            random = next;
            const kept = (x === start[0] && y === start[1]) || (x === goal[0] && y === goal[1]);
            wall.push(!kept && one < params.walls);
          }
        const key = `${start[0]},${start[1]}`;
        return { wide, high, wall, start, goal, order: params.order, frontier: [start], came: { [key]: null }, taken: [], way: [], over: false };
      },
      step(state) {
        if (state.over) return state;
        if (!state.frontier.length) return { ...state, over: true };
        const frontier = [...state.frontier];
        const square = state.order === 'queue' ? frontier.shift() : frontier.pop();
        const taken = [...state.taken, square];
        const [x, y] = square;
        if (x === state.goal[0] && y === state.goal[1]) {
          const way = [];
          let at = `${x},${y}`;
          while (at !== null) {
            way.push(at);
            at = state.came[at];
          }
          return { ...state, frontier, taken, way, over: true };
        }
        const came = { ...state.came };
        for (const [nx, ny] of [[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1]]) {
          const key = `${nx},${ny}`;
          if (nx < 0 || ny < 0 || nx >= state.wide || ny >= state.high || state.wall[ny * state.wide + nx] || key in came) continue;
          came[key] = `${x},${y}`;
          frontier.push([nx, ny]);
        }
        return { ...state, frontier, came, taken };
      },
      measures: (state) => ({ waiting: state.frontier.length, taken: state.taken.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const size = Math.min((view.width - 24) / state.wide, (view.height - 40) / state.high);
        const left = (view.width - size * state.wide) / 2;
        const box = (x, y, colour) => {
          c.fillStyle = colour;
          c.fillRect(left + x * size + 1, 8 + y * size + 1, size - 2, size - 2);
        };
        const taken = new Set(state.taken.map(([x, y]) => `${x},${y}`));
        const waiting = new Set(state.frontier.map(([x, y]) => `${x},${y}`));
        const way = new Set(state.way);
        for (let y = 0; y < state.high; y += 1)
          for (let x = 0; x < state.wide; x += 1) {
            const key = `${x},${y}`;
            const colour = state.wall[y * state.wide + x] ? view.look.faint : way.has(key) ? view.look.tints.green : waiting.has(key) ? view.look.tints.blue : taken.has(key) ? view.look.dim : view.look.line;
            box(x, y, colour);
          }
        box(state.start[0], state.start[1], view.look.tints.yellow);
        box(state.goal[0], state.goal[1], view.look.tints.orange);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = state.way.length ? `Found in ${state.way.length - 1} moves, after taking out ${state.taken.length}.` : state.over ? `No way: all ${state.taken.length} it could reach were taken out.` : `${state.taken.length} taken out, ${state.frontier.length} waiting in the frontier.`;
        c.fillText(said, left, view.height - 12);
      },
      says: (state) => `${state.taken.length} taken out, ${state.frontier.length} waiting.`,
    },
  },
  { title: 'A frontier spreading', steps: 170, rate: 12, charts: ['waiting'] },
);
```

```python example watch.py
from collections import deque   # append() puts in at the end, popleft() takes from the front

def actions(floor):
    return [b for b, to in (('up', floor + 5), ('down', floor - 3)) if 0 <= to < 12]

def result(floor, button):
    return floor + 5 if button == 'up' else floor - 3

frontier, seen = deque([0]), {0}
while frontier:
    floor = frontier.popleft()
    if floor == 1:
        print('took out 1: the goal')
        break
    for button in actions(floor):
        new = result(floor, button)
        if new not in seen:
            seen.add(new)
            frontier.append(new)
    print('took out', floor, '  the frontier now:', list(frontier))
```

## The way back
The search above knows that floor 1 can be reached, and not how. To say how, keep for each state where it came from.

```diagram
across
title: The lift as states and actions: a solid arrow is up 5, a dashed one down 3
f0(0):::2 --> f5(5)
f1(1) --> f6(6)
f2(2) --> f7(7)
f3(3) --> f8(8)
f4(4) --> f9(9)
f5(5) --> f10(10)
f6(6) --> f11(11)
f3(3) -.-> f0(0)
f4(4) -.-> f1(1)
f5(5) -.-> f2(2)
f6(6) -.-> f3(3)
f7(7) -.-> f4(4)
f8(8) -.-> f5(5)
f9(9) -.-> f6(6)
f10(10) -.-> f7(7)
f11(11) -.-> f8(8)
```

- `came` holds, for each state, the state before it and the action between. The start came from nowhere: `None`.
- `search` takes the problem as its parts: a start, a goal test, `actions` and `result`.

**In practice.** A web crawler, a program that reads the web by following links, keeps a frontier of the pages it has found and not yet read. Taken first in, first out, it gives the pages near where the crawl began before those far away.

> **Try it.** Write `path(came, state)`: walk back through `came` to the start, and give the actions in the order they are done.

```python start frontier.py
from collections import deque

FLOORS = 12


def actions(floor):
    return [button for button, to in (('up', floor + 5), ('down', floor - 3)) if 0 <= to < FLOORS]


def result(floor, button):
    return floor + 5 if button == 'up' else floor - 3


def path(came, state):
    return []


def search(start, is_goal, actions, result):
    frontier = deque([start])
    came = {start: None}
    taken = 0
    while frontier:
        state = frontier.popleft()
        taken += 1
        if is_goal(state):
            return path(came, state), taken
        for action in actions(state):
            new = result(state, action)
            if new not in came:
                came[new] = (state, action)
                frontier.append(new)
    return None, taken


# `lambda floor: floor == 1` is a function with no name: given a floor, it says whether that is 1.
print(search(0, lambda floor: floor == 1, actions, result))
```
```python tests
check('from 0 to 1', lambda: search(0, lambda floor: floor == 1, actions, result)[0], ['up', 'up', 'down', 'down', 'down'])
check('from 3 to 0', lambda: search(3, lambda floor: floor == 0, actions, result)[0], ['down'])
check('already there', lambda: search(4, lambda floor: floor == 4, actions, result)[0], [])
check('a path by hand', lambda: path({7: None, 2: (7, 'down'), 4: (2, 'up')}, 4), ['down', 'up'])
```
```done
Five presses, and since breadth-first looks at every way of four before any of five, there is none shorter.
```
```python answer
from collections import deque

FLOORS = 12


def actions(floor):
    return [button for button, to in (('up', floor + 5), ('down', floor - 3)) if 0 <= to < FLOORS]


def result(floor, button):
    return floor + 5 if button == 'up' else floor - 3


def path(came, state):
    done = []
    while came[state] is not None:
        state, action = came[state]
        done.append(action)
    return done[::-1]


def search(start, is_goal, actions, result):
    frontier = deque([start])
    came = {start: None}
    taken = 0
    while frontier:
        state = frontier.popleft()
        taken += 1
        if is_goal(state):
            return path(came, state), taken
        for action in actions(state):
            new = result(state, action)
            if new not in came:
                came[new] = (state, action)
                frontier.append(new)
    return None, taken
```

## One search, any problem
`search` knows nothing of lifts. It is given a start, a goal test, `actions` and `result`, and that is all a problem is.

So the same search solves the lamps. Here seven lamps start as `(1, 0, 0, 1, 0, 1, 1)`, and the goal is all lit.

- The lamps' functions need names of their own, as the lift's are still there above.
- Breadth-first gives the fewest presses. Guessing gives a way, and seldom the shortest.

> **Then.** Write `lamp_actions` and `lamp_result`. The program then sets `FEWEST` to what `search` finds for the seven lamps.

```python start fewest.py on
START = (1, 0, 0, 1, 0, 1, 1)


def lamp_actions(state):
    return []  # placeholder: replace this line


def lamp_result(state, press):
    return (0, 0, 0)  # placeholder: replace this line


FEWEST, taken = search(START, all, lamp_actions, lamp_result)
print(FEWEST, 'after taking out', taken, 'states')
```
```python tests
def lit(plan):
    state = START
    for press in plan:
        state = lamp_result(state, press)
    return all(state)
check('a press flips its neighbours', lambda: lamp_result((0, 0, 0), 1), (1, 1, 1))
check('the first lamp has a neighbour on one side only', lambda: lamp_result((0, 0, 0, 0), 0), (1, 1, 0, 0))
check('one lamp for each place', lambda: sorted(lamp_actions((0, 0, 0, 0))), [0, 1, 2, 3])
check('the presses light all seven', lambda: FEWEST is not None and lit(FEWEST), True)
check('no fewer will do', lambda: len(FEWEST), 4)
```
```done
Four presses: the first four lamps. You would hardly have guessed it, and the search did not guess at all.
```
```python answer
from collections import deque

FLOORS = 12


def actions(floor):
    return [button for button, to in (('up', floor + 5), ('down', floor - 3)) if 0 <= to < FLOORS]


def result(floor, button):
    return floor + 5 if button == 'up' else floor - 3


def path(came, state):
    done = []
    while came[state] is not None:
        state, action = came[state]
        done.append(action)
    return done[::-1]


def search(start, is_goal, actions, result):
    frontier = deque([start])
    came = {start: None}
    taken = 0
    while frontier:
        state = frontier.popleft()
        taken += 1
        if is_goal(state):
            return path(came, state), taken
        for action in actions(state):
            new = result(state, action)
            if new not in came:
                came[new] = (state, action)
                frontier.append(new)
    return None, taken


START = (1, 0, 0, 1, 0, 1, 1)


def lamp_actions(state):
    return list(range(len(state)))


def lamp_result(state, press):
    lamps = list(state)
    for at in (press - 1, press, press + 1):
        if 0 <= at < len(lamps):
            lamps[at] = 1 - lamps[at]
    return tuple(lamps)


FEWEST, taken = search(START, all, lamp_actions, lamp_result)
```
```python answer from-the-right
from collections import deque


def path(came, state):
    done = []
    while came[state] is not None:
        state, action = came[state]
        done.insert(0, action)
    return done


def search(start, is_goal, actions, result):
    frontier = deque([start])
    came = {start: None}
    taken = 0
    while frontier:
        state = frontier.popleft()
        taken += 1
        if is_goal(state):
            return path(came, state), taken
        for action in actions(state):
            new = result(state, action)
            if new not in came:
                came[new] = (state, action)
                frontier.append(new)
    return None, taken


START = (1, 0, 0, 1, 0, 1, 1)


def lamp_actions(state):
    return range(len(state) - 1, -1, -1)


def lamp_result(state, press):
    return tuple(1 - lamp if abs(at - press) <= 1 else lamp for at, lamp in enumerate(state))


FEWEST, taken = search(START, all, lamp_actions, lamp_result)
```

## Mark it as it goes in
Where a state is marked as seen matters. Marked only as it is **taken out**, a state can be put in again and again, once by each neighbour that is taken out before it, and the frontier swells with copies.

Here is an open field of 30 by 30 squares, walked from one corner to the other. This search marks a square when it takes it out, and skips the copies then. It finds the right way, and does twice the work.

> **Then.** Make it put in fewer than 1,000 squares, by marking each one as it goes into the frontier. The way must stay 58 moves.

```python start marks.py
from collections import deque

SIZE = 30


def walk():
    start, goal = (0, 0), (SIZE - 1, SIZE - 1)
    frontier = deque([start])
    came = {start: None}
    done = set()
    put_in = 1
    while frontier:
        square = frontier.popleft()
        if square in done:
            continue
        done.add(square)
        if square == goal:
            moves = 0
            while came[square] is not None:
                square = came[square]
                moves += 1
            return moves, put_in
        x, y = square
        for new in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= new[0] < SIZE and 0 <= new[1] < SIZE and new not in done:
                came.setdefault(new, square)
                frontier.append(new)
                put_in += 1
    return None, put_in


moves, put_in = walk()
print(moves, 'moves, and', put_in, 'squares put in')
```
```python tests
class Counted(deque):
    put = 0

    def append(self, one):
        Counted.put += 1
        super().append(one)
def really():
    global deque
    plain, deque, Counted.put = deque, Counted, 0
    try:
        walk()
    finally:
        deque = plain
    return Counted.put
check('still the shortest way', lambda: walk()[0], 58)
check('fewer than 1,000 put in', lambda: walk()[1] < 1000, True)
check('the copies stay out of the frontier, and not only out of the count', lambda: really() < 1000)
```
```done
900 squares, each put in once. Twice the work is a small loss here; in a problem whose states have many neighbours, the copies are most of the work.
```
```python answer
from collections import deque

SIZE = 30


def walk():
    start, goal = (0, 0), (SIZE - 1, SIZE - 1)
    frontier = deque([start])
    came = {start: None}
    put_in = 1
    while frontier:
        square = frontier.popleft()
        if square == goal:
            moves = 0
            while came[square] is not None:
                square = came[square]
                moves += 1
            return moves, put_in
        x, y = square
        for new in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= new[0] < SIZE and 0 <= new[1] < SIZE and new not in came:
                came[new] = square
                frontier.append(new)
                put_in += 1
    return None, put_in
```

# Deep first, and deeper by degrees
## Last in, first out
Take the frontier's **newest** state instead of its oldest, and the search goes deep. It follows one way as far as it leads before it tries another. That is depth-first search.

Here both run on an open field of 7 by 7, from the top left corner to the bottom right. The two pictures play the squares in the order each search takes them out, and end with the way it found.

- One line tells them apart: `pop()` or `popleft()`.

> **Try it.** Before you run it, decide which search finds the shorter way, and which takes out fewer squares. Write `'wide'` or `'deep'` for each in `GUESS`, then run it.

```python start deep.py
from collections import deque

SIZE = 7
STEPS = ((1, 0), (0, 1), (-1, 0), (0, -1))   # right, down, left, up


def search(deep):
    start, goal = (0, 0), (SIZE - 1, SIZE - 1)
    frontier = deque([start])
    came = {start: None}
    taken = []
    while frontier:
        square = frontier.pop() if deep else frontier.popleft()
        taken.append(square)
        if square == goal:
            way = [square]
            while came[square] is not None:
                square = came[square]
                way.append(square)
            return way[::-1], taken
        x, y = square
        for dx, dy in STEPS:
            new = (x + dx, y + dy)
            if 0 <= new[0] < SIZE and 0 <= new[1] < SIZE and new not in came:
                came[new] = square
                frontier.append(new)


def draw(name, way, taken):
    grid = [[0] * SIZE for _ in range(SIZE)]
    for x, y in taken:
        grid[y][x] = 1
        print(f'@grid {name}', grid)
    for x, y in way:
        grid[y][x] = 2
    print(f'@grid {name}', grid)


GUESS = {'shorter way': None, 'fewer taken out': None}

for name, deep in (('wide', False), ('deep', True)):
    way, taken = search(deep)
    draw(name, way, taken)
    print(name, len(way) - 1, 'moves,', len(taken), 'squares taken out')
```
```python tests
check('a guess for each', lambda: all(one in ('wide', 'deep') for one in GUESS.values()), True)
check('the shorter way', lambda: GUESS['shorter way'], 'wide')
check('fewer taken out', lambda: GUESS['fewer taken out'], 'deep')
```
```done
Deep took out half as many squares, and walked 24 moves where 12 would do. It takes the first way it meets, and that is seldom the shortest.
```
```python answer
from collections import deque

SIZE = 7
STEPS = ((1, 0), (0, 1), (-1, 0), (0, -1))   # right, down, left, up


def search(deep):
    start, goal = (0, 0), (SIZE - 1, SIZE - 1)
    frontier = deque([start])
    came = {start: None}
    taken = []
    while frontier:
        square = frontier.pop() if deep else frontier.popleft()
        taken.append(square)
        if square == goal:
            way = [square]
            while came[square] is not None:
                square = came[square]
                way.append(square)
            return way[::-1], taken
        x, y = square
        for dx, dy in STEPS:
            new = (x + dx, y + dy)
            if 0 <= new[0] < SIZE and 0 <= new[1] < SIZE and new not in came:
                came[new] = square
                frontier.append(new)


GUESS = {'shorter way': 'wide', 'fewer taken out': 'deep'}
```

## Round and round
Depth-first is often written as a function that calls itself, and then it needs no frontier: the calls waiting to return are its frontier. All it has to keep is the way it is on.

This one keeps nothing at all. It runs right to the edge, and then goes left and right between the last two squares, until Python gives up with a `RecursionError`.

- A search on a problem with loops must know where it has been. Here, it is enough to know the squares on its own way.

> **Then.** Mend `deep`, so that it never steps on a square already on its way.

```python start round.py
SIZE = 7
STEPS = ((1, 0), (-1, 0), (0, 1), (0, -1))   # right, left, down, up


def deep(square, goal, way):
    if square == goal:
        return way
    x, y = square
    for dx, dy in STEPS:
        new = (x + dx, y + dy)
        if 0 <= new[0] < SIZE and 0 <= new[1] < SIZE:
            found = deep(new, goal, way + [new])
            if found:
                return found
    return None


way = deep((0, 0), (SIZE - 1, SIZE - 1), [(0, 0)])
grid = [[0] * SIZE for _ in range(SIZE)]
for at, (x, y) in enumerate(way):
    grid[y][x] = at
print('@grid way', grid)
print(len(way) - 1, 'moves')
```
```python tests
WAY = deep((0, 0), (SIZE - 1, SIZE - 1), [(0, 0)])
check('it ends in the far corner', lambda: WAY[-1], (SIZE - 1, SIZE - 1))
check('no square twice', lambda: len(set(WAY)), len(WAY))
check('each move one step', lambda: all(abs(a[0] - b[0]) + abs(a[1] - b[1]) == 1 for a, b in zip(WAY, WAY[1:])), True)
check('as far as it wanders', lambda: len(WAY) - 1, 48)
def shut_in():
    way = deep((0, 5), (0, 4), [(0, 5)])
    return way[-1], len(way) - len(set(way))
check('where its own way shuts it in, it turns back: the last square, and how many twice', shut_in, ((0, 4), 0))
```
```done
48 moves: it walks every square of the field, row by row, before it comes to the corner. It never loops now, and it is no shorter for that.
```
```python answer
SIZE = 7
STEPS = ((1, 0), (-1, 0), (0, 1), (0, -1))   # right, left, down, up


def deep(square, goal, way):
    if square == goal:
        return way
    x, y = square
    for dx, dy in STEPS:
        new = (x + dx, y + dy)
        if 0 <= new[0] < SIZE and 0 <= new[1] < SIZE and new not in way:
            found = deep(new, goal, way + [new])
            if found:
                return found
    return None
```

## Deeper by degrees
Breadth-first finds the shortest way, and holds a whole level of states at once. Depth-first holds one way, and finds whatever it meets. **Iterative deepening** has both. It runs depth-first with a limit of 0 moves, then 1, then 2, and stops at the first limit where a way is found. That way is the shortest, and it never held more than one way.

It does the shallow levels again each round. That costs less than it seems, as where each state leads to two new ones or more, each level is larger than all those above it together.

**In practice.** A chess program can use iterative deepening to play against a clock. If time runs out during a search, it can still play the best move from the last search it finished.

```sim
// Iterative deepening on a tree: each round searches depth first down to its limit, then begins again one level deeper. Watch the shallow levels be visited again each round, and how little that adds to the last, largest round.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'branching', kind: 'number', default: 2, range: [2, 3, 1], says: 'How many moves each state has' },
          { name: 'goal', kind: 'number', default: 3, range: [1, 4, 1], says: 'How deep the goal lies' },
        ],
        measures: [{ name: 'visited' }, { name: 'limit' }],
      },
      init(params) {
        const b = params.branching, deepest = params.goal;
        // A node is its path from the root, as a list of choices; the goal is the last node at its depth.
        const goal = Array.from({ length: deepest }, () => b - 1).join('');
        const order = (limit) => {
          const all = [];
          const walk = (path) => {
            all.push(path);
            if (path.length < limit) for (let one = 0; one < b; one += 1) walk(path + one);
          };
          walk('');
          return all;
        };
        return { b, deepest, goal, limit: 0, order: order(0), at: -1, seen: [], visited: 0, found: false, orders: [0, 1, 2, 3, 4].map(order) };
      },
      step(state) {
        if (state.found) return state;
        const at = state.at + 1;
        if (at >= state.order.length) {
          const limit = state.limit + 1;
          return { ...state, limit, order: state.orders[limit], at: -1, seen: [] };
        }
        const node = state.order[at];
        return { ...state, at, seen: [...state.seen, node], visited: state.visited + 1, found: node === state.goal };
      },
      measures: (state) => ({ visited: state.visited, limit: state.limit }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const levels = state.deepest + 1;
        const tall = (view.height - 48 - foot) / (levels - 1);
        const place = (path) => {
          const across = state.b ** path.length;
          let index = 0;
          for (const one of path) index = index * state.b + Number(one);
          return [12 + ((index + 0.5) * (view.width - 24)) / across, 16 + path.length * tall];
        };
        const every = state.orders[state.deepest];
        c.strokeStyle = view.look.line;
        for (const path of every)
          if (path.length) {
            const [x, y] = place(path);
            const [px, py] = place(path.slice(0, -1));
            c.beginPath();
            c.moveTo(px, py);
            c.lineTo(x, y);
            c.stroke();
          }
        const seen = new Set(state.seen);
        const now = state.at >= 0 ? state.order[state.at] : null;
        for (const path of every) {
          const [x, y] = place(path);
          c.fillStyle = path === now ? view.look.accent : path === state.goal && state.found ? view.look.tints.green : seen.has(path) ? view.look.tints.blue : path.length > state.limit ? view.look.faint : view.look.dim;
          c.beginPath();
          c.arc(x, y, path === now ? 7 : 5, 0, Math.PI * 2);
          c.fill();
        }
        const [gx, gy] = place(state.goal);
        c.strokeStyle = view.look.tints.green;
        c.beginPath();
        c.arc(gx, gy, 9, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = state.found ? `Found at depth ${state.deepest}: ${state.visited} visits in all,\n${state.seen.length} in the last round.` : `Limit ${state.limit}: ${state.seen.length} visited this round, ${state.visited} in all.`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 12 - foot + 17 * at));
      },
      says: (state) => `Limit ${state.limit}, ${state.visited} visits in all.`,
    },
  },
  { title: 'Deeper by degrees', steps: 60, rate: 4, charts: ['visited'] },
);
```

> **Then.** `limited` is depth-first that stops at `limit`. Its `way` holds the presses so far, and `states` the states on that way, from the start on. Write `deepening(start, most)`, which tries every limit from 0 to `most`.

```python start deepen.py
def lamp_result(state, press):
    lamps = list(state)
    for at in (press - 1, press, press + 1):
        if 0 <= at < len(lamps):
            lamps[at] = 1 - lamps[at]
    return tuple(lamps)


def limited(state, way, states, limit):
    if all(state):
        return way
    if limit == 0:
        return None
    for press in range(len(state)):
        new = lamp_result(state, press)
        if new in states:
            continue
        found = limited(new, way + [press], states + [new], limit - 1)
        if found is not None:
            return found
    return None


def deepening(start, most=10):
    return limited(start, [], [start], most)


print(deepening((1, 0, 0, 1, 0, 1, 1)))
```
```python tests
def lit(start, presses):
    state = start
    for press in presses:
        state = lamp_result(state, press)
    return all(state)
SEVEN = (1, 0, 0, 1, 0, 1, 1)
check('the seven lamps light', lambda: lit(SEVEN, deepening(SEVEN)), True)
check('with the fewest presses', lambda: len(deepening(SEVEN)), 4)
check('all lit already', lambda: deepening((1, 1, 1)), [])
check('a limit of 0 is tried too', lambda: deepening((1, 1, 1), 0), [])
check('and the last limit, `most` itself, is tried', lambda: deepening(SEVEN, 4) is not None)
check('five lamps that cannot all be lit', lambda: deepening((0, 0, 0, 0, 1), 6), None)
check('and nothing past `most`: the seven take four presses, so with 3 there is no way', lambda: deepening(SEVEN, 3), None)
```
```done
The same four presses breadth-first found, and in memory never more than one way of four.
```
```python answer
def lamp_result(state, press):
    lamps = list(state)
    for at in (press - 1, press, press + 1):
        if 0 <= at < len(lamps):
            lamps[at] = 1 - lamps[at]
    return tuple(lamps)


def limited(state, way, states, limit):
    if all(state):
        return way
    if limit == 0:
        return None
    for press in range(len(state)):
        new = lamp_result(state, press)
        if new in states:
            continue
        found = limited(new, way + [press], states + [new], limit - 1)
        if found is not None:
            return found
    return None


def deepening(start, most=10):
    for limit in range(most + 1):
        found = limited(start, [], [start], limit)
        if found is not None:
            return found
    return None
```

# The nearest-looking first
## A guess of how far
Breadth-first and depth-first look nowhere in particular. Often we know roughly where the goal lies. A **heuristic** is that knowledge as a number: a guess, for each state, of how far it still is to the goal.

On a map, the straight line to the goal is a good guess. No road can be shorter than it, and it costs one sum to work out.

Here is an island of ten towns, each with its place on the map in kilometres, and the roads between them with their lengths. The picture draws the roads.

![The island: ten towns, the roads between them with their lengths, and the straight line from Wood to Harbour](figures/island.svg)

> **Try it.** Write `guess(town)`: the straight-line distance from a town to Harbour. `math.dist` gives the distance between two points.

```python start guess.py
import math

TOWNS = {'Mill': (0, 0), 'Harbour': (10, 0), 'Ridge': (5, 1), 'Peak': (8, 2), 'Cape': (8, 0),
         'Ford': (3, -3), 'Bay': (7, -3), 'Westgate': (-3, 0), 'Wood': (-2, 4), 'Lake': (2, 5)}
ROADS = [('Mill', 'Ridge', 6), ('Ridge', 'Peak', 4), ('Peak', 'Harbour', 9), ('Ridge', 'Cape', 4),
         ('Mill', 'Ford', 5), ('Ford', 'Bay', 4), ('Bay', 'Harbour', 5), ('Mill', 'Westgate', 3),
         ('Westgate', 'Wood', 5), ('Mill', 'Wood', 5), ('Wood', 'Lake', 5), ('Lake', 'Ridge', 6)]


def guess(town):
    return 0


for a, b, _ in ROADS:
    for town in (a, b):
        print(f'@line island/{a}-{b}', *TOWNS[town])
for town in TOWNS:
    print(f'{town:>9} {guess(town):5.1f}')
```
```python tests
check('Mill is 10 away', lambda: guess('Mill'), 10.0)
check('Wood', lambda: round(guess('Wood'), 2), 12.65)
check('Harbour itself', lambda: guess('Harbour'), 0.0)
check('never more than a road', lambda: all(guess(a) <= length + guess(b) and guess(b) <= length + guess(a) for a, b, length in ROADS), True)
```
```done
Every road is at least as long as the straight line between its towns. That is what makes this guess one that can be trusted, as the next lesson shows.
```
```python answer
import math

TOWNS = {'Mill': (0, 0), 'Harbour': (10, 0), 'Ridge': (5, 1), 'Peak': (8, 2), 'Cape': (8, 0),
         'Ford': (3, -3), 'Bay': (7, -3), 'Westgate': (-3, 0), 'Wood': (-2, 4), 'Lake': (2, 5)}
ROADS = [('Mill', 'Ridge', 6), ('Ridge', 'Peak', 4), ('Peak', 'Harbour', 9), ('Ridge', 'Cape', 4),
         ('Mill', 'Ford', 5), ('Ford', 'Bay', 4), ('Bay', 'Harbour', 5), ('Mill', 'Westgate', 3),
         ('Westgate', 'Wood', 5), ('Mill', 'Wood', 5), ('Wood', 'Lake', 5), ('Lake', 'Ridge', 6)]


def guess(town):
    return math.dist(TOWNS[town], TOWNS['Harbour'])
```

## Read it, then trace it
**Greedy best-first** search keeps its frontier in order of the guess, and always takes out the town that looks nearest to the goal. A heap keeps that order cheaply: `heappush` puts a pair in, and `heappop` takes out the one with the smallest guess.

Read `greedy` below. Then, with the map above and the guesses you printed, follow it by hand from Wood. Cape is a dead end: its only road goes back to Ridge.

> **Then.** Write in `ORDER` the towns greedy takes out, from Wood to Harbour, before you run it. The run prints only the route.

```python start greedy.py on
import heapq

NEXT = {}
for a, b, length in ROADS:
    NEXT.setdefault(a, []).append((b, length))
    NEXT.setdefault(b, []).append((a, length))


def greedy(start, goal):
    frontier = [(guess(start), start)]
    came = {start: None}
    taken = []
    while frontier:
        _, town = heapq.heappop(frontier)
        taken.append(town)
        if town == goal:
            route = [town]
            while came[town] is not None:
                town = came[town]
                route.append(town)
            return route[::-1], taken
        for new, _ in NEXT[town]:
            if new not in came:
                came[new] = town
                heapq.heappush(frontier, (guess(new), new))


ORDER = ['Wood']

print('route', greedy('Wood', 'Harbour')[0])
```
```python tests
check('it begins at Wood and ends at Harbour', lambda: (ORDER[0], ORDER[-1]), ('Wood', 'Harbour'))
def in_a_row():
    real, n = greedy('Wood', 'Harbour')[1], 0
    while n < min(len(ORDER), len(real)) and ORDER[n] == real[n]:
        n += 1
    return n
check('how many towns are right, from the first until one is not', in_a_row, len(greedy('Wood', 'Harbour')[1]))
check('and no town after them', lambda: len(ORDER) == in_a_row())
```
```done
Wood, Lake, Ridge, Cape, Peak, Harbour. Cape looked nearest of all, and led nowhere: greedy went back to the next best, Peak.
```
```python answer
import math
import heapq

TOWNS = {'Mill': (0, 0), 'Harbour': (10, 0), 'Ridge': (5, 1), 'Peak': (8, 2), 'Cape': (8, 0),
         'Ford': (3, -3), 'Bay': (7, -3), 'Westgate': (-3, 0), 'Wood': (-2, 4), 'Lake': (2, 5)}
ROADS = [('Mill', 'Ridge', 6), ('Ridge', 'Peak', 4), ('Peak', 'Harbour', 9), ('Ridge', 'Cape', 4),
         ('Mill', 'Ford', 5), ('Ford', 'Bay', 4), ('Bay', 'Harbour', 5), ('Mill', 'Westgate', 3),
         ('Westgate', 'Wood', 5), ('Mill', 'Wood', 5), ('Wood', 'Lake', 5), ('Lake', 'Ridge', 6)]


def guess(town):
    return math.dist(TOWNS[town], TOWNS['Harbour'])


NEXT = {}
for a, b, length in ROADS:
    NEXT.setdefault(a, []).append((b, length))
    NEXT.setdefault(b, []).append((a, length))


def greedy(start, goal):
    frontier = [(guess(start), start)]
    came = {start: None}
    taken = []
    while frontier:
        _, town = heapq.heappop(frontier)
        taken.append(town)
        if town == goal:
            route = [town]
            while came[town] is not None:
                town = came[town]
                route.append(town)
            return route[::-1], taken
        for new, _ in NEXT[town]:
            if new not in came:
                came[new] = town
                heapq.heappush(frontier, (guess(new), new))


ORDER = ['Wood', 'Lake', 'Ridge', 'Cape', 'Peak', 'Harbour']
```

## Near-looking is not near
Greedy found a route quickly, and looked at only six towns. But it never asked how long the roads behind it were. Lake was a little nearer Harbour than Mill was, so the roads from Mill were never looked at. And the way it found ends on the long road from Peak.

**In practice.** A planning program called Fast Downward offers greedy best-first search. Instead of towns and roads, it can search through the possible steps of a job, looking for a plan that reaches the goal.

> **Then.** Write `length(route)`, the sum of its roads, and find by hand a route `SHORTER` from Wood to Harbour than greedy's.

```python start shorter.py on
def length(route):
    return 0


SHORTER = ['Wood', 'Harbour']

found = greedy('Wood', 'Harbour')[0]
print('greedy', found, length(found))
print('yours ', SHORTER, length(SHORTER))
```
```python tests
ROAD = {frozenset((a, b)): n for a, b, n in ROADS}
check('one road', lambda: length(['Mill', 'Ford']), 5)
check('greedy\'s route', lambda: length(['Wood', 'Lake', 'Ridge', 'Peak', 'Harbour']), 24)
check('yours goes by roads', lambda: all(frozenset(pair) in ROAD for pair in zip(SHORTER, SHORTER[1:])), True)
check('from Wood to Harbour', lambda: (SHORTER[0], SHORTER[-1]), ('Wood', 'Harbour'))
check('and shorter than greedy\'s', lambda: sum(ROAD[frozenset(p)] for p in zip(SHORTER, SHORTER[1:])) < 24, True)
```
```done
By Mill, Ford and Bay it is 19 against 24. To find the shortest, a search has to count the road behind as well as guess the road ahead.
```
```python answer
import math
import heapq

TOWNS = {'Mill': (0, 0), 'Harbour': (10, 0), 'Ridge': (5, 1), 'Peak': (8, 2), 'Cape': (8, 0),
         'Ford': (3, -3), 'Bay': (7, -3), 'Westgate': (-3, 0), 'Wood': (-2, 4), 'Lake': (2, 5)}
ROADS = [('Mill', 'Ridge', 6), ('Ridge', 'Peak', 4), ('Peak', 'Harbour', 9), ('Ridge', 'Cape', 4),
         ('Mill', 'Ford', 5), ('Ford', 'Bay', 4), ('Bay', 'Harbour', 5), ('Mill', 'Westgate', 3),
         ('Westgate', 'Wood', 5), ('Mill', 'Wood', 5), ('Wood', 'Lake', 5), ('Lake', 'Ridge', 6)]


def guess(town):
    return math.dist(TOWNS[town], TOWNS['Harbour'])


NEXT = {}
for a, b, length in ROADS:
    NEXT.setdefault(a, []).append((b, length))
    NEXT.setdefault(b, []).append((a, length))


def greedy(start, goal):
    frontier = [(guess(start), start)]
    came = {start: None}
    taken = []
    while frontier:
        _, town = heapq.heappop(frontier)
        taken.append(town)
        if town == goal:
            route = [town]
            while came[town] is not None:
                town = came[town]
                route.append(town)
            return route[::-1], taken
        for new, _ in NEXT[town]:
            if new not in came:
                came[new] = town
                heapq.heappush(frontier, (guess(new), new))


def length(route):
    road = {frozenset((a, b)): n for a, b, n in ROADS}
    return sum(road[frozenset(pair)] for pair in zip(route, route[1:]))


SHORTER = ['Wood', 'Mill', 'Ford', 'Bay', 'Harbour']
```

# The road behind and the road ahead
## Both halves
Greedy looks only ahead. Dijkstra's search looks only behind: it takes out the town with the shortest road from the start to it, of length **g**. It is `best`, below.

The search called A* adds the two. It takes out the town with the least **g + h**, the road behind it and the guess **h** of the road ahead. If the guess **never says more than the truth**, and never drops by more than the road just walked, the first time A* takes out the goal, its route there is the shortest. The straight line keeps both.

```sim
// A* on a field with a wall in the way: the weight multiplies its guess of the steps left. At 0 it is Dijkstra's search and spreads every way; at 1 it heads for the goal and still finds the shortest way; above 1 it takes out fewer squares, and the way it finds may be longer.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'weight', kind: 'number', default: 1, range: [0, 3, 0.5], says: 'How much the guess counts beside the road behind' }],
        measures: [{ name: 'taken' }],
      },
      init(params) {
        const rows = ['..............',
                      '..............',
                      '....#######...',
                      '..........#...',
                      '..........#...',
                      '....#######...',
                      '..............',
                      '..............'];
        const start = [1, 4], goal = [12, 4];
        const key = `${start[0]},${start[1]}`;
        return { rows, start, goal, weight: params.weight, frontier: [[0, 0, start]], steps: { [key]: 0 }, came: { [key]: null }, taken: [], way: [], over: false };
      },
      step(state) {
        if (state.over || !state.frontier.length) return { ...state, over: true };
        const guess = ([x, y]) => Math.abs(x - state.goal[0]) + Math.abs(y - state.goal[1]);
        const frontier = [...state.frontier].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const [, g, square] = frontier.shift();
        const key = `${square[0]},${square[1]}`;
        if (state.taken.includes(key)) return { ...state, frontier };
        const taken = [...state.taken, key];
        if (square[0] === state.goal[0] && square[1] === state.goal[1]) {
          const way = [];
          for (let at = key; at !== null; at = state.came[at]) way.push(at);
          return { ...state, frontier, taken, way, over: true };
        }
        const steps = { ...state.steps };
        const came = { ...state.came };
        const [x, y] = square;
        for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          if (ny < 0 || ny >= state.rows.length || nx < 0 || nx >= state.rows[0].length || state.rows[ny][nx] === '#') continue;
          const next = `${nx},${ny}`;
          if (next in steps && steps[next] <= g + 1) continue;
          steps[next] = g + 1;
          came[next] = key;
          frontier.push([g + 1 + state.weight * guess([nx, ny]), g + 1, [nx, ny]]);
        }
        return { ...state, frontier, steps, came, taken };
      },
      measures: (state) => ({ taken: state.taken.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const wide = state.rows[0].length, high = state.rows.length;
        const size = Math.min((view.width - 24) / wide, (view.height - 40 - foot) / high);
        const left = (view.width - size * wide) / 2;
        const taken = new Set(state.taken);
        const waiting = new Set(state.frontier.map(([, , [x, y]]) => `${x},${y}`));
        const way = new Set(state.way);
        for (let y = 0; y < high; y += 1)
          for (let x = 0; x < wide; x += 1) {
            const key = `${x},${y}`;
            c.fillStyle = state.rows[y][x] === '#' ? view.look.faint : way.has(key) ? view.look.tints.green : taken.has(key) ? view.look.dim : waiting.has(key) ? view.look.tints.blue : view.look.line;
            if ((x === state.start[0] && y === state.start[1]) || (x === state.goal[0] && y === state.goal[1])) c.fillStyle = view.look.tints.yellow;
            c.fillRect(left + x * size + 1, 8 + y * size + 1, size - 2, size - 2);
          }
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = state.way.length ? `Weight ${state.weight}: a way of ${state.way.length - 1} steps,\n${state.taken.length} squares taken out.` : `Weight ${state.weight}: ${state.taken.length} squares taken out so far.`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, left, view.height - 12 - foot + 17 * at));
      },
      says: (state) => `${state.taken.length} squares taken out.`,
    },
  },
  { title: 'The guess, weighed', steps: 100, rate: 10, charts: ['taken'] },
);
```

- `best` orders its frontier by g alone. It finds the shortest route, and takes out ten towns on the way.

**In practice.** Peter Hart, Nils Nilsson and Bertram Raphael published A* in 1968 while working on a robot called Shakey. Finding a path around obstacles was one of the problems the robot had to solve.

> **Try it.** Make `best` into A* by ordering its frontier by the road behind plus `guess`. It must take out fewer towns.

```python start astar.py
import heapq
import math

TOWNS = {'Mill': (0, 0), 'Harbour': (10, 0), 'Ridge': (5, 1), 'Peak': (8, 2), 'Cape': (8, 0),
         'Ford': (3, -3), 'Bay': (7, -3), 'Westgate': (-3, 0), 'Wood': (-2, 4), 'Lake': (2, 5)}
ROADS = [('Mill', 'Ridge', 6), ('Ridge', 'Peak', 4), ('Peak', 'Harbour', 9), ('Ridge', 'Cape', 4),
         ('Mill', 'Ford', 5), ('Ford', 'Bay', 4), ('Bay', 'Harbour', 5), ('Mill', 'Westgate', 3),
         ('Westgate', 'Wood', 5), ('Mill', 'Wood', 5), ('Wood', 'Lake', 5), ('Lake', 'Ridge', 6)]
NEXT = {}
for a, b, n in ROADS:
    NEXT.setdefault(a, []).append((b, n))
    NEXT.setdefault(b, []).append((a, n))


def guess(town):
    return math.dist(TOWNS[town], TOWNS['Harbour'])


def best(start, goal):
    frontier = [(0, start)]
    came, behind, taken = {start: None}, {start: 0}, []
    while frontier:
        _, town = heapq.heappop(frontier)
        if town in taken:
            continue
        taken.append(town)
        if town == goal:
            route = [town]
            while came[town] is not None:
                town = came[town]
                route.append(town)
            return route[::-1], behind[goal], taken
        for new, n in NEXT[town]:
            g = behind[town] + n
            if new not in behind or g < behind[new]:
                behind[new], came[new] = g, town
                heapq.heappush(frontier, (g, new))


route, length, taken = best('Mill', 'Harbour')
print(route, length, 'km')
print('took out', len(taken), taken)
```
```python tests
check('the shortest route', lambda: best('Mill', 'Harbour')[:2], (['Mill', 'Ford', 'Bay', 'Harbour'], 14))
check('from Wood too', lambda: best('Wood', 'Harbour')[1], 19)
check('fewer towns taken out than by the road behind alone', lambda: len(best('Mill', 'Harbour')[2]) < 10, True)
check('and none of those that lie the wrong way', lambda: sorted({'Westgate', 'Wood', 'Lake'} & set(best('Mill', 'Harbour')[2])), [])
```
```done
Seven towns instead of ten. Westgate, Wood and Lake lie the wrong way, and A* never had to look at them.
```
```python answer
import heapq
import math

TOWNS = {'Mill': (0, 0), 'Harbour': (10, 0), 'Ridge': (5, 1), 'Peak': (8, 2), 'Cape': (8, 0),
         'Ford': (3, -3), 'Bay': (7, -3), 'Westgate': (-3, 0), 'Wood': (-2, 4), 'Lake': (2, 5)}
ROADS = [('Mill', 'Ridge', 6), ('Ridge', 'Peak', 4), ('Peak', 'Harbour', 9), ('Ridge', 'Cape', 4),
         ('Mill', 'Ford', 5), ('Ford', 'Bay', 4), ('Bay', 'Harbour', 5), ('Mill', 'Westgate', 3),
         ('Westgate', 'Wood', 5), ('Mill', 'Wood', 5), ('Wood', 'Lake', 5), ('Lake', 'Ridge', 6)]
NEXT = {}
for a, b, n in ROADS:
    NEXT.setdefault(a, []).append((b, n))
    NEXT.setdefault(b, []).append((a, n))


def guess(town):
    return math.dist(TOWNS[town], TOWNS['Harbour'])


def best(start, goal):
    frontier = [(guess(start), start)]
    came, behind, taken = {start: None}, {start: 0}, []
    while frontier:
        _, town = heapq.heappop(frontier)
        if town in taken:
            continue
        taken.append(town)
        if town == goal:
            route = [town]
            while came[town] is not None:
                town = came[town]
                route.append(town)
            return route[::-1], behind[goal], taken
        for new, n in NEXT[town]:
            g = behind[town] + n
            if new not in behind or g < behind[new]:
                behind[new], came[new] = g, town
                heapq.heappush(frontier, (g + guess(new), new))
```

## Done when it comes out
A* is sure of a route only when the goal is **taken out** of the frontier. When it is put in, a shorter way to it may still be waiting there.

This `hasty` A* stops as soon as it puts Harbour in. The first road to reach Harbour is the cliff path from Peak, and it is not the shortest.

- `behind` may still change for a town in the frontier: a later road to it can be shorter, and then it is put in again.

> **Then.** Mend `hasty`, so that it stops only when it takes Harbour out.

```python start hasty.py on
def hasty(start, goal):
    frontier = [(guess(start), start)]
    came, behind, taken = {start: None}, {start: 0}, set()
    while frontier:
        _, town = heapq.heappop(frontier)
        if town in taken:
            continue
        taken.add(town)
        for new, n in NEXT[town]:
            g = behind[town] + n
            if new not in behind or g < behind[new]:
                behind[new], came[new] = g, town
                if new == goal:
                    return behind[goal]
                heapq.heappush(frontier, (g + guess(new), new))


print('hasty says', hasty('Mill', 'Harbour'), 'km')
```
```python tests
check('from Mill', lambda: hasty('Mill', 'Harbour'), 14)
check('from Wood', lambda: hasty('Wood', 'Harbour'), 19)
check('from Harbour itself', lambda: hasty('Harbour', 'Harbour'), 0)
```
```done
14, not 19. A route found is only a candidate until nothing in the frontier could still beat it.
```
```python answer
import heapq
import math

TOWNS = {'Mill': (0, 0), 'Harbour': (10, 0), 'Ridge': (5, 1), 'Peak': (8, 2), 'Cape': (8, 0),
         'Ford': (3, -3), 'Bay': (7, -3), 'Westgate': (-3, 0), 'Wood': (-2, 4), 'Lake': (2, 5)}
ROADS = [('Mill', 'Ridge', 6), ('Ridge', 'Peak', 4), ('Peak', 'Harbour', 9), ('Ridge', 'Cape', 4),
         ('Mill', 'Ford', 5), ('Ford', 'Bay', 4), ('Bay', 'Harbour', 5), ('Mill', 'Westgate', 3),
         ('Westgate', 'Wood', 5), ('Mill', 'Wood', 5), ('Wood', 'Lake', 5), ('Lake', 'Ridge', 6)]
NEXT = {}
for a, b, n in ROADS:
    NEXT.setdefault(a, []).append((b, n))
    NEXT.setdefault(b, []).append((a, n))


def guess(town):
    return math.dist(TOWNS[town], TOWNS['Harbour'])


def hasty(start, goal):
    frontier = [(guess(start), start)]
    came, behind, taken = {start: None}, {start: 0}, set()
    while frontier:
        _, town = heapq.heappop(frontier)
        if town in taken:
            continue
        taken.add(town)
        if town == goal:
            return behind[goal]
        for new, n in NEXT[town]:
            g = behind[town] + n
            if new not in behind or g < behind[new]:
                behind[new], came[new] = g, town
                heapq.heappush(frontier, (g + guess(new), new))
```

## A better guess, against a count
Of two guesses that never say too much, the **larger** is better: it tells A* more, and A* mostly takes out fewer states. A guess of 0 is safe and tells nothing, and then A* is Dijkstra's search.

On a grid where you move only along rows and columns, the straight line is safe, and too modest. No way from one square to another is shorter than the steps across plus the steps down.

- A guess that says too much often takes out fewer still, and may miss the shortest way. The check tries yours on every square.

> **Then.** Write a better `ahead(square)`, so that A* takes out fewer than 50 squares here and still finds the way of 15 steps.

```python start ahead.py
import heapq
import math

MAZE = ['..............',
        '..............',
        '....#######...',
        '..........#...',
        '..........#...',
        '....#######...',
        '..............',
        '..............']
START, GOAL = (1, 4), (12, 4)


def moves(square):
    x, y = square
    near = ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))
    return [(a, b) for a, b in near if 0 <= b < len(MAZE) and 0 <= a < len(MAZE[0])
            and MAZE[b][a] == '.']


def ahead(square):
    return math.dist(square, GOAL)


def astar():
    frontier = [(ahead(START), 0, START)]
    steps, taken = {START: 0}, set()
    while frontier:
        _, g, square = heapq.heappop(frontier)
        if square in taken:
            continue
        taken.add(square)
        if square == GOAL:
            return g, taken
        for new in moves(square):
            if new not in steps or g + 1 < steps[new]:
                steps[new] = g + 1
                heapq.heappush(frontier, (g + 1 + ahead(new), g + 1, new))


g, taken = astar()
picture = [[2 if (x, y) in taken else int(c == '#') for x, c in enumerate(row)]
           for y, row in enumerate(MAZE)]
print('@grid taken', picture)
print(g, 'steps,', len(taken), 'squares taken out')
```
```python tests
from collections import deque
def truth():
    far, todo = {GOAL: 0}, deque([GOAL])
    while todo:
        one = todo.popleft()
        for new in moves(one):
            if new not in far:
                far[new] = far[one] + 1
                todo.append(new)
    return far
check('never says more than the truth', lambda: [one for one, n in truth().items() if ahead(one) > n], [])
check('the way of 15 steps', lambda: astar()[0], 15)
check('fewer than 50 squares taken out', lambda: len(astar()[1]) < 50, True)
```
```done
The steps across plus the steps down: 43 squares where the straight line took 59, and Dijkstra's 88. Three times that takes fewer still, and the check above says why it may not be trusted.
```
```python answer
import heapq
import math

MAZE = ['..............',
        '..............',
        '....#######...',
        '..........#...',
        '..........#...',
        '....#######...',
        '..............',
        '..............']
START, GOAL = (1, 4), (12, 4)


def moves(square):
    x, y = square
    near = ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))
    return [(a, b) for a, b in near if 0 <= b < len(MAZE) and 0 <= a < len(MAZE[0])
            and MAZE[b][a] == '.']


def ahead(square):
    return abs(square[0] - GOAL[0]) + abs(square[1] - GOAL[1])


def astar():
    frontier = [(ahead(START), 0, START)]
    steps, taken = {START: 0}, set()
    while frontier:
        _, g, square = heapq.heappop(frontier)
        if square in taken:
            continue
        taken.add(square)
        if square == GOAL:
            return g, taken
        for new in moves(square):
            if new not in steps or g + 1 < steps[new]:
                steps[new] = g + 1
                heapq.heappush(frontier, (g + 1 + ahead(new), g + 1, new))
```

# A route-finder for rough ground
## The map
This lesson puts the part together: a route-finder for a walker on rough ground, built from its four parts up.

The map is rows of letters. A road `.` costs 1 to step onto, grass `,` costs 2, marsh `~` costs 5, and water `#` cannot be crossed. `S` is where the walker starts, `H` is home and `W` is a well; each costs 1. A walker steps along rows and columns.

- `parse` gives back two dictionaries: the cost of every square that can be walked, and where each letter stands.
- A square is `(x, y)`, with x counted along the row.

**In practice.** Robots that drive over open ground plan on a map like this one: a grid in which each square holds what crossing it costs, from its slope, rocks or mud. It is called a cost map.

> **Try it.** Write `parse(rows)`, and `moves(square)`: a list of pairs `(next, cost)`, one for each square beside it that can be walked, with what stepping onto that one costs.

```python start ground.py
MAP = ['S...,,,,~~~.....',
       '.##.,,,,~~~.###.',
       '.##....,~~~...#.',
       '...###.,,,,,..#.',
       ',,,#W#.....~~~..',
       ',,,#.#.###.~~~#.',
       '~~,,.,,,.#.....H',
       '~~~,,,,,.#####..']
COST = {'.': 1, ',': 2, '~': 5, 'S': 1, 'H': 1, 'W': 1}


def parse(rows):
    costs, places = {}, {}
    return costs, places


COSTS, PLACES = parse(MAP)


def moves(square):
    return []


print(len(COSTS), 'squares can be walked;', PLACES)
print('from the start:', moves(PLACES.get('S', (0, 0))))
```
```python tests
check('the squares that can be walked', lambda: len(COSTS), 102)
check('the letters', lambda: PLACES, {'S': (0, 0), 'W': (4, 4), 'H': (15, 6)})
check('marsh and grass', lambda: (COSTS[(8, 0)], COSTS[(4, 0)]), (5, 2))
check('water is not walked', lambda: (1, 1) in COSTS, False)
check('from the start', lambda: sorted(moves((0, 0))), [((0, 1), 1), ((1, 0), 1)])
check('the well has one way in', lambda: sorted(moves((4, 4))), [((4, 5), 1)])
check('from road onto grass, the cost is that of the grass', lambda: sorted(moves((3, 0))), [((2, 0), 1), ((3, 1), 1), ((4, 0), 2)])
```
```done
Two dictionaries, and the whole map is a problem: a square is a state, a step an action, and its cost the price of the action.
```
```python answer
MAP = ['S...,,,,~~~.....',
       '.##.,,,,~~~.###.',
       '.##....,~~~...#.',
       '...###.,,,,,..#.',
       ',,,#W#.....~~~..',
       ',,,#.#.###.~~~#.',
       '~~,,.,,,.#.....H',
       '~~~,,,,,.#####..']
COST = {'.': 1, ',': 2, '~': 5, 'S': 1, 'H': 1, 'W': 1}


def parse(rows):
    costs, places = {}, {}
    for y, row in enumerate(rows):
        for x, letter in enumerate(row):
            if letter == '#':
                continue
            costs[(x, y)] = COST[letter]
            if letter in 'SHW':
                places[letter] = (x, y)
    return costs, places


COSTS, PLACES = parse(MAP)


def moves(square):
    x, y = square
    near = ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))
    return [(one, COSTS[one]) for one in near if one in COSTS]
```

## One search for every problem
Write the search once, for any problem: a start, a goal test, a `moves` that gives each next state with its cost, and a guess. Given a guess of 0 it is Dijkstra's search, and given a good one it is A* again.

It gives back three things: the cost of the cheapest way, the way itself as a list of states, and how many states it took out. Where no way leads to the goal, the cost is `None`.

- Keep the cheapest cost found so far for each state, and put a state in again when a cheaper way to it turns up.
- Stop when the goal is **taken out**, not when it is put in.

> **Then.** Write `cheapest(start, is_goal, moves, guess)`.

```python start cheapest.py on
import heapq


def cheapest(start, is_goal, moves, guess):
    return None, [start], 0


HOME = PLACES['H']
cost, way, taken = cheapest(PLACES['S'], lambda one: one == HOME, moves, lambda one: 0)
print(cost, 'to walk home, after taking out', taken, 'squares')
```
```python tests
HOME = PLACES['H']
found = cheapest(PLACES['S'], lambda one: one == HOME, moves, lambda one: 0)
check('the cheapest way home', lambda: found[0], 21)
check('the way runs from the start to home', lambda: (found[1][0], found[1][-1]), (PLACES['S'], HOME))
check('and costs what it says', lambda: sum(COSTS[one] for one in found[1][1:]), 21)
check('a way with no steps', lambda: cheapest(HOME, lambda one: one == HOME, moves, lambda one: 0)[:2], (0, [HOME]))
def nowhere():
    got = cheapest(HOME, lambda one: one == (1, 1), moves, lambda one: 0)
    return got if got is None else got[0]
check('a goal that cannot be reached', nowhere, None)
TINY = {'a': [('g', 10), ('b', 1)], 'b': [('g', 1)], 'g': []}
check('the long road is put in first', lambda: cheapest('a', lambda one: one == 'g', TINY.get, lambda one: 0)[:2], (2, ['a', 'b', 'g']))
def guided():
    return cheapest(PLACES['S'], lambda one: one == HOME, moves, lambda one: abs(one[0] - HOME[0]) + abs(one[1] - HOME[1]))
check('the same cost with a guess that is not 0', lambda: guided()[0], 21)
check('states are counted, and such a guess takes out fewer', lambda: 0 < guided()[2] < found[2])
```
```done
21, by the road along the top and down through the middle. Dijkstra's search took out 84 of the 102 squares to be sure of it.
```
```python answer
MAP = ['S...,,,,~~~.....',
       '.##.,,,,~~~.###.',
       '.##....,~~~...#.',
       '...###.,,,,,..#.',
       ',,,#W#.....~~~..',
       ',,,#.#.###.~~~#.',
       '~~,,.,,,.#.....H',
       '~~~,,,,,.#####..']
COST = {'.': 1, ',': 2, '~': 5, 'S': 1, 'H': 1, 'W': 1}


def parse(rows):
    costs, places = {}, {}
    for y, row in enumerate(rows):
        for x, letter in enumerate(row):
            if letter == '#':
                continue
            costs[(x, y)] = COST[letter]
            if letter in 'SHW':
                places[letter] = (x, y)
    return costs, places


COSTS, PLACES = parse(MAP)


def moves(square):
    x, y = square
    near = ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))
    return [(one, COSTS[one]) for one in near if one in COSTS]


import heapq


def cheapest(start, is_goal, moves, guess):
    frontier = [(guess(start), 0, start)]
    best, came, done = {start: 0}, {start: None}, set()
    while frontier:
        _, g, state = heapq.heappop(frontier)
        if state in done:
            continue
        done.add(state)
        if is_goal(state):
            way = [state]
            while came[way[-1]] is not None:
                way.append(came[way[-1]])
            return g, way[::-1], len(done)
        for new, cost in moves(state):
            if new not in best or g + cost < best[new]:
                best[new], came[new] = g + cost, state
                heapq.heappush(frontier, (g + cost + guess(new), g + cost, new))
    return None, None, len(done)


HOME = PLACES['H']
```
```python answer nothing-where-no-way-leads
MAP = ['S...,,,,~~~.....',
       '.##.,,,,~~~.###.',
       '.##....,~~~...#.',
       '...###.,,,,,..#.',
       ',,,#W#.....~~~..',
       ',,,#.#.###.~~~#.',
       '~~,,.,,,.#.....H',
       '~~~,,,,,.#####..']
COST = {'.': 1, ',': 2, '~': 5, 'S': 1, 'H': 1, 'W': 1}
COSTS = {(x, y): COST[c] for y, row in enumerate(MAP) for x, c in enumerate(row) if c in COST}
PLACES = {c: (x, y) for y, row in enumerate(MAP) for x, c in enumerate(row) if c in 'SHW'}


def moves(square):
    x, y = square
    near = ((x, y - 1), (x - 1, y), (x + 1, y), (x, y + 1))
    return [(one, COSTS[one]) for one in near if one in COSTS]


import heapq


def cheapest(start, is_goal, moves, guess):
    frontier = [(guess(start), 0, start, [start])]
    done = set()
    while frontier:
        _, g, state, way = heapq.heappop(frontier)
        if is_goal(state):
            return g, way, len(done)
        if state not in done:
            done.add(state)
            for new, cost in moves(state):
                heapq.heappush(frontier, (g + cost + guess(new), g + cost, new, way + [new]))


HOME = PLACES['H']
```

## A guess for rough ground
A guess must never say more than the truth. On this map, the fewest steps home are the steps across plus the steps down, and each step costs **at least 1**.

The trap is to guess with the cost of a step on the whole, here near 2. Most ways cost that, and a way along the road costs less. Such a guess says too much, and A* may then miss the cheapest way.

- The check works out the true cost home from every square, and holds your guess to each.

> **Then.** Write `home_guess(square)`, so that A* finds the same 21 and takes out fewer than 40 squares.

```python start guess.py on
def home_guess(square):
    return 0


cost, way, taken = cheapest(PLACES['S'], lambda one: one == HOME, moves, home_guess)
print(cost, 'after taking out', taken, 'squares')
```
```python tests
def truth(square):
    return cheapest(square, lambda one: one == HOME, moves, lambda one: 0)[0]
check('never more than the truth', lambda: [one for one in COSTS if home_guess(one) > truth(one)], [])
check('the same cheapest way', lambda: cheapest(PLACES['S'], lambda one: one == HOME, moves, home_guess)[0], 21)
check('fewer than 40 taken out', lambda: cheapest(PLACES['S'], lambda one: one == HOME, moves, home_guess)[2] < 40, True)
```
```done
28 squares instead of 84, and the same 21. A guess of twice the steps takes out 47 here and still finds 21, but only by luck: on another map it might not.
```
```python answer
MAP = ['S...,,,,~~~.....',
       '.##.,,,,~~~.###.',
       '.##....,~~~...#.',
       '...###.,,,,,..#.',
       ',,,#W#.....~~~..',
       ',,,#.#.###.~~~#.',
       '~~,,.,,,.#.....H',
       '~~~,,,,,.#####..']
COST = {'.': 1, ',': 2, '~': 5, 'S': 1, 'H': 1, 'W': 1}


def parse(rows):
    costs, places = {}, {}
    for y, row in enumerate(rows):
        for x, letter in enumerate(row):
            if letter == '#':
                continue
            costs[(x, y)] = COST[letter]
            if letter in 'SHW':
                places[letter] = (x, y)
    return costs, places


COSTS, PLACES = parse(MAP)


def moves(square):
    x, y = square
    near = ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))
    return [(one, COSTS[one]) for one in near if one in COSTS]


import heapq


def cheapest(start, is_goal, moves, guess):
    frontier = [(guess(start), 0, start)]
    best, came, done = {start: 0}, {start: None}, set()
    while frontier:
        _, g, state = heapq.heappop(frontier)
        if state in done:
            continue
        done.add(state)
        if is_goal(state):
            way = [state]
            while came[way[-1]] is not None:
                way.append(came[way[-1]])
            return g, way[::-1], len(done)
        for new, cost in moves(state):
            if new not in best or g + cost < best[new]:
                best[new], came[new] = g + cost, state
                heapq.heappush(frontier, (g + cost + guess(new), g + cost, new))
    return None, None, len(done)


HOME = PLACES['H']


def home_guess(square):
    return abs(square[0] - HOME[0]) + abs(square[1] - HOME[1])
```

## By way of the well
Now the walker must fetch water before going home. The square alone is no longer the state: at the same square, a walker who has been to the well has less left to do than one who has not.

So a state is `(square, been)`, where `been` says whether the well is behind them. The goal is home with `been` true. Nothing in `cheapest` changes: only the problem does.

- A walker who has not been yet must still reach the well, and then go home. Both stretches cost at least their steps.

> **Then.** Write `errand_moves(state)` and `errand_guess(state)`, so that the cheapest errand is found with fewer than 120 states taken out.

```python start errand.py on
WELL = PLACES['W']


def errand_moves(state):
    square, been = state
    return []


def errand_guess(state):
    return 0


START = (PLACES['S'], False)
cost, way, taken = cheapest(START, lambda one: one == (HOME, True), errand_moves, errand_guess)
print(cost, 'for the errand, after taking out', taken, 'states')
if way:
    squares = {one for one, _ in way}
    picture = [[2 if (x, y) in squares else int(c == '#') for x, c in enumerate(row)]
               for y, row in enumerate(MAP)]
    print('@grid errand', picture)
```
```python tests
GOAL = lambda one: one == (HOME, True)
found = cheapest((PLACES['S'], False), GOAL, errand_moves, errand_guess)
check('a step onto the well fills the bucket', lambda: sorted(errand_moves(((4, 5), False))), [(((4, 4), True), 1), (((4, 6), False), 1)])
check('the cheapest errand', lambda: found[0], 35)
check('it goes by the well', lambda: WELL in [one for one, _ in found[1]], True)
def honest():
    states = [(one, been) for one in COSTS for been in (False, True)]
    return [one for one in states[::3] if errand_guess(one) > (cheapest(one, GOAL, errand_moves, lambda _: 0)[0] or 0)]
check('the guess never says more than the truth', honest, [])
check('fewer than 120 states taken out', lambda: found[2] < 120, True)
```
```done
35: 16 to the well and 19 home, found as one problem. A good state holds what the future depends on, and nothing more.
```
```python answer
MAP = ['S...,,,,~~~.....',
       '.##.,,,,~~~.###.',
       '.##....,~~~...#.',
       '...###.,,,,,..#.',
       ',,,#W#.....~~~..',
       ',,,#.#.###.~~~#.',
       '~~,,.,,,.#.....H',
       '~~~,,,,,.#####..']
COST = {'.': 1, ',': 2, '~': 5, 'S': 1, 'H': 1, 'W': 1}


def parse(rows):
    costs, places = {}, {}
    for y, row in enumerate(rows):
        for x, letter in enumerate(row):
            if letter == '#':
                continue
            costs[(x, y)] = COST[letter]
            if letter in 'SHW':
                places[letter] = (x, y)
    return costs, places


COSTS, PLACES = parse(MAP)


def moves(square):
    x, y = square
    near = ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))
    return [(one, COSTS[one]) for one in near if one in COSTS]


import heapq


def cheapest(start, is_goal, moves, guess):
    frontier = [(guess(start), 0, start)]
    best, came, done = {start: 0}, {start: None}, set()
    while frontier:
        _, g, state = heapq.heappop(frontier)
        if state in done:
            continue
        done.add(state)
        if is_goal(state):
            way = [state]
            while came[way[-1]] is not None:
                way.append(came[way[-1]])
            return g, way[::-1], len(done)
        for new, cost in moves(state):
            if new not in best or g + cost < best[new]:
                best[new], came[new] = g + cost, state
                heapq.heappush(frontier, (g + cost + guess(new), g + cost, new))
    return None, None, len(done)


HOME = PLACES['H']


def home_guess(square):
    return abs(square[0] - HOME[0]) + abs(square[1] - HOME[1])


WELL = PLACES['W']


def steps(a, b):
    return abs(a[0] - b[0]) + abs(a[1] - b[1])


def errand_moves(state):
    square, been = state
    return [((one, been or one == WELL), cost) for one, cost in moves(square)]


def errand_guess(state):
    square, been = state
    return steps(square, HOME) if been else steps(square, WELL) + steps(WELL, HOME)
```

## What this part gave you
- A problem is four parts: states, actions, a result and a goal test. A good state holds what the future depends on.
- One frontier, taken out in different orders: a queue goes wide, a stack goes deep, a heap goes where the guess points.
- Breadth-first gives the fewest moves; iterative deepening gives the same and holds only one way.
- Greedy follows the guess alone, and is quick and often wrong.
- A* adds the road behind to the guess ahead. With a guess that never says too much, it finds the cheapest way, and a larger such guess finds it sooner.

| Search on the rough ground | Squares taken out | Cost found |
|---|---:|---:|
| Dijkstra's, home | 84 | 21 |
| A*, guessing the steps home | 28 | 21 |
| A*, guessing twice the steps | 47 | 21 |
| Dijkstra's, by the well | 182 | 35 |
| A*, by the well | 84 | 35 |

These are the searches that route-finders, puzzle solvers and planners are made of.
