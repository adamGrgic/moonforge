workspace: reading | Reading an ML paper
project: reading1 | 1 · Twenty minutes

# The abstract in one sentence
**Machine learning** (ML) is making programs that learn a job from examples. A **paper** tells what the people who study it found. Twenty minutes and three things are enough for its point. You need basic Python.

The first is the **abstract**: the paragraph at the top. One of its sentences, the **claim**, says four things: the **method**, a way of doing a job; the **baseline**, the older method it is measured beside; by how much it is better; and on how many **tasks**, the sets of examples it was tried on.

This paper and its numbers are made up. Its method, Lantern, sorts pictures into kinds. One in a hundred sorted right is a **point**.

Run it. Sentences with a number are marked: a clue, not proof.

**In practice.** Read the title, the abstract and the introduction, then the headings, then the conclusions at the end. That is enough to know what a paper says it found, and whether to read on.

> **Try it.** Fill the four blanks from the claim, so the last line sums it up.

```python start abstract.py id=reading1-abstract-py
# The abstract of a made-up paper, a sentence on each line.
# A point is one picture in a hundred sorted right.
ABSTRACT = [
    'Sorting pictures into kinds is an old problem.',
    'Earlier methods need more pictures than most people have.',
    'We present Lantern, which looks at each picture twice and clips what it sees.',
    'Each set of pictures has 5000 in it.',
    'On the 3 sets we show, Lantern is up to 6.9 points better than Plain.',
    'We believe that this opens a new way to build such systems.',
]

# A sentence with a digit in it is marked.
# A number is a clue to the claim, not proof of it.
# any(...) is True where one letter of the sentence, or more, is a digit.
for sentence in ABSTRACT:
    numbered = any(letter.isdigit() for letter in sentence)
    print('number >' if numbered else '        ', sentence)

# Fill these four from the claim, as the abstract writes them.
method = '?'  # what is new: a name, in quotes
baseline = '?'  # what it is measured beside: a name, in quotes
points = 0  # by how much it is better: a number
tasks = 0  # on how many tasks: a number

print()
# With an f before its quotes, a text takes in the value of each {name}.
said = f'{method} beats {baseline} by up to {points} points on {tasks} tasks.'
print('In one sentence:', said)
```
```python tests
check('method: the name of what is new', lambda: str(method).strip(' .').lower() == 'lantern')
check('baseline: the name of what it is measured beside', lambda: str(baseline).strip(' .').lower() == 'plain')
check('points: wanted as a number, so with no quotes round it' if isinstance(points, str) else 'points: by how much it is better', lambda: points == 6.9)
check('tasks: wanted as a number, so with no quotes round it' if isinstance(tasks, str) else 'tasks: on how many tasks it was tried', lambda: tasks == 3)
```
```done
Lantern beats Plain by up to 6.9 points on 3 tasks: that is the paper. Keep two of its words in mind. "Up to" is the best case, and Plain is what the paper chose to stand beside. The 5000 was a number that led nowhere, and real claims also say "improving over" or "compared to".
```
```python answer
ABSTRACT = [
    'Sorting pictures into kinds is an old problem.',
    'Earlier methods need more pictures than most people have.',
    'We present Lantern, which looks at each picture twice and clips what it sees.',
    'Each set of pictures has 5000 in it.',
    'On the 3 sets we show, Lantern is up to 6.9 points better than Plain.',
    'We believe that this opens a new way to build such systems.',
]

for sentence in ABSTRACT:
    numbered = any(letter.isdigit() for letter in sentence)
    print('number >' if numbered else '        ', sentence)

method = 'Lantern'
baseline = 'Plain'
points = 6.9
tasks = 3

print()
said = f'{method} beats {baseline} by up to {points} points on {tasks} tasks.'
print('In one sentence:', said)
```
```python answer small-letters-and-a-full-stop
method = 'lantern'
baseline = 'Plain.'
points = 6.9
tasks = 3
```

# The figure that carries it
Second, the **figure**: the picture of the results that carries the claim. Before its bars, read its **axis**: the line at the side with the numbers on it. What is counted there, and where does it begin?

A method's **score** is how many pictures of a hundred it sorts right: its points.

