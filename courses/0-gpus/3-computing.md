workspace: gpus | GPUs
project: gpu3 | 5 · Computing without pictures

# No picture at all
A graphics card need not make pictures. Give it a list of numbers, and take another one back.

This runs **on your own card**. The language is WGSL, which every browser knows. `@compute` marks what runs, and `id.x` says which thread I am. There are as many as there are numbers.

Lines with `//!` are for Moonforge: what is in the list, how much is run, and what to show. A page around it would say the same in its own words.

- `run main 2` starts 2 groups. Each has 4 threads, as `@workgroup_size(4)` says. Eight in all.

![run main 2: two groups of four threads, and each thread reads and writes the place of its own id](figures/p5-dispatch.svg)

**In practice.** Using a graphics card for work beyond drawing pictures is called GPGPU. Weather forecasting and training neural networks both make use of it.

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

## Fewer threads than numbers
A list may hold a million numbers, and a card runs only some thousands of threads at a time. So one thread often takes several: its own place, then the place as far on as there are threads, and so on until the list ends.

Here 4 threads have 8 numbers. `ran` counts the threads, so you can see that nobody started more, and `done` counts the numbers worked on.

![Four threads and eight numbers: each takes its own place, then the place as far on as there are threads](figures/p5-stride.svg)

> **Then.** Let each of the 4 threads work on two numbers, so that each of the 8 is done once.

```wgsl start two.wgsl
//! a = 1 2 3 4 5 6 7 8
//! out = 8 * 0
//! ran = 0
//! done = 0
//! run main 1
//! show out
//! show ran
//! show done

@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> out: array<f32>;
@group(0) @binding(2) var<storage, read_write> ran: atomic<u32>;
@group(0) @binding(3) var<storage, read_write> done: atomic<u32>;

fn work(i: u32) {
  atomicAdd(&done, 1);                // one more number worked on
  out[i] = a[i] * a[i] + 1.0;
}

@compute @workgroup_size(4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  atomicAdd(&ran, 1);                 // one more thread
  let threads = 4u;                   // how many there are in all
  work(id.x);
}
```
```expect
out: 2 5 10 17 26 37 50 65
ran: 4
done: 8
```
```done
Each number once, and four threads for eight. A loop that steps on by the number of threads works for any list, however long: it is called a grid-stride loop.
```
```wgsl answer
//! a = 1 2 3 4 5 6 7 8
//! out = 8 * 0
//! ran = 0
//! done = 0
//! run main 1
//! show out
//! show ran
//! show done
@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> out: array<f32>;
@group(0) @binding(2) var<storage, read_write> ran: atomic<u32>;
@group(0) @binding(3) var<storage, read_write> done: atomic<u32>;
fn work(i: u32) {
  atomicAdd(&done, 1);
  out[i] = a[i] * a[i] + 1.0;
}
@compute @workgroup_size(4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  atomicAdd(&ran, 1);
  let threads = 4u;
  for (var i = id.x; i < arrayLength(&a); i += threads) { work(i); }
}
```

# Groups
Threads come in **groups**. Those of one group run together on one part of the card, and can work together. Between groups there is no order, and nothing is promised.

A thread can ask for three numbers:

- `workgroup_id`: which group,
- `local_invocation_index`: its place in the group,
- `global_invocation_id`: both at once, its place among all.

![Three groups of four: the group, the place in it, and the place among all, as each thread may ask](figures/p5-ids.svg)

A card has dozens of such parts. When you start 1000 groups, each part takes one, and then the next that is waiting.

**In practice.** A program that counts on group 0 being done before group 1 may work on your card and fail on another. This fault is called a race condition: the result depends on who happens to come first.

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

## Trace it by hand
Here each thread writes its own `id.x`, but not at its own place. Thread 5 is in group 1, at place 1, so it writes 5 into `out[1 * 3 + 1]`, which is `out[4]`.

This program does not show `out`. It only says how many of your twelve numbers are wrong.

> **Then.** On paper, work out all twelve numbers of `out`, and write them into the line `//! guess`. Change nothing else.

