workspace: tokens | Tokenizers
project: tokens1 | 1 · Bytes first
joins: lm | Language models

# Text as bytes
A language model is a program that writes text. It never sees a letter: text reaches it as numbers. This course builds what makes those numbers, a **tokenizer**. What it hands a model is part of why models stumble on spelling and sums.

It begins with **bytes**. A byte is a whole number from 0 to 255, and a computer keeps every text as a row of them. The usual rule for which bytes stand for which letter is called **UTF-8**.

A plain letter takes one byte: `a` is 97, and a space is 32. There are far more letters than 256, so the others take two bytes or more.

The text below is 17 letters, spaces and signs. How many bytes will it be? Decide, then run.

**In practice.** UTF-8 is the most widely used text encoding on the web. Many tokenizers start from its bytes, so that any text at all, in any script, can be turned into numbers.

> **Try it.** Write `bytesIn(letter)`, how many bytes one letter takes: `bytesOf` gives the bytes of any text.

```js start bytes.js
// How to read this, if JavaScript is new to you:
//   const gives a name to something that stays as it is, and let to something that changes.
//   function makes a piece of program with a name. What it is given stands in the brackets,
//   and return hands back what it made. (one) => bytesIn(one) is a small one without a name.
//   for (const letter of letters) goes through a list, one thing at a time.
//   console.log prints what it is given. What follows // on a line is for you to read.
const TEXT = 'The café is open.';

// The bytes of a text in UTF-8, as a list of numbers. TextEncoder comes with every browser.
function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
}

// How many bytes one letter takes.
function bytesIn(letter) {
  return 1;
}

// The text cut into its letters. (A few signs are several put together: they are cut apart.)
const letters = Array.from(TEXT);
console.log(TEXT);
console.log(bytesOf(TEXT).join(' '));
console.log(letters.length, 'letters, spaces and signs in', bytesOf(TEXT).length, 'bytes');

let counted = 0;
for (const letter of letters) {
  counted += bytesIn(letter);
  if (bytesIn(letter) > 1) console.log(letter, 'takes', bytesIn(letter));
}
console.log('bytesIn counts', counted, 'bytes');
console.log('@bars bytes-in-each-letter', JSON.stringify(letters.map((one) => bytesIn(one))));
```
```js tests
{
  check('a plain letter takes one byte', () => bytesIn('a'), 1);
  check('and so does a space', () => bytesIn(' '), 1);
  check('é takes two', () => bytesIn('é'), 2);
  check('ß takes two as well', () => bytesIn('ß'), 2);
  check('and so does я', () => bytesIn('я'), 2);
  check('ह takes three', () => bytesIn('ह'), 3);
  check('€ takes three', () => bytesIn('€'), 3);
  check('a smiling face takes four', () => bytesIn('🙂'), 4);
}
```
```done
18 bytes for 17: `é` took two. Put `€` and `🙂` in the text, and they take three bytes and four.
```
```js answer
const TEXT = 'The café is open.';

function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
}

function bytesIn(letter) {
  return bytesOf(letter).length;
}
```

# Count the pairs
A text is a long row of bytes, and a longer row is more work for a model. To shorten it, look first for what comes again and again.

Take two bytes that stand side by side: a **pair**. In `the` the pairs are `th` and `he`: each byte with the one after it.

A pair that comes often is worth a number of its own: the next lab gives it one. In English, `th` is everywhere.

The program names each pair by its two bytes with a comma between: `116,104` is `th`. It leaves out a pair with a space in it, so that no pair spans two words. That is this tokenizer's choice, and others choose otherwise.

Which pair will come most often in this text? Decide, then run.

**In practice.** Many tokenizers first split text into words, numbers and spaces, much as this one keeps pairs from spanning a space. Only pairs within one part are then counted.

> **Try it.** Finish `countPairs`: add one to `counts[pair]` for each pair that comes.

