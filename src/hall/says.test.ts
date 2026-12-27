import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { movingOf } from './draw.ts';
import type { HallFile } from './file.ts';
import { hallProblems } from './file.ts';
import { layHall } from './lay.ts';
import { hallModel, SHIFT } from './model.ts';
import type { Result } from './results.ts';
import type { Made } from './shift.ts';
import { AGAIN, areaSaid, betterSaid, BOTH, cameTo, charted, endSaid, HALLS, LATER, machineSaid, newsOf, order1Said, ownersSaid, placedSaid, pressedSaid, rowsOf, shiftSaid, signsSaid, stationSaid, underTitle, whose, whoseSaid } from './says.ts';
import { CAR, COUNTS, JUDGE, OTHER, PIPE, READ, READINGS, ROLES, SORTED, works } from './small.ts';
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
  const at = { made: 3, 'work orders waiting': 0, 'work orders asked about': 0, 'tokens read': 960, 'cars called': 0, 'held back': 0 };
  const rows = rowsOf(now, mine, model, at, { made: last, model: lastModel, ended: { ...at, made: 119, 'tokens read': 0 } });
  assert.ok(rows.every((one) => one.whose.length > 0));
  const row = (name: string) => rows.find((one) => one.name === name)!;
  assert.deepEqual([row('made').now, row('made').last, row('made').whose], [3, 119, 'Your code and the hall’s figures. In the last shift, the hall’s figures']);
  assert.equal(row('cars called').whose, HALLS);
  assert.deepEqual([row('cars with a fault').now, row('faults that left').last], [null, null], 'what nobody has lit has no figure');
  assert.deepEqual([row('tokens read').nowSaid, row('tokens read').lastSaid, row('made').lastSaid], ['960', '0', '119']);
  assert.deepEqual(rowsOf(now, mine, model, at, null).map((one) => one.last), rows.map(() => undefined));
  const judge = made({ 'inspect.judge': SORTED });
  assert.deepEqual(['cars called', 'held back', 'made', 'cars with a fault'].map((name) => whose(now, name, judge)), [BOTH, HALLS, HALLS, HALLS]);
  assert.equal(whose(now, 'made', made({ 'orders.read': null })), HALLS, 'one that waits to be measured does nothing');
});

/** A shift of a factory with these results, played to a minute or to its end. */
const played = (file: HallFile, of: Made, seed = 1, minutes = SHIFT, hourly = 60) => {
  const model = hallModel(file, ROLES, of.lit, of.results);
  let state = model.init({ [`${file.words.orders} an hour`]: hourly,'fault rate': 0.1, product: file.products[0]!.name }, seed);
  const all = [state];
  for (let n = 0; n < minutes; n += 1) all.push((state = model.step(state)));
  return { made: of, model, all, ended: model.measures(state) };
};
const BOTH_DONE = { 'orders.read': READINGS, 'inspect.judge': SORTED };

test('a measure that nothing counts yet says so, with the step that will count it and nobody’s name to a figure there is not, in either factory', () => {
  for (const [file, sheet, faults, known, score] of [
    [CAR, 'Build sheet count', 'cars with a fault', 'Cars of known answer', 'Count of misses'],
    [PIPE, 'Cut list count', 'pipes with a fault', 'Pipes tested by hand', 'Count of leaks let by'],
  ] as const) {
    const now = works([JUDGE], file).now()!;
    const [mine, last] = [played(file, made(BOTH_DONE)), played(file, NONE)];
    const rows = rowsOf(now, mine.made, mine.model, mine.ended, last);
    const uncounted = rows.filter((one) => one.now === null).map((one) => [one.name, one.lastSaid, one.nowSaid, one.whose]);
    const later = (step: string) => ['Not counted yet', 'Not counted yet', `${step} will count it, in a later version`];
    assert.deepEqual(uncounted, [[`${file.words.orders} misread`, ...later(sheet)], [faults, ...later(known)], ['faults that left', ...later(score)], ['good ones held back', ...later(score)]]);
  }
});

test('a step that ships and is not built is said to count its measure once it is, one that counts now has a figure, and what cannot be known says that', () => {
  const now = works([JUDGE, COUNTS]).now()!;
  const said = (mine: Made, last: Made | null, name: string) => {
    const at = played(CAR, mine);
    const one = rowsOf(now, mine, at.model, at.ended, last && played(CAR, last)).find((each) => each.name === name)!;
    return [one.lastSaid, one.nowSaid, one.whose];
  };
  assert.deepEqual(said(NONE, null, 'cars with a fault'), [undefined, 'Not counted yet', 'Cars of known answer will count it, once it is built']);
  const [before, after, owner] = said(made({ 'inspect.known': null }), NONE, 'cars with a fault');
  assert.deepEqual([before, owner], ['Not counted yet', HALLS], 'what was not counted was nobody’s');
  assert.match(after!, /^\d+$/);
  assert.deepEqual(said(made({ 'inspect.score': null }), NONE, 'faults that left'), ['Not counted yet', 'Not known', 'There is no car whose answer is known']);
});

