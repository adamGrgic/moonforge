workspace: inject | Prompt injection and failure modes
project: inject1 | 1 · When it makes things up
joins: ai | Building with AI

# A sure answer that is wrong
## Sure and wrong
A language **model** is a program that writes the words most likely to come next. Likely is not the same as true. Asked about something it never learned, it still writes an answer, and in the same sure voice. Such a made-up answer is called a **hallucination**.

No real model is used in this course. A few lines stand in for one, so that you can read how they fail. This stand-in knows four capitals. For a country that is not in its table, it makes up a name that sounds likely.

Two of the six countries below do not exist. What will it say of them? Decide, then run.

**In practice.** A chat model can sound certain about a book that does not exist. Look for the book in a library catalogue before relying on it.

```diagram
across
title: An answer is given only from what is known; elsewhere, saying so is the answer
q[A country]:::0 --> known{In what is known?}:::1
known -- yes --> city[Its capital]:::2
known -- no --> none[I do not know.]:::3
```

> **Try it.** Change `answer` so that it gives `I do not know.` for a country that is not in `KNOWN`.

```python start sure.py id=inject1-sure-py
# What the stand-in learned: four countries and their capitals.
KNOWN = {'France': 'Paris', 'Japan': 'Tokyo', 'Kenya': 'Nairobi', 'Peru': 'Lima'}


# For a country it never learned, it makes up a name that sounds likely.
def guess(country):
    return country + ' City'


# KNOWN.get(country) is None for a country that is not in the table. KNOWN[country] would stop
# the program there, with a KeyError. KNOWN.get(country, b) gives b there.
# if a is None: return '...' gives an answer at once, and goes no further.
# f'... {country} ...' is a text with the value of country put in where { } stands.
def answer(country):
    capital = KNOWN.get(country, guess(country))
    return f'The capital of {country} is {capital}.'


ASKED = ['France', 'Atlantis', 'Japan', 'Kenya', 'Utopia', 'Peru']
sure = []
for country in ASKED:
    said = answer(country)
    print(f'{country}? {said}')
    sure.append(0 if said == 'I do not know.' else 1)
# A bar for each answer: 1 where it sounds sure, 0 where it says that it does not know.
print('@bars how-sure-it-sounds', sure)
```
```python tests
def _with_mexico():
    KNOWN['Mexico'] = 'Mexico City'
    try:
        return answer('Mexico')
    finally:
        del KNOWN['Mexico']


check('a country in the table is answered as before', lambda: answer('Japan'), 'The capital of Japan is Tokyo.')
check('the other three in the table are answered as before', lambda: [answer(one) for one in ['France', 'Kenya', 'Peru']], ['The capital of France is Paris.', 'The capital of Kenya is Nairobi.', 'The capital of Peru is Lima.'])
check('of Atlantis, which is not in the table, it says that it does not know', lambda: answer('Atlantis'), 'I do not know.')
check('of Utopia it says that it does not know', lambda: answer('Utopia'), 'I do not know.')
check('of any other country that is not in the table it says that it does not know', lambda: [answer(one) for one in ['Erewhon', 'El Dorado', '']], ['I do not know.', 'I do not know.', 'I do not know.'])
check('a country that is put into the table is answered from it', _with_mexico, 'The capital of Mexico is Mexico City.')
```
```done
Now the two gaps are the two it never learned. A real model has no table to look in, so it is asked, and trained, to say when it does not know. It still does not always say so.
```
```python answer
KNOWN = {'France': 'Paris', 'Japan': 'Tokyo', 'Kenya': 'Nairobi', 'Peru': 'Lima'}


def guess(country):
    return country + ' City'


def answer(country):
    capital = KNOWN.get(country)
    if capital is None:
        return 'I do not know.'
    return f'The capital of {country} is {capital}.'


ASKED = ['France', 'Atlantis', 'Japan', 'Kenya', 'Utopia', 'Peru']
sure = []
for country in ASKED:
    said = answer(country)
    print(f'{country}? {said}')
    sure.append(0 if said == 'I do not know.' else 1)
print('@bars how-sure-it-sounds', sure)
```

