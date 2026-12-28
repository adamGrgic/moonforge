workspace: agents | Tools and agents
project: agents2 | 2 · Designing a tool
joins: ai | Building with AI

# A name, and what it takes
## What it reads
A model never sees the code of a tool. It reads three things you write: the tool's **name**, a sentence on what it **does**, and what it **takes**, its input. From these alone it picks a tool and fills in the input.

A real model reads their meaning. The stand-in only counts the words they share with the question, and whole words at that: `multiplies` is not `times`. Then it reads `takes`. It knows how to find a `city`, a `sum` or a `thing` in a question. For any other name it sends the whole question.

Three tools, two questions each: how many of the six will be answered? Decide, then run.

**In practice.** A tool for looking up a train needs a clear description. Does it take a station name, a train number or both? The model uses that description to choose what to send.

> **Try it.** Give `tool2` and `tool3` a name, a sentence for `does` and a `takes` that say what they are, until all six questions are answered.

```python start name.py id=agents2-name-py
import re

WEATHER = {'Oslo': 'snow', 'Lima': 'sun'}
STOCK = {'pencils': 40, 'pens': 0, 'rulers': 7}


# 'Oslo' gives 'snow'. A city that is not in WEATHER gives an error, as text.
def find_weather(city):
    return WEATHER.get(city, f'error: no city {city}')


# '17 times 23' gives 391, and '9 plus 16' gives 25.
# found[1] is what the first ( ) of the pattern hold, and int('17') is the number 17.
def work_out(text):
    found = re.fullmatch('([0-9]+) (times|plus) ([0-9]+)', text)
    if not found:
        return 'error: that is no sum'
    a, b = int(found[1]), int(found[3])
    return a * b if found[2] == 'times' else a + b


# 'pencils' gives 40: how many the shop has.
def count_stock(thing):
    return STOCK.get(thing, f'error: no {thing}')


# What the model reads of each tool, and under 'run' the function, which it never sees.
TOOLS = [
    {
        'name': 'weather',
        'does': 'says whether a city has sun, rain or snow',
        'takes': 'a city, as Oslo',
        'run': find_weather,
    },
    {
        'name': 'tool2',
        'does': 'does things',
        'takes': 'x',
        'run': work_out,
    },
    {
        'name': 'tool3',
        'does': 'gets data',
        'takes': 'x',
        'run': count_stock,
    },
]

# Words that say nothing of what is wanted.
SMALL = ['what', 'is', 'the', 'in', 'a', 'of', 'how', 'much', 'many', 'are', 'any', 'there']


# The words of a text, in small letters, less those. re.findall gives every piece that fits.
def words_of(text):
    return [one for one in re.findall('[a-z0-9]+', text.lower()) if one not in SMALL]


# How many words of the question are in what the tool says of itself.
def shared(question, tool):
    said = words_of(f'{tool["name"]} {tool["does"]} {tool["takes"]}')
    return len([one for one in words_of(question) if one in said])


# The names of an input that the stand-in knows how to find in a question.
# In a pattern, [A-Za-z0-9_]+ is a word.
FINDS = {
    'city': 'in ([A-Z][a-z]+)',  # the word after "in" that begins with a capital
    'sum': '([0-9]+ [A-Za-z0-9_]+ [0-9]+)',  # a number, a word and a number
    'thing': '([A-Za-z0-9_]+) in stock',  # the word before "in stock"
}


# The stand-in for the model. Here it has one round: it picks a tool and fills in its input.
# re.search gives the first piece of a text that fits, or None, which is no value.
# `best is None` asks whether no tool was picked.
def model(question, tools):
    best = None
    most = 0
    for tool in tools:
        if shared(question, tool) > most:
            best = tool
            most = shared(question, tool)
    if best is None:
        return {'say': 'I do not know which tool to use.'}
    known = [name for name in FINDS if name in words_of(best['takes'])]
    found = re.search(FINDS[known[0]], question) if known else None
    return {'call': best['name'], 'input': found[1] if found else question}


def ask(question):
    said = model(question, TOOLS)
    if not said.get('call'):
        return said.get('say')
    for tool in TOOLS:
        if tool['name'] == said['call']:
            return tool['run'](said['input'])


QUESTIONS = [
    'What is the weather in Oslo?',
    'Is there rain in Lima?',
    'How much is 17 times 23?',
    'What is 9 plus 16?',
    'How many pencils in stock?',
    'Are any pens in stock?',
]
for question in QUESTIONS:
    # A bar for each tool: how many words it shares with this question.
    print('@bars shared', [shared(question, tool) for tool in TOOLS])
    said = model(question, TOOLS)
    came = ask(question)
    if said.get('call'):
        came = f'{said["call"]}({said["input"]}) gives {came}'
    print(question, '->', came)
```
```python tests
def _as_before(tool):
    return bool(re.fullmatch('tool[0-9]*', str(tool.get('name')))) or tool.get('takes') == 'x' or tool.get('does') in ['does things', 'gets data']


def _sentence(text):
    """A sentence, as far as a check can tell: four words or more, at least four of them different."""
    return len(set(re.findall('[a-z0-9]+', str(text).lower()))) >= 4


check('a question with "times" goes to the calculator, with its sum alone', lambda: ask('How much is 6 times 7?'), 42)
check('and so does one with "plus"', lambda: ask('What is 30 plus 12?'), 42)
check('a question about stock is answered from the stock', lambda: ask('How many rulers in stock?'), 7)
check('also where there are none', lambda: ask('Are any pens in stock?'), 0)
check('the weather is still found', lambda: [ask('Is there rain in Lima?'), ask('What is the weather in Oslo?')], ['sun', 'snow'])
check('no tool is still called tool2 or tool3, says "does things" or "gets data", or takes x', lambda: [one.get('name') for one in TOOLS if _as_before(one)], [])
check('each tool has a name of its own', lambda: len({one.get('name') for one in TOOLS}), len(TOOLS))
check('each name is a word, or words, of three letters or more, with a space, a _ or a - between words', lambda: [one.get('name') for one in TOOLS if not re.fullmatch('[A-Za-z][A-Za-z _-]{2,}', str(one.get('name')))], [])
check('each does is a sentence of four different words or more, not a list of words to match', lambda: [one.get('name') for one in TOOLS if not _sentence(one.get('does'))], [])
```
```done
A real model reads the meaning as well as the words. Say what the tool does, when to use it, and what its input looks like.
```
```python answer
import re

WEATHER = {'Oslo': 'snow', 'Lima': 'sun'}
STOCK = {'pencils': 40, 'pens': 0, 'rulers': 7}


def find_weather(city):
    return WEATHER.get(city, f'error: no city {city}')


def work_out(text):
    found = re.fullmatch('([0-9]+) (times|plus) ([0-9]+)', text)
    if not found:
        return 'error: that is no sum'
    a, b = int(found[1]), int(found[3])
    return a * b if found[2] == 'times' else a + b


def count_stock(thing):
    return STOCK.get(thing, f'error: no {thing}')


TOOLS = [
    {
        'name': 'weather',
        'does': 'says whether a city has sun, rain or snow',
        'takes': 'a city, as Oslo',
        'run': find_weather,
    },
    {
        'name': 'calculator',
        'does': 'works out a sum with plus or times',
        'takes': 'a sum, as 6 times 7',
        'run': work_out,
    },
    {
        'name': 'stock',
        'does': 'says how many of a thing the shop has in stock',
        'takes': 'a thing, as pencils',
        'run': count_stock,
    },
]

SMALL = ['what', 'is', 'the', 'in', 'a', 'of', 'how', 'much', 'many', 'are', 'any', 'there']


def words_of(text):
    return [one for one in re.findall('[a-z0-9]+', text.lower()) if one not in SMALL]


def shared(question, tool):
    said = words_of(f'{tool["name"]} {tool["does"]} {tool["takes"]}')
    return len([one for one in words_of(question) if one in said])


FINDS = {
    'city': 'in ([A-Z][a-z]+)',
    'sum': '([0-9]+ [A-Za-z0-9_]+ [0-9]+)',
    'thing': '([A-Za-z0-9_]+) in stock',
}


def model(question, tools):
    best = None
    most = 0
    for tool in tools:
        if shared(question, tool) > most:
            best = tool
            most = shared(question, tool)
    if best is None:
        return {'say': 'I do not know which tool to use.'}
    known = [name for name in FINDS if name in words_of(best['takes'])]
    found = re.search(FINDS[known[0]], question) if known else None
    return {'call': best['name'], 'input': found[1] if found else question}


def ask(question):
    said = model(question, TOOLS)
    if not said.get('call'):
        return said.get('say')
    for tool in TOOLS:
        if tool['name'] == said['call']:
            return tool['run'](said['input'])


QUESTIONS = [
    'What is the weather in Oslo?',
    'Is there rain in Lima?',
    'How much is 17 times 23?',
    'What is 9 plus 16?',
    'How many pencils in stock?',
    'Are any pens in stock?',
]
for question in QUESTIONS:
    print('@bars shared', [shared(question, tool) for tool in TOOLS])
    said = model(question, TOOLS)
    came = ask(question)
    if said.get('call'):
        came = f'{said["call"]}({said["input"]}) gives {came}'
    print(question, '->', came)
```
```python answer named-as-their-functions
import re

WEATHER = {'Oslo': 'snow', 'Lima': 'sun'}
STOCK = {'pencils': 40, 'pens': 0, 'rulers': 7}


def find_weather(city):
    return WEATHER.get(city, f'error: no city {city}')


def work_out(text):
    found = re.fullmatch('([0-9]+) (times|plus) ([0-9]+)', text)
    if not found:
        return 'error: that is no sum'
    a, b = int(found[1]), int(found[3])
    return a * b if found[2] == 'times' else a + b


def count_stock(thing):
    return STOCK.get(thing, f'error: no {thing}')


TOOLS = [
    {
        'name': 'weather',
        'does': 'says whether a city has sun, rain or snow',
        'takes': 'a city, as Oslo',
        'run': find_weather,
    },
    {
        'name': 'work_out',
        'does': 'multiplies or adds two numbers, as 17 times 23 or 9 plus 16',
        'takes': 'a sum, as 17 times 23',
        'run': work_out,
    },
    {
        'name': 'count_stock',
        'does': 'says how many of a thing the shop has in stock',
        'takes': 'a thing, as pencils',
        'run': count_stock,
    },
]

SMALL = ['what', 'is', 'the', 'in', 'a', 'of', 'how', 'much', 'many', 'are', 'any', 'there']


def words_of(text):
    return [one for one in re.findall('[a-z0-9]+', text.lower()) if one not in SMALL]


def shared(question, tool):
    said = words_of(f'{tool["name"]} {tool["does"]} {tool["takes"]}')
    return len([one for one in words_of(question) if one in said])


FINDS = {
    'city': 'in ([A-Z][a-z]+)',
    'sum': '([0-9]+ [A-Za-z0-9_]+ [0-9]+)',
    'thing': '([A-Za-z0-9_]+) in stock',
}


def model(question, tools):
    best = None
    most = 0
    for tool in tools:
        if shared(question, tool) > most:
            best = tool
            most = shared(question, tool)
    if best is None:
        return {'say': 'I do not know which tool to use.'}
    known = [name for name in FINDS if name in words_of(best['takes'])]
    found = re.search(FINDS[known[0]], question) if known else None
    return {'call': best['name'], 'input': found[1] if found else question}


def ask(question):
    said = model(question, TOOLS)
    if not said.get('call'):
        return said.get('say')
    for tool in TOOLS:
        if tool['name'] == said['call']:
            return tool['run'](said['input'])


for question in ['What is the weather in Oslo?', 'How much is 17 times 23?', 'How many pencils in stock?']:
    print(question, '->', ask(question))
```

