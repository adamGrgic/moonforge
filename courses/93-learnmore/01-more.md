workspace: mlmore | More ways to learn
project: mlmore1 | 1 · More ways to learn
joins: ml | Machine learning

# A line that learns from its mistakes
## Add the mistake to the weights
A melon stall sorts melons by two numbers: how heavy one is, in kilograms, and how hollow it sounds when knocked, from 1 to 5. Ripe ones are heavy and hollow.

A line sorts them: `w · x + b` above 0 says ripe (+1), and else not (-1). The **perceptron** finds that line by a rule with no slopes in it.

Where the line is wrong about a melon, add the melon to the weights, `w += y · x` and `b += y`, with `y` its true kind. That tips the line towards that melon's answer.

Run the example. A line that calls everything ripe meets one small melon that is not. Its score is printed before the melon is taken away from the weights, and after.

```python example tip.py
w, b = [1.0, 1.0], -1.0
x, y = (1.5, 1.0), -1          # a light, dull melon: not ripe

print('score before:', w[0] * x[0] + w[1] * x[1] + b)       # above 0: it says ripe, and is wrong
w, b = [w[0] + y * x[0], w[1] + y * x[1]], b + y
print('w is now', w, ' b is now', b)
print('score after: ', w[0] * x[0] + w[1] * x[1] + b)       # below 0 now
```

## One melon at a time
One addition took that melon's score from 1.5 to -2.75: across the line, to the right side. The same addition is made for every melon the line is wrong about, one after another, pass after pass.

```sim
// The perceptron tipping its line, one melon at a time: watch the line jump each time it is wrong about a melon (the ringed one), and settle once a whole pass goes by with no mistake. Add the liar, and it never settles.
const MELONS = [[1.2, 1.5, -1], [1.8, 2.0, -1], [2.5, 1.2, -1], [1.5, 3.0, -1], [2.2, 2.6, -1],
  [3.0, 3.8, 1], [3.6, 2.9, 1], [2.8, 4.5, 1], [4.1, 3.5, 1], [3.3, 4.2, 1]];
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'liar', kind: 'flag', default: false, says: 'Add a small, dull melon marked ripe' },
          { name: 'passes', kind: 'number', default: 30, range: [1, 60, 1], says: 'The most passes through the melons' },
        ],
        measures: [{ name: 'wrong in the last pass' }, { name: 'passes' }],
      },
      init: (params) => ({
        melons: params.liar ? [...MELONS, [1.6, 1.8, 1]] : MELONS,
        most: params.passes, w: [0, 0], b: 0, at: 0, pass: 0, wrongNow: 0, last: null, tipped: false, done: false,
      }),
      step(state) {
        if (state.done) return state;
        const [x0, x1, y] = state.melons[state.at];
        const wrong = y * (state.w[0] * x0 + state.w[1] * x1 + state.b) <= 0;
        const w = wrong ? [state.w[0] + y * x0, state.w[1] + y * x1] : state.w;
        const b = wrong ? state.b + y : state.b;
        const wrongNow = state.wrongNow + (wrong ? 1 : 0);
        const next = { ...state, w, b, last: state.at, tipped: wrong, at: state.at + 1, wrongNow };
        if (next.at < state.melons.length) return next;
        const pass = state.pass + 1;
        return { ...next, at: 0, pass, wrongNow: 0, lastPass: wrongNow, done: wrongNow === 0 || pass >= state.most };
      },
      measures: (state) => ({ 'wrong in the last pass': state.lastPass ?? 0, passes: state.pass }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const pad = 28;
        const px = (x) => pad + ((x - 0.8) / 4) * (view.width - 2 * pad);
        const py = (y) => view.height - pad - ((y - 0.8) / 4.2) * (view.height - 2 * pad - 20);
        c.strokeStyle = view.look.line;
        c.strokeRect(px(0.8), py(5), px(4.8) - px(0.8), py(0.8) - py(5));
        const [w0, w1] = state.w;
        if (w0 !== 0 || w1 !== 0) {
          c.strokeStyle = state.tipped ? view.look.accent : view.look.ink;
          c.lineWidth = 2;
          c.save();
          c.beginPath();
          c.rect(px(0.8), py(5), px(4.8) - px(0.8), py(0.8) - py(5));
          c.clip();
          c.beginPath();
          if (Math.abs(w1) > 1e-9) {
            c.moveTo(px(0.8), py(-(w0 * 0.8 + state.b) / w1));
            c.lineTo(px(4.8), py(-(w0 * 4.8 + state.b) / w1));
          } else {
            c.moveTo(px(-state.b / w0), py(0.8));
            c.lineTo(px(-state.b / w0), py(5));
          }
          c.stroke();
          c.restore();
          c.lineWidth = 1;
        }
        state.melons.forEach(([x0, x1, y], at) => {
          c.beginPath();
          c.arc(px(x0), py(x1), 6, 0, Math.PI * 2);
          if (y > 0) {
            c.fillStyle = view.look.tints.green;
            c.fill();
          } else {
            c.strokeStyle = view.look.tints.orange;
            c.lineWidth = 2;
            c.stroke();
            c.lineWidth = 1;
          }
          if (at === state.last) {
            c.strokeStyle = state.tipped ? view.look.accent : view.look.dim;
            c.beginPath();
            c.arc(px(x0), py(x1), 11, 0, Math.PI * 2);
            c.stroke();
          }
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const said = state.done
          ? state.lastPass === 0 ? `Settled: a whole pass with no mistake,\nafter ${state.pass} pass${state.pass === 1 ? '' : 'es'}.` : `Stopped after ${state.pass} pass${state.pass === 1 ? '' : 'es'},\nstill wrong ${state.lastPass} times a pass.`
          : `Pass ${state.pass + 1}, melon ${state.at + 1}:${view.width < 332 ? '\n' : ' '}${state.tipped ? 'wrong, so the line tips' : 'right, nothing changes'}.`;
        // On a phone it goes in two lines, over the frame: what is said last on any, and each melon on a narrow one.
        (view.width < 400 ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, pad, 18 + 17 * at));
        c.fillStyle = view.look.dim;
        c.fillText('weight →', view.width - pad - 60, view.height - 8);
        c.fillText('↑ hollow', 4, pad + 24);
      },
      says: (state) => (state.done ? `Stopped after ${state.pass} pass${state.pass === 1 ? '' : 'es'}.` : `Pass ${state.pass + 1}, w = ${state.w.map((one) => one.toFixed(1)).join(', ')}, b = ${state.b}.`),
    },
  },
  { title: 'A line that tips', steps: 400, rate: 8, charts: ['wrong in the last pass'] },
);
```

Where the line is right, nothing is done. A score of exactly 0 counts as wrong, or a line that begins at 0 never learns.

**In practice.** It was among the first machines that learned, in the 1950s. Each neuron of a network today descends from it.

> **Try it.** Write `learn_one(w, b, x, y)`: the new `w` and `b` after one melon. (`b` is called the bias.)

```python start perceptron.py
# (weight in kg, how hollow it sounds from 1 to 5), and +1 for ripe, -1 for not
MELONS = [((1.2, 1.5), -1), ((1.8, 2.0), -1), ((2.5, 1.2), -1), ((1.5, 3.0), -1), ((2.2, 2.6), -1),
          ((3.0, 3.8), 1), ((3.6, 2.9), 1), ((2.8, 4.5), 1), ((4.1, 3.5), 1), ((3.3, 4.2), 1)]


def score(w, b, x):
    return w[0] * x[0] + w[1] * x[1] + b


def learn_one(w, b, x, y):
    """The weights and bias after one melon: the melon added where the line was wrong."""
    return [0.0, 0.0], 0.0  # placeholder: replace this line


w, b = [0.0, 0.0], 0.0
for _ in range(20):
    for x, y in MELONS:
        w, b = learn_one(w, b, x, y)

print('w =', w, ' b =', b)
for x, y in MELONS:
    print('@dot melons/' + ('ripe' if y > 0 else 'not-ripe'), x[0], x[1])
if w[1]:
    for i in range(0, 51):
        print('@dot melons/the-line', i / 10, -(w[0] * i / 10 + b) / w[1])
print('wrong now:', sum(y * score(w, b, x) <= 0 for x, y in MELONS))
```
```python tests
_after = lambda *given: (lambda w, b: (list(w), b))(*learn_one(*given))
check('right, so nothing changes', lambda: _after([1.0, 1.0], -3.0, (3, 3), 1), ([1.0, 1.0], -3.0))
check('wrong about a ripe one: it is added', lambda: _after([1.0, 1.0], -3.0, (1, 1), 1), ([2.0, 2.0], -2.0))
check('wrong about one not ripe: it is taken away', lambda: _after([1.0, 1.0], -3.0, (3, 3), -1), ([-2.0, -2.0], -4.0))
check('a score of 0 is wrong', lambda: _after([0.0, 0.0], 0.0, (2, 1), -1), ([-2.0, -1.0], -1.0))
check('and wrong about a ripe one too', lambda: _after([0.0, 0.0], 0.0, (2, 1), 1), ([2.0, 1.0], 1.0))
check('each weight is added to on its own: 1 becomes 2, and 2 becomes 3', lambda: _after([1.0, 2.0], -9.0, (1, 1), 1), ([2.0, 3.0], -8.0))
check('after 20 passes every melon is sorted right', lambda: sum(y * score(w, b, x) <= 0 for x, y in MELONS), 0)
```
```done
No slope, no loss, no rate: only "where you were wrong, lean that way". It sorted every melon all the same.
```
```python answer
MELONS = [((1.2, 1.5), -1), ((1.8, 2.0), -1), ((2.5, 1.2), -1), ((1.5, 3.0), -1), ((2.2, 2.6), -1),
          ((3.0, 3.8), 1), ((3.6, 2.9), 1), ((2.8, 4.5), 1), ((4.1, 3.5), 1), ((3.3, 4.2), 1)]


def score(w, b, x):
    return w[0] * x[0] + w[1] * x[1] + b


def learn_one(w, b, x, y):
    if y * score(w, b, x) <= 0:
        return [w[0] + y * x[0], w[1] + y * x[1]], b + y
    return w, b


w, b = [0.0, 0.0], 0.0
for _ in range(20):
    for x, y in MELONS:
        w, b = learn_one(w, b, x, y)
```
```python answer weights-as-a-pair
MELONS = [((1.2, 1.5), -1), ((1.8, 2.0), -1), ((2.5, 1.2), -1), ((1.5, 3.0), -1), ((2.2, 2.6), -1),
          ((3.0, 3.8), 1), ((3.6, 2.9), 1), ((2.8, 4.5), 1), ((4.1, 3.5), 1), ((3.3, 4.2), 1)]


def score(w, b, x):
    return w[0] * x[0] + w[1] * x[1] + b


def learn_one(w, b, x, y):
    if (score(w, b, x) > 0 and y > 0) or (score(w, b, x) < 0 and y < 0):
        return w, b
    return (w[0] + y * x[0], w[1] + y * x[1]), b + y


w, b = [0.0, 0.0], 0.0
for _ in range(20):
    for x, y in MELONS:
        w, b = learn_one(w, b, x, y)
```

