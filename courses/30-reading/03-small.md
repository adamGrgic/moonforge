workspace: reading | Reading an ML paper
project: reading3 | 3 · Try it small

# The claim in ten lines
The surest way to read a paper is to try its idea yourself, small, on data you make. Many sound ideas show in small trials; some only in large.

Here a thing to sort is a number from -1 to 1, and its kind is whether it is above 0. A method never sees the number. It sees a **look**: the number with **noise**, an amount above or below 0 added by chance, drawn from a seed as in part 2.

Plain takes one look and says whether it is above 0. Lantern does two things. It **clips** each look: above 1 counts as 1, and below -1 as -1. And it looks twice, and takes the mean of both.

Run it. The first three things are printed with their looks.

> **Try it.** Write `lantern`: whether the mean of its two looks, each clipped, is above 0.

```python start claim.py id=reading3-claim-py
# Chance from a seed: the same seed gives the same numbers on every run.
seed = 7


# `global seed` says that it is the seed above that changes, and not one of the function's own.
# `%` is what is left after dividing, and 2**32 is 2 multiplied by itself, 32 of them.
def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32  # from 0 up to 1


# Noise: as often above 0 as below, about as large as the number itself, never beyond 3.
def noise():
    return (chance() + chance() + chance() + chance() - 2) * 1.5


# 2000 things. Each is a number from -1 to 1, which no method sees, and two looks at it.
THINGS = []
for n in range(2000):
    truth = chance() * 2 - 1
    THINGS.append({'truth': truth, 'looks': [truth + noise(), truth + noise()]})


# A look clipped: above 1 counts as 1, and below -1 as -1.
def clip(look):
    return max(-1, min(1, look))


# Plain: one look. It says whether the thing is above 0, True or False.
def plain(thing):
    return thing['looks'][0] > 0


# Lantern: two looks, thing['looks'][0] and thing['looks'][1], each clipped, and their mean.
# It leaves the looks as they were. In the checks some things have no 'truth' to ask for.
def lantern(thing):
    return thing['looks'][0] > 0


# The score of a method: of a hundred things, how many it sorts right.
# `method` is a function, handed over by its name. The brackets after == are needed:
# without them Python reads a == b > 0 as two questions, a == b and b > 0.
def score(method):
    right = 0
    for thing in THINGS:
        if method(thing) == (thing['truth'] > 0):
            right += 1
    return right * 100 / len(THINGS)


for thing in THINGS[:3]:
    looks = '  '.join(f'{look:.2f}' for look in thing['looks'])
    print(f'number {thing["truth"]:>5.2f}   looks {looks}')
print('@bars score-of-each', [score(plain), score(lantern)])
print(f'Plain   {score(plain):.1f}')
print(f'Lantern {score(lantern):.1f}')
print(f'The gap: {score(lantern) - score(plain):.1f} points.')
```
```python tests
def _after(looks):
    """The looks of a thing, once lantern has sorted it."""
    lantern({'looks': looks})
    return looks


check('two looks above 0', lambda: lantern({'looks': [0.5, 0.2]}), True)
check('two looks below 0', lambda: lantern({'looks': [-0.5, -0.2]}), False)
check('the second look counts too', lambda: lantern({'looks': [-0.2, 0.9]}), True)
check('and can outweigh the first', lambda: lantern({'looks': [0.3, -0.8]}), False)
check('a mixed pair whose mean is above 0', lambda: lantern({'looks': [0.9, -0.2]}), True)
check('a mean of exactly 0 is not above 0', lambda: lantern({'looks': [0.5, -0.5]}), False)
check('each look is clipped before the mean is taken', lambda: lantern({'looks': [3, -1.5]}), False)
check('clipped whichever of the two is the large one', lambda: lantern({'looks': [-1.2, 4]}), False)
check('the second look is clipped too', lambda: lantern({'looks': [-1.5, 3]}), False)
check('it goes by its looks, and never by the number itself', lambda: lantern({'truth': 0.9, 'looks': [-0.5, -0.2]}), False)
check('on these things it is right more often than Plain', lambda: score(lantern) > score(plain))
check('lantern answers True or False, and not 1 or 0', lambda: type(lantern({'looks': [0.5, 0.2]})) is bool and type(lantern({'looks': [-0.5, -0.2]})) is bool)
check('the looks stay as they were', lambda: _after([3, -1.5]), [3, -1.5])
```
```done
Two looks are right more often than one: 75.9 of a hundred against 69.9. Three lines of yours were enough to see it. But we have tested the idea on our own small example. To check the paper's result, we would need its pictures, its baselines and its way of scoring. Which of Lantern's two parts did it is the next lesson.
```
```python answer
seed = 7


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32


def noise():
    return (chance() + chance() + chance() + chance() - 2) * 1.5


THINGS = []
for n in range(2000):
    truth = chance() * 2 - 1
    THINGS.append({'truth': truth, 'looks': [truth + noise(), truth + noise()]})


def clip(look):
    return max(-1, min(1, look))


def plain(thing):
    return thing['looks'][0] > 0


def lantern(thing):
    first = clip(thing['looks'][0])
    second = clip(thing['looks'][1])
    return (first + second) / 2 > 0


def score(method):
    right = 0
    for thing in THINGS:
        if method(thing) == (thing['truth'] > 0):
            right += 1
    return right * 100 / len(THINGS)


for thing in THINGS[:3]:
    looks = '  '.join(f'{look:.2f}' for look in thing['looks'])
    print(f'number {thing["truth"]:>5.2f}   looks {looks}')
print('@bars score-of-each', [score(plain), score(lantern)])
print(f'Plain   {score(plain):.1f}')
print(f'Lantern {score(lantern):.1f}')
print(f'The gap: {score(lantern) - score(plain):.1f} points.')
```

