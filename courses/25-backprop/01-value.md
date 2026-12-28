workspace: backprop | Backpropagation from scratch
project: backprop1 | 1 · A value that remembers
joins: nn | Neural networks

# A number and where it came from
## A value keeps its past
In Machine learning you fitted a line to eight flats, `price = 2.976 · size + 0.268`. On paper you worked out how the error changes with each of its two numbers. A million numbers need a million of those.

This course builds an **engine**: a program that does them for any formula. It ends by fitting that line. You wrote a small one in Neural networks, `Value`. Here it is built again, slower: `made_of` is now `made_from`.

To work backwards from an answer, it keeps where every number came from. Each number is wrapped in a **value**: the number, the values it was made from, and what made it. `a.add(b)` gives a new value that holds `a` and `b`.

```diagram
across
title: The values of 2 * -3 + 10: each arrow runs from a value to the one made from it
a[a: 2]:::0 --> m(-6, made by *):::1
b[b: -3]:::0 --> m
m --> d(4, made by +):::2
c[c: 10]:::0 --> d
```

**In practice.** Libraries for deep learning keep the same kind of record, often called a computation graph. Each result knows the operation that made it and what went in, so the library can work backwards from the loss by itself.

> **Try it.** Write `mul` as `add` is written, so that the table shows 4 made from -6 and 10.

```python start remembers.py id=backprop1-remembers-py
# How to read a class:
#   class Value:      says what every value holds and can do
#   Value(2)          makes one: Python runs __init__ with 2 as data
#   self              the value itself: self.data is its own number. Python hands it over by itself,
#                     so a.add(b) runs add with a as self and b as other
#   made_from=()      where nothing is given for made_from, it is (): empty, and it stays so.
#                     A [] here would be one list, shared by every value that is given none


# A value: a number that remembers where it came from.
class Value:
    def __init__(self, data, made_from=(), how=''):
        self.data = data  # the number itself
        self.made_from = made_from  # the values it was made from
        self.how = how  # what made it: '+' or '*'

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+')

    def mul(self, other):
        return Value(0)  # write it, as add is written


# Every value that led to the last one, the last one first. It calls itself for each value it goes
# into, and hands on the list `found`. None means that no list was given: then it makes a new one.
def every_value(last, found=None):
    if found is None:
        found = []
    if last not in found:
        found.append(last)
        for one in last.made_from:
            every_value(one, found)
    return found


# One row for each value: its number, what made it, and the numbers it was made from.
def table(last):
    print('value   made by   from')
    for one in every_value(last):
        # [... for each in one.made_from] is a list with one text for each value it was made from,
        # and ' and '.join puts ' and ' between them.
        made_from = ' and '.join([str(each.data) for each in one.made_from])
        # :<8 puts spaces after, up to 8 places. `one.how or "given"` is "given" where how is empty.
        print(f'{one.data:<8}{one.how or "given":<10}{made_from}')


a = Value(2)
b = Value(-3)
c = Value(10)
d = a.mul(b).add(c)  # 2 * -3 + 10
table(d)
```
```python tests
def _product():
    x, y = Value(4), Value(5)
    z = x.mul(y)
    return len(z.made_from) == 2 and z.made_from[0] is x and z.made_from[1] is y


def _sum():
    z = Value(2).mul(Value(-3)).add(Value(10))
    return [z.data, z.made_from[0].data, z.made_from[1].data]


def _added():
    z = Value(1).add(Value(2))
    return [z.data, z.how]


check('2 * -3 is -6', lambda: Value(2).mul(Value(-3)).data, -6)
check('4 * 5 is 20, and -2 * 0.5 is -1', lambda: [Value(4).mul(Value(5)).data, Value(-2).mul(Value(0.5)).data], [20, -1])
check('it keeps the two values it was made from, in their order', _product)
check('it says that * made it', lambda: Value(4).mul(Value(5)).how, '*')
check('2 * -3 + 10 is 4, made from -6 and 10', _sum, [4, -6, 10])
check('add is as it was', _added, [3, '+'])
```
```done
Each row was read off the values themselves. A sum that can be followed back like this is called a graph.
```
```python answer
# A value: a number that remembers where it came from.
class Value:
    def __init__(self, data, made_from=(), how=''):
        self.data = data  # the number itself
        self.made_from = made_from  # the values it was made from
        self.how = how  # what made it: '+' or '*'

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+')

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*')


# Every value that led to the last one, the last one first.
def every_value(last, found=None):
    if found is None:
        found = []
    if last not in found:
        found.append(last)
        for one in last.made_from:
            every_value(one, found)
    return found


# One row for each value: its number, what made it, and the numbers it was made from.
def table(last):
    print('value   made by   from')
    for one in every_value(last):
        made_from = ' and '.join([str(each.data) for each in one.made_from])
        print(f'{one.data:<8}{one.how or "given":<10}{made_from}')


a = Value(2)
b = Value(-3)
c = Value(10)
d = a.mul(b).add(c)  # 2 * -3 + 10
table(d)
```

