workspace: reason | Search and reasoning
project: reason2 | 2 · Games

# Two players, one tree
## Max and Min
In a game a second player moves too, and wants the opposite. Call them **Max** and **Min**. When the game ends, a number says how it went: high is good for Max, low is good for Min.

Max takes the move with the highest value, and Min the lowest, each knowing that the other will do the same. That value, worked up from the end of the game, is called **minimax**.

Here is a game of two moves, as a tree. A list is a choice, and a number is an end. Max chooses one of the three lists, then Min chooses a number in it.

```diagram
title: The game of two moves: Max chooses one of three lists, then Min chooses a number in it
r(Max chooses):::0 --> m0(Min chooses):::1
m0 --> e00[7]:::7
m0 --> e01[2]:::7
m0 --> e02[9]:::7
r(Max chooses):::0 --> m1(Min chooses):::1
m1 --> e10[5]:::7
m1 --> e11[6]:::7
m1 --> e12[8]:::7
r(Max chooses):::0 --> m2(Min chooses):::1
m2 --> e20[1]:::7
m2 --> e21[10]:::7
m2 --> e22[4]:::7
```

**In practice.** Outside games, the same rule is used when nothing is known of the chances: take the choice whose worst outcome is best, as if the world were an opponent. It is called the maximin rule.

> **Try it.** By hand, write in `MINS` what Min would take in each of the three lists, and in `ROOT` what the game is worth to Max.

```python start tree.py
TREE = [[7, 2, 9], [5, 6, 8], [1, 10, 4]]

MINS = [None, None, None]
ROOT = None

for at, choice in enumerate(TREE):
    print('Max may go', at, 'and then Min chooses from', choice)
print('worth', ROOT)
```
```python tests
check('what Min takes in each', lambda: MINS, [2, 5, 1])
check('what the game is worth to Max', lambda: ROOT, 5)
```
```done
It is worth 5. The first list holds the 9, and Min would never let Max have it there. Max chooses the list whose worst is best.
```
```python answer
TREE = [[7, 2, 9], [5, 6, 8], [1, 10, 4]]

MINS = [2, 5, 1]
ROOT = 5
```

## Worked up from the ends
A tree can be deeper than two moves, and the rule is the same at every level. At an end, the value is the number there. At a choice, it is the largest of its children's values where Max chooses, and the smallest where Min does, and the two take turns.

A function that calls itself says that in a few lines. `isinstance(tree, list)` is true of a choice, and false of an end.

- Mind whose turn it is below a choice: it is always the other player's.

> **Then.** Write `minimax(tree, maxing)`, where `maxing` says whether Max chooses at the top.

```python start minimax.py
TREE = [[7, 2, 9], [5, 6, 8], [1, 10, 4]]
DEEP = [[[3, 8], [2, 1]], [[4, 4], [9, 2]], [[0, 7], [5, 5]]]


def minimax(tree, maxing):
    return 0


print(minimax(TREE, True), minimax(DEEP, True))
```
```python tests
check('two moves', lambda: minimax([[7, 2, 9], [5, 6, 8], [1, 10, 4]], True), 5)
check('three moves', lambda: minimax(DEEP, True), 5)
check('an end alone', lambda: minimax(4, True), 4)
check('Min choosing at the top', lambda: minimax([[1, 2], [3, 0]], False), 2)
```
```done
Three levels or thirty, the same few lines. All that grows is the time it takes.
```
```python answer
TREE = [[7, 2, 9], [5, 6, 8], [1, 10, 4]]
DEEP = [[[3, 8], [2, 1]], [[4, 4], [9, 2]], [[0, 7], [5, 5]]]


def minimax(tree, maxing):
    if not isinstance(tree, list):
        return tree
    values = [minimax(child, not maxing) for child in tree]
    return max(values) if maxing else min(values)
```

## Which move, not only how good
A player needs a **move**, not a value. The best move for Max is the child whose minimax value is the largest, with Min to choose next.

- Where two moves are worth the same, take the first. A rule for ties, kept always, makes a player you can test.

> **Then.** Write `best_move(tree)`: the place of Max's best move at the top of the tree.

```python start move.py on
def best_move(tree):
    return 0


print('Max goes', best_move(TREE), 'in the shallow tree and', best_move(DEEP), 'in the deep one')
```
```python tests
check('the shallow tree', lambda: best_move(TREE), 1)
check('the deep tree', lambda: best_move(DEEP), 2)
check('a tie goes to the first', lambda: best_move([[3], [1], [3]]), 0)
check('one move only', lambda: best_move([[8, 9]]), 0)
```
```done
The middle list in the first tree. In the deep one the last, where Min can do no better for itself than 5.
```
```python answer
TREE = [[7, 2, 9], [5, 6, 8], [1, 10, 4]]
DEEP = [[[3, 8], [2, 1]], [[4, 4], [9, 2]], [[0, 7], [5, 5]]]


def minimax(tree, maxing):
    if not isinstance(tree, list):
        return tree
    values = [minimax(child, not maxing) for child in tree]
    return max(values) if maxing else min(values)


def best_move(tree):
    values = [minimax(child, False) for child in tree]
    return values.index(max(values))
```

## Who moves first
The same tree, played by the same rules, can be worth something else if the other player chooses first. Then Min picks a list, and Max picks the number in it.

> **Further.** Before you run it, write in `GUESS` what the first tree is worth when Min chooses first. Then run it, and change a wrong guess to what the run shows.

```python start first.py on
GUESS = None

print('Min first:', minimax(TREE, False), '   your guess:', GUESS)
```
```python tests
check('a guess was written', lambda: GUESS is not None, True)
check('what it is worth with Min first', lambda: GUESS, 8)
```
```done
8: Max would take the 9, the 8 or the 10, and Min gives Max the list whose best is least. The order of play is part of the game.
```
```python answer
TREE = [[7, 2, 9], [5, 6, 8], [1, 10, 4]]
DEEP = [[[3, 8], [2, 1]], [[4, 4], [9, 2]], [[0, 7], [5, 5]]]


def minimax(tree, maxing):
    if not isinstance(tree, list):
        return tree
    values = [minimax(child, not maxing) for child in tree]
    return max(values) if maxing else min(values)


def best_move(tree):
    values = [minimax(child, False) for child in tree]
    return values.index(max(values))


GUESS = 8
```

# A game as functions
## The lantern game
A real game is too large to write as a tree. It is written as the parts of a problem instead, with one more: the **utility**, which says at the end who won.

Here is a game for two. A pile of lanterns lies between them. Each in turn takes 1, 2 or 4 lanterns, never 3, and whoever takes the **last** lantern wins.

