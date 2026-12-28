workspace: linalg | Linear algebra
project: la0 | Introduction

# What linear algebra is
<!-- read: la0-what -->
A point on a screen is two numbers: how far right, and how far up. A drawing is a long list of such points.

**Linear algebra** is about lists of numbers, and about small tables of numbers that move a whole list at once.

Here is a rocket, and a table of four numbers called a, b, c and d. Every point of the rocket goes through the same four. Move one of them, and the whole rocket leans, grows, turns over or falls flat.

```sim gadget
// A small rocket, and a table of four numbers, a and b over c and d, that moves every point of it at once.
// Move one number and the rocket leans, grows, turns over or falls flat. The faint outline is where it was. The presets are
// a turn, a mirror, a lean and a flat one, and the table shows their numbers as they change.
const wide = (y) => 0.36 * Math.sqrt(Math.max(0, 1 - ((y + 0.1) / 1.05) ** 2));
const tube = (from, to) => {
  const ys = Array.from({ length: 13 }, (_, i) => from + ((to - from) * i) / 12);
  return [...ys.map((y) => [wide(y), y]), ...ys.reverse().map((y) => [-wide(y), y])];
};
const round = (x, y, r, squash = 1) => Array.from({ length: 16 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 8), y + r * squash * Math.sin((i * Math.PI) / 8)]);
const smile = Array.from({ length: 9 }, (_, i) => -2.7 + i * 0.285);
const BODY = tube(-0.6, 0.95);
const rocket = (t) => [
  { hue: 'orange', at: [[-0.2, -0.58], [-0.13, -0.85], [0, -1.05 - 0.16 * Math.sin(t * 1.9)], [0.13, -0.85], [0.2, -0.58]] },
  { hue: 1, at: [[-0.3, -0.15], [-0.64, -0.82], [-0.27, -0.6]] },
  { hue: 1, at: [[0.3, -0.15], [0.64, -0.82], [0.27, -0.6]] },
  { hue: 'orange', at: [[0.3, 0.42], [0.8, 0.27 + 0.05 * Math.sin(t * 0.7)], [0.33, 0.1]] },
  { hue: 0, at: BODY },
  { hue: 'red', at: tube(0.5, 0.95) },
  { hue: 'ground', at: round(0, 0.13, 0.23) },
  { hue: 'ink', at: round(-0.08, 0.17, 0.035, t % 50 > 45 ? 0.15 : 1.3) },
  { hue: 'ink', at: round(0.08, 0.17, 0.035, t % 50 > 45 ? 0.15 : 1.3) },
  { hue: 'ink', at: [...smile.map((a) => [0.12 * Math.cos(a), 0.1 + 0.1 * Math.sin(a)]), ...[...smile].reverse().map((a) => [0.12 * Math.cos(a), 0.1 + 0.07 * Math.sin(a)])] },
];
const POINTS = rocket(0).reduce((sum, one) => sum + one.at.length, 0);
const OWN = 'my own numbers';
const ease = (x) => x * x * (3 - 2 * x);
// All of a preset at first, then home, and out again.
const swing = (t) => {
  const at = t % 110;
  return at < 20 ? 1 : at < 50 ? 1 - ease((at - 20) / 30) : at < 60 ? 0 : at < 90 ? ease((at - 60) / 30) : 1;
};
const tableOf = ({ move, own, t }) => {
  if (move === 'turn') {
    const angle = ((30 + 3 * t) * Math.PI) / 180;
    return [Math.cos(angle), -Math.sin(angle), Math.sin(angle), Math.cos(angle)];
  }
  if (move === 'mirror') return [1 - 2 * swing(t), 0, 0, 1];
  if (move === 'lean') return [1, Math.cos(t * 0.09), 0, 1];
  if (move === 'flat') return [0.8, 0.4, 0.4, 0.2].map((end, i) => [1, 0, 0, 1][i] * (1 - swing(t)) + end * swing(t));
  return own;
};
const sizeOf = ([a, b, c, d]) => a * d - b * c;
const says = (state) => {
  const table = tableOf(state);
  const size = sizeOf(table);
  if (table.every((one) => Math.abs(one) < 0.005)) return 'All of it is in one spot.';
  if (Math.abs(size) < 0.005) return 'Flat: all of it is on one line.';
  if (size < 0) return 'Turned over: look at its flag.';
  return `Four numbers move all ${POINTS} points.`;
};
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'move', kind: 'choice', default: OWN, options: [OWN, 'turn', 'mirror', 'lean', 'flat'], says: 'Your four numbers, or a table that is ready made' },
          { name: 'a', kind: 'number', default: 1, range: [-2, 2, 0.1], says: 'Wider or narrower; below 0 it is turned over' },
          { name: 'b', kind: 'number', default: 0.4, range: [-2, 2, 0.1], says: 'Leans it to the side' },
          { name: 'c', kind: 'number', default: 0, range: [-2, 2, 0.1], says: 'Pushes one side up' },
          { name: 'd', kind: 'number', default: 1, range: [-2, 2, 0.1], says: 'Taller or shorter; below 0 it is on its head' },
        ],
        measures: [{ name: 'size' }],
      },
      init: ({ move, a, b, c, d }) => ({ t: 0, move, own: [a, b, c, d], x: 0, y: 0 }),
      step: (state) => {
        const [, b, , d] = tableOf(state);
        return { ...state, t: state.t + 1, x: state.x + b * 0.05, y: state.y + d * 0.05 };
      },
      measures: (state) => ({ size: sizeOf(tableOf(state)) }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const { width: W, height: H, look } = view;
        const table = tableOf(state);
        const unit = H * 0.29;
        const [ox, oy] = [W >= 480 ? W * 0.58 : W / 2, H * 0.53];
        const at = ([x, y]) => [ox + (table[0] * x + table[1] * y) * unit, oy - (table[2] * x + table[3] * y) * unit];
        const trace = (points, to) => {
          c.beginPath();
          points.forEach((one, i) => (i ? c.lineTo(...to(one)) : c.moveTo(...to(one))));
          c.closePath();
        };
        // The stars go by the way the rocket points.
        c.lineWidth = 1.5;
        c.strokeStyle = look.faint;
        for (let i = 0; i < 46; i += 1) {
          const deep = 0.35 + ((i * 7) % 10) / 12;
          const wrap = (v) => ((v % 1) + 1) % 1;
          const x = wrap(i * 0.618 - (state.x * deep * unit) / W) * W;
          const y = wrap(i * 0.3719 + (state.y * deep * unit) / H) * H;
          c.globalAlpha = 0.25 + deep * 0.4;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x - table[1] * 9 * deep - 1, y + table[3] * 9 * deep + 1);
          c.stroke();
        }
        c.globalAlpha = 0.5;
        c.strokeStyle = look.dim;
        c.lineWidth = 1;
        trace(BODY, ([x, y]) => [ox + x * unit, oy - y * unit]);
        c.stroke();
        c.globalAlpha = 1;
        const hue = (one) => (typeof one === 'number' ? look.inks[one] : (look.tints[one] ?? look[one]));
        for (const part of rocket(state.t)) {
          trace(part.at, at);
          c.fillStyle = c.strokeStyle = hue(part.hue);
          c.fill();
          c.stroke();
        }
        const waits = state.move !== OWN;
        c.fillStyle = look.ground;
        c.globalAlpha = 0.8;
        c.fillRect(6, 6, 168, 50);
        c.fillRect(6, H - (waits ? 46 : 28), Math.min(W - 12, 262), waits ? 40 : 22);
        c.globalAlpha = 1;
        c.font = '600 14px sans-serif';
        table.forEach((one, i) => {
          c.fillStyle = look.inks[i % 2];
          const said = one.toFixed(waits ? 2 : 1).replace(/^-(0\.0+)$/, '$1').replace('-', '−');
          c.fillText(`${'abcd'[i]} ${said}`, 18 + (i % 2) * 76, 26 + (i > 1 ? 22 : 0));
        });
        c.strokeStyle = look.dim;
        c.lineWidth = 1.5;
        for (const [x, way] of [[9, 5], [171, -5]]) {
          c.beginPath();
          c.moveTo(x + way, 9);
          c.lineTo(x, 9);
          c.lineTo(x, 54);
          c.lineTo(x + way, 54);
          c.stroke();
        }
        c.font = '13px sans-serif';
        c.fillStyle = look.ink;
        c.fillText(says(state), 12, H - (waits ? 30 : 12));
        c.fillStyle = look.dim;
        if (waits) c.fillText('Choose my own numbers to move it.', 12, H - 12);
      },
      says,
    },
  },
  { title: 'Move a picture', steps: 600, rate: 20 },
);
```

