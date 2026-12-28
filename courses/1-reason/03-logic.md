workspace: reason | Search and reasoning
project: reason3 | 3 · Knowledge and logic

# Sentences that are true or false
## Knowledge as sentences
A program that reasons keeps what it knows as **sentences**, and works out from them what else must be so.

The simplest sentences are **symbols**, each true or false: `rain` for "it rained", `wet` for "the grass is wet". Longer ones are joined by **connectives**: not, and, or, if, if and only if. Here a sentence is a symbol, or a tuple: `('not', 'rain')`, `('and', 'rain', 'cold')`. *And* and *or* join two sentences, never three.

A **model** says of each symbol whether it is true: `{'rain': True, 'cold': False}`. Whether a sentence holds depends on the model.

- Run it. `holds` knows three connectives so far.

```python example holds.py
def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return a and b if sentence[0] == 'and' else a or b

model = {'rain': True, 'cold': False}
for sentence in ('rain', ('not', 'rain'), ('and', 'rain', 'cold'), ('or', 'rain', 'cold')):
    print(sentence, holds(sentence, model))
```

## If, and if and only if
`('if', a, b)` says: whenever a is true, so is b. It is **false only** when a is true and b is false. When a is false it says nothing, and so it holds.

That surprises people. "If the moon is made of cheese, then I am a cat" is a true sentence of logic, because its first half is false.

`('iff', a, b)`, *if and only if*, says a **exactly when** b: both are true, or both are false.

| a | b | not a | a and b | a or b | if a then b | a iff b |
|---|---|---|---|---|---|---|
| true | true | false | true | true | true | true |
| true | false | false | false | true | false | false |
| false | true | true | false | true | true | false |
| false | false | true | false | false | true | true |

**In practice.** A computer's chips are built of these connectives: each of *not*, *and* and *or* is a small circuit, called a logic gate, with true and false carried as two voltages. Every sum the computer does is made of them.

> **Try it.** Teach `holds` the two connectives `'if'` and `'iff'`.

```python start sentences.py
def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    if sentence[0] == 'and':
        return a and b
    if sentence[0] == 'or':
        return a or b
    raise ValueError(f'holds does not know {sentence[0]!r} yet')


print(holds(('if', 'rain', 'wet'), {'rain': False, 'wet': False}))
```
```python tests
def table(op):
    return [holds((op, 'a', 'b'), {'a': a, 'b': b}) for a in (True, False) for b in (True, False)]
check('if', lambda: table('if'), [True, False, True, True])
check('if and only if', lambda: table('iff'), [True, False, False, True])
check('the others as they were', lambda: (table('and'), table('or')), ([True, False, False, False], [True, True, True, False]))
check('inside another', lambda: holds(('not', ('if', 'a', ('iff', 'a', 'b'))), {'a': True, 'b': False}), True)
```
```done
If is false in one row of four, and iff in two. These two little tables carry all of what follows.
```
```python answer
def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    if sentence[0] == 'and':
        return a and b
    if sentence[0] == 'or':
        return a or b
    if sentence[0] == 'if':
        return (not a) or b
    if sentence[0] == 'iff':
        return a == b
    raise ValueError(f'holds does not know {sentence[0]!r} yet')
```

## Every model at once
A sentence with three symbols has 8 models, one for each way to set them. Listing them all, with whether the sentence holds in each, is its **truth table**.

```diagram
title: The sentence ('if', ('and', 'p', 'q'), 'r') as a tree: holds works up to the top from the symbols
top(if):::0 --> both(and):::1
both --> p[p]:::7
both --> q[q]:::7
top --> r[r]:::7
```

`symbols` finds the symbols a sentence uses. `models` is written for you: `for model in models(names)` goes through every model of those names, one at a time. Until `symbols` is written, the program stops with a `KeyError`.

> **Then.** Write `symbols(sentence)`. Before you run it, write in `GUESS` in how many of the 8 models `('if', ('and', 'p', 'q'), 'r')` holds.

```python start table.py on
import itertools


def symbols(sentence):
    return set()


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


GUESS = None
SENTENCE = ('if', ('and', 'p', 'q'), 'r')
for model in models(symbols(SENTENCE)):
    print(model, holds(SENTENCE, model))
```
```python tests
check('one symbol', lambda: symbols('rain'), {'rain'})
check('a symbol used twice is one', lambda: symbols(('or', 'a', ('not', 'a'))), {'a'})
check('three', lambda: symbols(SENTENCE), {'p', 'q', 'r'})
check('a guess was written', lambda: GUESS is not None, True)
check('the models where it holds', lambda: GUESS, sum(holds(SENTENCE, one) for one in models('pqr')))
```
```done
7 of 8. It fails only where p and q are true and r is not: every other row makes it true, most of them by saying nothing.
```
```python answer
def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    if sentence[0] == 'and':
        return a and b
    if sentence[0] == 'or':
        return a or b
    if sentence[0] == 'if':
        return (not a) or b
    if sentence[0] == 'iff':
        return a == b
    raise ValueError(f'holds does not know {sentence[0]!r} yet')


import itertools


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


GUESS = 7
SENTENCE = ('if', ('and', 'p', 'q'), 'r')
```

## Saying it in symbols
Most mistakes in logic are made before any logic: in turning words into sentences.

The one most often made is with **only if**. "The grass is wet only if it rained" does not say rain makes it wet. It says that wet grass means it rained: `('if', 'wet', 'rain')`.

> **Then.** Write the three sentences below in symbols, with `rain`, `sprinkler`, `wet`, `cold` and `icy`.

```python start words.py on
# 1. If it rained, the grass is wet.
ONE = None
# 2. The grass is wet only if it rained or the sprinkler ran.
TWO = None
# 3. The grass is icy exactly when it is wet and it is cold.
THREE = None

print(ONE, TWO, THREE, sep='\n')
```
```python tests
NAMES = ['rain', 'sprinkler', 'wet', 'cold', 'icy']
def means(sentence, truth):
    if sentence is None:
        return 'not written yet'
    wrong = [one for one in models(NAMES) if holds(sentence, one) != truth(one)]
    if not wrong:
        return 'what the words say'
    least = min(wrong, key=lambda one: sum(one.values()))
    return 'not what the words say where these are true and no others: ' + (', '.join(name for name in NAMES if least[name]) or 'none')
check('1. If it rained, the grass is wet', lambda: means(ONE, lambda m: m['wet'] or not m['rain']), 'what the words say')
check('2. The grass is wet only if it rained or the sprinkler ran', lambda: means(TWO, lambda m: m['rain'] or m['sprinkler'] or not m['wet']), 'what the words say')
check('3. The grass is icy exactly when it is wet and it is cold', lambda: means(THREE, lambda m: m['icy'] == (m['wet'] and m['cold'])), 'what the words say')
```
```done
The check held each one to its meaning in all 32 models, so any sentence that means the same would pass.
```
```python answer
def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    if sentence[0] == 'and':
        return a and b
    if sentence[0] == 'or':
        return a or b
    if sentence[0] == 'if':
        return (not a) or b
    if sentence[0] == 'iff':
        return a == b
    raise ValueError(f'holds does not know {sentence[0]!r} yet')


import itertools


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


GUESS = 7
SENTENCE = ('if', ('and', 'p', 'q'), 'r')
ONE = ('if', 'rain', 'wet')
TWO = ('if', 'wet', ('or', 'rain', 'sprinkler'))
THREE = ('iff', 'icy', ('and', 'wet', 'cold'))
```

# What follows
## Entailment
A **knowledge base** is a list of sentences taken as true. It **entails** a sentence, the **query**, when the query is true in every model where all of the knowledge base is true. Nothing else could be so, given what is known.

![Entailment: the models where the knowledge base holds lie inside those where the query holds](figures/entails.svg)

**Model checking** tests it the plain way: make every model of the symbols in the knowledge base and in the query, keep those where the knowledge base holds, and look at the query in each.

- Here is what we know of the garden this morning, from the last lesson: rain wets the grass, and the grass is icy exactly when it is wet and cold. It rained, and it is cold.

**In practice.** Chip designers use something of the same name, model checking: a program tests a rule in every state a design can reach. Where the rule fails, it gives back a run that breaks it, so that the designers can see the fault.

> **Try it.** Write `entails(kb, query)`, and find out whether the grass is icy.

```python start entails.py
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def entails(kb, query):
    return False


KB = [('if', 'rain', 'wet'), ('iff', 'icy', ('and', 'wet', 'cold')), 'rain', 'cold']
print('icy?', entails(KB, 'icy'))
print('sprinkler?', entails(KB, 'sprinkler'), '  no sprinkler?', entails(KB, ('not', 'sprinkler')))
```
```python tests
check('the grass is icy', lambda: entails(KB, 'icy'), True)
check('nothing is known of the sprinkler', lambda: (entails(KB, 'sprinkler'), entails(KB, ('not', 'sprinkler'))), (False, False))
check('what is said follows', lambda: entails(KB, 'rain'), True)
check('wet and cold does not make rain', lambda: entails(['wet', 'cold'], 'rain'), False)
check('where no model is left, none speaks against the query', lambda: entails(['wet', ('not', 'wet')], 'rain'), True)
```
```done
Icy, and nothing either way about the sprinkler. A knowledge base can leave a question open, and model checking says so.
```
```python answer
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def entails(kb, query):
    names = set().union(*(symbols(one) for one in kb + [query]))
    allowed = (model for model in models(names) if all(holds(one, model) for one in kb))
    return all(holds(query, model) for model in allowed)


KB = [('if', 'rain', 'wet'), ('iff', 'icy', ('and', 'wet', 'cold')), 'rain', 'cold']
```

## From too little, and from too much
Two cases at the edges are worth knowing before you trust `entails`.

- A knowledge base with **nothing** in it allows every model. What it entails is only what is true in all of them.
- A knowledge base that **contradicts itself** allows no model at all. Then "true in every model it allows" is said of every sentence, and it entails anything.

> **Then.** Before you run it, write in `GUESSES` what `entails` says to each of the three questions. Then run it.

