workspace: numbers | Numbers on a machine
project: num2 | 2 · Numbers with a point
joins: learning | Assembly

# Sign, exponent, fraction
## A point that moves
Part 1 kept whole numbers. The weights of a model are numbers such as 0.15625, with a point.

Bits can stand after a point too. There, each place is worth half the one before it: 1/2, 1/4, 1/8, and on. So `1.01` in bits is 1 + 0 + 1/4 = 1.25.

Now move the point. In tens, 1250 can be written 1.25 × 10³. A machine does the same with powers of two, and leaves a single 1 before the point:

- 5 is 1.25 × 2²,
- 0.15625 is 1.25 × 2⁻³.

A power below 0 divides: 2⁻³ is 1 over 2³, which is 1/8.

Any number but 0 can be written this way: a sign, a 1, what stands after the point, and a power of two. It is called a **floating-point** number, because the point moves.

<!-- cell -->

## Three fields
**fp32** keeps such a number in 32 bits, cut into three fields:

| Field | Bits | What it keeps |
|---|---:|---|
| sign | 1 | 0 for plus, 1 for minus |
| exponent | 8 | the power of two, with 127 added |
| fraction | 23 | the places after the point |

```diagram
title: 0.15625 in fp32, from its three fields to the number
s[sign: 0]:::0 --> plus[plus]:::0
e[exponent: 01111100]:::1 --> power[124 - 127 = -3]:::1
f[fraction: 01 and 21 zeros]:::2 --> after[1 + 0.25 = 1.25]:::2
plus --> out(1.25 × 2⁻³ = 0.15625):::3
power --> out
after --> out
```

```learn
num1-bits
```

The 1 before the point is always there, so it is not kept. To that 1 the fraction adds its value as a whole number, divided by 2²³.

Two exponent fields are set apart. All 1s wait for lesson 4. All 0s hold 0, which has no 1 to begin with. They hold some very small numbers too: until the next step, give 0 for them all.

**In practice.** PyTorch is a library for training models. Give it a list of numbers with a point, and it keeps them in fp32 unless you ask for another type. It calls the type `torch.float32`.

> **Try it.** Write `decode(bits)`: from 32 bits to their number. `pattern` asks `struct`, a part of Python, for the bits. The way back is yours to work out, without `struct`.

```python start decode.py
import struct


def pattern(x):
    """The 32 bits of x in fp32. '>f' asks for fp32, with the sign first, and :08b writes 8 bits."""
    return ''.join(f'{byte:08b}' for byte in struct.pack('>f', x))


def value(bits):
    """'1011' is 11, as in part 1."""
    total = 0
    for bit in bits:
        total = total * 2 + (1 if bit == '1' else 0)
    return total


def decode(bits):
    """The number that 32 bits stand for. Python's own numbers have 64 bits.
    Every number of fp32 is among them exactly, so this can give one back."""
    sign, exponent, fraction = bits[0], bits[1:9], bits[9:]
    return 0.0


for x in (1.0, 0.15625, 5.0, -2.5, 100.0, 0.0):
    bits = pattern(x)
    print(f'{x:8} is {bits[0]} {bits[1:9]} {bits[9:]}, decoded {decode(bits)}')
```
```python tests
import random as _random
import struct as _struct


def _number(bits):
    return _struct.unpack('>f', int(bits, 2).to_bytes(4, 'big'))[0]


def _first_wrong(f, patterns):
    return next((bits for bits in patterns if f(bits) != _number(bits)), None)


def _alone(f):
    """What f gives while struct refuses to read or write fp32."""
    names = ('unpack', 'unpack_from', 'iter_unpack', 'Struct')
    kept = {name: getattr(_struct, name) for name in names}

    def guard(real):
        def asked(form, *rest):
            if 'f' in str(form).strip("b'"):
                raise RuntimeError('work it out from the bits: struct would do the lesson for you')
            return real(form, *rest)
        return asked

    for name in names:
        setattr(_struct, name, guard(kept[name]))
    try:
        return f()
    finally:
        for name in names:
            setattr(_struct, name, kept[name])


_rng = _random.Random(13)
_ordinary = [_rng.choice('01') + format(_rng.randint(1, 254), '08b') + format(_rng.randrange(2 ** 23), '023b') for _ in range(300)]
check('0.15625, from its bits alone', lambda: _alone(lambda: [decode('0' + '01111100' + '01' + '0' * 21)]), [0.15625])
check('1', lambda: [decode('0' + '01111111' + '0' * 23)], [1.0])
check('-2.5', lambda: [decode('1' + '10000000' + '01' + '0' * 21)], [-2.5])
check('the last place of the fraction counts', lambda: [decode('0' + '01111111' + '0' * 22 + '1')], [1 + 2.0 ** -23])
check('0', lambda: [decode('0' * 32)], [0.0])
check('the largest there is', lambda: [decode('0' + '11111110' + '1' * 23)], [2.0 ** 128 - 2.0 ** 104])
check('the smallest with a 1 before its point', lambda: [decode('0' + '00000001' + '0' * 23)], [2.0 ** -126])
check('the first of 300 patterns that your computer reads otherwise (None: there is none)', lambda: _first_wrong(decode, _ordinary), None)
```
```done
A sign, a power of two and 23 places are all there is. The sign has a bit of its own here, and is no two's complement: so there are two zeros, and `0.0 == -0.0` is True.
```
```python answer
import struct


def pattern(x):
    return ''.join(f'{byte:08b}' for byte in struct.pack('>f', x))


def value(bits):
    total = 0
    for bit in bits:
        total = total * 2 + (1 if bit == '1' else 0)
    return total


def decode(bits):
    sign, exponent, fraction = bits[0], value(bits[1:9]), value(bits[9:])
    if exponent == 0:
        return 0.0
    size = (1 + fraction / 2 ** 23) * 2.0 ** (exponent - 127)
    return -size if sign == '1' else size
```
```python answer place-by-place
def decode(bits):
    if '1' not in bits[1:9]:
        return 0
    total, worth = 1.0, 0.5
    for bit in bits[9:]:
        if bit == '1':
            total += worth
        worth /= 2
    power = int(bits[1:9], 2) - 127
    while power > 0:
        total, power = total * 2, power - 1
    while power < 0:
        total, power = total / 2, power + 1
    return total * (-1) ** int(bits[0])
```
```python fails no-one-before-the-point
def decode(bits):
    exponent, fraction = int(bits[1:9], 2), int(bits[9:], 2)
    size = fraction / 2 ** 23 * 2.0 ** (exponent - 127)
    return -size if bits[0] == '1' else size
```
```python fails zero-is-not-set-apart
def decode(bits):
    exponent, fraction = int(bits[1:9], 2), int(bits[9:], 2)
    size = (1 + fraction / 2 ** 23) * 2.0 ** (exponent - 127)
    return -size if bits[0] == '1' else size
```
```python fails exponent-in-twos-complement
def decode(bits):
    exponent, fraction = int(bits[1:9], 2), int(bits[9:], 2)
    if exponent == 0:
        return 0.0
    if exponent > 127:
        exponent -= 256
    size = (1 + fraction / 2 ** 23) * 2.0 ** exponent
    return -size if bits[0] == '1' else size
```
```python fails asks-struct
import struct


def decode(bits):
    return struct.unpack('>f', int(bits, 2).to_bytes(4, 'big'))[0]
```

## Closer to nothing
The smallest number with a 1 before its point is 2⁻¹²⁶. Python prints it as `1.1754943508222875e-38`, where `e-38` says "times 10⁻³⁸".

An exponent field of all 0s goes on below it. Two things change there:

- a 0 stands before the point, in place of the 1,
- the power stays at -126.

These are the **subnormal** numbers. They fill the stretch from 2⁻¹²⁶ down to 0 in even steps. With a fraction of all 0s too, the number is 0. So 0 needs no rule of its own.

> **Then.** Write `decode_any(bits)`, which reads these as well and leaves the rest to your `decode`. Which power of two is the smallest number above 0? Decide, then run.

