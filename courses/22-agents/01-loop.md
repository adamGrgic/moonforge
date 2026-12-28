workspace: agents | Tools and agents
project: agents1 | 1 · The loop
joins: ai | Building with AI

# The model asks, the program does
## Ask and do
A language **model** only writes text. It cannot look at a clock or open a file, and its sums are guesses.

So your program gives it **tools**: small functions, such as a calculator. The model cannot run one. It can only ask: "call `calculator` with `17 * 23`". That is a **call**, and `17 * 23` is its **input**. The program runs the tool and hands back the **result**. Then the model is asked again, round after round, until it answers in words. A model in such a loop is an **agent**.

Here `model` is a stand-in: a few rules you can read.

The loop below never runs the tool, so the result is `nothing`.

**In practice.** Model services offer this as tool use, or function calling: the program sends a list of tools with the question, and the reply can be a call in place of words. The model never runs it: code outside the model does.

```diagram
down
title: One question and one tool: the model asks, the program does, and the result goes back
person[The question]:::0 --> model(The model):::1
model --> call(It asks for calculator with 17 * 23):::2
call --> tool[Your program runs calculator]:::3
tool -- 391 --> model
model --> answer[The answer: That makes 391.]:::4
```

> **Try it.** In `run`, set `result` to what the tool gives: find it in `TOOLS` by `said['call']`, and call it with `said['input']`.

```python start ask.py id=agents1-ask-py
import re  # brings in a part of Python that finds patterns in text


# A stand-in for the model. It reads the talk, which is all that was said so far, in order.
# Then it asks for a tool, or says words.
# Curly brackets hold values by their names: last['text'] is the one named 'text'.
# talk[-1] is the last of a list. f'...' is text with the value of what is in its { } put in.
def model(talk):
    last = talk[-1]
    if last['from'] == 'tool':
        return {'say': f'That makes {last["text"]}.'}
    return {'call': 'calculator', 'input': '17 * 23'}


# '17 * 23' gives 391. It knows + - and *. For anything else it gives an error, as text.
def calculator(text):
    # A sum is a number, a sign and a number, with one space before the sign and one after.
    # re.fullmatch says whether the whole text fits a pattern. [0-9]+ is one digit or more.
    # The r before a pattern keeps every \ in it as it is written.
    if not re.fullmatch(r'-?[0-9]+(\.[0-9]+)? [-+*] -?[0-9]+(\.[0-9]+)?', text):
        return f'error: "{text}" is no sum it knows. It knows + - and *, as in 17 * 23'
    a, sign, b = text.split(' ')  # three pieces, and a name for each
    # float('17') is the number 17.0. Of what is no number, as 'two', it stops the program,
    # so the pattern is asked first.
    if sign == '*':
        result = float(a) * float(b)
    elif sign == '+':  # else, if
        result = float(a) + float(b)
    else:
        result = float(a) - float(b)
    # `one if this else other` is `one` where this is so, and else `other`.
    # A whole number goes back without its point: 391, and not 391.0.
    return int(result) if result.is_integer() else result


# 'banana' gives 6.
def letters(text):
    return len(text)


# The tools by their names.
TOOLS = {'calculator': calculator, 'letters': letters}


def run(question, model):
    talk = [{'from': 'person', 'text': question}]
    # At most 5 rounds, so that the loop can never go round for ever. Part 3 comes back to that.
    # `for turn in range(5)` does what is under it 5 times.
    for turn in range(5):
        said = model(talk)
        # A reply with no call is the answer. said.get('call') is None, which is nothing, where
        # said has no 'call'. said['call'] would stop the program there.
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})  # append adds to the end of a list
            return talk
        # Words it said beside the call, if any, are kept in the same line.
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        result = 'nothing'
        # Run the tool the model asked for, and keep what it gives in result.
        # TOOLS['letters'] is the tool called letters, and TOOLS['letters']('banana') runs it.

        talk.append({'from': 'tool', 'text': str(result)})  # str makes text of a number
    return talk


for one in run('What is 17 * 23?', model):
    print(f'{one["from"]}: {one["text"]}')
```
```python tests
def _asks(call, text):
    """A model that makes one call, and then says what it gave."""
    def asking(talk):
        if len(talk) > 1:
            return {'say': f'It gave {talk[-1]["text"]}.'}
        return {'call': call, 'input': text}

    return asking


def _last(talk):
    """The text of the last line of a talk, or None where there is no talk."""
    return talk[-1]['text'] if talk else None


def _added():
    TOOLS['shout'] = lambda text: text.upper()
    try:
        return _last(run('Louder?', _asks('shout', 'hey')))
    finally:
        del TOOLS['shout']


def _sum(text):
    """What the calculator gives, as the text that goes into the talk."""
    return str(TOOLS['calculator'](text))


check('the calculator is run, and the model answers with its result', lambda: _last(run('What is 17 * 23?', model)), 'That makes 391.')
check('the result is in the talk, after the call', lambda: run('What is 17 * 23?', model)[2], {'from': 'tool', 'text': '391'})
check('the tool is given what the model said, not always the same sum', lambda: _last(run('And 2 + 2?', _asks('calculator', '2 + 2'))), 'It gave 4.')
check('whichever tool the model asks for is the one that runs', lambda: _last(run('How long is banana?', _asks('letters', 'banana'))), 'It gave 6.')
check('also a tool that is put into TOOLS later', _added, 'It gave HEY.')
check('the calculator still knows its three signs', lambda: [_sum('17 * 23'), _sum('17 + 23'), _sum('17 - 23')], ['391', '40', '-6'])
check('a sign it does not know gives an error that names it, and no wrong number', lambda: [_sum('17 / 23').startswith('error'), '17 / 23' in _sum('17 / 23')], [True, True])
check('and so does all else that is not a number, a sign and a number', lambda: [one for one in ['17*23', 'two + 2', '17 * 23 + 1', '17 * ', ' * 5', '17'] if not _sum(one).startswith('error')], [])
check('a number may be less than nothing, or have a point in it', lambda: [_sum('-3 * 2'), _sum('3 * -2'), _sum('1.5 + 1.5'), _sum('0 * 5')], ['-6', '-6', '3', '0'])
check('that error goes back to the model as any result does', lambda: _last(run('And 17 / 23?', _asks('calculator', '17 / 23'))).startswith('It gave error'))
```
```done
That is all a call of a tool is: the model writes what it wants, and your program does it.
```
```python answer
import re


def model(talk):
    last = talk[-1]
    if last['from'] == 'tool':
        return {'say': f'That makes {last["text"]}.'}
    return {'call': 'calculator', 'input': '17 * 23'}


def calculator(text):
    # A sum is a number, a sign and a number, with one space before the sign and one after.
    if not re.fullmatch(r'-?[0-9]+(\.[0-9]+)? [-+*] -?[0-9]+(\.[0-9]+)?', text):
        return f'error: "{text}" is no sum it knows. It knows + - and *, as in 17 * 23'
    a, sign, b = text.split(' ')
    if sign == '*':
        result = float(a) * float(b)
    elif sign == '+':
        result = float(a) + float(b)
    else:
        result = float(a) - float(b)
    return int(result) if result.is_integer() else result


def letters(text):
    return len(text)


TOOLS = {'calculator': calculator, 'letters': letters}


def run(question, model):
    talk = [{'from': 'person', 'text': question}]
    for turn in range(5):
        said = model(talk)
        # A reply with no call is the answer.
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        # Words it said beside the call, if any, are kept in the same line.
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        result = TOOLS[said['call']](said['input'])
        talk.append({'from': 'tool', 'text': str(result)})
    return talk


for one in run('What is 17 * 23?', model):
    print(f'{one["from"]}: {one["text"]}')
```

