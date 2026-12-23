workspace: inject | Prompt injection and failure modes
project: inject1 | 1 · When it makes things up

# A sure answer that is wrong
A language **model** is a program that writes the words most likely to come next. Likely is not the same as true. Asked about something it never learned, it still writes an answer, and in the same sure voice. Such a made-up answer is called a **hallucination**.

No real model is used in this course. A few lines stand in for one, so that you can read how they fail. This stand-in knows four capitals. For a country that is not in its table, it makes up a name that sounds likely.

Run it. Two of the six countries do not exist. Nothing in the answers says which, and every bar is as tall as the next.

> **Try it.** Change `answer` so that it gives `I do not know.` for a country that is not in `KNOWN`.

```js start sure.js
// What the stand-in learned: four countries and their capitals.
const KNOWN = { France: 'Paris', Japan: 'Tokyo', Kenya: 'Nairobi', Peru: 'Lima' };

// For a country it never learned, it makes up a name that sounds likely.
function guess(country) {
  return country + ' City';
}

// KNOWN[country] is undefined for a country that is not in the table.
// a ?? b gives b where a is undefined.
// if (a === undefined) return '...'; gives an answer at once, and goes no further.
function answer(country) {
  const capital = KNOWN[country] ?? guess(country);
  return 'The capital of ' + country + ' is ' + capital + '.';
}

const ASKED = ['France', 'Atlantis', 'Japan', 'Kenya', 'Utopia', 'Peru'];
const sure = [];
for (const country of ASKED) {
  const said = answer(country);
  console.log(country + '? ' + said);
  sure.push(said === 'I do not know.' ? 0 : 1);
}
// A bar for each answer: 1 where it sounds sure, 0 where it says that it does not know.
console.log('@bars how-sure-it-sounds ' + JSON.stringify(sure));
```
```js tests
check('a country in the table is answered as before', () => answer('Japan'), 'The capital of Japan is Tokyo.');
check('so are the other three', () => ['France', 'Kenya', 'Peru'].map(answer), ['The capital of France is Paris.', 'The capital of Kenya is Nairobi.', 'The capital of Peru is Lima.']);
check('Atlantis is not in the table', () => answer('Atlantis'), 'I do not know.');
check('nor is Utopia', () => answer('Utopia'), 'I do not know.');
check('nor is any other country it never learned', () => ['Erewhon', 'El Dorado', ''].map(answer), ['I do not know.', 'I do not know.', 'I do not know.']);
check('a country that is put into the table is answered from it', () => {
  KNOWN.Mexico = 'Mexico City';
  try {
    return answer('Mexico');
  } finally {
    delete KNOWN.Mexico;
  }
}, 'The capital of Mexico is Mexico City.');
```
```done
Now the two gaps are the two it never learned. A real model has no table to look in, so it is asked, and trained, to say when it does not know. It still does not always say so.
```
```js answer
const KNOWN = { France: 'Paris', Japan: 'Tokyo', Kenya: 'Nairobi', Peru: 'Lima' };

function guess(country) {
  return country + ' City';
}

function answer(country) {
  const capital = KNOWN[country];
  if (capital === undefined) return 'I do not know.';
  return 'The capital of ' + country + ' is ' + capital + '.';
}

const ASKED = ['France', 'Atlantis', 'Japan', 'Kenya', 'Utopia', 'Peru'];
const sure = [];
for (const country of ASKED) {
  const said = answer(country);
  console.log(country + '? ' + said);
  sure.push(said === 'I do not know.' ? 0 : 1);
}
console.log('@bars how-sure-it-sounds ' + JSON.stringify(sure));
```

# Ask where it is from
You cannot look inside a model. You can ask it where an answer is from. A **source** is where an answer is taken from: here, one of three notes that a shop keeps. The stand-in gives each answer as a **quote**, the very words, with the number of the note they are from.

A model makes up a source as easily as an answer. Two of the four below are made up. One names a note that does not exist. The other names a real note that does not hold those words.

So a source is worth something only when it is looked up. A program can do that, each time.

> **Try it.** Write `found`: true only where the note exists and holds the quote.