```python start small.py on
def decode_any(bits):
    """As decode, and right for an exponent field of all 0s too."""
    return decode(bits)


zeros = '00000000'
print('the largest of these: ', decode_any('0' + zeros + '1' * 23))
print('the smallest above 0: ', decode_any('0' + zeros + '0' * 22 + '1'))
for power in (-126, -127, -148, -149, -150):
    print(f'2 to the power {power} is {2.0 ** power}')
```
```python tests
import random as _random
import struct as _struct


def _number(bits):
    return _struct.unpack('>f', int(bits, 2).to_bytes(4, 'big'))[0]


def _first_wrong(f, patterns):
    return next((bits for bits in patterns if f(bits) != _number(bits)), None)


_rng = _random.Random(14)
_small = [_rng.choice('01') + '0' * 8 + format(_rng.randrange(2 ** 23), '023b') for _ in range(200)]
_ordinary = [_rng.choice('01') + format(_rng.randint(1, 254), '08b') + format(_rng.randrange(2 ** 23), '023b') for _ in range(200)]
check('a 1 in the first place of the fraction', lambda: [decode_any('0' * 9 + '1' + '0' * 22)], [2.0 ** -127])
check('a 1 in the last place alone', lambda: [decode_any('0' * 31 + '1')], [2.0 ** -149])
check('the same, below 0', lambda: [decode_any('1' + '0' * 30 + '1')], [-2.0 ** -149])
check('0', lambda: [decode_any('0' * 32)], [0.0])
check('0.15625, as before', lambda: [decode_any('0' + '01111100' + '01' + '0' * 21)], [0.15625])
check('the first of 200 small ones that your computer reads otherwise (None: there is none)', lambda: _first_wrong(decode_any, _small), None)
check('the first of 200 others that it reads otherwise (None: there is none)', lambda: _first_wrong(decode_any, _ordinary), None)
```
```done
2⁻¹⁴⁹, about 1.4 × 10⁻⁴⁵: the last of the 23 places, at the power -126. Below it there is only 0. You can now read every pattern of fp32 but those whose exponent field is all 1s.
```
```python answer
import struct


def pattern(x):
    return ''.join(f'{byte:08b}' for byte in struct.pack('>f', x))


def value(bits):
    total = 0
    for bit in bits:
        total = total * 2 + (1 if bit == '1' else 0)
    return total


def decode(bits):
    sign, exponent, fraction = bits[0], value(bits[1:9]), value(bits[9:])
    if exponent == 0:
        return 0.0
    size = (1 + fraction / 2 ** 23) * 2.0 ** (exponent - 127)
    return -size if sign == '1' else size


def decode_any(bits):
    if value(bits[1:9]) > 0:
        return decode(bits)
    size = value(bits[9:]) / 2 ** 23 * 2.0 ** -126
    return -size if bits[0] == '1' else size
```
```python answer in-steps-of-the-smallest
def decode_any(bits):
    exponent, fraction = int(bits[1:9], 2), int(bits[9:], 2)
    steps = fraction if exponent == 0 else (fraction + 2 ** 23) * 2 ** (exponent - 1)
    return (1 - 2 * int(bits[0])) * (steps * 2.0 ** -149)
```
```python fails still-a-1-before-the-point
def decode_any(bits):
    exponent, fraction = int(bits[1:9], 2), int(bits[9:], 2)
    if exponent == 0 and fraction == 0:
        return 0.0
    size = (1 + fraction / 2 ** 23) * 2.0 ** (max(exponent, 1) - 127)
    return -size if bits[0] == '1' else size
```
```python fails the-power-goes-to-127
def decode_any(bits):
    exponent, fraction = int(bits[1:9], 2), int(bits[9:], 2)
    size = ((1 if exponent else 0) + fraction / 2 ** 23) * 2.0 ** (exponent - 127)
    return -size if bits[0] == '1' else size
```

# The gaps between numbers
## Twice as far apart
From 1 up to 2 the power stays, and only the fraction changes. It has 2²³ patterns, so the numbers of fp32 lie 2⁻²³ apart there, about 0.00000012.

From 2 up to 4 there are as many patterns, for a stretch twice as long. So they lie twice as far apart, and from 4 up to 8 twice as far again. What falls between is not in fp32.

```sim
// The numbers of a made-up small format, marked one after another from 1 up to 16. Each step marks the next one there is. With
// every doubling the marks lie twice as far apart: from 1 to 2 there are as many of them as from 8 to 16.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'fraction', kind: 'number', default: 3, range: [1, 3, 1], says: 'Bits of fraction, where fp32 has 23' }],
        measures: [{ name: 'gap' }, { name: 'number' }],
      },
      init: (params) => ({ parts: 2 ** params.fraction, at: 0 }),
      step: (state) => ({ ...state, at: Math.min(state.at + 1, 4 * state.parts) }),
      measures(state) {
        const doubled = 2 ** Math.floor(state.at / state.parts);
        return { gap: doubled / state.parts, number: doubled * (1 + (state.at % state.parts) / state.parts) };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const number = (at) => 2 ** Math.floor(at / state.parts) * (1 + (at % state.parts) / state.parts);
        const wide = view.width - 48;
        const x = (n) => 20 + (n / 16) * wide;
        const y = view.height / 2;
        c.font = '13px sans-serif';
        c.fillStyle = view.look.dim;
        c.fillRect(x(0), y, wide, 1);
        for (const n of [0, 1, 2, 4, 8, 16]) c.fillText(String(n), x(n) - 4, y + 36);
        for (let at = 0; at <= state.at; at += 1) {
          const now = at === state.at;
          c.fillStyle = now ? view.look.accent : view.look.ink;
          c.fillRect(x(number(at)) - (now ? 1.5 : 0.5), y - (now ? 28 : 16), now ? 3 : 1, now ? 44 : 32);
        }
        const gap = 2 ** Math.floor(state.at / state.parts) / state.parts;
        c.fillStyle = view.look.ink;
        c.fillText(`${number(state.at)}, and the next is ${gap} further`, 12, 20);
      },
      says: (state) => `${state.at + 1} numbers marked. The next is ${2 ** Math.floor(state.at / state.parts) / state.parts} further.`,
    },
  },
  { title: 'The numbers there are, from 1 to 16', steps: 32, rate: 4, charts: ['gap'] },
);
```

```learn
num2-decode
```

So the power alone gives the gap. If `x` is 1.something × 2ᵖ, the next number is 2ᵖ⁻²³ further up. To find `p`, halve or double `x` until it is at least 1 and below 2, and count.

**In practice.** JavaScript's usual numbers have 64 bits, with a point. `Number.MAX_SAFE_INTEGER` is 2⁵³ - 1: beyond it, some whole numbers cannot be held. An id larger than that is safer as text.

> **Try it.** Write `gap(x)`: how far apart the numbers of fp32 lie from `x` up. Here `x` is 2⁻¹²⁶ or more, and may itself lie between two of them. How far apart at a million? Decide, then run.

```python start gap.py
def gap(x):
    """How far apart the numbers of fp32 lie, from x up.
    `while x >= 2:` does the lines under it again and again, as long as x is 2 or more."""
    return 2.0 ** -23


for x in (0.125, 1.0, 2.0, 3.0, 1024.0, 1000000.0):
    print(f'from {x:9} up they lie {gap(x)} apart')
```
```python tests
import random as _random
import struct as _struct


def _next_gap(x):
    """The gap your computer has: the number of the next pattern, less x."""
    place = int.from_bytes(_struct.pack('>f', x), 'big')
    return _struct.unpack('>f', (place + 1).to_bytes(4, 'big'))[0] - x


_rng = _random.Random(23)
_some = [_struct.unpack('>f', _struct.pack('>f', _rng.uniform(1, 1.99) * 2.0 ** _rng.randint(-126, 127)))[0] for _ in range(300)]
check('from 1', lambda: [gap(1.0)], [2.0 ** -23])
check('from 2, twice as far', lambda: [gap(2.0)], [2.0 ** -22])
check('from 3, as from 2', lambda: [gap(3.0)], [2.0 ** -22])
check('just below 2, as from 1', lambda: [gap(2 - 2.0 ** -23)], [2.0 ** -23])
check('from an eighth', lambda: [gap(0.125)], [2.0 ** -26])
check('at a million', lambda: [gap(1000000.0)], [0.0625])
check('at 100 000 001, which lies between two of them', lambda: [gap(100000001.0)], [8.0])
check('from 2⁻¹²⁶, the smallest it is asked for', lambda: [gap(2.0 ** -126)], [2.0 ** -149])
check('the first of 300 numbers whose gap your computer has otherwise (None: there is none)', lambda: next((x for x in _some if gap(x) != _next_gap(x)), None), None)
```
```done
At a million they lie 0.0625 apart: 1 000 000.03 is not a number of fp32. The gap grows with the number, so each is held to about seven digits, whatever its size.
```
```python answer
def gap(x):
    power = 0
    while x >= 2:
        x, power = x / 2, power + 1
    while x < 1:
        x, power = x * 2, power - 1
    return 2.0 ** (power - 23)
```
```python answer with-math
import math


def gap(x):
    return math.ldexp(1, math.frexp(x)[1] - 24)
```
```python answer by-the-logarithm
from math import floor, log2


def gap(x):
    return 2 ** (floor(log2(x)) - 23)
```
```python fails the-gap-of-64-bits
import math


def gap(x):
    return math.ulp(x)
```
```python fails the-next-number-less-x
import struct


def gap(x):
    place = int.from_bytes(struct.pack('>f', x), 'big')
    return struct.unpack('>f', (place + 1).to_bytes(4, 'big'))[0] - x
```
```python fails a-share-of-x
def gap(x):
    return x * 2.0 ** -23
```
```python fails two-is-not-yet-doubled
def gap(x):
    power = 0
    while x > 2:
        x, power = x / 2, power + 1
    while x < 1:
        x, power = x * 2, power - 1
    return 2.0 ** (power - 23)
```

## Whole numbers go missing
Go up far enough, and the gap is more than 1. From there on, some whole numbers are missing.

Which ones? From one power of two up to the next, the numbers of fp32 are the multiples of the gap there. So a whole number `n` is held if the gap divides it with nothing left over. In Python, `n % gap(n)` is what is left over.

> **Then.** Write `holds(n)`: True if fp32 holds the whole number `n`, and False if not. Then write in `FIRST` the first whole number it does not hold. Millions come before it, so do not try them all: from where is the gap more than 1? Decide, then run.

