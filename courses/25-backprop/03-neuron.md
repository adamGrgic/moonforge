workspace: backprop | Backpropagation from scratch
project: backprop3 | 3 · Train a neuron with it
joins: nn | Neural networks

# A neuron made of values
## Weights, a bias and a bend
A **neuron** is a small sum with numbers of its own. It takes some numbers in, its **inputs**. It multiplies each by a **weight**, adds the products up, adds one more number, its **bias**, and bends what comes out. With two inputs: `bend(w1 * x1 + w2 * x2 + b)`.

```diagram
across
title: One neuron with two inputs: each input times its weight, the bias added, and the sum bent
x1[Input x1]:::0 -- times w1 --> sum(Sum):::1
x2[Input x2]:::0 -- times w2 --> sum
b[Bias b]:::4 --> sum
sum --> out(bend):::2
```

A weight says how much its input counts. The bias moves the whole sum up or down. Learning will change these numbers, and nothing else.

Made of values, a neuron remembers how its answer came about. Call `backward` on the answer, and every weight has a grad: how many times as far the answer moves as that weight, for a small move.

**In practice.** Large networks are made of many such neurons. Their weights get grads the same way.

> **Try it.** Write the line in `neuron`, and see which weight the answer leans on most.

```js start neuron.js
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from, how many times as far this moves
    this.grad = 0;          // how many times as far the last value moves as this one
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    let data = this.data;
    let slope = 1;
    if (this.data < 0) {
      data = 0;
      slope = 0;
    }
    return new Value(data, [this], 'bend', [slope]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;   // each grad starts from 0, whatever was run before
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

// A neuron: each input times its weight, added up with the bias, and bent.
// weights and inputs are lists of values, one as long as the other, and bias is one value.
function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) {
    // write it: add weights[i] times inputs[i] to sum
  }
  return sum.bend();
}

const weights = [new Value(0.5), new Value(-1), new Value(2)];
const bias = new Value(0.25);
const inputs = [new Value(3), new Value(1), new Value(0.5)];
const out = neuron(weights, bias, inputs);
backward(out);

console.log('the neuron gives', out.data);
weights.forEach((weight, i) => {
  console.log('weight ' + (i + 1) + ' is ' + weight.data + ', and its grad ' + weight.grad);
});
console.log('the bias is ' + bias.data + ', and its grad ' + bias.grad);
console.log('@bars grad-of-each-weight ' + JSON.stringify(weights.map((weight) => weight.grad)));
```
```js tests
{
  // What the neuron gives, then the grad of each weight, then the grad of the bias.
  const made = (ws, b, xs) => {
    const ours = ws.map((one) => new Value(one));
    const shift = new Value(b);
    const gave = neuron(ours, shift, xs.map((one) => new Value(one)));
    backward(gave);
    return [gave.data, ...ours.map((one) => one.grad), shift.grad];
  };
  check('bend(0.5 * 3 + -1 * 1 + 2 * 0.5 + 0.25) is 1.75, and the grad of each weight is its input', () => {
    return made([0.5, -1, 2], 0.25, [3, 1, 0.5]);
  }, [1.75, 3, 1, 0.5, 1]);
  check('with one weight, bend(2 * 4 + 1) is 9', () => made([2], 1, [4]), [9, 4, 1]);
  check('a sum below 0 is bent to 0, and no grad comes back', () => made([1, 1], -5, [1, 2]), [0, 0, 0, 0]);
  check('the weights and the bias are left as they were', () => {
    const ours = [new Value(2)];
    const shift = new Value(1);
    neuron(ours, shift, [new Value(4)]);
    return [ours[0].data, shift.data];
  }, [2, 1]);
}
```
```done
Here the grad of each weight is its own input: a weight counts for as much as the number it multiplies. Had the sum come out below 0, the bend would have sent every grad back as 0.
```
```js answer
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from, how many times as far this moves
    this.grad = 0;          // how many times as far the last value moves as this one
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    let data = this.data;
    let slope = 1;
    if (this.data < 0) {
      data = 0;
      slope = 0;
    }
    return new Value(data, [this], 'bend', [slope]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;   // each grad starts from 0, whatever was run before
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

// A neuron: each input times its weight, added up with the bias, and bent.
// weights and inputs are lists of values, one as long as the other, and bias is one value.
function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) {
    sum = sum.add(weights[i].mul(inputs[i]));
  }
  return sum.bend();
}

const weights = [new Value(0.5), new Value(-1), new Value(2)];
const bias = new Value(0.25);
const inputs = [new Value(3), new Value(1), new Value(0.5)];
const out = neuron(weights, bias, inputs);
backward(out);

console.log('the neuron gives', out.data);
weights.forEach((weight, i) => {
  console.log('weight ' + (i + 1) + ' is ' + weight.data + ', and its grad ' + weight.grad);
});
console.log('the bias is ' + bias.data + ', and its grad ' + bias.grad);
console.log('@bars grad-of-each-weight ' + JSON.stringify(weights.map((weight) => weight.grad)));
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

> **Then.** Write `layer(neurons, inputs)`, which gives what each neuron of the list says. Which of the three is silent here, and why?

```js start layer.js
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;
    this.from = from;
    this.how = how;
    this.slopes = slopes;
    this.grad = 0;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    const below = this.data < 0;
    return new Value(below ? 0 : this.data, [this], 'bend', [below ? 0 : 1]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) sum = sum.add(weights[i].mul(inputs[i]));
  return sum.bend();
}

// A layer: what each neuron says, given the same inputs. Each neuron is { weights, bias }.
function layer(neurons, inputs) {
  return [];
}

const neurons = [
  { weights: [new Value(1), new Value(-1)], bias: new Value(0) },
  { weights: [new Value(0.5), new Value(0.5)], bias: new Value(-1) },
  { weights: [new Value(-2), new Value(1)], bias: new Value(2) },
];
const inputs = [new Value(2), new Value(1)];
console.log('the layer says', layer(neurons, inputs).map((one) => one.data));
```
```js tests
{
  const said = () => layer(neurons, inputs).map((one) => one.data);
  check('one number for each neuron', said, [1, 0.5, 0]);
  check('each is a value, with a record behind it', () => {
    return layer(neurons, inputs).every((one) => one instanceof Value && one.from.length === 1);
  });
  check('a neuron answers with its own weights alone', () => {
    const outs = layer(neurons, inputs);
    backward(outs[0]);
    return [neurons[0].weights[0].grad, neurons[1].weights[0].grad, neurons[2].weights[0].grad];
  }, [2, 0, 0]);
  check('a layer of one is the neuron', () => {
    const one = [{ weights: [new Value(2)], bias: new Value(1) }];
    return layer(one, [new Value(4)]).map((each) => each.data);
  }, [9]);
}
```
```done
The third neuron's sum is below 0, and it says nothing. A network is layers like this one, each taking what the last one said as its inputs.
```
```js answer
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;
    this.from = from;
    this.how = how;
    this.slopes = slopes;
    this.grad = 0;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    const below = this.data < 0;
    return new Value(below ? 0 : this.data, [this], 'bend', [below ? 0 : 1]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) sum = sum.add(weights[i].mul(inputs[i]));
  return sum.bend();
}

