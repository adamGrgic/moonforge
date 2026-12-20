workspace: dsa | Data Structures and Algorithms
project: dsa6 | 6 · Trees and heaps

# A tree, and how to think of it
A **tree** is a node with smaller trees under it. That sentence is also how to work with one: solve it for the smaller trees, and put the answers together.

How high is a tree? An empty one is 0 high. Any other is **one more than the higher of its two sides**. That is the whole program.

Do not follow it down in your head. Trust that it is right for the sides, and ask only what this one node has to add.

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
check('a long thin one', lambda: height(Tree(1, None, Tree(2, None, Tree(3)))), 3)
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

# Ways to walk through it
In which order should the nodes be visited? Three ways go down one side whole before the other:

- **before**: the node, left, right. To copy a tree.
- **between**: left, the node, right. In a search tree this comes out sorted.
- **after**: left, right, the node. To add up or delete from below.

A fourth goes **level by level**, as you read a page. It needs a queue: take one out, put its children in.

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

# A tree that is searched
In a **search tree** everything to the left of a node is smaller, and everything to the right is larger. So finding is binary search, one step down each time.

Unlike a sorted list, putting one in is as cheap as finding its place.

There is a catch: put in 1, 2, 3, 4, 5 in that order, and it becomes a chain. The chart compares the height for numbers in order with the height for shuffled ones.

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

# Is it one at all?
Is this a search tree? It is tempting to check that each left child is smaller and each right child larger. That is **wrong**:

```
    5
  3   8
     4        4 is under the 8, but right of the 5
```

Every node has to lie between limits that come from **all** nodes above it. Going left, the node becomes the upper limit. Going right, it becomes the lower one.

> **Try it.** Write `sound(tree, low, high)`: whether every value lies between the limits, without touching them. The limits begin without end.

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
check('the same twice', lambda: sound(Tree(5, Tree(5))), False)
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

# A heap
Often only the smallest matters: the next job, the nearest place. A **heap** keeps the smallest at the top, and is content with that.

It is a tree that needs no links, since it lies in a list. The children of place `i` are at `2i + 1` and `2i + 2`, its parent at `(i - 1) // 2`.

- **Put**: at the end, then up while it is smaller than its parent.
- **Take**: the first. The last one comes in its place, then sinks while a child is smaller.

Both take O(log n).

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

# The best ten of a stream
Numbers come without end, and at any moment you want the ten largest so far. You cannot keep them all.

Keep a heap of **ten**, with the **smallest of the ten on top**. A new number is compared with that one alone. Is it larger? Then it takes its place.

It sounds the wrong way round: a heap of the smallest, for the largest. But the top is the one that has to go next.

For n numbers that is O(n log 10), and room for ten.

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
check('of a million that nobody keeps', lambda: best((i * 7919 % 1000003 for i in range(200000)), 2), sorted((i * 7919 % 1000003 for i in range(200000)), reverse=True)[:2])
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

# A tree of letters
Type `al`, and see `algebra` and `algorithm` offered. A dictionary cannot do that: it knows whole words only.

A **trie** has a letter on each step down. Words that begin alike share their way. To find all that begin with `al`, go two steps down, and gather what is below.

How long finding takes goes by the length of the word, and not by how many there are.

Here each node is a dictionary of letters, and the key `''` marks that a word ends.

> **Try it.** `put` is written. Write `begins(trie, start)`: all words that begin so, in order.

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
check('nothing begins so', lambda: begins(words, 'x'), [])
check('all of them', lambda: begins(words, ''), ['al', 'algebra', 'algorithm', 'apple', 'bat'])
```
```done
The way from an address to a network cable is found in a trie too, bit by bit, in every router.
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
