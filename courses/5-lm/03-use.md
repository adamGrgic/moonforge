workspace: lm | Language models
project: lm3 | 3 · Putting one to use

# How bold may it be?
## Temperature and top-p
The model gives a chance to every token. Which one do you take? Always the likeliest, and the text goes round in circles. Draw by the chances, and now and then it says something silly.

**Temperature** divides the scores before the softmax. Below 1 the likely become likelier. At nearly 0 it always takes the first. Above 1 all come closer together.

**Top-k** strikes out all but the k likeliest. **Top-p** keeps the fewest that make up p of the chance together.

```sim
// Drawing the next token: five tokens with fixed scores, made chances by temperature and top-p, and drawn three a step.
// Watch the filled bars, what was drawn, grow toward the outlines, the chances. Cool it, and one token takes nearly all.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'temperature', kind: 'number', default: 1, range: [0.1, 3], says: 'The scores are divided by it before the softmax' },
          { name: 'top-p', kind: 'number', default: 1, range: [0.1, 1], says: 'Keep the fewest tokens that make up this much of the chance' },
        ],
        measures: [{ name: 'drawn' }, { name: 'share of the first' }],
      },
      init(params, seed) {
        const scores = [3.0, 2.5, 1.0, 0.5, -1.0].map((one) => one / params.temperature);
        const raised = scores.map((one) => Math.exp(one - Math.max(...scores)));
        const total = raised.reduce((a, b) => a + b, 0);
        const soft = raised.map((one) => one / total);
        const order = soft.map((_, at) => at).sort((a, b) => soft[b] - soft[a]);
        const kept = new Set();
        let held = 0;
        for (const at of order) {
          if (held >= params['top-p'] - 1e-12) break;
          kept.add(at);
          held += soft[at];
        }
        const chances = soft.map((one, at) => (kept.has(at) ? one / held : 0));
        return { chances, counts: [0, 0, 0, 0, 0], random: seed };
      },
      step(state) {
        const counts = [...state.counts];
        let random = state.random;
        for (let n = 0; n < 3; n += 1) {
          const [r, next] = drawn(random);
          random = next;
          let at = 0;
          let sum = state.chances[0];
          while (r >= sum && at < 4) {
            at += 1;
            sum += state.chances[at];
          }
          counts[at] += 1;
        }
        return { ...state, counts, random };
      },
      measures(state) {
        const total = state.counts.reduce((a, b) => a + b, 0);
        return { drawn: total, 'share of the first': total ? state.counts[0] / total : 0 };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line over the picture goes in two, and the picture leaves room for both.
        const head = view.width < 400 ? 17 : 0;
        const names = ['cat', 'dog', 'fox', 'owl', 'eel'];
        const total = state.counts.reduce((a, b) => a + b, 0);
        const wide = (view.width - 40) / 5;
        const floor = view.height - 50;
        const tall = floor - 30 - head;
        c.font = '14px sans-serif';
        names.forEach((name, at) => {
          const x = 20 + at * wide + 10;
          const share = total ? state.counts[at] / total : 0;
          c.fillStyle = view.look.inks[at];
          c.globalAlpha = 0.75;
          c.fillRect(x, floor - share * tall, wide - 20, share * tall);
          c.globalAlpha = 1;
          c.strokeStyle = view.look.ink;
          c.strokeRect(x, floor - state.chances[at] * tall, wide - 20, state.chances[at] * tall);
          c.fillStyle = view.look.ink;
          c.fillText(name, x, floor + 20);
          c.fillStyle = view.look.dim;
          c.fillText(state.chances[at].toFixed(2), x, floor + 38);
        });
        c.fillStyle = view.look.dim;
        const said = `${total} drawn. Outline: chance.\nFilled: the share drawn.`;
        (head ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 20, 20 + 17 * at));
      },
      says: (state) => `${state.counts.reduce((a, b) => a + b, 0)} tokens drawn.`,
    },
  },
  { title: 'Drawing tokens', steps: 100, rate: 10, charts: ['share of the first'] },
);
```

**In practice.** Programs that run a model on your own machine let you set the temperature and top-p. Model services differ: some of the newest models refuse the setting. A low temperature gives steadier answers, and a higher one more varied text.

> **Try it.** Write `heated(scores, temperature)` and `top_p(chances, p)`, which keeps the tokens of top-p, gives all others a chance of 0, and makes the kept ones add up to 1 again.

```python start bold.py
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def heated(scores, temperature):
    return [0, 0, 0, 0, 0]  # placeholder: replace this line


def top_p(chances, p):
    return [0, 0, 0, 0, 0]  # placeholder: replace this line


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
check('the one that crosses p is kept too', lambda: [round(one, 4) for one in top_p([0.55, 0.25, 0.15, 0.05], 0.6)], [0.6875, 0.3125, 0, 0])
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
```python fails each-by-itself
import math


def softmax(scores):
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def heated(scores, temperature):
    return softmax([one / temperature for one in scores])


def top_p(chances, p):
    kept = [one if one >= 1 - p else 0 for one in chances]
    return [one / sum(kept) for one in kept]
```

## Draw a token
Drawing by the chances is simple. Take a number r between 0 and 1, from a die with no favourites. Lay the chances end to end along the line from 0 to 1. The token whose stretch r falls in is the one drawn.

A token with a chance of 0.5 has half the line, so it is drawn half the time. A token that top-p set to 0 has no stretch at all.

Where r falls just on the edge between two stretches, it belongs to the second.

> **Then.** Write `draw(chances, r)`: the place of the token whose stretch holds r.

```python start draw.py on
import random


def draw(chances, r):
    return 0


