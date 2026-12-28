workspace: best | Search for the best
project: best1 | 1 · Search for the best
joins: calc | Calculus and optimisation

# Wells for three villages
## Step to a better neighbour
The first part of this course went down a slope. Many problems have none: what can change are whole steps, such as moving a thing from one place to the next. Every choice a step away is a **neighbour**.

**Hill climbing** looks at all the neighbours, and moves to the best one while it is better than where it stands. When none is, it stops.

Here is the smallest case: one well on a street of ten places, and five houses. Each house walks to the well, and we want the least walking in all. Better means less, so it climbs down, but the name stays.

**In practice.** Timetables, delivery rounds and the layout of a chip are improved like this, a small change at a time. Such methods are called local search.

Run it from the far end of the street, and watch where it stops.

```python example street.py
HOUSES = [1, 2, 2, 7, 9]


def walking(well):
    return sum(abs(well - house) for house in HOUSES)


for place in range(10):
    print('@line walking', place, walking(place))

well = 9
while True:
    print('the well at', well, 'walks', walking(well))
    best = min((one for one in (well - 1, well + 1) if 0 <= one < 10), key=walking)
    if walking(best) >= walking(well):
        break
    well = best
print('it stops at', well, 'by the middle house')
```

## Three wells on a map
Now three wells, for the houses of three villages on a map of 10 by 10. Each house walks to its nearest well along the streets: the steps east and west, plus the steps north and south.

A step moves one well one square, one way. So a placement of three wells has up to 12 neighbours, fewer at the edge of the map. Two wells may stand on one square. Where two neighbours are equally good, take either.

A placement is a tuple of squares: `((5, 5), (0, 2))` is two wells. `neighbours` gives a list of such tuples. A placement written as a list will not do, since `walking` remembers what it has worked out, and `@cache` can remember a tuple but not a list.

> **Try it.** Write `neighbours(wells)`, which stays on the map, and `climb(wells)`.

```python start wells.py
from functools import cache

SIZE = 10
HOUSES = [(0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1), (1, 2), (0, 2),
          (8, 1), (9, 1), (9, 0), (8, 0),
          (4, 8), (5, 9), (3, 9), (4, 9), (5, 8)]


@cache                  # each placement is worked out once, and remembered
def walking(wells):
    """How far all the houses walk, each to its nearest well."""
    return sum(min(abs(x - a) + abs(y - b) for a, b in wells) for x, y in HOUSES)


def neighbours(wells):
    """Each placement with one well moved a square east, west, north or south, on the map."""
    return []  # placeholder: replace this line


def climb(wells):
    """Move to the best neighbour while it walks less, and give back where it stops."""
    return ((0, 0),)  # placeholder: replace this line


def draw(wells):
    grid = [[0] * SIZE for _ in range(SIZE)]
    for x, y in HOUSES:
        grid[y][x] = 1
    for x, y in wells:
        grid[y][x] += 2
    print('@grid map', grid)


START = ((0, 9), (9, 9), (0, 5))
draw(START)
end = climb(START)
draw(end)
print(START, 'walks', walking(START))
print(end, 'walks', walking(end))
```
```python tests
import random
from functools import cache


@cache
def _ends(wells):
    """Every place where a climb to the best neighbour may stop, however equals are settled."""
    low = min(walking(one) for one in neighbours(wells))
    if low >= walking(wells):
        return {wells}
    return set().union(*(_ends(one) for one in neighbours(wells) if walking(one) == low))


_rng = random.Random(1)
_thrown = [tuple((_rng.randrange(10), _rng.randrange(10)) for _ in range(3)) for _ in range(30)]
check('a well in the middle has four', lambda: len(neighbours(((5, 5),))), 4)
check('a well in a corner has two', lambda: sorted(neighbours(((0, 0),))), [((0, 1),), ((1, 0),)])
check('each well moves in turn', lambda: len(neighbours(((5, 5), (0, 0), (9, 4)))), 4 + 2 + 3)
check('one well moves, the others stay', lambda: all(sum(a != b for a, b in zip(one, ((5, 5), (2, 2)))) == 1 for one in neighbours(((5, 5), (2, 2)))))
check('from the far corners it finds 19', lambda: walking(climb(((0, 9), (9, 9), (0, 5)))), 19)
check('it stops where no neighbour is better', lambda: all(walking(one) >= walking(climb(((0, 9), (9, 9), (0, 5)))) for one in neighbours(climb(((0, 9), (9, 9), (0, 5))))))
check('where it begins at the best, it stays', lambda: climb(((1, 1), (8, 0), (4, 9))), ((1, 1), (8, 0), (4, 9)))
check('each move is to the best neighbour, not to the first that is better', lambda: all(climb(one) in _ends(one) for one in _thrown))
```
```done
From the far corners the three wells walked to the three villages, a square at a time, and stopped at 19.
```
```python answer
from functools import cache

SIZE = 10
HOUSES = [(0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1), (1, 2), (0, 2),
          (8, 1), (9, 1), (9, 0), (8, 0),
          (4, 8), (5, 9), (3, 9), (4, 9), (5, 8)]


@cache                  # each placement is worked out once, and remembered
def walking(wells):
    return sum(min(abs(x - a) + abs(y - b) for a, b in wells) for x, y in HOUSES)


def neighbours(wells):
    out = []
    for i, (x, y) in enumerate(wells):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if 0 <= x + dx < SIZE and 0 <= y + dy < SIZE:
                out.append(wells[:i] + ((x + dx, y + dy),) + wells[i + 1:])
    return out


def climb(wells):
    while True:
        best = min(neighbours(wells), key=walking)
        if walking(best) >= walking(wells):
            return wells
        wells = best
```

## A top that is not the highest
Now begin with all three wells in the west village, where eight of the houses are. Decide first: will one of them walk off to the other villages?

One may set out, but it does not arrive. It soon comes to a place from which no single step makes the walking less, so the climb stops at 65, where 19 can be had. That is a **local** best: a top only among its neighbours.

What counts as a neighbour decides where the tops are. Let a step **jump** one well to any square of the map, and the false top is gone. But each step now weighs 297 neighbours in place of 12.

> **Then.** Write `jumps(wells)`, and give `climb` a second input, the neighbours it looks at, which is `neighbours` unless it is told otherwise.

```python start jumps.py on
def jumps(wells):
    """Every placement with one well put on any other square of the map."""
    return []


WEST = ((0, 0), (1, 2), (2, 1))
for around in (neighbours, jumps):
    end = climb(WEST, around)
    draw(end)
    print(around.__name__, end, 'walks', walking(end))
```
```python tests
WEST = ((0, 0), (1, 2), (2, 1))
check('one well has 99 squares to jump to', lambda: len(jumps(((5, 5),))), 99)
check('three wells have 297', lambda: len(jumps(WEST)), 297)
check('no jump stays where it was', lambda: WEST not in jumps(WEST))
check('steps alone stop at 65', lambda: walking(climb(WEST, neighbours)), 65)
check('steps are what it takes unless told', lambda: walking(climb(WEST)), 65)
check('with jumps it finds 19', lambda: walking(climb(WEST, jumps)), 19)
```
```done
Steps stop at 65, and jumps go on to 19. A wider look finds fewer false tops, and pays for it at every step.
```
```python answer
from functools import cache

SIZE = 10
HOUSES = [(0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1), (1, 2), (0, 2),
          (8, 1), (9, 1), (9, 0), (8, 0),
          (4, 8), (5, 9), (3, 9), (4, 9), (5, 8)]


@cache                  # each placement is worked out once, and remembered
def walking(wells):
    return sum(min(abs(x - a) + abs(y - b) for a, b in wells) for x, y in HOUSES)


def neighbours(wells):
    out = []
    for i, (x, y) in enumerate(wells):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if 0 <= x + dx < SIZE and 0 <= y + dy < SIZE:
                out.append(wells[:i] + ((x + dx, y + dy),) + wells[i + 1:])
    return out


def jumps(wells):
    out = []
    for i in range(len(wells)):
        for x in range(SIZE):
            for y in range(SIZE):
                if (x, y) != wells[i]:
                    out.append(wells[:i] + ((x, y),) + wells[i + 1:])
    return out


def climb(wells, around=neighbours):
    while True:
        best = min(around(wells), key=walking)
        if walking(best) >= walking(wells):
            return wells
        wells = best


def draw(wells):
    grid = [[0] * SIZE for _ in range(SIZE)]
    for x, y in HOUSES:
        grid[y][x] = 1
    for x, y in wells:
        grid[y][x] += 2
    print('@grid map', grid)
```

## Start again, somewhere else
There is a cheaper cure than looking further: keep the small steps, and **climb again from somewhere else**. Throw three wells on the map at random, climb, and do it again. Keep the best of the ends.

Every placement was tried once, off the page: none walks less than 19. So we can count how often climbs find it. Each climb is another ticket in a lottery, and the chance that all of them miss falls fast.

Play the climb: from the far corners, from the west, or thrown anew by each seed, as a restart is.

```sim
// Hill climbing on the map: each step moves one well one square, to the neighbour that walks least, until no neighbour is better.
// Watch where it stops. From the far corners it reaches the three villages; from the west village it stops at 65, unless a well may jump.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'start', kind: 'choice', default: 'far corners', options: ['far corners', 'west village', 'thrown by the seed'], says: 'Where the three wells begin' },
          { name: 'jumps', kind: 'flag', default: false, says: 'Whether a well may jump to any square, not only step to the next' },
        ],
        measures: [{ name: 'walking' }],
      },
      init(params, seed) {
        const houses = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2], [0, 2], [8, 1], [9, 1], [9, 0], [8, 0], [4, 8], [5, 9], [3, 9], [4, 9], [5, 8]];
        let wells = params.start === 'west village' ? [[0, 0], [1, 2], [2, 1]] : [[0, 9], [9, 9], [0, 5]];
        if (params.start === 'thrown by the seed') {
          let random = seed;
          wells = [0, 1, 2].map(() => {
            const [x, after] = drawn(random);
            const [y, next] = drawn(after);
            random = next;
            return [Math.floor(x * 10), Math.floor(y * 10)];
          });
        }
        return { houses, wells, jumps: params.jumps, stuck: false, steps: 0 };
      },
      step(state) {
        if (state.stuck) return state;
        const walking = (wells) => state.houses.reduce((sum, [x, y]) => sum + Math.min(...wells.map(([a, b]) => Math.abs(x - a) + Math.abs(y - b))), 0);
        const near = [];
        state.wells.forEach(([x, y], i) => {
          const to = state.jumps
            ? Array.from({ length: 100 }, (_, n) => [n % 10, Math.floor(n / 10)]).filter(([a, b]) => a !== x || b !== y)
            : [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && a < 10 && b >= 0 && b < 10);
          for (const one of to) near.push(state.wells.map((well, j) => (j === i ? one : well)));
        });
        let best = near[0];
        for (const one of near) if (walking(one) < walking(best)) best = one;
        if (walking(best) >= walking(state.wells)) return { ...state, stuck: true };
        return { ...state, wells: best, steps: state.steps + 1 };
      },
      measures: (state) => ({ walking: state.houses.reduce((sum, [x, y]) => sum + Math.min(...state.wells.map(([a, b]) => Math.abs(x - a) + Math.abs(y - b))), 0) }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const cell = Math.min((view.width - 24) / 10, (view.height - 44 - foot) / 10);
        const left = (view.width - cell * 10) / 2;
        const top = 8;
        c.strokeStyle = view.look.line;
        for (let n = 0; n <= 10; n += 1) {
          c.beginPath();
          c.moveTo(left + n * cell, top);
          c.lineTo(left + n * cell, top + cell * 10);
          c.moveTo(left, top + n * cell);
          c.lineTo(left + cell * 10, top + n * cell);
          c.stroke();
        }
        c.fillStyle = view.look.dim;
        for (const [x, y] of state.houses) c.fillRect(left + x * cell + cell * 0.3, top + y * cell + cell * 0.3, cell * 0.4, cell * 0.4);
        state.wells.forEach(([x, y], i) => {
          c.fillStyle = view.look.inks[i];
          c.beginPath();
          c.arc(left + (x + 0.5) * cell, top + (y + 0.5) * cell, cell * 0.32, 0, Math.PI * 2);
          c.fill();
        });
        const walking = state.houses.reduce((sum, [x, y]) => sum + Math.min(...state.wells.map(([a, b]) => Math.abs(x - a) + Math.abs(y - b))), 0);
        c.fillStyle = state.stuck ? view.look.tints.green : view.look.ink;
        c.font = '13px sans-serif';
        const said = state.stuck ? `Stuck after ${state.steps} moves:\nno neighbour walks less than ${walking}.` : `Move ${state.steps}: the houses walk ${walking}.`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 12 - foot + 17 * at));
      },
      says: (state) => (state.stuck ? `Stopped after ${state.steps} moves.` : `${state.steps} moves so far.`),
    },
  },
  { title: 'Wells climbing to a top', steps: 30, rate: 3, charts: ['walking'] },
);
```

