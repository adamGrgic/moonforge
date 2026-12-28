workspace: dsa | Data structures and algorithms
project: dsa6 | 6 · Trees and heaps

# A tree, and how to think of it
## Ask the sides
A **tree** is a node with smaller trees under it. That sentence is also how to work with one: solve it for the smaller trees, and put the answers together.

How high is a tree? An empty one is 0 high. Any other is **one more than the higher of its two sides**. That is the whole program.

So `height` calls itself for each side, which is called **recursion**. Do not follow it down in your head. Trust that it is right for the sides, and ask only what this one node has to add.

```diagram
title: The tree of the lesson, each node with its height: one more than the higher of its two sides, and a missing side is 0
n8(8: height 3):::0 --> n3(3: height 2):::1
n8 --> n10(10: height 1):::2
n3 --> n1(1: height 1):::2
n3 --> n6(6: height 1):::2
```

**In practice.** Folders are a tree too, with any number of branches. What a folder holds is its own files, and what each folder in it holds. The command `du` adds up the space on a disk so.

> **Try it.** Write `height(tree)`, and `count(tree)` in the same way: how many nodes there are.

```python start tree.py
class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def height(tree):
    return 0


def count(tree):
    return 0


#       8
#     3   10
#    1 6
t = Tree(8, Tree(3, Tree(1), Tree(6)), Tree(10))
print('height', height(t), 'and', count(t), 'nodes')
```
```python tests
check('an empty tree', lambda: (height(None), count(None)), (0, 0))
check('one node', lambda: (height(Tree(1)), count(Tree(1))), (1, 1))
check('five nodes', lambda: (height(t), count(t)), (3, 5))
check('a long thin one', lambda: (height(Tree(1, None, Tree(2, None, Tree(3)))), count(Tree(1, None, Tree(2, None, Tree(3))))), (3, 3))
```
```done
Two lines each. Most questions about trees have this shape.
```
```python answer
class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def height(tree):
    return 1 + max(height(tree.left), height(tree.right)) if tree else 0


def count(tree):
    return 1 + count(tree.left) + count(tree.right) if tree else 0


t = Tree(8, Tree(3, Tree(1), Tree(6)), Tree(10))
```

## The longest way through
How far apart are the two nodes furthest from each other, counted in links? For the tree of the lesson it is 3: from 1 up to 8 and down to 10.

It is tempting to say: the height of the left side plus the height of the right. But the longest way need not pass the root. In a tree whose left side is long and wide, it lies wholly in there.

So each node gives back **two** answers: its height, and the longest way found anywhere below it.

> **Then.** Write `longest(tree)`. A tree of one node has a longest way of 0.

```python start longest.py on
def longest(tree):
    return 0


lopsided = Tree(1, Tree(2, Tree(3, Tree(4)), Tree(5, None, Tree(6, None, Tree(7)))))
print(longest(t), longest(lopsided))
```
```python tests
check('the lesson\'s tree', lambda: longest(t), 3)
check('one node, and none', lambda: (longest(Tree(1)), longest(None)), (0, 0))
check('away from the root', lambda: longest(Tree(1, Tree(2, Tree(3, Tree(4)), Tree(5, None, Tree(6, None, Tree(7)))))), 5)
check('away from the root, on the right', lambda: longest(Tree(1, None, Tree(2, Tree(3, Tree(4)), Tree(5, None, Tree(6, None, Tree(7)))))), 5)
check('a chain', lambda: longest(Tree(1, Tree(2, Tree(3)))), 2)
```
```done
Give back more than you are asked for, when the node above needs it. Here it was the height beside the answer.
```
```python answer
class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def height(tree):
    return 1 + max(height(tree.left), height(tree.right)) if tree else 0


def count(tree):
    return 1 + count(tree.left) + count(tree.right) if tree else 0


t = Tree(8, Tree(3, Tree(1), Tree(6)), Tree(10))


def both(tree):
    """The height, and the longest way below."""
    if tree is None:
        return 0, 0
    left, left_best = both(tree.left)
    right, right_best = both(tree.right)
    return 1 + max(left, right), max(left + right, left_best, right_best)


def longest(tree):
    return both(tree)[1]
```

## Read it, then say
Two more functions of the same shape. Read each, and say what it gives back for the lesson's tree, before you run it.

```
      8
    3   10
   1 6
```

- `depths` is handed how deep it is, and adds what comes back.
- `ends` gives back a node's own value only in one case.

> **Then.** Write your answers in `SAYS`. Then run it.

```python start read.py
class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def depths(tree, deep=0):
    if tree is None:
        return 0
    return deep + depths(tree.left, deep + 1) + depths(tree.right, deep + 1)


def ends(tree):
    if tree is None:
        return []
    if tree.left is None and tree.right is None:
        return [tree.value]
    return ends(tree.left) + ends(tree.right)


t = Tree(8, Tree(3, Tree(1), Tree(6)), Tree(10))
SAYS = {'depths': None, 'ends': None}

print(depths(t), ends(t))
```
```python tests
check('depths', lambda: SAYS['depths'], depths(t))
check('ends', lambda: SAYS['ends'], ends(t))
```
```done
6, the depths of all added up, and [1, 6, 10], the nodes with no children, from left to right. What comes down is how deep; what goes up is the answer.
```
```python answer
class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def depths(tree, deep=0):
    if tree is None:
        return 0
    return deep + depths(tree.left, deep + 1) + depths(tree.right, deep + 1)


def ends(tree):
    if tree is None:
        return []
    if tree.left is None and tree.right is None:
        return [tree.value]
    return ends(tree.left) + ends(tree.right)


t = Tree(8, Tree(3, Tree(1), Tree(6)), Tree(10))
SAYS = {'depths': 6, 'ends': [1, 6, 10]}
```

# Ways to walk through it
## Four orders
In which order should the nodes be visited? Three ways go down one side whole before the other:

- **before**: the node, left, right. To copy a tree.
- **between**: left, the node, right. In a search tree, the next lesson, this comes out sorted.
- **after**: left, right, the node. To add up or delete from below.

A fourth goes **level by level**, as you read a page. It needs a queue: take one out, put its children in.

Choose a way, and step it: the nodes light up in the order that way visits them, and the list below grows.

