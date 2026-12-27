# Python in the page: what its trial found

The trial that [One download](../one-download.md) asks for before Python in the page is relied on
([decision 0032](../decisions/0032-every-lesson-runs-in-the-page.md)). Its code is thrown away, and this page is what is kept. It was run
on 2026-12-26, on the lessons of commit `c8eff85`, with the 13 lessons turned into Python since, as of `89df637`. A number here was
measured unless it says otherwise.

**With what.** Pyodide 314.0.8, its core alone, which is CPython 3.14.2. Chromium 149.0.7827.55 without a window (its headless shell), on
Ubuntu 26.04 under WSL 2, on an AMD Ryzen 9 7950X. Beside it the computer's own Python 3.14.4, and Node 24.15. The computer was shared and
busy: its load was 16 to 69 on 32 processors, so a quiet one is likely quicker. A range is the least and the most of the runs.

## The answer

**Does Python start in a frame that can connect to nothing, and do the lessons come out right in it? Yes, but for one lesson of 440.**

- It starts, in 1.1 to 3.2 seconds. With a worker kept ready, a run begins in 2 to 9 ms.
- It is 13.4 MB on disk, and 5.4 to 6.4 MB compressed. The design's limit is 15 MB.
- 987 of 988 answers are right. The one that is not breaks because **the browser's stack ends before Python knows it**. That is a fault a
  learner's own program will meet too. A remedy was tried that makes this answer right as well, in this browser.
- Nothing left the frame, by the browser's list of requests, its network log and the server's own list.

## How large it is

| File | On disk, bytes | gzip | brotli | xz |
|---|---|---|---|---|
| `pyodide.mjs` | 17,758 | 7,119 | 6,389 | 6,932 |
| `pyodide.asm.mjs` | 1,250,259 | 261,215 | 207,278 | 206,608 |
| `pyodide.asm.wasm` | 9,597,892 | 3,593,128 | 2,769,608 | 2,641,764 |
| `python_stdlib.zip` | 2,545,550 | 2,503,691 | 2,481,142 | 2,496,952 |
| **The four** | **13,411,459** | **6,365,153** | **5,464,417** | **5,352,256** |

Each was compressed at its highest setting. The lock file (119,077 bytes) is not needed: it lists 357 packages, and none is carried. A
line that lists none was given in its place. The rest of the archive (types, a command line, a program for Windows) is not needed either.

## What the frame needs to start

The frame has `sandbox="allow-scripts"` and no origin. This is the whole policy it started under:

```
sandbox allow-scripts; default-src 'none'; script-src 'sha256-…' blob: 'wasm-unsafe-eval'; worker-src blob:;
connect-src 'none'; frame-ancestors 'self'
```

The hash is that of the frame's one script. Each part was changed by itself:

| Changed | What came of it |
|---|---|
| No `'wasm-unsafe-eval'` | WebAssembly is refused |
| No `blob:` in `script-src` | The worker starts, and cannot load Pyodide's two scripts |
| `worker-src 'none'` | No worker |
| No `worker-src` at all | It starts: `script-src` counts for workers then |
| `data:` added to `script-src` | Pyodide refused to start: "Classic web workers are not supported" (see below) |
| `MADE_POLICY`, which made pages have today | WebAssembly is refused. **The runner's frame needs a policy of its own** |

`'unsafe-eval'` is not needed.

**How the files get in.** The page fetches the four files and hands them to the frame as bytes, by `postMessage`. The frame makes `blob:`
addresses of the two scripts. Pyodide asks for the other two by `fetch`, so the worker's `fetch` is replaced while Python starts by one that
answers from those bytes. Pyodide's own files are not changed.

**A worker of the newer kind does not start.** In a frame with no origin, this browser refused every `type: 'module'` worker made from a
blob, with a policy and without. A classic worker starts, and may `import()` a blob. Pyodide refuses a classic worker, which it knows by
trying `importScripts` on a `data:` address. The policy refuses that address, so it started. That is luck to lean on, so the worker should
also replace `importScripts` with a function that throws. That was tried, and works.

## How long it takes

Milliseconds, from the worker being made to the first `print`, unless it says otherwise.