> **Further.** Write `restarts(n, seed)`, the best end of `n` climbs from `random_wells`, all with one `rng = random.Random(seed)`: made anew, it repeats its throws. Then write `found(n)`: of the seeds 0 to 99, the share, from 0 to 1, where `n` climbs find 19.

```python start again.py on
import random

BEST = 19


def random_wells(rng):
    return tuple((rng.randrange(SIZE), rng.randrange(SIZE)) for _ in range(3))


def restarts(n, seed):
    """The best of n climbs, each from wells thrown at random."""
    rng = random.Random(seed)
    return climb(random_wells(rng))


def found(n):
    """Of the seeds 0 to 99, the share where n climbs find the best."""
    return 0.0


for n in (1, 2, 4, 8):
    print('@line found-the-best', n, found(n))
```
```python tests
import random
check('one climb is the climb from the first throw', lambda: walking(restarts(1, 7)), walking(climb(random_wells(random.Random(7)))))
check('more climbs are never worse', lambda: all(walking(restarts(4, seed)) <= walking(restarts(1, seed)) for seed in range(20)))
check('eight climbs from seed 3', lambda: walking(restarts(8, 3)), 19)
check('one climb finds it about three times in four', lambda: 0.6 <= found(1) <= 0.9)
check('two find it more often', lambda: found(2) > found(1))
check('eight find it every time here', lambda: found(8), 1.0)
```
```done
One climb finds it three times in four, and eight climbs every time. If a climb misses a quarter of the time, all of eight miss about once in 65,000 tries.
```
```python answer
import random

from functools import cache

SIZE = 10
HOUSES = [(0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1), (1, 2), (0, 2),
          (8, 1), (9, 1), (9, 0), (8, 0),
          (4, 8), (5, 9), (3, 9), (4, 9), (5, 8)]
BEST = 19


@cache                  # each placement is worked out once, and remembered
def walking(wells):
    return sum(min(abs(x - a) + abs(y - b) for a, b in wells) for x, y in HOUSES)


def neighbours(wells):
    out = []
    for i, (x, y) in enumerate(wells):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if 0 <= x + dx < SIZE and 0 <= y + dy < SIZE:
                out.append(wells[:i] + ((x + dx, y + dy),) + wells[i + 1:])
    return out


def climb(wells, around=neighbours):
    while True:
        best = min(around(wells), key=walking)
        if walking(best) >= walking(wells):
            return wells
        wells = best


def random_wells(rng):
    return tuple((rng.randrange(SIZE), rng.randrange(SIZE)) for _ in range(3))


def restarts(n, seed):
    rng = random.Random(seed)
    return min((climb(random_wells(rng)) for _ in range(n)), key=walking)


def found(n):
    return sum(walking(restarts(n, seed)) == BEST for seed in range(100)) / 100
```

## How quickly restarts pay
If one climb misses a quarter of the time, and climbs miss by themselves, all of `n` miss a quarter to the power of `n`. The table holds what you counted beside that rule.

| Climbs | Found the best, of 100 seeds | One less a quarter to the power of n |
|---:|---:|---:|
| 1 | 0.75 | 0.750 |
| 2 | 0.91 | 0.938 |
| 3 | 0.95 | 0.984 |
| 4 | 0.99 | 0.996 |
| 8 | 1.00 | 1.000 |

The counts sit a little under the rule. A hundred seeds are few, so a count strays a little. Still, a handful of restarts is nearly sure.

# A walk on a ridge in fog
## Sometimes step down
With the wells, less was better. Here higher is better. A hill climber never takes a step down, so the first bump stops it. **Simulated annealing** sometimes does. Pick a neighbour at random. If it is higher, go. If it is lower by `worse`, go with the chance `exp(-worse / t)`. `exp(x)` is e to the power of `x`, where e is about 2.718; in Python, `math.exp(x)`.

The **temperature** `t` says how much it minds. Hot, a step down is nearly as good as a step up. Cold, it is nearly never taken. After each step `t` is multiplied by a **cooling** a little below 1, so the walk wanders at first and grows careful.

**In practice.** The name is from metal work: metal cooled slowly settles into a more even order, with fewer flaws, than metal cooled at once. The paper that named the method, in 1983, used it to lay out chips and to plan a salesman's round.

Run it: how a temperature of 20 falls over 5,000 steps at two coolings, and how likely a step 5 lower is on the way.

```python example cooling.py
import math

for cooling in (0.999, 0.99):
    t = 20.0
    for step in range(5001):
        if step % 50 == 0:
            print(f'@line temperature/{cooling}', step, t)
        if step in (0, 500, 2000, 5000):
            print(f'cooling {cooling}, step {step}: t = {t:.3f},',
                  f'a step 5 lower is taken {math.exp(-5 / t):.1%} of the time')
        t *= cooling
```

## A ridge in fog
A walker on a ridge in fog feels only the posts on either side. The ridge has 60 posts, and many small bumps before its top. A hill climber from post 0 stops on the first bump, at post 1.

The walk is given its start, a seed, a temperature, a cooling and a number of steps. Each step picks the left or the right post. Where there is none, stay or take the other. `accept` gives the chance of going there: go if `rng.random()`, between 0 and 1, is below it. Then `t` cools, step taken or not.

Play it first. The orange bar is the temperature. Hot, the dot crosses bumps both ways. Cool it faster, and it freezes sooner, wherever it is.

```sim
// Simulated annealing on a ridge with many small bumps: a walker steps left or right, always taking a step up and a step down only by chance.
// Watch the temperature fall: hot, the dot wanders over the bumps; cold, it only climbs, and stays on whichever hill it is on.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'temperature', kind: 'number', default: 20, range: [0, 40, 1], says: 'How hot the walk begins' },
          { name: 'cooling', kind: 'number', default: 0.999, range: [0.995, 0.9995, 0.0005], says: 'What the temperature is multiplied by after each step' },
        ],
        measures: [{ name: 'height' }, { name: 'temperature' }],
      },
      init(params, seed) {
        const height = Array.from({ length: 60 }, (_, x) => Math.round((30 * Math.exp(-(((x - 45) / 10) ** 2)) + 5 * Math.sin(x * 1.3) + 0.2 * x) * 10) / 10);
        return { height, x: 0, t: params.temperature, cooling: params.cooling, random: seed, walked: 0, trail: [] };
      },
      step(state) {
        // Each step of the player is 20 steps of the walk.
        let { x, t, random } = state;
        for (let n = 0; n < 20; n += 1) {
          const [side, after] = drawn(random);
          const [chance, next] = drawn(after);
          random = next;
          const y = x + (side < 0.5 ? -1 : 1);
          if (y >= 0 && y < 60) {
            const worse = state.height[x] - state.height[y];
            if (worse <= 0 || (t > 0 && chance < Math.exp(-worse / t))) x = y;
          }
          t *= state.cooling;
        }
        return { ...state, x, t, random, walked: state.walked + 20, trail: [...state.trail.slice(-39), x] };
      },
      measures: (state) => ({ height: state.height[state.x], temperature: state.t }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const top = Math.max(...state.height);
        const low = Math.min(...state.height);
        const across = (x) => 16 + (x * (view.width - 32)) / 59;
        const up = (h) => view.height - 40 - foot - ((h - low) * (view.height - 90 - foot)) / (top - low);
        c.strokeStyle = view.look.dim;
        c.lineWidth = 2;
        c.beginPath();
        state.height.forEach((h, x) => (x ? c.lineTo(across(x), up(h)) : c.moveTo(across(x), up(h))));
        c.stroke();
        c.fillStyle = view.look.faint;
        state.trail.forEach((x) => c.fillRect(across(x) - 2, up(state.height[x]) - 2, 4, 4));
        c.fillStyle = view.look.accent;
        c.beginPath();
        c.arc(across(state.x), up(state.height[state.x]), 7, 0, Math.PI * 2);
        c.fill();
        // The temperature as a bar along the top: full at 40 degrees.
        c.fillStyle = view.look.tints.orange;
        c.fillRect(16, 12, Math.min(1, state.t / 40) * (view.width - 32), 6);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = [`step ${state.walked}   temperature ${state.t.toFixed(2)}`, `post ${state.x}, height ${state.height[state.x]}`];
        (foot ? said : [said.join('   ')]).forEach((line, at) => c.fillText(line, 16, view.height - 12 - foot + 17 * at));
      },
      says: (state) => `At post ${state.x}, temperature ${state.t.toFixed(2)}.`,
    },
  },
  { title: 'Annealing on a ridge', steps: 250, rate: 15, charts: ['height', 'temperature'] },
);
```

> **Try it.** Write `accept(worse, t)`, and the loop of `anneal`. It gives back where the walk ends.

```python start ridge.py
import math
import random

POSTS = 60
HEIGHT = [round(30 * math.exp(-((x - 45) / 10) ** 2) + 5 * math.sin(x * 1.3) + 0.2 * x, 1)
          for x in range(POSTS)]
TOP = HEIGHT.index(max(HEIGHT))


def climb(x):
    while True:
        best = max((y for y in (x - 1, x + 1) if 0 <= y < POSTS), key=lambda y: HEIGHT[y])
        if HEIGHT[best] <= HEIGHT[x]:
            return x
        x = best


def accept(worse, t):
    """The chance of taking a step that is worse by this much: 1 where it is not worse."""
    return 0.0


def anneal(x, seed, t=20.0, cooling=0.999, steps=5000):
    """From post x: each step, a neighbour to the left or right drawn by rng, taken by accept."""
    rng = random.Random(seed)
    for _ in range(steps):
        pass
    return x


for x in range(POSTS):
    print('@line ridge', x, HEIGHT[x])
print('the top is post', TOP, 'at', HEIGHT[TOP])
print('a climb from 0 stops at post', climb(0))
print('ten walks end at', [anneal(0, seed) for seed in range(10)])
```
```python tests
check('a step up is always taken', lambda: accept(-3, 1), 1.0)
check('so is a step along the level', lambda: accept(0, 1), 1.0)
check('a step down by 2 at a temperature of 2', lambda: accept(2, 2), math.exp(-1))
check('and at a temperature of 1', lambda: accept(2, 1), math.exp(-2))
check('hot, it hardly minds', lambda: accept(1, 100) > 0.99)
check('cold, it nearly never goes down', lambda: accept(5, 0.5) < 0.001)
check('all but frozen, it never does', lambda: accept(5, 0.001) < 1e-9)
check('every walk stays on the ridge', lambda: all(0 <= anneal(0, seed) < POSTS for seed in range(30)))
_bump = lambda x: all(HEIGHT[y] <= HEIGHT[x] for y in (x - 1, x + 1) if 0 <= y < POSTS)
check('it cools at every step, so a long walk comes to rest on a bump', lambda: all(_bump(anneal(0, seed, 20.0, 0.99, 1000)) for seed in range(100)))
check('what comes back is where the walk ends, not the highest post it passed', lambda: sum(anneal(0, seed, 20.0, 1.0, 5000) == TOP for seed in range(40)) <= 15)
check('most walks from 0 end on the top', lambda: sum(anneal(0, seed) == TOP for seed in range(100)) >= 60)
check('the climb from 0 still stops at 1', lambda: climb(0), 1)
```
```done
Most walks end on the top at post 45, where the climb never left post 1. Going down at first is how it got past nine small bumps.
```
```python answer
import math
import random

POSTS = 60
HEIGHT = [round(30 * math.exp(-((x - 45) / 10) ** 2) + 5 * math.sin(x * 1.3) + 0.2 * x, 1)
          for x in range(POSTS)]
TOP = HEIGHT.index(max(HEIGHT))


def climb(x):
    while True:
        best = max((y for y in (x - 1, x + 1) if 0 <= y < POSTS), key=lambda y: HEIGHT[y])
        if HEIGHT[best] <= HEIGHT[x]:
            return x
        x = best


def accept(worse, t):
    if worse <= 0:
        return 1.0
    if t <= 0:
        return 0.0
    return math.exp(-worse / t)


def anneal(x, seed, t=20.0, cooling=0.999, steps=5000):
    rng = random.Random(seed)
    for _ in range(steps):
        y = x + rng.choice((-1, 1))
        if 0 <= y < POSTS and rng.random() < accept(HEIGHT[x] - HEIGHT[y], t):
            x = y
        t *= cooling
    return x
```
```python answer chance-as-the-words-give-it
import math
import random

POSTS = 60
HEIGHT = [round(30 * math.exp(-((x - 45) / 10) ** 2) + 5 * math.sin(x * 1.3) + 0.2 * x, 1)
          for x in range(POSTS)]
TOP = HEIGHT.index(max(HEIGHT))


def climb(x):
    while True:
        best = max((y for y in (x - 1, x + 1) if 0 <= y < POSTS), key=lambda y: HEIGHT[y])
        if HEIGHT[best] <= HEIGHT[x]:
            return x
        x = best


def accept(worse, t):
    return 1 if worse <= 0 else math.exp(-worse / t)


def anneal(x, seed, t=20.0, cooling=0.999, steps=5000):
    rng = random.Random(seed)
    for _ in range(steps):
        y = rng.choice([one for one in (x - 1, x + 1) if 0 <= one < POSTS])
        worse = HEIGHT[x] - HEIGHT[y]
        if worse <= 0 or rng.random() < accept(worse, t):
            x = y
        t *= cooling
    return x
```

