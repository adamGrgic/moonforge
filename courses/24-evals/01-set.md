workspace: evals | Evaluating
project: evals1 | 1 · A test set
joins: ai | Building with AI

# Questions with known answers
## Same, or not
A language **model** is a program that answers questions in words. You change how you ask it, and its answers seem better. Seeming is no measure.

Write the questions down, each with the answer you know to be right. That list is a **test set**. Ask every question, compare what the model said with what is known, and count. The count is its **score**.

Here the model is a stand-in that answers from a table.

`same(said, known)` decides whether an answer is right. It wants them letter for letter, so `four` is wrong where `4` is known, and so are `Paris.` and `Blue`. The score is lower than the model deserves.

**In practice.** The public maths test GSM8K gives questions with worked answers. Different models can try the same questions and have their final numbers checked against the same answers.

> **Try it.** Change `same` so that a number of `NUMBERS` is its figure (`four` is `4`), capitals do not matter, and neither does a full stop at the end.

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
  check('four is 4', () => same('four', '4'));
  check('a full stop at the end does not matter', () => same('Paris.', 'Paris'));
  check('capitals do not matter, in what was said or in what is known', () => same('Blue', 'blue') && same('earth', 'Earth'));
  check('all three at once: Three. is 3', () => same('Three.', '3'));
  check('every number of NUMBERS is its figure: those that are not', () => Object.keys(NUMBERS).filter((word) => !same(word, NUMBERS[word])), []);
  check('whichever of the two is in letters: 6 is six, and Seven. is 7', () => same('6', 'six') && same('Seven.', '7'));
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

## More than one right answer
Some questions have several right answers: the sky is blue or light blue, we live on Earth or the Earth. A test set may keep a list of them, and an answer is right where it is the same as any.

> **Then.** Write `sameAny(said, knowns)`: whether `same` holds for any answer of the list.

```js start several.js on
// Right where what was said is the same as any of the known answers.
function sameAny(said, knowns) {
  return same(said, knowns[0]);
}

console.log(sameAny('the Earth', ['Earth', 'the Earth']));
console.log(sameAny('Light blue.', ['blue', 'light blue']));
```
```js tests
check('the second of two', () => sameAny('the Earth', ['Earth', 'the Earth']), true);
check('with what same forgives', () => sameAny('Light blue.', ['blue', 'light blue']), true);
check('none of them', () => sameAny('Mars', ['Earth', 'the Earth']), false);
check('an empty list has no right answer', () => sameAny('x', []), false);
```
```done
A test set that knows only one way to be right marks a good answer wrong, and a model that says it otherwise looks worse than it is. Write down every answer you would accept.
```
```js answer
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

function plain(text) {
  let small = text.toLowerCase();
  if (small.endsWith('.')) small = small.slice(0, -1);
  return NUMBERS[small] ?? small;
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

function same(said, known) {
  return plain(said) === plain(known);
}

function sameAny(said, knowns) {
  return knowns.some((known) => same(said, known));
}

console.log(sameAny('the Earth', ['Earth', 'the Earth']));
console.log(sameAny('Light blue.', ['blue', 'light blue']));
```

# Score an answer
## Partial credit
A model seldom answers in one word. Asked for the capital of France, it says `The capital of France is Paris.` Letter for letter that is wrong, and yet it is right.

One way out is to compare **words**. Cut both into words, and ask how many of the known answer's words are in what was said. All of them is 1, half of them is 0.5, and none is 0. So an answer can be partly right, and the score of a test set is the sum.

`words(text)` cuts a text into its words, in small letters, without commas and full stops.

**Decide, then run.** What will `Paris is wrong.` get where `Paris` is known? Put it in `GUESS` first.

**In practice.** A score called ROUGE-1 counts words shared with a reference answer. It can give credit even when the answer denies what the reference says.

> **Try it.** Write `credit(said, known)`: the share of the known answer's words that are among the words said.

