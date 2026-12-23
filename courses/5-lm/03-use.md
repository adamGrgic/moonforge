workspace: lm | Language models
project: lm3 | 3 · Putting one to use

# How bold may it be?
The model gives a chance to every token. Which one do you take? Always the likeliest, and the text goes round in circles. Draw by the chances, and now and then it says something silly.

**Temperature** divides the scores before the softmax. Below 1 the likely become likelier. At nearly 0 it always takes the first. Above 1 all come closer together.

**Top-k** strikes out all but the k likeliest. **Top-p** keeps the fewest that make up p of the chance together.

**In practice.** Many chat services and model interfaces let you set the temperature and top-p yourself. A low temperature gives steadier answers, and a higher one more varied text.

> **Try it.** Write `heated(scores, temperature)` and `top_p(chances, p)`, which sets the others to 0 and makes the rest add up to 1 again.

```python start bold.py
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def heated(scores, temperature):
    return softmax(scores)


def top_p(chances, p):
    return chances


scores = [3.0, 2.5, 1.0, 0.5, -1.0]
for t in (0.2, 0.5, 1.0, 2.0, 5.0):
    print('@bars chances', [round(one, 3) for one in heated(scores, t)])
print([round(one, 2) for one in top_p(softmax(scores), 0.9)])
```
```python tests
check('at 1 it is the softmax', lambda: heated([1, 2], 1), softmax([1, 2]))
check('cold', lambda: round(heated([1, 2], 0.1)[1], 3), 1.0)
check('hot', lambda: abs(heated([1, 2], 100)[0] - 0.5) < 0.01)
check('top-p', lambda: [round(one, 4) for one in top_p([0.5, 0.3, 0.15, 0.05], 0.8)], [0.625, 0.375, 0, 0])
check('in any order', lambda: [round(one, 2) for one in top_p([0.1, 0.6, 0.3], 0.5)], [0, 1.0, 0])
```
```done
Cold for code, warmer for a poem.
```
```python answer
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def heated(scores, temperature):
    return softmax([one / temperature for one in scores])


def top_p(chances, p):
    kept, total = set(), 0.0
    for i in sorted(range(len(chances)), key=lambda i: -chances[i]):
        if total >= p - 1e-12:
            break
        kept.add(i)
        total += chances[i]
    return [one / total if i in kept else 0 for i, one in enumerate(chances)]
```

# Let it look things up
A model knows what was in its training, up to a day. It has not read your own papers, and when it does not know, it may make something up.

So look first, and ask after. Cut your papers into pieces. Find the few that fit the question best, and put them in front of it. This is **retrieval**, or RAG.

Here each piece is weighed by its words. A word that is in few pieces says much: its weight is `log(pieces / pieces that have it)`. `the` is everywhere, and weighs nothing.

**In practice.** Assistants that answer from your own documents, or from a web search, mostly work this way. Weighing rare words more, as here, is an old idea of search engines, still used beside embeddings.

> **Try it.** Write `score(question, piece)`: the sum of the weights of the words they share.

```python start look.py
import math

PIECES = ['the pump on line two was replaced in march by the night shift',
          'the canteen opens at noon and closes at two',
          'the pump needs new oil every three months',
          'visitors park behind the hall']


def weight(word):
    have = sum(word in piece.split() for piece in PIECES)
    return math.log(len(PIECES) / have) if have else 0.0


def score(question, piece):
    return 0.0


def prompt(question, k=2):
    best = sorted(PIECES, key=lambda piece: -score(question, piece))[:k]
    return 'Answer from these alone:\n- ' + '\n- '.join(best) + f'\n\nQuestion: {question}'


print(prompt('when does the pump need oil'))
```
```python tests
check('"the" weighs nothing', lambda: score('the', PIECES[0]), 0.0)
check('oil and pump', lambda: score('pump oil', PIECES[2]), math.log(4) + math.log(2))
check('the right piece comes first', lambda: prompt('when does the pump need oil').split('\n')[1], '- ' + PIECES[2])
check('the canteen', lambda: 'canteen' in prompt('when does the canteen close', 1))
```
```done
Real ones compare meanings by embeddings as well, so that "car" finds "vehicle". Good ones do both.
```
```python answer
import math

PIECES = ['the pump on line two was replaced in march by the night shift',
          'the canteen opens at noon and closes at two',
          'the pump needs new oil every three months',
          'visitors park behind the hall']


def weight(word):
    have = sum(word in piece.split() for piece in PIECES)
    return math.log(len(PIECES) / have) if have else 0.0


def score(question, piece):
    return sum(weight(word) for word in set(question.split()) & set(piece.split()))


def prompt(question, k=2):
    best = sorted(PIECES, key=lambda piece: -score(question, piece))[:k]
    return 'Answer from these alone:\n- ' + '\n- '.join(best) + f'\n\nQuestion: {question}'
```

# Hands for the model
A model only writes text. An **agent** is a loop around it: when the text says "use this tool", the program does so, adds the answer to the conversation, and asks the model again.

That is the whole secret. Three things matter:

- The model sees **everything so far** each time, tool answers included.
- A mistake of a tool goes back to it as text, so that it can do better.
- There is a limit to the rounds.

Here `model` is a stand-in that follows simple rules.

**In practice.** Coding assistants that run commands and read files are loops like this one. The limit on rounds matters there: without it, an agent that keeps failing would go on spending tokens.

> **Try it.** Write the loop. A line `USE tool words` calls a tool; anything else is the answer.

