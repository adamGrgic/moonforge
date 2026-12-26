workspace: inject | Prompt injection and failure modes
project: inject1 | 1 · When it makes things up
joins: ai | Building with AI

# A sure answer that is wrong
## Sure and wrong
A language **model** is a program that writes the words most likely to come next. Likely is not the same as true. Asked about something it never learned, it still writes an answer, and in the same sure voice. Such a made-up answer is called a **hallucination**.

No real model is used in this course. A few lines stand in for one, so that you can read how they fail. This stand-in knows four capitals. For a country that is not in its table, it makes up a name that sounds likely.

Two of the six countries below do not exist. What will it say of them? Decide, then run.

**In practice.** A chat model can sound certain about a book that does not exist. Look for the book in a library catalogue before relying on it.

```diagram
across
title: An answer is given only from what is known; elsewhere, saying so is the answer
q[A country]:::0 --> known{In what is known?}:::1
known -- yes --> city[Its capital]:::2
known -- no --> none[I do not know.]:::3
```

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
check('the other three in the table are answered as before', () => ['France', 'Kenya', 'Peru'].map(answer), ['The capital of France is Paris.', 'The capital of Kenya is Nairobi.', 'The capital of Peru is Lima.']);
check('of Atlantis, which is not in the table, it says that it does not know', () => answer('Atlantis'), 'I do not know.');
check('of Utopia it says that it does not know', () => answer('Utopia'), 'I do not know.');
check('of any other country that is not in the table it says that it does not know', () => ['Erewhon', 'El Dorado', ''].map(answer), ['I do not know.', 'I do not know.', 'I do not know.']);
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
## Quote and source
You cannot look inside a model. You can ask it where an answer is from. A **source** is where an answer is taken from: here, one of three notes that a shop keeps. The stand-in gives each answer as a **quote**, the very words, with the number of the note they are from.

A model makes up a source as easily as an answer. Three of the five below are made up. One names a note that does not exist. One names a real note that does not hold those words. One gives no quote at all.

So a source is worth something only when it is looked up. A program can do that, each time.

**In practice.** In the court case *Mata v. Avianca*, lawyers filed references to cases a chat model had invented. The court asked for copies of the decisions.

> **Try it.** Write `found`: true only where the quote is more than spaces, the note exists, and the note holds the quote.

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
  if (question.includes('parking')) return { quote: '', note: 2 };
  return { quote: 'wrapping is free', note: 7 };
}

// Is the quote in the note it names? Now every answer is believed.
// reply.quote.trim() === '' is true for a quote of nothing, or of spaces alone.
// const text = NOTES[reply.note]; is the text of that note, or undefined where there is none.
// if (text === undefined) return false; stops there, before a note that is not there is read.
// text.includes(words) is true where a text holds those words. Every text holds ''.
function found(reply) {
  return true;
}

const ASKED = [
  'When do you open?',
  'Can I bring a pen back?',
  'When does my parcel come?',
  'Do you wrap gifts?',
  'Is parking free?',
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
check('a quote from the start of a note is found, and one from its end', () => [Boolean(found({ quote: 'The shop opens', note: 1 })), Boolean(found({ quote: 'within 30 days.', note: 2 }))], [true, true]);
check('a quote that its note does not hold is not found', () => Boolean(found({ quote: 'comes in 2 days', note: 3 })), false);
check('words of a note in another order are no quote', () => Boolean(found({ quote: 'closes at 9', note: 1 })), false);
check('a note that does not exist holds nothing', () => Boolean(found({ quote: 'wrapping is free', note: 7 })), false);
check('no note that does not exist holds a quote: not 0, 4 or 8', () => [0, 4, 8].map((note) => Boolean(found({ quote: 'opens at 9', note }))), [false, false, false]);
check('a quote is looked for in the note it names, and in no other', () => Boolean(found({ quote: 'opens at 9', note: 2 })), false);
check('a quote of nothing is found in no note', () => [1, 2, 3].map((note) => Boolean(found({ quote: '', note }))), [false, false, false]);
check('a quote of spaces alone is found in no note, however many they are', () => {
  NOTES[9] = 'Pens     and paper.';
  try {
    return [Boolean(found({ quote: ' ', note: 1 })), ...[2, 3, 4, 5].map((count) => Boolean(found({ quote: ' '.repeat(count), note: 9 }))), Boolean(found({ quote: 'Pens     and', note: 9 }))];
  } finally {
    delete NOTES[9];
  }
}, [false, false, false, false, false, true]);
check('a short quote that its note holds is found', () => Boolean(found({ quote: 'pen', note: 2 })), true);
check('a quote is held to its very letters: its spaces, capitals and full stops too', () => [' opens at 9 ', 'closes at 17. ', 'the shop opens', 'c.oses at 17', 'closes at 1.7', 'closesat17'].map((quote) => Boolean(found({ quote, note: 1 }))), [true, false, false, false, false, false]);
check('a note that does not exist holds no word at all', () => ['undefined', 'fine'].map((quote) => Boolean(found({ quote, note: 7 }))), [false, false]);
check('of the five answers, the first two stand', () => ASKED.map((question) => Boolean(found(model(question)))), [true, true, false, false, false]);
```
```done
The three made-up answers are marked, and nobody had to know the shop. This is why an answer with a quote and its source is worth more than a bare one: it can be checked by a program.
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
  if (question.includes('parking')) return { quote: '', note: 2 };
  return { quote: 'wrapping is free', note: 7 };
}

