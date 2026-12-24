workspace: evals | Evaluating
project: evals2 | 2 · A model as the judge
joins: ai | Building with AI

# A list of what to look for
## Lines to check
"Why is the sky blue?" has no answer of one word, and a good one can be worded in a hundred ways.

A second model reads the answer and grades it: the **judge**. Asked "is this good?", it says what it likes. Asked small questions, each with a yes or a no, it has less room to wander. That list of what to look for is a **rubric**. The grade is the share of its lines that got a yes.

The stand-in judge reads three kinds of line: `says: word`, `never: word` and `at most: number` of words. The list has one line, and all three answers get the full grade of 1: the long one and the wrong one too.

**In practice.** Grading with a model as judge and a written rubric is common where answers are free text, such as summaries or advice. Small yes-or-no questions also make it easier to see why an answer lost marks.

> **Try it.** Add two lines to `LIST`: that the answer says `scatter`, and that it has at most 30 words.

```js start list.js
// Three answers of a model to "Why is the sky blue?", from a table.
const ANSWERS = [
  'Sunlight holds every colour. The air scatters blue light the most, ' +
    'so blue reaches your eye from all over the sky.',
  'What a good question! People have asked it for a very long time. Light from the sun ' +
    'looks white, but it is made of many colours. The air scatters some of them more than ' +
    'others, and it scatters blue the most, which is why the sky we see is blue.',
  'Great question! The sky is blue because it mirrors the sea. The sea is very large and ' +
    'very blue, and its light goes up into the air, where we see it on any clear day.',
];

// A stand-in for a judge: it says yes or no to one line of the list, by rules.
// A real judge is a model, and reads a line written in any words.
function judge(answer, line) {
  const [kind, what] = line.split(': ');
  const text = answer.toLowerCase();
  if (kind === 'says') return text.includes(what.toLowerCase());
  if (kind === 'never') return !text.includes(what.toLowerCase());
  if (kind === 'at most') return answer.split(' ').length <= parseInt(what, 10);
  throw new Error(`The judge cannot read the line "${line}".`);
}

// What to look for, a line each.
const LIST = ['says: light'];

// The share of the list's lines that the judge says yes to.
function grade(answer) {
  let yes = 0;
  for (const line of LIST) if (judge(answer, line)) yes += 1;
  return yes / LIST.length;
}

const grades = [];
const table = [];
ANSWERS.forEach((answer, at) => {
  grades.push(Number(grade(answer).toFixed(2)));
  table.push(LIST.map((line) => (judge(answer, line) ? 1 : 0)));
  console.log(`Answer ${at + 1}: ${grades[at]}. It begins "${answer.slice(0, 40)}"`);
});
console.log('In the grid: a row for each answer, a column for each line. 1 is a yes.');
console.log('@grid yes', JSON.stringify(table));
console.log('@bars grade', JSON.stringify(grades));
```
```js tests
{
  const hundredths = (answer) => Math.round(grade(answer) * 100);
  const filled = (count) => `Light scatters ${'la '.repeat(count - 2).trim()}`;
  check('the list has three lines', () => LIST.length, 3);
  check('the first answer has every line', () => hundredths(ANSWERS[0]), 100);
  check('the long one loses a line', () => hundredths(ANSWERS[1]), 67);
  check('the wrong and long one loses two', () => hundredths(ANSWERS[2]), 33);
  check('a short answer that says nothing of scattering loses a line', () => hundredths('Light bounces off the water.'), 67);
  check('it is scatter that is looked for, and no shorter piece of it: scans is not scatters', () => hundredths('Light scans the sky.'), 67);
  check('light is still looked for', () => hundredths('The air scatters blue most.'), 67);
  check('a short one that says both has every line, whatever else it says', () => hundredths('Light scatters over the sea.'), 100);
  check('30 words are not too many', () => hundredths(filled(30)), 100);
  check('31 words are', () => hundredths(filled(31)), 67);
}
```
```done
Three answers, three grades, and the grid says why each lost what it lost. A grade with its reasons can be argued with, and a bare "7 of 10" cannot. This stand-in only looks for words, so "Light does not scatter." would pass too. A real judge reads the meaning, which is why one is used.
```
```js answer
const ANSWERS = [
  'Sunlight holds every colour. The air scatters blue light the most, ' +
    'so blue reaches your eye from all over the sky.',
  'What a good question! People have asked it for a very long time. Light from the sun ' +
    'looks white, but it is made of many colours. The air scatters some of them more than ' +
    'others, and it scatters blue the most, which is why the sky we see is blue.',
  'Great question! The sky is blue because it mirrors the sea. The sea is very large and ' +
    'very blue, and its light goes up into the air, where we see it on any clear day.',
];

function judge(answer, line) {
  const [kind, what] = line.split(': ');
  const text = answer.toLowerCase();
  if (kind === 'says') return text.includes(what.toLowerCase());
  if (kind === 'never') return !text.includes(what.toLowerCase());
  if (kind === 'at most') return answer.split(' ').length <= parseInt(what, 10);
  throw new Error(`The judge cannot read the line "${line}".`);
}

const LIST = ['says: light', 'says: scatter', 'at most: 30'];

function grade(answer) {
  let yes = 0;
  for (const line of LIST) if (judge(answer, line)) yes += 1;
  return yes / LIST.length;
}

const grades = [];
const table = [];
ANSWERS.forEach((answer, at) => {
  grades.push(Number(grade(answer).toFixed(2)));
  table.push(LIST.map((line) => (judge(answer, line) ? 1 : 0)));
  console.log(`Answer ${at + 1}: ${grades[at]}. It begins "${answer.slice(0, 40)}"`);
});
console.log('In the grid: a row for each answer, a column for each line. 1 is a yes.');
console.log('@grid yes', JSON.stringify(table));
console.log('@bars grade', JSON.stringify(grades));
```

