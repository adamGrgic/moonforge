workspace: retrieval | Retrieval
project: ret1 | 1 · Text as places

# A passage as a few numbers
**Retrieval** is finding, among many passages of text, the one that answers a question.

A program cannot compare meanings, only numbers. So each passage is given a short list of numbers, its **embedding**, also called a **vector**. Passages that mean alike get lists that are alike: each has a place, and near places are near meanings.

Here the lists are written by hand: how much a passage is about food, travel and money. A real **embedding model**, a program that has read much text, makes hundreds of numbers, and nobody names what each means.

- The dots: the passages and the question, seen from two sides.

How alike are two lists? Multiply them place by place, and add: `a[0] * b[0] + a[1] * b[1] + a[2] * b[2]`.

> **Try it.** Write that sum in `alike(a, b)`, and read which passage is most like the question.

```javascript start places.js
// Each passage with its three numbers: how much it is about food, travel and money.
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
];
const question = { name: 'question', says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] };

// How alike two lists are: multiply them place by place, and add.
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
```javascript tests
{
  const show = (one) => (typeof one === 'number' ? String(one) : JSON.stringify(one) ?? String(one));
  const same = (got, want) => (typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) < 1e-6 : show(got) === show(want));
  const check = (says, f, want) => {
    let line;
    try {
      const got = f();
      line = same(got, want) ? `@ok ${says}` : `@no ${says}. It gave ${show(got)}, and should give ${show(want)}`;
    } catch (wrong) {
      line = `@no ${says}: ${wrong}`;
    }
    console.log(line.replace(/\s+/g, ' ').slice(0, 400));
  };
  check('alike([1, 2, 3], [4, 5, 6]) is 4 + 10 + 18', () => alike([1, 2, 3], [4, 5, 6]), 32);
  check('the question and the ticket', () => alike([0.1, 0.6, 0.8], [0.1, 0.7, 0.7]), 0.99);
  check('the question and the bread', () => alike([0.1, 0.6, 0.8], [0.9, 0.1, 0.1]), 0.23);
  check('two lists that share nothing', () => alike([1, 0, 0], [0, 1, 0]), 0);
}
```
```done
The ticket has the largest sum, 0.99. Nothing told the program that a bus has tickets: their places are near.
```
```javascript answer
function alike(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
```

# How near is near
The sum has a fault: large numbers win. The last passage here says much about food, so its numbers are large. Its sum with the question is the largest of all, and it says nothing of a bus.

What matters is which way a list points, and not how large it is. So the sum is divided by the **length** of each list. A list's length is the square root of its sum with itself: `[3, 4]` has length 5.

What is left is the **cosine**. It is 1 where two lists point the same way, however large they are, and 0 where they share nothing. It is the usual measure of how near two embeddings are.

- The bars: every passage by the sum, and by the cosine.

> **Try it.** Make `cosine(a, b)` give the sum divided by both lengths, and see which passage wins now.

```javascript start near.js
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
  { name: 'bakery', says: 'Loaves, rolls, cakes and pies are baked here.', at: [2.7, 0.3, 0.9] },
];
const question = { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] };

function alike(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

// How long a list is: the square root of its sum with itself.
function lengthOf(a) {
  return Math.sqrt(alike(a, a));
}

// The sum, divided by the length of each list.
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
shown('by-the-sum', alike);
shown('by-the-cosine', cosine);
```
```javascript tests
{
  const show = (one) => (typeof one === 'number' ? String(one) : JSON.stringify(one) ?? String(one));
  const same = (got, want) => (typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) < 1e-6 : show(got) === show(want));
  const check = (says, f, want) => {
    let line;
    try {
      const got = f();
      line = same(got, want) ? `@ok ${says}` : `@no ${says}. It gave ${show(got)}, and should give ${show(want)}`;
    } catch (wrong) {
      line = `@no ${says}: ${wrong}`;
    }
    console.log(line.replace(/\s+/g, ' ').slice(0, 400));
  };
  check('a list with itself', () => cosine([3, 0, 0], [3, 0, 0]), 1);
  check('twice as large, and the same way', () => cosine([1, 2, 2], [2, 4, 4]), 1);
  check('two lists that share nothing', () => cosine([1, 0, 0], [0, 5, 0]), 0);
  check('cosine([3, 4, 0], [4, 3, 0]) is 24 / (5 * 5)', () => cosine([3, 4, 0], [4, 3, 0]), 0.96);
}
```
```done
By the sum the bakery wins, and by the cosine the ticket does. The cosine asks which way a list points, and not how large it is.
```
```javascript answer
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

