workspace: agents | Tools and agents
project: agents2 | 2 · Designing a tool

# A name, and what it takes
A model never sees the code of a tool. It reads three things you write: the tool's **name**, a sentence on what it **does**, and what it **takes**, its input. From these alone it picks a tool and fills in the input.

The stand-in picks the tool whose three texts share the most words with the question. Small words such as `the` do not count. Then it reads `takes`. It knows how to find a `city`, a `sum` or a `thing` in a question. For any other name it has to guess, and sends the whole question.

`weather` is described well. The other two are not, so the model never picks them.

> **Try it.** Give `tool2` and `tool3` a name, a `does` and a `takes` that say what they are, until all six questions are answered.

```javascript start name.js
const WEATHER = { Oslo: 'snow', Lima: 'sun' };
const STOCK = { pencils: 40, pens: 0, rulers: 7 };

const TOOLS = [
  {
    name: 'weather',
    does: 'says whether a city has sun, rain or snow',
    takes: 'city',
    run: (city) => (city in WEATHER ? WEATHER[city] : 'error: no city ' + city),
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
    run: (thing) => (thing in STOCK ? STOCK[thing] : 'error: nothing called ' + thing),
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
  if (said.say) return said.say;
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
  const came = said.say ? said.say : said.call + '(' + said.input + ') gives ' + ask(question);
  console.log(question + ' -> ' + came);
}
```
```javascript tests
{
  const check = (says, got, want = true) => {
    let line;
    try {
      const gave = got();
      const same = JSON.stringify(gave) === JSON.stringify(want);
      line = same ? '@ok ' + says : '@no ' + says + '. It gave ' + JSON.stringify(gave) + ', and should give ' + JSON.stringify(want);
    } catch (wrong) {
      line = '@no ' + says + ': ' + wrong.message;
    }
    console.log(line.replace(/\n/g, ' ').slice(0, 400));
  };
  check('a question with "times" goes to the calculator, with its sum alone', () => ask('How much is 6 times 7?'), 42);
  check('and so does one with "plus"', () => ask('What is 30 plus 12?'), 42);
  check('a question about stock is answered from the stock', () => ask('How many rulers in stock?'), 7);
  check('also where there are none', () => ask('Are any pens in stock?'), 0);
  check('the weather is still found', () => [ask('Is there rain in Lima?'), ask('What is the weather in Oslo?')], ['sun', 'snow']);
  const asBefore = (one) => /^tool\d*$/.test(one.name) || one.takes === 'x' || one.does === 'does things' || one.does === 'gets data';
  check('no tool is still called tool2 or tool3, says "does things" or "gets data", or takes x', () => TOOLS.filter(asBefore).map((one) => one.name), []);
  check('each tool has a name of its own', () => new Set(TOOLS.map((one) => one.name)).size, TOOLS.length);
}
```
```done
A model can only choose by what you wrote. Describe a tool in the words a question would use.
```
```javascript answer
const WEATHER = { Oslo: 'snow', Lima: 'sun' };
const STOCK = { pencils: 40, pens: 0, rulers: 7 };

const TOOLS = [
  {
    name: 'weather',
    does: 'says whether a city has sun, rain or snow',
    takes: 'city',
    run: (city) => (city in WEATHER ? WEATHER[city] : 'error: no city ' + city),
  },
  {
    name: 'calculator',
    does: 'works out a sum with plus or times',
    takes: 'sum',
    run(sum) {
      const [a, word, b] = sum.split(' ');
      if (word === 'times') return Number(a) * Number(b);
      if (word === 'plus') return Number(a) + Number(b);
      return 'error: that is no sum';
    },
  },
  {
    name: 'stock',
    does: 'says how many of a thing the shop has',
    takes: 'thing',
    run: (thing) => (thing in STOCK ? STOCK[thing] : 'error: nothing called ' + thing),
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
  if (said.say) return said.say;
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
  const came = said.say ? said.say : said.call + '(' + said.input + ') gives ' + ask(question);
  console.log(question + ' -> ' + came);
}
```

# Say what went wrong
Tools fail. A name is misspelt, or a thing is not in the list. The program does not stop for that. The failure goes back into the talk as text, and the model reads it like any result.

So an error is written for the model to read. `error: not found` tells it nothing, and it gives up. An error that says what was asked for, and what there is to ask for, lets it try again.