The made-up paper's figure has a bar for each of four methods on the task Birds. Its axis begins at 70, not at 0. So a bar is only as tall as its score is above 70.

Run it. Each `print` with `@bars` draws a picture, and both begin at 0. Decide first how many times as tall as Plain's bar Lantern's will look once the axis begins at 70.

> **Try it.** Write `heights` so that each bar is as tall as its score is above `floor`, and look at both pictures again.

```python start figure.py id=reading1-figure-py
# The four methods of a made-up paper, and the score of each on the task Birds.
METHODS = ['Plain', 'Reed', 'Kite', 'Lantern']
BIRDS = [71.2, 74.8, 76.5, 78.1]
FLOOR = 70  # where the axis of the paper's figure begins


# How tall each bar is drawn in a figure whose axis begins at `floor`.
# It gives a new list, and leaves `scores` as it was.
def heights(scores, floor):
    return [1, 1, 1, 1]  # placeholder: replace this line


drawn = heights(BIRDS, FLOOR)
# [... for one in drawn] is a list with one value for each of `drawn`.
# round(one, 1) keeps one place after the point.
bars = [round(one, 1) for one in drawn]
print('@bars as-the-paper-draws-it', bars)
print('@bars from-zero', BIRDS)
# Place -1 is the last of a list. In an f-text, `:.2f` writes two places after the point.
tall = drawn[-1] / drawn[0]
ahead = BIRDS[-1] - BIRDS[0]
print(f'In the figure, the bar of {METHODS[-1]} is {tall:.2f} times as tall as that of Plain.')
print(f'Read off the axis, {METHODS[-1]} is {ahead:.1f} points above Plain.')
```
```python tests
def _near(got):
    """A list with each of its numbers to six places. Anything else is given back as it is, to be shown."""
    if not isinstance(got, list):
        return got
    return [round(one, 6) if isinstance(one, (int, float)) else one for one in got]


check('from 70', lambda: _near(heights([71.2, 78.1], 70)), [1.2, 8.1])
check('from 0 nothing changes', lambda: _near(heights([5, 10], 0)), [5, 10])
check('from 4', lambda: _near(heights([5, 10, 4], 4)), [1, 6, 0])
check('the scores stay as they were', lambda: (heights(BIRDS, 70), BIRDS)[1], [71.2, 74.8, 76.5, 78.1])
```
```done
Nothing in the figure is false, and the eye still sees a method nearly seven times as good. Read off the axis, Lantern is 6.9 points above Plain: of a hundred pictures, it sorts 78.1 right where Plain sorts 71.2. Read the axis first, and the bars after.
```
```python answer
METHODS = ['Plain', 'Reed', 'Kite', 'Lantern']
BIRDS = [71.2, 74.8, 76.5, 78.1]
FLOOR = 70


def heights(scores, floor):
    return [score - floor for score in scores]


drawn = heights(BIRDS, FLOOR)
bars = [round(one, 1) for one in drawn]
print('@bars as-the-paper-draws-it', bars)
print('@bars from-zero', BIRDS)
tall = drawn[-1] / drawn[0]
ahead = BIRDS[-1] - BIRDS[0]
print(f'In the figure, the bar of {METHODS[-1]} is {tall:.2f} times as tall as that of Plain.')
print(f'Read off the axis, {METHODS[-1]} is {ahead:.1f} points above Plain.')
```

# Where the lines cross
Many figures are lines, not bars. Read them in this order. First the axes: what runs along the bottom and up the side, and **which way is better**. Here the side is the score, and higher is better. Many papers give an **error** or a **loss** instead, how wrong a method is: there lower is better.

Then the lines: which is the new method? Then where they **cross**. That is the news.

In this made-up figure, the bottom is how many pictures each method learned from, 100 to 5000. A figure often shows what an abstract leaves out: where the new method is behind.

Run it. Each line is a method.

> **Try it.** Write `first_ahead`: the fewest pictures at which the scores `ours` are above the scores `theirs`, even if they fall behind later, or `None` where they never are. Level is not above.

