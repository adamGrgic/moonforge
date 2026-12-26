workspace: probml | Probability for ML
project: probml2 | 2 · A hat for each last word
joins: prob | Probability and statistics

# After the last word
## A table of what follows what
In a text, what comes next depends on what came last. In the text below, after `the` comes `cat` or `rat`, never `the`.

So count. A table has a row for each last word and a column for each next. In the row of `the`, `cat` stands 4 times, `rat` 2.

Divide each number by the sum of its row, and the row is a hat: after `the`, `cat` has the chance 4/6 and `rat` 2/6. Every row adds up to 1.

Such a chance is said with **given**: the chance of `cat`, given that `the` came last. Its other name is conditional probability. A language model gives no other kind.

```diagram
across
title: The text as a chain of hats: each arrow a next word, and how often it came after the last
the(the):::0 -- 4 in 6 --> cat(cat):::1
the -- 2 in 6 --> rat(rat):::2
cat -- 3 in 4 --> sat(sat):::3
cat -- 1 in 4 --> ran(ran):::4
rat -- 1 in 2 --> sat
rat -- 1 in 2 --> ran
sat -- always --> the
ran -- always --> the
```

**In practice.** Speech recognition long used tables like this, called n-gram models, to choose between words that sound alike, such as two and too. The words that came before show which of them fits.

> **Try it.** Write `hats(counts)`: the table, each row divided by its sum.

```javascript start after.js
// The text, as a list of its words.
const text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split(' ');
const words = ['the', 'cat', 'rat', 'sat', 'ran'];

// counts[a][b]: how often the word at place b came next after the word at place a.
// A table is a list of rows, and a row a list of numbers.
// words.indexOf('cat') is the place of cat in the list: 1.
function count(text) {
  const counts = words.map(() => words.map(() => 0));
  for (let i = 0; i + 1 < text.length; i++) {
    counts[words.indexOf(text[i])][words.indexOf(text[i + 1])] += 1;
  }
  return counts;
}

// The same table, each row made into chances that add up to 1.
function hats(counts) {
  return counts;
}

const counts = count(text);
const given = hats(counts);
for (let a = 0; a < words.length; a++) {
  const row = given[a].map((chance) => chance.toFixed(3)).join('  ');
  console.log('after', words[a].padEnd(4), row);
}
console.log('@grid counts', JSON.stringify(counts));
console.log('@grid chances-given-the-last-word', JSON.stringify(given));
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('the table of this text', () => rounded(hats(count(text))), [
    [0, 0.6667, 0.3333, 0, 0],
    [0, 0, 0, 0.75, 0.25],
    [0, 0, 0, 0.5, 0.5],
    [1, 0, 0, 0, 0],
    [1, 0, 0, 0, 0],
  ]);
  check('a table of two words', () => rounded(hats([[1, 3], [2, 2]])), [[0.25, 0.75], [0.5, 0.5]]);
  check('every row adds up to 1', () => rounded(hats([[5, 1, 2], [1, 1, 1], [0, 9, 3]])
    .map((row) => row.reduce((sum, one) => sum + one, 0))), [1, 1, 1]);
  check('the counts are left as they were', () => {
    const table = [[1, 3], [2, 2]];
    hats(table);
    return table;
  }, [[1, 3], [2, 2]]);
}
```
```done
Five hats, one for each last word. This is a language model already, though a very small one: it answers with the next word's chances, given what came last.
```
```javascript answer
const text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split(' ');
const words = ['the', 'cat', 'rat', 'sat', 'ran'];

function count(text) {
  const counts = words.map(() => words.map(() => 0));
  for (let i = 0; i + 1 < text.length; i++) {
    counts[words.indexOf(text[i])][words.indexOf(text[i + 1])] += 1;
  }
  return counts;
}

function hats(counts) {
  return counts.map((row) => {
    let sum = 0;
    for (const one of row) {
      sum += one;
    }
    return row.map((one) => one / sum);
  });
}

const counts = count(text);
const given = hats(counts);
for (let a = 0; a < words.length; a++) {
  const row = given[a].map((chance) => chance.toFixed(3)).join('  ');
  console.log('after', words[a].padEnd(4), row);
}
console.log('@grid counts', JSON.stringify(counts));
console.log('@grid chances-given-the-last-word', JSON.stringify(given));
```

