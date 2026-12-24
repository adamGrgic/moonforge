workspace: retrieval | Retrieval
project: ret1 | 1 · Text as places
joins: ai | Building with AI

# A passage as a few numbers
## Numbers for meaning
**Retrieval** is finding, among many passages, the one that answers a question.

A program cannot compare meanings, only numbers. So each passage is given a short list of numbers, called its **embedding** or its **vector**: `at` in the program. Passages that mean alike get lists that are alike.

Here they are written by hand: how much a passage is about food, travel and money. A real **embedding model**, a program that has read much text, makes hundreds of numbers, and nobody names what each means.

- The dots: the passages and the question, from two sides.

How alike are two lists? Multiply them place by place, and add. That sum is the **dot product**. For the question and the ticket it is 0.01 + 0.42 + 0.56 = 0.99.

**In practice.** Search by meaning, and the retrieval behind many chat assistants, works this way. Passages are turned into embeddings once, and each question when it comes, so a passage can be found by meaning, not only by shared words.

> **Try it.** Write the dot product in `alike(a, b)`, and read which passage wins.

```js start places.js
// Each passage with its three numbers: how much it is about food, travel and money.
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A bus ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
];
const question = { name: 'question', says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] };

// The dot product of two lists of three numbers. a[0] is the first number of a, and a[2] its last.
function alike(a, b) {
  return 0;
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

for (const one of [...passages, question]) {
  console.log(`@dot food-and-travel/${one.name} ${one.at[0]} ${one.at[1]}`);
  console.log(`@dot travel-and-money/${one.name} ${one.at[1]} ${one.at[2]}`);
}
console.log(question.says);
const sums = passages.map((one) => round(alike(question.at, one.at)));
passages.forEach((one, i) => console.log(`  ${sums[i].toFixed(2)}  ${one.says}`));
console.log(`@bars alike ${JSON.stringify(sums)}`);
```
```js tests
check('alike([1, 2, 3], [4, 5, 6]) is 4 + 10 + 18', () => alike([1, 2, 3], [4, 5, 6]), 32);
check('the question and the ticket', () => alike([0.1, 0.6, 0.8], [0.1, 0.7, 0.7]), 0.99);
check('the question and the bread', () => alike([0.1, 0.6, 0.8], [0.9, 0.1, 0.1]), 0.23);
check('two lists that share nothing', () => alike([1, 0, 0], [0, 1, 0]), 0);
check('numbers below 0', () => alike([1, -2, 3], [1, 2, -1]), -6);
```
```done
The ticket has the largest dot product, 0.99. The program was never told that a bus has tickets. Whoever wrote the numbers knew, and a real model learns it from the text it has read.
```
```js answer
function alike(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
```

## Numbers from words
The numbers above were written by hand. Even a crude program can make some: count the words of a passage that belong to each subject, and divide by how many it found. A real embedding model is far finer, but it too turns text into a place.

> **Then.** Write `placed(text)`: of the words of `text` in `SUBJECT`, the share that is about food, travel and money, in that order; `[0, 0, 0]` where none is.

