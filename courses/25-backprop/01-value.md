workspace: backprop | Backpropagation from scratch
project: backprop1 | 1 · A value that remembers
joins: nn | Neural networks

# A number and where it came from
## A value keeps its past
In Machine learning you fitted a line to eight flats, `price = 2.976 · size + 0.268`. For that you worked out on paper how the error changes with each of its two numbers. A model with a million numbers needs a million of those.

This course builds an **engine**: a program that does them for any formula. It ends by fitting that same line.

To work backwards from an answer, the engine keeps where every number came from. So each number is wrapped in a **value**: the number, the values it was made from, and what made it. `a.add(b)` gives a new value that holds `a` and `b`.

```diagram
across
title: What the engine keeps of 2 * -3 + 10: each value, and the values it was made from
a[a: 2]:::0 --> m(-6, made by *):::1
b[b: -3]:::0 --> m
m --> d(4, made by +):::2
c[c: 10]:::0 --> d
```

The program is JavaScript, and its comments say how to read it.

**In practice.** Libraries for deep learning keep the same kind of record, often called a computation graph. Each result knows the operation that made it and what went in, so the library can work backwards from the loss by itself.

> **Try it.** Write `mul` as `add` is written, so that the table shows 4 made from -6 and 10.

```js start remembers.js
// How to read this JavaScript:
//   class Value { ... }     says what every value holds and can do
//   constructor(...)        runs when `new Value(2)` makes one
//   this                    the value itself: this.data is its own number
//   from = []               where nothing is given for from, it is an empty list
//   (each) => each.data     a small function: it is given each, and gives back each.data
//   const a = ...           a name for a thing, which stays that thing

// A value: a number that remembers where it came from.
class Value {
  constructor(data, from = [], how = '') {
    this.data = data;   // the number itself
    this.from = from;   // the values it was made from
    this.how = how;     // what made it: '+' or '*'
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+');
  }

  mul(other) {
    return new Value(0);   // write it, as add is written
  }
}

// Every value that led to the last one, the last one first.
function all(last, found = []) {
  if (!found.includes(last)) {
    found.push(last);
    for (const one of last.from) all(one, found);
  }
  return found;
}

// One row for each value: its number, what made it, and the numbers it was made from.
function table(last) {
  console.log('value'.padEnd(8) + 'made by'.padEnd(10) + 'from');
  for (const one of all(last)) {
    const from = one.from.map((each) => each.data).join(' and ');
    console.log(String(one.data).padEnd(8) + (one.how || 'given').padEnd(10) + from);
  }
}

const a = new Value(2);
const b = new Value(-3);
const c = new Value(10);
const d = a.mul(b).add(c);   // 2 * -3 + 10
table(d);
```
```js tests
{
  check('2 * -3 is -6', () => new Value(2).mul(new Value(-3)).data, -6);
  check('4 * 5 is 20, and -2 * 0.5 is -1', () => {
    return [new Value(4).mul(new Value(5)).data, new Value(-2).mul(new Value(0.5)).data];
  }, [20, -1]);
  check('it keeps the two values it was made from, in their order', () => {
    const x = new Value(4);
    const y = new Value(5);
    const z = x.mul(y);
    return z.from.length === 2 && z.from[0] === x && z.from[1] === y;
  });
  check('it says that * made it', () => new Value(4).mul(new Value(5)).how, '*');
  check('2 * -3 + 10 is 4, made from -6 and 10', () => {
    const z = new Value(2).mul(new Value(-3)).add(new Value(10));
    return [z.data, z.from[0].data, z.from[1].data];
  }, [4, -6, 10]);
  check('add is as it was', () => {
    const z = new Value(1).add(new Value(2));
    return [z.data, z.how];
  }, [3, '+']);
}
```
```done
Each row was read off the values themselves. A sum that can be followed back like this is called a graph.
```
```js answer
// A value: a number that remembers where it came from.
class Value {
  constructor(data, from = [], how = '') {
    this.data = data;   // the number itself
    this.from = from;   // the values it was made from
    this.how = how;     // what made it: '+' or '*'
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+');
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*');
  }
}

// Every value that led to the last one, the last one first.
function all(last, found = []) {
  if (!found.includes(last)) {
    found.push(last);
    for (const one of last.from) all(one, found);
  }
  return found;
}

// One row for each value: its number, what made it, and the numbers it was made from.
function table(last) {
  console.log('value'.padEnd(8) + 'made by'.padEnd(10) + 'from');
  for (const one of all(last)) {
    const from = one.from.map((each) => each.data).join(' and ');
    console.log(String(one.data).padEnd(8) + (one.how || 'given').padEnd(10) + from);
  }
}

const a = new Value(2);
const b = new Value(-3);
const c = new Value(10);
const d = a.mul(b).add(c);   // 2 * -3 + 10
table(d);
```

