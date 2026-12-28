workspace: dsa | Data structures and algorithms
project: dsa3 | 3 · Links, stacks and queues

# A chain
## Each one says where the next is
A list has to lie in one piece. A **linked list** does not. Each thing says where the next one is: a treasure hunt.

- Putting one in costs O(1), wherever it is: two links change, nothing moves.
- Getting to the 5,000th takes 5,000 steps, with no address to work out.

Machines walk chains slowly: each step may go far in memory. Still, chains are inside everything that has to change in the middle.

`Node(1)` makes a node: `self.value` is 1, and `self.next` the next node, or `None`, Python's word for nothing. An empty chain is `None`.

Putting 3 in after 2: the new node takes over the old link first. The dashed link is let go.

```diagram
across
title: Putting 3 in after 2: the new node takes over the old link, then the 2 points to it
one[1]:::0 --> two[2]:::0
two -- now --> three(3):::2
three -- takes over --> four[4]:::0
two -.-> four
four --> none(None):::7
```

**In practice.** The FAT file system, found on many memory cards, keeps the pieces of a file as a chain. A table says for each piece which one is next. If a link is damaged, the rest of the file is hard to find.

> **Try it.** Write `to_list(node)`, which walks along the chain, and `put_after(node, value)`, which puts a new one in behind `node`.

```python start chain.py
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def to_list(node):
    all = []
    # while there is a node: take its value, and go to the next
    return all


def put_after(node, value):
    pass


first = Node(1, Node(2, Node(4)))
put_after(first.next, 3)
print(to_list(first))
```
```python tests
def made():
    first = Node(1, Node(2, Node(4)))
    put_after(first.next, 3)
    return to_list(first)
check('walking along', lambda: to_list(Node(1, Node(2))), [1, 2])
check('an empty chain', lambda: to_list(None), [])
check('3 put in after 2', made, [1, 2, 3, 4])
def last():
    one = Node(1)
    put_after(one, 2)
    return to_list(one)
check('after the last', last, [1, 2])
```
```done
Hold on to the rest before you let go of it: the new one takes over the old link first.
```
```python answer
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def to_list(node):
    all = []
    while node:
        all.append(node.value)
        node = node.next
    return all


def put_after(node, value):
    node.next = Node(value, node.next)
```

## When the first one goes
`without(first, value)` takes every node holding `value` out of the chain. To take one out, the node **before** it links past it. Then nothing points to it, and it is gone.

But the first node has nobody before it. Run it: the chain that begins with a 1 keeps that 1. (`chain(2, 1, 3)` makes a chain of those values, and `to_list` writes one out. Use both as they stand.)

The usual cure is a **stand-in** node put in front, which holds nothing. Now every real node has one before it. At the end, the chain begins after the stand-in.

> **Then.** Mend `without`, so it works wherever the value is. Give back the first node, which may be another one now.

```python start without.py
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def chain(*values):
    first = None
    for value in reversed(values):
        first = Node(value, first)
    return first


def to_list(node):
    return [node.value] + to_list(node.next) if node else []


def without(first, value):
    """The chain without any node holding value. Gives back its first node."""
    node = first
    while node and node.next:
        if node.next.value == value:
            node.next = node.next.next
        else:
            node = node.next
    return first


print(to_list(without(chain(2, 1, 3, 1), 1)))
print(to_list(without(chain(1, 2, 1, 3), 1)))
```
```python tests
check('from the middle', lambda: to_list(without(chain(2, 1, 3, 1), 1)), [2, 3])
check('from the front', lambda: to_list(without(chain(1, 2, 1, 3), 1)), [2, 3])
check('all of them', lambda: to_list(without(chain(1, 1, 1), 1)), [])
check('none to take', lambda: to_list(without(chain(2, 3), 1)), [2, 3])
check('an empty chain', lambda: without(None, 1), None)
def same():
    first = chain(1, 5, 6)
    five = first.next
    return without(first, 1) is five
check('the very same nodes', same)
```
```done
A stand-in at the front turns the first node from a special case into an ordinary one. You will meet it again whenever chains are joined.
```
```python answer
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def chain(*values):
    first = None
    for value in reversed(values):
        first = Node(value, first)
    return first


def to_list(node):
    return [node.value] + to_list(node.next) if node else []


def without(first, value):
    stand = Node(None, first)
    node = stand
    while node.next:
        if node.next.value == value:
            node.next = node.next.next
        else:
            node = node.next
    return stand.next
```

## Read it before you run it
Here is a short walk along a chain. It takes two links at each step, and counts its steps.

Before you run it, read it and say what it gives back for chains of 1, 4 and 7 nodes. Then say to yourself, in a few words, what it counts.

- Where does it stop on a chain of 4?
- And on a chain of 7, where one node is left over?

> **Then.** Write your three numbers in `SAYS`. Then run it.

```python start mystery.py
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def chain(*values):
    first = None
    for value in reversed(values):
        first = Node(value, first)
    return first


def mystery(node):
    count = 0
    while node and node.next:
        node = node.next.next
        count += 1
    return count


SAYS = {1: None, 4: None, 7: None}

for n in SAYS:
    print(n, 'nodes:', mystery(chain(*range(n))))
```
```python tests
check('a chain of 1', lambda: SAYS[1], 0)
check('a chain of 4', lambda: SAYS[4], 2)
check('a chain of 7', lambda: SAYS[7], 3)
```
```done
Half the length, rounded down. A walker that takes two links at a time is the fast one of the lesson after the next.
```
```python answer
SAYS = {1: 0, 4: 2, 7: 3}
```

# Turn the chain round
## Point each link back
This is asked in many interviews, since it shows whether you can keep three things in your head.

Walk along, and make each link point **back** instead of on. The trouble: once you turn a link, you have lost the way on. So keep it first.

At each step:

1. remember the next one,
2. point this one back,
3. move `back` and `now` along.

