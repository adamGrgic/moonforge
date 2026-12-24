workspace: cheap | Making models fast and cheap
project: cheap3 | 3 · Teach it, or tell it
joins: running | Running models

# A long prompt is paid for each time
A model knows nothing of your task until you tell it. What you send is the **prompt**: instructions, some worked **examples** of a question with its answer, and then the real question. Examples can help. A test says whether these do.

But a model remembers nothing between requests, so every request carries the whole prompt again.

Most people rent no card. They pay a seller who runs the model, by the **token**: a word, or a piece of one. Each token read is billed, and each written costs more.

Say a token read costs 1 and a token written costs 4. The prices are made up.

A request here is instructions of 30 tokens, examples of 40 tokens each, a question of 20, and an answer of 10.

**In practice.** Services that sell a model's use publish a price for each token read, and usually a higher one for each token written. In a chat, each new message usually sends the whole conversation so far again. So a long chat costs more for each message, and once it outgrows the model's limit, the oldest part is cut or summed up.

> **Try it.** Write `bill(examples, requests)`: what that many requests cost, each with that many examples in its prompt.

```js start told.js
const READ = 1; // what one token read costs
const WRITE = 4; // what one token written costs

const INSTRUCTIONS = 30; // tokens
const EXAMPLE = 40; // tokens in each example
const QUESTION = 20;
const ANSWER = 10;

function bill(examples, requests) {
  return 0; // write this
}

console.log('one request with no examples:', bill(0, 1));
console.log('one request with 20 examples:', bill(20, 1));
console.log('a thousand requests a day for 30 days, with 20 examples:', bill(20, 30000));
for (let requests = 0; requests <= 1000; requests += 100) {
  console.log('@line bill/no-examples', requests, bill(0, requests));
  console.log('@line bill/5-examples', requests, bill(5, requests));
  console.log('@line bill/20-examples', requests, bill(20, requests));
}
```
```js tests
check('one request, no examples: 50 read and 10 written', () => bill(0, 1), 90);
check('one request with 1 example', () => bill(1, 1), 130);
check('one request with 20 examples', () => bill(20, 1), 890);
check('ten requests with 3 examples', () => bill(3, 10), 2100);
check('no requests', () => bill(20, 0), 0);
check('a thousand a day for 30 days, with 20', () => bill(20, 30000), 26700000);
```
```done
Twenty examples make each request cost about ten times as much, and they are paid for again every time. Many sellers charge less for the start of a prompt that repeats, since they can keep what was worked out for it, as the last part did. Less, but still every time.
```
```js answer
const READ = 1;
const WRITE = 4;

const INSTRUCTIONS = 30;
const EXAMPLE = 40;
const QUESTION = 20;
const ANSWER = 10;

function bill(examples, requests) {
  const read = INSTRUCTIONS + examples * EXAMPLE + QUESTION;
  return requests * (read * READ + ANSWER * WRITE);
}

console.log('one request with no examples:', bill(0, 1));
console.log('one request with 20 examples:', bill(20, 1));
console.log('a thousand requests a day for 30 days, with 20 examples:', bill(20, 30000));
for (let requests = 0; requests <= 1000; requests += 100) {
  console.log('@line bill/no-examples', requests, bill(0, requests));
  console.log('@line bill/5-examples', requests, bill(5, requests));
  console.log('@line bill/20-examples', requests, bill(20, requests));
}
```

## A prompt the seller keeps
Every request here begins with the same instructions and examples. Some sellers keep what reading them made, as Serving models does, and charge a tenth for those tokens when a request begins with them again. The first request pays in full.

| Token | Price |
|---|---:|
| read | 1 |
| read again, kept | 0.1 |
| written | 4 |

> **Then.** Write `billKept(examples, requests)`: as `bill`, but after the first request the instructions and examples are read at a tenth of the price.

