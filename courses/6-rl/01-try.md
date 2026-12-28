workspace: rl | Reinforcement learning
project: rl1 | 1 · Learning by trying

# Three machines
## Try, or take the best
Nobody tells you what is right. You do something, and get a **reward** or none. That is reinforcement learning.

Three slot machines pay with different chances, which you do not know. If you always take the one that looks best, you may never find out that another is better. If you always try around, you waste your money. **Explore or exploit?**

A simple way: one time in ten take any machine, and otherwise the best so far. It is called epsilon-greedy. Epsilon is the one in ten, `EXPLORE` in the program.

```sim
// Three machines that pay with different chances, unknown to the player. Each step is a play:
// mostly the machine that has paid best so far, and now and then, by `explore`, one at random.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'explore', kind: 'number', default: 0.1, range: [0, 1], says: 'How often a machine is tried at random' }],
        measures: [{ name: 'won' }],
      },
      init: (params, seed) => ({ explore: params.explore, pays: [0.3, 0.5, 0.7], mean: [0, 0, 0], tried: [0, 0, 0], won: 0, plays: 0, random: seed, last: null }),
      step(state) {
        let [r, random] = drawn(state.random);
        let at = state.mean.indexOf(Math.max(...state.mean));
        if (r < state.explore) {
          const [s, next] = drawn(random);
          random = next;
          at = Math.min(2, Math.floor(s * 3));
        }
        const [p, after] = drawn(random);
        const got = p < state.pays[at] ? 1 : 0;
        const tried = state.tried.slice();
        const mean = state.mean.slice();
        tried[at] += 1;
        mean[at] += (got - mean[at]) / tried[at];
        return { ...state, random: after, tried, mean, won: state.won + got, plays: state.plays + 1, last: at };
      },
      measures: (state) => ({ won: state.won }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const wide = (view.width - 40) / 3;
        const floor = view.height - 50;
        const most = Math.max(1, ...state.tried);
        c.font = '14px sans-serif';
        state.tried.forEach((count, at) => {
          const tall = ((floor - 50) * count) / most;
          c.fillStyle = at === state.last ? view.look.accent : view.look.inks[2];
          c.fillRect(20 + at * wide + 10, floor - tall, wide - 20, tall);
          c.fillStyle = view.look.ink;
          c.fillText(`pays ${state.pays[at]},`, 20 + at * wide + 10, floor + 19);
          c.fillText(`seems ${state.mean[at].toFixed(2)}`, 20 + at * wide + 10, floor + 37);
        });
        c.fillStyle = view.look.dim;
        c.fillText(`plays of each machine; won ${state.won} of ${state.plays}`, 20, 24);
      },
      says: (state) => `${state.plays} plays, ${state.won} won; the best machine was played ${state.tried[2]} times.`,
    },
  },
  { title: 'Three machines', steps: 400, rate: 20 },
);
```

**In practice.** Some websites choose headlines this way: most visitors see the one doing best so far, and a few see another, so the site goes on learning while it is in use. The problem is known as the **multi-armed bandit**.

> **Try it.** Write `choose(mean)`: the number of the machine to play, 0, 1 or 2. It goes by `mean` alone, for nobody knows `PAYS`. Then set `EXPLORE` to 0 and to 1, and look at the chart.