## The same value, or only the same number
`every_value` lists a value once, however often it is used. It asks `last not in found`, and for a value of a class like this one that asks whether it is **the same value**. Two values that hold the same number are still two.

So two sums can print the same numbers and keep different records. In `shared`, the one value `a` is used three times. In `copies`, three values each hold 2.

> **Then.** Before you run it, write how many rows each table will have. Then write `uses(last, one)`: how many times `one` is taken in, over all the rows of the table of `last`, where each value has one row.

```python start shared.py
class Value:
    def __init__(self, data, made_from=(), how=''):
        self.data = data
        self.made_from = made_from
        self.how = how

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+')

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*')


def every_value(last, found=None):
    if found is None:
        found = []
    if last not in found:
        found.append(last)
        for one in last.made_from:
            every_value(one, found)
    return found


def table(last):
    for one in every_value(last):
        made_from = ' and '.join([str(each.data) for each in one.made_from])
        print(f'{one.data:<8}{one.how or "given":<10}{made_from}')


a = Value(2)
shared = a.mul(a).add(a)  # 2 * 2 + 2
copies = Value(2).mul(Value(2)).add(Value(2))  # 2 * 2 + 2

ROWS_SHARED = 0  # how many rows the table of shared has: decide before you run it
ROWS_COPIES = 0  # and the table of copies


# How many times one is taken in, anywhere in the sum that ends in last.
# `x is y` asks whether x and y are the same value, and not whether they hold the same number.
def uses(last, one):
    return 0


print('shared')
table(shared)
print('copies')
table(copies)
print('a is taken in', uses(shared, a), 'times')
```
```python tests
def _twice_over():
    x = Value(1)
    twice = x.add(x)
    return [uses(twice.mul(twice), x), uses(twice.mul(twice), twice)]


check('the rows of shared', lambda: ROWS_SHARED, 3)
check('the rows of copies', lambda: ROWS_COPIES, 5)
check('a is taken in three times in a * a + a', lambda: uses(shared, a), 3)
check('asked twice, it says the same twice', lambda: [uses(shared, a), uses(shared, a)], [3, 3])
check('in copies, each 2 is taken in once', lambda: uses(copies, copies.made_from[1]), 1)
check('a value that is not in the sum is taken in 0 times', lambda: uses(shared, Value(2)), 0)
check('in (x + x) * (x + x), with the one sum used twice, x is taken in twice', _twice_over, [2, 2])
```
```done
Same numbers, different records. When the way back comes, a value taken in three times will be handed something three times, and part 2 says what to do with that.
```
```python answer
class Value:
    def __init__(self, data, made_from=(), how=''):
        self.data = data
        self.made_from = made_from
        self.how = how

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+')

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*')


def every_value(last, found=None):
    if found is None:
        found = []
    if last not in found:
        found.append(last)
        for one in last.made_from:
            every_value(one, found)
    return found


def table(last):
    for one in every_value(last):
        made_from = ' and '.join([str(each.data) for each in one.made_from])
        print(f'{one.data:<8}{one.how or "given":<10}{made_from}')


a = Value(2)
shared = a.mul(a).add(a)
copies = Value(2).mul(Value(2)).add(Value(2))

ROWS_SHARED = 3
ROWS_COPIES = 5


def uses(last, one):
    count = 0
    for each in every_value(last):
        for part in each.made_from:
            if part is one:
                count += 1
    return count
```

# Add and multiply
## How far it moves
Move `a` a little, and the result moves too. Its **slope**, or **derivative**, says how many times as far: the move of the result, divided by the small move of `a`.

![A slope: how far the result moves, over how far a moved](figures/bp1-slope.svg)

- `a + b`: move `a` and the sum moves just as far. For `b` too: both slopes are 1.
- `a * b`: move `a` and the result moves `b` times as far, the other way where `b` is below 0. So the slope for `a` is `b`, and the slope for `b` is `a`.

A value now keeps its `slopes` as well, one for each value it was made from, in the same order.

The program also finds each slope by trying (felt, in Neural networks): move a number a little, and measure.

