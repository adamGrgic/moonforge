workspace: talk | Talking to a model
project: talk1 | 1 · What goes in and what comes out
joins: ai | Building with AI

# Reading a program
Every lab of this course is a short program in JavaScript, the language a web page runs. You change a little of it and run it, and a check says whether it is right. It helps to have written a little code before. This lab shows how these programs read.

A program is read from the top. What stands after `//` is a note for you, which the computer skips. The notes in this one say what each kind of line does.

The six words of its sentence are all as long as each other. Which will it call the longest? Decide, then run.

**In practice.** Code is read far more often than written. Notes tell whoever reads it next why a line is there.

> **Try it.** Change `longest` so that, of words of the same length, it gives the last one: one mark more is enough.

```js start reading.js
// `const` gives a value a name. Text stands in quotes.
const SENTENCE = 'the cat and the dog sat';

// A list is values in order, in square brackets: ['the', 'cat', 'and']. This one is made by cutting
// the sentence at its spaces. `words[0]` is its first value, and `words.length` is how many it has.
const words = SENTENCE.split(' ');

// A function is given values, and gives one back with `return`. It runs where it is called.
function longest(list) {
  let best = ''; // `let` names a value that will change
  for (const word of list) {
    // What stands in these braces is done once for each value of the list, in order.
    // `>` is "more than", `>=` is "at least", and `===` is "the same as".
    if (word.length > best.length) best = word; // done only where what is in the brackets is true
  }
  return best;
}

// `console.log` prints what it is given. Here `longest` is called with the list of words.
console.log('There are', words.length, 'words, and the first is', words[0]);
console.log('The longest is', longest(words));
```
```js tests
check('of words that are as long as each other, the last', () => longest(['ab', 'cd', 'ef']), 'ef');
check('a longer word is still the longest, wherever it stands', () => longest(['a', 'bcd', 'ef']), 'bcd');
check('at the end too', () => longest(['a', 'b', 'cde']), 'cde');
check('of this sentence it is sat', () => longest(words), 'sat');
```
```done
You read a program and changed what it does. The labs ahead ask for a line or two at a time, and their notes say what is new in each.
```
```js answer
const SENTENCE = 'the cat and the dog sat';

const words = SENTENCE.split(' ');

function longest(list) {
  let best = '';
  for (const word of list) {
    if (word.length >= best.length) best = word;
  }
  return best;
}

console.log('There are', words.length, 'words, and the first is', words[0]);
console.log('The longest is', longest(words));
```

# Tokens, not letters
A language model is a program that writes text: the kind you chat with. It reads neither letters nor words. First your text is cut into **tokens**: pieces from a table that never changes.

A word that is written often is often one token. A rare word is cut into smaller pieces that are in the table, or into letters where none fits. A real table has about a hundred thousand pieces, and keeps the spaces in them. This one has ten, and the spaces are left out.

Everything about a model is counted in tokens: how much it can read, and what you pay.

Each bar is a word of the sentence: its height is its tokens. Read `TABLE`: how many will `unbelievable` be? Decide, then run.

**In practice.** Model services count and bill by tokens, not by words or letters. Rare words and names are cut into more tokens, so they cost more and fill the window sooner.

> **Try it.** Add one piece to `TABLE` so that `unbelievable` is cut into fewer tokens, and run it again.

```js start tokens.js
// The pieces this model knows. Add yours at the end.
const TABLE = ['the', 'cat', 'sat', 'on', 'mat', 'un', 'be', 'li', 'ev', 'able'];

// Cuts a text into tokens: at each place, the longest piece of the table that fits there.
function cut(text) {
  const tokens = [];
  let at = 0;
  while (at < text.length) {
    let best = text[at]; // a letter that begins no piece is a token by itself
    for (const piece of TABLE) {
      if (text.startsWith(piece, at) && piece.length > best.length) best = piece;
    }
    tokens.push(best);
    at += best.length;
  }
  return tokens;
}

const SENTENCE = 'the cat sat on the unbelievable mat';
const counts = [];
let total = 0;
for (const word of SENTENCE.split(' ')) {
  const tokens = cut(word);
  console.log(word.padEnd(13), tokens.length, ' ', tokens.join(' | '));
  counts.push(tokens.length);
  total += tokens.length;
}
console.log('@bars tokens-in-each-word', JSON.stringify(counts));
console.log(total, 'tokens for', counts.length, 'words');
```
```js tests
check('the tokens still spell the word', () => cut('unbelievable').join(''), 'unbelievable');
check('unbelievable is cut into fewer than 5 tokens', () => cut('unbelievable').length < 5);
check('a word with no piece in the table is cut into its letters', () => cut('zzz'), ['z', 'z', 'z']);
check('cat is still one token', () => cut('cat'), ['cat']);
```
```done
The long word costs less now. A real table is made by a program that reads a great deal of text and keeps the pieces that come most often, so what people write most is cheapest.
```
```js answer
const TABLE = ['the', 'cat', 'sat', 'on', 'mat', 'un', 'be', 'li', 'ev', 'able', 'believ'];

function cut(text) {
  const tokens = [];
  let at = 0;
  while (at < text.length) {
    let best = text[at];
    for (const piece of TABLE) {
      if (text.startsWith(piece, at) && piece.length > best.length) best = piece;
    }
    tokens.push(best);
    at += best.length;
  }
  return tokens;
}

const SENTENCE = 'the cat sat on the unbelievable mat';
const counts = [];
let total = 0;
for (const word of SENTENCE.split(' ')) {
  const tokens = cut(word);
  console.log(word.padEnd(13), tokens.length, ' ', tokens.join(' | '));
  counts.push(tokens.length);
  total += tokens.length;
}
console.log('@bars tokens-in-each-word', JSON.stringify(counts));
console.log(total, 'tokens for', counts.length, 'words');
```

