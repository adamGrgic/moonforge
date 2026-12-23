# Training at scale: the outline

Thirteen lessons and four labs in four parts, in the order they are done. Part 1 is written, in `01-workers.md`. Parts 2 to 4 are
outlined here and not written yet.

**It needs Machine learning first**, for a model, its loss and its gradient, and Parallel patterns for reduce. Where a lesson needs
another course, it says which. The workers are lists in one program: a lesson moves numbers between them by the rules of the
collective it teaches, and the checks look at what each worker ends with and at how many rounds it took.

Each part ends with a lab, "On your own", which gives the machine and no program, and mixes the part's ideas. Where a run should
surprise, the lesson asks first: "Decide, then run."

## 1 · Many workers, one model

1. **Split the batch.** Data parallelism: each worker finds the gradient of its share, and together they give the gradient of the
   whole batch. *To do:* finish `combined(w, shares)`.
2. **All-reduce: everyone ends with the sum.** Round a ring, in one round less than there are workers. *To do:* write
   `all_reduce(values)`, moving numbers only to the neighbour on the right.
3. **The other collectives.** Broadcast, scatter, gather, all-gather and reduce-scatter. *To do:* write `all_gather(pieces)` and
   `reduce_scatter(lists)`, which one after the other are an all-reduce.
4. **On your own: one step on four workers.** The lab of this part. *To do:* with only the model's gradient and the ring given,
   write one whole step of training on several workers, and hold it against one machine with the whole batch.

## 2 · A model too large for one card

1. **What fills the memory.** Weights, gradients, what the optimiser keeps, and what every layer worked out on the way. *To do:* write
   `memory(model, batch)`, and say whether it fits. Language models asks the same of a model that only runs.
2. **Tensor parallelism: a layer cut in pieces.** Each worker holds some columns of a layer's matrix and does its part, and an
   all-gather joins them. *To do:* cut a layer over two workers, with the same answer. *Needs:* Linear algebra, parts 1 and 2.
3. **Pipeline parallelism: layers in a line.** Each worker holds some layers, and small batches go down the line. At both ends
   workers stand idle. *To do:* write `idle(workers, batches)`, and draw who works when.
4. **Which to use.** What each of the three sends, and how often. *To do:* count the bytes each sends in a step, and choose for a
   slow link and for a fast one.
5. **On your own: fit this model on these cards.** The lab of this part. *To do:* with only the cards' memory and links given, say
   how a model that does not fit on one is cut over four, what is sent in a step, and how long workers stand idle.

## 3 · Faster steps

1. **Mixed precision.** Compute in 16 bits, and keep the weights in 32: a small step vanishes in 16. *To do:* show the step that is
   lost, and keep it. *Needs:* Numbers on a machine, part 3.
2. **Gradients too small to see.** Scale the loss up so that its gradients are not rounded to nothing, and scale the step back.
   *To do:* write `scaled_step`.
3. **A large batch in small pieces.** Gradients of several small batches are added up before one step. More workers make the batch
   larger, and a larger batch wants a larger rate, raised slowly over the first steps. *To do:* accumulate them so that the step
   is the one a large batch would take, and write the rate for a batch so many times as large, with its warm-up.
4. **On your own: the same step in half the memory.** The lab of this part. *To do:* from nothing, take one step in 16 bits, in
   small pieces and with the loss scaled, and hold it against the step of a large batch in 32.

## 4 · Long runs

1. **Checkpoints: what must be kept.** The weights, what the optimiser keeps, the step and the seed. A run that is taken up again
   must be the run that never stopped. *To do:* add what is missing from a checkpoint until the two runs are the same.
2. **How often to save.** Saving costs time, and a failure costs what was done since. *To do:* write `best_interval(cost, between)`,
   and hold it against a seeded run of failures.
3. **Is eight as fast as eight?** Speed-up and efficiency, and the share of a step that no worker can take from another. *To do:* write
   `speed_up(workers, alone)`, and find where efficiency falls under a half.
4. **On your own: a run of a week.** The lab of this part, and of the course. *To do:* from nothing, plan a run from its steps, its
   workers and its failures: how often it saves, how long it takes, and how much of the week the workers are worth.