**In practice.** Comparing a slope with one found by trying is called a gradient check. Library authors use it to test the slopes they wrote for a new operation: trying is too slow for training, but simple enough to trust.

> **Try it.** Give `mul` its two slopes, so that kept and tried agree.

```python start slopes.py id=backprop1-slopes-py
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data  # the number itself
        self.made_from = made_from  # the values it was made from
        self.how = how  # what made it
        self.slopes = slopes  # for each value in made_from, how many times as far this moves

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+', [1, 1])

    def mul(self, other):
        slopes = [0, 0]  # write them: the slope for this value, and the slope for other
        return Value(self.data * other.data, [self, other], '*', slopes)


# A slope found by trying: move one number a little, and divide how far the result moved by that.
# `step` is a function: the add or the multiply to try. round(n, 3) keeps 3 places after the point.
little = 0.0001


def tried(step, x, y):
    at = step(Value(x), Value(y)).data
    moved_x = step(Value(x + little), Value(y)).data
    moved_y = step(Value(x), Value(y + little)).data
    return [round((moved_x - at) / little, 3), round((moved_y - at) / little, 3)]


# Slopes as words. :g writes a number with no more than it needs: 1, and not 1.0.
def words(slopes):
    return ' and '.join([f'{slope:g}' for slope in slopes])


a = Value(2)
b = Value(-3)
total = a.add(b)
product = a.mul(b)
# `lambda x, y: x.add(y)` is a small function with no name: given x and y, it gives back x.add(y).
tried_total = tried(lambda x, y: x.add(y), a.data, b.data)
tried_product = tried(lambda x, y: x.mul(y), a.data, b.data)
print('a + b   kept', words(total.slopes), '  tried', words(tried_total))
print('a * b   kept', words(product.slopes), '  tried', words(tried_product))

# The result as a moves and b stays at -3: two straight lines. How steep each is, is its slope.
for i in range(9):  # i goes from 0 to 8, so x goes from -2 to 2
    x = -2 + i / 2
    print('@line as-a-moves/a+b', x, Value(x).add(b).data)
    print('@line as-a-moves/a*b', x, Value(x).mul(b).data)
```
```python tests
def _product():
    x, y = Value(4), Value(5)
    z = x.mul(y)
    return [z.data, z.made_from[0] is x, z.made_from[1] is y]


check('the slopes of 4 * 5 are 5 and 4', lambda: [*Value(4).mul(Value(5)).slopes], [5, 4])
check('the slopes of -2 * 0.5 are 0.5 and -2', lambda: [*Value(-2).mul(Value(0.5)).slopes], [0.5, -2])
check('4 * 5 is still 20, made from the two', _product, [20, True, True])
check('the slopes of a sum are 1 and 1', lambda: [*Value(4).add(Value(5)).slopes], [1, 1])
```
```done
Each step knows its own slopes and nothing else. That is all the engine will ever ask of a step.
```
```python answer
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data  # the number itself
        self.made_from = made_from  # the values it was made from
        self.how = how  # what made it
        self.slopes = slopes  # for each value in made_from, how many times as far this moves

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+', [1, 1])

    def mul(self, other):
        slopes = [other.data, self.data]
        return Value(self.data * other.data, [self, other], '*', slopes)


# A slope found by trying: move one number a little, and divide how far the result moved by that.
little = 0.0001


def tried(step, x, y):
    at = step(Value(x), Value(y)).data
    moved_x = step(Value(x + little), Value(y)).data
    moved_y = step(Value(x), Value(y + little)).data
    return [round((moved_x - at) / little, 3), round((moved_y - at) / little, 3)]


def words(slopes):
    return ' and '.join([f'{slope:g}' for slope in slopes])


a = Value(2)
b = Value(-3)
total = a.add(b)
product = a.mul(b)
tried_total = tried(lambda x, y: x.add(y), a.data, b.data)
tried_product = tried(lambda x, y: x.mul(y), a.data, b.data)
print('a + b   kept', words(total.slopes), '  tried', words(tried_total))
print('a * b   kept', words(product.slopes), '  tried', words(tried_product))

# The result as a moves and b stays at -3: two straight lines. How steep each is, is its slope.
for i in range(9):
    x = -2 + i / 2
    print('@line as-a-moves/a+b', x, Value(x).add(b).data)
    print('@line as-a-moves/a*b', x, Value(x).mul(b).data)
```

## A step of your own
Every new step brings its own two slopes, and nothing else changes. Here are two more: `a - b`, and `a / b`.

