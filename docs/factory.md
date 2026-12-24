# The factory: a workspace whose lessons build the AI that runs it

**This is a design. None of it is built, and none of it ships yet.** The owner has not committed to it. It is proposed in
[decision 0033](decisions/0033-the-factory-is-a-workspace-of-its-own-whose-lessons-build-its-ai.md), and is the design of card
moonforge-67. What is said of today was read at commit `38838f2` of `prototype`.

The owner, 2026-12-23: not an open world, but something simpler and flat. You stand in a factory and build out what runs it. A car
factory comes by default, and before the first lesson your agent may set up another from words you type. Later the same day the owner
set the scope. The factory is **a workspace of its own**, beside AI Fundamentals, and is not shipped now. Its lessons are **literal, not a
metaphor**. Each one builds a working piece of the AI that runs the factory, and each lesson passed puts that piece in the hall.

A few words, used the same way all through:

| Word | What it means here |
| --- | --- |
| **the factory** | the workspace, called Factory, and the package it comes in, `moonforge-factory` |
| **the hall** | the flat view from above of that factory: the line, its stations and the areas beside it |
| **the factory file** | one JSON file that says what this factory makes and what each thing in it is called and looks like |
| **the roles** | the package's list of the AI pieces any factory has: what each does and the steps it is built in |
| **an area** | the place in the hall of one project of the workspace, such as the Order office |
| **a machine** | what one part of a project builds, standing in its area. In the first version each area has one |
| **a step** | what one lesson puts in place: one fitting of a machine, lit once the lesson is passed |
| **a station** | a stage of the line itself, such as the Stamping press. Stations are in the hall from the start |

## The shape, in short

| Asked | Answer |
| --- | --- |
| Where it is | A package beside the app, `../moonforge-factory`, which is a workspace of its own as 0014 says. AI Fundamentals does not change |
| What its lessons are | Five projects, one for each AI piece: reading the work orders, inspection, a robot arm that learns by trial, the compute room and a floor assistant |
| How a lesson changes the hall | A lesson passed lights its step. A machine works from its first step and works fully at its last |
| What a factory is made of | One factory file: the line's stations, its materials and products, the words it uses, and a name and look for every area and step |
| Who writes the file | It comes as a car factory. On the first press the agent can write another from the learner's words, which Moonforge checks |
| What the hall is | A flat 2D view from above in the app's dark look, drawn only when something changes, and played as a simulation on moonglass's contract |
| What ships first | Nothing, for now. When it is built, the first version is two areas of four lessons each, and the three others drawn as outlines |

## What is there today

- **Packages are workspaces.** A folder `../moonforge-…` beside the app with a `courses/` folder in it is a package. Each of its
  courses is a workspace of its own, or the one its files name with `in:` ([0014](decisions/0014-it-comes-with-learning-and-packages-are-workspaces.md)).
  The `moonforge` script finds them (`../moonforge-*/courses`). Road to NVIDIA and rocketfactory come this way.
- **A lesson's Check writes nothing that lasts.** `bench.answer` holds the last answer in memory (`src/bench.ts`). No record says that a
  lesson was ever right.
