workspace: nn | Neural networks
project: nn4 | 4 · Seeing

# A small window
## A picture is a grid of numbers
To a computer a picture is a grid of numbers. To find an edge, look at a spot and ask: is it brighter on the right than on the left?

Write that as a small table, a **kernel**: -1 on the left, 0, and 1 on the right. Lay it on the picture, multiply place by place, and add up. Then move it along by one. That is a **convolution**.

The same nine numbers are used everywhere. An edge is an edge, wherever it is.

Play it: the window steps over every place of a picture with an edge in it. Move the edge, or add noise, and watch where what comes out lights up.

```sim
// A 3 × 3 window slides over a picture, one place each step: it multiplies what lies under it by -1, 0 and 1 from left to right, and adds up.
// Watch what comes out light up only where the window stands across the edge, and stay dark on the even parts, however bright they are.
const SIZE = 10;
const KERNEL = [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]];
const told = (state) => (state.at < 64 ? `Place ${state.at + 1} of 64: row ${Math.floor(state.at / 8)}, column ${state.at % 8}.` : 'Every place has been looked at.');

simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'edge', kind: 'number', default: 5, range: [1, 9, 1], says: 'The column where the bright part begins' },
          { name: 'noise', kind: 'number', default: 0, range: [0, 0.5, 0.05], says: 'How much noise is in the picture' },
        ],
        measures: [{ name: 'strongest' }],
      },
      init(params, seed) {
        let random = seed;
        const picture = [];
        for (let y = 0; y < SIZE; y += 1) {
          const row = [];
          for (let x = 0; x < SIZE; x += 1) {
            const [one, next] = drawn(random);
            random = next;
            row.push((x >= params.edge ? 1 : 0) + (one - 0.5) * 2 * params.noise);
          }
          picture.push(row);
        }
        return { picture, out: Array.from({ length: 8 }, () => Array(8).fill(null)), at: 0 };
      },
      step(state) {
        if (state.at >= 64) return state;
        const [y, x] = [Math.floor(state.at / 8), state.at % 8];
        let sum = 0;
        for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) sum += KERNEL[i][j] * state.picture[y + i][x + j];
        const out = state.out.map((row, r) => (r === y ? row.map((one, c) => (c === x ? sum : one)) : row));
        return { ...state, out, at: state.at + 1 };
      },
      measures: (state) => ({ strongest: Math.max(0, ...state.out.flat().filter((one) => one !== null).map(Math.abs)) }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const cell = Math.min(24, (view.height - 52) / SIZE, (view.width - 52) / (SIZE + state.out.length));
        const shade = (value, most) => Math.max(0, Math.min(1, value / most));
        state.picture.forEach((row, y) =>
          row.forEach((value, x) => {
            c.globalAlpha = 0.15 + 0.85 * shade(value, 1.5);
            c.fillStyle = view.look.ink;
            c.fillRect(12 + x * cell, 12 + y * cell, cell - 1, cell - 1);
          }),
        );
        c.globalAlpha = 1;
        if (state.at < 64) {
          const [y, x] = [Math.floor(state.at / 8), state.at % 8];
          c.strokeStyle = view.look.accent;
          c.lineWidth = 2;
          c.strokeRect(12 + x * cell, 12 + y * cell, 3 * cell - 1, 3 * cell - 1);
          c.lineWidth = 1;
        }
        const left = 40 + SIZE * cell;
        state.out.forEach((row, y) =>
          row.forEach((value, x) => {
            c.globalAlpha = value === null ? 0.08 : 0.15 + 0.85 * shade(Math.abs(value), 4);
            c.fillStyle = value === null ? view.look.faint : view.look.accent;
            c.fillRect(left + x * cell, 12 + (y + 1) * cell, cell - 1, cell - 1);
          }),
        );
        c.globalAlpha = 1;
        c.fillStyle = view.look.dim;
        c.font = '12px sans-serif';
        c.fillText('the picture', 12, 24 + SIZE * cell);
        c.fillText('what comes out', left, 24 + SIZE * cell);
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(told(state), 12, view.height - 10);
      },
      says: told,
    },
  },
  { title: 'A window sliding over a picture', steps: 64, rate: 8 },
);
```

**In practice.** Photo editors have long used fixed kernels like this one to blur, sharpen and find edges. Networks for pictures do the same sum, but learn their kernels, as the next lesson shows.

> **Try it.** Write `convolve(picture, kernel)`. The kernel never sticks out, so the result is a little smaller.

