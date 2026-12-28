// The languages the build brought a runner for, so that the page runs them itself. The build writes the list of its runners, runners.json, beside
// the page (scripts/runners.mjs), with what each is, the folder its files are in, and `starts`, the module of ours that begins it in a worker
// (starting.js). Nothing here names a runner. A build with none has an empty list, and its languages run as they did before.

import { LANGUAGES } from '../program.ts';
import type { Begins, PageLanguage } from './page.ts';

/** A runner as the list has it, as far as it is used here. */
interface Listed {
  /** What it runs, with its version: `The language 3.1`. */
  language: string;
  endings: string[];
  folder: string;
  starts: string;
  files: { name: string; size: number }[];
}
export type Fetches = (at: string) => Promise<Pick<Response, 'ok' | 'json' | 'arrayBuffer'>>;

const LIST = './runners.json';
/** How many seconds a runner may take to begin: some do in three on a quick computer. */
const BEGINS_WITHIN = 60;

const isPlain = (one: unknown): one is string => typeof one === 'string' && /^\w[\w.-]*$/.test(one);
/** Whether it is one the page can run with. One that says no `starts` is for something else. */
function isListed(one: unknown): one is Listed {
  const { language, endings, folder, starts, files } = (one ?? {}) as Partial<Record<keyof Listed, unknown>>;
  if (typeof language !== 'string' || !language || typeof folder !== 'string' || !/^runners\/[a-z0-9-]+$/.test(folder) || !isPlain(starts)) return false;
  return Array.isArray(endings) && Array.isArray(files) && files.length > 0 && files.every((file) => isPlain(file?.name) && Number.isInteger(file.size));
}

/** The languages of the runners listed, by the ids programs have them by (`LANGUAGES`). None where there is no list to read. */
export async function carried(get: Fetches = (at) => fetch(at)): Promise<Record<string, PageLanguage>> {
  const said = await get(LIST).then((answer) => (answer.ok ? (answer.json() as Promise<{ runners?: unknown }>) : null)).catch(() => null);
  const all: Record<string, PageLanguage> = {};
  for (const one of Array.isArray(said?.runners) ? said.runners.filter(isListed) : []) {
    const language = running(one, get);
    for (const ending of one.endings) if (Object.hasOwn(LANGUAGES, ending)) all[LANGUAGES[ending]!.id] = language;
  }
  return all;
}

/** One of them. Its files are fetched as the first of its workers is wanted, and held from then on, for a frame opened later. */
function running({ language, folder, starts, files }: Listed, get: Fetches): PageLanguage {
  const bytes = async (name: string, size?: number): Promise<[string, Uint8Array]> => {
    const answer = await get(`./${folder}/${name}`).catch(() => null);
    const came = answer?.ok ? new Uint8Array(await answer.arrayBuffer()) : null;
    if (!came || (size !== undefined && came.length !== size)) throw new Error(`${language} could not be begun in the page: ${name} ${came ? 'is not whole' : 'could not be read'}. Open Moonforge again, and where that does not help, build it again with ./moonforge build.`);
    return [name, came];
  };
  let held: Promise<Begins> | null = null;
  const fetched = async (): Promise<Begins> => ({ starts, files: Object.fromEntries(await Promise.all([bytes(starts), ...files.map(({ name, size }) => bytes(name, size))])) });
  return {
    by: language,
    begins: () => (held ??= fetched().catch((error) => ((held = null), Promise.reject(error as Error)))),
    readyWithin: BEGINS_WITHIN,
  };
}
