# 0037: Names in a workspace's tree follow a guide, and no rule

## Status

proposed

## Date

2026-12-26

## Context

[0016](0016-names-follow-one-convention.md) made one convention for the names in a workspace's tree, and held to it everything that
ships and everything the agent makes. The course check called a name that strayed wrong and failed, and the agent's acts put every
name into the convention, also one the person asked for in so many words.

The owner sent that work back on 22 December: the titles of their own instance are to be consistent, and there need be no rule for it
that must be strictly followed. This supersedes 0016 in part: what it says of how a name is written still holds, and what it says of
holding names to it does not.

## Decision

The convention is how names are written here, a guide and not a rule. Nothing fails for a name.

- The course check warns of a name that strays, as it warns of a figure's colour, and passes. What it needs to work it still refuses:
  a part with no name, two parts or lessons of one id.
- The agent's acts put a name of the agent's own making into the convention, and say where they changed one. A name the person asked
  for in so many words is given with `exact=true`, and kept as they said it. Where an act changed a name, the agent is told how to have
  it as asked.
- Tidy names stays as it is: offered, each rename chosen or left. It is how a person makes their own titles consistent.

## Reasons

- The owner asked for consistent titles in their instance, and for no rule that must be strictly followed.
- A name somebody asked for is theirs, as 0016 already said of the names they type. The agent is beside them, and does not overrule them.
- A warning still shows where a course strays, so the courses that ship stay consistent without a failure holding up work.

## Alternatives considered

- **Leaving the check as it was and the acts strict.** It is what the owner sent back.
- **Taking the convention out.** The owner wants the titles consistent; Tidy names and the agent's own names keep them so.
- **Keeping every name as given, the agent's too.** The agent's own names would drift from the courses beside them, which is the mix
  0016 put right.

## Consequences

- A course may ship with a name that strays; the check prints it as a warning, and it is for whoever writes the course to settle.
- The tests no longer fail for a name of the courses or of the app's own lessons. The names that ship are as they were.
- The agent has to know when the person asked for a name in so many words; it is told so where names are written, and in each act that
  names.

## Where it lives

`scripts/courses.mjs` (`check`, `namesAstray`), `src/names.ts` (`exactly`, `asGiven`, `KEPT_IF_ASKED`), `src/making.ts` and
`src/changing.ts` (the agent's acts, `exact=true`), `src/lessons.ts` (what the agent is told), `AGENTS.md`.
