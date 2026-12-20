# 0012: A workspace holds projects, and a project its parts

## Status

accepted

## Date

2026-12-20

## Context

Each course was a workspace, and each of its parts a project. The Projects tree showed every workspace, so that opening a line in it
changed the workspace, which nobody had asked for.

## Decision

There are three levels: a **workspace** (Learning, as the app comes), its **projects** (Assembly, GPUs) and the **parts** of a project
(6 · Light and depth). The tree shows the projects of the workspace that is open, and nothing pressed in it changes the workspace. That
is chosen at the top left alone.

Where 0005 and 0011 say a project, they mean what is a part now, and where 0011 says a workspace, a project.

## Reasons

- A line in a list of projects is a project.
- The parts of a course stay together under its name.

## Alternatives considered

- **Two levels, each course one project with everything in it.** Simpler to say, but a part has its own conversation and its own place in
  the lessons, and those would have run together.
- **Keeping the levels and hiding the other workspaces.** Going from one course to another would have been a change of workspace still.

## Consequences

- What was kept before is read once: each old workspace is a project of Learning. That record is left as it was.
- What is kept of a part is under the same name as before, so nothing made in one moved.
- A course's files still say `workspace:` and `project:` at their head, as 0011 wrote them: they are read as a project and a part.