<!-- cell -->

## How four numbers do it

Say a point is x to the right and y up. The table sends it to a new place:

- to the right by a times x, and b times y more
- up by c times x, and d times y more

That is all it does: it multiplies and it adds, the same for every point.

A list of numbers is called a **vector**, and a table of them a **matrix**. Neither has to be small. A colour is a list, and so is a word in a language model. A longer list needs a larger table, and the rule stays the same.

So linear algebra is good for anything that can be written as lists: pictures, solids, puzzles with several unknowns, and programs that learn from data. The next pages have some to play with.

# Where it came from
<!-- read: la0-history -->
When did linear algebra become a thing? Its puzzles are over 2,000 years old. The subject took its present shape much later, between about 1840 and 1890.

| When | What happened |
|---|---|
| About 300 BC | A clay tablet in Babylon sets a puzzle. Two fields are 1,800 square yards together. One yields 2/3 of a bushel a square yard, the other 1/2, and together 1,100 bushels. (They are 1,200 and 600 square yards.) |
| About 2,000 years ago | *The Nine Chapters on the Mathematical Art*, in China, solves the grain puzzle below on a counting board. |
| 1683 and 1693 | Seki in Japan, and Leibniz in Germany in a letter, each come to what we call determinants: one number worked out from a square table. |
| Early 1800s | Gauss works out the path of the asteroid Pallas from observations of 1803 to 1809: six equations with six unknowns, solved by elimination. |
| 1844 | Grassmann writes of space with any number of directions. Few read it. |
| 1850 | Sylvester first uses the word *matrix*, for "an oblong arrangement of terms". |
| 1858 | Cayley's memoir treats matrices as things to calculate with. |
| 1888 | Peano writes down the rules of a vector space: what has to hold where things are added and scaled as arrows are. |
| From the 1940s | Electronic computers do the elimination, and keep only so many digits. |

<!-- cell -->

## The grain puzzle

Grain is tied in bundles of three grades: A, B and C.

- 3 of A, 2 of B and 1 of C make 39 measures.
- 2 of A, 3 of B and 1 of C make 34.
- 1 of A, 2 of B and 3 of C make 26.

How much grain is in one bundle of each? Slide A, B and C, and three scales tip. Or choose *the counting board*, and watch it found with no guessing.

The board takes one line of numbers from another until a single unknown is left. That is called **elimination** today. In the *Nine Chapters* each line is a column, and columns are taken from columns. Here we write the same as rows.

