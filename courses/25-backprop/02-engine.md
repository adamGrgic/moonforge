workspace: backprop | Backpropagation from scratch
project: backprop2 | 2 · The engine
joins: nn | Neural networks

# The order matters
## Hand back in the right order
Last time `back` was called by hand, the last value first. Call it the other way round and the numbers get nothing: a value would hand back a grad it has not been given yet.

So the rule is: **a value hands back only after every value made from it has.**

The engine must find such an order by itself. It walks from the last value. At each value it first walks the values that one was made from, and only then puts it on a list. `backward` sets every grad on the list to 0, so that a second run starts afresh, and then reads the list from its end.

Play it, and watch the list grow.

```sim
// The walk that orders the values of a1 * b1 + a2 * b2 + ..., one move at a time, from the last value.
// Watch a value go on the list only on its way out, after everything it was made from: the waiting values
// are lit, the listed ones turn green. With one b shared by every product, `seen` lists it once.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'terms', kind: 'number', default: 3, range: [1, 4, 1], says: 'How many products are added up' },
          { name: 'shared', kind: 'flag', default: false, says: 'Whether one value b is used in every product' },
        ],
        measures: [{ name: 'listed' }, { name: 'waiting' }],
      },
      init(params) {
        const nodes = [];
        const made = (name, from, x, row) => (nodes.push({ name, from, x, row }), nodes.length - 1);
        const shared = params.shared ? made('b', [], params.terms * 2 - 1, 3) : -1;
        let last = -1;
        for (let i = 0; i < params.terms; i += 1) {
          const a = made(`a${i + 1}`, [], i * 2, 3);
          const b = params.shared ? shared : made(`b${i + 1}`, [], i * 2 + 1, 3);
          const p = made('×', [a, b], i * 2 + 0.5, 2);
          last = last < 0 ? p : made('+', [last, p], i * 2 + 0.25, 1);
        }
        const moves = [], seen = new Set(), path = [];
        const walk = (one) => {
          if (seen.has(one)) return;
          seen.add(one);
          path.push(one);
          moves.push({ waiting: [...path], listed: null });
          for (const each of nodes[one].from) walk(each);
          path.pop();
          moves.push({ waiting: [...path], listed: one });
        };
        walk(last);
        return { nodes, moves, at: 0, list: [], waiting: [], terms: params.terms };
      },
      step(state) {
        if (state.at >= state.moves.length) return state;
        const move = state.moves[state.at];
        return { ...state, at: state.at + 1, waiting: move.waiting, list: move.listed === null ? state.list : [...state.list, move.listed] };
      },
      measures: (state) => ({ listed: state.list.length, waiting: state.waiting.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const columns = state.terms * 2, wide = (view.width - 40) / Math.max(columns, 2);
        const place = (one) => [20 + wide / 2 + one.x * wide, 30 + one.row * ((view.height - 110) / 3)];
        c.strokeStyle = view.look.line;
        for (const one of state.nodes) for (const each of one.from) {
          const [x1, y1] = place(one), [x2, y2] = place(state.nodes[each]);
          c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        }
        c.font = '13px sans-serif';
        state.nodes.forEach((one, at) => {
          const [x, y] = place(one);
          c.fillStyle = state.list.includes(at) ? view.look.tints.green : state.waiting.includes(at) ? view.look.accent : view.look.faint;
          c.beginPath(); c.arc(x, y, 15, 0, 2 * Math.PI); c.fill();
          c.fillStyle = view.look.ground;
          c.fillText(one.name, x - c.measureText(one.name).width / 2, y + 4);
        });
        c.fillStyle = view.look.ink;
        const names = state.list.map((one) => state.nodes[one].name).join('  ');
        c.fillText(`The list: ${names || '(empty)'}`, 20, view.height - 34);
        c.fillStyle = view.look.dim;
        c.fillText(`${state.waiting.length} waiting, ${state.list.length} of ${state.nodes.length} listed`, 20, view.height - 12);
      },
      says: (state) => `${state.list.length} of ${state.nodes.length} listed, ${state.waiting.length} waiting.`,
    },
  },
  { title: 'The walk that orders the values', steps: 40, rate: 2, charts: ['waiting'] },
);
```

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
The engine found its own way back through this sum. Handing every grad back in this order is called backpropagation. A value used twice still goes wrong, and that is the next lesson.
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

## Walk it by hand
The walk is the same every time: it goes into each value's `from` in the order they stand, and puts a value on the list only on its way out.

Here the sum is shaped differently: `(a + b) * (c * f)`. The left half is walked first, all the way down, before the right half is begun.

> **Then.** On paper, follow the walk from `e`, and write in `ORDER` the names as they go on the list. Then run it.