function layer(neurons, inputs) {
  return neurons.map(({ weights, bias }) => neuron(weights, bias, inputs));
}

const neurons = [
  { weights: [new Value(1), new Value(-1)], bias: new Value(0) },
  { weights: [new Value(0.5), new Value(0.5)], bias: new Value(-1) },
  { weights: [new Value(-2), new Value(1)], bias: new Value(2) },
];
const inputs = [new Value(2), new Value(1)];
```

## The grad of an input
Add up what the layer says, and go backward from the sum. Now the **inputs** have grads too: how far the sum moves as each input does.

An input is seen by every neuron of the layer, so each hands it something, and they add up. A silent neuron hands back nothing.

Why care about the grad of an input? In a network, the inputs of one layer are what the layer before it said. Their grads are what that layer is handed, to go on backward with.

> **Then.** Before you run it, work out the grads of the two inputs, and write them in `GUESS`.

```js start inputs.js on
const total = layer(neurons, inputs).reduce((sum, one) => sum.add(one));
backward(total);

const GUESS = [null, null];   // the grads of the two inputs: decide before you run it
console.log('the grads of the inputs:', inputs.map((one) => one.grad), '  you said', GUESS);
```
```js tests
{
  check('the grad of the first input', () => GUESS[0], 1.5);
  check('the grad of the second input', () => GUESS[1], -0.5);
}
```
```done
The first input was handed 1 and 0.5, and the second -1 and 0.5. The silent neuron's weights of -2 and 1 counted for nothing, for here a small move cannot wake it.
```
```js answer
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;
    this.from = from;
    this.how = how;
    this.slopes = slopes;
    this.grad = 0;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    const below = this.data < 0;
    return new Value(below ? 0 : this.data, [this], 'bend', [below ? 0 : 1]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) sum = sum.add(weights[i].mul(inputs[i]));
  return sum.bend();
}

function layer(neurons, inputs) {
  return neurons.map(({ weights, bias }) => neuron(weights, bias, inputs));
}

const neurons = [
  { weights: [new Value(1), new Value(-1)], bias: new Value(0) },
  { weights: [new Value(0.5), new Value(0.5)], bias: new Value(-1) },
  { weights: [new Value(-2), new Value(1)], bias: new Value(2) },
];
const inputs = [new Value(2), new Value(1)];
const total = layer(neurons, inputs).reduce((sum, one) => sum.add(one));
backward(total);

const GUESS = [1.5, -0.5];
```

# How wrong is it?
## One number for how wrong
To learn, a neuron needs one number that says how wrong it is: its **loss**. At 0 it is exactly right.

An **example** is an input and the answer wanted for it. For one example, take what the neuron gave, take away what was wanted, and multiply that difference by itself. So a miss is never below 0, and a big one counts for far more. For many examples, add the losses up.

| Miss | Loss |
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

**In practice.** Squaring the miss is the usual loss for predicting a number, such as a price. Models that choose among answers, such as the next word, use another loss, called cross-entropy, but are trained the same way.

> **Try it.** Write `miss`, and look along the picture for every grad of 0.

```js start loss.js
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from, how many times as far this moves
    this.grad = 0;          // how many times as far the last value moves as this one
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    let data = this.data;
    let slope = 1;
    if (this.data < 0) {
      data = 0;
      slope = 0;
    }
    return new Value(data, [this], 'bend', [slope]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;   // each grad starts from 0, whatever was run before
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) {
    sum = sum.add(weights[i].mul(inputs[i]));
  }
  return sum.bend();
}

// How wrong one answer is: the difference from what was wanted, times itself.
// got is a value, and wanted is a plain number.
function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));   // got take away wanted
  return new Value(0);   // write it: the difference times itself
}

// The loss of a neuron with one weight, over all the examples: its misses added up.
function lossOf(weight, bias, examples) {
  let loss = new Value(0);
  for (const [input, wanted] of examples) {
    loss = loss.add(miss(neuron([weight], bias, [new Value(input)]), wanted));
  }
  return loss;
}

// Each example is an input, and what is wanted for it: twice the input.
const examples = [[1, 2], [2, 4], [3, 6]];

// The loss for one weight after another, the grad the engine finds there, and the grad by trying.
const little = 0.0001;
for (let at = -1; at <= 3.5; at += 0.25) {
  const weight = new Value(at);
  const loss = lossOf(weight, new Value(0), examples);
  backward(loss);
  console.log('@line loss/loss', at, loss.data);
  console.log('@line grad/grad-of-the-weight', at, weight.grad);
  if (at % 1 === 0) {
    const moved = lossOf(new Value(at + little), new Value(0), examples).data;
    const tried = Number(((moved - loss.data) / little).toFixed(2));
    console.log('weight', at, ' loss', loss.data, ' grad', weight.grad, ' tried', tried);
  }
}
```
```js tests
{
  check('3 against a wanted 5 is a miss of 4', () => miss(new Value(3), 5).data, 4);
  check('5 against a wanted 3 is a miss of 4 too', () => miss(new Value(5), 3).data, 4);
  check('what was wanted is a miss of 0', () => miss(new Value(2.5), 2.5).data, 0);
  check('the grad of what it gave is twice the difference', () => {
    const got = new Value(3);
    backward(miss(got, 5));
    return got.grad;
  }, -4);
  check('with a weight of 1, the loss over 1, 2 and 3 is 14, and the grad of the weight -28', () => {
    const weight = new Value(1);
    const loss = lossOf(weight, new Value(0), [[1, 2], [2, 4], [3, 6]]);
    backward(loss);
    return [loss.data, weight.grad];
  }, [14, -28]);
  check('with a weight of -1 the loss is 56, and the grad of the weight 0', () => {
    const weight = new Value(-1);
    const loss = lossOf(weight, new Value(0), [[1, 2], [2, 4], [3, 6]]);
    backward(loss);
    return [loss.data, weight.grad];
  }, [56, 0]);
}
```
```done
At a weight of 2 the loss is 0, and so is the grad. Below 0 the grad is 0 as well, but the loss is 56: the bend has stopped every grad, and the neuron is wrong on all three examples. A grad of 0 can mean right, or stuck.
```
```js answer
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from, how many times as far this moves
    this.grad = 0;          // how many times as far the last value moves as this one
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    let data = this.data;
    let slope = 1;
    if (this.data < 0) {
      data = 0;
      slope = 0;
    }
    return new Value(data, [this], 'bend', [slope]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;   // each grad starts from 0, whatever was run before
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) {
    sum = sum.add(weights[i].mul(inputs[i]));
  }
  return sum.bend();
}