```python start whole.py on
import struct

# The first whole number that fp32 does not hold. None means no value: write yours in its place.
FIRST = None


def fp32(x):
    """The number of fp32 nearest to x: into its 32 bits with struct, and back."""
    return struct.unpack('>f', struct.pack('>f', x))[0]


def holds(n):
    """True if fp32 holds the whole number n."""
    return True


for n in (1000, 1000001, 100000001, 100000008):
    print(f'{n:9}: held? {holds(n)}. The nearest in fp32 is {fp32(n):.0f}')
if FIRST is not None:
    print(f'{FIRST:9}: held? {holds(FIRST)}. The nearest in fp32 is {fp32(FIRST):.0f}')
```
```python tests
import random as _random
import struct as _struct


def _is_held(n):
    return _struct.unpack('>f', _struct.pack('>f', n))[0] == n


_rng = _random.Random(24)
_some = [_rng.randrange(1, 2 ** _rng.randint(1, 40)) for _ in range(200)] + [_rng.randrange(2 ** 23, 2 ** 24) * 2 ** _rng.randint(0, 30) for _ in range(200)]
check('a thousand is held', lambda: holds(1000), True)
check('1 is held', lambda: holds(1), True)
check('100 000 001 is not', lambda: holds(100000001), False)
check('100 000 008 is', lambda: holds(100000008), True)
check('100 000 002 is even, and is not', lambda: holds(100000002), False)
check('a thousand million is held, and one more is not', lambda: [holds(1000000000), holds(1000000001)], [True, False])
check('the first of 400 whole numbers that your computer judges otherwise (None: there is none)', lambda: next((n for n in _some if holds(n) != _is_held(n)), None), None)
check('FIRST is not held, and every whole number before it is', lambda: FIRST == 2 ** 24 + 1)
```
```done
16 777 217, which is 2²⁴ + 1. From 2²⁴ on the gap is 2, and every odd number is missing. A count kept in fp32 that goes up by 1 stops there: 16 777 216 + 1 gives 16 777 216 again.
```
```python answer
import struct

FIRST = 16777217


def gap(x):
    power = 0
    while x >= 2:
        x, power = x / 2, power + 1
    while x < 1:
        x, power = x * 2, power - 1
    return 2.0 ** (power - 23)


def fp32(x):
    return struct.unpack('>f', struct.pack('>f', x))[0]


def holds(n):
    return n % gap(n) == 0
```
```python answer there-and-back
import struct

FIRST = 2 ** 24 + 1


def fp32(x):
    return struct.unpack('>f', struct.pack('>f', x))[0]


def holds(n):
    return fp32(n) == n
```
```python answer by-the-bits
FIRST = 2.0 ** 24 + 1


def holds(n):
    while n % 2 == 0:
        n //= 2
    return n < 2 ** 24
```
```python fails the-last-that-is-held
import struct

FIRST = 16777216


def holds(n):
    return struct.unpack('>f', struct.pack('>f', n))[0] == n
```
```python fails nothing-past-it
FIRST = 16777217


def holds(n):
    return n < FIRST
```
```python fails every-even-one
FIRST = 16777217


def holds(n):
    return n < FIRST or n % 2 == 0
```

## One more in the pattern
Take the pattern of a number above 0, read it as a whole number, and add 1. The last place of the fraction goes up by one. So it is the pattern of the next number.

But what if the fraction is all 1s? Then the 1 is carried out of the fraction and into the exponent. Is what comes out still the next number? Decide, then run.

> **Further.** Write `next_up(bits)`: the pattern with 1 added. `int(bits, 2)` reads bits as a whole number, and `format(n, '032b')` writes one as 32 bits.

```python start next.py on
import struct


def pattern(x):
    return ''.join(f'{byte:08b}' for byte in struct.pack('>f', x))


def number(bits):
    """The number of 32 bits, as your decode_any gave it, by way of struct."""
    return struct.unpack('>f', int(bits, 2).to_bytes(4, 'big'))[0]


def next_up(bits):
    """The pattern after this one."""
    return '0' * 32  # placeholder: replace this line


for bits in (pattern(1.0), '0' + '01111111' + '1' * 23):
    after = next_up(bits)
    print(f'{bits[:9]} {bits[9:]} is {number(bits)}')
    print(f'{after[:9]} {after[9:]} is {number(after)}, and the gap is {gap(number(bits))}')
```
```python tests
import struct as _struct


def _number(bits):
    return _struct.unpack('>f', int(bits, 2).to_bytes(4, 'big'))[0]


check('after 1', lambda: next_up('0' + '01111111' + '0' * 23), '0' + '01111111' + '0' * 22 + '1')
check('after a fraction of all 1s, just below 2', lambda: next_up('0' + '01111111' + '1' * 23), '0' + '10000000' + '0' * 23)
check('after 0', lambda: next_up('0' * 32), '0' * 31 + '1')
check('from the subnormal numbers to the ordinary ones', lambda: next_up('0' * 9 + '1' * 23), '0' + '00000001' + '0' * 23)
check('the number goes up by the gap, for 1 to 100', lambda: [_number(next_up(format(int.from_bytes(_struct.pack('>f', n), 'big'), '032b'))) for n in range(1, 101)], [n + 2.0 ** (n.bit_length() - 24) for n in range(1, 101)])
```
```done
It is: after 1.99999988 comes 2, whose fraction is all 0s and whose power is one more. The fields stand in this order so that the patterns count up as the numbers do. Remember it for the lab.
```
```python answer
import struct


def gap(x):
    power = 0
    while x >= 2:
        x, power = x / 2, power + 1
    while x < 1:
        x, power = x * 2, power - 1
    return 2.0 ** (power - 23)


def pattern(x):
    return ''.join(f'{byte:08b}' for byte in struct.pack('>f', x))


def number(bits):
    return struct.unpack('>f', int(bits, 2).to_bytes(4, 'big'))[0]


def next_up(bits):
    return format(int(bits, 2) + 1, '032b')
```
```python answer from-the-right
def next_up(bits):
    last = bits.rfind('0')
    return bits[:last] + '1' + '0' * (31 - last)
```
```python fails the-fraction-alone
def next_up(bits):
    return bits[:9] + format((int(bits[9:], 2) + 1) % 2 ** 23, '023b')
```
```python fails the-exponent-goes-up
def next_up(bits):
    return format(int(bits, 2) + 2 ** 23, '032b')
```

## From a number to its bits
`decode` went from the bits to the number. Here is the way back, for 5:

- **Sign:** 5 is not below 0, so it is 0.
- **Exponent:** find the power as for `gap`, from `abs(x)`, the number without its sign. Two halvings leave 1.25. So the power is 2, and 2 + 127 is 129.
- **Fraction:** take the 1 from 1.25. The 0.25 left, times 2²³, is 2 097 152.

`format(129, '08b')` writes 129 as 8 bits. It takes whole numbers alone, and `int(2097152.0)` makes one.

> **Further.** Write `bits_of(x)`: the 32 bits of a number that fp32 holds, 2⁻¹²⁶ or more in size. The sign, then the power with 127 added, then the fraction as a whole number. What differs between the bits of 5 and of 10? Decide, then run.