| | Runs | Least to most | Middle |
|---|---|---|---|
| A browser just begun: from nothing held to the first print, files read from this computer | 7 | 2,043 to 3,247 | 2,211 |
| The same, from the worker being made | 7 | 1,936 to 3,043 | 2,077 |
| Files in memory, WebAssembly compiled once and kept | 20 | 1,131 to 2,752 | 1,697 |
| Files in memory, compiled again by each worker | 20 | 1,278 to 2,457 | 1,729 |
| **A worker ready: from Run to the first print** | 20 | **1.5 to 8.7** | 2.3 |

- Nearly all of the start is Python's own. In one start that was looked into, loading the scripts took 33 ms of 1,891.
- Keeping the compiled WebAssembly gains little or nothing here.
- During the lessons, with six starting at once at a load of about 50, a start took 1.1 to 7.7 seconds.
- Reading the files took 82 to 163 ms from a server on the same computer. From the web it would be the time of 5 to 6 MB.

## How much memory it takes

Read from Linux: what the browser's process for the page and the frame holds, shared parts divided (Pss, with what was swapped out).
Python's own block is what WebAssembly says of itself.

| | MB |
|---|---|
| The page and the frame, holding the files, with no worker | 76 |
| One more worker, Python ready and idle, 6 times | 32 to 62, middle 41 |
| Python's own block in it, idle | 30 |
| The same block after a program | 30 in 2,972 of 2,994 programs that ended, 90 at most |
| What a worker grew by over a lesson: three ordinary ones | 0 to 3 |
| The same, for the four with the largest blocks | 13 to 51 |

**A program that takes memory without end got 4 GB** before Python said `MemoryError`. That is too much for many computers. The worker can
refuse to let the block grow past a size, again with no change to Pyodide's files. With 512 MB and with 1 GB as the most, Python said
`MemoryError` there, and the program could go on.

## Nothing leaves the frame

While 2,950 programs ran, the browser's list of requests had 8 addresses of the server, each asked for by the page or for the frame before
the first program, and `blob:` addresses, which are memory. The server's own list had the same 8 requests. The browser's network log had
no other address.

Then programs were written that try to get out. None did:

| What was tried | What came of it |
|---|---|
| `fetch`, `XMLHttpRequest`, `EventSource`, `WebSocket` from Python | Refused, or closed at once |
| `urllib`, a plain `socket` | "Socket not connected" |
| Pyodide's own `loadPackage` | "Failed to fetch" |
| Running JavaScript from words | Refused |
| A worker of its own that uses `fetch`, `importScripts` or `import()` | Refused: the policy goes with it |
| What the browser keeps (`indexedDB`, caches), the page around it | Refused, or not there |
| Files of the computer, `subprocess` | It sees only its own made-up disk. No processes |

The browser's list has some of these tries, those of `import()` marked `csp`, which is the policy. The server was asked nothing, and the
network log does not name the address. The
log does show the browser itself opening a UDP socket towards a public IPv6 address, as each page of the trial began. That is believed to
be how it looks whether there is IPv6. It is not the frame's, and it was not looked into further.

**A program can speak to the frame.** Python reaches the worker's `postMessage`, so it can say that it is over, or print what it did not
work out. That cheats nobody but the learner, as printing `@ok` does today. But the frame and the page must take what a worker says as
words, and never let it name another run.

## The lessons

Each program was made ready by the app's own `prepared`, run in a worker of its own, and judged by the app's own `answerOf`. Each was run
twice with the computer's `python3` as well. The seven lessons in LLVM's language are among them, since their interpreter is in Python.

| | Programs | As it should be, on the computer | In the page |
|---|---|---|---|
| **An answer, checked: right** | 988 | 988 | **987** |
| As it begins, checked: not right yet | 988 | 988 | 988 |
| As it begins, run: ends without an error | 1,022 | 993 | 992 |

That is 440 lessons and 2,998 programs, not the design's 242 lessons: courses came, and others were turned into Python. The 29 that break
as they begin on the computer too are not faults here: the check lets a lesson that will be judged break as it begins.

### Those that differ

Three lessons are to be mended or helped:

| Lesson | What happens in the page | Why |
|---|---|---|
| `dsa3-walkers`, step 3 | **Its answer breaks Python**: "Maximum call stack size exceeded" | It lets go of a chain of 20,000 objects. See the next part |
| `dsa1-hidden`, step 3 | As it begins, it breaks: `ZeroDivisionError` | It times 20 quick lines. The browser's clock goes in steps of 0.1 ms, so the time is 0. Its answer is right |
| `dsa1-hidden` and `dsa2-window`, step 3 | As they begin, checked, they are stopped at 10 s: "Is there a loop that never ends?" | They are slow on purpose. On the computer, the check says which test was too slow. The second was stopped 6 times of 6, the first now and then. Their answers are right |