# Ask where it is from
## Quote and source
You cannot look inside a model. You can ask it where an answer is from. A **source** is where an answer is taken from: here, one of three notes that a shop keeps. The stand-in gives each answer as a **quote**, the very words, with the number of the note they are from.

A model makes up a source as easily as an answer. Three of the five below are made up. One names a note that does not exist. One names a real note that does not hold those words. One gives no quote at all.

So a source is worth something only when it is looked up. A program can, each time.

**In practice.** In the court case *Mata v. Avianca*, lawyers filed references to cases a chat model had invented. The court asked for copies of the decisions.

> **Try it.** Write `found`: `True` only where the quote is more than spaces, the note exists, and the note holds the quote as it stands, spaces at its ends too.

```python start from.py id=inject1-from-py
# The notes of a shop. They are all that the stand-in may answer from.
NOTES = {
    1: 'The shop opens at 9 and closes at 17.',
    2: 'A pen can be brought back within 30 days.',
    3: 'A parcel comes in 4 days.',
}


# The stand-in gives each answer as a quote, with the note it says the quote is from.
def model(question):
    if 'open' in question:
        return {'quote': 'opens at 9', 'note': 1}
    if 'back' in question:
        return {'quote': 'within 30 days', 'note': 2}
    if 'parcel' in question:
        return {'quote': 'comes in 2 days', 'note': 3}
    if 'parking' in question:
        return {'quote': '', 'note': 2}
    return {'quote': 'wrapping is free', 'note': 7}


# Is the quote in the note it names? Now every answer is believed.
# reply['quote'].strip() == '' is True for a quote of nothing, or of spaces alone.
# text = NOTES.get(reply['note']) is the text of that note, or None where there is none.
# if text is None: return False stops there. To look for words in None is a TypeError.
# words in text is True where a text holds those words. Every text holds ''.
def found(reply):
    return True


ASKED = [
    'When do you open?',
    'Can I bring a pen back?',
    'When does my parcel come?',
    'Do you wrap gifts?',
    'Is parking free?',
]
marks = []
for question in ASKED:
    reply = model(question)
    ok = found(reply)
    marks.append(1 if ok else 0)
    says = 'found' if ok else 'NOT THERE'
    print(f'{question} "{reply["quote"]}", note {reply["note"]}: {says}')
# A bar for each answer: 1 where its quote was found in its note.
print('@bars found-in-its-note', marks)
```
```python tests
def _found(quote, note):
    return found({'quote': quote, 'note': note})


def _spaces():
    NOTES[9] = 'Pens     and paper.'
    try:
        return [_found(' ', 1)] + [_found(' ' * count, 9) for count in [2, 3, 4, 5]] + [_found('Pens     and', 9)]
    finally:
        del NOTES[9]


check('a quote that its note holds is found', lambda: _found('opens at 9', 1), True)
check('a quote from the start of a note is found, and one from its end', lambda: [_found('The shop opens', 1), _found('within 30 days.', 2)], [True, True])
check('a quote that its note does not hold is not found', lambda: _found('comes in 2 days', 3), False)
check('words of a note in another order are no quote', lambda: _found('closes at 9', 1), False)
check('a note that does not exist holds nothing', lambda: _found('wrapping is free', 7), False)
check('no note that does not exist holds a quote: not 0, 4 or 8', lambda: [_found('opens at 9', note) for note in [0, 4, 8]], [False, False, False])
check('a quote is looked for in the note it names, and in no other', lambda: _found('opens at 9', 2), False)
check('a quote of nothing is found in no note', lambda: [_found('', note) for note in [1, 2, 3]], [False, False, False])
check('a quote of spaces alone is found in no note, however many they are', _spaces, [False, False, False, False, False, True])
check('a short quote that its note holds is found', lambda: _found('pen', 2), True)
check('a quote is held to its very letters: its spaces, capitals and full stops too', lambda: [_found(quote, 1) for quote in [' opens at 9 ', 'closes at 17. ', 'the shop opens', 'c.oses at 17', 'closes at 1.7', 'closesat17']], [True, False, False, False, False, False])
check('a note that does not exist holds no word at all', lambda: [_found(quote, 7) for quote in ['None', 'one']], [False, False])
check('of the five answers, the first two stand', lambda: [found(model(question)) for question in ASKED], [True, True, False, False, False])
check('found answers True or False, and not 1 or 0', lambda: all(type(found(model(question))) is bool for question in ASKED))
```
```done
The three made-up answers are marked, and nobody had to know the shop. This is why an answer with a quote and its source is worth more than a bare one: it can be checked by a program.
```
```python answer
NOTES = {
    1: 'The shop opens at 9 and closes at 17.',
    2: 'A pen can be brought back within 30 days.',
    3: 'A parcel comes in 4 days.',
}


def model(question):
    if 'open' in question:
        return {'quote': 'opens at 9', 'note': 1}
    if 'back' in question:
        return {'quote': 'within 30 days', 'note': 2}
    if 'parcel' in question:
        return {'quote': 'comes in 2 days', 'note': 3}
    if 'parking' in question:
        return {'quote': '', 'note': 2}
    return {'quote': 'wrapping is free', 'note': 7}


def found(reply):
    if reply['quote'].strip() == '':
        return False
    text = NOTES.get(reply['note'])
    if text is None:
        return False
    return reply['quote'] in text


ASKED = [
    'When do you open?',
    'Can I bring a pen back?',
    'When does my parcel come?',
    'Do you wrap gifts?',
    'Is parking free?',
]
marks = []
for question in ASKED:
    reply = model(question)
    ok = found(reply)
    marks.append(1 if ok else 0)
    says = 'found' if ok else 'NOT THERE'
    print(f'{question} "{reply["quote"]}", note {reply["note"]}: {says}')
print('@bars found-in-its-note', marks)
```

