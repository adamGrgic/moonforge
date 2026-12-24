workspace: talk | Talking to a model
project: talk2 | 2 · How it chooses the next word
joins: ai | Building with AI

# A model small enough to read
## Counts to chances
Given a text, a language model gives every token a **chance**, or **probability**: a number from 0 to 1 saying how likely it is to come next. All of them add up to 1. One token is taken and put at the end, and the model is asked again.

A real model works its chances out from its whole window. This one is a table of how often each word followed another, and looks at the last word alone.

A reply ends when the token taken means the end, or at a limit set for it. This table has none, and stops at twelve words.

It takes the likeliest each time. What will its twelve words read like? Decide, then run. The bars should be chances, and are counts.

**In practice.** A real model does the same at every step: it gives each token in its table a chance, one is taken, and it is asked again. That is why a reply comes out one token at a time.

> **Try it.** Write `chances` so that each count is divided by the sum of them all.

```js start small.js
// For each word: the words that followed it in what the model read, and how often.
// A table in braces gives each name a value: `FOLLOWS.the` is a row, and `FOLLOWS.the.cat` is 10.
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

// The counts of one row made into chances, which add up to 1.
function chances(row) {
  const out = {}; // a table with nothing in it yet
  // Once for each name of the row: `row[word]` is the count of that word.
  for (const word in row) out[word] = row[word];
  return out;
}

// Writes on from a word. Each time, the likeliest next word is taken.
function write(word, length) {
  const text = [word];
  while (text.length < length) {
    const next = chances(FOLLOWS[word]);
    let best = null;
    for (const one in next) {
      if (best === null || next[one] > next[best]) best = one;
    }
    text.push(best);
    word = best;
  }
  return text.join(' ');
}

const next = chances(FOLLOWS.the);
for (const word in next) console.log('after "the":', word.padEnd(4), next[word]);
console.log('@bars chances-after-the', JSON.stringify(Object.values(next)));
console.log(write('the', 12));
```
```js tests
check('two that came as often have half each', () => chances({ yes: 2, no: 2 }), { yes: 0.5, no: 0.5 });
check('after "the", the cat has half', () => chances(FOLLOWS.the).cat, 0.5);
check('and the moon a twentieth', () => chances(FOLLOWS.the).moon, 0.05);
check('a row of one word is sure of it', () => chances({ and: 7 }), { and: 1 });
check('the table is left as it was', () => chances(FOLLOWS.the) && FOLLOWS.the.cat, 10);
```
```done
That is a language model. And taking the likeliest every time, it goes round in circles: the next lessons let chance in.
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

function write(word, length) {
  const text = [word];
  while (text.length < length) {
    const next = chances(FOLLOWS[word]);
    let best = null;
    for (const one in next) {
      if (best === null || next[one] > next[best]) best = one;
    }
    text.push(best);
    word = best;
  }
  return text.join(' ');
}

const next = chances(FOLLOWS.the);
for (const word in next) console.log('after "the":', word.padEnd(4), next[word]);
console.log('@bars chances-after-the', JSON.stringify(Object.values(next)));
console.log(write('the', 12));
```

## A whole reply
The chance of a reply is the chance of each of its words after the one before, multiplied: the first word is given. Every word is a guess on top of the guesses before it.

Taking the likeliest word each time need not give the likeliest reply. Which is likelier here: what `write` wrote in six words, or "the dog ran to the cat"? Decide, then run.

> **Then.** Write `replyChance(words)`: the chance of each word after the one before, multiplied.

