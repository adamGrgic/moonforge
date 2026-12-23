workspace: probml | Probability for ML
project: probml1 | 1 · Drawing by chance
joins: prob | Probability and statistics

# Draw from a hat
A model that writes does not know the next word. It gives every word a **chance**, or probability: a number from 0 to 1 that says how often it should come. The chances add up to 1.

This hat holds three words: `the` with chance 0.5, `cat` with 0.3 and `sat` with 0.2.

To draw one, lay the chances end to end on a line from 0 to 1. `the` covers 0 to 0.5, `cat` 0.5 to 0.8, `sat` the rest. Take a number `u` on the line: the word it falls on is drawn. A larger chance is a longer piece, so it is hit more often.

`random()` gives such a number, another each time. Drawing like this is called **sampling**.

The bars count a thousand draws. Now all are `the`.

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

# Count to check
Was `pick` right? One draw cannot say: `sat` may come first, though its chance is 0.2.

Many draws can. Count how often each word came, and divide by the number of draws. That is the word's **share**. With more draws a share usually comes nearer the word's chance. It is seldom equal, and now and then it moves away.

This is how anything that draws by chance is checked: draw often, count, and see that the shares are near the chances.

The lines are the share of each word after 10 draws, 100, and on up to 100000. They should settle at 0.5, 0.3 and 0.2.

Once it runs, look at the ten draws: `sat` never came. Its chance is not 0 for that. Ten are too few to say.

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

# The same seed again
A computer cannot toss a coin. `random()` only does a sum on the number it gave last, and what comes out looks like chance. The number it begins from is the **seed**.

So in this program the same seed gives the same draws, every time. That is wanted. A run that went wrong can be run again just as it was. An answer can be checked.

A model that somebody else runs for you promises less: it may answer differently even with the same seed and settings.

Another seed gives other draws, with the same chances.

Here `sentence(start, n)` draws `n` words, and is meant to begin from the seed `start`. The program asks for seed 3 twice. Will the two lines be the same? Decide, then run.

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

# A loaded die
A die has six faces. This one is loaded: the six comes up half the time, and each other face one time in ten.

Nothing is written for you here but `random()`. You have made each piece before:

- `pick(chances, u)`: the place of the face that `u` falls on. The chances are handed in this time, so that it works for any list of them.
- `shares(chances, n, start)`: set the seed to `start`, draw `n` times, and give back the share of each face.

The program then rolls the die 6000 times from the seed 1, and draws the shares as bars. The last bar should stand near 0.5, and the others near 0.1.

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
