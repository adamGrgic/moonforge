# 0023: It carries a Mythwright of its own, and needs none installed

## Status

accepted, superseded in part by [0030](0030-the-mythwright-it-carries-ends-with-its-server.md) (proposed)

## Date

2026-12-22

## Context

Moonforge is meant to be downloaded and used as a learning tool. Its programs and its agent run in Mythwright
([0010](0010-programs-are-run-by-mythwright-or-by-the-page.md)), in one of Moonforge's own with a folder of its own
([0004](0004-a-server-of-the-apps-own.md)). Its program was looked for where Mythwright installs itself, so a person had to install
Mythwright first, and without it the app said "install it" (error 2001). The owner, 2026-12-22: "yes on mythwright being an engine
for moonforge, set it up like you would for argofab essentially."

ArgoFab settled the same question in its decisions 0044 (a Mythwright of its own inside it, which needs no key of the person's),
0048 (the engine a release carries, and the version it was tested with) and 0050 (the package carries what it runs). This follows
them, for an app that is built from its checkout and runs in Linux beside Windows.

## Decision

- **Moonforge carries a Mythwright program of its own.** `./moonforge build` carries it into `dist/mythwright/`, and the server's start
  puts it beside the server, in `mythwright/` of Moonforge's data folder. That is what `desktop/windows.sh` installs, so the app on
  Windows needs no Mythwright installed.
- **What is carried**: the program, named `moonforge-engine` so that it is listed under Moonforge's name; its packages
  (`extensions/`, with the one that runs code behind the wall); the line of its revision; its licences and notices where they are given.
  Its client, its window and its pages of how to install it are left. The program is stripped of what only a debugger reads.
- **Where it comes from**: Mythwright's package for the system (`MOONFORGE_ENGINE_FROM`, made with `cargo xtask package --no-window`),
  else the copy a Mythwright installed on the machine that builds keeps. That is the program file alone, never a factory that runs,
  its data or its settings. Nothing is fetched.
- **The version it was tested with is written once**, as `mythwright` in `checked-with.toml`. The build carries that version. Offered
  another, it keeps the one it carries; with none of that version carried, it carries the other and says so. The server reads the
  same file as it is built, asks the program `version --json` before it starts it, and where they differ says so in one sentence, in
  its log and after any failure to start. Nothing is refused.
- **Started as before**: only when a program is first run or an agent first asked for, with its data, settings, key, log and loopback
  port in `engine/` of Moonforge's data folder, and stopped with Moonforge. It is started with no `MW_*`, `FACTORY_*` or
  `MYTHWRIGHT_*` variable, and its settings folder is its own.
- **By default nothing of another Mythwright is looked for, read or asked**: no address, no port 7700, no `MW_URL`, no key.
  `MOONFORGE_ENGINE` names another program, for checks and developers, as `ARGOFAB_ENGINE` does.
- **Connecting one the person runs is theirs to choose.** `./moonforge connect http://127.0.0.1:PORT` has their own `mw` make a key there
  of the app's scopes alone, kept for them alone (`connected.key`), and the address written in `connected.toml`. Then the one inside is
  not started. Nothing is done there as its owner (a package to add is a command they are given, error 2008), and it is never stopped.
  `./moonforge connect --off` undoes it. Another machine is never connected.
- **Error 2001** now says the install is not whole and is to be made again, never to install Mythwright.
- This supersedes [0010](0010-programs-are-run-by-mythwright-or-by-the-page.md) in part: the Mythwright that runs programs is the one
  Moonforge carries, not one the person installed.

## Reasons

- A person who downloads a learning tool should need nothing else for it to run their programs. A second install they have never
  heard of is the "what is this?" ArgoFab's 0048 rules out.
- Carrying the version it was tested with makes what runs what was tested, and the sentence where they differ is said where it helps.
- Another Mythwright on the machine, such as the owner's own factory, can no longer be reached by mistake.
- The copy beside the server is put there only as the server starts, as the server's own copy is: building a newer one never changes
  the one that runs.

## Alternatives considered

- **Looking for an installed Mythwright, as before.** It is the barrier this removes.
- **Copying the program from the installed one at every start.** The app on Windows would then look at the machine's Mythwright each
  time it opens, and need one there.
- **Building Mythwright's package for every build.** Its release build took thirteen minutes in ArgoFab's 0050; a developer's machine
  has the installed copy, and a release names its package.
- **Refusing another version, as ArgoFab's `./package` does.** Moonforge's build is also every developer's start: refusing would stop
  `./moonforge open` the day Mythwright is installed anew. Keeping the tested one carried does what refusing was for.

## Consequences

- What it adds, measured 2026-12-22 on Linux from Mythwright 0.5.3: the program is 286 MB as installed, 223 MB as carried, and its
  packages under 1 MB. Beside the server it is linked, not copied, where the disk allows, so it takes that once.
- Python 3, a C and C++ compiler and bubblewrap are not carried: the README says what each is for. Python in the page is a later card.
- A Moonforge that is killed leaves its Mythwright running until it is opened again, as before (ArgoFab's 0044 says the same).
- The server's commands for the connected one are spelled for the app (`connect --off`), and its words say "the app": the server names
  no app ([0004](0004-a-server-of-the-apps-own.md)).

## Where it lives

`checked-with.toml`; `scripts/engine.mjs` (carrying) and `place` and `engine` in `./moonforge`; `server/src/engine.rs` (`tested`,
`program_version`, `differs`, `connected`, `theirs_to_do`) and `connect` in `server/src/main.rs`; `desktop/windows.sh`. Checked by
`scripts/engine.test.mjs`, against a stand-in program (`scripts/standin-engine.mjs`) and the one the build carried, and by the server's
suite.
