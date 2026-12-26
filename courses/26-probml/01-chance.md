workspace: probml | Probability for ML
project: probml1 | 1 · Drawing by chance
joins: prob | Probability and statistics

# Draw from a hat
## End to end
A model that writes cannot know the next word. It gives every word a **chance**, or probability: a number from 0 to 1, how often it should come. The chances add up to 1.

This hat holds three words: `the` with chance 0.5, `cat` with 0.3 and `sat` with 0.2.

To draw one, lay the chances end to end on a line from 0 to 1. `the` covers 0 to 0.5, `cat` 0.5 to 0.8, `sat` the rest. Take a number `u`: the word it falls on is drawn. A larger chance is a longer piece, and is hit more often.

`random()` gives such a number, another each time. Drawing like this is called **sampling**.

The bars count a thousand draws: now all are `the`.

![The chances laid end to end from 0 to 1, and u = 0.62 falling on cat](figures/line.svg)

**In practice.** This way of drawing is called inverse transform sampling. A simulation of a shop's queue can use it to draw how long it is until the next customer comes. Run many times, it shows how often the queue grows too long.

> **Try it.** Write `pick(u)` so that the bars come out near 500, 300 and 200.

```javascript start hat.js
// Reading JavaScript:
//   const name = value    gives a value a name; let, where it will change
//   [a, b, c]             a list: list[0] is its first, list.length how many it has
//   function f(x) { }     work with a name; return hands back what it made
//   for (...) { }         does the lines in { } again and again
//   x += 1                adds 1 to x; console.log(x) prints it
const words = ['the', 'cat', 'sat'];
const chances = [0.5, 0.3, 0.2];

// A number from 0 up to 1, made from the one it gave last. The third lab says more of it.
let last = 1;
function random() {
  last = (last * 1664525 + 1013904223) % 4294967296;
  return last / 4294967296;
}

// The place of the word that u falls on: 0 for the, 1 for cat, 2 for sat.
// A piece owns the number it begins at, and not the one it ends at: 0.5 itself is cat's.
// One way: go along the words and take each chance away from u.
// The word that brings u below 0 is the one.
function pick(u) {
  return 0;
}

const counts = [0, 0, 0];
for (let n = 0; n < 1000; n++) {
  counts[pick(random())] += 1;
}

for (let i = 0; i < words.length; i++) {
  console.log(words[i], counts[i]);
}
console.log('@bars draws-of-the-cat-sat', JSON.stringify(counts));
```
```javascript tests
{
  const drawn = (begins) => {
    last = begins;
    const counts = [0, 0, 0];
    for (let n = 0; n < 1000; n++) counts[pick(random())] += 1;
    return counts;
  };
  check('a number below 0.5 falls on the', () => [pick(0), pick(0.1), pick(0.49)], [0, 0, 0]);
  check('one from 0.5 up to 0.8 falls on cat', () => [pick(0.5), pick(0.51), pick(0.79)], [1, 1, 1]);
  check('one from 0.8 up falls on sat', () => [pick(0.8), pick(0.81), pick(0.99)], [2, 2, 2]);
  check('the thousand draws of this program', () => drawn(1), [488, 306, 206]);
  check('a thousand others', () => drawn(7), [519, 280, 201]);
}
```
```done
That is how a model chooses its next word: the chances laid on a line, and one number that falls on it.
```
```javascript answer
const words = ['the', 'cat', 'sat'];
const chances = [0.5, 0.3, 0.2];

let last = 1;
function random() {
  last = (last * 1664525 + 1013904223) % 4294967296;
  return last / 4294967296;
}

function pick(u) {
  for (let i = 0; i < chances.length; i++) {
    u -= chances[i];
    if (u < 0) return i;
  }
  return chances.length - 1;
}

const counts = [0, 0, 0];
for (let n = 0; n < 1000; n++) {
  counts[pick(random())] += 1;
}

for (let i = 0; i < words.length; i++) {
  console.log(words[i], counts[i]);
}
console.log('@bars draws-of-the-cat-sat', JSON.stringify(counts));
```

## Cut the line once
`pick` takes the chances away from `u` one by one, every time it draws. A model draws thousands of words from one hat of fifty thousand, and does all that again for each.

Work it out once instead: the **running total** of the chances, which says where each word's piece ends. Then a draw only looks for the first end above `u`.