```diagram
title: A pile of six: each arrow takes 1, 2 or 4, and whoever reaches the empty pile has won
p6(6) --> p5(5)
p6(6) --> p4(4)
p6(6) --> p2(2)
p5(5) --> p4(4)
p5(5) --> p3(3)
p5(5) --> p1(1)
p4(4) --> p3(3)
p4(4) --> p2(2)
p4(4) --> p0(0)
p3(3) --> p2(2)
p3(3) --> p1(1)
p2(2) --> p1(1)
p2(2) --> p0(0)
p1(1) --> p0(0)
p0(0, empty):::3
```

- A state is `(lanterns, who)`, where `who` is the player to move: `'max'` or `'min'`.
- Run it a few times: two players who choose at random.

```python example play.py
import random

def moves(state):
    return [take for take in (1, 2, 4) if take <= state[0]]

def result(state, take):
    lanterns, who = state
    return lanterns - take, 'min' if who == 'max' else 'max'

state = (10, 'max')
while state[0] > 0:
    take = random.choice(moves(state))
    print(state[1], 'takes', take, 'and leaves', state[0] - take)
    state = result(state, take)
print('the game is over, and', state[1], 'is to move with nothing left')
```

## Who won
When the pile is empty, the player to move has nothing to take. The one who moved before them took the last lantern, and won.

- The utility is always said from Max's side: +1 when Max won, -1 when Min won.

**In practice.** Many game programs say each value from the side of the player to move instead, and turn its sign at every level. Then one rule, take the largest, serves both players. This is called negamax.

> **Try it.** Write `utility(state)` for a state where the game is over.

```python start lanterns.py
def moves(state):
    return [take for take in (1, 2, 4) if take <= state[0]]


def result(state, take):
    lanterns, who = state
    return lanterns - take, 'min' if who == 'max' else 'max'


def over(state):
    return state[0] == 0


def utility(state):
    return 0


print('min to move, nothing left:', utility((0, 'min')))
print('max to move, nothing left:', utility((0, 'max')))
```
```python tests
check('Max took the last', lambda: utility((0, 'min')), 1)
check('Min took the last', lambda: utility((0, 'max')), -1)
check('a game played out', lambda: utility(result(result((3, 'max'), 2), 1)), -1)
```
```done
The player to move at the end has lost. Saying it from Max's side always is what lets one search serve both players.
```
```python answer
def moves(state):
    return [take for take in (1, 2, 4) if take <= state[0]]


def result(state, take):
    lanterns, who = state
    return lanterns - take, 'min' if who == 'max' else 'max'


def over(state):
    return state[0] == 0


def utility(state):
    return 1 if state[1] == 'min' else -1
```

## What a pile is worth
Minimax over the game is the tree of the last lesson, made as it goes: the children of a state are the results of its moves.

- `value` gives +1 for a state from which Max can force a win, whoever moves next, and -1 for one from which Min can.
- The program lists the piles that Max loses when Max moves first, whatever Max does.

> **Then.** Write `value(state)`, and look at the piles it lists.

```python start value.py on
def value(state):
    return 0


print('Max loses from', [n for n in range(1, 16) if value((n, 'max')) == -1])
```
```python tests
check('three is lost', lambda: value((3, 'max')), -1)
check('four is won: take them all', lambda: value((4, 'max')), 1)
check('Min to move on six loses', lambda: value((6, 'min')), 1)
check('the lost piles', lambda: [n for n in range(1, 16) if value((n, 'max')) == -1], [3, 6, 9, 12, 15])
```
```done
3, 6, 9, 12, 15. From any of them, every move leaves a pile the other player can win from.
```
```python answer
def moves(state):
    return [take for take in (1, 2, 4) if take <= state[0]]


def result(state, take):
    lanterns, who = state
    return lanterns - take, 'min' if who == 'max' else 'max'


def over(state):
    return state[0] == 0


def utility(state):
    return 1 if state[1] == 'min' else -1


def value(state):
    if over(state):
        return utility(state)
    values = [value(result(state, take)) for take in moves(state)]
    return max(values) if state[1] == 'max' else min(values)
```

## Never work it out twice
From 20 lanterns, the pile of 17 with the same player to move is reached in two ways: 1 and then 2 taken, or 2 and then 1. Smaller piles are reached in many more, and plain minimax works each out again every time. Count the calls: for 20 lanterns it makes over a hundred thousand.

This game has few states and many ways to them. Keep each value once it is known, in a dictionary, and give it back the next time.

| Lanterns | Calls, plain | Calls, with a table |
|---:|---:|---:|
| 4 | 13 | 12 |
| 8 | 127 | 35 |
| 12 | 1208 | 59 |
| 16 | 11460 | 83 |
| 20 | 108689 | 107 |

> **Then.** Make `value` keep what it knows, so that the pile of 20 takes fewer than 200 calls.

```python start kept.py on
CALLS = 0


def value(state):
    global CALLS
    CALLS += 1
    if over(state):
        return utility(state)
    values = [value(result(state, take)) for take in moves(state)]
    return max(values) if state[1] == 'max' else min(values)


print(value((20, 'max')), 'after', CALLS, 'calls')
```
```python tests
def counted(n):
    global CALLS
    CALLS = 0
    got = value((n, 'max'))
    return got, CALLS
check('the same value', lambda: counted(20)[0], 1)
check('fewer than 200 calls', lambda: counted(20)[1] < 200, True)
check('and a pile that is lost', lambda: value((21, 'max')), -1)
```
```done
About a hundred calls instead of over a hundred thousand. Chess programs keep such a table of positions they have seen, for the same reason.
```
```python answer
def moves(state):
    return [take for take in (1, 2, 4) if take <= state[0]]


def result(state, take):
    lanterns, who = state
    return lanterns - take, 'min' if who == 'max' else 'max'


def over(state):
    return state[0] == 0


def utility(state):
    return 1 if state[1] == 'min' else -1


CALLS = 0
KNOWN = {}


def value(state):
    global CALLS
    CALLS += 1
    if state in KNOWN:
        return KNOWN[state]
    if over(state):
        got = utility(state)
    else:
        values = [value(result(state, take)) for take in moves(state)]
        got = max(values) if state[1] == 'max' else min(values)
    KNOWN[state] = got
    return got
```

## A rule with no search
The lost piles came in a pattern. Where a game has one, it can be played with no search at all.

> **Further.** Write `lost(n)` in one line, without calling `value`: whether the player to move on a pile of `n` loses.

```python start rule.py on
def lost(n):
    return False


print([n for n in range(1, 40) if lost(n)])
```
```python tests
check('the piles up to 60 where it differs from the search', lambda: [n for n in range(1, 61) if bool(lost(n)) != (value((n, 'max')) == -1)], [])
```
```done
A multiple of 3. Whatever you take, 1, 2 or 4, the other player takes enough to bring the pile back to a multiple of 3.
```
```python answer
def moves(state):
    return [take for take in (1, 2, 4) if take <= state[0]]


def result(state, take):
    lanterns, who = state
    return lanterns - take, 'min' if who == 'max' else 'max'


def over(state):
    return state[0] == 0


def utility(state):
    return 1 if state[1] == 'min' else -1


CALLS = 0
KNOWN = {}


def value(state):
    global CALLS
    CALLS += 1
    if state in KNOWN:
        return KNOWN[state]
    if over(state):
        got = utility(state)
    else:
        values = [value(result(state, take)) for take in moves(state)]
        got = max(values) if state[1] == 'max' else min(values)
    KNOWN[state] = got
    return got


def lost(n):
    return n % 3 == 0
```

