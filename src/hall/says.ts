// What the hall says, in the factory's own names (docs/factory.md, parts 5 and 7). Every number says whose it is: the learner's code, with
// the stand-in it read by, or a figure of the hall. What happened in a lesson is told as that, and never as what became of a thing in the
// shift on show, since the shift draws its own orders by chance. Pure.

import type { SimMeasures, SimValue } from '../../../moonglass/src/core/simulation.ts';
import type { Orders } from './data.ts';
import { setsOf } from './data.ts';
import type { Role, RoleStep } from './file.ts';
import { count, rolesOf } from './file.ts';
import { roleStep } from './measured.ts';
import type { HallModel, Order, Shift } from './model.ts';
import { FIGURES, measureOf, SHIFT } from './model.ts';
import type { Result } from './results.ts';
import type { Made } from './shift.ts';
import type { HallLesson, HallNow } from './stand.ts';
import { lessonFor, toMeasure } from './stand.ts';

const figure = (one: number): string => String(one).replace(/\B(?=(\d{3})+$)/g, ',');
const listed = (all: readonly string[]): string => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);
const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);
const roleOf = (step: string): string => step.split('.')[0]!;

/** An area's name, and a step's, as the factory file has them. */
export const areaName = ({ file, roles }: HallNow, role: string): string => file.areas[role]?.name ?? (roles[role] as Role | undefined)?.is ?? role;
export const stepName = ({ file, roles }: HallNow, step: string): string => file.areas[roleOf(step)]?.steps[step.split('.')[1]!] ?? roleStep(roles, step)?.is ?? step;
/** The factory that ships, by its name as it stands within a sentence: "a car factory". */
export const shipsName = ({ ships }: { ships: { file: HallNow['file'] } }): string => ships.file.name.charAt(0).toLowerCase() + ships.file.name.slice(1);
/** The steps of every role by their ids, in the order of the roles. */
const stepsIn = ({ roles }: HallNow): [string, RoleStep][] => rolesOf(roles).flatMap(([role, { steps }]) => Object.entries(steps).map(([id, step]): [string, RoleStep] => [`${role}.${id}`, step]));
/** Whether an area is only an outline yet: nothing its role has a step for does anything in this version. */
export const comesLater = ({ roles }: HallNow, role: string): boolean => !Object.values((roles[role] as Role | undefined)?.steps ?? {}).some((one) => one.does);
export const LATER = 'Comes in a later version';
export const AGAIN = 'Measure again';

/** What a result came to, as its step says it in `roles.json`: with its counts, and the factory's words for the rest. */
export function resultSaid({ file, roles }: HallNow, step: string, result: Result): string {
  const { says = '' } = roleStep(roles, step) ?? {};
  const words: Record<string, unknown> = { ...file.words, ...result };
  return says.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const one = Object.hasOwn(words, name) ? words[name] : whole;
    return typeof one === 'number' ? figure(one) : String(one);
  });
}

// ——— Whose a number is ———

export const YOURS = 'Your code';
export const HALLS = 'The hall’s figures';
export const BOTH = 'Your code and the hall’s figures';
/** What "your code" is where a number is said to be of it. */
export const YOURS_SAID = 'Your code: what it was measured to do in its lesson, on what a stand-in for a model read there.';

/** Whose the counts of a step are, under what its result came to. */
export const measuredBy = (lesson: Pick<HallLesson, 'measured'>): string =>
  `These counts are your code’s, on what the lesson’s stand-in read.${lesson.measured?.by === 'agent' ? ' It was checked by your agent.' : ''}`;