> **Then.** Write `edges(chances)` and `pickByEdges(ends, u)`. They must agree with `pick` on every draw.

```javascript start edges.js on
// Where each word's piece of the line ends: the chances added up, one more at each place.
function edges(chances) {
  return chances;
}

// The place of the first end that u is below.
function pickByEdges(ends, u) {
  return 0;
}

const ends = edges(chances);
let agree = 0;
for (let n = 0; n < 1000; n++) {
  const u = random();
  if (pickByEdges(ends, u) === pick(u)) agree += 1;
}
console.log('the ends:', ends.join('  '), '  they agree on', agree, 'draws of 1000');
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('the ends of the cat sat', () => rounded(edges([0.5, 0.3, 0.2])), [0.5, 0.8, 1]);
  check('the ends of another hat', () => rounded(edges([0.25, 0.25, 0.5])), [0.25, 0.5, 1]);
  check('the chances are left as they were', () => {
    const kept = [0.5, 0.5];
    edges(kept);
    return kept;
  }, [0.5, 0.5]);
  check('0.5 is the start of cat, and cat\'s', () => [pickByEdges([0.5, 0.8, 1], 0.49), pickByEdges([0.5, 0.8, 1], 0.5)], [0, 1]);
  check('it agrees with pick on a thousand draws', () => {
    last = 5;
    for (let n = 0; n < 1000; n++) {
      const u = random();
      if (pickByEdges(edges(chances), u) !== pick(u)) return u;
    }
    return true;
  });
}
```
```done
The same draws, with the adding done once. And the ends only ever grow, which is worth something: the next step uses it.
```
```javascript answer
const words = ['the', 'cat', 'sat'];
const chances = [0.5, 0.3, 0.2];

let last = 1;
function random() {
  last = (last * 1664525 + 1013904223) % 4294967296;
  return last / 4294967296;
}

function pick(u) {
  for (let i = 0; i < chances.length; i++) {
    u -= chances[i];
    if (u < 0) return i;
  }
  return chances.length - 1;
}

function edges(chances) {
  const ends = [];
  let sum = 0;
  for (const chance of chances) {
    sum += chance;
    ends.push(sum);
  }
  return ends;
}

function pickByEdges(ends, u) {
  for (let i = 0; i < ends.length; i++) {
    if (u < ends[i]) return i;
  }
  return ends.length - 1;
}
```

## Halve the search
The ends only grow. So look at the middle one first. If `u` is below it, the word is in the first half, and else in the second. Each look halves what is left, as in the game of guessing a number.

Walking along takes up to 50000 looks in a hat of 50000 words. Halving takes about 16.

> **Then.** Change `halving` so that it halves, and looks at no more than 17 ends for any draw.

```javascript start halving.js on
// A hat of 50000 words, each with the chance 1 / 50000.
const big = edges(new Array(50000).fill(1 / 50000));
let looked = 0;

// The place of the first end that u is below. It adds 1 to looked for each end it looks at.
function halving(ends, u) {
  for (let i = 0; i < ends.length; i++) {
    looked += 1;
    if (u < ends[i]) return i;
  }
  return ends.length - 1;
}

looked = 0;
const at = halving(big, 0.730001);
console.log('0.730001 falls on word', at, 'after', looked, 'looks');
```
```javascript tests
{
  const looks = (ends, u) => {
    looked = 0;
    const at = halving(ends, u);
    return [at === pickByEdges(ends, u), looked <= 17];
  };
  check('a draw in the big hat, in 17 looks or fewer', () => looks(big, 0.730001), [true, true]);
  check('one near the start', () => looks(big, 0.00001), [true, true]);
  check('one near the end', () => looks(big, 0.99999), [true, true]);
  check('the cat sat, either side of 0.5', () => [halving([0.5, 0.8, 1], 0.49), halving([0.5, 0.8, 1], 0.5)], [0, 1]);
  check('and at 0.8', () => halving([0.5, 0.8, 1], 0.8), 2);
  check('a hat of one word', () => halving([1], 0.3), 0);
}
```
```done
16 looks in place of 36501. A library that draws from a large hat keeps the running total and halves it, for this.
```
```javascript answer
const words = ['the', 'cat', 'sat'];
const chances = [0.5, 0.3, 0.2];

let last = 1;
function random() {
  last = (last * 1664525 + 1013904223) % 4294967296;
  return last / 4294967296;
}

function pick(u) {
  for (let i = 0; i < chances.length; i++) {
    u -= chances[i];
    if (u < 0) return i;
  }
  return chances.length - 1;
}

function edges(chances) {
  const ends = [];
  let sum = 0;
  for (const chance of chances) {
    sum += chance;
    ends.push(sum);
  }
  return ends;
}

function pickByEdges(ends, u) {
  for (let i = 0; i < ends.length; i++) {
    if (u < ends[i]) return i;
  }
  return ends.length - 1;
}

const big = edges(new Array(50000).fill(1 / 50000));
let looked = 0;

function halving(ends, u) {
  let low = 0;
  let high = ends.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    looked += 1;
    if (u < ends[middle]) high = middle;
    else low = middle + 1;
  }
  return low;
}
```

