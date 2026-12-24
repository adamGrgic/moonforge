workspace: tokens | Tokenizers
project: tokens3 | 3 · What a model sees
joins: lm | Language models

# A word it cannot spell
## A number is only a name
This part trains on new texts, so the numbers mean new things: piece 259 was `cat` in part 2, and here it is `berry`.

A language model is never shown `strawberry`. It is shown the numbers of its pieces, here two of them. A number is only a name. Nothing in 259 says there is an `r` in it.

So a model cannot look at the letters of a word. What each piece spells it has to learn, from texts where somebody happened to spell it out. That can make counting letters harder.

```diagram
across
title: What a model is given of three words: numbers, each the name of a piece, and nothing in a number of its letters
straw[strawberry]:::0 --> s266(266: straw):::1
straw --> b259(259: berry):::2
blue[blueberry]:::0 --> b268(268: blue):::3
blue --> b259
rasp[raspberry]:::0 --> r(r, a, s, p: a byte each):::7
rasp --> b259
```

`countLetter` begins where a model stands: it looks among the pieces for the letter. How many `r` will it find in `strawberry`? Decide, then run.

**In practice.** This is one reason chat models have miscounted the letters in a word. Asked to spell the word out first, letter by letter, they often do better, since each letter then stands in a piece of its own.

> **Try it.** Make `countLetter` right: `decode` the row into its text, and count the letter there.

```js start spell.js
const SPACE = 32;
const TRAINING = [
  'a strawberry is a red berry.',
  'a blueberry is a blue berry.',
  'a blackberry is a black berry.',
  'straw is dry.',
].join(' ');
const JOINS = learn(TRAINING, 16);

// How often a letter is in a word, when all there is of the word is its row of pieces.
// decode(row) gives the text of a row.
function countLetter(row, letter) {
  let count = 0;
  for (const piece of row) {
    // charCodeAt(0) is the number of the letter, where it is one byte.
    if (piece === letter.charCodeAt(0)) count += 1;
  }
  return count;
}

const words = ['strawberry', 'blueberry', 'raspberry'];
for (const word of words) {
  const row = encode(word);
  const there = word.split('r').length - 1;
  console.log(word, 'is', row.join(' '), 'which spell', row.map(spell).join('|'));
  console.log('   r in the word:', there, ' r counted:', countLetter(row, 'r'));
}
console.log('@bars pieces-in-each-word', JSON.stringify(words.map((word) => encode(word).length)));

// The tokenizer of parts 1 and 2, whole. There is nothing to change below here.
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

function commonest(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    const found = row[i] === a && row[i + 1] === b;
    out.push(found ? id : row[i]);
    i += found ? 2 : 1;
  }
  return out;
}

function learn(text, howMany) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(countPairs(row));
    if (pair === null) break;
    row = join(row, pair[0], pair[1], 256 + n);
    joins.push(pair);
  }
  return joins;
}

function encode(text) {
  let row = bytesOf(text);
  JOINS.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}

function decode(row) {
  for (let k = JOINS.length - 1; k >= 0; k--) {
    row = row.flatMap((piece) => (piece === 256 + k ? JOINS[k] : [piece]));
  }
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(row));
}

// The text of one piece.
function spell(piece) {
  return decode([piece]);
}
```
```js tests
{
  check('three r in strawberry', () => countLetter(encode('strawberry'), 'r'), 3);
  check('two in blueberry', () => countLetter(encode('blueberry'), 'r'), 2);
  check('three in raspberry', () => countLetter(encode('raspberry'), 'r'), 3);
  check('one b in strawberry', () => countLetter(encode('strawberry'), 'b'), 1);
  check('no z in it', () => countLetter(encode('strawberry'), 'z'), 0);
  check('three a in banana', () => countLetter(encode('banana'), 'a'), 3);
  check('over several words', () => countLetter(encode('a red berry and a blue berry'), 'e'), 4);
  check('a full stop is counted as a full stop', () => countLetter(encode('a red berry.'), '.'), 1);
  check('a capital is another letter', () => countLetter(encode('A strawberry'), 'a'), 1);
  check('one é in café, though it is two pieces', () => countLetter(encode('café'), 'é'), 1);
  check('and no e in it', () => countLetter(encode('café'), 'e'), 0);
  check('é is not à, though their first bytes are the same', () => countLetter(encode('éà'), 'é'), 1);
  check('two faces, of four pieces each', () => countLetter(encode('a 🙂 and a 🙂'), '🙂'), 2);
  check('one face is not another', () => countLetter(encode('a 🙂 and a 🙃'), '🙂'), 1);
}
```
```done
None, and there are three: it took the joins to see them. Put a sentence with `raspberry` in `TRAINING` three times and run it again: a word that comes often is cut into fewer pieces.
```
```js answer
const SPACE = 32;
const TRAINING = [
  'a strawberry is a red berry.',
  'a blueberry is a blue berry.',
  'a blackberry is a black berry.',
  'straw is dry.',
].join(' ');
const JOINS = learn(TRAINING, 16);

function countLetter(row, letter) {
  let count = 0;
  for (const one of decode(row)) {
    if (one === letter) count += 1;
  }
  return count;
}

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

function commonest(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    const found = row[i] === a && row[i + 1] === b;
    out.push(found ? id : row[i]);
    i += found ? 2 : 1;
  }
  return out;
}

function learn(text, howMany) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(countPairs(row));
    if (pair === null) break;
    row = join(row, pair[0], pair[1], 256 + n);
    joins.push(pair);
  }
  return joins;
}

function encode(text) {
  let row = bytesOf(text);
  JOINS.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}

function decode(row) {
  for (let k = JOINS.length - 1; k >= 0; k--) {
    row = row.flatMap((piece) => (piece === 256 + k ? JOINS[k] : [piece]));
  }
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(row));
}

function spell(piece) {
  return decode([piece]);
}
```