```python start cross.py id=reading1-cross-py
# The figure of a made-up paper: the score on Birds, by how many pictures a method learned from.
SIZES = [100, 200, 500, 1000, 2000, 5000]
LINES = {
    'Plain': [52.0, 58.4, 63.9, 67.0, 69.5, 71.2],
    'Kite': [48.1, 56.0, 64.2, 70.3, 74.0, 76.5],
    'Lantern': [44.5, 53.2, 63.0, 70.3, 75.2, 78.1],
}

# LINES.items() gives each name with its list. zip goes through two lists side by side.
for name, scores in LINES.items():
    for size, score in zip(SIZES, scores):
        print(f'@line score-by-pictures-learned-from/{name}', size, score)


# The fewest pictures, of `sizes`, at which `ours` is above `theirs`; None where it never is.
# At sizes[at], ours has the score ours[at] and theirs has theirs[at].
# range(len(sizes)) gives each place `at`: 0, 1 and so on. A place past the last stops the program.
def first_ahead(sizes, ours, theirs):
    return 0


for other in ['Plain', 'Kite']:
    fewest = first_ahead(SIZES, LINES['Lantern'], LINES[other])
    print('Lantern is above', other, 'from', fewest, 'pictures.')
```
```python tests
check('Lantern beside Plain', lambda: first_ahead(SIZES, LINES['Lantern'], LINES['Plain']), 1000)
check('level is not above', lambda: first_ahead(SIZES, LINES['Lantern'], LINES['Kite']), 2000)
check('above from the first', lambda: first_ahead([1, 2], [5, 5], [4, 6]), 1)
check('never above', lambda: first_ahead([1, 2], [1, 1], [2, 2]), None)
check('the first time counts, even where it falls behind again', lambda: first_ahead([1, 2, 3], [0, 5, 0], [1, 1, 1]), 2)
check('above only at the last', lambda: first_ahead([1, 2, 3, 4, 5], [0, 0, 0, 0, 9], [1, 1, 1, 1, 1]), 5)
```
```done
With 500 pictures or fewer, Plain does better than Lantern, and at 1000 Lantern and Kite are level. The abstract said that earlier methods need more pictures than most people have. Below 1000, Lantern is the one that loses. The figure says so, to whoever looks where the lines cross.
```
```python answer
SIZES = [100, 200, 500, 1000, 2000, 5000]
LINES = {
    'Plain': [52.0, 58.4, 63.9, 67.0, 69.5, 71.2],
    'Kite': [48.1, 56.0, 64.2, 70.3, 74.0, 76.5],
    'Lantern': [44.5, 53.2, 63.0, 70.3, 75.2, 78.1],
}

for name, scores in LINES.items():
    for size, score in zip(SIZES, scores):
        print(f'@line score-by-pictures-learned-from/{name}', size, score)


def first_ahead(sizes, ours, theirs):
    for at in range(len(sizes)):
        if ours[at] > theirs[at]:
            return sizes[at]
    return None


for other in ['Plain', 'Kite']:
    fewest = first_ahead(SIZES, LINES['Lantern'], LINES[other])
    print('Lantern is above', other, 'from', fewest, 'pictures.')
```

# The table: what beats what
Third, the **table** of results. It has a row for each method and a column for each task. Each number is a score. The paper's own method is the last row, and its best numbers are often in heavy type. The eye goes there.

Do not let it. Go down each column and ask two things. Does the new method have the highest score? And by how much, beside the best of the **other** methods, not the worst?

That difference is the **gap**. Above 0, the new method wins the task. Below 0, it loses.

Run it. The made-up paper's table is printed. `compare` is written: it works out each gap and counts the wins, once `best_of_others` is right. Decide first on how many tasks Lantern wins.

> **Try it.** Write `best_of_others`: on task `t`, the best score of every method but the one called `name`.

