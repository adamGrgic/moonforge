workspace: agents | Tools and agents
project: agents1 | 1 · The loop
joins: ai | Building with AI

# The model asks, the program does
## Ask and do
A language **model** only writes text. It cannot look at a clock or open a file, and its sums are guesses.

So your program gives it **tools**: small functions, such as a calculator. The model cannot run one. It can only ask: "call `calculator` with `17 * 23`". That is a **call**, and `17 * 23` is its **input**. The program runs the tool and hands back the **result**. Then the model is asked again, round after round, until it answers in words. A model in such a loop is an **agent**.

Here `model` is a stand-in: a few rules you can read.

The loop below never runs the tool, so the result is `nothing`.

**In practice.** Model services offer this as tool use, or function calling: the program sends a list of tools with the question, and the reply can be a call in place of words. The model never runs it: code outside the model does.

```diagram
across
title: One question and one tool: the model asks, the program does, and the result goes back
person[The question]:::0 --> model(The model):::1
model -- call calculator with 17 * 23 --> program{Your program}:::2
program -- runs it --> tool[calculator]:::3
tool -- 391 --> model
model -- That makes 391. --> answer[The answer]:::4
```

> **Try it.** In `run`, set `result` to what the tool gives: find it in `TOOLS` by `said.call`, and call it with `said.input`.

```javascript start ask.js
// A stand-in for the model. It reads the talk, which is all that was said so far, in order.
// Then it asks for a tool, or says words.
function model(talk) {
  const last = talk[talk.length - 1];
  if (last.from === 'tool') return { say: 'That makes ' + last.text + '.' };
  return { call: 'calculator', input: '17 * 23' };
}

const TOOLS = {
  // '17 * 23' gives 391. It knows + - and *. For anything else it gives an error, as text.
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
  // 'banana' gives 6.
  letters(input) {
    return input.length;
  },
};

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  // At most 5 rounds, so that the loop can never go round for ever. Part 3 comes back to that.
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
    let result = 'nothing';
    // Run the tool the model asked for, and keep what it gives in result.
    // TOOLS['letters'] is the tool called letters, and TOOLS['letters']('banana') runs it.

    talk.push({ from: 'tool', text: String(result) });
  }
  return talk;
}

for (const one of run('What is 17 * 23?', model)) console.log(one.from + ': ' + one.text);
```
```javascript tests
{
  const asks = (call, input) => (talk) => (talk.length > 1 ? { say: 'It gave ' + talk.at(-1).text + '.' } : { call, input });
  const added = () => {
    TOOLS.shout = (input) => input.toUpperCase();
    try {
      return run('Louder?', asks('shout', 'hey')).at(-1).text;
    } finally {
      delete TOOLS.shout;
    }
  };
  check('the calculator is run, and the model answers with its result', () => run('What is 17 * 23?', model).at(-1).text, 'That makes 391.');
  check('the result is in the talk, after the call', () => run('What is 17 * 23?', model)[2], { from: 'tool', text: '391' });
  check('the tool is given what the model said, not always the same sum', () => run('And 2 + 2?', asks('calculator', '2 + 2')).at(-1).text, 'It gave 4.');
  check('whichever tool the model asks for is the one that runs', () => run('How long is banana?', asks('letters', 'banana')).at(-1).text, 'It gave 6.');
  check('also a tool that is put into TOOLS later', added, 'It gave HEY.');
  check('the calculator still knows its three signs', () => [TOOLS.calculator('17 * 23'), TOOLS.calculator('17 + 23'), TOOLS.calculator('17 - 23')], [391, 40, -6]);
  check('a sign it does not know gives an error that names it, and no wrong number', () => [String(TOOLS.calculator('17 / 23')).startsWith('error'), String(TOOLS.calculator('17 / 23')).includes('17 / 23')], [true, true]);
  check('and so does all else that is not a number, a sign and a number', () => ['17*23', 'two + 2', '17 * 23 + 1', '17 * ', ' * 5', '17'].filter((sum) => !String(TOOLS.calculator(sum)).startsWith('error')), []);
  check('a number may be less than nothing, or have a point in it', () => [TOOLS.calculator('-3 * 2'), TOOLS.calculator('3 * -2'), TOOLS.calculator('1.5 + 1.5'), TOOLS.calculator('0 * 5')], [-6, -6, 3, 0]);
  check('that error goes back to the model as any result does', () => run('And 17 / 23?', asks('calculator', '17 / 23')).at(-1).text.startsWith('It gave error'));
}
```
```done
That is all a call of a tool is: the model writes what it wants, and your program does it.
```
```javascript answer
function model(talk) {
  const last = talk[talk.length - 1];
  if (last.from === 'tool') return { say: 'That makes ' + last.text + '.' };
  return { call: 'calculator', input: '17 * 23' };
}

const TOOLS = {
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
  letters(input) {
    return input.length;
  },
};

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
    let result = 'nothing';
    result = TOOLS[said.call](said.input);
    talk.push({ from: 'tool', text: String(result) });
  }
  return talk;
}

for (const one of run('What is 17 * 23?', model)) console.log(one.from + ': ' + one.text);
```

