import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hallModel, SHIFT } from './model.ts';
import type { Result } from './results.ts';
import type { Made } from './shift.ts';
import { AGAIN, areaSaid, BOTH, cameTo, charted, HALLS, LATER, machineSaid, newsOf, order1Said, ownersSaid, placedSaid, rowsOf, shiftSaid, signsSaid, underTitle, whose } from './says.ts';
import { CAR, COUNTS, JUDGE, OTHER, READ, READINGS, ROLES, SORTED, works } from './small.ts';
import { lessonFor } from './stand.ts';

const made = (results: Record<string, Result | null>): Made => ({ seed: 1, params: {}, lit: Object.keys(results), results: Object.fromEntries(Object.entries(results).filter((one): one is [string, Result] => one[1] !== null)), of: 'x' });
const modelOf = ({ lit, results }: Made) => hallModel(CAR, ROLES, lit, results);
const NONE = made({});

test('under a lesson’s title it says which step of which machine it is, by the factory’s own names', () => {
  const now = works().now()!;
  assert.equal(underTitle(now, 'inspect.judge'), 'In the hall: Fault finding, of the Quality gate');
  assert.equal(underTitle(now, 'orders.read'), 'In the hall: Order reading, of the Order office');
});

test('under a right answer stand the counts of the check just made, and whose they are', () => {
  const { now, finishes } = works();
  finishes(JUDGE, SORTED);
  assert.deepEqual(placedSaid(now()!, lessonFor(now()!, 'inspect.judge')!), {
    says: 'Fault finding is in place. On cars it had not seen, it missed 12 of 100 faulty ones, and called 31 of 300 good ones.',
    by: 'These counts are your code’s, on what the lesson’s stand-in read.',
  });
  finishes(READ, READINGS, 'agent');
  const said = placedSaid(now()!, lessonFor(now()!, 'orders.read')!)!;
  assert.equal(said.says, 'Order reading is in place. Of 400, it read 40 as another option, and 36 as a word that is no option. They cost 38,400 tokens.');
  assert.match(said.by!, /It was checked by your agent\.$/);
});

test('a step that counts names its measure, one that kept no result says nothing more than its cell does, and one of a lesson half done is not in place', () => {
  const { now, finishes } = works([JUDGE, COUNTS]);
  finishes(COUNTS, null);
  assert.deepEqual(placedSaid(now()!, lessonFor(now()!, 'inspect.known')!), { says: 'Cars of known answer is in place. The hall counts cars with a fault.', by: null });
  assert.equal(placedSaid(now()!, lessonFor(now()!, 'inspect.judge')!)!.says, 'Fault finding is in place once every step of this lesson is right.');
  finishes(JUDGE, null);
  assert.equal(placedSaid(now()!, lessonFor(now()!, 'inspect.judge')!), null);
});

test('what a new answer changed is said with both ways to misread, now and before, and not by their sum alone', () => {
  const [news, ...rest] = newsOf(works().now()!, made({ 'orders.read': OTHER }), made({ 'orders.read': READINGS }));
  assert.deepEqual(rest, []);
  assert.equal(OTHER.wrong + OTHER.unlisted, READINGS.wrong + READINGS.unlisted);
  assert.equal(news!.head, 'Order reading was measured again.');
  assert.match(news!.now!, /it read 25 as another option, and 51 as a word that is no option/);
  assert.match(news!.before!, /it read 40 as another option, and 36 as a word that is no option/);
});

test('somebody who has just answered is told what in the hall is another because of it, and what is not built yet', () => {
  const { now, finishes } = works();
  finishes(JUDGE, SORTED);
  const [news] = newsOf(now()!, made({ 'inspect.judge': SORTED }), NONE);
  assert.deepEqual([news!.head, news!.before], ['Fault finding is new in this shift.', null]);
  assert.equal(news!.does, 'A car your rule calls gets a mark at the Quality gate. It leaves all the same: nothing is held back until Holding back is built.');
  assert.match(news!.by!, /your code’s/);
  const [read] = newsOf(now()!, made({ 'orders.read': READINGS }), NONE);
  assert.match(read!.does, /^Your reader reads each work order as it comes in, and no longer a person, who takes 4 minutes for one: that is a figure of the hall\./);
});