```python start edges.py on
QUESTIONS = [([], ('or', 'rain', ('not', 'rain'))),
             ([], 'rain'),
             (['rain', ('not', 'rain')], 'moon')]
GUESSES = [None, None, None]

for (kb, query), guess in zip(QUESTIONS, GUESSES):
    print(kb, 'entails', query, '?', entails(kb, query), '  you said', guess)
```
```python tests
check('a guess for each', lambda: None not in GUESSES, True)
check('your guesses', lambda: GUESSES, [entails(kb, query) for kb, query in QUESTIONS])
```
```done
True, False, True. One contradiction in what a program knows, and it will prove whatever it is asked. That is why knowledge is checked for one before it is trusted.
```
```python answer
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def entails(kb, query):
    names = set().union(*(symbols(one) for one in kb + [query]))
    allowed = (model for model in models(names) if all(holds(one, model) for one in kb))
    return all(holds(query, model) for model in allowed)


QUESTIONS = [([], ('or', 'rain', ('not', 'rain'))),
             ([], 'rain'),
             (['rain', ('not', 'rain')], 'moon')]
GUESSES = [True, False, True]
```

## Three boxes
A puzzle, as knowledge. Three boxes stand in a row, and gold is in **exactly one** of them. Each box bears a sign:

- Box A: "The gold is in B."
- Box B: "The gold is not here."
- Box C: "The gold is not in A."

Exactly one of the three signs tells the truth. Let `a`, `b` and `c` say that the gold is in that box. Each sign is then a sentence of them.

- "Exactly one of x, y, z" is: at least one, `x or y or z`, and no two, `not (x and y)` for each pair.
- `'or'` and `'and'` join **two** sentences. For three, put one inside another.

> **Then.** Write `exactly_one(sentences)`, a list of sentences, and the three signs in `SIGNS`. They make the knowledge base `BOXES`, and `entails` will find the gold.

```python start boxes.py on
def exactly_one(sentences):
    return []


SIGNS = [None, None, None]
BOXES = exactly_one(['a', 'b', 'c']) + exactly_one(SIGNS)

print([box for box in 'abc' if entails(BOXES, box)])
```
```python tests
PAIRS = [('x', 'y'), ('x', 'z'), ('y', 'z')]
ONE_BOX = [('or', 'a', ('or', 'b', 'c')), ('not', ('and', 'a', 'b')), ('not', ('and', 'a', 'c')), ('not', ('and', 'b', 'c'))]
check('of x, y and z, at least one', lambda: entails(exactly_one(['x', 'y', 'z']), ('or', 'x', ('or', 'y', 'z'))), True)
check('no two of them: x and y, x and z, y and z', lambda: [entails(exactly_one(['x', 'y', 'z']), ('not', ('and', p, q))) for p, q in PAIRS], [True, True, True])
check('it may be x, it may be y, it may be z', lambda: [not entails(exactly_one(['x', 'y', 'z']), ('not', q)) for q in 'xyz'], [True, True, True])
check('the three signs', lambda: None not in SIGNS and [entails(ONE_BOX + [s], t) and entails(ONE_BOX + [t], s) for s, t in zip(SIGNS, ['b', ('not', 'b'), ('not', 'a')])], [True, True, True])
check('the gold is found', lambda: [box for box in 'abc' if entails(BOXES, box)], ['a'])
```
```done
In A. Only there is exactly one sign true: B's. The search through models did the case by case that a person would do on paper.
```
```python answer
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def entails(kb, query):
    names = set().union(*(symbols(one) for one in kb + [query]))
    allowed = (model for model in models(names) if all(holds(one, model) for one in kb))
    return all(holds(query, model) for model in allowed)


QUESTIONS = [([], ('or', 'rain', ('not', 'rain'))),
             ([], 'rain'),
             (['rain', ('not', 'rain')], 'moon')]
GUESSES = [True, False, True]


def exactly_one(sentences):
    least = sentences[0]
    for one in sentences[1:]:
        least = ('or', least, one)
    return [least] + [('not', ('and', x, y)) for x, y in itertools.combinations(sentences, 2)]


SIGNS = ['b', ('not', 'b'), ('not', 'a')]
BOXES = exactly_one(['a', 'b', 'c']) + exactly_one(SIGNS)
```
```python answer three-at-a-time
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def entails(kb, query):
    names = set().union(*(symbols(one) for one in kb + [query]))
    allowed = (model for model in models(names) if all(holds(one, model) for one in kb))
    return all(holds(query, model) for model in allowed)


def exactly_one(sentences):
    x, y, z = sentences
    return [('or', x, ('or', y, z)), ('not', ('and', x, y)), ('not', ('and', x, z)), ('not', ('and', y, z))]


SIGNS = ['b', ('or', 'a', 'c'), ('or', 'b', 'c')]
BOXES = exactly_one(['a', 'b', 'c']) + exactly_one(SIGNS)
```

## Stop at the first that fails
Model checking is slow: with n symbols there are 2 to the n models. For forty symbols that is a million million.

When the answer is **no**, it need not look at them all. One model where the knowledge base holds and the query does not is enough. `counted` is `entails` with a count of the models it looks at, and it looks at every one.

- Here the knowledge base has 12 symbols, 4,096 models, and the answer is no.

```sim
// Model checking, one model at a time: each square is one way to set rain, wet, cold, icy and the sprinkler. Grey: what is known fails there. Green: what is known holds, and so does the question. Red: what is known holds and the question does not, and one red square is enough for no.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'question', kind: 'choice', default: 'icy', options: ['icy', 'sprinkler', 'not sprinkler'], says: 'What is asked of the garden' },
          { name: 'stop', kind: 'flag', default: true, says: 'Stop at the first model that says no' },
        ],
        measures: [{ name: 'looked' }],
      },
      init(params) {
        const names = ['rain', 'wet', 'cold', 'icy', 'sprinkler'];
        const models = [];
        for (let n = 0; n < 32; n += 1) models.push(Object.fromEntries(names.map((one, at) => [one, !((n >> (4 - at)) & 1)])));
        const known = (m) => (!m.rain || m.wet) && m.icy === (m.wet && m.cold) && m.rain && m.cold;
        const asked = (m) => (params.question === 'icy' ? m.icy : params.question === 'sprinkler' ? m.sprinkler : !m.sprinkler);
        return { names, marks: models.map((m) => (!known(m) ? 'out' : asked(m) ? 'yes' : 'no')), at: 0, stop: params.stop, question: params.question };
      },
      step(state) {
        const over = state.at >= state.marks.length || (state.stop && state.marks.slice(0, state.at).includes('no'));
        return over ? state : { ...state, at: state.at + 1 };
      },
      measures: (state) => ({ looked: state.at }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const size = Math.min((view.width - 24) / 8, (view.height - 60) / 4);
        const left = (view.width - size * 8) / 2;
        state.marks.forEach((mark, n) => {
          const seen = n < state.at;
          c.fillStyle = !seen ? view.look.line : mark === 'out' ? view.look.faint : mark === 'yes' ? view.look.tints.green : view.look.tints.red;
          c.fillRect(left + (n % 8) * size + 2, 8 + Math.floor(n / 8) * size + 2, size - 4, size - 4);
        });
        const seen = state.marks.slice(0, state.at);
        const done = state.at >= state.marks.length || (state.stop && seen.includes('no'));
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        // On a narrow phone the no goes in three lines, the first of them higher.
        const no = view.width < 332 ? ['No: a model where all that is known', `holds, and "${state.question}" does not.`, `${state.at} looked at.`] : ['No: a model where all that is known holds, and', `"${state.question}" does not. ${state.at} looked at.`];
        const said = !done ? [`${state.at} of 32 models looked at.`] : seen.includes('no') ? no : [`Yes: "${state.question}" holds in every model`, 'where what is known does.'];
        said.forEach((line, at) => c.fillText(line, left, view.height - 30 + 18 * (at - Math.max(0, said.length - 2))));
      },
      says: (state) => `${state.at} of 32 models looked at.`,
    },
  },
  { title: 'Checking every model', steps: 32, rate: 4, charts: ['looked'] },
);
```

> **Then.** Make `counted` stop at the first model that says no, so that it looks at fewer than 100, and still says yes where it must.

```python start first.py on
LOOKED = 0


def counted(kb, query):
    global LOOKED
    names = set().union(*(symbols(one) for one in kb + [query]))
    answer = True
    for model in models(names):
        LOOKED += 1
        if all(holds(one, model) for one in kb) and not holds(query, model):
            answer = False
    return answer


CHAIN = [('if', f's{i}', f's{i + 1}') for i in range(11)]
LOOKED = 0
print('s0 is false?', counted(CHAIN, ('not', 's0')), '  after', LOOKED, 'models')
```
```python tests
def looked(kb, query):
    global LOOKED
    LOOKED = 0
    return counted(kb, query), LOOKED
check('no, soon', lambda: looked(CHAIN, ('not', 's0'))[0] is False and looked(CHAIN, ('not', 's0'))[1] < 100, True)
check('yes still looks at them all', lambda: looked(CHAIN, ('if', 's0', 's11')), (True, 4096))
check('what entails says', lambda: [counted(kb, q) for kb, q in QUESTIONS], [True, False, True])
```
```done
A no may come early, and a yes must look at every model. Proving that something follows is the hard half, and the next lessons find a way that needs no models at all.
```
```python answer
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def entails(kb, query):
    names = set().union(*(symbols(one) for one in kb + [query]))
    allowed = (model for model in models(names) if all(holds(one, model) for one in kb))
    return all(holds(query, model) for model in allowed)


QUESTIONS = [([], ('or', 'rain', ('not', 'rain'))),
             ([], 'rain'),
             (['rain', ('not', 'rain')], 'moon')]
GUESSES = [True, False, True]


def exactly_one(sentences):
    least = sentences[0]
    for one in sentences[1:]:
        least = ('or', least, one)
    return [least] + [('not', ('and', x, y)) for x, y in itertools.combinations(sentences, 2)]


SIGNS = ['b', ('not', 'b'), ('not', 'a')]
BOXES = exactly_one(['a', 'b', 'c']) + exactly_one(SIGNS)
LOOKED = 0


def counted(kb, query):
    global LOOKED
    names = set().union(*(symbols(one) for one in kb + [query]))
    for model in models(names):
        LOOKED += 1
        if all(holds(one, model) for one in kb) and not holds(query, model):
            return False
    return True


CHAIN = [('if', f's{i}', f's{i + 1}') for i in range(11)]
```


