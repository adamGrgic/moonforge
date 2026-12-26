import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Bench } from '../bench.ts';
import { keptIn } from '../places.ts';
import type { Came } from '../program.ts';
import { Measuring } from './measuring.ts';
import { stepName } from './says.ts';
import { JUDGE, READ, READINGS, SORTED, works } from './small.ts';
import { toMeasure } from './stand.ts';

const came = (output: string): Came => ({ exit: 0, output, errors: '' }) as Came;
const right = (result: unknown) => came(`@ok one\n@result ${JSON.stringify(result)}\n`);

/** A hall with both lessons done and nothing measured, and a runner that answers what `send` says. */
function hands(send: (code: string) => Came, { yes = true } = {}) {
  const all = works();
  all.finishes(READ, null);
  all.finishes(JUDGE, null);
  const held: boolean[] = [];
  const asked: string[] = [];
  const sent: string[] = [];
  const benchFor = (part: string) => {
    const bench = new Bench(keptIn(all.kept, part), part);
    [bench.factory, bench.roles] = [all.on.factory, all.on.roles];
    bench.programs.runner = {
      ready: () => Promise.resolve(true),
      ask: (what) => (asked.push(what), Promise.resolve(yes)),
      send: ({ code }) => (sent.push(code), Promise.resolve({ run: { outcome: send(code) } })),
    };
    return bench;
  };
  const measuring = new Measuring({ now: all.now, named: stepName, benchFor, hold: (on) => held.push(on) });
  return { ...all, measuring, held, asked, sent };
}

test('Measure again runs the check of each such lesson in turn, and one new shift begins after the last', async () => {
  const results = [READINGS, SORTED];
  const { measuring, now, held, sent } = hands(() => right(results.shift()));
  assert.deepEqual(toMeasure(now()!).map((one) => one.step), ['orders.read', 'inspect.judge']);
  const names: string[] = [];
  measuring.listen(() => names.push(measuring.busy ? `${measuring.busy.name}, ${measuring.busy.at} of ${measuring.busy.of}` : 'none'));
  await measuring.all();
  assert.equal(sent.length, 2);
  assert.deepEqual(names, ['Order reading, 1 of 2', 'Fault finding, 2 of 2', 'none']);
  assert.deepEqual(held, [true, false], 'the shift is let go of once');
  assert.deepEqual([toMeasure(now()!), now()!.results, measuring.said], [[], { 'orders.read': READINGS, 'inspect.judge': SORTED }, []]);
});

test('one that does not come right is said, with why, and the next is measured all the same', async () => {
  const { measuring, sent, held } = hands(() => came('@no The rule calls too many\n'));
  await measuring.all();
  assert.equal(sent.length, 2);
  assert.match(measuring.said[0]!, /^Order reading was not measured\. The rule calls too many\. Open its lesson, and check it there\.$/);
  assert.equal(measuring.said.length, 2);
  assert.deepEqual(held, [true, false]);
});

test('where whoever is here says no to running programs, nothing is run and nobody is asked a second time', async () => {
  const { measuring, sent, asked, held } = hands(() => right(SORTED), { yes: false });
  await measuring.all();
  assert.deepEqual([sent.length, asked.length, held], [0, 1, [true, false]]);
  assert.deepEqual(measuring.said, ['Order reading was not measured. It was not run.']);
});

test('with nothing to measure again it does nothing, and a second press while it goes on does nothing either', async () => {
  const all = hands(() => right(SORTED));
  const [one, two] = [all.measuring.all(), all.measuring.all()];
  await Promise.all([one, two]);
  assert.equal(all.sent.length, 2);
  const { measuring, held } = (() => {
    const has = works();
    const held: boolean[] = [];
    return { held, measuring: new Measuring({ now: has.now, named: stepName, benchFor: () => assert.fail('no bench is asked for'), hold: (on) => held.push(on) }) };
  })();
  await measuring.all();
  assert.deepEqual(held, []);
});
