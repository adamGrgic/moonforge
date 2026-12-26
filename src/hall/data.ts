// What a lesson of the factory works on (docs/factory.md, part 1, "A lesson's data"): its cars or its orders, made from the factory file by
// a seed, and written as one line of Python that stands before the program. There are two sets. Run is given the first, which the learner
// tunes on, and Check has the second as well. Which car has what, which order is hard and how, what the stand-in misreads and how sure it
// is come from the seed alone, and the file gives only the names: so what is right in one factory is right in every one. Pure.
//
// Chance is moonglass's own seeded draw, the one its simulations use. The rest is sums of plain numbers, so every machine makes the same.

import { drawn } from '../../../moonglass/src/core/simulation.ts';
import type { Given } from '../program.ts';
import { MOST_SENT } from '../program.ts';
import type { HallFile } from './file.ts';
import { asData, isNamed } from './file.ts';

/** What a lesson says in its `hall` fence: the step it builds, as `inspect.judge`, and what it works on, by count. */
export type Need = { step: string } & ({ data: 'cars'; good: number; faulty: number } | { data: 'orders'; plain: number; hard: number });

/** The two counts of each kind of data, in the order they are written. */
const COUNTED: Readonly<Record<Need['data'], readonly [string, string]>> = { cars: ['good', 'faulty'], orders: ['plain', 'hard'] };
/** The most cars or orders in one set: with it both sets come to `MOST_OF_DATA` at most, in any factory. A fence that asks for more is refused
 *  as its course is packed. */
export const MOST_IN_A_SET = 400;
const SUCH = '"data: cars good 300 faulty 100" or "data: orders plain 300 hard 100"';

/** Whether something is a need, read from what a course was packed as. */
export function isNeed(said: unknown): said is Need {
  const one = said as Record<string, unknown> | null;
  if (typeof one !== 'object' || one === null || typeof one['step'] !== 'string' || !/^[a-z]+\.[a-z]+$/.test(one['step'])) return false;
  const counts = Object.hasOwn(COUNTED, String(one['data'])) ? COUNTED[one['data'] as Need['data']].map((name) => one[name]) : [];
  return counts.length === 2 && counts.every((n) => Number.isInteger(n) && (n as number) >= 1) && (counts[0] as number) + (counts[1] as number) <= MOST_IN_A_SET;
}

/** A `hall` fence read. It throws a sentence for one that cannot be. */
export function needIn(text: string): Need {
  const said = new Map<string, string>();
  for (const line of text.split('\n').filter((one) => one.trim())) {
    const [, key, value] = /^(step|data):\s*(.+?)\s*$/.exec(line) ?? [];
    if (!key) throw new Error(`its hall fence has the line "${line.trim()}": it has a line "step: inspect.judge" and a line ${SUCH}`);
    if (said.has(key)) throw new Error(`its hall fence says "${key}:" twice: keep one of them`);
    said.set(key, value!);
  }
  const [step, data] = [said.get('step'), said.get('data')];
  if (!step || !/^[a-z]+\.[a-z]+$/.test(step)) throw new Error('its hall fence names no step: write the role and the step, such as "step: inspect.judge"');
  const [, of, one, n, other, m] = /^(\w+) (\w+) (\d+) (\w+) (\d+)$/.exec(data ?? '') ?? [];
  const names = of && Object.hasOwn(COUNTED, of) ? COUNTED[of as Need['data']] : null;
  if (!names || names[0] !== one || names[1] !== other) throw new Error(`its hall fence does not say what the lesson works on: write ${SUCH}`);
  const need = { step, data: of, [one]: Number(n), [other]: Number(m) };
  if (!isNeed(need)) throw new Error(`its hall fence asks for ${n} and ${m}: each is at least 1, and together they are at most ${MOST_IN_A_SET}`);
  return need;
}

// ——— What there is in a set ———

