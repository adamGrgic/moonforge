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

## The slowest pair
In 1844 Gabriel Lamé found which pairs make Euclid's way slowest: two Fibonacci numbers in a row, such as 89 and 55. Each remainder is then the Fibonacci number below, and the steps are as many as they can be for numbers that size.

> **Then.** Write `steps(a, b)`: how many rounds Euclid's loop takes. Then find the pair below 100 that takes the most.

```python start slowest.py on
def steps(a, b):
    """How many times the loop of gcd goes round."""
    return 0


pair = max(((a, b) for a in range(1, 100) for b in range(1, a + 1)), key=lambda one: steps(*one))
print('the slowest pair below 100:', pair, 'with', steps(*pair), 'steps')
```
```python tests
check('a pair that divides', lambda: steps(12, 4), 1)
check('89 and 55', lambda: steps(89, 55), 9)
check('the slowest below 100 is a Fibonacci pair', lambda: max(((a, b) for a in range(1, 100) for b in range(1, a + 1)), key=lambda one: steps(*one)), (89, 55))
check('none at all', lambda: steps(7, 0), 0)
```
```done
89 and 55, nine steps. Lamé's proof that the steps grow only with the digits is often called the first result in the study of how long algorithms take.
```
```python answer
def gcd(a, b):
    while b:
        a, b = b, a % b
    return a



def steps(a, b):
    count = 0
    while b:
        a, b = b, a % b
        count += 1
    return count


pair = max(((a, b) for a in range(1, 100) for b in range(1, a + 1)), key=lambda one: steps(*one))
print('the slowest pair below 100:', pair, 'with', steps(*pair), 'steps')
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
    return 0.0, 0.0  # placeholder: replace this line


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

## Further than 96
```sim
// A circle trapped between two polygons, one drawn inside it and one outside. Each step doubles the sides of both: their edges
// close in on the circle's from either side, and the two numbers they give for pi close in on each other.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'first', kind: 'number', default: 6, range: [3, 8, 1], says: 'How many sides the polygons begin with' }],
        measures: [{ name: 'gap' }],
      },
      init: (params) => ({ sides: params.first, doublings: 0 }),
      step: (state) => (state.doublings >= 6 ? state : { sides: state.sides * 2, doublings: state.doublings + 1 }),
      measures: (state) => ({ gap: state.sides * (Math.tan(Math.PI / state.sides) - Math.sin(Math.PI / state.sides)) }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const r = Math.min(view.width, view.height - 40) / 2 - 20;
        const x = view.width / 2, y = (view.height - 30) / 2 + 4;
        const polygon = (radius, colour) => {
          c.strokeStyle = colour;
          c.beginPath();
          for (let at = 0; at <= state.sides; at += 1) {
            const angle = (2 * Math.PI * at) / state.sides - Math.PI / 2;
            const px = x + radius * Math.cos(angle), py = y + radius * Math.sin(angle);
            if (at === 0) c.moveTo(px, py);
            else c.lineTo(px, py);
          }
          c.stroke();
        };
        c.strokeStyle = view.look.ink;
        c.beginPath();
        c.arc(x, y, r, 0, 2 * Math.PI);
        c.stroke();
        polygon(r, view.look.accent);
        polygon(r / Math.cos(Math.PI / state.sides), view.look.tints.orange);
        const inside = state.sides * Math.sin(Math.PI / state.sides), outside = state.sides * Math.tan(Math.PI / state.sides);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`${state.sides} sides: ${inside.toFixed(6)} < pi < ${outside.toFixed(6)}`, 12, view.height - 12);
      },
      says: (state) => `${state.sides} sides.`,
    },
  },
  { title: 'Polygons on either side', steps: 6, rate: 1, charts: ['gap'] },
);
```

Archimedes stopped at 96 sides. Liu Hui went to 3,072. Zu Chongzhi found π between 3.1415926 and 3.1415927, by a method that is lost; polygons of 24,576 sides give it. His bounds were the best known for some nine hundred years.

| Sides | Digits of π pinned down |
|---:|---:|
| 6 | 0 |
| 96 | 2 |
| 3072 | 5 |
| 24576 | 7 |

> **Then.** Write `bounds(sides)`: the outside and inside edges after doubling from 6 to `sides`. Check Zu Chongzhi's two numbers.

```python start further.py on
def bounds(sides):
    """(outside, inside) for a polygon of `sides` sides, doubling from 6."""
    return 2 * math.sqrt(3), 3.0


high, low = bounds(24576)
print(f'{low:.8f} < pi < {high:.8f}')
```
```python tests
check('96 sides, as before', lambda: bounds(96), (outside, inside))
check('six sides', lambda: bounds(6), (2 * math.sqrt(3), 3.0))
check("Zu Chongzhi's numbers", lambda: (lambda b: 3.1415926 < b[1] < b[0] < 3.1415927)(bounds(24576)), True)
```
```done
Twelve doublings, and seven digits held between two polygons. No closer value of π is known to have been found until the 1400s.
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



def bounds(sides):
    outside, inside, at = 2 * math.sqrt(3), 3.0, 6
    while at < sides:
        outside, inside = double(outside, inside)
        at *= 2
    return outside, inside


high, low = bounds(24576)
print(f'{low:.8f} < pi < {high:.8f}')
```

<!-- cell -->

## Proof, in order
```diagram
down
title: From rules that work to reasons why
euclid[About 300 BCE, Alexandria: the Elements]:::0 --> arch[About 250 BCE, Syracuse: Archimedes traps pi]:::1
arch --> liu[263 CE, China: Liu Hui, 3,072 sides]:::2
liu --> zu[The 400s: Zu Chongzhi, seven digits]:::3
```