// How wrong one answer is: the difference from what was wanted, times itself.
// got is a value, and wanted is a plain number.
function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));   // got take away wanted
  return difference.mul(difference);
}

// The loss of a neuron with one weight, over all the examples: its misses added up.
function lossOf(weight, bias, examples) {
  let loss = new Value(0);
  for (const [input, wanted] of examples) {
    loss = loss.add(miss(neuron([weight], bias, [new Value(input)]), wanted));
  }
  return loss;
}

// Each example is an input, and what is wanted for it: twice the input.
const examples = [[1, 2], [2, 4], [3, 6]];

// The loss for one weight after another, the grad the engine finds there, and the grad by trying.
const little = 0.0001;
for (let at = -1; at <= 3.5; at += 0.25) {
  const weight = new Value(at);
  const loss = lossOf(weight, new Value(0), examples);
  backward(loss);
  console.log('@line loss/loss', at, loss.data);
  console.log('@line grad/grad-of-the-weight', at, weight.grad);
  if (at % 1 === 0) {
    const moved = lossOf(new Value(at + little), new Value(0), examples).data;
    const tried = Number(((moved - loss.data) / little).toFixed(2));
    console.log('weight', at, ' loss', loss.data, ' grad', weight.grad, ' tried', tried);
  }
}
```

## A neuron that is stuck
At a weight of -1 the neuron is wrong on every example, and the grad of its weight is 0: every sum is below 0, and the bend hands nothing back. Stepping cannot move it.

The weight is not the only number of the neuron. The bias moves every sum up or down. If even one sum came above 0, a grad would come back through it.

> **Then.** Leave the weight at -1, and choose a `BIAS` for which the grad of the weight says to make it larger.

```js start stuck.js
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;
    this.from = from;
    this.how = how;
    this.slopes = slopes;
    this.grad = 0;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    const below = this.data < 0;
    return new Value(below ? 0 : this.data, [this], 'bend', [below ? 0 : 1]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) sum = sum.add(weights[i].mul(inputs[i]));
  return sum.bend();
}

function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));
  return difference.mul(difference);
}

// The misses of a neuron with one weight, added up over the examples.
function lossOf(weight, bias, examples) {
  let loss = new Value(0);
  for (const [input, wanted] of examples) {
    loss = loss.add(miss(neuron([weight], bias, [new Value(input)]), wanted));
  }
  return loss;
}

const examples = [[1, 2], [2, 4], [3, 6]];
const BIAS = 0;

const weight = new Value(-1);
const loss = lossOf(weight, new Value(BIAS), examples);
backward(loss);
console.log('with a bias of', BIAS, ' the loss is', loss.data);
console.log('and the grad of the weight is', weight.grad);
```
```js tests
{
  check('the weight is still -1', () => weight.data, -1);
  check('the grad says: make the weight larger', () => weight.grad < 0);
}
```
```done
One sum above 0 is enough to pass a grad back. A neuron whose sums are below 0 for every example is called dead, and it never learns again by itself. Some networks start their biases a little above 0 for this reason.
```
```js answer
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;
    this.from = from;
    this.how = how;
    this.slopes = slopes;
    this.grad = 0;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    const below = this.data < 0;
    return new Value(below ? 0 : this.data, [this], 'bend', [below ? 0 : 1]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) sum = sum.add(weights[i].mul(inputs[i]));
  return sum.bend();
}

function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));
  return difference.mul(difference);
}

// The misses of a neuron with one weight, added up over the examples.
function lossOf(weight, bias, examples) {
  let loss = new Value(0);
  for (const [input, wanted] of examples) {
    loss = loss.add(miss(neuron([weight], bias, [new Value(input)]), wanted));
  }
  return loss;
}

const examples = [[1, 2], [2, 4], [3, 6]];
const BIAS = 3;

const weight = new Value(-1);
const loss = lossOf(weight, new Value(BIAS), examples);
backward(loss);
```

## Twice the examples
The loss here adds up the misses. So what happens to it, and to the grad of the weight, when every example is given twice?

Each example is its own sum of values, and the grads of all of them come back to the one weight, and add up.

> **Then.** Before you run it, write in `GUESS` the grad of a weight of 1, over the three examples each given twice.

```js start twice.js
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;
    this.from = from;
    this.how = how;
    this.slopes = slopes;
    this.grad = 0;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    const below = this.data < 0;
    return new Value(below ? 0 : this.data, [this], 'bend', [below ? 0 : 1]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) sum = sum.add(weights[i].mul(inputs[i]));
  return sum.bend();
}

function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));
  return difference.mul(difference);
}

// The misses of a neuron with one weight, added up over the examples.
function lossOf(weight, bias, examples) {
  let loss = new Value(0);
  for (const [input, wanted] of examples) {
    loss = loss.add(miss(neuron([weight], bias, [new Value(input)]), wanted));
  }
  return loss;
}

const examples = [[1, 2], [2, 4], [3, 6]];
const GUESS = null;   // the grad of a weight of 1 over the six: decide before you run it

for (const all of [examples, [...examples, ...examples]]) {
  const weight = new Value(1);
  const loss = lossOf(weight, new Value(0), all);
  backward(loss);
  console.log(all.length, 'examples: the loss is', loss.data, ' the grad', weight.grad);
}
console.log('you said', GUESS);
```
```js tests
{
  check('the grad over six', () => GUESS, -56);
}
```
```done
Twice the examples, twice the loss and twice the grad, though the neuron is no more wrong. A rate chosen for three examples would step twice as far over six. That is why the next labs take the mean.
```
```js answer
const GUESS = -56;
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