## Known by which, not by what
`all` lists a value once, however often it is used. It asks `found.includes(one)`, and that asks whether it is **the same value**. Two values that hold the same number are still two.

So two sums can print the same numbers and keep different records. In `shared`, the one value `a` is used three times. In `copies`, three values each hold 2.

> **Then.** Before you run it, write how many rows each table will have. Then write `uses(last, one)`: how many times `one` is taken in, anywhere in the sum that ends in `last`.

```js start shared.js
class Value {
  constructor(data, from = [], how = '') {
    this.data = data;
    this.from = from;
    this.how = how;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+');
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*');
  }
}

function all(last, found = []) {
  if (!found.includes(last)) {
    found.push(last);
    for (const one of last.from) all(one, found);
  }
  return found;
}

function table(last) {
  for (const one of all(last)) {
    const from = one.from.map((each) => each.data).join(' and ');
    console.log(String(one.data).padEnd(8) + (one.how || 'given').padEnd(10) + from);
  }
}

const a = new Value(2);
const shared = a.mul(a).add(a);                                     // 2 * 2 + 2
const copies = new Value(2).mul(new Value(2)).add(new Value(2));   // 2 * 2 + 2

const ROWS_SHARED = 0;   // how many rows the table of shared has: decide before you run it
const ROWS_COPIES = 0;   // and the table of copies

// How many times one is taken in, anywhere in the sum that ends in last.
function uses(last, one) {
  return 0;
}

console.log('shared');
table(shared);
console.log('copies');
table(copies);
console.log('a is taken in', uses(shared, a), 'times');
```
```js tests
{
  check('the rows of shared', () => ROWS_SHARED, 3);
  check('the rows of copies', () => ROWS_COPIES, 5);
  check('a is taken in three times in a * a + a', () => uses(shared, a), 3);
  check('in copies, each 2 is taken in once', () => uses(copies, copies.from[1]), 1);
  check('a value that is not in the sum is taken in 0 times', () => uses(shared, new Value(2)), 0);
  check('in (x + x) * (x + x), with the one sum used twice, x is taken in twice', () => {
    const x = new Value(1);
    const twice = x.add(x);
    return [uses(twice.mul(twice), x), uses(twice.mul(twice), twice)];
  }, [2, 2]);
}
```
```done
Same numbers, different records. When the way back comes, a value taken in three times will be handed something three times, and part 2 says what to do with that.
```
```js answer
class Value {
  constructor(data, from = [], how = '') {
    this.data = data;
    this.from = from;
    this.how = how;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+');
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*');
  }
}

function all(last, found = []) {
  if (!found.includes(last)) {
    found.push(last);
    for (const one of last.from) all(one, found);
  }
  return found;
}

function table(last) {
  for (const one of all(last)) {
    const from = one.from.map((each) => each.data).join(' and ');
    console.log(String(one.data).padEnd(8) + (one.how || 'given').padEnd(10) + from);
  }
}

const a = new Value(2);
const shared = a.mul(a).add(a);
const copies = new Value(2).mul(new Value(2)).add(new Value(2));

const ROWS_SHARED = 3;
const ROWS_COPIES = 5;

function uses(last, one) {
  let count = 0;
  for (const each of all(last)) count += each.from.filter((from) => from === one).length;
  return count;
}
```

