// Courses that come as data: each a workspace, its parts the projects in it, and every lesson of a part a page of words with a program.
// They are written in Markdown (courses/, and any folder beside it) and made into one file as the app is built (scripts/courses.mjs), so a
// course can be added with no change to the app. What cannot be read is left out.

import type { ProgramLab } from '../labs.ts';
import { LANGUAGES, endingOf } from '../program.ts';

export interface Part {
  id: string;
  name: string;
  lessons: ProgramLab[];
}
export interface Pack {
  id: string;
  name: string;
  parts: Part[];
}

const words = (one: unknown): one is string => typeof one === 'string' && one !== '';
const id = (one: unknown): one is string => words(one) && /^[a-z0-9]{1,24}$/.test(one);

export function packsOf(said: unknown): Pack[] {
  if (!Array.isArray(said)) return [];
  return (said as Pack[]).flatMap((pack) =>
    id(pack?.id) && words(pack.name) && Array.isArray(pack.parts)
      ? [{
          id: pack.id,
          name: pack.name,
          parts: pack.parts.filter((part) => id(part?.id) && words(part.name) && Array.isArray(part.lessons)).map((part) => ({
            id: part.id,
            name: part.name,
            lessons: part.lessons.filter((one) => /^[a-z0-9-]{1,38}$/.test(one?.id) && words(one.title) && words(one.lesson) && words(one.start) && words(one.file) && endingOf(one.file) in LANGUAGES).map((one) => ({ ...one, kind: 'program' as const })),
          })),
        }]
      : [],
  );
}

/** Those that came with the app; none where its page is alone. */
export const packs = async (): Promise<Pack[]> => packsOf(await fetch('courses/index.json').then((one) => (one.ok ? one.json() : []), () => []).catch(() => []));