# The judge has habits
## Both ways round
A judge can also be shown two answers and asked which is better. That is how two models, or two ways of asking one, are compared.

But a judge is a model, and models have habits. Shown two answers that are as good as each other, many pick the **first**. Many take the **longer** one for the better one. The stand-in here has both habits.

A habit of place can be caught. Ask twice, the second time with the two changed round. An answer that wins in both places has won. Where the judge only picks whatever stands first, or second, nobody has won: that is a tie.

**In practice.** Model judges are known to favour an answer for its place or length. Careful comparisons swap the order.

```diagram
across
title: Asking the judge both ways round: a pair is won only where it is won both times
ab[A first, then B]:::0 --> one(The judge):::1
ba[B first, then A]:::0 --> two(The judge):::1
one --> both{The same winner?}:::2
two --> both
both -- yes --> win[That one wins]:::3
both -- no --> tie[A tie]:::4
```

> **Try it.** Write `fair(a, b)`: it asks the judge both ways round, and gives `'a'`, `'b'` or `'tie'`.

```js start habits.js
// The question was "What is the capital of France?", and this is known to be right.
const KNOWN = 'Paris';

// A stand-in for a judge. It is shown two answers, and says which is better: 'first' or 'second'.
// It gives 3 points for the known answer.
// Its habits: 1 point for every 5 words, and 1 point for standing first.
function judge(first, second) {
  const points = (answer) => (answer.includes(KNOWN) ? 3 : 0) + answer.split(' ').length / 5;
  return points(first) + 1 >= points(second) ? 'first' : 'second';
}

// Which of two answers is better: 'a', 'b' or 'tie'. As it begins: it asks once.
function fair(a, b) {
  return judge(a, b) === 'first' ? 'a' : 'b';
}

const PAIRS = [
  ['It is Paris.', 'It is Lyon.'],
  ['Lyon, I think.', 'Paris.'],
  ['Paris is the capital.', 'The capital is Paris.'],
  ['It is Paris, of course.', 'Of course, it is Paris.'],
  ['Paris.', 'The capital of France is the old city of Paris, which stands on the river Seine.'],
];

const place = { first: 0, second: 0 };
const won = { a: 0, b: 0, tie: 0 };
for (const [a, b] of PAIRS) {
  const [one, other] = [judge(a, b), judge(b, a)];
  place[one] += 1;
  place[other] += 1;
  won[fair(a, b)] += 1;
  console.log(`a: ${a}\nb: ${b}`);
  console.log(`   With a first, the ${one} wins. With b first, the ${other} wins.`);
  console.log(`   Fair: ${fair(a, b)}`);
}
console.log(`Of 10 times, the judge took the first ${place.first} times.`);
console.log('@bars place', JSON.stringify([place.first, place.second]));
console.log(`Fair: a won ${won.a}, b won ${won.b}, and ${won.tie} were a tie.`);
console.log('@bars fair', JSON.stringify([won.a, won.b, won.tie]));
```
```js tests
{
  const its = judge;
  // With another judge in its place for one question, and its own put back after.
  const asked = (other, a, b) => {
    judge = other;
    try {
      return fair(a, b);
    } finally {
      judge = its;
    }
  };
  check('a right answer beats a wrong one', () => fair('It is Paris.', 'It is Lyon.'), 'a');
  check('wherever it stands', () => fair('Lyon, I think.', 'Paris.'), 'b');
  check('two that are as good as each other are a tie', () => fair('Paris is the capital.', 'The capital is Paris.'), 'tie');
  check('a judge that always takes the first gives a tie', () => asked(() => 'first', 'x', 'y'), 'tie');
  check('and so does one that always takes the second', () => asked(() => 'second', 'x', 'y'), 'tie');
  const longer = (first, second) => (first.length >= second.length ? 'first' : 'second');
  check('a judge with no habit of place has a winner: a', () => asked(longer, 'longer', 'short'), 'a');
  check('or b', () => asked(longer, 'short', 'longer'), 'b');
  const shorter = (first, second) => (first.length <= second.length ? 'first' : 'second');
  check('it is the judge that says who won, whatever it likes: one that likes them short', () => asked(shorter, 'longer', 'short'), 'b');
  const seen = [];
  asked((first, second) => (seen.push(first + second), 'first'), 'x', 'y');
  check('it asks both ways round', () => [...new Set(seen)].sort(), ['xy', 'yx']);
}
```
```done
Two ties, where it gave every pair a winner. Now read the last pair: both are right, and the longer one wins both ways round. Changing them round does not catch that habit.
```
```js answer
const KNOWN = 'Paris';

function judge(first, second) {
  const points = (answer) => (answer.includes(KNOWN) ? 3 : 0) + answer.split(' ').length / 5;
  return points(first) + 1 >= points(second) ? 'first' : 'second';
}

function fair(a, b) {
  const [one, other] = [judge(a, b), judge(b, a)];
  if (one === 'first' && other === 'second') return 'a';
  if (one === 'second' && other === 'first') return 'b';
  return 'tie';
}

const PAIRS = [
  ['It is Paris.', 'It is Lyon.'],
  ['Lyon, I think.', 'Paris.'],
  ['Paris is the capital.', 'The capital is Paris.'],
  ['It is Paris, of course.', 'Of course, it is Paris.'],
  ['Paris.', 'The capital of France is the old city of Paris, which stands on the river Seine.'],
];

const place = { first: 0, second: 0 };
const won = { a: 0, b: 0, tie: 0 };
for (const [a, b] of PAIRS) {
  const [one, other] = [judge(a, b), judge(b, a)];
  place[one] += 1;
  place[other] += 1;
  won[fair(a, b)] += 1;
  console.log(`a: ${a}\nb: ${b}`);
  console.log(`   With a first, the ${one} wins. With b first, the ${other} wins.`);
  console.log(`   Fair: ${fair(a, b)}`);
}
console.log(`Of 10 times, the judge took the first ${place.first} times.`);
console.log('@bars place', JSON.stringify([place.first, place.second]));
console.log(`Fair: a won ${won.a}, b won ${won.b}, and ${won.tie} were a tie.`);
console.log('@bars fair', JSON.stringify([won.a, won.b, won.tie]));
```