```sim
// The four ways to walk a tree: before, between, after and level by level. The nodes light in the order each way visits them; between, a search tree comes out sorted.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'way', kind: 'choice', default: 'between', options: ['before', 'between', 'after', 'levels'], says: 'Which walk' }],
        measures: [{ name: 'seen' }],
      },
      init(params) {
        const orders = { before: [8, 3, 1, 6, 10, 14], between: [1, 3, 6, 8, 10, 14], after: [1, 6, 3, 14, 10, 8], levels: [8, 3, 10, 1, 6, 14] };
        return { way: params.way, order: orders[params.way], seen: 0 };
      },
      step: (state) => (state.seen < state.order.length ? { ...state, seen: state.seen + 1 } : state),
      measures: (state) => ({ seen: state.seen }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const place = { 1: [0, 2], 3: [1, 1], 6: [2, 2], 8: [3, 0], 10: [4, 1], 14: [5, 2] };
        const up = { 3: 8, 10: 8, 1: 3, 6: 3, 14: 10 };
        const at = (value) => [40 + (place[value][0] * (view.width - 80)) / 5, 40 + place[value][1] * ((view.height - 110) / 2)];
        c.strokeStyle = view.look.dim;
        for (const [child, parent] of Object.entries(up)) {
          const [x1, y1] = at(Number(child));
          const [x2, y2] = at(parent);
          c.beginPath();
          c.moveTo(x1, y1);
          c.lineTo(x2, y2);
          c.stroke();
        }
        const shown = state.order.slice(0, state.seen);
        c.font = '14px sans-serif';
        for (const value of [1, 3, 6, 8, 10, 14]) {
          const [x, y] = at(value);
          const when = shown.indexOf(value);
          c.fillStyle = when === state.seen - 1 ? view.look.accent : when >= 0 ? view.look.inks[0] : view.look.faint;
          c.beginPath();
          c.arc(x, y, 18, 0, 2 * Math.PI);
          c.fill();
          c.fillStyle = view.look.ground;
          c.fillText(String(value), x - (value > 9 ? 8 : 4), y + 5);
        }
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`${state.way}: ${shown.join(', ')}`, 20, view.height - 16);
      },
      says: (state) => `${state.way}: ${state.order.slice(0, state.seen).join(', ')}.`,
    },
  },
  { title: 'Four ways to walk', steps: 6, rate: 1 },
);
```

**In practice.** Python turns a program into a tree before it runs it, called an abstract syntax tree. For 2 + 3 × 4, the plus is at the top and the times below it. Both sides of a sign are worked out before the sign itself.

> **Try it.** Write `between(tree)` with recursion, and `levels(tree)` with a queue. Both give a list of values.

```python start walk.py
from collections import deque


class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def between(tree):
    return []


def levels(tree):
    out = []
    waiting = deque([tree] if tree else [])
    # take one from the front, note it, and put its children at the end
    return out


t = Tree(8, Tree(3, Tree(1), Tree(6)), Tree(10, None, Tree(14)))
print(between(t), levels(t))
```
```python tests
check('between', lambda: between(t), [1, 3, 6, 8, 10, 14])
check('between, in a tree that is not in order', lambda: between(Tree(1, Tree(3), Tree(2))), [3, 1, 2])
check('level by level', lambda: levels(t), [8, 3, 10, 1, 6, 14])
check('an empty tree', lambda: (between(None), levels(None)), ([], []))
```
```done
A queue goes wide, a stack (or recursion) goes deep. That is all the difference, and it is the same in graphs.
```
```python answer
from collections import deque


class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def between(tree):
    return between(tree.left) + [tree.value] + between(tree.right) if tree else []


def levels(tree):
    out = []
    waiting = deque([tree] if tree else [])
    while waiting:
        one = waiting.popleft()
        out.append(one.value)
        waiting.extend(side for side in (one.left, one.right) if side)
    return out


t = Tree(8, Tree(3, Tree(1), Tree(6)), Tree(10, None, Tree(14)))
```

## Deep, with a pile of your own
Recursion keeps its own pile: the calls not yet finished. Python allows about a thousand of them. A tree 5,000 deep breaks it.

So walk **before** with a pile you keep yourself. Take one off the top, note it, and put its children on.

- The pile gives back last what went on first. Which child must go on first, so that left comes out before right?

> **Then.** Write `before(tree)` with a list as the pile, and no recursion.

```python start pile.py
class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def before(tree):
    out = []
    pile = [tree] if tree else []
    return out


t = Tree(8, Tree(3, Tree(1), Tree(6)), Tree(10, None, Tree(14)))
deep = None
for value in range(5000):
    deep = Tree(value, deep)
print(before(t), len(before(deep)))
```
```python tests
check('before', lambda: before(t), [8, 3, 1, 6, 10, 14])
check('an empty tree', lambda: before(None), [])
check('5,000 deep', lambda: before(deep), list(range(4999, -1, -1)))
```
```done
Right on first, so left comes off first. Any recursion can be written so, with the pile in plain sight.
```
```python answer
class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def before(tree):
    out = []
    pile = [tree] if tree else []
    while pile:
        one = pile.pop()
        out.append(one.value)
        if one.right:
            pile.append(one.right)
        if one.left:
            pile.append(one.left)
    return out


t = Tree(8, Tree(3, Tree(1), Tree(6)), Tree(10, None, Tree(14)))
deep = None
for value in range(5000):
    deep = Tree(value, deep)
```

## One tree from two walks
One walk alone does not say what the tree was. Two walks do, if one of them is **between** and no value comes twice.

The first value of **before** is the root. Find it in **between**: what lies left of it there is the left side, and what lies right is the right side. Do the same for each side.

```
before   5 2 1 4 3 8 9
between  1 2 3 4 5 8 9
```

> **Then.** Draw the tree on paper. Write its level-by-level walk in `LEVELS`, and run it.

```python start rebuild.py
BEFORE = [5, 2, 1, 4, 3, 8, 9]
BETWEEN = [1, 2, 3, 4, 5, 8, 9]

LEVELS = []

print('you said', LEVELS)
```
```python tests
def rebuilt(before, between):
    if not before:
        return None
    at = between.index(before[0])
    return (before[0], rebuilt(before[1:at + 1], between[:at]), rebuilt(before[at + 1:], between[at + 1:]))
def walked(tree):
    out, level = [], [tree] if tree else []
    while level:
        out += [one[0] for one in level]
        level = [side for one in level for side in one[1:] if side]
    return out
check('level by level', lambda: LEVELS, walked(rebuilt(BEFORE, BETWEEN)))
```
```done
5 at the top, 2 and 8 under it, then 1, 4 and 9, and 3 under the 4. Rebuilding is a short recursion of its own, if you would like to write it.
```
```python answer
BEFORE = [5, 2, 1, 4, 3, 8, 9]
BETWEEN = [1, 2, 3, 4, 5, 8, 9]

LEVELS = [5, 2, 8, 1, 4, 9, 3]
```

# A tree that is searched
## Smaller left, larger right
In a **search tree** everything to the left of a node is smaller, and everything to the right is larger. So finding is binary search, one step down each time.

Unlike a sorted list, putting one in is as cheap as finding its place. Keep what `put` gives back for a side: it is the node's new side.

There is a catch: put in 1, 2, 3, 4, 5 in that order, and it becomes a chain. The chart in Output compares the height for numbers in order with the height for shuffled ones.

Step it: each value is put in where its way down ends. Shuffled, the tree stays low; in order, every value goes right, and it is a chain.

