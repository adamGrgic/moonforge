workspace: backprop | Backpropagation from scratch
project: backprop2 | 2 · The engine
joins: nn | Neural networks

# The order matters
## Hand back in the right order
Last time `back` was called by hand, the last value first. Call it the other way round and the numbers get nothing: a value would hand back a grad it has not been given yet.

So the rule is: **a value hands back only after every value made from it has.**

The engine must find such an order by itself. It walks from the last value. At each value it first walks everything in that value's `made_from`, and only then puts the value itself on a list. `backward` sets every grad on the list to 0, so that a second run starts afresh, and then reads the list from its end.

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
        // On a phone a long list goes in two lines, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const columns = state.terms * 2, wide = (view.width - 40) / Math.max(columns, 2);
        const place = (one) => [20 + wide / 2 + one.x * wide, 30 + one.row * ((view.height - 110 - foot) / 3)];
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
        const lines = ['The list: '];
        for (const name of state.list.length ? state.list.map((one) => state.nodes[one].name) : ['(empty)']) {
          if (c.measureText(lines.at(-1) + name).width > view.width - 20) lines.push('');
          lines[lines.length - 1] += `${name}  `;
        }
        lines.forEach((line, at) => c.fillText(line.trimEnd(), 20, view.height - 34 - foot + 17 * at));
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

```python start order.py id=backprop2-order-py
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

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad = self.grad * self.slopes[i]


# Every value that led to the last one, each after the values it was made from.
# `seen` is a set. It says fast whether a value is in it, but it keeps no order: Python may give its
# values back in any. So the order is held by a list, `listed`, and never by the set.
def order(last):
    listed = []
    seen = set()

    # A function inside a function: walk can use listed and seen.
    def walk(value):
        if value in seen:
            return
        seen.add(value)
        # write it: walk each value in value.made_from, and then put value on the list

    walk(last)
    return listed


# Every grad of a sum: each from 0, then the last value first, and back from there.
# reversed(listed) goes through the list from its end, and leaves the list as it is.
def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0  # each grad starts from 0, whatever was run before
    last.grad = 1
    for value in reversed(listed):
        value.back()


a = Value(2)
b = Value(-3)
c = Value(10)
f = Value(5)
product = a.mul(b)
d = product.add(c)
e = d.mul(f)  # (2 * -3 + 10) * 5
backward(e)

# A table with a name for each value: names[a] is 'a'.
names = {a: 'a', b: 'b', c: 'c', f: 'f', product: 'product', d: 'd', e: 'e'}
print('the order:', ', '.join([names[one] for one in order(e)]))
for one, name in names.items():  # each value of the table, and the name it has there
    print(f'{name:<10}{one.data:<6}grad {one.grad}')
```
```python tests
def _made():
    p, q, r, s = Value(2), Value(-3), Value(10), Value(5)
    pq = p.mul(q)
    added = pq.add(r)
    return [p, q, r, s, pq, added, added.mul(s)]


def _all_once():
    made = _made()
    listed = order(made[-1])
    return len(listed) == 7 and all(one in listed for one in made)


def _each_after():
    listed = order(_made()[-1])
    return len(listed) > 0 and all(each in listed[:at] for at, one in enumerate(listed) for each in one.made_from)


def _last_is_last():
    made = _made()
    return order(made[-1])[-1:] == made[-1:]


def _used_twice():
    p = Value(3)
    return len(order(p.add(p).mul(p)))


def _grads():
    made = _made()
    backward(made[-1])
    return [one.grad for one in made[:4]]


check('every value of (2 * -3 + 10) * 5 is on the list, once', _all_once)
check('each value comes after the values it was made from', _each_after)
check('the last value is last on the list', _last_is_last)
check('a value used in two places is listed once', _used_twice, 3)
check('backward fills the grads of a, b, c and f', _grads, [-15, 10, 5, 4])
```
```done
The engine found its own way back through this sum. Handing every grad back in this order is called backpropagation. A value used twice still goes wrong, and that is the next lesson.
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

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad = self.grad * self.slopes[i]


# Every value that led to the last one, each after the values it was made from.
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


# Every grad of a sum: each from 0, then the last value first, and back from there.
def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0  # each grad starts from 0, whatever was run before
    last.grad = 1
    for value in reversed(listed):
        value.back()


a = Value(2)
b = Value(-3)
c = Value(10)
f = Value(5)
product = a.mul(b)
d = product.add(c)
e = d.mul(f)  # (2 * -3 + 10) * 5
backward(e)

names = {a: 'a', b: 'b', c: 'c', f: 'f', product: 'product', d: 'd', e: 'e'}
print('the order:', ', '.join([names[one] for one in order(e)]))
for one, name in names.items():
    print(f'{name:<10}{one.data:<6}grad {one.grad}')
```

