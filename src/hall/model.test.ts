import assert from 'node:assert/strict';
import { test } from 'node:test';
import { begin, modelProblems, paramsOf, replays, stepped } from '../../../moonglass/src/core/simulation.ts';
import type { SimParams } from '../../../moonglass/src/core/simulation.ts';
import type { HallFile, Roles } from './file.ts';
import { hallProblems } from './file.ts';
import type { HallModel, Order, Shift } from './model.ts';
import { FIGURES, hallModel, SHIFT } from './model.ts';
import type { Readings, Result, Sorting } from './results.ts';

/** The two roles of the first lessons, as the package has them, and one that is only an outline. */
const ROLES: Roles = {
  roles: 1,
  orders: {
    is: 'Reads every order.',
    steps: {
      read: { is: 'What a stand-in reads.', does: 'reads', gives: 'readings' },
      check: { is: 'A reading that names no option goes to a person.', does: 'asks', needs: ['read'], gives: 'sorting' },
      unsure: { is: 'A reading it is unsure of goes to a person.', does: 'asks', needs: ['read'], gives: 'sorting' },
      sheet: { is: 'What the line is sent, held to the order.', does: 'counts', needs: ['read'], lights: ['orders misread'] },
    },
  },
  inspect: {
    is: 'Looks over every product.',
    steps: {
      known: { is: 'Products whose answer is known.', does: 'counts', lights: ['with a fault'] },
      score: { is: 'Both ways to be wrong, counted.', does: 'counts', needs: ['known'], lights: ['faults that left', 'good ones held back'] },
      judge: { is: 'Your rule for calling a fault.', does: 'calls', gives: 'sorting' },
      gate: { is: 'What is called is held back.', does: 'holds', needs: ['judge'], gives: 'sorting' },
    },
  },
  assistant: { is: 'Answers questions.', steps: { tools: { is: 'Tools it may use.' } } },
};
const area = (name: string, steps: Record<string, string>) => ({ name, does: 'does its part', shape: 'desk' as const, tint: 'blue' as const, steps });
const FILE: HallFile = {
  hall: 1,
  name: 'A car factory',
  makes: 'cars',
  says: 'Steel comes in at one end and cars leave at the other.',
  words: { product: 'car', products: 'cars', order: 'work order', orders: 'work orders', fault: 'fault', faults: 'faults', worker: 'line worker', workers: 'line workers' },
  materials: [{ id: 'steel', name: 'Steel coil', mark: 'ring', tint: 'grey' }],
  line: ['Stamping press', 'Body welding', 'Paint shop', 'Final assembly'].map((name, i) => ({ id: `s${i}`, name, does: 'does its part', shape: 'press', tint: 'red' })),
  products: [
    { id: 'estate', name: 'Estate', mark: 'square', tint: 'teal', options: { colour: ['White', 'Green'] } },
    { id: 'van', name: 'Van', mark: 'bar', tint: 'orange', options: { roof: ['Low', 'High'] } },
  ],
  faults: ['A scratch in the paint', 'A badge missing'],
  ordinary: ['Dust on the roof', 'A paper tag on the mirror'],
  areas: {
    orders: area('Order office', { read: 'Order reading', check: 'Catalogue check', unsure: 'Questions to a person', sheet: 'Build sheet count' }),
    inspect: area('Quality gate', { known: 'Cars of known answer', score: 'Count of misses', judge: 'Fault finding', gate: 'Holding back' }),
    assistant: area('Floor assistant', { tools: 'Looking things up' }),
  },
};

const sorting = (missed: number, stopped: number, bad = 100, good = 300): Sorting => ({ bad, missed, good, stopped });
const readings = (wrong: number, unlisted: number): Readings => ({ orders: 400, wrong, unlisted, tokens: 38400, first: { colour: 'Green' } });
const COUNTS = ['orders.sheet', 'inspect.known', 'inspect.score'];
const RESULTS: Record<string, Result> = {
  'orders.read': readings(40, 36),
  'orders.check': sorting(9, 12, 36, 324),
  'orders.unsure': sorting(10, 15, 40, 324),
  'inspect.judge': sorting(12, 31),
  'inspect.gate': sorting(5, 150),
};
const STEPS = [...COUNTS, ...Object.keys(RESULTS)];

