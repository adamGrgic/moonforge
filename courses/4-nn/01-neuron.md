workspace: nn | Neural networks
project: nn1 | 1 · A neuron, and a few more

# One neuron
## Weigh, add, decide
A **neuron** does three things. It multiplies each input by a weight, adds them up with a number of its own (the **bias**), and decides from the sum what to say.

The simplest decision: say 1 if the sum is above 0, and else 0.

That is enough for logic. With inputs of 0 and 1, weights of 1 and a bias of -0.5, it says 1 as soon as either input is on: OR.

**In practice.** The networks that recognise pictures and speech are built of this same small sum, repeated many times over. There the weights are not set by hand: they are found from examples.

> **Try it.** Find weights and a bias for AND, which says 1 only when both are on, and for NOT, which has one input and turns it round.

```python start neuron.py
def neuron(inputs, weights, bias):
    total = sum(x * w for x, w in zip(inputs, weights)) + bias
    return 1 if total > 0 else 0


OR = ([1, 1], -0.5)
AND = ([1, 1], -0.5)
NOT = ([1], 0)

for a in (0, 1):
    for b in (0, 1):
        print(a, b, '  or', neuron([a, b], *OR), '  and', neuron([a, b], *AND))
print('not', neuron([0], *NOT), neuron([1], *NOT))
```
```python tests
check('and', lambda: [neuron([a, b], *AND) for a in (0, 1) for b in (0, 1)], [0, 0, 0, 1])
check('not', lambda: [neuron([a], *NOT) for a in (0, 1)], [1, 0])
check('or is still or', lambda: [neuron([a, b], *OR) for a in (0, 1) for b in (0, 1)], [0, 1, 1, 1])
```
```done
The weights say what matters, and the bias how easily it is convinced.
```
```python answer
def neuron(inputs, weights, bias):
    total = sum(x * w for x, w in zip(inputs, weights)) + bias
    return 1 if total > 0 else 0


OR = ([1, 1], -0.5)
AND = ([1, 1], -1.5)
NOT = ([-1], 0.5)
```

## A neuron that takes a vote
The same small sum can take a vote. Give a neuron three inputs, and have it say 1 when **at least two** of them are on.

> **Then.** Find the weights and the bias of `MAJORITY`.

```python start vote.py
def neuron(inputs, weights, bias):
    total = sum(x * w for x, w in zip(inputs, weights)) + bias
    return 1 if total > 0 else 0


MAJORITY = ([0, 0, 0], 0)

for a in (0, 1):
    for b in (0, 1):
        for c in (0, 1):
            print(a, b, c, '  vote', neuron([a, b, c], *MAJORITY))
```
```python tests
check('two of three are enough', lambda: [neuron(one, *MAJORITY) for one in ([1, 1, 0], [1, 0, 1], [0, 1, 1])], [1, 1, 1])
check('one alone is not', lambda: [neuron(one, *MAJORITY) for one in ([1, 0, 0], [0, 1, 0], [0, 0, 1])], [0, 0, 0])
check('none and all', lambda: [neuron([0, 0, 0], *MAJORITY), neuron([1, 1, 1], *MAJORITY)], [0, 1])
```
```done
The bias is the threshold: how many have to agree before it says yes.
```
```python answer
def neuron(inputs, weights, bias):
    total = sum(x * w for x, w in zip(inputs, weights)) + bias
    return 1 if total > 0 else 0


MAJORITY = ([1, 1, 1], -1.5)
```

# What one cannot do
## One straight line
XOR says 1 when exactly one of two is on. Try to find weights for it. You will not: a neuron draws **one straight line**, and here no line has the two 1s on one side and the two 0s on the other.

In 1969 a book proved this, and for years few people wanted to hear of neural networks.

The way out is a **second layer**. Two neurons look at the inputs, and a third looks at what those two say. XOR is "either, but not both".

**In practice.** Many real tasks are like XOR: what counts is how the inputs go together, not each one alone. That is why networks for pictures or speech have layers between their inputs and their answer.

> **Try it.** Set the three neurons. The first two see a and b. The last one sees what they said.

