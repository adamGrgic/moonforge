# 0031: A lesson may carry its program in several languages, each held to the original's answers

## Status

proposed

## Date

2026-12-23

## Context

A lesson has one program in one language ([0011](0011-a-course-is-markdown-and-brings-what-it-needs.md)). Of the 404 lessons in
`courses/`, 242 are in Python and 112 in JavaScript, the nine newest courses. The path *Inside a model* changes between the two five
times, and the council asked for one language on each path. A learner who knows another language has to read one they do not. The owner
asked on 2026-12-23, looking at the Tokenizers lesson's `join.js`, for the learner to choose: JavaScript, Python, or a language that
compiles to assembly, with that assembly beside it.

[docs/languages.md](../languages.md) is the design, with every number and how it was counted. The council chose it as the base over
another version, 4 to 1, and asked for what its first section after *In short* says; the owner said yes on 2026-12-23.

## Decision

- **A lesson may carry its program in several languages.** The first written is its original; each other is a version, with its own
  start, tests and answer, in the same Markdown file. The words, title, `expect` and `done` are the lesson's, except that a version may
  bring words of its own where the original's speak of its language. Every version's file has the original's name before its ending, so
  the lesson's id never changes.
- **The courses' check holds every version to the original**: the same check sentences in the same order, the same values given and
  wanted (written as plain JSON values for the check alone), the same checks passing as it begins, and the same pictures. A version
  that drifts is wrong. The names the words show are kept in every version.
- **Each version is stamped**: `from:`, the original it was translated from, which fails it once the original changes; and `read:`, the
  day a person who is learning read it, with no name. One not read says so: "Translated by an agent, and not read by a person yet."
- **Numbers are held by one rule in every language**: whole numbers exactly, reals within a millionth of the larger of 1 and the wanted
  value, inside rows and tables too. Python's and JavaScript's `check` are given it first. A table is compared in no order of its keys.
- **The learner chooses once**, the language they read, asked by one line at the first lesson that has versions. Each course remembers
  the language last chosen in it, and one lesson may be looked at in another without changing the course. A lesson with one language
  says so, and why. The agent beside the learner makes no version, since nothing could hold its answer.
- **A version in C, C++ or Rust shows the assembly it becomes**, each instruction tied to its line, built by the runner that runs it
  with the settings it runs with. Assembly from a runner is made in Mythwright, for any page. With the LLVM pack of
  [0032](0032-every-lesson-runs-in-the-page.md), C and C++ are shown as RISC-V first, and can be stepped on the simulated processor.
- **JavaScript runs in the page**, in a frame and worker that reach nothing, so the page alone runs every JavaScript lesson and version.
  The other languages run where they run now, or in the page once moonforge-48 carries them.
- **An agent writes the versions** of a course and language, with the check as its judge. The council reads them beside the originals,
  and a version counts as done once somebody who is learning has read it in its own language.
- It begins with Tokenizers in Python and the first part of Data structures and algorithms in JavaScript and C.

It supersedes in part:

- **[0011](0011-a-course-is-markdown-and-brings-what-it-needs.md)**: a lesson is its words and *one or more* programs, each with what
  looks at its answer and its answer; `scripts/courses.mjs check` holds each version to the original as well as running each twice. A
  course still brings a language, a stand-in and its colours.
- **[0001](0001-labs-and-runners.md)**: what a runner may answer gains the assembly a program becomes, with the line each instruction
  came from; a lab's code may come in several languages, each run by its own runner.
- **[0010](0010-programs-are-run-by-mythwright-or-by-the-page.md)**: the page alone runs JavaScript too, beside assembly, shaders,
  recipes and WGSL.

## Reasons

- The checks are already the specification of a lesson. Holding a translation to the original's values, and not only to its own tests,
  is what makes a drifting translation fail where somebody sees it.
- Keeping versions in the lesson's own file keeps the words and every program read together, by the agent that writes them and the
  council that reads them.
