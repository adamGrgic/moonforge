# 0016: Names in a workspace's tree follow one convention

## Status

accepted, superseded in part by [0037](0037-names-follow-a-guide-and-no-rule.md) (proposed)

## Date

2026-12-21

## Context

The Projects tree mixed styles. A part made by the agent was called "BeginnerLessons", one word in code style. Its lessons were
numbered "00 ·" to "08 ·", each ending "(revised)", while the courses that ship were numbered "01 ·" and their parts "1 ·". Unnumbered
labs stood beside numbered lessons in Assembly's first steps, and course names had a capital on every word. Nothing held the agent,
or the courses that ship, to one style.

## Decision

Every name a person sees in the tree, of a workspace, a project, a part, a folder or a lesson, follows one convention:

- plain words in sentence case, a capital at the start and for names alone, never joined or in code style;
- numbered `N · Title`, from 1, with no zero before it, where a thing is one of a series;
- no state in a name ("revised", "new", "draft"): what changed goes in the lesson's history or a note;
- the parts of a project and the lessons of a part or a folder are each a series, numbered all through by their place or not at all,
  and a lab among lessons is numbered with them, or kept in a part of its own.

The rules are one module, `src/names.ts`: each says in a sentence what is wrong with a name, and puts it right. The course check holds
every course that ships to them, and tests hold the app's own lessons. The agent's acts put each name they are given into the
convention before it is written, and tell the agent where they changed one. A person's own names are never changed by themselves:
Tidy names lists each rename, to be chosen or left, and is offered once by itself.

## Reasons

- A tree read in one style is read faster, and a learner sees where they are by the numbers.
- What the agent makes is as much the tree as what ships, so its acts hold it to the same rules, and saying so teaches it.
- A name somebody typed is theirs. Offering each rename, and nothing more, keeps that.

## Alternatives considered

- **Refusing a name that breaks it.** The agent would try again with nothing made, and a person would be told no for a capital.
- **Renaming a person's names as the app starts.** Their names would change under them without their word.
- **Title case, as some places write titles.** Sentence case reads as words, and the courses that ship were mostly written so already.
- **Numbering labs apart from lessons.** Two series in one place is the mix this puts right.

## Consequences

- The courses that ship number their lessons "1 ·", the labs of Assembly's first steps are numbered 1 to 3, and course names are in
  sentence case. A fresh install has nothing to tidy; an earlier one keeps its names until they are tidied.
- Which words keep a capital is decided by rule: a name among other words keeps it, and a name written with every word capitalised is
  taken for title case. A title made of names alone is the one that is misread; a name that must keep its capital everywhere is added
  to `NAMES` in `src/names.ts`.
- A lesson's `# ` title in a course has no number of its own: the pack numbers it by its place.

## Where it lives

`src/names.ts` (the rules), `src/making.ts` (the agent's acts), `src/tidy.ts` and `src/tidyview.tsx` (Tidy names), `src/lessons.ts`
(what the agent is told), `scripts/courses.mjs` (`check`, `namesWrong`), `AGENTS.md`.
