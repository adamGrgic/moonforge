workspace: papers | The papers that led to language models
project: paper1 | 1 · Information and the first networks

# Shannon measures information
## Bits
Twenty-two papers, roughly by date. Before them you need Python, Neural networks, Language models, some Linear algebra and, for one lesson, CUDA.

**When and where:** 1948, Bell Telephone Laboratories. **Who:** Claude Shannon.

**The problem:** how much can a noisy wire carry? First, measure what a message holds.

**What changed:** a message is one choice among those possible: the less likely, the more it tells. A letter with chance `p` carries `-log2(p)` **bits**. Their average is the **entropy**, `H = -Σ p · log2(p)`, where Σ means: add over all the letters. Shannon tried it on English: letters all alike, then as often as English uses each. The model nearer to English is less surprised by it.

| A coin's chance of heads | Its entropy, in bits a toss |
|---:|---:|
| 0 | 0 |
| 0.1 | 0.469 |
| 0.25 | 0.811 |
| 0.5 | 1 |
| 0.75 | 0.811 |
| 0.9 | 0.469 |
| 1 | 0 |

**The paper:** [*A Mathematical Theory of Communication*](https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf), 1948. **Rests on:** Language models, part 1.

**In practice.** Language models are still scored by their surprise at real text. The number often given is **perplexity**: 2 raised to the average bits a token, a piece of a word. A perplexity of 8 is 3 bits, as unsure as a fair choice among 8.

> **Try it.** Write `chances(text)`, each letter's share of the text, and `entropy(p)`.

```python start entropy.py
import math
import random

# A sentence from the first page of the paper.
TEXT = ('the fundamental problem of communication is that of reproducing at one point '
        'either exactly or approximately a message selected at another point')
LETTERS = 'abcdefghijklmnopqrstuvwxyz '


def chances(text):
    """Each letter of the text (the space is one too) with its share of it: {'a': 0.07, ...}."""
    return {}


def entropy(p):
    """Bits a letter, on average: the sum of -p * log2(p) over the chances in p."""
    # a letter with chance 0 adds nothing to the sum, and log2(0) is an error
    return 0.0


alike = {letter: 1 / 27 for letter in LETTERS}
random.seed(1948)
for name, p in [('all alike', alike), ('as often as in the text', chances(TEXT) or alike)]:
    written = ''.join(random.choices(list(p), weights=list(p.values()), k=50))
    print(f'{entropy(p):.2f} bits a letter, {name}: {written}')
```
```python tests
check('a fair coin is one bit', lambda: entropy({'heads': 0.5, 'tails': 0.5}), 1.0)
check('a sure thing tells nothing', lambda: abs(entropy({'a': 1.0})), 0.0)
check('one in four, three in four', lambda: round(entropy({'a': 0.25, 'b': 0.75}), 4), 0.8113)
check('27 alike', lambda: round(entropy(alike), 3), 4.755)
check('a letter that never comes adds nothing', lambda: entropy({'a': 0.5, 'b': 0.5, 'c': 0.0}), 1.0)
check('the shares of a text', lambda: {letter: share for letter, share in chances('abba a').items() if share}, {'a': 3 / 6, 'b': 2 / 6, ' ': 1 / 6})
check('the sentence, below 27 alike', lambda: round(entropy(chances(TEXT)), 2), 4.03)
```
```done
A model of text is a list of chances. How surprised it is by real text, counted in these bits, is one way to score a language model. What this shows: the measure itself, on chances counted from one sentence. It is no model of English, and it looks at one letter at a time.
```
```python answer
import math

TEXT = ('the fundamental problem of communication is that of reproducing at one point '
        'either exactly or approximately a message selected at another point')
LETTERS = 'abcdefghijklmnopqrstuvwxyz '


def chances(text):
    return {letter: text.count(letter) / len(text) for letter in set(text)}


def entropy(p):
    return -sum(one * math.log2(one) for one in p.values() if one > 0)


alike = {letter: 1 / 27 for letter in LETTERS}
```

## A model's score
A model gives each letter a chance. Its surprise at a real text, in bits a letter, is `-log2` of the chance it gave each letter that came, averaged over the text. Lower is better.

Chances counted from the text itself score exactly its entropy, and no model that gives each letter one fixed chance scores lower on that text. A letter the model gave no chance at all costs it endless bits.

> **Then.** Write `bits(text, p)`: the surprise of the model `p` at `text`, in bits a letter.

