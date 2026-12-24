workspace: cheap | Making models fast and cheap
project: cheap2 | 2 · Do not work twice
joins: running | Running models

# Count the work of one more word
A model reads and writes **tokens**: whole words, or pieces of long ones.

It writes one token at a time. To choose the next, it works through every token so far: your **prompt**, which is what you sent, and what it has written. Then it adds the new token and begins again from the first.

So each token of an answer costs more than the one before it.

The toy model below is wasteful on purpose. It counts 1 for every token it works through. A count stands in for a clock: the same on every machine, it says how much work there is and nothing of how fast.

Decide first how many it works through to write 100 tokens after a prompt of 50. Then run.

**In practice.** A language model writes its answer just so, one token after another, each chosen from all the tokens before it. That is why a long answer takes longer than a short one. It is also why services that sell a model's use count the tokens it writes, and bill for them.

> **Try it.** Write `work(before, n)`: the tokens worked through to write `n` tokens after a prompt of `before`.

```js start work.js
let worked = 0; // how many tokens the model has worked through

// A toy model. To choose the next token it works through every token so far.
function next(tokens) {
  let sum = 0;
  for (const token of tokens) {
    sum += token; // this line stands for the real work on one token
    worked += 1;
  }
  return sum % 50; // a token is a number here, from 0 to 49
}

function write(prompt, n) {
  const tokens = [...prompt];
  for (let i = 0; i < n; i++) tokens.push(next(tokens));
  return tokens;
}

// `before` and `n` are numbers of tokens, not the tokens themselves.
function work(before, n) {
  return 0; // write this
}

const prompt = [];
for (let i = 0; i < 50; i++) prompt.push((i * 7) % 50);

for (let n = 0; n <= 100; n += 10) {
  worked = 0;
  write(prompt, n);
  console.log('@line tokens-worked-through/counted', n, worked);
  console.log('@line tokens-worked-through/by-your-rule', n, work(50, n));
}
console.log('100 tokens after a prompt of 50: counted', worked, 'and by your rule', work(50, 100));
```
```js tests
{
  const counted = (before, n) => {
    worked = 0;
    write(Array(before).fill(1), n);
    return worked;
  };
  check('one token after a prompt of 10', () => work(10, 1), 10);
  check('three tokens after a prompt of 10: 10 + 11 + 12', () => work(10, 3), 33);
  check('four tokens after no prompt: 0 + 1 + 2 + 3', () => work(0, 4), 6);
  check('no tokens', () => work(10, 0), 0);
  check('100 tokens after a prompt of 50', () => work(50, 100), 9950);
  check('7 after 5, as the toy model counts it', () => work(5, 7), counted(5, 7));
  check('30 after 20, as the toy model counts it', () => work(20, 30), counted(20, 30));
}
```
```done
9,950 tokens worked through to write 100, and the line bends upward: the second fifty cost 6,225 where the first fifty cost 3,725. The next lesson stops the waste.
```
```js answer
let worked = 0;

function next(tokens) {
  let sum = 0;
  for (const token of tokens) {
    sum += token;
    worked += 1;
  }
  return sum % 50;
}

function write(prompt, n) {
  const tokens = [...prompt];
  for (let i = 0; i < n; i++) tokens.push(next(tokens));
  return tokens;
}

function work(before, n) {
  let all = 0;
  for (let i = 0; i < n; i++) all += before + i;
  return all;
}

const prompt = [];
for (let i = 0; i < 50; i++) prompt.push((i * 7) % 50);

for (let n = 0; n <= 100; n += 10) {
  worked = 0;
  write(prompt, n);
  console.log('@line tokens-worked-through/counted', n, worked);
  console.log('@line tokens-worked-through/by-your-rule', n, work(50, n));
}
console.log('100 tokens after a prompt of 50: counted', worked, 'and by your rule', work(50, 100));
```

## Twice as long
Without a cache, the work for each token grows with all that came before it. So the whole answer's work grows faster than the answer.

| Answer, in tokens | Tokens worked through, after a prompt of 50 |
|---:|---:|
| 100 | 9950 |
| 200 | 29900 |
| 400 | 99800 |

> **Then.** Write `growth(before, n)`: how many times the work of an answer of `2n` tokens is that of one of `n`, after a prompt of `before`.

