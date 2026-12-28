workspace: cuda | CUDA
project: cu3 | 3 · Real work

# Multiply two tables
## One thread a place
The most important kernel in the world: nearly all of a language model is this. Place (row, column) of the result is the row of A times the column of B, added up.

One thread for each place of the result. Each loops along its row and column. No two write to the same place, so there is no race.

```diagram
across
title: Place (row, column) of C is row `row` of A against column `column` of B, multiplied pair by pair and added up
a[A: row row]:::0 --> times(times, pair by pair, added up):::5
b[B: column column]:::1 --> times
times --> c[C at row, column]:::3
```

It works, and it is far from the fastest. Going down a column jumps through memory, and neighbouring threads read the same rows again and again. The real ones cut the tables into tiles that fit on a block's shared table.

> **Try it.** Write the loop.

```cuda start matmul.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void multiply(const float *a, const float *b, float *c, int n) {
  int column = blockIdx.x * blockDim.x + threadIdx.x;
  int row = blockIdx.y * blockDim.y + threadIdx.y;
  if (row >= n || column >= n) return;
  float sum = 0;
  // along row `row` of a, and down column `column` of b
  c[row * n + column] = sum;
}

int main() {
  const int n = 100, bytes = n * n * sizeof(float);
  std::vector<float> a(n * n), b(n * n), c(n * n);
  for (int i = 0; i < n * n; i++) a[i] = i % 7, b[i] = i % 5 - 1;
  float *on_a, *on_b, *on_c;
  cudaMalloc(&on_a, bytes), cudaMalloc(&on_b, bytes), cudaMalloc(&on_c, bytes);
  cudaMemcpy(on_a, a.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemcpy(on_b, b.data(), bytes, cudaMemcpyHostToDevice);
  dim3 grid((n + 15) / 16, (n + 15) / 16), block(16, 16);
  multiply<<<grid, block>>>(on_a, on_b, on_c, n);
  cudaMemcpy(c.data(), on_c, bytes, cudaMemcpyDeviceToHost);
  int wrong = 0;
  for (int r = 0; r < n; r++)
    for (int k = 0; k < n; k++) {
      float sum = 0;
      for (int i = 0; i < n; i++) sum += a[r * n + i] * b[i * n + k];
      wrong += sum != c[r * n + k];
    }
  printf("%d of %d places are wrong\n", wrong, n * n);
}
```
```expect
0 of 10000 places are wrong
```
```done
n³ steps, and n² of them at once.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void multiply(const float *a, const float *b, float *c, int n) {
  int column = blockIdx.x * blockDim.x + threadIdx.x;
  int row = blockIdx.y * blockDim.y + threadIdx.y;
  if (row >= n || column >= n) return;
  float sum = 0;
  for (int i = 0; i < n; i++) sum += a[row * n + i] * b[i * n + column];
  c[row * n + column] = sum;
}

int main() {
  const int n = 100, bytes = n * n * sizeof(float);
  std::vector<float> a(n * n), b(n * n), c(n * n);
  for (int i = 0; i < n * n; i++) a[i] = i % 7, b[i] = i % 5 - 1;
  float *on_a, *on_b, *on_c;
  cudaMalloc(&on_a, bytes), cudaMalloc(&on_b, bytes), cudaMalloc(&on_c, bytes);
  cudaMemcpy(on_a, a.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemcpy(on_b, b.data(), bytes, cudaMemcpyHostToDevice);
  dim3 grid((n + 15) / 16, (n + 15) / 16), block(16, 16);
  multiply<<<grid, block>>>(on_a, on_b, on_c, n);
  cudaMemcpy(c.data(), on_c, bytes, cudaMemcpyDeviceToHost);
  int wrong = 0;
  for (int r = 0; r < n; r++)
    for (int k = 0; k < n; k++) {
      float sum = 0;
      for (int i = 0; i < n; i++) sum += a[r * n + i] * b[i * n + k];
      wrong += sum != c[r * n + k];
    }
  printf("%d of %d places are wrong\n", wrong, n * n);
}
```

## Tiles on the table
Each thread above reads `2n` numbers from the card's memory, and its neighbours read most of the same ones. In tiles of 16, a block puts a 16 by 16 piece of A and of B on its shared table once, and all 256 threads read them there.

| Way | Reads from the card's memory for each place |
|---|---:|
| One thread a place | 200 |
| In tiles of 16 | 13 |

The early `return` has to go: every thread must reach both barriers, and a thread past the edge still helps to load the tile, with 0.

**In practice.** A library called CUTLASS uses tiles inside tiles. A block shares a tile in fast memory, and each thread can keep a smaller piece of the calculation in its own registers.

> **Further.** Write the four parts inside the tile loop.

