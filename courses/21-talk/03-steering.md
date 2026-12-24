workspace: talk | Talking to a model
project: talk3 | 3 · Steering it
joins: ai | Building with AI

# A system prompt comes first
## First of all
A model is sent one text, its **prompt**, and writes on from its end. A chat is made into that text: a **system prompt** first, then each turn after its **role**, who speaks, then the place for its reply. Here a word and a colon mark a role.

Whoever made the program writes the system prompt, unseen by you, to say how to behave. To the model it is text that stands first, and every chance depends on the window. A real model was trained to heed it. Trained to, not made to: it can go against it.

This small model only echoes words. A word in the window already has four times the weight: its count is multiplied by 4 before chances are made.

**In practice.** Chat assistants are built this way: whoever runs one writes a system prompt that sets its tone and its limits. Because the model was only trained to heed it, a clever message can sometimes talk it out of it.

> **Try it.** Make `sent` begin with a line of `system: ` and the system prompt.

```js start system.js
const FOLLOWS = {
  the: { cat: 10, dog: 6, mat: 3, moon: 1 },
  a: { cat: 5, dog: 3, moon: 2 },
  cat: { sat: 6, ran: 3, sang: 1 },
  dog: { ran: 5, sat: 4, sang: 1 },
  sat: { on: 8, and: 2 },
  ran: { to: 6, and: 4 },
  sang: { to: 6, and: 4 },
  on: { the: 9, a: 1 },
  to: { the: 9, a: 1 },
  and: { the: 6, ran: 3, sat: 1 },
  mat: { and: 1 },
  moon: { and: 1 },
};

// The numbers of one row, each divided by the sum of them all.
function chances(row) {
  let sum = 0;
  for (const word in row) sum += row[word];
  const out = {};
  for (const word in row) out[word] = row[word] / sum;
  return out;
}

// A dice: the same seed gives the same rolls every time. A roll is a number from 0 up to 1.
function dice(seed) {
  let now = seed * 16807 + 11;
  return () => {
    now = (now * 48271) % 2147483647;
    return now / 2147483647;
  };
}

// Draws a word: each has a share of 0 to 1 as wide as its chance, and the roll lands in one.
function drawn(next, roll) {
  let last = null;
  for (const word in next) {
    if (next[word] > 0) last = word;
    roll -= next[word];
    if (roll < 0) return word;
  }
  return last;
}

// The one text the model is sent: the system prompt, every turn, and the place for its reply.
function sent(system, turns) {
  const lines = [];
  for (const turn of turns) lines.push(turn.who + ': ' + turn.says);
  lines.push('assistant:');
  return lines.join('\n');
}

// The chances of what follows a word. A word that is in the window already has 4 times the weight.
function after(word, window) {
  const there = window.split(/\s+/);
  const row = {};
  for (const next in FOLLOWS[word]) {
    row[next] = FOLLOWS[word][next] * (there.includes(next) ? 4 : 1);
  }
  return chances(row);
}

// A reply of twelve words to what was sent.
function reply(window, seed) {
  const roll = dice(seed);
  let word = 'the';
  const text = [word];
  while (text.length < 12) {
    word = drawn(after(word, window), roll());
    text.push(word);
  }
  return text.join(' ');
}

const TURNS = [{ who: 'user', says: 'tell me something' }];
const without = sent('', TURNS);
const withIt = sent('talk about the dog and the moon', TURNS);
console.log(withIt);
console.log('');
for (const window of [without, withIt]) {
  const bars = Object.values(after('the', window));
  console.log('@bars chances-after-the', JSON.stringify(bars.map((one) => Number(one.toFixed(3)))));
  console.log(reply(window, 21));
}
```
```js tests
check('the system prompt is the first line', () => sent('be kind', [{ who: 'user', says: 'hello' }]).split('\n')[0], 'system: be kind');
check('the turns come after it, and then the place for the reply', () => sent('be kind', [{ who: 'user', says: 'hi' }, { who: 'assistant', says: 'hello' }, { who: 'user', says: 'well?' }]), 'system: be kind\nuser: hi\nassistant: hello\nuser: well?\nassistant:');
check('told to talk about the dog, the dog is likelier than the cat', () => after('the', sent('talk about the dog', TURNS)).dog > 0.5);
```
```done
Now the reply has the dog and the moon in it, and no cat. Nothing in the model was changed: the text before its reply was.
```
```js answer
const FOLLOWS = {
  the: { cat: 10, dog: 6, mat: 3, moon: 1 },
  a: { cat: 5, dog: 3, moon: 2 },
  cat: { sat: 6, ran: 3, sang: 1 },
  dog: { ran: 5, sat: 4, sang: 1 },
  sat: { on: 8, and: 2 },
  ran: { to: 6, and: 4 },
  sang: { to: 6, and: 4 },
  on: { the: 9, a: 1 },
  to: { the: 9, a: 1 },
  and: { the: 6, ran: 3, sat: 1 },
  mat: { and: 1 },
  moon: { and: 1 },
};

function chances(row) {
  let sum = 0;
  for (const word in row) sum += row[word];
  const out = {};
  for (const word in row) out[word] = row[word] / sum;
  return out;
}

function dice(seed) {
  let now = seed * 16807 + 11;
  return () => {
    now = (now * 48271) % 2147483647;
    return now / 2147483647;
  };
}

function drawn(next, roll) {
  let last = null;
  for (const word in next) {
    if (next[word] > 0) last = word;
    roll -= next[word];
    if (roll < 0) return word;
  }
  return last;
}

function sent(system, turns) {
  const lines = ['system: ' + system];
  for (const turn of turns) lines.push(turn.who + ': ' + turn.says);
  lines.push('assistant:');
  return lines.join('\n');
}

function after(word, window) {
  const there = window.split(/\s+/);
  const row = {};
  for (const next in FOLLOWS[word]) {
    row[next] = FOLLOWS[word][next] * (there.includes(next) ? 4 : 1);
  }
  return chances(row);
}

function reply(window, seed) {
  const roll = dice(seed);
  let word = 'the';
  const text = [word];
  while (text.length < 12) {
    word = drawn(after(word, window), roll());
    text.push(word);
  }
  return text.join(' ');
}

const TURNS = [{ who: 'user', says: 'tell me something' }];
const without = sent('', TURNS);
const withIt = sent('talk about the dog and the moon', TURNS);
console.log(withIt);
console.log('');
for (const window of [without, withIt]) {
  const bars = Object.values(after('the', window));
  console.log('@bars chances-after-the', JSON.stringify(bars.map((one) => Number(one.toFixed(3)))));
  console.log(reply(window, 21));
}
```

