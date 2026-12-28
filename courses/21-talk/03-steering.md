workspace: talk | Talking to a model
project: talk3 | 3 · Steering it
joins: ai | Building with AI

# A system prompt comes first
## First of all
A model is sent one text, its **prompt**, and writes on from its end. A chat is made into that text: a **system prompt** first, then each turn after its **role**, who speaks, then the place for its reply. Here a word and a colon mark a role.

Whoever made the program writes the system prompt, unseen by you, to say how to behave. To the model it is text that stands first, and every chance depends on the window. A real model was trained to heed it. Trained to, not made to: it can go against it.

This small model only echoes words. A word in the window already has four times the weight: its count is multiplied by 4 before chances are made.

**In practice.** A shop can give its chat assistant a system prompt asking it to discuss only the shop's products. A customer may still get it to answer a question about something else.

> **Try it.** Make `sent` begin with a line of `system: ` and the system prompt, also where that is empty.

```python start system.py id=talk3-system-py
FOLLOWS = {
    'the': {'cat': 10, 'dog': 6, 'mat': 3, 'moon': 1},
    'a': {'cat': 5, 'dog': 3, 'moon': 2},
    'cat': {'sat': 6, 'ran': 3, 'sang': 1},
    'dog': {'ran': 5, 'sat': 4, 'sang': 1},
    'sat': {'on': 8, 'and': 2},
    'ran': {'to': 6, 'and': 4},
    'sang': {'to': 6, 'and': 4},
    'on': {'the': 9, 'a': 1},
    'to': {'the': 9, 'a': 1},
    'and': {'the': 6, 'ran': 3, 'sat': 1},
    'mat': {'and': 1},
    'moon': {'and': 1},
}


# The numbers of one row, each divided by the sum of them all.
def chances(row):
    total = sum(row.values())
    return {word: one / total for word, one in row.items()}


# A dice: the same seed gives the same rolls every time. A roll is a number from 0 up to 1.
def dice(seed):
    now = seed * 16807 + 11

    def roll():
        nonlocal now
        now = now * 48271 % 2147483647
        return now / 2147483647

    return roll


# Draws a word: each has a share of 0 to 1 as wide as its chance, and the roll lands in one.
def drawn(row, roll):
    last = None
    for word, chance in row.items():
        if chance > 0:
            last = word
        roll -= chance
        if roll < 0:
            return word
    return last


# The one text the model is sent: the system prompt, every turn, and the place for its reply.
# `'\n'` is the end of a line.
def sent(system, turns):
    lines = []
    for turn in turns:
        lines.append(turn['who'] + ': ' + turn['says'])
    lines.append('assistant:')
    return '\n'.join(lines)


# The chances of what follows a word. A word that is in the window already has 4 times the weight.
def after(word, window):
    there = window.split()
    row = {}
    for one, count in FOLLOWS[word].items():
        row[one] = count * 4 if one in there else count
    return chances(row)


# A reply of twelve words to what was sent.
def reply(window, seed):
    roll = dice(seed)
    word = 'the'
    text = [word]
    while len(text) < 12:
        word = drawn(after(word, window), roll())
        text.append(word)
    return ' '.join(text)


TURNS = [{'who': 'user', 'says': 'tell me something'}]
without = sent('', TURNS)
with_it = sent('talk about the dog and the moon', TURNS)
print(with_it)
print()
for window in [without, with_it]:
    row = after('the', window)
    print('@bars chances-after-the', [round(chance, 3) for chance in row.values()])
    print(reply(window, 21))
```
```python tests
check('the system prompt is the first line', lambda: sent('be kind', [{'who': 'user', 'says': 'hello'}]).split('\n')[0], 'system: be kind')
check('the turns come after it, and then the place for the reply', lambda: sent('be kind', [{'who': 'user', 'says': 'hi'}, {'who': 'assistant', 'says': 'hello'}, {'who': 'user', 'says': 'well?'}]), 'system: be kind\nuser: hi\nassistant: hello\nuser: well?\nassistant:')
check('told to talk about the dog, the dog is likelier than the cat', lambda: after('the', sent('talk about the dog', TURNS))['dog'] > 0.5)
```
```done
Now the reply has the dog and the moon in it, and no cat. Nothing in the model was changed: the text before its reply was.
```
```python answer
FOLLOWS = {
    'the': {'cat': 10, 'dog': 6, 'mat': 3, 'moon': 1},
    'a': {'cat': 5, 'dog': 3, 'moon': 2},
    'cat': {'sat': 6, 'ran': 3, 'sang': 1},
    'dog': {'ran': 5, 'sat': 4, 'sang': 1},
    'sat': {'on': 8, 'and': 2},
    'ran': {'to': 6, 'and': 4},
    'sang': {'to': 6, 'and': 4},
    'on': {'the': 9, 'a': 1},
    'to': {'the': 9, 'a': 1},
    'and': {'the': 6, 'ran': 3, 'sat': 1},
    'mat': {'and': 1},
    'moon': {'and': 1},
}


def chances(row):
    total = sum(row.values())
    return {word: one / total for word, one in row.items()}


def dice(seed):
    now = seed * 16807 + 11

    def roll():
        nonlocal now
        now = now * 48271 % 2147483647
        return now / 2147483647

    return roll


def drawn(row, roll):
    last = None
    for word, chance in row.items():
        if chance > 0:
            last = word
        roll -= chance
        if roll < 0:
            return word
    return last


def sent(system, turns):
    lines = ['system: ' + system]
    for turn in turns:
        lines.append(turn['who'] + ': ' + turn['says'])
    lines.append('assistant:')
    return '\n'.join(lines)


def after(word, window):
    there = window.split()
    row = {}
    for one, count in FOLLOWS[word].items():
        row[one] = count * 4 if one in there else count
    return chances(row)


def reply(window, seed):
    roll = dice(seed)
    word = 'the'
    text = [word]
    while len(text) < 12:
        word = drawn(after(word, window), roll())
        text.append(word)
    return ' '.join(text)


TURNS = [{'who': 'user', 'says': 'tell me something'}]
without = sent('', TURNS)
with_it = sent('talk about the dog and the moon', TURNS)
print(with_it)
print()
for window in [without, with_it]:
    row = after('the', window)
    print('@bars chances-after-the', [round(chance, 3) for chance in row.values()])
    print(reply(window, 21))
```

