workspace: cuda | CUDA
project: cu1 | 1 · First kernels

# Many threads, one function
## Who am I?
CUDA is C++ with a few words more. A function marked `__global__` is a **kernel**: it runs on the graphics card, once for **each thread**.

`hello<<<2, 4>>>()` starts 2 **blocks** of 4 threads: eight in all. Each thread can ask which it is:

- `blockIdx.x`: the number of its block,
- `threadIdx.x`: its place in the block,
- `blockDim.x`: how many threads a block has.

```diagram
across
title: hello<<<2, 4>>>: one grid of two blocks, four threads in each, and the number each can work out for itself
grid[The grid]:::0 --> b0[Block 0]:::1
grid --> b1[Block 1]:::1
b0 --> t0(threads 0 to 3: me is 0 to 3):::2
b1 --> t1(threads 0 to 3: me is 4 to 7):::3
```

Press Run twice. The blocks may come in another order: they all run at once, and nobody promises which is first. With no CUDA compiler on this computer, the page stands in for the card, and the line over the output says which ran it.

**In practice.** A CUDA kernel can print while you look for a mistake. The card keeps the messages in a space of limited size. If too many threads print, the newest messages can overwrite the oldest.

> **Try it.** Let each thread also print `me`, a number from 0 to 7 that no other has. How do you get it from the three above?

```cuda start hello.cu
#include <cuda_runtime.h>
#include <cstdio>

__global__ void hello() {
  int me = 0;
  printf("block %d, thread %d: I am %d\n", blockIdx.x, threadIdx.x, me);
}

int main() {
  hello<<<2, 4>>>();
  cudaDeviceSynchronize();      // wait until the card is done
}
```
```expect any order
block 0, thread 0: I am 0
block 0, thread 1: I am 1
block 0, thread 2: I am 2
block 0, thread 3: I am 3
block 1, thread 0: I am 4
block 1, thread 1: I am 5
block 1, thread 2: I am 6
block 1, thread 3: I am 7
```
```done
`blockIdx.x * blockDim.x + threadIdx.x`: the block's start, and the place in it. Nearly every kernel begins with this line.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>

__global__ void hello() {
  int me = blockIdx.x * blockDim.x + threadIdx.x;
  printf("block %d, thread %d: I am %d\n", blockIdx.x, threadIdx.x, me);
}

int main() {
  hello<<<2, 4>>>();
  cudaDeviceSynchronize();      // wait until the card is done
}
```

## How many are we?
A thread knows its own block, and how wide the blocks are. It also knows the whole grid: `gridDim.x` is how many blocks were started.

Nothing in the kernel says 2 or 4. Start it with other numbers, and every thread still finds its place.

> **Then.** Start 3 blocks of 5 instead. Let the very last thread, and only that one, print one line more after its own: `15 threads in all`, worked out from `gridDim.x` and `blockDim.x`.

```cuda start count.cu on
```
```expect any order
block 0, thread 0: I am 0
block 0, thread 1: I am 1
block 0, thread 2: I am 2
block 0, thread 3: I am 3
block 0, thread 4: I am 4
block 1, thread 0: I am 5
block 1, thread 1: I am 6
block 1, thread 2: I am 7
block 1, thread 3: I am 8
block 1, thread 4: I am 9
block 2, thread 0: I am 10
block 2, thread 1: I am 11
block 2, thread 2: I am 12
block 2, thread 3: I am 13
block 2, thread 4: I am 14
15 threads in all
```
```expect
block 2, thread 4: I am 14
15 threads in all
```
```done
A kernel that works out its own place from these few names runs unchanged on a grid of any size.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>

__global__ void hello() {
  int me = blockIdx.x * blockDim.x + threadIdx.x;
  printf("block %d, thread %d: I am %d\n", blockIdx.x, threadIdx.x, me);
  if (me == gridDim.x * blockDim.x - 1) printf("%d threads in all\n", gridDim.x * blockDim.x);
}

int main() {
  hello<<<3, 5>>>();
  cudaDeviceSynchronize();      // wait until the card is done
}
```

# Add two lists
## No loop
On a processor you would loop over the list. Here there is **no loop**: each thread adds one pair, and there are as many threads as numbers.

Which pair is mine? `blockIdx.x * blockDim.x + threadIdx.x`. You will write this line so often that your fingers know it.

Look at `main` too. It is always the same five steps:

```diagram
across
title: What main does around every kernel
room[Make room on the card]:::0 --> over[Copy over]:::1
over --> run(Run the kernel):::2
run --> back[Copy back]:::1
back --> use(Use it):::3
```

> **Try it.** Write the kernel.

```cuda start add.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void add(const float *a, const float *b, float *c) {
  // which number is mine? add it
}

int main() {
  const int n = 1024;
  std::vector<float> a(n), b(n), c(n);
  for (int i = 0; i < n; i++) a[i] = i, b[i] = 2 * i;

  float *on_a, *on_b, *on_c;
  cudaMalloc(&on_a, n * sizeof(float));
  cudaMalloc(&on_b, n * sizeof(float));
  cudaMalloc(&on_c, n * sizeof(float));
  cudaMemcpy(on_a, a.data(), n * sizeof(float), cudaMemcpyHostToDevice);
  cudaMemcpy(on_b, b.data(), n * sizeof(float), cudaMemcpyHostToDevice);

  add<<<n / 256, 256>>>(on_a, on_b, on_c);

  cudaMemcpy(c.data(), on_c, n * sizeof(float), cudaMemcpyDeviceToHost);
  int right = 0;
  for (int i = 0; i < n; i++) right += c[i] == 3 * i;
  printf("%d of %d are right\n", right, n);
}
```
```expect
1024 of 1024 are right
```
```done
Four blocks of 256 threads, each with one small sum. A card runs a million of these as readily.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void add(const float *a, const float *b, float *c) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  c[i] = a[i] + b[i];
}

int main() {
  const int n = 1024;
  std::vector<float> a(n), b(n), c(n);
  for (int i = 0; i < n; i++) a[i] = i, b[i] = 2 * i;
  float *on_a, *on_b, *on_c;
  cudaMalloc(&on_a, n * sizeof(float));
  cudaMalloc(&on_b, n * sizeof(float));
  cudaMalloc(&on_c, n * sizeof(float));
  cudaMemcpy(on_a, a.data(), n * sizeof(float), cudaMemcpyHostToDevice);
  cudaMemcpy(on_b, b.data(), n * sizeof(float), cudaMemcpyHostToDevice);
  add<<<n / 256, 256>>>(on_a, on_b, on_c);
  cudaMemcpy(c.data(), on_c, n * sizeof(float), cudaMemcpyDeviceToHost);
  int right = 0;
  for (int i = 0; i < n; i++) right += c[i] == 3 * i;
  printf("%d of %d are right\n", right, n);
}
```

## Leave it where it is
`c` is on the card already. A second kernel can use it there, with no copy back and over again in between.

**In practice.** In real programs the copies often cost more than the kernels. Data is carried to the card once, many kernels work on it there, and only the end result comes back.

> **Then.** Make `d = c + a` on the card with the same kernel, straight from `on_c`, before anything comes back. Copy `d` back too, and print one more line: `and d is right 1024 times`, counted as `c` is.

```cuda start twice.cu on
```
```expect
1024 of 1024 are right
and d is right 1024 times
```
```done
One kernel's result is the next one's input, and none of it crossed the bus. Chains of kernels like this are what a model's layers are.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void add(const float *a, const float *b, float *c) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  c[i] = a[i] + b[i];
}

int main() {
  const int n = 1024;
  std::vector<float> a(n), b(n), c(n), d(n);
  for (int i = 0; i < n; i++) a[i] = i, b[i] = 2 * i;
  float *on_a, *on_b, *on_c, *on_d;
  cudaMalloc(&on_a, n * sizeof(float));
  cudaMalloc(&on_b, n * sizeof(float));
  cudaMalloc(&on_c, n * sizeof(float));
  cudaMalloc(&on_d, n * sizeof(float));
  cudaMemcpy(on_a, a.data(), n * sizeof(float), cudaMemcpyHostToDevice);
  cudaMemcpy(on_b, b.data(), n * sizeof(float), cudaMemcpyHostToDevice);
  add<<<n / 256, 256>>>(on_a, on_b, on_c);
  add<<<n / 256, 256>>>(on_c, on_a, on_d);
  cudaMemcpy(c.data(), on_c, n * sizeof(float), cudaMemcpyDeviceToHost);
  cudaMemcpy(d.data(), on_d, n * sizeof(float), cudaMemcpyDeviceToHost);
  int right = 0, again = 0;
  for (int i = 0; i < n; i++) right += c[i] == 3 * i, again += d[i] == 4 * i;
  printf("%d of %d are right\n", right, n);
  printf("and d is right %d times\n", again);
}
```