## A tool that is not there
A model may ask for a tool that does not exist, or misspell one. Run as it is, `TOOLS[said.call]` is then nothing, and calling it stops the whole program with an error.

Better to hand the model its mistake as text, as the calculator does with a sum it cannot read. The model reads it next round, and can try again.

> **Then.** Write `use(name, input)`: what the tool of that name gives, or `error: there is no tool called` and the name.

```javascript start use.js on
// A tool's result, or its absence said as text the model can read.
// `Object.hasOwn(TOOLS, name)` says whether there is a tool of that name.
function use(name, input) {
  return TOOLS[name](input);
}

console.log(use('calculator', '2 + 2'));
console.log(use('letters', 'banana'));
```
```javascript tests
check('a tool there is runs', () => use('calculator', '2 + 2'), 4);
check('and so does the other', () => use('letters', 'banana'), 6);
check('one that is not there is said so', () => use('weather', 'today'), 'error: there is no tool called weather');
check('nor is a name every object has, as toString', () => use('toString', ''), 'error: there is no tool called toString');
```
```done
A mistake of the model's is now one more line of the talk, not the end of the program. Real agents do the same with a tool's own failures: the error goes back as its result.
```
```javascript answer
function model(talk) {
  const last = talk[talk.length - 1];
  if (last.from === 'tool') return { say: 'That makes ' + last.text + '.' };
  return { call: 'calculator', input: '17 * 23' };
}

const TOOLS = {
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
  letters(input) {
    return input.length;
  },
};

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
    let result = 'nothing';
    result = TOOLS[said.call](said.input);
    talk.push({ from: 'tool', text: String(result) });
  }
  return talk;
}

for (const one of run('What is 17 * 23?', model)) console.log(one.from + ': ' + one.text);

function use(name, input) {
  if (!Object.hasOwn(TOOLS, name)) return 'error: there is no tool called ' + name;
  return TOOLS[name](input);
}

console.log(use('calculator', '2 + 2'));
console.log(use('letters', 'banana'));
```

# The result goes back in
## Hand it back
A model remembers nothing from one round to the next. A **round** is one time it is asked. Each round it is handed the whole **talk** so far: the question, what it asked for, and what came back. The talk is the conversation, which a real program calls its **messages**. What is not in it, the model never saw.

This question takes two tools. `price` looks up what one thing costs. `calculator` multiplies. The stand-in counts the results in the talk. With none it asks for the price. With one it multiplies. With two it answers.

The loop below runs each tool, and then throws the result away. What will the model ask for in round two? Decide, then run.

**In practice.** A real program sends the whole list of messages with every request, tool results among them. So a task with many tool calls makes each round longer, and dearer, than the one before.