```python start convolve.py
PICTURE = [[9 if 3 <= x <= 6 and 2 <= y <= 6 else 0 for x in range(10)] for y in range(9)]
EDGES = [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]]


def convolve(picture, kernel):
    size = len(kernel)
    down, along = len(picture) - size + 1, len(picture[0]) - size + 1
    return [[0 for x in range(along)] for y in range(down)]


print('@grid picture', PICTURE)
print('@grid edges', convolve(PICTURE, EDGES))
```
```python tests
check('nothing changes it', lambda: convolve([[1, 2], [3, 4]], [[1]]), [[1, 2], [3, 4]])
check('two by two', lambda: convolve([[1, 2, 3], [4, 5, 6]], [[1, 0], [0, 1]]), [[6, 8]])
check('left edge, right edge', lambda: convolve([[0, 0, 5, 5, 5, 0, 0]] * 3, EDGES), [[15, 15, 0, -15, -15]])
check('the window reads downward from its place: 1 + 2, then 2 + 3', lambda: convolve([[1, 0], [2, 0], [3, 0]], [[1, 0], [1, 0]]), [[3], [5]])
```
```done
Turn the kernel on its side and it finds edges that lie flat. Make each of its nine numbers 1/9, and it blurs.
```
```python answer
PICTURE = [[9 if 3 <= x <= 6 and 2 <= y <= 6 else 0 for x in range(10)] for y in range(9)]
EDGES = [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]]


def convolve(picture, kernel):
    size = len(kernel)
    down, along = len(picture) - size + 1, len(picture[0]) - size + 1
    return [[sum(picture[y + i][x + j] * kernel[i][j] for i in range(size) for j in range(size))
             for x in range(along)] for y in range(down)]
```

## Read a kernel before you run it
A kernel says what it does in its numbers, if you read them. One clue: add them up. A kernel whose numbers add to 1 leaves an even area as it was, and one whose numbers add to 0 makes it 0.

Here are four kernels. One blurs, one finds edges that lie flat, one sharpens, and one only moves the picture over by a dot.

> **Then.** Before you run it, write in `WHICH` what each kernel does: `'blur'`, `'flat edges'`, `'sharpen'` or `'shift'`. Then run it and look at the four grids.

```python start read.py on
A = [[1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9]]
B = [[-1, -1, -1], [0, 0, 0], [1, 1, 1]]
C = [[0, -1, 0], [-1, 5, -1], [0, -1, 0]]
D = [[0, 0, 0], [0, 0, 1], [0, 0, 0]]
WHICH = {'A': None, 'B': None, 'C': None, 'D': None}

print('@grid picture', PICTURE)
for name, kernel in (('A', A), ('B', B), ('C', C), ('D', D)):
    print('@grid ' + name, convolve(PICTURE, kernel))
```
```python tests
check('A', lambda: WHICH['A'], 'blur')
check('B', lambda: WHICH['B'], 'flat edges')
check('C', lambda: WHICH['C'], 'sharpen')
check('D', lambda: WHICH['D'], 'shift')
```
```done
C adds up to 1 like A, but pushes each dot away from its neighbours where A mixes them in. B adds up to 0, and is the edge kernel turned on its side. D is the plainest of all: a single 1, and the picture comes out moved.
```
```python answer
PICTURE = [[9 if 3 <= x <= 6 and 2 <= y <= 6 else 0 for x in range(10)] for y in range(9)]
EDGES = [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]]


def convolve(picture, kernel):
    size = len(kernel)
    down, along = len(picture) - size + 1, len(picture[0]) - size + 1
    return [[sum(picture[y + i][x + j] * kernel[i][j] for i in range(size) for j in range(size))
             for x in range(along)] for y in range(down)]


A = [[1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9]]
B = [[-1, -1, -1], [0, 0, 0], [1, 1, 1]]
C = [[0, -1, 0], [-1, 5, -1], [0, -1, 0]]
D = [[0, 0, 0], [0, 0, 1], [0, 0, 0]]
WHICH = {'A': 'blur', 'B': 'flat edges', 'C': 'sharpen', 'D': 'shift'}
```

## A frame of zeros
Each window makes the picture smaller, and after a few layers there is little left. The usual mend is to put a frame of zeros round it first, so that what comes out is as large as what went in. The frame is called an **edge** too: the rim of the picture, and not an edge in it.

The zeros are not nothing, though. To a kernel they are dark dots like any others.

> **Further.** Write `padded(picture, p)`, with a frame `p` dots wide. Then, before you run it, count the places where the edge kernel finds an edge in a picture that is evenly bright, once it is framed, and write that in `GHOSTS`.

```python start frame.py on
def padded(picture, p):
    return [[0] * 6] * 6  # placeholder: replace this line


BRIGHT = [[5] * 4 for _ in range(4)]
GHOSTS = None

print('@grid framed', padded(BRIGHT, 1))
print('@grid edges-found', convolve(padded(BRIGHT, 1), EDGES))
```
```python tests
check('one dot, framed', lambda: padded([[1]], 1), [[0, 0, 0], [0, 1, 0], [0, 0, 0]])
check('wider frames', lambda: [len(padded([[1, 2], [3, 4]], 2)), len(padded([[1, 2], [3, 4]], 2)[0])], [6, 6])
check('the size is kept', lambda: (lambda out: (len(out), len(out[0])))(convolve(padded(PICTURE, 1), EDGES)), (9, 10))
check('the picture is not changed', lambda: (len(PICTURE), len(PICTURE[0])), (9, 10))
check('edges where there are none', lambda: GHOSTS, sum(one != 0 for row in convolve(padded(BRIGHT, 1), EDGES) for one in row))
```
```done
Eight: down both sides, where the bright picture meets the dark frame. Every network with such edges sees this frame a little, and learns to look past it.
```
```python answer
PICTURE = [[9 if 3 <= x <= 6 and 2 <= y <= 6 else 0 for x in range(10)] for y in range(9)]
EDGES = [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]]


def convolve(picture, kernel):
    size = len(kernel)
    down, along = len(picture) - size + 1, len(picture[0]) - size + 1
    return [[sum(picture[y + i][x + j] * kernel[i][j] for i in range(size) for j in range(size))
             for x in range(along)] for y in range(down)]


def padded(picture, p):
    wide = len(picture[0]) + 2 * p
    return [[0] * wide for _ in range(p)] + [[0] * p + list(row) + [0] * p for row in picture] + [[0] * wide for _ in range(p)]


BRIGHT = [[5] * 4 for _ in range(4)]
GHOSTS = 8
```