test('under what the shifts came to each number has its owner, what is the same for several is said once, and another owner in the last shift is not lost', () => {
  for (const file of [CAR, PIPE]) {
    const now = works([JUDGE], file).now()!;
    const { products, orders } = file.words;
    const [none, read, both] = [played(file, NONE), played(file, made({ 'orders.read': READINGS })), played(file, made(BOTH_DONE))];
    const under = (mine: typeof none, last: typeof none | null) => whoseSaid(cameTo(now, mine.made, mine.model, mine.ended, last));
    const capital = products.charAt(0).toUpperCase() + products.slice(1);
    assert.deepEqual(under(read, none), [`${capital} made, ${orders} waiting and tokens read: your code and the hall’s figures. In the last shift, the hall’s figures.`]);
    assert.deepEqual(under(both, read), [`${capital} made and ${orders} waiting: your code and the hall’s figures.`, `${capital} called: your code and the hall’s figures. In the last shift, the hall’s figures.`]);
    assert.deepEqual(under(none, null), [`${capital} made and ${orders} waiting: the hall’s figures.`]);
  }
});

test('beside the floor stands what the last shift and this one came to: what is made, what waits, and whatever else the lesson changed', () => {
  const now = works().now()!;
  const endOf = (of: Made) => {
    const model = modelOf(of);
    let state = model.init({ 'work orders an hour': 60, 'fault rate': 0.1, product: 'Hatchback' }, 1);
    for (let n = 0; n < SHIFT; n += 1) state = model.step(state);
    return { made: of, model, ended: model.measures(state) };
  };
  const came = (mine: ReturnType<typeof endOf>, last: ReturnType<typeof endOf> | null) => cameTo(now, mine.made, mine.model, mine.ended, last);
  const [nothing, one, two] = [endOf(NONE), endOf(made({ 'orders.read': READINGS })), endOf(made({ 'orders.read': READINGS, 'inspect.judge': SORTED }))];
  const figures = (all: ReturnType<typeof came>) => all.map(({ name, last, now: is }) => [name, last, is]);
  assert.deepEqual(figures(came(one, nothing)), [['cars made', 119, 476], ['work orders waiting', 360, 0], ['tokens read', 0, one.ended['tokens read']]]);
  assert.deepEqual(figures(came(two, one)), [['cars made', 476, 476], ['work orders waiting', 0, 0], ['cars called', 0, two.ended['cars called']]]);
  assert.ok(Number(two.ended['cars called']) > 0);
  assert.deepEqual(figures(came(nothing, null)), [['cars made', undefined, 119], ['work orders waiting', undefined, 360]]);
  assert.equal(came(one, nothing)[0]!.whose, 'Your code and the hall’s figures. In the last shift, the hall’s figures', 'and each says whose it is');
});

test('under what the shifts came to it is said which way is better, in the factory’s own words and only of what stands there', () => {
  for (const [file, always, called] of [
    [CAR, 'For the factory, more cars made and fewer work orders waiting is better.', ' More cars called is not better by itself: good ones may be among them.'],
    [PIPE, 'For the factory, more pipes made and fewer site requests waiting is better.', ' More pipes called is not better by itself: good ones may be among them.'],
  ] as const) {
    const now = works([JUDGE], file).now()!;
    const [none, read, both] = [played(file, NONE), played(file, made({ 'orders.read': READINGS })), played(file, made(BOTH_DONE))];
    const under = (mine: typeof none, last: typeof none | null) => betterSaid(cameTo(now, mine.made, mine.model, mine.ended, last));
    assert.equal(under(none, null), null, 'before the first lesson there is no last shift to compare with');
    assert.equal(under(read, none), always, 'nothing is called yet, and nothing is said of it');
    assert.equal(under(both, read), always + called);
    assert.equal(under(both, both), always,'as many were called in both, and that is not in the result');
  }
});

test('which way is better is said the same whatever the numbers did, and never that this shift is the better one', () => {
  const now = works([JUDGE]).now()!;
  const [none, both] = [played(CAR, NONE), played(CAR, made(BOTH_DONE))];
  const under = (mine: typeof none, last: typeof none) => betterSaid(cameTo(now, mine.made, mine.model, mine.ended, last));
  assert.ok(Number(both.ended['made']) > Number(none.ended['made']));
  assert.equal(under(none, both), under(both, none), 'fewer made and more waiting');
  assert.doesNotMatch(under(both, none)!, /shift|your|\d/i);
});

