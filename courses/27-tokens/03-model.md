workspace: tokens | Tokenizers
project: tokens3 | 3 · What a model sees
joins: lm | Language models

# A word it cannot spell
This part trains on new texts, so the numbers mean new things: piece 259 was `cat` in part 2, and here it is `berry`.

A language model is never shown `strawberry`. It is shown the numbers of its pieces, here two of them. A number is only a name. Nothing in 259 says there is an `r` in it, as a house number does not say who lives there.

So a model cannot look at the letters of a word. What each piece spells it has to learn, from texts where somebody happened to spell it out. That can make counting letters harder.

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

# A number in pieces
To a tokenizer a number is text, and digits are joined as letters are: those that often came together. In the training text `2000` came again and again, so it is one piece. `2001` never came, and is cut into `200` and `1`.

So the cuts fall anywhere. A person adds two numbers by lining them up from the right: ones under ones, tens under tens. Here the pieces have different widths, and that can make lining up digits harder. The piece `20` means twenty in `120` and two thousand in `2024`, and nothing in the piece says which.

Other tokenizers cut numbers in other ways.

How will `2010` be cut? It came once in the training text. Write what you think in `GUESS`. Decide, then run.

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

# Spaces and capitals count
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

# What a sentence costs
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
