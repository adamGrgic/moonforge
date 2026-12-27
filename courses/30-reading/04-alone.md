workspace: reading | Reading an ML paper
project: reading4 | 4 · On your own

# A second paper
Here is a second made-up paper, about Harbor, a method that sorts sounds into kinds. Every number in it is made up too.

It has an abstract, a table and three lines of appendix, all in the program. This time nothing says which question to ask. Some of its claims do not hold, and at least one does.

Read it as you have learned to: the claim first, then what it was measured beside, then how many runs and how many tasks are behind it. Write what you need above your notes, as in any lesson before.

> **Try it.** Fill in your notes: `honest`, one number: the mean gap for Harbor, over every task it was tried on and beside the best of the others; and `holds`, the sentence, 2 or 3, that the figures support.

```python start second.py id=reading4-second-py
# A second made-up paper. No real paper is quoted, and every number is made up.
# Two texts with no comma between them are one text.
ABSTRACT = [
    'We present Harbor, which listens to each sound at two speeds.',
    'On the 3 sets of sounds we show, Harbor is up to 5.8 points better '
    'than the best of the other methods.',
    "On Engines, every one of Harbor's five runs beats every one of Moss's five runs.",
    'We believe that it will serve well wherever sounds are sorted.',
]

# Its table: of a hundred sounds, how many each method sorts right.
# TABLE['Moss'] is one of its rows, and TABLE.values() is all of them without their names.
TASKS = ['Rain', 'Engines', 'Voices']
TABLE = {
    'Basic': [60.1, 70.4, 55.0],
    'Fern': [64.9, 72.0, 58.8],
    'Moss': [63.5, 73.1, 59.6],
    'Harbor': [65.2, 76.2, 60.0],
}

# Its appendix, in three lines.
# 1. Every task Harbor was tried on, and its score there less the best score of the others.
TRIED = {'Rain': 0.3, 'Engines': 3.1, 'Voices': 0.4, 'Waves': -2.4, 'Bells': -1.9}
# 2. Five runs on Engines, each from another seed, of Harbor and of Moss,
#    the best of the others on Engines.
RUNS = {
    'Moss': [73.1, 72.8, 73.5, 72.6, 73.0],
    'Harbor': [76.2, 75.4, 75.9, 76.6, 75.7],
}
# 3. All four methods were tuned alike, on sounds kept apart from those scored here.

for number, sentence in enumerate(ABSTRACT, 1):
    print(number, sentence)
print()
print(f'{"Method":<8}' + ''.join(f'{task:>9}' for task in TASKS))
for method, scores in TABLE.items():
    print(f'{method:<8}' + ''.join(f'{score:>9.1f}' for score in scores))
print()

# Your notes on the paper. Write what you need above them.
honest = 0  # the mean gap for Harbor, over every task tried, beside the best of the others
holds = 0  # the sentence, 2 or 3, that the figures support

print('My gap for Harbor:', honest)
print('The figures support sentence', holds)
```
```python tests
# -0.1 is with the gap on Engines as the appendix gives it, and -0.128 with that of the means of the five runs there.
check('the gap: wanted as a number, so with no quotes round it' if isinstance(honest, str) else 'the mean gap over every task tried, beside the best of the others, and below 0 where Harbor is behind', lambda: isinstance(honest, (int, float)) and min(abs(honest - -0.1), abs(honest - -0.128)) < 0.005)
check('the sentence: wanted as a number, so with no quotes round it' if isinstance(holds, str) else 'the sentence the figures support', lambda: holds == 3)
```
```done
Over the five tasks it was tried on, Harbor is 0.1 behind the best of the others. The 5.8 was the gap beside Basic, the weakest row: beside the best of the others it is 3.1 at most. On Engines Harbor is ahead in all 25 pairs of runs, so that sentence holds.
```
```python answer
ABSTRACT = [
    'We present Harbor, which listens to each sound at two speeds.',
    'On the 3 sets of sounds we show, Harbor is up to 5.8 points better '
    'than the best of the other methods.',
    "On Engines, every one of Harbor's five runs beats every one of Moss's five runs.",
    'We believe that it will serve well wherever sounds are sorted.',
]

TASKS = ['Rain', 'Engines', 'Voices']
TABLE = {
    'Basic': [60.1, 70.4, 55.0],
    'Fern': [64.9, 72.0, 58.8],
    'Moss': [63.5, 73.1, 59.6],
    'Harbor': [65.2, 76.2, 60.0],
}

TRIED = {'Rain': 0.3, 'Engines': 3.1, 'Voices': 0.4, 'Waves': -2.4, 'Bells': -1.9}
# Moss is the best of the others on Engines.
RUNS = {
    'Moss': [73.1, 72.8, 73.5, 72.6, 73.0],
    'Harbor': [76.2, 75.4, 75.9, 76.6, 75.7],
}

for number, sentence in enumerate(ABSTRACT, 1):
    print(number, sentence)
print()
print(f'{"Method":<8}' + ''.join(f'{task:>9}' for task in TASKS))
for method, scores in TABLE.items():
    print(f'{method:<8}' + ''.join(f'{score:>9.1f}' for score in scores))
print()

# The gaps of every task tried, and their mean.
gaps = TRIED.values()
mean = sum(gaps) / len(gaps)
print(f'Over {len(gaps)} tasks tried, the mean gap is {mean:.2f}')

# On Engines, every pair of one run of Harbor and one of Moss.
ahead = 0
for one in RUNS['Harbor']:
    for other in RUNS['Moss']:
        if one > other:
            ahead += 1
print('On Engines, Harbor is ahead in', ahead, 'pairs of 25.')

honest = round(mean, 2)
holds = 3

print('My gap for Harbor:', honest)
print('The figures support sentence', holds)
```
```python answer by-the-means-of-the-runs
TRIED = {'Rain': 0.3, 'Engines': 3.1, 'Voices': 0.4, 'Waves': -2.4, 'Bells': -1.9}
RUNS = {
    'Moss': [73.1, 72.8, 73.5, 72.6, 73.0],
    'Harbor': [76.2, 75.4, 75.9, 76.6, 75.7],
}


def mean(numbers):
    return sum(numbers) / len(numbers)


TRIED['Engines'] = mean(RUNS['Harbor']) - mean(RUNS['Moss'])
honest = mean(list(TRIED.values()))
holds = 3
```
```python fails the-sum-of-the-gaps
honest = 0.3 + 3.1 + 0.4 - 2.4 - 1.9
holds = 3
```

## What to ask of a paper
The questions of this course, in one place.

1. What is the claim: which method, beside which baseline, by how much, on how many tasks?
2. Where does the figure's axis begin, and where do its lines cross?
3. How big is the gap beside the best of the others, not the weakest?
4. Was the baseline tuned with the same care, on data kept apart?
5. How many runs is each number from, and is it their mean or their best?
6. How many tasks were tried, and how many are shown?
7. What does the method cost to run?
8. Does the idea show when you try it small, on more than one seed, and which part does the work?

Every fault in this course is found in published papers, and so is every kind of care.
