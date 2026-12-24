workspace: agents | Tools and agents
project: agents2 | 2 · Designing a tool
joins: ai | Building with AI

# A name, and what it takes
## What it reads
A model never sees the code of a tool. It reads three things you write: the tool's **name**, a sentence on what it **does**, and what it **takes**, its input. From these alone it picks a tool and fills in the input.

A real model reads their meaning. The stand-in only counts the words they share with the question, and whole words at that: `multiplies` is not `times`. Then it reads `takes`. It knows how to find a `city`, a `sum` or a `thing` in a question. For any other name it sends the whole question.

Three tools, two questions each: how many of the six will be answered? Decide, then run.

**In practice.** A real service is sent each tool's name, a description and a description of its input, much as here. The model never sees the tool's code, so how a tool is described decides much of how well it is used.

> **Try it.** Give `tool2` and `tool3` a name, a sentence for `does` and a `takes` that say what they are, until all six questions are answered.

```javascript start name.js
const WEATHER = { Oslo: 'snow', Lima: 'sun' };
const STOCK = { pencils: 40, pens: 0, rulers: 7 };

const TOOLS = [
  {
    name: 'weather',
    does: 'says whether a city has sun, rain or snow',
    takes: 'a city, as Oslo',
    run: (city) => (Object.hasOwn(WEATHER, city) ? WEATHER[city] : 'error: no city ' + city),
  },
  {
    name: 'tool2',
    does: 'does things',
    takes: 'x',
    // '17 times 23' gives 391, and '9 plus 16' gives 25.
    run(sum) {
      const [a, word, b] = sum.split(' ');
      if (word === 'times') return Number(a) * Number(b);
      if (word === 'plus') return Number(a) + Number(b);
      return 'error: that is no sum';
    },
  },
  {
    name: 'tool3',
    does: 'gets data',
    takes: 'x',
    // 'pencils' gives 40: how many the shop has.
    run: (thing) => (Object.hasOwn(STOCK, thing) ? STOCK[thing] : 'error: no ' + thing),
  },
];

// Words that say nothing of what is wanted.
const SMALL = ['what', 'is', 'the', 'in', 'a', 'of', 'how', 'much', 'many', 'are', 'any', 'there'];
const wordsOf = (text) =>
  text.toLowerCase().split(/[^a-z0-9]+/).filter((one) => one && !SMALL.includes(one));

// How many words of the question are in what the tool says of itself.
function shared(question, tool) {
  const said = wordsOf(tool.name + ' ' + tool.does + ' ' + tool.takes);
  return wordsOf(question).filter((one) => said.includes(one)).length;
}

// The names of an input that the stand-in knows how to find in a question.
const FINDS = {
  city: /in ([A-Z][a-z]+)/, // the word after "in" that begins with a capital
  sum: /(\d+ \w+ \d+)/, // a number, a word and a number
  thing: /(\w+) in stock/, // the word before "in stock"
};

// The stand-in for the model. Here it has one round: it picks a tool and fills in its input.
function model(question, tools) {
  let best = null;
  for (const tool of tools) {
    if (shared(question, tool) > (best ? shared(question, best) : 0)) best = tool;
  }
  if (!best) return { say: 'I do not know which tool to use.' };
  const known = Object.keys(FINDS).find((name) => wordsOf(best.takes).includes(name));
  const found = known ? FINDS[known].exec(question) : null;
  return { call: best.name, input: found ? found[1] : question };
}

function ask(question) {
  const said = model(question, TOOLS);
  if (!said.call) return said.say;
  return TOOLS.find((one) => one.name === said.call).run(said.input);
}

const QUESTIONS = [
  'What is the weather in Oslo?',
  'Is there rain in Lima?',
  'How much is 17 times 23?',
  'What is 9 plus 16?',
  'How many pencils in stock?',
  'Are any pens in stock?',
];
for (const question of QUESTIONS) {
  // A bar for each tool: how many words it shares with this question.
  console.log('@bars shared ' + JSON.stringify(TOOLS.map((tool) => shared(question, tool))));
  const said = model(question, TOOLS);
  const came = said.call ? said.call + '(' + said.input + ') gives ' + ask(question) : said.say;
  console.log(question + ' -> ' + came);
}
```
```javascript tests
{
  const asBefore = (one) => /^tool\d*$/.test(one.name) || one.takes === 'x' || one.does === 'does things' || one.does === 'gets data';
  check('a question with "times" goes to the calculator, with its sum alone', () => ask('How much is 6 times 7?'), 42);
  check('and so does one with "plus"', () => ask('What is 30 plus 12?'), 42);
  check('a question about stock is answered from the stock', () => ask('How many rulers in stock?'), 7);
  check('also where there are none', () => ask('Are any pens in stock?'), 0);
  check('the weather is still found', () => [ask('Is there rain in Lima?'), ask('What is the weather in Oslo?')], ['sun', 'snow']);
  // A sentence, as far as a check can tell: four words or more, at least four of them different.
  const sentence = (text) => new Set(String(text).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)).size >= 4;
  check('no tool is still called tool2 or tool3, says "does things" or "gets data", or takes x', () => TOOLS.filter(asBefore).map((one) => one.name), []);
  check('each tool has a name of its own', () => new Set(TOOLS.map((one) => one.name)).size, TOOLS.length);
  check('each name is a word, or words, of three letters or more', () => TOOLS.filter((one) => !/^[a-z][a-z ]{2,}$/i.test(String(one.name))).map((one) => one.name), []);
  check('each does is a sentence of four different words or more, not a list of words to match', () => TOOLS.filter((one) => !sentence(one.does)).map((one) => one.name), []);
}
```
```done
A real model reads the meaning as well as the words. Say what the tool does, when to use it, and what its input looks like.
```
```javascript answer
const WEATHER = { Oslo: 'snow', Lima: 'sun' };
const STOCK = { pencils: 40, pens: 0, rulers: 7 };

const TOOLS = [
  {
    name: 'weather',
    does: 'says whether a city has sun, rain or snow',
    takes: 'a city, as Oslo',
    run: (city) => (Object.hasOwn(WEATHER, city) ? WEATHER[city] : 'error: no city ' + city),
  },
  {
    name: 'calculator',
    does: 'works out a sum with plus or times',
    takes: 'a sum, as 6 times 7',
    run(sum) {
      const [a, word, b] = sum.split(' ');
      if (word === 'times') return Number(a) * Number(b);
      if (word === 'plus') return Number(a) + Number(b);
      return 'error: that is no sum';
    },
  },
  {
    name: 'stock',
    does: 'says how many of a thing the shop has in stock',
    takes: 'a thing, as pencils',
    run: (thing) => (Object.hasOwn(STOCK, thing) ? STOCK[thing] : 'error: no ' + thing),
  },
];

const SMALL = ['what', 'is', 'the', 'in', 'a', 'of', 'how', 'much', 'many', 'are', 'any', 'there'];
const wordsOf = (text) =>
  text.toLowerCase().split(/[^a-z0-9]+/).filter((one) => one && !SMALL.includes(one));

function shared(question, tool) {
  const said = wordsOf(tool.name + ' ' + tool.does + ' ' + tool.takes);
  return wordsOf(question).filter((one) => said.includes(one)).length;
}

const FINDS = {
  city: /in ([A-Z][a-z]+)/,
  sum: /(\d+ \w+ \d+)/,
  thing: /(\w+) in stock/,
};

function model(question, tools) {
  let best = null;
  for (const tool of tools) {
    if (shared(question, tool) > (best ? shared(question, best) : 0)) best = tool;
  }
  if (!best) return { say: 'I do not know which tool to use.' };
  const known = Object.keys(FINDS).find((name) => wordsOf(best.takes).includes(name));
  const found = known ? FINDS[known].exec(question) : null;
  return { call: best.name, input: found ? found[1] : question };
}

function ask(question) {
  const said = model(question, TOOLS);
  if (!said.call) return said.say;
  return TOOLS.find((one) => one.name === said.call).run(said.input);
}

const QUESTIONS = [
  'What is the weather in Oslo?',
  'Is there rain in Lima?',
  'How much is 17 times 23?',
  'What is 9 plus 16?',
  'How many pencils in stock?',
  'Are any pens in stock?',
];
for (const question of QUESTIONS) {
  console.log('@bars shared ' + JSON.stringify(TOOLS.map((tool) => shared(question, tool))));
  const said = model(question, TOOLS);
  const came = said.call ? said.call + '(' + said.input + ') gives ' + ask(question) : said.say;
  console.log(question + ' -> ' + came);
}
```

