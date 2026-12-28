workspace: prob | Probability and statistics
project: prob1 | 1 · Chance in numbers

# Chances that add up to one
## A share of all the ways
Roll two dice and add them. Seven comes up often, and two hardly ever. Why? There are 36 ways the dice can fall, each as likely as the others. Six of them make seven, and only one makes two.

So the **chance** of seven is 6 in 36, and of two it is 1 in 36. A chance is a number from 0 to 1: the share of all the ways.

List everything that can happen, each with its chance, and you have a **distribution**. Its chances add up to 1, because something must happen.

A model that names the next word gives exactly this: a chance for every word it knows.

| Total of two dice | Ways | Chance |
|---:|---:|---:|
| 2 | 1 | 0.028 |
| 3 | 2 | 0.056 |
| 4 | 3 | 0.083 |
| 5 | 4 | 0.111 |
| 6 | 5 | 0.139 |
| 7 | 6 | 0.167 |
| 8 | 5 | 0.139 |
| 9 | 4 | 0.111 |
| 10 | 3 | 0.083 |
| 11 | 2 | 0.056 |
| 12 | 1 | 0.028 |

**In practice.** Genetics counts this way. A Punnett square lists the ways two parents can each pass on one of their two copies of a gene. There are four, each as likely, so a child's chance of a simple inherited trait is a share of four.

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

## The larger of two dice
The same counting answers other questions. Roll two dice and keep the larger: 4 and 6 give 6, and 3 and 3 give 3. Is a 6 as likely as a 1?

Only one way in 36 gives a larger of 1: both dice show 1. Count the ways that give a 6 yourself, before the program counts them.

> **Then.** Fill `larger` with the larger of each of the 36 ways. Decide `LIKELIEST` and `ITS_CHANCE` before you run it.

```python start larger.py on
# The larger of the two dice, for each of the 36 ways they can fall.
larger = []

# Decided before the run: the likeliest larger, and its chance, as a fraction such as 5 / 36.
LIKELIEST = None
ITS_CHANCE = None

found = chances(larger)
print('@bars larger-of-two', [round(found.get(face, 0), 3) for face in range(1, 7)])
for face in sorted(found):
    print(face, round(found[face], 3))
```
```python tests
check('36 ways', lambda: len(larger), 36)
check('a larger of 1', lambda: chances(larger)[1], 1 / 36)
check('a larger of 4', lambda: chances(larger)[4], 7 / 36)
check('the likeliest', lambda: LIKELIEST, 6)
check('its chance', lambda: ITS_CHANCE, 11 / 36)
```
```done
11 ways in 36 for a 6, and 1 for a 1: each face k is the larger in 2k - 1 ways. Some games are won by knowing such a count where others guess.
```
```python answer
def chances(outcomes):
    counted = {}
    for one in outcomes:
        counted[one] = counted.get(one, 0) + 1
    return {one: count / len(outcomes) for one, count in counted.items()}


larger = [max(a, b) for a in range(1, 7) for b in range(1, 7)]

LIKELIEST = 6
ITS_CHANCE = 11 / 36
```

## Ways that are not alike
A chance found by counting needs every way to be as likely as the others. That is easy to break without seeing it.

This program lists two dice as pairs with the smaller first: `(1, 2)` once, and not `(2, 1)` as well. It says a double comes 6 times in 21. Roll two dice a few hundred times, and a double comes about 1 time in 6.

> **Then.** Find why its ways are not alike, and mend `pairs`.

```python start pairs.py on
# Two dice, as pairs of what they show.
pairs = [(a, b) for a in range(1, 7) for b in range(a, 7)]

doubles = chances(['double' if a == b else 'not' for a, b in pairs])
print(len(pairs), 'ways, and a double comes', round(doubles['double'], 3), 'of the time')
```
```python tests
check('a double, 1 time in 6', lambda: chances(['double' if a == b else 'not' for a, b in pairs])['double'], 1 / 6)
check('each way as likely as the others', lambda: len(pairs), 36)
check('a 1 and a 2, either way round', lambda: chances([tuple(sorted(one)) for one in pairs])[(1, 2)], 2 / 36)
```
```done
`(1, 2)` and `(2, 1)` are two ways, and `(3, 3)` is one. In 21 pairs, each double counted as much as two ways did. Good mathematicians have printed this mistake.
```
```python answer
def chances(outcomes):
    counted = {}
    for one in outcomes:
        counted[one] = counted.get(one, 0) + 1
    return {one: count / len(outcomes) for one, count in counted.items()}


pairs = [(a, b) for a in range(1, 7) for b in range(1, 7)]
```