# Take one thing away
Lantern does two things: it clips each look, and it looks twice. The paper's gap is for both together. Which of them earned it?

A paper should say, and many do not. You can find out. Take one part away, leave all else as it is, and measure again. That is an **ablation**. If the score falls, that part did the work. If it stays, the part did nothing here, however many pages it is given.

Here `parts` says what is switched on: `parts['clip']` for the clipping, and `parts['twice']` for the second look. So far `lantern` takes no notice of them. Without the second look, the first is all there is.

First say: without which part will the score fall furthest?

> **Try it.** Change `lantern` so that it clips only where `parts['clip']` is true, and takes the second look only where `parts['twice']` is true.

```python start away.py id=reading3-away-py
# Chance from a seed: the same seed gives the same numbers on every run.
seed = 7


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32  # from 0 up to 1


# Noise: as often above 0 as below, about as large as the number itself, never beyond 3.
def noise():
    return (chance() + chance() + chance() + chance() - 2) * 1.5


# 2000 things. Each is a number from -1 to 1, which no method sees, and two looks at it:
# the number with noise. The kind of a thing is whether its number is above 0.
THINGS = []
for n in range(2000):
    truth = chance() * 2 - 1
    THINGS.append({'truth': truth, 'looks': [truth + noise(), truth + noise()]})


def clip(look):
    return max(-1, min(1, look))


# Lantern, with a switch for each of its two parts.
# Without the second look, the first is all there is: let it stand in for the second.
# `first, second = ...` gives a name to each of the two looks. The list of them stays as it was.
def lantern(thing, parts):
    first, second = thing['looks']
    first = clip(first)
    second = clip(second)
    return (first + second) / 2 > 0


# The score of a method: of a hundred things, how many it sorts right.
def score(method):
    right = 0
    for thing in THINGS:
        if method(thing) == (thing['truth'] > 0):
            right += 1
    return right * 100 / len(THINGS)


ROWS = [
    ('Lantern, all of it', {'clip': True, 'twice': True}),
    ('without the clipping', {'clip': False, 'twice': True}),
    ('without the second look', {'clip': True, 'twice': False}),
    ('without either', {'clip': False, 'twice': False}),
]
scores = []
for name, parts in ROWS:
    # `lambda thing: ...` is a function in one line: given a thing, it gives what follows the colon.
    got = score(lambda thing: lantern(thing, parts))
    scores.append(got)
    print(f'{name:<24} {got:.1f}')
print('@bars score-of-each-row', scores)
```
```python tests
def _sorts(looks, clip, twice):
    return lantern({'looks': looks}, {'clip': clip, 'twice': twice})


def _after(looks):
    """The looks of a thing, once lantern has sorted it with both of its parts."""
    _sorts(looks, True, True)
    return looks


check('all of it: two looks, each clipped', lambda: _sorts([3, -1.5], True, True), False)
check('all of it: the second look is clipped too', lambda: _sorts([-1.5, 3], True, True), False)
check('all of it: clipped whichever of the two is the large one', lambda: _sorts([-1.2, 4], True, True), False)
check('all of it: a mixed pair whose mean is above 0', lambda: _sorts([0.9, -0.2], True, True), True)
check('without the clipping, the looks count as they are', lambda: _sorts([3, -1.5], False, True), True)
check('with the second look, it can outweigh the first', lambda: _sorts([0.5, -0.9], True, True), False)
check('without the second look, only the first counts', lambda: _sorts([0.5, -0.9], True, False), True)
check('without either, a first look below 0', lambda: _sorts([-0.2, 5], False, False), False)
check('without the clipping, two looks still', lambda: _sorts([-0.2, 5], False, True), True)
check('it goes by its looks, and never by the number itself', lambda: lantern({'truth': 0.9, 'looks': [-0.5, -0.2]}, {'clip': True, 'twice': True}), False)
check('without the second look, it is right as often as one look alone', lambda: score(lambda thing: lantern(thing, {'clip': True, 'twice': False})), score(lambda thing: thing['looks'][0] > 0))
check('lantern answers True or False, and not 1 or 0', lambda: type(_sorts([0.9, -0.2], True, True)) is bool and type(_sorts([-0.2, 5], False, False)) is bool)
check('the looks stay as they were, for the rows that do not clip', lambda: _after([3, -1.5]), [3, -1.5])
```
```done
Without the second look, Lantern is one look alone, and loses the whole gap. The two rows without it are equal, and must be: clipping one look never changes whether it is above 0. Without the clipping it is 76.4, half a point above all of it. But that is one seed.
```
```python answer
seed = 7


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32


def noise():
    return (chance() + chance() + chance() + chance() - 2) * 1.5


THINGS = []
for n in range(2000):
    truth = chance() * 2 - 1
    THINGS.append({'truth': truth, 'looks': [truth + noise(), truth + noise()]})


def clip(look):
    return max(-1, min(1, look))


def lantern(thing, parts):
    first, second = thing['looks']
    if not parts['twice']:
        second = first
    if parts['clip']:
        first = clip(first)
        second = clip(second)
    return (first + second) / 2 > 0


def score(method):
    right = 0
    for thing in THINGS:
        if method(thing) == (thing['truth'] > 0):
            right += 1
    return right * 100 / len(THINGS)


ROWS = [
    ('Lantern, all of it', {'clip': True, 'twice': True}),
    ('without the clipping', {'clip': False, 'twice': True}),
    ('without the second look', {'clip': True, 'twice': False}),
    ('without either', {'clip': False, 'twice': False}),
]
scores = []
for name, parts in ROWS:
    got = score(lambda thing: lantern(thing, parts))
    scores.append(got)
    print(f'{name:<24} {got:.1f}')
print('@bars score-of-each-row', scores)
```

