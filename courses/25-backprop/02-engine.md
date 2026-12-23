workspace: backprop | Backpropagation from scratch
project: backprop2 | 2 · The engine
joins: nn | Neural networks

# The order matters
Last time `back` was called by hand, the last value first. Call it the other way round and the numbers get nothing: a value would hand back a grad it has not been given yet.

So the rule is: **a value hands back only after every value made from it has.**

The engine must find such an order by itself. It walks from the last value. At each value it first walks the values that one was made from, and only then puts it on a list. So everything a value was made from is on the list before it. `backward` sets every grad on the list to 0, so that a second run starts afresh, and then reads the list from its end.

`seen` keeps a value from being listed twice.

**In practice.** Such an order is called a topological sort, and a walk like this one is a standard way to find it. Build tools and spreadsheets use the same idea to decide what must be worked out before what.

> **Try it.** Finish `walk`, so that `backward` fills every grad.

```js start order.js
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

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad = this.grad * this.slopes[i];
    }
  }
}

// Every value that led to the last one, each after the values it was made from.
function order(last) {
  const list = [];
  const seen = new Set();
  function walk(value) {
    if (seen.has(value)) return;
    seen.add(value);
    // write it: walk each value in value.from, and then put value on the list
  }
  walk(last);
  return list;
}

// Every grad of a sum: each from 0, then the last value first, and back from there.
function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;   // each grad starts from 0, whatever was run before
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

const a = new Value(2);
const b = new Value(-3);
const c = new Value(10);
const f = new Value(5);
const product = a.mul(b);
const d = product.add(c);
const e = d.mul(f);   // (2 * -3 + 10) * 5
backward(e);

const names = new Map([[a, 'a'], [b, 'b'], [c, 'c'], [f, 'f']]);
names.set(product, 'product').set(d, 'd').set(e, 'e');
console.log('the order:', order(e).map((one) => names.get(one)).join(', '));
for (const [one, name] of names) {
  console.log(name.padEnd(10) + String(one.data).padEnd(6) + 'grad ' + one.grad);
}
```
```js tests
{
  const made = () => {
    const [p, q, r, s] = [new Value(2), new Value(-3), new Value(10), new Value(5)];
    const pq = p.mul(q);
    const sum = pq.add(r);
    const out = sum.mul(s);
    return { p, q, r, s, pq, sum, out };
  };
  check('every value of (2 * -3 + 10) * 5 is on the list, once', () => {
    const all = made();
    const list = order(all.out);
    return list.length === 7 && Object.values(all).every((one) => list.includes(one));
  });
  check('each value comes after the values it was made from', () => {
    const list = order(made().out);
    const before = (one, at) => one.from.every((each) => list.includes(each) && list.indexOf(each) < at);
    return list.length > 0 && list.every(before);
  });
  check('the last value is last on the list', () => {
    const all = made();
    return order(all.out).at(-1) === all.out;
  });
  check('a value used in two places is listed once', () => {
    const p = new Value(3);
    return order(p.add(p).mul(p)).length;
  }, 3);
  check('backward fills the grads of a, b, c and f', () => {
    const all = made();
    backward(all.out);
    return [all.p.grad, all.q.grad, all.r.grad, all.s.grad];
  }, [-15, 10, 5, 4]);
}
```
```done
The engine found its own way back through this sum. Handing every grad back in this order is called backpropagation. A value used twice still goes wrong, and that is next.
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

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad = this.grad * this.slopes[i];
    }
  }
}

// Every value that led to the last one, each after the values it was made from.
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

// Every grad of a sum: each from 0, then the last value first, and back from there.
function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;   // each grad starts from 0, whatever was run before
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

const a = new Value(2);
const b = new Value(-3);
const c = new Value(10);
const f = new Value(5);
const product = a.mul(b);
const d = product.add(c);
const e = d.mul(f);   // (2 * -3 + 10) * 5
backward(e);

const names = new Map([[a, 'a'], [b, 'b'], [c, 'c'], [f, 'f']]);
names.set(product, 'product').set(d, 'd').set(e, 'e');
console.log('the order:', order(e).map((one) => names.get(one)).join(', '));
for (const [one, name] of names) {
  console.log(name.padEnd(10) + String(one.data).padEnd(6) + 'grad ' + one.grad);
}
```

# One value used twice
`a + a` is twice `a`, so its slope for `a` is 2. What will the engine say? Decide, then run it.

It says 1. Look at `back`: `a` is in the sum twice, so it is handed a grad twice, and the second **replaces** the first.