## Two that sound alike
Two tools whose words overlap leave the model guessing. Here `stock` and `order` both speak of a thing and the stock. Asked how many pencils are in stock, which does it take? By the words alone, neither more than the other.

> **Then.** Write `ties(question, tools)`: the names of every tool that shares the most words with the question, or none where no tool shares a word.

```javascript start alike.js on
const TWINS = [
  { name: 'stock', does: 'says how many of a thing are in stock', takes: 'a thing' },
  { name: 'order', does: 'orders more of a thing for the stock', takes: 'a thing' },
];

// The names of the tools that share the most words with the question; [] where none shares one.
function ties(question, tools) {
  return [];
}

const ASKED = ['How many pencils in stock?', 'Order more pens for the stock', 'Is it windy?'];
for (const question of ASKED) {
  console.log(question.padEnd(30), '->', ties(question, TWINS));
}
```
```javascript tests
check('the stock question leaves both', () => ties('How many pencils in stock?', TWINS), ['stock', 'order']);
check('ordering is plain', () => ties('Order more pens for the stock', TWINS), ['order']);
check('none where no word is shared', () => ties('Is it windy?', TWINS), []);
check('your own six are each plain', () => QUESTIONS.every((one) => ties(one, TOOLS).length === 1));
```
```done
Where two tools tie, the model's pick is chance. Say what sets them apart in each: "says how many there are now", "orders more for later". Words that only one of them uses do the work.
```
```javascript answer
const WEATHER = { Oslo: 'snow', Lima: 'sun' };
const STOCK = { pencils: 40, pens: 0, rulers: 7 };

const TOOLS = [
  {
    name: 'weather',
    does: 'says whether a city has sun, rain or snow',
    takes: 'a city, as Oslo',
    run: (city) => (Object.hasOwn(WEATHER, city) ? WEATHER[city] : 'error: no city ' + city),
  },
  {
    name: 'calculator',
    does: 'works out a sum with plus or times',
    takes: 'a sum, as 6 times 7',
    run(sum) {
      const [a, word, b] = sum.split(' ');
      if (word === 'times') return Number(a) * Number(b);
      if (word === 'plus') return Number(a) + Number(b);
      return 'error: that is no sum';
    },
  },
  {
    name: 'stock',
    does: 'says how many of a thing the shop has in stock',
    takes: 'a thing, as pencils',
    run: (thing) => (Object.hasOwn(STOCK, thing) ? STOCK[thing] : 'error: no ' + thing),
  },
];

const SMALL = ['what', 'is', 'the', 'in', 'a', 'of', 'how', 'much', 'many', 'are', 'any', 'there'];
const wordsOf = (text) =>
  text.toLowerCase().split(/[^a-z0-9]+/).filter((one) => one && !SMALL.includes(one));

function shared(question, tool) {
  const said = wordsOf(tool.name + ' ' + tool.does + ' ' + tool.takes);
  return wordsOf(question).filter((one) => said.includes(one)).length;
}

const FINDS = {
  city: /in ([A-Z][a-z]+)/,
  sum: /(\d+ \w+ \d+)/,
  thing: /(\w+) in stock/,
};

function model(question, tools) {
  let best = null;
  for (const tool of tools) {
    if (shared(question, tool) > (best ? shared(question, best) : 0)) best = tool;
  }
  if (!best) return { say: 'I do not know which tool to use.' };
  const known = Object.keys(FINDS).find((name) => wordsOf(best.takes).includes(name));
  const found = known ? FINDS[known].exec(question) : null;
  return { call: best.name, input: found ? found[1] : question };
}

function ask(question) {
  const said = model(question, TOOLS);
  if (!said.call) return said.say;
  return TOOLS.find((one) => one.name === said.call).run(said.input);
}

const QUESTIONS = [
  'What is the weather in Oslo?',
  'Is there rain in Lima?',
  'How much is 17 times 23?',
  'What is 9 plus 16?',
  'How many pencils in stock?',
  'Are any pens in stock?',
];
for (const question of QUESTIONS) {
  console.log('@bars shared ' + JSON.stringify(TOOLS.map((tool) => shared(question, tool))));
  const said = model(question, TOOLS);
  const came = said.call ? said.call + '(' + said.input + ') gives ' + ask(question) : said.say;
  console.log(question + ' -> ' + came);
}

const TWINS = [
  { name: 'stock', does: 'says how many of a thing are in stock', takes: 'a thing' },
  { name: 'order', does: 'orders more of a thing for the stock', takes: 'a thing' },
];

function ties(question, tools) {
  const most = Math.max(0, ...tools.map((tool) => shared(question, tool)));
  if (most === 0) return [];
  return tools.filter((tool) => shared(question, tool) === most).map((tool) => tool.name);
}

const ASKED = ['How many pencils in stock?', 'Order more pens for the stock', 'Is it windy?'];
for (const question of ASKED) {
  console.log(question.padEnd(30), '->', ties(question, TWINS));
}
```

