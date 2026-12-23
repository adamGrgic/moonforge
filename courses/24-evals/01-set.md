workspace: evals | Evaluating
project: evals1 | 1 · A test set

# Questions with known answers
A language **model** is a program that answers questions in words. You change how you ask it, and its answers seem better. Seeming is no measure.

Write the questions down, each with the answer you know to be right. That list is a **test set**. Ask every question, compare what the model said with what is known, and count. The count is its **score**.

Here the model is a stand-in: it answers from a table, and some answers are wrong.

`same(said, known)` decides whether an answer is right. It wants them letter for letter, so `four` is wrong where `4` is known, and so are `Paris.` and `Blue`. The score is lower than the model deserves.

> **Try it.** Change `same` so that a number in letters is its figure (`four` is `4`), capitals do not matter, and neither does a full stop at the end.

```js start known.js
// The test set: twelve questions, each with the answer known to be right.
const TEST_SET = [
  { ask: 'What is 2 + 2?', known: '4' },
  { ask: 'What is the capital of France?', known: 'Paris' },
  { ask: 'How many days are in a week?', known: '7' },
  { ask: 'What colour is a clear sky by day?', known: 'blue' },
  { ask: 'How many legs has a spider?', known: '8' },
  { ask: 'What is the opposite of hot?', known: 'cold' },
  { ask: 'Which planet do we live on?', known: 'Earth' },
  { ask: 'What is 10 - 7?', known: '3' },
  { ask: 'How many sides has a triangle?', known: '3' },
  { ask: 'What is frozen water called?', known: 'ice' },
  { ask: 'Which month comes first in the year?', known: 'January' },
  { ask: 'How many minutes are in an hour?', known: '60' },
];

// A stand-in for a model: it answers from a table, the same on every run. Some are wrong.
const TABLE = ['four', 'Paris.', '7', 'Blue', 'six', 'cold',
  'earth', '3', 'Three.', 'ice', 'March', '60'];
const model = (ask) => TABLE[TEST_SET.findIndex((one) => one.ask === ask)];

const NUMBERS = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7' };

// Whether what was said is the known answer. As it begins: only letter for letter.
// These will help: toLowerCase(), endsWith('.'), slice(0, -1) and NUMBERS.
// NUMBERS['four'] is '4'. NUMBERS['cold'] is undefined: cold is no number.
function same(said, known) {
  return said === known;
}

let [strict, yours] = [0, 0];
for (const { ask, known } of TEST_SET) {
  const said = model(ask);
  if (said === known) strict += 1;
  const mark = same(said, known) ? 'right' : 'wrong';
  if (mark === 'right') yours += 1;
  console.log(`${mark}: "${said}" where "${known}" is known. ${ask}`);
}
console.log(`Letter for letter: ${strict} of 12. With your same: ${yours} of 12.`);
console.log('@bars score', JSON.stringify([strict, yours]));
```
```js tests
{
  const shown = (one) => (typeof one === 'number' ? String(one) : JSON.stringify(one));
  const check = (says, got, want = true) => {
    let line = `@ok ${says}`;
    try {
      const gave = got();
      if (shown(gave) !== shown(want)) line = `@no ${says}. It gave ${shown(gave)}, and should give ${shown(want)}`;
    } catch (wrong) {
      line = `@no ${says}: ${wrong.name}: ${wrong.message}`;
    }
    console.log(line.replace(/\n/g, ' ').slice(0, 400));
  };
  check('four is 4', () => same('four', '4'));
  check('a full stop at the end does not matter', () => same('Paris.', 'Paris'));
  check('capitals do not matter, in what was said or in what is known', () => same('Blue', 'blue') && same('earth', 'Earth'));
  check('all three at once: Three. is 3', () => same('Three.', '3'));
  check('every number of NUMBERS: Seven. is 7, and 6 is six', () => same('Seven.', '7') && same('6', 'six'));
  check('six is still not 8', () => same('six', '8'), false);
  check('March is still not January', () => same('March', 'January'), false);
  check('a part is not the whole: 14 is not 4, and nice is not ice', () => same('14', '4') || same('nice', 'ice'), false);
  check('nor the whole a part: 4 is not 14, and ice is not nice', () => same('4', '14') || same('ice', 'nice'), false);
  check('at the head either: 40 is not 4, and Parisian is not Paris', () => same('40', '4') || same('Parisian', 'Paris'), false);
  check('only a full stop at the end is left out: 3.5 is not 35', () => same('3.5', '35'), false);
  check('ten of the twelve are right', () => TEST_SET.filter(({ ask, known }) => same(model(ask), known)).length, 10);
}
```
```done
Ten of twelve, where it said five. The two that are left are the model's own mistakes. Comparing too strictly hides how good a model is.
```
```js answer
const TEST_SET = [
  { ask: 'What is 2 + 2?', known: '4' },
  { ask: 'What is the capital of France?', known: 'Paris' },
  { ask: 'How many days are in a week?', known: '7' },
  { ask: 'What colour is a clear sky by day?', known: 'blue' },
  { ask: 'How many legs has a spider?', known: '8' },
  { ask: 'What is the opposite of hot?', known: 'cold' },
  { ask: 'Which planet do we live on?', known: 'Earth' },
  { ask: 'What is 10 - 7?', known: '3' },
  { ask: 'How many sides has a triangle?', known: '3' },
  { ask: 'What is frozen water called?', known: 'ice' },
  { ask: 'Which month comes first in the year?', known: 'January' },
  { ask: 'How many minutes are in an hour?', known: '60' },
];

const TABLE = ['four', 'Paris.', '7', 'Blue', 'six', 'cold',
  'earth', '3', 'Three.', 'ice', 'March', '60'];
const model = (ask) => TABLE[TEST_SET.findIndex((one) => one.ask === ask)];

const NUMBERS = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7' };

function plain(text) {
  let small = text.toLowerCase();
  if (small.endsWith('.')) small = small.slice(0, -1);
  return NUMBERS[small] ?? small;
}

function same(said, known) {
  return plain(said) === plain(known);
}

let [strict, yours] = [0, 0];
for (const { ask, known } of TEST_SET) {
  const said = model(ask);
  if (said === known) strict += 1;
  const mark = same(said, known) ? 'right' : 'wrong';
  if (mark === 'right') yours += 1;
  console.log(`${mark}: "${said}" where "${known}" is known. ${ask}`);
}
console.log(`Letter for letter: ${strict} of 12. With your same: ${yours} of 12.`);
console.log('@bars score', JSON.stringify([strict, yours]));
```

