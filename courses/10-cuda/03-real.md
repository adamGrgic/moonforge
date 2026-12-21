workspace: cuda | CUDA
project: cu3 | 3 · Real work

# Multiply two tables
The most important kernel in the world: nearly all of a language model is this. Place (row, column) of the result is the row of A times the column of B, added up.

One thread for each place of the result. Each loops along its row and column. No two write to the same place, so there is no race.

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

# Everyone pulls at everyone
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

# Keep only some
From a list, keep the numbers above 0, close together and **in their order**. A processor does it with one loop and a counter. Here every thread must know where its number goes, all at once.

Three steps:

1. Each writes 1 if it stays, 0 if not.
2. A **running sum** of those, without one's own: how many that stay stand before me? That is just my new place!
3. Each that stays writes itself there.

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

# Learn on the card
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
