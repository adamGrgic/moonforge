// What is kept, shared by every window the app is open in: a change made in one is heard in the others. The app's server tells them
// (ask/link.ts); with no server it is this browser's own store, which tells its other tabs.
//
// The text of a file or a lesson is written from the text it was made from, and the two are compared where it is kept, in one step
// across windows. Where another window wrote first, what each changed is put together if they changed different places; if they
// changed the same place, the newer text stands and the other is kept beside it as a draft. The two lists of progress.ts are compared in
// the same step and always fit together, so nothing is said of them and no draft is made. All else is written as it is said.
//
// What was not answered is sent again until it is, by one wait for all of a window's changes (saving.ts).

import type { Kept } from '../../moonglass/src/core/kept.ts';
import { bothProgress, isProgress } from './progress.ts';
import { bothIn, revisionOf } from './revision.ts';
import { NotTaken, Saving } from './saving.ts';

export interface Shared extends Kept {
  /** `from`, for the text of a file or a lesson: the text it was made from, where nothing is kept of it yet and it is seen as it came. */
  write: (key: string, value: string, from?: string) => void;
  /** Hears what another window wrote; what this one writes is not heard, but for where it was put together with another's. */
  listen?: (heard: (key: string, value: string) => void) => () => void;
  /** Told the name of a text this window wrote that was refused, and is kept as a draft. */
  refused?: (told: (key: string) => void) => () => void;
  /** What of this window's changes is not saved yet, and what will not be. */
  saving?: Saving;
  /** Where this is what one part sees (`keptIn`, places.ts): what is kept for the whole app, the same from every part. */
  whole?: Shared;
  /** And the id of that part. */
  part?: string;
}

const TEXT = /^(moonforge\.(?:p\.[a-z0-9]+\.)?)(?:code|draft)\./;
/** Whether it is a text: that of a file or a lesson, or the drafts beside one. */
export const isText = (key: string): boolean => TEXT.test(key);
/** Whether its writes are compared where it is kept: a text, or a list of progress.ts. */
export const isCompared = (key: string): boolean => isText(key) || isProgress(key);
/** Where the texts that were refused of a file or a lesson are kept: `moonforge.draft.<id>`, a line of JSON for each, the last one last. */
export const draftOf = (key: string): string => key.replace(TEXT, '$1draft.');
const isDraft = (key: string) => draftOf(key) === key;
/** The drafts beside a text, line by line: a text that was refused, or words being written (writing.ts). */
export const linesOf = (said: string | null): string[] => (said ?? '').split('\n').filter(Boolean);
export const draftsIn = (said: string | null): string[] =>
  linesOf(said).flatMap((line) => {
    try {
      const text = JSON.parse(line) as unknown;
      return typeof text === 'string' ? [text] : [];
    } catch {
      return [];
    }
  });
export const withDraft = (said: string | null, text: string): string => [...new Set([...linesOf(said), JSON.stringify(text)])].join('\n');
/** The drafts with one line in the place of another: `was` null puts it in at the end, `now` null takes it out. */
export function swapped(said: string | null, was: string | null, now: string | null): string {
  const lines = linesOf(said);
  const at = was === null ? -1 : lines.indexOf(was);
  const put = now === null ? [] : [now];
  return [...new Set(at < 0 ? [...lines, ...put] : [...lines.slice(0, at), ...put, ...lines.slice(at + 1)])].join('\n');
}
/** Drafts two windows changed at once: those there, without the ones taken out here, and with the ones put in here. */
const draftsBoth = (from: string, mine: string, theirs: string): string => {
  const [was, now] = [new Set(linesOf(from)), new Set(linesOf(mine))];
  return [...new Set([...linesOf(theirs).filter((one) => now.has(one) || !was.has(one)), ...[...now].filter((one) => !was.has(one))])].join('\n');
};

/** Compares and writes a text in one step, wherever it is kept: null where it was written, else the text that is there. `from` is the
 *  text it was made from, null where there was none. It fails with NotTaken where the text will never be taken; any other way it fails,
 *  nothing answered, and nobody knows whether it was written. */
export type Put = (key: string, text: string, from: string | null) => Promise<string | null>;

/** Writes a list of progress.ts that was made from `was`, for whoever writes once and hears nothing (scripts/do.mjs): put together with
 *  what is there until it is written. */
export async function putProgress(put: Put, key: string, mine: string, was: string | null): Promise<void> {
  for (let [from, now] = [was, mine]; now !== from; ) {
    const there = await put(key, now, from);
    if (there === null) return;
    [from, now] = [there, bothProgress([from], now, there)];
  }
}

interface Text {
  /** The text as this window has it. */
  held: string | null;
  /** The text that was last known to be kept, which `held` was made from. */
  base: string | null;
  /** What it was made from where none was kept: the words it came with. */
  came: string;
  /** What was sent and not answered: any of it may have been written. */
  sent: Set<string>;
  /** A text that will not be taken as it is: it is not sent again until it is another. */
  barred: string | null;
  busy: boolean;
  /** What another window wrote meanwhile. */
  late: string | null;
}
const textOf = (held: string | null): Text => ({ held, base: held, came: '', sent: new Set(), barred: null, busy: false, late: null });
/** Whether there is something of it to be sent. One put back as it was is sent too, where what was sent before it was not answered. */
const unsent = (one: Text): boolean => one.held !== null && one.held !== one.barred && (one.held !== one.base || one.sent.size > 0);