The stand-in asks for the price of `Pencils`, as the person typed it. The list has `pencil`. When an error comes back, it looks in it for a word that `Pencils` begins with, and asks for that.

> **Try it.** Make the error of `price` name what was asked for, and list every name in `PRICES`. Keep `error` as its first word.

```javascript start wrong.js
const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const TOOLS = {
  // 'pencil' gives 12, its price in cents.
  price(input) {
    // Object.keys(PRICES).join(', ') gives the text 'pencil, pen, ruler'.
    if (!(input in PRICES)) return 'error: not found';
    return PRICES[input];
  },
};

// Another word of the error that what was asked for begins with, in small letters.
// The longest, where there are several.
function near(asked, error) {
  const want = asked.toLowerCase();
  const words = error.toLowerCase().split(/[^a-z]+/);
  const fits = words.filter((word) => word && word !== want && want.startsWith(word));
  return fits.sort((a, b) => b.length - a.length)[0];
}

// The stand-in asks for the price of the last word of the question, as it was typed.
function model(talk) {
  const asked = talk[0].text.replace('?', '').split(' ').pop();
  const last = talk[talk.length - 1];
  if (last.from === 'person') return { call: 'price', input: asked };
  if (!last.text.startsWith('error')) return { say: 'That costs ' + last.text + ' cents.' };
  const word = near(asked, last.text);
  if (word) return { call: 'price', input: word };
  return { say: 'I could not find a price.' };
}

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 5; round += 1) {
    const said = model(talk);
    if (said.say) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    talk.push({ from: 'model', text: 'call ' + said.call + ' with ' + said.input });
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
  const check = (says, got, want = true) => {
    let line;
    try {
      const gave = got();
      const same = JSON.stringify(gave) === JSON.stringify(want);
      line = same ? '@ok ' + says : '@no ' + says + '. It gave ' + JSON.stringify(gave) + ', and should give ' + JSON.stringify(want);
    } catch (wrong) {
      line = '@no ' + says + ': ' + wrong.message;
    }
    console.log(line.replace(/\n/g, ' ').slice(0, 400));
  };
  check('after the error the model asks for pencil, and answers', () => run('What is the price of Pencils?', model).at(-1).text, 'That costs 12 cents.');
  check('Pens finds pen, and Rulers finds ruler', () => [run('What is the price of Pens?', model).at(-1).text, run('What is the price of Rulers?', model).at(-1).text], ['That costs 30 cents.', 'That costs 45 cents.']);
  check('a question typed in small letters is mended as well', () => run('What is the price of pencils?', model).at(-1).text, 'That costs 12 cents.');
  const error = (thing) => String(TOOLS.price(thing));
  check('the error begins with "error" and names what was asked for', () => [error('Glue').startsWith('error'), error('Glue').toLowerCase().includes('glue'), error('Tape').toLowerCase().includes('tape')], [true, true, true]);
  check('the error lists every name there is', () => ['pencil', 'pen', 'ruler'].filter((name) => !String(TOOLS.price('Glue')).includes(name)), []);
  check('a thing that is there has its price as before', () => [TOOLS.price('pencil'), TOOLS.price('ruler')], [12, 45]);
  check('where nothing in the list fits, the model says so', () => run('What is the price of Glue?', model).at(-1).text, 'I could not find a price.');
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
    if (!(input in PRICES)) return 'error: no price for "' + input + '". There is: ' + names;
    return PRICES[input];
  },
};

function near(asked, error) {
  const want = asked.toLowerCase();
  const words = error.toLowerCase().split(/[^a-z]+/);
  const fits = words.filter((word) => word && word !== want && want.startsWith(word));
  return fits.sort((a, b) => b.length - a.length)[0];
}

function model(talk) {
  const asked = talk[0].text.replace('?', '').split(' ').pop();
  const last = talk[talk.length - 1];
  if (last.from === 'person') return { call: 'price', input: asked };
  if (!last.text.startsWith('error')) return { say: 'That costs ' + last.text + ' cents.' };
  const word = near(asked, last.text);
  if (word) return { call: 'price', input: word };
  return { say: 'I could not find a price.' };
}

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 5; round += 1) {
    const said = model(talk);
    if (said.say) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    talk.push({ from: 'model', text: 'call ' + said.call + ' with ' + said.input });
    talk.push({ from: 'tool', text: String(TOOLS[said.call](said.input)) });
  }
  talk.push({ from: 'program', text: 'The rounds ran out.' });
  return talk;
}

const talk = run('What is the price of Pencils?', model);
for (const one of talk) console.log(one.from + ': ' + one.text);
```

