workspace: cuda | CUDA
project: cu2 | 2 · Working together

# When all count at once
## Read, add, write back
64 blocks each add 1 to the same number, a thousand times in every thread. Run it. A good part is missing.

`count[0]++` is three steps: read, add, write back. Two threads read 5, both add one, both write 6. One is lost. This is a **race**, and it is the mistake you will fear most, since it may go well a hundred times.

```sim
// Threads adding 1 to one shared number. Each step, one thread does one of its three steps: read the number, add one to what it read,
// or write that back. Where two read before either writes, one add is lost. With the atomic add on, read, add and write are one step.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'threads', kind: 'number', default: 4, range: [2, 8, 1], says: 'How many threads add at once' },
          { name: 'atomic', kind: 'flag', default: false, says: 'Each add is one step nobody can come between' },
        ],
        measures: [{ name: 'counted' }, { name: 'lost' }],
      },
      init(params, seed) {
        return { count: 0, adds: 0, random: seed, atomic: params.atomic, threads: Array.from({ length: params.threads }, () => ({ stage: 0, held: 0 })) };
      },
      step(state) {
        const [pick, random] = drawn(state.random);
        const at = Math.floor(pick * state.threads.length);
        const threads = state.threads.map((one) => ({ ...one }));
        const one = threads[at];
        let { count, adds } = state;
        if (state.atomic) {
          count += 1;
          adds += 1;
        } else if (one.stage === 0) {
          one.held = count;
          one.stage = 1;
        } else if (one.stage === 1) {
          one.held += 1;
          one.stage = 2;
        } else {
          count = one.held;
          one.stage = 0;
          adds += 1;
        }
        return { ...state, count, adds, random, threads };
      },
      measures: (state) => ({ counted: state.count, lost: state.adds - state.count }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const words = ['read', 'add', 'write'];
        c.font = '13px sans-serif';
        // On a narrow phone the three steps stand closer, clear of what the thread holds, and the line under them goes in two.
        const narrow = view.width < 332;
        const [from, apart] = narrow ? [76, 54] : [90, 60];
        state.threads.forEach((one, at) => {
          const y = 24 + at * 26;
          c.fillStyle = view.look.dim;
          c.fillText(`thread ${at}`, 12, y);
          words.forEach((word, step) => {
            c.fillStyle = !state.atomic && step === one.stage ? view.look.accent : view.look.faint;
            c.fillRect(from + step * apart, y - 12, apart - 6, 16);
            c.fillStyle = view.look.ink;
            c.fillText(word, from + 6 + step * apart, y);
          });
          c.fillStyle = view.look.dim;
          if (!state.atomic && one.stage > 0) c.fillText(`holds ${one.held}`, Math.min(280, view.width - 62), y);
        });
        c.fillStyle = view.look.ink;
        const said = `adds done: ${state.adds}   the number says: ${state.count}\nlost: ${state.adds - state.count}`;
        const lines = narrow ? said.split('\n') : [said.replace('\n', '   ')];
        lines.forEach((line, at) => c.fillText(line, 12, view.height - 14 - 17 * (lines.length - 1 - at)));
      },
      says: (state) => `${state.adds} adds done, the number says ${state.count}.`,
    },
  },
  { title: 'A race on one number', steps: 120, rate: 8, charts: ['lost'] },
);
```

`atomicAdd(&count[0], 1)` makes the three steps into one. Nobody can come between. It is slower, for then they queue.

In the page, which stands in for a card, the threads come between each other as they do on one, so adds are lost here too, and not the same number each time. Check my answer looks for the atomic add.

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

## Take a ticket
`atomicAdd` also gives back what the number was **before** its add. So it can hand out places: each thread that calls it gets a number no other thread gets, as at a counter where you take a ticket.

**In practice.** A kernel can use tickets to collect the numbers that pass a test. Starting at zero, the first ticket gives the first place. When every thread has finished, the counter says how many numbers were kept.

> **Then.** 4096 threads each take a seat with a ticket, and write their own number there. Mend the one line that hands out tickets.

