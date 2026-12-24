workspace: cuda | CUDA
project: cu2 | 2 · Working together

# When all count at once
64 blocks each add 1 to the same number, a thousand times in every thread. Run it. A good part is missing.

`count[0]++` is three steps: read, add, write back. Two threads read 5, both add one, both write 6. One is lost. This is a **race**, and it is the mistake you will fear most, since it may go well a hundred times.

`atomicAdd(&count[0], 1)` makes the three steps into one. Nobody can come between. It is slower, for then they queue.

On the processor, which stands in for a card, the threads of a block take turns, so the count may come out whole. The race is there all the same, and Check my answer looks for the atomic add.

> **Try it.** Mend it.

```cuda start race.cu
#include <cuda_runtime.h>
#include <cstdio>

__global__ void count_up(int *count) {
  for (int i = 0; i < 1000; i++) count[0]++;
}

int main() {
  int *on_card, count = 0;
  cudaMalloc(&on_card, sizeof(int));
  cudaMemset(on_card, 0, sizeof(int));
  count_up<<<64, 64>>>(on_card);
  cudaMemcpy(&count, on_card, sizeof(int), cudaMemcpyDeviceToHost);
  printf("%d of 4096000\n", count);
}
```
```expect
4096000 of 4096000
```
```cuda tests
// Where the threads of a block take turns, a race can hide: there, each add is looked at, and has to be one step.
#ifdef __CUDACC__
static struct Looked { ~Looked() { printf("@ok It was counted on a card.\n"); } } looked;
#else
static struct Looked {
  ~Looked() { printf(here::adds ? "@ok Each add is one step.\n" : "@no Each add is still three steps, and a card would lose some. Make it one.\n"); }
} looked;
#endif
```
```done
Ask of every write: can somebody else write there too?
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>

__global__ void count_up(int *count) {
  for (int i = 0; i < 1000; i++) atomicAdd(&count[0], 1);
}

int main() {
  int *on_card, count = 0;
  cudaMalloc(&on_card, sizeof(int));
  cudaMemset(on_card, 0, sizeof(int));
  count_up<<<64, 64>>>(on_card);
  cudaMemcpy(&count, on_card, sizeof(int), cudaMemcpyDeviceToHost);
  printf("%d of 4096000\n", count);
}
```

# The room they share
The threads of one block sit in one room. They have a small table there, the **shared memory**: some tens of kilobytes, and as fast as it gets.

They can also wait for each other. At `__syncthreads()` nobody goes on until **all** of the block have come. This is a barrier.

The usual way: load to the table, wait, then work with what the others put there.

Here each block is to turn its 64 numbers round. If a thread reads before its partner has written, it gets rubbish.

> **Try it.** Put the barrier where it belongs. Then finish the last line.

```cuda start shared.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void turn(int *a) {
  __shared__ int table[64];
  int mine = threadIdx.x, first = blockIdx.x * 64;
  table[mine] = a[first + mine];
  a[first + mine] = table[mine];        // whose should I take?
}

int main() {
  const int n = 64 * 100;
  std::vector<int> a(n);
  for (int i = 0; i < n; i++) a[i] = i;
  int *on_card;
  cudaMalloc(&on_card, n * sizeof(int));
  cudaMemcpy(on_card, a.data(), n * sizeof(int), cudaMemcpyHostToDevice);
  turn<<<n / 64, 64>>>(on_card);
  cudaMemcpy(a.data(), on_card, n * sizeof(int), cudaMemcpyDeviceToHost);
  int right = 0;
  for (int i = 0; i < n; i++) right += a[i] == i / 64 * 64 + 63 - i % 64;
  printf("%d of %d are right\n", right, n);
}
```
```expect
6400 of 6400 are right
```
```done
Never put a barrier inside an if that only some threads enter. The others wait for ever.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void turn(int *a) {
  __shared__ int table[64];
  int mine = threadIdx.x, first = blockIdx.x * 64;
  table[mine] = a[first + mine];
  __syncthreads();
  a[first + mine] = table[63 - mine];
}

int main() {
  const int n = 64 * 100;
  std::vector<int> a(n);
  for (int i = 0; i < n; i++) a[i] = i;
  int *on_card;
  cudaMalloc(&on_card, n * sizeof(int));
  cudaMemcpy(on_card, a.data(), n * sizeof(int), cudaMemcpyHostToDevice);
  turn<<<n / 64, 64>>>(on_card);
  cudaMemcpy(a.data(), on_card, n * sizeof(int), cudaMemcpyDeviceToHost);
  int right = 0;
  for (int i = 0; i < n; i++) right += a[i] == i / 64 * 64 + 63 - i % 64;
  printf("%d of %d are right\n", right, n);
}
```