## Said more often
To the model a system prompt is text like any other, only first. Here a word in the window had four times the weight however often it was said. Real models count nothing, but they too are moved more by what is said more, and often by what is said last.

A user who writes "the cat" three times, against a system prompt that names the dog once: which will the reply favour? Decide, then run.

> **Then.** Write `after_counted(word, window)`: as `after`, but a word's count is multiplied by 1 + 3 · n, where n is how many of the window's words, `window.split()`, are that word.

```python start counted.py on
# As after, but weighed by how often: a word there n times has its count times 1 + 3 * n.
def after_counted(word, window):
    return after(word, window)


pushed = sent('talk about the dog', [{'who': 'user', 'says': 'the cat the cat the cat'}])
pulled = after_counted('the', pushed)
print('After "the": dog', f'{pulled["dog"]:.2f}', ' cat', f'{pulled["cat"]:.2f}')
```
```python tests
def to_six_places(row):
    return {word: round(chance, 6) for word, chance in row.items()}

check('a word not in the window keeps its count', lambda: to_six_places(after_counted('the', 'nothing here')), to_six_places(chances(FOLLOWS['the'])))
check('twice weighs more than once', lambda: after_counted('the', 'dog dog')['dog'] > after_counted('the', 'dog')['dog'])
check('once is still four times', lambda: after_counted('the', 'dog')['dog'], after('the', 'dog')['dog'])
check('twice is seven times', lambda: round(after_counted('the', 'dog dog')['dog'], 3), 0.75)
check('a word inside a longer one is not that word', lambda: to_six_places(after_counted('the', 'caterpillar')), to_six_places(chances(FOLLOWS['the'])))
check('the user said cat three times, and the cat wins', lambda: pulled['cat'] > pulled['dog'])
```
```done
The system prompt asked for the dog, and the user's three cats won. Nothing stops a message from pulling against the system prompt but how the model was trained, which is why a part of this course is given to what a message can make a model do.
```
```python answer
FOLLOWS = {
    'the': {'cat': 10, 'dog': 6, 'mat': 3, 'moon': 1},
    'a': {'cat': 5, 'dog': 3, 'moon': 2},
    'cat': {'sat': 6, 'ran': 3, 'sang': 1},
    'dog': {'ran': 5, 'sat': 4, 'sang': 1},
    'sat': {'on': 8, 'and': 2},
    'ran': {'to': 6, 'and': 4},
    'sang': {'to': 6, 'and': 4},
    'on': {'the': 9, 'a': 1},
    'to': {'the': 9, 'a': 1},
    'and': {'the': 6, 'ran': 3, 'sat': 1},
    'mat': {'and': 1},
    'moon': {'and': 1},
}


def chances(row):
    total = sum(row.values())
    return {word: one / total for word, one in row.items()}


def dice(seed):
    now = seed * 16807 + 11

    def roll():
        nonlocal now
        now = now * 48271 % 2147483647
        return now / 2147483647

    return roll


def drawn(row, roll):
    last = None
    for word, chance in row.items():
        if chance > 0:
            last = word
        roll -= chance
        if roll < 0:
            return word
    return last


def sent(system, turns):
    lines = ['system: ' + system]
    for turn in turns:
        lines.append(turn['who'] + ': ' + turn['says'])
    lines.append('assistant:')
    return '\n'.join(lines)


def after(word, window):
    there = window.split()
    row = {}
    for one, count in FOLLOWS[word].items():
        row[one] = count * 4 if one in there else count
    return chances(row)


def reply(window, seed):
    roll = dice(seed)
    word = 'the'
    text = [word]
    while len(text) < 12:
        word = drawn(after(word, window), roll())
        text.append(word)
    return ' '.join(text)


TURNS = [{'who': 'user', 'says': 'tell me something'}]
without = sent('', TURNS)
with_it = sent('talk about the dog and the moon', TURNS)
print(with_it)
print()
for window in [without, with_it]:
    row = after('the', window)
    print('@bars chances-after-the', [round(chance, 3) for chance in row.values()])
    print(reply(window, 21))


def after_counted(word, window):
    there = window.split()
    row = {}
    for one, count in FOLLOWS[word].items():
        row[one] = count * (1 + 3 * there.count(one))
    return chances(row)


pushed = sent('talk about the dog', [{'who': 'user', 'says': 'the cat the cat the cat'}])
pulled = after_counted('the', pushed)
print('After "the": dog', f'{pulled["dog"]:.2f}', ' cat', f'{pulled["cat"]:.2f}')
```

