# Choosing the language of a lesson's program

**This is a design. Nothing of it is built.** It is proposed in [decision 0031](decisions/0031-a-lesson-may-carry-its-program-in-several-languages.md),
and the council has read it: [What the council asked of it](#what-the-council-asked-of-it-before-it-is-built) says what that changed,
and holds where a later section says otherwise. Every number here was counted on 2026-12-23 at commit `b31072f`, and
[How it was counted](#how-it-was-counted) says how. The courses added to `prototype` since are in Python: the 112 lessons in
JavaScript are as they were, and `node scripts/courses.mjs check courses/*` gives the totals of today. A number that is an estimate
says so.

The owner asked for it on 2026-12-23, looking at the Tokenizers lesson's `join.js`: a learner should read a lesson's program in the
language they know.

## In short

- A lesson may carry its program in several languages. The first one written is the lesson's own, its **original**. Each other one is a
  **version**. The words, the title, the lines it has to print and what is said once it is right are the same for all of them.
- The courses' check runs every version, and fails one that does not make the same checks with the same values as the original. A
  translation that drifts fails there, before it ships.
- The learner chooses once, the language they read. Each course remembers what was last chosen in it, and one lesson may be looked
  at in another without changing the course. A lesson in one language says so, and says why.
- For C, C++ and Rust, a panel beside the program shows the assembly it becomes, each instruction tied to the line it came from. With
  LLVM's pack, added with one press as moonforge-48 plans, C and C++ are also shown as RISC-V, the processor the Assembly course
  teaches, and can be stepped there.
- JavaScript runs in the page itself, with nothing added. Python and C run in the page once moonforge-48's runners are carried. All
  the rest run in the Mythwright Moonforge carries, with the compilers of the machine.
- An agent writes the versions, with the check as its judge. The council reads each course's versions beside the original, and a
  version counts as done once somebody who is learning has read it.
- It begins with Tokenizers in Python (12 lessons) and the first part of Data structures and algorithms in JavaScript and C (6 lessons).

## What the council asked of it before it is built

The council read this beside another version of the same design (moonforge-58), and chose this one as the base, 4 to 1. The owner said
yes on 2026-12-23. What the seats asked to change, and what they asked to take from the other, is below. Where it differs from a section
further on, this section holds.

**Each version is stamped, so that falling behind and being read are kept.**

- **`from:`** under a version's head is the first eight digits of a SHA-256 over the original's start, tests, `expect` and answer, as
  it was translated. The check fails a version whose original has changed since, and names the languages that wait to be brought up to it.
  A changed start with the same checks is caught so too.
- **`read:`** is written once a person who is learning has read the version: a stamp over the original and the version together, and the
  day. No name is written. It takes itself back when either changes. This is where "counted as not read yet" is kept.
- **A version nobody has read says so** beside the picker: "Translated by an agent, and not read by a person yet."
- **A translation card changes only its own versions.** The check compares the original's blocks with the revision `from:` names, so a
  translation that touches the original fails. A change the original needs, for chance, time or words, is a card of its own.

**What the check cannot see is named.** The table of drifts, and the two rows no check catches:

| A translation drifts by… | Caught by |
|---|---|
| computing something else | its own checks, or a value that differs from the original's |
| leaving out a check, or adding one | the list of checks differs |
| a wanted value changed so that a wrong answer passes | the wanted value differs |
| a start already right where the original's is not | the same holes as it begins |
| the original mended later, and the version not | `from:` |
| a picture that shows other numbers | the same pictures |
| **a check asking about another input, with the same name and the same result** | **nothing: the second reader looks for it** |
| **a comment or a printed sentence that is wrong** | **nothing: the same reader** |

The second reader is given a list of where the two languages give different numbers, counted in the 112 JavaScript lessons: `.toFixed(`
(39 lessons), `Math.round(`, where Python rounds a half to the even number (29), `%` below zero (24), the length of a text with an emoji
in it (22), and the order of a table's keys (15). Each is caught by the values when it bites; the list says where to look first. Beside it:
`round(2.5)` is 2 in Python and 3 in JavaScript, `-7 % 3` is 2 and −1, and 0.125 to two places prints as 0.12 and 0.13.

**One rule for numbers, in every language.** Today Python's `check` holds a number to a millionth only where the wanted value is one real
number, and compares a row exactly; JavaScript's holds every number, inside rows and tables too. Five JavaScript checks are right only by
that. So the rule is one, and both `check`s are given it first: whole numbers exactly, and reals within a millionth of the larger of 1 and
the wanted value, inside rows and tables too.

**Two rows of the table of plain values change.** A table is compared by its keys and values, in no order: JavaScript gives the keys of
`{116: 2, 97: 1}` as 97, 116 and Python as 116, 97. A set is a row sorted by value, numbers by size and text by its code points, never by
JavaScript's own sort, which gives `[1, 10, 9]`. The seeded generator is written with 64-bit whole numbers, which C needs to compute it as
the others do.

**Every version runs before it ships.** "0 wrong" counts only versions that were run: one whose language has no runner on the machine of the
check is a failure for a version, not a lesson left out. A second agent reads the inputs of every check beside the original's, before the
council does.

**The picker is smaller.**

- The learner picks one language for each course, as below. There is no order of languages to move up and down: the first line asks which
  they read, and that is kept as the language of courses not yet begun.
- **A look at one lesson in another language** is offered in the program's head, "See it in C", and does not change the course. What the
  learner wrote in the look is kept as a version's is.

**Words that show one language's code get a version's own words**, and the original's stay as they are. They are not rewritten "to name the
idea", which would make about 20 originals vaguer.

**The agent beside the learner makes no version.** Nothing could hold its answer to the original's, so a beginner would be told right or
wrong by checks nobody held. The command `lesson.version` and its act are set aside, with a line in `src/level.ts` saying why.

**Compiled versions.**

- **C and C++ checks run after `main`**, as a function the check brings, marked to run as the program exits. The other version tried this
  with a small `join` in each on this machine: each was not right as it began, and right with its answer. Rust's is not tried.
- **RISC-V is shown first where its pack is installed**, and the computer's own assembly behind a switch: a learner who finished Assembly
  cannot read the first listing otherwise. The pack is planned in [decision 0032](decisions/0032-every-lesson-runs-in-the-page.md), proposed
  beside this one.
- **The listing says how it was built**, with the same settings the program runs with, so what is shown is what ran.
- C in the page waits on 0032, and on whether its compiler can be carried: TinyCC writes code for real processors, not WebAssembly.

## What there is today

### The lessons, by language

`courses/` holds 29 courses in 89 parts, with 404 lessons. A history of mathematics is among them, though it comes as a workspace of
its own. By the ending of the file each lesson begins with:

| Language | Lessons | With checks (`tests`) | `check(` calls | Lines of code: start, answer, tests |
|---|---|---|---|---|
| Python (`.py`) | 242 | 242 | 978 | 4,179 · 3,404 · 1,428 |
| JavaScript (`.js`) | 112 | 112 | 1,012 | 5,364 · 4,883 · 2,167 |
| CUDA (`.cu`) | 16 | 0 (15 print lines it must) | 0 | 446 · 410 · 0 |
| LLVM's language (`.ll`) | 7 | 0 (7 print lines it must) | 0 | 113 · 111 · 0 |
| C (`.c`) | 1 | 0 | 0 | 25 · 0 · 0 |
| WGSL (`.wgsl`) | 20 | 0 (14 print lines it must) | 0 | 399 · 224 · 0 |
| A shader (`.glsl`) | 6 | 0 | 0 | 181 · 0 · 0 |

Python and JavaScript are the two languages a learner would choose between today: 354 lessons, all with checks, and 1,990 checks
between them. The others are what their course teaches (CUDA, LLVM, shaders), or the one C lesson of Data structures and algorithms
(`dsa10-memory`), which has no checks.

By course, the Python lessons are Data structures and algorithms (58), System design (24), Machine learning (26), Neural networks
(26), Language models (20), Reinforcement learning (6), LLVM (8 of its 15), Linear algebra (15), A history of mathematics (22), and
the nine begun courses (37). The JavaScript lessons are the nine newest courses: Talking to a model (12), Tools and agents (13),
Retrieval (9), Evaluating (12), Backpropagation from scratch (13), Probability for ML (17), Tokenizers (12), Making models fast and
cheap (12) and Prompt injection and failure modes (12).

So the path **Inside a model**, as the README lays it out, changes language five times in its six courses: Machine learning, Neural networks and
Language models are in Python (72 lessons), and Probability for ML, Backpropagation from scratch and Tokenizers between them are in
JavaScript (42 lessons). The council asked for one language on each path. This design meets that by versions, not by moving
courses: [Which courses begin with it](#which-courses-begin-with-it).

Assembly's three labs and the first two parts of GPUs are the app's own, in `src/labs.ts` and `src/course/gpu.ts`, and are not in
`courses/`. They are what they teach, and stay as they are.

### What runs where

| | Where it is run today | What says so |
|---|---|---|
| WGSL | The page, on the graphics card | `bench.programs.here = { … }` in `src/main.tsx` |
| JavaScript | The page, in a frame that reaches nothing | `src/runner/` |
| Python, where the build was given its files | The page, in the same frame | `src/runner/carried.ts`, by the list the build wrote |
| CUDA, where `nvcc` is missing | The page, in the same frame, by a translator | `src/runner/turned.ts`, by the list the build wrote |
| Python without its files, and C, C++, Rust, Go, and CUDA where `nvcc` is | The Mythwright Moonforge carries, with the machine's own tools, behind its wall | `src/programs.ts` (`runner`), and the runners of Mythwright 0.5.3's package `run-blocks` (`extensions/run-blocks/extension.yaml`): `python3`, `gcc`, `g++`, `rustc`, `go build`, `nvcc` |
| LLVM's language, where the build was given Python's files | The page, on that same Python, by its stand-in, a small interpreter | `page` in `courses/stands/ll.json`, read by `hereFor` in `src/programs.ts` |
| LLVM's language without those files, and a CUDA program the page does not know all of where `nvcc` is missing | The Mythwright Moonforge carries, by their stand-ins, as Python and as C++ | `courses/stands/ll.json` and `cu.json`, read by `stoodIn` in `src/program.ts` |
| Anything else in the page alone | Not run: "Programs are run by the app, and this is its page alone." | `src/programs.ts` |

**The course check builds a CUDA lesson for the card it finds** (`nvcc -O2 -arch=native`), where `nvcc` is on its path. Built for
nvcc's default target, a program carries PTX that the driver compiles as it loads, and a driver older than the toolkit refuses it
("the provided PTX was compiled with an unsupported toolchain"): the kernel never runs and nothing is printed. Built for the card
itself, it needs no compiling at load. Every lesson of `10-cuda` and of the CUDA pack was run so on a real card on 2026-12-24.

**The README said more than the code did**, until 2026-12-23. Its table *What runs with what* said the page alone runs "the 112 lessons
written in JavaScript"; it now says they run in the Mythwright Moonforge carries. The code runs WGSL and JavaScript in the page.

### How a lesson is held today

`scripts/courses.mjs` reads a lesson as its words, one `start` block whose head names its language and file, then a `tests` block, or
an `expect` block or an `expect any order` block, an optional `done` block, hints where it has any, and an `answer` block. The lesson's id is its part and the file's name without its ending
(`tokens1-join`). `check` runs every lesson as it begins (one with no checks must run), with its tests (it must not be right), and its
answer with its tests (it must be right). That is 1,130 runs today: once for each of the 378 lessons whose language can be run, and
twice more for the 376 of them that have checks or lines they must print.

**Lines in any order.** The lines of an `expect` block have to come in their order. Where threads print, nobody promises one, so such
lines stand in an `expect any order` block: each has to be printed exactly as often as it is listed, and other lines beside them do no
harm. What is said names the line that is missing, or the one that came too often: "It prints “15 threads in all” 15 times, and should
print it once." A program may have both blocks, where some of its lines have an order. A shader has none: its `expect` is places.

**Tests in C, C++ and CUDA** stand after the program and print `@ok` or `@no` and a sentence themselves. Where their last line begins
`int main() {`, they stand right before the program's own `main` instead, and what follows that `{` is done as `main` begins. So a check
can start the learner's kernel on a few numbers of its own while `main` runs, which on a real card is the only time it may. The lines of
what the learner wrote keep their numbers. Such a check has to hold in three places: in the page, behind `courses/stands/cu.head` with
`g++`, and on a card, where `__CUDACC__` is defined. The first two count what a card does not tell: `here::adds` and `here::maxes` are the
`atomicAdd` and `atomicMax` that were done, and `here::block_size.x` the threads in a block of the last launch. `here::twice`, the launches
that were given one address twice, is there in the page alone.

**What learners may answer in CUDA** is kept in `scripts/answers.mjs`: for each program at least three wrong answers, as somebody makes them
who tries, and two that are right in another way than the lesson's. `node --test scripts/answers.test.mjs` runs each with three chances
and holds the lesson's check to them: none that is wrong is called right, and none that is right is refused. A lesson that is added or
changed brings its own there.

**A lesson of several steps.** After the first program's blocks, more words and another `start` begin a step: its own file, tests,
`expect`, `done` and `answer`, in the lesson's language. Its words end with "> **Then.**" or "> **Further.**" and one more thing to
do, and each text cell is held to 150 words by itself. `start more.py on` begins the step as the answer of the step above, with what
is written after it. It prints that step's lines again before its own: where four or more are the same, Output shows them as one line that
opens at a press, "As in the step above: 14 lines" (`src/folded.ts`). Each step is packed as a lab of its own, named after its file (`<id>--s-more` for `more.py`), its file under
its words in the lesson's text (a `file` block), and judged by a Check my answer of its own under it. A step put in before another
moves nothing written in it. A step whose file is renamed keeps its name with `id=` (`start better.py id=more`), and no two steps of
a lesson may come to one name. A right step offers "Next step ↓", the last one "Next lesson
→", and the lesson is done once every step has been right. Assembly's four labs have steps the same way, written in `src/labs.ts`.

**The lines that say what a program is run with** are the lesson's: `//! a = 1..16` in WGSL and `; run over([3, 9], 2, 5)` in LLVM's
language, the only two that have such lines (`src/runlines.ts`). Where an update changes them, a program somebody has written in gets the
new ones as the app starts, if its own still stand as they shipped, and every other letter of it stays. Where nothing else of the program
changed, no update is said to be available; else the rest waits, with Compare, Keep mine and Take theirs. Lines the learner changed
stay as they are. An answer that is refused while its lines are not the lesson's says so after the check's own sentence, with the line to
look at. In a part of one's own, a lesson with something of theirs in it gets the new lines only where its old ones are known to have
shipped: where the update changed nothing else of the program.

**Hints, one at a time.** Any program that is judged may have two to four `hint` blocks after it, each of at most 40 words, in the order
they are opened. The first asks a question that points at the idea, and the last still leaves the program to be written. **Show a hint**
stands under Check my answer (Alt+H, `lab.hint`), says how many are left, and is gone when none is. Those that were opened stay open under
it: how many is kept with the part, by the program's id (`moonforge.hints.<id>`), so they are there at the next start, in another window,
after the file is put back, and in a lesson that was moved. The agent opens the next one with `act=hint`, which the person can undo. It is
told how many are open and the words of those, and never the words of one that is not. Nothing is counted against anybody, and the check is
the same. The page holds the hints that are not open, so they are out of sight and not secret. The course check refuses one hint alone or
more than four, one that is empty or over 40 words, one after an example or for a program with nothing to check, and one with a line of an
`answer` in it. A line counts where it has two names or numbers or more, words of the language such as `return` left out, and where it is
not in the program as it begins. A lesson without hints packs exactly as before.

**A step that ships with other code.** A learner's done mark on a step stays where the new code is the same but for comments, empty
lines and spaces at a line's end (`src/samecode.ts`). Spaces at the start of a line count, and so does all that is in a text, such as a
line that begins with `#` between three quotes in Python. Where it is not certain, the two are different. A change in the step's checks
alone keeps the mark. Where the code did change, the mark goes, and the step's line in the index, the step on the page and what the agent
is told say so: "Done before. Its code changed since, so it is to be answered again." That is kept with the part (`moonforge.again`) and
said until the step is right again. The lesson stays done, its first program keeps its mark, and what the learner wrote is not touched.
All of these marks go with a lesson that is moved to another part, as its opened hints do, and its runs stay
([0040](decisions/0040-a-lesson-is-brought-up-where-the-person-put-it.md)).

**A shader's check, written down.** A GLSL step is judged by what its picture shows at a few places, each a line of its `expect`:
`at 0.3 -0.8 dark: The floor behind the ball is in its shadow.` A place is x and y from −1 to 1, with y up. It may be `lit`, `dark`,
a `colour r g b`, `above` or `below` a brightness, or `brighter than` or `darker than` another place, and `time 2` looks two seconds on.
The words after `:` are said where the place is not so. The app draws the picture at each time named and holds it to those places
(`src/course/looked.ts`). The course check reads the shader as GLSL ES 3.00 does (`scripts/glsl.mjs`), refuses what a compiler would,
and draws the places with JavaScript's numbers. So the start must be refused, the answer must pass, a wrong answer the lesson names in
`glsl fails` must be refused, and a step may go `on`.

**WGSL in the course check.** The page runs WGSL on the graphics card. The course check has no card, so it runs the lessons in WGSL with a
reader of its own (`scripts/wgsl.mjs`), which knows the part of the language the lessons use. What a card would refuse is wrong, by its
line. What is only more than the reader takes is counted as not run, with the reason. Each program is run twice, with its threads first to
last and last to first, and an answer is right only where it is right both ways: one that differs leans on what no card promises. Two
threads that come between each other's reading and writing are not shown, and the last digit of `exp` may differ on a card.

**Examples, and text cells in a row.** `python example walk.py` is a program the learner runs and nobody judges: it has no `tests`,
`expect`, `done`, `hint` or `answer`, and the course check holds it to running without an error. It may stand anywhere, the first cell too.
The lesson's id stays with its first judged program, so an example put before it moves nobody's saved code. It is packed as
`examples` (`<id>--e-<file>`), kept per lesson as any file, listed in the index with a quieter sign, and has no Check my answer.
A line `<!-- cell -->` ends a text cell, so that two stand in a row, and words after the last program close the lesson. Each text
cell keeps its own 150 words; the last one before each judged program ends with "> **Try it.**", or "> **Then.**" or "> **Further.**"
for a step after the first, and the others end as they like. A lesson with neither packs exactly as before.

**A lesson to read.** A line `<!-- read: la0-what -->` right under a lesson's `# ` title says that it has words, and what they show, and
nothing to write or check. The line gives its id. It has no code cell, no file in the tree, no Run, no Check my answer and no hint. At its
foot stands one button, Next lesson, or Next part after the last. It is done once its reader goes on by that button or by Alt+N, and by
nothing else. The course check refuses a program in it, or anything of one, and a "Try it.", "Then." or "Further." line. A lesson with
neither the line nor a program is refused as before
([0047](decisions/0047-a-lesson-may-be-one-to-read-and-an-opening-part-stands-first.md)).

**What a text cell shows.** As a textbook does, a text cell may show a diagram, a chart, a simulation or a figure among its words.
None is counted among its 150 words, and none is a cell of its own in the index. Each is drawn by moonglass, and the course check
holds each to working. What reads them is `src/visuals.ts`, and what draws them `src/visualsview.tsx`. Ask is told each: a diagram's
links and text, a simulation's title, what it says it shows and what it takes, a figure's caption, and that a table is there.

A **diagram**, laid out by the kit in its look's colours and opened large on a press. One line each: a thing is a name with its
words in `[ ]`, `( )` or `{ }` and `:::n` for one of eight hues; a link is `-->`, `-- words -->` or `-.->`. The check reads it.

````markdown
```diagram
across
title: Getting dressed: each arrow points to a task that waits for the one it comes from
socks[Socks]:::0 --> shoes[Shoes]:::2
trousers[Trousers]:::1 --> shoes
shoes --> walk(Walk):::3
```
````

A **chart**: a table with a column of numbers, which its reader may see as a chart by its Chart button (Prose's `charts`).

```markdown
| Step | w | Loss |
|---:|---:|---:|
| 0 | 0.000 | 10.000 |
| 1 | 0.600 | 6.760 |
| 10 | 2.678 | 1.104 |
```

A **simulation**, played in place in a frame of no origin with the kit's transport (play, pause, a step on and back, speed, the
seed) and its parameters as controls: the player of decision 0027. It is JavaScript that hands a model and a 2D stage to
`simContract`, as `src/player/balls.html` does, and draws its random numbers with `drawn`. Its first comment lines say what it
shows, which Ask reads. Each number it takes has a range. The check runs it in node: it must keep to the contract, play 50 steps
without an error from its defaults and from each end of each range, and draw its stage without an error.

````markdown
```sim
// A ball rolls down a slope: the steeper, the faster it gains.
simContract(
  {
    model: {
      meta: { params: [{ name: 'slope', kind: 'number', default: 0.3, range: [0, 1] }], measures: [{ name: 'speed' }] },
      init: (params) => ({ at: 0, speed: 0, slope: params.slope }),
      step: (state) => ({ ...state, at: state.at + state.speed, speed: state.speed + state.slope * 0.1 }),
      measures: (state) => ({ speed: state.speed }),
    },
    stage: { kind: '2d', draw(c, state, view) { c.fillStyle = view.look.accent; c.fillRect((state.at % 1) * view.width, view.height / 2, 12, 12); } },
  },
  { title: 'Rolling', steps: 100, rate: 20 },
);
```
````

A **gadget** is a simulation to be played with, written `sim gadget` in place of `sim` and held to all the same. A slider or a list of
choices for each thing it takes stands right under its stage, always in sight, with what it `says`. It goes on playing as one is moved, and
stays still if it was paused. One that has come to its end plays again. Its measures are not shown, so its stage says what they are. The controls are the kit's, drawn by the page
round the frame ([0047](decisions/0047-a-lesson-may-be-one-to-read-and-an-opening-part-stands-first.md)).

Round a gadget's picture there is no bar of menus, no tab and no count of steps over it: only what plays it, under it. The picture and all
its controls are in sight at once, one line to a control, which `node --test scripts/opening.test.mjs` holds for those of Linear algebra.

A **figure**: an image file in the course's folder, SVG best, alone on its line, its caption under it. It is packed with the
lesson as a picture whole (`figures`, at most 512 KB each), so nothing is fetched for it, and the check finds its file. An SVG's
words are measured for a wide letter, since each system has its own, and `node --test scripts/figures.test.mjs` names those that do not fit.

```markdown
![Memory in lines of 64 bytes, and the one slot each line may sit in](figures/lines.svg)
```

The pilots are a diagram in Data structures' "What has to come first", a chart in Machine learning's "Feel which way is down", a
simulation in Data structures' "Binary search", and a figure in Computer architecture's "A cache keeps what is near".

The checks are written in the lesson's language, against a small `check` that `src/program.ts` puts before them (`CHECKS`: one for
Python and one for JavaScript). Each prints `@ok` or `@no` and the check's sentence. Before the first of them `@checks` is printed, which is
never shown: it tells what the learner's program printed from what its checks do, so that the pictures after Check are the learner's own.
After the last of them `@checked` is printed, which is never shown either: where the checks began and it did not come, the answer is not right.
In Python each of these lines is handed over as it is printed, so that a program stopped for its time can still be told after which check it was.
What the learner's own Python program prints on the computer is handed over line by line too, after Run and after Check, for as much as is
kept of it, so that one that is stopped still shows it, unless it asks Python for its own lines or words (`ASKS_ITSELF`).
Between the two no picture is printed: a line that begins with `@line`, `@dot`, `@bars`, `@grid` or `@step` is left out as it is printed, so
that a function which draws, and is called by a check many times, does not fill what is kept of the output and push the checks out of it.
The answer is never given to the app: `packed()` leaves it out of what is packed.

## 1. One lesson, several programs

### How a lesson carries them

A version is one more `start` block, in another language, with its own `tests` and `answer` after it. Everything else of the lesson is
written once. This is a drawing of a lesson with two, the programs left out:

````markdown
# Join the commonest pair
The words, at most 150, and last "> **Try it.**" with one thing to do.

```js start join.js
…
```
```js tests
…
```
```js answer
…
```
```python start join.py
…
```
```python tests
…
```
```python answer
…
```
````

The rules `scripts/courses.mjs` holds:

1. **The first `start` block is the original.** Its language is the lesson's own, and the one it opens in where the learner has said
   nothing.
2. **Another `start` block, in another language, begins a version.** Two in the same language is wrong.
3. **A `tests`, `answer` or `words` block belongs to the version whose language its head names**, read by `endingFor` in
   `src/program.ts` (`python`, `py`, `js`, `javascript`, `c`, `c++`, `cpp`, `rust`, `rs`, `go`). There is at most one of each for each
   version. A `words` block is only for a version, and only where the words speak of the language
   ([below](#the-words-name-what-every-version-has)).
4. **Every version's file has the original's name before its ending** (`join.js`, `join.py`, `join.c`). So the id is the same for all
   of them, and never changes when a version is added. An `id=` is written on the original's `start` alone.
5. **Each version has tests, or an answer, exactly where the original has.** `expect` and `done` are the lesson's, and hold every
   version.
6. **A lesson whose language is its subject has no versions.** A lesson in CUDA, LLVM's language, WGSL, a shader or assembly teaches
   that language. Versions are in Python, JavaScript, C, C++, Rust and Go, the languages `LANGUAGES` in `src/program.ts` knows besides
   WGSL.

The words stay one, so the limit of 150 words is unchanged, except in a version that brings its own. Where the words show code, the
names shown are kept by every version: [the words](#the-words-name-what-every-version-has).

**What is packed for the app.** A lesson keeps `file`, `start` and `tests` of its original, as now, so an app from before reads it as
it reads it today. It gains `versions`: a list of `{ file, start, tests, words }`, in the order they were written, `words` only where
the version brings its own. No answer is packed, as now.
`packsOf` in `src/course/packs.ts` keeps a version whose ending it knows, and leaves out one it does not, without leaving out the lesson.

### What the person changed is kept for each version

The lesson stays one folder in the Projects tree, with one program in it, whose id is the lesson's id (`piecesOf` in `src/updates.ts`).
Its name is the file of the version shown: `join.js` becomes `join.py` when Python is chosen. Nothing new appears in the tree, so no name
of the convention of [0016](decisions/0016-names-follow-one-convention.md) changes.

- What the person wrote in the original stays under `moonforge.code.<id>`, where it is kept today (`src/tree.ts`). Nothing written
  before this moves.
- What they wrote in a version is kept under `moonforge.code.<id>.<ending>`, beside it.
- So changing language never loses work: going back to JavaScript finds the JavaScript as it was left.
- Updates ([0015](decisions/0015-what-ships-and-what-a-person-changed-are-two-layers.md)) are merged a version at a time, as they are
  merged a lesson at a time now. A version only the course changed is taken; one only the person changed stays; one both changed
  offers Compare, Keep mine and Take theirs. A new version that arrives marks the picker, not the lesson.
- A lesson that is right in any of its versions is right. Progress is the lesson's.

### The checks hold every version to the same answers

The course's check, `node scripts/courses.mjs check`, runs every version as it runs a lesson now: as it begins, with its tests, and its
answer with its tests. Then it holds each version to the original:

- **The same checks, in the same order.** The list of check sentences (`@ok` or `@no` and what follows) is the same. A version that
  drops, adds, reorders or rewords a check is wrong.
- **The same values.** Only for the check run, the `check` of each language also prints the value it was given and the value it wants,
  each as a plain value (below). With its answer, every version's values are the original's. A version whose answer gives another
  value, or whose test wants another, is wrong, and the check says both: `tokens1-join: py does not agree with js on "no piece is used
  twice": it gives [9, 7, 7], and js gives [9, 7]`.
- **The same holes as it begins.** As it begins, the same checks pass and fail in every version. A version whose start is already
  right where the original's is not, or the other way, is wrong: the learner has another task in each. So a compiled version's start
  builds and runs, as the original's does: one that cannot be built has no checks to fail.
- **The same pictures.** With its answer, every version draws what the original draws: the same `@line`, `@dot`, `@bars` and `@grid`
  names, as many points and frames, and every number within a millionth. 196 lessons draw something today. Plain words a program
  prints are not compared: languages print lists, truth and nothing differently.
- **The same lines it must print**, where the lesson has `expect`: the lesson's, so every version is held to them already.

Numbers are compared as `check` compares them now: equal, or within a millionth of the larger. A version is never compared with
another version, only with the original, so that one wrong version cannot make another look right.

**A plain value** is what every language can say. It is written as JSON:

| What it is | In Python | In JavaScript | In C, C++ and Rust | Written as |
|---|---|---|---|---|
| A number | `int`, `float` | a number | an integer or a real | a number; not a number and the infinities as the words `"NaN"`, `"Infinity"`, `"-Infinity"` |
| Truth | `True`, `False` | `true`, `false` | a value of its check of truth | `true`, `false` |
| Nothing | `None` | `null`, `undefined` | in Rust, `None`; in C and C++, none (no check of it) | `null` |
| Text | `str` | a string | text | a string |
| A row | `list`, `tuple`, `bytes` | an array, a typed array | an array and its length; a vector | an array |
| A table | `dict` | an object, a `Map` | none: written as text by the version itself | an object, its keys as text, in order |
| A set | `set` | a `Set` | none: written as a sorted row | a sorted array |

A check that compares anything else, such as an object of a class, is wrong in a lesson with versions, and says to compare what can be
said: its fields, a row or a count.

**How each language's checks are written.** `CHECKS` in `src/program.ts` gains one for each language that may be a version. The
sentences each prints are the same as now.

| Language | How a check is written | How the tests run after the program |
|---|---|---|
| Python | `check('says', lambda: f(1), 2)`, as now | after its last line, as now |
| JavaScript | `check('says', () => f(1), 2)`, as now | after its last line, as now |
| C | one check for each kind: of an integer, a real, truth, text, a row of integers and a row of reals (with their lengths), and of a value written as JSON by the version itself | the tests are put in a function of their own, run as the program exits |
| C++ | `check("says", [&] { return f(1); }, 2)`, for any of the kinds above and vectors of them | as C |
| Rust | `check("says", \|\| f(1), 2)`, by a trait the check brings for numbers, truth, text, vectors and options | the program's `main` is renamed where it is, and a `main` the check brings runs it, then the tests |

Each keeps the lines of what was written at their numbers, as `joined` and `stoodIn` do now, so an error names the learner's line. Each
uses the language's own alone: no package, no crate, no library from outside.

**Chance.** A version must draw the same numbers as the original. The JavaScript courses already bring their own generators: a search for a seed
found 16 of their lessons drawing from one written in the lesson (`seed = (seed * 1664525 + 1013904223) % 4294967296` and two like it), which every language
computes alike. 43 Python lessons import `random` instead (42 of them seed it), whose numbers no other language draws. A Python lesson
that is given a version first takes a generator of its own, the same in every version. A lesson in one language may go on using
`random`.

**Time.** A check of how fast something is does not carry across languages. Two lessons' tests read a clock: `dsa1-hidden` ("20,000
numbers within a tenth of a second") and `dsa2-two-fingers`. A slow start that fails in Python may pass in C or JavaScript (an
estimate, not run), and the rule of the same holes then fails the version. So in a lesson with versions such a check counts the steps
taken instead of the time, in the original too, and the card that adds the version says so.

### The words name what every version has

The words of 349 Python and JavaScript lessons show code between backticks: 1,487 such spans, of which 1,093 are found as they are in the
lesson's own program. The check holds that each span found in the original's program is found in every version's program too. So a
translation keeps the names the words use: Python's version of `bytesIn(letter)` is `bytesIn(letter)`, and JavaScript's version of
`has_twice` is `has_twice`. Names the words do not show are the language's own. A version that brings words of its own (below) is held
to the spans of its own words instead.

A span of one language's own way of writing, such as `Math.exp` or `a.append(None)`, fails that check in every version. A search for
such spans (`None`, `append`, `len(`, `=>`, `null`, `Math.` and the like) found them in 20 lessons: an estimate, which the check will
make exact. Those words are rewritten to name the idea ("the exponential", "put nothing at the end"), or the span moves into the
program's comments, which each version writes for itself. That includes the comments the JavaScript courses begin with, "How to read
this, if JavaScript is new to you": the Python version says how to read Python.

**Words that speak of the language itself.** The words of 10 lessons name Python or JavaScript (counted): `dsa1-hidden`, `dsa2-insert`,
`dsa3-brackets`, `dsa4-lru`, `llvm2-compiler`, `hist3-cubic`, `talk1-reading`, `agents3-there`, `ret2-rank` and `backprop1-remembers-py`.
`dsa1-hidden`, for one, is about a loop hidden in Python's word `in`. For such a lesson a version may bring words of its own: a `words`
block whose head names its language, written after its `start`, held to every rule of words (at most 150, and last "> **Try it.**"), and
read by the council beside the original's. Where the idea does not hold in a language at all, as there is no hidden loop in C, the
lesson has no version in it. The check fails a lesson with versions whose shared words name a language.

### What was set aside

- **Checks written once, in a language of their own**, such as a table of calls and answers. Then nothing could drift at all, but the
  1,990 checks there are use the whole of their language (`lambda: all(bigger(n) > n for n in range(1, 50))`), and would all be
  written again, in a language a learner has to read besides.
- **Versions in files of their own**, beside the lesson's. A version could be added without touching the original, but the words and
  the program would be read apart, and a version whose lesson was renamed or moved would be lost.
- **Holding versions to each other's answers by their printed words.** Python prints `[1, 2]` and `True` where JavaScript prints
  `[ 1, 2 ]` and `true`: the values are compared, not the words.
- **A name for each language in the words** (`bytes_in` in Python, `bytesIn` in JavaScript). The words would then need a version of
  their own for each, and the 150 words would be counted several times.

## 2. The picker

**It is chosen once, for the learner, and remembered for each course.**

- The learner's choice is an order of languages, such as Python, then JavaScript. It is kept as `moonforge.languages` and shown in
  Settings as "Programs, where a lesson has them in several languages", with each language to move up or down.
- It is asked once: the first time a lesson with versions opens and nothing is kept, a line above the program says "This lesson's
  program is also in Python and C. Which do you read best?", with a press for each language and one for the original. There is no
  dialog, and the lesson can be read meanwhile. Once a language is pressed, it is put first, and the line is never shown again.
- The program's head shows the language with a menu of the others: "JavaScript, also in Python and C". Choosing there changes the
  course: it is kept as `moonforge.language.<course>` and wins over the learner's order in that course. The lessons of a course build on
  each other's functions, so they stay in one language.
- A lesson opens in the course's language where it has it, else in the first of the learner's order it has, else in its original.
  Where that is not what was chosen, the head says it: "This lesson has no C version: it is in Python." The course's language is kept
  as it was, so the next lesson is in C again.
- **A lesson in one language** shows its language without a menu, and says why when it is pressed: "Only in Python: this lesson has
  no version in another language yet." A lesson whose language is its subject says "This course teaches CUDA itself, so its programs
  are in CUDA alone."
- **The agent does it too** ([0018](decisions/0018-the-agent-does-what-the-person-does.md)): the command "Program in another language…"
  (`program.language`) has the act `language` (`lang=py`, for the course open; `lang=py everywhere=yes` for the learner's order), and
  `./moonforge do language lang=py` does it from the command line ([0021](decisions/0021-an-agent-changes-the-workspace-at-once-from-the-page-or-the-command-line.md)).
  It is done at once, with Undo after.

**Set aside:**

- **A language for each lesson alone.** A course's lessons reuse what the one before built, and it would read in two languages at once.
- **Asking in every course.** A learner who reads Python is asked the same question 29 times.
- **A dialog as Moonforge first opens.** Most lessons have no versions yet, and a question about something not yet seen is answered
  at random.

## 3. Compiled languages, and the assembly beside them

### Which compilers there are

| | On this machine (found with `which`) | In the Mythwright Moonforge carries | A pack with one press (moonforge-48) |
|---|---|---|---|
| C | `gcc` | its runner `c`, with the machine's `gcc` | a small C compiler in WebAssembly, carried in the download, so C runs in the page |
| C++ | `g++` | its runner `cpp`, with `g++` | none planned; LLVM's pack below would build it |
| Rust | `rustc` | its runner `rust`, with `rustc` | none |
| Go | `go` | its runner `go`, with `go build` | none |
| Zig | not there | no runner | none |
| Clang, LLVM's `llc` | not there | no runner | LLVM's tools in WebAssembly, optional, one press |
| A RISC-V compiler | not there | no runner | through LLVM's pack, if it carries Clang's front end (below) |
| CUDA | `nvcc` is not there | its runner `cuda`, with `nvcc`; without it, the stand-in | NVIDIA's own copy, at the learner's press, where an NVIDIA card is found |
| What reads assembly back | `objdump`, `c++filt` | no runner | none |

The Mythwright Moonforge carries brings no compiler of its own ([0023](decisions/0023-it-carries-a-mythwright-of-its-own.md): "Python
3, a C and C++ compiler and bubblewrap are not carried"). Its package `run-blocks` uses the toolchains along its path, and fetches
nothing. The versions of the compilers here could not be read: `gcc --version`, `rustc --version` and `go version` are refused on this
seat. This machine's processor is x86-64.

moonforge-48 is a design that is not written yet: its card is in the backlog, and `docs/one-download.md` does not exist. Where it is
named here, what is said is what its card plans. Where it is never built, everything here holds but RISC-V and Python and C in the
page: those run in the engine, and the panel shows the machine's own assembly.

### What is shown

The **Assembly** panel (`panel.assembly`, opened as any panel is, so the agent's act is `open`) stands beside the program, for a version
in C, C++ or Rust.

- **What is built**: the program as the learner has it now, without the checks, built as it is run, with the compiler's switch for
  assembly. It is built again a moment after the learner stops typing, as a run is noted now.
- **How hard the compiler works**: at its first level of optimisation by default, with "As written" (none), "Some" (the first level) and
  "All it can" (the second) beside it. The first level is the one that reads: with none, every value goes through memory; with all,
  loops are unrolled and turned into instructions on many numbers at once. What a compiler does with code is the lesson
  ([the plan](plan.md), step 6).
- **Each instruction is tied to its line.** The compiler is asked for its line table with the assembly, which writes `.loc` before the
  instructions of each line of the program. Moonforge reads those and drops the other lines that begin with `.`, keeping labels and
  instructions. Pointing at a line of the program marks its instructions, and pointing at an instruction marks its line, with moonglass's
  `CodeView` and the `marks` it already takes (as `src/programview.tsx` marks the line done last). A line that became no instruction says
  "The compiler made nothing of this line: what it did was done elsewhere, or not needed."
- **Names are read back as they were written.** C++ and Rust names come out mangled, and are shown as written (as `c++filt` does).
- **Which processor it is for is said at its head**: "x86-64, the processor of this computer", or "RISC-V, the processor of the Assembly
  course". x86-64 is shown with the destination first, as RISC-V writes it, where the compiler offers that.

**Python and JavaScript** are not compiled to assembly. Their panel says "Python is not compiled into assembly. Choose C to see what a
compiler makes of this program", where the lesson has a C version.

### Where it comes from

Mythwright's `run-blocks` runs a block, and has no step that shows its assembly. That is missing, and belongs to Mythwright, so it is made
there ([0002](decisions/0002-the-newest-of-the-three-it-stands-on.md)): a runner's line may name how its language is compiled to assembly,
written to what it prints, and a block may be asked for that instead of a run. It is of use to any page of Mythwright with a block of C,
and names nothing of Moonforge. The compilers' switches are in Mythwright's runner lines, so Moonforge's code names no tool. Until that is
in a released Mythwright, the panel says "This Mythwright cannot show assembly yet: it is version 0.5.3, and needs a newer one."

### RISC-V, and stepping it on the processor

The Assembly course teaches RISC-V on a simulated processor (`src/riscv.ts`: its 32-bit base instructions, forty of them, a memory of
1,000 bytes and at most 250 instructions). [0003](decisions/0003-a-simulated-risc-v-processor-first.md) says "A later lab has to show
what is different on the real processor." The panel does that both ways:

- **Without a pack**, it shows x86-64, from the machine's own compiler, and says "This is the processor of your computer. RISC-V,
  the one you stepped through in Assembly, needs LLVM's pack." with a press, "Add LLVM's pack…". That press is moonforge-48's: it shows
  what is fetched, from where and how large before anything is fetched. Nothing is fetched without it.
- **With LLVM's pack**, C and C++ are also built for RISC-V's 32-bit base instructions, in the page. moonforge-48 plans LLVM's tools for
  the LLVM course; RISC-V from C needs Clang's front end in that pack too. This design asks moonforge-48 to weigh it with Clang's front
  end and the RISC-V target alone. Its size is not measured: moonforge-48 measures it.
- **Step it on the processor** (`assembly.step`, whose act is `file` with `kind=assembly`) puts a function's RISC-V into a new assembly
  file in the lesson's folder, where Assembly's play bar steps it forward and back. It is offered only where `assemble` in
  `src/riscv.ts` reads every line, and otherwise says which line it cannot and why: "Line 12 calls `memcpy`, which this processor does not
  have." How many lessons' functions would step is not known until a compiler is there: it is not estimated.

### Each compiled language

- **C first.** It is on this machine and has a runner, the pack of moonforge-48 runs it in the page, and it is closest to what Assembly
  teaches.
- **C++ and Rust next**, after C has been in a course. Both are on this machine and have runners. Rust's RISC-V is set aside: `rustc` has
  that target only with its own library for it, which is a download, and it is not in LLVM's pack.
- **Go** may be a version, as it has a runner. Its assembly is not shown: Go writes it in a notation of its own, unlike both x86-64 and
  RISC-V as the courses write them, and a second notation is not what Assembly teaches.
- **Zig** is not offered. It is not on this machine, and Mythwright's `run-blocks` has no runner for it. It would be worth it: one Zig
  program builds for every processor, RISC-V among them, with nothing more. It is added when Mythwright has a runner for it and its own
  decision has weighed it as an outside tool. Nothing here waits for it.

## 4. Running in the page

| Language | The page alone | The app | When it cannot run, it says |
|---|---|---|---|
| JavaScript | Yes, with nothing added (below) | In the page too | Only what any program says now, such as "It was stopped: it ran longer than 10 seconds. Is there a loop that never ends, or is it too slow for so much?" |
| Python | Once moonforge-48 carries Python in WebAssembly | The engine, with the machine's `python3`, until then | Page alone, before that: "Python is run by the app, and this is its page alone. Open Moonforge itself, or choose JavaScript, which runs here." |
| C | Once moonforge-48 carries its small C compiler | The engine, with `gcc` | As Python, of C |
| C++, Rust, Go | No | The engine, with `g++`, `rustc` or `go` | Page alone: as Python, of each. In the app, where the tool is missing: "This computer has no Rust compiler, so this version cannot be run. Python runs here: choose it in the program's head. Moonforge installs nothing itself." |
| CUDA, LLVM's language, WGSL, shaders | As now | As now | As now |

**JavaScript in the page.** A program is run in a worker of its own, inside a frame of its own whose policy reaches nothing: no
network, not even the app's own server. The server already serves a page under such a policy (`MADE_POLICY` in `server/src/served.rs`:
`sandbox allow-scripts; default-src 'none'`), and this one only adds workers. In the page alone, the frame carries the same policy itself.
The worker is ended after ten seconds, as the engine ends a program, so the page goes on. Where a browser makes no worker in such a
frame, the frame runs the program itself and is removed after ten seconds: the first card proves which, with the test below.

**A program that takes all the memory** ends the frame's own process, at about 2.7 GB in Chromium, and the page goes on. It says that the browser
ended the program, most likely for the memory it took: it has that from the frame's silence, some three seconds after. Where a browser
keeps the page and the frame in one process, such a program closes the page too. What was written is kept.

The JavaScript lessons need nothing of Node: none of the nine courses uses `require`, `import`, `process`, `Buffer`, `setTimeout` or
`await` (searched), and the checks of `src/program.ts` already use the language's own alone, "so that it runs wherever the lesson does".
It adds no outside package: a browser runs JavaScript. A test of the page holds it: a program that asks the network or the app's server
for anything is refused.

So the page alone runs the 112 JavaScript lessons, and every JavaScript version of a Python lesson.

**Which runs it is said.** As the output says today which of a language and its stand-in ran it (`stood` in `src/program.ts`), it says
"in the page" or "in the app" beside the time it took.

**Set aside:** running every version in the page with a compiler built for the browser, for C++, Rust and Go. None is light enough to
carry, and moonforge-48 weighs what is carried.

## 5. Who writes the versions

**An agent of the fleet translates a course, with the check as its judge, a card for each course and language.**

1. The card names the course, the language, and that the original is not to be changed except where the check says it must
   ([the words](#the-words-name-what-every-version-has), [chance](#the-checks-hold-every-version-to-the-same-answers)). Those changes
   are named on the card.
2. The agent writes each version: its program, tests and answer, with comments for a learner new to the language.
3. `node scripts/courses.mjs check courses/<course>` must end with 0 wrong. The agent cannot loosen a check: its sentences and values are
   the original's.
4. The council reads the versions beside their originals, a lesson at a time, for what a check cannot see: whether the program reads
   as that language is written, whether the comments teach it, whether a learner new to it can follow. It sends a course back as it does
   now.
5. **What a person reads before a version counts as done**: the lesson, in that version alone, as a learner who reads that language,
   from the words to the answer being right. As [AGENTS.md](../AGENTS.md) says of every lesson: it counts as done once somebody who is
   learning has read it. Versions ship after the check and the council, as new courses do now, and are counted as not read yet until
   then.

**The agent beside the learner** can make a version of a lesson in their own layer, on asking (the command "Make a version in another
language…", `lesson.version`, with the act `version`, `id=ID lang=rs`). The app is never given the answer, so it holds that version to
the original by what it can run: the same checks as it begins, with the same values wanted. It is the learner's, and marked as made by
the agent.

**Set aside:** versions written by people alone (1,990 checks and about 21,000 lines are more than anybody reads twice), and versions made
by the app on the fly with no check (a drift nobody sees is what this design is for).

## 6. Cost

### What it multiplies

Counted from `courses/` as it is. A version's lines are estimated as many as its original's, which is an estimate.

| If | Versions | Checks written again | Lines written (estimate) | Runs of the check |
|---|---|---|---|---|
| Today | 0 | 0 | 0 | 1,130 |
| The first courses ([below](#which-courses-begin-with-it)) | 23 | 179 | about 1,800 | 1,130 + 69 = 1,199, and 15 builds of C |
| *Inside a model* all in Python | 42 | 340 | about 4,950 | + 126 |
| Every Python lesson in JavaScript, and every JavaScript lesson in Python | 354 | 1,990 | about 21,430 | 1,130 + 1,062 = 2,192 |
| And C for all of those besides | 708 | 3,980 | about 42,850 | 3,254, and 1,062 builds of C |

C is not proposed for every course. Where it teaches something, it is the courses about the machine: Data structures and algorithms (58
Python lessons), Numbers on a machine, Computer architecture and memory, Parallel patterns and Writing fast kernels (4 each): 74 lessons.

What the app gains: the picker and the line that asks once, the Assembly panel, JavaScript in the page, a `check` for C, C++ and Rust,
and versions in the tree and in updates. What the courses' check gains: versions, and holding each to its original. What Mythwright gains:
assembly from a runner. It adds no outside package.

### Which courses begin with it

1. **Tokenizers, in Python.** 3 parts, 12 lessons, 140 checks, 1,490 lines (start, answer and tests of the JavaScript). It is the
   course the owner was looking at, it is on the path whose language is mixed, and it shows two languages held to each other with
   nothing compiled.
2. **Data structures and algorithms, part 1 · What things cost, in JavaScript and C.** 6 lessons, 21 checks, 172 lines of Python, all
   six in JavaScript and five in C: `dsa1-hidden` has no C version, as C hides no loop in a word (18 checks and 138 lines in C). Its
   values are integers, truth, text and rows, which C checks plainly; its subject, what a step costs, is what assembly shows; and it meets
   the rules of time and of words that speak of the language first, in `dsa1-hidden`, whose JavaScript version brings words of its own.
   It has three languages, so the picker's menu and order are used whole.

Then Probability for ML (17 lessons, 117 checks) and Backpropagation from scratch (13 lessons, 83 checks) in Python, which with Tokenizers
make *Inside a model* one language, as the council asked. What comes after is decided by how the first two went, and by how many
learners chose which language.

## The rules of AGENTS.md it meets

- **Lean on the three it stands on.** It uses Mythwright's runners as they are, and asks Mythwright for the one thing missing, assembly
  from a runner, made there and of use to any page. It uses moonglass's `CodeView` and its `marks` for the two panes, as Moonforge
  does already. moonglass's source could not be read from this seat (it is outside the wall), so whether `CodeView` says which line the
  pointer is on was not looked at: where it does not, that is made in moonglass. rocketfactory has nothing of this.
- **Moonforge's code names no company and no tool.** The compilers' switches are in Mythwright's runner lines. Moonforge reads assembly
  and `.loc`, which are no tool's own.
- **As few outside packages as possible.** It adds none. RISC-V goes through moonforge-48's pack, whose decision weighs it. Zig would be
  one, and waits for its own decision.
- **Nothing is downloaded or installed without the word of whoever runs it.** A missing compiler is said, never fetched. The only
  download it leads to is moonforge-48's press.
- **A lab that runs on the real machine asks first.** Versions run in the engine as programs do now, after the question asked once
  (`src/programs.ts`). JavaScript in the page reaches nothing, so it asks nothing.
- **What a person can do, the agent beside them can do.** The new commands are `program.language` (act `language`), `panel.assembly`
  (act `open`, as every panel), `assembly.step` (act `file`, `kind=assembly`) and `lesson.version` (act `version`). Each is a line of
  `src/level.ts`, and `node --test src/level.test.ts` holds it.
- **Its id is `moonforge`.** What it keeps is `moonforge.languages`, `moonforge.language.<course>` and `moonforge.code.<id>.<ending>`.
- **The repository comes with Learning alone.** Versions are in the courses' own files. A package beside it may give its courses versions
  the same way.
- **What it stands on does not know it.** The step asked of Mythwright names nothing of Moonforge.
- **Names in a workspace's tree.** No name in the tree is added or changed; only a program's file ending follows the language shown.
- **A lesson is read by somebody who is learning before it counts as done.** Each version is read so, in its own language.

## Decisions it touches

Each is left as it is. If 0031 is accepted, their status lines say "superseded in part by 0031", and the table of
[docs/decisions/](decisions/README.md) lists it.

- **[0011](decisions/0011-a-course-is-markdown-and-brings-what-it-needs.md)**, a course is Markdown and brings the language it needs. It
  said a lesson is its words, *the program it begins with*, what looks at the answer, and an answer. Now a lesson may have several
  programs, each with what looks at its answer and its answer, and `check` holds each version to the original besides running it twice.
  A course still brings a language, a stand-in and its colours as before.
- **[0001](decisions/0001-labs-and-runners.md)**, labs and runners. It left "What a runner may answer" to be settled: text, a picture, a
  table, numbers over time, or an error at its line. A runner may now answer the assembly a program becomes, with the line each
  instruction came from. A lab's code may come in several languages, each run by its own runner.
- **[0010](decisions/0010-programs-are-run-by-mythwright-or-by-the-page.md)**, programs are run by Mythwright or by the page. It said
  "Programs need the app's server. The page alone runs assembly, shaders, recipes and WGSL." JavaScript joins them.

## The tests that will say it is built

Each is a sentence that says what is true. They are named here so that whoever builds it begins with them.

- `scripts/courses.test.mjs`: a lesson's second start block in another language is a version of it; two start blocks in one language
  are wrong; a version whose file has another name before its ending is wrong; a version with no tests where the original has them is
  wrong; a version with a check the original does not make is wrong; a version whose answer gives another value says both values; a
  version whose start is right where the original's is not is wrong; a version whose answer draws another picture is wrong; a span of the
  words found in the original's program is found in every version's; the shared words of a lesson with versions name no language; a
  version's own words are held to every rule of words; a version whose language nothing here runs is counted as not run; a lesson in one
  language is checked as it was.
- `src/course/course.test.ts`: a lesson packed with versions is read by an app from before as its original; a version whose language is
  not known is left out and the lesson kept.
- `src/program.test.ts`: the check of C, of C++ and of Rust prints what the check of Python prints for the same values; a plain value is
  written alike in every language.
- `src/tree.test.ts` and `src/updates.test.ts`: what a person wrote in a version is kept apart from the original's; changing language
  loses nothing; an update to one version leaves the others as they were.
- A test of the page: a program run in the page asks the network and the app's server for nothing and is refused; one that runs longer
  than ten seconds is stopped and the page goes on.
- `src/level.test.ts`, as now: every new command has its act.

## What it leaves to other cards

- Building it, in this order: versions and their check in `scripts/courses.mjs`; JavaScript in the page; the picker; Tokenizers in
  Python; the checks of C; the first part of Data structures and algorithms in JavaScript and C; the Assembly panel, once Mythwright
  shows assembly; RISC-V, once moonforge-48's pack is there.
- In Mythwright: assembly from a runner.
- In moonforge-48: weighing LLVM's pack with Clang's front end for RISC-V. And agreeing with this design before either is built:
  moonforge-48 plans to convert the JavaScript courses to Python (its card says ten; `courses/` has nine), where this keeps JavaScript
  as their original and gives them Python versions.
- The README's table *What runs with what*, which said the page alone runs the JavaScript lessons: since 2026-12-23 it says they run in
  the app.

## How it was counted

- Every lesson was read with `partsIn` of `scripts/courses.mjs`, the reader the check uses: its language is the ending of the file its
  `start` block names; it has checks where it has a `tests` block, and lines it must print where it has `expect`. Checks are the calls to
  `check(` in its `tests`. Lines are the lines of its `start`, `answer` and `tests` blocks. This was done by a scratch test run with
  `node --test`, kept in `.bench/`, which is ignored and not part of Moonforge; it and what it printed are attached to the card
  moonforge-59.
- The totals agree with the check itself: `node scripts/courses.mjs check courses/*` ends "404 lessons in 89 parts, 0 wrong, 26 not run:
  nothing here runs their language." The 26 are the 20 WGSL and 6 shader lessons, which a browser runs.
- Runs of the check are counted from what `check` does: one run of each lesson that can be run here (378), and two more of each that
  has checks or lines it must print (376).
- Chance: lessons whose program, answer or tests import `random` (Python), and those that compute a seed (JavaScript), found by a search
  of the same scratch test.
- Spans of the words: what stands between backticks in a lesson's words, and whether it is found as it is in its `start`.
- Words that name a language: Python and JavaScript lessons whose words have the word "Python" or "JavaScript". Checks of time: tests
  that read `time.perf_counter`, `time.time`, `performance.now` or `Date.now`.
- The compilers: `which` on this machine. Their versions could not be read (refused on this seat).
- Mythwright's runners: `extensions/run-blocks/extension.yaml` of Mythwright 0.5.3, the version `checked-with.toml` names.
- What a learner would write again, and how many lessons' functions would step on the processor, are estimates or not known, and say so.
