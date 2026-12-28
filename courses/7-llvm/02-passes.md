workspace: llvm | LLVM
project: llvm2 | 2 · What a compiler does with it

# Write a compiler
## From a tree to lines
Now from the other side, in Python. A tiny compiler: it takes `2 * (a + 3)`, and writes the language you can now read.

Python reads the words for us, and hands over a **tree**: at the top `*`, under it `2` and a smaller tree. To write it out, do the smaller trees first. Each gives back the name of its value. Then one line for the node itself.

```diagram
down
title: The tree Python hands over for 2 * (a + 3) - b: the smaller trees are written out first
minus{-}:::5 --> times{*}:::5
minus --> b(b):::1
times --> two(2):::0
times --> plus{+}:::5
plus --> a(a):::1
plus --> three(3):::0
```

A fresh name every time, and SSA comes by itself.

**In practice.** CPython, a widely used implementation of Python, turns a program into a tree and then into instructions called bytecode. Python's disassembler lets you read those instructions.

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

## A minus before a value
`-a` has one side, not two: Python hands it over as a node of its own, an `ast.UnaryOp` whose `op` is `ast.USub` and whose one side is `operand`. The language has no minus of one side, but `0 - a` is the same.

> **Then.** Write `compile_two(text)`, as `compile_one` is, which also writes `-x` as `sub i32 0, x`.

```python start minus.py on
def compile_two(text):
    """As compile_one, and a minus before a value becomes sub i32 0 and that value."""
    return compile_one(text)


print(compile_two('-(a + 1) * b'))
```
```python tests
check('a minus alone', lambda: compile_two('-a'), 'define i32 @f(i32 %a) {\n  %t1 = sub i32 0, %a\n  ret i32 %t1\n}')
check('inside a sum', lambda: compile_two('-(a + 1) * b').split('\n')[1:4], ['  %t1 = add i32 %a, 1', '  %t2 = sub i32 0, %t1', '  %t3 = mul i32 %t2, %b'])
check('what compile_one did stays the same', lambda: compile_two('2 * (a + 3) - b'), compile_one('2 * (a + 3) - b'))
```
```done
One more kind of node, two more lines. A real front end is this, for every kind of node its language has.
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



def compile_two(text):
    lines, names = [], set()

    def emit(node):
        if isinstance(node, ast.Constant):
            return str(node.value)
        if isinstance(node, ast.Name):
            names.add(node.id)
            return '%' + node.id
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
            value = emit(node.operand)
            name = f'%t{len(lines) + 1}'
            lines.append(f'  {name} = sub i32 0, {value}')
            return name
        left, right = emit(node.left), emit(node.right)
        op, name = OPS[type(node.op)], f'%t{len(lines) + 1}'
        lines.append(f'  {name} = {op} i32 {left}, {right}')
        return name

    out = emit(ast.parse(text, mode='eval').body)
    head = f'define i32 @f({", ".join(f"i32 %{one}" for one in sorted(names))}) {{'
    return '\n'.join([head, *lines, f'  ret i32 {out}', '}'])
```

# Work it out beforehand
## Constant folding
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
check('5 less 3 is 2: a sub is folded the way round it is written', lambda: fold([('%a', 'add', 1, 4), ('%b', 'sub', '%a', 3)]), ([], {'%a': 5, '%b': 2}))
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

## Half known
`(x + 3) + 4` has no line both of whose sides are numbers, and still it is `x + 7`. An add of a number to a name that was itself a name plus a number can add the two numbers at once.

**In practice.** A compiler can put the fixed numbers in a long sum beside one another so that they can be added beforehand. LLVM calls a pass that rearranges calculations this way Reassociate.

> **Then.** Write `fold_more(lines)`: an `add` of a number to a name that was made by an `add` of a name and a number becomes one add of the first name and the two numbers together. Every line stays; only what it adds changes.