## Cooled too fast
How fast it cools is the whole art. Multiply `t` by 0.9 at each step, and after 60 steps it is below a twentieth of a degree. Then nothing worse is ever taken again.

Decide first: with a cooling of 0.9, how many of 100 walks from post 0 end on the top? Write it in `GUESS`, as a share.

And the other way: what if it never cools, with a cooling of 1? The walk wanders over every bump, and the top is only one post of 60.

> **Then.** Write `wins(t, cooling, steps)`: the share of the seeds 0 to 99 whose walk from post 0 ends on the top.

```python start cool.py on
GUESS = None


def wins(t, cooling, steps):
    """Of the seeds 0 to 99, the share of walks from post 0 that end on the top."""
    return 0.0


for cooling in (0.9, 0.99, 0.995, 0.998, 0.999, 0.9995, 1.0):
    print('cooling', cooling, 'wins', wins(20, cooling, 5000))
```
```python tests
check('decided before it ran', lambda: GUESS is not None)
check('too fast', lambda: wins(20, 0.9, 5000), 0.0)
check('and the guess was right', lambda: GUESS == 0)
check('the cooling of the first program', lambda: wins(20, 0.999, 5000) >= 0.6)
check('never cooled, it ends anywhere', lambda: wins(20, 1.0, 5000) < 0.15)
check('it is a share', lambda: 0 <= wins(20, 0.995, 5000) <= 1)
check('30 steps are too few to reach the top', lambda: wins(20, 0.999, 30), 0.0)
check('begun cold, no walk gets past the first bump', lambda: wins(0.01, 0.998, 3000), 0.0)


def _begins():
    """The posts the walks begin from, noted by an anneal that stands in for the real one."""
    global anneal
    kept, noted = anneal, set()

    def noting(x, *rest, **more):
        noted.add(x)
        return x
    anneal = noting
    try:
        wins(20, 0.9, 1)
    finally:
        anneal = kept
    return noted <= {0}


check('every walk begins at post 0', _begins)
```
```done
Cooled fast, every walk stops on the first bump or the second: it is hill climbing again, with extra steps. Never cooled, it ends where it happens to be. The good schedules are in between.
```
```python answer
import math
import random

POSTS = 60
HEIGHT = [round(30 * math.exp(-((x - 45) / 10) ** 2) + 5 * math.sin(x * 1.3) + 0.2 * x, 1)
          for x in range(POSTS)]
TOP = HEIGHT.index(max(HEIGHT))
GUESS = 0


def accept(worse, t):
    if worse <= 0:
        return 1.0
    if t <= 0:
        return 0.0
    return math.exp(-worse / t)


def anneal(x, seed, t=20.0, cooling=0.999, steps=5000):
    rng = random.Random(seed)
    for _ in range(steps):
        y = x + rng.choice((-1, 1))
        if 0 <= y < POSTS and rng.random() < accept(HEIGHT[x] - HEIGHT[y], t):
            x = y
        t *= cooling
    return x


def wins(t, cooling, steps):
    return sum(anneal(0, seed, t, cooling, steps) == TOP for seed in range(100)) / 100
```

## A shorter walk
Now the walker has 1,500 steps, not 5,000. With the same cooling of 0.999 the walk is cut off while it is still warm, and few walks end on the top.

What matters is where the temperature **ends**: `t · cooling ** steps`. A shorter walk needs a faster cooling to end as cold. Too fast, and it freezes on a bump before it has crossed them.

> **Further.** Choose `T` and `COOLING` so that at least 35 of 100 walks of 1,500 steps end on the top.

```python start short.py on
T = 20
COOLING = 0.999

print('it ends at a temperature of', round(T * COOLING ** 1500, 3))
print('wins', wins(T, COOLING, 1500))
```
```python tests
check('a walk of 1,500 steps', lambda: wins(T, COOLING, 1500) >= 0.35)
check('it begins warm', lambda: T >= 1)
check('it cools', lambda: COOLING < 1)
```
```done
At 0.999 the short walk ended near 4 degrees, still warm enough to wander off the top. Near 0.998 it ends near 1, cold for bumps of this size. A schedule is chosen for the walk it is given, and checked by counting wins.
```
```python answer
import math
import random

POSTS = 60
HEIGHT = [round(30 * math.exp(-((x - 45) / 10) ** 2) + 5 * math.sin(x * 1.3) + 0.2 * x, 1)
          for x in range(POSTS)]
TOP = HEIGHT.index(max(HEIGHT))
T = 20
COOLING = 0.998


def accept(worse, t):
    if worse <= 0:
        return 1.0
    if t <= 0:
        return 0.0
    return math.exp(-worse / t)


def anneal(x, seed, t=20.0, cooling=0.999, steps=5000):
    rng = random.Random(seed)
    for _ in range(steps):
        y = x + rng.choice((-1, 1))
        if 0 <= y < POSTS and rng.random() < accept(HEIGHT[x] - HEIGHT[y], t):
            x = y
        t *= cooling
    return x


def wins(t, cooling, steps):
    return sum(anneal(0, seed, t, cooling, steps) == TOP for seed in range(100)) / 100
```

# A potter's week
## The best is at a corner
A potter makes bowls and vases. A bowl earns 3 coins, and a vase 5. This week there are 60 kg of clay, 60 hours of kiln and 25 jars of glaze.

| | clay | kiln | glaze |
|---|---|---|---|
| a bowl | 2 kg | 1 hour | 1 jar |
| a vase | 3 kg | 4 hours | 1 jar |

![The plans that keep all three limits: a shape with straight sides, its corners where two limit lines cross](figures/region.svg)

Each **limit** is a straight line, `a · bowls + b · vases ≤ c`. The plans that keep every limit fill a shape with straight sides. The earnings are straight too, so the best is at a **corner**, where two limits cross: **linear programming**.

**In practice.** Crews for flights, the blends of a refinery and the diet of a farm's animals are planned this way, with thousands of limits in place of three.

Run it: a smaller shape, `x ≤ 4`, `y ≤ 3` and `x + y ≤ 5`, earning `2x + 3y`. It tries a fine grid of plans, and the best is a corner.

```python example grid.py
best = None
for i in range(0, 41):
    for j in range(0, 31):
        x, y = i / 10, j / 10
        if x + y <= 5:
            if i % 5 == 0 and j % 5 == 0:
                print('@dot shape/allowed', x, y)
            earns = 2 * x + 3 * y
            if best is None or earns > best[0]:
                best = (earns, (x, y))
print('@dot shape/best', best[1][0], best[1][1])
print('the best plan on the grid:', best)
print('it is where x + y = 5 meets y = 3')
```

## Cross the lines
A grid is slow and coarse. Since the best is at a corner, try the corners alone: cross the lines two at a time, keep the crossings that break no limit, and take the best.

Two lines `a1·x + b1·y = c1` and `a2·x + b2·y = c2` cross where both hold. `b2` times the first, less `b1` times the second, loses `y`: `(a1·b2 - a2·b1)·x = c1·b2 - c2·b1`. Lose `x` likewise. Lines side by side never cross: there the number before `x` is 0.

`bowls ≥ 0` is a limit too, written `-1·bowls ≤ 0`; so for vases. Until `corners` finds a point, `best` breaks. `allowed` adds `1e-9`, since sums can miss by a last digit.

> **Try it.** Write `cross(one, other)`, the point where two limit lines meet or `None`, and `corners(limits)`, each corner once, to six decimals.

```python start potter.py
LIMITS = {'clay': (2, 3, 60), 'kiln': (1, 4, 60), 'glaze': (1, 1, 25),
          'bowls': (-1, 0, 0), 'vases': (0, -1, 0)}     # each a, b, c: a · bowls + b · vases <= c
PROFIT = (3, 5)


def cross(one, other):
    """Where the lines a · x + b · y = c of two limits meet, as (x, y), or None if they never do."""
    return None


def allowed(limits, point):
    x, y = point
    return all(a * x + b * y <= c + 1e-9 for a, b, c in limits.values())


def corners(limits):
    """Every point where two limit lines meet, and no limit is broken, each once."""
    return []


def best(limits, profit):
    """The best corner, as (what it earns, (x, y))."""
    return max((profit[0] * x + profit[1] * y, (x, y)) for x, y in corners(limits))


for x in range(0, 31):
    for y in range(0, 21):
        print(f'@dot plans/{"allowed" if allowed(LIMITS, (x, y)) else "not"}', x, y)
for x, y in corners(LIMITS):
    print('@dot plans/corner', x, y)
print(corners(LIMITS))
print('the best:', best(LIMITS, PROFIT))
```
```python tests
_round = lambda points: sorted((round(x, 6) + 0, round(y, 6) + 0) for x, y in points)
check('two lines that cross', lambda: tuple(round(v, 6) for v in cross((1, 1, 25), (1, -1, 5))), (15, 10))
check('the axes cross at 0', lambda: tuple(cross((-1, 0, 0), (0, -1, 0))), (0, 0))
check('lines side by side never meet', lambda: cross((1, 1, 25), (2, 2, 30)), None)
check('the four corners of a square', lambda: _round(corners({'x': (1, 0, 2), 'y': (0, 1, 2), 'a': (-1, 0, 0), 'b': (0, -1, 0)})), [(0, 0), (0, 2), (2, 0), (2, 2)])
check('three lines through one corner give it once', lambda: _round(corners({'x': (1, 0, 2), 'y': (0, 1, 2), 'd': (1, 1, 4), 'a': (-1, 0, 0), 'b': (0, -1, 0)})).count((2, 2)), 1)
check('the potter has five corners', lambda: _round(corners(LIMITS)), [(0, 0), (0, 15), (12, 12), (15, 10), (25, 0)])
check('a crossing outside the shape is no corner', lambda: (40 / 3, 35 / 3) not in corners(LIMITS))
check('the best week', lambda: (round(best(LIMITS, PROFIT)[0], 6), tuple(round(v, 6) for v in best(LIMITS, PROFIT)[1])), (96, (12, 12)))
```
```done
Twelve bowls and twelve vases, for 96 coins. Ten lines would give 45 crossings to try; with many unknowns there are far too many, and the simplex method walks from corner to better corner instead.
```
```python answer
LIMITS = {'clay': (2, 3, 60), 'kiln': (1, 4, 60), 'glaze': (1, 1, 25),
          'bowls': (-1, 0, 0), 'vases': (0, -1, 0)}
PROFIT = (3, 5)


def cross(one, other):
    a1, b1, c1 = one
    a2, b2, c2 = other
    d = a1 * b2 - a2 * b1
    if d == 0:
        return None
    return ((c1 * b2 - c2 * b1) / d, (a1 * c2 - a2 * c1) / d)


def allowed(limits, point):
    x, y = point
    return all(a * x + b * y <= c + 1e-9 for a, b, c in limits.values())


def corners(limits):
    rows = list(limits.values())
    found = set()
    for i in range(len(rows)):
        for j in range(i + 1, len(rows)):
            point = cross(rows[i], rows[j])
            if point is not None and allowed(limits, point):
                found.add((round(point[0], 9), round(point[1], 9)))
    return sorted(found)


def best(limits, profit):
    return max((profit[0] * x + profit[1] * y, (x, y)) for x, y in corners(limits))
```
```python answer corners-in-a-set
LIMITS = {'clay': (2, 3, 60), 'kiln': (1, 4, 60), 'glaze': (1, 1, 25),
          'bowls': (-1, 0, 0), 'vases': (0, -1, 0)}
PROFIT = (3, 5)


def cross(one, other):
    (a1, b1, c1), (a2, b2, c2) = one, other
    under = a1 * b2 - a2 * b1
    if under == 0:
        return None
    return ((c1 * b2 - c2 * b1) / under, (a1 * c2 - a2 * c1) / under)


def allowed(limits, point):
    x, y = point
    return all(a * x + b * y <= c + 1e-9 for a, b, c in limits.values())


def corners(limits):
    points = [cross(one, other) for one in limits.values() for other in limits.values()]
    return {point for point in points if point and allowed(limits, point)}


def best(limits, profit):
    return max((profit[0] * x + profit[1] * y, (x, y)) for x, y in corners(limits))
```