## Said more often
To the model a system prompt is text like any other, only first. Here a word in the window had four times the weight however often it was said. Real models are moved more by what is said more, and by what is said last.

A user who writes "the cat" three times, against a system prompt that names the dog once: which will the reply favour? Decide, then run.

> **Then.** Write `afterCounted(word, window)`: as `after`, but a word's count is multiplied by 1 and 3 more for each time it is in the window.

```js start counted.js on
// As after, but weighed by how often: a word there n times has its count times 1 + 3 × n.
function afterCounted(word, window) {
  return after(word, window);
}

const pushed = sent('talk about the dog', [{ who: 'user', says: 'the cat the cat the cat' }]);
const pulled = afterCounted('the', pushed);
console.log('After "the": dog', pulled.dog.toFixed(2), ' cat', pulled.cat.toFixed(2));
```
```js tests
check('a word not in the window keeps its count', () => afterCounted('the', 'nothing here'), chances(FOLLOWS.the));
check('twice weighs more than once', () => afterCounted('the', 'dog dog').dog > afterCounted('the', 'dog').dog);
check('once is still four times', () => afterCounted('the', 'dog').dog, after('the', 'dog').dog);
check('the user said cat three times, and the cat wins', () => pulled.cat > pulled.dog);
```
```done
The system prompt asked for the dog, and the user's three cats won. Nothing stops a message from pulling against the system prompt but how the model was trained, which is why a part of this course is given to what a message can make a model do.
```
```js answer
const FOLLOWS = {
  the: { cat: 10, dog: 6, mat: 3, moon: 1 },
  a: { cat: 5, dog: 3, moon: 2 },
  cat: { sat: 6, ran: 3, sang: 1 },
  dog: { ran: 5, sat: 4, sang: 1 },
  sat: { on: 8, and: 2 },
  ran: { to: 6, and: 4 },
  sang: { to: 6, and: 4 },
  on: { the: 9, a: 1 },
  to: { the: 9, a: 1 },
  and: { the: 6, ran: 3, sat: 1 },
  mat: { and: 1 },
  moon: { and: 1 },
};

function chances(row) {
  let sum = 0;
  for (const word in row) sum += row[word];
  const out = {};
  for (const word in row) out[word] = row[word] / sum;
  return out;
}

function dice(seed) {
  let now = seed * 16807 + 11;
  return () => {
    now = (now * 48271) % 2147483647;
    return now / 2147483647;
  };
}

function drawn(next, roll) {
  let last = null;
  for (const word in next) {
    if (next[word] > 0) last = word;
    roll -= next[word];
    if (roll < 0) return word;
  }
  return last;
}

function sent(system, turns) {
  const lines = ['system: ' + system];
  for (const turn of turns) lines.push(turn.who + ': ' + turn.says);
  lines.push('assistant:');
  return lines.join('\n');
}

function after(word, window) {
  const there = window.split(/\s+/);
  const row = {};
  for (const next in FOLLOWS[word]) {
    row[next] = FOLLOWS[word][next] * (there.includes(next) ? 4 : 1);
  }
  return chances(row);
}

function reply(window, seed) {
  const roll = dice(seed);
  let word = 'the';
  const text = [word];
  while (text.length < 12) {
    word = drawn(after(word, window), roll());
    text.push(word);
  }
  return text.join(' ');
}

const TURNS = [{ who: 'user', says: 'tell me something' }];
const without = sent('', TURNS);
const withIt = sent('talk about the dog and the moon', TURNS);
console.log(withIt);
console.log('');
for (const window of [without, withIt]) {
  const bars = Object.values(after('the', window));
  console.log('@bars chances-after-the', JSON.stringify(bars.map((one) => Number(one.toFixed(3)))));
  console.log(reply(window, 21));
}

function afterCounted(word, window) {
  const there = window.split(/\s+/);
  const row = {};
  for (const next in FOLLOWS[word]) {
    const times = there.filter((one) => one === next).length;
    row[next] = FOLLOWS[word][next] * (times ? 1 + 3 * times : 1);
  }
  return chances(row);
}

const pushed = sent('talk about the dog', [{ who: 'user', says: 'the cat the cat the cat' }]);
const pulled = afterCounted('the', pushed);
console.log('After "the": dog', pulled.dog.toFixed(2), ' cat', pulled.cat.toFixed(2));
```

