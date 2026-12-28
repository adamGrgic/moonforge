# Moonforge: a guide for agents

Read [README.md](README.md) for what it is, [docs/plan.md](docs/plan.md) for the order, and
[docs/decisions/](docs/decisions/README.md) before you propose new structure.

## The rules

- **Lean on the three it stands on.** Before anything is written here, look in moonglass, Mythwright and rocketfactory, and
  use what is there. What is missing and belongs to one of them is made there, not here
  ([0002](docs/decisions/0002-the-newest-of-the-three-it-stands-on.md)). A card that writes something of its own says what
  was looked for and why it did not fit.
- **Written as if public.** No name, email, local path or key in a file or a commit.
- **Moonforge's code names no company and no tool.** What one needs is in a runner, a package of its own ([0001](docs/decisions/0001-labs-and-runners.md)).
  A course may name the makers of the tools it teaches ([0014](docs/decisions/0014-it-comes-with-learning-and-packages-are-workspaces.md)).
- **The repository comes with Learning alone.** What is not for learning, such as rocketfactory's labs, is a package beside it
  (`../moonforge-…`), and each course of one is a workspace of its own ([0014](docs/decisions/0014-it-comes-with-learning-and-packages-are-workspaces.md)).
- **As few outside packages as possible.** A new one is a decision of its own, with what it costs and what was tried instead.
- **Its name is Moonforge and its id is `moonforge`.** The id names what is kept (keys, its project in Mythwright, the window's storage). The
  name it had for a day is written only where what a person made under it is carried across, and in the decisions
  ([0019](docs/decisions/0019-the-name-is-moonforge-again.md)).
- **What it stands on does not know it.** moonglass, Mythwright and rocketfactory never depend on Moonforge, and never name it.
- **It follows the newest released version of all three**, and says which it was last checked with ([0002](docs/decisions/0002-the-newest-of-the-three-it-stands-on.md)).
- **It carries its own Mythwright, and reaches no other.** Programs and the agent run in the copy the build carries, at the version
  `checked-with.toml` names; nothing of a Mythwright on the machine is looked for or asked, unless the person connects one
  (`./moonforge connect`, [0023](docs/decisions/0023-it-carries-a-mythwright-of-its-own.md)). `node --test scripts/engine.test.mjs` holds it.
- **A lab that runs on the real machine asks first.** One that runs in the browser reaches nothing else.
- **Nothing is downloaded or installed without the word of whoever runs it.**
- **What a person can do, the agent beside them can do.** A new command gets an act, or a line in `src/level.ts` saying why it has
  none; `node --test src/level.test.ts` fails until it has ([0018](docs/decisions/0018-the-agent-does-what-the-person-does.md)).
  It does them at once, with Undo after, and `./moonforge do` does them from the command line ([0021](docs/decisions/0021-an-agent-changes-the-workspace-at-once-from-the-page-or-the-command-line.md)).

## Names in a workspace's tree

This is how names are written here, for every name a person sees in the Projects tree: of a workspace, a project, a part, a folder
and a lesson ([0016](docs/decisions/0016-names-follow-one-convention.md), `src/names.ts`). It is a guide, not a rule that holds up
work: nothing fails for a name ([0037](docs/decisions/0037-names-follow-a-guide-and-no-rule.md)).

- **Plain words in sentence case**: a capital at the start and for names alone, never joined or in code style ("Beginner lessons",
  not "BeginnerLessons" or "beginner_lessons").
- **Numbered `N · Title`**, from 1, with no zero before it ("1 · What things cost", not "01 · " or "00 · "). The parts of a project
  and the lessons of a part or a folder are a series: each is numbered by its place in it, or none of them is. A first part with no number,
  before one numbered 1, opens the project: it is right as it is, and is not counted ([0047](docs/decisions/0047-a-lesson-may-be-one-to-read-and-an-opening-part-stands-first.md)).
- **No state in a name** ("revised", "new", "draft"): what changed goes in the lesson's history or a note.
- **A lab among lessons is numbered in their series**, or kept in a part of its own.

`node scripts/courses.mjs check courses/*` warns of a name that strays, and passes. A course's lessons are numbered as the courses are
packed, so a lesson's `# ` title has no number of its own. The agent's acts put a name of the agent's own making into the convention,
and say where they changed one; a name the person asked for in so many words is given with `exact=true` and kept as they said it. A
person's own names are never changed by themselves: Tidy names, in the Project menu and offered once by itself, lists each rename to be
chosen or left, and what they type is kept as typed.

## How it is written

- Tests are the specification. A test's name is a sentence that says what is true.
- Errors are sentences for the person reading them, and say what to do next.
- Documentation says what is true now, in short plain sentences. What is only drawn says that it is a drawing.
- A lesson is read by somebody who is learning before it counts as done.

## Decisions

Each is a file in `docs/decisions/`, made from [the template](docs/decisions/template.md). One that no longer holds is
marked superseded and linked to what replaced it, never rewritten or deleted.