> **Try it.** After the tool has run, push its result onto `talk`, as `{ from: 'tool', text: String(result) }`.

```javascript start back.js
// The stand-in counts the results in the talk, and so knows how far it has come.
function model(talk) {
  const results = talk.filter((one) => one.from === 'tool').map((one) => one.text);
  if (results.length === 0) return { call: 'price', input: 'pencil' };
  if (results.length === 1) return { call: 'calculator', input: results[0] + ' * 6' };
  return { say: 'Six pencils cost ' + results[1] + ' cents.' };
}

const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const TOOLS = {
  // 'pencil' gives 12, its price in cents. A thing with no price gives an error, as text.
  price(input) {
    return Object.hasOwn(PRICES, input) ? PRICES[input] : 'error: no price for ' + input;
  },
  // '12 * 6' gives 72. It knows + - and *. For anything else it gives an error, as text.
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

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 4; round += 1) {
    const said = model(talk);
    // A reply with no call is the answer.
    if (!said.call) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    // Words it said beside the call, if any, are kept in the same line.
    const words = said.say ? said.say + ' ' : '';
    talk.push({ from: 'model', text: words + 'call ' + said.call + ' with ' + said.input });
    const result = TOOLS[said.call](said.input);
    // The result is thrown away here. Push it onto talk, so that the model reads it next round.

  }
  talk.push({ from: 'program', text: 'The rounds ran out.' });
  return talk;
}

for (const one of run('What do six pencils cost?', model)) console.log(one.from + ': ' + one.text);
```
```javascript tests
{
  const asks = (call, input) => (talk) => (talk.at(-1).from === 'tool' ? { say: 'It gave ' + talk.at(-1).text + '.' } : { call, input });
  const words = () => {
    TOOLS.colour = () => 'red';
    try {
      return run('Which colour?', asks('colour', 'pen')).at(-1).text;
    } finally {
      delete TOOLS.colour;
    }
  };
  check('the model reads the price, multiplies, and answers', () => run('What do six pencils cost?', model).at(-1).text, 'Six pencils cost 72 cents.');
  check('each result comes after the call that asked for it', () => run('What do six pencils cost?', model).map((one) => one.from), ['person', 'model', 'tool', 'model', 'tool', 'model']);
  check('each result is in the talk as text', () => run('What do six pencils cost?', model).filter((one) => one.from === 'tool').map((one) => one.text), ['12', '72']);
  check('it is the result of the tool that ran, whichever that was', () => run('And a pen?', asks('price', 'pen')).at(-1).text, 'It gave 30.');
  check('a result that is words goes back as well as a number', words, 'It gave red.');
  check('a sign the calculator does not know gives an error, and no wrong number', () => [String(TOOLS.calculator('12 / 6')).startsWith('error'), TOOLS.calculator('12 - 6')], [true, 6]);
  check('and that error goes back to the model too', () => run('And 12 / 6?', asks('calculator', '12 / 6')).at(-1).text.startsWith('It gave error'));
}
```
```done
The talk is all the model has. Whatever it should know has to be in it.
```
```javascript answer
function model(talk) {
  const results = talk.filter((one) => one.from === 'tool').map((one) => one.text);
  if (results.length === 0) return { call: 'price', input: 'pencil' };
  if (results.length === 1) return { call: 'calculator', input: results[0] + ' * 6' };
  return { say: 'Six pencils cost ' + results[1] + ' cents.' };
}

const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const TOOLS = {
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

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 4; round += 1) {
    const said = model(talk);
    // A reply with no call is the answer.
    if (!said.call) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    // Words it said beside the call, if any, are kept in the same line.
    const words = said.say ? said.say + ' ' : '';
    talk.push({ from: 'model', text: words + 'call ' + said.call + ' with ' + said.input });
    const result = TOOLS[said.call](said.input);
    talk.push({ from: 'tool', text: String(result) });
  }
  talk.push({ from: 'program', text: 'The rounds ran out.' });
  return talk;
}

for (const one of run('What do six pencils cost?', model)) console.log(one.from + ': ' + one.text);
```