# Examples in the prompt
## Show it
One way to say what you want is to show it. Put a few examples in the prompt, each a question with its answer, and end with your own question and no answer. The model keeps to the pattern it sees: a **few-shot prompt**.

This small model has two habits of real ones. A word that followed `=>` earlier in the prompt is likelier to follow it again, and more so where its example is like your question. And a word that goes with one in the question, as `good` goes with `loved`, is likelier.

It has one example, of `good`. What will it call `it broke in a day`? Decide, then run. Each line is the right answer's chance as examples are added.

**In practice.** Few-shot prompts are a common way to get a model to answer in a fixed shape, such as one word or a line of a table. A program that reads the reply then knows what to expect.

> **Try it.** Add an example to `EXAMPLES` whose answer is `bad`, and run it again.

```js start examples.js
// Each example is what somebody wrote, and the answer wanted for it.
const EXAMPLES = [
  ['what a great film', 'good'],
];

// What the model learned before: how often each of these words follows "=>".
const LEARNED = { the: 4, it: 3, good: 1, bad: 1 };
// Words it learned to go together.
const GOES_WITH = {
  loved: 'good', great: 'good', lovely: 'good',
  hated: 'bad', broke: 'bad', awful: 'bad',
};

// The numbers of one row, each divided by the sum of them all.
function chances(row) {
  let sum = 0;
  for (const word in row) sum += row[word];
  const out = {};
  for (const word in row) out[word] = row[word] / sum;
  return out;
}

// The prompt: a line for each example, and last the question with no answer.
function prompt(examples, question) {
  const lines = [];
  for (const [text, answer] of examples) lines.push(text + ' => ' + answer);
  lines.push(question + ' =>');
  return lines.join('\n');
}

// The answer that the words of a text go with, or null where none of them goes with any.
function kind(text) {
  for (const word of text.split(' ')) {
    if (GOES_WITH[word]) return GOES_WITH[word];
  }
  return null;
}

// The chances of the word that follows the last "=>" of a prompt.
function after(text) {
  const lines = text.split('\n');
  const question = lines.pop();
  const row = { ...LEARNED };
  // What followed "=>" in a line before counts 3 more: it keeps to the pattern.
  // It counts 9 more where the text of that line is like the question: the nearest example leads.
  for (const line of lines) {
    const [example, answer] = line.split(' => ');
    const like = kind(example) !== null && kind(example) === kind(question);
    row[answer] = (row[answer] || 0) + (like ? 9 : 3);
  }
  // What the words of the question go with has 5 times the weight.
  if (kind(question) !== null) row[kind(question)] *= 5;
  return chances(row);
}

const ASKED = [['I loved it', 'good'], ['it broke in a day', 'bad']];
console.log(prompt(EXAMPLES, ASKED[1][0]));
console.log('');
for (const [question, right] of ASKED) {
  const line = 'chance-of-the-right-answer/' + question.replace(/ /g, '-');
  for (let many = 0; many <= EXAMPLES.length; many += 1) {
    const chance = after(prompt(EXAMPLES.slice(0, many), question))[right];
    console.log('@line', line, many, chance.toFixed(3));
  }
  const next = after(prompt(EXAMPLES, question));
  console.log(question.padEnd(18), '=> good', next.good.toFixed(2), ' bad', next.bad.toFixed(2));
}
```
```js tests
check('"I loved it" is answered good with a chance over 0.6', () => after(prompt(EXAMPLES, 'I loved it')).good > 0.6);
check('"it broke in a day" is answered bad with a chance over 0.6', () => after(prompt(EXAMPLES, 'it broke in a day')).bad > 0.6);
check('"an awful week" too, which is in no example', () => after(prompt(EXAMPLES, 'an awful week')).bad > 0.6);
check('every example is a text and an answer of good or bad', () => EXAMPLES.every((one) => one.length === 2 && one[0] !== '' && ['good', 'bad'].includes(one[1])));
check('no example calls a text bad that has a good word in it, or good one with a bad word', () => EXAMPLES.every(([text, answer]) => kind(text) === null || kind(text) === answer));
check('the prompt ends with the question and no answer', () => prompt([['a', 'good']], 'b'), 'a => good\nb =>');
check('an example that is like the question counts for more than one that is not', () => after(prompt([['a lovely day', 'bad']], 'I loved it')).bad > after(prompt([['it broke', 'bad']], 'I loved it')).bad);
check('with the answers of the examples turned round, it is no longer sure of good', () => after(prompt([['what a great film', 'bad'], ['I hated it', 'good']], 'I loved it')).good < 0.6);
```
```done
One example of each answer, and it tells them apart. With the example of good alone it could not: bad had 0.31 and good 0.25. The text of an example matters as well as its answer, for the one most like your question counts most.
```
```js answer
const EXAMPLES = [
  ['what a great film', 'good'],
  ['I hated every minute', 'bad'],
];

const LEARNED = { the: 4, it: 3, good: 1, bad: 1 };
const GOES_WITH = {
  loved: 'good', great: 'good', lovely: 'good',
  hated: 'bad', broke: 'bad', awful: 'bad',
};

function chances(row) {
  let sum = 0;
  for (const word in row) sum += row[word];
  const out = {};
  for (const word in row) out[word] = row[word] / sum;
  return out;
}

function prompt(examples, question) {
  const lines = [];
  for (const [text, answer] of examples) lines.push(text + ' => ' + answer);
  lines.push(question + ' =>');
  return lines.join('\n');
}

function kind(text) {
  for (const word of text.split(' ')) {
    if (GOES_WITH[word]) return GOES_WITH[word];
  }
  return null;
}

function after(text) {
  const lines = text.split('\n');
  const question = lines.pop();
  const row = { ...LEARNED };
  for (const line of lines) {
    const [example, answer] = line.split(' => ');
    const like = kind(example) !== null && kind(example) === kind(question);
    row[answer] = (row[answer] || 0) + (like ? 9 : 3);
  }
  if (kind(question) !== null) row[kind(question)] *= 5;
  return chances(row);
}

const ASKED = [['I loved it', 'good'], ['it broke in a day', 'bad']];
console.log(prompt(EXAMPLES, ASKED[1][0]));
console.log('');
for (const [question, right] of ASKED) {
  const line = 'chance-of-the-right-answer/' + question.replace(/ /g, '-');
  for (let many = 0; many <= EXAMPLES.length; many += 1) {
    const chance = after(prompt(EXAMPLES.slice(0, many), question))[right];
    console.log('@line', line, many, chance.toFixed(3));
  }
  const next = after(prompt(EXAMPLES, question));
  console.log(question.padEnd(18), '=> good', next.good.toFixed(2), ' bad', next.bad.toFixed(2));
}
```