```js start trace.js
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

const [a, b, c, f] = [new Value(1), new Value(2), new Value(3), new Value(4)];
const sum = a.add(b);
const product = c.mul(f);
const e = sum.mul(product);

// The names as the walk puts them on the list, worked out by hand.
const ORDER = [];

const names = new Map([[a, 'a'], [b, 'b'], [c, 'c'], [f, 'f']]);
names.set(sum, 'sum').set(product, 'product').set(e, 'e');
console.log('the walk:', order(e).map((one) => names.get(one)).join(', '));
console.log('yours:   ', ORDER.join(', '));
```
```js tests
{
  const walked = ['a', 'b', 'sum', 'c', 'f', 'product', 'e'];
  check('as the walk puts them on the list', () => ORDER, walked);
}
```
```done
Down the left to `a`, then `b`, then `sum`, and only then the right. The way back reads the list from its end: `e`, `product`, `f`, `c`, `sum`, `b`, `a`. Any order that keeps each value after what it was made from would do as well.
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

const [a, b, c, f] = [new Value(1), new Value(2), new Value(3), new Value(4)];
const sum = a.add(b);
const product = c.mul(f);
const e = sum.mul(product);

const ORDER = ['a', 'b', 'sum', 'c', 'f', 'product', 'e'];
```

## A walk too deep
`walk` calls itself for each value it goes into, and every call waits for the one inside it. A program can hold only so many waiting calls, some thousands of them.

A sum of a hundred thousand adds, one after the other, is no rare thing: a long text read one word at a time makes one. On it, `order` breaks.

The way out is to keep the waiting values yourself, on a list of your own, a **stack**: what to walk into next, and how far into its `from` you have gone.

> **Then.** Run it and see it break. Then write `order` again with no call to itself, so that the long chain is ordered too.

```js start deep.js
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
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

// Write it again, with no call to itself: keep a stack of [value, how far into its from].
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

// x, and then a hundred thousand ones added to it one after the other.
const x = new Value(0);
let chain = x;
for (let i = 0; i < 100000; i += 1) chain = chain.add(new Value(1));
backward(chain);
console.log('the chain is', chain.data, 'and the grad of x is', x.grad);
```
```js tests
{
  const made = () => {
    const [p, q, r, s] = [new Value(2), new Value(-3), new Value(10), new Value(5)];
    const out = p.mul(q).add(r).mul(s);
    return { p, q, r, s, out };
  };
  check('every value of (2 * -3 + 10) * 5 once, each after what it was made from', () => {
    const list = order(made().out);
    const placed = (each, at) => list.includes(each) && list.indexOf(each) < at;
    return list.length === 7 && list.every((one, at) => one.from.every((it) => placed(it, at)));
  });
  check('the last value is last', () => {
    const all = made();
    return order(all.out).at(-1) === all.out;
  });
  check('a value used in two places is listed once', () => {
    const p = new Value(3);
    return order(p.add(p).mul(p)).length;
  }, 3);
  check('the long chain is ordered: x, the ones and the sums', () => order(chain).length, 200001);
  check('and x has its grad', () => x.grad, 1);
  check('backward still gives the grads of a short sum', () => {
    const all = made();
    backward(all.out);
    return [all.p.grad, all.q.grad, all.r.grad, all.s.grad];
  }, [-15, 10, 5, 4]);
}
```
```done
The same order, with no call waiting on another. Libraries for deep learning walk their records this way for the same reason: a record can be far deeper than any program's calls.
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
      this.from[i].grad += this.grad * this.slopes[i];
    }
  }
}

function order(last) {
  const list = [];
  const seen = new Set([last]);
  const stack = [[last, 0]];
  while (stack.length) {
    const top = stack[stack.length - 1];
    const [value, at] = top;
    if (at < value.from.length) {
      top[1] += 1;
      const next = value.from[at];
      if (!seen.has(next)) {
        seen.add(next);
        stack.push([next, 0]);
      }
    } else {
      stack.pop();
      list.push(value);
    }
  }
  return list;
}

function backward(last) {
  const list = order(last);
  for (const value of list) value.grad = 0;
  last.grad = 1;
  for (const value of list.reverse()) value.back();
}

const x = new Value(0);
let chain = x;
for (let i = 0; i < 100000; i += 1) chain = chain.add(new Value(1));
backward(chain);
```

# One value used twice
## Grads add up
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

## One value, many times
With `+=` the engine is right however often a value is used. Here is a value used many times over: `x` to a power, made by multiplying `x` by itself.

```diagram
across
title: x to the 5th, as the engine sees it: four products, each taking x in once more
x[x]:::0 -- taken in twice --> p2(x * x):::1
p2 --> p3(times x):::1
x --> p3
p3 --> p4(times x):::1
x --> p4
p4 --> p5(times x):::2
x --> p5
```

On paper, the slope of `x` to the 5th is 5 times `x` to the 4th. The engine knows nothing of powers. It sees only products, each taking `x` in once more, and adds up what each hands back.