```python start tobits.py on
def bits_of(x):
    """The 32 bits of x, worked out without struct. pattern asks struct: compare with it."""
    return '0' * 32


for x in (1.0, 5.0, 10.0, 0.15625, -2.5):
    bits = bits_of(x)
    print(f'{x:8} is {bits[0]} {bits[1:9]} {bits[9:]}. As in struct? {bits == pattern(x)}')
```
```python tests
import random as _random
import struct as _struct


def _number(bits):
    return _struct.unpack('>f', int(bits, 2).to_bytes(4, 'big'))[0]


def _alone(f):
    """What f gives while struct refuses to read or write fp32."""
    names = ('pack', 'unpack', 'pack_into', 'unpack_from', 'iter_unpack', 'Struct')
    kept = {name: getattr(_struct, name) for name in names}

    def guard(real):
        def asked(form, *rest):
            if 'f' in str(form).strip("b'"):
                raise RuntimeError('work the bits out without struct, here and in what this calls: it would do the step for you')
            return real(form, *rest)
        return asked

    for name in names:
        setattr(_struct, name, guard(kept[name]))
    try:
        return f()
    finally:
        for name in names:
            setattr(_struct, name, kept[name])


_rng = _random.Random(25)
_patterns = [_rng.choice('01') + format(_rng.randint(1, 254), '08b') + format(_rng.randrange(2 ** 23), '023b') for _ in range(300)]
_pairs = [(_number(bits), bits) for bits in _patterns]
check('1, without struct', lambda: _alone(lambda: bits_of(1.0)), '0' + '01111111' + '0' * 23)
check('5', lambda: _alone(lambda: bits_of(5.0)), '0' + '10000001' + '01' + '0' * 21)
check('10', lambda: _alone(lambda: bits_of(10.0)), '0' + '10000010' + '01' + '0' * 21)
check('0.15625, which is below 1', lambda: _alone(lambda: bits_of(0.15625)), '0' + '01111100' + '01' + '0' * 21)
check('-2.5', lambda: _alone(lambda: bits_of(-2.5)), '1' + '10000000' + '01' + '0' * 21)
check('the last place of the fraction', lambda: _alone(lambda: bits_of(1 + 2.0 ** -23)), '0' + '01111111' + '0' * 22 + '1')
check('the largest there is', lambda: _alone(lambda: bits_of(2.0 ** 128 - 2.0 ** 104)), '0' + '11111110' + '1' * 23)
check('2⁻¹²⁶, the smallest it is asked for', lambda: _alone(lambda: bits_of(2.0 ** -126)), '0' + '00000001' + '0' * 23)
check('the first of 300 numbers whose bits your computer has otherwise (None: there is none)', lambda: _alone(lambda: next((x for x, bits in _pairs if bits_of(x) != bits), None)), None)
```
```done
Only the exponent, by one: 10 is 5 doubled, and the fraction stays. That was a number fp32 holds, so nothing had to be rounded. The next lesson is about the others, and the lab asks for the bits of any.
```
```python answer
import struct


def gap(x):
    power = 0
    while x >= 2:
        x, power = x / 2, power + 1
    while x < 1:
        x, power = x * 2, power - 1
    return 2.0 ** (power - 23)


def pattern(x):
    return ''.join(f'{byte:08b}' for byte in struct.pack('>f', x))


def bits_of(x):
    sign = '1' if x < 0 else '0'
    size, power = abs(x), 0
    while size >= 2:
        size, power = size / 2, power + 1
    while size < 1:
        size, power = size * 2, power - 1
    return sign + format(power + 127, '08b') + format(int((size - 1) * 2 ** 23), '023b')
```
```python answer as-one-whole-number
import math


def bits_of(x):
    part, power = math.frexp(abs(x))
    place = (power + 125) * 2 ** 23 + int(part * 2 ** 24)
    if x < 0:
        place += 2 ** 31
    return f'{place:032b}'
```
```python fails the-power-without-127
def bits_of(x):
    size, power = abs(x), 0
    while size >= 2:
        size, power = size / 2, power + 1
    while size < 1:
        size, power = size * 2, power - 1
    return ('1' if x < 0 else '0') + format(power % 256, '08b') + format(int((size - 1) * 2 ** 23), '023b')
```
```python fails the-1-is-kept-in-the-fraction
def bits_of(x):
    size, power = abs(x), 0
    while size >= 2:
        size, power = size / 2, power + 1
    while size < 1:
        size, power = size * 2, power - 1
    return ('1' if x < 0 else '0') + format(power + 127, '08b') + format(int(size * 2 ** 23), '023b')
```
```python fails the-sign-is-forgotten
def bits_of(x):
    size, power = abs(x), 0
    while size >= 2:
        size, power = size / 2, power + 1
    while size < 1:
        size, power = size * 2, power - 1
    return '0' + format(power + 127, '08b') + format(int((size - 1) * 2 ** 23), '023b')
```
```python fails asks-struct
import struct


def pattern(x):
    return ''.join(f'{byte:08b}' for byte in struct.pack('>f', x))


def bits_of(x):
    return pattern(x)
```

# Rounding
## A tenth never ends
In tens, 1/3 is 0.3333…, without end. In bits, 1/10 has no end either: it is 0.000110011001100… So 0.1 is no number of fp32. The nearest one is taken in its place: it is **rounded**.

It is no number of Python's own either. Those have 64 bits, in the same three fields. Each has its own nearest to 0.1:

| Kept in | The nearest to 0.1 |
|---|---|
| fp32, 32 bits | 0.10000000149011612 |
| Python's own, 64 bits | 0.10000000000000000555 |

```learn
num2-gap
```

From here on, each printed number says which it is. `fp32(x)` gives the fp32 number nearest to `x`, handed back as one of Python's.

The result of an add is rounded as well, every time.

**In practice.** A program that handles money can count whole cents. Python's `decimal` module also has a type that counts in tens. After `from decimal import Decimal`, `Decimal('0.1')` is exactly one tenth. The quotes matter.

> **Try it.** Write `total32(x, n)`: the fp32 of `x`, added `n` times, with the total rounded to fp32 after every add. Does ten times 0.1 make 1, in 32 bits or in 64? Decide, then run.

```python start tenths.py
import struct


def fp32(x):
    """The number of fp32 nearest to x: into its 32 bits with struct, and back."""
    return struct.unpack('>f', struct.pack('>f', x))[0]


def total64(x, n):
    """x added n times in Python's own 64 bits, one add at a time.
    Newer versions of Python's sum() make up for what is lost, and can give something else."""
    total = 0.0
    for _ in range(n):
        total = total + x
    return total


def total32(x, n):
    """The same, as a machine of 32 bits does it."""
    return 0.0


for n in (1, 3, 10, 100, 1000):
    print(f'0.1 added {n:4} times: 64 bits {total64(0.1, n)}, 32 bits {total32(0.1, n)}')
```
```python tests
import struct as _struct


def _by_hand(x, n):
    near = lambda one: _struct.unpack('>f', _struct.pack('>f', one))[0]
    total = 0.0
    for _ in range(n):
        total = near(total + near(x))
    return total


check('0.1 once', lambda: [total32(0.1, 1)], [0.10000000149011612])
check('0.1 ten times', lambda: [total32(0.1, 10)], [1.0000001192092896])
check('0.1 a thousand times', lambda: [total32(0.1, 1000)], [99.99904632568359])
check('0.5 ten times: nothing is lost', lambda: [total32(0.5, 10)], [5.0])
check('no times at all', lambda: [total32(0.1, 0)], [0.0])
check('0.7 up to 60 times: how many times it is when your computer first has another total (None: it never has)', lambda: next((n for n in range(61) if total32(0.7, n) != _by_hand(0.7, n)), None), None)
check('the same for 1.1', lambda: next((n for n in range(61) if total32(1.1, n) != _by_hand(1.1, n)), None), None)
```
```done
In neither. In 32 bits it comes to 1.0000001192092896, one gap above 1. In 64 bits it is 0.9999999999999999, just below. After a thousand adds the fp32 total is off by almost 0.001: small errors add up.
```
```python answer
import struct


def fp32(x):
    return struct.unpack('>f', struct.pack('>f', x))[0]


def total64(x, n):
    total = 0.0
    for _ in range(n):
        total = total + x
    return total


def total32(x, n):
    x = fp32(x)
    total = 0.0
    for _ in range(n):
        total = fp32(total + x)
    return total
```
```python answer from-the-one-before
import struct


def fp32(x):
    return struct.unpack('>f', struct.pack('>f', x))[0]


def total32(x, n):
    from functools import reduce
    return reduce(lambda total, one: fp32(total + one), [fp32(x)] * n, 0)
```
```python fails rounded-only-at-the-end
import struct


def fp32(x):
    return struct.unpack('>f', struct.pack('>f', x))[0]


def total32(x, n):
    total = 0.0
    for _ in range(n):
        total = total + x
    return fp32(total)
```
```python fails a-number-of-64-bits-for-one-of-32
def total32(x, n):
    total = 0.0
    for _ in range(n):
        total = total + x
    return total
```
```python fails x-is-left-in-64-bits
import struct


def fp32(x):
    return struct.unpack('>f', struct.pack('>f', x))[0]


def total32(x, n):
    total = 0.0
    for _ in range(n):
        total = fp32(total + x)
    return total
```
```python fails one-multiplication
import struct


def fp32(x):
    return struct.unpack('>f', struct.pack('>f', x))[0]


def total32(x, n):
    return fp32(fp32(x) * n)
```

## Near enough
`total == 1` asks for the very same number, and rounding seldom leaves that. Ask whether the two are **close**: whether `abs(a - b)`, how far apart they are, is small. But how small?

- A fixed amount, such as 0.000001, is too little for large numbers. At ten million, neighbours in fp32 lie 1 apart.
- A share of the larger one grows as the gaps do. But then only 0 itself would be close to 0: next to it, the share is of almost nothing.

So take both: within a share of the larger, **or** within a small fixed amount that you count as nothing. The larger is meant without its sign: -8 is larger than 3.

> **Then.** Write `close(a, b)`, with the share and the fixed amount it is given. Which of the pairs below are close? Decide, then run.