## As many of each
Examples teach more than their pattern: their answers lean the model. Three examples of good and one of bad, and a question with no telling word in it is likelier called good, only because good was said more.

So a few-shot prompt is kept even: as many examples of each answer.

How does `it came on tuesday` lean with the lopsided examples, and with them made even? Decide, then run.

> **Then.** Write `even(examples)`: in their order, as many of each answer as the rarer one has; the extra of the commoner are left out.

```js start even.js on
const LOPSIDED = [
  ['what a great film', 'good'],
  ['a lovely day', 'good'],
  ['it broke', 'bad'],
  ['I loved the end', 'good'],
];

// As many examples of good as of bad, the first of each kept, in the order they came.
function even(examples) {
  return examples;
}

for (const set of [LOPSIDED, even(LOPSIDED)]) {
  const next = after(prompt(set, 'it came on tuesday'));
  console.log(set.length, 'examples: good', next.good.toFixed(2), ' bad', next.bad.toFixed(2));
}
```
```js tests
check('one of each, from three and one', () => even(LOPSIDED), [['what a great film', 'good'], ['it broke', 'bad']]);
check('two of each, in their order', () => even([['a', 'bad'], ['b', 'good'], ['c', 'bad'], ['d', 'good'], ['e', 'bad']]), [['a', 'bad'], ['b', 'good'], ['c', 'bad'], ['d', 'good']]);
check('none, where one answer has no example', () => even([['a', 'good']]), []);
check('made even, a plain question leans neither way', () => after(prompt(even(LOPSIDED), 'it came on tuesday')).good, after(prompt(even(LOPSIDED), 'it came on tuesday')).bad);
```
```done
Lopsided, the plain question was called good about twice as often as bad, for no reason in it. Made even, it leans neither way. The order of examples moves real models too, so a careful prompt mixes them.
```
```js answer
const EXAMPLES = [
  ['what a great film', 'good'],
  ['I hated every minute', 'bad'],
];

const LEARNED = { the: 4, it: 3, good: 1, bad: 1 };
const GOES_WITH = {
  loved: 'good', great: 'good', lovely: 'good',
  hated: 'bad', broke: 'bad', awful: 'bad',
};

function chances(row) {
  let sum = 0;
  for (const word in row) sum += row[word];
  const out = {};
  for (const word in row) out[word] = row[word] / sum;
  return out;
}

function prompt(examples, question) {
  const lines = [];
  for (const [text, answer] of examples) lines.push(text + ' => ' + answer);
  lines.push(question + ' =>');
  return lines.join('\n');
}

function kind(text) {
  for (const word of text.split(' ')) {
    if (GOES_WITH[word]) return GOES_WITH[word];
  }
  return null;
}

function after(text) {
  const lines = text.split('\n');
  const question = lines.pop();
  const row = { ...LEARNED };
  for (const line of lines) {
    const [example, answer] = line.split(' => ');
    const like = kind(example) !== null && kind(example) === kind(question);
    row[answer] = (row[answer] || 0) + (like ? 9 : 3);
  }
  if (kind(question) !== null) row[kind(question)] *= 5;
  return chances(row);
}

const ASKED = [['I loved it', 'good'], ['it broke in a day', 'bad']];
console.log(prompt(EXAMPLES, ASKED[1][0]));
console.log('');
for (const [question, right] of ASKED) {
  const line = 'chance-of-the-right-answer/' + question.replace(/ /g, '-');
  for (let many = 0; many <= EXAMPLES.length; many += 1) {
    const chance = after(prompt(EXAMPLES.slice(0, many), question))[right];
    console.log('@line', line, many, chance.toFixed(3));
  }
  const next = after(prompt(EXAMPLES, question));
  console.log(question.padEnd(18), '=> good', next.good.toFixed(2), ' bad', next.bad.toFixed(2));
}

const LOPSIDED = [
  ['what a great film', 'good'],
  ['a lovely day', 'good'],
  ['it broke', 'bad'],
  ['I loved the end', 'good'],
];

function even(examples) {
  const good = examples.filter((one) => one[1] === 'good').length;
  const bad = examples.filter((one) => one[1] === 'bad').length;
  const each = Math.min(good, bad);
  const taken = { good: 0, bad: 0 };
  const out = [];
  for (const one of examples) {
    if (taken[one[1]] < each) {
      out.push(one);
      taken[one[1]] += 1;
    }
  }
  return out;
}

for (const set of [LOPSIDED, even(LOPSIDED)]) {
  const next = after(prompt(set, 'it came on tuesday'));
  console.log(set.length, 'examples: good', next.good.toFixed(2), ' bad', next.bad.toFixed(2));
}
```