# What to expect
## The long-run average
A stall at a fair sells tickets for 2 coins. You roll a die. A six wins 9 coins, and anything else wins nothing. Should you play?

Nobody knows the next roll. But over many games, one in six wins 9 coins, so a game pays 9 / 6 = 1.5 coins on average. That long-run average is the **expected value**: each value times its chance, added up.

It need not be a value that can happen. A die's expected value is 3.5.

The loss a model is trained on is an expected value too: how wrong it is, averaged over all it may be shown.

```sim
// The stall, played again and again: a six wins the prize, and anything else nothing. Watch the average paid per game:
// it jumps about at first, and settles near the expected value, the prize over 6, which the dashed line marks.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'prize', kind: 'number', default: 9, range: [0, 18, 1], says: 'What a six wins, in coins' },
          { name: 'games', kind: 'number', default: 5, range: [1, 50, 1], says: 'How many games are played each step' },
        ],
        measures: [{ name: 'average' }],
      },
      init: (params, seed) => ({ random: seed, prize: params.prize, games: params.games, played: 0, won: 0, path: [] }),
      step(state) {
        let { random, played, won } = state;
        for (let n = 0; n < state.games; n += 1) {
          const [u, next] = drawn(random);
          random = next;
          played += 1;
          if (u < 1 / 6) won += state.prize;
        }
        return { ...state, random, played, won, path: [...state.path, won / played].slice(-200) };
      },
      measures: (state) => ({ average: state.played ? state.won / state.played : 0 }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const left = 40;
        const right = view.width - 16;
        const top = 24;
        const bottom = view.height - 54;
        const most = Math.max(4, state.prize / 2);
        const y = (v) => bottom - (Math.min(v, most) / most) * (bottom - top);
        c.strokeStyle = view.look.faint;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(left, top);
        c.lineTo(left, bottom);
        c.lineTo(right, bottom);
        c.stroke();
        c.setLineDash([6, 5]);
        c.strokeStyle = view.look.tints.green;
        c.beginPath();
        c.moveTo(left, y(state.prize / 6));
        c.lineTo(right, y(state.prize / 6));
        c.stroke();
        c.strokeStyle = view.look.tints.red;
        c.beginPath();
        c.moveTo(left, y(2));
        c.lineTo(right, y(2));
        c.stroke();
        c.setLineDash([]);
        c.strokeStyle = view.look.accent;
        c.lineWidth = 2;
        c.beginPath();
        state.path.forEach((v, at) => {
          const x = left + ((right - left) * at) / 199;
          if (at === 0) c.moveTo(x, y(v));
          else c.lineTo(x, y(v));
        });
        c.stroke();
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const average = state.played ? state.won / state.played : 0;
        c.fillText(`${state.played} games, ${average.toFixed(2)} coins a game;`, 12, view.height - 30);
        c.fillText(`expected ${(state.prize / 6).toFixed(2)}, the ticket costs 2`, 12, view.height - 12);
      },
      says: (state) => `${state.played} games played, ${(state.played ? state.won / state.played : 0).toFixed(2)} coins a game on average.`,
    },
  },
  { title: 'The stall in the long run', steps: 200, rate: 10, charts: ['average'] },
);
```

**In practice.** Insurance is priced from an expected value: what a customer's claims come to on average, called the pure premium. The price is set above it, to cover costs. People buy all the same, because one large loss could ruin them.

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

## The mean of a square
Now you win the square of the face: 1 coin for a 1, and 36 for a 6. What does a game pay on average?

One way squares 3.5, the mean, and says 12.25. Another squares every face first, and then takes the mean. Are the two the same?

> **Then.** Write `expect_of(f, chances)`: what `f` of the value comes to on average. Decide in `SQUARE_OF_MEAN` whether the first way is right.

