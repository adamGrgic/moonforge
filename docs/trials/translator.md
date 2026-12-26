# The translator for C and CUDA: what its trial found

The trial that [One download](../one-download.md) asks for before the translator is relied on
([decision 0032](../decisions/0032-every-lesson-runs-in-the-page.md)). Its code is thrown away, and this page is what is kept. It was
run on 2026-12-26 at commit `66d3fb9`, in Node 24 on Linux. A number here was measured unless it says *estimate*.

## The answer

**Can a small translator of our own run the lessons in C and CUDA honestly? For CUDA, yes. For the one lesson in C, not as designed.**

- The three CUDA lessons tried are right, and a race, a missing barrier and a wrong read of the card's memory are really seen.
- `dsa10-memory` prints every line it must, and is judged right. But what it teaches is a time, and the times are JavaScript's own: at
  the size it asks the learner to try, they mostly say the opposite of the lesson.
- Size is not the trouble: 888 lines for the four, and some 1,900 for all the lessons (*estimate*), under the design's 3,000.

By the design's own limit, one of the four that cannot be done honestly took the question back to the council. What it could choose
from, and [what it chose](#what-the-council-chose), are below.

## The four lessons

Every step of each was run, as it begins and with its answer: 9 programs, 17 runs. Each was judged by the app's own `answerOf`. The
programs in CUDA were run with 25 different chances each: none was right as it begins, and every answer was right every time.

| Lesson | Right | Time to run, each step's answer | What is not honest in it |
|---|---|---|---|
| `cu2-race` | yes | 28 ms, 3 ms | Nothing found in the numbers. More is lost than in today's stand-in |
| `cu2-shared` | yes | 7 ms, 4 ms | Nothing found |
| `cu2-heat` | yes | 39 ms, 41 ms | Nothing found |
| `dsa10-memory` | its lines, yes | 289 ms (as it begins: it has no answer), 113 ms, under 1 ms | **The times it shows** |

The times are of one run each. In another run, with the machine busier, they were up to three times as long. Reading a program into
JavaScript took 1 to 12 ms more, and 51 ms once.

### `dsa10-memory`: why not

Its first program times a sum along the rows and down the columns, and then asks: change `N` to 64, why is there hardly a difference
now? Nanoseconds a number, rows / columns:

| | `N` 2048 | `N` 64 |
|---|---|---|
| The translator, 15 runs | 5.3 to 8.4 / 7.1 to 17.1 | 27 to 307 / 25 to 253 |
| The same loops by hand in JavaScript, three times the middle of 7 runs | 2.1 to 2.8 / 5.7 to 8.8 | 4.2 to 15.3 / 3.8 to 13.4 |
| The same loops by hand in WebAssembly, the same | 0.8 to 1.0 / 5.4 to 7.0 | 1.4 to 1.9 / 0.7 to 0.8 |

- **At 2048** the columns are slower, as the lesson says, but by some 1.4 to 2.3 times, and not 7 as in WebAssembly. What JavaScript
  does for every number besides reading it hides most of what the cache does.
- **At 64** 12 of 15 runs showed the rows slower, often several times, and two showed the columns more than four times slower. The likely
  cause is the engine, which runs a loop slowly until it has made it fast, whichever loop that falls on. It has nothing to do with
  memory, and a learner would take it for the lesson.
- **The tiles** of the second step gained nothing to speak of: 35 to 58 ms plain, 35 to 75 ms in tiles. The lesson says about half the
  time. WebAssembly by hand gained little or nothing either (29 to 38 ms plain, 26 to 50 ms in tiles), so this may be the machine and not
  the translator. Built with gcc on this same computer afterwards, the tiles took from some 0.6 to 0.8 of the plain time: they do gain,
  though less than the lesson says, and the translator hides it.

The loops by hand were written for this and are not the translator's work. They show what is possible, not what is done.

## How it keeps to C

- **Whole numbers** of 32 bits wrap, signed and unsigned, and division drops the remainder. Division by zero ends the program.
- **`float`** is rounded to 32 bits after every step. All 20 frames of `cu2-heat`, 11,520 numbers, are those of the same sum worked out
  apart.
- **`printf`** writes from a number's exact value, and to the even digit where it lies just between two: 12.5 is written `12`, as in C.
  JavaScript's `toFixed` would write 13.
- **A thread** is a function that can pause: at a barrier, and now and then before any write that another thread can see. Which block goes
  on then is chance. This is one rule for every kernel, and it knows no lesson: `n[0]++`, `n[0] = n[0] + 1`, and a read and a write two
  lines apart all lose adds, in 50 runs of 50 with 4,096 threads. Atomic adds lost none.
- **A barrier left out** of either program of `cu2-shared` gave a wrong result in 50 runs of 50. A barrier that some threads never come
  to stops the program with today's sentence.
- **The card's memory** is shut to `main`, with the sentence there is now. The host's is shut to a kernel too, which today's stand-in
  does not do.
- **What it does not know it says**, with the line where it is found before the run. All 14 other lessons were given to it: every program
  was run right, or said so. None broke in another way.

## What is not honest in it, for every lesson

- **A whole number of 64 bits** is exact to 2^53. Past that, or where a `size_t` goes below 0, the program stops and says it is not run in
  the page yet. It is never wrong in silence, but C would go on.
- **It takes programs a compiler refuses.** Found so far: writing through a pointer to `const`, a CUDA call with no `#include` for it,
  and a function that forgets its `return`.
- **A race between very few threads can hide.** With one add each: 2 threads in one block lost one in 29 runs of 50, 2 blocks of one
  thread in 16 of 50, and 8 threads or more in all 50.
- **A thread pauses only before a write**, never between two reads. A mistake that needs that is not seen.
- **Reading past the end of a row** gives what lies there. C promises nothing of such a read. Only leaving the host's or the card's whole memory is caught.
- **The race is louder than today's.** `cu2-race` begins with some 28,000 of 4,096,000, for threads of one block come between each other
  too. The lesson's words, that on the processor "the count may come out whole", would no longer be true, and need changing.

## What was not checked

- **The CUDA lessons were not compared with a compiler.** Starting `g++` was refused in this lane, and the course check in it ran none of
  the CUDA programs either, for nothing there runs their language. Afterwards a program of C's numbers and `printf` was built with g++ 15
  on the same computer: all 21 lines are the same, letter for letter. The 20 frames of `cu2-heat` are still to be compared.
- **Nothing was run in a browser.** Its clock is coarser, and the 256 MB the trial takes at once may be refused there.
- **The frame's policy.** The translator makes JavaScript and starts it. The policy that made pages have today (`MADE_POLICY` in
  `server/src/served.rs`) allows neither that nor a worker. The runner's frame needs one that does.