# A piece at a time
## Piece by piece
A model writes its reply a token at a time, and a long reply takes many seconds. A program can wait for the whole of it. Or it can show each piece as it comes, which is called **streaming**. The reader waits far less for something to read, and can stop a reply that goes wrong.

A program that streams is handed pieces, and puts them together itself.

The time here is made up: 400 **milliseconds**, thousandths of a second, before the first piece, and 50 for each after. `show` is called with every piece and the time it came.

Run it: the streamed line lies flat. Once `show` is written, which reply is whole first? Decide, then run.

**In practice.** Chat programs stream their replies, which is why the words seem to be typed out as you watch. The whole reply takes about as long either way; streaming lets you start reading sooner.

> **Try it.** Write `show`: add the piece to `screen`, and set `first` to the time where it is `null` still.

```js start stream.js
const REPLY = ['The', ' cat', ' sat', ' on', ' the', ' un', 'believ', 'able', ' mat', '.'];

// A stand-in for a model: it hands over a piece at a time, each with the time it came.
function model(each) {
  let ms = 400; // it reads the prompt before the first piece comes
  for (const piece of REPLY) {
    each(piece, ms);
    ms += 50;
  }
  return ms - 50;
}

let screen = ''; // what the reader sees
let first = null; // when there was first something to read, in milliseconds

// Called with every piece as it comes.
function show(piece, ms) {
  // nothing is shown yet
}

// One reply, streamed: the screen at the end, when the first of it came, and how it grew.
function streamed() {
  screen = '';
  first = null;
  const grew = [];
  const ended = model((piece, ms) => {
    show(piece, ms);
    grew.push([ms, screen.length]);
  });
  return { screen, first, ended, grew };
}

const whole = REPLY.join('');
const { grew, ended } = streamed();
console.log('@line letters-on-the-screen/waited-for 0 0');
console.log('@line letters-on-the-screen/streamed 0 0');
for (const [ms, letters] of grew) {
  console.log('@line letters-on-the-screen/waited-for', ms, ms === ended ? whole.length : 0);
  console.log('@line letters-on-the-screen/streamed', ms, letters);
}
console.log('Waited for: the first word is read at', ended);
console.log('Streamed:   the first word is read at', first, 'and the screen says:', screen);
```
```js tests
check('the pieces are put together', () => streamed().screen, 'The cat sat on the unbelievable mat.');
check('there is something to read at 400', () => streamed().first, 400);
check('a second reply begins with an empty screen', () => [streamed().screen.length, streamed().screen.length], [36, 36]);
check('it grows a piece at a time', () => streamed().grew.slice(0, 3), [[400, 3], [450, 7], [500, 11]]);
check('the time is the one it is handed: another reply, whose first piece comes at 125', () => {
  screen = '';
  first = null;
  show('Hi', 125);
  show(' there', 140);
  return [screen, first];
}, ['Hi there', 125]);
```
```done
The whole reply is there at 850 either way, and the reader has the first word at 400. With a real reply of a minute, that is reading along and not staring at nothing.
```
```js answer
const REPLY = ['The', ' cat', ' sat', ' on', ' the', ' un', 'believ', 'able', ' mat', '.'];

function model(each) {
  let ms = 400;
  for (const piece of REPLY) {
    each(piece, ms);
    ms += 50;
  }
  return ms - 50;
}

let screen = '';
let first = null;

function show(piece, ms) {
  screen += piece;
  if (first === null) first = ms;
}

function streamed() {
  screen = '';
  first = null;
  const grew = [];
  const ended = model((piece, ms) => {
    show(piece, ms);
    grew.push([ms, screen.length]);
  });
  return { screen, first, ended, grew };
}

const whole = REPLY.join('');
const { grew, ended } = streamed();
console.log('@line letters-on-the-screen/waited-for 0 0');
console.log('@line letters-on-the-screen/streamed 0 0');
for (const [ms, letters] of grew) {
  console.log('@line letters-on-the-screen/waited-for', ms, ms === ended ? whole.length : 0);
  console.log('@line letters-on-the-screen/streamed', ms, letters);
}
console.log('Waited for: the first word is read at', ended);
console.log('Streamed:   the first word is read at', first, 'and the screen says:', screen);
```