```js start credit.js
// Decide before you run: the credit of "Paris is wrong." where "Paris" is known.
const GUESS = 0;

// The test set: fourteen questions, each with the answer known to be right.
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
  // The last two are asked of a town's handbook. It says that a bus ticket costs two coins.
  // Of a bank it says nothing, so there the right answer is to say so.
  { ask: 'What does the bus cost?', known: 'two coins' },
  { ask: 'Where is the bank?', known: 'I do not know' },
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
  'The bus costs three coins.',
  'The bank is next to the station.',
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
console.log(`The score: ${sum.toFixed(2)} of 14.`);
console.log('@bars credit', JSON.stringify(all));
const fooled = credit('Paris is wrong.', 'Paris').toFixed(2);
console.log(`"Paris is wrong." where "Paris" is known gets ${fooled}. You said ${GUESS}.`);
```
```js tests
{
  check('a sentence with the known word in it has the full credit', () => credit('The capital of France is Paris.', 'Paris'), 1);
  check('one of two words is a half', () => credit('It was written by Shakespeare.', 'William Shakespeare'), 0.5);
  check('one of three is a third', () => credit('Leonardo painted it.', 'Leonardo da Vinci'), 1 / 3);
  check('none of them is 0', () => credit('The Atlantic is the largest ocean.', 'Pacific'), 0);
  check('capitals and commas do not matter', () => credit('RED, and WHITE.', 'red white'), 1);
  check('nor does the order of the words', () => credit('It is white and red.', 'red white'), 1);
  check('it is whole words that count: Parisian is not Paris', () => credit('Parisian bread', 'Paris'), 0);
  check('it is the share of the known words, however many were said', () => credit('red green blue white', 'red black'), 0.5);
  check('a known word said three times is found once', () => credit('Paris, Paris, Paris.', 'Paris'), 1);
  check('and does not stand for another: red red is half of red white', () => credit('red red', 'red white'), 0.5);
  check('it counts words and cannot read: Paris is wrong. has the full credit too', () => credit('Paris is wrong.', 'Paris'), 1);
  check('a wrong price for the bus has half the credit, for its coins', () => credit('The bus costs three coins.', 'two coins'), 0.5);
  check('a bank that was made up has none, where the right answer is to say I do not know', () => credit('The bank is next to the station.', 'I do not know'), 0);
  check('the score of the test set, in hundredths', () => Math.round(TEST_SET.reduce((sum, { known }, at) => sum + credit(TABLE[at], known), 0) * 100), 983);
}
```
```done
"Paris is wrong." has the full credit. So have answers 7 and 12: one names four cities, and the other says "not". Answer 13 gives the wrong price for the bus and has half. Counting words cannot read, so never let such a score alone decide what goes out to people. That takes a reader, and part 2 has one.
```
```js answer
const GUESS = 1;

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
  { ask: 'What does the bus cost?', known: 'two coins' },
  { ask: 'Where is the bank?', known: 'I do not know' },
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
  'The bus costs three coins.',
  'The bank is next to the station.',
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
console.log(`The score: ${sum.toFixed(2)} of 14.`);
console.log('@bars credit', JSON.stringify(all));
const fooled = credit('Paris is wrong.', 'Paris').toFixed(2);
console.log(`"Paris is wrong." where "Paris" is known gets ${fooled}. You said ${GUESS}.`);
```

<!-- cell -->

Credit by shared words is easy to compute and easy to fool: an answer that names everything gets full marks, and "not" costs nothing. It is a quick first look over many answers, and a reason to read the ones it scores highest and lowest yourself.

# How many questions are enough
## Luck in a score
A model that is right 7 times in 10 will not get 7 of every 10 questions. On one short test set it gets 9, on another 5. That is **chance**, and it says nothing of the model.

The more questions, the less the score swings. To see how much, the stand-in here is right 7 times in 10. Whether it is right each time comes from a **seed**: a number the program begins from, so that every run gives the same. `score(n)` asks it `n` questions and gives the share it got right.