```python start machines.py
import random

PAYS = [0.3, 0.5, 0.7]
EXPLORE = 0.1


def choose(mean):
    """mean: what each machine gave on average so far."""
    return 0


def play(rounds, seed=1, show=False):
    random.seed(seed)
    mean, tried, won = [0.0] * 3, [0] * 3, 0
    for n in range(1, rounds + 1):
        at = choose(mean)
        got = int(random.random() < PAYS[at])
        tried[at] += 1
        mean[at] += (got - mean[at]) / tried[at]       # the average, kept as it goes
        won += got
        if show and n % 10 == 0:
            print('@line won-of-each', n, won / n)
    return won / rounds, tried


print(play(2000, show=True))
```
```python tests
EXPLORE = 0.1  # as it began, whatever was tried last
check('it comes near the best machine', lambda: sum(play(2000, s)[0] for s in range(5)) / 5 > 0.62)
check('and plays it most', lambda: sum(play(2000, s)[1][2] for s in range(5)) / 5 > 1400)
random.seed(1)
check('now and then it tries another', lambda: len({choose([0, 0, 1]) for _ in range(300)}), 3)
check('and mostly the one with the best average so far, whichever that is', lambda: sum(choose([0, 1, 0]) == 1 for _ in range(300)) > 240)
```
```done
Which advert to show, which treatment to try: the same question, with more at stake.
```
```python answer
import random

PAYS = [0.3, 0.5, 0.7]
EXPLORE = 0.1


def choose(mean):
    return random.randrange(len(mean)) if random.random() < EXPLORE else max(range(len(mean)), key=lambda i: mean[i])


def play(rounds, seed=1, show=False):
    random.seed(seed)
    mean, tried, won = [0.0] * 3, [0] * 3, 0
    for n in range(1, rounds + 1):
        at = choose(mean)
        got = int(random.random() < PAYS[at])
        tried[at] += 1
        mean[at] += (got - mean[at]) / tried[at]
        won += got
    return won / rounds, tried
```
```python answer explore-left-at-0
import random

PAYS = [0.3, 0.5, 0.7]
EXPLORE = 0


def choose(mean):
    other = random.randint(0, 2)
    if random.random() < EXPLORE:
        return other
    return mean.index(max(mean))


def play(rounds, seed=1, show=False):
    random.seed(seed)
    mean, tried, won = [0.0] * 3, [0] * 3, 0
    for n in range(1, rounds + 1):
        at = choose(mean)
        got = int(random.random() < PAYS[at])
        tried[at] += 1
        mean[at] += (got - mean[at]) / tried[at]
        won += got
    return won / rounds, tried
```

# Hope for the best
## Room for doubt
Trying at random wastes tries on machines you already know to be bad. Better in the long run: be **hopeful about what you know little of**.

For each machine take its average, plus a bonus that is large while it was tried seldom: `√(2 · ln(rounds) / tries)`. `ln` is the natural logarithm, `math.log` in Python. Play the one with the highest sum.

Either it is good, and you win. Or it is not, and you learn so, and its bonus shrinks. No dice are needed.

**In practice.** This rule is called **UCB1**. It takes for granted that each machine's chances stay the same. Where they drift, as readers' tastes do, old results mislead it, so some versions count old tries less.

> **Try it.** Write `choose(mean, tried, rounds)`. One that was never tried comes first.

```python start hope.py
import math
import random

PAYS = [0.3, 0.5, 0.7]


def choose(mean, tried, rounds):
    return 0


def play(rounds, seed=1):
    random.seed(seed)
    mean, tried, won = [0.0] * 3, [0] * 3, 0
    for n in range(1, rounds + 1):
        at = choose(mean, tried, n)
        got = int(random.random() < PAYS[at])
        tried[at] += 1
        mean[at] += (got - mean[at]) / tried[at]
        won += got
    return won / rounds, tried


print(play(3000))
print('@bars tried', play(3000)[1])
```
```python tests
check('one never tried comes first', lambda: all(t[choose([0, 0, 0], t, 3)] == 0 for t in ([0, 0, 0], [1, 0, 0], [1, 1, 0])))
check('little known beats a little better', lambda: choose([0.5, 0.52, 0.1], [10, 1000, 1000], 2010), 0)
check('well known, the better one', lambda: choose([0.3, 0.7, 0.5], [1000, 1000, 1000], 3000), 1)
_sized = lambda second: choose([0.4, second, 0.3], [100, 400, 500], 1000)
check('the bonus is as large as the rule makes it, no smaller', lambda: _sized(0.56), 0)
check('and no larger', lambda: _sized(0.6), 1)
check('the bad one is soon left alone', lambda: play(3000)[1][0] < 300)
```
```done
The programs that beat the best players of Go choose their moves by a sum much like this.
```
```python answer
import math
import random

PAYS = [0.3, 0.5, 0.7]


def choose(mean, tried, rounds):
    if 0 in tried:
        return list(tried).index(0)
    return max(range(len(mean)), key=lambda i: mean[i] + math.sqrt(2 * math.log(rounds) / tried[i]))


def play(rounds, seed=1):
    random.seed(seed)
    mean, tried, won = [0.0] * 3, [0] * 3, 0
    for n in range(1, rounds + 1):
        at = choose(mean, tried, n)
        got = int(random.random() < PAYS[at])
        tried[at] += 1
        mean[at] += (got - mean[at]) / tried[at]
        won += got
    return won / rounds, tried
```
```python answer three-machines-the-last-first
import math
import random

PAYS = [0.3, 0.5, 0.7]


def choose(mean, tried, rounds):
    for i in (2, 1, 0):
        if tried[i] == 0:
            return i
    sums = [mean[i] + math.sqrt(2 * math.log(rounds) / tried[i]) for i in range(3)]
    return sums.index(max(sums))


def play(rounds, seed=1):
    random.seed(seed)
    mean, tried, won = [0.0] * 3, [0] * 3, 0
    for n in range(1, rounds + 1):
        at = choose(mean, tried, n)
        got = int(random.random() < PAYS[at])
        tried[at] += 1
        mean[at] += (got - mean[at]) / tried[at]
        won += got
    return won / rounds, tried
```