## Spell it out first
Chat models count letters better when they first write the word out, letter by letter, with spaces between. Why that helps can be seen here.

This tokenizer never joins a pair that holds a space. So in `s t r a w`, no letter can be joined to another: each one is a piece of its own, a single byte. Then even the count that only looks at pieces, as the start of this lesson did, comes out right.

> **Then.** Write `spelledOut(word)`, the letters of a word with a space between each two, and see `countSpelled`, which looks only at pieces, come out right.

```js start spelled.js on
// The letters of a word with a space between each two: 'cat' becomes 'c a t'.
// Array.from(word) is its letters, and list.join(' ') puts a space between them.
function spelledOut(word) {
  return word;
}

// How often a letter is in a word, looking only at the pieces of the word spelled out.
function countSpelled(word, letter) {
  let count = 0;
  for (const piece of encode(spelledOut(word))) {
    if (piece === letter.charCodeAt(0)) count += 1;
  }
  return count;
}

for (const word of ['strawberry', 'blueberry', 'raspberry']) {
  const row = encode(spelledOut(word));
  console.log(spelledOut(word), ' is', row.length, 'pieces');
  console.log('   and r is counted', countSpelled(word, 'r'), 'times');
}
```
```js tests
{
  check('cat', () => spelledOut('cat'), 'c a t');
  check('one letter', () => spelledOut('a'), 'a');
  check('every letter a piece of its own', () => encode(spelledOut('strawberry')).length, 19);
  check('three r in strawberry, by the pieces alone', () => countSpelled('strawberry', 'r'), 3);
  check('two in blueberry', () => countSpelled('blueberry', 'r'), 2);
  check('two b in blackberry', () => countSpelled('blackberry', 'b'), 2);
}
```
```done
Spelled out, no join can reach from one letter to the next, and the pieces are the letters. The model counts better because the word it counts has been cut otherwise.
```
```js answer
const SPACE = 32;
const TRAINING = [
  'a strawberry is a red berry.',
  'a blueberry is a blue berry.',
  'a blackberry is a black berry.',
  'straw is dry.',
].join(' ');
const JOINS = learn(TRAINING, 16);

function spelledOut(word) {
  return Array.from(word).join(' ');
}

function countSpelled(word, letter) {
  let count = 0;
  for (const piece of encode(spelledOut(word))) {
    if (piece === letter.charCodeAt(0)) count += 1;
  }
  return count;
}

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

function commonest(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    const found = row[i] === a && row[i + 1] === b;
    out.push(found ? id : row[i]);
    i += found ? 2 : 1;
  }
  return out;
}

function learn(text, howMany) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(countPairs(row));
    if (pair === null) break;
    row = join(row, pair[0], pair[1], 256 + n);
    joins.push(pair);
  }
  return joins;
}

function encode(text) {
  let row = bytesOf(text);
  JOINS.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}
```

# A number in pieces
## Digits joined as letters are
To a tokenizer a number is text, and digits are joined as letters are: those that often came together. In the training text `2000` came again and again, so it is one piece. `2001` never came, and is cut into `200` and `1`.

