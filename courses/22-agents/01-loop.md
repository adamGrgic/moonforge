workspace: agents | Tools and agents
project: agents1 | 1 · The loop

# The model asks, the program does
A language **model** only writes text. It cannot look at a clock or open a file, and its sums are guesses.

So your program gives it **tools**: small functions, such as a calculator. The model cannot run one. It can only ask: "call `calculator` with `17 * 23`". That is a **call**, and `17 * 23` is its **input**. The program runs the tool and hands back the **result**. Then the model is asked again, round after round, until it answers in words. A model in such a loop is an **agent**.

Here `model` is a stand-in, not a real one: a few rules you can read.

The loop below never runs the tool, so the result is `nothing`.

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
  // '17 * 23' gives 391. It knows + and - too.
  calculator(input) {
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
    if (said.say) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    talk.push({ from: 'model', text: 'call ' + said.call + ' with ' + said.input });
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
    if (said.say) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    talk.push({ from: 'model', text: 'call ' + said.call + ' with ' + said.input });
    let result = 'nothing';
    result = TOOLS[said.call](said.input);
    talk.push({ from: 'tool', text: String(result) });
  }
  return talk;
}

for (const one of run('What is 17 * 23?', model)) console.log(one.from + ': ' + one.text);
```

# The result goes back in
A model remembers nothing from one round to the next. Each round it is handed the whole **talk** so far: the question, what it asked for, and what came back. What is not in the talk, it never saw.

This question takes two tools. `price` looks up what one thing costs. `calculator` multiplies. The stand-in counts the results in the talk. With none it asks for the price. With one it multiplies. With two it answers.

The loop below runs each tool, and then throws the result away. So the model asks for the price again, every round, until the rounds run out.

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
  // 'pencil' gives 12, its price in cents.
  price(input) {
    return PRICES[input];
  },
  // '12 * 6' gives 72.
  calculator(input) {
    const [a, sign, b] = input.split(' ');
    if (sign === '*') return Number(a) * Number(b);
    return Number(a) + Number(b);
  },
};

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 4; round += 1) {
    const said = model(talk);
    if (said.say) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    talk.push({ from: 'model', text: 'call ' + said.call + ' with ' + said.input });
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
    return PRICES[input];
  },
  calculator(input) {
    const [a, sign, b] = input.split(' ');
    if (sign === '*') return Number(a) * Number(b);
    return Number(a) + Number(b);
  },
};

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 4; round += 1) {
    const said = model(talk);
    if (said.say) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    }
    talk.push({ from: 'model', text: 'call ' + said.call + ' with ' + said.input });
    const result = TOOLS[said.call](said.input);
    talk.push({ from: 'tool', text: String(result) });
  }
  talk.push({ from: 'program', text: 'The rounds ran out.' });
  return talk;
}

for (const one of run('What do six pencils cost?', model)) console.log(one.from + ': ' + one.text);
```

# Knowing when to stop
How many rounds does a question take? A greeting takes one: the model just answers. A sum over two prices takes four. The program cannot know before it begins.

So it does not count rounds. It watches for a sign. The first time the model **says words** in place of a call, those words are the answer, and the loop is done.

The loop below misses the sign. It goes on asking until its 12 rounds are spent, so every answer is given over and over.

> **Try it.** Change `run` so that it stops as soon as the model says words.

```javascript start stop.js
// The stand-in greets, or looks up two prices and adds them.
function model(talk) {
  if (!talk[0].text.includes('cost')) return { say: 'Hello! Ask me what things cost.' };
  const results = talk.filter((one) => one.from === 'tool').map((one) => one.text);
  if (results.length === 0) return { call: 'price', input: 'pencil' };
  if (results.length === 1) return { call: 'price', input: 'pen' };
  if (results.length === 2) return { call: 'calculator', input: results[0] + ' + ' + results[1] };
  return { say: 'Together they cost ' + results[2] + ' cents.' };
}

const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const TOOLS = {
  price(input) {
    return PRICES[input];
  },
  calculator(input) {
    const [a, sign, b] = input.split(' ');
    if (sign === '*') return Number(a) * Number(b);
    return Number(a) + Number(b);
  },
};

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  // 12 is a far limit, so that the loop can never go round for ever.
  for (let round = 1; round <= 12; round += 1) {
    const said = model(talk);
    if (said.say) {
      talk.push({ from: 'model', text: said.say });
      // The model said words, and nothing here ends the loop.
    } else {
      talk.push({ from: 'model', text: 'call ' + said.call + ' with ' + said.input });
      talk.push({ from: 'tool', text: String(TOOLS[said.call](said.input)) });
    }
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
  const many = (talk) => (talk.length < 15 ? { call: 'calculator', input: talk.length + ' + 1' } : { say: 'Counted.' });
  check('a greeting takes one round: the model is asked once', () => run('Hello', model).filter((one) => one.from === 'model').length, 1);
  check('and what it said is in the talk', () => run('Hello', model).map((one) => one.text), ['Hello', 'Hello! Ask me what things cost.']);
  check('the prices take three tools, and then the answer ends it', () => run('What do a pencil and a pen cost?', model).map((one) => one.text).slice(-3), ['call calculator with 12 + 30', '42', 'Together they cost 42 cents.']);
  check('the answer to the prices is said once', () => run('What do a pencil and a pen cost?', model).length, 8);
  check('a question of seven tools runs all seven', () => run('Count', many).filter((one) => one.from === 'tool').length, 7);
  check('and its last line is what the model said', () => run('Count', many).at(-1), { from: 'model', text: 'Counted.' });
}
```
```done
The model says when it is done. And if it never does? Part 3 comes to that.
```
```javascript answer
function model(talk) {
  if (!talk[0].text.includes('cost')) return { say: 'Hello! Ask me what things cost.' };
  const results = talk.filter((one) => one.from === 'tool').map((one) => one.text);
  if (results.length === 0) return { call: 'price', input: 'pencil' };
  if (results.length === 1) return { call: 'price', input: 'pen' };
  if (results.length === 2) return { call: 'calculator', input: results[0] + ' + ' + results[1] };
  return { say: 'Together they cost ' + results[2] + ' cents.' };
}

const PRICES = { pencil: 12, pen: 30, ruler: 45 };
const TOOLS = {
  price(input) {
    return PRICES[input];
  },
  calculator(input) {
    const [a, sign, b] = input.split(' ');
    if (sign === '*') return Number(a) * Number(b);
    return Number(a) + Number(b);
  },
};

function run(question, model) {
  const talk = [{ from: 'person', text: question }];
  for (let round = 1; round <= 12; round += 1) {
    const said = model(talk);
    if (said.say) {
      talk.push({ from: 'model', text: said.say });
      return talk;
    } else {
      talk.push({ from: 'model', text: 'call ' + said.call + ' with ' + said.input });
      talk.push({ from: 'tool', text: String(TOOLS[said.call](said.input)) });
    }
  }
  return talk;
}

for (const question of ['Hello', 'What do a pencil and a pen cost?']) {
  for (const one of run(question, model)) console.log(one.from + ': ' + one.text);
  console.log('');
}
```
