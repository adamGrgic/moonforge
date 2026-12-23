workspace: backprop | Backpropagation from scratch
project: backprop1 | 1 · A value that remembers

# A number and where it came from
A program works out `2 * -3 + 10` and keeps the answer, 4. How it got there is gone.

To learn, a program has to ask which number to change so that the answer comes out better. It can only ask that if every number remembers **where it came from**.

So each number is wrapped in a **value**. A value holds three things: the number, the values it was made from, and what made it. `a.add(b)` gives a new value that holds `a` and `b`.

Each value holds the ones before it, so the last one leads back to them all. The program follows them and prints a table, one row for each value.

> **Try it.** Write `mul` as `add` is written, so that the table shows 4 made from -6 and 10.

```js start remembers.js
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

# Add and multiply
Move `a` a little, and the result moves too. How far? That is a **slope**: how far a result moves when one of the numbers it was made from moves by 1.

- `a + b`: move `a` by 1 and the sum moves by 1. For `b` too: both slopes are 1.
- `a * b`: move `a` by 1 and there is one more `b` in the result. So the slope for `a` is `b`, and the slope for `b` is `a`.

A value now keeps its `slopes` as well, one for each value it was made from, in the same order.

A slope can also be found by trying: move a number a little, and measure. The program does both.

> **Try it.** Give `mul` its two slopes, so that kept and tried agree.

```js start slopes.js
class Value {
  constructor(data, from = [], how = '', slopes = []) {
    this.data = data;       // the number itself
    this.from = from;       // the values it was made from
    this.how = how;         // what made it
    this.slopes = slopes;   // for each value in from: how far this moves when that moves by 1
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    const slopes = [0, 0];   // write them: the slope for this value, and the slope for other
    return new Value(this.data * other.data, [this, other], '*', slopes);
  }
}

// A slope found by trying: move one number a little, and see how far the result moves.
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
    this.slopes = slopes;   // for each value in from: how far this moves when that moves by 1
  }

  add(other) {
    return new Value(this.data + other.data, [this, other], '+', [1, 1]);
  }

  mul(other) {
    const slopes = [other.data, this.data];
    return new Value(this.data * other.data, [this, other], '*', slopes);
  }
}

// A slope found by trying: move one number a little, and see how far the result moves.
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

# The way back
In `d = a * b + c`, how far does `d` move when `a` moves by 1? `a` is two steps away, and no value kept that slope.

So go back one step at a time. Each value gets a **grad**, short for gradient: how far the last value moves when this one moves by 1.

- The last value's grad is 1: it moves as far as itself.
- A value hands back, to each value it was made from, **its own grad times the slope it kept**.

Why times? If one value moves the next 3 times as far, and that moves the last 2 times as far, the first moves the last 6 times as far: the **chain rule**.

> **Try it.** Write the line in `back`, and compare each grad with what trying finds.

```js start back.js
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
Two steps back, and every number knows how far it moves the result. No value looked at the whole sum: each knew only its own slopes.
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
