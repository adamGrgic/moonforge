// A shift of the hall (docs/factory.md, parts 3 and 5) as a model of moonglass's contract: 480 minutes, a step a minute, played from the
// results the learner's code came to. Pure: it runs none of that code, and one seed gives one shift.
//
// Each order, and what is made for it, is given one number from 0 to 1 for every step of every role, lit or not, in the order of the roles,
// and one more for its fault. They are drawn as the order comes in, which nothing that is built changes, so the same order has the same
// numbers whatever is lit. A step acts on a thing where its number is below the share its result gives. So of two results, the one that
// acts on more of the bad ones acts on all that the other does, and that is true on every seed and not only on the whole.

import { drawn } from '../../../moonglass/src/core/simulation.ts';
import type { SimMeasures, SimModel } from '../../../moonglass/src/core/simulation.ts';
import type { HallFile, RoleStep, Roles } from './file.ts';
import { rolesOf } from './file.ts';
import type { Readings, Result, Sorting } from './results.ts';

/** The minutes of a shift. A step past the last gives the shift back as it is. */
export const SHIFT = 480;

/** The hall's own figures, and nobody's result: one order in so many is hard, as in the lessons' sets, and the minutes a person takes to
 *  read an order and to answer a question, and that a product is at each station. */
export const FIGURES = { hard: 4, reads: 4, answers: 10, station: 1 };

/** An order and what is made for it. All that will become of it is known from the start: what is not known yet, or not lit, is for whoever
 *  draws the hall to leave out. */
export interface Order {
  /** The first of a shift is 1. */
  number: number;
  /** What it was read as: as ordered, as another option, or as a word that is no option. */
  reading: 'right' | 'wrong' | 'unlisted';
  /** Whether its reading goes to a person, who puts it right. */
  asked: boolean;
  faulty: boolean;
  called: boolean;
  held: boolean;
}

/** The hall at the end of a minute. */
export interface Shift {
  minute: number;
  /** The orders that come in an hour, the share of products with a fault, and the product ordered, as the shift began with them. */
  hourly: number;
  faults: number;
  product: string;
  random: number;
  /** The orders that have come in. */
  came: number;
  /** Those that wait for the person, who has the first in hand, and the minutes they have given it. */
  desk: Order[];
  spent: number;
  /** What is on the line, the furthest along first, each with its minutes there: it is at station `Math.floor(minutes / FIGURES.station)`. */
  line: (Order & { minutes: number })[];
  /** What came to the gate in this minute. */
  gate: Order[];
  counts: Counts;
}
interface Counts {
  made: number;
  /** Read by the learner's reader, and not by a person. */
  read: number;
  asked: number;
  called: number;
  held: number;
  misread: number;
  faulty: number;
  faultsLeft: number;
  goodHeld: number;
}

export interface HallModel extends SimModel<Shift> {
  /** The measures that `meta.measures` leaves out, for there is no figure: each with the step that will count it once it is built, or null
   *  where that is built, and there is no answer known to count by. */
  notKnown: { name: string; step: string | null }[];
  /** The hall's own figures and choices, in sentences: none of them is the learner's. */
  own: string[];
}

/** Which reading is the bad one, for each step that asks. */
const ASKS_OF: Readonly<Record<string, Order['reading']>> = { 'orders.check': 'unlisted', 'orders.unsure': 'wrong' };

/** What a step that counts lights, by the words `roles.json` has for it. */
const COUNTED: Readonly<Record<string, keyof Counts>> = {
  'orders misread': 'misread',
  'with a fault': 'faulty',
  'faults that left': 'faultsLeft',
  'good ones held back': 'goodHeld',
};

type Words = Pick<HallFile['words'], 'orders' | 'products'>;
/** The setting of how many orders come in. It is kept by the name it has in its factory, which another factory knows by how it ends. */
const HOURLY = 'orders an hour';
export const isHourly = (name: string): boolean => name.endsWith(' an hour');
/** The measures and the setting that are called by the factory's own words, by their ids: those of `roles.json`, and the hall's. */
const NAMED: Readonly<Record<string, (words: Words) => string>> = {
  [HOURLY]: ({ orders }) => `${orders} an hour`,
  'orders waiting': ({ orders }) => `${orders} waiting`,
  'orders asked about': ({ orders }) => `${orders} asked about`,
  'orders misread': ({ orders }) => `${orders} misread`,
  called: ({ products }) => `${products} called`,
  'with a fault': ({ products }) => `${products} with a fault`,
};
/** What a measure is called in a factory of these words. One that has no word of a factory's in it is called by its id. */
export const measureOf = (id: string, words: Words): string => NAMED[id]?.(words) ?? id;

