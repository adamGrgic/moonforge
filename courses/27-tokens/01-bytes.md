workspace: tokens | Tokenizers
project: tokens1 | 1 · Bytes first
joins: lm | Language models

# Text as bytes
## UTF-8
A language model is a program that writes text. It never sees a letter: text reaches it as numbers. This course builds what makes those numbers, a **tokenizer**. What it hands a model is part of why models stumble on spelling and sums.

It begins with **bytes**. A byte is a whole number from 0 to 255, and a computer keeps every text as a row of them. The usual rule for which bytes stand for which letter is called **UTF-8**.

A plain letter takes one byte: `a` is 97, and a space is 32. There are far more letters than 256, so the others take two bytes or more.

![Four letters as UTF-8: a is one byte, é two, € three and the smiling face four; the first byte of each says how many, and each byte after it is from 128 to 191](figures/utf8.svg)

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

## The first byte says how many
Look at the bytes of the letters that take more than one. `é` is 195 169, `€` is 226 130 172, and the smiling face 240 159 153 130.

The first byte says how long the letter is. Below 128 it is one byte, from 192 two, from 224 three, and from 240 four. Every byte after the first is from 128 to 191, and begins no letter.

So a program can read UTF-8 from left to right, and always knows where the next letter begins.

> **Then.** Write `lengthFrom(first)`: how many bytes a letter takes, read from its first byte alone, and 0 for a byte that begins no letter.

```js start first.js on
// How many bytes a letter takes, read from its first byte. 0 for a byte that begins none.
// < asks whether a number is below another.
function lengthFrom(first) {
  return 1;
}

// [first, ...rest] takes the first byte apart, and keeps the others in rest.
for (const letter of ['a', 'é', 'я', '€', 'ह', '🙂']) {
  const [first, ...rest] = bytesOf(letter);
  console.log(letter, first, rest.join(' '), ' the first says', lengthFrom(first));
  console.log('   and the rest say', rest.map(lengthFrom).join(' '));
}
```
```js tests
{
  check('a plain letter', () => [97, 32, 127].map(lengthFrom), [1, 1, 1]);
  check('two bytes', () => [195, 208, 223].map(lengthFrom), [2, 2, 2]);
  check('three', () => [224, 226, 239].map(lengthFrom), [3, 3, 3]);
  check('four', () => [240, 244].map(lengthFrom), [4, 4]);
  check('a byte that comes after the first begins nothing', () => [128, 169, 191].map(lengthFrom), [0, 0, 0]);
  const letters = ['a', 'é', 'я', '€', 'ह', '🙂'];
  check('every letter, by its first byte', () => letters.map((one) => lengthFrom(bytesOf(one)[0])), letters.map(bytesIn));
}
```
```done
One byte says it all. That is why a program can begin reading anywhere: it skips the bytes from 128 to 191 until it finds a letter's first.
```
```js answer
const TEXT = 'The café is open.';

function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
}

function bytesIn(letter) {
  return bytesOf(letter).length;
}

function lengthFrom(first) {
  if (first < 128) return 1;
  if (first < 192) return 0;
  if (first < 224) return 2;
  if (first < 240) return 3;
  return 4;
}
```

## Cut in the middle
A program that sends text in blocks of so many bytes may cut a letter in two. Cut `café` after 4 bytes, and the `é` is half there. Decoded, the half shows a sign that says "no letter here".

So cut where a letter begins: take the longest beginning of at most so many bytes that ends with a whole letter. The rest goes in the next block.

What will 5 bytes of `a 🙂 b` be? Decide, then run.

> **Then.** Write `cutAt(bytes, most)`: the bytes of the longest beginning, at most `most` long, that cuts no letter in two.

```js start cut.js on
// The longest beginning of the bytes, at most most of them, that cuts no letter in two.
// bytes.slice(0, n) is the first n bytes.
function cutAt(bytes, most) {
  return bytes.slice(0, most);
}

const decoder = new TextDecoder('utf-8', { ignoreBOM: true });
for (let most = 1; most <= 7; most++) {
  const cut = cutAt(bytesOf('a 🙂 b'), most);
  console.log(most, 'bytes at most:', JSON.stringify(decoder.decode(new Uint8Array(cut))));
}
```
```js tests
{
  check('plain letters are cut anywhere', () => cutAt(bytesOf('abc'), 2), [97, 98]);
  check('never through é', () => cutAt(bytesOf('café'), 4), [99, 97, 102]);
  check('but after it', () => cutAt(bytesOf('café'), 5), [99, 97, 102, 195, 169]);
  check('nor through a face', () => cutAt(bytesOf('a 🙂 b'), 5), [97, 32]);
  check('the face whole', () => cutAt(bytesOf('a 🙂 b'), 6), [97, 32, 240, 159, 153, 130]);
  check('too little room for the first letter', () => cutAt(bytesOf('🙂'), 3), []);
  check('more room than there is', () => cutAt(bytesOf('hi'), 10), [104, 105]);
  const given = bytesOf('é');
  check('the bytes it was given stay as they were', () => (cutAt(given, 1), given), [195, 169]);
}
```
```done
A whole letter or none of it, and the first byte of each says where to stop. A program that shows a model's answer as it comes does the same with the bytes of its pieces.
```
```js answer
function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
}

function lengthFrom(first) {
  if (first < 128) return 1;
  if (first < 192) return 0;
  if (first < 224) return 2;
  if (first < 240) return 3;
  return 4;
}

function cutAt(bytes, most) {
  let at = 0;
  while (at < bytes.length && at + lengthFrom(bytes[at]) <= most) at += lengthFrom(bytes[at]);
  return bytes.slice(0, at);
}
```

