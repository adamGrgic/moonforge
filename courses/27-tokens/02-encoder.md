workspace: tokens | Tokenizers
project: tokens2 | 2 · A small encoder
joins: lm | Language models

# Learn the joins
One join made the row shorter. Do it again, on the new row.

A joined piece counts like any other. Once `th` is piece 257, the pair `257,101` is `th` and then `e`. Where that is now the commonest, it becomes piece 258, `the`. So pieces grow.

Each round is the same: count the pairs, take the commonest, join it into the next free number, and write the join down. Of equally common pairs, the one that came first is taken.

The list of joins, in order, is all that is kept: it is the tokenizer. Making it is called training, on a **training text**. This way of training is **byte pair encoding**.

Will any piece hold a full stop? Decide, then run.

**In practice.** A tokenizer is trained once, before the model, and then kept fixed. The model learns a row of numbers for each piece, so the two belong together: a model is used with the tokenizer it was trained with.

> **Try it.** Fill in the loop of `learn`: join the pair along the row, and keep it in `joins`.

```js start learn.js
const TRAINING = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
const SPACE = 32;

// The joins learned from a text, in their order. Join number n makes piece 256 + n.
function learn(text, howMany) {
  let row = bytesOf(text);
  const joins = [];
  for (let n = 0; n < howMany; n++) {
    const pair = commonest(countPairs(row));
    if (pair === null) break;
    // Join the pair into piece 256 + n. join gives a new row: keep it in row.
    // Then keep the pair in joins. Its two numbers are pair[0] and pair[1].
  }
  return joins;
}

const joins = learn(TRAINING, 7);
// What each piece spells, as bytes: to show the pieces.
const spelt = {};
for (let byte = 0; byte < 256; byte++) spelt[byte] = [byte];
let row = bytesOf(TRAINING);
console.log('@line pieces-in-the-row 0', row.length);
// forEach goes through the joins: [a, b] is a join's two numbers, and n is its place in the list.
joins.forEach(([a, b], n) => {
  spelt[256 + n] = spelt[a].concat(spelt[b]);
  row = join(row, a, b, 256 + n);
  console.log(256 + n, 'is', a, 'and', b, 'which spell', textOf(spelt[256 + n]));
  console.log('@line pieces-in-the-row', n + 1, row.length);
});
console.log(row.length, 'pieces:', row.map((piece) => textOf(spelt[piece])).join('|'));

// Bytes as the text they are. ignoreBOM keeps every byte, also a mark some files begin with.
function textOf(bytes) {
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(bytes));
}

// What the first part built, as it was. There is nothing to change below here.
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

// found ? id : row[i] is id where found is true, and row[i] where it is not.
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
```
```js tests
{
  const text = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
  const seven = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];
  check('one round keeps the commonest pair', () => learn('aaab', 1), [[97, 97]]);
  check('as many joins as were asked for', () => learn('abababab', 1).length, 1);
  check('a piece that was joined is joined again', () => learn('abababab', 2), [[97, 98], [256, 256]]);
  check('each join makes the next free number', () => learn('abab cdcd abab', 3), [[97, 98], [256, 256], [99, 100]]);
  check('it stops where no pair is left', () => learn('ab', 5), [[97, 98]]);
  check('the seven joins of the text', () => learn(text, 7), seven);
}
```
```done
Seven joins, and 73 bytes are 40 pieces. One of them is `at.`, full stop and all: a piece need not be a word. A real tokenizer does much the same on a great deal of text, and learns tens of thousands of joins.
```
```js answer
const SPACE = 32;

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
```

# Text into pieces
Training is done once. After it the tokenizer is only its list of joins, and with the list any text can be cut into pieces, also one it never saw.

To **encode** a text, take its bytes and do every join of the list on them, in the order the joins were learned. The order matters: piece 258 is made from piece 257, so 257 has to be there first.

A word that was joined often in training takes few pieces. A word that never came stays in small ones, down to single bytes. No text is ever refused, because every text has bytes.

Which will be more pieces when you are done, `that cat` or `a dog`? Decide, then run.

**In practice.** Because every text has bytes, a byte-level tokenizer never meets a word it cannot handle. Older tokenizers had a single piece that stood for any word they did not know, and what the word was got lost.