# Learn the window
## Nine weights like any others
Who says which kernel is right? Nobody: it is **learned**. The nine numbers are weights like any others.

Here somebody has put a picture through a secret kernel. You have the picture and what came out. Begin with zeros, and go down the slope.

The slope for one number of the kernel: the error at every place, times what lay under that number there, added up.

```diagram
across
title: Learning a kernel: what comes out is held against what should, and the error is handed back to the nine numbers
picture[The picture]:::0 --> kernel[The kernel, nine weights]:::1
kernel --> out[What comes out]:::2
out --> error{Against what should come out}:::3
error -- the slope of each number --> kernel
```

- Play the grid, and see the secret appear.

**In practice.** The first layer of a network trained on photos ends up with kernels that find edges at different angles, and spots of colour, much like kernels people made by hand. Nobody tells it to; the slope finds them.

> **Try it.** Write the line for `slope`.

```python start learn_window.py
import random

random.seed(1)
SECRET = [[0, 1, 0], [1, -4, 1], [0, 1, 0]]
picture = [[random.random() for _ in range(12)] for _ in range(12)]


def convolve(p, k):
    return [[sum(p[y + i][x + j] * k[i][j] for i in range(3) for j in range(3))
             for x in range(len(p[0]) - 2)] for y in range(len(p) - 2)]


wanted = convolve(picture, SECRET)
kernel = [[0.0] * 3 for _ in range(3)]
for step in range(400):
    said = convolve(picture, kernel)
    error = [[a - b for a, b in zip(r, s)] for r, s in zip(said, wanted)]
    for i in range(3):
        for j in range(3):
            slope = 0.0        # over all places (y, x) of error
            kernel[i][j] -= 0.004 * slope
    if step % 20 == 0:
        print('@grid kernel', [[round(one, 2) for one in row] for row in kernel])
print([[round(one, 1) for one in row] for row in kernel])
```
```python tests
check('the secret is found', lambda: max(abs(kernel[i][j] - SECRET[i][j]) for i in range(3) for j in range(3)) < 0.1)
```
```done
In networks that see, the first layer finds edges by itself. Nobody ever had to say so.
```
```python answer
import random

random.seed(1)
SECRET = [[0, 1, 0], [1, -4, 1], [0, 1, 0]]
picture = [[random.random() for _ in range(12)] for _ in range(12)]


def convolve(p, k):
    return [[sum(p[y + i][x + j] * k[i][j] for i in range(3) for j in range(3))
             for x in range(len(p[0]) - 2)] for y in range(len(p) - 2)]


wanted = convolve(picture, SECRET)
kernel = [[0.0] * 3 for _ in range(3)]
for step in range(400):
    said = convolve(picture, kernel)
    error = [[a - b for a, b in zip(r, s)] for r, s in zip(said, wanted)]
    slopes = [[sum(error[y][x] * picture[y + i][x + j] for y in range(10) for x in range(10)) for j in range(3)] for i in range(3)]
    kernel = [[k - 0.004 * s for k, s in zip(a, b)] for a, b in zip(kernel, slopes)]
```

## Too few places to look
The picture above was 12 by 12, so the window stood on 100 places. Each place gives one sum that must come out right. The kernel has nine numbers to find.

What if the picture were much smaller? Here `learn(n)` does the same learning on a picture of `n` by `n`, with many more steps, and gives back the picture and the kernel it found.

> **Then.** Write `places(n)`. Then, before you run it, decide the smallest `n` from which the secret is found, and whether the kernel found from a 4 by 4 picture makes the right sums on that picture.