## Two that sound alike
Two tools whose words overlap leave the model guessing. Here `stock` and `order` both speak of a thing and the stock. Asked how many pencils are in stock, which does it take? By the words alone, neither more than the other.

> **Then.** Write `ties(question, tools)`: the names of every tool that shares the most words with the question, or none where no tool shares a word.

```python start alike.py on
TWINS = [
    {'name': 'stock', 'does': 'says how many of a thing are in stock', 'takes': 'a thing'},
    {'name': 'order', 'does': 'orders more of a thing for the stock', 'takes': 'a thing'},
]


# The names of the tools that share the most words with the question; [] where none shares one.
# max(numbers) is the largest of a list. An empty list has none, and stops the program:
# max(numbers, default=0) gives 0 there.
def ties(question, tools):
    return []


ASKED = ['How many pencils in stock?', 'Order more pens for the stock', 'Is it windy?']
for question in ASKED:
    # `{question:<30}` is the question with spaces after it, to 30 letters.
    print(f'{question:<30}', '->', ties(question, TWINS))
```
```python tests
def _order():
    tools = list(TWINS)
    ties('Order more pens for the stock', tools)
    return tools


check('the stock question leaves both', lambda: ties('How many pencils in stock?', TWINS), ['stock', 'order'])
check('ordering is plain', lambda: ties('Order more pens for the stock', TWINS), ['order'])
check('none where no word is shared', lambda: ties('Is it windy?', TWINS), [])
check('your own six are each plain', lambda: all(len(ties(one, TOOLS)) == 1 for one in QUESTIONS))
check('no tools give no matches', lambda: ties('stock', []), [])
check('ties leaves the tools in order', _order, TWINS)
```
```done
Where two tools tie, nothing in the words decides the pick: the stand-in takes the first. A real model may pick one this time and the other the next. Say what sets them apart in each: "says how many there are now", "orders more for later". Words that only one of them uses do the work.
```
```python answer
import re

WEATHER = {'Oslo': 'snow', 'Lima': 'sun'}
STOCK = {'pencils': 40, 'pens': 0, 'rulers': 7}


def find_weather(city):
    return WEATHER.get(city, f'error: no city {city}')


def work_out(text):
    found = re.fullmatch('([0-9]+) (times|plus) ([0-9]+)', text)
    if not found:
        return 'error: that is no sum'
    a, b = int(found[1]), int(found[3])
    return a * b if found[2] == 'times' else a + b


def count_stock(thing):
    return STOCK.get(thing, f'error: no {thing}')


TOOLS = [
    {
        'name': 'weather',
        'does': 'says whether a city has sun, rain or snow',
        'takes': 'a city, as Oslo',
        'run': find_weather,
    },
    {
        'name': 'calculator',
        'does': 'works out a sum with plus or times',
        'takes': 'a sum, as 6 times 7',
        'run': work_out,
    },
    {
        'name': 'stock',
        'does': 'says how many of a thing the shop has in stock',
        'takes': 'a thing, as pencils',
        'run': count_stock,
    },
]

SMALL = ['what', 'is', 'the', 'in', 'a', 'of', 'how', 'much', 'many', 'are', 'any', 'there']


def words_of(text):
    return [one for one in re.findall('[a-z0-9]+', text.lower()) if one not in SMALL]


def shared(question, tool):
    said = words_of(f'{tool["name"]} {tool["does"]} {tool["takes"]}')
    return len([one for one in words_of(question) if one in said])


FINDS = {
    'city': 'in ([A-Z][a-z]+)',
    'sum': '([0-9]+ [A-Za-z0-9_]+ [0-9]+)',
    'thing': '([A-Za-z0-9_]+) in stock',
}


def model(question, tools):
    best = None
    most = 0
    for tool in tools:
        if shared(question, tool) > most:
            best = tool
            most = shared(question, tool)
    if best is None:
        return {'say': 'I do not know which tool to use.'}
    known = [name for name in FINDS if name in words_of(best['takes'])]
    found = re.search(FINDS[known[0]], question) if known else None
    return {'call': best['name'], 'input': found[1] if found else question}


def ask(question):
    said = model(question, TOOLS)
    if not said.get('call'):
        return said.get('say')
    for tool in TOOLS:
        if tool['name'] == said['call']:
            return tool['run'](said['input'])


QUESTIONS = [
    'What is the weather in Oslo?',
    'Is there rain in Lima?',
    'How much is 17 times 23?',
    'What is 9 plus 16?',
    'How many pencils in stock?',
    'Are any pens in stock?',
]
for question in QUESTIONS:
    print('@bars shared', [shared(question, tool) for tool in TOOLS])
    said = model(question, TOOLS)
    came = ask(question)
    if said.get('call'):
        came = f'{said["call"]}({said["input"]}) gives {came}'
    print(question, '->', came)


TWINS = [
    {'name': 'stock', 'does': 'says how many of a thing are in stock', 'takes': 'a thing'},
    {'name': 'order', 'does': 'orders more of a thing for the stock', 'takes': 'a thing'},
]


def ties(question, tools):
    most = max([shared(question, tool) for tool in tools], default=0)
    if most == 0:
        return []
    return [tool['name'] for tool in tools if shared(question, tool) == most]


ASKED = ['How many pencils in stock?', 'Order more pens for the stock', 'Is it windy?']
for question in ASKED:
    print(f'{question:<30}', '->', ties(question, TWINS))
```