```js start kept.js on
function billKept(examples, requests) {
  // the instructions and examples cost a tenth after the first request
  return bill(examples, requests);
}

console.log('30 000 requests with 20 examples:', bill(20, 30000), 'in full,');
console.log('and', billKept(20, 30000), 'with the prompt kept');
```
```js tests
check('one request pays in full', () => billKept(20, 1), bill(20, 1));
check('two requests', () => Math.round(billKept(20, 2)), Math.round(bill(20, 1) + (30 + 800) * 0.1 + 20 + 40));
check('no requests', () => billKept(5, 0), 0);
check('a month of them', () => Math.round(billKept(20, 30000)), Math.round(bill(20, 1) + 29999 * (83 + 20 + 40)));
```
```done
With the prompt kept, a request of 20 examples costs 143 in place of 890, and the examples are nearly free. It changes the next two lessons' sum: telling stays cheap far longer.
```
```js answer
const READ = 1;
const WRITE = 4;

const INSTRUCTIONS = 30;
const EXAMPLE = 40;
const QUESTION = 20;
const ANSWER = 10;

function bill(examples, requests) {
  const read = INSTRUCTIONS + examples * EXAMPLE + QUESTION;
  return requests * (read * READ + ANSWER * WRITE);
}

console.log('one request with no examples:', bill(0, 1));
console.log('one request with 20 examples:', bill(20, 1));
console.log('a thousand requests a day for 30 days, with 20 examples:', bill(20, 30000));
for (let requests = 0; requests <= 1000; requests += 100) {
  console.log('@line bill/no-examples', requests, bill(0, requests));
  console.log('@line bill/5-examples', requests, bill(5, requests));
  console.log('@line bill/20-examples', requests, bill(20, requests));
}



function billKept(examples, requests) {
  if (requests === 0) return 0;
  const again = (INSTRUCTIONS + examples * EXAMPLE) * READ * 0.1 + QUESTION * READ + ANSWER * WRITE;
  return bill(examples, 1) + (requests - 1) * again;
}

console.log('30 000 requests with 20 examples:', bill(20, 30000), 'in full,');
console.log('and', billKept(20, 30000), 'with the prompt kept');
```

# Teaching is paid for once
The other way is to teach the model, which is called **fine-tuning**. Your examples are run through the model many times. Each time its weights, the numbers it is made of, are moved a little, so that it learns your task. Here we assume it then does the task with no examples in the prompt. Test that on fresh questions.

How many examples teaching takes depends on the task. Say 500, of 40 tokens each, gone through 3 times. A token taught costs 20, and that is paid once.

After it a request is short: instructions of 30 tokens and a question of 20 to read, and 10 to write. But a model of your own often costs more for each token: say 2 to read and 8 to write.

**In practice.** Some services that sell a model's use also fine-tune it on your examples, and bill the teaching apart from the requests that come after. It is used most for a fixed form or tone of answer. That is where the same long instructions would otherwise be sent with every request.

> **Try it.** Write `taught(requests)`: the whole bill, which is the teaching and then that many requests.

```js start taught.js
// Telling: the usual model, with 20 examples in every prompt, as the last lesson counted.
function told(requests) {
  return requests * ((30 + 20 * 40 + 20) * 1 + 10 * 4);
}

const EXAMPLES = 500; // how many examples it is taught with: what we say this task takes
const EXAMPLE = 40; // tokens in each
const PASSES = 3; // how many times they are gone through
const TEACH = 20; // what one token taught costs

const READ = 2; // with a model of your own: what one token read costs
const WRITE = 8; // and one written
const INSTRUCTIONS = 30;
const QUESTION = 20;
const ANSWER = 10;

function taught(requests) {
  return 0; // write this
}

console.log('the teaching, paid once:', taught(0));
console.log('one request after it:', taught(1) - taught(0));
console.log('1000 requests told:', told(1000), 'and taught:', taught(1000));
for (let requests = 0; requests <= 1000; requests += 100) {
  console.log('@line bill/told', requests, told(requests));
  console.log('@line bill/taught', requests, taught(requests));
}
```
```js tests
check('the teaching alone: 500 examples of 40 tokens, 3 times, at 20', () => taught(0), 1200000);
check('one request after it: 50 read at 2 and 10 written at 8', () => taught(1) - taught(0), 180);
check('the teaching and one request', () => taught(1), 1200180);
check('the teaching and 1000 requests', () => taught(1000), 1380000);
```
```done
A request now costs 180 where it cost 890, and 1,200,000 was paid before the first one. After 1000 requests telling is still the cheaper, but its line climbs faster. The next lesson finds where they meet. Some sellers bill a model of your own by the hour, used or not: then that is the price to put in. Teaching changes how a model answers: its form, its tone, a kind of task. It can take in facts too, but less surely than a prompt that holds them. A taught model may still get a taught fact wrong, cannot say where it is from, and must be taught again when one changes. Facts that change belong in Retrieval.
```
```js answer
function told(requests) {
  return requests * ((30 + 20 * 40 + 20) * 1 + 10 * 4);
}

const EXAMPLES = 500;
const EXAMPLE = 40;
const PASSES = 3;
const TEACH = 20;

const READ = 2;
const WRITE = 8;
const INSTRUCTIONS = 30;
const QUESTION = 20;
const ANSWER = 10;

function taught(requests) {
  const once = EXAMPLES * EXAMPLE * PASSES * TEACH;
  const each = (INSTRUCTIONS + QUESTION) * READ + ANSWER * WRITE;
  return once + requests * each;
}

console.log('the teaching, paid once:', taught(0));
console.log('one request after it:', taught(1) - taught(0));
console.log('1000 requests told:', told(1000), 'and taught:', taught(1000));
for (let requests = 0; requests <= 1000; requests += 100) {
  console.log('@line bill/told', requests, told(requests));
  console.log('@line bill/taught', requests, taught(requests));
}
```