Step it, and watch the three fingers: `after` is kept, `now` is pointed back, and both move on.

```sim
// Turning a chain round: at each step the next node is remembered, this node's link is pointed back, and the fingers move on, until every link points the other way.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'size', kind: 'number', default: 6, range: [1, 10, 1], says: 'How many nodes the chain has' }],
        measures: [{ name: 'turned' }],
      },
      init: (params) => ({ next: Array.from({ length: params.size }, (_, at) => (at + 1 < params.size ? at + 1 : -1)), back: -1, now: 0, turned: 0 }),
      step(state) {
        if (state.now < 0) return state;
        const next = [...state.next];
        const after = next[state.now];
        next[state.now] = state.back;
        return { ...state, next, back: state.now, now: after, turned: state.turned + 1 };
      },
      measures: (state) => ({ turned: state.turned }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const n = state.next.length;
        const gap = (view.width - 40) / n;
        const y = view.height / 2 - 20;
        c.font = '14px sans-serif';
        for (let at = 0; at < n; at += 1) {
          const x = 20 + at * gap;
          c.fillStyle = at === state.now ? view.look.accent : at === state.back ? view.look.tints.green : view.look.inks[0];
          c.fillRect(x, y, 36, 36);
          c.fillStyle = view.look.ground;
          c.fillText(String(at + 1), x + 13, y + 23);
          const to = state.next[at];
          c.strokeStyle = view.look.ink;
          c.beginPath();
          if (to === at + 1) (c.moveTo(x + 38, y + 12), c.lineTo(x + gap - 2, y + 12), c.lineTo(x + gap - 8, y + 7));
          else if (to === at - 1) (c.moveTo(x - 2, y + 26), c.lineTo(x - gap + 38, y + 26), c.lineTo(x - gap + 44, y + 31));
          else (c.moveTo(x + 18, y + 38), c.lineTo(x + 18, y + 52), c.moveTo(x + 10, y + 52), c.lineTo(x + 26, y + 52));
          c.stroke();
        }
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const name = (at) => (at < 0 ? 'None' : String(at + 1));
        c.fillText(`back is ${name(state.back)}, now is ${name(state.now)}: ${state.turned} links turned`, 20, view.height - 20);
      },
      says: (state) => `${state.turned} links turned.`,
    },
  },
  { title: 'Three fingers', steps: 12, rate: 2 },
);
```

**In practice.** Each version kept by Git says which came before it, and none says which came after. So the history is shown newest first. To begin with the oldest, Git's log in reverse order must first walk the whole way back.

> **Try it.** Write `reverse(first)`. It gives back the new first one, and makes no new nodes.

```python start reverse.py
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def chain(*values):
    first = None
    for value in reversed(values):
        first = Node(value, first)
    return first


def to_list(node):
    all = []
    while node:
        all.append(node.value)
        node = node.next
    return all


def reverse(first):
    back = None            # what is turned already
    now = first
    return first


print(to_list(reverse(chain(1, 2, 3, 4))))
```
```python tests
check('four of them', lambda: to_list(reverse(chain(1, 2, 3, 4))), [4, 3, 2, 1])
check('one', lambda: to_list(reverse(chain(1))), [1])
check('none', lambda: reverse(None), None)
def same():
    first = chain(1, 2, 3)
    last = first.next.next
    return reverse(first) is last
check('the very same nodes', same)
```
```done
Draw it once with boxes and arrows, and you will never forget it.
```
```python answer
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def chain(*values):
    first = None
    for value in reversed(values):
        first = Node(value, first)
    return first


def to_list(node):
    all = []
    while node:
        all.append(node.value)
        node = node.next
    return all


def reverse(first):
    back = None
    now = first
    while now:
        after = now.next
        now.next = back
        back = now
        now = after
    return back
```

## Only the first few
Now turn round only the first k nodes, and leave the rest where it is. `chain(1, 2, 3, 4, 5)` with k = 3 becomes 3, 2, 1, 4, 5.

The turning is what you just wrote, stopped after k. The new part is the join. After the loop, the node that was first is now last of the turned part, and it still points nowhere.

- What should it point to?
- A chain shorter than k is turned round whole. With k = 0 it stays as it is.

> **Then.** Write `reverse_first(first, k)`. It gives back the new first node. This time new nodes are allowed, though none are needed.

```python start some.py on
def reverse_first(first, k):
    """Turns round the first k nodes, and keeps the rest after them."""
    return None  # placeholder: replace this line


print(to_list(reverse_first(chain(1, 2, 3, 4, 5), 3)))
```
```python tests
check('three of five', lambda: to_list(reverse_first(chain(1, 2, 3, 4, 5), 3)), [3, 2, 1, 4, 5])
check('all five', lambda: to_list(reverse_first(chain(1, 2, 3, 4, 5), 5)), [5, 4, 3, 2, 1])
check('more than there are', lambda: to_list(reverse_first(chain(1, 2), 9)), [2, 1])
check('one', lambda: to_list(reverse_first(chain(1, 2, 3), 1)), [1, 2, 3])
check('none', lambda: to_list(reverse_first(chain(1, 2, 3), 0)), [1, 2, 3])
check('an empty chain', lambda: reverse_first(None, 2), None)
```
```done
Turn, then join: the old first node points on to where the turning stopped. Done in groups of k along the whole chain, it is a well-known puzzle.
```
```python answer
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def chain(*values):
    first = None
    for value in reversed(values):
        first = Node(value, first)
    return first


def to_list(node):
    all = []
    while node:
        all.append(node.value)
        node = node.next
    return all


def reverse(first):
    back = None
    now = first
    while now:
        after = now.next
        now.next = back
        back = now
        now = after
    return back


def reverse_first(first, k):
    if first is None or k <= 0:
        return first
    back, now = None, first
    for _ in range(k):
        if now is None:
            break
        after = now.next
        now.next = back
        back, now = now, after
    first.next = now
    return back
```