## What a little more is worth
At the best corner, two limits are met exactly: they **bind**. The rest have some to spare. A limit with some to spare is worth nothing more: another jar of glaze earns not a coin.

A binding limit is worth something. Give the potter one more kilogram of clay, and the corner moves a little, and earns a little more. That extra is called the **shadow price** of clay. It says what the potter should pay, at most, for one more kilogram.

![Each corner with what it earns: the best, 12 bowls and 12 vases for 96, is where clay and kiln both bind](figures/best.svg)

Decide first: which is worth more, an hour of kiln or a kilogram of clay?

> **Then.** Write `binding(limits, point)`, the sorted names of the limits met exactly there, and `worth(limits, profit, name)`: how much more the best earns with 1 more of that limit.

```python start worth.py on
def binding(limits, point):
    return []


def worth(limits, profit, name):
    return 0.0


at = best(LIMITS, PROFIT)[1]
print('binding at', at, binding(LIMITS, at))
for name in ('clay', 'kiln', 'glaze'):
    print('one more', name, 'is worth', round(worth(LIMITS, PROFIT, name), 3))
```
```python tests
check('clay and kiln bind', lambda: binding(LIMITS, (12, 12)), ['clay', 'kiln'])
check('at no bowls and no vases', lambda: binding(LIMITS, (0, 0)), ['bowls', 'vases'])
check('a kilogram of clay', lambda: round(worth(LIMITS, PROFIT, 'clay'), 6), 1.4)
check('an hour of kiln', lambda: round(worth(LIMITS, PROFIT, 'kiln'), 6), 0.2)
check('glaze to spare', lambda: round(worth(LIMITS, PROFIT, 'glaze'), 6), 0)
check('the limits are as they were', lambda: LIMITS['clay'], (2, 3, 60))
```
```done
Clay is worth 1.4 coins a kilogram to this potter, and the kiln only 0.2 an hour. If a kilogram costs less than 1.4, buy it.
```
```python answer
LIMITS = {'clay': (2, 3, 60), 'kiln': (1, 4, 60), 'glaze': (1, 1, 25),
          'bowls': (-1, 0, 0), 'vases': (0, -1, 0)}
PROFIT = (3, 5)


def cross(one, other):
    a1, b1, c1 = one
    a2, b2, c2 = other
    d = a1 * b2 - a2 * b1
    if d == 0:
        return None
    return ((c1 * b2 - c2 * b1) / d, (a1 * c2 - a2 * c1) / d)


def allowed(limits, point):
    x, y = point
    return all(a * x + b * y <= c + 1e-9 for a, b, c in limits.values())


def corners(limits):
    rows = list(limits.values())
    found = set()
    for i in range(len(rows)):
        for j in range(i + 1, len(rows)):
            point = cross(rows[i], rows[j])
            if point is not None and allowed(limits, point):
                found.add((round(point[0], 9), round(point[1], 9)))
    return sorted(found)


def best(limits, profit):
    return max((profit[0] * x + profit[1] * y, (x, y)) for x, y in corners(limits))


def binding(limits, point):
    x, y = point
    return sorted(name for name, (a, b, c) in limits.items() if abs(a * x + b * y - c) < 1e-9)


def worth(limits, profit, name):
    a, b, c = limits[name]
    more = {**limits, name: (a, b, c + 1)}
    return best(more, profit)[0] - best(limits, profit)[0]
```

## Whole pots only
With 61 kg of clay, the best corner is 12.8 bowls and 11.8 vases. Nobody sells 0.8 of a bowl.

The easy mend is to round each down: 12 and 11. Is that the best whole plan? Decide first, then try every whole plan there is: with no more than 30 bowls and 15 vases, that is a few hundred.

> **Then.** Write `best_whole(limits, profit)`: the best plan in whole pots, as (what it earns, (bowls, vases)), from every whole plan up to 30 bowls and 15 vases.

```python start whole.py on
def best_whole(limits, profit):
    return (0, (0, 0))


MORE = {**LIMITS, 'clay': (2, 3, 61)}
value, (x, y) = best(MORE, PROFIT)
print('the corner:', round(value, 2), (round(x, 2), round(y, 2)))
print('rounded down:', 3 * int(x) + 5 * int(y), (int(x), int(y)))
print('the best whole plan:', best_whole(MORE, PROFIT))
```
```python tests
MORE = {**LIMITS, 'clay': (2, 3, 61)}
check('with 61 kg', lambda: best_whole(MORE, PROFIT), (97, (14, 11)))
check('with 60 kg the corner is whole already', lambda: best_whole(LIMITS, PROFIT), (96, (12, 12)))
check('a plan that keeps every limit', lambda: allowed(MORE, best_whole(MORE, PROFIT)[1]))
check('whole pots, as whole numbers', lambda: all(isinstance(n, int) for n in best_whole(MORE, PROFIT)[1]))
check('the 30th bowl and the 15th vase are tried too', lambda: best_whole({'bowls': (1, 0, 30), 'vases': (0, 1, 15)}, (1, 1)), (45, (30, 15)))
check('and none past them, though these limits would allow 40 of each', lambda: best_whole({'bowls': (1, 0, 40), 'vases': (0, 1, 40)}, (1, 1)), (45, (30, 15)))
```
```done
Rounded down, 12 bowls and 11 vases earn 91. The best whole plan, 14 and 11, earns 97. In whole numbers the best need not be next to the corner, and in general it is much harder to find.
```
```python answer
LIMITS = {'clay': (2, 3, 60), 'kiln': (1, 4, 60), 'glaze': (1, 1, 25),
          'bowls': (-1, 0, 0), 'vases': (0, -1, 0)}
PROFIT = (3, 5)


def cross(one, other):
    a1, b1, c1 = one
    a2, b2, c2 = other
    d = a1 * b2 - a2 * b1
    if d == 0:
        return None
    return ((c1 * b2 - c2 * b1) / d, (a1 * c2 - a2 * c1) / d)


def allowed(limits, point):
    x, y = point
    return all(a * x + b * y <= c + 1e-9 for a, b, c in limits.values())


def corners(limits):
    rows = list(limits.values())
    found = set()
    for i in range(len(rows)):
        for j in range(i + 1, len(rows)):
            point = cross(rows[i], rows[j])
            if point is not None and allowed(limits, point):
                found.add((round(point[0], 9), round(point[1], 9)))
    return sorted(found)


def best(limits, profit):
    return max((profit[0] * x + profit[1] * y, (x, y)) for x, y in corners(limits))


def best_whole(limits, profit):
    plans = [(x, y) for x in range(31) for y in range(16) if allowed(limits, (x, y))]
    return max((profit[0] * x + profit[1] * y, (x, y)) for x, y in plans)
```

## No corner, or no end
Corners alone can mislead. Two shapes break the method.

- **Nothing is allowed.** An order for at least 30 bowls, with glaze for only 25 pots: no plan keeps both. There is no corner, and `best` breaks on an empty list.
- **There is no end.** Say clay and glaze are plenty, and bowls are fired outside, so the kiln is for vases alone. Then nothing limits bowls, and more always earns more. Yet the corners give a best, as if there were one.

One mend: put the shape in a box far larger than any plan. That is two more limits: at most `10⁶` bowls, at most `10⁶` vases. Then double the box. If the best grows with the box, there is no end.

> **Further.** Write `plan(limits, profit)`: `'nothing allowed'`, `'no end'`, or the best, as `best` gives it.

```python start plan.py on
BIG = 10 ** 6


def plan(limits, profit):
    return best(limits, profit)


ORDER = {**LIMITS, 'order': (-1, 0, -30)}
OPEN = {'kiln': (0, 4, 60), 'bowls': (-1, 0, 0), 'vases': (0, -1, 0)}
print(plan(LIMITS, PROFIT))
print(plan(ORDER, PROFIT))
print(plan(OPEN, PROFIT))
```
```python tests
ORDER = {**LIMITS, 'order': (-1, 0, -30)}
OPEN = {'kiln': (0, 4, 60), 'bowls': (-1, 0, 0), 'vases': (0, -1, 0)}
check('the potter, as before', lambda: (round(plan(LIMITS, PROFIT)[0], 6), tuple(round(v, 6) for v in plan(LIMITS, PROFIT)[1])), (96, (12, 12)))
check('an order nobody can meet', lambda: plan(ORDER, PROFIT), 'nothing allowed')
_earns = lambda found: found if isinstance(found, str) else round(found[0], 6)
check('bowls with no limit', lambda: plan(OPEN, PROFIT), 'no end')
check('vases with no limit', lambda: plan({'clay': (2, 0, 60), 'bowls': (-1, 0, 0), 'vases': (0, -1, 0)}, PROFIT), 'no end')
check('vases alone earn, and they are limited', lambda: _earns(plan(OPEN, (0, 5))), 75)
check('an open shape and a cost to make small', lambda: _earns(plan(OPEN, (-1, -2))), 0)
check('the limits are as they were', lambda: len(LIMITS), 5)
```
```done
No end and nothing allowed are answers too, and a planner that does not say them will give a wrong number with confidence. An open shape is fine where what is wanted cannot grow in it, as the cost made small shows.
```
```python answer
LIMITS = {'clay': (2, 3, 60), 'kiln': (1, 4, 60), 'glaze': (1, 1, 25),
          'bowls': (-1, 0, 0), 'vases': (0, -1, 0)}
PROFIT = (3, 5)
BIG = 10 ** 6


def cross(one, other):
    a1, b1, c1 = one
    a2, b2, c2 = other
    d = a1 * b2 - a2 * b1
    if d == 0:
        return None
    return ((c1 * b2 - c2 * b1) / d, (a1 * c2 - a2 * c1) / d)


def allowed(limits, point):
    x, y = point
    return all(a * x + b * y <= c + 1e-9 for a, b, c in limits.values())


def corners(limits):
    rows = list(limits.values())
    found = set()
    for i in range(len(rows)):
        for j in range(i + 1, len(rows)):
            point = cross(rows[i], rows[j])
            if point is not None and allowed(limits, point):
                found.add((round(point[0], 9), round(point[1], 9)))
    return sorted(found)


def best(limits, profit):
    return max((profit[0] * x + profit[1] * y, (x, y)) for x, y in corners(limits))


def boxed(limits, side):
    return {**limits, 'box x': (1, 0, side), 'box y': (0, 1, side)}


def plan(limits, profit):
    if not corners(boxed(limits, BIG)):
        return 'nothing allowed'
    found = best(boxed(limits, BIG), profit)
    if best(boxed(limits, 2 * BIG), profit)[0] > found[0] + 1e-6:
        return 'no end'
    return found
```

# Twelve exams in three days
## Fill in, and go back
A **constraint satisfaction** problem has **variables**, each with a **domain** of values it may take, and **constraints**, which say which values may go together.

**Backtracking** fills in one variable at a time, with the first value that fits. When one has no value left, it goes back to the one before, and tries its next value.

**In practice.** Timetables, rosters and puzzles such as sudoku can be solved like this, with the tricks of the next steps. Programs that do it are called constraint solvers.

Run it: four houses in a row are painted red or blue, no two neighbours alike, and the last one red. Watch it go back, all the way to the first house.

The function `paint` **calls itself**: with one more house painted, it asks for the rest. What comes back is the whole row, or `None` where the rest cannot be painted, and then it tries its own next colour.

