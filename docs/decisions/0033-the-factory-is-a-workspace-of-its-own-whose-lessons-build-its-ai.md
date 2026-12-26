# 0033: The factory is a workspace of its own, whose lessons build the AI that runs it

## Status

accepted, at the owner's word on 2026-12-26. They chose two lessons first, one of Work orders and one of Inspection, which they then try, and say
whether it goes on; the name Factory; and Python for its lessons. It is a package beside the app, and is not shipped.

## Date

2026-12-23

Revised on 2026-12-26, while still proposed: the council's five seats read it on 2026-12-23, and four sent it back. The hall showed numbers
that were not the learner's, and the app had changed since it was written. On 2026-12-26 all five passed it with changes, which are in.

## Context

The owner asked on 2026-12-23 for a factory a learner builds. It is to be flat and seen from above, and is no open world. A car
factory comes by default, and the learner's agent may set up another from their words, with primitives that make that easy. The first
form of the idea (card moonforge-67) put the factory around every lesson of the first workspace.

The same day the owner set the scope again. The factory is a workspace of its own, beside AI Fundamentals, as Road to NVIDIA and
rocketfactory are. It is not shipped today, and may come later. Its framing is literal, not a metaphor: its lessons build the AI that
runs the factory. AI Fundamentals stays as it is.

The council kept that frame: the package, the five projects, the flat hall, and a first version of two areas with four lessons each. What
it sent back was the first design's effects. Each lesson done chose a rate from the package's file, so two learners who built different
inspectors saw the same hall. A check already belongs to the code it checked, and the app now keeps which lessons are done
(`src/progress.ts`), which the first design did not know.

## Decision

- **A package, `moonforge-factory`, beside the app, is the workspace Factory** ([0014](0014-it-comes-with-learning-and-packages-are-workspaces.md)).
  It holds five projects: Work orders, Inspection, A robot arm, Compute and A floor assistant. It also holds the roles
  (`hall/roles.json`) and the car factory (`hall/car.json`).
- **What the learner made drives the hall, from its first version.** A right Check hands over a small checked result: for Work orders, how
  often the reader is wrong, what an order costs to read and how often it asks; for Inspection, faults missed and good ones held back. The
  hall's model uses those numbers, and never runs the learner's code. No figure of the package stands in for a step the learner built. The
  hall's own figures are listed as its own, and how often a stand-in misreads is one of them.
- **An effect belongs to a step by its id**, never to how many are lit. A step that counts lights a measure, "not known" until then. A step
  that acts changes the run. Each does its part alone, in any order: a gate with no judge holds nothing back.
- **Done and measured are two things.** Done is `moonforge.done`, which the app keeps already, and no second record is made. The result is kept
  apart, a value for each lesson, bound to its code, its data and its check. All three are compared before a verdict is kept. Where one of
  them is another later, the step stays lit and asks to be measured again.
- **A new result begins a new shift** of the same seed, with the last shift's measures beside it. No run is changed under way. Each order and car
  has one number from 0 to 1 for every step, so two shifts of one seed differ only by what the learner changed.
- **A lesson's data is one whole line of its own before the program**, taken off again where a line of the learner's code is said. One function
  makes it for the page, the runner and `scripts/courses.mjs`, and it is held to 512 KiB. Data is made by count, in two sets: one to tune on, one
  to be judged on. What is on a car is drawn from the seed alone, and the factory file gives only the names.
- **"A model" in a lesson is a stand-in written in the lesson**, and the lesson says so. It says what it takes a thing for and how sure it is, and the
  learner's code is handed that alone. The car factory needs no agent, account or network.
- **Both sides of each lesson's decision are numbers the learner sees**, and each lesson says that Check judges on things the program has not seen.
- **The workspace's lessons are in one language, Python, once the courses they lean on are in Python.** They are written after that, not before,
  and none is linked to a JavaScript lesson meanwhile. [0032](0032-every-lesson-runs-in-the-page.md) turns those courses. The owner said yes to its
  design on 2026-12-23, and it is still marked proposed. The owner chose Python on 2026-12-26.
- **A factory is one checked JSON file**, of the package or written by the agent. It holds stations, materials, products with their options,
  faults, things seen that are no fault, and a name and look for every area and step. A step is named for what it does, never for a
  device. It holds no figures and no code. `hallProblems` refuses what does not fit, in sentences that say what would.
- **Every word in it is data**, encoded as that wherever it goes. No word from a factory file grants permission to act: the application checks that
  permission separately.
- **The hall is a flat 2D view of Moonforge's own**, a model on moonglass's contract
  ([0027](0027-a-simulation-that-steps-is-written-to-moonglass-s-contract.md)), played by its Simulation template. Paused or hidden, it takes no step,
  asks for no frame and makes no request, and a test holds it to that. Finishing the last shift for comparison is one calculation outside playback.
