workspace: gpus | GPUs
project: gpu7 | 9 · As far as it goes

# Spots and stripes
How does a leopard get its spots? Alan Turing asked that in 1952, and gave an answer in mathematics.

Two things are spread on a skin. `u` is food, and comes back by itself. `v` eats it and grows more of its own kind, but dies away. Both spread out, the food **twice as fast**. Nothing else is needed, and out of an even skin come spots.

`u·v²` is how much is eaten. Each place needs its neighbours, and two fields are changed over each round. 4096 places, 3000 rounds.

```sim
// Spots growing out of a few seeds: food (dark) comes back everywhere, v (bright) eats it and dies away, and both spread.
// Watch the seeds split into spots. Raise feed for a maze, and make the food no quicker than v to see the spots starve.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'feed', kind: 'number', default: 0.03, range: [0.01, 0.1, 0.001], says: 'How fast the food comes back: FEED' },
          { name: 'kill', kind: 'number', default: 0.062, range: [0.045, 0.07, 0.001], says: 'How fast v dies away: KILL' },
          { name: 'quicker', kind: 'number', default: 2, range: [0.5, 3, 0.25], says: 'How many times faster the food spreads than v' },
        ],
        measures: [{ name: 'alive' }, { name: 'rounds' }],
      },
      init(params, seed) {
        const n = 48;
        const u = new Array(n * n).fill(1);
        const v = new Array(n * n).fill(0);
        let random = seed;
        const plant = (bx, by) => {
          for (let y = 0; y < 6; y += 1) for (let x = 0; x < 6; x += 1) {
            v[(by * 6 + y) * n + bx * 6 + x] = 0.5;
            u[(by * 6 + y) * n + bx * 6 + x] = 0.5;
          }
        };
        plant(3, 3);
        plant(4, 3);
        for (let by = 0; by < 8; by += 1)
          for (let bx = 0; bx < 8; bx += 1) {
            const [one, next] = drawn(random);
            random = next;
            if (one > 0.9) plant(bx, by);
          }
        return { n, u, v, rounds: 0, feed: params.feed, kill: params.kill, quicker: params.quicker };
      },
      step(state) {
        const { n, feed, kill, quicker } = state;
        let u = state.u;
        let v = state.v;
        // 25 rounds a step, each the lesson's: neighbours a fifth each, corners a twentieth, two fields read and new ones written.
        for (let round = 0; round < 25; round += 1) {
          const nu = new Array(n * n);
          const nv = new Array(n * n);
          for (let y = 0; y < n; y += 1) {
            const up = ((y + n - 1) % n) * n;
            const row = y * n;
            const down = ((y + 1) % n) * n;
            for (let x = 0; x < n; x += 1) {
              const [l, r, i] = [row + ((x + n - 1) % n), row + ((x + 1) % n), row + x];
              const [ul, ur, dl, dr] = [up + ((x + n - 1) % n), up + ((x + 1) % n), down + ((x + n - 1) % n), down + ((x + 1) % n)];
              const nearU = 0.2 * (u[l] + u[r] + u[up + x] + u[down + x]) + 0.05 * (u[ul] + u[ur] + u[dl] + u[dr]) - u[i];
              const nearV = 0.2 * (v[l] + v[r] + v[up + x] + v[down + x]) + 0.05 * (v[ul] + v[ur] + v[dl] + v[dr]) - v[i];
              const eaten = u[i] * v[i] * v[i];
              nu[i] = u[i] + 0.5 * quicker * nearU + feed * (1 - u[i]) - eaten;
              nv[i] = v[i] + 0.5 * nearV + eaten - (kill + feed) * v[i];
            }
          }
          u = nu;
          v = nv;
        }
        return { ...state, u, v, rounds: state.rounds + 25 };
      },
      measures: (state) => ({ alive: Math.round((100 * state.v.filter((one) => one > 0.1).length) / state.v.length), rounds: state.rounds }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const side = Math.min(view.width, view.height - 28) / state.n;
        const left = (view.width - side * state.n) / 2;
        c.fillStyle = view.look.ground;
        c.fillRect(0, 0, view.width, view.height);
        c.fillStyle = view.look.accent;
        state.v.forEach((one, i) => {
          c.globalAlpha = Math.max(0, Math.min(1, one * 2.5));
          c.fillRect(left + (i % state.n) * side, Math.floor(i / state.n) * side, side + 0.5, side + 0.5);
        });
        c.globalAlpha = 1;
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        c.fillText(`${state.rounds} rounds: v lives on ${Math.round((100 * state.v.filter((one) => one > 0.1).length) / state.v.length)} in 100 places`, 12, view.height - 10);
      },
      says: (state) => `After ${state.rounds} rounds, v lives on ${Math.round((100 * state.v.filter((one) => one > 0.1).length) / state.v.length)} in 100 places.`,
    },
  },
  { title: 'Spots from food and its eater', steps: 120, rate: 10, charts: ['alive'] },
);
```

**In practice.** These equations come from a model of chemical reactions called the Gray–Scott model. Changing how fast one substance is supplied or the other removed can turn spots into stripes.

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

## One place, worked by hand
Before the grid, one place alone. Where every neighbour holds what it holds, `spread` is 0, and only the eating is left.

Here a place has food `u` of 0.5 and `v` of 0.5. Work out on paper what one round makes of them, from the line that makes `next`: how much is eaten, how much food comes back, how much `v` grows and how much of it dies away.

The program does not say what they become. It says only whether your guess is right.