```python start close.py on
def close(a, b, share=0.000001, least=0.000000001):
    """True if a and b are no further apart than `share` of the larger one, or than `least`.
    `max(p, q)` is the larger of two numbers."""
    return a == b


pairs = [('ten tenths in fp32, and 1', total32(0.1, 10), 1.0),
         ('neighbours in fp32', 16777216.0, 16777218.0),
         ('almost nothing, and 0', 0.000000000001, 0.0),
         ('small, and twice as much', 0.00001, 0.00002),
         ('one thousandth more', 1000.0, 1001.0)]
for says, a, b in pairs:
    print(f'{says:26} {a} and {b}: {close(a, b)}')
```
```python tests
check('ten tenths in fp32, and 1', lambda: close(1.0000001192092896, 1.0), True)
check('ten tenths in 64 bits, and 1', lambda: close(0.9999999999999999, 1.0), True)
check('neighbours at 16 million', lambda: close(16777216.0, 16777218.0), True)
check('the same two, below 0', lambda: close(-16777216.0, -16777218.0), True)
check('almost nothing and 0, either way round', lambda: [close(1e-12, 0.0), close(0.0, 1e-12)], [True, True])
check('almost nothing, on both sides of 0', lambda: close(-1e-12, 1e-12), True)
check('0 and 0', lambda: close(0.0, 0.0), True)
check('small, and twice as much, either way round', lambda: [close(0.00001, 0.00002), close(0.00002, 0.00001)], [False, False])
check('a small number is not 0', lambda: [close(0.00001, 0.0), close(0.0, -0.00001)], [False, False])
check('one thousandth more, either way round', lambda: [close(1000.0, 1001.0), close(1001.0, 1000.0)], [False, False])
check('one thousandth more, below 0', lambda: [close(-1000.0, -1001.0), close(-1001.0, -1000.0)], [False, False])
check('5 and -5 are not close', lambda: [close(5.0, -5.0), close(-5.0, 5.0)], [False, False])
check('two very large ones', lambda: [close(1e30, 1.0000001e30), close(1e30, 1.001e30)], [True, False])
check('the share has an edge: 9 and 11 ten-thousandths more than 1000', lambda: [close(1000.0, 1000.0009), close(1000.0, 1000.0011)], [True, False])
check('and so has the fixed amount: 0.5 and 2 thousand-millionths from 0', lambda: [close(0.0, 0.0000000005), close(0.0, 0.000000002)], [True, False])
check('a number is close to itself, with no share and no fixed amount', lambda: [close(3.0, 3.0, 0, 0), close(0.0, 0.0, 0, 0)], [True, True])
check('a larger share is used', lambda: close(100.0, 101.0, 0.05), True)
check('a larger fixed amount is used', lambda: close(0.001, 0.0, 0.000001, 0.01), True)
check('50 and 100 are 50 apart: just half of the larger, and no further', lambda: close(50.0, 100.0, 0.5, 0), True)
check('1 and 1.5 are half apart: just the fixed amount, and no further', lambda: close(1.0, 1.5, 0, 0.5), True)
```
```done
The first three are close, and the last two are not. Python has `math.isclose` for this. Unless you give it a fixed amount, that is 0, so there nothing is close to 0 but 0. What counts as nothing depends on your numbers, so you have to say it.
```
```python answer
import struct


def fp32(x):
    return struct.unpack('>f', struct.pack('>f', x))[0]


def total64(x, n):
    total = 0.0
    for _ in range(n):
        total = total + x
    return total


def total32(x, n):
    x = fp32(x)
    total = 0.0
    for _ in range(n):
        total = fp32(total + x)
    return total


def close(a, b, share=0.000001, least=0.000000001):
    apart = abs(a - b)
    return apart <= share * max(abs(a), abs(b)) or apart <= least
```
```python answer both-added-up
def close(a, b, share=0.000001, least=0.000000001):
    return abs(a - b) <= least + share * abs(b)
```
```python answer with-isclose
import math


def close(a, b, share=0.000001, least=0.000000001):
    return math.isclose(a, b, rel_tol=share, abs_tol=least)
```
```python fails a-fixed-amount-alone
def close(a, b, share=0.000001, least=0.000000001):
    return abs(a - b) <= least
```
```python fails a-share-alone
def close(a, b, share=0.000001, least=0.000000001):
    return abs(a - b) <= share * max(abs(a), abs(b))
```
```python fails the-minus-is-left
def close(a, b, share=0.000001, least=0.000000001):
    return a - b <= max(share * max(abs(a), abs(b)), least)
```
```python fails the-larger-with-its-sign
def close(a, b, share=0.000001, least=0.000000001):
    return abs(a - b) <= max(share * max(a, b), least)
```
```python fails ten-times-the-share
def close(a, b, share=0.000001, least=0.000000001):
    return abs(a - b) <= max(10 * share * max(abs(a), abs(b)), least)
```
```python fails ten-times-the-fixed-amount
def close(a, b, share=0.000001, least=0.000000001):
    return abs(a - b) <= max(share * max(abs(a), abs(b)), 10 * least)
```
```python fails the-edge-is-left-out
def close(a, b, share=0.000001, least=0.000000001):
    return abs(a - b) < max(share * max(abs(a), abs(b)), least)
```
```python fails too-much-counts-as-nothing
def close(a, b, share=0.000001, least=0.000000001):
    return abs(a - b) <= max(share * max(abs(a), abs(b)), 0.0001)
```

## Exactly halfway
16 777 217 lies halfway between two numbers of fp32, 16 777 216 and 16 777 218. Neither is nearer. Which is taken?

The rule: the one whose pattern ends in 0. So a halfway number goes up about as often as down, and the errors do not all pull one way.

To see which that is, count in gaps. The gap here is 2, and 16 777 217 / 2 is 8 388 608.5. The two whole counts beside it are 8 388 608 and 8 388 609. An even count ends in the bit 0, so the even one is taken: 16 777 216.

> **Further.** Write `on_grid(x, gap)`: the multiple of `gap` nearest to `x`, and halfway the one with the even count. `x` is 0 or more. Where does 16 777 219 go? Decide, then run.

```python start halfway.py on
def on_grid(x, gap):
    """The multiple of gap nearest to x. Halfway, the one whose count of gaps is even.
    `int(8.5)` is 8: it drops what stands after the point."""
    return 0.0  # placeholder: replace this line


for n in (16777216, 16777217, 16777218, 16777219, 16777220, 16777221):
    print(f'{n} goes to {on_grid(n, 2.0):.0f}, and in fp32 to {fp32(n):.0f}')
```
```python tests
import random as _random
import struct as _struct

_rng = _random.Random(33)
_some = [_rng.uniform(1, 2) for _ in range(200)]
check('halfway, and down', lambda: [on_grid(16777217, 2.0)], [16777216])
check('halfway, and up', lambda: [on_grid(16777219, 2.0)], [16777220])
check('one that is there already', lambda: [on_grid(16777218, 2.0)], [16777218])
check('halves between whole numbers', lambda: [on_grid(x, 1.0) for x in (0.5, 1.5, 2.5, 3.5)], [0, 2, 2, 4])
check('nearer to the lower one', lambda: [on_grid(2.4, 1.0)], [2])
check('nearer to the upper one', lambda: [on_grid(2.6, 1.0)], [3])
check('0.1, where the gap is 2⁻²⁷', lambda: [on_grid(0.1, 2.0 ** -27)], [0.10000000149011612])
check('the first of 200 numbers from 1 to 2 that your computer rounds otherwise (None: there is none)', lambda: next((x for x in _some if on_grid(x, 2.0 ** -23) != _struct.unpack('>f', _struct.pack('>f', x))[0]), None), None)
```
```done
Up, to 16 777 220: its count of 8 388 610 is even. Python's `round` keeps the same rule, so `round(2.5)` is 2 and `round(3.5)` is 4.
```
```python answer
import struct


def fp32(x):
    return struct.unpack('>f', struct.pack('>f', x))[0]


def total64(x, n):
    total = 0.0
    for _ in range(n):
        total = total + x
    return total


def total32(x, n):
    x = fp32(x)
    total = 0.0
    for _ in range(n):
        total = fp32(total + x)
    return total


def close(a, b, share=0.000001, least=0.000000001):
    apart = abs(a - b)
    return apart <= share * max(abs(a), abs(b)) or apart <= least


def on_grid(x, gap):
    count = int(x / gap)
    rest = x / gap - count
    if rest > 0.5 or (rest == 0.5 and count % 2 == 1):
        count += 1
    return count * gap
```
```python answer with-round
def on_grid(x, gap):
    return round(x / gap) * gap
```
```python fails halfway-is-always-up
def on_grid(x, gap):
    return int(x / gap + 0.5) * gap
```
```python fails cut-off
def on_grid(x, gap):
    return x // gap * gap
```
```python fails halfway-is-always-down
import math


def on_grid(x, gap):
    return math.ceil(x / gap - 0.5) * gap
```

# Infinity, and what is not a number
## Past the largest
The largest number of fp32 lies just below 2¹²⁸, at about 3.4 × 10³⁸. In part 1, a whole number that grew too large wrapped round. A number with a point does not. It becomes **infinity**, written `inf`, or `-inf` below 0.

Some sums have no answer at all, and `0 / 0` is one. They give `nan`, for **not a number**.

Both are kept in the exponent field of all 1s, which was set apart:

| Exponent field | Fraction | What it is |
|---|---|---|
| all 0s | any | 0, or a subnormal number |
| any other | any | an ordinary number |
| all 1s | all 0s | infinity, with its sign |
| all 1s | anything else | not a number, whatever the sign |

```learn
num1-overflow
num2-decode
```

Python's own 64 bits reach to about 1.8 × 10³⁰⁸, so `fp32` below brings each result back to 32 bits.

**In practice.** PyTorch's `torch.autograd.detect_anomaly()` stops with an error when working out how to change the weights gives a `nan`. Turn it on before the model runs, and it can also show the step it came from. It is slow.

> **Try it.** Write `kind(bits)`: `'number'`, `'inf'`, `'-inf'` or `'nan'`. And what do `inf + 1`, `inf - inf` and `nan == nan` give? Decide, then run.

