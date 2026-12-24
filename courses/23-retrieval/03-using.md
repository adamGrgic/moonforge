workspace: retrieval | Retrieval
project: ret3 | 3 · Using it
joins: ai | Building with AI

# Put it in front of the model
## In the prompt
A **language model** is a program that writes an answer to the text it is given, its **prompt**. It can get a fact wrong, and it knows nothing of your handbook.

So the passages found are written into the prompt, before the question, with a line to answer from them. The model then has less need to guess. This is **retrieval-augmented generation**, or RAG.

The passages are numbered, so an answer can name its source. Naming is not proof. Both answers printed here name passage 1, and one contradicts it. An answer is **supported** where its passage says what it claims.

No model runs here: the answers are written by hand.

- The bars: every passage's score, with the two taken marked.

**In practice.** Assistants that answer from a company's documents, or from search results, work this way. Many show numbered sources beside the answer, and as here, a source named does not prove the answer right.

> **Try it.** In `promptOf`, add a line for each passage found: `[1] ` and what it says, then `[2] `, and so on.

```js start prompt.js
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A bus ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
];
const question = { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] };
// How many passages are put in front of the model.
const K = 2;
// Two answers a model might give. Both name passage 1. `claim` is what each says is in it.
const answers = [
  { says: 'Two coins. [1]', cites: 1, claim: 'two coins' },
  { says: 'Three coins. [1]', cites: 1, claim: 'three coins' },
];

function cosine(a, b) {
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

function rank(at, list) {
  const scored = list.map((one, i) => ({ i, says: one.says, score: cosine(at, one.at) }));
  return scored.sort((a, b) => b.score - a.score);
}

// The text a model is given: what to do, the passages found, and the question last.
function promptOf(asked, found) {
  const lines = ['Answer from these passages alone, and name the one you used.'];
  // Add a line for each passage found: "[1] " and what it says, then "[2] ", and so on.
  lines.push(`Question: ${asked}`);
  return lines.join('\n');
}

// Whether a passage says what an answer claims. Here it looks for the words of the claim.
// A person, or a second model, reads the two and judges better.
function supports(passage, claim) {
  return passage.says.includes(claim);
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

const taken = rank(question.at, passages).slice(0, K);
const scores = passages.map((one) => round(cosine(question.at, one.at)));
console.log(`@bars score ${JSON.stringify(scores)} ${taken.map((one) => one.i).join(' ')}`);
console.log(promptOf(question.says, taken));
console.log('');
for (const one of answers) {
  const says = supports(taken[one.cites - 1], one.claim) ? 'says so' : 'does not say so';
  console.log(`A model might answer: ${one.says}  Passage ${one.cites} ${says}.`);
}
```
```js tests
{
  const head = 'Answer from these passages alone, and name the one you used.';
  const two = [{ says: 'One thing.' }, { says: 'Another thing.' }];
  const whole = `${head}\n[1] One thing.\n[2] Another thing.\nQuestion: Why?`;
  check('two passages, numbered from 1', () => promptOf('Why?', two), whole);
  check('the third is numbered 3', () => promptOf('Why?', [...two, { says: 'A third.' }]).split('\n')[3], '[3] A third.');
  check('the question is last', () => promptOf('Why?', two).split('\n').at(-1), 'Question: Why?');
  check('another question, and none found', () => promptOf('When?', []), `${head}\nQuestion: When?`);
}
```
```done
That text is all a model sees of your handbook. Of the two answers, passage 1 supports "Two coins" and contradicts "Three coins", though both name it. A passage that is named still has to be read. And a passage is text from outside: if it holds an order, the model may follow it. Prompt injection and failure modes is the course on that.
```
```js answer
function promptOf(asked, found) {
  const lines = ['Answer from these passages alone, and name the one you used.'];
  found.forEach((one, i) => lines.push(`[${i + 1}] ${one.says}`));
  lines.push(`Question: ${asked}`);
  return lines.join('\n');
}
```

## Within a budget
Each passage in the prompt is paid for and read, every time. So a program keeps to a budget: the passages in their order, as long as they still fit, and none after the first that does not.

> **Then.** Write `fitting(found, most)`: from the first, the passages whose words together come to at most `most`; stop at the first that does not fit.

