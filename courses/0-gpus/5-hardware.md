workspace: gpus | GPUs
project: gpu5 | 7 · What your card is really like

# Marching in step
Now you measure **your own card**. Run each of these a few times: the first is often slow, since the card has to wake up.

Both programs do the very same amount of work. One thread in eight has 32 times as much to do as the others.

- `alike`: the busy ones sit together, whole groups of them.
- `mixed`: they are spread, one among every eight.

On a card, threads march in step, some 16 to 64 together. Where one has much to do, all the others beside it wait. So `mixed` takes far longer.

```sim
// Lanes marching in step: a group's eight lanes take one step of work together, and a lane that is done waits, faint, until the
// busiest lane of its group is done too. Watch how long the groups take when the busy items are spread, one in each group, and when
// they sit together in one group.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'spread', kind: 'flag', default: true, says: 'Whether the busy items are spread, one in every group, or together in one' },
          { name: 'heavy', kind: 'number', default: 8, range: [2, 16, 1], says: 'How many times the work of an easy item a busy one has' },
        ],
        measures: [{ name: 'steps' }, { name: 'waiting' }],
      },
      init(params) {
        // Eight groups of eight lanes, and eight busy items among the 64.
        const work = Array.from({ length: 64 }, (_, at) => ((params.spread ? at % 8 === 0 : at < 8) ? params.heavy : 1));
        return { work, group: 0, done: 0, steps: 0, idle: 0, busy: 0 };
      },
      step(state) {
        if (state.group >= 8) return state;
        const lanes = state.work.slice(state.group * 8, state.group * 8 + 8);
        const longest = Math.max(...lanes);
        const done = state.done + 1;
        const idle = state.idle + lanes.filter((one) => one < done).length;
        const busy = state.busy + 8;
        return done >= longest ? { ...state, group: state.group + 1, done: 0, steps: state.steps + 1, idle, busy } : { ...state, done, steps: state.steps + 1, idle, busy };
      },
      measures: (state) => ({ steps: state.steps, waiting: state.busy ? Math.round((100 * state.idle) / state.busy) : 0 }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const most = Math.max(...state.work);
        const tall = (view.height - 70 - foot) / 8;
        c.font = '12px sans-serif';
        for (let g = 0; g < 8; g += 1) {
          const y = 12 + g * tall;
          c.fillStyle = view.look.dim;
          c.fillText(`group ${g}`, 4, y + tall / 2 + 4);
          for (let lane = 0; lane < 8; lane += 1) {
            const need = state.work[g * 8 + lane];
            const did = g < state.group ? need : g === state.group ? Math.min(need, state.done) : 0;
            const x = 60 + lane * ((view.width - 70) / 8);
            const w = (view.width - 70) / 8 - 6;
            c.fillStyle = view.look.faint;
            c.fillRect(x, y + 2, w, tall - 6);
            c.fillStyle = need > 1 ? view.look.tints.orange : view.look.accent;
            c.fillRect(x, y + 2, (w * did) / most, tall - 6);
            // A lane that is done while its group still works only waits.
            if (g === state.group && did >= need && state.done > 0) {
              c.fillStyle = view.look.ink;
              // A narrow phone has a shorter word, clear of the next lane's.
              c.fillText(view.width < 332 ? 'wait' : 'waits', w < 31 ? x : x + 4, y + tall / 2 + 4);
            }
          }
        }
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const now = state.group >= 8 ? 'All eight done' : `Group ${state.group} at step ${state.done}`;
        const said = `${now}: ${state.steps} steps,\nlanes waited ${state.busy ? Math.round((100 * state.idle) / state.busy) : 0}% of them.`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 16 - foot + 17 * at));
      },
      says: (state) => `${state.steps} steps, lanes idle ${state.busy ? Math.round((100 * state.idle) / state.busy) : 0}% of the time.`,
    },
  },
  { title: 'A group waits for its busiest lane', steps: 140, rate: 12, charts: ['steps', 'waiting'] },
);
```

> **Try it.** Guess the two times before you run it. Then make the busy ones 1 in 64, and guess again.