# Say what went wrong
## Errors to read
Tools fail. A name is misspelt, or a thing is not in the list. The program does not stop for that. The failure goes back into the talk as text, and the model reads it like any result.

So an error is written for the model to read. `error: not found` tells it nothing, and it gives up. An error that says what was asked for, and what there is to ask for, lets it try again.

The stand-in asks for the price of `Pencils`, as the person typed it. The list has `pencil`. When an error comes back, it looks in it for a word that `Pencils` begins with, and asks for that.

**In practice.** A coding assistant may ask to read a file that has moved. A tool that says which file was missing lets the assistant look for it and try again.

> **Try it.** Make the error of `price` name what was asked for, and list every name in `PRICES`. Keep `error` as its first word.

```python start wrong.py id=agents2-wrong-py
import re

PRICES = {'pencil': 12, 'pen': 30, 'ruler': 45}


# 'pencil' gives 12, its price in cents.
# 'pen' in PRICES is True: there is a price under that name. PRICES['Pens'] stops the program.
# ', '.join(PRICES) gives the text 'pencil, pen, ruler'.
def price(thing):
    if thing not in PRICES:
        return 'error: not found'
    return PRICES[thing]


TOOLS = {'price': price}


# A word of the error that the model has not asked for yet, and that what the person typed
# begins with, capitals aside. The longest, where there are several, or None.
# text.lower() is the text in small letters, and text.startswith('pen') says whether it begins so.
# max with key=len gives the longest, and default is what it gives of an empty list.
def near(typed, error, tried):
    words = [word for word in re.findall('[A-Za-z]+', error) if word not in tried]
    fits = [word for word in words if typed.lower().startswith(word.lower())]
    return max(fits, key=len, default=None)


# The stand-in asks for the price of the last word of the question, as it was typed.
def model(talk):
    typed = talk[0]['text'].replace('?', '', 1).split(' ')[-1]  # with the first ? taken out
    last = talk[-1]
    if last['from'] == 'person':
        return {'call': 'price', 'input': typed}
    if not last['text'].startswith('error'):
        return {'say': f'That costs {last["text"]} cents.'}
    # What it has asked for so far: the last word of each of its calls.
    tried = [one['text'].split(' ')[-1] for one in talk if one['from'] == 'model']
    word = near(typed, last['text'], tried)
    if word:
        return {'call': 'price', 'input': word}
    return {'say': 'I could not find a price.'}


def run(question, model):
    talk = [{'from': 'person', 'text': question}]
    for turn in range(5):  # at most 5 rounds
        said = model(talk)
        # A reply with no call is the answer.
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        # Words it said beside the call, if any, are kept in the same line.
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        talk.append({'from': 'tool', 'text': str(TOOLS[said['call']](said['input']))})
    talk.append({'from': 'program', 'text': 'The rounds ran out.'})
    return talk


for one in run('What is the price of Pencils?', model):
    print(f'{one["from"]}: {one["text"]}')
```
```python tests
def _answer(question):
    return run(question, model)[-1]['text']


def _error(thing):
    return str(TOOLS['price'](thing))


def _listed_later():
    """Whether the error lists a thing that was put into PRICES just now."""
    PRICES['eraser'] = 20
    try:
        return 'eraser' in _error('Glue')
    finally:
        del PRICES['eraser']


check('after the error the model asks for pencil, and answers', lambda: _answer('What is the price of Pencils?'), 'That costs 12 cents.')
check('Pens finds pen, and Rulers finds ruler', lambda: [_answer('What is the price of Pens?'), _answer('What is the price of Rulers?')], ['That costs 30 cents.', 'That costs 45 cents.'])
check('a question typed in small letters is mended as well', lambda: _answer('What is the price of pencils?'), 'That costs 12 cents.')
check('Pencil with a capital finds pencil, and not pen', lambda: _answer('What is the price of Pencil?'), 'That costs 12 cents.')
check('the error begins with "error" and names what was asked for', lambda: [_error('Glue').startswith('error'), 'glue' in _error('Glue').lower(), 'tape' in _error('Tape').lower()], [True, True, True])
check('the error lists every name there is', lambda: [name for name in ['pencil', 'pen', 'ruler'] if name not in _error('Glue')], [])
check('the names are read from PRICES: an eraser that is put into it later is listed too', _listed_later, True)
check('a thing that is there has its price as before', lambda: [TOOLS['price']('pencil'), TOOLS['price']('ruler')], [12, 45])
check('where nothing in the list fits, the model says so', lambda: _answer('What is the price of Glue?'), 'I could not find a price.')
check('whatever else is not in the list, as paper or nothing at all, has no price either', lambda: [_error('paper').startswith('error'), _error('').startswith('error'), _answer('What is the price of paper?')], [True, True, 'I could not find a price.'])
```
```done
An error is read by the model. Say what was wrong and what would be right, and it can mend its own call.
```
```python answer
import re

PRICES = {'pencil': 12, 'pen': 30, 'ruler': 45}


def price(thing):
    if thing not in PRICES:
        return f'error: no price for "{thing}". There is: {", ".join(PRICES)}'
    return PRICES[thing]


TOOLS = {'price': price}


def near(typed, error, tried):
    words = [word for word in re.findall('[A-Za-z]+', error) if word not in tried]
    fits = [word for word in words if typed.lower().startswith(word.lower())]
    return max(fits, key=len, default=None)


def model(talk):
    typed = talk[0]['text'].replace('?', '', 1).split(' ')[-1]
    last = talk[-1]
    if last['from'] == 'person':
        return {'call': 'price', 'input': typed}
    if not last['text'].startswith('error'):
        return {'say': f'That costs {last["text"]} cents.'}
    tried = [one['text'].split(' ')[-1] for one in talk if one['from'] == 'model']
    word = near(typed, last['text'], tried)
    if word:
        return {'call': 'price', 'input': word}
    return {'say': 'I could not find a price.'}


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
        talk.append({'from': 'tool', 'text': str(TOOLS[said['call']](said['input']))})
    talk.append({'from': 'program', 'text': 'The rounds ran out.'})
    return talk


for one in run('What is the price of Pencils?', model):
    print(f'{one["from"]}: {one["text"]}')
```