## Each round is longer
Since the model is handed the whole talk every round, each round reads all the rounds before it again. A task of many calls is paid for again and again.

How many words is the model handed in its third round, here? Decide, then run.

> **Then.** Write `handed(talk)`: for each line from the model, how many words all the lines before it hold.

```javascript start handed.js on
// For each line of the talk that is from the model: the words of every line before it.
// `text.split(' ').length` is how many words a text holds.
function handed(talk) {
  return [];
}

const pencils = handed(run('What do six pencils cost?', model));
console.log('Words handed each round:', pencils);
if (pencils.length) console.log('@bars words-handed-each-round', JSON.stringify(pencils));
```
```javascript tests
const short = [{ from: 'person', text: 'a b' }, { from: 'model', text: 'c' }, { from: 'tool', text: 'd e f' }, { from: 'model', text: 'g' }];
check('two rounds, two counts', () => handed(short), [2, 6]);
check('a question alone, answered at once', () => handed([{ from: 'person', text: 'hi there' }, { from: 'model', text: 'hello' }]), [2]);
check('three rounds for the pencils', () => handed(run('What do six pencils cost?', model)).length, 3);
check('each round is handed more than the one before', () => handed(run('What do six pencils cost?', model)).every((one, at, all) => at === 0 || one > all[at - 1]));
```
```done
Every round hands over all of the rounds before. An agent of fifty calls reads its first lines fifty times, which is why long tasks are summed up as they go, or split among agents that each see less.
```
```javascript answer
function model(talk) {
  const results = talk.filter((one) => one.from === 'tool').map((one) => one.text);
  if (results.length === 0) return { call: 'price', input: 'pencil' };
  if (results.length === 1) return { call: 'calculator', input: results[0] + ' * 6' };
  return { say: 'Six pencils cost ' + results[1] + ' cents.' };
}

const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const TOOLS = {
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

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 4; round += 1) {
    const said = model(talk);
    // A reply with no call is the answer.
    if (!said.call) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    // Words it said beside the call, if any, are kept in the same line.
    const words = said.say ? said.say + ' ' : '';
    talk.push({ from: 'model', text: words + 'call ' + said.call + ' with ' + said.input });
    const result = TOOLS[said.call](said.input);
    talk.push({ from: 'tool', text: String(result) });
  }
  talk.push({ from: 'program', text: 'The rounds ran out.' });
  return talk;
}

for (const one of run('What do six pencils cost?', model)) console.log(one.from + ': ' + one.text);

function handed(talk) {
  const out = [];
  let words = 0;
  for (const one of talk) {
    if (one.from === 'model') out.push(words);
    words += one.text.split(' ').length;
  }
  return out;
}

const pencils = handed(run('What do six pencils cost?', model));
console.log('Words handed each round:', pencils);
if (pencils.length) console.log('@bars words-handed-each-round', JSON.stringify(pencils));
```

# Knowing when to stop
## Done is no call
How many rounds does a question take? A greeting takes one: the model just answers. A sum over two prices takes four. The program cannot know before it begins.

So it does not count rounds. It watches for a sign that the model is done. The loop below takes any words for that sign. But a real model may say words and ask for a tool in one turn, and here the stand-in does so. What will the question about prices print? Decide, then run.

The sign is that the model asks for **no tool**. In these labs, a reply with no call is the answer.

**In practice.** Real agents stop the same way: a reply that calls no tool is the answer. Many also keep a limit on rounds.

> **Try it.** Change `run` so that it stops when the model asks for no tool, whatever it says.