Work their slopes out on paper first. Move `a` a little, and how far does the result move? Then move `b`. For `a / b`, the slope for `b` is the hard one. Write the number `div` gives first. Then put `(36, 2)`, `(36, 3)` and `(36, 6)` among the pairs at the end, and run it. What does trying find for `b` each time, and how does that come from 36 and `b`?

The program prints what you kept beside what trying finds, for both.

> **Then.** Write `sub` and `div`, each with its two slopes, so that kept and tried agree.

```python start divide.py
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data
        self.made_from = made_from
        self.how = how
        self.slopes = slopes

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+', [1, 1])

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*', [other.data, self.data])

    def sub(self, other):
        return Value(0, [self, other], '-', [0, 0])

    # Python stops with a ZeroDivisionError where a number is divided by 0. No b here is 0.
    def div(self, other):
        return Value(0, [self, other], '/', [0, 0])


little = 0.0001


def tried(step, x, y):
    at = step(Value(x), Value(y)).data
    moved_x = step(Value(x + little), Value(y)).data
    moved_y = step(Value(x), Value(y + little)).data
    return [round((moved_x - at) / little, 3), round((moved_y - at) / little, 3)]


def words(slopes):
    return ' and '.join([f'{slope:g}' for slope in slopes])


for x, y in [(6, 3), (2, -4)]:  # each pair gives an x and a y
    less = Value(x).sub(Value(y))
    share = Value(x).div(Value(y))
    print(f'{x} - {y} is {less.data:g}', '  kept', words(less.slopes),
          '  tried', words(tried(lambda p, q: p.sub(q), x, y)))
    print(f'{x} / {y} is {share.data:g}', '  kept', words(share.slopes),
          '  tried', words(tried(lambda p, q: p.div(q), x, y)))
```
```python tests
def _six(slopes):
    return [round(one, 6) for one in slopes]


def _keep():
    x, y = Value(6), Value(3)
    return all(one.made_from[0] is x and one.made_from[1] is y for one in [x.sub(y), x.div(y)])


check('6 - 2 is 4', lambda: Value(6).sub(Value(2)).data, 4.0)
check('the slopes of 6 - 2', lambda: _six(Value(6).sub(Value(2)).slopes), [1, -1])
check('6 / 3 is 2', lambda: Value(6).div(Value(3)).data, 2.0)
check('2 / -4 is -0.5', lambda: Value(2).div(Value(-4)).data, -0.5)
check('the slopes of 6 / 3', lambda: _six(Value(6).div(Value(3)).slopes), [0.333333, -0.666667])
check('the slopes of 2 / -4', lambda: _six(Value(2).div(Value(-4)).slopes), [-0.25, -0.125])
check('both keep the two values they were made from', _keep)
```
```done
The slope of `a / b` for `b` is minus `a` over the square of `b`: with both above 0, a larger `b` makes the result smaller, and it matters less the larger `b` already is. Trying found it before you had to be sure.
```
```python answer
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data
        self.made_from = made_from
        self.how = how
        self.slopes = slopes

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+', [1, 1])

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*', [other.data, self.data])

    def sub(self, other):
        return Value(self.data - other.data, [self, other], '-', [1, -1])

    def div(self, other):
        slopes = [1 / other.data, -self.data / (other.data * other.data)]
        return Value(self.data / other.data, [self, other], '/', slopes)


little = 0.0001


def tried(step, x, y):
    at = step(Value(x), Value(y)).data
    moved_x = step(Value(x + little), Value(y)).data
    moved_y = step(Value(x), Value(y + little)).data
    return [round((moved_x - at) / little, 3), round((moved_y - at) / little, 3)]
```

# The way back
## A grad for every value
In `d = a * b + c`, how does `d` move when `a` moves a little? `a` is two steps away: no value kept that slope.

So go back step by step. Each value gets a **grad**, short for gradient (in Neural networks, its blame): move this value a little, and the last value moves that many times as far.

```diagram
across
title: The way back through d = a * b + c: each value hands on its own grad, times the slope it kept
d(d: grad 1):::2 -- times 1 --> ab(a * b):::1
d -- times 1 --> c[c]:::0
ab -- times b --> a[a]:::0
ab -- times a --> b[b]:::0
```

- The last value's grad is 1: it moves as far as itself.
- A value hands back, to each value it was made from, **its own grad times the slope it kept**.

Why times? If one value moves the next 3 times as far, and that moves the last 2 times as far, the first moves it 6 times as far: the **chain rule**.

**In practice.** Working the chain rule backwards from the result is called reverse-mode differentiation. It is how neural networks are trained: one pass backwards gives the grad of every weight, however many there are, for a small multiple of the cost of running the network once.