# Say what went wrong
## Errors to read
Tools fail. A name is misspelt, or a thing is not in the list. The program does not stop for that. The failure goes back into the talk as text, and the model reads it like any result.

So an error is written for the model to read. `error: not found` tells it nothing, and it gives up. An error that says what was asked for, and what there is to ask for, lets it try again.

The stand-in asks for the price of `Pencils`, as the person typed it. The list has `pencil`. When an error comes back, it looks in it for a word that `Pencils` begins with, and asks for that.

**In practice.** Agents meet failing tools all the time: a file that is not there, a page that will not load. An error that says what went wrong and what would work often lets the model mend its next call without a person stepping in.

> **Try it.** Make the error of `price` name what was asked for, and list every name in `PRICES`. Keep `error` as its first word.

```javascript start wrong.js
const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const TOOLS = {
  // 'pencil' gives 12, its price in cents.
  price(input) {
    // Object.hasOwn(PRICES, 'pen') is true: PRICES itself has a price under that name.
    // Object.keys(PRICES).join(', ') gives the text 'pencil, pen, ruler'.
    if (!Object.hasOwn(PRICES, input)) return 'error: not found';
    return PRICES[input];
  },
};

// A word of the error that the model has not asked for yet, and that what the person typed
// begins with, capitals aside. The longest, where there are several.
function near(typed, error, tried) {
  const words = error.split(/[^A-Za-z]+/).filter((word) => word && !tried.includes(word));
  const fits = words.filter((word) => typed.toLowerCase().startsWith(word.toLowerCase()));
  return fits.sort((a, b) => b.length - a.length)[0];
}

// The stand-in asks for the price of the last word of the question, as it was typed.
function model(talk) {
  const typed = talk[0].text.replace('?', '').split(' ').pop();
  const last = talk[talk.length - 1];
  if (last.from === 'person') return { call: 'price', input: typed };
  if (!last.text.startsWith('error')) return { say: 'That costs ' + last.text + ' cents.' };
  // What it has asked for so far: the last word of each of its calls.
  const tried = talk.filter((one) => one.from === 'model').map((one) => one.text.split(' ').pop());
  const word = near(typed, last.text, tried);
  if (word) return { call: 'price', input: word };
  return { say: 'I could not find a price.' };
}

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 5; round += 1) {
    const said = model(talk);
    // A reply with no call is the answer.
    if (!said.call) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    // Words it said beside the call, if any, are kept in the same line.
    const words = said.say ? said.say + ' ' : '';
    talk.push({ from: 'model', text: words + 'call ' + said.call + ' with ' + said.input });
    talk.push({ from: 'tool', text: String(TOOLS[said.call](said.input)) });
  }
  talk.push({ from: 'program', text: 'The rounds ran out.' });
  return talk;
}

const talk = run('What is the price of Pencils?', model);
for (const one of talk) console.log(one.from + ': ' + one.text);
```
```javascript tests
{
  const answer = (question) => run(question, model).at(-1).text;
  const error = (thing) => String(TOOLS.price(thing));
  check('after the error the model asks for pencil, and answers', () => answer('What is the price of Pencils?'), 'That costs 12 cents.');
  check('Pens finds pen, and Rulers finds ruler', () => [answer('What is the price of Pens?'), answer('What is the price of Rulers?')], ['That costs 30 cents.', 'That costs 45 cents.']);
  check('a question typed in small letters is mended as well', () => answer('What is the price of pencils?'), 'That costs 12 cents.');
  check('Pencil with a capital finds pencil, and not pen', () => answer('What is the price of Pencil?'), 'That costs 12 cents.');
  check('the error begins with "error" and names what was asked for', () => [error('Glue').startsWith('error'), error('Glue').toLowerCase().includes('glue'), error('Tape').toLowerCase().includes('tape')], [true, true, true]);
  check('the error lists every name there is', () => ['pencil', 'pen', 'ruler'].filter((name) => !error('Glue').includes(name)), []);
  check('a thing that is there has its price as before', () => [TOOLS.price('pencil'), TOOLS.price('ruler')], [12, 45]);
  check('where nothing in the list fits, the model says so', () => answer('What is the price of Glue?'), 'I could not find a price.');
  check('a name that every object has, as constructor or toString, has no price either', () => [error('constructor').startsWith('error'), error('toString').startsWith('error'), answer('What is the price of constructor?')], [true, true, 'I could not find a price.']);
}
```
```done
An error is read by the model. Say what was wrong and what would be right, and it can mend its own call.
```
```javascript answer
const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const TOOLS = {
  price(input) {
    const names = Object.keys(PRICES).join(', ');
    if (!Object.hasOwn(PRICES, input)) {
      return 'error: no price for "' + input + '". There is: ' + names;
    }
    return PRICES[input];
  },
};

function near(typed, error, tried) {
  const words = error.split(/[^A-Za-z]+/).filter((word) => word && !tried.includes(word));
  const fits = words.filter((word) => typed.toLowerCase().startsWith(word.toLowerCase()));
  return fits.sort((a, b) => b.length - a.length)[0];
}

function model(talk) {
  const typed = talk[0].text.replace('?', '').split(' ').pop();
  const last = talk[talk.length - 1];
  if (last.from === 'person') return { call: 'price', input: typed };
  if (!last.text.startsWith('error')) return { say: 'That costs ' + last.text + ' cents.' };
  const tried = talk.filter((one) => one.from === 'model').map((one) => one.text.split(' ').pop());
  const word = near(typed, last.text, tried);
  if (word) return { call: 'price', input: word };
  return { say: 'I could not find a price.' };
}

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 5; round += 1) {
    const said = model(talk);
    // A reply with no call is the answer.
    if (!said.call) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    // Words it said beside the call, if any, are kept in the same line.
    const words = said.say ? said.say + ' ' : '';
    talk.push({ from: 'model', text: words + 'call ' + said.call + ' with ' + said.input });
    talk.push({ from: 'tool', text: String(TOOLS[said.call](said.input)) });
  }
  talk.push({ from: 'program', text: 'The rounds ran out.' });
  return talk;
}

const talk = run('What is the price of Pencils?', model);
for (const one of talk) console.log(one.from + ': ' + one.text);
```