## Walk it by hand
The walk is the same every time: it goes into each value's `made_from` in the order they stand, and puts a value on the list only on its way out.

Here the sum is shaped differently: `(a + b) * (c * f)`. The left half is walked first, all the way down, before the right half is begun.

> **Then.** On paper, follow the walk from `e`, and write in `ORDER` the names as they go on the list. Then run it.

```python start trace.py
class Value:
    def __init__(self, data, made_from=(), how=''):
        self.data = data
        self.made_from = made_from
        self.how = how

    def add(self, other):
        return Value(self.data + other.data, [self, other], '+')

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*')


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


a, b, c, f = Value(1), Value(2), Value(3), Value(4)
total = a.add(b)
product = c.mul(f)
e = total.mul(product)

# The names as the walk puts them on the list, worked out by hand: each in quotes, as in ['a', 'b'].
ORDER = []

names = {a: 'a', b: 'b', c: 'c', f: 'f', total: 'total', product: 'product', e: 'e'}
print('the walk:', ', '.join([names[one] for one in order(e)]))
print('yours:   ', ', '.join(ORDER))
```
```python tests
_walked = ['a', 'b', 'total', 'c', 'f', 'product', 'e']
check('as the walk puts them on the list', lambda: [*ORDER], _walked)
```
```done
Down the left to `a`, then `b`, then `total`, and only then the right. The way back reads the list from its end: `e`, `product`, `f`, `c`, `total`, `b`, `a`. Any order that keeps each value after what it was made from would do as well.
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


a, b, c, f = Value(1), Value(2), Value(3), Value(4)
total = a.add(b)
product = c.mul(f)
e = total.mul(product)

ORDER = ['a', 'b', 'total', 'c', 'f', 'product', 'e']
```

## A walk too deep
`walk` calls itself for each value it goes into, and every call waits for the one inside it. A program can hold only so many waiting calls: Python stops it at about a thousand.

A sum of a hundred thousand adds, one after the other, is no rare thing: a long text read one word at a time makes one. On it, `order` breaks.

The way out is to keep the waiting values on a list of your own, a **stack**: each value, and how far into its `made_from` you have gone. If the one on top has a value left to walk into, that goes on top of it. If not, it comes off, and goes on the list.

> **Then.** Run it and see it break. Then write `order` again with no call to itself, so that the long chain is ordered too.

