workspace: uncertain | Reasoning under uncertainty
project: unc1 | 1 · Reasoning under uncertainty
joins: prob | Probability and statistics

# A net of causes
## Arrows from cause to effect
Some things cause others. Draw each as a node, with an arrow from each cause to its effect. That is a **Bayesian network**. The causes of a node are its **parents**. Each node keeps one small table: the chance that it is true, for each way its parents can be.

The smallest net has two nodes. The bus is late with chance 0.3. You run for your train with chance 0.9 when it is late, and 0.2 when it is not.

```diagram
across
title: The smallest net: whether the bus is late changes how likely you are to run
late[The bus is late: 0.3]:::0 -- 0.9 if late, 0.2 if not --> run[You run for the train]:::1
```

The chance of a whole world, each node true or false, is a product: each node's chance given its parents. A node that is false counts `1 - p`. So the bus on time and you running is 0.7 × 0.2.

Run the example: the four worlds of the bus, each a product. `{late!s:5}` prints `late` as text, five letters wide.

```python example bus.py
LATE = 0.3
RUN = {True: 0.9, False: 0.2}      # the chance you run, given whether the bus is late

total = 0.0
for late in (True, False):
    for run in (True, False):
        p_late = LATE if late else 1 - LATE
        p_run = RUN[late] if run else 1 - RUN[late]
        total += p_late * p_run
        print(f'late {late!s:5}  run {run!s:5}  {p_late:.1f} x {p_run:.1f} = {p_late * p_run:.2f}')
print('the four together:', round(total, 6))
```

## A plant on a balcony
Now a net of five. A plant has wilted. Perhaps its soil is dry. The soil dries when the gardener is away, or in a heatwave, or both. And in a heatwave the neighbour talks of nothing else.

```diagram
title: The plant's net: an arrow from each cause to what it causes, and the size of each node's table
away[Gardener away: 1 number]:::0 --> dry[Soil dry: 4 rows]:::2
heat[Heatwave: 1 number]:::1 --> dry
heat --> news[Talk of heat: 2 rows]:::1
dry --> wilt[Plant wilted: 2 rows]:::3
```


`dry` has two parents, so its table has four rows. `away` has none, so one number: `{(): 0.2}` in the program, where the key `()` stands for no parents. A world's chance is still one product, now of five numbers.

**In practice.** Nets like this suggest which illness fits the symptoms, or which part of a machine most likely failed. One, called Pathfinder, helped doctors tell apart some sixty diseases of the lymph nodes.

> **Try it.** Write `joint(world)`: the chance of one whole world, as a product over the nodes.

```python start net.py
import itertools

# Each node: its parents, and the chance it is true for each way the parents can be.
NET = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 0.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6,
                               (False, True): 0.7, (False, False): 0.05}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['heat'], {(True,): 0.9, (False,): 0.05}),
}


def chance_of(name, value, world):
    """The chance that name has this value, given what its parents are in world."""
    parents, table = NET[name]
    p = table[tuple(world[one] for one in parents)]
    return p if value else 1 - p


def joint(world):
    """The chance of a whole world: every node true or false."""
    return 1.0


WORLDS = [dict(zip(NET, values)) for values in itertools.product([True, False], repeat=len(NET))]
calm = {'away': False, 'heat': False, 'dry': False, 'wilt': False, 'news': False}
print('all is well:          ', joint(calm))
wilted = {'away': True, 'heat': False, 'dry': True, 'wilt': True, 'news': False}
print('away, dry and wilted: ', joint(wilted))
print('@bars worlds', [round(joint(world), 4) for world in WORLDS])
print('all 32 worlds together:', round(sum(joint(world) for world in WORLDS), 6))
```
```python tests
_calm = {'away': False, 'heat': False, 'dry': False, 'wilt': False, 'news': False}
check('all is well', lambda: joint(_calm), 0.8 * 0.9 * 0.95 * 0.9 * 0.95)
check('away, dry and wilted', lambda: joint({'away': True, 'heat': False, 'dry': True, 'wilt': True, 'news': False}), 0.2 * 0.9 * 0.6 * 0.8 * 0.95)
check('a heatwave nobody mentions', lambda: joint({'away': False, 'heat': True, 'dry': True, 'wilt': False, 'news': False}), 0.8 * 0.1 * 0.7 * 0.2 * 0.1)
check('every world together', lambda: sum(joint(world) for world in WORLDS), 1.0)
```
```done
Five small tables, and you can give the chance of any of the 32 worlds. Most of the bars are tiny: most worlds are rare.
```
```python answer
import itertools

NET = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 0.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6,
                               (False, True): 0.7, (False, False): 0.05}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['heat'], {(True,): 0.9, (False,): 0.05}),
}


def chance_of(name, value, world):
    parents, table = NET[name]
    p = table[tuple(world[one] for one in parents)]
    return p if value else 1 - p


def joint(world):
    out = 1.0
    for name in NET:
        out *= chance_of(name, world[name], world)
    return out


WORLDS = [dict(zip(NET, values)) for values in itertools.product([True, False], repeat=len(NET))]
```

## What the arrows leave out
A table of every world would need 32 chances. Since they add up to 1, the last one follows from the rest: 31 numbers. The net needs 1 + 1 + 4 + 2 + 2 = 10.

The saving comes from what is **not** drawn. No arrow goes from the heat to the wilting: once you know whether the soil is dry, the heat tells the plant nothing more. Each node needs one number for each way its parents can be: two to the power of how many parents it has.

The saving grows fast. A chain of 20 nodes, one parent each after the first, needs 39 numbers. A table of its worlds needs more than a million.

> **Then.** Write `numbers(net)`, how many numbers its tables hold, and `full(net)`, how many a table of every world needs: 31 for the plant.

```python start count.py on
def numbers(net):
    """How many numbers the net's tables hold."""
    return 0


def full(net):
    """How many numbers a table of every world would need."""
    return 0


CHAIN = {'n0': ([], {(): 0.5})}
for i in range(1, 20):
    CHAIN[f'n{i}'] = ([f'n{i - 1}'], {(True,): 0.9, (False,): 0.2})
print('the plant:     ', numbers(NET), 'against', full(NET))
print('a chain of 20: ', numbers(CHAIN), 'against', full(CHAIN))
```
```python tests
_rows = {(a, b, c): 0.5 for a in (True, False) for b in (True, False) for c in (True, False)}
_three = {'a': ([], {(): 0.5}), 'b': ([], {(): 0.5}), 'c': ([], {(): 0.5}), 'd': (['a', 'b', 'c'], _rows)}
check('the plant', lambda: numbers(NET), 10)
check('every world of the plant', lambda: full(NET), 31)
check('a node with three parents', lambda: numbers(_three), 11)
check('every world of four nodes', lambda: full(_three), 15)
check('a chain of 20', lambda: (numbers(CHAIN), full(CHAIN)), (39, 2 ** 20 - 1))
```
```done
39 against 1,048,575. A net is a full table of chances, written down by what each thing depends on.
```
```python answer
import itertools

NET = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 0.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6,
                               (False, True): 0.7, (False, False): 0.05}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['heat'], {(True,): 0.9, (False,): 0.05}),
}


def chance_of(name, value, world):
    parents, table = NET[name]
    p = table[tuple(world[one] for one in parents)]
    return p if value else 1 - p


def joint(world):
    out = 1.0
    for name in NET:
        out *= chance_of(name, world[name], world)
    return out


WORLDS = [dict(zip(NET, values)) for values in itertools.product([True, False], repeat=len(NET))]


def numbers(net):
    return sum(2 ** len(parents) for parents, _ in net.values())


def full(net):
    return 2 ** len(net) - 1


CHAIN = {'n0': ([], {(): 0.5})}
for i in range(1, 20):
    CHAIN[f'n{i}'] = ([f'n{i - 1}'], {(True,): 0.9, (False,): 0.2})
```

## A net typed in a hurry
A net is only as good as its tables, and a table is easy to get wrong. Three things must hold for every node:

- it has a row for each way its parents can be, and no other rows. `itertools.product([True, False], repeat=2)` gives every way two parents can be, each as a row is written: `(True, True)`, `(True, False)` and on;
- each chance is from 0 to 1, both ends allowed;
- each parent is a node that comes **before** it in the net, so that a world can be built in order, parents first.

`BROKEN` breaks each rule once. Its faults are hard to see by eye, and `joint` would not notice most of them: it would give wrong numbers without a word.

> **Then.** Write `faulty(net)`: the names of the nodes that break a rule, in alphabetical order.

```python start faults.py on
def faulty(net):
    """The names of the nodes whose table breaks a rule, sorted."""
    return []


BROKEN = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 1.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6, (False, True): 0.7}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['late'], {(True,): 0.9, (False,): 0.05}),
    'late': ([], {(): 0.3}),
}
print('the plant:', faulty(NET))
print('in a hurry:', faulty(BROKEN))
```
```python tests
check('the plant is sound', lambda: faulty(NET), [])
check('in a hurry', lambda: faulty(BROKEN), ['dry', 'heat', 'news'])
check('sure things are allowed', lambda: faulty({'a': ([], {(): 1.0}), 'b': (['a'], {(True,): 0.0, (False,): 1.0})}), [])
check('a chance below 0', lambda: faulty({'a': ([], {(): -0.1})}), ['a'])
check('four rows, but the wrong four', lambda: faulty({'a': ([], {(): 0.5}), 'b': ([], {(): 0.5}), 'c': (['a', 'b'], {(True, True): 0.5, (True, False): 0.5, (False, True): 0.5, (True,): 0.5})}), ['c'])
check('a row too many', lambda: faulty({'a': ([], {(): 0.5}), 'b': (['a'], {(True,): 0.5, (False,): 0.5, (): 0.5})}), ['b'])
check('a parent named after its child', lambda: faulty({'b': (['a'], {(True,): 0.5, (False,): 0.5}), 'a': ([], {(): 0.5})}), ['b'])
check('a parent that is not there', lambda: faulty({'b': (['z'], {(True,): 0.5, (False,): 0.5})}), ['b'])
```
```done
A missing row would have stopped `joint` only in a world that needed it; a chance of 1.1 would never have stopped it. Checking a net before it is used is cheap.
```
```python answer
import itertools

NET = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 0.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6,
                               (False, True): 0.7, (False, False): 0.05}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['heat'], {(True,): 0.9, (False,): 0.05}),
}


def chance_of(name, value, world):
    parents, table = NET[name]
    p = table[tuple(world[one] for one in parents)]
    return p if value else 1 - p


def joint(world):
    out = 1.0
    for name in NET:
        out *= chance_of(name, world[name], world)
    return out


WORLDS = [dict(zip(NET, values)) for values in itertools.product([True, False], repeat=len(NET))]


def faulty(net):
    wrong = []
    names = list(net)
    for at, (name, (parents, table)) in enumerate(net.items()):
        rows = set(itertools.product([True, False], repeat=len(parents)))
        early = all(one in names[:at] for one in parents)
        chances = all(0 <= p <= 1 for p in table.values())
        if set(table) != rows or not early or not chances:
            wrong.append(name)
    return sorted(wrong)


BROKEN = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 1.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6, (False, True): 0.7}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['late'], {(True,): 0.9, (False,): 0.05}),
    'late': ([], {(): 0.3}),
}
```

# Ask the net
## Add up the worlds that fit
You saw somebody run for the train. How likely is it that the bus was late? That is a **conditional chance**, the one Probability for ML says with "given": late, given that somebody ran. Of all the chance in the worlds where somebody ran, it is the share in which the bus was late as well.

So go through every world that fits what you know, and add up their joint chances. Add up separately those in which the question holds too. Divide this second sum by the first. That is **inference by enumeration**.

```diagram
across
title: Inference by enumeration: keep the worlds that fit, add up twice, divide
all[Every world]:::7 -- keep what fits --> fit[The worlds that fit what you know]:::0
fit -- add up all --> total(Their chance):::0
fit -- add up where the question holds --> part(The question's chance):::2
part --> answer[The question's chance divided by theirs]:::3
total --> answer
```

Run the example: the bus's four worlds again, asked a question.

```python example why.py
# (late, run): the chance of each world, from the bus's net
WORLDS = {(True, True): 0.27, (True, False): 0.03, (False, True): 0.14, (False, False): 0.56}

ran = {world: p for world, p in WORLDS.items() if world[1]}
total = sum(ran.values())
late = sum(p for (was_late, _), p in ran.items() if was_late)
print('the worlds where somebody ran:', ran)
print('late and ran:', late, '  of all who ran:', round(total, 2))
print('so, given that somebody ran, late with chance', round(late / total, 3))
```

