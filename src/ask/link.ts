// The way to the Mythwright an app is served by: its API with the page's own key, a link that signs the page in once, and its
// stream of events. Nothing here knows which app it is in.

export class Refused extends Error {
  readonly status: number;
  constructor(status: number, says: string) {
    super(says);
    this.status = status;
  }
}

const KEY = 'page-key';
const SHOWS = 'page-shows';
const held = (name: string): string | null => {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
};
const hold = (name: string, value: string | undefined): void => {
  try {
    if (value) localStorage.setItem(name, value);
  } catch {
    /* kept nowhere: the page is signed in again when it is opened again */
  }
};

export async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const key = held(KEY);
  const answer = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    headers: { ...(key ? { 'x-page-key': key } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => null);
  if (!answer) throw new Refused(0, 'Mythwright is not answering. Is it still running?');
  const text = await answer.text();
  let said: unknown = null;
  try {
    said = text ? JSON.parse(text) : null;
  } catch {
    throw new Refused(answer.status, 'What answered is not Mythwright.');
  }
  if (!answer.ok) throw new Refused(answer.status, (said as { error?: { message?: string } } | null)?.error?.message ?? `It was refused (${answer.status}).`);
  return said as T;
}

/** A page somebody attached, as its HTML: shown in a frame of no origin, which has no sign-in of its own to fetch it with. */
export async function pageOf(attachment: string): Promise<string | null> {
  const key = held(KEY);
  const answer = await fetch(`/api/attachments/${attachment}/view`, { credentials: 'same-origin', headers: key ? { 'x-page-key': key } : {} }).catch(() => null);
  return answer?.ok ? answer.text() : null;
}

/** An address the browser fetches by itself (the events), which cannot carry the page's key. */
const shown = (address: string): string => {
  const by = held(SHOWS);
  return by ? `${address}${address.includes('?') ? '&' : '?'}by=${encodeURIComponent(by)}` : address;
};

/** `none`: the page is not served by a Mythwright. `out`: it is, and nobody is signed in. `in`: somebody is. */
export async function arrive(): Promise<'none' | 'out' | 'in'> {
  if (!location.protocol.startsWith('http')) return 'none';
  // The link's secret is after the #, which a browser sends nowhere; it is taken out of the address at once.
  const once = /^#once=([A-Za-z0-9_]+)$/.exec(location.hash)?.[1];
  if (once) history.replaceState(null, '', location.pathname + location.search);
  const meta = await call<{ signed_in?: boolean }>('GET', '/meta').catch(() => null);
  if (!meta || typeof meta.signed_in !== 'boolean') return 'none';
  if (once) {
    const signed = await call<{ page?: string; shows?: string }>('POST', '/auth/link', { once, page: true }).catch(() => null);
    if (signed) {
      hold(KEY, signed.page);
      hold(SHOWS, signed.shows);
      return 'in';
    }
  }
  return (await call('GET', '/me').then(() => true, () => false)) ? 'in' : 'out';
}

export interface Heard {
  topic: string;
  data: Record<string, unknown>;
  source?: { actor?: string };
}

/** Follows some topics. `again` is called where some may have been missed, to read what is shown once more. */
export function follow(topics: readonly string[], heard: (event: Heard) => void, again: () => void): () => void {
  const stream = new EventSource(shown(`/api/events?topics=${encodeURIComponent(topics.join(','))}`), { withCredentials: true });
  let lost = false;
  stream.onopen = () => {
    if (lost) again();
    lost = false;
  };
  stream.onerror = () => (lost = true);
  stream.addEventListener('behind', again);
  stream.onmessage = (message) => {
    try {
      heard(JSON.parse(message.data) as Heard);
    } catch {
      /* a line that is no event */
    }
  };
  return () => stream.close();
}