```cuda start tiled.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void multiply(const float *a, const float *b, float *c, int n) {
  __shared__ float ta[16][16], tb[16][16];
  int column = blockIdx.x * 16 + threadIdx.x, row = blockIdx.y * 16 + threadIdx.y;
  float sum = 0;
  for (int t = 0; t < (n + 15) / 16; t++) {
    int across = t * 16 + threadIdx.x, down = t * 16 + threadIdx.y;
    // 1. put a at (row, across) and b at (down, column) on the two tiles, or 0 past the edge
    // 2. wait for the tiles
    // 3. add the 16 products of this tile's row and column
    // 4. wait again, before the next tile is put over this one
    (void)across, (void)down;
  }
  if (row < n && column < n) c[row * n + column] = sum;
}

int main() {
  const int n = 100, bytes = n * n * sizeof(float);
  std::vector<float> a(n * n), b(n * n), c(n * n);
  for (int i = 0; i < n * n; i++) a[i] = i % 7, b[i] = i % 5 - 1;
  float *on_a, *on_b, *on_c;
  cudaMalloc(&on_a, bytes), cudaMalloc(&on_b, bytes), cudaMalloc(&on_c, bytes);
  cudaMemcpy(on_a, a.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemcpy(on_b, b.data(), bytes, cudaMemcpyHostToDevice);
  dim3 grid((n + 15) / 16, (n + 15) / 16), block(16, 16);
  multiply<<<grid, block>>>(on_a, on_b, on_c, n);
  cudaMemcpy(c.data(), on_c, bytes, cudaMemcpyDeviceToHost);
  int wrong = 0;
  for (int r = 0; r < n; r++)
    for (int k = 0; k < n; k++) {
      float sum = 0;
      for (int i = 0; i < n; i++) sum += a[r * n + i] * b[i * n + k];
      wrong += sum != c[r * n + k];
    }
  printf("%d of %d places are wrong\n", wrong, n * n);
}
```
```expect
0 of 10000 places are wrong
```
```done
The same sums, read sixteen times less from memory. Each tile is put down and taken up between two barriers, as in "The room they share".
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void multiply(const float *a, const float *b, float *c, int n) {
  __shared__ float ta[16][16], tb[16][16];
  int column = blockIdx.x * 16 + threadIdx.x, row = blockIdx.y * 16 + threadIdx.y;
  float sum = 0;
  for (int t = 0; t < (n + 15) / 16; t++) {
    int across = t * 16 + threadIdx.x, down = t * 16 + threadIdx.y;
    ta[threadIdx.y][threadIdx.x] = row < n && across < n ? a[row * n + across] : 0;
    tb[threadIdx.y][threadIdx.x] = down < n && column < n ? b[down * n + column] : 0;
    __syncthreads();
    for (int k = 0; k < 16; k++) sum += ta[threadIdx.y][k] * tb[k][threadIdx.x];
    __syncthreads();
  }
  if (row < n && column < n) c[row * n + column] = sum;
}

int main() {
  const int n = 100, bytes = n * n * sizeof(float);
  std::vector<float> a(n * n), b(n * n), c(n * n);
  for (int i = 0; i < n * n; i++) a[i] = i % 7, b[i] = i % 5 - 1;
  float *on_a, *on_b, *on_c;
  cudaMalloc(&on_a, bytes), cudaMalloc(&on_b, bytes), cudaMalloc(&on_c, bytes);
  cudaMemcpy(on_a, a.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemcpy(on_b, b.data(), bytes, cudaMemcpyHostToDevice);
  dim3 grid((n + 15) / 16, (n + 15) / 16), block(16, 16);
  multiply<<<grid, block>>>(on_a, on_b, on_c, n);
  cudaMemcpy(c.data(), on_c, bytes, cudaMemcpyDeviceToHost);
  int wrong = 0;
  for (int r = 0; r < n; r++)
    for (int k = 0; k < n; k++) {
      float sum = 0;
      for (int i = 0; i < n; i++) sum += a[r * n + i] * b[i * n + k];
      wrong += sum != c[r * n + k];
    }
  printf("%d of %d places are wrong\n", wrong, n * n);
}
```

# Everyone pulls at everyone
## n² pulls
In a cluster of stars each is pulled by all the others. For n stars that is n² pulls, and each is worked out by itself: just what a card is for.

One thread for one star. It goes over all, adds up the pulls, and changes only **its own** speed.

The pull of a star at distance d is `1 / d²`, along the way to it. The little `SOFT` keeps it from getting without end where two meet.

- Play the bars. They show how many stars stand where, from left to right.

> **Try it.** Write what is added to `ax` and `ay`: `dx` and `dy`, each over d³.