# Add and multiply
## How far it moves
Move `a` a little, and the result moves too. Its **slope** says how many times as far: the move of the result, divided by the small move of `a`. Another name for it is the **derivative**.

![A slope: how far the result moves, over how far a moved](figures/bp1-slope.svg)

- `a + b`: move `a` and the sum moves just as far. For `b` too: both slopes are 1.
- `a * b`: move `a` and the result moves `b` times as far. So the slope for `a` is `b`, and the slope for `b` is `a`.

A value now keeps its `slopes` as well, one for each value it was made from, in the same order.

A slope can also be found by trying: move a number a little, and measure. The program does both.

**In practice.** Comparing a slope with one found by trying is called a gradient check. Library authors use it to test the slopes they wrote for a new operation: trying is too slow for training, but simple enough to trust.

> **Try it.** Give `mul` its two slopes, so that kept and tried agree.

```js start slopes.js
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from, how many times as far this moves
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    const slopes = [0, 0];   // write them: the slope for this value, and the slope for other
    return new Value(this.data * other.data, [this, other], '*', slopes);
  }
}

// A slope found by trying: move one number a little, and divide how far the result moved by that.
const little = 0.0001;
function tried(step, x, y) {
  const at = step(new Value(x), new Value(y)).data;
  const movedX = step(new Value(x + little), new Value(y)).data;
  const movedY = step(new Value(x), new Value(y + little)).data;
  return [(movedX - at) / little, (movedY - at) / little].map((one) => Number(one.toFixed(3)));
}

const a = new Value(2);
const b = new Value(-3);
const sum = a.add(b);
const product = a.mul(b);
const triedSum = tried((x, y) => x.add(y), a.data, b.data);
const triedProduct = tried((x, y) => x.mul(y), a.data, b.data);
console.log('a + b   kept', sum.slopes.join(' and '), '  tried', triedSum.join(' and '));
console.log('a * b   kept', product.slopes.join(' and '), '  tried', triedProduct.join(' and '));

// The result as a moves and b stays at -3: two straight lines. How steep each is, is its slope.
for (let x = -2; x <= 2; x += 0.5) {
  console.log('@line as-a-moves/a+b', x, new Value(x).add(b).data);
  console.log('@line as-a-moves/a*b', x, new Value(x).mul(b).data);
}
```
```js tests
{
  check('the slopes of 4 * 5 are 5 and 4', () => new Value(4).mul(new Value(5)).slopes, [5, 4]);
  check('the slopes of -2 * 0.5 are 0.5 and -2', () => new Value(-2).mul(new Value(0.5)).slopes, [0.5, -2]);
  check('4 * 5 is still 20, made from the two', () => {
    const x = new Value(4);
    const y = new Value(5);
    const z = x.mul(y);
    return [z.data, z.from[0] === x, z.from[1] === y];
  }, [20, true, true]);
  check('the slopes of a sum are 1 and 1', () => new Value(4).add(new Value(5)).slopes, [1, 1]);
}
```
```done
Each step knows its own slopes and nothing else. That is all the engine will ever ask of a step.
```
```js answer
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from, how many times as far this moves
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    const slopes = [other.data, this.data];
    return new Value(this.data * other.data, [this, other], '*', slopes);
  }
}

// A slope found by trying: move one number a little, and divide how far the result moved by that.
const little = 0.0001;
function tried(step, x, y) {
  const at = step(new Value(x), new Value(y)).data;
  const movedX = step(new Value(x + little), new Value(y)).data;
  const movedY = step(new Value(x), new Value(y + little)).data;
  return [(movedX - at) / little, (movedY - at) / little].map((one) => Number(one.toFixed(3)));
}

const a = new Value(2);
const b = new Value(-3);
const sum = a.add(b);
const product = a.mul(b);
const triedSum = tried((x, y) => x.add(y), a.data, b.data);
const triedProduct = tried((x, y) => x.mul(y), a.data, b.data);
console.log('a + b   kept', sum.slopes.join(' and '), '  tried', triedSum.join(' and '));
console.log('a * b   kept', product.slopes.join(' and '), '  tried', triedProduct.join(' and '));

// The result as a moves and b stays at -3: two straight lines. How steep each is, is its slope.
for (let x = -2; x <= 2; x += 0.5) {
  console.log('@line as-a-moves/a+b', x, new Value(x).add(b).data);
  console.log('@line as-a-moves/a*b', x, new Value(x).mul(b).data);
}
```