```sim
// A search tree built one value at a time: each goes left of larger nodes and right of smaller ones. Shuffled values make a low tree; values in order make a chain.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'size', kind: 'number', default: 15, range: [3, 31, 1], says: 'How many values are put in' },
          { name: 'order', kind: 'choice', default: 'shuffled', options: ['shuffled', 'in order'], says: 'The order they come in' },
        ],
        measures: [{ name: 'height' }],
      },
      init(params, seed) {
        const values = Array.from({ length: params.size }, (_, at) => at + 1);
        let random = seed;
        if (params.order === 'shuffled') {
          for (let at = values.length - 1; at > 0; at -= 1) {
            const [one, next] = drawn(random);
            random = next;
            const other = Math.floor(one * (at + 1));
            [values[at], values[other]] = [values[other], values[at]];
          }
        }
        return { values, put: 0, depth: {}, up: {}, height: 0 };
      },
      step(state) {
        if (state.put >= state.values.length) return state;
        const value = state.values[state.put];
        const inside = state.values.slice(0, state.put);
        let parent = null;
        let depth = 0;
        let lower = -Infinity;
        let upper = Infinity;
        for (;;) {
          const here = inside.find((one) => one > lower && one < upper && (state.up[one] ?? null) === parent);
          if (here === undefined) break;
          parent = here;
          depth += 1;
          if (value < here) upper = here;
          else lower = here;
        }
        return { ...state, put: state.put + 1, depth: { ...state.depth, [value]: depth }, up: { ...state.up, [value]: parent }, height: Math.max(state.height, depth + 1) };
      },
      measures: (state) => ({ height: state.height }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const n = state.values.length;
        const deep = Math.max(1, state.height - 1);
        const at = (value) => [20 + ((value - 1) * (view.width - 40)) / Math.max(1, n - 1), 24 + (state.depth[value] * (view.height - 80)) / deep];
        const inside = state.values.slice(0, state.put);
        c.strokeStyle = view.look.dim;
        for (const value of inside) {
          const parent = state.up[value];
          if (parent === null || parent === undefined) continue;
          const [x1, y1] = at(value);
          const [x2, y2] = at(parent);
          c.beginPath();
          c.moveTo(x1, y1);
          c.lineTo(x2, y2);
          c.stroke();
        }
        for (const value of inside) {
          const [x, y] = at(value);
          c.fillStyle = value === state.values[state.put - 1] ? view.look.accent : view.look.inks[0];
          c.beginPath();
          c.arc(x, y, 6, 0, 2 * Math.PI);
          c.fill();
        }
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`${state.put} of ${n} put in; the tree is ${state.height} high`, 20, view.height - 16);
      },
      says: (state) => `${state.put} put in, ${state.height} high.`,
    },
  },
  { title: 'Building a search tree', steps: 31, rate: 3, charts: ['height'] },
);
```

**In practice.** Databases keep search trees on disk, where each step down is slow. So one node holds many keys, often hundreds, and the tree is only a few steps high. It is called a B-tree.

> **Try it.** Write `put(tree, value)`. It gives back the tree with the value in it; one that is there already changes nothing.

```python start search_tree.py
import random


class Tree:
    def __init__(self, value):
        self.value, self.left, self.right = value, None, None


def put(tree, value):
    if tree is None:
        return Tree(value)
    # smaller goes left, larger goes right
    return tree


def height(tree):
    return 1 + max(height(tree.left), height(tree.right)) if tree else 0


for n in range(10, 201, 10):
    for name, values in [('in order', range(n)), ('shuffled', random.sample(range(n), n))]:
        tree = None
        for one in values:
            tree = put(tree, one)
        print('@line height/' + name.replace(' ', '-'), n, height(tree))
```
```python tests
def values(tree):
    return values(tree.left) + [tree.value] + values(tree.right) if tree else []
def made(numbers):
    tree = None
    for one in numbers:
        tree = put(tree, one)
    return tree
check('sorted as it is read', lambda: values(made([5, 2, 8, 1, 9, 3])), [1, 2, 3, 5, 8, 9])
check('its root stays', lambda: made([5, 2, 8]).value, 5)
check('nothing is there twice', lambda: values(made([4, 4, 2, 4])), [2, 4])
check('in order it is a chain', lambda: height(made(range(50))), 50)
```
```done
Real ones turn a few nodes round whenever a side gets too heavy, and stay log n high: red-black and AVL trees.
```
```python answer
class Tree:
    def __init__(self, value):
        self.value, self.left, self.right = value, None, None


def put(tree, value):
    if tree is None:
        return Tree(value)
    if value < tree.value:
        tree.left = put(tree.left, value)
    elif value > tree.value:
        tree.right = put(tree.right, value)
    return tree


def height(tree):
    return 1 + max(height(tree.left), height(tree.right)) if tree else 0
```

## The next one up
What is the smallest value in the tree that is **larger** than x? A calendar asks it for the next meeting after now.

Walk down from the root, as when finding. Each node larger than x might be the answer, so remember it, and go left to look for a smaller one. A node not larger than x cannot be: go right.

When you fall off the tree, the last one remembered is the answer.

> **Then.** Write `next_larger(tree, x)`, or None if nothing is larger.

```python start next_up.py on
def next_larger(tree, x):
    return None


tree = None
for one in [50, 30, 70, 20, 40, 60, 80]:
    tree = put(tree, one)
print(next_larger(tree, 40), next_larger(tree, 45), next_larger(tree, 80))
```
```python tests
def made():
    tree = None
    for one in [50, 30, 70, 20, 40, 60, 80]:
        tree = put(tree, one)
    return tree
check('after a node with nothing right of it', lambda: next_larger(made(), 40), 50)
check('between two', lambda: next_larger(made(), 45), 50)
check('after the root', lambda: next_larger(made(), 50), 60)
check('below them all', lambda: next_larger(made(), 10), 20)
check('after the largest', lambda: next_larger(made(), 80), None)
check('0 is a value too', lambda: next_larger(put(put(put(None, 5), 0), -5), -5), 0)
```
```done
One way down, so it costs the height. A sorted list does the same with a halving; a tree does it and still takes new values cheaply.
```
```python answer
class Tree:
    def __init__(self, value):
        self.value, self.left, self.right = value, None, None


def put(tree, value):
    if tree is None:
        return Tree(value)
    if value < tree.value:
        tree.left = put(tree.left, value)
    elif value > tree.value:
        tree.right = put(tree.right, value)
    return tree


def height(tree):
    return 1 + max(height(tree.left), height(tree.right)) if tree else 0


def next_larger(tree, x):
    best = None
    while tree:
        if tree.value > x:
            best = tree.value
            tree = tree.left
        else:
            tree = tree.right
    return best
```

## Built as low as it can be
When all the values are known ahead, you need not put them in one by one. Build the tree **low** from the start.

The values are sorted. The middle one is the root: half are smaller, and half are larger. The middle of the left half is the root of the left side, and so on.