```cuda start stars.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>
const int N = 512;
const float SOFT = 0.02f, DT = 0.01f;

__global__ void pull(const float2 *place, float2 *speed) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  float ax = 0, ay = 0;
  for (int j = 0; j < N; j++) {
    float dx = place[j].x - place[i].x, dy = place[j].y - place[i].y;
    float d = sqrtf(dx * dx + dy * dy + SOFT);
    (void)d;
  }
  speed[i].x += ax / N * DT;
  speed[i].y += ay / N * DT;
}

__global__ void move(float2 *place, const float2 *speed) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  place[i].x += speed[i].x * DT;
  place[i].y += speed[i].y * DT;
}

int main() {
  std::vector<float2> p(N), v(N, make_float2(0, 0));
  auto spread = [](int i, int by) { return (i * by % N) * 2.0f / N - 1; };
  for (int i = 0; i < N; i++) p[i] = make_float2(spread(i, 37), spread(i, 101));
  float2 *on_p, *on_v;
  cudaMalloc(&on_p, N * sizeof(float2)), cudaMalloc(&on_v, N * sizeof(float2));
  cudaMemcpy(on_p, p.data(), N * sizeof(float2), cudaMemcpyHostToDevice);
  cudaMemcpy(on_v, v.data(), N * sizeof(float2), cudaMemcpyHostToDevice);
  for (int step = 0; step <= 150; step++) {
    if (step % 5 == 0) {
      cudaMemcpy(p.data(), on_p, N * sizeof(float2), cudaMemcpyDeviceToHost);
      int at[20] = {};
      for (auto one : p) if (one.x > -1 && one.x < 1) at[(int)((one.x + 1) * 10)]++;
      printf("@bars stars [");
      for (int i = 0; i < 20; i++) printf("%s%d", i ? "," : "", at[i]);
      printf("]\n");
    }
    pull<<<N / 128, 128>>>(on_p, on_v);
    move<<<N / 128, 128>>>(on_p, on_v);
  }
  float far = 0, x = 0;
  for (auto one : p) far += sqrtf(one.x * one.x + one.y * one.y) / N, x += one.x / N;
  printf("%s, ", far < 0.6f ? "they have come closer" : "they stay apart");
  printf("%s\n", fabsf(x) < 0.02f ? "and the middle stays" : "and the middle moves");
}
```
```expect
they have come closer, and the middle stays
```
```cuda tests
// `pull` once, on stars of its own: one at (0, 0), and the other 511 all at (3, 4), so that every pull is known.
static void check_pull() {
  const int n = 512, bytes = n * sizeof(float2);
  std::vector<float2> place(n, make_float2(3, 4)), speed(n, make_float2(0, 0));
  place[0] = make_float2(0, 0);
  float2 *on_place, *on_speed;
  cudaMalloc(&on_place, bytes), cudaMalloc(&on_speed, bytes);
  cudaMemcpy(on_place, place.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemcpy(on_speed, speed.data(), bytes, cudaMemcpyHostToDevice);
  pull<<<4, 128>>>(on_place, on_speed);
  cudaMemcpy(speed.data(), on_speed, bytes, cudaMemcpyDeviceToHost);
  cudaFree(on_place), cudaFree(on_speed);
  double d = sqrt(3.0 * 3 + 4 * 4 + 0.02), one = 0.01 / 512 / (d * d * d);
  for (int i = 0; i < n; i++) {
    // The one is pulled by 511, and each of the others by the one alone, the other way.
    double times = i ? -one : 511 * one, x = 3 * times, y = 4 * times;
    if (fabs(speed[i].x - x) < 0.01 * fabs(x) && fabs(speed[i].y - y) < 0.01 * fabs(y)) continue;
    printf("@no A star at (%d, %d) that is pulled by %d at (%d, %d) should get the speed (%.2g, %.2g) in one step, and gets (%.2g, %.2g). Add dx and dy, each over d three times.\n", i ? 3 : 0, i ? 4 : 0, i ? 1 : 511, i ? 0 : 3, i ? 0 : 4, x, y, speed[i].x, speed[i].y);
    return;
  }
  printf("@ok Each pull is dx and dy over d³.\n");
}
int main() { check_pull();
```
```done
Two kernels, and not one: if places moved while others still read them, every star would see another sky.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>
const int N = 512;
const float SOFT = 0.02f, DT = 0.01f;

__global__ void pull(const float2 *place, float2 *speed) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  float ax = 0, ay = 0;
  for (int j = 0; j < N; j++) {
    float dx = place[j].x - place[i].x, dy = place[j].y - place[i].y;
    float d = sqrtf(dx * dx + dy * dy + SOFT);
    ax += dx / (d * d * d);
    ay += dy / (d * d * d);
  }
  speed[i].x += ax / N * DT;
  speed[i].y += ay / N * DT;
}

__global__ void move(float2 *place, const float2 *speed) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  place[i].x += speed[i].x * DT;
  place[i].y += speed[i].y * DT;
}

int main() {
  std::vector<float2> p(N), v(N, make_float2(0, 0));
  auto spread = [](int i, int by) { return (i * by % N) * 2.0f / N - 1; };
  for (int i = 0; i < N; i++) p[i] = make_float2(spread(i, 37), spread(i, 101));
  float2 *on_p, *on_v;
  cudaMalloc(&on_p, N * sizeof(float2)), cudaMalloc(&on_v, N * sizeof(float2));
  cudaMemcpy(on_p, p.data(), N * sizeof(float2), cudaMemcpyHostToDevice);
  cudaMemcpy(on_v, v.data(), N * sizeof(float2), cudaMemcpyHostToDevice);
  for (int step = 0; step <= 150; step++) {
    if (step % 5 == 0) cudaMemcpy(p.data(), on_p, N * sizeof(float2), cudaMemcpyDeviceToHost);
    pull<<<N / 128, 128>>>(on_p, on_v);
    move<<<N / 128, 128>>>(on_p, on_v);
  }
  float far = 0, x = 0;
  for (auto one : p) far += sqrtf(one.x * one.x + one.y * one.y) / N, x += one.x / N;
  printf("%s, ", far < 0.6f ? "they have come closer" : "they stay apart");
  printf("%s\n", fabsf(x) < 0.02f ? "and the middle stays" : "and the middle moves");
}
```
```cuda fails over-d-squared
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>
const int N = 512;
const float SOFT = 0.02f, DT = 0.01f;

__global__ void pull(const float2 *place, float2 *speed) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  float ax = 0, ay = 0;
  for (int j = 0; j < N; j++) {
    float dx = place[j].x - place[i].x, dy = place[j].y - place[i].y;
    float d = sqrtf(dx * dx + dy * dy + SOFT);
    ax += dx / (d * d);
    ay += dy / (d * d);
  }
  speed[i].x += ax / N * DT;
  speed[i].y += ay / N * DT;
}

__global__ void move(float2 *place, const float2 *speed) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  place[i].x += speed[i].x * DT;
  place[i].y += speed[i].y * DT;
}

int main() {
  std::vector<float2> p(N), v(N, make_float2(0, 0));
  auto spread = [](int i, int by) { return (i * by % N) * 2.0f / N - 1; };
  for (int i = 0; i < N; i++) p[i] = make_float2(spread(i, 37), spread(i, 101));
  float2 *on_p, *on_v;
  cudaMalloc(&on_p, N * sizeof(float2)), cudaMalloc(&on_v, N * sizeof(float2));
  cudaMemcpy(on_p, p.data(), N * sizeof(float2), cudaMemcpyHostToDevice);
  cudaMemcpy(on_v, v.data(), N * sizeof(float2), cudaMemcpyHostToDevice);
  for (int step = 0; step <= 150; step++) {
    if (step % 5 == 0) cudaMemcpy(p.data(), on_p, N * sizeof(float2), cudaMemcpyDeviceToHost);
    pull<<<N / 128, 128>>>(on_p, on_v);
    move<<<N / 128, 128>>>(on_p, on_v);
  }
  float far = 0, x = 0;
  for (auto one : p) far += sqrtf(one.x * one.x + one.y * one.y) / N, x += one.x / N;
  printf("%s, ", far < 0.6f ? "they have come closer" : "they stay apart");
  printf("%s\n", fabsf(x) < 0.02f ? "and the middle stays" : "and the middle moves");
}
```

