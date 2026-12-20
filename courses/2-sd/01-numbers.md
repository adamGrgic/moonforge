workspace: systems | System Design
project: sd1 | 1 · Numbers first

# How long things take
To design a system you need a feeling for how long things take. Nobody can feel nanoseconds, so stretch them: let one step of the processor last **one second**.

| What | Really | Stretched |
|---|---|---|
| near memory | 1 ns | 1 second |
| main memory | 100 ns | 2 minutes |
| a fast disk | 100 µs | a day |
| within a data centre | 500 µs | 6 days |
| across an ocean | 150 ms | 5 years |

So a program that asks across the ocean a hundred times, one after another, is slow whatever else you do.

> **Try it.** Write `takes(steps)`: the milliseconds a request takes, where each step is `(what, how often)`. Then bring the page below under 200 ms by asking the database once, not 50 times.

```python start takes.py
NS = {'memory': 100, 'disk': 100_000, 'data centre': 500_000, 'ocean': 150_000_000}

PAGE = [('ocean', 1), ('data centre', 1), ('ocean', 50), ('memory', 1000)]


def takes(steps):
    return 0.0


print(round(takes(PAGE), 1), 'ms')
```
```python tests
check('once over the ocean', lambda: takes([('ocean', 1)]), 150.0)
check('a thousand looks into memory', lambda: takes([('memory', 1000)]), 0.1)
check('the page', lambda: takes(PAGE) < 200)
check('it still asks over the ocean once for the person', lambda: PAGE[0], ('ocean', 1))
```
```done
Fewer trips beat faster machines. It is the first thing to look for.
```
```python answer
NS = {'memory': 100, 'disk': 100_000, 'data centre': 500_000, 'ocean': 150_000_000}

PAGE = [('ocean', 1), ('data centre', 1), ('data centre', 1), ('memory', 1000)]


def takes(steps):
    return sum(NS[what] * times for what, times in steps) / 1e6
```

# On the back of an envelope
"Ten million people use it every day." What does that need? Work it out roughly, before you draw a single box.

- A day has 86,400 seconds. Call it **100,000**.
- 10 million people × 20 requests = 200 million a day = **2,000 a second**.
- They do not come evenly. Take **three times** that for the busiest hour.
- 2 million new photos a day × 1 MB = 2 TB a day, 700 TB a year, and three copies of each.

Right within a factor of two is enough. It tells you whether this is one machine or a thousand.

> **Try it.** Write `busiest(people, each)`, requests a second, and `year(things_a_day, size_mb, copies)`, in TB, with 365 days and 1,000,000 MB to the TB.

```python start envelope.py
DAY = 100_000


def busiest(people, each):
    return 0


def year(things_a_day, size_mb, copies=3):
    return 0


print(busiest(10_000_000, 20), 'requests a second')
print(year(2_000_000, 1), 'TB a year')
```
```python tests
check('ten million people', lambda: busiest(10_000_000, 20), 6000.0)
check('photos', lambda: year(2_000_000, 1), 2190.0)
check('messages of 200 bytes, one copy', lambda: round(year(100_000_000, 0.0002, 1), 1), 7.3)
```
```done
Six thousand a second needs a few machines. Two thousand TB a year needs a plan.
```
```python answer
DAY = 100_000


def busiest(people, each):
    return people * each / DAY * 3


def year(things_a_day, size_mb, copies=3):
    return things_a_day * 365 * size_mb * copies / 1_000_000
```

# The slow ones count
"On average it takes 50 ms." That may hide that one in a hundred waits for 2 seconds. So look at **percentiles**. p50 is what half of all stay under. p99 is what 99 in a hundred stay under.

It gets worse. A page that asks 100 services has to wait for the **slowest**. If each is slow once in a hundred times, then 63 of 100 pages are slow.

> **Try it.** Write `percentile(times, p)`: sort, and take the place `ceil(p / 100 · n) - 1`. And `page_slow(share, asks)`: how often at least one of them is slow.

```python start tail.py
import math
import random

random.seed(1)
times = [random.gauss(40, 8) for _ in range(980)] + [random.uniform(800, 2500) for _ in range(20)]


def percentile(times, p):
    return 0.0


def page_slow(share, asks):
    return 0.0


print('mean', round(sum(times) / len(times)))
for p in (50, 90, 95, 98, 99):
    print('@line ms', p, percentile(times, p))
for asks in range(0, 201, 10):
    print('@line slow-pages', asks, page_slow(0.01, asks))
```
```python tests
check('p50 of four', lambda: percentile([4, 1, 3, 2], 50), 2)
check('p99 of a hundred', lambda: percentile(list(range(1, 101)), 99), 99)
check('p100', lambda: percentile([5, 9, 7], 100), 9)
check('a page that asks 100', lambda: round(page_slow(0.01, 100), 3), 0.634)
```
```done
Those who wait longest are often your best customers: they have the most data.
```
```python answer
import math


def percentile(times, p):
    return sorted(times)[math.ceil(p / 100 * len(times)) - 1]


def page_slow(share, asks):
    return 1 - (1 - share) ** asks
```

# Why queues explode
A server takes 10 ms for a request, so it can do 100 a second. At 50 a second all is well. At 90? Still 10 to spare. And yet people wait **ten times** as long.

Requests do not come evenly. Two arrive together, and one waits. The busier the server, the fewer gaps there are to catch up in. On the whole:

`time = service / (1 - how busy)`

At 50% twice the service time, at 90% ten times, at 99% a hundred times.

> **Try it.** Write `law(service, busy)`. Then write the one line of the simulation: when does a request begin, if the server may still be at work?

```python start queue.py
import random


def law(service, busy):
    return service


def simulate(service, busy, n=40_000):
    random.seed(1)
    now = free = total = 0.0
    for _ in range(n):
        now += random.expovariate(busy / service)      # the next one arrives
        begins = now                                   # or later...
        free = begins + random.expovariate(1 / service)
        total += free - now
    return total / n


for percent in range(10, 96, 5):
    print('@line ms/law', percent, law(10, percent / 100))
    print('@line ms/simulated', percent, simulate(10, percent / 100, 8000))
```
```python tests
check('half busy', lambda: law(10, 0.5), 20.0)
check('nine tenths', lambda: round(law(10, 0.9), 6), 100.0)
check('the simulation agrees at half', lambda: 17 < simulate(10, 0.5) < 23)
check('and at eight tenths', lambda: 40 < simulate(10, 0.8) < 60)
```
```done
So machines are planned to be 60 to 70% busy. The rest is not waste: it is what keeps the wait short.
```
```python answer
import random


def law(service, busy):
    return service / (1 - busy)


def simulate(service, busy, n=40_000):
    random.seed(1)
    now = free = total = 0.0
    for _ in range(n):
        now += random.expovariate(busy / service)
        begins = max(now, free)
        free = begins + random.expovariate(1 / service)
        total += free - now
    return total / n
```