## Ask the plant's net
Before the run, the bus was late three times in ten; after it, two times in three. Evidence flows up the arrows as well as down.

The division is the step people forget. Without it you have the chance of both together, 0.27, which is small only because running is rare.

**In practice.** Enumeration is exact, and slow: it visits every world. Programs that ask nets of hundreds of nodes share sums between worlds, which is called variable elimination, or draw samples, as the next lesson does.

> **Try it.** Write `ask(query, evidence)`: the chance that `query` is true, given `evidence`, a dictionary of what is known.

```python start ask.py
import itertools

NET = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 0.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6,
                               (False, True): 0.7, (False, False): 0.05}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['heat'], {(True,): 0.9, (False,): 0.05}),
}


def chance_of(name, value, world):
    parents, table = NET[name]
    p = table[tuple(world[one] for one in parents)]
    return p if value else 1 - p


def joint(world):
    out = 1.0
    for name in NET:
        out *= chance_of(name, world[name], world)
    return out


WORLDS = [dict(zip(NET, values)) for values in itertools.product([True, False], repeat=len(NET))]


def ask(query, evidence):
    """The chance that query is true, given evidence, such as {'wilt': True}."""
    return 0.0


print('             before   once it wilted')
for name in NET:
    print(f'{name:10} {ask(name, {}):8.4f} {ask(name, {"wilt": True}):12.4f}')
```
```python tests
check('nothing known', lambda: ask('away', {}), 0.2)
check('the soil, once it wilted', lambda: round(ask('dry', {'wilt': True}), 4), 0.6917)
check('the gardener, once it wilted', lambda: round(ask('away', {'wilt': True}), 4), 0.4299)
check('the heat, once the neighbour spoke', lambda: round(ask('heat', {'news': True}), 4), 0.6667)
check('what is known is sure', lambda: ask('wilt', {'wilt': True}), 1.0)
check('what is known to be false', lambda: ask('dry', {'dry': False, 'wilt': True}), 0.0)
```
```done
A wilted plant more than doubles the chance that the gardener is away, from 0.2 to 0.43.
```
```python answer
import itertools

NET = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 0.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6,
                               (False, True): 0.7, (False, False): 0.05}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['heat'], {(True,): 0.9, (False,): 0.05}),
}


def chance_of(name, value, world):
    parents, table = NET[name]
    p = table[tuple(world[one] for one in parents)]
    return p if value else 1 - p


def joint(world):
    out = 1.0
    for name in NET:
        out *= chance_of(name, world[name], world)
    return out


WORLDS = [dict(zip(NET, values)) for values in itertools.product([True, False], repeat=len(NET))]


def ask(query, evidence):
    fits = [world for world in WORLDS
            if all(world[name] == value for name, value in evidence.items())]
    total = sum(joint(world) for world in fits)
    return sum(joint(world) for world in fits if world[query]) / total
```

## A second reason for the same thing
The plant has wilted, and you suspect the gardener. Then the neighbour talks of a heatwave. Does that make it **more** or **less** likely that the gardener is away?

And before anybody has looked at the plant, would the neighbour's news change anything about the gardener? Last, the news has come: does the wilting then make the heatwave more or less likely?

Decide each before you run anything. Write `'+'`, `'-'` or `'0'` in `GUESS` for each of the three. Then write `shift(query, evidence, more)`: how much the chance of `query` moves when `more` is added to what is known.

> **Then.** Fill in `GUESS`, then write `shift`, and run it to see whether you were right.

```python start away.py on
GUESS = {
    'away, when the news comes after the wilting': None,
    'away, when the news comes alone': None,
    'heat, when the wilting comes after the news': None,
}


def shift(query, evidence, more):
    """How much the chance of query moves when more is added to evidence."""
    return 0.0


print(round(shift('away', {'wilt': True}, {'news': True}), 4))
print(round(shift('away', {}, {'news': True}), 4))
print(round(shift('heat', {'news': True}, {'wilt': True}), 4))
```
```python tests
_sign = lambda x: '0' if abs(x) < 1e-9 else ('+' if x > 0 else '-')
check('every guess made', lambda: all(GUESS[one] in ('+', '-', '0') for one in GUESS))
check('the news after the wilting', lambda: round(shift('away', {'wilt': True}, {'news': True}), 4), -0.1495)
check('the news alone', lambda: round(shift('away', {}, {'news': True}), 9), 0.0)
check('the wilting after the news', lambda: round(shift('heat', {'news': True}, {'wilt': True}), 4), 0.1883)
check('your first guess', lambda: GUESS['away, when the news comes after the wilting'] == _sign(shift('away', {'wilt': True}, {'news': True})))
check('your second guess', lambda: GUESS['away, when the news comes alone'] == _sign(shift('away', {}, {'news': True})))
check('your third guess', lambda: GUESS['heat, when the wilting comes after the news'] == _sign(shift('heat', {'news': True}, {'wilt': True})))
```
```done
This is called **explaining away**. Alone, the heat and the gardener have nothing to do with each other. Once their shared effect is seen, they compete: a heatwave explains the wilting, so the gardener is needed less.
```
```python answer
import itertools

NET = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 0.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6,
                               (False, True): 0.7, (False, False): 0.05}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['heat'], {(True,): 0.9, (False,): 0.05}),
}


def chance_of(name, value, world):
    parents, table = NET[name]
    p = table[tuple(world[one] for one in parents)]
    return p if value else 1 - p


def joint(world):
    out = 1.0
    for name in NET:
        out *= chance_of(name, world[name], world)
    return out


WORLDS = [dict(zip(NET, values)) for values in itertools.product([True, False], repeat=len(NET))]


def ask(query, evidence):
    fits = [world for world in WORLDS
            if all(world[name] == value for name, value in evidence.items())]
    total = sum(joint(world) for world in fits)
    return sum(joint(world) for world in fits if world[query]) / total


GUESS = {
    'away, when the news comes after the wilting': '-',
    'away, when the news comes alone': '0',
    'heat, when the wilting comes after the news': '+',
}


def shift(query, evidence, more):
    return ask(query, {**evidence, **more}) - ask(query, evidence)
```

## Visit fewer worlds
`ask` goes through all 32 worlds and throws away those that do not fit. With two things known, only 8 fit. The other 24 were looked at for nothing, and in a net of 30 nodes that waste is most of the work.

Build only the worlds that fit: go through the values of the nodes that are **not** known, and fill in the known ones. Then work out each world's joint chance once, and use it for both sums.

What the net said as each thing came to be known, from the lessons so far:

| What is known | Gardener away | Heatwave |
|---|---:|---:|
| nothing | 0.20 | 0.10 |
| the plant wilted | 0.43 | 0.25 |
| wilted, and talk of heat | 0.28 | 0.86 |
| wilted, and no talk of heat | 0.48 | 0.03 |

The program below counts how often `joint` is called. Calling it twice for one world counts twice.

> **Then.** Change `ask` so that it calls `joint` once for each world that fits, and no more.

```python start fewer.py on
CALLS = [0]
_joint = joint


def joint(world):
    CALLS[0] += 1
    return _joint(world)


for evidence in ({}, {'wilt': True}, {'wilt': True, 'news': True}):
    CALLS[0] = 0
    chance = ask('away', evidence)
    print(f'{chance:.4f} after {CALLS[0]} calls, given {evidence}')
```
```python tests
def _counted(query, evidence):
    CALLS[0] = 0
    chance = ask(query, evidence)
    return round(chance, 4), CALLS[0]


check('nothing known: every world', lambda: _counted('dry', {}), (0.219, 32))
check('one thing known', lambda: _counted('away', {'wilt': True}), (0.4299, 16))
check('two things known', lambda: _counted('away', {'wilt': True, 'news': True}), (0.2804, 8))
check('all but one known', lambda: _counted('heat', {'away': True, 'dry': True, 'wilt': True, 'news': True}), (0.76, 2))
```
```done
Each thing known halves the work. Enumeration still doubles with every node that is not known, which is why the next lesson stops counting worlds and starts drawing them.
```
```python answer
import itertools

NET = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 0.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6,
                               (False, True): 0.7, (False, False): 0.05}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['heat'], {(True,): 0.9, (False,): 0.05}),
}


def chance_of(name, value, world):
    parents, table = NET[name]
    p = table[tuple(world[one] for one in parents)]
    return p if value else 1 - p


def _joint(world):
    out = 1.0
    for name in NET:
        out *= chance_of(name, world[name], world)
    return out


CALLS = [0]


def joint(world):
    CALLS[0] += 1
    return _joint(world)


def ask(query, evidence):
    hidden = [name for name in NET if name not in evidence]
    yes = total = 0.0
    for values in itertools.product([True, False], repeat=len(hidden)):
        world = {**evidence, **dict(zip(hidden, values))}
        p = joint(world)
        total += p
        if world[query]:
            yes += p
    return yes / total
```

# Ask by drawing
## Let chance play the net
Enumeration visits every world, and a net of 50 nodes has more worlds than anyone can visit. So let chance play the net instead, many times, and count.

Go through the nodes in order, parents first. Give each one its value by a draw: true when `rng.random()` is below its chance, given what its parents were just given. Here `rng = random.Random(0)` is Python's own maker of such numbers, from 0 up to 1, begun from the seed 0. The world you end with is a **sample**, and each world comes up as often as the net says it happens.

Run the example: the bus and the runner, drawn. The exact chance that somebody runs is 0.27 + 0.14 = 0.41. `ran += run` counts the runs, since Python adds True as 1 and False as 0.

```python example draws.py
import random

rng = random.Random(0)
ran = 0
for n in range(1, 10001):
    late = rng.random() < 0.3
    run = rng.random() < (0.9 if late else 0.2)
    ran += run
    if n % 100 == 0:
        print('@line share-who-ran', n, ran / n)
print('after 10,000 draws:', ran / 10000, '  exactly: 0.41')
```

## Drawing the plant's net
The share wanders at first, then settles near 0.41. Near, not equal: the share is seldom exactly right, and as a rule it comes nearer the more you draw.

In the plant's net, make one draw for each node, in the net's order. Draw 20,000, and the share in which the plant wilted comes near 0.2533, the exact answer.

**In practice.** Estimates made by drawing many samples are called Monte Carlo methods. They are used where exact sums are out of reach: in physics, in pricing risk, and in nets far larger than this one.

> **Try it.** Write `sample(rng)`: one world, drawn in the net's order with one `rng.random()` for each node.

```python start sample.py
import itertools
import random

NET = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 0.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6,
                               (False, True): 0.7, (False, False): 0.05}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['heat'], {(True,): 0.9, (False,): 0.05}),
}


def chance_of(name, value, world):
    parents, table = NET[name]
    p = table[tuple(world[one] for one in parents)]
    return p if value else 1 - p


def ask(query, evidence):
    """The exact answer, by enumeration, to hold the samples against."""
    hidden = [name for name in NET if name not in evidence]
    yes = total = 0.0
    for values in itertools.product([True, False], repeat=len(hidden)):
        world = {**evidence, **dict(zip(hidden, values))}
        p = 1.0
        for name in NET:
            p *= chance_of(name, world[name], world)
        total += p
        yes += p if world[query] else 0
    return yes / total


def sample(rng):
    """One world, drawn node by node, parents first."""
    return {name: False for name in NET}


rng = random.Random(1)
drawn = [sample(rng) for _ in range(20000)]
for name in NET:
    share = sum(world[name] for world in drawn) / len(drawn)
    print(f'{name:6} drawn {share:.4f}   exact {ask(name, {}):.4f}')
```
```python tests
class _Fixed:
    def __init__(self, *values):
        self.values = list(values)

    def random(self):
        return self.values.pop(0) if len(self.values) > 1 else self.values[0]


check('every draw at 0.15', lambda: sample(_Fixed(0.15)), {'away': True, 'heat': False, 'dry': True, 'wilt': True, 'news': False})
check('every draw at 0.5', lambda: sample(_Fixed(0.5)), {'away': False, 'heat': False, 'dry': False, 'wilt': False, 'news': False})
check('draws that make all true', lambda: sample(_Fixed(0.1, 0.05, 0.9, 0.5, 0.5)), {'away': True, 'heat': True, 'dry': True, 'wilt': True, 'news': True})
_rng = random.Random(7)
_drawn = [sample(_rng) for _ in range(20000)]
check('20,000 draws come near the exact chances', lambda: all(abs(sum(w[name] for w in _drawn) / 20000 - ask(name, {})) < 0.015 for name in NET))
```
```done
Each share is within a hundredth or so of the truth, and nothing was summed over all the worlds. That is the whole trick: a net you can draw from is a net you can ask.
```
```python answer
import itertools
import random

NET = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 0.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6,
                               (False, True): 0.7, (False, False): 0.05}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['heat'], {(True,): 0.9, (False,): 0.05}),
}


def chance_of(name, value, world):
    parents, table = NET[name]
    p = table[tuple(world[one] for one in parents)]
    return p if value else 1 - p


def ask(query, evidence):
    hidden = [name for name in NET if name not in evidence]
    yes = total = 0.0
    for values in itertools.product([True, False], repeat=len(hidden)):
        world = {**evidence, **dict(zip(hidden, values))}
        p = 1.0
        for name in NET:
            p *= chance_of(name, world[name], world)
        total += p
        yes += p if world[query] else 0
    return yes / total


def sample(rng):
    world = {}
    for name in NET:
        world[name] = rng.random() < chance_of(name, True, world)
    return world
```

