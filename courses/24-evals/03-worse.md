workspace: evals | Evaluating
project: evals3 | 3 · A change for the worse
joins: ai | Building with AI

# Before and after
## What broke
You change the **prompt**: the words a model is given, the question and whatever stands before it. Its score goes from 8 of 12 to 9. Is it better?

Look at each question, and not only at the sum. A change can put three answers right and break two that were right. The two it broke are what people meet tomorrow, and the sum hides them. A question that was right and is now wrong is a **regression**: a step back.

Here `marks(table)` gives a 1 for each right answer and a 0 for each wrong one. It is asked for the stand-in model's answers before the change, and after it.

**In practice.** A change can break something that used to work. A test that passed before and fails now can uncover such a regression.

> **Try it.** Write `broken(was, now)`: the places, counted from 0, where `was` has a 1 and `now` has a 0.

```js start before.js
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

// A stand-in for a model: its answers from a table, before the prompt was changed and after.
const BEFORE = ['4', 'Paris', '7', 'blue', '6', 'cold', 'Mars', '3', '3', 'ice', 'March', '50'];
const AFTER = ['4', 'Paris', '7', 'grey', '8', 'cold', 'Earth', '3', '4', 'ice', 'January', '50'];

// A 1 for each answer of the table that is right, and a 0 for each that is wrong.
function marks(table) {
  return TEST_SET.map((one, at) => (table[at] === one.known ? 1 : 0));
}

// The places, counted from 0, of the questions that were right and are now wrong.
function broken(was, now) {
  return [];
}

const sum = (list) => list.reduce((total, one) => total + one, 0);
const [was, now] = [marks(BEFORE), marks(AFTER)];
console.log(`Before: ${sum(was)} of 12. After: ${sum(now)} of 12.`);
console.log('In the grid: the upper row is before, the lower one after. 1 is right.');
console.log('@grid right', JSON.stringify([was, now]));
console.log(`Broken by the change: ${broken(was, now).length}`);
for (const at of broken(was, now)) {
  console.log(`  ${TEST_SET[at].ask} It said ${BEFORE[at]}, and now says ${AFTER[at]}.`);
}
```
```js tests
{
  // The places as numbers and in their order, however they were gathered.
  const places = (was, now) => [...broken(was, now)].map(Number).sort((one, other) => one - other);
  check('the change broke the sky and the triangle', () => places(marks(BEFORE), marks(AFTER)), [3, 8]);
  check('one that was right and is wrong', () => places([1, 1, 0], [1, 0, 0]), [1]);
  check('one that was put right is not broken', () => places([0, 1], [1, 1]), []);
  check('nor is one that was wrong and still is', () => places([0, 0, 1], [0, 0, 1]), []);
  check('all of them', () => places([1, 1], [0, 0]), [0, 1]);
  check('the same sum, and two broken', () => places([1, 0, 1, 0], [0, 1, 0, 1]), [0, 2]);
  check('a list of any length: the last of 13', () => places(Array(13).fill(1), [...Array(12).fill(1), 0]), [12]);
}
```
```done
One more right, and two that people could count on are gone. Whether to let the change out is yours to say, but now you say it knowing which two.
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

const BEFORE = ['4', 'Paris', '7', 'blue', '6', 'cold', 'Mars', '3', '3', 'ice', 'March', '50'];
const AFTER = ['4', 'Paris', '7', 'grey', '8', 'cold', 'Earth', '3', '4', 'ice', 'January', '50'];

function marks(table) {
  return TEST_SET.map((one, at) => (table[at] === one.known ? 1 : 0));
}

function broken(was, now) {
  const places = [];
  for (let at = 0; at < was.length; at += 1) {
    if (was[at] === 1 && now[at] === 0) places.push(at);
  }
  return places;
}

const sum = (list) => list.reduce((total, one) => total + one, 0);
const [was, now] = [marks(BEFORE), marks(AFTER)];
console.log(`Before: ${sum(was)} of 12. After: ${sum(now)} of 12.`);
console.log('In the grid: the upper row is before, the lower one after. 1 is right.');
console.log('@grid right', JSON.stringify([was, now]));
console.log(`Broken by the change: ${broken(was, now).length}`);
for (const at of broken(was, now)) {
  console.log(`  ${TEST_SET[at].ask} It said ${BEFORE[at]}, and now says ${AFTER[at]}.`);
}
```