# What need not be looked at
## A branch that cannot matter
Back to the tree of the first lesson. Max has looked at the first two lists, and knows that the middle one is worth 5 to it. In the last list, Min's first number is 1.

Min will give no more than 1 there, whatever else the list holds. Max already has 5, so Max will never go there. The rest of that list can be **skipped**.

That is **alpha-beta pruning**. It keeps two numbers as it goes: **alpha**, the most Max is sure of so far, and **beta**, the least Min is sure of. As soon as alpha is at least beta, the branch is given up. The answer it gives is minimax's, always.

> **Try it.** Write in `SKIPPED` the numbers alpha-beta never looks at in this tree, from left to right.

```python start skip.py
TREE = [[7, 2, 9], [5, 6, 8], [1, 10, 4]]

SKIPPED = []

print('looked at', [n for choice in TREE for n in choice if n not in SKIPPED])
```
```python tests
check('the numbers never looked at', lambda: SKIPPED, [10, 4])
```
```done
10 and 4. In the first list nothing could be skipped: before it, Max was sure of nothing.
```
```python answer
TREE = [[7, 2, 9], [5, 6, 8], [1, 10, 4]]

SKIPPED = [10, 4]
```

## Alpha and beta
Write it as minimax with two more arguments. Max's turn: after each child, raise alpha to the best value so far, and stop if alpha has reached beta. Min's turn: the same with beta, lowered.

- Start with alpha as low as can be and beta as high: `-math.inf` and `math.inf`.
- `LOOKED` counts the ends it looks at. On the first tree it should be 7 of 9, and on the big one 17 of 27.

> **Then.** Write `alphabeta(tree, maxing, alpha, beta)`.

```python start alphabeta.py
import math

TREE = [[7, 2, 9], [5, 6, 8], [1, 10, 4]]
BIG = [[[7, 9, 3], [12, 15, 4], [2, 2, 0]], [[12, 17, 9], [1, 7, 16], [17, 11, 8]],
       [[5, 3, 8], [6, 0, 20], [8, 8, 6]]]
LOOKED = 0


def minimax(tree, maxing):
    if not isinstance(tree, list):
        return tree
    values = [minimax(child, not maxing) for child in tree]
    return max(values) if maxing else min(values)


def alphabeta(tree, maxing, alpha=-math.inf, beta=math.inf):
    global LOOKED
    if not isinstance(tree, list):
        LOOKED += 1
        return tree
    return minimax(tree, maxing)


for name, tree in (('first', TREE), ('big', BIG)):
    LOOKED = 0
    got = alphabeta(tree, True)
    print(name, got, 'looking at', LOOKED, 'ends; minimax says', minimax(tree, True))
```
```python tests
def looked(tree, maxing=True):
    global LOOKED
    LOOKED = 0
    got = alphabeta(tree, maxing)
    return got, LOOKED
check('the first tree', lambda: looked(TREE), (5, 7))
check('the big tree, as minimax says', lambda: looked(BIG)[0], minimax(BIG, True))
check('and from 17 of its 27 ends, as both players cut', lambda: looked(BIG)[1], 17)
check('a list that can only equal what Max has is given up too', lambda: looked([[5, 6], [5, 9]]), (5, 3))
check('Min at the top', lambda: looked([[1, 2], [3, 0]], False)[0], 2)
check('an end alone', lambda: looked(4), (4, 1))
```
```done
The same 16 as minimax on the big tree, from 17 of its 27 ends. On a real game the share skipped grows with every level.
```
```python answer
import math

TREE = [[7, 2, 9], [5, 6, 8], [1, 10, 4]]
BIG = [[[7, 9, 3], [12, 15, 4], [2, 2, 0]], [[12, 17, 9], [1, 7, 16], [17, 11, 8]],
       [[5, 3, 8], [6, 0, 20], [8, 8, 6]]]
LOOKED = 0


def minimax(tree, maxing):
    if not isinstance(tree, list):
        return tree
    values = [minimax(child, not maxing) for child in tree]
    return max(values) if maxing else min(values)


def alphabeta(tree, maxing, alpha=-math.inf, beta=math.inf):
    global LOOKED
    if not isinstance(tree, list):
        LOOKED += 1
        return tree
    if maxing:
        value = -math.inf
        for child in tree:
            value = max(value, alphabeta(child, False, alpha, beta))
            alpha = max(alpha, value)
            if alpha >= beta:
                break
        return value
    value = math.inf
    for child in tree:
        value = min(value, alphabeta(child, True, alpha, beta))
        beta = min(beta, value)
        if alpha >= beta:
            break
    return value
```

## The best first
Alpha-beta skips most when each player's **best move comes first**: then every later move is shown to be worse as soon as it can be. In the worst order it skips almost nothing.

A real game does not know its values before it searches. It orders its moves by a cheap guess: in chess, a move that takes a piece is tried first. Here, to see the most that good order can give, sort the tree by its true values.

- `sorted(things, key=f, reverse=True)` puts things in order of what the function `f` gives for each, the largest first. Without `reverse=True` the smallest comes first.