## A word that nothing followed
This text ends with `mat`, and `mat` comes nowhere else in it. So its row of counts is all 0. Dividing by a sum of 0 gives `NaN`, not a number, and a model that meets `mat` can then say nothing at all.

What should it say? Nothing is known of what follows `mat`. So no word is likelier than another.

> **Then.** Mend `hats`, so that a row with nothing in it becomes a hat in which every word has the same chance.

```javascript start nothing.js on
// Another text, which ends with a word that nothing followed. mat joins the list of words.
const more = 'the cat sat the rat ran the cat sat the mat'.split(' ');
words.push('mat');

const table = hats(count(more));
for (let a = 0; a < words.length; a++) {
  console.log('after', words[a].padEnd(4), table[a].map((chance) => chance.toFixed(3)).join('  '));
}
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('a row with nothing in it', () => rounded(hats([[0, 0, 0], [1, 1, 2]])), [[0.3333, 0.3333, 0.3333], [0.25, 0.25, 0.5]]);
  check('after mat, every word alike', () => rounded(hats(count(more))[5]), [0.1667, 0.1667, 0.1667, 0.1667, 0.1667, 0.1667]);
  check('the other rows as before', () => rounded(hats(count(more))[0]), [0, 0.5, 0.25, 0, 0, 0.25]);
  check('no NaN anywhere', () => hats(count(more)).every((row) => row.every((one) => Number.isFinite(one))));
  check('the counts are left as they were', () => {
    const table = [[0, 0], [2, 2]];
    hats(table);
    return table;
  }, [[0, 0], [2, 2]]);
}
```
```done
A flat hat, for what was never seen. Real models meet this all the time, and so they keep a little chance for every word, even after words they know well.
```
```javascript answer
const text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split(' ');
const words = ['the', 'cat', 'rat', 'sat', 'ran'];

function count(text) {
  const counts = words.map(() => words.map(() => 0));
  for (let i = 0; i + 1 < text.length; i++) {
    counts[words.indexOf(text[i])][words.indexOf(text[i + 1])] += 1;
  }
  return counts;
}

function hats(counts) {
  return counts.map((row) => {
    let sum = 0;
    for (const one of row) {
      sum += one;
    }
    if (sum === 0) return row.map(() => 1 / row.length);
    return row.map((one) => one / sum);
  });
}

const more = 'the cat sat the rat ran the cat sat the mat'.split(' ');
words.push('mat');
```

## Write like the text
Now turn it round, and write. Begin with a word. Draw the next from its hat, then the next from the hat of that one, and on. Drawing by chance has the pieces: `random()` and `pick`.

What comes out was never in the text. Every pair of words in it was.

> **Further.** Write `babble(first, n, start)`: `n` words in all, the first given, each next one drawn with `pick(row, random())` from the seed `start`.

```javascript start babble.js on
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

// The hats of the first text.
const given = hats(count(text));

// n words, the first given, each drawn from the hat of the one before, from the seed start.
function babble(first, n, start) {
  return [first];
}

console.log(babble('the', 12, 1).join(' '));
```
```javascript tests
{
  const pairs = new Set();
  for (let i = 0; i + 1 < text.length; i++) pairs.add(`${text[i]} ${text[i + 1]}`);
  check('twelve words from the seed 1', () => babble('the', 12, 1).join(' '), 'the cat sat the rat sat the rat ran the cat sat');
  check('six from rat and the seed 2', () => babble('rat', 6, 2).join(' '), 'rat sat the cat sat the');
  check('one word is only the first', () => babble('sat', 1, 5), ['sat']);
  check('every pair of words was in the text', () => {
    const said = babble('cat', 200, 9);
    return said.length === 200 && said.every((one, i) => i === 0 || pairs.has(`${said[i - 1]} ${one}`));
  });
  check('the same seed gives the same words', () => babble('the', 20, 4).join() === babble('the', 20, 4).join());
}
```
```done
This is a language model writing, each word given the last. The large ones look back over thousands of words, and draw in just this way.
```
```javascript answer
const text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split(' ');
const words = ['the', 'cat', 'rat', 'sat', 'ran'];

function count(text) {
  const counts = words.map(() => words.map(() => 0));
  for (let i = 0; i + 1 < text.length; i++) {
    counts[words.indexOf(text[i])][words.indexOf(text[i + 1])] += 1;
  }
  return counts;
}

function hats(counts) {
  return counts.map((row) => {
    let sum = 0;
    for (const one of row) {
      sum += one;
    }
    if (sum === 0) return row.map(() => 1 / row.length);
    return row.map((one) => one / sum);
  });
}

words.push('mat');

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

const given = hats(count(text));

function babble(first, n, start) {
  seed = start;
  const said = [first];
  while (said.length < n) {
    const row = given[words.indexOf(said[said.length - 1])];
    said.push(words[pick(row, random())]);
  }
  return said;
}
```