# Two memories
## Which side is it on?
The card has memory of its own. A pointer from `cudaMalloc` points **there**, and the processor must not follow it. This program does, and breaks. Run it and read what it says.

- `cudaMemcpy(to, from, bytes, direction)` carries over. First **where to**, as with `memcpy`.
- It counts **bytes**, not numbers. Forgetting `sizeof` is the most common mistake there is.
- Carrying is slow. The bus to the card moves some 25 GB a second, the card's own memory twenty times that.

```diagram
down
title: Two memories, and the one slow road between them
host[The processor's memory]:::0 -- the bus, some 25 GB a second each way --> card[The card's memory]:::2
card --> host
card -.-> sm(The card's threads read it at some 500 GB a second):::3
```

**In practice.** A small job can take longer on the card than on the processor, because of the copies. On many computers the bus between them is called PCI Express.

> **Try it.** Mend it: copy the result back into `back`, and print that.

```cuda start copy.cu
#include <cuda_runtime.h>
#include <cstdio>

__global__ void fill(int *a) {
  a[threadIdx.x] = threadIdx.x * threadIdx.x;
}

int main() {
  const int n = 8;
  int back[n] = {};
  int *on_card;
  cudaMalloc(&on_card, n * sizeof(int));
  fill<<<1, n>>>(on_card);

  for (int i = 0; i < n; i++) printf("%d ", on_card[i]);
  printf("\n");
  cudaFree(on_card);
}
```
```expect
0 1 4 9 16 25 36 49
```
```done
Whenever a program crashes at once, ask of each pointer: on which side does it live?
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>

__global__ void fill(int *a) {
  a[threadIdx.x] = threadIdx.x * threadIdx.x;
}

int main() {
  const int n = 8;
  int back[n] = {};
  int *on_card;
  cudaMalloc(&on_card, n * sizeof(int));
  fill<<<1, n>>>(on_card);
  cudaMemcpy(back, on_card, n * sizeof(int), cudaMemcpyDeviceToHost);
  for (int i = 0; i < n; i++) printf("%d ", back[i]);
  printf("\n");
  cudaFree(on_card);
}
```

## What carrying costs
Eight numbers cross the bus in no time. A model's weights are gigabytes, and there the two speeds above decide everything.

| Where it is read from | GB a second |
|---|---:|
| Across the bus | 25 |
| The processor's own memory | 50 |
| The card's own memory | 500 |

> **Then.** No card is needed for this one: it is a sum. Write the two functions, from the speeds at the top, in seconds. Before you run it, guess how many times the card could read a gigabyte while one crosses there and back.

```cuda start cost.cu
#include <cstdio>

const double BUS = 25, CARD = 500;   // GB a second

double there_and_back(double gb) { return 0; }   // over the bus, both ways
double read_on_card(double gb) { return 0; }     // read once from the card's memory

int main() {
  printf("1 GB there and back: %.3f s\n", there_and_back(1));
  printf("read once on the card: %.3f s\n", read_on_card(1));
  printf("the card could read it %.0f times meanwhile\n", there_and_back(1) / read_on_card(1));
}
```
```expect
1 GB there and back: 0.080 s
read once on the card: 0.002 s
the card could read it 40 times meanwhile
```
```done
Forty reads for one round trip. A kernel that touches its data fewer than forty times would have been as quick on the processor, had the data stayed there.
```
```cuda answer
#include <cstdio>

const double BUS = 25, CARD = 500;   // GB a second

double there_and_back(double gb) { return 2 * gb / BUS; }
double read_on_card(double gb) { return gb / CARD; }

int main() {
  printf("1 GB there and back: %.3f s\n", there_and_back(1));
  printf("read once on the card: %.3f s\n", read_on_card(1));
  printf("the card could read it %.0f times meanwhile\n", there_and_back(1) / read_on_card(1));
}
```

# When it does not come out even
## Round up, then guard
1000 numbers, blocks of 256. `1000 / 256` is 3 in whole numbers, and the last 232 are never touched. So round **up**: `(n + 255) / 256` is 4.

