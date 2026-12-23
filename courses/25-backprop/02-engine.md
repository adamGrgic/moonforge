workspace: backprop | Backpropagation from scratch
project: backprop2 | 2 · The engine

# The order matters
Last time `back` was called by hand: the last value first, then the product. Call them the other way round, and the numbers get nothing. The product would hand back a grad it has not been given yet.

So the rule is: **a value hands back only after every value made from it has.**

The **engine**, the code that finds every grad, must find such an order by itself, for any sum. It walks from the last value. At each value it first walks the values that one was made from, and only then puts it on a list. So everything a value was made from is on the list before it. Read from its end, the list is the order to hand back in.

`seen` keeps a value from being listed twice.

> **Try it.** Finish `walk`, so that `backward` fills every grad.

```js start order.js
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from: how far this moves when that moves by 1
    this.grad = 0;          // how far the last value moves when this moves by 1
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

// Every grad of a sum: the last value first, and back from there.
function backward(last) {
  last.grad = 1;
  for (const value of order(last).reverse()) value.back();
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
The engine finds its own way back through any sum. An order like this has a name, a topological order.
```
```js answer
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from: how far this moves when that moves by 1
    this.grad = 0;          // how far the last value moves when this moves by 1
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

// Every grad of a sum: the last value first, and back from there.
function backward(last) {
  last.grad = 1;
  for (const value of order(last).reverse()) value.back();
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
`a + a` is twice `a`. Move `a` by 1 and the result moves by 2. The engine says 1.

Look at `back`. `a` is in the sum twice, so it is handed a grad twice. The second one **replaces** the first.

A value used in two places moves the result along two ways, and what comes back along them **adds up**. So a grad is never set with `=`. It is added to, with `+=`.

That is why every grad starts at 0. It is also why `order` lists a value only once: a value should hand back one time, after everything has come in.

> **Try it.** Change one sign in `back`, so that every grad agrees with the one found by trying.

```js start twice.js
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from: how far this moves when that moves by 1
    this.grad = 0;          // how far the last value moves when this moves by 1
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
  last.grad = 1;
  for (const value of order(last).reverse()) value.back();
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
    this.slopes = slopes;   // for each value in from: how far this moves when that moves by 1
    this.grad = 0;          // how far the last value moves when this moves by 1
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
  last.grad = 1;
  for (const value of order(last).reverse()) value.back();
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

The simplest thing that is not is a **bend**. Below 0 it gives 0. Above 0 it gives the number as it is. Its usual name is ReLU.

Its slope needs no working out. Where the line lies flat, moving the number moves nothing: the slope is 0. Where it rises, the result moves as far as the number does: the slope is 1.

That is all a new step needs: its number, what it was made from, and its slopes. `back` and `order` stay as they are.

> **Try it.** Write `bend`, and look at the picture: the bent line, and the grad the engine finds along it.

```js start bend.js
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from: how far this moves when that moves by 1
    this.grad = 0;          // how far the last value moves when this moves by 1
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  // Below 0 it gives 0, and above 0 the number as it is.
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
  last.grad = 1;
  for (const value of order(last).reverse()) value.back();
}

// The bent line, and the grad the engine finds: how far bend(x) moves when x moves by 1.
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
Three steps now: add, multiply and bend. With enough of them a program can follow nearly any shape. Next, the smallest thing that learns.
```
```js answer
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from: how far this moves when that moves by 1
    this.grad = 0;          // how far the last value moves when this moves by 1
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    return new Value(this.data * other.data, [this, other], '*', [other.data, this.data]);
  }

  // Below 0 it gives 0, and above 0 the number as it is.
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
  last.grad = 1;
  for (const value of order(last).reverse()) value.back();
}

// The bent line, and the grad the engine finds: how far bend(x) moves when x moves by 1.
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