## A tool that is not there
A model may ask for a tool that does not exist, or misspell one. Run as it is, `TOOLS[said['call']]` then finds nothing, and stops the whole program with an error.

Better to hand the model its mistake as text, as the calculator does with a sum it cannot read. The model reads it next round, and can try again.

The two lines this program prints are right before you begin. To see your `use` at work, print `use('weather', 'today')` too.

> **Then.** Write `use(name, text)`: what the tool of that name gives, or `error: there is no tool called` and the name.

```python start use.py on
# A tool's result, or its absence said as text the model can read.
# TOOLS[name] stops the program where there is no tool of that name.
# `name in TOOLS` says whether there is one.
def use(name, text):
    return TOOLS[name](text)


print(use('calculator', '2 + 2'))
print(use('letters', 'banana'))
```
```python tests
def _said_missing():
    """Whether use says that a tool is not there, of one that is there and fails."""
    def broken(text):
        raise KeyError(text)

    TOOLS['broken'] = broken
    try:
        return 'no tool' in str(use('broken', 'today'))
    except KeyError:
        return False
    finally:
        del TOOLS['broken']


check('a tool there is runs', lambda: use('calculator', '2 + 2'), 4)
check('and so does the other', lambda: use('letters', 'banana'), 6)
check('one that is not there is said so', lambda: use('weather', 'today'), 'error: there is no tool called weather')
check('and so is one that is misspelt', lambda: use('leters', 'banana'), 'error: there is no tool called leters')
check('a tool that is there and fails is not said to be missing', _said_missing, False)
```
```done
A mistake of the model's is now one more line of the talk, not the end of the program. Real agents do the same with a tool's own failures: the error goes back as its result.
```
```python answer
import re


def model(talk):
    last = talk[-1]
    if last['from'] == 'tool':
        return {'say': f'That makes {last["text"]}.'}
    return {'call': 'calculator', 'input': '17 * 23'}


def calculator(text):
    # A sum is a number, a sign and a number, with one space before the sign and one after.
    if not re.fullmatch(r'-?[0-9]+(\.[0-9]+)? [-+*] -?[0-9]+(\.[0-9]+)?', text):
        return f'error: "{text}" is no sum it knows. It knows + - and *, as in 17 * 23'
    a, sign, b = text.split(' ')
    if sign == '*':
        result = float(a) * float(b)
    elif sign == '+':
        result = float(a) + float(b)
    else:
        result = float(a) - float(b)
    return int(result) if result.is_integer() else result


def letters(text):
    return len(text)


TOOLS = {'calculator': calculator, 'letters': letters}


def run(question, model):
    talk = [{'from': 'person', 'text': question}]
    for turn in range(5):
        said = model(talk)
        # A reply with no call is the answer.
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        # Words it said beside the call, if any, are kept in the same line.
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        result = TOOLS[said['call']](said['input'])
        talk.append({'from': 'tool', 'text': str(result)})
    return talk


for one in run('What is 17 * 23?', model):
    print(f'{one["from"]}: {one["text"]}')


def use(name, text):
    if name not in TOOLS:
        return f'error: there is no tool called {name}'
    return TOOLS[name](text)


print(use('calculator', '2 + 2'))
print(use('letters', 'banana'))
```