```wgsl start trace.wgsl
//! out = 12 * 0
//! guess = 12 * 0
//! wrong = 0
//! run main 3
//! run compare 1
//! show wrong

@group(0) @binding(0) var<storage, read_write> out: array<u32>;
@group(0) @binding(1) var<storage, read> guess: array<u32>;
@group(0) @binding(2) var<storage, read_write> wrong: u32;

@compute @workgroup_size(4)
fn main(@builtin(global_invocation_id) id: vec3u,
        @builtin(workgroup_id) group: vec3u,
        @builtin(local_invocation_index) place: u32) {
  out[place * 3 + group.x] = id.x;
}

@compute @workgroup_size(1)
fn compare() {
  for (var i = 0u; i < 12; i++) { if (out[i] != guess[i]) { wrong += 1; } }
}
```
```expect
wrong: 0
```
```done
Read down the columns: each group's four threads landed three places apart. Turning rows into columns like this is a transpose, and it is all in one sum.
```
```wgsl answer
//! out = 12 * 0
//! guess = 0 4 8 1 5 9 2 6 10 3 7 11
//! wrong = 0
//! run main 3
//! run compare 1
//! show wrong
@group(0) @binding(0) var<storage, read_write> out: array<u32>;
@group(0) @binding(1) var<storage, read> guess: array<u32>;
@group(0) @binding(2) var<storage, read_write> wrong: u32;
@compute @workgroup_size(4)
fn main(@builtin(global_invocation_id) id: vec3u, @builtin(workgroup_id) group: vec3u, @builtin(local_invocation_index) place: u32) {
  out[place * 3 + group.x] = id.x;
}
@compute @workgroup_size(1)
fn compare() {
  for (var i = 0u; i < 12; i++) { if (out[i] != guess[i]) { wrong += 1; } }
}
```

## Rows and columns
A table has two sides, and so can the threads. `@workgroup_size(4, 2)` is 4 across and 2 down, and `run main 2 3` starts 2 groups across and 3 down. Then `id.x` is the column, and `id.y` the row.

![Groups of 4 by 2, started 2 across and 3 down: one thread for each cell of a table of 8 by 6](figures/p5-grid.svg)

In memory the table is still one long list, row after row. How far along that list does row 2 begin?

> **Then.** Write each cell's row times 10, plus its column, at the cell's own place in `out`.

```wgsl start rows.wgsl
//! out = 48 * 0
//! run main 2 3
//! grid out 8
//! show out

@group(0) @binding(0) var<storage, read_write> out: array<u32>;

@compute @workgroup_size(4, 2)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let column = id.x;          // 0 to 7: 2 groups across, 4 wide each
  let row = id.y;             // 0 to 5: 3 groups down, 2 high each
  out[column] = row * 10 + column;
}
```
```expect
out: 0 1 2 3 4 5 6 7 10 11 12 13 14 15 16 17 20 21 22 23 24 25 26 27 30 31 32 33 34 35 36 37 40 41 42 43 44 45 46 47 50 51 52 53 54 55 56 57
```
```done
A row is as long as the whole table is wide, never as one group. Every picture on a card is found this way: y times the width, plus x.
```
```wgsl answer
//! out = 48 * 0
//! run main 2 3
//! grid out 8
//! show out
@group(0) @binding(0) var<storage, read_write> out: array<u32>;
@compute @workgroup_size(4, 2)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let column = id.x;
  let row = id.y;
  out[row * 8 + column] = row * 10 + column;
}
```

# One sum, many writers
Count the even numbers. Every thread looks at one, and if it is even, adds 1 to the same box.

Here that is with a plain box. Of 1 to 100, fifty are even, so it should say 50. Run it, and run it again.

```wgsl example lost.wgsl
//! a = 1..100
//! count = 1 * 0
//! run main 2
//! show count

@group(0) @binding(0) var<storage, read> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> count: array<u32>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= arrayLength(&a)) { return; }
  if (a[id.x] % 2 == 0) { count[0] = count[0] + 1; }     // read, add one, write back
}
```

## Why most were lost
Two threads read the box in the same moment, add one each, and write the same number back. One of the two is lost, and with dozens at once, most are. How many depends on your card, and may change from run to run.

