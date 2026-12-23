# Writing fast kernels: the outline

Thirteen lessons and four labs in four parts, in the order they are done. Part 1 is written, in `01-read.md`. Parts 2 to 4 are
outlined here and not written yet.

**It needs Computer architecture and memory first**, for caches, bandwidth and the roofline, and Parallel patterns for the kernels it
works on. Where a lesson needs another course, it says which. A real card cannot be timed the same way twice, so the lessons count:
flops, bytes moved and threads that fit, held against a card with a stated peak and bandwidth. No card is timed. The profiles in
the lessons are made up, to practise reading, and the times of the two ceilings are floors and not measurements.

Each part ends with a lab, "On your own", which gives the card's numbers and no program, and mixes the part's ideas. Where a run
should surprise, the lesson asks first: "Decide, then run."

## 1 · Read it before you change it

1. **Count what it does.** The flops and the bytes of a kernel, and its intensity. *To do:* fill in `dot(n)` and `norm(n)`, and write
   `intensity(flops, moved)`.
2. **Two ceilings.** A kernel takes the longer of its flops by the peak and its bytes by the bandwidth. *To do:* write
   `seconds(flops, moved)` and `bound(flops, moved)`.
3. **Read a profile.** The shares of the bandwidth and of the peak that a run used, and what holds it. *To do:* write
   `shares(profile)` and `held_by(profile)`.
4. **On your own: how much is left to win.** The lab of this part. *To do:* with only the card given, count a new kernel, find the
   least time the card can need for it, and say how many times faster a measured run could become at best.

## 2 · Fewer bytes

1. **Fusion: one pass, not three.** Three kernels in a row move the list three times. One kernel that does all three moves it once.
   *To do:* make scale, add and clip one thread, and see the counted bytes fall to a third.
2. **Tiling: stay in the cache.** A tile that is fetched once is used many times. *To do:* write a matrix multiply in tiles, with
   its fetches counted by the cache of Computer architecture and memory.
3. **How large a tile?** Too small, and it is fetched too often. Too large, and it falls out of the cache. *To do:* write
   `tile_for(cache)`, and hold it against the count.
4. **Smaller numbers.** A kernel held by memory is twice as fast on numbers half the size. *To do:* say its time in 32 bits and in
   16 by the two ceilings, and what the answer loses. *Needs:* Numbers on a machine.
5. **On your own: a blur that moves less.** The lab of this part. *To do:* with only the card given, make a blur across and a blur
   down one kernel in tiles, and count the bytes it no longer moves.

## 3 · A full card

1. **Occupancy.** How many threads a card holds at once: each group takes registers and shared memory, and there is only so much of
   both. *To do:* write `occupancy(registers, shared, group)`.
2. **Threads in step.** Threads of a group that take different branches wait for each other. *To do:* write an `if` as arithmetic,
   and count the steps nobody waits in. *Needs:* GPUs, where threads march in step.
3. **Neighbours in memory.** Threads of a group that read neighbours share one fetch, and threads that read far apart make one
   each. *To do:* lay out a list of points both ways, and count the fetches.
4. **On your own: fill the card.** The lab of this part. *To do:* with only the card given, choose the size of a group and the
   layout of its data for a kernel with a branch, so that the most threads fit and the fewest wait.

## 4 · Measure, change, measure

1. **Time it properly.** Run it once to warm up, repeat, take the middle time, and wait until the card is done. *To do:* write
   `timed(run, repeats)` over noisy times with a slow first run.
2. **One change at a time.** A log of what was changed, what was counted and what was timed. *To do:* in a log of five changes, find
   the one that made it slower, and the one another change hid.
3. **When to stop.** A kernel at four fifths of the bandwidth has nothing left to win but fewer bytes. *To do:* write
   `left_to_win(profile)`.
4. **On your own: one kernel, from slow to done.** The lab of this part, and of the course. *To do:* with only the card given,
   take a slow kernel through counting, a profile, one change at a time and timing, and say where you stopped and why.