```python start xor.py
def neuron(inputs, weights, bias):
    return 1 if sum(x * w for x, w in zip(inputs, weights)) + bias > 0 else 0


def xor(a, b):
    either = neuron([a, b], [1, 1], -0.5)
    both = neuron([a, b], [0, 0], 0)
    return neuron([either, both], [1, 0], -0.5)


for a in (0, 1):
    for b in (0, 1):
        print(a, b, xor(a, b))
```
```python tests
check('all four', lambda: [xor(a, b) for a in (0, 1) for b in (0, 1)], [0, 1, 1, 0])
```
```done
The layer in the middle made new inputs, in which the question became easy. That is what all the deep ones do.
```
```python answer
def neuron(inputs, weights, bias):
    return 1 if sum(x * w for x, w in zip(inputs, weights)) + bias > 0 else 0


def xor(a, b):
    either = neuron([a, b], [1, 1], -0.5)
    both = neuron([a, b], [1, 1], -1.5)
    return neuron([either, both], [1, -1], -0.5)
```

## XOR another way, and one number wrong
Here is XOR built another way: **either** of the two, and **not both**, joined by an AND. It prints the wrong answers, and one number is to blame.

> **Then.** Read the four answers it prints, find the number that is wrong, and mend it.

```python start xor_again.py
def neuron(inputs, weights, bias):
    return 1 if sum(x * w for x, w in zip(inputs, weights)) + bias > 0 else 0


def xor(a, b):
    either = neuron([a, b], [1, 1], -0.5)
    not_both = neuron([a, b], [-1, -1], 1.5)
    return neuron([either, not_both], [1, 1], -0.5)


for a in (0, 1):
    for b in (0, 1):
        print(a, b, xor(a, b))
```
```python tests
check('all four', lambda: [xor(a, b) for a in (0, 1) for b in (0, 1)], [0, 1, 1, 0])
```
```done
The last neuron said OR where it had to say AND. A bias wrong by one is easy to miss, and the answers show it.
```
```python answer
def neuron(inputs, weights, bias):
    return 1 if sum(x * w for x, w in zip(inputs, weights)) + bias > 0 else 0


def xor(a, b):
    either = neuron([a, b], [1, 1], -0.5)
    not_both = neuron([a, b], [-1, -1], 1.5)
    return neuron([either, not_both], [1, 1], -1.5)
```

# Why it has to bend
## A line of a line is a line
Layers that only multiply and add can be rolled into one: a line of a line is a line. So between the layers there must be something that **bends**.

The one used most is **ReLU**: what is below 0 becomes 0, and the rest stays. One bend, and it costs next to nothing.

Add up a few, each bending elsewhere, and you can draw any curve you like. Here are three that make a tent: up from 1, down from 2, level again from 3.

**In practice.** ReLU, or a smooth cousin of it, sits between the layers of most networks built today. It is chosen because it costs next to nothing and learns well.

> **Try it.** Write `relu(x)`, and find the three weights of the tent. After each bend, what does the slope have to be?

```python start bend.py
def relu(x):
    return x


WEIGHTS = [1, 0, 0]


def tent(x):
    return WEIGHTS[0] * relu(x - 1) + WEIGHTS[1] * relu(x - 2) + WEIGHTS[2] * relu(x - 3)


for i in range(0, 81):
    print('@line tent', i / 20, tent(i / 20))
```
```python tests
check('relu', lambda: [relu(x) for x in (-2, 0, 3.5)], [0, 0, 3.5])
check('before it', lambda: tent(0.5), 0)
check('its top', lambda: (tent(1.5), tent(2), tent(2.5)), (0.5, 1, 0.5))
check('after it', lambda: (tent(3), tent(10)), (0, 0))
```
```done
Enough tents side by side come as near to any curve as you want. What is hard is finding the weights.
```
```python answer
def relu(x):
    return max(0, x)


WEIGHTS = [1, -2, 1]


def tent(x):
    return WEIGHTS[0] * relu(x - 1) + WEIGHTS[1] * relu(x - 2) + WEIGHTS[2] * relu(x - 3)
```

## A ramp from two bends
The same bends make other shapes. A **ramp** is 0 up to 1, rises to 1 at 2, and stays at 1 after that.