## Take what was meant
A good error lets the model mend its call. A tool can do better still: take what was plainly meant at once. `Pencils` is a pencil in capitals and the plural.

Be generous in what a tool takes, and strict in what it gives back.

> **Then.** Write `plain(thing)`: in small letters, and without a last `s` where the rest is a name in `PRICES`.

```javascript start plain.js on
// What was typed, made into a name of PRICES where it plainly is one.
function plain(thing) {
  return thing;
}

for (const typed of ['Pencils', 'pen', 'RULERS', 'glass']) {
  console.log(typed.padEnd(8), '->', plain(typed), TOOLS.price(plain(typed)));
}
```
```javascript tests
check('capitals and a plural', () => plain('Pencils'), 'pencil');
check('a name as it is', () => plain('pen'), 'pen');
check('all capitals', () => plain('RULERS'), 'ruler');
check('an s that is part of the word stays', () => plain('glass'), 'glass');
check('a price at the first call', () => TOOLS.price(plain('Pens')), 30);
```
```done
One call where three were needed. A tool that takes what was meant spares rounds; one that guesses too freely, taking `pens` for `pencil`, does harm. Make it generous only where the meaning is plain.
```
```javascript answer
const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const TOOLS = {
  price(input) {
    const names = Object.keys(PRICES).join(', ');
    if (!Object.hasOwn(PRICES, input)) {
      return 'error: no price for "' + input + '". There is: ' + names;
    }
    return PRICES[input];
  },
};

function near(typed, error, tried) {
  const words = error.split(/[^A-Za-z]+/).filter((word) => word && !tried.includes(word));
  const fits = words.filter((word) => typed.toLowerCase().startsWith(word.toLowerCase()));
  return fits.sort((a, b) => b.length - a.length)[0];
}

function model(talk) {
  const typed = talk[0].text.replace('?', '').split(' ').pop();
  const last = talk[talk.length - 1];
  if (last.from === 'person') return { call: 'price', input: typed };
  if (!last.text.startsWith('error')) return { say: 'That costs ' + last.text + ' cents.' };
  const tried = talk.filter((one) => one.from === 'model').map((one) => one.text.split(' ').pop());
  const word = near(typed, last.text, tried);
  if (word) return { call: 'price', input: word };
  return { say: 'I could not find a price.' };
}

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 5; round += 1) {
    const said = model(talk);
    // A reply with no call is the answer.
    if (!said.call) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    // Words it said beside the call, if any, are kept in the same line.
    const words = said.say ? said.say + ' ' : '';
    talk.push({ from: 'model', text: words + 'call ' + said.call + ' with ' + said.input });
    talk.push({ from: 'tool', text: String(TOOLS[said.call](said.input)) });
  }
  talk.push({ from: 'program', text: 'The rounds ran out.' });
  return talk;
}

const talk = run('What is the price of Pencils?', model);
for (const one of talk) console.log(one.from + ': ' + one.text);

function plain(thing) {
  const small = thing.toLowerCase();
  if (small.endsWith('s') && Object.hasOwn(PRICES, small.slice(0, -1))) return small.slice(0, -1);
  return small;
}

for (const typed of ['Pencils', 'pen', 'RULERS', 'glass']) {
  console.log(typed.padEnd(8), '->', plain(typed), TOOLS.price(plain(typed)));
}
```

