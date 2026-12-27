// The factory file (docs/factory.md, part 2): what one is, and what is wrong with one. `hallProblems` answers sentences, each with the
// place in the file and what would fit, and none where the file is right. The rule an order is read by is here as well, since the check
// tells options apart by it, and so is the one way a word of a file is written into anything else. Pure: nothing in a file is run.

import { faultsOf, tidied } from '../names.ts';

export const SHAPES = ['press', 'cell', 'booth', 'belt', 'tank', 'drum', 'rack', 'desk', 'gate', 'bay', 'arm', 'room', 'cabinet', 'screen', 'track'] as const;
export const TINTS = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'violet', 'grey'] as const;
export const MARKS = ['square', 'dot', 'ring', 'bar', 'diamond'] as const;
export type Shape = (typeof SHAPES)[number];
export type Tint = (typeof TINTS)[number];
export type Mark = (typeof MARKS)[number];

/** What the lessons speak of, each with a word that would do for it. */
const SPOKEN = { product: 'car', products: 'cars', order: 'work order', orders: 'work orders', fault: 'fault', faults: 'faults', worker: 'line worker', workers: 'line workers' };
export type Spoken = keyof typeof SPOKEN;
export const WORDS = Object.keys(SPOKEN) as Spoken[];

export interface Material {
  id: string;
  name: string;
  mark: Mark;
  tint: Tint;
}
export interface Station {
  id: string;
  name: string;
  /** Finishes "The Stamping press …". */
  does: string;
  shape: Shape;
  tint: Tint;
}
export interface Product {
  id: string;
  name: string;
  mark: Mark;
  tint: Tint;
  /** Each option by its name, with the words an order may choose from. */
  options: Record<string, string[]>;
}
export interface Area {
  name: string;
  does: string;
  shape: Shape;
  tint: Tint;
  /** The name of each step of its role, by the step's id. */
  steps: Record<string, string>;
  /** The id of the station it works at, where its role asks for one. */
  at?: string;
  /** What it puts in place, where its role asks for it. */
  places?: string;
}
/** A factory file that `hallProblems` finds nothing wrong with, read as JSON. */
export interface HallFile {
  hall: 1;
  name: string;
  makes: string;
  says: string;
  words: Record<Spoken, string>;
  materials: Material[];
  line: Station[];
  products: Product[];
  faults: string[];
  ordinary: string[];
  /** One for each role, by the role's id. */
  areas: Record<string, Area>;
}

/** One step of a role, as the package's `roles.json` has it. One that is only an outline yet has `is` alone. */
export interface RoleStep {
  is: string;
  does?: 'reads' | 'asks' | 'calls' | 'holds' | 'counts';
  /** The steps of its role it does its part beside. */
  needs?: string[];
  /** The measures it lights, where it counts. */
  lights?: string[];
  /** The form of its result, where it acts. */
  gives?: 'readings' | 'sorting';
  bad?: string;
  good?: string;
  says?: string;
}
export interface Role {
  is: string;
  /** What its area says besides what every area does, each with what it is. */
  besides?: Record<string, string>;
  /** In the order of the lessons. */
  steps: Record<string, RoleStep>;
}
/** The package's `roles.json`: its version, and each role by its id. */
export interface Roles {
  roles: number;
  [role: string]: Role | number;
}
/** The roles themselves, in their order. */
export const rolesOf = (roles: Roles): [string, Role][] => Object.entries(roles).filter((one): one is [string, Role] => typeof one[1] === 'object');

// ——— The rule an order is read by ———

