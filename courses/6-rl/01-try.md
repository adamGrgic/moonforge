workspace: rl | Reinforcement Learning
project: rl1 | 1 · Learning by trying

# Three machines
Nobody tells you what is right. You do something, and get a **reward** or none. That is reinforcement learning.

Three slot machines pay with different chances, which you do not know. If you always take the one that looks best, you may never find out that another is better. If you always try around, you waste your money. **Explore or exploit?**

A simple way: one time in ten take any machine, and otherwise the best so far. It is called epsilon-greedy.

> **Try it.** Write `choose`. Then set `EXPLORE` to 0 and to 1, and look at the chart.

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
check('it comes near the best machine', lambda: sum(play(2000, s)[0] for s in range(5)) / 5 > 0.62)
check('and plays it most', lambda: all(play(2000, s)[1][2] > 1400 for s in range(5)))
random.seed(1)
check('now and then it tries another', lambda: len({choose([0, 0, 1]) for _ in range(300)}), 3)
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

# Hope for the best
Trying at random wastes tries on machines you already know to be bad. Better: be **hopeful about what you know little of**.

For each machine take its average, plus a bonus that is large while it was tried seldom: `√(2 · ln(rounds) / tries)`. Play the one with the highest sum.

Either it is good, and you win. Or it is not, and you learn so, and its bonus shrinks. No dice are needed.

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
check('each once first', lambda: [choose([0, 0, 0], t, 3) for t in ([0, 0, 0], [1, 0, 0], [1, 1, 0])], [0, 1, 2])
check('little known beats a little better', lambda: choose([0.5, 0.52], [10, 1000], 1010), 0)
check('well known, the better one', lambda: choose([0.3, 0.7], [1000, 1000], 2000), 1)
check('the bad one is soon left alone', lambda: play(3000)[1][0] < 150)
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

# What is a place worth?
Now what you do changes **where you are**. On this map one corner pays 1, and a pit costs 1. No other place pays anything. And yet a place beside the goal is worth something: from there it is one step.

`worth(place) = the best over all steps of: its reward + 0.9 · worth(where it leads)`

The 0.9 says that later is worth less than now. Begin with zeros, and apply the rule to all places, over and over. Worth flows out from the goal. This is **value iteration**.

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
Now walking is easy: always to the neighbour that is worth most.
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

# Without a map
Value iteration needs the map. A robot in a new house has none. It only knows: I was here, did this, got so much, and now I am there.

**Q-learning** keeps a number for each step at each place: `Q[place][step]`. After every step it moves that number a little towards what it has just learned:

`Q += 0.5 · (reward + 0.9 · the best Q of the new place - Q)`

At first it stumbles about. The chart shows how many steps it takes to the goal, try after try.

> **Try it.** Write that line.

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

# Do more of what worked
Another way learns no worths at all. It keeps the chances of what to do, and changes **them**: whatever was followed by a good reward becomes likelier. This is a **policy gradient**.

For a softmax, the slope for option i is `(1 if i was done, else 0) - its chance`. Times the reward.

Better still, times **reward less the usual reward**. Then a result that is only average changes nothing, and one below it makes the deed less likely.

> **Try it.** Write the line that changes the scores.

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
A cleaning robot gets a point for each bit of dirt it picks up. It learns to tip its bin out, and pick it up again. It does just what it was paid for. This is called **reward hacking**, and it happens to the best.

Here you pay a robot on a line of places. The goal is at place 5. To help it, you give a point for every step to the right. Look what it makes of that.

What is paid should be **getting nearer**, with the same taken back for going away. Then going to and fro comes to nothing.

> **Try it.** Write `pay(a, b)` so that the best plan of 12 steps ends at the goal.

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
check('to and fro comes to nothing', lambda: pay(3, 4) + pay(4, 3), 0)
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
