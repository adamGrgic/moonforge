workspace: cuda | CUDA
project: cu1 | 1 · First kernels

# Many threads, one function
CUDA is C++ with a few words more. A function marked `__global__` is a **kernel**: it runs on the graphics card, once for **each thread**.

`hello<<<2, 4>>>()` starts 2 **blocks** of 4 threads: eight in all. Each thread can ask which it is:

- `blockIdx.x`: the number of its block,
- `threadIdx.x`: its place in the block,
- `blockDim.x`: how many threads a block has.

Press Run twice. The blocks may come in another order: they all run at once, and nobody promises which is first.

With no CUDA compiler on this computer, the processor stands in for the card. The line over the output says which of the two it was.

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

# Add two lists
On a processor you would loop over the list. Here there is **no loop**: each thread adds one pair, and there are as many threads as numbers.

Which pair is mine? `blockIdx.x * blockDim.x + threadIdx.x`. You will write this line so often that your fingers know it.

Look at `main` too. It is always the same five steps: make room on the card, copy over, run, copy back, use it.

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

# Two memories
The card has memory of its own. A pointer from `cudaMalloc` points **there**, and the processor must not follow it. This program does, and breaks. Run it and read what it says.

- `cudaMemcpy(to, from, bytes, direction)` carries over. First **where to**, as with `memcpy`.
- It counts **bytes**, not numbers. Forgetting `sizeof` is the most common mistake there is.
- Carrying is slow. The bus to the card moves some 25 GB a second, the card's own memory twenty times that.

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

# When it does not come out even
1000 numbers, blocks of 256. `1000 / 256` is 3 in whole numbers, and the last 232 are never touched. So round **up**: `(n + 255) / 256` is 4.

But now there are 1024 threads for 1000 numbers. The last 24 would write past the end, over whatever lies there. So each asks first: is there one for me?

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

# A picture
Blocks may have two directions, which suits a picture: `dim3(8, 8)` is 8 by 8 threads. Then `x` and `y` are found in the same way, each from its own part.

In memory the picture is still one long row: dot (x, y) is at `y * width + x`.

This draws the Mandelbrot set. You know it from the GPU course: each dot asks how soon it flies away. There the card found your dot for you. Here you do.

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

# It fails without a word
Ask for a block of 5000 threads, and nothing happens: no message, no crash, only a result that is not there. A block may have 1024 at most. The card knew, and nobody asked it.

Every call gives back an error, and a kernel leaves one behind that `cudaGetLastError()` picks up. So wrap them all in a small macro, and never write a CUDA program without it.

A kernel runs on its own, while `main` goes on. A mistake *inside* it shows up only once you wait for it.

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
line 100: invalid configuration argument
or line 100: invalid argument
done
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