So the cuts fall anywhere. A person adds numbers by lining them up from the right: ones under ones, tens under tens. Here the pieces have different widths, and that can make lining up digits harder. The piece `20` means twenty in `120` and two thousand in `2024`, and nothing in the piece says which.

![Five numbers lined up from the right, ones under ones, and the pieces they are cut into: 2000 is one piece, 2001 is 200 and 1, 2024 is 20, 2 and 4, 12000 is 1 and 2000, and 120 is 1 and 20](figures/numbers.svg)

How will `2010` be cut? It came once in the training text. Put your guess in `GUESS`, then run.

**In practice.** Some tokenizers cut every number into single digits, or into groups of up to three, so that the cuts at least fall the same way each time. How numbers are cut has been found to affect how well a model does sums.

> **Try it.** Write `cuts(number)`: `encode` the number and `spell` each piece, so that `cuts('2001')` is `['200', '1']`.

```js start number.js
const SPACE = 32;
const TRAINING = [
  'in 2000 the town had 2000 homes.',
  'by 2010 it had 12000 people.',
  'in 2020 a home cost 200000.',
  'in 2024 it cost 2000 more.',
].join(' ');
const JOINS = learn(TRAINING, 12);

// How you think 2010 is cut, as the texts of its pieces. Change it before you run.
const GUESS = ['2010'];

// A number, given as text, as the texts of its pieces. It begins as a person reads it: whole.
// encode(text) gives the row of pieces of a text, and spell(piece) the text of one piece.
function cuts(number) {
  return [number];
}

for (const number of ['2000', '2001', '2020', '2024', '120', '12000', '1999', '002001']) {
  console.log(number, 'is read as', cuts(number).join(' | '));
}
console.log('2010: you said', GUESS.join(' | '), 'and cuts gives', cuts('2010').join(' | '));
for (let year = 1995; year <= 2025; year++) {
  console.log('@line pieces-in-each-year', year, cuts(String(year)).length);
}

// The tokenizer of parts 1 and 2, whole. There is nothing to change below here.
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

function commonest(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    const found = row[i] === a && row[i + 1] === b;
    out.push(found ? id : row[i]);
    i += found ? 2 : 1;
  }
  return out;
}

function learn(text, howMany) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(countPairs(row));
    if (pair === null) break;
    row = join(row, pair[0], pair[1], 256 + n);
    joins.push(pair);
  }
  return joins;
}

function encode(text) {
  let row = bytesOf(text);
  JOINS.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}

function decode(row) {
  for (let k = JOINS.length - 1; k >= 0; k--) {
    row = row.flatMap((piece) => (piece === 256 + k ? JOINS[k] : [piece]));
  }
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(row));
}

// The text of one piece.
function spell(piece) {
  return decode([piece]);
}
```
```js tests
{
  const pieces = (text) => encode(text).map((piece) => decode([piece]));
  check('with the training text as it came, 2000 is one piece', () => cuts('2000'), ['2000']);
  check('with the training text as it came, 2001 is 200 and 1', () => cuts('2001'), ['200', '1']);
  check('with the training text as it came, 2024 is 20, 2 and 4', () => cuts('2024'), ['20', '2', '4']);
  check('the same piece twice', () => cuts('2020'), pieces('2020'));
  check('digits that were never joined', () => cuts('1999'), pieces('1999'));
  check('zeros in front are kept', () => cuts('002001'), pieces('002001'));
  check('a long one', () => cuts('120002000'), pieces('120002000'));
  check('nothing of the number is lost', () => ['1999', '2001', '31337'].map((one) => cuts(one).join('')), ['1999', '2001', '31337']);
}
```
```done
`2010` is three pieces, and years side by side are one piece, two, three or four. For a long sum, a model does better with a calculator.
```
```js answer
const SPACE = 32;
const TRAINING = [
  'in 2000 the town had 2000 homes.',
  'by 2010 it had 12000 people.',
  'in 2020 a home cost 200000.',
  'in 2024 it cost 2000 more.',
].join(' ');
const JOINS = learn(TRAINING, 12);

function cuts(number) {
  return encode(number).map(spell);
}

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

function commonest(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    const found = row[i] === a && row[i + 1] === b;
    out.push(found ? id : row[i]);
    i += found ? 2 : 1;
  }
  return out;
}

function learn(text, howMany) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(countPairs(row));
    if (pair === null) break;
    row = join(row, pair[0], pair[1], 256 + n);
    joins.push(pair);
  }
  return joins;
}

function encode(text) {
  let row = bytesOf(text);
  JOINS.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}

function decode(row) {
  for (let k = JOINS.length - 1; k >= 0; k--) {
    row = row.flatMap((piece) => (piece === 256 + k ? JOINS[k] : [piece]));
  }
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(row));
}

function spell(piece) {
  return decode([piece]);
}
```