/** The texts a window has, each written on in its turn: one write of a text at a time, made from what is known to be kept. */
export class Texts {
  private readonly all = new Map<string, Text>();
  private readonly first: (key: string) => string | null;
  private readonly put: Put;
  private readonly tell: (key: string, value: string) => void;
  private readonly refused: (key: string) => void;
  private readonly saving: Saving;

  /** `first` is what is kept of a text as it is first asked for; `tell` is told of a text that is another than this window had. */
  constructor(first: (key: string) => string | null, put: Put, tell: (key: string, value: string) => void, refused: (key: string) => void, saving: Saving) {
    this.first = first;
    this.put = put;
    this.tell = tell;
    this.refused = refused;
    this.saving = saving;
  }

  private of(key: string): Text {
    let one = this.all.get(key);
    if (!one) this.all.set(key, (one = textOf(this.first(key))));
    return one;
  }

  read = (key: string): string | null => this.of(key).held;

  write(key: string, value: string, from = ''): void {
    const one = this.of(key);
    if (one.held === value) return;
    if (one.held === null) one.came = from;
    one.held = value;
    one.barred = null;
    void this.send(key, one);
  }

  /** What another window wrote. */
  heard(key: string, value: string): void {
    const one = this.all.get(key);
    if (!one) {
      this.all.set(key, textOf(value));
      return this.tell(key, value);
    }
    one.late = value;
    this.settle(key, one);
  }
  /** What is kept of a text, read again where some of what others wrote may not have been heard: heard now where it is another than was
   *  known to be kept. One this window sent and had no answer to is no other's: it was written, and what is here was made after it. */
  missed(key: string, value: string): void {
    const one = this.all.get(key);
    if (value === (one ? one.base : this.first(key))) return;
    if (one?.sent.has(value)) one.base = value;
    else this.heard(key, value);
  }
  /** What was heard of a text until now was written before this window's own last write of it, which stands. */
  passed(key: string): void {
    const one = this.all.get(key);
    if (one) one.late = null;
  }
  /** This window's own write is told of, in its turn among those of others. Of a list whose answer was lost it says that it was written:
   *  what another window takes out of it after that is not put in again. */
  told(key: string, value: string): void {
    this.passed(key);
    const one = this.all.get(key);
    if (!one || !isProgress(key)) return;
    // Told of so late that it was not waited for: what others wrote before it may have been taken up since, and this was kept after that.
    if (!one.sent.has(value)) return this.heard(key, value);
    one.base = value;
    for (const was of one.sent) {
      one.sent.delete(was);
      if (was === value) break;
    }
  }
  /** Sends what was not answered before. */
  again(): void {
    for (const [key, one] of this.all) void this.send(key, one);
  }

  private settle(key: string, one: Text): void {
    const { late } = one;
    if (one.busy || late === null) return;
    one.late = null;
    this.over(key, one, late);
    void this.send(key, one);
  }

  private async send(key: string, one: Text): Promise<void> {
    if (one.busy) return;
    if (!unsent(one)) return void (one.held !== one.barred && this.saving.none(key));
    one.busy = true;
    this.saving.begun(key);
    while (unsent(one)) {
      const text = one.held!;
      const mine = new Set(one.sent);
      one.sent.add(text);
      try {
        const there = await this.put(key, text, one.base);
        one.sent.clear();
        if (there === null) one.base = text;
        // One of this window's own was written before, and the answer was lost.
        else if (mine.has(there)) one.base = there;
        // Refused from the very text that is there: asked again it would be refused again.
        else if (there === one.base) throw new NotTaken('It could not be told from what is kept.');
        else this.over(key, one, there, mine);
        this.saving.taken(key, unsent(one));
      } catch (error) {
        if (!(error instanceof NotTaken)) {
          // It is sent again after a while, with the next change, or once there is an answer again.
          this.saving.unanswered();
          break;
        }
        one.sent.delete(text);
        one.barred = text;
        this.saving.refused(key, error.message, unsent(one));
      }
    }
    one.busy = false;
    this.settle(key, one);
  }

  /** Another text is there: what this window has not written yet is put together with it, or kept as a draft. `sent` is what was sent
   *  before and not answered. */
  private over(key: string, one: Text, there: string, sent: ReadonlySet<string> = one.sent): void {
    const { held, base, came } = one;
    const known = [base, ...sent];
    one.base = there;
    one.sent.clear();
    if (held === there) return;
    if (isProgress(key)) {
      one.held = bothProgress(known, held, there);
      if (one.held !== held) this.tell(key, one.held);
      return;
    }
    const mine = held !== base && held !== null ? held : null;
    const both = mine === null ? there : isDraft(key) ? draftsBoth(base ?? '', mine, there) : bothIn(base ?? came, mine, there);
    one.held = both ?? there;
    if (both === null) {
      const drafts = draftOf(key);
      this.write(drafts, withDraft(this.read(drafts), mine!));
    }
    if (one.held !== held) this.tell(key, one.held);
    if (both === null) this.refused(key);
  }
}

