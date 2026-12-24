workspace: numbers | Numbers on a machine
project: num1 | 1 · Whole numbers
joins: learning | Assembly

# Bits that count
A machine keeps every number in **bits**: switches that are 0 or 1. Eight of them are a **byte**.

Bits count as you do, with two digits in place of ten. Each place is worth twice the one to its right: 1, 2, 4, 8, and on.

`1011` is 8 + 0 + 2 + 1 = 11.

With `n` bits there are `2ⁿ` patterns. So a byte holds 0 to 255, and no more.

That limit is where this course begins. A number on a machine is one of a fixed set of patterns, and the number you wanted may not be among them.

**In practice.** A model's size is how many weights it has times the bits of each. Seven thousand million weights take 28 gigabytes in 32 bits, 14 in 16 and 7 in 8. So models are often kept in fewer bits, and pay for it: fewer bits are fewer patterns, and each weight must be one of them.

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

# Below zero
Where does a minus sign go, when there are only bits? Nearly every machine uses **two's complement**: the top bit is worth **minus** what it would be.

In 8 bits the places are worth -128, 64, 32, 16, 8, 4, 2 and 1.

- `01111111` is 127, the largest.
- `10000000` is -128, the smallest.
- `11111111` is -128 + 127 = -1.

Nothing else changes, and that is why it is used: one adder works for both signs. Add 1 to `11111111` and the bits roll round to `00000000`, as -1 + 1 = 0 should.

These are the `int8`, `int32` and `int64` of every language and every card.

**In practice.** A model kept in 8 bits often stores each weight as an `int8`, from -128 to 127, with one scale for many weights: the weight is the pattern read with its sign, times the scale. Two's complement needs no adder of its own, so a processor adds such weights with the circuits it uses for every whole number.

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

# Over the edge
An `int8` holds -128 to 127. So what is 100 + 100?

The adder does not stop. It keeps the low 8 bits and drops the rest, and the answer **wraps round** to -56. That is **overflow**, and the sum itself does not show that it happened.

Often it is the wrong thing to do. A bright dot of a picture, made a little brighter, turns black. So there is a second way, to **saturate**: a number past the edge stays at the edge, and 100 + 100 gives 127.

Models squeezed into 8 bits saturate. A weight that is clipped is a little wrong. One that wraps is as wrong as it can be.

**In practice.** Two `int8` numbers multiplied can come to 16 384, and one number of a layer adds up thousands of such products. So hardware that multiplies 8-bit weights adds the products up in 32 bits, where they cannot wrap, and only the result is made small again, saturating at the edge.

> **Try it.** Write `wrap(n, width)` and `saturate(n, width)`, for signed numbers of any width. What does -100 - 100 wrap to? Decide, then run.

```python start overflow.py
def wrap(n, width=8):
    """What is left of n when only its low bits are kept, read as a signed number."""
    return n


def saturate(n, width=8):
    """n, or the nearest number that fits."""
    return n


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

# On your own: an adder
This part ends without a program to begin from.

A processor's adder takes two patterns of bits and gives a third, of the same width. Whatever does not fit falls off the top. Beside the sum it raises a flag, **overflow**, when the sum read as signed numbers is not the true sum.

Write `add(a, b)`. It takes two strings of bits of one width, such as `'01100100'`, and gives a pair:

- the pattern of the sum, in that same width,
- `True` if the signed sum did not fit, and `False` if it did.

So `add('01111111', '00000001')` gives `('10000000', True)`: 127 + 1 came out as -128.

**In practice.** This adder is the smallest piece of what runs a model. A chip made for models holds thousands of them side by side, each beside a multiplier, all working at once. What each gives when a sum does not fit is decided once, in the circuit, for every number the model will ever add.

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
It does not: -1 + 1 is 0, and the bit that fell off the top was no part of the answer. A bit carried out and an overflow are two things, and taking one for the other is an old mistake. The next parts of this course are not written yet.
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