```diagram
across
title: One place in one round, where its neighbours hold what it holds and nothing spreads
u[Food u]:::5 -- eaten: u times v squared --> v[v]:::1
back(Food comes back: FEED times 1 minus u):::3 --> u
v -- dies away: KILL plus FEED, times v --> gone(Gone):::0
```

> **Then.** Write the food and then `v` after one round into `GUESS`, to three places after the point.

```wgsl start place.wgsl
//! here = 0.5 0.5
//! wrong = 2 * 1
//! run main 1
//! show wrong

const FEED = 0.030;
const KILL = 0.062;
const GUESS = vec2f(0.0, 0.0);            // the food, then v, after one round
@group(0) @binding(0) var<storage, read> here: array<f32>;
@group(0) @binding(1) var<storage, read_write> wrong: array<u32>;

@compute @workgroup_size(1)
fn main() {
  let u = here[0];
  let v = here[1];
  let eaten = u * v * v;
  let next = vec2f(u + FEED * (1.0 - u) - eaten, v + eaten - (KILL + FEED) * v);
  wrong[0] = select(1u, 0u, abs(next.x - GUESS.x) < 0.0005);
  wrong[1] = select(1u, 0u, abs(next.y - GUESS.y) < 0.0005);
}
```
```expect
wrong: 0 0
```
```done
An eighth was eaten, and `v` grew by it while a little died. Now think of food 1 and no `v` at all: nothing is eaten and nothing grows. An even skin stays even, which is why the grid begins with a few seeds.
```
```wgsl answer
//! here = 0.5 0.5
//! wrong = 2 * 1
//! run main 1
//! show wrong
const FEED = 0.030;
const KILL = 0.062;
const GUESS = vec2f(0.39, 0.579);
@group(0) @binding(0) var<storage, read> here: array<f32>;
@group(0) @binding(1) var<storage, read_write> wrong: array<u32>;
@compute @workgroup_size(1)
fn main() {
  let u = here[0];
  let v = here[1];
  let eaten = u * v * v;
  let next = vec2f(u + FEED * (1.0 - u) - eaten, v + eaten - (KILL + FEED) * v);
  wrong[0] = select(1u, 0u, abs(next.x - GUESS.x) < 0.0005);
  wrong[1] = select(1u, 0u, abs(next.y - GUESS.y) < 0.0005);
}
```

## Why the food must be quicker
Here the two spread the other way round from what Turing asked. Play the grid, and watch what is left.

His idea needs the food to be the quicker. Where `v` grows, it eats the food near it. Quick food flows in from far around and feeds it, so the spot holds. But the places a little further off have given their food away, and there no `v` can grow. A spot keeps the ground around it clear.

`spots` says two things at the end: whether some place still has `v` above 0.1, and whether some place has not. A spot needs both.

```diagram
title: Why a spot holds, and keeps the ground around it clear, when the food is the quicker
spot[v grows in a spot]:::1 --> eats[It eats the food near it]:::2
eats -- quick food flows in from far around --> spot
eats -- the food is drawn from a little further off --> ring(There no v can grow):::0
```

> **Then.** Find the line that spreads them, and mend it so that the spots live.

```wgsl start quicker.wgsl
//! a = 8192 * 1
//! b = 8192 * 0
//! start = 4096 random
//! v = 4096 * 0
//! spots = 2 * 0
//! run begin 8 8
//! run main 8 8 times 1500
//! run look 8 8
//! grid v 64 every 150
//! show spots

const FEED = 0.030;
const KILL = 0.062;
@group(0) @binding(0) var<storage, read_write> a: array<vec2f>;
@group(0) @binding(1) var<storage, read_write> b: array<vec2f>;
@group(0) @binding(2) var<storage, read> start: array<f32>;
@group(0) @binding(3) var<storage, read_write> v: array<f32>;
@group(0) @binding(4) var<storage, read_write> spots: array<atomic<u32>, 2>;
@group(0) @binding(5) var<uniform> round: u32;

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
  let next = here + vec2f(0.5, 1.0) * spread
           + vec2f(FEED * (1.0 - here.x) - eaten, eaten - (KILL + FEED) * here.y);
  let i = id.y * 64 + id.x;
  if (round % 2 == 0) { b[i] = next; } else { a[i] = next; }
  v[i] = next.y;
}

@compute @workgroup_size(8, 8)
fn look(@builtin(global_invocation_id) id: vec3u) {
  let lives = v[id.y * 64 + id.x] > 0.1;
  atomicStore(&spots[select(1u, 0u, lives)], 1u);
}
```
```expect
spots: 1 1
```
```done
Grow near, starve far. With the two alike, or the wrong way round, every spot fades. Only the quicker food lets them stand.
```
```wgsl answer
//! a = 8192 * 1
//! b = 8192 * 0
//! start = 4096 random
//! v = 4096 * 0
//! spots = 2 * 0
//! run begin 8 8
//! run main 8 8 times 1500
//! run look 8 8
//! show spots
const FEED = 0.030;
const KILL = 0.062;
@group(0) @binding(0) var<storage, read_write> a: array<vec2f>;
@group(0) @binding(1) var<storage, read_write> b: array<vec2f>;
@group(0) @binding(2) var<storage, read> start: array<f32>;
@group(0) @binding(3) var<storage, read_write> v: array<f32>;
@group(0) @binding(4) var<storage, read_write> spots: array<atomic<u32>, 2>;
@group(0) @binding(5) var<uniform> round: u32;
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
@compute @workgroup_size(8, 8)
fn look(@builtin(global_invocation_id) id: vec3u) {
  let lives = v[id.y * 64 + id.x] > 0.1;
  atomicStore(&spots[select(1u, 0u, lives)], 1u);
}
```