/** The words of a text as an order is read: capitals and what stands between words are left out. */
export const wordsOf = (text: string): string[] =>
  text.normalize('NFC').toLowerCase().replace(/’/g, "'").match(/[\p{L}\p{M}\p{N}]+(?:'[\p{L}\p{M}\p{N}]+)*/gu) ?? [];

/** Whether an order names an option: all the option's words stand in the order, wherever they stand. An option of no words is never named. */
export function isNamed(option: string, order: string): boolean {
  const [wanted, there] = [wordsOf(option), new Set(wordsOf(order))];
  return wanted.length > 0 && wanted.every((word) => there.has(word));
}

// ——— A word of a file is data ———

/** What JSON leaves as it is, and could still end a line, a fence or a marked block, or not be seen by who reads it. */
const LOOSE = /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}<>`]/gu;

/** A word of a file as it is written into a program, a lesson, a refusal or a message to an agent: JSON in quotation marks, on one line,
 *  with nothing in it that ends what it stands in. Read as JSON it is the same word again. */
export const asData = (word: string): string =>
  JSON.stringify(word).replace(LOOSE, (one) => Array.from({ length: one.length }, (_, k) => `\\u${one.charCodeAt(k).toString(16).padStart(4, '0')}`).join(''));

/** The most letters of a word that a refusal quotes. */
const MOST_QUOTED = 60;
const lettersOf = (text: string): number => [...text].length;
const quoted = (text: string): string => asData(lettersOf(text) > MOST_QUOTED ? `${[...text].slice(0, MOST_QUOTED).join('')}…` : text);

/** Anything read from a file, as a refusal says it. */
const shown = (value: unknown): string =>
  typeof value === 'string' ? quoted(value) : Array.isArray(value) ? 'a list' : value !== null && typeof value === 'object' ? 'an object' : JSON.stringify(value);

type Path = readonly (string | number)[];
/** A place in the file, as `products[1].options.colour`. A name of the file's own that is no plain word is quoted. */
const placeOf = (path: Path): string =>
  path.map((one, at) => (typeof one === 'number' ? `[${one}]` : /^[a-z][a-z0-9-]{0,23}$/i.test(one) ? `${at ? '.' : ''}${one}` : `[${quoted(one)}]`)).join('') || 'The file';

const COUNTS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const count = (n: number): string => COUNTS[n] ?? String(n);
const listed = (all: readonly string[], or = 'and'): string => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} ${or} ${all.at(-1)}`);

// ——— Whether it is JSON ———

/** How deep a file may go before it is not read on. A factory file goes five deep. */
const DEEPEST = 12;

/** Why a text could not be read, and where in it. */
class Stopped extends Error {
  at: number;
  constructor(at: number, says: string) {
    super(says);
    this.at = at;
  }
}
interface Repeated {
  path: Path;
  key: string;
  times: number;
}

/** Reads a text as JSON does, for what `JSON.parse` does not say: where it goes wrong and what would mend it, and each key that stands more
 *  than once in one object. It throws `Stopped` for what is not JSON. */
function keysTwice(text: string): Repeated[] {
  const twice: Repeated[] = [];
  let at = 0;
  const stop = (says: string, where = at): never => {
    throw new Stopped(where, says);
  };
  const taken = (what: RegExp): string => {
    what.lastIndex = at;
    return what.exec(text)?.[0] ?? '';
  };
  const space = () => void (at += taken(/[ \t\n\r]*/y).length);
  /** What stands here, as a refusal says it. */
  const here = (): string => {
    const words = taken(/"(?:[^"\\\n\r]|\\.)*/y);
    if (words) return quoted(words.slice(1));
    const word = taken(/[\p{L}\p{N}_$.+-]+|./suy);
    return /^[{}[\]:,]$/.test(word) ? word : quoted(word);
  };

  const string = (): string => {
    const from = at;
    at += 1;
    for (;;) {
      at += taken(/[^"\\\u0000-\u001f]*/y).length;
      const next = text[at];
      if (next === '"') {
        at += 1;
        return JSON.parse(text.slice(from, at)) as string;
      }
      if (next === undefined || next === '\n' || next === '\r') stop('a text begins that is not closed on its line. End it with ", and write a new line within it as \\n', from);
      const escape = taken(/\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4})/y);
      if (!escape) stop(next === '\\' ? 'a backslash stands before what JSON has no escape for. Write a backslash itself as \\\\' : 'a tab or another mark that is not seen stands in a text. Leave it out');
      at += escape.length;
    }
  };

  /** What stands between two brackets, each read by `one`, with a comma between them. */
  const many = (close: '}' | ']', one: (nth: number) => void) => {
    at += 1;
    space();
    for (let nth = 0; text[at] !== close; nth += 1) {
      one(nth);
      space();
      const next = text[at];
      if (next === close) break;
      if (next === undefined) stop(`the file ends, and a ${close} is missing`);
      if (next === '}' || next === ']') stop(`a ${close} is missing before ${next}`);
      if (next !== ',') stop(`a comma is missing before ${here()}`);
      at += 1;
      space();
      if (text[at] === close) stop(`a comma stands before ${close} with nothing after it. Take that comma out`);
    }
    at += 1;
  };

  const value = (path: Path) => {
    space();
    if (path.length > DEEPEST) stop('');
    const next = text[at];
    if (next === '"') return void string();
    if (next === '[') return many(']', (nth) => value([...path, nth]));
    if (next === '{') {
      const seen = new Map<string, number>();
      many('}', () => {
        if (text[at] === undefined) stop('the file ends, and a } is missing');
        if (text[at] !== '"') stop(`the name of a field, in quotation marks, should stand where ${here()} is`);
        const key = string();
        seen.set(key, (seen.get(key) ?? 0) + 1);
        space();
        if (text[at] !== ':') stop(`a colon is missing after ${quoted(key)}`);
        at += 1;
        value([...path, key]);
      });
      for (const [key, times] of seen) if (times > 1) twice.push({ path, key, times });
      return;
    }
    const plain = taken(/(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)(?![\p{L}\p{N}_$.+-])/uy);
    if (plain) return void (at += plain.length);
    if (!path.length) stop(`a factory file begins with {, and here stands ${here()}`);
    if (next === undefined) stop('the file ends where a value should stand');
    if (/[}\],:]/.test(next!)) stop(`a value is missing before ${next}`);
    stop(`${here()} is no value that JSON has. Write words in quotation marks`);
  };

  value([]);
  space();
  if (at < text.length) stop(`the file's one value has ended, and after it stands ${here()}. Take out what is after the end`);
  return twice;
}

