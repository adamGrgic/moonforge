workspace: backprop | Backpropagation from scratch
project: backprop3 | 3 · Train a neuron with it
joins: nn | Neural networks

# A neuron made of values
## Weights, a bias and a bend
A **neuron** is a small sum with numbers of its own. It takes numbers in, its **inputs**, multiplies each by a **weight**, adds up the products and one more number, its **bias**, and bends what comes out. With two inputs: `bend(w1 * x1 + w2 * x2 + b)`. The first neurons of Neural networks said 1 or 0. This one says 0 or the sum.

```diagram
across
title: One neuron with two inputs: each input times its weight, the bias added, and the sum bent
x1[Input x1]:::0 -- times w1 --> sum(Sum):::1
x2[Input x2]:::0 -- times w2 --> sum
b[Bias b]:::4 --> sum
sum --> out(bend):::2
```

A weight says how much its input counts. The bias moves the sum up or down. Learning will change these numbers alone.

Made of values, a neuron remembers how its answer came about. Call `backward` on the answer, and every weight has a grad: how many times as far the answer moves as that weight, for a small move.

**In practice.** Large networks are made of many such neurons. Their weights get grads the same way.

> **Try it.** Write the line in `neuron`, and see which weight the answer leans on most.

```python start neuron.py id=backprop3-neuron-py
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        data = self.data
        slope = 1
        if self.data < 0:
            data = 0
            slope = 0
        return Value(data, [self], 'bend', [slope])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0  # each grad starts from 0, whatever was run before
    last.grad = 1
    for value in reversed(listed):
        value.back()


# A neuron: each input times its weight, added up with the bias, and bent.
# weights and inputs are lists of values, one as long as the other, and bias is one value.
# zip goes through two lists side by side: the first weight with the first input, and so on.
def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        pass  # write it: add weight times given to total, with the add and the mul of a value
    return total.bend()


weights = [Value(0.5), Value(-1), Value(2)]
bias = Value(0.25)
inputs = [Value(3), Value(1), Value(0.5)]
out = neuron(weights, bias, inputs)
backward(out)

print('the neuron gives', out.data)
for i, weight in enumerate(weights):
    print(f'weight {i + 1} is {weight.data}, and its grad {weight.grad}')
print(f'the bias is {bias.data}, and its grad {bias.grad}')
print('@bars grad-of-each-weight', [weight.grad for weight in weights])
```
```python tests
# What the neuron gives, then the grad of each weight, then the grad of the bias.
def _made(ws, b, xs):
    ours = [Value(one) for one in ws]
    shift = Value(b)
    gave = neuron(ours, shift, [Value(one) for one in xs])
    backward(gave)
    return [gave.data, *[one.grad for one in ours], shift.grad]


def _left():
    ours = [Value(2)]
    shift = Value(1)
    neuron(ours, shift, [Value(4)])
    return [ours[0].data, shift.data]


check('bend(0.5 * 3 + -1 * 1 + 2 * 0.5 + 0.25) is 1.75, and the grad of each weight is its input', lambda: _made([0.5, -1, 2], 0.25, [3, 1, 0.5]), [1.75, 3, 1, 0.5, 1])
check('with one weight, bend(2 * 4 + 1) is 9', lambda: _made([2], 1, [4]), [9, 4, 1])
check('a sum below 0 is bent to 0, and no grad comes back', lambda: _made([1, 1], -5, [1, 2]), [0, 0, 0, 0])
check('the weights and the bias are left as they were', _left, [2, 1])
```
```done
Here the grad of each weight is its own input: a weight counts for as much as the number it multiplies. Had the sum come out below 0, the bend would have sent every grad back as 0.
```
```python answer
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        data = self.data
        slope = 1
        if self.data < 0:
            data = 0
            slope = 0
        return Value(data, [self], 'bend', [slope])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0  # each grad starts from 0, whatever was run before
    last.grad = 1
    for value in reversed(listed):
        value.back()


# A neuron: each input times its weight, added up with the bias, and bent.
# weights and inputs are lists of values, one as long as the other, and bias is one value.
def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


weights = [Value(0.5), Value(-1), Value(2)]
bias = Value(0.25)
inputs = [Value(3), Value(1), Value(0.5)]
out = neuron(weights, bias, inputs)
backward(out)

print('the neuron gives', out.data)
for i, weight in enumerate(weights):
    print(f'weight {i + 1} is {weight.data}, and its grad {weight.grad}')
print(f'the bias is {bias.data}, and its grad {bias.grad}')
print('@bars grad-of-each-weight', [weight.grad for weight in weights])
```

## A layer of neurons
One neuron sees its inputs and gives one number. A **layer** is several neurons side by side, each with weights and a bias of its own, all given the **same** inputs. It gives one number for each neuron.

```diagram
across
title: A layer of three neurons: each sees both inputs, with weights of its own, and says one number
x1[Input 1]:::0 --> n1(Neuron 1):::1
x1 --> n2(Neuron 2):::1
x1 --> n3(Neuron 3):::1
x2[Input 2]:::0 --> n1
x2 --> n2
x2 --> n3
```

Nothing new is needed for it: a layer is only the neurons, one after the other, and their answers in a list.

> **Then.** Write `layer(neurons, inputs)`, which gives what each neuron of the list says. Which of the three is silent here, giving 0, and why?

```python start layer.py
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        below = self.data < 0
        return Value(0 if below else self.data, [self], 'bend', [0 if below else 1])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


# A layer: what each neuron says, given the same inputs. Each neuron is a table of two by name:
# one['weights'] is its list of weights, and one['bias'] its bias.
def layer(neurons, inputs):
    return []


neurons = [
    {'weights': [Value(1), Value(-1)], 'bias': Value(0)},
    {'weights': [Value(0.5), Value(0.5)], 'bias': Value(-1)},
    {'weights': [Value(-2), Value(1)], 'bias': Value(2)},
]
inputs = [Value(2), Value(1)]
print('the layer says', [one.data for one in layer(neurons, inputs)])
```
```python tests
def _values():
    return all(isinstance(one, Value) and len(one.made_from) == 1 for one in layer(neurons, inputs))


def _own_weights():
    outs = layer(neurons, inputs)
    if not outs:
        return None
    backward(outs[0])
    return [one['weights'][0].grad for one in neurons]


def _of_one():
    return [one.data for one in layer([{'weights': [Value(2)], 'bias': Value(1)}], [Value(4)])]


check('one number for each neuron', lambda: [one.data for one in layer(neurons, inputs)], [1, 0.5, 0])
check('each is a value, with a record behind it', _values)
check('a neuron answers with its own weights alone', _own_weights, [2, 0, 0])
check('a layer of one is the neuron', _of_one, [9])
```
```done
The third neuron's sum is below 0, and it says nothing. A network is layers like this one, each taking what the last one said as its inputs.
```
```python answer
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        below = self.data < 0
        return Value(0 if below else self.data, [self], 'bend', [0 if below else 1])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def layer(neurons, inputs):
    return [neuron(one['weights'], one['bias'], inputs) for one in neurons]


neurons = [
    {'weights': [Value(1), Value(-1)], 'bias': Value(0)},
    {'weights': [Value(0.5), Value(0.5)], 'bias': Value(-1)},
    {'weights': [Value(-2), Value(1)], 'bias': Value(2)},
]
inputs = [Value(2), Value(1)]
```