```js start placed.js on
// Which subject a word belongs to. Words not here say nothing.
const SUBJECT = {
  bread: 0, baked: 0, soup: 0,
  bus: 1, train: 1, ticket: 1, leaves: 1, late: 1,
  costs: 2, coins: 2, cheap: 2,
};

// `text.toLowerCase().split(/[^a-z]+/)` gives its words, in small letters.
function placed(text) {
  return [0, 0, 0];
}

for (const one of passages) {
  const at = placed(one.says);
  console.log(JSON.stringify(at).padEnd(16), round(alike(question.at, at)).toFixed(2), one.says);
}
```
```js tests
check('two travel words and two of money', () => placed('A bus ticket costs two coins.'), [0, 0.5, 0.5]);
check('all food', () => placed('Bread is baked each morning.'), [1, 0, 0]);
check('a word of each, in their order', () => placed('cheap soup on the bus'), [1 / 3, 1 / 3, 1 / 3]);
check('nothing it knows', () => placed('Hello there.'), [0, 0, 0]);
check('capitals aside', () => placed('BUS'), [0, 1, 0]);
```
```done
Counted, the ticket is still nearest the question. A count knows only the words it was given: "fare" or "price" would say nothing to it. A model that has read a great deal knows they are near "costs".
```
```js answer
// Each passage with its three numbers: how much it is about food, travel and money.
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A bus ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
];
const question = { name: 'question', says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] };

// The dot product of two lists of three numbers. a[0] is the first number of a, and a[2] its last.
function alike(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

for (const one of [...passages, question]) {
  console.log(`@dot food-and-travel/${one.name} ${one.at[0]} ${one.at[1]}`);
  console.log(`@dot travel-and-money/${one.name} ${one.at[1]} ${one.at[2]}`);
}
console.log(question.says);
const sums = passages.map((one) => round(alike(question.at, one.at)));
passages.forEach((one, i) => console.log(`  ${sums[i].toFixed(2)}  ${one.says}`));
console.log(`@bars alike ${JSON.stringify(sums)}`);

const SUBJECT = {
  bread: 0, baked: 0, soup: 0,
  bus: 1, train: 1, ticket: 1, leaves: 1, late: 1,
  costs: 2, coins: 2, cheap: 2,
};

function placed(text) {
  const counts = [0, 0, 0];
  let found = 0;
  for (const word of text.toLowerCase().split(/[^a-z]+/)) {
    if (Object.hasOwn(SUBJECT, word)) {
      counts[SUBJECT[word]] += 1;
      found += 1;
    }
  }
  return found ? counts.map((one) => one / found) : counts;
}

for (const one of passages) {
  const at = placed(one.says);
  console.log(JSON.stringify(at).padEnd(16), round(alike(question.at, at)).toFixed(2), one.says);
}
```

# How near is near
## Which way it points
**Decide, then run.** By the dot product, which passage is most like the question? Run it, then read on.

The dot product has a fault: large numbers win. The last passage says much about food, so its numbers are large.

What matters is which way a list points. So divide the dot product by the **length** of each list. A list's length is the square root of its dot product with itself: `[3, 4, 0]` has length 5.

What is left is the **cosine**: 1 where two lists point the same way, 0 where they share nothing, and below 0 where they point apart. It is the usual measure of nearness.

- The bars: every passage by the dot product, and by the cosine.

**In practice.** Cosine is the measure most often used to compare embeddings. Many embedding models give lists that all have length 1, and then the dot product and the cosine are the same number.

> **Try it.** Make `cosine(a, b)` give the dot product divided by both lengths, and see which passage wins now.

```js start near.js
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A bus ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
  { name: 'bakery', says: 'Loaves, rolls, cakes and pies are baked here.', at: [2.7, 0.3, 0.9] },
];
const question = { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] };

// The dot product, as you wrote it.
function alike(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

// How long a list is: the square root of its dot product with itself.
function lengthOf(a) {
  return Math.sqrt(alike(a, a));
}

// The dot product, divided by the length of each list.
function cosine(a, b) {
  return alike(a, b);
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

function shown(title, measure) {
  const scores = passages.map((one) => round(measure(question.at, one.at)));
  const best = scores.indexOf(Math.max(...scores));
  console.log(`@bars ${title} ${JSON.stringify(scores)} ${best}`);
  console.log(`${title}: ${scores[best].toFixed(2)}  ${passages[best].says}`);
}

console.log(question.says);
shown('by-the-dot-product', alike);
shown('by-the-cosine', cosine);
```
```js tests
check('a list with itself', () => cosine([3, 0, 0], [3, 0, 0]), 1);
check('twice as large, and the same way', () => cosine([1, 2, 2], [2, 4, 4]), 1);
check('two lists that share nothing', () => cosine([1, 0, 0], [0, 5, 0]), 0);
check('cosine([3, 4, 0], [4, 3, 0]) is 24 / (5 * 5)', () => cosine([3, 4, 0], [4, 3, 0]), 0.96);
check('two lists that point apart', () => cosine([2, 0, 0], [-3, 0, 0]), -1);
```
```done
By the dot product the bakery wins, and by the cosine the ticket does. The name is from geometry: it is the cosine of the angle between the two lists. Real embeddings have numbers below 0 too.
```
```js answer
function alike(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function lengthOf(a) {
  return Math.sqrt(alike(a, a));
}

function cosine(a, b) {
  return alike(a, b) / (lengthOf(a) * lengthOf(b));
}
```