- **The first minutes** offer *Build a car factory*, and, where an agent is connected, *Tell your agent what you'd like to make*. What the agent
  receives is shown before the first request is sent. It has five tries, one allowance for every way it can write the file, counted by the app. Then the
  car factory is offered. The agent has an act for every command of the hall ([0018](0018-the-agent-does-what-the-person-does.md)).
- **Two lessons go the whole way first**, one of Work orders and one of Inspection: check, result, hall. The other six are written after them.

The design in full is [docs/factory.md](../factory.md). Its last part is what the owner decided.

## Reasons

- A hall that shows what the package says a step is worth is a picture of progress. One that shows what the learner's own gate did, on the
  same cars as last time, lets them see what their choice cost.
- Building the AI that runs a factory is a real use of what AI Fundamentals teaches, and asks for a decision its lessons do not.
- A workspace of its own can be tried and left out with no change to the rest, and shipped later as the history of mathematics was
  ([0022](0022-the-history-of-mathematics-is-a-workspace-of-its-own.md)).
- Effects by id let every lesson stay open. Whoever does the fourth first is not given the effects of the three before it.
- A result bound to its code cannot be shown for code that is no longer there.
- A file of names and looks, with no figures and no code, cannot make a factory that does not run. Every refusal is one the agent can act on.
- Steps that are roles, not names, let a learner change factories and keep every lesson they did.

## Alternatives considered

- **Rates in the package's file, by how many steps are lit.** The first form of this decision. Its numbers were nobody's.
- **Saying whose number it is, and leaving the learner's for later.** Honest, and two different inspectors would still look the same.
- **Running the learner's code in the hall.** It would run on every step, and a program that hangs would stop the hall.
- **A check that runs outside the learner's program.** Today it runs inside, so somebody can write a result in by hand. The hall is their own and
  nothing is won by it, so that is said and left.
- **A record of its own of the lessons passed**, `moonforge.passed`. The app keeps that now.
- **A data file beside the program.** The app's server and Mythwright would have to take files, and so would the page.
- **The data on the learner's own first line.** Every line would keep its number, but in Python it breaks a program that begins with a function.
- **Making the data in each lesson.** Nothing to send, but every lesson would show thirty lines that are not its subject, and the answers.
- **JavaScript, or both languages.** JavaScript need not wait, but the courses leaned on are to leave it. Both means every lesson written twice.
- **Python lessons linked to the JavaScript ones meanwhile.** A trial with a change of language in it would test the wrong thing.
- **The factory around every lesson of the first workspace.** The owner set it aside: it is a metaphor, and dresses lessons that are fine.
- **Lessons that build the line itself**, its press and its welding. The line is not AI.
- **TOML or Markdown for the file.** TOML would need a parser, and Markdown is loose for a file an agent must get exactly right.
- **A 3D view, or a view at an angle.** It costs far more to build, as an earlier simulator showed, and the owner asked for flat.
- **A gate**, where a lesson opens only once the one before is done. The hall never stands in front of a lesson.

## Consequences

- Nothing past the first two lessons is built until the owner has tried them and says so, and nothing ships until the owner decides to.
- The two trial lessons wait until Talking to a model and Evaluating are in Python. The package, the file's check, the data, the result, the layout and
  the model need not wait. The ids of the lessons leaned on are today's, and change then.
- `src/program.ts` learns one more line that a check may print, `@result`. A lesson that hands one over brings two right answers of different trade-offs.
- The two lists of `src/progress.ts` are written whole today, so two windows can lose a lesson between them, or bring back one that was taken out.
  Additions and removals are to be applied atomically to the latest progress kept, which mends it for every lesson.
- The page of a factory lesson has one line under its title and one under its last right answer. The hall is a tab among the page's own.
- The build carries a package's `hall/` folder. `courses.mjs check` learns the `hall` and `learn` fences and the factory's braces, and runs a
  factory lesson against both of the package's files.
- What a connected agent is given goes to whoever runs its model, and the page says what that is.
- moonglass is asked, in general words, for a 2D stage that says what is under the pointer. Until then the hall's stage is mounted.
- Shipping it as a default workspace takes a decision that supersedes this one's "not shipped".

## Where it lives

`src/hall/file.ts`, the check of a factory file. When the rest is built:
`../moonforge-factory` (`courses/`, `hall/`), `src/hall/`, the hall's panel and stage, `src/program.ts`, `src/programs.ts`,
`src/bench.ts`, `src/progress.ts`, `src/page.ts`, `src/notebookview.tsx`, `src/level.ts`, `src/ask/helper.ts`, `scripts/courses.mjs`, `scripts/do.mjs` and the
`moonforge` script's build. The design is `docs/factory.md`.