## Two chains into one
Two chains are in order. Make them into one chain in order, **from the same nodes**: no new ones, only links changed.

Keep a finger on each. The smaller of the two goes next, and its finger moves on. When one chain runs out, the rest of the other follows as it is.

Where does the new chain begin? With a stand-in at the front, as in the first lesson, you never have to ask.

> **Then.** Write `merge(a, b)`. When two are the same, take the one from `a` first.

```python start merge.py
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def chain(*values):
    first = None
    for value in reversed(values):
        first = Node(value, first)
    return first


def to_list(node):
    all = []
    while node:
        all.append(node.value)
        node = node.next
    return all


def merge(a, b):
    return None  # placeholder: replace this line


print(to_list(merge(chain(1, 4, 6), chain(2, 3, 7, 8))))
```
```python tests
check('two chains', lambda: to_list(merge(chain(1, 4, 6), chain(2, 3, 7, 8))), [1, 2, 3, 4, 6, 7, 8])
check('one is empty', lambda: [to_list(merge(None, chain(1, 2))), to_list(merge(chain(1, 2), None))], [[1, 2], [1, 2]])
check('both are', lambda: merge(None, None), None)
def same():
    a, b = chain(1, 3), chain(2, 3)
    nodes = {id(a), id(a.next), id(b), id(b.next)}
    out, seen = merge(a, b), set()
    while out:
        seen.add(id(out))
        out = out.next
    return seen == nodes
check('the very same nodes', same)
def first_from_a():
    a, b = chain(3), chain(3)
    return merge(a, b) is a
check('of two the same, a first', first_from_a)
```
```done
One pass, nothing new. This is the heart of merge sort, which you will meet in Sorting, and there it is done with lists.
```
```python answer
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def chain(*values):
    first = None
    for value in reversed(values):
        first = Node(value, first)
    return first


def to_list(node):
    all = []
    while node:
        all.append(node.value)
        node = node.next
    return all


def merge(a, b):
    stand = Node(None)
    last = stand
    while a and b:
        if a.value <= b.value:
            last.next, a = a, a.next
        else:
            last.next, b = b, b.next
        last = last.next
    last.next = a or b
    return stand.next
```

# The slow and the fast
## A chain that goes round
Somebody made a mistake, and the last link of a chain points back into the middle. Whoever walks it never arrives. How do you find out, with no room to remember where you have been?

Send **two walkers**. One takes one step at a time, the other two.

- If the chain ends, the fast one gets there.
- If it goes round, the fast one comes up behind the slow one. It gains one step each turn, so it cannot jump past.

Step it: once both are in the ring, the fast one comes closer by one place each step.

```sim
// Two walkers on a chain whose last link points back into it: a tail, then a ring. The fast one goes two links a step and the slow one one; they meet in the ring.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'tail', kind: 'number', default: 4, range: [0, 10, 1], says: 'How many nodes come before the ring' },
          { name: 'ring', kind: 'number', default: 8, range: [1, 16, 1], says: 'How many nodes the ring has' },
        ],
        measures: [{ name: 'steps' }, { name: 'apart' }],
      },
      init: (params) => ({ tail: params.tail, ring: params.ring, slow: 0, fast: 0, steps: 0, met: false }),
      step(state) {
        if (state.met) return state;
        const on = (at, by) => {
          let place = at + by;
          if (place >= state.tail + state.ring) place = state.tail + ((place - state.tail) % state.ring);
          return place;
        };
        const slow = on(state.slow, 1);
        const fast = on(state.fast, 2);
        return { ...state, slow, fast, steps: state.steps + 1, met: slow === fast };
      },
      measures(state) {
        // In the ring, what the fast one has still to walk to come up to the slow one; before it, how far it is ahead.
        const apart = state.slow < state.tail ? state.fast - state.slow : (state.slow - state.fast + state.ring) % state.ring;
        return { steps: state.steps, apart };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const r = Math.min(view.height / 2 - 40, 120);
        const cx = view.width - r - 40;
        const cy = view.height / 2;
        const spot = (at) => {
          if (at < state.tail) return [30 + (at * (cx - r - 60)) / Math.max(1, state.tail), cy];
          const turn = Math.PI + ((at - state.tail) * 2 * Math.PI) / state.ring;
          return [cx + r * Math.cos(turn), cy + r * Math.sin(turn)];
        };
        for (let at = 0; at < state.tail + state.ring; at += 1) {
          const [x, y] = spot(at);
          c.fillStyle = at === state.slow && at === state.fast ? view.look.tints.green : at === state.slow ? view.look.accent : at === state.fast ? view.look.tints.orange : view.look.faint;
          c.beginPath();
          c.arc(x, y, 10, 0, 2 * Math.PI);
          c.fill();
        }
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(state.met ? `They meet after ${state.steps} steps` : `Step ${state.steps}: slow at ${state.slow}, fast at ${state.fast}`, 20, view.height - 16);
      },
      says: (state) => (state.met ? `They meet after ${state.steps} steps.` : `Slow at ${state.slow}, fast at ${state.fast}.`),
    },
  },
  { title: 'The slow and the fast', steps: 40, rate: 3, charts: ['apart'] },
);
```

**In practice.** Simple random number generators make each number from the last one, so sooner or later they go round. A ring that is too short makes them useless. The two walkers, known as Floyd's cycle-finding algorithm, can discover it.

> **Try it.** Write `goes_round(first)`. Then use the same two walkers for `middle(first)`, which gives back a node: when the fast one is at the end, where is the slow one? Of two in the middle, either will do.