```javascript start stop.js
// The stand-in greets, or looks up two prices and adds them.
// With its first call it says a few words as well, as a real model often does.
function model(talk) {
  if (!talk[0].text.includes('cost')) return { say: 'Hello! Ask me what things cost.' };
  const results = talk.filter((one) => one.from === 'tool').map((one) => one.text);
  if (results.length === 0) return { say: 'Let me look that up.', call: 'price', input: 'pencil' };
  if (results.length === 1) return { call: 'price', input: 'pen' };
  if (results.length === 2) return { call: 'calculator', input: results[0] + ' + ' + results[1] };
  return { say: 'Together they cost ' + results[2] + ' cents.' };
}

const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const TOOLS = {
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

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  // 12 is a far limit, so that the loop can never go round for ever.
  for (let round = 1; round <= 12; round += 1) {
    const said = model(talk);
    // The loop takes any words for the answer, and stops there.
    if (said.say) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    // Words it said beside the call, if any, are kept in the same line.
    const words = said.say ? said.say + ' ' : '';
    talk.push({ from: 'model', text: words + 'call ' + said.call + ' with ' + said.input });
    talk.push({ from: 'tool', text: String(TOOLS[said.call](said.input)) });
  }
  return talk;
}

for (const question of ['Hello', 'What do a pencil and a pen cost?']) {
  for (const one of run(question, model)) console.log(one.from + ': ' + one.text);
  console.log('');
}
```
```javascript tests
{
  const many = (talk) => (talk.length < 15 ? { call: 'calculator', input: talk.length + ' + 1' } : { say: 'Counted.' });
  // A model that says words beside each of three calls, and then answers.
  const chatty = (talk) => (talk.length < 7 ? { say: 'One more.', call: 'calculator', input: talk.length + ' + 1' } : { say: 'That is all.' });
  const prices = 'What do a pencil and a pen cost?';
  check('a greeting takes one round: the model is asked once', () => run('Hello', model).filter((one) => one.from === 'model').length, 1);
  check('and what it said is in the talk', () => run('Hello', model).map((one) => one.text), ['Hello', 'Hello! Ask me what things cost.']);
  check('words said beside a call do not end it: they are kept, and the tool runs', () => run(prices, model).slice(1, 3).map((one) => one.from + ': ' + one.text), ['model: Let me look that up. call price with pencil', 'tool: 12']);
  check('the prices take three tools, and then the answer ends it', () => run(prices, model).map((one) => one.text).slice(-3), ['call calculator with 12 + 30', '42', 'Together they cost 42 cents.']);
  check('the answer to the prices is said once', () => run(prices, model).length, 8);
  check('a model that says words beside every call is heard out', () => run('Count', chatty).map((one) => one.from + ': ' + one.text), ['person: Count', 'model: One more. call calculator with 1 + 1', 'tool: 2', 'model: One more. call calculator with 3 + 1', 'tool: 4', 'model: One more. call calculator with 5 + 1', 'tool: 6', 'model: That is all.']);
  check('a question of seven tools runs all seven', () => run('Count', many).filter((one) => one.from === 'tool').length, 7);
  check('and its last line is what the model said', () => run('Count', many).at(-1), { from: 'model', text: 'Counted.' });
  check('a sign the calculator does not know gives an error, and no wrong number', () => [String(TOOLS.calculator('12 / 30')).startsWith('error'), TOOLS.calculator('12 - 30')], [true, -18]);
}
```
```done
The model is done when it asks for nothing more. A real service also says why a reply ended, since one can be cut short: look at that too. And a model that never stops asking? Part 3 comes to that.
```
```javascript answer
function model(talk) {
  if (!talk[0].text.includes('cost')) return { say: 'Hello! Ask me what things cost.' };
  const results = talk.filter((one) => one.from === 'tool').map((one) => one.text);
  if (results.length === 0) return { say: 'Let me look that up.', call: 'price', input: 'pencil' };
  if (results.length === 1) return { call: 'price', input: 'pen' };
  if (results.length === 2) return { call: 'calculator', input: results[0] + ' + ' + results[1] };
  return { say: 'Together they cost ' + results[2] + ' cents.' };
}

const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const TOOLS = {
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

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 12; round += 1) {
    const said = model(talk);
    if (!said.call) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    const words = said.say ? said.say + ' ' : '';
    talk.push({ from: 'model', text: words + 'call ' + said.call + ' with ' + said.input });
    talk.push({ from: 'tool', text: String(TOOLS[said.call](said.input)) });
  }
  return talk;
}

for (const question of ['Hello', 'What do a pencil and a pen cost?']) {
  for (const one of run(question, model)) console.log(one.from + ': ' + one.text);
  console.log('');
}
```

