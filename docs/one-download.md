# One download, and every lesson in the page

**This is a design. Of it, eight things are built: the CUDA pack, by another decision; how a lesson turned into Python takes the old one's
place; the start of Python, `runners/python`; how a runner's files come into the build, `scripts/runners.mjs`; the frame, with JavaScript in it
and Stop; Python in that frame, in a build that was given its files; CUDA in the page, by the translator in `runners/c`; and LLVM's language in
the page, on that Python. Python, CUDA and LLVM's language were tried in Chromium 149 on Linux, and in no other browser yet.** The decision it
goes with is
[0032](decisions/0032-every-lesson-runs-in-the-page.md), proposed. The council has read both: [What the council asked of
it](#what-the-council-asked-of-it-and-what-was-built-since) says what that changed, and holds where a later section says otherwise.

The owner's word, 2026-12-22: a person downloads Moonforge and nothing else. Every lesson runs in the page. LLVM's own tools and a real
CUDA card are optional packs, each added with one press.

How to read it: what was looked up in this repository names its file. What is from memory says **(from memory)** and is to be checked
before it is relied on. Every size is an estimate unless it says *measured*. Nothing could be fetched, built or read on the web while this
was first written. **What it says of Python was measured since**, on 2026-12-26, in [a trial](trials/python.md). A number that is a browser's
names it, and *Chromium 149* is that trial's: 149.0.7827.55 without a window, on Linux under WSL 2.

## In short

| A lesson in | Lessons | Runs | Needs beside the download |
|---|---|---|---|
| Assembly, shaders, WGSL, recipes | 26 of the courses, and the app's own labs | in the page, as today | nothing |
| Python | 242 | in the page: Pyodide, carried | nothing |
| JavaScript, until it is turned into Python | 112 | in the page: the browser's own | nothing |
| LLVM's language | 7 | in the page: the interpreter there is, on the Python carried. It is built | nothing |
| C | 1 | in the page: a small translator of our own | nothing |
| CUDA | 16 | in the page: the same translator, standing in for a card | nothing |
| LLVM's language, with LLVM itself | the same 7 | in the page | the LLVM pack, one press |
| CUDA, on the person's own card | the same 16 | `main` in the page, the kernels on the card | the CUDA pack, one press, and an NVIDIA card with its driver |

So all 404 course lessons run with the download alone. A pack adds a second way to run a lesson. It never takes the first away.

The counts are of commit `b31072f`. The card's (205 Python, 229 of 255) are from before the newest courses.

## What the council asked of it, and what was built since

The council read this beside another version of the same design (moonforge-60), and chose this one as the base, 4 to 1. The owner said
yes on 2026-12-23. What the seats asked to change, and what they asked to take from the other, is below. Where it differs from a section
further on, this section holds.

**Built since it was written.** The CUDA pack is on `prototype`, by [decision 0029](decisions/0029-packs-are-fetched-from-their-maker-at-a-press.md):
one press fetches NVIDIA's own compiler from NVIDIA, checks every file's hash, and a CUDA lesson then runs whole on the card, in the
Mythwright carried, behind its wall. A pack is a file of the app's, `packs/<id>.json`, and every pack this design names takes that form.
Where [CUDA on the person's own card](#cuda-on-the-persons-own-card) differs (NVRTC, the kernels alone on the card, `main` in the page), it
stays this design's proposal for a computer with no wall, Windows first, and is weighed against the pack there is before it is built.

**The same answer in both is a rule, not a report.**

- `check --machine` runs every lesson in the page's runners and with the tools installed, and **a lesson whose answers differ fails**. Where
  the cause is the two Pythons' own versions, such as `sum()` of reals since Python 3.12, the lesson is mended so its answer does not lean
  on it, and Pyodide's version is written down beside the check. No difference is waved through.
- **No limit is raised to make a lesson pass.** The two timed checks, `dsa1-hidden` and `dsa2-two-fingers`, keep their limits. A lesson
  too slow in the page is mended, not loosened. Where [The same answer in both](#the-same-answer-in-both) says their limits are set again
  from what is measured, this holds instead.
- **Python's `check` holds the numbers inside a row to a millionth**, as JavaScript's does. Four ML lessons (`4-nn/softmax.py`,
  `5-lm/attend.py`, `5-lm/bold.py`, `6-rl/policy.py`) are right today only to the last digit, which another maths library may not give.
- **The second reading of a course turned into Python** looks for what differs: JavaScript's numbers are all floats, and Python's whole
  numbers have no end. Every turned course is read again by the council before it ships.

**The translator is held to C's own numbers, and to every lesson.**

- It says how it keeps them: whole numbers of 32 bits that wrap, division that drops the remainder, `float` rounded to 32 bits after every
  step, and `printf`'s own way of writing a number. Six of the 16 CUDA lessons use `float`, and 15 have lines they must print.
- Its gate is all 17 lessons in C and CUDA through `check --machine`, every printed line the same as the compiler's, not four.
- **Clang for the page is measured early**, beside the translator's trial, so that the choice between them rests on a number. The other
  version's estimate is 8 to 20 MB compressed (not measured). Where the translator fails its gate, Clang is the way back, carried.
- An error the translator gives for C++ beyond what it knows says so plainly: "This part of C++ is not run in the page yet", never a
  sentence a learner could take for their own mistake. A name that is a slip is said to be one ("“cuont” is not known here. Is it
  “count”?"), and nothing is asked about it. A name that may be C++'s own goes on to a compiler (`runners/c/names.ts`).

**A run in the page.** It follows the shape of the worker there is, `src/engine/worker.ts`. `input()` is not offered at first: no lesson
uses it, and a program that calls it is told so. Stop keeps what was printed before it.

**A lesson turned into Python** has a new id, as below. The learner's mark of having finished the old one is carried to the new one, and
the old one, if they changed it, is kept and marked as theirs. *This is built.* The new id is the old one with `-py` after it, and the
packer says the rest (`was`, in the head of `scripts/courses.mjs`). The mark is carried once, as the update is taken, and none of the right
answers of its steps with it: they were of other code. The index has those steps done all the same, and says how: "Done in the JavaScript
lesson". On the page each is still there to be done.

An old one that was only begun stands right after the new one. One that was done goes out of the way: the index draws it in one folded
line, **Kept from before**, at the end of its part or of its folder of lessons (`src/before.ts`). Nothing in the tree is moved for that,
and one the person had put somewhere themselves stays there. Where an old lesson and its new one both have a line, each says its language.
Next, Back and the count pass over the old ones, and Tidy names and the numbers of new lessons leave them out. An old one says at its head
that its check went with it, and which lesson took its place, with a press that opens that one, also where that stands in another part. The
agent is told the same, with that lesson's id.

All of this holds in a part of the person's own too ([0039](decisions/0039-a-lesson-is-turned-where-the-person-put-it.md)): the new one
comes where they put the old one, and not where it ships as well. Whether they changed the old one is told by digests of every text it ever
shipped with, since the texts there are of the day it was moved. They are in `courses/turned/earlier.json`, made from the repository's
history by `node scripts/courses.mjs earlier courses`. By the same digests a lesson that is not turned is brought up to what ships now
where they put it, as long as nothing in it is theirs. One moved since then is recorded as it was taken, and needs no digests
([0040](decisions/0040-a-lesson-is-brought-up-where-the-person-put-it.md)).

Where the lesson open last was a done one, the app opens the one that took its place, once, as the update is taken. One that was only
begun stays open, and so does an old one the person opens again themselves. Tidy names offers itself only for a name the person or their
agent gave: a shipped lesson that they moved does not set it off.

**A pack asks the person, always.** Where the agent asks for one, the person is still asked, by the same press, as 0029 has it. The agent
has no act for it.

**What is measured, and by which card**, since nothing was measured in this round:

1. Pyodide's core, carried: on disk, compressed, the time to load it, and that the lessons that use `hashlib` run with the core alone.
   **Done**, by moonforge-155: the numbers are under [Python](#python), and the four lessons with `hashlib` are right with the core alone.
2. Clang and lld for the page: on disk and compressed, beside the translator's trial.
3. The LLVM pack, as part of Clang's build and apart.
4. The page's folder, and the whole download, for Linux and for Windows.
5. Every lesson in the page against the machine: answers, and times beside the ten seconds. **Done for Python**, in Chromium 149 alone.

## What was found that changes the card's plan

Read these first: they are where this design leaves the card's table, or where the table hid a difficulty.

1. **The CUDA stand-in cannot go into the page as it is.** `courses/stands/cu.head` is C++, built by `g++`. It uses threads,
   `ucontext`, `mprotect` and signals, and a page has none of the last three. It is also not C, so a C compiler does not help it. "The
   existing stand-in" would leave 16 lessons needing a compiler installed, which is this card's Fail.
2. **TinyCC would not run C in a page by itself.** It writes machine code for real processors and has no output for WebAssembly (from
   memory). Its program would need a simulated processor under it. And C is one lesson, `dsa10-memory`, which times the cache: under a
   simulated processor there is nothing to time.
3. **NVRTC builds kernels, not programs** (from memory). All 16 lessons are whole programs, with a `main`, `std::vector` and `<<<…>>>`.
   NVRTC takes none of those, so on its own it runs none of them. Something has to run the other half.
4. **LLVM's tools would make the lessons worse if they took the interpreter's place.** The interpreter prints each step, which is what
   the lesson plays. LLVM's tools print none, and do not know the line `; run f(1, 2)`.
5. **Mythwright holds no wall on Windows.** `mw help wall` says so of Windows and macOS. There, a program could only be run on the machine
   in the open. The page is the only safe place for one on Windows.
6. **The page can reach the app's own server.** "The browser is the sandbox" holds for the computer, and not for what the person made: a
   program run in the page itself could ask the server for it, signed in as them. It needs a frame of its own.
7. **Python is not what makes the download large.** The Mythwright it carries is 223 MB, *measured* on Linux on 2026-12-22
   ([0023](decisions/0023-it-carries-a-mythwright-of-its-own.md)). Python is 13.4 MB, *measured*.
8. **There are nine courses in JavaScript, not ten**: `courses/21-talk` to `courses/29-inject`, 112 lessons.
9. **The README was ahead of the code**, until 2026-12-23. It said the page alone runs the 112 JavaScript lessons. `src/main.tsx` gives the
   page `wgsl` alone, and the page alone has no courses at all, since it reads them from `courses/index.json`. The README says so now.

## Where a program runs

A program of a lesson, of the person's own or of an agent runs in a **worker inside a frame that has no origin**.

- The frame is one file, `runner.html`, in an `<iframe sandbox="allow-scripts">`. The server sends it with [a policy of its
  own](#the-frames-policy). Without a server, the iframe's `sandbox="allow-scripts"` supplies the sandbox. The rest of the policy stands in the
  file, before its first script, without `sandbox` and `frame-ancestors`, which count only where a server sends them. That was not tried.
- So a program cannot reach the network, the app's server, the sign-in, what the browser keeps, or the page around it. Programs were
  written that try each of these, and none got out, in Chromium 149.
- The page fetches the runner's files and hands them to the frame as bytes. The frame fetches nothing.
- Nobody is asked before a run, as for WGSL today, since there is nothing to protect them from. The question of 0010 stays for what runs
  on the machine.

### The frame's policy

This is the whole `content-security-policy` that Python started under, in Chromium 149. It is sent as one line:

```
sandbox allow-scripts; default-src 'none'; script-src 'sha256-…' blob: 'wasm-unsafe-eval'; worker-src blob:;
connect-src 'none'; frame-ancestors 'self'
```

| Part | Why it is there |
|---|---|
| `sandbox allow-scripts` | The frame runs scripts and has no origin, so nothing of the app's is its own |
| `default-src 'none'` | Refuses whatever else would be loaded and has no rule of its own here |
| `'sha256-…'` | Allows the frame's one script in the file, by the hash of its text. The build works it out |
| `blob:` in `script-src` | The worker loads Pyodide's two scripts from blobs. Without it, the worker starts and cannot load them |
| `'wasm-unsafe-eval'` | Lets WebAssembly be compiled. Without it, that is refused. `'unsafe-eval'` is not needed |
| `worker-src blob:` | The worker is made from a blob. With `'none'` there is no worker. With this part left out `script-src` counts for workers, so it is there to be plain |
| `connect-src 'none'` | Every connection is refused, the app's own server too |
| `frame-ancestors 'self'` | Only pages of the app's own origin may hold the frame |

- **It is not `MADE_POLICY`** (`server/src/served.rs`), which the server sends with a simulation an agent wrote. That one refuses
  WebAssembly, and it allows no worker.
- **`data:` is not added to `script-src`.** With it, Pyodide refused to start: "Classic web workers are not supported".
- **JavaScript made from words is refused**, as by `eval` or `new Function`. So a program in JavaScript, and what the translator writes, has to
  reach a worker as a blob too. That was not tried.

### How Python starts in it

`runners/python/python.mjs` does what is inside the worker. The trial did the same steps in Chromium 149, with code that was thrown away. On
2026-12-27 the app itself was played in Chromium 149, without a window, on Linux under WSL 2: programs that print, compute, break, go round
without end and take memory without end, in Python and in JavaScript. It was not tried in another browser, nor in the desktop window.

The page knows of Python by the build's list, `runners.json`, and by nothing else (`src/runner/carried.ts`): the list says the folder, the files and
`starts`, the module that begins it, which is `python.mjs`. A build without Python's files has an empty list, and Python runs on the
computer as before. The first file in Python that is looked at begins it, so whoever opens none waits for nothing and holds nothing.

1. **The page** fetches the four files that `runners/python/runner.toml` names, once, and `python.mjs` with them, and posts their bytes to the
   frame. It takes the bytes, so it does not matter what kind the server says they are. The worker's own text is in the frame's file. The page
   listens before it opens the frame. The frame listens, and then tells the page that it is ready.
   Only then does the page send the files. The frame has no origin to name, so the page posts to `'*'`. The page checks that `event.source` is
   `frame.contentWindow`. The frame checks that `event.source` is `parent`, and the app's origin too where it is known. Both check the shape of
   each message.
2. **The frame makes a classic worker from a blob:** `new Worker(URL.createObjectURL(new Blob([text], { type: 'text/javascript' })))`. It is
   not of the newer kind: every `type: 'module'` worker made from a blob was refused in a frame with no origin, with a policy and without, in
   Chromium 149.
3. **The worker** (`src/runner/starting.js`) has no `import` at its head, being classic, but it may `import()` a blob's address. It is given
   the text of `python.mjs` beside the four files. It makes a blob of that text, imports it, calls `serving` once, and hands what that gives back the first message,
   `{ files }`, as well as the later one, `{ text }`.
4. **`start` in `python.mjs`** then does this, with Pyodide's files unchanged:
   - It replaces `importScripts` with a function that throws. Pyodide refuses a classic worker, and knows one by trying `importScripts` on a
     `data:` address. The policy refuses that address, so Pyodide would start without this too, but by luck.
   - It imports `pyodide.mjs` and `pyodide.asm.mjs`, each from a blob, and gives the second to `loadPyodide` as `createPyodideModule`.
   - It replaces `fetch`, while Python starts, with a function that answers from the bytes handed in: `pyodide.asm.wasm` as
     `application/wasm`, and `python_stdlib.zip` as `application/zip`. Pyodide asks for no other file.
   - It gives `lockFileContents` a line that lists no packages, in place of Pyodide's lock file. The line must hold this build's
     `abi_version` (`BUILT`), or Python does not start.
   - It tells Python that it has 48 KB of stack (`STACK`). [The same answer in both](#the-same-answer-in-both) says why.
5. **What is said between them:** the worker is sent `{ files }`, the bytes by their names, and answers `{ ready }`, or `{ none }` with why Python did
   not start. Then it is sent `{ text }`, one program made ready by `prepared` (`src/program.ts`). It says `{ output }` and `{ errors }` as they
   come, and `{ over }` at the end, and is thrown away. The head of `python.mjs` has the whole of it.

The order in which the page, the frame and the worker first speak, what each checks of a message, and how the worker takes in `python.mjs` are this
design's and not the trial's. They were not tried in a browser.

**What a worker says is taken as words.** The worker takes `postMessage` and `close` out of a program's reach before it runs one, since one that
spoke past what it prints, without end, would swamp the frame. Should a program find a way all the same, it can say anything, such as that it is
over. The frame and the page draw it as text, and never let it name another run.

### Each run, and how it ends

**Each run is a new worker.** What an earlier run left behind can never make a wrong answer right. Starting Python takes a moment, so one
worker is kept ready ahead, and the next is begun as soon as it is taken.

**A program that never ends** is stopped after ten seconds, as Mythwright does. The page holds the clock, counted from when the program
starts and not from when Python does, and has the frame end the worker. Nothing is asked of the program, so a loop with nothing in it
is stopped too. A frame that does not answer is taken away whole. There is also a **Stop** button, which there is not today, and an act for
it. What was printed before the stop is kept and shown.

In Chromium 149 the frame had ended a worker 0.2 to 4.5 ms after it was told to, where the program did not print without end. With one kept
ready, the next program was over 2 to 6 ms after the stop. A stopped program goes on using a whole processor for some two seconds more, since the
browser ends a busy worker only then. The page does not wait for it.

**A program that prints without end** swamps the frame where each print is a message of its own: in Chromium 149 it took 10 to 17 seconds to
stop one. So the worker gathers what is printed (`gathering` in `python.mjs`): the first 1,000 pieces of the two together go as they come. After
that, output and errors are gathered apart, and both are sent as soon as one of them holds 32,768 UTF-16 code units. Of each, 1,048,576 are kept
at most, and the worker says `{ cut: true }` once, when either goes past that (`cut` in `src/program.ts`). With the trial's own gathering, a
worker was ended in under 1 ms, 5 times of 5, in the same browser. The price: of a program that printed more than 1,000 times and is then stopped,
what was gathered and not yet sent is lost, up to 32,767 code units of each.

**A program in Python that takes memory without end** got 4 GB in Chromium 149 before Python said `MemoryError`. That is too much for many
computers. So `python.mjs` refuses to let Python's memory grow past 512 MB (`MEMORY`), in the page and in the check alike. No lesson's was over 90
MB. Python then says its own `MemoryError`, and after it stands "It asked for more than the 512 MB of memory a program may have here." A program that
catches the error goes on. 512 MB and 1 GB were tried in the trial. What is built now was run with Pyodide's files, in Node and in
Chromium 149: the error comes with its line, and the next program runs at once.

**A program in JavaScript that does** can be given no most. In Chromium its frame's process ends at about 2.7 GB, and nobody is told. So while a
program runs the page asks the frame twice a second whether it is there, which it answers also while a loop goes round in its worker. Where
nothing is heard from it for three seconds, the page says "The browser ended it, most likely for the memory it took." It opens another frame, with a
worker for the next run. It says "most likely", since it cannot know. Where the ten seconds are over first and the frame does not answer then,
both reasons are said. Before each run the frame is asked once as well, so that a program is never handed to one that is gone. These three
seconds and half seconds were chosen, and then held against programs that are only busy: 25 that worked for about nine seconds, in Chromium 149,
some with a load of 80 to 112 on 32 processors and some in a window that was hidden. The longest silence was 0.6 seconds in front and 1.3
hidden, and none was told that the browser ended it. Two that did take the memory were told, after 6.5 and 7.0 seconds. Where the browser
keeps the page and the frame in one process, the page ends too, as it does in Chromium's headless shell.

## The runners

A runner is a folder in `runners/`, with a `runner.toml` that says its name, its version, the endings it takes, its files with their
SHA-256, its licence and where its source is. The licences' own texts are in its `licences/`. The build makes one list of the runners.
Moonforge's own code reads that list and names none of them, as [0001](decisions/0001-labs-and-runners.md) asks.

### Python

**Pyodide** 314.0.8, which is CPython 3.14.2 built for WebAssembly, with its standard library. The four files of its core are carried, and none
of its packages.

- The lessons and their tests import only the standard library: `ast`, `bisect`, `cmath`, `codecs`, `collections`, `fractions`, `functools`,
  `hashlib`, `heapq`, `itertools`, `math`, `random`, `re`, `statistics`, `sys`, `time`, `tracemalloc` and `types`. The interpreter of LLVM's
  language (`courses/stands/ll.head`) imports `json`, `re`, `struct` and `sys`.
- **How it comes into the build:** as Mythwright does. Whoever builds Moonforge fetches the release once, by their own word, and names its
  folder. The build checks each file against the hashes written down and copies it, with the licences' texts beside it. No binary goes into the
  repository.
- **What it costs:** 13.4 MB on disk ([Sizes](#sizes)), a wait where no worker is ready, memory, and programs slower than on the machine. The
  tables below say how much.
- **What was looked for first:** neither moonglass nor Mythwright has a Python for the page, by their descriptions in 0002 and `mw help`.
  Their own folders could not be read from here.

**What was measured, by browser.** The trial's computer was fast and busy (an AMD Ryzen 9 7950X, at a load of 16 to 69 on 32 processors). A slower one
was not measured. A range is the least and the most of the runs.

| Browser | From making a worker to the first print | The same, with a worker kept ready | One idle worker | The clock's step | Right answers, of 988 |
|---|---|---|---|---|---|
| Chromium 149 | Compiled anew by each worker, as `python.mjs` does: 1.3 to 2.5 s, 1.7 in the middle. With the compiled WebAssembly kept: 1.1 to 2.8 s, 1.7 in the middle | 1.5 to 8.7 ms, 2.3 in the middle | 32 to 62 MB, 41 in the middle | 0.1 ms | 987 with Python's own stack of 10 MB. At 48 KB the one that failed is right too: 82 were run at it, and the other 906 were right at less |
| The Windows window (WebView2) | not measured yet | | | | |
| A second browser, not chosen yet | not measured yet | | | | |

More of Chromium 149:

| What | How much |
|---|---|
| A browser just begun, from nothing held to the first print, files read from this computer | 2.0 to 3.2 s |
| The page and the frame, holding the files, with no worker | 76 MB |
| Python's own memory after a program | 30 MB for 2,972 of 2,994 programs, 90 MB at most |
| A program against the computer's own `python3` | 0.6 to 4.1 times as long, 2.3 in the middle, for the 51 that take over 0.3 s there |
| The slowest answers | `ml4-grow` 6.1 to 7.5 s, before it was mended (moonforge-163). Then `evals3-verdict-py`, 2.2 to 2.5 s |

- Nearly all of the start is Python's own. Keeping the compiled WebAssembly for the next worker gains little or nothing.
- What differs from the Python on a machine is under [The same answer in both](#the-same-answer-in-both).

### C, and CUDA with no card

**A small translator, written here**, from the part of C and C++ the lessons use into JavaScript. It is in TypeScript, in `runners/c`.

- **Memory is one block of bytes**, read as numbers of each size. Going down a column still misses the cache, so `dsa10-memory` still has
  something to show.
- **A thread of a block is a function that can pause.** At `__syncthreads()` it does, and the next one goes on. That is what `ucontext`
  does in the stand-in today, and JavaScript has it as generators.
- **A race has to be seen.** `cu2-race` is about counts that go missing. A kernel that is not atomic pauses now and then between reading
  and writing the card's memory, so another thread comes between, as on a card.
- **The card's memory is shut to `main`**, as today: an address of it that `main` reads stops the program with the sentence there is now.
- **What it takes:** functions, structs, `const`, macros, pointers, references, `auto`, `printf`, `std::vector`, `std::swap`, simple
  lambdas, `for` over a list, and the CUDA calls that `cu.head` has. What it does not know, it says, with the line, and never guesses.

What was weighed:

| | For | Against |
|---|---|---|
| **The translator (chosen)** | Meant for all 17 lessons, with nothing from outside, and gives the real card its other half | We write and keep it. It knows the lessons' C++, and not all of C++ |
| TinyCC in the page | Real C | One lesson. No WebAssembly output and no C++ (from memory). Its licence was not read |
| Clang in the page | All of C and C++ | The card puts it at some 100 MB. The stand-in has to be written again anyway, with no signals and no `mprotect` |
| CUDA in Python or WGSL | Nothing to write | It is no longer CUDA that is learnt |

**It is tried before it is relied on.** The first card after the council writes just enough for four lessons: `cu2-race`, `cu2-shared`,
`cu2-heat` and `dsa10-memory`. If one of them cannot be done honestly, or if it grows past some 3,000 lines, the answer is Clang as a pack,
and the council is asked again, since CUDA would then need a press.

### LLVM's language

The interpreter there is, `courses/stands/ll.head`, is a Python program. It runs on the Python carried, with nothing changed. **It is built:**

- **It is the one Python there is.** `hereFor` in `src/programs.ts` hands the program, made into one in Python by `stoodIn`, to what runs
  Python in the page. The worker kept ready, Stop and the ten seconds are Python's.
- **It goes first, also where LLVM's own tools are on the computer.** They print none of the steps the lesson plays. The line over the output
  says that it stands in for them. `page` in `courses/stands/ll.json` turns this on, and has those words.
- **A mistake is said with the line of the learner's program.** What the interpreter was not ready for would show as an error of its own, with
  lines nobody wrote. In the page `courses/stands/ll.page.foot` says it of the line the interpreter was at.
- **In a build without Python's files** it runs on the computer as before.
- **It was played on 2026-12-27** in Chromium 149, without a window, on Linux under WSL 2. All 14 programs of the seven lessons, as they begin
  and with their answers, printed what the same interpreter prints on the computer, and nobody was asked. The slowest took 0.09 s.

### JavaScript

The browser's own, in the same frame. No lesson that ships is in it once the nine courses are turned. It stays for a person's own files, and
for a lesson of the nine that they had changed.

### C++, Rust and Go, in a person's own files

No lesson is in these. They go on as today: run by the Mythwright carried, behind its wall, with the person asked once, where the tool is on
the machine. Where Mythwright holds no wall, as on Windows, they are not run, and the page says why.

## How a lesson says what ran it

What came of a run (`Came` in `src/program.ts`) gets one more field, `by`: the runner's name and version, and where it ran (`page`, `card` or
`machine`). The line over the output always says it, in words:

- `Ran in 40 ms, in the page, by Python 3.x.`
- `Ran in 120 ms, in the page, which stands in for a graphics card.`
- `Ran in 35 ms, on your graphics card (its name).`
- `Ran in 900 ms, on this computer, behind a wall, by Go.`

Before a run, the language beside **Run** says where it will run. Where a pack gives a second way, there are two choices there, and the
last one taken is kept. A run kept from before this has no `by`, and is shown as it was.

## The packs

A pack is something a person adds to Moonforge with one press. Nothing in the core needs one.

### What the press shows first

The names of what comes, the address it comes from, its size to the byte, where it will be kept, its licence with a link, and two buttons:
**Add** and **Not now**. For example, with the numbers left open:

> **LLVM's own tools**, version V. Fetched from ADDRESS: N MB, and M MB on your disk, in Moonforge's folder. Licence: NAME (read it).
> It adds a second way to run this course's lessons. Remove it at any time in Settings.

The press is the word that `AGENTS.md` asks for. It counts for that pack at that version, and for nothing else.

### Fetched, kept and removed

- **Fetched** by the app's server. The page may connect to the server alone, and that stays. The server has no HTTPS of its own, and
  adding it is dozens of packages, so it runs the system's `curl`: Windows 10 and later have one (from memory), and most Linux do.
  Mythwright was looked at first. Its `http.request` answers with text, cut to what it keeps, so it does not bring a file of many megabytes,
  and the app would have to hold `http:send` there. Were Mythwright to gain a way to fetch a file, this uses it.
- **Where there is no `curl`, or no network**, the page shows the address. The person fetches the file in their browser and gives it to
  Moonforge. So nothing has to be installed for a pack either.
- **Checked** against the size and SHA-256 written in the pack's own file, before it is unpacked. One that differs is deleted, and said.
- **Kept** in `packs/<name>/<version>/` of Moonforge's data folder. It is put there whole by one rename, so a fetch that broke off
  leaves nothing half done. Stop ends a fetch.
- **Newer:** a new Moonforge may name a newer pack. The old one goes on, and the newer is offered with the same press. Nothing is fetched by
  itself, and nothing looks for a newer one on the network.
- **Removed** in Settings, which lists each pack with its size. The folder is deleted, and the lessons run as they did before it.
- **The agent** may say that a pack would help. It cannot add or remove one: `src/level.ts` gets the line "Only the person's own press may
  fetch something onto their computer."
- What goes wrong has a number in [errors.md](errors.md): 1009 not fetched, 1010 not what was expected, 1011 no room on the disk.

### LLVM's own tools

- **What it is:** two of LLVM's programs built for WebAssembly: `opt`, which checks and improves a program, and `lli` with its interpreter
  alone, which runs it. No target for a real processor is needed, and that is what should keep it well under Clang. Whether `lli` builds
  so for WebAssembly is to be tried.
- **Where it runs:** in the same frame, as any program does.
- **What it adds:** *Run with LLVM's own tools*, beside the steps of the interpreter; and what `opt` makes of the learner's program, which is
  what the course's second part is about.
- **Where it comes from:** Moonforge's own releases. We build it from LLVM's source by a script in the repository, so anybody can make it
  again.
- It has a decision of its own, once it is built and weighed.

### CUDA on the person's own card

A page cannot run NVIDIA's programs or reach the card as CUDA does. So the lesson is cut where CUDA itself cuts it:

1. The translator runs `main` in the page, as it does with no card.
2. It takes out the kernels, with the constants and structs they use, as the learner wrote them and with their line numbers.
3. `cudaMalloc`, `cudaMemcpy` and `<<<…>>>` become messages: from the frame to the page, and from the page to the app's server. `main`
   waits for each answer, which it can, since it can pause. Launches are sent together until something is read back.
4. The server hands them to **`moonforge-cuda`**, a small program of our own that it starts as a child. That builds the kernels with NVRTC
   and runs them through the card's driver.

What follows from it:

- **Only NVRTC is fetched.** The driver, which the person has already, does what the CUDA runtime would have done (from memory). So the
  runtime in the card's table is not needed.
- **Only kernels reach the machine.** A kernel can use the card's memory and nothing of the computer: no file and no network. That is why
  this may run on Windows, where there is no wall. `main`, which could do anything, never leaves the page.
- **It still asks first**, once, since it runs on the real machine: "This lesson's kernels will run on your graphics card, NAME. They see
  the card's memory, and none of your files. A mistake can make the screen flicker or stop for a moment."
- **It is a program of its own**, so that one that hangs or breaks is ended after ten seconds and the server goes on.
- **A card is looked for** only when a CUDA lesson is open, by `moonforge-cuda`, which asks the driver. With none, the pack is not offered.
- **The names:** Moonforge's own code still names no maker. The pack's words, its address and `moonforge-cuda` are in a package,
  `moonforge-cuda`, which the download carries. It holds no file of NVIDIA's.
- **The licence that counts is not the line the card names.** Attachment A is about passing NVIDIA's files on. Moonforge would not pass them
  on: the learner fetches them from NVIDIA. What counts then is what the EULA lets that learner do, and whether an app may fetch for them.
  Both are to be read before this pack is begun.
- New numbers in `errors.md`: 4001 no card found, 4002 its driver is too old, 4003 the card did not answer and the run was ended.

## What a person downloads and opens

| | What it is | What runs |
|---|---|---|
| **The app** | One download for each system. Open it, and Moonforge is there | Every lesson, the packs, the agent, and what they make kept on their disk |
| **The page alone** | The one file there is today, about 1.2 MB, opened from the disk | What it runs today. It carries no courses and no Python, and says where the app is |
| **The page as a folder** | The same page with its courses and runners beside it, for any web server | Every lesson, with no packs and no agent. What is made is kept by the browser |

- **Python does not go into the one file.** A page opened from the disk may not read the files beside it, so Python would have to be
  written into the page as text, a third larger, and read at every opening, by people who may only want a shader.
- **A lab opens from a link** in the folder: `…/#lab=dsa1-steps`. No link opens a lab today, though [plan.md](plan.md) says one does. In the
  app the same ending works on the person's own machine.
- **On the web, Python is a download too.** The first Run there says its size on the button, so the press is the word for it.
- Whether a copy is put on the web is the owner's to say. This only makes it possible.

### Windows, with no Linux beside it

- **What is there:** moonglass's window is already built for Windows, and `mw help install` speaks of a Windows package of Mythwright's.
- **The server** is plain Rust. The two places that are only for Unix (`engine.rs`, `served.rs`) are already kept apart by `cfg`.
- **What is missing** is what the shell script `./moonforge` does: start, stop, open, and put the engine in its place. That moves into the
  server's own program, as commands of it, and the script calls them. So there is one way on every system.
- **What a person gets** is a zip with a folder: `Moonforge.exe`, the server, the page, the courses, the runners and the Mythwright for
  Windows. Opening `Moonforge.exe` starts the server and shows the window. An installer can come later.
- **WebView2** draws the window. It is part of Windows 11, and on most Windows 10 (from memory). Where it is missing, Moonforge opens in the
  browser, so it is not something to install.
- **A warning at the first start:** Windows warns of programs that are not signed. A certificate costs money, and is the owner's to decide.
- **Their work from Linux:** at the first start, where Moonforge's folder is found in WSL, it asks "Bring what you made here?" It copies, and
  leaves the first as it was. The server in WSL is stopped before, since both use port 7710.
- **The agent on Windows is not solved.** Mythwright starts no agent that has a wall where none can be held. Every lesson works without
  the agent. Until Mythwright holds a wall on Windows, which belongs there and not here
  ([0002](decisions/0002-the-newest-of-the-three-it-stands-on.md)), the Ask panel says so. It is never started in the open with nothing
  said.

macOS is not part of this card. Nothing here rules it out.

## The same answer in both

**A lesson is right where the learner runs it.** So `node scripts/courses.mjs check` runs each lesson with the runner it ships with, and no
longer with what is on the machine.

- Pyodide runs in Node as well as in a browser, and the translator is plain TypeScript. The check uses the same files and the
  same start of a program as the frame, in a worker of Node's. It needs nothing new, and no `python3` or `g++`.
- **Python is told of a small stack, in the page and in the check alike.** WebAssembly gives Python 10 MB, and Python guards its stack by that. The
  browser's own stack is far smaller and ends first, and then Python breaks with no Python error. In Chromium 149 a chain of 2,000 objects let go was
  enough. So Python is told of 48 KB, by CPython's own call, and says `RecursionError` in time. At 64 KB `dsa3-walkers` still broke
  there, and at 40 KB 35 of 82 answers were wrong. The room is narrow, and it is that browser's: the number is found again in each browser
  Moonforge ships for.
- **Node's usual stack is larger, and would pass what breaks in the page.** So the check gives each worker 1 MB
  (`resourceLimits: { stackSizeMb: 1 }`). With that, `dsa3-walkers` breaks in Node too where Python is not told.
- **What there is of it now:** `node scripts/courses.mjs check --page <folder> courses/*` runs the lessons in Python, and LLVM's with them,
  through `runners/python`, which is written to start Python in the frame too. `<folder>` holds the four files of Pyodide's core, which are
  in no repository. Each program has a worker of its own with a stack of 1 MB, as small as a browser's, and Python is told it has 48 KB
  (`STACK` in `runners/python/python.mjs`). A program that still goes past that is told "This went deeper than the page can go". An answer
  that takes over five seconds is a warning. Without `--page` the check runs what is installed, as before. **Measured on
  2026-12-26, in Node 24.15 and in no browser:** with Pyodide 314.0.8 all 988 answers in Python and LLVM's language are right in one go at
  48 KB, twice of two. It took 7.5 to 9 minutes, and the slowest answer, `evals3-verdict-py`, 4.1 and 4.8 s with others beside it. Lists nested 200,000 deep still
  break Python as they are let go, and that is told in the sentence above. Shown or compared, they are a `RecursionError`.
- `check --machine` runs them as today, with what is installed, and says each lesson whose answer or drawing differs. It is for whoever writes
  a course, and for the move itself.
- Node is not every browser. Before each release, all lessons are run once in the frame, in the Windows window and in one other browser.
- A lesson that takes over five seconds in the check is said, and mended: half the time there is, for slower computers.

**What differs in the page**, as Chromium 149 had it beside the computer's own Python 3.14.4:

- **The clock goes in steps of 0.1 ms.** What takes less may come out as 0, so a lesson that divides by a time breaks. `dsa1-hidden` step 3 did, as it
  begins, and was mended (moonforge-163).
- **An address has 32 bits**, so a list takes half the memory it does on the computer. `dsa1-room` shows that number, and its words are to be read
  again with it.
- **The last digits of a number** may be others. They were in 12 lessons, mostly in the last digit or two, and in `nn2-gears` from the ninth. All were judged
  the same.
- **Depth.** At 48 KB, `lru_cache` 400 deep, a `__repr__` 400 deep and 150 brackets in each other are refused, each with a proper Python error. The
  computer's Python takes the first.
- **There are no threads, no processes and no files of the computer.** No lesson needs one, nor `input()`, nor a package.

**Lessons to look at first.** Run on this machine on 2026-12-23, all 404 were right as the check has it (26 are the page's own, and not run by
it). The slowest in Python was `ml4-grow`, 2.2 s with others running beside it. It took 6.1 to 7.5 s in Chromium 149, and was mended since
(moonforge-163). It has not been timed in a browser again. `dsa1-hidden`, `dsa2-two-fingers`, `dsa2-window` and `dsa2-prefix` have a time to keep to, and
their answers were right 5 times of 5 there with their limits as they are. And `dsa10-memory` shows times without checking them, so somebody
has to look whether the two ways still differ.

## One language on each path

"Using a model" and "Inside a model" are then Python from end to end. The nine courses are 112 lessons.

- **Who:** one writer for each course, a card each, after the Python runner is in. The first is Tokenizers, whose lessons on bytes are the ones
  where the two languages differ most.
- **How:** the lesson's words, start, tests and answer are written again as somebody would write them in Python, and not line for line. What
  the lesson teaches, and its numbers, stay.
- **Checked:** by `check`, as it begins and with its answer; and each picture beside the JavaScript one.
- **Read again: yes.** The code is new, and the words speak of it. One reader of the council for each course reads the lessons beside the old
  ones, for what changed. The whole council reads Tokenizers, as the first. A lesson counts as done only once somebody who is learning
  has read it, as before.
- **Until then they run**, in JavaScript, in the page. So nothing waits for this.
- **Assembly, GPUs, CUDA and LLVM keep their own languages:** they are what is taught.

**Each turned lesson gets a new id**, such as `tokens1-bytes-py` (`id=` in its first line). This matters. An update is merged a field at a time
([0015](decisions/0015-what-ships-and-what-a-person-changed-are-two-layers.md), `src/updates.ts`). Under the old id, whoever had changed the
code would keep their JavaScript and be given the new file name, ending in `.py`. It would then never run. With a new id, a lesson they never
changed goes, the Python one comes marked *new*, and one they changed stays, says that it is no longer shipped, and still runs.

## What a person who has it keeps

- **Everything they made:** lessons, files, workspaces and what was said to the agent. None of it is moved or written anew.
- **Their Python** runs in the page from then on, with nothing to do. It has the standard library and no other package, which is what
  [0010](decisions/0010-programs-are-run-by-mythwright-or-by-the-page.md) promised before. A file of theirs that found one on their machine
  all the same no longer does, and the page says which is missing.
- **What came of their last runs** is kept beside each file (`moonforge.ran.…`) and is shown as it was, until they run it again.
- **Their yes to running programs** is asked for once more, once for each language (`moonforge.programs.…`): the one they gave before was a
  part's and named no language. It is now for the machine alone.
- **CUDA with `nvcc` installed:** a program of theirs that the translator does not know can still be run by it, through Mythwright, as *On this
  computer*. No lesson needs that.
- **Python, Node, `gcc` and bubblewrap** are no longer needed for any lesson. Moonforge touches none of them.

## Sizes

**Two are measured, and the others are estimates.** The build prints each, and the numbers go on the card of the piece that adds it.

| What | Size | Where that is from | How it is measured |
|---|---|---|---|
| Python, on disk | 13.4 MB, *measured*: 13,411,459 bytes in four files | [the trial](trials/python.md#how-large-it-is) | the bytes of `dist/runners/python`, once there is a build with it |
| Python, compressed | 5.4 MB by xz, 5.5 by brotli, 6.4 by gzip, *measured* file by file | the same | the same, in the finished download |
| The translator | under 0.2 MB | a guess, from the whole page being 1.2 MB (moonforge-19) | the bytes of its built file |
| `runner.html` and its worker | under 0.1 MB | a guess, the same way | the same |
| `moonforge-cuda` | under 2 MB | a guess: one small Rust program | the built file, stripped, on each system |
| The Mythwright carried | 223 MB, *measured*, Linux, before it is packed | [0023](decisions/0023-it-carries-a-mythwright-of-its-own.md) | the same on Windows, and packed |
| The LLVM pack | not known; under Clang's 100 MB | the card | the files built, as they are and packed |
| NVRTC | not known; under the card's 50 to 100 MB, which counts the runtime too | the card | the size NVIDIA's own list gives, and the bytes that came |

The size of a file is the same in every browser. What is a browser's, the first run of Python, a run with a worker ready, the memory of one
worker and the slowest lesson, is under [Python](#python). It was measured on one fast computer, and is still to be on a slow one.

**Limits, so that a surprise is seen:** Python over 15 MB in the download, or the LLVM pack over 40 MB, goes back to the council before it is
joined. Both numbers are this design's choice. Python is under its own.

## Licences

### Python's, which were read

The archive of Pyodide holds no licence's text, neither its own nor Python's. The fifteen texts were fetched from their official sources, read on
2026-12-26, and stand whole in `runners/python/licences/`. [The list there](../runners/python/licences/README.md) says whose each is.

**Nothing of Pyodide is given out until these texts stand beside its files in the download.** The build that carries it copies them, and no
build does yet.

| What | Licence | What its text says |
|---|---|---|
| Pyodide, and hiwire in it | MPL-2.0 | 3.2 (a), of who gives it out in a form that runs: "such Covered Software must also be made available in Source Code Form, as described in Section 3.1, and You must inform recipients of the Executable Form how they can obtain a copy of such Source Code Form by reasonable means in a timely manner" |
| CPython and its library | PSF License Version 2 | It may be given out, "provided, however, that PSF's License Agreement and PSF's notice of copyright, i.e., "Copyright (c) 2001 Python Software Foundation; All Rights Reserved" are retained in Python alone or in any derivative version" |
| What CPython took in from others: expat, libmpdec, mimalloc and more | each its own | Several of them, libmpdec's among them, say: "Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution." The page calls itself "an incomplete, but growing list" |
| Zstandard | BSD, three clauses | The same sentence on "Redistributions in binary form" |
| libffi, musl, and Emscripten, which may be had under MIT | MIT | "The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software." |
| zlib, bzip2 | their own | "an acknowledgment in the product documentation would be appreciated but is not required" |
| liblzma, of XZ Utils | none | "liblzma is in the public domain." |
| SQLite | none | "Anyone is free to copy, modify, publish, use, compile, sell, or distribute the original SQLite code, either in source code form or as a compiled binary, for any purpose, commercial or non-commercial, and by any means." |
| libc++, libc++abi and compiler-rt | Apache-2.0 with LLVM Exceptions | What is built into a program by compiling it may be given out "without complying with the conditions of Sections 4(a), 4(b) and 4(d) of the License" |

What Moonforge does for it:

- **The texts go with the files**, all fifteen, also those that ask for nothing. One rule is easier to keep than nine.
- **It says where the source is.** The part "Python in the page" of [THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md) does.
- **It changes nothing in Pyodide's files**, so there is no change of ours to publish or to sum up.
- **Its own files stay MIT or Apache-2.0.** MPL-2.0 says so in 3.3: "You may create and distribute a Larger Work under terms of Your choice,
  provided that You also comply with the requirements of this License for the Covered Software."

This is a reading by somebody who is no lawyer. The owner confirms it.

### The others, which were not read

Each is read from its source, at the version taken, and quoted in the card that adds it, before that card is joined.

| What | Carried or fetched | To be read at |
|---|---|---|
| LLVM's tools | fetched, built and given out by us | not read. `llvm/LICENSE.TXT` of the version built |
| NVRTC | fetched by the learner from NVIDIA | not read for this. The EULA of the version fetched: what its user may do, and Attachment A. [0029](decisions/0029-packs-are-fetched-from-their-maker-at-a-press.md) quotes what it read for the CUDA pack |
| TinyCC | **not used** | not read, and it need not be |

`THIRD-PARTY-NOTICES.md` also gets a part *Packs*, which says that these are not in the download.

## The rules it meets

| The rule in `AGENTS.md` | How it stands |
|---|---|
| As few outside packages as possible, each a decision | One is added to the download: Pyodide, by 0032. LLVM's tools and NVRTC are not in it, and each has a decision before it is built. No C compiler is added |
| Its code names no company and no tool | Kept. Runners and packs name their own |
| Nothing is downloaded or installed without a word | Kept. The press is the word, after it has said what, from where and how large |
| A lab that runs on the real machine asks first; one in the browser reaches nothing else | Kept, and made true for programs by the frame |
| What a person can do, the agent can do | Stop has an act. Adding and removing a pack have none, and say why |
| It carries its own Mythwright, and programs run in it | **Changed**: see the decision |
| It follows the newest of the three | Kept. Pyodide's version goes into `checked-with.toml` beside Mythwright's, and is moved by hand once `check` passes |

## In which order

Each is a card under moonforge-48, and useful if the next never comes.

1. **Two trials, thrown away after.** Pyodide in the frame, with every connection refused; and the translator on its four lessons. They answer
   what this page could not: does Pyodide start under that policy, how long does it take, how large is it? **Done, on
   2026-12-26.** What came of them: [Python](trials/python.md) and [the translator](trials/translator.md).
2. **The frame**, with JavaScript in it, Stop, and the line that says what ran. **Done.**
3. **Python**, and the check with it. LLVM's lessons come with it. **Python is built**, for a build that has its files, and was
   tried in Chromium 149. **LLVM's lessons are built on it**: in such a build all seven run in the page, and were tried in Chromium 149.
4. **The translator**: C, and CUDA with no card. From here every lesson runs with nothing installed. **CUDA is built**, and was tried in
   Chromium 149 with no compiler on the computer: all 17 lessons with their answers are right. The one lesson in C still needs a compiler,
   since its times would be false in the page.
5. **The nine courses**, a card each.
6. **Windows**, and the download for each system.
7. **Packs**, and LLVM's.
8. **CUDA on a card.**

After 4 and 6 the card's test can be made: a fresh machine with Moonforge downloaded and nothing else runs a lesson of every course, with a
short video of it.

## For the owner

1. **The download is mostly Mythwright**, and after this only the agent needs it. Keep it carried, as 0023 says, or make the agent a third
   pack? *Until told otherwise it is carried.* It is worth asking again once both are weighed, packed.
2. **The agent on Windows** waits for a wall in Mythwright. May Windows go out before that, with the lessons and no agent? *This design says
   yes.*
3. **A certificate** for Windows, so that it does not warn. *Not assumed.*
4. **A copy on the web**, once the folder is there. *Not assumed.*
5. **The licences.** Python's are read, and [Licences](#licences) says what they ask. Is it right that Moonforge meets that by carrying the texts
   and saying where the source is? *This design says yes.* The others wait until they are read.