```python start more.py on
def fold_more(lines):
    """x + 3, then that + 4, becomes x + 7. Gives the lines, each kept."""
    return list(lines)


for one in fold_more([('%a', 'add', '%x', 3), ('%b', 'add', '%a', 4), ('%c', 'add', '%b', '%y')]):
    print(*one)
```
```python tests
check('one step on', lambda: fold_more([('%a', 'add', '%x', 3), ('%b', 'add', '%a', 4)]), [('%a', 'add', '%x', 3), ('%b', 'add', '%x', 7)])
check('a chain', lambda: fold_more([('%a', 'add', '%x', 1), ('%b', 'add', '%a', 1), ('%c', 'add', '%b', 1)])[-1], ('%c', 'add', '%x', 3))
check('two names are not folded', lambda: fold_more([('%a', 'add', '%x', 1), ('%b', 'add', '%a', '%y')]), [('%a', 'add', '%x', 1), ('%b', 'add', '%a', '%y')])
check('a multiply is left as it is', lambda: fold_more([('%a', 'mul', '%x', 2), ('%b', 'add', '%a', 4)]), [('%a', 'mul', '%x', 2), ('%b', 'add', '%a', 4)])
```
```done
`%a` is still there, and nobody uses it now. The next lesson's pass is the one that takes it away.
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



def fold_more(lines):
    plus, out = {}, []
    for name, op, a, b in lines:
        if op == 'add' and isinstance(b, int) and a in plus:
            a, b = plus[a][0], plus[a][1] + b
        if op == 'add' and isinstance(b, int) and isinstance(a, str):
            plus[name] = (a, b)
        out.append((name, op, a, b))
    return out
```

# Nobody asks for it
## Backwards from the end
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

## Passes in turn
One pass alone does little. Fold first, and lines that turned into numbers are gone; then clean, and what only they used goes too. A compiler runs its passes one after another, as a **pipeline**.

**In practice.** LLVM has a tool called opt that lets you choose passes and see what they change. Trying two passes in the opposite order can show why a compiler returns to a pass it has run before.

> **Then.** `fold` is given here. Write `optimise(lines, out)`: fold, then clean from what is given back, which may itself have become a number. It gives the lines left, and what is given back.

```python start pipeline.py on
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


def optimise(lines, out):
    """Fold, then clean: the lines left, and what is given back (a name or a number)."""
    return [], 0  # placeholder: replace this line


lines, given = optimise([('%h', 'mul', 60, 60), ('%d', 'mul', '%h', 24), ('%u', 'add', '%n', 1),
                         ('%x', 'add', '%n', '%d')], '%x')
for one in lines:
    print(*one)
print('gives back', given)
```
```python tests
check('folded and cleaned', lambda: optimise([('%h', 'mul', 60, 60), ('%d', 'mul', '%h', 24), ('%u', 'add', '%n', 1), ('%x', 'add', '%n', '%d')], '%x'), ([('%x', 'add', '%n', 86400)], '%x'))
check('all of it known', lambda: optimise([('%a', 'add', 2, 3), ('%b', 'mul', '%a', 4)], '%b'), ([], 20))
check('a store stays', lambda: optimise([('%a', 'add', 2, 3), ('%s', 'store', '%n', '%p')], '%a'), ([('%s', 'store', '%n', '%p')], 5))
```
```done
Four lines became one, and the hour, the day and the unused add are gone. Neither pass alone could have done it.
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


def optimise(lines, out):
    folded, known = fold(lines)
    given = known.get(out, out)
    return clean(folded, given), given
```

# I have seen this before
## The same twice
`a[i] = a[i] + 1` works out the address of `a[i]` twice. The second time, take the first.

Here SSA shines. If two lines do the same with the same values, the results are the same, always. No name ever changes, so nothing can have come between.

Keep a dictionary: from what is done, and with what, to the name that holds it. And for adding and multiplying the order does not count: `a + b` is `b + a`. Put the two in one fixed order before you look.

**In practice.** This is common subexpression elimination. It seldom helps with two calls to a function the compiler cannot see into, since the second might do something else. So programmers keep the result of a costly call in a variable themselves.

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

## Nothing left over
After sharing, `%z` is `%x - %x`. Whatever `%x` is, that is 0, and the line can go. The same for `x xor x`. Such a rule needs to know only that the two sides are one name, and SSA makes that certain.

> **Then.** Write `share_more(lines)`: share as before, and then a `sub` or `xor` whose two sides are one name is 0, noted in `same` and left out.

```python start zero.py on
def share_more(lines):
    """As share, and a sub or xor of a name with itself is 0."""
    return share(lines)


lines, same = share_more(program)
for one in lines:
    print(*one)
print(same)
```
```python tests
check('x - x is gone', lambda: share_more(program)[0], [('%p', 'add', '%a', '%i'), ('%x', 'mul', '%p', 2)])
check('and it is 0', lambda: share_more(program)[1]['%z'], 0)
check('xor too', lambda: share_more([('%a', 'xor', '%n', '%n')]), ([], {'%a': 0}))
check('two names are left alone', lambda: share_more([('%a', 'sub', '%n', '%m')])[0], [('%a', 'sub', '%n', '%m')])
```
```done
Sharing made the two sides one name, and the next rule saw it. This is why passes are run again and again: each gives the next something to find.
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



def share_more(lines):
    shared, same = share(lines)
    out = []
    for name, op, a, b in shared:
        a, b = same.get(a, a), same.get(b, b)
        if op in ('sub', 'xor') and a == b:
            same[name] = 0
        else:
            out.append((name, op, a, b))
    return out, same
```