```python start few.py
import random

SECRET = [[0, 1, 0], [1, -4, 1], [0, 1, 0]]


def convolve(p, k):
    return [[sum(p[y + i][x + j] * k[i][j] for i in range(3) for j in range(3))
             for x in range(len(p[0]) - 2)] for y in range(len(p) - 2)]


def learn(n, steps=6000, rate=0.05):
    random.seed(1)
    picture = [[random.random() for _ in range(n)] for _ in range(n)]
    wanted = convolve(picture, SECRET)
    kernel = [[0.0] * 3 for _ in range(3)]
    m = n - 2
    for _ in range(steps):
        error = [[a - b for a, b in zip(r, s)] for r, s in zip(convolve(picture, kernel), wanted)]
        slopes = [[sum(error[y][x] * picture[y + i][x + j] for y in range(m) for x in range(m))
                   for j in range(3)] for i in range(3)]
        kernel = [[k - rate * s for k, s in zip(a, b)] for a, b in zip(kernel, slopes)]
    return picture, kernel


def places(n):
    """How many places a 3 by 3 window can stand on a picture of n by n."""
    return 0


SMALLEST = None          # the smallest n from which the secret is found
FITS_AT_4 = None         # True or False

for n in (4, 5, 6):
    picture, kernel = learn(n)
    found = [[round(v, 2) for v in row] for row in kernel]
    print(f'{n} by {n}:', places(n), 'places, and it found', found)
    print('@grid kernel-from-' + str(n), kernel)
```
```python tests
def found(n):
    return max(abs(a - b) for r, s in zip(learn(n)[1], SECRET) for a, b in zip(r, s)) < 0.01
def fits(n):
    picture, kernel = learn(n)
    return max(abs(a - b) for r, s in zip(convolve(picture, kernel), convolve(picture, SECRET)) for a, b in zip(r, s)) < 0.01
check('places', lambda: [places(n) for n in (3, 4, 12)], [1, 4, 100])
check('the smallest', lambda: SMALLEST, 5)
check('and it is so', lambda: not found(SMALLEST - 1) and found(SMALLEST))
check('what was learned from 4 by 4', lambda: FITS_AT_4, fits(4))
```
```done
From 4 by 4 it found a kernel that makes every sum right, and is not the secret: four sums cannot pin down nine numbers. A network with more weights than examples can do the same, fit them all and know nothing.
```
```python answer
import random

SECRET = [[0, 1, 0], [1, -4, 1], [0, 1, 0]]


def convolve(p, k):
    return [[sum(p[y + i][x + j] * k[i][j] for i in range(3) for j in range(3))
             for x in range(len(p[0]) - 2)] for y in range(len(p) - 2)]


def learn(n, steps=6000, rate=0.05):
    random.seed(1)
    picture = [[random.random() for _ in range(n)] for _ in range(n)]
    wanted = convolve(picture, SECRET)
    kernel = [[0.0] * 3 for _ in range(3)]
    m = n - 2
    for _ in range(steps):
        error = [[a - b for a, b in zip(r, s)] for r, s in zip(convolve(picture, kernel), wanted)]
        slopes = [[sum(error[y][x] * picture[y + i][x + j] for y in range(m) for x in range(m))
                   for j in range(3)] for i in range(3)]
        kernel = [[k - rate * s for k, s in zip(a, b)] for a, b in zip(kernel, slopes)]
    return picture, kernel


def places(n):
    return (n - 2) ** 2


SMALLEST = 5
FITS_AT_4 = True
```

# Sizes, and what is saved
## How large comes out
How large is what comes out? With a picture of `n`, a kernel of `k`, an edge of `p` zeros round it, and steps of `s` dots (so far, 1):

`(n + 2p - k) // s + 1`

It is asked for in interviews, and needed whenever a network will not fit together.

Why not connect everything with everything, in a **dense** layer? A colour photo of 224 × 224 to 64 neurons takes **9.6 million** weights. 64 kernels of 3 × 3 take 1,792: on a colour photo each has 3 × 3 weights for every colour, 27, and a bias.

As the photo grows, so does the dense layer. The windows stay as they are. See it as a chart.

| Photo, n × n | Dense layer of 64 | 64 windows of 3 × 3 |
|---:|---:|---:|
| 32 | 196,672 | 1,792 |
| 64 | 786,496 | 1,792 |
| 128 | 3,145,792 | 1,792 |
| 224 | 9,633,856 | 1,792 |

**In practice.** Having so few weights is much of why networks for pictures can run on a phone. It also leaves far fewer numbers to learn from the same examples.

> **Try it.** Write `comes_out(n, k, p, s)`, `dense(inputs, neurons)` and `windows(k, colours, kernels)`, the last two with their biases.

```python start sizes.py
def comes_out(n, k, p=0, s=1):
    return 0


def dense(inputs, neurons):
    return 0


def windows(k, colours, kernels):
    return 0


print(comes_out(224, 7, 3, 2), dense(224 * 224 * 3, 64), windows(3, 3, 64))
```
```python tests
check('224, kernel 7, edge 3, step 2', lambda: comes_out(224, 7, 3, 2), 112)
check('an edge of 1 keeps the size', lambda: comes_out(32, 3, 1, 1), 32)
check('everything with everything', lambda: dense(224 * 224 * 3, 64), 9633856)
check('64 small windows', lambda: windows(3, 3, 64), 1792)
check('16 windows of 5 × 5 over a picture of one colour', lambda: windows(5, 1, 16), 416)
```
```done
Using the same weights everywhere is what makes seeing affordable.
```
```python answer
def comes_out(n, k, p=0, s=1):
    return (n + 2 * p - k) // s + 1


def dense(inputs, neurons):
    return inputs * neurons + neurons


def windows(k, colours, kernels):
    return (k * k * colours + 1) * kernels
```

```python fails the-kernel-three-times-and-no-colours
def comes_out(n, k, p=0, s=1):
    return (n + 2 * p - k) // s + 1


def dense(inputs, neurons):
    return inputs * neurons + neurons


def windows(k, colours, kernels):
    return (k ** 3 + 1) * kernels
```