```diagram
title: The search for four houses: down the first way, nothing fits the last house, so it goes back all the way to a and tries blue
start(Start) --> a1[a red]:::0
a1 --> b1[b blue]:::5
b1 --> c1[c red]:::0
c1 -- red is the neighbour's, blue is not allowed --> d1[d: nothing fits]:::7
start -- back to a --> a2[a blue]:::5
a2 --> b2[b red]:::0
b2 --> c2[c blue]:::5
c2 --> d2(d red: done):::3
```

```python example paint.py
HOUSES = ['a', 'b', 'c', 'd']
COLOURS = ['red', 'blue']


def paint(given):
    if len(given) == len(HOUSES):
        return given
    house = HOUSES[len(given)]
    for colour in COLOURS:
        print('  ' * len(given) + f'{house} {colour}?')
        if given and given[-1] == colour:
            continue
        if house == 'd' and colour != 'red':
            continue
        done = paint(given + [colour])
        if done:
            return done
    print('  ' * len(given) + f'nothing fits {house}: back')
    return None


print(paint([]))
```

## Twelve exams
A school has twelve exams and three days, `SLOTS`. Two exams clash where a pupil sits both: they cannot be on one day.

![The twelve exams, a line between each two that clash; history and music clash with seven others each](figures/clashes.svg)

The exams are the variables, the days their domain, and each clash a constraint. Every day the search checks for an exam is one **try**: the count says how much work it did.

The program calls a day a slot. `given` holds the exams set so far, each with its day: `{'art': 'mon', 'drama': 'tue'}`. `pick` and `order` are functions that choose the next exam and the order of its days. Hand both on when `backtrack` calls itself: the next steps put others in their place.

> **Try it.** Write `fits`, and finish the loop of `backtrack`. How many tries does it take?

```python start exams.py
EXAMS = ['art', 'biology', 'chemistry', 'drama', 'economics', 'french',
         'german', 'history', 'italian', 'japanese', 'latin', 'music']
SLOTS = ['mon', 'tue', 'wed']
CLASHES = [('art', 'german'), ('art', 'history'), ('art', 'italian'), ('biology', 'history'),
           ('biology', 'japanese'), ('biology', 'music'), ('chemistry', 'drama'),
           ('chemistry', 'history'), ('chemistry', 'music'), ('drama', 'music'),
           ('economics', 'japanese'), ('economics', 'latin'), ('french', 'history'),
           ('french', 'japanese'), ('french', 'music'), ('german', 'history'),
           ('german', 'music'), ('history', 'latin'), ('history', 'music'),
           ('italian', 'japanese'), ('italian', 'music'), ('japanese', 'latin')]
NEAR = {one: set() for one in EXAMS}
for a, b in CLASHES:
    NEAR[a].add(b)
    NEAR[b].add(a)
TRIES = [0]


def fits(exam, slot, given):
    """Whether no exam that clashes with this one has that slot already."""
    return True


def first_free(given):
    return next(one for one in EXAMS if one not in given)


def in_order(exam, given):
    return SLOTS


def backtrack(given, pick=first_free, order=in_order):
    """Fill in the rest of given, an exam at a time, or give back None if it cannot be done."""
    if len(given) == len(EXAMS):
        return given
    exam = pick(given)
    for slot in order(exam, given):
        TRIES[0] += 1
        # if it fits: set it, go on with the rest, and take it back if the rest cannot be done
    return None


def search(pick=first_free, order=in_order):
    TRIES[0] = 0
    return backtrack({}, pick, order), TRIES[0]


found, tries = search()
for slot in SLOTS:
    print(slot, [exam for exam in EXAMS if found and found[exam] == slot])
print('tries:', tries)
```
```python tests
_valid = lambda found: found is not None and set(found) == set(EXAMS) and all(found[a] != found[b] for a, b in CLASHES)
check('a slot nobody near has', lambda: fits('art', 'mon', {'history': 'tue', 'economics': 'mon'}))
check('a slot a clash has', lambda: fits('art', 'mon', {'history': 'mon'}), False)
check('nothing set yet', lambda: fits('music', 'wed', {}))
check('a timetable with no clash', lambda: _valid(search()[0]))
check('tries, an exam at a time in their order', lambda: search()[1], 1884)
check('a timetable that cannot be finished', lambda: backtrack({'history': 'mon', 'music': 'tue', 'art': 'wed'}), None)
_asked = {'pick': 0, 'order': 0}


def _pick(given):
    _asked['pick'] += 1
    return first_free(given)


def _order(exam, given):
    _asked['order'] += 1
    return SLOTS


check('the pick and the order it was given are used all the way down', lambda: (search(_pick, _order), min(_asked.values()) > 1)[1])
```
```done
1,884 tries to fill in twelve exams. Most of them were spent on early days that could never work, found out only many exams later.
```
```python answer
EXAMS = ['art', 'biology', 'chemistry', 'drama', 'economics', 'french',
         'german', 'history', 'italian', 'japanese', 'latin', 'music']
SLOTS = ['mon', 'tue', 'wed']
CLASHES = [('art', 'german'), ('art', 'history'), ('art', 'italian'), ('biology', 'history'),
           ('biology', 'japanese'), ('biology', 'music'), ('chemistry', 'drama'),
           ('chemistry', 'history'), ('chemistry', 'music'), ('drama', 'music'),
           ('economics', 'japanese'), ('economics', 'latin'), ('french', 'history'),
           ('french', 'japanese'), ('french', 'music'), ('german', 'history'),
           ('german', 'music'), ('history', 'latin'), ('history', 'music'),
           ('italian', 'japanese'), ('italian', 'music'), ('japanese', 'latin')]
NEAR = {one: set() for one in EXAMS}
for a, b in CLASHES:
    NEAR[a].add(b)
    NEAR[b].add(a)
TRIES = [0]


def fits(exam, slot, given):
    return all(given.get(other) != slot for other in NEAR[exam])


def first_free(given):
    return next(one for one in EXAMS if one not in given)


def in_order(exam, given):
    return SLOTS


def backtrack(given, pick=first_free, order=in_order):
    if len(given) == len(EXAMS):
        return given
    exam = pick(given)
    for slot in order(exam, given):
        TRIES[0] += 1
        if fits(exam, slot, given):
            given[exam] = slot
            if backtrack(given, pick, order):
                return given
            del given[exam]
    return None


def search(pick=first_free, order=in_order):
    TRIES[0] = 0
    return backtrack({}, pick, order), TRIES[0]
```

## The hardest exam first
History and music clash with seven others each, and they come late in the list. By the time the search reaches them, it has made choices that leave them no day, and it has to undo many of them.

So pick the exam with the **fewest days left** first. A choice that will be forced anyway is best made early. Where two have as few, take the one that clashes with most of those not yet set: it constrains most.

> **Then.** Write `fewest_left(given)`. Count the tries again.

```python start fewest.py on
def left(exam, given):
    """The slots still open to exam."""
    return [slot for slot in SLOTS if fits(exam, slot, given)]


def fewest_left(given):
    """The exam not yet set with the fewest slots left; ties to the one that clashes with most
    of those not yet set; then the first in EXAMS."""
    return first_free(given)


print('in their order:', search()[1], 'tries')
print('fewest left first:', search(fewest_left)[1], 'tries')
```
```python tests
_valid = lambda found: found is not None and set(found) == set(EXAMS) and all(found[a] != found[b] for a, b in CLASHES)
check('nothing set: the busiest first', lambda: fewest_left({}), 'history')
check('then the one with fewest left', lambda: fewest_left({'history': 'mon'}), 'music')
check('a tie goes to most clashes left', lambda: fewest_left({'art': 'mon', 'biology': 'mon'}), 'music')
check('a tie of both goes to the first', lambda: fewest_left({'history': 'mon', 'music': 'tue'}), 'biology')
check('still a timetable', lambda: _valid(search(fewest_left)[0]))
check('far fewer tries', lambda: search(fewest_left)[1], 27)
```
```done
From 1,884 tries to 27. The order of the variables is most of the cost, and nothing about the problem changed.
```
```python answer
EXAMS = ['art', 'biology', 'chemistry', 'drama', 'economics', 'french',
         'german', 'history', 'italian', 'japanese', 'latin', 'music']
SLOTS = ['mon', 'tue', 'wed']
CLASHES = [('art', 'german'), ('art', 'history'), ('art', 'italian'), ('biology', 'history'),
           ('biology', 'japanese'), ('biology', 'music'), ('chemistry', 'drama'),
           ('chemistry', 'history'), ('chemistry', 'music'), ('drama', 'music'),
           ('economics', 'japanese'), ('economics', 'latin'), ('french', 'history'),
           ('french', 'japanese'), ('french', 'music'), ('german', 'history'),
           ('german', 'music'), ('history', 'latin'), ('history', 'music'),
           ('italian', 'japanese'), ('italian', 'music'), ('japanese', 'latin')]
NEAR = {one: set() for one in EXAMS}
for a, b in CLASHES:
    NEAR[a].add(b)
    NEAR[b].add(a)
TRIES = [0]


def fits(exam, slot, given):
    return all(given.get(other) != slot for other in NEAR[exam])


def first_free(given):
    return next(one for one in EXAMS if one not in given)


def in_order(exam, given):
    return SLOTS


def backtrack(given, pick=first_free, order=in_order):
    if len(given) == len(EXAMS):
        return given
    exam = pick(given)
    for slot in order(exam, given):
        TRIES[0] += 1
        if fits(exam, slot, given):
            given[exam] = slot
            if backtrack(given, pick, order):
                return given
            del given[exam]
    return None


def search(pick=first_free, order=in_order):
    TRIES[0] = 0
    return backtrack({}, pick, order), TRIES[0]



def left(exam, given):
    return [slot for slot in SLOTS if fits(exam, slot, given)]


def fewest_left(given):
    free = [one for one in EXAMS if one not in given]
    return min(free, key=lambda one: (len(left(one, given)),
                                      -sum(other not in given for other in NEAR[one]),
                                      EXAMS.index(one)))
```

## Leave the others room
Once the exam is chosen, which day first? Take the day that takes **fewest open days** from the exams near it, those not yet set. For each day, count how many of them could still have it: the lowest count goes first. It leaves them the most room, so what follows is likelier to fit.

This is the other way round from choosing the exam. The exam should be the one most likely to fail, so that a failure is found soon. The day should be the one least likely to cause one.

Decide first: will the roomiest day save as much as the hardest exam did?

> **Then.** Write `roomiest(exam, given)`: all three days in that order, also a day that no longer fits the exam itself. `backtrack` tries that one and passes it by, and it counts as a try.

```python start roomy.py on
def roomiest(exam, given):
    """The slots of exam, the one that takes fewest open slots from exams near it first;
    ties in the order of SLOTS."""
    return SLOTS


print('in their order:', search()[1], 'tries')
print('fewest left first:', search(fewest_left)[1], 'tries')
print('and the roomiest slot:', search(fewest_left, roomiest)[1], 'tries')
print('the roomiest slot alone:', search(first_free, roomiest)[1], 'tries')
```
```python tests
_valid = lambda found: found is not None and set(found) == set(EXAMS) and all(found[a] != found[b] for a, b in CLASHES)
check('all three days come back, also one that no longer fits', lambda: len(roomiest('art', {'history': 'mon'})), 3)
check('nothing near is set', lambda: roomiest('art', {}), ['mon', 'tue', 'wed'])
check('a day the others cannot have takes nothing', lambda: roomiest('art', {'music': 'tue'}), ['tue', 'mon', 'wed'])
check('and another', lambda: roomiest('art', {'music': 'wed'}), ['wed', 'mon', 'tue'])
check('only open days are counted', lambda: roomiest('art', {'biology': 'mon', 'chemistry': 'mon'}), ['mon', 'tue', 'wed'])
check('still a timetable', lambda: _valid(search(fewest_left, roomiest)[0]))
check('both together', lambda: search(fewest_left, roomiest)[1], 24)
check('the roomiest slot alone', lambda: search(first_free, roomiest)[1], 1472)
```
```done
24 with both, and 1,472 with the roomiest day alone. Choosing the day helps a little; choosing the exam does most of the work.
```
```python answer
EXAMS = ['art', 'biology', 'chemistry', 'drama', 'economics', 'french',
         'german', 'history', 'italian', 'japanese', 'latin', 'music']
SLOTS = ['mon', 'tue', 'wed']
CLASHES = [('art', 'german'), ('art', 'history'), ('art', 'italian'), ('biology', 'history'),
           ('biology', 'japanese'), ('biology', 'music'), ('chemistry', 'drama'),
           ('chemistry', 'history'), ('chemistry', 'music'), ('drama', 'music'),
           ('economics', 'japanese'), ('economics', 'latin'), ('french', 'history'),
           ('french', 'japanese'), ('french', 'music'), ('german', 'history'),
           ('german', 'music'), ('history', 'latin'), ('history', 'music'),
           ('italian', 'japanese'), ('italian', 'music'), ('japanese', 'latin')]
NEAR = {one: set() for one in EXAMS}
for a, b in CLASHES:
    NEAR[a].add(b)
    NEAR[b].add(a)
TRIES = [0]


def fits(exam, slot, given):
    return all(given.get(other) != slot for other in NEAR[exam])


def first_free(given):
    return next(one for one in EXAMS if one not in given)


def in_order(exam, given):
    return SLOTS


def backtrack(given, pick=first_free, order=in_order):
    if len(given) == len(EXAMS):
        return given
    exam = pick(given)
    for slot in order(exam, given):
        TRIES[0] += 1
        if fits(exam, slot, given):
            given[exam] = slot
            if backtrack(given, pick, order):
                return given
            del given[exam]
    return None


def search(pick=first_free, order=in_order):
    TRIES[0] = 0
    return backtrack({}, pick, order), TRIES[0]



def left(exam, given):
    return [slot for slot in SLOTS if fits(exam, slot, given)]


def fewest_left(given):
    free = [one for one in EXAMS if one not in given]
    return min(free, key=lambda one: (len(left(one, given)),
                                      -sum(other not in given for other in NEAR[one]),
                                      EXAMS.index(one)))


def roomiest(exam, given):
    def taken(slot):
        return sum(slot in left(other, given) for other in NEAR[exam] if other not in given)
    return sorted(SLOTS, key=lambda slot: (taken(slot), SLOTS.index(slot)))
```

