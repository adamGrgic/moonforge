workspace: gpus | GPUs
project: gpu3 | 5 · Computing without pictures

# No picture at all
A graphics card need not make pictures. Give it a list of numbers, and take another one back.

This runs **on your own card**. The language is WGSL, which every browser knows. `@compute` marks what runs, and `id.x` says which thread I am. There are as many as there are numbers.

Lines with `//!` are for Moonforge: what is in the list, how much is run, and what to show. A page around it would say the same in its own words.

- `run main 2` starts 2 groups. Each has 4 threads, as `@workgroup_size(4)` says. Eight in all.

> **Try it.** Give back each number times itself, plus 1.

```wgsl start list.wgsl
//! a = 1 2 3 4 5 6 7 8
//! out = 8 * 0
//! run main 2
//! show out

@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> out: array<f32>;

@compute @workgroup_size(4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  out[id.x] = a[id.x] * 2.0;
}
```
```expect
out: 2 5 10 17 26 37 50 65
```
```done
No loop, and nobody counted. Eight threads, eight numbers, one moment.
```
```wgsl answer
//! a = 1 2 3 4 5 6 7 8
//! out = 8 * 0
//! run main 2
//! show out
@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> out: array<f32>;
@compute @workgroup_size(4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  out[id.x] = a[id.x] * a[id.x] + 1.0;
}
```

# Groups
Threads come in **groups**. Those of one group run together on one part of the card, and can work together. Between groups there is no order, and nothing is promised.

A thread can ask for three numbers:

- `workgroup_id`: which group,
- `local_invocation_index`: its place in the group,
- `global_invocation_id`: both at once, its place among all.

A card has dozens of such parts. When you start 1000 groups, each part takes one, and then the next that is waiting.

> **Try it.** Write into `out`: the group times 10, plus the place in the group.

```wgsl start groups.wgsl
//! out = 12 * 0
//! run main 3
//! show out

@group(0) @binding(0) var<storage, read_write> out: array<u32>;

@compute @workgroup_size(4)
fn main(@builtin(global_invocation_id) id: vec3u,
        @builtin(workgroup_id) group: vec3u,
        @builtin(local_invocation_index) place: u32) {
  out[id.x] = group.x;
}
```
```expect
out: 0 1 2 3 10 11 12 13 20 21 22 23
```
```done
Now turn it round: id.x is the group times 4, plus the place. Everything on a card is found by such sums.
```
```wgsl answer
//! out = 12 * 0
//! run main 3
//! show out
@group(0) @binding(0) var<storage, read_write> out: array<u32>;
@compute @workgroup_size(4)
fn main(@builtin(global_invocation_id) id: vec3u, @builtin(workgroup_id) group: vec3u, @builtin(local_invocation_index) place: u32) {
  out[id.x] = group.x * 10 + place;
}
```

# One sum, many writers
Count the even numbers. Every thread looks at one, and if it is even, adds 1 to the same box.

Two threads may read the box in the same moment, add one each, and write the same number back. One is lost. So the box is `atomic`: `atomicAdd(&box, 1)` reads, adds and writes in one go, and nobody comes between.

WGSL does not even let you write to such a box in another way. CUDA does, and you find out later.

> **Try it.** Count the even ones in `count[0]`, and add up all the odd ones in `count[1]`.

```wgsl start count.wgsl
//! a = 1..100
//! count = 2 * 0
//! run main 2
//! show count

@group(0) @binding(0) var<storage, read> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> count: array<atomic<u32>, 2>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= arrayLength(&a)) { return; }      // 128 threads, and only 100 numbers
  atomicAdd(&count[0], 1);
}
```
```expect
count: 50 2500
```
```done
All 100 threads pushed at two boxes, and nothing was lost. It costs time, as you will measure in part 7.
```
```wgsl answer
//! a = 1..100
//! count = 2 * 0
//! run main 2
//! show count
@group(0) @binding(0) var<storage, read> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> count: array<atomic<u32>, 2>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= arrayLength(&a)) { return; }
  if (a[id.x] % 2 == 0) { atomicAdd(&count[0], 1); } else { atomicAdd(&count[1], a[id.x]); }
}
```