```js start pairs.js
const TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
const SPACE = 32;

function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
}

// How often each pair of neighbours comes: { '116,104': 7, ... }
function countPairs(row) {
  // An empty table. counts[name] is what the table keeps under a name.
  const counts = {};
  for (let i = 0; i + 1 < row.length; i++) {
    // A pair with a space in it is left out: continue goes on to the next i.
    // === asks whether two things are the same, and || means or.
    if (row[i] === SPACE || row[i + 1] === SPACE) continue;
    const pair = row[i] + ',' + row[i + 1];
    // Add one to counts[pair]. The first time, nothing is there yet:
    // (counts[pair] || 0) is what is there, or 0 where nothing is.
  }
  return counts;
}

// A pair as the two letters it stands for.
function lettersOf(pair) {
  const bytes = pair.split(',').map(Number);
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(bytes));
}

const counts = countPairs(bytesOf(TEXT));
// The pairs, the commonest first.
const pairs = Object.keys(counts).sort((one, other) => counts[other] - counts[one]);
const top = pairs.slice(0, 7);
console.log(pairs.length, 'different pairs, and the commonest of them:');
for (const pair of top) console.log(lettersOf(pair), ' ', pair, ' ', counts[pair], 'times');
const heights = top.map((pair) => counts[pair]);
if (top.length) console.log('@bars the-commonest-pairs', JSON.stringify(heights));
```
```js tests
{
  const text = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
  check('each pair is counted', () => countPairs([1, 2, 3]), { '1,2': 1, '2,3': 1 });
  check('one that comes again is counted again', () => countPairs([1, 2, 1, 2, 1]), { '1,2': 2, '2,1': 2 });
  check('three alike are two pairs', () => countPairs([7, 7, 7]), { '7,7': 2 });
  check('a pair with a space in it is left out', () => countPairs([1, 32, 2, 3]), { '2,3': 1 });
  check('one byte has no pair', () => countPairs([5]), {});
  check('th comes 7 times in the text', () => countPairs(bytesOf(text))['116,104'], 7);
  check('and at comes 9 times', () => countPairs(bytesOf(text))['97,116'], 9);
}
```
```done
`at` comes 9 times, more than `th` or any other pair. It is the first to get a number of its own.
```
```js answer
const TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
const SPACE = 32;

function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
}

function countPairs(row) {
  const counts = {};
  for (let i = 0; i + 1 < row.length; i++) {
    if (row[i] === SPACE || row[i + 1] === SPACE) continue;
    const pair = row[i] + ',' + row[i + 1];
    counts[pair] = (counts[pair] || 0) + 1;
  }
  return counts;
}
```

# Join the commonest pair
The commonest pair is `at`: it comes 9 times. Give it a number of its own.

Bytes end at 255, so the first free number is 256. Wherever 97 is followed by 116, `a` and then `t`, put 256 for the two. Nothing is lost while 256 is known to mean `at`. This is a **join**, which other texts call a **merge**.

What the row holds are now **pieces**: most are single bytes still, and one stands for two. A model's pieces are called **tokens**.

Go from left to right and use no piece twice: joining `7 7` in `7 7 7` gives the new piece and one 7 left.

How long will the row of 73 be after the join? Decide, then run.

**In practice.** The tokenizers of many language models are built by repeating this join, often tens of thousands of times. Each join adds one piece to the vocabulary: the full list of pieces a model knows.

> **Try it.** Finish `join`: where `a` is here and `b` is next, put `id` and step over both.

```js start join.js
const TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
const SPACE = 32;

function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
}

function countPairs(row) {
  const counts = {};
  for (let i = 0; i + 1 < row.length; i++) {
    if (row[i] === SPACE || row[i + 1] === SPACE) continue;
    const pair = row[i] + ',' + row[i + 1];
    counts[pair] = (counts[pair] || 0) + 1;
  }
  return counts;
}

// The pair that comes most often, as its two numbers, or null where there is no pair.
// Of pairs that come equally often, it is the one that came first in the row.
function commonest(counts) {
  // null stands for nothing yet. for (const pair in counts) goes through the names in the table.
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

// A new row, with id wherever a was followed by b. The row it is given stays as it was.
function join(row, a, b, id) {
  const out = [];
  let i = 0;
  // while goes round as long as what stands in its brackets is so. && means and.
  while (i < row.length) {
    // Where a is here and b is next, put id and step over both.
    out.push(row[i]);
    i += 1;
  }
  return out;
}

const bytes = bytesOf(TEXT);
// [a, b] takes the two numbers of the pair apart, and gives each a name.
const [a, b] = commonest(countPairs(bytes));
const row = join(bytes, a, b, 256);
const letters = new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array([a, b]));
console.log('the commonest pair is', a, 'and', b, 'which is', letters);
console.log(row.join(' '));
console.log(bytes.length, 'bytes before,', row.length, 'pieces after');
console.log('@bars before-and-after', JSON.stringify([bytes.length, row.length]));
```
```js tests
{
  const text = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
  check('a pair becomes one piece', () => join([1, 2, 3], 1, 2, 9), [9, 3]);
  check('every time it comes', () => join([1, 2, 1, 2, 3], 1, 2, 9), [9, 9, 3]);
  check('also at the end of the row', () => join([3, 1, 2], 1, 2, 9), [3, 9]);
  check('what is left at the end stays', () => join([1, 2, 1], 1, 2, 9), [9, 1]);
  check('no piece is used twice', () => join([7, 7, 7], 7, 7, 9), [9, 7]);
  check('b and then a is another pair', () => join([2, 1, 3], 1, 2, 9), [2, 1, 3]);
  check('they have to be neighbours', () => join([1, 3, 2], 1, 2, 9), [1, 3, 2]);
  check('11 is not 1, and 23 is not 2', () => join([11, 2, 1, 23], 1, 2, 9), [11, 2, 1, 23]);
  check('the text is 9 shorter', () => join(bytesOf(text), 97, 116, 256).length, 64);
  const given = [1, 2, 3];
  check('the row it was given stays as it was', () => (join(given, 1, 2, 9), given), [1, 2, 3]);
}
```
```done
73 bytes are 64 pieces now, and the text is all still there. The next lab is yours alone: one whole round.
```
```js answer
const TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';

function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
}

function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    if (row[i] === a && row[i + 1] === b) {
      out.push(id);
      i += 2;
    } else {
      out.push(row[i]);
      i += 1;
    }
  }
  return out;
}
```

