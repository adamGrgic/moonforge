// The page's way to the app's own server, and to nothing else: let in by a link that works once, after which a cookie the page
// itself cannot read says who it is.

import type { Shared } from '../shared.ts';

/** The server did not answer, or not in its own words: the one number the page itself gives. */
const UNANSWERED = 1001;

export class Refused extends Error {
  /** Its number, which docs/errors.md says the meaning of. */
  readonly code: number;
  constructor(code: number, says: string) {
    super(says);
    this.code = code;
  }
}

/** One request: what is said is words, or JSON where it is not. */
export async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const answer = await fetch(`/api${path}`, { method, credentials: 'same-origin', headers: { 'x-page': PAGE }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }).catch(() => null);
  if (!answer) throw new Refused(UNANSWERED, 'The app’s server does not answer. It may be starting again; if this stays, open the app again.');
  const said = (await answer.json().catch(() => null)) as ({ says?: string; code?: number } & T) | null;
  if (!answer.ok || said === null) throw new Refused(said?.code ?? UNANSWERED, said?.says ?? `It was refused (${answer.status}).`);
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
  return { how: 'in', agent: said.agent === true, kept: keptThere(await call<Record<string, string>>('GET', '/kept')) };
}

/** What a person makes, kept by the server for every page of theirs: read once, and each change sent on in its turn. */
function keptThere(all: Record<string, string>): Shared {
  const held = new Map(Object.entries(all));
  const waiting = new Set<string>();
  const heard = new Set<(key: string, value: string) => void>();
  // Another page of the same app that changes something is heard; what this one wrote is not heard again.
  new EventSource('/api/kept/events').onmessage = ({ data }) => {
    const { key, value, by } = JSON.parse(data as string) as { key: string; value: string; by: string };
    if (by === PAGE || waiting.has(key) || held.get(key) === value) return;
    held.set(key, value);
    for (const one of heard) one(key, value);
  };
  let sending: Promise<void> | null = null;
  const send = async () => {
    for (const key of waiting) {
      waiting.delete(key);
      await call('PUT', `/kept/${key}`, held.get(key) ?? '').catch(() => {});
    }
    sending = null;
  };
  return {
    read: (key) => held.get(key) ?? null,
    write: (key, value) => {
      if (held.get(key) === value) return;
      held.set(key, value);
      waiting.add(key);
      sending ??= Promise.resolve().then(send);
    },
    lasting: true,
    listen: (one) => {
      heard.add(one);
      return () => heard.delete(one);
    },
  };
}
const PAGE = crypto.randomUUID();

/** What happens, and in which of the app's projects; in none where it is of them all. */
export type Heard = { in?: string | null } & Happened;

type Happened =
  | { kind: 'again' }
  | { kind: 'asked' }
  | { kind: 'message'; message: Said }
  | { kind: 'act'; given: Record<string, unknown> }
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
  const stream = new EventSource('/api/ask/events');
  let lost = false;
  stream.onopen = () => {
    if (lost) again();
    lost = false;
  };
  stream.onerror = () => (lost = true);
  stream.onmessage = (message) => heard(JSON.parse(message.data) as Heard);
}