// ——— What each thing in a file is ———

/** A text of the file. A `name` is plain words in sentence case; `words` are plain; and what is `told`, a description, may hold any
 *  letter or mark, since it is only ever data. */
interface Kind {
  how: 'name' | 'words' | 'told';
  most: number;
  /** What is at most so long. */
  is: string;
  /** What would fit, as a sentence goes on after a colon. */
  fits: string;
}
const MOST_NAME = 24;
const name = (such: string, most = MOST_NAME): Kind => ({ how: 'name', most, is: 'a name', fits: `a name is plain words in sentence case, such as "${such}"` });
const does = (who: string, such: string): Kind => ({ how: 'told', most: 80, is: 'what it does', fits: `it finishes "The ${who} …", such as "${such}"` });

const MAKES: Kind = { how: 'words', most: 24, is: 'what it makes', fits: 'it is what the factory makes, in the plural and in plain words, such as "cars"' };
const SAYS: Kind = { how: 'words', most: 160, is: 'what it says', fits: 'it is one sentence in plain words, such as "Steel comes in at one end and cars leave at the other."' };
const OPTION: Kind = { how: 'words', most: MOST_NAME, is: 'a name', fits: 'the name of an option is plain words, such as "colour"' };
const FAULTS = 'name two to twelve things that can be wrong with a product, such as "A scratch in the paint"';
const ORDINARY = 'name two to twelve things seen on a product that are no fault, such as "Dust on the roof"';
const FAULT: Kind = { how: 'told', most: 80, is: 'a fault', fits: 'a fault is told in words, such as "A scratch in the paint"' };
const SEEN: Kind = { how: 'told', most: 80, is: 'a thing seen', fits: 'a thing seen is told in words, such as "Dust on the roof"' };
const ID = 'an id is lower case letters, digits and -, at most 24, such as "paint"';
const isId = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9-]{1,24}$/.test(value);