## Digits stay apart
One way out is a rule, as the space has one: never join a pair that holds a digit. The digits are the bytes from 48, which is `0`, to 57, which is `9`.

Then every number is cut into single digits, the same way each time, and the joins go to the words instead.

> **Then.** Write `countNoDigits(row)`: as `countPairs`, and it leaves out a pair that holds a digit too. Then the tokenizer is learned with it.

```js start digits.js on
// As countPairs, and a pair that holds a digit is left out too.
function countNoDigits(row) {
  return countPairs(row);
}

// learn, with the way of counting pairs given.
function learnWith(text, howMany, counted) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(counted(row));
    if (pair === null) break;
    row = join(row, pair[0], pair[1], 256 + n);
    joins.push(pair);
  }
  return joins;
}

const APART = learnWith(TRAINING, 12, countNoDigits);
const piecesOf = (text, joins) => {
  let row = bytesOf(text);
  joins.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row.length;
};
for (let year = 1995; year <= 2025; year++) {
  console.log('@line pieces-in-each-year/joined', year, cuts(String(year)).length);
  console.log('@line pieces-in-each-year/digits-apart', year, piecesOf(String(year), APART));
}
```
```js tests
{
  check('a pair of letters is counted', () => countNoDigits([97, 98]), { '97,98': 1 });
  check('a pair of digits is not', () => countNoDigits([50, 48, 48]), {});
  check('nor a letter by a digit', () => countNoDigits([97, 57, 98]), {});
  check('0 and 9 are digits', () => countNoDigits([48, 97, 57]), {});
  check('a pair with a space is still left out', () => countNoDigits([97, 32, 98]), {});
  check('signs are no digits', () => countNoDigits([47, 47, 58, 58]), { '47,47': 1, '47,58': 1, '58,58': 1 });
  check('every year is four pieces', () => [1999, 2000, 2001, 2024].map((one) => piecesOf(String(one), learnWith(TRAINING, 12, countNoDigits))), [4, 4, 4, 4]);
}
```
```done
Every year is four pieces now, and the line is flat. A model then sees the ones, tens and hundreds in the same places every time.
```
```js answer
const SPACE = 32;
const TRAINING = [
  'in 2000 the town had 2000 homes.',
  'by 2010 it had 12000 people.',
  'in 2020 a home cost 200000.',
  'in 2024 it cost 2000 more.',
].join(' ');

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

function countNoDigits(row) {
  const digit = (one) => one >= 48 && one <= 57;
  const counts = {};
  for (let i = 0; i + 1 < row.length; i++) {
    if (row[i] === SPACE || row[i + 1] === SPACE || digit(row[i]) || digit(row[i + 1])) continue;
    const pair = row[i] + ',' + row[i + 1];
    counts[pair] = (counts[pair] || 0) + 1;
  }
  return counts;
}

function commonest(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    const found = row[i] === a && row[i + 1] === b;
    out.push(found ? id : row[i]);
    i += found ? 2 : 1;
  }
  return out;
}

function learnWith(text, howMany, counted) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(counted(row));
    if (pair === null) break;
    row = join(row, pair[0], pair[1], 256 + n);
    joins.push(pair);
  }
  return joins;
}

const piecesOf = (text, joins) => {
  let row = bytesOf(text);
  joins.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row.length;
};
```

## What the rule costs
Keeping digits apart is not free. Each number is now as many pieces as it has digits, and the training text is full of numbers. But the twelve joins did not go away: they went to words.

So is the whole training text more pieces with the rule, or fewer? Say what you think in `MORE` first.

> **Then.** Write `textCost(counted)`: how many pieces the training text is, after twelve joins learned with that way of counting. Say in `MORE` whether the rule makes it more.

