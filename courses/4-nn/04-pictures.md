workspace: nn | Neural networks
project: nn4 | 4 · Seeing

# A small window
To a computer a picture is a grid of numbers. To find an edge, look at a spot and ask: is it brighter on the right than on the left?

Write that as a small table, a **kernel**: -1 on the left, 0, and 1 on the right. Lay it on the picture, multiply place by place, and add up. Then move it along by one. That is a **convolution**.

The same nine numbers are used everywhere. An edge is an edge, wherever it is.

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
```
```done
Turn the kernel on its side and it finds edges that lie flat. Nine ninths, and it blurs.
```
```python answer
PICTURE = [[9 if 3 <= x <= 6 and 2 <= y <= 6 else 0 for x in range(10)] for y in range(9)]
EDGES = [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]]


def convolve(picture, kernel):
    size = len(kernel)
    down, along = len(picture) - size + 1, len(picture[0]) - size + 1
    return [[sum(picture[y + i][x + j] * kernel[i][j] for i in range(size) for j in range(size)) for x in range(along)] for y in range(down)]
```

# Learn the window
Who says which kernel is right? Nobody: it is **learned**. The nine numbers are weights like any others.

Here somebody has put a picture through a secret kernel. You have the picture and what came out. Begin with zeros, and go down the slope.

The slope for one number of the kernel: the error at every place, times what lay under that number there, added up.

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

# Sizes, and what is saved
How large is what comes out? With a picture of `n`, a kernel of `k`, an edge of `p` zeros put round it, and steps of `s`:

`(n + 2p - k) // s + 1`

This formula is asked for in interviews, and needed whenever a network will not fit together.

And why not connect everything with everything? A colour photo of 224 × 224 to just 64 neurons takes **9.6 million** weights. 64 kernels of 3 × 3 take 1,792.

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

# Step back
"Is there an eye?" does not depend on the exact dot. So after looking for something, keep only the **strongest answer of each little square**: max pooling. The grid gets half as wide and half as high.

It does two things. It forgives a shift by a dot. And the next window, as small as before, now sees twice as far.

Layer upon layer: edges, then corners, then eyes, then faces.

**In practice.** That ladder is really found. When the layers of a trained network are drawn, the early ones answer to edges and the later ones to whole parts, such as eyes or wheels.

> **Try it.** Write `pool(grid, size)`, and `sees(layers)`: how many dots of the picture one number sees, after `layers` times a 3 × 3 window followed by pooling by 2.

```python start pool.py
def pool(grid, size=2):
    return grid


def sees(layers):
    return 1


grid = [[1, 3, 2, 0], [4, 2, 0, 1], [0, 1, 5, 6], [2, 2, 7, 1]]
print('@grid before', grid)
print('@grid after', pool(grid))
print([sees(n) for n in range(5)])
```
```python tests
check('four by four', lambda: pool([[1, 3, 2, 0], [4, 2, 0, 1], [0, 1, 5, 6], [2, 2, 7, 1]]), [[4, 2], [2, 7]])
check('shifted by a dot', lambda: pool([[9, 0, 0, 0]] * 2) == pool([[0, 9, 0, 0]] * 2))
check('how far it sees', lambda: [sees(n) for n in range(4)], [1, 4, 10, 22])
```
```done
Go backwards from one number: a pool doubles what it needs, a window adds 2. So sees(n) = 2 · sees(n - 1) + 2.
```
```python answer
def pool(grid, size=2):
    return [[max(grid[y + i][x + j] for i in range(size) for j in range(size)) for x in range(0, len(grid[0]), size)] for y in range(0, len(grid), size)]


def sees(layers):
    seen = 1
    for _ in range(layers):
        seen = seen * 2 + 2
    return seen
```

# Read the letters
Now a whole one. Here are the letters L, T and X, five dots high, each drawn many times with noise. 25 inputs, 3 outputs, softmax at the end, and the loss is minus the log of the right one's chance.

The slope is as simple as it gets. For each output, its error is **its chance, less 1 if it is the right one**. That times each input.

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