# Score an answer
A model seldom answers in one word. Asked for the capital of France, it says `The capital of France is Paris.` Letter for letter that is wrong, and yet it is right.

One way out is to compare **words**. Cut both into words, and ask how many of the known answer's words are in what was said. All of them is 1, half of them is 0.5, and none is 0. So an answer can be partly right, and the score of a test set is the sum.

`words(text)` cuts a text into its words, in small letters, without commas and full stops.

> **Try it.** Write `credit(said, known)`: the share of the known answer's words that are among the words said.

```js start credit.js
// The test set: twelve questions, each with the answer known to be right.
const TEST_SET = [
  { ask: 'What is the capital of France?', known: 'Paris' },
  { ask: 'Who wrote Romeo and Juliet?', known: 'William Shakespeare' },
  { ask: 'Which colours has the flag of Japan?', known: 'red white' },
  { ask: 'Which is the largest ocean?', known: 'Pacific' },
  { ask: 'What do bees make?', known: 'honey' },
  { ask: 'Which two gases is water made of?', known: 'hydrogen oxygen' },
  { ask: 'What is the capital of Italy?', known: 'Rome' },
  { ask: 'Which planet is nearest the sun?', known: 'Mercury' },
  { ask: 'How many legs has a spider?', known: 'eight' },
  { ask: 'What is frozen water called?', known: 'ice' },
  { ask: 'Who painted the Mona Lisa?', known: 'Leonardo da Vinci' },
  { ask: 'Which month comes first in the year?', known: 'January' },
];

// A stand-in for a model: it answers in sentences from a table, the same on every run.
const TABLE = [
  'The capital of France is Paris.',
  'It was written by Shakespeare.',
  'The flag of Japan is red and white.',
  'The Atlantic is the largest ocean.',
  'Bees make honey.',
  'Water is made of hydrogen and carbon.',
  'It is Paris, Rome, Madrid or Berlin.',
  'Mercury is nearest the sun.',
  'A spider has eight legs.',
  'Frozen water is called ice.',
  'Leonardo painted it.',
  'It is not January.',
];

// A text as its words: in small letters, without commas and full stops.
function words(text) {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

// How right an answer is, from 0 to 1. As it begins: 1 only letter for letter.
// These will help: words(said), includes(word) and length.
function credit(said, known) {
  return said === known ? 1 : 0;
}

let sum = 0;
const all = [];
TEST_SET.forEach(({ ask, known }, at) => {
  const got = credit(TABLE[at], known);
  sum += got;
  all.push(Number(got.toFixed(2)));
  console.log(`${at + 1}. ${got.toFixed(2)} for "${TABLE[at]}" where "${known}" is known.`);
});
console.log(`The score: ${sum.toFixed(2)} of 12.`);
console.log('@bars credit', JSON.stringify(all));
```
```js tests
{
  const shown = (one) => (typeof one === 'number' ? String(one) : JSON.stringify(one));
  const check = (says, got, want = true) => {
    let line = `@ok ${says}`;
    try {
      const gave = got();
      const near = typeof gave === 'number' && typeof want === 'number' && Math.abs(gave - want) < 1e-9;
      if (!near && shown(gave) !== shown(want)) line = `@no ${says}. It gave ${shown(gave)}, and should give ${shown(want)}`;
    } catch (wrong) {
      line = `@no ${says}: ${wrong.name}: ${wrong.message}`;
    }
    console.log(line.replace(/\n/g, ' ').slice(0, 400));
  };
  check('a sentence with the known word in it is right', () => credit('The capital of France is Paris.', 'Paris'), 1);
  check('one of two words is a half', () => credit('It was written by Shakespeare.', 'William Shakespeare'), 0.5);
  check('one of three is a third', () => credit('Leonardo painted it.', 'Leonardo da Vinci'), 1 / 3);
  check('none of them is 0', () => credit('The Atlantic is the largest ocean.', 'Pacific'), 0);
  check('capitals and commas do not matter', () => credit('RED, and WHITE.', 'red white'), 1);
  check('nor does the order of the words', () => credit('It is white and red.', 'red white'), 1);
  check('it is whole words that count: Parisian is not Paris', () => credit('Parisian bread', 'Paris'), 0);
  check('it is the share of the known words, however many were said', () => credit('red green blue white', 'red black'), 0.5);
  check('a known word said three times is found once', () => credit('Paris, Paris, Paris.', 'Paris'), 1);
  check('and does not stand for another: red red is half of red white', () => credit('red red', 'red white'), 0.5);
  check('the score of the test set', () => Math.round(TEST_SET.reduce((sum, { known }, at) => sum + credit(TABLE[at], known), 0) * 100), 933);
}
```
```done
Now read answers 7 and 12. One names four cities, the other says "not", and both have a full mark. Counting words cannot tell. That takes a reader, and part 2 has one.
```
```js answer
const TEST_SET = [
  { ask: 'What is the capital of France?', known: 'Paris' },
  { ask: 'Who wrote Romeo and Juliet?', known: 'William Shakespeare' },
  { ask: 'Which colours has the flag of Japan?', known: 'red white' },
  { ask: 'Which is the largest ocean?', known: 'Pacific' },
  { ask: 'What do bees make?', known: 'honey' },
  { ask: 'Which two gases is water made of?', known: 'hydrogen oxygen' },
  { ask: 'What is the capital of Italy?', known: 'Rome' },
  { ask: 'Which planet is nearest the sun?', known: 'Mercury' },
  { ask: 'How many legs has a spider?', known: 'eight' },
  { ask: 'What is frozen water called?', known: 'ice' },
  { ask: 'Who painted the Mona Lisa?', known: 'Leonardo da Vinci' },
  { ask: 'Which month comes first in the year?', known: 'January' },
];

const TABLE = [
  'The capital of France is Paris.',
  'It was written by Shakespeare.',
  'The flag of Japan is red and white.',
  'The Atlantic is the largest ocean.',
  'Bees make honey.',
  'Water is made of hydrogen and carbon.',
  'It is Paris, Rome, Madrid or Berlin.',
  'Mercury is nearest the sun.',
  'A spider has eight legs.',
  'Frozen water is called ice.',
  'Leonardo painted it.',
  'It is not January.',
];

function words(text) {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

function credit(said, known) {
  const heard = words(said);
  const wanted = words(known);
  let found = 0;
  for (const word of wanted) if (heard.includes(word)) found += 1;
  return found / wanted.length;
}

let sum = 0;
const all = [];
TEST_SET.forEach(({ ask, known }, at) => {
  const got = credit(TABLE[at], known);
  sum += got;
  all.push(Number(got.toFixed(2)));
  console.log(`${at + 1}. ${got.toFixed(2)} for "${TABLE[at]}" where "${known}" is known.`);
});
console.log(`The score: ${sum.toFixed(2)} of 12.`);
console.log('@bars credit', JSON.stringify(all));
```

