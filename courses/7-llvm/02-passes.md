workspace: llvm | LLVM
project: llvm2 | 2 · What a compiler does with it

# Write a compiler
Now from the other side, in Python. A tiny compiler: it takes `2 * (a + 3)`, and writes the language you can now read.

Python reads the words for us, and hands over a **tree**: at the top `*`, under it `2` and a smaller tree. To write it out, do the smaller trees first. Each gives back the name of its value. Then one line for the node itself.

A fresh name every time, and SSA comes by itself.

> **Try it.** Write the two lines for a node with two sides: emit the instruction, and give back its name.

```python start compiler.py
import ast

OPS = {ast.Add: 'add', ast.Sub: 'sub', ast.Mult: 'mul', ast.FloorDiv: 'sdiv'}


def compile_one(text):
    lines, names = [], set()

    def emit(node):
        """Writes what works this node out, and gives back its value: a number or a name."""
        if isinstance(node, ast.Constant):
            return str(node.value)
        if isinstance(node, ast.Name):
            names.add(node.id)
            return '%' + node.id
        left, right = emit(node.left), emit(node.right)
        op, name = OPS[type(node.op)], f'%t{len(lines) + 1}'
        return left

    out = emit(ast.parse(text, mode='eval').body)
    head = f'define i32 @f({", ".join(f"i32 %{one}" for one in sorted(names))}) {{'
    return '\n'.join([head, *lines, f'  ret i32 {out}', '}'])


print(compile_one('2 * (a + 3) - b'))
```
```python tests
check('a + 1', lambda: compile_one('a + 1'), 'define i32 @f(i32 %a) {\n  %t1 = add i32 %a, 1\n  ret i32 %t1\n}')
check('2 * (a + 3) - b', lambda: compile_one('2 * (a + 3) - b').split('\n')[1:5], ['  %t1 = add i32 %a, 3', '  %t2 = mul i32 2, %t1', '  %t3 = sub i32 %t2, %b', '  ret i32 %t3'])
check('only a number', lambda: compile_one('7').split('\n')[1], '  ret i32 7')
```
```done
Copy what it prints into an .ll file with a line "; run f(1, 2)", and run it. You have written a compiler.
```
```python answer
import ast

OPS = {ast.Add: 'add', ast.Sub: 'sub', ast.Mult: 'mul', ast.FloorDiv: 'sdiv'}


def compile_one(text):
    lines, names = [], set()

    def emit(node):
        if isinstance(node, ast.Constant):
            return str(node.value)
        if isinstance(node, ast.Name):
            names.add(node.id)
            return '%' + node.id
        left, right = emit(node.left), emit(node.right)
        op, name = OPS[type(node.op)], f'%t{len(lines) + 1}'
        lines.append(f'  {name} = {op} i32 {left}, {right}')
        return name

    out = emit(ast.parse(text, mode='eval').body)
    head = f'define i32 @f({", ".join(f"i32 %{one}" for one in sorted(names))}) {{'
    return '\n'.join([head, *lines, f'  ret i32 {out}', '}'])
```

# Work it out beforehand
`60 * 60 * 24` never changes. Why work it out each time the program runs? The compiler does it once. This is **constant folding**.

Here an instruction is a small list: name, what it does, and two values. A value is a number, or the name of an earlier line.

Go along the lines. Keep a note of the names that turned out to be plain numbers, and put the number wherever the name is used. If then both sides are numbers, work it out, and the line is gone.

One pass folds whole chains, since each name is made before it is used.

> **Try it.** Write the body of the loop.

