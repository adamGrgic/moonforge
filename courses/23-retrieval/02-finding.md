workspace: retrieval | Retrieval
project: ret2 | 2 · Finding it

# Cut into chunks
A whole handbook has one place too, and a poor one: the middle of everything it says. A question about the bus is not near it, though the answer is inside.

So a long text is cut into **chunks**, pieces of a few sentences, each with a list of its own. A small chunk has a sharp place. Too small, and it says too little to answer with. Too large, and it is a blur again.

Here a chunk's list is the **mean** of its sentences' lists: their sum, divided by how many there are. A real model reads the chunk whole.

- The line: how near the nearest chunk is, for chunks of 1 to 6 sentences.

> **Try it.** Write `chunks(list, size)`: pieces of `size` in order, where `list.slice(at, at + size)` is the piece that begins at `at`.

```javascript start chunks.js
// A handbook, sentence by sentence, each with its three numbers: food, travel and money.
const handbook = [
  { says: 'The bakery opens at six.', at: [0.8, 0.1, 0.1] },
  { says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { says: 'A ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { says: 'The market sells fruit.', at: [0.7, 0.1, 0.4] },
];
const question = { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8] };

// A list cut into pieces of `size`, in order. The last piece may be shorter.
function chunks(list, size) {
  const pieces = [];
  pieces.push(list); // The whole list as one piece. Push a piece for each `size` of it.
  return pieces;
}

function cosine(a, b) {
  const sum = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return sum(a, b) / Math.sqrt(sum(a, a) * sum(b, b));
}

// What stands in for a model: a chunk's list is the mean of its sentences' lists.
function placeOf(chunk) {
  const mean = [0, 0, 0];
  for (const one of chunk) {
    for (let i = 0; i < 3; i += 1) mean[i] += one.at[i] / chunk.length;
  }
  return mean;
}

// The chunk nearest to the question, where the handbook is cut into chunks of `size`.
function nearestChunk(size) {
  let best = { score: -1, says: '' };
  for (const chunk of chunks(handbook, size)) {
    const score = cosine(question.at, placeOf(chunk));
    if (score > best.score) best = { score, says: chunk.map((one) => one.says).join(' ') };
  }
  return best;
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

console.log(question.says);
for (let size = 1; size <= handbook.length; size += 1) {
  const best = nearestChunk(size);
  console.log(`@line nearest-chunk ${size} ${round(best.score)}`);
  console.log(`chunks of ${size}: ${round(best.score).toFixed(2)}  ${best.says}`);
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
  check('six in twos', () => chunks([1, 2, 3, 4, 5, 6], 2), [[1, 2], [3, 4], [5, 6]]);
  check('five in twos, and the last is shorter', () => chunks([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  check('one at a time', () => chunks(['a', 'b', 'c'], 1), [['a'], ['b'], ['c']]);
  check('a size larger than the list', () => chunks([1, 2, 3], 5), [[1, 2, 3]]);
  check('the list itself is left as it was', () => { const list = [1, 2, 3]; chunks(list, 2); return list; }, [1, 2, 3]);
}
```
```done
One sentence alone is nearest, and the chunk of two holds the bus and its price together. The handbook as one chunk is the farthest of all.
```
```javascript answer
function chunks(list, size) {
  const pieces = [];
  for (let at = 0; at < list.length; at += size) {
    pieces.push(list.slice(at, at + size));
  }
  return pieces;
}
```

# Rank what was found
The nearest passage is not always the one with the answer. The second or the third may be. So nothing is thrown away yet. Every passage gets its **score**, the cosine with the question, and they are put in order, the highest first. That order is a **ranking**.

A list is sorted by a rule for two of its things. In JavaScript, `scored.sort((a, b) => b.score - a.score)` puts `b` before `a` where its score is the larger, so the highest comes out on top.

Look at the second place, once it is sorted. The bus and the train are both about travel, and their scores are close. A ranking shows how close a call was, which the nearest alone does not.

- The bars: the scores, in their order.

> **Try it.** Sort `scored` in `rank`, the highest score first.