## The grad of an input
Add up what the layer says, and go backward from the sum. Now the **inputs** have grads too: how far the sum moves as each input does.

An input is seen by every neuron of the layer, so each hands it something, and they add up. A silent neuron hands back nothing.

Why care about the grad of an input? In a network, the inputs of one layer are what the layer before it said. Their grads are what that layer is handed, to go on backward with.

> **Then.** Before you run it, work out the grads of the two inputs, and write them in `GUESS`.

```python start inputs.py on
one, two, three = layer(neurons, inputs)  # what each of the three neurons says
total = one.add(two).add(three)
backward(total)

GUESS = [None, None]  # the grads of the two inputs: decide before you run it
print('the grads of the inputs:', [one.grad for one in inputs], '  you said', GUESS)
```
```python tests
# The grad you wrote for one of the two inputs, or None where there is none.
def _guessed(at):
    return GUESS[at] if isinstance(GUESS, (list, tuple)) and at < len(GUESS) else None


check('the grad of the first input', lambda: _guessed(0), 1.5)
check('the grad of the second input', lambda: _guessed(1), -0.5)
```
```done
The first input was handed 1 and 0.5, and the second -1 and 0.5. The silent neuron's weights of -2 and 1 counted for nothing, for here a small move cannot wake it.
```
```python answer
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        below = self.data < 0
        return Value(0 if below else self.data, [self], 'bend', [0 if below else 1])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def layer(neurons, inputs):
    return [neuron(one['weights'], one['bias'], inputs) for one in neurons]


neurons = [
    {'weights': [Value(1), Value(-1)], 'bias': Value(0)},
    {'weights': [Value(0.5), Value(0.5)], 'bias': Value(-1)},
    {'weights': [Value(-2), Value(1)], 'bias': Value(2)},
]
inputs = [Value(2), Value(1)]
one, two, three = layer(neurons, inputs)
total = one.add(two).add(three)
backward(total)

GUESS = [1.5, -0.5]
```

# How wrong is it?
## One number for how wrong
To learn, a neuron needs one number that says how wrong it is: its **loss**. At 0 it is exactly right.

An **example** is an input and the answer wanted for it. For one example, take what the neuron gave, take away what was wanted, and multiply that difference by itself. That is the **miss**: never below 0, and far more for a big difference. For many examples, add the misses up.

| Difference | Miss |
|---:|---:|
| -3 | 9 |
| -2 | 4 |
| -1 | 1 |
| 0 | 0 |
| 1 | 1 |
| 2 | 4 |
| 3 | 9 |

The loss is made of values too, the last of them. After `backward(loss)`, a weight's grad says which way the loss goes. Above 0, a slightly smaller weight should lower the loss. Below 0, a slightly larger one.

Where the loss is lowest the grad is 0. Is it 0 anywhere else? Decide, then run.

**In practice.** Squaring the difference is the usual loss for predicting a number, such as a price. Models that choose among answers, such as the next word, use another loss, called cross-entropy, but are trained the same way.

> **Try it.** Write `miss`, and look along the picture for every grad of 0.

```python start loss.py id=backprop3-loss-py
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        data = self.data
        slope = 1
        if self.data < 0:
            data = 0
            slope = 0
        return Value(data, [self], 'bend', [slope])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0  # each grad starts from 0, whatever was run before
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


# How wrong one answer is: the difference from what was wanted, times itself.
# got is a value, and wanted is a plain number.
def miss(got, wanted):
    difference = got.add(Value(-wanted))  # got take away wanted
    return Value(0)  # write it: the difference times itself


# The loss of a neuron with one weight, over all the examples: its misses added up.
def loss_of(weight, bias, examples):
    loss = Value(0)
    for given, wanted in examples:
        loss = loss.add(miss(neuron([weight], bias, [Value(given)]), wanted))
    return loss


# Each example is an input, and what is wanted for it: twice the input.
examples = [(1, 2), (2, 4), (3, 6)]

# The loss for one weight after another, the grad the engine finds there, and the grad by trying.
little = 0.0001
for i in range(19):  # the weight goes from -1 to 3.5, a quarter at a time
    at = -1 + i / 4
    weight = Value(at)
    loss = loss_of(weight, Value(0), examples)
    backward(loss)
    print('@line loss/loss', at, loss.data)
    print('@line grad/grad-of-the-weight', at, weight.grad)
    if at % 1 == 0:  # nothing is left over: it is a whole number
        moved = loss_of(Value(at + little), Value(0), examples).data
        tried = round((moved - loss.data) / little, 2)
        print(f'weight {at:g}  loss {loss.data:g}  grad {weight.grad:g}  tried {tried:g}')
```
```python tests
def _got_grad():
    got = Value(3)
    backward(miss(got, 5))
    return got.grad


def _over_three(at):
    weight = Value(at)
    loss = loss_of(weight, Value(0), [(1, 2), (2, 4), (3, 6)])
    backward(loss)
    return [loss.data, weight.grad]


check('3 against a wanted 5 is a miss of 4', lambda: miss(Value(3), 5).data, 4.0)
check('5 against a wanted 3 is a miss of 4 too', lambda: miss(Value(5), 3).data, 4.0)
check('what was wanted is a miss of 0', lambda: miss(Value(2.5), 2.5).data, 0.0)
check('the grad of what it gave is twice the difference', _got_grad, -4.0)
check('with a weight of 1, the loss over 1, 2 and 3 is 14, and the grad of the weight -28', lambda: _over_three(1), [14, -28])
check('with a weight of -1 the loss is 56, and the grad of the weight 0', lambda: _over_three(-1), [56, 0])
```
```done
At a weight of 2 the loss is 0, and so is the grad. Below 0 the grad is 0 as well, but the loss is 56: the bend has stopped every grad, and the neuron is wrong on all three examples. A grad of 0 can mean right, or stuck.
```
```python answer
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        data = self.data
        slope = 1
        if self.data < 0:
            data = 0
            slope = 0
        return Value(data, [self], 'bend', [slope])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0  # each grad starts from 0, whatever was run before
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


# How wrong one answer is: the difference from what was wanted, times itself.
# got is a value, and wanted is a plain number.
def miss(got, wanted):
    difference = got.add(Value(-wanted))  # got take away wanted
    return difference.mul(difference)


# The loss of a neuron with one weight, over all the examples: its misses added up.
def loss_of(weight, bias, examples):
    loss = Value(0)
    for given, wanted in examples:
        loss = loss.add(miss(neuron([weight], bias, [Value(given)]), wanted))
    return loss


# Each example is an input, and what is wanted for it: twice the input.
examples = [(1, 2), (2, 4), (3, 6)]

# The loss for one weight after another, the grad the engine finds there, and the grad by trying.
little = 0.0001
for i in range(19):
    at = -1 + i / 4
    weight = Value(at)
    loss = loss_of(weight, Value(0), examples)
    backward(loss)
    print('@line loss/loss', at, loss.data)
    print('@line grad/grad-of-the-weight', at, weight.grad)
    if at % 1 == 0:
        moved = loss_of(Value(at + little), Value(0), examples).data
        tried = round((moved - loss.data) / little, 2)
        print(f'weight {at:g}  loss {loss.data:g}  grad {weight.grad:g}  tried {tried:g}')
```

