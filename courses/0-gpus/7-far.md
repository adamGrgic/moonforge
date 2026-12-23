workspace: gpus | GPUs
project: gpu7 | 8 · As far as it goes

# Spots and stripes
How does a leopard get its spots? Alan Turing asked that in 1952, and gave an answer in mathematics.

Two things are spread on a skin. `u` is food, and comes back by itself. `v` eats it and grows more of its own kind, but dies away. Both spread out, the food **twice as fast**. Nothing else is needed, and out of an even skin come spots.

`u·v²` is how much is eaten. Each place needs its neighbours, and two fields are changed over each round. 4096 places, 3000 rounds.

> **Try it.** Play the grid and watch them grow. Then set `FEED` to 0.055: the spots turn into a maze. What does 0.085 do?

```wgsl start spots.wgsl
//! a = 8192 * 1
//! b = 8192 * 0
//! start = 4096 random
//! v = 4096 * 0
//! run begin 8 8
//! run main 8 8 times 3000
//! grid v 64 every 200

const FEED = 0.030;
const KILL = 0.062;
@group(0) @binding(0) var<storage, read_write> a: array<vec2f>;
@group(0) @binding(1) var<storage, read_write> b: array<vec2f>;
@group(0) @binding(2) var<storage, read> start: array<f32>;
@group(0) @binding(3) var<storage, read_write> v: array<f32>;
@group(0) @binding(4) var<uniform> round: u32;

@compute @workgroup_size(8, 8)
fn begin(@builtin(global_invocation_id) id: vec3u) {
  let i = id.y * 64 + id.x;
  let here = vec2f(1.0, select(0.0, 1.0, start[(id.y / 4) * 64 + id.x / 4] > 0.95));
  a[i] = here;
  b[i] = here;
}

fn had(x: u32, y: u32) -> vec2f {
  let i = (y % 64) * 64 + x % 64;
  if (round % 2 == 0) { return a[i]; }
  return b[i];
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let x = id.x + 64;
  let y = id.y + 64;
  let here = had(x, y);
  let beside = had(x - 1, y) + had(x + 1, y) + had(x, y - 1) + had(x, y + 1);
  let corners = had(x - 1, y - 1) + had(x + 1, y - 1) + had(x - 1, y + 1) + had(x + 1, y + 1);
  let spread = beside * 0.2 + corners * 0.05 - here;
  let eaten = here.x * here.y * here.y;
  let next = here + vec2f(1.0, 0.5) * spread
           + vec2f(FEED * (1.0 - here.x) - eaten, eaten - (KILL + FEED) * here.y);
  let i = id.y * 64 + id.x;
  if (round % 2 == 0) { b[i] = next; } else { a[i] = next; }
  v[i] = next.y;
}
```

# A layer of a network
From the neural networks course: a layer is a table times the inputs, plus a bias, and then a bend. Here it is on the card, for **a whole batch at once**: 4 examples of 3 inputs each, and 2 neurons.

So the result is a table too, 4 × 2, and it is the matrix product you know, with two small things added. That is the reason why a network runs on a graphics card at all.

- `x` holds an example in each row, `w` a neuron in each row.

> **Try it.** Write the loop, the bias and the bend: ReLU is `max(0.0, sum)`.

```wgsl start layer.wgsl
//! x = 1 2 3, 0 1 0, 2 0 1, 1 1 1
//! w = 1 0 -1, 2 1 0
//! bias = 1 -2
//! out = 8 * 0
//! run main 1
//! grid out 2
//! show out

@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read> w: array<f32>;
@group(0) @binding(2) var<storage, read> bias: array<f32>;
@group(0) @binding(3) var<storage, read_write> out: array<f32>;

@compute @workgroup_size(2, 4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let neuron = id.x;
  let example = id.y;
  var sum = 0.0;
  out[example * 2 + neuron] = sum;
}
```
```expect
out: 0 2 1 0 2 2 1 1
```
```done
A bigger model changes the numbers 3, 2 and 4. The program stays just as short.
```
```wgsl answer
//! x = 1 2 3, 0 1 0, 2 0 1, 1 1 1
//! w = 1 0 -1, 2 1 0
//! bias = 1 -2
//! out = 8 * 0
//! run main 1
//! grid out 2
//! show out
@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read> w: array<f32>;
@group(0) @binding(2) var<storage, read> bias: array<f32>;
@group(0) @binding(3) var<storage, read_write> out: array<f32>;
@compute @workgroup_size(2, 4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let neuron = id.x;
  let example = id.y;
  var sum = bias[neuron];
  for (var k = 0u; k < 3; k++) { sum += x[example * 3 + k] * w[neuron * 3 + k]; }
  out[example * 2 + neuron] = max(0.0, sum);
}
```

# Attention, on the card
The heart of a language model, in one small program. Six words, each with a question and a sign of 2 numbers. Who listens to whom?

Each **row** needs a softmax: its sum over all columns. So let a group be a row. Its threads each work out one fit, put `exp` of it on the table, and wait. Then everyone adds up the table, and divides.

Nobody may look ahead: where the column is larger than the row, the share is 0.

- The grid is the triangle you may know from the language models course.