```python start infinity.py
import math
import struct


def fp32(x):
    """The number of fp32 nearest to x. struct stops with an error where x is too large for fp32.
    The lines under `except` are done then: they give infinity, with the sign of x."""
    try:
        return struct.unpack('>f', struct.pack('>f', x))[0]
    except OverflowError:
        return math.copysign(math.inf, x)


def pattern(x):
    return ''.join(f'{byte:08b}' for byte in struct.pack('>f', x))


def kind(bits):
    """'number', 'inf', '-inf' or 'nan'."""
    return 'number'


large = fp32(3e38)  # 3 times 10 to the power 38
inf = fp32(large + large)
nan = fp32(inf - inf)
for says, x in (('3e38', large), ('3e38 + 3e38', inf), ('inf + 1', fp32(inf + 1)),
                ('-3e38 - 3e38', fp32(-large - large)), ('inf - inf', nan)):
    bits = pattern(x)
    print(f'{says:12} is {x}: {bits[0]} {bits[1:9]} {bits[9:]}, {kind(bits)}')
print('nan == nan is', nan == nan)
```
```python tests
check('infinity', lambda: kind('0' + '1' * 8 + '0' * 23), 'inf')
check('infinity below 0', lambda: kind('1' + '1' * 8 + '0' * 23), '-inf')
check('not a number: a 1 in the first place of the fraction', lambda: kind('0' + '1' * 8 + '1' + '0' * 22), 'nan')
check('not a number: a 1 in the last place', lambda: kind('0' + '1' * 8 + '0' * 22 + '1'), 'nan')
check('not a number, with the sign 1', lambda: kind('1' + '1' * 8 + '1' + '0' * 22), 'nan')
check('all 32 bits 1', lambda: kind('1' * 32), 'nan')
check('the largest number', lambda: kind('0' + '1' * 7 + '0' + '1' * 23), 'number')
check('0', lambda: kind('0' * 32), 'number')
check('an ordinary number below 0', lambda: kind('1' + '01111100' + '01' + '0' * 21), 'number')
```
```done
`inf + 1` is still `inf`. `inf - inf` has no answer, so it is `nan`. And `nan == nan` is False: a `nan` equals nothing, not even itself. Ask `math.isnan(x)` instead. The sign bit of a `nan` says nothing, and may differ from one computer to another.
```
```python answer
import math
import struct


def fp32(x):
    try:
        return struct.unpack('>f', struct.pack('>f', x))[0]
    except OverflowError:
        return math.copysign(math.inf, x)


def pattern(x):
    return ''.join(f'{byte:08b}' for byte in struct.pack('>f', x))


def kind(bits):
    if bits[1:9] != '11111111':
        return 'number'
    if '1' in bits[9:]:
        return 'nan'
    return '-inf' if bits[0] == '1' else 'inf'
```
```python answer by-the-place
def kind(bits):
    place = int(bits[1:], 2)
    infinity = 255 * 2 ** 23
    if place > infinity:
        return 'nan'
    return 'number' if place < infinity else {'0': 'inf', '1': '-inf'}[bits[0]]
```
```python fails all-1s-is-infinity
def kind(bits):
    if bits[1:9] == '1' * 8:
        return '-inf' if bits[0] == '1' else 'inf'
    return 'number'
```
```python fails only-one-pattern-is-nan
def kind(bits):
    if bits[1:9] != '1' * 8:
        return 'number'
    if bits[9] == '1':
        return 'nan'
    return '-inf' if bits[0] == '1' else 'inf'
```
```python fails the-sign-is-forgotten
def kind(bits):
    if bits[1:9] != '1' * 8:
        return 'number'
    return 'nan' if '1' in bits[9:] else 'inf'
```

## One bad example
A model learns from a **batch**: some examples worked out together. For each, the **loss** says how far off the model was. The loss of the batch is their mean, and every weight is then changed by what follows from it.

A sum with a `nan` in it is `nan`, and so is a product. So one bad example makes the mean `nan`. What the weights are changed by then usually has a `nan` in it too, and after the change so have the weights.

<!-- cell -->

## Five examples
Python stops with an error at `1 / 0` and at `0 / 0`. The tools that models are trained with go on, with `inf` and `nan`. So does `over(a, b)` below, which divides as they do.

Here an example is two numbers, `a` and `b`. The model says which share of `a² + b²` is `a²`, and `want` is what it should have said.

> **Then.** Write `culprit(losses)`: the place of the first loss that is `nan`, counted from 0, and None if there is none. `math.isnan(x)` asks whether `x` is `nan`. Which of the five examples is it? Decide, then run.

```python start batch.py on
# Nothing above `culprit` needs changing. Read `steps`: it is where the trouble begins.
BATCH = [(3.0, 4.0, 0.5), (1.0, 1.0, 1.0), (1e15, 1.0, 0.0), (2e19, 1e19, 0.5), (0.0, 2.0, 0.5)]


def over(a, b):
    """a / b in fp32, going on where Python stops. (A b of 0 counts as plus 0.)"""
    if b == 0:
        return math.nan if a == 0 or math.isnan(a) else math.copysign(math.inf, a)
    return fp32(a / b)


def steps(a, b, want):
    """The loss of one example, step by step in fp32: a list of names, each with its number."""
    a2 = fp32(fp32(a) * fp32(a))
    b2 = fp32(fp32(b) * fp32(b))
    both = fp32(a2 + b2)
    share = over(a2, both)
    error = fp32(share - fp32(want))
    return [('a squared', a2), ('b squared', b2), ('their sum', both), ('share', share),
            ('loss', fp32(error * error))]


def mean(losses):
    total = 0.0
    for one in losses:
        total = fp32(total + one)
    return over(total, len(losses))


def culprit(losses):
    """The place of the first loss that is not a number, from 0. None if there is none."""
    return None


losses = [steps(a, b, want)[-1][1] for a, b, want in BATCH]
print('the loss of the batch:', mean(losses))
bad = culprit(losses)
print('the culprit is at place', bad)
if bad is not None:
    print('it is', BATCH[bad], 'and without it the loss is', mean(losses[:bad] + losses[bad + 1:]))
```
```python tests
from math import inf as _inf, nan as _nan

check('one nan among numbers', lambda: culprit([0.5, 0.25, _nan, 1.0]), 2)
check('in the first place', lambda: culprit([_nan, 0.5]), 0)
check('in the last place', lambda: culprit([0.5, 0.25, _nan]), 2)
check('none at all', lambda: culprit([0.5, 0.25, 1.0]), None)
check('an infinite loss is not the one', lambda: culprit([0.5, _inf, 2.0, _nan]), 3)
check('a loss of 0 is a number', lambda: culprit([0.0, 0.0]), None)
check('the first of two', lambda: culprit([1.0, _nan, _nan]), 1)
check('the culprit of this batch', lambda: culprit([steps(a, b, want)[-1][1] for a, b, want in [(3.0, 4.0, 0.5), (1.0, 1.0, 1.0), (1e15, 1.0, 0.0), (2e19, 1e19, 0.5), (0.0, 2.0, 0.5)]]), 3)
```
```done
It is the fourth, at place 3. The third is large too, and its loss of 1 is high, but it is a number. Had the fourth loss been `inf` instead of `nan`, the mean would have been `inf`.
```
```python answer
import math
import struct


def fp32(x):
    try:
        return struct.unpack('>f', struct.pack('>f', x))[0]
    except OverflowError:
        return math.copysign(math.inf, x)


def over(a, b):
    if b == 0:
        return math.nan if a == 0 or math.isnan(a) else math.copysign(math.inf, a)
    return fp32(a / b)


def steps(a, b, want):
    a2 = fp32(fp32(a) * fp32(a))
    b2 = fp32(fp32(b) * fp32(b))
    both = fp32(a2 + b2)
    share = over(a2, both)
    error = fp32(share - fp32(want))
    return [('a squared', a2), ('b squared', b2), ('their sum', both), ('share', share),
            ('loss', fp32(error * error))]


def culprit(losses):
    for at, loss in enumerate(losses):
        if math.isnan(loss):
            return at
    return None
```
```python answer not-equal-to-itself
import math
import struct


def fp32(x):
    try:
        return struct.unpack('>f', struct.pack('>f', x))[0]
    except OverflowError:
        return math.copysign(math.inf, x)


def over(a, b):
    if b == 0:
        return math.nan if a == 0 or math.isnan(a) else math.copysign(math.inf, a)
    return fp32(a / b)


def steps(a, b, want):
    a2, b2 = fp32(a * a), fp32(b * b)
    share = over(a2, fp32(a2 + b2))
    return [('a squared', a2), ('b squared', b2), ('share', share), ('loss', fp32((share - want) * (share - want)))]


def culprit(losses):
    return next((at for at, loss in enumerate(losses) if loss != loss), None)
```
```python fails asks-whether-it-equals-nan
import math


def steps(a, b, want):
    return [('loss', math.nan if a == 2e19 else 0.5)]


def culprit(losses):
    for at, loss in enumerate(losses):
        if loss == math.nan:
            return at
    return None
```
```python fails takes-an-infinite-one
import math


def steps(a, b, want):
    return [('loss', math.nan if a == 2e19 else 0.5)]


def culprit(losses):
    for at, loss in enumerate(losses):
        if not math.isfinite(loss):
            return at
    return None
```
```python fails the-largest-loss
import math


def steps(a, b, want):
    return [('loss', math.nan if a == 2e19 else 0.5)]


def culprit(losses):
    return losses.index(max(losses))
```

## Where it began
The loss of the culprit is `nan`, but that is only where the trouble came out. A `nan` often begins as an `inf`, some steps earlier.

```diagram
title: One example, from its two numbers to its loss
a[a]:::0 --> a2[a squared]:::1
b[b]:::0 --> b2[b squared]:::1
a2 --> both[their sum]:::2
b2 --> both
a2 --> share[share: a squared over their sum]:::3
both --> share
share --> loss(loss: how far from want, squared):::4
```

So walk through the steps in their order and stop at the first whose number is not an ordinary one. `math.isfinite(x)` is False for `inf`, `-inf` and `nan`, and True for all others.