```js start rulecost.js on
// true or false: whether the training text is more pieces with digits apart.
const MORE = null;

// How many pieces the training text is, after twelve joins learned with counted.
function textCost(counted) {
  return 0;
}

console.log('bytes:', bytesOf(TRAINING).length);
console.log('digits joined:', textCost(countPairs));
console.log('digits apart:', textCost(countNoDigits));
```
```js tests
{
  check('digits joined', () => textCost(countPairs), 80);
  check('digits apart', () => textCost(countNoDigits), 92);
  check('with no pair counted, the bytes', () => textCost(() => ({})), 116);
  check('more or fewer', () => MORE, true);
}
```
```done
More: 92 pieces against 80. The words gained less than the numbers lost. Tokenizers that keep digits apart pay that, for sums that come out right more often.
```
```js answer
const SPACE = 32;
const TRAINING = [
  'in 2000 the town had 2000 homes.',
  'by 2010 it had 12000 people.',
  'in 2020 a home cost 200000.',
  'in 2024 it cost 2000 more.',
].join(' ');
const MORE = true;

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

function countNoDigits(row) {
  const digit = (one) => one >= 48 && one <= 57;
  const counts = {};
  for (let i = 0; i + 1 < row.length; i++) {
    if (row[i] === SPACE || row[i + 1] === SPACE || digit(row[i]) || digit(row[i + 1])) continue;
    const pair = row[i] + ',' + row[i + 1];
    counts[pair] = (counts[pair] || 0) + 1;
  }
  return counts;
}

function commonest(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    const found = row[i] === a && row[i + 1] === b;
    out.push(found ? id : row[i]);
    i += found ? 2 : 1;
  }
  return out;
}

function learnWith(text, howMany, counted) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(counted(row));
    if (pair === null) break;
    row = join(row, pair[0], pair[1], 256 + n);
    joins.push(pair);
  }
  return joins;
}

function textCost(counted) {
  let row = bytesOf(TRAINING);
  learnWith(TRAINING, 12, counted).forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row.length;
}
```

# Spaces and capitals count
## Different bytes, different pieces
To a person `the`, `The` and `THE` are one word. To a tokenizer they are different bytes: `t` is 116 and `T` is 84. Different bytes make different pieces.

The training text has `the` many times in small letters, and that is one piece. `The` never came. A model has to learn each form apart, and that they mean the same.

A space is a byte too, and this tokenizer keeps each as a piece of its own. Some tokenizers put the space before a word into the word's piece: then ` the` and `the` share nothing.

`sameWord` begins where a model stands: it compares the numbers. `the cat sat` is five pieces. How many is `The cat sat`? Decide, then run.

**In practice.** In many tokenizers a word and the same word after a space are different pieces, as are a word and its capitalised form. So `Hello` at the start of a text and ` Hello` in the middle are two different numbers to the model.

> **Try it.** Make `sameWord` right: compare what the two rows decode to, in small letters and without the spaces at their ends.

```js start spaces.js
const SPACE = 32;
const TRAINING = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
const JOINS = learn(TRAINING, 7);

// Whether two rows of pieces are the same word, whatever its capitals and the spaces around it.
// decode(row) gives the text of a row. text.trim() is the text without the spaces at its ends,
// and text.toLowerCase() is the text in small letters.
function sameWord(one, other) {
  return one.join() === other.join();
}

const texts = ['the cat sat', 'The cat sat', 'the  cat sat', 'THE CAT SAT'];
for (const text of texts) {
  const row = encode(text);
  console.log(JSON.stringify(text), 'is', row.length, 'pieces:', row.map(spell).join('|'));
}
console.log('@bars pieces-in-each-text', JSON.stringify(texts.map((text) => encode(text).length)));
for (const form of ['The', 'THE', ' the']) {
  const same = sameWord(encode('the'), encode(form));
  console.log('"the" and', JSON.stringify(form), same ? 'are' : 'are not', 'the same word');
}

// The tokenizer of parts 1 and 2, whole. There is nothing to change below here.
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

function commonest(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    const found = row[i] === a && row[i + 1] === b;
    out.push(found ? id : row[i]);
    i += found ? 2 : 1;
  }
  return out;
}

function learn(text, howMany) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(countPairs(row));
    if (pair === null) break;
    row = join(row, pair[0], pair[1], 256 + n);
    joins.push(pair);
  }
  return joins;
}

function encode(text) {
  let row = bytesOf(text);
  JOINS.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}

function decode(row) {
  for (let k = JOINS.length - 1; k >= 0; k--) {
    row = row.flatMap((piece) => (piece === 256 + k ? JOINS[k] : [piece]));
  }
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(row));
}

// The text of one piece.
function spell(piece) {
  return decode([piece]);
}
```
```js tests
{
  const same = (one, other) => sameWord(encode(one), encode(other));
  check('a word is itself', () => same('the', 'the'));
  check('with a capital it is the same word', () => same('the', 'The'));
  check('and all in capitals', () => same('cat', 'CAT'));
  check('a space before it changes nothing', () => same('the', ' the'));
  check('nor one after it', () => same('hat ', 'hat'));
  check('nor two on each side, and a capital', () => same('  The  ', 'the'));
  check('another word is another word', () => same('the', 'then'), false);
  check('also one with as many pieces', () => same('cat', 'sat'), false);
  check('and the end of a word is not the word', () => same('cat', 'at'), false);
  check('a space in the middle is kept', () => same('a cat', 'acat'), false);
  check('a word it never learned', () => same('Dog', 'dog'));
}
```
```done
One capital made five pieces seven, and one more space made them six. These counts are this tokenizer's own: another cuts the same text otherwise.
```
```js answer
const SPACE = 32;
const TRAINING = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
const JOINS = learn(TRAINING, 7);

function sameWord(one, other) {
  const plain = (row) => decode(row).trim().toLowerCase();
  return plain(one) === plain(other);
}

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

function commonest(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    const found = row[i] === a && row[i + 1] === b;
    out.push(found ? id : row[i]);
    i += found ? 2 : 1;
  }
  return out;
}

function learn(text, howMany) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(countPairs(row));
    if (pair === null) break;
    row = join(row, pair[0], pair[1], 256 + n);
    joins.push(pair);
  }
  return joins;
}

function encode(text) {
  let row = bytesOf(text);
  JOINS.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}

function decode(row) {
  for (let k = JOINS.length - 1; k >= 0; k--) {
    row = row.flatMap((piece) => (piece === 256 + k ? JOINS[k] : [piece]));
  }
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(row));
}

function spell(piece) {
  return decode([piece]);
}
```