## Taught again
A handbook changes. When it does, the model must be taught again, and the teaching is paid again. Say the handbook changes every 30 days.

> **Then.** Write `taughtFor(perDay, days)`: the bill for so many days at so many requests a day, the teaching paid at the start of every 30 days, the first included.

```js start again.js on
function taughtFor(perDay, days) {
  return taught(perDay * days); // and taught again every 30 days
}

console.log('a year at 1000 a day: taught', taughtFor(1000, 365), 'and told', told(365000));
```
```js tests
check('one month', () => taughtFor(1000, 30), taught(30000));
check('31 days is two teachings', () => taughtFor(100, 31), 2 * 1200000 + 3100 * 180);
check('a year', () => taughtFor(1000, 365), 13 * 1200000 + 365000 * 180);
```
```done
A year is 13 teachings, 15.6 million, beside 65.7 million for the requests: still far cheaper than 325 million told. Taught again often, it pays only where requests are many.
```
```js answer
function told(requests) {
  return requests * ((30 + 20 * 40 + 20) * 1 + 10 * 4);
}

const EXAMPLES = 500;
const EXAMPLE = 40;
const PASSES = 3;
const TEACH = 20;

const READ = 2;
const WRITE = 8;
const INSTRUCTIONS = 30;
const QUESTION = 20;
const ANSWER = 10;

function taught(requests) {
  const once = EXAMPLES * EXAMPLE * PASSES * TEACH;
  const each = (INSTRUCTIONS + QUESTION) * READ + ANSWER * WRITE;
  return once + requests * each;
}

console.log('the teaching, paid once:', taught(0));
console.log('one request after it:', taught(1) - taught(0));
console.log('1000 requests told:', told(1000), 'and taught:', taught(1000));
for (let requests = 0; requests <= 1000; requests += 100) {
  console.log('@line bill/told', requests, told(requests));
  console.log('@line bill/taught', requests, taught(requests));
}



function taughtFor(perDay, days) {
  const teachings = Math.ceil(days / 30);
  const once = EXAMPLES * EXAMPLE * PASSES * TEACH;
  const each = (INSTRUCTIONS + QUESTION) * READ + ANSWER * WRITE;
  return teachings * once + perDay * days * each;
}

console.log('a year at 1000 a day: taught', taughtFor(1000, 365), 'and told', told(365000));
```

# Where the two lines cross
Telling costs nothing to begin with, and much for each request. Teaching costs much to begin with, and little for each request.

Drawn against the number of requests, each bill is a straight line. Where the two **cross**, teaching becomes the cheaper. Where both pass the same test of their answers, take the lower bill for the requests you expect.

A short prompt changes it. With few examples, a request that is told can cost less than one that was taught. Then the lines never cross.

The program has both bills from the last two lessons.

Decide first: with 2 examples in the prompt, from how many requests is teaching the cheaper? Then write it and run.

**In practice.** This is a break-even sum, the same one made to choose between renting a thing and buying it. Whoever runs a model makes it with the number of requests they expect. They make it again when the prices or the number of requests change.

> **Try it.** Write `crossing(examples)`: the first number of requests at which the taught bill is the lower of the two, or the word `'never'`.

