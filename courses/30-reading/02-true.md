workspace: reading | Reading an ML paper
project: reading2 | 2 · Is it true?

# Beside what was it measured?
A new method is measured beside an older one, its baseline. The gap between the two is the paper's result, so how the baseline was treated matters.

Every method has **settings**: numbers chosen before it is run, such as how long it learns. A good one can be worth several points. Looking for it is **tuning**.

A note under the made-up paper's table says that Lantern was tried with six settings, and the best was kept. Plain, Reed and Kite each had only the one they came with.

Run it. The lines are the two methods’ scores on Birds for six choices of settings, 1 to 6. The paper's gap is from the top of Lantern's line to the left end of Plain's.

**In practice.** Papers call settings **hyperparameters**. A careful paper chooses them on **validation** examples: some kept apart, never those its final scores come from. Here both lists are final scores, so even with both tuned, each best was picked on the pictures it is judged on.

> **Try it.** Decide first how much of the 6.9 is left once both are tuned. Then write `fair`: our best score less their best.

```python start baseline.py id=reading2-baseline-py
# The score on the task Birds at each of six settings. The numbers of a made-up paper.
SETTINGS = [1, 2, 3, 4, 5, 6]
PLAIN = [71.2, 73.9, 76.0, 75.1, 72.4, 70.3]
LANTERN = [74.0, 76.2, 78.1, 77.0, 75.5, 73.1]


# The gap as the paper measures it: our best setting beside their first.
# max(ours) is the largest number of the list `ours`, which stays as it was.
def paper(ours, theirs):
    return max(ours) - theirs[0]


# The gap where both are tuned alike: our best setting beside their best.
def fair(ours, theirs):
    return 0


for setting, plain, lantern in zip(SETTINGS, PLAIN, LANTERN):
    print('@line score-at-each-setting/Plain', setting, plain)
    print('@line score-at-each-setting/Lantern', setting, lantern)
print(f'The gap in the paper:    {paper(LANTERN, PLAIN):.1f} points.')
print(f'The gap with both tuned: {fair(LANTERN, PLAIN):.1f} points.')
```
```python tests
check('Lantern and Plain, both tuned', lambda: fair(LANTERN, PLAIN), 2.1)
check('best beside best, wherever they stand', lambda: fair([1, 5, 3], [2, 1, 4]), 1)
check('a method that is behind once both are tuned', lambda: fair([3, 2], [1, 6]), -3)
check('one setting each', lambda: fair([7], [4]), 3)
check('the scores of Lantern stay in the order of the settings', lambda: (fair(LANTERN, PLAIN), LANTERN)[1], [74.0, 76.2, 78.1, 77.0, 75.5, 73.1])
check('and so do those of Plain', lambda: (fair(LANTERN, PLAIN), PLAIN)[1], [71.2, 73.9, 76.0, 75.1, 72.4, 70.3])
```
```done
6.9 became 2.1: over two thirds of the claim was the tuning. And Kite and Reed had one setting too, so the 1.6 of part 1 is owed the same question: tuned Plain, at 76.0, is already within 0.5 of Kite. When you read a gap, ask whether the baseline was run with the same care, on the same data.
```
```python answer
SETTINGS = [1, 2, 3, 4, 5, 6]
PLAIN = [71.2, 73.9, 76.0, 75.1, 72.4, 70.3]
LANTERN = [74.0, 76.2, 78.1, 77.0, 75.5, 73.1]


def paper(ours, theirs):
    return max(ours) - theirs[0]


def fair(ours, theirs):
    return max(ours) - max(theirs)


for setting, plain, lantern in zip(SETTINGS, PLAIN, LANTERN):
    print('@line score-at-each-setting/Plain', setting, plain)
    print('@line score-at-each-setting/Lantern', setting, lantern)
print(f'The gap in the paper:    {paper(LANTERN, PLAIN):.1f} points.')
print(f'The gap with both tuned: {fair(LANTERN, PLAIN):.1f} points.')
```