## A step of your own
Every new step brings its own two slopes, and nothing else changes. Here are two more: `a - b`, and `a / b`.

Work their slopes out on paper first. Move `a` a little, and how far does the result move? Then move `b`. For `a / b`, the slope for `b` is the hard one: try it with numbers, such as 6 / 3 and 6 / 3.1, before you write it down.

The program prints what you kept beside what trying finds, for both.

> **Then.** Write `sub` and `div`, each with its two slopes, so that kept and tried agree.

```js start divide.js
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;
    this.from = from;
    this.how = how;
    this.slopes = slopes;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  sub(other) {
    return new Value(0, [this, other], '-', [0, 0]);
  }

  div(other) {
    return new Value(0, [this, other], '/', [0, 0]);
  }
}

const little = 0.0001;
function tried(step, x, y) {
  const at = step(new Value(x), new Value(y)).data;
  const movedX = step(new Value(x + little), new Value(y)).data;
  const movedY = step(new Value(x), new Value(y + little)).data;
  return [(movedX - at) / little, (movedY - at) / little].map((one) => Number(one.toFixed(3)));
}

for (const [x, y] of [[6, 3], [2, -4]]) {
  const kept = [new Value(x).sub(new Value(y)), new Value(x).div(new Value(y))];
  console.log(x + ' - ' + y + ' is', kept[0].data, '  kept', kept[0].slopes.join(' and '),
    '  tried', tried((p, q) => p.sub(q), x, y).join(' and '));
  console.log(x + ' / ' + y + ' is', kept[1].data, '  kept', kept[1].slopes.join(' and '),
    '  tried', tried((p, q) => p.div(q), x, y).join(' and '));
}
```
```js tests
{
  check('6 - 2 is 4', () => new Value(6).sub(new Value(2)).data, 4);
  check('the slopes of 6 - 2', () => new Value(6).sub(new Value(2)).slopes, [1, -1]);
  check('6 / 3 is 2', () => new Value(6).div(new Value(3)).data, 2);
  check('the slopes of 6 / 3', () => new Value(6).div(new Value(3)).slopes, [1 / 3, -2 / 3]);
  check('the slopes of 2 / -4', () => new Value(2).div(new Value(-4)).slopes, [-0.25, -0.125]);
  check('both keep the two values they were made from', () => {
    const [x, y] = [new Value(6), new Value(3)];
    return [x.sub(y), x.div(y)].every((one) => one.from[0] === x && one.from[1] === y);
  });
}
```
```done
The slope of `a / b` for `b` is minus `a` over `b` times `b`: a larger `b` makes the result smaller, and it matters less the larger `b` already is. Trying found it before you had to be sure.
```
```js answer
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;
    this.from = from;
    this.how = how;
    this.slopes = slopes;
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  sub(other) {
    return new Value(this.data - other.data, [this, other], '-', [1, -1]);
  }

  div(other) {
    const slopes = [1 / other.data, -this.data / (other.data * other.data)];
    return new Value(this.data / other.data, [this, other], '/', slopes);
  }
}

const little = 0.0001;
function tried(step, x, y) {
  const at = step(new Value(x), new Value(y)).data;
  const movedX = step(new Value(x + little), new Value(y)).data;
  const movedY = step(new Value(x), new Value(y + little)).data;
  return [(movedX - at) / little, (movedY - at) / little].map((one) => Number(one.toFixed(3)));
}
```

# The way back
## A grad for every value
In `d = a * b + c`, how does `d` move when `a` moves a little? `a` is two steps away, and no value kept that slope.

So go back one step at a time. Each value gets a **grad**, short for gradient: how many times as far the last value moves as this one, for a small move.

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

Why times? If one value moves the next 3 times as far, and that moves the last 2 times as far, the first moves the last 6 times as far: the **chain rule**.

