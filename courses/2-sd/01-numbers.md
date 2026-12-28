workspace: systems | System design
project: sd1 | 1 · Numbers first

# How long things take
## Trips add up
To design a system you need a feeling for how long things take. Nobody can feel nanoseconds, so stretch them: let one step of the processor last **one second**. A thousand nanoseconds (ns) are one microsecond (µs), a thousand of those one millisecond (ms), and a thousand of those one second.

| What | Really | Stretched |
|---|---|---|
| near memory | 1 ns | 1 second |
| main memory | 100 ns | 2 minutes |
| a fast disk | 100 µs | a day |
| within a data centre | 500 µs | 6 days |
| across an ocean | 150 ms | 5 years |

So a program that asks across the ocean a hundred times, one after another, is slow whatever else you do.

**In practice.** A program that fetches a list, then asks the database again for each thing on it, has the N+1 query problem. It is easy to miss: on the programmer's own machine the database is near and the list is short.

> **Try it.** Write `takes(steps)`: the milliseconds a request takes, where each step is `(what, how often)`. Then bring the page below under 200 ms. Its 50 trips over the ocean are to the database: ask it once, not 50 times, and from a server beside it, so that only the person's own trip crosses the ocean.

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
check('the page takes under 200 ms', lambda: takes(PAGE) < 200)
check('it still asks over the ocean once for the person', lambda: ('ocean', 1) in PAGE)
check('and it still asks the database, over there', lambda: any(what == 'data centre' and times > 0 for what, times in PAGE))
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
```python answer the-ocean-not-first
NS = {'memory': 100, 'disk': 100_000, 'data centre': 500_000, 'ocean': 150_000_000}

PAGE = [('data centre', 1), ('ocean', 1), ('memory', 1000)]


def takes(steps):
    return sum(NS[what] * times for what, times in steps) / 1e6
```

## At the same time
Steps that do not wait for each other can be sent at once. Then a group of them takes as long as its slowest, not as long as all of them together.

The page asks over the ocean for the person, then once of the data centre for each of two things, which need not wait for each other. How long, sent at once? Decide, then run.

> **Then.** Write `at_once(groups)`: groups one after another; the steps of a group at the same time, so a group takes its slowest step.

```python start parallel.py on
def at_once(groups):
    """Milliseconds for groups done in turn, the steps of each group all at once."""
    return 0.0


GROUPS = [[('ocean', 1)], [('data centre', 1), ('data centre', 1)], [('memory', 1000)]]
print(round(at_once(GROUPS), 1), 'ms')
```
```python tests
check('one group of one', lambda: at_once([[('ocean', 1)]]), 150.0)
check('two at once take as long as one', lambda: at_once([[('ocean', 1), ('ocean', 1)]]), 150.0)
check('groups in turn add up', lambda: at_once([[('ocean', 1)], [('data centre', 1), ('disk', 1)]]), 150.5)
check('a step done three times, beside a short one', lambda: at_once([[('data centre', 3), ('disk', 1)]]), 1.5)
check('nothing takes nothing', lambda: at_once([]), 0.0)
```
```done
Two trips across the data centre at once cost one. Sending what does not depend on each other together is the second thing to look for, after asking less often.
```
```python answer
NS = {'memory': 100, 'disk': 100_000, 'data centre': 500_000, 'ocean': 150_000_000}

PAGE = [('ocean', 1), ('data centre', 1), ('data centre', 1), ('memory', 1000)]


def takes(steps):
    return sum(NS[what] * times for what, times in steps) / 1e6

def at_once(groups):
    return sum(max(takes([step]) for step in group) for group in groups if group)


GROUPS = [[('ocean', 1)], [('data centre', 1), ('data centre', 1)], [('memory', 1000)]]
print(round(at_once(GROUPS), 1), 'ms')
```

# On the back of an envelope
## Rough sums
"Ten million people use it every day." What does that need? Work it out roughly, before you draw a single box.

- A day has 86,400 seconds. Call it **100,000**.
- 10 million people × 20 requests = 200 million a day = **2,000 a second**.
- They do not come evenly. Take **three times** that for the busiest hour.
- A **megabyte** (MB) is a million bytes, and a **terabyte** (TB) a million MB. 2 million new photos a day × 1 MB = 2 TB a day, 700 TB a year, and three copies of each.

Right within a factor of two is enough. It tells you whether this is one machine or a thousand.

**In practice.** A rough calculation from a few quantities you can estimate is called a Fermi estimate. If the measured result is ten times as large, go back and check the assumptions and the measurement.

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

## How many machines
Requests a second are only half the sum. A machine serves some number a second, and is kept well short of full, for the reason "Why queues explode" will show.

> **Then.** Write `machines(rate, each, busy)`: how many machines serve `rate` requests a second, where each serves `each`, kept no busier than `busy`. Round up.

