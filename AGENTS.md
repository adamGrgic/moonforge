# Pluto: a guide for agents

Read [README.md](README.md) for what it is, [docs/plan.md](docs/plan.md) for the order, and
[docs/decisions/](docs/decisions/README.md) before you propose new structure.

## The rules

- **Lean on the three it stands on.** Before anything is written here, look in moonglass, Mythwright and rocketfactory, and
  use what is there. What is missing and belongs to one of them is made there, not here
  ([0002](docs/decisions/0002-the-newest-of-the-three-it-stands-on.md)). A card that writes something of its own says what
  was looked for and why it did not fit.
- **Written as if public.** No name, email, local path or key in a file or a commit.
- **Pluto's code names no company and no tool.** What one needs is in a runner, a package of its own ([0001](docs/decisions/0001-labs-and-runners.md)).
  A course may name the makers of the tools it teaches ([0014](docs/decisions/0014-it-comes-with-learning-and-packages-are-workspaces.md)).
- **The repository comes with Learning alone.** What is not for learning, such as rocketfactory's labs, is a package beside it
  (`../pluto-…`), and each course of one is a workspace of its own ([0014](docs/decisions/0014-it-comes-with-learning-and-packages-are-workspaces.md)).
- **As few outside packages as possible.** A new one is a decision of its own, with what it costs and what was tried instead.
- **Its name is Pluto and its id is `moonforge`.** The id names what is kept (keys, its project in Mythwright, the window's storage),
  so it is never changed with the name ([0013](docs/decisions/0013-moonforge-is-called-pluto.md)).
- **What it stands on does not know it.** moonglass, Mythwright and rocketfactory never depend on Pluto, and never name it.
- **It follows the newest released version of all three**, and says which it was last checked with ([0002](docs/decisions/0002-the-newest-of-the-three-it-stands-on.md)).
- **A lab that runs on the real machine asks first.** One that runs in the browser reaches nothing else.
- **Nothing is downloaded or installed without the word of whoever runs it.**

## How it is written

- Tests are the specification. A test's name is a sentence that says what is true.
- Errors are sentences for the person reading them, and say what to do next.
- Documentation says what is true now, in short plain sentences. What is only drawn says that it is a drawing.
- A lesson is read by somebody who is learning before it counts as done.

## Decisions

Each is a file in `docs/decisions/`, made from [the template](docs/decisions/template.md). One that no longer holds is
marked superseded and linked to what replaced it, never rewritten or deleted.
