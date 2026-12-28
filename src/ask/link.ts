// The page's way to the app's own server, and to nothing else: let in by a link that works once, after which a cookie the page
// itself cannot read says who it is.

import type { Line, Stream } from './news.ts';
import { newsOf } from './news.ts';
import { revisionOf } from '../revision.ts';
import type { Put, Shared } from '../shared.ts';
import { NotTaken, Saving } from '../saving.ts';
import { hearers, isCompared, Texts } from '../shared.ts';

/** The server did not answer, or not in its own words: the one number the page itself gives. */
const UNANSWERED = 1001;

export class Refused extends Error {
  /** Its number, which docs/errors.md says the meaning of. */
  readonly code: number;
  /** The status it was answered with; 0 where nothing answered. */
  readonly status: number;
  constructor(code: number, says: string, status = 0) {
    super(says);
    this.code = code;
    this.status = status;
  }
}

/** One request: what is said is words, or JSON where it is not. */
export async function call<T>(method: string, path: string, body?: unknown, heads: Readonly<Record<string, string>> = {}): Promise<T> {
  const answer = await fetch(`/api${path}`, { method, credentials: 'same-origin', headers: { 'x-page': PAGE, ...heads }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }).catch(() => null);
  if (!answer) throw new Refused(UNANSWERED, 'The app’s server does not answer. It may be starting again; if this stays, open the app again.');
  const said = (await answer.json().catch(() => null)) as ({ says?: string; code?: number } & T) | null;
  if (!answer.ok || said === null) throw new Refused(said?.code ?? UNANSWERED, said?.says ?? `It was refused (${answer.status}).`, answer.status);
  return said;
}

/** `none`: the page is only files, with no server of the app's. `out`: there is one, and it does not know this page. */
export interface Arrived {
  how: 'none' | 'out' | 'in';
  /** Whether an agent was here before, and may be waiting. */
  agent: boolean;
  kept: Shared | null;
}

export async function arrive(): Promise<Arrived> {
  const none: Arrived = { how: 'none', agent: false, kept: null };
  if (!location.protocol.startsWith('http')) return none;
  // The link's secret is after the #, which a browser sends nowhere; it is taken out of the address at once.
  const once = /^#once=([a-z0-9]+)$/.exec(location.hash)?.[1];
  if (once) {
    history.replaceState(null, '', location.pathname + location.search);
    await call('POST', '/enter', { once }).catch(() => {});
  }
  const said = await call<{ in?: boolean; agent?: boolean }>('GET', '/app').catch(() => null);
  if (typeof said?.in !== 'boolean') return none;
  if (!said.in) return { how: 'out', agent: false, kept: null };
  return { how: 'in', agent: said.agent === true, kept: await keptNow() };
}

/** Where the server tells of each change, to a page that listens. It is heard by way of news.ts, as is what an agent does (`follow`): one
 *  connection for all windows of the browser, where it can be. */
const NEWS = '/api/kept/events';
const readAll = () => call<Record<string, string>>('GET', '/kept');
/** How long a page that opens waits for its news before it reads without, in thousandths of a second. */
const NEWS_WITHIN = 1000;

/** What is kept, read once the news of it is there, so that nothing written between the two is missed. What is told until the answer has
 *  come is handed on with it. Where the news does not open, the page opens without, and reads again once it does. */
async function keptNow(): Promise<Shared> {
  const stream = newsOf(NEWS);
  const early: Line[] = [];
  let opened = 0;
  stream.onmessage = (one) => void early.push(one);
  await new Promise<void>((then) => {
    const late = setTimeout(then, NEWS_WITHIN);
    const go = () => (clearTimeout(late), then());
    stream.onopen = () => ((opened += 1), go());
    stream.onerror = go;
  });
  const before = opened;
  const all = await readAll();
  return keptThere(all, { stream, early, missed: opened !== before });
}

/** How long a write that was answered waits to be told of among all there are, in thousandths of a second. */
const TOLD_WITHIN = 1000;

/** The most the server takes in one request, in bytes (server/src/http.rs). It says so before it has read the rest, which a browser may
 *  hear as no answer at all: so what is longer is not sent. */
export const MOST_SENT = 4 * 1024 * 1024;
const bytes = new TextEncoder();
const isTooLong = (text: string): boolean => text.length * 3 > MOST_SENT && bytes.encode(text).length > MOST_SENT;

/** Why the server will not take what was sent to be kept, as it is said after what it is of. What is wrong for now, such as a server that
 *  is starting again, is not among them. */
const whyNot = ({ code, message }: Refused): string =>
  code === 1002 ? 'This window is not signed in any more: open Moonforge again.' : code === 1007 ? 'It could not be written to the disk: look whether the disk is full.' : `The app’s server refused it: ${message.trim().replace(/\.*$/, '.')}`;