```python start walkers.py
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def goes_round(first):
    slow = fast = first
    return False


def middle(first):
    return None


a, b, c = Node('a'), Node('b'), Node('c')
a.next, b.next = b, c
print(goes_round(a))
c.next = b
print(goes_round(a))
```
```python tests
def ring(n, to):
    nodes = [Node(i) for i in range(n)]
    for one, after in zip(nodes, nodes[1:]):
        one.next = after
    if to is not None:
        nodes[-1].next = nodes[to]
    return nodes[0]
check('one that ends', lambda: goes_round(ring(7, None)), False)
check('one that goes back to its start', lambda: goes_round(ring(7, 0)), True)
check('one that bites its own tail', lambda: goes_round(ring(1, 0)), True)
check('an empty one', lambda: goes_round(None), False)
check('the middle of five', lambda: middle(ring(5, None)).value, 2)
check('the middle of one', lambda: middle(ring(1, None)).value, 0)
check('one that ends, of four nodes that all hold 5', lambda: goes_round(Node(5, Node(5, Node(5, Node(5))))), False)
check('the middle of four, either of the two', lambda: middle(ring(4, None)).value in (1, 2), True)
check('a tail, and then a ring', lambda: goes_round(ring(8, 3)), True)
```
```done
Two fingers again, this time at two speeds.
```
```python answer
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def goes_round(first):
    slow = fast = first
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False


def middle(first):
    slow = fast = first
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow
```

## Where the ring begins
The walkers met. Where does the ring **begin**? There is a way that sounds like magic.

Put one walker back at the first node, and leave the other where they met. Now both take one step at a time. They meet again at the node where the ring begins.

Why: say the tail before the ring is t long. When they met, the fast one had walked twice as far as the slow one, and the extra was whole times round the ring. So from where they met, t more steps go round to the start of the ring, just as t steps from the first node do. Draw it with a tail of 2 and a ring of 4, and walk it.

> **Then.** Write `entrance(first)`: the node where the ring begins, or None if the chain ends.

```python start entrance.py on
def entrance(first):
    return None


nodes = [Node(i) for i in range(6)]
for one, after in zip(nodes, nodes[1:]):
    one.next = after
nodes[-1].next = nodes[2]
print(entrance(nodes[0]).value if entrance(nodes[0]) else None)
```
```python tests
def ring(n, to):
    nodes = [Node(i) for i in range(n)]
    for one, after in zip(nodes, nodes[1:]):
        one.next = after
    if to is not None:
        nodes[-1].next = nodes[to]
    return nodes[0]
check('six, going back to 2', lambda: entrance(ring(6, 2)).value, 2)
check('a long tail and a short ring', lambda: entrance(ring(50, 47)).value, 47)
check('a short tail and a long ring', lambda: entrance(ring(50, 1)).value, 1)
check('all of it a ring', lambda: entrance(ring(9, 0)).value, 0)
check('one that ends', lambda: [entrance(ring(5, None)), entrance(ring(6, None))], [None, None])
def alike():
    nodes = [Node(5) for _ in range(6)]
    for one, after in zip(nodes, nodes[1:]):
        one.next = after
    nodes[-1].next = nodes[2]
    return entrance(nodes[0]) is nodes[2]
check('six that all hold 5, going back to the third', alike)
```
```done
No room, two walkers, and a little arithmetic. Programs that must find a ring among links can use this very walk.
```
```python answer
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def goes_round(first):
    slow = fast = first
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False


def middle(first):
    slow = fast = first
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow


def entrance(first):
    slow = fast = first
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            slow = first
            while slow is not fast:
                slow, fast = slow.next, fast.next
            return slow
    return None
```

## The same both ways
Does a chain read the same both ways, as 1, 2, 3, 2, 1 does? Copying it into a list makes that easy, and takes O(n) room.

Without the room, put together what you have. Find the middle with the two walkers. Turn round the half after it, with `reverse` from the lesson before. Then walk in from both ends of the chain at once, and compare.

The check watches memory, and allows a few thousand bytes for a chain of 20,000.

> **Then.** Write `same_both_ways(first)` with O(1) room.

```python start both_ways.py
import tracemalloc


class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def chain(*values):
    first = None
    for value in reversed(values):
        first = Node(value, first)
    return first


def to_list(node):
    all = []
    while node:
        all.append(node.value)
        node = node.next
    return all


def reverse(first):
    back, now = None, first
    while now:
        after = now.next
        now.next = back
        back, now = now, after
    return back


def same_both_ways(first):
    return to_list(first) == to_list(first)[::-1]


print(same_both_ways(chain(1, 2, 3, 2, 1)), same_both_ways(chain(1, 2, 3)))
```
```python tests
check('an odd one', lambda: same_both_ways(chain(1, 2, 3, 2, 1)), True)
check('an even one', lambda: same_both_ways(chain(1, 2, 2, 1)), True)
check('not', lambda: [same_both_ways(chain(1, 2)), same_both_ways(chain(1, 2, 3, 2, 2))], [False, False])
check('the ends alike, and not the middle', lambda: [same_both_ways(chain(1, 2, 3, 1)), same_both_ways(chain(1, 2, 3, 4, 1))], [False, False])
check('one, and none', lambda: [same_both_ways(chain(7)), same_both_ways(None)], [True, True])
def room():
    values = list(range(10_000))
    first = chain(*(values + values[::-1]))
    tracemalloc.start()
    said = same_both_ways(first)
    most = tracemalloc.get_traced_memory()[1]
    tracemalloc.stop()
    return said is True and most < 10_000
check('20,000 nodes in O(1) room', room)
```
```done
Two walkers to find the middle, a turn to read backwards. Turn it round once more after, and the chain is as it was.
```
```python answer
import tracemalloc


class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next


def chain(*values):
    first = None
    for value in reversed(values):
        first = Node(value, first)
    return first


def reverse(first):
    back, now = None, first
    while now:
        after = now.next
        now.next = back
        back, now = now, after
    return back


def same_both_ways(first):
    slow = fast = first
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    back = reverse(slow)
    left, right = first, back
    while right:
        if left.value != right.value:
            return False
        left, right = left.next, right.next
    return True
```