A tree of 1,023 nodes can be 10 high, and no lower. The check holds it to that.

> **Then.** Write `low_tree(values)` that way.

```python start low.py
class Tree:
    def __init__(self, value):
        self.value, self.left, self.right = value, None, None


def put(tree, value):
    if tree is None:
        return Tree(value)
    if value < tree.value:
        tree.left = put(tree.left, value)
    elif value > tree.value:
        tree.right = put(tree.right, value)
    return tree


def height(tree):
    return 1 + max(height(tree.left), height(tree.right)) if tree else 0


def low_tree(values):
    """A search tree of sorted values, as low as can be."""
    tree = None
    for one in values:
        tree = put(tree, one)
    return tree


print('500 values, and it is', height(low_tree(list(range(500)))), 'high')
```
```python tests
def values(tree):
    return values(tree.left) + [tree.value] + values(tree.right) if tree else []
check('1,023 values, 10 high', lambda: height(low_tree(list(range(1023)))), 10)
check('1,000 values, 10 high', lambda: height(low_tree(list(range(1000)))), 10)
check('still a search tree', lambda: values(low_tree(list(range(0, 300, 3)))), list(range(0, 300, 3)))
check('no values', lambda: low_tree([]), None)
```
```done
The middle, then the middles of the halves: binary search, built as a tree.
```
```python answer
class Tree:
    def __init__(self, value):
        self.value, self.left, self.right = value, None, None


def height(tree):
    return 1 + max(height(tree.left), height(tree.right)) if tree else 0


def low_tree(values):
    if not values:
        return None
    middle = len(values) // 2
    tree = Tree(values[middle])
    tree.left = low_tree(values[:middle])
    tree.right = low_tree(values[middle + 1:])
    return tree
```

# Is it one at all?
## A check that is too simple
Is this a search tree? It is tempting to check that each left child is smaller and each right child larger. That is **wrong**:

```diagram
title: Not a search tree: each child is on the right side of its parent, but the 4 is right of the 5 and smaller than it
n5(5):::0 -- left --> n3(3):::0
n5 -- right --> n8(8):::0
n8 -- left --> n4(4: right of 5, but smaller):::5
```

Every node has to lie between limits that come from **all** nodes above it. Going left, the node becomes the upper limit. Going right, it becomes the lower one.

**In practice.** A damaged tree does not complain: a search goes the wrong way, and misses what is there. So the database SQLite can examine its own trees, also for keys out of order. The command is called `integrity_check`.

> **Try it.** Write `sound(tree, low, high)`: whether every value lies between the limits, without touching them. At the top there are no limits yet, so they begin as minus infinity and infinity.

```python start sound.py
class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def sound(tree, low=float('-inf'), high=float('inf')):
    return True


good = Tree(5, Tree(3), Tree(8, Tree(6), Tree(9)))
bad = Tree(5, Tree(3), Tree(8, Tree(4), Tree(9)))
print(sound(good), sound(bad))
```
```python tests
check('a good one', lambda: sound(good), True)
check('a 4 right of the 5', lambda: sound(bad), False)
check('a 7 left of the 5', lambda: sound(Tree(5, Tree(3, None, Tree(7)), Tree(8))), False)
check('the same twice', lambda: sound(Tree(5, Tree(5))), False)
check('the same twice, on the right', lambda: sound(Tree(5, None, Tree(5))), False)
check('an empty one', lambda: sound(None), True)
```
```done
What a node must know comes down to it from above, and the answer goes back up.
```
```python answer
class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def sound(tree, low=float('-inf'), high=float('inf')):
    if tree is None:
        return True
    return low < tree.value < high and sound(tree.left, low, tree.value) and sound(tree.right, tree.value, high)


good = Tree(5, Tree(3), Tree(8, Tree(6), Tree(9)))
bad = Tree(5, Tree(3), Tree(8, Tree(4), Tree(9)))
```

## Or walk it between
There is a second way to tell. Walked **between**, a search tree gives its values sorted. So walk it, and see that each value is larger than the one before.

No limits are carried down. What you keep is one number: the last value seen.

It has to outlast the calls, so set `last` in `rising`, and let a function written inside `rising` do the walk. That one may change it after a line `nonlocal last`. A pile of your own does without.

> **Then.** Write `rising(tree)` that way, keeping only the last value seen, and stopping at the first that is not larger.

```python start rising.py
class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def rising(tree):
    return True


good = Tree(5, Tree(3), Tree(8, Tree(6), Tree(9)))
bad = Tree(5, Tree(3), Tree(8, Tree(4), Tree(9)))
print(rising(good), rising(bad))
```
```python tests
check('a good one', lambda: rising(good), True)
check('a 4 right of the 5', lambda: rising(bad), False)
check('the same twice', lambda: rising(Tree(5, Tree(5))), False)
check('a deep wrong one', lambda: rising(Tree(10, Tree(5, None, Tree(7, None, Tree(12))), Tree(15))), False)
check('numbers below 0', lambda: rising(Tree(-3, Tree(-5), Tree(0))), True)
check('a -1 right of the 0', lambda: rising(Tree(0, None, Tree(-1))), False)
check('an empty one', lambda: rising(None), True)
class Later:
    left = right = None
    seen = 0
    @property
    def value(self):
        Later.seen += 1
        return 99
check('it stops at the first that is not larger', lambda: rising(Tree(5, Tree(5), Later())) is False and Later.seen == 0)
```
```done
Two ways to the same answer: limits from above, or the order of a walk. The second also says where it first goes wrong.
```
```python answer
class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def rising(tree):
    last = None

    def walk(node):
        nonlocal last
        if node is None:
            return True
        if not walk(node.left):
            return False
        if last is not None and node.value <= last:
            return False
        last = node.value
        return walk(node.right)

    return walk(tree)


good = Tree(5, Tree(3), Tree(8, Tree(6), Tree(9)))
bad = Tree(5, Tree(3), Tree(8, Tree(4), Tree(9)))
```

## Two that changed places
A search tree was sound, until somebody swapped **two values** by mistake. Which two?

Walk it between. Where the values were sorted, now somewhere they fall. If the two were neighbours, there is one fall. If not, there are two.

- With one fall, the two are either side of it.
- With two, the larger is just before the first fall, and the smaller just after the second.

> **Then.** Write `swapped(tree)`: the two values, the smaller first.