# Add up a list
A sum looks like work for one: take the next, add it, go on. But in a sum the order does not matter, so let 256 threads work like a cup tournament.

Put your number on the table. In each round, the left half adds the partner from the right half: 128 sums, then 64, then 32. After 8 rounds one number is left. Then one `atomicAdd` per block, and not one per number.

There must be a barrier in **every round**: a partner's sum has to be done before it is taken.

> **Try it.** Write the line inside the loop, and the barrier.

```cuda start sum.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void sum(const int *a, int n, int *total) {
  __shared__ int table[256];
  int i = blockIdx.x * 256 + threadIdx.x;
  table[threadIdx.x] = i < n ? a[i] : 0;
  __syncthreads();
  for (int half = 128; half > 0; half /= 2) {
    // those below `half` add their partner, who sits `half` places on
  }
  if (threadIdx.x == 0) atomicAdd(total, table[0]);
}

int main() {
  const int n = 100000;
  std::vector<int> a(n);
  for (int i = 0; i < n; i++) a[i] = i % 100;
  int *on_card, *on_total, total = 0;
  cudaMalloc(&on_card, n * sizeof(int));
  cudaMalloc(&on_total, sizeof(int));
  cudaMemset(on_total, 0, sizeof(int));
  cudaMemcpy(on_card, a.data(), n * sizeof(int), cudaMemcpyHostToDevice);
  sum<<<(n + 255) / 256, 256>>>(on_card, n, on_total);
  cudaMemcpy(&total, on_total, sizeof(int), cudaMemcpyDeviceToHost);
  printf("the sum is %d\n", total);
}
```
```expect
the sum is 4950000
```
```done
This is a reduction. The largest, the smallest, "are all of them true?": all the same, with another sign.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void sum(const int *a, int n, int *total) {
  __shared__ int table[256];
  int i = blockIdx.x * 256 + threadIdx.x;
  table[threadIdx.x] = i < n ? a[i] : 0;
  __syncthreads();
  for (int half = 128; half > 0; half /= 2) {
    if ((int)threadIdx.x < half) table[threadIdx.x] += table[threadIdx.x + half];
    __syncthreads();
  }
  if (threadIdx.x == 0) atomicAdd(total, table[0]);
}

int main() {
  const int n = 100000;
  std::vector<int> a(n);
  for (int i = 0; i < n; i++) a[i] = i % 100;
  int *on_card, *on_total, total = 0;
  cudaMalloc(&on_card, n * sizeof(int));
  cudaMalloc(&on_total, sizeof(int));
  cudaMemset(on_total, 0, sizeof(int));
  cudaMemcpy(on_card, a.data(), n * sizeof(int), cudaMemcpyHostToDevice);
  sum<<<(n + 255) / 256, 256>>>(on_card, n, on_total);
  cudaMemcpy(&total, on_total, sizeof(int), cudaMemcpyDeviceToHost);
  printf("the sum is %d\n", total);
}
```

# Thirty-two in step
Inside a block, threads march in groups of 32, a **warp**. They do the same instruction at the same moment. So they can hand each other numbers directly, with no table at all.

`__shfl_down_sync(all, value, d)` gives me the value of the thread `d` places on. `all` is `0xffffffff`: every one takes part.

With d = 16, 8, 4, 2, 1 the first thread ends up with the sum of all 32. No shared memory, no barrier.

> **Try it.** Write the loop.