> **Then.** Write `ramp(x)` from `relu` alone. How many bends does it need, and which way does each one turn?

```python start ramp.py on
def ramp(x):
    return relu(x - 1)


for i in range(0, 81):
    print('@line ramp', i / 20, ramp(i / 20))
```
```python tests
check('before it', lambda: ramp(0.5), 0)
check('half way up', lambda: ramp(1.5), 0.5)
check('level after', lambda: (ramp(2), ramp(3), ramp(10)), (1, 1, 1))
```
```done
Two bends: up at 1, and level again at 2. A network does the same with thousands of them.
```
```python answer
def relu(x):
    return max(0, x)


WEIGHTS = [1, -2, 1]


def tent(x):
    return WEIGHTS[0] * relu(x - 1) + WEIGHTS[1] * relu(x - 2) + WEIGHTS[2] * relu(x - 3)


def ramp(x):
    return relu(x - 1) - relu(x - 2)
```

## Two tents side by side
Two tents, the second a step to the right: `twice(x)` adds `tent(x)` and `tent(x - 1)`. Each of them tops out at 1.

> **Then.** Before you run it, decide how high `twice` goes, and write that in `TOP`. Then run it, and look at the line.

```python start twice.py on
def twice(x):
    return tent(x) + tent(x - 1)


TOP = None

for i in range(0, 101):
    print('@line twice', i / 20, twice(i / 20))
```
```python tests
check('decided before it ran', lambda: TOP is not None, True)
check('as high as it goes', lambda: TOP == max(twice(i / 100) for i in range(0, 601)), True)
```
```done
Not 2: where one tent goes down the other goes up, and from 2 to 3 they add up to a flat 1. Bends add up as lines do.
```
```python answer
def relu(x):
    return max(0, x)


WEIGHTS = [1, -2, 1]


def tent(x):
    return WEIGHTS[0] * relu(x - 1) + WEIGHTS[1] * relu(x - 2) + WEIGHTS[2] * relu(x - 3)


def ramp(x):
    return relu(x - 1) - relu(x - 2)


def twice(x):
    return tent(x) + tent(x - 1)


TOP = 1
```

# A whole layer at once
## A table of numbers
A layer is many neurons that see the same inputs. Put the weights of each in a row, and the layer is a **table of numbers**, a matrix. What the layer does is: that table times the inputs, plus the biases.

That is why neural networks run on graphics cards. Multiplying tables is the same small sum millions of times over, and no sum needs another.

How many numbers has a layer? One weight for every pair of input and neuron, and a bias for each neuron.

**In practice.** A model's size is given as this count of parameters, and every one of them has to be kept in memory. That is why the largest models need many graphics cards to hold them.

> **Try it.** Write `layer(W, b, x)` and `size(sizes)`: how many parameters a network has whose layers are so large, such as `[784, 128, 10]`.

```python start layer.py
def layer(W, b, x):
    return [0.0 for row in W]


def size(sizes):
    return 0


W = [[1, 0, -1], [0.5, 0.5, 0.5]]
print(layer(W, [0, 1], [3, 2, 1]))
print(size([784, 128, 10]), 'numbers to read a digit')
```
```python tests
check('two neurons, three inputs', lambda: layer([[1, 0, -1], [0.5, 0.5, 0.5]], [0, 1], [3, 2, 1]), [2, 4.0])
check('one layer', lambda: size([3, 2]), 8)
check('reading a digit', lambda: size([784, 128, 10]), 101770)
```
```done
The largest language models have over a million million of them. They are these same tables.
```
```python answer
def layer(W, b, x):
    return [sum(w * v for w, v in zip(row, x)) + bias for row, bias in zip(W, b)]


def size(sizes):
    return sum(a * c + c for a, c in zip(sizes, sizes[1:]))
```

## Skip the zeros
Many weights of a trained network are 0, and a sum need not multiply by them. Count the work, and do less of it.

> **Then.** Write `counted(W, b, x)`: the same answers as `layer`, and how many multiplications it took, skipping every weight that is 0.