```js start growth.js on
function growth(before, n) {
  return 0; // the work of 2n tokens, by the work of n
}

for (const n of [10, 100, 1000]) {
  console.log(`after 50, ${n} tokens to ${2 * n}: ${growth(50, n).toFixed(2)} times the work`);
}
```
```js tests
check('100 to 200', () => growth(50, 100), work(50, 200) / work(50, 100));
check('a long answer is nearly four times', () => growth(50, 10000) > 3.9, true);
check('a short one is nearly twice', () => growth(1000, 1) < 2.01, true);
```
```done
For short answers after a long prompt, twice the tokens is about twice the work. For long answers it comes near four times: the work grows as the square of the answer.
```
```js answer
let worked = 0;

function next(tokens) {
  let sum = 0;
  for (const token of tokens) {
    sum += token;
    worked += 1;
  }
  return sum % 50;
}

function write(prompt, n) {
  const tokens = [...prompt];
  for (let i = 0; i < n; i++) tokens.push(next(tokens));
  return tokens;
}

function work(before, n) {
  let all = 0;
  for (let i = 0; i < n; i++) all += before + i;
  return all;
}

const prompt = [];
for (let i = 0; i < 50; i++) prompt.push((i * 7) % 50);

for (let n = 0; n <= 100; n += 10) {
  worked = 0;
  write(prompt, n);
  console.log('@line tokens-worked-through/counted', n, worked);
  console.log('@line tokens-worked-through/by-your-rule', n, work(50, n));
}
console.log('100 tokens after a prompt of 50: counted', worked, 'and by your rule', work(50, 100));



function growth(before, n) {
  return work(before, 2 * n) / work(before, n);
}

for (const n of [10, 100, 1000]) {
  console.log(`after 50, ${n} tokens to ${2 * n}: ${growth(50, n).toFixed(2)} times the work`);
}
```

# Keep what was worked out
What the model works out for a token depends on that token and those before it. A new token at the end changes nothing for the old ones. Working them out again gives the same numbers.

Keep them instead. A **cache** is a place where results are kept to be used again. This one is the **key-value cache**: for each token it keeps rows of numbers called its key and its value. Many models keep these as they write.

Then each token is worked out once. A new one still looks at everything kept, and looking takes time. Keeping takes memory, so some systems limit how much they keep.

The program counts both: tokens worked out, and kept results looked at.

**In practice.** Servers that run language models keep this cache for every request they are working on. It takes a graphics card's memory beside the weights, and a long conversation keeps more of it than a short one. So how many people a card can serve at once often depends on how much cache fits.

> **Try it.** Change `write` so that it works out only the tokens that are not in `kept` yet. The answer it writes must stay the same.

