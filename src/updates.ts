// What ships and what a person made of it, kept as two layers. A lesson that comes with the app, or with a package beside it, is read
// as it ships; what a person changed of it (its words, its code, its name, its file's name, its place, its removal) is theirs, kept apart
// and keyed to the lesson's id, which never changes. For each lesson the version they last took is recorded, and when a newer one comes
// the three are merged, a lesson at a time and a field at a time: what only the newer one changed is taken, what only they changed stays,
// and where both changed theirs stays and the lesson says an update is there. Pure: the tree, what was taken and what is to be written are
// answered (docs/decisions/0015).

import type { Code, Component } from './tree.ts';

/** A lesson as it ships. */
export interface Ships {
  id: string;
  kind: Code;
  title: string;
  file: string;
  words: string;
  code: string;
}
/** A lesson as a person last took it. One no longer shipped that they had changed is kept, `gone`. */
export interface Took extends Omit<Ships, 'id'> {
  gone?: true;
}
/** What was taken of a part: each lesson, the order they stood in, and those that came since and are not opened yet. */
export interface Taken {
  order: string[];
  lessons: Record<string, Took>;
  fresh: string[];
}
export type Field = 'title' | 'file' | 'words' | 'code' | 'place';
export const FIELDS: readonly Field[] = ['title', 'file', 'words', 'code', 'place'];
/** A field both changed, as each has it. */
export interface Differs {
  field: Field;
  mine: string;
  theirs: string;
}
/** A person's layer: their tree of the part, and what they wrote in a component, where they did. */
export interface Layer {
  tree: readonly Component[];
  mine: (component: string) => string | null;
}
export interface Merged {
  tree: Component[];
  taken: Taken;
  /** Components whose words are to be written: theirs, where the newer version is taken over what they wrote. */
  writes: [string, string][];
}

const CODE = new Set<string>(['assembly', 'shader', 'recipe', 'program']);
const before = <T>(order: readonly T[], one: T, among: (each: T) => boolean): T | null => {
  for (let at = order.indexOf(one) - 1; at >= 0; at -= 1) if (among(order[at]!)) return order[at]!;
  return null;
};
/** Those of two orders that moved from one to the other: all but the longest run they keep in the same order, each read among what both
 *  have. Where two runs are as long, the one with the earlier of `was` is kept: a lesson taken out and put further on is the one moved. */
export function movedIn(was: readonly string[], now: readonly string[]): Set<string> {
  const both = new Set(now);
  const [a, b] = [was.filter((one) => both.has(one)), now.filter((one) => was.includes(one))];
  const long = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) for (let j = b.length - 1; j >= 0; j -= 1) long[i]![j] = a[i] === b[j] ? long[i + 1]![j + 1]! + 1 : Math.max(long[i + 1]![j]!, long[i]![j + 1]!);
  const kept = new Set<string>();
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) {
      kept.add(a[i]!);
      [i, j] = [i + 1, j + 1];
    } else if (long[i]![j + 1]! >= long[i + 1]![j]!) j += 1;
    else i += 1;
  }
  return new Set(a.filter((one) => !kept.has(one)));
}
/** An order with one put after the nearest of those before it in another, or first. */
const putAfter = (order: readonly string[], id: string, from: readonly string[]): string[] => {
  const rest = order.filter((one) => one !== id);
  const after = before(from, id, (one) => rest.includes(one));
  const at = after === null ? 0 : rest.indexOf(after) + 1;
  return [...rest.slice(0, at), id, ...rest.slice(at)];
};

/** What there is at the first start of a part: what ships now is what was taken, so that nothing of theirs is marked or moved. */
export const tookOf = (ships: readonly Ships[]): Taken => ({
  order: ships.map((one) => one.id),
  lessons: Object.fromEntries(ships.map(({ id, ...one }) => [id, one])),
  fresh: [],
});

/** A part's one conversation. */
export const TALK: Component = { id: 'talk', kind: 'conversation', name: 'Conversation', in: null };
/** The components a lesson begins as: its folder, its words, its file. */
export const piecesOf = (one: Pick<Ships, 'id' | 'kind' | 'title' | 'file'>): Component[] => [
  { id: `f-${one.id}`, kind: 'folder', name: one.title, in: null, lab: one.id },
  { id: `l-${one.id}`, kind: 'lesson', name: 'Lesson', in: `f-${one.id}`, lab: one.id },
  { id: one.id, kind: one.kind, name: one.file, in: `f-${one.id}`, lab: one.id },
];

/** The part as it was taken, where they never changed its tree. */
export const treeOf = (taken: Taken): Component[] => [...taken.order.filter((id) => taken.lessons[id] && !taken.lessons[id]!.gone).flatMap((id) => piecesOf({ id, ...taken.lessons[id]! })), TALK];

