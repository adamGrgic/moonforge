workspace: kernels | Writing fast kernels
project: kern1 | 1 · Read it before you change it
joins: cuda | CUDA

# Count what it does
A **kernel** is the small loop a card runs in thousands of threads at once. This course makes kernels fast. It needs Computer architecture and memory first: caches, bandwidth and the roofline are from there.

Before a kernel is timed, it is **counted**. Two numbers say most of what will happen:

- its **flops**: every add or multiply of numbers with a point,
- its **bytes**: every number read from memory or written to it, 4 bytes each here.

`y[i] = a * x[i] + y[i]` does 2 flops. It reads `x[i]` and `y[i]`, and writes `y[i]`: 12 bytes. `a` stays in the processor, and moves nothing.

Flops for each byte is the kernel's **intensity**.

> **Try it.** Fill in `dot(n)` and `norm(n)`, as `saxpy(n)` is, and write `intensity(flops, moved)`.

```python start count.py
SIZE = 4    # the bytes of one number


def saxpy(n):
    """y[i] = a * x[i] + y[i], for n places: (flops, bytes moved)."""
    return (2 * n, 3 * SIZE * n)


def dot(n):
    """total += x[i] * y[i], for n places. The total stays in the processor."""
    return (0, 0)


def norm(n):
    """total += x[i] * x[i], for n places. A number read once and used twice moves once."""
    return (0, 0)


def intensity(flops, moved):
    """Flops for each byte moved."""
    return 0.0


for name, kernel in (('saxpy', saxpy), ('dot', dot), ('norm', norm)):
    flops, moved = kernel(1_000_000)
    print(f'{name:6} {flops:8} flops {moved:9} bytes   intensity {intensity(flops, moved):.3f}')
```
```python tests
check('saxpy is as it was', lambda: saxpy(1000), (2000, 12000))
check('dot: two flops, two numbers read', lambda: dot(1000), (2000, 8000))
check('norm: two flops, one number read', lambda: norm(1000), (2000, 4000))
check('dot of one place', lambda: dot(1), (2, 8))
check('the intensity of saxpy', lambda: intensity(2000, 12000), 1 / 6)
check('the intensity of norm', lambda: intensity(*norm(50)), 0.5)
```
```done
A sixth of a flop for each byte: saxpy moves far more than it computes. The next lesson says what that costs.
```
```python answer
SIZE = 4


def saxpy(n):
    return (2 * n, 3 * SIZE * n)


def dot(n):
    return (2 * n, 2 * SIZE * n)


def norm(n):
    return (2 * n, SIZE * n)


def intensity(flops, moved):
    return flops / moved
```

# Two ceilings
A card can do so many flops a second: its **peak**. It can move so many bytes a second between its memory and its cores: its **bandwidth**. A kernel needs both, so it can take no less than the longer of the two:

`least seconds = the larger of flops / peak and bytes / bandwidth`

That is a floor and no measurement: a real run takes longer. Where the first is larger, the kernel is **compute-bound**. Where the second is, it is **memory-bound**, and a faster processor would change nothing.

This is the roofline of Computer architecture and memory, as two divisions.

The card here does 10 million million flops a second, and moves 500 thousand million bytes.

> **Try it.** Write `seconds(flops, moved)` and `bound(flops, moved)`, which says `'compute'` or `'memory'`. Which of the two holds saxpy? Decide, then run.

```python start ceilings.py
PEAK = 10e12         # flops a second
BANDWIDTH = 500e9    # bytes a second


def seconds(flops, moved):
    """How long the card needs at least, for so many flops and so many bytes moved."""
    return 0.0


def bound(flops, moved):
    """'compute' or 'memory': which of the two holds it."""
    return 'compute'


n = 1_000_000_000
kernels = {
    'saxpy, a thousand million places': (2 * n, 12 * n),
    'dot, a thousand million places': (2 * n, 8 * n),
    'matrices of 4096 multiplied, in tiles': (2 * 4096 ** 3, 12 * 4096 ** 2),
}
for name, (flops, moved) in kernels.items():
    print(f'{name:38} {seconds(flops, moved) * 1000:6.2f} ms at least, {bound(flops, moved)}-bound')
```
```python tests
check('saxpy', lambda: seconds(2e9, 12e9), 0.024)
check('saxpy is held by memory', lambda: bound(2e9, 12e9), 'memory')
check('matrix multiply', lambda: seconds(2 * 4096 ** 3, 12 * 4096 ** 2), 2 * 4096 ** 3 / 10e12)
check('matrix multiply is held by compute', lambda: bound(2 * 4096 ** 3, 12 * 4096 ** 2), 'compute')
check('many flops for each byte', lambda: seconds(20e9, 1e9), 0.002)
check('many bytes for each flop', lambda: seconds(1e9, 20e9), 0.04)
check('just under 20 flops for each byte', lambda: bound(19e9, 1e9), 'memory')
check('just over', lambda: bound(21e9, 1e9), 'compute')
```
```done
At the least, saxpy's bytes take 120 times as long as its flops. Nothing done to its arithmetic can lower that floor. Fewer bytes can.
```
```python answer
PEAK = 10e12
BANDWIDTH = 500e9


def seconds(flops, moved):
    return max(flops / PEAK, moved / BANDWIDTH)


def bound(flops, moved):
    return 'compute' if flops / PEAK > moved / BANDWIDTH else 'memory'
```

# Read a profile
A **profiler** runs a kernel and says what happened: how long it took, how many flops it did, how many bytes it moved. Read it against the two ceilings:

- bytes moved, by its seconds, by the bandwidth: the share of the bandwidth it used,
- flops, by its seconds, by the peak: the share of the peak.

A share near 1 means the kernel stands under that ceiling. Only fewer bytes, or fewer flops, make it faster.

Both shares small means neither holds it. The time goes elsewhere: threads that wait, a card half empty, a problem too small to fill it. Later parts of this course find those.

> **Try it.** Write `shares(profile)` and `held_by(profile)`: `'memory'`, `'compute'`, or `'neither'` when both shares are under a half. That half is this lesson's rule of thumb, and no law. What holds a plain matrix multiply? Decide, then run.

```python start profile.py
PEAK = 10e12         # flops a second
BANDWIDTH = 500e9    # bytes a second


def shares(profile):
    """(the share of the bandwidth it used, the share of the peak), each from 0 to 1."""
    return (0.0, 0.0)


def held_by(profile):
    """'memory' or 'compute', whichever share is larger, or 'neither' when both are under a half."""
    return 'memory'


# Made-up runs, to practise reading. No card was timed for them.
profiles = {
    'saxpy': {'seconds': 0.030, 'flops': 2e9, 'bytes': 12e9},
    'matrix multiply, plain': {'seconds': 0.60, 'flops': 1.4e11, 'bytes': 2.7e11},
    'matrix multiply, in tiles': {'seconds': 0.016, 'flops': 1.4e11, 'bytes': 2.0e9},
    'saxpy, a thousand places': {'seconds': 0.00002, 'flops': 2e3, 'bytes': 12e3},
}
for name, profile in profiles.items():
    memory, compute = shares(profile)
    print(f'{name:26} bandwidth {memory:6.1%}   peak {compute:6.1%}   held by {held_by(profile)}')
```
```python tests
_saxpy = {'seconds': 0.03, 'flops': 2e9, 'bytes': 12e9}
check('saxpy uses most of the bandwidth', lambda: shares(_saxpy)[0], 0.8)
check('and little of the peak', lambda: shares(_saxpy)[1], 2e9 / 0.03 / 10e12)
check('saxpy is held by memory', lambda: held_by(_saxpy), 'memory')
check('in tiles, by compute', lambda: held_by({'seconds': 0.016, 'flops': 1.4e11, 'bytes': 2.0e9}), 'compute')
check('too small to fill the card', lambda: held_by({'seconds': 0.00002, 'flops': 2e3, 'bytes': 12e3}), 'neither')
check('both over a half: the larger', lambda: held_by({'seconds': 1.0, 'flops': 6e12, 'bytes': 450e9}), 'memory')
check('both just under a half', lambda: held_by({'seconds': 1.0, 'flops': 4.9e12, 'bytes': 200e9}), 'neither')
```
```done
Plain matrix multiply should be held by compute, and its profile says memory: it fetches the same numbers again and again. Tiling, next in this course, is the cure.
```
```python answer
PEAK = 10e12
BANDWIDTH = 500e9


def shares(profile):
    return (profile['bytes'] / profile['seconds'] / BANDWIDTH, profile['flops'] / profile['seconds'] / PEAK)


def held_by(profile):
    memory, compute = shares(profile)
    if max(memory, compute) < 0.5:
        return 'neither'
    return 'memory' if memory > compute else 'compute'
```

# On your own: how much is left to win
This part ends with only the card given: its peak and its bandwidth. The rest is yours.

A new kernel: `a[i] = b[i] + s * c[i]`, on numbers of 4 bytes. `s` stays in the processor.

Write three things:

- `triad(n)`: its flops and the bytes it moves for `n` places, as a pair.
- `least(flops, moved)`: the fewest seconds the card can need for so much.
- `left(profile)`: how many times as fast a run could become at best, doing the same work. A profile is as before, `{'seconds': 0.03, 'flops': 2e9, 'bytes': 12e9}`. A run that takes the least already has 1 left.

> **Try it.** Write them. That profile, a made-up one, is the triad over a thousand million places. Is a week of work on it well spent? Decide, then run.

```python start left.py
PEAK = 10e12         # flops a second
BANDWIDTH = 500e9    # bytes a second
```
```python tests
check('the triad, a thousand places', lambda: tuple(triad(1000)), (2000, 12000))
check('the triad, one place', lambda: tuple(triad(1)), (2, 12))
check('the least, held by memory', lambda: least(2e9, 12e9), 0.024)
check('the least, held by compute', lambda: least(20e9, 1e9), 0.002)
check('a run near its ceiling', lambda: left({'seconds': 0.03, 'flops': 2e9, 'bytes': 12e9}), 1.25)
check('a run at its ceiling', lambda: left({'seconds': 0.024, 'flops': 2e9, 'bytes': 12e9}), 1.0)
check('a small run, far under it', lambda: left({'seconds': 0.00002, 'flops': 2e3, 'bytes': 12e3}), 0.00002 / (12e3 / 500e9))
check('a run held by compute', lambda: left({'seconds': 0.016, 'flops': 1.4e11, 'bytes': 2.0e9}), 0.016 / 0.014)
```
```done
At best, this run could become 1.25 times as fast with the same work and memory traffic. To go faster still, it would need to move fewer bytes or use a card with more bandwidth. Count, find the ceiling, read the run: now the week can go to a kernel with more to win. The next parts of this course are not written yet.
```
```python answer
PEAK = 10e12
BANDWIDTH = 500e9


def triad(n):
    return (2 * n, 12 * n)


def least(flops, moved):
    return max(flops / PEAK, moved / BANDWIDTH)


def left(profile):
    return profile['seconds'] / least(profile['flops'], profile['bytes'])
```