```sim
// Alpha-beta on a tree of three moves: Max, then Min, then Max, over 27 ends. Lit ends are looked at; a faded branch is cut, as it can no longer change the choice. Change the order of the moves, and watch how many ends it needs.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'order', kind: 'choice', default: 'as it is', options: ['as it is', 'best first', 'worst first'], says: 'The order each choice tries its moves in' }],
        measures: [{ name: 'looked' }],
      },
      init(params) {
        const big = [[[7, 9, 3], [12, 15, 4], [2, 2, 0]], [[12, 17, 9], [1, 7, 16], [17, 11, 8]], [[5, 3, 8], [6, 0, 20], [8, 8, 6]]];
        const value = (tree, maxing) => (Array.isArray(tree) ? (maxing ? Math.max : Math.min)(...tree.map((one) => value(one, !maxing))) : tree);
        // Each choice's moves sorted by what they are worth: for best first, Max's highest and Min's lowest come first.
        const sorted = (tree, maxing, best) => {
          if (!Array.isArray(tree)) return tree;
          const kids = tree.map((one) => sorted(one, !maxing, best));
          const up = maxing === best;
          return [...kids].sort((a, b) => (up ? value(b, !maxing) - value(a, !maxing) : value(a, !maxing) - value(b, !maxing)));
        };
        const tree = params.order === 'as it is' ? big : sorted(big, true, params.order === 'best first');
        const trace = [];
        const search = (tree, path, maxing, alpha, beta) => {
          if (!Array.isArray(tree)) {
            trace.push({ looked: path, alpha, beta });
            return tree;
          }
          let best = maxing ? -Infinity : Infinity;
          for (let at = 0; at < tree.length; at += 1) {
            const got = search(tree[at], path + at, !maxing, alpha, beta);
            best = maxing ? Math.max(best, got) : Math.min(best, got);
            if (maxing) alpha = Math.max(alpha, best);
            else beta = Math.min(beta, best);
            if (alpha >= beta) {
              for (let left = at + 1; left < tree.length; left += 1) trace.push({ cut: path + left, alpha, beta });
              break;
            }
          }
          return best;
        };
        const root = search(tree, '', true, -Infinity, Infinity);
        return { tree, trace, at: 0, root };
      },
      step: (state) => (state.at >= state.trace.length ? state : { ...state, at: state.at + 1 }),
      measures: (state) => ({ looked: state.trace.slice(0, state.at).filter((one) => one.looked !== undefined).length }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        // On a phone the line under the picture goes in two, and the picture leaves room for both.
        const foot = view.width < 400 ? 17 : 0;
        const done = state.trace.slice(0, state.at);
        const looked = new Set(done.filter((one) => one.looked !== undefined).map((one) => one.looked));
        const cut = done.filter((one) => one.cut !== undefined).map((one) => one.cut);
        const isCut = (path) => cut.some((one) => path.startsWith(one));
        const floor = view.height - 56 - foot;
        const place = (path) => {
          let index = 0;
          for (const one of path) index = index * 3 + Number(one);
          const across = 3 ** path.length;
          return [12 + ((index + 0.5) * (view.width - 24)) / across, 18 + (path.length * (floor - 18)) / 3];
        };
        const paths = [''];
        for (let depth = 0; depth < 3; depth += 1) for (const one of paths.filter((p) => p.length === depth)) for (let k = 0; k < 3; k += 1) paths.push(one + k);
        for (const path of paths.filter((p) => p.length)) {
          const [x, y] = place(path);
          const [px, py] = place(path.slice(0, -1));
          c.strokeStyle = isCut(path) ? view.look.faint : view.look.line;
          c.beginPath();
          c.moveTo(px, py);
          c.lineTo(x, y);
          c.stroke();
        }
        c.font = '12px sans-serif';
        c.textAlign = 'center';
        // Where the ends stand close, every second one is written lower.
        const lower = (path) => ((view.width - 24) / 27 < 18 ? 13 * ([...path].reduce((sum, one) => sum + Number(one), 0) % 2) : 0);
        for (const path of paths) {
          const [x, y] = place(path);
          if (path.length === 3) {
            const value = state.tree[path[0]][path[1]][path[2]];
            c.fillStyle = looked.has(path) ? view.look.accent : isCut(path) ? view.look.faint : view.look.dim;
            c.fillText(String(value), x, y + 14 + lower(path));
          } else {
            c.fillStyle = path.length % 2 ? view.look.tints.orange : view.look.tints.blue;
            c.beginPath();
            c.arc(x, y, 5, 0, Math.PI * 2);
            c.fill();
          }
        }
        c.textAlign = 'left';
        c.fillStyle = view.look.ink;
        c.font = '13px sans-serif';
        const last = done.at(-1);
        const shown = (n) => (n === Infinity ? 'none yet' : n === -Infinity ? 'none yet' : n);
        const said = state.at >= state.trace.length ? `Worth ${state.root}, from ${looked.size} of the 27 ends.` : last ? `${looked.size} ends looked at.\nMax is sure of ${shown(last.alpha)}, Min of ${shown(last.beta)}.` : 'Blue chooses as Max, orange as Min.';
        (foot ? said.split('\n') : [said.replace('\n', ' ')]).forEach((line, at) => c.fillText(line, 12, view.height - 14 - foot + 17 * at));
      },
      says: (state) => `${state.trace.slice(0, state.at).filter((one) => one.looked !== undefined).length} ends looked at.`,
    },
  },
  { title: 'What alpha-beta cuts', steps: 40, rate: 3, charts: ['looked'] },
);
```

> **Then.** Write `sort_tree(tree, maxing)`: the same tree with each choice's children in order, Max's from the highest value down and Min's from the lowest up.

```python start order.py on
def sort_tree(tree, maxing):
    return [0]  # placeholder: replace this line


for name, tree in (('as it is', BIG), ('best first', sort_tree(BIG, True))):
    LOOKED = 0
    print(name, alphabeta(tree, True), 'looking at', LOOKED, 'ends')
```
```python tests
def looked(tree):
    global LOOKED
    LOOKED = 0
    got = alphabeta(tree, True)
    return got, LOOKED
check('a choice of ends, Max first', lambda: sort_tree([3, 9, 1], True), [9, 3, 1])
check('Min first', lambda: sort_tree([3, 9, 1], False), [1, 3, 9])
check('the same ends, in another order', lambda: sorted(str(sort_tree(BIG, True)).replace('[', '').replace(']', '').split(', '), key=int), sorted(str(BIG).replace('[', '').replace(']', '').split(', '), key=int))
check('the same value', lambda: looked(sort_tree(BIG, True))[0], 16)
check('11 ends looked at, the fewest there can be', lambda: looked(sort_tree(BIG, True))[1], 11)
```
```done
11 of 27. On a deep tree with the best first, alpha-beta looks at about the square root of what minimax does, so it can search twice as deep in the same time.
```
```python answer
import math

TREE = [[7, 2, 9], [5, 6, 8], [1, 10, 4]]
BIG = [[[7, 9, 3], [12, 15, 4], [2, 2, 0]], [[12, 17, 9], [1, 7, 16], [17, 11, 8]],
       [[5, 3, 8], [6, 0, 20], [8, 8, 6]]]
LOOKED = 0


def minimax(tree, maxing):
    if not isinstance(tree, list):
        return tree
    values = [minimax(child, not maxing) for child in tree]
    return max(values) if maxing else min(values)


def alphabeta(tree, maxing, alpha=-math.inf, beta=math.inf):
    global LOOKED
    if not isinstance(tree, list):
        LOOKED += 1
        return tree
    if maxing:
        value = -math.inf
        for child in tree:
            value = max(value, alphabeta(child, False, alpha, beta))
            alpha = max(alpha, value)
            if alpha >= beta:
                break
        return value
    value = math.inf
    for child in tree:
        value = min(value, alphabeta(child, True, alpha, beta))
        beta = min(beta, value)
        if alpha >= beta:
            break
    return value


def sort_tree(tree, maxing):
    if not isinstance(tree, list):
        return tree
    children = [sort_tree(child, not maxing) for child in tree]
    return sorted(children, key=lambda child: minimax(child, not maxing), reverse=maxing)
```

## Where it is used
**In practice.** A chess program can search one level deep, then two, then three. Each time it can try the best move from the previous search first. This is called iterative deepening.