test('a step to be measured again says so, and what it came to before, and a shift like the last has nothing new', () => {
  const now = works().now()!;
  const [news] = newsOf(now, made({ 'orders.read': null }), made({ 'orders.read': READINGS }));
  assert.deepEqual([news!.head, news!.now], ['Order reading is to be measured again.', null]);
  assert.match(news!.before!, /it read 40/);
  assert.deepEqual(newsOf(now, made({ 'orders.read': READINGS }), made({ 'orders.read': READINGS })), []);
});

test('every measure says whose it is, in this shift and where it was another’s in the last', () => {
  const now = works().now()!;
  const [mine, last] = [made({ 'orders.read': READINGS }), NONE];
  const [model, lastModel] = [modelOf(mine), modelOf(last)];
  const at = { made: 3, 'orders waiting': 0, 'orders asked about': 0, 'tokens read': 960, 'cars called': 0, 'held back': 0 };
  const rows = rowsOf(now, mine, model, at, { made: last, model: lastModel, ended: { ...at, made: 119, 'tokens read': 0 } });
  assert.ok(rows.every((one) => one.whose.length > 0));
  const row = (name: string) => rows.find((one) => one.name === name)!;
  assert.deepEqual([row('made').now, row('made').last, row('made').whose], [3, 119, 'Your code and the hall’s figures. In the last shift, the hall’s figures']);
  assert.equal(row('cars called').whose, HALLS);
  assert.deepEqual([row('cars with a fault').now, row('faults that left').last], [null, null], 'what nobody has lit is not known');
  assert.deepEqual(rowsOf(now, mine, model, at, null).map((one) => one.last), rows.map(() => undefined));
  const judge = made({ 'inspect.judge': SORTED });
  assert.deepEqual(['cars called', 'held back', 'made', 'cars with a fault'].map((name) => whose(now, name, judge)), [BOTH, HALLS, HALLS, HALLS]);
  assert.equal(whose(now, 'made', made({ 'orders.read': null })), HALLS, 'one that waits to be measured does nothing');
});

test('beside the floor stands what the last shift and this one came to: what is made, what waits, and whatever else the lesson changed', () => {
  const now = works().now()!;
  const endOf = (of: Made) => {
    const model = modelOf(of);
    let state = model.init({ 'orders an hour': 60, 'fault rate': 0.1, product: 'Hatchback' }, 1);
    for (let n = 0; n < SHIFT; n += 1) state = model.step(state);
    return { made: of, model, ended: model.measures(state) };
  };
  const came = (mine: ReturnType<typeof endOf>, last: ReturnType<typeof endOf> | null) => cameTo(now, mine.made, mine.model, mine.ended, last);
  const [nothing, one, two] = [endOf(NONE), endOf(made({ 'orders.read': READINGS })), endOf(made({ 'orders.read': READINGS, 'inspect.judge': SORTED }))];
  const figures = (all: ReturnType<typeof came>) => all.map(({ name, last, now: is }) => [name, last, is]);
  assert.deepEqual(figures(came(one, nothing)), [['cars made', 119, 476], ['orders waiting', 360, 0], ['tokens read', 0, one.ended['tokens read']]]);
  assert.deepEqual(figures(came(two, one)), [['cars made', 476, 476], ['orders waiting', 0, 0], ['cars called', 0, two.ended['cars called']]]);
  assert.ok(Number(two.ended['cars called']) > 0);
  assert.deepEqual(figures(came(nothing, null)), [['cars made', undefined, 119], ['orders waiting', undefined, 360]]);
  assert.equal(came(one, nothing)[0]!.whose, 'Your code and the hall’s figures. In the last shift, the hall’s figures', 'and each says whose it is');
});

test('a machine shows each of its steps with its lesson, how it stands and what it came to', () => {
  const { now, writes, finishes } = works([JUDGE, COUNTS]);
  finishes(JUDGE, SORTED);
  const gate = machineSaid(now()!, 'inspect');
  assert.deepEqual(gate.map((one) => [one.name, one.how, one.stands, one.lesson?.file ?? null]), [
    ['Cars of known answer', 'dark', 'Not built yet', 'me-known'],
    ['Count of misses', 'later', LATER, null],
    ['Fault finding', 'lit', 'In place', 'me-judge'],
    ['Holding back', 'later', LATER, null],
  ]);
  assert.match(gate[2]!.came!, /it missed 12 of 100/);
  writes(JUDGE, 'a = 2');
  assert.deepEqual([machineSaid(now()!, 'inspect')[2]!.stands, machineSaid(now()!, 'inspect')[2]!.came], [AGAIN, null]);
  assert.ok(machineSaid(now()!, 'arm').every((one) => one.stands === LATER));
  assert.equal(areaSaid(now()!, 'inspect'), 'The Quality gate looks over every car before it leaves.');
  assert.match(areaSaid(now()!, 'arm'), /^The Windscreen robot learns .+\. Comes in a later version: it is only an outline here\.$/);
});