/** Whose a measure is in a shift made of these steps and results. */
export function whose(now: HallNow, name: string, { lit, results }: Pick<Made, 'lit' | 'results'>): string {
  const acts = (does: RoleStep['does']) => lit.some((step) => results[step] && roleStep(now.roles, step)?.does === does);
  const is = (id: string) => name === measureOf(id, now.file.words);
  const [reads, calls] = [acts('reads'), acts('calls')];
  const mine =
    is('orders asked about') ? reads && acts('asks')
    : is('called') ? calls
    : is('with a fault') ? false
    : ['held back', 'faults that left', 'good ones held back'].includes(name) ? calls && acts('holds')
    : reads;
  return mine ? BOTH : HALLS;
}

// ——— This shift beside the last ———

/** What stands in place of a figure: nothing built counts it yet, or it is counted and there is nothing to know it by. */
export const NOT_COUNTED = 'Not counted yet';
export const NOT_KNOWN = 'Not known';

export interface Row {
  name: string;
  /** In this shift so far, and at the end of the last; null where there is no figure, and undefined where there is no last. */
  now: SimValue | null;
  last: SimValue | null | undefined;
  /** The same as they are written, a word where there is no figure. */
  nowSaid: string;
  lastSaid: string | undefined;
  /** Whose the figure is. Where there is none it is nobody's, and this says which step will count it. */
  whose: string;
  /** Which way is better for the factory, or that neither is by itself; undefined where nothing is said of it. */
  better?: 'more' | 'fewer' | 'neither' | undefined;
}
/** An owner as it goes on within a sentence. */
const within = (owner: string): string => owner.replace(/^The/, 'the').replace(/^Your/, 'your');
/** What stands in place of whose a figure is, where there is none: `step` is the one that will count it, null where it is counted already. */
function uncountedSaid(now: HallNow, step: string | null): string {
  if (step === null) return `There is no ${now.file.words.product} whose answer is known`;
  return `${stepName(now, step)} will count it, ${lessonFor(now, step) ? 'once it is built' : 'in a later version'}`;
}
/** Every measure of either shift, in the order of the model's. */
export function rowsOf(now: HallNow, made: Made, model: HallModel, at: SimMeasures, last: { made: Made; model: HallModel; ended: SimMeasures } | null): Row[] {
  const names = [...model.meta.measures, ...model.notKnown].map((one) => one.name);
  /** A measure as one shift has it, and whose its figure is, where there is one. */
  const inShift = (name: string, of: { made: Made; model: HallModel }, all: SimMeasures) => {
    const value = all[name] ?? null;
    const step = of.model.notKnown.find((one) => one.name === name)?.step ?? null;
    return { value, step, said: value === null ? (step ? NOT_COUNTED : NOT_KNOWN) : typeof value === 'number' ? figure(value) : String(value), whose: value === null ? null : whose(now, name, of.made) };
  };
  return names.map((name) => {
    const mine = inShift(name, { made, model }, at);
    const theirs = last && inShift(name, last, last.ended);
    const owner = mine.whose ?? uncountedSaid(now, mine.step);
    return { name, now: mine.value, last: theirs?.value, nowSaid: mine.said, lastSaid: theirs?.said, whose: !theirs?.whose || theirs.whose === mine.whose ? owner : `${owner}. In the last shift, ${within(theirs.whose)}` };
  });
}
/** Whose the figures of these rows are, under them all: what is the same for several is said once, with the names of those it is said of. */
export const whoseSaid = (rows: readonly Row[]): string[] =>
  [...new Set(rows.map((one) => one.whose))].map((owner) => `${capital(listed(rows.filter((one) => one.whose === owner).map((one) => one.name)))}: ${within(owner)}.`);

/** What the shift on show and the last came to, each at its end, as it stands beside the floor: what is made and what waits, always, and
 *  whatever else is another than it was. The rest is in the table of all of them. */
