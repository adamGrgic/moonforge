workspace: history | A history of mathematics
project: hist6 | 6 · Infinity, and what cannot be done
in: history | A history of mathematics

# Cantor's diagonal
**When and where:** Halle, Germany. **Who:** Georg Cantor (1845 to 1918), in 1874 and in 1891.

**The problem:** are all infinities the same size? The whole numbers and the fractions can be put in one list, each in some place. Can the real numbers?

**What changed:** Cantor showed they cannot. Take any list of endless rows of 0s and 1s. Make a new row: at place `i`, the opposite of what row `i` has at place `i`. The new row differs from every row of the list, somewhere. So no list holds them all, and there are **more** of them than of whole numbers. Some mathematicians of his time rejected all of it.

The grid is a list. Its diagonal, from the top left, is what is turned round.

> **Try it.** Write `diagonal(rows)`.

```python start diagonal.py
import random


def diagonal(rows):
    """A row of 0s and 1s that differs from row i at place i, for every i."""
    return [0] * len(rows)


random.seed(4)
rows = [[random.randint(0, 1) for _ in range(12)] for _ in range(12)]
new = diagonal(rows)
print('@grid list', rows)
print('a new row:', new)
print('is it in the list?', new in rows)
```
```python tests
check('two rows', lambda: diagonal([[0, 1], [1, 1]]), [1, 0])
check('it differs from each row at its own place', lambda: all(diagonal(rows)[i] != rows[i][i] for i in range(12)))
check('so it is not in the list', lambda: diagonal(rows) not in rows)
```
```done
The same turn, a row that disagrees with every row, proves the next lesson too: that some questions no program can answer.
```
```python answer
import random


def diagonal(rows):
    return [1 - row[i] for i, row in enumerate(rows)]


random.seed(4)
rows = [[random.randint(0, 1) for _ in range(12)] for _ in range(12)]
```

## Decimals, carefully
Cantor's argument is usually told with decimals between 0 and 1. Change the `n`th digit of the `n`th number. But careful: `0.4999…` and `0.5000…` are one number, so a change to 9 or to 0 could land on a number already in the list. Change every digit to 5, or a 5 to 4, and no such pair can arise.

> **Then.** Write `missing(rows)`: from rows of decimal digits, the digits of a number that differs from row `n` in its `n`th digit, using only 4 and 5.

```python start decimals.py on
def missing(rows):
    """Digits that differ from row n at place n, each a 4 or a 5."""
    return []


random.seed(7)
numbers = [[random.randint(0, 9) for _ in range(10)] for _ in range(10)]
new = missing(numbers)
print('0.' + ''.join(map(str, new)))
```
```python tests
check('differs from every row at its place', lambda: all(missing(numbers)[i] != row[i] for i, row in enumerate(numbers)), True)
check('only 4s and 5s', lambda: set(missing(numbers)) <= {4, 5}, True)
check('a row of fives', lambda: missing([[5, 5], [5, 5]]), [4, 4])
```
```done
A number of 4s and 5s that is in no row, and no second way of writing it. Care about such details is what turned Cantor's idea into a proof.
```
```python answer
import random


def diagonal(rows):
    return [1 - row[i] for i, row in enumerate(rows)]


random.seed(4)
rows = [[random.randint(0, 1) for _ in range(12)] for _ in range(12)]



def missing(rows):
    return [4 if row[i] == 5 else 5 for i, row in enumerate(rows)]


random.seed(7)
numbers = [[random.randint(0, 9) for _ in range(10)] for _ in range(10)]
```

# Gödel, Turing, and what cannot be computed
**When and where:** in 1928 David Hilbert asked for a mechanical way to decide whether any statement follows from the axioms. In Vienna, 1931, Kurt Gödel showed that any consistent system of proof that can do arithmetic has true statements it cannot prove. In 1936 Alonzo Church and Alan Turing each showed that no mechanical way can decide them all.

**What changed:** to say what "mechanical" means, Turing described a machine: a tape of symbols, a head that reads and writes one at a time, and a table of rules. Every computer since can do what it does. And no program can tell, of every program, whether it ever stops: suppose one could, and a diagonal turn like Cantor's breaks it.