/** One thing seen on a car, as the stand-in says it: what it takes it for, and how sure it is of that. */
export interface Thing {
  what: string;
  taken: 'fault' | 'ordinary';
  sure: number;
}
export interface Car {
  product: string;
  seen: Thing[];
}
/** `answers` says of each car, in the same order, whether it has a fault. */
export interface Cars {
  cars: Car[];
  answers: boolean[];
}
/** One option of an order as the stand-in read it, how sure it is, and how near the word is to an option: 1 where it is one. */
export interface Field {
  option: string;
  word: string;
  sure: number;
  near: number;
}
/** How an order is hard: a word of it is misspelt, or is no option, or it says two words for one option, of which the later one stands. */
export type Kind = 'plain' | 'misspelt' | 'unlisted' | 'twice';
export interface Order {
  words: string;
  product: string;
  kind: Kind;
  /** As the stand-in reads it by itself, and as it does once it was shown an order of the same kind. */
  read: Field[];
  shown: Field[];
}
/** `answers` says of each order, in the same order, the words that were ordered, one for each option. */
export interface Orders {
  orders: Order[];
  answers: string[][];
}

// ——— Chance ———

/** The seeds of the two sets: what the learner tunes on, and what Check judges on. */
const SEEDS = [3, 11] as const;
type Chance = () => number;
const chanceFrom = (seed: number): Chance => {
  let now = seed;
  return () => {
    const [value, next] = drawn(now);
    now = next;
    return value;
  };
};
/** One of `n`, by a number from 0 to 1. */
const one = (n: number, u: number): number => Math.min(n - 1, Math.floor(u * n));
/** Another of `n` than `not`. */
const another = (n: number, not: number, u: number): number => (not + 1 + one(n - 1, u)) % n;
/** All of these from one of them on, and round again. */
const from = <T>(all: readonly T[], u: number): T[] => (all.length ? [...all.slice(one(all.length, u)), ...all.slice(0, one(all.length, u))] : []);
function mixed<T>(all: T[], chance: Chance): T[] {
  for (let at = all.length - 1; at > 0; at -= 1) {
    const to = one(at + 1, chance());
    [all[at], all[to]] = [all[to]!, all[at]!];
  }
  return all;
}

/** How a number is spread: the share of cases that lie below each value, with a straight line between. */
type Spread = readonly (readonly [share: number, value: number])[];
/** The value at a share, in whole hundredths, so that it is the same wherever it is worked out. */
function hundredths(spread: Spread, u: number): number {
  const at = Math.max(1, spread.findIndex(([share]) => u <= share));
  const [[a, low], [b, high]] = [spread[at - 1]!, spread[at]!];
  return Math.round(100 * (low + ((high - low) * (u - a)) / (b - a)));
}

// ——— Cars ———

/** How likely the stand-in thinks it that a thing is a fault, where it is one and where it is none. From a half on it takes it for one. */
const A_FAULT: Spread = [[0, 0.05], [0.14, 0.3], [0.35, 0.7], [1, 0.99]];
const NO_FAULT: Spread = [[0, 0.01], [0.8, 0.3], [0.97, 0.7], [1, 0.95]];

function thing(what: string, fault: boolean, u: number): Thing {
  const likely = hundredths(fault ? A_FAULT : NO_FAULT, u);
  return { what, taken: likely >= 50 ? 'fault' : 'ordinary', sure: Math.max(likely, 100 - likely) / 100 };
}

function carsOf(file: HallFile, good: number, faulty: number, seed: number): Cars {
  const chance = chanceFrom(seed);
  const answers = mixed([...Array<boolean>(good).fill(false), ...Array<boolean>(faulty).fill(true)], chance);
  const cars = answers.map((bad): Car => {
    // As many are drawn for every car, whatever becomes of them, so that no file moves what the next car is given.
    const u = Array.from({ length: 14 }, chance);
    const faults = bad ? (u[1]! < 0.25 ? 2 : 1) : 0;
    const others = Math.min(3 - faults, u[2]! < 0.3 ? 0 : u[2]! < 0.7 ? 1 : 2);
    const two = (list: readonly string[], a: number, b: number): string[] => [list[one(list.length, a)]!, list[another(list.length, one(list.length, a), b)]!];
    const seen = [
      ...two(file.faults, u[3]!, u[4]!).slice(0, faults).map((what, k) => ({ at: u[7 + k]!, is: thing(what, true, u[10 + k]!) })),
      ...two(file.ordinary, u[5]!, u[6]!).slice(0, others).map((what, k) => ({ at: 1 - u[7 + k]!, is: thing(what, false, u[12 + k]!) })),
    ];
    return { product: file.products[one(file.products.length, u[0]!)]!.name, seen: seen.sort((a, b) => a.at - b.at).map(({ is }) => is) };
  });
  return { cars, answers };
}