# Count to check
## Many draws, counted
Was `pick` right? One draw cannot say: `sat` may come first, though its chance is 0.2.

Many draws can. Count how often each word came, and divide by the number of draws. That is the word's **share**. With more draws a share usually comes nearer the word's chance. It is seldom equal, and now and then it moves away.

Anything that draws by chance is checked so: draw often, count, and see that the shares are near the chances.

The lines are the share of each word after 10 draws, 100, and on up to 100000. They should settle at 0.5, 0.3 and 0.2.

Once it runs, look at the ten draws: `sat` never came. Its chance is not 0 for that. Ten are too few to say.

```sim
// Drawing from the hat of the, cat and sat, and counting. Watch the three bars: after a few draws they are far from the
// chances, marked by the lines, and as the draws pile up they settle onto them, though seldom exactly.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'draws', kind: 'number', default: 5, range: [1, 200, 1], says: 'How many words are drawn each step' }],
        measures: [{ name: 'the' }, { name: 'drawn' }],
      },
      init: (params, seed) => ({ random: seed, draws: params.draws, counts: [0, 0, 0] }),
      step(state) {
        const chances = [0.5, 0.3, 0.2];
        let random = state.random;
        const counts = [...state.counts];
        for (let n = 0; n < state.draws; n += 1) {
          let [u, next] = drawn(random);
          random = next;
          let at = 0;
          while (at < 2 && u >= chances[at]) (u -= chances[at]), (at += 1);
          counts[at] += 1;
        }
        return { ...state, random, counts };
      },
      measures(state) {
        const all = state.counts[0] + state.counts[1] + state.counts[2];
        return { the: all ? state.counts[0] / all : 0, drawn: all };
      },
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const chances = [0.5, 0.3, 0.2];
        const words = ['the', 'cat', 'sat'];
        const all = state.counts[0] + state.counts[1] + state.counts[2];
        const bottom = view.height - 50;
        const tall = bottom - 30;
        const wide = Math.min(90, view.width / 5);
        words.forEach((word, at) => {
          const x = view.width / 2 + (at - 1.5) * wide * 1.4;
          const share = all ? state.counts[at] / all : 0;
          c.fillStyle = view.look.inks[at];
          c.fillRect(x, bottom - share * tall, wide, share * tall);
          c.strokeStyle = view.look.ink;
          c.lineWidth = 2;
          c.setLineDash([5, 4]);
          c.beginPath();
          c.moveTo(x - 6, bottom - chances[at] * tall);
          c.lineTo(x + wide + 6, bottom - chances[at] * tall);
          c.stroke();
          c.setLineDash([]);
          c.fillStyle = view.look.ink;
          c.font = '13px sans-serif';
          c.fillText(`${word} ${share.toFixed(3)}`, x, bottom + 18);
        });
        c.fillText(`${all} draws`, 12, view.height - 12);
      },
      says: (state) => `${state.counts[0] + state.counts[1] + state.counts[2]} draws so far.`,
    },
  },
  { title: 'Shares settling on chances', steps: 100, rate: 8, charts: ['the'] },
);
```

**In practice.** An opinion poll is such a count, of people chosen by chance. Its margin of error shrinks slowly: to halve it takes about four times as many people. Where some groups are never reached, asking more of the others does not mend it.

> **Try it.** Write `shares(n)`: draw `n` words with `pick(random())`, and give back the share of each.