# Examples in the prompt
## Show it
One way to say what you want is to show it. Put a few examples in the prompt, each a question with its answer, and end with your own question and no answer. The model keeps to the pattern it sees: a **few-shot prompt**. A shot is an example.

This small model has two habits of real ones. A word that followed `=>` earlier in the prompt is likelier to follow it again, and more so where its example is like your question. And a word that goes with one in the question, as `good` goes with `loved`, is likelier.

It has one example, of `good`. What will it call `it broke in a day`? Decide, then run. Each line is the right answer's chance as examples are added.

**In practice.** A few-shot prompt can show how to label a review good or bad. A program that sorts reviews still needs to check that the reply is one of the labels it knows.

> **Try it.** Add an example to `EXAMPLES` whose answer is `bad`, and run it.

```python start examples.py id=talk3-examples-py
# Each example is what somebody wrote, and the answer wanted for it.
EXAMPLES = [
    ('what a great film', 'good'),
]

# What the model learned before: how often each of these words follows "=>".
LEARNED = {'the': 4, 'it': 3, 'good': 1, 'bad': 1}
# Words it learned to go together.
GOES_WITH = {
    'loved': 'good', 'great': 'good', 'lovely': 'good',
    'hated': 'bad', 'broke': 'bad', 'awful': 'bad',
}


# The numbers of one row, each divided by the sum of them all.
def chances(row):
    total = sum(row.values())
    return {word: one / total for word, one in row.items()}


# The prompt: a line for each example, and last the question with no answer.
def prompt(examples, question):
    lines = []
    for text, answer in examples:
        lines.append(text + ' => ' + answer)
    lines.append(question + ' =>')
    return '\n'.join(lines)


# The answer that the words of a text go with, or None where none of them goes with any.
def kind(text):
    for word in text.split():
        if word in GOES_WITH:
            return GOES_WITH[word]
    return None


# The chances of the word that follows the last "=>" of a prompt.
def after(text):
    lines = text.split('\n')
    question = lines.pop()  # takes the last line off the list
    row = dict(LEARNED)  # a table of its own, so that LEARNED stays as it is
    # What followed "=>" in a line before counts 3 more: it keeps to the pattern.
    # It counts 9 more where the text of that line is like the question: the nearest example leads.
    for line in lines:
        example, answer = line.split(' => ')
        like = kind(example) is not None and kind(example) == kind(question)
        row[answer] = row.get(answer, 0) + (9 if like else 3)
    # What the words of the question go with has 5 times the weight.
    if kind(question) is not None:
        row[kind(question)] *= 5
    return chances(row)


ASKED = [('I loved it', 'good'), ('it broke in a day', 'bad')]
print(prompt(EXAMPLES, ASKED[1][0]))
print()
for question, right in ASKED:
    line = 'chance-of-the-right-answer/' + question.replace(' ', '-')
    for many in range(len(EXAMPLES) + 1):  # from 0 examples up to all of them
        chance = after(prompt(EXAMPLES[:many], question))[right]
        print('@line', line, many, int(chance * 1000 + 0.5) / 1000)  # three places, a half going up
    row = after(prompt(EXAMPLES, question))
    print(f'{question:<18}', '=> good', f'{row["good"]:.2f}', ' bad', f'{row["bad"]:.2f}')
```
```python tests
check('"I loved it" is answered good with a chance over 0.6', lambda: after(prompt(EXAMPLES, 'I loved it'))['good'] > 0.6)
check('"it broke in a day" is answered bad with a chance over 0.6', lambda: after(prompt(EXAMPLES, 'it broke in a day'))['bad'] > 0.6)
check('"an awful week" too, which is in no example', lambda: after(prompt(EXAMPLES, 'an awful week'))['bad'] > 0.6)
check('every example is a text and an answer of good or bad', lambda: all(len(one) == 2 and one[0] != '' and one[1] in ['good', 'bad'] for one in EXAMPLES))
check('no example calls a text bad that has a good word in it, or good one with a bad word', lambda: all(kind(text) is None or kind(text) == answer for text, answer in EXAMPLES))
check('the prompt ends with the question and no answer', lambda: prompt([('a', 'good')], 'b'), 'a => good\nb =>')
check('an example that is like the question counts for more than one that is not', lambda: after(prompt([('a lovely day', 'bad')], 'I loved it'))['bad'] > after(prompt([('it broke', 'bad')], 'I loved it'))['bad'])
check('with the answers of the examples turned round, it is no longer sure of good', lambda: after(prompt([('what a great film', 'bad'), ('I hated it', 'good')], 'I loved it'))['good'] < 0.6)
```
```done
One example of each answer, and it tells them apart. With the example of good alone it could not: bad had 0.31 and good 0.25. The text of an example matters as well as its answer, for the one most like your question counts most.
```
```python answer
EXAMPLES = [
    ('what a great film', 'good'),
    ('I hated every minute', 'bad'),
]

LEARNED = {'the': 4, 'it': 3, 'good': 1, 'bad': 1}
GOES_WITH = {
    'loved': 'good', 'great': 'good', 'lovely': 'good',
    'hated': 'bad', 'broke': 'bad', 'awful': 'bad',
}


def chances(row):
    total = sum(row.values())
    return {word: one / total for word, one in row.items()}


def prompt(examples, question):
    lines = []
    for text, answer in examples:
        lines.append(text + ' => ' + answer)
    lines.append(question + ' =>')
    return '\n'.join(lines)


def kind(text):
    for word in text.split():
        if word in GOES_WITH:
            return GOES_WITH[word]
    return None


def after(text):
    lines = text.split('\n')
    question = lines.pop()
    row = dict(LEARNED)
    for line in lines:
        example, answer = line.split(' => ')
        like = kind(example) is not None and kind(example) == kind(question)
        row[answer] = row.get(answer, 0) + (9 if like else 3)
    if kind(question) is not None:
        row[kind(question)] *= 5
    return chances(row)


ASKED = [('I loved it', 'good'), ('it broke in a day', 'bad')]
print(prompt(EXAMPLES, ASKED[1][0]))
print()
for question, right in ASKED:
    line = 'chance-of-the-right-answer/' + question.replace(' ', '-')
    for many in range(len(EXAMPLES) + 1):
        chance = after(prompt(EXAMPLES[:many], question))[right]
        print('@line', line, many, int(chance * 1000 + 0.5) / 1000)
    row = after(prompt(EXAMPLES, question))
    print(f'{question:<18}', '=> good', f'{row["good"]:.2f}', ' bad', f'{row["bad"]:.2f}')
```

