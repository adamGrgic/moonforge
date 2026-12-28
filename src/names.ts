// How a name in a workspace's tree is written (docs/decisions/0016, a guide since 0037): plain words in sentence case, never joined or
// in code style; `N · Title` from 1, with no zero before it; no state in a title. Each rule says in a sentence where a name strays
// from it, and puts it right. A series (the parts of a project, the lessons of a part or a folder) is numbered in the order it stands,
// or not at all. Nothing fails for a name: the course check warns, and a name the person asked for in so many words is kept. Pure.

import { LANGUAGES } from './program.ts';

/** What stands between a number and its title. */
export const DOT = ' · ';

/** Words that keep their small letter in a title: they say how the others go together. */
const SMALL = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'if', 'in', 'into', 'is', 'it', 'its', 'no', 'not', 'of', 'on', 'or', 'the', 'to', 'up', 'vs', 'with']);
/** Names written as they are, wherever they stand: the languages it knows and what it stands on. A course's own names are names
 *  among other words, which no rule changes. */
export const NAMES: ReadonlySet<string> = new Set([...Object.values(LANGUAGES).map((one) => one.name), 'rocketfactory']);

/** Words that say what state a thing is in, which belongs in its history or a note and not in its name. */
const STATE = 'revised|revision|new|draft|updated|update|old|final|wip|copy|edited|fixed|temp|v\\d+|version \\d+';
const IN_BRACKETS = new RegExp(`\\s*[([]\\s*(?:${STATE})(?:\\s+\\d+)?\\s*[)\\]]`, 'gi');
const AT_END = new RegExp(`\\s*[-–—:,]\\s*(?:${STATE})\\s*$`, 'i');
const AT_START = new RegExp(`^(?:${STATE})\\s*[-–—:]\\s*`, 'i');

/** A number at the head of a name, however it was written: `01 · `, `1. `, `2 - `, `Lesson 3: `. */
const NUMBERED = /^\s*(?:(?:lesson|part|chapter|step|unit)\s+)?(\d+)\s*(?:·\s*|[.:)\-–—]\s+)(?=\S)/i;

export interface Numbered {
  n: number;
  /** The title after it. */
  title: string;
  /** Whether it is written `N · Title`, from 1. */
  right: boolean;
}
/** The number a name begins with, and its title; null where it has none. */
export function numberOf(name: string): Numbered | null {
  const at = NUMBERED.exec(name);
  if (!at) return null;
  const n = Number(at[1]);
  return { n, title: name.slice(at[0].length), right: at[0] === `${n}${DOT}` && n >= 1 };
}
/** A name without the number at its head. */
export const titleOf = (name: string): string => numberOf(name)?.title ?? name;