## A neuron that is stuck
At a weight of -1 the neuron is wrong on every example, and the grad of its weight is 0: every sum is below 0, and the bend hands nothing back. Stepping cannot move it.

The weight is not the only number of the neuron. The bias moves every sum up or down. If even one sum came above 0, a grad would come back through it.

> **Then.** Leave the weight at -1, and choose a `BIAS` for which the grad of the weight says to make it larger.

```python start stuck.py
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        below = self.data < 0
        return Value(0 if below else self.data, [self], 'bend', [0 if below else 1])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def miss(got, wanted):
    difference = got.add(Value(-wanted))
    return difference.mul(difference)


# The misses of a neuron with one weight, added up over the examples.
def loss_of(weight, bias, examples):
    loss = Value(0)
    for given, wanted in examples:
        loss = loss.add(miss(neuron([weight], bias, [Value(given)]), wanted))
    return loss


examples = [(1, 2), (2, 4), (3, 6)]
BIAS = 0

weight = Value(-1)
loss = loss_of(weight, Value(BIAS), examples)
backward(loss)
print('with a bias of', BIAS, ' the loss is', loss.data)
print('and the grad of the weight is', weight.grad)
```
```python tests
check('the weight is still -1', lambda: weight.data, -1)
check('the grad says: make the weight larger', lambda: weight.grad < 0)
```
```done
One sum above 0 is enough to pass a grad back. A neuron whose sums are below 0 for every example is called dead, and it never learns again by itself. Some networks start their biases a little above 0 for this reason.
```
```python answer
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        below = self.data < 0
        return Value(0 if below else self.data, [self], 'bend', [0 if below else 1])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def miss(got, wanted):
    difference = got.add(Value(-wanted))
    return difference.mul(difference)


# The misses of a neuron with one weight, added up over the examples.
def loss_of(weight, bias, examples):
    loss = Value(0)
    for given, wanted in examples:
        loss = loss.add(miss(neuron([weight], bias, [Value(given)]), wanted))
    return loss


examples = [(1, 2), (2, 4), (3, 6)]
BIAS = 3

weight = Value(-1)
loss = loss_of(weight, Value(BIAS), examples)
backward(loss)
```

## Twice the examples
The loss here adds up the misses. So what happens to it, and to the grad of the weight, when every example is given twice?

Each example is its own sum of values, and the grads of all of them come back to the one weight, and add up.

> **Then.** Before you run it, write in `GUESS` the grad of a weight of 1, over the three examples each given twice.

```python start twice.py
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        below = self.data < 0
        return Value(0 if below else self.data, [self], 'bend', [0 if below else 1])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def miss(got, wanted):
    difference = got.add(Value(-wanted))
    return difference.mul(difference)


# The misses of a neuron with one weight, added up over the examples.
def loss_of(weight, bias, examples):
    loss = Value(0)
    for given, wanted in examples:
        loss = loss.add(miss(neuron([weight], bias, [Value(given)]), wanted))
    return loss


examples = [(1, 2), (2, 4), (3, 6)]
GUESS = None  # the grad of a weight of 1 over the six: decide before you run it

for these in [examples, examples + examples]:  # + puts one list after the other
    weight = Value(1)
    loss = loss_of(weight, Value(0), these)
    backward(loss)
    print(len(these), 'examples: the loss is', loss.data, ' the grad', weight.grad)
print('you said', GUESS)
```
```python tests
check('the grad over six', lambda: GUESS, -56.0)
```
```done
Twice the examples, twice the loss and twice the grad, though the neuron is no more wrong. A rate chosen for three examples would step twice as far over six. That is why the lesson after the next takes the mean.
```
```python answer
GUESS = -56
```

# A step, and again
## Downhill, a little at a time
The grad of a weight says which way the loss goes up. So move the weight the other way, a little:

```
weight = weight - rate * grad
```

The **rate**, in full the **learning rate**, is how much of the grad to take: a small number such as 0.01. Too big, and the weight jumps past the lowest loss and lands higher on the other side. Too small, and it takes all day.

One step is not enough: a grad is only true close to where it was measured. So do it again.

Play it, and turn the rate.

```sim
// One weight stepping downhill on the loss of a bent neuron, (bend(w) - 2)², whose best weight is 2.
// Watch the dot: with a small rate it creeps, with a larger one it settles fast, larger still it swings
// across 2, and once a step lands it below 0, where the bend is flat, its grad is 0 and it is stuck.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'rate', kind: 'number', default: 0.1, range: [0.02, 1.6, 0.02], says: 'How much of the grad each step takes' },
          { name: 'start', kind: 'number', default: 0.5, range: [-1, 5, 0.5], says: 'The weight it begins from' },
        ],
        measures: [{ name: 'loss' }, { name: 'w' }],
      },
      init: (params) => ({ rate: params.rate, w: params.start, trail: [params.start], t: 0 }),
      step(s) {
        const grad = s.w >= 0 ? 2 * (s.w - 2) : 0;
        const w = Math.max(-50, Math.min(50, s.w - s.rate * grad));
        return { ...s, w, trail: [...s.trail, w], t: s.t + 1 };
      },
      measures: (s) => ({ loss: (Math.max(0, s.w) - 2) ** 2, w: s.w }),
    },
    stage: {
      kind: '2d',
      draw(c, s, view) {
        const loss = (w) => (Math.max(0, w) - 2) ** 2;
        const left = 30, right = view.width - 20, top = 20, floor = view.height - 50;
        const x = (w) => left + ((right - left) * (w + 2)) / 8;
        const y = (l) => floor - ((floor - top) * Math.min(l, 9)) / 9;
        c.strokeStyle = view.look.line;
        c.beginPath(); c.moveTo(left, floor); c.lineTo(right, floor); c.stroke();
        c.strokeStyle = view.look.dim;
        c.beginPath();
        for (let i = 0; i <= 160; i += 1) {
          const w = -2 + i / 20;
          if (i) c.lineTo(x(w), y(loss(w)));
          else c.moveTo(x(w), y(loss(w)));
        }
        c.stroke();
        s.trail.forEach((w, at) => {
          if (w < -2 || w > 6) return;
          c.fillStyle = at === s.trail.length - 1 ? view.look.accent : view.look.faint;
          c.beginPath(); c.arc(x(w), y(loss(w)), at === s.trail.length - 1 ? 7 : 4, 0, 2 * Math.PI); c.fill();
        });
        c.fillStyle = view.look.dim;
        c.font = '12px sans-serif';
        for (const mark of [-2, 0, 2, 4, 6]) c.fillText(String(mark), x(mark) - 4, floor + 16);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`round ${s.t}: w = ${s.w.toFixed(3)}, loss ${loss(s.w).toFixed(3)}`, left, view.height - 12);
      },
      says: (s) => `Round ${s.t}: the weight is ${s.w.toFixed(3)}.`,
    },
  },
  { title: 'Stepping downhill', steps: 30, rate: 3, charts: ['loss'] },
);
```

