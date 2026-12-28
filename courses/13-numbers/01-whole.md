workspace: numbers | Numbers on a machine
project: num1 | 1 · Whole numbers
joins: learning | Assembly

# Bits that count
## Two digits
From here on the programs are in Python, not assembly: bits are quicker to try out there.

A machine keeps every number in **bits**: switches that are 0 or 1. Eight of them are a **byte**.

Bits count as you do, with two digits in place of ten. Each place is worth twice the one to its right: 1, 2, 4, 8, and on.

`1011` is 8 + 0 + 2 + 1 = 11.

With `n` bits there are `2ⁿ` patterns. So a byte holds 0 to 255, and no more.

| Bits | Patterns |
|---:|---:|
| 4 | 16 |
| 8 | 256 |
| 16 | 65536 |
| 32 | 4294967296 |

That limit is where this course begins. A number on a machine is one of a fixed set of patterns, and the number you wanted may not be among them.

**In practice.** Seven thousand million weights need 28 gigabytes at 32 bits each, 14 at 16 bits and 7 at 8 bits. Keeping weights in fewer bits is one use of quantization. The model needs room for its working numbers too.

> **Try it.** Write `value(bits)`, from a string such as `'1011'` to its number, and `bits(n, width)`, the way back.

```python start bits.py
def value(bits):
    """'1011' is 11: each place is worth twice the one to its right."""
    total = 0
    return total


def bits(n, width=8):
    """11 in 8 bits is '00001011'."""
    return '0' * width


for n in (0, 1, 2, 3, 11, 128, 255):
    print(f'{n:3} is {bits(n)}, which is {value(bits(n))}')
print('8 bits have', 2 ** 8, 'patterns')
```
```python tests
check("value('1011')", lambda: value('1011'), 11)
check("value('0')", lambda: value('0'), 0)
check("value('11111111')", lambda: value('11111111'), 255)
check("value('10000000')", lambda: value('10000000'), 128)
check('bits(11)', lambda: bits(11), '00001011')
check('bits(5, 4)', lambda: bits(5, 4), '0101')
check('there and back, 0 to 255', lambda: [value(bits(n)) for n in range(256)], list(range(256)))
check('sixteen bits', lambda: bits(40000, 16), '1001110001000000')
```
```done
Two digits are enough for any number, given enough places. A machine never has enough places for all of them.
```
```python answer
def value(bits):
    total = 0
    for bit in bits:
        total = total * 2 + (1 if bit == '1' else 0)
    return total


def bits(n, width=8):
    out = ''
    for _ in range(width):
        out = str(n % 2) + out
        n //= 2
    return out
```

## Four bits at a time
Long rows of bits are hard to read. So people write them four at a time: four bits have 16 patterns, one **hexadecimal** digit each, `0` to `9` and then `a` to `f`.

`1011` is `b`, and a byte is always two digits: `00001011` is `0b`, `11111111` is `ff`.

Memory addresses, colours on a page and the bytes of a file are shown in hexadecimal. A debugger's dump of a model's weights is rows of it, two digits a byte.

> **Then.** Write `hexadecimal(bits)`: the bits in groups of four from the right, each written as its one digit.

```python start hex.py on
def hexadecimal(bits):
    """'00001011' is '0b': each four bits, from the right, are one digit 0 to f."""
    return ''


for n in (11, 128, 255, 40000):
    width = 16 if n > 255 else 8
    print(f'{n:6} is {bits(n, width)}, written {hexadecimal(bits(n, width))}')
```
```python tests
check("hexadecimal('1011')", lambda: hexadecimal('1011'), 'b')
check("hexadecimal('00001011')", lambda: hexadecimal('00001011'), '0b')
check("hexadecimal('11111111')", lambda: hexadecimal('11111111'), 'ff')
check('sixteen bits', lambda: hexadecimal('1001110001000000'), '9c40')
check('every byte', lambda: [hexadecimal(bits(n)) for n in range(256)], [format(n, '02x') for n in range(256)])
```
```done
One digit for four bits, so nothing is lost and a byte is always two. It is the same number, written for people.
```
```python answer
def value(bits):
    total = 0
    for bit in bits:
        total = total * 2 + (1 if bit == '1' else 0)
    return total


def bits(n, width=8):
    return format(n, f'0{width}b')


def hexadecimal(bits):
    digits = '0123456789abcdef'
    return ''.join(digits[value(bits[at:at + 4])] for at in range(0, len(bits), 4))
```