> **Further.** Write `began(pairs)`: the name of the first such step in what `steps` gives, and None if there is none. At which step did the culprit go wrong? And where would an example of two 0s? Decide, then run.

```python start began.py on
def began(pairs):
    """The name of the first step whose number is inf, -inf or nan. None if there is none."""
    return None


for example in ((2e19, 1e19, 0.5), (0.0, 0.0, 0.5), (3.0, 4.0, 0.5)):
    print(example)
    for name, number in steps(*example):
        print(f'    {name:10} {number}')
    print('    it began at:', began(steps(*example)))
```
```python tests
from math import inf as _inf, nan as _nan

check('inf first, and nan after it', lambda: began([('one', 1.0), ('two', _inf), ('three', _nan)]), 'two')
check('nan at once', lambda: began([('one', 1.0), ('two', _nan), ('three', _nan)]), 'two')
check('minus infinity counts too', lambda: began([('one', -_inf), ('two', _nan)]), 'one')
check('all are ordinary', lambda: began([('one', 0.0), ('two', -3e38)]), None)
check('an inf that is gone again by the end', lambda: began([('one', 2.0), ('two', _inf), ('three', 0.0)]), 'two')
check('the culprit', lambda: began(steps(2e19, 1e19, 0.5)), 'a squared')
check('two 0s', lambda: began(steps(0.0, 0.0, 0.5)), 'share')
```
```done
The culprit went wrong at `a squared`: 4 × 10³⁸ is past the largest, and `inf / inf` is `nan`. Two 0s go wrong at `share`, with `0 / 0`. In 64 bits the culprit's share would have been 0.8. Dividing `a` and `b` by the larger one first keeps the squares small. Probability for ML saves softmax in a like way.
```
```python answer
import math
import struct


def fp32(x):
    try:
        return struct.unpack('>f', struct.pack('>f', x))[0]
    except OverflowError:
        return math.copysign(math.inf, x)


def over(a, b):
    if b == 0:
        return math.nan if a == 0 or math.isnan(a) else math.copysign(math.inf, a)
    return fp32(a / b)


def steps(a, b, want):
    a2 = fp32(fp32(a) * fp32(a))
    b2 = fp32(fp32(b) * fp32(b))
    both = fp32(a2 + b2)
    share = over(a2, both)
    error = fp32(share - fp32(want))
    return [('a squared', a2), ('b squared', b2), ('their sum', both), ('share', share),
            ('loss', fp32(error * error))]


def began(pairs):
    for name, number in pairs:
        if not math.isfinite(number):
            return name
    return None
```
```python answer by-size
def steps(a, b, want):
    inf = float('inf')
    return [('a squared', inf)] if a else [('a squared', 0.0), ('share', inf - inf)]


def began(pairs):
    odd = [name for name, number in pairs if not abs(number) < float('inf')]
    return odd[0] if odd else None
```
```python fails the-first-nan
import math


def steps(a, b, want):
    return [('a squared', math.inf), ('share', math.nan)] if a else [('share', math.nan)]


def began(pairs):
    for name, number in pairs:
        if math.isnan(number):
            return name
    return None
```
```python fails the-first-inf
import math


def steps(a, b, want):
    return [('a squared', math.inf), ('share', math.nan)] if a else [('share', math.nan)]


def began(pairs):
    for name, number in pairs:
        if abs(number) == math.inf:
            return name
    return None
```
```python fails only-if-the-loss-is-nan
import math


def steps(a, b, want):
    return [('a squared', math.inf), ('share', math.nan)] if a else [('share', math.nan)]


def began(pairs):
    if not math.isnan(pairs[-1][1]):
        return None
    return next(name for name, number in pairs if not math.isfinite(number))
```

# On your own: the nearest number there is
## A pair for every number
This part ends as part 1 did, without a program to begin from.

Write `nearest(x)`. It takes one of Python's own 64-bit numbers, and gives a pair:

- the pattern of the fp32 number nearest to `x`, a string of 32 bits,
- how far that number is from `x`, never below 0.

So `nearest(16777217.0)` gives `('01001011100000000000000000000000', 1.0)`.

```learn
num2-decode
num2-gap
num2-tenths
num2-infinity
```

<!-- cell -->

## The rules

- Halfway, take the pattern that ends in 0.
- The subnormal numbers count too.
- Below 0 the sign bit is 1, even where the nearest is 0.
- After the largest number comes infinity, where 2¹²⁸ would be. Where `x` is nearer to that place than to the largest, or halfway, give infinity, and `math.inf` for how far.
- `x` is never `-0.0`, `inf` or `nan`.

**In practice.** This is the usual rounding of IEEE 754, the standard that fp32 comes from. The standard has other ways too, such as always towards 0. Whoever needs one has to ask for it.

> **Try it.** Work it out from the bits, without `struct`. Is a number a little above the largest already infinity? Decide, then run.

