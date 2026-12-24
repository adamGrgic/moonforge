workspace: talk | Talking to a model
project: talk1 | 1 · What goes in and what comes out
joins: ai | Building with AI

# Reading a program
## Read it from the top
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

## Count as you go
A loop may keep more than one value as it goes. `longest` kept the best word so far; a loop can just as well keep a count, adding one each time a value passes a test.

Every lab ahead adds something up this way: tokens, dollars, answers that were right.

How many of the six words have three letters or more? Decide, then run.

> **Then.** Write `count(list, size)`: how many words of the list have at least `size` letters.

```js start counting.js on
// How many words of the list have at least `size` letters. `n += 1` adds one to n.
function count(list, size) {
  let n = 0;
  return n;
}

console.log('Words of three letters or more:', count(words, 3));
console.log('Words of four letters or more:', count(words, 4));
```
```js tests
check('two of three have two letters or more', () => count(['a', 'bcd', 'ef'], 2), 2);
check('an empty list has none', () => count([], 1), 0);
check('every word of the sentence has three letters', () => count(words, 3), 6);
check('and none has four', () => count(words, 4), 0);
```
```done
A loop that keeps a count is the shape of most programs ahead: go through what there is, and keep what you need of it.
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

function count(list, size) {
  let n = 0;
  for (const word of list) {
    if (word.length >= size) n += 1;
  }
  return n;
}

console.log('Words of three letters or more:', count(words, 3));
console.log('Words of four letters or more:', count(words, 4));
```

<!-- cell -->

That is nearly all the JavaScript this course asks for: names, lists, functions, loops and `if`. Where a lab uses something new, its notes say so beside it.

# Tokens, not letters
## Cut by a table
A language model is a program that writes text: the kind you chat with. It reads neither letters nor words. First your text is cut into **tokens**: pieces from a table that never changes.

A word that is written often is often one token. A rare word is cut into smaller pieces that are in the table, or into letters where none fits. A real table has about a hundred thousand pieces, spaces among them. This one has ten, and no spaces.

Everything about a model is counted in tokens: how much it can read, and what you pay.

Each bar is a word of the sentence: its height is its tokens. Read `TABLE`: how many will `unbelievable` be? Decide, then run.

**In practice.** Model services count and bill by tokens, not by words or letters. Rare words and names are cut into more tokens, so they cost more and fill the window sooner.

```diagram
across
title: The longest piece of the table that fits, at each place: how unbelievable is cut before you add to it
word[unbelievable]:::0 --> un(un):::1
un --> be(be):::2
be --> li(li):::2
li --> ev(ev):::2
ev --> able(able):::3
```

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

## Letters in a token
Since a model is paid and limited by tokens, what matters about a text is how many letters each token carries. Ordinary words of the table go far; a name the table never saw is cut to letters, one token each.

Of the three texts below, which carries the fewest letters a token? Decide, then run.

> **Then.** Write `perToken(text)`: the letters of the text, spaces left out, divided by its tokens, each word cut by itself.

```js start letters.js on
// Letters for each token, on average.
// `text.split(' ')` gives the words, and `cut(word)` a word's tokens.
function perToken(text) {
  return 0;
}

const TEXTS = ['the cat sat on the mat', 'unbelievable', 'zzz qqq xx'];
for (const text of TEXTS) console.log(text.padEnd(24), perToken(text).toFixed(2));
const shares = TEXTS.map((text) => Number(perToken(text).toFixed(2)));
console.log('@bars letters-per-token', JSON.stringify(shares));
```
```js tests
check('one token of three letters', () => perToken('cat'), 3);
check('letters the table lacks are one a token', () => perToken('zz'), 1);
check('spaces are not letters', () => perToken('the cat'), 3);
check('a long word, by the table you made', () => perToken('unbelievable'), 12 / cut('unbelievable').length);
check('an empty text has no tokens to share among', () => perToken(''), 0);
```
```done
The table's own words carry the most, letters it lacks the fewest. A real table holds about four letters a token of ordinary English, and far fewer of names, rare languages and strings of numbers, so those cost more for what they say.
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

function perToken(text) {
  const words = text.split(' ').filter((word) => word !== '');
  let letters = 0;
  let tokens = 0;
  for (const word of words) {
    letters += word.length;
    tokens += cut(word).length;
  }
  return tokens ? letters / tokens : 0;
}

const TEXTS = ['the cat sat on the mat', 'unbelievable', 'zzz qqq xx'];
for (const text of TEXTS) console.log(text.padEnd(24), perToken(text).toFixed(2));
const shares = TEXTS.map((text) => Number(perToken(text).toFixed(2)));
console.log('@bars letters-per-token', JSON.stringify(shares));
```

# The window it reads through
## Cut to fit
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

