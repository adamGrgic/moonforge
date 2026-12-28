workspace: history | A history of mathematics
project: hist5 | 5 · Rigour and new worlds
in: history | A history of mathematics

# What a limit is
**When and where:** the 1800s. Bernard Bolzano in Prague (1817, little read at the time), Augustin-Louis Cauchy in Paris (*Cours d'analyse*, 1821), and Karl Weierstrass, teaching in Berlin from the 1850s.

**The problem:** the calculus worked, but it rested on "infinitely small" amounts that nobody could say clearly. Some results came out wrong.

**What changed:** a definition with no infinitely small things in it. A list of numbers `a(n)` has the **limit** `L` when, for every distance `eps` above 0, there is an `N` after which every term is closer to `L` than `eps`. In 1872 Weierstrass showed a curve with no gaps that has a slope nowhere, which nobody's picture had allowed.

`(1 + 1/n)ⁿ` climbs toward `e`, the number Euler named.

> **Try it.** Write `first_n(eps)`: walk `n` up from 1 until `a(n)` is closer to `L` than `eps`.

```python start limit.py
import math


def a(n):
    return (1 + 1 / n) ** n


L = math.e


def first_n(eps):
    """The first n with |a(n) - L| < eps. This a only climbs toward L,
    so every term after it is closer still."""
    return 1


for n in range(1, 41):
    print('@line terms/a', n, a(n))
    print('@line terms/e', n, L)
for eps in [0.1, 0.01, 0.001]:
    print(f'closer than {eps}: from n = {first_n(eps)} on')
```
```python tests
check('within 0.1', lambda: first_n(0.1), 13)
check('within 0.01', lambda: first_n(0.01), 135)
check('within 0.001', lambda: first_n(0.001), 1359)
check('a(1) is 2, just e - 2 away from e: that is not closer, so the next', lambda: first_n(math.e - 2), 2)
```
```done
Ten times closer takes about ten times as many terms. With such a definition every theorem of the calculus could be proved, and was.
```
```python answer
import math


def a(n):
    return (1 + 1 / n) ** n


L = math.e


def first_n(eps):
    n = 1
    while abs(a(n) - L) >= eps:
        n += 1
    return n
```

## Some come slowly
Not every sequence comes so quickly. The sums `1 - 1/3 + 1/5 - 1/7 + …`, found in India by the Kerala school in the 1400s and later by Leibniz, come to `π/4`, and very slowly.

> **Then.** Write `first_for(seq, limit, eps)`: the first `n` at which `seq(n)` is within `eps` of `limit`, for any sequence. Then try it on those sums.

```python start slow.py on
def first_for(seq, limit, eps):
    """The first n at which seq(n) is closer to limit than eps."""
    return 1


def quarter(n):
    """1 - 1/3 + 1/5 - ..., n terms."""
    return sum((-1) ** k / (2 * k + 1) for k in range(n))


print('(1 + 1/n)^n, within a thousandth:', first_for(a, math.e, 1e-3))
print('the quarter of pi, within a thousandth:', first_for(quarter, math.pi / 4, 1e-3))
```
```python tests
check('as first_n does', lambda: first_for(a, math.e, 1e-2), first_n(1e-2))
check('one over n', lambda: first_for(lambda n: 1 / n, 0, 0.01), 101)
check('the quarter of pi', lambda: first_for(quarter, math.pi / 4, 1e-3), 250)
```
```done
250 terms for three digits of π/4. A limit says only that a sequence gets as close as you like; it says nothing of how soon, and that is often the question that matters.
```
```python answer
import math


def a(n):
    return (1 + 1 / n) ** n


L = math.e


def first_n(eps):
    n = 1
    while abs(a(n) - L) >= eps:
        n += 1
    return n



def first_for(seq, limit, eps):
    n = 1
    while abs(seq(n) - limit) >= eps:
        n += 1
    return n


def quarter(n):
    return sum((-1) ** k / (2 * k + 1) for k in range(n))
```

# Geometry without the fifth postulate
**When and where:** Kazan, 1829: Nikolai Lobachevsky. Hungary, 1832: János Bolyai. Carl Friedrich Gauss had the same thoughts, by his letters, and printed nothing of them.

**The problem:** Euclid's fifth postulate, on parallel lines, looked less plain than the others. For two thousand years people tried to prove it from them, and failed.

**What changed:** they built geometries in which it is false, and which contradict nothing. In 1854 Bernhard Riemann went further: geometry of curved spaces in any number of dimensions. The theory of gravity of 1915 is written in it.

On a sphere the straight lines are great circles, and the angles of a triangle add to **more** than 180 degrees.

> **Try it.** Write `angle_at(a, b, c)`: take from `b` and from `c` their part along `a`, and give the angle between what is left.

```python start sphere.py
import math


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def angle_at(a, b, c):
    """The angle at corner a of a triangle on the sphere of radius 1, in degrees.
    b less dot(a, b) times a points along the sphere from a toward b."""
    return 60.0


def angles(tri):
    a, b, c = tri
    return [angle_at(a, b, c), angle_at(b, c, a), angle_at(c, a, b)]


EIGHTH = [(0, 0, 1), (1, 0, 0), (0, 1, 0)]     # the north pole, and two points on the equator
s = 0.01
SMALL = [(0, 0, 1), (s, 0, math.sqrt(1 - s * s)), (0, s, math.sqrt(1 - s * s))]
for name, tri in [('an eighth of the sphere', EIGHTH), ('a small one', SMALL)]:
    print(name, [round(x, 3) for x in angles(tri)], 'add up to', round(sum(angles(tri)), 3))
```
```python tests
check('an eighth of the sphere has three right angles', lambda: [round(x, 6) for x in angles(EIGHTH)], [90.0, 90.0, 90.0])
check('a small triangle is nearly flat', lambda: abs(sum(angles(SMALL)) - 180) < 0.01)
check('a long thin one', lambda: round(sum(angles([(0, 0, 1), (1, 0, 0), (0.6, 0.8, 0)])), 6), 233.130102)
check('an angle can be wider than a right angle', lambda: round(angles([(0, 0, 1), (1, 0, 0), (-0.6, 0.8, 0)])[0], 6), 126.869898)
```
```done
What is over 180 degrees, in radians, is the triangle's area. The eighth has 90 degrees over: π/2, an eighth of the sphere's 4π.
```
```python answer
import math


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def angle_at(a, b, c):
    tb = [y - dot(a, b) * x for x, y in zip(a, b)]
    tc = [y - dot(a, c) * x for x, y in zip(a, c)]
    cos = dot(tb, tc) / math.sqrt(dot(tb, tb) * dot(tc, tc))
    return math.degrees(math.acos(max(-1.0, min(1.0, cos))))


def angles(tri):
    a, b, c = tri
    return [angle_at(a, b, c), angle_at(b, c, a), angle_at(c, a, b)]


EIGHTH = [(0, 0, 1), (1, 0, 0), (0, 1, 0)]
s = 0.01
SMALL = [(0, 0, 1), (s, 0, math.sqrt(1 - s * s)), (0, s, math.sqrt(1 - s * s))]
```

## Three places on the earth
A place on the earth is a point on a sphere, from its latitude and longitude. Any three places are a triangle whose sides run the shortest way along the surface, and its angles add to more than 180 degrees.

> **Then.** Write `on_sphere(lat, lon)`, in degrees, as the point `(cos lat · cos lon, cos lat · sin lon, sin lat)`. Then find the angles of the triangle between the pole and two places on the equator 90 degrees apart.

```python start places.py on
def on_sphere(lat, lon):
    """The point of the unit sphere at this latitude and longitude, in degrees."""
    return (0.0, 0.0, 1.0)


tri = [on_sphere(90, 0), on_sphere(0, 0), on_sphere(0, 90)]
print([round(one, 6) for one in angles(tri)], 'adding to', round(sum(angles(tri)), 6))
```
```python tests
check('the north pole', lambda: [round(x, 9) for x in on_sphere(90, 0)], [0.0, 0.0, 1.0])
check('on the equator', lambda: [round(x, 9) for x in on_sphere(0, 90)], [0.0, 1.0, 0.0])
check('the pole and two places 90 apart', lambda: round(sum(angles([on_sphere(90, 0), on_sphere(0, 0), on_sphere(0, 90)])), 6), 270.0)
check('a small triangle is nearly flat', lambda: abs(sum(angles([on_sphere(0, 0), on_sphere(0, 1), on_sphere(1, 0)])) - 180) < 0.01, True)
```
```done
Three right angles. A pilot flying the shortest way between two cities flies along such a side, which is why the route on a flat map looks bent.
```
```python answer
import math


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def angle_at(a, b, c):
    tb = [y - dot(a, b) * x for x, y in zip(a, b)]
    tc = [y - dot(a, c) * x for x, y in zip(a, c)]
    cos = dot(tb, tc) / math.sqrt(dot(tb, tb) * dot(tc, tc))
    return math.degrees(math.acos(max(-1.0, min(1.0, cos))))


def angles(tri):
    a, b, c = tri
    return [angle_at(a, b, c), angle_at(b, c, a), angle_at(c, a, b)]


EIGHTH = [(0, 0, 1), (1, 0, 0), (0, 1, 0)]
s = 0.01
SMALL = [(0, 0, 1), (s, 0, math.sqrt(1 - s * s)), (0, s, math.sqrt(1 - s * s))]



def on_sphere(lat, lon):
    la, lo = math.radians(lat), math.radians(lon)
    return (math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la))
```

# Galois and groups
**When and where:** France, around 1830. **Who:** Évariste Galois (1811 to 1832), who died at twenty after a duel. His work was printed only in 1846.

**The problem:** formulas with roots solve equations of degree 2, 3 and 4. None was found for degree 5. Paolo Ruffini argued in 1799 that there is none, with gaps; Niels Henrik Abel proved it in 1824. Galois showed **why**.

**What changed:** he looked at the ways the roots can be swapped. Those swaps form a **group**: doing one after another is again one of them, and each can be undone. An equation has a formula exactly when its group breaks down in a certain way. All 120 swaps of five roots do not.

Here a swap is a tuple: what is at place `i` goes to place `p[i]`.

> **Try it.** Write `compose(p, q)`: first `q`, then `p`.

```python start groups.py
def compose(p, q):
    """First q, then p."""
    return (0, 0, 0)  # placeholder: replace this line


def generated(moves):
    """Every swap that can be made by doing these, one after another."""
    found = {tuple(range(len(moves[0])))}
    new = list(found)
    while new:
        more = []
        for a in new:
            for m in moves:
                b = compose(m, a)
                if b not in found:
                    found.add(b)
                    more.append(b)
        new = more
    return found


swap, turn = (1, 0, 2), (1, 2, 0)
print('turn twice:', compose(turn, turn))
print('swap then turn:', compose(turn, swap), ' turn then swap:', compose(swap, turn))
print('a swap and a turn of three make', len(generated([swap, turn])), 'moves')
print('of five:', len(generated([(1, 0, 2, 3, 4), (1, 2, 3, 4, 0)])))
```
```python tests
check('turn twice', lambda: compose((1, 2, 0), (1, 2, 0)), (2, 0, 1))
check('the order matters', lambda: compose(turn, swap) != compose(swap, turn))
check('all six of three things', lambda: len(generated([swap, turn])), 6)
check('all 120 of five', lambda: len(generated([(1, 0, 2, 3, 4), (1, 2, 3, 4, 0)])), 120)
```
```done
Groups are now everywhere: in crystals, in the particles of physics, and in the codes that keep messages secret.
```
```python answer
def compose(p, q):
    return tuple(p[q[i]] for i in range(len(q)))


def generated(moves):
    found = {tuple(range(len(moves[0])))}
    new = list(found)
    while new:
        more = []
        for a in new:
            for m in moves:
                b = compose(m, a)
                if b not in found:
                    found.add(b)
                    more.append(b)
        new = more
    return found


swap, turn = (1, 0, 2), (1, 2, 0)
```

## How often until it returns
Do one move again and again, and sooner or later it comes back to where it began. How many times it takes is its **order**. A swap has order 2, and a turn of three things order 3.

> **Then.** Write `order(p)`: how many times `p` is composed with itself before it is the identity.

```python start order.py on
def order(p):
    """How many times p must be done before everything is back in place."""
    return 1


ring, both = (1, 2, 3, 0), (1, 0, 3, 4, 2)
moves = (('swap', swap), ('turn', turn), ('four in a ring', ring), ('both', both))
for name, move in moves:
    print(name, 'has order', order(move))
```
```python tests
check('a swap', lambda: order(swap), 2)
check('a turn', lambda: order(turn), 3)
check('doing nothing', lambda: order((0, 1, 2)), 1)
check('a swap and a turn at once', lambda: order((1, 0, 3, 4, 2)), 6)
```
```done
A swap of two and a turn of three done at once come back after 6, the least number both 2 and 3 divide. Lagrange proved that the order of any move divides the size of its group.
```
```python answer
def compose(p, q):
    return tuple(p[q[i]] for i in range(len(q)))


def generated(moves):
    found = {tuple(range(len(moves[0])))}
    new = list(found)
    while new:
        more = []
        for a in new:
            for m in moves:
                b = compose(m, a)
                if b not in found:
                    found.add(b)
                    more.append(b)
        new = more
    return found


swap, turn = (1, 0, 2), (1, 2, 0)



def order(p):
    identity = tuple(range(len(p)))
    now, count = p, 1
    while now != identity:
        now, count = compose(p, now), count + 1
    return count
```

<!-- cell -->

## Rigour, in order
```diagram
down
title: The 1800s make old ideas exact, and find new worlds
cauchy[1820s: limits made exact]:::0 --> lob[1829 and 1832: geometry without the fifth postulate]:::1
lob --> galois[1832: Galois, the night before his duel]:::2
```