```js start cross.js
// The bill for telling, with that many examples in every prompt.
function told(examples, requests) {
  return requests * ((30 + examples * 40 + 20) * 1 + 10 * 4);
}
// The bill for teaching: 500 examples of 40 tokens, 3 times, at 20, and short requests after.
function taught(requests) {
  return 500 * 40 * 3 * 20 + requests * ((30 + 20) * 2 + 10 * 8);
}

function crossing(examples) {
  // Ask first what one request costs each way. Then count the requests up until taught is lower.
  return 0; // write this
}

for (let requests = 0; requests <= 3000; requests += 250) {
  console.log('@line bill-with-20-examples/told', requests, told(20, requests));
  console.log('@line bill-with-20-examples/taught', requests, taught(requests));
}
for (const examples of [0, 2, 3, 5, 10, 20, 40]) {
  const from = crossing(examples);
  if (from === 'never') {
    console.log(examples, 'examples: teaching is never the cheaper');
  } else {
    console.log(examples, 'examples: teaching is the cheaper from', from, 'requests');
    console.log('@line requests-before-teaching-wins', examples, from);
  }
}
```
```js tests
check('with 20 examples', () => crossing(20), 1691);
check('with 10 examples', () => crossing(10), 3871);
check('with 5 examples', () => crossing(5), 10910);
check('with 40 examples', () => crossing(40), 795);
check('with 3 the two bills are equal at 40000, so teaching is the lower from the next', () => crossing(3), 40001);
check('with 2 examples a told request costs 170 and a taught one 180', () => crossing(2), 'never');
check('with no examples', () => crossing(0), 'never');
```
```done
With 20 examples teaching is the cheaper from 1,691 requests, with 3 from 40,001, and with 2 never. Where a seller charges less for a prompt that repeats, telling costs less than was counted here, and the crossing comes later or never. And some of what teaching costs is on no bill: the examples have to be gathered, and it is done again when a better model comes. The bill is the last thing to compare, as the next lesson says.
```
```js answer
function told(examples, requests) {
  return requests * ((30 + examples * 40 + 20) * 1 + 10 * 4);
}
function taught(requests) {
  return 500 * 40 * 3 * 20 + requests * ((30 + 20) * 2 + 10 * 8);
}

function crossing(examples) {
  // Where a told request costs no more than a taught one, the taught bill never catches up.
  if (told(examples, 1) <= taught(1) - taught(0)) return 'never';
  let requests = 1;
  while (taught(requests) >= told(examples, requests)) requests += 1;
  return requests;
}

for (let requests = 0; requests <= 3000; requests += 250) {
  console.log('@line bill-with-20-examples/told', requests, told(20, requests));
  console.log('@line bill-with-20-examples/taught', requests, taught(requests));
}
for (const examples of [0, 2, 3, 5, 10, 20, 40]) {
  const from = crossing(examples);
  if (from === 'never') {
    console.log(examples, 'examples: teaching is never the cheaper');
  } else {
    console.log(examples, 'examples: teaching is the cheaper from', from, 'requests');
    console.log('@line requests-before-teaching-wins', examples, from);
  }
}
```

## When prices fall
Prices for reading tokens fall year by year. Each fall makes telling cheaper, and the crossing moves away.

> **Then.** Write `crossingAt(examples, read)`: as `crossing`, where a token read for a told request costs `read` in place of 1. The taught bill stays as it is.