> **Try it.** Write the line in `back`, and compare each grad with what trying finds.

```python start back.py id=backprop1-back-py
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data  # the number itself
        self.made_from = made_from  # the values it was made from
        self.how = how  # what made it
        self.slopes = slopes  # for each value in made_from, how many times as far this moves
        self.grad = 0  # how many times as far the last value moves as this one

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+', [1, 1])

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*', [other.data, self.data])

    # Hand this value's grad back to each value it was made from.
    # enumerate gives each of them with its place: i is 0 for the first, and 1 for the second.
    def back(self):
        for i, one in enumerate(self.made_from):
            pass  # write it: the grad of one is self.grad times self.slopes[i]. `pass` does nothing


a = Value(2)
b = Value(-3)
c = Value(10)
product = a.mul(b)
d = product.add(c)

d.grad = 1  # the last value moves as far as itself
d.back()  # d hands back to the product and to c
product.back()  # the product hands back to a and to b

# The same by trying: move one number a little, work d out again, and see how far it moved.
little = 0.0001


def again(x, y, z):
    return x * y + z


def moved(to):
    return round((to - d.data) / little, 3)


# A table by name: tried['a'] is what trying finds for a.
tried = {
    'a': moved(again(a.data + little, b.data, c.data)),
    'b': moved(again(a.data, b.data + little, c.data)),
    'c': moved(again(a.data, b.data, c.data + little)),
}

print('value     number   grad   tried')
for name, one in [('a', a), ('b', b), ('c', c), ('product', product), ('d', d)]:
    # `x if ... else y` is x where that is so, and y where it is not.
    found = f'{tried[name]:g}' if name in tried else ''
    print(f'{name:<10}{one.data:<9}{one.grad:<7}{found}')
```
```python tests
def _play(x, y, z):
    p, q, r = Value(x), Value(y), Value(z)
    pq = p.mul(q)
    out = pq.add(r)
    out.grad = 1
    out.back()
    pq.back()
    return [p.grad, q.grad, r.grad, pq.grad]


def _of_two():
    p, q = Value(3), Value(7)
    pq = p.mul(q)
    pq.grad = 2
    pq.back()
    return [p.grad, q.grad]


def _of_nothing():
    p = Value(3)
    p.grad = 5
    p.back()
    return p.grad


check('in 2 * -3 + 10, the grads of a, b, c and the product', lambda: _play(2, -3, 10), [-3, 2, 1, 1])
check('in 4 * 5 + 1, the grads of a, b, c and the product', lambda: _play(4, 5, 1), [5, 4, 1, 1])
check('a grad of 2 is handed back as 2 times each slope', _of_two, [14, 6])
check('a value made from nothing hands nothing back, and keeps its grad', _of_nothing, 5)
```
```done
Two steps back, and every number knows how it moves the result. No value looked at the whole sum: each knew only its own slopes. Each value was used once, so `=` and `+=` come to the same here. Part 2 shows where they do not.
```
```python answer
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data  # the number itself
        self.made_from = made_from  # the values it was made from
        self.how = how  # what made it
        self.slopes = slopes  # for each value in made_from, how many times as far this moves
        self.grad = 0  # how many times as far the last value moves as this one

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+', [1, 1])

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*', [other.data, self.data])

    # Hand this value's grad back to each value it was made from.
    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad = self.grad * self.slopes[i]


a = Value(2)
b = Value(-3)
c = Value(10)
product = a.mul(b)
d = product.add(c)

d.grad = 1  # the last value moves as far as itself
d.back()  # d hands back to the product and to c
product.back()  # the product hands back to a and to b

# The same by trying: move one number a little, work d out again, and see how far it moved.
little = 0.0001


def again(x, y, z):
    return x * y + z


def moved(to):
    return round((to - d.data) / little, 3)


tried = {
    'a': moved(again(a.data + little, b.data, c.data)),
    'b': moved(again(a.data, b.data + little, c.data)),
    'c': moved(again(a.data, b.data, c.data + little)),
}

print('value     number   grad   tried')
for name, one in [('a', a), ('b', b), ('c', c), ('product', product), ('d', d)]:
    found = f'{tried[name]:g}' if name in tried else ''
    print(f'{name:<10}{one.data:<9}{one.grad:<7}{found}')
```

## On paper first
Before the engine does it, do it yourself once. Here the sum is `(a * b) * c`, with `a` at 3, `b` at -2 and `c` at 4. Call the first product `ab`.