test('the panel draws which way is better straight under the numbers, and whose they are after it', () => {
  const came = readFileSync(new URL('./panel.tsx', import.meta.url), 'utf8').match(/\nfunction CameTo\([\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(came, /const better = betterSaid\(rows\);[\s\S]*<\/dl>\s*<div class="hall-came-by">\s*\{better && <p class="hall-by">\{better\}<\/p>\}[\s\S]*whoseSaid\(rows\)/);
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
  assert.equal(areaSaid(now()!, 'inspect'), 'Looks over every car before it leaves.');
  assert.match(areaSaid(now()!, 'arm'), /^Learns by trying .+\. Comes in a later version: it is only an outline here\.$/);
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
  let state = model.init({ 'work orders an hour': 120, 'fault rate': 0.1, product: 'Van' }, 1);
  const said = new Set<string>();
  for (let n = 0; n < SHIFT; n += 1) {
    state = model.step(state);
    said.add(shiftSaid(now, mine, state));
  }
  const all = [...said];
  assert.equal(all.length, SHIFT);
  assert.ok(all.some((one) => /on the line\. Your reader misread 1 on the line as another option than was ordered\./.test(one)));
  assert.ok(all.some((one) => /Your reader misread none of these\./.test(one)));
  assert.ok(all.some((one) => /Your rule called 1 at the Quality gate\./.test(one)));
  assert.ok(all.every((one) => !/order \d/.test(one)));
  const empty = modelOf(NONE);
  assert.doesNotMatch(shiftSaid(now, NONE, empty.step(empty.init({ 'work orders an hour': 120, 'fault rate': 0.1, product: 'Van' }, 1))), /your reader|Your rule/);
});

test('with both lessons done, every cross and question mark over the floor is counted in the sentence of its minute, and where it stands', () => {
  /** How many the sentence says are misread in one way at one place. */
  const counted = (says: string, how: string, place: string): number => {
    const part = says.match(/Your reader misread (.*?)\.(?: |$)/)?.[1]?.split(/, and (?=\d)/).find((one) => one.endsWith(` ${how}`));
    return Number(part?.match(new RegExp(`(\\d+) ${place}`))?.[1] ?? 0);
  };
  for (const file of [CAR, PIPE]) {
    const now = works([JUDGE], file).now()!;
    const hall = layHall(file, ROLES, now.projects);
    const { machine: gate } = hall.areas.find((one) => one.id === 'inspect')!;
    const placeOf = (x: number) => (x > hall.dock.x ? 'at Out' : x > gate.x ? `at the ${file.areas['inspect']!.name}` : 'on the line');
    const seen = new Set<string>();
    for (const [seed, hourly] of [[1, 60], [2, 120], [3, 90]] as const) {
      const { all, made: of } = played(file, made(BOTH_DONE), seed, SHIFT, hourly);
      for (const state of all.slice(1)) {
        const says = shiftSaid(now, of, state);
        const marks = movingOf(hall, now, of, state).all.filter((one) => one.misread);
        for (const [sign, how] of [['wrong', 'as another option than was ordered'], ['unlisted', 'as a word that is no option']] as const)
          for (const place of ['on the line', `at the ${file.areas['inspect']!.name}`, 'at Out']) {
            const n = marks.filter((one) => one.misread === sign && placeOf(one.x) === place).length;
            assert.equal(counted(says, how, place), n, `${file.name}, seed ${seed}, ${says}`);
            if (n) seen.add(`${sign} ${place}`);
          }
        assert.equal(/misread none of these/.test(says), !marks.length && state.line.length + state.gate.length > 0, says);
      }
    }
    assert.equal(seen.size, 6, `each sign was seen at each place: ${[...seen].join(', ')}`);
  }
});

test('a station pressed says in a sentence what is done there and that no lesson builds it, and so do both ends of the line, in either factory', () => {
  const [cars, pipes] = [works([JUDGE], CAR).now()!, works([JUDGE], PIPE).now()!];
  assert.deepEqual(stationSaid(cars, 'press'), { name: 'Stamping press', says: 'Presses steel into panels. Nothing on it is built by a lesson.' });
  assert.deepEqual(stationSaid(pipes, 'cut'), { name: 'Saw', says: 'Cuts the tube to its length. Nothing on it is built by a lesson.' });
  assert.equal(stationSaid(pipes, 'In')!.says, 'What the pipes are made of comes in here. Nothing on it is built by a lesson.');
  assert.equal(stationSaid(cars, 'Out')!.says, 'The cars leave here. Nothing on it is built by a lesson.');
  for (const now of [cars, pipes]) for (const { id, name, does } of now.file.line) assert.equal(stationSaid(now, id)!.says, `${does.charAt(0).toUpperCase()}${does.slice(1)}. Nothing on it is built by a lesson.`, `what ${name} does, with no name put before it`);
  assert.equal(stationSaid(pipes, 'press'), null, 'one of another factory is none here');
});

test('beside a box that was pressed stand its name and what it does, and only a machine of a lesson has steps to go to', () => {
  const now = works().now()!;
  assert.deepEqual(pressedSaid(now, { role: null, place: 'weld' }), { name: 'Body welding', says: 'Welds the panels into a body. Nothing on it is built by a lesson.', steps: false });
  assert.deepEqual(pressedSaid(now, { role: 'inspect', place: null }), { name: 'Quality gate', says: 'Looks over every car before it leaves.', steps: true });
  assert.equal(pressedSaid(now, { role: null, place: 'Out' })!.name, 'Out');
  assert.deepEqual([pressedSaid(now, { role: null, place: null }), pressedSaid(now, { role: null, place: 'seam' }), pressedSaid(now, { role: 'cellar', place: null })], [null, null, null]);
});

test('once every lesson there is is done it is said that this is all for now and what can still be done, and that goes when a new one ships', () => {
  for (const [file, built] of [[CAR, 'Order reading and Fault finding'], [PIPE, 'Request reading and Leak finding']] as const) {
    const { now, finishes, writes } = works([JUDGE], file);
    assert.equal(endSaid(now()!), null, 'nothing is done');
    finishes(READ, READINGS);
    assert.equal(endSaid(now()!), null, 'one is still to do');
    finishes(JUDGE, SORTED);
    assert.equal(endSaid(now()!), `You have built all there is for now: ${built}. The other outlines come in a later version. Today you can still play another seed, set a figure by hand or write another factory.`);
    const said = endSaid(now()!);
    writes(JUDGE, 'a = 2');
    assert.equal(endSaid(now()!), null, 'while one waits to be measured again, that alone is said');
    finishes(JUDGE, SORTED);
    assert.equal(endSaid(now()!), said);
  }
  const { now, finishes } = works([JUDGE, COUNTS]);
  finishes(READ, READINGS);
  finishes(JUDGE, SORTED);
  assert.equal(endSaid(now()!), null, 'another lesson ships');
  assert.equal(endSaid({ ...now()!, lessons: [] }), null);
});

test('what the hall says of one factory has no name of the other in it', () => {
  assert.deepEqual(hallProblems(JSON.stringify(PIPE), ROLES), []);
  const names = (file: HallFile) => [file.name, ...Object.values(file.words), ...[...file.materials, ...file.line, ...file.products].map((one) => one.name), ...Object.values(file.areas).flatMap((one) => [one.name, ...Object.values(one.steps)])];
  const saidOf = (file: HallFile): string => {
    const { now, finishes } = works([JUDGE], file);
    finishes(READ, READINGS);
    finishes(JUDGE, SORTED);
    const [stands, mine, last] = [now()!, played(file, made(BOTH_DONE)), played(file, NONE)];
    const rows = rowsOf(stands, mine.made, mine.model, mine.ended, last);
    return [
      ...rows.flatMap((one) => [one.name, one.whose]), ...whoseSaid(rows), endSaid(stands), ...mine.all.map((one) => shiftSaid(stands, mine.made, one)),
      ...['In', 'Out', ...file.line.map((one) => one.id)].map((id) => stationSaid(stands, id)!.says), ...newsOf(stands, mine.made, last.made).flatMap((one) => [one.head, one.does, one.now]),
      ...signsSaid(stands, mine.made).map((one) => one.says), ...Object.keys(file.areas).map((role) => areaSaid(stands, role)),
      ...ownersSaid(stands, mine.made, charted(mine.model)), ...mine.model.own, ...mine.model.meta.params.map((one) => `${one.name}: ${one.says}`),
      ...newsOf(stands, made({ 'orders.sheet': null }), null).map((one) => one.does),
    ].join('\n');
  };
  for (const [one, other] of [[CAR, PIPE], [PIPE, CAR]] as const) {
    const said = saidOf(one);
    // An order is called by the factory's own word everywhere, its measures and what is set by hand among them.
    if (one === PIPE) assert.doesNotMatch(said, /\borders?\b/i);
    // "Faults" and the other words of the measures are the hall's own, in every factory.
    for (const name of names(other).filter((each) => !['fault', 'faults'].includes(each))) assert.doesNotMatch(said, new RegExp(`\\b${name}\\b`), `${one.name} says "${name}"`);
  }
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