Nothing has to be set back by hand between rounds: `backward` starts every grad from 0, since `back` adds to what is there.

**In practice.** The learning rate is one of the first settings people tune when training a network. Many training runs also change it as they go, often making it smaller toward the end.

> **Try it.** Write `step`, and watch the loss fall in the picture.

```python start step.py id=backprop3-step-py
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        data = self.data
        slope = 1
        if self.data < 0:
            data = 0
            slope = 0
        return Value(data, [self], 'bend', [slope])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0  # each grad starts from 0, whatever was run before
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def miss(got, wanted):
    difference = got.add(Value(-wanted))
    return difference.mul(difference)


def loss_of(weight, bias, examples):
    loss = Value(0)
    for given, wanted in examples:
        loss = loss.add(miss(neuron([weight], bias, [Value(given)]), wanted))
    return loss


# One step for each value in the list: against its grad, and as far as the rate says.
def step(values, rate):
    for value in values:
        pass  # write it


# Each example is an input, and what is wanted for it: twice the input. So the best weight is 2.
examples = [(1, 2), (2, 4), (3, 6)]
weight = Value(0.5)
bias = Value(0)  # never stepped here: only the weight learns, and the bias stays at 0
rate = 0.01

# Each round makes the values of its sum anew, and backward starts every grad from 0:
# nothing is left over from the round before. :.3f writes three places after the point.
for turn in range(21):  # `round` is a function of Python's own, so the rounds are counted by turn
    loss = loss_of(weight, bias, examples)
    print('@line loss/loss', turn, loss.data)
    if turn % 5 == 0:
        print(f'round {turn}  weight {weight.data:.3f}  loss {loss.data:.4f}')
    backward(loss)
    step([weight], rate)
```
```python tests
def _stepped(data, grad, by):
    one = Value(data)
    one.grad = grad
    step([one], by)
    return one.data


def _each_its_own():
    every = [Value(1), Value(2), Value(3)]
    for one, grad in zip(every, [2, -3, 5]):
        one.grad = grad
    step(every, 0.1)
    return [round(one.data, 6) for one in every]


def _two_rounds(rate):
    ours = Value(1)
    for _ in range(2):
        backward(loss_of(ours, Value(0), [(1, 2)]))
        step([ours], rate)
    return ours.data


check('at a rate of 0.1, a value of 1 with a grad of 2 goes to 0.8', lambda: _stepped(1, 2, 0.1), 0.8)
check('at a rate of 0.5 it goes to 0', lambda: _stepped(1, 2, 0.5), 0.0)
check('a grad below 0 moves it up: 1 with a grad of -3 goes to 2.5 at a rate of 0.5', lambda: _stepped(1, -3, 0.5), 2.5)
check('every value in the list takes its own step', _each_its_own, [0.8, 2.3, 2.5])
check('two rounds on one example take a weight of 1 to 1.36, at a rate of 0.1', lambda: _two_rounds(0.1), 1.36)
check('and two rounds at a rate of 0.25 take it to 1.75', lambda: _two_rounds(0.25), 1.75)
```
```done
That loop is called gradient descent: run, loss, backward, step. How large may the rate be? That is next.
```
```python answer
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        data = self.data
        slope = 1
        if self.data < 0:
            data = 0
            slope = 0
        return Value(data, [self], 'bend', [slope])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0  # each grad starts from 0, whatever was run before
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def miss(got, wanted):
    difference = got.add(Value(-wanted))
    return difference.mul(difference)


def loss_of(weight, bias, examples):
    loss = Value(0)
    for given, wanted in examples:
        loss = loss.add(miss(neuron([weight], bias, [Value(given)]), wanted))
    return loss


# One step for each value in the list: against its grad, and as far as the rate says.
def step(values, rate):
    for value in values:
        value.data -= rate * value.grad


# Each example is an input, and what is wanted for it: twice the input. So the best weight is 2.
examples = [(1, 2), (2, 4), (3, 6)]
weight = Value(0.5)
bias = Value(0)  # never stepped here: only the weight learns, and the bias stays at 0
rate = 0.01

# Each round makes the values of its sum anew, and backward starts every grad from 0:
# nothing is left over from the round before.
for turn in range(21):
    loss = loss_of(weight, bias, examples)
    print('@line loss/loss', turn, loss.data)
    if turn % 5 == 0:
        print(f'round {turn}  weight {weight.data:.3f}  loss {loss.data:.4f}')
    backward(loss)
    step([weight], rate)
```

## Four rates
Here are four rates for the same neuron, each from a weight of 0.5 for 20 rounds. The best weight is 2.

Each line will do one of four things. It **creeps**: it goes the right way, and is still far off at the end. It **settles**: it is at 2 within a few rounds. It **swings**: it jumps from one side of 2 to the other. Or it is **stuck**: it stops somewhere, and never moves again.

> **Then.** Before you run it, write in `FATES` what you think each rate does. Then look at the four lines.