# One number from many runs
A method that learns begins from numbers drawn by chance. The **seed** is a number that says which draw it gets. Give the same method another seed, and its score is a little different. Each time is one **run**.

So a score in a table is one of many it could have been. A careful paper runs each method several times and gives the **mean**: the sum of the scores, divided by how many there are.

The made-up paper has an **appendix**: pages at the end for what did not fit. It lists five runs of Lantern and five of Kite on the task Leaves. The table gave the best run of Lantern, 70.2, and the first run of Kite, 69.9.

Run it. Each dot is a run: which method looks ahead to you?

> **Try it.** Write `mean`, and see whether the means agree with you.

```python start runs.py id=reading2-runs-py
# Five runs of two methods on the task Leaves, each with another seed.
# The numbers of a made-up paper.
RUNS = {
    'Kite': [69.9, 69.5, 70.3, 69.2, 69.6],
    'Lantern': [68.9, 70.2, 69.4, 68.1, 69.9],
}


# The mean of a list of scores: their sum, divided by how many there are.
# `/` divides and keeps what is after the point. `//` would drop it.
def mean(scores):
    return 0


for method, runs in RUNS.items():
    # enumerate(runs, 1) gives each score with its number, counted from 1.
    for run, score in enumerate(runs, 1):
        print(f'@dot score-of-each-run/{method}', run, score)
    print(f'{method:<8} mean {mean(runs):.1f}')
gap = mean(RUNS['Lantern']) - mean(RUNS['Kite'])
print(f'The mean of Lantern less the mean of Kite: {gap:.1f} points.')
```
```python tests
check('the mean of 1, 2 and 6', lambda: mean([1, 2, 6]), 3.0)
check('the mean of one score', lambda: mean([5]), 5.0)
check('a mean that is no round number', lambda: mean([1, 2, 2]), 5 / 3)
check('the mean of the runs of Lantern', lambda: mean(RUNS['Lantern']), 69.3)
check('the mean of the runs of Kite', lambda: mean(RUNS['Kite']), 69.7)
```
```done
By the means Kite is 0.4 ahead, the other way round from the table. A paper writes the mean as x̄ = (1/n) Σ xᵢ. Read it so: x̄, said "x bar", is the mean. xᵢ is the i-th score, from x₁ to xₙ. Σ adds them all up, as your loop or `sum` does. Multiplying by 1/n divides by n, how many there are. Whether 0.4 settles it is the next step.
```
```python answer
RUNS = {
    'Kite': [69.9, 69.5, 70.3, 69.2, 69.6],
    'Lantern': [68.9, 70.2, 69.4, 68.1, 69.9],
}


def mean(scores):
    return sum(scores) / len(scores)


for method, runs in RUNS.items():
    for run, score in enumerate(runs, 1):
        print(f'@dot score-of-each-run/{method}', run, score)
    print(f'{method:<8} mean {mean(runs):.1f}')
gap = mean(RUNS['Lantern']) - mean(RUNS['Kite'])
print(f'The mean of Lantern less the mean of Kite: {gap:.1f} points.')
```

## How far apart the runs are
Lantern's runs alone go from 68.1 to 70.2, 2.1 apart. So a gap between two runs smaller than that says nothing: another seed could turn it round. That rule of thumb lets only large gaps pass.

A mean moves less than one run does, so for means the rule is too strict. Take each run of Lantern with each of Kite: 5 times 5 is 25 pairs. Count who is ahead in each. The 25 reuse the same ten runs, so they are not 25 new tries.

The program also deals the ten scores into two fives, every way there is, as if the method made no difference. If many deals put the means 0.4 apart, chance alone does that easily.

**In practice.** A ± beside a score, or error bars on a figure, can show how much the runs differ or how uncertain their mean is. Look for which one the paper gives before comparing two methods.

> **Then.** Write `ahead(ours, theirs)`: of every pair of one run of ours and one of theirs, how many have ours higher.

```python start pairs.py on
from itertools import combinations


# Of every pair of one run of ours and one run of theirs, how many have ours higher.
# A level pair counts for neither, so the two counts need not come to 25.
def ahead(ours, theirs):
    return 0