```js start reply.js on
// A reply's chance, word by word: FOLLOWS[before] is the row, and chances(row)[word] its chance.
// A word that never followed the one before has no chance there, nor has a word with no row.
function replyChance(words) {
  return 1;
}

for (const reply of [write('the', 6), 'the dog ran to the cat', 'the moon sang']) {
  console.log(reply.padEnd(26), replyChance(reply.split(' ')).toFixed(4));
}
```
```js tests
check('one word alone is given', () => replyChance(['the']), 1);
check('two steps, multiplied', () => replyChance(['the', 'cat', 'sat']), 0.3);
check('a word that never followed has no chance', () => replyChance(['the', 'moon', 'sang']), 0);
check('what write wrote in six words', () => Math.round(replyChance(write('the', 6).split(' ')) * 1000), 108);
```
```done
A long reply's chance shrinks fast, since each word multiplies it again. Here the greedy reply was the likelier one, though not always: a likely first word can lead somewhere unlikely, which is why some programs look a few words ahead.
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

function write(word, length) {
  const text = [word];
  while (text.length < length) {
    const next = chances(FOLLOWS[word]);
    let best = null;
    for (const one in next) {
      if (best === null || next[one] > next[best]) best = one;
    }
    text.push(best);
    word = best;
  }
  return text.join(' ');
}

const next = chances(FOLLOWS.the);
for (const word in next) console.log('after "the":', word.padEnd(4), next[word]);
console.log('@bars chances-after-the', JSON.stringify(Object.values(next)));
console.log(write('the', 12));

function replyChance(words) {
  let out = 1;
  for (let at = 1; at < words.length; at += 1) {
    const row = FOLLOWS[words[at - 1]];
    out *= row ? (chances(row)[words[at]] ?? 0) : 0;
  }
  return out;
}

for (const reply of [write('the', 6), 'the dog ran to the cat', 'the moon sang']) {
  console.log(reply.padEnd(26), replyChance(reply.split(' ')).toFixed(4));
}
```

# Temperature
## The dial
Always taking the likeliest word goes round in circles. So the next word is **drawn** by its chance, called **sampling**, as with a dice that is not fair: a word with a chance of 0.5 comes up half the time.

**Temperature** is a dial that changes the chances before the draw. At 1 they stay as they are. Below 1 the likeliest gets likelier, and near 0 the likeliest is always taken. Above 1 the chances come closer together, and unlikely words get their turn.

Its output steps through five settings.

The last line is for your own setting. After `the`, the cat has a chance of 0.5. Which way must the dial go for it to pass 0.8? Decide, then run.

**In practice.** Most services that sell a model let you set a temperature with each request. A low one suits answers that should not wander; a higher one suits drafts and stories.

```sim
// The chances after "the" at a temperature, and words drawn from them, one a step.
// Down, and the cat takes nearly every draw; up, and the moon comes in.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'temperature', kind: 'number', default: 1, range: [0.1, 4], says: 'Below 1 the likeliest gains; above 1 the chances even out' }],
        measures: [{ name: 'drawn' }],
      },
      init(params, seed) {
        const counts = { cat: 10, dog: 6, mat: 3, moon: 1 };
        const raised = {};
        let sum = 0;
        for (const word in counts) {
          raised[word] = Math.pow(counts[word] / 10, 1 / params.temperature);
          sum += raised[word];
        }
        const chance = {};
        for (const word in raised) chance[word] = raised[word] / sum;
        return { chance, tally: { cat: 0, dog: 0, mat: 0, moon: 0 }, drawn: 0, random: seed, last: null };
      },
      step(state) {
        const [r, random] = drawn(state.random);
        let roll = r;
        let last = 'moon';
        for (const word in state.chance) {
          roll -= state.chance[word];
          if (roll < 0) {
            last = word;
            break;
          }
        }
        return { ...state, random, last, drawn: state.drawn + 1, tally: { ...state.tally, [last]: state.tally[last] + 1 } };
      },
      measures: (state) => ({ drawn: state.drawn }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const words = Object.keys(state.chance);
        const wide = (view.width - 40) / words.length;
        const floor = view.height - 50;
        const most = Math.max(1, ...words.map((word) => state.tally[word]));
        c.font = '14px sans-serif';
        words.forEach((word, at) => {
          const x = 20 + at * wide;
          const tall = (floor - 50) * state.chance[word];
          c.fillStyle = view.look.inks[2];
          c.fillRect(x + 6, floor - tall, wide / 2 - 8, tall);
          const counted = ((floor - 50) * state.tally[word]) / most;
          c.fillStyle = word === state.last ? view.look.accent : view.look.inks[1];
          c.fillRect(x + wide / 2, floor - counted, wide / 2 - 8, counted);
          c.fillStyle = view.look.ink;
          c.fillText(word, x + 6, floor + 18);
          c.fillStyle = view.look.dim;
          c.fillText(state.chance[word].toFixed(2), x + 6, floor - tall - 6);
        });
        c.fillStyle = view.look.dim;
        c.fillText('left of each word: its chance after "the"; right: how often it was drawn', 20, 24);
      },
      says: (state) => `${state.drawn} words drawn: the cat ${state.tally.cat} times, the moon ${state.tally.moon}.`,
    },
  },
  { title: 'Turning the temperature', steps: 200, rate: 10 },
);
```