# The result goes back in
## Hand it back
A model remembers nothing from one round to the next. A **round** is one time it is asked. Each round it is handed the whole **talk** so far: the question, what it asked for, and what came back. The talk is the conversation, which a real program calls its **messages**. What is not in it, the model never saw.

This question takes two tools. `price` looks up what one thing costs. `calculator` multiplies. The stand-in counts the results in the talk. With none it asks for the price. With one it multiplies. With two it answers.

The loop below runs each tool, and then throws the result away. What will the model ask for in round two? Decide, then run.

**In practice.** A shopping assistant can ask a tool for a price and use the result in its reply. Keeping earlier tool results in the conversation takes more room in the model's window.

> **Try it.** After the tool has run, append its result to `talk`, as `{'from': 'tool', 'text': str(result)}`.

```python start back.py id=agents1-back-py
import re


# The stand-in counts the results in the talk, and so knows how far it has come.
# [one['text'] for one in talk if ...] is a new list: the text of each line where the `if` holds.
def model(talk):
    results = [one['text'] for one in talk if one['from'] == 'tool']
    if len(results) == 0:
        return {'call': 'price', 'input': 'pencil'}
    if len(results) == 1:
        return {'call': 'calculator', 'input': f'{results[0]} * 6'}
    return {'say': f'Six pencils cost {results[1]} cents.'}


PRICES = {'pencil': 12, 'pen': 30, 'ruler': 45}


# 'pencil' gives 12, its price in cents. A thing with no price gives an error, as text.
# PRICES.get(thing, other) is the price under that name, or `other` where there is none.
def price(thing):
    return PRICES.get(thing, f'error: no price for {thing}')


# '12 * 6' gives 72. It knows + - and *. For anything else it gives an error, as text.
def calculator(text):
    # A sum is a number, a sign and a number, with one space before the sign and one after.
    if not re.fullmatch(r'-?[0-9]+(\.[0-9]+)? [-+*] -?[0-9]+(\.[0-9]+)?', text):
        return f'error: "{text}" is no sum it knows. It knows + - and *, as in 17 * 23'
    a, sign, b = text.split(' ')
    if sign == '*':
        result = float(a) * float(b)
    elif sign == '+':
        result = float(a) + float(b)
    else:
        result = float(a) - float(b)
    # A whole number goes back without its point.
    return int(result) if result.is_integer() else result


TOOLS = {'price': price, 'calculator': calculator}


def run(question, model):
    talk = [{'from': 'person', 'text': question}]
    for turn in range(4):  # at most 4 rounds
        said = model(talk)
        # A reply with no call is the answer.
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        # Words it said beside the call, if any, are kept in the same line.
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        result = TOOLS[said['call']](said['input'])
        # The result is thrown away here. Append it to talk, so that the model reads it next round.

    talk.append({'from': 'program', 'text': 'The rounds ran out.'})
    return talk


for one in run('What do six pencils cost?', model):
    print(f'{one["from"]}: {one["text"]}')
```
```python tests
def _asks(call, text):
    """A model that makes one call, and then says what it gave."""
    def asking(talk):
        if talk[-1]['from'] == 'tool':
            return {'say': f'It gave {talk[-1]["text"]}.'}
        return {'call': call, 'input': text}

    return asking


def _last(talk):
    """The text of the last line of a talk, or None where there is no talk."""
    return talk[-1]['text'] if talk else None


def _words():
    TOOLS['colour'] = lambda text: 'red'
    try:
        return _last(run('Which colour?', _asks('colour', 'pen')))
    finally:
        del TOOLS['colour']


check('the model reads the price, multiplies, and answers', lambda: _last(run('What do six pencils cost?', model)), 'Six pencils cost 72 cents.')
check('each result comes after the call that asked for it', lambda: [one['from'] for one in run('What do six pencils cost?', model)], ['person', 'model', 'tool', 'model', 'tool', 'model'])
check('each result is in the talk as text', lambda: [one['text'] for one in run('What do six pencils cost?', model) if one['from'] == 'tool'], ['12', '72'])
check('it is the result of the tool that ran, whichever that was', lambda: _last(run('And a pen?', _asks('price', 'pen'))), 'It gave 30.')
check('a result that is words goes back as well as a number', _words, 'It gave red.')
check('a sign the calculator does not know gives an error, and no wrong number', lambda: [str(TOOLS['calculator']('12 / 6')).startswith('error'), TOOLS['calculator']('12 - 6')], [True, 6])
check('and that error goes back to the model too', lambda: _last(run('And 12 / 6?', _asks('calculator', '12 / 6'))).startswith('It gave error'))
```
```done
The talk is all the model has. Whatever it should know has to be in it.
```
```python answer
import re


def model(talk):
    results = [one['text'] for one in talk if one['from'] == 'tool']
    if len(results) == 0:
        return {'call': 'price', 'input': 'pencil'}
    if len(results) == 1:
        return {'call': 'calculator', 'input': f'{results[0]} * 6'}
    return {'say': f'Six pencils cost {results[1]} cents.'}


PRICES = {'pencil': 12, 'pen': 30, 'ruler': 45}


def price(thing):
    return PRICES.get(thing, f'error: no price for {thing}')


def calculator(text):
    # A sum is a number, a sign and a number, with one space before the sign and one after.
    if not re.fullmatch(r'-?[0-9]+(\.[0-9]+)? [-+*] -?[0-9]+(\.[0-9]+)?', text):
        return f'error: "{text}" is no sum it knows. It knows + - and *, as in 17 * 23'
    a, sign, b = text.split(' ')
    if sign == '*':
        result = float(a) * float(b)
    elif sign == '+':
        result = float(a) + float(b)
    else:
        result = float(a) - float(b)
    return int(result) if result.is_integer() else result


TOOLS = {'price': price, 'calculator': calculator}


def run(question, model):
    talk = [{'from': 'person', 'text': question}]
    for turn in range(4):
        said = model(talk)
        # A reply with no call is the answer.
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        # Words it said beside the call, if any, are kept in the same line.
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        result = TOOLS[said['call']](said['input'])
        talk.append({'from': 'tool', 'text': str(result)})
    talk.append({'from': 'program', 'text': 'The rounds ran out.'})
    return talk


for one in run('What do six pencils cost?', model):
    print(f'{one["from"]}: {one["text"]}')
```