## What it cost to learn
Every play of a machine that is not the best costs, on average, the difference between what the best pays and what it pays. Added up, that is the **regret**: what learning cost against knowing from the start.

> **Then.** Write `regret(tried)`: for each machine, its plays times what it pays less than the best, added up. It may read `PAYS`, which `choose` might not.

```python start regret.py on
def regret(tried):
    """What was lost, on average, against playing the best machine every time."""
    return 0.0


won, tried = play(3000)
print('tried', tried, 'regret', round(regret(tried), 1))
```
```python tests
check('only the best: nothing lost', lambda: regret([0, 0, 100]), 0.0)
check('ten of the worst', lambda: round(regret([10, 0, 0]), 6), 4.0)
check('some of each', lambda: round(regret([10, 10, 80]), 6), 6.0)
check('less than 3000 plays at random would lose', lambda: regret(play(3000)[1]) < 0.2 * 3000)
```
```done
Hoping for the best loses a little early and almost nothing later: its regret grows ever more slowly. Playing at random would lose a fifth of a win on every play, for ever.
```
```python answer
import math
import random

PAYS = [0.3, 0.5, 0.7]


def choose(mean, tried, rounds):
    if 0 in tried:
        return list(tried).index(0)
    return max(range(len(mean)), key=lambda i: mean[i] + math.sqrt(2 * math.log(rounds) / tried[i]))


def play(rounds, seed=1):
    random.seed(seed)
    mean, tried, won = [0.0] * 3, [0] * 3, 0
    for n in range(1, rounds + 1):
        at = choose(mean, tried, n)
        got = int(random.random() < PAYS[at])
        tried[at] += 1
        mean[at] += (got - mean[at]) / tried[at]
        won += got
    return won / rounds, tried

def regret(tried):
    best = max(PAYS)
    return sum(count * (best - pays) for count, pays in zip(tried, PAYS))


won, tried = play(3000)
print('tried', tried, 'regret', round(regret(tried), 1))
```

# What is a place worth?
## Worth flows back
Now what you do changes **where you are**. On this map one corner pays 1, and a pit costs 1. No other place pays anything. And yet a place beside the goal is worth something: from there it is one step.

`worth(place) = the best over all steps of: its reward + 0.9 · worth(where it leads)`

The 0.9 says that later is worth less than now. Begin with zeros, and apply the rule to all places, over and over. Worth flows out from the goal. This is **value iteration**.

**In practice.** The rule is a form of the **Bellman equation**, and a place need not be a spot on a map. In planning a shop's stock, the place is how much is on the shelf, and a step is how much to order.

> **Try it.** Write the line. Then play the grid, and watch it flow.