## Why a reply ended
Run this and read it: nothing is asked of you. A real service says why each reply ended. A reply cut off by its length limit has no call, and still is not an answer.

```javascript example ended.js
// A stand-in that says why each reply ended: 'tool' for a call, 'end' when done, and
// 'length' when it ran out of room in the middle of its words.
const REPLIES = [
  { say: 'Let me look.', call: 'price', input: 'pen', ended: 'tool' },
  { say: 'A pen costs 30 cents, and a pencil', ended: 'length' },
  { say: 'A pen costs 30 cents.', ended: 'end' },
];

for (const reply of REPLIES) {
  let what = 'an answer';
  if (reply.ended === 'tool') what = 'a call: run the tool and ask again';
  if (reply.ended === 'length') what = 'cut short: ask it to go on, or give it more room';
  console.log(JSON.stringify(reply.say).padEnd(40), '->', what);
}
```

<!-- cell -->

So "no call" is the sign only where the reply also ended as it meant to. A program that takes a cut reply for the answer hands the person half a sentence.

# The whole loop
## All of it
You have mended the loop a line at a time. Now write it whole. Nothing is filled in.

`run` begins the talk with `{ from: 'person', text: question }`. Then it asks the model, round after round.

- Where the model asks for no tool, its words go into the talk as `{ from: 'model', text }`, and the talk is returned.
- Where it asks for a tool, the call goes in as one line from `model`. Its text holds any words said with the call, and names the tool and its input. The tool is run, and its result goes in as `{ from: 'tool', text }`, always as text.
- After 12 rounds with no answer, it returns the talk as it is.

**In practice.** Coding assistants and other agents run a loop like this one: ask, run the tool, hand back the result, ask again. A coding assistant's tools read files, change them and run commands.

> **Try it.** Write `run`, so that the shop's assistant answers all three questions.