# The other way round
## Given the next word
After `rat` came `sat` once and `ran` once. So the chance of `sat`, given that `rat` came last, is 0.5.

Now turn it round. `sat` has come: what is the chance that the word before it was `rat`? The program prints the counts you need. Decide, then run.

It is another question, and it has another answer. For the first you divide by the sum of a **row**: everything that came after `rat`. For the second you divide by the sum of a **column**: everything that `sat` came after.

The chance of one thing given another is not the chance of the other given the one. Taking them for the same is among the commonest mistakes made with chances.

![The counts of what follows what, with the row of rat and the column of sat shaded](figures/rowcol.svg)

**In practice.** A medical test can find nearly everybody who is ill, and still be wrong about most of those it marks. That happens where the illness is rare, and healthy people marked by mistake outnumber the ill. Overlooking that is called the base rate fallacy.

> **Try it.** Write `before(counts)`: the table with each column divided by its sum.

```javascript start before.js
const text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split(' ');
const words = ['the', 'cat', 'rat', 'sat', 'ran'];

function count(text) {
  const counts = words.map(() => words.map(() => 0));
  for (let i = 0; i + 1 < text.length; i++) {
    counts[words.indexOf(text[i])][words.indexOf(text[i + 1])] += 1;
  }
  return counts;
}

function hats(counts) {
  return counts.map((row) => {
    let sum = 0;
    for (const one of row) {
      sum += one;
    }
    return row.map((one) => one / sum);
  });
}

// before(counts)[a][b]: the chance that the word at place a came last,
// given that the word at place b came next. Each column adds up to 1.
// A word that never came next would have no answer: 0 divided by 0. Here every word does.
function before(counts) {
  return counts.map((row) => row.map(() => 0));
}

const counts = count(text);
const rat = words.indexOf('rat');
const sat = words.indexOf('sat');
for (let a = 0; a < words.length; a++) {
  console.log('sat came after', words[a].padEnd(4), counts[a][sat], 'times');
}
console.log('sat, given that rat came last:', hats(counts)[rat][sat].toFixed(3));
console.log('rat, given that sat came next:', before(counts)[rat][sat].toFixed(3));
console.log('@grid given-the-last-word', JSON.stringify(hats(counts)));
console.log('@grid given-the-next-word', JSON.stringify(before(counts)));
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('rat, given that sat came next', () => rounded(before(count(text))[2][3]), 0.25);
  check('the table of this text', () => rounded(before(count(text))), [
    [0, 1, 1, 0, 0],
    [0, 0, 0, 0.75, 0.5],
    [0, 0, 0, 0.25, 0.5],
    [0.6, 0, 0, 0, 0],
    [0.4, 0, 0, 0, 0],
  ]);
  check('a table of two words', () => rounded(before([[1, 3], [2, 2]])), [[0.3333, 0.6], [0.6667, 0.4]]);
  check('every column adds up to 1', () => {
    const table = before([[5, 1, 2], [1, 1, 1], [4, 8, 3]]);
    return rounded([0, 1, 2].map((b) => table[0][b] + table[1][b] + table[2][b]));
  }, [1, 1, 1]);
  check('the counts are left as they were', () => {
    const table = [[1, 3], [2, 2]];
    before(table);
    return table;
  }, [[1, 3], [2, 2]]);
}
```
```done
One time in two against one time in four, from the same count of 1. Always ask which way round a chance is given.
```
```javascript answer
const text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split(' ');
const words = ['the', 'cat', 'rat', 'sat', 'ran'];

function count(text) {
  const counts = words.map(() => words.map(() => 0));
  for (let i = 0; i + 1 < text.length; i++) {
    counts[words.indexOf(text[i])][words.indexOf(text[i + 1])] += 1;
  }
  return counts;
}

function hats(counts) {
  return counts.map((row) => {
    let sum = 0;
    for (const one of row) {
      sum += one;
    }
    return row.map((one) => one / sum);
  });
}

function before(counts) {
  const sums = counts[0].map(() => 0);
  for (const row of counts) {
    for (let b = 0; b < row.length; b++) {
      sums[b] += row[b];
    }
  }
  return counts.map((row) => row.map((one, b) => one / sums[b]));
}

const counts = count(text);
const rat = words.indexOf('rat');
const sat = words.indexOf('sat');
for (let a = 0; a < words.length; a++) {
  console.log('sat came after', words[a].padEnd(4), counts[a][sat], 'times');
}
console.log('sat, given that rat came last:', hats(counts)[rat][sat].toFixed(3));
console.log('rat, given that sat came next:', before(counts)[rat][sat].toFixed(3));
console.log('@grid given-the-last-word', JSON.stringify(hats(counts)));
console.log('@grid given-the-next-word', JSON.stringify(before(counts)));
```