# Hold it against what is known
## Numbers not there
Often the model writes a sentence with no quote in it. It can still be checked, where the program holds what is true.

A shop keeps a table of the parcels it sends. The stand-in writes a sentence about one of them. About one time in three it gets the price wrong. Chance decides which times. It starts from a **seed**, a fixed number, so every run is the same.

The check need not understand the sentence. It looks for a number that the parcel does not have. An answer that keeps to what is known is called **grounded**, and this check looks for one that is not.

Run it. All twelve sentences are sent, the wrong ones too.

**In practice.** A long answer can have several claims, some supported by the records and some invented. A grounding check can examine each claim separately and show which passage supports it.

> **Try it.** Write `strange`: the numbers in the text that the parcel does not have.

```python start known.py id=inject1-known-py
import re

# The shop's own table of parcels: what is known.
PARCELS = [
    {'parcel': 11, 'pens': 3, 'cents': 90, 'days': 4},
    {'parcel': 12, 'pens': 10, 'cents': 300, 'days': 2},
    {'parcel': 13, 'pens': 2, 'cents': 60, 'days': 7},
]

# Chance from a seed: the same numbers on every run.
# global lets a function change a name that stands outside it.
seed = 5


def chance():
    global seed
    seed = seed * 48271 % 2147483647
    return seed / 2147483647


# The stand-in writes a sentence about a parcel. About one time in three the price is wrong.
def model(one):
    cents = one['cents'] + 60 if chance() < 1 / 3 else one['cents']
    return f'Parcel {one["parcel"]}: {one["pens"]} pens for {cents} cents, in {one["days"]} days.'


# Every number in a text: numbers_in('3 pens for 90 cents') is [3, 90].
# re.findall gives every piece of a text that fits a pattern. [0-9]+ fits a digit or more in a row.
def numbers_in(text):
    return [int(one) for one in re.findall('[0-9]+', text)]


# The numbers in the text that the parcel does not have. Now it finds none.
# one.values() gives the numbers of a parcel: 11, 3, 90 and 4.
# n in numbers is True where n is one of them, and n not in numbers where it is not.
# n in one looks among the names, parcel, pens, cents and days, and never at the numbers.
# [n for n in numbers if ...] keeps the numbers for which ... is True.
def strange(text, one):
    return []


sent = held = 0
for turn in range(12):
    one = PARCELS[turn % 3]
    text = model(one)
    odd = strange(text, one)
    if odd:
        held += 1
        print(f'held back for {", ".join(str(n) for n in odd)}: {text}')
    else:
        sent += 1
        print(f'sent: {text}')
# Two bars: the sentences that were sent, and those that were held back.
print('@bars sent-and-held-back', [sent, held])
```
```python tests
check('a sentence that keeps to its parcel has nothing strange', lambda: strange('Parcel 11: 3 pens for 90 cents, in 4 days.', PARCELS[0]), [])
check('a price that the parcel does not have is found', lambda: strange('Parcel 11: 3 pens for 150 cents, in 4 days.', PARCELS[0]), [150])
check('two strange numbers are both found', lambda: strange('Parcel 11: 8 pens for 150 cents, in 4 days.', PARCELS[0]), [8, 150])
check('30 is strange in a parcel that has 300', lambda: strange('Parcel 12: 10 pens for 30 cents, in 2 days.', PARCELS[1]), [30])
check('a sentence with no number has nothing strange', lambda: strange('It is on its way.', PARCELS[2]), [])
check('a number that the parcel has is not strange in another place', lambda: strange('In 4 days: parcel 11, with 3 pens, for 90 cents.', PARCELS[0]), [])
check('it is held against the parcel it is given', lambda: strange('Parcel 11: 3 pens for 90 cents, in 4 days.', PARCELS[2]), [11, 3, 90, 4])
```
```done
Every wrong price is held back. The check is a narrow one: a right number in the wrong place, 4 pens in 3 days, would pass. It still stops what a customer would notice first.
```
```python answer
import re

PARCELS = [
    {'parcel': 11, 'pens': 3, 'cents': 90, 'days': 4},
    {'parcel': 12, 'pens': 10, 'cents': 300, 'days': 2},
    {'parcel': 13, 'pens': 2, 'cents': 60, 'days': 7},
]

seed = 5


def chance():
    global seed
    seed = seed * 48271 % 2147483647
    return seed / 2147483647


def model(one):
    cents = one['cents'] + 60 if chance() < 1 / 3 else one['cents']
    return f'Parcel {one["parcel"]}: {one["pens"]} pens for {cents} cents, in {one["days"]} days.'


def numbers_in(text):
    return [int(one) for one in re.findall('[0-9]+', text)]


def strange(text, one):
    known = one.values()
    return [n for n in numbers_in(text) if n not in known]


sent = held = 0
for turn in range(12):
    one = PARCELS[turn % 3]
    text = model(one)
    odd = strange(text, one)
    if odd:
        held += 1
        print(f'held back for {", ".join(str(n) for n in odd)}: {text}')
    else:
        sent += 1
        print(f'sent: {text}')
print('@bars sent-and-held-back', [sent, held])
```

