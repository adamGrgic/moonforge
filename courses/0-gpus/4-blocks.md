workspace: gpus | GPUs
project: gpu4 | 6 · Building blocks

# A sum in four rounds
Sixteen numbers, and one sum. With one worker that is fifteen steps. With sixteen it takes **four rounds**.

Round 1: each of the first 8 adds the one 8 places on. Now the first 8 hold everything. Round 2: the first 4 add the one 4 places on. Then 2, then 1.

For a million numbers it is twenty rounds. This is called a reduction, and it finds the largest just as well.

- Step through the bars.

> **Try it.** Write what the first half does. `half` is 8, 4, 2 and 1.

```wgsl start sum.wgsl
//! a = 3 1 4 1 5 9 2 6 5 3 5 8 9 7 9 3
//! run main 1 times 4
//! bars a every 1
//! show a

@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<uniform> round: u32;

@compute @workgroup_size(16)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let half = 8u >> round;
  if (id.x >= half) { return; }
  a[id.x] = a[id.x];
}
```
```expect
a: 80 38 20 18 14 16 11 9 5 3 5 8 9 7 9 3
```
```done
80 stands at the front. Behind it lie the half sums, which the next lesson would like to keep.
```
```wgsl answer
//! a = 3 1 4 1 5 9 2 6 5 3 5 8 9 7 9 3
//! run main 1 times 4
//! bars a every 1
//! show a
@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<uniform> round: u32;
@compute @workgroup_size(16)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let half = 8u >> round;
  if (id.x >= half) { return; }
  a[id.x] = a[id.x] + a[id.x + half];
}
```

## The largest, and where it stood
The same rounds find the largest: keep the larger of each pair, not their sum. Often you want to know **where** it stood too, so each place carries its own place beside it, in `at`.

There are three 9s here, at 4, 8 and 15. Which one wins depends on what a round does when the two it looks at are equal. Try it with `>` first, and see which 9 comes out in front.

> **Then.** Make each round keep the larger, and carry its place, so that the first 9 wins: `at` ends with 4 in front.

```wgsl start largest.wgsl
//! a = 5 1 4 0 9 1 3 1 9 7 0 4 8 1 1 9
//! at = 0..15
//! run main 1 times 4
//! show a
//! show at

@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> at: array<u32>;
@group(0) @binding(2) var<uniform> round: u32;

@compute @workgroup_size(16)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let half = 8u >> round;
  if (id.x >= half) { return; }
  let other = id.x + half;
  a[id.x] = a[id.x] + a[other];
}
```
```expect
a: 9 9 4 9 9 1 3 9 9 7 0 4 8 1 1 9
at: 4 15 2 15 4 5 6 15 8 9 10 11 12 13 14 15
```
```done
A tie is where parallel programs differ from what you meant. Saying which one wins makes the answer the same on every card, however its rounds fall.
```
```wgsl answer
//! a = 5 1 4 0 9 1 3 1 9 7 0 4 8 1 1 9
//! at = 0..15
//! run main 1 times 4
//! show a
//! show at
@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> at: array<u32>;
@group(0) @binding(2) var<uniform> round: u32;
@compute @workgroup_size(16)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let half = 8u >> round;
  if (id.x >= half) { return; }
  let other = id.x + half;
  if (a[other] > a[id.x] || (a[other] == a[id.x] && at[other] < at[id.x])) {
    a[id.x] = a[other];
    at[id.x] = at[other];
  }
}
```

# A running sum
Each place is to hold the sum of all up to itself. Every one needs the one before. And still it can be done in four rounds.

Round 1: add the one **1** place back. Round 2: the one **2** back. Then 4, then 8. After each round a place holds the sum of twice as many.

Two lists again, read and write, changed over each round. Those at the front, with nobody so far back, hand their number on.

You will need it for sorting, for packing and for drawing trees. It is the most useful thing in this whole part.

> **Try it.** Write `next`.