A value used in two places moves the result along two ways, and what comes back **adds up**. So a grad is never set with `=`. It is added to, with `+=`.

That is why every grad starts at 0, and why `backward` sets each to 0 again before a run: else a second run would add to the first. And it is why `order` lists a value only once: it should hand back once, when everything has come in.

**In practice.** Libraries add grads up for the same reason. A weight used in many places, such as at every step of a sequence, gets the sum of what each use hands back. Some libraries also add each run's grads to the last, so training code clears them before every step.

> **Try it.** Change one sign in `back`, so that every grad agrees with trying.

```js start twice.js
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

  back() {
    for (let i = 0; i < this.from.length; i += 1) {
      this.from[i].grad = this.grad * this.slopes[i];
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

// The grad of a in a sum, as the engine finds it and as trying does.
const little = 0.0001;
function both(says, sum, at) {
  const a = new Value(at);
  const out = sum(a);
  backward(out);
  const tried = Number(((sum(new Value(at + little)).data - out.data) / little).toFixed(2));
  console.log(says.padEnd(14) + 'engine ' + String(a.grad).padEnd(5) + 'tried ' + tried);
}

console.log('with a at 3:');
both('a + a', (a) => a.add(a), 3);
both('a * a', (a) => a.mul(a), 3);
both('(a + a) * a', (a) => a.add(a).mul(a), 3);
both('a * a + a', (a) => a.mul(a).add(a), 3);
```
```js tests
{
  const grad = (sum, at) => {
    const x = new Value(at);
    backward(sum(x));
    return x.grad;
  };
  check('the grad of a in a + a is 2', () => grad((x) => x.add(x), 3), 2);
  check('the grad of a in a * a is twice a', () => grad((x) => x.mul(x), 5), 10);
  check('the grad of a in (a + a) * a is four times a', () => grad((x) => x.add(x).mul(x), 3), 12);
  check('the grad of a in a * a + a is twice a, and 1', () => grad((x) => x.mul(x).add(x), 4), 9);
  check('with u = a * a, the grad of a in u + u is 12 at 3: u is used twice too', () => {
    return grad((x) => {
      const u = x.mul(x);
      return u.add(u);
    }, 3);
  }, 12);
  check('run three times on that same sum, it is 12 each time', () => {
    const x = new Value(3);
    const u = x.mul(x);
    const out = u.add(u);
    return [1, 2, 3].map(() => {
      backward(out);
      return x.grad;
    });
  }, [12, 12, 12]);
  check('values used once are as they were', () => {
    const [p, q] = [new Value(2), new Value(-3)];
    backward(p.mul(q));
    return [p.grad, q.grad];
  }, [-3, 2]);
}
```
```done
One sign, and the engine is right for any sum of adds and multiplies, however its values are shared.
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

// The grad of a in a sum, as the engine finds it and as trying does.
const little = 0.0001;
function both(says, sum, at) {
  const a = new Value(at);
  const out = sum(a);
  backward(out);
  const tried = Number(((sum(new Value(at + little)).data - out.data) / little).toFixed(2));
  console.log(says.padEnd(14) + 'engine ' + String(a.grad).padEnd(5) + 'tried ' + tried);
}

console.log('with a at 3:');
both('a + a', (a) => a.add(a), 3);
both('a * a', (a) => a.mul(a), 3);
both('(a + a) * a', (a) => a.add(a).mul(a), 3);
both('a * a + a', (a) => a.mul(a).add(a), 3);
```

# A bend in the line
Add, and multiply by a fixed number, as often as you like: what comes out is still a straight line. Most things worth learning are not straight.

The simplest thing that is not is a **bend**. Below 0 it gives 0. From 0 up it gives the number as it is. Its usual name is ReLU.

Its slope needs no working out. Where the line lies flat, the slope is 0. Where it rises, the result moves as far as the number: the slope is 1. Right at 0 the line has a corner. This engine takes a slope of 1 there; others take 0.

A new step is only its number, what it was made from, and its slopes. `back` and `order` stay as they are.

**In practice.** This bend is one of the most common steps between the layers of a neural network. Its slope is cheap, only 0 or 1, and unlike some older curves it does not flatten out for large inputs, which helps deep networks learn.

> **Try it.** Write `bend`, and look at its picture: the line, and the grad found along it.