```js start kept.js
let worked = 0; // how many times a token was worked out
let looked = 0; // how many times a kept result was looked at

// Stands for the real work on one token: the rows of numbers a model makes of it.
// A real model makes them of the tokens before it too, and those do not change either.
function workOut(token) {
  worked += 1;
  return (token * 7 + 3) % 11;
}

function write(prompt, n) {
  const tokens = [...prompt];
  const kept = []; // what was worked out, one for each token
  worked = 0;
  looked = 0;
  for (let i = 0; i < n; i++) {
    // It throws away what it kept and works out every token again. Change these two lines.
    kept.length = 0;
    for (const token of tokens) kept.push(workOut(token));
    // The new token looks at everything that was kept.
    let sum = 0;
    for (const one of kept) {
      sum += one;
      looked += 1;
    }
    tokens.push(sum % 50);
  }
  return tokens;
}

const prompt = [];
for (let i = 0; i < 50; i++) prompt.push((i * 7) % 50);

for (let n = 0; n <= 100; n += 10) {
  write(prompt, n);
  console.log('@line count/tokens-worked-out', n, worked);
  console.log('@line count/kept-results-looked-at', n, looked);
}
const answer = write(prompt, 100).slice(50);
console.log('the answer begins', answer.slice(0, 10).join(' '));
console.log('100 tokens after a prompt of 50:', worked, 'worked out,', looked, 'looked at');
```
```js tests
{
  // The answer as it was written before anything was kept.
  const again = (before, n) => {
    const tokens = [...before];
    const made = (token) => (token * 7 + 3) % 11;
    for (let i = 0; i < n; i++) tokens.push(tokens.reduce((sum, token) => sum + made(token), 0) % 50);
    return tokens;
  };
  // The last token written is looked at by none after it. To work it out as well is one more, and right too.
  const once = (count, most) => (count === most ? most - 1 : count);
  const first = [3, 1, 4, 1, 5];
  check('the answer is the same', () => write(first, 6), again(first, 6));
  check('6 tokens after a prompt of 5: each worked out once', () => (write(first, 6), once(worked, 11)), 10);
  check('a second answer uses nothing the first kept', () => (write([1, 2, 3], 4), write([9, 8, 7], 4)), again([9, 8, 7], 4));
  check('and counts from nothing', () => (write([1, 2, 3], 4), write([9, 8, 7], 4), once(worked, 7)), 6);
  check('the long answer is the same', () => write(prompt, 100), again(prompt, 100));
  check('100 tokens after a prompt of 50', () => (write(prompt, 100), once(worked, 150)), 149);
  check('every new token still looks at all that was kept', () => (write(prompt, 100), looked), 9950);
}
```
```done
Worked out: from 9,950 to 149, with the same answer. Looked at: 9,950 either way, so the whole is not 67 times faster. In a real model the working out is usually much the heavier of the two. The last token written is never worked out, since none comes after it to look at it. And where the toy keeps one number for a token, a real model keeps many rows.
```
```js answer
let worked = 0;
let looked = 0;

function workOut(token) {
  worked += 1;
  return (token * 7 + 3) % 11;
}

function write(prompt, n) {
  const tokens = [...prompt];
  const kept = [];
  worked = 0;
  looked = 0;
  for (let i = 0; i < n; i++) {
    for (let at = kept.length; at < tokens.length; at++) kept.push(workOut(tokens[at]));
    let sum = 0;
    for (const one of kept) {
      sum += one;
      looked += 1;
    }
    tokens.push(sum % 50);
  }
  return tokens;
}

const prompt = [];
for (let i = 0; i < 50; i++) prompt.push((i * 7) % 50);

for (let n = 0; n <= 100; n += 10) {
  write(prompt, n);
  console.log('@line count/tokens-worked-out', n, worked);
  console.log('@line count/kept-results-looked-at', n, looked);
}
const answer = write(prompt, 100).slice(50);
console.log('the answer begins', answer.slice(0, 10).join(' '));
console.log('100 tokens after a prompt of 50:', worked, 'worked out,', looked, 'looked at');
```

## Keep only the last few
A long conversation's cache grows without end. Some models look back only at the last `window` tokens. Then the cache need hold no more, and each new token looks at no more than that.

```diagram
across
title: A window of 4: the new token looks only at the last four kept
old(older tokens, let go):::4 --> w1[kept]:::2
w1 --> w2[kept]:::2
w2 --> w3[kept]:::2
w3 --> w4[kept]:::2
w4 --> new(the new token):::3
```

> **Then.** Write `lookedWithin(before, n, window)`: the kept results looked at to write `n` tokens after a prompt of `before`, where each new token looks at no more than the last `window`.

```js start window.js on
function lookedWithin(before, n, window) {
  return 0; // kept results looked at, each token looking at most at `window` of them
}

for (const window of [Infinity, 100, 20]) {
  console.log(`a window of ${window}: ${lookedWithin(50, 100, window)} looked at`);
}
```
```js tests
check('no window is as before', () => lookedWithin(50, 100, Infinity), (write(prompt, 100), looked));
check('a window of 20', () => lookedWithin(50, 100, 20), 2000);
check('a window larger than anything', () => lookedWithin(5, 3, 1000), 5 + 6 + 7);
check('a window of 60 after 50', () => lookedWithin(50, 20, 60), 50 + 51 + 52 + 53 + 54 + 55 + 56 + 57 + 58 + 59 + 60 * 10);
```
```done
A window of 20 looks at 2,000 in place of 9,950, and the cache never holds more than 20. What the model lets go of, it can no longer use: a fair price only where the far past matters little.
```
```js answer
let worked = 0;
let looked = 0;

function workOut(token) {
  worked += 1;
  return (token * 7 + 3) % 11;
}

function write(prompt, n) {
  const tokens = [...prompt];
  const kept = [];
  worked = 0;
  looked = 0;
  for (let i = 0; i < n; i++) {
    for (let at = kept.length; at < tokens.length; at++) kept.push(workOut(tokens[at]));
    let sum = 0;
    for (const one of kept) {
      sum += one;
      looked += 1;
    }
    tokens.push(sum % 50);
  }
  return tokens;
}

const prompt = [];
for (let i = 0; i < 50; i++) prompt.push((i * 7) % 50);

for (let n = 0; n <= 100; n += 10) {
  write(prompt, n);
  console.log('@line count/tokens-worked-out', n, worked);
  console.log('@line count/kept-results-looked-at', n, looked);
}
const answer = write(prompt, 100).slice(50);
console.log('the answer begins', answer.slice(0, 10).join(' '));
console.log('100 tokens after a prompt of 50:', worked, 'worked out,', looked, 'looked at');



function lookedWithin(before, n, window) {
  let all = 0;
  for (let i = 0; i < n; i++) all += Math.min(window, before + i);
  return all;
}

for (const window of [Infinity, 100, 20]) {
  console.log(`a window of ${window}: ${lookedWithin(50, 100, window)} looked at`);
}
```