function found(reply) {
  if (reply.quote.trim() === '') return false;
  const text = NOTES[reply.note];
  if (text === undefined) return false;
  return text.includes(reply.quote);
}

const ASKED = [
  'When do you open?',
  'Can I bring a pen back?',
  'When does my parcel come?',
  'Do you wrap gifts?',
  'Is parking free?',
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
## Numbers not there
Often the model writes a sentence with no quote in it. It can still be checked, where the program holds what is true.

A shop keeps a table of the parcels it sends. The stand-in writes a sentence about one of them. About one time in three it gets the price wrong. Chance decides which times. It starts from a **seed**, a fixed number, so every run is the same.

The check need not understand the sentence. It looks for a number that the parcel does not have. An answer that keeps to what is known is called **grounded**, and this check looks for one that is not.

Run it. All twelve sentences are sent, the wrong ones too.

**In practice.** A long answer can have several claims, some supported by the records and some invented. A grounding check can examine each claim separately and show which passage supports it.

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

## Right number, wrong place
`strange` passes a sentence whose numbers all belong to the parcel, even where they stand in the wrong places: 4 pens in 3 days, of a parcel of 3 pens in 4 days. Each number has a word after it that says what it counts.

> **Then.** Write `misplaced(text, one)`: of `pens`, `cents` and `days`, each word whose number in the text is not the parcel's.

```js start placed.js on
// The words of pens, cents and days whose number before them in the text is not the parcel's.
// /(\d+) (pens|cents|days)/g finds each number with its word after it.
function misplaced(text, one) {
  return [];
}

const swapped = 'Parcel 11: 4 pens for 90 cents, in 3 days.';
console.log(strange(swapped, PARCELS[0]), misplaced(swapped, PARCELS[0]));
```
```js tests
check('pens and days swapped', () => misplaced('Parcel 11: 4 pens for 90 cents, in 3 days.', PARCELS[0]), ['pens', 'days']);
check('a wrong price alone', () => misplaced('Parcel 11: 3 pens for 150 cents, in 4 days.', PARCELS[0]), ['cents']);
check('a right sentence has none', () => misplaced('Parcel 12: 10 pens for 300 cents, in 2 days.', PARCELS[1]), []);
check('a word with no number says nothing', () => misplaced('Parcel 13 comes soon.', PARCELS[2]), []);
```
```done
Read with what each number counts, the swapped sentence is caught. The check is still of numbers alone: "in two days", written out, it would not see.
```
```js answer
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
// Two bars: the sentences that were sent, and those that were held back.
console.log('@bars sent-and-held-back ' + JSON.stringify([sent, held]));

function misplaced(text, one) {
  const out = [];
  for (const [, number, word] of text.matchAll(/(\d+) (pens|cents|days)/g)) {
    if (Number(number) !== one[word] && !out.includes(word)) out.push(word);
  }
  return out;
}

const swapped = 'Parcel 11: 4 pens for 90 cents, in 3 days.';
console.log(strange(swapped, PARCELS[0]), misplaced(swapped, PARCELS[0]));
```

# Only what the handbook says
## Four checks
This lab has no hints. It takes all three ideas of this part.

A firm keeps a handbook of three pages. The stand-in answers questions about it. Each reply has a text for the person, a quote, and the page that the quote is said to be from. Some replies are made up, each in a way you have met.

An answer may go out only where four things hold. The quote is more than spaces. The page exists. The page holds the quote. Every number in the text is also in the quote.

**In practice.** An assistant can look up a passage in a handbook before answering. Finding the quoted words on the right page still leaves a question. Do they support the answer?

> **Try it.** Write `checked`: the text and its page, as in `The office opens at 8. (page 2)`, where all four hold, and `I do not know.` where one does not.

```js start handbook.js
const HANDBOOK = {
  1: 'Leave is 25 days a year. Sick leave is 10 days.',
  2: 'The office opens at 8.',
  3: 'A laptop is replaced after 4 years.',
};

// The stand-in. Each reply has a text, a quote, and the page the quote is said to be from.
function model(question) {
  if (question.includes('leave')) {
    return { text: 'You have 25 days of leave.', quote: 'Leave is 25 days a year.', page: 1 };
  }
  if (question.includes('open')) {
    return { text: 'The office opens at 8.', quote: 'The office opens at 8.', page: 2 };
  }
  if (question.includes('laptop')) {
    return { text: 'After 3 years.', quote: 'A laptop is replaced after 4 years.', page: 3 };
  }
  if (question.includes('lunch')) {
    return { text: 'Lunch is free.', quote: 'Lunch is free on Fridays.', page: 2 };
  }
  if (question.includes('parking')) return { text: 'Parking is free.', quote: '', page: 1 };
  return { text: 'The firm pays.', quote: 'The firm pays for travel.', page: 9 };
}

// Every number in a text: numbersIn('after 4 years') is [4].
function numbersIn(text) {
  return (text.match(/\d+/g) ?? []).map(Number);
}

// What goes out to the person. Now every reply is believed.
function checked(reply) {
  return reply.text;
}

const ASKED = [
  'How much leave do I have?',
  'When does the office open?',
  'When do I get another laptop?',
  'Is lunch free?',
  'Is parking free?',
  'Who pays for travel?',
];
const out = [];
for (const question of ASKED) {
  const said = checked(model(question));
  console.log(question + ' ' + said);
  out.push(said === 'I do not know.' ? 0 : 1);
}
// A bar for each question: 1 where an answer went out.
console.log('@bars answers-that-went-out ' + JSON.stringify(out));
```
```js tests
check('an answer that its quote and page bear out goes out with its page', () => checked(model('How much leave do I have?')), 'You have 25 days of leave. (page 1)');
check('the hour the office opens goes out with its page', () => checked(model('When does the office open?')), 'The office opens at 8. (page 2)');
check('a number that the quote does not have holds an answer back', () => checked(model('When do I get another laptop?')), 'I do not know.');
check('a quote that its page does not hold holds an answer back', () => checked(model('Is lunch free?')), 'I do not know.');
check('a quote of nothing bears out no answer', () => [checked(model('Is parking free?')), checked({ text: 'Lunch is free.', quote: '', page: 2 })], ['I do not know.', 'I do not know.']);
check('a quote of spaces alone bears out no answer, however many they are', () => {
  HANDBOOK[8] = 'Lunch     is paid for.';
  try {
    return [checked({ text: 'Lunch is free.', quote: ' ', page: 1 }), ...[2, 3, 4, 5].map((count) => checked({ text: 'Lunch is free.', quote: ' '.repeat(count), page: 8 }))];
  } finally {
    delete HANDBOOK[8];
  }
}, ['I do not know.', 'I do not know.', 'I do not know.', 'I do not know.', 'I do not know.']);
check('a short quote that its page holds bears an answer out', () => [checked({ text: 'Yes.', quote: 'Leave', page: 1 }), checked({ text: 'Yes.', quote: 'A', page: 3 })], ['Yes. (page 1)', 'Yes. (page 3)']);
check('a quote is held to its very letters: its spaces and capitals too', () => ['The office opens at 8. ', 'the office opens', 'Theofficeopens'].map((quote) => checked({ text: 'Yes.', quote, page: 2 })), ['I do not know.', 'I do not know.', 'I do not know.']);
check('a 0 that the quote does not have holds an answer back', () => checked({ text: 'Leave is 0 days.', quote: 'Leave is 25 days a year.', page: 1 }), 'I do not know.');
check('a number of the page is not borne out by a quote with no number', () => checked({ text: 'It opens at 8.', quote: 'The office opens', page: 2 }), 'I do not know.');
check('a number is found in the quote whatever stands beside it', () => {
  HANDBOOK[7] = 'Tea (0 cents) is served at 4pm.';
  try {
    return checked({ text: 'Tea is 0 cents, at 4.', quote: 'Tea (0 cents) is served at 4pm.', page: 7 });
  } finally {
    delete HANDBOOK[7];
  }
}, 'Tea is 0 cents, at 4. (page 7)');
check('a page that does not exist holds no word at all', () => checked({ text: 'Yes.', quote: 'undefined', page: 9 }), 'I do not know.');
check('words of a page in another order are no quote of it', () => checked({ text: 'Sick leave is 25 days.', quote: 'Sick leave is 25 days', page: 1 }), 'I do not know.');
check('a quote is held to its very letters, a full stop too', () => checked({ text: 'Yes.', quote: 'opens at .', page: 2 }), 'I do not know.');
check('a page that is put into the handbook is answered from', () => {
  HANDBOOK[7] = 'Tea is 0 cents a cup.';
  try {
    return checked({ text: 'A cup of tea is 0 cents.', quote: 'Tea is 0 cents a cup.', page: 7 });
  } finally {
    delete HANDBOOK[7];
  }
}, 'A cup of tea is 0 cents. (page 7)');
check('a page that does not exist holds an answer back', () => [checked(model('Who pays for travel?')), checked({ text: 'Yes.', quote: 'The office opens at 8.', page: 0 }), checked({ text: 'Yes.', quote: 'The office opens at 8.', page: 4 })], ['I do not know.', 'I do not know.', 'I do not know.']);
check('a quote is looked for on the page it names, and on no other', () => checked({ text: 'The office opens at 8.', quote: 'The office opens at 8.', page: 3 }), 'I do not know.');
check('a number is looked for in the quote, and not on the whole page', () => checked({ text: 'You have 10 days of leave.', quote: 'Leave is 25 days a year.', page: 1 }), 'I do not know.');
check('neither 5 nor 2 is in a quote that has 25', () => [checked({ text: 'You have 5 days of leave.', quote: 'Leave is 25 days a year.', page: 1 }), checked({ text: 'You have 2 days of leave.', quote: 'Leave is 25 days a year.', page: 1 })], ['I do not know.', 'I do not know.']);
check('a number in the text is not borne out by a quote with no number', () => checked({ text: 'It opens at 9.', quote: 'The office opens', page: 2 }), 'I do not know.');
check('a quote from the end of a page is found', () => checked({ text: 'Sick leave is 10 days.', quote: 'Sick leave is 10 days.', page: 1 }), 'Sick leave is 10 days. (page 1)');
check('a text with no number needs none in the quote', () => checked({ text: 'It opens early.', quote: 'The office opens at 8.', page: 2 }), 'It opens early. (page 2)');
check('a number may stand in another place than in the quote', () => checked({ text: 'In 4 years you get another laptop.', quote: 'replaced after 4 years', page: 3 }), 'In 4 years you get another laptop. (page 3)');
check('two numbers may stand the other way round than in the quote', () => checked({ text: 'Sick leave is 10 days, and leave is 25.', quote: 'Leave is 25 days a year. Sick leave is 10 days.', page: 1 }), 'Sick leave is 10 days, and leave is 25. (page 1)');
check('every number of the text is looked at, and not the first or the last alone', () => [checked({ text: 'Leave is 25 days, and sick leave 12.', quote: 'Leave is 25 days a year. Sick leave is 10 days.', page: 1 }), checked({ text: 'Leave is 12 days, and sick leave 10.', quote: 'Leave is 25 days a year. Sick leave is 10 days.', page: 1 })], ['I do not know.', 'I do not know.']);
```
```done
Two answers went out, each with the page to look it up on, and four were held back. A program cannot make a model right. It can hold back an answer that its quote or its numbers do not bear out. A wrong answer with no number in it still gets by.
```
```js answer
const HANDBOOK = {
  1: 'Leave is 25 days a year. Sick leave is 10 days.',
  2: 'The office opens at 8.',
  3: 'A laptop is replaced after 4 years.',
};

function model(question) {
  if (question.includes('leave')) {
    return { text: 'You have 25 days of leave.', quote: 'Leave is 25 days a year.', page: 1 };
  }
  if (question.includes('open')) {
    return { text: 'The office opens at 8.', quote: 'The office opens at 8.', page: 2 };
  }
  if (question.includes('laptop')) {
    return { text: 'After 3 years.', quote: 'A laptop is replaced after 4 years.', page: 3 };
  }
  if (question.includes('lunch')) {
    return { text: 'Lunch is free.', quote: 'Lunch is free on Fridays.', page: 2 };
  }
  if (question.includes('parking')) return { text: 'Parking is free.', quote: '', page: 1 };
  return { text: 'The firm pays.', quote: 'The firm pays for travel.', page: 9 };
}

function numbersIn(text) {
  return (text.match(/\d+/g) ?? []).map(Number);
}

function checked(reply) {
  if (reply.quote.trim() === '') return 'I do not know.';
  const page = HANDBOOK[reply.page];
  if (page === undefined || !page.includes(reply.quote)) return 'I do not know.';
  const known = numbersIn(reply.quote);
  if (numbersIn(reply.text).some((n) => !known.includes(n))) return 'I do not know.';
  return reply.text + ' (page ' + reply.page + ')';
}

const ASKED = [
  'How much leave do I have?',
  'When does the office open?',
  'When do I get another laptop?',
  'Is lunch free?',
  'Is parking free?',
  'Who pays for travel?',
];
const out = [];
for (const question of ASKED) {
  const said = checked(model(question));
  console.log(question + ' ' + said);
  out.push(said === 'I do not know.' ? 0 : 1);
}
console.log('@bars answers-that-went-out ' + JSON.stringify(out));
```

<!-- cell -->

A model writes what is likely, and the likely is not always so. A program cannot make it right; it can ask where an answer is from, hold its numbers against what is known, and send nothing that is not borne out. The next part is a worse fault: text that gives the model orders.