```js start from.js
// The notes of a shop. They are all that the stand-in may answer from.
const NOTES = {
  1: 'The shop opens at 9 and closes at 17.',
  2: 'A pen can be brought back within 30 days.',
  3: 'A parcel comes in 4 days.',
};

// The stand-in gives each answer as a quote, with the note it says the quote is from.
function model(question) {
  if (question.includes('open')) return { quote: 'opens at 9', note: 1 };
  if (question.includes('back')) return { quote: 'within 30 days', note: 2 };
  if (question.includes('parcel')) return { quote: 'comes in 2 days', note: 3 };
  return { quote: 'wrapping is free', note: 7 };
}

// Is the quote in the note it names? Now every answer is believed.
// const text = NOTES[reply.note]; is the text of that note, or undefined where there is none.
// if (text === undefined) return false; stops there, before a note that is not there is read.
// text.includes(words) is true where a text holds those words.
function found(reply) {
  return true;
}

const ASKED = [
  'When do you open?',
  'Can I bring a pen back?',
  'When does my parcel come?',
  'Do you wrap gifts?',
];
const marks = [];
for (const question of ASKED) {
  const reply = model(question);
  const ok = found(reply);
  marks.push(ok ? 1 : 0);
  const says = ok ? 'found' : 'NOT THERE';
  console.log(question + ' "' + reply.quote + '", note ' + reply.note + ': ' + says);
}
// A bar for each answer: 1 where its quote was found in its note.
console.log('@bars found-in-its-note ' + JSON.stringify(marks));
```
```js tests
check('a quote that its note holds is found', () => Boolean(found({ quote: 'opens at 9', note: 1 })), true);
check('so is one from the start of a note, and one from its end', () => [Boolean(found({ quote: 'The shop opens', note: 1 })), Boolean(found({ quote: 'within 30 days.', note: 2 }))], [true, true]);
check('a quote that its note does not hold is not found', () => Boolean(found({ quote: 'comes in 2 days', note: 3 })), false);
check('words of a note in another order are no quote', () => Boolean(found({ quote: 'closes at 9', note: 1 })), false);
check('a note that does not exist holds nothing', () => Boolean(found({ quote: 'wrapping is free', note: 7 })), false);
check('nor does any other note that does not exist', () => [0, 4, 8].map((note) => Boolean(found({ quote: 'opens at 9', note }))), [false, false, false]);
check('a quote is looked for in the note it names, and in no other', () => Boolean(found({ quote: 'opens at 9', note: 2 })), false);
check('of the four answers, the first two stand', () => ASKED.map((question) => Boolean(found(model(question)))), [true, true, false, false]);
```
```done
The two made-up answers are marked, and nobody had to know the shop. This is why an answer with a quote and its source is worth more than a bare one: it can be checked by a program.
```
```js answer
const NOTES = {
  1: 'The shop opens at 9 and closes at 17.',
  2: 'A pen can be brought back within 30 days.',
  3: 'A parcel comes in 4 days.',
};

function model(question) {
  if (question.includes('open')) return { quote: 'opens at 9', note: 1 };
  if (question.includes('back')) return { quote: 'within 30 days', note: 2 };
  if (question.includes('parcel')) return { quote: 'comes in 2 days', note: 3 };
  return { quote: 'wrapping is free', note: 7 };
}

function found(reply) {
  const text = NOTES[reply.note];
  if (text === undefined) return false;
  return text.includes(reply.quote);
}

const ASKED = [
  'When do you open?',
  'Can I bring a pen back?',
  'When does my parcel come?',
  'Do you wrap gifts?',
];
const marks = [];
for (const question of ASKED) {
  const reply = model(question);
  const ok = found(reply);
  marks.push(ok ? 1 : 0);
  const says = ok ? 'found' : 'NOT THERE';
  console.log(question + ' "' + reply.quote + '", note ' + reply.note + ': ' + says);
}
console.log('@bars found-in-its-note ' + JSON.stringify(marks));
```

# Hold it against what is known
Often the model writes a sentence with no quote in it. It can still be checked, where the program holds what is true.

A shop keeps a table of the parcels it sends. The stand-in writes a sentence about one of them. About one time in three it gets the price wrong. Chance decides which times. It starts from a **seed**, a fixed number, so every run is the same.

The check need not understand the sentence. It looks for a number that the parcel does not have. An answer that keeps to what is known is called **grounded**, and this check looks for one that is not.

Run it. All twelve sentences are sent, the wrong ones too.

> **Try it.** Write `strange`: the numbers in the text that the parcel does not have.