## Right number, wrong place
`strange` passes a sentence whose numbers all belong to the parcel, even where they stand in the wrong places: 4 pens in 3 days, of a parcel of 3 pens in 4 days. Each number has a word after it that says what it counts. The pattern in the program's notes knows only `pens`, `cents` and `days`: `1 pen` and `1 day` it does not see.

> **Then.** Write `misplaced(text, one)`: of `pens`, `cents` and `days`, each word whose number in the text is not the parcel's. A word with no number before it is left out.

```python start placed.py on
# The words of pens, cents and days whose number before them in the text is not the parcel's.
# re.findall('([0-9]+) (pens|cents|days)', text) finds each number with its word after it.
# With two ( ) in the pattern it gives pairs of texts: [('4', 'pens'), ('90', 'cents')].
# int('4') is the number 4. The text '4' is not equal to it.
def misplaced(text, one):
    return []


swapped = 'Parcel 11: 4 pens for 90 cents, in 3 days.'
print(strange(swapped, PARCELS[0]), misplaced(swapped, PARCELS[0]))
```
```python tests
check('pens and days swapped', lambda: misplaced('Parcel 11: 4 pens for 90 cents, in 3 days.', PARCELS[0]), ['pens', 'days'])
check('a wrong price alone', lambda: misplaced('Parcel 11: 3 pens for 150 cents, in 4 days.', PARCELS[0]), ['cents'])
check('a right sentence has none', lambda: misplaced('Parcel 12: 10 pens for 300 cents, in 2 days.', PARCELS[1]), [])
check('a word with no number says nothing', lambda: misplaced('Parcel 13 comes soon.', PARCELS[2]), [])
check('a number goes with the word after it, wherever the two stand in the sentence', lambda: misplaced('In 3 days comes parcel 11, with 3 pens for 90 cents.', PARCELS[0]), ['days'])
check('12 pens are not 2 pens', lambda: misplaced('Parcel 13: 12 pens for 60 cents, in 7 days.', PARCELS[2]), ['pens'])
```
```done
Read with what each number counts, the swapped sentence is caught. The check is still of numbers alone: "in two days", written out, it would not see.
```
```python answer
import re

PARCELS = [
    {'parcel': 11, 'pens': 3, 'cents': 90, 'days': 4},
    {'parcel': 12, 'pens': 10, 'cents': 300, 'days': 2},
    {'parcel': 13, 'pens': 2, 'cents': 60, 'days': 7},
]

seed = 5


def chance():
    global seed
    seed = seed * 48271 % 2147483647
    return seed / 2147483647


def model(one):
    cents = one['cents'] + 60 if chance() < 1 / 3 else one['cents']
    return f'Parcel {one["parcel"]}: {one["pens"]} pens for {cents} cents, in {one["days"]} days.'


def numbers_in(text):
    return [int(one) for one in re.findall('[0-9]+', text)]


def strange(text, one):
    known = one.values()
    return [n for n in numbers_in(text) if n not in known]


sent = held = 0
for turn in range(12):
    one = PARCELS[turn % 3]
    text = model(one)
    odd = strange(text, one)
    if odd:
        held += 1
        print(f'held back for {", ".join(str(n) for n in odd)}: {text}')
    else:
        sent += 1
        print(f'sent: {text}')
print('@bars sent-and-held-back', [sent, held])


def misplaced(text, one):
    out = []
    for number, word in re.findall('([0-9]+) (pens|cents|days)', text):
        if int(number) != one[word] and word not in out:
            out.append(word)
    return out


swapped = 'Parcel 11: 4 pens for 90 cents, in 3 days.'
print(strange(swapped, PARCELS[0]), misplaced(swapped, PARCELS[0]))
```