# The nearest passage, by hand
Now the search itself. Go through every passage, and work out its cosine with the question. Keep the one with the highest. It is the **nearest neighbour**, and finding it is what retrieval does.

Work one out on paper first. The question is `[0.1, 0.6, 0.8]` and the ticket is `[0.1, 0.7, 0.7]`. Their sum is 0.01 + 0.42 + 0.56 = 0.99. Both lengths are close to 1, so the cosine is close to 0.99.

A real collection has millions of passages. Comparing every one takes too long, so an **index** is built: a way of finding the near places without looking at them all. What it looks for is the same.

- The bars: the cosine of each passage with the first question.

> **Try it.** Finish the loop in `nearest`: keep `one` as the best where its cosine is higher than the best's.

```javascript start nearest.js
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
];
const questions = [
  { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] },
  { says: 'When is bread ready?', at: [0.9, 0.2, 0.1] },
  { says: 'Is the train on time?', at: [0.0, 0.8, 0.1] },
];

function cosine(a, b) {
  const sum = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return sum(a, b) / Math.sqrt(sum(a, a) * sum(b, b));
}

// The passage of a list whose place is nearest to `at`.
function nearest(at, list) {
  let best = list[0];
  for (const one of list) {
    // Keep `one` as the best where its cosine with `at` is higher than the best's.
  }
  return best;
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

const scores = passages.map((one) => round(cosine(questions[0].at, one.at)));
console.log(`@bars cosine ${JSON.stringify(scores)} ${scores.indexOf(Math.max(...scores))}`);
for (const one of questions) {
  console.log(`${one.says}  ->  ${nearest(one.at, passages).says}`);
}
```
```javascript tests
{
  const show = (one) => (typeof one === 'number' ? String(one) : JSON.stringify(one) ?? String(one));
  const same = (got, want) => (typeof want === 'number' ? typeof got === 'number' && Math.abs(got - want) < 1e-6 : show(got) === show(want));
  const check = (says, f, want) => {
    let line;
    try {
      const got = f();
      line = same(got, want) ? `@ok ${says}` : `@no ${says}. It gave ${show(got)}, and should give ${show(want)}`;
    } catch (wrong) {
      line = `@no ${says}: ${wrong}`;
    }
    console.log(line.replace(/\s+/g, ' ').slice(0, 400));
  };
  const list = [{ name: 'a', at: [1, 0, 0] }, { name: 'b', at: [0, 1, 0] }, { name: 'c', at: [0, 0, 1] }];
  check('the first of the list is nearest', () => nearest([0.9, 0.1, 0.2], list)?.name, 'a');
  check('the one in the middle is nearest', () => nearest([0.1, 0.9, 0.2], list)?.name, 'b');
  check('the last of the list is nearest', () => nearest([0.1, 0.2, 0.9], list)?.name, 'c');
  const sized = [{ name: 'large', at: [9, 1, 0] }, { name: 'the same way', at: [0.1, 0.1, 0] }];
  check('a large list is no nearer for being large', () => nearest([1, 1, 0], sized)?.name, 'the same way');
}
```
```done
Three questions, and each found its passage. That loop is the whole search. What follows is what to search in, and what to do with what is found.
```
```javascript answer
function cosine(a, b) {
  const sum = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return sum(a, b) / Math.sqrt(sum(a, a) * sum(b, b));
}

function nearest(at, list) {
  let best = list[0];
  for (const one of list) {
    if (cosine(at, one.at) > cosine(at, best.at)) best = one;
  }
  return best;
}
```