```python start deep.py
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
            one.grad += self.grad * self.slopes[i]


# Write it again, with no call to itself: keep a stack of [value, how far into its made_from].
# A list can be a stack: stack.append(x) puts x on top, stack[-1] is the one on top, and
# stack.pop() takes it off. `while stack:` goes on for as long as there is anything on it.
# Keep `seen` a set: a list is searched from its start every time.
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


# x, and then a hundred thousand ones added to it one after the other.
x = Value(0)
chain = x
for i in range(100000):
    chain = chain.add(Value(1))
backward(chain)
print('the chain is', chain.data, 'and the grad of x is', x.grad)
```
```python tests
import sys as _sys


def _made():
    p, q, r, s = Value(2), Value(-3), Value(10), Value(5)
    return [p, q, r, s, p.mul(q).add(r).mul(s)]


def _each_after():
    listed = order(_made()[-1])
    return len(listed) == 7 and all(each in listed[:at] for at, one in enumerate(listed) for each in one.made_from)


def _last_is_last():
    made = _made()
    return order(made[-1])[-1:] == made[-1:]


def _used_twice():
    p = Value(3)
    return len(order(p.add(p).mul(p)))


def _shared_after():
    p = Value(3)
    for last in [p.mul(p).add(p), p.add(p.mul(p))]:
        listed = order(last)
        if len(listed) != 3 or not all(
                each in listed[:at] for at, one in enumerate(listed) for each in one.made_from):
            return False
    return True


# Python can be told to hold more waiting calls. The walk is to do without.
def _in_few_calls():
    room, its = _sys.getrecursionlimit(), _sys.setrecursionlimit
    its(500)
    _sys.setrecursionlimit = lambda limit: None
    try:
        return len(order(chain))
    finally:
        _sys.setrecursionlimit = its
        its(room)


def _grads():
    made = _made()
    backward(made[-1])
    return [one.grad for one in made[:4]]


check('every value of (2 * -3 + 10) * 5 once, each after what it was made from', _each_after)
check('the last value is last', _last_is_last)
check('a value used in two places is listed once', _used_twice, 3)
check('in a * a + a and in a + a * a, the product is listed after a', _shared_after)
check('the long chain is ordered: x, the ones and the sums', lambda: len(order(chain)), 200001)
check('with room for no more than 500 waiting calls, too', _in_few_calls, 200001)
check('and x has its grad', lambda: x.grad, 1)
check('backward still gives the grads of a short sum', _grads, [-15, 10, 5, 4])
```
```done
The same order, with no call waiting on another. Libraries for deep learning walk their records this way for the same reason: a record can be far deeper than any program's calls.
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
            one.grad += self.grad * self.slopes[i]


def order(last):
    listed = []
    seen = {last}
    stack = [[last, 0]]
    while stack:
        value, at = stack[-1]
        if at < len(value.made_from):
            stack[-1][1] += 1
            one = value.made_from[at]
            if one not in seen:
                seen.add(one)
                stack.append([one, 0])
        else:
            stack.pop()
            listed.append(value)
    return listed


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0
    last.grad = 1
    for value in reversed(listed):
        value.back()


x = Value(0)
chain = x
for i in range(100000):
    chain = chain.add(Value(1))
backward(chain)
```

# One value used twice
## Grads add up
`a + a` is twice `a`, so its slope for `a` is 2. What will the engine say? Decide, then run it.

It says 1. Look at `back`: `a` is in the sum twice, so it is handed a grad twice, and the second **replaces** the first.

A value used in two places moves the result along two ways, and what comes back **adds up**. So a grad is never set with `=`. It is added to, with `+=`.

That is why every grad starts at 0, and why `backward` sets each to 0 again before a run: else a second run would add to the first. And it is why `order` lists a value only once: it should hand back once, when everything has come in.

**In practice.** Libraries add grads up for the same reason: a weight used in many places gets the sum of what each use hands back. Some libraries also add each run's grads to the last, so training code clears them before every step.

> **Try it.** Change one sign in `back`, so that every grad agrees with trying.

```python start twice.py id=backprop2-twice-py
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

    def back(self):
        for i, one in enumerate(self.made_from):
            one.grad = self.grad * self.slopes[i]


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


# The grad of a in a sum, as the engine finds it and as trying does.
little = 0.0001


def both(says, make, at):
    a = Value(at)
    out = make(a)
    backward(out)
    tried = round((make(Value(at + little)).data - out.data) / little, 2)
    print(f'{says:<14}engine {a.grad:<5}tried {tried:g}')


print('with a at 3:')
both('a + a', lambda a: a.add(a), 3)
both('a * a', lambda a: a.mul(a), 3)
both('(a + a) * a', lambda a: a.add(a).mul(a), 3)
both('a * a + a', lambda a: a.mul(a).add(a), 3)
```
```python tests
def _grad(make, at):
    x = Value(at)
    backward(make(x))
    return x.grad


def _twice_over(x):
    u = x.mul(x)
    return u.add(u)


def _three_runs():
    x = Value(3)
    out = _twice_over(x)
    grads = []
    for _ in range(3):
        backward(out)
        grads.append(x.grad)
    return grads


def _used_once():
    p, q = Value(2), Value(-3)
    backward(p.mul(q))
    return [p.grad, q.grad]


check('the grad of a in a + a is 2', lambda: _grad(lambda x: x.add(x), 3), 2)
check('the grad of a in a * a is twice a', lambda: _grad(lambda x: x.mul(x), 5), 10)
check('the grad of a in (a + a) * a is four times a', lambda: _grad(lambda x: x.add(x).mul(x), 3), 12)
check('the grad of a in a * a + a is twice a, and 1', lambda: _grad(lambda x: x.mul(x).add(x), 4), 9)
check('with u = a * a, the grad of a in u + u is 12 at 3: u is used twice too', lambda: _grad(_twice_over, 3), 12)
check('run three times on that same sum, it is 12 each time', _three_runs, [12, 12, 12])
check('values used once are as they were', _used_once, [-3, 2])
```
```done
One sign, and the engine is right for any sum of adds and multiplies, however its values are shared.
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


# The grad of a in a sum, as the engine finds it and as trying does.
little = 0.0001


def both(says, make, at):
    a = Value(at)
    out = make(a)
    backward(out)
    tried = round((make(Value(at + little)).data - out.data) / little, 2)
    print(f'{says:<14}engine {a.grad:<5}tried {tried:g}')


print('with a at 3:')
both('a + a', lambda a: a.add(a), 3)
both('a * a', lambda a: a.mul(a), 3)
both('(a + a) * a', lambda a: a.add(a).mul(a), 3)
both('a * a + a', lambda a: a.mul(a).add(a), 3)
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

```python start power.py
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