- One choice for the learner, remembered by course, asks once and never mixes two languages in one course.
- Assembly beside a compiled program is plan step 6 ("what a compiler makes of your code"), and what
  [0003](0003-a-simulated-risc-v-processor-first.md) left for later: "a later lab has to show what is different on the real processor".
- JavaScript in the page needs nothing carried: a browser runs it. The README already says the page alone runs those lessons, and this
  makes it so.
- 1,990 checks and about 21,000 lines are too many for people to write twice. An agent can, and the check judges what it cannot be
  trusted to judge itself.

## Alternatives considered

- **Moving courses to one language**, as moonforge-48 plans for the JavaScript courses. It meets the council for one path, and
  leaves every learner of the other language where they are.
- **Checks written once in a language of their own.** Nothing could drift, but every one of the 1,990 checks would be written again in a
  language the learner reads besides.
- **Versions in files of their own.** Added without touching the original, but read apart from the words, and lost when a lesson moves.
- **Comparing what versions print.** Languages print the same values differently.
- **A language for each lesson, or asked in every course.** A course would read in two languages, or the learner be asked 29 times.
- **A compiler for the browser for every language.** None is light enough to carry; moonforge-48 weighs what is carried.

## Consequences

What it costs, counted from `courses/` (an estimate where it says so):

- **The first courses**: 23 versions (12 lessons of Tokenizers in Python; 6 of the first part of Data structures and algorithms in
  JavaScript and 5 in C), 179 checks written again, about 1,800 lines (an estimate: a version as long as its original). The check goes
  from 1,130 runs to 1,199, and 15 builds of C.
- **Inside a model in one language** (Tokenizers, Probability for ML and Backpropagation from scratch in Python): 42 versions, 340 checks,
  about 4,950 lines, 126 runs more.
- **Every Python and JavaScript lesson in the other**: 354 versions, 1,990 checks, about 21,430 lines, 2,192 runs of the check. C is not
  proposed for every course; where it teaches something, the courses about the machine, it is 74 lessons.
- **In the app**: the picker and its one line, the Assembly panel, JavaScript in the page, a `check` for C, C++ and Rust, and versions in
  the tree and in updates. Four commands, each with an act (`language`, `open`, `file`, `version`) in `src/level.ts`.
- **In Mythwright**: assembly from a runner, which this waits for before the panel shows anything.
- **No outside package** is added. RISC-V depends on moonforge-48's pack, and is weighed there. Zig is not offered: it is not on the
  machine and Mythwright has no runner for it; adding it is a decision of its own.

What has to hold from now on:

- A lesson in one language is read and checked as it is today.
- What a person wrote in the original stays where it is kept (`moonforge.code.<id>`); a version's is kept beside it, and changing
  language loses nothing.
- In a lesson with versions: chance comes from a generator written in the lesson, the same in every version (43 Python lessons import
  `random` and take one first); a check counts steps rather than time (2 lessons read a clock); the shared words name no language (10
  lessons' words do, and their versions bring words of their own or there is none).
- A missing compiler is said, never fetched. Nothing is downloaded but by moonforge-48's press.

What it rules out: a version that is not held to an original, and a version that ships unread by the council.

## Where it lives

To be built: `scripts/courses.mjs` (versions and holding them), `src/program.ts` (`CHECKS` for C, C++ and Rust, plain values),
`src/course/packs.ts` (`versions`), `src/tree.ts` and `src/updates.ts` (a version's code and its merging), `src/programs.ts` and
`src/main.tsx` (JavaScript in the page), the picker in the program's head and `src/settings.tsx`, the Assembly panel, `src/level.ts`.
In Mythwright: `extensions/run-blocks`. The design is [docs/languages.md](../languages.md). If accepted, 0001, 0010 and 0011 are marked
superseded in part by this, and the table of [decisions](README.md) lists it.