```python start square.py on
def expect_of(f, chances):
    """What f(value) comes to on average."""
    return 0.0


die = {face: 1 / 6 for face in range(1, 7)}

# Decided before the run: does the square of the mean give what a game pays? True or False.
SQUARE_OF_MEAN = None

print('the square of the mean:', expect(die) ** 2)
print('the mean of the square:', expect_of(lambda x: x * x, die))
```
```python tests
_die = {face: 1 / 6 for face in range(1, 7)}
check('the mean of the square', lambda: expect_of(lambda x: x * x, _die), 91 / 6)
check('a straight line', lambda: expect_of(lambda x: 2 * x + 1, _die), 8.0)
check('how far from 0, either side', lambda: expect_of(abs, {-1: 0.5, 1: 0.5}), 1.0)
check('what you decided', lambda: SQUARE_OF_MEAN, False)
```
```done
15.17 against 12.25. Averaging and then bending is not bending and then averaging: the 6 pulls the squares up more than the 1 holds them down. For a straight line the two agree. The next lesson is built on this gap.
```
```python answer
def expect(chances):
    return sum(value * chance for value, chance in chances.items())


def expect_of(f, chances):
    return sum(f(value) * chance for value, chance in chances.items())


SQUARE_OF_MEAN = False
```

# How far from what to expect
## Two jobs with one mean
Two jobs pay 100 coins a day on average. One pays 100 every day. The other pays nothing on nine days in ten, and 1000 on the tenth. The same expected value, and a very different life.

**Variance** says how far the values lie from what is expected:

1. take each value's distance from the expected value,
2. square it, so that above and below both count,
3. take the expected value of those squares.

Its square root is the **standard deviation**, which is in coins again, and not in coins squared.

The noise in a measurement and the spread of a network's first weights are given as standard deviations. So are many error bars, though not all.

![Two jobs with the same mean of 100: one never moves from it, the other lands 300 from it, give or take](figures/spread.svg)

**In practice.** Factories watch their machines with a control chart. It marks the usual average of what is measured, and limits that are commonly three standard deviations above and below it. A point outside them is a sign that something has changed.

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

## A shorter way, and its price
Variance has a shorter form: the expected square, less the square of what is expected. It goes through the values once, where the long way goes twice, and many books give it.

On paper the two are equal. A computer keeps about 16 digits of every number, and there they need not be. Large values that differ by little show it.

> **Then.** Write `short_variance`. Decide in `TRUST` which way gives the right variance for the two values near a billion.

```python start short.py on
def short_variance(chances):
    """The expected square, less the square of what is expected."""
    return 0.0


die = {face: 1 / 6 for face in range(1, 7)}
near = {1e9: 0.5, 1e9 + 2: 0.5}
for name, d in (('a die', die), ('two values near a billion', near)):
    print(f'{name:26} the long way {variance(d):.6f}   the short way {short_variance(d):.6f}')

# 'long' or 'short': the way that is right for the values near a billion.
TRUST = None
```
```python tests
check('a die', lambda: short_variance({face: 1 / 6 for face in range(1, 7)}), 35 / 12)
check('the risky job', lambda: short_variance({0: 0.9, 1000: 0.1}), 90000.0)
check('what is sure', lambda: short_variance({7: 1.0}), 0.0)
check('two values with one square', lambda: short_variance({-1: 0.5, 1: 0.5}), 1.0)
check('the way to trust', lambda: TRUST, 'long')
```
```done
The short way said 0 for values a billion apart from 0 and 2 apart from each other. Both of its squares are near 10¹⁸, and the 1 that tells them apart was lost to rounding. Careful code takes the mean away first.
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


def short_variance(chances):
    return sum(chance * value * value for value, chance in chances.items()) - expect(chances) ** 2


TRUST = 'long'
```
```python answer all-in-one-go
def short_variance(chances):
    mean = square = 0
    for value, chance in chances.items():
        mean += value * chance
        square += value ** 2 * chance
    return square - mean ** 2


TRUST = 'long'
```
```python fails squares-as-keys
def expect(chances):
    return sum(value * chance for value, chance in chances.items())


def short_variance(chances):
    return expect({value ** 2: chance for value, chance in chances.items()}) - expect(chances) ** 2


TRUST = 'long'
```

## Move it, stretch it
Add 10 coins to every prize, and the mean goes up by 10. Double every prize, and the mean doubles. What happens to the spread?