## The clash that breaks it
A new pupil wants two exams that do not clash yet. For some pairs that is fine. For others, one more clash leaves no timetable at all.

To say "no timetable" the search has to try everything that is left, so a problem with no answer is the dearest kind. With art and music clashing, the plain order takes 9,534 tries to say so, and the two tricks take 48. That is cheap enough to ask of every pair.

What the orders cost, as you counted them:

| Order | Tries |
|---|---:|
| In the order of the list | 1884 |
| The roomiest day alone | 1472 |
| The fewest days left first | 27 |
| Both | 24 |

> **Further.** Write `impossible(a, b)` with the two tricks, and `breakers()`, a list of pairs such as `('art', 'music')`. Which new pairs should the school refuse?

```python start breaks.py on
def impossible(a, b):
    """Whether a clash between a and b would leave no timetable. NEAR is as it was after."""
    return False


def breakers():
    """Each pair, in the order of EXAMS, that does not clash yet and whose clash leaves none."""
    return []


print(breakers())
```
```python tests
_before = {one: set(near) for one, near in NEAR.items()}
check('art and music', lambda: impossible('art', 'music'))
check('art and biology are fine', lambda: impossible('art', 'biology'), False)
check('drama and history', lambda: impossible('drama', 'history'))
check('NEAR is as it was', lambda: NEAR == _before)
check('every pair that breaks it', lambda: [tuple(pair) for pair in breakers()], [('art', 'music'), ('biology', 'chemistry'), ('biology', 'french'), ('biology', 'german'), ('chemistry', 'french'), ('chemistry', 'german'), ('drama', 'history'), ('french', 'german')])
check('and after all that, NEAR is as it was', lambda: NEAR == _before)
```
```done
Eight pairs the school cannot take, found in a blink. A solver used as a tool asks a question a person could not answer by looking.
```
```python answer
EXAMS = ['art', 'biology', 'chemistry', 'drama', 'economics', 'french',
         'german', 'history', 'italian', 'japanese', 'latin', 'music']
SLOTS = ['mon', 'tue', 'wed']
CLASHES = [('art', 'german'), ('art', 'history'), ('art', 'italian'), ('biology', 'history'),
           ('biology', 'japanese'), ('biology', 'music'), ('chemistry', 'drama'),
           ('chemistry', 'history'), ('chemistry', 'music'), ('drama', 'music'),
           ('economics', 'japanese'), ('economics', 'latin'), ('french', 'history'),
           ('french', 'japanese'), ('french', 'music'), ('german', 'history'),
           ('german', 'music'), ('history', 'latin'), ('history', 'music'),
           ('italian', 'japanese'), ('italian', 'music'), ('japanese', 'latin')]
NEAR = {one: set() for one in EXAMS}
for a, b in CLASHES:
    NEAR[a].add(b)
    NEAR[b].add(a)
TRIES = [0]


def fits(exam, slot, given):
    return all(given.get(other) != slot for other in NEAR[exam])


def first_free(given):
    return next(one for one in EXAMS if one not in given)


def in_order(exam, given):
    return SLOTS


def backtrack(given, pick=first_free, order=in_order):
    if len(given) == len(EXAMS):
        return given
    exam = pick(given)
    for slot in order(exam, given):
        TRIES[0] += 1
        if fits(exam, slot, given):
            given[exam] = slot
            if backtrack(given, pick, order):
                return given
            del given[exam]
    return None


def search(pick=first_free, order=in_order):
    TRIES[0] = 0
    return backtrack({}, pick, order), TRIES[0]



def left(exam, given):
    return [slot for slot in SLOTS if fits(exam, slot, given)]


def fewest_left(given):
    free = [one for one in EXAMS if one not in given]
    return min(free, key=lambda one: (len(left(one, given)),
                                      -sum(other not in given for other in NEAR[one]),
                                      EXAMS.index(one)))


def roomiest(exam, given):
    def taken(slot):
        return sum(slot in left(other, given) for other in NEAR[exam] if other not in given)
    return sorted(SLOTS, key=lambda slot: (taken(slot), SLOTS.index(slot)))


def impossible(a, b):
    NEAR[a].add(b)
    NEAR[b].add(a)
    found, _ = search(fewest_left, roomiest)
    NEAR[a].discard(b)
    NEAR[b].discard(a)
    return found is None


def breakers():
    pairs = [(a, b) for i, a in enumerate(EXAMS) for b in EXAMS[i + 1:] if b not in NEAR[a]]
    return [pair for pair in pairs if impossible(*pair)]
```
```python answer pairs-as-lists
EXAMS = ['art', 'biology', 'chemistry', 'drama', 'economics', 'french',
         'german', 'history', 'italian', 'japanese', 'latin', 'music']
SLOTS = ['mon', 'tue', 'wed']
CLASHES = [('art', 'german'), ('art', 'history'), ('art', 'italian'), ('biology', 'history'),
           ('biology', 'japanese'), ('biology', 'music'), ('chemistry', 'drama'),
           ('chemistry', 'history'), ('chemistry', 'music'), ('drama', 'music'),
           ('economics', 'japanese'), ('economics', 'latin'), ('french', 'history'),
           ('french', 'japanese'), ('french', 'music'), ('german', 'history'),
           ('german', 'music'), ('history', 'latin'), ('history', 'music'),
           ('italian', 'japanese'), ('italian', 'music'), ('japanese', 'latin')]
NEAR = {one: set() for one in EXAMS}
for a, b in CLASHES:
    NEAR[a].add(b)
    NEAR[b].add(a)
TRIES = [0]


def fits(exam, slot, given):
    return all(given.get(other) != slot for other in NEAR[exam])


def first_free(given):
    return next(one for one in EXAMS if one not in given)


def in_order(exam, given):
    return SLOTS


def backtrack(given, pick=first_free, order=in_order):
    if len(given) == len(EXAMS):
        return given
    exam = pick(given)
    for slot in order(exam, given):
        TRIES[0] += 1
        if fits(exam, slot, given):
            done = backtrack({**given, exam: slot}, pick, order)
            if done:
                return done
    return None


def search(pick=first_free, order=in_order):
    TRIES[0] = 0
    return backtrack({}, pick, order), TRIES[0]


def left(exam, given):
    return [slot for slot in SLOTS if fits(exam, slot, given)]


def fewest_left(given):
    def rank(exam):
        return (len(left(exam, given)), -sum(other not in given for other in NEAR[exam]))
    return min((exam for exam in EXAMS if exam not in given), key=rank)


def roomiest(exam, given):
    def takes(slot):
        return sum(slot in left(other, given) for other in NEAR[exam] if other not in given)
    return sorted(SLOTS, key=takes)


def impossible(a, b):
    NEAR[a].add(b)
    NEAR[b].add(a)
    found, tries = search(fewest_left, roomiest)
    NEAR[a].remove(b)
    NEAR[b].remove(a)
    return found is None


def breakers():
    out = []
    for i in range(len(EXAMS)):
        for j in range(i + 1, len(EXAMS)):
            if EXAMS[j] not in NEAR[EXAMS[i]] and impossible(EXAMS[i], EXAMS[j]):
                out.append([EXAMS[i], EXAMS[j]])
    return out
```

# A dinner in four hours
## Prune before you search
Before any search, some values can be ruled out. Say `x` and `y` are each a number from 1 to 6, and `x + y` must be 10. Then `x = 2` can never be used: no value of `y` goes with it.

A value with no **partner** across a constraint is dead. To **revise** `x` by `y` is to take every dead value from `x`. An **arc** is a constraint read one way: `x` by `y` is one arc, and `y` by `x` is another. **Arc consistency** is reached when no revise takes anything any more.

**In practice.** Pruning of this kind is called constraint propagation. Somebody solving a sudoku does it by hand: to strike from a square every digit already in its row, its column and its box is a revise.

Run it: each value of `x`, and its partners in `y`.

```python example partners.py
X = [1, 2, 3, 4, 5, 6]
Y = [1, 2, 3, 4, 5, 6]

for a in X:
    partners = [b for b in Y if a + b == 10]
    print('x =', a, 'goes with', partners, '' if partners else '  dead')
```

## A dinner in four hours
A cook has four hours, and five things to do: knead the dough, bake the bread, roast, make the sauce, and serve. Some must come before others, and the sauce is made the hour before serving. Each constraint is a pair of tasks and a rule for their two hours.

```diagram
across
title: The dinner's order: each arrow points from a task to one that has to come after it
knead[Knead]:::0 -- before --> bake[Bake]:::1
bake -- before --> roast[Roast]:::2
roast -- before --> serve(Serve):::3
sauce[Sauce]:::4 -- the hour before --> serve
```

The bread bakes after the kneading, so it cannot bake at hour 1: no hour of kneading goes with that.

> **Try it.** Write `revise(domains, x, y, constraints)`.

```python start dinner.py
TASKS = ['knead', 'bake', 'roast', 'sauce', 'serve']
HOURS = [1, 2, 3, 4]
DINNER = {
    ('knead', 'bake'): lambda a, b: a < b,      # the dough is kneaded before the bread bakes
    ('bake', 'roast'): lambda a, b: a < b,      # the oven bakes the bread before the roast
    ('roast', 'serve'): lambda a, b: a < b,
    ('sauce', 'serve'): lambda a, b: a == b - 1,   # the sauce is made the hour before serving
}


def allows(constraints, x, y, a, b):
    """Whether x = a and y = b may go together, the constraint read either way round."""
    if (x, y) in constraints:
        return constraints[(x, y)](a, b)
    return constraints[(y, x)](b, a)


def revise(domains, x, y, constraints):
    """Take from x's hours each one no hour of y goes with. Say whether any was taken."""
    return False


domains = {task: list(HOURS) for task in TASKS}
print(revise(domains, 'bake', 'knead', DINNER), domains)
print(revise(domains, 'bake', 'knead', DINNER), domains)
```
```python tests
_d = lambda: {task: list(HOURS) for task in TASKS}
_after = lambda x, y: (lambda d: (revise(d, x, y, DINNER), d)[1])(_d())
check('bread bakes after kneading, so not at 1', lambda: _after('bake', 'knead')['bake'], [2, 3, 4])
check('kneading is before baking, so not at 4', lambda: _after('knead', 'bake')['knead'], [1, 2, 3])
check('the sauce, an hour before serving', lambda: _after('sauce', 'serve')['sauce'], [1, 2, 3])
check('only x changes', lambda: _after('bake', 'knead')['knead'], [1, 2, 3, 4])
check('it says it took some', lambda: revise(_d(), 'bake', 'knead', DINNER), True)
check('and says so when it took none', lambda: (lambda d: (revise(d, 'bake', 'knead', DINNER), revise(d, 'bake', 'knead', DINNER))[1])(_d()), False)
check('nothing goes with an empty y', lambda: (lambda d: (d.update(knead=[]), revise(d, 'bake', 'knead', DINNER), d['bake'])[2])(_d()), [])
```
```done
The first revise takes hour 1 from the bread, and the second takes nothing: there is nothing more to take for that arc.
```
```python answer
TASKS = ['knead', 'bake', 'roast', 'sauce', 'serve']
HOURS = [1, 2, 3, 4]
DINNER = {
    ('knead', 'bake'): lambda a, b: a < b,      # the dough is kneaded before the bread bakes
    ('bake', 'roast'): lambda a, b: a < b,      # the oven bakes the bread before the roast
    ('roast', 'serve'): lambda a, b: a < b,
    ('sauce', 'serve'): lambda a, b: a == b - 1,   # the sauce is made the hour before serving
}


def allows(constraints, x, y, a, b):
    """Whether x = a and y = b may go together, the constraint read either way round."""
    if (x, y) in constraints:
        return constraints[(x, y)](a, b)
    return constraints[(y, x)](b, a)


def revise(domains, x, y, constraints):
    kept = [a for a in domains[x] if any(allows(constraints, x, y, a, b) for b in domains[y])]
    changed = len(kept) < len(domains[x])
    domains[x] = kept
    return changed
```