export function cameTo(now: HallNow, made: Made, model: HallModel, ended: SimMeasures, last: { made: Made; model: HallModel; ended: SimMeasures } | null): Row[] {
  const [waiting, called] = [measureOf('orders waiting', now.file.words), measureOf('called', now.file.words)];
  return rowsOf(now, made, model, ended, last)
    .filter((one) => one.name === 'made' || one.name === waiting || (last && one.now !== one.last))
    .map((one): Row => {
      if (one.name === 'made') return { ...one, name: `${now.file.words.products} made`, better: 'more' };
      return { ...one, better: one.name === waiting ? 'fewer' : one.name === called ? 'neither' : undefined };
    });
}
/** Which way is better, under what the shifts came to, of those rows alone. It is of the factory and not of the learner's code, and says
 *  nothing of how this shift did. What is made and what waits are said together: a quicker reader changes both. Null where there is no last
 *  shift to compare with. */
export function betterSaid(rows: readonly Row[]): string | null {
  if (rows.every((one) => one.last === undefined)) return null;
  const named = (better: Row['better']) => listed(rows.filter((one) => one.better === better).map((one) => one.name));
  const neither = named('neither');
  return `For the factory, more ${named('more')} and fewer ${named('fewer')} is better.${neither && ` More ${neither} is not better by itself: good ones may be among them.`}`;
}

/** One step of what is new: what happened to it, what that does in the hall, and what it came to now and before. */
export interface News {
  step: string;
  head: string;
  does: string;
  now: string | null;
  before: string | null;
  by: string | null;
}

/** What a step does in the hall once it is built. */
function doesSaid(now: HallNow, step: string, lit: readonly string[]): string {
  const { product, order, orders, products } = now.file.words;
  const { does, lights = [] } = roleStep(now.roles, step) ?? {};
  const built = (what: RoleStep['does']) => stepsIn(now).find(([id, one]) => one.does === what && lit.includes(id));
  const holds = stepsIn(now).find(([, one]) => one.does === 'holds');
  if (does === 'reads') return `Your reader reads each ${order} as it comes in, and no longer a person, who takes ${FIGURES.reads} minutes for one: that is a figure of the hall. What it misreads goes down the line as it was read, and is marked there.`;
  if (does === 'asks') return `The ${orders} it stops go to the one person, who answers one in ${FIGURES.answers} minutes. That is a figure of the hall.`;
  if (does === 'calls') return `A ${product} your rule calls gets a mark at the ${areaName(now, roleOf(step))}.${!built('holds') && holds ? ` It leaves all the same: nothing is held back until ${stepName(now, holds[0])} is built.` : ''}`;
  if (does === 'holds') return `The ${products} that were called are held back as often as yours held them.`;
  return `The hall counts ${listed(lights.map((one) => measureOf(one, now.file.words)))}.`;
}

/** What tells this shift from the last, a step at a time: what is new in it, what was measured again, and what waits to be. */
export function newsOf(now: HallNow, made: Made, last: Made | null): News[] {
  const before: Pick<Made, 'lit' | 'results'> = last ?? { lit: [], results: {} };
  return stepsIn(now).flatMap(([step, { gives }]): News[] => {
    if (!made.lit.includes(step)) return [];
    const [mine, theirs] = [made.results[step], before.results[step]];
    const said = (one: Result | undefined) => (one ? resultSaid(now, step, one) : null);
    const [is, was] = [said(mine), said(theirs)];
    const name = stepName(now, step);
    const lesson = lessonFor(now, step);
    if (gives && !mine) return [{ step, head: `${name} is to be measured again.`, does: 'Its code, its check or the factory is another now. Until it is measured, this shift goes as if it were not built.', now: null, before: was, by: null }];
    const fresh = !before.lit.includes(step) || (!!gives && !theirs);
    if (!fresh && is === was) return [];
    return [{ step, head: fresh ? `${name} is new in this shift.` : `${name} was measured again.`, does: doesSaid(now, step, made.lit), now: is, before: was, by: is && lesson ? measuredBy(lesson) : null }];
  });
}

// ——— A machine's steps ———

