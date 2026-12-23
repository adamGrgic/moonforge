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

# The root of two on a tablet
**When and where:** about 1800 to 1600 BCE, Mesopotamia. A small round school tablet shows a square with its diagonals, and beside them the number `1;24,51,10` in base 60: `1 + 24/60 + 51/60² + 10/60³`.

That is the diagonal of a square of side 1, the root of 2, right to about six decimal places.

**The problem:** how long is the diagonal? No fraction is exactly right, though nobody yet knew that.

How the scribes found it is not written on the tablet. One method often suggested: take a guess `x`, and the mean of `x` and `2 / x` is a better one. It is called the Babylonian method, but whether they used it is argued.

> **Try it.** Write `better(x)`, and see how many steps from 1 it takes to reach the tablet's digits.

```python start root.py
def better(x):
    """A better guess at the root of 2, from the guess x."""
    return x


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
