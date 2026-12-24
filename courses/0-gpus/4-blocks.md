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