```wgsl start scan.wgsl
//! a = 16 * 1
//! b = 16 * 0
//! run main 1 times 4
//! bars a every 2
//! show a

@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> b: array<u32>;
@group(0) @binding(2) var<uniform> round: u32;

fn had(i: u32) -> u32 {
  if (round % 2 == 0) { return a[i]; }
  return b[i];
}

@compute @workgroup_size(16)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let back = 1u << round;           // 1, 2, 4, 8
  var next = had(id.x);
  if (round % 2 == 0) { b[id.x] = next; } else { a[id.x] = next; }
}
```
```expect
a: 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16
```
```done
From sixteen ones, everybody found out which place they have in the line. That is what it is used for.
```
```wgsl answer
//! a = 16 * 1
//! b = 16 * 0
//! run main 1 times 4
//! bars a every 2
//! show a
@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> b: array<u32>;
@group(0) @binding(2) var<uniform> round: u32;
fn had(i: u32) -> u32 {
  if (round % 2 == 0) { return a[i]; }
  return b[i];
}
@compute @workgroup_size(16)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let back = 1u << round;
  var next = had(id.x);
  if (id.x >= back) { next += had(id.x - back); }
  if (round % 2 == 0) { b[id.x] = next; } else { a[id.x] = next; }
}
```

## Trace it by hand
A running sum is easy to get wrong by one place, so follow it on paper first.

Here are eight numbers, and only **two rounds** are run. Round 1 adds the one 1 place back, and round 2 the one 2 back. Each round reads only what the round before it wrote.

The program does not show `a`. A second entry, `judge`, holds your `guess` up to it, and says only how many of the eight are wrong.

> **Then.** Work out on paper what `a` holds after two rounds, write the eight numbers in line 3, and run it.

```wgsl start trace.wgsl
//! a = 3 1 4 1 5 9 2 6
//! b = 8 * 0
//! guess = 8 * 0
//! wrong = 1 * 0
//! run main 1 times 2
//! run judge 1
//! show wrong

@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> b: array<u32>;
@group(0) @binding(2) var<storage, read> guess: array<u32>;
@group(0) @binding(3) var<storage, read_write> wrong: array<atomic<u32>, 1>;
@group(0) @binding(4) var<uniform> round: u32;

fn had(i: u32) -> u32 {
  if (round % 2 == 0) { return a[i]; }
  return b[i];
}

@compute @workgroup_size(8)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let back = 1u << round;
  var next = had(id.x);
  if (id.x >= back) { next += had(id.x - back); }
  if (round % 2 == 0) { b[id.x] = next; } else { a[id.x] = next; }
}

@compute @workgroup_size(8)
fn judge(@builtin(global_invocation_id) id: vec3u) {
  if (guess[id.x] != a[id.x]) { atomicAdd(&wrong[0], 1u); }
}
```
```expect
wrong: 0
```
```done
Half way, each place holds the sum of itself and the three before it, where there are three. One more round would make it four, and then the whole line.
```
```wgsl answer
//! a = 3 1 4 1 5 9 2 6
//! b = 8 * 0
//! guess = 3 4 8 9 11 19 17 22
//! wrong = 1 * 0
//! run main 1 times 2
//! run judge 1
//! show wrong
@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> b: array<u32>;
@group(0) @binding(2) var<storage, read> guess: array<u32>;
@group(0) @binding(3) var<storage, read_write> wrong: array<atomic<u32>, 1>;
@group(0) @binding(4) var<uniform> round: u32;
fn had(i: u32) -> u32 {
  if (round % 2 == 0) { return a[i]; }
  return b[i];
}
@compute @workgroup_size(8)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let back = 1u << round;
  var next = had(id.x);
  if (id.x >= back) { next += had(id.x - back); }
  if (round % 2 == 0) { b[id.x] = next; } else { a[id.x] = next; }
}
@compute @workgroup_size(8)
fn judge(@builtin(global_invocation_id) id: vec3u) {
  if (guess[id.x] != a[id.x]) { atomicAdd(&wrong[0], 1u); }
}
```

## On which page it begins
A book has eight chapters, of 12, 9, 15, 7, 20, 11, 8 and 14 pages. On which page does each one begin? The first on page 1, the second once the first's 12 pages are over, and so on.

That is nearly a running sum, and three rounds of yours give the pages up to the end of each chapter. Two things to mind:

- Which pages lie **before** a chapter begins? Its own do not.
- After three rounds the totals are in `b`, not `a`. The `begin` entry runs as round 3, so `had` reads the right one.

> **Then.** Write `begin`: the page on which each chapter begins.