def spread(runs):
    return max(runs) - min(runs)


for method, runs in RUNS.items():
    print(f'{method} runs are {spread(runs):.1f} apart.')
print('Pairs with Lantern ahead:', ahead(RUNS['Lantern'], RUNS['Kite']), 'of 25')
print('Pairs with Kite ahead:   ', ahead(RUNS['Kite'], RUNS['Lantern']), 'of 25')

# Deal the ten scores into two fives, every way there is. combinations(range(10), 5) gives every
# choice of five of the places 0 to 9, for the first five. Count how often the two means lie as
# far apart as the methods' means do. 1e-9 is next to nothing: it lets level count as level.
ten = RUNS['Lantern'] + RUNS['Kite']
apart = abs(mean(RUNS['Lantern']) - mean(RUNS['Kite']))
deals = 0
far = 0
for places in combinations(range(10), 5):
    one = [ten[at] for at in places]
    other = [ten[at] for at in range(10) if at not in places]
    deals += 1
    if abs(mean(one) - mean(other)) >= apart - 1e-9:
        far += 1
print('Of the', deals, 'ways to deal these ten scores into two fives,', far)
print(f'put the means {apart:.1f} or more apart.')
```
```python tests
check('Lantern is ahead in 8 pairs', lambda: ahead(RUNS['Lantern'], RUNS['Kite']), 8)
check('Kite is ahead in 16 pairs', lambda: ahead(RUNS['Kite'], RUNS['Lantern']), 16)
check('a level pair counts for neither', lambda: ahead([1], [1]), 0)
check('every run of ours beside every run of theirs', lambda: ahead([5, 6], [1, 2]), 4)
check('one of two', lambda: ahead([3, 1], [2]), 1)
```
```done
Kite is ahead in 16 pairs of 25, Lantern in 8, and one is level: the paper's table showed one of the 8. And 102 deals of 252 put the means 0.4 apart or more, with no method behind them at all. These runs cannot say which is ahead. Look for how many runs a number is from, and whether it is their mean or their best.
```
```python answer
RUNS = {
    'Kite': [69.9, 69.5, 70.3, 69.2, 69.6],
    'Lantern': [68.9, 70.2, 69.4, 68.1, 69.9],
}


def mean(scores):
    return sum(scores) / len(scores)


for method, runs in RUNS.items():
    for run, score in enumerate(runs, 1):
        print(f'@dot score-of-each-run/{method}', run, score)
    print(f'{method:<8} mean {mean(runs):.1f}')
gap = mean(RUNS['Lantern']) - mean(RUNS['Kite'])
print(f'The mean of Lantern less the mean of Kite: {gap:.1f} points.')


from itertools import combinations


def ahead(ours, theirs):
    count = 0
    for one in ours:
        for other in theirs:
            if one > other:
                count += 1
    return count


def spread(runs):
    return max(runs) - min(runs)


for method, runs in RUNS.items():
    print(f'{method} runs are {spread(runs):.1f} apart.')
print('Pairs with Lantern ahead:', ahead(RUNS['Lantern'], RUNS['Kite']), 'of 25')
print('Pairs with Kite ahead:   ', ahead(RUNS['Kite'], RUNS['Lantern']), 'of 25')

ten = RUNS['Lantern'] + RUNS['Kite']
apart = abs(mean(RUNS['Lantern']) - mean(RUNS['Kite']))
deals = 0
far = 0
for places in combinations(range(10), 5):
    one = [ten[at] for at in places]
    other = [ten[at] for at in range(10) if at not in places]
    deals += 1
    if abs(mean(one) - mean(other)) >= apart - 1e-9:
        far += 1
