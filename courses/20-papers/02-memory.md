workspace: papers | The papers that led to language models
project: paper2 | 2 · Memory, words and graphics cards

# A memory with gates
## Remembering
**When and where:** 1997, Munich and Lugano. **Who:** Sepp Hochreiter and Jürgen Schmidhuber.

**The problem:** a recurrent network reads step by step, and should remember. But the blame sent back through many steps is multiplied at each, and fades to nothing, the **vanishing gradient**, or blows up. What happened a hundred steps ago can be difficult to learn.

**What changed:** a **memory cell** whose value goes round a loop of weight exactly 1, so that it, and its blame, pass unchanged. Two **gates** guard it, numbers from 0 to 1 that are learned: one says when to let something in, the other when to show it.

```diagram
across
title: A memory cell: what comes in passes the write gate, goes round a loop of weight 1, and is shown through the read gate
x(What comes in):::0 -- the write gate --> c[The cell, a loop of weight 1]:::1
c -- the read gate --> out(What it shows):::2
```

**The paper:** [*Long Short-Term Memory*](https://deeplearning.cs.cmu.edu/S20/document/readings/LSTM.pdf), 1997. **Rests on:** Neural networks, part 5.

**In practice.** Networks of such cells, **LSTMs**, carried speech recognition and machine translation for years, until the Transformer, in part 3. PyTorch and Keras each still have a layer called `LSTM`, used where readings come one step at a time.

> **Try it.** Write `cell`: add `x` times the write gate to what it holds, and show that times the read gate. Here the program sets the gates.

```python start cell.py
import math


def gate(z):
    """A gate is a number from 0, shut, to 1, open. A network learns when to send it a large z."""
    return 1 / (1 + math.exp(-z))


def plain(h, x):
    """The recurrent neuron of before: what it holds goes through a weight and a bend each step."""
    return math.tanh(0.9 * h + x)


def cell(c, x, write, read):
    """One step of a memory cell, without the paper's squashing. c is what it holds, x what comes,
    write and read what its two gates are sent. Gives what it holds now, and what it shows."""
    return c, 0.0


STEPS = 60
h = c = shown = 0.0
# Here the program says when each gate opens. In the paper the network learns when.
for t in range(STEPS):
    x = 0.7 if t == 0 else 0.3 * math.sin(t)    # the number to keep, then others of no account
    write = 20 if t == 0 else -20
    read = 20 if t == STEPS - 1 else -20
    h = plain(h, x)
    c, shown = cell(c, x, write, read)
    print('@line holds/plain', t, h)
    print('@line holds/cell', t, c)
print('It was to keep 0.7. The plain one ends with', round(h, 3))
print('The cell shows', round(shown, 3))
```
```python tests
check('an open gate lets it in', lambda: round(cell(0.0, 0.7, 20, -20)[0], 6), 0.7)
check('what is let in is added to what is there', lambda: round(cell(0.25, 0.5, 20, -20)[0], 6), 0.75)
check('a shut gate keeps what is there', lambda: round(cell(0.7, 5.0, -20, -20)[0], 6), 0.7)
check('shut, it shows nothing', lambda: round(cell(0.7, 0.0, -20, -20)[1], 6), 0.0)
check('open, it shows what it holds', lambda: round(cell(0.7, 0.0, -20, 20)[1], 6), 0.7)
check('half open, both', lambda: cell(0.0, 1.0, 0, 0), (0.5, 0.25))
check('kept through 60 steps', lambda: round(shown, 4), 0.7)
```
```done
Nothing was multiplied on the way, so nothing faded. A third gate, to forget, was added in 1999, and networks for speech and translation were built of such cells, called **LSTMs** after the paper's title. What this shows: a cell that keeps a number while its gates are shut. The program set the gates here, and nothing was learned.
```
```python answer
import math


def gate(z):
    return 1 / (1 + math.exp(-z))


def plain(h, x):
    return math.tanh(0.9 * h + x)


def cell(c, x, write, read):
    c = c + gate(write) * x
    return c, gate(read) * c


STEPS = 60
c = shown = 0.0
for t in range(STEPS):
    x = 0.7 if t == 0 else 0.3 * math.sin(t)
    c, shown = cell(c, x, 20 if t == 0 else -20, 20 if t == STEPS - 1 else -20)
```

## A gate to forget
The cell of 1997 can only add. Once the number it kept has served, there is no separate gate to clear it, and the next one is added on top.

The gate that Felix Gers, Jürgen Schmidhuber and Fred Cummins added in 1999 multiplies what the cell holds by a number from 0 to 1 at each step, before the new is added. Open, the cell keeps all it held. Shut, it empties. It is called the forget gate, though it forgets when it is shut: here it is called `keep`.

> **Then.** Write `cell3`: multiply what it holds by the keep gate, then add `x` times the write gate, and show that times the read gate.

```python start forget.py on
def cell3(c, x, write, read, keep):
    """A memory cell with a third gate. What it holds is first multiplied by the keep gate, then
    x times the write gate is added. Gives what it holds now, and what it shows."""
    return c, 0.0


old = c = shown = old_shown = 0.0
# Keep 0.7, then at step 30 forget it and keep 0.2 instead. Read it at the end.
for t in range(STEPS):
    x = 0.7 if t == 0 else 0.2 if t == 30 else 0.3 * math.sin(t)
    write = 20 if t in (0, 30) else -20
    read = 20 if t == STEPS - 1 else -20
    keep = -20 if t == 30 else 20
    old, old_shown = cell(old, x, write, read)
    c, shown = cell3(c, x, write, read, keep)
    print('@line holds/cell', t, old)
    print('@line holds/cell3', t, c)
print('It was to keep 0.2 at the end. The cell of 1997 shows', round(old_shown, 3))
print('The cell with a keep gate shows', round(shown, 3))
```
```python tests
check('open, it keeps what it held', lambda: round(cell3(0.7, 0.0, -20, -20, 20)[0], 6), 0.7)
check('shut, it empties', lambda: round(cell3(0.7, 0.0, -20, -20, -20)[0], 6), 0.0)
check('shut, with the write gate open: the new in place of the old', lambda: round(cell3(0.7, 0.2, 20, -20, -20)[0], 6), 0.2)
check('all three half open', lambda: cell3(1.0, 3.0, 0, 0, 0), (2.0, 1.0))
check('keep and write both open: the new is added to the old', lambda: round(cell3(0.5, 0.25, 20, -20, 20)[0], 6), 0.75)
check('it shows what it holds through the read gate', lambda: round(cell3(0.5, 0.0, -20, 20, 20)[1], 6), 0.5)
check('0.2 at the end, and not the two added', lambda: round(shown, 4), 0.2)
```
```done
The cell of 1997 ends with 0.9, the old number and the new added together. With its keep gate shut at step 30, the new cell shows 0.2 alone. What this shows: a cell with three gates, each set by the program. Nothing was learned here: in a network, when each gate opens is learned.
```
```python answer
import math


def gate(z):
    return 1 / (1 + math.exp(-z))


def plain(h, x):
    return math.tanh(0.9 * h + x)


def cell(c, x, write, read):
    c = c + gate(write) * x
    return c, gate(read) * c


STEPS = 60


def cell3(c, x, write, read, keep):
    c = gate(keep) * c + gate(write) * x
    return c, gate(read) * c


c = shown = 0.0
for t in range(STEPS):
    x = 0.7 if t == 0 else 0.2 if t == 30 else 0.3 * math.sin(t)
    c, shown = cell3(c, x, 20 if t in (0, 30) else -20, 20 if t == STEPS - 1 else -20, -20 if t == 30 else 20)
```

# A network guesses the next word
## A place for each word
**When and where:** 2003, Montreal. **Who:** Yoshua Bengio, Réjean Ducharme, Pascal Vincent and Christian Jauvin.

**The problem:** models that count which word follows which meet sentences they never read, and a count of nothing says nothing. "The cat is walking" teaches them nothing about "a dog was running".

**What changed:** give each word a **place**, its **embedding**: a few numbers, learned (the paper says a *feature vector*). A network takes the last words' places and gives every next word a chance. The blame goes back into the places. Words used alike can drift together, and what is learned of one helps its neighbours.

```diagram
across
title: This program's network: the places of the last two words, a score for every word, and chances by softmax. The paper's has a middle layer as well
a(The word before last):::0 --> pa[Its place]:::1
b(The last word):::0 --> pb[Its place]:::1
pa -- through U --> s[A score for every word]:::2
pb -- through U --> s
s -- softmax --> p(The chance of each next word):::3
```

**The paper:** [*A Neural Probabilistic Language Model*](https://www.jmlr.org/papers/v3/bengio03a.html), 2003. **Rests on:** Language models, part 1.

**In practice.** Language models today still begin this way: a table with a row of numbers for each token, learned with the rest. In PyTorch it is `nn.Embedding`: look up **embedding layer**.

> **Try it.** Write `slope`: for each `k`, the sum over every word `j` of `(p[j] - (j == came)) * U[j][k]`.

```python start places.py
import math
import random

random.seed(2003)
# Every sentence of these but one: "a dog runs" is never read.
LINES = [f'{which} {who} {does} .' for which in ('the', 'a') for who in ('cat', 'dog')
         for does in ('sleeps', 'eats', 'runs') if (which, who, does) != ('a', 'dog', 'runs')]
TEXT = ' '.join(LINES).split()
WORDS = sorted(set(TEXT))
AT = {word: at for at, word in enumerate(WORDS)}
D = 2
C = [[random.uniform(-0.5, 0.5) for _ in range(D)] for _ in WORDS]        # a place for each word
U = [[random.uniform(-0.5, 0.5) for _ in range(2 * D)] for _ in WORDS]    # two places to a score
BIAS = [0.0 for _ in WORDS]


def chances(a, b):
    """The chance of each word to come after the words a and b. The paper's network has a
    layer in the middle as well, which is left out here."""
    x = C[a] + C[b]                      # the two places, one after the other: 2 * D numbers
    scores = [sum(u * one for u, one in zip(U[j], x)) + BIAS[j] for j in range(len(WORDS))]
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def slope(p, came):
    """How the loss, -log of the chance p gave to the word that came, grows with each of the
    2 * D numbers of the two places."""
    return [0.0 for k in range(2 * D)]


THREES = [(AT[a], AT[b], AT[c]) for a, b, c in zip(TEXT, TEXT[1:], TEXT[2:])]
for turn in range(301):
    loss = 0.0
    for a, b, came in THREES:
        p = chances(a, b)
        loss -= math.log(p[came])        # an error here: slope sends the places the wrong way
        x = C[a] + C[b]
        move = slope(p, came)
        for j in range(len(WORDS)):
            wrong = p[j] - (j == came)
            BIAS[j] -= 0.1 * wrong
            for k in range(2 * D):
                U[j][k] -= 0.1 * wrong * x[k]
        for k in range(D):
            C[a][k] -= 0.1 * move[k]
            C[b][k] -= 0.1 * move[D + k]
    if turn % 10 == 0:
        print('@line loss', turn, loss / len(THREES))
for word in WORDS:
    print(f'@dot places/{word}', C[AT[word]][0], C[AT[word]][1])
p = chances(AT['a'], AT['dog'])
print('after "a dog":', {word: round(p[AT[word]], 2) for word in ('sleeps', 'eats', 'runs')})
```
```python tests
def felt(a, b, came, k, e=1e-6):
    place, at = (C[a], k) if k < D else (C[b], k - D)
    place[at] += e
    up = -math.log(chances(a, b)[came])
    place[at] -= 2 * e
    down = -math.log(chances(a, b)[came])
    place[at] += e
    return (up - down) / (2 * e)


def agrees(a, b, came):
    said = slope(chances(AT[a], AT[b]), AT[came])
    return all(abs(said[k] - felt(AT[a], AT[b], AT[came], k)) < 1e-6 for k in range(2 * D))


check('the slope is what is felt when a place is moved a little', lambda: agrees('the', 'cat', 'runs'))
check('and for other words', lambda: agrees('dog', 'eats', '.') and agrees('a', 'dog', 'sleeps'))
check('a slope for each number of both places', lambda: len(slope(chances(0, 1), 2)), 2 * D)
check('"a dog runs" was never read, and has a fair chance', lambda: chances(AT['a'], AT['dog'])[AT['runs']] > 0.15)
check('cat lies nearer to dog than to "the"', lambda: math.dist(C[AT['cat']], C[AT['dog']]) < math.dist(C[AT['cat']], C[AT['the']]))
```
```done
A model that only counts, with nothing put by for what it never read, gives "a dog runs" no chance at all. A softmax gives every word some chance, so what matters is how large it is: here about a fifth. Before `slope` was written it was 0.17 already, since the scores learn too: this one number does not show what learning the places adds. Nor did `cat` and `dog` drift together: they began close by chance, and so few sentences left them further apart. What this shows: places and a network that were learned, from eleven made-up sentences. The paper's network also has a middle layer, and read millions of words.
```
```python answer
import math
import random

random.seed(2003)
LINES = [f'{which} {who} {does} .' for which in ('the', 'a') for who in ('cat', 'dog')
         for does in ('sleeps', 'eats', 'runs') if (which, who, does) != ('a', 'dog', 'runs')]
TEXT = ' '.join(LINES).split()
WORDS = sorted(set(TEXT))
AT = {word: at for at, word in enumerate(WORDS)}
D = 2
C = [[random.uniform(-0.5, 0.5) for _ in range(D)] for _ in WORDS]
U = [[random.uniform(-0.5, 0.5) for _ in range(2 * D)] for _ in WORDS]
BIAS = [0.0 for _ in WORDS]


def chances(a, b):
    x = C[a] + C[b]
    scores = [sum(u * one for u, one in zip(U[j], x)) + BIAS[j] for j in range(len(WORDS))]
    raised = [math.exp(one - max(scores)) for one in scores]
    return [one / sum(raised) for one in raised]


def slope(p, came):
    return [sum((p[j] - (j == came)) * U[j][k] for j in range(len(WORDS))) for k in range(2 * D)]


THREES = [(AT[a], AT[b], AT[c]) for a, b, c in zip(TEXT, TEXT[1:], TEXT[2:])]
for turn in range(301):
    for a, b, came in THREES:
        p = chances(a, b)
        x = C[a] + C[b]
        move = slope(p, came)
        for j in range(len(WORDS)):
            wrong = p[j] - (j == came)
            BIAS[j] -= 0.1 * wrong
            for k in range(2 * D):
                U[j][k] -= 0.1 * wrong * x[k]
        for k in range(D):
            C[a][k] -= 0.1 * move[k]
            C[b][k] -= 0.1 * move[D + k]
```

# Graphics cards make depth work
## Threads
**When and where:** 2012, Toronto. **Who:** Alex Krizhevsky, Ilya Sutskever and Geoffrey Hinton.

**The problem:** LeCun's networks worked, on small pictures. For 1.2 million photographs of a thousand kinds, a network large enough was too slow to train on processors.

**What changed:** the machine. A network is mostly matrix products, and each number of a product can be worked out alone. A graphics card has thousands of threads for that. Their network of 60 million weights trained in five to six days on two cards. In that year's contest their entry, several networks together, missed in five guesses 15.3% of the time, and the next best 26.2%.

```diagram
across
title: One thread for each number of c, walking along a row of a and down a column of b. The threads are arranged in blocks, groups of 16 by 16
row[A row of a]:::0 --> t(One thread):::1
col[A column of b]:::0 --> t
t -- the sum of their products --> n[One number of c]:::2
```

**The paper:** [*ImageNet Classification with Deep Convolutional Neural Networks*](https://papers.nips.cc/paper_files/paper/2012/file/c399862d3b9d6b76c8436e924a68c45b-Paper.pdf), NIPS 2012. **Rests on:** CUDA, part 3.

**In practice.** Libraries such as cuBLAS provide matrix multiplication. One way to speed it up is to bring small blocks of both matrices into fast shared memory, where many threads can reuse them. This is called tiled matrix multiplication.

> **Try it.** Write the kernel's loop, and read the two times. With no CUDA compiler the page stands in: its times mean nothing.

```cuda start product.cu
#include <cuda_runtime.h>
#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <vector>

// c = a times b. a has `rows` rows of `inner` numbers, and b has `inner` rows of `columns`.
__global__ void multiply(const float *a, const float *b, float *c,
                         int rows, int inner, int columns) {
  int column = blockIdx.x * blockDim.x + threadIdx.x;
  int row = blockIdx.y * blockDim.y + threadIdx.y;
  if (row >= rows || column >= columns) return;
  float sum = 0;
  // one thread for one number of the result: along row `row` of a, and down column `column` of b
  c[row * columns + column] = sum;
}

// Stops with a sentence where the card says that something went wrong.
void sure(cudaError_t said, const char *doing) {
  if (said == cudaSuccess) return;
  printf("The card failed while %s: %s\n", doing, cudaGetErrorString(said));
  exit(1);
}

float middle(std::vector<float> times) {
  std::sort(times.begin(), times.end());
  return times[times.size() / 2];
}

// Multiplies both ways, `runs` times each after one run to warm up. Gives how many numbers of
// the two results differ, and the middle time of each way in milliseconds.
int both(int rows, int inner, int columns, int runs, float *processor, float *kernel) {
  std::vector<float> a(rows * inner), b(inner * columns), c(rows * columns), d(rows * columns);
  for (int i = 0; i < rows * inner; i++) a[i] = i % 7;
  for (int i = 0; i < inner * columns; i++) b[i] = i * 7 % 11 - 5;
  std::vector<float> took, took_kernel;

  // On the processor: one number after another.
  for (int run = 0; run <= runs; run++) {
    auto began = std::chrono::steady_clock::now();
    for (int r = 0; r < rows; r++)
      for (int k = 0; k < columns; k++) {
        float sum = 0;
        for (int i = 0; i < inner; i++) sum += a[r * inner + i] * b[i * columns + k];
        d[r * columns + k] = sum;
      }
    auto ended = std::chrono::steady_clock::now();
    if (run) took.push_back(std::chrono::duration<float, std::milli>(ended - began).count());
  }

  // On the card: one thread for each number of the result, scheduled in groups of 16 by 16.
  size_t size_a = a.size() * sizeof(float), size_b = b.size() * sizeof(float);
  size_t size_c = c.size() * sizeof(float);
  float *on_a, *on_b, *on_c;
  sure(cudaMalloc((void **)&on_a, size_a), "making room for a");
  sure(cudaMalloc((void **)&on_b, size_b), "making room for b");
  sure(cudaMalloc((void **)&on_c, size_c), "making room for c");
  sure(cudaMemcpy(on_a, a.data(), size_a, cudaMemcpyHostToDevice), "carrying a over");
  sure(cudaMemcpy(on_b, b.data(), size_b, cudaMemcpyHostToDevice), "carrying b over");
  dim3 block(16, 16), grid((columns + 15) / 16, (rows + 15) / 16);
  cudaEvent_t from, to;
  sure(cudaEventCreate(&from), "making a clock");
  sure(cudaEventCreate(&to), "making a clock");
  for (int run = 0; run <= runs; run++) {
    sure(cudaEventRecord(from), "starting the clock");
    multiply<<<grid, block>>>(on_a, on_b, on_c, rows, inner, columns);
    sure(cudaGetLastError(), "starting the kernel");
    sure(cudaEventRecord(to), "stopping the clock");
    sure(cudaEventSynchronize(to), "waiting for the kernel");
    float ms = 0;
    sure(cudaEventElapsedTime(&ms, from, to), "reading the clock");
    if (run) took_kernel.push_back(ms);
  }
  sure(cudaMemcpy(c.data(), on_c, size_c, cudaMemcpyDeviceToHost), "carrying c back");
  cudaEventDestroy(from), cudaEventDestroy(to);
  cudaFree(on_a), cudaFree(on_b), cudaFree(on_c);

  *processor = middle(took), *kernel = middle(took_kernel);
  int wrong = 0;
  for (int i = 0; i < rows * columns; i++) wrong += c[i] != d[i];
  return wrong;
}

int main() {
  float processor, kernel, unused;
  int wrong = both(256, 256, 256, 5, &processor, &kernel);
  printf("%d of %d numbers are wrong\n", wrong, 256 * 256);
  // A second product that is not square, and whose sides are no whole number of groups.
  wrong = both(37, 50, 21, 1, &unused, &unused);
  printf("%d of %d numbers are wrong, with a of 37 by 50 and b of 50 by 21\n", wrong, 37 * 21);
  cudaDeviceProp what;
  sure(cudaGetDeviceProperties(&what, 0), "asking which card it is");
  printf("256 by 256, the middle of 5 runs each:\n");
  printf("  one number after another on the processor: %.2f ms\n", processor);
  printf("  one thread a number on %s: %.2f ms\n", what.name, kernel);
  printf("That is the kernel alone: making room on the card and carrying over are left out.\n");
}
```
```expect
0 of 65536 numbers are wrong
0 of 777 numbers are wrong, with a of 37 by 50 and b of 50 by 21
```
```done
Nothing in the sum changed, only how many are done at once. The paper puts another change first: the neuron `max(0, x)`, ReLU, from Neural networks part 1. Networks with it "train several times faster". What this shows: one matrix product worked out in parallel, and the time of the kernel alone. It does not show how much faster their network trained. And where something stood in for the card, the two times say nothing about a card.
```
```cuda answer
#include <cuda_runtime.h>
#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <vector>

__global__ void multiply(const float *a, const float *b, float *c,
                         int rows, int inner, int columns) {
  int column = blockIdx.x * blockDim.x + threadIdx.x;
  int row = blockIdx.y * blockDim.y + threadIdx.y;
  if (row >= rows || column >= columns) return;
  float sum = 0;
  for (int i = 0; i < inner; i++) sum += a[row * inner + i] * b[i * columns + column];
  c[row * columns + column] = sum;
}

void sure(cudaError_t said, const char *doing) {
  if (said == cudaSuccess) return;
  printf("The card failed while %s: %s\n", doing, cudaGetErrorString(said));
  exit(1);
}

float middle(std::vector<float> times) {
  std::sort(times.begin(), times.end());
  return times[times.size() / 2];
}

int both(int rows, int inner, int columns, int runs, float *processor, float *kernel) {
  std::vector<float> a(rows * inner), b(inner * columns), c(rows * columns), d(rows * columns);
  for (int i = 0; i < rows * inner; i++) a[i] = i % 7;
  for (int i = 0; i < inner * columns; i++) b[i] = i * 7 % 11 - 5;
  std::vector<float> took, took_kernel;

  for (int run = 0; run <= runs; run++) {
    auto began = std::chrono::steady_clock::now();
    for (int r = 0; r < rows; r++)
      for (int k = 0; k < columns; k++) {
        float sum = 0;
        for (int i = 0; i < inner; i++) sum += a[r * inner + i] * b[i * columns + k];
        d[r * columns + k] = sum;
      }
    auto ended = std::chrono::steady_clock::now();
    if (run) took.push_back(std::chrono::duration<float, std::milli>(ended - began).count());
  }

  size_t size_a = a.size() * sizeof(float), size_b = b.size() * sizeof(float);
  size_t size_c = c.size() * sizeof(float);
  float *on_a, *on_b, *on_c;
  sure(cudaMalloc((void **)&on_a, size_a), "making room for a");
  sure(cudaMalloc((void **)&on_b, size_b), "making room for b");
  sure(cudaMalloc((void **)&on_c, size_c), "making room for c");
  sure(cudaMemcpy(on_a, a.data(), size_a, cudaMemcpyHostToDevice), "carrying a over");
  sure(cudaMemcpy(on_b, b.data(), size_b, cudaMemcpyHostToDevice), "carrying b over");
  dim3 block(16, 16), grid((columns + 15) / 16, (rows + 15) / 16);
  cudaEvent_t from, to;
  sure(cudaEventCreate(&from), "making a clock");
  sure(cudaEventCreate(&to), "making a clock");
  for (int run = 0; run <= runs; run++) {
    sure(cudaEventRecord(from), "starting the clock");
    multiply<<<grid, block>>>(on_a, on_b, on_c, rows, inner, columns);
    sure(cudaGetLastError(), "starting the kernel");
    sure(cudaEventRecord(to), "stopping the clock");
    sure(cudaEventSynchronize(to), "waiting for the kernel");
    float ms = 0;
    sure(cudaEventElapsedTime(&ms, from, to), "reading the clock");
    if (run) took_kernel.push_back(ms);
  }
  sure(cudaMemcpy(c.data(), on_c, size_c, cudaMemcpyDeviceToHost), "carrying c back");
  cudaEventDestroy(from), cudaEventDestroy(to);
  cudaFree(on_a), cudaFree(on_b), cudaFree(on_c);

  *processor = middle(took), *kernel = middle(took_kernel);
  int wrong = 0;
  for (int i = 0; i < rows * columns; i++) wrong += c[i] != d[i];
  return wrong;
}

int main() {
  float processor, kernel, unused;
  int wrong = both(256, 256, 256, 5, &processor, &kernel);
  printf("%d of %d numbers are wrong\n", wrong, 256 * 256);
  wrong = both(37, 50, 21, 1, &unused, &unused);
  printf("%d of %d numbers are wrong, with a of 37 by 50 and b of 50 by 21\n", wrong, 37 * 21);
  cudaDeviceProp what;
  sure(cudaGetDeviceProperties(&what, 0), "asking which card it is");
  printf("256 by 256, the middle of 5 runs each:\n");
  printf("  one number after another on the processor: %.2f ms\n", processor);
  printf("  one thread a number on %s: %.2f ms\n", what.name, kernel);
  printf("That is the kernel alone: making room on the card and carrying over are left out.\n");
}
```

# King less man plus woman
## Only the places
**When and where:** 2013, at Google in California. **Who:** Tomas Mikolov, Kai Chen, Greg Corrado and Jeffrey Dean.

**The problem:** Bengio's places for words were good, but costly. The network over them was slow, so the texts it read stayed small.

**What changed:** throw the network away. **Skip-gram** keeps only the places, and each word's place learns to predict the words around it. That is cheap enough to read 1.6 thousand million words in a day. And the places turned out to have directions that mean something: king less man plus woman lands nearest queen.

```diagram
across
title: Skip-gram, as this program trains it: a word's place scores every word, and softmax gives the chance of each to stand near it
w(A word):::0 --> pl[Its place]:::1
pl -- against the OUT of every word --> s(Softmax):::2
s --> n[The chance of each word to stand near it]:::3
```

**The paper:** [*Efficient Estimation of Word Representations in Vector Space*](https://arxiv.org/abs/1301.3781), 2013. **Rests on:** Language models, part 1.

**In practice.** Search by meaning works with such places today. A question and each document become vectors, and the documents nearest by the cosine, what `alike` works out here, are returned: look up **semantic search**.

> **Try it.** Write `pairs(words, window)`, and `analogy(a, b, c)`: the word most alike `b - a + c`, those three left out.

```python start analogy.py
import math
import random

random.seed(2013)
# A made-up text of lines of three words: who, how they are spoken of, and what they have.
# It was written to hold two relations and nothing else: he or she, crown or farm.
WHO = {'king': ('he', 'crown'), 'queen': ('she', 'crown'),
       'man': ('he', 'farm'), 'woman': ('she', 'farm')}
LINES = [random.sample([who, *goes], 3) for _ in range(40) for who, goes in WHO.items()]
WORDS = sorted({word for line in LINES for word in line})
D = 6
PLACE = {word: [random.uniform(-0.5, 0.5) for _ in range(D)] for word in WORDS}
OUT = {word: [random.uniform(-0.5, 0.5) for _ in range(D)] for word in WORDS}


def pairs(words, window):
    """Skip-gram's lessons: the word at each place with the word at every other place at most
    `window` away, as (word, neighbour). The same word at two places makes pairs too."""
    return []


def train(lines, rounds=20, rate=0.05):
    """The place of each word learns to give a high chance to the words found around it."""
    for _ in range(rounds):
        for line in lines:
            for word, near in pairs(line, 2):
                place = PLACE[word]
                scores = [sum(o * p for o, p in zip(OUT[other], place)) for other in WORDS]
                raised = [math.exp(one - max(scores)) for one in scores]
                total = sum(raised)
                move = [0.0] * D
                for other, one in zip(WORDS, raised):
                    wrong = one / total - (other == near)
                    for k in range(D):
                        move[k] += wrong * OUT[other][k]
                        OUT[other][k] -= rate * wrong * place[k]
                for k in range(D):
                    place[k] -= rate * move[k]


def alike(a, b):
    """1 where two places point the same way, 0 where they have nothing in common, and below
    0 where they point apart."""
    long = math.sqrt(sum(x * x for x in a) * sum(y * y for y in b))
    return sum(x * y for x, y in zip(a, b)) / long


def analogy(a, b, c):
    """a is to b as c is to what?"""
    return ''


train(LINES)
print('king - man + woman =', analogy('man', 'king', 'woman'))
print('man - king + queen =', analogy('king', 'man', 'queen'))
aim = [k - m + w for k, m, w in zip(PLACE['king'], PLACE['man'], PLACE['woman'])]
for word in WORDS:
    print(f'{word:6} is {alike(PLACE[word], aim):5.2f} alike king - man + woman')
```
```python tests
check('each word with its neighbours', lambda: sorted(pairs(['a', 'b', 'c'], 1)), [('a', 'b'), ('b', 'a'), ('b', 'c'), ('c', 'b')])
check('a wider window', lambda: sorted(pairs(['a', 'b', 'c'], 2)), [('a', 'b'), ('a', 'c'), ('b', 'a'), ('b', 'c'), ('c', 'a'), ('c', 'b')])
check('never a place with itself', lambda: pairs(['a'], 3), [])
check('the same word at two places is two pairs', lambda: pairs(['a', 'a'], 1), [('a', 'a'), ('a', 'a')])
check('king less man plus woman', lambda: analogy('man', 'king', 'woman'), 'queen')
check('man less king plus queen', lambda: analogy('king', 'man', 'queen'), 'woman')
PLACE = {'low': [1, 0], 'high': [1, 2], 'far': [4, 0], 'both': [4, 2], 'east': [3, 0.2], 'none': [-1, -1]}
WORDS, D = list(PLACE), 2
check('by hand: low is to high as far is to both', lambda: analogy('low', 'high', 'far'), 'both')
check('and far is to both as low is to high', lambda: analogy('far', 'both', 'low'), 'high')
check('the three are left out, also where one of them is nearest', lambda: analogy('low', 'both', 'low'), 'east')
check('the third is left out', lambda: analogy('far', 'east', 'high'), 'both')
PLACE = {'one': [1, 1], 'two': [2, 2.2], 'three': [0.1, 0], 'four': [0, 1]}
WORDS = list(PLACE)
check('and the first and the second', lambda: analogy('one', 'two', 'three'), 'four')
```
```done
Nobody put "royal" or "female" into the numbers. They came from which words stand near which, and they can be added and taken away. What this shows: places that were learned, and the sum done on them. The 160 lines were made up to hold just these two relations, so it works every time here. On real text it works for some words and not for others.
```
```python answer
import math
import random

random.seed(2013)
WHO = {'king': ('he', 'crown'), 'queen': ('she', 'crown'), 'man': ('he', 'farm'), 'woman': ('she', 'farm')}
LINES = [random.sample([who, *goes], 3) for _ in range(40) for who, goes in WHO.items()]
WORDS = sorted({word for line in LINES for word in line})
D = 6
PLACE = {word: [random.uniform(-0.5, 0.5) for _ in range(D)] for word in WORDS}
OUT = {word: [random.uniform(-0.5, 0.5) for _ in range(D)] for word in WORDS}


def pairs(words, window):
    return [(words[i], words[j]) for i in range(len(words)) for j in range(len(words))
            if i != j and abs(i - j) <= window]


def train(lines, rounds=20, rate=0.05):
    for _ in range(rounds):
        for line in lines:
            for word, near in pairs(line, 2):
                place = PLACE[word]
                scores = [sum(o * p for o, p in zip(OUT[other], place)) for other in WORDS]
                raised = [math.exp(one - max(scores)) for one in scores]
                total = sum(raised)
                move = [0.0] * D
                for other, one in zip(WORDS, raised):
                    wrong = one / total - (other == near)
                    for k in range(D):
                        move[k] += wrong * OUT[other][k]
                        OUT[other][k] -= rate * wrong * place[k]
                for k in range(D):
                    place[k] -= rate * move[k]


def alike(a, b):
    return sum(x * y for x, y in zip(a, b)) / math.sqrt(sum(x * x for x in a) * sum(y * y for y in b))


def analogy(a, b, c):
    aim = [y - x + z for x, y, z in zip(PLACE[a], PLACE[b], PLACE[c])]
    return max((word for word in WORDS if word not in (a, b, c)), key=lambda word: alike(PLACE[word], aim))


train(LINES)
```
