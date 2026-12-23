workspace: tokens | Tokenizers
project: tokens1 | 1 · Bytes first

# Text as bytes
A language model is a program that writes text. It never sees a letter: text reaches it as numbers. This course builds what makes those numbers, which is called a **tokenizer**, and then shows what a model gets wrong because of it.

It begins with **bytes**. A byte is a whole number from 0 to 255, and a computer keeps every text as a row of them.

A plain letter takes one byte: `a` is 97, and a space is 32. The world has far more letters than 256, so the others take two bytes or more.

The program prints a text and its bytes. Count them: 17 letters, spaces and signs, and 18 bytes. One letter took two.

> **Try it.** Write `bytesIn(letter)`, how many bytes one letter takes: `bytesOf` gives the bytes of any text.

```js start bytes.js
const TEXT = 'The café is open.';

// The bytes of a text, as a list of numbers.
function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
}

// How many bytes one letter takes.
function bytesIn(letter) {
  return 1;
}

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
  const check = (says, got, want = true) => {
    let gave;
    try {
      gave = JSON.stringify(typeof got === 'function' ? got() : got);
    } catch (wrong) {
      console.log(`@no ${says}: ${wrong}`.replace(/\s+/g, ' ').slice(0, 400));
      return;
    }
    const no = `@no ${says}. It gave ${gave}, and should give ${JSON.stringify(want)}`;
    console.log(gave === JSON.stringify(want) ? `@ok ${says}` : no.replace(/\s+/g, ' ').slice(0, 400));
  };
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
Put `€` and `🙂` in the text: three bytes and four. The rule that says which bytes a letter takes is called UTF-8.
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
A text is a long row of bytes, and the longer the row, the more work for a model. To make the row shorter, look first for what comes again and again.

Take two bytes that stand side by side: a **pair**. In `the` the pairs are `th` and `he`: each byte with the one after it.

Some pairs come often. In English, `th` is everywhere. A pair that comes often is worth a number of its own, and the next lab gives it one.

The program goes along the row. It names each pair by its two bytes with a comma between: `116,104` is `th`. A pair with a space in it is left out, so that nothing is counted across two words.

> **Try it.** Finish `countPairs`: add one to `counts[pair]` for each pair that comes.

```js start pairs.js
const TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
const SPACE = 32;

function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
}

// How often each pair of neighbours comes: { '116,104': 7, ... }
function countPairs(row) {
  const counts = {};
  for (let i = 0; i + 1 < row.length; i++) {
    if (row[i] === SPACE || row[i + 1] === SPACE) continue;
    const pair = row[i] + ',' + row[i + 1];
    // Add one to counts[pair]. The first time, it is not there yet.
  }
  return counts;
}

// A pair as the two letters it stands for.
function lettersOf(pair) {
  return new TextDecoder().decode(new Uint8Array(pair.split(',').map(Number)));
}

const counts = countPairs(bytesOf(TEXT));
const pairs = Object.keys(counts).sort((one, other) => counts[other] - counts[one]);
const top = pairs.slice(0, 7);
console.log(pairs.length, 'different pairs, and the commonest of them:');
for (const pair of top) console.log(lettersOf(pair), ' ', pair, ' ', counts[pair], 'times');
const heights = top.map((pair) => counts[pair]);
if (top.length) console.log('@bars the-commonest-pairs', JSON.stringify(heights));
```
```js tests
{
  const check = (says, got, want = true) => {
    let gave;
    try {
      gave = JSON.stringify(typeof got === 'function' ? got() : got);
    } catch (wrong) {
      console.log(`@no ${says}: ${wrong}`.replace(/\s+/g, ' ').slice(0, 400));
      return;
    }
    const no = `@no ${says}. It gave ${gave}, and should give ${JSON.stringify(want)}`;
    console.log(gave === JSON.stringify(want) ? `@ok ${says}` : no.replace(/\s+/g, ' ').slice(0, 400));
  };
  const lesson = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
  check('each pair is counted', () => countPairs([1, 2, 3]), { '1,2': 1, '2,3': 1 });
  check('one that comes again is counted again', () => countPairs([1, 2, 1, 2, 1]), { '1,2': 2, '2,1': 2 });
  check('three alike are two pairs', () => countPairs([7, 7, 7]), { '7,7': 2 });
  check('a pair with a space in it is left out', () => countPairs([1, 32, 2, 3]), { '2,3': 1 });
  check('th comes 7 times in the text', () => countPairs(bytesOf(lesson))['116,104'], 7);
  check('and at comes 9 times', () => countPairs(bytesOf(lesson))['97,116'], 9);
}
```
```done
`at` comes 9 times, more than any other pair. It is the first to be joined.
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
The commonest pair of the text is `at`: it comes 9 times. Give it a number of its own.