```javascript start rank.js
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
];
const question = { says: 'When does the bus go?', at: [0.1, 0.9, 0.3] };

function cosine(a, b) {
  const sum = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return sum(a, b) / Math.sqrt(sum(a, a) * sum(b, b));
}

// Every passage of a list with its score, the highest first.
function rank(at, list) {
  const scored = [];
  for (const one of list) {
    scored.push({ name: one.name, says: one.says, score: cosine(at, one.at) });
  }
  // Sort `scored` here, the highest score first.
  return scored;
}

// A number to two places, for printing.
const round = (n) => Math.round(n * 100) / 100 || 0;

const ranked = rank(question.at, passages);
console.log(question.says);
ranked.forEach((one, i) => console.log(`${i + 1}. ${round(one.score).toFixed(2)}  ${one.says}`));
console.log(`@bars score ${JSON.stringify(ranked.map((one) => round(one.score)))}`);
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
  const list = [{ name: 'a', says: '', at: [1, 0, 0] }, { name: 'b', says: '', at: [0, 1, 0] }, { name: 'c', says: '', at: [0, 0, 1] }];
  const names = (at) => rank(at, list).map((one) => one.name);
  check('the highest score first', () => names([0.2, 0.9, 0.5]), ['b', 'c', 'a']);
  check('another question, another order', () => names([0.3, 0.2, 0.9]), ['c', 'a', 'b']);
  check('a list that is in order already', () => names([0.9, 0.5, 0.1]), ['a', 'b', 'c']);
  check('each keeps its score', () => rank([1, 0, 0], list)[0].score, 1);
  check('none is lost', () => rank([1, 1, 1], list).length, 3);
}
```
```done
The bus is first, and the train close behind it. The whole order is kept: the next step chooses from it.
```
```javascript answer
function cosine(a, b) {
  const sum = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return sum(a, b) / Math.sqrt(sum(a, a) * sum(b, b));
}

function rank(at, list) {
  const scored = [];
  for (const one of list) {
    scored.push({ name: one.name, says: one.says, score: cosine(at, one.at) });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored;
}
```

# How many to bring back
Only the first few of a ranking are kept: the top **k**, where k is a number you choose.

With k = 1 the answer is often missed. Here a question about cheap food lands nearer to the fruit and the bread than to the soup, which answers it. With a large k the answer is nearly always there, and so is much that has nothing to do with the question. All of it has to be read, which takes time and can mislead.

So k is tried out. Each question here comes with the name of the passage that answers it.

- The lines: for each k, how many answers are among the first k, and how many passages are read.

> **Try it.** Make `among(ranked, right, k)` true where one of the first k is named `right`: `ranked.slice(0, k)` is the first k.

```javascript start many.js
const passages = [
  { name: 'bread', says: 'Bread is baked each morning.', at: [0.9, 0.1, 0.1] },
  { name: 'bus', says: 'The bus leaves at eight.', at: [0.1, 0.9, 0.2] },
  { name: 'ticket', says: 'A ticket costs two coins.', at: [0.1, 0.7, 0.7] },
  { name: 'soup', says: 'Soup is cheap on Mondays.', at: [0.8, 0.0, 0.5] },
  { name: 'train', says: 'The train is late in snow.', at: [0.0, 0.9, 0.1] },
  { name: 'fruit', says: 'The market sells fruit.', at: [0.7, 0.1, 0.4] },
];
// Each question, with the name of the passage that answers it.
const questions = [
  { says: 'What does the bus cost?', at: [0.1, 0.6, 0.8], right: 'ticket' },
  { says: 'When is bread ready?', at: [0.9, 0.2, 0.1], right: 'bread' },
  { says: 'When does the bus go?', at: [0.05, 0.9, 0.1], right: 'bus' },
  { says: 'What is cheap to eat?', at: [0.9, 0.1, 0.3], right: 'soup' },
];

function cosine(a, b) {
  const sum = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  return sum(a, b) / Math.sqrt(sum(a, a) * sum(b, b));
}

function rank(at, list) {
  const scored = list.map((one) => ({ name: one.name, score: cosine(at, one.at) }));
  return scored.sort((a, b) => b.score - a.score);
}

// Whether one of the first k of a ranking is the passage named `right`.
function among(ranked, right, k) {
  return ranked[0].name === right;
}

for (const one of questions) {
  const order = rank(one.at, passages).map((each) => each.name).join(', ');
  console.log(`${one.says} Answered by ${one.right}. Ranked: ${order}`);
}
for (let k = 1; k <= passages.length; k += 1) {
  const found = questions.filter((one) => among(rank(one.at, passages), one.right, k)).length;
  const read = k * questions.length;
  console.log(`@line answers-found ${k} ${found}`);
  console.log(`@line passages-read ${k} ${read}`);
  console.log(`k = ${k}: ${found} of ${questions.length} answers found, ${read} passages read`);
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
  const ranked = [{ name: 'a' }, { name: 'b' }, { name: 'c' }];
  check('the first is among the first 1', () => among(ranked, 'a', 1), true);
  check('the second is not among the first 1', () => among(ranked, 'b', 1), false);
  check('the second is among the first 2', () => among(ranked, 'b', 2), true);
  check('and so is the first', () => among(ranked, 'a', 2), true);
  check('the third is not among the first 2', () => among(ranked, 'c', 2), false);
  check('the third is among the first 3', () => among(ranked, 'c', 3), true);
  check('one that is not there at all', () => among(ranked, 'd', 3), false);
  check('a k larger than the ranking', () => among(ranked, 'c', 9), true);
}
```
```done
With k = 1 two of the four answers are found, and with k = 3 all of them. After that a larger k only adds reading.
```
```javascript answer
function among(ranked, right, k) {
  return ranked.slice(0, k).some((one) => one.name === right);
}
```