```python start machines.py on
import math


def machines(rate, each, busy=0.65):
    """Machines for rate requests a second, each serving `each` a second at most `busy` full."""
    return 1


print(machines(busiest(10_000_000, 20), 1_000), 'machines')
```
```python tests
check('six thousand a second, a thousand each, two thirds full', lambda: machines(6000, 1000), 10)
check('full to the brim', lambda: machines(6000, 1000, 1), 6)
check('a little over is one more', lambda: machines(1001, 1000, 1), 2)
check('a hundred a second, and one is enough', lambda: machines(100, 1000), 1)
```
```done
Ten machines, where six would be full. The four more are not waste: they keep the wait short, and leave room for one to fail.
```
```python answer
DAY = 100_000


def busiest(people, each):
    return people * each / DAY * 3


def year(things_a_day, size_mb, copies=3):
    return things_a_day * 365 * size_mb * copies / 1_000_000

import math


def machines(rate, each, busy=0.65):
    return math.ceil(rate / (each * busy))


print(machines(busiest(10_000_000, 20), 1_000), 'machines')
```

# The slow ones count
## The slowest
"On average it takes 50 ms." That may hide that one in a hundred waits for 2 seconds. So look at **percentiles**. p50 is what half of all stay under. p99 is what 99 in a hundred stay under.

It gets worse. A page that asks 100 services has to wait for the **slowest**. If each is slow once in a hundred times, then 63 of 100 pages are slow.

**In practice.** A service can promise that 99 in 100 requests finish within a certain time. This is a service level objective. To find p99 across several servers, combine their measurements before finding the percentile.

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
check('p50 of five', lambda: percentile([50, 10, 40, 20, 30], 50), 30)
check('p99 of a hundred', lambda: percentile(list(range(1, 101)), 99), 99)
check('p100', lambda: percentile([5, 9, 7], 100), 9)
check('p50 of a thousand', lambda: percentile(list(range(1, 1001)), 50), 500)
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

<!-- cell -->

A page that asks many servers waits for the slowest of them. With one answer in a hundred slow, worked out by `page_slow`:

| Servers asked | Pages that wait for a slow one |
|---:|---:|
| 1 | 0.010 |
| 10 | 0.096 |
| 50 | 0.395 |
| 100 | 0.634 |

So of pages that ask 100 servers, most wait for a slow answer. That is why the 99th percentile, not the mean, is what is promised.

# Why queues explode
## Busy, and waiting
A server takes 10 ms for a request, so it can do 100 a second. At 50 a second all is well. At 90? Still 10 to spare. And yet a request takes **five times** as long as at 50.

Requests do not come evenly. Two arrive together, and one waits. The busier the server, the fewer gaps there are to catch up in. On the whole:

`time = service / (1 - how busy)`

At 50% twice the service time, at 90% ten times, at 99% a hundred times.

```sim
// One server and requests that come at random. Each step is a tenth of a second.
// Below about two thirds busy the queue stays short; near full, it grows and stays long.
simContract(
  {
    model: {
      meta: {
        params: [{ name: 'busy', kind: 'number', default: 0.6, range: [0.1, 0.98], says: 'How much of its time the server is at work' }],
        measures: [{ name: 'waiting' }],
      },
      init: (params, seed) => ({ busy: params.busy, waiting: 0, left: 0, random: seed, past: [] }),
      step(state) {
        let { waiting, left, random } = state;
        for (let tick = 0; tick < 10; tick += 1) {
          const [r, next] = drawn(random);
          random = next;
          if (r < state.busy / 10) waiting += 1;
          if (left > 0) left -= 1;
          if (left === 0 && waiting > 0) {
            const [s, after] = drawn(random);
            random = after;
            waiting -= 1;
            left = Math.max(1, Math.round(-Math.log(1 - s) * 10));
          }
        }
        const past = state.past.concat([waiting]).slice(-120);
        return { ...state, waiting, left, random, past };
      },
      measures: (state) => ({ waiting: state.waiting }),
    },
    stage: {
      kind: '2d',
      draw(c, state, view) {
        const most = Math.max(10, ...state.past);
        const floor = view.height - 30;
        const wide = (view.width - 40) / 120;
        c.fillStyle = view.look.inks[2];
        state.past.forEach((count, at) => {
          const tall = ((floor - 40) * count) / most;
          c.fillRect(20 + at * wide, floor - tall, Math.max(1, wide - 1), tall);
        });
        c.fillStyle = view.look.dim;
        c.font = '14px sans-serif';
        c.fillText(`requests waiting, over time (up to ${most})`, 20, 24);
      },
      says: (state) => `${state.waiting} requests are waiting.`,
    },
  },
  { title: 'A queue at one server', steps: 400, rate: 20 },
);
```

**In practice.** Many banks and airports have one line for all their counters. With a line for each, one counter can stand idle while people wait at the next. The study of such lines is called queueing theory, and it holds for servers too.

> **Try it.** Write `law(service, busy)`. Then write the one line of the simulation: when does a request begin, if the server may still be at work?

```python start queue.py
import random


def law(service, busy):
    return 0  # placeholder: replace this line


def simulate(service, busy, n=40_000):
    random.seed(1)
    now = free = total = 0.0
    # random.expovariate(1 / t) draws a time by chance: now short, now long, and t on average
    for _ in range(n):
        now += random.expovariate(busy / service)      # the next one arrives
        begins = now                                   # placeholder: replace this line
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
check('the simulation agrees at half: between 17 and 23 ms', lambda: 17 < simulate(10, 0.5) < 23)
check('and at eight tenths: between 40 and 60 ms', lambda: 40 < simulate(10, 0.8) < 60)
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