> **Try it.** Write `encode`: do every join on the row, the first one first, where join number `k` makes piece `256 + k`.

```js start encode.js
// What the last lab learned: seven joins, in their order. Join number k makes piece 256 + k.
const JOINS = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];

// A text as its row of pieces.
function encode(text, joins) {
  let row = bytesOf(text);
  // Do every join on the row, the first one first.
  return row;
}

const names = namesOf(JOINS);
for (const text of ['the cat sat on the mat.', 'that cat', 'a dog']) {
  const row = encode(text, JOINS);
  console.log(text);
  console.log('  ', row.join(' '));
  console.log('  ', row.map((piece) => names[piece]).join('|'));
  console.log('  ', bytesOf(text).length, 'bytes,', row.length, 'pieces');
  console.log('@bars bytes-and-pieces', JSON.stringify([bytesOf(text).length, row.length]));
}

// What was built before, as it was. There is nothing to change below here.
function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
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

// What each piece spells, to show it: names[256] is 'at'.
function namesOf(joins) {
  const spelt = {};
  for (let byte = 0; byte < 256; byte++) spelt[byte] = [byte];
  joins.forEach(([a, b], k) => {
    spelt[256 + k] = spelt[a].concat(spelt[b]);
  });
  const names = {};
  const decoder = new TextDecoder('utf-8', { ignoreBOM: true });
  for (const piece in spelt) names[piece] = decoder.decode(new Uint8Array(spelt[piece]));
  return names;
}
```
```js tests
{
  const seven = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];
  const whole = [258, 32, 259, 32, 261, 32, 262, 32, 258, 32, 109, 260];
  check('with no joins, the bytes', () => encode('hi', []), [104, 105]);
  check('spaces at the ends are bytes too, and are kept', () => encode(' hi ', []), [32, 104, 105, 32]);
  check('and so are two spaces in a row', () => encode('at  at', seven), [256, 32, 32, 256]);
  check('one join, wherever it fits', () => encode('abab', [[97, 98]]), [256, 256]);
  check('each join makes its own piece', () => encode('abab cd', [[97, 98], [99, 100]]), [256, 256, 32, 257]);
  check('a join of a piece that was joined', () => encode('abc', [[97, 98], [256, 99]]), [257]);
  check('words of the training text are a piece each', () => encode('the cat', seven), [258, 32, 259]);
  check('a word it never saw stays in bytes', () => encode('dog', seven), [100, 111, 103]);
  check('a late join, where the ones before it found nothing', () => encode('on', seven), [262]);
  check('a whole sentence', () => encode('the cat sat on the mat.', seven), whole);
}
```
```done
`that cat` is four pieces and `a dog` is five, though it is shorter: what a tokenizer saw often is cheap.
```
```js answer
function encode(text, joins) {
  let row = bytesOf(text);
  joins.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}

function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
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
```

# Pieces back into text
A model answers in pieces too, and its numbers have to be made text. To **decode** is to go the way back.

Every join was written down, so each can be undone. Piece 256 is 97 and then 116: put the two back. Undo the last join first, because its halves may be pieces of an earlier join. When all are undone only bytes are left, and bytes are text.

Encode and then decode, and the text is back byte for byte. That holds for any text you can type: two spaces in a row, or `café` and `🙂`, which training never met.

A piece alone need not be a letter. What will the two pieces of `é` print, each alone? Decide, then run.

**In practice.** A model writes one piece at a time, and a piece may end in the middle of a letter, such as half of `é`. A program that shows an answer as it is written has to hold such bytes back until the letter is whole.

> **Try it.** Finish `unjoin`: where a piece is `256 + k`, put `a` and `b` into `out`, and otherwise the piece itself.