```javascript start count.js
const words = ['the', 'cat', 'sat'];
const chances = [0.5, 0.3, 0.2];

let last = 1;
function random() {
  last = (last * 1664525 + 1013904223) % 4294967296;
  return last / 4294967296;
}

function pick(u) {
  for (let i = 0; i < chances.length; i++) {
    u -= chances[i];
    if (u < 0) return i;
  }
  return chances.length - 1;
}

// The share of each word in n draws: three numbers that add up to 1.
function shares(n) {
  return [0, 0, 0];
}

// More JavaScript, as it is met here:
//   for (const n of list) { }    does the lines in { } for each n in the list
//   (share) => share * 2         a short function: what stands after => is handed back
//   list.map(f)                  a new list: f of each one in the old
//   `share/${word}`              text, with the value of word put in
for (const n of [10, 100, 1000, 10000, 100000]) {
  const got = shares(n);
  console.log(n, 'draws:', got.map((share) => share.toFixed(3)).join('  '));
  for (let i = 0; i < words.length; i++) {
    console.log(`@line share/${words[i]}`, n, got[i]);
  }
}
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  const from = (begins, n) => {
    last = begins;
    return rounded(shares(n));
  };
  check('one draw gives one word the whole share', () => from(1, 1), [1, 0, 0]);
  check('four draws that come out the, the, cat, cat', () => from(1, 4), [0.5, 0.5, 0]);
  check('the shares of seven draws add up to 1', () => shares(7).reduce((sum, one) => sum + one, 0), 1);
  check('the shares of 50000 draws', () => from(3, 50000), [0.5049, 0.297, 0.1981]);
  check('ten draws take ten numbers from random(), and no more', () => {
    last = 1;
    shares(10);
    const after = last;
    last = 1;
    for (let n = 0; n < 10; n++) random();
    return after === last;
  });
}
```
```done
Ten draws can be far off, and a hundred thousand hardly at all: a hundred times the draws, about a tenth of the miss. A small count proves little, and that holds for testing a model too.
```
```javascript answer
const words = ['the', 'cat', 'sat'];
const chances = [0.5, 0.3, 0.2];

let last = 1;
function random() {
  last = (last * 1664525 + 1013904223) % 4294967296;
  return last / 4294967296;
}

function pick(u) {
  for (let i = 0; i < chances.length; i++) {
    u -= chances[i];
    if (u < 0) return i;
  }
  return chances.length - 1;
}

function shares(n) {
  const counts = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    counts[pick(random())] += 1;
  }
  return counts.map((count) => count / n);
}

for (const n of [10, 100, 1000, 10000, 100000]) {
  const got = shares(n);
  console.log(n, 'draws:', got.map((share) => share.toFixed(3)).join('  '));
  for (let i = 0; i < words.length; i++) {
    console.log(`@line share/${words[i]}`, n, got[i]);
  }
}
```

## Catch a broken pick
Here is a `pick` somebody else wrote for the same hat. Every word comes out of it now and then, so a few draws look fine. It is wrong all the same.

Counting is how such a mistake is caught. Draw many, and hold the shares against the chances.

> **Then.** Write `sharesWith(f, n)`: the shares of `n` draws made with `f` in place of `pick`. Find the word `theirPick` gives too often, put it in `TOO_OFTEN`, and mend `theirPick`.