```cuda start tickets.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void seat(int *next, int *seats) {
  int ticket = next[0]++;            // the next free seat
  seats[ticket] = blockIdx.x * blockDim.x + threadIdx.x;
}

int main() {
  const int n = 64 * 64;
  std::vector<int> seats(n, -1);
  int *on_next, *on_seats;
  cudaMalloc(&on_next, sizeof(int));
  cudaMalloc(&on_seats, n * sizeof(int));
  cudaMemset(on_next, 0, sizeof(int));
  cudaMemcpy(on_seats, seats.data(), n * sizeof(int), cudaMemcpyHostToDevice);
  seat<<<64, 64>>>(on_next, on_seats);
  cudaMemcpy(seats.data(), on_seats, n * sizeof(int), cudaMemcpyDeviceToHost);
  std::vector<int> times(n, 0);
  int filled = 0, wrong = 0;
  for (int one : seats) if (one >= 0) filled++, times[one]++;
  for (int one : times) wrong += one != 1;
  printf("%d seats filled, %d threads seated twice or not at all\n", filled, wrong);
}
```
```expect
4096 seats filled, 0 threads seated twice or not at all
```
```cuda tests
// As above: where the threads of a block take turns, the race hides, so each ticket is looked at, and has to be one step.
#ifdef __CUDACC__
static struct Looked { ~Looked() { printf("@ok It was counted on a card.\n"); } } looked;
#else
static struct Looked {
  ~Looked() { printf(here::adds ? "@ok Each ticket is handed out in one step.\n" : "@no Two threads could still take one ticket. Hand them out in one step.\n"); }
} looked;
#endif
```
```done
The value `atomicAdd` gives back is as useful as the add itself. Keep it in mind for "Keep only some", later.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void seat(int *next, int *seats) {
  int ticket = atomicAdd(next, 1);
  seats[ticket] = blockIdx.x * blockDim.x + threadIdx.x;
}

int main() {
  const int n = 64 * 64;
  std::vector<int> seats(n, -1);
  int *on_next, *on_seats;
  cudaMalloc(&on_next, sizeof(int));
  cudaMalloc(&on_seats, n * sizeof(int));
  cudaMemset(on_next, 0, sizeof(int));
  cudaMemcpy(on_seats, seats.data(), n * sizeof(int), cudaMemcpyHostToDevice);
  seat<<<64, 64>>>(on_next, on_seats);
  cudaMemcpy(seats.data(), on_seats, n * sizeof(int), cudaMemcpyDeviceToHost);
  std::vector<int> times(n, 0);
  int filled = 0, wrong = 0;
  for (int one : seats) if (one >= 0) filled++, times[one]++;
  for (int one : times) wrong += one != 1;
  printf("%d seats filled, %d threads seated twice or not at all\n", filled, wrong);
}
```

# The room they share
## A table in the room
The threads of one block sit in one room. They have a small table there, the **shared memory**: some tens of kilobytes, and as fast as it gets.

They can also wait for each other. At `__syncthreads()` nobody goes on until **all** of the block have come. This is a barrier.

The usual way: load to the table, wait, then work with what the others put there.

```diagram
down
title: The shape of nearly every kernel that shares: nobody reads the table until everybody has written it
load[Each thread puts its number on the table]:::0 --> wait{__syncthreads: wait for all}:::5
wait --> use[Each thread reads what another put there]:::2
use --> out(Each writes its result):::3
```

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

## Turn a table over
The table pays most where threads read in another order than they write. Turning a table over, so that rows become columns, is the plainest case: what a thread reads in a row it must write in a column.

A block of 8 by 8 loads its tile of the table, row by row, and writes it out turned, again row by row, so that both the reads and the writes go along memory.

**In practice.** Shared memory is divided into banks that can serve different numbers at once. When turning a table over, an extra column can spread the reads over more banks. This trick is called padding.

> **Further.** Write the barrier, and the one number each thread writes out. `out` at (tx, ty) gets the number that came in at the turned place of the tile.