```python start agent.py
def model(talk):
    """A stand-in: looks up the weight, then works it out, then answers."""
    last = talk[-1]
    if last.startswith('ASKED'):
        return 'USE look crate'
    if last == 'GOT 12':
        return 'USE times 12 4'
    return 'Four crates weigh ' + last.removeprefix('GOT ') + ' kilos.'


TOOLS = {'look': lambda what: {'crate': '12'}[what],
         'times': lambda a, b: str(int(a) * int(b))}


def agent(question, model=model, limit=6):
    talk = ['ASKED ' + question]
    for _ in range(limit):
        said = model(talk)
        talk.append(said)
        # a tool? run it, and append 'GOT ' and its answer. Or 'GOT error: ' and why not
        return said
    return 'It took too many steps.'


print(agent('How much do four crates weigh?'))
```
```python tests
check('it uses two tools', lambda: agent('How much do four crates weigh?'), 'Four crates weigh 48 kilos.')
check('it may answer at once', lambda: agent('hi', lambda talk: 'Hello.'), 'Hello.')
check('one that never ends is stopped', lambda: agent('hi', lambda talk: 'USE look crate'), 'It took too many steps.')
seen = []
def clumsy(talk):
    seen.append(talk[-1])
    return 'USE saw wood' if len(seen) == 1 else 'Sorry.'
check('a mistake goes back to it', lambda: (agent('x', clumsy), seen[-1].startswith('GOT error: ')), ('Sorry.', True))
```
```done
Coding agents are this loop with good tools, and a model that has learned when to use them.
```
```python answer
def model(talk):
    last = talk[-1]
    if last.startswith('ASKED'):
        return 'USE look crate'
    if last == 'GOT 12':
        return 'USE times 12 4'
    return 'Four crates weigh ' + last.removeprefix('GOT ') + ' kilos.'


TOOLS = {'look': lambda what: {'crate': '12'}[what],
         'times': lambda a, b: str(int(a) * int(b))}


def agent(question, model=model, limit=6):
    talk = ['ASKED ' + question]
    for _ in range(limit):
        said = model(talk)
        talk.append(said)
        if not said.startswith('USE '):
            return said
        _, name, *words = said.split()
        try:
            talk.append('GOT ' + TOOLS[name](*words))
        except Exception as wrong:
            talk.append(f'GOT error: {type(wrong).__name__} {wrong}')
    return 'It took too many steps.'
```

# Teach it a little more
You want a large model to learn one new thing. Correcting all its weights takes as much memory as training it.

**LoRA** leaves the table W as it is, and learns a **small change** beside it: two thin tables, `B` (width × r) and `A` (r × width). What is used is `W + B·A`. With r = 8 or so that is a few thousandths of the numbers.

B begins as zeros, so at first nothing is changed. At the end the two can be multiplied out and added to W, and it costs nothing more to run.

**In practice.** LoRA is a common way to teach an open model one task cheaply. One model can keep many such changes, swapped as needed.

> **Try it.** Write `share(width, r)`, how many numbers are learned compared with W, and `merged(W, B, A)`.

```python start lora.py
def share(width, r):
    return 1.0


def merged(W, B, A):
    return W


print(f'{share(4096, 8):.2%} of the numbers')
print(merged([[1, 0], [0, 1]], [[1], [2]], [[3, 4]]))
```
```python tests
check('4096 wide, r = 8', lambda: share(4096, 8), 0.00390625)
check('added in', lambda: merged([[1, 0], [0, 1]], [[1], [2]], [[3, 4]]), [[4, 4], [6, 9]])
check('B of zeros changes nothing', lambda: merged([[5, 6]], [[0]], [[7, 8]]), [[5, 6]])
```
```done
One large model, and a small change for each task, taken off and put on in a moment.
```
```python answer
def share(width, r):
    return 2 * width * r / (width * width)


def merged(W, B, A):
    return [[w + sum(b * A[k][j] for k, b in enumerate(B[i])) for j, w in enumerate(row)] for i, row in enumerate(W)]
```

# Is it any good?
"It seems better" is no measure. Write down questions with answers **before** you change anything, and count.

And then: 43 of 50 is better than 40 of 50, isn't it? It may well be chance. Draw 50 answers out of your 50 at random, with some twice, and count again. Do that a thousand times. The middle 95 in a hundred of the counts show how far your number may swing. This is the **bootstrap**.

**In practice.** Scores on shared test sets are often given to the decimal, yet a test of a few hundred questions can swing by several points by chance alone. Before you trust that a change helped, see whether the difference is larger than that swing.

> **Try it.** Write `swing(right)`: the lowest and highest share of that middle part, for a list of 0 and 1.

```python start good.py
import random


def swing(right, tries=1000):
    random.seed(0)
    return 0.0, 1.0


old = [1] * 40 + [0] * 10
new = [1] * 43 + [0] * 7
print('old', sum(old) / 50, 'may be anything from %.2f to %.2f' % swing(old))
print('new', sum(new) / 50, 'may be anything from %.2f to %.2f' % swing(new))
```
```python tests
low, high = swing([1] * 40 + [0] * 10)
check('40 of 50: the low end', lambda: 0.64 <= low <= 0.72)
check('and the high end', lambda: 0.88 <= high <= 0.94)
check('all right leaves no swing', lambda: swing([1] * 50), (1.0, 1.0))
a, b = swing([1] * 1600 + [0] * 400, 300)
check('with 2000 questions it is narrow', lambda: b - a < 0.05)
```
```done
The two ranges overlap widely. Ask more questions before you celebrate.
```
```python answer
import random


def swing(right, tries=1000):
    random.seed(0)
    shares = sorted(sum(random.choices(right, k=len(right))) / len(right) for _ in range(tries))
    return shares[int(tries * 0.025)], shares[int(tries * 0.975)]
```