# A stack
## Last on, first off
A **stack** is a pile of plates: what was put on last comes off first. In Python a list is one, with `append` and `pop`.

It is right wherever something has to be finished before what it stands in can be finished. Undo is a stack. So are the calls of a running program.

And so are brackets. In `{ [ ( ) ] }` the bracket that closes must match **the last one still open**.

Step it: an opening bracket goes on the pile; a closing one takes the top off, and they must be partners.

```sim
// Brackets checked with a pile: each opening one is put on top, each closing one must match the top, which comes off. Watch what is left when the text ends.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'text', kind: 'choice', default: '{[()()]}', options: ['{[()()]}', '([)]', '(()', '())', 'f(a[1], {b: 2})'], says: 'The text to check' }],
        measures: [{ name: 'held' }],
      },
      init: (params) => ({ text: params.text, at: 0, pile: [], wrong: null }),
      step(state) {
        if (state.wrong !== null || state.at >= state.text.length) return state;
        const one = state.text[state.at];
        const partner = { ')': '(', ']': '[', '}': '{' }[one];
        if ('([{'.includes(one)) return { ...state, at: state.at + 1, pile: [...state.pile, one] };
        if (partner && state.pile.at(-1) !== partner) return { ...state, wrong: state.at };
        return { ...state, at: state.at + 1, pile: partner ? state.pile.slice(0, -1) : state.pile };
      },
      measures: (state) => ({ held: state.pile.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        c.font = '20px sans-serif';
        // The letters of a long text stand closer where the stage is narrow.
        const wide = Math.min(20, (view.width - 32) / state.text.length);
        [...state.text].forEach((one, at) => {
          c.fillStyle = at === state.wrong ? view.look.error : at < state.at ? view.look.faint : at === state.at ? view.look.accent : view.look.ink;
          c.fillText(one, 20 + at * wide, 40);
        });
        state.pile.forEach((one, at) => {
          c.fillStyle = at === state.pile.length - 1 ? view.look.accent : view.look.inks[0];
          c.fillRect(view.width / 2 - 30, view.height - 50 - at * 34, 60, 30);
          c.fillStyle = view.look.ground;
          c.fillText(one, view.width / 2 - 6, view.height - 28 - at * 34);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const ended = state.at >= state.text.length;
        const said = state.wrong !== null ? `${state.text[state.wrong]} does not match the top: not balanced` : ended ? (state.pile.length ? `${state.pile.length} left open: not balanced` : 'Nothing left open: balanced') : `Reading ${state.text[state.at]}`;
        c.fillText(said, 20, 70);
      },
      says: (state) => `${state.pile.length} on the pile after ${state.at} letters.`,
    },
  },
  { title: 'A pile of brackets', steps: 16, rate: 2 },
);
```

**In practice.** The pile of calls in a running program has limited room. A function that calls itself without end would fill it, which is called a stack overflow. Python stops such a program before that, with a `RecursionError`.

> **Try it.** Write `balanced(text)`. Put each opening bracket on the pile. At a closing one, the top must be its partner.

```python start brackets.py
PARTNER = {')': '(', ']': '[', '}': '{'}


def balanced(text):
    pile = []
    for one in text:
        if one in '([{':
            pile.append(one)
        # and where it is a closing one?
    return True


for text in ['([]{})', '([)]', '((', '))']:
    print(text, balanced(text))
```
```python tests
check('([]{})', lambda: balanced('([]{})'), True)
check('([)]', lambda: balanced('([)]'), False)
check('((', lambda: balanced('(('), False)
check('))', lambda: balanced('))'), False)
check('words between them', lambda: balanced('f(a[1], {b: 2})'), True)
check('nothing', lambda: balanced(''), True)
```
```done
Three ways to be wrong: the wrong partner, nobody to close, and somebody left open.
```
```python answer
PARTNER = {')': '(', ']': '[', '}': '{'}


def balanced(text):
    pile = []
    for one in text:
        if one in '([{':
            pile.append(one)
        elif one in PARTNER:
            if not pile or pile.pop() != PARTNER[one]:
                return False
    return not pile
```

## A sum written backwards
Write the signs **after** the numbers, and a sum needs no brackets. `3 4 + 2 *` means (3 + 4) × 2. A pile works it out.

- A number goes on the pile.
- A sign takes the top two off, works them out, and puts the result back.
- At the end the pile holds one number: the answer.

Mind the order. The top of the pile is the **second** number, so `10 2 -` is 8, not -8.

The program takes every word for a number, so the first Run stops with an error at `int('+')`. Your signs mend that.

> **Then.** Write `worked_out(text)` for `+`, `-`, `*` and `/`. Let `/` keep whole numbers, with `//`.

```python start backwards.py
def worked_out(text):
    """The value of a sum with its signs after its numbers."""
    pile = []
    for word in text.split():
        pile.append(int(word))
    return pile[-1]


for text in ['3 4 + 2 *', '10 2 -', '5 1 2 + 4 * + 3 -']:
    print(text, '=', worked_out(text))
```
```python tests
check('3 4 +', lambda: worked_out('3 4 +'), 7)
check('the order of a minus', lambda: [worked_out('10 2 -'), worked_out('2 10 -')], [8, -8])
check('the order of a divide, in whole numbers', lambda: [worked_out('12 4 /'), worked_out('7 2 /')], [3, 3])
check('3 4 + 2 *', lambda: worked_out('3 4 + 2 *'), 14)
check('5 1 2 + 4 * + 3 -', lambda: worked_out('5 1 2 + 4 * + 3 -'), 14)
check('a number alone', lambda: worked_out('7'), 7)
```
```done
Calculators of old were sold this way, and many machines still run their programs on a pile. Some compilers turn brackets into this.
```
```python answer
def worked_out(text):
    pile = []
    for word in text.split():
        if word in '+-*/':
            second, first = pile.pop(), pile.pop()
            if word == '+':
                pile.append(first + second)
            elif word == '-':
                pile.append(first - second)
            elif word == '*':
                pile.append(first * second)
            else:
                pile.append(first // second)
        else:
            pile.append(int(word))
    return pile[-1]
```