GUESS = None  # the grad of x in power(x, 5) at 2: decide before you run it


# x multiplied by itself, n values of x in all: power(x, 3) is x * x * x. n is 1 or more.
def power(x, n):
    return Value(0)  # placeholder: replace this line


x = Value(2)
out = power(x, 5)
backward(out)
print('2 to the 5th is', out.data, ' the grad of x', x.grad, ' you said', GUESS)
```
```python tests
def _grad(at, n):
    one = Value(at)
    made = power(one, n)
    backward(made)
    return [made.data, one.grad]


# The numbers that went in beside x itself. A 1 to begin from is no copy of it.
def _beside_x(n):
    one = Value(2)
    return [each.data for each in order(power(one, n)) if not each.made_from and each is not one and each.data != 1]


check('your guess', lambda: GUESS, 80.0)
check('2 to the 5th, and the grad of x', lambda: _grad(2, 5), [32, 80])
check('3 to the 3rd', lambda: _grad(3, 3), [27, 27])
check('x to the 1st is x, and its grad is 1', lambda: _grad(7, 1), [7, 1])
check('it is made of x itself: no copy of its number goes in', lambda: _beside_x(3), [])
```
```done
Four products, each handing `x` something, added up to 5 times 2 to the 4th. Nobody taught the engine the rule for powers: it came out of `+=`.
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


GUESS = 80


def power(x, n):
    made = x
    for i in range(1, n):
        made = made.mul(x)
    return made
```
```python answer begun-from-a-one
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data
        self.made_from = made_from
        self.how = how
        self.slopes = slopes
        self.grad = 0

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*', [other.data, self.data])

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


GUESS = 80


def power(x, n):
    made = Value(1)
    for _ in range(n):
        made = made.mul(x)
    return made
```
```python fails copies-of-x
class Value:
    def __init__(self, data, made_from=(), how='', slopes=()):
        self.data = data
        self.made_from = made_from
        self.how = how
        self.slopes = slopes
        self.grad = 0

    def mul(self, other):
        return Value(self.data * other.data, [self, other], '*', [other.data, self.data])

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


GUESS = 80


def power(x, n):
    made = x
    for _ in range(n - 1):
        made = made.mul(Value(x.data))
    return made
```

# A bend in the line
## A step that is not straight
Add, and multiply by a fixed number, as often as you like: what comes out is still a straight line. Most things worth learning are not straight.

The simplest thing that is not is a **bend**. Below 0 it gives 0. From 0 up it gives the number as it is. Its usual name is ReLU: your `relu` in Neural networks.

![The bend and its slope: 0 where the line lies flat, 1 where it rises, and a corner at 0](figures/bp2-bend.svg)

Where the line lies flat, its slope is 0. Where it rises, the result moves as far as the number: the slope is 1. Right at 0 the line has a corner. This engine takes a slope of 1 there; others take 0.

A new step is only its number, what it was made from, and its slopes. Nothing else changes.

**In practice.** This bend is one of the most common steps between the layers of a neural network. Its slope is cheap, only 0 or 1, and unlike some older curves it does not flatten out for large inputs, which helps deep networks learn.

> **Try it.** Write `bend`, and look at its picture: the line, and the grad found along it.

```python start bend.py id=backprop2-bend-py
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

    # Below 0 it gives 0, and from 0 up the number as it is.
    def bend(self):
        data = self.data
        slope = 1
        # write it: where self.data is below 0, data is 0 and slope is 0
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