```js start decode.js
// The seven joins that were learned, in their order. Join number k makes piece 256 + k.
const JOINS = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];

// The row with every join undone, the last one first: only bytes are left.
function unjoin(row, joins) {
  for (let k = joins.length - 1; k >= 0; k--) {
    const [a, b] = joins[k];
    const out = [];
    for (const piece of row) {
      // Where the piece is 256 + k, put a and b into out. Where it is not, the piece itself.
    }
    row = out;
  }
  return row;
}

// Pieces back into text. ignoreBOM keeps every byte, also a mark that some files begin with.
function decode(row, joins) {
  const bytes = new Uint8Array(unjoin(row, joins));
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
}

for (const text of ['the cat  sat on the mat.', 'a café 🙂']) {
  const row = encode(text, JOINS);
  const back = decode(row, JOINS);
  const alone = row.map((piece) => decode([piece], JOINS));
  console.log(JSON.stringify(text));
  console.log('  ', row.join(' '));
  console.log('  ', JSON.stringify(back), back === text ? 'is the text again' : 'is not the text');
  console.log('  ', 'each piece alone:', JSON.stringify(alone));
}

// What was built before, as it was. There is nothing to change below here.
function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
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

function encode(text, joins) {
  let row = bytesOf(text);
  joins.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}
```
```js tests
{
  const seven = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];
  const back = (text) => decode(encode(text, seven), seven);
  check('a join is undone', () => unjoin([256], [[97, 98]]), [97, 98]);
  check('a before b', () => unjoin([256], [[98, 97]]), [98, 97]);
  check('bytes stay where they are', () => unjoin([104, 256, 105], [[97, 98]]), [104, 97, 98, 105]);
  check('every time the piece comes', () => unjoin([256, 257, 256], [[97, 98], [99, 100]]), [97, 98, 99, 100, 97, 98]);
  check('and the joins inside a join', () => unjoin([257, 257], [[97, 98], [256, 99]]), [97, 98, 99, 97, 98, 99]);
  const given = [256, 104];
  check('the row it was given stays as it was', () => (unjoin(given, [[97, 98]]), given), [256, 104]);
  check('pieces are text again', () => decode([258, 32, 259], seven), 'the cat');
  check('a sentence comes back', () => back('then the rat sat on that hat.'), 'then the rat sat on that hat.');
  check('with spaces in a row, and at both ends', () => back('  the  cat   sat  '), '  the  cat   sat  ');
  check('with an accent', () => back('a café'), 'a café');
  check('with a face the training text never had', () => back('the cat 🙂 sat'), 'the cat 🙂 sat');
  check('with signs', () => back('cat? hat! (mat) "rat", 3.5%'), 'cat? hat! (mat) "rat", 3.5%');
  check('in other writing', () => back('猫 кот γάτα قطة'), '猫 кот γάτα قطة');
  check('with a new line and a tab', () => back('the cat\n\tsat'), 'the cat\n\tsat');
  check('with the mark that some files begin with', () => back('\uFEFFcat'), '\uFEFFcat');
  check('an empty text is empty again', () => back(''), '');
}
```
```done
`é` is two bytes, and each alone prints a sign that says "no letter here". Three functions make a tokenizer: learn, encode, decode. Next you write all three.
```
```js answer
function unjoin(row, joins) {
  for (let k = joins.length - 1; k >= 0; k--) {
    const [a, b] = joins[k];
    const out = [];
    for (const piece of row) {
      if (piece === 256 + k) out.push(a, b);
      else out.push(piece);
    }
    row = out;
  }
  return row;
}

function decode(row, joins) {
  const bytes = new Uint8Array(unjoin(row, joins));
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
}

function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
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

function encode(text, joins) {
  let row = bytesOf(text);
  joins.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}
```

# The whole tokenizer
No program to finish here either. You write the tokenizer whole, as three functions. Part 1's functions are given, and `textOf`, which makes text of bytes.

`learn(text, howMany)` gives the joins learned from a text, in their order, and stops early where no pair is left. `encode(text, joins)` gives the row of pieces of a text. `decode(row, joins)` gives the text of a row. Join number `k` makes piece `256 + k`.

It has to hold for any text you can type: encode it, decode that, and it is back byte for byte, spaces in a row, accents, faces and all.

The program trains two tokenizers on two texts, and cuts one sentence with each. Will both make as many pieces? Decide, then run.

**In practice.** Tokenizers trained mostly on English text cut other languages into more pieces. The same sentence can then cost more, and fill a model's room sooner, in one language than in another.

> **Try it.** Write `learn`, `encode` and `decode`, so that every text comes back from the two as it was.