```wgsl start pages.wgsl
//! a = 12 9 15 7 20 11 8 14
//! b = 8 * 0
//! begins = 8 * 0
//! run main 1 times 3
//! run begin 1
//! show begins

@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> b: array<u32>;
@group(0) @binding(2) var<storage, read_write> begins: array<u32>;
@group(0) @binding(3) var<uniform> round: u32;

fn had(i: u32) -> u32 {
  if (round % 2 == 0) { return a[i]; }
  return b[i];
}

@compute @workgroup_size(8)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let back = 1u << round;
  var next = had(id.x);
  if (id.x >= back) { next += had(id.x - back); }
  if (round % 2 == 0) { b[id.x] = next; } else { a[id.x] = next; }
}

@compute @workgroup_size(8)
fn begin(@builtin(global_invocation_id) id: vec3u) {
  begins[id.x] = 0;
}
```
```expect
begins: 1 13 22 37 44 64 75 83
```
```done
A running sum of what comes before is where each thing goes: pages in a book, a word in a line, or a kept number in a shorter list.
```
```wgsl answer
//! a = 12 9 15 7 20 11 8 14
//! b = 8 * 0
//! begins = 8 * 0
//! run main 1 times 3
//! run begin 1
//! show begins
@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> b: array<u32>;
@group(0) @binding(2) var<storage, read_write> begins: array<u32>;
@group(0) @binding(3) var<uniform> round: u32;
fn had(i: u32) -> u32 {
  if (round % 2 == 0) { return a[i]; }
  return b[i];
}
@compute @workgroup_size(8)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let back = 1u << round;
  var next = had(id.x);
  if (id.x >= back) { next += had(id.x - back); }
  if (round % 2 == 0) { b[id.x] = next; } else { a[id.x] = next; }
}
@compute @workgroup_size(8)
fn begin(@builtin(global_invocation_id) id: vec3u) {
  var before = 0u;
  if (id.x > 0) { before = had(id.x - 1); }
  begins[id.x] = before + 1;
}
```

# How many of each
Which values are common, and which are rare? Give each value a box, and let every thread add 1 to the box of its number. That is a **histogram**.

A camera shows you one of the light in your photo. A sort uses one to know how much room each kind will need.

Many threads may want the same box, so it has to be atomic.

Here the numbers are 0 to 63, and the box is the last digit of their square, counted in eights. The bars show that some boxes stay empty for ever.

> **Try it.** Work out the box, `i · i % 8`, and count.

```wgsl start histogram.wgsl
//! boxes = 8 * 0
//! run main 1
//! bars boxes
//! show boxes

@group(0) @binding(0) var<storage, read_write> boxes: array<atomic<u32>, 8>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  atomicAdd(&boxes[i % 8], 1);
}
```
```expect
boxes: 16 32 0 0 16 0 0 0
```
```done
A square never leaves 2, 3, 5, 6 or 7. You found a small theorem by counting.
```
```wgsl answer
//! boxes = 8 * 0
//! run main 1
//! bars boxes
//! show boxes
@group(0) @binding(0) var<storage, read_write> boxes: array<atomic<u32>, 8>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  atomicAdd(&boxes[i * i % 8], 1);
}
```

## From counts to places
A histogram says how much room each kind will need. That is enough to **sort**, with no comparisons at all.

Here are 24 numbers from 0 to 7, and three runs, one after the other:

- `count`: the histogram, as you wrote it.
- `begin`: where each kind begins in `out`, the sum of the boxes before it. Eight boxes are few, so one thread does it.
- `place`: each thread takes the next free seat of its kind, and puts its number there.

Two threads of one kind must never get the same seat. `atomicAdd` gives back what was in the box **before** it added.

> **Then.** Write `place`, so that `out` holds the 24 numbers in order.