## As many of each
Examples teach more than their pattern: their answers lean the model. Three examples of good and one of bad, and a question with no telling word in it is likelier called good, only because good was said more.

So a few-shot prompt is kept even: as many examples of each answer.

How does `it came on tuesday` lean with the lopsided examples, and with them made even? Decide, then run.

> **Then.** Write `even(examples)`: in their order, as many of each answer as the rarer one has, the first of each. Count both answers before you keep any: `min(a, b)` is the smaller of two numbers.

```python start even.py on
LOPSIDED = [
    ('what a great film', 'good'),
    ('a lovely day', 'good'),
    ('it broke', 'bad'),
    ('I loved the end', 'good'),
]


# As many examples of good as of bad, the first of each kept, in the order they came.
def even(examples):
    return []  # placeholder: replace this line


for examples in [LOPSIDED, even(LOPSIDED)]:
    row = after(prompt(examples, 'it came on tuesday'))
    print(len(examples), 'examples: good', f'{row["good"]:.2f}', ' bad', f'{row["bad"]:.2f}')
```
```python tests
check('one of each, from three and one', lambda: even(LOPSIDED), [('what a great film', 'good'), ('it broke', 'bad')])
check('two of each, in their order', lambda: even([('a', 'bad'), ('b', 'good'), ('c', 'bad'), ('d', 'good'), ('e', 'bad')]), [('a', 'bad'), ('b', 'good'), ('c', 'bad'), ('d', 'good')])
check('none, where one answer has no example', lambda: even([('a', 'good')]), [])
check('made even, a plain question leans neither way', lambda: after(prompt(even(LOPSIDED), 'it came on tuesday'))['good'], after(prompt(even(LOPSIDED), 'it came on tuesday'))['bad'])
```
```done
Lopsided, the plain question was called good two and a half times as often as bad, for no reason in it. Made even, it leans neither way. The order of examples moves real models too, so a careful prompt mixes them.
```
```python answer
EXAMPLES = [
    ('what a great film', 'good'),
    ('I hated every minute', 'bad'),
]

LEARNED = {'the': 4, 'it': 3, 'good': 1, 'bad': 1}
GOES_WITH = {
    'loved': 'good', 'great': 'good', 'lovely': 'good',
    'hated': 'bad', 'broke': 'bad', 'awful': 'bad',
}


def chances(row):
    total = sum(row.values())
    return {word: one / total for word, one in row.items()}


def prompt(examples, question):
    lines = []
    for text, answer in examples:
        lines.append(text + ' => ' + answer)
    lines.append(question + ' =>')
    return '\n'.join(lines)


def kind(text):
    for word in text.split():
        if word in GOES_WITH:
            return GOES_WITH[word]
    return None


def after(text):
    lines = text.split('\n')
    question = lines.pop()
    row = dict(LEARNED)
    for line in lines:
        example, answer = line.split(' => ')
        like = kind(example) is not None and kind(example) == kind(question)
        row[answer] = row.get(answer, 0) + (9 if like else 3)
    if kind(question) is not None:
        row[kind(question)] *= 5
    return chances(row)


ASKED = [('I loved it', 'good'), ('it broke in a day', 'bad')]
print(prompt(EXAMPLES, ASKED[1][0]))
print()
for question, right in ASKED:
    line = 'chance-of-the-right-answer/' + question.replace(' ', '-')
    for many in range(len(EXAMPLES) + 1):
        chance = after(prompt(EXAMPLES[:many], question))[right]
        print('@line', line, many, int(chance * 1000 + 0.5) / 1000)
    row = after(prompt(EXAMPLES, question))
    print(f'{question:<18}', '=> good', f'{row["good"]:.2f}', ' bad', f'{row["bad"]:.2f}')

LOPSIDED = [
    ('what a great film', 'good'),
    ('a lovely day', 'good'),
    ('it broke', 'bad'),
    ('I loved the end', 'good'),
]


def even(examples):
    answers = [answer for text, answer in examples]
    each = min(answers.count('good'), answers.count('bad'))
    taken = {'good': 0, 'bad': 0}
    out = []
    for text, answer in examples:
        if taken[answer] < each:
            out.append((text, answer))
            taken[answer] += 1
    return out


for examples in [LOPSIDED, even(LOPSIDED)]:
    row = after(prompt(examples, 'it came on tuesday'))
    print(len(examples), 'examples: good', f'{row["good"]:.2f}', ' bad', f'{row["bad"]:.2f}')
```

