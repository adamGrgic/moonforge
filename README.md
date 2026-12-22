# Pluto

Pluto is an editor for learning the building blocks of today's AI and computing. Each lesson is a few short paragraphs and a program
to change and run. You see what it did, step by step where that helps, and the lesson checks whether you got it right.

It had another name until 2026-12-21, and another id until 2026-12-22: what was made under them opens as it was ([decision 0017](docs/decisions/0017-its-id-is-pluto-too.md)).

## What it comes with

A fresh install opens on one workspace, **Learning**, with these courses in it:

- **Assembly**: a simulated processor, stepped forward and back one instruction at a time.
- **GPUs**: what a graphics card is, thinking in parallel, and computing on your own card in the browser.
- **Data structures and algorithms**, from what things cost to dynamic programming.
- **System design**: numbers first, from one machine to many, where the data lives, failures and whole designs.
- **Machine learning**: learning from examples, trees and crowds, and learning without a teacher.
- **Neural networks**: a neuron, how it learns, seeing, and memory.
- **Language models**: what comes next, inside a transformer, and running one fast.
- **Reinforcement learning**: learning by trying.
- **LLVM**: the language in the middle of a compiler, and what a compiler does with it.
- **Linear algebra**, from vectors to multiplying matrices in tiles.
- **A history of mathematics**, from counting in sixties to the problems still open.
- **CUDA**, from the first kernel to a model that learns on the card.

Where a course needs a tool that is not installed, such as a CUDA compiler, a small stand-in runs its lessons on the processor. The
output says which of the two ran it. Courses are Markdown files in [courses/](courses/), and `node scripts/courses.mjs check courses/*`
holds every name to the convention ([decision 0016](docs/decisions/0016-names-follow-one-convention.md)) and runs every lesson as it begins
and with its answer.

Learning keeps changing, and what you change of it stays yours. When a newer version comes, a lesson only it changed is taken as it
is, and one only you changed stays as you left it. One you both changed keeps yours, and says an update is available, with Compare,
Keep mine and Take theirs. A new lesson is marked new, and one that ships no longer goes, unless you changed it
([decision 0015](docs/decisions/0015-what-ships-and-what-a-person-changed-are-two-layers.md)).

You can make workspaces of your own and switch between them at the top left. A folder `pluto-…` beside this one, with a `courses/`
folder in it, is a package: each of its courses comes as a workspace of its own
([decision 0014](docs/decisions/0014-it-comes-with-learning-and-packages-are-workspaces.md)). rocketfactory's labs are such a package,
and do not come with this repository.

![A drawing of the assembly lab: the lesson, the code, the registers and a tutor](docs/pictures/bench.png)

**This is the first drawing.** On the branch `prototype` there is a first look that runs: three labs, a simulated processor
and a live shader.

![The prototype: the assembly lab in moonlight on still water](docs/pictures/prototype.png)

With moonglass beside this folder and its `npm ci` done:

```sh
node --test src/*.test.ts                                              # its tests
node ../moonglass/scripts/panel.mjs page src --out dist/index.html    # one page, which opens by itself
```

**The app itself** is its page and a small server of its own in Rust (`server/`), which keeps what you make and runs without
any agent:

```sh
./pluto open      # starts it, and prints a link that opens it once
./pluto stop
```

**A workspace** is at the top left: Learning, as it comes. It holds **projects**, such as Assembly and GPUs, which stand in the
Projects tree, and a project is divided into **parts**. Each part has its own code, its own place in the labs and its own
conversation ([decision 0012](docs/decisions/0012-a-workspace-holds-projects-and-a-project-its-parts.md)).

A part is a tree: folders, lessons, code, simulations and its conversation. Whatever the editor shows is something of it
([decision 0005](docs/decisions/0005-a-project-is-a-tree-and-all-that-is-seen-is-of-it.md)).

**With an agent beside you**: press **Ask**. Have one started for you, or connect your own: by a few lines pasted to it, or from
an app over MCP. It sees what you see and can do in the app whatever you can, from writing code and lessons to running and checking
them ([docs/acts.md](docs/acts.md)). What it writes is shown to you and goes in by your press, and it asks before it deletes or renames
anything. The server runs a Mythwright of Pluto's own for that, and starts it only then.

**As an app of its own on Windows**, from Linux beside it (WSL), once moonglass's window is built for Windows
(`moonglass/desktop/build-windows.sh`):

```sh
desktop/windows.sh    # puts it under your programs, with a shortcut in the Start menu; again for a newer version
```

Last checked with moonglass 0.260.0.

## The idea

Every subject is the same loop: write, run, see, check, and read why. One place to do that, for assembly, GPUs, AI, maths,
simulations and ordinary code.

- **A lab** is a folder: a lesson, some code to start from, tests, and a view. Anybody can write one.
- **A runner** is what runs the code. Each is a package of its own, so Pluto itself names no company and no tool.
- **What is hard to see is made slow enough to see.** A simulated processor goes forward and back one step at a time, and
  nothing in it can break your computer.

## What it stands on

| | What it does here |
|---|---|
| [moonglass](https://github.com/MythwrightAI/moonglass) | draws everything you see |
| [Mythwright](https://github.com/MythwrightAI/mythwright) | keeps lessons, notes, quizzes and progress, and the channel where you ask the tutor |
| [rocketfactory](https://github.com/MythwrightAI/rocketfactory) | does the heavy computing |

Pluto writes only what none of them has, and follows the newest released version of all three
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