```js start step.js
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from, how many times as far this moves
    this.grad = 0;          // how many times as far the last value moves as this one
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    let data = this.data;
    let slope = 1;
    if (this.data < 0) {
      data = 0;
      slope = 0;
    }
    return new Value(data, [this], 'bend', [slope]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;   // each grad starts from 0, whatever was run before
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) {
    sum = sum.add(weights[i].mul(inputs[i]));
  }
  return sum.bend();
}

function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));
  return difference.mul(difference);
}

function lossOf(weight, bias, examples) {
  let loss = new Value(0);
  for (const [input, wanted] of examples) {
    loss = loss.add(miss(neuron([weight], bias, [new Value(input)]), wanted));
  }
  return loss;
}

// One step for each value in the list: against its grad, and as far as the rate says.
function step(values, rate) {
  for (const value of values) {
    // write it
  }
}

// Each example is an input, and what is wanted for it: twice the input. So the best weight is 2.
const examples = [[1, 2], [2, 4], [3, 6]];
const weight = new Value(0.5);
const bias = new Value(0);   // never stepped here: only the weight learns, and the bias stays at 0
const rate = 0.01;

// Each round makes the values of its sum anew, and backward starts every grad from 0:
// nothing is left over from the round before.
for (let round = 0; round <= 20; round += 1) {
  const loss = lossOf(weight, bias, examples);
  console.log('@line loss/loss', round, loss.data);
  if (round % 5 === 0) {
    console.log('round', round, ' weight', weight.data.toFixed(3), ' loss', loss.data.toFixed(4));
  }
  backward(loss);
  step([weight], rate);
}
```
```js tests
{
  const stepped = (data, grad, by) => {
    const one = new Value(data);
    one.grad = grad;
    step([one], by);
    return one;
  };
  check('at a rate of 0.1, a value of 1 with a grad of 2 goes to 0.8', () => stepped(1, 2, 0.1).data, 0.8);
  check('at a rate of 0.5 it goes to 0', () => stepped(1, 2, 0.5).data, 0);
  check('a grad below 0 moves it up: 1 with a grad of -3 goes to 2.5 at a rate of 0.5', () => {
    return stepped(1, -3, 0.5).data;
  }, 2.5);
  check('every value in the list takes its own step', () => {
    const all = [new Value(1), new Value(2), new Value(3)];
    [2, -3, 5].forEach((grad, at) => {
      all[at].grad = grad;
    });
    step(all, 0.1);
    return all.map((one) => one.data);
  }, [0.8, 2.3, 2.5]);
  check('two rounds on one example take a weight of 1 to 1.36, at a rate of 0.1', () => {
    const ours = new Value(1);
    for (let round = 0; round < 2; round += 1) {
      backward(lossOf(ours, new Value(0), [[1, 2]]));
      step([ours], 0.1);
    }
    return ours.data;
  }, 1.36);
  check('and two rounds at a rate of 0.25 take it to 1.75', () => {
    const ours = new Value(1);
    for (let round = 0; round < 2; round += 1) {
      backward(lossOf(ours, new Value(0), [[1, 2]]));
      step([ours], 0.25);
    }
    return ours.data;
  }, 1.75);
}
```
```done
That loop is called gradient descent: run, loss, backward, step. How large may the rate be? That is next.
```
```js answer
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from, how many times as far this moves
    this.grad = 0;          // how many times as far the last value moves as this one
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    let data = this.data;
    let slope = 1;
    if (this.data < 0) {
      data = 0;
      slope = 0;
    }
    return new Value(data, [this], 'bend', [slope]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;   // each grad starts from 0, whatever was run before
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) {
    sum = sum.add(weights[i].mul(inputs[i]));
  }
  return sum.bend();
}

function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));
  return difference.mul(difference);
}

function lossOf(weight, bias, examples) {
  let loss = new Value(0);
  for (const [input, wanted] of examples) {
    loss = loss.add(miss(neuron([weight], bias, [new Value(input)]), wanted));
  }
  return loss;
}

// One step for each value in the list: against its grad, and as far as the rate says.
function step(values, rate) {
  for (const value of values) {
    value.data -= rate * value.grad;
  }
}

// Each example is an input, and what is wanted for it: twice the input. So the best weight is 2.
const examples = [[1, 2], [2, 4], [3, 6]];
const weight = new Value(0.5);
const bias = new Value(0);   // never stepped here: only the weight learns, and the bias stays at 0
const rate = 0.01;

// Each round makes the values of its sum anew, and backward starts every grad from 0:
// nothing is left over from the round before.
for (let round = 0; round <= 20; round += 1) {
  const loss = lossOf(weight, bias, examples);
  console.log('@line loss/loss', round, loss.data);
  if (round % 5 === 0) {
    console.log('round', round, ' weight', weight.data.toFixed(3), ' loss', loss.data.toFixed(4));
  }
  backward(loss);
  step([weight], rate);
}
```

## Four rates
Here are four rates for the same neuron, each from a weight of 0.5 for 20 rounds. The best weight is 2.

Each line will do one of four things. It **creeps**: it goes the right way, and is still far off at the end. It **settles**: it is at 2 within a few rounds. It **swings**: it jumps from one side of 2 to the other. Or it is **stuck**: it stops somewhere, and never moves again.

> **Then.** Before you run it, write in `FATES` what you think each rate does. Then look at the four lines.

```js start rates.js
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;
    this.from = from;
    this.how = how;
    this.slopes = slopes;
    this.grad = 0;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    const below = this.data < 0;
    return new Value(below ? 0 : this.data, [this], 'bend', [below ? 0 : 1]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) sum = sum.add(weights[i].mul(inputs[i]));
  return sum.bend();
}

function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));
  return difference.mul(difference);
}

// The misses of a neuron with one weight, added up over the examples.
function lossOf(weight, bias, examples) {
  let loss = new Value(0);
  for (const [input, wanted] of examples) {
    loss = loss.add(miss(neuron([weight], bias, [new Value(input)]), wanted));
  }
  return loss;
}

function step(values, rate) {
  for (const value of values) value.data -= rate * value.grad;
}

// Decide before you run it: 'creeps', 'settles', 'swings' or 'stuck'.
const FATES = { 0.002: null, 0.03: null, 0.07: null, 0.08: null };

const examples = [[1, 2], [2, 4], [3, 6]];
for (const rate of [0.002, 0.03, 0.07, 0.08]) {
  const weight = new Value(0.5);
  for (let round = 0; round <= 20; round += 1) {
    console.log('@line weight/rate-' + rate, round, weight.data);
    backward(lossOf(weight, new Value(0), examples));
    step([weight], rate);
  }
}
```
```js tests
{
  check('a rate of 0.002', () => FATES[0.002], 'creeps');
  check('a rate of 0.03', () => FATES[0.03], 'settles');
  check('a rate of 0.07', () => FATES[0.07], 'swings');
  check('a rate of 0.08', () => FATES[0.08], 'stuck');
}
```
```done
At 0.08 the first step jumps to 3.86, and the next one far below 0. There every sum is below 0, the bend hands back nothing, and it is stuck for good. Too large a rate does not only swing: with a bend, it can kill.
```
```js answer
const FATES = { 0.002: 'creeps', 0.03: 'settles', 0.07: 'swings', 0.08: 'stuck' };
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

```js start line.js
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from, how many times as far this moves
    this.grad = 0;          // how many times as far the last value moves as this one
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    let data = this.data;
    let slope = 1;
    if (this.data < 0) {
      data = 0;
      slope = 0;
    }
    return new Value(data, [this], 'bend', [slope]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;   // each grad starts from 0, whatever was run before
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) {
    sum = sum.add(weights[i].mul(inputs[i]));
  }
  return sum.bend();
}