test('order 1 lies unread on the desk until the lesson that reads it is done, and says who would read it and what does', () => {
  const { now } = works();
  const one = order1Said(now()!)!;
  assert.equal(one.head, 'Work order 1, on the desk of the Order office');
  assert.ok(one.words.length > 10);
  assert.deepEqual(one.says, ['Nobody has read it yet. A person takes four minutes. Your first lesson reads it.']);
  assert.equal(one.lesson.step, 'orders.read');
  const alone = { ...now()!, lessons: now()!.lessons.filter((each) => each.step !== 'orders.read') };
  assert.equal(order1Said(alone), null, 'with no lesson that reads orders there is none on the desk');
});

test('after the lesson the same order is told as what happened in the lesson, and never as what became of it in the shift', () => {
  const { now, writes, finishes } = works();
  const before = order1Said(now()!)!;
  finishes(READ, { ...READINGS, first: { colour: 'Purple', trim: 'Purple', roof: 'Purple' } });
  const { words, says } = order1Said(now()!)!;
  assert.equal(words, before.words);
  assert.match(says[0]!, /^In your lesson, your reader read its \w+ as Purple, where .+ was ordered/);
  assert.match(says[1]!, /none of them is this one\.$/);
  assert.doesNotMatch(says.join(' '), /painted/);
  writes(READ, 'a = 2');
  assert.deepEqual(order1Said(now()!)!.says, ['Your reader is to be measured again. Then this says how it read it.']);
});

test('a minute is said in words, with how many your reader misread in either way, and names no order', () => {
  const now = works().now()!;
  const mine = made({ 'orders.read': READINGS, 'inspect.judge': SORTED });
  const model = modelOf(mine);
  let state = model.init({ 'orders an hour': 120, 'fault rate': 0.1, product: 'Van' }, 1);
  const said = new Set<string>();
  for (let n = 0; n < SHIFT; n += 1) {
    state = model.step(state);
    said.add(shiftSaid(now, mine, state));
  }
  const all = [...said];
  assert.equal(all.length, SHIFT);
  assert.ok(all.some((one) => /: 1 your reader read as another option than was ordered, and 0 as a word that is no option\./.test(one)));
  assert.ok(all.some((one) => /Your rule called 1 at the gate\./.test(one)));
  assert.ok(all.every((one) => !/order \d/.test(one)));
  const empty = modelOf(NONE);
  assert.doesNotMatch(shiftSaid(now, NONE, empty.step(empty.init({ 'orders an hour': 120, 'fault rate': 0.1, product: 'Van' }, 1))), /your reader|Your rule/);
});

test('the signs are told with whose doing each is, and only those there can be in the shift', () => {
  const now = works().now()!;
  const signs = (results: Record<string, Result | null>) => signsSaid(now, made(results)).map((one) => one.sign);
  assert.deepEqual(signs({}), []);
  assert.deepEqual(signs({ 'orders.read': READINGS }), ['wrong', 'unlisted']);
  assert.deepEqual(signs({ 'inspect.judge': SORTED, 'orders.read': null }), ['called']);
  assert.deepEqual(signs({ 'inspect.known': null, 'inspect.score': null }), ['left']);
  assert.ok(signsSaid(now, made({ 'orders.read': READINGS, 'inspect.judge': SORTED })).every((one) => /^Your /.test(one.says)));
});

test('every line of the chart is said to be somebody’s', () => {
  const now = works().now()!;
  const mine = made({ 'orders.read': READINGS });
  const names = charted(modelOf(mine));
  assert.ok(names.includes('made') && !names.includes('tokens read'));
  const said = ownersSaid(now, mine, names);
  assert.equal(said.length, 2);
  for (const name of names) assert.equal(said.filter((one) => one.includes(name)).length, 1, name);
});

test('the hall says nothing of a real factory, and names none', () => {
  const source = readFileSync(new URL('./says.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /Hatchback|Estate|Quality gate|Order office/, 'the names come from the file');
});