## Follow a picture through
A network for digits of 28 by 28 might go: a window of 5, a pool of 2, a window of 3 with an edge of 1, and a pool of 2. A pool keeps one number of each little square, such as the largest, as the next lesson shows. In the formula it is a window of its size that steps by its size, with no edge.

```diagram
across
title: A network for digits: four layers that shrink the picture, then one dense layer that sees all that is left
digit[A digit, 28 by 28]:::0 --> w5[A window of 5]:::1
w5 --> p1[A pool of 2]:::2
p1 --> w3[A window of 3, an edge of 1]:::1
w3 --> p2[A pool of 2]:::2
p2 --> dense[A dense layer]:::3
dense --> ten(Ten chances):::4
```

At the end, a dense layer is given every number that is left: as wide, times as high, times the number of kernels.

> **Then.** Work out on paper how wide the picture is after the four, and write it in `PAPER`. Then write `through(n, layers)` and `flat(n, layers, kernels)`, using `comes_out`.

```python start stack.py on
LAYERS = [('window', 5, 0, 1), ('pool', 2, 0, 2), ('window', 3, 1, 1), ('pool', 2, 0, 2)]
PAPER = None


def through(n, layers):
    """How wide a picture of n is after the layers, each (kind, k, p, s)."""
    return 0  # placeholder: replace this line


def flat(n, layers, kernels):
    """How many numbers the dense layer at the end is given."""
    return 0  # placeholder: replace this line


print(through(28, LAYERS), 'wide, and', flat(28, LAYERS, 16), 'numbers for the dense layer')
```
```python tests
check('on paper', lambda: PAPER, 6)
check('28 through the four', lambda: through(28, LAYERS), 6)
check('32 through the four', lambda: through(32, LAYERS), 7)
check('through nothing', lambda: through(28, []), 28)
check('for the dense layer, with 16 kernels', lambda: flat(28, LAYERS, 16), 576)
```
```done
28, 24, 12, 12, 6. Try 30: it is 6 again, as the `//` drops a row that does not fit. A network that will not fit together usually broke here, one layer earlier than the error says.
```
```python answer
def comes_out(n, k, p=0, s=1):
    return (n + 2 * p - k) // s + 1


def dense(inputs, neurons):
    return inputs * neurons + neurons


def windows(k, colours, kernels):
    return (k * k * colours + 1) * kernels


LAYERS = [('window', 5, 0, 1), ('pool', 2, 0, 2), ('window', 3, 1, 1), ('pool', 2, 0, 2)]
PAPER = 6


def through(n, layers):
    for _, k, p, s in layers:
        n = comes_out(n, k, p, s)
    return n


def flat(n, layers, kernels):
    return through(n, layers) ** 2 * kernels
```

# Step back
## Keep the strongest
"Is there an eye?" does not depend on the exact dot. So after looking for something, keep only the **strongest answer of each little square**: max pooling. The grid gets half as wide and half as high.

It does two things. It often forgives a shift by a dot. And the next window, as small as before, now sees twice as far.

![Max pooling by 2: each 2 by 2 square gives its largest number, so the grid is half as wide and half as high](figures/nn4-pool.svg)

Layer upon layer: edges, then corners, then eyes, then faces.

**In practice.** That ladder is really found. When the layers of a trained network are drawn, the early ones answer to edges and the later ones to whole parts, such as eyes or wheels.

> **Try it.** Write `pool(grid, size)`, and `sees(layers)`: how many dots **wide** is the part of the picture one number sees, after `layers` times a 3 × 3 window followed by pooling by 2. Work back from that one number: how many side by side did the pool take it from, and how many did the window need for those?

```python start pool.py
def pool(grid, size=2):
    return [[0, 0], [0, 0]]  # placeholder: replace this line


def sees(layers):
    return 0  # placeholder: replace this line


grid = [[1, 3, 2, 0], [4, 2, 0, 1], [0, 1, 5, 6], [2, 2, 7, 1]]
print('@grid before', grid)
print('@grid after', pool(grid))
print([sees(n) for n in range(5)])
```
```python tests
check('four by four', lambda: pool([[1, 3, 2, 0], [4, 2, 0, 1], [0, 1, 5, 6], [2, 2, 7, 1]]), [[4, 2], [2, 7]])
check('three by three, pooled by 3', lambda: pool([[1, 2, 7], [3, 4, 5], [6, 0, 2]], 3), [[7]])
check('shifted by a dot', lambda: pool([[9, 0, 0, 0]] * 2) == pool([[0, 9, 0, 0]] * 2))
check('how far it sees', lambda: [sees(n) for n in range(4)], [1, 4, 10, 22])
```
```done
Go backwards from one number: a pool doubles what it needs, a window adds 2. So sees(n) = 2 · sees(n - 1) + 2.
```
```python answer
def pool(grid, size=2):
    return [[max(grid[y + i][x + j] for i in range(size) for j in range(size))
             for x in range(0, len(grid[0]), size)] for y in range(0, len(grid), size)]


def sees(layers):
    seen = 1
    for _ in range(layers):
        seen = seen * 2 + 2
    return seen