interface Pieces {
  folder?: Component;
  lesson?: Component;
  code?: Component;
}
interface Seen {
  field: Field;
  /** The newer version changed it. */
  up: boolean;
  /** They changed it. */
  own: boolean;
  /** The two came to the same. */
  same: boolean;
  mine: string;
  theirs: string;
}

/** Everything a merge or a question of one part needs: what ships, what was taken and the person's tree, read together. `of` is what the
 *  part begins with: a lesson that came with the app before its course was a part is found by the id it had. */
class Look {
  readonly now: Map<string, Ships>;
  readonly pieces = new Map<string, Pieces>();
  tree: Component[];
  readonly order: string[];
  readonly taken: Taken;
  readonly layer: Layer;
  constructor(taken: Taken, ships: readonly Ships[], layer: Layer, of: string) {
    this.taken = taken;
    this.layer = layer;
    this.now = new Map(ships.map((one) => [one.id, one]));
    this.order = ships.map((one) => one.id);
    this.tree = [...layer.tree];
    const known = new Set([...this.now.keys(), ...Object.keys(taken.lessons)]);
    const idOf = (lab: string | undefined): string | null => (lab === undefined ? null : known.has(lab) ? lab : known.has(`${of}-${lab}`.slice(0, 38)) ? `${of}-${lab}`.slice(0, 38) : null);
    for (const one of this.tree) {
      const id = idOf(one.lab);
      if (!id) continue;
      const has = this.pieces.get(id) ?? {};
      if (one.kind === 'folder') has.folder ??= one;
      else if (one.kind === 'lesson') has.lesson ??= one;
      else if (CODE.has(one.kind)) has.code ??= one;
      this.pieces.set(id, has);
    }
  }
  get(id: string): Component | null {
    return this.tree.find((one) => one.id === id) ?? null;
  }
  /** The shipped lessons whose folders stand at the top of the tree, in its order. */
  private top(): string[] {
    return this.tree.filter((one) => one.kind === 'folder' && one.in === null).flatMap((one) => [...this.pieces].filter(([, has]) => has.folder?.id === one.id).map(([id]) => id));
  }
  private kept = (id: string) => !!this.taken.lessons[id] && !this.taken.lessons[id]!.gone;
  /** The order they were taken in, of those still taken. */
  private was = (): string[] => this.taken.order.filter(this.kept);
  /** Whether a lesson moved from where it was taken: in the newer version, or in their tree (also where they put it in a folder). */
  private movedUp = (id: string) => movedIn(this.was(), this.order).has(id);
  private movedOwn(id: string): boolean {
    const folder = this.pieces.get(id)?.folder;
    return !folder || folder.in !== null || movedIn(this.was(), this.top()).has(id);
  }

  /** Each field of a lesson that is in both versions and in their tree: as taken, as it ships now and as they have it. */
  fields(id: string): Seen[] {
    const [was, now, has] = [this.taken.lessons[id]!, this.now.get(id)!, this.pieces.get(id)!];
    const text = (field: 'title' | 'file' | 'words' | 'code', mine: string): Seen => ({ field, up: now[field] !== was[field], own: mine !== was[field], same: mine === now[field], mine, theirs: now[field] });
    const said = (one: string | null) => (one === null ? 'First' : `After ${this.titleOf(one)}`);
    const top = this.top();
    const atTop = new Set(top);
    const folder = has.folder;
    const theirs = before(this.order, id, () => true);
    const mineAfter = folder && folder.in === null ? before(top, id, (one) => this.now.has(one)) : null;
    const place: Seen = {
      field: 'place',
      up: this.movedUp(id),
      own: !!folder && this.movedOwn(id),
      same: !!folder && folder.in === null && mineAfter === before(this.order, id, (one) => atTop.has(one)),
      mine: folder && folder.in !== null ? `In ${this.get(folder.in)?.name ?? 'a folder'}` : said(mineAfter),
      theirs: said(theirs),
    };
    return [
      text('title', folder?.name ?? was.title),
      text('file', has.code?.name ?? was.file),
      text('words', (has.lesson && this.layer.mine(has.lesson.id)) ?? was.words),
      text('code', (has.code && this.layer.mine(has.code.id)) ?? was.code),
      place,
    ];
  }
  private titleOf(id: string): string {
    return this.pieces.get(id)?.folder?.name ?? this.now.get(id)?.title ?? this.taken.lessons[id]?.title ?? id;
  }

