// Courses that come as data: each a project with its parts, and every lesson of a part a page of words with a program or a shader.
// They are written in Markdown (courses/, and any folder beside it) and made into one file as the app is built (scripts/courses.mjs), so a
// course can be added with no change to the app. What cannot be read is left out.

import { earlierOf } from '../earlier.ts';
import type { Brought } from '../hall/chosen.ts';
import { broughtOf } from '../hall/chosen.ts';
import { isNeed } from '../hall/data.ts';
import type { ProgramLab, ReadLab, RecipeLab, ShaderLab } from '../labs.ts';
import type { Language, Stand } from '../program.ts';
import { endingOf, LANGUAGES, speak } from '../program.ts';
import { lookedCheck, lookedOf, timesOf } from './looked.ts';
import { isFigureAddress, isOwnFigure } from '../visuals.ts';

/** The folder a lesson stands in within its part, where the part is a course of several parts joined as one: one of those parts. */
export interface Group {
  id: string;
  name: string;
}
export type Taught = (ProgramLab | ShaderLab | RecipeLab | ReadLab) & { group?: Group };
export interface Part {
  id: string;
  name: string;
  lessons: Taught[];
  /** The parts it was made of, where it is a course joined to a project as one part (docs/decisions/0024): whoever was given those is
   *  not given it again, and a part they have of one still finds its lessons. */
  was?: string[];
}
export interface Pack {
  id: string;
  name: string;
  /** The workspace it is in, where it is one of its own; Learning where nothing is said. */
  in?: { id: string; name: string };
  parts: Part[];
}

/** The languages that are the app's own, by the ending of their files: a shader drawn here, and a recipe for rocketfactory's engine. */
const OWN: Readonly<Record<string, 'shader' | 'recipe'>> = { glsl: 'shader', rf: 'recipe' };
const words = (one: unknown): one is string => typeof one === 'string' && one !== '';
const id = (one: unknown): one is string => words(one) && /^[a-z0-9]{1,24}$/.test(one);
const lessonId = (one: unknown): one is string => words(one) && /^[a-z0-9-]{1,38}$/.test(one);

/** A lesson or a step as it was packed, before it is read. */
type Raw = Partial<ProgramLab> & { id: string; title: string; lesson: string; start: string; file: string; group?: Group; steps?: unknown; examples?: unknown; figures?: unknown; read?: unknown };
/** Whether a lesson is one to read: it says so, and has no program. One with neither is one whose program was forgotten, and is left out. */
const isRead = (one: Partial<Raw>): boolean => one?.read === true && !one.start && !one.file;
/** Whether a step goes on from the one above and adds nothing of its own: it begins as the learner's code there, so its start is empty. */
const addsNothing = (step: Partial<Raw>): boolean => step?.on === true && step.start === '';
/** Whether a lesson or a step has a program in a language that is known here, and works on nothing that is not. `bare` where it may have no
 *  code of its own. */
const runs = (one: Partial<Raw>, bare = false): boolean => (words(one?.start) || bare) && words(one.file) && (endingOf(one.file) in LANGUAGES || endingOf(one.file) in OWN) && (one.hall === undefined || isNeed(one.hall));
/** A lesson or a step as a lab: a shader or a recipe by the ending of its file, else a program with its checks. */
function labOf(one: Raw): ProgramLab | ShaderLab | RecipeLab {
  const { group: _, steps: __, examples: ___, figures: ____, was: _____, earlier: ______, ever: _______, hints, ...rest } = one;
  const more = { ...(one.on === true ? { on: true as const } : {}), ...(Array.isArray(hints) && hints.length && hints.every(words) ? { hints: [...hints] } : {}) };
  if (!(endingOf(one.file) in OWN)) return { ...(rest as ProgramLab), kind: 'program' as const, ...more };
  const lab = { kind: OWN[endingOf(one.file)]!, id: one.id, title: one.title, lesson: one.lesson, start: one.start, file: one.file, ...more };
  return lab.kind === 'shader' ? { ...lab, kind: 'shader', ...shaderCheckOf(one) } : { ...lab, kind: 'recipe' };
}

/** A shader's check, from the places its `expect` says what the picture shows (looked.ts); none where it has none, or one that cannot
 *  be read, which leaves the step to be tried and looked at. */
function shaderCheckOf(one: Raw): Pick<ShaderLab, 'check' | 'times'> {
  if (!Array.isArray(one.expect) || !one.expect.length || !one.expect.every(words)) return {};
  try {
    const looked = lookedOf(one.expect);
    const judge = lookedCheck(looked, words(one.done) ? one.done : undefined);
    const times = timesOf(looked);
    return { check: (dots, at) => judge(at ?? new Map([[0, dots]])), ...(times.some((time) => time !== 0) ? { times } : {}) };
  } catch {
    return {};
  }
}