```

```python fails always-two-by-two
def pool(grid, size=2):
    return [[max(max(line[x:x + 2]) for line in grid[y:y + 2]) for x in range(0, len(grid[0]), 2)] for y in range(0, len(grid), 2)]


def sees(layers):
    seen = 1
    for _ in range(layers):
        seen = seen * 2 + 2
    return seen
```

## The largest, or the mean
A pool can keep the **mean** of each square in place of its largest. It sounds gentler, and it answers another question.

Here are two squares. In one, a single dot is bright, 8, and the rest are dark. In the other, all four are a dim 2.

> **Then.** Write `mean_pool(grid, size)`. Before you run it, decide which of the two ways tells the squares apart, and write `'max'` or `'mean'` in `TELLS_APART`.

```python start mean.py on
def mean_pool(grid, size=2):
    return [[0]]  # placeholder: replace this line


ONE = [[8, 0], [0, 0]]
FOUR = [[2, 2], [2, 2]]
TELLS_APART = None

print('largest:', pool(ONE), pool(FOUR))
print('mean:   ', mean_pool(ONE), mean_pool(FOUR))
```
```python tests
check('four by four', lambda: mean_pool([[1, 3, 2, 0], [4, 2, 0, 1], [0, 1, 5, 6], [2, 2, 7, 1]]), [[2.5, 0.75], [1.25, 4.75]])
check('three by three, pooled by 3', lambda: mean_pool([[9, 0, 0], [0, 9, 0], [0, 0, 0]], 3), [[2.0]])
check('the two squares', lambda: (mean_pool(ONE), mean_pool(FOUR)), ([[2.0]], [[2.0]]))
check('which tells them apart', lambda: TELLS_APART, 'max')
```
```done
The largest asks "is it here anywhere?", and the mean asks "how much of it is here?". Inside a network, where one bright answer means something was found, the largest is the usual choice. At the very end, one mean over the whole picture often stands before the last layer.
```
```python answer
def pool(grid, size=2):
    return [[max(grid[y + i][x + j] for i in range(size) for j in range(size))
             for x in range(0, len(grid[0]), size)] for y in range(0, len(grid), size)]


def sees(layers):
    seen = 1
    for _ in range(layers):
        seen = seen * 2 + 2
    return seen


def mean_pool(grid, size=2):
    return [[sum(grid[y + i][x + j] for i in range(size) for j in range(size)) / size ** 2
             for x in range(0, len(grid[0]), size)] for y in range(0, len(grid), size)]


ONE = [[8, 0], [0, 0]]
FOUR = [[2, 2], [2, 2]]
TELLS_APART = 'max'
```

```python fails always-over-four
def mean_pool(grid, size=2):
    return [[sum(grid[y + i][x + j] for i in range(size) for j in range(size)) / 4
             for x in range(0, len(grid[0]), size)] for y in range(0, len(grid), size)]


ONE = [[8, 0], [0, 0]]
FOUR = [[2, 2], [2, 2]]
TELLS_APART = 'max'
```

# Read the letters
## Three letters, from noisy dots
Now one that learns, of a single layer. Here are the letters L, T and X, five dots high, each drawn many times with noise. 25 inputs, 3 outputs, softmax at the end, and the loss is minus the log of the right one's chance.

The slope is as simple as it gets. For each output, its error is **its chance, less 1 if it is the right one**. That times each input.

```diagram
across
title: Reading a letter: 25 dots, a score for each letter, chances by softmax, and the errors handed back to the weights
dots[25 dots of a picture]:::0 -- times the weights --> scores[A score for L, T and X]:::1
scores --> soft(Softmax):::2
soft --> chances[Three chances]:::3
chances -- less 1 for the right one --> error[An error for each]:::4
error -.-> scores
```

- Look at the weights at the end: each output has learned **a picture of its letter**.

**In practice.** Reading handwritten postcodes on envelopes and amounts on cheques was one of the first real jobs for such networks. The same softmax and loss are used today to sort photos into thousands of kinds.

> **Try it.** Write the line for `error`.

```python start letters.py
import math
import random

random.seed(1)
SHAPES = {'L': 'X....X....X....X....XXXXX', 'T': 'XXXXX..X....X....X....X..',
          'X': 'X...X.X.X...X...X.X.X...X'}
NAMES = list(SHAPES)


def drawn(name):
    return [(dot == 'X') + random.gauss(0, 0.6) for dot in SHAPES[name]]


def chances(x):
    scores = [sum(w * v for w, v in zip(row, x)) for row in W]
    raised = [math.exp(s - max(scores)) for s in scores]
    return [one / sum(raised) for one in raised]


W = [[0.0] * 25 for _ in NAMES]
for step in range(600):
    right = random.randrange(3)
    x = drawn(NAMES[right])
    p = chances(x)
    print('@line loss', step, -math.log(p[right] + 1e-9))
    for k in range(3):
        error = 0.0
        W[k] = [w - 0.05 * error * v for w, v in zip(W[k], x)]

x = drawn('X')
print('@grid seen', [x[r * 5:r * 5 + 5] for r in range(5)])
for k, name in enumerate(NAMES):
    print(f'@grid weights-{name}', [W[k][r * 5:r * 5 + 5] for r in range(5)])