# Too deep to see the end
## Stop, and guess
Most games are far too deep to search to their end. So the search stops at a **depth limit**, and there an **evaluation function** guesses how good the state is for Max. It should be quick, and it should agree, more often than not, with who is winning.

Here is a game. A row of coins lies on the table. Each in turn takes the coin at **either end**, and whoever has more money when the row is gone wins. A state is `(coins, ahead, maxing)`: the coins left, how far Max is ahead, and whether Max is to move. The simplest guess is `ahead`.

- Read `search`, alpha-beta with a depth limit: at 0 it calls `guess`. `choose` gives its move.

> **Try it.** Write `result(state, end)`, which takes the coin at `'left'` or `'right'` for the player to move.

```python start coins.py
import math


def moves(state):
    return ['left', 'right'] if len(state[0]) > 1 else ['left'] if state[0] else []


def result(state, end):
    return (0,), 0, True  # placeholder: replace this line


def evaluate(state):
    return state[1]


def search(state, depth, guess, alpha, beta):
    if not state[0] or depth == 0:
        return guess(state), None
    best, value = None, -math.inf if state[2] else math.inf
    for end in moves(state):
        got = search(result(state, end), depth - 1, guess, alpha, beta)[0]
        if (state[2] and got > value) or (not state[2] and got < value):
            best, value = end, got
        if state[2]:
            alpha = max(alpha, value)
        else:
            beta = min(beta, value)
        if alpha >= beta:
            break
    return value, best


def choose(state, depth, guess=evaluate):
    return search(state, depth, guess, -math.inf, math.inf)[1]


state = ((4, 9, 2, 7, 1, 3), 0, True)
for turn in range(6):
    who = 'Max' if state[2] else 'Min'
    end = choose(state, 4)
    state = result(state, end)
    print(who, 'takes the', end, '  left:', state[0], '  Max ahead by', state[1])
```
```python tests
check('Max takes the left', lambda: result(((4, 9, 2), 0, True), 'left'), ((9, 2), 4, False))
check('Min takes the right', lambda: result(((9, 2), 4, False), 'right'), ((9,), 2, True))
check('the last coin', lambda: result(((5,), -1, True), 'left'), ((), 4, False))
check('Min takes the right of three: the last one goes, and two are left', lambda: result(((9, 2, 5), 4, False), 'right'), ((9, 2), -1, True))
```
```done
Each move makes a new state and leaves the old one as it was, as every search in the first part needed.
```
```python answer
import math


def moves(state):
    return ['left', 'right'] if len(state[0]) > 1 else ['left'] if state[0] else []


def result(state, end):
    coins, ahead, maxing = state
    coin = coins[0] if end == 'left' else coins[-1]
    rest = coins[1:] if end == 'left' else coins[:-1]
    return rest, ahead + coin if maxing else ahead - coin, not maxing


def evaluate(state):
    return state[1]


def search(state, depth, guess, alpha, beta):
    if not state[0] or depth == 0:
        return guess(state), None
    best, value = None, -math.inf if state[2] else math.inf
    for end in moves(state):
        got = search(result(state, end), depth - 1, guess, alpha, beta)[0]
        if (state[2] and got > value) or (not state[2] and got < value):
            best, value = end, got
        if state[2]:
            alpha = max(alpha, value)
        else:
            beta = min(beta, value)
        if alpha >= beta:
            break
    return value, best


def choose(state, depth, guess=evaluate):
    return search(state, depth, guess, -math.inf, math.inf)[1]
```

## The horizon
A search that stops at a depth cannot see past it. A trap just beyond is invisible: the move into it looks good, as the harm comes a move too late. That is the **horizon effect**.

**In practice.** A chess program that stops just after taking a queen may miss that its own queen is about to fall. It can search a little further through captures and other urgent moves. This is called quiescence search.

Here is a row of six coins, with Max to move: `1, 3, 8, 6, 9, 7`. The 7 on the right looks like a gift. A search to the end, of depth 6, takes the 1 on the left instead: with the 1 Max wins by 2, and with the 7 it loses by 2.

> **Then.** Before you run it, guess the smallest depth from which `choose` takes the left coin, as the search to the end does, at that depth and every depth after it. Write your guess in `DEPTH`, and change it after the run if it was wrong.

```python start horizon.py on
ROW = ((1, 3, 8, 6, 9, 7), 0, True)
DEPTH = None

for depth in range(1, 7):
    print('depth', depth, 'takes the', choose(ROW, depth))
```
```python tests
def needed():
    right = choose(ROW, 6)
    return min(d for d in range(1, 7) if all(choose(ROW, e) == right for e in range(d, 7)))
check('a depth was written', lambda: DEPTH is not None, True)
check('the depth it needs', lambda: DEPTH, needed())
```
```done
Depth 4. To depth 3 the 7 still looks best, and only the fourth move shows what it gives away. Nothing in `ahead` could have warned it.
```
```python answer
import math


def moves(state):
    return ['left', 'right'] if len(state[0]) > 1 else ['left'] if state[0] else []


def result(state, end):
    coins, ahead, maxing = state
    coin = coins[0] if end == 'left' else coins[-1]
    rest = coins[1:] if end == 'left' else coins[:-1]
    return rest, ahead + coin if maxing else ahead - coin, not maxing


def evaluate(state):
    return state[1]


def search(state, depth, guess, alpha, beta):
    if not state[0] or depth == 0:
        return guess(state), None
    best, value = None, -math.inf if state[2] else math.inf
    for end in moves(state):
        got = search(result(state, end), depth - 1, guess, alpha, beta)[0]
        if (state[2] and got > value) or (not state[2] and got < value):
            best, value = end, got
        if state[2]:
            alpha = max(alpha, value)
        else:
            beta = min(beta, value)
        if alpha >= beta:
            break
    return value, best


def choose(state, depth, guess=evaluate):
    return search(state, depth, guess, -math.inf, math.inf)[1]


ROW = ((1, 3, 8, 6, 9, 7), 0, True)
DEPTH = 4
```

## A better guess
Seeing deeper costs time. A better guess at the horizon can buy the same. `ahead` says only what is taken; a good guess also says something of what is left.

One fact helps. With an **even** number of coins left, the player to move can take every coin in an odd place, or every coin in an even place, whichever sum is larger: the other player is always left both ends of the other kind. So that player ends at least the difference between the two sums further ahead.

- `coins[::2]` takes every second coin, from the first, and `coins[1::2]` the others.
- Both players search to depth 2 here.

| Max searches to depth | Max ahead over 100 rows, by `ahead` alone |
|---:|---:|
| 1 | 461 |
| 2 | 693 |
| 3 | 725 |

> **Then.** Write `better(state)`: how far Max is ahead once the player to move has taken the larger kind, and the other the rest. With an odd number, give `ahead`. Max must end over 760 ahead.