## Turn it round with Bayes' rule
A model keeps only the hats: the next word, given the last. Can it still answer the question turned round? It can, if it also knows how often each word comes last.

Of all that came before `sat`, how much was `rat`? Take the chance of `rat` coming last, times the chance of `sat` after it. Then divide by the same, added up for every word that could have come last. That is **Bayes' rule**.

> **Then.** Write `lastShares(counts)` and `turned(a, b)` from `hats` and `lastShares` alone, and hold it against `before`.

```javascript start bayes.js on
// How often each word came last, as a share of all the times a word came last.
function lastShares(counts) {
  return counts.map(() => 0);
}

// The chance that the word at place a came last, given that the word at place b came next.
function turned(a, b) {
  return hats(counts)[a][b];
}

console.log('rat, given that sat came next, by Bayes\' rule:', turned(rat, sat).toFixed(3));
console.log('and by counting a column:                    ', before(counts)[rat][sat].toFixed(3));
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('how often each word came last', () => rounded(lastShares(count(text))), [0.3529, 0.2353, 0.1176, 0.1765, 0.1176]);
  check('rat, given that sat came next', () => rounded(turned(rat, sat)), 0.25);
  check('every cell agrees with before', () => {
    const want = before(count(text));
    return words.every((_, a) => words.every((__, b) => Math.abs(turned(a, b) - want[a][b]) < 1e-9));
  });
}
```
```done
The same 0.25, by another road. Bayes' rule turns a chance round, and needs one thing more to do it: how common each answer was to begin with.
```
```javascript answer
const text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split(' ');
const words = ['the', 'cat', 'rat', 'sat', 'ran'];

function count(text) {
  const counts = words.map(() => words.map(() => 0));
  for (let i = 0; i + 1 < text.length; i++) {
    counts[words.indexOf(text[i])][words.indexOf(text[i + 1])] += 1;
  }
  return counts;
}

function hats(counts) {
  return counts.map((row) => {
    let sum = 0;
    for (const one of row) {
      sum += one;
    }
    return row.map((one) => one / sum);
  });
}

function before(counts) {
  const sums = counts[0].map(() => 0);
  for (const row of counts) {
    for (let b = 0; b < row.length; b++) {
      sums[b] += row[b];
    }
  }
  return counts.map((row) => row.map((one, b) => one / sums[b]));
}

const counts = count(text);
const rat = words.indexOf('rat');
const sat = words.indexOf('sat');

function lastShares(counts) {
  const sums = counts.map((row) => row.reduce((sum, one) => sum + one, 0));
  const all = sums.reduce((sum, one) => sum + one, 0);
  return sums.map((one) => one / all);
}

function turned(a, b) {
  const given = hats(counts);
  const shares = lastShares(counts);
  let all = 0;
  for (let other = 0; other < words.length; other++) {
    all += shares[other] * given[other][b];
  }
  return (shares[a] * given[a][b]) / all;
}
```

# The chance of a sentence
## Multiply along it
How likely is `the cat sat`, once `the` has come? Go along it. `cat` given `the` has the chance 4/6. `sat` given `cat` has 3/4. Both must happen, so multiply: 0.5.

That is the rule for any text. Its chance is the chance of each word given what came before it, all multiplied together.

The rule is exact where each chance is given **everything** before it. This table looks back one word only. That is a choice of this small model, and not the rule. A real language model looks at all the words so far.

A longer text never gets a larger chance: each further word multiplies it by a number from 0 to 1. The last part of this course turns that product into a sum.