function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));
  return difference.mul(difference);
}

function step(values, rate) {
  for (const value of values) {
    value.data -= rate * value.grad;
  }
}

// The loss over all the points: the mean of the misses, which is their sum divided by how many.
function lossOf(weight, bias, points) {
  let loss = new Value(0);
  for (const [x, y] of points) {
    loss = loss.add(miss(neuron([weight], bias, [new Value(x)]), y));
  }
  return loss.mul(new Value(1 / points.length));
}

// Train the neuron on the points, for so many rounds. It gives back the loss of every round.
// Each round, lossOf makes its values anew, and backward starts every grad from 0.
function train(weight, bias, points, rounds, rate) {
  const losses = [];
  for (let round = 0; round < rounds; round += 1) {
    const loss = lossOf(weight, bias, points);
    losses.push(loss.data);
    // write it
  }
  return losses;
}

// The training points and the picture. You can skip ahead to the result.

// Numbers by chance that are the same on every run: each is made from the one before.
let seed = 7;
function chance() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;   // from 0 to 1
}

// Points near a line with a bend in it: flat up to -0.5, and from there 1.5 up for each 1 along.
const points = [];
for (let x = -2; x <= 2; x += 0.25) {
  points.push([x, Math.max(0, 1.5 * x + 0.75) + 0.3 * (chance() - 0.5)]);
}

const weight = new Value(0.2);
const bias = new Value(0.2);

// The neuron's line as it is now, drawn as a row of dots.
function draw(name) {
  for (let i = 0; i <= 40; i += 1) {
    const x = -2 + i / 10;
    console.log('@dot fit/' + name, x.toFixed(1), neuron([weight], bias, [new Value(x)]).data);
  }
}

for (const [x, y] of points) console.log('@dot fit/points', x, y);
draw('before');
const losses = train(weight, bias, points, 200, 0.1);
draw('after');
losses.forEach((loss, round) => console.log('@line loss/loss', round, loss));

console.log('loss in the first round', losses[0].toFixed(4));
console.log('loss in the last round ', losses[losses.length - 1].toFixed(4));
console.log('weight', weight.data.toFixed(2), ' bias', bias.data.toFixed(2));
console.log('the points were made with a weight of 1.5 and a bias of 0.75');
```
```js tests
{
  // The weight and the bias after training, and then the loss of each round.
  const trained = (w, b, on, rounds, rate) => {
    const ours = new Value(w);
    const shift = new Value(b);
    const all = train(ours, shift, on, rounds, rate);
    return [ours.data, shift.data, ...all];
  };
  check('one round on the points (1, 3) and (2, 5), from 1 and 1 at a rate of 0.1: 1.5 and 1.3', () => {
    return trained(1, 1, [[1, 3], [2, 5]], 1, 0.1);
  }, [1.5, 1.3, 2.5]);
  check('the same round at a rate of 0.05 goes half as far: 1.25 and 1.15', () => {
    return trained(1, 1, [[1, 3], [2, 5]], 1, 0.05);
  }, [1.25, 1.15, 2.5]);
  check('and at a rate of 0.2 twice as far: 2 and 1.6', () => {
    return trained(1, 1, [[1, 3], [2, 5]], 1, 0.2);
  }, [2, 1.6, 2.5]);
  check('a second round at 0.1 takes them to 1.66 and 1.39, and the loss from 2.5 to 0.265', () => {
    return trained(1, 1, [[1, 3], [2, 5]], 2, 0.1);
  }, [1.66, 1.39, 2.5, 0.265]);
  check('three rounds on the one point (1, 2), from 1 and 0: the loss goes 1, 0.36, 0.1296', () => {
    return trained(1, 0, [[1, 2]], 3, 0.1);
  }, [1.392, 0.392, 1, 0.36, 0.1296]);
  check('no rounds change nothing', () => trained(1, 1, [[1, 3]], 0, 0.1), [1, 1]);
}
```
```done
It found a line close to the one the points were made with, and nobody told it where the bend was. Next, points that one bend cannot follow.
```
```js answer
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from, how many times as far this moves
    this.grad = 0;          // how many times as far the last value moves as this one
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    let data = this.data;
    let slope = 1;
    if (this.data < 0) {
      data = 0;
      slope = 0;
    }
    return new Value(data, [this], 'bend', [slope]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;   // each grad starts from 0, whatever was run before
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) {
    sum = sum.add(weights[i].mul(inputs[i]));
  }
  return sum.bend();
}

function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));
  return difference.mul(difference);
}

function step(values, rate) {
  for (const value of values) {
    value.data -= rate * value.grad;
  }
}

// The loss over all the points: the mean of the misses, which is their sum divided by how many.
function lossOf(weight, bias, points) {
  let loss = new Value(0);
  for (const [x, y] of points) {
    loss = loss.add(miss(neuron([weight], bias, [new Value(x)]), y));
  }
  return loss.mul(new Value(1 / points.length));
}

// Train the neuron on the points, for so many rounds. It gives back the loss of every round.
// Each round, lossOf makes its values anew, and backward starts every grad from 0.
function train(weight, bias, points, rounds, rate) {
  const losses = [];
  for (let round = 0; round < rounds; round += 1) {
    const loss = lossOf(weight, bias, points);
    losses.push(loss.data);
    backward(loss);
    step([weight, bias], rate);
  }
  return losses;
}

// The training points and the picture. You can skip ahead to the result.

// Numbers by chance that are the same on every run: each is made from the one before.
let seed = 7;
function chance() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;   // from 0 to 1
}

// Points near a line with a bend in it: flat up to -0.5, and from there 1.5 up for each 1 along.
const points = [];
for (let x = -2; x <= 2; x += 0.25) {
  points.push([x, Math.max(0, 1.5 * x + 0.75) + 0.3 * (chance() - 0.5)]);
}

const weight = new Value(0.2);
const bias = new Value(0.2);