```python start fold.py
DOES = {'add': lambda a, b: a + b, 'sub': lambda a, b: a - b, 'mul': lambda a, b: a * b}


def fold(lines):
    known, out = {}, []
    for name, op, a, b in lines:
        # put numbers in place of names that are known; then, are both numbers?
        out.append((name, op, a, b))
    return out, known


program = [('%h', 'mul', 60, 60), ('%d', 'mul', '%h', 24),
           ('%x', 'add', '%n', '%d'), ('%y', 'mul', '%x', '%h')]
lines, known = fold(program)
for one in lines:
    print(*one)
print('known:', known)
```
```python tests
check('seconds of a day', lambda: fold(program), ([('%x', 'add', '%n', 86400), ('%y', 'mul', '%x', 3600)], {'%h': 3600, '%d': 86400}))
check('nothing to fold', lambda: fold([('%a', 'add', '%x', 1)]), ([('%a', 'add', '%x', 1)], {}))
check('all of it', lambda: fold([('%a', 'add', 1, 2), ('%b', 'sub', '%a', 3)]), ([], {'%a': 3, '%b': 0}))
```
```done
A walk over the program that makes it better and does not change what it means: that is a pass. LLVM has hundreds.
```
```python answer
DOES = {'add': lambda a, b: a + b, 'sub': lambda a, b: a - b, 'mul': lambda a, b: a * b}


def fold(lines):
    known, out = {}, []
    for name, op, a, b in lines:
        a, b = known.get(a, a), known.get(b, b)
        if isinstance(a, int) and isinstance(b, int):
            known[name] = DOES[op](a, b)
        else:
            out.append((name, op, a, b))
    return out, known


program = [('%h', 'mul', 60, 60), ('%d', 'mul', '%h', 24),
           ('%x', 'add', '%n', '%d'), ('%y', 'mul', '%x', '%h')]
```

# Nobody asks for it
A value that is never used need not be worked out. After other passes there is a lot of that lying about.

Which lines are needed? Not those that are used *somewhere*: they may be used only by a line that is itself not needed. So go **backwards**, from what is given back. That is needed. So is whatever it is made of, and so on.

One walk from the end to the beginning is enough, since a name is made before it is used.

A `store` or a call must stay, though no one uses its value: it **does** something.

> **Try it.** Write `clean(lines, out)`. `out` is the name that is given back.

```python start dead.py
DOES_SOMETHING = {'store', 'call'}


def clean(lines, out):
    needed, kept = {out}, []
    for name, op, a, b in reversed(lines):
        kept.append((name, op, a, b))
    return kept[::-1]


program = [('%a', 'add', '%x', 1), ('%b', 'mul', '%a', '%a'), ('%c', 'add', '%b', 3),
           ('%s', 'store', '%a', '%p'), ('%d', 'sub', '%a', 1), ('%e', 'mul', '%d', 2)]
for one in clean(program, '%e'):
    print(*one)
```
```python tests
check('b and c go', lambda: [one[0] for one in clean(program, '%e')], ['%a', '%s', '%d', '%e'])
check('what the store needs stays', lambda: [one[0] for one in clean([('%a', 'add', 1, 2), ('%s', 'store', '%a', '%p')], None)], ['%a', '%s'])
check('nothing is asked for', lambda: clean([('%a', 'add', 1, 2)], None), [])
```
```done
Forwards to fold, backwards to clean. In which direction a pass goes follows from what it has to know.
```
```python answer
DOES_SOMETHING = {'store', 'call'}


def clean(lines, out):
    needed, kept = {out}, []
    for name, op, a, b in reversed(lines):
        if name in needed or op in DOES_SOMETHING:
            kept.append((name, op, a, b))
            needed |= {a, b}
    return kept[::-1]


program = [('%a', 'add', '%x', 1), ('%b', 'mul', '%a', '%a'), ('%c', 'add', '%b', 3),
           ('%s', 'store', '%a', '%p'), ('%d', 'sub', '%a', 1), ('%e', 'mul', '%d', 2)]
```

# I have seen this before
`a[i] = a[i] + 1` works out the address of `a[i]` twice. The second time, take the first.

Here SSA shines. If two lines do the same with the same values, the results are the same, always. No name ever changes, so nothing can have come between.

Keep a dictionary: from what is done, and with what, to the name that holds it. And for adding and multiplying the order does not count: `a + b` is `b + a`. Put the two in one fixed order before you look.

> **Try it.** Write `share(lines)`. It gives the lines that are left, and which name now stands for which.