# A table for the group
The threads of a group share a small, very fast memory: `var<workgroup>`. And they can wait for each other: at `workgroupBarrier()` nobody goes on until all of the group have come.

So: put your number on the table, wait, then take what another put there.

Here each group of 8 is to turn its numbers round. Without the barrier, some would take before the other has put anything down.

> **Try it.** Put in the barrier, and take the right one.

```wgsl start table.wgsl
//! a = 1..24
//! run main 3
//! show a

@group(0) @binding(0) var<storage, read_write> a: array<f32>;
var<workgroup> table: array<f32, 8>;

@compute @workgroup_size(8)
fn main(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_index) place: u32) {
  table[place] = a[id.x];
  a[id.x] = table[place];
}
```
```expect
a: 8 7 6 5 4 3 2 1 16 15 14 13 12 11 10 9 24 23 22 21 20 19 18 17
```
```done
Put down, wait, take. Half of all quick programs for cards are made of that.
```
```wgsl answer
//! a = 1..24
//! run main 3
//! show a
@group(0) @binding(0) var<storage, read_write> a: array<f32>;
var<workgroup> table: array<f32, 8>;
@compute @workgroup_size(8)
fn main(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_index) place: u32) {
  table[place] = a[id.x];
  workgroupBarrier();
  a[id.x] = table[7 - place];
}
```

# Life
A field of cells, each alive or not. In every round:

- An empty cell with exactly **3** living neighbours comes alive.
- A living one with **2 or 3** goes on living. Any other dies.

That is all, and yet things walk about in it. This one is called a glider.

All cells change at the same moment, so there are two fields: read from one and write to the other, and change over each round. `round` counts them. At the edge it goes on at the other side.

- Play the grid in Output.

> **Try it.** Write the rule. `select(no, yes, condition)` chooses.

```wgsl start life.wgsl
//! a = 1 * 0, 1, 8 * 0, 1, 5 * 0, 1 1 1, 45 * 0
//! b = 64 * 0
//! run main 1 times 16
//! grid a 8 every 2
//! show a

@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> b: array<u32>;
@group(0) @binding(2) var<uniform> round: u32;

fn cell(x: u32, y: u32) -> u32 {
  let i = (y % 8) * 8 + x % 8;
  if (round % 2 == 0) { return a[i]; }
  return b[i];
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let x = id.x + 8;                 // so that x - 1 is never below 0
  let y = id.y + 8;
  let around = cell(x - 1, y - 1) + cell(x, y - 1) + cell(x + 1, y - 1) + cell(x - 1, y)
             + cell(x + 1, y) + cell(x - 1, y + 1) + cell(x, y + 1) + cell(x + 1, y + 1);
  let alive = cell(x, y);
  let next = alive;
  if (round % 2 == 0) { b[id.y * 8 + id.x] = next; } else { a[id.y * 8 + id.x] = next; }
}
```
```expect
a: 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 1 1 0 0 0 0 0 0 0 0 0
```
```done
It has walked four places down and four to the right. Nobody told it to walk.
```
```wgsl answer
//! a = 1 * 0, 1, 8 * 0, 1, 5 * 0, 1 1 1, 45 * 0
//! b = 64 * 0
//! run main 1 times 16
//! grid a 8 every 2
//! show a
@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> b: array<u32>;
@group(0) @binding(2) var<uniform> round: u32;
fn cell(x: u32, y: u32) -> u32 {
  let i = (y % 8) * 8 + x % 8;
  if (round % 2 == 0) { return a[i]; }
  return b[i];
}
@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let x = id.x + 8;
  let y = id.y + 8;
  let around = cell(x - 1, y - 1) + cell(x, y - 1) + cell(x + 1, y - 1) + cell(x - 1, y)
             + cell(x + 1, y) + cell(x - 1, y + 1) + cell(x, y + 1) + cell(x + 1, y + 1);
  let alive = cell(x, y);
  let next = select(0u, 1u, around == 3 || (alive == 1 && around == 2));
  if (round % 2 == 0) { b[id.y * 8 + id.x] = next; } else { a[id.y * 8 + id.x] = next; }
}
```