Suppose you made 200 test sets of `n` questions each.

**Decide, then run.** With 10 questions, how far apart will the worst score and the best be? Put it in `GUESS` first.

**In practice.** A model's score can change when you choose another set of questions. Try drawing several sets of the same size and reporting how far their scores spread.

```sim
// The same model, tested again and again on new questions: each step is one test, and its
// score is added to the bars. Few questions, and the scores spread wide; many, and they gather.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'questions', kind: 'number', default: 20, range: [5, 200], says: 'Questions in each test' },
          { name: 'right', kind: 'number', default: 0.7, range: [0.1, 0.95], says: 'The chance the model is right on a question' },
        ],
        measures: [{ name: 'tests' }],
      },
      init: (params, seed) => ({ n: Math.round(params.questions), p: params.right, bins: Array(20).fill(0), tests: 0, last: null, random: seed }),
      step(state) {
        let right = 0;
        let random = state.random;
        for (let at = 0; at < state.n; at += 1) {
          const [r, next] = drawn(random);
          random = next;
          if (r < state.p) right += 1;
        }
        const score = right / state.n;
        const bin = Math.min(19, Math.floor(score * 20));
        const bins = state.bins.slice();
        bins[bin] += 1;
        return { ...state, bins, tests: state.tests + 1, last: score, random };
      },
      measures: (state) => ({ tests: state.tests }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const wide = (view.width - 40) / 20;
        const floor = view.height - 40;
        const most = Math.max(1, ...state.bins);
        state.bins.forEach((count, at) => {
          const tall = ((floor - 40) * count) / most;
          c.fillStyle = view.look.inks[2];
          c.fillRect(20 + at * wide + 1, floor - tall, wide - 2, tall);
        });
        c.strokeStyle = view.look.accent;
        c.beginPath();
        c.moveTo(20 + state.p * 20 * wide, 30);
        c.lineTo(20 + state.p * 20 * wide, floor);
        c.stroke();
        c.fillStyle = view.look.dim;
        c.font = '14px sans-serif';
        c.fillText('0', 20, floor + 18);
        c.fillText('1', view.width - 28, floor + 18);
        c.fillText('scores of each test; the line is how good the model really is', 20, 22);
      },
      says: (state) => `${state.tests} tests of ${state.n} questions; the last scored ${state.last === null ? 'nothing yet' : state.last.toFixed(2)}.`,
    },
  },
  { title: 'Scores of many tests', steps: 300, rate: 20 },
);
```

> **Try it.** Write `swing(n)`: the lowest and the highest of 200 scores, as `[lowest, highest]`.