# One shape for every sentence
## Clauses
Sentences can be written in many shapes. One shape suits a machine best: **conjunctive normal form**, an *and* of **clauses**, where each clause is an *or* of **literals**, and a literal is a symbol or its **negation**, the symbol with *not* before it.

`('if', 'rain', 'wet')` becomes one clause: not rain, or wet. Here a clause is a set of literals, with `-` for not: `{'-rain', 'wet'}`. A sentence becomes a set of clauses.

Every sentence can be brought to it in three steps, each a cell of its own below. First, take out **if** and **iff**, as the others can say them: *if a then b* is *not a, or b*, and *a iff b* is that both ways round.

```diagram
across
title: Three steps to clauses, each keeping what the sentence means
s[Any sentence]:::7 -- take out if and iff --> a[Only and, or, not]:::0
a -- push each not onto a symbol --> b[Not only on symbols]:::1
b -- spread or over and --> c[A set of clauses]:::3
```

**In practice.** Programs that look for a model of a set of clauses are called SAT solvers, and share one format, DIMACS CNF. Each symbol gets a number, with a minus sign before it for not. A clause is a row of these, and 0 ends it.

> **Try it.** Write `eliminate(sentence)`, so that no `'if'` and no `'iff'` is left, and the sentence means what it did.

```python start cnf.py
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def same(one, other):
    names = symbols(one) | symbols(other)
    return all(holds(one, model) == holds(other, model) for model in models(names))


def connectives(sentence):
    if isinstance(sentence, str):
        return set()
    return {sentence[0]}.union(*(connectives(part) for part in sentence[1:]))


def eliminate(sentence):
    return ''  # placeholder: replace this line


SENTENCE = ('iff', 'icy', ('and', 'wet', 'cold'))
print(eliminate(SENTENCE))
```
```python tests
TRIED = [('if', 'rain', 'wet'), ('iff', 'icy', ('and', 'wet', 'cold')), ('not', ('if', 'a', ('iff', 'b', 'c'))), 'a', ('and', ('if', 'a', 'b'), ('or', 'c', ('iff', 'a', 'd')))]
check('sentences with an if or an iff left in them', lambda: [one for one in TRIED if connectives(eliminate(one)) & {'if', 'iff'}], [])
check('sentences that no longer mean what they did', lambda: [one for one in TRIED if not same(one, eliminate(one))], [])
```
```done
Two connectives gone, and nothing said differently. Each step that follows is the same: a change of shape that keeps the meaning.
```
```python answer
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def same(one, other):
    names = symbols(one) | symbols(other)
    return all(holds(one, model) == holds(other, model) for model in models(names))


def connectives(sentence):
    if isinstance(sentence, str):
        return set()
    return {sentence[0]}.union(*(connectives(part) for part in sentence[1:]))


def eliminate(sentence):
    if isinstance(sentence, str):
        return sentence
    if sentence[0] == 'not':
        return ('not', eliminate(sentence[1]))
    a, b = eliminate(sentence[1]), eliminate(sentence[2])
    if sentence[0] == 'if':
        return ('or', ('not', a), b)
    if sentence[0] == 'iff':
        return ('and', ('or', ('not', a), b), ('or', ('not', b), a))
    return (sentence[0], a, b)
```

## Not, pushed inward
Second, move every **not** down until it stands right before a symbol. Two not's cancel. The others go through by **De Morgan's laws**:

- not (a and b) is (not a) or (not b);
- not (a or b) is (not a) and (not b).

The trap is to apply a law once and stop. The halves it makes may each start with a not over a longer sentence, and they need the same again.

> **Then.** Write `inward(sentence)`, for sentences with no if and no iff left.

```python start inward.py on
def inward(sentence):
    return ''  # placeholder: replace this line


def nots_on_symbols(sentence):
    if isinstance(sentence, str):
        return True
    if sentence[0] == 'not':
        return isinstance(sentence[1], str)
    return nots_on_symbols(sentence[1]) and nots_on_symbols(sentence[2])


DEEP = ('not', ('and', 'a', ('or', ('not', 'b'), ('not', ('not', 'c')))))
print(inward(DEEP))
```
```python tests
TRIED = [DEEP, ('not', ('not', 'a')), ('not', ('or', 'a', 'b')), eliminate(('not', ('iff', 'a', 'b'))), 'a', ('not', ('not', ('and', 'a', ('not', ('or', 'b', 'c')))))]
check('sentences with a not left on something longer than a symbol', lambda: [one for one in TRIED if not nots_on_symbols(inward(one))], [])
check('sentences that no longer mean what they did', lambda: [one for one in TRIED if not same(one, inward(one))], [])
```
```done
The not's sit on symbols now. What is left is and's and or's, and one more step makes clauses of them.
```
```python answer
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def same(one, other):
    names = symbols(one) | symbols(other)
    return all(holds(one, model) == holds(other, model) for model in models(names))


def connectives(sentence):
    if isinstance(sentence, str):
        return set()
    return {sentence[0]}.union(*(connectives(part) for part in sentence[1:]))


def eliminate(sentence):
    if isinstance(sentence, str):
        return sentence
    if sentence[0] == 'not':
        return ('not', eliminate(sentence[1]))
    a, b = eliminate(sentence[1]), eliminate(sentence[2])
    if sentence[0] == 'if':
        return ('or', ('not', a), b)
    if sentence[0] == 'iff':
        return ('and', ('or', ('not', a), b), ('or', ('not', b), a))
    return (sentence[0], a, b)


def inward(sentence):
    if isinstance(sentence, str):
        return sentence
    if sentence[0] != 'not':
        return (sentence[0], inward(sentence[1]), inward(sentence[2]))
    inner = sentence[1]
    if isinstance(inner, str):
        return sentence
    if inner[0] == 'not':
        return inward(inner[1])
    flipped = 'or' if inner[0] == 'and' else 'and'
    return (flipped, inward(('not', inner[1])), inward(('not', inner[2])))


def nots_on_symbols(sentence):
    if isinstance(sentence, str):
        return True
    if sentence[0] == 'not':
        return isinstance(sentence[1], str)
    return nots_on_symbols(sentence[1]) and nots_on_symbols(sentence[2])


DEEP = ('not', ('and', 'a', ('or', ('not', 'b'), ('not', ('not', 'c')))))
```
```python answer halves-the-other-way
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def same(one, other):
    names = symbols(one) | symbols(other)
    return all(holds(one, model) == holds(other, model) for model in models(names))


def eliminate(sentence):
    if isinstance(sentence, str):
        return sentence
    if sentence[0] == 'not':
        return ('not', eliminate(sentence[1]))
    a, b = eliminate(sentence[1]), eliminate(sentence[2])
    if sentence[0] == 'if':
        return ('or', b, ('not', a))
    if sentence[0] == 'iff':
        return ('or', ('and', a, b), ('and', ('not', a), ('not', b)))
    return (sentence[0], a, b)


def inward(sentence, denied=False):
    if isinstance(sentence, str):
        return ('not', sentence) if denied else sentence
    if sentence[0] == 'not':
        return inward(sentence[1], not denied)
    word = {'and': 'or', 'or': 'and'}[sentence[0]] if denied else sentence[0]
    return (word, inward(sentence[2], denied), inward(sentence[1], denied))


def nots_on_symbols(sentence):
    if isinstance(sentence, str):
        return True
    if sentence[0] == 'not':
        return isinstance(sentence[1], str)
    return nots_on_symbols(sentence[1]) and nots_on_symbols(sentence[2])


DEEP = ('not', ('and', 'a', ('or', ('not', 'b'), ('not', ('not', 'c')))))
```

## Or over and
Last, make the clauses. A symbol, or a not on one, is one clause of one literal. An **and** of two sentences is all the clauses of both. An **or** is the hard one: or **spreads over** and, as times spreads over plus.

- (p and q) or r is (p or r) and (q or r): every clause of one side joined with every clause of the other.
- In Python a plain set cannot stand in a set. A `frozenset`, a set that never changes, can: `{frozenset({'a', '-b'})}` is a set of one clause.

The check compares two ways of reading: the sentence by `holds`, and your clauses by `clause_holds`, in every model.

> **Then.** Write `clauses(sentence)`, for sentences whose not's stand on symbols. `cnf`, which is written, then puts the three steps together.

```python start clauses.py on

def true_literal(literal, model):
    return not model[literal[1:]] if literal.startswith('-') else model[literal]


def clause_holds(clauses, model):
    return all(any(true_literal(one, model) for one in clause) for clause in clauses)


def same_clauses(sentence, clauses):
    every = models(symbols(sentence))
    return all(holds(sentence, model) == clause_holds(clauses, model) for model in every)


def clauses(sentence):
    return set()


def cnf(sentence):
    return clauses(inward(eliminate(sentence)))


print(cnf(('iff', 'icy', ('and', 'wet', 'cold'))))
```
```python tests
TRIED = [('if', 'rain', 'wet'), ('iff', 'icy', ('and', 'wet', 'cold')), DEEP, ('or', ('and', 'p', 'q'), ('and', 'r', 's')), 'a']
check('one clause from an if', lambda: cnf(('if', 'rain', 'wet')), {frozenset({'-rain', 'wet'})})
check('or spreads over and', lambda: clauses(('or', ('and', 'p', 'q'), 'r')), {frozenset({'p', 'r'}), frozenset({'q', 'r'})})
check('sentences whose clauses do not mean what they did', lambda: [one for one in TRIED if not same_clauses(one, cnf(one))], [])
```
```done
Any sentence at all, as a set of clauses. The next lesson needs nothing else, and needs no models.
```
```python answer
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def same(one, other):
    names = symbols(one) | symbols(other)
    return all(holds(one, model) == holds(other, model) for model in models(names))


def connectives(sentence):
    if isinstance(sentence, str):
        return set()
    return {sentence[0]}.union(*(connectives(part) for part in sentence[1:]))


def eliminate(sentence):
    if isinstance(sentence, str):
        return sentence
    if sentence[0] == 'not':
        return ('not', eliminate(sentence[1]))
    a, b = eliminate(sentence[1]), eliminate(sentence[2])
    if sentence[0] == 'if':
        return ('or', ('not', a), b)
    if sentence[0] == 'iff':
        return ('and', ('or', ('not', a), b), ('or', ('not', b), a))
    return (sentence[0], a, b)


def inward(sentence):
    if isinstance(sentence, str):
        return sentence
    if sentence[0] != 'not':
        return (sentence[0], inward(sentence[1]), inward(sentence[2]))
    inner = sentence[1]
    if isinstance(inner, str):
        return sentence
    if inner[0] == 'not':
        return inward(inner[1])
    flipped = 'or' if inner[0] == 'and' else 'and'
    return (flipped, inward(('not', inner[1])), inward(('not', inner[2])))


def nots_on_symbols(sentence):
    if isinstance(sentence, str):
        return True
    if sentence[0] == 'not':
        return isinstance(sentence[1], str)
    return nots_on_symbols(sentence[1]) and nots_on_symbols(sentence[2])


DEEP = ('not', ('and', 'a', ('or', ('not', 'b'), ('not', ('not', 'c')))))
def true_literal(literal, model):
    return not model[literal[1:]] if literal.startswith('-') else model[literal]


def clause_holds(clauses, model):
    return all(any(true_literal(one, model) for one in clause) for clause in clauses)


def same_clauses(sentence, clauses):
    every = models(symbols(sentence))
    return all(holds(sentence, model) == clause_holds(clauses, model) for model in every)


def clauses(sentence):
    if isinstance(sentence, str):
        return {frozenset([sentence])}
    if sentence[0] == 'not':
        return {frozenset(['-' + sentence[1]])}
    a, b = clauses(sentence[1]), clauses(sentence[2])
    if sentence[0] == 'and':
        return a | b
    return {x | y for x in a for y in b}


def cnf(sentence):
    return clauses(inward(eliminate(sentence)))
```