```cuda start transpose.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>
const int N = 64, T = 8;

__global__ void turn_over(const int *in, int *out) {
  __shared__ int tile[T][T + 1];
  int x = blockIdx.x * T + threadIdx.x, y = blockIdx.y * T + threadIdx.y;
  tile[threadIdx.y][threadIdx.x] = in[y * N + x];
  // wait for the whole tile
  int tx = blockIdx.y * T + threadIdx.x, ty = blockIdx.x * T + threadIdx.y;
  out[ty * N + tx] = 0;                // which number of the tile goes here?
}

int main() {
  std::vector<int> in(N * N), out(N * N);
  for (int i = 0; i < N * N; i++) in[i] = i;
  int *on_in, *on_out;
  cudaMalloc(&on_in, N * N * sizeof(int));
  cudaMalloc(&on_out, N * N * sizeof(int));
  cudaMemcpy(on_in, in.data(), N * N * sizeof(int), cudaMemcpyHostToDevice);
  turn_over<<<dim3(N / T, N / T), dim3(T, T)>>>(on_in, on_out);
  cudaMemcpy(out.data(), on_out, N * N * sizeof(int), cudaMemcpyDeviceToHost);
  int right = 0;
  for (int y = 0; y < N; y++)
    for (int x = 0; x < N; x++) right += out[x * N + y] == in[y * N + x];
  printf("%d of %d are where they belong\n", right, N * N);
}
```
```expect
4096 of 4096 are where they belong
```
```done
The block works on its tile as on a small table of its own, and the card's memory is only ever read and written in rows.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>
const int N = 64, T = 8;

__global__ void turn_over(const int *in, int *out) {
  __shared__ int tile[T][T + 1];
  int x = blockIdx.x * T + threadIdx.x, y = blockIdx.y * T + threadIdx.y;
  tile[threadIdx.y][threadIdx.x] = in[y * N + x];
  __syncthreads();
  int tx = blockIdx.y * T + threadIdx.x, ty = blockIdx.x * T + threadIdx.y;
  out[ty * N + tx] = tile[threadIdx.x][threadIdx.y];
}

int main() {
  std::vector<int> in(N * N), out(N * N);
  for (int i = 0; i < N * N; i++) in[i] = i;
  int *on_in, *on_out;
  cudaMalloc(&on_in, N * N * sizeof(int));
  cudaMalloc(&on_out, N * N * sizeof(int));
  cudaMemcpy(on_in, in.data(), N * N * sizeof(int), cudaMemcpyHostToDevice);
  turn_over<<<dim3(N / T, N / T), dim3(T, T)>>>(on_in, on_out);
  cudaMemcpy(out.data(), on_out, N * N * sizeof(int), cudaMemcpyDeviceToHost);
  int right = 0;
  for (int y = 0; y < N; y++)
    for (int x = 0; x < N; x++) right += out[x * N + y] == in[y * N + x];
  printf("%d of %d are where they belong\n", right, N * N);
}
```

# Add up a list
## A cup tournament
A sum looks like work for one: take the next, add it, go on. But in a sum the order does not matter, so let 256 threads work like a cup tournament.

Put your number on the table. In each round, the left half adds the partner from the right half: 128 sums, then 64, then 32. After 8 rounds one number is left. Then one `atomicAdd` per block, and not one per number.

```diagram
down
title: Eight numbers summed in three rounds: in each, the left half adds its partner from the right half
r0[Round 1: 0+4, 1+5, 2+6, 3+7]:::0 --> r1[Round 2: 0+2, 1+3]:::1
r1 --> r2[Round 3: 0+1]:::2
r2 --> sum(Place 0 holds the sum):::3
```

There must be a barrier in **every round**: a partner's sum has to be done before it is taken.

**In practice.** A CUDA library called Thrust has a reduction ready to use. Writing the reduction inside a larger kernel can sometimes save a separate trip to memory.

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

## The largest, the same way
A reduction needs only that the order does not matter. `max` is such a sum: the largest of eight is the largest of the largest of each half.