print({name: round(p, 2) for name, p in zip(NAMES, chances(x))})
```
```python tests
def right(n=300):
    random.seed(9)
    hits = 0
    for _ in range(n):
        k = random.randrange(3)
        p = chances(drawn(NAMES[k]))
        hits += p.index(max(p)) == k
    return hits / n
check('over 95 in a hundred of new ones', lambda: right() > 0.95)
check('all three learn from each picture: what one weight gains, the other two lose', lambda: max(abs(sum(row[i] for row in W)) for i in range(25)) < 1e-9)
```
```done
Dots it has never seen, with noise it has never met, and it reads them.
```
```python answer
import math
import random

random.seed(1)
SHAPES = {'L': 'X....X....X....X....XXXXX', 'T': 'XXXXX..X....X....X....X..',
          'X': 'X...X.X.X...X...X.X.X...X'}
NAMES = list(SHAPES)


def drawn(name):
    return [(dot == 'X') + random.gauss(0, 0.6) for dot in SHAPES[name]]


def chances(x):
    scores = [sum(w * v for w, v in zip(row, x)) for row in W]
    raised = [math.exp(s - max(scores)) for s in scores]
    return [one / sum(raised) for one in raised]


W = [[0.0] * 25 for _ in NAMES]
for step in range(600):
    right = random.randrange(3)
    x = drawn(NAMES[right])
    p = chances(x)
    for k in range(3):
        error = p[k] - (k == right)
        W[k] = [w - 0.05 * error * v for w, v in zip(W[k], x)]
```

```python fails only-the-right-one-learns
import math
import random

random.seed(1)
SHAPES = {'L': 'X....X....X....X....XXXXX', 'T': 'XXXXX..X....X....X....X..',
          'X': 'X...X.X.X...X...X.X.X...X'}
NAMES = list(SHAPES)


def drawn(name):
    return [(dot == 'X') + random.gauss(0, 0.6) for dot in SHAPES[name]]


def chances(x):
    scores = [sum(w * v for w, v in zip(row, x)) for row in W]
    raised = [math.exp(s - max(scores)) for s in scores]
    return [one / sum(raised) for one in raised]


W = [[0.0] * 25 for _ in NAMES]
for step in range(600):
    right = random.randrange(3)
    x = drawn(NAMES[right])
    p = chances(x)
    for k in range(3):
        error = p[k] - 1 if k == right else 0.0
        W[k] = [w - 0.05 * error * v for w, v in zip(W[k], x)]
```

## A letter it was never shown
The network knows three letters. Show it an O, which it has never seen. It has no way to say "none of these": softmax hands out all the chance there is, among L, T and X.

> **Then.** Write `picture(dots)`, which makes a string of 25 dots into its numbers, 1 for `X` and 0 for `.`. Before you run it, guess which letter it says for the O, and whether it is more than 90 in a hundred sure.

```python start never.py on
O = 'XXXXXX...XX...XX...XXXXXX'
GUESS = None            # 'L', 'T' or 'X'
SURE = None             # True or False: more than 0.9 for it?


def picture(dots):
    return []


p = chances(picture(O))
print('@grid O', [[float(dot == 'X') for dot in O[r * 5:r * 5 + 5]] for r in range(5)])
print({name: round(one, 3) for name, one in zip(NAMES, p)})
```
```python tests
check('a picture', lambda: picture('X...X'), [1.0, 0.0, 0.0, 0.0, 1.0])
check('what it says', lambda: GUESS, NAMES[max(range(3), key=lambda k: chances(picture(O))[k])])
check('how sure', lambda: SURE, max(chances(picture(O))) > 0.9)
```
```done
An L, and very sure: the O has the L's left side and bottom. A chance from softmax says which known answer is likeliest, never whether the question was one it knows.
```
```python answer
import math
import random

random.seed(1)
SHAPES = {'L': 'X....X....X....X....XXXXX', 'T': 'XXXXX..X....X....X....X..',
          'X': 'X...X.X.X...X...X.X.X...X'}
NAMES = list(SHAPES)


def drawn(name):
    return [(dot == 'X') + random.gauss(0, 0.6) for dot in SHAPES[name]]


def chances(x):
    scores = [sum(w * v for w, v in zip(row, x)) for row in W]
    raised = [math.exp(s - max(scores)) for s in scores]
    return [one / sum(raised) for one in raised]


W = [[0.0] * 25 for _ in NAMES]
for step in range(600):
    right = random.randrange(3)
    x = drawn(NAMES[right])
    p = chances(x)
    for k in range(3):
        error = p[k] - (k == right)
        W[k] = [w - 0.05 * error * v for w, v in zip(W[k], x)]


O = 'XXXXXX...XX...XX...XXXXXX'
GUESS = 'L'
SURE = True


def picture(dots):
    return [float(dot == 'X') for dot in dots]