## Each round is longer
Since the model is handed the whole talk every round, each round reads all the rounds before it again. A task of many calls is paid for again and again.

How many words is the model handed in its third round, here? Decide, then run.

> **Then.** Write `handed(talk)`: for each line from the model, how many words all the lines before it hold.

```python start handed.py on
# For each line of the talk that is from the model: the words of every line before it.
# `len(text.split(' '))` is how many words a text holds.
def handed(talk):
    return []


pencils = handed(run('What do six pencils cost?', model))
print('Words handed each round:', pencils)
if pencils:  # so only where the list has something in it
    print('@bars words-handed-each-round', pencils)
```
```python tests
_short = [{'from': 'person', 'text': 'a b'}, {'from': 'model', 'text': 'c'}, {'from': 'tool', 'text': 'd e f'}, {'from': 'model', 'text': 'g'}]


def _climbs(counts):
    """Whether each count is more than the one before it."""
    return all(before < one for before, one in zip(counts, counts[1:]))


check('two rounds, two counts', lambda: handed(_short), [2, 6])
check('a question alone, answered at once', lambda: handed([{'from': 'person', 'text': 'hi there'}, {'from': 'model', 'text': 'hello'}]), [2])
check('three rounds for the pencils', lambda: len(handed(run('What do six pencils cost?', model))), 3)
check('each round is handed more than the one before', lambda: _climbs(handed(run('What do six pencils cost?', model))))
```
```done
Every round hands over all of the rounds before. An agent of fifty calls reads its first lines more than fifty times, which is why long tasks are summed up as they go, or split among agents that each see less.
```
```python answer
import re


def model(talk):
    results = [one['text'] for one in talk if one['from'] == 'tool']
    if len(results) == 0:
        return {'call': 'price', 'input': 'pencil'}
    if len(results) == 1:
        return {'call': 'calculator', 'input': f'{results[0]} * 6'}
    return {'say': f'Six pencils cost {results[1]} cents.'}


PRICES = {'pencil': 12, 'pen': 30, 'ruler': 45}


def price(thing):
    return PRICES.get(thing, f'error: no price for {thing}')


def calculator(text):
    # A sum is a number, a sign and a number, with one space before the sign and one after.
    if not re.fullmatch(r'-?[0-9]+(\.[0-9]+)? [-+*] -?[0-9]+(\.[0-9]+)?', text):
        return f'error: "{text}" is no sum it knows. It knows + - and *, as in 17 * 23'
    a, sign, b = text.split(' ')
    if sign == '*':
        result = float(a) * float(b)
    elif sign == '+':
        result = float(a) + float(b)
    else:
        result = float(a) - float(b)
    return int(result) if result.is_integer() else result


TOOLS = {'price': price, 'calculator': calculator}


def run(question, model):
    talk = [{'from': 'person', 'text': question}]
    for turn in range(4):
        said = model(talk)
        # A reply with no call is the answer.
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        # Words it said beside the call, if any, are kept in the same line.
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        result = TOOLS[said['call']](said['input'])
        talk.append({'from': 'tool', 'text': str(result)})
    talk.append({'from': 'program', 'text': 'The rounds ran out.'})
    return talk


for one in run('What do six pencils cost?', model):
    print(f'{one["from"]}: {one["text"]}')


def handed(talk):
    counts = []
    words = 0
    for one in talk:
        if one['from'] == 'model':
            counts.append(words)
        words += len(one['text'].split(' '))
    return counts


pencils = handed(run('What do six pencils cost?', model))
print('Words handed each round:', pencils)
if pencils:
    print('@bars words-handed-each-round', pencils)
```

# Knowing when to stop
## Done is no call
How many rounds does a question take? A greeting takes one: the model just answers. A sum over two prices takes four. The program cannot know before it begins.

So the count of rounds cannot tell it when to stop: the 12 in the loop is only a far limit. It watches for a sign that the model is done. The loop below takes any words for that sign. But a real model may say words and ask for a tool in one turn, and here the stand-in does so. What will the question about prices print? Decide, then run.