  /** What is in a lesson that is theirs: anything in its folder but its words and its file, or what was kept of its file. */
  private ownInside(id: string): boolean {
    const { folder, lesson, code } = this.pieces.get(id) ?? {};
    const ours = new Set([folder?.id, lesson?.id, code?.id]);
    return this.tree.some((one) => (folder && one.in === folder.id && !ours.has(one.id)) || (code && one.from === code.id));
  }
  /** Its folder, its words and its file, and all that is in its folder. */
  private drop(id: string): void {
    const { folder, lesson, code } = this.pieces.get(id) ?? {};
    const gone = new Set([folder?.id, lesson?.id, code?.id].filter((one): one is string => !!one));
    for (let more = true; more; ) {
      more = false;
      for (const one of this.tree) if (one.in !== null && gone.has(one.in) && !gone.has(one.id)) more = !!gone.add(one.id);
    }
    this.tree = this.tree.filter((one) => !gone.has(one.id));
    this.pieces.delete(id);
  }
  /** A field taken as it ships now. */
  apply(id: string, field: Field, writes: [string, string][]): void {
    const [now, has] = [this.now.get(id)!, this.pieces.get(id) ?? {}];
    const set = (one: Component | undefined, change: Partial<Component>) => {
      if (!one) return;
      const made = { ...one, ...change };
      this.tree = this.tree.map((each) => (each.id === one.id ? made : each));
      this.pieces.set(id, Object.fromEntries(Object.entries(this.pieces.get(id) ?? {}).map(([key, each]) => [key, each?.id === one.id ? made : each])) as Pieces);
    };
    if (field === 'title') set(has.folder, { name: now.title });
    else if (field === 'file') set(has.code, { name: now.file, kind: now.kind });
    else if (field === 'place') this.place(id);
    else {
      const one = field === 'words' ? has.lesson : has.code;
      if (one && this.layer.mine(one.id) !== null) writes.push([one.id, now[field]]);
    }
  }
  /** Puts a lesson's folder where it ships: after the nearest one before it that stands at the top, else before the nearest after it. */
  place(id: string): void {
    const folder = this.pieces.get(id)?.folder;
    if (!folder) return;
    const rest = this.tree.filter((one) => one.id !== folder.id);
    const at = (other: string) => {
      const one = this.pieces.get(other)?.folder;
      return one && one.in === null ? rest.findIndex((each) => each.id === one.id) : -1;
    };
    const after = this.order.slice(0, this.order.indexOf(id)).reverse().map(at).find((one) => one >= 0);
    const next = this.order.slice(this.order.indexOf(id) + 1).map(at).find((one) => one >= 0);
    const talk = rest.findIndex((one) => one.kind === 'conversation' && one.in === null);
    const index = after !== undefined ? after + 1 : next !== undefined ? next : talk >= 0 ? talk : rest.length;
    this.tree = [...rest.slice(0, index), { ...folder, in: null }, ...rest.slice(index)];
    this.pieces.set(id, { ...this.pieces.get(id), folder: { ...folder, in: null } });
  }

  /** The newer version, merged with what they have. */
  merge(): Merged {
    const writes: [string, string][] = [];
    const lessons: Record<string, Took> = { ...this.taken.lessons };
    const fresh = new Set(this.taken.fresh);
    const placed = new Set<string>();
    /** Where both moved a lesson, it keeps the place it was taken at, so that it says so until it is settled. */
    const held: string[] = [];
    const ships = (id: string): Took => {
      const { id: _, ...one } = this.now.get(id)!;
      return one;
    };
    for (const id of this.order) {
      const was = this.taken.lessons[id];
      const has = this.pieces.get(id);
      if (!was || was.gone || !has) {
        // New, or back: it is put where it ships, marked new. One they took out stays out.
        if (!was && !has && !this.get(`f-${id}`) && !this.get(id)) {
          const [folder, ...inside] = piecesOf(this.now.get(id)!);
          this.tree.push(folder!, ...inside);
          this.pieces.set(id, { folder: folder!, lesson: inside[0]!, code: inside[1]! });
          placed.add(id);
          fresh.add(id);
        }
        lessons[id] = ships(id);
        continue;
      }
      const next: Took = { ...was };
      for (const seen of this.fields(id)) {
        if (!seen.up) continue;
        if (seen.field === 'place') {
          if (!seen.own) placed.add(id);
          else if (!seen.same) held.push(id);
          continue;
        }
        if (seen.own && !seen.same) continue;
        if (!seen.own) this.apply(id, seen.field, writes);
        next[seen.field] = this.now.get(id)![seen.field];
        if (seen.field === 'file') next.kind = this.now.get(id)!.kind;
      }
      lessons[id] = next;
    }
    for (const [id, was] of Object.entries(this.taken.lessons)) {
      if (this.now.has(id) || was.gone) continue;
      const has = this.pieces.get(id);
      if (!has) {
        delete lessons[id];
        continue;
      }
      // No longer shipped: it goes where they never changed it, and is kept, marked, where they did, with its words as they were.
      const changed = this.ownInside(id) || this.untaken(id).some((one) => one.own);
      if (!changed) {
        this.drop(id);
        delete lessons[id];
        fresh.delete(id);
        continue;
      }
      for (const [one, text] of [[has.lesson, was.words], [has.code, was.code]] as const) if (one && this.layer.mine(one.id) === null) writes.push([one.id, text]);
      lessons[id] = { ...was, gone: true };
    }
    for (const id of this.order) if (placed.has(id)) this.place(id);
    const order = held.reduce((all, id) => putAfter(all, id, this.taken.order), [...this.order]);
    return { tree: this.tree, taken: { order, lessons, fresh: [...fresh].filter((one) => lessons[one]) }, writes };
  }
  /** Whether they changed a lesson that ships no longer: each field against what was taken. */
  private untaken(id: string): { own: boolean }[] {
    const [was, has] = [this.taken.lessons[id]!, this.pieces.get(id)!];
    const folder = has.folder;
    return [
      { own: (folder?.name ?? was.title) !== was.title },
      { own: (has.code?.name ?? was.file) !== was.file },
      { own: !!has.lesson && (this.layer.mine(has.lesson.id) ?? was.words) !== was.words },
      { own: !!has.code && (this.layer.mine(has.code.id) ?? was.code) !== was.code },
      { own: this.movedOwn(id) || (!!has.code && has.code.in !== folder?.id) },
    ];
  }