const isAcronym = (word: string): boolean => /^\p{Lu}[\p{Lu}\d]+s?$/u.test(word) || /^\p{Lu}\d/u.test(word);
const bare = (word: string): string => word.replace(/^[^\p{L}\d]+|[^\p{L}\d+#]+$/gu, '');
const known = (word: string): boolean => NAMES.has(bare(word)) || isAcronym(bare(word));
/** A word written as several joined: `BeginnerLessons`, `firstSteps`, `first_steps`. */
const isJoined = (word: string): boolean => !known(word) && (/\p{Ll}\p{Lu}/u.test(bare(word)) || /[\p{L}\d]_[\p{L}\d]/u.test(word));
/** Such a word as the words it joins: each with a small letter but those written in capitals, and the first as it began. */
const unjoined = (word: string): string => {
  const apart = word
    .replace(/_+/g, ' ')
    .replace(/(\p{Ll}|\d)(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2')
    .split(' ')
    .map((one) => (isAcronym(one) ? one : one.toLowerCase()))
    .join(' ');
  return /^\p{Lu}/u.test(word) ? apart.charAt(0).toUpperCase() + apart.slice(1) : apart;
};

const words = (title: string): string[] => title.split(' ').filter(Boolean);
/** The words of a title that a rule of capitals is about: none of the small ones, of the names, or of those in capitals. */
const plain = (title: string): string[] => words(title).map(bare).filter((one) => /^\p{L}/u.test(one) && !SMALL.has(one.toLowerCase()) && !known(one));
/** Every word with a capital, as titles are written in some places: `Data Structures and Algorithms`. */
const isTitleCase = (title: string): boolean => {
  const all = plain(title);
  return all.length >= 2 && all.every((one) => /^\p{Lu}\p{Ll}/u.test(one));
};
/** Whether it begins with a small letter that is no name's: `beginner lessons`, and not `rocketfactory` or `x86`. */
const beginsSmall = (title: string): boolean => {
  const first = words(title)[0] ?? '';
  return /^\p{Ll}/u.test(first) && !known(first) && !/\p{Lu}|\d/u.test(first.slice(1));
};

interface Rule {
  /** What is wrong with it, in a few words that follow its name; null where nothing is. */
  wrong: (name: string) => string | null;
  /** It, put right. */
  right: (name: string) => string;
}
/** The rules, in the order a name is put right by them. */
const RULES: readonly Rule[] = [
  { wrong: (name) => (name !== name.trim().replace(/\s+/g, ' ') ? 'has spaces at its ends or two together' : null), right: (name) => name.trim().replace(/\s+/g, ' ') },
  {
    wrong: (name) => {
      const said = name.match(IN_BRACKETS)?.[0] ?? AT_END.exec(name)?.[0] ?? AT_START.exec(titleOf(name))?.[0];
      return said ? `says what state it is in ("${said.trim()}"): that belongs in its history or a note` : null;
    },
    right: (name) => {
      const numbered = numberOf(name);
      const title = (numbered?.title ?? name).replace(IN_BRACKETS, '').replace(AT_END, '').replace(AT_START, '').trim();
      return numbered ? name.slice(0, name.length - numbered.title.length) + title : title;
    },
  },
  {
    wrong: (name) => {
      const numbered = numberOf(name);
      if (!numbered || numbered.right) return null;
      return numbered.n === 0 ? 'is numbered 0: a series is numbered from 1' : `is numbered as "${name.slice(0, name.length - numbered.title.length).trim()}": write it "${Math.max(1, numbered.n)} · ${numbered.title}"`;
    },
    right: (name) => {
      const numbered = numberOf(name);
      return numbered ? `${Math.max(1, numbered.n)}${DOT}${numbered.title}` : name;
    },
  },
  {
    wrong: (name) => {
      const joined = words(titleOf(name)).find(isJoined);
      return joined ? `writes "${joined}" as one word in code style: write it in words, "${unjoined(bare(joined))}"` : null;
    },
    right: (name) => name.slice(0, name.length - titleOf(name).length) + words(titleOf(name)).map((one) => (isJoined(one) ? one.replace(bare(one), unjoined(bare(one))) : one)).join(' '),
  },
  {
    wrong: (name) => (isTitleCase(titleOf(name)) ? 'has a capital on every word: only its first word and names have one' : null),
    right: (name) => {
      const title = titleOf(name);
      if (!isTitleCase(title)) return name;
      const lowered = words(title).map((one, at) => (at === 0 || known(one) || !/^\p{Lu}\p{Ll}/u.test(bare(one)) ? one : one.toLowerCase()));
      return name.slice(0, name.length - title.length) + lowered.join(' ');
    },
  },
  {
    wrong: (name) => (beginsSmall(titleOf(name)) ? 'begins with a small letter' : null),
    right: (name) => {
      const title = titleOf(name);
      return beginsSmall(title) ? name.slice(0, name.length - title.length) + title.charAt(0).toUpperCase() + title.slice(1) : name;
    },
  },
];

/** What is wrong with a name, each in a few words that follow it; none where it keeps the convention. */
export const faultsOf = (name: string): string[] => {
  const all: string[] = [];
  let now = name;
  // Each rule is asked of the name as the ones before it left it, so that one fault is said once.
  for (const rule of RULES) {
    const wrong = rule.wrong(now);
    if (wrong) all.push(wrong);
    now = rule.right(now);
  }
  return all;
};

/** A name put into the convention. Where it stands in a series, `at` is its place there, from 1, and `numbered` whether the series is. */
export function tidied(name: string, series?: { at: number; numbered: boolean }): string {
  const right = RULES.reduce((now, rule) => rule.right(now), name);
  if (!series || (!series.numbered && !numberOf(right))) return right;
  return `${series.at}${DOT}${titleOf(right)}`;
}

/** Whether an act was told to keep a name as it was given (`exact=true`), as where the person asked for it in so many words. */
export const exactly = (given: unknown): boolean => given === true || given === 'true' || given === 'yes';
/** A name kept as it was given: only its spaces at the ends go. */
export const asGiven = (name: string): string => name.trim();
/** What the agent is told where its act put a name into the convention. */
export const KEPT_IF_ASKED = 'Where the person asked for that name in so many words, rename it with act=rename and exact=true, and it is kept as they said it; give exact=true from the start next time.';

/** Whether the parts of a project begin with an opening: a first name with no number, before one numbered 1 (docs/decisions/0047). It is
 *  right so, and is not counted: the one after it is the first. Only parts have one, so whoever asks of a series says `parts`. */
export const opens = (names: readonly string[]): boolean => names.length > 1 && numberOf(names[0]!.trim()) === null && numberOf(names[1]!.trim())?.n === 1;

/** A series as it should be named, in the order it stands: each numbered from 1 where any of it is, else none. An opening has no number. */
export function seriesOf(names: readonly string[], parts = false): string[] {
  if (parts && opens(names)) return [tidied(names[0]!), ...seriesOf(names.slice(1))];
  const numbered = names.some((one) => numberOf(one.trim()) !== null);
  return names.map((one, at) => tidied(one, { at: at + 1, numbered }));
}

/** What the name of one more at the end of a series is: numbered where the series is or it is. */
export const nextIn = (name: string, series: readonly string[], parts = false): string => tidied(name, { at: series.length + (parts && opens(series) ? 0 : 1), numbered: series.some((one) => numberOf(one) !== null) });

/** What is wrong with a series, each said of one name: a number out of its place, or none where the others have one. */
export function seriesFaults(names: readonly string[], from = 1, parts = false): { name: string; says: string }[] {
  if (!names.some((one) => numberOf(one) !== null)) return [];
  if (parts && from === 1 && opens(names)) return seriesFaults(names.slice(1));
  return names.flatMap((name, at) => {
    const numbered = numberOf(name);
    const want = from + at;
    if (!numbered) return [{ name, says: 'has no number, and the others beside it have: a series is numbered all through, or not at all' }];
    return numbered.n === want ? [] : [{ name, says: `is numbered ${numbered.n} and stands ${want}${want === 1 ? 'st' : want === 2 ? 'nd' : want === 3 ? 'rd' : 'th'}` }];
  });
}