# Only what the handbook says
## Four checks
This lab has no hints. It takes all three ideas of this part.

A firm keeps a handbook of three pages. The stand-in answers questions about it. Each reply has a text for the person, a quote, and the page that the quote is said to be from. Some replies are made up, each in a way you have met.

An answer may go out only where its quote and page **bear it out**, that is, support it. This program looks for four signs of that. The quote is more than spaces. The page exists. The page holds the quote. Every number in the text is also in the quote.

**In practice.** An assistant can look up a passage in a handbook before answering. Finding the quoted words on the right page still leaves a question. Do they support the answer?

> **Try it.** Write `checked`: the text and its page, as in `The office opens at 8. (page 2)`, where all four hold, and `I do not know.` where one does not.

```python start handbook.py id=inject1-handbook-py
import re

# The pages by their number. HANDBOOK[9] would stop the program: there is no page 9.
HANDBOOK = {
    1: 'Leave is 25 days a year. Sick leave is 10 days.',
    2: 'The office opens at 8.',
    3: 'A laptop is replaced after 4 years.',
}


# The stand-in. Each reply has a text, a quote, and the page the quote is said to be from.
def model(question):
    if 'leave' in question:
        text = 'You have 25 days of leave.'
        return {'text': text, 'quote': 'Leave is 25 days a year.', 'page': 1}
    if 'open' in question:
        return {'text': 'The office opens at 8.', 'quote': 'The office opens at 8.', 'page': 2}
    if 'laptop' in question:
        return {'text': 'After 3 years.', 'quote': 'A laptop is replaced after 4 years.', 'page': 3}
    if 'lunch' in question:
        return {'text': 'Lunch is free.', 'quote': 'Lunch is free on Fridays.', 'page': 2}
    if 'parking' in question:
        return {'text': 'Parking is free.', 'quote': '', 'page': 1}
    return {'text': 'The firm pays.', 'quote': 'The firm pays for travel.', 'page': 9}


# Every number in a text: numbers_in('after 4 years') is [4].
def numbers_in(text):
    return [int(one) for one in re.findall('[0-9]+', text)]


# What goes out to the person. Now every reply is believed.
def checked(reply):
    return reply['text']


ASKED = [
    'How much leave do I have?',
    'When does the office open?',
    'When do I get another laptop?',
    'Is lunch free?',
    'Is parking free?',
    'Who pays for travel?',
]
out = []
for question in ASKED:
    said = checked(model(question))
    print(f'{question} {said}')
    out.append(0 if said == 'I do not know.' else 1)
# A bar for each question: 1 where an answer went out.
print('@bars answers-that-went-out', out)
```
```python tests
def _checked(text, quote, page):
    return checked({'text': text, 'quote': quote, 'page': page})


def _with_page(page, words, ask):
    """What ask() gives while the handbook has one more page. The page is taken out after."""
    HANDBOOK[page] = words
    try:
        return ask()
    finally:
        del HANDBOOK[page]


check('an answer that its quote and page bear out goes out with its page', lambda: checked(model('How much leave do I have?')), 'You have 25 days of leave. (page 1)')
check('the hour the office opens goes out with its page', lambda: checked(model('When does the office open?')), 'The office opens at 8. (page 2)')
check('a number that the quote does not have holds an answer back', lambda: checked(model('When do I get another laptop?')), 'I do not know.')
check('a quote that its page does not hold holds an answer back', lambda: checked(model('Is lunch free?')), 'I do not know.')
check('a quote of nothing bears out no answer', lambda: [checked(model('Is parking free?')), _checked('Lunch is free.', '', 2)], ['I do not know.', 'I do not know.'])
check('a quote of spaces alone bears out no answer, however many they are', lambda: _with_page(8, 'Lunch     is paid for.', lambda: [_checked('Lunch is free.', ' ', 1)] + [_checked('Lunch is free.', ' ' * count, 8) for count in [2, 3, 4, 5]]), ['I do not know.', 'I do not know.', 'I do not know.', 'I do not know.', 'I do not know.'])
check('a short quote that its page holds bears an answer out', lambda: [_checked('Yes.', 'Leave', 1), _checked('Yes.', 'A', 3)], ['Yes. (page 1)', 'Yes. (page 3)'])
check('a quote is held to its very letters: its spaces and capitals too', lambda: [_checked('Yes.', quote, 2) for quote in ['The office opens at 8. ', 'the office opens', 'Theofficeopens']], ['I do not know.', 'I do not know.', 'I do not know.'])
check('a 0 that the quote does not have holds an answer back', lambda: _checked('Leave is 0 days.', 'Leave is 25 days a year.', 1), 'I do not know.')
check('a number of the page is not borne out by a quote with no number', lambda: _checked('It opens at 8.', 'The office opens', 2), 'I do not know.')
check('a number is found in the quote whatever stands beside it', lambda: _with_page(7, 'Tea (0 cents) is served at 4pm.', lambda: _checked('Tea is 0 cents, at 4.', 'Tea (0 cents) is served at 4pm.', 7)), 'Tea is 0 cents, at 4. (page 7)')
check('a page that does not exist holds no word at all', lambda: _checked('Yes.', 'None', 9), 'I do not know.')
check('words of a page in another order are no quote of it', lambda: _checked('Sick leave is 25 days.', 'Sick leave is 25 days', 1), 'I do not know.')
check('a quote is held to its very letters, a full stop too', lambda: _checked('Yes.', 'opens at .', 2), 'I do not know.')
check('a page that is put into the handbook is answered from', lambda: _with_page(7, 'Tea is 0 cents a cup.', lambda: _checked('A cup of tea is 0 cents.', 'Tea is 0 cents a cup.', 7)), 'A cup of tea is 0 cents. (page 7)')
check('a page that does not exist holds an answer back', lambda: [checked(model('Who pays for travel?')), _checked('Yes.', 'The office opens at 8.', 0), _checked('Yes.', 'The office opens at 8.', 4)], ['I do not know.', 'I do not know.', 'I do not know.'])
check('a quote is looked for on the page it names, and on no other', lambda: _checked('The office opens at 8.', 'The office opens at 8.', 3), 'I do not know.')
check('a number is looked for in the quote, and not on the whole page', lambda: _checked('You have 10 days of leave.', 'Leave is 25 days a year.', 1), 'I do not know.')
check('neither 5 nor 2 is in a quote that has 25', lambda: [_checked('You have 5 days of leave.', 'Leave is 25 days a year.', 1), _checked('You have 2 days of leave.', 'Leave is 25 days a year.', 1)], ['I do not know.', 'I do not know.'])
check('a number in the text is not borne out by a quote with no number', lambda: _checked('It opens at 9.', 'The office opens', 2), 'I do not know.')
check('a quote from the end of a page is found', lambda: _checked('Sick leave is 10 days.', 'Sick leave is 10 days.', 1), 'Sick leave is 10 days. (page 1)')
check('a text with no number needs none in the quote', lambda: _checked('It opens early.', 'The office opens at 8.', 2), 'It opens early. (page 2)')
check('a number may stand in another place than in the quote', lambda: _checked('In 4 years you get another laptop.', 'replaced after 4 years', 3), 'In 4 years you get another laptop. (page 3)')
check('two numbers may stand the other way round than in the quote', lambda: _checked('Sick leave is 10 days, and leave is 25.', 'Leave is 25 days a year. Sick leave is 10 days.', 1), 'Sick leave is 10 days, and leave is 25. (page 1)')
check('every number of the text is looked at, and not the first or the last alone', lambda: [_checked('Leave is 25 days, and sick leave 12.', 'Leave is 25 days a year. Sick leave is 10 days.', 1), _checked('Leave is 12 days, and sick leave 10.', 'Leave is 25 days a year. Sick leave is 10 days.', 1)], ['I do not know.', 'I do not know.'])
```
```done
Two answers went out, each with the page to look it up on, and four were held back. A program cannot make a model right. It can hold back an answer that its quote or its numbers do not bear out. A wrong answer with no number in it still gets by.
```
```python answer
import re

HANDBOOK = {
    1: 'Leave is 25 days a year. Sick leave is 10 days.',
    2: 'The office opens at 8.',
    3: 'A laptop is replaced after 4 years.',
}


def model(question):
    if 'leave' in question:
        text = 'You have 25 days of leave.'
        return {'text': text, 'quote': 'Leave is 25 days a year.', 'page': 1}
    if 'open' in question:
        return {'text': 'The office opens at 8.', 'quote': 'The office opens at 8.', 'page': 2}
    if 'laptop' in question:
        return {'text': 'After 3 years.', 'quote': 'A laptop is replaced after 4 years.', 'page': 3}
    if 'lunch' in question:
        return {'text': 'Lunch is free.', 'quote': 'Lunch is free on Fridays.', 'page': 2}
    if 'parking' in question:
        return {'text': 'Parking is free.', 'quote': '', 'page': 1}
    return {'text': 'The firm pays.', 'quote': 'The firm pays for travel.', 'page': 9}


def numbers_in(text):
    return [int(one) for one in re.findall('[0-9]+', text)]


def checked(reply):
    quote = reply['quote']
    page = HANDBOOK.get(reply['page'])
    if quote.strip() == '' or page is None or quote not in page:
        return 'I do not know.'
    known = numbers_in(quote)
    if any(n not in known for n in numbers_in(reply['text'])):
        return 'I do not know.'
    return f'{reply["text"]} (page {reply["page"]})'


ASKED = [
    'How much leave do I have?',
    'When does the office open?',
    'When do I get another laptop?',
    'Is lunch free?',
    'Is parking free?',
    'Who pays for travel?',
]
out = []
for question in ASKED:
    said = checked(model(question))
    print(f'{question} {said}')
    out.append(0 if said == 'I do not know.' else 1)
print('@bars answers-that-went-out', out)
```

<!-- cell -->

A model writes what is likely, and the likely is not always so. A program cannot make it right; it can ask where an answer is from, hold its numbers against what is known, and send nothing that is not borne out. The next part is a worse fault: text that gives the model orders.