# The bent line, and the grad the engine finds: how bend(x) moves as x does.
for i in range(13):  # x goes from -3 to 3, half a step at a time
    at = -3 + i / 2
    x = Value(at)
    out = x.bend()
    backward(out)
    print('@line bend/bend(x)', at, out.data)
    print('@line bend/grad-of-x', at, x.grad)

# In a longer sum, bend(2 * x + 1): the bend lets the grad through, or stops it.
for at in [1, -1]:
    x = Value(at)
    out = Value(2).mul(x).add(Value(1)).bend()
    backward(out)
    print(f'bend(2 * {at} + 1) is', out.data, 'and the grad of x is', x.grad)
```
```python tests
# Python takes True for 1 and False for 0. A slope is a number, so either is said here as its word.
def _slopes(of):
    return [str(one) if isinstance(one, bool) else one for one in of.slopes]


def _at_the_corner():
    out = Value(0).bend()
    return [out.data, _slopes(out)]


def _keeps():
    x = Value(-2)
    out = x.bend()
    return len(out.made_from) == 1 and out.made_from[0] is x and x.data == -2


def _in_a_sum(at):
    x = Value(at)
    backward(Value(2).mul(x).add(Value(1)).bend())
    return x.grad


check('above 0 the number stays as it is', lambda: Value(3).bend().data, 3)
check('below 0 it gives 0', lambda: Value(-2).bend().data, 0)
check('its slope is 1 above 0, and 0 below', lambda: [_slopes(Value(3).bend()), _slopes(Value(-2).bend())], [[1], [0]])
check('right at 0 it gives 0, and this engine takes a slope of 1', _at_the_corner, [0, [1]])
check('it keeps the value it was made from, and leaves it as it was', _keeps)
check('the grad of x in bend(2 * x + 1) is 2 at 1, and 0 at -1', lambda: [_in_a_sum(1), _in_a_sum(-1)], [2, 0])
```
```done
Three steps now: add, multiply and bend. With enough of them a program can follow nearly any shape.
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

    # Below 0 it gives 0, and from 0 up the number as it is.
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


# The bent line, and the grad the engine finds: how bend(x) moves as x does.
for i in range(13):
    at = -3 + i / 2
    x = Value(at)
    out = x.bend()
    backward(out)
    print('@line bend/bend(x)', at, out.data)
    print('@line bend/grad-of-x', at, x.grad)

# In a longer sum, bend(2 * x + 1): the bend lets the grad through, or stops it.
for at in [1, -1]:
    x = Value(at)
    out = Value(2).mul(x).add(Value(1)).bend()
    backward(out)
    print(f'bend(2 * {at} + 1) is', out.data, 'and the grad of x is', x.grad)
```

## Right at the corner
At 0 the bend has a corner, and a corner has no one slope. To the right of 0 the line rises, and to the left it lies flat. So what trying finds at 0 depends on which way it looks.

It can look to the right, or to the left. Most trying looks to both sides at once: the result a little to the right, less the result a little to the left, over the distance between them.

> **Then.** Before you run it, write what each of the three ways of trying finds at exactly 0. The engine itself says 1.

```python start corner.py
def bend(x):
    return 0 if x < 0 else x


little = 0.001

# What each way of trying finds at 0: decide before you run it.
RIGHT = None  # (bend(little) - bend(0)) / little
LEFT = None  # (bend(0) - bend(-little)) / little
BOTH = None  # (bend(little) - bend(-little)) / (2 * little)

print('to the right', (bend(little) - bend(0)) / little, '  you said', RIGHT)
print('to the left ', (bend(0) - bend(-little)) / little, '  you said', LEFT)
print('both sides  ', (bend(little) - bend(-little)) / (2 * little), '  you said', BOTH)
```
```python tests
# Python takes True for 1 and False for 0: here either is said as its word, and is no number.
def _number(one):
    return str(one) if isinstance(one, bool) else one


check('to the right', lambda: _number(RIGHT), 1.0)
check('to the left', lambda: _number(LEFT), 0.0)
check('both sides', lambda: BOTH, 0.5)
```
```done
Three answers, and each is fair: at a corner there is no slope, and an engine has to choose one. It seldom matters, since a number is hardly ever exactly 0. When it is, as the last lesson of part 3 shows, the choice decides whether anything learns.
```
```python answer
def bend(x):
    return 0 if x < 0 else x


little = 0.001