# A piece at a time
## Piece by piece
A model writes its reply a token at a time, and a long reply takes many seconds. A program can wait for the whole of it. Or it can show each piece as it comes, which is called **streaming**. The reader waits far less for something to read, and can stop a reply that goes wrong.

A program that streams is handed pieces, and puts them together itself.

The time here is made up: 400 **milliseconds**, thousandths of a second, before the first piece, and 50 for each after. `show` is called with every piece and the time it came.

Run it: the streamed line lies flat. Once `show` is written, which reply is whole first? Decide, then run.

**In practice.** A chat program can stream a reply as pieces arrive. It lets you begin reading before the last piece is ready, even when writing the whole reply takes a long time.

> **Try it.** Write `show`: add the piece to `screen`, and set `first` to the time where it is `None` still.

```python start stream.py id=talk3-stream-py
REPLY = ['The', ' cat', ' sat', ' on', ' the', ' un', 'believ', 'able', ' mat', '.']


# A stand-in for a model: it hands over a piece at a time, each with the time it came.
# `yield` hands one over, and the function waits there until a loop asks it for the next.
def model():
    ms = 400  # it reads the prompt before the first piece comes
    for piece in REPLY:
        yield piece, ms
        ms += 50


screen = ''  # what the reader sees
# `None` means no value yet. `first is None` asks whether that is still so.
first = None  # when there was first something to read, in milliseconds


# Called with every piece as it comes. `global` lets a function change the two names above.
def show(piece, ms):
    global screen, first
    # nothing is shown yet


# One reply, streamed: the screen at the end, when the first of it came, and how it grew.
def streamed():
    global screen, first
    screen = ''
    first = None
    grew = []
    ended = None
    for piece, ms in model():
        show(piece, ms)
        ended = ms
        grew.append((ms, len(screen)))
    return {'screen': screen, 'first': first, 'ended': ended, 'grew': grew}


whole = ''.join(REPLY)
came = streamed()
print('@line letters-on-the-screen/waited-for 0 0')
print('@line letters-on-the-screen/streamed 0 0')
for ms, letters in came['grew']:
    print('@line letters-on-the-screen/waited-for', ms, len(whole) if ms == came['ended'] else 0)
    print('@line letters-on-the-screen/streamed', ms, letters)
print('Waited for: the first word is read at', came['ended'])
print('Streamed:   the first word is read at', first, 'and the screen says:', screen)
```
```python tests
def another_reply():
    global screen, first
    screen = ''
    first = None
    show('Hi', 125)
    show(' there', 140)
    return [screen, first]

check('the pieces are put together', lambda: streamed()['screen'], 'The cat sat on the unbelievable mat.')
check('there is something to read at 400', lambda: streamed()['first'], 400)
check('a second reply begins with an empty screen', lambda: [len(streamed()['screen']), len(streamed()['screen'])], [36, 36])
check('it grows a piece at a time', lambda: streamed()['grew'][:3], [(400, 3), (450, 7), (500, 11)])
check('the time is the one it is handed: another reply, whose first piece comes at 125', another_reply, ['Hi there', 125])
```
```done
The whole reply is there at 850 either way, and the reader has the first word at 400. With a real reply of a minute, that is reading along and not staring at nothing.
```
```python answer
REPLY = ['The', ' cat', ' sat', ' on', ' the', ' un', 'believ', 'able', ' mat', '.']


def model():
    ms = 400
    for piece in REPLY:
        yield piece, ms
        ms += 50


screen = ''
first = None


def show(piece, ms):
    global screen, first
    screen += piece
    if first is None:
        first = ms


def streamed():
    global screen, first
    screen = ''
    first = None
    grew = []
    ended = None
    for piece, ms in model():
        show(piece, ms)
        ended = ms
        grew.append((ms, len(screen)))
    return {'screen': screen, 'first': first, 'ended': ended, 'grew': grew}


whole = ''.join(REPLY)
came = streamed()
print('@line letters-on-the-screen/waited-for 0 0')
print('@line letters-on-the-screen/streamed 0 0')
for ms, letters in came['grew']:
    print('@line letters-on-the-screen/waited-for', ms, len(whole) if ms == came['ended'] else 0)
    print('@line letters-on-the-screen/streamed', ms, letters)
print('Waited for: the first word is read at', came['ended'])
print('Streamed:   the first word is read at', first, 'and the screen says:', screen)
```