```python start rates.py
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        below = self.data < 0
        return Value(0 if below else self.data, [self], 'bend', [0 if below else 1])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def miss(got, wanted):
    difference = got.add(Value(-wanted))
    return difference.mul(difference)


# The misses of a neuron with one weight, added up over the examples.
def loss_of(weight, bias, examples):
    loss = Value(0)
    for given, wanted in examples:
        loss = loss.add(miss(neuron([weight], bias, [Value(given)]), wanted))
    return loss


def step(values, rate):
    for value in values:
        value.data -= rate * value.grad


# Decide before you run it: 'creeps', 'settles', 'swings' or 'stuck'.
FATES = {0.002: None, 0.03: None, 0.07: None, 0.08: None}

examples = [(1, 2), (2, 4), (3, 6)]
for rate in [0.002, 0.03, 0.07, 0.08]:
    weight = Value(0.5)
    for turn in range(21):
        print(f'@line weight/rate-{rate}', turn, weight.data)
        backward(loss_of(weight, Value(0), examples))
        step([weight], rate)
```
```python tests
check('a rate of 0.002', lambda: FATES.get(0.002), 'creeps')
check('a rate of 0.03', lambda: FATES.get(0.03), 'settles')
check('a rate of 0.07', lambda: FATES.get(0.07), 'swings')
check('a rate of 0.08', lambda: FATES.get(0.08), 'stuck')
```
```done
At 0.08 the first step jumps to 3.86, and the next one to -0.31, below 0. There every sum is below 0, the bend hands back nothing, and it is stuck for good. Too large a rate does not only swing: with a bend, it can kill.
```
```python answer
FATES = {0.002: 'creeps', 0.03: 'settles', 0.07: 'swings', 0.08: 'stuck'}
```

# It learns a line
## Gradient descent, whole
There is no new idea left. This program is the loop, with everything from before inside it. Its name is **gradient descent**.

The points are made by chance from a fixed starting number, a **seed**, so they are the same on every run. They lie near a line with a bend in it: flat at first, then rising.

One round:

1. Run the neuron on every point and work out the loss. Here the misses are added up and divided by how many points there are, the **mean**, so that the loss does not grow with their number.
2. `backward(loss)`: every grad at once.
3. `step`: the weight and the bias each move a little downhill.

```diagram
title: One round of gradient descent, done again and again
run[Run the neuron on every point]:::0 --> loss(Work out the loss):::1
loss --> back(backward: every grad):::4
back --> step(step: each number a little downhill):::2
step -- the next round --> run
```

Nobody tells the neuron where the bend is. The grads do.

**In practice.** Real training seldom runs every example in each round. It takes a small batch drawn by chance instead, which is called stochastic gradient descent: each step is cheaper, though noisier.

> **Try it.** Finish the loop in `train`, and watch the line find the points.

```python start line.py id=backprop3-line-py
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        data = self.data
        slope = 1
        if self.data < 0:
            data = 0
            slope = 0
        return Value(data, [self], 'bend', [slope])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0  # each grad starts from 0, whatever was run before
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def miss(got, wanted):
    difference = got.add(Value(-wanted))
    return difference.mul(difference)


def step(values, rate):
    for value in values:
        value.data -= rate * value.grad


# The loss over all the points: the mean of the misses, which is their sum divided by how many.
# With no points at all, 1 / 0 would stop Python. There are always some here.
def loss_of(weight, bias, points):
    loss = Value(0)
    for x, y in points:
        loss = loss.add(miss(neuron([weight], bias, [Value(x)]), y))
    return loss.mul(Value(1 / len(points)))


# Train the neuron on the points, for so many rounds. It gives back the loss of every round.
# Each round, loss_of makes its values anew, and backward starts every grad from 0.
def train(weight, bias, points, rounds, rate):
    losses = []
    for turn in range(rounds):
        loss = loss_of(weight, bias, points)
        losses.append(loss.data)
        # write it
    return losses


# The training points and the picture. You can skip ahead to the result.

# Numbers by chance that are the same on every run: each is made from the one before.
seed = 7


def chance():
    global seed  # the seed above is the one that changes, and not a new one in here
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647  # from 0 to 1


# Points near a line with a bend in it: flat up to -0.5, and from there 1.5 up for each 1 along.
points = []
for i in range(17):  # x goes from -2 to 2, a quarter at a time
    x = -2 + i / 4
    points.append((x, max(0, 1.5 * x + 0.75) + 0.3 * (chance() - 0.5)))

weight = Value(0.2)
bias = Value(0.2)


# The neuron's line as it is now, drawn as a row of dots.
def draw(name):
    for i in range(41):
        x = -2 + i / 10
        print(f'@dot fit/{name} {x:.1f}', neuron([weight], bias, [Value(x)]).data)


for x, y in points:
    print('@dot fit/points', x, y)
draw('before')
losses = train(weight, bias, points, 200, 0.1)
draw('after')
for turn, loss in enumerate(losses):
    print('@line loss/loss', turn, loss)

print(f'loss in the first round {losses[0]:.4f}')
print(f'loss in the last round  {losses[-1]:.4f}')  # losses[-1] is the last of the list
print(f'weight {weight.data:.2f}  bias {bias.data:.2f}')
print('the points were made with a weight of 1.5 and a bias of 0.75')
```
```python tests
# The weight and the bias after training, and then the loss of each round.
def _trained(w, b, on, rounds, rate):
    ours, shift = Value(w), Value(b)
    each = train(ours, shift, on, rounds, rate) or []
    return [round(one, 6) for one in [ours.data, shift.data, *each]]


check('one round on the points (1, 3) and (2, 5), from 1 and 1 at a rate of 0.1: 1.5 and 1.3', lambda: _trained(1, 1, [(1, 3), (2, 5)], 1, 0.1), [1.5, 1.3, 2.5])
check('the same round at a rate of 0.05 goes half as far: 1.25 and 1.15', lambda: _trained(1, 1, [(1, 3), (2, 5)], 1, 0.05), [1.25, 1.15, 2.5])
check('and at a rate of 0.2 twice as far: 2 and 1.6', lambda: _trained(1, 1, [(1, 3), (2, 5)], 1, 0.2), [2, 1.6, 2.5])
check('a second round at 0.1 takes them to 1.66 and 1.39, and the loss from 2.5 to 0.265', lambda: _trained(1, 1, [(1, 3), (2, 5)], 2, 0.1), [1.66, 1.39, 2.5, 0.265])
check('three rounds on the one point (1, 2), from 1 and 0: the loss goes 1, 0.36, 0.1296', lambda: _trained(1, 0, [(1, 2)], 3, 0.1), [1.392, 0.392, 1, 0.36, 0.1296])
check('no rounds change nothing', lambda: _trained(1, 1, [(1, 3)], 0, 0.1), [1, 1])
```
```done
It found a line close to the one the points were made with, and nobody told it where the bend was. Next, points that one bend cannot follow.
```
```python answer
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        data = self.data
        slope = 1
        if self.data < 0:
            data = 0
            slope = 0
        return Value(data, [self], 'bend', [slope])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0  # each grad starts from 0, whatever was run before
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def miss(got, wanted):
    difference = got.add(Value(-wanted))
    return difference.mul(difference)


def step(values, rate):
    for value in values:
        value.data -= rate * value.grad


# The loss over all the points: the mean of the misses, which is their sum divided by how many.
def loss_of(weight, bias, points):
    loss = Value(0)
    for x, y in points:
        loss = loss.add(miss(neuron([weight], bias, [Value(x)]), y))
    return loss.mul(Value(1 / len(points)))


# Train the neuron on the points, for so many rounds. It gives back the loss of every round.
# Each round, loss_of makes its values anew, and backward starts every grad from 0.
def train(weight, bias, points, rounds, rate):
    losses = []
    for turn in range(rounds):
        loss = loss_of(weight, bias, points)
        losses.append(loss.data)
        backward(loss)
        step([weight, bias], rate)
    return losses


# The training points and the picture. You can skip ahead to the result.

# Numbers by chance that are the same on every run: each is made from the one before.
seed = 7


def chance():
    global seed
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647  # from 0 to 1


# Points near a line with a bend in it: flat up to -0.5, and from there 1.5 up for each 1 along.
points = []
for i in range(17):
    x = -2 + i / 4
    points.append((x, max(0, 1.5 * x + 0.75) + 0.3 * (chance() - 0.5)))

weight = Value(0.2)
bias = Value(0.2)


# The neuron's line as it is now, drawn as a row of dots.
def draw(name):
    for i in range(41):
        x = -2 + i / 10
        print(f'@dot fit/{name} {x:.1f}', neuron([weight], bias, [Value(x)]).data)


for x, y in points:
    print('@dot fit/points', x, y)
draw('before')
losses = train(weight, bias, points, 200, 0.1)
draw('after')
for turn, loss in enumerate(losses):
    print('@line loss/loss', turn, loss)

print(f'loss in the first round {losses[0]:.4f}')
print(f'loss in the last round  {losses[-1]:.4f}')
print(f'weight {weight.data:.2f}  bias {bias.data:.2f}')
print('the points were made with a weight of 1.5 and a bias of 0.75')
```