# From memory to names
## Notes in place of places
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

## A place handed away
Once a place's address is handed to a call, the function called may write there, and nobody here can see it. Such a place has **escaped**: its loads and stores must stay as they are.

**In practice.** A compiler can sometimes put the body of a called function in place of the call. This is called inlining. It may then see exactly what happens to an address passed there and remove the need for that place in memory.

> **Then.** Write `to_names_safe(lines)`: as `to_names`, but a place that is ever handed to a `call`, as its `a`, keeps its `alloca`, its stores and its loads.

```python start escaped.py on
def to_names_safe(lines):
    """As to_names, but a place handed to a call stays a place."""
    return to_names(lines)


handed = [('%x', 'alloca', None, None), ('%y', 'alloca', None, None), (None, 'store', 1, '%x'),
          (None, 'store', 2, '%y'), ('%c', 'call', '%y', None), ('%1', 'load', '%x', None),
          ('%2', 'load', '%y', None), ('%3', 'add', '%1', '%2')]
for one in to_names_safe(handed)[0]:
    print(*(each for each in one if each is not None))
```
```python tests
_handed = [('%x', 'alloca', None, None), ('%y', 'alloca', None, None), (None, 'store', 1, '%x'), (None, 'store', 2, '%y'), ('%c', 'call', '%y', None), ('%1', 'load', '%x', None), ('%2', 'load', '%y', None), ('%3', 'add', '%1', '%2')]
check('the place handed away stays', lambda: to_names_safe(_handed)[0], [('%y', 'alloca', None, None), (None, 'store', 2, '%y'), ('%c', 'call', '%y', None), ('%2', 'load', '%y', None), ('%3', 'add', 1, '%2')])
check('the other becomes a name', lambda: to_names_safe(_handed)[1], {'%1': 1})
check('with no call it is as before', lambda: to_names_safe(program), to_names(program))
```
```done
`%x` became the number 1, and `%y` stayed in memory, since the call may change it. One handed-out address can keep a whole loop slow.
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



def to_names_safe(lines):
    handed = {a for name, op, a, b in lines if op == 'call'}
    places = {name for name, op, *_ in lines if op == 'alloca' and name not in handed}
    note, stands_for, out = {}, {}, []
    for name, op, a, b in lines:
        a, b = stands_for.get(a, a), stands_for.get(b, b)
        if op == 'alloca' and name in places:
            continue
        if op == 'store' and b in places:
            note[b] = a
        elif op == 'load' and a in places:
            stands_for[name] = note[a]
        else:
            out.append((name, op, a, b))
    return out, stands_for
```

# Who must come first?
## Every way leads through it
When may a value of one block be used in another? Only if **every** way there leads through the first. Then that block *dominates* the other.

It decides where phis are needed, and what may be moved out of a loop.

To find it: a block is dominated by itself, and by whatever dominates **all** the blocks that lead to it. Begin with "everybody dominates everybody", apply the rule over and over, and stop when nothing changes.

- In the grid: a row for each block, and who dominates it.

**In practice.** The same question helps to find what fills up a program's memory. Eclipse Memory Analyzer, a tool for Java programs, shows a dominator tree: which piece of data, once let go, would free which others.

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

## The nearest one
Of all that dominate a block, one is nearest: the **immediate dominator**, the last block every way here must pass before it arrives. Each block but the entry has exactly one, so they make a tree.

```diagram
down
title: The dominator tree of the graph above: each block hangs under its nearest dominator
entry[entry]:::0 --> test[test]:::1
test --> body[body]:::2
test --> done(done):::3
body --> left(left):::4
body --> right(right):::4
body --> next(next):::4
```

The tree is what a compiler walks to place its phis.

> **Then.** Write `nearest(by)`: for each block but the entry, its nearest dominator: of those that dominate it, not itself, the one with the most dominators of its own.

```python start nearest.py on
def nearest(by):
    """Each block's nearest dominator, other than itself; the entry is left out."""
    return {}


print(nearest(dominators(graph, 'entry')))
```
```python tests
check('next hangs under body', lambda: nearest(dominators(graph, 'entry'))['next'], 'body')
check('done under test', lambda: nearest(dominators(graph, 'entry'))['done'], 'test')
check('the whole tree', lambda: nearest(dominators(graph, 'entry')), {'test': 'entry', 'body': 'test', 'left': 'body', 'right': 'body', 'next': 'body', 'done': 'test'})
check('a straight line', lambda: nearest(dominators({'a': ['b'], 'b': ['c'], 'c': []}, 'a')), {'b': 'a', 'c': 'b'})
```
```done
`next` hangs under `body`, though `left` and `right` lead to it: neither lies on every way there.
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



def nearest(by):
    return {block: max(all - {block}, key=lambda one: len(by[one])) for block, all in by.items() if len(all) > 1}
```