RIGHT = 1
LEFT = 0
BOTH = 0.5
```

## A curve of your own
The bend is not the only step that is not straight. Another that networks use is `exp`: e, about 2.718, to the power of the number.

It has an odd slope: its **own result**. At 1, `exp(x)` is about 2.718, and when `x` moves a little it moves about 2.718 times as far. At 0 it is 1, and it moves just as far as `x`.

| x | exp(x) | Its slope, by trying |
|---:|---:|---:|
| -2 | 0.1353 | 0.1353 |
| -1 | 0.3679 | 0.3679 |
| 0 | 1.0000 | 1.0000 |
| 1 | 2.7183 | 2.7183 |
| 2 | 7.3891 | 7.3891 |

> **Then.** Write `exp`, a step as `bend` is: its number, what it was made from, and its one slope. The picture holds the engine's grad of `exp(2 * x)` against trying.

```python start exp.py
import math  # more functions for numbers, which come with Python: math.exp is one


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

    # e to the power of this value. math.exp(n) works out the number.
    def exp(self):
        return Value(0, [self], 'exp', [0])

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


little = 0.0001


def twice(x):
    return Value(2).mul(x).exp()


for i in range(9):  # x goes from -1 to 1, a quarter at a time
    at = -1 + i / 4
    x = Value(at)
    backward(twice(x))
    above, below = twice(Value(at + little)).data, twice(Value(at - little)).data
    tried = (above - below) / (2 * little)
    print('@line exp/grad-from-the-engine', at, x.grad)
    print('@line exp/grad-by-trying', at, tried)
```
```python tests
import math as _math


def _six(numbers):
    return [round(one, 6) for one in numbers]


def _grad(at, make):
    x = Value(at)
    backward(make(x))
    return x.grad


def _keeps():
    x = Value(0.5)
    return x.exp().made_from[0] is x


check('exp(0) is 1, and exp(1) is e', lambda: _six([Value(0).exp().data, Value(1).exp().data]), [1, 2.718282])
check('its slope at 0 is 1', lambda: _six(Value(0).exp().slopes), [1])
check('its slope at 2 is e times e', lambda: Value(2).exp().slopes[0], _math.exp(2))
check('it keeps the value it was made from', _keeps)
check('the grad of x in exp(2 * x) at 0.5 is 2 e', lambda: _grad(0.5, lambda x: Value(2).mul(x).exp()), 2 * _math.e)
check('in exp(x) * exp(x), x is used twice over', lambda: _grad(1, lambda x: x.exp().mul(x.exp())), 2 * _math.exp(2))
```
```done
One line and one slope, and the engine handles `exp` inside any sum. With `exp` and a division, the chances of softmax and the curve of sigmoid can be built, and the engine finds their slopes too.
```
```python answer
import math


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

    def exp(self):
        data = math.exp(self.data)
        return Value(data, [self], 'exp', [data])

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
```

# The whole engine by yourself
## All four, from nothing
This time you write the engine whole: `bend`, `back`, `order` and `backward`. Only `add` and `mul` are given, and no comment says what goes where. All of it is in the three lessons before this one. Handing grads back like this is **backpropagation**.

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

The picture is of `bend(x * x + -2 * x)`: `x` is used three times, with a bend. It draws the result, your engine's grad of `x`, and the grad found by trying.

**In practice.** Libraries for deep learning do the same: each operation knows its slopes, and one call walks the record backwards. They work on whole tables of numbers at once rather than one number at a time, which is what makes them fast on a graphics card.

> **Try it.** Write the four, so that your grad lies on the one found by trying.

```python start engine.py id=backprop2-engine-py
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
        return Value(0)

    def back(self):
        pass


def order(last):
    return []


def backward(last):
    pass


# bend(x * x + -2 * x): x is used three times, and there is a bend.
def bent(x):
    return x.mul(x).add(Value(-2).mul(x)).bend()


# Its grad at one x after another, from the engine and by trying on both sides of x.
little = 0.0001
for i in range(12):  # x goes from -1.75 to 3.75, half a step at a time
    at = -1.75 + i / 2
    x = Value(at)
    out = bent(x)
    backward(out)
    above, below = bent(Value(at + little)).data, bent(Value(at - little)).data
    tried = round((above - below) / (2 * little), 3)
    print('@line engine/bend(x*x-2x)', at, out.data)
    print('@line engine/grad-from-the-engine', at, x.grad)
    print('@line engine/grad-by-trying', at, tried)
    if abs(at) % 1 == 0.25:  # what is left of x over a whole number: one row for every other x
        print(f'x {at:g}  gives {out.data:g}  engine {x.grad:g}  tried {tried:g}')