The sign is that the model asks for **no tool**. In these labs, a reply with no call is the answer.

**In practice.** An agent can finish when the model answers without asking for a tool. A limit on rounds can also stop it with work still to do.

> **Try it.** Change `run` so that it stops when the model asks for no tool, whatever it says.

```python start stop.py id=agents1-stop-py
import re


# The stand-in greets, or looks up two prices and adds them.
# With its first call it says a few words as well, as a real model often does.
def model(talk):
    if 'cost' not in talk[0]['text']:  # of a text, `in` asks for a part of it
        return {'say': 'Hello! Ask me what things cost.'}
    results = [one['text'] for one in talk if one['from'] == 'tool']
    if len(results) == 0:
        return {'say': 'Let me look that up.', 'call': 'price', 'input': 'pencil'}
    if len(results) == 1:
        return {'call': 'price', 'input': 'pen'}
    if len(results) == 2:
        return {'call': 'calculator', 'input': f'{results[0]} + {results[1]}'}
    return {'say': f'Together they cost {results[2]} cents.'}


PRICES = {'pencil': 12, 'pen': 30, 'ruler': 45}


def price(thing):
    return PRICES.get(thing, f'error: no price for {thing}')


# It knows + - and *. For anything else it gives an error, as text.
def calculator(text):
    # A sum is a number, a sign and a number, with one space before the sign and one after.
    if not re.fullmatch(r'-?[0-9]+(\.[0-9]+)? [-+*] -?[0-9]+(\.[0-9]+)?', text):
        return f'error: "{text}" is no sum it knows. It knows + - and *, as in 17 * 23'
    a, sign, b = text.split(' ')
    if sign == '*':
        result = float(a) * float(b)
    elif sign == '+':
        result = float(a) + float(b)
    else:
        result = float(a) - float(b)
    # A whole number goes back without its point.
    return int(result) if result.is_integer() else result


TOOLS = {'price': price, 'calculator': calculator}


def run(question, model):
    talk = [{'from': 'person', 'text': question}]
    # 12 is a far limit, so that the loop can never go round for ever.
    for turn in range(12):
        said = model(talk)
        # The loop takes any words for the answer, and stops there.
        # said.get('say') is None, which is nothing, where said has no 'say'.
        if said.get('say'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        # Words it said beside the call, if any, are kept in the same line.
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        talk.append({'from': 'tool', 'text': str(TOOLS[said['call']](said['input']))})
    return talk


for question in ['Hello', 'What do a pencil and a pen cost?']:
    for one in run(question, model):
        print(f'{one["from"]}: {one["text"]}')
    print()
```
```python tests
def _many(talk):
    """A model that makes seven calls, and then answers."""
    if len(talk) < 15:
        return {'call': 'calculator', 'input': f'{len(talk)} + 1'}
    return {'say': 'Counted.'}


def _chatty(talk):
    """A model that says words beside each of three calls, and then answers."""
    if len(talk) < 7:
        return {'say': 'One more.', 'call': 'calculator', 'input': f'{len(talk)} + 1'}
    return {'say': 'That is all.'}


def _lines(talk):
    """The talk as it is printed: who each line is from, and its text."""
    return [f'{one["from"]}: {one["text"]}' for one in talk]


def _count(talk, who):
    return len([one for one in talk if one['from'] == who])


_prices = 'What do a pencil and a pen cost?'

check('a greeting takes one round: the model is asked once', lambda: _count(run('Hello', model), 'model'), 1)
check('and what it said is in the talk', lambda: [one['text'] for one in run('Hello', model)], ['Hello', 'Hello! Ask me what things cost.'])
check('words said beside a call do not end it: they are kept, and the tool runs', lambda: _lines(run(_prices, model))[1:3], ['model: Let me look that up. call price with pencil', 'tool: 12'])
check('the prices take three tools, and then the answer ends it', lambda: [one['text'] for one in run(_prices, model)][-3:], ['call calculator with 12 + 30', '42', 'Together they cost 42 cents.'])
check('the answer to the prices is said once', lambda: len(run(_prices, model)), 8)
check('a model that says words beside every call is heard out', lambda: _lines(run('Count', _chatty)), ['person: Count', 'model: One more. call calculator with 1 + 1', 'tool: 2', 'model: One more. call calculator with 3 + 1', 'tool: 4', 'model: One more. call calculator with 5 + 1', 'tool: 6', 'model: That is all.'])
check('a question of seven tools runs all seven', lambda: _count(run('Count', _many), 'tool'), 7)
check('and its last line is what the model said', lambda: run('Count', _many)[-1], {'from': 'model', 'text': 'Counted.'})
check('a sign the calculator does not know gives an error, and no wrong number', lambda: [str(TOOLS['calculator']('12 / 30')).startswith('error'), TOOLS['calculator']('12 - 30')], [True, -18])
```
```done
The model is done when it asks for nothing more. A real service also says why a reply ended, since one can be cut short: look at that too. And a model that never stops asking? Part 3 comes to that.
```
```python answer
import re


def model(talk):
    if 'cost' not in talk[0]['text']:
        return {'say': 'Hello! Ask me what things cost.'}
    results = [one['text'] for one in talk if one['from'] == 'tool']
    if len(results) == 0:
        return {'say': 'Let me look that up.', 'call': 'price', 'input': 'pencil'}
    if len(results) == 1:
        return {'call': 'price', 'input': 'pen'}
    if len(results) == 2:
        return {'call': 'calculator', 'input': f'{results[0]} + {results[1]}'}
    return {'say': f'Together they cost {results[2]} cents.'}


PRICES = {'pencil': 12, 'pen': 30, 'ruler': 45}


def price(thing):
    return PRICES.get(thing, f'error: no price for {thing}')


def calculator(text):
    # A sum is a number, a sign and a number, with one space before the sign and one after.
    if not re.fullmatch(r'-?[0-9]+(\.[0-9]+)? [-+*] -?[0-9]+(\.[0-9]+)?', text):
        return f'error: "{text}" is no sum it knows. It knows + - and *, as in 17 * 23'
    a, sign, b = text.split(' ')
    if sign == '*':
        result = float(a) * float(b)
    elif sign == '+':
        result = float(a) + float(b)
    else:
        result = float(a) - float(b)
    return int(result) if result.is_integer() else result


TOOLS = {'price': price, 'calculator': calculator}


def run(question, model):
    talk = [{'from': 'person', 'text': question}]
    for turn in range(12):
        said = model(talk)
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        talk.append({'from': 'tool', 'text': str(TOOLS[said['call']](said['input']))})
    return talk


for question in ['Hello', 'What do a pencil and a pen cost?']:
    for one in run(question, model):
        print(f'{one["from"]}: {one["text"]}')
    print()
```