  /** What both changed of a lesson: none where it is not in both versions and their tree. */
  differs(id: string): Seen[] {
    const was = this.taken.lessons[id];
    if (!was || was.gone || !this.now.has(id) || !this.pieces.has(id)) return [];
    return this.fields(id).filter((one) => one.up && one.own && !one.same);
  }
  /** Settles what both changed: theirs is kept, or the newer version is taken. Either way it is what was taken now. */
  settle(id: string, take: boolean): Merged {
    const writes: [string, string][] = [];
    const took: Took = { ...this.taken.lessons[id]! };
    let { order } = this.taken;
    for (const { field } of this.differs(id)) {
      if (take) this.apply(id, field, writes);
      if (field === 'place') order = putAfter(order, id, this.order);
      else took[field] = this.now.get(id)![field];
      if (field === 'file') took.kind = this.now.get(id)!.kind;
    }
    return { tree: this.tree, taken: { ...this.taken, order, lessons: { ...this.taken.lessons, [id]: took } }, writes };
  }
}

/** A newer version of a part, merged with what a person has of it. */
export const merge = (taken: Taken, ships: readonly Ships[], layer: Layer, of: string): Merged => new Look(taken, ships, layer, of).merge();
/** What both they and the newer version changed of a lesson, each as it has it. */
export const differs = (taken: Taken, ships: readonly Ships[], layer: Layer, of: string, id: string): Differs[] => new Look(taken, ships, layer, of).differs(id).map(({ field, mine, theirs }) => ({ field, mine, theirs }));
/** What both changed of a lesson, settled: `take` the newer version, or keep theirs. */
export const settle = (taken: Taken, ships: readonly Ships[], layer: Layer, of: string, id: string, take: boolean): Merged => new Look(taken, ships, layer, of).settle(id, take);
/** The shipped lesson a component is of, where it is one. */
export const lessonOf = (taken: Taken, ships: readonly Ships[], one: Component | null, of: string): string | null => {
  const lab = one?.lab;
  if (!lab) return null;
  const known = (id: string) => !!taken.lessons[id] || ships.some((each) => each.id === id);
  return known(lab) ? lab : known(`${of}-${lab}`.slice(0, 38)) ? `${of}-${lab}`.slice(0, 38) : null;
};

/** Whether what ships is what was taken, lesson for lesson and in the same order: then there is nothing to merge and nothing both changed. */
export const upToDate = (taken: Taken, ships: readonly Ships[]): boolean =>
  taken.order.length === ships.length &&
  ships.every((one, at) => {
    const was = taken.lessons[one.id];
    return taken.order[at] === one.id && !!was && !was.gone && was.kind === one.kind && was.title === one.title && was.file === one.file && was.words === one.words && was.code === one.code;
  });

/** What was taken, as it was kept; null where nothing was, or nothing that can be read. */
export function readTaken(text: string | null): Taken | null {
  try {
    const said = JSON.parse(text ?? '') as Taken;
    if (!Array.isArray(said.order) || typeof said.lessons !== 'object' || said.lessons === null) return null;
    const good = (one: Took) => typeof one?.title === 'string' && typeof one.file === 'string' && typeof one.words === 'string' && typeof one.code === 'string' && CODE.has(one.kind);
    const lessons = Object.fromEntries(Object.entries(said.lessons).filter(([, one]) => good(one)));
    return { order: said.order.filter((one) => typeof one === 'string' && lessons[one]), lessons, fresh: Array.isArray(said.fresh) ? said.fresh.filter((one) => typeof one === 'string') : [] };
  } catch {
    return null;
  }
}