```python start better.py on
import random


def better(state):
    return evaluate(state)


def play(row, guess):
    state = (row, 0, True)
    while state[0]:
        state = result(state, choose(state, 2, guess if state[2] else evaluate))
    return state[1]


RANDOM = random.Random(7)
ROWS = [tuple(RANDOM.randint(1, 9) for _ in range(RANDOM.choice([8, 10, 12]))) for _ in range(100)]
print('ahead alone:', sum(play(row, evaluate) for row in ROWS))
print('yours:      ', sum(play(row, better) for row in ROWS))
```
```python tests
check('the same as ahead where the game is over', lambda: better(((), 7, True)), 7)
check('Max to move on 1 9 3 4 can be sure of 9 + 4 against 1 + 3', lambda: better(((1, 9, 3, 4), 0, True)), 9)
check('Min to move on the same, with Max 2 ahead', lambda: better(((1, 9, 3, 4), 2, False)), -7)
check('with an odd number left, it is ahead alone', lambda: better(((1, 9, 3), 5, True)), 5)
check('more than 760 ahead', lambda: sum(play(row, better) for row in ROWS) > 760, True)
```
```done
Over a hundred more, from one sum at the horizon and no deeper search. A guess that knows the game is often worth more than a level of looking.
```
```python answer
import math


def moves(state):
    return ['left', 'right'] if len(state[0]) > 1 else ['left'] if state[0] else []


def result(state, end):
    coins, ahead, maxing = state
    coin = coins[0] if end == 'left' else coins[-1]
    rest = coins[1:] if end == 'left' else coins[:-1]
    return rest, ahead + coin if maxing else ahead - coin, not maxing


def evaluate(state):
    return state[1]


def search(state, depth, guess, alpha, beta):
    if not state[0] or depth == 0:
        return guess(state), None
    best, value = None, -math.inf if state[2] else math.inf
    for end in moves(state):
        got = search(result(state, end), depth - 1, guess, alpha, beta)[0]
        if (state[2] and got > value) or (not state[2] and got < value):
            best, value = end, got
        if state[2]:
            alpha = max(alpha, value)
        else:
            beta = min(beta, value)
        if alpha >= beta:
            break
    return value, best


def choose(state, depth, guess=evaluate):
    return search(state, depth, guess, -math.inf, math.inf)[1]


ROW = ((1, 3, 8, 6, 9, 7), 0, True)
DEPTH = 4
import random


def better(state):
    coins, ahead, maxing = state
    if not coins or len(coins) % 2:
        return ahead
    edge = abs(sum(coins[0::2]) - sum(coins[1::2]))
    return ahead + edge if maxing else ahead - edge


def play(row, guess):
    state = (row, 0, True)
    while state[0]:
        state = result(state, choose(state, 2, guess if state[2] else evaluate))
    return state[1]


RANDOM = random.Random(7)
ROWS = [tuple(RANDOM.randint(1, 9) for _ in range(RANDOM.choice([8, 10, 12]))) for _ in range(100)]
```

# A player for Drop three
## The board
This lesson puts the part together: a player for a game of drops, built from its parts up.

The board stands upright, five columns wide and four rows high. X and O take turns to drop a counter into a column that is not full, and it falls to the lowest free place. Three in a row of one's own, along a row, a column or a slant, wins. A full board with no three is a draw.

![A board of five columns and four rows: X has three along the bottom, and two more of the 34 lines are dashed](figures/board.svg)

- A board is five strings, one for each column from the bottom up: `('X', '', 'OX', '', '')`.
- `LINES` lists every three places in a row, 34 of them. `at` gives what is in a place, and `'.'` where it is empty.

**In practice.** The game Connect Four has seven columns and six rows, and needs four in a row. In 1988, computer searches established that the first player can force a win by starting in the middle column.

> **Try it.** Write `winner(board)`: `'X'` or `'O'` where one has three in a row, and else `None`.

```python start drop.py
import math

COLS, ROWS = 5, 4
EMPTY = ('',) * COLS
LINES = [[(c + dc * i, r + dr * i) for i in range(3)]
         for c in range(COLS) for r in range(ROWS) for dc, dr in ((1, 0), (0, 1), (1, 1), (1, -1))
         if 0 <= c + 2 * dc < COLS and 0 <= r + 2 * dr < ROWS]


def moves(board):
    return [c for c in range(COLS) if len(board[c]) < ROWS]


def drop(board, col, who):
    return board[:col] + (board[col] + who,) + board[col + 1:]


def at(board, c, r):
    return board[c][r] if r < len(board[c]) else '.'


def winner(board):
    return None


def show(board):
    marks = {'X': 1, 'O': 2, '.': 0}
    rows = [[marks[at(board, c, r)] for c in range(COLS)] for r in reversed(range(ROWS))]
    print('@grid board', rows)


board = EMPTY
for col, who in ((2, 'X'), (2, 'O'), (1, 'X'), (3, 'O'), (0, 'X')):
    board = drop(board, col, who)
show(board)
print(board, 'winner:', winner(board))
```
```python tests
check('three along the bottom', lambda: winner(('X', 'X', 'XO', 'O', '')), 'X')
check('three up a column', lambda: winner(('', 'OOO', 'XX', 'X', '')), 'O')
check('three on a slant', lambda: winner(('X', 'OX', 'OOX', '', '')), 'X')
check('three on the other slant', lambda: winner(('', '', 'XXO', 'XO', 'O')), 'O')
check('nobody yet', lambda: winner(('XO', 'OX', '', 'X', 'O')), None)
check('an empty board', lambda: winner(EMPTY), None)
```
```done
Every one of the 34 lines is looked at on each board. A program that knows the rules is the first half of a player.
```
```python answer
import math

COLS, ROWS = 5, 4
EMPTY = ('',) * COLS
LINES = [[(c + dc * i, r + dr * i) for i in range(3)]
         for c in range(COLS) for r in range(ROWS) for dc, dr in ((1, 0), (0, 1), (1, 1), (1, -1))
         if 0 <= c + 2 * dc < COLS and 0 <= r + 2 * dr < ROWS]


def moves(board):
    return [c for c in range(COLS) if len(board[c]) < ROWS]


def drop(board, col, who):
    return board[:col] + (board[col] + who,) + board[col + 1:]


def at(board, c, r):
    return board[c][r] if r < len(board[c]) else '.'


def winner(board):
    for line in LINES:
        got = {at(board, c, r) for c, r in line}
        if len(got) == 1 and got != {'.'}:
            return got.pop()
    return None


def show(board):
    marks = {'X': 1, 'O': 2, '.': 0}
    rows = [[marks[at(board, c, r)] for c in range(COLS)] for r in reversed(range(ROWS))]
    print('@grid board', rows)
```

## Looking ahead
Now the search: alpha-beta with a depth limit, as in the coin game, its values always from X's side. X is Max and O is Min.

