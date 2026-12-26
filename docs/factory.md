# The factory: a workspace whose lessons build the AI that runs it

**This is a design. None of it is built, and none of it ships yet.** The owner has not committed to it. It is proposed in
[decision 0033](decisions/0033-the-factory-is-a-workspace-of-its-own-whose-lessons-build-its-ai.md). This is its second round (cards
moonforge-67 and moonforge-128), revised on 2026-12-26 to what the council's five seats asked. What is said of today was read at `ca7141f`.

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
| Whose the numbers are | The learner's, for every step they built. The few others are the hall's own, and are listed as that |
| What a factory is made of | One checked JSON file. It comes as a car factory, and the agent can write another from the learner's words |
| What it needs | No agent, no account and no network. Its lessons run as the app's JavaScript lessons do today, with Node on this computer |
| What comes first | Nothing, for now. When it is built: one lesson each of Work orders and Inspection, the whole way. Then the six others |

## What is there today

- **Packages are workspaces.** A folder `../moonforge-…` with `courses/` in it is a package, which the `moonforge` script finds. Each of
  its courses is a workspace, or in the one its files name with `in:` ([0014](decisions/0014-it-comes-with-learning-and-packages-are-workspaces.md)).
- **Progress is kept, for every lesson** (`src/progress.ts`). `moonforge.done` holds the lessons done, for the whole app, and one done
  stays done. `moonforge.right` holds, with each part, the files whose answers were right. A file is taken out of it where an update
  changed its code. A lesson is done once each of its cells with a check is right.
- **A verdict belongs to the code it checked** (`said` in `src/bench.ts`). Where the code was changed meanwhile, it is thrown away.
- **A check runs inside the learner's own program.** `joined` (`src/program.ts`) puts the lesson's tests after the code. They print `@ok`
  and `@no`, which the app reads in what was printed.
- **The runner is sent `{ code, language, allow }`** and no files (`src/programs.ts`). The app's server hands those on to its Mythwright.
  JavaScript goes this way too: nothing in the page runs it yet.
- **A lesson is one page.** Its title is at the top, then its cells. The column beside it follows the cell in focus, and shows what a
  program printed. A cell runs when it is pressed ([0035](decisions/0035-a-cell-runs-when-it-is-run-and-goes-on-from-those-above.md)).
  What a check says stands under its cell, with the way on: the next cell, or the next lesson. The page has no foot.
- **Other panels open as tabs** among the page's own (`openOnPage` in `src/page.ts`), or in a window of their own.
- **Simulations on moonglass's contract** play through its Simulation template
  ([0027](decisions/0027-a-simulation-that-steps-is-written-to-moonglass-s-contract.md)). A model is `meta`, `init(params, seed)`,
  `step(state)` and `measures(state)`, pure and seeded. A stage is drawn (`2d`) or mounted. A `2d` stage does not say what is under the pointer.
- **The agent does what the person does**, by an act for each command, at once and with Undo
  ([0018](decisions/0018-the-agent-does-what-the-person-does.md), [0021](decisions/0021-an-agent-changes-the-workspace-at-once-from-the-page-or-the-command-line.md)).

**What the earlier car factory taught.** Motorworks (2026-12-11) was a simulator one agent built on moonglass, in 3D. It was read only, for
this. Its core of plain data was the easiest quarter of the work, so the model here is plain data. Its 3D viewport took over a third, and
asked for 60 frames a second while paused, so the hall is flat and its rule at rest is tested. A real company's names held up its publishing,
and its catalogue's figures had to be tuned before the line made enough cars, so the factory file holds plain names and no figures.

## 1. The workspace and its lessons

The package `moonforge-factory` is a repository of its own, beside the app, written as if public. It holds:

- `courses/`: the workspace's five projects, each a course whose files say `in: factory | Factory`.
- `hall/roles.json`: the roles (part 3), and `hall/car.json`: the car factory (part 2).
- `hall/pipe.json`: a pipe factory, kept only so that the tests read a second file. It is never offered.
- The app knows no car. It knows that a workspace may have a hall, and the few kinds of thing a step can do (part 3).

### The five projects

Each project is an area of the hall, and each lesson a step of its machine. A lesson leans on lessons of AI Fundamentals and links to them by id.
It never teaches them again: it puts them to work together, on a decision with a cost.