```wgsl start step.wgsl
//! out = 65536 * 0
//! time
//! run alike 1024 times 10
//! run mixed 1024 times 10

@group(0) @binding(0) var<storage, read_write> out: array<f32>;

fn work(i: u32, rounds: u32) {
  var x = f32(i);
  for (var k = 0u; k < rounds; k++) { x = fract(x * 1.37 + 0.1); }
  out[i] = x;
}

@compute @workgroup_size(64)
fn alike(@builtin(global_invocation_id) id: vec3u) {
  work(id.x, select(32u, 1024u, (id.x / 64) % 8 == 0));
}

@compute @workgroup_size(64)
fn mixed(@builtin(global_invocation_id) id: vec3u) {
  work(id.x, select(32u, 1024u, id.x % 8 == 0));
}
```

## Sort the work, not the threads
Mostly you cannot choose which items are hard: they come as they come. Here items 0, 8, 16 and so on are busy, and that stays so.

What you can choose is **which thread takes which item**. Only `item(t)` decides it. Let the first 8192 threads, 128 whole groups, take the busy items in order: thread `t` takes item `8t`. The threads after them take the others in order: 1 to 7, then 9 to 15, and so on.

`who` shows the item each thread took, and `tally` runs last to see that every item was taken once and none twice. Watch the time of `sorted` against `mixed`.

```diagram
across
title: Which item each thread takes: the busy items first, in whole groups of their own, then the easy ones in order
first[Threads 0 to 8191]:::1 -- item 8t --> busy[Items 0, 8, 16 and on: all busy]:::2
rest[Threads 8192 to 65535]:::1 -- in order --> easy[Items 1 to 7, 9 to 15 and on: all easy]:::0
busy --> slow(128 groups, every lane busy)
easy --> quick(896 groups, every lane easy)
```

**In practice.** When a picture is drawn with rays, one ray may escape into the sky while another bounces many times. This can cause divergence. Putting rays with similar work together can leave fewer threads waiting.

> **Then.** Write `item(t)`. Work out on paper which items threads 8192 and 8199 take before you write it.

```wgsl start sorted.wgsl
//! out = 65536 * 0
//! who = 65536 * 0
//! seen = 65536 * 0
//! fair = 1 * 0
//! time
//! run mixed 1024 times 10
//! run sorted 1024 times 10
//! run tally 1
//! show who
//! show fair

@group(0) @binding(0) var<storage, read_write> out: array<f32>;
@group(0) @binding(1) var<storage, read_write> who: array<u32>;
@group(0) @binding(2) var<storage, read_write> seen: array<u32>;
@group(0) @binding(3) var<storage, read_write> fair: array<u32>;

fn work(i: u32, rounds: u32) {
  var x = f32(i);
  for (var k = 0u; k < rounds; k++) { x = fract(x * 1.37 + 0.1); }
  out[i] = x;
}

// The item thread t works on. Items 0, 8, 16 and so on are the busy ones.
fn item(t: u32) -> u32 {
  return t;
}

@compute @workgroup_size(64)
fn mixed(@builtin(global_invocation_id) id: vec3u) {
  work(id.x, select(32u, 1024u, id.x % 8 == 0));
}

@compute @workgroup_size(64)
fn sorted(@builtin(global_invocation_id) id: vec3u) {
  let i = item(id.x);
  who[id.x] = i;
  work(i, select(32u, 1024u, i % 8 == 0));
}

// One thread looks at what all the others took.
@compute @workgroup_size(1)
fn tally() {
  for (var t = 0u; t < 65536; t++) { seen[min(who[t], 65535u)] += 1u; }
  var once = 0u;
  for (var i = 0u; i < 65536; i++) { if (seen[i] == 1u) { once += 1u; } }
  fair[0] = once;
}
```
```expect
who: 0 8 16 24 32 40 48 56 64 72 80 88 96 104 112 120 128 136 144 152 160 168 176 184 192 200 208 216 224 232 240 248 256 264 272 280 288 296 304 312 320 328 336 344 352 360 368 376 384 392 400 408 416 424 432 440 448 456 464 472 480 488 496 504 … 65536 in all
fair: 65536
```
```done
The same work and the same results, in about the time of `alike`. Renderers and simulations sort their work into like kinds before they hand it out, for this reason.
```
```wgsl answer
//! out = 65536 * 0
//! who = 65536 * 0
//! seen = 65536 * 0
//! fair = 1 * 0
//! time
//! run mixed 1024 times 10
//! run sorted 1024 times 10
//! run tally 1
//! show who
//! show fair
@group(0) @binding(0) var<storage, read_write> out: array<f32>;
@group(0) @binding(1) var<storage, read_write> who: array<u32>;
@group(0) @binding(2) var<storage, read_write> seen: array<u32>;
@group(0) @binding(3) var<storage, read_write> fair: array<u32>;
fn work(i: u32, rounds: u32) {
  var x = f32(i);
  for (var k = 0u; k < rounds; k++) { x = fract(x * 1.37 + 0.1); }
  out[i] = x;
}
fn item(t: u32) -> u32 {
  if (t < 8192u) { return t * 8u; }
  let k = t - 8192u;
  return k / 7u * 8u + k % 7u + 1u;
}
@compute @workgroup_size(64)
fn mixed(@builtin(global_invocation_id) id: vec3u) {
  work(id.x, select(32u, 1024u, id.x % 8 == 0));
}
@compute @workgroup_size(64)
fn sorted(@builtin(global_invocation_id) id: vec3u) {
  let i = item(id.x);
  who[id.x] = i;
  work(i, select(32u, 1024u, i % 8 == 0));
}
@compute @workgroup_size(1)
fn tally() {
  for (var t = 0u; t < 65536; t++) { seen[min(who[t], 65535u)] += 1u; }
  var once = 0u;
  for (var i = 0u; i < 65536; i++) { if (seen[i] == 1u) { once += 1u; } }
  fair[0] = once;
}
```