But now there are 1024 threads for 1000 numbers. The last 24 would write past the end, over whatever lies there. So each asks first: is there one for me?

```diagram
down
title: Four blocks of 256 for 1000 numbers: the last block has 24 threads with nothing to do
b0[Block 0: 0 to 255]:::2 --> b1[Block 1: 256 to 511]:::2
b1 --> b2[Block 2: 512 to 767]:::2
b2 --> b3[Block 3: 768 to 999]:::2
b3 -.-> idle(1000 to 1023: past the end, they must do nothing):::5
```

These two belong together. Round up, and then guard.

> **Try it.** Mend both. The numbers behind the end must stay 7.

```cuda start uneven.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void twice(int *a, int n) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  a[i] *= 2;
}

int main() {
  const int n = 1000, room = 1024, size = 256;
  std::vector<int> a(room, 7);
  for (int i = 0; i < n; i++) a[i] = i;
  int *on_card;
  cudaMalloc(&on_card, room * sizeof(int));
  cudaMemcpy(on_card, a.data(), room * sizeof(int), cudaMemcpyHostToDevice);

  twice<<<n / size, size>>>(on_card, n);

  cudaMemcpy(a.data(), on_card, room * sizeof(int), cudaMemcpyDeviceToHost);
  int right = 0, behind = 0;
  for (int i = 0; i < n; i++) right += a[i] == 2 * i;
  for (int i = n; i < room; i++) behind += a[i] == 7;
  printf("right: %d, untouched behind the end: %d\n", right, behind);
}
```
```expect
right: 1000, untouched behind the end: 24
```
```done
Round up and guard. An interviewer will look for exactly these two.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void twice(int *a, int n) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  if (i < n) a[i] *= 2;
}

int main() {
  const int n = 1000, room = 1024, size = 256;
  std::vector<int> a(room, 7);
  for (int i = 0; i < n; i++) a[i] = i;
  int *on_card;
  cudaMalloc(&on_card, room * sizeof(int));
  cudaMemcpy(on_card, a.data(), room * sizeof(int), cudaMemcpyHostToDevice);
  twice<<<(n + size - 1) / size, size>>>(on_card, n);
  cudaMemcpy(a.data(), on_card, room * sizeof(int), cudaMemcpyDeviceToHost);
  int right = 0, behind = 0;
  for (int i = 0; i < n; i++) right += a[i] == 2 * i;
  for (int i = n; i < room; i++) behind += a[i] == 7;
  printf("right: %d, untouched behind the end: %d\n", right, behind);
}
```

## A grid of any size
There is another way, which many real kernels take: start a grid of a size that suits the card, whatever `n` is, and let each thread do several numbers.

Thread `i` does `i`, then `i` plus the whole grid's width, then twice that, while it is under `n`. The grid's width is `blockDim.x * gridDim.x`.

**In practice.** This is called a grid-stride loop. For a kernel like this one, you can also start just one thread and let it do the whole list in order. That can make a mistake easier to find.

> **Further.** `main` now starts only 2 blocks of 128, and must not be changed. Make the kernel loop so that all 1000 are still doubled, and the 24 behind the end stay 7.

```cuda start strided.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void twice(int *a, int n) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  if (i < n) a[i] *= 2;
}

int main() {
  const int n = 1000, room = 1024;
  std::vector<int> a(room, 7);
  for (int i = 0; i < n; i++) a[i] = i;
  int *on_card;
  cudaMalloc(&on_card, room * sizeof(int));
  cudaMemcpy(on_card, a.data(), room * sizeof(int), cudaMemcpyHostToDevice);
  twice<<<2, 128>>>(on_card, n);
  cudaMemcpy(a.data(), on_card, room * sizeof(int), cudaMemcpyDeviceToHost);
  int right = 0, behind = 0;
  for (int i = 0; i < n; i++) right += a[i] == 2 * i;
  for (int i = n; i < room; i++) behind += a[i] == 7;
  printf("right: %d, untouched behind the end: %d\n", right, behind);
}
```
```expect
right: 1000, untouched behind the end: 24
```
```done
256 threads did 1000 numbers: 232 of them did four, and the other 24 did three. The guard is now the loop's own condition.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void twice(int *a, int n) {
  for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += blockDim.x * gridDim.x) a[i] *= 2;
}

int main() {
  const int n = 1000, room = 1024;
  std::vector<int> a(room, 7);
  for (int i = 0; i < n; i++) a[i] = i;
  int *on_card;
  cudaMalloc(&on_card, room * sizeof(int));
  cudaMemcpy(on_card, a.data(), room * sizeof(int), cudaMemcpyHostToDevice);
  twice<<<2, 128>>>(on_card, n);
  cudaMemcpy(a.data(), on_card, room * sizeof(int), cudaMemcpyDeviceToHost);
  int right = 0, behind = 0;
  for (int i = 0; i < n; i++) right += a[i] == 2 * i;
  for (int i = n; i < room; i++) behind += a[i] == 7;
  printf("right: %d, untouched behind the end: %d\n", right, behind);
}
```