# Many at once, and the wait
A **request** is one prompt sent for one answer. A graphics card can carry several requests through the model in one **pass**, in about the time one would take. Requests that go together are a **batch**. You pay for the card's time, so a full batch makes each answer cheaper.

But a batch fills before it starts: the first to come waits for the last.

Sixteen requests come, one every 2 **ticks** of a made-up clock. A pass stands for a whole answer. We assume it takes 10 ticks, however many requests it carries. A request's **wait** runs from when it comes until its pass ends.

```diagram
across
title: A batch of four: the first to come waits for the fourth, and then for the pass
r1[request 1 comes]:::0 --> r4[request 4 comes]:::1
r4 --> pass[the pass: 10 ticks]:::2
pass --> done(all four answered):::3
```

The program's fault: a batch starts before its requests have come.

Decide which batch size waits least. Then mend it and run.

**In practice.** Servers for language models batch requests for this reason, and they choose how long a request may wait for others to join it. Many also let a request join or leave the batch between one token and the next. Then nobody waits for the whole of another's answer.

> **Try it.** Mend `start`: the later of when the card is free and when the batch's last request came.

```js start batch.js
const PASS = 10; // ticks for one pass, whether it carries 1 request or 16: we assume so

const came = []; // the tick at which each request came
for (let i = 0; i < 16; i++) came.push(2 * i);

function serve(size) {
  let free = 0; // the tick at which the card is next free
  let card = 0; // how many ticks the card worked
  let waited = 0; // every request's wait, added up
  for (let first = 0; first < came.length; first += size) {
    const batch = came.slice(first, first + size);
    const last = batch[batch.length - 1]; // when the last request of the batch came
    const start = free; // mend this
    free = start + PASS;
    card += PASS;
    for (const at of batch) waited += free - at; // from when it came until its pass ends
  }
  return { card, wait: waited / came.length };
}

for (const size of [1, 2, 4, 8, 16]) {
  const { card, wait } = serve(size);
  console.log(`batches of ${size}: the card works ${card} ticks, and the average wait is ${wait}`);
  console.log('@line ticks/of-the-card-for-each-request', size, card / came.length);
  console.log('@line ticks/average-wait', size, wait);
}
```
```js tests
check('one at a time, they queue for the card', () => serve(1), { card: 160, wait: 70 });
check('in twos', () => serve(2), { card: 80, wait: 32 });
check('in fours', () => serve(4), { card: 40, wait: 16 });
check('in eights, the second batch waits for its last', () => serve(8), { card: 20, wait: 17 });
check('all sixteen wait for the last to come', () => serve(16), { card: 10, wait: 25 });
check('in threes, the last batch is one request', () => serve(3), { card: 60, wait: 20.875 });
check('in sixes, the last batch is four', () => serve(6), { card: 30, wait: 15 });
```
```done
The card's time for each request halves with every doubling, and the wait is shortest in the middle: one at a time they queue, and sixteen wait for the last to come. Ten ticks of every wait are the pass itself. That a pass takes as long full as empty is what we assumed, and a real one slows as it fills. Real servers also have other rules for when a batch starts, such as waiting a set time at most.
```
```js answer
const PASS = 10;

const came = [];
for (let i = 0; i < 16; i++) came.push(2 * i);

function serve(size) {
  let free = 0;
  let card = 0;
  let waited = 0;
  for (let first = 0; first < came.length; first += size) {
    const batch = came.slice(first, first + size);
    const last = batch[batch.length - 1];
    const start = Math.max(free, last);
    free = start + PASS;
    card += PASS;
    for (const at of batch) waited += free - at;
  }
  return { card, wait: waited / came.length };
}

for (const size of [1, 2, 4, 8, 16]) {
  const { card, wait } = serve(size);
  console.log(`batches of ${size}: the card works ${card} ticks, and the average wait is ${wait}`);
  console.log('@line ticks/of-the-card-for-each-request', size, card / came.length);
  console.log('@line ticks/average-wait', size, wait);
}
```