## A shape one bend cannot make
Now the points lie on a V: they go down to 0, and up again. One neuron has one bend, and can follow only one arm of it.

Which will it choose? The left arm, the right arm, or something else? Its weight and bias start at 0.2 each, and it trains as before, but for 2000 rounds.

> **Then.** Before you run it, write in `ENDS` what you think the neuron's line ends as: `'the left arm'`, `'the right arm'` or `'a flat line'`.

```python start vee.py
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        below = self.data < 0
        return Value(0 if below else self.data, [self], 'bend', [0 if below else 1])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def miss(got, wanted):
    difference = got.add(Value(-wanted))
    return difference.mul(difference)


def step(values, rate):
    for value in values:
        value.data -= rate * value.grad


# The mean of the misses of a neuron with one weight.
def loss_of(weight, bias, examples):
    loss = Value(0)
    for given, wanted in examples:
        loss = loss.add(miss(neuron([weight], bias, [Value(given)]), wanted))
    return loss.mul(Value(1 / len(examples)))


def train(weight, bias, examples, rounds, rate):
    losses = []
    for turn in range(rounds):
        loss = loss_of(weight, bias, examples)
        losses.append(loss.data)
        backward(loss)
        step([weight, bias], rate)
    return losses


ENDS = None  # decide before you run it

points = []
for i in range(17):
    x = -2 + i / 4
    points.append((x, abs(x)))
weight = Value(0.2)
bias = Value(0.2)
train(weight, bias, points, 2000, 0.1)
for x, y in points:
    print('@dot vee/points', x, y)
    print('@dot vee/neuron', x, neuron([weight], bias, [Value(x)]).data)
print(f'weight {weight.data:.3f}  bias {bias.data:.3f}')
```
```python tests
check('what it ends as', lambda: ENDS, 'a flat line')
```
```done
Neither arm: the weight went to 0, and the bias to 1.06, the mean of the points. An arm would leave the other half far off, and a flat line through the middle misses less. One bend cannot make a V.
```
```python answer
ENDS = 'a flat line'
```

## Two neurons
Two neurons can. One bends upward to the right, the other upward to the left, and their two answers are added up. Together they have four numbers to learn: two weights and two biases.

![Two bends added make a V](figures/bp3-vee.svg)

The engine does not care that there are two. It goes backward from the one loss, and every number of both neurons gets its grad.

> **Then.** Write `model(numbers, x)`, the two neurons added, and `loss_of`, the mean of its misses. The loop that then trains all four numbers on the V is written.

```python start two.py
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        below = self.data < 0
        return Value(0 if below else self.data, [self], 'bend', [0 if below else 1])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def miss(got, wanted):
    difference = got.add(Value(-wanted))
    return difference.mul(difference)


def step(values, rate):
    for value in values:
        value.data -= rate * value.grad


# Two neurons, each of one weight and a bias, added up.
# numbers holds the first neuron's weight and bias, then the second one's. x is a value.
def model(numbers, x):
    return Value(0)


# The mean of the misses of the model over the points. There is always at least one point.
def loss_of(numbers, points):
    return Value(0)


points = []
for i in range(17):
    x = -2 + i / 4
    points.append((x, abs(x)))
numbers = [Value(0.5), Value(0.1), Value(-0.3), Value(0.1)]
for turn in range(401):
    loss = loss_of(numbers, points)
    if turn % 10 == 0:
        print('@line loss', turn, loss.data)
    backward(loss)
    step(numbers, 0.1)
for x, y in points:
    print('@dot vee/points', x, y)
    print('@dot vee/two-neurons', x, model(numbers, Value(x)).data)
```
```python tests
def _at(given, x):
    return model([Value(one) for one in given], Value(x)).data


# The nearest whole number: an exact half goes up.
def _whole(one):
    return (one + 0.5) // 1


check('two neurons added', lambda: [_at([1, 0, -1, 0], 2), _at([1, 0, -1, 0], -3)], [2, 3])
check('a silent neuron adds nothing', lambda: _at([1, -5, 2, 1], 1), 3.0)
check('the mean of the misses', lambda: loss_of([Value(one) for one in [1, 0, 0, 0]], [(1, 1), (-1, 1)]).data, 0.5)
check('it learned the V', lambda: loss_of(numbers, points).data < 0.0001)
check('with a weight of about 1 to the right and -1 to the left', lambda: [_whole(numbers[0].data), _whole(numbers[2].data)], [1, -1])
```
```done
Two bends make a V, and many bends make any shape. That is the whole idea of a network: many neurons, one loss, and an engine to hand every number its grad.
```
```python answer
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        below = self.data < 0
        return Value(0 if below else self.data, [self], 'bend', [0 if below else 1])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def miss(got, wanted):
    difference = got.add(Value(-wanted))
    return difference.mul(difference)


def step(values, rate):
    for value in values:
        value.data -= rate * value.grad


def model(numbers, x):
    w1, b1, w2, b2 = numbers
    return neuron([w1], b1, [x]).add(neuron([w2], b2, [x]))


def loss_of(numbers, points):
    loss = Value(0)
    for x, y in points:
        loss = loss.add(miss(model(numbers, Value(x)), y))
    return loss.mul(Value(1 / len(points)))


points = []
for i in range(17):
    x = -2 + i / 4
    points.append((x, abs(x)))
numbers = [Value(0.5), Value(0.1), Value(-0.3), Value(0.1)]
for turn in range(401):
    loss = loss_of(numbers, points)
    backward(loss)
    step(numbers, 0.1)
```