```python start worth.py
MAP = ['...G',
       '.#.P',
       '....']
PAYS = {'G': 1.0, 'P': -1.0}


def lead(r, c, dr, dc):
    """Where a step leads: walls and edges leave you where you are."""
    a, b = r + dr, c + dc
    return (a, b) if 0 <= a < 3 and 0 <= b < 4 and MAP[a][b] != '#' else (r, c)


STEPS = [(0, 1), (1, 0), (0, -1), (-1, 0)]


def improve(worth):
    new = [row[:] for row in worth]
    for r in range(3):
        for c in range(4):
            if MAP[r][c] == '.':
                places = [lead(r, c, *step) for step in STEPS]
                new[r][c] = 0.0              # PAYS.get(the sign there, 0) + 0.9 · its worth
    return new


worth = [[0.0] * 4 for _ in range(3)]
for _ in range(8):
    worth = improve(worth)
    print('@grid worth', [[round(one, 2) for one in row] for row in worth])
```
```python tests
check('beside the goal', lambda: worth[0][2], 1.0)
check('two steps away', lambda: round(worth[0][1], 2), 0.9)
check('the far corner', lambda: round(worth[2][0], 4), 0.6561)
check('it has come to rest', lambda: improve(worth) == worth)
```
```done
Now walking is easy: always the step whose reward and what comes after it are the most.
```
```python answer
MAP = ['...G',
       '.#.P',
       '....']
PAYS = {'G': 1.0, 'P': -1.0}


def lead(r, c, dr, dc):
    a, b = r + dr, c + dc
    return (a, b) if 0 <= a < 3 and 0 <= b < 4 and MAP[a][b] != '#' else (r, c)


STEPS = [(0, 1), (1, 0), (0, -1), (-1, 0)]


def improve(worth):
    new = [row[:] for row in worth]
    for r in range(3):
        for c in range(4):
            if MAP[r][c] == '.':
                places = [lead(r, c, *step) for step in STEPS]
                new[r][c] = max(PAYS.get(MAP[a][b], 0) + 0.9 * worth[a][b] for a, b in places)
    return new


worth = [[0.0] * 4 for _ in range(3)]
for _ in range(8):
    worth = improve(worth)
```

## Walk by the worth
Once each place has its worth, nothing more needs learning to walk: from where you are, take the step with the largest `its reward + 0.9 · worth(where it leads)`, until the goal.

The reward has to be in it. In `worth` the goal itself stays at 0, for nothing comes after it, and its 1 is paid for the step into it.

> **Then.** Write `walk(worth, place)`: the places walked through, from `place`, each step the one with the largest sum, ending at `G` or after 12 steps.

```python start walk.py on
def walk(worth, place):
    """From place, each step to the neighbour of most worth, until G or 12 steps."""
    return [place]


print(walk(worth, (2, 0)))
```
```python tests
check('from beside the goal, one step', lambda: walk(worth, (0, 2)), [(0, 2), (0, 3)])
check('from the far corner it reaches the goal', lambda: walk(worth, (2, 0))[-1], (0, 3))
check('and never through the pit', lambda: (1, 3) not in walk(worth, (2, 0)))
_stuck = [[0.0] * 4, [0.0] * 4, [5.0, 0.0, 0.0, 0.0]]
check('where the worths lead nowhere: the first place and 12 steps', lambda: len(walk(_stuck, (2, 0))), 13)
```
```done
From the far corner it reaches the goal in five steps, never through the pit. The worth said it all; walking only reads it.
```
```python answer
MAP = ['...G',
       '.#.P',
       '....']
PAYS = {'G': 1.0, 'P': -1.0}


def lead(r, c, dr, dc):
    a, b = r + dr, c + dc
    return (a, b) if 0 <= a < 3 and 0 <= b < 4 and MAP[a][b] != '#' else (r, c)


STEPS = [(0, 1), (1, 0), (0, -1), (-1, 0)]


def improve(worth):
    new = [row[:] for row in worth]
    for r in range(3):
        for c in range(4):
            if MAP[r][c] == '.':
                places = [lead(r, c, *step) for step in STEPS]
                new[r][c] = max(PAYS.get(MAP[a][b], 0) + 0.9 * worth[a][b] for a, b in places)
    return new


worth = [[0.0] * 4 for _ in range(3)]
for _ in range(8):
    worth = improve(worth)

def walk(worth, place):
    way = [place]
    while MAP[place[0]][place[1]] != 'G' and len(way) <= 12:
        def value(at):
            sign = MAP[at[0]][at[1]]
            return PAYS[sign] if sign in PAYS else worth[at[0]][at[1]]
        place = max((lead(*place, *one) for one in STEPS), key=value)
        way.append(place)
    return way


print(walk(worth, (2, 0)))
```

# Without a map
## Learn from each step
Value iteration needs the map. A robot in a new house has none. It only knows: I was here, did this, got so much, and now I am there.

**Q-learning** keeps a number for each step at each place: `Q[place][step]`. After every step it moves that number a little towards what it has just learned:

`Q += 0.5 · (reward + 0.9 · the best Q of the new place - Q)`