## Do not wait to be full
A batch need not wait to be full. Let it start as soon as the card is free and its first request has come, taking every request that has come by then, up to its size. While the card works, the next batch gathers.

Servers do much the same: a batch starts when the card comes free, and never waits for a set number.

> **Then.** Write `serveFree(size)`: the average wait, where each batch starts as soon as the card is free and its first request has come, and holds every request that came by then, up to `size`.

```js start free.js on
function serveFree(size) {
  return 0; // the average wait
}

for (const size of [1, 4, 16]) {
  console.log(`batches of up to ${size}: the average wait is ${serveFree(size)}`);
}
```
```js tests
check('up to 16', () => serveFree(16), 13.75);
check('up to 1 is as before', () => serveFree(1), serve(1).wait);
check('up to 4', () => serveFree(4), 17.5);
```
```done
Up to 16 at a time, and the average wait is 13.75: less than any batch of a set size, the best of which was 16. The batch is as large as the queue happens to be.
```
```js answer
const PASS = 10;

const came = [];
for (let i = 0; i < 16; i++) came.push(2 * i);

function serve(size) {
  let free = 0;
  let card = 0;
  let waited = 0;
  for (let first = 0; first < came.length; first += size) {
    const batch = came.slice(first, first + size);
    const last = batch[batch.length - 1];
    const start = Math.max(free, last);
    free = start + PASS;
    card += PASS;
    for (const at of batch) waited += free - at;
  }
  return { card, wait: waited / came.length };
}

for (const size of [1, 2, 4, 8, 16]) {
  const { card, wait } = serve(size);
  console.log(`batches of ${size}: the card works ${card} ticks, and the average wait is ${wait}`);
  console.log('@line ticks/of-the-card-for-each-request', size, card / came.length);
  console.log('@line ticks/average-wait', size, wait);
}



function serveFree(size) {
  let free = 0;
  let waited = 0;
  let first = 0;
  while (first < came.length) {
    const start = Math.max(free, came[first]);
    let end = first;
    while (end < came.length && end - first < size && came[end] <= start) end += 1;
    free = start + PASS;
    for (const at of came.slice(first, end)) waited += free - at;
    first = end;
  }
  return waited / came.length;
}

for (const size of [1, 4, 16]) {
  console.log(`batches of up to ${size}: the average wait is ${serveFree(size)}`);
}
```

# In time, and cheapest
Nothing is written for you here, and it takes all of this part.

Sixteen requests come, one every 2 ticks. Each has a prompt of 50 tokens and gets an answer of 51.

The card works out 10 tokens in a tick. So a pass takes a tenth of a tick for each token one answer needs worked out: each once with the cache, and all so far again for each new token without it. We assume a batch takes no longer than one request.

Batches start, and waits are counted, as in the last lesson.

Decide first: without the cache, does any batch size keep the average wait within 30 ticks? Then write it and run.

**In practice.** Servers for language models do both: they keep the cache, and they put requests together. Each saves something different. The cache saves work on every token, and the batch shares the card's time among many people.

> **Try it.** Write `best(target, kept)`: the largest batch of 1, 2, 4, 8 and 16 whose average wait is within `target`, or 0.