> **Try it.** Set `TEMPERATURE` so that the cat's chance after `the` is over 0.8 and under 0.9.

```js start heat.js
const TEMPERATURE = 1; // your own setting of the dial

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
// `() => { ... }` is a function with no name, and `%` is what is left over after dividing.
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

// The dial. Each chance is raised to the power 1 / temperature with `Math.pow`: at 0.5 that is
// the chance times itself. Then they are made to add up to 1 again.
// Each is divided by the largest first, so that a setting near 0 still gives numbers.
// The dial goes from 0 up: at 0 itself the likeliest is sure.
function heated(next, temperature) {
  let most = 0;
  for (const word in next) most = Math.max(most, next[word]);
  const raised = {};
  for (const word in next) {
    raised[word] = next[word] === most ? 1 : Math.pow(next[word] / most, 1 / temperature);
  }
  return chances(raised);
}

function write(word, length, temperature, seed) {
  const roll = dice(seed);
  const text = [word];
  while (text.length < length) {
    word = drawn(heated(chances(FOLLOWS[word]), temperature), roll());
    text.push(word);
  }
  return text.join(' ');
}

for (const temperature of [0.1, 0.5, 1, 2, 10]) {
  const bars = Object.values(heated(chances(FOLLOWS.the), temperature));
  console.log('@bars chances-after-the', JSON.stringify(bars.map((one) => Number(one.toFixed(3)))));
  console.log('at', String(temperature).padEnd(3), write('the', 12, temperature, 24));
}
const yours = heated(chances(FOLLOWS.the), TEMPERATURE);
console.log('At your setting of', TEMPERATURE, 'the cat has', yours.cat.toFixed(3), 'after "the":');
console.log(write('the', 12, TEMPERATURE, 24));
```
```js tests
check('the cat has over 0.8 after "the" at your setting', () => heated(chances(FOLLOWS.the), TEMPERATURE).cat > 0.8);
check('and under 0.9', () => heated(chances(FOLLOWS.the), TEMPERATURE).cat < 0.9);
check('the dial itself is as it was: at 1 nothing changes', () => heated({ a: 0.5, b: 0.3, c: 0.2 }, 1), { a: 0.5, b: 0.3, c: 0.2 });
check('and at 0.5 each chance is multiplied by itself', () => heated({ a: 0.75, b: 0.25 }, 0.5), { a: 0.9, b: 0.1 });
check('at 0 and next to it the likeliest is sure', () => [heated({ a: 0.6, b: 0.4 }, 0), heated({ a: 0.6, b: 0.4 }, 0.0001)], [{ a: 1, b: 0 }, { a: 1, b: 0 }]);
check('the table is as it was', () => chances(FOLLOWS.the), { cat: 0.5, dog: 0.3, mat: 0.15, moon: 0.05 });
```
```done
Down, towards 0. Cold, it writes the likeliest continuation over and over, which can still be wrong. Hot, it says anything. The dial belongs to softmax, the sum that makes scores into chances. Here it is a dial to turn, and Probability for ML is the course that takes it apart.
```
```js answer
const TEMPERATURE = 0.3;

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

function heated(next, temperature) {
  let most = 0;
  for (const word in next) most = Math.max(most, next[word]);
  const raised = {};
  for (const word in next) {
    raised[word] = next[word] === most ? 1 : Math.pow(next[word] / most, 1 / temperature);
  }
  return chances(raised);
}

function write(word, length, temperature, seed) {
  const roll = dice(seed);
  const text = [word];
  while (text.length < length) {
    word = drawn(heated(chances(FOLLOWS[word]), temperature), roll());
    text.push(word);
  }
  return text.join(' ');
}

for (const temperature of [0.1, 0.5, 1, 2, 10]) {
  const bars = Object.values(heated(chances(FOLLOWS.the), temperature));
  console.log('@bars chances-after-the', JSON.stringify(bars.map((one) => Number(one.toFixed(3)))));
  console.log('at', String(temperature).padEnd(3), write('the', 12, temperature, 24));
}
const yours = heated(chances(FOLLOWS.the), TEMPERATURE);
console.log('At your setting of', TEMPERATURE, 'the cat has', yours.cat.toFixed(3), 'after "the":');
console.log(write('the', 12, TEMPERATURE, 24));
```