> **Then.** Put `a[12345] = 1000` before the copy, so that one number stands out. Add a second kernel, `largest`, of the same shape, with `max` in place of `+` and `atomicMax` at the end. Print `the largest is N` after the sum.

```cuda start largest.cu on
```
```expect
the sum is 4950955
the largest is 1000
```
```cuda tests
// Two blocks that hand over at once can lose the larger, and seldom do. What stands in for a card counts the atomicMax there were.
#ifdef __CUDACC__
static struct Looked { ~Looked() { printf("@ok The largest was found on a card.\n"); } } looked;
#else
static struct Looked {
  ~Looked() { printf(here::maxes ? "@ok Each block hands over its largest in one step.\n" : "@no Two blocks could hand over at once, and the larger be lost. Hand over in one step, with atomicMax.\n"); }
} looked;
#endif
```
```done
The same tournament with another sign. A place past the end is given `a[0]`, not 0: for a largest, 0 could be wrong if every number were below it.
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

__global__ void largest(const int *a, int n, int *most) {
  __shared__ int table[256];
  int i = blockIdx.x * 256 + threadIdx.x;
  table[threadIdx.x] = i < n ? a[i] : a[0];
  __syncthreads();
  for (int half = 128; half > 0; half /= 2) {
    if ((int)threadIdx.x < half) table[threadIdx.x] = max(table[threadIdx.x], table[threadIdx.x + half]);
    __syncthreads();
  }
  if (threadIdx.x == 0) atomicMax(most, table[0]);
}

int main() {
  const int n = 100000;
  std::vector<int> a(n);
  for (int i = 0; i < n; i++) a[i] = i % 100;
  a[12345] = 1000;
  int *on_card, *on_total, *on_most, total = 0, most = 0;
  cudaMalloc(&on_card, n * sizeof(int));
  cudaMalloc(&on_total, sizeof(int));
  cudaMemset(on_total, 0, sizeof(int));
  cudaMalloc(&on_most, sizeof(int));
  cudaMemset(on_most, 0, sizeof(int));
  cudaMemcpy(on_card, a.data(), n * sizeof(int), cudaMemcpyHostToDevice);
  sum<<<(n + 255) / 256, 256>>>(on_card, n, on_total);
  largest<<<(n + 255) / 256, 256>>>(on_card, n, on_most);
  cudaMemcpy(&total, on_total, sizeof(int), cudaMemcpyDeviceToHost);
  cudaMemcpy(&most, on_most, sizeof(int), cudaMemcpyDeviceToHost);
  printf("the sum is %d\n", total);
  printf("the largest is %d\n", most);
}
```

# Thirty-two in step
## Hand it on
Inside a block, threads march in groups of 32, a **warp**. They do the same instruction at the same moment. So they can hand each other numbers directly, with no table at all.

`__shfl_down_sync(all, value, d)` gives me the value of the thread `d` places on. `all` is `0xffffffff`: every one takes part.

With d = 16, 8, 4, 2, 1 the first thread ends up with the sum of all 32. No shared memory, no barrier.

| d | Threads still adding something new |
|---:|---:|
| 16 | 16 |
| 8 | 8 |
| 4 | 4 |
| 2 | 2 |
| 1 | 1 |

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

## A whole block
A block of 256 is 8 warps. Each warp sums its own 32 with shuffles. Its first thread puts the warp's sum on a table of 8, and after one barrier the eight are summed with shuffles again.

That is one barrier for 256 numbers, where the cup tournament took eight.

**In practice.** Another way to finish a block reduction is to let the first warp alone add up the warps' sums. The other warps have finished their share once they have put their sums on the table and reached the barrier.

> **Further.** Write the three parts in `block_sum`. Use `threadIdx.x % 32` for the place in the warp, and `threadIdx.x / 32` for which warp it is.

