<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo/lockup-dark.svg">
  <img alt="Moonforge" src="docs/logo/lockup-light.svg" width="360">
</picture>

# Moonforge

Moonforge is an editor for learning the building blocks of today's AI and computing. Each lesson is a few short paragraphs and a program
to change and run. You see what it did, step by step where that helps, and most lessons check whether you got it right. An agent
of yours can sit beside you, see the lesson you have open, and explain it or add to it.

![Moonforge: a lesson with its code, its registers, and an agent beside it answering step by step](docs/pictures/moonforge-still.png)

[A short video of it in use](docs/pictures/moonforge.webm).

It is a first look that runs. [Run it](#run-it) says what you need, and what runs with what.

It had another name and id from 2026-12-21 to 2026-12-22: what was made under them opens as it was ([decision 0019](docs/decisions/0019-the-name-is-moonforge-again.md)).

## What it comes with

A fresh install opens on one workspace, **AI Fundamentals**, with eighteen projects: Assembly, GPUs, Data structures and algorithms,
Search and reasoning, System design, Machine learning, Neural networks, Language models, Reinforcement learning, LLVM, CUDA, Linear
algebra, Probability and statistics, Calculus and optimisation, The papers that led to language models, Building with AI, Reading an
ML paper, and Running models. A fresh start opens Assembly's first lesson. A workspace still called Learning, its name before, is
renamed once; one you named yourself is left as it is.

Each lesson is a lab, and you need to have written small programs before: most are in Python.

**Every lesson is a program you run.** There are 494 in the courses, in 108 parts, and 480 of them check whether what you wrote
is right. Most go on past their first exercise, in 627 further steps, and 33 open with a worked example. Where each runs:

| Lessons | In | Where it runs |
|---|---|---|
| 20 | WGSL | in the page, on your own graphics card, through WebGPU |
| 6 | shaders (GLSL) | in the page, drawn with WebGL2 |
| 443 | Python | in the Mythwright Moonforge carries, behind a wall, with no network; or in the page, [where the build was given Python's files](#python-in-the-page) |
| 1 | C | in the Mythwright Moonforge carries, behind that wall |
| 7 | LLVM's language | where Python runs, in the page or behind that wall, step by step, by a small interpreter of Moonforge's in Python |
| 17 | CUDA | in the page, which stands in for a graphics card, with nothing installed; on your NVIDIA card once CUDA is installed |

Beside the courses, the app's own 17 lessons run in the page: Assembly's two labs on a simulated processor, and GPUs' first four
parts, in shaders. A shader's steps are checked by what its picture shows at a few points: lit, dark or a colour, at a given time.

**CUDA's lessons** run in the page where no CUDA compiler is found, and the output says that it stood in for a card. Where an
NVIDIA driver is, a line under a CUDA lesson's cell offers *Install CUDA for your graphics card*, and so does the Graphics panel. One
press shows NVIDIA's licence, then fetches NVIDIA's compiler from NVIDIA, 82.8 MB, and checks every file. The lessons then run on
your card, and Remove takes it away again ([decision 0029](docs/decisions/0029-packs-are-fetched-from-their-maker-at-a-press.md)).

**The Graphics panel**, under the gear's Widgets, names the graphics card the machine has, as its driver tells the server. It says how
busy the card is, what the page draws with, and whether a CUDA compiler is found.

A short course is a part of the project it belongs to, and a course of several parts is one part with each of them a folder
([decision 0024](docs/decisions/0024-a-course-may-join-a-project-as-one-part.md)). Here they are as paths, in the order to take them.

**Start here: using a model**

1. **Building with AI**: talking to a model (tokens, the window, temperature, cost), evaluating, retrieval, tools and agents, and prompt
   injection and failure modes.
2. **Running models**: making models fast and cheap, and the beginnings of training at scale and serving models.

**Inside a model**

1. **Machine learning**: learning from examples, trees and crowds, learning without a teacher, and more ways to learn (the perceptron,
   the widest road, kernels, and ways to hold a model back).
2. **Probability and statistics**, with probability for ML (drawing by chance, scores into chances, surprise, and the loss) as its third
   part, and reasoning under uncertainty (nets of causes, chains, PageRank and hidden Markov models) as its fourth. After the first part
   of Machine learning.
3. **Neural networks**, with backpropagation from scratch as its sixth part: a tiny engine of gradients, and a neuron trained with it.
4. **Language models**, with tokenizers as its fifth part: a small byte-pair encoder, and why models stumble on spelling. Its sixth
   part is four challenges, each needing several parts at once. Its seventh is what came before neural language models: counts of
   words, bags of words, naive Bayes, and a grammar parsed by a chart.
5. **The papers that led to language models**: sixteen lessons, from Shannon's measure of information in 1948 to attention computed in
   tiles in 2022, each with a paper or two and its idea rebuilt small. After Neural networks and Language models, with some Linear
   algebra; one lesson is in CUDA. What was checked against the papers, and what was not, is in [its own list](courses/20-papers/README.md).

**Reading an ML paper** can be taken at any point, and needs no other course first: a paper's point in twenty minutes, whether it is
true, and its idea tried small. Its papers are made up, and so is every number in them.

Beside them: **Linear algebra**, from vectors to multiplying matrices in tiles, whose first part comes before Language models;
**Reinforcement learning**: learning by trying; **Search and reasoning**: search from a problem's four parts to A\*, games, and
knowledge and logic; and **Calculus and optimisation**: slopes, and searching for the best, from hill climbing to constraints.

**Underneath: the machine**

1. **Data structures and algorithms**, from what things cost to dynamic programming, then further on, and five challenges.
2. **System design**: numbers first, from one machine to many, where the data lives, failures and whole designs.
3. **Assembly**: why it matters for AI, then a simulated processor, stepped forward and back one instruction at a time, then numbers
   on a machine and computer architecture and memory.
4. **GPUs**: two lessons that draw, a picture from a few lines and the moon on the water. Then what a GPU is, thinking in parallel,
   computing without pictures, building blocks, what your card is really like, light and depth, as far as it goes, and parallel
   patterns.
5. **CUDA**, from the first kernel to a model that learns on the card, and then writing fast kernels.
6. **LLVM**: the language in the middle of a compiler, and what a compiler does with it.

**Begun, and not whole yet.** Some parts have an outline and their first lessons: Probability and statistics, Calculus and
optimisation, and, as parts of the projects above, information theory, numbers on a machine, computer architecture and memory, parallel
patterns, writing fast kernels, training at scale, and serving models.

Beside AI Fundamentals, **A history of mathematics** comes in a workspace of its own: from counting in sixties to the problems still open
([decision 0022](docs/decisions/0022-the-history-of-mathematics-is-a-workspace-of-its-own.md)).

The newest courses were written by agents and read by a council of reviewing agents, which sent each back with what was wrong before
it went in. A lesson still counts as done only once somebody who is learning has read it.

Courses are Markdown files in [courses/](courses/), and `node scripts/courses.mjs check courses/*` runs every lesson as it begins and
with its answer, and warns of a name that strays from the convention, in a course or among the app's own lessons ([decision 0016](docs/decisions/0016-names-follow-one-convention.md),
a guide since [0037](docs/decisions/0037-names-follow-a-guide-and-no-rule.md)) without failing for it. A lesson
whose language is not on the machine is not run, and the check says how many those were. A lesson in WGSL is run there by a reader of the
language (`scripts/wgsl.mjs`) and not on a graphics card, and the check says so. In the page, WGSL runs on the card alone.

AI Fundamentals keeps changing, and what you change of it stays yours. When a newer version comes, a lesson only it changed is taken as it
is, and one only you changed stays as you left it. One you both changed keeps yours, and says an update is available, with Compare,
Keep mine and Take theirs. Only the lines that say what a program is run with (`//! a = 1..16`) are taken in yours too, unless you
changed them. A new lesson is marked new, and one that ships no longer goes, unless you changed it
([decision 0015](docs/decisions/0015-what-ships-and-what-a-person-changed-are-two-layers.md)). A lesson you moved to a part of your own is
brought up to date there too, as long as nothing in it is yours
([decision 0040](docs/decisions/0040-a-lesson-is-brought-up-where-the-person-put-it.md)). Where you moved a whole course so, its new lessons
are offered in one line at the end of that part, and go in only when you press Put them in. After Not now they are in the part's menu,
under New lessons… ([decision 0041](docs/decisions/0041-a-new-lesson-is-offered-where-the-person-put-its-course.md)).

What you or the agent deleted can be put back later too: **Deleted…** in the Project menu lists the last fifty things, and each goes back
where it was, with its words. Nothing you made since is changed
([decision 0042](docs/decisions/0042-the-last-fifty-things-deleted-can-be-put-back.md)). Where another window, or a command, deletes what
you have open, a notice says so and stays, and its **Put it back** opens it again as you left it, with the keyboard where you were writing.

You can make workspaces of your own and switch between them at the top right. A folder `moonforge-…` beside this one, with a `courses/`
folder in it, is a package: each of its courses comes as a workspace of its own
([decision 0014](docs/decisions/0014-it-comes-with-learning-and-packages-are-workspaces.md)). rocketfactory's labs are such a package,
and do not come with this repository.

## Run it

Today Moonforge is built from its source, on Linux or on Windows with Linux beside it (WSL). There is no download of it yet, and no
copy of it on the web.

**Next: a single download**, with nothing else to install. Every lesson would run in the page, Python among them, and LLVM's own
tools and CUDA on your card would be packs of one press each. It is a design, not built yet
([docs/one-download.md](docs/one-download.md), [decision 0032](docs/decisions/0032-every-lesson-runs-in-the-page.md), proposed).

**What to install, to build and run it today**

| For | You need |
|---|---|
| Building it | Linux, or Windows with Linux beside it (WSL). [Node](https://nodejs.org) 24 and [Rust](https://www.rust-lang.org) 1.95 or newer. [moonglass](https://github.com/MythwrightAI/moonglass) 0.390.0 or newer in a folder `moonglass` beside this one, with `npm ci` run in it. |
| The lessons that are programs, which is most of them | **bubblewrap** (`bwrap`), which holds the wall a program runs behind. **Python 3**, for the Python lessons and LLVM's. **A C and C++ compiler** (`gcc` and `g++`), for C's lessons, and for a CUDA program with C++ in it that the page does not know. And [Mythwright](https://github.com/MythwrightAI/mythwright) on the machine that builds it: the build puts a copy inside Moonforge, and nothing else ever looks for one. |
| CUDA's lessons on your own graphics card | **An NVIDIA driver.** Then a CUDA lesson offers *Install CUDA for your graphics card*: one press fetches NVIDIA's compiler from NVIDIA, 82.8 MB, once you accept NVIDIA's licence ([decision 0029](docs/decisions/0029-packs-are-fetched-from-their-maker-at-a-press.md)). It needs `curl`, `tar` and `xz`. A `nvcc` of your own on the path is used too. Without either they run in the page, and say so. |

Each of these is the system's own, and Moonforge installs none of them. It downloads nothing by itself either: its server is built
without the network, so what it is built from is fetched once, by your own word. Then it is built and opened:

```sh
cargo fetch --manifest-path server/Cargo.toml   # once
./moonforge open      # builds it, starts it, and prints a link that opens it once
./moonforge stop
```

With a second checkout, a build from it does not replace the Moonforge you use: it stops and says so, unless you add
`--replace`. `MOONFORGE_COPY=trial ./moonforge open` tries it beside yours.
From there `do`, `stop`, `connect`, `reach add` and `reach remove` are refused too, and change nothing of yours, unless
`MOONFORGE_DATA` names your folder.

<a id="python-in-the-page"></a>**Python in the page.** A build that is given the four files of Pyodide runs Python in the page, in a frame that reaches
nothing, and nobody is asked first. Fetch them yourself, put them in a folder `python`, and name the folder that one is in, once:

```sh
MOONFORGE_RUNNERS_FROM=/where/it/is ./moonforge open
```

[runner.toml](runners/python/runner.toml) says which files, from where, and their sizes and sums, which the build holds them to. It keeps them, so a
later build needs no folder named. Without them Python runs as in the table above. A program in the page may take 512 MB of memory and ten
seconds. This is new. It was tried in Chromium 149 on Linux, without a window on the desktop, and in no other browser yet
([docs/one-download.md](docs/one-download.md#how-python-starts-in-it)).

**The app** is its page and a small server of its own in Rust (`server/`), which keeps what you make and runs without any agent.

**The Mythwright inside it** runs your programs behind a wall, and the agent you ask
([decision 0023](docs/decisions/0023-it-carries-a-mythwright-of-its-own.md)). The build takes it, at the version `checked-with.toml`
names, from Mythwright's package for your system (named by `MOONFORGE_ENGINE_FROM`), or from a Mythwright installed on the machine
that builds it. Where the build finds neither, it says so and goes on: everything but the programs and the agent works, and those
say error 2001.

**From the command line**, you or an agent of yours can do in your workspace what the agent in the Ask panel does: make, rename, move
and delete what is in it, and tidy its names. Each change goes through the app's server, so a window that is open shows it at once,
and it can be undone there ([decision 0021](docs/decisions/0021-an-agent-changes-the-workspace-at-once-from-the-page-or-the-command-line.md)):

```sh
./moonforge do acts                 # what it does, and what each takes
./moonforge do tree                 # every workspace, project, part and folder, with its id
./moonforge do --dry tidy           # what Tidy names would rename, and nothing written
./moonforge do tidy                 # every rename Tidy names offers, or only=KEY
./moonforge do move id=ID into=top  # a lesson, a folder or a file to the top of its part
```

**On another device of yours**, such as a phone, Moonforge opens through a private network of your own that serves this machine's
port to your devices over https. It answers only at names you list on this machine
([decision 0036](docs/decisions/0036-it-answers-at-names-the-person-lists.md)), and none is listed until you add one:

```sh
./moonforge reach add my-computer.example.net:8443   # the name your network serves it at, with its port
./moonforge open --link --at my-computer.example.net:8443
```

The second prints a link that signs that device in once, within ten minutes. A phone has no command line, so you, or an agent at
this machine's, make the link here and send it to the phone. `./moonforge reach list` says what is listed, and
`./moonforge reach remove NAME` takes a name off.

**The page alone** is one file, which opens in a browser by itself, with no server. A second file beside it runs JavaScript programs:

```sh
node ../moonglass/scripts/panel.mjs page src --out dist/index.html
node scripts/runner.mjs dist/runner.html
```

**As an app of its own on Windows**, from Linux beside it (WSL), once moonglass's window is built for Windows
(`moonglass/desktop/build-windows.sh`):

```sh
desktop/windows.sh    # puts it under your programs, with a shortcut in the Start menu; again for a newer version
```

It carries the Mythwright the build carried, so that Windows needs nothing more than Linux beside it and what still needs installing.

**What runs with what**

| You have | What runs |
|---|---|
| The page alone | The app's own lessons, which are in the page itself: Assembly's two labs on the simulated processor, and GPUs' first four parts, its two lessons that draw and 13 lessons of shaders. No course comes with the page alone. What you write is kept by the browser. A JavaScript program of your own runs too, with `runner.html` beside the page. |
| The app | All of the above, and every course to read. The other 26 lessons of GPUs run in the page too, on your own graphics card. What you make is kept on your disk. An agent beside you, on an agent program you have. |
| The app, and what still needs installing | The 468 lessons that are programs: 443 in Python, and the rest in C, CUDA and LLVM's language. CUDA's run in the page with nothing installed, and so do Python's and LLVM's where the build was given Python's files. Each of the others is run behind the wall of the Mythwright Moonforge carries, with no network. A program whose language has no tool here is not run, and says why. |

The Mythwright it carries is started only when a program is first run or an agent first asked for, with its data in Moonforge's own
folder. It ends with Moonforge's server, however that ends
([decision 0030](docs/decisions/0030-the-mythwright-it-carries-ends-with-its-server.md), proposed). `./moonforge engine` says which
it is. Where it is missing the install is not whole: the app says so (error 2001, in [docs/errors.md](docs/errors.md)), and the rest
goes on.

Nothing of another Mythwright on your machine is looked for or asked. To have one you run used in its place, connect it yourself:

```sh
./moonforge connect http://127.0.0.1:7700   # your own mw makes a key there, of what Moonforge needs alone
./moonforge connect --off                   # the one Moonforge carries again
```

**Whether all is well** is one command, with moonglass beside this folder. It says a line for each step and ends in a plain yes or
no. A step that cannot run, for want of moonglass, its compiler, the server or `cargo`, is said as not run, and never as passed. It
exits with 0 only where every step it ran passed:

```sh
node scripts/check.mjs            # all of it
node scripts/check.mjs --fast     # all but the courses and the server's tests, in under a minute
node scripts/check.mjs --only private
```

Its steps, each of which can be run alone with `--only` and its name:

```sh
node --test "src/**/*.test.ts" "scripts/*.test.mjs"        # tests: the page's, and the courses'
cargo test --offline --manifest-path server/Cargo.toml     # server: the server's
node scripts/courses.mjs check courses/*                   # courses: every lesson; a name that strays is a warning
```

- **types**: no error of types in this repository's own files, held to moonglass's own settings (`tsconfig.types.json`), by the compiler in
  `../moonglass/node_modules`, which `npm ci` in `../moonglass` puts there, or in the `node_modules` folder `MOONGLASS_NODE_MODULES`
  names. An error in moonglass's files is counted apart, and fails nothing here.
- **private**: no home folder's path, no email but a no-reply address, and nothing shaped like a key, in any file git keeps.
- **tools**: no company or tool named in the app's own code (`src/`, `server/src/` and `desktop/`), by a short list in the script.
  Its tests are left out, since they name them to hold them out, and each exception stands in the script with its reason.
- **decisions**: every decision has the template's parts and a status, and its row in the index says the same.

Among the others a step says the first 20 things it found and how many more; `--only` with its name says them all.

Last checked with moonglass 0.390.0, and with the Mythwright `checked-with.toml` names.

## How it is laid out

**A workspace** is at the top right: AI Fundamentals, as it comes. It holds **projects**, such as Assembly and GPUs, which stand in the
index at the left, and a project is divided into **parts**. Each part has its own code, its own place in the labs and its own
conversation ([decision 0012](docs/decisions/0012-a-workspace-holds-projects-and-a-project-its-parts.md)).

A part is a tree: folders, lessons, code, simulations and its conversation. Whatever the editor shows is something of it
([decision 0005](docs/decisions/0005-a-project-is-a-tree-and-all-that-is-seen-is-of-it.md)).

**The page.** A lesson is one page. On the left is the index: the project's parts and lessons, with each lesson's cells folded
under it. A cell turns green once it is done, and the one you are at has a yellow dot. A program that is a cell of no lesson, as one put
in a part of your own, has a line of its own there, with no dot. So has a simulation the agent made, once you opened it, and an output
you kept, where its file is not beside it. While one of these is in front, the lesson its tab holds has no yellow dot. In the middle is
the notebook. On the right, flush with the page, is what the cell in focus comes to: the run's output, the registers and memory, or the
picture, with Full screen under it. Where the two do not fit side by side, as with Ask open in a small window, it is under the
notebook, two fifths of the height at most, and scrolls by itself. Ctrl+\\ folds the index away and back.

**Tabs** run along the top, as in a browser. Each holds a lesson of its own, kept with where it was scrolled across a reload, and +
opens another. At the top right are the workspace, Ask, Open in another window, and the gear, with the menus under it: Project,
Lesson, Run, View, Widgets and Help. The panels it had before the page are a press away: *Lesson as one page*, in View, turns
the page off and on. A workspace chosen opens at the lesson last open in it, whatever is in front: in the tab that holds that lesson,
else in the tab last in front. Coming back finds that tab's lesson there again, where it was scrolled. In a workspace with nothing in it
the tab says *Nothing here yet*, and keeps its lesson to come back to.

**On a phone** the page is one column, upright or on its side. The notebook fills the screen, and the button at the top left
puts the index out as a drawer; choosing a lesson in it puts it back. A bar along the foot goes between the Lesson, its Output
(the output, registers or picture) and Ask. A lesson chosen in the index, or a tab chosen in the row, is seen at once, also from
Output and Ask. Only the tab in front shows; ⌄ beside it lists the others. Rows are a finger tall.

**Search and Add project** stand at the head of the index. Search narrows the tree to the names that match, with where each sits.
The index is headed by the project open, and its chevron, or Backspace, goes up to the workspace's projects.

**A lesson** is cells of text and of code. Run under a code cell, or Ctrl+Enter, runs it, and its output is shown only once it has
run; an assembly cell is stepped from its own playhead. A lesson goes on in steps, each a code cell with its own Check my answer
(Ctrl+Shift+Enter). A right answer offers *Next step*, or *Next lesson* at the lesson's end, with the keyboard on it.

Some lessons open with a worked example, a program to run that nobody judges, and close with a cell of words. An *In practice*
aside says where an idea is met in real work. A text cell may also show a diagram, a table seen as a chart, a simulation that plays
in place, or a figure.

**Its words are yours to write.** Edit, over a text cell, opens its words. What you type is kept as you type it, and is there after
another lesson or a reload, with a line that says it is not in the lesson yet. Done, or Ctrl+Enter, puts it in, and Escape puts the
words back as they were. A text that met a newer one in the same place is kept as a draft. *See it* shows the two side by side, to
put the draft in or throw it away. *Open as a file*, by the lesson's title, opens its Markdown in a tab: it is the same text.

**With an agent beside you**: press **Ask**, or Alt+A, and it slides in from the right. While nothing is asked yet, it offers a few
things to ask about the cell in focus. Over its input are two pickers: the agent, and the model it runs on, named as it runs.

*Run one for me* offers the agents' programs found on your machine, and only those that start signed in as you, looked for afresh at
each start ([decision 0028](docs/decisions/0028-agents-programs-are-found-each-start-and-offered-once-signed-in.md)). Or connect your
own: by a few lines pasted to it, or from an app over MCP. Moonforge's server answers MCP over HTTP at an address of its own, with a
secret one press makes and Disconnect ends ([decision 0025](docs/decisions/0025-an-app-connects-over-mcp-by-an-address.md)).

It sees the lesson you have open, explains it, and can add to it. It can do in the app whatever you can, from writing code and
lessons to running and checking them ([docs/acts.md](docs/acts.md)). What it does is done at once, and you can undo it; turn off
*The agent changes things without asking* in Settings, and it asks you first. The server runs a Mythwright of Moonforge's own for
that, and starts it only then. Moonforge sends nothing anywhere by itself: an agent's program talks to its own service, as it
does anywhere else.

**Simulations it makes**: ask for one, and it opens beside your work. One of something that steps, such as a process or an algorithm, is
written to moonglass's simulation contract and played by its player: play, step on and back, a seed that plays the same run again, its
parameters and its measures charted. A picture is a page of its own, played on, paused and stepped
([decision 0027](docs/decisions/0027-a-simulation-that-steps-is-written-to-moonglass-s-contract.md)).

**Its look** is chosen in Settings, in View or by Ctrl+,: light or dark, or as your computer is set, a background, and how much moves.

## The idea

Every subject is the same loop: write, run, see, check, and read why. One place to do that, for assembly, GPUs, AI, maths,
simulations and ordinary code.

![A drawing of the assembly lab: the lesson, the code, the registers and a tutor](docs/pictures/bench.png)

**This is a drawing**, the first, from before any of it ran.

- **A lab** is a folder: a lesson, some code to start from, tests, and a view. Anybody can write one.
- **A runner** is what runs the code. Each is a package of its own, so Moonforge itself names no company and no tool.
- **What is hard to see is made slow enough to see.** A simulated processor goes forward and back one step at a time, and
  nothing in it can break your computer.

## What it stands on

| | What it does here |
|---|---|
| [moonglass](https://github.com/MythwrightAI/moonglass) | draws everything you see |
| [Mythwright](https://github.com/MythwrightAI/mythwright) | runs your programs behind a wall, and the agent you ask: a copy of its own comes inside Moonforge |
| [rocketfactory](https://github.com/MythwrightAI/rocketfactory) | its engine runs recipes in the page, where it is built beside this folder |

Moonforge writes only what none of them has, and follows the newest released version of all three
([decision 0002](docs/decisions/0002-the-newest-of-the-three-it-stands-on.md)).

## Where next

- [docs/plan.md](docs/plan.md): what is built, in which order, and when each part counts as done.
- Designs not built yet: [one download](docs/one-download.md), with every lesson in the page; [a lesson's program in several
  languages](docs/languages.md).
- Being tried: [a factory whose lessons build its AI](docs/factory.md), a workspace that comes in a package of its own.
- [docs/decisions/](docs/decisions/README.md): what was decided, and why.
- [AGENTS.md](AGENTS.md): how to work on it.

## Licence

Dual-licensed under either of

- the MIT licence ([LICENSE-MIT](LICENSE-MIT)), or
- the Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE)),

at your option.

What a built Moonforge carries of other people's work, and the names in its lessons that belong to others, are in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