```js start fitting.js on
// The passages found, in their order, as many as fit in `most` words.
// `one.says.split(' ').length` is how many words a passage holds.
function fitting(found, most) {
  return found;
}

const ranked = rank(question.at, passages);
console.log(promptOf(question.says, fitting(ranked, 12)));
```
```js tests
const three = [{ says: 'a b c' }, { says: 'd e' }, { says: 'f g h i' }];
check('two fit in six', () => fitting(three, 6), three.slice(0, 2));
check('all fit in nine', () => fitting(three, 9), three);
check('none fits in two', () => fitting(three, 2), []);
check('it stops at the first that does not fit', () => fitting([{ says: 'a b c d' }, { says: 'e' }], 3), []);
```
```done
Stopping at the first that does not fit keeps the order honest: a short passage further down is not let in ahead of a better one. Real programs count tokens, not words, but the rule is the same.
```
```js answer
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A bus ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
];
const question = { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] };
// How many passages are put in front of the model.
const K = 2;
// Two answers a model might give. Both name passage 1. `claim` is what each says is in it.
const answers = [
  { says: 'Two coins. [1]', cites: 1, claim: 'two coins' },
  { says: 'Three coins. [1]', cites: 1, claim: 'three coins' },
];

function cosine(a, b) {
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

function rank(at, list) {
  const scored = list.map((one, i) => ({ i, says: one.says, score: cosine(at, one.at) }));
  return scored.sort((a, b) => b.score - a.score);
}

// The text a model is given: what to do, the passages found, and the question last.
function promptOf(asked, found) {
  const lines = ['Answer from these passages alone, and name the one you used.'];
  found.forEach((one, i) => lines.push(`[${i + 1}] ${one.says}`));
  lines.push(`Question: ${asked}`);
  return lines.join('\n');
}

// Whether a passage says what an answer claims. Here it looks for the words of the claim.
// A person, or a second model, reads the two and judges better.
function supports(passage, claim) {
  return passage.says.includes(claim);
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

const taken = rank(question.at, passages).slice(0, K);
const scores = passages.map((one) => round(cosine(question.at, one.at)));
console.log(`@bars score ${JSON.stringify(scores)} ${taken.map((one) => one.i).join(' ')}`);
console.log(promptOf(question.says, taken));
console.log('');
for (const one of answers) {
  const says = supports(taken[one.cites - 1], one.claim) ? 'says so' : 'does not say so';
  console.log(`A model might answer: ${one.says}  Passage ${one.cites} ${says}.`);
}

function fitting(found, most) {
  const kept = [];
  let words = 0;
  for (const one of found) {
    words += one.says.split(' ').length;
    if (words > most) break;
    kept.push(one);
  }
  return kept;
}

const ranked = rank(question.at, passages);
console.log(promptOf(question.says, fitting(ranked, 12)));
```

# When it finds the wrong thing
## A floor
**Decide, then run.** The handbook says nothing of a bank. What will the search find for "Where is the bank?", and how near will it be? Run it, then read on.

There is always a nearest passage, even where nothing fits, and its score can sound near. In front of a model, a wrong passage is worse than none: the model was told to answer from it, and may write something that sounds right.

So a **floor** is set: a score under which nothing counts as found. Then the program can say it found nothing. Too high a floor turns good passages away, and too low a one lets wrong ones through. Where it belongs is found by trying.

- The bars: the scores for both questions, with the nearest marked.

**In practice.** A good assistant built on retrieval says it does not know when nothing found fits. Without a floor or something like it, a question about what is not in the documents still hands the model the nearest passage, fit or not.

```diagram
across
title: The floor: what is found counts only above it
q[A question]:::0 --> best(The nearest passage):::1
best -- above the floor --> used[Put in front of the model]:::2
best -- under it --> none{Nothing found: say so}:::3
```

> **Try it.** Make `found` give back `null` where the score of the best is under the floor.