## What a capital costs
A capital costs pieces, but not always. Where the rest of the word is still a piece the tokenizer knows, only the capital stands alone.

```diagram
title: One word, four ways, and the numbers the model is given for each: nothing in them says they are the same word
w1["the"]:::0 --> n1(258):::1
w2["The"]:::0 --> n2(84, 104, 101):::2
w3[" the", with its space]:::0 --> n3(32, 258):::3
w4["THE"]:::0 --> n4(84, 72, 69):::2
```

The training text has nine words: `the`, `cat`, `sat`, `on`, `mat`, `ate`, `rat`, `then` and `hat`. For how many of them does a capital at the front cost nothing more? Write what you think in `FREE` first.

> **Then.** Write `forms(word)`: how many pieces the word is in small letters, with a capital and all in capitals. Say in `FREE` for how many of the nine a capital costs nothing more.

```js start capitals.js on
// For how many of the nine words a capital at the front costs nothing more.
const FREE = null;

// How many pieces a word is: in small letters, with a capital at the front, and all in capitals.
// word[0].toUpperCase() + word.slice(1) is the word with a capital.
function forms(word) {
  return [0, 0, 0];
}

const WORDS = ['the', 'cat', 'sat', 'on', 'mat', 'ate', 'rat', 'then', 'hat'];
for (const word of WORDS) console.log(word, forms(word).join(' '));
const free = WORDS.filter((word) => forms(word)[1] === forms(word)[0]);
console.log('a capital costs nothing more for', free.length, 'of them, and you said', FREE);
```
```js tests
{
  const words = ['the', 'cat', 'sat', 'on', 'mat', 'ate', 'rat', 'then', 'hat'];
  check('the', () => forms('the'), [1, 3, 3]);
  check('then', () => forms('then'), [2, 4, 4]);
  check('mat', () => forms('mat'), [2, 2, 3]);
  check('on, where capitals are two pieces either way', () => forms('on'), [1, 2, 2]);
  check('a word it never saw', () => forms('dog'), [3, 3, 3]);
  check('for how many a capital is free', () => FREE, words.filter((word) => forms(word)[1] === forms(word)[0]).length);
  check('and that is three', () => FREE, 3);
}
```
```done
Three: `mat`, `rat` and `hat`, whose `at` is still a piece, so only the capital stands alone. For `the` a capital made one piece three. What is cheap is what was seen.
```
```js answer
const SPACE = 32;
const TRAINING = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
const JOINS = learn(TRAINING, 7);
const FREE = 3;

function forms(word) {
  return [word, word[0].toUpperCase() + word.slice(1), word.toUpperCase()].map((one) => encode(one).length);
}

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

function commonest(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    const found = row[i] === a && row[i + 1] === b;
    out.push(found ? id : row[i]);
    i += found ? 2 : 1;
  }
  return out;
}

function learn(text, howMany) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(countPairs(row));
    if (pair === null) break;
    row = join(row, pair[0], pair[1], 256 + n);
    joins.push(pair);
  }
  return joins;
}

function encode(text) {
  let row = bytesOf(text);
  JOINS.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}
```

