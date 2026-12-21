# Pluto

It was called Moonforge until 2026-12-21 ([decision 0013](docs/decisions/0013-moonforge-is-called-pluto.md)).

One place to write something, run it, see what happened, and understand why: assembly, GPUs, AI, maths, simulations and
ordinary code.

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
an app over MCP. It sees what you see, can step and point in the app, and what it writes goes in by your press. The server runs a
Mythwright of Pluto's own for that, and starts it only then.

**As an app of its own on Windows**, from Linux beside it (WSL), once moonglass's window is built for Windows
(`moonglass/desktop/build-windows.sh`):

```sh
desktop/windows.sh    # puts it under your programs, with a shortcut in the Start menu; again for a newer version
```

Last checked with moonglass 0.260.0.

## The idea

Every subject is the same loop: write, run, see, check, and read why.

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