# Small tools, or one large one
Every round, the model reads the whole talk again. That takes time, and a model is paid for by what it reads and writes. Each round is also one more chance to go wrong. So the size of a tool matters.

With `price` and `calculator` alone, "What do 3 pencils and 2 pens cost?" takes five calls: two prices, two multiplications and an addition. A tool `total` that takes the whole list needs one.

Do not go too far. One tool that does everything, with a word in its input to say which, is as hard to describe as five. A good tool is the size of something people often ask for.

The stand-in uses `total` where there is one. It is not finished, and gives 0.

> **Try it.** Finish `total`: add to `sum` what each thing on the list costs, so that `'pencil 3, pen 2'` gives 96.

```javascript start small.js
const PRICES = { pencil: 12, pen: 30, ruler: 45 };

const SMALL = {
  price(input) {
    return input in PRICES ? PRICES[input] : 'error: no price for ' + input;
  },
  calculator(input) {
    const [a, sign, b] = input.split(' ');
    if (sign === '*') return Number(a) * Number(b);
    return Number(a) + Number(b);
  },
};

const LARGER = {
  price: SMALL.price,
  calculator: SMALL.calculator,
  // 'pencil 3, pen 2' gives 3 * 12 + 2 * 30 = 96.
  total(input) {
    let sum = 0;
    for (const piece of input.split(', ')) {
      // Of the piece 'pencil 3', thing is 'pencil' and count is '3'.
      const [thing, count] = piece.split(' ');
      if (!(thing in PRICES)) return 'error: no price for ' + thing;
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
    if (said.say) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    talk.push({ from: 'model', text: 'call ' + said.call + ' with ' + said.input });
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
  const check = (says, got, want = true) => {
    let line;
    try {
      const gave = got();
      const same = JSON.stringify(gave) === JSON.stringify(want);
      line = same ? '@ok ' + says : '@no ' + says + '. It gave ' + JSON.stringify(gave) + ', and should give ' + JSON.stringify(want);
    } catch (wrong) {
      line = '@no ' + says + ': ' + wrong.message;
    }
    console.log(line.replace(/\n/g, ' ').slice(0, 400));
  };
  const total = (input) => String(LARGER.total(input));
  check('3 pencils and 2 pens cost 96', () => total('pencil 3, pen 2'), '96');
  check('one thing alone', () => total('ruler 1'), '45');
  check('a longer list, in another order', () => total('ruler 2, pencil 10, pen 1'), '240');
  check('none of a thing costs nothing', () => total('pen 0, pencil 2'), '24');
  check('a thing with no price is still an error', () => [total('pencil 1, glue 2').startsWith('error'), total('tape 1').startsWith('error')], [true, true]);
  check('that names the thing, and no other', () => [total('pencil 1, glue 2').includes('glue'), total('pencil 1, glue 2').includes('pencil')], [true, false]);
  check('with total the model answers in two rounds', () => run('What do 3 pencils and 2 pens cost?', LARGER).map((one) => one.text).slice(1), ['call total with pencil 3, pen 2', '96', 'That costs 96 cents.']);
}
```
```done
Six rounds became two. Watch what is asked for often, and give that a tool of its own.
```
```javascript answer
const PRICES = { pencil: 12, pen: 30, ruler: 45 };

const SMALL = {
  price(input) {
    return input in PRICES ? PRICES[input] : 'error: no price for ' + input;
  },
  calculator(input) {
    const [a, sign, b] = input.split(' ');
    if (sign === '*') return Number(a) * Number(b);
    return Number(a) + Number(b);
  },
};

const LARGER = {
  price: SMALL.price,
  calculator: SMALL.calculator,
  total(input) {
    let sum = 0;
    for (const piece of input.split(', ')) {
      const [thing, count] = piece.split(' ');
      if (!(thing in PRICES)) return 'error: no price for ' + thing;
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
    if (said.say) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    talk.push({ from: 'model', text: 'call ' + said.call + ' with ' + said.input });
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