# Below zero
## The top bit counts down
Where does a minus sign go, when there are only bits? Nearly every machine uses **two's complement**: the top bit is worth **minus** what it would be.

In 8 bits the places are worth -128, 64, 32, 16, 8, 4, 2 and 1.

- `01111111` is 127, the largest.
- `10000000` is -128, the smallest.
- `11111111` is -128 + 127 = -1.

Some patterns of 4 bits, read both ways:

| Pattern | Without a sign | With one |
|---|---:|---:|
| 0000 | 0 | 0 |
| 0011 | 3 | 3 |
| 0111 | 7 | 7 |
| 1000 | 8 | -8 |
| 1100 | 12 | -4 |
| 1111 | 15 | -1 |

Nothing else changes, and that is why it is used: one adder works for both signs. Add 1 to `11111111` and the bits roll round to `00000000`, as -1 + 1 = 0 should.

These are the `int8`, `int32` and `int64` of every language and every card.

**In practice.** One way to keep a model in fewer bits is to store each weight as a signed eight-bit number. A group of weights shares a scale. Multiply each stored number by that scale to get an estimate of its weight.

> **Try it.** Write `signed(bits)`: the number a pattern stands for when its top bit counts as minus.

```python start signed.py
def value(bits):
    total = 0
    for bit in bits:
        total = total * 2 + (1 if bit == '1' else 0)
    return total


def signed(bits):
    """The number a pattern stands for when its top bit counts as minus."""
    return value(bits)


def bits(n, width=8):
    """The pattern of n. One below zero is given the pattern of n + 2 ** width."""
    return format(n % 2 ** width, f'0{width}b')


for n in (127, 2, 1, 0, -1, -2, -128):
    print(f'{n:4} is kept as {bits(n)}, which read without a sign is {value(bits(n)):3},'
          f' and with one {signed(bits(n)):4}')
```
```python tests
check('the largest in 8 bits', lambda: signed('01111111'), 127)
check('the smallest in 8 bits', lambda: signed('10000000'), -128)
check('all ones', lambda: signed('11111111'), -1)
check('all ones, in 4 bits', lambda: signed('1111'), -1)
check('above zero nothing changes', lambda: signed('0101'), 5)
check('in 16 bits', lambda: signed('1000000000000001'), -32767)
check('there and back, -128 to 127', lambda: [signed(format(n % 256, '08b')) for n in range(-128, 128)], list(range(-128, 128)))
```
```done
One set of patterns, read two ways: 11111111 is 255 without a sign and -1 with one. Only the type says which.
```
```python answer
def value(bits):
    total = 0
    for bit in bits:
        total = total * 2 + (1 if bit == '1' else 0)
    return total


def signed(bits):
    top = 2 ** (len(bits) - 1)
    return value(bits) - 2 * top if bits[0] == '1' else value(bits)


def bits(n, width=8):
    return format(n % 2 ** width, f'0{width}b')
```

## Minus, by flipping
To make a number negative, flip every bit and add one. `00000101` is 5: flipped it is `11111010`, and one more is `11111011`, which is -5.

It works since a pattern and its flip add up to all ones, which is -1. So the flip is `-n - 1`, and one more is `-n`.

Inside `negate`, `bits` is the pattern it is given, and not the function of that name. `format`, as that function uses it, still writes a number as bits.