// The neuron's line as it is now, drawn as a row of dots.
function draw(name) {
  for (let i = 0; i <= 40; i += 1) {
    const x = -2 + i / 10;
    console.log('@dot fit/' + name, x.toFixed(1), neuron([weight], bias, [new Value(x)]).data);
  }
}

for (const [x, y] of points) console.log('@dot fit/points', x, y);
draw('before');
const losses = train(weight, bias, points, 200, 0.1);
draw('after');
losses.forEach((loss, round) => console.log('@line loss/loss', round, loss));

console.log('loss in the first round', losses[0].toFixed(4));
console.log('loss in the last round ', losses[losses.length - 1].toFixed(4));
console.log('weight', weight.data.toFixed(2), ' bias', bias.data.toFixed(2));
console.log('the points were made with a weight of 1.5 and a bias of 0.75');
```

## A shape one bend cannot make
Now the points lie on a V: they go down to 0, and up again. One neuron has one bend, and can follow only one arm of it.

Which will it choose? The left arm, the right arm, or something else? Its weight and bias start at 0.2 each, and it trains as before.

> **Then.** Before you run it, write in `ENDS` what you think the neuron's line ends as: `'the left arm'`, `'the right arm'` or `'a flat line'`.

```js start vee.js
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;
    this.from = from;
    this.how = how;
    this.slopes = slopes;
    this.grad = 0;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    const below = this.data < 0;
    return new Value(below ? 0 : this.data, [this], 'bend', [below ? 0 : 1]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) sum = sum.add(weights[i].mul(inputs[i]));
  return sum.bend();
}

function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));
  return difference.mul(difference);
}

function step(values, rate) {
  for (const value of values) value.data -= rate * value.grad;
}

// The mean of the misses of a neuron with one weight.
function lossOf(weight, bias, examples) {
  let loss = new Value(0);
  for (const [input, wanted] of examples) {
    loss = loss.add(miss(neuron([weight], bias, [new Value(input)]), wanted));
  }
  return loss.mul(new Value(1 / examples.length));
}

function train(weight, bias, examples, rounds, rate) {
  const losses = [];
  for (let round = 0; round < rounds; round += 1) {
    const loss = lossOf(weight, bias, examples);
    losses.push(loss.data);
    backward(loss);
    step([weight, bias], rate);
  }
  return losses;
}

const ENDS = null;   // decide before you run it

const points = [];
for (let x = -2; x <= 2; x += 0.25) points.push([x, Math.abs(x)]);
const weight = new Value(0.2);
const bias = new Value(0.2);
train(weight, bias, points, 2000, 0.1);
for (const [x, y] of points) {
  console.log('@dot vee/points', x, y);
  console.log('@dot vee/neuron', x, neuron([weight], bias, [new Value(x)]).data);
}
console.log('weight', weight.data.toFixed(3), ' bias', bias.data.toFixed(3));
```
```js tests
{
  check('what it ends as', () => ENDS, 'a flat line');
}
```
```done
Neither arm: the weight went to 0, and the bias to 1.06, the mean of the points. An arm would leave the other half far off, and a flat line through the middle misses less. One bend cannot make a V.
```
```js answer
const ENDS = 'a flat line';
```

## Two neurons
Two neurons can. One bends upward to the right, the other upward to the left, and their two answers are added up. Together they have four numbers to learn: two weights and two biases.

![Two bends added make a V](figures/bp3-vee.svg)

The engine does not care that there are two. It goes backward from the one loss, and every number of both neurons gets its grad.

> **Then.** Write `model(numbers, x)`, the two neurons added, and `lossOf`, the mean of their misses. Then train all four numbers on the V.

```js start two.js
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;
    this.from = from;
    this.how = how;
    this.slopes = slopes;
    this.grad = 0;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    const below = this.data < 0;
    return new Value(below ? 0 : this.data, [this], 'bend', [below ? 0 : 1]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) sum = sum.add(weights[i].mul(inputs[i]));
  return sum.bend();
}

function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));
  return difference.mul(difference);
}

function step(values, rate) {
  for (const value of values) value.data -= rate * value.grad;
}

// Two neurons, each of one weight and a bias, added up.
// numbers holds the first neuron's weight and bias, then the second one's. x is a value.
function model(numbers, x) {
  return new Value(0);
}

// The mean of the misses of the model over the points.
function lossOf(numbers, points) {
  return new Value(0);
}

const points = [];
for (let x = -2; x <= 2; x += 0.25) points.push([x, Math.abs(x)]);
const numbers = [new Value(0.5), new Value(0.1), new Value(-0.3), new Value(0.1)];
for (let round = 0; round <= 400; round += 1) {
  const loss = lossOf(numbers, points);
  if (round % 10 === 0) console.log('@line loss', round, loss.data);
  backward(loss);
  step(numbers, 0.1);
}
for (const [x, y] of points) {
  console.log('@dot vee/points', x, y);
  console.log('@dot vee/two-neurons', x, model(numbers, new Value(x)).data);
}
```
```js tests
{
  const at = (all, x) => model(all.map((one) => new Value(one)), new Value(x)).data;
  check('two neurons added', () => [at([1, 0, -1, 0], 2), at([1, 0, -1, 0], -3)], [2, 3]);
  check('a silent neuron adds nothing', () => at([1, -5, 2, 1], 1), 3);
  check('the mean of the misses', () => {
    return lossOf([1, 0, 0, 0].map((one) => new Value(one)), [[1, 1], [-1, 1]]).data;
  }, 0.5);
  check('it learned the V', () => lossOf(numbers, points).data < 0.0001);
  check('with a weight of about 1 to the right and -1 to the left', () => {
    return [numbers[0].data, numbers[2].data].map((one) => Math.round(one));
  }, [1, -1]);
}
```
```done
Two bends make a V, and many bends make any shape. That is the whole idea of a network: many neurons, one loss, and an engine to hand every number its grad.
```
```js answer
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;
    this.from = from;
    this.how = how;
    this.slopes = slopes;
    this.grad = 0;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    const below = this.data < 0;
    return new Value(below ? 0 : this.data, [this], 'bend', [below ? 0 : 1]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) sum = sum.add(weights[i].mul(inputs[i]));
  return sum.bend();
}

function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));
  return difference.mul(difference);
}

function step(values, rate) {
  for (const value of values) value.data -= rate * value.grad;
}

function model(numbers, x) {
  const [w1, b1, w2, b2] = numbers;
  return neuron([w1], b1, [x]).add(neuron([w2], b2, [x]));
}

function lossOf(numbers, points) {
  let loss = new Value(0);
  for (const [x, y] of points) loss = loss.add(miss(model(numbers, new Value(x)), y));
  return loss.mul(new Value(1 / points.length));
}