```js start floor.js
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A bus ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
];
const questions = [
  { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] },
  { says: 'Where is the bank?', at: [0.0, 0.1, 0.9] },
];
// A score under this is not near enough to count. Once it works, try 0.5 and 0.995.
const FLOOR = 0.9;

function cosine(a, b) {
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

// The nearest passage of a list, or null where even that one is under the floor.
function found(at, list, floor) {
  let best = list[0];
  for (const one of list) {
    if (cosine(at, one.at) > cosine(at, best.at)) best = one;
  }
  return best;
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

questions.forEach((one, i) => {
  const scores = passages.map((each) => round(cosine(one.at, each.at)));
  const nearest = scores.indexOf(Math.max(...scores));
  console.log(`@bars question-${i + 1} ${JSON.stringify(scores)} ${nearest}`);
  const best = found(one.at, passages, FLOOR);
  console.log(`${one.says}  The nearest scores ${scores[nearest].toFixed(2)}.`);
  console.log(best ? `  found: ${best.says}` : '  nothing found: no passage met the floor');
});
```
```js tests
{
  const list = [{ name: 'a', at: [1, 0, 0] }, { name: 'b', at: [0, 1, 0] }];
  check('one that is near enough is found', () => found([0.9, 0.1, 0], list, 0.9)?.name, 'a');
  check('a score of 0.71 is under a floor of 0.9', () => found([1, 1.01, 0], list, 0.9), null);
  check('and over a floor of 0.5', () => found([1, 1.01, 0], list, 0.5)?.name, 'b');
  check('nothing shared, and any floor above 0', () => found([0, 0, 1], list, 0.1), null);
  check('a score that is the floor itself is not under it', () => found([1, 0, 0], list, 1)?.name, 'a');
  const ticket = [{ name: 'ticket', at: [0.1, 0.7, 0.7] }];
  check('the bank, with a floor of 0.9', () => found([0.0, 0.1, 0.9], ticket, 0.9), null);
}
```
```done
The bank's nearest was the bus ticket, at 0.78: both are about money. With the floor it finds nothing, and the bus still finds its ticket. No passage met the floor: that is not the same as the handbook not saying.
```
```js answer
function cosine(a, b) {
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

function found(at, list, floor) {
  let best = list[0];
  for (const one of list) {
    if (cosine(at, one.at) > cosine(at, best.at)) best = one;
  }
  return cosine(at, best.at) < floor ? null : best;
}
```

# Did it help?
## Measure it
Every choice so far was a guess: the cosine, the size of a chunk, k, the floor. Whether a change helps is measured, on a **test set**, as in Evaluating: questions written down, each with what should come of it.

Two things are counted. **Found**: the search gave the right passage, or none where none is right. **Supported**: the passage found says what the answer claims.

Each question here comes with the claim of an answer a model might give, written by hand. Looking for its words in the passage is a rough check of support.

**Decide, then run.** Once your answer works: will the two scores be the same?

Nothing of this part is given.

- The bars: the share found, and the share supported.

**In practice.** Many teams that build on retrieval keep test sets like this one and run them after each change. Finding the right passage and giving a supported answer are measured apart, because either can fail alone.

> **Try it.** Write `scores(tests, list, floor)` whole: the share of the tests found, and the share supported.