```python start same.py
EITHER_WAY = {'add', 'mul'}


def share(lines):
    seen, same, out = {}, {}, []
    for name, op, a, b in lines:
        a, b = same.get(a, a), same.get(b, b)
        out.append((name, op, a, b))
    return out, same


program = [('%p', 'add', '%a', '%i'), ('%q', 'add', '%i', '%a'), ('%x', 'mul', '%p', 2),
           ('%y', 'mul', '%q', 2), ('%z', 'sub', '%x', '%y')]
lines, same = share(program)
for one in lines:
    print(*one)
print(same)
```
```python tests
check('two of them go', lambda: share(program), ([('%p', 'add', '%a', '%i'), ('%x', 'mul', '%p', 2), ('%z', 'sub', '%x', '%x')], {'%q': '%p', '%y': '%x'}))
check('a - b is not b - a', lambda: len(share([('%x', 'sub', '%a', '%b'), ('%y', 'sub', '%b', '%a')])[0]), 2)
check('another sign is another thing', lambda: len(share([('%x', 'add', '%a', 1), ('%y', 'mul', '%a', 1)])[0]), 2)
```
```done
And x - x is 0, which folding would find next. Passes feed each other, so they are run in turn, several times.
```
```python answer
EITHER_WAY = {'add', 'mul'}


def share(lines):
    seen, same, out = {}, {}, []
    for name, op, a, b in lines:
        a, b = same.get(a, a), same.get(b, b)
        key = (op, *sorted((a, b), key=str)) if op in EITHER_WAY else (op, a, b)
        if key in seen:
            same[name] = seen[key]
        else:
            seen[key] = name
            out.append((name, op, a, b))
    return out, same


program = [('%p', 'add', '%a', '%i'), ('%q', 'add', '%i', '%a'), ('%x', 'mul', '%p', 2),
           ('%y', 'mul', '%q', 2), ('%z', 'sub', '%x', '%y')]
```

# From memory to names
A compiler first gives each variable a place in memory, as you saw. Now get rid of the places. In one block it is easy:

- A `store` writes nothing down but a note: in this place there is now **that** value.
- A `load` is no work: its name stands for the value in the note.

Across blocks it takes phis, where two ways meet with different notes. LLVM calls it `mem2reg`, and it is the pass that makes all others work, since they look at names and not at memory.

> **Try it.** Write it for one block. A line is `(name, op, a, b)`: for a store `a` is the value and `b` the place, for a load `a` is the place.

```python start names.py
def to_names(lines):
    places = {name for name, op, *_ in lines if op == 'alloca'}
    note, stands_for, out = {}, {}, []
    for name, op, a, b in lines:
        a, b = stands_for.get(a, a), stands_for.get(b, b)
        out.append((name, op, a, b))
    return out, stands_for


# x = 1; x = x + n; y = x * x
program = [('%x', 'alloca', None, None), ('%y', 'alloca', None, None), (None, 'store', 1, '%x'),
           ('%1', 'load', '%x', None), ('%2', 'add', '%1', '%n'), (None, 'store', '%2', '%x'),
           ('%3', 'load', '%x', None), ('%4', 'mul', '%3', '%3'), (None, 'store', '%4', '%y')]
for one in to_names(program)[0]:
    print(*(each for each in one if each is not None))
```
```python tests
check('nine lines become two', lambda: to_names(program)[0], [('%2', 'add', 1, '%n'), ('%4', 'mul', '%2', '%2')])
check('the loads stand for values', lambda: to_names(program)[1], {'%1': 1, '%3': '%2'})
check('memory of others is left alone', lambda: to_names([(None, 'store', 5, '%p'), ('%a', 'load', '%p', None)])[0], [(None, 'store', 5, '%p'), ('%a', 'load', '%p', None)])
```
```done
Why not for memory of others? Somebody else may hold the same address, and write there in between.
```
```python answer
def to_names(lines):
    places = {name for name, op, *_ in lines if op == 'alloca'}
    note, stands_for, out = {}, {}, []
    for name, op, a, b in lines:
        a, b = stands_for.get(a, a), stands_for.get(b, b)
        if op == 'alloca':
            continue
        if op == 'store' and b in places:
            note[b] = a
        elif op == 'load' and a in places:
            stands_for[name] = note[a]
        else:
            out.append((name, op, a, b))
    return out, stands_for


program = [('%x', 'alloca', None, None), ('%y', 'alloca', None, None), (None, 'store', 1, '%x'),
           ('%1', 'load', '%x', None), ('%2', 'add', '%1', '%n'), (None, 'store', '%2', '%x'),
           ('%3', 'load', '%x', None), ('%4', 'mul', '%3', '%3'), (None, 'store', '%4', '%y')]
```