- A won board is worth +100 or -100, and a full one 0. At the depth limit, `evaluate` guesses.
- Give back the value and the best column, the first of equals.

> **Then.** Finish `search(board, who, depth, evaluate, alpha, beta)`.

```python start look.py on
def nothing(board):
    return 0


def search(board, who, depth, evaluate, alpha, beta):
    won = winner(board)
    if won:
        return (100 if won == 'X' else -100), None
    if not moves(board):
        return 0, None
    if depth == 0:
        return evaluate(board), None
    return 0, moves(board)[0]


def choose(board, who, depth, evaluate=nothing):
    return search(board, who, depth, evaluate, -math.inf, math.inf)[1]


print('X wins at once with', choose(('X', 'X', '', 'O', 'O'), 'X', 1))
print('O must stop it with', choose(('X', 'X', '', 'O', ''), 'O', 2))
```
```python tests
import random
def plain(board, who, depth):
    won = winner(board)
    if won:
        return 100 if won == 'X' else -100
    if not moves(board):
        return 0
    if depth == 0:
        return 0
    other = 'O' if who == 'X' else 'X'
    values = [plain(drop(board, c, who), other, depth - 1) for c in moves(board)]
    return max(values) if who == 'X' else min(values)
def boards():
    rng, found = random.Random(2), []
    while len(found) < 25:
        board, who = EMPTY, 'X'
        for _ in range(rng.randint(2, 9)):
            if winner(board) or not moves(board):
                break
            board, who = drop(board, rng.choice(moves(board)), who), 'O' if who == 'X' else 'X'
        if not winner(board) and moves(board):
            found.append((board, who))
    return found
check('a win at once', lambda: choose(('X', 'X', '', 'O', 'O'), 'X', 1), 2)
check('O stops it', lambda: choose(('X', 'X', '', 'O', ''), 'O', 2), 2)
check('worth what minimax says, on 25 boards', lambda: [search(b, w, 3, nothing, -math.inf, math.inf)[0] for b, w in boards()], [plain(b, w, 3) for b, w in boards()])
def guesses():
    seen = []
    for b, w in boards():
        search(b, w, 3, lambda board: seen.append(board) or 0, -math.inf, math.inf)
    return len(seen)
check('it cuts: fewer than 1,200 guesses on those boards, where minimax makes 2,222', lambda: guesses() < 1200)
```
```done
It wins when it can, stops a win when it must, and agrees with minimax on every board it was tried on.
```
```python answer
import math

COLS, ROWS = 5, 4
EMPTY = ('',) * COLS
LINES = [[(c + dc * i, r + dr * i) for i in range(3)]
         for c in range(COLS) for r in range(ROWS) for dc, dr in ((1, 0), (0, 1), (1, 1), (1, -1))
         if 0 <= c + 2 * dc < COLS and 0 <= r + 2 * dr < ROWS]


def moves(board):
    return [c for c in range(COLS) if len(board[c]) < ROWS]


def drop(board, col, who):
    return board[:col] + (board[col] + who,) + board[col + 1:]


def at(board, c, r):
    return board[c][r] if r < len(board[c]) else '.'


def winner(board):
    for line in LINES:
        got = {at(board, c, r) for c, r in line}
        if len(got) == 1 and got != {'.'}:
            return got.pop()
    return None


def show(board):
    marks = {'X': 1, 'O': 2, '.': 0}
    rows = [[marks[at(board, c, r)] for c in range(COLS)] for r in reversed(range(ROWS))]
    print('@grid board', rows)


def nothing(board):
    return 0


def search(board, who, depth, evaluate, alpha, beta):
    won = winner(board)
    if won:
        return (100 if won == 'X' else -100), None
    if not moves(board):
        return 0, None
    if depth == 0:
        return evaluate(board), None
    other = 'O' if who == 'X' else 'X'
    best, value = None, -math.inf if who == 'X' else math.inf
    for col in moves(board):
        got = search(drop(board, col, who), other, depth - 1, evaluate, alpha, beta)[0]
        if (who == 'X' and got > value) or (who == 'O' and got < value):
            best, value = col, got
        if who == 'X':
            alpha = max(alpha, value)
        else:
            beta = min(beta, value)
        if alpha >= beta:
            break
    return value, best


def choose(board, who, depth, evaluate=nothing):
    return search(board, who, depth, evaluate, -math.inf, math.inf)[1]
```

## A guess for the middle of the game
With `nothing` at the horizon, every board short of a win looks the same, and the player drops into the first column it may. A guess that tells boards apart makes it a player.

One guess: look at every line. A line that holds no O is still open to X. Count +1 where it holds one X, and +10 where it holds two. Count the same for O, taken away.

- Here X plays with your guess and O with `nothing`, both at depth 2, from 40 openings.

> **Then.** Write `open_lines(board)`, so that X wins at least 30 of the 40.

```python start lines.py on
import random


def open_lines(board):
    return 0


def match(x_guess, o_guess, games=40):
    rng, won = random.Random(3), {'X': 0, 'O': 0, None: 0}
    for _ in range(games):
        board = drop(drop(EMPTY, rng.randrange(COLS), 'X'), rng.randrange(COLS), 'O')
        who = 'X'
        while not winner(board) and moves(board):
            board = drop(board, choose(board, who, 2, x_guess if who == 'X' else o_guess), who)
            who = 'O' if who == 'X' else 'X'
        won[winner(board)] += 1
    return won


print(match(open_lines, nothing))
```
```python tests
check('an empty board is even', lambda: open_lines(EMPTY), 0)
check('one X in the corner', lambda: open_lines(('X', '', '', '', '')), 3)
check('two X side by side, one O on top', lambda: open_lines(('X', 'XO', '', '', '')), 8)
check('the same board with X and O changed over', lambda: open_lines(('O', 'OX', '', '', '')), -8)
check('one X at the bottom of the middle: 3 lines along, 1 up and 2 slanted', lambda: open_lines(('', '', 'X', '', '')), 6)
check('X wins at least 30 of 40', lambda: match(open_lines, nothing)['X'] >= 30, True)
```
```done
35 of 40 at the same depth. The search is the same; what it is told at the horizon decides the games.
```
```python answer
import math

COLS, ROWS = 5, 4
EMPTY = ('',) * COLS
LINES = [[(c + dc * i, r + dr * i) for i in range(3)]
         for c in range(COLS) for r in range(ROWS) for dc, dr in ((1, 0), (0, 1), (1, 1), (1, -1))
         if 0 <= c + 2 * dc < COLS and 0 <= r + 2 * dr < ROWS]


def moves(board):
    return [c for c in range(COLS) if len(board[c]) < ROWS]


def drop(board, col, who):
    return board[:col] + (board[col] + who,) + board[col + 1:]


def at(board, c, r):
    return board[c][r] if r < len(board[c]) else '.'


def winner(board):
    for line in LINES:
        got = {at(board, c, r) for c, r in line}
        if len(got) == 1 and got != {'.'}:
            return got.pop()
    return None


def show(board):
    marks = {'X': 1, 'O': 2, '.': 0}
    rows = [[marks[at(board, c, r)] for c in range(COLS)] for r in reversed(range(ROWS))]
    print('@grid board', rows)


def nothing(board):
    return 0


def search(board, who, depth, evaluate, alpha, beta):
    won = winner(board)
    if won:
        return (100 if won == 'X' else -100), None
    if not moves(board):
        return 0, None
    if depth == 0:
        return evaluate(board), None
    other = 'O' if who == 'X' else 'X'
    best, value = None, -math.inf if who == 'X' else math.inf
    for col in moves(board):
        got = search(drop(board, col, who), other, depth - 1, evaluate, alpha, beta)[0]
        if (who == 'X' and got > value) or (who == 'O' and got < value):
            best, value = col, got
        if who == 'X':
            alpha = max(alpha, value)
        else:
            beta = min(beta, value)
        if alpha >= beta:
            break
    return value, best


def choose(board, who, depth, evaluate=nothing):
    return search(board, who, depth, evaluate, -math.inf, math.inf)[1]


import random


def open_lines(board):
    score = 0
    for line in LINES:
        got = [at(board, c, r) for c, r in line]
        for who, other, sign in (('X', 'O', 1), ('O', 'X', -1)):
            if other not in got:
                n = got.count(who)
                score += sign * (10 if n == 2 else n)
    return score


def match(x_guess, o_guess, games=40):
    rng, won = random.Random(3), {'X': 0, 'O': 0, None: 0}
    for _ in range(games):
        board = drop(drop(EMPTY, rng.randrange(COLS), 'X'), rng.randrange(COLS), 'O')
        who = 'X'
        while not winner(board) and moves(board):
            board = drop(board, choose(board, who, 2, x_guess if who == 'X' else o_guess), who)
            who = 'O' if who == 'X' else 'X'
        won[winner(board)] += 1
    return won
```