## The order changes the line
Twenty passes was a guess. Better: stop after the first pass in which it was never wrong. Where some line can sort every melon, that pass is sure to come, and a proof from 1962 says so.

Which line it finds depends on the order the melons come in. Before you run it, decide: will the melons in the reverse order give the same line, and take as many passes?

> **Then.** Write `train(points, passes)`. It begins at 0, goes through the points at most `passes` times, and stops after a pass with no mistake. It gives `w`, `b` and a list: how many times it was wrong in each pass, a pass with no mistake as 0.

```python start order.py on
def train(points, passes):
    """w, b, and how many times it was wrong in each pass, stopping after a pass with none."""
    return [0.0, 0.0], 0.0, []


for name, points in (('in order', MELONS), ('reversed', MELONS[::-1])):
    w, b, wrong = train(points, 100)
    print(name, ' passes:', len(wrong), ' wrong in each:', wrong)
    print('   w =', [round(one, 2) for one in w], ' b =', b)
```
```python tests
check('in order, the mistakes of each pass', lambda: train(MELONS, 100)[2], [2, 3, 3, 3, 3, 3, 3, 1, 0])
check('reversed, it takes 17 passes', lambda: len(train(MELONS[::-1], 100)[2]), 17)
check('both lines sort every melon', lambda: [sum(y * score(w, b, x) <= 0 for x, y in MELONS) for w, b, _ in (train(MELONS, 100), train(MELONS[::-1], 100))], [0, 0])
check('and they are not the same line', lambda: train(MELONS, 100)[:2] != train(MELONS[::-1], 100)[:2])
check('it stops at the limit', lambda: len(train(MELONS[::-1], 5)[2]), 5)
```
```done
Two orders, two lines, both right. The perceptron stops at the first line that works, not at the best one: the next lesson asks which is best.
```
```python answer
MELONS = [((1.2, 1.5), -1), ((1.8, 2.0), -1), ((2.5, 1.2), -1), ((1.5, 3.0), -1), ((2.2, 2.6), -1),
          ((3.0, 3.8), 1), ((3.6, 2.9), 1), ((2.8, 4.5), 1), ((4.1, 3.5), 1), ((3.3, 4.2), 1)]


def score(w, b, x):
    return w[0] * x[0] + w[1] * x[1] + b


def learn_one(w, b, x, y):
    if y * score(w, b, x) <= 0:
        return [w[0] + y * x[0], w[1] + y * x[1]], b + y
    return w, b


def train(points, passes):
    w, b, wrong = [0.0, 0.0], 0.0, []
    for _ in range(passes):
        count = 0
        for x, y in points:
            if y * score(w, b, x) <= 0:
                count += 1
            w, b = learn_one(w, b, x, y)
        wrong.append(count)
        if count == 0:
            break
    return w, b, wrong
```

## A melon that lies
Somebody marks a small, dull melon as ripe. Now no line can sort them all, and the perceptron never has a pass with no mistake. It goes on tipping the line back and forth for ever, and where it is when the passes run out is luck. Play the drawing of the first step again with the liar added, and watch it.

The mend is to keep the best line seen so far in your **pocket**. After every change, count the mistakes of the new line on all the points. Where it makes fewer than the one in the pocket, it goes in the pocket: a copy of it, if your `learn_one` changes `w` in place. At the end, give the pocket's line.

> **Then.** Write `pocket(points, passes)`. Run it beside `train` on the melons with the liar: how many does each get wrong?

```python start pocket.py on
LIAR = MELONS + [((1.6, 1.8), 1)]


def mistakes(w, b, points):
    return sum(y * score(w, b, x) <= 0 for x, y in points)


def pocket(points, passes):
    """The line with the fewest mistakes on all the points, of all the lines it passed through."""
    w, b, _ = train(points, passes)
    return w, b


w, b, wrong = train(LIAR, 20)
print('the last line, wrong about', mistakes(w, b, LIAR), ' each pass:', wrong)
w, b = pocket(LIAR, 20)
print('the pocket line, wrong about', mistakes(w, b, LIAR))
```
```python tests
check('it never settles on the liar', lambda: train(LIAR, 50)[2][-1] > 0)
check('the pocket is wrong about the liar alone', lambda: mistakes(*pocket(LIAR, 20), LIAR), 1)
check('better than the last line', lambda: mistakes(*pocket(LIAR, 20), LIAR) < mistakes(*train(LIAR, 20)[:2], LIAR))
check('where a line can sort them, it finds one', lambda: mistakes(*pocket(MELONS, 20), MELONS), 0)
check('the liar is the one it gets wrong', lambda: [x for x, y in LIAR if y * score(*pocket(LIAR, 20), x) <= 0], [(1.6, 1.8)])
```
```done
One mistake, the liar's, against four for wherever the perceptron happened to stop. Real data nearly always has a liar or two, so a learner has to say what it does when no line is perfect.
```
```python answer
MELONS = [((1.2, 1.5), -1), ((1.8, 2.0), -1), ((2.5, 1.2), -1), ((1.5, 3.0), -1), ((2.2, 2.6), -1),
          ((3.0, 3.8), 1), ((3.6, 2.9), 1), ((2.8, 4.5), 1), ((4.1, 3.5), 1), ((3.3, 4.2), 1)]
LIAR = MELONS + [((1.6, 1.8), 1)]


def score(w, b, x):
    return w[0] * x[0] + w[1] * x[1] + b


def learn_one(w, b, x, y):
    if y * score(w, b, x) <= 0:
        return [w[0] + y * x[0], w[1] + y * x[1]], b + y
    return w, b


def train(points, passes):
    w, b, wrong = [0.0, 0.0], 0.0, []
    for _ in range(passes):
        count = 0
        for x, y in points:
            if y * score(w, b, x) <= 0:
                count += 1
            w, b = learn_one(w, b, x, y)
        wrong.append(count)
        if count == 0:
            break
    return w, b, wrong


def mistakes(w, b, points):
    return sum(y * score(w, b, x) <= 0 for x, y in points)


def pocket(points, passes):
    w, b = [0.0, 0.0], 0.0
    best, fewest = (w, b), mistakes(w, b, points)
    for _ in range(passes):
        for x, y in points:
            w, b = learn_one(w, b, x, y)
            now = mistakes(w, b, points)
            if now < fewest:
                best, fewest = (w, b), now
    return best
```

# The widest road
## Many lines, one road
Two villages, West and East, face each other across a valley, and a straight road will run between. Many roads would keep every house on its side. The best has the most room.

How far is a house from a road `w · x + b = 0`? Its score `w · x + b`, divided by `|w|`, the length of `w`. Times `y`, +1 for East and -1 for West, it is above 0 on the house's own side and below 0 on the wrong one.

![How far a house is from a road: its score, divided by the length of w](figures/distance.svg)

Without dividing, the same road written twice as large would seem twice as far. Run the example: one road, written two ways, and three houses. In it `math.hypot(*w)` is `|w|`: the star hands over the numbers of `w` one by one.

```python example far.py
import math

HOUSES = [((2, 1), 1), ((0.5, -1), 1), ((-1, 3), -1)]
for w, b in (((1, 0), 0), ((2, 0), 0)):
    print('the road', w, b)
    for x, y in HOUSES:
        side = y * (w[0] * x[0] + w[1] * x[1] + b)
        print('   house', x, ' score on its side', side, ' distance', side / math.hypot(*w))
```

## The nearest house decides
The scores doubled with the road, and the distances stayed. A road's **margin** is its distance from the nearest house, the smallest of them. One house on the wrong side, and it is below 0. The widest road is the one with the largest margin.

Room to spare keeps new houses, built a little off from the old ones, on their side too.

**In practice.** A learner that looks for the widest road is a support vector machine. From the late 1990s until deep networks took over, such machines were hard to beat at reading handwritten digits and much else. With few rows, they are still used.

> **Try it.** First look at the four roads drawn, and write the letter of the widest in `GUESS`. Then write `margin(w, b, points)`.

```python start margin.py
import math

WEST = [(-2, -1.5), (-2.5, 0.5), (-1, -0.5), (-3, -0.5), (-1.5, 1.5), (-0.5, 1)]
EAST = [(1, -1.5), (2, 0.5), (1.5, 2), (3, -0.5), (0.5, 0), (2, -2)]
HOUSES = [(x, -1) for x in WEST] + [(x, 1) for x in EAST]
ROADS = {'A': ((1, 0), 0), 'B': ((2, -1), 0), 'C': ((1, -0.2), 0.2), 'D': ((3, -1), 0.5)}
GUESS = None


def margin(w, b, points):
    """How far the road w · x + b = 0 is from the nearest point: below 0 if one is wrong."""
    return 0.0


for x, y in HOUSES:
    print('@dot valley/' + ('east' if y > 0 else 'west'), x[0], x[1])
for name, (w, b) in ROADS.items():
    for i in range(-25, 26):
        print('@dot valley/road-' + name, -(w[1] * i / 10 + b) / w[0], i / 10)
    print(name, 'is', round(margin(w, b, HOUSES), 3), 'from the nearest house')
```
```python tests
check('one point, one unit away', lambda: margin((1, 0), 0, [((1, 5), 1)]), 1.0)
check('the length of w is divided out', lambda: margin((3, 4), 0, [((3, 4), 1)]), 5.0)
check('the same road, written twice as large', lambda: round(margin((6, -2), 1, HOUSES), 6) == round(margin((3, -1), 0.5, HOUSES), 6))
check('the wrong side is below 0', lambda: margin((1, 0), 0, [((2, 0), -1)]), -2.0)
check('the nearest house decides', lambda: margin((1, 0), 0, [((3, 0), 1), ((-0.5, 2), -1)]), 0.5)
check('road A', lambda: round(margin((1, 0), 0, HOUSES), 4), 0.5)
check('you decided before it ran', lambda: GUESS in ROADS)
check('and the widest is', lambda: GUESS == max(ROADS, key=lambda one: margin(*ROADS[one], HOUSES)))
```
```done
D has 0.63 to spare on each side, A only 0.5. All four keep every house on its side: the margin is what tells them apart.
```
```python answer
import math

WEST = [(-2, -1.5), (-2.5, 0.5), (-1, -0.5), (-3, -0.5), (-1.5, 1.5), (-0.5, 1)]
EAST = [(1, -1.5), (2, 0.5), (1.5, 2), (3, -0.5), (0.5, 0), (2, -2)]
HOUSES = [(x, -1) for x in WEST] + [(x, 1) for x in EAST]
ROADS = {'A': ((1, 0), 0), 'B': ((2, -1), 0), 'C': ((1, -0.2), 0.2), 'D': ((3, -1), 0.5)}
GUESS = 'D'


def margin(w, b, points):
    size = math.hypot(*w)
    return min(y * (w[0] * x[0] + w[1] * x[1] + b) for x, y in points) / size
```

