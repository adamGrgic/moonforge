workspace: prob | Probability and statistics
project: prob1 | 1 · Chance in numbers

# Chances that add up to one
Roll two dice and add them. Seven comes up often, and two hardly ever. Why? There are 36 ways the dice can fall, each as likely as the others. Six of them make seven, and only one makes two.

So the **chance** of seven is 6 in 36, and of two it is 1 in 36. A chance is a number from 0 to 1: the share of all the ways.

List everything that can happen, each with its chance, and you have a **distribution**. Its chances add up to 1, because something must happen.

A model that names the next word gives exactly this: a chance for every word it knows.

> **Try it.** Write `chances(outcomes)`: for each thing in the list, the share of the list that it is.

```python start chances.py
def chances(outcomes):
    """From a list of all that can happen, each as likely as the others, to {thing: chance}."""
    shares = {}
    for one in outcomes:
        shares[one] = 0.0
    return shares


two_dice = [a + b for a in range(1, 7) for b in range(1, 7)]
found = chances(two_dice)
print('@bars two-dice', [round(found[total], 3) for total in sorted(found)])
for total in sorted(found):
    print(f'{total:2}  {found[total]:.3f}')
print('together:', round(sum(found.values()), 6))
```
```python tests
_two = [a + b for a in range(1, 7) for b in range(1, 7)]
check('a coin', lambda: chances(['heads', 'tails']), {'heads': 0.5, 'tails': 0.5})
check('three of four are red', lambda: chances(['red', 'red', 'blue', 'red']), {'red': 0.75, 'blue': 0.25})
check('seven with two dice', lambda: chances(_two)[7], 6 / 36)
check('two with two dice', lambda: chances(_two)[2], 1 / 36)
check('eleven kinds of total', lambda: sorted(chances(_two)), list(range(2, 13)))
check('they add up to 1', lambda: sum(chances(_two).values()), 1.0)
```
```done
Where every way is as likely as the others, a chance is found by counting. From here on, a distribution is a dictionary like this one.
```
```python answer
def chances(outcomes):
    counted = {}
    for one in outcomes:
        counted[one] = counted.get(one, 0) + 1
    return {one: count / len(outcomes) for one, count in counted.items()}
```

# What to expect
A stall at a fair sells tickets for 2 coins. You roll a die. A six wins 9 coins, and anything else wins nothing. Should you play?

Nobody knows the next roll. But over many games, one in six wins 9 coins, so a game pays 9 / 6 = 1.5 coins on average. That long-run average is the **expected value**: each value times its chance, added up.

It need not be a value that can happen. A die's expected value is 3.5.

The loss a model is trained on is an expected value too: how wrong it is, averaged over all it may be shown.

> **Try it.** Write `expect(chances)`. Is the ticket worth its 2 coins?

```python start expect.py
def expect(chances):
    """What {value: chance} comes to on average: each value times its chance, added up."""
    return 0.0


die = {face: 1 / 6 for face in range(1, 7)}
stall = {9: 1 / 6, 0: 5 / 6}
print('a die:', expect(die))
print('the stall pays', round(expect(stall), 3), 'coins for each ticket of 2')
```
```python tests
check('a coin worth 0 or 1', lambda: expect({0: 0.5, 1: 0.5}), 0.5)
check('a die', lambda: expect({face: 1 / 6 for face in range(1, 7)}), 3.5)
check('the stall', lambda: expect({9: 1 / 6, 0: 5 / 6}), 1.5)
check('a rare large prize', lambda: expect({0: 0.999, 1000: 0.001}), 1.0)
check('what is lost counts against', lambda: expect({-2: 0.5, 4: 0.25, 0: 0.25}), 0.0)
```
```done
1.5 coins back for 2 paid: in the long run the stall wins. A price, a bet and a loss are all measured against an expected value.
```
```python answer
def expect(chances):
    return sum(value * chance for value, chance in chances.items())
```

# How far from what to expect
Two jobs pay 100 coins a day on average. One pays 100 every day. The other pays nothing on nine days in ten, and 1000 on the tenth. The same expected value, and a very different life.

**Variance** says how far the values lie from what is expected:

1. take each value's distance from the expected value,
2. square it, so that above and below both count,
3. take the expected value of those squares.

Its root is the **standard deviation**, which is in coins again, and not in coins squared.

The noise in a measurement and the spread of a network's first weights are given as standard deviations. So are many error bars, though not all.