# The other way round
In the algorithms course, going along a row was quick and down a column slow. Here a million numbers lie row after row, and 1024 threads each add up a thousand of them.

- `rows`: thread x adds up row x. At each step, neighbours read numbers that lie 1024 places apart.
- `columns`: thread x adds up column x. At each step, neighbours read **neighbours**.

A card looks at what the threads beside each other want at the same moment, and fetches it in one piece. So on many cards the columns win.

![Four neighbouring threads at one step: down a column their reads are four pieces apart, along a row they are one piece](figures/p7-reads.svg)

**In practice.** This decides how data is laid out. For a million points, programs for cards often keep every x together, then every y, then every z, so that threads side by side read neighbours. Look up structure of arrays.

> **Try it.** Run it. Which way is quicker on your card, and by how much? Why would a processor say the opposite?

```wgsl start order.wgsl
//! a = 1048576 * 1
//! out = 1024 * 0
//! time
//! run rows 16 times 20
//! run columns 16 times 20

@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> out: array<f32>;

@compute @workgroup_size(64)
fn rows(@builtin(global_invocation_id) id: vec3u) {
  var sum = 0.0;
  for (var k = 0u; k < 1024; k++) { sum += a[id.x * 1024 + k]; }
  out[id.x] = sum;
}

@compute @workgroup_size(64)
fn columns(@builtin(global_invocation_id) id: vec3u) {
  var sum = 0.0;
  for (var k = 0u; k < 1024; k++) { sum += a[k * 1024 + id.x]; }
  out[id.x] = sum;
}
```

## Turning a table over
Some work goes both ways. To **turn a table over**, row 5 of `a` becomes column 5 of `b`. `plain` reads along rows, which is quick, and writes down columns, which is slow.

The way out is the group's table. A group of 8 × 8 reads a square of `a` the quick way, row by row, into `tile`. After the barrier it writes the square to its turned place in `b`, also row by row. Only inside `tile`, which is fast, does anything go down a column.

Where each thread writes is given: `x2` and `y2`. `clear` wipes `b` after `plain`, and `look` counts the places of `b` that are wrong.

```diagram
across
title: Turning a table over, plainly and through the group's table: only the tile is ever gone down a column
a[a, in memory]:::0 -- plain: read along a row --> p(one thread):::3
p -- write down a column: slow --> b[b, in memory]:::2
a -- tiled: read a square row by row --> tile(tile, in the group: quick either way):::1
tile -- after the barrier, write the turned square row by row --> b
```