```sim
// Many threads add 1 to one box. Each plain add is two moves, a read and then a write, and others may come between: watch the box
// fall behind the threads that have finished. Turn on atomic, and each add is one move that nobody can come between.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'threads', kind: 'number', default: 8, range: [2, 16, 1], says: 'How many threads each add 1 to the box' },
          { name: 'atomic', kind: 'flag', default: false, says: 'Whether each add reads, adds and writes in one go' },
        ],
        measures: [{ name: 'box' }, { name: 'finished' }, { name: 'lost' }],
      },
      init(params, seed) {
        return { box: 0, held: Array.from({ length: params.threads }, () => null), done: Array.from({ length: params.threads }, () => false), atomic: params.atomic, random: seed, last: null };
      },
      step(state) {
        const waiting = state.done.map((one, at) => (one ? -1 : at)).filter((at) => at >= 0);
        if (!waiting.length) return { ...state, last: null };
        const [pick, random] = drawn(state.random);
        const who = waiting[Math.floor(pick * waiting.length)];
        const held = [...state.held];
        const done = [...state.done];
        let box = state.box;
        if (state.atomic) (box += 1), (done[who] = true);
        else if (held[who] === null) held[who] = box;
        else (box = held[who] + 1), (done[who] = true);
        return { ...state, box, held, done, random, last: who };
      },
      measures: (state) => {
        const finished = state.done.filter(Boolean).length;
        return { box: state.box, finished, lost: finished - state.box };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two.
        const foot = view.width < 400 ? 17 : 0;
        const n = state.done.length;
        const wide = Math.min(56, (view.width - 24) / n);
        const left = (view.width - wide * n) / 2;
        // Where the threads stand closer than their words are long, the words take turns in two rows or three.
        const rows = wide < 38 ? Math.ceil(48 / wide) : 1;
        c.font = '13px sans-serif';
        c.textAlign = 'center';
        c.fillStyle = view.look.ink;
        c.fillText('the box', view.width / 2, 28);
        c.font = '28px sans-serif';
        c.fillText(String(state.box), view.width / 2, 66);
        c.font = '12px sans-serif';
        state.done.forEach((done, at) => {
          const x = left + at * wide + wide / 2;
          const y = view.height / 2 + 30;
          c.fillStyle = done ? view.look.tints.green : state.held[at] !== null ? view.look.tints.orange : view.look.faint;
          c.beginPath();
          c.arc(x, y, Math.min(18, wide / 2 - 3), 0, Math.PI * 2);
          c.fill();
          if (at === state.last) {
            c.strokeStyle = view.look.accent;
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(x, y - 22);
            c.lineTo(view.width / 2, 74);
            c.stroke();
          }
          c.fillStyle = view.look.ink;
          c.fillText(state.held[at] !== null && !done ? `read ${state.held[at]}` : done ? 'done' : 'waits', x, y + (rows > 1 ? 28 + 14 * (at % rows) : 36));
        });
        const finished = state.done.filter(Boolean).length;
        c.textAlign = 'left';
        c.fillStyle = view.look.dim;
        c.font = '13px sans-serif';
        const said = `${finished} of ${n} have added 1,\nand the box says ${state.box}: ${finished - state.box} lost.`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 14 - foot + 17 * at));
      },
      says: (state) => `The box says ${state.box}, and ${state.done.filter(Boolean).length} threads have added to it.`,
    },
  },
  { title: 'Adding to one box', steps: 40, rate: 3, charts: ['box', 'lost'] },
);
```

So the box is `atomic`: `atomicAdd(&box, 1)` reads, adds and writes in one go, and nobody comes between.

WGSL does not even let you write to such a box in another way. CUDA does, and you find out later.

**In practice.** Two people book the last seat at the same moment. Both programs read that it is free, both write a name, and one name is gone. Databases call this a lost update, and have ways to prevent it.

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

## The largest and the smallest
An atomic box can do more than add. `atomicMax` keeps the larger of what it holds and what it is given, in one go, and `atomicMin` keeps the smaller.

Here 16 threads each bring one number, and `box[0]` ends as the largest. Before you run your change, ask what `box[1]` holds as it begins.

> **Then.** Find the smallest of the 16 as well, in `box[1]`.

```wgsl start extremes.wgsl
//! a = 41 7 93 18 64 3 77 52 29 88 15 60 36 97 24 70
//! box = 2 * 0
//! run main 1
//! show box

@group(0) @binding(0) var<storage, read> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> box: array<atomic<u32>, 2>;

@compute @workgroup_size(16)
fn main(@builtin(global_invocation_id) id: vec3u) {
  atomicMax(&box[0], a[id.x]);        // the largest
  // the smallest, into box[1]
}
```
```expect
box: 97 3
```
```done
A box for the smallest has to begin above every number it may meet, or it never moves from 0. A box for a sum begins at 0, one for a product at 1: each at what changes nothing.
```
```wgsl answer
//! a = 41 7 93 18 64 3 77 52 29 88 15 60 36 97 24 70
//! box = 0 4294967295
//! run main 1
//! show box
@group(0) @binding(0) var<storage, read> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> box: array<atomic<u32>, 2>;
@compute @workgroup_size(16)
fn main(@builtin(global_invocation_id) id: vec3u) {
  atomicMax(&box[0], a[id.x]);
  atomicMin(&box[1], a[id.x]);
}
```

