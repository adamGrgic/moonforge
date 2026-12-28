# 0021: An agent changes the workspace at once, from the page or the command line

## Status

accepted

Since 2026-12-28, `./moonforge do` is refused, for every act, where a person's own folder was built from another checkout that is still
there: a trial run from a second checkout, with `MOONFORGE_DATA` missing, had written into the Moonforge its owner uses. It goes on from
the checkout the folder was built from, and where `MOONFORGE_DATA` or `MOONFORGE_COPY` says which folder is meant. `stop`, `connect`,
`reach add` and `reach remove` are held the same way. The agent in the Ask panel does its acts in the page, and loses none.

## Date

2026-12-22

## Context

Decision 0018 gave the agent in the Ask panel an act for each command, and had renames, deletes, a file put back and what it wrote
asked of the person first. Moving something in the tree had no act, since it was no command and the person's by dragging. An agent
asked to move eight lessons out of a folder and rename them could not, and said its access was read-only. Nothing let an agent on the
command line change a workspace either, but by writing the kept files by hand, which an open window would not hear.

Moonforge is a learning tool a person downloads and plays with on their own machine. An agent there that can see and change their
workspace is what they want, and this may be tightened later.

## Decision

The agent does whatever the person can, at once, and the person can undo it. A setting, *The agent changes things without asking*,
is on unless they turn it off; off, what 0018 asked first is asked again, and moving is asked too.

Moving has a command and an act. A lesson, a folder or a file goes into a folder, to a part's top or to another part, with all it
holds: a lesson's Lesson and its program go with it, and its words go to the other part. A project goes to another workspace. Its
name stays: Tidy names numbers a series again.

`./moonforge do ACT key=value …` does the same acts from the command line, with the page's own modules run in node. It starts the
server where it is not running, proves itself with the folder's secret, as `open` and `stop` do, and reads and writes what is kept
over the server's own routes, so an open window hears each change. `tidy` makes every rename Tidy names offers, or those of
`only=KEY`; `--dry` says what would change and writes nothing; `acts` lists the acts and `tree` every id.

A command-line agent on the person's own machine may read and change their workspace. The agent beside them is told plainly that it
may do anything in the app, how each act is said, and whether it asks first. It is never told it can only read.

## Reasons

- A person's own agent on their own machine is theirs to use: an act that waits for a press only slowed what they asked for.
- Undo is the safety: everything an agent does can be put back, as the person's own commands can.
- The same acts in both places keep one meaning: a name is put into the convention, and a move keeps a lesson whole, wherever it is
  asked from.
- Going through the server, and not the files, keeps one writer, and every window hears the change as it is made.
- A session for each command would push the person's own windows out of the twenty the server keeps signed in. The folder's secret is
  what `open` and `stop` already prove, and opens what is kept and nothing more.

## Alternatives considered

- **Asking first, as 0018 had it.** Kept as the setting turned off: by default it stopped an agent at every rename.
- **A sign-in by a link for each command.** It would sign the person's windows out after twenty commands, as said above.
- **Writing the kept files from the command line.** An open window would not hear it, and would write its own over it.
- **A server of its own for the command line, over MCP.** The acts are the page's modules; a command over the server's routes needs
  nothing more, and an agent that runs commands runs it as it is.

## Consequences

- 0018 holds in part: the acts and their level stay, what was asked first is done at once unless the setting is off, and moving has
  a command and an act (`project.move`, `component.move`, Move to in the menus of a project and of a thing of a part).
- A page that is open takes up what another window or the command line changed of the workspaces, and draws a part's tree again when
  it changes.
- The connected agent's keys to Mythwright: `emit` of the app's act topic, which is how every act is said, and `channels`, where it
  answers. One the person runs themselves also has `projects:read`, to read screen.md and its instructions from the app's project
  there, and `inbox`, where it is asked. Nothing of the app is changed by a file there, so no more is given.
- A thing moved to another part leaves its runs where they were.
- A folder that holds lessons, as a folder of lessons does, is one of the series it stands in, and Tidy names numbers it.

## Where it lives

`src/doing.ts`, `scripts/do.mjs` and `./moonforge do`; `src/changing.ts` (`move`, `moveIn`, the setting), `src/places.ts`
(`moveProject`), `src/tree.ts` (`carried`, `bring`), `src/settings.tsx`, `src/ask/helper.ts` (`told`), `server/src/served.rs` (the
secret on what is kept), `server/src/agent.rs` (the keys), `src/level.ts`, `docs/acts.md`; tested by `src/doing.test.ts`,
`src/changing.test.ts`, `scripts/do.test.mjs` and the server's suite.