Five more programs were judged alike and said it in other words. In three (`reason3-gate`, `nn3-dropout`, `llvm2-dominate`) a set is printed
in another order, which changes from run to run anyway. In two (`dsa5-quick`, `dsa6-heap`) the check on the computer had cut what was printed
at 64 KB, and the page had not.

**What they print.** 2,960 programs print the same twice on the computer. Of those, 2,923 print the same in the page, letter for letter.
The other 37 are of 17 lessons:

- 12 lessons: a number differs far to the right, mostly in the last digit or two. The most is `nn2-gears`, from the ninth. All are judged the same.
- `dsa1-room`: it shows how much memory a list takes, and that is half in the page, where an address has 32 bits.
- `dsa3-walkers`, `dsa6-heap` and `lmch1-quick`: the broken one, the cut one, and one that prints a time.
- One more, `reason3-resolve`, is a set in another order. It printed the same twice on the computer by chance.

**What was feared and did not come:** no lesson needs a thread, a process, a file, `input()`, numpy, or anything else that is not there.

**The four lessons with `hashlib`** (`dsa10-bloom`, `sd2-ring`, `sd3-shard`, `sd5-count`) run with the core alone. All their steps are right,
and all they print is the same.

### How slow

In turns, one at a time, 5 runs each. The limit is 10 seconds.

| An answer | In the page, ms | The computer's `python3`, ms |
|---|---|---|
| `ml4-grow` | **6,138 to 7,516** | 2,379 to 3,065 |
| `evals3-verdict-py` | 2,246 to 2,510 | 869 to 1,056 |
| `mlmore1-ways`, step 4 | 1,771 to 2,332 | 831 to 995 |
| `lm3-good`, step 4 | 1,736 to 1,974 | 650 to 736 |
| `dsa4-table`, step 2 | 1,412 to 2,246 | 655 to 903 |
| `nn5-needle` | 1,211 to 1,552 | 515 to 757 |

- `ml4-grow` is past the five seconds at which the design has a lesson mended. It took 8.3 s once, with others running. On a computer half as
  quick it would be stopped.
- Of the 988 answers, 8 took over two seconds and 30 over half a second.
- Of the 51 programs that take over 0.3 s on the computer, the page took 0.6 to 4.1 times as long, 2.3 times in the middle. A computer's time
  has Python's start in it, and the page's has not.
- The lessons with a time to keep to are right in the page with their limits as they are, 5 times of 5: `dsa1-hidden`, `dsa2-two-fingers`
  step 2, `dsa2-window` step 3 and `dsa2-prefix` step 3.

## Python's stack, which is the trouble

Python guards its stack by the 10 MB that WebAssembly gives it. The browser's own stack is far smaller, and ends first. Python then does not
say `RecursionError`: it breaks with no Python error, and the worker is of no more use.

| In the page | What came of it |
|---|---|
| A plain function that calls itself, up to 49,950 deep with the limit raised | Fine. Without end: `RecursionError`, as it should be |
| A chain of objects let go, each holding the next | 1,600 fine, 2,000 breaks |
| A function with `lru_cache` that calls itself | 300 deep fine, 400 breaks |
| `__repr__` or `__getattr__` that calls itself without end | Breaks |
| Lists nested 100,000 deep: shown, compared or let go | Breaks |

The computer's own Python does the chain at 200,000 and `lru_cache` at 900. A learner of linked lists or of dynamic programming will come
to both.

**The check in Node would not have seen it.** In a worker of Node's, with the same files, the answer of `dsa3-walkers` is right. With
`resourceLimits: { stackSizeMb: 1 }` it breaks, as in the browser.

**A remedy that was tried.** Pyodide offers CPython's own call to say how much stack there is
(`PyUnstable_ThreadState_SetStackProtection`), so its files stay as they are. How much Python is told decides which side breaks:

| Python is told | The lessons' answers | What was tried above |
|---|---|---|
| 10 MB, as it comes | 987 of 988 right | Breaks, as above |
| 64 KB | `dsa3-walkers` still breaks. Only 82 answers were run | A chain of 200,000 still breaks |
| **48 KB** | **All right**: the same 82, and the other 906 were right with less | A chain of 200,000 is fine, and calls without end say `RecursionError`. Lists nested 200,000 deep still break |
| 40 KB | 35 of the 82 wrong | Nearly the same |
| 32 KB | 82 of 988 wrong: Python has too little left to read its own library | None breaks |