```python start swapped.py
class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def low(values):
    if not values:
        return None
    m = len(values) // 2
    return Tree(values[m], low(values[:m]), low(values[m + 1:]))


def between(tree):
    return between(tree.left) + [tree.value] + between(tree.right) if tree else []


def swapped(tree):
    return None


print(between(low([1, 6, 3, 4, 5, 2, 7])), swapped(low([1, 6, 3, 4, 5, 2, 7])))
```
```python tests
def swapped_as_pair(values):
    found = swapped(low(values))
    return tuple(found) if isinstance(found, list) else found
check('far apart', lambda: swapped_as_pair([1, 6, 3, 4, 5, 2, 7]), (2, 6))
check('neighbours', lambda: swapped_as_pair([1, 2, 4, 3, 5]), (3, 4))
check('the first and the last', lambda: swapped_as_pair([9, 2, 3, 4, 5, 6, 7, 8, 1]), (1, 9))
check('two of two', lambda: swapped_as_pair([2, 1]), (1, 2))
```
```done
A fall in a sorted walk is a fingerprint. Swap the two back, and the tree is sound again, with no node moved.
```
```python answer
class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def low(values):
    if not values:
        return None
    m = len(values) // 2
    return Tree(values[m], low(values[:m]), low(values[m + 1:]))


def between(tree):
    return between(tree.left) + [tree.value] + between(tree.right) if tree else []


def swapped(tree):
    values = between(tree)
    falls = [i for i in range(len(values) - 1) if values[i] > values[i + 1]]
    if not falls:
        return None
    return (values[falls[-1] + 1], values[falls[0]])
```
```python answer a-list
class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def low(values):
    if not values:
        return None
    m = len(values) // 2
    return Tree(values[m], low(values[:m]), low(values[m + 1:]))


def between(tree):
    return between(tree.left) + [tree.value] + between(tree.right) if tree else []


def swapped(tree):
    values = between(tree)
    return [one for one, right in sorted(zip(values, sorted(values))) if one != right]
```

# A heap
## The smallest on top
Often only the smallest matters: the next job, the nearest place. A **heap** keeps the smallest at the top, and is content with that.

It is a tree that needs no links, since it lies in a list. The children of place `i` are at `2i + 1` and `2i + 2`, its parent at `(i - 1) // 2`.

Run the example: it draws a heap of ten as the tree it stands for, and says the children of each place.

```python example layout.py
heap = [1, 3, 2, 7, 5, 8, 9, 10, 12, 6]

level, at = 0, 0
while at < len(heap):
    width = 2 ** level
    print('   ' * (3 - level), *heap[at:at + width])
    at, level = at + width, level + 1

for i in range(len(heap)):
    children = [heap[c] for c in (2 * i + 1, 2 * i + 2) if c < len(heap)]
    print(f'place {i} holds {heap[i]}, and its children hold {children}')
```

## What a heap promises
No parent is larger than its children, and nothing more is promised: 6, at the bottom, is smaller than 7 and 8 a level above it.

<!-- cell -->

## Up, and down
- **Put**: at the end, then up while it is smaller than its parent. The top, at place 0, has no parent.
- **Take**: the first. The last one comes in its place, then sinks while a child is smaller.

Both take O(log n).

In `take`, `min` is handed a function as its `key`, and goes by what that gives. So it finds the place that holds the smallest number, and not the smallest place.

Step it: each new number goes in at the end, and swaps up past every parent that is larger. The smallest so far always comes to the top.

```sim
// A heap filling: each number is put in at the end of the list, the next place in the tree, and swaps up while its parent is larger. Watch the smallest rise to the top.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'size', kind: 'number', default: 15, range: [2, 31, 1], says: 'How many numbers are put in' }],
        measures: [{ name: 'swaps' }],
      },
      init: (params, seed) => ({ size: params.size, heap: [], at: -1, swaps: 0, random: seed }),
      step(state) {
        const heap = [...state.heap];
        const up = Math.floor((state.at - 1) / 2);
        if (state.at > 0 && heap[state.at] < heap[up]) {
          [heap[state.at], heap[up]] = [heap[up], heap[state.at]];
          return { ...state, heap, at: up, swaps: state.swaps + 1 };
        }
        if (heap.length >= state.size) return { ...state, at: -1 };
        const [one, random] = drawn(state.random);
        heap.push(1 + Math.floor(one * 99));
        return { ...state, heap, at: heap.length - 1, random };
      },
      measures: (state) => ({ swaps: state.swaps }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone a long list takes one more line, and the tree leaves room for it.
        const under = view.width < 400 ? 113 : 98;
        const spot = (i) => {
          const level = Math.floor(Math.log2(i + 1));
          const across = i + 1 - 2 ** level;
          return [((across + 0.5) * view.width) / 2 ** level, 30 + level * ((view.height - under) / 4)];
        };
        c.strokeStyle = view.look.dim;
        for (let i = 1; i < state.heap.length; i += 1) {
          const [x1, y1] = spot(i);
          const [x2, y2] = spot(Math.floor((i - 1) / 2));
          c.beginPath();
          c.moveTo(x1, y1);
          c.lineTo(x2, y2);
          c.stroke();
        }
        c.font = '12px sans-serif';
        state.heap.forEach((value, i) => {
          const [x, y] = spot(i);
          c.fillStyle = i === state.at ? view.look.accent : i === 0 ? view.look.tints.green : view.look.inks[0];
          c.beginPath();
          c.arc(x, y, 14, 0, 2 * Math.PI);
          c.fill();
          c.fillStyle = view.look.ground;
          c.fillText(String(value), x - (value > 9 ? 7 : 4), y + 4);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const lines = [`${state.heap.length} in the heap, ${state.swaps} swaps up; the list is`, ''];
        for (const value of state.heap) {
          const longer = `${lines.at(-1)} ${value}`.trim();
          if (c.measureText(longer).width > view.width - 24) lines.push(String(value));
          else lines[lines.length - 1] = longer;
        }
        lines.forEach((line, at) => c.fillText(line, 12, view.height - 10 - 15 * (lines.length - 1 - at)));
      },
      says: (state) => `${state.heap.length} in the heap; the top is ${state.heap[0] ?? 'nothing'}.`,
    },
  },
  { title: 'A heap filling', steps: 60, rate: 4 },
);
```

**In practice.** A simulation of a factory can keep all that is still to happen in a heap, by time. It takes the earliest, moves its clock there, and puts in what follows from it. This is called discrete-event simulation.

> **Try it.** `take` is written. Write `put`.