// ——— Orders ———

/** How often the stand-in reads another option than was ordered, and how often it says the word as it stands, which is no option: by itself,
 *  and once it was shown an order of that kind. One draw decides both, so an example never makes a reading worse. */
const MISREADS: Readonly<Record<Kind, { read: readonly [other: number, asItStands: number]; shown: readonly [other: number, asItStands: number] }>> = {
  plain: { read: [0.03, 0], shown: [0.03, 0] },
  misspelt: { read: [0.25, 0.45], shown: [0.08, 0.12] },
  unlisted: { read: [0.6, 0.4], shown: [0.15, 0.85] },
  twice: { read: [0.55, 0], shown: [0.12, 0] },
};
/** How sure it is where it read what the order says, and where it read another option. */
const SURE: Spread = [[0, 0.45], [0.1, 0.7], [0.3, 0.85], [1, 0.99]];
const UNSURE: Spread = [[0, 0.3], [0.5, 0.6], [0.85, 0.8], [1, 0.95]];
/** How near a misspelt word is to an option, and how near one is that is none. */
const NEAR: Spread = [[0, 0.55], [0.2, 0.75], [1, 0.95]];
const FAR: Spread = [[0, 0.1], [0.7, 0.5], [1, 0.8]];

/** Words that are no option, tried in turn until one is none of this product's. */
const NO_OPTION = ['Vintage', 'Fancy', 'Festive', 'Deluxe', 'Rustic', 'Modern', 'Special', 'Usual'];
/** How an order is worded. The last has no word but the order's own, for a file that has one of the others as an option. */
const WORDED: readonly (readonly [string, string, string])[] = [['One ', ', please: ', ', sorry, '], ['Please make one ', ': ', ', no, '], ['We need one ', ': ', ', sorry, '], ['', ': ', ', ']];
/** Longer than a word of a file may be, so that no word of one is made of it. */
const LONGER = 25;

/** Ways to misspell a word: two letters change places, one is left out, one is there twice. */
function* misspellings(word: string, way: number, place: number): Generator<string> {
  const letters = [...word];
  const isLetter = (at: number) => /^\p{L}$/u.test(letters[at] ?? '');
  for (const at of from(letters.map((_, k) => k).slice(1).filter(isLetter), place)) {
    const swapped = at > 1 && isLetter(at - 1) ? [[...letters.slice(0, at - 1), letters[at], letters[at - 1], ...letters.slice(at + 1)]] : [];
    for (const made of from([...swapped, letters.toSpliced(at, 1), letters.toSpliced(at, 0, letters[at]!)], way)) if (made.join('') !== word) yield made.join('');
  }
  yield `${letters[0]!}${word}`;
  yield `${word}${letters.findLast((one) => /^\p{L}$/u.test(one))!.repeat(LONGER)}`;
}
function* strangers(u: number): Generator<string> {
  yield* from(NO_OPTION, u);
  yield `Vintag${'e'.repeat(LONGER)}`;
}
/** The first of these that will do; the first of all where none does. */
function fitting<T>(all: Iterable<T>, does: (one: T) => boolean): T {
  let first: { is: T } | null = null;
  for (const each of all) {
    if (does(each)) return each;
    first ??= { is: each };
  }
  return first!.is;
}

/** An order with how its sentence was made: which wording it has, and which option is hard or misread, with the words it says for that one.
 *  Of every other option the sentence, both readings and the answer have one and the same word. */
type Made = Order & { way: number; at: number; said: string[] };