## How large it grows
Spreading or over and can make a sentence much larger. Here is an or of pairs: (a0 and b0) or (a1 and b1), and so on.

> **Further.** Before you run it, write in `GUESS` how many clauses `cnf` makes of four such pairs. Then run it, and see the count for each number of pairs.

```python start grows.py on
def pairs(n):
    sentence = ('and', 'a0', 'b0')
    for i in range(1, n):
        sentence = ('or', sentence, ('and', f'a{i}', f'b{i}'))
    return sentence


GUESS = None
for n in range(1, 8):
    print(n, 'pairs:', len(cnf(pairs(n))), 'clauses')
```
```python tests
check('a guess was written', lambda: GUESS is not None, True)
check('four pairs', lambda: GUESS, len(cnf(pairs(4))))
```
```done
16: each clause takes one of the two from every pair, so n pairs make 2 to the n clauses. Solvers used in practice avoid it by naming each pair with a new symbol of its own.
```
```python answer
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def same(one, other):
    names = symbols(one) | symbols(other)
    return all(holds(one, model) == holds(other, model) for model in models(names))


def connectives(sentence):
    if isinstance(sentence, str):
        return set()
    return {sentence[0]}.union(*(connectives(part) for part in sentence[1:]))


def eliminate(sentence):
    if isinstance(sentence, str):
        return sentence
    if sentence[0] == 'not':
        return ('not', eliminate(sentence[1]))
    a, b = eliminate(sentence[1]), eliminate(sentence[2])
    if sentence[0] == 'if':
        return ('or', ('not', a), b)
    if sentence[0] == 'iff':
        return ('and', ('or', ('not', a), b), ('or', ('not', b), a))
    return (sentence[0], a, b)


def inward(sentence):
    if isinstance(sentence, str):
        return sentence
    if sentence[0] != 'not':
        return (sentence[0], inward(sentence[1]), inward(sentence[2]))
    inner = sentence[1]
    if isinstance(inner, str):
        return sentence
    if inner[0] == 'not':
        return inward(inner[1])
    flipped = 'or' if inner[0] == 'and' else 'and'
    return (flipped, inward(('not', inner[1])), inward(('not', inner[2])))


def nots_on_symbols(sentence):
    if isinstance(sentence, str):
        return True
    if sentence[0] == 'not':
        return isinstance(sentence[1], str)
    return nots_on_symbols(sentence[1]) and nots_on_symbols(sentence[2])


DEEP = ('not', ('and', 'a', ('or', ('not', 'b'), ('not', ('not', 'c')))))
def true_literal(literal, model):
    return not model[literal[1:]] if literal.startswith('-') else model[literal]


def clause_holds(clauses, model):
    return all(any(true_literal(one, model) for one in clause) for clause in clauses)


def same_clauses(sentence, clauses):
    every = models(symbols(sentence))
    return all(holds(sentence, model) == clause_holds(clauses, model) for model in every)


def clauses(sentence):
    if isinstance(sentence, str):
        return {frozenset([sentence])}
    if sentence[0] == 'not':
        return {frozenset(['-' + sentence[1]])}
    a, b = clauses(sentence[1]), clauses(sentence[2])
    if sentence[0] == 'and':
        return a | b
    return {x | y for x in a for y in b}


def cnf(sentence):
    return clauses(inward(eliminate(sentence)))


def pairs(n):
    sentence = ('and', 'a0', 'b0')
    for i in range(1, n):
        sentence = ('or', sentence, ('and', f'a{i}', f'b{i}'))
    return sentence


GUESS = 16
```

# Resolution
## Two clauses make a third
**Resolution** is one rule, and it is enough. Take two clauses where a literal stands in one and its negation in the other: `{'p', 'q'}` and `{'-p', 'r'}`. Whichever way p goes, one of the others must hold, so `{'q', 'r'}` follows. That is their **resolvent**.

Resolve on **one pair at a time**. `{'p', 'q'}` and `{'-p', '-q'}` have two pairs, and so two resolvents, `{'q', '-q'}` and `{'p', '-p'}`. Both are true in every model and say nothing. This `resolve` takes out both pairs at once, and gets the **empty clause**. An *or* of nothing is never true, so this says that the two cannot both hold. That is false: p true and q false satisfies both.

> **Try it.** Mend `resolve(one, other)`, so that it gives a list of resolvents, one for each pair, each a `frozenset`.

```python start resolve.py
def negation(literal):
    return literal[1:] if literal.startswith('-') else '-' + literal


def resolve(one, other):
    pairs = {literal for literal in one if negation(literal) in other}
    if not pairs:
        return []
    return [(one - pairs) | (other - {negation(literal) for literal in pairs})]


print(resolve(frozenset({'p', 'q'}), frozenset({'-p', 'r'})))
print(resolve(frozenset({'p', 'q'}), frozenset({'-p', '-q'})))
```
```python tests
def shown(found):
    return sorted(sorted(one) for one in found)
check('one pair', lambda: shown(resolve(frozenset({'p', 'q'}), frozenset({'-p', 'r'}))), [['q', 'r']])
check('two pairs, two resolvents', lambda: shown(resolve(frozenset({'p', 'q'}), frozenset({'-p', '-q'}))), [['-p', 'p'], ['-q', 'q']])
check('a literal and its negation make the empty clause', lambda: resolve(frozenset({'p'}), frozenset({'-p'})), [frozenset()])
check('nothing to resolve on', lambda: resolve(frozenset({'p'}), frozenset({'q'})), [])
check('one literal goes from each clause, and what else is there stays', lambda: shown(resolve(frozenset({'p', '-p'}), frozenset({'p'}))), [['p']])
check('each resolvent is a frozenset', lambda: [type(one).__name__ for one in resolve(frozenset({'p', 'q'}), frozenset({'-p', 'r'}))], ['frozenset'])
```
```done
One pair, one resolvent. A rule applied too eagerly proves what is not so, and nothing downstream could tell.
```
```python answer
def negation(literal):
    return literal[1:] if literal.startswith('-') else '-' + literal


def resolve(one, other):
    found = []
    for literal in one:
        if negation(literal) in other:
            found.append((one - {literal}) | (other - {negation(literal)}))
    return found
```

## Proof by contradiction
To prove a literal from what is known, add its **negation**, and resolve pairs of clauses again and again. If the empty clause turns up, the negation cannot hold with what is known, so the literal follows. If nothing new can be made, it does not follow.

- `itertools.combinations(clauses, 2)` gives each pair of clauses once.
- Leave out a resolvent that holds a literal and its negation: it says nothing.
- Here are the garden's clauses: rain wets, wet and cold make icy, it rained, it is cold.

> **Then.** Write `proves(clauses, literal)`. It is asked for one literal at a time, such as `'icy'` or `'-icy'`.

```python start proves.py on
import itertools


def proves(clauses, literal):
    return False


GARDEN = {frozenset({'-rain', 'wet'}), frozenset({'-wet', '-cold', 'icy'}),
          frozenset({'rain'}), frozenset({'cold'})}
print('icy?', proves(GARDEN, 'icy'), '  the sprinkler?', proves(GARDEN, 'sprinkler'))
```
```python tests
check('the grass is icy', lambda: proves(GARDEN, 'icy'), True)
check('nothing of the sprinkler', lambda: (proves(GARDEN, 'sprinkler'), proves(GARDEN, '-sprinkler')), (False, False))
check('wet grass is not dry, once that is known', lambda: proves(GARDEN | {frozenset({'-wet', '-dry'})}, '-dry'), True)
check('not icy is not proved', lambda: proves(GARDEN, '-icy'), False)
check('from p or q, and not p or q: q, whichever way p goes', lambda: proves({frozenset({'p', 'q'}), frozenset({'-p', 'q'})}, 'q'), True)
check('clauses that contradict each other prove anything', lambda: proves(GARDEN | {frozenset({'-rain'})}, 'moon'), True)
check('a gives b, b gives c and c gives a: a is not proved, and it ends once nothing new is made', lambda: proves({frozenset({'-a', 'b'}), frozenset({'-b', 'c'}), frozenset({'-c', 'a'})}, 'a'), False)
```
```done
The same answers as model checking, and not one model was made. Resolution works on what is written, so one symbol more need not double the work, as it doubles the models. At its worst it can still take very long.
```
```python answer
def negation(literal):
    return literal[1:] if literal.startswith('-') else '-' + literal


def resolve(one, other):
    found = []
    for literal in one:
        if negation(literal) in other:
            found.append((one - {literal}) | (other - {negation(literal)}))
    return found


import itertools


def proves(clauses, literal):
    known = set(clauses) | {frozenset({negation(literal)})}
    while True:
        made = set()
        for one, other in itertools.combinations(known, 2):
            for found in resolve(one, other):
                if not found:
                    return True
                if not any(negation(each) in found for each in found):
                    made.add(found)
        if made <= known:
            return False
        known |= made


GARDEN = {frozenset({'-rain', 'wet'}), frozenset({'-wet', '-cold', 'icy'}),
          frozenset({'rain'}), frozenset({'cold'})}
```