## Stars on the table
Every thread reads every star's place from the card's memory: 512 threads, 512 reads each. The places are the same for all, so a block can put 128 of them on its table, let all its threads work through those, and then take the next 128.

**In practice.** The Barnes–Hut method groups stars that are far away and works out their pull as if their mass were gathered at one point. It saves work at the cost of an approximation.

> **Further.** One step of pulls, worked in tiles of 128, is held to the processor's own sum for each star. Write the two lines the comments ask for.

```cuda start tilestars.cu
#include <cuda_runtime.h>
#include <cmath>
#include <cstdio>
#include <vector>
const int N = 512, T = 128;
const float SOFT = 0.02f;

__global__ void pull(const float2 *place, float2 *push) {
  __shared__ float2 tile[T];
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  float2 me = place[i];
  float ax = 0, ay = 0;
  for (int first = 0; first < N; first += T) {
    // put this round's 128 stars on the tile, and wait for all of it
    for (int j = 0; j < T; j++) {
      float dx = tile[j].x - me.x, dy = tile[j].y - me.y;
      float d = sqrtf(dx * dx + dy * dy + SOFT);
      ax += dx / (d * d * d);
      ay += dy / (d * d * d);
    }
    // wait before the next round's stars are put over these
  }
  push[i] = make_float2(ax / N, ay / N);
}

int main() {
  std::vector<float2> p(N), push(N);
  auto spread = [](int i, int by) { return (i * by % N) * 2.0f / N - 1; };
  for (int i = 0; i < N; i++) p[i] = make_float2(spread(i, 37), spread(i, 101));
  float2 *on_p, *on_push;
  cudaMalloc(&on_p, N * sizeof(float2)), cudaMalloc(&on_push, N * sizeof(float2));
  cudaMemcpy(on_p, p.data(), N * sizeof(float2), cudaMemcpyHostToDevice);
  pull<<<N / T, T>>>(on_p, on_push);
  cudaMemcpy(push.data(), on_push, N * sizeof(float2), cudaMemcpyDeviceToHost);
  int same = 0;
  for (int i = 0; i < N; i++) {
    double ax = 0, ay = 0;
    for (int j = 0; j < N; j++) {
      double dx = p[j].x - p[i].x, dy = p[j].y - p[i].y, d = sqrt(dx * dx + dy * dy + SOFT);
      ax += dx / (d * d * d), ay += dy / (d * d * d);
    }
    same += fabs(push[i].x - ax / N) < 1e-3 && fabs(push[i].y - ay / N) < 1e-3;
  }
  printf("the card's pulls match the processor's at %d of %d stars\n", same, N);
}
```
```expect
the card's pulls match the processor's at 512 of 512 stars
```
```done
Four rounds of 128 stars, each read from the card's memory once for the whole block. The second barrier matters as much as the first: without it, a fast thread puts the next stars down over ones a slow thread is still reading.
```
```cuda answer
#include <cuda_runtime.h>
#include <cmath>
#include <cstdio>
#include <vector>
const int N = 512, T = 128;
const float SOFT = 0.02f;

__global__ void pull(const float2 *place, float2 *push) {
  __shared__ float2 tile[T];
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  float2 me = place[i];
  float ax = 0, ay = 0;
  for (int first = 0; first < N; first += T) {
    tile[threadIdx.x] = place[first + threadIdx.x];
    __syncthreads();
    for (int j = 0; j < T; j++) {
      float dx = tile[j].x - me.x, dy = tile[j].y - me.y;
      float d = sqrtf(dx * dx + dy * dy + SOFT);
      ax += dx / (d * d * d);
      ay += dy / (d * d * d);
    }
    __syncthreads();
  }
  push[i] = make_float2(ax / N, ay / N);
}

int main() {
  std::vector<float2> p(N), push(N);
  auto spread = [](int i, int by) { return (i * by % N) * 2.0f / N - 1; };
  for (int i = 0; i < N; i++) p[i] = make_float2(spread(i, 37), spread(i, 101));
  float2 *on_p, *on_push;
  cudaMalloc(&on_p, N * sizeof(float2)), cudaMalloc(&on_push, N * sizeof(float2));
  cudaMemcpy(on_p, p.data(), N * sizeof(float2), cudaMemcpyHostToDevice);
  pull<<<N / T, T>>>(on_p, on_push);
  cudaMemcpy(push.data(), on_push, N * sizeof(float2), cudaMemcpyDeviceToHost);
  int same = 0;
  for (int i = 0; i < N; i++) {
    double ax = 0, ay = 0;
    for (int j = 0; j < N; j++) {
      double dx = p[j].x - p[i].x, dy = p[j].y - p[i].y, d = sqrt(dx * dx + dy * dy + SOFT);
      ax += dx / (d * d * d), ay += dy / (d * d * d);
    }
    same += fabs(push[i].x - ax / N) < 1e-3 && fabs(push[i].y - ay / N) < 1e-3;
  }
  printf("the card's pulls match the processor's at %d of %d stars\n", same, N);
}
```

