// The models an agent runs on and offers, made readable for its line over Ask's input: as its program said them, never guessed, and
// naming no maker or program. An id of the shape `<maker>-<family>-5-5` reads "Family 5.5"; a note that states a name and its version
// ("… Swift 2.1 · …") gives that name, and the rest of it is its description. A program's own default is no model of its own: it is the
// one the server says it stands for (`default_is`, worked out there alone), marked in the list and shown by its name alone on the line.
// Pure.

export interface Offered {
  id: string;
  name: string;
  note?: string;
  default?: boolean;
}
export interface Known {
  /** What the carried Mythwright calls it; `chosen` the id chosen for the slot, `reported` the one its program last said it ran on. */
  model?: string;
  chosen?: string;
  reported?: string;
  models?: Offered[];
  /** The id of the offered model its program's own default stands for, as the server worked it out; none where it could not say. */
  default_is?: string;
}
export interface Listed {
  id: string;
  name: string;
  /** Its note less its name, said faintly under it. */
  about: string;
  chosen: boolean;
  /** The one its program's own default stands for. */
  isDefault: boolean;
}

const words = (one: string) => one.charAt(0).toUpperCase() + one.slice(1);

/** "Family 5.5" of an id `<maker>-<family>-5-5` (a date after it left out), "Family" of one with no version; null where it has no word. */
export function readable(id: string): string | null {
  const tokens = id.trim().split(/[-_\s/]+/).filter(Boolean);
  const first = tokens.findIndex((one) => /^\d+(\.\d+)*$/.test(one) && one.length <= 4);
  const before = (first < 0 ? tokens : tokens.slice(0, first)).filter((one) => /^[a-z][a-z]*$/i.test(one));
  const family = before.at(-1);
  if (!family) return null;
  const version: string[] = [];
  for (const one of first < 0 ? [] : tokens.slice(first)) {
    if (!/^\d+(\.\d+)*$/.test(one) || one.length > 4) break;
    version.push(one);
  }
  return version.length ? `${words(family)} ${version.join('.')}` : words(family);
}

/** The name and version a note states, and what is left of it; null where it states none. */
export function stated(note: string | undefined): { name: string; about: string } | null {
  const found = /\b([A-Z][A-Za-z]+) (\d+(?:\.\d+)*)\b/.exec(note ?? '');
  if (!found) return null;
  const about = (note ?? '').replace(found[0], '').replace(/\(\s*(currently|now)?\s*\)/gi, '').replace(/^[\s·:,;—–-]+|[\s·:,;—–-]+$/g, '').replace(/\s{2,}/g, ' ');
  return { name: `${found[1]} ${found[2]}`, about };
}

const same = (one: string | null | undefined, other: string | null | undefined) => !!one && !!other && one.toLowerCase() === other.toLowerCase();
const family = (name: string | null | undefined) => (name ?? '').split(' ')[0]!.toLowerCase();

/** The line's name, and the list: the offered models but the default entry, the one that runs checked, the default's own marked. What
 *  the program reports it ran on is the fact, and is shown and checked over any other; only a choice made since its last report (`fresh`)
 *  is shown before it reports again. A model chosen that is not offered was chosen for another program, whose report is then beside it:
 *  neither is shown. One reported need not be offered, as a dated or fuller id is not. */
export function modelsOf(told: Known, fresh = false): { line: string | null; list: Listed[] } {
  const all = told.models ?? [];
  const foreign = all.length > 0 && !!told.chosen && !all.some((one) => one.id === told.chosen);
  const on: Known = foreign ? { models: all, default_is: told.default_is } : told;
  const own = all.find((one) => one.id === 'default');
  const list: Listed[] = all
    .filter((one) => one !== own)
    .map((one) => {
      const said = stated(one.note);
      return { id: one.id, name: said?.name ?? one.name, about: said ? said.about : (one.note ?? ''), chosen: false, isDefault: false };
    });
  const ran = on.reported ? readable(on.reported) : null;
  const named = (name: string | null) => list.find((one) => same(one.name, name)) ?? list.find((one) => !!name && family(one.name) === family(name)) ?? null;
  // Which one the program's own default stands for is the server's to say.
  const theDefault = own ? (list.find((one) => one.id === on.default_is) ?? null) : null;
  if (theDefault) theDefault.isDefault = true;
  const stands = theDefault?.name ?? null;
  const picked = on.chosen && on.chosen !== 'default' ? (list.find((one) => one.id === on.chosen) ?? null) : null;
  const chosen = fresh && picked ? picked : ran ? named(ran) : (picked ?? theDefault);
  if (chosen) chosen.chosen = true;
  // On the line, the name of what runs: as it was reported, exactly, unless something was chosen since; else the one chosen, else the
  // one the default stands for.
  const line = ran && !(fresh && picked) ? ran : (chosen?.name ?? stands ?? (on.model && !same(on.model, 'default') ? on.model : null));
  return { line, list };
}