```js start bend.js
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

  // Below 0 it gives 0, and from 0 up the number as it is.
  bend() {
    let data = this.data;
    let slope = 1;
    // write it: where this.data is below 0, data is 0 and slope is 0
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

// The bent line, and the grad the engine finds: how bend(x) moves as x does.
for (let at = -3; at <= 3; at += 0.5) {
  const x = new Value(at);
  const out = x.bend();
  backward(out);
  console.log('@line bend/bend(x)', at, out.data);
  console.log('@line bend/grad-of-x', at, x.grad);
}

// In a longer sum, bend(2 * x + 1): the bend lets the grad through, or stops it.
for (const at of [1, -1]) {
  const x = new Value(at);
  const out = new Value(2).mul(x).add(new Value(1)).bend();
  backward(out);
  console.log('bend(2 * ' + at + ' + 1) is', out.data, 'and the grad of x is', x.grad);
}
```
```js tests
{
  check('above 0 the number stays as it is', () => new Value(3).bend().data, 3);
  check('below 0 it gives 0', () => new Value(-2).bend().data, 0);
  check('its slope is 1 above 0, and 0 below', () => {
    return [new Value(3).bend().slopes[0], new Value(-2).bend().slopes[0]];
  }, [1, 0]);
  check('right at 0 it gives 0, and this engine takes a slope of 1', () => {
    const out = new Value(0).bend();
    return [out.data, out.slopes[0]];
  }, [0, 1]);
  check('it keeps the value it was made from, and leaves it as it was', () => {
    const x = new Value(-2);
    const out = x.bend();
    return out.from.length === 1 && out.from[0] === x && x.data === -2;
  });
  check('the grad of x in bend(2 * x + 1) is 2 at 1, and 0 at -1', () => {
    return [1, -1].map((at) => {
      const x = new Value(at);
      backward(new Value(2).mul(x).add(new Value(1)).bend());
      return x.grad;
    });
  }, [2, 0]);
}
```
```done
Three steps now: add, multiply and bend. With enough of them a program can follow nearly any shape.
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

  // Below 0 it gives 0, and from 0 up the number as it is.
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

// The bent line, and the grad the engine finds: how bend(x) moves as x does.
for (let at = -3; at <= 3; at += 0.5) {
  const x = new Value(at);
  const out = x.bend();
  backward(out);
  console.log('@line bend/bend(x)', at, out.data);
  console.log('@line bend/grad-of-x', at, x.grad);
}

// In a longer sum, bend(2 * x + 1): the bend lets the grad through, or stops it.
for (const at of [1, -1]) {
  const x = new Value(at);
  const out = new Value(2).mul(x).add(new Value(1)).bend();
  backward(out);
  console.log('bend(2 * ' + at + ' + 1) is', out.data, 'and the grad of x is', x.grad);
}
```

# The whole engine by yourself
This time you write the engine whole: `bend`, `back`, `order` and `backward`. Only `add` and `mul` are given, and no comment says what goes where. All of it is in the three labs before this one. Handing grads back like this is **backpropagation**.

`backward` starts every grad from 0, so that a second run gives the same. And `order` must tell values apart by which they are, not by the numbers they hold: in `2 * 3 + 1 * 6` two different values hold 6, and both must be on the list.

The picture is of `bend(x * x + -2 * x)`: `x` is used twice, and there is a bend. It draws the result, your engine's grad of `x`, and the grad found by trying.

**In practice.** Libraries for deep learning do the same: each operation knows its slopes, and one call walks the record backwards. They work on whole tables of numbers at once rather than one number at a time, which is what makes them fast on a graphics card.

> **Try it.** Write the four, so that your grad lies on the one found by trying.