> **Then.** Write `negate(bits)`, by flipping and adding one, without asking `signed` for the number. Which pattern is its own negative, besides `00000000`? Decide, then run.

```python start negate.py on
def negate(bits):
    """The pattern of minus the number, by flipping each bit and adding one."""
    return '00000000'  # placeholder: replace this line


for n in (5, 1, 127, 0, -128):
    print(f'{n:4} is {bits(n)}, negated {negate(bits(n))}, which is {signed(negate(bits(n)))}')
```
```python tests
check('minus 5', lambda: negate('00000101'), '11111011')
check('minus -1', lambda: negate('11111111'), '00000001')
check('zero stays', lambda: negate('00000000'), '00000000')
check('-128 has no 128 to go to', lambda: negate('10000000'), '10000000')
check('every one of 8 bits', lambda: [signed(negate(bits(n))) for n in range(-127, 128)], [-n for n in range(-127, 128)])
check('in 4 bits', lambda: negate('0011'), '1101')
```
```done
-128 negated is -128 again: there is one more number below zero than above it, so the smallest has no partner. A program that takes `abs` of it gets a negative number back.
```
```python answer
def value(bits):
    total = 0
    for bit in bits:
        total = total * 2 + (1 if bit == '1' else 0)
    return total


def signed(bits):
    top = 2 ** (len(bits) - 1)
    return value(bits) - 2 * top if bits[0] == '1' else value(bits)


def bits(n, width=8):
    return format(n % 2 ** width, f'0{width}b')


def negate(bits):
    flipped = ''.join('1' if bit == '0' else '0' for bit in bits)
    return format((value(flipped) + 1) % 2 ** len(bits), f'0{len(bits)}b')
```

# Over the edge
## Wrap or stop
An `int8` holds -128 to 127. So what is 100 + 100?

The adder does not stop. It keeps the low 8 bits and drops the rest, and the answer **wraps round** to -56. That is **overflow**, and the sum itself does not show that it happened.

Often it is the wrong thing to do. A bright dot of a picture, made a little brighter, turns black. So there is a second way, to **saturate**: a number past the edge stays at the edge, and 100 + 100 gives 127.

| Sum asked for | Wraps to | Saturates to |
|---:|---:|---:|
| 120 | 120 | 120 |
| 127 | 127 | 127 |
| 128 | -128 | 127 |
| 150 | -106 | 127 |
| 200 | -56 | 127 |

Models squeezed into 8 bits saturate. A weight that is clipped is a little wrong. One that wraps is as wrong as it can be.

**In practice.** Multiplying two signed eight-bit numbers can give 16,384. Some chips that run models add such products up in 32 bits. This gives much more room before the sum overflows, though even that room has a limit.

> **Try it.** Write `wrap(n, width)` and `saturate(n, width)`, for signed numbers of any width. What does -100 - 100 wrap to? Decide, then run.

```python start overflow.py
def wrap(n, width=8):
    """What is left of n when only its low bits are kept, read as a signed number."""
    return 0  # placeholder: replace this line


def saturate(n, width=8):
    """n, or the nearest number that fits."""
    return 0  # placeholder: replace this line


for a, b in ((100, 27), (100, 28), (100, 100), (-100, -100)):
    total = a + b
    print(f'{a:4} + {b:4} = {total:4}  wraps to {wrap(total):4}  saturates to {saturate(total):4}')
```
```python tests
check('what fits is kept', lambda: [wrap(n) for n in (-128, -1, 0, 5, 127)], [-128, -1, 0, 5, 127])
check('127 + 1 wraps', lambda: wrap(128), -128)
check('100 + 100 wraps', lambda: wrap(200), -56)
check('-100 - 100 wraps', lambda: wrap(-200), 56)
check('far past the edge', lambda: wrap(1000), -24)
check('16 bits wrap', lambda: wrap(40000, 16), -25536)
check('100 + 100 saturates', lambda: saturate(200), 127)
check('-100 - 100 saturates', lambda: saturate(-200), -128)
check('what fits is kept, saturating', lambda: [saturate(n) for n in (-128, -1, 0, 5, 127)], [-128, -1, 0, 5, 127])
check('16 bits saturate', lambda: (saturate(40000, 16), saturate(-40000, 16)), (32767, -32768))
```
```done
Two ways over the edge, and neither is the sum. This is the adder of a processor. What a language makes of it differs: some wrap as here, some stop the program, C leaves a signed overflow undefined, and Python's own whole numbers simply grow. Whoever picks a type picks which it will be.
```
```python answer
def wrap(n, width=8):
    low = n % 2 ** width
    return low - 2 ** width if low >= 2 ** (width - 1) else low


def saturate(n, width=8):
    most = 2 ** (width - 1) - 1
    return max(-most - 1, min(most, n))
```