## Say where it goes wrong
"Not balanced" is little help in a file of a thousand lines. An editor shows **where**.

Keep on the pile the places of the open brackets, not the brackets. Then a wrong closing one says its own place. And if all is well until the end, the one left open the longest is at the bottom of the pile.

> **Then.** Write `first_wrong(text)`: the place of the first bracket that cannot be matched, or -1 if all can.

```python start where.py
PARTNER = {')': '(', ']': '[', '}': '{'}


def first_wrong(text):
    return -1


for text in ['([)]', 'f(x))', 'a(b[c]d', '([]{})']:
    print(text, first_wrong(text))
```
```python tests
check('the wrong partner', lambda: first_wrong('([)]'), 2)
check('nobody to close', lambda: [first_wrong('))'), first_wrong('f(x))')], [0, 4])
check('left open', lambda: [first_wrong('(('), first_wrong('a(b[c]d'), first_wrong('(()')], [0, 1, 0])
check('all well', lambda: [first_wrong('([]{})'), first_wrong('')], [-1, -1])
```
```done
The same pile, holding places. What you keep on a stack decides what it can tell you after.
```
```python answer
PARTNER = {')': '(', ']': '[', '}': '{'}


def first_wrong(text):
    pile = []
    for at, one in enumerate(text):
        if one in '([{':
            pile.append(at)
        elif one in PARTNER:
            if not pile or text[pile.pop()] != PARTNER[one]:
                return at
    return pile[0] if pile else -1
```

# The next warmer day
## Days that still wait
For each day, how long until it is warmer? Looking ahead from every day is O(n²).

Keep a pile of days that **still wait** for a warmer one. They get cooler towards the top: a day that was warmer than the one under it would have answered it already.

A new day comes. While it is warmer than the top of the pile, the top has its answer, and goes. Then the new day waits too.

Each day goes on once and off once: O(n). It is called a **monotonic stack**.

![Seven days as bars, and an arrow from each day to the next warmer one: the warmest day answers four days at once](figures/warmer.svg)

**In practice.** A similar pile finds the outline round a set of points, like a rubber band round nails. Each new point throws out those on top that now lie inside. This is the Graham scan.

> **Try it.** Write `wait(days)` with this pile. Put places on it, not temperatures. A day that never gets warmer says 0.

```python start warmer.py
def wait(days):
    answer = [0] * len(days)
    waiting = []                       # places of days
    for today, warmth in enumerate(days):
        print('@bars days', days, today, *waiting)
        waiting.append(today)
    return answer


print(wait([20, 21, 22, 18, 16, 19, 23, 20]))
```
```python tests
check('eight days', lambda: wait([20, 21, 22, 18, 16, 19, 23, 20]), [1, 1, 4, 2, 1, 1, 0, 0])
check('always cooler', lambda: wait([3, 2, 1]), [0, 0, 0])
check('the same is not warmer', lambda: wait([5, 5, 6]), [2, 1, 0])
check('none', lambda: wait([]), [])
import contextlib, io
class Looked(list):
    looks = 0
    def __getitem__(self, at):
        got = super().__getitem__(at)
        self.looks += len(got) if isinstance(at, slice) else 1
        return got
def few_looks():
    days = Looked(range(200, 0, -1))
    with contextlib.redirect_stdout(io.StringIO()):
        wait(days)
    return days.looks <= 20 * len(days)
check('200 days, each cooler, with at most 20 looks a day', few_looks)
```
```done
"The next larger one" is always a pile like this.
```
```python answer
def wait(days):
    answer = [0] * len(days)
    waiting = []
    for today, warmth in enumerate(days):
        while waiting and days[waiting[-1]] < warmth:
            then = waiting.pop()
            answer[then] = today - then
        waiting.append(today)
    return answer
```
```python answer the-picture-left-in
def wait(days):
    answer = [0] * len(days)
    waiting = []
    for today, warmth in enumerate(days):
        print('@bars days', days, today, *waiting)
        while waiting and days[waiting[-1]] < warmth:
            then = waiting.pop()
            answer[then] = today - then
        waiting.append(today)
    return answer
```

## Follow the pile by hand
Take the eight days of the lesson, `[20, 21, 22, 18, 16, 19, 23, 20]`. Follow the pile with pencil and paper.

After each day has been put on, write down the pile as **places**, from the bottom up. On day 0 it is `[0]`.

- On day 5, at 19 degrees, which days leave the pile?
- Does the pile ever hold a day cooler than one above it?

> **Then.** Write the eight piles in `PILES`. Then run it to check them.

```python start piles.py
DAYS = [20, 21, 22, 18, 16, 19, 23, 20]

PILES = [
    [0],
]

print('you wrote', len(PILES), 'piles of', len(DAYS))
for day, pile in zip(DAYS, PILES):
    print(day, 'degrees:', [DAYS[i] for i in pile])
```
```python tests
def went():
    waiting, all = [], []
    for today, warmth in enumerate(DAYS):
        while waiting and DAYS[waiting[-1]] < warmth:
            waiting.pop()
        waiting.append(today)
        all.append(list(waiting))
    return all
check('one pile for each day', lambda: len(PILES), 8)
check('the days whose pile is not right yet', lambda: [day for day, pile in enumerate(went()) if PILES[day:day + 1] != [pile]], [])
```
```done
Read from the bottom up, each pile gets cooler: that is the monotonic part. Day 6, at 23 degrees, clears everything under it.
```
```python answer
DAYS = [20, 21, 22, 18, 16, 19, 23, 20]

PILES = [[0], [1], [2], [2, 3], [2, 3, 4], [2, 5], [6], [6, 7]]
```