```wgsl start counting.wgsl
//! v = 3 1 4 1 5 0 2 6 5 3 5 7 0 7 1 3 2 3 7 4 6 2 6 4
//! boxes = 8 * 0
//! starts = 8 * 0
//! out = 24 * 0
//! run count 1
//! run begin 1
//! run place 1
//! show out

@group(0) @binding(0) var<storage, read> v: array<u32>;
@group(0) @binding(1) var<storage, read_write> boxes: array<atomic<u32>, 8>;
@group(0) @binding(2) var<storage, read_write> starts: array<atomic<u32>, 8>;
@group(0) @binding(3) var<storage, read_write> out: array<u32>;

@compute @workgroup_size(24)
fn count(@builtin(global_invocation_id) id: vec3u) {
  atomicAdd(&boxes[v[id.x]], 1);
}

@compute @workgroup_size(1)
fn begin() {
  var sum = 0u;
  for (var k = 0u; k < 8; k++) {
    atomicStore(&starts[k], sum);
    sum += atomicLoad(&boxes[k]);
  }
}

@compute @workgroup_size(24)
fn place(@builtin(global_invocation_id) id: vec3u) {
  let kind = v[id.x];
  out[id.x] = kind;
}
```
```expect
out: 0 0 1 1 1 2 2 2 3 3 3 3 4 4 4 5 5 5 6 6 6 7 7 7
```
```done
No number was ever compared with another. This is a counting sort, and with digits in place of kinds it sorts anything: the fast sorts on cards work so.
```
```wgsl answer
//! v = 3 1 4 1 5 0 2 6 5 3 5 7 0 7 1 3 2 3 7 4 6 2 6 4
//! boxes = 8 * 0
//! starts = 8 * 0
//! out = 24 * 0
//! run count 1
//! run begin 1
//! run place 1
//! show out
@group(0) @binding(0) var<storage, read> v: array<u32>;
@group(0) @binding(1) var<storage, read_write> boxes: array<atomic<u32>, 8>;
@group(0) @binding(2) var<storage, read_write> starts: array<atomic<u32>, 8>;
@group(0) @binding(3) var<storage, read_write> out: array<u32>;
@compute @workgroup_size(24)
fn count(@builtin(global_invocation_id) id: vec3u) {
  atomicAdd(&boxes[v[id.x]], 1);
}
@compute @workgroup_size(1)
fn begin() {
  var sum = 0u;
  for (var k = 0u; k < 8; k++) {
    atomicStore(&starts[k], sum);
    sum += atomicLoad(&boxes[k]);
  }
}
@compute @workgroup_size(24)
fn place(@builtin(global_invocation_id) id: vec3u) {
  let kind = v[id.x];
  let seat = atomicAdd(&starts[kind], 1u);
  out[seat] = kind;
}
```

# Sort, all at once
How can everybody sort at the same time? Let each only talk to a **neighbour**.

In even rounds the pairs are (0, 1), (2, 3), (4, 5). In odd ones (1, 2), (3, 4), (5, 6). Each pair puts itself in order. No number is in two pairs, so nobody gets in anyone's way.

After as many rounds as there are numbers, all is sorted. It is the simplest parallel sort there is, and not the quickest.

- Play the bars: the large ones wander to the right.

> **Try it.** Write the swap.

```wgsl start sort.wgsl
//! a = 7 3 16 1 12 9 4 14 2 11 6 15 8 5 13 10
//! run main 1 times 16
//! bars a every 1
//! show a

@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<uniform> round: u32;

@compute @workgroup_size(16)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i % 2 != round % 2 || i + 1 >= 16) { return; }     // only the left one of each pair acts
  let left = a[i];
  let right = a[i + 1];
}
```
```expect
a: 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16
```
```done
Real ones sort by digits, with the histogram and the running sum you have just built.
```
```wgsl answer
//! a = 7 3 16 1 12 9 4 14 2 11 6 15 8 5 13 10
//! run main 1 times 16
//! bars a every 1
//! show a
@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<uniform> round: u32;
@compute @workgroup_size(16)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i % 2 != round % 2 || i + 1 >= 16) { return; }
  let left = a[i];
  let right = a[i + 1];
  if (left > right) { a[i] = right; a[i + 1] = left; }
}
```

## Always the same pairs
This one is meant to do the same, and it does not. Run it, and play the bars: the numbers move for a round, and then they stop.

Read the line that says which threads act. Which pairs does it compare in round 0? In round 1? In round 2? A number that never meets the one beside its pair can never cross over to it.

> **Then.** Find the mistake in that line and mend it, so that all sixteen come out in order.

```wgsl start pairs.wgsl
//! a = 7 3 16 1 12 9 4 14 2 11 6 15 8 5 13 10
//! run main 1 times 16
//! bars a every 1
//! show a

@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<uniform> round: u32;

@compute @workgroup_size(16)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i % 2 != round % 1 || i + 1 >= 16) { return; }     // only the left one of each pair acts
  let left = a[i];
  let right = a[i + 1];
  if (left > right) { a[i] = right; a[i + 1] = left; }
}
```
```expect
a: 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16
```
```done
`round % 1` is always 0, so every round took the even pairs, and each pair sorted itself once and for all. Pairs that take turns are what let a number travel.
```
```wgsl answer
//! a = 7 3 16 1 12 9 4 14 2 11 6 15 8 5 13 10
//! run main 1 times 16
//! bars a every 1
//! show a
@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<uniform> round: u32;
@compute @workgroup_size(16)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i % 2 != round % 2 || i + 1 >= 16) { return; }
  let left = a[i];
  let right = a[i + 1];
  if (left > right) { a[i] = right; a[i + 1] = left; }
}
```