type Told = Record<string, Result | true>;
/** A hall with these steps built, each with its result, or `true` for one that counts. */
const hall = (built: Told, file = FILE): HallModel => hallModel(file, ROLES, Object.keys(built), Object.fromEntries(Object.entries(built).filter((one): one is [string, Result] => one[1] !== true)));
const withSteps = (ids: readonly string[]): Told => Object.fromEntries(ids.map((id) => [id, RESULTS[id] ?? true]));
const COUNTED: Told = withSteps(COUNTS);

/** The parameters of a shift, those that are not given as they are at first. */
const given = (model: HallModel, params: SimParams = {}): SimParams => {
  const { params: all, problems } = paramsOf(model.meta, params);
  assert.deepEqual(problems, []);
  return all;
};
const played = (model: HallModel, seed: number, params: SimParams = {}, minutes = SHIFT): Shift => {
  let state = model.init(given(model, params), seed);
  for (let n = 0; n < minutes; n += 1) state = model.step(state);
  return state;
};
const ended = (model: HallModel, seed: number, params: SimParams = {}, minutes = SHIFT) => model.measures(played(model, seed, params, minutes)) as Record<string, number>;
/** Every order that came in during a shift: what came to the gate, and what is on the line or waits as it ends. */
const cameIn = (model: HallModel, seed: number, params: SimParams = {}): Order[] => {
  const all: Order[] = [];
  let state = model.init(given(model, params), seed);
  for (let n = 0; n < SHIFT; n += 1) all.push(...(state = model.step(state)).gate);
  return [...all, ...state.line, ...state.desk];
};
const near = (value: number, wanted: number, by: number, what: string) => assert.ok(Math.abs(value - wanted) <= by, `${what}: ${value}, and about ${wanted} was wanted`);
const seeds = (many: number) => Array.from({ length: many }, (_, i) => i + 1);
const mean = (many: number, of: (seed: number) => number) => seeds(many).reduce((sum, seed) => sum + of(seed), 0) / many;
/** A shift with none of these measures, to hold it to another with fewer. */
const only = (all: Record<string, number>, names: readonly string[]) => Object.fromEntries(names.map((name) => [name, all[name]]));
const ALWAYS = ['made', 'work orders waiting', 'work orders asked about', 'tokens read', 'cars called', 'held back'];

test('the factory file of these tests is right', () => {
  assert.deepEqual(hallProblems(JSON.stringify(FILE), ROLES), []);
});

test('a hall keeps to the contract for a whole shift, with nothing built, with each step alone and with them all', () => {
  for (const ids of [[], ...STEPS.map((id) => [id]), STEPS]) {
    const model = hall(withSteps(ids));
    assert.deepEqual(modelProblems(model, SHIFT, 3), [], ids.join(', '));
    assert.ok(replays(model, given(model), 3, SHIFT));
  }
});

test('a step changes nothing of the state it was given, and one past the end of the shift gives it back as it is', () => {
  const model = hall(withSteps(STEPS));
  const state = played(model, 1, {}, 200);
  const before = JSON.stringify(state);
  model.step(state);
  assert.equal(JSON.stringify(state), before);
  const end = played(model, 1);
  assert.equal(end.minute, SHIFT);
  assert.equal(model.step(end), end);
  assert.equal(stepped(model, begin(model, given(model), 1), SHIFT + 20).state.minute, SHIFT);
});

test('every order that has come in is waiting, on the line or made, at every minute', () => {
  for (const ids of [[], STEPS]) {
    const model = hall(withSteps(ids));
    for (const hourly of [10, 60, 70, 120]) {
      let state = model.init(given(model, { 'work orders an hour': hourly }), 5);
      for (let n = 0; n < SHIFT; n += 1) {
        state = model.step(state);
        assert.equal(state.came, state.desk.length + state.line.length + state.counts.made);
        assert.ok(state.line.every((one) => one.minutes < FILE.line.length * FIGURES.station));
      }
      assert.equal(state.came, hourly * 8);
    }
  }
});

// ——— Each step alone, against the page's table ———