- **Simulations on moonglass's contract** play in the agent's pages through moonglass's Simulation template
  ([0027](decisions/0027-a-simulation-that-steps-is-written-to-moonglass-s-contract.md)). The model is `meta`, `init(params, seed)`,
  `step(state)` and `measures(state)`, pure and seeded. A step back replays from the start (`seekRun` in moonglass's `core/simulation.ts`).
  A stage is `{ kind: '2d', draw }` or `{ kind: 'mounted', mount }`, and draws only when the step, the size or the look changes
  (moonglass 0124).
- **The agent does what the person does**, by an act for each command, at once and with Undo
  ([0018](decisions/0018-the-agent-does-what-the-person-does.md), [0021](decisions/0021-an-agent-changes-the-workspace-at-once-from-the-page-or-the-command-line.md)).
- **A lesson becomes a notebook.** That design (moonforge-64, written in moonforge-65) is before the council. A factory lesson opens as
  its notebook, as every lesson will.

### What the earlier car factory taught

Motorworks (2026-12-11) was a car-factory simulator one agent built on moonglass, in 3D. It was read only, for this.

| What happened there | What this design does about it |
| --- | --- |
| The deterministic core of plain data was the easiest quarter of the work | The model is plain data and pure functions, on moonglass's contract |
| The 3D viewport took over a third of the effort. Its renderer's hidden frame loop asked for 60 frames a second while paused | A flat 2D canvas of Moonforge's own, with no 3D library, drawn only when asked |
| A real company's names raised a question that blocked publishing | Every name is the factory file's own and plain. The agent is told to name no company and no product of one |
| Its catalogue's figures had to be tuned before the line made enough cars | The file holds no figures. Rates and times are the model's, so a written file cannot starve the line |
| The inspector kept values of its own, and went wrong when the model changed under it | The hall keeps no state of its own: it draws the run, and the run is the model's |
| Going back a minute dropped every edit made after it | Nothing is edited while a run plays. A step back is the contract's exact replay |

## 1. The workspace and its lessons

The package `moonforge-factory` is a repository of its own, beside the app, written as if public. It holds:

- `courses/`: the workspace's five projects, each a course whose files say `in: factory | Factory`.
- `hall/roles.json`: the roles, what each AI piece does and the steps it is built in (part 3).
- `hall/car.json`: the car factory, the one that comes by default (part 2).
- `hall/pipe.json`: a pipe factory, kept only so that the tests read a second file. It is never offered.

The app knows no role, no step and no car. It knows that a workspace may have a hall, and reads that workspace's roles and factory files.
What a factory is, is all data of the package.

### The five projects

Each project is an area of the hall, and each lesson a step of its machine. A lesson leans on what AI Fundamentals teaches, and links to the lesson
there by its id. It never teaches that again: it uses it on this factory's own work.

| Project | Area in the car factory | Its lessons (one part, four lessons) | Leans on, in AI Fundamentals |
| --- | --- | --- | --- |
| **Work orders** | Order office | 1 · Read one order: a model reads a work order into its fields. 2 · Hold it against the catalogue: a field that names no option is caught. 3 · When it is unsure, ask: an order it cannot read goes to a person. 4 · The build sheet: what it read becomes the sheet the line follows | `talk1-tokens`, `talk3-examples`, `inject1-known` |
| **Inspection** | Quality gate | 1 · Cars whose answer is known: a set of good cars and faulty ones. 2 · A score for each car. 3 · A model as the inspector, checked against people. 4 · A gate that says no: a car that fails is held back | `evals1-known`, `evals1-credit`, `evals2-people`, `evals3-before` |
| **A robot arm** | Windscreen robot | 1 · Try, and keep the best: where to place it. 2 · What counts as a good fit. 3 · Still try now and then. 4 · On the line: it places with what it learned | `rl1-machines`, `rl1-hope`, `rl1-wish`, `rl1-policy` |
| **Compute** | Compute room | 1 · What one answer costs to work out. 2 · Many at once. 3 · Smaller numbers. 4 · One room for every model in the hall | `cheap2-work`, `serve1-batch`, `cheap1-round`, `serve1-percentile` |
| **A floor assistant** | Floor assistant | 1 · Tools it may use: look up a build sheet, count the parts. 2 · Find it in the handbook. 3 · What it must never do. 4 · A person says yes before a line stops | `agents1-ask`, `ret3-prompt`, `inject2-tool`, `inject3-leave` |

Projects and lessons have names in the tree's convention ([0016](decisions/0016-names-follow-one-convention.md)). Their names are general,
so that they stay right in any factory. The words of a lesson say the factory's own names (part 7).

### A lesson's data is the factory's own

A lesson's program works on this factory's things: its orders, its products, its faults. The factory file says its products with their
options, and the faults one can have (part 2). From those, Moonforge makes a lesson's data as it opens, seeded and the same each time:
fifty work orders, or a hundred cars, some with a fault. The lesson says what it needs in a fence:

````markdown
```hall
step: inspect.known
data: cars 100 faults 0.1
```
````

Its program reads `cars.json` beside it. Its tests are written over the data's fields, never its words, so the same check judges a car
factory and a pipe factory. `node scripts/courses.mjs check` runs each such lesson against both files the package holds.

## 2. The factory file

One JSON file, at most 32 KB. JSON, because the page reads it with nothing added, and an agent writes it reliably. It holds no number
but its own version, no address and no code. Nothing in it is run: it is read as data and drawn.

### What it holds

| Field | What it is | Rules |
| --- | --- | --- |
| `hall` | The version of the form, `1` | Required |
| `name` | What the hall is called: "A car factory" | Plain words, at most 40 letters |
| `makes` | What it makes, in the plural: "cars" | At most 24 letters |
| `says` | One sentence shown as the hall first opens | At most 160 letters |
| `words` | The factory's own words for what the lessons speak of: `product`, `products`, `order`, `orders`, `fault`, `faults`, `worker`, `workers` | Every one, each at most 24 letters |
| `materials` | What comes in at the entrance: `id`, `name`, `mark`, `tint` | One to six |
| `line` | The stations of the line, in order: `id`, `name`, `does`, `shape`, `tint` | Two to eight |
| `products` | What leaves at the dock: `id`, `name`, `mark`, `tint`, and `options`, each a name and its words | One to six; each option one to eight words |
| `faults` | What can be wrong with a product, each a sentence | Two to twelve |
| `areas` | One for each role: `name`, `does`, `shape`, `tint`, a name for each of its `steps`, and what its role asks besides | Every role, and every step of it |

- **An id** is lower case letters, digits and `-`, at most 24, unique in its list.
- **A name** is plain words in sentence case, at most 40 letters, with no markup.
- **`does`** is what it does, in the present tense, as it finishes "The Stamping press …". At most 80 letters.
- **A shape** is one of the hall's drawings: `press`, `cell`, `booth`, `belt`, `tank`, `drum`, `rack`, `desk`, `gate`, `bay`, `arm`,
  `room`, `cabinet`, `screen`, `track`.
- **A tint** is one of the look's eight: `red`, `orange`, `yellow`, `green`, `teal`, `blue`, `violet`, `grey`. A tint is never a colour
  value, so the hall follows the look.
- **A mark** is how a material or product is drawn on the line: `square`, `dot`, `ring`, `bar`, `diamond`.

### The car factory, whole

This is `hall/car.json` as it would ship in the package.

```json
{
  "hall": 1,
  "name": "A car factory",
  "makes": "cars",
  "says": "Steel and parts come in at one end and cars leave at the other. What you build runs everything in between.",
  "words": {
    "product": "car", "products": "cars",
    "order": "work order", "orders": "work orders",
    "fault": "fault", "faults": "faults",
    "worker": "line worker", "workers": "line workers"
  },
  "materials": [
    { "id": "steel", "name": "Steel coil", "mark": "ring", "tint": "grey" },
    { "id": "parts", "name": "Crate of parts", "mark": "square", "tint": "yellow" }
  ],
  "line": [
    { "id": "press", "name": "Stamping press", "does": "presses steel into panels", "shape": "press", "tint": "orange" },
    { "id": "weld", "name": "Body welding", "does": "welds the panels into a body", "shape": "cell", "tint": "red" },
    { "id": "paint", "name": "Paint shop", "does": "paints the body", "shape": "booth", "tint": "violet" },
    { "id": "fit", "name": "Final assembly", "does": "fits the engine, seats, wheels and glass", "shape": "belt", "tint": "green" }
  ],
  "products": [
    { "id": "hatchback", "name": "Hatchback", "mark": "square", "tint": "blue",
      "options": { "colour": ["White", "Red", "Grey"], "trim": ["Base", "Sport"] } },
    { "id": "estate", "name": "Estate", "mark": "square", "tint": "teal",
      "options": { "colour": ["White", "Green", "Grey"], "trim": ["Base", "Tow bar"] } },
    { "id": "van", "name": "Van", "mark": "bar", "tint": "orange",
      "options": { "colour": ["White"], "roof": ["Low", "High"] } }
  ],
  "faults": [
    "A scratch in the paint",
    "A door that does not close flush",
    "A wheel nut left loose",
    "A badge missing"
  ],
  "areas": {
    "orders": {
      "name": "Order office", "does": "reads each work order and writes the build sheet the line follows",
      "shape": "desk", "tint": "blue",
      "steps": { "read": "Order reader", "check": "Catalogue check", "unsure": "Query tray", "sheet": "Build sheet printer" }
    },
    "inspect": {
      "name": "Quality gate", "does": "looks over every car before it leaves",
      "shape": "gate", "tint": "yellow",
      "steps": { "known": "Reference cars", "score": "Scoring desk", "judge": "Camera judge", "gate": "Release barrier" }
    },
    "arm": {
      "name": "Windscreen robot", "does": "learns by trying where the windscreen sits",
      "shape": "arm", "tint": "teal", "at": "fit", "places": "the windscreen",
      "steps": { "try": "Trial frame", "reward": "Fit gauge", "explore": "Practice cycle", "learned": "Robot on the line" }
    },
    "compute": {
      "name": "Compute room", "does": "runs every model in the hall",
      "shape": "room", "tint": "violet",
      "steps": { "count": "Work meter", "batch": "Batch queue", "small": "Compact models", "share": "Shared racks" }
    },
    "assistant": {
      "name": "Floor assistant", "does": "answers the line workers' questions on the floor",
      "shape": "screen", "tint": "green",
      "steps": { "tools": "Tool belt", "handbook": "Handbook index", "guard": "Guard rail", "ask": "Supervisor's yes" }
    }
  }
}
```

Every kind of thing in the hall is here, with its look and its role. The entrance takes the materials, and the four stations make the
body and fit it. The five areas are the AI that runs them, and the dock sends out the three products.

### How it is checked

`hallProblems(file, roles)`, in `src/hall/file.ts`, is pure, and is run in four places: by the page before a file is used, by the act
that sets one, by `./moonforge do hall.check`, and by the package's own gate over the files it ships. It answers a list of sentences,
empty where the file is right. Each sentence names the place in the file and says what would fit. Nothing is used until the list is
empty, and the hall stays as it was.

| What is wrong | What the refusal says |
| --- | --- |
| Not JSON | `The file is not JSON: at line 14, column 3, a comma is missing before "trim".` |
| A field it does not know | `The file has a field "sprites" that a factory file does not have. Leave it out.` |
| A role with no area | `areas has no "compute": every factory has the five areas orders, inspect, arm, compute and assistant.` |
| A step not named | `areas.inspect.steps has no "judge": the inspect area is built in four steps, known, score, judge and gate, and each needs a name.` |
| A shape it cannot draw | `line[2].shape is "spraybooth": a shape is one of press, cell, booth, belt, tank, drum, rack, desk, gate, bay, arm, room, cabinet, screen or track.` |
| A station that is not there | `areas.arm.at is "glass", which is no station of the line: the stations are press, weld, paint and fit.` |
| Two of one id | `line has two stations with the id "paint". An id is used once in its list.` |
| A name that is not plain words | `products[1].name is "ESTATE_V2": a name is plain words in sentence case, such as "Estate".` |
| Too long, or too many | `line has 11 stations: a line has two to eight.` |
| Too large | `The file is 80 KB: a factory file is at most 32 KB.` |

The checker cannot tell whether a name is a company's or one of its products. The agent is told never to use one (part 6), and the
person sees every name before anything else happens.

## 3. The roles

`hall/roles.json` is the package's, and versioned with it. It holds each role's id, what it is, its steps in the order of the lessons,
what it asks of a file besides its names, and what each step does to the run (part 5). An excerpt:

```json
{
  "roles": 1,
  "inspect": {
    "is": "Looks over every product before it leaves, and holds back what fails.",
    "steps": {
      "known": "A set of products whose answer is known.",
      "score": "A score for each product.",
      "judge": "A model that judges, checked against people.",
      "gate": "What fails is held back."
    },
    "catches": [0, 0.4, 0.7, 0.9]
  },
  "arm": {
    "is": "A robot at one station that learns by trial where to place something.",
    "asks": { "at": "a station of the line", "places": "what it places, as a few words" },
    "steps": { "try": "…", "reward": "…", "explore": "…", "learned": "…" },
    "misses": [0.3, 0.2, 0.1, 0.03]
  }
}
```

A role added in a later version names the role it falls back to, so a file written before it still holds. A step added later is named
by the role's own words until the file names it.

### The same roles in another factory

The roles are the same in every factory. Only their names change. Here is the car factory beside the pipe factory the package keeps for its
tests:

| What | Car factory | Pipe factory |
| --- | --- | --- |
| It makes | cars | pipes |
| Materials | Steel coil, Crate of parts | Plastic pellets, Colourant |
| The line | Stamping press, Body welding, Paint shop, Final assembly | Extruder, Cooling bath, Cutter, Coupling station |
| Products | Hatchback, Estate, Van | Water pipe, Gas pipe, Drain pipe |
| Its words | work order, car, fault, line worker | order, length of pipe, flaw, operator |
| `orders` | Order office: Order reader, Catalogue check, Query tray, Build sheet printer | Order desk: Order reader, Size check, Callback list, Run sheet |
| `inspect` | Quality gate: Reference cars, Scoring desk, Camera judge, Release barrier | Pressure test bay: Sample offcuts, Test log, Leak judge, Hold rack |
| `arm` | Windscreen robot at Final assembly, placing the windscreen | Coupling robot at Coupling station, placing the coupling |
| `compute` | Compute room | Server cabinet |
| `assistant` | Floor assistant | Shift helper |

A lesson on inspection reads, in the first, "the Camera judge looks at each car", and in the second, "the Leak judge looks at each length of
pipe". Its program and its check are the same.

## 4. A lesson passed, and the record of it

**A lesson is passed** when its Check my answer says it is right, by the person's press or by the agent's `check` act, which is the same
Check. A lesson with nothing to check has **Done** at its foot instead. Nothing else passes a lesson.

**The record** is one kept value, `moonforge.passed`, written over the server's routes like everything else that is kept
([0021](decisions/0021-an-agent-changes-the-workspace-at-once-from-the-page-or-the-command-line.md)). It has one line for each lesson
passed:

```json
{ "v": 1, "factory": { "inspect1-known": { "at": "2027-01-04T18:02:11Z", "by": "check" } } }
```

- **It is kept only for a workspace with a hall.** Learning's lessons are never recorded: nothing follows how far somebody is there.
- **It only grows.** A lesson that is changed again, or reset to how it began, stays passed. Settings has *Forget the lessons passed in
  this workspace*, for the person alone. It has no act, and `src/level.ts` says why.
- **The hall reads it, and writes nothing.** Neither does a factory file, an update or any act but `check` and Done.

**How it rides course updates** ([0015](decisions/0015-what-ships-and-what-a-person-changed-are-two-layers.md)). It is keyed by a
lesson's id, which never changes.

- A lesson that comes new in an update adds one unlit step. The machine goes on working as it did.
- A lesson that ships no longer, and that the person kept, still counts. One that went because they never touched it takes its step with it.
- A lesson moved to another part takes its pass with it.
- A copy of a part has ids of its own, so it starts unlit: it is practice.
- **A new factory file keeps every pass.** Steps are roles, not names, so the same progress shows in a pipe factory's names.

## 5. The hall, and the simulation it plays

### What it shows

The hall is drawn from above, flat, on a grid of tiles. The entrance is on the left and the dock on the right. The line runs between them
along the middle, its stations in order. The areas stand where their role says: the Order office by the entrance and the Quality gate
before the dock. The arm stands at its station, the Compute room along the top wall, with a thin line to every model it runs, and the
Floor assistant on the floor beside the line.

**Where things go is Moonforge's**, as a pure function of the file and the workspace's tree: `layHall(file, roles, tree)` in
`src/hall/lay.ts`. Nobody places a machine by hand, so no file can lay a hall badly. A project that is the person's own is an area
of plain benches at the end of the hall, named after the project.

**It begins quiet.** The stations are drawn in place and nothing moves. Every machine is an outline until its first step is lit. Nothing
comes in at the entrance until something reads the orders.

| How a thing stands | How it is drawn |
| --- | --- |
| A machine with no step lit | A dashed hairline outline, its name in the faint ink |
| A step lit | Its fitting drawn inside the machine in the area's tint, and a small square pip lit on the machine's edge |
| A machine working | A solid outline in the area's tint, and its pips: four lit is whole |
| A material, piece or product on the line | Its mark, 6 pixels, on the line's hairline |
| A product held back, or a fault that left | A short mark in the look's error ink at the gate or the dock, gone at the next step |
| An area not in this version | An outline, with "Comes in a later version" in the faint ink |

### The look

The look is the app's own: the ground is `--mg-bg`, lines are `--mg-line-strong` hairlines, and fills are the look's tints at low
strength. Corners are square, 2 pixels at most, and labels are in sentence case in the app's type. There are no textures, pictures,
shadows or glow, and no view at an angle. A plan drawing with things moving on it is the idea, of Moonforge's own.

### The model, on moonglass's contract

`hallModel(file, roles, passed)` in `src/hall/model.ts` makes a model of the contract
([0027](decisions/0027-a-simulation-that-steps-is-written-to-moonglass-s-contract.md)). The file and the record are closed over, so the
model stays pure. A new pass makes a new model, which is sought to the step the run was at (`seekRun`), so the picture does not jump.

- **A step is one minute** of the factory. A run is one shift, 480 steps, and stops by itself at its end.
- **Parameters**: `orders an hour` (number, 10 to 120), `fault rate` (number, 0 to 0.2), `product` (a choice of the file's products, or
  "Mixed"). The seed is the template's.
- **Measures**: `made`, `held back`, `faults that left`, `orders misread`, `minutes stopped`.
- **What a step does to the run** is the role's, from `roles.json`: `catches` for inspection, `misreads` and `flows` for the orders,
  `misses` for the arm, `answers` (the minutes a model takes, for all of them) for compute, and `stops` for the assistant. Each is a
  list with one value for each number of steps lit. The model knows these five kinds of effect, and no role.
- **The rates and times are the model's**, so no file can starve the line.

So what a learner sees is what they built. With only the Order reader, a few cars a shift come out and some are wrong. With the Quality gate
whole, few faults leave.

### Played, and what it costs

The hall is a panel, `hall`, which mounts moonglass's Simulation template with this model and a stage of Moonforge's: the transport, the
seed, the parameters and the measures are the template's. The stage is `{ kind: 'mounted' }` with a canvas of its own, since the hall needs
a press on a machine, which a `2d` stage does not offer. A 2D stage that says what is under the pointer is asked of moonglass in general
words. When it is there, the hall's stage becomes a `2d` one.

- **At rest it costs nothing.** It is drawn once when it opens, and again only when the step, the size, the look or the record changes.
  It opens paused, and asks for no frame while paused, hidden or behind another tab. A run that plays stops at the end of its shift.
- **Playing**, it draws once for each step the template plays, and no more. The target is a whole frame under 4 ms at 1920 by 1080, with
  every machine and 500 marks on the line. That is a target for its card's browser check, not a measure.
- **How big it gets.** A hall is at most 64 by 36 tiles: eight stations, eight areas of up to six machines, and an area for each of the
  person's own projects up to eight. In the first version the whole hall fits the pane, with no panning and no zoom. A tile is at
  least 12 pixels, and a pane too small for that says so and offers a window of its own
  ([0007](decisions/0007-any-panel-has-a-window-of-its-own.md)).
- **With reduced motion**, marks jump from station to station and do not glide, and Continue does not ease.

### Continue

**Continue** stands in the hall's head. It goes to the next lesson not yet passed, in the order of the tree. The view marks that lesson's
machine and its unlit step, and the lesson's notebook opens. A press on any machine shows its steps, each with its lesson. A press on a
step opens that lesson, passed or not.

## 6. The first minutes

The first time the Factory workspace is opened, the hall opens with the empty factory drawn as an outline. Over it is one sentence, "What
should this factory make?", and two buttons:

- **Build a car factory.** The car file is taken as the package ships it, the hall fills with its line, and the first lesson's notebook
  opens beside the hall. That is one press.
- **Tell your agent what you'd like to make.** This is shown only where an agent is connected: a runner that starts signed in
  ([0028](decisions/0028-agents-programs-are-found-each-start-and-offered-once-signed-in.md)), or an app over MCP
  ([0025](decisions/0025-an-app-connects-over-mcp-by-an-address.md)). The Ask panel opens with "Set up a factory that makes " written
  in its box, and the cursor at its end. The person types "plastic pipes" and sends.

**Where no agent is connected** there is one button. Under it is a line: "With an agent connected, it can set up a factory of whatever
you'd like to make." Connect stands beside the line. Anybody can also open the factory file and write it by hand: *Open as a file*
opens it as an editor tab, and it is checked each time it is written.

Nothing waits on the choice. A lesson opened from Projects before it is made takes the car factory as it ships. *Make another factory* stays
in the hall's menu, and every pass is kept across the change.

### What the agent is told

The agent's instructions in this workspace (`HOW`, `src/ask/helper.ts`) gain this, with the roles' lines and the car file put in from the
package:

> This workspace is a factory the learner builds AI for. Its hall is drawn from one factory file, JSON, whose form is below with a whole
> example, the car factory. When the learner asks for a factory, write one from their words:
> - what it makes, and its materials and products, with each product's options;
> - its line, two to eight stations in the order things are made;
> - two to twelve faults a product can have;
> - and, for each of the five areas below, a name, what it does and a name for each step, in this factory's own words.
>
> Use plain words in sentence case. Name no real company, brand or product of one, and no game. Pick shapes, tints and marks only from
> the lists. Write no figures: the hall has its own. Run `hall.check` with your file and mend what it says until it says nothing. Then run
> `hall.set`, and tell the learner in two lines what you made and that the first lesson is open. If what they asked for cannot be a
> factory, say so and offer the nearest one that can.

### The primitives the agent writes with

| Act | What it does |
| --- | --- |
| `hall.check file=…` | Checks a file and answers its refusals, or that it fits. It changes nothing |
| `hall.set file=…` | Checks the file and sets it as this workspace's factory, with Undo. The hall redraws at once |
| `hall.car` | Takes the car factory as it ships, which is what the first button does |
| `hall.go` | Continue: goes to the next lesson's machine and opens its notebook |
| `hall.show machine=…` | Marks a machine and shows its steps, as a press on it does |
| `sim …` | Play, step, step back, seed and parameters, as for any simulation of the contract (0027) |

Each is said the same from the page and from `./moonforge do`, and `src/level.ts` holds them level with the commands. The file is the
person's own once it is set, kept as `moonforge.hall.factory` with the one before it for Undo. The car file taken as it ships is kept as
`{ "ships": "car" }`, so a newer package's car file reaches it. A car file the person changed is their own, and no update changes it.

## 7. The factory in a lesson's notebook

A lesson of the factory opens as its notebook (moonforge-64). This design adds two lines to it, and nothing else. It needs two places in the
notebook, which that design is asked to keep: one in its head, and one in its foot.

- **In the head, under the lesson's name:** "In the hall: the Camera judge of the Quality gate", with *Show in the hall*. It is one line.
- **In the foot, once the lesson is passed:** "The Camera judge is in place. The Quality gate now holds back 7 cars in 10 with a fault."
  Continue stands beside it.
- **The lesson's words take the factory's names.** In a factory lesson, `{product}`, `{orders}`, `{fault}` and the rest of the words are
  put in, and so are `{inspect}` (the area's name), `{inspect.judge}` (a step's name) and `{line.fit}` (a station's name). The notebook does
  this as it draws the words. The lesson's file keeps its braces, so an edit or an update is merged as before. `courses.mjs check` refuses
  a brace that names nothing the roles define.
- **What Learning taught is linked.** A fence `learn` lists lesson ids of Learning. The notebook shows them as "Learned in Building with
  AI: Questions with known answers", which opens that lesson in Learning. The check refuses an id Learning does not have.

Lessons of Learning get neither line, and their words are not touched.

## 8. What it does not do

- **It changes nothing in Learning.** It adds no line to Learning's lessons, records none of Learning's progress, and puts no factory
  around them.
- **It is not shipped now.** It is a package beside the app, as the owner set it. Part 10 says what shipping it later would take.
- **It is no gate.** Every lesson opens from Projects whether its step is lit or not. No lesson waits on a machine, a score or another lesson.
- **It is not an open world.** There is no figure walking, no camera to fly and no ground beyond the hall.
- **It is modelled on no game.** It does not collect, craft, unlock, research or level up. It has no points, streaks, timers, sound, sprites or
  view at an angle. Its words are a factory's plain words.
- **A factory file runs nothing.** It is data, checked and drawn. Nothing in it is fetched, and nothing of it leaves the machine.
- **No figures are written by the agent**, so a factory cannot be made that does not work.

## 9. Build order and size

Each card leaves the app whole. Sizes are rough line counts of code and tests, as a guide to splitting, and no promise.

| Card | What | Waits on | Size |
| --- | --- | --- | --- |
| 1 | **The package.** `moonforge-factory` with `hall/roles.json`, `hall/car.json`, `hall/pipe.json`, a README and its own gate | nothing | 300 |
| 2 | **The file's check.** `src/hall/file.ts`, `hallProblems`, every refusal of part 2 as a test | 1's files, or fixtures | 450 |
| 3 | **The record.** `src/passed.ts`: written by a right Check and by Done, in a workspace with a hall alone; Forget in Settings | nothing | 250 |
| 4 | **The layout.** `layHall`, pure, with tests at the largest hall and for a person's own projects | 2's types | 350 |
| 5 | **The model.** `hallModel` on the contract, its five kinds of effect, held by `modelProblems` and `replays` | 2's types | 400 |
| 6 | **The hall.** The panel, the stage drawn only on a change, a press on a machine, Continue, and a browser check of frames at rest | 4, 5 | 600 |
| 7 | **The first minutes and the agent.** The two buttons, the agent's words, the `hall.*` acts, `level.ts`, `./moonforge do`, the build carrying a package's `hall/` | 2, 6 | 450 |
| 8 | **The data of a lesson.** The `hall` fence, data made from the file and seeded, and `courses.mjs check` against both files | 1, 2 | 350 |
| 9 | **The notebook's two lines.** The head and the foot, the braces, the `learn` links | moonforge-64's notebook, 8 | 300 |
| 10 | **The first lessons.** Work orders and Inspection, four lessons each, written and read by the council | 1, 8 | 8 lessons |
| 11 | **Read by somebody learning**, pictures, the package's README | all | |

Cards 1, 2, 3 and 10's writing can go to four workers at once. Cards 4 and 5 can go to two more as soon as 2's types are set. Cards 7, 8 and
9 can go in parallel after 6.

**Cut from the first version**, each a card for later:

- The areas of the robot arm, compute and the floor assistant: drawn as outlines saying they come later.
- What a learner's own answer computes flowing into the run, such as the threshold they chose setting what the gate catches.
- Panning and zooming the hall, and a hall larger than one pane.
- More than one machine in an area: a second part of a project.
- Factory files from other packages, and offering more than the car factory.
- A car file the person changed taking the package's later changes by a merge.

## 10. Shipping it later, as a default workspace

The owner said it may come with the app one day. That would take:

1. **Every project's lessons written, and read by somebody learning**, as any lesson is before it counts as done.
2. **Its courses moved into the app's `courses/`**, each file saying `in: factory | Factory`, as the history of mathematics came
   ([0022](decisions/0022-the-history-of-mathematics-is-a-workspace-of-its-own.md)). Whoever had the package keeps all they made, by the
   ids it had.
3. **`hall/` carried by the app's build**, as the package's was.
4. **A decision that supersedes 0033's "not shipped"**, saying whether a fresh install still opens on Learning, as this design assumes,
   or on the factory.
5. **The size it adds held to Moonforge's budgets**, and the hall's frames at rest held by the browser check.

## 11. The rules it meets

| Rule in `AGENTS.md` | How |
| --- | --- |
| Lean on the three it stands on | moonglass's Simulation template, contract, transport, plot and dock are used whole. A 2D stage that says what is under the pointer is asked of moonglass. Mythwright runs what a lesson's program needs, as today |
| What is written here, and why | The layout, the model's effects and the file's check are about this workspace, which nothing beneath knows |
| As few outside packages as possible | None is added. JSON was chosen over TOML because TOML would need a parser |
| Written as if public; names no company and no tool | The package and its files name none, and the agent is told to name none |
| The repository comes with Learning alone | The factory is a package beside it |
| What it stands on does not know it | What is asked of moonglass is asked in general words |
| What a person can do, the agent can do | Every command of the hall has an act in part 6. Forget the lessons passed is the person's alone, with its reason in `level.ts` |
| Names in the tree | The workspace's projects, parts and lessons follow 0016. The factory's names are no tree names |
| Tests are the specification; errors say what to do next | Each card names its tests, and every refusal is a sentence that says what fits |