## How many rounds were needed?
Sixteen rounds were run, as many as there are numbers. That is enough for any list of sixteen. But most lists are in order sooner, and the rounds after that only look.

Find out for this one. Each pair that swaps should say in which round it did, in `last`, which is to hold the latest. `atomicMax(&box, n)` keeps the larger of what is in the box and `n`. Count the rounds from 1.

> **Then.** Make `last` say the last round in which anything swapped.

```wgsl start rounds.wgsl
//! a = 7 3 16 1 12 9 4 14 2 11 6 15 8 5 13 10
//! last = 1 * 0
//! run main 1 times 16
//! show a
//! show last

@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> last: array<atomic<u32>, 1>;
@group(0) @binding(2) var<uniform> round: u32;

@compute @workgroup_size(16)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i % 2 != round % 2 || i + 1 >= 16) { return; }
  let left = a[i];
  let right = a[i + 1];
  if (left > right) { a[i] = right; a[i + 1] = left; }
}
```
```expect
a: 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16
last: 13
```
```done
Thirteen were needed, and the last three only looked. A real sort asks after each round whether anything moved, and stops as soon as nothing did.
```
```wgsl answer
//! a = 7 3 16 1 12 9 4 14 2 11 6 15 8 5 13 10
//! last = 1 * 0
//! run main 1 times 16
//! show a
//! show last
@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> last: array<atomic<u32>, 1>;
@group(0) @binding(2) var<uniform> round: u32;
@compute @workgroup_size(16)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i % 2 != round % 2 || i + 1 >= 16) { return; }
  let left = a[i];
  let right = a[i + 1];
  if (left > right) {
    a[i] = right;
    a[i + 1] = left;
    atomicMax(&last[0], round + 1);
  }
}
```

# Blur
Each dot becomes the **mean of itself and its eight neighbours**. Do it to a photo, and it goes soft.

The result goes into a second picture. If you wrote into the first, some dots would already be blurred when their neighbours look at them.

What of the edge? A dot there has neighbours outside. The usual way: take the nearest one that is inside. `clamp(x, 0, 7)` does it. The coordinates are `i32`, since x - 1 may be below 0.

> **Try it.** Write the line inside the two loops.

```wgsl start blur.wgsl
//! a = 27 * 0, 9, 36 * 0
//! b = 64 * 0
//! run main 1
//! grid a 8
//! grid b 8
//! show b

@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> b: array<f32>;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let at = vec2i(id.xy);
  var sum = 0.0;
  for (var dy = -1; dy <= 1; dy++) {
    for (var dx = -1; dx <= 1; dx++) {
      let one = clamp(at + vec2i(dx, dy), vec2i(0), vec2i(7));
    }
  }
  b[id.y * 8 + id.x] = sum / 9.0;
}
```
```expect
b: 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 1 1 0 0 0 0 0 1 1 1 0 0 0 0 0 1 1 1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
```
```done
Other weights, other effects: edges, sharpening. You have met them as the first layer of networks that see.
```
```wgsl answer
//! a = 27 * 0, 9, 36 * 0
//! b = 64 * 0
//! run main 1
//! grid a 8
//! grid b 8
//! show b
@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> b: array<f32>;
@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let at = vec2i(id.xy);
  var sum = 0.0;
  for (var dy = -1; dy <= 1; dy++) {
    for (var dx = -1; dx <= 1; dx++) {
      let one = clamp(at + vec2i(dx, dy), vec2i(0), vec2i(7));
      sum += a[one.y * 8 + one.x];
    }
  }
  b[id.y * 8 + id.x] = sum / 9.0;
}
```

## Two passes, fewer reads
Each dot read nine numbers. A blur of 3 × 3 can be done in two passes instead: first the mean of three across, into `mid`, and then the mean of three of `mid`, down. Each pass reads three.

The picture comes out the same, and the program counts every read in `reads`. `across` is written, and `down` is yours.

> **Then.** Write `down`, and count its reads as `across` does. How many reads did the blur above take?