# One whole round
This lab gives you no program to finish. All of this part goes into one function, and you write it whole. Look back if you must, but write it yourself: that shows what you know.

`oneRound(text)` does one round on a text. It takes the bytes, counts the pairs, finds the commonest, joins it into piece 256 all along the row, and gives back the new row.

The rules are the ones you have met. A pair with a space in it is not counted. Of pairs that come equally often, the one that came first in the row is taken. No piece is used twice. Where there is no pair at all, the bytes come back as they are.

`ééé` is three letters. How many pieces will its row be after one round? Decide, then run.

**In practice.** Byte pair encoding began as a way to compress data, by this same rule: put a new symbol in place of the commonest pair. Language models took it up later to cut text into pieces.

> **Try it.** Write `oneRound(text)`, with `bytesOf` given and nothing else.

```js start round.js
const TEXTS = ['the cat sat on the mat. the cat ate the rat.', 'ééé', 'a b c'];
// A space is byte 32.
const SPACE = 32;

// The bytes of a text, as a list of numbers.
function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
}

// One round: the bytes of the text, with its commonest pair joined into piece 256.
function oneRound(text) {
  return [];
}

for (const text of TEXTS) {
  const row = oneRound(text);
  console.log(text);
  console.log('  ', bytesOf(text).length, 'bytes, and after one round', row.length, 'pieces');
  console.log('  ', row.join(' '));
  console.log('@bars bytes-then-pieces', JSON.stringify([bytesOf(text).length, row.length]));
}
```
```js tests
{
  const sentence = [116, 104, 101, 32, 99, 256, 32, 115, 256, 32, 111, 110, 32, 116, 104, 101, 32, 109, 256];
  const apart = [120, 32, 121, 32, 120, 32, 121, 32, 120, 32, 121, 32, 256];
  check('the commonest pair becomes piece 256', () => oneRound('aaab'), [256, 97, 98]);
  check('all along the row', () => oneRound('abcabcab'), [256, 99, 256, 99, 256]);
  check('no piece is used twice', () => oneRound('aaaa'), [256, 256]);
  check('and one may be left over', () => oneRound('aaa'), [256, 97]);
  check('a pair with a space in it is not counted', () => oneRound('x y x y x y zz'), apart);
  check('three alike are two pairs, as before', () => oneRound('bcbc aaaa'), [98, 99, 98, 99, 32, 256, 256]);
  check('spaces stay where they were, also at the ends', () => oneRound(' ab  ab '), [32, 256, 32, 32, 256, 32]);
  check('a space after a letter of two bytes', () => oneRound('é ab ab'), [195, 169, 32, 256, 32, 256]);
  check('of pairs that come equally often, the one that came first', () => oneRound('abcd'), [256, 99, 100]);
  check('the first in the row, not the lowest bytes', () => oneRound('dcba'), [256, 98, 97]);
  check('of two pairs that come twice, the one that came first', () => oneRound('abcdcd ab'), [256, 99, 100, 99, 100, 32, 256]);
  check('with no pair at all, the bytes as they are', () => oneRound('a b c'), [97, 32, 98, 32, 99]);
  check('one letter is its bytes', () => oneRound('a'), [97]);
  check('an empty text is an empty row', () => oneRound(''), []);
  check('a letter of two bytes is a pair itself', () => oneRound('ééé'), [256, 256, 256]);
  check('a whole sentence', () => oneRound('the cat sat on the mat'), sentence);
}
```
```done
Three: each `é` was a pair of bytes, and became a piece. One round, and all of it yours. The next part does round after round.
```
```js answer
const SPACE = 32;

function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
}

function oneRound(text) {
  const row = bytesOf(text);
  const counts = {};
  for (let i = 0; i + 1 < row.length; i++) {
    if (row[i] === SPACE || row[i + 1] === SPACE) continue;
    const pair = row[i] + ',' + row[i + 1];
    counts[pair] = (counts[pair] || 0) + 1;
  }
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  if (best === null) return row;
  const [a, b] = best.split(',').map(Number);
  const out = [];
  let i = 0;
  while (i < row.length) {
    if (row[i] === a && row[i + 1] === b) {
      out.push(256);
      i += 2;
    } else {
      out.push(row[i]);
      i += 1;
    }
  }
  return out;
}
```