```python start counted.py on
def counted(W, b, x):
    return layer(W, b, x), sum(len(row) for row in W)


SPARSE = [[0, 0, 2], [1, 0, 0], [0, 0, 0]]
print(counted(SPARSE, [0, 0, 1], [3, 4, 5]))
```
```python tests
check('the same answers', lambda: counted([[0, 0, 2], [1, 0, 0], [0, 0, 0]], [0, 0, 1], [3, 4, 5])[0], [10, 3, 1])
check('only the weights that are not 0', lambda: counted([[0, 0, 2], [1, 0, 0], [0, 0, 0]], [0, 0, 1], [3, 4, 5])[1], 2)
check('a full table', lambda: counted([[1, 2], [3, 4]], [0, 0], [1, 1]), ([3, 7], 4))
```
```done
Two of nine. Skipping zeros is how a sparse network saves its work, where enough of the weights are 0 to pay for asking.
```
```python answer
def layer(W, b, x):
    return [sum(w * v for w, v in zip(row, x)) + bias for row, bias in zip(W, b)]


def size(sizes):
    return sum(a * c + c for a, c in zip(sizes, sizes[1:]))


def counted(W, b, x):
    out, done = [], 0
    for row, bias in zip(W, b):
        total = bias
        for w, v in zip(row, x):
            if w != 0:
                total += w * v
                done += 1
        out.append(total)
    return out, done
```

# From scores to chances
## Softmax
The last layer gives a score to each answer: cat 2.0, dog 1.0, bird 0.1. We want chances that add up to 1.

**Softmax**: take e to the power of each score, then divide by the sum. Everything is above 0, the order stays, and what is a little ahead gets **much** ahead.

One trick for real machines: `e^1000` is too large for any number. Taking the largest score away from all of them first changes nothing in the result.

**In practice.** Softmax is the last step of most networks that choose between answers, from labelling a photo to picking a language model's next word. The libraries people use take the largest score away first too, so that nothing overflows.

> **Try it.** Write `softmax(scores)`, with that trick.

```python start softmax.py
import math


def softmax(scores):
    return scores


for lead in range(0, 61):
    print('@line chance-of-the-first', lead / 10, softmax([lead / 10, 0, 0])[0])
print([round(one, 2) for one in softmax([2.0, 1.0, 0.1])])
```
```python tests
check('cat, dog, bird', lambda: [round(one, 3) for one in softmax([2.0, 1.0, 0.1])], [0.659, 0.242, 0.099])
check('they add up to 1', lambda: sum(softmax([3, 1, 4, 1, 5])), 1.0)
check('all alike', lambda: softmax([7, 7]), [0.5, 0.5])
check('very large scores', lambda: softmax([1000, 1000]), [0.5, 0.5])
```
```done
It stands at the end of nearly every network, and, as you will see, in the heart of the language models.
```
```python answer
import math


def softmax(scores):
    top = max(scores)
    raised = [math.exp(one - top) for one in scores]
    total = sum(raised)
    return [one / total for one in raised]
```

## A temperature
A language model divides its scores by a **temperature** before softmax. Below 1 it grows surer of its first choice, and above 1 it spreads its chances out.

> **Then.** Write `warm(scores, t)`: softmax of each score divided by `t`, with the trick still in it.

```python start warm.py on
def warm(scores, t):
    return softmax(scores)


print([round(one, 2) for one in warm([2.0, 1.0, 0.1], 0.5)])
print([round(one, 2) for one in warm([2.0, 1.0, 0.1], 5)])
```
```python tests
check('a temperature of 1 is softmax', lambda: [round(one, 3) for one in warm([2.0, 1.0, 0.1], 1)], [0.659, 0.242, 0.099])
check('cold is sure', lambda: round(warm([2.0, 1.0, 0.1], 0.1)[0], 3), 1.0)
check('hot spreads out', lambda: round(warm([2.0, 1.0, 0.1], 100)[0], 2), 0.34)
check('large scores, and cold', lambda: [round(one, 3) for one in warm([1000, 999], 0.01)], [1.0, 0.0])
```
```done
A model run cold gives its likeliest words, and run hot, its surprises.
```
```python answer
import math


def softmax(scores):
    top = max(scores)
    raised = [math.exp(one - top) for one in scores]
    total = sum(raised)
    return [one / total for one in raised]


def warm(scores, t):
    return softmax([one / t for one in scores])
```