The 0.5 is how far it moves: half the way. Here each step costs 0.01, unless it ends at the goal or in the pit.

At first it stumbles about. The chart shows how many steps each try takes until it is over.

**In practice.** A real robot that stumbles about can break things, and each try takes time. So robots are often trained in a simulation first. What works there may still fail on a real floor, which is called the **sim-to-real gap**.

> **Try it.** Write that line. Its `Q` is `Q[place][s]`, the number of the step just taken.

```python start q.py
import random

MAP = ['S...', '.#.P', '...G']
STEPS = [(0, 1), (1, 0), (0, -1), (-1, 0)]


def step(place, s):
    """Where it leads, what it pays, and whether it is over."""
    r, c = place[0] + STEPS[s][0], place[1] + STEPS[s][1]
    if not (0 <= r < 3 and 0 <= c < 4) or MAP[r][c] == '#':
        r, c = place
    return (r, c), {'G': 1.0, 'P': -1.0}.get(MAP[r][c], -0.01), MAP[r][c] in 'GP'


random.seed(3)
Q = {(r, c): [0.0] * 4 for r in range(3) for c in range(4)}
for one in range(300):
    place, over, taken = (0, 0), False, 0
    while not over and taken < 200:
        s = max(range(4), key=lambda i: Q[place][i])
        if random.random() < 0.1:
            s = random.randrange(4)
        new, reward, over = step(place, s)
        # learn from it
        place, taken = new, taken + 1
    print('@line steps', one, taken)

place, way = (0, 0), []
while len(way) < 12 and MAP[place[0]][place[1]] not in 'GP':
    s = max(range(4), key=lambda i: Q[place][i])
    place, way = step(place, s)[0], way + ['→↓←↑'[s]]
print(*way)
```
```python tests
check('it walks to the goal the shortest way', lambda: (len(way), MAP[place[0]][place[1]]), (5, 'G'))
check('beside the goal it knows what that is worth', lambda: Q[(2, 2)][0] > 0.95)
check('and that the pit is bad', lambda: Q[(1, 2)][0] < 0)
check('the worth of the goal has come back to the start, a little less at each step', lambda: abs(max(Q[(0, 0)]) - 0.62) < 0.02)
```
```done
Nobody drew it a map. With a neural network in place of the table, this learned to play arcade games from the screen.
```
```python answer
import random

MAP = ['S...', '.#.P', '...G']
STEPS = [(0, 1), (1, 0), (0, -1), (-1, 0)]


def step(place, s):
    r, c = place[0] + STEPS[s][0], place[1] + STEPS[s][1]
    if not (0 <= r < 3 and 0 <= c < 4) or MAP[r][c] == '#':
        r, c = place
    return (r, c), {'G': 1.0, 'P': -1.0}.get(MAP[r][c], -0.01), MAP[r][c] in 'GP'


random.seed(3)
Q = {(r, c): [0.0] * 4 for r in range(3) for c in range(4)}
for one in range(300):
    place, over, taken = (0, 0), False, 0
    while not over and taken < 200:
        s = max(range(4), key=lambda i: Q[place][i])
        if random.random() < 0.1:
            s = random.randrange(4)
        new, reward, over = step(place, s)
        Q[place][s] += 0.5 * (reward + 0.9 * max(Q[new]) - Q[place][s])
        place, taken = new, taken + 1

place, way = (0, 0), []
while len(way) < 12 and MAP[place[0]][place[1]] not in 'GP':
    s = max(range(4), key=lambda i: Q[place][i])
    place, way = step(place, s)[0], way + ['→↓←↑'[s]]
```

## The map it learned
What it learned is a table: for each place, what each step is worth. The step worth most at each place, drawn as an arrow, is the map nobody drew for it.

> **Then.** Write `arrows(Q)`: three strings of four signs: `#` for the wall, `G` and `P` as they are, and elsewhere the arrow `→↓←↑` of the step worth most there.

