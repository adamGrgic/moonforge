workspace: tokens | Tokenizers
project: tokens2 | 2 · A small encoder
joins: lm | Language models

# Learn the joins
## Round after round
One join made the row shorter. Do it again, on the new row.

A joined piece counts like any other. Once `th` is piece 257, the pair `257,101` is `th` and then `e`. Where that is now the commonest, it becomes piece 258, `the`. So pieces grow.

Each round is the same: count the pairs, take the commonest, join it into the next free number, and write the join down. Of equally common pairs, the one that came first is taken.

```diagram
title: Training: round after round on the row, each join written down in its order
row[The row: its bytes at first]:::0 --> count(Count the pairs):::1
count --> any{Is a pair left?}:::2
any -- yes --> join(Join the commonest into the next free number):::3
join --> keep(Write the join down):::4
keep -- the new row --> count
any -- no, or enough joins --> done[The list of joins: the tokenizer]:::5
```

The list of joins, in order, is all that is kept: it is the tokenizer. Making it is **training**, on a training text. This way of training is **byte pair encoding**.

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

## When to stop
Each join makes the row shorter, until one does not. Ask `learn` for a hundred joins, and it may give fewer.

The line shows how long the row is after each number of joins. How short can this text get? And why does it stop there? Decide, then run.

> **Then.** Write `enoughJoins(text, most)`: the fewest joins that bring the row to at most `most` pieces, or `null` where no number of joins will.

```js start enough.js on
// The row of a text after the joins it learned, done in their order.
function rowAfter(text, joins) {
  let row = bytesOf(text);
  joins.forEach(([a, b], n) => {
    row = join(row, a, b, 256 + n);
  });
  return row;
}

// The fewest joins that bring the row to most pieces or fewer, or null where none do.
function enoughJoins(text, most) {
  return 0;
}

const TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
for (let n = 0; n <= 20; n++) {
  console.log('@line pieces-after-n-joins', n, rowAfter(TEXT, learn(TEXT, n)).length);
}
for (const most of [64, 40, 35, 30]) {
  console.log('at most', most, 'pieces takes', enoughJoins(TEXT, most), 'joins');
}
```
```js tests
{
  const text = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
  check('short enough already', () => enoughJoins(text, 73), 0);
  check('one join', () => enoughJoins(text, 64), 1);
  check('forty pieces', () => enoughJoins(text, 40), 7);
  check('as short as it gets', () => enoughJoins(text, 35), 12);
  check('shorter than that, never', () => enoughJoins(text, 30), null);
  check('a small one', () => enoughJoins('abab', 2), 1);
  check('two words of two letters', () => enoughJoins('ab cd', 2), null);
}
```
```done
Seven joins for 40 pieces, twelve for 35, and then no pair is left: every word is one piece, with a space between. A tokenizer learns no more joins than its text holds.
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

function rowAfter(text, joins) {
  let row = bytesOf(text);
  joins.forEach(([a, b], n) => {
    row = join(row, a, b, 256 + n);
  });
  return row;
}

function enoughJoins(text, most) {
  for (let n = 0; ; n++) {
    const joins = learn(text, n);
    if (rowAfter(text, joins).length <= most) return n;
    if (joins.length < n) return null;
  }
}
```

# Text into pieces
## Encoding
Training is done once. After it the tokenizer is only its list of joins, and with the list any text can be cut into pieces, also one it never saw.

To **encode** a text, take its bytes and do every join of the list on them, in the order the joins were learned. The order matters: piece 258 is made from piece 257, so 257 has to be there first.

```diagram
title: The seven joins of the last lesson as a tree: each piece is the two under it, and a piece may be made of pieces
t1[t]:::0 --> p257(257: th):::1
h[h]:::0 --> p257
p257 --> p258(258: the):::2
e[e]:::0 --> p258
a[a]:::0 --> p256(256: at):::1
t2[t]:::0 --> p256
c[c]:::0 --> p259(259: cat):::2
p256 --> p259
p256 --> p260(260: at.):::2
stop[full stop]:::0 --> p260
s[s]:::0 --> p261(261: sat):::2
p256 --> p261
o[o]:::0 --> p262(262: on):::1
n[n]:::0 --> p262
```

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

## The lowest join first
There is another way to encode. Look along the row for the pair whose join came earliest in the list. Join it everywhere. Then look again, until no pair in the row is one of the joins.

The plain way goes through every join, also the thousands that find nothing in a short text. This one looks only at the pairs that are there.

Will the two ways always give the same pieces? Decide, then run.