```javascript start theirs.js on
// Somebody else's pick for the same hat. There is a mistake in it.
function theirPick(u) {
  for (let i = 0; i < chances.length; i++) {
    u -= chances[(i + 1) % chances.length];
    if (u < 0) return i;
  }
  return chances.length - 1;
}

// The share of each word in n draws made with f.
function sharesWith(f, n) {
  return [0, 0, 0];
}

// The word theirPick gives more often than its chance says.
const TOO_OFTEN = null;

const theirs = sharesWith(theirPick, 10000);
console.log('their shares:', theirs.map((share) => share.toFixed(3)).join('  '));
console.log('the chances: ', chances.join('  '));
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('sharesWith pick gives what shares gives', () => {
    last = 3;
    const one = sharesWith(pick, 5000);
    last = 3;
    return rounded(one).join() === rounded(shares(5000)).join();
  });
  check('sharesWith, a pick that always says cat', () => rounded(sharesWith(() => 1, 10)), [0, 1, 0]);
  check('the word given too often', () => TOO_OFTEN, 'sat');
  check('their pick, mended, agrees with pick', () => {
    for (let n = 0; n < 1000; n++) {
      const u = n / 1000;
      if (theirPick(u) !== pick(u)) return u;
    }
    return true;
  });
}
```
```done
`sat` came half the time: their pick laid the pieces out of order, so each word got the next one's share. Ten draws would never have shown it. Ten thousand did.
```
```javascript answer
const words = ['the', 'cat', 'sat'];
const chances = [0.5, 0.3, 0.2];

let last = 1;
function random() {
  last = (last * 1664525 + 1013904223) % 4294967296;
  return last / 4294967296;
}

function pick(u) {
  for (let i = 0; i < chances.length; i++) {
    u -= chances[i];
    if (u < 0) return i;
  }
  return chances.length - 1;
}

function shares(n) {
  const counts = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    counts[pick(random())] += 1;
  }
  return counts.map((count) => count / n);
}

function theirPick(u) {
  for (let i = 0; i < chances.length; i++) {
    u -= chances[i];
    if (u < 0) return i;
  }
  return chances.length - 1;
}

function sharesWith(f, n) {
  const counts = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    counts[f(random())] += 1;
  }
  return counts.map((count) => count / n);
}

const TOO_OFTEN = 'sat';
```

# The same seed again
## Chance you can run again
A computer cannot toss a coin. `random()` only does a sum on the number it gave last, and what comes out looks like chance. The number it begins from is the **seed**.

So in this program the same seed gives the same draws, every time. That is wanted. A run that went wrong can be run again just as it was. An answer can be checked.

A model that somebody else runs for you promises less: it may answer differently even with the same seed and settings.

Another seed gives other draws, with the same chances.

Here `sentence(start, n)` draws `n` words, and is meant to begin from the seed `start`. The program asks for seed 3 twice. Will the two lines be the same? Decide, then run.

```diagram
across
title: A small generator, next = (5 · last + 3) % 8, goes through every number from 0 to 7 before the first comes again
n0(0):::0 --> n3(3):::1
n3 --> n2(2):::1
n2 --> n5(5):::1
n5 --> n4(4):::1
n4 --> n7(7):::1
n7 --> n6(6):::1
n6 --> n1(1):::1
n1 -- and round again --> n0
```

**In practice.** A seed is a danger where numbers must stay secret. Whoever finds it can make the same draws again, and with them a password or key made that way. For those, programs use a cryptographically secure random number generator, built to be hard to foresee.

> **Try it.** Let `sentence` set `seed` to `start` before it draws.

```javascript start seed.js
const words = ['the', 'cat', 'sat'];
const chances = [0.5, 0.3, 0.2];

// The number random() gave last. What it is at first is the seed.
let seed = 1;
function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

function pick(u) {
  for (let i = 0; i < chances.length; i++) {
    u -= chances[i];
    if (u < 0) return i;
  }
  return chances.length - 1;
}

// n words drawn by chance, beginning from the seed `start`.
function sentence(start, n) {
  const drawn = [];
  for (let i = 0; i < n; i++) {
    drawn.push(words[pick(random())]);
  }
  return drawn.join(' ');
}

console.log('seed 3:', sentence(3, 8));
console.log('seed 3:', sentence(3, 8));
console.log('seed 5:', sentence(5, 8));
```
```javascript tests
{
  check('seed 3 gives the words it always gives', () => sentence(3, 8), 'the cat sat cat the sat cat the');
  check('and gives them again', () => sentence(3, 8), 'the cat sat cat the sat cat the');
  check('whatever was drawn in between', () => {
    const first = sentence(8, 12);
    random();
    random();
    random();
    return sentence(8, 12) === first;
  });
  check('seed 5 gives other words', () => sentence(5, 8), 'the cat the sat cat the the the');
  check('it still draws as many words as asked', () => sentence(4, 5).split(' ').length, 5);
}
```
```done
This program draws from a seed, which is why its numbers can be checked. Code that teaches a model sets one in its first lines.
```
```javascript answer
const words = ['the', 'cat', 'sat'];
const chances = [0.5, 0.3, 0.2];

let seed = 1;
function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

function pick(u) {
  for (let i = 0; i < chances.length; i++) {
    u -= chances[i];
    if (u < 0) return i;
  }
  return chances.length - 1;
}

function sentence(start, n) {
  seed = start;
  const drawn = [];
  for (let i = 0; i < n; i++) {
    drawn.push(words[pick(random())]);
  }
  return drawn.join(' ');
}

console.log('seed 3:', sentence(3, 8));
console.log('seed 3:', sentence(3, 8));
console.log('seed 5:', sentence(5, 8));
```