```js start intime.js
const CAME = []; // the tick at which each of the sixteen requests came
for (let i = 0; i < 16; i++) CAME.push(2 * i);

const PROMPT = 50; // tokens in each prompt
const ANSWER = 51; // tokens in each answer
const SPEED = 10; // tokens the card works out in a tick
const SIZES = [1, 2, 4, 8, 16]; // the batch sizes there are to choose from

// `kept` is true with the cache and false without it.
function best(target, kept) {
  return 0; // write this, and whatever it needs
}

console.log('with the cache, within 30 ticks: batches of', best(30, true));
console.log('with the cache, within 20 ticks: batches of', best(20, true));
console.log('without it, within 30 ticks: batches of', best(30, false));
```
```js tests
check('with the cache, within 30 ticks', () => best(30, true), 16);
check('with the cache, within 20 ticks', () => best(20, true), 8);
check('with the cache, within 16 and a half', () => best(16.5, true), 4);
check('with the cache, within 12: none', () => best(12, true), 0);
check('without it, within 30: none', () => best(30, false), 0);
check('without it one answer takes 382 and a half ticks: within 400', () => best(400, false), 16);
check('without it, within 390: none', () => best(390, false), 0);
```
```done
Without the cache one answer holds the card for 382 and a half ticks, and no batch brings the wait anywhere near 30. With it, all sixteen at once wait 25 ticks and use the card least. First the work is not done twice, then requests go together, and how long somebody may wait says how many.
```
```js answer
const CAME = [];
for (let i = 0; i < 16; i++) CAME.push(2 * i);

const PROMPT = 50;
const ANSWER = 51;
const SPEED = 10;
const SIZES = [1, 2, 4, 8, 16];

// The tokens worked out for one answer.
function work(kept) {
  if (kept) return PROMPT + ANSWER - 1;
  let all = 0;
  for (let i = 0; i < ANSWER; i++) all += PROMPT + i;
  return all;
}

function wait(size, kept) {
  const pass = work(kept) / SPEED;
  let free = 0;
  let waited = 0;
  for (let first = 0; first < CAME.length; first += size) {
    const batch = CAME.slice(first, first + size);
    const start = Math.max(free, batch[batch.length - 1]);
    free = start + pass;
    for (const at of batch) waited += free - at;
  }
  return waited / CAME.length;
}

function best(target, kept) {
  let size = 0;
  for (const one of SIZES) if (wait(one, kept) <= target) size = one;
  return size;
}

console.log('with the cache, within 30 ticks: batches of', best(30, true));
console.log('with the cache, within 20 ticks: batches of', best(20, true));
console.log('without it, within 30 ticks: batches of', best(30, false));
```

## The quickest
`best` took the largest batch within a target. Without a target, which batch size gives the least wait of all?

> **Then.** Write `quickest(kept)`: the batch size, of 1, 2, 4, 8 and 16, whose average wait is the least, the smaller one where two are as quick.

```js start quickest.js on
function quickest(kept) {
  return 1; // the batch size with the least average wait
}

console.log('with the cache, the quickest batches are of', quickest(true));
console.log('without it, of', quickest(false));
```
```js tests
check('with the cache', () => quickest(true), SIZES.reduce((a, b) => (wait(b, true) < wait(a, true) ? b : a)));
check('without it', () => quickest(false), SIZES.reduce((a, b) => (wait(b, false) < wait(a, false) ? b : a)));
```
```done
Without the cache the passes are so long that the largest batch is quickest: the requests would only queue for the card anyway. With it, a middling batch wins.
```
```js answer
const CAME = [];
for (let i = 0; i < 16; i++) CAME.push(2 * i);

const PROMPT = 50;
const ANSWER = 51;
const SPEED = 10;
const SIZES = [1, 2, 4, 8, 16];

// The tokens worked out for one answer.
function work(kept) {
  if (kept) return PROMPT + ANSWER - 1;
  let all = 0;
  for (let i = 0; i < ANSWER; i++) all += PROMPT + i;
  return all;
}

function wait(size, kept) {
  const pass = work(kept) / SPEED;
  let free = 0;
  let waited = 0;
  for (let first = 0; first < CAME.length; first += size) {
    const batch = CAME.slice(first, first + size);
    const start = Math.max(free, batch[batch.length - 1]);
    free = start + pass;
    for (const at of batch) waited += free - at;
  }
  return waited / CAME.length;
}

function best(target, kept) {
  let size = 0;
  for (const one of SIZES) if (wait(one, kept) <= target) size = one;
  return size;
}

console.log('with the cache, within 30 ticks: batches of', best(30, true));
console.log('with the cache, within 20 ticks: batches of', best(20, true));
console.log('without it, within 30 ticks: batches of', best(30, false));



function quickest(kept) {
  let size = SIZES[0];
  for (const one of SIZES) if (wait(one, kept) < wait(size, kept)) size = one;
  return size;
}

console.log('with the cache, the quickest batches are of', quickest(true));
console.log('without it, of', quickest(false));
```
