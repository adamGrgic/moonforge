// The factory's own names in the words of its lessons (docs/factory.md, part 7), by braces: `{product}` and the factory's other words,
// `{inspect}` for an area, `{inspect.judge}` for a step of it, and `{arm.at}` for the station an area works at. A lesson is kept and written
// with its braces, and only what is shown has the names in. Code is left as it is, in a block or in backticks, since braces are its own. Pure.

import type { HallFile, Roles } from './file.ts';
import { rolesOf, WORDS } from './file.ts';

/** Every name that braces may stand for, which is the same in every factory. A word of the factory comes before an area of the same id:
 *  `{orders}` is what it calls its orders, and not the name of its Order office. */
export const bracesOf = (roles: Roles): string[] => [
  ...new Set([...WORDS, ...rolesOf(roles).flatMap(([role, { steps, besides = {} }]) => [role, ...Object.keys(steps).map((step) => `${role}.${step}`), ...('at' in besides ? [`${role}.at`] : [])])]),
];

/** The names themselves, in one factory. */
function namesIn(file: HallFile, roles: Roles): Map<string, string> {
  const nameOf = (one: string): string | undefined => {
    const [role, step] = one.split('.') as [string, string | undefined];
    if (step === undefined) return (file.words as Record<string, string>)[role] ?? file.areas[role]?.name;
    if (Object.hasOwn(file.areas[role]?.steps ?? {}, step)) return file.areas[role]!.steps[step];
    return file.line.find(({ id }) => id === file.areas[role]?.at)?.name;
  };
  return new Map(bracesOf(roles).flatMap((one) => (nameOf(one) === undefined ? [] : [[one, nameOf(one)!]])));
}

/** A block of code, a piece of code in backticks, or what stands in braces. */
const BRACES = /^(`{3,})[^\n]*\n[\s\S]*?\n?^\1[ \t]*$|(`+)(?!`)[\s\S]*?[^`]\2(?!`)|\{([^{}\n]*)\}/gm;
/** What stands in braces in the words of a lesson, each once. */
export const bracedIn = (words: string): string[] => [...new Set([...words.matchAll(BRACES)].flatMap(([, , , one]) => (one === undefined ? [] : [one])))];

/** A name as Markdown shows it, letter for letter: a mark that means something there is only a mark. */
const asWords = (name: string): string => name.replace(/[!-/:-@[-`{-~]/g, (mark) => (/[',.-]/.test(mark) ? mark : `\\${mark}`));

/** Words with the factory's names put in, as Markdown or, with `plain`, as a line of plain text. What is no name of a factory stays as it is
 *  written. */
export function named(words: string, file: HallFile, roles: Roles, plain = false): string {
  if (!words.includes('{')) return words;
  const names = namesIn(file, roles);
  return words.replace(BRACES, (whole, _, __, one: string | undefined) => (one !== undefined && names.has(one) ? (plain ? names.get(one)! : asWords(names.get(one)!)) : whole));
}

/** The names some words use, each with what it stands for in this factory. */
export function namesUsed(words: string, file: HallFile, roles: Roles): [string, string][] {
  const names = namesIn(file, roles);
  return bracedIn(words).flatMap((one): [string, string][] => (names.has(one) ? [[one, names.get(one)!]] : []));
}