/** Sends one thing to be kept, and answers what the server said. It fails with NotTaken where the server refused it, or would. */
async function sent(key: string, text: string, heads?: Readonly<Record<string, string>>): Promise<{ written?: boolean; there?: string }> {
  if (isTooLong(text)) throw new NotTaken('It is longer than 4 MB, the most that is kept of one text: make it shorter.');
  try {
    return await call('PUT', `/kept/${key}`, text, heads);
  } catch (error) {
    // Asked to wait, or asked too often, it is no refusal.
    if (error instanceof Refused && error.status >= 400 && error.status < 500 && ![408, 425, 429].includes(error.status)) throw new NotTaken(whyNot(error));
    throw error;
  }
}

/** What a person makes, kept by the server for every page of theirs: read once, and each change sent on in its turn, until it is
 *  answered (saving.ts). A text, or a list of progress.ts, is sent with the revision it was made from, which the server compares
 *  (shared.ts). All else is written whole, one name at a time and as it is when it is sent, so that an older value never comes after a
 *  newer one.
 *
 *  Each time the news opens all is read again, for what was written while it was not heard. That is asked first, and what waits here is
 *  sent at once after it, without waiting for the answer: a reading that hangs holds up nothing. The result is the same in either order,
 *  since a name that was sent while all was read is not taken from the reading. What another wrote there before is compared by the
 *  server, or written over as ever; and what another writes after is told, now that the news is open.
 *
 *  `news` is a stream that was opened before `all` was read, with what it told since, and whether some was `missed` all the same. */