## A loss that wants room
A **support vector machine** finds the widest road from a loss. Ask every house for a score of at least 1 on its side. One that falls short pays the **hinge**, `max(0, 1 - y · score)`.

| y · score | Hinge |
|---:|---:|
| -1 | 2 |
| -0.5 | 1.5 |
| 0 | 1 |
| 0.5 | 0.5 |
| 1 | 0 |
| 1.5 | 0 |
| 2 | 0 |

<!-- cell -->

A road that sorts every house can be written larger until all its scores pass 1, so 1 alone means nothing. Add a price, `price · (w₀² + w₁²)`, and it pays to keep `w` short. Every score at least 1 with a short `w` is a road `1 / |w|` from the nearest houses: a wide one.

A house that falls short gives the hinge a slope of `-y · x`, and `-y` for the bias, which pays no price. Any other house gives 0, and counts in the mean too.

> **Then.** Write `train(points, steps, rate, price)`. From 0, each step takes the mean of the hinge's slopes, adds `2 · price · w`, and steps against it.

```python start hinge.py on
def train(points, steps, rate, price):
    """w and b after so many steps against the mean hinge's slope and the price's."""
    return (1, 0), 0


w, b = train(HOUSES, 300, 0.1, 0.01)
print('w =', [round(one, 3) for one in w], ' b =', round(b, 3))
print('margin', round(margin(w, b, HOUSES), 4))
for x, y in HOUSES:
    print('@dot trained/' + ('east' if y > 0 else 'west'), x[0], x[1])
for side in (-1, 0, 1):
    for i in range(-25, 26):
        x = (side - b - w[1] * i / 10) / w[0]
        print('@dot trained/' + ('road' if side == 0 else 'edge'), x, i / 10)
```
```python tests
_w, _b = train(HOUSES, 300, 0.1, 0.01)
check('every house on its side', lambda: margin(_w, _b, HOUSES) > 0)
_six = lambda numbers: [round(one, 6) for one in numbers]
check('two steps on one house: the slope of the price has its 2', lambda: _six(train([((1, 0), 1)], 2, 0.25, 0.1)[0]), [0.4875, 0.0])
check('and the bias pays no price', lambda: round(train([((1, 0), 1)], 2, 0.25, 0.1)[1], 6), 0.5)
check('a house that pays nothing still counts in the mean', lambda: _six(train([((1, 0), 1), ((4, 0), 1)], 2, 0.25, 0.1)[0]), [0.71875, 0.0])
check('after one step the score is just 1, which does not fall short, so the second step moves nothing', lambda: _six(train([((1, 0), 1)], 2, 0.5, 0)[0]), [0.5, 0.0])
check('as wide as D, near enough', lambda: margin(_w, _b, HOUSES) > 0.625)
check('the bias learns too', lambda: round(_b, 2), 0.25)
check('a high price makes w shorter', lambda: math.hypot(*train(HOUSES, 300, 0.1, 1)[0]) < math.hypot(*_w) / 2)
check('one step, by hand', lambda: [round(one, 6) for one in [*train([((1, 0), 1), ((-1, 0), -1)], 1, 0.5, 0.1)[0]]], [0.5, 0.0])
```
```done
It found road D by itself, to the third place, from nothing but "at least 1 on your side, and keep w short".
```
```python answer
import math

WEST = [(-2, -1.5), (-2.5, 0.5), (-1, -0.5), (-3, -0.5), (-1.5, 1.5), (-0.5, 1)]
EAST = [(1, -1.5), (2, 0.5), (1.5, 2), (3, -0.5), (0.5, 0), (2, -2)]
HOUSES = [(x, -1) for x in WEST] + [(x, 1) for x in EAST]
ROADS = {'A': ((1, 0), 0), 'B': ((2, -1), 0), 'C': ((1, -0.2), 0.2), 'D': ((3, -1), 0.5)}
GUESS = 'D'


def margin(w, b, points):
    size = math.hypot(*w)
    return min(y * (w[0] * x[0] + w[1] * x[1] + b) for x, y in points) / size


def train(points, steps, rate, price):
    w, b = [0.0, 0.0], 0.0
    n = len(points)
    for _ in range(steps):
        slope, bias = [2 * price * w[0], 2 * price * w[1]], 0.0
        for x, y in points:
            if y * (w[0] * x[0] + w[1] * x[1] + b) < 1:
                slope[0] -= y * x[0] / n
                slope[1] -= y * x[1] / n
                bias -= y / n
        w = [w[0] - rate * slope[0], w[1] - rate * slope[1]]
        b -= rate * bias
    return w, b
```

## Only the edge counts
Look at the drawing: three houses stand on the edges of the road, and the rest are further off. Those three are the **support vectors**. The hinge of every other house is 0, so its slope is 0 too: it adds nothing to any step at the end.

![The widest road: its middle, its two edges, and the three houses on the edges that hold it](figures/road.svg)

So a house that is not on the edge could be taken away, and the road would stay where it is. One on the edge could not.

> **Then.** Write `edge(w, b, points)`: where those houses stand whose distance is within 0.01 of the margin. Then `moves(points, house)`: how far the road moves when the house that stands at `house` is left out, as the size of the largest change in `w₀`, `w₁` or `b`. Train both as above: 300 steps, a rate of 0.1, a price of 0.01.

```python start edge.py on
def edge(w, b, points):
    """The points within 0.01 of the margin, in the order they come."""
    return []


def moves(points, house):
    """The largest change in w0, w1 or b when the road is trained again without this house."""
    return 0.0


w, b = train(HOUSES, 300, 0.1, 0.01)
print('on the edge:', edge(w, b, HOUSES))
for x, _ in HOUSES:
    print(x, 'left out, and the road moves', round(moves(HOUSES, x), 3))
```
```python tests
_w, _b = train(HOUSES, 300, 0.1, 0.01)
_places = lambda found: [one[0] if isinstance(one[0], tuple) else one for one in found]
check('the three on the edge', lambda: _places(edge(_w, _b, HOUSES)), [(-1, -0.5), (-0.5, 1), (0.5, 0)])
check('a far house moves nothing', lambda: moves(HOUSES, (3, -0.5)) < 0.02)
check('nor does any house off the edge', lambda: max(moves(HOUSES, x) for x, _ in HOUSES if x not in [(-1, -0.5), (-0.5, 1), (0.5, 0)]) < 0.02)
check('without (-0.5, 1), w₁ moves most', lambda: round(moves(HOUSES, (-0.5, 1)), 2), 0.7)
check('an edge house moves it', lambda: min(moves(HOUSES, x) for x in [(-1, -0.5), (-0.5, 1), (0.5, 0)]) > 0.1)
check('without (0.5, 0) the road is wider', lambda: margin(*train([one for one in HOUSES if one[0] != (0.5, 0)], 300, 0.1, 0.01), HOUSES[:10] + HOUSES[11:]) > 0.85)
```
```done
Nine houses could go and the road would not notice. Three hold it where it is: that is where the name comes from.
```
```python answer
import math

WEST = [(-2, -1.5), (-2.5, 0.5), (-1, -0.5), (-3, -0.5), (-1.5, 1.5), (-0.5, 1)]
EAST = [(1, -1.5), (2, 0.5), (1.5, 2), (3, -0.5), (0.5, 0), (2, -2)]
HOUSES = [(x, -1) for x in WEST] + [(x, 1) for x in EAST]


def margin(w, b, points):
    size = math.hypot(*w)
    return min(y * (w[0] * x[0] + w[1] * x[1] + b) for x, y in points) / size


def train(points, steps, rate, price):
    w, b = [0.0, 0.0], 0.0
    n = len(points)
    for _ in range(steps):
        slope, bias = [2 * price * w[0], 2 * price * w[1]], 0.0
        for x, y in points:
            if y * (w[0] * x[0] + w[1] * x[1] + b) < 1:
                slope[0] -= y * x[0] / n
                slope[1] -= y * x[1] / n
                bias -= y / n
        w = [w[0] - rate * slope[0], w[1] - rate * slope[1]]
        b -= rate * bias
    return w, b


def edge(w, b, points):
    least = margin(w, b, points)
    size = math.hypot(*w)
    return [x for x, y in points if y * (w[0] * x[0] + w[1] * x[1] + b) / size - least < 0.01]


def moves(points, house):
    w, b = train(points, 300, 0.1, 0.01)
    w2, b2 = train([one for one in points if one[0] != house], 300, 0.1, 0.01)
    return max(abs(w[0] - w2[0]), abs(w[1] - w2[1]), abs(b - b2))
```
```python answer houses-with-their-kinds
import math

WEST = [(-2, -1.5), (-2.5, 0.5), (-1, -0.5), (-3, -0.5), (-1.5, 1.5), (-0.5, 1)]
EAST = [(1, -1.5), (2, 0.5), (1.5, 2), (3, -0.5), (0.5, 0), (2, -2)]
HOUSES = [(x, -1) for x in WEST] + [(x, 1) for x in EAST]


def margin(w, b, points):
    return min(y * (w[0] * x[0] + w[1] * x[1] + b) for x, y in points) / math.hypot(*w)


def train(points, steps, rate, price):
    w, b, n = [0.0, 0.0], 0.0, len(points)
    for _ in range(steps):
        short = [(x, y) for x, y in points if y * (w[0] * x[0] + w[1] * x[1] + b) < 1]
        w = [one - rate * (2 * price * one - sum(y * x[i] for x, y in short) / n) for i, one in enumerate(w)]
        b += rate * sum(y for _, y in short) / n
    return w, b


def edge(w, b, points):
    return [one for one in points if abs(margin(w, b, [one]) - margin(w, b, points)) <= 0.01]


def moves(points, house):
    (w, b), (v, c) = [train(some, 300, 0.1, 0.01) for some in (points, [one for one in points if one[0] != house])]
    return max(abs(one - other) for one, other in zip([*w, b], [*v, c]))
```

# Lift it, then cut it
## A line in one number
A cup of tea is good when it is neither too cold nor too hot. Say `t` is how far a cup is from just right, in tens of degrees. Good cups have `t` between -1 and 1, and bad ones lie on both sides.

In one number a line is one cut: "above this, good". No cut says "near the middle, good", so the perceptron never settles.