random.seed(3)
scores = [3.0, 2.5, 1.0, 0.5, -1.0]
kept = top_p(heated(scores, 1.0), 0.9)
drawn = [draw(kept, random.random()) for _ in range(1000)]
print('@bars drawn-of-1000', [drawn.count(i) for i in range(len(kept))])
print('@bars as-the-chances-say', [round(1000 * one) for one in kept])
```
```python tests
check('the first stretch', lambda: draw([0.5, 0.3, 0.2], 0.0), 0)
check('the second', lambda: draw([0.5, 0.3, 0.2], 0.6), 1)
check('the last', lambda: draw([0.5, 0.3, 0.2], 0.95), 2)
check('an edge belongs to the second', lambda: draw([0.5, 0.5], 0.5), 1)
check('a token with no chance is never drawn', lambda: draw([0.5, 0.0, 0.5], 0.5), 2)
check('in any order', lambda: draw([0.1, 0.6, 0.3], 0.65), 1)
```
```done
A thousand draws come out near the chances, and the tokens top-p struck out were never drawn. Every word a chat model writes is chosen this way, or by taking the likeliest.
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


def draw(chances, r):
    total = 0.0
    for i, one in enumerate(chances):
        total += one
        if r < total:
            return i
    return len(chances) - 1
```

# Let it look things up
## Weighing rare words
A model knows what was in its training, up to a day. It has not read your own papers, and when it does not know, it may make something up.

So look first, and ask after. Cut your papers into pieces. Find the few that fit the question best, and put them in front of it. This is **retrieval**, or RAG.

Here each piece is weighed by its words. A word that is in few pieces says much: its weight is `log(pieces / pieces that have it)`. `the` is everywhere, and weighs nothing.

```diagram
across
title: Look first, ask after: the pieces that fit the question best are put in front of it
papers[Your papers, cut in pieces]:::0 --> score(Each piece scored by the rare words it shares):::1
q[The question]:::0 --> score
score --> best(The best k pieces):::2
best --> prompt[These pieces, then the question]:::3
q --> prompt
prompt --> model(The model answers from them):::4
```

**In practice.** Assistants that answer from your own documents, or from a web search, mostly work this way. Weighing rare words more, as here, is an old idea of search engines, still used beside embeddings.

And where nothing fits, **say so**. A piece that scores 0 is no evidence, and a model handed it may answer from it all the same.

> **Try it.** Write `score(question, piece)`: the sum of the weights of the words they share. Then make `prompt` decline.

```python start look.py
import math

PIECES = ['the pump on line two was replaced in march by the night shift',
          'the canteen opens at noon and closes at two',
          'the pump needs new oil every three months',
          'visitors park behind the hall']
NOTHING = 'The papers say nothing about this.'      # said by the program: the model is not asked


def weight(word):
    have = sum(word in piece.split() for piece in PIECES)
    return math.log(len(PIECES) / have) if have else 0.0


def score(question, piece):
    return 0.0


def prompt(question, k=2):
    best = sorted(PIECES, key=lambda piece: -score(question, piece))[:k]
    # keep only the pieces that score above 0. None left? Then give back NOTHING
    return 'Answer from these alone:\n- ' + '\n- '.join(best) + f'\n\nQuestion: {question}'


print(prompt('when does the pump need oil'))
print()
print(prompt('who founded mars'))
```
```python tests
check('"the" weighs nothing', lambda: score('the', PIECES[0]), 0.0)
check('oil and pump', lambda: score('pump oil', PIECES[2]), math.log(4) + math.log(2))
check('only whole words are shared: "on" is not "months", nor "pumping" "pump"', lambda: [score('on', PIECES[2]), score('pumping', PIECES[2])], [0.0, 0.0])
check('the right piece comes first', lambda: prompt('when does the pump need oil').split('\n')[1], '- ' + PIECES[2])
check('the canteen', lambda: 'canteen' in prompt('when does the canteen close', 1))
check('"who founded mars" scores 0 with every piece', lambda: [score('who founded mars', piece) for piece in PIECES], [0.0, 0.0, 0.0, 0.0])
check('so nothing fits, and it declines', lambda: prompt('who founded mars'), NOTHING)
check('a piece that scores 0 is left out', lambda: prompt('when does the canteen close').count('\n- '), 1)
check('"pump" weighs less than 1, and the two pieces that have it are still kept', lambda: prompt('pump').count('\n- '), 2)
```
```done
Without the branch, `who founded mars` was handed two pieces about a pump and a canteen. Real ones compare meanings by embeddings as well, so that "car" finds "vehicle". Good ones do both, and decline where nothing comes near.
```
```python answer
import math

PIECES = ['the pump on line two was replaced in march by the night shift',
          'the canteen opens at noon and closes at two',
          'the pump needs new oil every three months',
          'visitors park behind the hall']
NOTHING = 'The papers say nothing about this.'


def weight(word):
    have = sum(word in piece.split() for piece in PIECES)
    return math.log(len(PIECES) / have) if have else 0.0


def score(question, piece):
    return sum(weight(word) for word in set(question.split()) & set(piece.split()))


def prompt(question, k=2):
    best = sorted(PIECES, key=lambda piece: -score(question, piece))[:k]
    best = [piece for piece in best if score(question, piece) > 0]
    if not best:
        return NOTHING
    return 'Answer from these alone:\n- ' + '\n- '.join(best) + f'\n\nQuestion: {question}'
```
```python fails parts-of-words
import math

PIECES = ['the pump on line two was replaced in march by the night shift',
          'the canteen opens at noon and closes at two',
          'the pump needs new oil every three months',
          'visitors park behind the hall']
NOTHING = 'The papers say nothing about this.'