## Why a reply ended
Run this and read it: nothing is asked of you. A real service says why each reply ended. A reply cut off by its length limit has no call, and still is not an answer.

```python example ended.py
# A stand-in that says why each reply ended: 'tool' for a call, 'end' when done, and
# 'length' when it ran out of room in the middle of its words.
REPLIES = [
    {'say': 'Let me look.', 'call': 'price', 'input': 'pen', 'ended': 'tool'},
    {'say': 'A pen costs 30 cents, and a pencil', 'ended': 'length'},
    {'say': 'A pen costs 30 cents.', 'ended': 'end'},
]

for reply in REPLIES:
    if reply['ended'] == 'tool':
        what = 'a call: run the tool and ask again'
    elif reply['ended'] == 'length':
        what = 'cut short: ask it to go on, or give it more room'
    else:
        what = 'an answer'
    quoted = f'"{reply["say"]}"'
    # `{quoted:<40}` is the text with spaces after it, to 40 letters, so that the columns line up.
    print(f'{quoted:<40}', '->', what)
```

<!-- cell -->

So "no call" is the sign only where the reply also ended as it meant to. A program that takes a cut reply for the answer hands the person half a sentence.

# The whole loop
## All of it
You have mended the loop a line at a time. Now write it whole. Nothing is filled in.

`run` begins the talk with `{'from': 'person', 'text': question}`. Then it asks the model, round after round.

- Where the model asks for no tool, its words go into the talk as `{'from': 'model', 'text': ...}`, and the talk is returned.
- Where it asks for a tool, always one of `TOOLS`, the call goes in as one line from `model`. Its text holds any words said with the call, and names the tool and its input. The tool is run, and its result goes in as `{'from': 'tool', 'text': ...}`, always as text.
- After 12 rounds with no answer, it returns the talk with nothing added.

**In practice.** Coding assistants and other agents run a loop like this one: ask, run the tool, hand back the result, ask again. A coding assistant's tools read files, change them and run commands.

> **Try it.** Write `run`, so that the shop's assistant answers all three questions.