## How many choices
A row may list four words and still be nearly sure of one. A single number says how spread its chances are: the number of equally likely words that would leave it as unsure. It is 2 raised to the **entropy**, the sum over the words of −p·log₂p.

How many choices does "the" leave at 0.1, at 1 and at 10? Decide, then run.

> **Then.** Write `choices(next)`: 2 raised to that sum, words with a chance of 0 left out.

```js start choices.js on
// As unsure as how many equally likely words? `Math.log2(p)` is the power of 2 that gives p,
// and `2 ** x` is 2 raised to x.
function choices(next) {
  return 1;
}

for (const temperature of [0.1, 0.5, 1, 2, 10]) {
  const many = choices(heated(chances(FOLLOWS.the), temperature));
  console.log('at', String(temperature).padEnd(3), 'about', many.toFixed(2), 'choices');
  console.log('@line choices-after-the', temperature, Number(many.toFixed(2)));
}
```
```js tests
check('two even words are two choices', () => choices({ a: 0.5, b: 0.5 }), 2);
check('a sure word is one', () => choices({ a: 1, b: 0 }), 1);
check('four even words are four', () => Math.round(choices({ a: 0.25, b: 0.25, c: 0.25, d: 0.25 }) * 1000) / 1000, 4);
check('the row after "the" is between two and four', () => choices(chances(FOLLOWS.the)) > 2 && choices(chances(FOLLOWS.the)) < 4);
```
```done
Cold, it is choosing among about one word; hot, among nearly all four. Measured on text a model never saw, the same number is how models are compared: a good one is left with few choices where people would be too.
```
```js answer
const TEMPERATURE = 0.3;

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

function heated(next, temperature) {
  let most = 0;
  for (const word in next) most = Math.max(most, next[word]);
  const raised = {};
  for (const word in next) {
    raised[word] = next[word] === most ? 1 : Math.pow(next[word] / most, 1 / temperature);
  }
  return chances(raised);
}

function write(word, length, temperature, seed) {
  const roll = dice(seed);
  const text = [word];
  while (text.length < length) {
    word = drawn(heated(chances(FOLLOWS[word]), temperature), roll());
    text.push(word);
  }
  return text.join(' ');
}

for (const temperature of [0.1, 0.5, 1, 2, 10]) {
  const bars = Object.values(heated(chances(FOLLOWS.the), temperature));
  console.log('@bars chances-after-the', JSON.stringify(bars.map((one) => Number(one.toFixed(3)))));
  console.log('at', String(temperature).padEnd(3), write('the', 12, temperature, 24));
}
const yours = heated(chances(FOLLOWS.the), TEMPERATURE);
console.log('At your setting of', TEMPERATURE, 'the cat has', yours.cat.toFixed(3), 'after "the":');
console.log(write('the', 12, TEMPERATURE, 24));

function choices(next) {
  let sum = 0;
  for (const word in next) {
    const p = next[word];
    if (p > 0) sum -= p * Math.log2(p);
  }
  return 2 ** sum;
}

for (const temperature of [0.1, 0.5, 1, 2, 10]) {
  const many = choices(heated(chances(FOLLOWS.the), temperature));
  console.log('at', String(temperature).padEnd(3), 'about', many.toFixed(2), 'choices');
  console.log('@line choices-after-the', temperature, Number(many.toFixed(2)));
}
```

# Only the likeliest few
## The likeliest k
A high temperature lets unlikely words in, and some of them are silly. A second setting keeps those out. It is called **top-k**: only the `k` likeliest words stay. Every other word gets a chance of 0, and those that stay are divided by their sum, so that they add up to 1 again.

With `k` at 1 the likeliest is always taken. With `k` as large as the table nothing changes. In between there is still variety, and never the word that fits worst.

A setting called **top-p** does nearly the same: it keeps the fewest words whose chances together reach `p`.

Run it. The temperature is 2, and the three texts are the same still: whatever `k` is, every word stays.

**In practice.** Top-k and top-p are settings beside temperature in many model services, and in programs that run a model on your own machine. They help keep a reply at a high temperature from drifting into words that make no sense.

> **Try it.** Write `kept` so that only the `k` likeliest words stay. What will `k` at 1 write? Decide, then run.