def weight(word):
    have = sum(word in piece.split() for piece in PIECES)
    return math.log(len(PIECES) / have) if have else 0.0


def score(question, piece):
    return sum(weight(word) for word in question.split() if word in piece)


def prompt(question, k=2):
    best = sorted(PIECES, key=lambda piece: -score(question, piece))[:k]
    best = [piece for piece in best if score(question, piece) > 0]
    if not best:
        return NOTHING
    return 'Answer from these alone:\n- ' + '\n- '.join(best) + f'\n\nQuestion: {question}'
```

## Did it find it?
"It seems to find things" is no measure. Write down questions, each with the piece that answers it, and count how often that piece comes first. With k pieces put in front of the model, it is enough that it is among the first k.

Nine questions are written below. Read them before you run it: which do you think it will miss?

> **Then.** Write `found(questions, k)`: the share of the questions whose own piece is among the `best` k.

```python start found.py on
QUESTIONS = [('when does the pump need oil', 2), ('who replaced the pump', 0),
             ('when does it close', 1), ('where do visitors park', 3),
             ('which line was replaced', 0), ('when does the canteen open', 1),
             ('where can a visitor go', 3), ('how many months', 2),
             ('where do guests leave cars', 3)]


def best(question, k):
    return sorted(PIECES, key=lambda piece: -score(question, piece))[:k]


def found(questions, k):
    return 0.0


for question, right in QUESTIONS:
    print('found ' if PIECES[right] in best(question, 1) else 'missed', question)
print('@bars found-among-the-first-k', [found(QUESTIONS, k) for k in (1, 2, 3, 4)])
```
```python tests
check('one found', lambda: found([('when does the pump need oil', 2)], 1), 1.0)
check('one missed', lambda: found([('when does it close', 1)], 1), 0.0)
check('of nine, among the first', lambda: found(QUESTIONS, 1), 6 / 9)
check('among the first two', lambda: found(QUESTIONS, 2), 7 / 9)
check('among all four, every one', lambda: found(QUESTIONS, 4), 1.0)
```
```done
Six of nine. `close` is not `closes` and `visitor` is not `visitors`, so it missed them. The guests it finds only when all four pieces are put in.
```
```python answer
import math

PIECES = ['the pump on line two was replaced in march by the night shift',
          'the canteen opens at noon and closes at two',
          'the pump needs new oil every three months',
          'visitors park behind the hall']
QUESTIONS = [('when does the pump need oil', 2), ('who replaced the pump', 0),
             ('when does it close', 1), ('where do visitors park', 3),
             ('which line was replaced', 0), ('when does the canteen open', 1),
             ('where can a visitor go', 3), ('how many months', 2),
             ('where do guests leave cars', 3)]


def weight(word):
    have = sum(word in piece.split() for piece in PIECES)
    return math.log(len(PIECES) / have) if have else 0.0


def score(question, piece):
    return sum(weight(word) for word in set(question.split()) & set(piece.split()))


def best(question, k):
    return sorted(PIECES, key=lambda piece: -score(question, piece))[:k]


def found(questions, k):
    return sum(PIECES[right] in best(question, k) for question, right in questions) / len(questions)
```

## Closes is close
Now the measure can tell whether a change helps. Two of the misses were the same word in another form. Cut both down to a **stem**: here, a word of more than three letters that ends in `s` loses the `s`. So `closes` is `close`, and `is` stays `is`.

It is crude, and it is a start. Change it, and count again.

> **Then.** Write `stem(word)` and `words(text)`, the set of the stems of a text, and see the count go up.

```python start stems.py on
def stem(word):
    return ''  # placeholder: replace this line


def words(text):
    return set()  # placeholder: replace this line


def weight(word):
    have = sum(word in words(piece) for piece in PIECES)
    return math.log(len(PIECES) / have) if have else 0.0


def score(question, piece):
    return sum(weight(word) for word in words(question) & words(piece))


for question, right in QUESTIONS:
    print('found ' if PIECES[right] in best(question, 1) else 'missed', question)
print('found first:', found(QUESTIONS, 1))
```
```python tests
check('closes is close', lambda: stem('closes'), 'close')
check('a short word keeps its s', lambda: (stem('is'), stem('was')), ('is', 'was'))
check('four letters are more than three', lambda: stem('cars'), 'car')
check('a word with no s stays', lambda: stem('pump'), 'pump')
check('it loses one s, and no more', lambda: stem('glass'), 'glas')
check('the stems of a text', lambda: words('the visitors park'), {'the', 'visitor', 'park'})
check('it found more', lambda: found(QUESTIONS, 1), 8 / 9)
check('and not the guests', lambda: PIECES[3] in best('where do guests leave cars', 1), False)
```
```done
Eight of nine, and the measure says so. No stem finds the guests: they share no word with the visitors, only a meaning. That needs embeddings, and good retrieval does both.
```
```python answer
import math

PIECES = ['the pump on line two was replaced in march by the night shift',
          'the canteen opens at noon and closes at two',
          'the pump needs new oil every three months',
          'visitors park behind the hall']
QUESTIONS = [('when does the pump need oil', 2), ('who replaced the pump', 0),
             ('when does it close', 1), ('where do visitors park', 3),
             ('which line was replaced', 0), ('when does the canteen open', 1),
             ('where can a visitor go', 3), ('how many months', 2),
             ('where do guests leave cars', 3)]


def stem(word):
    return word[:-1] if len(word) > 3 and word.endswith('s') else word


def words(text):
    return {stem(word) for word in text.split()}


def weight(word):
    have = sum(word in words(piece) for piece in PIECES)
    return math.log(len(PIECES) / have) if have else 0.0