## A ticket each
`atomicAdd` gives back what the box held before it added. So it is a ticket machine: each thread that calls it gets a number of its own, 0, 1, 2 and on, and no two get the same.

Here the threads keep only the numbers above 20, and every one of them writes into `kept[0]`. Then `add` sums `kept` from the front, as far as `n` says.

Once it is right, run it twice, and look at the order in `kept`.

> **Then.** Give each kept number a place of its own at the front of `kept`.

```wgsl start tickets.wgsl
//! a = 32 9 13 16 27 20 4 5 6 3 26 29 31 7 23 1 28 14 24 17 8 30 15 2 18 22 19 11 10 25 12 21
//! kept = 32 * 0
//! n = 0
//! total = 0
//! run main 1
//! run add 1
//! show kept
//! show n
//! show total

@group(0) @binding(0) var<storage, read> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> kept: array<u32>;
@group(0) @binding(2) var<storage, read_write> n: atomic<u32>;
@group(0) @binding(3) var<storage, read_write> total: u32;

@compute @workgroup_size(32)
fn main(@builtin(global_invocation_id) id: vec3u) {
  if (a[id.x] <= 20) { return; }
  atomicAdd(&n, 1);
  kept[0] = a[id.x];
}

@compute @workgroup_size(1)
fn add() {
  for (var i = 0u; i < atomicLoad(&n); i++) { total += kept[i]; }     // from the front
}
```
```expect
n: 12
total: 318
```
```done
Twelve numbers, packed tight at the front, and nobody had to know where the others went. Which ticket a thread gets is not promised, so on a card the order may change from run to run.
```
```wgsl answer
//! a = 32 9 13 16 27 20 4 5 6 3 26 29 31 7 23 1 28 14 24 17 8 30 15 2 18 22 19 11 10 25 12 21
//! kept = 32 * 0
//! n = 0
//! total = 0
//! run main 1
//! run add 1
//! show kept
//! show n
//! show total
@group(0) @binding(0) var<storage, read> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> kept: array<u32>;
@group(0) @binding(2) var<storage, read_write> n: atomic<u32>;
@group(0) @binding(3) var<storage, read_write> total: u32;
@compute @workgroup_size(32)
fn main(@builtin(global_invocation_id) id: vec3u) {
  if (a[id.x] <= 20) { return; }
  let ticket = atomicAdd(&n, 1);
  kept[ticket] = a[id.x];
}
@compute @workgroup_size(1)
fn add() {
  for (var i = 0u; i < atomicLoad(&n); i++) { total += kept[i]; }
}
```

# A table for the group
The threads of a group share a small, very fast memory: `var<workgroup>`. And they can wait for each other: at `workgroupBarrier()` nobody goes on until all of the group have come.

So: put your number on the table, wait, then take what another put there.

![The threads of a group put their numbers down at different moments, and none goes past the barrier until all have](figures/p5-barrier.svg)

Here each group of 8 is to turn its numbers round. Without the barrier, some would take before the other has put anything down.

**In practice.** If only some threads of a group came to a barrier, they could wait for ever for the rest. So WGSL refuses a program where that might happen, before it runs. The check is called uniformity analysis.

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

## Everyone reads the whole table
After the barrier, a thread may read every place of the table, not only one. Nobody writes to it again, so nobody has to wait a second time.

Here are three classes of 8, each with its own scores. Each score is to become how far it lies from the mean of **its own** class: above it, or below.

> **Then.** Work out `mean` from the table, and see each class come out around 0.