# Cheaper ways to say it
## A small window
Not all instructions cost the same. Multiplying takes a few steps, shifting takes one, and dividing takes twenty or more. So look through a small window at each line, and ask whether there is a **cheaper one that means the same**:

- `x * 8` is `x << 3`, for any power of two.
- `x + 0` and `x * 1` are just x.
- `x * 0` is 0.

| Instruction | Cycles, about |
|---|---:|
| shift | 1 |
| add | 1 |
| multiply | 3 |
| divide | 25 |

Careful: `x / 4` is not `x >> 2` when x may be below 0. -7 / 4 is -1, and -7 >> 2 is -2. Most mistakes in compilers are of this kind.

**In practice.** When a whole number is divided by a fixed number such as ten, a compiler can sometimes use multiplication and shifts instead. The numbers chosen for the multiplication are often called magic numbers.

> **Try it.** Write `cheaper(op, a, b)`. It gives another `(op, a, b)`, or just a value. `b` is the number.

```python start cheap.py
def cheaper(op, a, b):
    return ('', '', 0)  # placeholder: replace this line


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
LLVM's writers use a tool called Alive2 to check that changes like these give the right answer.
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

## One shift and one add
A multiply by a number that is not a power of two can still be cheaper. `x * 9` is `x * 8 + x`: one shift and one add, two cycles in place of three. And `x * 7` is `x * 8 - x`.

> **Then.** Write `cheaper2(a, b)` for `mul` by a number one above a power of two, as `('add', ('shl', a, k), a)`, or one below, as `('sub', ('shl', a, k), a)`. Any other number gives `cheaper('mul', a, b)`.

```python start nine.py on
def cheaper2(a, b):
    """a * b with a shift and an add or a sub, where b is one off a power of two."""
    return cheaper('mul', a, b)


for b in (9, 7, 17, 8, 6):
    print('%x *', b, '->', cheaper2('%x', b))
```
```python tests
check('times 9', lambda: cheaper2('%x', 9), ('add', ('shl', '%x', 3), '%x'))
check('times 7', lambda: cheaper2('%x', 7), ('sub', ('shl', '%x', 3), '%x'))
check('times 17', lambda: cheaper2('%x', 17), ('add', ('shl', '%x', 4), '%x'))
check('times 8, as before', lambda: cheaper2('%x', 8), ('shl', '%x', 3))
check('times 6 stays', lambda: cheaper2('%x', 6), ('mul', '%x', 6))
check('times 3', lambda: cheaper2('%x', 3), ('add', ('shl', '%x', 1), '%x'))
```
```done
Whether it pays depends on the machine: on some, a multiply is as quick as a shift and an add together. So such rules are written for each machine, and the machine's numbers decide.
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



def cheaper2(a, b):
    power = lambda n: n > 0 and n & (n - 1) == 0
    if power(b) or b <= 2:
        return cheaper('mul', a, b)
    if power(b - 1):
        return ('add', ('shl', a, (b - 1).bit_length() - 1), a)
    if power(b + 1):
        return ('sub', ('shl', a, (b + 1).bit_length() - 1), a)
    return cheaper('mul', a, b)
```

# A thousand names, sixteen places
## Who is needed when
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

## How few will do
A card's thread gets as many registers as it needs, up to a limit, and the card's registers are shared among all its threads. So the fewest a program needs with no spill decides how many threads fit at once.

**In practice.** A compiler can be told to limit how many registers a thread uses. Set the limit too low and some values spill into slower memory. CUDA's profiling tools can help you see whether the extra threads were worth those spills.

> **Then.** Write `fewest(lines)`: the fewest registers with which `place` spills nothing.

```python start fewest.py on
def fewest(lines):
    """The fewest registers with which nothing is spilled."""
    return 0


print('this program needs', fewest(program), 'registers')
```
```python tests
check('the program here', lambda: fewest(program), 2)
check('a chain', lambda: fewest([('a',), ('b', 'a'), ('c', 'b')]), 1)
check('three at once', lambda: fewest([('a',), ('b',), ('c',), ('d', 'a', 'b', 'c')]), 3)
```
```done
Two registers for six names. A card's thread that needs 32 lets twice as many threads in as one that needs 64.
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



def fewest(lines):
    count = 0
    while place(lines, count)[1]:
        count += 1
    return count
```