def score(question, piece):
    return sum(weight(word) for word in words(question) & words(piece))


def best(question, k):
    return sorted(PIECES, key=lambda piece: -score(question, piece))[:k]


def found(questions, k):
    return sum(PIECES[right] in best(question, k) for question, right in questions) / len(questions)
```
```python fails every-s-at-the-end
import math

PIECES = ['the pump on line two was replaced in march by the night shift',
          'the canteen opens at noon and closes at two',
          'the pump needs new oil every three months',
          'visitors park behind the hall']
QUESTIONS = [('when does the pump need oil', 2), ('who replaced the pump', 0),
             ('when does it close', 1), ('where do visitors park', 3),
             ('which line was replaced', 0), ('when does the canteen open', 1),
             ('where can a visitor go', 3), ('how many months', 2),
             ('where do guests leave cars', 3)]


def stem(word):
    return word.rstrip('s') if len(word) > 3 else word


def words(text):
    return {stem(word) for word in text.split()}


def weight(word):
    have = sum(word in words(piece) for piece in PIECES)
    return math.log(len(PIECES) / have) if have else 0.0


def score(question, piece):
    return sum(weight(word) for word in words(question) & words(piece))


def best(question, k):
    return sorted(PIECES, key=lambda piece: -score(question, piece))[:k]


def found(questions, k):
    return sum(PIECES[right] in best(question, k) for question, right in questions) / len(questions)
```

# Hands for the model
## The loop
A model only writes text. An **agent** is a loop around it: when the text says "use this tool", the program does so, adds the answer to the conversation, and asks the model again.

That is the whole secret. Three things matter:

- The model sees **everything so far** each time, tool answers included.
- A mistake of a tool goes back to it as text, so that it can do better.
- There is a limit to the rounds.

```diagram
title: The loop: the model is asked with all the talk so far, until it answers or the rounds run out
ask(Ask the model, with the whole talk):::0 --> said{Does it say USE?}:::2
said -- yes --> tool(Run the tool):::1
tool -- GOT and its answer, or its error --> ask
said -- no --> answer[That is the answer]:::3
ask -.-> stop[Too many rounds: stop]:::7
```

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
        # a tool? run it, and append 'GOT ' and its answer. Or 'GOT error: ' and why not:
        # whatever goes wrong, from reading the line to running the tool, must not break the loop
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
bare = []
def mumbles(talk):
    bare.append(talk[-1])
    return 'USE ' if len(bare) == 1 else 'Sorry.'
check('so does a bare "USE " that names no tool, and it says why not', lambda: (agent('x', mumbles), bare[-1].startswith('GOT error: ') and bare[-1][11:].strip() != ''), ('Sorry.', True))
sizes = []
check('each time the model sees the whole talk so far: 1 line, then 3, then 5', lambda: (agent('x', lambda talk: sizes.append(len(talk)) or model(talk)), sizes)[1], [1, 3, 5])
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
        try:
            _, name, *words = said.split()
            talk.append('GOT ' + TOOLS[name](*words))
        except Exception as wrong:
            talk.append(f'GOT error: {type(wrong).__name__} {wrong}')
    return 'It took too many steps.'
```
```python answer in-the-errors-own-words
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
        try:
            parts = said.split()
            talk.append('GOT ' + TOOLS[parts[1]](*parts[2:]))
        except Exception as wrong:
            talk.append('GOT error: ' + str(wrong))
    return 'It took too many steps.'
```
```python fails forgets-the-talk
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
        if not said.startswith('USE '):
            return said
        try:
            _, name, *words = said.split()
            talk = ['GOT ' + TOOLS[name](*words)]
        except Exception as wrong:
            talk = [f'GOT error: {type(wrong).__name__} {wrong}']
    return 'It took too many steps.'
```

## Trace the talk
The loop asks the model three times, and each time shows it the whole talk so far. Before you run it, follow it on paper: what does the talk hold at the end, line by line, from `ASKED` to the answer?

The program shows the real talk once `BY_HAND` holds yours.

> **Then.** Write the whole talk at the end, as a list of its lines, in `BY_HAND`.

```python start talk.py on
# The talk at the end, for 'How much do four crates weigh?', as you traced it.
BY_HAND = []

if BY_HAND:
    seen = []
    agent('How much do four crates weigh?', lambda talk: seen.append(list(talk)) or model(talk))
    for line in seen[-1]:
        print('   ', line)
    print('    and last, what it answers')
```
```python tests
seen = []
said = agent('How much do four crates weigh?', lambda talk: seen.append(list(talk)) or model(talk))
check('written down', lambda: len(BY_HAND) > 0)
check('it begins with the question', lambda: BY_HAND[0], 'ASKED How much do four crates weigh?')
check('it ends with the answer', lambda: BY_HAND[-1], said)
check('line by line', lambda: BY_HAND, seen[-1] + [said])
```
```done
Six lines: the question, two calls, two answers of tools and the answer. The model saw all of it each time, and that is why a long run of an agent costs more and more.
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
        try:
            _, name, *words = said.split()
            talk.append('GOT ' + TOOLS[name](*words))
        except Exception as wrong:
            talk.append(f'GOT error: {type(wrong).__name__} {wrong}')
    return 'It took too many steps.'


BY_HAND = ['ASKED How much do four crates weigh?', 'USE look crate', 'GOT 12', 'USE times 12 4',
           'GOT 48', 'Four crates weigh 48 kilos.']
```

## Not every tool
An agent that may run any tool may run one it should not. So give the loop a list of the tools it may use. A call of any other is not run, and goes back to the model as `GOT error: not allowed`, so that it can do something else.

Where no list is given, every tool may be used, as before.