```js start engine.js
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
    return new Value(0);
  }

  back() {
  }
}

function order(last) {
  return [];
}

function backward(last) {
}

// bend(x * x + -2 * x): x is used twice, and there is a bend.
const sum = (x) => x.mul(x).add(new Value(-2).mul(x)).bend();

// Its grad at one x after another, from the engine and by trying on both sides of x.
const little = 0.0001;
for (let at = -1.75; at <= 3.75; at += 0.5) {
  const x = new Value(at);
  const out = sum(x);
  backward(out);
  const [above, below] = [sum(new Value(at + little)).data, sum(new Value(at - little)).data];
  const tried = (above - below) / (2 * little);
  console.log('@line engine/bend(x*x-2x)', at, out.data);
  console.log('@line engine/grad-from-the-engine', at, x.grad);
  console.log('@line engine/grad-by-trying', at, Number(tried.toFixed(3)));
  if (Math.abs(at % 1) === 0.25) {
    console.log('x', at, ' gives', out.data, ' engine', x.grad, ' tried', Number(tried.toFixed(3)));
  }
}
```
```js tests
{
  check('bend gives the number above 0, and 0 below 0 and at 0', () => {
    return [new Value(3).bend().data, new Value(-2).bend().data, new Value(0).bend().data];
  }, [3, 0, 0]);
  check('the slope of bend is 1 above 0 and at 0, and 0 below', () => {
    return [3, 0, -2].map((at) => new Value(at).bend().slopes[0]);
  }, [1, 1, 0]);
  check('bend keeps the value it was made from, and leaves it as it was', () => {
    const x = new Value(-2);
    const out = x.bend();
    return out.from.length === 1 && out.from[0] === x && x.data === -2;
  });
  check('back hands on its grad times each slope, and adds it to what is there', () => {
    const [p, q] = [new Value(3), new Value(7)];
    const pq = p.mul(q);
    pq.grad = 2;
    p.grad = 1;
    pq.back();
    return [p.grad, q.grad];
  }, [15, 6]);
  const made = () => {
    const [p, q, r, s] = [new Value(2), new Value(-3), new Value(10), new Value(5)];
    const pq = p.mul(q);
    const added = pq.add(r);
    const out = added.mul(s);
    return { p, q, r, s, pq, added, out };
  };
  check('order lists every value of (2 * -3 + 10) * 5 once, each after what it was made from', () => {
    const all = made();
    const list = order(all.out);
    const before = (one, at) => one.from.every((each) => list.includes(each) && list.indexOf(each) < at);
    return list.length === 7 && Object.values(all).every((one) => list.includes(one)) && list.every(before);
  });
  check('order lists a value used in two places once', () => {
    const p = new Value(3);
    return order(p.add(p).mul(p)).length;
  }, 3);
  check('order tells values apart by which they are: 2 * 3 + 1 * 6 has seven', () => {
    const out = new Value(2).mul(new Value(3)).add(new Value(1).mul(new Value(6)));
    return order(out).length;
  }, 7);
  check('backward gives the last value a grad of 1', () => {
    const out = new Value(2).mul(new Value(3));
    backward(out);
    return out.grad;
  }, 1);
  check('in 2 * 3 + 1 * 6 the grads of the four numbers are 3, 2, 6 and 1', () => {
    const four = [new Value(2), new Value(3), new Value(1), new Value(6)];
    backward(four[0].mul(four[1]).add(four[2].mul(four[3])));
    return four.map((one) => one.grad);
  }, [3, 2, 6, 1]);
  check('with u = x * x, the grad of x in u + u is 12 at 3', () => {
    const x = new Value(3);
    const u = x.mul(x);
    backward(u.add(u));
    return x.grad;
  }, 12);
  check('backward run three times on that same sum gives 12 each time', () => {
    const x = new Value(3);
    const u = x.mul(x);
    const out = u.add(u);
    return [1, 2, 3].map(() => {
      backward(out);
      return x.grad;
    });
  }, [12, 12, 12]);
  check('a grad left over from before does not count: backward starts each from 0', () => {
    const [p, q] = [new Value(2), new Value(-3)];
    p.grad = 100;
    const out = p.mul(q);
    out.grad = 100;
    backward(out);
    return [p.grad, q.grad, out.grad];
  }, [-3, 2, 1]);
  check('the grad of x in bend(x * x + -2 * x) is 4 at 3, 0 at 1 and -4 at -1', () => {
    return [3, 1, -1].map((at) => {
      const x = new Value(at);
      backward(x.mul(x).add(new Value(-2).mul(x)).bend());
      return x.grad;
    });
  }, [4, 0, -4]);
}
```
```done
That is the whole engine, and you wrote it with nothing to copy from. Every library that trains networks has these four things in it, under other names.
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

// bend(x * x + -2 * x): x is used twice, and there is a bend.
const sum = (x) => x.mul(x).add(new Value(-2).mul(x)).bend();

// Its grad at one x after another, from the engine and by trying on both sides of x.
const little = 0.0001;
for (let at = -1.75; at <= 3.75; at += 0.5) {
  const x = new Value(at);
  const out = sum(x);
  backward(out);
  const [above, below] = [sum(new Value(at + little)).data, sum(new Value(at - little)).data];
  const tried = (above - below) / (2 * little);
  console.log('@line engine/bend(x*x-2x)', at, out.data);
  console.log('@line engine/grad-from-the-engine', at, x.grad);
  console.log('@line engine/grad-by-trying', at, Number(tried.toFixed(3)));
  if (Math.abs(at % 1) === 0.25) {
    console.log('x', at, ' gives', out.data, ' engine', x.grad, ' tried', Number(tried.toFixed(3)));
  }
}
```