# A picture
## Two directions
Blocks may have two directions, which suits a picture: `dim3(8, 8)` is 8 by 8 threads. Then `x` and `y` are found in the same way, each from its own part.

In memory the picture is still one long row: dot (x, y) is at `y * width + x`.

This draws the Mandelbrot set. You know it from the GPU course: each dot asks how soon it flies away. There the card found your dot for you. Here you do.

**In practice.** In an ordinary uncompressed BMP picture, extra bytes can be added at the end of each row to make its length a multiple of four bytes. The distance in bytes from one row to the next is called the stride.

> **Try it.** Write `x` and `y`, and the guard.

```cuda start picture.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void draw(int *out, int width, int height) {
  int x = 0;
  int y = 0;
  if (x >= width || y >= height) return;
  float cx = (x - 0.7f * width) / (0.4f * width), cy = (y - 0.5f * height) / (0.4f * height);
  float zx = 0, zy = 0;
  int n = 0;
  while (n < 40 && zx * zx + zy * zy < 4) {
    float next = zx * zx - zy * zy + cx;
    zy = 2 * zx * zy + cy;
    zx = next;
    n++;
  }
  out[y * width + x] = n;
}

int main() {
  const int width = 60, height = 40;
  std::vector<int> a(width * height);
  int *on_card;
  cudaMalloc(&on_card, a.size() * sizeof(int));
  cudaMemset(on_card, 0, a.size() * sizeof(int));
  draw<<<dim3((width + 7) / 8, (height + 7) / 8), dim3(8, 8)>>>(on_card, width, height);
  cudaMemcpy(a.data(), on_card, a.size() * sizeof(int), cudaMemcpyDeviceToHost);

  printf("@grid set [");
  for (int y = 0; y < height; y++)
    for (int x = 0; x < width; x++)
      printf("%s%d%s", x ? "," : y ? ",[" : "[", a[y * width + x], x == width - 1 ? "]" : "");
  printf("]\n");
  int drawn = 0, inside = 0;
  for (int one : a) drawn += one > 0, inside += one == 40;
  bool there = inside > 300 && inside < 700;
  printf("%d dots drawn, %s\n", drawn, there ? "and the set is there" : "but no set");
}
```
```expect
2400 dots drawn, and the set is there
```
```cuda tests
// `draw` with one block on a picture of 5 by 5: 25 of the 64 threads have a dot, and nothing may be written behind those.
static void check_draw() {
  const int dots = 25, room = 128;
  std::vector<int> a(room, -1);
  int *on_card;
  cudaMalloc(&on_card, room * sizeof(int));
  cudaMemcpy(on_card, a.data(), room * sizeof(int), cudaMemcpyHostToDevice);
  draw<<<dim3(1, 1), dim3(8, 8)>>>(on_card, 5, 5);
  cudaMemcpy(a.data(), on_card, room * sizeof(int), cudaMemcpyDeviceToHost);
  cudaFree(on_card);
  int drawn = 0, behind = 0;
  for (int i = 0; i < dots; i++) drawn += a[i] != -1;
  for (int i = dots; i < room; i++) behind += a[i] != -1;
  if (behind) printf("@no In a picture of 5 by 5, threads past its edge write too, behind its end. Those have to return first.\n");
  else if (drawn < dots) printf("@no In a picture of 5 by 5, %d of the 25 dots are drawn.\n", drawn);
  else printf("@ok A picture whose sides are no whole number of blocks is drawn, and nothing behind it.\n");
}
int main() { check_draw();
```
```done
Dots in the set take 40 rounds and others take 2, side by side in one block. Keep that in mind for later.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void draw(int *out, int width, int height) {
  int x = blockIdx.x * blockDim.x + threadIdx.x;
  int y = blockIdx.y * blockDim.y + threadIdx.y;
  if (x >= width || y >= height) return;
  float cx = (x - 0.7f * width) / (0.4f * width), cy = (y - 0.5f * height) / (0.4f * height);
  float zx = 0, zy = 0;
  int n = 0;
  while (n < 40 && zx * zx + zy * zy < 4) {
    float next = zx * zx - zy * zy + cx;
    zy = 2 * zx * zy + cy;
    zx = next;
    n++;
  }
  out[y * width + x] = n;
}

int main() {
  const int width = 60, height = 40;
  std::vector<int> a(width * height);
  int *on_card;
  cudaMalloc(&on_card, a.size() * sizeof(int));
  cudaMemset(on_card, 0, a.size() * sizeof(int));
  draw<<<dim3((width + 7) / 8, (height + 7) / 8), dim3(8, 8)>>>(on_card, width, height);
  cudaMemcpy(a.data(), on_card, a.size() * sizeof(int), cudaMemcpyDeviceToHost);
  int drawn = 0, inside = 0;
  for (int one : a) drawn += one > 0, inside += one == 40;
  bool there = inside > 300 && inside < 700;
  printf("%d dots drawn, %s\n", drawn, there ? "and the set is there" : "but no set");
}
```