## Stop when it is enough
A program that streams can also stop. Once the screen holds what it was waiting for, a line or a word that ends the answer, it stops reading, and the rest is never shown. A program can also ask the service to stop. Some more pieces may already have been written and charged for.

> **Then.** Write `stop_at(word)`: stream as before, but show nothing after the piece that puts `word` on the screen, and say when that was.

```python start stop.py on
# As streamed, but once `word` is in the screen no more is shown. `stopped` is the time of
# the piece that put it there, or None where it never came. `break` leaves a loop at once.
def stop_at(word):
    global screen, first
    screen = ''
    first = None
    stopped = None
    for piece, ms in model():
        show(piece, ms)
    return {'screen': screen, 'stopped': stopped}


print(stop_at('sat'))
print(stop_at('dog'))
```
```python tests
check('stopped once it said sat', lambda: stop_at('sat'), {'screen': 'The cat sat', 'stopped': 500})
check('the whole reply where the word never came', lambda: stop_at('dog'), {'screen': 'The cat sat on the unbelievable mat.', 'stopped': None})
check('a word made of two pieces stops at the second', lambda: stop_at('unbeliev')['stopped'], 700)
```
```done
It stopped at 500 and showed three pieces of ten. Telling a model where to stop, a **stop sequence**, does this for you: the service ends the reply there and charges for no more.
```
```python answer
REPLY = ['The', ' cat', ' sat', ' on', ' the', ' un', 'believ', 'able', ' mat', '.']


def model():
    ms = 400
    for piece in REPLY:
        yield piece, ms
        ms += 50


screen = ''
first = None


def show(piece, ms):
    global screen, first
    screen += piece
    if first is None:
        first = ms


def streamed():
    global screen, first
    screen = ''
    first = None
    grew = []
    ended = None
    for piece, ms in model():
        show(piece, ms)
        ended = ms
        grew.append((ms, len(screen)))
    return {'screen': screen, 'first': first, 'ended': ended, 'grew': grew}


whole = ''.join(REPLY)
came = streamed()
print('@line letters-on-the-screen/waited-for 0 0')
print('@line letters-on-the-screen/streamed 0 0')
for ms, letters in came['grew']:
    print('@line letters-on-the-screen/waited-for', ms, len(whole) if ms == came['ended'] else 0)
    print('@line letters-on-the-screen/streamed', ms, letters)
print('Waited for: the first word is read at', came['ended'])
print('Streamed:   the first word is read at', first, 'and the screen says:', screen)


def stop_at(word):
    global screen, first
    screen = ''
    first = None
    stopped = None
    for piece, ms in model():
        show(piece, ms)
        if word in screen:
            stopped = ms
            break
    return {'screen': screen, 'stopped': stopped}


print(stop_at('sat'))
print(stop_at('dog'))
```