> **Then.** Give `agent` a fourth argument, `allowed`, with `None` as its default, and keep every tool that is not in it from running.

```python start allowed.py on
done = []
TOOLS['delete'] = lambda what: done.append(what) or 'deleted ' + what


def reckless(talk):
    return 'USE delete everything' if len(talk) == 1 else 'Finished: ' + talk[-1]


print(agent('tidy up', reckless, allowed=('look', 'times')))
print('what was deleted:', done)
```
```python tests
done = []
TOOLS['delete'] = lambda what: done.append(what) or 'deleted ' + what
reckless = lambda talk: 'USE delete everything' if len(talk) == 1 else 'Finished: ' + talk[-1]
check('a tool not allowed is not run', lambda: (agent('tidy up', reckless, allowed=('look',)), done), ('Finished: GOT error: not allowed', []))
check('nothing allowed, nothing run', lambda: (agent('tidy up', reckless, allowed=()), done), ('Finished: GOT error: not allowed', []))
check('one that is allowed is run', lambda: agent('tidy up', reckless, allowed=('delete',)), 'Finished: GOT deleted everything')
check('with no list, every tool', lambda: agent('How much do four crates weigh?'), 'Four crates weigh 48 kilos.')
check('the crates, with what they need', lambda: agent('How much do four crates weigh?', allowed=('look', 'times')), 'Four crates weigh 48 kilos.')
check('a bare "USE " still goes back to it as an error', lambda: agent('x', lambda talk: 'USE ' if len(talk) == 1 else talk[-1], allowed=('look',)).startswith('GOT error: '))
```
```done
The list is kept by the loop, not by the model: whatever the model writes, a tool not on it never runs. Coding agents ask a person before a tool that is not on their list.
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


def agent(question, model=model, limit=6, allowed=None):
    talk = ['ASKED ' + question]
    for _ in range(limit):
        said = model(talk)
        talk.append(said)
        if not said.startswith('USE '):
            return said
        try:
            _, name, *words = said.split()
            if allowed is not None and name not in allowed:
                talk.append('GOT error: not allowed')
                continue
            talk.append('GOT ' + TOOLS[name](*words))
        except Exception as wrong:
            talk.append(f'GOT error: {type(wrong).__name__} {wrong}')
    return 'It took too many steps.'
```
```python answer in-the-errors-own-words
def model(talk):
    last = talk[-1]
    if last.startswith('ASKED'):
        return 'USE look crate'
    if last == 'GOT 12':
        return 'USE times 12 4'
    return 'Four crates weigh ' + last.removeprefix('GOT ') + ' kilos.'


TOOLS = {'look': lambda what: {'crate': '12'}[what],
         'times': lambda a, b: str(int(a) * int(b))}


def agent(question, model=model, limit=6, allowed=None):
    talk = ['ASKED ' + question]
    for _ in range(limit):
        said = model(talk)
        talk.append(said)
        if not said.startswith('USE '):
            return said
        try:
            parts = said.split()
            if allowed is None or parts[1] in allowed:
                talk.append('GOT ' + TOOLS[parts[1]](*parts[2:]))
            else:
                talk.append('GOT error: not allowed')
        except Exception as wrong:
            talk.append('GOT error: ' + str(wrong))
    return 'It took too many steps.'
```

# Teach it a little more
## LoRA
You want a large model to learn one new thing. Correcting all its weights takes far more memory than running it.

**LoRA** leaves the table W as it is, and learns a **small change** beside it: two thin tables, `B` (width × r) and `A` (r × width). What is used is `W + B·A`. With r = 8 or so that is a few thousandths of the numbers.

`B·A` is a table as large as W: in row i and column j stands the dot product of row i of B and column j of A.

B begins as zeros, so at first nothing is changed. At the end the two can be multiplied out and added to W, and it costs nothing more to run.

![W is kept as it is; the change beside it, B times A, is as large as W and made of only a tall thin B and a wide thin A](figures/lora.svg)

**In practice.** LoRA is a common way to teach an open model one task cheaply. One model can keep many such changes, swapped as needed.

> **Try it.** Write `share(width, r)`, how many numbers are learned compared with W, and `merged(W, B, A)`.

```python start lora.py
def share(width, r):
    return 1.0  # placeholder: replace this line


def merged(W, B, A):
    return [[0, 0], [0, 0]]  # placeholder: replace this line


print(f'{share(4096, 8):.2%} of the numbers')
print(merged([[1, 0], [0, 1]], [[1], [2]], [[3, 4]]))
```
```python tests
check('4096 wide, r = 8', lambda: share(4096, 8), 0.00390625)
check('added in', lambda: merged([[1, 0], [0, 1]], [[1], [2]], [[3, 4]]), [[4, 4], [6, 9]])
check('r = 2: every column of B counts, with its row of A', lambda: merged([[0, 0], [0, 0]], [[1, 2], [3, 4]], [[5, 6], [7, 8]]), [[19, 22], [43, 50]])
check('B of zeros changes nothing', lambda: merged([[5, 6]], [[0]], [[7, 8]]), [[5, 6]])
_kept = [[5, 6]]
check('and W itself is left as it was', lambda: (merged(_kept, [[1]], [[7, 8]]), _kept)[1], [[5, 6]])
```
```done
One large model, and a small change for each task, taken off and put on in a moment.
```
```python answer
def share(width, r):
    return 2 * width * r / (width * width)


def merged(W, B, A):
    return [[w + sum(b * A[k][j] for k, b in enumerate(B[i])) for j, w in enumerate(row)]
            for i, row in enumerate(W)]
```
```python fails the-first-column-only
def share(width, r):
    return 2 * width * r / (width * width)


def merged(W, B, A):
    return [[w + B[i][0] * A[0][j] for j, w in enumerate(row)] for i, row in enumerate(W)]
```
```python fails writes-into-W
def share(width, r):
    return 2 * width * r / (width * width)


def merged(W, B, A):
    for i, row in enumerate(W):
        for j in range(len(row)):
            row[j] += sum(b * A[k][j] for k, b in enumerate(B[i]))
    return W
```