> **Try it.** Write `variance(chances)` and `deviation(chances)`.

```python start variance.py
import math


def expect(chances):
    return sum(value * chance for value, chance in chances.items())


def variance(chances):
    """The expected square of the distance from what is expected."""
    return 0.0


def deviation(chances):
    """The root of the variance."""
    return 0.0


steady = {100: 1.0}
risky = {0: 0.9, 1000: 0.1}
for name, job in (('steady', steady), ('risky', risky)):
    print(f'{name:7} expects {expect(job):6.1f}, give or take {deviation(job):6.1f}')
```
```python tests
check('what is sure does not vary', lambda: variance({100: 1.0}), 0.0)
check('0 or 2', lambda: variance({0: 0.5, 2: 0.5}), 1.0)
check('the risky job', lambda: variance({0: 0.9, 1000: 0.1}), 90000.0)
check('its deviation', lambda: deviation({0: 0.9, 1000: 0.1}), 300.0)
check('a die', lambda: variance({face: 1 / 6 for face in range(1, 7)}), 35 / 12)
check('a die, its deviation', lambda: deviation({face: 1 / 6 for face in range(1, 7)}), (35 / 12) ** 0.5)
```
```done
Give or take 300, against give or take nothing: the same average, and one of them cannot pay the rent. After the mean, the variance is the second number to ask for.
```
```python answer
import math


def expect(chances):
    return sum(value * chance for value, chance in chances.items())


def variance(chances):
    middle = expect(chances)
    return sum(chance * (value - middle) ** 2 for value, chance in chances.items())


def deviation(chances):
    return math.sqrt(variance(chances))
```

# On your own: two wheels at a fair
This part ends without a program to begin from. Everything in it is yours.

A stall has two wheels. Each is a list of the prizes on its slots, every slot as likely as the others: `[0, 0, 0, 10]` pays 10 coins one time in four. Both wheels are spun, and you win the two prizes added together.

Write four things:

- `total(a, b)`: the distribution of that sum, as `{sum: chance}`.
- `expect(chances)`: what a distribution comes to on average.
- `deviation(chances)`: how far from that a game lands, give or take.
- `fair(a, b)`: the price of a ticket at which nobody wins in the long run.

> **Try it.** Write all four. Is a ticket of 5 coins a good buy for the wheels `[0, 0, 0, 10]` and `[1, 2]`? Decide, then run.

```python start wheels.py
# Nothing is given. Write total, expect, deviation and fair, and try them out here.
```
```python tests
_die = [1, 2, 3, 4, 5, 6]
check('two coins', lambda: total([0, 1], [0, 1]), {0: 0.25, 1: 0.5, 2: 0.25})
check('two dice, a seven', lambda: total(_die, _die)[7], 6 / 36)
check('two dice, eleven kinds of sum', lambda: sorted(total(_die, _die)), list(range(2, 13)))
check('two dice, what to expect', lambda: expect(total(_die, _die)), 7.0)
check('two dice, give or take', lambda: deviation(total(_die, _die)), (35 / 6) ** 0.5)
check('the stall, what to expect', lambda: expect(total([0, 0, 0, 10], [1, 2])), 4.0)
check('the stall, give or take', lambda: deviation(total([0, 0, 0, 10], [1, 2])), 19 ** 0.5)
check('a lopsided game', lambda: deviation({0: 0.9, 1000: 0.1}), 300.0)
check('the fair price of the stall', lambda: fair([0, 0, 0, 10], [1, 2]), 4.0)
check('two wheels that are sure', lambda: (fair([3], [4]), deviation(total([3], [4]))), (7.0, 0.0))
```
```done
4 coins back for 5 paid, give or take more than 4: a poor buy, with a few happy winners. You wrote a distribution, its mean and its spread with nothing to lean on. The next parts of this course are not written yet.
```
```python answer
def total(a, b):
    counted = {}
    for one in a:
        for other in b:
            counted[one + other] = counted.get(one + other, 0) + 1
    return {value: count / (len(a) * len(b)) for value, count in counted.items()}


def expect(chances):
    return sum(value * chance for value, chance in chances.items())


def deviation(chances):
    middle = expect(chances)
    return sum(chance * (value - middle) ** 2 for value, chance in chances.items()) ** 0.5


def fair(a, b):
    return expect(total(a, b))
```