> **Then.** Write `encodeByRank(text, joins)`, the lowest join first, and see whether it agrees with `encode`.

```js start rank.js on
const JOINS = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];

// A text as its row of pieces: again and again, the pair in the row whose join came first.
// rank['97,116'] is the place of that join in the list, where it is one.
function encodeByRank(text, joins) {
  const rank = {};
  joins.forEach(([a, b], k) => {
    rank[a + ',' + b] = k;
  });
  let row = bytesOf(text);
  return row;
}

const TEXTS = ['the cat sat on the mat.', 'that cat', 'a dog', 'then the rat sat on that hat.'];
for (const text of TEXTS) {
  const one = encode(text, JOINS);
  const other = encodeByRank(text, JOINS);
  console.log(text);
  const same = one.join() === other.join();
  console.log('   ', one.join(' '), ' and ', other.join(' '), same ? 'agree' : 'differ');
}
```
```js tests
{
  const seven = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];
  const texts = ['the cat sat on the mat.', 'that cat', 'a dog', '  at  at ', 'on', 'then the rat sat on that hat.', ''];
  check('with no joins, the bytes', () => encodeByRank('hi', []), [104, 105]);
  check('a join of a piece that was joined', () => encodeByRank('abc abab', [[97, 98], [256, 99]]), [257, 32, 256, 256]);
  check('three alike', () => encodeByRank('aaa', [[97, 97]]), [256, 97]);
  check('the earliest join first, wherever it stands', () => encodeByRank('bcab', [[97, 98], [98, 99]]), [257, 256]);
  check('it agrees with encode', () => texts.map((one) => encodeByRank(one, seven)), texts.map((one) => encode(one, seven)));
}
```
```done
Always the same. A join can only make pieces that joins after it use, never one before it. Real tokenizers encode much this way: their list holds tens of thousands of joins, and one word meets only a few.
```
```js answer
const JOINS = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];

function encode(text, joins) {
  let row = bytesOf(text);
  joins.forEach(([a, b], k) => {
    row = join(row, a, b, 256 + k);
  });
  return row;
}

function encodeByRank(text, joins) {
  const rank = {};
  joins.forEach(([a, b], k) => {
    rank[a + ',' + b] = k;
  });
  let row = bytesOf(text);
  while (true) {
    let best = null;
    for (let i = 0; i + 1 < row.length; i++) {
      const k = rank[row[i] + ',' + row[i + 1]];
      if (k !== undefined && (best === null || k < best)) best = k;
    }
    if (best === null) return row;
    row = join(row, joins[best][0], joins[best][1], 256 + best);
  }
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
## Decoding
A model answers in pieces too, and its numbers have to be made text. To **decode** is to go the way back.

Every join was written down, so each can be undone. Piece 256 is 97 and then 116: put the two back. Undo the last join first, because its halves may be pieces of an earlier join. When all are undone only bytes are left, and bytes are text.

Encode and then decode, and the text is back byte for byte. That holds for any text you can type: two spaces in a row, or `café` and `🙂`, which training never met.

A piece alone need not be a letter. What will each piece of `é` print alone? Decide, then run.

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

## Undone in the wrong order
Here `unjoin` is written by somebody who went through the joins from the first to the last. It looks as good as yours.

Before you run it, work out what it gives for the one piece `[258]`. Piece 258 is 257 and then 101. What becomes of the 257?

> **Then.** Write in `GUESS` what this `unjoin` gives for `[258]`, then mend it.

```js start order.js
const JOINS = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];

// What you think unjoin gives for [258], as it is written here.
const GUESS = null;