```js start few.js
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

function heated(next, temperature) {
  let most = 0;
  for (const word in next) most = Math.max(most, next[word]);
  const raised = {};
  for (const word in next) {
    raised[word] = next[word] === most ? 1 : Math.pow(next[word] / most, 1 / temperature);
  }
  return chances(raised);
}

// The words of a row, the likeliest first.
function likeliest(next) {
  return Object.keys(next).sort((one, other) => next[other] - next[one]);
}

// The chances with only the k likeliest words left: the others are 0, and what stays adds up to 1.
// `likeliest(next).slice(0, k)` is the list of those that stay, and `chances` divides by the sum.
function kept(next, k) {
  return next;
}

function write(word, length, temperature, k, seed) {
  const roll = dice(seed);
  const text = [word];
  while (text.length < length) {
    word = drawn(kept(heated(chances(FOLLOWS[word]), temperature), k), roll());
    text.push(word);
  }
  return text.join(' ');
}

for (const k of [4, 2, 1]) {
  const bars = Object.values(kept(heated(chances(FOLLOWS.the), 2), k));
  console.log('@bars chances-after-the', JSON.stringify(bars.map((one) => Number(one.toFixed(3)))));
  console.log('k is', k, ':', write('the', 14, 2, k, 3));
}
```
```js tests
check('the two likeliest of four', () => kept({ a: 0.1, b: 0.4, c: 0.3, d: 0.2 }, 2), { a: 0, b: 4 / 7, c: 3 / 7, d: 0 });
check('the likeliest alone is sure', () => kept({ a: 0.2, b: 0.8 }, 1), { a: 0, b: 1 });
check('as many as there are changes nothing', () => kept({ a: 0.25, b: 0.75 }, 2), { a: 0.25, b: 0.75 });
check('nor does more than there are', () => kept({ a: 0.25, b: 0.75 }, 5), { a: 0.25, b: 0.75 });
check('with k at 2 the cat never sings', () => write('the', 300, 2, 2, 5).includes('sang'), false);
```
```done
Hot, and held to the likeliest two: lively still, and the cat no longer sings or sits on the moon. Not every model lets you set these: some newer ones choose them themselves, and refuse a request that sets them.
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

function heated(next, temperature) {
  let most = 0;
  for (const word in next) most = Math.max(most, next[word]);
  const raised = {};
  for (const word in next) {
    raised[word] = next[word] === most ? 1 : Math.pow(next[word] / most, 1 / temperature);
  }
  return chances(raised);
}

function likeliest(next) {
  return Object.keys(next).sort((one, other) => next[other] - next[one]);
}

function kept(next, k) {
  const stay = likeliest(next).slice(0, k);
  const out = {};
  for (const word in next) out[word] = stay.includes(word) ? next[word] : 0;
  return chances(out);
}

function write(word, length, temperature, k, seed) {
  const roll = dice(seed);
  const text = [word];
  while (text.length < length) {
    word = drawn(kept(heated(chances(FOLLOWS[word]), temperature), k), roll());
    text.push(word);
  }
  return text.join(' ');
}

for (const k of [4, 2, 1]) {
  const bars = Object.values(kept(heated(chances(FOLLOWS.the), 2), k));
  console.log('@bars chances-after-the', JSON.stringify(bars.map((one) => Number(one.toFixed(3)))));
  console.log('k is', k, ':', write('the', 14, 2, k, 3));
}
```

## Enough to be sure
Top-k keeps the same number of words whether the model is sure or not. **Top-p** keeps the fewest likeliest words whose chances together reach `p`: one where it is sure, many where it is not.

At p = 0.75, how many words stay after `the`, after `sat`, after `and`? Decide, then run.

> **Then.** Write `nucleus(next, p)`: only the fewest likeliest words whose chances add up to at least `p` stay.

