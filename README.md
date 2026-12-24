<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo/lockup-dark.svg">
  <img alt="Moonforge" src="docs/logo/lockup-light.svg" width="360">
</picture>

# Moonforge

Moonforge is an editor for learning the building blocks of today's AI and computing. Each lesson is a few short paragraphs and a program
to change and run. You see what it did, step by step where that helps, and most lessons check whether you got it right. An agent
of yours can sit beside you, see the lesson you have open, and explain it or add to it.

![Moonforge: the projects, a lesson with its code, what it printed, and an agent beside it](docs/pictures/moonforge-still.png)

[A short video of it in use](docs/pictures/moonforge.webm).

It is a first look that runs. [Run it](#run-it) says what you need, and what runs with what.

It had another name and id from 2026-12-21 to 2026-12-22: what was made under them opens as it was ([decision 0019](docs/decisions/0019-the-name-is-moonforge-again.md)).

## What it comes with

A fresh install opens on one workspace, **AI Fundamentals**, with fifteen projects: Assembly, GPUs, Data structures and algorithms, System
design, Machine learning, Neural networks, Language models, Reinforcement learning, LLVM, CUDA, Linear algebra, Probability and
statistics, Calculus and optimisation, Building with AI, and Running models. A fresh start opens Assembly's first lesson. Each lesson is a lab,
and you need to have written small programs before: most are in Python, and the newest in JavaScript.

**Every lesson is a program you run.** There are 404 in the courses, in 89 parts, and 390 of them check whether what you wrote
is right. Where each runs:

| Lessons | In | Where it runs |
|---|---|---|
| 20 | WGSL | in the page, on your own graphics card, through WebGPU |
| 6 | shaders (GLSL) | in the page, drawn with WebGL2 |
| 112 | JavaScript | in the page |
| 242 | Python | in the Mythwright Moonforge carries, behind a wall, with no network |
| 1 | C | the same |
| 7 | LLVM's language | the same, step by step, by a small interpreter of Moonforge's in Python |
| 16 | CUDA | the same: on your NVIDIA card once CUDA is installed, and on the processor until then |

**CUDA's lessons** run on the processor where no CUDA compiler is found, and the output says that it stood in for a card. Where an
NVIDIA driver is, the lesson and the Graphics panel offer *Install CUDA for your graphics card*. One press shows NVIDIA's licence,
then fetches NVIDIA's compiler from NVIDIA, 82.8 MB, and checks every file. The lessons then run on your card, and Remove takes it
away again ([decision 0029](docs/decisions/0029-packs-are-fetched-from-their-maker-at-a-press.md)).

**The Graphics panel** names the graphics card the machine has, as its driver tells the server. It says how busy the card is, what
the page draws with, and whether a CUDA compiler is found.

A short course is a part of the project it belongs to, and a course of several parts is one part with each of them a folder
([decision 0024](docs/decisions/0024-a-course-may-join-a-project-as-one-part.md)). Here they are as paths, in the order to take them.

**Start here: using a model**

1. **Building with AI**: talking to a model (tokens, the window, temperature, cost), evaluating, retrieval, tools and agents, and prompt
   injection and failure modes.
2. **Running models**: making models fast and cheap, and the beginnings of training at scale and serving models.

**Inside a model**

1. **Machine learning**: learning from examples, trees and crowds, and learning without a teacher.
2. **Probability and statistics**, with probability for ML (drawing by chance, scores into chances, surprise, and the loss) as its third
   part. After the first part of Machine learning.
3. **Neural networks**, with backpropagation from scratch as its sixth part: a tiny engine of gradients, and a neuron trained with it.
4. **Language models**, with tokenizers as its fifth part: a small byte-pair encoder, and why models stumble on spelling. Its sixth
   part is four challenges, each needing several parts at once.

Beside them: **Linear algebra**, from vectors to multiplying matrices in tiles, whose first part comes before Language models, and
**Reinforcement learning**: learning by trying.

**Underneath: the machine**

1. **Data structures and algorithms**, from what things cost to dynamic programming.
2. **System design**: numbers first, from one machine to many, where the data lives, failures and whole designs.
3. **Assembly**: a simulated processor, stepped forward and back one instruction at a time, then numbers on a machine and computer
   architecture and memory.
4. **GPUs**: a picture from a few lines, what a graphics card is, thinking in parallel, computing on your own card in the browser, and
   parallel patterns.
5. **CUDA**, from the first kernel to a model that learns on the card, and then writing fast kernels.
6. **LLVM**: the language in the middle of a compiler, and what a compiler does with it.

**Begun, and not whole yet.** Some parts have an outline and their first lessons: Probability and statistics, Calculus and
optimisation, and, as parts of the projects above, information theory, numbers on a machine, computer architecture and memory, parallel
patterns, writing fast kernels, training at scale, and serving models.

Beside AI Fundamentals, **A history of mathematics** comes in a workspace of its own: from counting in sixties to the problems still open
([decision 0022](docs/decisions/0022-the-history-of-mathematics-is-a-workspace-of-its-own.md)).

The newest courses were written by agents and read by a council of reviewing agents, which sent each back with what was wrong before
it went in. A lesson still counts as done only once somebody who is learning has read it.

Courses are Markdown files in [courses/](courses/), and `node scripts/courses.mjs check courses/*` holds every name to the convention
([decision 0016](docs/decisions/0016-names-follow-one-convention.md)) and runs every lesson as it begins and with its answer. A lesson
whose language is not on the machine is not run, and the check says how many those were.

AI Fundamentals keeps changing, and what you change of it stays yours. When a newer version comes, a lesson only it changed is taken as it
is, and one only you changed stays as you left it. One you both changed keeps yours, and says an update is available, with Compare,
Keep mine and Take theirs. A new lesson is marked new, and one that ships no longer goes, unless you changed it
([decision 0015](docs/decisions/0015-what-ships-and-what-a-person-changed-are-two-layers.md)).

You can make workspaces of your own and switch between them at the top left. A folder `moonforge-…` beside this one, with a `courses/`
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
| Building it | Linux, or Windows with Linux beside it (WSL). [Node](https://nodejs.org) 24 and [Rust](https://www.rust-lang.org) 1.95 or newer. [moonglass](https://github.com/MythwrightAI/moonglass) in a folder `moonglass` beside this one, with `npm ci` run in it. |
| The lessons that are programs, which is most of them | **bubblewrap** (`bwrap`), which holds the wall a program runs behind. **Python 3**, for the Python lessons and LLVM's. **A C and C++ compiler** (`gcc` and `g++`), for C's lessons and CUDA's. And [Mythwright](https://github.com/MythwrightAI/mythwright) on the machine that builds it: the build puts a copy inside Moonforge, and nothing else ever looks for one. |
| CUDA's lessons on your own graphics card | **An NVIDIA driver.** Then a CUDA lesson offers *Install CUDA for your graphics card*: one press fetches NVIDIA's compiler from NVIDIA, 82.8 MB, once you accept NVIDIA's licence ([decision 0029](docs/decisions/0029-packs-are-fetched-from-their-maker-at-a-press.md)). It needs `curl`, `tar` and `xz`. A `nvcc` of your own on the path is used too. Without either they run on the processor, and say so. |

Each of these is the system's own, and Moonforge installs none of them. It downloads nothing by itself either: its server is built
without the network, so what it is built from is fetched once, by your own word. Then it is built and opened:

```sh
cargo fetch --manifest-path server/Cargo.toml   # once
./moonforge open      # builds it, starts it, and prints a link that opens it once
./moonforge stop
```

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

**The page alone** is one file, which opens in a browser by itself, with no server:

```sh
node ../moonglass/scripts/panel.mjs page src --out dist/index.html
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
| The page alone | The lessons that are in the page itself: Assembly's four labs (two on the simulated processor, and two pictures from shaders), the first two parts of GPUs, 13 lessons of shaders, and the 112 lessons written in JavaScript. What you write is kept by the browser. |
| The app | All of the above, and every course to read. The other 26 lessons of GPUs run in the page too, on your own graphics card. What you make is kept on your disk. An agent beside you, on an agent program you have. |
| The app, and what still needs installing | The 266 lessons that are programs: 242 in Python, and the rest in C, CUDA and LLVM's language. Each is run behind the wall of the Mythwright Moonforge carries, with no network. A program whose language has no tool here is not run, and says why. |

The Mythwright it carries is started only when a program is first run or an agent first asked for, with its data in Moonforge's own
folder, and stopped with Moonforge. `./moonforge engine` says which it is. Where it is missing the install is not whole: the app says
so (error 2001, in [docs/errors.md](docs/errors.md)), and the rest goes on.

Nothing of another Mythwright on your machine is looked for or asked. To have one you run used in its place, connect it yourself:

```sh
./moonforge connect http://127.0.0.1:7700   # your own mw makes a key there, of what Moonforge needs alone
./moonforge connect --off                   # the one Moonforge carries again
```

**Its tests**, with moonglass beside this folder:

```sh
node --test "src/**/*.test.ts" "scripts/*.test.mjs"        # the page's, and the courses'
cargo test --offline --manifest-path server/Cargo.toml     # the server's
node scripts/courses.mjs check courses/*                   # every name, and every lesson
```

Last checked with moonglass 0.260.0, and with the Mythwright `checked-with.toml` names.

## How it is laid out

**A workspace** is at the top right: AI Fundamentals, as it comes. It holds **projects**, such as Assembly and GPUs, which stand in the
Projects tree, and a project is divided into **parts**. Each part has its own code, its own place in the labs and its own
conversation ([decision 0012](docs/decisions/0012-a-workspace-holds-projects-and-a-project-its-parts.md)).

A part is a tree: folders, lessons, code, simulations and its conversation. Whatever the editor shows is something of it
([decision 0005](docs/decisions/0005-a-project-is-a-tree-and-all-that-is-seen-is-of-it.md)).

**Search and Add project** are under the Projects tab. Search narrows the tree to the names that match, with where each sits.

**With an agent beside you**: press **Ask**. *Run one for me* offers the agents' programs found on your machine, and only those
that start signed in as you, looked for afresh at each start
([decision 0028](docs/decisions/0028-agents-programs-are-found-each-start-and-offered-once-signed-in.md)). Or connect your own: by a
few lines pasted to it, or from an app over MCP, which connects by an address and a secret alone
([decision 0025](docs/decisions/0025-an-app-connects-over-mcp-by-an-address.md)).

It sees the lesson you have open, explains it, and can add to it. It can do in the app whatever you can, from writing code and
lessons to running and checking them ([docs/acts.md](docs/acts.md)). What it does is done at once, and you can undo it; turn off
*The agent changes things without asking* in Settings, and it asks you first. The server runs a Mythwright of Moonforge's own for
that, and starts it only then. Moonforge sends nothing anywhere by itself: an agent's program talks to its own service, as it
does anywhere else.

**Simulations it makes**: ask for one, and it opens beside your work. One of something that steps, such as a process or an algorithm, is
written to moonglass's simulation contract and played by its player: play, step on and back, a seed that plays the same run again, its
parameters and its measures charted. A picture is a page of its own, played on, paused and stepped
([decision 0027](docs/decisions/0027-a-simulation-that-steps-is-written-to-moonglass-s-contract.md)).

**Its look** is chosen in Settings: light or dark, or as your computer is set, a background, and how much moves.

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
- [docs/decisions/](docs/decisions/README.md): what was decided, and why.
- [AGENTS.md](AGENTS.md): how to work on it.

## Licence

Dual-licensed under either of

- the MIT licence ([LICENSE-MIT](LICENSE-MIT)), or
- the Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE)),

at your option.

What a built Moonforge carries of other people's work, and the names in its lessons that belong to others, are in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
