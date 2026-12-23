workspace: history | A history of mathematics
project: hist3 | 3 · Zero and algebra
in: history | A history of mathematics

# Zero, and the digits we write
**When and where:** India, in the first centuries CE. A dot for an empty place is in the Bakhshali manuscript, though its date is argued: tests of its leaves gave dates from the 3rd to the 10th century. **Who:** in 628, Brahmagupta gave rules for zero as a number of its own: a number less itself is zero, and zero times any number is zero.

**What changed:** ten digits, place value and a zero. Adding and multiplying became steps done on paper, digit by digit, with a **carry**, which anyone could learn. Al-Khwarizmi wrote on these digits in Baghdad around 825, and Fibonacci's *Liber Abaci* of 1202 brought them to Europe's merchants.

> **Try it.** Make `add` keep only the last digit of `here` and carry the rest, and not forget a carry at the end.

```python start zero.py
def add(a, b):
    """Two numbers as lists of digits, the largest place first: their sum, the same way."""
    a, b = a[::-1], b[::-1]              # the ones first
    out, carry = [], 0
    for i in range(max(len(a), len(b))):
        here = (a[i] if i < len(a) else 0) + (b[i] if i < len(b) else 0) + carry
        out.append(here)
    return out[::-1]


print('407 + 96 =', add([4, 0, 7], [9, 6]))
print('999 + 1 =', add([9, 9, 9], [1]))
```
```python tests
check('12 + 3', lambda: add([1, 2], [3]), [1, 5])
check('407 + 96', lambda: add([4, 0, 7], [9, 6]), [5, 0, 3])
check('999 + 1', lambda: add([9, 9, 9], [1]), [1, 0, 0, 0])
```
```done
This is the very loop a processor's adder does, in base 2, with a wire for the carry.
```
```python answer
def add(a, b):
    a, b = a[::-1], b[::-1]
    out, carry = [], 0
    for i in range(max(len(a), len(b))):
        here = (a[i] if i < len(a) else 0) + (b[i] if i < len(b) else 0) + carry
        out.append(here % 10)
        carry = here // 10
    if carry:
        out.append(carry)
    return out[::-1]
```

# Al-Khwarizmi completes the square
**When and where:** about 820, Baghdad. **Who:** Muhammad ibn Musa al-Khwarizmi. His book's title has the word *al-jabr*, which became **algebra**, and his own name became **algorithm**.

**The problem:** one of his examples is a square and ten roots that make thirty-nine: `x² + 10x = 39`. He wrote it all in words, with no negative numbers.

**What changed:** one method for every equation of the kind, and he drew it. A square of side `x`, and two strips of 5 by `x` on two sides. Missing is a corner of 5 by 5. Add 25 to both sides: `(x + 5)² = 64`, so `x + 5 = 8`, and `x = 3`.

The grid shows it.

> **Try it.** Write `solve(b, c)` for `x² + b·x = c`, by completing the square.

```python start square.py
import math


def solve(b, c):
    """The positive x with x² + b·x = c, by completing the square."""
    half = b / 2
    return 0.0


x = solve(10, 39)
print('a square and ten roots are thirty-nine: the root is', x)
print('look:', x * x + 10 * x)
X, HALF = 3, 5
print('@grid square', [[(i >= X) + (j >= X) + 1 for j in range(X + HALF)] for i in range(X + HALF)])
```
```python tests
check('x² + 10x = 39', lambda: solve(10, 39), 3.0)
check('x² + 6x = 16', lambda: solve(6, 16), 2.0)
check('x² + 2x = 3', lambda: solve(2, 3), 1.0)
check('x² + 4x = 7', lambda: solve(4, 7), math.sqrt(11) - 2)
```
```done
The formula for the roots of any quadratic, learned at school, is this picture written in symbols.
```
```python answer
import math


def solve(b, c):
    half = b / 2
    return math.sqrt(c + half * half) - half
```

# Cubics, and numbers that should not exist
**When and where:** Italy, the 1500s. Scipione del Ferro solved one kind of cubic about 1515 and kept it secret. Niccolò Tartaglia found it again in 1535. Gerolamo Cardano printed it in *Ars Magna* in 1545, naming both, against Tartaglia's wish, and a bitter quarrel followed.

**The problem:** for `x³ = p·x + q` the rule needs the root of `(q/2)² - (p/3)³`. For `x³ = 15x + 4` that is the root of -121. Yet `x = 4` is plainly an answer.

**What changed:** in 1572 Rafael Bombelli calculated with such roots by fixed rules, and out came 4. Complex numbers began as a tool for reaching real answers. Python has them: `cmath.sqrt(-121)` is `11j`.

> **Try it.** Write `cardano(p, q)`: `u` is a cube root of `q/2` plus that root, and `x = u + p / (3u)`.

```python start cubic.py
import cmath


def cardano(p, q):
    """A root of x³ = p·x + q, by the rule printed in 1545."""
    under = (q / 2) ** 2 - (p / 3) ** 3
    return 0


for p, q in [(15, 4), (6, 9)]:
    x = complex(cardano(p, q))
    print(f'x³ = {p}x + {q}: under the root is {(q / 2) ** 2 - (p / 3) ** 3}')
    print(f'    and x = {x.real:.6f} + {x.imag:.6f}i')
```
```python tests
x = complex(cardano(15, 4))
check('x³ = 15x + 4', lambda: round(x.real, 9), 4.0)
check('and its i is gone', lambda: abs(x.imag) < 1e-9)
check('x³ = 6x + 9', lambda: round(complex(cardano(6, 9)).real, 9), 3.0)
```
```done
The detour through the root of -121 came back to 4. Today the same numbers run through electrical engineering and quantum physics.
```
```python answer
import cmath


def cardano(p, q):
    under = (q / 2) ** 2 - (p / 3) ** 3
    u = (q / 2 + cmath.sqrt(under)) ** (1 / 3)
    return u + p / (3 * u)
```