```cuda start shuffle.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void sums(const int *a, int *out) {
  int value = a[blockIdx.x * 32 + threadIdx.x];
  // d = 16, 8, 4, 2, 1: add the value of the one d places on
  if (threadIdx.x == 0) out[blockIdx.x] = value;
}

int main() {
  const int warps = 10, n = warps * 32;
  std::vector<int> a(n), out(warps);
  for (int i = 0; i < n; i++) a[i] = i;
  int *on_a, *on_out;
  cudaMalloc(&on_a, n * sizeof(int));
  cudaMalloc(&on_out, warps * sizeof(int));
  cudaMemcpy(on_a, a.data(), n * sizeof(int), cudaMemcpyHostToDevice);
  sums<<<warps, 32>>>(on_a, on_out);
  cudaMemcpy(out.data(), on_out, warps * sizeof(int), cudaMemcpyDeviceToHost);
  for (int one : out) printf("%d ", one);
  printf("\n");
}
```
```expect
496 1520 2544 3568 4592 5616 6640 7664 8688 9712
```
```done
Threads that march in step are why this works, and why an if that splits them is dear.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void sums(const int *a, int *out) {
  int value = a[blockIdx.x * 32 + threadIdx.x];
  for (int d = 16; d > 0; d /= 2) value += __shfl_down_sync(0xffffffff, value, d);
  if (threadIdx.x == 0) out[blockIdx.x] = value;
}

int main() {
  const int warps = 10, n = warps * 32;
  std::vector<int> a(n), out(warps);
  for (int i = 0; i < n; i++) a[i] = i;
  int *on_a, *on_out;
  cudaMalloc(&on_a, n * sizeof(int));
  cudaMalloc(&on_out, warps * sizeof(int));
  cudaMemcpy(on_a, a.data(), n * sizeof(int), cudaMemcpyHostToDevice);
  sums<<<warps, 32>>>(on_a, on_out);
  cudaMemcpy(out.data(), on_out, warps * sizeof(int), cudaMemcpyDeviceToHost);
  for (int one : out) printf("%d ", one);
  printf("\n");
}
```

# How many of each?
A **histogram**: how often is each value there? Each thread adds 1 to the box of its number. Two may have the same, so it takes `atomicAdd`.

If all go straight to the card's main memory, they queue there. Better: each block counts on **its own table** first, where atomics are quick, and hands over 16 sums at the end.

The table is not empty when a block begins. Somebody has to wipe it, and all must wait for that.

> **Try it.** Write the two counting lines. The barriers are there.

```cuda start histogram.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void histogram(const unsigned char *a, int n, int *boxes) {
  __shared__ int table[16];
  if (threadIdx.x < 16) table[threadIdx.x] = 0;
  __syncthreads();
  for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += gridDim.x * blockDim.x) {
    int box = a[i] / 16;
    (void)box;                          // count it on the table
  }
  __syncthreads();
  // the first sixteen threads hand over one box each
}

int main() {
  const int n = 200000;
  std::vector<unsigned char> a(n);
  for (int i = 0; i < n; i++) a[i] = (i % 256 + i % 97) / 2;
  unsigned char *on_a;
  int *on_boxes, boxes[16];
  cudaMalloc(&on_a, n);
  cudaMalloc(&on_boxes, sizeof boxes);
  cudaMemset(on_boxes, 0, sizeof boxes);
  cudaMemcpy(on_a, a.data(), n, cudaMemcpyHostToDevice);
  histogram<<<32, 256>>>(on_a, n, on_boxes);
  cudaMemcpy(boxes, on_boxes, sizeof boxes, cudaMemcpyDeviceToHost);
  int total = 0, wrong = 0, want[16] = {};
  for (auto one : a) want[one / 16]++;
  printf("@bars boxes [");
  for (int i = 0; i < 16; i++) {
    printf("%s%d", i ? ", " : "", boxes[i]);
    total += boxes[i], wrong += boxes[i] != want[i];
  }
  printf("]\n%d counted, %d boxes wrong\n", total, wrong);
}
```
```expect
200000 counted, 0 boxes wrong
```
```done
Look at the loop too: 32 blocks go through all 200,000, each thread taking every 8192nd number.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void histogram(const unsigned char *a, int n, int *boxes) {
  __shared__ int table[16];
  if (threadIdx.x < 16) table[threadIdx.x] = 0;
  __syncthreads();
  for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += gridDim.x * blockDim.x) atomicAdd(&table[a[i] / 16], 1);
  __syncthreads();
  if (threadIdx.x < 16) atomicAdd(&boxes[threadIdx.x], table[threadIdx.x]);
}

int main() {
  const int n = 200000;
  std::vector<unsigned char> a(n);
  for (int i = 0; i < n; i++) a[i] = (i % 256 + i % 97) / 2;
  unsigned char *on_a;
  int *on_boxes, boxes[16];
  cudaMalloc(&on_a, n);
  cudaMalloc(&on_boxes, sizeof boxes);
  cudaMemset(on_boxes, 0, sizeof boxes);
  cudaMemcpy(on_a, a.data(), n, cudaMemcpyHostToDevice);
  histogram<<<32, 256>>>(on_a, n, on_boxes);
  cudaMemcpy(boxes, on_boxes, sizeof boxes, cudaMemcpyDeviceToHost);
  int total = 0, wrong = 0, want[16] = {};
  for (auto one : a) want[one / 16]++;
  for (int i = 0; i < 16; i++) total += boxes[i], wrong += boxes[i] != want[i];
  printf("%d counted, %d boxes wrong\n", total, wrong);
}
```