```wgsl start mean.wgsl
//! a = 3 9 4 8 6 2 7 1, 10 10 10 10 20 20 20 20, 5 0 5 0 5 0 5 40
//! out = 24 * 0
//! run main 3
//! show out

@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> out: array<f32>;
var<workgroup> table: array<f32, 8>;

@compute @workgroup_size(8)
fn main(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_index) place: u32) {
  table[place] = a[id.x];
  workgroupBarrier();
  var mean = 0.0;
  out[id.x] = a[id.x] - mean;
}
```
```expect
out: -2 4 -1 3 1 -3 2 -4 -5 -5 -5 -5 5 5 5 5 -2.5 -7.5 -2.5 -7.5 -2.5 -7.5 -2.5 32.5
```
```done
Each of the 8 added up the same table, and none of them went back to the card's large, slow memory for it. That is what the table is for.
```
```wgsl answer
//! a = 3 9 4 8 6 2 7 1, 10 10 10 10 20 20 20 20, 5 0 5 0 5 0 5 40
//! out = 24 * 0
//! run main 3
//! show out
@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> out: array<f32>;
var<workgroup> table: array<f32, 8>;
@compute @workgroup_size(8)
fn main(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_index) place: u32) {
  table[place] = a[id.x];
  workgroupBarrier();
  var mean = 0.0;
  for (var k = 0u; k < 8; k++) { mean += table[k]; }
  mean /= 8.0;
  out[id.x] = a[id.x] - mean;
}
```

## Sixteen on a table for eight
A group may keep more on its table than it has threads. Then each thread puts down two numbers, and takes up two.

Here 8 threads are to turn round 16 numbers at a time. Each puts down its own number and the one 8 places on, and the barrier stays between putting down and taking up.

> **Then.** Put down each thread's second number, and take up its second one, so that every block of 16 is turned round.

```wgsl start sixteen.wgsl
//! a = 1..48
//! run main 3
//! show a

@group(0) @binding(0) var<storage, read_write> a: array<f32>;
var<workgroup> table: array<f32, 16>;

@compute @workgroup_size(8)
fn main(@builtin(workgroup_id) group: vec3u, @builtin(local_invocation_index) place: u32) {
  let block = group.x * 16;           // where this group's 16 begin
  table[place] = a[block + place];
  workgroupBarrier();
  a[block + place] = table[15 - place];
}
```
```expect
a: 16 15 14 13 12 11 10 9 8 7 6 5 4 3 2 1 32 31 30 29 28 27 26 25 24 23 22 21 20 19 18 17 48 47 46 45 44 43 42 41 40 39 38 37 36 35 34 33
```
```done
Fewer threads, each with more to do, and still one barrier. On a card that is often quicker: the table is shared by fewer, and each thread's start costs less.
```
```wgsl answer
//! a = 1..48
//! run main 3
//! show a
@group(0) @binding(0) var<storage, read_write> a: array<f32>;
var<workgroup> table: array<f32, 16>;
@compute @workgroup_size(8)
fn main(@builtin(workgroup_id) group: vec3u, @builtin(local_invocation_index) place: u32) {
  let block = group.x * 16;
  table[place] = a[block + place];
  table[place + 8] = a[block + place + 8];
  workgroupBarrier();
  a[block + place] = table[15 - place];
  a[block + place + 8] = table[7 - place];
}
```

# Life
A field of cells, each alive or not. In every round:

- An empty cell with exactly **3** living neighbours comes alive.
- A living one with **2 or 3** goes on living. Any other dies.

That is all, and yet things walk about in it. This one is called a glider.

All cells change at the same moment, so there are two fields: read from one and write to the other, and change over each round. `round` counts them. At the edge it goes on at the other side.