# Eight flats by yourself
## The flats again, from nothing
The eight flats of Machine learning are back: a size and a price each. There the two slopes were worked out on paper. Here nothing is worked out by hand: the engine finds them.

| Size, in hundreds of m² | Price, in hundreds of thousands |
|---:|---:|
| 0.30 | 1.18 |
| 0.45 | 1.60 |
| 0.50 | 1.72 |
| 0.62 | 2.15 |
| 0.75 | 2.50 |
| 0.80 | 2.62 |
| 0.95 | 3.10 |
| 1.10 | 3.55 |

The engine is given. The rest does nothing yet, and no comment says how: `neuron`, `miss`, `loss_of`, `step` and `train`. All of it is in the four lessons before this one.

`loss_of` gives the mean of the misses, as in the last lesson. `train` gives back the loss of every round, as it was before that round's step.

It runs 1000 rounds at a rate of 0.3, from a weight and a bias of 0, as Machine learning did. That found `price = 2.976 · size + 0.268`.

**In practice.** Real networks are trained by this same loop. They only have far more weights.

> **Try it.** Write the five, and see which line the engine finds.

```python start flats.py id=backprop3-flats-py
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        data = self.data
        slope = 1
        if self.data < 0:
            data = 0
            slope = 0
        return Value(data, [self], 'bend', [slope])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0  # each grad starts from 0, whatever was run before
    last.grad = 1
    for value in reversed(listed):
        value.back()


# What a neuron gives. weights and inputs are lists of values, and bias is one value.
def neuron(weights, bias, inputs):
    return Value(0)


# How wrong one answer is. got is a value, and wanted is a plain number.
def miss(got, wanted):
    return Value(0)


# The mean of the misses of a neuron with one weight. Each example is an input and what is wanted.
# There is always at least one example.
def loss_of(weight, bias, examples):
    return Value(0)


# One step for each value in the list, at this rate.
def step(values, rate):
    pass


# So many rounds of training on the examples. It gives back the loss of every round.
def train(weight, bias, examples, rounds, rate):
    return []


# Eight flats: each a size in hundreds of square metres, and a price in hundreds of thousands.
flats = [(0.30, 1.18), (0.45, 1.60), (0.50, 1.72), (0.62, 2.15),
         (0.75, 2.50), (0.80, 2.62), (0.95, 3.10), (1.10, 3.55)]

weight = Value(0)
bias = Value(0)
losses = train(weight, bias, flats, 1000, 0.3)

for size, price in flats:
    print('@dot flats/flats', size, price)
for i in range(2, 13):  # from 2 up to 12
    print('@dot flats/the-line', i / 10, weight.data * (i / 10) + bias.data)
for turn, loss in enumerate(losses):
    if turn % 20 == 0:
        print('@line loss/loss', turn, loss)
print(f'price = {weight.data:.3f} · size + {bias.data:.3f}')
```
```python tests
def _neuron():
    ours = [Value(0.5), Value(-1), Value(2)]
    shift = Value(0.25)
    gave = neuron(ours, shift, [Value(3), Value(1), Value(0.5)])
    backward(gave)
    return [gave.data, *[one.grad for one in ours], shift.grad]


def _miss():
    got = Value(3)
    missed = miss(got, 5)
    backward(missed)
    return [missed.data, got.grad]


def _loss_of():
    ours, shift = Value(1), Value(1)
    loss = loss_of(ours, shift, [(1, 3), (2, 5)])
    backward(loss)
    return [round(one, 6) for one in [loss.data, ours.grad, shift.grad]]


def _step():
    every = [Value(1), Value(2), Value(3)]
    for one, grad in zip(every, [2, -3, 5]):
        one.grad = grad
    step(every, 0.1)
    return [round(one.data, 6) for one in every]


# The weight and the bias after training, and then the loss of each round.
def _trained(w, b, on, rounds, rate):
    ours, shift = Value(w), Value(b)
    each = train(ours, shift, on, rounds, rate) or []
    return [round(one, 6) for one in [ours.data, shift.data, *each]]


def _on_flats():
    eight = [(0.30, 1.18), (0.45, 1.60), (0.50, 1.72), (0.62, 2.15), (0.75, 2.50), (0.80, 2.62), (0.95, 3.10), (1.10, 3.55)]
    ours, shift = Value(0), Value(0)
    train(ours, shift, eight, 1000, 0.3)
    return [f'{ours.data:.3f}', f'{shift.data:.3f}']


check('neuron: bend(0.5 * 3 + -1 * 1 + 2 * 0.5 + 0.25) is 1.75, and the grad of each weight is its input', _neuron, [1.75, 3, 1, 0.5, 1])
check('neuron: a sum below 0 is bent to 0', lambda: neuron([Value(1), Value(1)], Value(-5), [Value(1), Value(2)]).data, 0)
check('miss: 3 against a wanted 5 is 4, and the grad of what it gave is -4', _miss, [4, -4])
check('loss_of: on (1, 3) and (2, 5), from 1 and 1, the mean is 2.5, and the grads are -5 and -3', _loss_of, [2.5, -5, -3])
check('step: every value takes its own step, at the rate it is given', _step, [0.8, 2.3, 2.5])
check('train: one round on (1, 3) and (2, 5), from 1 and 1 at a rate of 0.1, gives 1.5 and 1.3', lambda: _trained(1, 1, [(1, 3), (2, 5)], 1, 0.1), [1.5, 1.3, 2.5])
check('train: the same round at a rate of 0.2 gives 2 and 1.6', lambda: _trained(1, 1, [(1, 3), (2, 5)], 1, 0.2), [2, 1.6, 2.5])
check('train: a second round at 0.1 gives 1.66 and 1.39, and the loss goes from 2.5 to 0.265', lambda: _trained(1, 1, [(1, 3), (2, 5)], 2, 0.1), [1.66, 1.39, 2.5, 0.265])
check('on the eight flats it finds price = 2.976 · size + 0.268', _on_flats, ['2.976', '0.268'])
```
```done
The same line as on paper, and nobody worked out a slope: the engine did. It began at a weight and a bias of 0, right on the corner of the bend, and moved only because this engine takes a slope of 1 there: with a slope of 0 it would have stayed at 0. You wrote the neuron, its loss and its training with nothing to copy from. A network of a billion weights is trained by this same loop.
```
```python answer
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        data = self.data
        slope = 1
        if self.data < 0:
            data = 0
            slope = 0
        return Value(data, [self], 'bend', [slope])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0  # each grad starts from 0, whatever was run before
    last.grad = 1
    for value in reversed(listed):
        value.back()


# What a neuron gives. weights and inputs are lists of values, and bias is one value.
def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


# How wrong one answer is. got is a value, and wanted is a plain number.
def miss(got, wanted):
    difference = got.add(Value(-wanted))
    return difference.mul(difference)


# The mean of the misses of a neuron with one weight. Each example is an input and what is wanted.
def loss_of(weight, bias, examples):
    loss = Value(0)
    for given, wanted in examples:
        loss = loss.add(miss(neuron([weight], bias, [Value(given)]), wanted))
    return loss.mul(Value(1 / len(examples)))


# One step for each value in the list, at this rate.
def step(values, rate):
    for value in values:
        value.data -= rate * value.grad


# So many rounds of training on the examples. It gives back the loss of every round.
def train(weight, bias, examples, rounds, rate):
    losses = []
    for turn in range(rounds):
        loss = loss_of(weight, bias, examples)
        losses.append(loss.data)
        backward(loss)
        step([weight, bias], rate)
    return losses


# Eight flats: each a size in hundreds of square metres, and a price in hundreds of thousands.
flats = [(0.30, 1.18), (0.45, 1.60), (0.50, 1.72), (0.62, 2.15),
         (0.75, 2.50), (0.80, 2.62), (0.95, 3.10), (1.10, 3.55)]

weight = Value(0)
bias = Value(0)
losses = train(weight, bias, flats, 1000, 0.3)

for size, price in flats:
    print('@dot flats/flats', size, price)
for i in range(2, 13):
    print('@dot flats/the-line', i / 10, weight.data * (i / 10) + bias.data)
for turn, loss in enumerate(losses):
    if turn % 20 == 0:
        print('@line loss/loss', turn, loss)
print(f'price = {weight.data:.3f} · size + {bias.data:.3f}')
```