Think of the spread as distances from the mean. Moving everything takes the mean along with it. Stretching everything stretches every distance.

> **Then.** Decide, then run: by what does each change multiply the variance, and by what the deviation?

```python start moved.py on
die = {face: 1 / 6 for face in range(1, 7)}
moved = {face + 10: chance for face, chance in die.items()}
doubled = {face * 2: chance for face, chance in die.items()}

# Decided before the run: what each change multiplies the variance by, and the deviation.
ADD_TEN = {'variance': None, 'deviation': None}
DOUBLE = {'variance': None, 'deviation': None}

for name, d in (('the die', die), ('ten more', moved), ('twice as large', doubled)):
    print(f'{name:15} variance {variance(d):.3f}   deviation {deviation(d):.3f}')
```
```python tests
check('ten more, the variance', lambda: ADD_TEN['variance'], 1)
check('ten more, the deviation', lambda: ADD_TEN['deviation'], 1)
check('twice as large, the variance', lambda: DOUBLE['variance'], 4)
check('twice as large, the deviation', lambda: DOUBLE['deviation'], 2)
check('and the die agrees', lambda: round(variance(doubled) / variance(die), 6), DOUBLE['variance'])
```
```done
Moving pulls nothing apart, so the spread stays. Doubling doubles every distance, and squaring makes that 4, while the deviation, back in coins, doubles. So measurements are often rescaled to a deviation of 1 before they are compared.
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


die = {face: 1 / 6 for face in range(1, 7)}
moved = {face + 10: chance for face, chance in die.items()}
doubled = {face * 2: chance for face, chance in die.items()}

ADD_TEN = {'variance': 1, 'deviation': 1}
DOUBLE = {'variance': 4, 'deviation': 2}
```

# On your own: two wheels at a fair
## Nothing to begin from
This part ends without a program to begin from. Everything in it is yours.

A stall has two wheels. Each is a list of the prizes on its slots, every slot as likely as the others: `[0, 0, 0, 10]` pays 10 coins one time in four. Both wheels are spun, and you win the two prizes added together.

Write four things:

- `total(a, b)`: the distribution of that sum, as `{sum: chance}`.
- `expect(chances)`: what a distribution comes to on average.
- `deviation(chances)`: how far from that a game lands, give or take.
- `fair(a, b)`: the price of a ticket at which nobody wins in the long run.

**In practice.** The distribution of a sum of two things that do not affect each other is called a convolution. The same kind of sum, done with a small grid of numbers over a picture, can blur or sharpen it. Convolutional neural networks are named after it.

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
4 coins back for 5 paid, give or take more than 4: a poor buy, with a few happy winners. You wrote a distribution, its mean and its spread with nothing to lean on.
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

## Three wheels
A larger stall spins three wheels, or ten. Build the sum of any number of them one wheel at a time: what the wheels so far come to is a distribution, and the next wheel is added to it. `total` will not do for that: it takes every slot to be as likely as the others, and these sums are not.

Then spin one wheel three times. What it pays on average triples. Does the give or take triple too?

> **Further.** Write `total_of(wheels)`. Put in `FACTOR` how many times larger the deviation of three spins is than that of one.

```python start three.py on
def total_of(wheels):
    """The distribution of the sum of the prizes of all these wheels."""
    return {}


# How many times larger the deviation of three spins of a wheel is than that of one.
FACTOR = None

wheel = [0, 0, 0, 10]
one, three = total_of([wheel]), total_of([wheel] * 3)
if one and three:
    print('one spin:   ', expect(one), 'give or take', round(deviation(one), 3))
    print('three spins:', expect(three), 'give or take', round(deviation(three), 3))
```
```python tests
_die = [1, 2, 3, 4, 5, 6]
check('one wheel', lambda: total_of([[0, 0, 0, 10]]), {0: 0.75, 10: 0.25})
check('two wheels, as total gives', lambda: total_of([[0, 0, 0, 10], [1, 2]]), total([0, 0, 0, 10], [1, 2]))
check('three coins', lambda: total_of([[0, 1]] * 3), {0: 0.125, 1: 0.375, 2: 0.375, 3: 0.125})
check('three dice, what to expect', lambda: expect(total_of([_die] * 3)), 10.5)
check('three dice, a 3', lambda: total_of([_die] * 3)[3], 1 / 216)
check('the factor, to two places: how many times the give or take of one spin', lambda: FACTOR is not None and abs(FACTOR - 3 ** 0.5) < 0.01)
```
```done
The root of 3, about 1.73, and not 3: highs and lows partly cancel. Spin a wheel n times, and the mean grows n times, the deviation only the root of n. Samples, the next part, is not written yet. Probability for ML is, and goes on from here.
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


def total_of(wheels):
    sums = {0: 1.0}
    for wheel in wheels:
        added = {}
        for value, chance in sums.items():
            for prize in wheel:
                added[value + prize] = added.get(value + prize, 0) + chance / len(wheel)
        sums = added
    return sums


FACTOR = 3 ** 0.5
```