## What was mended
A score that rose by one may hide more: some answers mended, others broken. Both lists are needed to see what a change did.

> **Then.** Write `mended(was, now)`: the places where `was` has a 0 and `now` a 1.

```js start mended.js on
// The places, counted from 0, of the questions that were wrong and are now right.
function mended(was, now) {
  return [];
}

console.log(`Mended: ${mended(was, now).length}, broken: ${broken(was, now).length}.`);
```
```js tests
check('three mended', () => mended(was, now), [4, 6, 10]);
check('a one that stays a one is neither', () => mended([1, 0], [1, 1]), [1]);
check('nothing changed, nothing mended', () => mended([0, 1], [0, 1]), []);
```
```done
Three mended and two broken: a score up by one hides five changes. A change that mends many and breaks a few that people rely on may still be the wrong one to let out.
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

// A stand-in for a model: its answers from a table, before the prompt was changed and after.
const BEFORE = ['4', 'Paris', '7', 'blue', '6', 'cold', 'Mars', '3', '3', 'ice', 'March', '50'];
const AFTER = ['4', 'Paris', '7', 'grey', '8', 'cold', 'Earth', '3', '4', 'ice', 'January', '50'];

// A 1 for each answer of the table that is right, and a 0 for each that is wrong.
function marks(table) {
  return TEST_SET.map((one, at) => (table[at] === one.known ? 1 : 0));
}

// The places, counted from 0, of the questions that were right and are now wrong.
function broken(was, now) {
  const places = [];
  for (let at = 0; at < was.length; at += 1) {
    if (was[at] === 1 && now[at] === 0) places.push(at);
  }
  return places;
}

const sum = (list) => list.reduce((total, one) => total + one, 0);
const [was, now] = [marks(BEFORE), marks(AFTER)];
console.log(`Before: ${sum(was)} of 12. After: ${sum(now)} of 12.`);
console.log('In the grid: the upper row is before, the lower one after. 1 is right.');
console.log('@grid right', JSON.stringify([was, now]));
console.log(`Broken by the change: ${broken(was, now).length}`);
for (const at of broken(was, now)) {
  console.log(`  ${TEST_SET[at].ask} It said ${BEFORE[at]}, and now says ${AFTER[at]}.`);
}

function mended(was, now) {
  const out = [];
  was.forEach((one, at) => {
    if (one === 0 && now[at] === 1) out.push(at);
  });
  return out;
}

console.log(`Mended: ${mended(was, now).length}, broken: ${broken(was, now).length}.`);
```

# Is the difference real?
## Luck or not
A change **won** 9 questions: they were wrong, and are right. It **lost** 3 that were right. Is it better, or was that luck?

Suppose it made no difference. Then each of those 12 questions fell one way or the other like a **coin**: heads for won. Toss 12 coins, and see whether heads come up 9 times or more: one **round**. Play 10,000 rounds, and count how often they do. If luck does it often, the lead proves nothing. Many call it real when luck does it under 1 time in 20, which is 0.05.

`headsIn(n)` counts the heads in `n` tosses.

**Decide, then run.** How often will luck give 9 to 3? Put it in `GUESS`.

**In practice.** In a sign test, each question where the two versions differ counts as a win or a loss. The test asks how surprising the lead would be if either side were equally likely to win.

> **Try it.** Write `luck(won, lost)`: of 10,000 rounds of `won + lost` tosses, the share with at least `won` heads.