## Looking back instead
The same pile looks back as well as ahead. A shop's price, day by day. For each day: how many days in a row, up to and with today, was the price at most today's?

For `[100, 80, 60, 70, 60, 75, 85]` it is `[1, 1, 1, 2, 1, 4, 6]`. On the day of 75, it was at most 75 for four days.

Keep a pile of days that are still higher than everything after them. A new price takes off every day that is not higher. Then the run began the day after the one on top, or on the first day if the pile is empty.

> **Then.** Write `span(prices)`. It must answer for 200,000 rising prices within a second and a half.

```python start span.py
import time


def span(prices):
    return [1] * len(prices)


print(span([100, 80, 60, 70, 60, 75, 85]))
```
```python tests
check('seven days', lambda: span([100, 80, 60, 70, 60, 75, 85]), [1, 1, 1, 2, 1, 4, 6])
check('the same price counts', lambda: span([5, 5, 5]), [1, 2, 3])
check('falling', lambda: span([3, 2, 1]), [1, 1, 1])
check('none', lambda: span([]), [])
def quick():
    n = 3_125                    # doubled up to 200,000, so that a slow way is told so before its time is up
    while n <= 200_000:
        began = time.perf_counter()
        got = span(list(range(n)))
        if got[-1] != n or time.perf_counter() - began > 1.5:
            return False
        n *= 2
    return True
check('200,000 rising prices within a second and a half', quick)
```
```done
Ahead or back, the pile keeps only what can still be an answer. Everything else goes, once.
```
```python answer
import time


def span(prices):
    answer = []
    higher = []
    for today, price in enumerate(prices):
        while higher and prices[higher[-1]] <= price:
            higher.pop()
        answer.append(today - higher[-1] if higher else today + 1)
        higher.append(today)
    return answer
```

# A queue, in a ring
## First come, first served
A **queue** is a line at a counter: first come, first served. Taking the first from a list moves all the others up, O(n).

So do not move them. Keep a fixed row of places, and remember where the first one stands and how many there are. When the end of the row is reached, go on **at the front**. The row has become a ring.

`%` does that: in a ring of 4 places, place 5 is `5 % 4`, which is 1.

Sound, network cards and keyboards all hand over their data through rings like this.

Step it: things go in and out at random. Watch what is held wrap round past the last place.

```sim
// A queue kept in a ring of fixed room: the first one and the end go round as things are put in and taken out, and nothing ever moves.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'room', kind: 'number', default: 8, range: [2, 16, 1], says: 'How many places the ring has' },
          { name: 'puts', kind: 'number', default: 0.55, range: [0, 1], says: 'How often a step puts one in, not takes one out' },
        ],
        measures: [{ name: 'held' }],
      },
      init: (params, seed) => ({ room: params.room, puts: params.puts, places: Array(params.room).fill(null), first: 0, held: 0, count: 0, random: seed, said: 'Empty' }),
      step(state) {
        const [chance, random] = drawn(state.random);
        const places = [...state.places];
        if (chance < state.puts) {
          if (state.held === state.room) return { ...state, random, said: 'Full: nothing put in' };
          places[(state.first + state.held) % state.room] = state.count + 1;
          return { ...state, random, places, held: state.held + 1, count: state.count + 1, said: `Put in ${state.count + 1}` };
        }
        if (!state.held) return { ...state, random, said: 'Empty: nothing to take' };
        const one = places[state.first];
        places[state.first] = null;
        return { ...state, random, places, first: (state.first + 1) % state.room, held: state.held - 1, said: `Took out ${one}` };
      },
      measures: (state) => ({ held: state.held }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two.
        const foot = view.width < 400 ? 17 : 0;
        const r = Math.min(view.width, view.height) / 2 - 50;
        const cx = view.width / 2;
        const cy = view.height / 2 - 10;
        c.font = '13px sans-serif';
        state.places.forEach((one, at) => {
          const turn = -Math.PI / 2 + (at * 2 * Math.PI) / state.room;
          const x = cx + r * Math.cos(turn);
          const y = cy + r * Math.sin(turn);
          c.fillStyle = at === state.first && state.held ? view.look.accent : one === null ? view.look.faint : view.look.inks[0];
          c.beginPath();
          c.arc(x, y, 16, 0, 2 * Math.PI);
          c.fill();
          if (one !== null) {
            c.fillStyle = view.look.ground;
            c.fillText(String(one), x - 7, y + 5);
          }
        });
        c.fillStyle = view.look.ink;
        const said = `${state.said}.\n${state.held} held, the first at place ${state.first}`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 20, view.height - 14 - foot + 17 * at));
      },
      says: (state) => `${state.held} held; the first at place ${state.first}.`,
    },
  },
  { title: 'A queue in a ring', steps: 60, rate: 4, charts: ['held'] },
);
```

**In practice.** A sound card plays from a ring while the program fills it ahead. If the program falls behind, the card comes to places not yet filled, and a click is heard. This is called a buffer underrun.

> **Try it.** Write `put` and `take`. `put` says True, or False when the ring is full. `take` gives back the first one, or None when empty.

