// Which factory this is (docs/factory.md, part 6): the one that ships with the package, one written as a file, or none yet. What is kept is
// the choice, with the one before it. A factory that ships is kept by its id alone, so that a newer one reaches whoever took it; one that
// was written is kept as its text, and is checked each time it is read. Pure but for the store it is handed.

import type { Store } from '../progress.ts';
import { undoSaid } from '../undoing.ts';
import type { HallFile, Roles } from './file.ts';
import { hallProblems } from './file.ts';

/** What a package beside the app brings of a factory: its roles, and the factory file that ships with it. */
export interface Brought {
  roles: Roles;
  ships: { id: string; text: string; file: HallFile };
}

const isThing = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isRoles = (value: unknown): value is Roles =>
  isThing(value) && typeof value['roles'] === 'number' && Object.entries(value).every(([key, one]) => key === 'roles' || (isThing(one) && typeof one['is'] === 'string' && isThing(one['steps'])));

/** What the build carried of a package's `hall/` (scripts/courses.mjs, `hallIn`), read; null where there is none, or none that is right: then
 *  the app is as it is without one. */
export function broughtOf(said: unknown): Brought | null {
  if (!isThing(said) || !isRoles(said['roles']) || !isThing(said['ships'])) return null;
  const { roles } = said;
  const { id, text } = said['ships'];
  if (typeof id !== 'string' || typeof text !== 'string') return null;
  return hallProblems(text, roles as Roles).length ? null : { roles: roles as Roles, ships: { id, text, file: JSON.parse(text) as HallFile } };
}

/** Where the choice is kept, and where a file that is being written is until it is used. */
export const CHOSEN = 'moonforge.hall.factory';
export const WRITING = 'moonforge.hall.writing';

type Choice = { ships: string } | { text: string };
interface Kept {
  v: 1;
  now: Choice;
  before: Choice | null;
}
const isChoice = (value: unknown): value is Choice => isThing(value) && (typeof value['ships'] === 'string' || typeof value['text'] === 'string');
function keptIn(text: string | null): Kept | null {
  try {
    const all = JSON.parse(text ?? '') as unknown;
    return isThing(all) && all['v'] === 1 && isChoice(all['now']) && (all['before'] === null || isChoice(all['before'])) ? (all as unknown as Kept) : null;
  } catch {
    return null;
  }
}

export class Chosen {
  readonly roles: Roles;
  readonly ships: Brought['ships'];
  private readonly kept: Store;
  private readonly heard = new Set<() => void>();
  /** The choice as it was last read, so that the same file is the same object until it is another. */
  private read: { of: string | null; is: Kept | null; file: HallFile; amiss: string[] } | null = null;

  constructor(kept: Store, { roles, ships }: Brought) {
    [this.kept, this.roles, this.ships] = [kept, roles, ships];
  }

  listen = (heard: () => void): (() => void) => (this.heard.add(heard), () => void this.heard.delete(heard));
  /** Tells that the choice, or what is being written, may be another: as it is changed here, or in another window. */
  tell(): void {
    for (const one of this.heard) one();
  }

  private get now(): NonNullable<Chosen['read']> {
    const of = this.kept.read(CHOSEN);
    if (this.read?.of === of) return this.read;
    const is = keptIn(of);
    const text = is && 'text' in is.now ? is.now.text : null;
    const amiss = text === null ? [] : hallProblems(text, this.roles);
    return (this.read = { of, is, file: text === null || amiss.length ? this.ships.file : (JSON.parse(text) as HallFile), amiss });
  }

  /** Whether anybody chose what this factory makes. */
  get made(): boolean {
    return this.now.is !== null;
  }
  /** The factory a lesson works on, and the hall is of: the one chosen, and the one that ships until there is one. */
  get file(): HallFile {
    return this.now.file;
  }
  /** Why the file that was written is not the one in use: it was right once, and no longer fits the roles that ship. The one that ships
   *  stands in its place until it is mended. */
  get amiss(): string[] {
    return this.now.amiss;
  }
  /** The file as it is written, and whether it is the one that ships. */
  get text(): string {
    const { is } = this.now;
    return is && 'text' in is.now ? is.now.text : this.ships.text;
  }
  get isShipped(): boolean {
    const { is } = this.now;
    return !is || 'ships' in is.now;
  }
  /** The name of the one before this, where it still fits; null where there is none to take back. */
  get before(): string | null {
    const before = this.now.is?.before;
    if (!before) return null;
    if ('ships' in before) return this.ships.file.name;
    return hallProblems(before.text, this.roles).length ? null : (JSON.parse(before.text) as HallFile).name;
  }

  /** Takes the factory that ships. */
  take(): void {
    this.choose({ ships: this.ships.id });
  }
  /** Takes a file as the factory, and answers what is wrong with it: until nothing is, the factory stays as it was. What was being
   *  written is then the file in use, or is let go of for it. */
  use(text: string): string[] {
    const wrong = hallProblems(text, this.roles);
    if (wrong.length) return wrong;
    this.kept.write(WRITING, '');
    this.choose(text === this.ships.text ? { ships: this.ships.id } : { text });
    return [];
  }
  /** Takes back the one before, which leaves the one there was as the one before that. */
  back(): void {
    const before = this.now.is?.before;
    if (before && this.before !== null) this.choose(before);
  }
  private choose(now: Choice): void {
    const { is } = this.now;
    if (!is || JSON.stringify(is.now) !== JSON.stringify(now)) this.kept.write(CHOSEN, JSON.stringify({ v: 1, now, before: is?.now ?? null } satisfies Kept));
    this.tell();
  }

  /** The file as it is being written; null where nothing is written that is not in use. */
  get writing(): string | null {
    return this.kept.read(WRITING) || null;
  }
  /** Keeps what is being written, so that a reload or another tab loses none of it. The factory is as it was until the file is used. */
  write(text: string): void {
    this.kept.write(WRITING, text === this.text ? '' : text);
    this.tell();
  }
  /** Lets go of what is being written, so that the file is as it is in use: what gives it back, where nothing was written since. */
  letGo(): () => void {
    const had = this.writing;
    this.write(this.text);
    return () => {
      const { writing } = this;
      if (writing !== null && writing !== had) undoSaid.tell('The factory file stays as it is: you wrote in it since.');
      else if (had !== null) this.write(had);
    };
  }
}
