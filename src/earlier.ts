// What a lesson ever shipped with, in any version: by it, a text kept of that lesson is known to be one that shipped, or the person's
// (docs/decisions/0039, 0040). A lesson moved to a part of one's own was once written there whole, with the text of the day and nothing
// said of it, so that a text that is kept says nothing by itself of who wrote it. The texts are packed as short digests, made once from
// the repository's history (scripts/earlier.mjs). A lesson moved since is known by what was taken of it (updates.ts). Pure.

import { revisionOf } from './revision.ts';

/** Every name and text one lesson shipped with, from the oldest: its titles without their numbers and its file's names as they were, and
 *  the digests of its words, of its code, and of the code of each file after its first, by what follows `--` in that one's id. `names` are
 *  all the names the files after its first had; where they are not said, nothing is known of a name. */
export interface Earlier {
  titles: readonly string[];
  files: readonly string[];
  words: readonly string[];
  code: readonly string[];
  steps: Readonly<Record<string, readonly string[]>>;
  names?: readonly string[];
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
  return { titles: one.titles, files: one.files, words: one.words, code: one.code, steps: Object.fromEntries(steps), ...(texts(one.names) ? { names: one.names } : {}) };
}

/** What is known of several versions, or of none, put together; undefined where nothing is known of any. */
export function together(...all: readonly (Earlier | undefined)[]): Earlier | undefined {
  const known = all.filter((one): one is Earlier => one !== undefined);
  if (known.length < 2) return known[0];
  const both = (of: (one: Earlier) => readonly string[] | undefined) => [...new Set(known.flatMap((one) => of(one) ?? []))];
  const steps = [...new Set(known.flatMap((one) => Object.keys(one.steps)))];
  return {
    titles: both((one) => one.titles),
    files: both((one) => one.files),
    words: both((one) => one.words),
    code: both((one) => one.code),
    steps: Object.fromEntries(steps.map((step) => [step, both((one) => one.steps[step])])),
    // A version that does not say its names leaves them unknown for all.
    ...(known.every((one) => one.names) ? { names: both((one) => one.names) } : {}),
  };
}