## Twenty seeds
Part 2 taught not to trust one run. So run the rows again, on seeds 1 to 20.

On each seed all four rows see the same things, so compare them seed by seed: all of it, less the row without a part. In part 2, the runs of Lantern and of Kite each had draws of their own, so the luck of the draw was mixed into their gap of 0.4. Here both sides see the same draws, so most of that luck cancels, and what the part does is easier to see.

The bars will show what the clipping is worth on each seed. Decide first: on most seeds, does Lantern score lower with the clipping than without it?

> **Then.** Write `tally(differences)`: their mean, and on how many of them the difference is below 0, as the pair `mean, behind`.

```python start seeds.py on
# The same 2000 things as above, but drawn from the seed `start`.
def made(start):
    global seed
    seed = start
    things = []
    for n in range(2000):
        truth = chance() * 2 - 1
        things.append({'truth': truth, 'looks': [truth + noise(), truth + noise()]})
    return things


# The score of Lantern with these parts on these things.
def score_on(things, parts):
    right = 0
    for thing in things:
        if lantern(thing, parts) == (thing['truth'] > 0):
            right += 1
    return right * 100 / len(things)


# The mean of a list of differences, and on how many of them it is below 0.
# `return mean, behind` gives back both, the mean first.
def tally(differences):
    return 0, 0


clipping = []
looking = []
for start in range(1, 21):  # from 1 up to 20: the 21 is where it stops
    things = made(start)
    whole = score_on(things, {'clip': True, 'twice': True})
    clipping.append(whole - score_on(things, {'clip': False, 'twice': True}))
    looking.append(whole - score_on(things, {'clip': True, 'twice': False}))
print('@bars clipping-on-each-seed', [round(difference, 2) for difference in clipping])
for name, differences in [('The clipping', clipping), ('The second look', looking)]:
    mean, behind = tally(differences)
    print(f'{name}: {mean:.1f} on average, behind on {behind} of 20 seeds.')
```
```python tests
def _tallied(differences):
    """What tally gives, with the mean to six places."""
    mean, behind = tally(differences)
    return round(mean, 6), behind


check('the mean of three differences', lambda: _tallied([1, 2, -6])[0], -1.0)
check('behind counts those below 0', lambda: _tallied([1, 2, -6])[1], 1)
check('level is not behind', lambda: _tallied([0, -0.5])[1], 1)
check('the clipping over twenty seeds', lambda: _tallied(clipping), (-0.3225, 18))
check('the second look over twenty seeds', lambda: _tallied(looking), (5.9775, 0))
```
```done
On 20 seeds of 20 the second look is ahead, by about 6 points: that claim held every time. The clipping is behind on 18 of 20, by about 0.3: it is for looks that are now and then wildly off, and this noise has none. One seed could not tell you that. Twenty can. And Lantern uses two looks at each thing, where Plain gets one. We have not measured how long either takes.
```
```python answer
seed = 7


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32


def noise():
    return (chance() + chance() + chance() + chance() - 2) * 1.5


THINGS = []
for n in range(2000):
    truth = chance() * 2 - 1
    THINGS.append({'truth': truth, 'looks': [truth + noise(), truth + noise()]})


def clip(look):
    return max(-1, min(1, look))


def lantern(thing, parts):
    first, second = thing['looks']
    if not parts['twice']:
        second = first
    if parts['clip']:
        first = clip(first)
        second = clip(second)
    return (first + second) / 2 > 0


def score(method):
    right = 0
    for thing in THINGS:
        if method(thing) == (thing['truth'] > 0):
            right += 1
    return right * 100 / len(THINGS)


ROWS = [
    ('Lantern, all of it', {'clip': True, 'twice': True}),
    ('without the clipping', {'clip': False, 'twice': True}),
    ('without the second look', {'clip': True, 'twice': False}),
    ('without either', {'clip': False, 'twice': False}),
]
scores = []
for name, parts in ROWS:
    got = score(lambda thing: lantern(thing, parts))
    scores.append(got)
    print(f'{name:<24} {got:.1f}')
print('@bars score-of-each-row', scores)


def made(start):
    global seed
    seed = start
    things = []
    for n in range(2000):
        truth = chance() * 2 - 1
        things.append({'truth': truth, 'looks': [truth + noise(), truth + noise()]})
    return things


def score_on(things, parts):
    right = 0
    for thing in things:
        if lantern(thing, parts) == (thing['truth'] > 0):
            right += 1
    return right * 100 / len(things)


def tally(differences):
    behind = 0
    for difference in differences:
        if difference < 0:
            behind += 1
    return sum(differences) / len(differences), behind


clipping = []
looking = []
for start in range(1, 21):
    things = made(start)
    whole = score_on(things, {'clip': True, 'twice': True})
    clipping.append(whole - score_on(things, {'clip': False, 'twice': True}))
    looking.append(whole - score_on(things, {'clip': True, 'twice': False}))
print('@bars clipping-on-each-seed', [round(difference, 2) for difference in clipping])
for name, differences in [('The clipping', clipping), ('The second look', looking)]:
    mean, behind = tally(differences)
    print(f'{name}: {mean:.1f} on average, behind on {behind} of 20 seeds.')
```