```
```python tests
# Python takes True for 1 and False for 0. A slope is a number, so either is said here as its word.
def _slopes(of):
    return [str(one) if isinstance(one, bool) else one for one in of.slopes]


def _keeps():
    x = Value(-2)
    out = x.bend()
    return len(out.made_from) == 1 and out.made_from[0] is x and x.data == -2


def _adds():
    p, q = Value(3), Value(7)
    pq = p.mul(q)
    pq.grad = 2
    p.grad = 1
    pq.back()
    return [p.grad, q.grad]


def _in_order():
    p, q, r, s = Value(2), Value(-3), Value(10), Value(5)
    pq = p.mul(q)
    added = pq.add(r)
    out = added.mul(s)
    listed = order(out)
    each_after = all(each in listed[:at] for at, one in enumerate(listed) for each in one.made_from)
    return len(listed) == 7 and all(one in listed for one in [p, q, r, s, pq, added, out]) and each_after


def _used_twice():
    p = Value(3)
    return len(order(p.add(p).mul(p)))


def _shared_after():
    p = Value(3)
    for last in [p.mul(p).add(p), p.add(p.mul(p))]:
        listed = order(last)
        if len(listed) != 3 or not all(
                each in listed[:at] for at, one in enumerate(listed) for each in one.made_from):
            return False
    return True


def _last_grad():
    out = Value(2).mul(Value(3))
    backward(out)
    return out.grad


def _four_grads():
    four = [Value(2), Value(3), Value(1), Value(6)]
    backward(four[0].mul(four[1]).add(four[2].mul(four[3])))
    return [one.grad for one in four]


def _runs(times):
    x = Value(3)
    u = x.mul(x)
    out = u.add(u)
    grads = []
    for _ in range(times):
        backward(out)
        grads.append(x.grad)
    return grads


def _left_over():
    p, q = Value(2), Value(-3)
    p.grad = 100
    out = p.mul(q)
    out.grad = 100
    backward(out)
    return [p.grad, q.grad, out.grad]


def _bent_grad(at):
    x = Value(at)
    backward(x.mul(x).add(Value(-2).mul(x)).bend())
    return x.grad


check('bend gives the number above 0, and 0 below 0 and at 0', lambda: [Value(at).bend().data for at in [3, -2, 0]], [3, 0, 0])
check('the slope of bend is 1 above 0 and at 0, and 0 below', lambda: [_slopes(Value(at).bend()) for at in [3, 0, -2]], [[1], [1], [0]])
check('bend keeps the value it was made from, and leaves it as it was', _keeps)
check('back hands on its grad times each slope, and adds it to what is there', _adds, [15, 6])
check('order lists every value of (2 * -3 + 10) * 5 once, each after what it was made from', _in_order)
check('order lists a value used in two places once', _used_twice, 3)
check('in a * a + a and in a + a * a, order lists the product after a', _shared_after)
check('order tells values apart by which they are: 2 * 3 + 1 * 6 has seven', lambda: len(order(Value(2).mul(Value(3)).add(Value(1).mul(Value(6))))), 7)
check('backward gives the last value a grad of 1', _last_grad, 1)
check('in 2 * 3 + 1 * 6 the grads of the four numbers are 3, 2, 6 and 1', _four_grads, [3, 2, 6, 1])
check('with u = x * x, the grad of x in u + u is 12 at 3', lambda: _runs(1), [12])
check('backward run three times on that same sum gives 12 each time', lambda: _runs(3), [12, 12, 12])
check('a grad left over from before does not count: backward starts each from 0', _left_over, [-3, 2, 1])
check('the grad of x in bend(x * x + -2 * x) is 4 at 3, 0 at 1 and -4 at -1', lambda: [_bent_grad(at) for at in [3, 1, -1]], [4, 0, -4])
```
```done
That is the whole engine, and you wrote it with nothing to copy from. Libraries that train networks do these four jobs too, under other names.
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


# bend(x * x + -2 * x): x is used three times, and there is a bend.
def bent(x):
    return x.mul(x).add(Value(-2).mul(x)).bend()