Give each cup a second number, made from the first: `t²`. Each cup is now a point `(t, t²)` on a curve, and the good ones are low on it. Run the example: a few cups, each with its second number, and one cut on it.

```python example square.py
for t in (-1.8, -0.6, 0.2, 0.7, 1.4):
    kind = 'good' if abs(t) < 1 else 'bad'
    said = 'good' if t * t < 1 else 'bad'
    print(f't = {t:5}   t² = {t * t:5.2f}   it is {kind:4}, and "t² below 1" says {said}')
```

## Let it find the cut
One cut, "t² below 1", sorted every cup, where no cut on `t` alone could. Nothing new was measured. A new input, made from the old one, made the problem easy.

Here the cut was written by hand. Give the lifted cups to the perceptron, and it finds a cut by itself.

![Cups of tea lifted from t alone onto the curve t squared, where one flat cut sorts them](figures/lift.svg)

> **Try it.** Write `lift(t)`, which gives `[t, t * t]`. Will the perceptron be wrong about any lifted cup? Decide, then run.

```python start lift.py
TEAS = [-2.5, -2, -1.6, -0.8, -0.3, 0, 0.5, 0.9, 1.5, 2.2]
CUPS = [(t, 1 if abs(t) < 1 else -1) for t in TEAS]


def score(w, b, x):
    return sum(a * c for a, c in zip(w, x)) + b


def train(points, passes):
    """The perceptron, for points of any number of numbers."""
    w, b = [0.0] * len(points[0][0]), 0.0
    for _ in range(passes):
        wrong = 0
        for x, y in points:
            if y * score(w, b, x) <= 0:
                w, b, wrong = [a + y * c for a, c in zip(w, x)], b + y, wrong + 1
        if wrong == 0:
            break
    return w, b


def mistakes(w, b, points):
    return sum(y * score(w, b, x) <= 0 for x, y in points)


def lift(t):
    return [t]


plain = [([t], y) for t, y in CUPS]
lifted = [(lift(t), y) for t, y in CUPS]
print('on t alone, wrong about', mistakes(*train(plain, 100), plain))
print('lifted, wrong about', mistakes(*train(lifted, 100), lifted))
for x, y in lifted:
    print('@dot cups/' + ('good' if y > 0 else 'bad'), x[0], x[-1])
```
```python tests
check('a cup lifted', lambda: list(lift(2)), [2, 4])
check('a cup below 0', lambda: list(lift(-0.5)), [-0.5, 0.25])
check('on t alone it never settles', lambda: mistakes(*train(plain, 100), plain) > 0)
check('lifted, a line cuts the good cups off', lambda: mistakes(*train([(lift(t), y) for t, y in CUPS], 100), [(lift(t), y) for t, y in CUPS]), 0)
```
```done
Six wrong on `t` alone, none once lifted. The line in two numbers, put back into one, is two cuts: a band in the middle.
```
```python answer
TEAS = [-2.5, -2, -1.6, -0.8, -0.3, 0, 0.5, 0.9, 1.5, 2.2]
CUPS = [(t, 1 if abs(t) < 1 else -1) for t in TEAS]


def score(w, b, x):
    return sum(a * c for a, c in zip(w, x)) + b


def train(points, passes):
    w, b = [0.0] * len(points[0][0]), 0.0
    for _ in range(passes):
        wrong = 0
        for x, y in points:
            if y * score(w, b, x) <= 0:
                w, b, wrong = [a + y * c for a, c in zip(w, x)], b + y, wrong + 1
        if wrong == 0:
            break
    return w, b


def mistakes(w, b, points):
    return sum(y * score(w, b, x) <= 0 for x, y in points)


def lift(t):
    return [t, t * t]


plain = [([t], y) for t, y in CUPS]
```
```python answer a-pair
CUPS = [(t, 1 if abs(t) < 1 else -1) for t in [-2.5, -2, -1.6, -0.8, -0.3, 0, 0.5, 0.9, 1.5, 2.2]]


def score(w, b, x):
    return sum(a * c for a, c in zip(w, x)) + b


def train(points, passes):
    w, b = [0.0] * len(points[0][0]), 0.0
    for _ in range(passes):
        wrong = 0
        for x, y in points:
            if y * score(w, b, x) <= 0:
                w, b, wrong = [a + y * c for a, c in zip(w, x)], b + y, wrong + 1
        if wrong == 0:
            break
    return w, b


def mistakes(w, b, points):
    return sum(y * score(w, b, x) <= 0 for x, y in points)


def lift(t):
    return t, t ** 2


plain = [([t], y) for t, y in CUPS]
```

## A wet patch on the lawn
The same trick, one size up. A sprinkler in the middle of a lawn wets a round patch. Points inside it are wet (+1), and those further out are dry (-1).

No straight line in the plane puts a ring of dry points on one side and the wet middle on the other. Lift each point `(x, y)` to three numbers, `(x, y, x² + y²)`. (Here `y` is a place on the lawn, and not a kind.) The third is the square of its distance from the middle. Now a flat cut in three numbers, "the third below 1", is the round patch.

![The lawn seen from above: the flat cut on the third number, x squared plus y squared below 1, is a circle](figures/lawn.svg)

> **Then.** Write `lift2(p)`, and train the same perceptron on the lifted points. Then look at what it says of points it was not given.

```python start lawn.py on
WET = [(0, 0), (0.5, 0.3), (-0.4, 0.5), (0.2, -0.6),
       (-0.6, -0.3), (0.6, -0.2), (-0.2, -0.2), (0.1, 0.7)]
DRY = [(1.5, 0), (-1.4, 0.3), (0, 1.5), (0.2, -1.6), (1.1, 1.1), (-1.0, -1.2),
       (1.3, -0.9), (-1.2, 1.0), (1.6, 0.6), (-1.6, -0.4), (0.6, 1.4), (-0.5, -1.5)]
LAWN = [(p, 1) for p in WET] + [(p, -1) for p in DRY]


def lift2(p):
    return list(p)


w, b = train([(lift2(p), y) for p, y in LAWN], 1000)
print('flat in the plane, wrong about', mistakes(*train(LAWN, 100), LAWN))
print('lifted, wrong about', mistakes(w, b, [(lift2(p), y) for p, y in LAWN]))
for i in range(-8, 9):
    for j in range(-8, 9):
        p = (i / 4, j / 4)
        print('@dot lawn/' + ('wet' if score(w, b, lift2(p)) > 0 else 'dry'), *p)
```
```python tests
check('a point lifted', lambda: list(lift2((3, 4))), [3, 4, 25])
check('flat in the plane, it never settles', lambda: mistakes(*train(LAWN, 100), LAWN) > 0)
_w, _b = train([(lift2(p), y) for p, y in LAWN], 1000)
check('lifted, it sorts the lawn', lambda: mistakes(_w, _b, [(lift2(p), y) for p, y in LAWN]), 0)
check('the middle is wet, the corners dry', lambda: [score(_w, _b, lift2(p)) > 0 for p in ((0.1, 0.1), (2, 2), (-2, 2))], [True, False, False])
```
```done
A round patch, drawn by a flat cut. Lifting to more numbers is how a straight learner draws curves.
```
```python answer
TEAS = [-2.5, -2, -1.6, -0.8, -0.3, 0, 0.5, 0.9, 1.5, 2.2]
CUPS = [(t, 1 if abs(t) < 1 else -1) for t in TEAS]
WET = [(0, 0), (0.5, 0.3), (-0.4, 0.5), (0.2, -0.6),
       (-0.6, -0.3), (0.6, -0.2), (-0.2, -0.2), (0.1, 0.7)]
DRY = [(1.5, 0), (-1.4, 0.3), (0, 1.5), (0.2, -1.6), (1.1, 1.1), (-1.0, -1.2),
       (1.3, -0.9), (-1.2, 1.0), (1.6, 0.6), (-1.6, -0.4), (0.6, 1.4), (-0.5, -1.5)]
LAWN = [(p, 1) for p in WET] + [(p, -1) for p in DRY]


def score(w, b, x):
    return sum(a * c for a, c in zip(w, x)) + b


def train(points, passes):
    w, b = [0.0] * len(points[0][0]), 0.0
    for _ in range(passes):
        wrong = 0
        for x, y in points:
            if y * score(w, b, x) <= 0:
                w, b, wrong = [a + y * c for a, c in zip(w, x)], b + y, wrong + 1
        if wrong == 0:
            break
    return w, b


def mistakes(w, b, points):
    return sum(y * score(w, b, x) <= 0 for x, y in points)


def lift(t):
    return [t, t * t]


def lift2(p):
    return [p[0], p[1], p[0] ** 2 + p[1] ** 2]
```
```python answer in-round-brackets
WET = [(0, 0), (0.5, 0.3), (-0.4, 0.5), (0.2, -0.6),
       (-0.6, -0.3), (0.6, -0.2), (-0.2, -0.2), (0.1, 0.7)]
DRY = [(1.5, 0), (-1.4, 0.3), (0, 1.5), (0.2, -1.6), (1.1, 1.1), (-1.0, -1.2),
       (1.3, -0.9), (-1.2, 1.0), (1.6, 0.6), (-1.6, -0.4), (0.6, 1.4), (-0.5, -1.5)]
LAWN = [(p, 1) for p in WET] + [(p, -1) for p in DRY]


def score(w, b, x):
    return sum(a * c for a, c in zip(w, x)) + b


def train(points, passes):
    w, b = [0.0] * len(points[0][0]), 0.0
    for _ in range(passes):
        wrong = 0
        for x, y in points:
            if y * score(w, b, x) <= 0:
                w, b, wrong = [a + y * c for a, c in zip(w, x)], b + y, wrong + 1
        if wrong == 0:
            break
    return w, b


def mistakes(w, b, points):
    return sum(y * score(w, b, x) <= 0 for x, y in points)


def lift2(p):
    x, y = p
    return (x, y, x * x + y * y)
```

## Compare, never lift
The perceptron's `w` only ever grows by lifted points it got wrong, each added with its `y`. So its score for a new point `z` is a sum of products `lift2(p) · lift2(z)`.

It needs no lifted points, then, only those products. Keep a **count** for each point, of how often it was added. The score is `sum(count · y · k(p, z)) + b`, with `k(p, z) = lift2(p) · lift2(z)`.

```diagram
across
title: Two ways to one score: lift the new point and take the line, or compare it with the points the perceptron added
z[A new point z]:::0 --> lifted(Lifted to three numbers):::1
lifted -- times w, plus b --> score[Its score]:::3
z --> alike(How alike z is to each point added, by k):::2
alike -- times count and y, added, plus b --> score
```

<!-- cell -->

