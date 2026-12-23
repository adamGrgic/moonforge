workspace: retrieval | Retrieval
project: ret3 | 3 · Using it

# Put it in front of the model
A **language model** is a program that writes an answer to the text it is given, its **prompt**. It knows what it once read, and nothing of your handbook.

So the passages found are written into the prompt, before the question, with a line that says to answer from them. The model then reads the answer off the page, and need not guess. This is **retrieval-augmented generation**, or RAG.

The passages are numbered, so that an answer can say which it came from, and a person can check.

No model runs here. The program prints the prompt. A real model, sent it, might answer: "Two coins, by passage 1."

- The bars: every passage's score, with the two taken marked.

> **Try it.** In `promptOf`, add a line for each passage found: `[1] ` and what it says, then `[2] `, and so on.

```javascript start prompt.js
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
];
const question = { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] };
// How many passages are put in front of the model.
const K = 2;

function cosine(a, b) {
  const sum = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return sum(a, b) / Math.sqrt(sum(a, a) * sum(b, b));
}

function rank(at, list) {
  const scored = list.map((one, i) => ({ i, says: one.says, score: cosine(at, one.at) }));
  return scored.sort((a, b) => b.score - a.score);
}

// The text a model is given: what to do, the passages found, and the question last.
function promptOf(asked, found) {
  const lines = ['Answer from these passages alone. If they do not say, say so.'];
  // Add a line for each passage found: "[1] " and what it says, then "[2] ", and so on.
  lines.push(`Question: ${asked}`);
  return lines.join('\n');
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

const taken = rank(question.at, passages).slice(0, K);
const scores = passages.map((one) => round(cosine(question.at, one.at)));
console.log(`@bars score ${JSON.stringify(scores)} ${taken.map((one) => one.i).join(' ')}`);
console.log(promptOf(question.says, taken));
```
```javascript tests
{
  const show = (one) => (typeof one === 'number' ? String(one) : JSON.stringify(one) ?? String(one));
  const same = (got, want) => (typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) < 1e-6 : show(got) === show(want));
  const check = (says, f, want) => {
    let line;
    try {
      const got = f();
      line = same(got, want) ? `@ok ${says}` : `@no ${says}. It gave ${show(got)}, and should give ${show(want)}`;
    } catch (wrong) {
      line = `@no ${says}: ${wrong}`;
    }
    console.log(line.replace(/\s+/g, ' ').slice(0, 400));
  };
  const head = 'Answer from these passages alone. If they do not say, say so.';
  const two = [{ says: 'One thing.' }, { says: 'Another thing.' }];
  check('two passages, numbered from 1', () => promptOf('Why?', two), `${head}\n[1] One thing.\n[2] Another thing.\nQuestion: Why?`);
  check('the third is numbered 3', () => promptOf('Why?', [...two, { says: 'A third.' }]).split('\n')[3], '[3] A third.');
  check('the question is last', () => promptOf('Why?', two).split('\n').at(-1), 'Question: Why?');
  check('none found', () => promptOf('Why?', []), `${head}\nQuestion: Why?`);
}
```
```done
That text is all a model sees of your handbook. What was not found, it cannot use.
```
```javascript answer
function promptOf(asked, found) {
  const lines = ['Answer from these passages alone. If they do not say, say so.'];
  found.forEach((one, i) => lines.push(`[${i + 1}] ${one.says}`));
  lines.push(`Question: ${asked}`);
  return lines.join('\n');
}
```

# When it finds the wrong thing
There is always a nearest passage, even where nothing fits. Ask where the bank is, and the nearest is the one about the price of a ticket: both are about money. Its score is 0.78, which sounds near and is not.

In front of a model, a wrong passage is worse than none. The model was told to answer from it, and may write something that sounds right.

So a **floor** is set: a score under which nothing counts as found. The program can then say that the handbook does not say. Too high a floor turns good passages away, and too low a one lets wrong ones through. Where it belongs is found by trying.

- The bars: the scores for each of the two questions, with the nearest marked.

> **Try it.** Make `found` give back `null` where the score of the best is under the floor.