| Times the cat sat | Its chance | Its logarithm |
|---:|---:|---:|
| 1 | 0.5 | -0.693 |
| 2 | 0.25 | -1.386 |
| 3 | 0.125 | -2.079 |
| 4 | 0.0625 | -2.773 |
| 5 | 0.03125 | -3.466 |
| 6 | 0.015625 | -4.159 |
| 7 | 0.0078125 | -4.852 |
| 8 | 0.00390625 | -5.545 |

**In practice.** A translation program looks for a whole sentence with a high chance. Taking the likeliest word at each step can miss it, since a less likely word may lead to a likelier sentence. Beam search keeps several beginnings, and goes on with the best.

> **Try it.** Write `chanceOf(sentence)`: the chances along it, multiplied.

```javascript start sentence.js
const text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split(' ');
const words = ['the', 'cat', 'rat', 'sat', 'ran'];

function count(text) {
  const counts = words.map(() => words.map(() => 0));
  for (let i = 0; i + 1 < text.length; i++) {
    counts[words.indexOf(text[i])][words.indexOf(text[i + 1])] += 1;
  }
  return counts;
}

function hats(counts) {
  return counts.map((row) => {
    let sum = 0;
    for (const one of row) {
      sum += one;
    }
    return row.map((one) => one / sum);
  });
}

// given[a][b]: the chance of the word at place b, given that the word at place a came last.
const given = hats(count(text));

// The chance of the words of a sentence after its first, each given the one before it.
// Ask it only for the five words of the text: given a word it never saw, the table has no answer.
function chanceOf(sentence) {
  return 1;
}

const tried = [
  'the cat sat', 'the cat sat the', 'the rat ran', 'the cat sat the cat sat', 'the cat cat',
];
for (const said of tried) {
  console.log(said.padEnd(24), chanceOf(said.split(' ')).toFixed(4));
}
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  const of = (said) => rounded(chanceOf(said.split(' ')));
  check('the cat sat: 4/6 times 3/4', () => of('the cat sat'), 0.5);
  check('the rat ran: 2/6 times 1/2', () => of('the rat ran'), 0.1667);
  check('a sentence that begins elsewhere: cat sat the rat', () => of('cat sat the rat'), 0.25);
  check('one word more, sure to come, leaves the chance as it was', () => of('the cat sat the'), 0.5);
  check('a longer one has a smaller chance', () => of('the cat sat the cat sat'), 0.25);
  check('what never followed has the chance 0', () => of('the cat cat'), 0);
  check('one word alone: nothing to multiply', () => of('sat'), 1);
}
```
```done
A model that writes does this backwards: it draws each word from the hat of what came before, and the chance of what it wrote is this product.
```
```javascript answer
const text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split(' ');
const words = ['the', 'cat', 'rat', 'sat', 'ran'];

function count(text) {
  const counts = words.map(() => words.map(() => 0));
  for (let i = 0; i + 1 < text.length; i++) {
    counts[words.indexOf(text[i])][words.indexOf(text[i + 1])] += 1;
  }
  return counts;
}

function hats(counts) {
  return counts.map((row) => {
    let sum = 0;
    for (const one of row) {
      sum += one;
    }
    return row.map((one) => one / sum);
  });
}

const given = hats(count(text));

function chanceOf(sentence) {
  let chance = 1;
  for (let i = 0; i + 1 < sentence.length; i++) {
    chance *= given[words.indexOf(sentence[i])][words.indexOf(sentence[i + 1])];
  }
  return chance;
}

const tried = [
  'the cat sat', 'the cat sat the', 'the rat ran', 'the cat sat the cat sat', 'the cat cat',
];
for (const said of tried) {
  console.log(said.padEnd(24), chanceOf(said.split(' ')).toFixed(4));
}
```

## Too small to hold
Each word multiplies the chance by a number below 1, so a long text has a tiny one. This sentence is `the cat sat` 2000 times over, and its chance is 0.5 to the power 2000. A computer holds no number that small, and rounds it to 0.

The way out is the logarithm. It turns a product into a sum: the logarithm of `a · b` is the logarithm of `a` plus that of `b`. A sum of nearly 6000 logarithms is a plain number.

> **Then.** Write `logChanceOf(sentence)`: the logarithms of the chances along it, added up, with no product made.