```javascript start whole.js
const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const TOOLS = {
  // 'pencil' gives 12, its price in cents. A thing with no price gives an error, as text.
  price(input) {
    return Object.hasOwn(PRICES, input) ? PRICES[input] : 'error: no price for ' + input;
  },
  // '12 + 30' gives 42. It knows + - and *. For anything else it gives an error, as text.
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

// The stand-in greets, looks up one price, or looks up two and adds them.
// With the one price it says a few words beside its call.
function model(talk) {
  const question = talk[0].text;
  const results = talk.filter((one) => one.from === 'tool').map((one) => one.text);
  if (!question.includes('cost')) return { say: 'Hello! Ask me what things cost.' };
  if (!question.includes(' and ')) {
    if (results.length === 0) return { say: 'Let me look.', call: 'price', input: 'ruler' };
    return { say: 'A ruler costs ' + results[0] + ' cents.' };
  }
  if (results.length === 0) return { call: 'price', input: 'pencil' };
  if (results.length === 1) return { call: 'price', input: 'pen' };
  if (results.length === 2) return { call: 'calculator', input: results[0] + ' + ' + results[1] };
  return { say: 'Together they cost ' + results[2] + ' cents.' };
}

function run(question, model) {
  return [];
}

for (const question of ['Hello', 'What does a ruler cost?', 'What do a pencil and a pen cost?']) {
  for (const one of run(question, model)) console.log(one.from + ': ' + one.text);
  console.log('');
}
```
```javascript tests
{
  const asks = (call, input) => (talk) => (talk.at(-1).from === 'tool' ? { say: 'It gave ' + talk.at(-1).text + '.' } : { call, input });
  // The same model, with how many times it was asked kept in its times.
  const counting = (inner) => {
    const counted = (talk) => {
      counted.times += 1;
      return inner(talk);
    };
    counted.times = 0;
    return counted;
  };
  // How many times a model was asked over one question.
  const times = (question, inner) => {
    const counted = counting(inner);
    run(question, counted);
    return counted.times;
  };
  // A model that never answers. Asked 40 times, it gives in, so that a loop with no limit still ends.
  const never = () => {
    let asked = 0;
    return () => ((asked += 1) > 40 ? { say: 'Nobody stopped me.' } : { call: 'price', input: 'pen' });
  };
  // How many times the tools ran over one question.
  const runs = (question, inner) => {
    const real = { ...TOOLS };
    let ran = 0;
    for (const name of Object.keys(real)) TOOLS[name] = (input) => ((ran += 1), real[name](input));
    try {
      run(question, inner);
      return ran;
    } finally {
      Object.assign(TOOLS, real);
    }
  };
  const added = () => {
    TOOLS.shout = (input) => input.toUpperCase();
    try {
      return run('Louder?', asks('shout', 'hey')).at(-1).text;
    } finally {
      delete TOOLS.shout;
    }
  };
  // The talk as it is printed: who each line is from, and its text.
  const lines = (talk) => talk.map((one) => one.from + ': ' + one.text);
  check('the talk begins with the question, and a greeting is answered in one round', () => lines(run('Hello', model)), ['person: Hello', 'model: Hello! Ask me what things cost.']);
  check('the answer is made from the result', () => run('What does a ruler cost?', model).at(-1).text, 'A ruler costs 45 cents.');
  check('words said beside a call do not end it: one price is a call, its result, and the answer', () => run('What does a ruler cost?', model).map((one) => one.from), ['person', 'model', 'tool', 'model']);
  check('the line of the call holds the words said with it, and names the tool and its input', () => ['Let me look.', 'price', 'ruler'].filter((part) => !String(run('What does a ruler cost?', model)[1].text).includes(part)), []);
  check('each result is in the talk as text', () => run('What do a pencil and a pen cost?', model).filter((one) => one.from === 'tool').map((one) => one.text), ['12', '30', '42']);
  check('two prices and a sum, and then the answer ends it', () => lines(run('What do a pencil and a pen cost?', model)).at(-1), 'model: Together they cost 42 cents.');
  check('the answer is said once', () => run('What do a pencil and a pen cost?', model).length, 8);
  check('whichever tool the model asks for runs, also one put into TOOLS later', added, 'It gave HEY.');
  check('an error of a tool goes back as any result does', () => run('And 12 / 30?', asks('calculator', '12 / 30')).at(-1).text.startsWith('It gave error'));
  const nothing = () => {
    TOOLS.shrug = () => undefined;
    try {
      return run('Well?', asks('shrug', 'pen')).at(-1).text;
    } finally {
      delete TOOLS.shrug;
    }
  };
  check('a tool that gives nothing at all has that go back as text too', nothing, 'It gave undefined.');
  check('a thing with no price is an error from the tool, and goes back like any result', () => run('And glue?', asks('price', 'glue')).at(-1).text, 'It gave error: no price for glue.');
  check('the model is asked once a round: twice for one price', () => times('What does a ruler cost?', model), 2);
  check('each call runs its tool once', () => [runs('What does a ruler cost?', model), runs('What do a pencil and a pen cost?', model)], [1, 3]);
  check('a model that never answers is asked 12 times, and no more', () => times('Hm', never()), 12);
  check('and each of its 12 calls is in the talk', () => run('Hm', never()).filter((one) => one.from === 'model').length, 12);
  check('each question begins a talk of its own', () => [run('Hello', model).length, run('Hello', model).length], [2, 2]);
}
```
```done
That is an agent: a model, some tools, and these few lines of yours between them.
```
```javascript answer
const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const TOOLS = {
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

function model(talk) {
  const question = talk[0].text;
  const results = talk.filter((one) => one.from === 'tool').map((one) => one.text);
  if (!question.includes('cost')) return { say: 'Hello! Ask me what things cost.' };
  if (!question.includes(' and ')) {
    if (results.length === 0) return { say: 'Let me look.', call: 'price', input: 'ruler' };
    return { say: 'A ruler costs ' + results[0] + ' cents.' };
  }
  if (results.length === 0) return { call: 'price', input: 'pencil' };
  if (results.length === 1) return { call: 'price', input: 'pen' };
  if (results.length === 2) return { call: 'calculator', input: results[0] + ' + ' + results[1] };
  return { say: 'Together they cost ' + results[2] + ' cents.' };
}

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 12; round += 1) {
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
  return talk;
}

for (const question of ['Hello', 'What does a ruler cost?', 'What do a pencil and a pen cost?']) {
  for (const one of run(question, model)) console.log(one.from + ': ' + one.text);
  console.log('');
}
```