function unjoin(row, joins) {
  for (let k = 0; k < joins.length; k++) {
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

console.log('[258] comes back as', unjoin([258], JOINS).join(' '), 'and you said', GUESS);
console.log('[258, 32, 259] comes back as', unjoin([258, 32, 259], JOINS).join(' '));
```
```js tests
{
  const seven = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];
  check('what it gave before it was mended', () => GUESS, [257, 101]);
  check('the', () => unjoin([258], seven), [116, 104, 101]);
  check('cat, whose join holds an earlier one', () => unjoin([259], seven), [99, 97, 116]);
  check('a sentence', () => unjoin([258, 32, 259, 32, 261, 32, 262, 32, 258, 32, 109, 260], seven), Array.from(new TextEncoder().encode('the cat sat on the mat.')));
  check('only bytes are left', () => unjoin([262, 261, 260], seven).every((one) => one < 256));
}
```
```done
`[257, 101]`: 258 was undone, and the turn of 257 had already gone by. A byte of 257 is no byte at all. The last join is undone first, because only the joins before it can be inside it.
```
```js answer
const JOINS = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];
const GUESS = [257, 101];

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
```

## As it is written
A model's pieces come one at a time, and a program shows each as it comes. Here it decodes each piece alone. Run it: the accent and the face come out as signs that say "no letter here".

Instead keep the bytes that do not yet make a whole letter, and show them once the rest has come. Each piece then shows what it finished, which may be nothing.

```sim
// Pieces arriving one at a time, and what can be shown: bytes that do not yet make a whole letter are held back.
// Watch the accent and the face: their first bytes wait, held, until the last of them comes, and then the letter shows whole.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'hold back', kind: 'flag', default: true, says: 'Hold back the bytes of a letter that is not yet whole' }],
        measures: [{ name: 'pieces come' }, { name: 'bytes held' }],
      },
      init: (params) => ({
        hold: params['hold back'],
        pieces: [[116, 104, 101], [32], [99], [97], [102], [195], [169], [32], [240], [159], [153], [130], [33]],
        come: 0,
        held: [],
        shown: '',
      }),
      step(state) {
        if (state.come >= state.pieces.length) return state;
        const length = (first) => (first < 128 ? 1 : first < 192 ? 0 : first < 224 ? 2 : first < 240 ? 3 : 4);
        const whole = (bytes) => {
          const n = length(bytes[0]);
          if (n === 1) return String.fromCharCode(bytes[0]);
          let code = bytes[0] & (0xff >> (n + 1));
          for (let at = 1; at < n; at += 1) code = code * 64 + (bytes[at] & 63);
          return String.fromCodePoint(code);
        };
        let held = [...state.held, ...state.pieces[state.come]];
        let shown = state.shown;
        if (!state.hold) {
          shown += held.map((one) => (one < 128 ? String.fromCharCode(one) : '\uFFFD')).join('');
          held = [];
        } else {
          while (held.length && held.length >= length(held[0])) {
            const n = Math.max(1, length(held[0]));
            shown += whole(held.slice(0, n));
            held = held.slice(n);
          }
        }
        return { ...state, come: state.come + 1, held, shown };
      },
      measures: (state) => ({ 'pieces come': state.come, 'bytes held': state.held.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const size = Math.min(44, (view.width - 40) / state.pieces.length);
        c.font = '13px sans-serif';
        c.fillStyle = view.look.dim;
        c.fillText('the pieces, as they come', 20, 26);
        state.pieces.forEach((piece, at) => {
          c.fillStyle = at < state.come ? view.look.inks[0] : view.look.faint;
          c.globalAlpha = at < state.come ? 0.7 : 0.25;
          c.fillRect(20 + at * size + 1, 36, size - 2, 34);
          c.globalAlpha = 1;
          c.fillStyle = view.look.ink;
          c.fillText(piece.join(' ').slice(0, 7), 20 + at * size + 3, 58);
        });
        c.fillStyle = view.look.dim;
        c.fillText(`held back: ${state.held.length ? state.held.join(' ') : 'nothing'}`, 20, 110);
        c.font = '30px sans-serif';
        c.fillStyle = view.look.ink;
        c.fillText(state.shown || ' ', 20, 170);
        c.font = '13px sans-serif';
        c.fillStyle = view.look.dim;
        c.fillText('what is shown', 20, 200);
      },
      says: (state) => `${state.come} pieces have come, and "${state.shown}" is shown.`,
    },
  },
  { title: 'As it is written', steps: 13, rate: 1, charts: ['bytes held'] },
);
```

> **Then.** Mend `shown(row)`: for each piece, the text it lets be shown, holding back any letter that is not yet whole.

```js start stream.js on
// What is shown as each piece comes: one text for each piece, '' where nothing is whole yet.
// A TextDecoder told decode(bytes, { stream: true }) keeps a half letter back until the rest comes.
function shown(row) {
  return row.map((piece) => decode([piece]));
}

function decode(row) {
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(unjoin(row, JOINS)));
}

function encode(text) {
  let row = Array.from(new TextEncoder().encode(text));
  JOINS.forEach(([a, b], k) => {
    const out = [];
    let i = 0;
    while (i < row.length) {
      const found = row[i] === a && row[i + 1] === b;
      out.push(found ? 256 + k : row[i]);
      i += found ? 2 : 1;
    }
    row = out;
  });
  return row;
}

