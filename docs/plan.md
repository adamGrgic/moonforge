# The plan

Each step is useful by itself, also if the next one never comes. One is used for a while before the next begins.

## 1. The bench

An assembly lab on a simulated processor, and a live shader. **Done when** you can step through a loop, change a shader, and
see both at once.

## 2. rocketfactory

A place to try its parts, in the package `moonforge-rocketfactory` beside the app, a workspace of its own. **Done when** you can try a part by hand, compare two versions, and keep a case as a test.

## 3. AI from scratch

One number that learns, one neuron, a small network. **Done when** you have built each yourself, with no AI package.

## 4. The tutor, notes and quizzes

**Done when** you can ask about the code in front of you, and what you missed comes back later.

## 5. A graphics card

**Done when** the same small network runs on a real card, with the times side by side. A course on one maker's tools comes with
the app, with a stand-in for where they are not installed ([0014](decisions/0014-it-comes-with-learning-and-packages-are-workspaces.md)).

## 6. The real processor, then notebooks

Assembly on the processor in your computer, and what a compiler makes of your code. Notebooks are an extra that nobody has
to install.

## The runners

| Runner | What it runs | Where |
|---|---|---|
| Simulated processor | Assembly, step by step, forward and back | In the browser |
| Browser GPU | Shaders, live as you type | In the browser |
| rocketfactory | Any of its parts, two versions side by side | In the app, and some in the browser |
| Programs | Python, C, C++, Rust and Go, behind Mythwright's wall; JavaScript in the page, in a frame that reaches nothing, and Python too where the build was given its files | In the app |
| Compute | WGSL on your own card | In the browser |
| A graphics card | Code for your own card | In the app, a separate package |
| Real processor | Assembly, and what a compiler makes of your code | In the app |
| Notebooks | Languages with a notebook kernel | In the app, only if you want it |

## Sharing

- A lab that runs in the browser opens from a link, with nothing to install. The app adds the rest.
- Your notes, your progress and your own labs stay on your machine.
- A lab from somebody else that wants to run on the real machine asks you first, and says what it wants to use.

## What could go wrong

- **It is broad.** The order above is the answer to that.
- **Lessons take longer than code.** Only somebody who is learning can say whether one makes sense.