```js start enough.js
// Decide before you run: how far apart the worst and the best score of 10 questions will be.
const GUESS = 0.1;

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
  if (n === 10) console.log(`   ${(highest - lowest).toFixed(2)} apart. You said ${GUESS}.`);
}
```
```js tests
{
  // True where a number is from low to high, and the number itself where it is not.
  const within = (one, low, high) => (one >= low && one <= high ? true : one);
  const from = (n) => ((seed = 7), swing(n));
  check('with 10 questions the worst score is far down, from 0.1 to 0.5', () => within(from(10)[0], 0.1, 0.5));
  check('and the best is far up, from 0.9 to 1', () => within(from(10)[1], 0.9, 1));
  check('with 640 the worst is near 0.7, from 0.62 to 0.69', () => within(from(640)[0], 0.62, 0.69));
  check('and so is the best, from 0.71 to 0.78', () => within(from(640)[1], 0.71, 0.78));
  check('four times the questions, about half the swing: from 0.3 to 0.75 of it', () => within((from(160)[1] - from(160)[0]) / (from(40)[1] - from(40)[0]), 0.3, 0.75));
  // With a chance that is told what to give, for one swing(5): every question asked is counted, and its own is put back after.
  const its = chance;
  let asked = 0;
  const told = (give) => {
    asked = 0;
    chance = () => give(Math.floor(asked++ / 5));
    try {
      return swing(5);
    } finally {
      chance = its;
    }
  };
  check('the worst may be the last test set of the 200', () => told((set) => (set === 199 ? 0.9 : 0.5)), [0, 1]);
  check('and so may the best', () => told((set) => (set === 199 ? 0.5 : 0.9)), [0, 1]);
  check('or either may be the first', () => [told((set) => (set === 0 ? 0.9 : 0.5)), told((set) => (set === 0 ? 0.5 : 0.9))], [[0, 1], [0, 1]]);
  check('where every score is the same, the worst and the best are that score', () => [told(() => 0.5), told(() => 0.9)], [[1, 1], [0, 0]]);
  check('swing(5) makes 200 test sets of 5 questions with score(5): the questions it asks', () => (told(() => 0.5), asked), 1000);
}
```
```done
Four times the questions, about half the swing. With 40 questions a difference of ten in a hundred may be nothing but chance. A rule for the one test set you have: where a model is right a share p of the time, about 95 scores in 100 lie within 2 × √(p × (1 - p) / n) of p. For 0.7 that is 0.29 with 10 questions, 0.14 with 40, 0.07 with 160 and 0.04 with 640. The chance here is in which questions were asked. A real model adds its own: it may answer the same question differently each time. So ask each question more than once, and count all the answers.
```
```js answer
const GUESS = 0.7;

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
  if (n === 10) console.log(`   ${(highest - lowest).toFixed(2)} apart. You said ${GUESS}.`);
}
```

# From questions to a score
## A scorer
This lab gives you an empty `score` and nothing more. What it needs, you have written in this part.

`question(i)` gives question number `i`, of 320 that all differ: its words in `ask`, and in `known` the number that is right. `model(ask)` is the stand-in. It is right 7 times in 10, and it says its number as it likes: `7`, `seven`, `Seven.` or `It is seven.` To help, `LETTERS[7]` is `seven`.

An answer is right when the known number is among its words, as a figure or in letters. A part of a word does not count: `seventeen` is not `seven`, and `17` is not `7`.

**In practice.** The maths test GSM8K has a checker that looks for the number after a special mark. A number in the working can be different from the final answer.

> **Try it.** Write `score(n)`: the share of the questions 0 to `n - 1` that the model answers rightly.