function ordersOf(file: HallFile, plain: number, hard: number, seed: number): { orders: Made[]; answers: string[][] } {
  const chance = chanceFrom(seed);
  const HARD: readonly Kind[] = ['misspelt', 'unlisted', 'twice'];
  const kinds = mixed([...Array<Kind>(plain).fill('plain'), ...Array.from({ length: hard }, (_, k) => HARD[k % HARD.length]!)], chance);
  const answers: string[][] = [];
  const orders = kinds.map((kind): Made => {
    const u = Array.from({ length: 21 }, chance);
    const product = file.products[one(file.products.length, u[0]!)]!;
    const options = Object.entries(product.options);
    const chosen = options.map(([, words], k) => one(words.length, u[9 + k]!));
    const ordered = options.map(([, words], k) => words[chosen[k]!]!);
    // The one option that is hard, or misread: one with a choice, which every product of a right file has.
    const open = options.flatMap(([, words], k) => (words.length > 1 ? [k] : []));
    const at = open[one(open.length, u[1]!)]!;
    const [words, meant] = [options[at]![1], ordered[at]!];

    const sentence = (way: number, said: readonly string[]) => {
      const [before, after, instead] = WORDED[way]!;
      return `${before}${product.name}${after}${ordered.map((word, k) => (k === at ? said.join(instead) : word)).join(', ')}.`;
    };
    /** Whether an order names what it says and nothing else, by the rule it is read by. */
    const isClear = (way: number, said: readonly string[]) => {
      const whole = sentence(way, said);
      return options.every(([, all], k) => all.every((word) => isNamed(word, whole) === (k === at ? said : [ordered[k]!]).includes(word)));
    };
    const bare = WORDED.length - 1;
    const clear = (said: readonly string[]) => isClear(bare, said);
    const said =
      kind === 'misspelt' ? [fitting(misspellings(meant, u[5]!, u[6]!), (word) => clear([word]))]
      : kind === 'unlisted' ? [fitting(strangers(u[5]!), (word) => clear([word]))]
      : kind === 'twice' ? [fitting(from(words.filter((word) => word !== meant), u[5]!), (word) => clear([word, meant])), meant]
      : [meant];
    const way = fitting([one(WORDED.length, u[7]!), bare], (each) => isClear(each, said));
    const whole = sentence(way, said);
    if (kind === 'unlisted') ordered[at] = said[0]!;
    answers.push(ordered);

    const reading = ([other, asItStands]: readonly [number, number]): Field[] => {
      const wrong = u[2]! < other;
      const asIs = !wrong && u[2]! < other + asItStands;
      const word = wrong ? (kind === 'twice' ? said[0]! : words[another(words.length, chosen[at]!, u[8]!)]!) : asIs ? said[0]! : meant;
      const sure = hundredths(wrong ? UNSURE : SURE, u[3]!);
      const near = asIs ? hundredths(kind === 'unlisted' ? FAR : NEAR, u[4]!) : 100;
      // It is never less sure of the rest than of that one, so that a product of many options is no harder than one of few.
      return options.map(([option], k) => (k === at ? { option, word, sure: sure / 100, near: near / 100 } : { option, word: ordered[k]!, sure: Math.max(sure, hundredths(SURE, u[15 + k]!)) / 100, near: 1 }));
    };
    return { words: whole, product: product.name, kind, read: reading(MISREADS[kind].read), shown: reading(MISREADS[kind].shown), way, at, said };
  });
  return { orders, answers };
}

/** The two sets of a lesson: the one the learner tunes on, and the one Check judges on. */
export function setsOf(file: HallFile, need: Need): (Cars | Orders)[] {
  return SEEDS.map((seed) => {
    if (need.data === 'cars') return carsOf(file, need.good, need.faulty, seed);
    const { orders, answers } = ordersOf(file, need.plain, need.hard, seed);
    return { orders: orders.map(({ way: _, at: __, said: ___, ...order }) => order), answers };
  });
}

// ——— The line before a program ———

/** The most bytes the two lines come to. What is left of a program (`MOST_SENT`) is for the learner's code and the lesson's tests. */
export const MOST_OF_DATA = MOST_SENT - 64 * 1024;

/** A list in which each thing stands once, and where in it one stands. */
function listed(): { all: string[]; at(one: string): number } {
  const places = new Map<string, number>();
  const all: string[] = [];
  return { all, at: (one) => places.get(one) ?? (places.set(one, all.length), all.push(one) - 1) };
}
const whole = (part: number): number => Math.round(part * 100);