# Keep only some
## Where do I go?
From a list, keep the numbers above 0, close together and **in their order**. A processor does it with one loop and a counter. Here every thread must know where its number goes, all at once.

Three steps:

1. Each writes 1 if it stays, 0 if not.
2. A **running sum** of those, without one's own: how many that stay stand before me? That is just my new place!
3. Each that stays writes itself there.

```diagram
across
title: Keep the numbers above 0: mark, a running sum of the marks, and each kept number goes to its sum
a[-3, 5, 2, -1, 7]:::0 --> marks[marks: 0, 1, 1, 0, 1]:::1
marks --> before[before me: 0, 0, 1, 2, 2]:::2
before --> out(5, 2, 7):::3
```

The running sum is a kernel you write in *Parallel algorithms*. Here the processor does it.

> **Try it.** Write both kernels.

```cuda start keep.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void mark(const int *a, int *stays) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  stays[i] = 0;
}

__global__ void place(const int *a, const int *stays, const int *before, int *out) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  (void)i;
}

int main() {
  const int n = 512, bytes = n * sizeof(int);
  std::vector<int> a(n), stays(n), before(n), out(n, -1);
  for (int i = 0; i < n; i++) a[i] = i * 37 % 101 - 50;
  int *on_a, *on_stays, *on_before, *on_out;
  cudaMalloc(&on_a, bytes), cudaMalloc(&on_stays, bytes);
  cudaMalloc(&on_before, bytes), cudaMalloc(&on_out, bytes);
  cudaMemcpy(on_a, a.data(), bytes, cudaMemcpyHostToDevice);
  mark<<<n / 128, 128>>>(on_a, on_stays);
  cudaMemcpy(stays.data(), on_stays, bytes, cudaMemcpyDeviceToHost);
  int kept = 0;
  for (int i = 0; i < n; i++) before[i] = kept, kept += stays[i];
  cudaMemcpy(on_before, before.data(), bytes, cudaMemcpyHostToDevice);
  place<<<n / 128, 128>>>(on_a, on_stays, on_before, on_out);
  cudaMemcpy(out.data(), on_out, bytes, cudaMemcpyDeviceToHost);
  std::vector<int> want;
  for (int one : a) if (one > 0) want.push_back(one);
  out.resize(kept);
  printf("%d kept, %s\n", kept, out == want ? "all in their order" : "but not those");
}
```
```expect
252 kept, all in their order
```
```cuda tests
// `place` on 128 numbers of its own, of which every other one stays and the last 28 do not: nothing may be written behind the last that stays.
static void check_place() {
  const int n = 128, bytes = n * sizeof(int);
  std::vector<int> a(n), stays(n), before(n), out(n, -1);
  int kept = 0, wrong = 0, behind = 0;
  for (int i = 0; i < n; i++) {
    stays[i] = i < 100 && i % 2;
    a[i] = stays[i] ? i : -i - 2;
    before[i] = kept, kept += stays[i];
  }
  int *on_a, *on_stays, *on_before, *on_out;
  cudaMalloc(&on_a, bytes), cudaMalloc(&on_stays, bytes);
  cudaMalloc(&on_before, bytes), cudaMalloc(&on_out, bytes);
  cudaMemcpy(on_a, a.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemcpy(on_stays, stays.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemcpy(on_before, before.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemcpy(on_out, out.data(), bytes, cudaMemcpyHostToDevice);
  place<<<1, 128>>>(on_a, on_stays, on_before, on_out);
  cudaMemcpy(out.data(), on_out, bytes, cudaMemcpyDeviceToHost);
  cudaFree(on_a), cudaFree(on_stays), cudaFree(on_before), cudaFree(on_out);
  for (int i = 0; i < kept; i++) wrong += out[i] != 2 * i + 1;
  for (int i = kept; i < n; i++) behind += out[i] != -1;
  if (behind) printf("@no Something is written behind the last number that stays. Only a thread whose number stays may write.\n");
  else if (wrong) printf("@no Of %d other numbers that stay, %d are not in their place. How many that stay stand before a number says where it goes.\n", kept, wrong);
  else printf("@ok Those that stay go to their places, and the others write nothing.\n");
}
int main() { check_place();
```
```done
"Where do I go?" answered by a running sum: you will find it in sorting, in trees and in particle systems.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void mark(const int *a, int *stays) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  stays[i] = a[i] > 0;
}

__global__ void place(const int *a, const int *stays, const int *before, int *out) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  if (stays[i]) out[before[i]] = a[i];
}

int main() {
  const int n = 512, bytes = n * sizeof(int);
  std::vector<int> a(n), stays(n), before(n), out(n, -1);
  for (int i = 0; i < n; i++) a[i] = i * 37 % 101 - 50;
  int *on_a, *on_stays, *on_before, *on_out;
  cudaMalloc(&on_a, bytes), cudaMalloc(&on_stays, bytes);
  cudaMalloc(&on_before, bytes), cudaMalloc(&on_out, bytes);
  cudaMemcpy(on_a, a.data(), bytes, cudaMemcpyHostToDevice);
  mark<<<n / 128, 128>>>(on_a, on_stays);
  cudaMemcpy(stays.data(), on_stays, bytes, cudaMemcpyDeviceToHost);
  int kept = 0;
  for (int i = 0; i < n; i++) before[i] = kept, kept += stays[i];
  cudaMemcpy(on_before, before.data(), bytes, cudaMemcpyHostToDevice);
  place<<<n / 128, 128>>>(on_a, on_stays, on_before, on_out);
  cudaMemcpy(out.data(), on_out, bytes, cudaMemcpyDeviceToHost);
  std::vector<int> want;
  for (int one : a) if (one > 0) want.push_back(one);
  out.resize(kept);
  printf("%d kept, %s\n", kept, out == want ? "all in their order" : "but not those");
}
```

