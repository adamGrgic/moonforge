# 0003: A simulated RISC-V processor first

## Status

accepted

## Date

2026-12-19

## Context

The first labs teach assembly, and a processor has to be chosen. The one in most computers has many hundreds of
instructions.

## Decision

The first processor is simulated, and is RISC-V with its 32-bit base instructions, about 40. The processor in the reader's own
computer comes later, as a runner of its own.

## Reasons

- All of it can be learned.
- It is a real design that real machines use, so nothing has to be learned again.
- Simulated, it goes back a step, runs in a browser, and can break nothing.

## Alternatives considered

- **x86 first.** It is what most computers speak, but a beginner meets its exceptions before its ideas.
- **An invented processor.** Simpler still, and no use anywhere else.

## Consequences

- A simulator and an assembler are written, with tests for each instruction.
- A later lab has to show what is different on the real processor.

## Where it lives

`docs/plan.md`, steps 1 and 6.