| Project | Its four lessons | Leans on, in AI Fundamentals |
| --- | --- | --- |
| **Work orders** | 1 · Read one order. 2 · Hold it against the catalogue: a field that names no option goes to a person. 3 · When it is unsure, ask: also an order that contradicts itself. 4 · The build sheet, held to the order: what the line follows, and how often it is wrong | `talk1-tokens`, `talk3-examples`, `inject1-known`, `evals1-known` |
| **Inspection** | 1 · Cars whose answer is known. 2 · Two ways to be wrong: a fault that leaves, a good car held. 3 · A model as the inspector, checked against people. 4 · Hold it back, or let it go | `evals1-known`, `evals1-enough`, `evals1-credit`, `evals2-people`, `evals3-before`, `evals3-gate` |
| **A robot arm** | 1 · What counts as a good fit. 2 · Try, and keep the best. 3 · Still try now and then, and what trying costs while the line runs. 4 · On the line, judged on places it never tried | `rl1-wish`, `rl1-machines`, `rl1-hope`, `rl1-policy` |
| **Compute** | One queue of orders and cars, one budget of memory and time. 1 · What one answer costs. 2 · Many at once: a shorter queue, a longer wait for the first. 3 · Smaller numbers: more fits, and some answers go wrong. 4 · One room for every model, with a promise on the slowest | `cheap2-work`, `serve1-batch`, `cheap1-round`, `cheap1-lost`, `serve1-percentile` |
| **A floor assistant** | 1 · Tools it may use: look up a build sheet, count the parts. They only read. 2 · Find it in the handbook. 3 · What it must never do: an order hidden in a handbook page is only words. 4 · A person says yes before a line stops | `agents1-ask`, `ret3-prompt`, `inject2-tool`, `inject3-leave` |

- **Compute** measures throughput, waiting, memory and answers right together. Smaller numbers save memory. Whether they save time is
  measured in the lesson, and not taken as given.
- **The floor assistant's one tool that acts** stops the line. The app holds it: it shows the person that one stop, and does it only at
  their press. No sentence in a prompt can say yes for them.
- The names are general, to be right in any factory, and follow the guide ([0037](decisions/0037-names-follow-a-guide-and-no-rule.md)).

### Two rules for whoever writes a lesson

1. **It begins from less code than the lesson it leans on.** `evals1-known` begins from 40 lines.
2. **Its Try it asks for one decision only a factory has.** For the first eight:

| Lesson | The decision |
| --- | --- |
| Read one order | Which examples the reader is given: each is paid for on every order, and a misread order is a wrong car |
| Hold it against the catalogue | Whether a word that is nearly an option is mended or sent back |
| When it is unsure, ask | How unsure is too unsure: a question takes a person's time |
| The build sheet, held to the order | Which mistakes count: a wrong colour is painted again, a wrong body is not |
| Cars whose answer is known | How many faulty cars are enough to judge an inspector by |
| Two ways to be wrong | What a fault that leaves costs, against a good car held back |
| A model as the inspector | What it calls a fault, when it takes a drop of water for a scratch |
| Hold it back, or let it go | How sure the call must be, and which faults are held whatever it says |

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
  `evals1-enough` teaches. Orders are 300 plain and 100 hard: a word misspelt, a word that is no option, or two colours at once.
- **A car is what was seen on it**: none to three things, faults and things that are no fault (`ordinary` in the file). A good car can have a
  drop of water on it, and the stand-in misreads some. So inspection is no lookup.
- **The check hands a car over without its answer**, and counts by itself.
- **A right answer has room.** The check sets a most for each way to be wrong. A lesson that hands over a result brings two right answers of
  different trade-offs, and one that sorts good from bad brings two that must fail: hold everything, and hold nothing.
- **Its tests are written over the data's fields**, never its words. `courses.mjs check` runs each lesson, with all those answers, against both
  of the package's files.

### How the data reaches the program

| | A. A file beside the program | B. In front of the program | C. Made by the program |
| --- | --- | --- | --- |
| What it is | `cars.json` is sent with the code, and the program opens it | One line before the code, `const HALL = JSON.parse('…');` | A short maker in the lesson, given the factory's words and a seed |
| The app's runner | A field more in the request, in the app's server and in Mythwright | As it is today: it is code | As it is today |
| In the page | A page has no files: a stand-in for reading one | The same line | The same |
| `scripts/courses.mjs` | It writes the file as well | It puts the same line in front | The same |
| What the learner reads | Code that opens a file, which is no part of the lesson | `HALL.cars`, explained once | 30 lines that make the cars, with the answers in sight |
| Size | At most 512 KB | At most 512 KB | About 4 KB |