```python start heap.py
def put(heap, value):
    heap.append(value)
    at = len(heap) - 1
    # while it is smaller than its parent: swap them, and go up
    print('@bars heap', heap, at)


def take(heap):
    top, last = heap[0], heap.pop()
    if heap:
        heap[0], at = last, 0
        while True:
            children = [i for i in (2 * at + 1, 2 * at + 2) if i < len(heap)]
            least = min([at] + children, key=lambda i: heap[i])
            if least == at:
                break
            heap[at], heap[least] = heap[least], heap[at]
            at = least
    return top


heap = []
for one in [5, 9, 3, 7, 1, 8]:
    put(heap, one)
print([take(heap) for _ in range(len(heap))])
```
```python tests
def through(numbers):
    h = []
    for one in numbers:
        put(h, one)
    return [take(h) for _ in range(len(numbers))]
def top():
    h = []
    for one in [5, 9, 3, 7, 1, 8]:
        put(h, one)
    return h[0]
check('the smallest is at the top', top, 1)
check('they come out in order', lambda: through([5, 9, 3, 7, 1, 8]), [1, 3, 5, 7, 8, 9])
import random
random.seed(1)
some = [random.randrange(1000) for _ in range(300)]
check('300 of them', lambda: through(some) == sorted(some))
```
```done
Put all in and take all out, and you have sorted: heapsort. Python's own heap is the module `heapq`.
```
```python answer
def put(heap, value):
    heap.append(value)
    at = len(heap) - 1
    while at > 0 and heap[at] < heap[(at - 1) // 2]:
        up = (at - 1) // 2
        heap[at], heap[up] = heap[up], heap[at]
        at = up


def take(heap):
    top, last = heap[0], heap.pop()
    if heap:
        heap[0], at = last, 0
        while True:
            children = [i for i in (2 * at + 1, 2 * at + 2) if i < len(heap)]
            least = min([at] + children, key=lambda i: heap[i])
            if least == at:
                break
            heap[at], heap[least] = heap[least], heap[at]
            at = least
    return top
```
```python answer the-picture-left-in
def put(heap, value):
    heap.append(value)
    at = len(heap) - 1
    while at > 0 and heap[at] < heap[(at - 1) // 2]:
        up = (at - 1) // 2
        heap[at], heap[up] = heap[up], heap[at]
        at = up
    print('@bars heap', heap, at)


def take(heap):
    top, last = heap[0], heap.pop()
    if heap:
        heap[0], at = last, 0
        while True:
            children = [i for i in (2 * at + 1, 2 * at + 2) if i < len(heap)]
            least = min([at] + children, key=lambda i: heap[i])
            if least == at:
                break
            heap[at], heap[least] = heap[least], heap[at]
            at = least
    return top
```

## A whole list at once
To make a heap of a list you already have, you could `put` each one: n log n. There is a quicker way.

Leave the list where it is. The second half have no children: they are **leaves**, and a leaf is a heap of one. Walk back from the last parent, `n // 2 - 1`, to the root, and let each one **sink**.

Most nodes are near the bottom, and have little room to sink. Added up, that is fewer swaps than there are nodes: O(n).

> **Then.** Write `heapify(a)` with `sink`. It changes `a` itself, and gives back how many swaps it made.

```python start heapify.py
def sink(heap, at):
    """Lets heap[at] sink while a child is smaller. Gives back how many swaps it made."""
    swaps = 0
    while True:
        children = [i for i in (2 * at + 1, 2 * at + 2) if i < len(heap)]
        least = min([at] + children, key=lambda i: heap[i])
        if least == at:
            return swaps
        heap[at], heap[least] = heap[least], heap[at]
        at, swaps = least, swaps + 1


def heapify(a):
    return 0


a = [9, 8, 7, 6, 5, 4, 3, 2, 1]
print(heapify(a), 'swaps:', a)
```
```python tests
def is_heap(h):
    return all(h[(i - 1) // 2] <= h[i] for i in range(1, len(h)))
def made(a):
    swaps = heapify(a)
    return is_heap(a), swaps
check('nine the wrong way round', lambda: made([9, 8, 7, 6, 5, 4, 3, 2, 1])[0], True)
check('how many swaps that made', lambda: made([9, 8, 7, 6, 5, 4, 3, 2, 1])[1], 7)
check('none, and one', lambda: (made([])[0], made([4])[0]), (True, True))
import random
check('a thousand at random', lambda: made([random.randrange(100) for _ in range(1000)])[0], True)
def few():
    a = list(range(10_000, 0, -1))
    same = a
    swaps = heapify(a)
    return same is a and is_heap(a) and 0 < swaps < 10_000
check('10,000 in fewer than 10,000 swaps', few)
```
```done
Putting those 10,000 in one by one takes 113,631 swaps. Sinking from the bottom up takes 9,992: fewer than one a node.
```
```python answer
def sink(heap, at):
    swaps = 0
    while True:
        children = [i for i in (2 * at + 1, 2 * at + 2) if i < len(heap)]
        least = min([at] + children, key=lambda i: heap[i])
        if least == at:
            return swaps
        heap[at], heap[least] = heap[least], heap[at]
        at, swaps = least, swaps + 1


def heapify(a):
    swaps = 0
    for at in range(len(a) // 2 - 1, -1, -1):
        swaps += sink(a, at)
    return swaps
```

## Take, by hand
Follow `take` on paper, twice, from this heap:

```
heap = [1, 3, 2, 7, 5, 8, 9]
```

Draw it as a tree first: 1 at the top, 3 and 2 under it, and so on. Then take the top. The last one goes up in its place, and sinks, each time towards the **smaller** child.

> **Then.** Write the list as it is after the first take and after the second in `AFTER`. Then run it.

```python start by_hand.py
AFTER = {1: None, 2: None}

print('after one take you said', AFTER[1], ', and after two', AFTER[2])
```
```python tests
def take(heap):
    top, last = heap[0], heap.pop()
    if heap:
        heap[0], at = last, 0
        while True:
            children = [i for i in (2 * at + 1, 2 * at + 2) if i < len(heap)]
            least = min([at] + children, key=lambda i: heap[i])
            if least == at:
                break
            heap[at], heap[least] = heap[least], heap[at]
            at = least
    return top
def went():
    h = [1, 3, 2, 7, 5, 8, 9]
    take(h)
    one = list(h)
    take(h)
    return one, list(h)
check('after one take', lambda: AFTER[1], went()[0])
check('after two', lambda: AFTER[2], went()[1])
```
```done
The 9 goes to the top and sinks past the 2 and then the 8. A take touches one way down, and leaves the rest as it was.
```
```python answer
AFTER = {1: [2, 3, 8, 7, 5, 9], 2: [3, 5, 8, 7, 9]}
```

# The best ten of a stream
## A heap of ten
Numbers come without end, and at any moment you want the ten largest so far. You cannot keep them all.

Keep a heap of **ten**, with the **smallest of the ten on top**. A new number is compared with that one alone. Is it larger? Then it takes its place.

It sounds the wrong way round: a heap of the smallest, for the largest. But the top is the one that has to go next.

For n numbers that is O(n log 10), and room for ten.

Python's heap is a plain list, and `heapq` works on it. `heapq.heappush(heap, one)` puts `one` in. `heapq.heapreplace(heap, one)` takes the top off, and puts `one` in.

```diagram
title: The best k of a stream, kept in a heap of k with the smallest of them on top
next[The next number]:::0 --> few{Fewer than k kept?}:::1
few -- yes --> push[Put it in]:::2
few -- no --> bigger{Larger than the top?}:::1
bigger -- yes --> swap[It takes the top's place]:::3
bigger -- no --> gone(Forgotten):::7
```

**In practice.** Asked for the ten largest orders, a database need not sort them all. PostgreSQL can keep only the best ten as it reads. When it explains how it worked, it calls this a top-N heapsort.