## Throw away what does not fit
To ask with evidence, draw samples and keep only those that agree with all of it. Among those kept, the share in which the query holds is the estimate. This is **rejection sampling**.

Divide by how many were **kept**, not by how many were drawn. And say how many were kept: it tells how far to trust the estimate. Thirty kept samples give an answer good to a tenth or so; five thousand, to a hundredth.

Where none fit, there is nothing to say: give `(None, 0)`, with `None` as the estimate and 0 kept.

> **Then.** Write `rejection(query, evidence, n, rng)`: the estimate, and how many of the `n` samples were kept.

```python start reject.py on
def rejection(query, evidence, n, rng):
    """The share of the kept samples in which query holds, and how many were kept."""
    return 0.0, 0


estimate, kept = rejection('dry', {'wilt': True}, 20000, random.Random(2))
print(f'the soil, once it wilted: {estimate:.4f} from {kept} kept')
print(f'   and exactly: {ask("dry", {"wilt": True}):.4f}')
estimate, kept = rejection('heat', {'news': True, 'wilt': True}, 20000, random.Random(3))
print(f'the heat, once both were seen: {estimate:.4f} from {kept} kept')
print(f'   and exactly: {ask("heat", {"news": True, "wilt": True}):.4f}')
```
```python tests
check('the soil, once it wilted', lambda: abs(rejection('dry', {'wilt': True}, 20000, random.Random(2))[0] - ask('dry', {'wilt': True})) < 0.02)
check('about a quarter are kept', lambda: 4700 < rejection('dry', {'wilt': True}, 20000, random.Random(2))[1] < 5400)
check('all the evidence must fit', lambda: abs(rejection('heat', {'news': True, 'wilt': True}, 20000, random.Random(4))[0] - ask('heat', {'news': True, 'wilt': True})) < 0.03)
check('nothing drawn, nothing to say', lambda: rejection('dry', {'wilt': True}, 0, random.Random(5)), (None, 0))
check('with no evidence, everything is kept', lambda: rejection('away', {}, 1000, random.Random(6))[1], 1000)
```
```done
Three samples in four were drawn and thrown away. That is fine when what you saw is common. The next step looks at what you saw being rare.
```
```python answer
import itertools
import random

NET = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 0.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6,
                               (False, True): 0.7, (False, False): 0.05}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['heat'], {(True,): 0.9, (False,): 0.05}),
}


def chance_of(name, value, world):
    parents, table = NET[name]
    p = table[tuple(world[one] for one in parents)]
    return p if value else 1 - p


def ask(query, evidence):
    hidden = [name for name in NET if name not in evidence]
    yes = total = 0.0
    for values in itertools.product([True, False], repeat=len(hidden)):
        world = {**evidence, **dict(zip(hidden, values))}
        p = 1.0
        for name in NET:
            p *= chance_of(name, world[name], world)
        total += p
        yes += p if world[query] else 0
    return yes / total


def sample(rng):
    world = {}
    for name in NET:
        world[name] = rng.random() < chance_of(name, True, world)
    return world


def rejection(query, evidence, n, rng):
    kept = yes = 0
    for _ in range(n):
        world = sample(rng)
        if all(world[name] == value for name, value in evidence.items()):
            kept += 1
            yes += world[query]
    return (yes / kept if kept else None), kept
```

## Weigh instead of throwing away
Now a rarer sight: the soil is dry, yet the plant has **not** wilted, and the neighbour talks of heat. That comes about 15 times in a thousand. Of 2,000 samples, rejection keeps some 30.

**Likelihood weighting** keeps every sample. Draw the nodes as before, but give each known node its known value instead of a draw. Then multiply the sample's **weight**, which begins at 1, by the chance that node had of being so. A sample that needed unlikely evidence counts for little.

The estimate is the weight of the samples in which the query holds, over the weight of all of them. Two mistakes give answers that look fine: counting each sample as 1, and dividing by `n`.

> **Then.** Write `weighted(query, evidence, n, rng)`.

```python start weigh.py on
RARE = {'dry': True, 'wilt': False, 'news': True}


def weighted(query, evidence, n, rng):
    """The weight of the samples in which query holds, over the weight of all of them."""
    return 0.0


print(f'the heat: weighted {weighted("heat", RARE, 2000, random.Random(8)):.4f}')
print(f'   and exactly: {ask("heat", RARE):.4f}')
estimate, kept = rejection('heat', RARE, 2000, random.Random(8))
print(f'rejection kept {kept} of 2000, and says {estimate:.4f}')
```
```python tests
RARE = {'dry': True, 'wilt': False, 'news': True}
check('the heat, given the rare sight', lambda: abs(weighted('heat', RARE, 4000, random.Random(9)) - ask('heat', RARE)) < 0.025)
check('the gardener, given the rare sight', lambda: abs(weighted('away', RARE, 8000, random.Random(10)) - ask('away', RARE)) < 0.05)
check('common evidence too', lambda: abs(weighted('dry', {'wilt': True}, 8000, random.Random(11)) - ask('dry', {'wilt': True})) < 0.02)
check('the soil, once the plant was seen to be fine', lambda: abs(weighted('dry', {'wilt': False}, 8000, random.Random(14)) - ask('dry', {'wilt': False})) < 0.02)
check('no evidence, all weights 1', lambda: abs(weighted('away', {}, 8000, random.Random(12)) - 0.2) < 0.02)
check('what is known is sure', lambda: weighted('dry', RARE, 100, random.Random(13)), 1.0)
```
```done
Every sample was used, and the known nodes were never left to chance. The weights did what throwing away did: they made samples that fit the evidence badly count less.
```
```python answer
import itertools
import random

NET = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 0.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6,
                               (False, True): 0.7, (False, False): 0.05}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['heat'], {(True,): 0.9, (False,): 0.05}),
}


def chance_of(name, value, world):
    parents, table = NET[name]
    p = table[tuple(world[one] for one in parents)]
    return p if value else 1 - p


def ask(query, evidence):
    hidden = [name for name in NET if name not in evidence]
    yes = total = 0.0
    for values in itertools.product([True, False], repeat=len(hidden)):
        world = {**evidence, **dict(zip(hidden, values))}
        p = 1.0
        for name in NET:
            p *= chance_of(name, world[name], world)
        total += p
        yes += p if world[query] else 0
    return yes / total


def sample(rng):
    world = {}
    for name in NET:
        world[name] = rng.random() < chance_of(name, True, world)
    return world


def rejection(query, evidence, n, rng):
    kept = yes = 0
    for _ in range(n):
        world = sample(rng)
        if all(world[name] == value for name, value in evidence.items()):
            kept += 1
            yes += world[query]
    return (yes / kept if kept else None), kept


RARE = {'dry': True, 'wilt': False, 'news': True}


def weighted(query, evidence, n, rng):
    yes = total = 0.0
    for _ in range(n):
        world, weight = {}, 1.0
        for name in NET:
            if name in evidence:
                world[name] = evidence[name]
                weight *= chance_of(name, world[name], world)
            else:
                world[name] = rng.random() < chance_of(name, True, world)
        total += weight
        if world[query]:
            yes += weight
    return yes / total
```
```python fails known-false-weighed-as-true
import itertools
import random

NET = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 0.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6,
                               (False, True): 0.7, (False, False): 0.05}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['heat'], {(True,): 0.9, (False,): 0.05}),
}


def chance_of(name, value, world):
    parents, table = NET[name]
    p = table[tuple(world[one] for one in parents)]
    return p if value else 1 - p


def ask(query, evidence):
    hidden = [name for name in NET if name not in evidence]
    yes = total = 0.0
    for values in itertools.product([True, False], repeat=len(hidden)):
        world = {**evidence, **dict(zip(hidden, values))}
        p = 1.0
        for name in NET:
            p *= chance_of(name, world[name], world)
        total += p
        yes += p if world[query] else 0
    return yes / total


def weighted(query, evidence, n, rng):
    yes = total = 0.0
    for _ in range(n):
        world, weight = {}, 1.0
        for name in NET:
            p = chance_of(name, True, world)
            if name in evidence:
                world[name] = evidence[name]
                weight *= p
            else:
                world[name] = rng.random() < p
        total += weight
        if world[query]:
            yes += weight
    return yes / total
```

## The same budget, twice
One estimate says little about a method. Run each method 30 times, each with 2,000 samples and a seed of its own, and see how far its answers spread.

Write `spread(estimate)`. It is given a function that takes an `rng` and returns one estimate. Call it with `random.Random(seed)` for the seeds 0 to 29, and return the standard deviation of the 30 answers: the root of their mean squared distance from their mean.

Before you run it: how many times wider do you think rejection's spread will be?

Or first watch one run of each, side by side on the same budget:

```sim
// Two ways to ask the plant's net by drawing, with the same samples each step: is the gardener away, given dry soil, a plant that has
// not wilted, and talk of heat? Watch rejection keep only the few samples that fit and wander, while weighting keeps them all and settles
// on the dashed line, the answer found by adding up every world.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'each', kind: 'number', default: 20, range: [5, 200, 5], says: 'How many samples are drawn at each step' }],
        measures: [{ name: 'rejection' }, { name: 'weighting' }, { name: 'kept' }],
      },
      init: (params, seed) => ({ random: seed, each: params.each, drawnSoFar: 0, kept: 0, keptAway: 0, weight: 0, weightAway: 0, trail: [] }),
      step(state) {
        let random = state.random;
        const flip = (p) => {
          const [x, next] = drawn(random);
          random = next;
          return x < p;
        };
        let { kept, keptAway, weight, weightAway } = state;
        for (let n = 0; n < state.each; n += 1) {
          // Rejection: draw every node, and keep the sample only where it fits.
          const away = flip(0.2);
          const heat = flip(0.1);
          const dry = flip(away ? (heat ? 0.95 : 0.6) : heat ? 0.7 : 0.05);
          const wilt = flip(dry ? 0.8 : 0.1);
          const news = flip(heat ? 0.9 : 0.05);
          if (dry && !wilt && news) (kept += 1), (keptAway += away ? 1 : 0);
          // Weighting: draw only what is not known, and weigh by the chance of what is.
          const away2 = flip(0.2);
          const heat2 = flip(0.1);
          const w = (away2 ? (heat2 ? 0.95 : 0.6) : heat2 ? 0.7 : 0.05) * (1 - 0.8) * (heat2 ? 0.9 : 0.05);
          weight += w;
          weightAway += away2 ? w : 0;
        }
        const point = [kept ? keptAway / kept : null, weight ? weightAway / weight : null];
        return { ...state, random, kept, keptAway, weight, weightAway, drawnSoFar: state.drawnSoFar + state.each, trail: [...state.trail, point].slice(-400) };
      },
      measures: (state) => ({ rejection: state.kept ? state.keptAway / state.kept : 0, weighting: state.weight ? state.weightAway / state.weight : 0, kept: state.kept }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const exact = 0.3012;
        const top = 20;
        const floor = view.height - 40;
        const y = (p) => floor - (floor - top) * p;
        c.strokeStyle = view.look.line;
        c.setLineDash([5, 5]);
        c.beginPath();
        c.moveTo(12, y(exact));
        c.lineTo(view.width - 12, y(exact));
        c.stroke();
        c.setLineDash([]);
        const n = Math.max(state.trail.length, 2);
        [0, 1].forEach((which) => {
          c.strokeStyle = view.look.inks[which];
          c.lineWidth = 2;
          c.beginPath();
          let begun = false;
          state.trail.forEach((point, at) => {
            if (point[which] === null) return;
            const x = 12 + ((view.width - 24) * at) / (n - 1);
            if (begun) c.lineTo(x, y(point[which]));
            else c.moveTo(x, y(point[which]));
            begun = true;
          });
          c.stroke();
        });
        c.font = '13px sans-serif';
        c.fillStyle = view.look.inks[0];
        c.fillText(`rejection, from ${state.kept} kept`, 12, view.height - 22);
        c.fillStyle = view.look.inks[1];
        c.fillText(`weighting, from all ${state.drawnSoFar}`, 12, view.height - 6);
      },
      says: (state) => `${state.drawnSoFar} samples each: rejection kept ${state.kept}.`,
    },
  },
  { title: 'Throwing away, or weighing', steps: 100, rate: 10, charts: ['rejection', 'weighting'] },
);
```