```wgsl start passes.wgsl
//! a = 27 * 0, 9, 36 * 0
//! mid = 64 * 0
//! b = 64 * 0
//! reads = 1 * 0
//! run across 1
//! run down 1
//! grid b 8
//! show b
//! show reads

@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> mid: array<f32>;
@group(0) @binding(2) var<storage, read_write> b: array<f32>;
@group(0) @binding(3) var<storage, read_write> reads: array<atomic<u32>, 1>;

fn place(x: i32, y: i32) -> u32 {
  return u32(clamp(y, 0, 7) * 8 + clamp(x, 0, 7));
}

@compute @workgroup_size(8, 8)
fn across(@builtin(global_invocation_id) id: vec3u) {
  let x = i32(id.x);
  let y = i32(id.y);
  var sum = 0.0;
  for (var dx = -1; dx <= 1; dx++) {
    sum += a[place(x + dx, y)];
    atomicAdd(&reads[0], 1u);
  }
  mid[place(x, y)] = sum / 3.0;
}

@compute @workgroup_size(8, 8)
fn down(@builtin(global_invocation_id) id: vec3u) {
  let x = i32(id.x);
  let y = i32(id.y);
  var sum = 0.0;
  b[place(x, y)] = sum;
}
```
```expect
b: 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 1 1 0 0 0 0 0 1 1 1 0 0 0 0 0 1 1 1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0
reads: 384
```
```done
384 reads where the blur above took 576. For a blur 11 dots wide it is 22 a dot against 121, and that is why wide blurs are always done in two passes.
```
```wgsl answer
//! a = 27 * 0, 9, 36 * 0
//! mid = 64 * 0
//! b = 64 * 0
//! reads = 1 * 0
//! run across 1
//! run down 1
//! grid b 8
//! show b
//! show reads
@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> mid: array<f32>;
@group(0) @binding(2) var<storage, read_write> b: array<f32>;
@group(0) @binding(3) var<storage, read_write> reads: array<atomic<u32>, 1>;
fn place(x: i32, y: i32) -> u32 {
  return u32(clamp(y, 0, 7) * 8 + clamp(x, 0, 7));
}
@compute @workgroup_size(8, 8)
fn across(@builtin(global_invocation_id) id: vec3u) {
  let x = i32(id.x);
  let y = i32(id.y);
  var sum = 0.0;
  for (var dx = -1; dx <= 1; dx++) {
    sum += a[place(x + dx, y)];
    atomicAdd(&reads[0], 1u);
  }
  mid[place(x, y)] = sum / 3.0;
}
@compute @workgroup_size(8, 8)
fn down(@builtin(global_invocation_id) id: vec3u) {
  let x = i32(id.x);
  let y = i32(id.y);
  var sum = 0.0;
  for (var dy = -1; dy <= 1; dy++) {
    sum += mid[place(x, y + dy)];
    atomicAdd(&reads[0], 1u);
  }
  b[place(x, y)] = sum / 3.0;
}
```

## The edge counts twice
Now the bright dot is in the corner, at (0, 0). Its neighbours outside the picture are taken from the nearest dot inside, and near the corner that is often the bright one itself.

Before you run it, work out the four dots at the top left of `b` on paper. Write them in line 3, in the order (0, 0), (1, 0), (0, 1), (1, 1). The program says only how many of the four are wrong.

> **Then.** Write your four numbers in line 3, and run it. Then add them up: what do you notice?