# Small tools, or one large one
## The right size
Every round, the model reads the whole talk again. That takes time and is paid for. Each round is also one more chance to go wrong. So the size of a tool matters.

With `price` and `calculator` alone, "What do 3 pencils and 2 pens cost?" takes five calls: two prices, two multiplications and an addition. A tool `total` that takes the whole list needs one.

Do not go too far. One tool that does everything, with a word in its input to say which, is as hard to describe as five. A good tool is the size of something people often ask for.

The stand-in uses `total` where there is one. It is not finished, and gives 0.

**In practice.** Each tool's description is sent with every request, so a long list of tools costs tokens each round. Builders of agents weigh the same choice as here: fewer tools, each the size of something people ask.

> **Try it.** Finish `total`: add to `sum` what each thing on the list costs, so that `'pencil 3, pen 2'` gives 96.

```javascript start small.js
const PRICES = { pencil: 12, pen: 30, ruler: 45 };

const SMALL = {
  price(input) {
    return Object.hasOwn(PRICES, input) ? PRICES[input] : 'error: no price for ' + input;
  },
  // It knows + - and *. For anything else it gives an error, as text.
  calculator(input) {
    // A sum is a number, a sign and a number, with one space before the sign and one after.
    if (!/^-?\d+(\.\d+)? [-+*] -?\d+(\.\d+)?$/.test(input)) {
      return 'error: "' + input + '" is no sum it knows. It knows + - and *, as in 17 * 23';
    }
    const [a, sign, b] = input.split(' ');
    if (sign === '*') return Number(a) * Number(b);
    if (sign === '+') return Number(a) + Number(b);
    return Number(a) - Number(b);
  },
};

const LARGER = {
  price: SMALL.price,
  calculator: SMALL.calculator,
  // 'pencil 3, pen 2' gives 3 * 12 + 2 * 30 = 96.
  total(input) {
    let sum = 0;
    for (const piece of input.split(', ')) {
      // Of the piece 'pencil 3', thing is 'pencil' and count is '3'. Nothing may come after.
      const [thing, count, more] = piece.split(' ');
      if (!Object.hasOwn(PRICES, thing)) return 'error: no price for ' + thing;
      // How many is a whole number, 0 or more, written in digits.
      if (!/^\d+$/.test(count) || more !== undefined) {
        return 'error: "' + piece + '" is no thing and how many. Write it as pencil 3';
      }
      // Add to sum what that many of the thing cost. Number(count) makes a number of '3'.

    }
    return sum;
  },
};

// The stand-in uses total where there is one. Else it goes the long way, a call at a time.
function model(talk, tools) {
  const results = talk.filter((one) => one.from === 'tool').map((one) => one.text);
  if (tools.total) {
    if (results.length === 0) return { call: 'total', input: 'pencil 3, pen 2' };
    return { say: 'That costs ' + results[0] + ' cents.' };
  }
  const calls = [
    ['price', 'pencil'],
    ['price', 'pen'],
    ['calculator', '3 * ' + results[0]],
    ['calculator', '2 * ' + results[1]],
    ['calculator', results[2] + ' + ' + results[3]],
  ];
  if (results.length < calls.length) {
    const [call, input] = calls[results.length];
    return { call, input };
  }
  return { say: 'That costs ' + results[4] + ' cents.' };
}

function run(question, tools) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 10; round += 1) {
    const said = model(talk, tools);
    // A reply with no call is the answer.
    if (!said.call) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    // Words it said beside the call, if any, are kept in the same line.
    const words = said.say ? said.say + ' ' : '';
    talk.push({ from: 'model', text: words + 'call ' + said.call + ' with ' + said.input });
    talk.push({ from: 'tool', text: String(tools[said.call](said.input)) });
  }
  return talk;
}

// A round is one time the model was asked.
const rounds = (talk) => talk.filter((one) => one.from === 'model').length;
const small = run('What do 3 pencils and 2 pens cost?', SMALL);
const larger = run('What do 3 pencils and 2 pens cost?', LARGER);
for (const one of small) console.log(one.from + ': ' + one.text);
console.log('');
for (const one of larger) console.log(one.from + ': ' + one.text);
console.log('');
console.log('Small tools alone: ' + rounds(small) + ' rounds.');
console.log('With total: ' + rounds(larger) + ' rounds.');
console.log('@bars rounds ' + JSON.stringify([rounds(small), rounds(larger)]));
```
```javascript tests
{
  const total = (input) => String(LARGER.total(input));
  check('3 pencils and 2 pens cost 96', () => total('pencil 3, pen 2'), '96');
  check('one thing alone', () => total('ruler 1'), '45');
  check('a longer list, in another order', () => total('ruler 2, pencil 10, pen 1'), '240');
  check('none of a thing costs nothing', () => total('pen 0, pencil 2'), '24');
  check('a thing with no price is still an error', () => [total('pencil 1, glue 2').startsWith('error'), total('tape 1').startsWith('error')], [true, true]);
  check('that names the thing, and no other', () => [total('pencil 1, glue 2').includes('glue'), total('pencil 1, glue 2').includes('pencil')], [true, false]);
  check('how many that is no whole number in digits is an error that names the item', () => ['pen two', 'pen -1', 'pen 1.5', 'pen'].filter((item) => !(total(item).startsWith('error') && total(item).includes(item))), []);
  check('and so is an item with more after how many', () => [total('pen 2 extra').startsWith('error'), total('pencil 1, pen 2 extra').includes('pen 2 extra')], [true, true]);
  check('a name that every object has, as constructor, has no price', () => [total('constructor 1').startsWith('error'), String(SMALL.price('toString')).startsWith('error')], [true, true]);
  check('with total the model answers in two rounds', () => run('What do 3 pencils and 2 pens cost?', LARGER).map((one) => one.text).slice(1), ['call total with pencil 3, pen 2', '96', 'That costs 96 cents.']);
  check('a sign the calculator does not know gives an error, and no wrong number', () => [String(SMALL.calculator('3 / 12')).startsWith('error'), SMALL.calculator('3 - 12')], [true, -9]);
}
```
```done
Six rounds became two. Watch what is asked for often, and give that a tool of its own.
```
```javascript answer
const PRICES = { pencil: 12, pen: 30, ruler: 45 };

const SMALL = {
  price(input) {
    return Object.hasOwn(PRICES, input) ? PRICES[input] : 'error: no price for ' + input;
  },
  calculator(input) {
    // A sum is a number, a sign and a number, with one space before the sign and one after.
    if (!/^-?\d+(\.\d+)? [-+*] -?\d+(\.\d+)?$/.test(input)) {
      return 'error: "' + input + '" is no sum it knows. It knows + - and *, as in 17 * 23';
    }
    const [a, sign, b] = input.split(' ');
    if (sign === '*') return Number(a) * Number(b);
    if (sign === '+') return Number(a) + Number(b);
    return Number(a) - Number(b);
  },
};

const LARGER = {
  price: SMALL.price,
  calculator: SMALL.calculator,
  total(input) {
    let sum = 0;
    for (const piece of input.split(', ')) {
      const [thing, count, more] = piece.split(' ');
      if (!Object.hasOwn(PRICES, thing)) return 'error: no price for ' + thing;
      if (!/^\d+$/.test(count) || more !== undefined) {
        return 'error: "' + piece + '" is no thing and how many. Write it as pencil 3';
      }
      sum = sum + PRICES[thing] * Number(count);
    }
    return sum;
  },
};

function model(talk, tools) {
  const results = talk.filter((one) => one.from === 'tool').map((one) => one.text);
  if (tools.total) {
    if (results.length === 0) return { call: 'total', input: 'pencil 3, pen 2' };
    return { say: 'That costs ' + results[0] + ' cents.' };
  }
  const calls = [
    ['price', 'pencil'],
    ['price', 'pen'],
    ['calculator', '3 * ' + results[0]],
    ['calculator', '2 * ' + results[1]],
    ['calculator', results[2] + ' + ' + results[3]],
  ];
  if (results.length < calls.length) {
    const [call, input] = calls[results.length];
    return { call, input };
  }
  return { say: 'That costs ' + results[4] + ' cents.' };
}

function run(question, tools) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 10; round += 1) {
    const said = model(talk, tools);
    // A reply with no call is the answer.
    if (!said.call) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    // Words it said beside the call, if any, are kept in the same line.
    const words = said.say ? said.say + ' ' : '';
    talk.push({ from: 'model', text: words + 'call ' + said.call + ' with ' + said.input });
    talk.push({ from: 'tool', text: String(tools[said.call](said.input)) });
  }
  return talk;
}

const rounds = (talk) => talk.filter((one) => one.from === 'model').length;
const small = run('What do 3 pencils and 2 pens cost?', SMALL);
const larger = run('What do 3 pencils and 2 pens cost?', LARGER);
for (const one of small) console.log(one.from + ': ' + one.text);
console.log('');
for (const one of larger) console.log(one.from + ': ' + one.text);
console.log('');
console.log('Small tools alone: ' + rounds(small) + ' rounds.');
console.log('With total: ' + rounds(larger) + ' rounds.');
console.log('@bars rounds ' + JSON.stringify([rounds(small), rounds(larger)]));
```