```sim gadget
// Bundles of three grades of grain, A, B and C. 3, 2 and 1 of them make 39 measures; 2, 3 and 1 make 34; 1, 2 and 3 make 26.
// What does one bundle of each yield? Move A, B and C until all three scales are level, or choose the counting board and
// watch rows taken from rows find it.
const ROWS = [[3, 2, 1, 39], [2, 3, 1, 34], [1, 2, 3, 26]];
const PLAN = [['times', 1, 3], ['take', 1, 0], ['take', 1, 0], ['times', 2, 3], ['take', 2, 0], ['times', 2, 5], ['take', 2, 1], ['take', 2, 1], ['take', 2, 1], ['take', 2, 1]];
const BOARDS = PLAN.reduce((all, [how, row, by]) => {
  const was = all[all.length - 1];
  return [...all, was.map((one, i) => (i !== row ? one : one.map((v, k) => (how === 'times' ? v * by : v - was[by][k]))))];
}, [ROWS]);
const LAST = BOARDS[BOARDS.length - 1];
const third = LAST[2][3] / LAST[2][2];
const second = (LAST[1][3] - LAST[1][2] * third) / LAST[1][1];
const ANSWER = [(LAST[0][3] - LAST[0][1] * second - LAST[0][2] * third) / LAST[0][0], second, third];
const said = (v) => `${Math.floor(v) || (v % 1 ? '' : 0)}${['', '¼', '½', '¾'][Math.round((v % 1) * 4)]}`;
const [WAIT, EACH, FIND] = [8, 20, 36];
const DONE = WAIT + PLAN.length * EACH;
const madeBy = (guess) => ROWS.map((row) => row[0] * guess[0] + row[1] * guess[1] + row[2] * guess[2]);
const levelOf = (guess) => madeBy(guess).filter((one, i) => one === ROWS[i][3]).length;
const hues = (look) => [look.tints.orange, look.tints.green, look.inks[0]];
const bundle = (c, x, y, tall, hue, tie) => {
  c.fillStyle = hue;
  c.beginPath();
  [[-0.26, 0], [-0.14, -0.38], [-0.36, -0.82], [-0.3, -1], [-0.16, -0.9], [0, -1.1], [0.16, -0.9], [0.3, -1], [0.36, -0.82], [0.14, -0.38], [0.26, 0]].forEach(([u, v], i) => (i ? c.lineTo(x + u * tall, y + v * tall) : c.moveTo(x + u * tall, y + v * tall)));
  c.closePath();
  c.fill();
  c.fillStyle = tie;
  c.fillRect(x - 0.15 * tall, y - 0.41 * tall, 0.3 * tall, Math.max(0.8, tall * 0.06));
};
// Writes words, and notes the room they take, which the confetti stays out of.
const writer = (c) => {
  const rooms = [];
  const put = (text, x, y) => {
    c.fillText(text, x, y);
    const long = c.measureText(text).width;
    const left = x - (c.textAlign === 'center' ? long / 2 : 0);
    rooms.push([left - 6, y - 19, left + long + 6, y + 9]);
  };
  return { put, rooms };
};
const strewn = (n) => Math.abs((Math.sin(n * 12.9898) * 43758.5453) % 1);
// Confetti for three seconds, `t` steps after it was found.
const RAINS = 60;
const rain = (c, t, W, H, look, rooms) => {
  if (t < 0 || t >= RAINS) return;
  for (let i = 0; i < 80; i += 1) {
    const x = strewn(i + 1) * W + 5 * Math.sin(t * 0.2 + i);
    const y = (strewn(i + 101) * H + t * (2 + 3 * strewn(i + 201))) % H;
    if (rooms.some(([left, top, right, foot]) => x > left && x < right && y > top && y < foot)) continue;
    c.fillStyle = hues(look)[i % 3];
    c.beginPath();
    c.arc(x, y, 2.2, 0, 7);
    c.fill();
  }
};
// The three scales, which somebody levels by hand.
const scales = (c, { t, guess }, { width: W, height: H, look }) => {
  const { put, rooms } = writer(c);
  const made = madeBy(guess);
  const level = levelOf(guess);
  const cell = W / 3;
  const s = Math.min(1.45, cell / 100);
  const arm = Math.min(cell * 0.29, 62);
  const top = Math.max(62, H * 0.5 - 40 * s);
  ROWS.forEach((row, i) => {
    const x = cell * (i + 0.5);
    const off = made[i] - row[3];
    const lean = off ? Math.sign(off) * Math.max(0.07, Math.min(0.42, Math.abs(off) / 28)) + 0.04 * Math.sin(t * 0.35 + i) : 0;
    const foot = top + 76 * s;
    const ends = [-1, 1].map((way) => [x + way * arm * Math.cos(lean), top - way * arm * Math.sin(lean)]);
    c.lineCap = 'round';
    c.strokeStyle = off ? look.dim : look.tints.green;
    c.lineWidth = off ? 3 : 3.6 + 0.8 * Math.sin(t * 0.25);
    c.beginPath();
    c.moveTo(x, top);
    c.lineTo(x, foot);
    c.moveTo(x - 11 * s, foot);
    c.lineTo(x + 11 * s, foot);
    c.moveTo(...ends[0]);
    c.lineTo(...ends[1]);
    c.stroke();
    const pan = 15 * s;
    c.lineWidth = 1;
    for (const [px, py] of ends) {
      c.beginPath();
      c.moveTo(px - pan, py + 44 * s);
      c.lineTo(px, py);
      c.lineTo(px + pan, py + 44 * s);
      c.stroke();
    }
    c.lineWidth = 3;
    for (const [px, py] of ends) {
      c.beginPath();
      c.moveTo(px - pan, py + 44 * s);
      c.lineTo(px + pan, py + 44 * s);
      c.stroke();
    }
    // Its bundles, piled three, two and one.
    const kinds = row.slice(0, 3).flatMap((many, kind) => Array(many).fill(kind));
    [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 2]].forEach(([across, up], n) => bundle(c, ends[0][0] + across * 9.5 * s, ends[0][1] + 42 * s - up * 11 * s, 12.5 * s, hues(look)[kinds[n]], look.ground));
    const [px, py] = ends[1];
    c.fillStyle = look.dim;
    c.fillRect(px - 12 * s, py + 22 * s, 24 * s, 20 * s);
    c.fillStyle = look.ground;
    c.textAlign = 'center';
    c.font = '600 13px sans-serif';
    put(String(row[3]), px, py + 32 * s + 5);
    c.fillStyle = look.dim;
    c.font = '12px sans-serif';
    put(`${row[0]}A ${row[1]}B ${row[2]}C`, x, H - 54);
    c.fillStyle = off ? look.ink : look.tints.green;
    c.font = '600 13px sans-serif';
    put(off ? `${said(made[i])} of ${row[3]}` : `${row[3]}, level`, x, H - 37);
  });
  c.textAlign = 'left';
  c.font = '13px sans-serif';
  c.fillStyle = look.ink;
  put(level === 3 ? 'You found it.' : 'Make all three scales level.', 12, 22);
  put(level === 3 ? `One A is ${said(guess[0])}, B ${said(guess[1])}, C ${said(guess[2])}.` : `Level: ${level} of 3. Move A, B and C.`, 12, H - 12);
  if (level === 3) rain(c, t, W, H, look, rooms);
};
// The counting board, which finds it row by row.
const counted = (c, { t }, { width: W, height: H, look }) => {
  const { put, rooms } = writer(c);
  const now = Math.floor((t - WAIT) / EACH);
  const part = now < 0 ? 0 : ((t - WAIT) % EACH) / EACH;
  const doing = PLAN[now];
  const landed = part >= 0.55;
  const board = BOARDS[Math.max(0, Math.min(PLAN.length, now + (landed ? 1 : 0)))];
  const found = t < DONE ? -1 : Math.floor((t - DONE) / FIND);
  const room = Math.min(W, 470);
  const left = (W - room) / 2;
  const column = (room - 58) / 4;
  const xs = [0, 1, 2, 3].map((k) => left + 52 + column * (k + 0.5));
  const line = (row) => 74 + row * 32;
  const band = (y, hue, alpha, grow = 0) => {
    c.globalAlpha = alpha;
    c.fillStyle = hue;
    c.fillRect(left + 6 - grow, y - 21 - grow, room - 12 + 2 * grow, 28 + 2 * grow);
    c.globalAlpha = 1;
  };
  for (let row = 0; row < 3; row += 1) band(line(row), look.faint, 0.13);
  let says = ['Three rows, from the puzzle.', 'Rows are taken from rows.'];
  if (doing) {
    const [how, row, by] = doing;
    const go = Math.min(1, part / 0.55);
    if (how === 'take') band(line(by) + (line(row) - line(by)) * go * go * (3 - 2 * go), look.accent, landed ? 0.7 * (1 - part) : 0.35);
    else band(line(row), look.tints.green, 0.35 * Math.sin(Math.PI * part), 3 * Math.sin(Math.PI * part));
    const gone = landed && how === 'take' ? board[row].findIndex((v, k) => v === 0 && BOARDS[now][row][k] !== 0) : -1;
    says = [how === 'take' ? `Take row ${by + 1} from row ${row + 1}.` : `Row ${row + 1}, ${by} times over.`, gone >= 0 ? `No ${'ABC'[gone]} is left in row ${row + 1}.` : ''];
  } else if (found >= 0 && found < 3) {
    band(line(2 - found), look.tints.green, 0.3);
    says = [['Row 3 is C alone: 36 C make 99.', 'So one C is 2¾.'], ['Row 2: 5 B and 1 C make 24.', 'So one B is 4¼.'], ['Row 1: 3 A, 2 B, 1 C make 39.', 'So one A is 9¼.']][found];
  } else if (found > 2) says = [`One A is ${said(ANSWER[0])}, B ${said(ANSWER[1])}, C ${said(ANSWER[2])}.`, 'Nobody had to guess.'];
  c.textAlign = 'center';
  xs.forEach((x, k) => {
    // Once it is found the bundles sway, so that it never stands quite still.
    if (k < 3) bundle(c, x - 10 + (found > 2 ? 1.5 * Math.sin(t * 0.2 + k) : 0), 38, 22, hues(look)[k], look.ground);
    c.font = '600 13px sans-serif';
    c.fillStyle = look.ink;
    put(k < 3 ? 'ABC'[k] : 'in all', k < 3 ? x + 9 : x, 34);
    board.forEach((row, i) => {
      if (row[k] === 0) {
        c.fillStyle = look.faint;
        c.beginPath();
        c.arc(x, line(i) - 6, 2, 0, 7);
        c.fill();
        return;
      }
      c.font = '600 16px sans-serif';
      c.fillStyle = k < 3 ? hues(look)[k] : look.ink;
      put(String(row[k]), x, line(i) - 1);
    });
  });
  c.textAlign = 'left';
  c.font = '12px sans-serif';
  c.fillStyle = look.dim;
  for (let row = 0; row < 3; row += 1) put(`Row ${row + 1}`, left + 12, line(row) - 2);
  put('Choose my own guess to move A, B and C.', left + 12, H - 12);
  c.font = '14px sans-serif';
  c.fillStyle = look.ink;
  put(says[0], left + 12, H - 60);
  c.fillStyle = look.tints.green;
  if (says[1]) put(says[1], left + 12, H - 38);
  rain(c, t - DONE - 3 * FIND, W, H, look, rooms);
};
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'who', kind: 'choice', default: 'my own guess', options: ['my own guess', 'the counting board'], says: 'Who finds it: you, or rows taken from rows' },
          { name: 'A', kind: 'number', default: 5, range: [0, 12, 0.25], says: 'What one bundle of grade A yields' },
          { name: 'B', kind: 'number', default: 5, range: [0, 12, 0.25], says: 'What one bundle of grade B yields' },
          { name: 'C', kind: 'number', default: 5, range: [0, 12, 0.25], says: 'What one bundle of grade C yields' },
        ],
        measures: [{ name: 'level' }],
      },
      init: ({ who, A, B, C }) => ({ t: 0, board: who === 'the counting board', guess: [A, B, C] }),
      step: (state) => ({ ...state, t: state.t + 1 }),
      measures: (state) => ({ level: state.board && state.t >= DONE + 3 * FIND ? levelOf(ANSWER) : levelOf(state.guess) }),
    },
    stage: {
      kind: '2d',
      draw: (c, state, view) => (state.board ? counted : scales)(c, state, view),
      says: (state) => (state.board ? (state.t >= DONE + 3 * FIND ? `The counting board found ${ANSWER.map(said).join(', ')}.` : 'The counting board takes rows from rows.') : `${levelOf(state.guess)} of 3 scales are level: ${madeBy(state.guess).map(said).join(', ')}, and they should be 39, 34, 26.`),
    },
  },
  { title: 'The grain puzzle', steps: 440, rate: 20 },
);
```

