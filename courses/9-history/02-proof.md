workspace: history | A history of mathematics
project: hist2 | 2 · Proof
in: history | A history of mathematics

# Euclid's algorithm
**When and where:** about 300 BCE, Alexandria in Egypt. **Who:** Euclid, of whose life almost nothing is known.

**The problem:** earlier peoples had rules that worked. Greek mathematicians wanted to know **why**, and to be sure.

**What changed:** Euclid's *Elements* starts from a few things taken as given, its **axioms**, and from them proves one result after another, each only from what came before. It was taught for more than two thousand years, and proofs are still written in its pattern.

Book VII has a way to find the largest number that measures two others: take the smaller from the larger, over and over. With remainders it is quicker: while `b` is not 0, `a, b` becomes `b, a mod b`. It is one of the oldest algorithms still in use.

> **Try it.** Write `gcd(a, b)`, the greatest common divisor, Euclid's way.

```python start euclid.py
def gcd(a, b):
    """The largest number that measures both a and b."""
    return 1


for a, b in [(1071, 462), (48, 18), (17, 5)]:
    g = gcd(a, b)
    print(f'gcd({a}, {b}) = {g}, so {a}/{b} is {a // g}/{b // g} at its smallest')
```
```python tests
check('gcd(1071, 462)', lambda: gcd(1071, 462), 21)
check('gcd(48, 18)', lambda: gcd(48, 18), 6)
check('gcd(17, 5)', lambda: gcd(17, 5), 1)
check('gcd(2 ** 40, 6 ** 20)', lambda: gcd(2 ** 40, 6 ** 20), 2 ** 20)
```
```done
Few steps even for huge numbers: at most about five for each digit. Programs that keep messages secret use it all the time.
```
```python answer
def gcd(a, b):
    while b:
        a, b = b, a % b
    return a
```

# Archimedes closes in on π
**When and where:** about 250 BCE, Syracuse in Sicily. **Who:** Archimedes (about 287 to 212 BCE).

**The problem:** how many times its width is the edge of a circle? It cannot be measured exactly, so he trapped it.

**What changed:** in *Measurement of a Circle* he drew polygons inside and outside a circle, starting with six sides and doubling to 96. Their edges must lie on either side of the circle's. He found `3 10/71 < π < 3 1/7`.

With a circle of width 1, the polygons' edges double like this: `outside` becomes `2 · outside · inside / (outside + inside)`, and then `inside` becomes the root of the new `outside` times `inside`. In China, Liu Hui in 263 CE and Zu Chongzhi in the 400s went further.

> **Try it.** Write `double`, and see whether 96 sides fall between Archimedes' two fractions.

```python start archimedes.py
import math


def double(outside, inside):
    """From the polygons of n sides about and in a circle of width 1, those of 2n sides."""
    return outside, inside


outside, inside, sides = 2 * math.sqrt(3), 3.0, 6
while sides < 96:
    outside, inside = double(outside, inside)
    sides *= 2
    print(f'{sides:3} sides: {inside:.6f} < pi < {outside:.6f}')
print('Archimedes said: 223/71 =', round(223 / 71, 6), 'and 22/7 =', round(22 / 7, 6))
```
```python tests
check('12 sides, outside', lambda: double(2 * math.sqrt(3), 3.0)[0], 12 * math.tan(math.pi / 12))
check('12 sides, inside', lambda: double(2 * math.sqrt(3), 3.0)[1], 12 * math.sin(math.pi / 12))
check('96 sides: inside is above 223/71', lambda: inside > 223 / 71)
check('and outside below 22/7', lambda: outside < 22 / 7)
```
```done
Squeezing what you want between two things you can work out: the same idea is the heart of the calculus, nineteen centuries later.
```
```python answer
import math


def double(outside, inside):
    outside = 2 * outside * inside / (outside + inside)
    inside = math.sqrt(outside * inside)
    return outside, inside


outside, inside, sides = 2 * math.sqrt(3), 3.0, 6
while sides < 96:
    outside, inside = double(outside, inside)
    sides *= 2
```