## Sooner, not later
Here X can win at once, in column 3, counting from 0 as the program does. Run it: at depth 3 the player drops into column 2 instead. It has seen that it wins there too, a few moves on, and to it a win is a win.

That is a fault: at its next move it may put the win off again. Make a quick win worth more than a slow one: +100 and the number of empty places left, so the sooner the higher. A loss later is then better than a loss soon.

> **Then.** Mend `search`, so that a won board is worth 100 and its empty places, from X's side, and X takes the win at once.

```python start soon.py on
board = ('O', '', 'XO', '', 'X')
show(board)
print('X drops into', choose(board, 'X', 3, open_lines))
```
```python tests
check('X wins at once', lambda: choose(('O', '', 'XO', '', 'X'), 'X', 3, open_lines), 3)
check('a won board with 17 empty places', lambda: search(('X', 'X', 'X', '', ''), 'O', 2, nothing, -math.inf, math.inf)[0], 117)
check('one that X has lost, with 15', lambda: search(('OOO', 'X', 'X', '', ''), 'X', 2, nothing, -math.inf, math.inf)[0], -115)
check('still at least 30 of 40', lambda: match(open_lines, nothing)['X'] >= 30, True)
```
```done
It wins in column 3 now, and a player that is losing holds out as long as it can. Everything in this part is in these lines: a game as functions, minimax, alpha-beta, a depth limit and a guess.
```
```python answer
import math

COLS, ROWS = 5, 4
EMPTY = ('',) * COLS
LINES = [[(c + dc * i, r + dr * i) for i in range(3)]
         for c in range(COLS) for r in range(ROWS) for dc, dr in ((1, 0), (0, 1), (1, 1), (1, -1))
         if 0 <= c + 2 * dc < COLS and 0 <= r + 2 * dr < ROWS]


def moves(board):
    return [c for c in range(COLS) if len(board[c]) < ROWS]


def drop(board, col, who):
    return board[:col] + (board[col] + who,) + board[col + 1:]


def at(board, c, r):
    return board[c][r] if r < len(board[c]) else '.'


def winner(board):
    for line in LINES:
        got = {at(board, c, r) for c, r in line}
        if len(got) == 1 and got != {'.'}:
            return got.pop()
    return None


def show(board):
    marks = {'X': 1, 'O': 2, '.': 0}
    rows = [[marks[at(board, c, r)] for c in range(COLS)] for r in reversed(range(ROWS))]
    print('@grid board', rows)


def nothing(board):
    return 0


def search(board, who, depth, evaluate, alpha, beta):
    won = winner(board)
    if won:
        empty = COLS * ROWS - sum(len(column) for column in board)
        return (100 + empty) * (1 if won == 'X' else -1), None
    if not moves(board):
        return 0, None
    if depth == 0:
        return evaluate(board), None
    other = 'O' if who == 'X' else 'X'
    best, value = None, -math.inf if who == 'X' else math.inf
    for col in moves(board):
        got = search(drop(board, col, who), other, depth - 1, evaluate, alpha, beta)[0]
        if (who == 'X' and got > value) or (who == 'O' and got < value):
            best, value = col, got
        if who == 'X':
            alpha = max(alpha, value)
        else:
            beta = min(beta, value)
        if alpha >= beta:
            break
    return value, best


def choose(board, who, depth, evaluate=nothing):
    return search(board, who, depth, evaluate, -math.inf, math.inf)[1]


import random


def open_lines(board):
    score = 0
    for line in LINES:
        got = [at(board, c, r) for c, r in line]
        for who, other, sign in (('X', 'O', 1), ('O', 'X', -1)):
            if other not in got:
                n = got.count(who)
                score += sign * (10 if n == 2 else n)
    return score


def match(x_guess, o_guess, games=40):
    rng, won = random.Random(3), {'X': 0, 'O': 0, None: 0}
    for _ in range(games):
        board = drop(drop(EMPTY, rng.randrange(COLS), 'X'), rng.randrange(COLS), 'O')
        who = 'X'
        while not winner(board) and moves(board):
            board = drop(board, choose(board, who, 2, x_guess if who == 'X' else o_guess), who)
            who = 'O' if who == 'X' else 'X'
        won[winner(board)] += 1
    return won
```

## What this part gave you
- A game is a search with a second player, and a utility said always from one side.
- Minimax works values up from the ends; a table of what is known keeps it from working anything out twice.
- Alpha-beta gives the same answer from far fewer ends, and the fewest when the best move is tried first.
- A depth limit and an evaluation function let a search play a game it cannot see to the end. The horizon hides what lies past the limit, and a better guess can be worth a level of search.

| X guesses with | O guesses with | X wins | O wins |
|---|---|---:|---:|
| `nothing` | `nothing` | 21 | 19 |
| `open_lines` | `nothing` | 35 | 5 |
| `nothing` | `open_lines` | 5 | 35 |

Game programs for chess and its kin are these same pieces, made very fast.