## What one column can do
With r = 1, B is one column and A is one row. Then every row of `B·A` is the row of A, made larger or smaller by a number of B. So some changes it can make, and some it cannot. The least r that can make a change is the **rank** of that change. Where a small r is enough, it is of **low rank**.

Here are two tables you might want W to become. One of them no B and A of r = 1 can make.

> **Then.** Say in `CANNOT` which one cannot be made, and find a B and an A that make the other.

```python start rank.py on
W = [[1, 0], [0, 1]]
FIRST = [[3, 6], [1, 4]]
SECOND = [[2, 0], [0, 2]]

# r = 1: B is one column, and A is one row.
B = [[0], [0]]
A = [[0, 0]]
# 'first' or 'second': the one that no B and A of r = 1 can make.
CANNOT = None

print('W + B·A is', merged(W, B, A))
```
```python tests
check('B is one column', lambda: [len(row) for row in B], [1, 1])
check('A is one row', lambda: [len(row) for row in A], [2])
check('which cannot be made', lambda: CANNOT, 'second')
check('B and A make the other', lambda: merged(W, B, A), FIRST)
```
```done
The change to the first is two rows, one twice the other: one column and one row are enough. The second needs two rows that are not alike, so r = 2. LoRA bets that what a task needs changed is of low rank, and it mostly is.
```
```python answer
def share(width, r):
    return 2 * width * r / (width * width)


def merged(W, B, A):
    return [[w + sum(b * A[k][j] for k, b in enumerate(B[i])) for j, w in enumerate(row)]
            for i, row in enumerate(W)]


W = [[1, 0], [0, 1]]
FIRST = [[3, 6], [1, 4]]
SECOND = [[2, 0], [0, 2]]
B = [[2], [1]]
A = [[1, 3]]
CANNOT = 'second'
```

# Is it any good?
## The bootstrap
"It seems better" is no measure. Write down questions with answers **before** you change anything, and count.

And then: 43 of 50 is better than 40 of 50, isn't it? It may well be chance. Draw 50 answers out of your 50 at random, with some twice, and count again. Do that a thousand times. The middle 95 in a hundred of the counts show how far your number may swing. This is the **bootstrap**.

`swing` gives the two ends of that middle 95 in 100. It is no wall: 5 counts in 100 fall outside it.

```sim
// The bootstrap: each step draws the answers again, as many as there are, some twice, and adds the share right to the pile.
// Watch the pile take its shape, and the marks of its middle 95 in a hundred settle. More questions, and the pile grows narrow.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'questions', kind: 'number', default: 50, range: [20, 400, 10], says: 'How many questions the test has' },
          { name: 'right', kind: 'number', default: 0.8, range: [0.5, 0.95], says: 'The share it got right' },
        ],
        measures: [{ name: 'draws' }, { name: 'swing' }],
      },
      init(params, seed) {
        const n = params.questions;
        const right = Math.round(n * params.right);
        return { n, right, shares: [], random: seed };
      },
      step(state) {
        let random = state.random;
        const drawnShares = [];
        for (let k = 0; k < 10; k += 1) {
          let got = 0;
          for (let q = 0; q < state.n; q += 1) {
            const [r, next] = drawn(random);
            random = next;
            if (Math.floor(r * state.n) < state.right) got += 1;
          }
          drawnShares.push(got / state.n);
        }
        return { ...state, shares: [...state.shares, ...drawnShares], random };
      },
      measures(state) {
        if (state.shares.length < 10) return { draws: state.shares.length, swing: 0 };
        const sorted = [...state.shares].sort((a, b) => a - b);
        const low = sorted[Math.floor(sorted.length * 0.025)];
        const high = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.975))];
        return { draws: state.shares.length, swing: high - low };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line over the picture goes in two, and the picture leaves room for both.
        const head = view.width < 400 ? 17 : 0;
        const bins = 40;
        const counts = new Array(bins).fill(0);
        for (const one of state.shares) counts[Math.min(bins - 1, Math.floor(one * bins))] += 1;
        const most = Math.max(1, ...counts);
        const wide = (view.width - 40) / bins;
        const floor = view.height - 50;
        counts.forEach((one, at) => {
          c.fillStyle = view.look.inks[0];
          const tall = ((floor - 40 - head) * one) / most;
          c.fillRect(20 + at * wide + 1, floor - tall, wide - 2, tall);
        });
        c.font = '13px sans-serif';
        c.fillStyle = view.look.dim;
        for (const mark of [0, 0.5, 1]) c.fillText(String(mark), 20 + mark * (view.width - 40) - 6, floor + 18);
        const share = state.right / state.n;
        c.fillStyle = view.look.accent;
        c.fillRect(20 + share * (view.width - 40) - 1, 30 + head, 2, floor - 30 - head);
        if (state.shares.length >= 10) {
          const sorted = [...state.shares].sort((a, b) => a - b);
          const low = sorted[Math.floor(sorted.length * 0.025)];
          const high = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.975))];
          c.fillStyle = view.look.tints.orange;
          for (const end of [low, high]) c.fillRect(20 + end * (view.width - 40) - 1, 30 + head, 2, floor - 30 - head);
          c.fillStyle = view.look.ink;
          const said = `${state.shares.length} draws, the middle 95 in a hundred\nfrom ${low.toFixed(2)} to ${high.toFixed(2)}`;
          (head ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 20, 20 + 17 * at));
        }
      },
      says: (state) => `${state.shares.length} draws of ${state.n} questions.`,
    },
  },
  { title: 'The bootstrap', steps: 100, rate: 10, charts: ['swing'] },
);
```