# What a sentence costs
## Counting the cost
The last lab, and no program to finish. What it costs to use a model is counted in tokens, so it is worth knowing how many a text is before it is sent.

`wordCosts(text)` gives, for each word of a text, the word and how many pieces it is: `[['the', 1], ['2001', 2]]`. A word is what stands between spaces. Where two spaces stand in a row, or one at an end, there is no word.

Everything in this part bears on it. A word the tokenizer saw often is cheap. A rare word, a capital or a number that never came costs more.

Which word of `The strawberry cost 2001 in Raspberry town` will take the most pieces? Decide, then run.

**In practice.** A model reads only so many tokens. Costly words fill that room sooner.

> **Try it.** Write `wordCosts(text)`, with the tokenizer given and nothing else.

```js start costs.js
const SPACE = 32;
const TRAINING = [
  'the strawberry cost 2000 in 2020.',
  'the blueberry cost 2000 too.',
  'in 2024 the strawberry cost 2000 more than the blueberry.',
].join(' ');
const JOINS = learn(TRAINING, 21);
const SENTENCE = 'The strawberry cost 2001 in Raspberry town';

// For each word of a text, the word and how many pieces it is: [['the', 1], ['2001', 2]].
function wordCosts(text) {
  return [];
}

const costs = wordCosts(SENTENCE);
for (const [word, pieces] of costs) {
  console.log(word, 'is', pieces, pieces === 1 ? 'piece' : 'pieces');
}
console.log(JSON.stringify(SENTENCE), 'is', encode(SENTENCE).length, 'pieces, its spaces counted');
const heights = costs.map((one) => one[1]);
if (costs.length) console.log('@bars pieces-in-each-word', JSON.stringify(heights));

// The tokenizer of parts 1 and 2, whole. There is nothing to change below here.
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

function commonest(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    const found = row[i] === a && row[i + 1] === b;
    out.push(found ? id : row[i]);
    i += found ? 2 : 1;
  }
  return out;
}

function learn(text, howMany) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(countPairs(row));
    if (pair === null) break;
    row = join(row, pair[0], pair[1], 256 + n);
    joins.push(pair);
  }
  return joins;
}

function encode(text) {
  let row = bytesOf(text);
  JOINS.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}

function decode(row) {
  for (let k = JOINS.length - 1; k >= 0; k--) {
    row = row.flatMap((piece) => (piece === 256 + k ? JOINS[k] : [piece]));
  }
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(row));
}

// The text of one piece.
function spell(piece) {
  return decode([piece]);
}
```
```js tests
{
  const cost = (word) => [word, encode(word).length];
  const whole = [['The', 3], ['strawberry', 1], ['cost', 1], ['2001', 2], ['in', 1], ['Raspberry', 5], ['town', 4]];
  check('one word and its pieces', () => wordCosts('strawberry'), [cost('strawberry')]);
  check('each word of a text, in its order', () => wordCosts('the cost in 2020'), ['the', 'cost', 'in', '2020'].map(cost));
  check('a capital is counted as it stands', () => wordCosts('The the THE'), ['The', 'the', 'THE'].map(cost));
  check('a number is a word', () => wordCosts('2000 2001 31337'), ['2000', '2001', '31337'].map(cost));
  check('a full stop belongs to the word it stands by', () => wordCosts('in 2020.'), ['in', '2020.'].map(cost));
  check('a word that comes twice is given twice', () => wordCosts('the cost the cost'), ['the', 'cost', 'the', 'cost'].map(cost));
  check('a word it never saw, by its pieces and not its letters', () => wordCosts('café'), [['café', 5]]);
  check('two spaces in a row have no word between them', () => wordCosts('the  berry'), ['the', 'berry'].map(cost));
  check('nor has a space at either end', () => wordCosts(' the 2001  '), ['the', '2001'].map(cost));
  check('a text of spaces alone has no words', () => wordCosts('   '), []);
  check('nor has an empty text', () => wordCosts(''), []);
  check('with the training text as it came, the sentence', () => wordCosts('The strawberry cost 2001 in Raspberry town'), whole);
}
```
```done
`Raspberry`: rare, and with a capital. Each family of models has its own tokenizer, with a few pieces that no text can type, such as one that says the text has ended. Count with the tokenizer of the model you use.
```
```js answer
const SPACE = 32;
const TRAINING = [
  'the strawberry cost 2000 in 2020.',
  'the blueberry cost 2000 too.',
  'in 2024 the strawberry cost 2000 more than the blueberry.',
].join(' ');
const JOINS = learn(TRAINING, 21);

function wordCosts(text) {
  const costs = [];
  for (const word of text.split(' ')) {
    if (word !== '') costs.push([word, encode(word).length]);
  }
  return costs;
}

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

function commonest(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    const found = row[i] === a && row[i + 1] === b;
    out.push(found ? id : row[i]);
    i += found ? 2 : 1;
  }
  return out;
}

function learn(text, howMany) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(countPairs(row));
    if (pair === null) break;
    row = join(row, pair[0], pair[1], 256 + n);
    joins.push(pair);
  }
  return joins;
}

function encode(text) {
  let row = bytesOf(text);
  JOINS.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}

function decode(row) {
  for (let k = JOINS.length - 1; k >= 0; k--) {
    row = row.flatMap((piece) => (piece === 256 + k ? JOINS[k] : [piece]));
  }
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(row));
}

function spell(piece) {
  return decode([piece]);
}
```