> **Then.** Say which number of `tile`, and not of `a`, belongs at `(x2, y2)`. Turn a square of 2 × 2 on paper first.

```wgsl start turned.wgsl
//! a = 0..65535
//! b = 65536 * 0
//! wrong = 1 * 0
//! time
//! run plain 32 32 times 20
//! run clear 32 32
//! run tiled 32 32 times 20
//! run look 32 32
//! show b
//! show wrong

@group(0) @binding(0) var<storage, read> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> b: array<u32>;
@group(0) @binding(2) var<storage, read_write> wrong: array<atomic<u32>, 1>;
var<workgroup> tile: array<array<u32, 8>, 8>;

@compute @workgroup_size(8, 8)
fn plain(@builtin(global_invocation_id) id: vec3u) {
  b[id.x * 256 + id.y] = a[id.y * 256 + id.x];
}

@compute @workgroup_size(8, 8)
fn tiled(@builtin(workgroup_id) group: vec3u, @builtin(local_invocation_id) at: vec3u) {
  tile[at.y][at.x] = a[(group.y * 8 + at.y) * 256 + group.x * 8 + at.x];
  workgroupBarrier();
  let x2 = group.y * 8 + at.x;          // the square lands turned over,
  let y2 = group.x * 8 + at.y;          // and neighbours write neighbours
  b[y2 * 256 + x2] = 0u;
}

@compute @workgroup_size(8, 8)
fn clear(@builtin(global_invocation_id) id: vec3u) {
  b[id.y * 256 + id.x] = 0u;
}

@compute @workgroup_size(8, 8)
fn look(@builtin(global_invocation_id) id: vec3u) {
  if (b[id.y * 256 + id.x] != a[id.x * 256 + id.y]) { atomicAdd(&wrong[0], 1u); }
}
```
```expect
b: 0 256 512 768 1024 1280 1536 1792 2048 2304 2560 2816 3072 3328 3584 3840 4096 4352 4608 4864 5120 5376 5632 5888 6144 6400 6656 6912 7168 7424 7680 7936 8192 8448 8704 8960 9216 9472 9728 9984 10240 10496 10752 11008 11264 11520 11776 12032 12288 12544 12800 13056 13312 13568 13824 14080 14336 14592 14848 15104 15360 15616 15872 16128 … 65536 in all
wrong: 0
```
```done
Read the quick way, turn it where turning is cheap, write the quick way. Most fast programs for cards come down to choosing what goes through the group's table.
```
```wgsl answer
//! a = 0..65535
//! b = 65536 * 0
//! wrong = 1 * 0
//! time
//! run plain 32 32 times 20
//! run clear 32 32
//! run tiled 32 32 times 20
//! run look 32 32
//! show b
//! show wrong
@group(0) @binding(0) var<storage, read> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> b: array<u32>;
@group(0) @binding(2) var<storage, read_write> wrong: array<atomic<u32>, 1>;
var<workgroup> tile: array<array<u32, 8>, 8>;
@compute @workgroup_size(8, 8)
fn plain(@builtin(global_invocation_id) id: vec3u) {
  b[id.x * 256 + id.y] = a[id.y * 256 + id.x];
}
@compute @workgroup_size(8, 8)
fn tiled(@builtin(workgroup_id) group: vec3u, @builtin(local_invocation_id) at: vec3u) {
  tile[at.y][at.x] = a[(group.y * 8 + at.y) * 256 + group.x * 8 + at.x];
  workgroupBarrier();
  let x2 = group.y * 8 + at.x;
  let y2 = group.x * 8 + at.y;
  b[y2 * 256 + x2] = tile[at.x][at.y];
}
@compute @workgroup_size(8, 8)
fn clear(@builtin(global_invocation_id) id: vec3u) {
  b[id.y * 256 + id.x] = 0u;
}
@compute @workgroup_size(8, 8)
fn look(@builtin(global_invocation_id) id: vec3u) {
  if (b[id.y * 256 + id.x] != a[id.x * 256 + id.y]) { atomicAdd(&wrong[0], 1u); }
}
```

# All at one counter
A quarter of a million threads each add 1. Three ways:

- `one`: all at the same counter. They have to queue.
- `many`: spread over 64 counters. Shorter queues.
- `first`: each group adds up on its own table, and only then goes to the counter, **once**.

