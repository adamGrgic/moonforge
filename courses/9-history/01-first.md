workspace: history | A history of mathematics
project: hist1 | 1 · The first numbers
in: history | A history of mathematics

# Counting in sixties
**When and where:** about 2000 to 1600 BCE, in Mesopotamia, today's Iraq. **Who:** scribes whose names we do not know. Bones with notches are much older, but whether those notches count anything is argued.

**The problem:** accounts of grain, land and silver, which had to be shared and divided.

**What changed:** the scribes wrote numbers on clay in base 60, with **place value**: a sign was worth 1, or 60, or 3,600, by where it stood. Sixty has many divisors (2, 3, 4, 5, 6, 10, 12, 15, 20 and 30), so most fractions they needed came out short. For a long time there was no sign for an empty place; later a mark was used for one inside a number.

We still count 60 seconds, 60 minutes and 360 degrees.

> **Try it.** Write `to_sixty(n)`: the digits of `n` in base 60, the largest place first.

```python start sixty.py
def to_sixty(n):
    """The digits of n in base 60, the largest place first."""
    digits = []
    return digits


for n in [59, 60, 3661, 7200]:
    print(n, 'is', to_sixty(n))
print('the seconds in a day:', to_sixty(24 * 60 * 60))
```
```python tests
check('59', lambda: to_sixty(59), [59])
check('3661 is 1, 1, 1', lambda: to_sixty(3661), [1, 1, 1])
check('7200 has empty places', lambda: to_sixty(7200), [2, 0, 0])
check('a day', lambda: to_sixty(86400), [24, 0, 0])
check('0', lambda: to_sixty(0), [0])
```
```done
The same rule as base 10, with another number. A scribe would see 3661 as an hour, a minute and a second.
```
```python answer
def to_sixty(n):
    digits = []
    while True:
        digits.append(n % 60)
        n //= 60
        if n == 0:
            return digits[::-1]
```

## Tables of reciprocals
The scribes divided by multiplying: to divide by `n`, multiply by `1/n`, read from a table. In base 60 the reciprocal of a number with no prime factors but 2, 3 and 5 ends after a few places: `1/8` is `0;7,30`, seven sixtieths and thirty thirty-six-hundredths. Their tables hold only such **regular** numbers. The reciprocal of 7 never ends, and the tables leave 7 out.

> **Then.** Write `reciprocal(n, places=4)`: the digits of `1/n` in base 60, a whole part and then up to `places` places, stopping once nothing is left; or `None` if it does not end by then.

```python start reciprocal.py on
def reciprocal(n, places=4):
    """1/n in base 60: [0, first place, second, ...], or None if it does not end within `places`."""
    return None


for n in (2, 3, 8, 9, 7, 81):
    print(f'1/{n} =', reciprocal(n))
```
```python tests
check('a half', lambda: reciprocal(2), [0, 30])
check('a third', lambda: reciprocal(3), [0, 20])
check('an eighth', lambda: reciprocal(8), [0, 7, 30])
check('a ninth', lambda: reciprocal(9), [0, 6, 40])
check('a seventh never ends', lambda: reciprocal(7), None)
check('81 takes four places', lambda: reciprocal(81), [0, 0, 44, 26, 40])
check('one is one', lambda: reciprocal(1), [1])
```
```done
Every number of 2s, 3s and 5s ends in base 60, as every number of 2s and 5s ends in base 10. Sixty was chosen, or kept, because so many divisions come out short.
```
```python answer
def to_sixty(n):
    digits = []
    while True:
        digits.append(n % 60)
        n //= 60
        if n == 0:
            return digits[::-1]



from fractions import Fraction


def reciprocal(n, places=4):
    left = Fraction(1, n)
    digits = [int(left)]
    left -= int(left)
    while left and len(digits) <= places:
        left *= 60
        digits.append(int(left))
        left -= int(left)
    return None if left else digits
```

# The root of two on a tablet
**When and where:** about 1800 to 1600 BCE, Mesopotamia. A small round school tablet shows a square with its diagonals, and beside them the number `1;24,51,10` in base 60: `1 + 24/60 + 51/60² + 10/60³`.

That is the diagonal of a square of side 1, the root of 2, right to about six decimal places.

**The problem:** how long is the diagonal? No fraction is exactly right, though nobody yet knew that.

How the scribes found it is not written on the tablet. One method often suggested: take a guess `x`, and the mean of `x` and `2 / x` is a better one. It is called the Babylonian method, but whether they used it is argued.

> **Try it.** Write `better(x)`, and see how many steps from 1 it takes to reach the tablet's digits.

```python start root.py
def better(x):
    """A better guess at the root of 2, from the guess x."""
    return 0.0  # placeholder: replace this line


def in_sixties(x, places=3):
    digits = [int(x)]
    for _ in range(places):
        x = (x - int(x)) * 60
        digits.append(int(x))
    return digits


x = 1.0
for step in range(5):
    print(f'guess {step}: {x:.9f}', in_sixties(x), ' squared:', round(x * x, 9))
    x = better(x)
print('the tablet says:', [1, 24, 51, 10])
```
```python tests
check('better(1)', lambda: better(1.0), 1.5)
check('better(1.5)', lambda: better(1.5), 17 / 12)
check('three steps from 1 give the tablet', lambda: in_sixties(better(better(better(1.0)))), [1, 24, 51, 10])
```
```done
Each step about doubles the right digits. The same idea, almost four thousand years later, is Newton's method.
```
```python answer
def better(x):
    return (x + 2 / x) / 2


def in_sixties(x, places=3):
    digits = [int(x)]
    for _ in range(places):
        x = (x - int(x)) * 60
        digits.append(int(x))
    return digits
```