## A proof by hand
A proof is a list of steps, each a resolvent of two clauses that came before it. Here the clauses are numbered from 1, and the negated query `{'-icy'}` is clause 5. Each step you write is numbered on from there: the first is 6.

- A step is `(a, b, clause)`: the numbers of the two clauses it resolves, and what it makes.
- The last step makes the empty clause, `set()`.

> **Then.** Write in `PROOF` a proof that the grass is icy, of four steps.

```python start byhand.py on
CLAUSES = {1: {'-rain', 'wet'}, 2: {'-wet', '-cold', 'icy'}, 3: {'rain'}, 4: {'cold'}, 5: {'-icy'}}

PROOF = [(1, 3, {'wet'})]

for number, (a, b, made) in enumerate(PROOF, start=6):
    print(number, ':', a, 'and', b, 'make', made)
```
```python tests
def followed():
    known = {n: frozenset(c) for n, c in CLAUSES.items()}
    for number, (a, b, made) in enumerate(PROOF, start=6):
        if a not in known or b not in known:
            return f'step {number} uses a clause not yet made'
        if frozenset(made) not in resolve(known[a], known[b]):
            return f'step {number}: {a} and {b} do not make {sorted(made)}'
        known[number] = frozenset(made)
    return 'each step follows'
check('each step resolves two clauses before it', followed, 'each step follows')
check('it ends with the empty clause', lambda: bool(PROOF) and set(PROOF[-1][2]) == set(), True)
check('in four steps', lambda: len(PROOF), 4)
```
```done
One way: wet from 1 and 3, then "not cold, or icy" with 2, then icy with 4, then nothing with 5. A program can write such a list as it proves, and then a person can check its work.
```
```python answer
def negation(literal):
    return literal[1:] if literal.startswith('-') else '-' + literal


def resolve(one, other):
    found = []
    for literal in one:
        if negation(literal) in other:
            found.append((one - {literal}) | (other - {negation(literal)}))
    return found


import itertools


def proves(clauses, literal):
    known = set(clauses) | {frozenset({negation(literal)})}
    while True:
        made = set()
        for one, other in itertools.combinations(known, 2):
            for found in resolve(one, other):
                if not found:
                    return True
                if not any(negation(each) in found for each in found):
                    made.add(found)
        if made <= known:
            return False
        known |= made


GARDEN = {frozenset({'-rain', 'wet'}), frozenset({'-wet', '-cold', 'icy'}),
          frozenset({'rain'}), frozenset({'cold'})}
CLAUSES = {1: {'-rain', 'wet'}, 2: {'-wet', '-cold', 'icy'}, 3: {'rain'}, 4: {'cold'}, 5: {'-icy'}}

PROOF = [(1, 3, {'wet'}), (2, 6, {'-cold', 'icy'}), (4, 7, {'icy'}), (5, 8, set())]
```

## Where it is used
```diagram
across
title: The proof that the grass is icy: each clause is made from the two before it, on to the empty clause, which says they cannot all hold
c1[not rain, or wet]:::7 --> c6[wet]:::0
c3[rain]:::7 --> c6
c2[not wet, or not cold, or icy]:::7 --> c7[not cold, or icy]:::0
c6 --> c7
c4[cold]:::7 --> c8[icy]:::0
c7 --> c8
c5[not icy: the query denied]:::2 --> c9(empty clause):::3
c8 --> c9
```

**In practice.** A program called a SAT solver can use resolution to learn a new clause when its choices lead to a contradiction. The clause helps it avoid making the same mistake again. This is called clause learning.

# Things and their relations
## Objects, not only facts
In the logic so far, every fact is a symbol of its own. To say who is whose parent in a family of six, you would need a symbol for each pair, and no way to say "everyone".

**First-order logic** has more. It speaks of **objects** (Oona, Pim), of **predicates** that hold of them (`parent(Oona, Pim)`), of **variables** that stand for any object, and of two **quantifiers**: for all, and there exists.

Here a fact is a tuple, `('parent', 'Oona', 'Pim')`, and a variable begins with `?`. In a finite world, *for all ?x* means: true with ?x as each object in turn.

```diagram
title: The family: each arrow runs from a parent to a child
o[Oona]:::0 --> p[Pim]:::1
o --> r[Rafe]:::1
p --> s[Sia]:::2
p --> t[Tam]:::2
t --> u[Uli]:::3
```

- Run it: each person, and their children among the facts.

```python example family.py
PEOPLE = ['Oona', 'Pim', 'Rafe', 'Sia', 'Tam', 'Uli']
FACTS = {('parent', 'Oona', 'Pim'), ('parent', 'Oona', 'Rafe'), ('parent', 'Pim', 'Sia'),
         ('parent', 'Pim', 'Tam'), ('parent', 'Tam', 'Uli')}

for person in PEOPLE:
    children = sorted(c for (_, p, c) in FACTS if p == person)
    print(person, 'is a parent of', children or 'nobody here')
```

## For all, and there exists
A sentence is built as before, but for `'iff'`, which is left out here, and with two more forms: `('forall', '?x', body)` and `('exists', '?x', body)`. `holds` carries a **binding**, a dictionary from variables to objects, down into the body. An **atom** is one predicate with its objects or variables, such as `('parent', '?x', 'Sia')`. It holds when, with its variables put in, it is among the facts.

**In practice.** A database answers questions of this kind over a finite world of rows: "who has a child?" is a there exists. Its languages for asking rest on first-order logic, through what is called the relational calculus.

> **Try it.** Teach `holds` the two quantifiers. Ask the body once for each person, with the variable bound to them. Then it is all of them, or any.

```python start objects.py
PEOPLE = ['Oona', 'Pim', 'Rafe', 'Sia', 'Tam', 'Uli']
FACTS = {('parent', 'Oona', 'Pim'), ('parent', 'Oona', 'Rafe'), ('parent', 'Pim', 'Sia'),
         ('parent', 'Pim', 'Tam'), ('parent', 'Tam', 'Uli')}
FORMS = {'not', 'and', 'or', 'if', 'forall', 'exists'}


def holds(sentence, binding):
    form = sentence[0]
    if form not in FORMS:
        return tuple(binding.get(term, term) for term in sentence) in FACTS
    if form == 'not':
        return not holds(sentence[1], binding)
    if form in ('and', 'or', 'if'):
        a, b = holds(sentence[1], binding), holds(sentence[2], binding)
        return {'and': a and b, 'or': a or b, 'if': (not a) or b}[form]
    return False


HAS_A_PARENT = ('exists', '?p', ('parent', '?p', 'Uli'))
print('Uli has a parent:', holds(HAS_A_PARENT, {}))
```
```python tests
check('someone is a parent of Uli', lambda: holds(('exists', '?p', ('parent', '?p', 'Uli')), {}), True)
check('nobody is a parent of Oona', lambda: holds(('exists', '?p', ('parent', '?p', 'Oona')), {}), False)
check('not everyone has a parent', lambda: holds(('forall', '?x', ('exists', '?p', ('parent', '?p', '?x'))), {}), False)
check('not every child of Oona is a parent', lambda: holds(('forall', '?c', ('if', ('parent', 'Oona', '?c'), ('exists', '?g', ('parent', '?c', '?g')))), {}), False)
check('for everyone, they are not their own parent', lambda: holds(('forall', '?x', ('not', ('parent', '?x', '?x'))), {}), True)
check('Pim has a grandchild', lambda: holds(('exists', '?c', ('and', ('parent', 'Pim', '?c'), ('exists', '?g', ('parent', '?c', '?g')))), {}), True)
```
```done
Two lines, and the family can be asked anything. In an infinite world, such as all the numbers, this way of checking stops working, and only proof is left.
```
```python answer
PEOPLE = ['Oona', 'Pim', 'Rafe', 'Sia', 'Tam', 'Uli']
FACTS = {('parent', 'Oona', 'Pim'), ('parent', 'Oona', 'Rafe'), ('parent', 'Pim', 'Sia'),
         ('parent', 'Pim', 'Tam'), ('parent', 'Tam', 'Uli')}
FORMS = {'not', 'and', 'or', 'if', 'forall', 'exists'}


def holds(sentence, binding):
    form = sentence[0]
    if form not in FORMS:
        return tuple(binding.get(term, term) for term in sentence) in FACTS
    if form == 'not':
        return not holds(sentence[1], binding)
    if form in ('and', 'or', 'if'):
        a, b = holds(sentence[1], binding), holds(sentence[2], binding)
        return {'and': a and b, 'or': a or b, 'if': (not a) or b}[form]
    variable, body = sentence[1], sentence[2]
    each = (holds(body, {**binding, variable: person}) for person in PEOPLE)
    return all(each) if form == 'forall' else any(each)
```

## The order of the quantifiers
Two sentences with the same words can say very different things. "Everyone likes someone" is *for all ?x there exists ?y*: each person may like somebody else. "Someone is liked by everyone" is *there exists ?y for all ?x*: one person, the same for all.

Here is who likes whom among the family, everyone liking at least one other.

```diagram
across
title: Who likes whom: each arrow runs from the one who likes to the one liked
o[Oona] --> p[Pim]
p --> s[Sia]:::2
r[Rafe] --> s
s --> t[Tam]
t --> u[Uli]
u --> s
```

> **Then.** Before you run it, write in `GUESSES` whether each of the two sentences holds.