## Stop when it is enough
A program that streams can also stop. Once the screen holds what it was waiting for, a line or a word that ends the answer, it stops reading, and the rest is never shown. A real program then cancels the request, so the rest is not written or paid for.

> **Then.** Write `stopAt(word)`: stream as before, but show nothing after the piece that puts `word` on the screen, and say when that was.

```js start stop.js on
// As streamed, but once the screen includes `word` no more is shown. `stopped` is the time of
// the piece that put it there, or null where it never came.
function stopAt(word) {
  screen = '';
  first = null;
  let stopped = null;
  model((piece, ms) => show(piece, ms));
  return { screen, stopped };
}

console.log(stopAt('sat'));
console.log(stopAt('dog'));
```
```js tests
check('stopped once it said sat', () => stopAt('sat'), { screen: 'The cat sat', stopped: 500 });
check('the whole reply where the word never came', () => stopAt('dog'), { screen: 'The cat sat on the unbelievable mat.', stopped: null });
check('a word made of two pieces stops at the second', () => stopAt('unbeliev').stopped, 700);
```
```done
It stopped at 500 and showed three words of ten. Telling a model where to stop, a **stop sequence**, does this for you: the service ends the reply there and charges for no more.
```
```js answer
const REPLY = ['The', ' cat', ' sat', ' on', ' the', ' un', 'believ', 'able', ' mat', '.'];

function model(each) {
  let ms = 400;
  for (const piece of REPLY) {
    each(piece, ms);
    ms += 50;
  }
  return ms - 50;
}

let screen = '';
let first = null;

function show(piece, ms) {
  screen += piece;
  if (first === null) first = ms;
}

function streamed() {
  screen = '';
  first = null;
  const grew = [];
  const ended = model((piece, ms) => {
    show(piece, ms);
    grew.push([ms, screen.length]);
  });
  return { screen, first, ended, grew };
}

const whole = REPLY.join('');
const { grew, ended } = streamed();
console.log('@line letters-on-the-screen/waited-for 0 0');
console.log('@line letters-on-the-screen/streamed 0 0');
for (const [ms, letters] of grew) {
  console.log('@line letters-on-the-screen/waited-for', ms, ms === ended ? whole.length : 0);
  console.log('@line letters-on-the-screen/streamed', ms, letters);
}
console.log('Waited for: the first word is read at', ended);
console.log('Streamed:   the first word is read at', first, 'and the screen says:', screen);

function stopAt(word) {
  screen = '';
  first = null;
  let stopped = null;
  model((piece, ms) => {
    if (stopped !== null) return;
    show(piece, ms);
    if (screen.includes(word)) stopped = ms;
  });
  return { screen, stopped };
}

console.log(stopAt('sat'));
console.log(stopAt('dog'));
```