## Three revises, by hand
The program will do three revises, one after the other: the bread by the kneading, the roast by the bread, and the kneading by the bread. Each one sees what the one before it left.

Work it out on paper first. What is left of each task's hours? Put that in `BY_HAND`, and only then run it.

Look at the roast in particular. Its revise comes after the bread's, so it is revised by hours the bread still has, and not by all four.

> **Then.** Fill in `BY_HAND` with what is left after the three revises.

```python start byhand.py on
BY_HAND = {
    'knead': [1, 2, 3, 4],
    'bake': [1, 2, 3, 4],
    'roast': [1, 2, 3, 4],
    'sauce': [1, 2, 3, 4],
    'serve': [1, 2, 3, 4],
}

domains = {task: list(HOURS) for task in TASKS}
revise(domains, 'bake', 'knead', DINNER)
revise(domains, 'roast', 'bake', DINNER)
revise(domains, 'knead', 'bake', DINNER)
print('by hand:', BY_HAND)
print('by run: ', domains)
```
```python tests
_d = {task: list(HOURS) for task in TASKS}
revise(_d, 'bake', 'knead', DINNER)
revise(_d, 'roast', 'bake', DINNER)
revise(_d, 'knead', 'bake', DINNER)
check('the bread', lambda: BY_HAND['bake'], _d['bake'])
check('the roast', lambda: BY_HAND['roast'], _d['roast'])
check('the kneading', lambda: BY_HAND['knead'], _d['knead'])
check('what was not revised', lambda: (BY_HAND['sauce'], BY_HAND['serve']), (_d['sauce'], _d['serve']))
```
```done
The roast lost two hours, because the bread had already lost one. Serving at hour 1 is still allowed: nothing has revised it yet. One pass is not enough.
```
```python answer
TASKS = ['knead', 'bake', 'roast', 'sauce', 'serve']
HOURS = [1, 2, 3, 4]
DINNER = {
    ('knead', 'bake'): lambda a, b: a < b,      # the dough is kneaded before the bread bakes
    ('bake', 'roast'): lambda a, b: a < b,      # the oven bakes the bread before the roast
    ('roast', 'serve'): lambda a, b: a < b,
    ('sauce', 'serve'): lambda a, b: a == b - 1,   # the sauce is made the hour before serving
}


def allows(constraints, x, y, a, b):
    """Whether x = a and y = b may go together, the constraint read either way round."""
    if (x, y) in constraints:
        return constraints[(x, y)](a, b)
    return constraints[(y, x)](b, a)


def revise(domains, x, y, constraints):
    kept = [a for a in domains[x] if any(allows(constraints, x, y, a, b) for b in domains[y])]
    changed = len(kept) < len(domains[x])
    domains[x] = kept
    return changed


BY_HAND = {
    'knead': [1, 2, 3],
    'bake': [2, 3, 4],
    'roast': [3, 4],
    'sauce': [1, 2, 3, 4],
    'serve': [1, 2, 3, 4],
}
```

## Until nothing changes
**AC-3** keeps a queue of arcs, all of them at first. It takes one, revises, and if the task lost a value, every arc that revises **by** that task goes back on the queue: what they were checked against has shrunk. When the queue is empty, every arc holds.

If a task is left with no value, there is no plan at all, and it can stop.

Decide first: with only four hours for five tasks in a chain of four, how many plans are there?

> **Then.** Finish `ac3(domains, constraints)`. It changes `domains` where it is, and says whether a plan may still be.

```python start ac3.py on
def arcs(constraints):
    """Every constraint as two arcs, one each way: (x, y) is revising x by y."""
    return [(x, y) for x, y in constraints] + [(y, x) for x, y in constraints]


def ac3(domains, constraints):
    """Revise arcs until none changes anything. False as soon as a task has no hour left."""
    queue = arcs(constraints)
    return True


domains = {task: list(HOURS) for task in TASKS}
print(ac3(domains, DINNER), domains)
short = {task: [1, 2, 3] for task in TASKS}
print(ac3(short, DINNER), short)
```
```python tests
_d = {task: list(HOURS) for task in TASKS}
_ok = ac3(_d, DINNER)
check('the dinner can be cooked', lambda: _ok)
check('and has one plan', lambda: _d, {'knead': [1], 'bake': [2], 'roast': [3], 'sauce': [3], 'serve': [4]})
check('in three hours it cannot', lambda: ac3({task: [1, 2, 3] for task in TASKS}, DINNER), False)
check('five hours leave a choice', lambda: (lambda d: (ac3(d, DINNER), d['serve'])[1])({task: [1, 2, 3, 4, 5] for task in TASKS}), [4, 5])
check('serving at 4 of five hours goes back along the chain', lambda: (lambda d: (ac3(d, DINNER), d)[1])({**{task: [1, 2, 3, 4, 5] for task in TASKS}, 'serve': [4]}), {'knead': [1], 'bake': [2], 'roast': [3], 'sauce': [3], 'serve': [4]})
check('serving at 3 leaves the bread no time', lambda: ac3({**{task: list(HOURS) for task in TASKS}, 'serve': [3]}, DINNER), False)
_early = {'knead': [1, 2], 'bake': [2, 3, 4, 5], 'roast': [1, 2, 3, 4, 5], 'sauce': [1, 2, 3, 4, 5], 'serve': [4]}


def _over(hours):
    """How many arcs still have an hour to take once ac3 has ended."""
    left = {task: list(own) for task, own in hours.items()}
    ac3(left, DINNER)
    return sum(revise({task: list(own) for task, own in left.items()}, x, y, DINNER) for x, y in arcs(DINNER))


check('once it ends, no arc has an hour left to take', lambda: _over(_early), 0)
```
```done
Pruning alone found the one plan: knead at 1, bake at 2, roast and sauce at 3, serve at 4. With three hours it saw that nothing would do, without trying a single plan.
```
```python answer
TASKS = ['knead', 'bake', 'roast', 'sauce', 'serve']
HOURS = [1, 2, 3, 4]
DINNER = {
    ('knead', 'bake'): lambda a, b: a < b,      # the dough is kneaded before the bread bakes
    ('bake', 'roast'): lambda a, b: a < b,      # the oven bakes the bread before the roast
    ('roast', 'serve'): lambda a, b: a < b,
    ('sauce', 'serve'): lambda a, b: a == b - 1,   # the sauce is made the hour before serving
}


def allows(constraints, x, y, a, b):
    """Whether x = a and y = b may go together, the constraint read either way round."""
    if (x, y) in constraints:
        return constraints[(x, y)](a, b)
    return constraints[(y, x)](b, a)


def revise(domains, x, y, constraints):
    kept = [a for a in domains[x] if any(allows(constraints, x, y, a, b) for b in domains[y])]
    changed = len(kept) < len(domains[x])
    domains[x] = kept
    return changed


def arcs(constraints):
    return [(x, y) for x, y in constraints] + [(y, x) for x, y in constraints]


def ac3(domains, constraints):
    queue = arcs(constraints)
    while queue:
        x, y = queue.pop(0)
        if revise(domains, x, y, constraints):
            if not domains[x]:
                return False
            queue += [(z, w) for z, w in arcs(constraints) if w == x and z != y]
    return True
```

## Where pruning is not enough
Three cooks share two stoves, and no two of them may share one. Every value has a partner across every constraint: if Ann takes stove 1, Bo can take 2. So arc consistency takes nothing, and yet there is no plan. It looks at two at a time, and here the trouble is in all three.

So pruning goes inside a search. Choose a value, prune with AC-3, go on, and go back where a domain runs empty. This is called **maintaining arc consistency**.

> **Further.** Finish `solve`: for each value, a copy of the domains with that value alone, and `ac3` on the copy. If it holds, `solve` calls itself with the copy, for the next task.

```python start solve.py on
TRIES = [0]
COOKS = {('ann', 'bo'): lambda a, b: a != b, ('bo', 'cy'): lambda a, b: a != b,
         ('ann', 'cy'): lambda a, b: a != b}


def solve(domains, constraints):
    """Take the first task with more than one value left; try each value, pruned by ac3 on a copy,
    and go on. None where nothing works."""
    free = [task for task in domains if len(domains[task]) > 1]
    if not free:
        return {task: values[0] for task, values in domains.items()}
    x = free[0]
    for a in domains[x]:
        TRIES[0] += 1
    return None


stoves = {cook: [1, 2] for cook in ('ann', 'bo', 'cy')}
print('ac3 alone:', ac3(stoves, COOKS), stoves)
TRIES[0] = 0
print('with search:', solve(stoves, COOKS), TRIES[0], 'tries')
DINNER5 = {**DINNER, ('roast', 'sauce'): lambda a, b: a != b}
five = {task: [1, 2, 3, 4, 5] for task in TASKS}
ac3(five, DINNER5)
TRIES[0] = 0
print('five hours, one hob:', solve(five, DINNER5), TRIES[0], 'tries')
```
```python tests
_fine = lambda found, cs: found is not None and all(cs[(x, y)](found[x], found[y]) for x, y in cs)
_two = {cook: [1, 2] for cook in ('ann', 'bo', 'cy')}
check('ac3 alone sees nothing wrong with two stoves', lambda: (ac3(_two, COOKS), _two), (True, {'ann': [1, 2], 'bo': [1, 2], 'cy': [1, 2]}))
check('the search finds there is no way', lambda: solve({cook: [1, 2] for cook in ('ann', 'bo', 'cy')}, COOKS), None)
check('two tries to show it', lambda: (TRIES.__setitem__(0, 0), solve({cook: [1, 2] for cook in ('ann', 'bo', 'cy')}, COOKS), TRIES[0])[2], 2)
check('three stoves are enough', lambda: _fine(solve({cook: [1, 2, 3] for cook in ('ann', 'bo', 'cy')}, COOKS), COOKS))
check('it does not change what it was given', lambda: (lambda d: (solve(d, COOKS), d)[1])({cook: [1, 2, 3] for cook in ('ann', 'bo', 'cy')}), {cook: [1, 2, 3] for cook in ('ann', 'bo', 'cy')})
_D5 = {**DINNER, ('roast', 'sauce'): lambda a, b: a != b}
_five = {task: [1, 2, 3, 4, 5] for task in TASKS}
ac3(_five, _D5)
TRIES[0] = 0
_plan = solve(_five, _D5)
check('five hours and one hob', lambda: _fine(_plan, _D5))
check('in three tries', lambda: TRIES[0], 3)
```
```done
Two tries to show the three cooks cannot share two stoves, and three tries for a dinner of five hours. Plain backtracking, in the same order, takes 25 tries for that dinner.
```
```python answer
TASKS = ['knead', 'bake', 'roast', 'sauce', 'serve']
HOURS = [1, 2, 3, 4]
DINNER = {
    ('knead', 'bake'): lambda a, b: a < b,      # the dough is kneaded before the bread bakes
    ('bake', 'roast'): lambda a, b: a < b,      # the oven bakes the bread before the roast
    ('roast', 'serve'): lambda a, b: a < b,
    ('sauce', 'serve'): lambda a, b: a == b - 1,   # the sauce is made the hour before serving
}


def allows(constraints, x, y, a, b):
    """Whether x = a and y = b may go together, the constraint read either way round."""
    if (x, y) in constraints:
        return constraints[(x, y)](a, b)
    return constraints[(y, x)](b, a)


def revise(domains, x, y, constraints):
    kept = [a for a in domains[x] if any(allows(constraints, x, y, a, b) for b in domains[y])]
    changed = len(kept) < len(domains[x])
    domains[x] = kept
    return changed


def arcs(constraints):
    return [(x, y) for x, y in constraints] + [(y, x) for x, y in constraints]


def ac3(domains, constraints):
    queue = arcs(constraints)
    while queue:
        x, y = queue.pop(0)
        if revise(domains, x, y, constraints):
            if not domains[x]:
                return False
            queue += [(z, w) for z, w in arcs(constraints) if w == x and z != y]
    return True


TRIES = [0]
COOKS = {('ann', 'bo'): lambda a, b: a != b, ('bo', 'cy'): lambda a, b: a != b,
         ('ann', 'cy'): lambda a, b: a != b}


def solve(domains, constraints):
    free = [task for task in domains if len(domains[task]) > 1]
    if not free:
        return {task: values[0] for task, values in domains.items()}
    x = free[0]
    for a in domains[x]:
        TRIES[0] += 1
        copy = {task: list(values) for task, values in domains.items()}
        copy[x] = [a]
        if ac3(copy, constraints):
            found = solve(copy, constraints)
            if found:
                return found
    return None
```