# Two sheets of paper
A metal plate, hot at the top. Each place takes on the mean of its four neighbours, over and over, and the heat spreads.

If all read and write the same sheet, some see new values and some old ones. So use **two**: read from one, write to the other, then swap the pointers. Nothing is copied.

Weather, water and car bodies in the wind are worked out this way. It is called a stencil.

- Play the grid.

> **Try it.** Write the kernel's last line, and the swap in `main`.

```cuda start heat.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <utility>
#include <vector>
const int N = 24;

__global__ void spread(const float *from, float *to) {
  int x = blockIdx.x * 8 + threadIdx.x, y = blockIdx.y * 8 + threadIdx.y;
  int i = y * N + x;
  if (x == 0 || y == 0 || x == N - 1 || y == N - 1) { to[i] = from[i]; return; }   // the edge stays
  to[i] = from[i];                       // the mean of left, right, above and below
}

int main() {
  std::vector<float> plate(N * N, 0);
  for (int x = 0; x < N; x++) plate[x] = 100;
  float *a, *b;
  cudaMalloc(&a, N * N * sizeof(float));
  cudaMalloc(&b, N * N * sizeof(float));
  cudaMemcpy(a, plate.data(), N * N * sizeof(float), cudaMemcpyHostToDevice);
  for (int step = 1; step <= 600; step++) {
    spread<<<dim3(N / 8, N / 8), dim3(8, 8)>>>(a, b);
    // now the new one is in b, and the next step reads from a
    if (step % 30) continue;
    cudaMemcpy(plate.data(), a, N * N * sizeof(float), cudaMemcpyDeviceToHost);
    printf("@grid plate [");
    for (int i = 0; i < N * N; i++)
      printf("%s%.0f%s", i % N ? "," : i ? ",[" : "[", plate[i], i % N == N - 1 ? "]" : "");
    printf("]\n");
  }
  printf("in the middle: %.0f\n", plate[N / 2 * N + N / 2]);
}
```
```expect
in the middle: 23
```
```done
Swapping two pointers is free. Copying a sheet every step would cost more than the work itself.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <utility>
#include <vector>
const int N = 24;

__global__ void spread(const float *from, float *to) {
  int x = blockIdx.x * 8 + threadIdx.x, y = blockIdx.y * 8 + threadIdx.y;
  int i = y * N + x;
  if (x == 0 || y == 0 || x == N - 1 || y == N - 1) { to[i] = from[i]; return; }
  to[i] = (from[i - 1] + from[i + 1] + from[i - N] + from[i + N]) / 4;
}

int main() {
  std::vector<float> plate(N * N, 0);
  for (int x = 0; x < N; x++) plate[x] = 100;
  float *a, *b;
  cudaMalloc(&a, N * N * sizeof(float));
  cudaMalloc(&b, N * N * sizeof(float));
  cudaMemcpy(a, plate.data(), N * N * sizeof(float), cudaMemcpyHostToDevice);
  for (int step = 1; step <= 600; step++) {
    spread<<<dim3(N / 8, N / 8), dim3(8, 8)>>>(a, b);
    std::swap(a, b);
  }
  cudaMemcpy(plate.data(), a, N * N * sizeof(float), cudaMemcpyDeviceToHost);
  printf("in the middle: %.0f\n", plate[N / 2 * N + N / 2]);
}
```