```js start prices.js on
function crossingAt(examples, read) {
  return crossing(examples); // with reading at `read` a token, for told requests
}

for (const read of [1, 0.5, 0.25]) {
  console.log(`reading at ${read}: from`, crossingAt(20, read), 'requests');
}
```
```js tests
function _told(examples, requests, read) {
  return requests * ((30 + examples * 40 + 20) * read + 10 * 4);
}
function _from(examples, read) {
  if (_told(examples, 1, read) <= taught(1) - taught(0)) return 'never';
  let requests = 1;
  while (taught(requests) >= _told(examples, requests, read)) requests += 1;
  return requests;
}
check('at the price of before', () => crossingAt(20, 1), crossing(20));
check('at half', () => crossingAt(20, 0.5), _from(20, 0.5));
check('at a quarter', () => crossingAt(20, 0.25), _from(20, 0.25));
check('cheap enough, never', () => crossingAt(2, 0.25), 'never');
```
```done
Halve the price of reading, and teaching must wait for more than twice as many requests; at a quarter, nearly ten times as many. A sum made once is made again when prices change.
```
```js answer
function told(examples, requests) {
  return requests * ((30 + examples * 40 + 20) * 1 + 10 * 4);
}
function taught(requests) {
  return 500 * 40 * 3 * 20 + requests * ((30 + 20) * 2 + 10 * 8);
}

function crossing(examples) {
  // Where a told request costs no more than a taught one, the taught bill never catches up.
  if (told(examples, 1) <= taught(1) - taught(0)) return 'never';
  let requests = 1;
  while (taught(requests) >= told(examples, requests)) requests += 1;
  return requests;
}

for (let requests = 0; requests <= 3000; requests += 250) {
  console.log('@line bill-with-20-examples/told', requests, told(20, requests));
  console.log('@line bill-with-20-examples/taught', requests, taught(requests));
}
for (const examples of [0, 2, 3, 5, 10, 20, 40]) {
  const from = crossing(examples);
  if (from === 'never') {
    console.log(examples, 'examples: teaching is never the cheaper');
  } else {
    console.log(examples, 'examples: teaching is the cheaper from', from, 'requests');
    console.log('@line requests-before-teaching-wins', examples, from);
  }
}



function crossingAt(examples, read) {
  const toldAt = (requests) => requests * ((30 + examples * 40 + 20) * read + 10 * 4);
  if (toldAt(1) <= taught(1) - taught(0)) return 'never';
  let requests = 1;
  while (taught(requests) >= toldAt(requests)) requests += 1;
  return requests;
}

for (const read of [1, 0.5, 0.25]) {
  console.log(`reading at ${read}: from`, crossingAt(20, read), 'requests');
}
```

# Good enough, in time, then cheapest
Nothing is written for you here, and it takes the whole course.

Your assistant answers questions from a staff handbook. Four ways of running it were each tried on 100 questions with known answers, and timed. Each has its `name`, how many it got `right`, its ticks in the `queue` and in the `pass`, what is paid `once`, and what `each` request costs.

The rule has three steps, in this order:

1. It gets at least `least` of the 100 right.
2. Its answer comes within `limit` ticks of the asking, queue and pass together.
3. Of the ways left, take the lowest bill for the requests you expect.

Decide first: the small model is the cheapest by far. Is it chosen? Then write it and run.

**In practice.** Teams that build on language models keep a set of questions with known answers, often called an evaluation set. Every change of model or prompt is tested against it. Only the ways that pass go on to be compared by speed and by cost.

> **Try it.** Write `choose(ways, requests, least, limit)`: the name of the way that wins, or `'none'`.

```js start choose.js
// Four ways to run the handbook's assistant, as they were measured.
// small: a smaller model. told: 20 examples in the prompt. batched: taught, and in large batches.
const WAYS = [
  { name: 'small', right: 84, queue: 2, pass: 4, once: 0, each: 70 },
  { name: 'told', right: 94, queue: 6, pass: 14, once: 0, each: 890 },
  { name: 'taught', right: 92, queue: 6, pass: 10, once: 1200000, each: 180 },
  { name: 'batched', right: 92, queue: 40, pass: 10, once: 1200000, each: 60 },
];

function choose(ways, requests, least, limit) {
  return 'none'; // write this
}

for (const requests of [1000, 10000]) {
  const won = choose(WAYS, requests, 90, 30);
  console.log(requests, 'requests, at least 90 right, within 30 ticks:', won);
}
```
```js tests
{
  const way = (name, right, queue, pass, once, each) => ({ name, right, queue, pass, once, each });
  const few = [way('x', 50, 1, 1, 0, 1), way('y', 70, 5, 5, 100, 1), way('z', 70, 5, 5, 0, 20)];
  const edge = [way('a', 90, 20, 10, 0, 5), way('b', 99, 1, 1, 0, 9)];
  check('1,000 requests: the small model is not good enough, and told is the lower bill', () => choose(WAYS, 1000, 90, 30), 'told');
  check('10,000 requests: the large batches are too slow, and taught is the lower bill', () => choose(WAYS, 10000, 90, 30), 'taught');
  check('the two bills cross between 1,690 and 1,691', () => [1690, 1691].map((n) => choose(WAYS, n, 90, 30)), ['told', 'taught']);
  check('where 80 of 100 will do, the small model wins', () => choose(WAYS, 10000, 80, 30), 'small');
  check('where 60 ticks will do, the large batches win at 10,000', () => choose(WAYS, 10000, 90, 60), 'batched');
  check('the queue counts: 40 and 10 are not within 45', () => choose(WAYS, 10000, 90, 45), 'taught');
  check('where none is good enough', () => choose(WAYS, 1000, 95, 30), 'none');
  check('where none is in time', () => choose(WAYS, 1000, 90, 15), 'none');
  check('exactly enough right, and exactly in time, pass', () => choose(edge, 10, 90, 30), 'a');
  check('another list, 4 requests', () => choose(few, 4, 60, 10), 'z');
  check('the same list, 10 requests', () => choose(few, 10, 60, 10), 'y');
}
```
```done
The small model costs least and is never chosen here: 84 of 100 is not good enough. The large batches cost less too, and are too slow once the queue is counted. So decide what a good answer must do, and how long somebody can wait. Try the smallest and cheapest that passes both. Only then compare the bills of what is left.
```
```js answer
const WAYS = [
  { name: 'small', right: 84, queue: 2, pass: 4, once: 0, each: 70 },
  { name: 'told', right: 94, queue: 6, pass: 14, once: 0, each: 890 },
  { name: 'taught', right: 92, queue: 6, pass: 10, once: 1200000, each: 180 },
  { name: 'batched', right: 92, queue: 40, pass: 10, once: 1200000, each: 60 },
];

function choose(ways, requests, least, limit) {
  let won = 'none';
  let lowest = Infinity;
  for (const way of ways) {
    if (way.right < least) continue;
    if (way.queue + way.pass > limit) continue;
    const bill = way.once + way.each * requests;
    if (bill < lowest) {
      lowest = bill;
      won = way.name;
    }
  }
  return won;
}

for (const requests of [1000, 10000]) {
  const won = choose(WAYS, requests, 90, 30);
  console.log(requests, 'requests, at least 90 right, within 30 ticks:', won);
}
```

