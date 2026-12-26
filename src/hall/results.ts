// The two forms of a result (docs/factory.md, part 4): the few whole numbers a right Check hands over. They are the learner's own. A line
// of theirs can write one too, so one that was read is held to its form by `resultProblems` before anything is made of it. Pure.

import { asData } from './file.ts';

/** How many bad ones got by, and how many good ones were stopped. `roles.json` says what is bad and what is good for each step. */
export interface Sorting {
  readonly bad: number;
  /** Of the bad ones, those that got by. */
  readonly missed: number;
  readonly good: number;
  /** Of the good ones, those that were stopped. */
  readonly stopped: number;
}

/** What a reader made of so many orders. */
export interface Readings {
  readonly orders: number;
  /** Read as another option than was ordered. */
  readonly wrong: number;
  /** Read as a word that is no option. */
  readonly unlisted: number;
  /** All the reader was given for these orders, in the pieces of text a model reads. */
  readonly tokens: number;
  /** How it read order 1: the word it read for each field, by the field's name. */
  readonly first: Readonly<Record<string, string>>;
}

export type Result = Sorting | Readings;

const SORTING = ['bad', 'missed', 'good', 'stopped'] as const satisfies readonly (keyof Sorting)[];
const READINGS = ['orders', 'wrong', 'unlisted', 'tokens', 'first'] as const satisfies readonly (keyof Readings)[];
/** Each count that is a part of another, with the whole it is of. */
const PARTS = [['missed', 'bad'], ['stopped', 'good'], ['wrong', 'orders'], ['unlisted', 'orders']] as const;

type Thing = Record<string, unknown>;
const isThing = (value: unknown): value is Thing => typeof value === 'object' && value !== null && !Array.isArray(value);
/** The most letters of anything in a result that a sentence quotes. */
const MOST_QUOTED = 60;
const shown = (value: unknown): string => {
  if (Array.isArray(value)) return 'a list';
  if (typeof value === 'object' && value !== null) return 'an object';
  if (typeof value !== 'string') return String(value);
  return asData(value.length > MOST_QUOTED ? `${value.slice(0, MOST_QUOTED)}…` : value);
};
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

/** What is wrong with a result that was read, each in a sentence; none where it is a `Result`. One with `orders` is held to the form of a
 *  reader's, as the hall tells the two apart, and any other to that of what sorts. */
export function resultProblems(result: unknown): string[] {
  if (!isThing(result)) return [`The result is ${shown(result)}, and should be an object with its counts by name.`];
  const has = (field: string) => Object.hasOwn(result, field);
  const fields: readonly string[] = has('orders') ? READINGS : SORTING;
  if (!has('orders') && !has('bad')) return [`The result has neither "bad" nor "orders". It has ${SORTING.join(', ')}, or else ${READINGS.join(', ')}.`];

  const all = Object.keys(result).filter((field) => !fields.includes(field)).map((field) => `The result has a field ${shown(field)}, which is none of ${fields.join(', ')}. Leave it out.`);
  for (const field of fields) {
    if (!has(field)) all.push(`The result has no "${field}". It has ${fields.join(', ')}, all of them.`);
    else if (field === 'first') all.push(...firstProblems(result[field]));
    else if (!isCount(result[field])) all.push(`"${field}" is ${shown(result[field])}, and should be a whole number, 0 or more.`);
    // The hall divides by it: what an order costs to read is the tokens for each.
    else if (field === 'orders' && result[field] === 0) all.push('"orders" is 0, and should be 1 or more: with no order read there is nothing to measure.');
  }

  const count = (field: string): number | null => {
    const value = fields.includes(field) && has(field) ? result[field] : null;
    return isCount(value) ? value : null;
  };
  let within = true;
  for (const [part, whole] of PARTS) {
    const [some, of] = [count(part), count(whole)];
    if (some === null || of === null || some <= of) continue;
    within = false;
    all.push(`"${part}" is ${some} and "${whole}" is ${of}: a part is never above its whole.`);
  }
  const [orders, wrong, unlisted] = [count('orders'), count('wrong'), count('unlisted')];
  if (within && orders !== null && wrong !== null && unlisted !== null && wrong + unlisted > orders)
    all.push(`"wrong" and "unlisted" are ${wrong + unlisted} together and "orders" is ${orders}: an order is misread in one way or the other, and never counted in both.`);
  return all;
}

/** What is wrong with how order 1 was read. */
function firstProblems(first: unknown): string[] {
  if (!isThing(first)) return [`"first" is ${shown(first)}, and should be an object with the word read for each field, by the field's name.`];
  const read = Object.entries(first);
  if (!read.length) return ['"first" is empty, and should have the word read for each field, by the field\'s name.'];
  return read.flatMap(([field, word]) => (typeof word === 'string' && word.trim() ? [] : [`"first" has ${shown(word)} for ${shown(field)}, and should have the word that was read.`]));
}
