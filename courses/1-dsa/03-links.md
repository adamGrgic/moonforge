workspace: dsa | Data Structures and Algorithms
project: dsa3 | 3 · Links, stacks and queues

# A chain
A list has to lie in one piece. A **linked list** does not: each thing says where the next one is. It is a treasure hunt.

- Putting one in costs O(1), wherever it is: two links change, nothing moves.
- Getting to the 5,000th takes 5,000 steps. There is no address to work out.

On a real machine chains are slow to walk, since every step may go to a far part of memory. Still, they are inside everything that has to change in the middle.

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

# Turn the chain round
This is asked in more interviews than anything else, since it shows whether you can keep three things in your head.

Walk along, and make each link point **back** instead of on. The trouble: once you turn a link, you have lost the way on. So keep it first.

At each step:

1. remember the next one,
2. point this one back,
3. move both fingers along.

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

# The slow and the fast
Somebody made a mistake, and the last link of a chain points back into the middle. Whoever walks it never arrives. How do you find out, with no room to remember where you have been?

Send **two walkers**. One takes one step at a time, the other two.

- If the chain ends, the fast one gets there.
- If it goes round, the fast one comes up behind the slow one. It gains one step each turn, so it cannot jump past.

> **Try it.** Write `goes_round(first)`. Then use the same two walkers for `middle(first)`: when the fast one is at the end, where is the slow one?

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

# A stack
A **stack** is a pile of plates: what was put on last comes off first. In Python a list is one, with `append` and `pop`.

It is right wherever something has to be finished before what it stands in can be finished. Undo is a stack. So are the calls of a running program.

And so are brackets. In `{ [ ( ) ] }` the bracket that closes must match **the last one still open**.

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

# The next warmer day
For each day, how long until it is warmer? Looking ahead from every day is O(n²).

Keep a pile of days that **still wait** for a warmer one. They get cooler towards the top: a day that was warmer than the one under it would have answered it already.

A new day comes. While it is warmer than the top of the pile, the top has its answer, and goes. Then the new day waits too.

Each day goes on once and off once: O(n). It is called a **monotonic stack**.

> **Try it.** Write `wait(days)`. Put places on the pile, not temperatures. A day that never gets warmer says 0.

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

# A queue, in a ring
A **queue** is a line at a counter: first come, first served. Taking the first from a list moves all the others up, O(n).

So do not move them. Keep a fixed row of places, and remember where the first one stands and how many there are. When the end of the row is reached, go on **at the front**. The row has become a ring.

`%` does that: in a ring of 4 places, place 5 is `5 % 4`, which is 1.

Sound, network cards and keyboards all hand over their data through rings like this.

> **Try it.** Write `put` and `take`. `put` says False when the ring is full, `take` says None when it is empty.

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