```javascript start logs.js on
// The same sentence, 2000 times over.
const long = [];
for (let i = 0; i < 2000; i++) {
  long.push('the', 'cat', 'sat');
}

// The logarithm of the chance of a sentence, with Math.log.
function logChanceOf(sentence) {
  return Math.log(chanceOf(sentence));
}

console.log('the chance of the long one:', chanceOf(long));
console.log('its logarithm:             ', logChanceOf(long));
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('the cat sat: the logarithm of 0.5', () => rounded(logChanceOf('the cat sat'.split(' '))), -0.6931);
  check('the rat ran', () => rounded(logChanceOf('the rat ran'.split(' '))), rounded(Math.log(1 / 6)));
  check('one word alone: the logarithm of 1', () => rounded(logChanceOf(['sat'])), 0);
  check('the long one, where the product is 0', () => rounded(logChanceOf(long)), -1386.2944);
  check('what never followed is still impossible', () => rounded(logChanceOf('the cat cat'.split(' '))), '-Infinity');
}
```
```done
-1386.29, where the product said 0 and its logarithm minus Infinity. Models work with the logarithms of their chances for this reason, and the loss in the last part of this course is one.
```
```javascript answer
const text = 'the cat sat the cat ran the rat sat the cat sat the rat ran the cat sat'.split(' ');
const words = ['the', 'cat', 'rat', 'sat', 'ran'];

function count(text) {
  const counts = words.map(() => words.map(() => 0));
  for (let i = 0; i + 1 < text.length; i++) {
    counts[words.indexOf(text[i])][words.indexOf(text[i + 1])] += 1;
  }
  return counts;
}

function hats(counts) {
  return counts.map((row) => {
    let sum = 0;
    for (const one of row) {
      sum += one;
    }
    return row.map((one) => one / sum);
  });
}

const given = hats(count(text));

function chanceOf(sentence) {
  let chance = 1;
  for (let i = 0; i + 1 < sentence.length; i++) {
    chance *= given[words.indexOf(sentence[i])][words.indexOf(sentence[i + 1])];
  }
  return chance;
}

const long = [];
for (let i = 0; i < 2000; i++) {
  long.push('the', 'cat', 'sat');
}

function logChanceOf(sentence) {
  let sum = 0;
  for (let i = 0; i + 1 < sentence.length; i++) {
    sum += Math.log(given[words.indexOf(sentence[i])][words.indexOf(sentence[i + 1])]);
  }
  return sum;
}
```

# Letters in place of words
## Nothing to begin from
A text is a row of letters too, and this part holds for letters as for words. A space counts as a letter.

Count what follows what in `text`, and write:

- `after(a, b)`: the chance that `b` comes next, given that `a` came last.
- `before(a, b)`: the chance that `a` came last, given that `b` came next.
- `chanceOf(word)`: the chance of the letters of `word` after its first, each given the one before it.

`text[i]` is the letter at place `i`, and `text.length` how many there are.

Given a letter that is not in the text, such as `z`, the table has no answer: 0 divided by 0. The tests ask only for letters that are there.

Is `h` after `t` as likely as `t` before `h`? Decide, then run.

**In practice.** Which letters follow which differs from one language to another. Language identification can compare a text's letters with tables made from known languages, to guess which one it is in. A very short text has few letters to count, so the guess is less sure.

> **Try it.** Write the three.