## Take what was meant
A good error lets the model mend its call. A tool can do better still: take what was plainly meant at once. `Pencils` is a pencil in capitals and the plural.

Be generous in what a tool takes, and strict in what it gives back.

Here `price` stays as it is. The lines at the end put the two together.

> **Then.** Write `plain(thing)`: in small letters, and without a last `s` where the rest is a name in `PRICES`.

```python start plain.py on
# What was typed, made into a name of PRICES where it plainly is one.
# thing.endswith('s') says whether its last letter is an s, and thing[:-1] is all but its last.
def plain(thing):
    return ''  # placeholder: replace this line


for typed in ['Pencils', 'pen', 'RULERS', 'glass']:
    # `{typed:<8}` is what was typed with spaces after it, to 8 letters.
    print(f'{typed:<8}', '->', plain(typed), TOOLS['price'](plain(typed)))
```
```python tests
check('capitals and a plural', lambda: plain('Pencils'), 'pencil')
check('a name as it is', lambda: plain('pen'), 'pen')
check('all capitals', lambda: plain('RULERS'), 'ruler')
check('an s that is part of the word stays', lambda: plain('glass'), 'glass')
check('it is in small letters where no s is taken off, too', lambda: [plain('Pencil'), plain('Glass')], ['pencil', 'glass'])
check('a price at the first call', lambda: TOOLS['price'](plain('Pens')), 30)
```
```done
One call where two were needed. A tool that takes what was meant spares rounds; one that guesses too freely, taking `pens` for `pencil`, does harm. Make it generous only where the meaning is plain.
```
```python answer
import re

PRICES = {'pencil': 12, 'pen': 30, 'ruler': 45}


def price(thing):
    if thing not in PRICES:
        return f'error: no price for "{thing}". There is: {", ".join(PRICES)}'
    return PRICES[thing]


TOOLS = {'price': price}


def near(typed, error, tried):
    words = [word for word in re.findall('[A-Za-z]+', error) if word not in tried]
    fits = [word for word in words if typed.lower().startswith(word.lower())]
    return max(fits, key=len, default=None)


def model(talk):
    typed = talk[0]['text'].replace('?', '', 1).split(' ')[-1]
    last = talk[-1]
    if last['from'] == 'person':
        return {'call': 'price', 'input': typed}
    if not last['text'].startswith('error'):
        return {'say': f'That costs {last["text"]} cents.'}
    tried = [one['text'].split(' ')[-1] for one in talk if one['from'] == 'model']
    word = near(typed, last['text'], tried)
    if word:
        return {'call': 'price', 'input': word}
    return {'say': 'I could not find a price.'}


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
        talk.append({'from': 'tool', 'text': str(TOOLS[said['call']](said['input']))})
    talk.append({'from': 'program', 'text': 'The rounds ran out.'})
    return talk


for one in run('What is the price of Pencils?', model):
    print(f'{one["from"]}: {one["text"]}')


def plain(thing):
    small = thing.lower()
    if small.endswith('s') and small[:-1] in PRICES:
        return small[:-1]
    return small


for typed in ['Pencils', 'pen', 'RULERS', 'glass']:
    print(f'{typed:<8}', '->', plain(typed), TOOLS['price'](plain(typed)))
```