test('with nothing built a person reads an order in four minutes and misreads none, everything leaves, and no count is known', () => {
  const model = hall({});
  const end = played(model, 1);
  // The last four orders read are not all through the four stations yet.
  assert.equal(end.counts.made + end.line.length, 120);
  assert.equal(end.desk.length, 360);
  assert.equal(end.counts.misread, 0);
  assert.equal(end.counts.faultsLeft, end.counts.faulty);
  assert.ok(end.counts.faulty > 0);
  assert.deepEqual(Object.keys(model.measures(end)), ALWAYS);
  assert.deepEqual(model.meta.measures.map((one) => one.name), ALWAYS);
  assert.deepEqual(model.notKnown, [
    { name: 'work orders misread', step: 'orders.sheet' },
    { name: 'cars with a fault', step: 'inspect.known' },
    { name: 'faults that left', step: 'inspect.score' },
    { name: 'good ones held back', step: 'inspect.score' },
  ]);
});

test('read alone has orders read as they come, as many misread as the reader misread, at what each cost to read', () => {
  const model = hall({ 'orders.read': readings(40, 36) });
  const end = ended(model, 1);
  assert.deepEqual([end['work orders waiting'], end['work orders asked about'], end['tokens read']], [0, 0, 480 * 96]);
  near(mean(200, (seed) => played(model, seed).counts.misread), (480 * 76) / 400, 3, 'work orders misread');
  assert.ok(!('work orders misread' in end), 'and that count is not known until it is lit');
});

test('check, unsure and gate alone change nothing, and nor do check and unsure beside a person who reads', () => {
  const bare = ended(hall({}), 1);
  for (const ids of [['orders.check'], ['orders.unsure'], ['orders.check', 'orders.unsure'], ['inspect.gate']]) assert.deepEqual(ended(hall(withSteps(ids)), 1), bare, ids.join(', '));
});

test('sheet alone counts the orders misread, and that is none while a person reads', () => {
  assert.equal(ended(hall({ 'orders.sheet': true }), 1)['work orders misread'], 0);
});

test('known alone counts the cars with a fault, and score alone can count nothing, which no step still to be built will count', () => {
  const known = hall({ 'inspect.known': true });
  const end = played(known, 1);
  assert.equal(known.measures(end)['cars with a fault'], end.counts.faulty);
  assert.ok(!('faults that left' in known.measures(end)));
  const score = hall({ 'inspect.score': true });
  assert.deepEqual(Object.keys(ended(score, 1)), ALWAYS);
  assert.deepEqual(score.notKnown.filter((one) => one.step === null).map((one) => one.name), ['faults that left', 'good ones held back']);
});

test('judge alone calls cars, and each leaves all the same', () => {
  const model = hall({ ...COUNTED, 'inspect.judge': sorting(12, 31) });
  const end = ended(model, 1);
  assert.ok(end['cars called']! > 0);
  assert.equal(end['held back'], 0);
  assert.equal(end['faults that left'], end['cars with a fault']);
});

// ——— Beside what it needs ———

test('check beside read sends to a person the readings that name no option, as often as it caught them, and the good ones it stopped', () => {
  const read = readings(40, 36);
  const all = hall({ 'orders.read': read, 'orders.check': sorting(0, 0, 36, 324) });
  for (const one of cameIn(all, 1)) assert.equal(one.asked, one.reading === 'unlisted');
  const some = cameIn(hall({ 'orders.read': read, 'orders.check': sorting(18, 81, 36, 324) }), 1, { 'work orders an hour': 120 });
  assert.ok(some.every((one) => one.reading !== 'wrong' || !one.asked), 'a reading of another option passes it');
  const asked = (seed: number) => played(hall({ 'orders.read': read, 'orders.check': sorting(18, 81, 36, 324) }), seed).counts.asked;
  near(mean(200, asked), 480 * (0.09 * 0.5 + 0.81 * 0.25), 3, 'work orders asked about');
});