**In practice.** Working the chain rule backwards from the result is called reverse-mode differentiation. It is how neural networks are trained: one pass backwards gives the grad of every weight, however many there are, for a small multiple of the cost of running the network once.

> **Try it.** Write the line in `back`, and compare each grad with what trying finds.

```js start back.js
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

  // Hand this value's grad back to each value it was made from.
  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      // write it: the grad of this.from[i] is this.grad times this.slopes[i]
    }
  }
}

const a = new Value(2);
const b = new Value(-3);
const c = new Value(10);
const product = a.mul(b);
const d = product.add(c);

d.grad = 1;       // the last value moves as far as itself
d.back();         // d hands back to the product and to c
product.back();   // the product hands back to a and to b

// The same by trying: move one number a little, work d out again, and see how far it moved.
const little = 0.0001;
const again = (x, y, z) => x * y + z;
const moved = (to) => Number(((to - d.data) / little).toFixed(3));
const tried = {
  a: moved(again(a.data + little, b.data, c.data)),
  b: moved(again(a.data, b.data + little, c.data)),
  c: moved(again(a.data, b.data, c.data + little)),
};

console.log('value'.padEnd(10) + 'number'.padEnd(9) + 'grad'.padEnd(7) + 'tried');
for (const [name, one] of Object.entries({ a, b, c, product, d })) {
  const found = name in tried ? String(tried[name]) : '';
  console.log(name.padEnd(10) + String(one.data).padEnd(9) + String(one.grad).padEnd(7) + found);
}
```
```js tests
{
  const play = (x, y, z) => {
    const [p, q, r] = [new Value(x), new Value(y), new Value(z)];
    const pq = p.mul(q);
    const out = pq.add(r);
    out.grad = 1;
    out.back();
    pq.back();
    return [p.grad, q.grad, r.grad, pq.grad];
  };
  check('in 2 * -3 + 10, the grads of a, b, c and the product', () => play(2, -3, 10), [-3, 2, 1, 1]);
  check('in 4 * 5 + 1, the grads of a, b, c and the product', () => play(4, 5, 1), [5, 4, 1, 1]);
  check('a grad of 2 is handed back as 2 times each slope', () => {
    const [p, q] = [new Value(3), new Value(7)];
    const pq = p.mul(q);
    pq.grad = 2;
    pq.back();
    return [p.grad, q.grad];
  }, [14, 6]);
  check('a value made from nothing hands nothing back, and keeps its grad', () => {
    const p = new Value(3);
    p.grad = 5;
    p.back();
    return p.grad;
  }, 5);
}
```
```done
Two steps back, and every number knows how it moves the result. No value looked at the whole sum: each knew only its own slopes.
```
```js answer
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

  // Hand this value's grad back to each value it was made from.
  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad = this.grad * this.slopes[i];
    }
  }
}

const a = new Value(2);
const b = new Value(-3);
const c = new Value(10);
const product = a.mul(b);
const d = product.add(c);

d.grad = 1;       // the last value moves as far as itself
d.back();         // d hands back to the product and to c
product.back();   // the product hands back to a and to b

// The same by trying: move one number a little, work d out again, and see how far it moved.
const little = 0.0001;
const again = (x, y, z) => x * y + z;
const moved = (to) => Number(((to - d.data) / little).toFixed(3));
const tried = {
  a: moved(again(a.data + little, b.data, c.data)),
  b: moved(again(a.data, b.data + little, c.data)),
  c: moved(again(a.data, b.data, c.data + little)),
};

console.log('value'.padEnd(10) + 'number'.padEnd(9) + 'grad'.padEnd(7) + 'tried');
for (const [name, one] of Object.entries({ a, b, c, product, d })) {
  const found = name in tried ? String(tried[name]) : '';
  console.log(name.padEnd(10) + String(one.data).padEnd(9) + String(one.grad).padEnd(7) + found);
}
```

## On paper first
Before the engine does it, do it yourself once. Here the sum is `(a * b) * c`, with `a` at 3, `b` at -2 and `c` at 4. Call the first product `ab`.

Start at the end with a grad of 1. Hand it back one step: what do `ab` and `c` get? Then hand back from `ab` to `a` and `b`, each its grad times its slope.