print('Of the', deals, 'ways to deal these ten scores into two fives,', far)
print(f'put the means {apart:.1f} or more apart.')
```

# Reading a formula
A formula is a loop written short. The mean you wrote is x̄ = (1/n) Σ xᵢ.

**Σ**, sigma, says: add up what follows, once for each i. Below it stands where i begins, above it where i ends, or both to its right: Σᵢ₌₁ⁿ, said "the sum for i from 1 to n". With none, i goes over the whole list.

**xᵢ**, said "x i", is the i-th number of x. Most papers count from 1 and programs from 0: x₁ is `x[0]`, xₙ is `x[n - 1]`.

A mark above names something new: x̄, "x bar", is the mean, and ŷ, "y hat", a guess at y. ² squares: multiplies by itself.

The **mean squared error** scores guesses of numbers: MSE = (1/n) Σᵢ₌₁ⁿ (yᵢ − ŷᵢ)².

**In practice.** It is the usual score of a method that guesses numbers, such as a price. Lower is better. Squaring makes a miss of 2 count four times one of 1, and a miss below as much as one above.

> **Try it.** Say it aloud, then write `mse(y, y_hat)`: yᵢ the true numbers, ŷᵢ the guesses.

```python start formula.py id=reading2-formula-py
# A made-up method guesses the weight of six parcels, in kilograms.
# y holds the true weights and y_hat the guesses: y[0] and y_hat[0] are y₁ and ŷ₁.
y = [2.0, 3.5, 1.2, 4.0, 2.8, 5.1]
y_hat = [2.4, 3.1, 1.2, 4.9, 2.5, 4.6]


# MSE = (1/n) Σᵢ₌₁ⁿ (yᵢ − ŷᵢ)²
# a ** 2 is a squared. range(n) gives 0, 1 and so on, up to n - 1.
# y[n] is past the last and stops the program. y[-1] does not: it reads the last, and says nothing.
def mse(y, y_hat):
    return 0


n = len(y)
for i in range(1, n + 1):  # from 1 up to n: the second number is where it stops
    print(f'i = {i}   y{i} = {y[i - 1]}   ŷ{i} = {y_hat[i - 1]}')
print(f'MSE = {mse(y, y_hat):.3f}')
```
```python tests
def _places():
    """The places that mse asks its two lists of three for, by their numbers."""
    asked = []

    class Noted(list):
        def __getitem__(self, at):
            if isinstance(at, int):
                asked.append(at)
            return super().__getitem__(at)

    mse(Noted([1, 2, 4]), Noted([1, 3, 3]))
    return asked


def _one_way():
    asked = _places()
    return all(0 <= at < 3 for at in asked) or all(-3 <= at < 0 for at in asked)


check('its places run one way: from y[0] up to y[n - 1], or all counted from the end. y[i - 1] with i at 0 is y[-1], the last', _one_way)
check('the six parcels', lambda: mse(y, y_hat), 0.245)
check('one parcel 3 off counts 9', lambda: mse([5], [2]), 9.0)
check('a miss below counts as much as one above', lambda: mse([3, 5], [1, 7]), 4.0)
check('the sum is divided by n, how many there are', lambda: mse([2, 2, 2, 2], [0, 0, 0, 0]), 4.0)
check('the first pair, y₁ and ŷ₁, is counted', lambda: mse([9, 1, 1], [6, 1, 1]), 3.0)
check('the last pair, yₙ and ŷₙ, is counted', lambda: mse([1, 1, 9], [1, 1, 6]), 3.0)
```
```done
The guesses' MSE is 0.245. Aloud, the formula is: one over n, times the sum for i from 1 to n of y i less y hat i, squared. Each piece was a line of your function: the loop is Σ, its first and last turns are the marks around it, and the division is the 1/n.
```
```python answer
y = [2.0, 3.5, 1.2, 4.0, 2.8, 5.1]
y_hat = [2.4, 3.1, 1.2, 4.9, 2.5, 4.6]


def mse(y, y_hat):
    n = len(y)
    total = 0
    for i in range(n):
        total += (y[i] - y_hat[i]) ** 2
    return total / n


n = len(y)
for i in range(1, n + 1):
    print(f'i = {i}   y{i} = {y[i - 1]}   ŷ{i} = {y_hat[i - 1]}')