## A cube root the same way
The same idea finds other roots. For the cube root of 2, a guess `x` is too large if `x³` is above 2, and a better guess is `(2x + 2 / x²) / 3`: two parts the old guess, one part what 2 divided by its square gives.

This is a case of the method Newton wrote down three thousand years later, which part 4 meets.

> **Then.** Write `better3(x)`, and count how many steps from 1 it takes until `x³` is within a millionth of 2.

```python start cube.py on
def better3(x):
    """A better guess at the cube root of 2."""
    return 0.0  # placeholder: replace this line


x, steps = 1.0, 0
while abs(x ** 3 - 2) > 1e-6 and steps < 50:
    x, steps = better3(x), steps + 1
print('after', steps, 'steps:', x)
```
```python tests
check('from 1', lambda: better3(1.0), 4 / 3)
check('it settles on the cube root', lambda: abs(better3(2 ** (1 / 3)) - 2 ** (1 / 3)) < 1e-12, True)
check('five steps from 1', lambda: (lambda x: [x := better3(x) for _ in range(5)][-1])(1.0) ** 3, 2.0000000000000004)
```
```done
Five steps for a cube root right to the last digit Python keeps. Whether the scribes found cube roots so is not known; their tables of cubes are.
```
```python answer
def better(x):
    return (x + 2 / x) / 2


def in_sixties(x, places=3):
    digits = [int(x)]
    for _ in range(places):
        x = (x - int(x)) * 60
        digits.append(int(x))
    return digits



def better3(x):
    return (2 * x + 2 / (x * x)) / 3


x, steps = 1.0, 0
while abs(x ** 3 - 2) > 1e-6 and steps < 50:
    x, steps = better3(x), steps + 1
print('after', steps, 'steps:', x)
```

# Egyptian fractions
**When and where:** about 1550 BCE, Egypt. The scribe Ahmes copied a book of problems, now called the Rhind papyrus, from one some two hundred years older.

**The problem:** sharing. Three loaves among five people.

**What changed, and what did not:** Egyptian scribes wrote every fraction (but 2/3) as a sum of different **unit fractions**, one over a whole number. Three fifths was `1/2 + 1/10`. The papyrus begins with a table of `2/n` for odd `n`, worked out by methods we can only partly follow.

One way that always works was written down much later, by Fibonacci in 1202: take the largest unit fraction that fits, and do the same with what is left. It is called the **greedy** way.

> **Try it.** Write the loop of `egyptian(n, d)`, the greedy way. `math.ceil(1 / left)` gives the next denominator.

```python start unit.py
from fractions import Fraction
import math


def egyptian(n, d):
    """n/d as a sum of different 1/k, each the largest that fits: the denominators."""
    left = Fraction(n, d)
    parts = []
    return parts


for n, d in [(2, 5), (3, 5), (2, 7), (4, 13)]:
    print(f'{n}/{d} =', ' + '.join(f'1/{k}' for k in egyptian(n, d)))
```
```python tests
check('2/5', lambda: egyptian(2, 5), [3, 15])
check('3/5, three loaves among five', lambda: egyptian(3, 5), [2, 10])
check('4/13', lambda: egyptian(4, 13), [4, 18, 468])
check('they add up', lambda: sum(Fraction(1, k) for k in egyptian(5, 121)), Fraction(5, 121))
```
```done
The greedy way always ends, but its denominators can grow enormous. The scribes' tables often found shorter sums.
```
```python answer
from fractions import Fraction
import math


def egyptian(n, d):
    left = Fraction(n, d)
    parts = []
    while left > 0:
        k = math.ceil(1 / left)
        parts.append(k)
        left -= Fraction(1, k)
    return parts
```

## Check the sum
A table copied by hand for two hundred years may hold a mistake. The way to be sure of a row is to add its unit fractions back up, exactly, with fractions and not decimals.

> **Then.** Write `total(parts)`: the exact sum of the unit fractions `1/k` for each `k` in `parts`, as a `Fraction`. Then hold every row of the greedy `2/n` table, for odd `n` from 3 to 101, to it.

```python start total.py on
def total(parts):
    """The exact sum of 1/k for each k."""
    return Fraction(0)


wrong = [n for n in range(3, 102, 2) if total(egyptian(2, n)) != Fraction(2, n)]
print('rows of the 2/n table that do not add up:', wrong)
```
```python tests
check('three fifths', lambda: total([2, 10]), Fraction(3, 5))
check('nothing', lambda: total([]), 0)
check('the greedy table adds up', lambda: all(total(egyptian(2, n)) == Fraction(2, n) for n in range(3, 102, 2)), True)
check('a wrong row is found', lambda: total([3, 6]) == Fraction(2, 5), False)
```
```done
Every row adds up. A fraction kept exactly, with its top and bottom, never drifts the way a decimal does: the same care the scribes took, done by a machine.
```
```python answer
from fractions import Fraction
import math


def egyptian(n, d):
    left = Fraction(n, d)
    parts = []
    while left > 0:
        k = math.ceil(1 / left)
        parts.append(k)
        left -= Fraction(1, k)
    return parts



def total(parts):
    return sum((Fraction(1, k) for k in parts), Fraction(0))


wrong = [n for n in range(3, 102, 2) if total(egyptian(2, n)) != Fraction(2, n)]
print('rows of the 2/n table that do not add up:', wrong)
```

<!-- cell -->

## The first numbers, in order
```diagram
down
title: The first numbers: three peoples and some five hundred years
tally(Notched bones, long before: counts, perhaps):::4 --> clay[Mesopotamia, from about 2000 BCE: base 60 on clay]:::0
clay --> root[About 1800 to 1600 BCE: the root of two on a school tablet]:::1
root --> nile[Egypt, about 1550 BCE: the Rhind papyrus and its unit fractions]:::2
```