```sim
// A glider in the game of Life, one round a step. With two fields every cell reads the round before; with one, a cell reads
// neighbours that this round has already changed. Watch the glider walk with two, and fall apart with one.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'size', kind: 'number', default: 10, range: [6, 16, 1], says: 'How many cells on each side of the field' },
          { name: 'two fields', kind: 'flag', default: true, says: 'Read from one field and write the other, or write into the field being read' },
        ],
        measures: [{ name: 'alive' }, { name: 'round' }],
      },
      init(params) {
        const n = params.size;
        const cells = Array.from({ length: n * n }, () => 0);
        for (const [x, y] of [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]]) cells[y * n + x] = 1;
        return { n, cells, two: params['two fields'], round: 0 };
      },
      step(state) {
        const { n } = state;
        const read = state.two ? [...state.cells] : state.cells;
        const next = state.two ? [...state.cells] : [...state.cells];
        const from = state.two ? read : next;
        for (let y = 0; y < n; y += 1)
          for (let x = 0; x < n; x += 1) {
            let around = 0;
            for (let dy = -1; dy <= 1; dy += 1)
              for (let dx = -1; dx <= 1; dx += 1) if (dx || dy) around += from[((y + dy + n) % n) * n + ((x + dx + n) % n)];
            const alive = from[y * n + x];
            next[y * n + x] = around === 3 || (alive === 1 && around === 2) ? 1 : 0;
          }
        return { ...state, cells: next, round: state.round + 1 };
      },
      measures: (state) => ({ alive: state.cells.reduce((sum, one) => sum + one, 0), round: state.round }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const { n } = state;
        const side = Math.min(view.width - 24, view.height - 48) / n;
        const left = (view.width - side * n) / 2;
        for (let y = 0; y < n; y += 1)
          for (let x = 0; x < n; x += 1) {
            c.fillStyle = state.cells[y * n + x] ? view.look.accent : view.look.faint;
            c.globalAlpha = state.cells[y * n + x] ? 1 : 0.25;
            c.fillRect(left + x * side + 1, 12 + y * side + 1, side - 2, side - 2);
          }
        c.globalAlpha = 1;
        c.fillStyle = view.look.dim;
        c.font = '13px sans-serif';
        c.fillText(`Round ${state.round}, ${state.two ? 'two fields' : 'one field'}: ${state.cells.reduce((s, one) => s + one, 0)} alive.`, 12, view.height - 14);
      },
      says: (state) => `Round ${state.round}: ${state.cells.reduce((s, one) => s + one, 0)} cells alive.`,
    },
  },
  { title: 'One field or two', steps: 40, rate: 4, charts: ['alive'] },
);
```

- Play the grid in Output.

**In practice.** This is Conway's Game of Life. With gliders as signals, people have built clocks and even whole computers inside it, out of nothing but these rules.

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

## The other way
The rule says nothing of walking, and nothing of a way to go. The glider walks down and to the right only because of its shape.

The line `//! a` is the field as it begins, row after row, 8 to a row: a 1 is a living cell. Draw the glider's 3 by 3 corner on paper first.

> **Then.** Change only the line `//! a`: turn the glider upside down and left to right, in the same corner, and see it walk up and to the left.

```wgsl start back.wgsl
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
```expect
a: 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 1 1 0 0 0 0 0 1 0 0 0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0
```
```done
Mirrored, it walks the other way, out over the top and the left, and back in at the bottom and the right. The rule was never told.
```
```wgsl answer
//! a = 1 1 1, 5 * 0, 1, 8 * 0, 1, 46 * 0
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

## Count them as you go
How many cells live after each round? Each thread knows only its own cell. So each one adds what it will be to a box for that round, and the boxes are atomic, as in the lesson on many writers.

This field begins with five cells in another shape, near the middle. It does not walk: it grows, and on so small a field it soon meets itself round the edges.

> **Then.** Count the living after each round into `alive`, one box for each of the 16 rounds.

```wgsl start alive.wgsl
//! a = 20 * 0, 1 1, 5 * 0, 1 1, 7 * 0, 1, 27 * 0
//! b = 64 * 0
//! alive = 16 * 0
//! run main 1 times 16
//! grid a 8 every 2
//! show alive

@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> b: array<u32>;
@group(0) @binding(2) var<uniform> round: u32;
@group(0) @binding(3) var<storage, read_write> alive: array<atomic<u32>, 16>;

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
  let here = cell(x, y);
  let next = select(0u, 1u, around == 3 || (here == 1 && around == 2));
  if (round % 2 == 0) { b[id.y * 8 + id.x] = next; } else { a[id.y * 8 + id.x] = next; }
}
```
```expect
alive: 6 7 9 8 9 12 11 18 11 12 11 13 13 18 13 14
```
```done
Five cells became fourteen, and no thread ever saw more than its own nine. Counting while the work goes on costs one atomic add, and saves reading the whole field back.
```
```wgsl answer
//! a = 20 * 0, 1 1, 5 * 0, 1 1, 7 * 0, 1, 27 * 0
//! b = 64 * 0
//! alive = 16 * 0
//! run main 1 times 16
//! grid a 8 every 2
//! show alive
@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> b: array<u32>;
@group(0) @binding(2) var<uniform> round: u32;
@group(0) @binding(3) var<storage, read_write> alive: array<atomic<u32>, 16>;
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
  let here = cell(x, y);
  let next = select(0u, 1u, around == 3 || (here == 1 && around == 2));
  if (round % 2 == 0) { b[id.y * 8 + id.x] = next; } else { a[id.y * 8 + id.x] = next; }
  atomicAdd(&alive[round], next);
}
```