test('unsure beside read asks of the readings of another option as often as it did, of the right ones it asked about for nothing, and of no others', () => {
  const read = readings(40, 36);
  for (const one of cameIn(hall({ 'orders.read': read, 'orders.unsure': sorting(0, 0, 40, 324) }), 1)) assert.equal(one.asked, one.reading === 'wrong');
  const model = hall({ 'orders.read': read, 'orders.unsure': sorting(10, 81, 40, 324) });
  assert.ok(cameIn(model, 1).every((one) => one.reading !== 'unlisted' || !one.asked));
  near(mean(200, (seed) => played(model, seed).counts.asked), 480 * (0.1 * 0.75 + 0.81 * 0.25), 3, 'work orders asked about');
});

test('sheet beside read counts the misread orders that the line was sent, so what a person put right is none of them', () => {
  const read = { ...COUNTED, 'orders.read': readings(40, 36) };
  const right = { 'orders.check': sorting(0, 0, 36, 324), 'orders.unsure': sorting(0, 0, 40, 324) };
  assert.ok(ended(hall(read), 1)['work orders misread']! > 0);
  assert.equal(ended(hall({ ...read, ...right }), 1)['work orders misread'], 0);
});

test('one person is just full once one order in ten is asked about', () => {
  // At 60 an hour one in ten is a question every ten minutes, and each takes ten. Here it is one in twenty, and then one in five.
  const waiting = (unlisted: number) => mean(100, (seed) => played(hall({ 'orders.read': readings(0, unlisted), 'orders.check': sorting(0, 0, unlisted, 400 - unlisted) }), seed).desk.length);
  assert.ok(waiting(20) < 2);
  assert.ok(waiting(80) > 40);
});

test('gate beside judge holds only what was called, as often as it did, and what is held does not leave', () => {
  const model = hall({ ...COUNTED, 'inspect.judge': sorting(12, 31), 'inspect.gate': sorting(5, 150) });
  const all = cameIn(model, 1);
  assert.ok(all.every((one) => !one.held || one.called));
  const end = ended(model, 1);
  assert.equal(end['held back'], end['cars with a fault']! - end['faults that left']! + end['good ones held back']!);
  const everything = ended(hall({ ...COUNTED, 'inspect.judge': sorting(0, 300), 'inspect.gate': sorting(0, 300) }), 1);
  assert.deepEqual([everything['held back'], everything['faults that left']], [everything.made, 0]);
  const nothing = ended(hall({ ...COUNTED, 'inspect.judge': sorting(100, 0), 'inspect.gate': sorting(100, 0) }), 1);
  assert.deepEqual([nothing['cars called'], nothing['held back']], [0, 0]);
});

// ——— In any order, and nothing for another ———

test('whichever steps are built, a step that counts changes no other measure, and one without what it needs changes nothing', () => {
  const needs: Record<string, string> = { 'orders.check': 'orders.read', 'orders.unsure': 'orders.read', 'inspect.gate': 'inspect.judge' };
  for (let set = 0; set < 1 << STEPS.length; set += 1) {
    const ids = STEPS.filter((_, i) => set & (1 << i));
    const end = ended(hall(withSteps(ids)), 7);
    assert.deepEqual(ended(hall(withSteps([...ids].reverse())), 7), end, `${ids.join(', ')}: the order they were built in is nothing to the shift`);
    for (const id of ids) {
      const without = ended(hall(withSteps(ids.filter((one) => one !== id))), 7);
      if (COUNTS.includes(id)) assert.deepEqual(only(end, Object.keys(without)), without, `${id} among ${ids.join(', ')}`);
      else assert.deepEqual(Object.keys(end), Object.keys(without), `${id} lights no measure`);
      if (needs[id] && !ids.includes(needs[id])) assert.deepEqual(end, without, `${id} without ${needs[id]}`);
    }
  }
});

test('one seed gives the same cars with the same faults, whatever is built and whatever it came to', () => {
  const faults = new Map<number, boolean>();
  const others: Told[] = [{ 'orders.read': readings(200, 200) }, { 'orders.read': readings(0, 0), 'inspect.judge': sorting(100, 0) }];
  for (const built of [withSteps(STEPS), {}, ...STEPS.map((id) => withSteps([id])), ...others]) {
    for (const one of cameIn(hall(built), 11)) {
      assert.equal(one.faulty, faults.get(one.number) ?? one.faulty, `car ${one.number}`);
      faults.set(one.number, one.faulty);
    }
  }
  assert.ok(faults.size > 400);
});

