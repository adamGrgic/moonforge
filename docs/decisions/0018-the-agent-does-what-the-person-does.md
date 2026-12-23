# 0018: The agent beside the person does what they do, by an act for each command

## Status

accepted, superseded in part by [0021](0021-an-agent-changes-the-workspace-at-once-from-the-page-or-the-command-line.md)

## Date

2026-12-22

## Context

The agent in the Ask panel had acts only to make and to show: a project, a part, a folder, and going, seeing, stepping, pointing and
opening. Nothing let it change what is in a project. Asked to fix a loop or to write the next lesson, it could only describe the change,
or put code in a block for a button.

## Decision

Every command a person has, in a menu, by a key or in the palette, has an act that does it for the agent, or a line that says why there
is none. `src/level.ts` holds the two side by side, and its test fails when a command has neither. Each act is checked as the person's
command is, and is done in the part whose screen the agent was last shown. One that only shows something is done where the person is.

What the agent writes, of a file, a lesson or a recipe's value, is shown to the person as a change, and goes in when they press. Deleting,
renaming and putting a file back as it came are asked of them first. Making something empty, copying, keeping an artifact and playing a
run are done at once, as they were.

## Reasons

- What a person may do, the agent beside them may help with: a command it cannot reach is something it can only talk about.
- A test that reads the commands where the app adds them keeps the two level as the app grows, with nobody to remember it.
- A person's work stays theirs: nothing of it changes or goes without their press.

## Alternatives considered

- **Changes going in at once, with Undo after.** Faster, but a change nobody saw is in their code before they know of it.
- **One act that runs any command by its id.** Few lines, but it would act on whatever has the keyboard, with nothing checked.
- **Code blocks in an answer and nothing more.** The person had to find the file and press; a lesson, a value or a name had no such way.

## Consequences

- A new command is given an act, or a line in `src/level.ts` with its reason, before its test passes.
- How the app looks and lies (backgrounds, animations, the look's tier, the layout), full screen and windows of their own, which part is
  open and the frame's own ways about its tabs and panes stay the person's alone, each with its reason.
- Moving something in the tree has no act: it is no command, and is the person's by dragging.
- An act heard after the person went on to another part is done in the part the agent was last shown, as the server tags it.

## Where it lives

`src/level.ts` and `src/level.test.ts`, `docs/acts.md` (written by that test), `src/changing.ts`, `src/driving.ts`, `src/making.ts`,
`src/seen.ts`, `src/offerview.tsx`, and `src/ask/helper.ts` (`doAct`).