```python start arrows.py on
def arrows(Q):
    """The step worth most at each place as an arrow; the wall, goal and pit as they are."""
    return ['....', '....', '....']


for row in arrows(Q):
    print(row)
```
```python tests
check('three rows of four', lambda: [len(row) for row in arrows(Q)], [4, 4, 4])
check('the wall, the pit and the goal', lambda: (arrows(Q)[1][1], arrows(Q)[1][3], arrows(Q)[2][3]), ('#', 'P', 'G'))
check('from the start, the first step it walked', lambda: arrows(Q)[0][0], way[0])
_made = {(r, c): [int(i == (r + c) % 4) for i in range(4)] for r in range(3) for c in range(4)}
check('for a table made up, each place its own arrow', lambda: list(arrows(_made)), ['→↓←↑', '↓#↑P', '←↑→G'])
```
```done
Read along the arrows from the start, and you walk the way it walks. Places it seldom reached may point anywhere: it learned only where it went.
```
```python answer
import random

MAP = ['S...', '.#.P', '...G']
STEPS = [(0, 1), (1, 0), (0, -1), (-1, 0)]


def step(place, s):
    r, c = place[0] + STEPS[s][0], place[1] + STEPS[s][1]
    if not (0 <= r < 3 and 0 <= c < 4) or MAP[r][c] == '#':
        r, c = place
    return (r, c), {'G': 1.0, 'P': -1.0}.get(MAP[r][c], -0.01), MAP[r][c] in 'GP'


random.seed(3)
Q = {(r, c): [0.0] * 4 for r in range(3) for c in range(4)}
for one in range(300):
    place, over, taken = (0, 0), False, 0
    while not over and taken < 200:
        s = max(range(4), key=lambda i: Q[place][i])
        if random.random() < 0.1:
            s = random.randrange(4)
        new, reward, over = step(place, s)
        Q[place][s] += 0.5 * (reward + 0.9 * max(Q[new]) - Q[place][s])
        place, taken = new, taken + 1

place, way = (0, 0), []
while len(way) < 12 and MAP[place[0]][place[1]] not in 'GP':
    s = max(range(4), key=lambda i: Q[place][i])
    place, way = step(place, s)[0], way + ['→↓←↑'[s]]

def arrows(Q):
    rows = []
    for r in range(3):
        row = ''
        for c in range(4):
            sign = MAP[r][c]
            row += sign if sign in '#GP' else '→↓←↑'[max(range(4), key=lambda i: Q[(r, c)][i])]
        rows.append(row)
    return rows


for row in arrows(Q):
    print(row)
```

# Do more of what worked
## Make it likelier
Another way learns no worths. It keeps the chances of what to do, and changes **them**: whatever paid well becomes likelier. This is a **policy gradient**: the policy is the chances, the gradient the slopes below.

Each option has a score, and `chances` makes these into chances that add up to 1: a **softmax**. The log of the chance of what was done has, for option i, the slope `(1 if i was done, else 0) - its chance`: how its score must move to make that likelier. So move each score by its slope, times a small `rate`, times the reward.

Better still, times **reward less the usual reward**. Then an average result changes nothing, and one below it makes the deed less likely.

```diagram
across
title: Learning a policy: what was done is made likelier where it paid more than usual, less likely where less
act(Do something, by its chance):::0 --> reward(What it paid):::1
reward --> compare{More than usual?}:::2
compare -- yes --> up[Its score goes up]:::3
compare -- no --> down[Its score goes down]:::4
up --> act
down --> act
```

**In practice.** The simplest form of this is called **REINFORCE**. Keeping chances also suits deeds that cannot be listed one by one, such as how far to turn a robot's joint, where there is no end of angles to choose from.

> **Try it.** Write the line that changes the scores, with the reward less the usual one.