/** Whether a step acts on a thing with this number. */
const acts = ({ bad, missed, good, stopped }: Sorting, isBad: boolean, number: number): boolean =>
  isBad ? number * bad < bad - missed : number * good < stopped;

/** The two ways to misread are taken from the two ends, so that a reader with fewer of either misreads no order that another reads right. */
const readAs = ({ orders, wrong, unlisted }: Readings, number: number): Order['reading'] =>
  number * orders < wrong ? 'wrong' : (1 - number) * orders <= unlisted ? 'unlisted' : 'right';

const count = <T>(all: readonly T[], is: (one: T) => boolean): number => all.filter(is).length;

/** The hall of a factory file that is right. `lit` has the steps whose lesson is done, and `results` what each came to, both by a step's id
 *  within its role, such as `inspect.judge`. A step that acts and has no result goes as if it were not built. */
export function hallModel(file: HallFile, roles: Roles, lit: readonly string[], results: Readonly<Record<string, Result>>): HallModel {
  const steps = rolesOf(roles).flatMap(([role, { steps: all }]) =>
    Object.entries(all).map(([id, step]) => ({ ...step, role, id: `${role}.${id}` })),
  );
  const { product, products, order } = file.words;
  const named = (id: string) => measureOf(id, file.words);

  // What is built, by what it does.
  const built = (does: RoleStep['does']) => steps.filter((one) => one.does === does && lit.includes(one.id));
  const sorters = (does: RoleStep['does']) =>
    built(does).flatMap(({ id }) => {
      const result = results[id];
      return result && 'bad' in result ? [{ id, result }] : [];
    });
  const [asks, calls, holds] = [sorters('asks'), sorters('calls'), sorters('holds')];
  const reader = built('reads').flatMap(({ id }) => {
    const result = results[id];
    return result && 'orders' in result ? [{ id, result }] : [];
  })[0];

  // What is counted. A count that needs another count is not known without it. One that needs a step that acts is: without it there is
  // nothing to count, and that is none.
  const counted = steps
    .filter((one) => one.does === 'counts')
    .flatMap(({ id, role, needs = [], lights = [] }) => {
      const isLit = lit.includes(id);
      const lacks = steps.some((one) => one.does === 'counts' && needs.some((need) => one.id === `${role}.${need}`) && !lit.includes(one.id));
      return lights.flatMap((light) => {
        const of = COUNTED[light];
        return of ? [{ of, name: measureOf(light, file.words), known: isLit && !lacks, step: isLit ? null : id }] : [];
      });
    });
  const known = counted.filter((one) => one.known);

  /** The next order to come in, and the seed for the one after it. */
  function next(number: number, faults: number, seed: number): [Order, number] {
    let random = seed;
    const draw = (): number => {
      const [one, after] = drawn(random);
      random = after;
      return one;
    };
    const given = Object.fromEntries(steps.map(({ id }) => [id, draw()]));
    const faulty = draw() < faults;
    const reading = reader ? readAs(reader.result, given[reader.id]!) : 'right';
    const asked = !!reader && asks.some(({ id, result }) => (reading === 'right' || reading === ASKS_OF[id]) && acts(result, reading !== 'right', given[id]!));
    const called = calls.some(({ id, result }) => acts(result, faulty, given[id]!));
    const held = called && holds.some(({ id, result }) => acts(result, faulty, given[id]!));
    return [{ number, reading, asked, faulty, called, held }, random];
  }

  function step(state: Shift): Shift {
    if (state.minute >= SHIFT) return state;
    const minute = state.minute + 1;

    // The line moves on, and what has been at every station comes to the gate.
    const moved = state.line.map((one) => ({ ...one, minutes: one.minutes + 1 }));
    const there = (one: { minutes: number }) => one.minutes >= file.line.length * FIGURES.station;
    const gate = moved.filter(there).map(({ minutes: _, ...one }): Order => one);

    // Orders come in evenly.
    let { random } = state;
    const came = Math.floor((minute * state.hourly) / 60);
    const fresh: Order[] = [];
    for (let number = state.came + 1; number <= came; number += 1) {
      const [one, after] = next(number, state.faults, random);
      fresh.push(one);
      random = after;
    }

    // A reader reads them as they come, and the person has only its questions. With no reader the person has them all.
    let desk = [...state.desk, ...fresh.filter((one) => !reader || one.asked)];
    const sent = reader ? fresh.filter((one) => !one.asked) : [];
    let spent = desk.length ? state.spent + 1 : 0;
    if (desk.length && spent >= (reader ? FIGURES.answers : FIGURES.reads)) {
      sent.push(desk[0]!);
      desk = desk.slice(1);
      spent = 0;
    }

    const had = state.counts;
    return {
      ...state,
      minute,
      random,
      came,
      desk,
      spent,
      line: [...moved.filter((one) => !there(one)), ...sent.map((one) => ({ ...one, minutes: 0 }))],
      gate,
      counts: {
        made: had.made + gate.length,
        read: had.read + (reader ? fresh.length : 0),
        asked: had.asked + count(fresh, (one) => one.asked),
        called: had.called + count(gate, (one) => one.called),
        held: had.held + count(gate, (one) => one.held),
        misread: had.misread + count(sent, (one) => one.reading !== 'right' && !one.asked),
        faulty: had.faulty + count(gate, (one) => one.faulty),
        faultsLeft: had.faultsLeft + count(gate, (one) => one.faulty && !one.held),
        goodHeld: had.goodHeld + count(gate, (one) => !one.faulty && one.held),
      },
    };
  }

  const measures = ({ desk, counts }: Shift): SimMeasures => ({
    made: counts.made,
    [named('orders waiting')]: desk.length,
    [named('orders asked about')]: counts.asked,
    'tokens read': reader ? Math.round((counts.read * reader.result.tokens) / reader.result.orders) : 0,
    [named('called')]: counts.called,
    'held back': counts.held,
    ...Object.fromEntries(known.map(({ name, of }) => [name, counts[of]])),
  });

  const init: HallModel['init'] = (params, seed) => ({
    minute: 0,
    hourly: Number(params[named(HOURLY)]),
    faults: Number(params['fault rate']),
    product: String(params['product']),
    random: seed,
    came: 0,
    desk: [],
    spent: 0,
    line: [],
    gate: [],
    counts: { made: 0, read: 0, asked: 0, called: 0, held: 0, misread: 0, faulty: 0, faultsLeft: 0, goodHeld: 0 },
  });

  const names = file.products.map((one) => one.name);
  const minutes = (many: number) => `${many} minute${many === 1 ? '' : 's'}`;
  return {
    meta: {
      params: [
        { name: named(HOURLY), kind: 'number', default: 60, range: [10, 120, 10], says: 'How many come in, evenly through the hour.' },
        { name: 'fault rate', kind: 'number', default: 0.1, range: [0, 0.2, 0.01], says: `The share of ${products} made with a fault.` },
        { name: 'product', kind: 'choice', default: names[0]!, options: names, says: 'What is ordered. It changes no count.' },
      ],
      measures: [...['made', 'orders waiting', 'orders asked about', 'tokens read', 'called', 'held back'].map(named), ...known.map((one) => one.name)].map((name) => ({ name })),
    },
    init,
    step,
    measures,
    notKnown: counted.filter((one) => !one.known).map(({ name, step }) => ({ name, step })),
    own: [
      'How often the stand-in of a lesson misreads is written in that lesson.',
      `One ${order} in ${FIGURES.hard} is hard, as in the lessons' sets.`,
      `Each ${order} takes a person ${minutes(FIGURES.reads)} to read, and each question ${minutes(FIGURES.answers)} to answer.`,
      'One person reads and answers, and misreads none.',
      `Each ${product} is at each station for ${minutes(FIGURES.station)}.`,
      `The ${named(HOURLY)} and the fault rate are set by hand.`,
      'The hall takes each step to do here what it did in its lesson, whatever the steps before it did. On what your own earlier steps hand it, yours might do otherwise.',
    ],
  };
}