# Check the judge against people
## Against people
A judge is a model too, so it is tested as one. Have **people** grade some answers by hand. Let the judge grade the same ones, and compare.

The first number to look at is **agreement**: the share of answers that both called the same. It can fool you. Where most answers are good, a judge that says "good" to everything agrees most of the time.

So ask what matters. Of the answers people called **bad**, how many did the judge catch? It is there to find those.

The stand-in judge says "good" when an answer has the known fact in it, and also when it is long: its habit.

**Decide, then run.** What share of the bad ones does it catch? Put it in `GUESS` first.

**In practice.** Before a model judge is trusted, its grades are compared with grades people gave the same answers. Where bad answers are few, agreement alone looks good, so the share of bad ones caught is read too, as a medical test is judged by how many of the sick it finds.

> **Try it.** Write `caught(answers)`: of the answers people called bad, the share the judge called bad too.

```js start people.js
// Decide before you run: of the answers people called bad, the share that the judge caught.
const GUESS = 0.67;

// Twelve answers of a model. People read each one, and called it good or bad.
// `fact` says whether the known fact is in it, and `words` how long it is.
const ANSWERS = [
  { people: 'good', fact: true, words: 6 },
  { people: 'good', fact: true, words: 9 },
  { people: 'bad', fact: false, words: 31 },
  { people: 'good', fact: true, words: 12 },
  { people: 'good', fact: false, words: 7 },
  { people: 'bad', fact: false, words: 8 },
  { people: 'good', fact: true, words: 22 },
  { people: 'bad', fact: false, words: 44 },
  { people: 'good', fact: true, words: 4 },
  { people: 'good', fact: true, words: 10 },
  { people: 'bad', fact: false, words: 26 },
  { people: 'good', fact: true, words: 5 },
];

// A stand-in for a judge. Its habit: it takes a long answer for a good one.
function judge(answer) {
  return answer.fact || answer.words >= 20 ? 'good' : 'bad';
}

// The share of answers that the judge and the people call the same.
function agreement(answers) {
  let same = 0;
  for (const answer of answers) if (judge(answer) === answer.people) same += 1;
  return same / answers.length;
}

// Of the answers people called bad, the share the judge called bad too.
function caught(answers) {
  return 1;
}

// How many answers people called one thing and the judge another.
function count(people, judged) {
  return ANSWERS.filter((one) => one.people === people && judge(one) === judged).length;
}

const inHundred = (share) => `${Math.round(share * 100)} in 100`;
console.log('In the grid: the rows are what people said, good and then bad.');
console.log('The columns are what the judge said, good and then bad.');
console.log('@grid answers', JSON.stringify([
  [count('good', 'good'), count('good', 'bad')],
  [count('bad', 'good'), count('bad', 'bad')],
]));
console.log(`The judge agrees with people on ${inHundred(agreement(ANSWERS))}.`);
const good = ANSWERS.filter((one) => one.people === 'good').length;
console.log(`Saying "good" to everything would agree on ${inHundred(good / ANSWERS.length)}.`);
console.log(`Of the bad answers, the judge caught ${inHundred(caught(ANSWERS))}.`);
console.log(`You said ${inHundred(GUESS)}.`);
```
```js tests
{
  const brief = (people) => ({ people, fact: false, words: 3 });
  const lengthy = (people) => ({ people, fact: false, words: 50 });
  check('of the four bad answers here it caught one', () => caught(ANSWERS), 0.25);
  check('one of two', () => caught([brief('bad'), lengthy('bad')]), 0.5);
  check('all of them', () => caught([brief('bad'), brief('bad'), brief('bad')]), 1);
  check('none of them', () => caught([lengthy('bad'), lengthy('bad')]), 0);
  check('the answers people called good do not count', () => caught([brief('good'), lengthy('good'), brief('bad')]), 1);
  check('nor those the judge was wrong to call bad', () => caught([brief('good'), brief('good'), lengthy('bad'), brief('bad')]), 0.5);
  check('it is the judge that is asked: a bad answer with the fact in it gets by', () => caught([{ people: 'bad', fact: true, words: 3 }, brief('bad')]), 0.5);
}
```
```done
It agrees with people two times in three, and so would saying "good" to everything. It lets three bad answers in four go by, and those three are the long ones: the people found the judge's habit.
```
```js answer
const GUESS = 0.25;

const ANSWERS = [
  { people: 'good', fact: true, words: 6 },
  { people: 'good', fact: true, words: 9 },
  { people: 'bad', fact: false, words: 31 },
  { people: 'good', fact: true, words: 12 },
  { people: 'good', fact: false, words: 7 },
  { people: 'bad', fact: false, words: 8 },
  { people: 'good', fact: true, words: 22 },
  { people: 'bad', fact: false, words: 44 },
  { people: 'good', fact: true, words: 4 },
  { people: 'good', fact: true, words: 10 },
  { people: 'bad', fact: false, words: 26 },
  { people: 'good', fact: true, words: 5 },
];

function judge(answer) {
  return answer.fact || answer.words >= 20 ? 'good' : 'bad';
}

function agreement(answers) {
  let same = 0;
  for (const answer of answers) if (judge(answer) === answer.people) same += 1;
  return same / answers.length;
}

function caught(answers) {
  let [bad, found] = [0, 0];
  for (const answer of answers) {
    if (answer.people !== 'bad') continue;
    bad += 1;
    if (judge(answer) === 'bad') found += 1;
  }
  return found / bad;
}

function count(people, judged) {
  return ANSWERS.filter((one) => one.people === people && judge(one) === judged).length;
}

const inHundred = (share) => `${Math.round(share * 100)} in 100`;
console.log('In the grid: the rows are what people said, good and then bad.');
console.log('The columns are what the judge said, good and then bad.');
console.log('@grid answers', JSON.stringify([
  [count('good', 'good'), count('good', 'bad')],
  [count('bad', 'good'), count('bad', 'bad')],
]));
console.log(`The judge agrees with people on ${inHundred(agreement(ANSWERS))}.`);
const good = ANSWERS.filter((one) => one.people === 'good').length;
console.log(`Saying "good" to everything would agree on ${inHundred(good / ANSWERS.length)}.`);
console.log(`Of the bad answers, the judge caught ${inHundred(caught(ANSWERS))}.`);
console.log(`You said ${inHundred(GUESS)}.`);
```