```cuda start blocksum.cu
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void block_sum(const int *a, int n, int *total) {
  __shared__ int warps[8];
  int i = blockIdx.x * 256 + threadIdx.x;
  int value = i < n ? a[i] : 0;
  // 1. each warp sums its 32 with shuffles
  // 2. the first thread of each warp puts that on the table; then all wait
  // 3. each warp sums the table's 8 with shuffles; thread 0 adds it to total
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
  block_sum<<<(n + 255) / 256, 256>>>(on_card, n, on_total);
  cudaMemcpy(&total, on_total, sizeof(int), cudaMemcpyDeviceToHost);
  printf("the sum is %d, with one barrier in each block\n", total);
}
```
```expect
the sum is 4950000, with one barrier in each block
```
```cuda tests
// 391 blocks, and one atomic add from each: what stands in for a card counts them, and a card does not say.
#ifdef __CUDACC__
static struct Looked { ~Looked() { printf("@ok It was summed on a card.\n"); } } looked;
#else
static struct Looked {
  ~Looked() {
    int adds = here::adds;
    if (adds == 391) printf("@ok Each block adds to the total once.\n");
    else printf("@no The 391 blocks make %d atomic adds. Let thread 0 of each block alone add to the total, once, when the table's 8 are summed.\n", adds);
  }
} looked;
#endif
```
```done
Shuffles inside the warp, one table between warps, one atomic add between blocks: three levels, each with the tool that suits it.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <vector>

__global__ void block_sum(const int *a, int n, int *total) {
  __shared__ int warps[8];
  int i = blockIdx.x * 256 + threadIdx.x;
  int value = i < n ? a[i] : 0;
  for (int d = 16; d > 0; d /= 2) value += __shfl_down_sync(0xffffffff, value, d);
  if (threadIdx.x % 32 == 0) warps[threadIdx.x / 32] = value;
  __syncthreads();
  int lane = threadIdx.x % 32;
  value = lane < 8 ? warps[lane] : 0;
  for (int d = 16; d > 0; d /= 2) value += __shfl_down_sync(0xffffffff, value, d);
  if (threadIdx.x == 0) atomicAdd(total, value);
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
  block_sum<<<(n + 255) / 256, 256>>>(on_card, n, on_total);
  cudaMemcpy(&total, on_total, sizeof(int), cudaMemcpyDeviceToHost);
  printf("the sum is %d, with one barrier in each block\n", total);
}
```

# How many of each?
## Count it near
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
```cuda tests
// `histogram` on 10,000 numbers of its own, which fall into all sixteen boxes.
static void check_boxes() {
  const int n = 10000, size = 16 * sizeof(int);
  std::vector<unsigned char> a(n);
  std::vector<int> want(16, 0), boxes(16, 0);
  for (int i = 0; i < n; i++) a[i] = i * 7 % 251, want[a[i] / 16]++;
  unsigned char *on_a;
  int *on_boxes;
  cudaMalloc(&on_a, n), cudaMalloc(&on_boxes, size);
  cudaMemcpy(on_a, a.data(), n, cudaMemcpyHostToDevice);
  cudaMemset(on_boxes, 0, size);
#ifndef __CUDACC__
  long before = here::adds;
#endif
  histogram<<<4, 256>>>(on_a, n, on_boxes);
  cudaMemcpy(boxes.data(), on_boxes, size, cudaMemcpyDeviceToHost);
  cudaFree(on_a), cudaFree(on_boxes);
#ifndef __CUDACC__
  // What stands in for a card counts the atomic adds. A card does not say.
  long adds = (long)here::adds - before;
  if (adds < 1024) {
    printf("@no Two of the 1024 threads can add to one box at once, and a card would lose some. Count with atomicAdd.\n");
    return;
  }
  if (adds == n) {
    printf("@no There is one atomicAdd for each number, and no other. Count on the block's own table, and then hand each box over with an atomicAdd too.\n");
    return;
  }
#endif
  for (int i = 0; i < 16; i++)
    if (boxes[i] != want[i]) {
      printf("@no Of 10,000 other numbers, %d belong in box %d, and it has %d.\n", want[i], i, boxes[i]);
      return;
    }
  printf("@ok Other numbers are counted right too, in all sixteen boxes.\n");
}
int main() { check_boxes();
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

## What the table saved
Every atomic add on the card's memory queues behind the others for the same box. On the table they queue too, but only inside one block, and there it is quick.

**In practice.** In a photograph of a clear sky, many dots may have nearly the same brightness. They then crowd into the same few boxes of a histogram. Two pictures of the same size can take different times to count.

> **Then.** No card is needed for this one. Count the atomic adds on the card's memory each way, for 200,000 numbers, 32 blocks and 16 boxes.

```cuda start fewer.cu
#include <cstdio>