All come to the same sum. How long they take is another matter.

This is why a histogram is counted on the group's table first, and why good programs avoid asking everyone to agree.

```sim
// Many threads adding 1 to few counters: a counter takes one add at a time, so the others queue. Watch the queues drain, and how
// the steps it takes fall as the same adds are spread over more counters.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'threads', kind: 'number', default: 256, range: [64, 512, 64], says: 'How many threads each add 1' },
          { name: 'counters', kind: 'number', default: 1, range: [1, 32, 1], says: 'How many counters the adds are spread over' },
        ],
        measures: [{ name: 'waiting' }, { name: 'steps' }],
      },
      init(params) {
        const queues = Array.from({ length: params.counters }, (_, at) => Math.floor(params.threads / params.counters) + (at < params.threads % params.counters ? 1 : 0));
        return { queues, counted: 0, steps: 0, threads: params.threads };
      },
      step(state) {
        if (state.queues.every((one) => one === 0)) return state;
        // In each step every counter takes the next add of its own queue: one each, never two.
        const served = state.queues.filter((one) => one > 0).length;
        return { ...state, queues: state.queues.map((one) => Math.max(0, one - 1)), counted: state.counted + served, steps: state.steps + 1 };
      },
      measures: (state) => ({ waiting: state.queues.reduce((sum, one) => sum + one, 0), steps: state.steps }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const n = state.queues.length;
        const wide = (view.width - 24) / n;
        const most = Math.ceil(state.threads / n);
        const floor = view.height - 40 - foot;
        const scale = (floor - 20) / Math.max(most, 1);
        state.queues.forEach((one, at) => {
          c.fillStyle = view.look.faint;
          c.fillRect(12 + at * wide + 1, floor - most * scale, Math.max(1, wide - 2), most * scale);
          c.fillStyle = view.look.accent;
          c.fillRect(12 + at * wide + 1, floor - one * scale, Math.max(1, wide - 2), one * scale);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = `${state.counted} of ${state.threads} adds done in ${state.steps} steps;\neach bar is a queue.`;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 14 - foot + 17 * at));
      },
      says: (state) => `${state.counted} of ${state.threads} adds done in ${state.steps} steps.`,
    },
  },
  { title: 'Queues at the counters', steps: 520, rate: 30, charts: ['waiting'] },
);
```

**In practice.** Websites meet the same queue when very many people press one button. Some spread the count over several counters, and add them up when somebody asks. That is a sharded counter, and its price is a slower read.

> **Try it.** Which is quickest here? Then let each group hold 256 threads in `first`, and run a quarter as many groups.

```wgsl start counter.wgsl
//! counters = 64 * 0
//! time
//! run one 4096 times 5
//! run many 4096 times 5
//! run first 4096 times 5

@group(0) @binding(0) var<storage, read_write> counters: array<atomic<u32>, 64>;
var<workgroup> table: atomic<u32>;

@compute @workgroup_size(64)
fn one() {
  atomicAdd(&counters[0], 1);
}

@compute @workgroup_size(64)
fn many(@builtin(global_invocation_id) id: vec3u) {
  atomicAdd(&counters[id.x % 64], 1);
}

@compute @workgroup_size(64)
fn first(@builtin(local_invocation_index) place: u32) {
  atomicAdd(&table, 1);
  workgroupBarrier();
  if (place == 0) { atomicAdd(&counters[0], atomicLoad(&table)); }
}
```

## A sum of nothing
Here is `first` as somebody changed it: groups of 256 threads, and a quarter as many groups. It runs five times, so the counter should come to five quarters of a million.

It comes to 0, every time, on every card. Nothing crashed and nothing was refused: every thread did what it was told.

Read it as one thread would, thread 0, then thread 255. Which of them goes to the counter?

```diagram
title: Each of a group's 256 threads asks the same question of its own place, and the answer decides who goes to the counter
t0[Thread 0: place 0]:::0 --> ask{place == 256?}:::3
t1[Thread 1: place 1]:::0 --> ask
tn[Thread 255: place 255]:::0 --> ask
ask -- no, for every one of them --> none(Nobody adds the table to the counter):::2
```