> **Further.** Write `spread`, and look at the dots: one row for each method.

```python start spread.py on
def spread(estimate):
    """The standard deviation of estimate(random.Random(seed)) over the seeds 0 to 29."""
    return 0.0


by_rejection = lambda rng: rejection('heat', RARE, 2000, rng)[0]
by_weight = lambda rng: weighted('heat', RARE, 2000, rng)
for seed in range(30):
    print('@dot estimates/rejection', seed, by_rejection(random.Random(seed)))
    print('@dot estimates/weighting', seed, by_weight(random.Random(seed)))
print('rejection spreads', round(spread(by_rejection), 4))
print('weighting spreads', round(spread(by_weight), 4))
```
```python tests
check('the same answer each time has no spread', lambda: spread(lambda rng: 0.5), 0.0)
check('a coin of 0 or 1, by seed', lambda: round(spread(lambda rng: float(rng.random() < 0.5)), 6), round((lambda v: (sum((x - sum(v) / 30) ** 2 for x in v) / 30) ** 0.5)([float(random.Random(s).random() < 0.5) for s in range(30)]), 6))
check('rejection, on the rare sight', lambda: 0.02 < spread(lambda rng: rejection('heat', RARE, 2000, rng)[0]) < 0.08)
check('weighting is several times steadier', lambda: spread(lambda rng: weighted('heat', RARE, 2000, rng)) < spread(lambda rng: rejection('heat', RARE, 2000, rng)[0]) / 3)
```
```done
Same samples, same seeds, and weighting is about six times steadier. For rejection to match it, it would need about 36 times as many samples: spread falls only with the root of how many you draw.
```
```python answer
import itertools
import random

NET = {
    'away': ([], {(): 0.2}),
    'heat': ([], {(): 0.1}),
    'dry': (['away', 'heat'], {(True, True): 0.95, (True, False): 0.6,
                               (False, True): 0.7, (False, False): 0.05}),
    'wilt': (['dry'], {(True,): 0.8, (False,): 0.1}),
    'news': (['heat'], {(True,): 0.9, (False,): 0.05}),
}


def chance_of(name, value, world):
    parents, table = NET[name]
    p = table[tuple(world[one] for one in parents)]
    return p if value else 1 - p


def ask(query, evidence):
    hidden = [name for name in NET if name not in evidence]
    yes = total = 0.0
    for values in itertools.product([True, False], repeat=len(hidden)):
        world = {**evidence, **dict(zip(hidden, values))}
        p = 1.0
        for name in NET:
            p *= chance_of(name, world[name], world)
        total += p
        yes += p if world[query] else 0
    return yes / total


def sample(rng):
    world = {}
    for name in NET:
        world[name] = rng.random() < chance_of(name, True, world)
    return world


def rejection(query, evidence, n, rng):
    kept = yes = 0
    for _ in range(n):
        world = sample(rng)
        if all(world[name] == value for name, value in evidence.items()):
            kept += 1
            yes += world[query]
    return (yes / kept if kept else None), kept


RARE = {'dry': True, 'wilt': False, 'news': True}


def weighted(query, evidence, n, rng):
    yes = total = 0.0
    for _ in range(n):
        world, weight = {}, 1.0
        for name in NET:
            if name in evidence:
                world[name] = evidence[name]
                weight *= chance_of(name, world[name], world)
            else:
                world[name] = rng.random() < chance_of(name, True, world)
        total += weight
        if world[query]:
            yes += weight
    return yes / total


def spread(estimate):
    answers = [estimate(random.Random(seed)) for seed in range(30)]
    mean = sum(answers) / len(answers)
    return (sum((one - mean) ** 2 for one in answers) / len(answers)) ** 0.5
```

# A chain of hours
## What happens next depends on now
A lamp in a shop window is on or off. Each hour, if it is on, it stays on with chance 0.9. If it is off, somebody turns it on with chance 0.5. What happens next depends only on what is so now. A table of such chances, a row for each state, is a **Markov chain**. Each row adds up to 1.

You may not know whether it is on now, only a chance. The chance it is on an hour later adds the two ways there: on and staying on, off and turned on.

```sim
// Sixty lamps, each a Markov chain of its own: on stays on with one chance, off is turned on with another. Watch the share that is on
// climb from none and settle where the chain says, though each lamp goes on flickering.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'stay', kind: 'number', default: 0.9, range: [0.1, 0.99, 0.01], says: 'The chance a lamp that is on stays on for the hour' },
          { name: 'turn', kind: 'number', default: 0.5, range: [0.05, 0.95, 0.05], says: 'The chance a lamp that is off is turned on' },
        ],
        measures: [{ name: 'on' }, { name: 'long run' }],
      },
      init: (params, seed) => ({ lamps: Array.from({ length: 60 }, () => false), random: seed, hour: 0, stay: params.stay, turn: params.turn }),
      step(state) {
        let random = state.random;
        const lamps = state.lamps.map((on) => {
          const [x, next] = drawn(random);
          random = next;
          return on ? x < state.stay : x < state.turn;
        });
        return { ...state, lamps, random, hour: state.hour + 1 };
      },
      measures: (state) => ({ on: state.lamps.filter(Boolean).length / 60, 'long run': state.turn / (1 - state.stay + state.turn) }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const across = 12;
        const size = Math.min((view.width - 24) / across, (view.height - 48 - foot) / 5);
        state.lamps.forEach((on, at) => {
          c.fillStyle = on ? view.look.tints.yellow : view.look.faint;
          c.beginPath();
          c.arc(12 + (at % across + 0.5) * size, 12 + (Math.floor(at / across) + 0.5) * size, size * 0.32, 0, Math.PI * 2);
          c.fill();
        });
        const on = state.lamps.filter(Boolean).length;
        const long = state.turn / (1 - state.stay + state.turn);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = `Hour ${state.hour}: ${on} of 60 on.\nThe chain's long run: ${(long * 100).toFixed(0)} in 100.`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 12 - foot + 17 * at));
      },
      says: (state) => `${state.lamps.filter(Boolean).length} of 60 lamps on after ${state.hour} hours.`,
    },
  },
  { title: 'Sixty lamps settling', steps: 40, rate: 4, charts: ['on', 'long run'] },
);
```

Run the example: the lamp, hour by hour, from off.

```python example lamp.py
on = 0.0
for hour in range(11):
    print('@line lamp-is-on', hour, on)
    print(hour, round(on, 4))
    on = on * 0.9 + (1 - on) * 0.5
```

## The cat's hours
The lamp settles near five in six, wherever it began. A cat is the same with three states: each hour asleep, eating or out. Asleep now, it is still asleep an hour later with chance 0.7.

To find the chance that the cat is out in an hour, take the chance of each state now, times the chance of moving from that state to out, and add them up. Do the same for asleep and for eating.

```diagram
title: The cat's chain: each arrow is the chance of moving in an hour, and what is left of a row is the chance of staying
asleep(Asleep, stays 0.7):::0 -- 0.2 --> eating(Eating, stays 0.1):::1
asleep -- 0.1 --> out(Out, stays 0.5):::2
eating -- 0.5 --> asleep
eating -- 0.4 --> out
out -- 0.3 --> asleep
out -- 0.2 --> eating
```

**In practice.** The model of letters that looks one letter back, in Language models, is a Markov chain on letters. So are simple models of queues, of wear in machines, and of a board game's squares.

> **Try it.** Write `step(dist, chain)`, one hour on, and `after(dist, chain, n)`, `n` hours on.

```python start chain.py
CAT = {
    'asleep': {'asleep': 0.7, 'eating': 0.2, 'out': 0.1},
    'eating': {'asleep': 0.5, 'eating': 0.1, 'out': 0.4},
    'out': {'asleep': 0.3, 'eating': 0.2, 'out': 0.5},
}


def step(dist, chain):
    """The distribution an hour later."""
    return {'asleep': 0.0, 'eating': 0.0, 'out': 0.0}  # placeholder: replace this line


def after(dist, chain, n):
    """The distribution n hours later."""
    return {'asleep': 0.0, 'eating': 0.0, 'out': 0.0}  # placeholder: replace this line


now = {'asleep': 1.0, 'eating': 0.0, 'out': 0.0}
for hour in range(13):
    later = after(now, CAT, hour)
    for state in CAT:
        print(f'@line cat/{state}', hour, later[state])
print(after(now, CAT, 2))
```
```python tests
_asleep = {'asleep': 1.0, 'eating': 0.0, 'out': 0.0}
_round = lambda dist: {state: round(p, 6) for state, p in dist.items()}
check('an hour after sleeping', lambda: _round(step(_asleep, CAT)), {'asleep': 0.7, 'eating': 0.2, 'out': 0.1})
check('half asleep, half out', lambda: _round(step({'asleep': 0.5, 'eating': 0.0, 'out': 0.5}, CAT)), {'asleep': 0.5, 'eating': 0.2, 'out': 0.3})
check('two hours after sleeping', lambda: _round(after(_asleep, CAT, 2)), {'asleep': 0.62, 'eating': 0.18, 'out': 0.2})
check('no hours at all', lambda: _round(after(_asleep, CAT, 0)), _asleep)
check('a light that flips', lambda: [after({'on': 1.0, 'off': 0.0}, {'on': {'on': 0.0, 'off': 1.0}, 'off': {'on': 1.0, 'off': 0.0}}, n)['on'] for n in (1, 2, 3)], [0.0, 1.0, 0.0])
```
```done
The lines flatten within a few hours. Where the cat began matters less and less.
```
```python answer
CAT = {
    'asleep': {'asleep': 0.7, 'eating': 0.2, 'out': 0.1},
    'eating': {'asleep': 0.5, 'eating': 0.1, 'out': 0.4},
    'out': {'asleep': 0.3, 'eating': 0.2, 'out': 0.5},
}


def step(dist, chain):
    out = {state: 0.0 for state in chain}
    for state, p in dist.items():
        for nxt, q in chain[state].items():
            out[nxt] += p * q
    return out


def after(dist, chain, n):
    for _ in range(n):
        dist = step(dist, chain)
    return dist
```
```python answer every-pair-of-states
CAT = {
    'asleep': {'asleep': 0.7, 'eating': 0.2, 'out': 0.1},
    'eating': {'asleep': 0.5, 'eating': 0.1, 'out': 0.4},
    'out': {'asleep': 0.3, 'eating': 0.2, 'out': 0.5},
}


def step(dist, chain):
    return {then: sum(dist[now] * chain[now][then] for now in chain) for then in chain}


def after(dist, chain, n):
    for _ in range(n):
        dist = step(dist, chain)
    return dist
```

## Two hours, by hand
Before the machine does it again, do it once yourself, on paper.

The cat is out now. In an hour, it is somewhere by the row of `out`. In two hours, each of those chances is spread again by its own row, and what lands on each state is added up.

Write the three chances for two hours from now in `BY_HAND`, as numbers you worked out, without calling `step`. They should add up to 1: if they do not, look for a row you used the wrong way round.

> **Then.** Fill in `BY_HAND`, then run it to hold your numbers against `after`.

```python start hand.py on
BY_HAND = {'asleep': 0.0, 'eating': 0.0, 'out': 0.0}