# A layer of a network
From the neural networks course: a layer is a table times the inputs, plus a bias, and then a bend. Here it is on the card, for **a whole batch at once**: 4 examples of 3 inputs each, and 2 neurons.

So the result is a table too, 4 × 2, and it is the matrix product you know, with two small things added. That is the reason why a network runs on a graphics card at all.

- `x` holds an example in each row, `w` a neuron in each row.

![One thread for each example and neuron: it goes along one row of x and one row of w, and writes one cell of out](figures/p9-layer.svg)

**In practice.** A server can put several people's requests through a neural network together. It may wait a little for more requests to arrive before it starts. This is called dynamic batching.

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

## A second layer after it
A network has more than one layer. What the first one says, `hidden`, is what the next one reads. Here the next has one neuron, with weights `w2` and a bias `bias2`, and no bend: it says a plain number for each example.

There are two `run` lines, `main` and then `second`. The card finishes every thread of one run before the next run begins. So no barrier is needed between the layers: between two runs, the whole card waits.

```diagram
across
title: Two runs, one after the other: the card finishes every thread of the first before the second begins
x[x and w]:::5 --> main(main: a thread for each example and neuron):::1
main --> hidden[hidden, 4 by 2]:::2
hidden -- the whole card waits --> second(second: a thread for each example):::1
second --> y[y, 4 numbers]:::3
```

> **Then.** Write the body of `second`, with one thread for each example.

```wgsl start deep.wgsl
//! x = 1 2 3, 0 1 0, 2 0 1, 1 1 1
//! w = 1 0 -1, 2 1 0
//! bias = 1 -2
//! hidden = 8 * 0
//! w2 = 1 -1
//! bias2 = 0.5
//! y = 4 * 0
//! run main 1
//! run second 1
//! show y

@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read> w: array<f32>;
@group(0) @binding(2) var<storage, read> bias: array<f32>;
@group(0) @binding(3) var<storage, read_write> hidden: array<f32>;
@group(0) @binding(4) var<storage, read> w2: array<f32>;
@group(0) @binding(5) var<storage, read> bias2: array<f32>;
@group(0) @binding(6) var<storage, read_write> y: array<f32>;

@compute @workgroup_size(2, 4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let neuron = id.x;
  let example = id.y;
  var sum = bias[neuron];
  for (var k = 0u; k < 3; k++) { sum += x[example * 3 + k] * w[neuron * 3 + k]; }
  hidden[example * 2 + neuron] = max(0.0, sum);
}

@compute @workgroup_size(4)
fn second(@builtin(global_invocation_id) id: vec3u) {
  let example = id.x;
  y[example] = 0.0;
}
```
```expect
y: -1.5 1.5 0.5 0.5
```
```done
Layer after layer is run after run. A model a hundred layers deep is a hundred of these, one after the other, with the card waiting in between.
```
```wgsl answer
//! x = 1 2 3, 0 1 0, 2 0 1, 1 1 1
//! w = 1 0 -1, 2 1 0
//! bias = 1 -2
//! hidden = 8 * 0
//! w2 = 1 -1
//! bias2 = 0.5
//! y = 4 * 0
//! run main 1
//! run second 1
//! show y
@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read> w: array<f32>;
@group(0) @binding(2) var<storage, read> bias: array<f32>;
@group(0) @binding(3) var<storage, read_write> hidden: array<f32>;
@group(0) @binding(4) var<storage, read> w2: array<f32>;
@group(0) @binding(5) var<storage, read> bias2: array<f32>;
@group(0) @binding(6) var<storage, read_write> y: array<f32>;
@compute @workgroup_size(2, 4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let neuron = id.x;
  let example = id.y;
  var sum = bias[neuron];
  for (var k = 0u; k < 3; k++) { sum += x[example * 3 + k] * w[neuron * 3 + k]; }
  hidden[example * 2 + neuron] = max(0.0, sum);
}
@compute @workgroup_size(4)
fn second(@builtin(global_invocation_id) id: vec3u) {
  let example = id.x;
  var sum = bias2[0];
  for (var j = 0u; j < 2; j++) { sum += hidden[example * 2 + j] * w2[j]; }
  y[example] = sum;
}
```

## Which runs first
The same two layers, with their `run` lines turned round: `second` runs first, and `main` after it. Nothing else has changed.

What will `y` hold at the end? Think of what is in `hidden` as `second` begins, and of what `main` does after it.

This time the program does not show `y`. It says only whether your guess is right.

> **Then.** Decide the four numbers, write them in `GUESS`, and only then run it.

