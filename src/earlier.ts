// What a lesson that another took the place of ever shipped with, in any version: by it, a text kept of that lesson is known to be one
// that shipped, or the person's (docs/decisions/0039). A lesson moved to a part of one's own is written there whole, with the text of
// the day, so that a text that is kept says nothing by itself of who wrote it. The texts are packed as short digests, made once from the
// repository's history (scripts/earlier.mjs). Pure.

import { revisionOf } from './revision.ts';

/** Every name and text one lesson shipped with, from the oldest: its titles without their numbers and its file's names as they were, and
 *  the digests of its words, of its code, and of the code of each file after its first, by what follows `--` in that one's id. */
export interface Earlier {
  titles: readonly string[];
  files: readonly string[];
  words: readonly string[];
  code: readonly string[];
  steps: Readonly<Record<string, readonly string[]>>;
}

/** The digest of a text, without the empty space at its ends: the packer trims the words, and no version's texts differ by that alone. */
export const digestOf = (text: string): string => revisionOf(text.trim());

/** Whether a text is one that shipped: `among` the digests. */
export const shippedAs = (among: readonly string[] | undefined, text: string): boolean => !!among?.includes(digestOf(text));
/** The same of a file after the lesson's first. A step was once named by its place alone (`--2`), and its place says nothing of which it
 *  was since: a text of any of them is one that shipped. */
export const stepShippedAs = ({ steps }: Earlier, step: string, text: string): boolean =>
  /^\d+$/.test(step) ? Object.values(steps).some((one) => shippedAs(one, text)) : shippedAs(steps[step], text);

const texts = (one: unknown): one is string[] => Array.isArray(one) && one.every((each) => typeof each === 'string');
/** It as it was packed; undefined where it is none that can be read, and then every text of the lesson counts as the person's. */
export function earlierOf(said: unknown): Earlier | undefined {
  const one = said as Partial<Earlier> | null | undefined;
  if (!one || !texts(one.titles) || !texts(one.files) || !texts(one.words) || !texts(one.code)) return undefined;
  const steps = typeof one.steps === 'object' && one.steps ? Object.entries(one.steps).filter(([, all]) => texts(all)) : [];
  return { titles: one.titles, files: one.files, words: one.words, code: one.code, steps: Object.fromEntries(steps) };
}