```python start ring.py
class Ring:
    def __init__(self, room):
        self.places = [None] * room
        self.first = 0
        self.held = 0

    def put(self, one):
        return False

    def take(self):
        return None


ring = Ring(3)
for one in 'abcd':
    print('put', one, ring.put(one))
print(ring.take(), ring.put('d'), ring.places)
```
```python tests
def play():
    r = Ring(3)
    said = [r.put(1), r.put(2), r.put(3), r.put(4), r.take(), r.put(4), r.take(), r.take(), r.take(), r.take()]
    return said
check('in, full, and out in order', play, [True, True, True, False, 1, True, 2, 3, 4, None])
def long():
    r = Ring(2)
    out = []
    for i in range(50):
        r.put(i)
        out.append(r.take())
    return out == list(range(50)) and len(r.places) == 2
check('round and round, with no more room', long)
def stay():
    r = Ring(3)
    for one in 'abc':
        r.put(one)
    before = [r.places.index(one) for one in 'bc']
    r.take()
    r.put('d')
    return [r.places.index(one) for one in 'bc'] == before
check('b and c stay in their places as a goes and d comes', stay)
```
```done
Nothing is moved and nothing is made new. Python's own is `collections.deque`.
```
```python answer
class Ring:
    def __init__(self, room):
        self.places = [None] * room
        self.first = 0
        self.held = 0

    def put(self, one):
        if self.held == len(self.places):
            return False
        self.places[(self.first + self.held) % len(self.places)] = one
        self.held += 1
        return True

    def take(self):
        if not self.held:
            return None
        one = self.places[self.first]
        self.first = (self.first + 1) % len(self.places)
        self.held -= 1
        return one
```

## Full, or empty?
Here is another ring, of the kind often written in C. It keeps where the first one is and where the next one goes, and **no count**.

Run it. Nothing can be put in. When `first == end`, the ring may be empty, or it may have gone all the way round and be full. The two look the same.

The usual cure costs one place: never fill the last one. Then `first == end` means empty, and the ring is full when one step more of `end` would reach `first`.

> **Then.** Mend `full`, without a count. A ring of 4 places holds 3.

```python start ends.py
class Ring:
    def __init__(self, room):
        self.places = [None] * room
        self.first = 0
        self.end = 0

    def empty(self):
        return self.first == self.end

    def full(self):
        return self.first == self.end

    def put(self, one):
        if self.full():
            return False
        self.places[self.end] = one
        self.end = (self.end + 1) % len(self.places)
        return True

    def take(self):
        if self.empty():
            return None
        one = self.places[self.first]
        self.first = (self.first + 1) % len(self.places)
        return one


ring = Ring(4)
print([ring.put(one) for one in 'abcd'], ring.take())
```
```python tests
def play():
    r = Ring(4)
    return [r.put(1), r.put(2), r.put(3), r.put(4), r.take(), r.put(4), r.take(), r.take(), r.take(), r.take()]
check('three in, full, and out in order', play, [True, True, True, False, 1, True, 2, 3, 4, None])
def long():
    r = Ring(3)
    out = []
    for i in range(50):
        r.put(i)
        r.put(i + 100)
        out += [r.take(), r.take()]
    return out[:6] == [0, 100, 1, 101, 2, 102] and not hasattr(r, 'held')
check('round and round, still with no count', long)
```
```done
`(self.end + 1) % len(self.places) == self.first`. One empty place is the price of telling full from empty with two numbers alone.
```
```python answer
class Ring:
    def __init__(self, room):
        self.places = [None] * room
        self.first = 0
        self.end = 0

    def empty(self):
        return self.first == self.end

    def full(self):
        return (self.end + 1) % len(self.places) == self.first

    def put(self, one):
        if self.full():
            return False
        self.places[self.end] = one
        self.end = (self.end + 1) % len(self.places)
        return True

    def take(self):
        if self.empty():
            return None
        one = self.places[self.first]
        self.first = (self.first + 1) % len(self.places)
        return one
```

## Keep only the last few
A program's log can grow without end. Often only the last thousand lines matter. So when the ring is full, a new one does not wait: it **writes over the oldest**.

Then nothing is ever refused, and the room never grows. What changes is which place is the oldest.

> **Then.** Write `Last(k)`, with `add(one)` and `all()`, which gives what it holds, the oldest first.

```python start last.py
class Last:
    """The last k things added."""

    def __init__(self, k):
        self.places = [None] * k
        self.next = 0
        self.held = 0

    def add(self, one):
        pass

    def all(self):
        return []


log = Last(3)
for line in ['start', 'load', 'run', 'stop', 'save']:
    log.add(line)
print(log.all())
```
```python tests
def after(k, things):
    last = Last(k)
    for one in things:
        last.add(one)
    return last.all()
check('the last three of five', lambda: after(3, [1, 2, 3, 4, 5]), [3, 4, 5])
check('fewer than it holds', lambda: after(3, [1, 2]), [1, 2])
check('just full', lambda: after(3, [1, 2, 3]), [1, 2, 3])
check('nothing yet', lambda: after(3, []), [])
check('many times round', lambda: after(4, range(103)), [99, 100, 101, 102])
def same_room():
    last = Last(5)
    for i in range(1000):
        last.add(i)
    return len(last.places) == 5
check('the room never grows', same_room)
def written_over():
    last = Last(3)
    for one in 'abc':
        last.add(one)
    before = list(last.places)
    last.add('d')
    # A deque moves nothing either, though its first place is another one after.
    return 1 if not isinstance(last.places, list) else sum(one != now for one, now in zip(before, last.places))
check('how many places change as a fourth comes into three', written_over, 1)
```
```done
A flight recorder works so: it always holds the last hours, and never fills up.
```
```python answer
class Last:
    def __init__(self, k):
        self.places = [None] * k
        self.next = 0
        self.held = 0

    def add(self, one):
        self.places[self.next] = one
        self.next = (self.next + 1) % len(self.places)
        self.held = min(self.held + 1, len(self.places))

    def all(self):
        k = len(self.places)
        oldest = (self.next - self.held) % k
        return [self.places[(oldest + i) % k] for i in range(self.held)]
```

## What this part gave you
- A chain changes in the middle in O(1), and is walked one link at a time.
- A stand-in node in front takes away the special case of the first.
- Two walkers at two speeds find rings, middles and entrances, with no room.
- A stack matches what closes with what was opened last, and holds what is still waiting.
- A ring of fixed room is a queue that never moves anything.

Python's `list` is a stack and `collections.deque` a queue at both ends. Now you know what they do inside.