```javascript start floor.js
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A ticket costs two coins.', at: [0.1, 0.7, 0.7] },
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
  const sum = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return sum(a, b) / Math.sqrt(sum(a, a) * sum(b, b));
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
  console.log(one.says);
  console.log(best ? `  found: ${best.says}` : '  nothing found: the handbook does not say');
});
```
```javascript tests
{
  const show = (one) => (typeof one === 'number' ? String(one) : JSON.stringify(one) ?? String(one));
  const same = (got, want) => (typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) < 1e-6 : show(got) === show(want));
  const check = (says, f, want) => {
    let line;
    try {
      const got = f();
      line = same(got, want) ? `@ok ${says}` : `@no ${says}. It gave ${show(got)}, and should give ${show(want)}`;
    } catch (wrong) {
      line = `@no ${says}: ${wrong}`;
    }
    console.log(line.replace(/\s+/g, ' ').slice(0, 400));
  };
  const list = [{ name: 'a', at: [1, 0, 0] }, { name: 'b', at: [0, 1, 0] }];
  check('one that is near enough is found', () => found([0.9, 0.1, 0], list, 0.9)?.name, 'a');
  check('a score of 0.71 is under a floor of 0.9', () => found([1, 1.01, 0], list, 0.9), null);
  check('and over a floor of 0.5', () => found([1, 1.01, 0], list, 0.5)?.name, 'b');
  check('nothing shared, and any floor above 0', () => found([0, 0, 1], list, 0.1), null);
  check('the bank, with a floor of 0.9', () => found([0.0, 0.1, 0.9], [{ name: 'ticket', at: [0.1, 0.7, 0.7] }], 0.9), null);
}
```
```done
The question about the bank finds nothing now, and the one about the bus still finds its ticket. Saying that it is not there is an answer too.
```
```javascript answer
function cosine(a, b) {
  const sum = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return sum(a, b) / Math.sqrt(sum(a, a) * sum(b, b));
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
Every choice so far was a guess: the sum or the cosine, the size of a chunk, k, the floor. Whether a change helps is not seen from one question. It is measured.

Write down questions, and for each the passage that should be found, or none where the handbook does not say. That is a **test set**. Run each way of finding over it, and count how often it is right. Each way gets one number, and numbers can be compared.

Three ways are tried here: the sum, the cosine, and the cosine with a floor.

A real test set has hundreds of questions, from people who know the answers. Six show how it goes.

- The bars: the share each way got right.

> **Try it.** Write `share(tests, find)`: how many of the tests `find` gets right, divided by how many there are.

```javascript start helped.js
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
  { name: 'bakery', says: 'Loaves, rolls, cakes and pies are baked here.', at: [2.7, 0.3, 0.9] },
];
// The test set: each question with the passage that should be found, or null for none.
const tests = [
  { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8], right: 'ticket' },
  { says: 'When is bread ready?', at: [0.9, 0.2, 0.1], right: 'bread' },
  { says: 'When does the bus go?', at: [0.1, 0.9, 0.3], right: 'bus' },
  { says: 'Is the train on time?', at: [0.0, 0.8, 0.1], right: 'train' },
  { says: 'What is cheap to eat?', at: [0.9, 0.1, 0.3], right: 'soup' },
  { says: 'Where is the bank?', at: [0.0, 0.1, 0.9], right: null },
];

function alike(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cosine(a, b) {
  return alike(a, b) / Math.sqrt(alike(a, a) * alike(b, b));
}

// The passage that a measure says is most like `at`.
function best(at, measure) {
  let most = passages[0];
  for (const one of passages) {
    if (measure(at, one.at) > measure(at, most.at)) most = one;
  }
  return most;
}

// The nearest by the cosine, or null where even that one is under a floor of 0.9.
function floored(at) {
  const most = best(at, cosine);
  return cosine(at, most.at) < 0.9 ? null : most.name;
}

// Three ways of finding. Each gives the name of a passage, or null for none.
const ways = [
  { name: 'by-the-sum', find: (at) => best(at, alike).name },
  { name: 'by-the-cosine', find: (at) => best(at, cosine).name },
  { name: 'with-a-floor', find: floored },
];

// The share of the tests that `find` gets right, from 0 to 1.
function share(tests, find) {
  let right = 0;
  // Count each test where find(test.at) is test.right.
  return right / tests.length;
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

const said = (name) => name ?? 'nothing';
for (const one of tests) {
  const each = ways.map((way) => said(way.find(one.at))).join(', ');
  console.log(`${one.says} Right: ${said(one.right)}. Found: ${each}`);
}
const shares = ways.map((way) => round(share(tests, way.find)));
ways.forEach((way, i) => console.log(`${way.name}: ${shares[i].toFixed(2)} of the tests right`));
console.log(`@bars share-right ${JSON.stringify(shares)}`);
```
```javascript tests
{
  const show = (one) => (typeof one === 'number' ? String(one) : JSON.stringify(one) ?? String(one));
  const same = (got, want) => (typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) < 1e-6 : show(got) === show(want));
  const check = (says, f, want) => {
    let line;
    try {
      const got = f();
      line = same(got, want) ? `@ok ${says}` : `@no ${says}. It gave ${show(got)}, and should give ${show(want)}`;
    } catch (wrong) {
      line = `@no ${says}: ${wrong}`;
    }
    console.log(line.replace(/\s+/g, ' ').slice(0, 400));
  };
  const set = [{ at: 1, right: 'a' }, { at: 2, right: 'b' }, { at: 3, right: null }, { at: 4, right: 'd' }];
  check('all four right', () => share(set, (at) => [null, 'a', 'b', null, 'd'][at]), 1);
  check('one of four', () => share(set, () => 'a'), 0.25);
  check('none found, where none should be, is right', () => share(set, () => null), 0.25);
  check('three of four', () => share(set, (at) => [null, 'a', 'b', 'c', 'd'][at]), 0.75);
  check('none right', () => share(set, () => 'x'), 0);
}
```
```done
The sum is right once in six, the cosine four times, and the floor adds a fifth. One question still fails every way, and now you know which.
```
```javascript answer
function share(tests, find) {
  let right = 0;
  for (const one of tests) {
    if (find(one.at) === one.right) right += 1;
  }
  return right / tests.length;
}
```