> **Try it.** Write `best(stream, k)`: the k largest, the largest first. Use `heapq.heappush` and `heapq.heapreplace`.

```python start best.py
import heapq


def best(stream, k):
    heap = []
    for one in stream:
        pass        # fewer than k? put it in. Larger than heap[0]? let it take that place.
    return sorted(heap, reverse=True)


print(best([5, 1, 9, 3, 7, 8, 2], 3))
```
```python tests
check('three of seven', lambda: best([5, 1, 9, 3, 7, 8, 2], 3), [9, 8, 7])
check('fewer than asked for', lambda: best([2, 1], 5), [2, 1])
check('the same number twice', lambda: best([5, 1, 5, 3], 2), [5, 5])
def best_keeps_few():
    import tracemalloc
    tracemalloc.start()
    best((i * 7919 % 1000003 for i in range(200000)), 2)
    most = tracemalloc.get_traced_memory()[1]
    tracemalloc.stop()
    return most < 500_000
check('it does not keep them all', best_keeps_few)
check('of 200,000 that nobody keeps', lambda: best((i * 7919 % 1000003 for i in range(200000)), 2), sorted((i * 7919 % 1000003 for i in range(200000)), reverse=True)[:2])
```
```done
Searching for the nearest words or pictures ends this way too: keep the best k, and forget the rest.
```
```python answer
import heapq


def best(stream, k):
    heap = []
    for one in stream:
        if len(heap) < k:
            heapq.heappush(heap, one)
        elif one > heap[0]:
            heapq.heapreplace(heap, one)
    return sorted(heap, reverse=True)
```

## The nearest, the wrong way round
Now the k points nearest to (0, 0), the smallest distances. The same idea turns round: keep k, with the **largest of the k on top**, since that is the one to go.

The heap you have used has the smallest on top. This program forgot that, and gives the wrong points. Run it, and see which it keeps.

The usual cure is a minus sign: put in `-distance`, and the smallest of those is the largest distance.

> **Then.** Mend `nearest`.

```python start nearest.py
import heapq


def nearest(points, k):
    """The k points nearest to (0, 0), the nearest first."""
    heap = []
    for x, y in points:
        far = x * x + y * y
        if len(heap) < k:
            heapq.heappush(heap, (far, x, y))
        elif far < heap[0][0]:
            heapq.heapreplace(heap, (far, x, y))
    return [(x, y) for far, x, y in sorted(heap)]


print(nearest([(3, 3), (5, -1), (-2, 4), (1, 1), (0, 2)], 2))
```
```python tests
check('two of five', lambda: nearest([(3, 3), (5, -1), (-2, 4), (1, 1), (0, 2)], 2), [(1, 1), (0, 2)])
check('one', lambda: nearest([(4, 4), (1, 0), (2, 2)], 1), [(1, 0)])
check('as many as there are', lambda: nearest([(2, 0), (1, 0)], 5), [(1, 0), (2, 0)])
check('the near ones come late', lambda: nearest([(9, 9), (8, 8), (7, 7), (2, 0), (0, 1)], 2), [(0, 1), (2, 0)])
```
```done
The top of the heap is whatever has to go next. For the nearest, that is the furthest of those kept.
```
```python answer
import heapq


def nearest(points, k):
    heap = []
    for x, y in points:
        far = x * x + y * y
        if len(heap) < k:
            heapq.heappush(heap, (-far, x, y))
        elif far < -heap[0][0]:
            heapq.heapreplace(heap, (-far, x, y))
    return [(x, y) for far, x, y in sorted(heap, reverse=True)]
```

## Many sorted lists into one
A thousand sorted lists, from a thousand machines, are to be one sorted list. Which number comes next? The smallest of the thousand **fronts**.

A heap keeps those fronts. Take the smallest, write it out, and put in the next number of the list it came from. Each number goes in and out once: n log k, for k lists.

Keep in the heap, beside each number, which list it came from and its place there.

> **Then.** Write `merged(lists)`.

```python start many.py
import heapq


def merged(lists):
    """The numbers of some sorted lists, as one sorted list."""
    heap = [(one[0], which, 0) for which, one in enumerate(lists) if one]
    heapq.heapify(heap)
    out = []
    return out


print(merged([[1, 4, 7], [2, 5], [0, 9], []]))
```
```python tests
check('four lists', lambda: merged([[1, 4, 7], [2, 5], [0, 9], []]), [0, 1, 2, 4, 5, 7, 9])
check('the same number in two', lambda: merged([[1, 3], [3, 4]]), [1, 3, 3, 4])
check('no lists', lambda: merged([]), [])
check('one list', lambda: merged([[5, 6]]), [5, 6])
def many():
    lists = [list(range(start, 10_000, 97)) for start in range(97)]
    return merged(lists) == list(range(10_000))
check('97 lists', many)
```
```done
This is the last step of sorting more than fits in memory: sort pieces that fit, write them out, and merge them all at once.
```
```python answer
import heapq


def merged(lists):
    heap = [(one[0], which, 0) for which, one in enumerate(lists) if one]
    heapq.heapify(heap)
    out = []
    while heap:
        value, which, at = heapq.heappop(heap)
        out.append(value)
        if at + 1 < len(lists[which]):
            heapq.heappush(heap, (lists[which][at + 1], which, at + 1))
    return out
```

# A tree of letters
## Words that begin alike
Type `al`, and see `algebra` and `algorithm` offered. A dictionary cannot do that: it knows whole words only.

A **trie** has a letter on each step down. Words that begin alike share their way. To find all that begin with `al`, go two steps down, and gather what is below.

How long finding takes goes by the length of the word, and not by how many there are.

Here each node is a dictionary of letters, and the key `''` marks that a word ends. In `put`, `trie.setdefault(letter, {})` gives the node under that letter. Where there is none yet, it first puts an empty one there.

```diagram
title: A trie of al, algebra, algorithm, apple and bat: words that begin alike share their way down; a round node is where a word ends, and a run of single letters is drawn as one link
top[start]:::7 -- a --> a[a]:::0
a -- l --> al(al):::3
a -- pple --> apple(apple):::3
al -- g --> alg[alg]:::0
alg -- ebra --> algebra(algebra):::3
alg -- orithm --> algorithm(algorithm):::3
top -- bat --> bat(bat):::3
```

**In practice.** With a few links added, a trie finds thousands of words in a text in a single pass. This is the Aho-Corasick algorithm. Virus scanners can use it to look for the marks of many known viruses at once.

> **Try it.** `put` is written. Write `begins(trie, start)`: all words that begin so, in the order of the alphabet.