```wgsl start order.wgsl
//! x = 1 2 3, 0 1 0, 2 0 1, 1 1 1
//! w = 1 0 -1, 2 1 0
//! bias = 1 -2
//! hidden = 8 * 0
//! w2 = 1 -1
//! bias2 = 0.5
//! y = 4 * 0
//! right = 1 * 0
//! run second 1
//! run main 1
//! run judge 1
//! show right

@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read> w: array<f32>;
@group(0) @binding(2) var<storage, read> bias: array<f32>;
@group(0) @binding(3) var<storage, read_write> hidden: array<f32>;
@group(0) @binding(4) var<storage, read> w2: array<f32>;
@group(0) @binding(5) var<storage, read> bias2: array<f32>;
@group(0) @binding(6) var<storage, read_write> y: array<f32>;
@group(0) @binding(7) var<storage, read_write> right: array<u32>;

@compute @workgroup_size(2, 4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let neuron = id.x;
  let example = id.y;
  var sum = bias[neuron];
  for (var k = 0u; k < 3; k++) { sum += x[example * 3 + k] * w[neuron * 3 + k]; }
  hidden[example * 2 + neuron] = max(0.0, sum);
}

@compute @workgroup_size(4)
fn second(@builtin(global_invocation_id) id: vec3u) {
  let example = id.x;
  var sum = bias2[0];
  for (var j = 0u; j < 2; j++) { sum += hidden[example * 2 + j] * w2[j]; }
  y[example] = sum;
}

const GUESS = array<f32, 4>(0.0, 0.0, 0.0, 0.0);      // what y will hold, decided first

@compute @workgroup_size(1)
fn judge() {
  var same = 1u;
  for (var e = 0u; e < 4; e++) { if (abs(y[e] - GUESS[e]) > 0.001) { same = 0u; } }
  right[0] = same;
}
```
```expect
right: 1
```
```done
Each `y` is 0.5, the bias alone: `second` read a `hidden` that was still all 0, and what `main` worked out came too late. Runs go in the order they are written, and each sees what those before it left.
```
```wgsl answer
//! x = 1 2 3, 0 1 0, 2 0 1, 1 1 1
//! w = 1 0 -1, 2 1 0
//! bias = 1 -2
//! hidden = 8 * 0
//! w2 = 1 -1
//! bias2 = 0.5
//! y = 4 * 0
//! right = 1 * 0
//! run second 1
//! run main 1
//! run judge 1
//! show right
@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read> w: array<f32>;
@group(0) @binding(2) var<storage, read> bias: array<f32>;
@group(0) @binding(3) var<storage, read_write> hidden: array<f32>;
@group(0) @binding(4) var<storage, read> w2: array<f32>;
@group(0) @binding(5) var<storage, read> bias2: array<f32>;
@group(0) @binding(6) var<storage, read_write> y: array<f32>;
@group(0) @binding(7) var<storage, read_write> right: array<u32>;
@compute @workgroup_size(2, 4)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let neuron = id.x;
  let example = id.y;
  var sum = bias[neuron];
  for (var k = 0u; k < 3; k++) { sum += x[example * 3 + k] * w[neuron * 3 + k]; }
  hidden[example * 2 + neuron] = max(0.0, sum);
}
@compute @workgroup_size(4)
fn second(@builtin(global_invocation_id) id: vec3u) {
  let example = id.x;
  var sum = bias2[0];
  for (var j = 0u; j < 2; j++) { sum += hidden[example * 2 + j] * w2[j]; }
  y[example] = sum;
}
const GUESS = array<f32, 4>(0.5, 0.5, 0.5, 0.5);
@compute @workgroup_size(1)
fn judge() {
  var same = 1u;
  for (var e = 0u; e < 4; e++) { if (abs(y[e] - GUESS[e]) > 0.001) { same = 0u; } }
  right[0] = same;
}
```

# Attention, on the card
The heart of a language model, in one small program. Six words, each with a question and a sign of 2 numbers. Who listens to whom?

Each **row** needs a softmax: its sum over all columns. So let a group be a row. Its threads each work out one fit, put `exp` of it on the table, and wait. Then everyone adds up the table, and divides.

Nobody may look ahead: where the column is larger than the row, the share is 0.

- The grid is the triangle you may know from the language models course.

```sim
// One row of attention, as one group of six threads works it out: each thread its fit, then exp of it on the table, then a wait,
// then the sum and the shares. Watch the columns ahead stay at 0, and raise the scale to see one share take nearly everything.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'row', kind: 'number', default: 3, range: [0, 5, 1], says: 'Which word asks: the row the group works on' },
          { name: 'scale', kind: 'number', default: 1, range: [0.25, 4, 0.25], says: 'How strongly it asks: every fit is times this' },
        ],
        measures: [{ name: 'largest' }, { name: 'stage' }],
      },
      init(params) {
        const q = [[1, 0], [0, 1], [1, 1], [2, 0], [0, 2], [1, 1]];
        const k = [[1, 0], [0, 1], [1, 0], [0, 1], [1, 1], [0, 0]];
        const row = params.row;
        const fits = k.map((one) => params.scale * (q[row][0] * one[0] + q[row][1] * one[1]));
        return { row, fits, table: null, sum: null, shares: null, stage: 0 };
      },
      step(state) {
        if (state.stage === 0) return { ...state, stage: 1, table: state.fits.map((fit, column) => (column > state.row ? 0 : Math.exp(fit))) };
        if (state.stage === 1) return { ...state, stage: 2, sum: state.table.reduce((all, one) => all + one, 0) };
        if (state.stage === 2) return { ...state, stage: 3, shares: state.table.map((one) => one / state.sum) };
        return state;
      },
      measures: (state) => ({ largest: state.shares ? Math.round(100 * Math.max(...state.shares)) : 0, stage: state.stage }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const wide = (view.width - 40) / 6;
        const floor = view.height - 60 - foot;
        const tall = floor - 40;
        const top = state.table ? Math.max(...state.table) : 1;
        c.font = '13px sans-serif';
        for (let column = 0; column < 6; column += 1) {
          const x = 20 + column * wide;
          const ahead = column > state.row;
          c.fillStyle = ahead ? view.look.faint : view.look.dim;
          c.fillText(`fit ${state.fits[column].toFixed(1)}`, x + 6, 22);
          if (state.table) {
            const share = state.shares ? state.shares[column] : state.table[column] / top;
            c.fillStyle = state.shares ? view.look.accent : view.look.inks[1];
            const h = tall * share;
            c.fillRect(x + 6, floor - h, wide - 12, h);
            c.fillStyle = view.look.ink;
            c.fillText(state.shares ? `${Math.round(100 * state.shares[column])}` : ahead ? '0' : state.table[column].toFixed(1), x + 6, floor - h - 6);
          }
          c.fillStyle = ahead ? view.look.faint : view.look.ink;
          c.fillText(ahead ? 'ahead' : `word ${column}`, x + 6, floor + 18);
        }
        const said = ['Each thread has its fit: q of this row\nwith k of its column.', 'Each puts exp of its fit on the table;\nthose ahead put 0.', `All waited at the barrier;\neach added up the table: ${state.sum?.toFixed(2)}.`, 'Each divides its own by the sum:\nshares, in hundredths.'][state.stage];
        c.fillStyle = view.look.ink;
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 14 - foot + 17 * at));
      },
      says: (state) => (state.shares ? `Row ${state.row}: the shares are ${state.shares.map((one) => Math.round(100 * one)).join(', ')}.` : `Row ${state.row}, at stage ${state.stage} of 3.`),
    },
  },
  { title: 'One row of attention', steps: 3, rate: 1 },
);
```