```python start order.py on
FACTS = {('likes', 'Oona', 'Pim'), ('likes', 'Pim', 'Sia'), ('likes', 'Rafe', 'Sia'),
         ('likes', 'Sia', 'Tam'), ('likes', 'Tam', 'Uli'), ('likes', 'Uli', 'Sia')}
EVERYONE_LIKES_SOMEONE = ('forall', '?x', ('exists', '?y', ('likes', '?x', '?y')))
ONE_LIKED_BY_ALL = ('exists', '?y', ('forall', '?x', ('likes', '?x', '?y')))
GUESSES = [None, None]

print(holds(EVERYONE_LIKES_SOMEONE, {}), holds(ONE_LIKED_BY_ALL, {}), '   you said', GUESSES)
```
```python tests
check('a guess for each', lambda: None not in GUESSES, True)
check('your guesses', lambda: GUESSES, [holds(EVERYONE_LIKES_SOMEONE, {}), holds(ONE_LIKED_BY_ALL, {})])
```
```done
True, then false. Sia is liked by three, the most of anyone, and "all" means all six. Swapping two quantifiers is among the commonest slips when words are put into logic.
```
```python answer
PEOPLE = ['Oona', 'Pim', 'Rafe', 'Sia', 'Tam', 'Uli']
FORMS = {'not', 'and', 'or', 'if', 'forall', 'exists'}


def holds(sentence, binding):
    form = sentence[0]
    if form not in FORMS:
        return tuple(binding.get(term, term) for term in sentence) in FACTS
    if form == 'not':
        return not holds(sentence[1], binding)
    if form in ('and', 'or', 'if'):
        a, b = holds(sentence[1], binding), holds(sentence[2], binding)
        return {'and': a and b, 'or': a or b, 'if': (not a) or b}[form]
    variable, body = sentence[1], sentence[2]
    each = (holds(body, {**binding, variable: person}) for person in PEOPLE)
    return all(each) if form == 'forall' else any(each)


FACTS = {('likes', 'Oona', 'Pim'), ('likes', 'Pim', 'Sia'), ('likes', 'Rafe', 'Sia'),
         ('likes', 'Sia', 'Tam'), ('likes', 'Tam', 'Uli'), ('likes', 'Uli', 'Sia')}
EVERYONE_LIKES_SOMEONE = ('forall', '?x', ('exists', '?y', ('likes', '?x', '?y')))
ONE_LIKED_BY_ALL = ('exists', '?y', ('forall', '?x', ('likes', '?x', '?y')))
GUESSES = [True, False]
```

## A rule with variables
A rule says what follows for any objects at all: if ?x is a parent of ?y, and ?y of ?z, then ?x is a grandparent of ?z. One rule stands for every pair in the family.

The parts after *if* are its **premises**, and the part after *then* is its **conclusion**. Here a rule is a list of its premises, and then its conclusion.

To use it, **match** each premise against the facts. Matching `('parent', '?x', '?y')` against `('parent', 'Pim', 'Sia')` gives the binding `{'?x': 'Pim', '?y': 'Sia'}`. A variable already bound must match what it is bound to.

> **Then.** Write `match(pattern, fact, binding)`: a new binding, the one given made larger, or `None` where the two do not match. Leave the one given as it was, since `apply` uses it again.

```python start rules.py
FAMILY = {('parent', 'Oona', 'Pim'), ('parent', 'Oona', 'Rafe'), ('parent', 'Pim', 'Sia'),
          ('parent', 'Pim', 'Tam'), ('parent', 'Tam', 'Uli')}
GRANDPARENT = ([('parent', '?x', '?y'), ('parent', '?y', '?z')], ('grandparent', '?x', '?z'))


def match(pattern, fact, binding):
    return None


def apply(rule, facts):
    premises, conclusion = rule
    bindings = [{}]
    for premise in premises:
        made = [match(premise, fact, one) for one in bindings for fact in facts]
        bindings = [one for one in made if one is not None]
    return {tuple(binding.get(term, term) for term in conclusion) for binding in bindings}


print(sorted(apply(GRANDPARENT, FAMILY)))
```
```python tests
check('a fact matches', lambda: match(('parent', '?x', '?y'), ('parent', 'Pim', 'Sia'), {}), {'?x': 'Pim', '?y': 'Sia'})
check('another predicate does not', lambda: match(('parent', '?x', '?y'), ('likes', 'Pim', 'Sia'), {}), None)
check('a bound variable must agree', lambda: match(('parent', '?y', '?z'), ('parent', 'Oona', 'Pim'), {'?y': 'Pim'}), None)
check('and is kept where it does', lambda: match(('parent', '?y', '?z'), ('parent', 'Pim', 'Tam'), {'?y': 'Pim'}), {'?y': 'Pim', '?z': 'Tam'})
check('an object must be itself', lambda: match(('parent', 'Oona', '?c'), ('parent', 'Pim', 'Sia'), {}), None)
check('a variable that stands twice is one object', lambda: match(('likes', '?x', '?x'), ('likes', 'Pim', 'Sia'), {}), None)
def left():
    given = {'?x': 'Pim'}
    match(('parent', '?x', '?y'), ('parent', 'Pim', 'Sia'), given)
    return given
check('the binding it was given is left as it was', left, {'?x': 'Pim'})
check('the grandparents', lambda: apply(GRANDPARENT, FAMILY), {('grandparent', 'Oona', 'Sia'), ('grandparent', 'Oona', 'Tam'), ('grandparent', 'Pim', 'Uli')})
```
```done
Three grandparents from one rule. Matching a pattern to a fact is the simplest case of **unification**, which also matches two patterns to each other.
```
```python answer
FAMILY = {('parent', 'Oona', 'Pim'), ('parent', 'Oona', 'Rafe'), ('parent', 'Pim', 'Sia'),
          ('parent', 'Pim', 'Tam'), ('parent', 'Tam', 'Uli')}
GRANDPARENT = ([('parent', '?x', '?y'), ('parent', '?y', '?z')], ('grandparent', '?x', '?z'))


def match(pattern, fact, binding):
    if len(pattern) != len(fact):
        return None
    binding = dict(binding)
    for term, value in zip(pattern, fact):
        if term.startswith('?'):
            if binding.setdefault(term, value) != value:
                return None
        elif term != value:
            return None
    return binding


def apply(rule, facts):
    premises, conclusion = rule
    bindings = [{}]
    for premise in premises:
        made = [match(premise, fact, one) for one in bindings for fact in facts]
        bindings = [one for one in made if one is not None]
    return {tuple(binding.get(term, term) for term in conclusion) for binding in bindings}
```

## A rule that uses itself
An **ancestor** is a parent, or a parent of an ancestor. The second rule uses what the rules make, so one pass is not enough: apply every rule, add what they make, and again, until a pass makes nothing new. That is **forward chaining**.

It always ends here: the rules make no new objects, so there are only so many facts they can make.

> **Then.** Write `chain(facts, rules)`: all the facts there are once nothing new can be made.

```python start chain.py on
ANCESTOR = [([('parent', '?x', '?y')], ('ancestor', '?x', '?y')),
            ([('parent', '?x', '?y'), ('ancestor', '?y', '?z')], ('ancestor', '?x', '?z'))]


def chain(facts, rules):
    return set(facts)


ALL = chain(FAMILY, ANCESTOR)
print(sorted(one for one in ALL if one[0] == 'ancestor'))
```
```python tests
ALL = chain(FAMILY, ANCESTOR)
check('Oona is an ancestor of Uli', lambda: ('ancestor', 'Oona', 'Uli') in ALL, True)
check('nine ancestors in all', lambda: len([one for one in ALL if one[0] == 'ancestor']), 9)
check('Rafe is nobody\'s ancestor', lambda: [one for one in ALL if one[:2] == ('ancestor', 'Rafe')], [])
check('the facts it was given are kept', lambda: FAMILY <= ALL, True)
LINE = 'ABCDEFGH'
check('eight in one line of descent, with the rules in the other order', lambda: len([one for one in chain({('parent', x, y) for x, y in zip(LINE, LINE[1:])}, ANCESTOR[::-1]) if one[0] == 'ancestor']), 28)
```
```done
Nine, and one more pass finds nothing new. Programs that answer questions from rules, from family trees to which packages a program needs, work this way.
```
```python answer
FAMILY = {('parent', 'Oona', 'Pim'), ('parent', 'Oona', 'Rafe'), ('parent', 'Pim', 'Sia'),
          ('parent', 'Pim', 'Tam'), ('parent', 'Tam', 'Uli')}
GRANDPARENT = ([('parent', '?x', '?y'), ('parent', '?y', '?z')], ('grandparent', '?x', '?z'))


def match(pattern, fact, binding):
    if len(pattern) != len(fact):
        return None
    binding = dict(binding)
    for term, value in zip(pattern, fact):
        if term.startswith('?'):
            if binding.setdefault(term, value) != value:
                return None
        elif term != value:
            return None
    return binding


def apply(rule, facts):
    premises, conclusion = rule
    bindings = [{}]
    for premise in premises:
        made = [match(premise, fact, one) for one in bindings for fact in facts]
        bindings = [one for one in made if one is not None]
    return {tuple(binding.get(term, term) for term in conclusion) for binding in bindings}


ANCESTOR = [([('parent', '?x', '?y')], ('ancestor', '?x', '?y')),
            ([('parent', '?x', '?y'), ('ancestor', '?y', '?z')], ('ancestor', '?x', '?z'))]


def chain(facts, rules):
    known = set(facts)
    while True:
        made = set().union(*(apply(rule, known) for rule in rules)) - known
        if not made:
            return known
        known |= made
```


# Who left the gate open?
## The clues
This lesson puts the part together: a small mystery, set down as knowledge and solved twice, by models and by proof.

In the night someone left the orchard gate open, and the goats are in the cabbages. Four could have done it: Ash, Bryn, Cal and Dara. Seven things are known. The first is written for you: here `exactly_one` gives one sentence, where yours gave a list.

- The symbols: `ash`, `bryn`, `cal`, `dara` for who did it, and `bark`, `key`, `mud`, `late`.
- Read each clue twice before you write it. Clue 4 has an or inside an if.

**In practice.** Faults in machines can be found the same way: how each part works, and what was seen, are written as sentences. The parts that could be at fault are the suspects they leave, often more than one. It is called model-based diagnosis.

> **Try it.** Write clues 2 to 7 in symbols.