## Fit it in the room
A model reads only so many pieces, and what is sent to it has to fit. Cut a text to fit, and cut it between words, so that none is sent in half.

What each word of the sentence costs, as the step before counted it:

| Word | Pieces |
|---|---:|
| The | 3 |
| strawberry | 1 |
| cost | 1 |
| 2001 | 2 |
| in | 1 |
| Raspberry | 5 |
| town | 4 |

Here the room is counted in pieces, spaces and all. The words are put back with one space between each two.

With room for 17 pieces, where will `The strawberry cost 2001 in Raspberry town` be cut? Decide, then run.

> **Then.** Write `fitIn(text, room)`: the longest beginning of whole words, one space between each two, whose pieces fit in `room`.

```js start room.js on
const SENTENCE = 'The strawberry cost 2001 in Raspberry town';

// The longest beginning of whole words, one space between each two, that fits in room pieces.
function fitIn(text, room) {
  return text;
}

for (const room of [2, 3, 9, 10, 17, 18, 30]) {
  const fitted = fitIn(SENTENCE, room);
  console.log('room for', room, ' ', JSON.stringify(fitted), 'is', encode(fitted).length, 'pieces');
}
```
```js tests
{
  const sentence = 'The strawberry cost 2001 in Raspberry town';
  check('no room for the first word', () => fitIn(sentence, 2), '');
  check('just the first', () => fitIn(sentence, 3), 'The');
  check('room for a space is no room for a word', () => fitIn(sentence, 4), 'The');
  check('a word is never cut', () => fitIn(sentence, 9), 'The strawberry cost');
  check('17 pieces', () => fitIn(sentence, 17), 'The strawberry cost 2001 in');
  check('and 18', () => fitIn(sentence, 18), 'The strawberry cost 2001 in Raspberry');
  check('room enough for all of it', () => fitIn(sentence, 30), sentence);
  check('one space between words, however many there were', () => fitIn('the  cost', 3), 'the cost');
  check('an empty text', () => fitIn('', 5), '');
  check('it always fits', () => [3, 5, 8, 11, 20].every((room) => encode(fitIn(sentence, room)).length <= room));
}
```
```done
At 17 it stops after `in`: `Raspberry` alone is 5 pieces and its space one more. Programs that send long texts to a model cut them so, or sum the start up, and count with the model's own tokenizer.
```
```js answer
const SPACE = 32;
const TRAINING = [
  'the strawberry cost 2000 in 2020.',
  'the blueberry cost 2000 too.',
  'in 2024 the strawberry cost 2000 more than the blueberry.',
].join(' ');
const JOINS = learn(TRAINING, 21);

function fitIn(text, room) {
  const words = text.split(' ').filter((word) => word !== '');
  let fitted = '';
  for (let n = 1; n <= words.length; n++) {
    const more = words.slice(0, n).join(' ');
    if (encode(more).length > room) break;
    fitted = more;
  }
  return fitted;
}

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

function commonest(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    const found = row[i] === a && row[i + 1] === b;
    out.push(found ? id : row[i]);
    i += found ? 2 : 1;
  }
  return out;
}

function learn(text, howMany) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(countPairs(row));
    if (pair === null) break;
    row = join(row, pair[0], pair[1], 256 + n);
    joins.push(pair);
  }
  return joins;
}

function encode(text) {
  let row = bytesOf(text);
  JOINS.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}
```