```python start bits.py on
OTHER = 'a message is one choice among those possible'


def bits(text, p):
    """The surprise of the model p at the text: -log2 of the chance p gives each letter of the
    text, added up and divided by how many letters it has. A letter that p gives no chance, or
    does not name, costs math.inf."""
    return 0.0


for name, p in [('all alike', alike), ('counted from the sentence itself', chances(TEXT)),
                ('counted from the sentence and another', chances(TEXT + ' ' + OTHER)),
                ('counted from the other alone', chances(OTHER))]:
    print(f'{bits(TEXT, p):.2f} bits a letter of the sentence, {name}')
```
```python tests
check('a fair coin, a bit a toss', lambda: bits('htth', {'h': 0.5, 't': 0.5}), 1.0)
check('one in four, then three in four', lambda: round(bits('ab', {'a': 0.25, 'b': 0.75}), 4), 1.2075)
check('a model that is sure and right is never surprised', lambda: abs(bits('aaa', {'a': 1.0})), 0.0)
check('a letter it gives no chance costs endless bits', lambda: bits('ab', {'a': 1.0, 'b': 0.0}) == math.inf)
check('and so does a letter it does not name', lambda: bits('ab', {'a': 1.0}) == math.inf)
check('the sentence, 27 alike', lambda: round(bits(TEXT, alike), 3), 4.755)
check('counted from the sentence itself, it scores the entropy', lambda: bits(TEXT, chances(TEXT)), entropy(chances(TEXT)))
check('counted from more text, it scores more', lambda: bits(TEXT, chances(TEXT + ' ' + OTHER)) > entropy(chances(TEXT)))
```
```done
The same sum scores a language model today, on tokens in place of letters: the fewer its bits, the less real text surprises it. What this shows: models scored on one sentence. All but the first were counted from a sentence or two, and none of them is a model of English.
```
```python answer
import math

TEXT = ('the fundamental problem of communication is that of reproducing at one point '
        'either exactly or approximately a message selected at another point')
LETTERS = 'abcdefghijklmnopqrstuvwxyz '


def chances(text):
    return {letter: text.count(letter) / len(text) for letter in set(text)}


def entropy(p):
    return -sum(one * math.log2(one) for one in p.values() if one > 0)


alike = {letter: 1 / 27 for letter in LETTERS}
OTHER = 'a message is one choice among those possible'


def bits(text, p):
    if any(not p.get(letter) for letter in text):
        return math.inf
    return -sum(math.log2(p[letter]) for letter in text) / len(text)
```

# A neuron as a threshold, and the perceptron
## Thresholds
**When and where:** 1943, Chicago; 1958, Buffalo, New York. **Who:** Warren McCulloch and Walter Pitts; Frank Rosenblatt.

**The problem:** can something built of nerve cells compute? And can it learn?

**What changed:** McCulloch and Pitts drew a neuron as a **threshold**: it fires when enough inputs do. Nets of them, wired by hand, work out any logic. Rosenblatt's **perceptron** learns its weights. In the rule he came to, each moves by the error times its input. In 1969 Marvin Minsky and Seymour Papert showed what one neuron never learns, XOR among them.