<!-- cell -->

What became of elimination once computers came is told in *Linear algebra meets the computer*, a lesson of the workspace *A history of mathematics*. The link opens it.

```learn
hist7-machines
```

Sources: MacTutor, *Matrices and determinants* and *Abstract linear spaces*.

# What it does now
<!-- read: la0-now -->
## A solid on a flat screen

A solid has depth, and a screen has none. So each corner of a solid is three numbers: how far right, how far up, and how near. A table of six numbers turns those three into a place on the screen, and the depth is left out.

Watch the square for a moment. Then turn it and tip it yourself, or choose a rocket or a ring.

A 3D game starts like this, for every corner of everything you see. Then it does one step more, and draws what is far away smaller.

```sim gadget
// A cube, a rocket or a ring, all of it corners in space. A table of six numbers says where on the
// flat screen each corner goes, and as the solid turns only those six numbers change. How far away a corner is, is left out.
const TAU = Math.PI * 2;
const SOLIDS = (() => {
  const less = (p, q) => p.map((v, i) => v - q[i]);
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  // A face with its corners in the order that has its front outward, away from `from`.
  const face = (corners, at, hue, from) => {
    const p = at.map((i) => corners[i]);
    const out = cross(less(p[2], p[0]), less(p[3] ?? p[0], p[1]));
    const middle = [0, 1, 2].map((k) => p.reduce((sum, one) => sum + one[k], 0) / p.length);
    const away = less(middle, from(middle));
    return { at: out.reduce((sum, v, k) => sum + v * away[k], 0) < 0 ? [...at].reverse() : at, hue };
  };
  const ring = (() => {
    const [N, M] = [28, 12];
    const corners = [];
    for (let i = 0; i < N; i += 1) for (let j = 0; j < M; j += 1) {
      const r = 0.74 + 0.32 * Math.cos((j * TAU) / M);
      corners.push([r * Math.cos((i * TAU) / N), r * Math.sin((i * TAU) / N), 0.32 * Math.sin((j * TAU) / M)]);
    }
    const faces = [];
    for (let i = 0; i < N; i += 1) for (let j = 0; j < M; j += 1) {
      const at = (a, b) => (a % N) * M + (b % M);
      faces.push(face(corners, [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], i % 7 < 2 ? 'orange' : 0, ([x, y]) => [(x / Math.hypot(x, y)) * 0.74, (y / Math.hypot(x, y)) * 0.74, 0]));
    }
    return { corners, faces };
  })();
  const cube = (() => {
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1, (i >> 1) & 1, i >> 2].map((v) => (v ? 0.66 : -0.66)));
    const sides = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
    return { corners, faces: sides.map((at, i) => face(corners, at, [0, 0, 1, 1, 'orange', 'orange'][i], () => [0, 0, 0])) };
  })();
  const rocket = (() => {
    const N = 16;
    const high = [-0.6, -0.4, -0.2, -0.02, 0.14, 0.3, 0.5, 0.66, 0.8, 0.9];
    const corners = high.flatMap((y) => Array.from({ length: N }, (_, i) => {
      const r = 0.38 * Math.sqrt(1 - ((y + 0.1) / 1.05) ** 2);
      return [r * Math.sin((i * TAU) / N), y, r * Math.cos((i * TAU) / N)];
    }));
    corners.push([0, 0.95, 0]);
    const tip = corners.length - 1;
    const axis = ([, y]) => [0, y, 0];
    const faces = [];
    for (let k = 0; k < high.length; k += 1) for (let i = 0; i < N; i += 1) {
      const next = (i + 1) % N;
      const hue = high[k] >= 0.5 ? 'red' : (k === 3 || k === 4) && i % 8 < 2 ? 'ground' : 0;
      faces.push(k + 1 < high.length ? face(corners, [k * N + i, k * N + next, (k + 1) * N + next, (k + 1) * N + i], hue, axis) : face(corners, [k * N + i, k * N + next, tip], hue, axis));
    }
    faces.push(face(corners, Array.from({ length: N }, (_, i) => i), 'orange', () => [0, 0, 0]));
    for (let f = 0; f < 4; f += 1) {
      const angle = ((f + 0.25) * TAU) / 4;
      const from = corners.length;
      for (const [r, y] of [[0.3, -0.12], [0.74, -0.86], [0.7, -0.95], [0.28, -0.6]]) corners.push([r * Math.sin(angle), y, r * Math.cos(angle)]);
      faces.push({ at: [from, from + 1, from + 2, from + 3], hue: 1, thin: true });
    }
    return { corners, faces };
  })();
  return { rocket, ring, cube };
})();
const tableOf = ({ turn, tilt }) => {
  const [y, x] = [(turn * Math.PI) / 180, (tilt * Math.PI) / 180];
  // The third row, how near each corner is, says only which face is in front.
  return [[Math.cos(y), 0, Math.sin(y)], [Math.sin(x) * Math.sin(y), Math.cos(x), -Math.sin(x) * Math.cos(y)], [-Math.cos(x) * Math.sin(y), Math.sin(x), Math.cos(x) * Math.cos(y)]];
};
const says = (state) => {
  const square = state.shape === 'cube' && state.tilt === 0 && Math.abs(((state.turn % 90) + 90) % 90) < 0.5;
  return square ? 'A square? Its depth is left out.' : `6 numbers place all ${SOLIDS[state.shape].corners.length} corners.`;
};
// As it opens the cube is a square for two seconds. Once anything is moved there is no wait.
const [OPENS, SPIN] = [40, 3];
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'shape', kind: 'choice', default: 'cube', options: ['cube', 'rocket', 'ring'], says: 'What is turned' },
          { name: 'drawn', kind: 'choice', default: 'solid', options: ['solid', 'corners alone'], says: 'Its faces, or only the corners that the table moves' },
          { name: 'turn', kind: 'number', default: 0, range: [-180, 180, 5], says: 'Turns it round, in degrees' },
          { name: 'tilt', kind: 'number', default: 0, range: [-90, 90, 5], says: 'Tips it toward you or away, in degrees' },
          { name: 'spin', kind: 'number', default: SPIN, range: [0, 10, 1], says: 'How fast it turns by itself; 0 holds it still' },
        ],
        measures: [{ name: 'turned', unit: '°' }],
      },
      init: ({ shape, drawn, turn, tilt, spin }) => ({ t: 0, shape, bare: drawn === 'corners alone', turn, tilt, from: tilt, spin, wait: shape === 'cube' && drawn === 'solid' && !turn && !tilt && spin === SPIN ? OPENS : 0 }),
      step: (state) => {
        const t = state.t + 1;
        if (t <= state.wait || !state.spin) return { ...state, t };
        // It tips a little as it turns: turned alone, a cube is only two boxes side by side.
        return { ...state, t, turn: state.turn + state.spin, tilt: state.from + 14 * (1 - Math.cos((t - state.wait) * 0.06)) };
      },
      measures: (state) => ({ turned: ((state.turn % 360) + 360) % 360 }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const { width: W, height: H, look } = view;
        const { corners, faces } = SOLIDS[state.shape];
        const table = tableOf(state);
        const unit = H * 0.32;
        const [ox, oy] = [W >= 480 ? W * 0.58 : W / 2, H * 0.53];
        const moved = corners.map((p) => table.map((row) => row[0] * p[0] + row[1] * p[1] + row[2] * p[2]));
        const x = (p) => ox + p[0] * unit;
        const y = (p) => oy - p[1] * unit;
        const hue = (one) => (typeof one === 'number' ? look.inks[one] : (look.tints[one] ?? look[one]));
        const dot = (p, r) => {
          c.beginPath();
          c.arc(x(p), y(p), r, 0, 7);
          c.fill();
        };
        c.lineWidth = 0.8;
        c.lineCap = 'round';
        if (state.bare)
          for (const p of moved) {
            c.globalAlpha = 0.35 + 0.6 * Math.max(0, Math.min(1, (p[2] + 1) / 2));
            c.fillStyle = look.accent;
            dot(p, state.shape === 'cube' ? 5 : 1.6 + 0.8 * (p[2] + 1));
          }
        else {
          const seen = [];
          for (const one of faces) {
            const p = one.at.map((i) => moved[i]);
            const [u, v] = [p[2].map((w, k) => w - p[0][k]), (p[3] ?? p[0]).map((w, k) => w - p[1][k])];
            const out = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
            if (out[2] <= 0 && !one.thin) continue;
            const long = Math.hypot(...out) || 1;
            const lit = (-0.4 * out[0] + 0.6 * out[1] + 0.7 * out[2]) / long;
            seen.push({ p, hue: one.hue, lit: Math.max(0, one.thin ? Math.abs(lit) : lit), near: p.reduce((sum, q) => sum + q[2], 0) / p.length });
          }
          for (const one of seen.sort((p, q) => p.near - q.near)) {
            c.beginPath();
            one.p.forEach((p, i) => (i ? c.lineTo(x(p), y(p)) : c.moveTo(x(p), y(p))));
            c.closePath();
            c.fillStyle = c.strokeStyle = hue(one.hue);
            c.fill();
            c.stroke();
            c.globalAlpha = 0.6 * (1 - Math.min(1, one.lit));
            c.fillStyle = look.ground;
            c.fill();
            c.globalAlpha = 1;
          }
          // While the cube stands still its near corners beat, so that something moves.
          if (state.shape === 'cube' && (state.t < state.wait || !state.spin)) {
            c.fillStyle = look.accent;
            for (const p of moved) if (p[2] > 0) dot(p, 4 + 2 * Math.sin(state.t * 0.45));
          }
        }
        c.globalAlpha = 0.8;
        c.fillStyle = look.ground;
        c.fillRect(6, 6, 162, 46);
        c.fillRect(6, H - 28, Math.min(W - 12, 262), 22);
        c.globalAlpha = 1;
        c.font = '600 13px sans-serif';
        c.textAlign = 'right';
        table.slice(0, 2).forEach((row, i) => row.forEach((v, k) => {
          c.fillStyle = look.inks[k];
          c.fillText(v.toFixed(2).replace('-0.00', '0.00').replace('-', '−'), 56 + k * 51, 24 + i * 20);
        }));
        c.textAlign = 'left';
        c.strokeStyle = look.dim;
        c.lineWidth = 1.5;
        for (const [at, way] of [[9, 5], [165, -5]]) {
          c.beginPath();
          c.moveTo(at + way, 8);
          c.lineTo(at, 8);
          c.lineTo(at, 50);
          c.lineTo(at + way, 50);
          c.stroke();
        }
        c.font = '13px sans-serif';
        c.fillStyle = look.ink;
        c.fillText(says(state), 12, H - 12);
      },
      says,
    },
  },
  { title: 'A solid on a flat screen', steps: 600, rate: 20 },
);
```