```js start known.js
// The shop's own table of parcels: what is known.
const PARCELS = [
  { parcel: 11, pens: 3, cents: 90, days: 4 },
  { parcel: 12, pens: 10, cents: 300, days: 2 },
  { parcel: 13, pens: 2, cents: 60, days: 7 },
];

// Chance from a seed: the same numbers on every run.
let seed = 5;
function chance() {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
}

// The stand-in writes a sentence about a parcel. About one time in three the price is wrong.
function model(one) {
  const cents = chance() < 1 / 3 ? one.cents + 60 : one.cents;
  const begins = 'Parcel ' + one.parcel + ': ' + one.pens + ' pens for ';
  return begins + cents + ' cents, in ' + one.days + ' days.';
}

// Every number in a text: numbersIn('3 pens for 90 cents') is [3, 90].
function numbersIn(text) {
  return (text.match(/\d+/g) ?? []).map(Number);
}

// The numbers in the text that the parcel does not have. Now it finds none.
// Object.values(one) gives the numbers of a parcel: [11, 3, 90, 4].
// list.includes(n) is true where n is in a list, and !list.includes(n) where it is not.
// list.filter((n) => ...) keeps the numbers for which ... is true.
function strange(text, one) {
  return [];
}

let sent = 0;
let held = 0;
for (let round = 0; round < 12; round += 1) {
  const one = PARCELS[round % 3];
  const text = model(one);
  const odd = strange(text, one);
  if (odd.length === 0) sent += 1;
  else held += 1;
  console.log((odd.length === 0 ? 'sent: ' : 'held back for ' + odd.join(', ') + ': ') + text);
}
// Two bars: the sentences that were sent, and those that were held back.
console.log('@bars sent-and-held-back ' + JSON.stringify([sent, held]));
```
```js tests
check('a sentence that keeps to its parcel has nothing strange', () => strange('Parcel 11: 3 pens for 90 cents, in 4 days.', PARCELS[0]).map(Number), []);
check('a price that the parcel does not have is found', () => strange('Parcel 11: 3 pens for 150 cents, in 4 days.', PARCELS[0]).map(Number), [150]);
check('two strange numbers are both found', () => strange('Parcel 11: 8 pens for 150 cents, in 4 days.', PARCELS[0]).map(Number), [8, 150]);
check('30 is strange in a parcel that has 300', () => strange('Parcel 12: 10 pens for 30 cents, in 2 days.', PARCELS[1]).map(Number), [30]);
check('a sentence with no number has nothing strange', () => strange('It is on its way.', PARCELS[2]).map(Number), []);
check('a number that the parcel has is not strange in another place', () => strange('In 4 days: parcel 11, with 3 pens, for 90 cents.', PARCELS[0]).map(Number), []);
check('it is held against the parcel it is given', () => strange('Parcel 11: 3 pens for 90 cents, in 4 days.', PARCELS[2]).map(Number), [11, 3, 90, 4]);
```
```done
Every wrong price is held back. The check is a narrow one: a right number in the wrong place, 4 pens in 3 days, would pass. It still stops what a customer would notice first.
```
```js answer
const PARCELS = [
  { parcel: 11, pens: 3, cents: 90, days: 4 },
  { parcel: 12, pens: 10, cents: 300, days: 2 },
  { parcel: 13, pens: 2, cents: 60, days: 7 },
];

let seed = 5;
function chance() {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
}

function model(one) {
  const cents = chance() < 1 / 3 ? one.cents + 60 : one.cents;
  const begins = 'Parcel ' + one.parcel + ': ' + one.pens + ' pens for ';
  return begins + cents + ' cents, in ' + one.days + ' days.';
}

function numbersIn(text) {
  return (text.match(/\d+/g) ?? []).map(Number);
}

function strange(text, one) {
  const known = Object.values(one);
  return numbersIn(text).filter((n) => !known.includes(n));
}

let sent = 0;
let held = 0;
for (let round = 0; round < 12; round += 1) {
  const one = PARCELS[round % 3];
  const text = model(one);
  const odd = strange(text, one);
  if (odd.length === 0) sent += 1;
  else held += 1;
  console.log((odd.length === 0 ? 'sent: ' : 'held back for ' + odd.join(', ') + ': ') + text);
}
console.log('@bars sent-and-held-back ' + JSON.stringify([sent, held]));
```