const points = [];
for (let x = -2; x <= 2; x += 0.25) points.push([x, Math.abs(x)]);
const numbers = [new Value(0.5), new Value(0.1), new Value(-0.3), new Value(0.1)];
for (let round = 0; round <= 400; round += 1) {
  const loss = lossOf(numbers, points);
  backward(loss);
  step(numbers, 0.1);
}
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

The engine is given. The rest does nothing yet, and no comment says how: `neuron`, `miss`, `lossOf`, `step` and `train`. All of it is in the four labs before this one.

`lossOf` gives the mean of the misses, as in the last lab. `train` gives back the loss of every round.

It runs 1000 rounds at a rate of 0.3, from a weight and a bias of 0, as Machine learning did. That found `price = 2.976 · size + 0.268`.

**In practice.** Real networks are trained by this same loop. They only have far more weights.

> **Try it.** Write the five, and see which line the engine finds.

```js start flats.js
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from, how many times as far this moves
    this.grad = 0;          // how many times as far the last value moves as this one
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    let data = this.data;
    let slope = 1;
    if (this.data < 0) {
      data = 0;
      slope = 0;
    }
    return new Value(data, [this], 'bend', [slope]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;   // each grad starts from 0, whatever was run before
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

// What a neuron gives. weights and inputs are lists of values, and bias is one value.
function neuron(weights, bias, inputs) {
  return new Value(0);
}

// How wrong one answer is. got is a value, and wanted is a plain number.
function miss(got, wanted) {
  return new Value(0);
}

// The mean of the misses of a neuron with one weight. Each example is an input and what is wanted.
function lossOf(weight, bias, examples) {
  return new Value(0);
}

// One step for each value in the list, at this rate.
function step(values, rate) {
}

// So many rounds of training on the examples. It gives back the loss of every round.
function train(weight, bias, examples, rounds, rate) {
  return [];
}

// Eight flats: each a size in hundreds of square metres, and a price in hundreds of thousands.
const flats = [[0.30, 1.18], [0.45, 1.60], [0.50, 1.72], [0.62, 2.15]];
flats.push([0.75, 2.50], [0.80, 2.62], [0.95, 3.10], [1.10, 3.55]);

const weight = new Value(0);
const bias = new Value(0);
const losses = train(weight, bias, flats, 1000, 0.3);

for (const [size, price] of flats) console.log('@dot flats/flats', size, price);
for (let i = 2; i <= 12; i += 1) {
  console.log('@dot flats/the-line', i / 10, weight.data * (i / 10) + bias.data);
}
losses.forEach((loss, round) => {
  if (round % 20 === 0) console.log('@line loss/loss', round, loss);
});
console.log('price = ' + weight.data.toFixed(3) + ' · size + ' + bias.data.toFixed(3));
```
```js tests
{
  check('neuron: bend(0.5 * 3 + -1 * 1 + 2 * 0.5 + 0.25) is 1.75, and the grad of each weight is its input', () => {
    const ours = [new Value(0.5), new Value(-1), new Value(2)];
    const shift = new Value(0.25);
    const gave = neuron(ours, shift, [new Value(3), new Value(1), new Value(0.5)]);
    backward(gave);
    return [gave.data, ...ours.map((one) => one.grad), shift.grad];
  }, [1.75, 3, 1, 0.5, 1]);
  check('neuron: a sum below 0 is bent to 0', () => {
    return neuron([new Value(1), new Value(1)], new Value(-5), [new Value(1), new Value(2)]).data;
  }, 0);
  check('miss: 3 against a wanted 5 is 4, and the grad of what it gave is -4', () => {
    const got = new Value(3);
    const missed = miss(got, 5);
    backward(missed);
    return [missed.data, got.grad];
  }, [4, -4]);
  check('lossOf: on (1, 3) and (2, 5), from 1 and 1, the mean is 2.5, and the grads are -5 and -3', () => {
    const [ours, shift] = [new Value(1), new Value(1)];
    const loss = lossOf(ours, shift, [[1, 3], [2, 5]]);
    backward(loss);
    return [loss.data, ours.grad, shift.grad];
  }, [2.5, -5, -3]);
  check('step: every value takes its own step, at the rate it is given', () => {
    const all = [new Value(1), new Value(2), new Value(3)];
    [2, -3, 5].forEach((grad, at) => {
      all[at].grad = grad;
    });
    step(all, 0.1);
    return all.map((one) => one.data);
  }, [0.8, 2.3, 2.5]);
  // The weight and the bias after training, and then the loss of each round.
  const trained = (w, b, on, rounds, rate) => {
    const ours = new Value(w);
    const shift = new Value(b);
    const all = train(ours, shift, on, rounds, rate);
    return [ours.data, shift.data, ...all];
  };
  check('train: one round on (1, 3) and (2, 5), from 1 and 1 at a rate of 0.1, gives 1.5 and 1.3', () => {
    return trained(1, 1, [[1, 3], [2, 5]], 1, 0.1);
  }, [1.5, 1.3, 2.5]);
  check('train: the same round at a rate of 0.2 gives 2 and 1.6', () => {
    return trained(1, 1, [[1, 3], [2, 5]], 1, 0.2);
  }, [2, 1.6, 2.5]);
  check('train: a second round at 0.1 gives 1.66 and 1.39, and the loss goes from 2.5 to 0.265', () => {
    return trained(1, 1, [[1, 3], [2, 5]], 2, 0.1);
  }, [1.66, 1.39, 2.5, 0.265]);
  check('on the eight flats it finds price = 2.976 · size + 0.268', () => {
    const eight = [[0.30, 1.18], [0.45, 1.60], [0.50, 1.72], [0.62, 2.15]];
    eight.push([0.75, 2.50], [0.80, 2.62], [0.95, 3.10], [1.10, 3.55]);
    const [ours, shift] = [new Value(0), new Value(0)];
    train(ours, shift, eight, 1000, 0.3);
    return [ours.data.toFixed(3), shift.data.toFixed(3)];
  }, ['2.976', '0.268']);
}
```
```done
The same line as on paper, and nobody worked out a slope: the engine did. It began at a weight and a bias of 0, right on the corner of the bend, and moved only because this engine takes a slope of 1 there: with a slope of 0 it would have stayed at 0. You wrote the neuron, its loss and its training with nothing to copy from. A network of a billion weights is trained by this same loop.
```
```js answer
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from, how many times as far this moves
    this.grad = 0;          // how many times as far the last value moves as this one
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    let data = this.data;
    let slope = 1;
    if (this.data < 0) {
      data = 0;
      slope = 0;
    }
    return new Value(data, [this], 'bend', [slope]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;   // each grad starts from 0, whatever was run before
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

// What a neuron gives. weights and inputs are lists of values, and bias is one value.
function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) {
    sum = sum.add(weights[i].mul(inputs[i]));
  }
  return sum.bend();
}

// How wrong one answer is. got is a value, and wanted is a plain number.
function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));
  return difference.mul(difference);
}

// The mean of the misses of a neuron with one weight. Each example is an input and what is wanted.
function lossOf(weight, bias, examples) {
  let loss = new Value(0);
  for (const [input, wanted] of examples) {
    loss = loss.add(miss(neuron([weight], bias, [new Value(input)]), wanted));
  }
  return loss.mul(new Value(1 / examples.length));
}

// One step for each value in the list, at this rate.
function step(values, rate) {
  for (const value of values) {
    value.data -= rate * value.grad;
  }
}

// So many rounds of training on the examples. It gives back the loss of every round.
function train(weight, bias, examples, rounds, rate) {
  const losses = [];
  for (let round = 0; round < rounds; round += 1) {
    const loss = lossOf(weight, bias, examples);
    losses.push(loss.data);
    backward(loss);
    step([weight, bias], rate);
  }
  return losses;
}

// Eight flats: each a size in hundreds of square metres, and a price in hundreds of thousands.
const flats = [[0.30, 1.18], [0.45, 1.60], [0.50, 1.72], [0.62, 2.15]];
flats.push([0.75, 2.50], [0.80, 2.62], [0.95, 3.10], [1.10, 3.55]);

const weight = new Value(0);
const bias = new Value(0);
const losses = train(weight, bias, flats, 1000, 0.3);

for (const [size, price] of flats) console.log('@dot flats/flats', size, price);
for (let i = 2; i <= 12; i += 1) {
  console.log('@dot flats/the-line', i / 10, weight.data * (i / 10) + bias.data);
}
losses.forEach((loss, round) => {
  if (round % 20 === 0) console.log('@line loss/loss', round, loss);
});
console.log('price = ' + weight.data.toFixed(3) + ' · size + ' + bias.data.toFixed(3));
```