> **Then.** Find why nobody goes to the counter, and mend it so that exactly one thread of each group does.

```wgsl start bigger.wgsl
//! counter = 1 * 0
//! run first 1024 times 5
//! show counter

@group(0) @binding(0) var<storage, read_write> counter: array<atomic<u32>, 1>;
var<workgroup> table: atomic<u32>;

@compute @workgroup_size(256)
fn first(@builtin(local_invocation_index) place: u32) {
  atomicAdd(&table, 1);
  workgroupBarrier();
  if (place == 256) { atomicAdd(&counter[0], atomicLoad(&table)); }
}
```
```expect
counter: 1310720
```
```done
A group of 256 has places 0 to 255. Asking for the one past the end is the commonest slip there is, and here it hid behind a result that looked like no result.
```
```wgsl answer
//! counter = 1 * 0
//! run first 1024 times 5
//! show counter
@group(0) @binding(0) var<storage, read_write> counter: array<atomic<u32>, 1>;
var<workgroup> table: atomic<u32>;
@compute @workgroup_size(256)
fn first(@builtin(local_invocation_index) place: u32) {
  atomicAdd(&table, 1);
  workgroupBarrier();
  if (place == 0) { atomicAdd(&counter[0], atomicLoad(&table)); }
}
```

## A histogram, counted at home
Now with eight boxes in place of one counter. 4096 numbers between 0 and 1 are each squared, and fall in one of eight boxes by how large the square is.

Each group counts its 64 numbers on its own `table` of eight. Then, after the barrier, the first eight threads of the group each take one box of the table: they write it into the group's row of `mine`, and add it to `boxes` once.

The grid shows `mine`: a row for each group. The rows differ, and yet each comes near the same shape.

```diagram
across
title: A histogram counted at home: 64 adds to the group's own table, and only 8 to the boxes every group shares
n[64 numbers of a group]:::0 -- each adds 1 to its box --> t(table: 8 boxes, in the group):::1
t -- barrier --> e[Threads 0 to 7, a box each]:::3
e -- write --> m[The group's row of mine]:::2
e -- add once --> b[boxes, shared by all 64 groups]:::2
```

> **Then.** Count on the table, wait, and let the first eight threads carry it out.

```wgsl start boxes.wgsl
//! a = 4096 random
//! mine = 512 * 0
//! boxes = 8 * 0
//! run main 64
//! grid mine 8
//! bars boxes
//! show mine
//! show boxes

@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> mine: array<u32>;
@group(0) @binding(2) var<storage, read_write> boxes: array<atomic<u32>, 8>;
var<workgroup> table: array<atomic<u32>, 8>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u,
        @builtin(workgroup_id) group: vec3u,
        @builtin(local_invocation_index) place: u32) {
  let box = u32(a[id.x] * a[id.x] * 8.0);
  atomicAdd(&boxes[box], 1u);
}
```
```expect
mine: 28 13 5 6 2 5 2 3 21 8 2 6 8 5 11 3 29 5 9 6 3 3 4 5 21 7 7 4 11 4 5 5 26 3 9 7 6 5 4 4 23 10 12 5 4 6 4 0 24 7 7 6 7 7 5 1 27 6 6 6 6 8 2 3 … 512 in all
boxes: 1472 584 477 368 354 301 300 240
```
```done
Far more of the squares are small: half of all numbers below 1 have a square below a quarter. And the boxes everyone shares were visited eight times a group, not 64.
```
```wgsl answer
//! a = 4096 random
//! mine = 512 * 0
//! boxes = 8 * 0
//! run main 64
//! grid mine 8
//! bars boxes
//! show mine
//! show boxes
@group(0) @binding(0) var<storage, read> a: array<f32>;
@group(0) @binding(1) var<storage, read_write> mine: array<u32>;
@group(0) @binding(2) var<storage, read_write> boxes: array<atomic<u32>, 8>;
var<workgroup> table: array<atomic<u32>, 8>;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u, @builtin(workgroup_id) group: vec3u, @builtin(local_invocation_index) place: u32) {
  let box = u32(a[id.x] * a[id.x] * 8.0);
  atomicAdd(&table[box], 1u);
  workgroupBarrier();
  if (place < 8u) {
    let count = atomicLoad(&table[place]);
    mine[group.x * 8u + place] = count;
    atomicAdd(&boxes[place], count);
  }
}
```