## A block waits for its slowest dot
The threads of a block go on together. A block in which one dot takes 40 rounds is busy for 40 rounds, though its other dots stopped after 2.

```sim
// The picture's dots, worked in square blocks: a block is done only when its slowest dot is. Each step finishes one more block, and
// the measure says how much of the blocks' time so far went to dots that had stopped and were only waiting for the others.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'block', kind: 'number', default: 8, range: [2, 16, 2], says: 'A block is this many dots on a side' },
          { name: 'rounds', kind: 'number', default: 40, range: [10, 80, 10], says: 'The most rounds a dot may take' },
        ],
        measures: [{ name: 'waiting' }],
      },
      init(params) {
        const width = 60, height = 40, counts = [];
        for (let y = 0; y < height; y += 1)
          for (let x = 0; x < width; x += 1) {
            const cx = (x - 0.7 * width) / (0.4 * width), cy = (y - 0.5 * height) / (0.4 * height);
            let zx = 0, zy = 0, n = 0;
            while (n < params.rounds && zx * zx + zy * zy < 4) {
              const next = zx * zx - zy * zy + cx;
              zy = 2 * zx * zy + cy;
              zx = next;
              n += 1;
            }
            counts.push(n);
          }
        return { width, height, counts, most: params.rounds, size: params.block, across: Math.ceil(width / params.block), done: 0, blocks: Math.ceil(width / params.block) * Math.ceil(height / params.block), worked: 0, spent: 0 };
      },
      step(state) {
        if (state.done >= state.blocks) return state;
        const bx = state.done % state.across, by = Math.floor(state.done / state.across);
        let slowest = 0, sum = 0, dots = 0;
        for (let y = by * state.size; y < Math.min(state.height, (by + 1) * state.size); y += 1)
          for (let x = bx * state.size; x < Math.min(state.width, (bx + 1) * state.size); x += 1) {
            const n = state.counts[y * state.width + x];
            slowest = Math.max(slowest, n);
            sum += n;
            dots += 1;
          }
        return { ...state, done: state.done + 1, worked: state.worked + sum, spent: state.spent + slowest * dots };
      },
      measures: (state) => ({ waiting: state.spent ? Math.round(100 - (100 * state.worked) / state.spent) : 0 }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const dot = Math.min((view.width - 24) / state.width, (view.height - 40 - foot) / state.height);
        for (let y = 0; y < state.height; y += 1)
          for (let x = 0; x < state.width; x += 1) {
            const n = state.counts[y * state.width + x];
            const block = Math.floor(y / state.size) * state.across + Math.floor(x / state.size);
            c.globalAlpha = block < state.done ? 0.25 + (0.75 * n) / state.most : 0.12;
            c.fillStyle = n === state.most ? view.look.accent : view.look.dim;
            c.fillRect(12 + x * dot, 8 + y * dot, Math.max(1, dot - 0.5), Math.max(1, dot - 0.5));
          }
        c.globalAlpha = 1;
        c.strokeStyle = view.look.line;
        for (let b = 0; b < state.done; b += 1) {
          const bx = b % state.across, by = Math.floor(b / state.across);
          c.strokeRect(12 + bx * state.size * dot, 8 + by * state.size * dot, state.size * dot, state.size * dot);
        }
        c.fillStyle = view.look.dim;
        c.font = '13px sans-serif';
        const waiting = state.spent ? Math.round(100 - (100 * state.worked) / state.spent) : 0;
        const said = `${state.done} of ${state.blocks} blocks done:\n${waiting}% of their time was waiting`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 12 - foot + 17 * at));
      },
      says: (state) => `${state.done} of ${state.blocks} blocks done.`,
    },
  },
  { title: 'Blocks wait for their slowest dot', steps: 60, rate: 6, charts: ['waiting'] },
);
```