## How long before it repeats
`random()` works out `(last · a + c) % m` with large numbers. Each number comes from the one before. So once any number comes again, all that follows it comes again too.

With a small `m`, such as 16, that is quick to see. Some `a` and `c` give all 16 numbers before any comes again. Others fall into a short loop.

> **Then.** Write `period(a, c, m, start)`: how many different numbers come before one comes again. Put in `FIT` the `a` and `c` that are fit to draw with.

```javascript start period.js
// How many different numbers next = (a * last + c) % m gives from start, before one comes again.
// new Set() holds things once each: set.add(x), set.has(x), and set.size how many it holds.
function period(a, c, m, start) {
  return 0;
}

const tried = [[5, 3], [4, 1], [3, 1], [1, 0]];
for (const [a, c] of tried) {
  console.log(`a = ${a}, c = ${c}:`, period(a, c, 16, 0), 'numbers before one comes again');
}

// The one of tried that gives every number from 0 to 15, as [a, c].
const FIT = null;
```
```javascript tests
{
  check('a = 5, c = 3 gives all 16', () => period(5, 3, 16, 0), 16);
  check('a = 4, c = 1 falls into a loop', () => period(4, 1, 16, 0), 3);
  check('a = 3, c = 1 gives half', () => period(3, 1, 16, 0), 8);
  check('a = 1, c = 0 never moves', () => period(1, 0, 16, 0), 1);
  check('from another start', () => period(5, 3, 16, 7), 16);
  check('the pair fit to draw with', () => FIT, [5, 3]);
}
```
```done
5 and 3 give all 16. Rules found in 1962 say which `a` and `c` do this, and `random()` keeps them: it gives all 4,294,967,296 numbers before any comes again.
```
```javascript answer
function period(a, c, m, start) {
  const seen = new Set();
  let x = start;
  while (!seen.has(x)) {
    seen.add(x);
    x = (a * x + c) % m;
  }
  return seen.size;
}

const FIT = [5, 3];
```

# A loaded die
## Pick, count and seed, alone
A die has six faces. This one is loaded: the six comes up half the time, and each other face one time in ten.

Nothing is written for you here but `random()`. You have made each piece before:

- `pick(chances, u)`: the place of the face that `u` falls on. The chances are handed in this time, so that it works for any list of them.
- `shares(chances, n, start)`: set the seed to `start`, draw `n` times, and give back the share of each face.

The program then rolls the die 6000 times from the seed 1, and draws the shares as bars. The last bar should stand near 0.5, and the others near 0.1.

| Face | Loaded | Fair |
|---:|---:|---:|
| 1 | 0.1 | 0.167 |
| 2 | 0.1 | 0.167 |
| 3 | 0.1 | 0.167 |
| 4 | 0.1 | 0.167 |
| 5 | 0.1 | 0.167 |
| 6 | 0.5 | 0.167 |

**In practice.** To judge whether a real die is loaded, people roll it many times and compare the counts with those expected of a fair one. The chi-squared test says how often a fair die would come out at least that far off by chance alone.

> **Try it.** Write `pick` and `shares`.