# Small tools, or one large one
## The right size
Every round, the model reads the whole talk again. That takes time and is paid for. Each round is also one more chance to go wrong. So the size of a tool matters.

With `price` and `calculator` alone, "What do 3 pencils and 2 pens cost?" takes five calls: two prices, two multiplications and an addition. A tool `total` that takes the whole list needs one.

Do not go too far. One tool that does everything, with a word in its input to say which, is as hard to describe as five. A good tool is the size of something people often ask for.

The stand-in uses `total` where there is one. It is not finished, and gives 0.

**In practice.** A shopping assistant can look up each price and add them, or ask one tool for the whole bill. The second choice can save several trips to the model.

> **Try it.** Finish `total`: add to `bill` what each thing on the list costs, so that `'pencil 3, pen 2'` gives 96.

```python start small.py id=agents2-small-py
import re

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


# 'pencil 3, pen 2' gives 3 * 12 + 2 * 30 = 96.
def total(text):
    bill = 0
    for piece in text.split(', '):
        # partition cuts at the first space: of 'pencil 3', thing is 'pencil' and count is '3'.
        # With no space there, count is ''.
        thing, space, count = piece.partition(' ')
        if thing not in PRICES:
            return f'error: no price for {thing}'
        # How many is a whole number, 0 or more, written in digits. Nothing may come after.
        if not re.fullmatch('[0-9]+', count):
            return f'error: "{piece}" is no thing and how many. Write it as pencil 3'
        # Add to bill what that many of the thing cost. int(count) makes a number of '3'.

    return bill


SMALL = {'price': price, 'calculator': calculator}
LARGER = {'price': price, 'calculator': calculator, 'total': total}


# The stand-in uses total where there is one. Else it goes the long way, a call at a time.
def model(talk, tools):
    results = [one['text'] for one in talk if one['from'] == 'tool']
    if 'total' in tools:
        if len(results) == 0:
            return {'call': 'total', 'input': 'pencil 3, pen 2'}
        return {'say': f'That costs {results[0]} cents.'}
    if len(results) == 0:
        return {'call': 'price', 'input': 'pencil'}
    if len(results) == 1:
        return {'call': 'price', 'input': 'pen'}
    if len(results) == 2:
        return {'call': 'calculator', 'input': f'3 * {results[0]}'}
    if len(results) == 3:
        return {'call': 'calculator', 'input': f'2 * {results[1]}'}
    if len(results) == 4:
        return {'call': 'calculator', 'input': f'{results[2]} + {results[3]}'}
    return {'say': f'That costs {results[4]} cents.'}


def run(question, tools):
    talk = [{'from': 'person', 'text': question}]
    for turn in range(10):  # at most 10 rounds
        said = model(talk, tools)
        # A reply with no call is the answer.
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        # Words it said beside the call, if any, are kept in the same line.
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        talk.append({'from': 'tool', 'text': str(tools[said['call']](said['input']))})
    return talk


# A round is one time the model was asked.
def rounds(talk):
    return len([one for one in talk if one['from'] == 'model'])


small = run('What do 3 pencils and 2 pens cost?', SMALL)
larger = run('What do 3 pencils and 2 pens cost?', LARGER)
for talk in [small, larger]:
    for one in talk:
        print(f'{one["from"]}: {one["text"]}')
    print()
print(f'Small tools alone: {rounds(small)} rounds.')
print(f'With total: {rounds(larger)} rounds.')
print('@bars rounds', [rounds(small), rounds(larger)])
```
```python tests
def _total(text):
    return str(LARGER['total'](text))


def _is_error(text):
    return str(text).startswith('error')


check('3 pencils and 2 pens cost 96', lambda: _total('pencil 3, pen 2'), '96')
check('one thing alone', lambda: _total('ruler 1'), '45')
check('a longer list, in another order', lambda: _total('ruler 2, pencil 10, pen 1'), '240')
check('none of a thing costs nothing', lambda: _total('pen 0, pencil 2'), '24')
check('a thing with no price is still an error', lambda: [_is_error(_total('pencil 1, glue 2')), _is_error(_total('tape 1'))], [True, True])
check('that names the thing, and no other', lambda: ['glue' in _total('pencil 1, glue 2'), 'pencil' in _total('pencil 1, glue 2')], [True, False])
check('how many that is no whole number in digits is an error that names the item', lambda: [item for item in ['pen two', 'pen -1', 'pen 1.5', 'pen'] if not (_is_error(_total(item)) and item in _total(item))], [])
check('and so is an item with more after how many', lambda: [_is_error(_total('pen 2 extra')), 'pen 2 extra' in _total('pencil 1, pen 2 extra')], [True, True])
check('a name that is only near one in PRICES has no price', lambda: [_is_error(_total('pencils 1')), _is_error(SMALL['price']('Pen'))], [True, True])
check('with total the model answers in two rounds', lambda: [one['text'] for one in run('What do 3 pencils and 2 pens cost?', LARGER)][1:], ['call total with pencil 3, pen 2', '96', 'That costs 96 cents.'])
check('a sign the calculator does not know gives an error, and no wrong number', lambda: [_is_error(SMALL['calculator']('3 / 12')), SMALL['calculator']('3 - 12')], [True, -9])
```
```done
Six rounds became two. Watch what is asked for often, and give that a tool of its own.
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


def total(text):
    bill = 0
    for piece in text.split(', '):
        thing, space, count = piece.partition(' ')
        if thing not in PRICES:
            return f'error: no price for {thing}'
        if not re.fullmatch('[0-9]+', count):
            return f'error: "{piece}" is no thing and how many. Write it as pencil 3'
        bill += PRICES[thing] * int(count)
    return bill


SMALL = {'price': price, 'calculator': calculator}
LARGER = {'price': price, 'calculator': calculator, 'total': total}


def model(talk, tools):
    results = [one['text'] for one in talk if one['from'] == 'tool']
    if 'total' in tools:
        if len(results) == 0:
            return {'call': 'total', 'input': 'pencil 3, pen 2'}
        return {'say': f'That costs {results[0]} cents.'}
    if len(results) == 0:
        return {'call': 'price', 'input': 'pencil'}
    if len(results) == 1:
        return {'call': 'price', 'input': 'pen'}
    if len(results) == 2:
        return {'call': 'calculator', 'input': f'3 * {results[0]}'}
    if len(results) == 3:
        return {'call': 'calculator', 'input': f'2 * {results[1]}'}
    if len(results) == 4:
        return {'call': 'calculator', 'input': f'{results[2]} + {results[3]}'}
    return {'say': f'That costs {results[4]} cents.'}


def run(question, tools):
    talk = [{'from': 'person', 'text': question}]
    for turn in range(10):
        said = model(talk, tools)
        # A reply with no call is the answer.
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        # Words it said beside the call, if any, are kept in the same line.
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        talk.append({'from': 'tool', 'text': str(tools[said['call']](said['input']))})
    return talk


def rounds(talk):
    return len([one for one in talk if one['from'] == 'model'])


small = run('What do 3 pencils and 2 pens cost?', SMALL)
larger = run('What do 3 pencils and 2 pens cost?', LARGER)
for talk in [small, larger]:
    for one in talk:
        print(f'{one["from"]}: {one["text"]}')
    print()
print(f'Small tools alone: {rounds(small)} rounds.')
print(f'With total: {rounds(larger)} rounds.')
print('@bars rounds', [rounds(small), rounds(larger)])
```