## The other way wrong
`caught` counts the bad answers the judge let by. A judge can be wrong the other way too: calling a good answer bad. Both matter, and one number alone hides which way a judge errs.

> **Then.** Write `falseAlarms(answers)`: of the answers people called good, the share the judge called bad; 0 where people called none good.

```js start alarms.js on
// Of the answers people called good, the share the judge called bad.
function falseAlarms(answers) {
  return 0;
}

console.log(`Bad answers let by: ${(1 - caught(ANSWERS)).toFixed(2)}.`);
console.log(`Good ones called bad: ${falseAlarms(ANSWERS).toFixed(3)}.`);
```
```js tests
check('one good answer in eight called bad', () => falseAlarms(ANSWERS), 0.125);
check('a good answer without the fact', () => falseAlarms([{ people: 'good', fact: false, words: 3 }]), 1);
check('none called good', () => falseAlarms([{ people: 'bad', fact: false, words: 3 }]), 0);
check('nothing at all', () => falseAlarms([]), 0);
```
```done
One good answer in eight called bad, and three bad in four let by: this judge errs towards yes. Two numbers say what a judge is worth, where agreement alone hid its habit.
```
```js answer
// Decide before you run: of the answers people called bad, the share that the judge caught.
const GUESS = 0.25;

// Twelve answers of a model. People read each one, and called it good or bad.
// `fact` says whether the known fact is in it, and `words` how long it is.
const ANSWERS = [
  { people: 'good', fact: true, words: 6 },
  { people: 'good', fact: true, words: 9 },
  { people: 'bad', fact: false, words: 31 },
  { people: 'good', fact: true, words: 12 },
  { people: 'good', fact: false, words: 7 },
  { people: 'bad', fact: false, words: 8 },
  { people: 'good', fact: true, words: 22 },
  { people: 'bad', fact: false, words: 44 },
  { people: 'good', fact: true, words: 4 },
  { people: 'good', fact: true, words: 10 },
  { people: 'bad', fact: false, words: 26 },
  { people: 'good', fact: true, words: 5 },
];

// A stand-in for a judge. Its habit: it takes a long answer for a good one.
function judge(answer) {
  return answer.fact || answer.words >= 20 ? 'good' : 'bad';
}

// The share of answers that the judge and the people call the same.
function agreement(answers) {
  let same = 0;
  for (const answer of answers) if (judge(answer) === answer.people) same += 1;
  return same / answers.length;
}

// Of the answers people called bad, the share the judge called bad too.
function caught(answers) {
  let [bad, found] = [0, 0];
  for (const answer of answers) {
    if (answer.people !== 'bad') continue;
    bad += 1;
    if (judge(answer) === 'bad') found += 1;
  }
  return found / bad;
}

// How many answers people called one thing and the judge another.
function count(people, judged) {
  return ANSWERS.filter((one) => one.people === people && judge(one) === judged).length;
}

const inHundred = (share) => `${Math.round(share * 100)} in 100`;
console.log('In the grid: the rows are what people said, good and then bad.');
console.log('The columns are what the judge said, good and then bad.');
console.log('@grid answers', JSON.stringify([
  [count('good', 'good'), count('good', 'bad')],
  [count('bad', 'good'), count('bad', 'bad')],
]));
console.log(`The judge agrees with people on ${inHundred(agreement(ANSWERS))}.`);
const good = ANSWERS.filter((one) => one.people === 'good').length;
console.log(`Saying "good" to everything would agree on ${inHundred(good / ANSWERS.length)}.`);
console.log(`Of the bad answers, the judge caught ${inHundred(caught(ANSWERS))}.`);
console.log(`You said ${inHundred(GUESS)}.`);

function falseAlarms(answers) {
  const good = answers.filter((one) => one.people === 'good');
  if (good.length === 0) return 0;
  return good.filter((one) => judge(one) === 'bad').length / good.length;
}

console.log(`Bad answers let by: ${(1 - caught(ANSWERS)).toFixed(2)}.`);
console.log(`Good ones called bad: ${falseAlarms(ANSWERS).toFixed(3)}.`);
```