**B is recommended.** One function beside `joined` makes the text that is run, so the page, the runner and the check of the courses cannot
differ. It stands on the first line, before the code there, so every line keeps its number. Run puts in the first set, and Check the
second as well, with the tests. As an estimate, the car factory's two sets of orders come to 100 KB, and the largest file's to 440 KB. The
app's server takes a request of 4 MB. What its Mythwright takes is tried first, in card 3. The code that is kept is the learner's alone.

## 2. The factory file

One JSON file, at most 32 KB. JSON, because the page reads it with nothing added, and an agent writes it reliably. It holds no number
but its own version, no address and no code. Nothing in it is run.

| Field | What it is | Rules |
| --- | --- | --- |
| `hall` | The version of the form, `1` | Required |
| `name` | What the hall is called: "A car factory" | Plain words, at most 40 letters |
| `makes` | What it makes, in the plural: "cars" | At most 24 letters |
| `says` | One sentence shown as the hall first opens | At most 160 letters |
| `words` | The factory's words for what the lessons speak of: `product`, `products`, `order`, `orders`, `fault`, `faults`, `worker`, `workers` | Every one, at most 24 letters each |
| `materials` | What comes in: `id`, `name`, `mark`, `tint` | One to six |
| `line` | The stations, in order: `id`, `name`, `does`, `shape`, `tint` | Two to eight |
| `products` | What leaves: `id`, `name`, `mark`, `tint`, and `options`, each a name and its words | One to six products. One to six options each, of one to eight words, at least one of two or more. A name or word is at most 24 letters |
| `faults` | What can be wrong with a product | Two to twelve, each at most 80 letters |
| `ordinary` | What can be seen on a product and is no fault | Two to twelve, each at most 80 letters, and none of them a fault |
| `areas` | One for each role: `name`, `does`, `shape`, `tint`, a name for each of its `steps`, and what its role asks besides | Every role, and every step of it |

- **An id** is lower case letters, digits and `-`, at most 24, unique in its list. **A name** is plain words in sentence case, with no
  markup and no braces. **`does`** finishes "The Stamping press …", in at most 80 letters.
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
| No options, or an option with no words | `products[1].options.colour is empty: an option has one to eight words.` |
| One word twice in a product | `products[0].options has "Grey" as a colour and as a trim. An order that says "Grey" could mean either: use a word once in a product.` |
| Nothing to choose | `products[2] has one word for every option, so no order for it can be wrong. Give one option two words or more.` |
| Nothing seen that is no fault | `ordinary is missing: name two to twelve things seen on a product that are no fault, such as "Dust on the roof".` |
| A thing on both lists | `"Dust on the roof" is in faults and in ordinary. It is one or the other.` |
| A name that is not plain words | `products[1].name is "ESTATE_V2": a name is plain words in sentence case, such as "Estate".` |
| Too long, too many or too large | `faults[3] has 112 letters: a fault is at most 80.` |

It cannot tell a company's name, or a step named for a device. The agent is told of both (part 6), and the person sees every name.