# Count the pairs
## Pairs of neighbours
A text is a long row of bytes, and a longer row is more work for a model. To shorten it, look first for what comes again and again.

Take two bytes that stand side by side: a **pair**. In `the` the pairs are `th` and `he`: each byte with the one after it.

A pair that comes often is worth a number of its own: the next lab gives it one. In English, `th` is everywhere.

The program names each pair by its two bytes with a comma between: `116,104` is `th`. It leaves out a pair with a space in it, so that no pair spans two words. That is this tokenizer's choice, and others choose otherwise.

Which pair will come most often here? Decide, then run.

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

## What the space rule keeps out
The rule that leaves out a pair with a space is a choice. What would the commonest pairs be without it?

With the rule, as the step before counted them, the commonest pairs of the text are:

| Pair | Times |
|---|---:|
| at | 9 |
| th | 7 |
| he | 7 |
| ca | 3 |
| t. | 3 |
| sa | 2 |
| on | 2 |

Count them all, spaces too. Before you run it, read the text again, and say in `SPANNING` how many of the seven commonest pairs will hold a space.

> **Then.** Write `countAll(row)`, which counts every pair, and say in `SPANNING` how many of the seven commonest hold a space.

```js start spanning.js on
// How many of the seven commonest pairs hold a space, once spaces are counted too.
const SPANNING = null;

// The same as countPairs, without leaving out the pairs with a space in them.
function countAll(row) {
  const counts = {};
  return counts;
}

function lettersOf(pair) {
  const bytes = pair.split(',').map(Number);
  return new TextDecoder('utf-8', { ignoreBOM: true }).decode(new Uint8Array(bytes));
}

const all = countAll(bytesOf(TEXT));
const top = Object.keys(all).sort((one, other) => all[other] - all[one]).slice(0, 7);
for (const pair of top) console.log(JSON.stringify(lettersOf(pair)), ' ', all[pair], 'times');
console.log('you said', SPANNING, 'of them hold a space');
```
```js tests
{
  const text = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';
  check('each pair is counted', () => countAll([1, 2, 3]), { '1,2': 1, '2,3': 1 });
  check('a pair with a space is counted too', () => countAll([1, 32, 2]), { '1,32': 1, '32,2': 1 });
  check('and two spaces', () => countAll([32, 32]), { '32,32': 1 });
  check('e and a space, 7 times', () => countAll(bytesOf(text))['101,32'], 7);
  check('at, as before', () => countAll(bytesOf(text))['97,116'], 9);
  check('how many of the seven hold a space', () => SPANNING, 4);
}
```
```done
Four of the seven. Counted so, the first joins would go to the ends and starts of words, such as `e ` and ` t`. With the rule, every join goes to a piece of a word.
```
```js answer
const TEXT = 'the cat sat on the mat. the cat ate the rat. then the cat sat on the hat.';

function bytesOf(text) {
  return Array.from(new TextEncoder().encode(text));
}

function countAll(row) {
  const counts = {};
  for (let i = 0; i + 1 < row.length; i++) {
    const pair = row[i] + ',' + row[i + 1];
    counts[pair] = (counts[pair] || 0) + 1;
  }
  return counts;
}

const SPANNING = 4;
```

# Join the commonest pair
## A join
The commonest pair is `at`: it comes 9 times. Give it a number of its own.

Bytes end at 255, so the first free number is 256. Wherever 97 is followed by 116, put 256 for the two. Nothing is lost while 256 is known to mean `at`. This is a **join**, which other texts call a **merge**.

What the row holds are now **pieces**: most are single bytes still, and one stands for two. A model's pieces are called **tokens**.