## Or take a ticket
There is a quicker way when the order does not matter: each thread that keeps its number takes a ticket with `atomicAdd`, as in "When all count at once", and writes its number there. One kernel, and no running sum.

But who takes the first ticket is a race, so the kept numbers come in whatever order the threads came.

**In practice.** A sort that keeps equal items in their original order is called stable. When sorting numbers one digit at a time, starting with the last digit, keeping that order lets the work on earlier digits survive.

> **Then.** Write `keep`: if its number is above 0, a thread takes the next place with `atomicAdd` on `next` and writes its number there.

```cuda start ticketkeep.cu
#include <cuda_runtime.h>
#include <algorithm>
#include <cstdio>
#include <vector>

__global__ void keep(const int *a, int *next, int *out) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  (void)i;
}

int main() {
  const int n = 512, bytes = n * sizeof(int);
  std::vector<int> a(n), out(n, -1);
  for (int i = 0; i < n; i++) a[i] = i * 37 % 101 - 50;
  int *on_a, *on_next, *on_out, kept = 0;
  cudaMalloc(&on_a, bytes), cudaMalloc(&on_out, bytes), cudaMalloc(&on_next, sizeof(int));
  cudaMemset(on_next, 0, sizeof(int));
  cudaMemcpy(on_a, a.data(), bytes, cudaMemcpyHostToDevice);
  keep<<<n / 128, 128>>>(on_a, on_next, on_out);
  cudaMemcpy(&kept, on_next, sizeof(int), cudaMemcpyDeviceToHost);
  cudaMemcpy(out.data(), on_out, bytes, cudaMemcpyDeviceToHost);
  std::vector<int> want;
  for (int one : a) if (one > 0) want.push_back(one);
  out.resize(kept);
  bool ordered = out == want;
  std::sort(out.begin(), out.end()), std::sort(want.begin(), want.end());
  const char *same = out == want ? "the same numbers" : "not the same numbers";
  printf("%d kept, %s, %s\n", kept, same, ordered ? "in their order" : "in another order");
}
```
```expect
252 kept, the same numbers, in another order
or 252 kept, the same numbers, in their order
```
```cuda tests
#ifdef __CUDACC__
static struct Looked { ~Looked() { printf("@ok It was kept on a card.\n"); } } looked;
#else
static struct Looked {
  ~Looked() { printf(here::adds ? "@ok Each place is handed out in one step.\n" : "@no Two threads could still take one place. Hand them out with atomicAdd.\n"); }
} looked;
#endif
```
```done
The same 252 numbers, in whatever order the threads came. Run it twice: the order may change, and the numbers never do.
```
```cuda answer
#include <cuda_runtime.h>
#include <algorithm>
#include <cstdio>
#include <vector>

__global__ void keep(const int *a, int *next, int *out) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  if (a[i] > 0) out[atomicAdd(next, 1)] = a[i];
}

int main() {
  const int n = 512, bytes = n * sizeof(int);
  std::vector<int> a(n), out(n, -1);
  for (int i = 0; i < n; i++) a[i] = i * 37 % 101 - 50;
  int *on_a, *on_next, *on_out, kept = 0;
  cudaMalloc(&on_a, bytes), cudaMalloc(&on_out, bytes), cudaMalloc(&on_next, sizeof(int));
  cudaMemset(on_next, 0, sizeof(int));
  cudaMemcpy(on_a, a.data(), bytes, cudaMemcpyHostToDevice);
  keep<<<n / 128, 128>>>(on_a, on_next, on_out);
  cudaMemcpy(&kept, on_next, sizeof(int), cudaMemcpyDeviceToHost);
  cudaMemcpy(out.data(), on_out, bytes, cudaMemcpyDeviceToHost);
  std::vector<int> want;
  for (int one : a) if (one > 0) want.push_back(one);
  out.resize(kept);
  bool ordered = out == want;
  std::sort(out.begin(), out.end()), std::sort(want.begin(), want.end());
  const char *same = out == want ? "the same numbers" : "not the same numbers";
  printf("%d kept, %s, %s\n", kept, same, ordered ? "in their order" : "in another order");
}
```