print(f'MSE = {mse(y, y_hat):.3f}')
```

## The other way round
Going back is the same reading. Some papers leave out a method's first timing, which is slow while it starts. The program holds such a loop, over a list x of n timings. Which of these does it stand for? They count from 1, as most papers do.

1. (1/n) Σᵢ₌₁ⁿ xᵢ
2. (1/(n − 1)) Σᵢ₌₁ⁿ⁻¹ xᵢ
3. (1/(n − 1)) Σᵢ₌₂ⁿ xᵢ
4. (1/n) Σᵢ₌₂ⁿ xᵢ

> **Then.** Read the loop, and set `stands` to the number of its formula.

```python start back.py
# Five times to sort one picture, in thousandths of a second. The numbers are made up.
x = [9.0, 3.6, 3.5, 3.8, 3.7]


# The loop of a made-up paper. range(1, n) gives 1, 2 and so on, up to n - 1.
def timing(x):
    n = len(x)
    total = 0
    for i in range(1, n):
        total += x[i]
    return total / (n - 1)


# ', '.join(...) puts texts in a row with a comma between them, and str(one) is a number as text.
print('Of', ', '.join(str(one) for one in x), f'the loop gives {timing(x):.2f}')

# The number, 1 to 4, of the formula the loop stands for.
stands = 0
print('The loop stands for formula', stands)
```
```python tests
check('one of the four, by its number', lambda: stands in [1, 2, 3, 4])
check('it divides as the loop does', lambda: stands in [2, 3])
check('its sum begins and ends where the loop does, counted from 1', lambda: stands in [3, 4])
```
```done
Formula 3. The loop's i = 1 is x[1], the second timing, which a paper calls x₂; its last, i = n − 1, is xₙ. Formula 2 copies the program's numbers, and leaves out the last timing in place of the first. Where a paper's marks and a program's differ by one, look first at where each counts from.
```
```python answer
x = [9.0, 3.6, 3.5, 3.8, 3.7]


def timing(x):
    n = len(x)
    total = 0
    for i in range(1, n):
        total += x[i]
    return total / (n - 1)


print('Of', ', '.join(str(one) for one in x), f'the loop gives {timing(x):.2f}')

stands = 3
print('The loop stands for formula', stands)
```

# What is not shown
A paper shows what its writers chose to show. What they left out is part of the result too. Look for it in the appendix, in the notes under a table, and behind words such as *selected*.

The made-up paper's table has three tasks. Its appendix says that Lantern was tried on eight, with the **gap** on each: the score of Lantern less the best score of the other methods.

Trying eight tasks and showing the best three is **picking**, in the papers' own word **cherry-picking**. Any method looks good on the tasks where it did best.

Run it. The bars are the eight gaps, and the three in the paper's table are marked. Guess first how many of the eight Lantern won.

> **Try it.** Write `top`: the `k` largest numbers of a list, the largest first. The output shows whether those are the paper's three.

```python start shown.py id=reading2-shown-py
# The gap on each task that Lantern was tried on: its score less the best of the others.
# The numbers of a made-up paper, in the order of its appendix.
TASKS = ['Bells', 'Birds', 'Coins', 'Keys', 'Leaves', 'Maps', 'Shells', 'Stamps']
GAPS = [-1.1, 1.6, -0.7, -1.5, 0.3, -2.0, -1.2, -0.9]
SHOWN = [1, 2, 4]  # where the three tasks of the paper's table stand in the list


# The k largest numbers of a list, the largest first. The list itself stays as it was.
# numbers[:k] is the first k of a list. sorted(numbers, reverse=True) is a new list with the
# largest first; numbers.sort() changes the list itself, and gives None.
def top(numbers, k):
    return numbers[:k]


def mean(numbers):
    return sum(numbers) / len(numbers)


# The numbers of a list in a row, with a comma between them.
def row(numbers):
    return ', '.join(str(one) for one in numbers)


for at, (task, gap) in enumerate(zip(TASKS, GAPS)):
    print(f'{task:<7}{gap:>5.1f}' + ('  in the table' if at in SHOWN else ''))
