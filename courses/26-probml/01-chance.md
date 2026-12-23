workspace: probml | Probability for ML
project: probml1 | 1 · Drawing by chance

# Draw from a hat
A model that writes does not know the next word. It gives every word a **chance**, or probability: a number from 0 to 1 that says how often it should come. The chances add up to 1.

This hat holds three words: `the` with chance 0.5, `cat` with 0.3 and `sat` with 0.2.

To draw one, lay the chances end to end on a line from 0 to 1. `the` covers 0 to 0.5, `cat` 0.5 to 0.8, `sat` the rest. Take a number `u` on the line: the word it falls on is drawn. A larger chance is a longer piece, so it is hit more often.

`random()` gives such a number, another each time. Drawing like this is called **sampling**.

The bars count a thousand draws. Now all are `the`.

> **Try it.** Write `pick(u)` so that the bars come out near 500, 300 and 200.

```javascript start hat.js
const words = ['the', 'cat', 'sat'];
const chances = [0.5, 0.3, 0.2];

// A number from 0 up to 1, made from the one it gave last. The third lab says more of it.
let last = 1;
function random() {
  last = (last * 1664525 + 1013904223) % 4294967296;
  return last / 4294967296;
}

// The place of the word that u falls on: 0 for the, 1 for cat, 2 for sat.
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
  const shown = (one) => (Array.isArray(one) ? `[${one.map(shown).join(', ')}]`
    : typeof one === 'number' ? String(Number(one.toFixed(4))) : JSON.stringify(one));
  const same = (got, want) => (Array.isArray(want)
    ? Array.isArray(got) && got.length === want.length && want.every((one, at) => same(got[at], one))
    : typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) <= 0.0005 : got === want);
  const check = (says, work, want = true) => {
    try {
      const got = work();
      const right = typeof want === 'function' ? want(got) : same(got, want);
      const should = typeof want === 'function' ? '' : `, and should give ${shown(want)}`;
      console.log(right ? `@ok ${says}` : `@no ${says}. It gave ${shown(got)}${should}`);
    } catch (wrong) {
      console.log(`@no ${says}: ${wrong}`.replace(/\s+/g, ' ').slice(0, 400));
    }
  };
  check('a number below 0.5 falls on the', () => [pick(0.1), pick(0.49)], [0, 0]);
  check('one from 0.5 to 0.8 falls on cat', () => [pick(0.51), pick(0.79)], [1, 1]);
  check('one above 0.8 falls on sat', () => [pick(0.81), pick(0.99)], [2, 2]);
  const drawn = (begins) => {
    last = begins;
    const counts = [0, 0, 0];
    for (let n = 0; n < 1000; n++) counts[pick(random())] += 1;
    return counts;
  };
  const near = (counts) => counts.every((count, at) => Math.abs(count - 1000 * chances[at]) < 60);
  check('a thousand draws come out near 500, 300 and 200', () => drawn(1), near);
  check('and a thousand others do too', () => drawn(7), near);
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

Many draws can. Count how often each word came, and divide by the number of draws. That is the word's **share**. The more draws, the nearer each share comes to the word's chance. It is seldom equal. It is near, and nearer with more.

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
  const shown = (one) => (Array.isArray(one) ? `[${one.map(shown).join(', ')}]`
    : typeof one === 'number' ? String(Number(one.toFixed(4))) : JSON.stringify(one));
  const same = (got, want) => (Array.isArray(want)
    ? Array.isArray(got) && got.length === want.length && want.every((one, at) => same(got[at], one))
    : typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) <= 0.0005 : got === want);
  const check = (says, work, want = true) => {
    try {
      const got = work();
      const right = typeof want === 'function' ? want(got) : same(got, want);
      const should = typeof want === 'function' ? '' : `, and should give ${shown(want)}`;
      console.log(right ? `@ok ${says}` : `@no ${says}. It gave ${shown(got)}${should}`);
    } catch (wrong) {
      console.log(`@no ${says}: ${wrong}`.replace(/\s+/g, ' ').slice(0, 400));
    }
  };
  const sorted = (all) => [...all].sort((one, other) => one - other);
  check('after one draw, one word has the whole share', () => sorted(shares(1)), [0, 0, 1]);
  check('the shares of 7 draws add up to 1', () => shares(7).reduce((sum, one) => sum + one, 0), 1);
  check('each share of 4 draws is a count of quarters', () => shares(4), (got) =>
    Array.isArray(got) && got.length === 3 && got.every((one) => Number.isInteger(one * 4)));
  last = 3;
  check('after 50000 draws each share is within 0.01 of its chance', () => shares(50000), (got) =>
    Array.isArray(got) && got.length === 3 && got.every((one, at) => Math.abs(one - chances[at]) < 0.01));
  check('ten draws are drawn from random(), and nothing more', () => {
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
Ten draws can be far off, and a hundred thousand hardly at all. A small count proves little: that holds for testing a model too.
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

So the same seed gives the same draws, every time. That is wanted. A run that went wrong can be run again just as it was. An answer can be checked. A model that writes by chance writes the same text again from the same seed.

Another seed gives other draws, with the same chances.

Here `sentence(start, n)` draws `n` words. It should begin from the seed `start`, and does not yet. So the first two lines differ, though both say seed 3.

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
  const shown = (one) => (Array.isArray(one) ? `[${one.map(shown).join(', ')}]`
    : typeof one === 'number' ? String(Number(one.toFixed(4))) : JSON.stringify(one));
  const same = (got, want) => (Array.isArray(want)
    ? Array.isArray(got) && got.length === want.length && want.every((one, at) => same(got[at], one))
    : typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) <= 0.0005 : got === want);
  const check = (says, work, want = true) => {
    try {
      const got = work();
      const right = typeof want === 'function' ? want(got) : same(got, want);
      const should = typeof want === 'function' ? '' : `, and should give ${shown(want)}`;
      console.log(right ? `@ok ${says}` : `@no ${says}. It gave ${shown(got)}${should}`);
    } catch (wrong) {
      console.log(`@no ${says}: ${wrong}`.replace(/\s+/g, ' ').slice(0, 400));
    }
  };
  check('seed 3 gives the words it always gives', () => sentence(3, 8), 'the cat sat cat the sat cat the');
  check('and gives them again', () => sentence(3, 8), 'the cat sat cat the sat cat the');
  check('whatever was drawn in between', () => {
    const first = sentence(8, 12);
    random();
    random();
    random();
    return sentence(8, 12) === first;
  });
  check('another seed gives other words', () => sentence(3, 12) !== sentence(5, 12));
  check('it still draws as many words as asked', () => sentence(4, 5).split(' ').length, 5);
}
```
```done
Every lab of this course draws from a seed, which is why your numbers can be checked. Code that teaches a model sets one in its first lines.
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