> **Try it.** Fill in `RULES`, so that the machine adds 1 to a number in base 2.

```python start turing.py
RULES = {
    # (state, what is read): (what to write, which way to go, the next state)
    ('carry', '1'): ('1', 'L', 'done'),
}


def run(tape, rules, state='carry', steps=1000):
    """A Turing machine: its head begins on the last symbol of the tape."""
    cells = dict(enumerate(tape))
    head = len(tape) - 1
    for _ in range(steps):
        if state == 'done':
            break
        read = cells.get(head, '_')
        if (state, read) not in rules:
            return f'stuck: no rule for {state} reading {read}'
        write, way, state = rules[(state, read)]
        cells[head] = write
        head += -1 if way == 'L' else 1
    return ''.join(cells[i] for i in sorted(cells)).strip('_')


for tape in ['1011', '111', '0', '1000']:
    print(tape, 'and 1 is', run(tape, RULES))
```
```python tests
check('1011 and 1', lambda: run('1011', RULES), '1100')
check('111 and 1', lambda: run('111', RULES), '1000')
check('0 and 1', lambda: run('0', RULES), '1')
check('1000 and 1', lambda: run('1000', RULES), '1001')
```
```done
Three rules. A processor's adder is this table, made of wires. Whether a given table ever stops, in general, nobody can compute.
```
```python answer
RULES = {
    ('carry', '1'): ('0', 'L', 'carry'),
    ('carry', '0'): ('1', 'L', 'done'),
    ('carry', '_'): ('1', 'L', 'done'),
}


def run(tape, rules, state='carry', steps=1000):
    cells = dict(enumerate(tape))
    head = len(tape) - 1
    for _ in range(steps):
        if state == 'done':
            break
        read = cells.get(head, '_')
        if (state, read) not in rules:
            return f'stuck: no rule for {state} reading {read}'
        write, way, state = rules[(state, read)]
        cells[head] = write
        head += -1 if way == 'L' else 1
    return ''.join(cells[i] for i in sorted(cells)).strip('_')
```

## One less
A machine of a few rules can as well take one away. From the right: a 0 becomes 1 and the borrow goes on to the left; the first 1 becomes 0, and it is done.

> **Then.** Write `MINUS`, the rules that take 1 from a number in base 2, starting in the state `'borrow'` at the right end.

```python start minus.py on
MINUS = {}


for tape in ('1000', '101', '1'):
    print(tape, 'less one is', run(tape, MINUS, state='borrow'))
```
```python tests
check('1000 less one', lambda: run('1000', MINUS, state='borrow'), '0111')
check('101 less one', lambda: run('101', MINUS, state='borrow'), '100')
check('one less one', lambda: run('1', MINUS, state='borrow'), '0')
```
```done
Two rules this time. Turing showed that rules like these, enough of them, do anything any machine can, and that some questions no set of rules can answer.
```
```python answer
RULES = {
    ('carry', '1'): ('0', 'L', 'carry'),
    ('carry', '0'): ('1', 'L', 'done'),
    ('carry', '_'): ('1', 'L', 'done'),
}


def run(tape, rules, state='carry', steps=1000):
    cells = dict(enumerate(tape))
    head = len(tape) - 1
    for _ in range(steps):
        if state == 'done':
            break
        read = cells.get(head, '_')
        if (state, read) not in rules:
            return f'stuck: no rule for {state} reading {read}'
        write, way, state = rules[(state, read)]
        cells[head] = write
        head += -1 if way == 'L' else 1
    return ''.join(cells[i] for i in sorted(cells)).strip('_')



MINUS = {
    ('borrow', '0'): ('1', 'L', 'borrow'),
    ('borrow', '1'): ('0', 'L', 'done'),
}
```

<!-- cell -->

## Infinity, in order
```diagram
across
title: What infinity holds, and what cannot be done
cantor[1891: Cantor's diagonal]:::0 --> godel[1931: Gödel's incompleteness]:::1
godel --> turing[1936: Turing's machines]:::2
```
