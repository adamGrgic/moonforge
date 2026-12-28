// What somebody has open in this window and another window, or a command, deletes: said at once in a notice that stays, with the way to have
// it back where it was and as it was, by the list of what was deleted (deleted.ts). What this window deletes itself is said by
// placecommands.ts, and nothing here hears of it. Nothing is drawn here, and what the page does is handed in.

import type { Bench } from './bench.ts';
import type { Deleted } from './deleted.ts';
import { cameSaid } from './deleted.ts';
import { UNDO_MS } from './notices.ts';
import type { Places } from './places.ts';
import { treeIn } from './places.ts';

/** The part of the kit's notices used here (`ms: 0` stays until it is closed or pressed). */
export interface LostNotices {
  add(text: string, options: { ms: number; kind?: 'error'; action?: { label: string; run: () => void } }): number;
  dismiss(id: number): boolean;
}

/** What was deleted, by its name. Another window and the command line come by one and the same news, so it is said of both. */
export const lostSaid = (name: string): string => `${name} was deleted in another window or from the command line. What you wrote is kept.`;
/** What is gone with no line in the list, as where the Undo of what made it took it out again: there is nothing to put back by. */
export const takenSaid = (name: string): string => `${name} is not here any more: it was taken out in another window or from the command line.`;
export const BACK = 'Put it back';

/** How long the list may take to say what was deleted, once it is gone. Whoever deletes writes the list right after. */
const LISTED_WITHIN = 2000;

export interface LostOn {
  places: Places;
  bench: Bench;
  deleted: Deleted;
  notices: LostNotices;
  /** Takes the keyboard out of what is gone, before anything is drawn in its place: the files and lessons, by their ids, or with null all
   *  that is of the part. */
  letGo: (gone: readonly string[] | null) => void;
  /** Goes to a part, and opens a file or a lesson of it. */
  open: (part: string, at: string | null) => void;
  listedWithin?: number;
}

/** A part that is gone, or something of one. */
interface Loss {
  part: string;
  thing: string | null;
  name: string;
  /** What is opened once it is back. */
  at: string | null;
  /** What was gone by the same news, and is said first. */
  first: Loss | null;
  /** Its line in the list of what was deleted, once that is there. */
  line: string | null;
  notice: number | null;
  late?: ReturnType<typeof setTimeout>;
}

/** Has the losses of this window said, from now on. */
export function sayLost({ places, bench, deleted, notices, letGo, open, listedWithin = LISTED_WITHIN }: LostOn): void {
  const all = new Set<Loss>();
  // Read as it is kept: the bench may not have taken up yet what is told of here.
  const isIn = (part: string, thing: string | null): boolean => {
    const there = places.partOf(part);
    return !!there && (thing === null || treeIn(places.kept, there).get(thing) !== null);
  };
  const say = (one: Loss, text: string, action?: { label: string; run: () => void }) => {
    if (one.notice !== null) notices.dismiss(one.notice);
    one.notice = notices.add(text, { ms: 0, ...(action ? { action } : {}) });
  };
  const drop = (one: Loss) => {
    clearTimeout(one.late);
    if (one.notice !== null) notices.dismiss(one.notice);
    all.delete(one);
  };
  const putBack = (one: Loss) => () => {
    // The press itself takes the notice away. It is out of the list here first, since what is put back is heard at once.
    all.delete(one);
    one.notice = null;
    const came = deleted.putBack(one.line!);
    if (typeof came !== 'string') {
      open(one.part, one.at !== null && isIn(one.part, one.at) ? one.at : one.thing);
      if (came.note) notices.add(cameSaid(came), { ms: UNDO_MS });
    } else if (deleted.list().some(({ id }) => id === one.line)) {
      // It waits for what it was in: the way back stays.
      all.add(one);
      say(one, `${one.name} is not back. ${came}`, { label: BACK, run: putBack(one) });
    } else notices.add(came, { ms: UNDO_MS, kind: 'error' });
  };
  /** What is here again needs no notice any more; and what the list has a line of by now is said, once for all that went by it. */
  const look = () => {
    for (const one of [...all]) {
      if (isIn(one.part, one.thing)) drop(one);
      else if (one.line === null) {
        const line = deleted.took(one.part, one.thing);
        if (!line) continue;
        if ([...all].some((each) => each.line === line.id)) drop(one);
        else {
          clearTimeout(one.late);
          [one.line, one.name] = [line.id, line.name];
          say(one, lostSaid(line.name), { label: BACK, run: putBack(one) });
        }
      }
    }
  };
  /** The list says nothing of it: it was moved to another part, which is no loss, or taken out in another way. */
  const unlisted = (one: Loss) => {
    const parts = places.workspaces.flatMap((each) => each.projects).flatMap((each) => each.parts);
    if (one.thing !== null && (one.first || parts.some((each) => isIn(each.id, one.thing)))) return drop(one);
    say(one, takenSaid(one.name));
  };
  const lost = (part: string, things: readonly { id: string | null; name: string }[], at: string | null) => {
    let first: Loss | null = null;
    for (const { id, name } of things) {
      const one: Loss = { part, thing: id, name, at, first, line: null, notice: null };
      one.late = setTimeout(() => unlisted(one), listedWithin);
      all.add(one);
      first ??= one;
    }
  };

  places.onGone = (part, name) => {
    letGo(null);
    // It is looked at as the places tell that they are others: until then the part is still here.
    lost(part.id, [{ id: null, name }], bench.writes() ?? bench.chosen);
  };
  bench.onGone = (gone, at) => {
    letGo(gone.map((one) => one.id));
    lost(places.part.id, gone.map(({ id }) => ({ id, name: bench.nameOf(id) })), at);
    look();
  };
  deleted.listen(look);
  places.kept.listen?.((key) => void (all.size && /^moonforge\.(p\.[a-z0-9]+\.)?tree$/.test(key) && look()));
}