# Fill the bus
A card hands out **whole groups**, and each takes a full row of its lanes. A group of one thread is a bus with one passenger: 31 seats of 32 stay empty.

Both of these do the same 65,536 threads of work. One sends them one by one, the other in groups of 64.

It is the most common mistake of beginners, and the easiest to mend.

![A row of 32 lanes runs one group at a time: a group of one thread leaves 31 lanes empty, a group of 64 fills two rows](figures/p7-bus.svg)

**In practice.** Vulkan and WebGPU call a set of threads that work together like this a subgroup. Its size can differ between cards. A group size that fills every lane on one card may leave lanes idle on another.

> **Try it.** Run it, then try groups of 8, 16 and 32 for `tiny`, with as many fewer groups. From where on does it not matter any more?

```wgsl start bus.wgsl
//! out = 65536 * 0
//! time
//! run tiny 256 256 times 5
//! run full 1024 times 5

@group(0) @binding(0) var<storage, read_write> out: array<f32>;

fn work(i: u32) {
  var x = f32(i);
  for (var k = 0u; k < 256; k++) { x = fract(x * 1.37 + 0.1); }
  out[i] = x;
}

@compute @workgroup_size(1)
fn tiny(@builtin(global_invocation_id) id: vec3u) {
  work(id.y * 256 + id.x);
}

@compute @workgroup_size(64)
fn full(@builtin(global_invocation_id) id: vec3u) {
  work(id.x);
}
```

## The last bus is not full
Real work seldom comes in a number the bus divides. Here there are **1000** items, and groups of 64.

15 groups carry 960, and 40 are left at the stop. 16 groups carry 1024: 24 threads too many, with no item of their own. A thread past the end that does its work anyway writes where nothing of yours is, and counts what is not there.

So the usual way is: round the number of groups up, and let every thread first ask whether it has an item at all. `arrayLength(&out)` says how many there are.

`done` counts the items that were worked on.

![1000 items in groups of 64: fifteen full groups carry 960, and the sixteenth carries 40, with 24 threads past the end](figures/p7-last.svg)

> **Then.** Make it work every one of the 1000 items once, and nothing more.

```wgsl start last.wgsl
//! out = 1000 * 0
//! done = 1 * 0
//! run full 15
//! show done

@group(0) @binding(0) var<storage, read_write> out: array<f32>;
@group(0) @binding(1) var<storage, read_write> done: array<atomic<u32>, 1>;

fn work(i: u32) {
  var x = f32(i);
  for (var k = 0u; k < 256; k++) { x = fract(x * 1.37 + 0.1); }
  out[i] = x;
  atomicAdd(&done[0], 1u);
}

@compute @workgroup_size(64)
fn full(@builtin(global_invocation_id) id: vec3u) {
  work(id.x);
}
```
```expect
done: 1000
```
```done
Up, then ask. You will find these two lines at the top of nearly every program for a card: one in the code, and one where it is started.
```
```wgsl answer
//! out = 1000 * 0
//! done = 1 * 0
//! run full 16
//! show done
@group(0) @binding(0) var<storage, read_write> out: array<f32>;
@group(0) @binding(1) var<storage, read_write> done: array<atomic<u32>, 1>;
fn work(i: u32) {
  var x = f32(i);
  for (var k = 0u; k < 256; k++) { x = fract(x * 1.37 + 0.1); }
  out[i] = x;
  atomicAdd(&done[0], 1u);
}
@compute @workgroup_size(64)
fn full(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= arrayLength(&out)) { return; }
  work(id.x);
}
```

# How strong is it?
On the box it says so many TFLOPS: million million sums a second. Is it true?

Here each thread does 4096 rounds. A round is a multiply and an add, on four numbers at once: 8 sums. With 262,144 threads that is **8.6 thousand million** sums.

Divide by the milliseconds you see, and you have thousand millions a millisecond, which is **TFLOPS**. If it says 0.50 ms, that is 17.

Nothing is read from memory here. With memory it would be far less, and that is how it nearly always is.