<!-- cell -->

Rounds cost more than their number says. Each round reads the whole talk so far, so if each adds ten words, what is read grows faster than the rounds do:

| Rounds | Words read in all |
|---:|---:|
| 1 | 10 |
| 2 | 30 |
| 4 | 100 |
| 6 | 210 |
| 10 | 550 |

Six rounds read seven times what two do. A tool that saves rounds saves more than its calls.

# A tool of your own
## Your own
People keep asking when the shop is open, and no tool can say. Write one, whole, from nothing.

It needs:

- A name, a sentence for `does` and a `takes` that say what it is. The stand-in still matches whole words, and finds a `day` where `takes` has that word.
- The size of the question: one call says when the shop opens and closes that day, as in `HOURS` (17, not 5), or `closed`.
- An error for whatever is no day in `HOURS`. It begins `error`, names what was asked for and lists the days there are, so that the model, and not the tool, can mend `Sundays`.

The stand-in, as before, reads an error for a word like the one it asked for.

**In practice.** A shop's opening hours can change after a model was trained. A tool that reads today's timetable lets the assistant answer from the shop's current record.

> **Try it.** Add a tool to `TOOLS` that answers from `HOURS`, until all three questions are answered.

```python start own.py id=agents2-own-py
import re

PRICES = {'pencil': 12, 'pen': 30, 'ruler': 45}
# When the shop opens and closes, by the hour. On sunday it does not open: None is no value.
HOURS = {
    'monday': [9, 17],
    'tuesday': [9, 17],
    'wednesday': [9, 17],
    'thursday': [9, 19],
    'friday': [9, 17],
    'saturday': [10, 14],
    'sunday': None,
}


def price(thing):
    return PRICES.get(thing, f'error: no price for {thing}')


# A function stands above TOOLS, which names it under 'run'.
# A tool has all four: one that is missing stops the program with a KeyError.
TOOLS = [
    {
        'name': 'price',
        'does': 'says the cost of a thing in cents',
        'takes': 'thing',
        'run': price,
    },
]

# Words that say nothing of what is wanted.
SMALL = ['what', 'is', 'the', 'in', 'on', 'a', 'an', 'of', 'does', 'do', 'are', 'there']


def words_of(text):
    return [one for one in re.findall('[a-z0-9]+', text.lower()) if one not in SMALL]


# How many words of the question are in what the tool says of itself.
def shared(question, tool):
    said = words_of(f'{tool["name"]} {tool["does"]} {tool["takes"]}')
    return len([one for one in words_of(question) if one in said])


# The names of an input that the stand-in knows how to find in a question.
# In a pattern, n? is an n or none, and \b is where a word begins or ends.
FINDS = {
    'thing': 'does an? ([A-Za-z0-9_]+) cost',  # the word between "does a" and "cost"
    'day': r'\bon ([A-Za-z0-9_]+)',  # the word after "on"
}


# A word of the error that the model has not asked for yet, and that what the person typed
# begins with, capitals aside. The longest, where there are several, or None.
def near(typed, error, tried):
    words = [word for word in re.findall('[A-Za-z]+', error) if word not in tried]
    fits = [word for word in words if typed.lower().startswith(word.lower())]
    return max(fits, key=len, default=None)


# The stand-in picks a tool by shared words, and fills in its input.
# Handed an error, it asks the same tool for a word of the error that is near what was typed.
def model(talk, tools):
    question = talk[0]['text']
    last = talk[-1]
    if last['from'] == 'tool' and not last['text'].startswith('error'):
        return {'say': f'The answer is: {last["text"]}'}
    best = None
    most = 0
    for tool in tools:
        if shared(question, tool) > most:
            best = tool
            most = shared(question, tool)
    if best is None:
        return {'say': 'I have no tool for that.'}
    known = [name for name in FINDS if name in words_of(best['takes'])]
    found = re.search(FINDS[known[0]], question) if known else None
    typed = found[1] if found else question
    if last['from'] == 'person':
        return {'call': best['name'], 'input': typed}
    tried = [one['text'].split(' ')[-1] for one in talk if one['from'] == 'model']
    word = near(typed, last['text'], tried)
    if word:
        return {'call': best['name'], 'input': word}
    return {'say': 'I could not find it.'}


def run(question, tools):
    talk = [{'from': 'person', 'text': question}]
    for turn in range(5):  # at most 5 rounds
        said = model(talk, tools)
        # A reply with no call is the answer.
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        # Words it said beside the call, if any, are kept in the same line.
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        tool = [one for one in tools if one['name'] == said['call']][0]
        talk.append({'from': 'tool', 'text': str(tool['run'](said['input']))})
    talk.append({'from': 'program', 'text': 'The rounds ran out.'})
    return talk


QUESTIONS = [
    'What does a pen cost?',
    'Is the shop open on thursday?',
    'When is the shop open on Sundays?',
]
for question in QUESTIONS:
    for one in run(question, TOOLS):
        print(f'{one["from"]}: {one["text"]}')
    print()
```
```python tests
def _mine():
    """The tool that was added, or an empty one where there is none."""
    added = [one for one in TOOLS if one.get('name') != 'price']
    return added[0] if added else {}


def _error(day):
    """What the added tool gives for a day, as text."""
    return str(_mine()['run'](day)) if 'run' in _mine() else ''


def _answer(question):
    return run(question, TOOLS)[-1]['text']


def _results(question):
    return [one['text'] for one in run(question, TOOLS) if one['from'] == 'tool']


def _hours(text):
    """Which of the hours 9, 10, 14, 17 and 19 a text has in it."""
    numbers = [int(one) for one in re.findall('[0-9]+', text)]
    return [hour for hour in [9, 10, 14, 17, 19] if hour in numbers]


def _opens_closes(question):
    """The hours of a result as it says them: the one it opens at, and the one it closes at."""
    text = ' '.join(_results(question)[:1]).lower()
    hours = [int(one) for one in re.findall('[0-9]+', text) if int(one) in [9, 19]]
    # 'closes at 19, opens at 9' says the later one first, and is right.
    if hours[:1] == [19] and re.search('clos|shut|until|till', text.split('19')[0]):
        hours.reverse()
    return hours


def _sentence(text):
    """A sentence, as far as a check can tell: four words or more, at least four of them different."""
    return len(set(re.findall('[a-z0-9]+', str(text).lower()))) >= 4


_days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

check('there is one more tool in TOOLS', lambda: len([one for one in TOOLS if one.get('name') != 'price']), 1)
check('it has a name, a does, a takes and a run', lambda: [*[type(_mine().get(key)) is str for key in ['name', 'does', 'takes']], callable(_mine().get('run'))], [True, True, True, True])
check('its name is a word, or words, of three letters or more, with a space, a _ or a - between words', lambda: bool(re.fullmatch('[A-Za-z][A-Za-z _-]{2,}', _mine().get('name', ''))))
check('its does is a sentence of four different words or more, not a list of words to match', lambda: _sentence(_mine().get('does', '')))
check('a question about a day goes to it, and one call answers', lambda: len(_results('Is the shop open on thursday?')), 1)
check('that one result has the two hours of thursday in it, 9 and 19, and no other day’s', lambda: _hours(' '.join(_results('Is the shop open on thursday?')[:1])), [9, 19])
check('thursday opens at 9 and closes at 19, and not the other way round', lambda: _opens_closes('Is the shop open on thursday?'), [9, 19])
check('monday has its own two hours, 9 and 17', lambda: _hours(_answer('Is the shop open on monday?')), [9, 17])
check('and saturday has 10 and 14', lambda: _hours(_answer('Is the shop open on saturday?')), [10, 14])
check('on sunday it says closed, and gives no hours', lambda: ['closed' in _answer('Is the shop open on sunday?').lower(), _hours(_answer('Is the shop open on sunday?'))], [True, []])
check('its error begins with "error" and names what was asked for', lambda: [_error('Funday').startswith('error'), 'funday' in _error('Funday').lower(), 'noday' in _error('Noday').lower()], [True, True, True])
check('its error lists every day there is', lambda: [day for day in _days if day not in _error('Funday').lower()], [])
def _day_listed_later():
    """Whether the error lists a day that was put into HOURS just now."""
    HOURS['feastday'] = None
    try:
        return 'feastday' in _error('Funday').lower()
    finally:
        del HOURS['feastday']


check('the days are read from HOURS: a day that is put into it later is listed too', _day_listed_later, True)
check('whatever else is no day in HOURS, as holiday or nothing at all, is an error too', lambda: [_error('holiday').startswith('error'), _error('').startswith('error')], [True, True])
check('Sundays is mended to sunday by the error', lambda: 'closed' in _answer('When is the shop open on Sundays?').lower())
check('and Saturdays to saturday', lambda: _hours(_answer('When is the shop open on Saturdays?')), [10, 14])
check('a day that is none is not found, and the model says so', lambda: _answer('Is the shop open on Funday?'), 'I could not find it.')
check('a price is still asked of price', lambda: _answer('What does a pen cost?'), 'The answer is: 30')
```
```done
A name the model can find, an answer in one call, and an error it can act on. That is a tool designed.
```
```python answer
import re

PRICES = {'pencil': 12, 'pen': 30, 'ruler': 45}
HOURS = {
    'monday': [9, 17],
    'tuesday': [9, 17],
    'wednesday': [9, 17],
    'thursday': [9, 19],
    'friday': [9, 17],
    'saturday': [10, 14],
    'sunday': None,
}


def price(thing):
    return PRICES.get(thing, f'error: no price for {thing}')


def hours(day):
    if day not in HOURS:
        return f'error: no day "{day}". There is: {", ".join(HOURS)}'
    if HOURS[day] is None:
        return 'closed'
    opens, closes = HOURS[day]
    return f'open from {opens} to {closes}'


TOOLS = [
    {
        'name': 'price',
        'does': 'says the cost of a thing in cents',
        'takes': 'thing',
        'run': price,
    },
    {
        'name': 'hours',
        'does': 'says when the shop is open on a day',
        'takes': 'day',
        'run': hours,
    },
]

SMALL = ['what', 'is', 'the', 'in', 'on', 'a', 'an', 'of', 'does', 'do', 'are', 'there']


def words_of(text):
    return [one for one in re.findall('[a-z0-9]+', text.lower()) if one not in SMALL]


def shared(question, tool):
    said = words_of(f'{tool["name"]} {tool["does"]} {tool["takes"]}')
    return len([one for one in words_of(question) if one in said])


FINDS = {
    'thing': 'does an? ([A-Za-z0-9_]+) cost',
    'day': r'\bon ([A-Za-z0-9_]+)',
}


def near(typed, error, tried):
    words = [word for word in re.findall('[A-Za-z]+', error) if word not in tried]
    fits = [word for word in words if typed.lower().startswith(word.lower())]
    return max(fits, key=len, default=None)


def model(talk, tools):
    question = talk[0]['text']
    last = talk[-1]
    if last['from'] == 'tool' and not last['text'].startswith('error'):
        return {'say': f'The answer is: {last["text"]}'}
    best = None
    most = 0
    for tool in tools:
        if shared(question, tool) > most:
            best = tool
            most = shared(question, tool)
    if best is None:
        return {'say': 'I have no tool for that.'}
    known = [name for name in FINDS if name in words_of(best['takes'])]
    found = re.search(FINDS[known[0]], question) if known else None
    typed = found[1] if found else question
    if last['from'] == 'person':
        return {'call': best['name'], 'input': typed}
    tried = [one['text'].split(' ')[-1] for one in talk if one['from'] == 'model']
    word = near(typed, last['text'], tried)
    if word:
        return {'call': best['name'], 'input': word}
    return {'say': 'I could not find it.'}


def run(question, tools):
    talk = [{'from': 'person', 'text': question}]
    for turn in range(5):
        said = model(talk, tools)
        # A reply with no call is the answer.
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        # Words it said beside the call, if any, are kept in the same line.
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        tool = [one for one in tools if one['name'] == said['call']][0]
        talk.append({'from': 'tool', 'text': str(tool['run'](said['input']))})
    talk.append({'from': 'program', 'text': 'The rounds ran out.'})
    return talk


QUESTIONS = [
    'What does a pen cost?',
    'Is the shop open on thursday?',
    'When is the shop open on Sundays?',
]
for question in QUESTIONS:
    for one in run(question, TOOLS):
        print(f'{one["from"]}: {one["text"]}')
    print()
```
```python answer named-in-two-words
import re

PRICES = {'pencil': 12, 'pen': 30, 'ruler': 45}
HOURS = {
    'monday': [9, 17],
    'tuesday': [9, 17],
    'wednesday': [9, 17],
    'thursday': [9, 19],
    'friday': [9, 17],
    'saturday': [10, 14],
    'sunday': None,
}


def price(thing):
    return PRICES.get(thing, f'error: no price for {thing}')


def hours(day):
    if day not in HOURS:
        return f'error: no day "{day}". The days are {", ".join(HOURS)}'
    if HOURS[day] is None:
        return 'closed'
    return f'closes at {HOURS[day][1]}, opens at {HOURS[day][0]}'


TOOLS = [
    {
        'name': 'price',
        'does': 'says the cost of a thing in cents',
        'takes': 'thing',
        'run': price,
    },
    {
        'name': 'opening_hours',
        'does': 'says when the shop is open on a day',
        'takes': 'a day, as monday',
        'run': hours,
    },
]

SMALL = ['what', 'is', 'the', 'in', 'on', 'a', 'an', 'of', 'does', 'do', 'are', 'there']


def words_of(text):
    return [one for one in re.findall('[a-z0-9]+', text.lower()) if one not in SMALL]


def shared(question, tool):
    said = words_of(f'{tool["name"]} {tool["does"]} {tool["takes"]}')
    return len([one for one in words_of(question) if one in said])


FINDS = {
    'thing': 'does an? ([A-Za-z0-9_]+) cost',
    'day': r'\bon ([A-Za-z0-9_]+)',
}


def near(typed, error, tried):
    words = [word for word in re.findall('[A-Za-z]+', error) if word not in tried]
    fits = [word for word in words if typed.lower().startswith(word.lower())]
    return max(fits, key=len, default=None)


def model(talk, tools):
    question = talk[0]['text']
    last = talk[-1]
    if last['from'] == 'tool' and not last['text'].startswith('error'):
        return {'say': f'The answer is: {last["text"]}'}
    best = None
    most = 0
    for tool in tools:
        if shared(question, tool) > most:
            best = tool
            most = shared(question, tool)
    if best is None:
        return {'say': 'I have no tool for that.'}
    known = [name for name in FINDS if name in words_of(best['takes'])]
    found = re.search(FINDS[known[0]], question) if known else None
    typed = found[1] if found else question
    if last['from'] == 'person':
        return {'call': best['name'], 'input': typed}
    tried = [one['text'].split(' ')[-1] for one in talk if one['from'] == 'model']
    word = near(typed, last['text'], tried)
    if word:
        return {'call': best['name'], 'input': word}
    return {'say': 'I could not find it.'}


def run(question, tools):
    talk = [{'from': 'person', 'text': question}]
    for turn in range(5):
        said = model(talk, tools)
        if not said.get('call'):
            talk.append({'from': 'model', 'text': said['say']})
            return talk
        words = said['say'] + ' ' if said.get('say') else ''
        talk.append({'from': 'model', 'text': f'{words}call {said["call"]} with {said["input"]}'})
        tool = [one for one in tools if one['name'] == said['call']][0]
        talk.append({'from': 'tool', 'text': str(tool['run'](said['input']))})
    talk.append({'from': 'program', 'text': 'The rounds ran out.'})
    return talk


for question in ['Is the shop open on thursday?', 'When is the shop open on Sundays?']:
    for one in run(question, TOOLS):
        print(f'{one["from"]}: {one["text"]}')
    print()
```

<!-- cell -->

A tool is a name, a sentence, an input and an error, all written for a reader who sees nothing else. The next part is about what goes wrong when an agent runs on its own: loops that do not end, and calls it should never make.