# When the window is full
## What stays
A chat grows with every turn, and the window does not. When the conversation no longer fits, the program around the model chooses what is left out.

The simplest choice is to send the last lines that fit. Then the first to fall out is the system prompt, and the model no longer does what it says.

Better: always keep the system prompt and the examples, and of the messages the newest that still fit. Some also send a short summary of the old messages, written by the model.

Nothing of `sent` is written for you. A word is a token here.

Once it is right, the stand-in does three things at turn 1. Which does it still do at turn 8? Decide, then run.

**In practice.** Chat programs must do this once a conversation outgrows the window, since the window is fixed. Many keep the system prompt and the newest turns, and some summarise the old ones, as here.

```diagram
down
title: What a full window is given, from the top: what is always sent, then the newest messages that fit
system[system: the system prompt]:::0 --> examples[The examples]:::1
examples --> newest(The newest messages that fit, oldest of them first):::2
newest --> reply{assistant: the place for the reply}:::3
```

> **Try it.** Write `sent`: the lines for the model, with the newest messages that fit in `size` tokens.

```js start full.js
const WINDOW = 40; // how many tokens the model reads at once
const SYSTEM = 'always greet in french';
const EXAMPLES = ['good day => GOOD DAY'];

// A stand-in for a model. It does three things, each only while it sees why: it greets in French
// (the system prompt), in capitals (the example), and by name (the message that says the name).
function model(lines) {
  const text = lines.join(' ');
  let reply = text.includes('french') ? 'bonjour' : 'hello';
  if (text.includes('my name is Ada')) reply += ' Ada';
  if (text.includes('=>')) reply = reply.toUpperCase();
  return reply;
}

// How many tokens a line is: a word is a token here.
function count(line) {
  return line.split(' ').length;
}

// The lines the model is sent, in this order:
//   'system: ' and the system prompt, always
//   every example, always
//   the newest messages that still fit, each one whole, the oldest of them first
//   'assistant:', the place for the reply, always
// All of them together are at most `size` tokens. The system prompt, the examples and the place
// for the reply always fit here. Where they would not, a real program has to refuse: there is
// nothing left that it may leave out.
function sent(system, examples, messages, size) {
  return [];
}

const messages = [];
const does = [];
for (let turn = 1; turn <= 8; turn += 1) {
  messages.push(turn === 1 ? 'user: my name is Ada' : 'user: good day to you');
  const lines = sent(SYSTEM, EXAMPLES, messages, WINDOW);
  const reply = model(lines);
  messages.push('assistant: ' + reply);
  let tokens = 0;
  for (const line of lines) tokens += count(line);
  console.log('Turn', turn, 'sends', tokens, 'tokens. It says:', reply);
  let things = 0;
  if (reply.toLowerCase().includes('bonjour')) things += 1;
  if (reply === reply.toUpperCase()) things += 1;
  if (reply.toLowerCase().includes('ada')) things += 1;
  does.push(things);
}
console.log('@bars does-of-the-three', JSON.stringify(does));
```
```js tests
check('the system prompt, the example, the message, and the place for the reply', () => sent('be kind', ['a => b'], ['user: hi'], 20), ['system: be kind', 'a => b', 'user: hi', 'assistant:']);
check('of the messages, the newest that fit, the oldest of them first', () => sent('be kind', [], ['user: a', 'user: b', 'user: c'], 8), ['system: be kind', 'user: b', 'user: c', 'assistant:']);
check('a message is kept whole or left out', () => sent('be kind', [], ['user: a b c', 'user: d'], 8), ['system: be kind', 'user: d', 'assistant:']);
check('a message that does not fit ends it: what is sent has no holes', () => sent('s', [], ['user: a', 'user: b c d e f', 'user: g'], 8), ['system: s', 'user: g', 'assistant:']);
check('the place for the reply is counted too', () => sent('be kind', [], ['user: a', 'user: b', 'user: c'], 9), ['system: be kind', 'user: b', 'user: c', 'assistant:']);
check('the examples stay where no message fits', () => sent('be kind', ['a => b', 'c => d'], ['user: one two three four five six'], 12), ['system: be kind', 'a => b', 'c => d', 'assistant:']);
check('all of it where all of it fits', () => sent('be kind', [], ['user: a', 'assistant: b', 'user: c'], 99).length, 5);
check('never more than the window', () => sent(SYSTEM, EXAMPLES, messages, 40).join(' ').split(' ').length <= 40);
check('after eight turns it still greets in French and in capitals', () => model(sent(SYSTEM, EXAMPLES, messages, 40)), 'BONJOUR');
```
```done
French and capitals to the last turn, and from turn 5 no name: the oldest messages are still lost. What to keep is a choice somebody makes for every chat program, and a summary of the old messages is how the name could stay.
```
```js answer
const WINDOW = 40;
const SYSTEM = 'always greet in french';
const EXAMPLES = ['good day => GOOD DAY'];

function model(lines) {
  const text = lines.join(' ');
  let reply = text.includes('french') ? 'bonjour' : 'hello';
  if (text.includes('my name is Ada')) reply += ' Ada';
  if (text.includes('=>')) reply = reply.toUpperCase();
  return reply;
}

function count(line) {
  return line.split(' ').length;
}

function sent(system, examples, messages, size) {
  const first = ['system: ' + system].concat(examples);
  let room = size - count('assistant:');
  for (const line of first) room -= count(line);
  const kept = [];
  for (let at = messages.length - 1; at >= 0; at -= 1) {
    if (count(messages[at]) > room) break;
    kept.unshift(messages[at]);
    room -= count(messages[at]);
  }
  return first.concat(kept, ['assistant:']);
}

const messages = [];
const does = [];
for (let turn = 1; turn <= 8; turn += 1) {
  messages.push(turn === 1 ? 'user: my name is Ada' : 'user: good day to you');
  const lines = sent(SYSTEM, EXAMPLES, messages, WINDOW);
  const reply = model(lines);
  messages.push('assistant: ' + reply);
  let tokens = 0;
  for (const line of lines) tokens += count(line);
  console.log('Turn', turn, 'sends', tokens, 'tokens. It says:', reply);
  let things = 0;
  if (reply.toLowerCase().includes('bonjour')) things += 1;
  if (reply === reply.toUpperCase()) things += 1;
  if (reply.toLowerCase().includes('ada')) things += 1;
  does.push(things);
}
console.log('@bars does-of-the-three', JSON.stringify(does));
```

<!-- cell -->

That is how a program talks to a model: one text, the system prompt first, examples that show the shape, a reply drawn a piece at a time, and a window that decides what is remembered. The next course hands the model tools, and lets it act.