// What Python makes a set of again. It uses no name of Python's own, such as `zip`: the second line comes after the learner's code, which may
// have made something else of one.
const CARS_BACK =
  'lambda words, all: {"cars": [{"product": words[product], "seen": [{"what": words[n // 200], "taken": "fault" if n % 2 else "ordinary", "sure": n // 2 % 100 / 100} for n in seen]} for product, bad, seen in all], ' +
  '"answers": [bad == 1 for product, bad, seen in all]}';
/** Each field of an order is made nine things: its option, the words the order says, the word ordered, and the word, how sure and how near of
 *  each reading. */
const FIELDS_BACK = '[[fields[n // 10000][0], [fields[n // 10000][1]], fields[n // 10000][1], fields[n // 10000][1], n // 100 % 100, 100, fields[n // 10000][1], n % 100, 100] for n in ';
const readingBack = (from: number): string => `[{"option": words[one[0]], "word": words[one[${from}]], "sure": one[${from + 1}] / 100, "near": one[${from + 2}] / 100} for one in order]`;
const ORDERS_BACK =
  'lambda words, fields, ways, all: (lambda all: {"orders": [{"words": ways[way][0] + words[product] + ways[way][1] + ", ".join([ways[way][2].join([words[at] for at in one[1]]) for one in order]) + ".", ' +
  `"product": words[product], "kind": words[kind], "read": ${readingBack(3)}, "shown": ${readingBack(6)}} for way, product, kind, order in all], ` +
  `"answers": [[words[one[2]] for one in order] for way, product, kind, order in all]})([[way, product, kind, ${FIELDS_BACK}before] + [odd] + ${FIELDS_BACK}after]] for way, product, kind, before, odd, after in all])`;

/** A set as one line of Python, in few bytes, for a program may hold no more than `MOST_SENT`. Each word stands in it once, in a list, and is
 *  named by its place. A thing seen on a car, and a field of an order that both readings have right, is one number: which it is, and then how
 *  sure the stand-in is, in two digits each time. */
function lineOf(before: string, json: string, set: Cars | { orders: Made[]; answers: string[][] }): string {
  const words = listed();
  const { at } = words;
  let back = CARS_BACK;
  let rest: unknown[];
  if ('cars' in set) rest = [set.cars.map(({ product, seen }, k) => [at(product), set.answers[k] ? 1 : 0, seen.map(({ what, taken, sure }) => at(what) * 200 + whole(sure) * 2 + (taken === 'fault' ? 1 : 0))])];
  else {
    back = ORDERS_BACK;
    const fields = listed();
    const { answers } = set;
    const all = set.orders.map(({ way, product, kind, read, shown, at: odd, said }, k) => {
      const both = read.map(({ option, word, sure }, nth) => fields.at(JSON.stringify([at(option), at(word)])) * 10000 + whole(sure) * 100 + whole(shown[nth]!.sure));
      const [one, other] = [read[odd]!, shown[odd]!];
      const hard = [at(one.option), said.map(at), at(answers[k]![odd]!), at(one.word), whole(one.sure), whole(one.near), at(other.word), whole(other.sure), whole(other.near)];
      return [way, at(product), at(kind), both.slice(0, odd), hard, both.slice(odd + 1)];
    });
    rest = [fields.all.map((one) => JSON.parse(one) as unknown), WORDED, all];
  }
  // Each word is made data by itself, and the whole once more: so Python reads back the very word, whatever letters it has.
  const data = `[[${words.all.map(asData).join(',')}],${JSON.stringify(rest).slice(1)}`;
  return `${before}(${back})(*${json}.loads(${asData(data)}))`;
}

/** The lines a lesson's program is given: `HALL`, the first set, before it, and `_UNSEEN`, the second, among the tests. The second brings no
 *  name but its own, for what the learner called `json` is theirs. */
export function dataLines(file: HallFile, need: Need): Given {
  const [first, second] = SEEDS.map((seed) => (need.data === 'cars' ? carsOf(file, need.good, need.faulty, seed) : ordersOf(file, need.plain, need.hard, seed)));
  return { first: lineOf('import json; HALL = ', 'json', first!), second: lineOf('_UNSEEN = ', '__import__("json")', second!) };
}