export interface StepSaid {
  step: string;
  name: string;
  is: string;
  how: 'lit' | 'again' | 'dark' | 'later';
  /** How it stands, in a few words. */
  stands: string;
  lesson: HallLesson | null;
  /** What it came to, and whose that is. */
  came: string | null;
  by: string | null;
}
/** What a thing does, as a sentence under its name: no article before a name fits every name a file may have. */
const doing = (does: string): string => `${capital(does.replace(/\.$/, ''))}.`;
/** What an area does, in a sentence under its name, and whether that is still to come. */
export function areaSaid(now: HallNow, role: string): string {
  const does = doing(now.file.areas[role]!.does);
  return comesLater(now, role) ? `${does} ${LATER}: it is only an outline here.` : does;
}
/** The steps of an area, each with its lesson, its result and what it does. */
export const machineSaid = (now: HallNow, role: string): StepSaid[] =>
  stepsIn(now).filter(([step]) => roleOf(step) === role).map(([step, { is }]) => {
    const lesson = lessonFor(now, step);
    const how = !lesson ? 'later' : !lesson.done ? 'dark' : lesson.again ? 'again' : 'lit';
    const stands = { later: LATER, dark: 'Not built yet', again: AGAIN, lit: 'In place' }[how];
    const { measured } = lesson ?? { measured: null };
    return { step, name: stepName(now, step), is, how, stands, lesson, came: how === 'lit' && measured ? resultSaid(now, step, measured.result) : null, by: how === 'lit' && measured ? measuredBy(lesson!) : null };
  });

/** The two ends of the line, by the words that stand on them. No station has one of these for its id, which is in small letters. */
export const ENDS = ['In', 'Out'] as const;
/** What is done at a place on the line that no lesson builds: a station, by its id, or an end of the line. Null where there is none such. */
export function stationSaid({ file }: HallNow, place: string): { name: string; says: string } | null {
  const { products } = file.words;
  if (place === 'In') return { name: 'In', says: `What the ${products} are made of comes in here. Nothing on it is built by a lesson.` };
  if (place === 'Out') return { name: 'Out', says: `The ${products} leave here. Nothing on it is built by a lesson.` };
  const station = file.line.find((one) => one.id === place);
  return station ? { name: station.name, says: `${doing(station.does)} Nothing on it is built by a lesson.` } : null;
}
/** What is said beside the box that was pressed, a machine of a role or a place on the line, and whether it has steps to show. Null where
 *  nothing is pressed, or nothing that this factory has. */
export function pressedSaid(now: HallNow, { role, place }: { role: string | null; place: string | null }): { name: string; says: string; steps: boolean } | null {
  if (role !== null) return Object.hasOwn(now.file.areas, role) ? { name: areaName(now, role), says: areaSaid(now, role), steps: true } : null;
  const station = place === null ? null : stationSaid(now, place);
  return station && { ...station, steps: false };
}

/** What is said once every lesson there is is done: that this is all for now, that the rest comes later, and what can still be done. Null
 *  while one is not done, as when a new one ships, and while one waits to be measured again. */
export function endSaid(now: HallNow): string | null {
  if (!now.lessons.length || now.lessons.some((one) => !one.done) || toMeasure(now).length) return null;
  const all = stepsIn(now).map(([step]) => step);
  const built = all.filter((step) => now.lit.includes(step));
  const rest = built.length < all.length ? 'The other outlines come in a later version. Today you' : 'You';
  return `You have built all there is for now: ${listed(built.map((step) => stepName(now, step)))}. ${rest} can still play another seed, set a figure by hand or write another factory.`;
}

/** The first order a reader's lesson is checked on, and what was ordered in it. It is made once for a factory and what the lesson works on. */
const FIRSTS = new WeakMap<HallNow['file'], Map<string, { order: Orders['orders'][number]; ordered: string[] }>>();
function firstOf({ file }: HallNow, need: HallLesson['need']) {
  const held = FIRSTS.get(file) ?? new Map<string, { order: Orders['orders'][number]; ordered: string[] }>();
  FIRSTS.set(file, held);
  const key = JSON.stringify(need);
  if (!held.has(key)) {
    const { orders, answers } = setsOf(file, need)[1] as Orders;
    held.set(key, { order: orders[0]!, ordered: answers[0]! });
  }
  return held.get(key)!;
}

