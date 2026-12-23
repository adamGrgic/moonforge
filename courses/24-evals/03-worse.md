workspace: evals | Evaluating
project: evals3 | 3 · A change for the worse

# Before and after
You change the **prompt**: the words a model is given, the question and whatever stands before it. Its score goes from 8 of 12 to 9. Is it better?

Look at each question, and not only at the sum. A change can put three answers right and break two that were right. The two it broke are what people meet tomorrow, and the sum hides them. A question that was right and is now wrong is a **regression**: a step back.

Here `marks(table)` gives a 1 for each right answer and a 0 for each wrong one. It is asked for the stand-in model's answers before the change, and after it.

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

# Is the difference real?
A change **won** 9 questions: they were wrong, and are right. It **lost** 3 that were right. Is it better, or was that luck?

Suppose it made no difference at all. Then each of those 12 questions fell one way or the other like a **coin**: heads for won. So toss 12 coins, and see whether heads come up 9 times or more. That is one **round**. Play 10,000 rounds, and count how often they do. If luck alone does it often, the lead of 9 to 3 proves nothing. Many call a difference real when luck does it less than 1 time in 20, which is 0.05.

`chance()` begins from a **seed**, a number, so that every run tosses the same.

> **Try it.** Write `luck(won, lost)`: of 10,000 rounds of `won + lost` tosses, the share with at least `won` heads.

```js start real.js
// Chance from a seed: a number from 0 to 1, and the same ones on every run.
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

// A coin: heads half of the time.
const heads = () => chance() < 0.5;

// Of 10,000 rounds of won + lost tosses, the share with at least `won` heads.
function luck(won, lost) {
  return 1;
}

// The same lead, three to one, on more and more questions.
for (const times of [1, 2, 3, 4, 5, 6]) {
  const [won, lost] = [3 * times, times];
  const share = luck(won, lost);
  const says = share < 0.05 ? 'seldom enough to call the lead real' : 'too often to tell';
  console.log(`${won} to ${lost}: luck alone does it ${share.toFixed(3)} of the time, ${says}`);
  console.log(`@line luck/luck-alone ${won + lost} ${share}`);
  console.log(`@line luck/1-in-20 ${won + lost} 0.05`);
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
  const from = (won, lost) => ((seed = 7), luck(won, lost));
  check('9 to 3: about 7 times in 100', () => from(9, 3), 0.058, 0.088);
  check('15 to 5: about 2 times in 100', () => from(15, 5), 0.012, 0.03);
  check('5 to 5: more than half of the time', () => from(5, 5), 0.59, 0.66);
  check('2 to 0: two heads of two, a time in four', () => from(2, 0), 0.22, 0.28);
  check('10 to 0: hardly ever', () => from(10, 0), 0, 0.005);
  check('0 to 10: always, since no heads are needed', () => from(0, 10), 1, 1);
  check('every toss is of chance(), so the same seed gives the same: how far two runs are apart', () => Math.abs(from(6, 2) - from(6, 2)), 0, 0);
}
```
```done
Three to one on 4 questions proves nothing, and on 16 luck does it less than 1 time in 20. The same lead means more the more questions it is counted on.
```
```js answer
let seed = 7;
function chance() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

const heads = () => chance() < 0.5;

function luck(won, lost) {
  let often = 0;
  for (let round = 0; round < 10000; round += 1) {
    let count = 0;
    for (let toss = 0; toss < won + lost; toss += 1) if (heads()) count += 1;
    if (count >= won) often += 1;
  }
  return often / 10000;
}

for (const times of [1, 2, 3, 4, 5, 6]) {
  const [won, lost] = [3 * times, times];
  const share = luck(won, lost);
  const says = share < 0.05 ? 'seldom enough to call the lead real' : 'too often to tell';
  console.log(`${won} to ${lost}: luck alone does it ${share.toFixed(3)} of the time, ${says}`);
  console.log(`@line luck/luck-alone ${won + lost} ${share}`);
  console.log(`@line luck/1-in-20 ${won + lost} 0.05`);
}
```

# A gate that says no
A check by hand is forgotten on a busy day. So a program checks every change before it goes out, and says no to one for the worse. That is a **gate**.

A gate needs rules that anybody can read. Two will do here:

- The score may not fall.
- Some questions matter most: a wrong answer there costs money, or hurts somebody. Their places are in the list `MUST`, and after the change each of them has to be right.

So a higher score does not open the gate where a question of `MUST` is wrong.

The stand-in model's marks are in tables, a 1 for each right answer: before, and after each of three changes.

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
  const all = (one) => Array(12).fill(one);
  const but = (list, ...places) => list.map((one, at) => (places.includes(at) ? 1 - one : one));
  check('a shorter prompt may go out', () => gate(WAS, CHANGES[0].now), true);
  check('two examples may not: the score rose, and a question of MUST broke', () => gate(WAS, CHANGES[1].now), false);
  check('a cheaper model may not: the score fell', () => gate(WAS, CHANGES[2].now), false);
  check('the same score may go out', () => gate(WAS, but(WAS, 4, 5)), true);
  check('one question fewer may not', () => gate(all(1), but(all(1), 11)), false);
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