Blocks on the edge of the set wait the most. Smaller blocks wait less, but each block costs something to start.

> **Then.** After drawing, work out how much of the blocks' time went to waiting. For each 8 by 8 block: its slowest dot's rounds times its dots is the time it took, and the sum of its dots' rounds is the work done in it. Print `of the blocks' time, N% went to waiting`, with `N` as `100 - 100 * worked / spent` in whole numbers.

```cuda start waiting.cu on
```
```expect
of the blocks' time, 44% went to waiting
or of the blocks' time, 43% went to waiting
or of the blocks' time, 45% went to waiting
```
```done
Nearly half of the card's time on this picture is spent waiting inside blocks. Threads of one block that take different paths are the first thing to look for when a kernel is slower than it should be.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void draw(int *out, int width, int height) {
  int x = blockIdx.x * blockDim.x + threadIdx.x;
  int y = blockIdx.y * blockDim.y + threadIdx.y;
  if (x >= width || y >= height) return;
  float cx = (x - 0.7f * width) / (0.4f * width), cy = (y - 0.5f * height) / (0.4f * height);
  float zx = 0, zy = 0;
  int n = 0;
  while (n < 40 && zx * zx + zy * zy < 4) {
    float next = zx * zx - zy * zy + cx;
    zy = 2 * zx * zy + cy;
    zx = next;
    n++;
  }
  out[y * width + x] = n;
}

int main() {
  const int width = 60, height = 40;
  std::vector<int> a(width * height);
  int *on_card;
  cudaMalloc(&on_card, a.size() * sizeof(int));
  cudaMemset(on_card, 0, a.size() * sizeof(int));
  draw<<<dim3((width + 7) / 8, (height + 7) / 8), dim3(8, 8)>>>(on_card, width, height);
  cudaMemcpy(a.data(), on_card, a.size() * sizeof(int), cudaMemcpyDeviceToHost);
  int drawn = 0, inside = 0;
  for (int one : a) drawn += one > 0, inside += one == 40;
  bool there = inside > 300 && inside < 700;
  printf("%d dots drawn, %s\n", drawn, there ? "and the set is there" : "but no set");
  long worked = 0, spent = 0;
  for (int by = 0; by < height; by += 8)
    for (int bx = 0; bx < width; bx += 8) {
      int slowest = 0, dots = 0;
      for (int y = by; y < by + 8 && y < height; y++)
        for (int x = bx; x < bx + 8 && x < width; x++) {
          int n = a[y * width + x];
          worked += n, dots++;
          if (n > slowest) slowest = n;
        }
      spent += (long)slowest * dots;
    }
  printf("of the blocks' time, %ld%% went to waiting\n", 100 - 100 * worked / spent);
}
```

# It fails without a word
## Silent failures
Ask for a block of 5000 threads, and nothing happens: no message, no crash, only a result that is not there. A block may have 1024 at most. The card knew, and nobody asked it.

Every call gives back an error, and a kernel leaves one behind that `cudaGetLastError()` picks up. So wrap them all in a small macro, and never write a CUDA program without it.

A kernel runs on its own, while `main` goes on. A mistake *inside* it shows up only once you wait for it.

```diagram
down
title: main goes on while the kernel runs: a mistake inside it is heard of only at the next wait
launch[main starts the kernel]:::0 --> on(main goes on at once):::1
launch --> kernel[The kernel runs on the card]:::2
kernel -.-> wrong(A mistake inside it, left behind):::5
on --> wait[main waits: cudaDeviceSynchronize]:::0
wrong -.-> wait
wait --> heard(Only now is the mistake given back):::3
```

> **Try it.** Write `CHECK` so that it prints the error's words and the line, and goes on. Use `cudaGetErrorString(error)`.

```cuda start errors.cu
#include <cuda_runtime.h>
#include <cstdio>