Start at the end with a grad of 1. Hand it back one step: what do `ab` and `c` get? Then hand back from `ab` to `a` and `b`, each its grad times its slope.

> **Then.** Write the four grads you worked out in `PAPER`, before you run it. The program then works them out with `back`, to hold yours to.

```python start paper.py
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data
        self.made_from = made_from
        self.how = how
        self.slopes = slopes
        self.grad = 0

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+', [1, 1])

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*', [other.data, self.data])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad = self.grad * self.slopes[i]


# Worked out by hand, before it is run. None means nothing yet: put your number in its place.
PAPER = {'a': None, 'b': None, 'c': None, 'ab': None}

a = Value(3)
b = Value(-2)
c = Value(4)
ab = a.mul(b)
out = ab.mul(c)
out.grad = 1
out.back()
ab.back()
print('engine:', {'a': a.grad, 'b': b.grad, 'c': c.grad, 'ab': ab.grad})
print('paper: ', PAPER)
```
```python tests
check('the grad of a', lambda: PAPER.get('a'), -8.0)
check('the grad of b', lambda: PAPER.get('b'), 12.0)
check('the grad of c', lambda: PAPER.get('c'), -6.0)
check('the grad of ab', lambda: PAPER.get('ab'), 4.0)
```
```done
`a` was handed 4 times -2, which is -8: everything that came after it, multiplied together. Of a product of many numbers, the grad of each is the product of all the others.
```
```python answer
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data
        self.made_from = made_from
        self.how = how
        self.slopes = slopes
        self.grad = 0

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+', [1, 1])

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*', [other.data, self.data])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad = self.grad * self.slopes[i]


PAPER = {'a': -8, 'b': 12, 'c': -6, 'ab': 4}
```

## What a grad is good for
A grad says how far the result moves for a **small** move of one number. So the grads guess the result after a move, with no need to work the sum out again: the result as it was, and for each number its grad times its move.