test('a step that acts goes as if it were not built until it has a result, and a result does nothing until its step is lit', () => {
  const bare = ended(hall({}), 1);
  assert.deepEqual(ended(hallModel(FILE, ROLES, Object.keys(RESULTS), {}), 1), bare);
  assert.deepEqual(ended(hallModel(FILE, ROLES, [], RESULTS), 1), bare);
});

// ——— What a result is worth ———

/** Two whole numbers up to `most`, the first no larger. */
const pair = (most: number, random: () => number): [number, number] => {
  const [a, b] = [Math.floor(random() * (most + 1)), Math.floor(random() * (most + 1))];
  return a < b ? [a, b] : [b, a];
};
/** Chance for these tests alone, the same each time. */
const chance = () => {
  let at = 1;
  return () => (at = (at * 48271) % 2147483647) / 2147483647;
};

test('a judge or a gate that is no worse in either count never makes a worse shift, on any seed', () => {
  const random = chance();
  for (const seed of seeds(150)) {
    const [judged, called, let_, held] = [pair(100, random), pair(300, random), pair(100, random), pair(300, random)];
    // The better is counted on a set of another size at every second seed: what is held to is the share.
    const [bad, good] = seed % 2 ? [100, 300] : [200, 900];
    const of = (which: 0 | 1, step: 'judge' | 'gate') => {
      const [missed, stopped] = step === 'judge' ? [judged[which], called[which]] : [let_[which], held[which]];
      return which ? sorting(missed, stopped) : sorting((missed * bad) / 100, (stopped * good) / 300, bad, good);
    };
    const shift = (judge: 0 | 1, gate: 0 | 1) => ended(hall({ ...COUNTED, 'orders.read': readings(0, 0), 'inspect.judge': of(judge, 'judge'), 'inspect.gate': of(gate, 'gate') }), seed);
    const worst = shift(1, 1);
    for (const better of [shift(0, 1), shift(1, 0), shift(0, 0)]) {
      assert.equal(better.made, worst.made);
      assert.ok(better['faults that left']! <= worst['faults that left']!, `seed ${seed}`);
      assert.ok(better['good ones held back']! <= worst['good ones held back']!, `seed ${seed}`);
    }
  }
});

test('a reader, a check or a question rule that is no worse in either count sends the line no more misread orders, on any seed', () => {
  const random = chance();
  for (const seed of seeds(50)) {
    const [wrong, unlisted, passed, sent, through, forNothing] = [pair(200, random), pair(200, random), pair(100, random), pair(300, random), pair(100, random), pair(300, random)];
    const shift = (read: 0 | 1, check: 0 | 1, unsure: 0 | 1, ids: readonly string[]) => {
      const built: Told = { 'orders.read': readings(wrong[read], unlisted[read]), 'orders.check': sorting(passed[check], sent[check]), 'orders.unsure': sorting(through[unsure], forNothing[unsure]) };
      return played(hall(Object.fromEntries(Object.entries(built).filter(([id]) => ids.includes(id)))), seed).counts;
    };
    for (const ids of [['orders.read'], ['orders.read', 'orders.check'], ['orders.read', 'orders.unsure'], ['orders.read', 'orders.check', 'orders.unsure']]) {
      const worst = shift(1, 1, 1, ids);
      for (const better of [shift(0, 1, 1, ids), shift(1, 0, 1, ids), shift(1, 1, 0, ids), shift(0, 0, 0, ids)]) assert.ok(better.misread <= worst.misread, `seed ${seed}, ${ids.join(', ')}`);
    }
  }
});

test('a check that is no worse in either count asks a person about no more right readings, on any seed', () => {
  const random = chance();
  for (const seed of seeds(100)) {
    const [passed, sent] = [pair(100, random), pair(300, random)];
    const forNothing = (which: 0 | 1) =>
      new Set(cameIn(hall({ 'orders.read': readings(40, 36), 'orders.check': sorting(passed[which], sent[which]) }), seed).filter((one) => one.asked && one.reading === 'right').map((one) => one.number));
    const [better, worse] = [forNothing(0), forNothing(1)];
    assert.ok([...better].every((number) => worse.has(number)), `seed ${seed}`);
  }
});