print('by hand ', BY_HAND)
print('by step ', after({'asleep': 0.0, 'eating': 0.0, 'out': 1.0}, CAT, 2))
```
```python tests
_out = after({'asleep': 0.0, 'eating': 0.0, 'out': 1.0}, CAT, 2)
check('they add up to 1', lambda: round(sum(BY_HAND.values()), 6), 1.0)
check('asleep in two hours', lambda: round(BY_HAND['asleep'], 6), round(_out['asleep'], 6))
check('eating in two hours', lambda: round(BY_HAND['eating'], 6), round(_out['eating'], 6))
check('out in two hours', lambda: round(BY_HAND['out'], 6), round(_out['out'], 6))
```
```done
0.46, 0.18 and 0.36. Each is a sum of three products: three ways of getting there. A step of a chain is a table of numbers times a row of numbers, which Linear algebra calls a matrix times a vector.
```
```python answer
CAT = {
    'asleep': {'asleep': 0.7, 'eating': 0.2, 'out': 0.1},
    'eating': {'asleep': 0.5, 'eating': 0.1, 'out': 0.4},
    'out': {'asleep': 0.3, 'eating': 0.2, 'out': 0.5},
}


def step(dist, chain):
    out = {state: 0.0 for state in chain}
    for state, p in dist.items():
        for nxt, q in chain[state].items():
            out[nxt] += p * q
    return out


def after(dist, chain, n):
    for _ in range(n):
        dist = step(dist, chain)
    return dist


BY_HAND = {'asleep': 0.46, 'eating': 0.18, 'out': 0.36}
```

## Where it settles
Run the chain long enough and it forgets where it began. The distribution stops changing: one more step gives the same back. That is the **stationary distribution**, and it is also the share of all its hours the cat spends in each state.

Find it by stepping, from an even start, until no chance moves by more than `1e-12`.

Not every chain settles. A light that is on one hour and off the next flips forever when it starts from on. From an even start it is already settled, at a half each. Still, stop after 10,000 steps whatever happens, and give what you have by then, so that no chain can keep you waiting.

> **Then.** Write `settle(chain)`.

```python start settle.py on
def settle(chain):
    """The distribution that one more step does not change."""
    return {state: 1 / len(chain) for state in chain}


found = settle(CAT)
print('settled:   ', found)
print('a step on: ', step(found, CAT))
```
```python tests
_round = lambda dist: {state: round(p, 6) for state, p in dist.items()}
check('the cat', lambda: _round(settle(CAT)), {'asleep': round(37 / 66, 6), 'eating': round(12 / 66, 6), 'out': round(17 / 66, 6)})
check('a step does not change it', lambda: _round(step(settle(CAT), CAT)), _round(settle(CAT)))
check('a light that flips', lambda: _round(settle({'on': {'on': 0.0, 'off': 1.0}, 'off': {'on': 1.0, 'off': 0.0}})), {'on': 0.5, 'off': 0.5})
check('a state that is never left', lambda: _round(settle({'a': {'a': 0.5, 'b': 0.5}, 'b': {'a': 0.0, 'b': 1.0}})), {'a': 0.0, 'b': 1.0})

_step, _taken = step, [0]


def step(dist, chain):
    _taken[0] += 1
    if _taken[0] > 50000:
        raise RuntimeError('it was still stepping long after 10,000 steps')
    return _step(dist, chain)


_swings = {'a': {'a': 0.0, 'b': 1.0, 'c': 0.0}, 'b': {'a': 0.5, 'b': 0.0, 'c': 0.5}, 'c': {'a': 0.0, 'b': 1.0, 'c': 0.0}}
check('a chain that never settles, not from an even start either, is stopped', lambda: round(sum(settle(_swings).values()), 6), 1.0)
```
```done
The cat is asleep 37 hours in 66, wherever it began. A chain's long run is a fact about the chain alone, which is what the next step uses.
```
```python answer
CAT = {
    'asleep': {'asleep': 0.7, 'eating': 0.2, 'out': 0.1},
    'eating': {'asleep': 0.5, 'eating': 0.1, 'out': 0.4},
    'out': {'asleep': 0.3, 'eating': 0.2, 'out': 0.5},
}


def step(dist, chain):
    out = {state: 0.0 for state in chain}
    for state, p in dist.items():
        for nxt, q in chain[state].items():
            out[nxt] += p * q
    return out


def after(dist, chain, n):
    for _ in range(n):
        dist = step(dist, chain)
    return dist


def settle(chain):
    dist = {state: 1 / len(chain) for state in chain}
    for _ in range(10000):
        nxt = step(dist, chain)
        if max(abs(nxt[state] - dist[state]) for state in chain) < 1e-12:
            return nxt
        dist = nxt
    return dist
```
```python answer every-pair-of-states
CAT = {
    'asleep': {'asleep': 0.7, 'eating': 0.2, 'out': 0.1},
    'eating': {'asleep': 0.5, 'eating': 0.1, 'out': 0.4},
    'out': {'asleep': 0.3, 'eating': 0.2, 'out': 0.5},
}


def step(dist, chain):
    return {then: sum(dist[now] * chain[now][then] for now in chain) for then in chain}


def settle(chain):
    dist = {state: 1 / len(chain) for state in chain}
    steps = 0
    while steps < 10000 and any(abs(p - dist[state]) > 1e-12 for state, p in step(dist, chain).items()):
        dist = step(dist, chain)
        steps += 1
    return dist
```
```python fails no-limit
CAT = {
    'asleep': {'asleep': 0.7, 'eating': 0.2, 'out': 0.1},
    'eating': {'asleep': 0.5, 'eating': 0.1, 'out': 0.4},
    'out': {'asleep': 0.3, 'eating': 0.2, 'out': 0.5},
}


def step(dist, chain):
    return {then: sum(dist[now] * chain[now][then] for now in chain) for then in chain}


def settle(chain):
    dist = {state: 1 / len(chain) for state in chain}
    while True:
        later = step(dist, chain)
        if all(abs(later[state] - dist[state]) <= 1e-12 for state in chain):
            return later
        dist = later
```

## A surfer on links
A small town has five web pages, linked as `LINKS` says. Somebody clicks on and on. With chance `d`, here 0.85, they follow one of the page's links, each as likely. Otherwise they jump to any page, each as likely.

```diagram
across
title: The town's five pages and their links
home(Home):::0 --> bakery(Bakery):::1
home --> market(Market):::2
home --> library(Library):::3
bakery --> home
bakery --> market
market --> home
library --> home
library --> park(Park):::4
park --> library
```

```sim
// Surfers on a town of five pages: each step every surfer follows a link of its page, or with the rest of the chance jumps to any page.
// Watch the share on each page settle: that long run is the page's rank. With no jumps at all, see whether it still settles.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'd', kind: 'number', default: 0.85, range: [0, 1, 0.05], says: 'The chance a surfer follows a link, not a jump' },
          { name: 'surfers', kind: 'number', default: 300, range: [20, 1000, 10], says: 'How many surfers there are' },
        ],
        measures: [{ name: 'home' }, { name: 'market' }, { name: 'park' }],
      },
      init(params, seed) {
        const pages = ['home', 'bakery', 'market', 'library', 'park'];
        const links = { home: [1, 2, 3], bakery: [0, 2], market: [0], library: [0, 4], park: [3] };
        let random = seed;
        const at = [];
        for (let n = 0; n < params.surfers; n += 1) {
          const [x, next] = drawn(random);
          random = next;
          at.push(Math.floor(x * 5));
        }
        return { pages, links, at, random, d: params.d, step: 0 };
      },
      step(state) {
        let random = state.random;
        const at = state.at.map((page) => {
          const [x, next] = drawn(random);
          const [y, after] = drawn(next);
          random = after;
          const out = state.links[state.pages[page]];
          return x < state.d ? out[Math.floor(y * out.length)] : Math.floor(y * 5);
        });
        return { ...state, at, random, step: state.step + 1 };
      },
      measures(state) {
        const share = (page) => state.at.filter((one) => one === page).length / state.at.length;
        return { home: share(0), market: share(2), park: share(4) };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const middle = [view.width / 2, view.height / 2 - 10];
        const round = Math.min(view.width, view.height) * 0.32;
        const place = (page) => [middle[0] + round * Math.sin((page * 2 * Math.PI) / 5), middle[1] - round * Math.cos((page * 2 * Math.PI) / 5)];
        c.strokeStyle = view.look.line;
        c.lineWidth = 1.5;
        state.pages.forEach((name, page) => {
          for (const to of state.links[name]) {
            const [x1, y1] = place(page);
            const [x2, y2] = place(to);
            c.beginPath();
            c.moveTo(x1, y1);
            c.lineTo(x2, y2);
            c.stroke();
          }
        });
        state.pages.forEach((name, page) => {
          const share = state.at.filter((one) => one === page).length / state.at.length;
          const [x, y] = place(page);
          c.fillStyle = view.look.inks[page % view.look.inks.length];
          c.beginPath();
          c.arc(x, y, 8 + 60 * Math.sqrt(share), 0, Math.PI * 2);
          c.fill();
          c.fillStyle = view.look.ink;
          c.font = '13px sans-serif';
          const said = `${name} ${(share * 100).toFixed(0)}%`;
          c.fillText(said, Math.min(x + 14, view.width - 6 - c.measureText(said).width), y - 14);
        });
        c.fillText(`Step ${state.step}: ${state.at.length} surfers.`, 12, view.height - 12);
      },
      says: (state) => `After ${state.step} steps, ${state.at.filter((one) => one === 0).length} surfers are on home.`,
    },
  },
  { title: 'Surfers settling on the town', steps: 40, rate: 4, charts: ['home', 'market', 'park'] },
);
```

That is a Markov chain whose states are pages. Its stationary distribution is called **PageRank**: a page ranks high when pages that rank high link to it. A search engine once ordered its answers by it.

So the row of a page gives `(1 - d) / N` to each of the `N` pages, for the jump, and adds `d` split evenly over its links. Without the jump, a surfer could be caught for good in a corner of the web, and the ranks would say only where that corner is.

> **Then.** Write `chain_of(links, d)`, and rank the town's pages with `settle`.

```python start links.py on
LINKS = {
    'home': ['bakery', 'market', 'library'],
    'bakery': ['home', 'market'],
    'market': ['home'],
    'library': ['home', 'park'],
    'park': ['library'],
}


def chain_of(links, d=0.85):
    """A Markov chain on pages: follow a link with chance d, else jump anywhere."""
    return {page: {other: 1 / len(links) for other in links} for page in links}


ranks = settle(chain_of(LINKS))
print('@bars ranks', [round(ranks[page], 4) for page in LINKS])
for page in sorted(ranks, key=ranks.get, reverse=True):
    print(f'{page:8} {ranks[page]:.4f}')
```
```python tests
_round = lambda dist: {state: round(p, 4) for state, p in dist.items()}
check('a page with one link', lambda: _round(chain_of(LINKS)['market']), {'home': 0.88, 'bakery': 0.03, 'market': 0.03, 'library': 0.03, 'park': 0.03})
check('a page with three', lambda: round(chain_of(LINKS)['home']['library'], 6), round(0.03 + 0.85 / 3, 6))
check('every row adds up to 1', lambda: all(abs(sum(row.values()) - 1) < 1e-9 for row in chain_of(LINKS).values()))
check('another damping', lambda: _round(chain_of({'a': ['b'], 'b': ['a']}, 0.5)['a']), {'a': 0.25, 'b': 0.75})
check('the ranks', lambda: _round(settle(chain_of(LINKS))), {'home': 0.3335, 'bakery': 0.1245, 'market': 0.1774, 'library': 0.2348, 'park': 0.1298})
```
```done
Home ranks first, linked from every page but the park. The market, linked from home and the bakery, beats the bakery, which only home links to.
```
```python answer
CAT = {
    'asleep': {'asleep': 0.7, 'eating': 0.2, 'out': 0.1},
    'eating': {'asleep': 0.5, 'eating': 0.1, 'out': 0.4},
    'out': {'asleep': 0.3, 'eating': 0.2, 'out': 0.5},
}


def step(dist, chain):
    out = {state: 0.0 for state in chain}
    for state, p in dist.items():
        for nxt, q in chain[state].items():
            out[nxt] += p * q
    return out


def after(dist, chain, n):
    for _ in range(n):
        dist = step(dist, chain)
    return dist


