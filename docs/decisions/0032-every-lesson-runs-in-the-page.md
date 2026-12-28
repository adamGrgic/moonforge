# 0032: Every lesson runs in the page, and what is large or a maker's own is a pack

## Status

proposed

## Date

2026-12-23

## Context

A person is to download Moonforge and nothing else (the owner, 2026-12-22). Today the page runs assembly, shaders, recipes and WGSL. The other
378 of the 404 course lessons are handed to the Mythwright Moonforge carries, and need Python, Node, a C++ compiler and bubblewrap installed;
on Windows, Linux as well. Mythwright holds no wall on Windows.

[0010](0010-programs-are-run-by-mythwright-or-by-the-page.md) set Python built for the browser aside as a large download. The owner has now
chosen it. The nine newest courses are in JavaScript, and the council asked for one language on each path.

The design is [docs/one-download.md](../one-download.md). The council chose it as the base over another version, 4 to 1, and asked
for what its first section after *In short* says; the owner said yes on 2026-12-23. Since it was written, the CUDA pack was built by
[0029](0029-packs-are-fetched-from-their-maker-at-a-press.md), with the whole program on the card; NVRTC with the kernels alone stays
this decision's proposal for a computer with no wall.

## Decision

- **Every lesson that ships runs in the page, with the download alone.** A program runs in a worker, inside a frame with no origin that can
  connect to nothing. Each run is a new worker. It is ended after ten seconds, or by Stop.
- **Python is Pyodide**, carried in the download: its core, and none of its packages. This is the decision `AGENTS.md` asks for of an outside
  package, and the only one added to the download.
- **C, and CUDA with no card, are run by a small translator written here**, from the C++ the lessons use into JavaScript. No C compiler is
  carried. It keeps C's own numbers (32-bit whole numbers that wrap, `float` rounded after every step, `printf`'s writing), and is held
  to all 17 lessons in C and CUDA, every printed line the same as the compiler's. Clang for the page is measured beside it, and is the
  way back where it fails.
- **LLVM's language goes on being run by its interpreter**, on the Python carried.
- **A pack** is a file of the app's, as [0029](0029-packs-are-fetched-from-their-maker-at-a-press.md) has it, and is fetched by one press, which first says what comes, from where, how large and under which licence. It is checked against a hash,
  kept in Moonforge's folder, and removed in Settings. It adds a second way to run a lesson and never replaces the first. The agent cannot
  add or remove one.
- **Two packs:** LLVM's own tools, built for the page; and NVRTC, fetched from NVIDIA's own copy where a card is found. With that one, `main`
  stays in the page, and only the kernels go to the card, by a program of its own, `moonforge-cuda`, that the app's server starts. It asks
  first. Each pack has a decision of its own before it is built.
- **A runner is a folder in `runners/`** that says its name, version, files, hashes and licence. Moonforge's code reads the list and names
  none.
- **Every run says what ran it and where**: the page, the card or this computer.
- **`courses.mjs check` runs lessons with the runners that ship**, and `check --machine` with what is installed besides: a lesson whose
  answers differ fails, and no limit is raised to make one pass. Python's `check` holds numbers inside a row to a millionth.
- **The nine courses in JavaScript become Python**, each lesson under a new id.
- **Windows gets a build of its own**, with no Linux beside it.
- **C++, Rust and Go**, in a person's own files, go on through Mythwright's wall, and are not run where there is none.

When it is accepted, these are marked, and not rewritten:

| | The mark |
|---|---|
| [0010](0010-programs-are-run-by-mythwright-or-by-the-page.md) | superseded in part by 0032: the page runs every lesson; Mythwright runs only a person's own files in C++, Rust and Go, and CUDA by their own `nvcc` |
| [0011](0011-a-course-is-markdown-and-brings-what-it-needs.md) | superseded in part by 0032: a stand-in may be a runner, as CUDA's is, and stays where the real tool is there. LLVM's stand-in stays |
| [0023](0023-it-carries-a-mythwright-of-its-own.md) | superseded in part by 0032: the Mythwright carried is for the agent and those files, and no lesson needs it |

[0001](0001-labs-and-runners.md) holds as it is: a runner is a package of its own, and now has a place. moonforge-29 is closed already; what it
asked of the frame is taken up here.

In `AGENTS.md`, "Programs and the agent run in the copy the build carries" becomes "The agent, and a person's own programs in a language the page
does not have, run in the copy the build carries".

## Reasons

- Nothing to install is what makes a learning tool one that is used on the first evening.
- The frame is a better wall than there was: the same on every system, and there with nothing installed.
- In the page itself a program could ask the app's server for what the person made. In the frame it cannot.
- The stand-in for CUDA there is needs `g++`, signals and `mprotect`, so it cannot come along. What replaces it is also what a real card needs,
  since NVRTC builds only the kernels.
- With only kernels on the machine, CUDA is safe also where there is no wall.
- LLVM's tools show no steps, and the steps are the lesson.
- A lesson checked with another Python than the learner's may be right in the check and wrong for them.

## Alternatives considered

- **Carrying a Python for each system.** It needs a wall, and Windows has none.
- **TinyCC in the page.** For one lesson, with no WebAssembly output and no C++, as far as is known without the web.
- **Clang in the page.** All of C++, at some 100 MB by the card. It is what is taken if the translator fails.
- **NVRTC with the CUDA runtime, and `main` run on the machine.** It needs a C++ compiler there, and a wall.
- **LLVM's tools in place of the interpreter.** The lessons would lose their steps.
- **Staying with JavaScript for the nine courses** (moonforge-29). Nothing to carry, and two languages on one path.
- **Turned lessons under their old ids.** Whoever had changed one would have JavaScript in a file that ends in `.py`.
- **Python written into the one file.** Everybody who opens it for a shader would read all of it.

## Consequences

- The download grows by Python: 6 to 13 MB by the card's estimate, not measured. The Mythwright carried is 223 MB.
  *Added 2026-12-26:* it was measured since. Python is 13.4 MB on disk, and 5.4 to 6.4 MB compressed ([the trial](../trials/python.md)).
- Python in the page is slower, and its first run waits. By how much is measured first, and lessons near the limit are changed.
- The translator is ours to keep. A new C or CUDA lesson stays within what it knows, or teaches it more.
- The page alone, as one file, runs what it runs today. A folder of the page runs every lesson from any web server, and a link opens a lab.
- On Windows the agent waits until Mythwright holds a wall there. The lessons do not.
- No licence named here was read yet. Each is read from its source and quoted, with its version, before what it covers is joined.
  *Added 2026-12-26:* Python's were read since, Pyodide's and those of what is built into it. They are in `runners/python/licences/`, and
  quoted in [the design](../one-download.md#licences).
- Nothing a person made is changed. A JavaScript lesson they had changed is kept, marked, and still runs.

## Where it lives

Nothing of it is built. It is to live in `runners/`, `runner.html`, `src/programs.ts`, `src/program.ts`, `src/level.ts`, `server/src/`,
`scripts/courses.mjs`, `checked-with.toml` and the package `moonforge-cuda`. `README.md`, `AGENTS.md`, `docs/plan.md`, `docs/errors.md` and
`THIRD-PARTY-NOTICES.md` follow with the piece that makes each true.

*Added 2026-12-26:* the start of Python is built since, in `runners/python`. The check in Node uses it (`scripts/courses.mjs check --page`), and
there is no frame yet.