**In practice.** Twice as long a text makes this table four times as large, which is one reason why long texts are costly. A method called FlashAttention works it out in blocks, and never writes the whole table to the card's main memory.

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

## Fits too large for a number
Here two words ask with great force: one with fits of 140, and one far below 0. A real question has many numbers, and its fits grow as large. `exp(140)` is more than an f32 can hold. It becomes infinity, and infinity divided by infinity is no number at all, `NaN`. Run it, and see which row breaks.

The neural networks course took the largest score away from all of them first, which changes no share. On the card, the largest of a row is a sum over the group too: put the fits on a table, wait, and let each thread look along it.

What an f32 makes of `exp`, with and without the largest fit taken away first:

| Fit | exp(fit) | exp(fit − 140) |
|---:|---:|---:|
| 0 | 1 | 0 |
| 10 | 22026 | 0 |
| 88 | 1.65e38 | 2.6e-23 |
| 89 | infinity | 7.1e-23 |
| 139 | infinity | 0.368 |
| 140 | infinity | 1 |

> **Then.** Mend it with the second table, `fits`, and a barrier, so that every row adds up to 100 again.

```wgsl start steady.wgsl
//! q = 1 0, -60 -60, 1 1, 0 140, 0 2, 1 1
//! k = 1 0, 0 1, 1 0, 0 1, 1 1, 0 0
//! shares = 36 * 0
//! run main 1 6
//! grid shares 6
//! show shares

@group(0) @binding(0) var<storage, read> q: array<vec2f>;
@group(0) @binding(1) var<storage, read> k: array<vec2f>;
@group(0) @binding(2) var<storage, read_write> shares: array<f32>;
var<workgroup> fits: array<f32, 6>;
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
  shares[row * 6 + column] = round(table[column] / sum * 100.0);      // in hundredths
}
```
```expect
shares: 100 0 0 0 0 0 50 50 0 0 0 0 33 33 33 0 0 0 0 50 0 50 0 0 4 31 4 31 31 0 14 14 14 14 38 5
```
```done
Every row is whole again, the strong ones and the weak. A shift by any one number would have saved one row and lost the other: only each row's own largest fits them all.
```
```wgsl answer
//! q = 1 0, -60 -60, 1 1, 0 140, 0 2, 1 1
//! k = 1 0, 0 1, 1 0, 0 1, 1 1, 0 0
//! shares = 36 * 0
//! run main 1 6
//! grid shares 6
//! show shares
@group(0) @binding(0) var<storage, read> q: array<vec2f>;
@group(0) @binding(1) var<storage, read> k: array<vec2f>;
@group(0) @binding(2) var<storage, read_write> shares: array<f32>;
var<workgroup> fits: array<f32, 6>;
var<workgroup> table: array<f32, 6>;
@compute @workgroup_size(6)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let row = id.y;
  let column = id.x;
  fits[column] = select(dot(q[row], k[column]), -1e30, column > row);
  workgroupBarrier();
  var top = fits[0];
  for (var i = 1u; i < 6; i++) { top = max(top, fits[i]); }
  table[column] = exp(fits[column] - top);
  workgroupBarrier();
  var sum = 0.0;
  for (var i = 0u; i < 6; i++) { sum += table[i]; }
  shares[row * 6 + column] = round(table[column] / sum * 100.0);
}
```

## What each word hears
Shares are only half of attention. Each word also hands over a **value**, here one number, and the one who asked gets the mix: every value times its share, added up.

That is a sum over the row once more, so it is the table's work again. Each thread puts its own part down, all wait, and one of them adds up the row.

- The questions are gentle again, and the largest is still taken away.
- `v` holds the six values. `mix` gets one number for each row.

```diagram
across
title: The mix of one row: each thread puts down its part, all wait, and one adds them up
share[Its share, from the softmax]:::5 --> part(Its share times its value):::1
value[Its word's value]:::5 --> part
part --> table[On the group's table]:::2
table --> wait{Barrier}:::3
wait --> add(Thread 0 adds up the row):::1
add --> mix[mix, for this row]:::4
```

> **Then.** Write the mix of each row into `mix`, in hundredths.