```

## A fourth answer: none of these
To say "none of these", it must be taught it, by examples. Give it a fourth output, `other`, and show it pictures that are no letter at all.

What those look like matters. They must be like the letters in every way but their shape: dots that are on or off, with the same noise.

> **Further.** Write how `drawn('other')` makes such a picture: each of its 25 dots on with a chance of 0.4, and the same noise as the letters. Does it now know the O for what it is?

```python start other.py
import math
import random

random.seed(1)
SHAPES = {'L': 'X....X....X....X....XXXXX', 'T': 'XXXXX..X....X....X....X..',
          'X': 'X...X.X.X...X...X.X.X...X'}
NAMES = list(SHAPES) + ['other']


def drawn(name):
    if name == 'other':
        return [0.0] * 25
    return [(dot == 'X') + random.gauss(0, 0.6) for dot in SHAPES[name]]


def chances(x):
    scores = [sum(w * v for w, v in zip(row, x)) for row in W]
    raised = [math.exp(s - max(scores)) for s in scores]
    return [one / sum(raised) for one in raised]


def picture(dots):
    return [float(dot == 'X') for dot in dots]


W = [[0.0] * 25 for _ in NAMES]
for step in range(1200):
    right = random.randrange(4)
    x = drawn(NAMES[right])
    p = chances(x)
    for k in range(4):
        error = p[k] - (k == right)
        W[k] = [w - 0.05 * error * v for w, v in zip(W[k], x)]

for dots in ('XXXXXX...XX...XX...XXXXXX', '..X....X..XXXXX..X....X..'):
    print('@grid shown', [picture(dots)[r * 5:r * 5 + 5] for r in range(5)])
    print({name: round(one, 3) for name, one in zip(NAMES, chances(picture(dots)))})
```
```python tests
def says(dots):
    p = chances(picture(dots))
    return NAMES[p.index(max(p))]
def letters(n=300):
    random.seed(9)
    hits = 0
    for _ in range(n):
        k = random.randrange(3)
        p = chances(drawn(NAMES[k]))
        hits += p.index(max(p)) == k
    return hits / n
check('an O is other', lambda: says('XXXXXX...XX...XX...XXXXXX'), 'other')
check('a plus is other', lambda: says('..X....X..XXXXX..X....X..'), 'other')
check('the letters are still read', lambda: letters() > 0.9)
def strays(n=200):
    random.seed(9)
    dots = [dot for _ in range(n) for dot in drawn('other')]
    middle = sum(dots) / len(dots)
    return math.sqrt(sum((dot - middle) ** 2 for dot in dots) / len(dots))
check('an other has the noise of the letters too', lambda: 0.72 < strays() < 0.83)
def on(n=200):
    random.seed(9)
    dots = [dot for _ in range(n) for dot in drawn('other')]
    return sum(dots) / len(dots)
check('and 4 dots in 10 are on, as the task says', lambda: 0.35 < on() < 0.45)
check('an other has 25 dots, as a letter has', lambda: len(drawn('other')), 25)
```
```done
With blank pictures, or noise alone, as its "other", the O is an L again: they are too unlike any letter to teach the border. Examples of "none of these" have to come near the things it knows.
```
```python answer
import math
import random

random.seed(1)
SHAPES = {'L': 'X....X....X....X....XXXXX', 'T': 'XXXXX..X....X....X....X..',
          'X': 'X...X.X.X...X...X.X.X...X'}
NAMES = list(SHAPES) + ['other']


def drawn(name):
    if name == 'other':
        return [(random.random() < 0.4) + random.gauss(0, 0.6) for _ in range(25)]
    return [(dot == 'X') + random.gauss(0, 0.6) for dot in SHAPES[name]]


def chances(x):
    scores = [sum(w * v for w, v in zip(row, x)) for row in W]
    raised = [math.exp(s - max(scores)) for s in scores]
    return [one / sum(raised) for one in raised]


def picture(dots):
    return [float(dot == 'X') for dot in dots]


W = [[0.0] * 25 for _ in NAMES]
for step in range(1200):
    right = random.randrange(4)
    x = drawn(NAMES[right])
    p = chances(x)
    for k in range(4):
        error = p[k] - (k == right)
        W[k] = [w - 0.05 * error * v for w, v in zip(W[k], x)]
```

```python fails an-other-without-the-noise
import math
import random

random.seed(1)
SHAPES = {'L': 'X....X....X....X....XXXXX', 'T': 'XXXXX..X....X....X....X..',
          'X': 'X...X.X.X...X...X.X.X...X'}
NAMES = list(SHAPES) + ['other']


def drawn(name):
    if name == 'other':
        return [float(random.random() < 0.4) for _ in range(25)]
    return [(dot == 'X') + random.gauss(0, 0.6) for dot in SHAPES[name]]


def chances(x):
    scores = [sum(w * v for w, v in zip(row, x)) for row in W]
    raised = [math.exp(s - max(scores)) for s in scores]
    return [one / sum(raised) for one in raised]


def picture(dots):
    return [float(dot == 'X') for dot in dots]


W = [[0.0] * 25 for _ in NAMES]
for step in range(1200):
    right = random.randrange(4)
    x = drawn(NAMES[right])
    p = chances(x)
    for k in range(4):
        error = p[k] - (k == right)
        W[k] = [w - 0.05 * error * v for w, v in zip(W[k], x)]
```
