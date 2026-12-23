workspace: probml | Probability for ML
project: probml2 | 2 · A hat for each last word
joins: prob | Probability and statistics

# After the last word
In a text, what comes next depends on what came last. In the text below, after `the` comes `cat` or `rat`, never `the`.

So count. A table has a row for each last word and a column for each next. In the row of `the`, `cat` stands 4 times, `rat` 2.

Divide each number by the sum of its row, and the row is a hat: after `the`, `cat` has the chance 4/6 and `rat` 2/6. Every row adds up to 1.

Such a chance is said with **given**: the chance of `cat`, given that `the` came last. Its other name is conditional probability. A language model gives no other kind.

A word that nothing followed has no hat: 0 divided by 0 has no answer. Here every word is followed.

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

# The other way round
After `rat` came `sat` once and `ran` once. So the chance of `sat`, given that `rat` came last, is 0.5.

Now turn it round. `sat` has come: what is the chance that the word before it was `rat`? The program prints the counts you need. Decide, then run.

It is another question, and it has another answer. For the first you divide by the sum of a **row**: everything that came after `rat`. For the second you divide by the sum of a **column**: everything that `sat` came after.

The chance of one thing given another is not the chance of the other given the one. Taking them for the same is among the commonest mistakes made with chances.

A model gives the first kind: the next word, given the last.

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

# The chance of a sentence
How likely is `the cat sat`, once `the` has come? Go along it. `cat` given `the` has the chance 4/6. `sat` given `cat` has 3/4. Both must happen, so multiply: 0.5.

That is the rule for any text. Its chance is the chance of each word given what came before it, all multiplied together.

The rule is exact where each chance is given **everything** before it. This table looks back one word only. That is a choice of this small model, and not the rule. A real language model looks at all the words so far.

A longer text never gets a larger chance: each further word multiplies it by a number from 0 to 1. The last part of this course turns that product into a sum.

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

# Letters in place of words
A text is a row of letters too, and this part holds for letters as for words. A space counts as a letter.

Nothing is written for you. Count what follows what in `text`, and write:

- `after(a, b)`: the chance that `b` comes next, given that `a` came last.
- `before(a, b)`: the chance that `a` came last, given that `b` came next.
- `chanceOf(word)`: the chance of the letters of `word` after its first, each given the one before it.

`text[i]` is the letter at place `i`, and `text.length` how many there are.

Given a letter that is not in the text, such as `z`, the table has no answer: 0 divided by 0. The tests ask only for letters that are there.

Is `h` after `t` as likely as `t` before `h`? Decide, then run.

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