export function packsOf(said: unknown): Pack[] {
  if (!Array.isArray(said)) return [];
  return (said as Pack[]).flatMap((pack) =>
    id(pack?.id) && words(pack.name) && Array.isArray(pack.parts)
      ? [{
          id: pack.id,
          name: pack.name,
          ...(id(pack.in?.id) && words(pack.in.name) ? { in: { id: pack.in.id, name: pack.in.name } } : {}),
          parts: pack.parts.filter((part) => id(part?.id) && words(part.name) && Array.isArray(part.lessons)).map((part) => ({
            id: part.id,
            name: part.name,
            lessons: (part.lessons as unknown as Raw[])
              .filter((one) => lessonId(one?.id) && words(one.title) && words(one.lesson) && (isRead(one) || runs(one)))
              .map((one): Taught => {
                const { group } = one;
                const read: ReadLab = { kind: 'lesson', id: one.id, title: one.title, lesson: one.lesson, start: '', file: '' };
                // What a lesson of the factory works on is given to every program of it.
                const hall = one.hall ? { hall: one.hall } : {};
                // A step after the first is a lab of its own, with the lesson's words: one that cannot be read is left out, not the lesson.
                const mine = (step: Raw, bare = false) => typeof step?.id === 'string' && step.id.startsWith(`${one.id}--`) && /^[a-z0-9-]{1,64}$/.test(step.id) && runs(step, bare);
                const steps = (Array.isArray(one.steps) ? (one.steps as Raw[]) : []).filter((step) => mine(step, addsNothing(step))).map((step, at) => labOf({ ...step, ...hall, title: `${one.title}, step ${at + 2}`, lesson: one.lesson }));
                // An example is a file of the lesson that is run and never judged: whatever checks it came with are left out.
                const examples = (Array.isArray(one.examples) ? (one.examples as Raw[]) : []).filter((each) => mine(each)).map(({ id, file, start }) => ({ ...labOf({ id, file, start, ...hall, title: `${one.title}, ${file}`, lesson: one.lesson }), example: true as const }));
                const files = [...steps, ...examples];
                // A figure is a picture it came with, whole: nothing is fetched for it.
                const figures = Object.fromEntries(Object.entries(typeof one.figures === 'object' && one.figures ? (one.figures as Record<string, unknown>) : {}).filter(([src, at]) => isOwnFigure(src) && isFigureAddress(at)));
                const earlier = lessonId(one.was) ? earlierOf(one.earlier) : undefined;
                const ever = earlierOf(one.ever);
                const lab = { ...(isRead(one) ? read : labOf(one)), ...(files.length ? { steps: files } : {}), ...(Object.keys(figures).length ? { figures: figures as Record<string, string> } : {}), ...(lessonId(one.was) ? { was: one.was } : {}), ...(earlier ? { earlier } : {}), ...(ever ? { ever } : {}) };
                return id(group?.id) && words(group.name) ? { ...lab, group: { id: group.id, name: group.name } } : lab;
              }),
            ...(Array.isArray(part.was) && part.was.length && part.was.every(id) ? { was: [...part.was] } : {}),
          })),
        }]
      : [],
  );
}

/** What stands in for a language whose own tool is not here, by the ending of its files. One that says what language it is for teaches the
 *  app that language. */
export function standsOf(said: unknown): Record<string, Stand> {
  for (const [ending, { language } = {}] of Object.entries((said ?? {}) as Record<string, { language?: Language } | undefined>).map(([ending, one]) => [ending, one ?? {}] as const))
    if (/^[a-z]{1,8}$/.test(ending) && words(language?.id) && words(language.name) && words(language.colours)) speak(ending, { id: language.id, name: language.name, colours: language.colours });
  const isEnd = (after: unknown): boolean => after === undefined || typeof after === 'string';
  const good = (one: Stand): boolean => words(one?.says) && typeof one.before === 'string' && isEnd(one.after) && (one.page === undefined || (words(one.page?.says) && isEnd(one.page.after))) && one.as in LANGUAGES && Array.isArray(one.swap) && one.swap.every((pair) => Array.isArray(pair) && pair.length === 2 && pair.every((each) => typeof each === 'string'));
  return Object.fromEntries(Object.entries((said ?? {}) as Record<string, Stand>).filter(([ending, one]) => ending in LANGUAGES && good(one)));
}

/** Those that came with the app; none where its page is alone. `known` where they were read: only then is a course that is not among
 *  them one that ships no longer. `hall` is the factory a package beside the app brought, null where none did. */
export async function packs(): Promise<{ courses: Pack[]; stands: Record<string, Stand>; known: boolean; hall: Brought | null }> {
  const said = (await fetch('courses/index.json').then((one) => (one.ok ? one.json() : {}), () => ({})).catch(() => ({}))) as { courses?: unknown; stands?: unknown; hall?: unknown };
  // The languages first: a lesson in one nobody knows is left out.
  const stands = standsOf(said.stands);
  return { courses: packsOf(said.courses), stands, known: Array.isArray(said.courses), hall: broughtOf(said.hall) };
}