shown = [GAPS[at] for at in SHOWN]
ahead = len([gap for gap in GAPS if gap > 0])
print('@bars gap-on-each-task', GAPS, *SHOWN)  # `*` hands over the numbers of a list one by one
print(f'In the paper:  {row(shown)}  with a mean of {mean(shown):.1f}')
print('The top three:', row(top(GAPS, 3)))
print(f'All eight: ahead on {ahead} of 8, with a mean of {mean(GAPS):.1f}')
```
```python tests
check('the two largest of 3, 1 and 2', lambda: top([3, 1, 2], 2), [3, 2])
check('numbers below 0 are put in order as numbers', lambda: top([-1, -10, -2, 5], 3), [5, -1, -2])
check('the top three of the eight gaps', lambda: top(GAPS, 3), [1.6, 0.3, -0.7])
check('all of a list, the largest first', lambda: top([2, 9, 4], 3), [9, 4, 2])
check('a number that comes twice counts twice', lambda: top([3, 3, 1], 2), [3, 3])
check('the list it was given stays as it was', lambda: (top(GAPS, 3), GAPS)[1], [-1.1, 1.6, -0.7, -1.5, 0.3, -2.0, -1.2, -0.9])
```
```done
The three in the paper are the top three of eight. Over all eight, Lantern is ahead on two as printed, and one of them is Leaves, which the runs undid. On the mean it is 0.7 behind. The abstract said "on the 3 sets we show", and that is true. When a paper says "on three tasks", ask how many there were.
```
```python answer
TASKS = ['Bells', 'Birds', 'Coins', 'Keys', 'Leaves', 'Maps', 'Shells', 'Stamps']
GAPS = [-1.1, 1.6, -0.7, -1.5, 0.3, -2.0, -1.2, -0.9]
SHOWN = [1, 2, 4]


def top(numbers, k):
    return sorted(numbers, reverse=True)[:k]


def mean(numbers):
    return sum(numbers) / len(numbers)


def row(numbers):
    return ', '.join(str(one) for one in numbers)


for at, (task, gap) in enumerate(zip(TASKS, GAPS)):
    print(f'{task:<7}{gap:>5.1f}' + ('  in the table' if at in SHOWN else ''))
shown = [GAPS[at] for at in SHOWN]
ahead = len([gap for gap in GAPS if gap > 0])
print('@bars gap-on-each-task', GAPS, *SHOWN)
print(f'In the paper:  {row(shown)}  with a mean of {mean(shown):.1f}')
print('The top three:', row(top(GAPS, 3)))
print(f'All eight: ahead on {ahead} of 8, with a mean of {mean(GAPS):.1f}')
```

# What it costs
A table of scores has no column for what a method costs: the time it takes, and the memory it needs. Lantern looks at each picture twice, and Plain once.

The made-up paper's appendix gives each method's time to sort one picture, in thousandths of a second. All four were timed one picture at a time on the same machine, with Lantern's second look counted.

| Method | Score on Birds | Time for one picture | Memory, in millions of bytes |
|---|---:|---:|---:|
| Plain | 71.2 | 0.3 | 40 |
| Reed | 74.8 | 0.5 | 55 |
| Kite | 76.5 | 1.4 | 120 |
| Lantern | 78.1 | 3.6 | 130 |

Say a camera sends a picture every 2 thousandths of a second. A slower method falls behind. That limit is a **deadline**.

Decide first which method you would pick.

> **Try it.** Write `pick(methods, deadline)`: the name of the best scorer among those whose time is within the deadline, or `None` where none is.

```python start cost.py id=reading2-cost-py
# From the appendix of a made-up paper: each method's score on Birds, and the time it takes
# to sort one picture, in thousandths of a second, timed on the same machine.
METHODS = [
    {'name': 'Plain', 'score': 71.2, 'time': 0.3},
    {'name': 'Reed', 'score': 74.8, 'time': 0.5},
    {'name': 'Kite', 'score': 76.5, 'time': 1.4},
    {'name': 'Lantern', 'score': 78.1, 'time': 3.6},
]