That `k` is a **kernel**: how alike two points are, as the dot product of their lifts measures it. This one comes to `p · z + |p|² · |z|²`, with no lift made, where `|p|²` is the `x² + y²` of `p`. (Not the small grid of a picture's filter: the word has many uses.)

**In practice.** Kernels let a support vector machine draw curved borders while it trains as if they were straight. Comparing every pair is also why they grow slow on large data: a million rows make a million million pairs.

> **Then.** Write `kernel(p, z)` without calling `lift2`, and `kernel_score(counts, b, points, z)`. Does it choose as the lifted perceptron does?

```python start kernel.py on
def kernel(p, z):
    """lift2(p) · lift2(z), worked out without making either."""
    return 0.0  # placeholder: replace this line


def kernel_score(counts, b, points, z):
    """Each point's count, times its y, times how alike it is to z, added up, and b."""
    return 0.0  # placeholder: replace this line


def kernel_train(points, passes):
    counts, b = [0] * len(points), 0.0
    for _ in range(passes):
        wrong = 0
        for at, (x, y) in enumerate(points):
            if y * kernel_score(counts, b, points, x) <= 0:
                counts[at], b, wrong = counts[at] + 1, b + y, wrong + 1
        if wrong == 0:
            break
    return counts, b


counts, kb = kernel_train(LAWN, 1000)
print('how often each point was added:', counts)
w, b = train([(lift2(p), y) for p, y in LAWN], 1000)
grid = [(i / 5, j / 5) for i in range(-10, 11) for j in range(-10, 11)]
same = sum((score(w, b, lift2(z)) > 0) == (kernel_score(counts, kb, LAWN, z) > 0) for z in grid)
print('the same choice at', same, 'of', len(grid), 'points')
```
```python tests
_pairs = (((1, 2), (3, -1)), ((0.5, 0.5), (-2, 0)), ((0, 0), (4, 4)))
_lifted = lambda p, z: sum(a * c for a, c in zip(lift2(p), lift2(z)))
check('the kernel is the product of the lifts', lambda: [round(kernel(p, z), 6) for p, z in _pairs], [round(_lifted(p, z), 6) for p, z in _pairs])
check('without making a lift', lambda: 'lift2' not in kernel.__code__.co_names)
check('a score from counts', lambda: kernel_score([2, 0], 1.0, [((1, 0), 1), ((0, 1), -1)], (1, 1)), 1 + 2 * 3)
_c, _kb = kernel_train(LAWN, 1000)
check('it sorts the lawn', lambda: sum(y * kernel_score(_c, _kb, LAWN, x) <= 0 for x, y in LAWN), 0)
_w, _b = train([(lift2(p), y) for p, y in LAWN], 1000)
_grid = [(i / 5, j / 5) for i in range(-10, 11) for j in range(-10, 11)]
check('the same choice as the lifted one everywhere', lambda: all((score(_w, _b, lift2(z)) > 0) == (kernel_score(_c, _kb, LAWN, z) > 0) for z in _grid))
check('only a few points were ever added', lambda: sum(one > 0 for one in _c), 3)
```
```done
The same choices at all 441 points, and not one lifted point made. Three of the 20 points were ever added: everything it knows is how alike a new point is to those three.
```
```python answer
TEAS = [-2.5, -2, -1.6, -0.8, -0.3, 0, 0.5, 0.9, 1.5, 2.2]
CUPS = [(t, 1 if abs(t) < 1 else -1) for t in TEAS]
WET = [(0, 0), (0.5, 0.3), (-0.4, 0.5), (0.2, -0.6),
       (-0.6, -0.3), (0.6, -0.2), (-0.2, -0.2), (0.1, 0.7)]
DRY = [(1.5, 0), (-1.4, 0.3), (0, 1.5), (0.2, -1.6), (1.1, 1.1), (-1.0, -1.2),
       (1.3, -0.9), (-1.2, 1.0), (1.6, 0.6), (-1.6, -0.4), (0.6, 1.4), (-0.5, -1.5)]
LAWN = [(p, 1) for p in WET] + [(p, -1) for p in DRY]


def score(w, b, x):
    return sum(a * c for a, c in zip(w, x)) + b


def train(points, passes):
    w, b = [0.0] * len(points[0][0]), 0.0
    for _ in range(passes):
        wrong = 0
        for x, y in points:
            if y * score(w, b, x) <= 0:
                w, b, wrong = [a + y * c for a, c in zip(w, x)], b + y, wrong + 1
        if wrong == 0:
            break
    return w, b


def mistakes(w, b, points):
    return sum(y * score(w, b, x) <= 0 for x, y in points)


def lift(t):
    return [t, t * t]


def lift2(p):
    return [p[0], p[1], p[0] ** 2 + p[1] ** 2]


def kernel(p, z):
    return p[0] * z[0] + p[1] * z[1] + (p[0] ** 2 + p[1] ** 2) * (z[0] ** 2 + z[1] ** 2)


def kernel_score(counts, b, points, z):
    return sum(count * y * kernel(x, z) for count, (x, y) in zip(counts, points)) + b


def kernel_train(points, passes):
    counts, b = [0] * len(points), 0.0
    for _ in range(passes):
        wrong = 0
        for at, (x, y) in enumerate(points):
            if y * kernel_score(counts, b, points, x) <= 0:
                counts[at], b, wrong = counts[at] + 1, b + y, wrong + 1
        if wrong == 0:
            break
    return counts, b
```

## A lift too large to make
A kernel can be anything that says how alike two points are, as long as some lift lies behind it. One is used more than any other, the **Gaussian**: `exp(-|p - z|²)`. It is 1 for a point and itself, and falls towards 0 as they move apart.

The lift behind it has endlessly many numbers, and nobody could make it. The kernel perceptron never needs to.

<!-- cell -->

Here are points of two kinds in four corners: one kind where `x` and `y` have the same sign, the other where they differ. The lift to `x² + y²` cannot see that.

> **Further.** Write `gauss(p, z)`, and `share_right(counts, b, points, k, tests)`: the share of `tests`, each a point and its kind, that the kernel `k` gets right, where only a score above 0 says +1. Decide first whether the lawn's kernel will sort the corners.

```python start corners.py on
import math

SAME = [(0.5, 0.6), (1.2, 0.4), (0.8, 1.3), (-0.6, -0.5), (-1.1, -0.9), (-0.4, -1.3)]
DIFFER = [(-0.5, 0.7), (-1.2, 0.3), (-0.9, 1.2), (0.6, -0.4), (1.0, -1.1), (0.3, -1.4)]
CORNERS = [(p, 1) for p in SAME] + [(p, -1) for p in DIFFER]
STEPS = [i for i in range(-6, 7) if i]
FRESH = [((i / 4, j / 4), 1 if i * j > 0 else -1) for i in STEPS for j in STEPS]


def gauss(p, z):
    """How alike two points are: 1 for one point and itself, nearly 0 far apart."""
    return 0.0


def score_with(k, counts, b, points, z):
    return sum(count * y * k(x, z) for count, (x, y) in zip(counts, points)) + b


def train_with(k, points, passes):
    counts, b = [0] * len(points), 0.0
    for _ in range(passes):
        wrong = 0
        for at, (x, y) in enumerate(points):
            if y * score_with(k, counts, b, points, x) <= 0:
                counts[at], b, wrong = counts[at] + 1, b + y, wrong + 1
        if wrong == 0:
            break
    return counts, b


def share_right(counts, b, points, k, tests):
    return 0.0


for name, k in (('the lawn\'s kernel', kernel), ('the Gaussian', gauss)):
    counts, b = train_with(k, CORNERS, 100)
    print(name, ': right about', share_right(counts, b, CORNERS, k, CORNERS), 'of the corners,',
          share_right(counts, b, CORNERS, k, FRESH), 'of fresh points')
counts, b = train_with(gauss, CORNERS, 100)
for (x, y), _ in FRESH:
    kind = 'same' if score_with(gauss, counts, b, CORNERS, (x, y)) > 0 else 'differ'
    print('@dot corners/' + kind, x, y)
```
```python tests
check('a point is like itself', lambda: gauss((1, 2), (1, 2)), 1.0)
check('one apart', lambda: gauss((0, 0), (1, 0)), math.exp(-1))
check('far apart, nearly nothing', lambda: gauss((0, 0), (3, 4)) < 1e-10)
check('the share right', lambda: share_right([1, 0], 0.0, [((1, 0), 1), ((-1, 0), -1)], kernel, [((2, 0), 1), ((-2, 0), -1)]), 0.5)
check('a score of 0 does not say +1', lambda: share_right([0], 0.0, [((1, 0), 1)], kernel, [((2, 0), 1)]), 0.0)
_k1 = train_with(kernel, CORNERS, 100)
check('the lawn\'s kernel cannot sort the corners', lambda: share_right(*_k1, CORNERS, kernel, CORNERS) < 1)
_k2 = train_with(gauss, CORNERS, 100)
check('the Gaussian sorts them all', lambda: share_right(*_k2, CORNERS, gauss, CORNERS), 1.0)
check('and nearly every fresh point', lambda: share_right(*_k2, CORNERS, gauss, FRESH) > 0.95)
```
```done
A lift of endlessly many numbers, and not one of them made: only twelve points, compared. A support vector machine with this kernel does the same, keeping only the points on its road's edge.
```
```python answer
import math

WET = [(0, 0), (0.5, 0.3), (-0.4, 0.5), (0.2, -0.6),
       (-0.6, -0.3), (0.6, -0.2), (-0.2, -0.2), (0.1, 0.7)]
DRY = [(1.5, 0), (-1.4, 0.3), (0, 1.5), (0.2, -1.6), (1.1, 1.1), (-1.0, -1.2),
       (1.3, -0.9), (-1.2, 1.0), (1.6, 0.6), (-1.6, -0.4), (0.6, 1.4), (-0.5, -1.5)]
LAWN = [(p, 1) for p in WET] + [(p, -1) for p in DRY]
SAME = [(0.5, 0.6), (1.2, 0.4), (0.8, 1.3), (-0.6, -0.5), (-1.1, -0.9), (-0.4, -1.3)]
DIFFER = [(-0.5, 0.7), (-1.2, 0.3), (-0.9, 1.2), (0.6, -0.4), (1.0, -1.1), (0.3, -1.4)]
CORNERS = [(p, 1) for p in SAME] + [(p, -1) for p in DIFFER]
STEPS = [i for i in range(-6, 7) if i]
FRESH = [((i / 4, j / 4), 1 if i * j > 0 else -1) for i in STEPS for j in STEPS]


def kernel(p, z):
    return p[0] * z[0] + p[1] * z[1] + (p[0] ** 2 + p[1] ** 2) * (z[0] ** 2 + z[1] ** 2)


def gauss(p, z):
    return math.exp(-((p[0] - z[0]) ** 2 + (p[1] - z[1]) ** 2))


def score_with(k, counts, b, points, z):
    return sum(count * y * k(x, z) for count, (x, y) in zip(counts, points)) + b


def train_with(k, points, passes):
    counts, b = [0] * len(points), 0.0
    for _ in range(passes):
        wrong = 0
        for at, (x, y) in enumerate(points):
            if y * score_with(k, counts, b, points, x) <= 0:
                counts[at], b, wrong = counts[at] + 1, b + y, wrong + 1
        if wrong == 0:
            break
    return counts, b


def share_right(counts, b, points, k, tests):
    return sum(y * score_with(k, counts, b, points, x) > 0 for x, y in tests) / len(tests)
```

# Four ways to hold back
## One weight, three pulls
You have met three ways to keep a model from learning by heart: a price on the squares of its weights, a pull of one size on every weight towards 0, and stopping early. Here they are held side by side.

Each acts on a weight its own way. Take one weight of 0.5, and suppose the data does not move it. The squares shrink it by a share each step. The pull on sizes takes the same small amount each step. Stopping early leaves it wherever it stood when learning stopped.

Run the example, and watch the two lines.

```python example pulls.py
squares, sizes = 0.5, 0.5
for step in range(40):
    print('@line squares', step, squares)
    print('@line sizes', step, sizes)
    squares -= 0.05 * 2 * 1.0 * squares      # rate 0.05, strength 1: a share of itself
    sizes -= 0.05 * 0.3                      # rate 0.05, strength 0.3: the same amount each time
print('after 40 steps: squares', round(squares, 3), ' sizes', round(sizes, 3))
```

## One table, four ways
The squares slow down as the weight shrinks, and never reach 0. The pull on sizes goes straight down to 0, and past it, which is for later. Which way is best? Put them side by side, on one data set.

It has 15 inputs and only 20 rows to learn from. Three inputs matter, and twelve are noise. Each way's strength is chosen on 100 rows kept for checking, and only then measured on 1000 fresh rows. The pull on sizes is no part of the slope here: after each step, `clip(w, pull)` moves a weight by `pull` towards 0.

**In practice.** The price on squares is often called ridge, and the pull on sizes the lasso. Many tools offer the two mixed, called the elastic net, for data where nobody knows how many inputs matter.

> **Try it.** Write `choose(kind, seen, checks)`: of `STRENGTHS`, the one whose weights, learned on `seen`, have the least loss on `checks`. Before you run it, write in `GUESS` the way you think does best on the fresh rows.

```python start ways.py
import random

N = 15
SPARSE = [3, -2, 1.5] + [0] * 12        # three inputs matter, and twelve do not
STRENGTHS = [0.01, 0.03, 0.1, 0.3, 1, 3]
GUESS = None                            # 'none', 'squares', 'sizes' or 'early'


def make(n, truth, mixer):
    rows = []
    for _ in range(n):
        x = [mixer.gauss(0, 1) for _ in range(N)]
        rows.append((x, sum(a * b for a, b in zip(truth, x)) + mixer.gauss(0, 1)))
    return rows


def rows_for(truth, n=20):
    """Rows to learn from, rows to check on, and fresh rows: the same draws for any truth."""
    mixer = random.Random(16)
    return make(n, truth, mixer), make(100, truth, mixer), make(1000, truth, mixer)


def loss(w, rows):
    return sum((sum(a * b for a, b in zip(w, x)) - y) ** 2 for x, y in rows) / len(rows)


def clip(w, pull):
    return w - pull if w > 0 else w + pull if w < 0 else 0.0


def learn(rows, kind='none', strength=0.0, steps=500, rate=0.05):
    """The weights after so many steps, and the weights after each step."""
    w, path = [0.0] * N, []
    for _ in range(steps):
        errors = [sum(a * b for a, b in zip(w, x)) - y for x, y in rows]
        for i in range(N):
            slope = 2 * sum(e * x[i] for e, (x, _) in zip(errors, rows)) / len(rows)
            if kind == 'squares':
                slope += 2 * strength * w[i]
            w[i] -= rate * slope
            if kind == 'sizes':
                w[i] = clip(w[i], rate * strength)
        path.append(list(w))
    return w, path


def early(seen, checks):
    """No price: the weights of the step that did best on the checks."""
    return min(learn(seen)[1], key=lambda w: loss(w, checks))


def choose(kind, seen, checks):
    return STRENGTHS[0]


seen, checks, fresh = rows_for(SPARSE)
print('none   ', round(loss(learn(seen)[0], fresh), 2))
for kind in ('squares', 'sizes'):
    strength = choose(kind, seen, checks)
    print(kind, strength, round(loss(learn(seen, kind, strength)[0], fresh), 2))
print('early  ', round(loss(early(seen, checks), fresh), 2))
```
```python tests
_seen, _checks, _fresh = rows_for(SPARSE)
check('the strength for squares', lambda: choose('squares', _seen, _checks), 0.1)
check('the strength for sizes', lambda: choose('sizes', _seen, _checks), 0.3)
check('it chooses on the checks it is given', lambda: choose('squares', _seen, _seen), 0.01)
check('you guessed before it ran', lambda: GUESS in ('none', 'squares', 'sizes', 'early'))
check('and the best on fresh rows is', lambda: GUESS, 'sizes')
```
```done
No price: 7.3. Squares and stopping early: 3.3 each. Sizes: 1.3, near the floor of 1 that the noise sets. Where most inputs are noise, the way that can say "this one is nothing" wins.
```
```python answer
import random

N = 15
SPARSE = [3, -2, 1.5] + [0] * 12
STRENGTHS = [0.01, 0.03, 0.1, 0.3, 1, 3]
GUESS = 'sizes'


def make(n, truth, mixer):
    rows = []
    for _ in range(n):
        x = [mixer.gauss(0, 1) for _ in range(N)]
        rows.append((x, sum(a * b for a, b in zip(truth, x)) + mixer.gauss(0, 1)))
    return rows


def rows_for(truth, n=20):
    mixer = random.Random(16)
    return make(n, truth, mixer), make(100, truth, mixer), make(1000, truth, mixer)


def loss(w, rows):
    return sum((sum(a * b for a, b in zip(w, x)) - y) ** 2 for x, y in rows) / len(rows)


def clip(w, pull):
    return w - pull if w > 0 else w + pull if w < 0 else 0.0


def learn(rows, kind='none', strength=0.0, steps=500, rate=0.05):
    w, path = [0.0] * N, []
    for _ in range(steps):
        errors = [sum(a * b for a, b in zip(w, x)) - y for x, y in rows]
        for i in range(N):
            slope = 2 * sum(e * x[i] for e, (x, _) in zip(errors, rows)) / len(rows)
            if kind == 'squares':
                slope += 2 * strength * w[i]
            w[i] -= rate * slope
            if kind == 'sizes':
                w[i] = clip(w[i], rate * strength)
        path.append(list(w))
    return w, path


def early(seen, checks):
    return min(learn(seen)[1], key=lambda w: loss(w, checks))


def choose(kind, seen, checks):
    return min(STRENGTHS, key=lambda strength: loss(learn(seen, kind, strength)[0], checks))
```

## Landing on 0
The last step's table, each way on the fresh rows:

| Way | Loss on fresh rows |
|---|---:|
| No price | 7.30 |
| Squares | 3.33 |
| Stopping early | 3.33 |
| Sizes | 1.33 |

The floor is 1, the noise in the rows. Now run this before you mend anything, and look at the weights the pull on sizes leaves. Twelve inputs are noise, so twelve weights ought to be 0. Not one is.

Each step the pull moves a small weight by `pull`, and where it was nearer 0 than that, it jumps over to the other side. Next step it is pulled back. It hops around 0 for ever. The line chart follows one such weight.

```sim
// One weight of noise under two pulls: the price on squares shrinks it by a tenth of itself each step and never reaches 0; the pull on sizes takes the same amount each step, and without the clip it jumps past 0 and hops around it for ever. Turn the clip on, and it lands on 0 and stays.
simContract(
  {
    model: {
      meta: {
        params: [
          { name: 'pull', kind: 'number', default: 0.03, range: [0.005, 0.1, 0.005], says: 'How far the pull on sizes moves the weight each step' },
          { name: 'clip', kind: 'flag', default: false, says: 'A pull may bring the weight to 0, never past it' },
        ],
        measures: [{ name: 'squares' }, { name: 'sizes' }],
      },
      init: (params) => ({ pull: params.pull, clip: params.clip, squares: 0.5, sizes: 0.5, seen: [[0.5, 0.5]], steps: 0 }),
      step(state) {
        const squares = state.squares * (1 - 0.1);
        const sign = Math.sign(state.sizes);
        const moved = state.sizes - sign * state.pull;
        const sizes = state.clip && Math.abs(state.sizes) <= state.pull ? 0 : moved;
        const seen = [...state.seen, [squares, sizes]].slice(-120);
        return { ...state, squares, sizes, seen, steps: state.steps + 1 };
      },
      measures: (state) => ({ squares: state.squares, sizes: state.sizes }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const pad = 30;
        const zero = view.height / 2 + 40;
        const y = (w) => zero - (w / 0.6) * (zero - 46);
        const x = (at) => pad + (at / 119) * (view.width - 2 * pad);
        c.strokeStyle = view.look.line;
        c.beginPath();
        c.moveTo(pad, zero + 0.5);
        c.lineTo(view.width - pad, zero + 0.5);
        c.stroke();
        c.fillStyle = view.look.dim;
        c.font = '12px sans-serif';
        c.fillText('0', 8, zero + 4);
        c.fillText('0.5', 4, y(0.5) + 4);
        [['squares', 0, view.look.inks[0]], ['sizes', 1, view.look.inks[1]]].forEach(([name, at, ink]) => {
          c.strokeStyle = ink;
          c.lineWidth = 2;
          c.beginPath();
          state.seen.forEach((one, i) => (i ? c.lineTo(x(i), y(one[at])) : c.moveTo(x(i), y(one[at]))));
          c.stroke();
          c.lineWidth = 1;
          c.fillStyle = ink;
          c.fillText(name, view.width - pad - 50, at ? zero + 30 : zero + 16);
        });
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const lands = state.sizes === 0 ? 'the pull on sizes has landed on 0' : `the pull on sizes is at ${state.sizes.toFixed(3)}`;
        c.fillText(`Step ${state.steps}: the squares are at ${state.squares.toFixed(3)},`, pad, 16);
        c.fillText(`${lands}.`, pad, 33);
      },
      says: (state) => `After ${state.steps} steps the squares leave ${state.squares.toFixed(3)} and the pull on sizes ${state.sizes.toFixed(3)}.`,
    },
  },
  { title: 'Two pulls on one weight', steps: 120, rate: 10, charts: ['sizes'] },
);
```

The mend is the drawing's `clip`: a pull may bring a weight to 0, never past it. Where a weight is within `pull` of 0, it becomes 0.

> **Then.** Mend `clip(w, pull)`, and write `zeros(w)`: how many weights are exactly 0. Run it again after the mend.

```python start land.py on
def zeros(w):
    return 0


w, path = learn(seen, 'sizes', 0.3)
for step, one in enumerate(path[-40:]):
    print('@line one-useless-weight', step, one[5])
print('weights at exactly 0:', zeros(w))
print([round(one, 3) for one in w])
```
```python tests
check('far from 0, it moves by the pull', lambda: (clip(0.5, 0.2), clip(-0.5, 0.2)), (0.3, -0.3))
check('it may land on 0', lambda: (clip(0.1, 0.2), clip(-0.1, 0.2), clip(0.0, 0.2)), (0.0, 0.0, 0.0))
check('zeros counts what is exactly 0', lambda: zeros([0.0, 0.001, -0.0, 3]), 2)
_seen, _checks, _fresh = rows_for(SPARSE)
check('eight useless weights land on 0', lambda: zeros(learn(_seen, 'sizes', 0.3)[0][3:]), 8)
check('the three that matter do not', lambda: zeros(learn(_seen, 'sizes', 0.3)[0][:3]), 0)
check('the squares leave none at 0', lambda: zeros(learn(_seen, 'squares', 0.1)[0]), 0)
```
```done
Eight inputs are now plainly nothing, and could be left out of the model, and out of what is measured. The other four are noise too, but in these 20 rows they happen to look useful. The squares only make weights small, never 0.
```
```python answer
import random

N = 15
SPARSE = [3, -2, 1.5] + [0] * 12
STRENGTHS = [0.01, 0.03, 0.1, 0.3, 1, 3]
GUESS = 'sizes'


def make(n, truth, mixer):
    rows = []
    for _ in range(n):
        x = [mixer.gauss(0, 1) for _ in range(N)]
        rows.append((x, sum(a * b for a, b in zip(truth, x)) + mixer.gauss(0, 1)))
    return rows


def rows_for(truth, n=20):
    mixer = random.Random(16)
    return make(n, truth, mixer), make(100, truth, mixer), make(1000, truth, mixer)


def loss(w, rows):
    return sum((sum(a * b for a, b in zip(w, x)) - y) ** 2 for x, y in rows) / len(rows)


def clip(w, pull):
    return w - pull if w > pull else w + pull if w < -pull else 0.0


def learn(rows, kind='none', strength=0.0, steps=500, rate=0.05):
    w, path = [0.0] * N, []
    for _ in range(steps):
        errors = [sum(a * b for a, b in zip(w, x)) - y for x, y in rows]
        for i in range(N):
            slope = 2 * sum(e * x[i] for e, (x, _) in zip(errors, rows)) / len(rows)
            if kind == 'squares':
                slope += 2 * strength * w[i]
            w[i] -= rate * slope
            if kind == 'sizes':
                w[i] = clip(w[i], rate * strength)
        path.append(list(w))
    return w, path


def early(seen, checks):
    return min(learn(seen)[1], key=lambda w: loss(w, checks))


def choose(kind, seen, checks):
    return min(STRENGTHS, key=lambda strength: loss(learn(seen, kind, strength)[0], checks))


def zeros(w):
    return sum(one == 0 for one in w)


seen, checks, fresh = rows_for(SPARSE)
```

## When every input matters a little
Now the same inputs with another truth, the weights the answers are made from: all 15 inputs matter, each by a little. There is nothing to throw out.

The pull on sizes is built to say "this one is nothing", and here that is never so. The squares only shrink, and stopping early only holds back.

> **Then.** Write `table(truth)`: make that truth's own rows with `rows_for`, and give the four ways' losses on the fresh ones, each with its strength chosen on the checks. Before you run it, write in `WORST` which of `'squares'`, `'sizes'` and `'early'` you think does worst now.

```python start dense.py on
DENSE = [-0.55, 0.92, 0.63, -0.8, -1.0, 0.9, 0.77, 0.75,
         -0.94, 0.73, 0.95, 0.95, -0.78, -0.62, -0.66]
WORST = None


def table(truth):
    """{'none': …, 'squares': …, 'sizes': …, 'early': …}: each way's loss on the fresh rows."""
    return {}


for name, truth in (('three matter', SPARSE), ('all matter', DENSE)):
    print(name, {kind: round(value, 2) for kind, value in table(truth).items()})
```
```python tests
_sparse, _dense = table(SPARSE), table(DENSE)
check('three matter', lambda: {kind: round(value, 2) for kind, value in _sparse.items()}, {'none': 7.3, 'squares': 3.33, 'sizes': 1.33, 'early': 3.33})
check('all matter', lambda: {kind: round(value, 2) for kind, value in _dense.items()}, {'none': 7.54, 'squares': 2.3, 'sizes': 5.6, 'early': 2.14})
check('you guessed before it ran', lambda: WORST in ('squares', 'sizes', 'early'))
check('and the worst of the three now is', lambda: WORST, 'sizes')
```
```done
The winner of one table is the worst price of the next. No way of holding back is best: each assumes something about the truth, and the check rows say which assumption fits.
```
```python answer
import random

N = 15
SPARSE = [3, -2, 1.5] + [0] * 12
DENSE = [-0.55, 0.92, 0.63, -0.8, -1.0, 0.9, 0.77, 0.75,
         -0.94, 0.73, 0.95, 0.95, -0.78, -0.62, -0.66]
STRENGTHS = [0.01, 0.03, 0.1, 0.3, 1, 3]
GUESS = 'sizes'
WORST = 'sizes'


def make(n, truth, mixer):
    rows = []
    for _ in range(n):
        x = [mixer.gauss(0, 1) for _ in range(N)]
        rows.append((x, sum(a * b for a, b in zip(truth, x)) + mixer.gauss(0, 1)))
    return rows


def rows_for(truth, n=20):
    mixer = random.Random(16)
    return make(n, truth, mixer), make(100, truth, mixer), make(1000, truth, mixer)


def loss(w, rows):
    return sum((sum(a * b for a, b in zip(w, x)) - y) ** 2 for x, y in rows) / len(rows)


def clip(w, pull):
    return w - pull if w > pull else w + pull if w < -pull else 0.0


def learn(rows, kind='none', strength=0.0, steps=500, rate=0.05):
    w, path = [0.0] * N, []
    for _ in range(steps):
        errors = [sum(a * b for a, b in zip(w, x)) - y for x, y in rows]
        for i in range(N):
            slope = 2 * sum(e * x[i] for e, (x, _) in zip(errors, rows)) / len(rows)
            if kind == 'squares':
                slope += 2 * strength * w[i]
            w[i] -= rate * slope
            if kind == 'sizes':
                w[i] = clip(w[i], rate * strength)
        path.append(list(w))
    return w, path


def early(seen, checks):
    return min(learn(seen)[1], key=lambda w: loss(w, checks))


def choose(kind, seen, checks):
    return min(STRENGTHS, key=lambda strength: loss(learn(seen, kind, strength)[0], checks))


def zeros(w):
    return sum(one == 0 for one in w)


def table(truth):
    seen, checks, fresh = rows_for(truth)
    out = {'none': loss(learn(seen)[0], fresh)}
    for kind in ('squares', 'sizes'):
        out[kind] = loss(learn(seen, kind, choose(kind, seen, checks))[0], fresh)
    out['early'] = loss(early(seen, checks), fresh)
    return out
```

## More rows, less to hold back
Every table so far had 20 rows for 15 weights. That is barely more rows than numbers to find, and with no price the weights come to fit the noise of these rows too.

Give it more rows, and the noise starts to cancel out by itself. How much does a price still buy then?

Where every input mattered a little, the last step's table came out so:

| Way | Loss on fresh rows |
|---|---:|
| No price | 7.54 |
| Stopping early | 2.14 |
| Squares | 2.30 |
| Sizes | 5.60 |

> **Further.** Write `gain(truth, n)`: with `n` rows to learn from, the loss of no price on the fresh rows, less the lower of the losses of squares and sizes there, each with its strength chosen on the checks. Before you run it, decide: where three inputs matter, will a price still save more than 1 with 40 rows? Write `True` or `False` in `AT_40`.

```python start rows.py on
AT_40 = None


def gain(truth, n):
    """What the better price saves on the fresh rows, against none, with n rows to learn from."""
    return 0.0


for n in (20, 25, 30, 40):
    print('@line what-a-price-saves', n, gain(SPARSE, n))
```
```python tests
_twenty, _forty = gain(SPARSE, 20), gain(SPARSE, 40)
check('with 20 rows', lambda: round(_twenty, 2), 5.97)
check('with 40 rows', lambda: round(_forty, 2), 0.46)
_all_matter = [-0.55, 0.92, 0.63, -0.8, -1.0, 0.9, 0.77, 0.75, -0.94, 0.73, 0.95, 0.95, -0.78, -0.62, -0.66]
check('where every input matters, with 12 rows: squares or sizes alone, each strength chosen on the checks', lambda: round(gain(_all_matter, 12), 2), 2.0)
check('you decided before it ran', lambda: AT_40 in (True, False))
check('and with 40 rows it saves more than 1:', lambda: AT_40, _forty > 1)
```
```done
From six down to under a half, by adding twenty rows. Holding back matters most where the rows are few for what is to be learned.
```
```python answer
import random

N = 15
SPARSE = [3, -2, 1.5] + [0] * 12
STRENGTHS = [0.01, 0.03, 0.1, 0.3, 1, 3]
AT_40 = False


def make(n, truth, mixer):
    rows = []
    for _ in range(n):
        x = [mixer.gauss(0, 1) for _ in range(N)]
        rows.append((x, sum(a * b for a, b in zip(truth, x)) + mixer.gauss(0, 1)))
    return rows


def rows_for(truth, n=20):
    mixer = random.Random(16)
    return make(n, truth, mixer), make(100, truth, mixer), make(1000, truth, mixer)


def loss(w, rows):
    return sum((sum(a * b for a, b in zip(w, x)) - y) ** 2 for x, y in rows) / len(rows)


def clip(w, pull):
    return w - pull if w > pull else w + pull if w < -pull else 0.0


def learn(rows, kind='none', strength=0.0, steps=500, rate=0.05):
    w, path = [0.0] * N, []
    for _ in range(steps):
        errors = [sum(a * b for a, b in zip(w, x)) - y for x, y in rows]
        for i in range(N):
            slope = 2 * sum(e * x[i] for e, (x, _) in zip(errors, rows)) / len(rows)
            if kind == 'squares':
                slope += 2 * strength * w[i]
            w[i] -= rate * slope
            if kind == 'sizes':
                w[i] = clip(w[i], rate * strength)
        path.append(list(w))
    return w, path


def choose(kind, seen, checks):
    return min(STRENGTHS, key=lambda strength: loss(learn(seen, kind, strength)[0], checks))


def gain(truth, n):
    seen, checks, fresh = rows_for(truth, n)
    none = loss(learn(seen)[0], fresh)
    return none - min(loss(learn(seen, kind, choose(kind, seen, checks))[0], fresh) for kind in ('squares', 'sizes'))
```

## What a price buys
What holding back saves, with more and more rows to learn from, where three inputs matter:

| Rows to learn from | What a price saves |
|---:|---:|
| 20 | 5.97 |
| 25 | 0.69 |
| 30 | 0.60 |
| 40 | 0.46 |
| 60 | 0.28 |
| 80 | 0.26 |

Most of what it buys is gone by the time there are ten more rows than weights.

# On your own: how far the signal reaches
## A mast nobody wrote down
This part ends with no program to begin from: all of it is yours.

Nobody wrote down where the village's radio mast stands, or how far it reaches. What is known: a list of houses, each a point `(x, y)`, +1 with the signal and -1 without. Those with it make a round patch, off the map's middle.

```diagram
across
title: From yes and no to a mast: lift each house, train for room, and read the cut back as a circle
houses[Houses: x, y, and yes or no]:::0 --> lifted(Each lifted to x, y and x² + y²):::1
lifted -- the widest road --> road[w and b]:::2
road -- written as a circle --> circle{The mast and its reach}:::3
```

<!-- cell -->

Write five. `points` are pairs, as before: a point, lifted already, and its +1 or -1.

- `lift(p)`: a point as `[x, y, x² + y²]`.
- `train(points, steps, rate, price)`: the widest road's training, for points of any length.
- `share_right(w, b, points)`: the share on its side. A score of 0 is on neither.
- `mast(w)`: the patch's middle, as a pair, from the cut `w · lift(p) + b = 0` written as a circle.
- `reach(w, b)`: its radius.

A circle round `(mx, my)` with radius `r` is `(x - mx)² + (y - my)² = r²`. Multiplied out, it is `x² + y² - 2·mx·x - 2·my·y + mx² + my² - r² = 0`. Divide the cut by `w[2]`, and the two match term by term.

<!-- cell -->

**In practice.** A learner that finds the smallest ball holding examples of one kind, with room for a few outside it, is called support vector data description. It is used to notice what is new, such as readings unlike any a healthy machine gave.

> **Try it.** Write all five. The checks train on 60 houses: 2000 steps, a rate of 0.01, a price of 0.001.

```python start mast.py
# Nothing is given. Write lift, train, share_right, mast and reach, and try them out here.
```
```python tests
import math
import random


def _houses(n, seed):
    mixer, out = random.Random(seed), []
    while len(out) < n:
        p = (round(mixer.uniform(-3, 3), 2), round(mixer.uniform(-3, 3), 2))
        far = math.dist(p, (1, -0.5))
        if abs(far - 1.8) > 0.3:
            out.append((p, 1 if far < 1.8 else -1))
    return out


_seen = [(lift(p), y) for p, y in _houses(60, 1)]
_fresh = [(lift(p), y) for p, y in _houses(400, 2)]
check('a point lifted', lambda: list(lift((1, 2))), [1, 2, 5])
_two = [((1, 0), 1), ((-1, 0), -1)]
check('one step of training, by hand', lambda: [round(one, 6) for one in train(_two, 1, 0.5, 0.1)[0]], [0.5, 0.0])
check('two steps: a score of 0.5 still falls short of 1', lambda: [round(one, 6) for one in train(_two, 2, 0.5, 0.1)[0]], [0.95, 0.0])
check('after one step the score is just 1, which does not fall short, so the second step moves nothing', lambda: [round(one, 6) for one in train([((1, 0), 1)], 2, 0.5, 0)[0]], [0.5, 0.0])
check('the bias pays no price', lambda: round(train([((1, 0), 1)], 2, 0.25, 0.1)[1], 6), 0.5)
check('a house that pays nothing still counts in the mean', lambda: [round(one, 6) for one in train([((1, 0), 1), ((4, 0), 1)], 2, 0.25, 0.1)[0]], [0.71875, 0.0])
check('the share right', lambda: share_right([1, 0], 0, [((1, 0), 1), ((2, 0), -1), ((-1, 0), -1), ((0, 1), 1)]), 0.5)
check('a circle written out: its middle', lambda: tuple(round(one, 6) for one in mast([2, -1, -1])), (1.0, -0.5))
check('and its radius', lambda: round(reach([2, -1, -1], 1.99), 6), 1.8)
_w, _b = train(_seen, 2000, 0.01, 0.001)
check('every house it learned from is on its side', lambda: share_right(_w, _b, _seen), 1.0)
check('and nearly every fresh one', lambda: share_right(_w, _b, _fresh) > 0.97)
check('the mast, to within 0.2', lambda: math.dist(mast(_w), (1, -0.5)) < 0.2)
check('its reach, to within 0.15', lambda: abs(reach(_w, _b) - 1.8) < 0.15)
check('a higher price makes w shorter', lambda: math.hypot(*train(_seen, 2000, 0.01, 0.3)[0]) < math.hypot(*_w))
```
```done
A mast found from nothing but yes and no, by a straight cut in three numbers. You lifted, trained for room, and read a circle back out of a line. The mast stands at (1, -0.5), and reaches 1.8.
```
```python answer
import math


def lift(p):
    return [p[0], p[1], p[0] ** 2 + p[1] ** 2]


def train(points, steps, rate, price):
    n = len(points[0][0])
    w, b = [0.0] * n, 0.0
    for _ in range(steps):
        slope, bias = [2 * price * one for one in w], 0.0
        for x, y in points:
            if y * (sum(a * c for a, c in zip(w, x)) + b) < 1:
                for i in range(n):
                    slope[i] -= y * x[i] / len(points)
                bias -= y / len(points)
        w = [a - rate * s for a, s in zip(w, slope)]
        b -= rate * bias
    return w, b


def share_right(w, b, points):
    return sum(y * (sum(a * c for a, c in zip(w, x)) + b) > 0 for x, y in points) / len(points)


def mast(w):
    return -w[0] / (2 * w[2]), -w[1] / (2 * w[2])


def reach(w, b):
    x, y = mast(w)
    return math.sqrt(x * x + y * y - b / w[2])
```
```python answer in-round-brackets
def lift(p):
    x, y = p
    return (x, y, x ** 2 + y ** 2)


def score(w, b, x):
    return sum(a * c for a, c in zip(w, x)) + b


def train(points, steps, rate, price):
    w, b = [0.0 for _ in points[0][0]], 0.0
    for _ in range(steps):
        short = [(x, y) for x, y in points if y * score(w, b, x) < 1]
        w = [one - rate * (2 * price * one - sum(y * x[i] for x, y in short) / len(points)) for i, one in enumerate(w)]
        b += rate * sum(y for _, y in short) / len(points)
    return w, b


def share_right(w, b, points):
    return sum((score(w, b, x) > 0) == (y > 0) for x, y in points) / len(points)


def mast(w):
    return [-0.5 * w[0] / w[2], -0.5 * w[1] / w[2]]


def reach(w, b):
    return ((w[0] ** 2 + w[1] ** 2) / (4 * w[2] ** 2) - b / w[2]) ** 0.5
```

## Three houses that say otherwise
Three of the 60 houses reported wrongly: two said they had no signal, and one that it had. No cut puts every house on its side now. The perceptron would never settle.

The hinge does not need every house on its side. A house that lies pays, but the price on `w` and the 57 houses that tell the truth outweigh it. The road stays near where it was, and the liars are left on the wrong side of it, for all to see.

> **Further.** Write `liars(w, b, points)`: the places in the list `points`, lifted as before and counted from 0, of those on the wrong side of the road. The check trains on the 60 houses with three answers turned round, and asks which.

```python start liars.py on
# Write liars here, and try it on houses of your own with a few answers turned round.
```
```python tests
import math
import random


def _houses(n, seed):
    mixer, out = random.Random(seed), []
    while len(out) < n:
        p = (round(mixer.uniform(-3, 3), 2), round(mixer.uniform(-3, 3), 2))
        far = math.dist(p, (1, -0.5))
        if abs(far - 1.8) > 0.3:
            out.append((p, 1 if far < 1.8 else -1))
    return out


_told = [(lift(p), -y if at in (3, 17, 41) else y) for at, (p, y) in enumerate(_houses(60, 1))]
_fresh = [(lift(p), y) for p, y in _houses(400, 2)]
check('on a small road', lambda: liars([1, 0], 0, [((1, 0), 1), ((2, 0), -1), ((-1, 0), -1), ((-3, 0), 1)]), [1, 3])
check('none where all are right', lambda: liars([1, 0], 0, [((1, 0), 1), ((-1, 0), -1)]), [])
_w, _b = train(_told, 2000, 0.01, 0.001)
check('the three that lied', lambda: liars(_w, _b, _told), [3, 17, 41])
check('and fresh houses are still right', lambda: share_right(_w, _b, _fresh) > 0.97)
check('the mast moved, but not far', lambda: math.dist(mast(_w), (1, -0.5)) < 0.3)
```
```done
Three liars among 60, found by the road they could not bend. A learner that leaves room for being wrong can also say which examples it does not believe, and that is often the first place to look in real data.
```
```python answer
import math


def lift(p):
    return [p[0], p[1], p[0] ** 2 + p[1] ** 2]


def train(points, steps, rate, price):
    n = len(points[0][0])
    w, b = [0.0] * n, 0.0
    for _ in range(steps):
        slope, bias = [2 * price * one for one in w], 0.0
        for x, y in points:
            if y * (sum(a * c for a, c in zip(w, x)) + b) < 1:
                for i in range(n):
                    slope[i] -= y * x[i] / len(points)
                bias -= y / len(points)
        w = [a - rate * s for a, s in zip(w, slope)]
        b -= rate * bias
    return w, b


def share_right(w, b, points):
    return sum(y * (sum(a * c for a, c in zip(w, x)) + b) > 0 for x, y in points) / len(points)


def mast(w):
    return -w[0] / (2 * w[2]), -w[1] / (2 * w[2])


def reach(w, b):
    x, y = mast(w)
    return math.sqrt(x * x + y * y - b / w[2])


def liars(w, b, points):
    return [at for at, (x, y) in enumerate(points) if y * (sum(a * c for a, c in zip(w, x)) + b) <= 0]
```