```javascript start letters.js
const text = 'the cat sat on the mat and the rat sat on the hat that the cat had '
  + 'then the rat ran and the cat ran after the rat to the tin of tea ';

function after(a, b) {
}

function before(a, b) {
}

function chanceOf(word) {
}

console.log('h, given that t came last:', after('t', 'h'));
console.log('t, given that h came next:', before('t', 'h'));
console.log('the, once t has come:     ', chanceOf('the'));
```
```javascript tests
{
  const rounded = (one) => (Array.isArray(one) ? one.map(rounded)
    : Number.isFinite(one) ? Math.round(one * 10000) / 10000 : String(one));
  check('h after t: 11 of the 26 times that t came last', () => rounded(after('t', 'h')), 0.4231);
  check('t before h: 11 of the 13 times that h came next', () => rounded(before('t', 'h')), 0.8462);
  check('a space after t', () => rounded(after('t', ' ')), 0.4231);
  check('t after a space', () => rounded(after(' ', 't')), 0.4063);
  check('a space before t', () => rounded(before(' ', 't')), 0.52);
  check('what never followed: t after t', () => rounded(after('t', 't')), 0);
  check('the, once t has come', () => rounded(chanceOf('the')), 0.3254);
  check('cat, once c has come', () => rounded(chanceOf('cat')), 0.6111);
  check('one letter alone: nothing to multiply', () => rounded(chanceOf('t')), 1);
}
```
```done
11 of the 26 `t` are followed by `h`, and 11 of the 13 `h` come after `t`: 0.42 one way and 0.85 the other. Ask for `after('z', 'o')` and the computer most likely says `NaN`, not a number: no `z` was ever seen, so there is nothing to divide by. A table of letters like this is the first model in the course Language models.
```
```javascript answer
const text = 'the cat sat on the mat and the rat sat on the hat that the cat had '
  + 'then the rat ran and the cat ran after the rat to the tin of tea ';

// How many times a letter and the one after it pass a test.
function times(test) {
  let n = 0;
  for (let i = 0; i + 1 < text.length; i++) {
    if (test(text[i], text[i + 1])) n += 1;
  }
  return n;
}

function after(a, b) {
  return times((last, next) => last === a && next === b) / times((last) => last === a);
}

function before(a, b) {
  return times((last, next) => last === a && next === b) / times((last, next) => next === b);
}

function chanceOf(word) {
  let chance = 1;
  for (let i = 0; i + 1 < word.length; i++) {
    chance *= after(word[i], word[i + 1]);
  }
  return chance;
}

console.log('h, given that t came last:', after('t', 'h'));
console.log('t, given that h came next:', before('t', 'h'));
console.log('the, once t has come:     ', chanceOf('the'));
```

## Always the likeliest
Instead of drawing, a writer could always take the likeliest next letter. That sounds safer than chance. Decide what it writes from `t`, then run.

Where two letters come after one as often as each other, take the one met first in the text.

> **Then.** Write `likeliest(a)`, and `greedy(first, n)`: `n` letters in all, each the likeliest after the one before.

```javascript start greedy.js on
// The letter that most often came after a; of two as often, the one met first in the text.
function likeliest(a) {
}

// n letters, the first given, each the likeliest after the one before.
function greedy(first, n) {
}

console.log(JSON.stringify(greedy('t', 20)));
```
```javascript tests
{
  check('after t, h and a space tie, and h was met first', () => likeliest('t'), 'h');
  check('after h', () => likeliest('h'), 'e');
  check('after a space', () => likeliest(' '), 't');
  check('after a', () => likeliest('a'), 't');
  check('twenty letters from t', () => greedy('t', 20), 'the the the the the ');
  check('twelve from c', () => greedy('c', 12), 'cathe the th');
  check('one letter is only the first', () => greedy('o', 1), 'o');
}
```
```done
the the the: once it comes back to a letter it has written, it goes round the same loop for ever. That is why models draw their words by chance: one that always takes the likeliest word tends to say the same thing over and over.
```
```javascript answer
const text = 'the cat sat on the mat and the rat sat on the hat that the cat had '
  + 'then the rat ran and the cat ran after the rat to the tin of tea ';

function times(test) {
  let n = 0;
  for (let i = 0; i + 1 < text.length; i++) {
    if (test(text[i], text[i + 1])) n += 1;
  }
  return n;
}

function after(a, b) {
  return times((last, next) => last === a && next === b) / times((last) => last === a);
}

function before(a, b) {
  return times((last, next) => last === a && next === b) / times((last, next) => next === b);
}

function chanceOf(word) {
  let chance = 1;
  for (let i = 0; i + 1 < word.length; i++) {
    chance *= after(word[i], word[i + 1]);
  }
  return chance;
}

function likeliest(a) {
  let best = null;
  let most = 0;
  for (let i = 0; i + 1 < text.length; i++) {
    if (text[i] !== a) continue;
    const next = text[i + 1];
    const n = times((last, one) => last === a && one === next);
    if (n > most) {
      best = next;
      most = n;
    }
  }
  return best;
}

function greedy(first, n) {
  let said = first;
  while (said.length < n) {
    said += likeliest(said[said.length - 1]);
  }
  return said;
}
```

## Round and round
Always the likeliest letter is a walk round a loop. From `t` it goes to `h`, then `e`, then a space, and a space leads back to `t`.

```diagram
across
title: Always taking the likeliest next letter, from t: a loop it never leaves
t(t):::0 --> h(h):::1
h --> e(e):::2
e --> space(a space):::3
space -- back to t --> t
```