```javascript start die.js
const loaded = [0.1, 0.1, 0.1, 0.1, 0.1, 0.5];

let seed = 1;
function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

function pick(chances, u) {
}

function shares(chances, n, start) {
}

const got = shares(loaded, 6000, 1) ?? [];
console.log('the share of each face:', got.map((share) => share.toFixed(3)).join('  '));
if (got.length > 0) {
  console.log('@bars share-of-each-face', JSON.stringify(got));
}
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  const hat = [0.25, 0.25, 0.5];
  check('pick, for a hat of 0.25, 0.25 and 0.5', () => [0.1, 0.3, 0.6, 0.99].map((u) => pick(hat, u)), [0, 1, 2, 2]);
  check('pick, for the die', () => [0.05, 0.25, 0.45, 0.75].map((u) => pick(loaded, u)), [0, 2, 4, 5]);
  check('a face with chance 0 is never picked', () => [pick([0, 1], 0), pick([0.5, 0, 0.5], 0.5)], [1, 2]);
  check('6000 rolls of the die from the seed 1', () => rounded(shares(loaded, 6000, 1)),
    [0.1043, 0.0987, 0.1018, 0.1022, 0.0947, 0.4983]);
  check('and the same again, whatever was drawn in between', () => {
    random();
    return rounded(shares(loaded, 6000, 1));
  }, [0.1043, 0.0987, 0.1018, 0.1022, 0.0947, 0.4983]);
  check('another hat and another seed', () => rounded(shares(hat, 1000, 2)), [0.23, 0.226, 0.544]);
  check('one roll gives one face the whole share', () => rounded(shares(hat, 1, 5)), [1, 0, 0]);
}
```
```done
Pick, count and seed: with these three you can try any list of chances, and get the same numbers tomorrow.
```
```javascript answer
const loaded = [0.1, 0.1, 0.1, 0.1, 0.1, 0.5];

let seed = 1;
function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

function pick(chances, u) {
  for (let i = 0; i < chances.length; i++) {
    u -= chances[i];
    if (u < 0) return i;
  }
  return chances.length - 1;
}

function shares(chances, n, start) {
  seed = start;
  const counts = chances.map(() => 0);
  for (let i = 0; i < n; i++) {
    counts[pick(chances, random())] += 1;
  }
  return counts.map((count) => count / n);
}

const got = shares(loaded, 6000, 1) ?? [];
console.log('the share of each face:', got.map((share) => share.toFixed(3)).join('  '));
if (got.length > 0) {
  console.log('@bars share-of-each-face', JSON.stringify(got));
}
```

## Two loaded dice
Roll two of these dice and add them. A 12 needs a six on each, and a six comes half the time. Work out its chance on paper first.

Drawing gives every other sum too, with no working out: roll, add, count.

> **Then.** Write `sumShares(chances, n, start)`. From the seed `start`, roll the first die and then the second, `n` times, and give the share of each sum from 2 to 12. Put the chance of a 12 in `TWELVE`.

```javascript start two.js on
// The share of each sum, from 2 to 12, in n rolls of two dice: [the share of 2, of 3, ... of 12].
function sumShares(chances, n, start) {
  return [];
}

// The chance of a 12, worked out on paper.
const TWELVE = null;

const sums = sumShares(loaded, 6000, 1);
if (sums.length > 0) {
  console.log('@bars share-of-each-sum', JSON.stringify(sums));
  console.log('a 12:', sums[10], ' on paper:', TWELVE);
}
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('eleven sums', () => sumShares(loaded, 100, 1).length, 11);
  check('their shares add up to 1', () => rounded(sumShares(loaded, 100, 1).reduce((sum, one) => sum + one, 0)), 1);
  check('6000 rolls from the seed 1', () => rounded(sumShares(loaded, 6000, 1)),
    [0.0118, 0.0203, 0.0265, 0.044, 0.0485, 0.1405, 0.1367, 0.1173, 0.1135, 0.0953, 0.2455]);
  check('the chance of a 12', () => TWELVE, 0.25);
}
```
```done
0.2455 drawn, against 0.25 on paper. Where a sum is too hard to work out, people draw and count instead. It is called a Monte Carlo method, after the casino.
```
```javascript answer
const loaded = [0.1, 0.1, 0.1, 0.1, 0.1, 0.5];

let seed = 1;
function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

function pick(chances, u) {
  for (let i = 0; i < chances.length; i++) {
    u -= chances[i];
    if (u < 0) return i;
  }
  return chances.length - 1;
}

function shares(chances, n, start) {
  seed = start;
  const counts = chances.map(() => 0);
  for (let i = 0; i < n; i++) {
    counts[pick(chances, random())] += 1;
  }
  return counts.map((count) => count / n);
}

function sumShares(chances, n, start) {
  seed = start;
  const counts = new Array(11).fill(0);
  for (let i = 0; i < n; i++) {
    const first = pick(chances, random());
    const second = pick(chances, random());
    counts[first + second] += 1;
  }
  return counts.map((count) => count / n);
}

const TWELVE = 0.25;
```