# The window it reads through
A model reads a limited number of tokens at once. That limit is its **context window**.

Everything has to fit in it: what you ask, all that was said before, and the reply it writes. A chat program such as this one sends the whole conversation again with every question. The model keeps nothing between two questions: what is not in its window, it has never seen.

Here a word counts as one token, to keep it short. The stand-in for a model can do one thing: find a name in what it sees.

Run it. The window is said to be 12 tokens, and still it sees all 31. The bars are how many tokens of each message it sees.

**In practice.** Every model has a fixed context window, given in tokens. A chat that runs long must drop or summarise old turns, which is why a long conversation can seem to forget how it began.

> **Try it.** Write `seen` so that it gives back only the last `size` tokens. What will it say of your name then? Decide, then run.

```js start window.js
const WINDOW = 12; // how many tokens the model reads at once

const TALK = [
  'my name is Ada and I like tea',
  'hello Ada what tea do you like',
  'green tea and sometimes mint tea',
  'both are good in the morning',
  'what is my name',
];

// What the model sees: the chat program cuts, and sends on the last `size` tokens.
function seen(tokens, size) {
  return tokens;
}

// A stand-in for a model: it looks for a name in what it sees.
function model(tokens) {
  const at = tokens.indexOf('name');
  if (at >= 0 && tokens[at + 1] === 'is') return 'Your name is ' + tokens[at + 2] + '.';
  return 'I do not know your name.';
}

const sent = TALK.join(' ').split(' ');
const read = seen(sent, WINDOW);
console.log('It is sent', sent.length, 'tokens and sees', read.length + ':');
console.log(read.join(' '));
console.log('It says:', model(read));

// How many tokens of each message it sees: the oldest are the first to fall out.
let unseen = sent.length - read.length;
const bars = [];
for (const message of TALK) {
  const tokens = message.split(' ').length;
  const lost = Math.min(tokens, unseen);
  unseen -= lost;
  bars.push(tokens - lost);
}
console.log('@bars seen-of-each-message', JSON.stringify(bars));
```
```js tests
check('the last three of five', () => seen(['a', 'b', 'c', 'd', 'e'], 3), ['c', 'd', 'e']);
check('all of them where they fit', () => seen(['a', 'b'], 12), ['a', 'b']);
check('in a window of 12 the name is out of sight', () => model(seen(sent, 12)), 'I do not know your name.');
check('in a window of 40 it is seen', () => model(seen(sent, 40)), 'Your name is Ada.');
```
```done
The model did not forget the name: it was never shown it. A real window holds from a few thousand tokens to a million, and a long chat still fills it. The cut is the chat program's work: a real service does not cut a prompt that is longer than its window, it refuses it with an error.
```
```js answer
const WINDOW = 12;

const TALK = [
  'my name is Ada and I like tea',
  'hello Ada what tea do you like',
  'green tea and sometimes mint tea',
  'both are good in the morning',
  'what is my name',
];

function seen(tokens, size) {
  return tokens.slice(-size);
}

function model(tokens) {
  const at = tokens.indexOf('name');
  if (at >= 0 && tokens[at + 1] === 'is') return 'Your name is ' + tokens[at + 2] + '.';
  return 'I do not know your name.';
}

const sent = TALK.join(' ').split(' ');
const read = seen(sent, WINDOW);
console.log('It is sent', sent.length, 'tokens and sees', read.length + ':');
console.log(read.join(' '));
console.log('It says:', model(read));

let unseen = sent.length - read.length;
const bars = [];
for (const message of TALK) {
  const tokens = message.split(' ').length;
  const lost = Math.min(tokens, unseen);
  unseen -= lost;
  bars.push(tokens - lost);
}
console.log('@bars seen-of-each-message', JSON.stringify(bars));
```

# What a reply costs
A model reached over the internet is usually paid for by the token. Here there are two prices, each for a million tokens: one for the tokens you send, the **input**, and a higher one for the tokens it writes, the **output**. These prices are made up.