> **Then.** Before you run it, write in `GUESS` the grad of `x` in `power(x, 5)` at 2. Then write `power(x, n)`, made of `mul` alone, and see whether the engine agrees with you.

```js start power.js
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

const GUESS = null;   // the grad of x in power(x, 5) at 2: decide before you run it

// x multiplied by itself, n values of x in all: power(x, 3) is x * x * x. n is 1 or more.
function power(x, n) {
  return x;
}

const x = new Value(2);
const out = power(x, 5);
backward(out);
console.log('2 to the 5th is', out.data, ' the grad of x', x.grad, ' you said', GUESS);
```
```js tests
{
  const grad = (at, n) => {
    const one = new Value(at);
    const made = power(one, n);
    backward(made);
    return [made.data, one.grad];
  };
  check('your guess', () => GUESS, 80);
  check('2 to the 5th, and the grad of x', () => grad(2, 5), [32, 80]);
  check('3 to the 3rd', () => grad(3, 3), [27, 27]);
  check('x to the 1st is x, and its grad is 1', () => grad(7, 1), [7, 1]);
  check('it is made of x alone, with no copies: three values in all for the 3rd power', () => {
    return order(power(new Value(2), 3)).length;
  }, 3);
}
```
```done
Four products, each handing `x` something, added up to 5 times 2 to the 4th. Nobody taught the engine the rule for powers: it came out of `+=`.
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

const GUESS = 80;

function power(x, n) {
  let made = x;
  for (let i = 1; i < n; i += 1) made = made.mul(x);
  return made;
}
```

# A bend in the line
## A step that is not straight
Add, and multiply by a fixed number, as often as you like: what comes out is still a straight line. Most things worth learning are not straight.

The simplest thing that is not is a **bend**. Below 0 it gives 0. From 0 up it gives the number as it is. Its usual name is ReLU.

![The bend and its slope: 0 where the line lies flat, 1 where it rises, and a corner at 0](figures/bp2-bend.svg)

Its slope needs no working out. Where the line lies flat, the slope is 0. Where it rises, the result moves as far as the number: the slope is 1. Right at 0 the line has a corner. This engine takes a slope of 1 there; others take 0.

A new step is only its number, what it was made from, and its slopes. Nothing else changes.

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

## Right at the corner
At 0 the bend has a corner, and a corner has no one slope. To the right of 0 the line rises, and to the left it lies flat. So what trying finds at 0 depends on which way it looks.

It can look to the right, or to the left. Most trying looks to both sides at once: the result a little to the right, less the result a little to the left, over the distance between them.

> **Then.** Before you run it, write what each of the three ways of trying finds at exactly 0. The engine itself says 1.

```js start corner.js
const bend = (x) => (x < 0 ? 0 : x);
const little = 0.001;

// What each way of trying finds at 0: decide before you run it.
const RIGHT = null;   // (bend(little) - bend(0)) / little
const LEFT = null;    // (bend(0) - bend(-little)) / little
const BOTH = null;    // (bend(little) - bend(-little)) / (2 * little)

console.log('to the right', (bend(little) - bend(0)) / little, '  you said', RIGHT);
console.log('to the left ', (bend(0) - bend(-little)) / little, '  you said', LEFT);
console.log('both sides  ', (bend(little) - bend(-little)) / (2 * little), '  you said', BOTH);
```
```js tests
{
  check('to the right', () => RIGHT, 1);
  check('to the left', () => LEFT, 0);
  check('both sides', () => BOTH, 0.5);
}
```
```done
Three answers, and each is fair: at a corner there is no slope, and an engine has to choose one. It seldom matters, since a number is hardly ever exactly 0. When it is, as the last lab of part 3 shows, the choice decides whether anything learns.
```
```js answer
const bend = (x) => (x < 0 ? 0 : x);
const little = 0.001;

const RIGHT = 1;
const LEFT = 0;
const BOTH = 0.5;
```

## A curve of your own
The bend is not the only step that is not straight. Another that networks use is `exp`: e, about 2.718, to the power of the number.

It has an odd slope. Move `x` a little, and `exp(x)` moves as far as **itself**: at 0 the slope is 1, at 1 it is about 2.718. Its slope is its own result.

| x | exp(x) | Its slope, by trying |
|---:|---:|---:|
| -2 | 0.1353 | 0.1353 |
| -1 | 0.3679 | 0.3679 |
| 0 | 1.0000 | 1.0000 |
| 1 | 2.7183 | 2.7183 |
| 2 | 7.3891 | 7.3891 |

> **Then.** Write `exp`, a step as `bend` is: its number, what it was made from, and its one slope. The picture holds the engine's grad of `exp(2 * x)` against trying.