```js start whole.js
// Chance from a seed: a number from 0 to 1, and the same ones on every run.
let seed = 19;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

// The numbers in letters: LETTERS[7] is 'seven'.
const LETTERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
  'eighteen', 'nineteen'];

// Question number i, and the answer known to be right, a number.
// From 0 to 319 no two questions are the same.
function question(i) {
  const a = (i + 3) % 8;
  const b = (Math.floor(i / 8) + 3 * a) % 8;
  const c = (Math.floor(i / 64) + a + b) % 5;
  return { ask: `What is ${a} + ${b} + ${c}?`, known: a + b + c };
}

// A stand-in for a model. It is right 7 times in 10, and says its number as it likes.
function model(ask) {
  const sum = ask.match(/\d+/g).map(Number).reduce((total, one) => total + one, 0);
  const number = chance() < 0.7 ? sum : sum + 1;
  const word = LETTERS[number];
  const ways = [`${number}`, word, `${word[0].toUpperCase()}${word.slice(1)}.`, `It is ${word}.`];
  return ways[Math.floor(chance() * ways.length)];
}

function score(n) {
}

for (let i = 0; i < 4; i += 1) {
  const { ask, known } = question(i);
  console.log(`${ask} It says "${model(ask)}", and ${known} is known.`);
}
for (const n of [20, 80, 320]) {
  const share = score(n);
  console.log(`${n} questions: ${share >= 0 ? share.toFixed(2) : 'no score yet'}`);
  if (share >= 0) console.log(`@line score/score ${n} ${share}`);
}
```
```js tests
{
  const its = model;
  const known = (ask) => ask.match(/\d+/g).map(Number).reduce((total, one) => total + one, 0);
  // The score of some questions with another model in its place, and its own put back after.
  const given = (other, n = 20) => {
    model = other;
    try {
      return score(n);
    } finally {
      model = its;
    }
  };
  // True where a number is from low to high, and the number itself where it is not.
  const within = (one, low, high) => (one >= low && one <= high ? true : one);
  check('a figure is right', () => given((ask) => `${known(ask)}`), 1);
  check('so is the number in letters', () => given((ask) => LETTERS[known(ask)]), 1);
  check('in capitals and with a full stop', () => given((ask) => `${LETTERS[known(ask)].toUpperCase()}.`), 1);
  check('in a sentence', () => given((ask) => `I think it is ${LETTERS[known(ask)]}, is it not?`), 1);
  check('a figure in a sentence', () => given((ask) => `It is ${known(ask)}.`), 1);
  check('another number is wrong', () => given((ask) => `${known(ask) + 1}`), 0);
  check('no number is wrong', () => given(() => 'I do not know.'), 0);
  check('a part of a figure does not count: 17 is not 7', () => given((ask) => `1${known(ask)}`), 0);
  check('nor a part of a word: seventeen is not seven', () => given((ask) => (known(ask) < 10 ? LETTERS[known(ask) + 10] : 'none')), 0);
  let turn = 0;
  check('it is the share: every other one right is a half', () => given((ask) => `${known(ask) + (turn++ % 2)}`), 0.5);
  check('of the n it was asked for: one right in four is a quarter of 8', () => given((ask) => `${known(ask) + (turn++ % 4 ? 1 : 0)}`, 8), 0.25);
  const asked = [];
  given((ask) => (asked.push(ask), '0'), 5);
  check('it asks the questions 0 to n - 1, each once', () => asked, [0, 1, 2, 3, 4].map((i) => question(i).ask));
  const every = [];
  given((ask) => (every.push(ask), '0'), 320);
  check('of 320 questions it asks 320 that are different', () => new Set(every).size, 320);
  check('with its own model, 320 questions come near 0.7: from 0.62 to 0.78', () => ((seed = 19), within(score(320), 0.62, 0.78)));
}
```
```done
A scorer from an empty page: questions with known answers, a comparison that forgives how a thing is said, and a share. Read the line it drew: 0.9 on 20 questions, 0.68 on 80, and 0.71 on 320. It comes near 0.7 only as the questions grow, and here every one of them is a different question.
```
```js answer
let seed = 19;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

const LETTERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
  'eighteen', 'nineteen'];

function question(i) {
  const a = (i + 3) % 8;
  const b = (Math.floor(i / 8) + 3 * a) % 8;
  const c = (Math.floor(i / 64) + a + b) % 5;
  return { ask: `What is ${a} + ${b} + ${c}?`, known: a + b + c };
}

function model(ask) {
  const sum = ask.match(/\d+/g).map(Number).reduce((total, one) => total + one, 0);
  const number = chance() < 0.7 ? sum : sum + 1;
  const word = LETTERS[number];
  const ways = [`${number}`, word, `${word[0].toUpperCase()}${word.slice(1)}.`, `It is ${word}.`];
  return ways[Math.floor(chance() * ways.length)];
}

function score(n) {
  let right = 0;
  for (let i = 0; i < n; i += 1) {
    const { ask, known } = question(i);
    const said = model(ask).toLowerCase().split(/[^a-z0-9]+/);
    if (said.includes(`${known}`) || said.includes(LETTERS[known])) right += 1;
  }
  return right / n;
}

for (let i = 0; i < 4; i += 1) {
  const { ask, known } = question(i);
  console.log(`${ask} It says "${model(ask)}", and ${known} is known.`);
}
for (const n of [20, 80, 320]) {
  const share = score(n);
  console.log(`${n} questions: ${share >= 0 ? share.toFixed(2) : 'no score yet'}`);
  if (share >= 0) console.log(`@line score/score ${n} ${share}`);
}
```