```js start real.js
// Decide before you run: how often luck alone gives a lead of 9 to 3, from 0 to 1.
const GUESS = 0.01;

// Chance from a seed: a number from 0 to 1, and the same ones on every run.
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

// A coin: heads half of the time.
const heads = () => chance() < 0.5;

// How many of n tosses of the coin are heads.
function headsIn(n) {
  let count = 0;
  for (let toss = 0; toss < n; toss += 1) if (heads()) count += 1;
  return count;
}

// Of 10,000 rounds of won + lost tosses, the share with at least `won` heads.
// As it begins: it plays no round.
function luck(won, lost) {
  return 1;
}

// The same lead, three to one, on more and more questions.
for (const times of [1, 2, 3, 4, 5, 6]) {
  const [won, lost] = [3 * times, times];
  const share = luck(won, lost);
  const says = share < 0.05 ? 'less than 1 time in 20' : 'too often to tell';
  console.log(`${won} to ${lost}: luck alone does it ${share.toFixed(3)} of the time, ${says}`);
  if (won === 9) console.log(`   You said ${GUESS}.`);
  console.log(`@line luck/luck-alone ${won + lost} ${share}`);
  console.log(`@line luck/1-in-20 ${won + lost} 0.05`);
}
```
```js tests
{
  // True where a number is from low to high, and the number itself where it is not.
  const within = (one, low, high) => (one >= low && one <= high ? true : one);
  const from = (won, lost) => ((seed = 7), luck(won, lost));
  check('9 to 3: about 7 times in 100, from 0.058 to 0.088', () => within(from(9, 3), 0.058, 0.088));
  check('15 to 5: about 2 times in 100, from 0.012 to 0.03', () => within(from(15, 5), 0.012, 0.03));
  check('5 to 5: more than half of the time, from 0.59 to 0.66', () => within(from(5, 5), 0.59, 0.66));
  check('2 to 0: two heads of two, a time in four, from 0.22 to 0.28', () => within(from(2, 0), 0.22, 0.28));
  check('10 to 0: hardly ever, from 0 to 0.005', () => within(from(10, 0), 0, 0.005));
  check('0 to 10: always, since no heads are needed', () => from(0, 10), 1);
  check('every toss is of chance(), so the same seed gives the same: how far two runs are apart', () => Math.abs(from(6, 2) - from(6, 2)), 0);
  // With a chance that is told what to give and counts its tosses, and its own put back after.
  const its = chance;
  let tosses = 0;
  const told = (give, won, lost) => {
    tosses = 0;
    chance = () => ((tosses += 1), give);
    try {
      return luck(won, lost);
    } finally {
      chance = its;
    }
  };
  check('where every toss is heads, 3 to 1 comes every time', () => told(0.1, 3, 1), 1);
  check('where none is, it never comes', () => told(0.9, 3, 1), 0);
  check('luck(9, 3) plays 10,000 rounds of 12 tosses: the tosses it makes', () => (told(0.1, 9, 3), tosses), 120000);
}
```
```done
Three to one on 4 questions proves nothing, and on 16 luck does it less than 1 time in 20. The same lead means more the more questions it is counted on. Read the number rightly: it is how often luck alone gives such a lead. It is not the chance that the change is no better. And 1 time in 20 is not never. Try twenty changes that do nothing, and more often than not one of them passes. A prompt changed until these questions pass has learned these questions. So keep some questions aside, and look at them once.
```
```js answer
const GUESS = 0.07;

let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

const heads = () => chance() < 0.5;

function headsIn(n) {
  let count = 0;
  for (let toss = 0; toss < n; toss += 1) if (heads()) count += 1;
  return count;
}

function luck(won, lost) {
  let often = 0;
  for (let round = 0; round < 10000; round += 1) {
    if (headsIn(won + lost) >= won) often += 1;
  }
  return often / 10000;
}

for (const times of [1, 2, 3, 4, 5, 6]) {
  const [won, lost] = [3 * times, times];
  const share = luck(won, lost);
  const says = share < 0.05 ? 'less than 1 time in 20' : 'too often to tell';
  console.log(`${won} to ${lost}: luck alone does it ${share.toFixed(3)} of the time, ${says}`);
  if (won === 9) console.log(`   You said ${GUESS}.`);
  console.log(`@line luck/luck-alone ${won + lost} ${share}`);
  console.log(`@line luck/1-in-20 ${won + lost} 0.05`);
}
```

<!-- cell -->

The same lead of three to one, on more questions, worked out exactly: how often a coin alone would give it.

| Questions | Won | Chance that luck does it |
|---:|---:|---:|
| 4 | 3 | 0.3125 |
| 8 | 6 | 0.1445 |
| 16 | 12 | 0.0384 |
| 32 | 24 | 0.0035 |

A lead is news only once luck would rarely give it. One time in twenty is a common line to draw; draw yours before you look.

# A gate that says no
## Two rules
A check by hand is forgotten on a busy day. So a program checks every change before it goes out, and says no to one for the worse. That is a **gate**.

A gate needs rules that anybody can read. Two will do here:

- The score may not fall.
- Some questions matter most: a wrong answer there costs money, or hurts somebody. Their places are in the list `MUST`, and after the change each of them has to be right.

So a higher score does not open the gate where a question of `MUST` is wrong.

