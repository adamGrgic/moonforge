workspace: tokens | Tokenizers
project: tokens2 | 2 · A small encoder

# Learn the joins
One join made the row shorter. Now do it again, on the row that came out.

A piece that was joined counts like any other. Once `th` is piece 257, the pair `257,101` is `th` and then `e`. If that is the commonest now, it becomes piece 258: `the`. So pieces grow, from two letters to a whole word.

Each round is the same: count the pairs, take the commonest, join it into the next free number, and write the join down.

The list of joins, in their order, is all that is kept: it is the tokenizer. This way of making it is called **byte pair encoding**, and its pieces are the **tokens** that a language model reads.

> **Try it.** Fill in the loop of `learn`: join the pair all along the row, and keep it in `joins`.

```js start learn.js
const LESSON = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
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

const joins = learn(LESSON, 7);
const spelt = {};
for (let byte = 0; byte < 256; byte++) spelt[byte] = [byte];
let row = bytesOf(LESSON);
console.log('@line pieces-in-the-row 0', row.length);
joins.forEach(([a, b], n) => {
  spelt[256 + n] = spelt[a].concat(spelt[b]);
  row = join(row, a, b, 256 + n);
  console.log(256 + n, 'is', a, 'and', b, 'which spell', textOf(spelt[256 + n]));
  console.log('@line pieces-in-the-row', n + 1, row.length);
});
console.log(row.length, 'pieces:', row.map((piece) => textOf(spelt[piece])).join('|'));

// Bytes as the text they are, to show them.
function textOf(bytes) {
  return new TextDecoder().decode(new Uint8Array(bytes));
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
  const seven = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];
  check('one round keeps the commonest pair', () => learn('aaab', 1), [[97, 97]]);
  check('as many joins as were asked for', () => learn('abababab', 1).length, 1);
  check('a piece that was joined is joined again', () => learn('abababab', 2), [[97, 98], [256, 256]]);
  check('each join makes the next free number', () => learn('abab cdcd abab', 3), [[97, 98], [256, 256], [99, 100]]);
  check('it stops where no pair is left', () => learn('ab', 5), [[97, 98]]);
  check('the seven joins of the text', () => learn(lesson, 7), seven);
}
```
```done
Seven joins, and 73 bytes are 40 pieces. A real tokenizer does the same on a great deal of text, and learns tens of thousands of joins.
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
Learning is done once. After it the tokenizer is only its list of joins. The text it learned from, its **lesson text**, is not needed again, and any text can be cut into pieces, also one it never saw.

To **encode** a text, take its bytes and do every join of the list on them, in the order the joins were learned. The order matters: piece 258 is made from piece 257, so 257 has to be there first.

A word from the lesson text comes out as one piece or two. A word that was not in it stays in small pieces, down to single bytes. No text is ever refused, because every text has bytes.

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
  for (const piece in spelt) names[piece] = new TextDecoder().decode(new Uint8Array(spelt[piece]));
  return names;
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
  const seven = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];
  const whole = [258, 32, 259, 32, 261, 32, 262, 32, 258, 32, 109, 260];
  check('with no joins, the bytes', () => encode('hi', []), [104, 105]);
  check('one join, wherever it fits', () => encode('abab', [[97, 98]]), [256, 256]);
  check('each join makes its own piece', () => encode('abab cd', [[97, 98], [99, 100]]), [256, 256, 32, 257]);
  check('a join of a piece that was joined', () => encode('abc', [[97, 98], [256, 99]]), [257]);
  check('words of the lesson text are a piece each', () => encode('the cat', seven), [258, 32, 259]);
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
A model answers in pieces too, and something has to make text of its numbers. To **decode** is to go the way back.

Every join was written down, so every one can be undone. Piece 256 is 97 and then 116: put the two back. Undo the last join first, because its halves may be pieces that an earlier join made. When all are undone only bytes are left, and bytes are text.

Encode and then decode, and the text is back as it was. That holds for every text, also `café`, whose `é` the lesson text never had.

A piece alone need not be a letter. The two bytes of `é` are two pieces here, and neither reads alone.

> **Try it.** Finish `unjoin`: where a piece is `256 + k`, put `a` and `b` into `out`, and where it is not, the piece itself.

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

// Pieces back into text.
function decode(row, joins) {
  return new TextDecoder().decode(new Uint8Array(unjoin(row, joins)));
}

for (const text of ['the cat sat on the mat.', 'a café']) {
  const row = encode(text, JOINS);
  const back = decode(row, JOINS);
  console.log(text);
  console.log('  ', row.join(' '));
  console.log('  ', JSON.stringify(back), back === text ? 'is the text again' : 'is not the text');
  const alone = row.map((piece) => decode([piece], JOINS));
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
  const seven = [[97, 116], [116, 104], [257, 101], [99, 256], [256, 46], [115, 256], [111, 110]];
  check('a join is undone', () => unjoin([256], [[97, 98]]), [97, 98]);
  check('a before b', () => unjoin([256], [[98, 97]]), [98, 97]);
  check('bytes stay where they are', () => unjoin([104, 256, 105], [[97, 98]]), [104, 97, 98, 105]);
  check('every time the piece comes', () => unjoin([256, 257, 256], [[97, 98], [99, 100]]), [97, 98, 99, 100, 97, 98]);
  check('and the joins inside a join', () => unjoin([257, 257], [[97, 98], [256, 99]]), [97, 98, 99, 97, 98, 99]);
  const given = [256, 104];
  check('the row it was given stays as it was', () => (unjoin(given, [[97, 98]]), given), [256, 104]);
  check('pieces are text again', () => decode([258, 32, 259], seven), 'the cat');
  check('to the letter, with an accent', () => decode(encode('a café', seven), seven), 'a café');
  check('a whole sentence', () => decode(encode('then the rat sat on that hat.', seven), seven), 'then the rat sat on that hat.');
}
```
```done
That is a whole tokenizer: learn, encode, decode. The next part looks at a model through it.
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
  return new TextDecoder().decode(new Uint8Array(unjoin(row, joins)));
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