# When the window is full
## What stays
A chat grows with every turn, and the window does not. When the conversation no longer fits, the program around the model chooses what is left out.

The simplest choice is to send the last lines that fit. Then the first to fall out is the system prompt, and the model no longer does what it says.

Better: always keep the system prompt and the examples, and the newest messages, stopping at the first that does not fit. Some also send a summary of the older ones.

Nothing of `sent` is written for you. A word is a token here.

Once it is right, the stand-in does three things at turn 1. Which does it still do at turn 8? Decide, then run.

**In practice.** A chat program can keep the system prompt and recent turns while replacing older turns with a summary. A detail left out of that summary can disappear from the conversation the model reads.

```diagram
down
title: What a full window is given, from the top: what is always sent, then the newest messages that fit
system[system: the system prompt]:::0 --> examples[The examples]:::1
examples --> newest(The newest messages that fit, oldest of them first):::2
newest --> reply{assistant: the place for the reply}:::3
```

> **Try it.** Write `sent`: the lines for the model, with the newest messages that fit in `size` tokens. `reversed(messages)` goes from the newest back.

```python start full.py id=talk3-full-py
WINDOW = 40  # how many tokens the model reads at once
SYSTEM = 'always greet in french'
EXAMPLES = ['good day => GOOD DAY']


# A stand-in for a model. It does three things, each only while it sees why: it greets in French
# (the system prompt), in capitals (the example), and by name (the message that says the name).
def model(lines):
    text = ' '.join(lines)
    reply = 'bonjour' if 'french' in text else 'hello'
    if 'my name is Ada' in text:
        reply += ' Ada'
    if '=>' in text:
        reply = reply.upper()
    return reply


# How many tokens a line is: a word is a token here.
def count(line):
    return len(line.split())


# The lines the model is sent, in this order:
#   'system: ' and the system prompt, always
#   every example, always
#   the newest messages that still fit, each one whole, the oldest of them first
#   'assistant:', the place for the reply, always
# All of them together are at most `size` tokens. The system prompt, the examples and the place
# for the reply always fit here. Where they would not, a real program has to refuse: there is
# nothing left that it may leave out.
def sent(system, examples, messages, size):
    return []


messages = []
does = []
for turn in range(1, 9):
    messages.append('user: my name is Ada' if turn == 1 else 'user: good day to you')
    lines = sent(SYSTEM, EXAMPLES, messages, WINDOW)
    reply = model(lines)
    messages.append('assistant: ' + reply)
    tokens = sum(count(line) for line in lines)
    print('Turn', turn, 'sends', tokens, 'tokens. It says:', reply)
    things = 0
    if 'bonjour' in reply.lower():
        things += 1
    if reply == reply.upper():
        things += 1
    if 'ada' in reply.lower():
        things += 1
    does.append(things)
print('@bars does-of-the-three', does)
```
```python tests
check('the system prompt, the example, the message, and the place for the reply', lambda: sent('be kind', ['a => b'], ['user: hi'], 20), ['system: be kind', 'a => b', 'user: hi', 'assistant:'])
check('of the messages, the newest that fit, the oldest of them first', lambda: sent('be kind', [], ['user: a', 'user: b', 'user: c'], 8), ['system: be kind', 'user: b', 'user: c', 'assistant:'])
check('a message is kept whole or left out', lambda: sent('be kind', [], ['user: a b c', 'user: d'], 8), ['system: be kind', 'user: d', 'assistant:'])
check('a message that does not fit ends it: what is sent has no holes', lambda: sent('s', [], ['user: a', 'user: b c d e f', 'user: g'], 8), ['system: s', 'user: g', 'assistant:'])
check('the place for the reply is counted too', lambda: sent('be kind', [], ['user: a', 'user: b', 'user: c'], 9), ['system: be kind', 'user: b', 'user: c', 'assistant:'])
check('the examples stay where no message fits', lambda: sent('be kind', ['a => b', 'c => d'], ['user: one two three four five six'], 12), ['system: be kind', 'a => b', 'c => d', 'assistant:'])
check('all of it where all of it fits', lambda: len(sent('be kind', [], ['user: a', 'assistant: b', 'user: c'], 99)), 5)
check('never more than the window', lambda: len(' '.join(sent(SYSTEM, EXAMPLES, messages, 40)).split()) <= 40)
check('after eight turns it still greets in French and in capitals', lambda: model(sent(SYSTEM, EXAMPLES, messages, 40)), 'BONJOUR')
```
```done
French and capitals to the last turn, and from turn 5 no name: the oldest messages are still lost. What to keep is a choice somebody makes for every chat program, and a summary of the old messages is how the name could stay.
```
```python answer
WINDOW = 40
SYSTEM = 'always greet in french'
EXAMPLES = ['good day => GOOD DAY']


def model(lines):
    text = ' '.join(lines)
    reply = 'bonjour' if 'french' in text else 'hello'
    if 'my name is Ada' in text:
        reply += ' Ada'
    if '=>' in text:
        reply = reply.upper()
    return reply


def count(line):
    return len(line.split())


def sent(system, examples, messages, size):
    first = ['system: ' + system] + examples
    room = size - sum(count(line) for line in first) - count('assistant:')
    kept = []
    for message in reversed(messages):
        if count(message) > room:
            break
        kept.insert(0, message)
        room -= count(message)
    return first + kept + ['assistant:']


messages = []
does = []
for turn in range(1, 9):
    messages.append('user: my name is Ada' if turn == 1 else 'user: good day to you')
    lines = sent(SYSTEM, EXAMPLES, messages, WINDOW)
    reply = model(lines)
    messages.append('assistant: ' + reply)
    tokens = sum(count(line) for line in lines)
    print('Turn', turn, 'sends', tokens, 'tokens. It says:', reply)
    things = 0
    if 'bonjour' in reply.lower():
        things += 1
    if reply == reply.upper():
        things += 1
    if 'ada' in reply.lower():
        things += 1
    does.append(things)
print('@bars does-of-the-three', does)
```

<!-- cell -->

That is how a program talks to a model: one text, the system prompt first, examples that show the shape, a reply drawn a piece at a time, and a window that decides what is remembered. The next course asks how good its answers are, and how you would know.