## Keep what matters in sight
Cutting the oldest tokens lost the name, since it was said first. A chat program can do better: keep the first message whole, since that is where instructions and names are said, and cut from the middle instead.

With the first five tokens kept and a window of 12, will it know the name? Decide, then run.

> **Then.** Write `pinned(tokens, size, keep)`: the first `keep` tokens, then the newest that still fit in `size`.

```js start pinned.js on
// The first `keep` tokens always, then as many of the newest as still fit:
// never more than `size` in all.
function pinned(tokens, size, keep) {
  return seen(tokens, size);
}

const kept = pinned(sent, WINDOW, 5);
console.log('Pinned, it sees:', kept.join(' '));
console.log('It says:', model(kept));
```
```js tests
check('the first two and the last two', () => pinned(['a', 'b', 'c', 'd', 'e', 'f'], 4, 2), ['a', 'b', 'e', 'f']);
check('all of them where they fit', () => pinned(['a', 'b', 'c'], 12, 2), ['a', 'b', 'c']);
check('it knows the name in a window of 12', () => model(pinned(sent, 12, 5)), 'Your name is Ada.');
check('never more than the window', () => pinned(sent, 12, 5).length, 12);
```
```done
This is how a long chat keeps its first instructions in sight: they are pinned, and the middle goes. What was said in the middle is still lost, which is why some programs write a summary of it into the window instead.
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

function pinned(tokens, size, keep) {
  if (tokens.length <= size) return tokens;
  return tokens.slice(0, keep).concat(tokens.slice(tokens.length - (size - keep)));
}

const kept = pinned(sent, WINDOW, 5);
console.log('Pinned, it sees:', kept.join(' '));
console.log('It says:', model(kept));
```

# What a reply costs
## Pay by the token
A model reached over the internet is usually paid for by the token. Here there are two prices, each for a million tokens: one for the tokens you send, the **input**, and a higher one for the tokens it writes, the **output**. These prices are made up.

This chat sends the whole conversation again with every question, as far as it fits in `INPUT_BUDGET`: the window, less the room kept for the reply. So a turn pays for the turns before it once more.

Nothing of `cost` is written for you. It needs `cut` and `seen` from the two labs before.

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

## Pay less for what was sent before
Most of what a turn sends was sent the turn before. Many services keep the start of a prompt they have just read, a **cache**, and charge far less for it when it comes again unchanged. Here such a token costs a tenth of `IN`.

But a cache only helps while the start stays the same. Once the budget is full and the oldest tokens are cut, every turn begins somewhere new.

Where will the line go once the cut begins? Decide, then run.

> **Further.** Write `cachedCost(talk, reply)`: as `cost`, but while nothing is cut, the tokens before the newest message cost a tenth of `IN`.

```js start cached.js on
// As cost, but where the whole conversation fits, all but its newest message
// was read before, and costs a tenth of IN a token.
function cachedCost(talk, reply) {
  return cost(talk, reply);
}

const again = [];
for (let turn = 1; turn <= 12; turn += 1) {
  again.push(ASKED);
  console.log('@line dollars-with-a-cache', turn, Math.round(cachedCost(again, REPLIED) * 1000000));
  again.push(REPLIED);
}
```
```js tests
check('the newest message at full price, the rest at a tenth', () => Math.round(cachedCost(['the cat', 'the mat'], '') * 10000000), 66);
check('a first message has nothing before it', () => Math.round(cachedCost(['the cat'], 'the mat') * 1000000), 36);
check('once the budget cuts, nothing is cached', () => Math.round(cachedCost(Array(150).fill('the'), '') * 1000000), 300);
check('the reply is paid in full', () => Math.round(cachedCost([], 'cat') * 1000000), 15);
```
```done
With a cache the early turns cost little, then the line jumps once the cut begins: each turn's prompt starts somewhere new, and nothing is the same as before. Keeping a conversation's opening fixed, as pinning does, keeps it cached as well as in sight.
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

function cachedCost(talk, reply) {
  const all = cut(talk.join(' '));
  if (all.length > INPUT_BUDGET || talk.length === 0) return cost(talk, reply);
  const newest = cut(talk[talk.length - 1]).length;
  return ((all.length - newest) * IN / 10 + newest * IN + cut(reply).length * OUT) / 1000000;
}

const again = [];
for (let turn = 1; turn <= 12; turn += 1) {
  again.push(ASKED);
  console.log('@line dollars-with-a-cache', turn, Math.round(cachedCost(again, REPLIED) * 1000000));
  again.push(REPLIED);
}
```

<!-- cell -->

What goes in is tokens, cut by a table; how much fits is the window; what it costs is tokens in and out. The next part looks at what comes out: how a model picks each token it writes.