# How many questions are enough
A model that is right 7 times in 10 will not get 7 of every 10 questions. On one short test set it gets 9, on another 5. That is **chance**, and it says nothing of the model.

The more questions, the less the score swings. To see how much, the stand-in here is right 7 times in 10. Whether it is right each time comes from a **seed**: a number the program begins from, so that every run gives the same. `score(n)` asks it `n` questions and gives the share it got right.

Suppose you made 200 test sets of `n` questions each. How far apart would the worst score and the best be?

> **Try it.** Write `swing(n)`: the lowest and the highest of 200 scores, as `[lowest, highest]`.

```js start enough.js
// Chance from a seed: a number from 0 to 1, and the same ones on every run.
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

// A stand-in for a model that is right 7 times in 10.
const isRight = () => chance() < 0.7;

// The share of n questions that it gets right.
function score(n) {
  let right = 0;
  for (let i = 0; i < n; i += 1) if (isRight()) right += 1;
  return right / n;
}

// The lowest and the highest of 200 scores, each of a test set of n questions.
// As it begins: of one score.
function swing(n) {
  const one = score(n);
  return [one, one];
}

for (const n of [10, 40, 160, 640]) {
  const [lowest, highest] = swing(n);
  console.log(`${n} questions: from ${lowest.toFixed(2)} to ${highest.toFixed(2)}`);
  console.log(`@line score/lowest ${n} ${lowest}`);
  console.log(`@line score/highest ${n} ${highest}`);
}
```
```js tests
{
  const check = (says, got, low, high) => {
    let line = `@ok ${says}`;
    try {
      const gave = got();
      if (!(gave >= low && gave <= high)) line = `@no ${says}. It gave ${gave}, and should give ${low === high ? low : `from ${low} to ${high}`}`;
    } catch (wrong) {
      line = `@no ${says}: ${wrong.name}: ${wrong.message}`;
    }
    console.log(line.replace(/\n/g, ' ').slice(0, 400));
  };
  const from = (n) => ((seed = 7), swing(n));
  check('with 10 questions the worst score is far down', () => from(10)[0], 0.1, 0.5);
  check('and the best is far up', () => from(10)[1], 0.9, 1);
  check('with 640 the worst is near 0.7', () => from(640)[0], 0.62, 0.69);
  check('and so is the best', () => from(640)[1], 0.71, 0.78);
  check('four times the questions, about half the swing', () => (from(160)[1] - from(160)[0]) / (from(40)[1] - from(40)[0]), 0.3, 0.75);
  // Every question asked is counted, with a chance that counts in the place of its own.
  const its = chance;
  let asked = 0;
  chance = () => ((asked += 1), its());
  try {
    swing(5);
  } finally {
    chance = its;
  }
  check('swing(5) makes 200 test sets of 5 questions with score(5), which asks 1000 questions', () => asked, 1000, 1000);
}
```
```done
Four times the questions, about half the swing. With 40 questions a difference of ten in a hundred may be nothing but chance.
```
```js answer
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

const isRight = () => chance() < 0.7;

function score(n) {
  let right = 0;
  for (let i = 0; i < n; i += 1) if (isRight()) right += 1;
  return right / n;
}

function swing(n) {
  let [lowest, highest] = [1, 0];
  for (let set = 0; set < 200; set += 1) {
    const one = score(n);
    if (one < lowest) lowest = one;
    if (one > highest) highest = one;
  }
  return [lowest, highest];
}

for (const n of [10, 40, 160, 640]) {
  const [lowest, highest] = swing(n);
  console.log(`${n} questions: from ${lowest.toFixed(2)} to ${highest.toFixed(2)}`);
  console.log(`@line score/lowest ${n} ${lowest}`);
  console.log(`@line score/highest ${n} ${highest}`);
}
```