```python start gate.py
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def entails(kb, query):
    names = set().union(*(symbols(one) for one in kb + [query]))
    allowed = (model for model in models(names) if all(holds(one, model) for one in kb))
    return all(holds(query, model) for model in allowed)


def every(sentences, joined='and'):
    whole = sentences[0]
    for one in sentences[1:]:
        whole = (joined, whole, one)
    return whole


def exactly_one(names):
    no_two = [('not', ('and', x, y)) for x, y in itertools.combinations(names, 2)]
    return every([every(names, 'or')] + no_two)


SUSPECTS = ['ash', 'bryn', 'cal', 'dara']

CLUES = [
    exactly_one(SUSPECTS),   # 1. Exactly one of the four left the gate open.
    None,                    # 2. If Ash did it, the dog barked.
    None,                    # 3. The dog did not bark.
    None,                    # 4. If Bryn or Dara did it, the key was used.
    None,                    # 5. If the key was used, there was mud on the boots.
    None,                    # 6. There was no mud on anyone's boots.
    None,                    # 7. If Cal did it, it was done late.
]

for number, clue in enumerate(CLUES, start=1):
    print(number, clue)
```
```python tests
def means(sentence, truth):
    names = SUSPECTS + ['bark', 'key', 'mud', 'late']
    if sentence is None:
        return 'not written yet'
    wrong = [one for one in models(names) if holds(sentence, one) != truth(one)]
    if not wrong:
        return 'what the words say'
    least = min(wrong, key=lambda one: sum(one.values()))
    return 'not what the words say where these are true and no others: ' + (', '.join(name for name in names if least[name]) or 'none')
check('2. If Ash did it, the dog barked', lambda: means(CLUES[1], lambda m: m['bark'] or not m['ash']), 'what the words say')
check('3. The dog did not bark', lambda: means(CLUES[2], lambda m: not m['bark']), 'what the words say')
check('4. If Bryn or Dara did it, the key was used', lambda: means(CLUES[3], lambda m: m['key'] or not (m['bryn'] or m['dara'])), 'what the words say')
check('5. If the key was used, there was mud on the boots', lambda: means(CLUES[4], lambda m: m['mud'] or not m['key']), 'what the words say')
check('6. There was no mud on the boots', lambda: means(CLUES[5], lambda m: not m['mud']), 'what the words say')
check('7. If Cal did it, it was done late', lambda: means(CLUES[6], lambda m: m['late'] or not m['cal']), 'what the words say')
```
```done
Seven sentences, each held to its meaning in all 256 models. The thinking now belongs to the program.
```
```python answer
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def entails(kb, query):
    names = set().union(*(symbols(one) for one in kb + [query]))
    allowed = (model for model in models(names) if all(holds(one, model) for one in kb))
    return all(holds(query, model) for model in allowed)


def every(sentences, joined='and'):
    whole = sentences[0]
    for one in sentences[1:]:
        whole = (joined, whole, one)
    return whole


def exactly_one(names):
    no_two = [('not', ('and', x, y)) for x, y in itertools.combinations(names, 2)]
    return every([every(names, 'or')] + no_two)


SUSPECTS = ['ash', 'bryn', 'cal', 'dara']

CLUES = [
    exactly_one(SUSPECTS),   # 1. Exactly one of the four left the gate open.
    ('if', 'ash', 'bark'),   # 2. If Ash did it, the dog barked.
    ('not', 'bark'),         # 3. The dog did not bark.
    ('if', ('or', 'bryn', 'dara'), 'key'),   # 4. If Bryn or Dara did it, the key was used.
    ('if', 'key', 'mud'),    # 5. If the key was used, there was mud on the boots.
    ('not', 'mud'),          # 6. There was no mud on anyone's boots.
    ('if', 'cal', 'late'),   # 7. If Cal did it, it was done late.
]
```

## Who did it
The one who did it is the suspect the clues **entail**: true in every model where all seven hold. If none is entailed, or more than one, the clues do not settle it.

> **Then.** Write `culprit(kb)`: the one suspect that `kb` entails, or `None`.

```python start who.py on
def culprit(kb):
    return None


print('it was', culprit(CLUES))
```
```python tests
check('the clues settle it', lambda: culprit(CLUES), 'cal')
check('with no clues, nobody', lambda: culprit([exactly_one(SUSPECTS)]), None)
check('a confession settles it too', lambda: culprit([exactly_one(SUSPECTS), 'dara']), 'dara')
check('two confessions settle nothing', lambda: culprit([exactly_one(SUSPECTS), 'ash', 'bryn']), None)
```
```done
Cal. Ash would have set the dog barking, and Bryn or Dara would have needed the key, and come in muddy.
```
```python answer
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def entails(kb, query):
    names = set().union(*(symbols(one) for one in kb + [query]))
    allowed = (model for model in models(names) if all(holds(one, model) for one in kb))
    return all(holds(query, model) for model in allowed)


def every(sentences, joined='and'):
    whole = sentences[0]
    for one in sentences[1:]:
        whole = (joined, whole, one)
    return whole


def exactly_one(names):
    no_two = [('not', ('and', x, y)) for x, y in itertools.combinations(names, 2)]
    return every([every(names, 'or')] + no_two)


SUSPECTS = ['ash', 'bryn', 'cal', 'dara']

CLUES = [
    exactly_one(SUSPECTS),   # 1. Exactly one of the four left the gate open.
    ('if', 'ash', 'bark'),   # 2. If Ash did it, the dog barked.
    ('not', 'bark'),         # 3. The dog did not bark.
    ('if', ('or', 'bryn', 'dara'), 'key'),   # 4. If Bryn or Dara did it, the key was used.
    ('if', 'key', 'mud'),    # 5. If the key was used, there was mud on the boots.
    ('not', 'mud'),          # 6. There was no mud on anyone's boots.
    ('if', 'cal', 'late'),   # 7. If Cal did it, it was done late.
]


def culprit(kb):
    found = [one for one in SUSPECTS if entails(kb, one)]
    return found[0] if len(found) == 1 else None
```

## The same, by proof
Now solve it without a single model. `cnf` is the one you wrote. `proves` is yours, made quicker two ways. It pairs only the clauses new in each round with the others. And it leaves out a new clause where one it has is a part of it: the smaller says more. Make all the clues one set of clauses, and ask `proves` of each suspect.

Before trusting either answer, check that the clues do not **contradict** each other: knowledge that does, as you saw, entails anything. A neat way to ask: a symbol the clues never use, such as `nothing`, can be proved only from a contradiction.

> **Then.** Write `all_clauses(kb)`; `by_proof(kb)`, which gives one suspect or `None`, as `culprit` does; and `consistent(kb)`, true or false.

```python start proof.py on
def eliminate(sentence):
    if isinstance(sentence, str):
        return sentence
    if sentence[0] == 'not':
        return ('not', eliminate(sentence[1]))
    a, b = eliminate(sentence[1]), eliminate(sentence[2])
    if sentence[0] == 'if':
        return ('or', ('not', a), b)
    if sentence[0] == 'iff':
        return ('and', ('or', ('not', a), b), ('or', ('not', b), a))
    return (sentence[0], a, b)


def inward(sentence):
    if isinstance(sentence, str):
        return sentence
    if sentence[0] != 'not':
        return (sentence[0], inward(sentence[1]), inward(sentence[2]))
    inner = sentence[1]
    if isinstance(inner, str):
        return sentence
    if inner[0] == 'not':
        return inward(inner[1])
    flipped = 'or' if inner[0] == 'and' else 'and'
    return (flipped, inward(('not', inner[1])), inward(('not', inner[2])))


def clauses(sentence):
    if isinstance(sentence, str):
        return {frozenset([sentence])}
    if sentence[0] == 'not':
        return {frozenset(['-' + sentence[1]])}
    a, b = clauses(sentence[1]), clauses(sentence[2])
    if sentence[0] == 'and':
        return a | b
    return {x | y for x in a for y in b}


def cnf(sentence):
    return clauses(inward(eliminate(sentence)))


def negation(literal):
    return literal[1:] if literal.startswith('-') else '-' + literal


def resolve(one, other):
    found = []
    for literal in one:
        if negation(literal) in other:
            found.append((one - {literal}) | (other - {negation(literal)}))
    return found


def proves(clauses, literal):
    known = set(clauses) | {frozenset({negation(literal)})}
    fresh = set(known)
    while fresh:
        made = set()
        for one in fresh:
            for other in known:
                for found in resolve(one, other):
                    if not found:
                        return True
                    if any(negation(each) in found for each in found):
                        continue
                    if not any(kept <= found for kept in known | made):
                        made.add(found)
        known |= made
        fresh = made
    return False


def all_clauses(kb):
    return set()


def by_proof(kb):
    return None


def consistent(kb):
    return True


print('consistent:', consistent(CLUES), '  by proof it was', by_proof(CLUES))
```
```python tests
check('the clauses of two clues', lambda: all_clauses([('if', 'key', 'mud'), ('not', 'mud')]), {frozenset({'-key', 'mud'}), frozenset({'-mud'})})
check('proof agrees with the models', lambda: by_proof(CLUES), culprit(CLUES))
check('the clues hold together', lambda: consistent(CLUES), True)
check('two confessions settle nothing by proof either', lambda: by_proof([exactly_one(SUSPECTS), 'ash', 'bryn']), None)
check('a barking dog would contradict them', lambda: consistent(CLUES + ['bark']), False)
check('so would Bryn, by way of the key and the mud', lambda: consistent(CLUES + ['bryn']), False)
```
```done
Cal again, and the clues hold together. Two ways that share nothing but the sentences agree, which is the best check of either.
```
```python answer
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def entails(kb, query):
    names = set().union(*(symbols(one) for one in kb + [query]))
    allowed = (model for model in models(names) if all(holds(one, model) for one in kb))
    return all(holds(query, model) for model in allowed)


def every(sentences, joined='and'):
    whole = sentences[0]
    for one in sentences[1:]:
        whole = (joined, whole, one)
    return whole


def exactly_one(names):
    no_two = [('not', ('and', x, y)) for x, y in itertools.combinations(names, 2)]
    return every([every(names, 'or')] + no_two)


SUSPECTS = ['ash', 'bryn', 'cal', 'dara']

CLUES = [
    exactly_one(SUSPECTS),   # 1. Exactly one of the four left the gate open.
    ('if', 'ash', 'bark'),   # 2. If Ash did it, the dog barked.
    ('not', 'bark'),         # 3. The dog did not bark.
    ('if', ('or', 'bryn', 'dara'), 'key'),   # 4. If Bryn or Dara did it, the key was used.
    ('if', 'key', 'mud'),    # 5. If the key was used, there was mud on the boots.
    ('not', 'mud'),          # 6. There was no mud on anyone's boots.
    ('if', 'cal', 'late'),   # 7. If Cal did it, it was done late.
]


def culprit(kb):
    found = [one for one in SUSPECTS if entails(kb, one)]
    return found[0] if len(found) == 1 else None


def eliminate(sentence):
    if isinstance(sentence, str):
        return sentence
    if sentence[0] == 'not':
        return ('not', eliminate(sentence[1]))
    a, b = eliminate(sentence[1]), eliminate(sentence[2])
    if sentence[0] == 'if':
        return ('or', ('not', a), b)
    if sentence[0] == 'iff':
        return ('and', ('or', ('not', a), b), ('or', ('not', b), a))
    return (sentence[0], a, b)


def inward(sentence):
    if isinstance(sentence, str):
        return sentence
    if sentence[0] != 'not':
        return (sentence[0], inward(sentence[1]), inward(sentence[2]))
    inner = sentence[1]
    if isinstance(inner, str):
        return sentence
    if inner[0] == 'not':
        return inward(inner[1])
    flipped = 'or' if inner[0] == 'and' else 'and'
    return (flipped, inward(('not', inner[1])), inward(('not', inner[2])))


def clauses(sentence):
    if isinstance(sentence, str):
        return {frozenset([sentence])}
    if sentence[0] == 'not':
        return {frozenset(['-' + sentence[1]])}
    a, b = clauses(sentence[1]), clauses(sentence[2])
    if sentence[0] == 'and':
        return a | b
    return {x | y for x in a for y in b}


def cnf(sentence):
    return clauses(inward(eliminate(sentence)))


def negation(literal):
    return literal[1:] if literal.startswith('-') else '-' + literal


def resolve(one, other):
    found = []
    for literal in one:
        if negation(literal) in other:
            found.append((one - {literal}) | (other - {negation(literal)}))
    return found


def proves(clauses, literal):
    known = set(clauses) | {frozenset({negation(literal)})}
    fresh = set(known)
    while fresh:
        made = set()
        for one in fresh:
            for other in known:
                for found in resolve(one, other):
                    if not found:
                        return True
                    if any(negation(each) in found for each in found):
                        continue
                    if not any(kept <= found for kept in known | made):
                        made.add(found)
        known |= made
        fresh = made
    return False


def all_clauses(kb):
    return set().union(*(cnf(one) for one in kb))


def by_proof(kb):
    found = [one for one in SUSPECTS if proves(all_clauses(kb), one)]
    return found[0] if len(found) == 1 else None


def consistent(kb):
    return not proves(all_clauses(kb), 'nothing')
```