> **Try it.** Write the fit, the dot product of `q` and `k`. And leave out those ahead.

```wgsl start attention.wgsl
//! q = 1 0, 0 1, 1 1, 2 0, 0 2, 1 1
//! k = 1 0, 0 1, 1 0, 0 1, 1 1, 0 0
//! shares = 36 * 0
//! run main 1 6
//! grid shares 6
//! show shares

@group(0) @binding(0) var<storage, read> q: array<vec2f>;
@group(0) @binding(1) var<storage, read> k: array<vec2f>;
@group(0) @binding(2) var<storage, read_write> shares: array<f32>;
var<workgroup> table: array<f32, 6>;

@compute @workgroup_size(6)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let row = id.y;
  let column = id.x;
  let fit = 0.0;
  table[column] = exp(fit);
  workgroupBarrier();
  var sum = 0.0;
  for (var i = 0u; i < 6; i++) { sum += table[i]; }
  shares[row * 6 + column] = round(table[column] / sum * 100.0);      // in hundredths
}
```
```expect
shares: 100 0 0 0 0 0 27 73 0 0 0 0 33 33 33 0 0 0 44 6 44 6 0 0 4 31 4 31 31 0 14 14 14 14 38 5
```
```done
Put thousands of these side by side, a hundred deep, and it writes to you. You now know every part of it.
```
```wgsl answer
//! q = 1 0, 0 1, 1 1, 2 0, 0 2, 1 1
//! k = 1 0, 0 1, 1 0, 0 1, 1 1, 0 0
//! shares = 36 * 0
//! run main 1 6
//! grid shares 6
//! show shares
@group(0) @binding(0) var<storage, read> q: array<vec2f>;
@group(0) @binding(1) var<storage, read> k: array<vec2f>;
@group(0) @binding(2) var<storage, read_write> shares: array<f32>;
var<workgroup> table: array<f32, 6>;
@compute @workgroup_size(6)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let row = id.y;
  let column = id.x;
  let fit = dot(q[row], k[column]);
  table[column] = select(exp(fit), 0.0, column > row);
  workgroupBarrier();
  var sum = 0.0;
  for (var i = 0u; i < 6; i++) { sum += table[i]; }
  shares[row * 6 + column] = round(table[column] / sum * 100.0);
}
```

# It learns, right here
Last of all, let your card learn by itself. 64 examples, one for each thread, of the line `y = 3x + 2`. The model `w` begins at 0 and 0.

Each round: every thread works out its error and its share of the slopes. The group adds them up as a cup tournament, with a barrier in each round. Then one thread takes the step. 400 times, and nothing leaves the card in between.

**Where to go from here:** in *CUDA* you write the same for the cards that train the large models. In *LLVM* you see how such a program becomes instructions. In *Parallel algorithms* are the tricks behind the fast ones.

> **Try it.** Write the two slopes: `2 · error · x` and `2 · error`.

```wgsl start learns.wgsl
//! x = 64 random
//! w = 2 * 0
//! found = 2 * 0
//! run main 1 times 400
//! bars w every 10
//! show found

@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read_write> w: array<f32>;
@group(0) @binding(2) var<storage, read_write> found: array<f32>;
var<workgroup> table: array<vec2f, 64>;

@compute @workgroup_size(64)
fn main(@builtin(local_invocation_index) i: u32) {
  let y = 3.0 * x[i] + 2.0;                         // the truth, which the model never sees
  let error = w[0] * x[i] + w[1] - y;
  table[i] = vec2f(0.0, 0.0);
  workgroupBarrier();
  for (var half = 32u; half > 0; half /= 2) {
    if (i < half) { table[i] += table[i + half]; }
    workgroupBarrier();
  }
  if (i == 0) {
    w[0] -= 0.5 * table[0].x / 64.0;
    w[1] -= 0.5 * table[0].y / 64.0;
    // Rounded only for showing: it learns with the whole number.
    found[0] = round(w[0] * 100.0) / 100.0;
    found[1] = round(w[1] * 100.0) / 100.0;
  }
}
```
```expect
found: 3 2
```
```done
You began with one blue dot. Now your card finds a rule by itself, and you know what each of its threads does.
```
```wgsl answer
//! x = 64 random
//! w = 2 * 0
//! found = 2 * 0
//! run main 1 times 400
//! bars w every 10
//! show found
@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read_write> w: array<f32>;
@group(0) @binding(2) var<storage, read_write> found: array<f32>;
var<workgroup> table: array<vec2f, 64>;
@compute @workgroup_size(64)
fn main(@builtin(local_invocation_index) i: u32) {
  let y = 3.0 * x[i] + 2.0;
  let error = w[0] * x[i] + w[1] - y;
  table[i] = vec2f(2.0 * error * x[i], 2.0 * error);
  workgroupBarrier();
  for (var half = 32u; half > 0; half /= 2) {
    if (i < half) { table[i] += table[i + half]; }
    workgroupBarrier();
  }
  if (i == 0) {
    w[0] -= 0.5 * table[0].x / 64.0;
    w[1] -= 0.5 * table[0].y / 64.0;
    found[0] = round(w[0] * 100.0) / 100.0;
    found[1] = round(w[1] * 100.0) / 100.0;
  }
}
```