> **Then.** Write the four grads you worked out in `PAPER`, before you run it. The program then works them out with `back`, to hold yours to.

```js start paper.js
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

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad = this.grad * this.slopes[i];
    }
  }
}

// Worked out by hand, before it is run.
const PAPER = { a: null, b: null, c: null, ab: null };

const a = new Value(3);
const b = new Value(-2);
const c = new Value(4);
const ab = a.mul(b);
const out = ab.mul(c);
out.grad = 1;
out.back();
ab.back();
console.log('engine:', { a: a.grad, b: b.grad, c: c.grad, ab: ab.grad });
console.log('paper: ', PAPER);
```
```js tests
{
  check('the grad of a', () => PAPER.a, -8);
  check('the grad of b', () => PAPER.b, 12);
  check('the grad of c', () => PAPER.c, -6);
  check('the grad of ab', () => PAPER.ab, 4);
}
```
```done
`a` was handed 4 times -2, which is -8: everything that came after it, multiplied together. Of a product of many numbers, the grad of each is the product of all the others.
```
```js answer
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

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad = this.grad * this.slopes[i];
    }
  }
}

const PAPER = { a: -8, b: 12, c: -6, ab: 4 };
```

## What a grad is good for
A grad says how far the result moves for a **small** move of one number. So the grads guess the result after a move, with no need to work the sum out again: the result as it was, and for each number its grad times its move.