```sim
// A join going along the row from the left: where the pair stands, the new piece goes out and both are stepped over.
// Watch the finger: after a join it jumps two, so in a run of the same letter no letter is used twice.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'row', kind: 'choice', default: 'the cat sat on the mat.', options: ['the cat sat on the mat.', 'aaaaa'], says: 'The row to join along: "at" is joined in the first, "aa" in the second' }],
        measures: [{ name: 'pieces out' }],
      },
      init(params) {
        const row = Array.from(params.row);
        const pair = params.row === 'aaaaa' ? ['a', 'a'] : ['a', 't'];
        return { row, pair, at: 0, out: [], joined: false };
      },
      step(state) {
        if (state.at >= state.row.length) return state;
        const found = state.row[state.at] === state.pair[0] && state.row[state.at + 1] === state.pair[1];
        return { ...state, at: state.at + (found ? 2 : 1), out: [...state.out, found ? state.pair.join('') : state.row[state.at]], joined: found };
      },
      measures: (state) => ({ 'pieces out': state.out.length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const size = Math.min(26, (view.width - 40) / state.row.length);
        c.font = '15px sans-serif';
        c.fillStyle = view.look.dim;
        c.fillText(`the row, and the pair "${state.pair.join('')}"`, 20, 30);
        state.row.forEach((one, at) => {
          const x = 20 + at * size;
          c.fillStyle = at < state.at ? view.look.faint : view.look.inks[0];
          c.globalAlpha = 0.5;
          c.fillRect(x + 1, 44, size - 2, 30);
          c.globalAlpha = 1;
          c.fillStyle = view.look.ink;
          c.fillText(one === ' ' ? '·' : one, x + size / 2 - 4, 65);
        });
        if (state.at < state.row.length) {
          c.fillStyle = view.look.accent;
          c.fillRect(20 + state.at * size, 80, size - 2, 4);
        }
        c.fillStyle = view.look.dim;
        c.fillText('what has gone out', 20, 130);
        let x = 20;
        state.out.forEach((one, at) => {
          const wide = one.length * size;
          const newest = at === state.out.length - 1;
          c.fillStyle = one.length > 1 ? view.look.accent : view.look.inks[0];
          c.globalAlpha = newest ? 0.9 : 0.5;
          c.fillRect(x + 1, 144, wide - 2, 30);
          c.globalAlpha = 1;
          c.fillStyle = view.look.ink;
          c.fillText(one === ' ' ? '·' : one, x + wide / 2 - 4 * one.length, 165);
          x += wide;
        });
        c.fillText(state.at >= state.row.length ? `Done: ${state.row.length} letters went in, ${state.out.length} pieces came out.` : state.joined ? 'The pair was here: one piece out, and two stepped over.' : 'No pair here: the letter goes out as it is.', 20, view.height - 20);
      },
      says: (state) => `${state.out.length} pieces out, at place ${state.at}.`,
    },
  },
  { title: 'Joining along the row', steps: 30, rate: 3 },
);
```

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

## Three joins, by hand
Work three joins on paper, each on the row the one before it left.

The row is `aaabaab`: 97 97 97 98 97 97 98. First 97 97 becomes 256. Then 97 98 becomes 257. Then 256 98 becomes 258.

Watch the first join: three 97 in a row are not two pairs. And the third joins a piece that did not exist before the first.

The program shows its own rows once `BY_HAND` holds yours.

> **Then.** Work out the row after all three joins, and write it in `BY_HAND`.

```js start byhand.js on
// The row of 'aaabaab' after the three joins, as you worked it out on paper.
const BY_HAND = [];

const JOINS = [[97, 97, 256], [97, 98, 257], [256, 98, 258]];
if (BY_HAND.length) {
  let row = bytesOf('aaabaab');
  console.log('the bytes', row.join(' '));
  for (const [a, b, id] of JOINS) {
    row = join(row, a, b, id);
    console.log('join', a, b, 'into', id, ' gives', row.join(' '));
  }
  console.log('you wrote', BY_HAND.join(' '));
}
```
```js tests
{
  let row = bytesOf('aaabaab');
  for (const [a, b, id] of [[97, 97, 256], [97, 98, 257], [256, 98, 258]]) row = join(row, a, b, id);
  check('written down', () => BY_HAND.length > 0);
  check('as the three joins give it', () => BY_HAND, row);
}
```
```done
256 257 258. After the first join the third 97 was left alone, and it joined the 98 after it. One join changes what the next one finds.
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

const BY_HAND = [256, 257, 258];
```

## From the left, or the right?
`join` goes from left to right. It could as well go from the right: `7 7 7` would then be 7 and the new piece, not the new piece and 7.

Is that ever more than where the leftover stands? Could the two ways give rows of different lengths? Say what you think in `AS_LONG` first.

> **Then.** Write `joinFromRight(row, a, b, id)`, and say in `AS_LONG` whether the two ways always give rows as long as each other.

