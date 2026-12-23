workspace: tokens | Tokenizers
project: tokens3 | 3 · What a model sees

# A word it cannot spell
A language model is never shown `strawberry`. It is shown the numbers of its pieces, here two of them. A number is only a name. Nothing in 259 says there is an `r` in it, as a house number does not say who lives there.

So ask a model how many `r` are in the word, and it cannot look. It has to know by heart what each piece spells, from texts where somebody happened to spell it out. Few texts do. That is why a model miscounts letters.

`countLetter` begins where the model stands: it looks among the pieces for the letter, and in `strawberry` finds none. A tokenizer can do better, because it holds the joins.

> **Try it.** Make `countLetter` right: count the letter in what each piece spells, which `spell(piece)` gives.

```js start spell.js
const SPACE = 32;
const LESSON = [
  'a strawberry is a red berry.',
  'a blueberry is a blue berry.',
  'a blackberry is a black berry.',
  'straw is dry.',
].join(' ');
const JOINS = learn(LESSON, 16);

// How often a letter is in a word, when all there is of the word is its pieces.
// spell(piece) gives the text of one piece.
function countLetter(row, letter) {
  let count = 0;
  for (const piece of row) {
    if (piece === letter.charCodeAt(0)) count += 1;
  }
  return count;
}

const words = ['strawberry', 'blueberry', 'raspberry'];
for (const word of words) {
  const row = encode(word);
  console.log(word, 'is', row.join(' '), 'which spell', row.map(spell).join('|'));
  const there = word.split('r').length - 1;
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
  return new TextDecoder().decode(new Uint8Array(row));
}

// The text of one piece.
function spell(piece) {
  return decode([piece]);
}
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
  check('three r in strawberry', () => countLetter(encode('strawberry'), 'r'), 3);
  check('two in blueberry, both in one piece', () => countLetter(encode('blueberry'), 'r'), 2);
  check('three in raspberry, one of them a piece of its own', () => countLetter(encode('raspberry'), 'r'), 3);
  check('one b in strawberry', () => countLetter(encode('strawberry'), 'b'), 1);
  check('no z in it', () => countLetter(encode('strawberry'), 'z'), 0);
  check('three a in banana, which is all single bytes', () => countLetter(encode('banana'), 'a'), 3);
  check('over several words', () => countLetter(encode('a red berry and a blue berry'), 'e'), 4);
  check('a full stop is counted as a full stop', () => countLetter(encode('a red berry.'), '.'), 1);
}
```
```done
Three, and it took the joins to see it. Put `raspberry` in the lesson text three times and run it again: a word that comes often gets a piece of its own.
```
```js answer
const SPACE = 32;
const LESSON = [
  'a strawberry is a red berry.',
  'a blueberry is a blue berry.',
  'a blackberry is a black berry.',
  'straw is dry.',
].join(' ');
const JOINS = learn(LESSON, 16);

function countLetter(row, letter) {
  let count = 0;
  for (const piece of row) {
    for (const one of spell(piece)) {
      if (one === letter) count += 1;
    }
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
  return new TextDecoder().decode(new Uint8Array(row));
}

function spell(piece) {
  return decode([piece]);
}
```

# A number in pieces
To a tokenizer a number is text, and digits are joined as letters are: those that often came together. In the lesson text `2000` came again and again, so it is one piece. `2001` never came, and is cut into `200` and `1`.

So the cuts fall anywhere. A person adds two numbers by lining them up from the right: ones under ones, tens under tens. A model gets pieces of uneven width. The piece `20` means twenty in `120` and two thousand in `2024`, and nothing in the piece says which.

A model has to learn its sums piece by piece from examples, and it slips on long numbers and on rare ones.

> **Try it.** Write `cuts(n)`: `encode` the number as text and `spell` each piece, so that `cuts(2001)` is `['200', '1']`.