# The name of the best scorer whose time is no more than the deadline; None where none is.
# Of one method, one['score'] is its score. Where none is in time there is no best to look at:
# max of an empty list stops the program, and so does asking None for its score.
# max by itself cannot compare two methods either. A loop can keep the best one so far.
def pick(methods, deadline):
    return None


print('@bars time-for-one-picture', [one['time'] for one in METHODS])
print('One picture by Lantern takes as long as', round(3.6 / 0.3), 'by Plain.')
for deadline in [5, 2, 1, 0.1]:
    print('Within', deadline, 'thousandths of a second:', pick(METHODS, deadline))
```
```python tests
check('within 2, Kite', lambda: pick(METHODS, 2), 'Kite')
check('within 5, Lantern', lambda: pick(METHODS, 5), 'Lantern')
check('a time equal to the deadline is within it', lambda: pick(METHODS, 1.4), 'Kite')
check('within 0.1, none', lambda: pick(METHODS, 0.1), None)
_two = [
    {'name': 'B', 'score': 9, 'time': 2},
    {'name': 'A', 'score': 5, 'time': 1},
]
check('the best scorer, not the fastest', lambda: pick(_two, 3), 'B')
check('the best scorer, wherever it stands', lambda: pick(_two[::-1], 3), 'B')
check('the best scorer, not the slowest that is in time', lambda: pick([{'name': 'C', 'score': 7, 'time': 3}] + _two, 3), 'B')
check('the list it was given stays as it was', lambda: (pick(_two, 3), [one['name'] for one in _two])[1], ['B', 'A'])
check('and so does the list of the four', lambda: (pick(METHODS, 3), [one['name'] for one in METHODS])[1], ['Plain', 'Reed', 'Kite', 'Lantern'])
```
```done
Within 2 thousandths, Lantern is out, and Kite is the pick: 1.6 points behind and over twice as fast. One picture by Lantern takes as long as 12 by Plain. Whether 1.6 points is worth that depends on the job, and the paper cannot decide it for you. It can say what its method costs, and should.
```
```python answer
METHODS = [
    {'name': 'Plain', 'score': 71.2, 'time': 0.3},
    {'name': 'Reed', 'score': 74.8, 'time': 0.5},
    {'name': 'Kite', 'score': 76.5, 'time': 1.4},
    {'name': 'Lantern', 'score': 78.1, 'time': 3.6},
]


def pick(methods, deadline):
    best = None
    for one in methods:
        if one['time'] <= deadline and (best is None or one['score'] > best['score']):
            best = one
    return None if best is None else best['name']


print('@bars time-for-one-picture', [one['time'] for one in METHODS])
print('One picture by Lantern takes as long as', round(3.6 / 0.3), 'by Plain.')
for deadline in [5, 2, 1, 0.1]:
    print('Within', deadline, 'thousandths of a second:', pick(METHODS, deadline))
```
```python answer max-with-a-key
METHODS = [
    {'name': 'Plain', 'score': 71.2, 'time': 0.3},
    {'name': 'Reed', 'score': 74.8, 'time': 0.5},
    {'name': 'Kite', 'score': 76.5, 'time': 1.4},
    {'name': 'Lantern', 'score': 78.1, 'time': 3.6},
]


def pick(methods, deadline):
    in_time = [one for one in methods if one['time'] <= deadline]
    return max(in_time, key=lambda one: one['score'])['name'] if in_time else None
```
```python fails the-slowest-in-time
METHODS = [
    {'name': 'Plain', 'score': 71.2, 'time': 0.3},
    {'name': 'Reed', 'score': 74.8, 'time': 0.5},
    {'name': 'Kite', 'score': 76.5, 'time': 1.4},
    {'name': 'Lantern', 'score': 78.1, 'time': 3.6},
]


def pick(methods, deadline):
    in_time = [one for one in methods if one['time'] <= deadline]
    return max(in_time, key=lambda one: one['time'])['name'] if in_time else None
```