This chat sends the whole conversation again with every question, as far as it fits in `INPUT_BUDGET`: the window, less the room kept for the reply. So a turn pays for the turns before it once more.

Nothing of `cost` is written for you: this lab ends the part. It needs `cut` and `seen` from the two labs before.

Once `cost` is right, will the line climb through all twelve turns? Decide, then run.

**In practice.** Services that sell a model by the token usually charge more for output than for input. Because the whole conversation is sent again each turn, a question late in a long chat costs more than the same question in a fresh one.

> **Try it.** Write `cost`: the dollars to send a conversation, cut into tokens and held to `INPUT_BUDGET`, and to be written a reply.

```js start cost.js
const IN = 3; // dollars for a million tokens sent to the model
const OUT = 15; // dollars for a million tokens it writes
// The most tokens that are sent: a window of 300, less the 200 kept for the reply.
// Of a longer conversation the oldest are left out.
const INPUT_BUDGET = 100;

// From "Tokens, not letters": a text cut into tokens, word by word.
const TABLE = ['the', 'cat', 'sat', 'on', 'mat', 'un', 'be', 'li', 'ev', 'able', 'believ'];
function cut(text) {
  const tokens = [];
  for (const word of text.split(' ')) {
    let at = 0;
    while (at < word.length) {
      let best = word[at];
      for (const piece of TABLE) {
        if (word.startsWith(piece, at) && piece.length > best.length) best = piece;
      }
      tokens.push(best);
      at += best.length;
    }
  }
  return tokens;
}

// From "The window it reads through": the last `size` tokens.
function seen(tokens, size) {
  return tokens.slice(-size);
}

// What one turn costs, in dollars. `talk` is a list of messages, all of which are sent as far as
// they fit in INPUT_BUDGET. `reply` is the text the model writes back, which is paid for whole.
// `talk.join(' ')` is the messages as one text.
function cost(talk, reply) {
  return 0;
}

// A chat of 12 turns: the same question of 9 tokens each time, and the same reply of 6.
const ASKED = 'the cat sat on the unbelievable mat';
const REPLIED = 'the cat sat on the mat';
const talk = [];
for (let turn = 1; turn <= 12; turn += 1) {
  talk.push(ASKED);
  const dollars = Math.round(cost(talk, REPLIED) * 1000000);
  talk.push(REPLIED);
  console.log('@line dollars-for-a-million-such-turns', turn, dollars);
  if (turn === 1 || turn === 7 || turn === 12) {
    console.log('A million turns like turn', turn, 'cost', dollars, 'dollars.');
  }
}
```
```js tests
check('two tokens in and two out', () => cost(['the cat'], 'the mat') * 1000000, 36);
check('a long word is paid for by its tokens', () => cost(['unbelievable'], '') * 1000000, 9);
check('every message of the conversation is sent', () => cost(['the cat', 'sat on', 'the mat'], '') * 1000000, 18);
check('a long word in the reply is paid for by its tokens too', () => cost([], 'unbelievable') * 1000000, 45);
check('no more than the budget is sent', () => cost(Array(150).fill('the'), 'cat') * 1000000, 315);
check('the reply is paid for whole, where it is longer than the budget too', () => cost([], Array(150).fill('cat').join(' ')) * 1000000, 2250);
check('nothing costs nothing', () => cost([], ''), 0);
```
```done
It climbs while the conversation fits and is flat once the budget is full: what is not sent is not paid for, and not read either. That is why what is sent again and again is worth keeping short.
```
```js answer
const IN = 3;
const OUT = 15;
const INPUT_BUDGET = 100;

const TABLE = ['the', 'cat', 'sat', 'on', 'mat', 'un', 'be', 'li', 'ev', 'able', 'believ'];
function cut(text) {
  const tokens = [];
  for (const word of text.split(' ')) {
    let at = 0;
    while (at < word.length) {
      let best = word[at];
      for (const piece of TABLE) {
        if (word.startsWith(piece, at) && piece.length > best.length) best = piece;
      }
      tokens.push(best);
      at += best.length;
    }
  }
  return tokens;
}

function seen(tokens, size) {
  return tokens.slice(-size);
}

function cost(talk, reply) {
  const sent = seen(cut(talk.join(' ')), INPUT_BUDGET);
  return (sent.length * IN + cut(reply).length * OUT) / 1000000;
}

const ASKED = 'the cat sat on the unbelievable mat';
const REPLIED = 'the cat sat on the mat';
const talk = [];
for (let turn = 1; turn <= 12; turn += 1) {
  talk.push(ASKED);
  const dollars = Math.round(cost(talk, REPLIED) * 1000000);
  talk.push(REPLIED);
  console.log('@line dollars-for-a-million-such-turns', turn, dollars);
  if (turn === 1 || turn === 7 || turn === 12) {
    console.log('A million turns like turn', turn, 'cost', dollars, 'dollars.');
  }
}
```