const long NUMBERS = 200000, BLOCKS = 32, BOXES = 16;

long straight() { return 0; }      // atomic adds on the card's memory, with no table
long with_tables() { return 0; }   // the same, when each block counts on its own table first

int main() {
  printf("straight to memory: %ld adds\n", straight());
  printf("with a table in each block: %ld adds\n", with_tables());
  if (with_tables()) printf("%ld times fewer\n", straight() / with_tables());
}
```
```expect
straight to memory: 200000 adds
with a table in each block: 512 adds
390 times fewer
```
```done
Nearly four hundred times fewer adds to queue for. On a card the count straight to memory is often slower than the processor's.
```
```cuda answer
#include <cstdio>

const long NUMBERS = 200000, BLOCKS = 32, BOXES = 16;

long straight() { return NUMBERS; }
long with_tables() { return BLOCKS * BOXES; }

int main() {
  printf("straight to memory: %ld adds\n", straight());
  printf("with a table in each block: %ld adds\n", with_tables());
  if (with_tables()) printf("%ld times fewer\n", straight() / with_tables());
}
```

# Two sheets of paper
## Read one, write the other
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
```cuda tests
// `spread` once, on a small plate of its own: what it writes, and that the sheet it reads is as it was.
static void check_spread() {
  const int wide = 24, all = wide * wide, bytes = all * sizeof(float);
  std::vector<float> plate(all), left(all), came(all);
  for (int i = 0; i < all; i++) plate[i] = i * 37 % 101;
  float *from, *to;
  cudaMalloc(&from, bytes), cudaMalloc(&to, bytes);
  cudaMemcpy(from, plate.data(), bytes, cudaMemcpyHostToDevice);
  cudaMemset(to, 0, bytes);
  spread<<<dim3(3, 3), dim3(8, 8)>>>(from, to);
  cudaMemcpy(left.data(), from, bytes, cudaMemcpyDeviceToHost);
  cudaMemcpy(came.data(), to, bytes, cudaMemcpyDeviceToHost);
  cudaFree(from), cudaFree(to);
  for (int i = 0; i < all; i++) {
    int x = i % wide, y = i / wide;
    if (left[i] != plate[i]) {
      printf("@no The kernel changes the sheet it reads. Read from one, and write to the other alone.\n");
      return;
    }
    if (x == 0 || y == 0 || x == wide - 1 || y == wide - 1) {
      if (came[i] == plate[i]) continue;
      printf("@no The edge changes, and it has to stay as it is.\n");
      return;
    }
    float mean = (plate[i - 1] + plate[i + 1] + plate[i - wide] + plate[i + wide]) / 4;
    if (fabsf(came[i] - mean) < 0.001f) continue;
    printf("@no Left, right, above and below of one place are %.0f, %.0f, %.0f and %.0f. Their mean is %.2f, and the kernel writes %.2f.\n", plate[i - 1], plate[i + 1], plate[i - wide], plate[i + wide], mean, came[i]);
    return;
  }
  printf("@ok Each place takes on the mean of its four neighbours, and the sheet that is read stays as it was.\n");
}
// Whether `main` works with two sheets. What stands in for a card in the page counts the launches that were given one sheet twice. With
// a compiler, each sheet there is room for is kept in mind, and as the plate comes back, one more has to have become warm in the middle.
#ifdef __GNUC__
static std::vector<float *> check_sheets;
static bool check_two = true;
static cudaError_t cudaMalloc(float **at, size_t size) {
  const size_t places = 24 * 24;
  cudaError_t said = cudaMalloc((void **)at, size);
  if (said != cudaSuccess) return said;
  cudaMemset(*at, 0, size);
  for (size_t one = places; one * sizeof(float) <= size; one += places) check_sheets.push_back(*at + one - places);
  return said;
}
static cudaError_t cudaMemcpy(float *to, float *from, size_t size, cudaMemcpyKind kind) {
  if (kind == cudaMemcpyDeviceToHost && !check_sheets.empty()) {
    check_two = false;
    for (float *other : check_sheets) {
      if (other == from) continue;
      float middle = 0;
      // One that was given back by now cannot be looked at, and is not held against anybody.
      if (cudaMemcpy((void *)&middle, (const void *)(other + 12 * 24 + 12), sizeof(float), kind) != cudaSuccess || middle > 1) check_two = true;
    }
  }
  return cudaMemcpy((void *)to, (const void *)from, size, kind);
}
#else
#ifdef __CUDACC__
static bool check_two = true;
#else
#define check_two (here::twice == 0)
#endif
#endif
static struct Looked {
  ~Looked() { printf(check_two ? "@ok The program reads one sheet and writes the other.\n" : "@no In main one sheet is both read and written. Give the kernel two, and swap the two pointers after each step.\n"); }
} looked;
int main() { check_spread();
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
```cuda answer with-the-frames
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
    if (step % 30) continue;
    cudaMemcpy(plate.data(), a, N * N * sizeof(float), cudaMemcpyDeviceToHost);
    printf("@grid plate [");
    for (int i = 0; i < N * N; i++)
      printf("%s%.0f%s", i % N ? "," : i ? ",[" : "[", plate[i], i % N == N - 1 ? "]" : "");
    printf("]\n");
  }
  cudaMemcpy(plate.data(), a, N * N * sizeof(float), cudaMemcpyDeviceToHost);
  printf("in the middle: %.0f\n", plate[N / 2 * N + N / 2]);
}
```
```cuda fails one-sheet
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
    spread<<<dim3(N / 8, N / 8), dim3(8, 8)>>>(a, a);
  }
  cudaMemcpy(plate.data(), a, N * N * sizeof(float), cudaMemcpyDeviceToHost);
  printf("in the middle: %.0f\n", plate[N / 2 * N + N / 2]);
}
```

## When has it settled?
600 steps was a guess. A real program goes on until the plate stops changing: until no place moves by more than a little between one look and the next.

Copying back every step would cost more than the work, so look every 10.

**In practice.** A solver can also measure how far its answer still falls short of satisfying the equations. That difference is called the residual. A small change since the last step need not mean a small residual.

> **Then.** In place of the 600, go on in rounds of 10 steps. After each round copy the plate back and find the largest change of any place since the last round. Stop once that is under 0.01, and print `settled after N steps` before the middle.

```cuda start settle.cu on
```
```expect
settled after 640 steps
in the middle: 23
```
```done
It needed 640 steps, and the guess of 600 was a little short. The largest change is a maximum: a reduction again.
```
```cuda answer
#include <cuda_runtime.h>
#include <cstdio>
#include <cmath>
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
  std::vector<float> before = plate;
  int step = 0;
  for (bool still = false; !still;) {
    for (int one = 0; one < 10; one++, step++) {
      spread<<<dim3(N / 8, N / 8), dim3(8, 8)>>>(a, b);
      std::swap(a, b);
    }
    cudaMemcpy(plate.data(), a, N * N * sizeof(float), cudaMemcpyDeviceToHost);
    float most = 0;
    for (int i = 0; i < N * N; i++) most = fmaxf(most, fabsf(plate[i] - before[i]));
    still = most < 0.01f;
    for (int i = 0; i < N * N; i++) before[i] = plate[i];
  }
  printf("settled after %d steps\n", step);
  printf("in the middle: %.0f\n", plate[N / 2 * N + N / 2]);
}
```