## Rounds, counted
A task's cost and its time grow with its rounds. A greeting is one round, the ruler two, the pencil and pen four.

> **Then.** Write `rounds(talk)`: how many times the model was asked, the lines from it.

```javascript start rounds.js on
// How many lines of the talk are from the model: one for each time it was asked.
function rounds(talk) {
  return 0;
}

const QUESTIONS = ['Hello', 'What does a ruler cost?', 'What do a pencil and a pen cost?'];
const counted = QUESTIONS.map((one) => rounds(run(one, model)));
console.log('@bars rounds-of-each-question', JSON.stringify(counted));
```
```javascript tests
check('a greeting is one round', () => rounds(run('Hello', model)), 1);
check('the ruler two', () => rounds(run('What does a ruler cost?', model)), 2);
check('the pencil and the pen four', () => rounds(run('What do a pencil and a pen cost?', model)), 4);
check('an empty talk none', () => rounds([]), 0);
```
```done
The loop is yours now, and so is what it costs: each tool is one more round, and each round reads all the others again.
```
```javascript answer
const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const TOOLS = {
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

function model(talk) {
  const question = talk[0].text;
  const results = talk.filter((one) => one.from === 'tool').map((one) => one.text);
  if (!question.includes('cost')) return { say: 'Hello! Ask me what things cost.' };
  if (!question.includes(' and ')) {
    if (results.length === 0) return { say: 'Let me look.', call: 'price', input: 'ruler' };
    return { say: 'A ruler costs ' + results[0] + ' cents.' };
  }
  if (results.length === 0) return { call: 'price', input: 'pencil' };
  if (results.length === 1) return { call: 'price', input: 'pen' };
  if (results.length === 2) return { call: 'calculator', input: results[0] + ' + ' + results[1] };
  return { say: 'Together they cost ' + results[2] + ' cents.' };
}

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 12; round += 1) {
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
  return talk;
}

for (const question of ['Hello', 'What does a ruler cost?', 'What do a pencil and a pen cost?']) {
  for (const one of run(question, model)) console.log(one.from + ': ' + one.text);
  console.log('');
}

function rounds(talk) {
  return talk.filter((one) => one.from === 'model').length;
}

const QUESTIONS = ['Hello', 'What does a ruler cost?', 'What do a pencil and a pen cost?'];
const counted = QUESTIONS.map((one) => rounds(run(one, model)));
console.log('@bars rounds-of-each-question', JSON.stringify(counted));
```

<!-- cell -->

Ask, run, hand back, ask again, and stop when it asks for nothing more: that loop is every agent. The next part is about the tools themselves: how the model is told what each does, and what goes wrong when it is told badly.