## Length one
Divide every list by its own length once, when it is stored, and each has length 1. Then the dot product of two such lists is their cosine: the division is done once, not at every search.

> **Then.** Write `unit(a)`: each number of `a` divided by its length; a list of zeros stays as it is.

```js start unit.js on
// The list pointing the same way as a, with length 1.
function unit(a) {
  return a;
}

console.log(question.says);
shown('by-the-dot-product-of-unit-lists', (a, b) => alike(unit(a), unit(b)));
```
```js tests
check('three, four, nought', () => unit([3, 4, 0]), [0.6, 0.8, 0]);
check('its length is one', () => Math.abs(lengthOf(unit([1, 2, 2])) - 1) < 1e-9);
check('the dot product of two is their cosine', () => Math.abs(alike(unit(question.at), unit(passages[5].at)) - cosine(question.at, passages[5].at)) < 1e-9);
check('zeros stay zeros', () => unit([0, 0, 0]), [0, 0, 0]);
```
```done
The ticket wins again, by a dot product alone. Stores of embeddings keep them so, and many models give lists of length 1 from the start.
```
```js answer
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A bus ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
  { name: 'bakery', says: 'Loaves, rolls, cakes and pies are baked here.', at: [2.7, 0.3, 0.9] },
];
const question = { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] };

// The dot product, as you wrote it.
function alike(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

// How long a list is: the square root of its dot product with itself.
function lengthOf(a) {
  return Math.sqrt(alike(a, a));
}

// The dot product, divided by the length of each list.
function cosine(a, b) {
  return alike(a, b) / (lengthOf(a) * lengthOf(b));
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

function shown(title, measure) {
  const scores = passages.map((one) => round(measure(question.at, one.at)));
  const best = scores.indexOf(Math.max(...scores));
  console.log(`@bars ${title} ${JSON.stringify(scores)} ${best}`);
  console.log(`${title}: ${scores[best].toFixed(2)}  ${passages[best].says}`);
}

console.log(question.says);
shown('by-the-dot-product', alike);
shown('by-the-cosine', cosine);

function unit(a) {
  const length = lengthOf(a);
  return length ? a.map((one) => one / length) : a;
}

console.log(question.says);
shown('by-the-dot-product-of-unit-lists', (a, b) => alike(unit(a), unit(b)));
```

# The nearest passage, by hand
## Search them all
Now the search itself, and this time nothing is given. Go through every passage, and work out its cosine with the question. Keep the one with the highest. It is the **nearest neighbour**, and finding it is what retrieval does.

Work one out on paper first. The question `[0.1, 0.6, 0.8]` and the ticket `[0.1, 0.7, 0.7]` have a dot product of 0.99. Both lengths are close to 1, so their cosine is close to 0.99.

This search looks at every passage. With millions of them that can take too long, so an **index** is built: a way of looking at a small part of them. It is quicker, and now and then it misses the nearest.

- The dots: the passages and the three questions, seen from two sides.

**In practice.** Stores built for embeddings, often called vector databases, keep such an index. They trade a little accuracy for speed: the nearest is usually found, in a small part of the time.