<!-- cell -->

## A picture from a few layers

A grey picture is a table of numbers too: how bright each dot is. This one has 48 rows of 64 dots, so it is 3,072 numbers.

Any such table can be taken apart into layers. Each layer is one column of numbers times one row of numbers, and the first layers hold the most. So a few of them can show what the picture is, with far fewer numbers.

Slide up from 2 layers and watch it come. Or choose *layer by layer*, and each is laid over the last.

All 48 layers give the picture back exactly, and they are more numbers than the picture itself. The gain is in needing only a few.

```sim gadget
// A picture of 48 rows of 64 dots, taken apart into 48 layers. Each layer is one column of
// numbers times one row of numbers, and the first ones hold the most. Choose how many layers to keep: with one it is only
// stripes, with a few you see what it is, and with all of them it is the picture itself.
const [TALL, ACROSS] = [48, 64];
// How bright the picture is at a place: a cat with its head on one side, and the moon.
const bright = (px, py) => {
  const [x0, y0] = [(px - 34) / 24, (24 - py) / 24];
  if (Math.hypot(x0 + 1.08, y0 - 0.58) < 0.24) return 0.8;
  const [u, v] = [x0 * 0.97 - y0 * 0.24, x0 * 0.24 + y0 * 0.97 + 0.08];
  const m = Math.abs(u);
  const under = 0.07 + 0.09 * (y0 + 1);
  const line = (x1, y1, x2, y2) => {
    const k = Math.max(0, Math.min(1, ((m - x1) * (x2 - x1) + (v - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)));
    return Math.hypot(m - x1 - k * (x2 - x1), v - y1 - k * (y2 - y1));
  };
  if (Math.min(line(0.3, -0.24, 0.98, -0.12), line(0.3, -0.3, 0.98, -0.36)) < 0.018) return 1;
  if (Math.hypot((m - 0.3) / 0.16, (v - 0.04) / 0.18) < 1) return m > 0.25 && m < 0.35 ? 0.02 : 0.98;
  if (v < -0.16 && v > -0.27 && m < 0.09 * ((v + 0.27) / 0.11)) return 0.12;
  if (line(0, -0.27, 0, -0.36) < 0.02 || line(0, -0.36, 0.14, -0.41) < 0.022) return 0.12;
  if (v > 0.24 && v < 0.5 && m < 0.27 && Math.abs(m - 0.18) < 0.035) return 0.3;
  if (v > 0.22 && v < 0.5 && m < 0.035) return 0.3;
  const ear = (grow) => m > 0.14 + grow && v > 0.2 && v < 0.88 - 1.5 * grow - 2.1 * Math.max(0, 0.52 - m) - grow && m < 0.68 - grow - 0.17 * v;
  if (ear(0.07)) return 0.42;
  if (Math.hypot(m / 0.74, (v + 0.1) / 0.6) < 1 || ear(0)) return 0.64;
  return under;
};
const PICTURE = Array.from({ length: TALL }, (_, y) => Array.from({ length: ACROSS }, (_, x) => {
  let sum = 0;
  for (const dy of [0.17, 0.5, 0.83]) for (const dx of [0.17, 0.5, 0.83]) sum += bright(x + dx, y + dy);
  // A star in most rows of the sky, so that every row differs and every layer holds something.
  return sum / 9 + (sum / 9 < 0.27 && x === (y * 29 + 11) % ACROSS ? 0.12 + 0.05 * (y % 5) : 0);
}));
// Its layers, largest first: pairs of rows are turned against each other until no row has anything in common with another.
let kept = null;
const layers = () => {
  if (kept) return kept;
  const rows = PICTURE.map((row) => [...row]);
  const turns = rows.map((_, i) => rows.map((_, j) => (i === j ? 1 : 0)));
  const dot = (p, q) => p.reduce((sum, v, i) => sum + v * q[i], 0);
  for (let round = 0, moved = true; moved && round < 40; round += 1) {
    moved = false;
    for (let i = 0; i < TALL; i += 1) for (let j = i + 1; j < TALL; j += 1) {
      const [p, q, both] = [dot(rows[i], rows[i]), dot(rows[j], rows[j]), dot(rows[i], rows[j])];
      if (Math.abs(both) <= 1e-13 * Math.sqrt(p * q) || both === 0) continue;
      moved = true;
      const z = (q - p) / (2 * both);
      const t = (z < 0 ? -1 : 1) / (Math.abs(z) + Math.sqrt(1 + z * z));
      const cos = 1 / Math.sqrt(1 + t * t);
      for (const list of [rows, turns]) for (let k = 0; k < list[i].length; k += 1) {
        const [a, b] = [list[i][k], list[j][k]];
        list[i][k] = cos * a - cos * t * b;
        list[j][k] = cos * t * a + cos * b;
      }
    }
  }
  const all = rows.map((row, i) => ({ row, column: turns[i], size: Math.sqrt(dot(row, row)) })).sort((p, q) => q.size - p.size);
  const sums = [PICTURE.map((row) => row.map(() => 0))];
  for (const { row, column } of all) sums.push(sums[sums.length - 1].map((was, y) => was.map((v, x) => v + column[y] * row[x])));
  // How many numbers so many layers are: each a column and a row, counted.
  const numbers = sums.map((_, many) => all.slice(0, many).reduce((sum, one) => sum + one.column.length + one.row.length, 0));
  const off = sums.map((one) => (100 * one.reduce((sum, row, y) => sum + row.reduce((s, v, x) => s + Math.abs(v - PICTURE[y][x]), 0), 0)) / (TALL * ACROSS));
  return (kept = { all, sums, numbers, off });
};
const comma = (v) => String(v).replace(/(\d)(?=(\d{3})$)/, '$1,');
// Whether a colour is a light one, however it is written: a canvas gives most back as #rrggbb, and some as they came.
const isLight = (colour) => {
  const hex = /^#(..)(..)(..)/.exec(colour);
  const parts = hex ? hex.slice(1).map((one) => parseInt(one, 16) / 255) : (colour.replace(/^color\(\S+/, '').match(/[\d.]+%?/g) ?? []).slice(0, 3).map((one) => (one.endsWith('%') ? parseFloat(one) / 100 : Number(one) / (/^rgb/.test(colour) ? 255 : 1)));
  // Of lab, lch, oklab and oklch the first number is how light it is.
  return (/^(ok)?l(ab|ch)/.test(colour) ? (parts[0] > 1 ? parts[0] / 100 : parts[0]) : parts.reduce((sum, one) => sum + one, 0) / 3) > 0.5;
};
// The picture of all that are kept, which stays; one of them stands alone beside it, each in its turn. Or, layer by layer, each is laid
// over the last from left to right, and then all of them stand for a while.
const [ALONE, BUILD, STANDS] = [24, 54, 50];
const showing = ({ t, many, builds }) => {
  if (!builds) return { layer: many, edge: ACROSS, alone: (Math.floor(t / ALONE) % many) + 1, building: false };
  const each = Math.max(1, Math.round(BUILD / many));
  const at = t % (each * many + STANDS);
  if (at >= each * many) return { layer: many, edge: ACROSS, alone: many, building: false };
  const layer = Math.floor(at / each) + 1;
  return { layer, edge: Math.round((((at % each) + 1) / each) * ACROSS), alone: layer, building: true };
};
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'layers', kind: 'number', default: 2, range: [1, 48, 1], says: 'How many layers are kept' },
          { name: 'show', kind: 'choice', default: 'the picture', options: ['the picture', 'layer by layer'], says: 'All that are kept at once, or each laid over the last' },
        ],
        measures: [{ name: 'numbers' }, { name: 'off', unit: '%' }],
      },
      init: ({ layers: many, show }) => ({ t: 0, many, builds: show === 'layer by layer' }),
      step: (state) => ({ ...state, t: state.t + 1 }),
      measures: ({ many }) => ({ numbers: layers().numbers[many], off: layers().off[many] }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const { width: W, height: H, look } = view;
        const { all, sums, numbers } = layers();
        const { many } = state;
        const { layer, edge, alone, building } = showing(state);
        const two = W >= 500;
        const dot = Math.min((two ? W / 2 - 24 : W - 24) / ACROSS, (H - 90) / TALL);
        const left = two ? W / 2 - 10 - dot * ACROSS : (W - dot * ACROSS) / 2;
        const foot = 32 + TALL * dot;
        // Bright is bright in a light look too, where the ink is the dark of the two.
        c.fillStyle = look.ground;
        const light = isLight(String(c.fillStyle));
        const paint = (x0, value) => {
          c.fillStyle = look.ground;
          c.fillRect(Math.round(x0), 32, Math.round(x0 + ACROSS * dot) - Math.round(x0), Math.round(foot) - 32);
          c.fillStyle = look.ink;
          for (let y = 0; y < TALL; y += 1) {
            const [top, under] = [Math.round(32 + y * dot), Math.round(32 + (y + 1) * dot)];
            for (let x = 0; x < ACROSS; x += 1) {
              const v = Math.max(0, Math.min(1, value(y, x)));
              const [from, to] = [Math.round(x0 + x * dot), Math.round(x0 + (x + 1) * dot)];
              c.globalAlpha = light ? 1 - v : v;
              c.fillRect(from, top, to - from, under - top);
            }
          }
          c.globalAlpha = 1;
        };
        paint(left, (y, x) => sums[x < edge ? layer : layer - 1][y][x]);
        if (building && edge < ACROSS) {
          c.fillStyle = look.tints.orange;
          c.fillRect(left + edge * dot - 1, 32, 2, TALL * dot);
        }
        // A mark for each of the 48: those that are kept, and the one that stands alone.
        const mark = (dot * ACROSS) / TALL;
        for (let i = 0; i < TALL; i += 1) {
          c.globalAlpha = i < many ? 1 : 0.3;
          c.fillStyle = i + 1 === alone ? look.tints.orange : i < many ? look.accent : look.faint;
          c.fillRect(left + i * mark, foot + (i + 1 === alone ? 3 : 5), Math.max(1, mark - 1.5), i + 1 === alone ? 7 : 4);
        }
        c.globalAlpha = 1;
        c.font = '13px sans-serif';
        if (two) {
          const { row, column } = all[alone - 1];
          const most = Math.max(...row.map(Math.abs)) * Math.max(...column.map(Math.abs)) || 1;
          paint(W / 2 + 10, (y, x) => 0.5 + (0.5 * column[y] * row[x]) / most);
          c.fillStyle = look.dim;
          c.fillText(`Layer ${alone} alone`, W / 2 + 10, 22);
        }
        c.fillStyle = look.ink;
        c.fillText(building ? `Layer ${layer} of ${many}` : many === TALL ? 'All 48: the picture itself.' : many === 1 ? '1 layer' : `${many} layers`, left, 22);
        const own = TALL * ACROSS;
        const more = numbers[many] > own;
        c.fillText(more ? `${comma(numbers[many])} numbers, more than its ${comma(own)}.` : `${comma(numbers[many])} numbers, not ${comma(own)}.`, left, H - 30);
        c.fillStyle = look.dim;
        c.fillText(more ? 'The gain is in needing only a few.' : many < 4 ? 'What is it? Add layers.' : 'Each layer is 48 numbers and 64.', left, H - 12);
      },
      says: ({ many }) => `${many} of ${TALL} layers: ${layers().numbers[many]} numbers, where the picture has ${TALL * ACROSS}.`,
    },
  },
  { title: 'A picture from a few layers', steps: 600, rate: 20 },
);
```

# What comes next
<!-- read: la0-next -->
The rest of the course has five parts, and each explains something you have just played with.

- **Vectors**: lists as arrows. Every point of the rocket and every corner of the cube is one.
- **Matrices move vectors**: what the four numbers of the rocket's table say, and how one table does the work of two.
- **Solving**: the grain puzzle, for any numbers. It also says why a rocket that fell flat cannot be put back.
- **Another point of view**: measuring with other rulers, and arrows that a table only stretches. The cat's layers rest on both.
- **Where it is used**: a line through points, a small neural network, and how to multiply large tables fast, as a solid with many corners needs.

There you write small programs, one step at a time. The gadgets stay here to come back to.