![Close by, the grads' guess lies on the sum worked out again; far off it misses](figures/bp1-guess.svg)

That guess is only good close by. In `a * b + c`, move all three by 0.01, and it is nearly right. Move them by 1, and it is not.

> **Then.** Write `guess(moves)`, which takes a move for `a`, `b` and `c` and gives the result the grads foresee. Compare it with the sum worked out again.

```js start guess.js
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

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad = this.grad * this.slopes[i];
    }
  }
}

const a = new Value(2);
const b = new Value(-3);
const c = new Value(10);
const product = a.mul(b);
const d = product.add(c);
d.grad = 1;
d.back();
product.back();

// The result the grads foresee, when a, b and c move by moves[0], moves[1] and moves[2].
function guess(moves) {
  return d.data;
}

const again = ([x, y, z]) => (a.data + x) * (b.data + y) + (c.data + z);
for (const moves of [[0.01, 0.01, 0.01], [0.1, 0, 0], [1, 1, 1]]) {
  console.log('moved by', moves.join(', '), '  guessed', guess(moves), '  again', again(moves));
}
```
```js tests
{
  check('a small move of a alone', () => guess([0.1, 0, 0]), 3.7);
  check('a small move of all three', () => Math.abs(guess([0.01, 0.01, 0.01]) - 4.0001) < 0.001);
  check('a large move: the grads still foresee 4, though 5 comes out', () => guess([1, 1, 1]), 4);
  check('a move of c alone is foreseen exactly', () => guess([0, 0, -3]), 1);
}
```
```done
Close by the guess is nearly exact, and far off it is wrong. This is why learning takes many small steps, each measured afresh: a grad is only true near where it was found.
```
```js answer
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

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad = this.grad * this.slopes[i];
    }
  }
}

const a = new Value(2);
const b = new Value(-3);
const c = new Value(10);
const product = a.mul(b);
const d = product.add(c);
d.grad = 1;
d.back();
product.back();

function guess(moves) {
  return d.data + a.grad * moves[0] + b.grad * moves[1] + c.grad * moves[2];
}
```

# A longer sum by yourself
## Nothing filled in
This time nothing is filled in. `add`, `mul` and `back` do nothing yet, and no comment says what goes in them. Everything they need is in the three labs before this one.

The sum is one step longer: `(a * b + c) * f`. So `back` is called three times by hand, the last value first.

Before you run it, look at `a`. On its way to the end lie two slopes: first `b`, which is -3, and then `f`, which is -2. What will the grad of `a` be? Decide, then run.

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

```js start longer.js
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it: '+' or '*'
    this.slopes = slopes;   // for each value in from, how many times as far this moves
    this.grad = 0;          // how many times as far the last value moves as this one
  }

  add(other) {
    return new Value(0);
  }

  mul(other) {
    return new Value(0);
  }

  back() {
  }
}

const a = new Value(2);
const b = new Value(-3);
const c = new Value(10);
const f = new Value(-2);
const product = a.mul(b);
const d = product.add(c);
const e = d.mul(f);   // (2 * -3 + 10) * -2

e.grad = 1;       // the last value moves as far as itself
e.back();         // e hands back to d and to f
d.back();         // d hands back to the product and to c
product.back();   // the product hands back to a and to b

// The same by trying: move one number a little, work the sum out again, and see how far it moved.
const little = 0.0001;
const again = (x, y, z, w) => (x * y + z) * w;
const whole = again(a.data, b.data, c.data, f.data);
const moved = (to) => Number(((to - whole) / little).toFixed(3));
const tried = {
  a: moved(again(a.data + little, b.data, c.data, f.data)),
  b: moved(again(a.data, b.data + little, c.data, f.data)),
  c: moved(again(a.data, b.data, c.data + little, f.data)),
  f: moved(again(a.data, b.data, c.data, f.data + little)),
};

console.log('value'.padEnd(10) + 'number'.padEnd(9) + 'grad'.padEnd(7) + 'tried');
for (const [name, one] of Object.entries({ a, b, c, f, product, d, e })) {
  const found = name in tried ? String(tried[name]) : '';
  console.log(name.padEnd(10) + String(one.data).padEnd(9) + String(one.grad).padEnd(7) + found);
}
```
```js tests
{
  const made = (step, x, y) => {
    const [p, q] = [new Value(x), new Value(y)];
    const out = step(p, q);
    return [out.data, out.how, out.from.length === 2 && out.from[0] === p && out.from[1] === q, out.slopes];
  };
  check('4 + 5 is 9, made by + from the two, with slopes 1 and 1', () => {
    return made((p, q) => p.add(q), 4, 5);
  }, [9, '+', true, [1, 1]]);
  check('-2 + 0.5 is -1.5', () => made((p, q) => p.add(q), -2, 0.5)[0], -1.5);
  check('4 * 5 is 20, made by * from the two, with slopes 5 and 4', () => {
    return made((p, q) => p.mul(q), 4, 5);
  }, [20, '*', true, [5, 4]]);
  check('-2 * 0.5 is -1, with slopes 0.5 and -2', () => {
    const [data, , , slopes] = made((p, q) => p.mul(q), -2, 0.5);
    return [data, slopes];
  }, [-1, [0.5, -2]]);
  check('a grad of 2 is handed back as 2 times each slope', () => {
    const [p, q] = [new Value(3), new Value(7)];
    const pq = p.mul(q);
    pq.grad = 2;
    pq.back();
    return [p.grad, q.grad];
  }, [14, 6]);
  const play = (x, y, z, w) => {
    const [p, q, r, s] = [new Value(x), new Value(y), new Value(z), new Value(w)];
    const pq = p.mul(q);
    const sum = pq.add(r);
    const out = sum.mul(s);
    out.grad = 1;
    out.back();
    sum.back();
    pq.back();
    return [out.data, p.grad, q.grad, r.grad, s.grad];
  };
  check('(2 * -3 + 10) * -2 is -8, and the grads of a, b, c and f are 6, -4, -2 and 4', () => {
    return play(2, -3, 10, -2);
  }, [-8, 6, -4, -2, 4]);
  check('(1 * 4 + -1) * 3 is 9, and the grads of a, b, c and f are 12, 3, 3 and 3', () => {
    return play(1, 4, -1, 3);
  }, [9, 12, 3, 3, 3]);
}
```
```done
The grad of a is -3 times -2, which is 6: two slopes on the way, multiplied. You wrote a value that remembers, its slopes and the way back, with nothing to copy from.
```
```js answer
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it: '+' or '*'
    this.slopes = slopes;   // for each value in from, how many times as far this moves
    this.grad = 0;          // how many times as far the last value moves as this one
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad = this.grad * this.slopes[i];
    }
  }
}

const a = new Value(2);
const b = new Value(-3);
const c = new Value(10);
const f = new Value(-2);
const product = a.mul(b);
const d = product.add(c);
const e = d.mul(f);   // (2 * -3 + 10) * -2

e.grad = 1;       // the last value moves as far as itself
e.back();         // e hands back to d and to f
d.back();         // d hands back to the product and to c
product.back();   // the product hands back to a and to b

// The same by trying: move one number a little, work the sum out again, and see how far it moved.
const little = 0.0001;
const again = (x, y, z, w) => (x * y + z) * w;
const whole = again(a.data, b.data, c.data, f.data);
const moved = (to) => Number(((to - whole) / little).toFixed(3));
const tried = {
  a: moved(again(a.data + little, b.data, c.data, f.data)),
  b: moved(again(a.data, b.data + little, c.data, f.data)),
  c: moved(again(a.data, b.data, c.data + little, f.data)),
  f: moved(again(a.data, b.data, c.data, f.data + little)),
};

console.log('value'.padEnd(10) + 'number'.padEnd(9) + 'grad'.padEnd(7) + 'tried');
for (const [name, one] of Object.entries({ a, b, c, f, product, d, e })) {
  const found = name in tried ? String(tried[name]) : '';
  console.log(name.padEnd(10) + String(one.data).padEnd(9) + String(one.grad).padEnd(7) + found);
}
```

## Somebody else's engine
Here is the same sum on an engine somebody else wrote. It runs, and it prints a grad for everything. Some of them are wrong.

Do not read the code first. Read the table: which rows disagree with trying, and which agree? What do the wrong ones have in common? Only then look for the line that does it.

> **Then.** Find the one line that is wrong, and mend it, so that every grad agrees with trying.

```js start theirs.js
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

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad = this.grad * this.slopes[0];
    }
  }
}

const a = new Value(2);
const b = new Value(-3);
const c = new Value(10);
const f = new Value(-2);
const product = a.mul(b);
const d = product.add(c);
const e = d.mul(f);
e.grad = 1;
e.back();
d.back();
product.back();

const little = 0.0001;
const again = (x, y, z, w) => (x * y + z) * w;
const whole = again(a.data, b.data, c.data, f.data);
const moved = (to) => Number(((to - whole) / little).toFixed(3));
const tried = {
  a: moved(again(a.data + little, b.data, c.data, f.data)),
  b: moved(again(a.data, b.data + little, c.data, f.data)),
  c: moved(again(a.data, b.data, c.data + little, f.data)),
  f: moved(again(a.data, b.data, c.data, f.data + little)),
};
console.log('value'.padEnd(10) + 'grad'.padEnd(7) + 'tried');
for (const [name, one] of Object.entries({ a, b, c, f })) {
  console.log(name.padEnd(10) + String(one.grad).padEnd(7) + tried[name]);
}
```
```js tests
{
  check('the grads of a, b, c and f', () => [a.grad, b.grad, c.grad, f.grad], [6, -4, -2, 4]);
  check('a grad of 2 on 3 * 7 is handed back as 14 and 6', () => {
    const [x, y] = [new Value(3), new Value(7)];
    const z = x.mul(y);
    z.grad = 2;
    z.back();
    return [x.grad, y.grad];
  }, [14, 6]);
  check('a sum hands back its grad to both', () => {
    const [x, y] = [new Value(3), new Value(7)];
    const z = x.add(y);
    z.grad = 5;
    z.back();
    return [x.grad, y.grad];
  }, [5, 5]);
}
```
```done
`b` and `f` were wrong, and both are the second number of a product: each was handed the slope that belongs to the first. In an add the two slopes are alike, so there the fault hid. A table held against trying finds such a fault in a minute, and reading the code can take an hour.
```
```js answer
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

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad = this.grad * this.slopes[i];
    }
  }
}

const a = new Value(2);
const b = new Value(-3);
const c = new Value(10);
const f = new Value(-2);
const product = a.mul(b);
const d = product.add(c);
const e = d.mul(f);
e.grad = 1;
e.back();
d.back();
product.back();
```