```wgsl start mix.wgsl
//! q = 1 0, 0 1, 1 1, 2 0, 0 2, 1 1
//! k = 1 0, 0 1, 1 0, 0 1, 1 1, 0 0
//! v = 60 10 20 30 40 50
//! mix = 6 * 0
//! run main 1 6
//! bars mix
//! show mix

@group(0) @binding(0) var<storage, read> q: array<vec2f>;
@group(0) @binding(1) var<storage, read> k: array<vec2f>;
@group(0) @binding(2) var<storage, read> v: array<f32>;
@group(0) @binding(3) var<storage, read_write> mix: array<f32>;
var<workgroup> fits: array<f32, 6>;
var<workgroup> table: array<f32, 6>;
var<workgroup> parts: array<f32, 6>;

fn hundredths(x: f32) -> f32 { return round(x * 100.0) / 100.0; }

@compute @workgroup_size(6)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let row = id.y;
  let column = id.x;
  fits[column] = select(dot(q[row], k[column]), -1e30, column > row);
  workgroupBarrier();
  var top = fits[0];
  for (var i = 1u; i < 6; i++) { top = max(top, fits[i]); }
  table[column] = exp(fits[column] - top);
  workgroupBarrier();
  var sum = 0.0;
  for (var i = 0u; i < 6; i++) { sum += table[i]; }
  let share = table[column] / sum;
}
```
```expect
mix: 60 23.45 30 37.62 27.77 34.87
```
```done
That is attention whole: fits, shares, and the mix of values. A real head does it with values of 64 numbers and rows of thousands, and the table is the same idea.
```
```wgsl answer
//! q = 1 0, 0 1, 1 1, 2 0, 0 2, 1 1
//! k = 1 0, 0 1, 1 0, 0 1, 1 1, 0 0
//! v = 60 10 20 30 40 50
//! mix = 6 * 0
//! run main 1 6
//! bars mix
//! show mix
@group(0) @binding(0) var<storage, read> q: array<vec2f>;
@group(0) @binding(1) var<storage, read> k: array<vec2f>;
@group(0) @binding(2) var<storage, read> v: array<f32>;
@group(0) @binding(3) var<storage, read_write> mix: array<f32>;
var<workgroup> fits: array<f32, 6>;
var<workgroup> table: array<f32, 6>;
var<workgroup> parts: array<f32, 6>;
fn hundredths(x: f32) -> f32 { return round(x * 100.0) / 100.0; }
@compute @workgroup_size(6)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let row = id.y;
  let column = id.x;
  fits[column] = select(dot(q[row], k[column]), -1e30, column > row);
  workgroupBarrier();
  var top = fits[0];
  for (var i = 1u; i < 6; i++) { top = max(top, fits[i]); }
  table[column] = exp(fits[column] - top);
  workgroupBarrier();
  var sum = 0.0;
  for (var i = 0u; i < 6; i++) { sum += table[i]; }
  let share = table[column] / sum;
  parts[column] = share * v[column];
  workgroupBarrier();
  if (column == 0) {
    var total = 0.0;
    for (var i = 0u; i < 6; i++) { total += parts[i]; }
    mix[row] = hundredths(total);
  }
}
```
```wgsl fails without-the-first
//! q = 1 0, 0 1, 1 1, 2 0, 0 2, 1 1
//! k = 1 0, 0 1, 1 0, 0 1, 1 1, 0 0
//! v = 60 10 20 30 40 50
//! mix = 6 * 0
//! run main 1 6
//! bars mix
//! show mix
@group(0) @binding(0) var<storage, read> q: array<vec2f>;
@group(0) @binding(1) var<storage, read> k: array<vec2f>;
@group(0) @binding(2) var<storage, read> v: array<f32>;
@group(0) @binding(3) var<storage, read_write> mix: array<f32>;
var<workgroup> fits: array<f32, 6>;
var<workgroup> table: array<f32, 6>;
var<workgroup> parts: array<f32, 6>;
fn hundredths(x: f32) -> f32 { return round(x * 100.0) / 100.0; }
@compute @workgroup_size(6)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let row = id.y;
  let column = id.x;
  fits[column] = select(dot(q[row], k[column]), -1e30, column > row);
  workgroupBarrier();
  var top = fits[0];
  for (var i = 1u; i < 6; i++) { top = max(top, fits[i]); }
  table[column] = exp(fits[column] - top);
  workgroupBarrier();
  var sum = 0.0;
  for (var i = 0u; i < 6; i++) { sum += table[i]; }
  let share = table[column] / sum;
  parts[column] = share * v[column];
  workgroupBarrier();
  if (column == 0) {
    var total = 0.0;
    for (var i = 1u; i < 6; i++) { total += parts[i]; }
    mix[row] = hundredths(total);
  }
}
```

# It learns, right here
Last of all, let your card learn by itself. 64 examples, one for each thread, of the line `y = 3x + 2`. The model `w` begins at 0 and 0.

Each round: every thread works out its error and its share of the slopes. The group adds them up as a cup tournament, with a barrier in each round. Then one thread takes the step. 400 times, and nothing leaves the card in between.