```python start trie.py
def put(trie, word):
    for letter in word:
        trie = trie.setdefault(letter, {})
    trie[''] = {}


def begins(trie, start):
    for letter in start:
        if letter not in trie:
            return []
        trie = trie[letter]
    # now all the words from here down
    return []


words = {}
for word in ['algebra', 'algorithm', 'apple', 'al', 'bat']:
    put(words, word)
print(begins(words, 'al'))
```
```python tests
check('al', lambda: begins(words, 'al'), ['al', 'algebra', 'algorithm'])
check('a whole word', lambda: begins(words, 'bat'), ['bat'])
def begins_out_of_order():
    trie = {}
    for word in ['bat', 'algebra', 'al', 'algae']:
        put(trie, word)
    return begins(trie, 'al')
check('put in out of order', begins_out_of_order, ['al', 'algae', 'algebra'])
check('nothing begins so', lambda: begins(words, 'x'), [])
check('all of them', lambda: begins(words, ''), ['al', 'algebra', 'algorithm', 'apple', 'bat'])
```
```done
The way from an address to a network cable is found in a trie too, bit by bit, in many routers.
```
```python answer
def put(trie, word):
    for letter in word:
        trie = trie.setdefault(letter, {})
    trie[''] = {}


def begins(trie, start):
    for letter in start:
        if letter not in trie:
            return []
        trie = trie[letter]
    out = []

    def gather(at, word):
        for letter in sorted(at):
            if letter == '':
                out.append(word)
            else:
                gather(at[letter], word + letter)

    gather(trie, start)
    return out


words = {}
for word in ['algebra', 'algorithm', 'apple', 'al', 'bat']:
    put(words, word)
```

## How many begin so?
To say how many words begin with `a`, `begins` gathers all of them. For a list of names that a box suggests as you type, that is too slow.

Trade room for time. Let each node keep a **count** of the words that pass through it, under the key `'#'`. `put` adds one at every node on its way, the top one too. Then the answer is one walk down, and a look at the count. The check counts every look at a node.

> **Then.** Change `put` to keep the counts, let `begins` pass over them, and write `count_begins(trie, start)`. The words put in are all different.

```python start counts.py on
import random
import time


def count_begins(trie, start):
    return len(begins(trie, start))


r = random.Random(4)
many = {}
for word in {''.join(r.choice('abcdefghij') for _ in range(8)) for _ in range(20_000)}:
    put(many, word)
began = time.perf_counter()
print([count_begins(many, letter) for letter in 'abc'], round(time.perf_counter() - began, 3), 's')
```
```python tests
def made(all):
    trie = {}
    for word in all:
        put(trie, word)
    return trie
check('al', lambda: count_begins(made(['algebra', 'algorithm', 'apple', 'al', 'bat']), 'al'), 3)
check('a and b', lambda: [count_begins(made(['algebra', 'algorithm', 'apple', 'al', 'bat']), x) for x in 'ab'], [4, 1])
check('nothing begins so', lambda: count_begins(made(['bat']), 'x'), 0)
check('all of them', lambda: count_begins(made(['bat', 'be', 'b']), ''), 3)
check('begins still works', lambda: begins(made(['bat', 'be']), 'b'), ['bat', 'be'])
class Watched(dict):
    looks = 0
    def __getitem__(self, key):
        Watched.looks += 1
        return super().__getitem__(key)
    def get(self, key, default=None):
        Watched.looks += 1
        return super().get(key, default)
    def __contains__(self, key):
        Watched.looks += 1
        return super().__contains__(key)
    def __iter__(self):
        Watched.looks += 1
        return super().__iter__()
    def items(self):
        Watched.looks += 1
        return super().items()
    def keys(self):
        Watched.looks += 1
        return super().keys()
    def values(self):
        Watched.looks += 1
        return super().values()
def watched(trie):
    return Watched({key: watched(one) if isinstance(one, dict) else one for key, one in trie.items()})
def few():
    r = random.Random(4)
    all = {''.join(r.choice('abcdefghij') for _ in range(8)) for _ in range(20_000)}
    trie = watched(made(all))
    Watched.looks = 0
    found = [count_begins(trie, letter) for letter in 'abcdefghij']
    return sum(found) == len(all) and Watched.looks <= 100
check('ten questions of 20,000 words, in at most 100 looks', few)
```
```done
A number at every node, and the question costs the length of what was typed. Many a structure is made quick by one number kept up to date.
```
```python answer
import random
import time


def put(trie, word):
    trie['#'] = trie.get('#', 0) + 1
    for letter in word:
        trie = trie.setdefault(letter, {})
        trie['#'] = trie.get('#', 0) + 1
    trie[''] = {}


def begins(trie, start):
    for letter in start:
        if letter not in trie:
            return []
        trie = trie[letter]
    out = []

    def gather(at, word):
        for letter in sorted(at):
            if letter == '':
                out.append(word)
            elif letter != '#':
                gather(at[letter], word + letter)

    gather(trie, start)
    return out


def count_begins(trie, start):
    for letter in start:
        if letter not in trie:
            return 0
        trie = trie[letter]
    return trie.get('#', 0)
```

## The beginning they share
What beginning do all the words share? For `flower`, `flow` and `flight` it is `fl`.

Put them all in a trie. Then walk down from the top for as long as the way is **one**: a node with one letter under it, where no word ends.

- Where a word ends, the shared beginning can be no longer.
- Where the way splits, the words part.

> **Then.** Write `shared(words)` with a trie.

```python start shared.py
def put(trie, word):
    for letter in word:
        trie = trie.setdefault(letter, {})
    trie[''] = {}


def shared(words):
    trie = {}
    for word in words:
        put(trie, word)
    return ''


print(shared(['flower', 'flow', 'flight']))
```
```python tests
check('flower, flow, flight', lambda: shared(['flower', 'flow', 'flight']), 'fl')
check('nothing shared', lambda: shared(['dog', 'racecar']), '')
check('one word is all of it', lambda: shared(['al', 'algebra', 'algorithm']), 'al')
check('and that one comes last', lambda: shared(['algebra', 'al']), 'al')
check('one word', lambda: shared(['moon']), 'moon')
check('no words', lambda: shared([]), '')
```
```done
The trie made the question a walk. Folders on a disk are a trie of names, and the same walk finds the folder they all lie in.
```
```python answer
def put(trie, word):
    for letter in word:
        trie = trie.setdefault(letter, {})
    trie[''] = {}


def shared(words):
    trie = {}
    for word in words:
        put(trie, word)
    out = ''
    while words and len(trie) == 1 and '' not in trie:
        letter = next(iter(trie))
        out += letter
        trie = trie[letter]
    return out
```

## What this part gave you
- A tree is answered by asking its sides, and adding what this node brings.
- It is walked before, between, after, or level by level; with recursion, or a pile of your own.
- A search tree finds in its height, and is kept low on purpose.
- A heap keeps the smallest on top, in a list with no links, and is made from a list in O(n).
- A heap of k keeps the best k of anything, in room for k.
- A trie shares beginnings, and a count at each node answers at once.

`heapq` and `bisect` are in Python. Balanced search trees are not, and are seldom missed.