```python start whole.py id=agents1-whole-py
import re

PRICES = {'pencil': 12, 'pen': 30, 'ruler': 45}


# 'pencil' gives 12, its price in cents. A thing with no price gives an error, as text.
def price(thing):
    return PRICES.get(thing, f'error: no price for {thing}')


# '12 + 30' gives 42. It knows + - and *. For anything else it gives an error, as text.
def calculator(text):
    # A sum is a number, a sign and a number, with one space before the sign and one after.
    if not re.fullmatch(r'-?[0-9]+(\.[0-9]+)? [-+*] -?[0-9]+(\.[0-9]+)?', text):
        return f'error: "{text}" is no sum it knows. It knows + - and *, as in 17 * 23'
    a, sign, b = text.split(' ')
    if sign == '*':
        result = float(a) * float(b)
    elif sign == '+':
        result = float(a) + float(b)
    else:
        result = float(a) - float(b)
    # A whole number goes back without its point.
    return int(result) if result.is_integer() else result


TOOLS = {'price': price, 'calculator': calculator}


# The stand-in greets, looks up one price, or looks up two and adds them.
# With the one price it says a few words beside its call.
def model(talk):
    question = talk[0]['text']
    results = [one['text'] for one in talk if one['from'] == 'tool']
    if 'cost' not in question:
        return {'say': 'Hello! Ask me what things cost.'}
    if ' and ' not in question:
        if len(results) == 0:
            return {'say': 'Let me look.', 'call': 'price', 'input': 'ruler'}
        return {'say': f'A ruler costs {results[0]} cents.'}
    if len(results) == 0:
        return {'call': 'price', 'input': 'pencil'}
    if len(results) == 1:
        return {'call': 'price', 'input': 'pen'}
    if len(results) == 2:
        return {'call': 'calculator', 'input': f'{results[0]} + {results[1]}'}
    return {'say': f'Together they cost {results[2]} cents.'}


# A reply may lack 'say', or 'call' and 'input': said['call'] stops the program where it does,
# and said.get('call') is None there.
def run(question, model):
    return []


for question in ['Hello', 'What does a ruler cost?', 'What do a pencil and a pen cost?']:
    for one in run(question, model):
        print(f'{one["from"]}: {one["text"]}')
    print()
```
```python tests
def _asks(call, text):
    """A model that makes one call, and then says what it gave."""
    def asking(talk):
        if talk[-1]['from'] == 'tool':
            return {'say': f'It gave {talk[-1]["text"]}.'}
        return {'call': call, 'input': text}

    return asking


def _times(question, inner):
    """How many times a model was asked over one question."""
    asked = 0

    def counted(talk):
        nonlocal asked
        asked += 1
        return inner(talk)

    run(question, counted)
    return asked


def _never():
    """A model that never answers. Asked 40 times, it gives in, so that a loop with no limit still ends."""
    asked = 0

    def stubborn(talk):
        nonlocal asked
        asked += 1
        if asked > 40:
            return {'say': 'Nobody stopped me.'}
        return {'call': 'price', 'input': 'pen'}

    return stubborn


def _runs(question, inner):
    """How many times the tools ran over one question."""
    real = dict(TOOLS)
    ran = 0

    def counting(tool):
        def counted(text):
            nonlocal ran
            ran += 1
            return tool(text)

        return counted

    for name, tool in real.items():
        TOOLS[name] = counting(tool)
    try:
        run(question, inner)
        return ran
    finally:
        TOOLS.update(real)


def _with_tool(name, tool, text):
    """What the model says at last where it asks for a tool that was put into TOOLS just now."""
    TOOLS[name] = tool
    try:
        return _last(run('Well?', _asks(name, text)))
    finally:
        del TOOLS[name]


def _last(talk):
    """The text of the last line of a talk, or None where there is no talk."""
    return talk[-1]['text'] if talk else None


def _lines(talk):
    """The talk as it is printed: who each line is from, and its text. None where there is no talk."""
    return talk and [f'{one["from"]}: {one["text"]}' for one in talk]


def _called(talk):
    """The text of the line after the question, or None where there is none."""
    return str(talk[1]['text']) if talk and len(talk) > 1 else None


_ruler = 'What does a ruler cost?'
_both = 'What do a pencil and a pen cost?'

check('the talk begins with the question, and a greeting is answered in one round', lambda: _lines(run('Hello', model)), ['person: Hello', 'model: Hello! Ask me what things cost.'])
check('the answer is made from the result', lambda: _last(run(_ruler, model)), 'A ruler costs 45 cents.')
check('words said beside a call do not end it: one price is a call, its result, and the answer', lambda: [one['from'] for one in run(_ruler, model)], ['person', 'model', 'tool', 'model'])
check('the line of the call holds the words said with it, and names the tool and its input', lambda: [part for part in ['Let me look.', 'price', 'ruler'] if part not in (_called(run(_ruler, model)) or '')], [])
check('each result is in the talk as text', lambda: [one['text'] for one in run(_both, model) if one['from'] == 'tool'], ['12', '30', '42'])
check('two prices and a sum, and then the answer ends it', lambda: (_lines(run(_both, model)) or [None])[-1], 'model: Together they cost 42 cents.')
check('the answer is said once', lambda: len(run(_both, model)), 8)
check('whichever tool the model asks for runs, also one put into TOOLS later', lambda: _with_tool('shout', lambda text: text.upper(), 'hey'), 'It gave HEY.')
check('an error of a tool goes back as any result does', lambda: str(_last(run('And 12 / 30?', _asks('calculator', '12 / 30')))).startswith('It gave error'))
check('a tool that gives nothing at all has that go back as text too', lambda: _with_tool('shrug', lambda text: None, 'pen'), 'It gave None.')
check('a thing with no price is an error from the tool, and goes back like any result', lambda: _last(run('And glue?', _asks('price', 'glue'))), 'It gave error: no price for glue.')
check('the model is asked once a round: twice for one price', lambda: _times(_ruler, model), 2)
check('each call runs its tool once', lambda: [_runs(_ruler, model), _runs(_both, model)], [1, 3])
check('a model that never answers is asked 12 times, and no more', lambda: _times('Hm', _never()), 12)
check('and each of its 12 calls is in the talk', lambda: len([one for one in run('Hm', _never()) if one['from'] == 'model']), 12)
check('that talk ends with the last call and its result: no line is added to it', lambda: [one['from'] for one in run('Hm', _never())[-2:]], ['model', 'tool'])
check('each question begins a talk of its own', lambda: [len(run('Hello', model)), len(run('Hello', model))], [2, 2])
```
```done
That is an agent: a model, some tools, and these few lines of yours between them.
```
```python answer
import re

PRICES = {'pencil': 12, 'pen': 30, 'ruler': 45}


def price(thing):
    return PRICES.get(thing, f'error: no price for {thing}')


def calculator(text):
    # A sum is a number, a sign and a number, with one space before the sign and one after.
    if not re.fullmatch(r'-?[0-9]+(\.[0-9]+)? [-+*] -?[0-9]+(\.[0-9]+)?', text):
        return f'error: "{text}" is no sum it knows. It knows + - and *, as in 17 * 23'
    a, sign, b = text.split(' ')
    if sign == '*':
        result = float(a) * float(b)
    elif sign == '+':
        result = float(a) + float(b)
    else:
        result = float(a) - float(b)
    return int(result) if result.is_integer() else result


TOOLS = {'price': price, 'calculator': calculator}


def model(talk):
    question = talk[0]['text']
    results = [one['text'] for one in talk if one['from'] == 'tool']
    if 'cost' not in question:
        return {'say': 'Hello! Ask me what things cost.'}
    if ' and ' not in question:
        if len(results) == 0:
            return {'say': 'Let me look.', 'call': 'price', 'input': 'ruler'}
        return {'say': f'A ruler costs {results[0]} cents.'}
    if len(results) == 0:
        return {'call': 'price', 'input': 'pencil'}
    if len(results) == 1:
        return {'call': 'price', 'input': 'pen'}
    if len(results) == 2:
        return {'call': 'calculator', 'input': f'{results[0]} + {results[1]}'}
    return {'say': f'Together they cost {results[2]} cents.'}


def run(question, model):
    talk = [{'from': 'person', 'text': question}]
    for turn in range(12):
        said = model(talk)
        # A reply with no call is the answer.
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        # Words it said beside the call, if any, are kept in the same line.
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        talk.append({'from': 'tool', 'text': str(TOOLS[said['call']](said['input']))})
    return talk


for question in ['Hello', 'What does a ruler cost?', 'What do a pencil and a pen cost?']:
    for one in run(question, model):
        print(f'{one["from"]}: {one["text"]}')
    print()
```