*Corrected 2026-12-26:* at 48 KB, lists nested 200,000 deep break Python only as they are let go. Shown or compared, they give a proper
`RecursionError`. This was seen in Node 24.15, in a worker with a stack of 1 MB (moonforge-160), and not in a browser.

All 988 were not run at 48 KB in one go.

*Since then, 2026-12-26:* they were, in Node 24.15, in workers with a stack of 1 MB (moonforge-160). All 988 were right, twice of two.
The two runs took 452 and 537 s, and the slowest answer, `evals3-verdict-py`, 4.1 and 4.8 s, as moonforge-160 measured them. In a browser they
still were not run so.

The price at 48 KB: `lru_cache` at 400 deep, a `__repr__` 400 deep and 150 brackets in each other are refused, each with a proper Python
error. The computer's Python takes the first. The room between too much and too little is narrow, and it is this browser's. Another browser may
have none.

## Stopping a program

The page holds the clock, and the frame ends the worker. Six runs each, told to stop after one second:

| A program | The frame had ended it after, ms | A new worker was ready after, ms |
|---|---|---|
| `while True: pass` | 0.2 to 0.3 | 1,172 to 1,936 |
| A loop that catches every error | 0.3 to 1.4 | 1,905 to 2,179 |
| One long sum, one long power | 0.2 to 4.5 | 1,693 to 3,279 |
| **Prints without end** | **10,230 to 17,101** | 3,566 to 5,630 |

- With one worker kept ready, the next program was over 2 to 6 ms after the stop.
- What was printed before the stop is kept.
- **A stopped program goes on using a whole processor for two seconds more** (6 times of 6). The browser ends a busy worker only then. The
  page need not wait for it.
- **Prints without end** swamp the frame when each print is a message. With the prints gathered in the worker (the first 1,000 as they come, then
  32 KB at a time, none after 1 MB), the frame had ended it in under 1 ms, 5 times of 5. The price: a program that prints more than 1,000 times and
  then hangs loses up to 32 KB of the last of it.

## Its licence

- **Pyodide** says MPL-2.0 in its own `package.json`. It would be carried unchanged. Its source is `github.com/pyodide/pyodide`, at version
  314.0.8.
- **CPython and its library** are inside it, under Python's own licence (the PSF's).
- **The archive holds no licence text**, neither Pyodide's nor Python's, nor those of the libraries built into it. They have to be
  fetched from their sources, read, and put beside the files. This trial read none of them.

## What was not checked

- **Any other browser**: not Firefox, Safari or Chromium with a window, nor the Windows window (WebView2). The size of the stack, the refused
  kind of worker, the step of the clock and the two seconds after a stop are the browser's, and may differ in each.
- **A slower computer**, or a quiet one. The design asks for one slow and one fast.
- **The app itself.** The page and the frame were the trial's own. The app's server, its policy for the page and the finished download were not
  tried. "Compressed" is each file by itself.
- **A start from the web**, or with the files not yet in the computer's memory.
- **Anybody reading a lesson.** That answers are right does not say that the words around them still hold, as for `dsa1-room`.
- **A quicker start** from a saved picture of a started Python. Pyodide has the parts for it, marked as not for use. It was not tried.

## Does the plan stand

**Yes. Python can be carried and run in the page, under a policy that refuses every connection.** Before it ships, this has to change:

1. **The stack**: Python is told a smaller one. 48 KB did for this browser, and the number is to be found again in each it ships for. What
   still breaks is said in words a learner understands: "This went deeper than the page can go". `dsa3-walkers` is held to it.
2. **The design's words on the worker**: a classic worker from a blob, with a policy of the frame's own, and not `MADE_POLICY`.
3. **The check in Node** gets a stack as small as a browser's, or it passes what breaks in the page. And the lessons are run in the frame before
   each release, as the design says already.
4. **The worker gathers and cuts what is printed**, and has a most for its memory.
5. **Three lessons are mended**: `ml4-grow` is too slow, `dsa1-hidden` step 3 divides by a time of 0, and the starts of `dsa1-hidden` and
   `dsa2-window` step 3 are too slow to be told why.
6. **One worker is kept ready**, as the design has it. Without it each run waits one to three seconds.
7. **The licence texts** are read and added.