# Learn on the card
## A line, learned
Put it together: a model that learns, on the card. It is the line of the machine learning course, `y = w·x + b`, with 4096 examples.

Each step: every thread works out its example's error and its share of the two slopes. Those are added up, and the processor takes the step.

Adding up floats with atomics gives a slightly different sum each time: the order changes, and so does the rounding. That is no mistake. But never compare such sums with `==`.

> **Try it.** Write what is added: the slope for `w` is `2 · error · x / n`, the one for `b` is `2 · error / n`.

```cuda start learn.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void slopes(const float *x, const float *y, int n, float w, float b, float *out) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  if (i >= n) return;
  float error = w * x[i] + b - y[i];
  atomicAdd(&out[2], error * error / n);          // the loss
}

int main() {
  const int n = 4096, bytes = n * sizeof(float);
  std::vector<float> x(n), y(n);
  for (int i = 0; i < n; i++) x[i] = (i * 619 % n) / (float)n, y[i] = 3 * x[i] + 2;
  float *on_x, *on_y, *on_out, out[3], w = 0, b = 0;
  cudaMalloc(&on_x, bytes), cudaMalloc(&on_y, bytes), cudaMalloc(&on_out, sizeof out);
  cudaMemcpy(on_x, x.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemcpy(on_y, y.data(), bytes, cudaMemcpyHostToDevice);
  for (int step = 0; step < 300; step++) {
    cudaMemset(on_out, 0, sizeof out);
    slopes<<<n / 256, 256>>>(on_x, on_y, n, w, b, on_out);
    cudaMemcpy(out, on_out, sizeof out, cudaMemcpyDeviceToHost);
    w -= 0.5f * out[0];
    b -= 0.5f * out[1];
    if (step % 5 == 0) printf("@line loss %d %g\n", step, out[2]);
  }
  printf("y = %.1f x + %.1f\n", w, b);
}
```
```expect
y = 3.0 x + 2.0
```
```cuda tests
// `slopes` once on 4096 examples of its own, with w = 1 and b = 1: what it adds up for w and for b.
static void check_give(const std::vector<float> &x, const std::vector<float> &y, float *out) {
  const int n = 4096, bytes = n * sizeof(float);
  float *on_x, *on_y, *on_out;
  cudaMalloc(&on_x, bytes), cudaMalloc(&on_y, bytes), cudaMalloc(&on_out, 3 * sizeof(float));
  cudaMemcpy(on_x, x.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemcpy(on_y, y.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemset(on_out, 0, 3 * sizeof(float));
  slopes<<<16, 256>>>(on_x, on_y, n, 1, 1, on_out);
  cudaMemcpy(out, on_out, 3 * sizeof(float), cudaMemcpyDeviceToHost);
  cudaFree(on_x), cudaFree(on_y), cudaFree(on_out);
}
static void check_slopes() {
  const int n = 4096;
  std::vector<float> x(n), y(n);
  float out[3];
  // One example alone is off its line, by 2048 at x = 3, so the two slopes are whole numbers.
  for (int i = 0; i < n; i++) x[i] = i % 4, y[i] = x[i] + 1;
  x[0] = 3, y[0] = 4 - 2048;
  check_give(x, y, out);
  if (fabsf(out[0] - 3) > 0.001f || fabsf(out[1] - 1) > 0.001f) {
    printf("@no Of 4096 examples one is off, by 2048 at x = 3. The slope for w should be 3 and the one for b 1, and they are %g and %g. Add 2 * error * x / n for w and 2 * error / n for b, each with atomicAdd.\n", out[0], out[1]);
    return;
  }
  // Now all are off, each by 1 to 7, so that all have something to add.
  double w = 0, b = 0;
  for (int i = 0; i < n; i++) {
    int error = i % 7 + 1;
    x[i] = i % 4, y[i] = x[i] + 1 - error;
    w += 2.0 * error * x[i] / n, b += 2.0 * error / n;
  }
#ifndef __CUDACC__
  long before = here::adds;
#endif
  check_give(x, y, out);
  bool lost = fabs(out[0] - w) > 0.001 * w || fabs(out[1] - b) > 0.001 * b;
#ifndef __CUDACC__
  // What stands in for a card counts the atomic adds, and one for each example is the loss's. A card does not say.
  if ((long)here::adds - before <= n) lost = true;
#endif
  printf(lost ? "@no Some of what the threads add is lost, since many add to one number at once. Add with atomicAdd.\n" : "@ok Both slopes are right, and nothing that is added is lost.\n");
}
int main() { check_slopes();
```
```done
Data on the card, kernels over it, and a small loop outside: every training run you ever read about looks like this.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void slopes(const float *x, const float *y, int n, float w, float b, float *out) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  if (i >= n) return;
  float error = w * x[i] + b - y[i];
  atomicAdd(&out[0], 2 * error * x[i] / n);
  atomicAdd(&out[1], 2 * error / n);
  atomicAdd(&out[2], error * error / n);
}

int main() {
  const int n = 4096, bytes = n * sizeof(float);
  std::vector<float> x(n), y(n);
  for (int i = 0; i < n; i++) x[i] = (i * 619 % n) / (float)n, y[i] = 3 * x[i] + 2;
  float *on_x, *on_y, *on_out, out[3], w = 0, b = 0;
  cudaMalloc(&on_x, bytes), cudaMalloc(&on_y, bytes), cudaMalloc(&on_out, sizeof out);
  cudaMemcpy(on_x, x.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemcpy(on_y, y.data(), bytes, cudaMemcpyHostToDevice);
  for (int step = 0; step < 300; step++) {
    cudaMemset(on_out, 0, sizeof out);
    slopes<<<n / 256, 256>>>(on_x, on_y, n, w, b, on_out);
    cudaMemcpy(out, on_out, sizeof out, cudaMemcpyDeviceToHost);
    w -= 0.5f * out[0];
    b -= 0.5f * out[1];
  }
  printf("y = %.1f x + %.1f\n", w, b);
}
```
```cuda fails without-the-2
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void slopes(const float *x, const float *y, int n, float w, float b, float *out) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  if (i >= n) return;
  float error = w * x[i] + b - y[i];
  atomicAdd(&out[0], error * x[i] / n);
  atomicAdd(&out[1], error / n);
  atomicAdd(&out[2], error * error / n);
}

int main() {
  const int n = 4096, bytes = n * sizeof(float);
  std::vector<float> x(n), y(n);
  for (int i = 0; i < n; i++) x[i] = (i * 619 % n) / (float)n, y[i] = 3 * x[i] + 2;
  float *on_x, *on_y, *on_out, out[3], w = 0, b = 0;
  cudaMalloc(&on_x, bytes), cudaMalloc(&on_y, bytes), cudaMalloc(&on_out, sizeof out);
  cudaMemcpy(on_x, x.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemcpy(on_y, y.data(), bytes, cudaMemcpyHostToDevice);
  for (int step = 0; step < 300; step++) {
    cudaMemset(on_out, 0, sizeof out);
    slopes<<<n / 256, 256>>>(on_x, on_y, n, w, b, on_out);
    cudaMemcpy(out, on_out, sizeof out, cudaMemcpyDeviceToHost);
    w -= 0.5f * out[0];
    b -= 0.5f * out[1];
  }
  printf("y = %.1f x + %.1f\n", w, b);
}
```

