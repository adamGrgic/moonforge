// What learners may answer to each lesson in CUDA: right in another way than the lesson's own answer, or wrong as somebody is who tries. For
// scripts/answers.test.mjs, which holds the check of each lesson to them: none that is wrong is called right, and none that is right refused.
//
// An answer is the lesson's own with a few words of it changed: what it is in a few words, and each change as what stands there and what is
// put in its place. What stands there is there once, so that a lesson that is changed says so here. A wrong one is a mistake that is made in
// good faith (an index off by one, a guard left out, a wrong sign, the wrong one of two names), and none made to deceive the check.

import { programs } from './translated.mjs';

const ME = 'blockIdx.x * blockDim.x + threadIdx.x';
const BARRIER = '  __syncthreads();\n';

export const TRIED = {
  'cu1-hello/hello.cu': {
    wrong: [
      ['the same number for every thread', [`int me = ${ME};`, 'int me = 7;']],
      ['the block and twice the thread', [ME, 'blockIdx.x + threadIdx.x * 2']],
      ['the thread left out', [ME, 'blockIdx.x * blockDim.x']],
      ['the block left out', [ME, 'threadIdx.x']],
      ['the block and the thread the wrong way round', [ME, 'threadIdx.x * blockDim.x + blockIdx.x']],
      ['how many blocks, in place of how many threads a block has', [ME, 'blockIdx.x * gridDim.x + threadIdx.x']],
      ['counted from 1', [ME, `${ME} + 1`]],
    ],
    right: [
      ['the place first, then the block’s start', [ME, 'threadIdx.x + blockDim.x * blockIdx.x']],
      ['the 4 written out', [ME, 'blockIdx.x * 4 + threadIdx.x']],
      ['a line more, once from the first thread', ['blockIdx.x, threadIdx.x, me);', 'blockIdx.x, threadIdx.x, me);\n  if (me == 0) printf("I am the first\\n");']],
    ],
  },
  'cu1-hello/count.cu': {
    wrong: [
      ['every thread says how many there are', ['if (me == gridDim.x * blockDim.x - 1) printf', 'printf']],
      ['the last thread of every block says it', ['me == gridDim.x * blockDim.x - 1', 'threadIdx.x == blockDim.x - 1']],
      ['every thread of the last block says it', ['me == gridDim.x * blockDim.x - 1', 'blockIdx.x == gridDim.x - 1']],
      ['the 1 left out, so that nobody is the last', ['blockDim.x - 1)', 'blockDim.x)']],
      ['blocks and threads the wrong way round', ['<<<3, 5>>>', '<<<5, 3>>>']],
      ['blocks and threads added, not multiplied', ['all\\n", gridDim.x * blockDim.x)', 'all\\n", gridDim.x + blockDim.x)']],
    ],
    right: [
      ['the last by its block and its place', ['me == gridDim.x * blockDim.x - 1', 'blockIdx.x == gridDim.x - 1 && threadIdx.x == blockDim.x - 1']],
      ['the number of all in a variable', ['  if (me == gridDim.x * blockDim.x - 1) printf("%d threads in all\\n", gridDim.x * blockDim.x);', '  int all = gridDim.x * blockDim.x;\n  if (me + 1 == all) printf("%d threads in all\\n", all);']],
    ],
  },
  'cu1-add/add.cu': {
    wrong: [
      ['the block left out', [`int i = ${ME};`, 'int i = threadIdx.x;']],
      ['the first list added to itself', ['a[i] + b[i]', 'a[i] + a[i]']],
      ['taken away, not added', ['a[i] + b[i]', 'a[i] - b[i]']],
      ['how many blocks, in place of how many threads a block has', [`int i = ${ME};`, 'int i = blockIdx.x * gridDim.x + threadIdx.x;']],
      ['one place too far', ['c[i] = a[i] + b[i]', 'c[i + 1] = a[i] + b[i]']],
    ],
    right: [
      ['by pointers', ['c[i] = a[i] + b[i];', '*(c + i) = *(a + i) + *(b + i);']],
      ['the other order, and a number of its own', ['c[i] = a[i] + b[i];', 'float both = b[i] + a[i];\n  c[i] = both;']],
    ],
  },
  'cu1-add/twice.cu': {
    wrong: [
      ['the second list added, not the first', ['(on_c, on_a, on_d)', '(on_c, on_b, on_d)']],
      ['the first two added again', ['(on_c, on_a, on_d)', '(on_a, on_b, on_d)']],
      ['the wrong list copied back', ['cudaMemcpy(d.data(), on_d,', 'cudaMemcpy(d.data(), on_c,']],
      ['d never copied back', ['  cudaMemcpy(d.data(), on_d, n * sizeof(float), cudaMemcpyDeviceToHost);\n', '']],
      ['d worked out before there is a c', ['  add<<<n / 256, 256>>>(on_a, on_b, on_c);\n', ''], ['(on_c, on_a, on_d);\n', '(on_c, on_a, on_d);\n  add<<<n / 256, 256>>>(on_a, on_b, on_c);\n']],
    ],
    right: [
      ['the two given the other way round', ['(on_c, on_a, on_d)', '(on_a, on_c, on_d)']],
      ['c copied back before d is worked out', ['  add<<<n / 256, 256>>>(on_c, on_a, on_d);\n', ''], ['cudaMemcpy(c.data(), on_c, n * sizeof(float), cudaMemcpyDeviceToHost);\n', 'cudaMemcpy(c.data(), on_c, n * sizeof(float), cudaMemcpyDeviceToHost);\n  add<<<n / 256, 256>>>(on_c, on_a, on_d);\n']],
      ['counted in a loop of its own', [', again += d[i] == 4 * i;', ';\n  for (int i = 0; i < n; i++) if (d[i] == 4 * i) again++;']],
    ],
  },
  'cu1-copy/copy.cu': {
    wrong: [
      ['numbers counted, not bytes', ['cudaMemcpy(back, on_card, n * sizeof(int)', 'cudaMemcpy(back, on_card, n']],
      ['the wrong direction', ['cudaMemcpyDeviceToHost', 'cudaMemcpyHostToDevice']],
      ['where from and where to the wrong way round', ['cudaMemcpy(back, on_card,', 'cudaMemcpy(on_card, back,']],
      ['back printed and never filled', ['  cudaMemcpy(back, on_card, n * sizeof(int), cudaMemcpyDeviceToHost);\n', '']],
      ['copied before the kernel ran', ['  fill<<<1, n>>>(on_card);\n  cudaMemcpy(back, on_card, n * sizeof(int), cudaMemcpyDeviceToHost);\n', '  cudaMemcpy(back, on_card, n * sizeof(int), cudaMemcpyDeviceToHost);\n  fill<<<1, n>>>(on_card);\n']],
    ],
    right: [
      ['the size of the whole array', ['cudaMemcpy(back, on_card, n * sizeof(int)', 'cudaMemcpy(back, on_card, sizeof(back)']],
      ['one number at a time', ['cudaMemcpy(back, on_card, n * sizeof(int), cudaMemcpyDeviceToHost);', 'for (int i = 0; i < n; i++) cudaMemcpy(&back[i], on_card + i, sizeof(int), cudaMemcpyDeviceToHost);']],
      ['freed as soon as it is copied', ['  cudaFree(on_card);\n', ''], ['cudaMemcpyDeviceToHost);\n', 'cudaMemcpyDeviceToHost);\n  cudaFree(on_card);\n']],
    ],
  },
  'cu1-copy/cost.cu': {
    wrong: [
      ['one way alone', ['2 * gb / BUS', 'gb / BUS']],
      ['times the speed, not over it', ['2 * gb / BUS', '2 * gb * BUS']],
      ['the wrong one of the two speeds', ['2 * gb / BUS', '2 * gb / CARD']],
      ['read there and back on the card too', ['return gb / CARD', 'return 2 * gb / CARD']],
    ],
    right: [
      ['one way and the other', ['2 * gb / BUS', 'gb / BUS + gb / BUS']],
      ['what one gigabyte takes, times how many', ['2 * gb / BUS', '2 / BUS * gb'], ['return gb / CARD', 'return 1 / CARD * gb']],
    ],
  },
  'cu1-uneven/uneven.cu': {
    wrong: [
      ['no guard', ['if (i < n) a[i]', 'a[i]']],
      ['not rounded up', ['(n + size - 1) / size', 'n / size']],
      ['the guard off by one', ['if (i < n)', 'if (i <= n)']],
      ['the guard off by one the other way', ['if (i < n)', 'if (i < n - 1)']],
      ['the guard the wrong way round', ['if (i < n)', 'if (i >= n)']],
    ],
    right: [
      ['the guard returns', ['if (i < n) a[i] *= 2;', 'if (i >= n) return;\n  a[i] = 2 * a[i];']],
      ['rounded up the other way', ['(n + size - 1) / size', '(n - 1) / size + 1']],
      ['one block more than it takes', ['(n + size - 1) / size', 'n / size + 1']],
    ],
  },
  'cu1-uneven/strided.cu': {
    wrong: [
      ['on by one block alone', ['i += blockDim.x * gridDim.x', 'i += blockDim.x']],
      ['on by the number of blocks', ['i += blockDim.x * gridDim.x', 'i += gridDim.x']],
      ['the loop off by one', ['threadIdx.x; i < n;', 'threadIdx.x; i <= n;']],
      ['on by one', ['i += blockDim.x * gridDim.x', 'i++']],
      ['the block left out of where it begins', [`int i = ${ME}; i < n`, 'int i = threadIdx.x; i < n']],
    ],
    right: [
      ['a while loop', [`for (int i = ${ME}; i < n; i += blockDim.x * gridDim.x) a[i] *= 2;`, `int i = ${ME};\n  while (i < n) {\n    a[i] *= 2;\n    i += gridDim.x * blockDim.x;\n  }`]],
      ['the width in a variable', [`for (int i = ${ME}; i < n; i += blockDim.x * gridDim.x) a[i] *= 2;`, `int me = ${ME}, wide = blockDim.x * gridDim.x;\n  for (int round = 0; me + round * wide < n; round++) a[me + round * wide] *= 2;`]],
    ],
  },
  'cu1-picture/picture.cu': {
    wrong: [
      ['the thread left out', ['int x = blockIdx.x * blockDim.x + threadIdx.x', 'int x = blockIdx.x * blockDim.x']],
      ['the block left out', ['int y = blockIdx.y * blockDim.y + threadIdx.y', 'int y = threadIdx.y']],
      ['x and y the wrong way round', ['int x = blockIdx.x * blockDim.x + threadIdx.x', 'int x = blockIdx.y * blockDim.y + threadIdx.y'], ['int y = blockIdx.y * blockDim.y + threadIdx.y', 'int y = blockIdx.x * blockDim.x + threadIdx.x']],
      ['y with the x of its block', ['int y = blockIdx.y * blockDim.y + threadIdx.y', 'int y = blockIdx.x * blockDim.y + threadIdx.y']],
      ['no guard', ['  if (x >= width || y >= height) return;\n', '']],
    ],
    right: [
      ['the 8 written out', ['blockIdx.x * blockDim.x + threadIdx.x', 'blockIdx.x * 8 + threadIdx.x'], ['blockIdx.y * blockDim.y + threadIdx.y', 'blockIdx.y * 8 + threadIdx.y']],
      ['two guards', ['if (x >= width || y >= height) return;', 'if (x > width - 1) return;\n  if (y > height - 1) return;']],
    ],
  },
  'cu1-picture/waiting.cu': {
    wrong: [
      ['the time over the work', ['100 * worked / spent', '100 * spent / worked']],
      ['the work, not the waiting', ['100 - 100 * worked / spent', '100 * worked / spent']],
      ['the slowest never begun anew', ['int slowest = 0, dots = 0;', 'int dots = 0;'], ['long worked = 0, spent = 0;', 'long worked = 0, spent = 0;\n  int slowest = 0;']],
      ['the dots never begun anew', ['int slowest = 0, dots = 0;', 'int slowest = 0;'], ['long worked = 0, spent = 0;', 'long worked = 0, spent = 0;\n  int dots = 0;']],
      ['divided before it is multiplied', ['100 - 100 * worked / spent', '100 - worked / spent * 100']],
      ['the slowest’s rounds counted once, not for each dot', ['(long)slowest * dots', 'slowest']],
      ['the rows of a block gone through one too far', ['y < by + 8 &&', 'y <= by + 8 &&']],
    ],
    right: [
      ['the slowest begun at the block’s first dot, not at 0',['int slowest = 0, dots = 0;', 'int slowest = a[by * width + bx], dots = 0;']],
      ['in numbers with a point, printed whole', ['%ld%% went to waiting\\n", 100 - 100 * worked / spent', '%.0f%% went to waiting\\n", 100 - 100.0 * worked / spent']],
      ['the blocks counted, and not stepped by eight', ['for (int by = 0; by < height; by += 8)', 'for (int row = 0; row < (height + 7) / 8; row++)'], ['for (int bx = 0; bx < width; bx += 8) {', 'for (int column = 0; column < (width + 7) / 8; column++) {\n      int by = row * 8, bx = column * 8;']],
    ],
  },
  'cu1-errors/errors.cu': {
    wrong: [
      ['printed also where nothing went wrong', ['    if (error != cudaSuccess)                              \\\n', '']],
      ['printed only where nothing went wrong', ['error != cudaSuccess', 'error == cudaSuccess']],
      ['the error’s number, not its words', ['"line %d: %s\\n", __LINE__, cudaGetErrorString(error)', '"line %d: %d\\n", __LINE__, error']],
      ['it ends in place of going on', ['printf("line %d: %s\\n", __LINE__, cudaGetErrorString(error)); \\', '{ printf("line %d: %s\\n", __LINE__, cudaGetErrorString(error)); exit(1); } \\'], ['#include <cstdio>', '#include <cstdio>\n#include <cstdlib>']],
      ['the error thrown away', ['printf("line %d: %s\\n", __LINE__, cudaGetErrorString(error)); \\', '(void)error; \\']],
    ],
    right: [
      ['an error is any number but 0', ['if (error != cudaSuccess) ', 'if (error) ']],
      ['the line and the words in two', ['printf("line %d: %s\\n", __LINE__, cudaGetErrorString(error)); \\', '{ printf("line %d: ", __LINE__); printf("%s\\n", cudaGetErrorString(error)); } \\']],
      ['a function behind the macro', ['#define CHECK(call)                                        \\\n  do {                                                     \\\n    cudaError_t error = (call);                            \\\n    if (error != cudaSuccess)                              \\\n      printf("line %d: %s\\n", __LINE__, cudaGetErrorString(error)); \\\n  } while (0)', 'void heard(cudaError_t error, int line) {\n  if (error != cudaSuccess) printf("line %d: %s\\n", line, cudaGetErrorString(error));\n}\n#define CHECK(call) heard((call), __LINE__)']],
    ],
  },
  'cu1-errors/asked.cu': {
    wrong: [
      ['the second launch left at 256', ['<<<1, prop.maxThreadsPerBlock>>>', '<<<1, 256>>>']],
      ['the second launch with the threads of a warp', ['<<<1, prop.maxThreadsPerBlock>>>', '<<<1, prop.warpSize>>>']],
      ['the two numbers the wrong way round', ['threads\\n", prop.maxThreadsPerBlock', 'threads\\n", prop.warpSize'], ['a warp is %d threads\\n", prop.warpSize', 'a warp is %d threads\\n", prop.maxThreadsPerBlock']],
      ['blocks and threads the wrong way round', ['<<<1, prop.maxThreadsPerBlock>>>', '<<<prop.maxThreadsPerBlock, 1>>>']],
      ['printed also where nothing went wrong', ['    if (error != cudaSuccess)                              \\\n', '']],
    ],
    right: [
      ['the two lines printed before the first launch', ['  printf("a block may have %d threads\\n", prop.maxThreadsPerBlock);\n  printf("a warp is %d threads\\n", prop.warpSize);\n', ''], ['  nothing<<<1, 5000>>>();\n', '  printf("a block may have %d threads\\n", prop.maxThreadsPerBlock);\n  printf("a warp is %d threads\\n", prop.warpSize);\n  nothing<<<1, 5000>>>();\n']],
      ['the most in a variable', ['  nothing<<<1, prop.maxThreadsPerBlock>>>();', '  int most = prop.maxThreadsPerBlock;\n  nothing<<<1, most>>>();']],
      ['the warp said first', ['  printf("a block may have %d threads\\n", prop.maxThreadsPerBlock);\n  printf("a warp is %d threads\\n", prop.warpSize);\n', '  printf("a warp is %d threads\\n", prop.warpSize);\n  printf("a block may have %d threads\\n", prop.maxThreadsPerBlock);\n']],
    ],
  },
  'cu2-race/race.cu': {
    wrong: [
      ['three steps, written shorter', ['atomicAdd(&count[0], 1)', 'count[0] += 1']],
      ['added once, not a thousand times', ['for (int i = 0; i < 1000; i++) atomicAdd', 'atomicAdd']],
      ['what atomicAdd gave back written over it', ['atomicAdd(&count[0], 1)', 'count[0] = atomicAdd(&count[0], 1)']],
      ['one round too many', ['i < 1000', 'i <= 1000']],
    ],
    right: [
      ['the pointer itself', ['&count[0]', 'count']],
      ['each thread’s own sum, and one add', ['for (int i = 0; i < 1000; i++) atomicAdd(&count[0], 1);', 'int mine = 0;\n  for (int i = 0; i < 1000; i++) mine++;\n  atomicAdd(count, mine);']],
    ],
  },
  'cu2-race/tickets.cu': {
    wrong: [
      ['the counter read again after the add', ['int ticket = atomicAdd(next, 1);', 'atomicAdd(next, 1);\n  int ticket = next[0];']],
      ['one place too far', ['int ticket = atomicAdd(next, 1);', 'int ticket = atomicAdd(next, 1) + 1;']],
      ['still three steps', ['int ticket = atomicAdd(next, 1);', 'int ticket = next[0];\n  next[0] = ticket + 1;']],
      ['nothing added', ['atomicAdd(next, 1)', 'atomicAdd(next, 0)']],
    ],
    right: [
      ['the address of the first place', ['atomicAdd(next, 1)', 'atomicAdd(&next[0], 1)']],
      ['in one line', ['  int ticket = atomicAdd(next, 1);\n  seats[ticket] =', '  seats[atomicAdd(next, 1)] =']],
    ],
  },
  'cu2-shared/shared.cu': {
    wrong: [
      ['no barrier', [BARRIER, '']],
      ['one’s own number', ['table[63 - mine]', 'table[mine]']],
      ['one place too far', ['table[63 - mine]', 'table[64 - mine]']],
      ['the barrier in an if', [BARRIER, '  if (mine < 32) __syncthreads();\n']],
      ['the barrier after the read', [BARRIER, ''], ['table[63 - mine];\n', 'table[63 - mine];\n  __syncthreads();\n']],
    ],
    right: [
      ['turned as it is put down', ['table[mine] =', 'table[63 - mine] ='], ['= table[63 - mine];', '= table[mine];']],
      ['the partner in a variable', ['a[first + mine] = table[63 - mine];', 'int partner = blockDim.x - 1 - mine;\n  a[first + mine] = table[partner];']],
    ],
  },
  'cu2-shared/transpose.cu': {
    wrong: [
      ['no barrier', [BARRIER, '']],
      ['not turned', ['tile[threadIdx.x][threadIdx.y]', 'tile[threadIdx.y][threadIdx.x]']],
      ['one of the two twice', ['tile[threadIdx.x][threadIdx.y]', 'tile[threadIdx.x][threadIdx.x]']],
      ['by the place in the table, not in the tile', ['= tile[threadIdx.x][threadIdx.y]', '= tile[tx % T][tx % T]']],
    ],
    right: [
      ['turned as it is put down', ['tile[threadIdx.y][threadIdx.x] =', 'tile[threadIdx.x][threadIdx.y] ='], ['= tile[threadIdx.x][threadIdx.y];', '= tile[threadIdx.y][threadIdx.x];']],
      ['by the places written to', ['= tile[threadIdx.x][threadIdx.y]', '= tile[tx % T][ty % T]']],
    ],
  },
  'cu2-sum/sum.cu': {
    wrong: [
      ['no barrier in the rounds', ['    __syncthreads();\n', '']],
      ['the partner one place too near', ['table[threadIdx.x + half]', 'table[threadIdx.x + half - 1]']],
      ['the neighbour, not the partner', ['table[threadIdx.x + half]', 'table[threadIdx.x + 1]']],
      ['nobody left out of a round', ['if ((int)threadIdx.x < half) ', '']],
      ['taken over, not added', ['table[threadIdx.x] += ', 'table[threadIdx.x] = ']],
      ['the barrier in the if', ['if ((int)threadIdx.x < half) table[threadIdx.x] += table[threadIdx.x + half];\n    __syncthreads();', 'if ((int)threadIdx.x < half) {\n      table[threadIdx.x] += table[threadIdx.x + half];\n      __syncthreads();\n    }']],
    ],
    right: [
      ['the guard the other way round', ['if ((int)threadIdx.x < half) ', 'if (threadIdx.x + half < 2 * half) ']],
      ['the barrier at the head of each round', ['  __syncthreads();\n  for (int half', '  for (int half'], ['    if ((int)threadIdx.x < half) table[threadIdx.x] += table[threadIdx.x + half];\n    __syncthreads();\n', '    __syncthreads();\n    if ((int)threadIdx.x < half) table[threadIdx.x] = table[threadIdx.x] + table[threadIdx.x + half];\n']],
    ],
  },
  'cu2-sum/largest.cu': {
    wrong: [
      ['no barrier in the rounds', ['table[threadIdx.x + half]);\n    __syncthreads();\n', 'table[threadIdx.x + half]);\n']],
      ['added in the rounds', ['table[threadIdx.x] = max(table[threadIdx.x], table[threadIdx.x + half])', 'table[threadIdx.x] += table[threadIdx.x + half]']],
      ['the blocks’ largest added up', ['atomicMax(most', 'atomicAdd(most']],
      ['the number that stands out forgotten', ['  a[12345] = 1000;\n', '']],
      ['the smallest', ['= max(', '= min(']],
      ['looked at and then written, in place of atomicMax', ['if (threadIdx.x == 0) atomicMax(most, table[0]);', 'if (threadIdx.x == 0 && table[0] > most[0]) most[0] = table[0];']],
    ],
    right: [
      ['the larger by a question', ['= max(table[threadIdx.x], table[threadIdx.x + half])', '= table[threadIdx.x] > table[threadIdx.x + half] ? table[threadIdx.x] : table[threadIdx.x + half]']],
      ['taken over only where it is larger', ['if ((int)threadIdx.x < half) table[threadIdx.x] = max(table[threadIdx.x], table[threadIdx.x + half]);', 'if ((int)threadIdx.x < half && table[threadIdx.x + half] > table[threadIdx.x]) table[threadIdx.x] = table[threadIdx.x + half];']],
    ],
  },
  'cu2-shuffle/shuffle.cu': {
    wrong: [
      ['the last round left out', ['d > 0', 'd > 1']],
      ['the first round left out', ['d = 16', 'd = 8']],
      ['taken over, not added', ['value += ', 'value = ']],
      ['from the wrong side', ['__shfl_down_sync', '__shfl_up_sync']],
      ['one place on in each round', ['value, d)', 'value, 1)']],
    ],
    right: [
      ['from 1 up to 16', ['int d = 16; d > 0; d /= 2', 'int d = 1; d < 32; d *= 2']],
      ['the other’s in a variable', ['value += __shfl_down_sync(0xffffffff, value, d);', '{\n    int other = __shfl_down_sync(0xffffffff, value, d);\n    value = value + other;\n  }']],
    ],
  },
  'cu2-shuffle/blocksum.cu': {
    wrong: [
      ['no barrier', [BARRIER, '']],
      ['the warp and the place in it the wrong way round', ['if (threadIdx.x % 32 == 0) warps[threadIdx.x / 32]', 'if (threadIdx.x / 32 == 0) warps[threadIdx.x % 8]']],
      ['the table read past its end', ['lane < 8 ? warps[lane] : 0', 'warps[lane % 8]']],
      ['every warp adds the whole to the total', ['if (threadIdx.x == 0) atomicAdd', 'if (lane == 0) atomicAdd']],
      ['no table: every warp adds its own sum to the total', ['  if (threadIdx.x % 32 == 0) warps[threadIdx.x / 32] = value;\n  __syncthreads();\n  int lane = threadIdx.x % 32;\n  value = lane < 8 ? warps[lane] : 0;\n  for (int d = 16; d > 0; d /= 2) value += __shfl_down_sync(0xffffffff, value, d);\n  if (threadIdx.x == 0) atomicAdd(total, value);', '  if (threadIdx.x % 32 == 0) atomicAdd(total, value);\n  __syncthreads();']],
      ['three steps on the total', ['atomicAdd(total, value)', 'total[0] += value']],
      ['the first of the eight left out', ['lane < 8 ? warps[lane] : 0', 'lane > 0 && lane < 8 ? warps[lane] : 0']],
    ],
    right: [
      ['the eight summed from 4 on', ['value = lane < 8 ? warps[lane] : 0;\n  for (int d = 16;', 'value = lane < 8 ? warps[lane] : 0;\n  for (int d = 4;']],
      ['the first warp alone sums the eight', ['  value = lane < 8 ? warps[lane] : 0;\n  for (int d = 16; d > 0; d /= 2) value += __shfl_down_sync(0xffffffff, value, d);\n', '  if (threadIdx.x >= 32) return;\n  value = lane < 8 ? warps[lane] : 0;\n  for (int d = 16; d > 0; d /= 2) value += __shfl_down_sync(0xffffffff, value, d);\n']],
      ['the place in the warp and the warp in variables from the start', ['  if (threadIdx.x % 32 == 0) warps[threadIdx.x / 32] = value;\n  __syncthreads();\n  int lane = threadIdx.x % 32;\n', '  int lane = threadIdx.x % 32, warp = threadIdx.x / 32;\n  if (lane == 0) warps[warp] = value;\n  __syncthreads();\n']],
    ],
  },
  'cu2-histogram/histogram.cu': {
    wrong: [
      ['three steps on the table', ['atomicAdd(&table[a[i] / 16], 1)', 'table[a[i] / 16]++']],
      ['the number, not its box', ['table[a[i] / 16]', 'table[a[i] % 16]']],
      ['the boxes written over, not added to', ['atomicAdd(&boxes[threadIdx.x], table[threadIdx.x])', 'boxes[threadIdx.x] = table[threadIdx.x]']],
      ['three steps on the card’s memory', ['atomicAdd(&boxes[threadIdx.x], table[threadIdx.x])', 'boxes[threadIdx.x] += table[threadIdx.x]']],
      ['one box too few handed over', ['  if (threadIdx.x < 16) atomicAdd(', '  if (threadIdx.x < 15) atomicAdd(']],
      ['every thread hands over every box', ['  if (threadIdx.x < 16) atomicAdd(&boxes[threadIdx.x], table[threadIdx.x]);', '  for (int one = 0; one < 16; one++) atomicAdd(&boxes[one], table[one]);']],
      ['no table: all straight to the card’s memory', ['atomicAdd(&table[a[i] / 16], 1);', 'atomicAdd(&boxes[a[i] / 16], 1);'], ['  if (threadIdx.x < 16) atomicAdd(&boxes[threadIdx.x], table[threadIdx.x]);\n', '']],
    ],
    right: [
      ['the box in a variable', ['i += gridDim.x * blockDim.x) atomicAdd(&table[a[i] / 16], 1);', 'i += gridDim.x * blockDim.x) {\n    int box = a[i] / 16;\n    atomicAdd(&table[box], 1);\n  }']],
      ['the first thread hands over all sixteen', ['  if (threadIdx.x < 16) atomicAdd(&boxes[threadIdx.x], table[threadIdx.x]);', '  if (threadIdx.x == 0)\n    for (int one = 0; one < 16; one++) atomicAdd(&boxes[one], table[one]);']],
      ['each thread counts by itself first, and adds that to the table', ['  for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += gridDim.x * blockDim.x) atomicAdd(&table[a[i] / 16], 1);\n', '  int mine[16] = {};\n  for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < n; i += gridDim.x * blockDim.x) mine[a[i] / 16]++;\n  for (int one = 0; one < 16; one++) if (mine[one]) atomicAdd(&table[one], mine[one]);\n']],
      ['an empty box not handed over', ['  if (threadIdx.x < 16) atomicAdd(', '  if (threadIdx.x < 16 && table[threadIdx.x] > 0) atomicAdd(']],
    ],
  },
  'cu2-histogram/fewer.cu': {
    wrong: [
      ['the numbers of one block', ['return NUMBERS;', 'return NUMBERS / BLOCKS;']],
      ['blocks and boxes added, not multiplied', ['BLOCKS * BOXES', 'BLOCKS + BOXES']],
      ['the boxes of one block', ['BLOCKS * BOXES', 'BOXES']],
      ['one add for each number and box', ['return NUMBERS;', 'return NUMBERS * BOXES;']],
    ],
    right: [
      ['the other way round', ['BLOCKS * BOXES', 'BOXES * BLOCKS']],
      ['added up block by block', ['return BLOCKS * BOXES;', 'long all = 0;\n  for (int block = 0; block < BLOCKS; block++) all += BOXES;\n  return all;']],
    ],
  },
  'cu2-heat/heat.cu': {
    wrong: [
      ['one sheet read and written', ['(a, b);\n    std::swap(a, b);', '(a, a);']],
      ['b made a after the first step, so one sheet from then on', ['std::swap(a, b);', 'b = a;']],
      ['the mean of five places, its own among them', ['(from[i - 1] + from[i + 1] + from[i - N] + from[i + N]) / 4', '(from[i] + from[i - 1] + from[i + 1] + from[i - N] + from[i + N]) / 5']],
      ['no swap', ['    std::swap(a, b);\n', '']],
      ['a neighbour taken twice, and one never', ['from[i - 1] + from[i + 1]', 'from[i + 1] + from[i + 1]']],
      ['the neighbours at the corners', ['from[i - 1] + from[i + 1] + from[i - N] + from[i + N]', 'from[i - N - 1] + from[i - N + 1] + from[i + N - 1] + from[i + N + 1]']],
      ['the new sheet read for two of the four', ['from[i - 1] + from[i + 1] + from[i - N]', 'to[i - 1] + from[i + 1] + to[i - N]']],
      ['written back to the sheet that is read too', ['+ from[i + N]) / 4;', '+ from[i + N]) / 4;\n  ((float *)from)[i] = to[i];']],
    ],
    right: [
      ['a quarter of the sum', ['(from[i - 1] + from[i + 1] + from[i - N] + from[i + N]) / 4', '0.25f * (from[i + N] + from[i - N] + from[i + 1] + from[i - 1])']],
      ['swapped by hand', ['std::swap(a, b);', 'float *was = a;\n    a = b;\n    b = was;']],
      ['two launches a round, there and back', ['step <= 600; step++', 'step <= 600; step += 2'], ['std::swap(a, b);', 'spread<<<dim3(N / 8, N / 8), dim3(8, 8)>>>(b, a);']],
      ['which is read by whether the step is odd', ['(a, b);\n    std::swap(a, b);', '(step % 2 ? a : b, step % 2 ? b : a);']],
      ['with the frames of the lesson’s start', ['std::swap(a, b);\n', 'std::swap(a, b);\n    if (step % 30) continue;\n    cudaMemcpy(plate.data(), a, N * N * sizeof(float), cudaMemcpyDeviceToHost);\n    printf("@grid plate [");\n    for (int i = 0; i < N * N; i++)\n      printf("%s%.0f%s", i % N ? "," : i ? ",[" : "[", plate[i], i % N == N - 1 ? "]" : "");\n    printf("]\\n");\n']],
      ['both sheets in one piece of memory', ['  cudaMalloc(&a, N * N * sizeof(float));\n  cudaMalloc(&b, N * N * sizeof(float));\n', '  cudaMalloc(&a, 2 * N * N * sizeof(float));\n  b = a + N * N;\n']],
    ],
  },
  'cu2-heat/settle.cu': {
    wrong: [
      ['one sheet read and written', ['(a, b);\n      std::swap(a, b);', '(a, a);']],
      ['the mean of five places, its own among them', ['(from[i - 1] + from[i + 1] + from[i - N] + from[i + N]) / 4', '(from[i] + from[i - 1] + from[i + 1] + from[i - N] + from[i + N]) / 5']],
      ['held to the beginning, not to the last round', ['    for (int i = 0; i < N * N; i++) before[i] = plate[i];\n', '']],
      ['kept before it is held to the last', ['    float most = 0;\n', '    for (int i = 0; i < N * N; i++) before[i] = plate[i];\n    float most = 0;\n']],
      ['stopped at 0.1', ['most < 0.01f', 'most < 0.1f']],
      ['rounds counted, not steps', ['settled after %d steps\\n", step)', 'settled after %d steps\\n", step / 10)']],
      ['the middle alone looked at', ['most = fmaxf(most, fabsf(plate[i] - before[i]))', 'most = fabsf(plate[N / 2 * N + N / 2] - before[N / 2 * N + N / 2])']],
      ['the last round not counted', ['settled after %d steps\\n", step)', 'settled after %d steps\\n", step - 10)']],
      ['one round too many counted', ['settled after %d steps\\n", step)', 'settled after %d steps\\n", step + 10)']],
      ['every step looked at, not every tenth', ['one < 10', 'one < 1']],
    ],
    right: [
      ['a loop that breaks', ['for (bool still = false; !still;) {', 'for (;;) {'], ['still = most < 0.01f;', 'if (most < 0.01f) break;']],
      ['the last sheet kept whole', ['for (int i = 0; i < N * N; i++) before[i] = plate[i];', 'before = plate;']],
      ['the largest by an if', ['most = fmaxf(most, fabsf(plate[i] - before[i]));', '{\n      float change = fabsf(plate[i] - before[i]);\n      if (change > most) most = change;\n    }']],
    ],
  },
  'cu3-matmul/matmul.cu': {
    wrong: [
      ['along a row of b', ['b[i * n + column]', 'b[column * n + i]']],
      ['row and column the wrong way round', ['a[row * n + i] * b[i * n + column]', 'a[column * n + i] * b[i * n + row]']],
      ['one round too many', ['i < n; i++) sum += a[row', 'i <= n; i++) sum += a[row']],
      ['taken over, not added', ['sum += a[row', 'sum = a[row']],
      ['the last pair left out', ['i < n; i++) sum += a[row', 'i < n - 1; i++) sum += a[row']],
    ],
    right: [
      ['from the end', ['int i = 0; i < n; i++) sum += a[row', 'int i = n - 1; i >= 0; i--) sum += a[row']],
      ['by pointers', ['for (int i = 0; i < n; i++) sum += a[row * n + i] * b[i * n + column];', 'const float *along = a + row * n, *down = b + column;\n  for (int i = 0; i < n; i++, down += n) sum += along[i] * *down;']],
    ],
  },
  'cu3-matmul/tiled.cu': {
    wrong: [
      ['no barrier before the tiles are read', ['    __syncthreads();\n    for', '    for']],
      ['no barrier after they are read', ['tb[k][threadIdx.x];\n    __syncthreads();\n', 'tb[k][threadIdx.x];\n']],
      ['the two tiles read the wrong way round', ['ta[threadIdx.y][k] * tb[k][threadIdx.x]', 'ta[k][threadIdx.y] * tb[threadIdx.x][k]']],
      ['no 0 past the edge', ['row < n && across < n ? a[row * n + across] : 0', 'a[row * n + across]'], ['down < n && column < n ? b[down * n + column] : 0', 'b[down * n + column]']],
      ['one round too few in a tile', ['k < 16', 'k < 15']],
      ['the early return kept', ['  float sum = 0;\n  for (int t', '  if (row >= n || column >= n) return;\n  float sum = 0;\n  for (int t']],
    ],
    right: [
      ['0 first, then what is there', ['ta[threadIdx.y][threadIdx.x] = row < n && across < n ? a[row * n + across] : 0;', 'ta[threadIdx.y][threadIdx.x] = 0;\n    if (row < n && across < n) ta[threadIdx.y][threadIdx.x] = a[row * n + across];']],
      ['the tile of b turned as it is put down', ['tb[threadIdx.y][threadIdx.x] =', 'tb[threadIdx.x][threadIdx.y] ='], ['* tb[k][threadIdx.x]', '* tb[threadIdx.x][k]']],
    ],
  },
  'cu3-stars/stars.cu': {
    wrong: [
      ['over d²', ['ax += dx / (d * d * d)', 'ax += dx / (d * d)'], ['ay += dy / (d * d * d)', 'ay += dy / (d * d)']],
      ['over d', ['ax += dx / (d * d * d)', 'ax += dx / d'], ['ay += dy / (d * d * d)', 'ay += dy / d']],
      ['over nothing', ['ax += dx / (d * d * d)', 'ax += dx'], ['ay += dy / (d * d * d)', 'ay += dy']],
      ['pushed away, not pulled', ['ax += dx', 'ax -= dx'], ['ay += dy', 'ay -= dy']],
      ['dx and dy the wrong way round', ['ax += dx', 'ax += dy'], ['ay += dy', 'ay += dx']],
      ['dx for both', ['ay += dy', 'ay += dx']],
      ['no brackets round the three', ['ax += dx / (d * d * d)', 'ax += dx / d * d * d'], ['ay += dy / (d * d * d)', 'ay += dy / d * d * d']],
      ['the last star’s pull alone', ['ax += dx', 'ax = dx'], ['ay += dy', 'ay = dy']],
      ['up and down left out', ['    ay += dy / (d * d * d);\n', '']],
    ],
    right: [
      ['divided three times', ['dx / (d * d * d)', 'dx / d / d / d'], ['dy / (d * d * d)', 'dy / d / d / d']],
      ['one over d³ in a variable', ['    ax += dx / (d * d * d);\n    ay += dy / (d * d * d);\n', '    float near = 1 / (d * d * d);\n    ax += near * dx, ay += near * dy;\n']],
      ['itself left out, whose pull is nothing', ['    ax += dx / (d * d * d);', '    if (j == i) continue;\n    ax += dx / (d * d * d);']],
    ],
  },
  'cu3-stars/tilestars.cu': {
    wrong: [
      ['no barrier before the tile is read', ['    __syncthreads();\n    for', '    for']],
      ['no barrier after it is read', ['    }\n    __syncthreads();\n', '    }\n']],
      ['the first 128 every round', ['place[first + threadIdx.x]', 'place[threadIdx.x]']],
      ['one’s own star on the tile', ['place[first + threadIdx.x]', 'place[i]']],
      ['the round’s first star for all', ['place[first + threadIdx.x]', 'place[first]']],
    ],
    right: [
      ['the place in a variable', ['tile[threadIdx.x] = place[first + threadIdx.x];', 'int which = threadIdx.x;\n    tile[which] = place[which + first];']],
      ['put down from the end', ['tile[threadIdx.x] = place[first + threadIdx.x];', 'tile[T - 1 - threadIdx.x] = place[first + T - 1 - threadIdx.x];']],
    ],
  },
  'cu3-keep/keep.cu': {
    wrong: [
      ['0 kept too', ['a[i] > 0', 'a[i] >= 0']],
      ['one place too far', ['out[before[i]]', 'out[before[i] + 1]']],
      ['left where it was', ['out[before[i]]', 'out[i]']],
      ['no guard', ['if (stays[i]) out', 'out']],
      ['the mark written, not the number', ['= a[i];', '= stays[i];']],
      ['those below 0 kept', ['a[i] > 0', 'a[i] < 0']],
    ],
    right: [
      ['the mark by a question', ['stays[i] = a[i] > 0;', 'stays[i] = a[i] > 0 ? 1 : 0;']],
      ['asked of the number again', ['if (stays[i]) out', 'if (a[i] > 0) out']],
      ['marked by an if', ['stays[i] = a[i] > 0;', 'if (a[i] > 0) stays[i] = 1;\n  else stays[i] = 0;']],
    ],
  },
  'cu3-keep/ticketkeep.cu': {
    wrong: [
      ['0 kept too', ['a[i] > 0', 'a[i] >= 0']],
      ['a ticket for every number', ['if (a[i] > 0) out[atomicAdd(next, 1)] = a[i];', 'int at = atomicAdd(next, 1);\n  if (a[i] > 0) out[at] = a[i];']],
      ['the counter read again after the add', ['if (a[i] > 0) out[atomicAdd(next, 1)] = a[i];', 'if (a[i] > 0) {\n    atomicAdd(next, 1);\n    out[next[0]] = a[i];\n  }']],
      ['still three steps', ['out[atomicAdd(next, 1)]', 'out[next[0]++]']],
      ['its own place, not its number, written', ['] = a[i];', '] = i;']],
    ],
    right: [
      ['the ticket in a variable', ['if (a[i] > 0) out[atomicAdd(next, 1)] = a[i];', 'if (a[i] > 0) {\n    int at = atomicAdd(next, 1);\n    out[at] = a[i];\n  }']],
      ['the others return', ['if (a[i] > 0) out[atomicAdd(next, 1)] = a[i];', 'if (a[i] <= 0) return;\n  out[atomicAdd(&next[0], 1)] = a[i];']],
    ],
  },
  'cu3-learn/learn.cu': {
    wrong: [
      ['the 2 left out of the slope for w', ['2 * error * x[i] / n', 'error * x[i] / n']],
      ['the 2 left out of the slope for b', ['2 * error / n', 'error / n']],
      ['the 2 left out of both', ['2 * error * x[i] / n', 'error * x[i] / n'], ['2 * error / n', 'error / n']],
      ['x left out of the slope for w', ['2 * error * x[i] / n', '2 * error / n']],
      ['x in the slope for b too', ['2 * error / n', '2 * error * x[i] / n']],
      ['the wrong sign', ['2 * error * x[i] / n', '-2 * error * x[i] / n'], ['2 * error / n', '-2 * error / n']],
      ['n left out', ['2 * error * x[i] / n', '2 * error * x[i]'], ['2 * error / n', '2 * error']],
      ['three steps, not one', ['atomicAdd(&out[0], 2 * error * x[i] / n)', 'out[0] += 2 * error * x[i] / n'], ['atomicAdd(&out[1], 2 * error / n)', 'out[1] += 2 * error / n']],
      ['the two slopes the wrong way round', ['  atomicAdd(&out[0], 2 * error * x[i] / n);\n  atomicAdd(&out[1], 2 * error / n);\n', '  atomicAdd(&out[1], 2 * error * x[i] / n);\n  atomicAdd(&out[0], 2 * error / n);\n']],
    ],
    right: [
      ['the share both have in a variable', ['  atomicAdd(&out[0], 2 * error * x[i] / n);\n  atomicAdd(&out[1], 2 * error / n);\n', '  float share = 2 * error / n;\n  atomicAdd(&out[0], share * x[i]);\n  atomicAdd(&out[1], share);\n']],
      ['the numbers in another order', ['2 * error * x[i] / n', 'x[i] * error * 2.0f / n'], ['2 * error / n', '(error + error) / n']],
      ['the error the other way round, and taken away', ['atomicAdd(&out[0], 2 * error * x[i] / n)', 'atomicAdd(&out[0], -2 * (y[i] - (w * x[i] + b)) * x[i] / n)']],
    ],
  },
  'cu3-learn/early.cu': {
    wrong: [
      ['stopped at 0.001', ['out[2] < 1e-4f', 'out[2] < 1e-3f']],
      ['the 2 left out of both', ['2 * error * x[i] / n', 'error * x[i] / n'], ['2 * error / n', 'error / n']],
      ['the slope looked at, not the loss', ['out[2] < 1e-4f', 'out[0] < 1e-4f']],
      ['never stopped', ['    if (out[2] < 1e-4f) break;\n', '']],
      ['asked the wrong way round', ['out[2] < 1e-4f', 'out[2] > 1e-4f']],
    ],
    right: [
      ['whether it is good enough in a variable', ['if (out[2] < 1e-4f) break;', 'bool good = out[2] < 1e-4;\n    if (good) break;']],
      ['0.0001 written out', ['1e-4f', '0.0001']],
      ['a while loop', ['for (; step < 1000; step++) {', 'while (step < 1000) {'], ['    b -= 0.5f * out[1];\n', '    b -= 0.5f * out[1];\n    step++;\n']],
    ],
  },
  'paper2-product/product.cu': {
    wrong: [
      ['the rows of a as long as those of b', ['a[row * inner + i]', 'a[row * columns + i]']],
      ['the rows of b as long as those of a', ['b[i * columns + column]', 'b[i * inner + column]']],
      ['along as many as there are columns', ['i < inner; i++) sum += a[row', 'i < columns; i++) sum += a[row']],
      ['along a row of b', ['b[i * columns + column]', 'b[column * columns + i]']],
      ['taken over, not added', ['sum += a[row', 'sum = a[row']],
    ],
    right: [
      ['from the end', ['int i = 0; i < inner; i++) sum += a[row', 'int i = inner - 1; i >= 0; i--) sum += a[row']],
      ['the product in a variable', ['sum += a[row * inner + i] * b[i * columns + column];', '{\n    float one = a[row * inner + i], other = b[i * columns + column];\n    sum = sum + one * other;\n  }']],
    ],
  },
};

/** A lesson's own answer with these changes, each of what stands there exactly once. */
export function changed(id, answer, changes) {
  return changes.reduce((code, [was, is]) => {
    const parts = code.split(was);
    if (parts.length !== 2) throw new Error(`${id}: its answer has “${was}” ${parts.length - 1} times, and a change of it needs it once. Change scripts/answers.mjs with the lesson.`);
    return parts.join(is);
  }, answer);
}

/** Every answer there is above: of which program, what it is, whether it is right, and its code. */
export function answers(all = programs()) {
  const amiss = [];
  const found = Object.entries(TRIED).flatMap(([id, tried]) => {
    const one = all.find((each) => each.id === id);
    if (!one) return void amiss.push(`There is no lesson's program ${id}. Change scripts/answers.mjs with the lessons.`);
    return ['wrong', 'right'].flatMap((which) => tried[which].map(([what, ...changes]) => {
      try {
        return { id, what, right: which === 'right', code: changed(id, one.answer, changes) };
      } catch (error) {
        return void amiss.push(error.message);
      }
    }));
  });
  if (amiss.length) throw new Error(amiss.join('\n'));
  return found;
}