def settle(chain):
    dist = {state: 1 / len(chain) for state in chain}
    for _ in range(10000):
        nxt = step(dist, chain)
        if max(abs(nxt[state] - dist[state]) for state in chain) < 1e-12:
            return nxt
        dist = nxt
    return dist


LINKS = {
    'home': ['bakery', 'market', 'library'],
    'bakery': ['home', 'market'],
    'market': ['home'],
    'library': ['home', 'park'],
    'park': ['library'],
}


def chain_of(links, d=0.85):
    n = len(links)
    chain = {}
    for page, out in links.items():
        row = {other: (1 - d) / n for other in links}
        for other in out:
            row[other] += d / len(out)
        chain[page] = row
    return chain
```

## A page with no way out
The park's page now links to a notice board too, and the notice board links nowhere.

```diagram
across
title: A page with no way out: a surfer who reaches the notice board has no link to follow
park(Park):::4 --> library(Library):::3
park --> notice[Notice board: no links]:::7
library --> home(Home):::0
```

Run it, and look at the total. In the notice board's row only the jumps are left: with chance 0.85 the surfer goes nowhere at all. Each step a little chance leaks out of the chain, and in the long run all of it does. `settle` finds every rank at 0. If yours stops at a division by zero instead, it divides by the number of links before it looks for any: the same mend helps.

The usual mend: a surfer on a page with no links jumps to any page, each as likely. Its row is then even, and adds up to 1 like the rest.

> **Further.** Mend `chain_of`, so that a page with no links out spreads all its chance over every page.

```python start notice.py on
TOWN = dict(LINKS, park=['library', 'notice'], notice=[])

ranks = settle(chain_of(TOWN))
print('together:', round(sum(ranks.values()), 4))
for page in sorted(ranks, key=ranks.get, reverse=True):
    print(f'{page:8} {ranks[page]:.4f}')
```
```python tests
_round = lambda dist: {state: round(p, 4) for state, p in dist.items()}
check('the ranks add up to 1', lambda: round(sum(settle(chain_of(TOWN)).values()), 6), 1.0)
check("the notice board's row is even", lambda: _round(chain_of(TOWN)['notice']), {page: round(1 / 6, 4) for page in TOWN})
check('pages with links are as before', lambda: _round(chain_of(LINKS)['home']), _round({'home': 0.03, 'bakery': 0.03 + 0.85 / 3, 'market': 0.03 + 0.85 / 3, 'library': 0.03 + 0.85 / 3, 'park': 0.03}))
check('the ranks', lambda: _round(settle(chain_of(TOWN))), {'home': 0.3201, 'bakery': 0.1276, 'market': 0.1819, 'library': 0.1749, 'park': 0.1113, 'notice': 0.0842})
```
```done
Every row adds up to 1 again, and so do the ranks. A chain whose rows do not add up to 1 is not a chain: check that first whenever a long run comes out strange.
```
```python answer
CAT = {
    'asleep': {'asleep': 0.7, 'eating': 0.2, 'out': 0.1},
    'eating': {'asleep': 0.5, 'eating': 0.1, 'out': 0.4},
    'out': {'asleep': 0.3, 'eating': 0.2, 'out': 0.5},
}


def step(dist, chain):
    out = {state: 0.0 for state in chain}
    for state, p in dist.items():
        for nxt, q in chain[state].items():
            out[nxt] += p * q
    return out


def after(dist, chain, n):
    for _ in range(n):
        dist = step(dist, chain)
    return dist


def settle(chain):
    dist = {state: 1 / len(chain) for state in chain}
    for _ in range(10000):
        nxt = step(dist, chain)
        if max(abs(nxt[state] - dist[state]) for state in chain) < 1e-12:
            return nxt
        dist = nxt
    return dist


LINKS = {
    'home': ['bakery', 'market', 'library'],
    'bakery': ['home', 'market'],
    'market': ['home'],
    'library': ['home', 'park'],
    'park': ['library'],
}


def chain_of(links, d=0.85):
    n = len(links)
    chain = {}
    for page, out in links.items():
        row = {other: (1 - d) / n for other in links}
        targets = out if out else list(links)
        for other in targets:
            row[other] += d / len(targets)
        chain[page] = row
    return chain


TOWN = dict(LINKS, park=['library', 'notice'], notice=[])
```

# What the river hides
## Seen only through a sign
Sometimes the chain is hidden, and only a sign of it shows. A friend far away is well or poorly, and each day's health depends on the day before. You cannot see it. You see only whether they wrote to you: they write on most days when well, and seldom when poorly.

A chain you cannot see, with signs of it that you can, is a **hidden Markov model**.

To follow it: move yesterday's belief one step along the chain, weigh each state by how likely it made today's sign, and divide by the total. That is **filtering**.

Run the example: one day, worked step by step.

```python example friend.py
belief = {'well': 0.95, 'poorly': 0.05}             # yesterday
moved = {'well': belief['well'] * 0.9 + belief['poorly'] * 0.4,
         'poorly': belief['well'] * 0.1 + belief['poorly'] * 0.6}
print('moved one day on:', {state: round(p, 4) for state, p in moved.items()})
writes = {'well': 0.8, 'poorly': 0.3}               # the chance of a letter
silent = {state: p * (1 - writes[state]) for state, p in moved.items()}
print('weighed by no letter today:', {state: round(p, 4) for state, p in silent.items()})
total = sum(silent.values())
today = {state: round(p / total, 3) for state, p in silent.items()}
print('divided by', round(total, 4), ':', today)
```

## A river and a ferry
Overnight the chance that they are poorly rose from a twentieth to an eighth, by the chain alone. A day without a letter lifts it to a third. Leave out the division, and the numbers shrink every day until they round to 0.

Now a river, high or low, known only by whether the ferry ran. When the water is high, the ferry often stops.

```diagram
across
title: A hidden Markov model: the river's chain is hidden, and each day it shows one sign
low(River low):::5 -- 0.2 --> high(River high):::5
high -- 0.3 --> low
low -.-> signlow[Ferry: ran 0.9, stopped 0.1]:::7
high -.-> signhigh[Ferry: ran 0.4, stopped 0.6]:::7
```

**In practice.** Models like this turned speech into text for decades, and still find genes in DNA.

> **Try it.** Write `filtered(seen)`: the belief at the end of each day. On the first day there is nothing to move: weigh `START` itself by that day's sign.

```python start river.py
RIVER = {'low': {'low': 0.8, 'high': 0.2}, 'high': {'low': 0.3, 'high': 0.7}}
FERRY = {'low': {'ran': 0.9, 'stopped': 0.1}, 'high': {'ran': 0.4, 'stopped': 0.6}}
START = {'low': 0.6, 'high': 0.4}


def step(dist, chain):
    out = {state: 0.0 for state in chain}
    for state, p in dist.items():
        for nxt, q in chain[state].items():
            out[nxt] += p * q
    return out


def filtered(seen):
    """The belief about the river at the end of each day, from what the ferry did so far."""
    return [dict(START) for _ in seen]


WEEK = ['ran', 'ran', 'stopped', 'stopped', 'ran', 'stopped', 'ran']
for day, belief in enumerate(filtered(WEEK)):
    print('@line river/high', day + 1, belief['high'])
    print(day + 1, WEEK[day], {level: round(p, 3) for level, p in belief.items()})
```
```python tests
_round = lambda dist: {state: round(p, 6) for state, p in dist.items()}
check('one day it ran', lambda: _round(filtered(['ran'])[0]), {'low': round(0.54 / 0.7, 6), 'high': round(0.16 / 0.7, 6)})
check('one day it stopped', lambda: _round(filtered(['stopped'])[0]), {'low': 0.2, 'high': 0.8})
check('two days it stopped', lambda: _round(filtered(['stopped', 'stopped'])[1]), {'low': 0.1, 'high': 0.9})


def _begun(start, seen):
    kept = dict(START)
    START.update(start)
    try:
        return _round(filtered(seen)[0])
    finally:
        START.update(kept)


check('the first day, begun from a river sure to be low', lambda: _begun({'low': 1.0, 'high': 0.0}, ['ran']), {'low': 1.0, 'high': 0.0})
check('a belief for each day', lambda: len(filtered(WEEK)), 7)
check('three years, each day adding up to 1', lambda: all(abs(sum(b.values()) - 1) < 1e-9 for b in filtered(['ran', 'stopped', 'stopped'] * 365)))
```
```done
Two stops in a row and you are nine parts in ten sure the river is high. A run of the ferry brings the belief down again, though never at once: the river remembers yesterday.
```
```python answer
RIVER = {'low': {'low': 0.8, 'high': 0.2}, 'high': {'low': 0.3, 'high': 0.7}}
FERRY = {'low': {'ran': 0.9, 'stopped': 0.1}, 'high': {'ran': 0.4, 'stopped': 0.6}}
START = {'low': 0.6, 'high': 0.4}


def step(dist, chain):
    out = {state: 0.0 for state in chain}
    for state, p in dist.items():
        for nxt, q in chain[state].items():
            out[nxt] += p * q
    return out


def filtered(seen):
    beliefs, belief = [], dict(START)
    for day, what in enumerate(seen):
        if day:
            belief = step(belief, RIVER)
        belief = {level: p * FERRY[level][what] for level, p in belief.items()}
        total = sum(belief.values())
        belief = {level: p / total for level, p in belief.items()}
        beliefs.append(belief)
    return beliefs


WEEK = ['ran', 'ran', 'stopped', 'stopped', 'ran', 'stopped', 'ran']
```
```python fails first-day-moved-too
RIVER = {'low': {'low': 0.8, 'high': 0.2}, 'high': {'low': 0.3, 'high': 0.7}}
FERRY = {'low': {'ran': 0.9, 'stopped': 0.1}, 'high': {'ran': 0.4, 'stopped': 0.6}}
START = {'low': 0.6, 'high': 0.4}
WEEK = ['ran', 'ran', 'stopped', 'stopped', 'ran', 'stopped', 'ran']


def filtered(seen):
    beliefs, belief = [], START
    for sign in seen:
        moved = {level: sum(belief[was] * RIVER[was][level] for was in RIVER) for level in RIVER}
        weighed = {level: p * FERRY[level][sign] for level, p in moved.items()}
        belief = {level: p / sum(weighed.values()) for level, p in weighed.items()}
        beliefs.append(belief)
    return beliefs
```

## The likeliest story
Filtering speaks of one day at a time. Sometimes you want the whole week's **story**: the row of levels most likely to have given everything you saw.

The chance of one story is a product: the first day's start and sign, then for each day after it, the move and the sign. Trying every story takes 2 to the power of the days.

Instead, keep for each level the best story so far that ends in it, with its chance. Tomorrow's best story ending in a level is one of today's two, a day longer. Multiply the chance of each by its move and by tomorrow's sign, and only then keep the larger. At the end, take the better of the two. This is the **Viterbi** way, after the engineer who found it.

> **Then.** Write `story(seen)`: the likeliest row of levels, one for each day.

```python start story.py on
def story(seen):
    """The likeliest row of levels to have given what the ferry did."""
    return ['low' for _ in seen]


print(story(WEEK))
```
```python tests
import itertools as _it


def _chance(path, seen):
    p = START[path[0]] * FERRY[path[0]][seen[0]]
    for a, b, what in zip(path, path[1:], seen[1:]):
        p *= RIVER[a][b] * FERRY[b][what]
    return p


def _best(seen):
    return list(max(_it.product(['low', 'high'], repeat=len(seen)), key=lambda path: _chance(path, seen)))


check('one day it ran', lambda: story(['ran']), ['low'])
check('one day it stopped', lambda: story(['stopped']), ['high'])
check('one stop between two runs', lambda: story(['ran', 'stopped', 'ran']), ['low', 'low', 'low'])
check('a run, then two stops', lambda: story(['ran', 'stopped', 'stopped']), ['high', 'high', 'high'])
check('the week', lambda: story(WEEK), _best(WEEK))
check('a fortnight, against every story', lambda: story(['stopped', 'ran', 'ran', 'stopped', 'stopped', 'ran', 'ran', 'ran', 'stopped', 'ran', 'stopped', 'stopped']), _best(['stopped', 'ran', 'ran', 'stopped', 'stopped', 'ran', 'ran', 'ran', 'stopped', 'ran', 'stopped', 'stopped']))
```
```done
Two numbers a day, whatever the length of the week, against two to the power of the days. The same trick of keeping only the best way into each state is in Dynamic programming.
```
```python answer
RIVER = {'low': {'low': 0.8, 'high': 0.2}, 'high': {'low': 0.3, 'high': 0.7}}
FERRY = {'low': {'ran': 0.9, 'stopped': 0.1}, 'high': {'ran': 0.4, 'stopped': 0.6}}
START = {'low': 0.6, 'high': 0.4}