/** Order 1, as it lies on the desk of the office that reads orders. */
export interface Order1 {
  head: string;
  words: string;
  /** What is known of it, a sentence or two each. */
  says: string[];
  lesson: HallLesson;
}
/** Order 1 of the reader's lesson: nobody has read it until the lesson is done, and then what happened to it there. Nothing in the shift is
 *  that order, and it is told so, for the shift may have read one like it another way. Null where no lesson here reads orders. */
export function order1Said(now: HallNow): Order1 | null {
  const [step] = stepsIn(now).find(([, one]) => one.does === 'reads') ?? [];
  const lesson = step ? lessonFor(now, step) : null;
  if (!lesson || lesson.need.data !== 'orders') return null;
  const { order: called, orders: many } = now.file.words;
  const { order, ordered } = firstOf(now, lesson.need);
  const at = { head: `${capital(called)} 1, on the desk of the ${areaName(now, roleOf(lesson.step))}`, words: order.words, lesson };
  if (!lesson.done) return { ...at, says: [`Nobody has read it yet. A person takes ${count(FIGURES.reads)} minutes. ${now.lessons[0] === lesson ? 'Your first lesson' : `The lesson ${lesson.name}`} reads it.`] };
  const result = lesson.measured?.result;
  if (!result || !('first' in result)) return { ...at, says: ['Your reader is to be measured again. Then this says how it read it.'] };
  const fields = order.read.map(({ option }, k) => ({ option, read: result.first[option], ordered: ordered[k]! })).filter((one) => one.read !== undefined);
  const wrong = fields.filter((one) => one.read !== one.ordered);
  const how = wrong.length ? listed(wrong.map((one) => `its ${one.option} as ${one.read}, where ${one.ordered} was ordered`)) : 'it as it was ordered';
  return { ...at, says: [`In your lesson, your reader read ${how}.`, `The shift here has ${many} of its own, and none of them is this one.`] };
}

// ——— The shift as it goes ———

/** How your reader misread an order, where it did and nobody put it right. */
export const misreadOf = ({ reading, asked }: Order): 'wrong' | 'unlisted' | null => (asked || reading === 'right' ? null : reading);
/** The mark over what has come to the gate: called, held back, or left with a fault, where that is counted. */
export function tickOf({ roles }: HallNow, lit: readonly string[], one: Order): 'called' | 'held' | 'left' | null {
  const lights = (light: string) => lit.some((step) => roleStep(roles, step)?.lights?.includes(light));
  return one.held ? 'held' : one.faulty && lights('with a fault') && lights('faults that left') ? 'left' : one.called ? 'called' : null;
}
/** Whether a thing that came to the gate is seen there: what the gate did to it is seen in the minute it did it. All else has gone through
 *  it by then, and is at Out. */
export const atGate = (now: HallNow, lit: readonly string[], one: Order): boolean => ['held', 'called'].includes(tickOf(now, lit, one) ?? '');

/** The shift at a minute, in words: for whoever cannot see it drawn, and under it for everybody. Whatever has a sign over the floor that it
 *  was misread is counted here, with where it stands. */