## A sum of products
A layer of a model adds up the products of its weights and inputs. In 8 bits, each product of two `int8`s can already be 16 384, and a sum of many is far larger.

> **Then.** Write `dot(a, b, width)`: the products added up one by one, each running total wrapped to `width` bits as a machine of that width would. Then see what 8 bits make of a short sum, and what 32 do.

```python start dot.py on
def dot(a, b, width):
    """The sum of a[i] * b[i], the running total wrapped to width bits after every add."""
    return 0


weights = [100, -30, 90, 120, -5, 70]
inputs = [80, 60, -40, 110, 127, 30]
print('the true sum:', sum(w * x for w, x in zip(weights, inputs)))
print('added in 8 bits:', dot(weights, inputs, 8))
print('added in 32 bits:', dot(weights, inputs, 32))
```
```python tests
check('in 32 bits it is the true sum', lambda: dot([100, -30, 90, 120, -5, 70], [80, 60, -40, 110, 127, 30], 32), 17265)
check('in 8 bits it wraps', lambda: dot([100, -30, 90, 120, -5, 70], [80, 60, -40, 110, 127, 30], 8), wrap(17265))
check('a product that fits in 8 bits', lambda: dot([3], [4], 8), 12)
check('one that does not', lambda: dot([100], [100], 8), wrap(10000))
check('in 16 bits', lambda: dot([127] * 4, [127] * 4, 16), wrap(4 * 127 * 127, 16))
```
```done
In 8 bits the sum comes out as 113, and the true one is 17 265. This is why the products of 8-bit weights are added in 32 bits, and only the result is made small again.
```
```python answer
def wrap(n, width=8):
    low = n % 2 ** width
    return low - 2 ** width if low >= 2 ** (width - 1) else low


def saturate(n, width=8):
    most = 2 ** (width - 1) - 1
    return max(-most - 1, min(most, n))


def dot(a, b, width):
    total = 0
    for x, y in zip(a, b):
        total = wrap(total + x * y, width)
    return total
```

# On your own: an adder
## Only the rule given
This part ends without a program to begin from.

A processor's adder takes two patterns of bits and gives a third, of the same width. Whatever does not fit falls off the top. Beside the sum it raises a flag, **overflow**, when the sum read as signed numbers is not the true sum.

Write `add(a, b)`. It takes two strings of bits of one width, such as `'01100100'`, and gives a pair:

- the pattern of the sum, in that same width,
- `True` if the signed sum did not fit, and `False` if it did.

So `add('01111111', '00000001')` gives `('10000000', True)`: 127 + 1 came out as -128.

**In practice.** A processor can offer more than one way to add the same two numbers. Some instructions let the answer wrap and others make it saturate. A program that brightens a picture can use saturating addition to keep white dots white.

> **Try it.** Write it, for any width. Does `'11111111'` + `'00000001'` overflow? Decide, then run.