```js start number.js
const SPACE = 32;
const LESSON = [
  'in 2000 the town had 2000 homes.',
  'by 2010 it had 12000 people.',
  'in 2020 a home cost 200000.',
  'in 2024 it cost 2000 more.',
].join(' ');
const JOINS = learn(LESSON, 12);

// A number as the texts of its pieces. It begins as a person reads it: all in one.
// encode(text) gives the row of pieces of a text, and spell(piece) the text of one piece.
function cuts(n) {
  return [String(n)];
}

for (const n of [2000, 2001, 2020, 2024, 120, 12000, 1999]) {
  console.log(n, 'is read as', cuts(n).join(' | '));
}
for (let year = 1995; year <= 2025; year++) {
  console.log('@line pieces-in-each-year', year, cuts(year).length);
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
  return new TextDecoder().decode(new Uint8Array(row));
}

// The text of one piece.
function spell(piece) {
  return decode([piece]);
}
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
  const pieces = (text) => encode(text).map((piece) => decode([piece]));
  check('a number that came often is one piece', () => cuts(2000), pieces('2000'));
  check('one that never came is cut', () => cuts(2001), pieces('2001'));
  check('the same piece twice', () => cuts(2020), pieces('2020'));
  check('a piece and two digits', () => cuts(2024), pieces('2024'));
  check('digits that were never joined', () => cuts(1999), pieces('1999'));
  check('a long one', () => cuts(120002000), pieces('120002000'));
  check('nothing of the number is lost', () => [1999, 2001, 2024, 31337].map((n) => cuts(n).join('')), ['1999', '2001', '2024', '31337']);
}
```
```done
Years side by side are one piece, two, three or four. That is one reason why a model does better with a calculator than with a long sum in its head.
```
```js answer
const SPACE = 32;
const LESSON = [
  'in 2000 the town had 2000 homes.',
  'by 2010 it had 12000 people.',
  'in 2020 a home cost 200000.',
  'in 2024 it cost 2000 more.',
].join(' ');
const JOINS = learn(LESSON, 12);

function cuts(n) {
  return encode(String(n)).map(spell);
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
  return new TextDecoder().decode(new Uint8Array(row));
}

function spell(piece) {
  return decode([piece]);
}
```

# Spaces and capitals count
To a person `the`, `The` and `THE` are one word. To a tokenizer they are different bytes: `t` is 116 and `T` is 84. Different bytes make different pieces.

The lesson text has `the` in small letters many times, so that is one piece. `The` never came, and falls apart into three. A model has to learn each form apart, and then learn that they mean the same.

A space is a byte too. One space too many is one piece more, and the model reads something it has seldom read.

`sameWord` begins where the model stands: it compares the numbers, and says that `the` and `The` have nothing in common.

> **Try it.** Make `sameWord` right: compare what the two rows decode to, in small letters and without the spaces at their ends.

```js start spaces.js
const SPACE = 32;
const LESSON = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
const JOINS = learn(LESSON, 7);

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
  return new TextDecoder().decode(new Uint8Array(row));
}

// The text of one piece.
function spell(piece) {
  return decode([piece]);
}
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
  const same = (one, other) => sameWord(encode(one), encode(other));
  check('a word is itself', () => same('the', 'the'));
  check('with a capital it is the same word', () => same('the', 'The'));
  check('and all in capitals', () => same('cat', 'CAT'));
  check('a space before it changes nothing', () => same('the', ' the'));
  check('nor one after it', () => same('hat ', 'hat'));
  check('another word is another word', () => same('the', 'then'), false);
  check('also one with as many pieces', () => same('cat', 'sat'), false);
  check('a space in the middle is kept', () => same('a cat', 'acat'), false);
  check('a word it never learned', () => same('Dog', 'dog'));
}
```
```done
A real tokenizer glues a space to the front of the word after it, so ` the` and `the` are two different pieces there. And what it costs to use a model is counted in these pieces, its tokens.
```
```js answer
const SPACE = 32;
const LESSON = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
const JOINS = learn(LESSON, 7);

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
  return new TextDecoder().decode(new Uint8Array(row));
}

function spell(piece) {
  return decode([piece]);
}
```