```js start nucleus.js on
// The fewest of the likeliest words whose chances reach p stay; the others are 0,
// and what stays adds up to 1 again.
function nucleus(next, p) {
  return next;
}

for (const word of ['the', 'sat', 'and']) {
  const left = nucleus(chances(FOLLOWS[word]), 0.75);
  const stay = Object.keys(left).filter((one) => left[one] > 0);
  console.log('after', word.padEnd(4), 'at p = 0.75:', stay.join(', '));
}
```
```js tests
check('the two that reach 0.7', () => nucleus({ a: 0.125, b: 0.5, c: 0.25, d: 0.125 }, 0.7), { a: 0, b: 0.5 / 0.75, c: 0.25 / 0.75, d: 0 });
check('a sure word stays alone', () => nucleus({ a: 0.9, b: 0.1 }, 0.8), { a: 1, b: 0 });
check('p of 1 keeps them all', () => nucleus({ a: 0.75, b: 0.25 }, 1), { a: 0.75, b: 0.25 });
check('after "sat", only "on"', () => nucleus(chances(FOLLOWS.sat), 0.75).and, 0);
```
```done
Where the model is sure, top-p keeps one word; where it is not, it keeps several. Since it bends with the model's own certainty, it is the commoner setting of the two.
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

function heated(next, temperature) {
  let most = 0;
  for (const word in next) most = Math.max(most, next[word]);
  const raised = {};
  for (const word in next) {
    raised[word] = next[word] === most ? 1 : Math.pow(next[word] / most, 1 / temperature);
  }
  return chances(raised);
}

function likeliest(next) {
  return Object.keys(next).sort((one, other) => next[other] - next[one]);
}

function kept(next, k) {
  const stay = likeliest(next).slice(0, k);
  const out = {};
  for (const word in next) out[word] = stay.includes(word) ? next[word] : 0;
  return chances(out);
}

function write(word, length, temperature, k, seed) {
  const roll = dice(seed);
  const text = [word];
  while (text.length < length) {
    word = drawn(kept(heated(chances(FOLLOWS[word]), temperature), k), roll());
    text.push(word);
  }
  return text.join(' ');
}

for (const k of [4, 2, 1]) {
  const bars = Object.values(kept(heated(chances(FOLLOWS.the), 2), k));
  console.log('@bars chances-after-the', JSON.stringify(bars.map((one) => Number(one.toFixed(3)))));
  console.log('k is', k, ':', write('the', 14, 2, k, 3));
}

function nucleus(next, p) {
  const stay = [];
  let sum = 0;
  for (const word of likeliest(next)) {
    if (sum >= p) break;
    stay.push(word);
    sum += next[word];
  }
  const out = {};
  for (const word in next) out[word] = stay.includes(word) ? next[word] : 0;
  return chances(out);
}

for (const word of ['the', 'sat', 'and']) {
  const left = nucleus(chances(FOLLOWS[word]), 0.75);
  const stay = Object.keys(left).filter((one) => left[one] > 0);
  console.log('after', word.padEnd(4), 'at p = 0.75:', stay.join(', '));
}
```

# The same seed, the same answer
## Seeded
The next word is drawn by chance, so the same question may get another reply each time. That is good for a story, and bad when you test a program, or look for why it went wrong yesterday.

A computer's chance is made up. Its dice works every roll out from one number it begins with, the **seed**. From the same seed come the same rolls in the same order, and so the same text.

Nothing of `written` is written for you: this lab ends the part, and needs all of it. The chances of a row, the temperature, the likeliest few, and a dice begun from the seed.

Once it is right: at a temperature of 0.1, will seeds 7 and 8 write different texts? Decide, then run.

**In practice.** Some model services accept a seed, and programs that run a model on your own machine usually do. Even so, a service may not promise the very same text every time, so tests of a program built on a model often check what a reply means, not its exact words.

```diagram
across
title: How each word of a reply is chosen, as this part built it
counts[What followed, counted]:::0 --> chance(Chances):::1
chance -- temperature --> heated(Heated):::2
heated -- top-k or top-p --> few(The likeliest few):::3
few -- a roll of the dice --> word{The next word}:::4
```

> **Try it.** Write `written`: twelve words that begin with `the`, each drawn with these three settings.