/** What makes a text markup, or no one line: neither is plain words. */
const MARKUP = /[{}<>*_`#[\]|\p{Cc}\p{Zl}\p{Zp}]/u;
const ADDRESS = /:\/\/|\bwww\./i;
/** Written in capitals, as `PAINT SHOP` and `ESTATE` are. `LED lamp` and `SUV` are names. */
const isLoud = (text: string): boolean => /\p{Lu}{5}/u.test(text) || (text.includes(' ') && !/\p{Ll}/u.test(text) && /\p{Lu}{2}/u.test(text));
const isName = (text: string): boolean => /^\p{L}[\p{L}\p{M} '’,-]*$/u.test(text) && !isLoud(text) && !faultsOf(text).length;

/** What is wrong with a text, as it goes on after its place in the file; null where nothing is. */
function wrongIn(value: unknown, kind: Kind): string | null {
  if (typeof value !== 'string') return `is ${shown(value)}: ${kind.fits}.`;
  if (!/\p{L}/u.test(value)) return value.trim() ? `is ${quoted(value)}, which has no words in it: ${kind.fits}.` : `is empty: ${kind.fits}.`;
  const letters = lettersOf(value);
  if (letters > kind.most) return `has ${letters} letters: ${kind.is} is at most ${kind.most}.`;
  if (/\p{Cs}/u.test(value)) return `is ${quoted(value)}, which holds half of a letter. Write that letter whole, or leave it out.`;
  if (ADDRESS.test(value)) return `is ${quoted(value)}: a factory file holds no address. Leave it out.`;
  // A name such as "ESTATE_V2" is no plain words to begin with, and is said to be that.
  if (/\p{N}/u.test(value) && !(kind.how === 'name' && /[^\p{L}\p{M}\p{N} '’,.-]/u.test(value))) {
    return `is ${quoted(value)}: a factory file holds no number but its version. Say it in words, or leave it out.`;
  }
  if (kind.how === 'name' && !isName(value)) {
    const better = tidied(value);
    return `is ${quoted(value)}: ${isName(better) ? `a name is plain words in sentence case, such as ${quoted(better)}` : kind.fits}.`;
  }
  if (kind.how === 'words' && (MARKUP.test(value) || value !== value.trim())) return `is ${quoted(value)}, which has markup, a brace, a new line or a space at an end: ${kind.fits}.`;
  return null;
}

// ——— The check ———

type Look = (path: Path, value: unknown) => void;
/** A field a thing has to have: what would fit it, and what looks at it where it is there. */
interface Field {
  fits: string;
  look: Look;
}
type Thing = Record<string, unknown>;
const isThing = (value: unknown): value is Thing => typeof value === 'object' && value !== null && !Array.isArray(value);
const own = (thing: unknown, key: string): unknown => (isThing(thing) && Object.hasOwn(thing, key) ? thing[key] : undefined);

interface Several {
  least: number;
  most: number;
  one: string;
  many: string;
  fits: string;
}
const LISTS = {
  materials: { least: 1, most: 6, one: 'material', many: 'materials', fits: 'a factory has one to six materials' },
  line: { least: 2, most: 8, one: 'station', many: 'stations', fits: 'a line has two to eight stations' },
  products: { least: 1, most: 6, one: 'product', many: 'products', fits: 'a factory has one to six products' },
  faults: { least: 2, most: 12, one: 'thing', many: 'things', fits: FAULTS },
  ordinary: { least: 2, most: 12, one: 'thing', many: 'things', fits: ORDINARY },
  words: { least: 1, most: 8, one: 'word', many: 'words', fits: 'an option has one to eight words' },
} satisfies Record<string, Several>;
const MOST_OPTIONS = 6;
const OPTIONS = 'a product has one to six options, each with its words, such as "colour": ["White", "Red"]';

/** A word of an option, and the option it is of. */
interface Choice {
  option: string;
  word: string;
}
/** The name of an option within a sentence: one plain word as it is, anything else as data. */
const aOf = (option: string): string => `${/^[aeiou]/i.test(option) ? 'an' : 'a'} ${/^\p{L}{1,24}$/u.test(option) ? option : quoted(option)}`;
const asA = ({ option }: Choice): string => `as ${aOf(option)}`;

/** Words that an order may choose, one of each option, which together name a word that was not chosen: "Dark blue" and "Light leather" name
 *  "Light blue" too. The fewest that do, or null. */
function namedBesides(all: readonly Choice[], missed: Choice): Choice[] | null {
  const wanted = [...new Set(wordsOf(missed.word))];
  const others = all.filter((one) => one !== missed);
  // Where its option has no other word, it is chosen in every order.
  if (!others.some((one) => one.option === missed.option)) return null;
  const parts = new Map<string, { gives: number; one: Choice }[]>();
  for (const one of others) {
    const there = new Set(wordsOf(one.word));
    const gives = wanted.reduce((sum, word, k) => (there.has(word) ? sum | (1 << k) : sum), 0);
    if (gives) parts.set(one.option, [...(parts.get(one.option) ?? []), { gives, one }]);
  }
  let reached = new Map<number, Choice[]>([[0, []]]);
  for (const choices of parts.values()) {
    const next = new Map(reached);
    for (const [had, by] of reached) {
      for (const { gives, one } of choices) {
        const now = had | gives;
        if (now !== had && by.length + 1 < (next.get(now)?.length ?? Infinity)) next.set(now, [...by, one]);
      }
    }
    reached = next;
  }
  return reached.get((1 << wanted.length) - 1) ?? null;
}

/** What is wrong with a file that is JSON, in the order it is written down here. */
function wrongWith(file: unknown, roles: Roles): string[] {
  const all: string[] = [];
  const say = (path: Path, says: string) => void all.push(`${placeOf(path)} ${says}`);

  const text = (kind: Kind): Field => ({
    fits: kind.fits,
    look: (path, value) => {
      const wrong = wrongIn(value, kind);
      if (wrong) say(path, wrong);
    },
  });
  const oneOf = (what: string, these: readonly string[]): Field => {
    const fits = `${what} is one of ${listed(these, 'or')}`;
    return { fits, look: (path, value) => void (these.includes(value as string) || say(path, `is ${shown(value)}: ${fits}.`)) };
  };
  const [SHAPE, TINT, MARK] = [oneOf('a shape', SHAPES), oneOf('a tint', TINTS), oneOf('a mark', MARKS)];
  const ANY_ID: Field = { fits: ID, look: (path, value) => void (isId(value) || say(path, `is ${shown(value)}: ${ID}.`)) };

  /** Looks at a thing with these fields and no others. `missing` is what is said of one that is not there. */
  const things = (what: string, fields: Record<string, Field>, missing = (_: string, field: Field) => field.fits): Look => (path, value) => {
    if (!isThing(value)) return say(path, `is ${shown(value)}, and should be an object with ${listed(Object.keys(fields))}.`);
    for (const key of Object.keys(value)) if (!Object.hasOwn(fields, key)) say(path, `has a field ${quoted(key)} that ${what} does not have. Leave it out.`);
    for (const [key, field] of Object.entries(fields)) {
      if (Object.hasOwn(value, key)) field.look([...path, key], value[key]);
      else if (path.length) say(path, `has no "${key}": ${missing(key, field)}.`);
      else say([key], `is missing: ${missing(key, field)}.`);
    }
  };
  const several = ({ least, most, one, many, fits }: Several, look: Look): Field => ({
    fits,
    look: (path, value) => {
      if (!Array.isArray(value)) return say(path, `is ${shown(value)}, and not a list: ${fits}.`);
      if (!value.length) return say(path, `is empty: ${fits}.`);
      if (value.length < least || value.length > most) say(path, `has ${count(value.length)} ${value.length === 1 ? one : many}: ${fits}.`);
      value.slice(0, most).forEach((each, at) => look([...path, at], each));
    },
  });
  /** A list of things with ids, each used once in it. */
  const withIds = (kind: Several, look: Look): Field => {
    const list = several(kind, look);
    return {
      fits: list.fits,
      look: (path, value) => {
        list.look(path, value);
        if (!Array.isArray(value)) return;
        const ids = value.slice(0, kind.most).map((one) => own(one, 'id')).filter(isId);
        for (const id of new Set(ids)) {
          const times = ids.filter((one) => one === id).length;
          if (times > 1) say(path, `has ${count(times)} ${kind.many} with the id "${id}". An id is used once in its list.`);
        }
      },
    };
  };

  /** Whether an order can tell the words of a product's options apart, by the rule it is read by. */
  const apart = (path: Path, choices: readonly Choice[]) => {
    const before = all.length;
    choices.forEach((later, at) => {
      for (const one of choices.slice(0, at)) {
        const [inLater, inOne] = [isNamed(one.word, later.word), isNamed(later.word, one.word)];
        if (!inLater && !inOne) continue;
        const [first, second] = inLater ? [one, later] : [later, one];
        const within = first.option === second.option;
        const where = within ? [...path, first.option] : path;
        const [a, b] = [quoted(first.word), quoted(second.word)];
        if (!inLater || !inOne) {
          say(where, `has ${within ? `${a} and ${b}` : `${a} ${asA(first)} and ${b} ${asA(second)}`}, and an order for the second names the first too. Use words that are not within one another.`);
        } else if (within) {
          say(where, `has ${a === b ? `${a} twice` : `${a} and ${b}, which an order cannot tell apart, since capitals are left out`}: use a word once in a product.`);
        } else {
          say(where, `has ${a} ${asA(first)} and ${a === b ? '' : `${b} `}${asA(second)}. An order that says ${a} could mean either: use a word once in a product.`);
        }
      }
    });
    if (all.length > before) return;
    for (const missed of choices) {
      const by = namedBesides(choices, missed);
      if (!by) continue;
      say(path, `has ${quoted(missed.word)} ${asA(missed)}, and an order for ${listed(by.map((one) => `${quoted(one.word)} ${asA(one)}`))} names it too. Use words that others do not make up between them.`);
      return;
    }
  };
  const WORDS = several(LISTS.words, text(name('Tow bar')).look);
  const options: Look = (path, value) => {
    if (!isThing(value)) return say(path, `is ${shown(value)}: ${OPTIONS}.`);
    const every = Object.entries(value);
    if (!every.length) return say(path, `is empty: ${OPTIONS}.`);
    if (every.length > MOST_OPTIONS) say(path, `has ${count(every.length)} options: ${OPTIONS}.`);
    const some = every.slice(0, MOST_OPTIONS);
    for (const [option, words] of some) {
      const wrong = wrongIn(option, OPTION);
      if (wrong) say(path, `has an option whose name ${wrong}`);
      WORDS.look([...path, option], words);
    }
    if (every.every(([, words]) => Array.isArray(words) && words.length === 1)) {
      say(path.slice(0, -1), 'has one word for every option, so no order for it can be wrong. Give one option two words or more.');
    }
    apart(path, some.flatMap(([option, words]) => (Array.isArray(words) ? words.slice(0, LISTS.words.most) : []).flatMap((word) => (typeof word === 'string' && lettersOf(word) <= MOST_NAME ? [{ option, word }] : []))));
  };

  const inspected = rolesOf(roles);
  const AREAS = `every factory has the ${count(inspected.length)} areas ${listed(inspected.map(([role]) => role))}`;
  const line = own(file, 'line');
  const stations = (Array.isArray(line) ? line.slice(0, LISTS.line.most) : []).map((one) => own(one, 'id')).filter(isId);
  /** What a role asks of its area besides: `at` is a station of the line, and anything else is words. */
  const besides = (key: string, is: string): Field => {
    const fits = `it is ${is}`;
    if (key !== 'at') return text({ how: 'words', most: MOST_NAME, is: 'it', fits });
    const there = stations.length ? `the stations are ${listed(stations)}` : fits;
    return { fits, look: (path, value) => void (stations.includes(value as string) || say(path, `is ${shown(value)}, which is no station of the line: ${there}.`)) };
  };
  const area = ({ steps, besides: more = {} }: Role): Look => {
    const ids = Object.keys(steps);
    const each = `the area has ${count(ids.length)} steps, ${listed(ids)}, and each needs a name`;
    const named = Object.fromEntries(ids.map((id) => [id, text(name('Fault finding'))]));
    return things('an area of this role', {
      name: text(name('Quality gate')),
      does: text(does('Quality gate', 'looks over every car before it leaves')),
      shape: SHAPE,
      tint: TINT,
      steps: { fits: each, look: things('this area', named, () => each) },
      ...Object.fromEntries(Object.entries(more).map(([key, is]) => [key, besides(key, is)])),
    });
  };

  things('a factory file', {
    hall: { fits: 'it is the version of the form, 1', look: (path, value) => void (value === 1 || say(path, `is ${shown(value)}: it is the version of the form, 1.`)) },
    name: text(name('A car factory', 40)),
    makes: text(MAKES),
    says: text(SAYS),
    words: {
      fits: `it holds the factory's words for ${listed(Object.keys(SPOKEN))}`,
      look: things('the list of words', Object.fromEntries(Object.entries(SPOKEN).map(([word, such]) => [word, text({ how: 'words', most: 24, is: 'a word', fits: `it is what this factory calls its ${word}, in plain words, such as "${such}"` })]))),
    },
    materials: withIds(LISTS.materials, things('a material', { id: ANY_ID, name: text(name('Steel coil')), mark: MARK, tint: TINT })),
    line: withIds(LISTS.line, things('a station', { id: ANY_ID, name: text(name('Paint shop')), does: text(does('Stamping press', 'presses steel into panels')), shape: SHAPE, tint: TINT })),
    products: withIds(LISTS.products, things('a product', { id: ANY_ID, name: text(name('Estate')), mark: MARK, tint: TINT, options: { fits: OPTIONS, look: options } })),
    faults: several(LISTS.faults, text(FAULT).look),
    ordinary: several(LISTS.ordinary, text(SEEN).look),
    areas: { fits: AREAS, look: things('a factory', Object.fromEntries(inspected.map(([role, one]) => [role, { fits: AREAS, look: area(one) }]))) },
  })([], file);

  // What is wrong only of two things together.
  const textsOf = (key: 'faults' | 'ordinary' | 'products'): [number, string][] => {
    const list = own(file, key);
    if (!Array.isArray(list)) return [];
    return list.slice(0, LISTS[key].most).flatMap((one, at): [number, string][] => {
      const said: unknown = key === 'products' ? own(one, 'name') : one;
      return typeof said === 'string' && wordsOf(said).length ? [[at, said]] : [];
    });
  };
  const products = textsOf('products');
  products.forEach(([at, later], nth) => {
    for (const [first, one] of products.slice(0, nth)) {
      const [inLater, inOne] = [isNamed(one, later), isNamed(later, one)];
      const apartBy = "Give each a name that is not in another's.";
      if (inLater && inOne) say(['products', at, 'name'], `is ${quoted(later)}, and products[${first}] is ${one === later ? 'called that too' : `${quoted(one)}, which an order cannot tell from it`}. ${apartBy}`);
      else if (inLater) say(['products', at, 'name'], `is ${quoted(later)}, which holds ${quoted(one)}, another product. ${apartBy}`);
      else if (inOne) say(['products', first, 'name'], `is ${quoted(one)}, which holds ${quoted(later)}, another product. ${apartBy}`);
    }
  });
  // Every order for a product says its name, so a word of its own options in that name would be chosen in every one.
  for (const [at, called] of products) {
    const its = own((own(file, 'products') as unknown[])[at], 'options');
    for (const [option, words] of isThing(its) ? Object.entries(its).slice(0, MOST_OPTIONS) : []) {
      for (const word of Array.isArray(words) ? words.slice(0, LISTS.words.most) : []) {
        if (typeof word === 'string' && isNamed(word, called)) say(['products', at, 'name'], `is ${quoted(called)}, which holds ${quoted(word)}, ${aOf(option)} of its own. Call the product something else.`);
      }
    }
  }
  const same = (said: string): string => wordsOf(said).join(' ');
  const [faults, ordinary] = [textsOf('faults'), textsOf('ordinary')];
  for (const [key, list] of [['faults', faults], ['ordinary', ordinary]] as const) {
    list.forEach(([, said], nth) => {
      if (list.findIndex(([, one]) => same(one) === same(said)) < nth) say([key], `has ${quoted(said)} twice: name each thing once.`);
    });
  }
  const wrong = new Set(faults.map(([, said]) => same(said)));
  for (const [, said] of ordinary) if (wrong.has(same(said))) all.push(`${quoted(said)} is in faults and in ordinary. It is one or the other.`);
  return all;
}