# Who must come first?
When may a value of one block be used in another? Only if **every** way there leads through the first. Then that block *dominates* the other.

It decides where phis are needed, and what may be moved out of a loop.

To find it: a block is dominated by itself, and by whatever dominates **all** the blocks that lead to it. Begin with "everybody dominates everybody", apply the rule over and over, and stop when nothing changes.

- In the grid: a row for each block, and who dominates it.

> **Try it.** Write the rule.

```python start dominate.py
def dominators(leads_to, entry):
    blocks = list(leads_to)
    comes_from = {b: [a for a in blocks if b in leads_to[a]] for b in blocks}
    by = {b: set(blocks) for b in blocks}
    by[entry] = {entry}
    changed = True
    while changed:
        changed = False
        for b in blocks:
            if b == entry:
                continue
            new = by[b]                    # itself, and who dominates all that lead here
            if new != by[b]:
                by[b], changed = new, True
    return by


graph = {'entry': ['test'], 'test': ['body', 'done'], 'body': ['left', 'right'],
         'left': ['next'], 'right': ['next'], 'next': ['test'], 'done': []}
by = dominators(graph, 'entry')
for block, all in by.items():
    print(f'{block:6}', sorted(all, key=list(graph).index))
print('@grid dominated-by', [[int(a in by[b]) for a in graph] for b in graph])
```
```python tests
check('left and right do not dominate what follows', lambda: dominators(graph, 'entry')['next'], {'entry', 'test', 'body', 'next'})
check('the end', lambda: dominators(graph, 'entry')['done'], {'entry', 'test', 'done'})
check('a straight line', lambda: dominators({'a': ['b'], 'b': ['c'], 'c': []}, 'a')['c'], {'a', 'b', 'c'})
check('round a ring', lambda: dominators({'a': ['b'], 'b': ['c'], 'c': ['b']}, 'a'), {'a': {'a'}, 'b': {'a', 'b'}, 'c': {'a', 'b', 'c'}})
```
```done
Begin with too much, and take away until it holds. Many of a compiler's questions are answered this way.
```
```python answer
def dominators(leads_to, entry):
    blocks = list(leads_to)
    comes_from = {b: [a for a in blocks if b in leads_to[a]] for b in blocks}
    by = {b: set(blocks) for b in blocks}
    by[entry] = {entry}
    changed = True
    while changed:
        changed = False
        for b in blocks:
            if b == entry:
                continue
            new = {b} | set.intersection(*(by[a] for a in comes_from[b])) if comes_from[b] else {b}
            if new != by[b]:
                by[b], changed = new, True
    return by


graph = {'entry': ['test'], 'test': ['body', 'done'], 'body': ['left', 'right'],
         'left': ['next'], 'right': ['next'], 'next': ['test'], 'done': []}
```

# Cheaper ways to say it
Not all instructions cost the same. Multiplying takes a few steps, shifting takes one, and dividing takes twenty or more. So look through a small window at each line, and ask whether there is a **cheaper one that means the same**:

- `x * 8` is `x << 3`, for any power of two.
- `x + 0` and `x * 1` are just x.
- `x * 0` is 0.

Careful: `x / 4` is not `x >> 2` when x may be below 0. -7 / 4 is -1, and -7 >> 2 is -2. Most mistakes in compilers are of this kind.

> **Try it.** Write `cheaper(op, a, b)`. It gives another `(op, a, b)`, or just a value. `b` is the number.