Bytes end at 255, so the first free number is 256. Wherever 97 is followed by 116, which is `a` and then `t`, put 256 in place of the two. The row gets 9 shorter and nothing is lost, as long as you remember that 256 means `at`.

The things in the row are now called **pieces**: most are still single bytes, and one is two bytes that were joined.

Go from left to right, and use no piece twice. In `7 7 7`, joining `7 7` gives the new piece, and then one 7 that is left.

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

// The pair that comes most often, as its two numbers. Of equals, the first that was found.
function commonest(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best === null ? null : best.split(',').map(Number);
}

// A new row, with id wherever a was followed by b.
function join(row, a, b, id) {
  const out = [];
  let i = 0;
  while (i < row.length) {
    // Where a is here and b is next, put id and step over both.
    out.push(row[i]);
    i += 1;
  }
  return out;
}

const bytes = bytesOf(TEXT);
const [a, b] = commonest(countPairs(bytes));
const row = join(bytes, a, b, 256);
const letters = new TextDecoder().decode(new Uint8Array([a, b]));
console.log('the commonest pair is', a, 'and', b, 'which is', letters);
console.log(row.join(' '));
console.log(bytes.length, 'bytes before,', row.length, 'pieces after');
console.log('@bars before-and-after', JSON.stringify([bytes.length, row.length]));
```
```js tests
{
  const check = (says, got, want = true) => {
    let gave;
    try {
      gave = JSON.stringify(typeof got === 'function' ? got() : got);
    } catch (wrong) {
      console.log(`@no ${says}: ${wrong}`.replace(/\s+/g, ' ').slice(0, 400));
      return;
    }
    const no = `@no ${says}. It gave ${gave}, and should give ${JSON.stringify(want)}`;
    console.log(gave === JSON.stringify(want) ? `@ok ${says}` : no.replace(/\s+/g, ' ').slice(0, 400));
  };
  const lesson = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
  check('a pair becomes one piece', () => join([1, 2, 3], 1, 2, 9), [9, 3]);
  check('every time it comes', () => join([1, 2, 1, 2, 3], 1, 2, 9), [9, 9, 3]);
  check('also at the end of the row', () => join([3, 1, 2], 1, 2, 9), [3, 9]);
  check('what is left at the end stays', () => join([1, 2, 1], 1, 2, 9), [9, 1]);
  check('no piece is used twice', () => join([7, 7, 7], 7, 7, 9), [9, 7]);
  check('b and then a is another pair', () => join([2, 1, 3], 1, 2, 9), [2, 1, 3]);
  check('they have to be neighbours', () => join([1, 3, 2], 1, 2, 9), [1, 3, 2]);
  check('11 is not 1, and 23 is not 2', () => join([11, 2, 1, 23], 1, 2, 9), [11, 2, 1, 23]);
  check('the text is 9 shorter', () => join(bytesOf(lesson), 97, 116, 256).length, 64);
  const given = [1, 2, 3];
  check('the row it was given stays as it was', () => (join(given, 1, 2, 9), given), [1, 2, 3]);
}
```
```done
73 bytes are 64 pieces now, and the text is all still there. The next part does this again and again.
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