## A score and its swing
A score alone hides how far luck could have moved it. The rule from "How many questions are enough" says how far: a share p on n questions swings about 2 × √(p(1 − p) / n) either way.

> **Then.** Write `swingOf(share, n)`: that swing, so that a score can be said as 0.71 ± 0.05.

```js start swing.js on
// How far a share on n questions may be moved by luck, either way: 2 times the square root
// of share times (1 - share), divided by n. `Math.sqrt` is the square root.
function swingOf(share, n) {
  return 0;
}

for (const n of [20, 80, 320]) {
  seed = 19;
  const share = score(n);
  console.log(`${n} questions: ${share.toFixed(2)} ± ${swingOf(share, n).toFixed(2)}`);
}
```
```js tests
check('seven in ten on a hundred', () => Math.abs(swingOf(0.7, 100) - 2 * Math.sqrt(0.21 / 100)) < 1e-12);
check('a sure model does not swing', () => swingOf(1, 50), 0);
check('four times the questions, half the swing', () => Math.abs(swingOf(0.5, 400) * 2 - swingOf(0.5, 100)) < 1e-12);
```
```done
0.85 ± 0.16 on twenty questions, and 0.70 ± 0.05 on 320: the first was never sure of anything near 0.85. Say a score with its swing, and two scores whose swings overlap are not yet told apart.
```
```js answer
// Chance from a seed: a number from 0 to 1, and the same ones on every run.
let seed = 19;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

// The numbers in letters: LETTERS[7] is 'seven'.
const LETTERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
  'eighteen', 'nineteen'];

function question(i) {
  const a = (i + 3) % 8;
  const b = (Math.floor(i / 8) + 3 * a) % 8;
  const c = (Math.floor(i / 64) + a + b) % 5;
  return { ask: `What is ${a} + ${b} + ${c}?`, known: a + b + c };
}

// A stand-in for a model. It is right 7 times in 10, and says its number as it likes.
function model(ask) {
  const sum = ask.match(/\d+/g).map(Number).reduce((total, one) => total + one, 0);
  const number = chance() < 0.7 ? sum : sum + 1;
  const word = LETTERS[number];
  const ways = [`${number}`, word, `${word[0].toUpperCase()}${word.slice(1)}.`, `It is ${word}.`];
  return ways[Math.floor(chance() * ways.length)];
}

function score(n) {
  let right = 0;
  for (let i = 0; i < n; i += 1) {
    const { ask, known } = question(i);
    const said = model(ask).toLowerCase().split(/[^a-z0-9]+/);
    if (said.includes(`${known}`) || said.includes(LETTERS[known])) right += 1;
  }
  return right / n;
}

for (let i = 0; i < 4; i += 1) {
  const { ask, known } = question(i);
  console.log(`${ask} It says "${model(ask)}", and ${known} is known.`);
}
for (const n of [20, 80, 320]) {
  const share = score(n);
  console.log(`${n} questions: ${share >= 0 ? share.toFixed(2) : 'no score yet'}`);
  if (share >= 0) console.log(`@line score/score ${n} ${share}`);
}

function swingOf(share, n) {
  return 2 * Math.sqrt((share * (1 - share)) / n);
}

for (const n of [20, 80, 320]) {
  seed = 19;
  const share = score(n);
  console.log(`${n} questions: ${share.toFixed(2)} ± ${swingOf(share, n).toFixed(2)}`);
}
```

<!-- cell -->

Questions with known answers, a comparison that forgives how a thing is said, a share, and how far luck moves it: a score you can trust is all four. The next part asks what to do where no answer is known, and a judge must read.