```sim
// The passages by travel and money alone, and a question pointing one way.
// Turn the question, and the nearest by the cosine, the smallest angle, changes.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'angle', kind: 'number', default: 50, range: [0, 90], says: 'Where the question points: 0 is all travel, 90 all money' }],
        measures: [{ name: 'angle' }],
      },
      init: (params) => ({ angle: params.angle, way: 1 }),
      step(state) {
        let angle = state.angle + state.way;
        let way = state.way;
        if (angle >= 90 || angle <= 0) way = -way;
        angle = Math.max(0, Math.min(90, angle));
        return { angle, way };
      },
      measures: (state) => ({ angle: state.angle }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const passages = [['bus', 0.9, 0.2], ['ticket', 0.7, 0.7], ['soup', 0.0, 0.5], ['train', 0.9, 0.1], ['bread', 0.1, 0.1]];
        const scale = Math.min(view.width, view.height) - 80;
        const x0 = 40;
        const y0 = view.height - 40;
        const way = [Math.cos((state.angle * Math.PI) / 180), Math.sin((state.angle * Math.PI) / 180)];
        const cos = (p) => (p[1] * way[0] + p[2] * way[1]) / Math.hypot(p[1], p[2]);
        const best = passages.reduce((a, b) => (cos(b) > cos(a) ? b : a));
        c.strokeStyle = view.look.accent;
        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x0 + way[0] * scale, y0 - way[1] * scale);
        c.stroke();
        c.font = '14px sans-serif';
        for (const p of passages) {
          c.fillStyle = p === best ? view.look.accent : view.look.inks[2];
          c.fillRect(x0 + p[1] * scale - 5, y0 - p[2] * scale - 5, 10, 10);
          c.fillStyle = view.look.ink;
          c.fillText(`${p[0]} ${cos(p).toFixed(2)}`, x0 + p[1] * scale + 8, y0 - p[2] * scale + 4);
        }
        c.fillStyle = view.look.dim;
        c.fillText('travel →', view.width - 90, y0 + 20);
        c.fillText('money ↑', 4, 24);
      },
      says: (state) => `The question points at ${state.angle} degrees.`,
    },
  },
  { title: 'Turning the question', steps: 180, rate: 15 },
);
```

> **Try it.** Write `nearest(at, list)` whole: the dot product, the cosine, and the search.

```js start nearest.js
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A bus ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
];
const questions = [
  { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] },
  { says: 'When is bread ready?', at: [0.9, 0.2, 0.1] },
  { says: 'When is the train late?', at: [0.0, 0.8, 0.1] },
];

// The passage of `list` whose numbers are nearest to `at`, by the cosine.
// Nothing is given this time: write the dot product and the cosine again, and the search.
function nearest(at, list) {
}

for (const one of passages) {
  console.log(`@dot food-and-travel/passages ${one.at[0]} ${one.at[1]}`);
  console.log(`@dot travel-and-money/passages ${one.at[1]} ${one.at[2]}`);
}
for (const one of questions) {
  console.log(`@dot food-and-travel/questions ${one.at[0]} ${one.at[1]}`);
  console.log(`@dot travel-and-money/questions ${one.at[1]} ${one.at[2]}`);
}
for (const one of questions) {
  const found = nearest(one.at, passages);
  console.log(`${one.says}  ->  ${found ? found.says : 'nothing yet'}`);
}
```
```js tests
{
  const list = [{ name: 'a', at: [1, 0, 0] }, { name: 'b', at: [0, 1, 0] }, { name: 'c', at: [0, 0, 1] }];
  check('the first of the list is nearest', () => nearest([0.9, 0.1, 0.2], list)?.name, 'a');
  check('the one in the middle is nearest', () => nearest([0.1, 0.9, 0.2], list)?.name, 'b');
  check('the last of the list is nearest', () => nearest([0.1, 0.2, 0.9], list)?.name, 'c');
  const sized = [{ name: 'large', at: [9, 1, 0] }, { name: 'the same way', at: [0.1, 0.1, 0] }];
  check('a large list is no nearer for being large', () => nearest([1, 1, 0], sized)?.name, 'the same way');
  const apart = [{ name: 'apart', at: [-5, -5, 0] }, { name: 'aside', at: [0, 0, 1] }];
  check('one that points apart is the farthest', () => nearest([1, 1, 0], apart)?.name, 'aside');
  check('it gives back the passage itself', () => nearest([1, 0, 0], list), { name: 'a', at: [1, 0, 0] });
}
```
```done
Three questions, and each found its passage. You wrote the whole search. What follows is what to search in, and what to do with what is found.
```
```js answer
function alike(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cosine(a, b) {
  return alike(a, b) / Math.sqrt(alike(a, a) * alike(b, b));
}

function nearest(at, list) {
  let best = list[0];
  for (const one of list) {
    if (cosine(at, one.at) > cosine(at, best.at)) best = one;
  }
  return best;
}
```

<!-- cell -->

Nearness by the cosine is an angle: the passage that points most the way the question does wins, however far out it lies. The next part asks what to search in, since a whole handbook points nowhere in particular.