# When the looks are wild
An ablation is true of the data it was run on. Lantern's noise so far is never beyond 3, and clipping is for looks that are now and then wildly off.

So make them so. Give the noise in each look a one-in-ten chance of being eight times as large, as from a camera that now and then misfires. Then run the same twenty seeds and compare seed by seed, as before.

Here `roll` is a fresh draw of chance, from 0 up to 1, made for each look. A roll below 0.1 comes one time in ten.

Decide first whether the clipping will help now.

> **Try it.** Write `wild(noise, roll)`: the noise eight times as large where `roll` is below 0.1, and unchanged at any other roll.

```python start wild.py id=reading3-wild-py
# Chance from a seed: the same seed gives the same numbers on every run.
seed = 1


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32  # from 0 up to 1


# Noise: as often above 0 as below, about as large as the number itself, never beyond 3.
def noise():
    return (chance() + chance() + chance() + chance() - 2) * 1.5


# The noise eight times as large where the roll is below 0.1, and as it is elsewhere.
# In here `noise` is the number that was handed over, and not the function above.
# A way out with no `return` gives None, and `look` stops: None cannot be added to a number.
def wild(noise, roll):
    return 0.0  # placeholder: replace this line


# One look at a thing, with noise that is now and then wild.
def look(truth):
    return truth + wild(noise(), chance())


# 2000 things from the seed `start`, with two looks at each.
def made(start):
    global seed
    seed = start
    things = []
    for n in range(2000):
        truth = chance() * 2 - 1
        things.append({'truth': truth, 'looks': [look(truth), look(truth)]})
    return things


def clip(look):
    return max(-1, min(1, look))


def lantern(thing, parts):
    first, second = thing['looks']
    if not parts['twice']:
        second = first
    if parts['clip']:
        first = clip(first)
        second = clip(second)
    return (first + second) / 2 > 0


def score_on(things, parts):
    right = 0
    for thing in things:
        if lantern(thing, parts) == (thing['truth'] > 0):
            right += 1
    return right * 100 / len(things)


# The mean of a list of differences, and on how many of them it is below 0.
def tally(differences):
    behind = 0
    for difference in differences:
        if difference < 0:
            behind += 1
    return sum(differences) / len(differences), behind


clipping = []
looking = []
for start in range(1, 21):
    things = made(start)
    whole = score_on(things, {'clip': True, 'twice': True})
    clipping.append(whole - score_on(things, {'clip': False, 'twice': True}))
    looking.append(whole - score_on(things, {'clip': True, 'twice': False}))
print('@bars clipping-on-each-seed', [round(difference, 2) for difference in clipping])
for name, differences in [('The clipping', clipping), ('The second look', looking)]:
    mean, behind = tally(differences)
    print(f'{name}: {mean:.1f} on average, behind on {behind} of 20 seeds.')
```
```python tests
check('a roll below 0.1: eight times as large', lambda: wild(0.5, 0.05), 4.0)
check('a roll of 0.1 or more: as it is', lambda: wild(0.5, 0.1), 0.5)
check('noise below 0 grows below 0', lambda: wild(-0.25, 0.01), -2.0)
check('a roll near 1', lambda: wild(-0.25, 0.99), -0.25)
check('with wild looks the clipping is behind on 1 seed of 20', lambda: tally(clipping)[1], 1)
check('and ahead by about half a point', lambda: tally(clipping)[0], 0.4825)
```
```done
Now the clipping helps on 19 seeds of 20, by about 0.5, and the second look still earns about 5. The part that cost a little on calm looks earns a little on wild ones. So an ablation that finds a part does nothing says: nothing, on this data. It may still help elsewhere. Ask what data a paper's ablation was run on.
```
```python answer
seed = 1


def chance():
    global seed
    seed = (seed * 1664525 + 1013904223) % 2**32
    return seed / 2**32


def noise():
    return (chance() + chance() + chance() + chance() - 2) * 1.5


def wild(noise, roll):
    if roll < 0.1:
        return noise * 8
    return noise


def look(truth):
    return truth + wild(noise(), chance())


def made(start):
    global seed
    seed = start
    things = []
    for n in range(2000):
        truth = chance() * 2 - 1
        things.append({'truth': truth, 'looks': [look(truth), look(truth)]})
    return things


def clip(look):
    return max(-1, min(1, look))


def lantern(thing, parts):
    first, second = thing['looks']
    if not parts['twice']:
        second = first
    if parts['clip']:
        first = clip(first)
        second = clip(second)
    return (first + second) / 2 > 0


def score_on(things, parts):
    right = 0
    for thing in things:
        if lantern(thing, parts) == (thing['truth'] > 0):
            right += 1
    return right * 100 / len(things)


def tally(differences):
    behind = 0
    for difference in differences:
        if difference < 0:
            behind += 1
    return sum(differences) / len(differences), behind


clipping = []
looking = []
for start in range(1, 21):
    things = made(start)
    whole = score_on(things, {'clip': True, 'twice': True})
    clipping.append(whole - score_on(things, {'clip': False, 'twice': True}))
    looking.append(whole - score_on(things, {'clip': True, 'twice': False}))
print('@bars clipping-on-each-seed', [round(difference, 2) for difference in clipping])
for name, differences in [('The clipping', clipping), ('The second look', looking)]:
    mean, behind = tally(differences)
    print(f'{name}: {mean:.1f} on average, behind on {behind} of 20 seeds.')
```