![The cup tournament on the group's table: each round the first half adds the one half a table on, and all wait](figures/p9-tournament.svg)

**In practice.** Training a large model can take weeks on many cards, and one may fail on the way. So the model is copied off the cards every so often, to go on from there. Such a copy is called a checkpoint.

> **Try it.** Write the two slopes: `2 · error · x` and `2 · error`.

```wgsl start learns.wgsl
//! x = 64 random
//! w = 2 * 0
//! found = 2 * 0
//! run main 1 times 400
//! bars w every 10
//! show found every 50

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
found: 2.93 2.03
found: 3 2
found: 3 2
found: 3 2
found: 3 2
found: 3 2
found: 3 2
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
//! show found every 50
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
```wgsl fails half-a-slope
//! x = 64 random
//! w = 2 * 0
//! found = 2 * 0
//! run main 1 times 400
//! bars w every 10
//! show found every 50
@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read_write> w: array<f32>;
@group(0) @binding(2) var<storage, read_write> found: array<f32>;
var<workgroup> table: array<vec2f, 64>;
@compute @workgroup_size(64)
fn main(@builtin(local_invocation_index) i: u32) {
  let y = 3.0 * x[i] + 2.0;
  let error = w[0] * x[i] + w[1] - y;
  table[i] = vec2f(error * x[i], 2.0 * error);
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

## More examples than threads
A real batch is larger than a group. Here are 256 examples, and still 64 threads. So each thread looks after four of them: it adds up their slopes first, and only then puts its sum on the table.

Thread `i` takes examples `i`, `i + 64`, `i + 128` and `i + 192`. At each step, neighbours read neighbours, as in part 7.

The truth has some noise in it now, as real data has. The best line is a little off 3 and 2, and it takes all 256 examples to find it.

![256 examples and 64 threads: thread i takes examples i, i + 64, i + 128 and i + 192](figures/p9-strided.svg)

> **Then.** Add up a thread's four examples, and take the mean over all 256 in the step.

```wgsl start more.wgsl
//! x = 256 random
//! w = 2 * 0
//! found = 2 * 0
//! run main 1 times 400
//! bars w every 10
//! show found

@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read_write> w: array<f32>;
@group(0) @binding(2) var<storage, read_write> found: array<f32>;
var<workgroup> table: array<vec2f, 64>;

// The truth, with another example's x as its noise. The model never sees it.
fn truth(e: u32) -> f32 { return 3.0 * x[e] + 2.0 + 0.5 * (x[(e + 128) % 256] - 0.5); }

// The two slopes of one example.
fn slopes(e: u32) -> vec2f {
  let error = w[0] * x[e] + w[1] - truth(e);
  return vec2f(2.0 * error * x[e], 2.0 * error);
}

@compute @workgroup_size(64)
fn main(@builtin(local_invocation_index) i: u32) {
  table[i] = slopes(i);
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
```expect
found: 3.07 1.96
```
```done
Four examples a thread, and the tournament as before. A thread that does more than one piece of the work is how a card takes on a batch of millions with a few thousand threads.
```
```wgsl answer
//! x = 256 random
//! w = 2 * 0
//! found = 2 * 0
//! run main 1 times 400
//! bars w every 10
//! show found
@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read_write> w: array<f32>;
@group(0) @binding(2) var<storage, read_write> found: array<f32>;
var<workgroup> table: array<vec2f, 64>;
fn truth(e: u32) -> f32 { return 3.0 * x[e] + 2.0 + 0.5 * (x[(e + 128) % 256] - 0.5); }
fn slopes(e: u32) -> vec2f {
  let error = w[0] * x[e] + w[1] - truth(e);
  return vec2f(2.0 * error * x[e], 2.0 * error);
}
@compute @workgroup_size(64)
fn main(@builtin(local_invocation_index) i: u32) {
  var mine = vec2f(0.0, 0.0);
  for (var j = 0u; j < 4; j++) { mine += slopes(i + 64 * j); }
  table[i] = mine;
  workgroupBarrier();
  for (var half = 32u; half > 0; half /= 2) {
    if (i < half) { table[i] += table[i + half]; }
    workgroupBarrier();
  }
  if (i == 0) {
    w[0] -= 0.5 * table[0].x / 256.0;
    w[1] -= 0.5 * table[0].y / 256.0;
    found[0] = round(w[0] * 100.0) / 100.0;
    found[1] = round(w[1] * 100.0) / 100.0;
  }
}
```

## Learn it in 70 rounds
400 rounds is many. Can it learn in 70? One number decides it: the rate, how far each step goes along the slopes. Here it is `RATE`.

Too small, and it crawls. Too large, and each step jumps past the bottom, lands higher up the other side, and jumps back further still: it grows without end. Try 0.5 and 1.0 first, and see what `found` says of each.

`taken` counts the rounds, so that 70 stays 70.

```sim
// Learning a line, one step along the slopes each round, as the card's loop does. Its points are not the lesson's: x runs to 2.
// Watch the loss: with a small rate it crawls down, with a good one it lands, and past a point each step overshoots and it grows.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'rate', kind: 'number', default: 0.2, range: [0.02, 0.6, 0.02], says: 'How far each step goes along the slopes' },
          { name: 'noise', kind: 'number', default: 0.2, range: [0, 1, 0.05], says: 'How far the points lie off the line y = 3x + 2' },
        ],
        measures: [{ name: 'loss' }, { name: 'w' }, { name: 'b' }],
      },
      init(params, seed) {
        let random = seed;
        const points = [];
        for (let k = 0; k < 32; k += 1) {
          const [a, next] = drawn(random);
          const [e, after] = drawn(next);
          random = after;
          const x = 2 * a;
          points.push([x, 3 * x + 2 + params.noise * (2 * e - 1)]);
        }
        const loss = points.reduce((all, [, y]) => all + y * y, 0) / points.length;
        return { points, w: 0, b: 0, rate: params.rate, rounds: 0, losses: [loss] };
      },
      step(state) {
        let [gw, gb] = [0, 0];
        for (const [x, y] of state.points) {
          const error = state.w * x + state.b - y;
          gw += 2 * error * x;
          gb += 2 * error;
        }
        const n = state.points.length;
        const w = state.w - (state.rate * gw) / n;
        const b = state.b - (state.rate * gb) / n;
        const loss = state.points.reduce((all, [x, y]) => all + (w * x + b - y) ** 2, 0) / n;
        return { ...state, w, b, rounds: state.rounds + 1, losses: [...state.losses, Math.min(loss, 1e30)].slice(-80) };
      },
      measures: (state) => ({ loss: state.losses.at(-1), w: state.w, b: state.b }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the round and the loss have a line each, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const half = view.width / 2;
        const floor = view.height - 54 - foot;
        // Left: the points and the line as it stands. x from 0 to 2, y from 0 to 10.
        const px = (x) => 16 + (x / 2) * (half - 32);
        const py = (y) => floor - (Math.max(-2, Math.min(12, y)) / 10) * (floor - 20);
        c.fillStyle = view.look.dim;
        for (const [x, y] of state.points) c.fillRect(px(x) - 2, py(y) - 2, 4, 4);
        c.strokeStyle = view.look.accent;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(px(0), py(state.b));
        c.lineTo(px(2), py(state.w * 2 + state.b));
        c.stroke();
        // Right: the loss each round, on a scale of powers of ten.
        const lx = (at) => half + 16 + (at / 79) * (half - 32);
        const ly = (loss) => floor - ((Math.log10(Math.max(loss, 1e-4)) + 4) / 10) * (floor - 20);
        c.strokeStyle = view.look.line;
        c.lineWidth = 1;
        c.strokeRect(half + 16, 20, half - 32, floor - 20);
        c.strokeStyle = view.look.inks[1];
        c.lineWidth = 2;
        c.beginPath();
        state.losses.forEach((loss, at) => (at ? c.lineTo(lx(at), ly(loss)) : c.moveTo(lx(at), ly(loss))));
        c.stroke();
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const loss = state.losses.at(-1);
        // A rate too large throws w and b far out: they are written short then, as the loss is.
        const short = (value) => (Math.abs(value) < 1e4 ? value.toFixed(2) : value.toExponential(1));
        c.fillText(`round ${state.rounds}: w ${short(state.w)}, b ${short(state.b)}`, 16, view.height - 30 - foot);
        c.textAlign = 'right';
        c.fillText(`loss ${loss < 1e6 ? loss.toFixed(3) : loss.toExponential(1)}`, view.width - 16, view.height - 30);
        c.fillText('(each line up is ten times more)', view.width - 16, view.height - 12);
        c.textAlign = 'left';
      },
      says: (state) => `After ${state.rounds} rounds the line is y = ${state.w.toFixed(2)}x + ${state.b.toFixed(2)}, and the loss ${state.losses.at(-1).toPrecision(3)}.`,
    },
  },
  { title: 'A rate, and what it does', steps: 80, rate: 8, charts: ['loss'] },
);
```

> **Then.** Find a rate with which it learns 3 and 2 in 70 rounds.

```wgsl start quick.wgsl
//! x = 64 random
//! w = 2 * 0
//! found = 2 * 0
//! taken = 1 * 0
//! run main 1 times 70
//! bars w every 5
//! show found
//! show taken