## Many spins
Spin one wheel again and again, and add the prizes up. Step it, and see the mean march on by the same amount each spin while the spread grows ever more slowly. The bars pile up into a hump, whatever the wheel looked like. That hump is called the bell curve.

```sim
// The sum of a wheel spun again and again, one more spin each step. Watch the shape: the mean moves on by the same amount
// every step, while the spread, give or take, grows only with the root of the number of spins, and the bars pile into a hump.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'wheel', kind: 'choice', default: 'die', options: ['die', 'coin', 'stall'], says: 'die is 1 to 6, coin is 0 or 1, stall is 0, 0, 0 and 10' },
          { name: 'most', kind: 'number', default: 12, range: [2, 20, 1], says: 'How many spins it goes up to' },
        ],
        measures: [{ name: 'mean' }, { name: 'deviation' }],
      },
      init(params) {
        const slots = { die: [1, 2, 3, 4, 5, 6], coin: [0, 1], stall: [0, 0, 0, 10] }[params.wheel];
        const one = {};
        for (const s of slots) one[s] = (one[s] ?? 0) + 1 / slots.length;
        return { slots, sums: one, spins: 1, most: params.most };
      },
      step(state) {
        if (state.spins >= state.most) return state;
        const sums = {};
        for (const [value, chance] of Object.entries(state.sums)) {
          for (const s of state.slots) sums[Number(value) + s] = (sums[Number(value) + s] ?? 0) + chance / state.slots.length;
        }
        return { ...state, sums, spins: state.spins + 1 };
      },
      measures(state) {
        const all = Object.entries(state.sums).map(([v, p]) => [Number(v), p]);
        const mean = all.reduce((sum, [v, p]) => sum + v * p, 0);
        const deviation = Math.sqrt(all.reduce((sum, [v, p]) => sum + p * (v - mean) ** 2, 0));
        return { mean, deviation };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const all = Object.entries(state.sums).map(([v, p]) => [Number(v), p]).sort((a, b) => a[0] - b[0]);
        const low = Math.min(...state.slots) * state.most;
        const high = Math.max(...state.slots) * state.most;
        const left = 20;
        const right = view.width - 20;
        const bottom = view.height - 44;
        const tallest = Math.max(...all.map(([, p]) => p));
        const x = (v) => left + ((v - low) / Math.max(1, high - low)) * (right - left);
        const wide = Math.max(2, (right - left) / Math.max(1, high - low + 1) - 1);
        c.fillStyle = view.look.inks[0];
        for (const [v, p] of all) {
          const tall = (p / tallest) * (bottom - 30);
          c.fillRect(x(v) - wide / 2, bottom - tall, wide, tall);
        }
        const mean = all.reduce((sum, [v, p]) => sum + v * p, 0);
        const deviation = Math.sqrt(all.reduce((sum, [v, p]) => sum + p * (v - mean) ** 2, 0));
        c.strokeStyle = view.look.accent;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x(mean - deviation), bottom + 10);
        c.lineTo(x(mean + deviation), bottom + 10);
        c.stroke();
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`${state.spins} spins: mean ${mean.toFixed(2)}, give or take ${deviation.toFixed(2)}`, 12, view.height - 12);
      },
      says: (state) => `The sum of ${state.spins} spins.`,
    },
  },
  { title: 'Spin it again: the sum of many spins', steps: 20, rate: 2, charts: ['mean', 'deviation'] },
);
```