```wgsl start corner.wgsl
//! a = 9, 63 * 0
//! b = 64 * 0
//! guess = 0 0 0 0
//! wrong = 1 * 0
//! run main 1
//! run judge 1
//! show wrong

@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> b: array<f32>;
@group(0) @binding(2) var<storage, read> guess: array<f32>;
@group(0) @binding(3) var<storage, read_write> wrong: array<atomic<u32>, 1>;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let at = vec2i(id.xy);
  var sum = 0.0;
  for (var dy = -1; dy <= 1; dy++) {
    for (var dx = -1; dx <= 1; dx++) {
      let one = clamp(at + vec2i(dx, dy), vec2i(0), vec2i(7));
      sum += a[one.y * 8 + one.x];
    }
  }
  b[id.y * 8 + id.x] = sum / 9.0;
}

@compute @workgroup_size(4)
fn judge(@builtin(local_invocation_index) k: u32) {
  if (guess[k] != b[(k / 2) * 8 + k % 2]) { atomicAdd(&wrong[0], 1u); }
}
```
```expect
wrong: 0
```
```done
4, 2, 2 and 1: the corner counted itself four times. They still add up to 9, so nothing was lost, but the light piled up against the edge. Other ways of filling in the outside, such as zeros or a mirror, make other edges.
```
```wgsl answer
//! a = 9, 63 * 0
//! b = 64 * 0
//! guess = 4 2 2 1
//! wrong = 1 * 0
//! run main 1
//! run judge 1
//! show wrong
@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> b: array<f32>;
@group(0) @binding(2) var<storage, read> guess: array<f32>;
@group(0) @binding(3) var<storage, read_write> wrong: array<atomic<u32>, 1>;
@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let at = vec2i(id.xy);
  var sum = 0.0;
  for (var dy = -1; dy <= 1; dy++) {
    for (var dx = -1; dx <= 1; dx++) {
      let one = clamp(at + vec2i(dx, dy), vec2i(0), vec2i(7));
      sum += a[one.y * 8 + one.x];
    }
  }
  b[id.y * 8 + id.x] = sum / 9.0;
}
@compute @workgroup_size(4)
fn judge(@builtin(local_invocation_index) k: u32) {
  if (guess[k] != b[(k / 2) * 8 + k % 2]) { atomicAdd(&wrong[0], 1u); }
}
```

# Tables times tables
If you learn one thing from this part, let it be this one. Rotating a model in a game, and answering you in a chat: both are **matrix products**.

The number at (row, column) of the result: go along that row of `a` and down that column of `b`, multiply pair by pair, and add up.

Each result stands by itself, so there is a thread for each. For tables of 4096 × 4096 that is 16 million threads, each with 4096 products. A large card does it many times a second.

> **Try it.** Write the line in the loop.

```wgsl start matmul.wgsl
//! a = 1..16
//! b = 1..16
//! c = 16 * 0
//! run main 1
//! grid c 4
//! show c

@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read> b: array<f32>;
@group(0) @binding(2) var<storage, read_write> c: array<f32>;

@compute @workgroup_size(4, 4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let row = id.y;
  let column = id.x;
  var sum = 0.0;
  for (var k = 0u; k < 4; k++) {
  }
  c[row * 4 + column] = sum;
}
```
```expect
c: 90 100 110 120 202 228 254 280 314 356 398 440 426 484 542 600
```
```done
Cards now have special parts that do nothing but this.
```
```wgsl answer
//! a = 1..16
//! b = 1..16
//! c = 16 * 0
//! run main 1
//! grid c 4
//! show c
@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read> b: array<f32>;
@group(0) @binding(2) var<storage, read_write> c: array<f32>;
@compute @workgroup_size(4, 4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let row = id.y;
  let column = id.x;
  var sum = 0.0;
  for (var k = 0u; k < 4; k++) {
    sum += a[row * 4 + k] * b[k * 4 + column];
  }
  c[row * 4 + column] = sum;
}
```

## A table that moves things
A table of 0s and 1s does not change numbers: it moves them. Column j of `c` is made of the columns of `a`, as much of each as column j of `b` says.

Here `a` is 1 to 16 again. Before you change anything, decide what `c` is when `b` has 1s from the top left to the bottom right, and 0s everywhere else.

> **Then.** Write `b` in line 2, so that `c` is `a` with its columns the other way round.

```wgsl start moves.wgsl
//! a = 1..16
//! b = 16 * 0
//! c = 16 * 0
//! run main 1
//! grid c 4
//! show c

@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read> b: array<f32>;
@group(0) @binding(2) var<storage, read_write> c: array<f32>;

@compute @workgroup_size(4, 4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let row = id.y;
  let column = id.x;
  var sum = 0.0;
  for (var k = 0u; k < 4; k++) {
    sum += a[row * 4 + k] * b[k * 4 + column];
  }
  c[row * 4 + column] = sum;
}
```
```expect
c: 4 3 2 1 8 7 6 5 12 11 10 9 16 15 14 13
```
```done
A 1 in row 3 of column 0 of `b` sends column 3 of `a` to column 0. To turn the rows round instead, the same table goes in front: `b` times `a`.
```
```wgsl answer
//! a = 1..16
//! b = 0 0 0 1, 0 0 1 0, 0 1 0 0, 1 0 0 0
//! c = 16 * 0
//! run main 1
//! grid c 4
//! show c
@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read> b: array<f32>;
@group(0) @binding(2) var<storage, read_write> c: array<f32>;
@compute @workgroup_size(4, 4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let row = id.y;
  let column = id.x;
  var sum = 0.0;
  for (var k = 0u; k < 4; k++) {
    sum += a[row * 4 + k] * b[k * 4 + column];
  }
  c[row * 4 + column] = sum;
}
```