## AC-3, arc by arc
Here is the dinner pruned one revise at a time. Each step takes one arc from the queue. A struck hour turns red as it goes, and the arcs that lean on that task go back in the queue.

With four hours, one plan is left when the queue runs dry. With three, a task runs out of hours, and the search never needs to begin. With five or six, choices are left for a search to make.

```sim
// AC-3 pruning the dinner's hours, one arc at a time: each revise strikes the hours of one task that no hour of another goes with.
// Watch the queue: an arc whose task lost an hour sends the arcs that lean on it back in. With 4 hours one plan is left; with 3, a task runs dry.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'hours', kind: 'number', default: 4, range: [3, 6, 1], says: 'How many hours the cook has' }],
        measures: [{ name: 'queue' }, { name: 'left' }],
      },
      init(params) {
        const tasks = ['knead', 'bake', 'roast', 'sauce', 'serve'];
        const pairs = [['knead', 'bake', '<'], ['bake', 'roast', '<'], ['roast', 'serve', '<'], ['sauce', 'serve', '-1']];
        const arcs = pairs.flatMap(([x, y]) => [[x, y], [y, x]]);
        const domains = Object.fromEntries(tasks.map((one) => [one, Array.from({ length: params.hours }, (_, n) => n + 1)]));
        return { tasks, pairs, hours: params.hours, domains, struck: [], queue: arcs, now: null, dry: null };
      },
      step(state) {
        if (!state.queue.length || state.dry) return state.now ? { ...state, now: null } : state;
        const [[x, y], ...rest] = state.queue;
        const allows = (a, b) => {
          for (const [p, q, rule] of state.pairs) {
            const [u, v] = p === x && q === y ? [a, b] : p === y && q === x ? [b, a] : [null, null];
            if (u === null) continue;
            return rule === '<' ? u < v : u === v - 1;
          }
          return true;
        };
        const kept = state.domains[x].filter((a) => state.domains[y].some((b) => allows(a, b)));
        const lost = state.domains[x].filter((a) => !kept.includes(a));
        const domains = { ...state.domains, [x]: kept };
        const struck = [...state.struck, ...lost.map((hour) => [x, hour])];
        let queue = rest;
        if (lost.length) {
          const back = state.pairs.flatMap(([p, q]) => [[p, q], [q, p]]).filter(([z, w]) => w === x && z !== y);
          queue = [...rest, ...back.filter(([z, w]) => !rest.some(([a, b]) => a === z && b === w))];
        }
        return { ...state, domains, struck, queue, now: [x, y, lost], dry: kept.length ? null : x };
      },
      measures: (state) => ({ queue: state.queue.length, left: Object.values(state.domains).reduce((sum, one) => sum + one.length, 0) }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const left = 80;
        const cell = Math.min((view.width - left - 16) / state.hours, (view.height - 60 - foot) / state.tasks.length);
        c.font = '13px sans-serif';
        c.fillStyle = view.look.ink;
        c.fillText('hour', 12, 10);
        state.tasks.forEach((task, row) => {
          const y = 12 + row * cell;
          const now = state.now && (state.now[0] === task || state.now[1] === task);
          c.fillStyle = now ? (state.now[0] === task ? view.look.accent : view.look.ink) : view.look.dim;
          c.fillText(task, 12, y + cell / 2 + 4);
          for (let hour = 1; hour <= state.hours; hour += 1) {
            const x = left + (hour - 1) * cell;
            const alive = state.domains[task].includes(hour);
            c.strokeStyle = view.look.line;
            c.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
            if (alive) {
              c.fillStyle = state.dry ? view.look.tints.red : state.queue.length ? view.look.inks[0] : view.look.tints.green;
              c.globalAlpha = 0.5;
              c.fillRect(x + 4, y + 4, cell - 8, cell - 8);
              c.globalAlpha = 1;
            } else {
              const fresh = state.now && state.now[0] === task && state.now[2].includes(hour);
              c.strokeStyle = fresh ? view.look.tints.red : view.look.faint;
              c.beginPath();
              c.moveTo(x + 8, y + 8);
              c.lineTo(x + cell - 8, y + cell - 8);
              c.moveTo(x + cell - 8, y + 8);
              c.lineTo(x + 8, y + cell - 8);
              c.stroke();
            }
            c.fillStyle = view.look.ink;
            if (row === 0) c.fillText(String(hour), x + 4, 10);
          }
        });
        c.fillStyle = view.look.ink;
        const said = state.dry
          ? `${state.dry} has no hour left: there is no plan.`
          : state.now
            ? `Revised ${state.now[0]} by ${state.now[1]}:\n${state.now[2].length ? `struck ${state.now[2].join(', ')}` : 'nothing to strike'}. ${state.queue.length} arcs wait.`
            : state.queue.length
              ? `${state.queue.length} arcs wait to be revised.`
              : 'The queue is empty: every arc holds.';
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 12 - foot + 17 * at));
      },
      says: (state) => (state.dry ? `${state.dry} ran dry.` : `${state.queue.length} arcs in the queue.`),
    },
  },
  { title: 'AC-3 on the dinner', steps: 30, rate: 2, charts: ['queue', 'left'] },
);
```

# On your own: seats at a wedding
## Rules first, then the best
This part ends without a program to begin from.

Ten guests sit at two round tables. `seats` lists them: places 0 to 4 are one table, 5 to 9 the other. Each is a ring, so its first and last place are side by side.

![Two round tables: places 0 to 4 at one and 5 to 9 at the other, each ring closing from its last place back to its first](figures/tables.svg)

Pairs in `APART` must not share a table: a **rule**. Pairs in `FRIENDS` like to sit side by side: a **score**, as large as can be.

- `quarrels(seats)`: how many `APART` pairs share a table.
- `friends(seats)`: how many `FRIENDS` pairs sit side by side.
- `ways()`: how many ways to fill Ada's table break no rule at either table.
- `seat(seed)`: no quarrels, and the most friends side by side.

**In practice.** Nurse rosters are often planned the same way: some rules must hold, such as enough nurses on every shift, and some wishes are only scored, such as a weekend off that was asked for. The two kinds are called hard and soft constraints.

> **Try it.** Write all four, with any search: a step can swap two guests. How many friends can sit side by side?

```python start wedding.py
# Nothing is given. Write quarrels, friends, ways and seat, and try them out here.
GUESTS = ['ada', 'ben', 'cleo', 'dev', 'eli', 'fay', 'gus', 'hal', 'ivy', 'jo']
APART = [('ada', 'ben'), ('ada', 'cleo'), ('ben', 'dev'), ('cleo', 'eli'), ('dev', 'fay'),
         ('gus', 'hal'), ('ivy', 'jo')]
FRIENDS = [('ada', 'dev'), ('ada', 'gus'), ('ben', 'cleo'), ('ben', 'eli'), ('cleo', 'hal'),
           ('dev', 'gus'), ('eli', 'jo'), ('fay', 'gus'), ('hal', 'ivy'), ('ivy', 'ben'),
           ('jo', 'ada'), ('cleo', 'jo'), ('dev', 'ivy')]
```
```python tests
_good = ['ada', 'dev', 'gus', 'eli', 'jo', 'ben', 'cleo', 'fay', 'hal', 'ivy']
_poor = ['ada', 'gus', 'fay', 'dev', 'ivy', 'ben', 'cleo', 'eli', 'jo', 'hal']
check('quarrels, as the guests came', lambda: quarrels(GUESTS), 6)
check('quarrels, a seating with two', lambda: quarrels(_poor), 2)
check('quarrels, a seating with none', lambda: quarrels(_good), 0)
check('friends, as the guests came', lambda: friends(GUESTS), 3)
check('friends, with the ring closed', lambda: friends(_good), 7)
check('friends, the other seating', lambda: friends(_poor), 5)
check('ways to choose Ada\'s table', lambda: ways(), 4)


def _five_each():
    """Were nobody apart, Ada could sit with any 4 of the other 9: 126 ways. A program that wrote the
    rules down before still says 4, and that is right too."""
    global APART
    kept, APART = APART, []
    try:
        return ways() in (4, 126)
    finally:
        APART = kept


check('a table holds five, never six: with no rules there would be 126 ways', _five_each)
_seated = [seat(seed) for seed in range(5)]
check('everybody is seated once', lambda: all(sorted(one) == sorted(GUESTS) for one in _seated))
check('no quarrels', lambda: [quarrels(one) for one in _seated], [0] * 5)
check('the most friends side by side', lambda: [friends(one) for one in _seated], [7] * 5)
```
```done
Seven pairs of friends side by side, and nobody at a table with somebody they should not see. Only four ways to split the guests break no rule, so the rule cut the search down. Among the seatings left, swaps and restarts found the best, where a single climb stops at six now and then. Without the rule, eight pairs could sit side by side: the rule cost one. You used a rule as a constraint and a wish as a score, which is how most real plans are made.
```
```python answer
import random

GUESTS = ['ada', 'ben', 'cleo', 'dev', 'eli', 'fay', 'gus', 'hal', 'ivy', 'jo']
APART = [('ada', 'ben'), ('ada', 'cleo'), ('ben', 'dev'), ('cleo', 'eli'), ('dev', 'fay'),
         ('gus', 'hal'), ('ivy', 'jo')]
FRIENDS = [('ada', 'dev'), ('ada', 'gus'), ('ben', 'cleo'), ('ben', 'eli'), ('cleo', 'hal'),
           ('dev', 'gus'), ('eli', 'jo'), ('fay', 'gus'), ('hal', 'ivy'), ('ivy', 'ben'),
           ('jo', 'ada'), ('cleo', 'jo'), ('dev', 'ivy')]


def quarrels(seats):
    return sum(seats.index(a) // 5 == seats.index(b) // 5 for a, b in APART)


def friends(seats):
    def side(a, b):
        i, j = seats.index(a), seats.index(b)
        return i // 5 == j // 5 and (i - j) % 5 in (1, 4)
    return sum(side(a, b) for a, b in FRIENDS)


def ways():
    found = 0

    def fill(at, first, second):
        nonlocal found
        if len(first) > 5 or len(second) > 5:
            return
        if at == len(GUESTS):
            found += 1
            return
        guest = GUESTS[at]
        if not any((guest, one) in APART or (one, guest) in APART for one in first):
            fill(at + 1, first + [guest], second)
        if at > 0 and not any((guest, one) in APART or (one, guest) in APART for one in second):
            fill(at + 1, first, second + [guest])

    fill(0, [], [])
    return found


def score(seats):
    return friends(seats) - 10 * quarrels(seats)


def climb(seats):
    while True:
        swaps = []
        for i in range(10):
            for j in range(i + 1, 10):
                other = list(seats)
                other[i], other[j] = other[j], other[i]
                swaps.append(other)
        best = max(swaps, key=score)
        if score(best) <= score(seats):
            return seats
        seats = best


def seat(seed):
    rng = random.Random(seed)
    best = None
    for _ in range(10):
        seats = list(GUESTS)
        rng.shuffle(seats)
        seats = climb(seats)
        if best is None or score(seats) > score(best):
            best = seats
    return best
```