**In practice.** Scores on shared test sets are often given to the decimal, yet a test of a few hundred questions can swing by several points by chance alone. Before you trust that a change helped, see whether the difference is larger than that swing.

> **Try it.** Write `swing(right)`: the lowest and highest share of that middle part, for a list of 0 and 1.

```python start good.py
import random


def swing(right, tries=1000):
    random.seed(0)
    return 0.0, 1.0


old = [1] * 40 + [0] * 10
new = [1] * 43 + [0] * 7
print('old', sum(old) / 50,
      '| the middle 95 in 100 of the counts lie from %.2f to %.2f' % swing(old))
print('new', sum(new) / 50,
      '| the middle 95 in 100 of the counts lie from %.2f to %.2f' % swing(new))
```
```python tests
low, high = swing([1] * 40 + [0] * 10)
check('40 of 50: the low end', lambda: 0.64 <= low <= 0.72)
check('and the high end', lambda: 0.88 <= high <= 0.94)
check('all right leaves no swing', lambda: swing([1] * 50), (1.0, 1.0))
c, d = swing([1] * 160 + [0] * 40)
check('160 of 200: the ends of the middle 95 in 100 lie 0.1 to 0.13 apart', lambda: 0.1 <= round(d - c, 6) <= 0.13)
a, b = swing([1] * 1600 + [0] * 400, 300)
check('with 2000 questions it is narrow', lambda: b - a < 0.05)
```
```done
The two ranges overlap. That alone does not say the new one is no better: both runs answered the same questions, and the next steps put that to use.
```
```python answer
import random


def swing(right, tries=1000):
    random.seed(0)
    shares = sorted(sum(random.choices(right, k=len(right))) / len(right) for _ in range(tries))
    return shares[int(tries * 0.025)], shares[int(tries * 0.975)]
```
```python answer drawn-one-by-one
import random


def swing(right, tries=1000):
    random.seed(0)
    shares = sorted(sum(random.choice(right) for _ in right) / len(right) for _ in range(tries))
    out = tries // 40
    return shares[out], shares[-1 - out]
```
```python fails middle-90
import random


def swing(right, tries=1000):
    random.seed(0)
    shares = sorted(sum(random.choices(right, k=len(right))) / len(right) for _ in range(tries))
    return shares[int(tries * 0.05)], shares[int(tries * 0.95)]
```

## Better, on the same questions
Two ranges that overlap are not yet the answer. Both models answered the **same** 50 questions, so draw the questions, not the answers: one draw, and both are counted on it. Then see how often the new one comes out ahead.

A question both got right, or both wrong, says nothing of which is better. Only the questions where they differ count.

The new one gained five questions and lost two. In how many draws of a hundred will it come out ahead? Decide, then run.

> **Then.** Write `ahead(old, new)`: the share of the draws of the questions in which `new` gets more right than `old`.

```python start paired.py on
OLD = [1] * 40 + [0] * 10
NEW = [1] * 38 + [0] * 2 + [1] * 5 + [0] * 5


def ahead(old, new, tries=1000):
    random.seed(0)
    return 0.0


print('the new one is ahead in', ahead(OLD, NEW), 'of the draws')
print('with five gained and none lost:', ahead(OLD, [1] * 45 + [0] * 5))
```
```python tests
OLD = [1] * 40 + [0] * 10
NEW = [1] * 38 + [0] * 2 + [1] * 5 + [0] * 5
check('the same model is never ahead of itself', lambda: ahead(OLD, OLD), 0.0)
check('all right against 40 of 50', lambda: ahead(OLD, [1] * 50), 1.0)
check('five gained and two lost', lambda: 0.75 <= ahead(OLD, NEW) <= 0.9)
check('five gained and none lost', lambda: ahead(OLD, [1] * 45 + [0] * 5) > 0.97)
check('the other way round', lambda: ahead(NEW, OLD) < 0.15)
```
```done
About 83 in a hundred: often, and not enough to be sure. With none lost it would be nearly always. What counts is the questions on which they differ, and here there were only seven.
```
```python answer
import random


def swing(right, tries=1000):
    random.seed(0)
    shares = sorted(sum(random.choices(right, k=len(right))) / len(right) for _ in range(tries))
    return shares[int(tries * 0.025)], shares[int(tries * 0.975)]


def ahead(old, new, tries=1000):
    random.seed(0)
    won = 0
    for _ in range(tries):
        picks = random.choices(range(len(old)), k=len(old))
        won += sum(new[i] for i in picks) > sum(old[i] for i in picks)
    return won / tries
```

## A coin for each question
A change, and 40 of 50 right become 46. The two ranges overlap, so nothing is shown? But a range looks at each run alone, and these two answered the same questions.

So pair them. Count only the questions where they differ: `fixed`, wrong before and right now, and `broken`, the other way.

Had the change done nothing, each of those would have fallen either way, as a flipped coin does. Go through every way that many coins can fall: in what share do heads and tails come at least as far apart as `fixed` and `broken`? A small share says chance alone seldom does as much. This is the **sign test**.

Is 3 fixed and none broken enough? Decide, then run.

> **Then.** Write `differ(old, new)`, giving `fixed` and `broken`, and `coin(fixed, broken)`, that share.