const RATE = 0.5;
@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read_write> w: array<f32>;
@group(0) @binding(2) var<storage, read_write> found: array<f32>;
@group(0) @binding(3) var<storage, read_write> taken: array<u32>;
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
    w[0] -= RATE * table[0].x / 64.0;
    w[1] -= RATE * table[0].y / 64.0;
    found[0] = round(w[0] * 100.0) / 100.0;
    found[1] = round(w[1] * 100.0) / 100.0;
    taken[0] += 1;
  }
}
```
```expect
found: 3 2
taken: 70
```
```done
The best rate sits just below the one where it starts to grow. A card can try many rates side by side, one group each, and that is how such numbers are often chosen.
```
```wgsl answer
//! x = 64 random
//! w = 2 * 0
//! found = 2 * 0
//! taken = 1 * 0
//! run main 1 times 70
//! bars w every 5
//! show found
//! show taken
const RATE = 0.7;
@group(0) @binding(0) var<storage, read> x: array<f32>;
@group(0) @binding(1) var<storage, read_write> w: array<f32>;
@group(0) @binding(2) var<storage, read_write> found: array<f32>;
@group(0) @binding(3) var<storage, read_write> taken: array<u32>;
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
    w[0] -= RATE * table[0].x / 64.0;
    w[1] -= RATE * table[0].y / 64.0;
    found[0] = round(w[0] * 100.0) / 100.0;
    found[1] = round(w[1] * 100.0) / 100.0;
    taken[0] += 1;
  }
}
```

## What you have built
You began with one dot that asked what colour it was. Since then your card has drawn suns and seas, summed, sorted and blurred, raced itself on its own memory, grown spots, run a layer of a network, weighed words against each other, and learned a line by itself.

Every one of those was the same few ideas: a thread that knows its place, a group that shares a table and waits at a barrier, rounds that halve the work, and an atomic where many write to one place.

**Where to go from here:** the next part, *Parallel patterns*, takes the tricks behind the fast programs one by one. In *CUDA* you write the same for the cards that train the large models. In *LLVM* you see how such a program becomes instructions.