## Rounds, counted
A task's cost and its time grow with its rounds. A greeting is one round, the ruler two, the pencil and pen four.

> **Then.** Write `rounds(talk)`: how many times the model was asked, the lines from it.

```python start rounds.py on
# How many lines of the talk are from the model: one for each time it was asked.
def rounds(talk):
    return 0


QUESTIONS = ['Hello', 'What does a ruler cost?', 'What do a pencil and a pen cost?']
counted = [rounds(run(one, model)) for one in QUESTIONS]
print('@bars rounds-of-each-question', counted)
```
```python tests
check('a greeting is one round', lambda: rounds(run('Hello', model)), 1)
check('the ruler two', lambda: rounds(run('What does a ruler cost?', model)), 2)
check('the pencil and the pen four', lambda: rounds(run('What do a pencil and a pen cost?', model)), 4)
check('an empty talk none', lambda: rounds([]), 0)
check('it is the lines from the model that count: one of these four', lambda: rounds([{'from': one, 'text': 'a'} for one in ['person', 'tool', 'tool', 'model']]), 1)
```
```done
The loop is yours now, and so is what it costs: each tool is one more round, and each round reads all the others again.
```
```python answer
import re

PRICES = {'pencil': 12, 'pen': 30, 'ruler': 45}


def price(thing):
    return PRICES.get(thing, f'error: no price for {thing}')


def calculator(text):
    # A sum is a number, a sign and a number, with one space before the sign and one after.
    if not re.fullmatch(r'-?[0-9]+(\.[0-9]+)? [-+*] -?[0-9]+(\.[0-9]+)?', text):
        return f'error: "{text}" is no sum it knows. It knows + - and *, as in 17 * 23'
    a, sign, b = text.split(' ')
    if sign == '*':
        result = float(a) * float(b)
    elif sign == '+':
        result = float(a) + float(b)
    else:
        result = float(a) - float(b)
    return int(result) if result.is_integer() else result


TOOLS = {'price': price, 'calculator': calculator}


def model(talk):
    question = talk[0]['text']
    results = [one['text'] for one in talk if one['from'] == 'tool']
    if 'cost' not in question:
        return {'say': 'Hello! Ask me what things cost.'}
    if ' and ' not in question:
        if len(results) == 0:
            return {'say': 'Let me look.', 'call': 'price', 'input': 'ruler'}
        return {'say': f'A ruler costs {results[0]} cents.'}
    if len(results) == 0:
        return {'call': 'price', 'input': 'pencil'}
    if len(results) == 1:
        return {'call': 'price', 'input': 'pen'}
    if len(results) == 2:
        return {'call': 'calculator', 'input': f'{results[0]} + {results[1]}'}
    return {'say': f'Together they cost {results[2]} cents.'}


def run(question, model):
    talk = [{'from': 'person', 'text': question}]
    for turn in range(12):
        said = model(talk)
        # A reply with no call is the answer.
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        # Words it said beside the call, if any, are kept in the same line.
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        talk.append({'from': 'tool', 'text': str(TOOLS[said['call']](said['input']))})
    return talk


for question in ['Hello', 'What does a ruler cost?', 'What do a pencil and a pen cost?']:
    for one in run(question, model):
        print(f'{one["from"]}: {one["text"]}')
    print()


def rounds(talk):
    return len([one for one in talk if one['from'] == 'model'])


QUESTIONS = ['Hello', 'What does a ruler cost?', 'What do a pencil and a pen cost?']
counted = [rounds(run(one, model)) for one in QUESTIONS]
print('@bars rounds-of-each-question', counted)
```

<!-- cell -->

Ask, run, hand back, ask again, and stop when it asks for nothing more: that loop is every agent. The next part is about the tools themselves: how the model is told what each does, and what goes wrong when it is told badly.