```python start table.py id=reading1-table-py
# The table of results of a made-up paper: of a hundred pictures, how many each sorts right.
TASKS = ['Birds', 'Coins', 'Leaves']
TABLE = {
    'Plain': [71.2, 80.5, 64.0],
    'Reed': [74.8, 83.1, 66.3],
    'Kite': [76.5, 82.0, 69.9],
    'Lantern': [78.1, 82.4, 70.2],
}


# On task number t, the best score of every method in the table but the one called `name`.
# `for other in table` goes through the names of the methods, and table[other][t] is one score.
# It must be right for any table, also for one whose scores are all below 0.
# While it gives 0, each gap is the whole score, and Lantern seems to win all three.
# With no `return` it gives None, and `compare` stops: None cannot be taken from a number.
def best_of_others(table, name, t):
    return 0


# How the method called `name` does beside the others, task by task.
# enumerate gives each score with its place t. What it gives back is two values, a pair.
def compare(table, name):
    gaps = []
    wins = 0
    for t, score in enumerate(table[name]):
        gap = score - best_of_others(table, name, t)
        gaps.append(gap)
        if gap > 0:
            wins += 1
    return gaps, wins


# In an f-text, `:<9` fills up with spaces after it to 9 letters, and `:>8` before it to 8.
print(f'{"Method":<9}' + ''.join(f'{task:>8}' for task in TASKS))
for method, scores in TABLE.items():
    print(f'{method:<9}' + ''.join(f'{score:>8.1f}' for score in scores))
print()
gaps, wins = compare(TABLE, 'Lantern')
for task, gap in zip(TASKS, gaps):
    how = 'won by' if gap > 0 else 'lost by'
    print(f'{task:<7} {how:<7} {abs(gap):.1f}')
# A bar for each task: above the line where Lantern wins, below it where it loses.
print('@bars gap-on-each-task', [round(gap, 1) for gap in gaps])
print('Lantern wins on', wins, 'of', len(TASKS), 'tasks.')
```
```python tests
def _compared(table, name):
    """What compare gives, with each gap to six places."""
    gaps, wins = compare(table, name)
    return [round(gap, 6) for gap in gaps], wins


check('the best of the others on Birds', lambda: best_of_others(TABLE, 'Lantern', 0), 76.5)
check('the best of the others for Kite on Leaves', lambda: best_of_others(TABLE, 'Kite', 2), 70.2)
check('scores below 0', lambda: best_of_others({'A': [-5], 'B': [-3], 'C': [-4]}, 'B', 0), -4)
check('Lantern beside the best of the others', lambda: _compared(TABLE, 'Lantern'), ([1.6, -0.7, 0.3], 2))
check('Reed wins one task', lambda: _compared(TABLE, 'Reed'), ([-3.3, 0.7, -3.9], 1))
check('Plain wins none', lambda: _compared(TABLE, 'Plain'), ([-6.9, -2.6, -6.2], 0))
check('level with the best of the others is no win', lambda: _compared({'A': [5, 9], 'B': [5, 7]}, 'A'), ([0, 2], 1))
check('one task and three methods', lambda: _compared({'A': [1], 'B': [4], 'C': [2]}, 'B'), ([2], 1))
check('names are compared with == or !=, by their letters', lambda: best_of_others(TABLE, ''.join(['Lan', 'tern']), 0), 76.5)
```
```done
Two of three, and not by 6.9: that was beside Plain, the weakest row. Beside the best of the others, Lantern is 1.6 ahead on Birds, 0.3 on Leaves, and behind on Coins. Whether 0.3 is anything at all is the next part.
```
```python answer
TASKS = ['Birds', 'Coins', 'Leaves']
TABLE = {
    'Plain': [71.2, 80.5, 64.0],
    'Reed': [74.8, 83.1, 66.3],
    'Kite': [76.5, 82.0, 69.9],
    'Lantern': [78.1, 82.4, 70.2],
}


def best_of_others(table, name, t):
    return max(table[other][t] for other in table if other != name)


def compare(table, name):
    gaps = []
    wins = 0
    for t, score in enumerate(table[name]):
        gap = score - best_of_others(table, name, t)
        gaps.append(gap)
        if gap > 0:
            wins += 1
    return gaps, wins


print(f'{"Method":<9}' + ''.join(f'{task:>8}' for task in TASKS))
for method, scores in TABLE.items():
    print(f'{method:<9}' + ''.join(f'{score:>8.1f}' for score in scores))
print()
gaps, wins = compare(TABLE, 'Lantern')
for task, gap in zip(TASKS, gaps):
    how = 'won by' if gap > 0 else 'lost by'
    print(f'{task:<7} {how:<7} {abs(gap):.1f}')
print('@bars gap-on-each-task', [round(gap, 1) for gap in gaps])
print('Lantern wins on', wins, 'of', len(TASKS), 'tasks.')
```