## Fetch once, share in the group
In a product of 8 × 8, every number of `a` is read by all eight threads of its row of `c`. Memory is slow, and the group's table from part 5 is quick.

So a group of 4 × 4 threads works through a tile at a time. Each thread fetches **one** number of `a` and one of `b` into the tables `ta` and `tb`, the group waits, and then all of them take what they need from there.

This program fetches the tiles, and then does not use them: its loop still goes to memory. `reads` counts every read.

> **Then.** Make the loop take its numbers from `ta` and `tb`, so that `c` stays the same and `reads` falls to 256.

```wgsl start tiles.wgsl
//! a = 1..64
//! b = 1..64
//! c = 64 * 0
//! reads = 1 * 0
//! run main 2 2
//! show c
//! show reads

@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read> b: array<f32>;
@group(0) @binding(2) var<storage, read_write> c: array<f32>;
@group(0) @binding(3) var<storage, read_write> reads: array<atomic<u32>, 1>;
var<workgroup> ta: array<array<f32, 4>, 4>;
var<workgroup> tb: array<array<f32, 4>, 4>;

fn read_a(i: u32) -> f32 { atomicAdd(&reads[0], 1u); return a[i]; }
fn read_b(i: u32) -> f32 { atomicAdd(&reads[0], 1u); return b[i]; }

@compute @workgroup_size(4, 4)
fn main(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_id) here: vec3u) {
  let row = id.y;
  let column = id.x;
  var sum = 0.0;
  for (var tile = 0u; tile < 2; tile++) {
    ta[here.y][here.x] = read_a(row * 8 + tile * 4 + here.x);
    tb[here.y][here.x] = read_b((tile * 4 + here.y) * 8 + column);
    workgroupBarrier();
    for (var k = 0u; k < 4; k++) {
      sum += read_a(row * 8 + tile * 4 + k) * read_b((tile * 4 + k) * 8 + column);
    }
    workgroupBarrier();
  }
  c[row * 8 + column] = sum;
}
```
```expect
c: 1380 1416 1452 1488 1524 1560 1596 1632 3236 3336 3436 3536 3636 3736 3836 3936 5092 5256 5420 5584 5748 5912 6076 6240 6948 7176 7404 7632 7860 8088 8316 8544 8804 9096 9388 9680 9972 10264 10556 10848 10660 11016 11372 11728 12084 12440 12796 13152 12516 12936 13356 13776 14196 14616 15036 15456 14372 14856 15340 15824 16308 16792 17276 17760
reads: 256
```
```done
A quarter of the reads, and with tiles of 16 × 16 it would be a sixteenth. The barriers are what make it right: the first so that nobody reads a tile not yet fetched, the second so that nobody fetches the next while another still reads.
```
```wgsl answer
//! a = 1..64
//! b = 1..64
//! c = 64 * 0
//! reads = 1 * 0
//! run main 2 2
//! show c
//! show reads
@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read> b: array<f32>;
@group(0) @binding(2) var<storage, read_write> c: array<f32>;
@group(0) @binding(3) var<storage, read_write> reads: array<atomic<u32>, 1>;
var<workgroup> ta: array<array<f32, 4>, 4>;
var<workgroup> tb: array<array<f32, 4>, 4>;
fn read_a(i: u32) -> f32 { atomicAdd(&reads[0], 1u); return a[i]; }
fn read_b(i: u32) -> f32 { atomicAdd(&reads[0], 1u); return b[i]; }
@compute @workgroup_size(4, 4)
fn main(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_id) here: vec3u) {
  let row = id.y;
  let column = id.x;
  var sum = 0.0;
  for (var tile = 0u; tile < 2; tile++) {
    ta[here.y][here.x] = read_a(row * 8 + tile * 4 + here.x);
    tb[here.y][here.x] = read_b((tile * 4 + here.y) * 8 + column);
    workgroupBarrier();
    for (var k = 0u; k < 4; k++) {
      sum += ta[here.y][k] * tb[k][here.x];
    }
    workgroupBarrier();
  }
  c[row * 8 + column] = sum;
}
```