The stand-in model's marks are in tables, a 1 for each right answer: before, and after each of three changes.

**In practice.** A software project can require certain checks to pass before a change is accepted. A failed check then holds the change back.

> **Try it.** Write `gate(was, now)`: `true` where both rules hold, and `false` where one does not.

```js start gate.js
// The marks of a stand-in model on twelve questions, from a table: 1 is right, 0 is wrong.
const WAS = [1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0];

// Its marks after each of three changes.
const CHANGES = [
  { name: 'A shorter prompt', now: [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0] },
  { name: 'Two examples in the prompt', now: [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0] },
  { name: 'A cheaper model', now: [1, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0] },
];

// The places, counted from 0, of the questions that have to be right.
const MUST = [0, 1, 7];

const sum = (list) => list.reduce((total, one) => total + one, 0);

// Whether a change may go out. As it begins: every one may.
function gate(was, now) {
  return true;
}

const scores = [sum(WAS)];
const refused = [];
console.log(`Before: ${sum(WAS)} of 12.`);
CHANGES.forEach(({ name, now }, at) => {
  const open = gate(WAS, now);
  scores.push(sum(now));
  if (!open) refused.push(at + 1);
  console.log(`${name}: ${sum(now)} of 12. The gate says ${open ? 'yes' : 'no'}.`);
});
console.log('The bars: before, and after each change. Those the gate refused are marked.');
console.log('@bars score', JSON.stringify(scores), refused.join(' '));
```
```js tests
{
  const all = (one, count = 12) => Array(count).fill(one);
  const but = (list, ...places) => list.map((one, at) => (places.includes(at) ? 1 - one : one));
  check('a shorter prompt may go out', () => gate(WAS, CHANGES[0].now), true);
  check('two examples may not: the score rose, and a question of MUST broke', () => gate(WAS, CHANGES[1].now), false);
  check('a cheaper model may not: the score fell', () => gate(WAS, CHANGES[2].now), false);
  check('the same score may go out', () => gate(WAS, but(WAS, 4, 5)), true);
  check('one question fewer may not', () => gate(all(1), but(all(1), 11)), false);
  check('on a list of any length: the last of 13 questions fell', () => gate(all(1, 13), but(all(1, 13), 12)), false);
  check('each question of MUST is looked at, the last too', () => gate(but(all(1), 3, 4), but(all(1), 7)), false);
  check('one of MUST that was wrong before has to be right after', () => gate(but(all(1), 0, 5), but(all(1), 0)), false);
  check('a wrong answer outside MUST does not close it', () => gate(but(all(1), 3, 4), but(all(1), 5)), true);
  check('one of MUST that the change put right does not close it', () => gate(but(all(1), 1), but(all(1), 5)), true);
  // With one more place in MUST for one question, and taken out again after.
  const withFive = () => {
    MUST.push(5);
    try {
      return gate(but(all(1), 5), but(all(1), 5));
    } finally {
      MUST.pop();
    }
  };
  check('the places are read from MUST: with 5 added to it, a wrong answer there closes it', withFive, false);
}
```
```done
The gate let one of three out, and refused one whose score had risen. It is only as good as its test set: when a fault gets past it, add the question that would have caught it.
```
```js answer
const WAS = [1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0];

const CHANGES = [
  { name: 'A shorter prompt', now: [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0] },
  { name: 'Two examples in the prompt', now: [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0] },
  { name: 'A cheaper model', now: [1, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0] },
];

const MUST = [0, 1, 7];

const sum = (list) => list.reduce((total, one) => total + one, 0);

function gate(was, now) {
  if (sum(now) < sum(was)) return false;
  for (const at of MUST) if (now[at] !== 1) return false;
  return true;
}

const scores = [sum(WAS)];
const refused = [];
console.log(`Before: ${sum(WAS)} of 12.`);
CHANGES.forEach(({ name, now }, at) => {
  const open = gate(WAS, now);
  scores.push(sum(now));
  if (!open) refused.push(at + 1);
  console.log(`${name}: ${sum(now)} of 12. The gate says ${open ? 'yes' : 'no'}.`);
});
console.log('The bars: before, and after each change. Those the gate refused are marked.');
console.log('@bars score', JSON.stringify(scores), refused.join(' '));
```

# Yes, no or cannot tell
## Three answers
The last lab begins with an empty `verdict`. What it needs, you have written in this part. Only `luck(won, lost)` is given, as you made it in the lab before.