```js start right.js on
// true or false: whether join and joinFromRight always give rows of the same length.
const AS_LONG = null;

// The same as join, from the right end of the row to the left.
// out.unshift(x) puts x at the front of out.
function joinFromRight(row, a, b, id) {
  return join(row, a, b, id);
}

for (const row of [[7, 7, 7], [7, 7, 7, 7], [1, 2, 1, 2], [5, 5, 5, 6, 5, 5]]) {
  console.log(row.join(' '), ' from the left:', join(row, row[0], row[1], 9).join(' '),
    ' from the right:', joinFromRight(row, row[0], row[1], 9).join(' '));
}
```
```js tests
{
  check('from the right, the leftover is at the front', () => joinFromRight([7, 7, 7], 7, 7, 9), [7, 9]);
  check('four alike are two pieces either way', () => joinFromRight([7, 7, 7, 7], 7, 7, 9), [9, 9]);
  check('two that differ', () => joinFromRight([1, 2, 1, 2, 3], 1, 2, 9), [9, 9, 3]);
  check('at the very front', () => joinFromRight([1, 2, 3], 1, 2, 9), [9, 3]);
  check('a run in the middle', () => joinFromRight([5, 5, 5, 6, 5, 5], 5, 5, 9), [5, 9, 6, 9]);
  check('b and then a is no pair', () => joinFromRight([2, 1], 1, 2, 9), [2, 1]);
  const given = [7, 7, 7];
  check('the row it was given stays as it was', () => (joinFromRight(given, 7, 7, 9), given), [7, 7, 7]);
  check('as long as each other', () => AS_LONG, true);
}
```
```done
Always as long: only where a pair is twice the same byte can the two differ, and then only in where the leftover stands. Still, the pieces differ, so a tokenizer keeps to one way in training and in use.
```
```js answer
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

function joinFromRight(row, a, b, id) {
  const out = [];
  let i = row.length - 1;
  while (i >= 0) {
    if (i > 0 && row[i - 1] === a && row[i] === b) {
      out.unshift(id);
      i -= 2;
    } else {
      out.unshift(row[i]);
      i -= 1;
    }
  }
  return out;
}

const AS_LONG = true;
```

# One whole round
## Your own round
No program to finish here. All of this part goes into one function, and you write it whole. Look back if you must, but write it yourself: that shows what you know.

`oneRound(text)` does one round on a text. It takes the bytes, counts the pairs, finds the commonest, joins it into piece 256 all along the row, and gives back the new row.

The rules are the ones you have met. A pair with a space in it is not counted. Of pairs that come equally often, the one that came first in the row is taken. No piece is used twice. Where there is no pair at all, the bytes come back as they are.

```diagram
across
title: One round: a text becomes a row, shorter wherever its commonest pair stood
t[The text]:::0 --> b(Its bytes):::1
b --> c(Count the pairs, none with a space):::2
c --> m(Take the commonest: of a tie, the first in the row):::3
m --> j(Join it into 256 all along the row):::4
b --> j
j --> r[The new row]:::0
```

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

## In other writing
The same round on other writing. In Russian most letters are two bytes, and in Hindi three, and the letters of one script share their first bytes.

So what will the first piece be? In `кот и кошка`, and in `मेरा नाम`, will it spell a letter, or something less? Decide, then run.

> **Then.** Write `firstPiece(text)`: the two numbers the round joins into piece 256, or `null` where it joins none.

```js start other.js on
// The pair one round joins into piece 256, as its two numbers; null where there is no pair.
function firstPiece(text) {
  return null;
}

const decoder = new TextDecoder('utf-8', { ignoreBOM: true });
for (const text of ['the cat sat', 'кот и кошка', 'γάτα και γατάκι', 'मेरा नाम']) {
  const pair = firstPiece(text);
  const spelt = pair ? JSON.stringify(decoder.decode(new Uint8Array(pair))) : 'nothing';
  console.log(text, ' its first piece is', pair, 'which spells', spelt);
}
```
```js tests
{
  check('the commonest pair', () => firstPiece('aaab'), [97, 97]);
  check('of pairs as common, the first in the row', () => firstPiece('dcba'), [100, 99]);
  check('with no pair, nothing', () => firstPiece('a b'), null);
  check('in Russian, a whole letter', () => firstPiece('кот и кошка'), [208, 186]);
  check('in Greek, a whole letter', () => firstPiece('γάτα και γατάκι'), [206, 177]);
  check('in Hindi, the first two bytes of one', () => firstPiece('मेरा नाम'), [224, 164]);
}
```
```done
In Russian and Greek a whole letter. In Hindi two bytes of three, which alone spell no letter at all: nearly every Devanagari letter begins 224 164. A piece is bytes that come together, and need not be a letter.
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

function firstPiece(text) {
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
  return best === null ? null : best.split(',').map(Number);
}
```