<!-- cell -->

Rounds cost more than their number says. Each round reads the whole talk so far, so if each adds ten words, what is read grows faster than the rounds do:

| Rounds | Words read in all |
|---:|---:|
| 1 | 10 |
| 2 | 30 |
| 4 | 100 |
| 6 | 210 |
| 10 | 550 |

Six rounds read seven times what two do. A tool that saves rounds saves more than its calls.

# A tool of your own
## Your own
People keep asking when the shop is open, and no tool can say. Write one, whole. Nothing is filled in.

You know what it needs:

- A name, a sentence for `does` and a `takes` that say what it is. The stand-in still matches whole words, and knows how to find a `day` in a question.
- The size of the question: one call says when the shop opens and closes that day, or `closed`.
- An error for whatever is no day in `HOURS`. It begins `error`, names what was asked for and lists the days there are, so that the model can mend `Sundays`.

The stand-in is the one you know. It reads an error for a word like the one it asked for.

**In practice.** A tool is how a program gives a model what it cannot know, such as today's hours or a stock count. Otherwise the model knows only what it read in training and what is in its window.

> **Try it.** Add a tool to `TOOLS` that answers from `HOURS`, until all three questions are answered.

```javascript start own.js
const PRICES = { pencil: 12, pen: 30, ruler: 45 };
// When the shop opens and closes, by the hour. On sunday it does not open.
const HOURS = {
  monday: [9, 17],
  tuesday: [9, 17],
  wednesday: [9, 17],
  thursday: [9, 19],
  friday: [9, 17],
  saturday: [10, 14],
  sunday: null,
};

const TOOLS = [
  {
    name: 'price',
    does: 'says the cost of a thing in cents',
    takes: 'thing',
    run(thing) {
      return Object.hasOwn(PRICES, thing) ? PRICES[thing] : 'error: no price for ' + thing;
    },
  },
];

// Words that say nothing of what is wanted.
const SMALL = ['what', 'is', 'the', 'in', 'on', 'a', 'an', 'of', 'does', 'do', 'are', 'there'];
const wordsOf = (text) =>
  text.toLowerCase().split(/[^a-z0-9]+/).filter((one) => one && !SMALL.includes(one));

// How many words of the question are in what the tool says of itself.
function shared(question, tool) {
  const said = wordsOf(tool.name + ' ' + tool.does + ' ' + tool.takes);
  return wordsOf(question).filter((one) => said.includes(one)).length;
}

// The names of an input that the stand-in knows how to find in a question.
const FINDS = {
  thing: /does an? (\w+) cost/, // the word between "does a" and "cost"
  day: /\bon (\w+)/, // the word after "on"
};

// A word of the error that the model has not asked for yet, and that what the person typed
// begins with, capitals aside. The longest, where there are several.
function near(typed, error, tried) {
  const words = error.split(/[^A-Za-z]+/).filter((word) => word && !tried.includes(word));
  const fits = words.filter((word) => typed.toLowerCase().startsWith(word.toLowerCase()));
  return fits.sort((a, b) => b.length - a.length)[0];
}

// The stand-in picks a tool by shared words, and fills in its input.
// Handed an error, it asks the same tool for a word of the error that is near what was typed.
function model(talk, tools) {
  const question = talk[0].text;
  const last = talk[talk.length - 1];
  if (last.from === 'tool' && !last.text.startsWith('error')) {
    return { say: 'The answer is: ' + last.text };
  }
  let best = null;
  for (const tool of tools) {
    if (shared(question, tool) > (best ? shared(question, best) : 0)) best = tool;
  }
  if (!best) return { say: 'I have no tool for that.' };
  const known = Object.keys(FINDS).find((name) => wordsOf(best.takes).includes(name));
  const found = known ? FINDS[known].exec(question) : null;
  const typed = found ? found[1] : question;
  if (last.from === 'person') return { call: best.name, input: typed };
  const tried = talk.filter((one) => one.from === 'model').map((one) => one.text.split(' ').pop());
  const word = near(typed, last.text, tried);
  if (word) return { call: best.name, input: word };
  return { say: 'I could not find it.' };
}

function run(question, tools) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 5; round += 1) {
    const said = model(talk, tools);
    // A reply with no call is the answer.
    if (!said.call) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    // Words it said beside the call, if any, are kept in the same line.
    const words = said.say ? said.say + ' ' : '';
    talk.push({ from: 'model', text: words + 'call ' + said.call + ' with ' + said.input });
    const tool = tools.find((one) => one.name === said.call);
    talk.push({ from: 'tool', text: String(tool.run(said.input)) });
  }
  talk.push({ from: 'program', text: 'The rounds ran out.' });
  return talk;
}

const QUESTIONS = [
  'What does a pen cost?',
  'Is the shop open on thursday?',
  'When is the shop open on Sundays?',
];
for (const question of QUESTIONS) {
  for (const one of run(question, TOOLS)) console.log(one.from + ': ' + one.text);
  console.log('');
}
```
```javascript tests
{
  const mine = () => TOOLS.find((one) => one.name !== 'price');
  const answer = (question) => run(question, TOOLS).at(-1).text;
  const results = (question) => run(question, TOOLS).filter((one) => one.from === 'tool').map((one) => one.text);
  const error = (day) => String(mine().run(day));
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  // The whole numbers in a text: 'open from 9 to 19' gives [9, 19].
  const numbers = (text) => (text.match(/\d+/g) ?? []).map(Number);
  // A sentence, as far as a check can tell: four words or more, at least four of them different.
  const sentence = (text) => new Set(String(text).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)).size >= 4;
  check('there is one more tool in TOOLS', () => TOOLS.filter((one) => one.name !== 'price').length, 1);
  check('it has a name, a does, a takes and a run', () => [typeof mine().name, typeof mine().does, typeof mine().takes, typeof mine().run], ['string', 'string', 'string', 'function']);
  check('its name is a word, or words, of three letters or more', () => /^[a-z][a-z ]{2,}$/i.test(mine().name));
  check('its does is a sentence of four different words or more, not a list of words to match', () => sentence(mine().does));
  check('a question about a day goes to it, and one call answers', () => results('Is the shop open on thursday?').length, 1);
  // Which of the hours 9, 10, 14, 17 and 19 a result has in it.
  const hours = (text) => [9, 10, 14, 17, 19].filter((hour) => numbers(text).includes(hour));
  check('that one result has the two hours of thursday in it, 9 and 19, and no other day’s', () => hours(results('Is the shop open on thursday?')[0]), [9, 19]);
  check('monday has its own two hours, 9 and 17', () => hours(answer('Is the shop open on monday?')), [9, 17]);
  check('and saturday has 10 and 14', () => hours(answer('Is the shop open on saturday?')), [10, 14]);
  check('on sunday it says closed, and gives no hours', () => [answer('Is the shop open on sunday?').toLowerCase().includes('closed'), hours(answer('Is the shop open on sunday?'))], [true, []]);
  check('its error begins with "error" and names what was asked for', () => [error('Funday').startsWith('error'), error('Funday').toLowerCase().includes('funday'), error('Noday').toLowerCase().includes('noday')], [true, true, true]);
  check('its error lists every day there is', () => days.filter((day) => !error('Funday').toLowerCase().includes(day)), []);
  check('a name that every object has, as constructor or toString, is no day in HOURS either', () => [error('constructor').startsWith('error'), error('toString').startsWith('error')], [true, true]);
  check('Sundays is mended to sunday by the error', () => answer('When is the shop open on Sundays?').toLowerCase().includes('closed'));
  check('and Saturdays to saturday', () => hours(answer('When is the shop open on Saturdays?')), [10, 14]);
  check('a day that is none is not found, and the model says so', () => answer('Is the shop open on Funday?'), 'I could not find it.');
  check('a price is still asked of price', () => answer('What does a pen cost?'), 'The answer is: 30');
}
```
```done
A name the model can find, an answer in one call, and an error it can act on. That is a tool designed.
```
```javascript answer
const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const HOURS = {
  monday: [9, 17],
  tuesday: [9, 17],
  wednesday: [9, 17],
  thursday: [9, 19],
  friday: [9, 17],
  saturday: [10, 14],
  sunday: null,
};

const TOOLS = [
  {
    name: 'price',
    does: 'says the cost of a thing in cents',
    takes: 'thing',
    run(thing) {
      return Object.hasOwn(PRICES, thing) ? PRICES[thing] : 'error: no price for ' + thing;
    },
  },
  {
    name: 'hours',
    does: 'says when the shop is open on a day',
    takes: 'day',
    run(day) {
      const days = Object.keys(HOURS).join(', ');
      if (!Object.hasOwn(HOURS, day)) return 'error: no day "' + day + '". There is: ' + days;
      if (HOURS[day] === null) return 'closed';
      return 'open from ' + HOURS[day][0] + ' to ' + HOURS[day][1];
    },
  },
];

const SMALL = ['what', 'is', 'the', 'in', 'on', 'a', 'an', 'of', 'does', 'do', 'are', 'there'];
const wordsOf = (text) =>
  text.toLowerCase().split(/[^a-z0-9]+/).filter((one) => one && !SMALL.includes(one));

function shared(question, tool) {
  const said = wordsOf(tool.name + ' ' + tool.does + ' ' + tool.takes);
  return wordsOf(question).filter((one) => said.includes(one)).length;
}

const FINDS = {
  thing: /does an? (\w+) cost/,
  day: /\bon (\w+)/,
};

function near(typed, error, tried) {
  const words = error.split(/[^A-Za-z]+/).filter((word) => word && !tried.includes(word));
  const fits = words.filter((word) => typed.toLowerCase().startsWith(word.toLowerCase()));
  return fits.sort((a, b) => b.length - a.length)[0];
}

function model(talk, tools) {
  const question = talk[0].text;
  const last = talk[talk.length - 1];
  if (last.from === 'tool' && !last.text.startsWith('error')) {
    return { say: 'The answer is: ' + last.text };
  }
  let best = null;
  for (const tool of tools) {
    if (shared(question, tool) > (best ? shared(question, best) : 0)) best = tool;
  }
  if (!best) return { say: 'I have no tool for that.' };
  const known = Object.keys(FINDS).find((name) => wordsOf(best.takes).includes(name));
  const found = known ? FINDS[known].exec(question) : null;
  const typed = found ? found[1] : question;
  if (last.from === 'person') return { call: best.name, input: typed };
  const tried = talk.filter((one) => one.from === 'model').map((one) => one.text.split(' ').pop());
  const word = near(typed, last.text, tried);
  if (word) return { call: best.name, input: word };
  return { say: 'I could not find it.' };
}

function run(question, tools) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 5; round += 1) {
    const said = model(talk, tools);
    // A reply with no call is the answer.
    if (!said.call) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    // Words it said beside the call, if any, are kept in the same line.
    const words = said.say ? said.say + ' ' : '';
    talk.push({ from: 'model', text: words + 'call ' + said.call + ' with ' + said.input });
    const tool = tools.find((one) => one.name === said.call);
    talk.push({ from: 'tool', text: String(tool.run(said.input)) });
  }
  talk.push({ from: 'program', text: 'The rounds ran out.' });
  return talk;
}

const QUESTIONS = [
  'What does a pen cost?',
  'Is the shop open on thursday?',
  'When is the shop open on Sundays?',
];
for (const question of QUESTIONS) {
  for (const one of run(question, TOOLS)) console.log(one.from + ': ' + one.text);
  console.log('');
}
```

<!-- cell -->

A tool is a name, a sentence, an input and an error, all written for a reader who sees nothing else. The next part is about what goes wrong when an agent runs on its own: loops that do not end, and calls it should never make.