A gate that refuses every fall of one question refuses chance. So this one has three answers:

- `'no'` where a question of `MUST` is wrong after the change.
- Else count what the change won and what it lost. `'yes'` where luck alone gives a lead of won over lost less than 1 time in 20.
- `'no'` where luck alone gives a lead of lost over won less than 1 time in 20.
- Else `'cannot tell'`: it takes more questions.

Each call of `luck` begins from the same seed, so the same marks always get the same verdict.

**In practice.** A test can pass and fail on the very same program. Such a test is called flaky, and it can hold back a good change.

> **Try it.** Write `verdict(was, now)`.

```js start verdict.js
// Chance from a seed: a number from 0 to 1.
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

// How many of n tosses of a coin are heads.
function headsIn(n) {
  let count = 0;
  for (let toss = 0; toss < n; toss += 1) if (chance() < 0.5) count += 1;
  return count;
}

// How often luck alone gives a lead of won to lost: of 10,000 rounds of won + lost tosses,
// the share with at least `won` heads. Every call begins from the same seed.
function luck(won, lost) {
  seed = 7;
  let often = 0;
  for (let round = 0; round < 10000; round += 1) {
    if (headsIn(won + lost) >= won) often += 1;
  }
  return often / 10000;
}

// The marks of a stand-in model on twenty questions, from a table: 1 is right, 0 is wrong.
const WAS = [1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0];

// Its marks after each of four changes.
const CHANGES = [
  { name: 'Two examples', now: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0] },
  { name: 'A shorter prompt', now: [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0] },
  { name: 'A politer prompt', now: [1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0] },
  { name: 'A cheaper model', now: [1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0] },
];

// The places, counted from 0, of the questions that have to be right.
const MUST = [0, 1, 7];

function verdict(was, now) {
}

const sum = (list) => list.reduce((total, one) => total + one, 0);
const scores = [sum(WAS)];
const refused = [];
console.log(`Before: ${sum(WAS)} of 20.`);
CHANGES.forEach(({ name, now }, at) => {
  const says = verdict(WAS, now);
  scores.push(sum(now));
  if (says === 'no') refused.push(at + 1);
  console.log(`${name}: ${sum(now)} of 20. The gate says: ${says ?? 'nothing yet'}.`);
});
console.log('The bars: before, and after each change. Those the gate refused are marked.');
console.log('@bars score', JSON.stringify(scores), refused.join(' '));
```
```js tests
{
  const all = (one, count = 20) => Array(count).fill(one);
  const but = (list, ...places) => list.map((one, at) => (places.includes(at) ? 1 - one : one));
  // A change that won these many questions and lost these many, of 40, with none of MUST among them.
  const lead = (won, lost) => {
    const was = [...all(1, 8), ...all(0, won), ...all(1, lost), ...all(1, 32 - won - lost)];
    return verdict(was, but(was, ...was.map((one, at) => at).filter((at) => at >= 8 && at < 8 + won + lost)));
  };
  const from = (was, now) => verdict(was, now);
  check('two examples won 6 and lost none', () => from(WAS, CHANGES[0].now), 'yes');
  check('a shorter prompt won 7 and lost 1, and the one is of MUST', () => from(WAS, CHANGES[1].now), 'no');
  check('a politer prompt won 3 and lost 2', () => from(WAS, CHANGES[2].now), 'cannot tell');
  check('a cheaper model lost 6 and won none', () => from(WAS, CHANGES[3].now), 'no');
  check('5 to 0 is a lead that luck seldom gives', () => lead(5, 0), 'yes');
  check('4 to 0 is not yet', () => lead(4, 0), 'cannot tell');
  check('12 to 4', () => lead(12, 4), 'yes');
  check('9 to 3', () => lead(9, 3), 'cannot tell');
  check('5 to 5', () => lead(5, 5), 'cannot tell');
  check('0 to 5', () => lead(0, 5), 'no');
  check('0 to 4', () => lead(0, 4), 'cannot tell');
  check('4 to 12', () => lead(4, 12), 'no');
  check('3 to 9', () => lead(3, 9), 'cannot tell');
  check('nothing changed', () => from(all(1), all(1)), 'cannot tell');
  check('only what changed is tossed for: 5 to 0 among 60 questions', () => from([...all(1, 55), ...all(0, 5)], all(1, 60)), 'yes');
  check('one of MUST that broke, though 19 others were won', () => from(but(all(0), 7), but(all(1), 7)), 'no');
  check('one of MUST that was wrong before and is wrong after, the last of them too', () => from(all(0), but(all(1), 7)), 'no');
  check('one of MUST that the change put right does not close it', () => from(all(0), all(1)), 'yes');
  // With one more place in MUST for one question, and taken out again after.
  const withNine = () => {
    MUST.push(9);
    try {
      return from(all(0), but(all(1), 9));
    } finally {
      MUST.pop();
    }
  };
  check('the places are read from MUST: with 9 added to it, a wrong answer there is a no', withNine, 'no');
  check('13 to 5, where the chance is hard by the line', () => lead(13, 5), 'yes');
  check('the same marks get the same verdict every time: 13 to 5, eight times over', () => [...new Set(Array.from({ length: 8 }, () => lead(13, 5)))], ['yes']);
  check('and so the other way round: 5 to 13, eight times over', () => [...new Set(Array.from({ length: 8 }, () => lead(5, 13)))], ['no']);
  // Every toss made for one verdict is counted, with a chance that counts in the place of its own.
  const its = chance;
  let tosses = 0;
  const rounds = (won, lost) => {
    tosses = 0;
    chance = () => ((tosses += 1), its());
    try {
      lead(won, lost);
    } finally {
      chance = its;
    }
    return Number.isInteger(tosses / 50000) && tosses > 0 ? true : tosses;
  };
  check('luck is asked as it is given, 10,000 rounds of 5 tosses each time: the tosses made for 5 to 0 are 50,000, or twice that', () => rounds(5, 0));
}
```
```done
A whole gate from an empty page. It let one change out and refused two. Of the politer prompt it could not tell: 3 to 2 on twenty questions is no news, and the honest answer to it is more questions. Three things to know of this gate. Its line is drawn for each way apart, 1 time in 20 for a yes and 1 time in 20 for a no, so of changes that do nothing about 1 in 10 still get a verdict. Its rounds only come near the chance. For 13 to 5 they say 0.048 from this seed and 0.051 from another, on either side of the line, which is why every call begins from the same seed. And that chance can be worked out exactly, with no coin at all: for 13 to 5 it is 12,616 in 262,144. A real gate does that.
```
```js answer
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

function headsIn(n) {
  let count = 0;
  for (let toss = 0; toss < n; toss += 1) if (chance() < 0.5) count += 1;
  return count;
}

const WAS = [1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0];

const CHANGES = [
  { name: 'Two examples', now: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0] },
  { name: 'A shorter prompt', now: [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0] },
  { name: 'A politer prompt', now: [1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0] },
  { name: 'A cheaper model', now: [1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0] },
];

const MUST = [0, 1, 7];

function luck(won, lost) {
  seed = 7;
  let often = 0;
  for (let round = 0; round < 10000; round += 1) {
    if (headsIn(won + lost) >= won) often += 1;
  }
  return often / 10000;
}

function verdict(was, now) {
  for (const at of MUST) if (now[at] !== 1) return 'no';
  let [won, lost] = [0, 0];
  for (let at = 0; at < was.length; at += 1) {
    if (was[at] === 0 && now[at] === 1) won += 1;
    if (was[at] === 1 && now[at] === 0) lost += 1;
  }
  if (luck(won, lost) < 0.05) return 'yes';
  if (luck(lost, won) < 0.05) return 'no';
  return 'cannot tell';
}

const sum = (list) => list.reduce((total, one) => total + one, 0);
const scores = [sum(WAS)];
const refused = [];
console.log(`Before: ${sum(WAS)} of 20.`);
CHANGES.forEach(({ name, now }, at) => {
  const says = verdict(WAS, now);
  scores.push(sum(now));
  if (says === 'no') refused.push(at + 1);
  console.log(`${name}: ${sum(now)} of 20. The gate says: ${says ?? 'nothing yet'}.`);
});
console.log('The bars: before, and after each change. Those the gate refused are marked.');
console.log('@bars score', JSON.stringify(scores), refused.join(' '));
```

<!-- cell -->

A test set with known answers, judges held to people, and a gate that answers yes, no or cannot tell: that is how a change to a prompt or a model is let out, or kept back, on evidence and not on how its answers seem.