## Which clues mattered
Not every clue did work. A clue is **needed** if, without it, the rest no longer settle who did it.

> **Further.** Write `needed(clues)`: the places in the list of the clues that are needed, counted from 0.

```python start needed.py on
def needed(clues):
    return []


for at in needed(CLUES):
    print('needed:', at + 1, CLUES[at])
```
```python tests
check('the clues that did the work', lambda: sorted(needed(CLUES)), [0, 1, 2, 3, 4, 5])
check('a confession needs nothing else', lambda: sorted(needed([exactly_one(SUSPECTS), 'dara', ('not', 'ash')])), [1])
```
```done
All but the seventh: whether it was done late tells nothing of who. A knowledge base that says why it believes something can also say what it could do without.
```
```python answer
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def entails(kb, query):
    names = set().union(*(symbols(one) for one in kb + [query]))
    allowed = (model for model in models(names) if all(holds(one, model) for one in kb))
    return all(holds(query, model) for model in allowed)


def every(sentences, joined='and'):
    whole = sentences[0]
    for one in sentences[1:]:
        whole = (joined, whole, one)
    return whole


def exactly_one(names):
    no_two = [('not', ('and', x, y)) for x, y in itertools.combinations(names, 2)]
    return every([every(names, 'or')] + no_two)


SUSPECTS = ['ash', 'bryn', 'cal', 'dara']

CLUES = [
    exactly_one(SUSPECTS),   # 1. Exactly one of the four left the gate open.
    ('if', 'ash', 'bark'),   # 2. If Ash did it, the dog barked.
    ('not', 'bark'),         # 3. The dog did not bark.
    ('if', ('or', 'bryn', 'dara'), 'key'),   # 4. If Bryn or Dara did it, the key was used.
    ('if', 'key', 'mud'),    # 5. If the key was used, there was mud on the boots.
    ('not', 'mud'),          # 6. There was no mud on anyone's boots.
    ('if', 'cal', 'late'),   # 7. If Cal did it, it was done late.
]


def culprit(kb):
    found = [one for one in SUSPECTS if entails(kb, one)]
    return found[0] if len(found) == 1 else None


def eliminate(sentence):
    if isinstance(sentence, str):
        return sentence
    if sentence[0] == 'not':
        return ('not', eliminate(sentence[1]))
    a, b = eliminate(sentence[1]), eliminate(sentence[2])
    if sentence[0] == 'if':
        return ('or', ('not', a), b)
    if sentence[0] == 'iff':
        return ('and', ('or', ('not', a), b), ('or', ('not', b), a))
    return (sentence[0], a, b)


def inward(sentence):
    if isinstance(sentence, str):
        return sentence
    if sentence[0] != 'not':
        return (sentence[0], inward(sentence[1]), inward(sentence[2]))
    inner = sentence[1]
    if isinstance(inner, str):
        return sentence
    if inner[0] == 'not':
        return inward(inner[1])
    flipped = 'or' if inner[0] == 'and' else 'and'
    return (flipped, inward(('not', inner[1])), inward(('not', inner[2])))


def clauses(sentence):
    if isinstance(sentence, str):
        return {frozenset([sentence])}
    if sentence[0] == 'not':
        return {frozenset(['-' + sentence[1]])}
    a, b = clauses(sentence[1]), clauses(sentence[2])
    if sentence[0] == 'and':
        return a | b
    return {x | y for x in a for y in b}


def cnf(sentence):
    return clauses(inward(eliminate(sentence)))


def negation(literal):
    return literal[1:] if literal.startswith('-') else '-' + literal


def resolve(one, other):
    found = []
    for literal in one:
        if negation(literal) in other:
            found.append((one - {literal}) | (other - {negation(literal)}))
    return found


def proves(clauses, literal):
    known = set(clauses) | {frozenset({negation(literal)})}
    fresh = set(known)
    while fresh:
        made = set()
        for one in fresh:
            for other in known:
                for found in resolve(one, other):
                    if not found:
                        return True
                    if any(negation(each) in found for each in found):
                        continue
                    if not any(kept <= found for kept in known | made):
                        made.add(found)
        known |= made
        fresh = made
    return False


def all_clauses(kb):
    return set().union(*(cnf(one) for one in kb))


def by_proof(kb):
    found = [one for one in SUSPECTS if proves(all_clauses(kb), one)]
    return found[0] if len(found) == 1 else None


def consistent(kb):
    return not proves(all_clauses(kb), 'nothing')


def needed(clues):
    return [at for at in range(len(clues)) if culprit(clues[:at] + clues[at + 1:]) is None]
```
```python answer places-as-a-set
import itertools


def holds(sentence, model):
    if isinstance(sentence, str):
        return model[sentence]
    if sentence[0] == 'not':
        return not holds(sentence[1], model)
    a, b = holds(sentence[1], model), holds(sentence[2], model)
    return {'and': a and b, 'or': a or b, 'if': (not a) or b, 'iff': a == b}[sentence[0]]


def symbols(sentence):
    if isinstance(sentence, str):
        return {sentence}
    return set().union(*(symbols(part) for part in sentence[1:]))


def models(names):
    names = sorted(names)
    for values in itertools.product((True, False), repeat=len(names)):
        yield dict(zip(names, values))


def entails(kb, query):
    names = set().union(*(symbols(one) for one in kb + [query]))
    allowed = (model for model in models(names) if all(holds(one, model) for one in kb))
    return all(holds(query, model) for model in allowed)


def every(sentences, joined='and'):
    whole = sentences[0]
    for one in sentences[1:]:
        whole = (joined, whole, one)
    return whole


def exactly_one(names):
    no_two = [('not', ('and', x, y)) for x, y in itertools.combinations(names, 2)]
    return every([every(names, 'or')] + no_two)


SUSPECTS = ['ash', 'bryn', 'cal', 'dara']
CLUES = [
    exactly_one(SUSPECTS),
    ('or', 'bark', ('not', 'ash')),
    ('not', 'bark'),
    ('and', ('if', 'dara', 'key'), ('if', 'bryn', 'key')),
    ('if', ('not', 'mud'), ('not', 'key')),
    ('not', 'mud'),
    ('not', ('and', 'cal', ('not', 'late'))),
]


def culprit(kb):
    found = [one for one in SUSPECTS if entails(kb, one)]
    return found[0] if len(found) == 1 else None


def needed(clues):
    return {at for at in range(len(clues)) if not culprit([one for n, one in enumerate(clues) if n != at])}
```

## What this part gave you
- Knowledge is sentences, and a model says which symbols are true.
- A knowledge base entails what is true in every model it allows. Model checking tests that, and a contradiction entails anything.
- Every sentence can be put into clauses, and resolution on clauses proves by contradiction, with no models made.
- First-order logic speaks of objects and relations, and rules with variables are matched to facts and chained until nothing new is made.

```diagram
across
title: How the clues settle it: each arrow runs from what is known to what follows from it
c2[2: if Ash, the dog barked]:::7 --> na(not Ash):::2
c3[3: no bark]:::7 --> na
c5[5: if the key, mud]:::7 --> nk(not the key):::2
c6[6: no mud]:::7 --> nk
c4[4: if Bryn or Dara, the key]:::7 --> nbd(not Bryn, not Dara):::2
nk --> nbd
c1[1: exactly one did it]:::7 --> cal(Cal):::3
na --> cal
nbd --> cal
c7[7: if Cal, it was late]:::5
```

These are the bones of the solvers, checkers and rule engines that reason for programs today.