def step(dist, chain):
    out = {state: 0.0 for state in chain}
    for state, p in dist.items():
        for nxt, q in chain[state].items():
            out[nxt] += p * q
    return out


def filtered(seen):
    beliefs, belief = [], dict(START)
    for day, what in enumerate(seen):
        if day:
            belief = step(belief, RIVER)
        belief = {level: p * FERRY[level][what] for level, p in belief.items()}
        total = sum(belief.values())
        belief = {level: p / total for level, p in belief.items()}
        beliefs.append(belief)
    return beliefs


WEEK = ['ran', 'ran', 'stopped', 'stopped', 'ran', 'stopped', 'ran']


def story(seen):
    best = {level: (START[level] * FERRY[level][seen[0]], [level]) for level in START}
    for what in seen[1:]:
        best = {
            level: max(((p * RIVER[before][level] * FERRY[level][what], path + [level])
                        for before, (p, path) in best.items()), key=lambda one: one[0])
            for level in START
        }
    return max(best.values(), key=lambda one: one[0])[1]
```

## One day at a time is not the story
Why not take, for each day, the level that filtering finds likeliest? Decide first. The ferry ran, stopped, ran. What does filtering say each day, and what does the story say?

Write `one_by_one(seen)`, the likeliest level of each day by `filtered`. Then write `path_chance(path, seen)`, the chance of a row of levels and of what was seen together, to hold the two rows against each other.

The filter, as you wrote it, on a river that plays by itself. It follows the river a day at a time, and never looks back.

```sim
// A hidden river, high or low, and the ferry that is all you see of it. Each day the river moves by its chain, the ferry runs or stops,
// and the filter moves its belief, weighs it by the sign and divides. Watch the belief chase the river a day or two behind, surer when
// the ferry says more.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'stays high', kind: 'number', default: 0.7, range: [0.5, 0.95, 0.05], says: 'The chance a high river is still high the next day' },
          { name: 'stops when high', kind: 'number', default: 0.6, range: [0.5, 0.95, 0.05], says: 'The chance the ferry stops on a day the river is high' },
        ],
        measures: [{ name: 'belief high' }, { name: 'days right' }],
      },
      init(params, seed) {
        const [x, random] = drawn(seed);
        const high = x < 0.4;
        return { random, high, days: [], belief: 0.4, right: 0, stay: params['stays high'], stop: params['stops when high'] };
      },
      step(state) {
        let random = state.random;
        const flip = (p) => {
          const [x, next] = drawn(random);
          random = next;
          return x < p;
        };
        const first = state.days.length === 0;
        const high = first ? state.high : flip(state.high ? state.stay : 0.2);
        const stopped = flip(high ? state.stop : 0.1);
        // The filter: move the belief along the chain, weigh it by the sign, divide.
        const moved = first ? state.belief : state.belief * state.stay + (1 - state.belief) * 0.2;
        const ifHigh = moved * (stopped ? state.stop : 1 - state.stop);
        const ifLow = (1 - moved) * (stopped ? 0.1 : 0.9);
        const belief = ifHigh / (ifHigh + ifLow);
        const right = state.right + ((belief > 0.5) === high ? 1 : 0);
        return { ...state, random, high, belief, right, days: [...state.days, { high, stopped, belief }].slice(-60) };
      },
      measures: (state) => ({ 'belief high': state.belief, 'days right': state.days.length ? state.right / state.days.length : 0 }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const wide = (view.width - 24) / 60;
        const band = (view.height - 60) / 3;
        c.font = '12px sans-serif';
        c.fillStyle = view.look.dim;
        c.fillText('the river (hidden)', 12, 14);
        c.fillText('the ferry: a dot where it stopped', 12, 20 + band);
        c.fillText('the belief that it is high', 12, 26 + 2 * band);
        state.days.forEach((day, at) => {
          const x = 12 + at * wide;
          c.fillStyle = day.high ? view.look.tints.blue : view.look.faint;
          c.fillRect(x, 18, wide - 1, band - 10);
          if (day.stopped) {
            c.fillStyle = view.look.ink;
            c.beginPath();
            c.arc(x + wide / 2, 24 + band + (band - 10) / 2, Math.max(2, wide / 3), 0, Math.PI * 2);
            c.fill();
          }
          c.fillStyle = view.look.accent;
          const tall = (band - 10) * day.belief;
          c.fillRect(x, 30 + 3 * band - 10 - tall, wide - 1, tall);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`Day ${state.days.length}: belief high ${state.belief.toFixed(2)}, right on ${state.right} days.`, 12, view.height - 10);
      },
      says: (state) => `Day ${state.days.length}: the belief that the river is high is ${state.belief.toFixed(2)}.`,
    },
  },
  { title: 'Following a hidden river', steps: 60, rate: 3, charts: ['belief high'] },
);
```

> **Then.** Write both, run it, and compare the two rows and their chances.

```python start apart.py on
def one_by_one(seen):
    """The likeliest level of each day, by filtering."""
    return []


def path_chance(path, seen):
    """The chance of this row of levels and of what was seen, together."""
    return 0.0


for seen in (['ran', 'stopped', 'ran'], ['ran', 'stopped', 'stopped'], WEEK):
    a, b = one_by_one(seen), story(seen)
    print(seen)
    print('  one by one', a, f'{path_chance(a, seen):.6f}')
    print('  the story ', b, f'{path_chance(b, seen):.6f}')
```
```python tests
check('ran, stopped, ran, one by one', lambda: one_by_one(['ran', 'stopped', 'ran']), ['low', 'high', 'low'])
check('ran, stopped, stopped, one by one', lambda: one_by_one(['ran', 'stopped', 'stopped']), ['low', 'high', 'high'])
check('the chance of the story', lambda: path_chance(['low', 'low', 'low'], ['ran', 'stopped', 'ran']), 0.6 * 0.9 * 0.8 * 0.1 * 0.8 * 0.9)
check('the chance of one by one', lambda: path_chance(['low', 'high', 'low'], ['ran', 'stopped', 'ran']), 0.6 * 0.9 * 0.2 * 0.6 * 0.3 * 0.9)
check('one day', lambda: path_chance(['high'], ['stopped']), 0.4 * 0.6)
check('the story is never less likely', lambda: all(path_chance(story(s), s) >= path_chance(one_by_one(s), s) for s in (WEEK, ['stopped', 'ran', 'stopped', 'ran'], ['ran'] * 5)))
```
```done
For ran, stopped, ran, the middle day is likelier high when taken alone. But a river that rises for one day and falls the next is rarer than a ferry that stops once for nothing, so the story says low all through, and is nearly twice as likely. And in ran, stopped, stopped, the story changes its mind about the first day: filtering never looks back.
```
```python answer
RIVER = {'low': {'low': 0.8, 'high': 0.2}, 'high': {'low': 0.3, 'high': 0.7}}
FERRY = {'low': {'ran': 0.9, 'stopped': 0.1}, 'high': {'ran': 0.4, 'stopped': 0.6}}
START = {'low': 0.6, 'high': 0.4}


def step(dist, chain):
    out = {state: 0.0 for state in chain}
    for state, p in dist.items():
        for nxt, q in chain[state].items():
            out[nxt] += p * q
    return out


def filtered(seen):
    beliefs, belief = [], dict(START)
    for day, what in enumerate(seen):
        if day:
            belief = step(belief, RIVER)
        belief = {level: p * FERRY[level][what] for level, p in belief.items()}
        total = sum(belief.values())
        belief = {level: p / total for level, p in belief.items()}
        beliefs.append(belief)
    return beliefs


WEEK = ['ran', 'ran', 'stopped', 'stopped', 'ran', 'stopped', 'ran']


def story(seen):
    best = {level: (START[level] * FERRY[level][seen[0]], [level]) for level in START}
    for what in seen[1:]:
        best = {
            level: max(((p * RIVER[before][level] * FERRY[level][what], path + [level])
                        for before, (p, path) in best.items()), key=lambda one: one[0])
            for level in START
        }
    return max(best.values(), key=lambda one: one[0])[1]


def one_by_one(seen):
    return [max(belief, key=belief.get) for belief in filtered(seen)]


def path_chance(path, seen):
    p = START[path[0]] * FERRY[path[0]][seen[0]]
    for a, b, what in zip(path, path[1:], seen[1:]):
        p *= RIVER[a][b] * FERRY[b][what]
    return p
```

## Three thousand days
Give `story` three thousand days: 1,500 in which the ferry mostly stopped, then 1,500 in which it mostly ran. Run it, and count.

The first 740 days are right, and the next 760 wrong. By then each chance the story keeps is a product of about 1,480 numbers below 1, and it rounds to `0.0`. From there on every story ties at nothing, and `max` takes the first it meets, low. The second half is right only by that luck.

Filtering was spared by dividing each day. A story could do that too, but the usual way is **logarithms**: add `log` of each number where you multiplied. The largest sum belongs to the largest product, and a sum of a few thousand logs is a plain number.

> **Further.** Mend `story` with logarithms, so that the long run comes out right.

```python start long.py on
import math

LONG = ['stopped', 'stopped', 'ran'] * 500 + ['ran', 'ran', 'stopped'] * 500

found = story(LONG)
print('high in the first half:', found[:1500].count('high'), 'of 1500')
print('low in the second half:', found[1500:].count('low'), 'of 1500')
for day in range(0, 3000, 25):
    print('@line story/high', day, 1 if found[day] == 'high' else 0)
```
```python tests
check('the first half is high', lambda: story(LONG)[:1500].count('high') > 1450)
check('the second half is low', lambda: story(LONG)[1500:].count('low') > 1450)
check('short stories as before', lambda: (story(['ran', 'stopped', 'ran']), story(['ran', 'stopped', 'stopped'])), (['low', 'low', 'low'], ['high', 'high', 'high']))
check('the week as before', lambda: story(WEEK), ['low', 'low', 'high', 'high', 'high', 'high', 'high'])
```
```done
Nothing about the river changed: only how the numbers were kept. Products of many chances are kept as sums of logarithms nearly everywhere, in training models too, for this reason.
```
```python answer
import math

RIVER = {'low': {'low': 0.8, 'high': 0.2}, 'high': {'low': 0.3, 'high': 0.7}}
FERRY = {'low': {'ran': 0.9, 'stopped': 0.1}, 'high': {'ran': 0.4, 'stopped': 0.6}}
START = {'low': 0.6, 'high': 0.4}


def step(dist, chain):
    out = {state: 0.0 for state in chain}
    for state, p in dist.items():
        for nxt, q in chain[state].items():
            out[nxt] += p * q
    return out


def filtered(seen):
    beliefs, belief = [], dict(START)
    for day, what in enumerate(seen):
        if day:
            belief = step(belief, RIVER)
        belief = {level: p * FERRY[level][what] for level, p in belief.items()}
        total = sum(belief.values())
        belief = {level: p / total for level, p in belief.items()}
        beliefs.append(belief)
    return beliefs


WEEK = ['ran', 'ran', 'stopped', 'stopped', 'ran', 'stopped', 'ran']


def story(seen):
    best = {level: (math.log(START[level] * FERRY[level][seen[0]]), [level]) for level in START}
    for what in seen[1:]:
        best = {
            level: max(((p + math.log(RIVER[before][level] * FERRY[level][what]), path + [level])
                        for before, (p, path) in best.items()), key=lambda one: one[0])
            for level in START
        }
    return max(best.values(), key=lambda one: one[0])[1]


def one_by_one(seen):
    return [max(belief, key=belief.get) for belief in filtered(seen)]


def path_chance(path, seen):
    p = START[path[0]] * FERRY[path[0]][seen[0]]
    for a, b, what in zip(path, path[1:], seen[1:]):
        p *= RIVER[a][b] * FERRY[b][what]
    return p