export function keptThere(all: Record<string, string>, news: { stream: Stream; early: readonly Line[]; missed: boolean } = { stream: newsOf(NEWS), early: [], missed: false }): Shared {
  const held = new Map(Object.entries(all));
  /** The names whose value is not sent yet, or was sent and not answered. */
  const waiting = new Set<string>();
  /** The name that is being sent, and what another page wrote there meanwhile. */
  let going: string | null = null;
  let meanwhile: string | null = null;
  /** What is sent under that name, and what waits until it is told of. */
  let sentNow: { value: string; told: () => void } | null = null;
  /** What was sent last under each name. */
  const lastSent = new Map<string, string>();
  const heard = hearers<[string, string]>();
  const refused = hearers<[string]>();
  const { stream } = news;
  /** What was refused as it is here, by its name: another value is kept, and the one here is this page's own. */
  const untaken = new Set<string>();
  /** What was sent and is not answered yet, by its name. */
  const flying = new Map<string, Promise<unknown>>();
  /** While all is read again: the names that were sent or told of meanwhile, of which the answer may be older than what is here. */
  let unsure: Set<string> | null = null;
  const sends: typeof sent = async (key, text, heads) => {
    unsure?.add(key);
    const answer = sent(key, text, heads);
    flying.set(key, answer);
    try {
      return await answer;
    } finally {
      flying.delete(key);
    }
  };
  /** What waits until this page's own write of a text is told of. */
  const own = new Map<string, () => void>();
  const put: Put = async (key, text, from) => {
    const told = new Promise<void>((then) => own.set(key, then));
    const said = await sends(key, text, { 'x-from': from === null ? 'none' : revisionOf(from) });
    if (said.written === false) return said.there ?? '';
    await soon(told);
    return null;
  };
  /** Waits a while for this page's own write to be told of. Each is told of in its turn, so all that is heard before it is older than it. */
  const soon = async (told: Promise<void>) => {
    if (stream.readyState !== EventSource.OPEN) return;
    let late: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([told, new Promise((then) => (late = setTimeout(then, TOLD_WITHIN)))]);
    clearTimeout(late);
  };
  const saving = new Saving(() => (texts.again(), push()));
  const texts: Texts = new Texts((key) => held.get(key) ?? null, put, heard.tell, refused.tell, saving);
  const take = (key: string, value: string) => {
    untaken.delete(key);
    if (held.get(key) === value) return;
    held.set(key, value);
    heard.tell(key, value);
  };
  /** Reads all again, and takes up what differs from what was known here, but for what this page wrote itself and is not known to be
   *  kept. A reading that fails changes nothing; one that is overtaken by the next is let go. */
  const look = async () => {
    const mine = (unsure = new Set(flying.keys()));
    const now = await readAll().catch(() => null);
    if (unsure !== mine) return;
    unsure = null;
    const differ: [string, string][] = [];
    for (const [key, value] of Object.entries(now ?? {})) {
      if (mine.has(key)) continue;
      if (isCompared(key)) texts.missed(key, value);
      else if (held.get(key) !== value && !waiting.has(key) && !untaken.has(key)) {
        held.set(key, value);
        differ.push([key, value]);
      }
    }
    // Told once all of it is here: whoever hears of a new part finds its tree. What was written as it was told stands.
    for (const [key, value] of differ) if (held.get(key) === value) heard.tell(key, value);
  };
  let openings = 0;
  const catchUp = async () => {
    const [mine, before] = [(openings += 1), [...flying.values()]];
    await look();
    if (!before.length) return;
    // What was on its way already may have been written before the news was back, and another's after it: of those names nothing is known
    // until they are answered, and all is read once more.
    await Promise.allSettled(before);
    if (mine === openings) await look();
  };
  // Another page of the same app that changes something is heard; what this one wrote is not heard again.
  stream.onmessage = ({ data }) => {
    const { key, value, by } = JSON.parse(data) as { key: string; value: string; by: string };
    unsure?.add(key);
    if (isCompared(key)) {
      if (by !== PAGE) return texts.heard(key, value);
      texts.told(key, value);
      return own.get(key)?.();
    }
    // What this page has not sent yet is written over whatever is there. While it is being sent, what another wrote is taken up once it is
    // answered and told of, unless this page's own is told of after it, or is not taken in and is to be sent again.
    if (by === PAGE) {
      if (key === going) {
        meanwhile = null;
        if (value === sentNow?.value) sentNow.told();
      }
      // Told of so late that it was not waited for: what others wrote before it may have been taken up since, and this was kept after that.
      else if (value === lastSent.get(key) && !waiting.has(key)) take(key, value);
      return;
    }
    if (waiting.has(key)) return;
    if (key === going) return void (meanwhile = value);
    take(key, value);
  };
  // The server answers, maybe again: what was missed is read, and what was not answered is sent to it.
  stream.onopen = () => {
    // What is waited for may have been told while nothing was heard: it is not waited for any more, and all is read again.
    sentNow?.told();
    void catchUp();
    saving.now();
  };
  let sending: Promise<void> | null = null;
  const push = () => void (sending ??= Promise.resolve().then(send));
  const send = async () => {
    for (const key of waiting) {
      waiting.delete(key);
      [going, meanwhile] = [key, null];
      try {
        const value = held.get(key) ?? '';
        lastSent.set(key, value);
        const told = new Promise<void>((then) => (sentNow = { value, told: then }));
        await sends(key, value);
        untaken.delete(key);
        saving.taken(key, waiting.has(key));
        // The answer may come before the news of it, and what another wrote before it after the answer.
        await soon(told);
      } catch (error) {
        if (!(error instanceof NotTaken)) {
          // Nobody knows whether it was written: it is sent again, as it is by then, and the others that wait with it.
          waiting.add(key);
          going = null;
          saving.unanswered();
          break;
        }
        untaken.add(key);
        saving.refused(key, error.message, waiting.has(key));
      }
      going = null;
      if (meanwhile !== null && !waiting.has(key)) take(key, meanwhile);
    }
    sending = null;
  };
  for (const one of news.early) stream.onmessage(one);
  if (news.missed) void catchUp();
  return {
    read: (key) => (isCompared(key) ? texts.read(key) : (held.get(key) ?? null)),
    write: (key, value, from) => {
      if (isCompared(key)) return texts.write(key, value, from);
      if (held.get(key) === value) return;
      held.set(key, value);
      waiting.add(key);
      saving.begun(key);
      push();
    },
    lasting: true,
    listen: heard.add,
    refused: refused.add,
    saving,
  };
}
/** Who this window is, as every message of it says (`x-page`), and whether it is one panel of the app alone (`?see=…`, apart.ts). */
export const PAGE = crypto.randomUUID();
export const PANEL = new URLSearchParams(globalThis.location?.search ?? '').has('see');

/** What happens, and in which of the app's projects; in none where it is of them all. */
export type Heard = { in?: string | null } & Happened;

type Happened =
  | { kind: 'again' }
  | { kind: 'asked' }
  | { kind: 'message'; message: Said }
  /** With what it is asked for by (`/ask/act`), and the window it is for, or '' where none is known. An older server says neither. */
  | { kind: 'act'; given: Record<string, unknown>; id?: string; page?: string }
  | { kind: 'doing'; text: string }
  | { kind: 'planned'; tasks: { words: string; state: string }[] }
  | { kind: 'over'; ok: boolean; says: string | null; code?: number };

export interface Said {
  id: string;
  agent: boolean;
  name: string;
  text: string;
  at: number;
  pages: { id: string; name: string; lesson?: boolean }[];
}

/** Follows what happens; `again` where some of it may have been missed. */
export function follow(heard: (one: Heard) => void, again: () => void): void {
  const stream = newsOf('/api/ask/events');
  let lost = false;
  stream.onopen = () => {
    if (lost) again();
    lost = false;
  };
  stream.onerror = () => (lost = true);
  stream.onmessage = (message) => heard(JSON.parse(message.data) as Heard);
}