```js start whole.js
const SPACE = 32;
const CATS = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
const DOGS = 'a dog dug in the bog. the dog and a frog sat on a log in the fog.';
const SENTENCE = 'the dog sat on the mat.';

// The joins learned from a text, in their order, howMany at most. A join is the two pieces
// it joined, [a, b], and join number n makes piece 256 + n.
function learn(text, howMany) {
  return [];
}

// A text as its row of pieces.
function encode(text, joins) {
  return [];
}

// A row of pieces as its text. The row it is given stays as it was.
function decode(row, joins) {
  return '';
}

const lengths = [];
for (const training of [CATS, DOGS]) {
  const joins = learn(training, 7);
  const row = encode(SENTENCE, joins);
  lengths.push(row.length);
  console.log('trained on:', training);
  console.log('  ', JSON.stringify(SENTENCE), 'is', row.length, 'pieces:', row.join(' '));
  console.log('  ', 'and back:', JSON.stringify(decode(row, joins)));
}
console.log('@bars pieces-with-each-tokenizer', JSON.stringify(lengths));

// Bytes as the text they are. ignoreBOM keeps every byte, also a mark some files begin with.
function textOf(bytes) {
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(bytes));
}

// What the first part built, as it was. There is nothing to change below here.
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

// The commonest pair as its two numbers, or null where there is no pair.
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
```
```js tests
{
  const cats = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
  const seven = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];
  const whole = [258, 32, 259, 32, 261, 32, 262, 32, 258, 32, 109, 260];
  const back = (text, joins = seven) => decode(encode(text, joins), joins);
  check('learn: the commonest pair first', () => learn('aaab', 1), [[97, 97]]);
  check('learn: as many joins as were asked for', () => learn('abababab', 1).length, 1);
  check('learn: a piece that was joined is joined again', () => learn('abababab', 2), [[97, 98], [256, 256]]);
  check('learn: each join makes the next free number', () => learn('abab cdcd abab', 3), [[97, 98], [256, 256], [99, 100]]);
  check('learn: it stops where no pair is left', () => learn('ab', 5), [[97, 98]]);
  check('learn: also where pieces are left, with spaces between', () => learn('ab cd', 5), [[97, 98], [99, 100]]);
  check('learn: asked for none, it gives none', () => learn('abab', 0), []);
  check('learn: the seven joins of the cats', () => learn(cats, 7), seven);
  check('encode: with no joins, the bytes, spaces and all', () => encode(' hi  ', []), [32, 104, 105, 32, 32]);
  check('encode: every join, in its order', () => encode('abc abab', [[97, 98], [256, 99]]), [257, 32, 256, 256]);
  check('encode: a late join, where the ones before it found nothing', () => encode('on', seven), [262]);
  check('encode: a whole sentence', () => encode('the cat sat on the mat.', seven), whole);
  check('decode: a join is undone, and the joins inside it', () => decode([257, 32, 256], [[97, 98], [256, 99]]), 'abc ab');
  check('decode: every time a piece comes', () => decode([256, 257, 256], [[97, 98], [99, 100]]), 'abcdab');
  const given = [258, 32, 259];
  check('decode: the row it was given stays as it was', () => (decode(given, seven), given), [258, 32, 259]);
  check('and back: a sentence', () => back('then the rat sat on that hat.'), 'then the rat sat on that hat.');
  check('and back: spaces in a row, and at both ends', () => back('  the  cat   sat  '), '  the  cat   sat  ');
  check('and back: an accent, and a face it never saw', () => back('a café 🙂'), 'a café 🙂');
  check('and back: other writing', () => back('猫 кот γάτα قطة'), '猫 кот γάτα قطة');
  check('and back: the mark that some files begin with', () => back('\uFEFFcat'), '\uFEFFcat');
  check('and back: an empty text', () => back(''), '');
  check('and back, with joins it learned itself', () => back('the fat cat sat', learn(cats, 12)), 'the fat cat sat');
}
```
```done
14 pieces with one and 17 with the other. Each family of models has its own tokenizer, so count tokens with the one of the model you mean to use.
```
```js answer
const SPACE = 32;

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

function encode(text, joins) {
  let row = bytesOf(text);
  joins.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}

function decode(row, joins) {
  for (let k = joins.length - 1; k >= 0; k--) {
    const [a, b] = joins[k];
    const out = [];
    for (const piece of row) {
      if (piece === 256 + k) out.push(a, b);
      else out.push(piece);
    }
    row = out;
  }
  return textOf(row);
}

function textOf(bytes) {
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(bytes));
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
```
