workspace: gpus | GPUs
project: gpu5 | 7 · What your card is really like

# Marching in step
Now you measure **your own card**. Run each of these a few times: the first is often slow, since the card has to wake up.

Both programs do the very same amount of work. One thread in eight has 32 times as much to do as the others.

- `alike`: the busy ones sit together, whole groups of them.
- `mixed`: they are spread, one among every eight.

On a card, threads march in step, some 16 to 64 together. Where one has much to do, all the others beside it wait. So `mixed` takes far longer.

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

# The other way round
In the algorithms course, going along a row was quick and down a column slow. Here a million numbers lie row after row, and 1024 threads each add up a thousand of them.

- `rows`: thread x adds up row x. At each step, neighbours read numbers that lie 1024 places apart.
- `columns`: thread x adds up column x. At each step, neighbours read **neighbours**.

A card looks at what the threads beside each other want at the same moment, and fetches it in one piece. So on many cards the columns win.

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

# All at one counter
A quarter of a million threads each add 1. Three ways:

- `one`: all at the same counter. They have to queue.
- `many`: spread over 64 counters. Shorter queues.
- `first`: each group adds up on its own table, and only then goes to the counter, **once**.

All come to the same sum. How long they take is another matter.

This is why a histogram is counted on the group's table first, and why good programs avoid asking everyone to agree.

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

# Fill the bus
A card hands out **whole groups**, and each takes a full row of its lanes. A group of one thread is a bus with one passenger: 31 seats of 32 stay empty.

Both of these do the same 65,536 threads of work. One sends them one by one, the other in groups of 64.

It is the most common mistake of beginners, and the easiest to mend.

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

# How strong is it?
On the box it says so many TFLOPS: million million sums a second. Is it true?

Here each thread does 4096 rounds. A round is a multiply and an add, on four numbers at once: 8 sums. With 262,144 threads that is **8.6 thousand million** sums.

Divide by the milliseconds you see, and you have thousand millions a millisecond, which is **TFLOPS**. If it says 0.50 ms, that is 17.

Nothing is read from memory here. With memory it would be far less, and that is how it nearly always is.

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