![Close by, the grads' guess lies on the sum worked out again; far off it misses](figures/bp1-guess.svg)

That guess is only good close by. In `a * b + c`, move all three by 0.01, and it is nearly right. Move them by 1, and it is not.

> **Then.** Write `guess(moves)`, which takes a move for `a`, `b` and `c` and gives the result the grads foresee. Compare it with the sum worked out again.

```python start guess.py
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data
        self.made_from = made_from
        self.how = how
        self.slopes = slopes
        self.grad = 0

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+', [1, 1])

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*', [other.data, self.data])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad = self.grad * self.slopes[i]


a = Value(2)
b = Value(-3)
c = Value(10)
product = a.mul(b)
d = product.add(c)
d.grad = 1
d.back()
product.back()


# The result the grads foresee, when a, b and c move by moves[0], moves[1] and moves[2].
def guess(moves):
    return d.data


def again(moves):
    x, y, z = moves  # the three of the list, each with a name
    return (a.data + x) * (b.data + y) + (c.data + z)


for moves in [[0.01, 0.01, 0.01], [0.1, 0, 0], [1, 1, 1]]:
    by = ', '.join([str(move) for move in moves])
    print('moved by', by, '  guessed', guess(moves), '  again', again(moves))
```
```python tests
def _near(one, other):
    return one is not None and abs(one - other) < 0.001


def _kept():
    moves = [0.5, 1, 2]
    guess(moves)
    return moves


check('a small move of a alone', lambda: guess([0.1, 0, 0]), 3.7)
check('a small move of all three', lambda: _near(guess([0.01, 0.01, 0.01]), 4.0001))
check('a large move: the grads still foresee 4, though 5 comes out', lambda: guess([1, 1, 1]), 4.0)
check('a move of c alone is foreseen exactly', lambda: guess([0, 0, -3]), 1.0)
check('the moves it was given are left as they were', _kept, [0.5, 1, 2])
```
```done
Close by the guess is nearly exact, and far off it is wrong. This is why learning takes many small steps, each measured afresh: a grad is only true near where it was found.
```
```python answer
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data
        self.made_from = made_from
        self.how = how
        self.slopes = slopes
        self.grad = 0

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+', [1, 1])

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*', [other.data, self.data])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad = self.grad * self.slopes[i]


a = Value(2)
b = Value(-3)
c = Value(10)
product = a.mul(b)
d = product.add(c)
d.grad = 1
d.back()
product.back()


def guess(moves):
    return d.data + a.grad * moves[0] + b.grad * moves[1] + c.grad * moves[2]
```

# A longer sum by yourself
## Nothing filled in
This time nothing is filled in. `add`, `mul` and `back` do nothing yet, and no comment says what goes in them. Everything they need is in the three lessons before this one.

The sum is one step longer: `(a * b + c) * f`. So `back` is called three times by hand, the last value first.

Before you run it, look at `a`. On its way to the end lie three slopes: `b`, which is -3, the 1 of the add, and `f`, which is -2. What will the grad of `a` be? Decide, then run.

```diagram
across
title: From a to the end of (a * b + c) * f: the slope kept at each step on the way
a[a]:::0 -- slope b, which is -3 --> ab(a * b):::1
ab -- slope 1 --> sum(a * b + c):::1
sum -- slope f, which is -2 --> e(The end):::2
```

The table holds each grad against the one found by trying.

**In practice.** Libraries for deep learning keep the same record of each step. One call then hands back every grad.

> **Try it.** Write `add`, `mul` and `back`, so that every grad agrees with what trying finds.

```python start longer.py id=backprop1-longer-py
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data  # the number itself
        self.made_from = made_from  # the values it was made from
        self.how = how  # what made it: '+' or '*'
        self.slopes = slopes  # for each value in made_from, how many times as far this moves
        self.grad = 0  # how many times as far the last value moves as this one

    def add(self, other):
        return Value(0)

    def mul(self, other):
        return Value(0)

    def back(self):
        pass


a = Value(2)
b = Value(-3)
c = Value(10)
f = Value(-2)
product = a.mul(b)
d = product.add(c)
e = d.mul(f)  # (2 * -3 + 10) * -2

e.grad = 1  # the last value moves as far as itself
e.back()  # e hands back to d and to f
d.back()  # d hands back to the product and to c
product.back()  # the product hands back to a and to b

# The same by trying: move one number a little, work the sum out again, and see how far it moved.
little = 0.0001


def again(x, y, z, w):
    return (x * y + z) * w


whole = again(a.data, b.data, c.data, f.data)


def moved(to):
    return round((to - whole) / little, 3)


tried = {
    'a': moved(again(a.data + little, b.data, c.data, f.data)),
    'b': moved(again(a.data, b.data + little, c.data, f.data)),
    'c': moved(again(a.data, b.data, c.data + little, f.data)),
    'f': moved(again(a.data, b.data, c.data, f.data + little)),
}

print('value     number   grad   tried')
rows = [('a', a), ('b', b), ('c', c), ('f', f), ('product', product), ('d', d), ('e', e)]
for name, one in rows:
    found = f'{tried[name]:g}' if name in tried else ''
    print(f'{name:<10}{one.data:<9}{one.grad:<7}{found}')
```
```python tests
def _made(step, x, y):
    p, q = Value(x), Value(y)
    out = step(p, q)
    both = len(out.made_from) == 2 and out.made_from[0] is p and out.made_from[1] is q
    return [out.data, out.how, both, [*out.slopes]]


def _of_two():
    p, q = Value(3), Value(7)
    pq = p.mul(q)
    pq.grad = 2
    pq.back()
    return [p.grad, q.grad]


def _play(x, y, z, w):
    p, q, r, s = Value(x), Value(y), Value(z), Value(w)
    pq = p.mul(q)
    added = pq.add(r)
    out = added.mul(s)
    out.grad = 1
    out.back()
    added.back()
    pq.back()
    return [out.data, p.grad, q.grad, r.grad, s.grad]


check('4 + 5 is 9, made by + from the two, with slopes 1 and 1', lambda: _made(lambda p, q: p.add(q), 4, 5), [9, '+', True, [1, 1]])
check('-2 + 0.5 is -1.5', lambda: _made(lambda p, q: p.add(q), -2, 0.5)[0], -1.5)
check('4 * 5 is 20, made by * from the two, with slopes 5 and 4', lambda: _made(lambda p, q: p.mul(q), 4, 5), [20, '*', True, [5, 4]])
check('-2 * 0.5 is -1, with slopes 0.5 and -2', lambda: _made(lambda p, q: p.mul(q), -2, 0.5)[::3], [-1, [0.5, -2]])
check('a grad of 2 is handed back as 2 times each slope', _of_two, [14, 6])
check('(2 * -3 + 10) * -2 is -8, and the grads of a, b, c and f are 6, -4, -2 and 4', lambda: _play(2, -3, 10, -2), [-8, 6, -4, -2, 4])
check('(1 * 4 + -1) * 3 is 9, and the grads of a, b, c and f are 12, 3, 3 and 3', lambda: _play(1, 4, -1, 3), [9, 12, 3, 3, 3])
```
```done
The grad of a is -3 times 1 times -2, which is 6: three slopes on the way, multiplied. You wrote a value that remembers, its slopes and the way back, with nothing to copy from.
```
```python answer
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data  # the number itself
        self.made_from = made_from  # the values it was made from
        self.how = how  # what made it: '+' or '*'
        self.slopes = slopes  # for each value in made_from, how many times as far this moves
        self.grad = 0  # how many times as far the last value moves as this one

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+', [1, 1])

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*', [other.data, self.data])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad = self.grad * self.slopes[i]


a = Value(2)
b = Value(-3)
c = Value(10)
f = Value(-2)
product = a.mul(b)
d = product.add(c)
e = d.mul(f)  # (2 * -3 + 10) * -2

e.grad = 1  # the last value moves as far as itself
e.back()  # e hands back to d and to f
d.back()  # d hands back to the product and to c
product.back()  # the product hands back to a and to b

# The same by trying: move one number a little, work the sum out again, and see how far it moved.
little = 0.0001


def again(x, y, z, w):
    return (x * y + z) * w


whole = again(a.data, b.data, c.data, f.data)


def moved(to):
    return round((to - whole) / little, 3)


tried = {
    'a': moved(again(a.data + little, b.data, c.data, f.data)),
    'b': moved(again(a.data, b.data + little, c.data, f.data)),
    'c': moved(again(a.data, b.data, c.data + little, f.data)),
    'f': moved(again(a.data, b.data, c.data, f.data + little)),
}

print('value     number   grad   tried')
rows = [('a', a), ('b', b), ('c', c), ('f', f), ('product', product), ('d', d), ('e', e)]
for name, one in rows:
    found = f'{tried[name]:g}' if name in tried else ''
    print(f'{name:<10}{one.data:<9}{one.grad:<7}{found}')
```

## Somebody else's engine
Here is the same sum on an engine somebody else wrote. It runs, and it prints a grad for everything. Some of them are wrong.

Do not read the code first. Read the table: which rows disagree with trying, and which agree? What do the wrong ones have in common? Only then look for the line that does it.

> **Then.** Find the one line that is wrong, and mend it, so that every grad agrees with trying.

```python start theirs.py
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data
        self.made_from = made_from
        self.how = how
        self.slopes = slopes
        self.grad = 0

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+', [1, 1])

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*', [other.data, self.data])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad = self.grad * self.slopes[0]


a = Value(2)
b = Value(-3)
c = Value(10)
f = Value(-2)
product = a.mul(b)
d = product.add(c)
e = d.mul(f)
e.grad = 1
e.back()
d.back()
product.back()

little = 0.0001


def again(x, y, z, w):
    return (x * y + z) * w


whole = again(a.data, b.data, c.data, f.data)


def moved(to):
    return round((to - whole) / little, 3)


tried = {
    'a': moved(again(a.data + little, b.data, c.data, f.data)),
    'b': moved(again(a.data, b.data + little, c.data, f.data)),
    'c': moved(again(a.data, b.data, c.data + little, f.data)),
    'f': moved(again(a.data, b.data, c.data, f.data + little)),
}
print('value     grad   tried')
for name, one in [('a', a), ('b', b), ('c', c), ('f', f)]:
    print(f'{name:<10}{one.grad:<7}{tried[name]:g}')
```
```python tests
def _handed(step, grad):
    x, y = Value(3), Value(7)
    z = step(x, y)
    z.grad = grad
    z.back()
    return [x.grad, y.grad]


check('the grads of a, b, c and f', lambda: [a.grad, b.grad, c.grad, f.grad], [6, -4, -2, 4])
check('a grad of 2 on 3 * 7 is handed back as 14 and 6', lambda: _handed(lambda x, y: x.mul(y), 2), [14, 6])
check('a sum hands back its grad to both', lambda: _handed(lambda x, y: x.add(y), 5), [5, 5])
```
```done
`b` and `f` were wrong, and both are the second number of a product: each was handed the slope that belongs to the first. In an add the two slopes are alike, so there the fault hid. A table held against trying finds such a fault in a minute, and reading the code can take an hour.
```
```python answer
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data
        self.made_from = made_from
        self.how = how
        self.slopes = slopes
        self.grad = 0

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+', [1, 1])

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*', [other.data, self.data])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad = self.grad * self.slopes[i]


a = Value(2)
b = Value(-3)
c = Value(10)
f = Value(-2)
product = a.mul(b)
d = product.add(c)
e = d.mul(f)
e.grad = 1
e.back()
d.back()
product.back()
```