```python start nearest.py
# Nothing is given. Write nearest, and try it out here.
```
```python tests
import random as _random
import struct as _struct
from math import inf as _inf

_LARGEST = 2.0 ** 128 - 2.0 ** 104


def _computers(x):
    """The pair your computer has. struct stops at a number that is too large, which is infinity here."""
    try:
        packed = _struct.pack('>f', x)
    except OverflowError:
        return ('1' if x < 0 else '0') + '1' * 8 + '0' * 23, _inf
    return format(int.from_bytes(packed, 'big'), '032b'), abs(x - _struct.unpack('>f', packed)[0])


def _first_wrong(numbers):
    return next((x for x in numbers if tuple(nearest(x)) != _computers(x)), None)


def _alone(f):
    """What f gives while struct refuses to read or write fp32."""
    names = ('pack', 'unpack', 'pack_into', 'unpack_from', 'iter_unpack', 'Struct')
    kept = {name: getattr(_struct, name) for name in names}

    def guard(real):
        def asked(form, *rest):
            if 'f' in str(form).strip("b'"):
                raise RuntimeError('work it out from the bits: struct would do the lab for you')
            return real(form, *rest)
        return asked

    for name in names:
        setattr(_struct, name, guard(kept[name]))
    try:
        return f()
    finally:
        for name in names:
            setattr(_struct, name, kept[name])


_rng = _random.Random(35)
_sign = lambda: _rng.choice((-1, 1))
_ordinary = [_sign() * _rng.uniform(1, 2) * 2.0 ** _rng.randint(-126, 126) for _ in range(150)]
_small = [_sign() * _rng.uniform(0, 2) * 2.0 ** _rng.randint(-152, -127) for _ in range(150)]
_large = [_sign() * _rng.uniform(1, 2) * 2.0 ** _rng.randint(125, 130) for _ in range(150)]
_halfway = [_sign() * (_rng.randrange(2 ** 23, 2 ** 24) + 0.5) * 2.0 ** _rng.randint(-149, 104) for _ in range(150)]
check('1 is there, and 0 off', lambda: tuple(nearest(1.0)), ('0' + '01111111' + '0' * 23, 0.0))
check('0.1, from its bits alone', lambda: _alone(lambda: tuple(nearest(0.1))), ('00111101110011001100110011001101', 1.4901161138336505e-09))
check('0', lambda: tuple(nearest(0.0)), ('0' * 32, 0.0))
check('halfway, and down', lambda: tuple(nearest(16777217.0)), ('0' + '10010111' + '0' * 23, 1.0))
check('halfway, and up', lambda: tuple(nearest(16777219.0)), ('0' + '10010111' + '0' * 21 + '10', 1.0))
check('halfway below 0, and away from it', lambda: tuple(nearest(-16777219.0)), ('1' + '10010111' + '0' * 21 + '10', 1.0))
check('just below 2, and up to it', lambda: tuple(nearest(2 - 2.0 ** -30)), ('0' + '10000000' + '0' * 23, 2.0 ** -30))
check('halfway to the next power of two', lambda: tuple(nearest(33554431.0)), ('0' + '10011000' + '0' * 23, 1.0))
check('a subnormal number', lambda: tuple(nearest(2.0 ** -149)), ('0' * 31 + '1', 0.0))
check('halfway between it and 0', lambda: tuple(nearest(2.0 ** -150)), ('0' * 32, 2.0 ** -150))
check('far too small, and below 0', lambda: tuple(nearest(-1e-60)), ('1' + '0' * 31, 1e-60))
check('the largest', lambda: tuple(nearest(_LARGEST)), ('0' + '11111110' + '1' * 23, 0.0))
check('above it, and nearer to it than to 2¹²⁸', lambda: tuple(nearest(_LARGEST + 2.0 ** 102)), ('0' + '11111110' + '1' * 23, 2.0 ** 102))
check('halfway to 2¹²⁸', lambda: tuple(nearest(_LARGEST + 2.0 ** 103)), ('0' + '1' * 8 + '0' * 23, _inf))
check('far too large, and below 0', lambda: tuple(nearest(-1e300)), ('1' + '1' * 8 + '0' * 23, _inf))
check('the first of 150 ordinary numbers that your computer has otherwise (None: there is none)', lambda: _first_wrong(_ordinary), None)
check('the first of 150 small ones', lambda: _first_wrong(_small), None)
check('the first of 150 large ones', lambda: _first_wrong(_large), None)
check('the first of 150 that are halfway', lambda: _first_wrong(_halfway), None)
```
```done
Not yet: up to halfway to 2¹²⁸ it still goes down to the largest. Your computer rounds by these rules after every sum, and you have now done it yourself, bit for bit.
```
```python answer
import math


def nearest(x):
    size = abs(x)
    # The power of two at the front of it: never below -126, and 128 where it is too large.
    power = -126
    while power < 128 and size >= 2.0 ** (power + 1):
        power += 1
    # Counted in gaps, and the count rounded.
    gap = 2.0 ** (power - 23)
    count = int(size / gap)
    rest = size / gap - count
    if rest > 0.5 or (rest == 0.5 and count % 2 == 1):
        count += 1
    # The patterns count up as the numbers do, so a count that is carried over is right by itself.
    infinity = 255 * 2 ** 23
    place = min((power + 126) * 2 ** 23 + count, infinity)
    off = math.inf if place == infinity else abs(size - count * gap)
    return ('1' if x < 0 else '0') + format(place, '031b'), off
```
```python answer by-halving-the-patterns
def nearest(x):
    def number(place):
        exponent, fraction = divmod(place, 2 ** 23)
        if exponent == 0:
            return fraction * 2.0 ** -149
        return (2 ** 23 + fraction) * 2.0 ** (exponent - 150)

    size = -x if x < 0 else x
    infinity = 255 * 2 ** 23
    low, high = 0, infinity
    while high - low > 1:
        middle = (low + high) // 2
        if number(middle) <= size:
            low = middle
        else:
            high = middle
    down, up = size - number(low), number(high) - size
    place = low if down < up or (down == up and low % 2 == 0) else high
    off = float('inf') if place == infinity else min(down, up)
    return [('1' if x < 0 else '0') + format(place, '031b'), off]
```
```python answer three-fields-with-round
import math


def nearest(x):
    sign = '1' if x < 0 else '0'
    size = abs(x)
    if size >= 2.0 ** 128 - 2.0 ** 103:
        return sign + '11111111' + '0' * 23, math.inf
    if size < 2.0 ** -126:
        exponent, count = 0, round(size * 2.0 ** 149)
        number = count * 2.0 ** -149
        if count == 2 ** 23:
            exponent, count = 1, 0
    else:
        power = math.frexp(size)[1] - 1
        count = round(size / 2.0 ** (power - 23))
        number = count * 2.0 ** (power - 23)
        if count == 2 ** 24:
            power, count = power + 1, 2 ** 23
        exponent, count = power + 127, count - 2 ** 23
    return sign + format(exponent, '08b') + format(count, '023b'), abs(size - number)
```
```python fails cut-off-and-not-rounded
import math


def nearest(x):
    size = abs(x)
    power = -126
    while power < 128 and size >= 2.0 ** (power + 1):
        power += 1
    gap = 2.0 ** (power - 23)
    count = int(size / gap)
    place = min((power + 126) * 2 ** 23 + count, 255 * 2 ** 23)
    off = math.inf if place == 255 * 2 ** 23 else size - count * gap
    return ('1' if x < 0 else '0') + format(place, '031b'), off
```
```python fails halfway-is-always-up
import math


def nearest(x):
    size = abs(x)
    power = -126
    while power < 128 and size >= 2.0 ** (power + 1):
        power += 1
    gap = 2.0 ** (power - 23)
    count = math.floor(size / gap + 0.5)
    place = min((power + 126) * 2 ** 23 + count, 255 * 2 ** 23)
    off = math.inf if place == 255 * 2 ** 23 else abs(size - count * gap)
    return ('1' if x < 0 else '0') + format(place, '031b'), off
```
```python fails nothing-is-carried
import math


def nearest(x):
    size = abs(x)
    power = -126
    while power < 128 and size >= 2.0 ** (power + 1):
        power += 1
    if power == 128:
        return ('1' if x < 0 else '0') + '1' * 8 + '0' * 23, math.inf
    gap = 2.0 ** (power - 23)
    count = round(size / gap)
    exponent = power + 127 if size >= 2.0 ** -126 else 0
    bits = format(exponent, '08b') + format(count % 2 ** 23, '023b')
    return ('1' if x < 0 else '0') + bits, abs(size - count * gap)
```
```python fails the-small-ones-are-0
import math


def nearest(x):
    size = abs(x)
    if size < 2.0 ** -126:
        return ('1' if x < 0 else '0') + '0' * 31, size
    power = min(math.frexp(size)[1] - 1, 128)
    gap = 2.0 ** (power - 23)
    count = round(size / gap)
    place = min((power + 126) * 2 ** 23 + count, 255 * 2 ** 23)
    off = math.inf if place == 255 * 2 ** 23 else abs(size - count * gap)
    return ('1' if x < 0 else '0') + format(place, '031b'), off
```
```python fails anything-above-the-largest-is-infinity
import math


def nearest(x):
    size = abs(x)
    if size > 2.0 ** 128 - 2.0 ** 104:
        return ('1' if x < 0 else '0') + '1' * 8 + '0' * 23, math.inf
    power = -126
    while size >= 2.0 ** (power + 1):
        power += 1
    gap = 2.0 ** (power - 23)
    count = round(size / gap)
    place = (power + 126) * 2 ** 23 + count
    return ('1' if x < 0 else '0') + format(place, '031b'), abs(size - count * gap)
```
```python fails asks-struct
import math
import struct


def nearest(x):
    try:
        packed = struct.pack('>f', x)
    except OverflowError:
        return ('1' if x < 0 else '0') + '1' * 8 + '0' * 23, math.inf
    bits = ''.join(f'{byte:08b}' for byte in packed)
    return bits, abs(x - struct.unpack('>f', packed)[0])
```

## Off by what share
16 777 217 is off by 1, and 0.1 by about 0.0000000015. Is the first so much worse? For its size it may not be. To compare them, divide how far off a number is by its size: that is the **share** it is off by.

For 0, which is off by nothing, the share is 0. Python stops at `0 / 0`, so give it by itself.

> **Then.** Write `share_off(x)`, with your `nearest`. Which of 16 777 217, 0.1, 1000.3 and 10⁻⁴⁵ is off by the largest share? Decide, then run.

```python start share.py on
def share_off(x):
    """How far off x is in fp32, as a share of its own size. 0 for 0."""
    return 0.0


for x in (16777217.0, 0.1, 1000.3, 1e-45):
    print(f'{x} is off by {nearest(x)[1]}, a share of {share_off(x)}')
print('one half of the gap at 1:', 2.0 ** -24)
```
```python tests
import random as _random
from math import inf as _inf

_rng = _random.Random(36)
_ordinary = [_rng.choice((-1, 1)) * _rng.uniform(1, 2) * 2.0 ** _rng.randint(-126, 126) for _ in range(200)]


def _said(x):
    """The share to six digits, so that it matters little in which order it was worked out."""
    share = share_off(x)
    return f'{share:.5e}' if isinstance(share, (int, float)) else share


check('16 777 217, to six digits', lambda: _said(16777217.0), f'{1 / 16777217:.5e}')
check('0.1, to six digits', lambda: _said(0.1), '1.49012e-08')
check('the same below 0', lambda: _said(-0.1), '1.49012e-08')
check('10⁻⁴⁵, to six digits', lambda: _said(1e-45), f'{(2.0 ** -149 - 1e-45) / 1e-45:.5e}')
check('a number that is there', lambda: [share_off(0.5)], [0])
check('0', lambda: [share_off(0.0)], [0])
check('one that is too large', lambda: [share_off(1e39)], [_inf])
check('200 ordinary numbers: none is off by more than 2⁻²⁴', lambda: max(share_off(x) for x in _ordinary) <= 2.0 ** -24)
```
```done
10⁻⁴⁵, by 40 parts in 100: the subnormal numbers lie in even steps, so the smaller, the worse. Any ordinary number is off by no more than 2⁻²⁴, or 0.00000006 of its size. That is what "about seven digits" means. The next part, on fewer bits, is not written yet.
```
```python answer
import math


def nearest(x):
    size = abs(x)
    power = -126
    while power < 128 and size >= 2.0 ** (power + 1):
        power += 1
    gap = 2.0 ** (power - 23)
    count = int(size / gap)
    rest = size / gap - count
    if rest > 0.5 or (rest == 0.5 and count % 2 == 1):
        count += 1
    infinity = 255 * 2 ** 23
    place = min((power + 126) * 2 ** 23 + count, infinity)
    off = math.inf if place == infinity else abs(size - count * gap)
    return ('1' if x < 0 else '0') + format(place, '031b'), off


def share_off(x):
    if x == 0:
        return 0.0
    return nearest(x)[1] / abs(x)
```
```python answer times-one-over-it
import struct


def nearest(x):
    try:
        packed = struct.pack('>f', x)
    except OverflowError:
        return '', float('inf')
    return '', abs(x - struct.unpack('>f', packed)[0])


def share_off(x):
    return nearest(x)[1] * abs(1 / x) if x else 0
```
```python fails not-divided
import struct


def share_off(x):
    if abs(x) > 3.5e38:
        return float('inf')
    return abs(x - struct.unpack('>f', struct.pack('>f', x))[0])
```
```python fails a-share-of-the-gap
import math
import struct


def share_off(x):
    if abs(x) > 3.5e38:
        return float('inf')
    if x == 0:
        return 0.0
    off = abs(x - struct.unpack('>f', struct.pack('>f', x))[0])
    return off / 2.0 ** (math.frexp(x)[1] - 24)
```