```python start coin.py on
# product((0, 1), repeat=3) goes through every way that 3 coins can fall
from itertools import product

BEFORE = [1] * 40 + [0] * 10              # the same 50 questions, in the same order
AFTER = [1] * 46 + [0] * 4


def differ(old, new):
    """How many went from wrong to right, and how many from right to wrong."""
    return 0, 0


def coin(fixed, broken):
    """Of every way fixed + broken coins can fall, the share with heads and tails
    as far apart as fixed and broken, or further."""
    return 1.0


print('before | the middle 95 in 100 of the counts lie from %.2f to %.2f' % swing(BEFORE))
print('after  | the middle 95 in 100 of the counts lie from %.2f to %.2f' % swing(AFTER))
for fixed, broken in (differ(BEFORE, AFTER), (3, 0), (8, 5)):
    print(fixed, 'fixed and', broken, 'broken: coins come as far apart in',
          round(coin(fixed, broken), 3), 'of the ways')
```
```python tests
check('the two ranges overlap', lambda: swing(BEFORE)[1] > swing(AFTER)[0], True)
check('40 against 46: 6 fixed and 0 broken', lambda: differ(BEFORE, AFTER), (6, 0))
check('fixed and broken are told apart', lambda: differ([1, 0, 0, 1, 0], [0, 1, 1, 1, 0]), (2, 1))
check('3 fixed and 0 broken: 0.25', lambda: round(coin(3, 0), 2), 0.25)
check('8 fixed and 5 broken: 0.58', lambda: round(coin(8, 5), 2), 0.58)
check('6 fixed and 0 broken: 0.031', lambda: round(coin(6, 0), 3), 0.031)
check('5 fixed and 8 broken are as far apart', lambda: coin(5, 8), coin(8, 5))
check('where nothing differs, every way is as far apart', lambda: coin(0, 0), 1.0)
```
```done
Coins come as far apart as 3 and 0 in a quarter of the ways, and as 8 and 5 in more than half: neither is enough. As 6 and 0, in 0.031 of them, three in a hundred. The ranges overlap, and still the paired test gives evidence of improvement. Overlap does not settle it; the pairs do.
```
```python answer
import random
from itertools import product


def swing(right, tries=1000):
    random.seed(0)
    shares = sorted(sum(random.choices(right, k=len(right))) / len(right) for _ in range(tries))
    return shares[int(tries * 0.025)], shares[int(tries * 0.975)]


def differ(old, new):
    fixed = sum(a == 0 and b == 1 for a, b in zip(old, new))
    broken = sum(a == 1 and b == 0 for a, b in zip(old, new))
    return fixed, broken


def coin(fixed, broken):
    ways = list(product((0, 1), repeat=fixed + broken))
    apart = abs(fixed - broken)
    return sum(abs(sum(way) - (len(way) - sum(way))) >= apart for way in ways) / len(ways)


BEFORE = [1] * 40 + [0] * 10
AFTER = [1] * 46 + [0] * 4
```
```python answer with-a-swing-drawn-one-by-one
import random
from itertools import product


def swing(right, tries=1000):
    random.seed(0)
    shares = sorted(sum(random.choice(right) for _ in right) / len(right) for _ in range(tries))
    out = tries // 40
    return shares[out], shares[-1 - out]


def differ(old, new):
    fixed = sum(a == 0 and b == 1 for a, b in zip(old, new))
    broken = sum(a == 1 and b == 0 for a, b in zip(old, new))
    return fixed, broken


def coin(fixed, broken):
    ways = list(product((0, 1), repeat=fixed + broken))
    apart = abs(fixed - broken)
    return sum(abs(sum(way) - (len(way) - sum(way))) >= apart for way in ways) / len(ways)


BEFORE = [1] * 40 + [0] * 10
AFTER = [1] * 46 + [0] * 4
```

## How many questions?
The swing gets narrower as the questions grow in number, but slowly. Here every model gets 4 in 5 right, and the test is 50, 100 or more questions long.

To make the swing half as wide, how many times as many questions does it take? Decide, then run.

> **Then.** Write `enough(most)`: the fewest questions of `SIZES` whose swing is no wider than `most`, or `None`.

```python start enough.py on
SIZES = [50, 100, 200, 400, 800, 1600, 3200]


def width(n):
    low, high = swing([1] * (n * 4 // 5) + [0] * (n // 5))
    return high - low


def enough(most):
    return SIZES[0]


for n in SIZES:
    print('@line swing', n, width(n))
print('no wider than 5 in a hundred takes', enough(0.05), 'questions')
```
```python tests
check('a wide swing is cheap', lambda: enough(0.25), 50)
check('a tenth', lambda: enough(0.1), 400)
check('six in a hundred', lambda: enough(0.06), 800)
check('four and a half', lambda: enough(0.045), 1600)
check('too narrow for any of them', lambda: enough(0.01), None)
check('a swing just as wide as `most` is no wider', lambda: enough(width(50)), 50)
```
```done
Four times the questions for half the swing: it narrows by the square root. To show a gain of 2 in a hundred from the two swings alone takes thousands of questions. Asking both models the same ones, and counting where they differ, can take far fewer.
```
```python answer
import random

SIZES = [50, 100, 200, 400, 800, 1600, 3200]


def swing(right, tries=1000):
    random.seed(0)
    shares = sorted(sum(random.choices(right, k=len(right))) / len(right) for _ in range(tries))
    return shares[int(tries * 0.025)], shares[int(tries * 0.975)]


def width(n):
    low, high = swing([1] * (n * 4 // 5) + [0] * (n // 5))
    return high - low


def enough(most):
    for n in SIZES:
        if width(n) <= most:
            return n
    return None
```