```js start exp.js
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

  // e to the power of this value. Math.exp(n) works out the number.
  exp() {
    return new Value(0, [this], 'exp', [0]);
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

const little = 0.0001;
const twice = (x) => new Value(2).mul(x).exp();
for (let at = -1; at <= 1; at += 0.25) {
  const x = new Value(at);
  backward(twice(x));
  const [above, below] = [twice(new Value(at + little)).data, twice(new Value(at - little)).data];
  const tried = (above - below) / (2 * little);
  console.log('@line exp/grad-from-the-engine', at, x.grad);
  console.log('@line exp/grad-by-trying', at, tried);
}
```
```js tests
{
  const grad = (at, sum) => {
    const x = new Value(at);
    backward(sum(x));
    return x.grad;
  };
  check('exp(0) is 1, and exp(1) is e', () => {
    return [new Value(0).exp().data, new Value(1).exp().data];
  }, [1, Math.E]);
  check('its slope at 0 is 1', () => new Value(0).exp().slopes, [1]);
  check('its slope at 2 is e times e', () => new Value(2).exp().slopes[0], Math.exp(2));
  check('it keeps the value it was made from', () => {
    const x = new Value(0.5);
    return x.exp().from[0] === x;
  });
  check('the grad of x in exp(2 * x) at 0.5 is 2 e', () => {
    return grad(0.5, (x) => new Value(2).mul(x).exp());
  }, 2 * Math.E);
  check('in exp(x) * exp(x), x is used twice over', () => {
    return grad(1, (x) => x.exp().mul(x.exp()));
  }, 2 * Math.exp(2));
}
```
```done
One line and one slope, and the engine handles `exp` inside any sum. With `exp` and a division, the chances of softmax and the curve of sigmoid can be built, and the engine finds their slopes too.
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

  exp() {
    const data = Math.exp(this.data);
    return new Value(data, [this], 'exp', [data]);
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
```

# The whole engine by yourself
## All four, from nothing
This time you write the engine whole: `bend`, `back`, `order` and `backward`. Only `add` and `mul` are given, and no comment says what goes where. All of it is in the three labs before this one. Handing grads back like this is **backpropagation**.

`backward` starts every grad from 0, so that a second run gives the same. And `order` must tell values apart by which they are, not by the numbers they hold: in `2 * 3 + 1 * 6` two different values hold 6, and both must be on the list.

```diagram
across
title: bend(x * x + -2 * x): x is used three times, and a bend comes last
x[x]:::0 -- taken in twice --> sq(x * x):::1
two[-2]:::0 --> tx(-2 * x):::1
x --> tx
sq --> sum(x * x + -2 * x):::1
tx --> sum
sum --> bend(bend):::2
```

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

## Steps made of steps
In part 1, `sub` needed slopes of its own. It need not have. `a - b` can be written with an add and a multiply, and the engine already knows the slopes of both.

A step made of steps the engine knows needs no slopes of its own: the engine finds them by itself, through the steps it is made of.

> **Then.** Write `neg`, `sub` and `square` from `add`, `mul` and `new Value` alone, with no slopes of their own. Then see that the engine finds the grads of `(a - b)` squared.

```js start made.js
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

  // Each of these three is made of add and mul.
  neg() {
    return this;
  }

  sub(other) {
    return this;
  }

  square() {
    return this;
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

const a = new Value(5);
const b = new Value(2);
const out = a.sub(b).square();
backward(out);
console.log('(5 - 2) squared is', out.data, '  the grads of a and b:', a.grad, b.grad);
```
```js tests
{
  const grads = (sum, ...at) => {
    const all = at.map((one) => new Value(one));
    backward(sum(...all));
    return all.map((one) => one.grad);
  };
  check('-(4) is -4', () => new Value(4).neg().data, -4);
  check('6 - 2 is 4, and the grads are 1 and -1', () => {
    return [new Value(6).sub(new Value(2)).data, ...grads((p, q) => p.sub(q), 6, 2)];
  }, [4, 1, -1]);
  check('3 squared is 9, and its grad is 6', () => {
    return [new Value(3).square().data, ...grads((p) => p.square(), 3)];
  }, [9, 6]);
  check('(5 - 2) squared: the grads of a and b', () => {
    return grads((p, q) => p.sub(q).square(), 5, 2);
  }, [6, -6]);
  check('none of them has slopes of its own: each is made by add or mul', () => {
    const [p, q] = [new Value(1), new Value(2)];
    return [p.neg().how, p.sub(q).how, p.square().how];
  }, ['*', '+', '*']);
}
```
```done
Three new steps and no new slope. Libraries for deep learning are built so: a few hundred steps with slopes of their own, and everything else made of them.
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

  neg() {
    return this.mul(new Value(-1));
  }

  sub(other) {
    return this.add(other.neg());
  }

  square() {
    return this.mul(this);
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
```