```python start adder.py
# Nothing is given. Write add, and try it out here.
```
```python tests
check('1 + 1', lambda: tuple(add('00000001', '00000001')), ('00000010', False))
check('127 + 1 does not fit', lambda: tuple(add('01111111', '00000001')), ('10000000', True))
check('-1 + 1 fits, though a bit falls off the top', lambda: tuple(add('11111111', '00000001')), ('00000000', False))
check('-128 + -1 does not fit', lambda: tuple(add('10000000', '11111111')), ('01111111', True))
check('100 + 100 does not fit', lambda: tuple(add('01100100', '01100100')), ('11001000', True))
check('-100 + 50 fits', lambda: tuple(add('10011100', '00110010')), ('11001110', False))
check('four bits, 7 + 1', lambda: tuple(add('0111', '0001')), ('1000', True))
check('four bits, -1 + -1', lambda: tuple(add('1111', '1111')), ('1110', False))
check('sixteen bits', lambda: tuple(add('0111111111111111', '0000000000000001')), ('1000000000000000', True))
```
```done
It does not: -1 + 1 is 0, and the bit that fell off the top was no part of the answer. A bit carried out and an overflow are two things, and taking one for the other is an old mistake. The next part, "Numbers with a point", is about the numbers a model's weights are.
```
```python answer
def add(a, b):
    width = len(a)

    def signed(bits):
        return int(bits, 2) - 2 ** width if bits[0] == '1' else int(bits, 2)

    low = (int(a, 2) + int(b, 2)) % 2 ** width
    pattern = format(low, f'0{width}b')
    return (pattern, signed(pattern) != signed(a) + signed(b))
```

## Taking away, with the same adder
A processor has no circuit of its own for taking away. `a - b` is `a + (-b)`, and `-b` is `b` flipped, with one more, as in "Below zero". So the same adder does both.

```diagram
across
title: a - b on an adder: flip b's bits, and add with one carried in
b[b]:::1 --> flip(flip every bit):::5
flip --> adder[the adder, with 1 carried in]:::2
a[a]:::0 --> adder
adder --> out(a - b, and its overflow flag):::3
```

One number needs care. The smallest, -128 in 8 bits, has no partner: flipped, with one more, it is itself again. So where `b` is the smallest, the flag that `add` gives for `a + (-b)` is wrong. Judge the flag by the true `a - b`.

> **Then.** Write `subtract(a, b)`, with your `add`. It gives the same pair: the pattern, and whether the signed difference did not fit.

```python start subtract.py on
def subtract(a, b):
    """a - b as a + (-b): the pattern, and True if the signed difference did not fit."""
    return ('', False)


print(subtract('00000101', '00000011'))
```
```python tests
check('5 - 3', lambda: tuple(subtract('00000101', '00000011')), ('00000010', False))
check('3 - 5', lambda: tuple(subtract('00000011', '00000101')), ('11111110', False))
check('-128 - 1 does not fit', lambda: tuple(subtract('10000000', '00000001')), ('01111111', True))
check('0 - -128 does not fit', lambda: tuple(subtract('00000000', '10000000')), ('10000000', True))
check('127 - -1 does not fit', lambda: tuple(subtract('01111111', '11111111')), ('10000000', True))
check('four bits, -8 - -8', lambda: tuple(subtract('1000', '1000')), ('0000', False))
```
```done
`0 - -128` does not fit, though `0 + 128` would read as a fine sum: -128 has no partner, so taking it away must be judged as the true difference, which is 128.
```
```python answer
def add(a, b):
    width = len(a)

    def signed(bits):
        return int(bits, 2) - 2 ** width if bits[0] == '1' else int(bits, 2)

    low = (int(a, 2) + int(b, 2)) % 2 ** width
    pattern = format(low, f'0{width}b')
    return (pattern, signed(pattern) != signed(a) + signed(b))


def subtract(a, b):
    width = len(a)

    def signed(bits):
        return int(bits, 2) - 2 ** width if bits[0] == '1' else int(bits, 2)

    low = (int(a, 2) - int(b, 2)) % 2 ** width
    pattern = format(low, f'0{width}b')
    return (pattern, signed(pattern) != signed(a) - signed(b))
```