export function shiftSaid(now: HallNow, { lit, results }: Pick<Made, 'lit' | 'results'>, { minute, line, desk, gate, counts }: Shift): string {
  const { product, products, order, orders } = now.file.words;
  const many = (n: number, one: string, more: string) => `${figure(n)} ${n === 1 ? one : more}`;
  const reads = lit.some((step) => results[step] && roleStep(now.roles, step)?.does === 'reads');
  const place = `at the ${areaName(now, 'inspect')}`;
  const stand: [string, readonly Order[]][] = [['on the line', line], [place, gate.filter((one) => atGate(now, lit, one))], ['at Out', gate.filter((one) => !atGate(now, lit, one))]];
  const signs = [['wrong', 'as another option than was ordered'], ['unlisted', 'as a word that is no option']] as const;
  const misread = signs.flatMap(([how, says]) => {
    const where = stand.map(([at, all]) => [all.filter((one) => misreadOf(one) === how).length, at] as const).filter(([n]) => n);
    return where.length ? [`${listed(where.map(([n, at]) => `${n} ${at}`))} ${says}`] : [];
  });
  const called = gate.filter((one) => one.called).length;
  return [
    `Minute ${minute} of ${SHIFT}.`,
    `${capital(many(counts.made, product, products))} made, ${line.length} on the line.`,
    reads && line.length + gate.length ? `Your reader misread ${misread.length ? misread.join(', and ') : 'none of these'}.` : '',
    desk.length ? `${capital(many(desk.length, order, orders))} ${desk.length === 1 ? 'waits' : 'wait'} for a person.` : '',
    called ? `Your rule called ${called} ${place}.` : '',
  ].filter(Boolean).join(' ');
}

/** What the signs beside a mark mean, of those there can be in this shift, each with whose doing it is. */
export function signsSaid(now: HallNow, { lit, results }: Pick<Made, 'lit' | 'results'>): { sign: 'wrong' | 'unlisted' | 'called' | 'held' | 'left'; says: string }[] {
  const { product, faults } = now.file.words;
  const of = (does: RoleStep['does']) => lit.some((step) => results[step] && roleStep(now.roles, step)?.does === does);
  const lights = (light: string) => lit.some((step) => roleStep(now.roles, step)?.lights?.includes(light));
  return [
    ...(of('reads') ? [{ sign: 'wrong' as const, says: 'Your reader read another option than was ordered' }, { sign: 'unlisted' as const, says: 'Your reader read a word that is no option' }] : []),
    ...(of('calls') ? [{ sign: 'called' as const, says: 'Your rule called it' }] : []),
    ...(of('calls') && of('holds') ? [{ sign: 'held' as const, says: 'Your gate held it back' }] : []),
    ...(lights('with a fault') && lights('faults that left') ? [{ sign: 'left' as const, says: `A ${product} that left with a fault. Which have ${faults} is a figure of the hall` }] : []),
  ];
}

/** The measures the chart draws: all but one that is counted in thousands, beside which the others would be a flat line. */
export const charted = (model: HallModel): string[] => model.meta.measures.map((one) => one.name).filter((one) => one !== 'tokens read');
/** Whose the lines of the chart are, a sentence for each owner. */
export const ownersSaid = (now: HallNow, made: Pick<Made, 'lit' | 'results'>, names: readonly string[]): string[] =>
  [BOTH, HALLS].flatMap((one) => {
    const all = names.filter((name) => whose(now, name, made) === one);
    return all.length ? [`${one}: ${listed(all)}.`] : [];
  });

// ——— On a lesson's page ———

/** The line under a lesson's title. */
export const underTitle = (now: HallNow, step: string): string => `In the hall: ${stepName(now, step)}, of the ${areaName(now, roleOf(step))}`;

/** The line under the last cell's right answer, before the way on: what is in place, and the counts of the check just made. Null where
 *  the cell itself says that nothing was kept. */
export function placedSaid(now: HallNow, lesson: HallLesson): { says: string; by: string | null } | null {
  const name = stepName(now, lesson.step);
  if (!lesson.done) return { says: `${name} is in place once every step of this lesson is right.`, by: null };
  if (lesson.again) return null;
  if (lesson.measured) return { says: `${name} is in place. ${resultSaid(now, lesson.step, lesson.measured.result)}`, by: measuredBy(lesson) };
  return { says: `${name} is in place. ${doesSaid(now, lesson.step, now.lit)}`, by: null };
}