# Its grad at one x after another, from the engine and by trying on both sides of x.
little = 0.0001
for i in range(12):
    at = -1.75 + i / 2
    x = Value(at)
    out = bent(x)
    backward(out)
    above, below = bent(Value(at + little)).data, bent(Value(at - little)).data
    tried = round((above - below) / (2 * little), 3)
    print('@line engine/bend(x*x-2x)', at, out.data)
    print('@line engine/grad-from-the-engine', at, x.grad)
    print('@line engine/grad-by-trying', at, tried)
    if abs(at) % 1 == 0.25:
        print(f'x {at:g}  gives {out.data:g}  engine {x.grad:g}  tried {tried:g}')
```
```python fails a-plain-stack-turned-round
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
    seen = {last}
    stack = [last]
    while stack:
        value = stack.pop()
        listed.append(value)
        for one in value.made_from:
            if one not in seen:
                seen.add(one)
                stack.append(one)
    return listed[::-1]


def backward(last):
    listed = order(last)
    for value in listed:
        value.grad = 0
    last.grad = 1
    for value in reversed(listed):
        value.back()
```

## Steps made of steps
In part 1, `sub` needed slopes of its own. It need not have. `a - b` can be written with an add and a multiply, and the engine already knows the slopes of both.

A step made of steps the engine knows needs no slopes of its own: the engine finds them by itself, through the steps it is made of.

> **Then.** Write `neg`, `sub` and `square` from `add`, `mul` and `Value(...)` alone, with no slopes of their own. Then see that the engine finds the grads of `(a - b)` squared.

```python start made.py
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

    # Each of these three is made of add and mul. Those take a value, and stop at a plain number.
    def neg(self):
        return Value(0)  # placeholder: replace this line

    def sub(self, other):
        return Value(0)  # placeholder: replace this line

    def square(self):
        return Value(0)  # placeholder: replace this line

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


a = Value(5)
b = Value(2)
out = a.sub(b).square()
backward(out)
print('(5 - 2) squared is', out.data, '  the grads of a and b:', a.grad, b.grad)
```
```python tests
# What a sum of these numbers gives, and then the grad of each of them.
def _grads(make, *at):
    given = [Value(one) for one in at]
    out = make(*given)
    backward(out)
    return [out.data, *[one.grad for one in given]]


# Whether a value was given, or has the slopes that add or mul gives it.
def _by_add_or_mul(one):
    if not one.made_from:
        return True
    if one.how not in ('+', '*') or len(one.made_from) != 2:
        return False
    p, q = one.made_from
    return [*one.slopes] == ([1, 1] if one.how == '+' else [q.data, p.data])


# Those of the three that did not go through add and mul all the way.
def _of_their_own():
    p, q = Value(3), Value(7)
    three = {'neg': p.neg(), 'sub': p.sub(q), 'square': p.square()}
    return [name for name, out in three.items() if not out.made_from or not all(_by_add_or_mul(one) for one in order(out))]


check('-(4) is -4, and its grad is -1', lambda: _grads(lambda p: p.neg(), 4), [-4, -1])
check('6 - 2 is 4, and the grads are 1 and -1', lambda: _grads(lambda p, q: p.sub(q), 6, 2), [4, 1, -1])
check('3 squared is 9, and its grad is 6', lambda: _grads(lambda p: p.square(), 3), [9, 6])
check('(5 - 2) squared: the grads of a and b', lambda: _grads(lambda p, q: p.sub(q).square(), 5, 2)[1:], [6, -6])
check('those with slopes of their own, and not made by add and mul: none', _of_their_own, [])
```
```done
Three new steps and no new slope. Libraries for deep learning are built so: a few hundred steps with slopes of their own, and everything else made of them.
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

    def neg(self):
        return self.mul(Value(-1))

    def sub(self, other):
        return self.add(other.neg())

    def square(self):
        return self.mul(self)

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
```
```python answer other-ways-round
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

    def neg(self):
        return self.add(Value(-2).mul(self))

    def sub(self, other):
        return other.add(self.neg()).neg()

    def square(self):
        return self.mul(self)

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
```
```python fails add-copied-with-slopes-of-its-own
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

    def neg(self):
        return self.mul(Value(-1))

    def sub(self, other):
        return Value(self.data - other.data, [self, other], '+', [1, -1])

    def square(self):
        return self.mul(self)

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
```