```python start policy.py
import math
import random

PAYS = [1.0, 1.5, 3.0]               # on average, and they swing


def chances(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def learn(rounds, rate=0.05, seed=1, show=False):
    random.seed(seed)
    scores, usual = [0.0] * 3, 0.0
    for n in range(rounds):
        p = chances(scores)
        done = random.choices(range(3), p)[0]
        reward = random.gauss(PAYS[done], 1)
        for i in range(3):
            pass                     # scores[i] goes up or down
        usual += 0.05 * (reward - usual)
        if show and n % 5 == 0:
            for i in range(3):
                print(f'@line chance/{i}', n, p[i])
    return chances(scores)


print([round(one, 3) for one in learn(1000, show=True)])
```
```python tests
check('it comes to do the best', lambda: all(learn(1000, seed=s)[2] > 0.9 for s in range(5)))
check('the chances still add up', lambda: round(sum(learn(50)), 6), 1.0)
check('at the beginning all are alike', lambda: learn(0), [1 / 3] * 3)
check('at a rate of 0 nothing is learned', lambda: max(abs(one - 1 / 3) for one in learn(40, rate=0)) < 1e-6)


def _steady(rounds):
    """What is learned where every reward is 3, whatever is done."""
    kept, random.gauss = random.gauss, lambda middle, swing: 3.0
    try:
        return learn(rounds, rate=0.5)
    finally:
        random.gauss = kept


def _scores(rounds):
    """The scores as they stand at each round."""
    global chances
    kept, seen = chances, []
    chances = lambda scores: seen.append(list(scores)) or kept(scores)
    try:
        learn(rounds)
    finally:
        chances = kept
    return seen


check('once every reward is the usual one, nothing changes', lambda: max(abs(a - b) for a, b in zip(_steady(400), _steady(800))) < 1e-6)
check('what one score gains, the others lose', lambda: max(abs(sum(scores)) for scores in _scores(50)) < 1e-6)
```
```done
Language models are taught manners like this: people say which answer they like better, and what led to it becomes likelier.
```
```python answer
import math
import random

PAYS = [1.0, 1.5, 3.0]


def chances(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def learn(rounds, rate=0.05, seed=1, show=False):
    random.seed(seed)
    scores, usual = [0.0] * 3, 0.0
    for n in range(rounds):
        p = chances(scores)
        done = random.choices(range(3), p)[0]
        reward = random.gauss(PAYS[done], 1)
        for i in range(3):
            scores[i] += rate * (reward - usual) * ((i == done) - p[i])
        usual += 0.05 * (reward - usual)
    return chances(scores)
```

# Be careful what you wish for
## Paid for steps
A cleaning robot gets a point for each bit of dirt it picks up. It learns to tip its bin out, and pick it up again. It does just what it was paid for. This is called **reward hacking**, and it happens to the best.

Here you pay a robot on a line of places. The goal is at place 5, and reaching it pays 2 points. To help it, you give one point more for every step to the right. Look what it makes of that.

What is paid should be **getting nearer**, with the same taken back for going away. Then going to and fro comes to nothing.

**In practice.** In the boat racing game **CoastRunners**, a program was rewarded for hitting targets along the course. It learned to go round in circles, hitting the same few targets each time they came back, instead of finishing the race.

> **Try it.** Write `pay(a, b)`, which still pays for getting nearer, so that the best plan of 12 steps goes straight to the goal.

```python start wish.py
from itertools import product

GOAL = 5


def pay(a, b):
    """For going from place a to place b."""
    return 1 if b > a else 0


def best(steps=12):
    """Of all plans: the one that is paid most. It is over at the goal."""
    found = (-99, 0, [])
    for plan in product((1, -1), repeat=steps):
        at, got, way = 2, 0, [2]
        for move in plan:
            if at == GOAL:
                break
            new = max(0, at + move)
            got += pay(at, new) + (2 if new == GOAL else 0)
            at = new
            way.append(at)
        if (got, -len(way)) > found[:2]:
            found = (got, -len(way), way)
    return found[0], found[2]


print(best())
```
```python tests
check('it ends at the goal', lambda: best()[1][-1], 5)
check('and goes straight there', lambda: best()[1], [2, 3, 4, 5])
check('to and fro comes to nothing', lambda: pay(3, 4) + pay(4, 3), 0.0)
check('and a step nearer is still paid', lambda: pay(3, 4) > 0)
```
```done
Say what you want, not what you think leads to it. That holds for robots, and for people paid by targets.
```
```python answer
from itertools import product

GOAL = 5


def pay(a, b):
    return b - a


def best(steps=12):
    found = (-99, 0, [])
    for plan in product((1, -1), repeat=steps):
        at, got, way = 2, 0, [2]
        for move in plan:
            if at == GOAL:
                break
            new = max(0, at + move)
            got += pay(at, new) + (2 if new == GOAL else 0)
            at = new
            way.append(at)
        if (got, -len(way)) > found[:2]:
            found = (got, -len(way), way)
    return found[0], found[2]
```

<!-- cell -->

Try and take the best, hope where you are unsure, let worth flow back from the goal, learn it step by step with no map, make likelier what paid, and pay for what you want. That is learning by reward, from slot machines to the training of language models.