```js start seed.js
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
const WORDS = Object.keys(FOLLOWS);

// From "A model small enough to read": the numbers of one row, each divided by their sum.
function chances(row) {
  let sum = 0;
  for (const word in row) sum += row[word];
  const out = {};
  for (const word in row) out[word] = row[word] / sum;
  return out;
}

// From "Temperature": the chances at a temperature.
function heated(next, temperature) {
  let most = 0;
  for (const word in next) most = Math.max(most, next[word]);
  const raised = {};
  for (const word in next) {
    raised[word] = next[word] === most ? 1 : Math.pow(next[word] / most, 1 / temperature);
  }
  return chances(raised);
}

// From "Only the likeliest few": the chances with only the k likeliest words left.
function kept(next, k) {
  const stay = Object.keys(next).sort((one, other) => next[other] - next[one]).slice(0, k);
  const out = {};
  for (const word in next) out[word] = stay.includes(word) ? next[word] : 0;
  return chances(out);
}

// A dice: the same seed gives the same rolls every time. `const roll = dice(5)` begins one,
// and each `roll()` after it is its next number, from 0 up to 1.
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

// Twelve words with a space between them. The first is "the". Each next one is drawn from the row
// of the word before it: its chances, at this temperature, held to the k likeliest, by one roll.
function written(seed, temperature, k) {
  return 'the';
}

const rows = [];
for (const [seed, temperature, k] of [[7, 1, 4], [7, 1, 4], [8, 1, 4], [7, 0.1, 4], [8, 0.1, 4]]) {
  const text = written(seed, temperature, k);
  console.log('seed', seed, 'at', String(temperature).padEnd(3), ':', text);
  rows.push(text.split(' ').map((word) => WORDS.indexOf(word)));
}
console.log('@grid words-drawn', JSON.stringify(rows));
```
```js tests
check('twelve words that begin with "the"', () => [written(2, 1, 4).split(' ').length, written(2, 1, 4).split(' ')[0]], [12, 'the']);
check('each word may follow the one before it', () => written(2, 1, 4).split(' ').every((word, at, text) => at === 0 || word in FOLLOWS[text[at - 1]]));
check('the same seed and settings write the same', () => written(7, 1, 4) === written(7, 1, 4));
check('and still do after another seed was asked for', () => [written(3, 1, 4), written(4, 1, 4), written(3, 1, 4)].map((one) => one === written(3, 1, 4)), [true, false, true]);
check('another seed writes something else', () => written(7, 1, 4) !== written(8, 1, 4));
check('so does a seed two on: 7 and 9', () => written(7, 1, 4) !== written(9, 1, 4));
check('seed 7 at temperature 1, with k at 4', () => written(7, 1, 4), 'the dog sang to a dog sat on the dog sat on');
check('with k at 1 the likeliest is taken every time', () => written(5, 1, 1), 'the cat sat on the cat sat on the cat sat on');
check('with k at 2 the cat never sings, hot as it is', () => [1, 2, 3, 4, 5, 6, 7, 8, 9].some((seed) => written(seed, 2, 2).includes('sang')), false);
check('with every word let in, it sings for some seed', () => [1, 2, 3, 4, 5, 6, 7, 8, 9].some((seed) => written(seed, 2, 4).includes('sang')));
check('the temperature is used: seed 6 writes other things at 0.1 and at 10', () => written(6, 0.1, 4) !== written(6, 10, 4));
```
```done
Cold, the seed hardly matters: the likeliest is taken nearly every time, whatever is rolled. A real model takes a seed too, where its maker offers one, and then the same seed and settings give the same reply nearly every time.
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
const WORDS = Object.keys(FOLLOWS);

function chances(row) {
  let sum = 0;
  for (const word in row) sum += row[word];
  const out = {};
  for (const word in row) out[word] = row[word] / sum;
  return out;
}

function heated(next, temperature) {
  let most = 0;
  for (const word in next) most = Math.max(most, next[word]);
  const raised = {};
  for (const word in next) {
    raised[word] = next[word] === most ? 1 : Math.pow(next[word] / most, 1 / temperature);
  }
  return chances(raised);
}

function kept(next, k) {
  const stay = Object.keys(next).sort((one, other) => next[other] - next[one]).slice(0, k);
  const out = {};
  for (const word in next) out[word] = stay.includes(word) ? next[word] : 0;
  return chances(out);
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

function written(seed, temperature, k) {
  const roll = dice(seed);
  let word = 'the';
  const text = [word];
  while (text.length < 12) {
    word = drawn(kept(heated(chances(FOLLOWS[word]), temperature), k), roll());
    text.push(word);
  }
  return text.join(' ');
}

const rows = [];
for (const [seed, temperature, k] of [[7, 1, 4], [7, 1, 4], [8, 1, 4], [7, 0.1, 4], [8, 0.1, 4]]) {
  const text = written(seed, temperature, k);
  console.log('seed', seed, 'at', String(temperature).padEnd(3), ':', text);
  rows.push(text.split(' ').map((word) => WORDS.indexOf(word)));
}
console.log('@grid words-drawn', JSON.stringify(rows));
```

<!-- cell -->

A reply is a chain of draws: chances from what came before, bent by the temperature, cut to the likeliest few, and a roll. The next part turns to what you control before any of that: what you put in front of the model.
