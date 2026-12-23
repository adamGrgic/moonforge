# Parallel patterns: the outline

Twelve lessons and four labs in four parts, in the order they are done. Part 1 is written, in `01-three.md`. Parts 2 to 4 are
outlined here and not written yet.

Parts 1 to 3 need no other course. Where a later lesson needs one, it says which. GPUs does several of these on your own card. Here
each is a lab that runs anywhere: a round of threads is `together(n, thread, old)`, in which every thread sees only what was there
before the round and gives the one number it writes. The checks look at the result and at the number of rounds.

Each part ends with a lab, "On your own", which gives the machine and no program, and mixes the part's ideas. Where a run should
surprise, the lesson asks first: "Decide, then run."

## 1 · Three to begin with

1. **Map: each one alone.** Thread `i` reads place `i` and writes place `i`: one round, however many places. *To do:* write the
   thread `brighter(i, old)`.
2. **Reduce: many into one.** A sum in pairs, in ten rounds for a thousand numbers, for any op that does not care how its numbers
   are grouped. *To do:* make `reduce(numbers, op)` work in rounds.
3. **Scan: every total so far.** Every place adds the place 1 to its left, then 2, then 4. *To do:* finish `scan(numbers)`.
4. **On your own: the lowest an account stood.** The lab of this part. *To do:* with only the machine given, write what an account
   stood at after each day, the lowest it stood, and on how many days it was below zero: a scan, a map and two reduces.

## 2 · Moving things

1. **Gather and scatter.** Read from the places a list names, and write to the places a list names. Two that write to one place
   collide. *To do:* write both as threads, and find the collision.
2. **Histogram: many writers, one bin.** Every thread wants to add to a count that all share. Each counts for itself, and the
   counts are reduced. *To do:* write a histogram as a map and a reduce of small tables.
3. **Keep only some.** Mark what is wanted with 1 and 0, scan the marks, and scatter to the totals. *To do:* write
   `keep(numbers, wanted)` in rounds.
4. **Look at the neighbours.** A stencil: each place is made from its neighbours in the old list, never the new one. *To do:* write
   the thread of a blur, and see what goes wrong when it reads what was just written.
5. **On your own: the words of a line.** The lab of this part. *To do:* with only the machine given, find where each word of a line
   of text begins, and how long each is: a stencil for the starts, a scan to number them, and a scatter.

## 3 · Putting in order

1. **Sort by counting.** Each thread counts how many are smaller than its own number, and that is its place. One round, and much
   work. *To do:* write the thread `place_of(i, old)`.
2. **Sort in rounds of swaps.** Neighbours compare and swap, the odd pairs and then the even ones. *To do:* write the thread of one
   round, and count the rounds.
3. **Sort by digits.** For each bit: mark, scan and scatter, as in part 2. *To do:* write `split_by_bit(numbers, bit)`, which is one
   pass of it.
4. **On your own: the ten largest.** The lab of this part. *To do:* with only the machine given, find the ten largest of a list in
   order, in fewer rounds than sorting all of it takes.

## 4 · Tables

1. **Matrix multiply is a map.** Every cell of the result is a dot product that needs no other cell. *To do:* write the thread
   `cell(i, old)`. *Needs:* Linear algebra, for multiplying matrices.
2. **In tiles.** A tile of threads shares the rows and columns it fetched. *To do:* multiply in tiles, and count the fetches.
   *Needs:* Computer architecture and memory, for caches.
3. **On your own: which pattern is it?** The lab of this part, and of the course. *To do:* with only the machine given, take three
   problems apart into the patterns: the variance of a list, the largest of each row of a table, and a line of text without its
   spaces, each in a counted number of rounds.