## In square metres
Here are the same flats as people say them: sizes in square metres, prices in thousands. The same 1000 rounds at a rate of 0.3 now fail. Run it and see how.

A smaller rate keeps the weight from flying off. But then the bias, which is far less steep, needs many thousands of rounds. Machine learning had a way out: make the numbers small before learning, and turn the line back afterwards.

> **Then.** Write `fitted(flats)`: it trains on sizes and prices in hundreds, and gives back `w` and `b` of the line in square metres and thousands.

```js start metres.js
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;
    this.from = from;
    this.how = how;
    this.slopes = slopes;
    this.grad = 0;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    const below = this.data < 0;
    return new Value(below ? 0 : this.data, [this], 'bend', [below ? 0 : 1]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) sum = sum.add(weights[i].mul(inputs[i]));
  return sum.bend();
}

function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));
  return difference.mul(difference);
}

function step(values, rate) {
  for (const value of values) value.data -= rate * value.grad;
}

// The mean of the misses of a neuron with one weight.
function lossOf(weight, bias, examples) {
  let loss = new Value(0);
  for (const [input, wanted] of examples) {
    loss = loss.add(miss(neuron([weight], bias, [new Value(input)]), wanted));
  }
  return loss.mul(new Value(1 / examples.length));
}

function train(weight, bias, examples, rounds, rate) {
  const losses = [];
  for (let round = 0; round < rounds; round += 1) {
    const loss = lossOf(weight, bias, examples);
    losses.push(loss.data);
    backward(loss);
    step([weight, bias], rate);
  }
  return losses;
}

// The w and b of the line, in the units the flats are given in.
function fitted(flats) {
  const weight = new Value(0);
  const bias = new Value(0);
  train(weight, bias, flats, 1000, 0.3);
  return [weight.data, bias.data];
}

// Each a size in square metres, and a price in thousands.
const flats = [[30, 118], [45, 160], [50, 172], [62, 215]];
flats.push([75, 250], [80, 262], [95, 310], [110, 355]);
const [w, b] = fitted(flats);
console.log('price = ' + w.toFixed(3) + ' · size + ' + b.toFixed(3));
```
```js tests
{
  const two = (one) => one.map((each) => Number(each.toFixed(2)));
  check('the line, in square metres and thousands', () => two(fitted(flats)), [2.98, 26.77]);
  check('and for flats that each cost 50 more', () => {
    return two(fitted(flats.map(([size, price]) => [size, price + 50])));
  }, [2.98, 76.77]);
  check('the flats are left as they were', () => flats[0], [30, 118]);
}
```
```done
The weight stays as it is, since sizes and prices were made smaller alike, and the bias is 100 times larger. Networks are given their inputs on a small scale for the same reason: one rate has to suit every number.
```
```js answer
// The engine, as parts 1 and 2 made it.
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;
    this.from = from;
    this.how = how;
    this.slopes = slopes;
    this.grad = 0;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  bend() {
    const below = this.data < 0;
    return new Value(below ? 0 : this.data, [this], 'bend', [below ? 0 : 1]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    for (const one of value.from) walk(one);
    list.push(value);
  }
  walk(last);
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

function neuron(weights, bias, inputs) {
  let sum = bias;
  for (let i = 0; i < weights.length; i += 1) sum = sum.add(weights[i].mul(inputs[i]));
  return sum.bend();
}

function miss(got, wanted) {
  const difference = got.add(new Value(-wanted));
  return difference.mul(difference);
}

function step(values, rate) {
  for (const value of values) value.data -= rate * value.grad;
}

// The mean of the misses of a neuron with one weight.
function lossOf(weight, bias, examples) {
  let loss = new Value(0);
  for (const [input, wanted] of examples) {
    loss = loss.add(miss(neuron([weight], bias, [new Value(input)]), wanted));
  }
  return loss.mul(new Value(1 / examples.length));
}

function train(weight, bias, examples, rounds, rate) {
  const losses = [];
  for (let round = 0; round < rounds; round += 1) {
    const loss = lossOf(weight, bias, examples);
    losses.push(loss.data);
    backward(loss);
    step([weight, bias], rate);
  }
  return losses;
}

function fitted(flats) {
  const small = flats.map(([size, price]) => [size / 100, price / 100]);
  const weight = new Value(0);
  const bias = new Value(0);
  train(weight, bias, small, 1000, 0.3);
  return [weight.data, bias.data * 100];
}

const flats = [[30, 118], [45, 160], [50, 172], [62, 215]];
flats.push([75, 250], [80, 262], [95, 310], [110, 355]);
```