LONG = ['stopped', 'stopped', 'ran'] * 500 + ['ran', 'ran', 'stopped'] * 500
```

# On your own: the cat on the shelves
## Nothing is given
Everything here is yours.

A cat lives on a row of shelves, numbered from 0. Each hour it stays put with chance `stay`, or else jumps to a shelf beside its own, each as likely. A microphone by shelf 0 hears a purr with chance `ear[shelf]`.

```diagram
across
title: Four shelves in a row: the cat stays, or jumps to a shelf beside its own
s0(Shelf 0):::0 --> s1(Shelf 1):::0
s1 --> s0
s1 --> s2(Shelf 2):::0
s2 --> s1
s2 --> s3(Shelf 3):::0
s3 --> s2
mic[The microphone]:::3 -.-> s0
```

In the first hour, the cat is where its long run puts it. Each hour after, it moves, then the microphone listens. `heard` says, each hour, whether it purred.

- `shelves(n, stay)`: the chain, `{shelf: {shelf: chance}}`.
- `long_run(chain)`: where it spends its hours.
- `where(chain, ear, heard)`: the belief in the last hour.
- `story(chain, ear, heard)`: its likeliest shelves, over as many as 2,000 hours. `math.log(0)` fails: give `-math.inf`.

**In practice.** A robot that must know where it is in a building does the same: its moves are the chain, its sensors the microphone, and its belief is filtered each step. This is called Markov localization.

> **Try it.** Write all four. Which shelves get the most hours? Decide, then run.

```python start shelves.py
# Nothing is given. Write shelves, long_run, where and story, and try them out here.
```
```python tests
import itertools as _it

_round = lambda dist: {k: round(v, 6) for k, v in dist.items()}
_EAR = {0: 0.9, 1: 0.5, 2: 0.2, 3: 0.05}


def _best(chain, ear, heard):
    first = long_run(chain)
    sign = lambda shelf, h: ear[shelf] if h else 1 - ear[shelf]

    def chance(path):
        p = first[path[0]] * sign(path[0], heard[0])
        for a, b, h in zip(path, path[1:], heard[1:]):
            p *= chain[a].get(b, 0.0) * sign(b, h)
        return p
    return list(max(_it.product(list(chain), repeat=len(heard)), key=chance))


check('three shelves, half the time staying', lambda: {s: {t: round(p, 6) for t, p in row.items() if p} for s, row in shelves(3, 0.5).items()}, {0: {0: 0.5, 1: 0.5}, 1: {0: 0.25, 1: 0.5, 2: 0.25}, 2: {1: 0.5, 2: 0.5}})
check('every row adds up to 1', lambda: all(abs(sum(row.values()) - 1) < 1e-9 for row in shelves(6, 0.3).values()))
check('the long run of three shelves', lambda: _round(long_run(shelves(3, 0.5))), {0: 0.25, 1: 0.5, 2: 0.25})
check('the long run of four', lambda: _round(long_run(shelves(4, 0.6))), {0: round(1 / 6, 6), 1: round(1 / 3, 6), 2: round(1 / 3, 6), 3: round(1 / 6, 6)})
check('the long run of five: the middle shelf stands still at once, and the others do not', lambda: _round(long_run(shelves(5, 0.6))), {0: 0.125, 1: 0.25, 2: 0.25, 3: 0.25, 4: 0.125})
check('one purr', lambda: _round(where(shelves(4, 0.6), _EAR, [True])), {0: 0.382979, 1: 0.425532, 2: 0.170213, 3: 0.021277})
check('two hours of quiet', lambda: _round(where(shelves(4, 0.6), _EAR, [False, False])), {0: 0.010064, 1: 0.185794, 2: 0.476872, 3: 0.327269})
check('six hours', lambda: _round(where(shelves(4, 0.6), _EAR, [True, True, False, False, False, True])), {0: 0.196224, 1: 0.456401, 2: 0.305419, 3: 0.041955})
check('the story of six hours', lambda: story(shelves(4, 0.6), _EAR, [True, True, False, False, False, True]), [0, 0, 1, 1, 1, 1])
for _heard in ([True, False, True, True, False, False, False], [True, True, True, False, True, False, False, False]):
    check(f'the story of {len(_heard)} hours, against every story', lambda: story(shelves(4, 0.6), _EAR, _heard), _best(shelves(4, 0.6), _EAR, _heard))
check('five shelves, against every story', lambda: story(shelves(5, 0.7), {0: 0.9, 1: 0.6, 2: 0.3, 3: 0.1, 4: 0.05}, [True, False, False, False, False, True]), [2, 2, 2, 2, 2, 2])
_heard = ([True] * 50 + [False] * 50) * 20
_long = story(shelves(4, 0.6), _EAR, _heard)
check('2,000 hours: near while it purrs, far while it is quiet', lambda: sum((one <= 1) == h for one, h in zip(_long, _heard)) >= 1950)
check('2,000 hours: still right at the end', lambda: sum((one <= 1) == h for one, h in zip(_long[-200:], _heard[-200:])) >= 190)
```
```done
The middle shelves get twice the hours of the ends: they have two ways in. You built a chain, its long run, a filter and a story from nothing, and the story held over 2,000 hours.
```
```python answer
import math


def shelves(n, stay):
    chain = {}
    for shelf in range(n):
        near = [one for one in (shelf - 1, shelf + 1) if 0 <= one < n]
        row = {one: 0.0 for one in range(n)}
        row[shelf] += stay
        for one in near:
            row[one] += (1 - stay) / len(near)
        chain[shelf] = row
    return chain


def step(dist, chain):
    out = {state: 0.0 for state in chain}
    for state, p in dist.items():
        for nxt, q in chain[state].items():
            out[nxt] += p * q
    return out


def long_run(chain):
    dist = {state: 1 / len(chain) for state in chain}
    for _ in range(10000):
        nxt = step(dist, chain)
        if max(abs(nxt[state] - dist[state]) for state in chain) < 1e-12:
            return nxt
        dist = nxt
    return dist


def sign(ear, shelf, purred):
    return ear[shelf] if purred else 1 - ear[shelf]


def where(chain, ear, heard):
    belief = long_run(chain)
    for hour, purred in enumerate(heard):
        if hour:
            belief = step(belief, chain)
        belief = {shelf: p * sign(ear, shelf, purred) for shelf, p in belief.items()}
        total = sum(belief.values())
        belief = {shelf: p / total for shelf, p in belief.items()}
    return belief


def log(x):
    return math.log(x) if x > 0 else -math.inf


def story(chain, ear, heard):
    first = long_run(chain)
    best = {shelf: (log(first[shelf] * sign(ear, shelf, heard[0])), [shelf]) for shelf in chain}
    for purred in heard[1:]:
        best = {
            shelf: max(((p + log(chain[before].get(shelf, 0.0) * sign(ear, shelf, purred)), path)
                        for before, (p, path) in best.items()), key=lambda one: one[0])
            for shelf in chain
        }
        best = {shelf: (p, path + [shelf]) for shelf, (p, path) in best.items()}
    return max(best.values(), key=lambda one: one[0])[1]
```

## Check it by drawing
A filter can be wrong in ways its own numbers will not show. So check `where` another way: by likelihood weighting, as in the third lesson.

Each sample plays the cat's hours forward. Draw its first shelf from the long run, by walking up the running total of the chances. Draw each later shelf from the row of the shelf before. Instead of drawing what the microphone heard, multiply the sample's weight by the chance of what it did hear, each hour. In the end, add each sample's weight to the shelf it finished on, and divide by the total.

If `drawn` and `where` disagree by more than a few hundredths over 20,000 samples, one of them is wrong.

> **Further.** Write `drawn(chain, ear, heard, n, rng)`, and hold it against `where`.

```python start drawn.py on
import random


def drawn(chain, ear, heard, n, rng):
    """The belief about the last hour's shelf, by likelihood weighting over n samples."""
    return {shelf: 0.0 for shelf in chain}


EAR = {0: 0.9, 1: 0.5, 2: 0.2, 3: 0.05}
HEARD = [True, True, False, False, False, True]
print('by filtering', {k: round(v, 3) for k, v in where(shelves(4, 0.6), EAR, HEARD).items()})
found = drawn(shelves(4, 0.6), EAR, HEARD, 20000, random.Random(1))
print('by drawing  ', {k: round(v, 3) for k, v in found.items()})
```
```python tests
import random as _random
_EAR = {0: 0.9, 1: 0.5, 2: 0.2, 3: 0.05}
_near = lambda a, b, by: all(abs(a[k] - b[k]) < by for k in b)
_C = shelves(4, 0.6)
check('six hours', lambda: _near(drawn(_C, _EAR, [True, True, False, False, False, True], 20000, _random.Random(2)), where(_C, _EAR, [True, True, False, False, False, True]), 0.03))
check('two hours of quiet', lambda: _near(drawn(_C, _EAR, [False, False], 20000, _random.Random(3)), where(_C, _EAR, [False, False]), 0.03))
check('one purr', lambda: _near(drawn(_C, _EAR, [True], 20000, _random.Random(4)), where(_C, _EAR, [True]), 0.03))
check('it adds up to 1', lambda: round(sum(drawn(_C, _EAR, [True, False], 2000, _random.Random(5)).values()), 6), 1.0)
check('one sample alone: all the weight is on the shelf it finished on', lambda: round(max(drawn(_C, _EAR, [True], 1, _random.Random(1)).values()), 6), 1.0)
check('five shelves', lambda: _near(drawn(shelves(5, 0.7), {0: 0.9, 1: 0.6, 2: 0.3, 3: 0.1, 4: 0.05}, [True, False, False, True], 20000, _random.Random(6)), where(shelves(5, 0.7), {0: 0.9, 1: 0.6, 2: 0.3, 3: 0.1, 4: 0.05}, [True, False, False, True]), 0.03))
```
```done
Two ways that share little but the model, and they agree to a hundredth or two. That is the best check there is of either. You have used most ideas of this part: a chain, its long run, a hidden state, a filter, a story and weighted samples.
```
```python answer
import math
import random


def shelves(n, stay):
    chain = {}
    for shelf in range(n):
        near = [one for one in (shelf - 1, shelf + 1) if 0 <= one < n]
        row = {one: 0.0 for one in range(n)}
        row[shelf] += stay
        for one in near:
            row[one] += (1 - stay) / len(near)
        chain[shelf] = row
    return chain


def step(dist, chain):
    out = {state: 0.0 for state in chain}
    for state, p in dist.items():
        for nxt, q in chain[state].items():
            out[nxt] += p * q
    return out


def long_run(chain):
    dist = {state: 1 / len(chain) for state in chain}
    for _ in range(10000):
        nxt = step(dist, chain)
        if max(abs(nxt[state] - dist[state]) for state in chain) < 1e-12:
            return nxt
        dist = nxt
    return dist


def sign(ear, shelf, purred):
    return ear[shelf] if purred else 1 - ear[shelf]


def where(chain, ear, heard):
    belief = long_run(chain)
    for hour, purred in enumerate(heard):
        if hour:
            belief = step(belief, chain)
        belief = {shelf: p * sign(ear, shelf, purred) for shelf, p in belief.items()}
        total = sum(belief.values())
        belief = {shelf: p / total for shelf, p in belief.items()}
    return belief


def log(x):
    return math.log(x) if x > 0 else -math.inf


def story(chain, ear, heard):
    first = long_run(chain)
    best = {shelf: (log(first[shelf] * sign(ear, shelf, heard[0])), [shelf]) for shelf in chain}
    for purred in heard[1:]:
        best = {
            shelf: max(((p + log(chain[before].get(shelf, 0.0) * sign(ear, shelf, purred)), path)
                        for before, (p, path) in best.items()), key=lambda one: one[0])
            for shelf in chain
        }
        best = {shelf: (p, path + [shelf]) for shelf, (p, path) in best.items()}
    return max(best.values(), key=lambda one: one[0])[1]


def pick(dist, rng):
    u, total = rng.random(), 0.0
    for shelf, p in dist.items():
        total += p
        if u < total:
            return shelf
    return shelf


def drawn(chain, ear, heard, n, rng):
    first = long_run(chain)
    weights = {shelf: 0.0 for shelf in chain}
    for _ in range(n):
        shelf, weight = pick(first, rng), 1.0
        for hour, purred in enumerate(heard):
            if hour:
                shelf = pick(chain[shelf], rng)
            weight *= sign(ear, shelf, purred)
        weights[shelf] += weight
    total = sum(weights.values())
    return {shelf: w / total for shelf, w in weights.items()}
```