const row = encode('the café 🙂');
console.log(row.join(' '));
console.log(JSON.stringify(shown(row)));
console.log('all of it:', shown(row).join(''));
```
```js tests
{
  const text = 'the café 🙂';
  check('plain letters come at once', () => shown(encode('the cat')), ['the', ' ', 'cat']);
  check('é waits for its second byte', () => shown(encode('é')), ['', 'é']);
  check('a face waits for all four', () => shown(encode('🙂!')), ['', '', '', '🙂', '!']);
  check('nothing is ever shown that is no letter', () => shown(encode(text)).every((one) => !one.includes('\uFFFD')));
  check('together they are the text', () => shown(encode(text)).join(''), text);
  check('one text for each piece', () => shown(encode(text)).length, encode(text).length);
  check('nothing comes, nothing is shown', () => shown([]), []);
}
```
```done
Each piece shows what it finished, and the half letters wait. Chat programs do just this, or they would print broken signs in the middle of every accented word.
```
```js answer
const JOINS = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];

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

function shown(row) {
  const decoder = new TextDecoder('utf-8', { ignoreBOM: true });
  return row.map((piece) => decoder.decode(new Uint8Array(unjoin([piece], JOINS)), { stream: true }));
}

function encode(text) {
  let row = Array.from(new TextEncoder().encode(text));
  JOINS.forEach(([a, b], k) => {
    const out = [];
    let i = 0;
    while (i < row.length) {
      const found = row[i] === a && row[i + 1] === b;
      out.push(found ? 256 + k : row[i]);
      i += found ? 2 : 1;
    }
    row = out;
  });
  return row;
}
```

# The whole tokenizer
## Your own tokenizer
No program to finish here either. You write the tokenizer whole, as three functions. Part 1's functions are given, and `textOf`, which makes text of bytes.

`learn(text, howMany)` gives the joins learned from a text, in their order, and stops early where no pair is left. `encode(text, joins)` gives the row of pieces of a text. `decode(row, joins)` gives the text of a row. Join number `k` makes piece `256 + k`.

```diagram
across
title: A tokenizer is its list of joins: learned once from a training text, then used both ways on any text
train[Training text]:::0 --> learn(learn):::1
learn --> joins[The joins, in order]:::2
text[Any text]:::0 --> enc(encode):::3
joins --> enc
enc --> pieces[Its pieces]:::4
pieces --> dec(decode):::3
joins --> dec
dec --> back[The text again, byte for byte]:::0
```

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

## What other languages cost
Your tokenizer was trained on English alone. Here it cuts the same short sentence in four languages, and counts the pieces for each letter.

Which will cost the most pieces for each letter? Write its name in `MOST` before you run it.

> **Then.** Write `perLetter(text, joins)`, the pieces of a text for each of its letters, and say in `MOST` which language costs the most.

```js start languages.js on
// 'English', 'Spanish', 'German' or 'Russian': which costs the most pieces for each letter.
const MOST = null;
const CATS = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';

// Array.from(text).length is how many letters a text has.
function perLetter(text, joins) {
  return 0;
}

const SAID = {
  English: 'the cat sat on the mat.',
  Spanish: 'el gato se sentó en la alfombra.',
  German: 'die Katze saß auf der Matte.',
  Russian: 'кот сидел на коврике.',
};
const joins = learn(CATS, 7);
for (const name in SAID) {
  const pieces = encode(SAID[name], joins).length;
  const each = perLetter(SAID[name], joins).toFixed(2);
  console.log(name, ' ', pieces, 'pieces,', each, 'for each letter');
}
const heights = Object.values(SAID).map((one) => perLetter(one, joins));
console.log('@bars pieces-for-each-letter', JSON.stringify(heights));
```
```js tests
{
  const cats = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
  const joins = learn(cats, 7);
  check('with no joins, a plain letter is one piece', () => perLetter('abc', []), 1);
  check('and é is two', () => perLetter('é', []), 2);
  check('English, which it was trained on', () => perLetter('the cat sat on the mat.', joins), 12 / 23);
  check('Spanish', () => perLetter('el gato se sentó en la alfombra.', joins), 1);
  check('Russian', () => perLetter('кот сидел на коврике.', joins), 38 / 21);
  check('which costs the most', () => MOST, 'Russian');
}
```
```done
English half a piece for each letter, Spanish one, Russian nearly two: its letters are two bytes, and no join was learned for them. A tokenizer is cheapest for the writing it was trained on.
```
```js answer
const SPACE = 32;
const CATS = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
const MOST = 'Russian';

function perLetter(text, joins) {
  return encode(text, joins).length / Array.from(text).length;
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
