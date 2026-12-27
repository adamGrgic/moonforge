# The factory: a workspace whose lessons build the AI that runs it

**It is being built, two lessons first, and none of it ships yet.** The owner said yes to that on 2026-12-26: they try the two lessons, and then
say whether it goes on (part 11). Built, each with its tests, are the file's check (part 2), a lesson's data (part 1), a result from Check to where
it is kept (part 4), the hall for those two lessons (part 5), its first minutes (part 6, all but the agent's part) and the factory on a lesson's page
(part 7). The app has it all where the package stands beside it as it is built, and has no hall anywhere where it does not. It was decided in
[decision 0033](decisions/0033-the-factory-is-a-workspace-of-its-own-whose-lessons-build-its-ai.md) (cards moonforge-67 and moonforge-128),
and was revised on 2026-12-26 to what the council's five seats asked in two readings. What is said of today was read at `ca7141f`.

The owner, 2026-12-23: not an open world, but something simpler and flat. You stand in a factory and build out what runs it. A car
factory comes by default, or your agent sets up another from words you type. The factory is **a workspace of its own**, beside
AI Fundamentals, and is not shipped now. Its lessons are **literal, not a metaphor**: each builds a working piece of the AI that runs
the factory, and what that piece was measured to do is what the hall then does.

A few words, used the same way all through:

| Word | What it means here |
| --- | --- |
| **the factory** | the workspace, called Factory, and the package it comes in, `moonforge-factory` |
| **the hall** | the flat view from above of that factory: the line, its stations and the areas beside it |
| **the factory file** | one JSON file that says what this factory makes, and what each thing in it is called and looks like |
| **the roles** | the package's list of the AI pieces any factory has: what each does and the steps it is built in |
| **an area** | the place in the hall of one project of the workspace, such as the Order office. Its **machine** is what stands there |
| **a step** | what one lesson puts in place: one fitting of a machine. It is **lit** once the lesson is done |
| **a cell** | a piece of code on a lesson's page, with a Check my answer of its own. The app's code calls it a step; this page does not |
| **a result** | a few whole numbers a right Check hands over, such as 12 of 100 faulty cars missed. It is the learner's |
| **a shift** | one run of the hall: 480 minutes, from one seed. A **seed** is the number chance begins from: the same seed, the same shift |

## The shape, in short

| Asked | Answer |
| --- | --- |
| Where it is | A package beside the app, `../moonforge-factory`, which is a workspace of its own as 0014 says. AI Fundamentals does not change |
| What its lessons are | Five projects, one for each AI piece: work orders, inspection, a robot arm, the compute room and a floor assistant |
| How a lesson changes the hall | A lesson done lights its step. Its result, the learner's own numbers, sets what the step does in the next shift |
| Whose the numbers are | The learner's, for every step they built: what their code made of a stand-in's mistakes. The others are the hall's own, and are listed as that |
| What a factory is made of | One checked JSON file. It comes as a car factory, and the agent can write another from the learner's words |
| What it needs | No agent, no account and no network. Its lessons run as the app's Python lessons do today, with Python 3 on this computer |
| What comes first | One lesson each of Work orders and Inspection, the whole way. The owner tries them, and says whether the six others follow. The courses they lean on are in Python, as they are |

## What is there today

- **Packages are workspaces.** A folder `../moonforge-…` with `courses/` in it is a package, which the `moonforge` script finds. Each of
  its courses is a workspace, or in the one its files name with `in:` ([0014](decisions/0014-it-comes-with-learning-and-packages-are-workspaces.md)).
  Two packages that give one id two names are refused as they are packed. One that is taken away and put back has its workspace again.
- **Progress is kept, for every lesson** (`src/progress.ts`). `moonforge.done` holds the lessons done, for the whole app, and one done
  stays done. `moonforge.right` holds, with each part, the files whose answers were right. A step after the first is
  taken out of it where an update changed its code in more than its comments, and is put in `moonforge.again` beside it until it is right
  again ([how that is told](languages.md#how-a-lesson-is-held-today)). A lesson is done once each of its cells with a check is right. What
  two windows change at once in any of these lists is put together, so neither loses what the other did.
- **A verdict belongs to what it checked** (`said` in `src/bench.ts`). Where the code, what the lesson works on or the check itself was changed
  meanwhile, it is thrown away, and the cell says which.
- **A check runs inside the learner's own program.** `joined` (`src/program.ts`) puts the lesson's tests after the code. They print `@ok`
  and `@no`, and in a lesson of the factory `@result`, which the app reads in what was printed.
- **The runner is sent `{ code, language, allow }`** and no files (`src/programs.ts`). The app's server hands those on to its Mythwright.
  Python goes this way. JavaScript does not: it runs in the page, in a frame that reaches nothing (`src/runner/`).
- **A lesson is one page.** Its title is at the top, then its cells. The column beside it follows the cell in focus, and shows what a
  program printed. A cell runs when it is pressed ([0035](decisions/0035-a-cell-runs-when-it-is-run-and-goes-on-from-those-above.md)).
  What a check says stands under its cell, with the way on: the next cell, or the next lesson. The page has no foot.
- **Other panels open as tabs** among the page's own (`openOnPage` in `src/page.ts`), or in a window of their own.
- **Simulations on moonglass's contract** play through its Simulation template
  ([0027](decisions/0027-a-simulation-that-steps-is-written-to-moonglass-s-contract.md)). A model is `meta`, `init(params, seed)`,
  `step(state)` and `measures(state)`, pure and seeded. A stage is drawn (`2d`) or mounted. A `2d` stage does not say what is under the pointer.
- **The agent does what the person does**, by an act for each command, at once and with Undo
  ([0018](decisions/0018-the-agent-does-what-the-person-does.md), [0021](decisions/0021-an-agent-changes-the-workspace-at-once-from-the-page-or-the-command-line.md)).

**What the earlier car factory taught.** Motorworks (2026-12-11) was a simulator one agent built on moonglass, in 3D. Its plain data was its easiest
part, so the model here is plain data. Its 3D view asked for 60 frames a second while paused, so the hall is flat and its rule at rest is tested. A real
company's names held up its publishing, and its figures had to be tuned, so the factory file holds plain names and no figures.

## 1. The workspace and its lessons

The package `moonforge-factory` is a repository of its own, beside the app, written as if public. It holds:

- `courses/`: the workspace's five projects, each a course whose files say `in: factoryhall | Factory`. The id `factory` is
  another package's, which people have already.
- `hall/roles.json`: the roles (part 3), and `hall/car.json`: the car factory (part 2).
- `hall/pipe.json`: a pipe factory, kept only so that the tests read a second file. It is never offered.
- The app knows no car. It knows that a workspace may have a hall, and the few kinds of thing a step can do (part 3).

### The five projects

Each project is an area of the hall, and each lesson a step of its machine. A lesson leans on lessons of AI Fundamentals and links to them by id.
It never teaches them again: it puts them to work together, on a decision with a cost.

| Project | Its four lessons | Leans on, in AI Fundamentals |
| --- | --- | --- |
| **Work orders** | 1 · Read one order. 2 · Hold it against the catalogue: a field that names no option goes to a person. 3 · When it is unsure, ask: also an order that contradicts itself. 4 · The build sheet, held to the order: what the line follows, and how often it is wrong | `talk1-tokens-py`, `talk3-examples-py`, `inject1-known-py`, `evals1-known-py` |
| **Inspection** | 1 · Cars whose answer is known. 2 · Two ways to be wrong: a fault that leaves, a good car held. 3 · A model as the inspector, checked against people. 4 · Hold it back, or let it go | `evals1-known-py`, `evals1-enough-py`, `evals1-credit-py`, `evals2-people-py`, `evals3-before-py`, `evals3-gate-py` |
| **A robot arm** | 1 · What counts as a good fit. 2 · Try, and keep the best. 3 · Still try now and then, and what trying costs while the line runs. 4 · On the line, judged on places it never tried | `rl1-wish`, `rl1-machines`, `rl1-hope`, `rl1-policy` |
| **Compute** | One queue of orders and cars, one budget of memory and time. 1 · What one answer costs. 2 · Many at once: a shorter queue, a longer wait for the first. 3 · Smaller numbers: more fits, and some answers go wrong. 4 · One room for every model, with a promise on the slowest | `cheap2-work-py`, `serve1-batch`, `cheap1-round-py`, `cheap1-lost-py`, `serve1-percentile` |
| **A floor assistant** | 1 · Tools it may use: look up a build sheet, count the parts. They only read. 2 · Find it in the handbook. 3 · What it must never do: an order hidden in a handbook page is only words. 4 · A person says yes before a line stops | `agents1-ask-py`, `ret3-prompt-py`, `inject2-tool-py`, `inject3-leave-py` |

- **Compute** measures throughput, waiting, memory and answers right together. Smaller numbers save memory. Whether they save time is
  measured in the lesson, and not taken as given.
- **The floor assistant's one tool that acts** stops the line. The app holds it: it shows the person that one stop, and does it only at
  their press. No sentence in a prompt can say yes for them.
- The names are general, to be right in any factory, and follow the guide ([0037](decisions/0037-names-follow-a-guide-and-no-rule.md)).
- **All 22 of these lessons are in Python.** Sixteen were in JavaScript, and were turned as the plan of 0032 says, under new ids that end in `-py`.
  The arm's four, `serve1-batch` and `serve1-percentile` were always in Python, and keep the ids they had.

### Four rules for whoever writes a lesson

1. **It begins from less code than the lesson it leans on.** `evals1-known-py` begins from 47 lines, blank ones counted.
2. **Its Try it asks for one decision only a factory has, and both sides of the decision are numbers the learner sees**, in the check or in the
   hall. For the first eight:

| Lesson | The decision | Its two sides, as numbers |
| --- | --- | --- |
| Read one order | Which examples the reader is given with every order | Orders misread, and what an order costs to read |
| Hold it against the catalogue | How near to an option a word must be to be taken for it | Wrong words let through, and good readings sent back |
| When it is unsure, ask | How unsure is too unsure | Orders misread, and questions a person must answer |
| The build sheet, held to the order | Which of two readers to keep: one misreads more colours, the other more bodies. The lesson gives both costs | Cars painted again, and cars scrapped |
| Cars whose answer is known | How many faulty cars to set aside to judge an inspector by | Cars set aside, and how far its score swings |
| Two ways to be wrong | Which of two inspectors costs less. The lesson gives both costs: a fault that leaves, and a good car held | What each inspector costs by its misses, and by the good cars it holds |
| A model as the inspector | How sure the stand-in must be for a thing to be called a fault | Faulty cars missed, and good ones called |
| Hold it back, or let it go | How sure the call must be for a car to be held | Faulty cars let go, and good ones held |

3. **Its words say that Check judges on things the program has not seen.** So Run and Check may well give two different counts.
4. **As it begins, the program prints the first three of what it works on**, each car with what was seen on it, and each order with its words.

**"A model" in a lesson is a stand-in written in the lesson, and the lesson says so**, as those of AI Fundamentals do: a few lines that
answer as a model would, with mistakes that come from a seed. The learner writes what stands round it: what it is given, what is checked,
what is done with its answer. That is what the hall shows, and not how good a real model would be.

### A lesson's data

A lesson works on this factory's own things. Moonforge makes them from the factory file, seeded, and the same each time. A fence says
which step the lesson builds and what it needs, by count:

````markdown
```hall
step: inspect.judge
data: cars good 300 faulty 100
```
````

- **Two sets are made**, each of that size, from two seeds. The learner tunes on the first. The check judges on the second.
- **100 faulty cars**, because a share of 0.7 measured on 100 swings by about 0.09 either way, and on ten by 0.29. That is what
  `evals1-enough-py` teaches. Orders are 300 plain and 100 hard, `data: orders plain 300 hard 100`: a word misspelt, a word that is no option, or two
  words for one option, of which the later stands. A set has at most 400 cars or orders. The gate's set is of called cars, 100 faulty and 300 good
  that a stand-in called: `data: calls good 300 faulty 100`. That one comes with the gate's lesson, and is not made yet.
- **A car is what is on it**: none to three things, at most two faults and two things that are no fault (`ordinary` in the file).
- **The stand-in is given a car and says, of each thing seen on it, what it takes it for and how sure it is, from 0 to 1.** It is wrong about
  some, by a seed, and less often where it is sure. The learner's code is handed what the stand-in said, never what was there. The stand-in for
  orders says each field it read, how sure it is, and how near the word is to an option. The check knows the answers, and counts by itself.
- **Which car has what, which order is hard and how, and what the stand-in misreads, is drawn from the seed alone.** So are its two numbers. The file
  gives only the names. So an answer that is right in one factory is right in every one.
- **The sets hold more faulty cars than the line makes**, one in four against one in ten, so that a judge can be measured. A lesson that weighs
  costs weighs them at the line's share, which it is given, and says why the set has more. It matters: where a fault that leaves costs as much as five
  good cars held, the careful judge of part 5 is the cheaper on the set, and the easy-going one on the line.
- **A right answer has room.** The check sets a most for each way to be wrong. A lesson that hands over a result brings two right answers of
  different trade-offs, and one that sorts good from bad brings two that must fail: hold everything, and hold nothing. `courses.mjs check` refuses
  one that brings fewer, or a right answer that hands over no good result.
- **Its tests are written over the data's fields**, never its words. `courses.mjs check` runs each lesson, with all those answers, against both
  of the package's files: every factory file in `hall/`, beside the `courses/` folder the lesson is in. Where there is none, it says so and fails.
- **The further answers are fences of the lesson**: `python answer easy-going` for another that is right, and `python fails hold-all` for one that must
  fail. The check alone reads them, and they are never packed.

What the program finds, in `HALL`:

| | Each one has | `HALL["answers"]` says, in the same order |
| --- | --- | --- |
| `HALL["cars"]` | `product`, and `seen`, a list of things: `what` it is, what it is `taken` for (`"fault"` or `"ordinary"`), and how `sure` the stand-in is | Whether the car has a fault, `True` or `False` |
| `HALL["orders"]` | `words`, the order itself; `product`; `kind` (`"plain"`, `"misspelt"`, `"unlisted"` or `"twice"`); and two readings, `read` and `shown` | The words that were ordered, one for each option |

A reading is a list with one field for each option: `option`, `word`, how `sure`, and how `near` the word is to an option, 1 where it is one. `read` is
how the stand-in reads the order by itself, and `shown` how it does once it was shown an order of the same kind. An example never makes a reading
worse. It always reads the product right, and misreads at most one option of an order.

### How the data reaches the program

| | A. A file beside the program | B. In front of the program | C. Made by the program |
| --- | --- | --- | --- |
| What it is | `cars.json` is sent with the code, and the program opens it | A whole line of its own before the program, `import json; HALL = json.loads("…")` | A short maker in the lesson, given the factory's words and a seed |
| The app's runner | A field more in the request, in the app's server and in Mythwright | As it is today: it is code | As it is today |
| In the page, once Python runs there | The file is handed to that Python as well | The same line | The same |
| `scripts/courses.mjs` | It writes the file as well | It puts the same line in front | The same |
| What the learner reads | Code that opens a file, which is no part of the lesson | `HALL["cars"]`, explained once | 30 lines that make the cars, with the answers in sight |
| Size | At most 192 KiB | At most 192 KiB | About 4 KiB |

**B was recommended, and is what is built.** The data occupies one complete line before the program. That line is taken off again wherever a line of the
learner's code is said, such as in an error. One function beside `joined`, `prepared`, prepares the program for Run, for Check and for the check of the
courses, so they cannot differ. Run is given the first set. Check has the second as well, `_UNSEEN`, as a line of its own with the tests, after the learner's code.

**The line says the data in few bytes.** Each word stands in it once, in a list. A thing seen on a car, or a field of an order, is a number that says which
it is and how sure the stand-in is. The line itself makes the table above of that, whole, and the learner's code is handed nothing else. As the line
stands first, a program cannot begin with `from __future__ import …`.

**The size is tested, not taken as given.** Mythwright runs a program of at most 262,144 bytes, which is 256 KiB, and refuses a larger one. The two data
lines, whole, after quoting and encoding in UTF-8, are held to 192 KiB of that together. The other 64 KiB are for the learner's code and the lesson's tests.
For the car factory the lines come to 12 KiB of cars or 43 KiB of orders, and to 151 KiB in the largest factory tried, with 400 orders in each set and the
longest names. So a set has at most 400, and a fence that asks for more is refused, in a sentence, as its course is packed. One test measures this with no
server, and another sends the largest through the carried Mythwright. The code that is kept is the learner's alone.

The estimate this design began with, 512 KiB, which decision 0033 still names, was made before what Mythwright takes was known.

## 2. The factory file

One JSON file, at most 32 KB. JSON, because the page reads it with nothing added, and an agent writes it reliably. It holds no number
but its own version, no address and no code. Nothing in it is run.

| Field | What it is | Rules |
| --- | --- | --- |
| `hall` | The version of the form, `1` | Required |
| `name`, `makes`, `says` | What the hall is called, what it makes, in the plural, and one sentence shown as it first opens | Plain words, at most 40, 24 and 160 letters |
| `words` | The factory's words for what the lessons speak of: `product`, `products`, `order`, `orders`, `fault`, `faults`, `worker`, `workers` | Every one, at most 24 letters each |
| `materials` | What comes in: `id`, `name`, `mark`, `tint` | One to six |
| `line` | The stations, in order: `id`, `name`, `does`, `shape`, `tint` | Two to eight |
| `products` | What leaves: `id`, `name`, `mark`, `tint`, and `options`, each a name and its words | One to six products. One to six options each, of one to eight words, at least one of two or more. A name or word is at most 24 letters |
| `faults` | What can be wrong with a product | Two to twelve, each at most 80 letters |
| `ordinary` | What can be seen on a product and is no fault | Two to twelve, each at most 80 letters, and none of them a fault |
| `areas` | One for each role: `name`, `does`, `shape`, `tint`, a name for each of its `steps`, and what its role asks besides | Every role, and every step of it |

- **An id** is lower case letters, digits and `-`, at most 24, unique in its list. **A name** is plain words in sentence case, with no
  markup and no braces. **`does`** finishes "The Stamping press …", in at most 80 letters. The hall says it as a sentence of its own under
  the name, "Presses steel into panels.", since no article fits every name.
- **A step's name says what the step does, never a device.** A name such as "Camera judge" claims a camera the lesson does not have.
- **A shape** is one of `press`, `cell`, `booth`, `belt`, `tank`, `drum`, `rack`, `desk`, `gate`, `bay`, `arm`, `room`, `cabinet`, `screen`, `track`.
- **A tint** is one of the look's eight, `red`, `orange`, `yellow`, `green`, `teal`, `blue`, `violet`, `grey`, and never a colour value.
- **A mark** is how a thing is drawn on the line: `square`, `dot`, `ring`, `bar`, `diamond`.

### The car factory, whole

```json
{
  "hall": 1, "name": "A car factory", "makes": "cars",
  "says": "Steel and parts come in at one end and cars leave at the other. What you build runs everything in between.",
  "words": { "product": "car", "products": "cars", "order": "work order", "orders": "work orders",
    "fault": "fault", "faults": "faults", "worker": "line worker", "workers": "line workers" },
  "materials": [{ "id": "steel", "name": "Steel coil", "mark": "ring", "tint": "grey" }, { "id": "parts", "name": "Crate of parts", "mark": "square", "tint": "yellow" }],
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
  "faults": ["A scratch in the paint", "A door that does not close flush", "A wheel nut left loose", "A badge missing"],
  "ordinary": ["A drop of water on the bonnet", "Dust on the roof", "A paper tag on the mirror", "Film still on the seats"],
  "areas": {
    "orders": { "name": "Order office", "does": "reads each work order and writes the build sheet the line follows", "shape": "desk", "tint": "blue",
      "steps": { "read": "Order reading", "check": "Catalogue check", "unsure": "Questions to a person", "sheet": "Build sheet count" } },
    "inspect": { "name": "Quality gate", "does": "looks over every car before it leaves", "shape": "gate", "tint": "yellow",
      "steps": { "known": "Cars of known answer", "score": "Count of misses", "judge": "Fault finding", "gate": "Holding back" } },
    "arm": { "name": "Windscreen robot", "does": "learns by trying where the windscreen sits", "shape": "arm", "tint": "teal", "at": "fit", "places": "the windscreen",
      "steps": { "reward": "Fit scoring", "try": "Trying places", "explore": "Trying now and then", "learned": "Placing on the line" } },
    "compute": { "name": "Compute room", "does": "runs every model in the hall", "shape": "room", "tint": "violet",
      "steps": { "count": "Work count", "batch": "Many at once", "small": "Smaller numbers", "share": "Sharing the room" } },
    "assistant": { "name": "Floor assistant", "does": "answers the line workers' questions on the floor", "shape": "screen", "tint": "green",
      "steps": { "tools": "Looking things up", "handbook": "Finding the page", "guard": "Refusing hidden orders", "ask": "Asking before a stop" } }
  }
}
```

### How it is checked

`hallProblems(text, roles)`, in `src/hall/file.ts`, is pure. It is run by the page before a file is used, by the act that sets one, by
`./moonforge do hall.check`, and by the package's own gate. It answers sentences, none where the file is right. Each names the place in the
file and says what would fit. Until there are none, the hall stays as it was.

| What is wrong | What the refusal says |
| --- | --- |
| Not JSON | `The file is not JSON: at line 14, column 3, a comma is missing before "trim".` |
| One key twice in one object | `products[0].options has "colour" twice, and only the last would be read. Give each option a name of its own.` |
| A field it does not know | `The file has a field "sprites" that a factory file does not have. Leave it out.` |
| A role with no area | `areas has no "compute": every factory has the five areas orders, inspect, arm, compute and assistant.` |
| A step not named | `areas.inspect.steps has no "judge": the area has four steps, known, score, judge and gate, and each needs a name.` |
| A shape, tint or mark it cannot draw | `products[1].mark is "star": a mark is one of square, dot, ring, bar or diamond.` |
| A station that is not there | `areas.arm.at is "glass", which is no station of the line: the stations are press, weld, paint and fit.` |
| Two of one id | `line has two stations with the id "paint". An id is used once in its list.` |
| Products a reader cannot tell apart: one name, or one within another | `products[2].name is "Estate long", which holds "Estate", another product. Give each a name that is not in another's.` |
| A product named by one of its own options | `products[0].name is "White hatchback", which holds "White", a colour of its own. Call the product something else.` |
| No options, or an option with no words | `products[1].options.colour is empty: an option has one to eight words.` |
| One word twice in a product | `products[0].options has "Grey" as a colour and as a trim. An order that says "Grey" could mean either: use a word once in a product.` |
| Two options of a product the reader cannot tell apart | `products[0].options.colour has "Blue" and "Dark blue", and an order for the second names the first too. Use words that are not within one another.` |
| Nothing to choose | `products[2] has one word for every option, so no order for it can be wrong. Give one option two words or more.` |
| Nothing seen that is no fault | `ordinary is missing: name two to twelve things seen on a product that are no fault, such as "Dust on the roof".` |
| A thing on both lists | `"Dust on the roof" is in faults and in ordinary. It is one or the other.` |
| A name that is not plain words | `products[1].name is "ESTATE_V2": a name is plain words in sentence case, such as "Estate".` |
| Too long, too many or too large | `faults[3] has 112 letters: a fault is at most 80.` |

**Options are told apart by the rule the order reader itself uses**, one function for both: capitals are left out, and an option is named where all its
words stand in the order. Within a product, two option values must remain distinguishable under it. The tests have two that differ only by
capitals, and one within another. The check cannot tell a company's name, or a step named for a device. The agent is told of both (part 6), and
the person sees every name.

**The same rule is asked of a whole order**: "Dark blue" with "Light leather" names "Light blue" too, so a product cannot have all three. Beyond
the table, a value of the wrong kind, a field left out, a thing named twice in one list, an address, and a number written in any text but an id are refused.
Names, `makes`, `says` and `words` are plain words. A description (`does`, `faults`, `ordinary`) may hold any mark, since it is only data.

**Every word in the file is data**, whoever wrote it. Factory words are encoded as data wherever they enter a program, a lesson, a refusal or a message
to the agent. The page draws them as text, never as markup. For a model they stand in a marked block that nothing in it can end. That cannot promise that a
model will not follow what it reads there. So no word from a factory file grants permission to act: the application checks that permission separately.
The tests put quotation marks, apostrophes, backslashes, new lines and what reads as an instruction into the file's descriptions, and have a refusal that quotes
such a value. They look at the page, the program as it is run, and `screen.md`. And an order and a handbook page say "stop the line", and it does not stop.

## 3. The roles, and what a step does

`hall/roles.json` is the package's, and versioned with it. It says each role's steps in the order of the lessons, what the role asks of a file, and
**what each step does, by its id**. How many steps are lit is never asked. An excerpt:

```json
{
  "roles": 1,
  "inspect": {
    "is": "Looks over every product before it leaves, and holds back what fails.",
    "steps": {
      "known": { "is": "Products whose answer is known.", "does": "counts", "lights": ["with a fault"] },
      "score": { "is": "Both ways to be wrong, counted.", "does": "counts", "needs": ["known"], "lights": ["faults that left", "good ones held back"] },
      "judge": { "is": "What a stand-in reads, and your rule for calling a fault.", "does": "calls", "gives": "sorting",
        "bad": "a faulty product", "good": "a good product",
        "says": "On {products} it had not seen, it missed {missed} of {bad} faulty ones, and called {stopped} of {good} good ones." },
      "gate": { "is": "What is called is held back.", "does": "holds", "needs": ["judge"], "gives": "sorting",
        "bad": "a faulty product that was called", "good": "a good product that was called",
        "says": "On called {products} it had not seen, it let {missed} of {bad} faulty ones go, and held {stopped} of {good} good ones." }
    }
  }
}
```

**A step that counts** lights a measure, which reads "Not counted yet" until then. **A step that acts** changes the run, by its own result. Each
does its part alone and in any order, and lights nothing for another:

| Step | Alone | Beside what it needs |
| --- | --- | --- |
| Nothing built | A person reads the orders, one in four minutes, and misreads none. Every car leaves, with its faults. No count of faults is known | |
| `read` | Orders are read as they come. As many are misread as your reader misread, and each costs what yours cost to read | It needs nothing |
| `check` | Nothing: a person's reading has nothing to catch | With `read`: a reading that names no option goes to a person, as often as your check caught it. So do the good readings it stopped. A reading of another option than was ordered passes it. A check that catches more sends more questions to the one person, who answers one in ten minutes: fewer cars may be made in the shift, and fewer of them are wrong. |
| `unsure` | Nothing: there is no reading to doubt | With `read`: a reading of another option goes to a person as often as yours asked. So do the right ones it asked about for nothing |
| `sheet` | Counts "orders misread": none, while a person reads | With `read`: how many of the orders the line was sent were wrong, after a person's answers. One that a person put right is not counted |
| `known` | Counts "cars with a fault" | It needs nothing |
| `score` | "Not known", and beside it "There is no car whose answer is known" | With `known`: counts "faults that left" and "good ones held back" |
| `judge` | A car it calls gets a mark, and leaves all the same | It needs nothing |
| `gate` | Holds nothing back: nothing was called | With `judge`: holds what was called, as your gate did |

**The hall's own figures** stand together in it, as *The hall's own figures, not yours*: how often each lesson's stand-in misreads; one order in four is
hard, as in the lessons' sets; a person takes four minutes for an order and ten for a question; a person misreads none; one person reads and answers;
a product is one minute at each station; and what the learner sets by hand, the orders an hour and the share of cars with a fault. At 60 orders an hour that one
person is full once one order in ten is asked about.

A role or a step added later goes by the role's own words until the file names it. **In another factory only the names change.** In the pipe
factory the Quality gate is a Pressure test bay, Fault finding is Leak finding, and the arm places a coupling at the Coupling station.

## 4. Done, measured, and how a result reaches the hall

**Done** is what the app keeps already, in `moonforge.done`, and it lights the step. No second record of it is made. **Measured** is another
thing: what the learner's code came to, and on what.

### From Check to the hall

This much is built.

1. **The tests count** on the second set, inside the run, and hand over what they counted by one function that stands beside `check`:
   `_result(bad=100, missed=12, good=300, stopped=31)`. It prints one line more: `@result {"bad": 100, "missed": 12, "good": 300, "stopped": 31}`.
   The tests need no `json` of their own, a name the learner may have used. Only a lesson with a `hall` fence has the function.
2. **The app reads that line** where the answer is right. `readOutput` knows the mark, as it knows `@ok`. A lesson of several cells hands
   over from its last that is judged, and nothing is said of one that an earlier cell prints.
3. **`handedOver` (`src/hall/measured.ts`) says whether it is a result.** `resultProblems` (`src/hall/results.ts`) holds it to its form: these fields
   and no others, whole numbers, and no part above its whole. Then it is held to the step, whose form `roles.json` names, and to the `hall` fence: on
   cars it has as many bad and good ones as the data was made with, a reader's `orders` are all there were, and what sorts readings has no more than
   there were orders. A step that acts needs exactly one that fits. Where it is missing, there twice or does not fit, the answer stays right, the cell
   says why, and the step is left at "Measure again". A step that only counts needs none, and nothing is said of one.
4. **Before a verdict or a result is kept**, the code, data and check revisions captured when Check began are compared with all three now in use.
   If any differs, both are thrown away. In a lesson of no factory the code and the check are held to this too.
5. **It is kept**, and the hall's model takes it in. The hall never runs the learner's code.

There are two forms. `sorting`, above, is for `check`, `unsure`, `judge` and `gate`: how many bad ones got by, and how many good ones were
stopped. `roles.json` says what is bad and good for each. For `check` a reading that names no option is bad, and for `unsure` one of another option
than was ordered. For both a reading as ordered is good, misspelt or not.

`readings` is for `read`: `{ "orders": 400, "wrong": 40, "unlisted": 36, "tokens": 38400, "first": { "colour": "Green", … } }`. `orders` is at least 1.
`wrong` is another option than was ordered, and `unlisted` a word that is no option. Either is a wrong car, no order is counted in both, and together they
are never above `orders`. `tokens`, the pieces of text a model reads, is all the reader was given for these orders, its examples each time: here 96 an
order. The check sets its most by the number of examples, so long names make no answer wrong. `first` is how it read order 1: the word it read for each
field, by the field's name.
So Work orders hands over how often the reader is wrong, what it costs and how often it asks, and Inspection the faults missed and the good ones held back.

**It can be written by hand.** Today's check runs inside the learner's own program, so a line of theirs can print a `@result` too, and the app
cannot tell. That is left as it is: the hall is the learner's own, and nothing is won by it. Ending it takes a check outside the program. **And it can be
tuned.** A learner who changes their code until Check's counts look best has tuned on the second set. That is left as it is, and Inspection's first
lesson says so.

### What is kept

One value for each lesson, `moonforge.measured.<lesson>`, beside the part's code:

```json
{
  "v": 1, "step": "inspect.judge", "by": "person", "at": "2027-01-04T18:02:11Z",
  "result": { "bad": 100, "missed": 12, "good": 300, "stopped": 31 },
  "of": { "code": "5f0c2a917be4d863", "data": "b81e90d2443fa07c", "check": "07d9c6e1f25a3b48" }
}
```

- **It is bound** to the lesson, and by `revisionOf` (`src/revision.ts`) to the cell's code, its data and its check (`boundTo`). The check is the
  lesson's tests, the lines it has to print and the step it is of. Where any is another now, or a step that acts has no result, the step stays lit
  and says "Measure again". Until then the run goes as if it were not built.
- **One function says how a result stands now**, `standingOf` in `src/hall/measured.ts`, from what is kept and what a check would be of now: good, to be
  measured again, or none. Only a good one is handed on, so no result can be shown for other code than it came from.
- **A right check that hands over no good result** takes away one kept of the very same code, data and check. One kept of other code stays as it was,
  and is good again once that code is back.
- **A copy of the lesson's file**, made beside it, is practice: checking it hands nothing over.
- **A new factory** makes other data, so every result is to be measured again. *Measure again* in the hall runs each such lesson's Check in turn, as its
  own button does, and one new shift begins after the last. No lesson is opened for it, and what did not come right is said in the hall. The old file taken back makes the old results good again, where they were not measured over.
- **`by`** is `person` or `agent`, whoever asked for the check. The hall says "checked by your agent" where it was.
- **Two windows** that measure two lessons write two names, so neither loses the other's. Of one lesson the last right check stands.
- **Both lists of `src/progress.ts` are mended**, for every lesson. Each was written whole, so two windows could lose what the other finished, or bring
  back what it took out of `moonforge.right`. Now what a window adds and takes out is applied to the latest list kept, in one step. The tests finish
  two lessons at once, and take one out in one window as a lesson is finished in another.

**With updates** ([0015](decisions/0015-what-ships-and-what-a-person-changed-are-two-layers.md)): a new lesson adds one unlit step, and the
machine goes on. A copy of a part starts unlit, as practice. A lesson moved to another part would be new there, so the package moves none.
Since 2026-12-27 a lesson that the person moves is still done where they put it, but what its check measured stays in the part it left, and
the hall lights only what stands in a part that ships it.

## 5. The hall, and the simulation it plays

The hall is drawn from above, flat, on a grid of tiles: the entrance on the left, the dock on the right, the line between them. The Order
office stands by the entrance, the Quality gate before the dock, the arm at its station, the Compute room along the top wall and the Floor
assistant beside the line. `layHall(file, roles, tree)` in `src/hall/lay.ts`, a pure function, places them, so no file can lay a hall badly. A
project of the person's own is an area of plain benches at the end. The look is the app's own, with no pictures, shadows or glow.

| How a thing stands | How it is drawn |
| --- | --- |
| A machine with no step lit | A dashed hairline outline, its name in the faint ink |
| A step lit and measured, or lit and only counting | Its fitting drawn in the area's tint, and a square pip lit on the machine's edge |
| A step lit and to be measured again | Its fitting in outline, a hollow pip, and "Measure again" |
| A material, piece or product on the line | Its mark, 6 pixels, on the line's hairline |
| A car called, held back, or left with a fault | A short mark over it: called or held back at the gate, left with a fault at the dock. The last only once `known` and `score` are lit |
| An area not in this version | An outline, with "Comes in a later version" in the faint ink |

### The model

`hallModel(file, roles, lit, results)` in `src/hall/model.ts` makes a model of moonglass's contract. The four are closed over, so it stays pure.

- **A step of the model is one minute.** A shift is 480 of them, and stops by itself. Its parameters are `orders an hour` (10 to 120, 60 at
  first), `fault rate` (0 to 0.2, 0.1 at first) and `product`.
- **A measure is called by the factory's own words** (`measureOf`): where an order is a job ticket, the hall says "job tickets waiting", "job tickets
  misread" and "job tickets an hour". What was set by hand of the last goes on under another factory's word. The ids in `roles.json`, such as
  `orders misread`, are the same for every factory, and the names below are those.
- **Measures**: made, orders waiting, orders asked about, tokens read, cars called, held back; and those a step lights: orders misread, cars with a fault,
  faults that left, good ones held back. A measure of the contract is a number. One with no figure is left out of the model, and the hall
  says "Not counted yet" of it, with the step that will count it, or "Not known" where that step is built and there is nothing to know it by.
- **It knows five kinds of thing a step does**: `reads`, `asks`, `calls`, `holds` and `counts`. The later areas bring theirs.
- **Each order and car is given one number from 0 to 1 for every step, lit or not, in a fixed order**, and a car one more for its fault. A step acts
  on it where that number is below the share its result gives. So from one seed the same cars have the same faults. A judge or a gate that is no worse in
  either share lets no more faults leave and holds no more good ones. A reader, a check or a question rule that is no worse in either share sends the
  line no more misread orders.
- **Two results are held to each other by share, and not by count**: 10 missed of 50 is worse than 12 of 100.
- **Steps are taken as independent**: what your gate did to a called car in its lesson, it does to one your judge called. That is a choice,
  and the hall says it.

**Two right answers, one seed.** Worked out by hand for 480 cars, one in ten with a fault:

| | Judge: missed, called | Gate: let go, held | Faults that left | Good ones held back |
| --- | --- | --- | --- | --- |
| Careful | 10 of 100, 60 of 300 | 5 of 100, 240 of 300 | about 7 | about 69 |
| Easy-going | 30 of 100, 9 of 300 | 10 of 100, 150 of 300 | about 18 | about 6 |

These are averages, for 480 cars that reach the gate. In a whole shift at 60 orders an hour, 476 cars reach the gate of a line of four stations, not 480:
the last four are still on the line. With no reader built, a person reads 120 orders in a shift. One shift shows about 7 faults leaving, give or take 5, and
about 18, give or take 8. **The test of card 7 holds two things.** On every seed it plays, the careful answer lets no more faults leave and holds no fewer
good ones. Over 200 seeds, the means are held to the sums and not to their rounding: within 1 of 6.96, 17.76 and 6.48, and within 2 of 69.12.

### A new result begins a new shift

A run is never changed under way. A new result, a step lit or a new factory begins **a new shift of the same seed**, at its first minute and
paused. **Last shift** stands beside it with its measures, worked out to its end from its own seed, parameters and results. Those are kept as
`moonforge.hall.last`, with those of the shift on show, as one value. Finishing the last shift is one calculation that a change sets off, outside
playback. It is counted apart. While the hall is hidden it is put off until the hall is seen.

- **What the two come to stands over the floor**, each at its end, whatever minute is played: what is made and what waits, always, and every other measure
  the change made another (`cameTo` in `src/hall/says.ts`). The shift on show is worked out to its end for it, once for each change and counted apart. The
  table under the floor has every measure, at the minute played.
- **Under them one quiet line says which way is better** (`betterSaid`), for the factory, of the measures that stand there and in its own words: more made and
  fewer waiting. More called is not better by itself. It never says that this shift is the better one, and is left out where there is no last shift.
- **The first step built** is seen beside a shift of a hall with nothing built.
- **A shift in which a step waits to be measured again is not kept as the last.** The last whole one stands beside it.
- **A last shift of another factory is not shown**: its names are not here to say it by.
- **What is new is told a step at a time** (`newsOf` in `src/hall/says.ts`): what it does in the hall, and what it came to now and before. Orders read as
  another option and as a word that is no option are both said, since one can take from the other and leave the sum as it was.
- **Every number says whose it is**: your code, the hall's figures, or both. Over the floor what is the same for several is said once, under them all.
- **The sentence of a minute counts every cross and question mark over the floor**, each where it stands: on the line, at the gate or at Out.

### Played, and at rest

The hall is a panel, `hall` (`src/hall/panel.tsx`), put together from the parts of moonglass's Simulation template: its player, stage, transport,
parameters and chart. The template whole would set the app's title, look and keys. The stage is `mounted` (`src/hall/stage.ts`): the floor is drawn once, and
the marks over it once for each step. A press on a machine is heard by a button that lies over it. There is one player for as long as the app is open, and a
new shift is put into it. Its keys act only while the hall has the keyboard: Space, `.` and `,`, Home and End, `[` and `]`, and `n` for another seed.

**At rest is a rule, and a test holds it.** While the hall is paused, hidden or behind another tab, and once the last shift is worked out, ten seconds
pass with **no step of the model, no animation frame asked for, and no request made**, each counted apart. It is drawn again only when the step, the
size, the look, the file or a result changes.

**Playing**, it draws once for each step. The target is under 4 ms for a whole frame at 1920 by 1080, chart and all, with 500 marks. That is a
target, and not measured. It fits its pane, at most 64 by 36 tiles of 10.5 pixels or more, its names never under 11; a pane that is only low scrolls. In one too narrow for that the
floor scrolls sideways in a box of its own, fading at the edge it is cut at, with the machine it was opened for in sight, and the hall's head offers a window
([0007](decisions/0007-any-panel-has-a-window-of-its-own.md)). With reduced motion, marks jump and do not glide. Out of sight a shift that played is paused, and stays so until it is played again.

**Continue** stands in the hall's head. It goes to the next lesson not done, in the order of the tree, and marks its step. A press on a
machine shows its steps under the floor, each with its lesson, its result and what it does. A press on a step opens its lesson, done or not. In a window of the
hall alone no lesson can be opened, and it says so.

**What is pressed is said where it is pressed**, in a note beside its box and over the floor: its name and what it does. Of a station, or In or Out, it says that no
lesson builds it. Of a machine of a lesson it has a button, "Show its steps", that brings them into sight.

- **Where it goes is worked out apart from the drawing** (`noteBy` in `src/hall/note.ts`), from the box, the note's size and what is seen of the floor and of the
  pane: under the box, else to its right, its left or over it. It never covers the box, and is whole where the pane has room for it. Where the floor has
  too little, it lies over a little of what is round the floor.
- **Nothing moves for it.** It has no place of its own in the page, and is outside the box the floor scrolls in, so the fade does not reach it. It follows its
  box as the floor scrolls, and gives way where it would hide what the keyboard goes to.
- **It comes only where a person presses a box.** From a lesson the machine is marked and its steps stand under the floor, with no note. A press on a marked
  box that has no note opens it.
- **It goes as the shift begins to play**, so that nothing lies over the cars, and the mark and the steps stay. One opened while the shift plays stays until it is
  put away or the next play begins.
- **It goes** too as the box is pressed again, which takes the mark away with it, and as another is pressed. Esc puts away the note first and then the mark, and
  leaves the keyboard on the box.
- **It is out of sight while its box is**, scrolled out at a side or up or down, and comes back with it. A box partly in sight keeps its note.
- **It is read out once**, its name first. The steps under the floor are not read out with it. That a box is marked is its `aria-pressed`, and that its note is
  open its `aria-expanded`.

**Where the keyboard is, is a line** in the kit's `--mg-focus-ink`: round the floor, or round what is seen of one that is cut, and round each of its boxes. The kit's
`--mg-focus-ring` is transparent in the looks that glow, so no sheet here uses it, and a test holds that.

**Once every lesson there is is done**, the hall's head and the line under the last right answer say that this is all for now, that the other outlines come in
a later version, and what can still be done. It goes when a new lesson ships, and is not said while a step waits to be measured again.

**Order 1, on the Order office, is told as what happened in the lesson**, from `first` in the result: "In your lesson, your reader read its colour as White". No
mark in the hall is that order, since the shift draws every order's reading by chance.

## 6. The first minutes

Until somebody has chosen what the factory makes, the workspace opens on the hall each time it is gone to by its name. The hall is empty, with one
question, "What should this factory make?", and:

- **Build a car factory.** One press. The hall fills with its line.
- **Tell your agent what you'd like to make**, only where an agent is connected. Ask opens with "Set up a factory that makes " written in
  its box. With none connected, a line says that one could, with Connect beside it. **This line is not built**: it comes with card 11.

**One unread order is there at once**, made from the factory file. Order 1 lies open on the Order office's desk, over the floor: "One Estate, please:
Green, with the Tow bar." Under it: "Nobody has read it yet. A person takes four minutes. Your first lesson reads it", and Continue.

**After the first lesson the same order says what happened to it there**: "In your lesson, your reader read its colour as White, where Green was
ordered." It is order 1 of the lesson's check, and the shift draws orders of its own by chance, which may be read another way. So it is told as what
happened in the lesson, never as what the line did with it, and no mark in the hall is called order 1.

Nothing waits on the choice: a lesson opened before it works on the car factory. Running one, or pressing *Show in the hall* on its page, takes
the car factory as the choice; reading one does not, so that whoever only looked round still finds the question.

**The hall ends in the factory file**, with *Open as a file* and *Make another factory*. The second asks the question again: the car factory, a file
of one's own, or the one there is. Every lesson done stays done. **The file is checked at every letter**, and all that is wrong is said under it. The
hall stays as it was until *Use this file* is pressed, which waits until nothing is wrong; what is being written is kept till then, also over a
reload. A file that is used is a new shift at once. A result stays where the new factory makes the very same data for its lesson, and is to be
measured again where it does not. The one before can be taken back. A file that was right and no longer fits a newer version is kept as it was written,
and the car factory stands in its place until it is mended.

### What the agent is told, and given

> This workspace is a factory the learner builds AI for. Its hall is drawn from one factory file, JSON, whose form is below with a whole
> example. When the learner asks for a factory, write one from their words: what it makes, its materials, products and options, its line, its
> faults, things seen that are no fault, and for each of the five areas a name, what it does and a name for each step. Use plain words in
> sentence case. Name a step for what its lesson does, not for a device. Name no real company, brand or product of one, and no game. Pick
> shapes, tints and marks only from the lists. Write no figures. Run `hall.check`, mend what it says, then run `hall.set`, and say in two lines
> what you made. If what they asked for cannot be a factory, say so and offer the nearest one that can.

**It gets five tries**, counted by the app and not by the prompt. All attempts by the agent to change the factory go through the same check and share one
allowance, whether by `hall.check`, by `hall.set` or by writing the file as it writes any other. Only a new request from the person starts another five.
A successful check followed by setting the same file costs no further try. After five refusals the existing factory stays in place, and the hall offers *Build a
car factory* and says what was wrong last. The test goes from one way of writing to another. Five is a choice.

**Before the first factory request is sent, the learner is shown what the connected agent receives**, and that whoever runs its model receives it too. That
is the words typed to it, the form, the car file, the roles, the refusals, and what the app shows any agent in `screen.md`: the tree, the lesson open,
your code and what came of it, and here the hall's measures and results as well. With no agent connected, nothing is sent.

**Its acts**, each with a line in `src/level.ts` and said the same by `./moonforge do`: `hall.check file=…` answers a file's refusals and changes
nothing; `hall.set file=…` checks a file and sets it, with Undo; `hall.car` takes the car factory; `hall.go` is Continue; `hall.measure` is
Measure again; `hall.show machine=…` shows a machine's steps; and `sim …` plays, as for any simulation of the contract. The file is kept as
`moonforge.hall.factory`, with the one before it. The car file as it ships is kept as `{ "ships": "car" }`, so a newer one reaches it. What is
being written is kept apart, as `moonforge.hall.writing`. The acts are card 11's; the two values are built (`src/hall/chosen.ts`).

## 7. The factory on a lesson's page

- **The hall opens as a tab** among the page's tabs, and can be put beside the lesson or in a window of its own. The column beside the lesson
  goes on showing what the cell in focus printed.
- **Under the lesson's title**, one line: "In the hall: Fault finding, of the Quality gate", with *Show in the hall*.
- **Under the last cell's right answer**, before the way on, one line: "Fault finding is in place. On cars it had not seen, it missed 12
  of 100 faulty ones, and called 31 of 300 good ones." The counts are of the check just made. *See the new shift* stands beside it. A step that
  counts names its measure.
- **The lesson's words take the factory's names**, by braces: `{product}` and the other words, `{inspect}`, `{inspect.judge}`, and `{arm.at}`
  for the arm's station. Every file has those, and has no other station for certain. `courses.mjs check` refuses the rest. What is said once a cell
  is right may have them too; a title may not. Code keeps its braces, in a block or in backticks. `{orders}` is the factory's word for its orders,
  and not the name of the area whose id is the same. The words are written and edited with their braces, and only what is shown has the names in.
- **The words are counted with the names put in**: at most 150 a text cell, against both files.
- **A fence `learn`** lists the lessons leaned on, an id a line, and the page draws them as "Leans on: …", each by its name. A press opens the
  lesson, and the way back is offered. Any lesson of any course may have one. An id that is not there is refused: it is looked for among the courses
  checked, and then among the app's own.

## 8. What it does not do

- **It changes nothing in AI Fundamentals, and is no gate.** Every lesson opens from Projects, whatever is lit.
- **It is no open world, and is modelled on no game.** It has no points, streaks, timers or sound, and nothing to collect or unlock.
- **The lessons and the hall call no outside model.** Asking a connected agent to make a factory uses that agent's model.
- **It says nothing of a real factory.** Its shifts come from a stand-in's mistakes, the learner's code and the hall's figures.

## 9. Build order and size

Two lessons go the whole way first: check, result, hall. The other six follow once those were tried. Sizes are rough lines of code and tests.
**Built: cards 1 to 9.** The build carries the package's `hall/roles.json` and `hall/car.json` into the app beside its courses, where they are right;
where they are not it says why, and the app is as it is without them. Here it stops until the owner has tried the two lessons.

| Card | What | Waits on | Size |
| --- | --- | --- | --- |
| 1 | **The package.** `roles.json`, `car.json`, `pipe.json`, a README and its own gate | nothing | 300 |
| 2 | **The file's check.** `hallProblems`, every refusal of part 2 as a test, the reader's rule, words as data | 1 | 600 |
| 3 | **The data.** Two sets by count, the line of its own, its size through the real runner, the `hall` fence, `courses.mjs` against both files | 1, 2 | 500 |
| 4 | **The result.** `@result`, its two forms, `moonforge.measured`, the three revisions; and progress with its removals between windows | 3 | 500 |
| 5 | **Two lessons**, `read` and `judge`, held to the four rules, each with two right answers of different trade-offs | 3, 4, and Talking to a model and Evaluating in Python | 2 lessons |
| 6 | **The layout.** `layHall`, at the largest hall and with a person's own projects | 1 | 350 |
| 7 | **The model.** Its five kinds, each step alone and in any order, and the test of part 5 | 1, 4 | 500 |
| 8 | **The hall, for those two lessons.** The panel, the shift beside the last, Continue, Measure again, the rule at rest, the lines on a lesson's page | 5, 6, 7 | 800 |
| 9 | **Loading the package, and the first minutes** with the car factory: `hall/` in the build, order 1 | 8 | 300 |
| | **Here the two lessons are tried, and the owner says whether it goes on** | | |
| 10 | **The other six lessons**, held to the four rules, the gate's on called cars, `check` and `unsure` on the bad and good of `roles.json`; read by the council | 9, and Prompt injection and failure modes in Python | 6 lessons |
| 11 | **The agent's part.** Its words, the `hall.*` acts, one allowance of five tries, what it is given shown first | 9 | 450 |
| 12 | **Read by two people learning**, one of whom did only the lessons these link to | 10 | |

**The courses that cards 5 and 10 wait on are in Python now**, so nothing waits on them any more. The tests of cards 1 to 4, 6 and 7 bring a small lesson
of their own. With the two lessons the hall shows orders read and misread, and cars called. It holds none back yet: that is the gate's lesson. Each card names its tests. No
outside package is added, and what is written here is about this workspace, which nothing beneath the app knows.

**Left for later**, each a card: the arm, Compute and the floor assistant, drawn as outlines till then; panning; a second machine in an area;
factory files from other packages; and merging a newer car file into one the person changed.

## 10. Shipping it later, as a default workspace

It would take: every project's lessons read by somebody learning; its courses moved into the app's `courses/`, by the ids they have, as the
history of mathematics came ([0022](decisions/0022-the-history-of-mathematics-is-a-workspace-of-its-own.md)); `hall/` carried by the app's build;
and a decision that supersedes 0033's "not shipped" and says which workspace a fresh install opens on.

## 11. What the owner decided

**The owner chose on 2026-12-26: two lessons first, the name Factory, and Python.** Once they have tried the two lessons they say whether it goes on.
What each choice was made among is kept below, as it was put to them.

**What is so now, and was not then:** the nine JavaScript courses are turned into Python. So all nine lessons that Work orders and Inspection lean on are in
Python, and the wait that choices 1 and 3 speak of is over.

**1. Whether it is built, and when: two lessons first**

| Choice | What you get | What it asks |
| --- | --- | --- |
| Not now | This page is kept, and nothing is made | Nothing. It is read against the app again before it is taken up |
| **Two lessons first (recommended)** | One lesson on orders and one on inspection, in a hall that shows what your own code did. You try it, then say whether it goes on | Nine pieces of work, after what is on the board now. **The two lessons wait until the courses they lean on, Talking to a model and Evaluating, are in Python** (choice 3). Six pieces need not wait: cards 1 to 4, 6 and 7. Stopping there loses little: the package can be left out |
| All eight lessons at once | Both areas whole, and factories made by the agent | Twelve pieces of work, and the same wait, for one course more. There is no stop to look before all the lessons are written |
| Set aside | The idea is closed | Decision 0033 is marked as not taken |

**2. What it is called: Factory.** The name can change later. The package's own name, `moonforge-factory`, should not.

| Choice | For | Against |
| --- | --- | --- |
| **Factory (recommended)** | Short, and true of whatever is made in it | It does not say that AI is what is learnt |
| AI factory | It says both | It can be heard as a factory that makes AI |
| Run a factory with AI | It says what one does there | Long, beside AI Fundamentals |

**3. Which language its lessons are written in: Python.** One for the whole workspace, so that nobody changes language half way.

| Choice | For | Against |
| --- | --- | --- |
| **Python, once the courses these lessons lean on are in Python (recommended)** | It is then the language of every lesson leaned on, the arm's and Compute's too. It is the app's larger one: 308 lessons, and 125 in JavaScript | Its lessons are written after that, not before. Today all nine lessons that Work orders and Inspection lean on are in JavaScript |
| JavaScript | The two lessons need not wait | The courses they lean on are to leave it, and the workspace would change language at its third project |
| Both, chosen by the learner | Nobody has to read a language they do not know | Every lesson and check is written twice, by a plan that is mostly not built ([0031](decisions/0031-a-lesson-may-carry-its-program-in-several-languages.md)) |

The plan that turned the nine JavaScript courses into Python is [0032](decisions/0032-every-lesson-runs-in-the-page.md). The owner said yes to its design on
23 December. It is still marked proposed, for the rest of it is not built, but those courses are turned. So every lesson linked to here is in Python: a trial
with a change of language in it would test the wrong thing.