#define CHECK(call)                                        \
  do {                                                     \
    cudaError_t error = (call);                            \
    (void)error;                                           \
  } while (0)

__global__ void nothing() {}

int main() {
  int *a;
  CHECK(cudaMalloc(&a, 400));
  nothing<<<1, 5000>>>();
#line 100
  CHECK(cudaGetLastError());
  nothing<<<1, 256>>>();
  CHECK(cudaGetLastError());
  printf("done\n");
}
```
```expect
Where nothing went wrong, CHECK prints nothing.
line 100: invalid configuration argument
or line 100: invalid argument
done
```
```cuda tests
// Whatever CHECK prints for a call that went well comes in between these two.
static void check_quiet() {
  printf("Where nothing went wrong, CHECK prints ");
  CHECK(cudaSuccess);
  printf("nothing.\n@ok CHECK was tried with a call that went well too.\n");
}
int main() { check_quiet();
```
```done
Half of all hours lost to CUDA would have been saved by these six lines.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>

#define CHECK(call)                                        \
  do {                                                     \
    cudaError_t error = (call);                            \
    if (error != cudaSuccess)                              \
      printf("line %d: %s\n", __LINE__, cudaGetErrorString(error)); \
  } while (0)

__global__ void nothing() {}

int main() {
  int *a;
  CHECK(cudaMalloc(&a, 400));
  nothing<<<1, 5000>>>();
#line 100
  CHECK(cudaGetLastError());
  nothing<<<1, 256>>>();
  CHECK(cudaGetLastError());
  printf("done\n");
}
```

## Ask before you start
Better than hearing a mistake is not making it. The card says what it allows: `cudaGetDeviceProperties(&prop, 0)` fills `prop` with, among others, `maxThreadsPerBlock` and `warpSize`, the number of threads that go in step.

**In practice.** CUDA has tools that suggest a block size from what the kernel needs and what the card has. A size that lets many threads run together is worth trying. Time it against another size before choosing.

> **Then.** Before the first launch, ask the card for its properties. Print `a block may have N threads` and `a warp is N threads`, and start the second launch with `prop.maxThreadsPerBlock` threads in place of 256.

```cuda start asked.cu on
```
```expect any order
a block may have 1024 threads
a warp is 32 threads
```
```expect
Where nothing went wrong, CHECK prints nothing.
line 100: invalid configuration argument
or line 100: invalid argument
done
```
```cuda tests
// Whatever CHECK prints for a call that went well comes in between these two.
static void check_quiet() {
  printf("Where nothing went wrong, CHECK prints ");
  CHECK(cudaSuccess);
  printf("nothing.\n");
}
// What stands in for a card knows how many threads a block of the last launch had. A card does not say.
#ifdef __CUDACC__
static struct Looked { ~Looked() { printf("@ok It ran on a card.\n"); } } looked;
#else
static struct Looked {
  ~Looked() {
    int threads = here::block_size.x;
    if (threads == 1024) printf("@ok The second launch has as many threads in its block as the card allows.\n");
    else printf("@no The second launch has a block of %d, and the card allows 1024. Start it with as many threads as the card says.\n", threads);
  }
} looked;
#endif
int main() { check_quiet();
```
```done
A program that asks first runs on a card it has never seen. And `CHECK` still catches what slips past.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>

#define CHECK(call)                                        \
  do {                                                     \
    cudaError_t error = (call);                            \
    if (error != cudaSuccess)                              \
      printf("line %d: %s\n", __LINE__, cudaGetErrorString(error)); \
  } while (0)

__global__ void nothing() {}

int main() {
  int *a;
  CHECK(cudaMalloc(&a, 400));
  cudaDeviceProp prop;
  CHECK(cudaGetDeviceProperties(&prop, 0));
  nothing<<<1, 5000>>>();
#line 100
  CHECK(cudaGetLastError());
  printf("a block may have %d threads\n", prop.maxThreadsPerBlock);
  printf("a warp is %d threads\n", prop.warpSize);
  nothing<<<1, prop.maxThreadsPerBlock>>>();
  CHECK(cudaGetLastError());
  printf("done\n");
}
```
