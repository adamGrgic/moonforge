// What the hall says, in the factory's own names (docs/factory.md, parts 5 and 7). Every number says whose it is: the learner's code, with
// the stand-in it read by, or a figure of the hall. What happened in a lesson is told as that, and never as what became of a thing in the
// shift on show, since the shift draws its own orders by chance. Pure.

import type { SimMeasures, SimValue } from '../../../moonglass/src/core/simulation.ts';
import type { Orders } from './data.ts';
import { setsOf } from './data.ts';
import type { Role, RoleStep } from './file.ts';
import { count, rolesOf } from './file.ts';
import { roleStep } from './measured.ts';
import type { HallModel, Shift } from './model.ts';
import { FIGURES, measureOf, SHIFT } from './model.ts';
import type { Result } from './results.ts';
import type { Made } from './shift.ts';
import type { HallLesson, HallNow } from './stand.ts';
import { lessonFor } from './stand.ts';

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
  const { products } = now.file.words;
  const [reads, calls] = [acts('reads'), acts('calls')];
  const mine =
    name === 'orders asked about' ? reads && acts('asks')
    : name === `${products} called` ? calls
    : name === measureOf('with a fault', products) ? false
    : ['held back', 'faults that left', 'good ones held back'].includes(name) ? calls && acts('holds')
    : reads;
  return mine ? BOTH : HALLS;
}

// ——— This shift beside the last ———

export interface Row {
  name: string;
  /** In this shift so far, and at the end of the last; null where it is not known, and undefined where there is no last. */
  now: SimValue | null;
  last: SimValue | null | undefined;
  whose: string;
}
/** Every measure of either shift, in the order of the model's. */
export function rowsOf(now: HallNow, made: Made, model: HallModel, at: SimMeasures, last: { made: Made; model: HallModel; ended: SimMeasures } | null): Row[] {
  const names = [...model.meta.measures, ...model.notKnown].map((one) => one.name);
  const known = (one: SimMeasures, name: string): SimValue | null => one[name] ?? null;
  return names.map((name) => {
    const [mine, theirs] = [whose(now, name, made), last && whose(now, name, last.made)];
    return { name, now: known(at, name), last: last ? known(last.ended, name) : undefined, whose: theirs === null || theirs === mine ? mine : `${mine}. In the last shift, ${theirs.replace(/^The/, 'the').replace(/^Your/, 'your')}` };
  });
}

/** What the shift on show and the last came to, each at its end, as it stands beside the floor: what is made and what waits, always, and
 *  whatever else is another than it was. The rest is in the table of all of them. */
export function cameTo(now: HallNow, made: Made, model: HallModel, ended: SimMeasures, last: { made: Made; model: HallModel; ended: SimMeasures } | null): Row[] {
  return rowsOf(now, made, model, ended, last)
    .filter((one) => one.name === 'made' || one.name === 'orders waiting' || (last && one.now !== one.last))
    .map((one) => (one.name === 'made' ? { ...one, name: `${now.file.words.products} made` } : one));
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
  return `The hall counts ${listed(lights.map((one) => measureOf(one, products)))}.`;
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
/** What an area does, in a sentence, and whether that is still to come. */
export function areaSaid(now: HallNow, role: string): string {
  const does = `The ${areaName(now, role)} ${now.file.areas[role]!.does.replace(/\.$/, '')}.`;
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

/** The shift at a minute, in words: for whoever cannot see it drawn, and under it for everybody. */
export function shiftSaid({ file, roles }: HallNow, { lit, results }: Pick<Made, 'lit' | 'results'>, { minute, line, desk, gate, counts }: Shift): string {
  const { product, products, order, orders } = file.words;
  const many = (n: number, one: string, more: string) => `${figure(n)} ${n === 1 ? one : more}`;
  const reads = lit.some((step) => results[step] && roleStep(roles, step)?.does === 'reads');
  const misread = (how: Shift['line'][number]['reading']) => line.filter((one) => !one.asked && one.reading === how).length;
  const read = reads && line.length ? `: ${misread('wrong')} your reader read as another option than was ordered, and ${misread('unlisted')} as a word that is no option` : '';
  const called = gate.filter((one) => one.called).length;
  return [
    `Minute ${minute} of ${SHIFT}.`,
    `${capital(many(counts.made, product, products))} made, ${line.length} on the line${read}.`,
    desk.length ? `${capital(many(desk.length, order, orders))} ${desk.length === 1 ? 'waits' : 'wait'} for a person.` : '',
    called ? `Your rule called ${called} at the gate.` : '',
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
