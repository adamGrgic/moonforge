// The languages the build brought a translator for: a program in one is turned into JavaScript here, and runs as that in the frame's own worker.
// The build writes the list of what it brought, runners.json, beside the page (scripts/runners.mjs). One that says `turns` names the module of
// ours that does it, in its folder there. It is taken in as the first program of its language is looked at. Nothing here names a language, and a
// build with none runs its languages as before.
//
// The module gives `translated(code)`: either `code`, one expression of JavaScript that is a function, with `notes`; or `says` and `line`, why
// there is nothing to run and where. The function is called with what prints, and gives { exit, errors }.

import type { Came } from '../program.ts';
import { LANGUAGES } from '../program.ts';
import type { PageLanguage, Turned } from './page.ts';

/** One of the list, as far as it is used here. */
interface Listed {
  language: string;
  endings: string[];
  folder: string;
  /** The module, by its name in the folder. */
  turns: string;
  stands?: string;
}
interface Module {
  translated: (code: string) => { code: string; notes: string[] } | { says: string; line: number };
}
export type Asks = (at: string) => Promise<Pick<Response, 'ok' | 'json'>>;
export type Takes = (at: string) => Promise<unknown>;

const LIST = './runners.json';

/** Whether it is one that turns programs. One that says no `turns` is run in another way. */
function isListed(one: unknown): one is Listed {
  const { language, endings, folder, turns, stands } = (one ?? {}) as Partial<Record<keyof Listed, unknown>>;
  if (typeof language !== 'string' || !language || typeof folder !== 'string' || !/^runners\/[a-z0-9-]+$/.test(folder)) return false;
  return typeof turns === 'string' && /^\w+\.js$/.test(turns) && Array.isArray(endings) && (stands === undefined || typeof stands === 'string');
}

/** The languages of the translators listed, by the ids programs have them by (`LANGUAGES`). None where there is no list to read. */
export async function turned(ask: Asks = (at) => fetch(at), take: Takes = (at) => import(new URL(at, document.baseURI).href)): Promise<Record<string, PageLanguage>> {
  const said = await ask(LIST).then((answer) => (answer.ok ? (answer.json() as Promise<{ runners?: unknown }>) : null)).catch(() => null);
  const all: Record<string, PageLanguage> = {};
  for (const one of Array.isArray(said?.runners) ? said.runners.filter(isListed) : []) {
    const language = turning(one, take);
    for (const ending of one.endings) if (Object.hasOwn(LANGUAGES, ending)) all[LANGUAGES[ending]!.id] = language;
  }
  return all;
}

function turning({ language, folder, turns, stands }: Listed, take: Takes): PageLanguage {
  let held: Promise<Module> | null = null;
  const module = (): Promise<Module> =>
    (held ??= take(`./${folder}/${turns}`).then(
      (one) => one as Module,
      () => {
        held = null;
        throw new Error(`What runs ${language} in the page could not be read. Open Moonforge again, and where that does not help, build it again with ./moonforge build.`);
      },
    ));
  return {
    by: language,
    ...(stands ? { stands } : {}),
    // The frame's own worker needs nothing: only the module is taken in early. Where it cannot be, the run says so.
    begins: () => module().then(() => ({}), () => ({})),
    runs: async (text): Promise<Turned | Came> => {
      const made = (await module()).translated(text);
      if ('says' in made) return { stage: 'build', output: '', errors: `line ${made.line}: error: ${made.says}`, exit: 1, ms: 0, stopped: null };
      return { text: `self['run what was turned'](${made.code});`, notes: made.notes };
    },
  };
}