## Stop when it is good enough
300 steps was chosen by hand, and most of them changed nothing. The loss is worked out on the card in every step anyway: stop once it is small.

**In practice.** Training can stop when the loss on examples kept apart has failed to improve for several rounds. This is called early stopping. The best weights can be saved along the way and brought back at the end.

> **Then.** Go on for up to 1000 steps, but stop as soon as the loss is under 0.0001, before that step's update. Print `learned in N steps` before the line.

```cuda start early.cu on
```
```expect
learned in 56 steps
or learned in 55 steps
or learned in 57 steps
y = 3.0 x + 2.0
```
```done
56 steps did the work of 300. On a card the count may be one off: the sums of floats come in another order, as said above.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void slopes(const float *x, const float *y, int n, float w, float b, float *out) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  if (i >= n) return;
  float error = w * x[i] + b - y[i];
  atomicAdd(&out[0], 2 * error * x[i] / n);
  atomicAdd(&out[1], 2 * error / n);
  atomicAdd(&out[2], error * error / n);
}

int main() {
  const int n = 4096, bytes = n * sizeof(float);
  std::vector<float> x(n), y(n);
  for (int i = 0; i < n; i++) x[i] = (i * 619 % n) / (float)n, y[i] = 3 * x[i] + 2;
  float *on_x, *on_y, *on_out, out[3], w = 0, b = 0;
  cudaMalloc(&on_x, bytes), cudaMalloc(&on_y, bytes), cudaMalloc(&on_out, sizeof out);
  cudaMemcpy(on_x, x.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemcpy(on_y, y.data(), bytes, cudaMemcpyHostToDevice);
  int step = 0;
  for (; step < 1000; step++) {
    cudaMemset(on_out, 0, sizeof out);
    slopes<<<n / 256, 256>>>(on_x, on_y, n, w, b, on_out);
    cudaMemcpy(out, on_out, sizeof out, cudaMemcpyDeviceToHost);
    if (out[2] < 1e-4f) break;
    w -= 0.5f * out[0];
    b -= 0.5f * out[1];
  }
  printf("learned in %d steps\n", step);
  printf("y = %.1f x + %.1f\n", w, b);
}
```