## In square metres
Here are the same flats as people say them: sizes in square metres, prices in thousands. The same 1000 rounds at a rate of 0.3 now fail. Run it and see how.

A smaller rate keeps the weight from flying off. But then the bias, which is far less steep, needs many thousands of rounds. Machine learning had a way out: make the numbers small before learning, and turn the line back afterwards. The line you learn then says `price / 100 = w * (size / 100) + b`. Multiply both sides by 100: what becomes of `w`, and what of `b`?

> **Then.** Write `fitted(flats)`: it trains on sizes and prices in hundreds, and gives back `w` and `b` of the line in square metres and thousands.

```python start metres.py
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        below = self.data < 0
        return Value(0 if below else self.data, [self], 'bend', [0 if below else 1])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def miss(got, wanted):
    difference = got.add(Value(-wanted))
    return difference.mul(difference)


def step(values, rate):
    for value in values:
        value.data -= rate * value.grad


# The mean of the misses of a neuron with one weight.
def loss_of(weight, bias, examples):
    loss = Value(0)
    for given, wanted in examples:
        loss = loss.add(miss(neuron([weight], bias, [Value(given)]), wanted))
    return loss.mul(Value(1 / len(examples)))


def train(weight, bias, examples, rounds, rate):
    losses = []
    for turn in range(rounds):
        loss = loss_of(weight, bias, examples)
        losses.append(loss.data)
        backward(loss)
        step([weight, bias], rate)
    return losses


# The w and b of the line, in the units the flats are given in.
def fitted(flats):
    weight = Value(0)
    bias = Value(0)
    train(weight, bias, flats, 1000, 0.3)
    return weight.data, bias.data


# Each a size in square metres, and a price in thousands.
flats = [(30, 118), (45, 160), (50, 172), (62, 215), (75, 250), (80, 262), (95, 310), (110, 355)]
w, b = fitted(flats)
print(f'price = {w:.3f} · size + {b:.3f}')
```
```python tests
_flats = [(30, 118), (45, 160), (50, 172), (62, 215), (75, 250), (80, 262), (95, 310), (110, 355)]


def _two(line):
    return [round(one, 2) for one in line]


check('the line, in square metres and thousands', lambda: _two(fitted(flats)), [2.98, 26.77])
check('and for flats that each cost 50 more', lambda: _two(fitted([(size, price + 50) for size, price in flats])), [2.98, 76.77])
check('the flats are left as they were', lambda: flats, _flats)
```
```done
The weight stays as it is, since sizes and prices were made smaller alike, and the bias is 100 times larger. Networks are given their inputs on a small scale for the same reason: one rate has to suit every number.
```
```python answer
# The engine, as parts 1 and 2 made it.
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

    def bend(self):
        below = self.data < 0
        return Value(0 if below else self.data, [self], 'bend', [0 if below else 1])

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = set()

    def walk(value):
        if value in seen:
            return
        seen.add(value)
        for one in value.made_from:
            walk(one)
        listed.append(value)

    walk(last)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0
    last.grad = 1
    for value in reversed(listed):
        value.back()


def neuron(weights, bias, inputs):
    total = bias
    for weight, given in zip(weights, inputs):
        total = total.add(weight.mul(given))
    return total.bend()


def miss(got, wanted):
    difference = got.add(Value(-wanted))
    return difference.mul(difference)


def step(values, rate):
    for value in values:
        value.data -= rate * value.grad


# The mean of the misses of a neuron with one weight.
def loss_of(weight, bias, examples):
    loss = Value(0)
    for given, wanted in examples:
        loss = loss.add(miss(neuron([weight], bias, [Value(given)]), wanted))
    return loss.mul(Value(1 / len(examples)))


def train(weight, bias, examples, rounds, rate):
    losses = []
    for turn in range(rounds):
        loss = loss_of(weight, bias, examples)
        losses.append(loss.data)
        backward(loss)
        step([weight, bias], rate)
    return losses


def fitted(flats):
    small = [(size / 100, price / 100) for size, price in flats]
    weight = Value(0)
    bias = Value(0)
    train(weight, bias, small, 1000, 0.3)
    return weight.data, bias.data * 100


flats = [(30, 118), (45, 160), (50, 172), (62, 215), (75, 250), (80, 262), (95, 310), (110, 355)]
```