/** Those who listen, and what tells them all. */
export function hearers<T extends unknown[]>(): { tell: (...said: T) => void; add: (one: (...said: T) => void) => () => void } {
  const all = new Set<(...said: T) => void>();
  return { tell: (...said) => all.forEach((one) => one(...said)), add: (one) => (all.add(one), () => void all.delete(one)) };
}

/** Where windows with no server compare and write a text in one step, and the text that is there. */
export interface Step {
  put: Put;
  look: (key: string) => Promise<string | null>;
}

const done = <T>(asked: IDBRequest<T>): Promise<T> =>
  new Promise((then, failed) => {
    asked.onsuccess = () => then(asked.result);
    asked.onerror = () => failed(asked.error ?? new Error('It could not be read.'));
  });

/**
 * The step in a browser. Its store of names and words (`kept`) says nothing of when another window's write is seen, so to read there just
 * before writing is no comparing. A transaction of its database is one step for every window: a text is compared and written in one,
 * and put into the store within it, where it is read as the app opens. Where there is no database it is compared with the store, and so
 * is a list of progress.ts that the database has not yet: before the lists were compared, they were kept in the store alone.
 */
export function stepIn(kept: Kept, database: () => IDBFactory | undefined): Step {
  let opened: Promise<IDBDatabase | null> | null = null;
  const open = () =>
    (opened ??= (async () => {
      const asked = database()?.open('moonforge.texts', 1);
      if (!asked) return null;
      asked.onupgradeneeded = () => void asked.result.createObjectStore('texts');
      const all = await done(asked);
      // Closed by the browser, it is opened again for the next text.
      all.onclose = () => void (opened = null);
      return all;
    })().catch(() => null));
  const writes = (there: string | null, from: string | null) => there === null || (from !== null && revisionOf(there) === revisionOf(from));
  return {
    put: async (key, text, from) => {
      const all = await open();
      if (!all) {
        const there = kept.read(key);
        if (!writes(there, from)) return there;
        kept.write(key, text);
        return null;
      }
      return new Promise((then, failed) => {
        const step = all.transaction('texts', 'readwrite');
        const texts = step.objectStore('texts');
        const asked = texts.get(key) as IDBRequest<string | undefined>;
        let refused: string | null = null;
        asked.onsuccess = () => {
          const there = asked.result ?? (isProgress(key) ? kept.read(key) : null);
          if (writes(there, from)) texts.put(text, key);
          else refused = there;
          // Within the step, so that the store has what was written last here too.
          kept.write(key, refused ?? text);
        };
        step.oncomplete = () => then(refused);
        step.onabort = () => failed(step.error?.name === 'QuotaExceededError' ? new NotTaken('This browser has no room left to keep it.') : (step.error ?? new Error('It could not be written.')));
      });
    },
    look: async (key) => {
      const all = await open();
      if (!all) return kept.read(key);
      return (await done(all.transaction('texts').objectStore('texts').get(key) as IDBRequest<string | undefined>)) ?? kept.read(key);
    },
  };
}

/** What other windows of this browser wrote, as it tells of it. */
const told = (heard: (key: string, value: string) => void): void => {
  addEventListener('storage', ({ key, newValue }: StorageEvent) => void (key !== null && newValue !== null && heard(key, newValue)));
};

export function sharedHere(kept: Kept, step: Step = stepIn(kept, () => globalThis.indexedDB), hear: typeof told = told): Shared {
  const heard = hearers<[string, string]>();
  const refused = hearers<[string]>();
  const put: Put = async (key, text, from) => {
    const there = await step.put(key, text, from);
    // Steps come one after another: what was looked at before this one is older than what it answers.
    texts.passed(key);
    return there;
  };
  const saving = new Saving(() => texts.again());
  const texts: Texts = new Texts(kept.read, put, heard.tell, refused.tell, saving);
  // That another window wrote a text is told late, and maybe after this one wrote it again: what is there now is looked at.
  hear((key, value) => (isCompared(key) ? void step.look(key).then((there) => texts.heard(key, there ?? value), () => {}) : heard.tell(key, value)));
  return {
    read: (key) => (isCompared(key) ? texts.read(key) : kept.read(key)),
    write: (key, value, from) => {
      if (!isCompared(key)) return void (kept.read(key) !== value && kept.write(key, value));
      if (isText(key) && texts.read(key) === null && kept.read(key) === null) {
        // One that is new is written at once: where there is no room for it, it is not there, and whoever wrote it sees that.
        kept.write(key, value);
        if (kept.read(key) !== value) return;
      }
      texts.write(key, value, from);
    },
    lasting: kept.lasting,
    listen: heard.add,
    refused: refused.add,
    saving,
  };
}