```js start helped.js
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A bus ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
  { name: 'bakery', says: 'Loaves, rolls, cakes and pies are baked here.', at: [2.7, 0.3, 0.9] },
];
// The test set. `right` names the passage that should be found, or is null for none.
// `claim` is what the answer of a model says is in the passage, or null where it claims nothing,
// as in "I could not find that".
const tests = [
  { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8], right: 'ticket', claim: 'two coins' },
  { says: 'When is bread ready?', at: [0.9, 0.2, 0.1], right: 'bread', claim: 'each morning' },
  { says: 'When does the bus go?', at: [0.1, 0.9, 0.3], right: 'bus', claim: 'at nine' },
  { says: 'When is the train late?', at: [0.0, 0.8, 0.1], right: 'train', claim: 'in rain' },
  {
    says: 'What is cheap to eat?', at: [0.9, 0.1, 0.3], right: 'soup',
    claim: 'cakes and pies are baked here',
  },
  { says: 'Where is the bank?', at: [0.0, 0.1, 0.9], right: null, claim: null },
];
const FLOOR = 0.9;

// From part 1: the cosine, and the nearest passage of a list.
function cosine(a, b) {
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

function nearest(at, list) {
  let best = list[0];
  for (const one of list) {
    if (cosine(at, one.at) > cosine(at, best.at)) best = one;
  }
  return best;
}

// For each test, the passage found is the nearest of `list`, or none where its score is under
// the floor. Give back { found, supported }, each a share of the tests from 0 to 1.
//   found: the name of the passage found is test.right, or none is found and test.right is null.
//   supported: test.claim is null, or a passage is found and its `says` includes test.claim.
// Looking for the words is a simple stand-in. A person, or a second model, reads the two better.
function scores(tests, list, floor) {
}

const yes = (n) => (n === 1 ? 'yes' : 'no');
for (const one of tests) {
  const got = scores([one], passages, FLOOR) || {};
  console.log(`${one.says}  found: ${yes(got.found)}  supported: ${yes(got.supported)}`);
}
// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;
const all = scores(tests, passages, FLOOR) || {};
const both = [round(all.found), round(all.supported)];
console.log(`found ${both[0].toFixed(2)}, supported ${both[1].toFixed(2)}`);
console.log(`@bars found-and-supported ${JSON.stringify(both)}`);
```
```js tests
{
  const list = [{ name: 'a', says: 'red door', at: [1, 0, 0] }, { name: 'b', says: 'blue gate', at: [0, 1, 0] }];
  const t = (at, right, claim) => ({ at, right, claim });
  const both = (found, supported) => ({ found, supported });
  check('found, and supported', () => scores([t([1, 0.1, 0], 'a', 'red')], list, 0.9), both(1, 1));
  check('found, and the answer contradicts it', () => scores([t([1, 0.1, 0], 'a', 'green')], list, 0.9), both(1, 0));
  check('the wrong passage, which supports the answer', () => scores([t([1, 0.1, 0], 'b', 'red')], list, 0.9), both(0, 1));
  check('none meets the floor, none is right, nothing is claimed', () => scores([t([1, 1, 0], null, null)], list, 0.9), both(1, 1));
  check('none meets the floor, and the answer claims something', () => scores([t([1, 1, 0], 'a', 'red')], list, 0.9), both(0, 0));
  check('one is found where none is right', () => scores([t([1, 0.1, 0], null, null)], list, 0.9), both(0, 1));
  check('a score that is the floor itself is found', () => scores([t([1, 0, 0], 'a', 'red')], list, 1), both(1, 1));
  const three = [t([1, 0.1, 0], 'a', 'red'), t([0.1, 1, 0], 'b', 'red'), t([1, 1, 0], 'a', 'red')];
  check('three tests: two found, one supported', () => scores(three, list, 0.9), both(2 / 3, 1 / 3));
  check('a score of 0.71 is over a floor of 0.5', () => scores([t([1, 1.01, 0], 'b', 'blue')], list, 0.5), both(1, 1));
  check('and under a floor of 0.9', () => scores([t([1, 1.01, 0], 'b', 'blue')], list, 0.9), both(0, 0));
  check('one passage, and a floor of 0.5', () => scores([t([1, 1, 0], 'a', 'red')], [list[0]], 0.5), both(1, 1));
}
```
```done
Five of six are found, and four of six answers are supported. The question about cheap food finds the bakery, with a cosine of 1: the wrong passage. Its answer, "cakes and pies are baked here", is supported, for the passage says so, and it does not answer the question. An answer can be true to its passage and beside the point. And the floor was set by looking at one of these questions, so its score flatters it: choose on some questions, and measure on others. Evaluating is the course on this.
```
```js answer
function cosine(a, b) {
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

function nearest(at, list) {
  let best = list[0];
  for (const one of list) {
    if (cosine(at, one.at) > cosine(at, best.at)) best = one;
  }
  return best;
}

function scores(tests, list, floor) {
  let found = 0;
  let supported = 0;
  for (const one of tests) {
    let passage = nearest(one.at, list);
    if (cosine(one.at, passage.at) < floor) passage = null;
    if ((passage ? passage.name : null) === one.right) found += 1;
    if (one.claim === null || (passage !== null && passage.says.includes(one.claim))) supported += 1;
  }
  return { found: found / tests.length, supported: supported / tests.length };
}
```

<!-- cell -->

Places for meaning, chunks to search, a ranking, a floor, and a measure of whether it helped: that is retrieval. A model given good passages answers from them; given poor ones, it answers from them too, which is why the finding is most of the work.