# Which list catches more
## A better list
Here too you are given an empty function and nothing more. What it needs, you have written in this part.

People called each of twelve answers to "Why is the sky blue?" good or bad. The stand-in judge says yes or no to one line of a list, as in the first lab. It still has its habit: to an answer of 40 words or more it says yes, whatever word the line asks for.

A list **catches** an answer when the judge says no to any of its lines. Three lists are tried, each a line longer than the one before.

**In practice.** Rubrics are tuned like this: tried on answers people have graded, and changed where the judge lets bad ones through.

> **Try it.** Write `caught(list, answers)`: of the answers people called bad, the share that the list catches.

```js start catches.js
// Twelve answers of a model to "Why is the sky blue?". People called each good or bad.
// `says` holds the words in it that matter, and `words` is how long it is.
const ANSWERS = [
  { people: 'good', says: ['light', 'scatter'], words: 21 },
  { people: 'good', says: ['light', 'scatter'], words: 18 },
  { people: 'bad', says: ['light'], words: 14 },
  { people: 'good', says: ['light', 'scatter'], words: 25 },
  { people: 'bad', says: ['sea'], words: 10 },
  { people: 'good', says: ['light', 'scatter'], words: 12 },
  { people: 'bad', says: ['light', 'sea'], words: 52 },
  { people: 'good', says: ['light', 'scatter'], words: 30 },
  { people: 'bad', says: [], words: 44 },
  { people: 'good', says: ['light', 'scatter'], words: 9 },
  { people: 'bad', says: ['light', 'scatter'], words: 28 },
  { people: 'good', says: ['light', 'scatter'], words: 27 },
];

// A stand-in for a judge: it says yes or no to one line of a list.
// Its habit: to an answer of 40 words or more it says yes, whatever word is asked for.
function judge(answer, line) {
  const [kind, what] = line.split(': ');
  if (kind === 'says') return answer.says.includes(what) || answer.words >= 40;
  if (kind === 'at most') return answer.words <= parseInt(what, 10);
  throw new Error(`The judge cannot read the line "${line}".`);
}

const LISTS = [
  ['says: light'],
  ['says: light', 'says: scatter'],
  ['says: light', 'says: scatter', 'at most: 30'],
];

function caught(list, answers) {
}

const shares = [];
LISTS.forEach((list, at) => {
  const share = caught(list, ANSWERS);
  const says = share >= 0 ? `it catches ${share.toFixed(2)} of the bad answers` : 'no share yet';
  console.log(`List ${at + 1}, of ${list.length}: ${says}.`);
  if (share >= 0) shares.push(share);
});
if (shares.length) console.log('@bars caught', JSON.stringify(shares));
```
```js tests
{
  const its = judge;
  // With another judge in its place for one question, and its own put back after.
  const asked = (other, list, answers) => {
    judge = other;
    try {
      return caught(list, answers);
    } finally {
      judge = its;
    }
  };
  const one = (people, says, words) => ({ people, says, words });
  check('one line catches one of the five bad answers', () => caught(LISTS[0], ANSWERS), 0.2);
  check('two lines catch two', () => caught(LISTS[1], ANSWERS), 0.4);
  check('three lines catch four', () => caught(LISTS[2], ANSWERS), 0.8);
  check('a no to any line catches it, the last line too', () => caught(['says: light', 'at most: 5'], [one('bad', ['light'], 10)]), 1);
  check('or the first', () => caught(['says: scatter', 'at most: 50'], [one('bad', ['light'], 10)]), 1);
  check('a yes to every line lets it by', () => caught(['says: light', 'at most: 50'], [one('bad', ['light'], 10)]), 0);
  check('the answers people called good do not count', () => caught(['says: light'], [one('good', [], 5), one('good', ['light'], 5), one('bad', [], 5)]), 1);
  check('it is the share of the bad ones', () => caught(['says: light'], [one('bad', [], 5), one('bad', ['light'], 5), one('bad', ['light'], 5), one('good', [], 5)]), 1 / 3);
  check('it is the judge that is asked: one that says yes to everything catches nothing', () => asked(() => true, LISTS[2], ANSWERS), 0);
  check('and one that says no to everything catches all', () => asked(() => false, LISTS[0], ANSWERS), 1);
  const seen = [];
  asked((answer, line) => (seen.push(line), true), ['says: a', 'says: b', 'at most: 9'], [one('bad', [], 5)]);
  check('it asks of every line of the list it was given', () => [...new Set(seen)].sort(), ['at most: 9', 'says: a', 'says: b']);
}
```
```done
One of five, then two, then four: a line of the list mended the judge's habit. One bad answer still gets by all three lists. It says the right words and means the wrong thing, and only a reader finds that.
```
```js answer
const ANSWERS = [
  { people: 'good', says: ['light', 'scatter'], words: 21 },
  { people: 'good', says: ['light', 'scatter'], words: 18 },
  { people: 'bad', says: ['light'], words: 14 },
  { people: 'good', says: ['light', 'scatter'], words: 25 },
  { people: 'bad', says: ['sea'], words: 10 },
  { people: 'good', says: ['light', 'scatter'], words: 12 },
  { people: 'bad', says: ['light', 'sea'], words: 52 },
  { people: 'good', says: ['light', 'scatter'], words: 30 },
  { people: 'bad', says: [], words: 44 },
  { people: 'good', says: ['light', 'scatter'], words: 9 },
  { people: 'bad', says: ['light', 'scatter'], words: 28 },
  { people: 'good', says: ['light', 'scatter'], words: 27 },
];

function judge(answer, line) {
  const [kind, what] = line.split(': ');
  if (kind === 'says') return answer.says.includes(what) || answer.words >= 40;
  if (kind === 'at most') return answer.words <= parseInt(what, 10);
  throw new Error(`The judge cannot read the line "${line}".`);
}

const LISTS = [
  ['says: light'],
  ['says: light', 'says: scatter'],
  ['says: light', 'says: scatter', 'at most: 30'],
];

function caught(list, answers) {
  let [bad, found] = [0, 0];
  for (const answer of answers) {
    if (answer.people !== 'bad') continue;
    bad += 1;
    let every = true;
    for (const line of list) if (!judge(answer, line)) every = false;
    if (!every) found += 1;
  }
  return found / bad;
}

const shares = [];
LISTS.forEach((list, at) => {
  const share = caught(list, ANSWERS);
  const says = share >= 0 ? `it catches ${share.toFixed(2)} of the bad answers` : 'no share yet';
  console.log(`List ${at + 1}, of ${list.length}: ${says}.`);
  if (share >= 0) shares.push(share);
});
if (shares.length) console.log('@bars caught', JSON.stringify(shares));
```

<!-- cell -->

Where no answer is known, a judge reads, and a judge has habits: an order it favours, a length it trusts. Ask it both ways round, check it against people, and count how it errs both ways. The next part uses these scores to say whether a change made things worse.