/** The most bytes a factory file may have. */
export const MOST_BYTES = 32 * 1024;

/** What is wrong with a factory file, each in a sentence that says where and what would fit; none where it is right. What a file says is only
 *  ever quoted in one, by `asData`. */
export function hallProblems(text: string, roles: Roles): string[] {
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > MOST_BYTES) return [`The file has ${bytes} bytes: a factory file is at most 32 KB, which is ${MOST_BYTES} bytes.`];
  if (!text.trim()) return ['The file is empty: a factory file is one JSON object, which begins with {.'];
  let twice: Repeated[];
  try {
    twice = keysTwice(text);
  } catch (stopped) {
    if (!(stopped instanceof Stopped)) throw stopped;
    const lines = text.slice(0, stopped.at).split(/\r\n|\r|\n/);
    const where = `at line ${lines.length}, column ${lettersOf(lines.at(-1)!) + 1}`;
    return [stopped.message ? `The file is not JSON: ${where}, ${stopped.message}.` : `The file goes more than ${count(DEEPEST)} deep ${where}: a factory file goes five deep.`];
  }
  const repeated = twice.map(({ path, key, times }) => {
    const mend = path.length === 3 && path[0] === 'products' && path[2] === 'options' ? 'Give each option a name of its own.' : 'Keep one of them.';
    return `${placeOf(path)} has ${quoted(key)} ${times === 2 ? 'twice' : `${count(times)} times`}, and only the last would be read. ${mend}`;
  });
  return [...repeated, ...wrongWith(JSON.parse(text), roles)];
}