**In practice.** The TOP500 list ranks supercomputers by the number of sums a second they achieve on a test called LINPACK. A program that spends much of its time fetching numbers can achieve far fewer on the same machine.

> **Try it.** Work out the number for your card. Then turn `fma` into `sin(x)`, and see what a harder sum costs.

```wgsl start strong.wgsl
//! out = 262144 * 0
//! time
//! run main 4096 times 10

@group(0) @binding(0) var<storage, read_write> out: array<f32>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
  var x = vec4f(f32(id.x) * 1e-6, 0.1, 0.2, 0.3);
  for (var k = 0u; k < 4096; k++) { x = fma(x, vec4f(0.999), vec4f(0.001)); }
  out[id.x] = x.x + x.y + x.z + x.w;
}
```

## Sums are cheap, reading is dear
Now the other side. `copy` reads a million numbers, adds 1 to each, and writes them back: 8 bytes moved for every sum. Its time is nearly all memory.

Divide the bytes, 8 million, by its time, and you have the speed of your card's memory. It is much less than you might think beside the TFLOPS above.

`poly` reads and writes the same, but is to work out a whole polynomial for each number:

p(x) = 2x⁴ − 3x³ + x² − 4x + 5

Written the clever way, from the inside out, that is four `fma` and nothing else. Is that eight times the work, or eight times the time?

> **Then.** Write `poly`, run it, and set its time beside that of `copy`.

```wgsl start memory.wgsl
//! a = 0..1048575
//! out = 1048576 * 0
//! time
//! run copy 16384 times 10
//! run poly 16384 times 10
//! show out

@group(0) @binding(0) var<storage, read> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> out: array<f32>;

@compute @workgroup_size(64)
fn copy(@builtin(global_invocation_id) id: vec3u) {
  let x = f32(a[id.x] % 16);
  out[id.x] = x + 1.0;
}

@compute @workgroup_size(64)
fn poly(@builtin(global_invocation_id) id: vec3u) {
  let x = f32(a[id.x] % 16);
  out[id.x] = x + 1.0;
}
```
```expect
out: 5 1 9 83 325 885 1961 3799 6693 10985 17065 25371 36389 50653 68745 91295 5 1 9 83 325 885 1961 3799 6693 10985 17065 25371 36389 50653 68745 91295 5 1 9 83 325 885 1961 3799 6693 10985 17065 25371 36389 50653 68745 91295 5 1 9 83 325 885 1961 3799 6693 10985 17065 25371 36389 50653 68745 91295 … 1048576 in all
```
```done
On most cards the two take nearly the same time: the sums were free, since the card was waiting for memory anyway. How many sums a program does for each byte it reads decides which of the two limits it meets.
```
```wgsl answer
//! a = 0..1048575
//! out = 1048576 * 0
//! time
//! run copy 16384 times 10
//! run poly 16384 times 10
//! show out
@group(0) @binding(0) var<storage, read> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> out: array<f32>;
@compute @workgroup_size(64)
fn copy(@builtin(global_invocation_id) id: vec3u) {
  let x = f32(a[id.x] % 16);
  out[id.x] = x + 1.0;
}
@compute @workgroup_size(64)
fn poly(@builtin(global_invocation_id) id: vec3u) {
  let x = f32(a[id.x] % 16);
  out[id.x] = fma(fma(fma(fma(2.0, x, -3.0), x, 1.0), x, -4.0), x, 5.0);
}
```


## Two speeds, and the lesser wins
What a program reaches is set by the lesser of two speeds: how fast the card sums, and how fast memory feeds it. Count the sums a program does for each byte it moves. Few, as in `copy` and `poly`, and memory holds it back. Many, as in `strong.wgsl` above, which moves nothing, and the sums do.

Here is a made-up card, though a likely one: 20 TFLOPS of sums, and memory that moves half a million million bytes a second.

| Sums for each byte moved | At most, in TFLOPS | Held back by |
|---:|---:|---|
| 0.125 (`copy`) | 0.06 | memory |
| 1 (`poly`) | 0.5 | memory |
| 4 | 2 | memory |
| 16 | 8 | memory |
| 40 | 20 | both |
| 100 | 20 | sums |

This is why fast programs on a card keep what they read in the group's table and use it many times over.