**The papers:** [*A Logical Calculus of the Ideas Immanent in Nervous Activity*](https://www.cs.cmu.edu/~./epxing/Class/10715/reading/McCulloch.and.Pitts.pdf), 1943; [*The Perceptron: A Probabilistic Model for Information Storage and Organization in the Brain*](https://pubmed.ncbi.nlm.nih.gov/13602029/), 1958. **Rests on:** Neural networks, part 1.

**In practice.** A weighted sum against a threshold is still in use as a simple classifier. The library scikit-learn has a class called `Perceptron`, and **logistic regression** is the same sum with a smooth step in place of the sharp one.

> **Try it.** Write the rule in `learn`. Which of AND, OR and XOR does it come to say?

```python start perceptron.py
AND = [((0, 0), 0), ((0, 1), 0), ((1, 0), 0), ((1, 1), 1)]
OR = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 1)]
XOR = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)]
# A run that fails proves nothing. The four corners do. For XOR a neuron would need
#   (0, 0) off:  b <= 0              (1, 1) off:  w[0] + w[1] + b <= 0
#   (0, 1) on:   w[1] + b > 0        (1, 0) on:   w[0] + b > 0
# Add the two that are off: w[0] + w[1] + 2 * b <= 0. Add the two that are on: the same sum is
# above 0. No weights do both, so no one line parts the corners.


def fires(w, b, x):
    """A neuron as a threshold: 1 where its weighted inputs pass it, else 0."""
    return 1 if w[0] * x[0] + w[1] * x[1] + b > 0 else 0


def learn(data, rounds=25):
    """The perceptron's rule. Gives the weights, the bias, and how many were wrong each round."""
    w, b = [0.0, 0.0], 0.0
    wrong = []
    for _ in range(rounds):
        missed = 0
        for x, want in data:
            error = want - fires(w, b, x)
            missed += abs(error)
            # move each weight by error times its input, and the bias by error
        wrong.append(missed)
    return w, b, wrong


for name, data in [('AND', AND), ('OR', OR), ('XOR', XOR)]:
    w, b, wrong = learn(data)
    print(f'{name:3} weights {w}, bias {b}, wrong in each round: {wrong}')
    for at, missed in enumerate(wrong):
        print(f'@line wrong/{name}', at, missed)
```
```python tests
def moved(data):
    w, b, wrong = learn(data, 1)
    return list(w), b


check('one mistake, one move', lambda: moved([((1, 1), 1)]), ([1.0, 1.0], 1.0))
check('a weight whose input was 0 stays', lambda: moved([((0, 1), 1)]), ([0.0, 1.0], 1.0))
check('it moves after each mistake, before the next example', lambda: moved([((1, 0), 1), ((1, 0), 1)]), ([1.0, 0.0], 1.0))
check('it comes to say AND', lambda: [fires(*learn(AND)[:2], x) for x, _ in AND], [0, 0, 0, 1])
check('and OR', lambda: [fires(*learn(OR)[:2], x) for x, _ in OR], [0, 1, 1, 1])
check('once all are right, nothing moves', lambda: learn(AND)[2][-1], 0)
check('XOR is not all right in any of 500 rounds', lambda: min(learn(XOR, 500)[2]) > 0)
```
```done
A line can part AND and OR, and no line parts XOR: the four corners, in the program's first lines, say why. What this shows: one neuron learning by the rule, here. Five hundred rounds that fail are no proof, and the four lines of sums are.
```
```python answer
AND = [((0, 0), 0), ((0, 1), 0), ((1, 0), 0), ((1, 1), 1)]
OR = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 1)]
XOR = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)]


def fires(w, b, x):
    return 1 if w[0] * x[0] + w[1] * x[1] + b > 0 else 0


def learn(data, rounds=25):
    w, b = [0.0, 0.0], 0.0
    wrong = []
    for _ in range(rounds):
        missed = 0
        for x, want in data:
            error = want - fires(w, b, x)
            missed += abs(error)
            w = [w[0] + error * x[0], w[1] + error * x[1]]
            b += error
        wrong.append(missed)
    return w, b, wrong
```

## Three neurons say XOR
One neuron draws one line, and XOR needs two. Wired by hand, three thresholds do it. Two look at the inputs: one fires for OR, the other for *not both*. The third fires when both of those do.

Each is `fires` with weights and a bias of its own. A bias is a threshold turned round: a neuron with bias `-1.5` fires once its weighted inputs pass 1.5.

```diagram
across
title: XOR from three thresholds: two look at the inputs, and a third looks only at what those two say
x1(First input):::0 --> either[OR]:::1
x2(Second input):::0 --> either
x1 --> notboth[Not both]:::2
x2 --> notboth
either --> both{Both of those}:::3
notboth --> both
both --> out(XOR):::4
```

> **Then.** Choose the weights and biases in `HIDDEN` and `OUT`, so that `xor` says XOR.

```python start xor.py on
# Three neurons, each a threshold as fires is: choose their weights and biases.
HIDDEN = [([0, 0], 0), ([0, 0], 0)]     # two that look at the inputs: (weights, bias)
OUT = ([0, 0], 0)                       # one that looks at what those two say


def xor(x):
    """What the last neuron says of what the two before it say of x."""
    return fires(*OUT, [fires(w, b, x) for w, b in HIDDEN])


for x, want in XOR:
    print(x, 'should be', want, 'and the three neurons say', xor(x))
```
```python tests
check('two neurons look at the inputs, and one at those two', lambda: [len(HIDDEN), len(OUT[0])] + [len(w) for w, _ in HIDDEN], [2, 2, 2, 2])
check('XOR, on all four corners', lambda: [xor(x) for x, _ in XOR], [0, 1, 1, 0])
check('each of the three is a threshold, as fires is', lambda: all(xor(x) == fires(*OUT, [fires(w, b, x) for w, b in HIDDEN]) for x, _ in XOR))
```
```done
A layer in the middle parts what one line cannot. What this shows: three neurons wired by hand, their weights chosen by somebody who knew the answer. Nothing was learned. The next lesson's rule finds such weights by itself.
```
```python answer
AND = [((0, 0), 0), ((0, 1), 0), ((1, 0), 0), ((1, 1), 1)]
OR = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 1)]
XOR = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)]


def fires(w, b, x):
    return 1 if w[0] * x[0] + w[1] * x[1] + b > 0 else 0


def learn(data, rounds=25):
    w, b = [0.0, 0.0], 0.0
    wrong = []
    for _ in range(rounds):
        missed = 0
        for x, want in data:
            error = want - fires(w, b, x)
            missed += abs(error)
            w = [w[0] + error * x[0], w[1] + error * x[1]]
            b += error
        wrong.append(missed)
    return w, b, wrong


HIDDEN = [([1, 1], -0.5), ([-1, -1], 1.5)]
OUT = ([1, 1], -1.5)


def xor(x):
    return fires(*OUT, [fires(w, b, x) for w, b in HIDDEN])
```

# Errors sent backwards
## Blame
**When and where:** 1986, San Diego and Pittsburgh. **Who:** David Rumelhart, Geoffrey Hinton and Ronald Williams.

**The problem:** with a **hidden layer** of neurons in the middle, a network can say XOR. But the perceptron's rule needs what each neuron should have said, and nobody knows that of the middle ones.

**What changed:** send the error **backwards**. By the chain rule, a middle neuron's blame, its **gradient**, is the blame of the neuron it feeds, times the weight between, times its slope. Every weight moves against its blame. Others had found the rule. This paper showed its use: the middle neurons find features of their own.

```diagram
across
title: The sums go forward through the middle to the end, and the blame comes back the same way, along the same weights
x(The two inputs):::0 -- W and B --> h[Three middle neurons]:::1
h -- V and C --> out[The last neuron]:::2
out -.-> h
```

**The paper:** [*Learning representations by back-propagating errors*](https://www.cs.toronto.edu/~hinton/absps/naturebp.pdf), Nature 323, 1986. **Rests on:** Neural networks, part 2.

**In practice.** Today these lines are seldom written by hand. Libraries such as PyTorch and JAX keep a record of every sum as it is worked out, and send the blame back through it by themselves: look up **automatic differentiation**.

> **Try it.** Write `last` and `middle` in `blame`. The slope of `squash` where it says `out` is `out * (1 - out)`.

```python start backwards.py
import math
import random

random.seed(1986)
N = 3
W = [[random.uniform(-1, 1) for _ in range(2)] for _ in range(N)]      # into the middle
B = [random.uniform(-1, 1) for _ in range(N)]
V = [random.uniform(-1, 1) for _ in range(N)]                          # from the middle to the end
C = 0.0
XOR = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)]


def squash(z):
    return 1 / (1 + math.exp(-z))


def forward(x):
    """What each middle neuron says, and what the last one says."""
    h = [squash(w[0] * x[0] + w[1] * x[1] + b) for w, b in zip(W, B)]
    return h, squash(sum(v * one for v, one in zip(V, h)) + C)


def blame(x, want):
    """last: how the error, (out - want)² / 2, grows with the sum that comes into the last
    neuron, before it is squashed. middle: the same for the sum into each middle neuron."""
    h, out = forward(x)
    last = 0.0                           # how far off it is, times the slope of squash at out
    middle = [0.0 for j in range(N)]     # last, back along V[j], times the slope of squash at h[j]
    return last, middle


def learn(rounds, rate=0.5):
    global C
    for turn in range(rounds):
        error = 0.0
        for x, want in XOR:
            h, out = forward(x)
            error += (out - want) ** 2 / 2
            last, middle = blame(x, want)
            # a weight's blame is that of the neuron it feeds, times what came along the weight
            for j in range(N):
                V[j] -= rate * last * h[j]
                B[j] -= rate * middle[j]
                for i in range(2):
                    W[j][i] -= rate * middle[j] * x[i]
            C -= rate * last
        if turn % 200 == 0:
            print('@line error', turn, error)
            print('@grid says', [[round(forward((a / 8, b / 8))[1], 2) for a in range(9)]
                                 for b in range(9)])


learn(4000)
for x, want in XOR:
    print(x, 'should be', want, 'and it says', round(forward(x)[1], 2))
```
```python tests
learned = W, B, V, C
W, B, V, C = [[0.5, -0.4], [0.3, 0.8], [-0.6, 0.1]], [0.1, -0.2, 0.05], [0.7, -0.5, 0.9], 0.2
check('the blame at the end, on other weights', lambda: round(blame((1, 0), 1)[0], 6), -0.072186)
check('the blame in the middle', lambda: [round(one, 6) for one in blame((1, 0), 1)[1]],
      [-0.011561, 0.009001, -0.015073])
check('and for another corner', lambda: [round(one, 6) for one in blame((1, 1), 0)[1]],
      [0.025557, -0.015156, 0.031564])
W, B, V, C = learned
check('it has learned XOR', lambda: [int(forward(x)[1] > 0.5) for x, _ in XOR], [0, 1, 1, 0])
check('and closely', lambda: max(abs(forward(x)[1] - want) for x, want in XOR) < 0.1)
```
```done
Nobody told the middle neurons what to say. The same few lines, on far more layers, train the networks in the rest of this course. What this shows: a network that learned its own weights, in 4000 rounds. Its size, its first weights and the four examples were chosen here.
```
```python answer
import math
import random

random.seed(1986)
N = 3
W = [[random.uniform(-1, 1) for _ in range(2)] for _ in range(N)]
B = [random.uniform(-1, 1) for _ in range(N)]
V = [random.uniform(-1, 1) for _ in range(N)]
C = 0.0
XOR = [((0, 0), 0), ((0, 1), 1), ((1, 0), 1), ((1, 1), 0)]


def squash(z):
    return 1 / (1 + math.exp(-z))


def forward(x):
    h = [squash(w[0] * x[0] + w[1] * x[1] + b) for w, b in zip(W, B)]
    return h, squash(sum(v * one for v, one in zip(V, h)) + C)


def blame(x, want):
    h, out = forward(x)
    last = (out - want) * out * (1 - out)
    middle = [last * V[j] * h[j] * (1 - h[j]) for j in range(N)]
    return last, middle


def learn(rounds, rate=0.5):
    global C
    for turn in range(rounds):
        for x, want in XOR:
            h, out = forward(x)
            last, middle = blame(x, want)
            for j in range(N):
                V[j] -= rate * last * h[j]
                B[j] -= rate * middle[j]
                for i in range(2):
                    W[j][i] -= rate * middle[j] * x[i]
            C -= rate * last


learn(4000)
```

# One window for the whole picture
## The same weights everywhere
**When and where:** 1989, AT&T Bell Laboratories, New Jersey, and again, larger, in 1998. **Who:** Yann LeCun and his colleagues.

**The problem:** reading handwritten postal codes. A network with a weight for every dot of the picture has too many to learn, and a digit one dot aside looks new to it.

**What changed:** one small **window** of weights, or **kernel**, slides over the picture, the same weights at every place: a **convolution**. A stroke is found wherever it lies, with a few weights. The map it makes is shrunk, and more windows look at that. All is learned by backpropagation.

```diagram
across
title: What this program does to a digit: one window laid at every place, what is below 0 cut off, then each 2 by 2 made one
pic[A digit, 8 by 8 dots]:::0 -- a window of 3 by 3 at every place --> map[A map, 6 by 6]:::1
map -- below 0 cut off, and the mean of each 2 by 2 --> small[A map, 3 by 3]:::2
```

**The papers:** [*Backpropagation Applied to Handwritten Zip Code Recognition*](https://doi.org/10.1162/neco.1989.1.4.541), 1989; [*Gradient-Based Learning Applied to Document Recognition*](https://leon.bottou.org/papers/lecun-98h), 1998. **Rests on:** Neural networks, part 4.

**In practice.** Programs for photographs sharpen, blur and find edges with windows like these, chosen by hand: look up **kernel (image processing)**. The first layers of a network for pictures often learn windows much like `ACROSS` and `DOWN`.

> **Try it.** Write `convolve(picture, kernel)`, and `shrink(grid)`: the mean of each 2 by 2.

```python start window.py
SEVEN = ['........',
         '.######.',
         '.....#..',
         '....#...',
         '....#...',
         '...#....',
         '...#....',
         '........']
ONE = ['........',
       '...#....',
       '...#....',
       '...#....',
       '...#....',
       '...#....',
       '...#....',
       '........']
# Two windows written by hand. The networks of the papers learned theirs, by backpropagation.
ACROSS = [[-1, -1, -1], [2, 2, 2], [-1, -1, -1]]      # answers to a stroke that lies
DOWN = [[-1, 2, -1], [-1, 2, -1], [-1, 2, -1]]        # answers to a stroke that stands


def dots(rows):
    return [[1 if dot == '#' else 0 for dot in row] for row in rows]


def convolve(picture, kernel):
    """The kernel laid on every place where it fits: for each, the sum of weight times dot."""
    return [[0]]  # placeholder: replace this line


def shrink(grid):
    """Half as wide and half as high: the mean of each 2 by 2, much as the network of 1998
    shrinks its maps. That of 1989 moved its windows two dots at a time."""
    return [[0]]  # placeholder: replace this line


for name, digit in [('seven', SEVEN), ('one', ONE)]:
    for stroke, kernel in [('across', ACROSS), ('down', DOWN)]:
        answers = [[max(0, one) for one in row] for row in convolve(dots(digit), kernel)]
        found = shrink(answers)           # what is below 0 was cut off first, as a neuron bends
        print(f'@grid {name}-{stroke}', found)
        print(f'a {name}, strokes {stroke}: at most {max(max(row) for row in found)}')
```
```python tests
check('one place', lambda: convolve([[1, 2], [3, 4]], [[1, 0], [0, 1]]), [[5]])
check('a window that is not square', lambda: convolve([[1, 2, 3], [4, 5, 6]], [[1, -1]]), [[-1, -1], [-1, -1]])
check('a little smaller', lambda: [len(convolve(dots(SEVEN), ACROSS)), len(convolve(dots(SEVEN), ACROSS)[0])], [6, 6])
check('the bar of the seven', lambda: max(max(row) for row in convolve(dots(SEVEN), ACROSS)), 6)
check('a one has none', lambda: max(max(row) for row in convolve(dots(ONE), ACROSS)), 1)
aside = [[0] + row[:-1] for row in dots(SEVEN)]
check('a digit one dot aside: the same map, one aside', lambda: [row[1:] for row in convolve(aside, DOWN)],
      [row[:-1] for row in convolve(dots(SEVEN), DOWN)])
check('shrink', lambda: shrink([[1, 3, 0, 0], [5, 7, 0, 4]]), [[4.0, 1.0]])
check('a mean need not be whole', lambda: shrink([[1, 0], [0, 0]]), [[0.25]])
rows = [[r] * 5 for r in range(5)]
check('and both together', lambda: shrink(convolve(rows, [[1, 1], [1, 1]])), [[4.0, 4.0], [12.0, 12.0]])
```
```done
The same nine weights are laid at every place, so a bar is found wherever it lies. By 1998 a network of such windows was reading the amounts written on cheques. What this shows: what one window does to a picture. Its weights were written by hand here, and nothing was learned.
```
```python answer
SEVEN = ['........',
         '.######.',
         '.....#..',
         '....#...',
         '....#...',
         '...#....',
         '...#....',
         '........']
ONE = ['........',
       '...#....',
       '...#....',
       '...#....',
       '...#....',
       '...#....',
       '...#....',
       '........']
ACROSS = [[-1, -1, -1], [2, 2, 2], [-1, -1, -1]]
DOWN = [[-1, 2, -1], [-1, 2, -1], [-1, 2, -1]]


def dots(rows):
    return [[1 if dot == '#' else 0 for dot in row] for row in rows]


def convolve(picture, kernel):
    high, wide = len(kernel), len(kernel[0])
    return [[sum(kernel[i][j] * picture[r + i][c + j] for i in range(high) for j in range(wide))
             for c in range(len(picture[0]) - wide + 1)]
            for r in range(len(picture) - high + 1)]


def shrink(grid):
    return [[(grid[r][c] + grid[r][c + 1] + grid[r + 1][c] + grid[r + 1][c + 1]) / 4
             for c in range(0, len(grid[0]) - 1, 2)]
            for r in range(0, len(grid) - 1, 2)]
```