const CAREFUL: Told = { ...COUNTED, 'orders.read': readings(0, 0), 'inspect.judge': sorting(10, 60), 'inspect.gate': sorting(5, 240) };
const EASY: Told = { ...COUNTED, 'orders.read': readings(0, 0), 'inspect.judge': sorting(30, 9), 'inspect.gate': sorting(10, 150) };

test('on every seed the careful answer lets no more faults leave than the easy-going one, and holds no fewer good ones', () => {
  for (const seed of seeds(200)) {
    const [careful, easy] = [ended(hall(CAREFUL), seed), ended(hall(EASY), seed)];
    assert.equal(careful['cars with a fault'], easy['cars with a fault']);
    assert.ok(careful['faults that left']! <= easy['faults that left']!, `seed ${seed}`);
    assert.ok(careful['good ones held back']! >= easy['good ones held back']!, `seed ${seed}`);
  }
});

test('over 200 seeds of 480 cars at the gate, about 7 faults leave the careful answer and 18 the easy-going one, and they hold about 69 and 6 good ones', (t) => {
  // At 120 an hour two cars come to the gate each minute, from the minute the first two are through the line.
  const minutes = 240 + FILE.line.length * FIGURES.station;
  for (const [answer, built, left, held] of [['careful', CAREFUL, 6.96, 69.12], ['easy-going', EASY, 17.76, 6.48]] as const) {
    const ends = seeds(200).map((seed) => ended(hall(built), seed, { 'work orders an hour': 120 }, minutes));
    assert.ok(ends.every((end) => end.made === 480));
    const over = (name: string) => ends.reduce((sum, end) => sum + end[name]!, 0) / ends.length;
    t.diagnostic(`${answer}: ${over('faults that left')} faults that left, ${over('good ones held back')} good ones held back`);
    near(over('faults that left'), left, 1, `faults that left, ${answer}`);
    near(over('good ones held back'), held, held > 60 ? 2 : 1, `good ones held back, ${answer}`);
  }
});

// ——— The hall's own, and the file's ———

test("the hall's own figures are the same whatever the learner's results are, and are in the factory's words", () => {
  const { own } = hall({});
  assert.deepEqual(hall(withSteps(STEPS)).own, own);
  assert.ok(own.includes('Each work order takes a person 4 minutes to read, and each question 10 minutes to answer.'));
  assert.ok(own.includes('Each car is at each station for 1 minute.'));
  assert.ok(own.includes("One work order in 4 is hard, as in the lessons' sets."));
});

test('the product is one of the file, its first at first, and changes no count', () => {
  const model = hall(withSteps(STEPS));
  const product = model.meta.params.find((one) => one.name === 'product')!;
  assert.deepEqual([product.kind, product.default, product.options], ['choice', 'Estate', ['Estate', 'Van']]);
  assert.equal(played(model, 1, { product: 'Van' }).product, 'Van');
  assert.deepEqual(ended(model, 1, { product: 'Van' }), ended(model, 1));
});

test('in another factory only the names change', () => {
  const pipes: HallFile = { ...FILE, words: { ...FILE.words, product: 'pipe', products: 'pipes', order: 'job ticket', orders: 'job tickets' } };
  const [cars, others] = [hall(withSteps(STEPS)), hall(withSteps(STEPS), pipes)];
  const renamed = (name: string) => name.replace('cars', 'pipes').replace('work orders', 'job tickets');
  assert.deepEqual(others.meta.measures.map((one) => one.name), cars.meta.measures.map((one) => renamed(one.name)));
  assert.deepEqual(others.meta.measures.map((one) => one.name).filter((one) => one.startsWith('job tickets')), ['job tickets waiting', 'job tickets asked about', 'job tickets misread']);
  assert.deepEqual(others.meta.params.map((one) => one.name), ['job tickets an hour', 'fault rate', 'product']);
  assert.ok(!others.own.some((one) => /orders/.test(one)));
  assert.deepEqual(Object.values(ended(others, 1)), Object.values(ended(cars, 1)));
});