## All that pass, in order
One name hides the rest. Whoever decides may want to see every way that passes, the cheapest first, to weigh what the numbers leave out.

> **Then.** Write `ranked(ways, requests, least, limit)`: the names of every way that passes the first two steps, the lowest bill first.

```js start ranked.js on
function ranked(ways, requests, least, limit) {
  return []; // the names of the ways that pass, the cheapest first
}

console.log('1000 requests:', ranked(WAYS, 1000, 90, 30));
console.log('10 000 requests:', ranked(WAYS, 10000, 90, 30));
```
```js tests
check('1000 requests', () => ranked(WAYS, 1000, 90, 30), ['told', 'taught']);
check('10 000 requests', () => ranked(WAYS, 10000, 90, 30), ['taught', 'told']);
check('the first is the chosen one', () => ranked(WAYS, 10000, 90, 60)[0], choose(WAYS, 10000, 90, 60));
check('none pass', () => ranked(WAYS, 1000, 99, 30), []);
```
```done
At 1000 requests telling wins and teaching is second; at 10 000 they swap. The batched way never shows within 30 ticks: its queue alone is 40.
```
```js answer
const WAYS = [
  { name: 'small', right: 84, queue: 2, pass: 4, once: 0, each: 70 },
  { name: 'told', right: 94, queue: 6, pass: 14, once: 0, each: 890 },
  { name: 'taught', right: 92, queue: 6, pass: 10, once: 1200000, each: 180 },
  { name: 'batched', right: 92, queue: 40, pass: 10, once: 1200000, each: 60 },
];

function choose(ways, requests, least, limit) {
  let won = 'none';
  let lowest = Infinity;
  for (const way of ways) {
    if (way.right < least) continue;
    if (way.queue + way.pass > limit) continue;
    const bill = way.once + way.each * requests;
    if (bill < lowest) {
      lowest = bill;
      won = way.name;
    }
  }
  return won;
}

for (const requests of [1000, 10000]) {
  const won = choose(WAYS, requests, 90, 30);
  console.log(requests, 'requests, at least 90 right, within 30 ticks:', won);
}



function ranked(ways, requests, least, limit) {
  return ways
    .filter((way) => way.right >= least && way.queue + way.pass <= limit)
    .sort((a, b) => a.once + a.each * requests - (b.once + b.each * requests))
    .map((way) => way.name);
}

console.log('1000 requests:', ranked(WAYS, 1000, 90, 30));
console.log('10 000 requests:', ranked(WAYS, 10000, 90, 30));
```