- **Stopping** a program that never ends was not tried: the design has the frame end the worker.

## The other lessons

There are 18 lessons in C and CUDA now, not 17: `paper2-product`, in the course on papers, is a CUDA lesson too. So 14 are left, and not
13. Three of them run whole as it stands, by their answers: `cu1-add`, `cu1-uneven` and `cu3-learn`. The last prints `%g` as it begins,
which is not known.

The translator names the first thing it does not know in each. The rest of this list was found by reading the lessons, and so were the
lines, each an *estimate*:

| Not known yet | Lessons | Lines, *estimate* |
|---|---|---|
| Structs as values, and a thread's own rows and structs: `float2`, `make_float2` | `cu3-stars` | 90 |
| `std::vector`: `size`, `push_back`, `resize`, `begin`, `end`, `==`, given to a function | `cu1-picture`, `cu3-keep`, `cu3-stars`, `paper2-product` | 50 |
| Macros that take something, `do … while`, `#line` | `cu1-errors` | 45 |
| `__shfl_down_sync`, `max`, `atomicMax` and their like | `cu2-shuffle`, `cu2-sum` | 60 |
| `auto`, and lambdas that keep nothing | `cu2-histogram`, `cu3-stars`, `paper2-product` | 40 |
| `std::sort`, `std::chrono`, `exit` | `cu3-keep`, `paper2-product` | 40 |
| `printf` in a kernel, and `%g` | `cu1-hello`, `cu3-learn` | 35 |
| Errors, the card's properties, its clock, `cudaFree`, `cudaDeviceSynchronize` | `cu1-hello`, `cu1-copy`, `cu1-errors`, `paper2-product` | 30 |
| A row given `= {}`, `dim3` as a variable, `sqrtf`, `sqrt`, `fabs` | `cu1-copy`, `cu2-histogram`, `cu3-matmul`, `cu3-stars`, `paper2-product` | 40 |

## How large it is

| | Lines | |
|---|---|---|
| For the four lessons | 888 | measured: 657 that read and translate, 231 that it runs on. 1,075 were no line longer than 100 letters |
| What the other 14 use | 430 | *estimate*, the table above |
| What a learner would write next: references, `switch`, shifts, `__device__` functions, a function said before it is written | 350 | *estimate* |
| What a compiler refuses and this must too | 200 | *estimate* |
| **All of them, writing JavaScript** | **some 1,900** | *estimate* |
| Writing WebAssembly for what is not a kernel | 600 more | *estimate*, and the least sure of them |

## What the council could choose

1. **The translator, which writes WebAssembly for `main` and what it calls, and JavaScript for kernels** (some 2,500 lines, *estimate*). A
   kernel has to pause, which JavaScript gives. A loop that is timed has to be fast from the start, which WebAssembly gives. By the loops
   by hand, the first program of `dsa10-memory` would then show what it teaches at 2048, and not yet at 64, where the rows took about
   twice as long as the columns. *This is what the trial suggests*, begun with that one
   lesson, since it is what is unproven.
2. **The translator as designed, and `dsa10-memory` changed**, so that it counts the pieces of memory fetched and shows no time. Its 16
   times more for a column is then exact, and the same on every computer. The least work, but the lesson no longer measures anything.
3. **Clang, carried or as a pack.** All of C and C++, and its loops would be WebAssembly as well. Its size is still to be measured. The
   stand-in for a card would be written again all the same, since its threads must pause and a page has none of `ucontext`, signals or
   `mprotect`.

## What the council chose

All five seats, on 2026-12-26: **the translator goes ahead for the 17 CUDA lessons, and `dsa10-memory` goes on needing a compiler** until a
small trial on it alone. One lesson does not hold up seventeen, and a lesson that shows a false time is worse than one that says it
cannot run. Until that trial, the page that says every lesson runs with the download alone names this one.

- **The trial mends the lesson's timing first.** Each loop runs once untimed, then five times with the least shown, and both sizes read as
  many numbers. By hand in JavaScript that was enough: 1.74 and 1.75 nanoseconds a number at 64, and 1.79 and 4.44 at 2048. WebAssembly is
  written only if the times still mislead after that.
- **It has a rule to pass, said before it is run**: 15 runs in a browser. At 2048 the columns are at least 3 times slower in every run. At 64
  the two are within a quarter of each other in 14. The tiles take at most 0.8 of the plain time in 12.
- **A race is not always found.** The translator can pause between a read and a write, which shows lost adds. It cannot find every race, and
  says so.
