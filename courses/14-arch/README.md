# Computer architecture and memory: the outline

Thirteen lessons and four labs in four parts, in the order they are done. Part 1 is written, in `01-memory.md`. Parts 2 to 4 are
outlined here and not written yet.

Why it matters for AI: a model is paced as often by reading its numbers from memory as by its arithmetic, so caches, bandwidth and
tiles decide how fast it runs.

It needs no other course first. A real cache cannot be timed the same way twice, so the lessons count: each runs a small model of the
machine, and its answer is a number of misses, bytes or cycles that is checked. Each part ends with a lab, "On your own", which
gives no program to begin from and mixes the part's ideas. Where a run should surprise, the lesson asks first: "Decide, then run."

## 1 · Near and far

1. **What a fetch costs.** A number in the cache costs 4 cycles and one in main memory 200, so a loop is paced by its fetches.
   *To do:* write `cycles(reads, misses)` and `waiting(reads, misses)`.
2. **A cache keeps what is near.** Lines of 64 bytes, and a slot for each line. *To do:* finish `misses(addresses, slots)`.
3. **Rows before columns.** The same table added up along its rows and down its columns. *To do:* write `by_rows(n)` and
   `by_columns(n)`, and count the misses of each. Data structures and algorithms met the two speeds, and this is why.
4. **On your own: what the slow walk costs.** The lab of this part. *To do:* from nothing, write the cycles of a loop over any
   addresses, and how many times slower the walk down the columns is than the walk along the rows.

## 2 · Caches, closer up

1. **Lines that push each other out.** Two lists whose lines want the same slots, and a cache with two places in each slot.
   *To do:* write `misses(addresses, slots, ways)`, throwing out the line used longest ago.
2. **Three caches in a row.** From small and fast to large and slow, and what a fetch costs on average. *To do:* run addresses
   through the three, and write `cost(hits)`.
3. **Reading ahead.** A cache that sees a steady stride fetches before it is asked, and a walk from link to link defeats it.
   *To do:* add reading ahead to the cache, and hold a walk along a list against a walk along links. *Needs:* Data structures and
   algorithms, for linked lists.
4. **Tiles that fit.** Finish a block that fits the cache before going on to the next. *To do:* write `in_tiles(n, tile)`, the order
   in which a table is turned on its side, and see the misses fall.
5. **On your own: the best tile.** The lab of this part. *To do:* from nothing, write a cache with places and reading ahead, and
   find the tile that turns a table on its side in the fewest cycles.

## 3 · Bandwidth and width

1. **Bytes a second.** When every line is new, the speed is the bytes moved by the bandwidth, whatever the arithmetic is.
   *To do:* write `seconds(moved, bandwidth)` for adding two long lists.
2. **Latency is not bandwidth.** One fetch that waits for the one before pays the whole latency each time. Many at once fill the
   pipe. *To do:* write the time of `n` fetches in a chain, and side by side.
3. **Many at once.** SIMD: one instruction for 8 or 16 numbers, and the few left over at the end. *To do:* write
   `add_in_lanes(a, b, width)`, and count its instructions.
4. **On your own: where the time goes.** The lab of this part. *To do:* from nothing, say how long a sum over a list takes in lanes
   of 8, and how long the same sum takes over links, and which of latency, bandwidth and arithmetic sets each.

## 4 · The roofline

1. **Work for each byte.** The intensity of a kernel: its flops for each byte it moves. *To do:* count it for an add, a dot product
   and a matrix multiply.
2. **Two ceilings.** A kernel is no faster than the peak of the processor, and no faster than its intensity times the bandwidth.
   Drawn, that is the roofline. *To do:* write `roof(intensity)`, and draw it.
3. **Where a kernel stands.** Left of the ridge a kernel waits on memory, and right of it on arithmetic. *To do:* say which holds
   each of five kernels, and how far under the roof a measured one stands. It leads to Writing fast kernels.
4. **On your own: the roofline of another machine.** The lab of this part. *To do:* from nothing, draw the roofline of a machine
   from its peak and its bandwidth, place three kernels on it, and say which a faster memory would help.