**Every word in the file is data**, whoever wrote it. It is drawn as text and never as markup. Where it is handed to a model, such as the floor
assistant or the connected agent, it goes in a block marked as the factory's words, which nothing in it can end. A test has an order and a
handbook page that say "stop the line", and the line does not stop.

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
      "judge": { "is": "A model that calls a fault.", "does": "calls", "gives": "sorting",
        "says": "It missed {missed} of {bad} faulty {products}, and called {stopped} of {good} good ones." },
      "gate": { "is": "What is called is held back.", "does": "holds", "needs": ["judge"], "gives": "sorting",
        "says": "Of what was called, it let {missed} of {bad} faulty {products} go, and held {stopped} of {good} good ones." }
    }
  }
}
```

**A step that counts** lights a measure, which reads "not known" until then. **A step that acts** changes the run, by its own result. Each
does its part alone and in any order, and lights nothing for another:

| Step | Alone | Beside what it needs |
| --- | --- | --- |
| Nothing built | A person reads the orders, one in four minutes, and misreads none. Every car leaves, with its faults. No count of faults is known | |
| `read` | Orders are read as they come. As many are misread as your reader misread | It needs nothing |
| `check` | Nothing: a person's reading has nothing to catch | With `read`: a reading that names no option goes to a person, as often as your check caught it. So do the good readings it stopped |
| `unsure` | Nothing: there is no reading to doubt | With `read`: a wrong reading goes to a person as often as yours asked. So do the right ones it asked about for nothing |
| `sheet` | Counts "orders misread": none, while a person reads | With `read`: how many of the reader's were wrong |
| `known` | Counts "cars with a fault" | It needs nothing |
| `score` | "Not known: there is no car whose answer is known" | With `known`: counts "faults that left" and "good ones held back" |
| `judge` | A car it calls gets a mark, and leaves all the same | It needs nothing |
| `gate` | Holds nothing back: nothing was called | With `judge`: holds what was called, as your gate did |

**The hall's own figures** are few: a person's four minutes for an order and ten for a question, the minutes at each station, and what the
person sets by hand, the orders an hour and the share of cars with a fault. They stand together as *The hall's own figures, not yours*.

A role or a step added later goes by the role's own words until the file names it. **In another factory only the names change.** In the pipe
factory the Quality gate is a Pressure test bay, Fault finding is Leak finding, and the arm places a coupling at the Coupling station.

## 4. Done, measured, and how a result reaches the hall

**Done** is what the app keeps already, in `moonforge.done`, and it lights the step. No second record of it is made. **Measured** is another
thing: what the learner's code came to, and on what.

### From Check to the hall

1. **The tests count** on the second set, inside the run, and print one line more: `@result {"bad":100,"missed":12,"good":300,"stopped":31}`.
2. **The app reads that line** where the answer is right. `readOutput` learns the mark, as it knows `@ok`. A lesson of several cells hands
   over from its last.
3. **`resultProblems` holds it to its form**: these fields and no others, whole numbers, `bad` and `good` the counts the data was made with,
   and no part above its whole. One that does not fit is not kept, and the cell says why. The answer stays right.
4. **A verdict of code changed meanwhile is thrown away**, as today, and its result with it.
5. **It is kept**, and the hall's model takes it in. The hall never runs the learner's code.

There are two forms. `sorting`, above, is for `check`, `unsure`, `judge` and `gate`: how many bad ones got by, and how many good ones were
stopped. `readings` is for `read`: `{ "orders": 400, "wrong": 40, "unlisted": 36, "first": { … } }`. `wrong` is another option than was
ordered, and `unlisted` a word that is no option. Either is a wrong car. `first` is how it read order 1, which the tests give it too (part 6).
So Work orders hands over how often the reader is wrong and how often it asks, and Inspection the faults missed and the good ones held back.

**It can be written by hand.** Today's check runs inside the learner's own program, so a line of theirs can print a `@result` too, and the app
cannot tell. That is left as it is: the hall is the learner's own, and nothing is won by it. Ending it takes a check outside the program.

### What is kept

One value for each lesson, `moonforge.measured.<lesson>`, beside the part's code:

```json
{
  "v": 1, "step": "inspect.judge", "by": "person", "at": "2027-01-04T18:02:11Z",
  "result": { "bad": 100, "missed": 12, "good": 300, "stopped": 31 },
  "of": { "code": "5f0c2a917be4d863", "data": "b81e90d2443fa07c", "check": "07d9c6e1f25a3b48" }
}
```

- **It is bound** to the lesson, and by `revisionOf` (`src/revision.ts`) to the cell's code, its data and its check. Where any is another
  now, or a step that acts has no result, the step stays lit and says "Measure again". Until then the run goes as if it were not built.
- **A new factory** makes other data, so every result is to be measured again. The old file taken back makes the old ones good again,
  where they were not measured over.
- **`by`** is `person` or `agent`, whoever asked for the check. The hall says "checked by your agent" where it was.
- **Two windows** that measure two lessons write two names, so neither loses the other's. Of one lesson the last right check stands.
- **`moonforge.done` is one list, written whole today**, so two windows that finish two lessons in one moment can lose one. Card 4 has both
  lists of `src/progress.ts` compared and joined where they are kept, as texts are. That mends every lesson's progress.

**With updates** ([0015](decisions/0015-what-ships-and-what-a-person-changed-are-two-layers.md)): a new lesson adds one unlit step, and the
machine goes on. A copy of a part starts unlit, as practice. A lesson moved to another part would be new there, so the package moves none.

## 5. The hall, and the simulation it plays

The hall is drawn from above, flat, on a grid of tiles: the entrance on the left, the dock on the right, the line between them. The Order
office stands by the entrance, the Quality gate before the dock, the arm at its station, the Compute room along the top wall and the Floor
assistant beside the line. `layHall(file, roles, tree)` in `src/hall/lay.ts`, a pure function, places them, so no file can lay a hall badly. A
project of the person's own is an area of plain benches at the end.

| How a thing stands | How it is drawn |
| --- | --- |
| A machine with no step lit | A dashed hairline outline, its name in the faint ink |
| A step lit and measured, or lit and only counting | Its fitting drawn in the area's tint, and a square pip lit on the machine's edge |
| A step lit and to be measured again | Its fitting in outline, a hollow pip, and "Measure again" |
| A material, piece or product on the line | Its mark, 6 pixels, on the line's hairline |
| A car called, held back, or left with a fault | A short mark at the gate or the dock. The last only once `known` and `score` are lit |
| An area not in this version | An outline, with "Comes in a later version" in the faint ink |

The look is the app's own: its ground, hairlines and tints, and square corners. There are no pictures, shadows or glow, and no view at an angle.

### The model

`hallModel(file, roles, lit, results)` in `src/hall/model.ts` makes a model of moonglass's contract. The four are closed over, so it stays pure.

- **A step of the model is one minute.** A shift is 480 of them, and stops by itself. Its parameters are `orders an hour` (10 to 120, 60 at
  first), `fault rate` (0 to 0.2, 0.1 at first) and `product`.
- **Measures**: made, orders waiting, orders asked about, cars called, held back; and those a step lights: orders misread, cars with a fault,
  faults that left, good ones held back. A measure of the contract is a number. One not known is left out of the model, and the hall says so.
- **It knows five kinds of thing a step does**: `reads`, `asks`, `calls`, `holds` and `counts`. The later areas bring theirs.
- **Each order and car has its chances drawn for every step, lit or not.** So from one seed the same cars have the same faults.
- **Steps are taken as independent**: what your gate did to a called car in its lesson, it does to one your judge called. That is a choice,
  and the hall says it.

**Two right answers, one seed.** Worked out by hand for 480 cars, 48 of them with a fault. A test of card 7 plays two such:

| | Judge: missed, called | Gate: let go, held | Faults that left | Good ones held back |
| --- | --- | --- | --- | --- |
| Careful | 10 of 100, 60 of 300 | 5 of 100, 240 of 300 | about 7 | about 69 |
| Easy-going | 30 of 100, 9 of 300 | 10 of 100, 150 of 300 | about 18 | about 6 |

### A new result begins a new shift

A run is never changed under way. A new result, a step lit or a new factory begins **a new shift of the same seed**, at its first minute and
paused. **Last shift** stands beside it with its measures, worked out to its end from its own seed, parameters and results. Those are kept as
`moonforge.hall.last`.

### Played, and at rest

The hall is a panel, `hall`, which mounts moonglass's Simulation template with this model: the transport, the seed, the parameters and the
chart are the template's. The stage is `mounted`, since a press on a machine has to be heard. A 2D stage that says what is under the pointer
is asked of moonglass in general words.

**At rest is a rule, and a test holds it.** While the hall is paused, hidden or behind another tab, ten seconds pass with **no step of the
model, no animation frame asked for, and no request made**, each counted apart. It is drawn again only when the step, the size, the look, the
file or a result changes. A result that comes while it is hidden waits until it is seen.

**Playing**, it draws once for each step. The target is under 4 ms for a whole frame at 1920 by 1080, chart and all, with 500 marks. That is a
target, and not measured. It fits its pane, at most 64 by 36 tiles of 12 pixels or more. A pane too small says so, and offers a window
([0007](decisions/0007-any-panel-has-a-window-of-its-own.md)). With reduced motion, marks jump and do not glide.

**Continue** stands in the hall's head. It goes to the next lesson not done, in the order of the tree, and marks its step. A press on a
machine shows its steps, each with its lesson, its result and what it does. A press on a step opens its lesson, done or not.

## 6. The first minutes

The first time the workspace is opened, the hall opens empty, with one question, "What should this factory make?", and:

- **Build a car factory.** One press. The hall fills with its line.
- **Tell your agent what you'd like to make**, only where an agent is connected. Ask opens with "Set up a factory that makes " written in
  its box. With none connected, a line says that one could, with Connect beside it.

**One unread order is there at once**, made from the factory file. Order 1 lies open on the Order office's desk: "One Estate, please: Green, with
the Tow bar." Under it: "Nobody has read it yet. A person takes four minutes. Your first lesson reads it", and Continue.

**After the first lesson the same order says what became of it**: how the learner's reader read each field, what the line was sent, and where a
mistake went: "Read as White, and ordered Green. The paint shop paints it white, and nobody knows until the sheet is held to the order."

Nothing waits on the choice: a lesson opened before it takes the car factory. *Make another factory* stays in the hall's menu, and every lesson
done stays done. *Open as a file* opens the factory file, which is checked each time it is written.

### What the agent is told, and given

> This workspace is a factory the learner builds AI for. Its hall is drawn from one factory file, JSON, whose form is below with a whole
> example. When the learner asks for a factory, write one from their words: what it makes, its materials, products and options, its line, its
> faults, things seen that are no fault, and for each of the five areas a name, what it does and a name for each step. Use plain words in
> sentence case. Name a step for what its lesson does, not for a device. Name no real company, brand or product of one, and no game. Pick
> shapes, tints and marks only from the lists. Write no figures. Run `hall.check`, mend what it says, then run `hall.set`, and say in two lines
> what you made. If what they asked for cannot be a factory, say so and offer the nearest one that can.

**It gets five tries.** The app counts them, not the prompt. After the fifth file refused for one asking, `hall.check` and `hall.set` take no
more, and the hall offers *Build a car factory* and says what was wrong last. Five is a choice.

**What a connected agent is given**: the words typed to it, the form, the car file, the roles, the refusals, and what the app shows any agent in
`screen.md`. That is the tree, the lesson open, your code and what came of it, and here the hall's measures and results as well. Whoever runs that
agent's model receives it. With no agent connected, nothing is sent.

**Its acts**, each with a line in `src/level.ts` and said the same by `./moonforge do`: `hall.check file=…` answers a file's refusals and changes
nothing; `hall.set file=…` checks a file and sets it, with Undo; `hall.car` takes the car factory; `hall.go` is Continue; `hall.show machine=…` shows
a machine's steps; and `sim …` plays, as for any simulation of the contract. The file is kept as `moonforge.hall.factory`, with the one before it.
The car file as it ships is kept as `{ "ships": "car" }`, so a newer one reaches it. One the person changed is their own.

## 7. The factory on a lesson's page

- **The hall opens as a tab** among the page's tabs, and can be put beside the lesson or in a window of its own. The column beside the lesson
  goes on showing what the cell in focus printed.
- **Under the lesson's title**, one line: "In the hall: Fault finding, of the Quality gate", with *Show in the hall*.
- **Under the last cell's right answer**, before the way on, one line: "Fault finding is in place. It missed 12 of 100 faulty cars, and called
  31 of 300 good ones." The counts are of the check just made. *See the new shift* stands beside it. A step that counts names its measure.
- **The lesson's words take the factory's names**, by braces: `{product}` and the other words, `{inspect}`, `{inspect.judge}`, and `{arm.at}`
  for the arm's station. Every file has those, and has no other station for certain. `courses.mjs check` refuses the rest.
- **The words are counted with the names put in**: at most 150 a text cell, against both files.
- **A fence `learn`** lists the lessons leaned on, by id, and the page links them. An id that is not there is refused.

## 8. What it does not do

- **It changes nothing in AI Fundamentals**, and puts no factory round its lessons.
- **It is no gate.** Every lesson opens from Projects, whatever is lit.
- **It is no open world, and is modelled on no game.** It has no points, streaks, timers or sound, and nothing to collect or unlock.
- **It calls no model, and says nothing of a real factory.** Its shifts come from a stand-in's mistakes, the learner's code and the hall's figures.

## 9. Build order and size

Two lessons go the whole way first: check, result, hall. The other six are written once those two were tried. Sizes are rough lines of code
and tests, and no promise.

| Card | What | Waits on | Size |
| --- | --- | --- | --- |
| 1 | **The package.** `roles.json`, `car.json`, `pipe.json`, a README and its own gate | nothing | 300 |
| 2 | **The file's check.** `hallProblems`, every refusal of part 2 as a test | 1 | 550 |
| 3 | **The data.** Two sets by count, the line in front, the `hall` fence, `courses.mjs` against both files | 1, 2 | 450 |
| 4 | **The result.** `@result`, its two forms, `moonforge.measured`, out of date or not; and the progress lists joined between windows | 3 | 400 |
| 5 | **Two lessons**, `read` and `judge`, each with two right answers of different trade-offs | 3, 4 | 2 lessons |
| 6 | **The layout.** `layHall`, at the largest hall and with a person's own projects | 1 | 350 |
| 7 | **The model.** Its five kinds, each step alone and in any order, two answers and one seed | 1, 4 | 500 |
| 8 | **The hall, for those two lessons.** The panel, the shift beside the last, Continue, the rule at rest, the lines on a lesson's page | 5, 6, 7 | 750 |
| 9 | **Loading the package, and the first minutes** with the car factory: `hall/` in the build, order 1 | 8 | 300 |
| | **Here the two lessons are tried, and the owner says whether it goes on** | | |
| 10 | **The other six lessons**, held to the two rules, read by the council | 9 | 6 lessons |
| 11 | **The agent's part.** Its words, the `hall.*` acts, the five tries, words as data | 9 | 400 |
| 12 | **Read by two people learning**, one of whom did only the lessons these link to | 10 | |

With those two lessons the hall shows orders read and misread, and cars called. It holds none back yet: that is the gate's lesson. Card 6 can
go beside 2 to 5. Drafts of the six may begin early, and none is accepted before card 9 works. Each card names its tests. No outside package is
added, and what is written here is about this workspace, which nothing beneath the app knows.

**Left for later**, each a card: the arm, Compute and the floor assistant, drawn as outlines till then; panning; a second machine in an area;
factory files from other packages; and merging a newer car file into one the person changed.

## 10. Shipping it later, as a default workspace

It would take: every project's lessons read by somebody learning; its courses moved into the app's `courses/`, by the ids they have, as the
history of mathematics came ([0022](decisions/0022-the-history-of-mathematics-is-a-workspace-of-its-own.md)); `hall/` carried by the app's build;
and a decision that supersedes 0033's "not shipped" and says which workspace a fresh install opens on.

## 11. What the owner decides

**1. Whether it is built, and when**

| Choice | What you get | What it asks |
| --- | --- | --- |
| Not now | This page is kept, and nothing is made | Nothing. It is read against the app again before it is taken up |
| **Two lessons first (recommended)** | One lesson on orders and one on inspection, in a hall that shows what your own code did. You try it, then say whether it goes on | Nine pieces of work, after what is on the board now. Stopping there loses little: the package can be left out |
| All eight lessons at once | Both areas whole, and factories made by the agent | Twelve pieces of work, with no stop to look before all the lessons are written |
| Set aside | The idea is closed | Decision 0033 is marked as not taken |

**2. What it is called.** The name can change later. The package's own name, `moonforge-factory`, should not.

| Choice | For | Against |
| --- | --- | --- |
| **Factory (recommended)** | Short, and true of whatever is made in it | It does not say that AI is what is learnt |
| AI factory | It says both | It can be heard as a factory that makes AI |
| Run a factory with AI | It says what one does there | Long, beside AI Fundamentals |

**3. Which language its lessons are written in.** One for the whole workspace, so that nobody changes language half way.

| Choice | For | Against |
| --- | --- | --- |
| **JavaScript (recommended)** | Every lesson that Work orders and Inspection lean on is in it. A browser runs it by itself, so these lessons could one day run with nothing installed ([0031](decisions/0031-a-lesson-may-carry-its-program-in-several-languages.md), proposed) | The app has more lessons in Python: 308, and 125 in JavaScript. The arm leans on Python lessons, and so does part of Compute |
| Python | The app's larger language, and the arm's | A learner would come from nine JavaScript lessons to use them in Python. In the page it needs a Python carried with the app ([0032](decisions/0032-every-lesson-runs-in-the-page.md), proposed) |
| Both, chosen by the learner | Nobody has to read a language they do not know | Every lesson and check is written twice, and 0031 is mostly not built |

Whoever met an idea in Python is told so beside its link: "You learnt this in Python. Here it is in JavaScript." If the owner first takes 0032's
plan to turn the JavaScript courses into Python, the answer here becomes Python.