```python start cheap.py
def cheaper(op, a, b):
    return (op, a, b)


for op, b in [('mul', 8), ('mul', 1), ('add', 0), ('mul', 0), ('mul', 7), ('sdiv', 4)]:
    print(op, '%x', b, '->', cheaper(op, '%x', b))
```
```python tests
check('times 8', lambda: cheaper('mul', '%x', 8), ('shl', '%x', 3))
check('times 1, plus 0', lambda: (cheaper('mul', '%x', 1), cheaper('add', '%x', 0), cheaper('sub', '%x', 0)), ('%x', '%x', '%x'))
check('times 0', lambda: cheaper('mul', '%x', 0), 0)
check('times 7 stays', lambda: cheaper('mul', '%x', 7), ('mul', '%x', 7))
check('dividing stays', lambda: cheaper('sdiv', '%x', 4), ('sdiv', '%x', 4))
check('dividing what is never below 0', lambda: cheaper('udiv', '%x', 4), ('lshr', '%x', 2))
check('below nothing', lambda: cheaper('mul', '%x', -4), ('mul', '%x', -4))
```
```done
LLVM holds thousands of such rules, and a machine proves each of them, since people get them wrong.
```
```python answer
def cheaper(op, a, b):
    power = b > 0 and b & (b - 1) == 0
    if op == 'mul' and b == 0:
        return 0
    if (op in ('mul', 'udiv', 'sdiv') and b == 1) or (op in ('add', 'sub') and b == 0):
        return a
    if op == 'mul' and power:
        return ('shl', a, b.bit_length() - 1)
    if op == 'udiv' and power:
        return ('lshr', a, b.bit_length() - 1)
    return (op, a, b)
```

# A thousand names, sixteen places
At the end there is a real machine, with 16 registers, or 32. The program has thousands of names. Who goes where?

Two names may share a register if they are never **needed at the same time**. A name is needed from the line that makes it to the last line that uses it.

Go along the lines. Keep a pile of free registers. When a name is made, take one. When it was used for the last time, its register is free again, for the very name made on that line too.

Is none free? Then one has to go to memory, which is slow. It is called a spill.

> **Try it.** Write the freeing and the taking. Take the lowest free number.

```python start places.py
def place(lines, count):
    last = {}
    for at, (name, *used) in enumerate(lines):
        for one in used:
            last[one] = at                       # where it is used for the last time
    free, at_home, spilled = list(range(count)), {}, []
    for at, (name, *used) in enumerate(lines):
        # free the registers of those used here for the last time; then take one for name
        pass
    return at_home, spilled


program = [('a',), ('b',), ('c', 'a', 'b'), ('d', 'c', 'a'), ('e', 'd'), ('f', 'e', 'c')]
print(place(program, 3))
print(place(program, 2))
```
```python tests
check('three registers are enough', lambda: place(program, 3), ({'a': 0, 'b': 1, 'c': 1, 'd': 0, 'e': 0, 'f': 0}, []))
check('a chain needs only one', lambda: place([('a',), ('b', 'a'), ('c', 'b')], 1), ({'a': 0, 'b': 0, 'c': 0}, []))
check('too few', lambda: place([('a',), ('b',), ('c', 'a', 'b')], 1), ({'a': 0, 'c': 0}, ['b']))
check('used twice on one line', lambda: place([('a',), ('b', 'a', 'a'), ('c', 'b')], 1), ({'a': 0, 'b': 0, 'c': 0}, []))
```
```done
On a graphics card it matters even more: the fewer registers a thread takes, the more threads fit on the card.
```
```python answer
def place(lines, count):
    last = {}
    for at, (name, *used) in enumerate(lines):
        for one in used:
            last[one] = at
    free, at_home, spilled = list(range(count)), {}, []
    for at, (name, *used) in enumerate(lines):
        for one in set(used):
            if last[one] == at and one in at_home:
                free.append(at_home[one])
        if free:
            at_home[name] = min(free)
            free.remove(at_home[name])
        else:
            spilled.append(name)
    return at_home, spilled


program = [('a',), ('b',), ('c', 'a', 'b'), ('d', 'c', 'a'), ('e', 'd'), ('f', 'e', 'c')]
```
