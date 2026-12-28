// What ships and what a person made of it, kept as two layers. A lesson that comes with the app, or with a package beside it, is read
// as it ships; what a person changed of it (its words, its code, its name, its file's name, its place, its removal) is theirs, kept apart
// and keyed to the lesson's id, which never changes. For each lesson the version they last took is recorded, and when a newer one comes
// the three are merged, a lesson at a time and a field at a time: what only the newer one changed is taken, what only they changed stays,
// and where both changed theirs stays and the lesson says an update is there. Of a program both changed the lines that say what it is run
// with are taken still, where theirs are as they shipped (runlines.ts). Pure: the tree, what was taken and what is to be written are
// answered (docs/decisions/0015). In a part of one's own a lesson that ships is followed where nothing in it was theirs, as it was put
// there or since: it is recorded as it was taken, and merged from then on where it stands (docs/decisions/0040). One whose place another
// took is turned there (docs/decisions/0039).

import type { Earlier } from './earlier.ts';
import { digestOf, shippedAs, stepShippedAs } from './earlier.ts';
import { titleOf } from './names.ts';
import { filesNamed } from './notebook.ts';
import { endingOf } from './program.ts';
import type { Shipped } from './runlines.ts';
import { relined, shippedWith } from './runlines.ts';
import type { Version } from './samecode.ts';
import { alreadyReplaced, placeholdersPut, sameCode } from './samecode.ts';
import type { Code, Component } from './tree.ts';

/** The folder a lesson ships in within its part, where the part is a course of several joined as one (docs/decisions/0024). */
export interface Group {
  id: string;
  name: string;
}
/** A step of a lesson after its first, as it ships: a file of its own beside the lesson's, by an id the lesson's with `--s-` and its
 *  file's name (`--` and its number in a lesson that comes with the app itself), so that one put in before it moves nothing. */
export interface Step {
  id: string;
  kind: Code;
  file: string;
  code: string;
}
/** A lesson as it ships. One to read is of the kind `lesson`: it has no file, and so no name of one and no code. */
export interface Ships {
  id: string;
  kind: Code | 'lesson';
  title: string;
  file: string;
  words: string;
  code: string;
  /** Its steps after the first, each a file beside its own. */
  steps?: readonly Step[];
  group?: Group;
  /** Where the part is this one lesson: its words and its file stand at the top of the part, in no folder of their own. */
  bare?: true;
  /** The lesson whose place it takes, by the id that one had: the same lesson, written again in another language. */
  was?: string;
}
/** A step as a person last took it. Where both they and a newer version changed its code, `was` is the code it was taken with before:
 *  what they wrote is weighed against it, and the step says an update is there, until it is settled. */
export interface Held extends Step {
  was?: string;
}
/** The lesson another took the place of, as it was last taken: the component its words were, its file's name, and its steps' ids, the
 *  first its own. What was done in it is told by these once it is gone. */
export interface From {
  words: string;
  file: string;
  steps: readonly string[];
}
/** A lesson as a person last took it. One no longer shipped that they had changed is kept, `gone`; `moved` where they had put it where it
 *  stands themselves, so that it stays there. One that took another's place says what that was, `from`. */
export interface Took extends Omit<Ships, 'id' | 'steps' | 'was'> {
  steps?: readonly Held[];
  gone?: true;
  moved?: true;
  from?: From;
}
/** What was taken of a part: each lesson, the order they stood in, and those that came since and are not opened yet. */
export interface Taken {
  order: string[];
  lessons: Record<string, Took>;
  fresh: string[];
  /** Lessons that took another's place, each as the component that one's words were and the one its own are, until whether that one was
   *  done is carried to it: once, by whoever reads the lessons done (places.ts). */
  carry?: [string, string][];
}
export type Field = 'title' | 'file' | 'words' | 'code' | 'place';
export const FIELDS: readonly Field[] = ['title', 'file', 'words', 'code', 'place'];
/** A field both changed, as each has it. Of a step's own file, its code, with the file's name as they have it and the step's id. */
export interface Differs {
  field: Field;
  mine: string;
  theirs: string;
  file?: string;
  step?: string;
}
const FIELD_NAMES: Readonly<Record<Field, string>> = { title: 'its name', file: 'the name of its file', words: 'its words', code: 'its code', place: 'where it stands' };
/** What of a lesson both changed is called where it is said: a step's own file by its name. */
export const fieldName = (one: Differs): string => (one.file ? `the code of ${one.file}` : FIELD_NAMES[one.field]);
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
  /** Steps whose code shipped changed since it was taken, in more than its comments and the lines that only stand in (samecode.ts): a right
   *  answer to what they were is not one to what they are. A step whose checks alone changed is not among them: a check that was mended is
   *  no fault of the learner's. */
  unjudged?: string[];
}

const CODE = new Set<string>(['assembly', 'shader', 'recipe', 'program']);
/** Whether a newer version of a program has nothing for whoever wrote `mine`: all it changed are placeholders they replaced already
 *  (samecode.ts), and the lines that say what it is run with, which are comments there, are the same in both (runlines.ts). */
const hasNothingFor = (was: Version, now: Version, mine: string): boolean =>
  !relined(endingOf(was.file), { was: was.code, now: now.code }, was.code) && alreadyReplaced(was, now, mine);
/** What was taken of a lesson, said to ship in a group now, or in none. */
const grouped = (took: Took, group: Group | undefined): void => {
  if (group) took.group = group;
  else delete took.group;
};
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
export const putAfter = (order: readonly string[], id: string, from: readonly string[]): string[] => {
  const rest = order.filter((one) => one !== id);
  const after = before(from, id, (one) => rest.includes(one));
  const at = after === null ? 0 : rest.indexOf(after) + 1;
  return [...rest.slice(0, at), id, ...rest.slice(at)];
};

/** The component a lesson's words are, as it begins. */
const wordsOf = (lesson: string): string => `l-${lesson}`;
const carrying = (carry: [string, string][]): Pick<Taken, 'carry'> => (carry.length ? { carry } : {});

/** What there is at the first start of a part: what ships now is what was taken, so that nothing of theirs is marked or moved. */
export const tookOf = (ships: readonly Ships[]): Taken => ({
  order: ships.map((one) => one.id),
  lessons: Object.fromEntries(ships.map(({ id, was: _, ...one }) => [id, one])),
  fresh: [],
  ...carrying(ships.flatMap(({ id, was }): [string, string][] => (was === undefined ? [] : [[wordsOf(was), wordsOf(id)]]))),
});

/** A part's one conversation. */
export const TALK: Component = { id: 'talk', kind: 'conversation', name: 'Conversation', in: null };
/** The folder of a group, which holds the lessons that ship in it; null for the top of the part. */
export const homeOf = (group: Group | undefined): string | null => (group ? `g-${group.id}` : null);
const groupFolder = (group: Group): Component => ({ id: homeOf(group)!, kind: 'folder', name: group.name, in: null });
/** The components a lesson begins as: its folder, in its group's where it has one, its words, its file, and a file for each step
 *  after its first. Where the part is the one lesson, its words and its files stand at the top with no folder. */
export function piecesOf(one: Pick<Ships, 'id' | 'kind' | 'title' | 'file' | 'group' | 'bare' | 'steps'>): Component[] {
  const file = (folder: string | null): Component[] => (one.kind === 'lesson' ? [] : [{ id: one.id, kind: one.kind, name: one.file, in: folder, lab: one.id }]);
  const own: Component[] = one.bare
    ? [{ id: `l-${one.id}`, kind: 'lesson', name: 'Lesson', in: null, lab: one.id }, ...file(null)]
    : [
        { id: `f-${one.id}`, kind: 'folder', name: one.title, in: homeOf(one.group), lab: one.id },
        { id: `l-${one.id}`, kind: 'lesson', name: 'Lesson', in: `f-${one.id}`, lab: one.id },
        ...file(`f-${one.id}`),
      ];
  return [...own, ...(one.steps ?? []).map((step) => stepPiece(step, one.bare ? null : `f-${one.id}`))];
}
/** A step's file, in the lesson's folder: its lab is its own, by its id. */
const stepPiece = (step: Step, folder: string | null): Component => ({ id: step.id, kind: step.kind, name: step.file, in: folder, lab: step.id });
/** A file's name as the id of a step is made of it: less its ending, in small letters, digits and dashes. */
const stemOf = (file: string): string => file.replace(/\.[a-z]+$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
/** Whether a component is a step of a lesson after its first. */
const isStepOf = (one: Component, lesson: string): boolean => one.id.startsWith(`${lesson}--`) && one.lab === one.id;
/** Whether a file of a lesson after its first is an example, from which no step goes on. */
const isExample = (one: Step, lesson: string): boolean => one.id.startsWith(`${lesson}--e-`);

/** Lessons as they begin, in their order: each group's folder before the first lesson in it. */
export function laidOut(all: readonly Pick<Ships, 'id' | 'kind' | 'title' | 'file' | 'group' | 'bare' | 'steps'>[]): Component[] {
  const made = new Set<string>();
  return all.flatMap((one) => {
    const group = one.group && !made.has(one.group.id) ? [groupFolder(one.group)] : [];
    if (one.group) made.add(one.group.id);
    return [...group, ...piecesOf(one)];
  });
}
/** The part as it was taken, where they never changed its tree. */
export const treeOf = (taken: Taken): Component[] => [...laidOut(taken.order.filter((id) => taken.lessons[id] && !taken.lessons[id]!.gone).map((id) => ({ id, ...taken.lessons[id]! }))), TALK];

/** A lesson's name with the number another name has, or with none where that one has none. */
const numberedAs = (name: string, title: string): string => name.slice(0, name.length - titleOf(name).length) + titleOf(title);
/** What a part of one's own is merged with: each lesson that is followed there, as `ships` gives it now, with the number it has there, in
 *  the order it was taken. One that ships no longer is as it was taken: nothing of such a part goes by itself. */
export const standing = (taken: Taken, ships: (id: string) => Ships | null): Ships[] =>
  taken.order.flatMap((id) => {
    const { gone, moved: _, from: __, ...was } = taken.lessons[id]!;
    if (gone) return [];
    const now = ships(id);
    if (!now) return [{ id, ...was }];
    const { group: ___, bare: ____, ...rest } = now;
    return [{ ...rest, title: titleOf(now.title) === titleOf(was.title) ? was.title : numberedAs(was.title, now.title), ...(was.bare ? { bare: true as const } : {}) }];
  });

/** What in a lesson that stands in a part of their own is theirs: a text or a name that never shipped (of its words, its code, a step's
 *  code, or a file), a file they put in it, an output they kept, a run of code that never shipped, words that wait to be put in. `alone`
 *  where only a file of it is there, which is no lesson, and `unknown` where nothing says what it ever shipped with. */
export type Theirs = 'words' | 'code' | 'step' | 'name' | 'file' | 'output' | 'run' | 'waiting' | 'alone' | 'unknown';
/** One version of a lesson as `Earlier` says it, so that its texts are weighed by it as by any other's. */
export const asEarlier = (id: string, one: Pick<Ships, 'title' | 'file' | 'words' | 'code' | 'steps'>): Earlier => ({
  titles: [titleOf(one.title)],
  files: [one.file],
  words: [digestOf(one.words)],
  code: [digestOf(one.code)],
  steps: Object.fromEntries((one.steps ?? []).map((step) => [step.id.slice(id.length + 2), [digestOf(step.code)]])),
  names: (one.steps ?? []).map((step) => step.file),
});

/** An old lesson that stands in a part of one's own, to be turned there: the lesson that took its place (`was`, the old one's id), what the
 *  old one ever shipped with, and whether it is kept, since something in it is theirs. */
export interface Turning {
  into: Ships & { was: string };
  earlier?: Earlier | undefined;
  kept: boolean;
  /** Whether the old one was done has been carried to the new one already. */
  carried?: boolean;
}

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
  /** The part is somebody's own: a lesson stands where they put it, and that says nothing of what they changed. */
  private readonly own: boolean;
  constructor(taken: Taken, ships: readonly Ships[], layer: Layer, of: string, own = false) {
    this.taken = taken;
    this.layer = layer;
    this.own = own;
    this.now = new Map(ships.map((one) => [one.id, one]));
    this.order = ships.map((one) => one.id);
    this.tree = [...layer.tree];
    const known = new Set([...this.now.keys(), ...Object.keys(taken.lessons), ...(own ? ships.flatMap((one) => one.was ?? []) : [])]);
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
  /** Where a lesson's folder stands as it was taken, or as it ships where it was not: at the top, or in its group's folder. */
  private home(id: string): string | null {
    if (this.own) return this.pieces.get(id)?.folder?.in ?? null;
    return homeOf((this.taken.lessons[id] ?? this.now.get(id))?.group);
  }
  /** Every component as it is listed, each folder's after it. */
  private listed(from: string | null = null): Component[] {
    return this.tree.filter((one) => one.in === from).flatMap((one) => [one, ...(one.kind === 'folder' ? this.listed(one.id) : [])]);
  }
  /** The shipped lessons whose folders stand where they were taken, at the top or in their group's folder, in the order they are listed. */
  private top(): string[] {
    const folders = new Map([...this.pieces].map(([id, has]) => [has.folder?.id, id]));
    return this.listed().flatMap((one) => (one.kind === 'folder' && folders.has(one.id) && one.in === this.home(folders.get(one.id)!) ? [folders.get(one.id)!] : []));
  }
  private kept = (id: string) => !!this.taken.lessons[id] && !this.taken.lessons[id]!.gone;
  /** The order they were taken in, of those still taken. */
  private was = (): string[] => this.taken.order.filter(this.kept);
  /** Whether a lesson moved from where it was taken: in the newer version, or in their tree (also where they put it in a folder). */
  private movedUp = (id: string) => !this.own && (movedIn(this.was(), this.order).has(id) || (!!this.taken.lessons[id] && this.now.has(id) && this.home(id) !== homeOf(this.now.get(id)!.group)));
  private movedOwn(id: string): boolean {
    if (this.own) return false;
    const folder = this.pieces.get(id)?.folder;
    // A lesson that is its part has no folder, and no place among others to be moved from.
    if (!folder && (this.taken.lessons[id] ?? this.now.get(id))?.bare) return false;
    return !folder || folder.in !== this.home(id) || movedIn(this.was(), this.top()).has(id);
  }

  /** Each field of a lesson that is in both versions and in their tree: as taken, as it ships now and as they have it. */
  fields(id: string): Seen[] {
    const [was, now, has] = [this.taken.lessons[id]!, this.now.get(id)!, this.pieces.get(id)!];
    const text = (field: 'title' | 'file' | 'words' | 'code', mine: string): Seen => ({ field, up: now[field] !== was[field], own: mine !== was[field], same: mine === now[field], mine, theirs: now[field] });
    const said = (one: string | null) => (one === null ? 'First' : `After ${this.titleOf(one)}`);
    const top = this.top();
    const atTop = new Set(top);
    const folder = has.folder;
    const home = this.home(id);
    const shipsIn = homeOf(now.group);
    const theirs = before(this.order, id, () => true);
    const atHome = !!folder && folder.in === home;
    const mineAfter = atHome ? before(top, id, (one) => this.now.has(one)) : null;
    const where = (one: string | null) => (one === null ? 'At the top' : `In ${this.get(one)?.name ?? now.group?.name ?? 'a folder'}`);
    const place: Seen = {
      field: 'place',
      up: this.movedUp(id),
      own: !!folder && this.movedOwn(id),
      same: atHome && home === shipsIn && mineAfter === before(this.order, id, (one) => atTop.has(one)),
      mine: folder && !atHome ? where(folder.in) : said(mineAfter),
      theirs: home === shipsIn ? said(theirs) : `${where(shipsIn)}, ${said(theirs).toLowerCase()}`,
    };
    const code = text('code', (has.code && this.layer.mine(has.code.id)) ?? was.code);
    // Where the newer version put a placeholder where they wrote their own already, there is nothing in it for them.
    if (code.up && code.own && hasNothingFor(was, now, code.mine)) code.same = true;
    // In a part of their own a lesson is numbered by where they put it: a number alone is no change of its name, and is never taken.
    const name = folder?.name ?? was.title;
    const [had, ships, mine] = [was.title, now.title, name].map(titleOf);
    const title: Seen = this.own ? { field: 'title', up: ships !== had, own: mine !== had, same: mine === ships, mine: name, theirs: numberedAs(name, now.title) } : text('title', name);
    return [
      title,
      text('file', has.code?.name ?? was.file),
      text('words', (has.lesson && this.layer.mine(has.lesson.id)) ?? was.words),
      code,
      place,
    ];
  }
  private titleOf(id: string): string {
    return this.pieces.get(id)?.folder?.name ?? this.now.get(id)?.title ?? this.taken.lessons[id]?.title ?? id;
  }

  /** What is in a lesson that is theirs: anything in its folder but its words and its files, or what was kept of one of those. */
  private inside(id: string): Component[] {
    const { folder, lesson, code } = this.pieces.get(id) ?? {};
    // A step's file is the lesson's, as its first is: what they wrote in one is theirs by what they wrote (untaken).
    const steps = new Set(this.tree.filter((one) => isStepOf(one, id)).map((one) => one.id));
    const ours = new Set([folder?.id, lesson?.id, code?.id, ...steps]);
    // In a part of their own that is the lesson, what stands beside its words was in its folder: a file or a lesson of theirs, or a folder
    // that holds one. A folder of lessons that ship was put there since.
    const made = (one: Component) => one.lab === undefined && one.kind !== 'folder' && one.kind !== 'conversation';
    const beside = (one: Component) => this.own && !folder && one.in === (lesson ?? code)?.in && (made(one) || (one.kind === 'folder' && one.lab === undefined && this.listed(one.id).some(made)));
    return this.tree.filter((one) => (folder && one.in === folder.id && !ours.has(one.id)) || beside(one) || (one.from !== undefined && (one.from === code?.id || steps.has(one.from))));
  }
  private ownInside = (id: string): boolean => this.inside(id).length > 0;
  /**
   * What in a lesson that stands in a part of their own is theirs, by what it ever shipped with; none where nothing is, and it may be
   * brought up to what ships. Its place, its folder and its own name say nothing of it. `known` is false where only the version that
   * ships now is known: then a text that is another is not known to be anybody's, and counts as theirs.
   */
  theirs(id: string, ever: Earlier | undefined, known = true): Theirs[] {
    const has = this.pieces.get(id);
    if (!has) return [];
    if (!has.folder && !has.lesson) return ['alone'];
    const found = new Set<Theirs>(this.inside(id).map((one) => (one.from !== undefined || one.kind === 'artifact' ? 'output' : 'file')));
    if (!ever) return [...found.add('unknown')];
    const never = (what: Theirs) => void found.add(known ? what : 'unknown');
    const wrote = (one: Component | undefined, among: (text: string) => boolean) => ((said) => said !== null && !among(said))(one ? this.layer.mine(one.id) : null);
    if (wrote(has.lesson, (said) => shippedAs(ever.words, said))) never('words');
    if (wrote(has.code, (said) => shippedAs(ever.code, said))) never('code');
    if (has.code && !ever.files.includes(has.code.name)) never('name');
    // A file of the lesson that they put somewhere else.
    if (has.code && has.code.in !== (has.folder?.id ?? has.lesson?.in)) found.add('file');
    for (const step of this.tree.filter((one) => isStepOf(one, id))) {
      if (wrote(step, (said) => stepShippedAs(ever, step.id.slice(id.length + 2), said))) never('step');
      if (ever.names && !ever.names.includes(step.name)) never('name');
    }
    return [...found];
  }
  /**
   * The programs of a lesson that stands in a part of their own and is not followed there, each by its id with the lines that say what it is
   * run with as they ship now, where theirs are lines it shipped with (runlines.ts). What it shipped as is known by digests alone, so they
   * are known only where the program that ships now, with their lines in it, is one that shipped: where an update changed nothing else.
   */
  lined(id: string, ever: Earlier): [string, string][] {
    const now = this.now.get(id)!;
    const writes: [string, string][] = [];
    const above: Shipped[] = [];
    const first = { at: this.pieces.get(id)?.code ?? null, code: now.code, shipped: (text: string) => shippedAs(ever.code, text) };
    const steps = (now.steps ?? []).filter((step) => !isExample(step, id)).map((step) => ({ at: this.get(step.id), code: step.code, shipped: (text: string) => stepShippedAs(ever, step.id.slice(id.length + 2), text) }));
    for (const { at, code, shipped } of [first, ...steps]) {
      const mine = at && this.layer.mine(at.id);
      const ending = endingOf(at?.name ?? '');
      const one = { was: (mine !== null && shippedWith(ending, code, mine, shipped, above.length > 0)) || code, now: code };
      const lined = mine === null ? null : relined(ending, one, mine, above);
      if (lined && lined.mine !== mine) writes.push([at!.id, lined.mine]);
      above.push(one);
    }
    return writes;
  }
  /**
   * A lesson that stands in a part of their own, and in which nothing is theirs, as it was taken: its texts as they stand there, which are
   * of the version it was put there with. Merged from there, it comes to what ships now. A name they gave is theirs, and is no update to
   * be settled. A file of it that is not there is one they took out where the words that stand there give it a place, or where its words
   * or its first file are not there either: it stays out. Any other came since. So did a step with no code of its own, unless something
   * was written in it here: the app once left such a step out though the words named it, so that it was never there to be taken out. Where
   * the lesson was `moved` here just now that says nothing: its files may come one at a time, and this one be on its way.
   */
  asTaken(id: string, ever: Earlier | undefined, moved = false): Took {
    const [now, has] = [this.now.get(id)!, this.pieces.get(id)!];
    const text = (one: Component | undefined) => (one ? this.layer.mine(one.id) : null);
    const name = has.folder?.name;
    const words = text(has.lesson) ?? now.words;
    const named = new Set(filesNamed(words).flatMap((file) => (file ? [file.toLowerCase(), stemOf(file)] : [])));
    const never = (step: Step) => !moved && step.code === '' && this.layer.mine(step.id) === null;
    const out = (step: Step) => !has.lesson || !has.code || (!never(step) && (named.has(step.file.toLowerCase()) || named.has(step.id.slice(id.length + 4))));
    const stands = this.tree.filter((one) => isStepOf(one, id));
    const steps: Step[] = [
      ...stands.map((one) => ({ id: one.id, kind: one.kind as Code, file: one.name, code: text(one) ?? now.steps?.find((step) => step.id === one.id)?.code ?? '' })),
      ...(now.steps ?? []).filter((step) => !stands.some((one) => one.id === step.id) && out(step)),
    ];
    return {
      kind: (has.code?.kind as Code | undefined) ?? now.kind,
      title: name === undefined ? titleOf(now.title) : ever?.titles.includes(titleOf(name)) ? name : now.title,
      file: has.code?.name ?? now.file,
      words,
      code: text(has.code) ?? now.code,
      ...(steps.length ? { steps } : {}),
      ...(has.folder ? {} : { bare: true as const }),
    };
  }
  /** Its folder, its words and its file, and all that is in its folder. */
  private drop(id: string): void {
    const { folder, lesson, code } = this.pieces.get(id) ?? {};
    const gone = new Set([folder?.id, lesson?.id, code?.id, ...this.tree.filter((one) => isStepOf(one, id)).map((one) => one.id)].filter((one): one is string => !!one));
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
    if (field === 'title') set(has.folder, { name: this.own && has.folder ? numberedAs(has.folder.name, now.title) : now.title });
    else if (field === 'file') set(has.code, { name: now.file, kind: now.kind });
    else if (field === 'place') this.place(id);
    else {
      const one = field === 'words' ? has.lesson : has.code;
      if (one && this.layer.mine(one.id) !== null) writes.push([one.id, now[field]]);
    }
  }
  /**
   * A lesson's steps after its first as they ship now. A step that came is put in after the lesson's last file; one that ships no
   * longer goes where they never wrote in it; the name of one they never renamed is taken, and its code where theirs is as it was
   * taken. Where both changed its code, what they wrote stays theirs and the step says an update is there, as a lesson's file does:
   * answered, by the step's id, with the code it was taken with before, which theirs is weighed against until it is settled.
   */
  private restep(id: string, was: readonly Held[], now: readonly Step[], writes: [string, string][], unjudged: string[]): Map<string, string> {
    const held = new Map<string, string>();
    const has = this.pieces.get(id) ?? {};
    const bare = !!(this.taken.lessons[id] ?? this.now.get(id))?.bare;
    const home = has.folder?.id ?? (bare ? (this.own ? (has.lesson ?? has.code)?.in : null) : undefined);
    if (home === undefined) return held;
    const wrote = (step: Step) => this.layer.mine(step.id);
    /** The lesson's programs before a step, each as it was taken and as it ships now. */
    const aboveOf = (step: Step): Shipped[] => [
      { was: this.taken.lessons[id]!.code, now: this.now.get(id)!.code },
      ...now.slice(0, now.indexOf(step)).flatMap((one) => {
        const had = was.find((each) => each.id === one.id);
        return had && !isExample(one, id) ? [{ was: had.was ?? had.code, now: one.code }] : [];
      }),
    ];
    for (const step of was)
      if (!now.some((each) => each.id === step.id) && this.get(step.id) && (wrote(step) ?? step.code) === step.code) this.tree = this.tree.filter((one) => one.id !== step.id);
    for (const step of now) {
      const had = this.get(step.id);
      const before = was.find((each) => each.id === step.id);
      if (before && !sameCode(before, step) && !placeholdersPut(before, step)) unjudged.push(step.id);
      if (had) {
        if (before && had.name === before.file && before.file !== step.file) this.tree = this.tree.map((one) => (one.id === step.id ? { ...one, name: step.file, kind: step.kind } : one));
        let mine = wrote(step);
        if (before && mine !== null && mine === before.code && before.code !== step.code) writes.push([step.id, step.code]);
        let base = before?.was ?? before?.code;
        if (base !== undefined && mine !== null && mine !== base && mine !== before!.code && mine !== step.code) {
          // The lines that say what it is run with are taken where theirs are as they shipped, also those of a step above that it goes on from.
          const lined = relined(endingOf(had.name), { was: base, now: step.code }, mine, aboveOf(step));
          if (lined && lined.mine !== mine) writes.push([step.id, lined.mine]);
          if (lined) ({ mine, base } = lined);
        }
        // Both changed its code since it was last settled: theirs stays, and it is said.
        if (base !== undefined && mine !== null && mine !== base && mine !== step.code && base !== step.code && !hasNothingFor({ ...before!, code: base }, step, mine)) held.set(step.id, base);
        continue;
      }
      if (before) continue;
      // After the last file of the lesson that stands where its steps do.
      const last = this.tree.findLastIndex((one) => one.in === home && (one.id === id || isStepOf(one, id)));
      const at = last >= 0 ? last + 1 : this.tree.length;
      this.tree = [...this.tree.slice(0, at), stepPiece(step, home), ...this.tree.slice(at)];
    }
    return held;
  }
  /** Puts a lesson's folder where it ships, at the top or in its group's folder: after the nearest one before it that stands there, else
   *  before the nearest after it, else first in its group's folder or last at the top. */
  place(id: string): void {
    const folder = this.pieces.get(id)?.folder;
    if (!folder) return;
    const group = this.now.get(id)?.group;
    const home = homeOf(group);
    if (group) this.grouped(group);
    const rest = this.tree.filter((one) => one.id !== folder.id);
    const at = (other: string) => {
      const one = this.pieces.get(other)?.folder;
      return one && one.id !== folder.id && one.in === home ? rest.findIndex((each) => each.id === one.id) : -1;
    };
    const after = this.order.slice(0, this.order.indexOf(id)).reverse().map(at).find((one) => one >= 0);
    const next = this.order.slice(this.order.indexOf(id) + 1).map(at).find((one) => one >= 0);
    const talk = rest.findIndex((one) => one.kind === 'conversation' && one.in === null);
    const first = home === null ? (talk >= 0 ? talk : rest.length) : rest.findIndex((one) => one.id === home) + 1;
    const index = after !== undefined ? after + 1 : next !== undefined ? next : first;
    this.tree = [...rest.slice(0, index), { ...folder, in: home }, ...rest.slice(index)];
    this.pieces.set(id, { ...this.pieces.get(id), folder: { ...folder, in: home } });
  }
  /** Puts the folder of a lesson that is kept right after that of the lesson that took its place. */
  private follow(id: string, after: string): void {
    const [folder, led] = [this.pieces.get(id)?.folder, this.pieces.get(after)?.folder];
    if (!folder || !led) return;
    const rest = this.tree.filter((one) => one.id !== folder.id);
    const at = rest.findIndex((one) => one.id === led.id) + 1;
    this.tree = [...rest.slice(0, at), { ...folder, in: led.in }, ...rest.slice(at)];
  }
  /** A group's folder, made where it is not there: at the top, after the folder of the group before it, else before the one after it. */
  private grouped(group: Group): void {
    if (this.get(homeOf(group)!)) return;
    const groups = [...new Set(this.order.flatMap((one) => (this.now.get(one)!.group ? [this.now.get(one)!.group!.id] : [])))];
    const at = (other: string) => this.tree.findIndex((one) => one.id === `g-${other}` && one.in === null);
    const before = groups.slice(0, groups.indexOf(group.id)).reverse().map(at).find((one) => one >= 0);
    const after = groups.slice(groups.indexOf(group.id) + 1).map(at).find((one) => one >= 0);
    const talk = this.tree.findIndex((one) => one.kind === 'conversation' && one.in === null);
    const index = before !== undefined ? before + 1 : after !== undefined ? after : talk >= 0 ? talk : this.tree.length;
    this.tree = [...this.tree.slice(0, index), groupFolder(group), ...this.tree.slice(index)];
  }
  /** The folders of the groups as they ship now: one they never renamed takes its new name, and one that ships no longer goes where
   *  nothing is left in it. */
  private regroup(): void {
    const name = (all: Iterable<{ group?: Group }>) => new Map([...all].flatMap((one) => (one.group ? [[homeOf(one.group)!, one.group.name] as const] : [])));
    const [was, now] = [name(Object.values(this.taken.lessons)), name(this.now.values())];
    this.tree = this.tree.flatMap((one) => {
      if (one.kind !== 'folder' || one.in !== null || !was.has(one.id)) return [one];
      if (now.has(one.id)) return [one.name === was.get(one.id) ? { ...one, name: now.get(one.id)! } : one];
      return this.tree.some((each) => each.in === one.id) ? [one] : [];
    });
  }

  /** The newer version, merged with what they have. */
  merge(): Merged {
    const writes: [string, string][] = [];
    const unjudged: string[] = [];
    const lessons: Record<string, Took> = { ...this.taken.lessons };
    const fresh = new Set(this.taken.fresh);
    const placed = new Set<string>();
    /** Where both moved a lesson, it keeps the place it was taken at, so that it says so until it is settled. */
    const held: string[] = [];
    const ships = (id: string): Took => {
      const { id: _, was: __, ...one } = this.now.get(id)!;
      return one;
    };
    // What they moved and changed of the lessons they have is read before any goes: beside fewer lessons a move could not be told.
    const had = Object.keys(this.taken.lessons).filter((id) => this.pieces.has(id));
    const moved = new Set(had.filter((id) => this.movedOwn(id)));
    const changed = new Set(had.filter((id) => !this.now.has(id) && (this.ownInside(id) || this.untaken(id).some((one) => one.own))));
    /** The lesson that ships no longer whose place one takes. */
    const oldOf = (id: string): string | undefined => ((old) => (old !== undefined && !this.now.has(old) ? old : undefined))(this.now.get(id)!.was);
    /** Those that moved in the newer version, each by the id it was taken with. */
    const movedUp = movedIn(this.was(), this.order.map((id) => oldOf(id) ?? id));
    /** The lessons that came in another's place, each with that one. */
    const turned: [string, string][] = [];
    const from = (old: string): Pick<Took, 'from'> => {
      const was = this.taken.lessons[old];
      return was ? { from: { words: this.pieces.get(old)?.lesson?.id ?? wordsOf(old), file: was.file, steps: [old, ...(was.steps ?? []).map((step) => step.id).filter((step) => !step.startsWith(`${old}--e-`))] } } : {};
    };
    for (const id of this.order) {
      const was = this.taken.lessons[id];
      const has = this.pieces.get(id);
      if (!was || was.gone || !has) {
        let came: Pick<Took, 'from'> = was?.from ? { from: was.from } : {};
        // New, or back: it is put where it ships, marked new. One they took out stays out.
        if (!was && !has && !this.get(`f-${id}`) && !this.get(id)) {
          const [first, ...inside] = piecesOf(this.now.get(id)!);
          // One that takes another's place stands right before it, also where they had moved that one; it goes elsewhere only where the
          // newer version moved it and they did not.
          const old = oldOf(id);
          if (old !== undefined) {
            turned.push([id, old]);
            came = from(old);
          }
          const stood = old === undefined ? undefined : this.pieces.get(old)?.folder;
          const stays = !!stood && (moved.has(old!) || (!movedUp.has(old!) && stood.in === first!.in));
          const folder = stays ? { ...first!, in: stood.in } : first!;
          this.tree.splice(stood ? this.tree.findIndex((one) => one.id === stood.id) : this.tree.length, 0, folder, ...inside);
          this.pieces.set(id, { folder, lesson: inside[0]!, code: inside[1]! });
          if (!stays) placed.add(id);
          fresh.add(id);
        }
        lessons[id] = { ...ships(id), ...came };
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
        if (seen.own && !seen.same) {
          // The lines that say what it is run with are taken all the same, where theirs are as they shipped (runlines.ts).
          const lined = seen.field === 'code' ? relined(endingOf(has.code!.name), { was: was.code, now: seen.theirs }, seen.mine) : null;
          if (lined && lined.mine !== seen.mine) writes.push([has.code!.id, lined.mine]);
          if (lined) next.code = lined.mine === seen.theirs ? seen.theirs : lined.base;
          continue;
        }
        if (!seen.own) this.apply(id, seen.field, writes);
        next[seen.field] = this.now.get(id)![seen.field];
        if (seen.field === 'file') next.kind = this.now.get(id)!.kind;
      }
      // The group it ships in is taken with its place, unless both moved it and it waits to be settled.
      if (!held.includes(id)) grouped(next, this.now.get(id)!.group);
      const both = this.restep(id, was.steps ?? [], this.now.get(id)!.steps ?? [], writes, unjudged);
      const steps = this.now.get(id)!.steps;
      if (steps?.length) next.steps = steps.map((step) => (both.has(step.id) ? { ...step, was: both.get(step.id)! } : step));
      else delete next.steps;
      lessons[id] = next;
    }
    const carry = [...(this.taken.carry ?? []), ...turned.map(([id, old]): [string, string] => [this.pieces.get(old)?.lesson?.id ?? wordsOf(old), wordsOf(id)])];
    for (const [id, was] of Object.entries(this.taken.lessons)) {
      if (this.now.has(id) || was.gone) continue;
      const has = this.pieces.get(id);
      if (!has) {
        delete lessons[id];
        continue;
      }
      // No longer shipped: it goes where they never changed it, and is kept, marked, where they did, with its words as they were.
      if (!changed.has(id)) {
        this.drop(id);
        delete lessons[id];
        fresh.delete(id);
        continue;
      }
      writes.push(...this.unwritten(id, was));
      lessons[id] = { ...was, gone: true, ...(moved.has(id) ? { moved: true as const } : {}) };
    }
    for (const id of this.order) if (placed.has(id)) this.place(id);
    for (const [id, old] of turned) if (!moved.has(old)) this.follow(old, id);
    this.regroup();
    const order = held.reduce((all, id) => putAfter(all, id, this.taken.order), [...this.order]);
    return { tree: this.tree, taken: { order, lessons, fresh: [...fresh].filter((one) => lessons[one]), ...carrying(carry) }, writes, unjudged };
  }
  /** Whether they changed a lesson that ships no longer: each field against what was taken; `place` false leaves out where it stands. */
  private untaken(id: string, place = true): { own: boolean }[] {
    const [was, has] = [this.taken.lessons[id]!, this.pieces.get(id)!];
    const folder = has.folder;
    return [
      { own: (folder?.name ?? was.title) !== was.title },
      { own: (has.code?.name ?? was.file) !== was.file },
      { own: !!has.lesson && (this.layer.mine(has.lesson.id) ?? was.words) !== was.words },
      { own: !!has.code && (this.layer.mine(has.code.id) ?? was.code) !== was.code },
      // A step's file they wrote in, also one kept as it shipped no longer.
      { own: this.tree.some((one) => isStepOf(one, id) && this.layer.mine(one.id) !== null && this.layer.mine(one.id) !== was.steps?.find((step) => step.id === one.id)?.code) },
      { own: (place && this.movedOwn(id)) || (!!has.code && has.code.in !== (folder?.id ?? (was.bare ? null : undefined))) },
    ];
  }

  /**
   * Each old lesson that stands in a part of their own turned where it stands, in the folder and at the place they put it. Untouched, the
   * new one takes its very place; else the old one stays as it is, and the new one stands right before it. `Taken` says from then on what
   * was turned here, so that it is done once, and the old one that is kept is known for what it is.
   */
  turn(olds: readonly Turning[]): Merged {
    const lessons: Record<string, Took> = { ...this.taken.lessons };
    const replaced = new Set(olds.map(({ into }) => into.was));
    const [order, fresh] = [this.taken.order, this.taken.fresh].map((all) => all.filter((one) => !replaced.has(one))) as [string[], string[]];
    const carry = [...(this.taken.carry ?? [])];
    const writes: [string, string][] = [];
    for (const { into, earlier, kept, carried } of olds) {
      const old = into.was;
      const has = this.pieces.get(old);
      const stands = has?.folder ?? has?.lesson ?? has?.code;
      if (!has || !stands) continue;
      const steps = this.tree.filter((one) => isStepOf(one, old));
      // The name it has here is theirs: only where it is the one it shipped with, its number aside, is the new title taken.
      const name = has.folder?.name;
      const renamed = name !== undefined && !earlier?.titles.includes(titleOf(name));
      const title = name === undefined ? titleOf(into.title) : renamed ? into.title : numberedAs(name, into.title);
      const { was: _, id, group: __, bare: ___, ...ships } = into;
      // Where the old one is its part, untouched, so is the new one; beside one that is kept it has a folder.
      const bare = !has.folder && !kept;
      const [first, ...inside] = piecesOf({ ...ships, id, title: renamed ? name : title, ...(bare ? { bare: true as const } : {}) });
      const home = stands.in;
      const mine = new Set([stands.id, has.lesson?.id, has.code?.id, ...steps.map((one) => one.id)]);
      const at = has.folder ? this.tree.indexOf(has.folder) : this.tree.findIndex((one) => mine.has(one.id));
      this.tree.splice(at, 0, { ...first!, in: home }, ...(bare ? inside.map((one) => ({ ...one, in: home })) : inside));
      const file = has.code && earlier?.files.includes(has.code.name) ? has.code.name : (earlier?.files.at(-1) ?? has.code?.name ?? ships.file);
      lessons[id] = { ...ships, title, ...(bare ? { bare: true as const } : {}), from: { words: has.lesson?.id ?? wordsOf(old), file, steps: [old, ...steps.map((one) => one.id).filter((one) => !one.startsWith(`${old}--e-`))] } };
      order.push(id);
      fresh.push(id);
      if (!carried) carry.push([has.lesson?.id ?? wordsOf(old), wordsOf(id)]);
      // One that was followed here is kept with its words as they were, also those that were read as they shipped. Of any other it was
      // never recorded what it was when they moved it here: its texts stand in the part, and only its name is said.
      const was = this.taken.lessons[old];
      delete lessons[old];
      if (kept) {
        lessons[old] = was ? { ...was, gone: true } : { kind: (has.code?.kind as Code | undefined) ?? into.kind, title: name ?? earlier?.titles.at(-1) ?? titleOf(into.title), file, words: '', code: '', ...(has.folder ? {} : { bare: true as const }), gone: true };
        if (was) writes.push(...this.unwritten(old, was));
      } else this.drop(old);
    }
    return { tree: this.tree, taken: { order, lessons, fresh, ...carrying(carry) }, writes };
  }
  /** The texts of a lesson that they never wrote, as they were taken: written down where it ships no longer and is kept. */
  private unwritten(id: string, was: Took): [string, string][] {
    const has = this.pieces.get(id) ?? {};
    const all = [[has.lesson, was.words], [has.code, was.code], ...(was.steps ?? []).map((step) => [this.get(step.id) ?? undefined, step.code] as const)] as const;
    return all.flatMap(([one, text]): [string, string][] => (one && this.layer.mine(one.id) === null ? [[one.id, text]] : []));
  }
  /** Whether a lesson is as it was taken, and in the folder it was put in: nothing in it is theirs. */
  untouched(id: string): boolean {
    const [was, has] = [this.taken.lessons[id], this.pieces.get(id)];
    if (!was || was.gone || !has || this.ownInside(id)) return false;
    // Where it stands among the others says nothing here: it was put beside lessons they may have moved.
    return (!has.folder || has.folder.in === this.home(id)) && this.untaken(id, false).every((one) => !one.own);
  }
  /** Takes a lesson out, with all that is in it, and its group's folder where that is left empty and has the name it came with. */
  without(id: string): Component[] {
    const [group, home] = [this.taken.lessons[id]?.group, this.home(id)];
    this.drop(id);
    return this.tree.some((one) => one.in === home) ? this.tree : this.tree.filter((one) => one.id !== home || one.name !== group?.name);
  }

  /** What both changed of a lesson: none where it is not in both versions and their tree. */
  differs(id: string): Seen[] {
    const was = this.taken.lessons[id];
    if (!was || was.gone || !this.now.has(id) || !this.pieces.has(id)) return [];
    return this.fields(id).filter((one) => one.up && one.own && !one.same);
  }
  /** The steps of a lesson whose code both changed, each by its file's name as they have it. */
  heldSteps(id: string): Differs[] {
    const was = this.taken.lessons[id];
    if (!was || was.gone || !this.now.has(id) || !this.pieces.has(id)) return [];
    return (was.steps ?? []).flatMap((step): Differs[] => {
      const one = this.get(step.id);
      const mine = one ? this.layer.mine(step.id) : null;
      return one && step.was !== undefined && mine !== null && mine !== step.was && mine !== step.code ? [{ field: 'code', mine, theirs: step.code, file: one.name, step: step.id }] : [];
    });
  }
  /** Settles what both changed: theirs is kept, or the newer version is taken. Either way it is what was taken now. */
  settle(id: string, take: boolean): Merged {
    const writes: [string, string][] = [];
    const took: Took = { ...this.taken.lessons[id]! };
    let { order } = this.taken;
    // One already as it ships, as a file whose code was written just before is, is settled with the rest.
    for (const { field, same } of this.fields(id).filter((one) => one.up && one.own)) {
      if (take && !same) this.apply(id, field, writes);
      if (field === 'place') (order = putAfter(order, id, this.order)), grouped(took, this.now.get(id)!.group);
      else took[field] = this.now.get(id)![field];
      if (field === 'file') took.kind = this.now.get(id)!.kind;
    }
    for (const one of this.heldSteps(id)) if (take) writes.push([one.step!, one.theirs]);
    // Settled either way: what they have of each step is weighed against what ships from now on.
    if (took.steps?.some((step) => step.was !== undefined)) took.steps = took.steps.map(({ was: _, ...step }) => step);
    return { tree: this.tree, taken: { ...this.taken, order, lessons: { ...this.taken.lessons, [id]: took } }, writes };
  }
}

/** A newer version of a part, merged with what a person has of it. `own` where the part is theirs, and `ships` what was turned in it. */
export const merge = (taken: Taken, ships: readonly Ships[], layer: Layer, of: string, own = false): Merged => new Look(taken, ships, layer, of, own).merge();
/** The old lessons that stand in a part of a person's own, turned where they stand; `taken` is what was turned there before. */
export const turn = (taken: Taken, olds: readonly Turning[], layer: Layer, of: string): Merged => new Look(taken, olds.map((one) => one.into), layer, of, true).turn(olds);
/** Lessons that stand in a part of a person's own, `ships` as they ship now, to be weighed and recorded there: what in each is theirs,
 *  each as it was taken, and the lines of its programs that are to be as they ship now. One that ships no longer is weighed by the one that
 *  took its place, whose `was` it is. */
export const weighing = (ships: readonly Ships[], layer: Layer, of: string): Pick<Look, 'theirs' | 'asTaken' | 'lined'> => new Look({ order: [], lessons: {}, fresh: [] }, ships, layer, of, true);
/** The tree of a part that ships without a lesson of it, where nothing in that is theirs; null where something is. */
export const withoutUntouched = (taken: Taken, ships: readonly Ships[], layer: Layer, of: string, id: string): Component[] | null => {
  const look = new Look(taken, ships, layer, of);
  return look.untouched(id) ? look.without(id) : null;
};
/** What both they and the newer version changed of a lesson, each as it has it. */
export const differs = (taken: Taken, ships: readonly Ships[], layer: Layer, of: string, id: string, own = false): Differs[] => {
  const look = new Look(taken, ships, layer, of, own);
  return [...look.differs(id).map(({ field, mine, theirs }) => ({ field, mine, theirs })), ...look.heldSteps(id)];
};
/** What both changed of a lesson, settled: `take` the newer version, or keep theirs. */
export const settle = (taken: Taken, ships: readonly Ships[], layer: Layer, of: string, id: string, take: boolean, own = false): Merged => new Look(taken, ships, layer, of, own).settle(id, take);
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
    return taken.order[at] === one.id && !!was && !was.gone && was.kind === one.kind && was.title === one.title && was.file === one.file && was.words === one.words && was.code === one.code && was.group?.id === one.group?.id && was.group?.name === one.group?.name && was.bare === one.bare && JSON.stringify(was.steps ?? []) === JSON.stringify(one.steps ?? []);
  });

/** What was taken, as it was kept; null where nothing was, or nothing that can be read. */
export function readTaken(text: string | null): Taken | null {
  try {
    const said = JSON.parse(text ?? '') as Taken;
    if (!Array.isArray(said.order) || typeof said.lessons !== 'object' || said.lessons === null) return null;
    const good = (one: Took) => typeof one?.title === 'string' && typeof one.file === 'string' && typeof one.words === 'string' && typeof one.code === 'string' && (CODE.has(one.kind) || one.kind === 'lesson');
    const grouped = (one: Took): Took => (one.group === undefined || (typeof one.group?.id === 'string' && typeof one.group.name === 'string') ? one : (({ group: _, ...rest }) => rest)(one));
    const step = (one: Held) => typeof one?.id === 'string' && typeof one.file === 'string' && typeof one.code === 'string' && CODE.has(one.kind) && (one.was === undefined || typeof one.was === 'string');
    const stepped = (one: Took): Took => (one.steps === undefined || (Array.isArray(one.steps) && one.steps.every(step)) ? one : (({ steps: _, ...rest }) => rest)(one));
    const from = (one: From) => typeof one?.words === 'string' && typeof one.file === 'string' && Array.isArray(one.steps) && one.steps.every((each) => typeof each === 'string');
    const turned = (one: Took): Took => (one.from === undefined || from(one.from) ? one : (({ from: _, ...rest }) => rest)(one));
    const lessons = Object.fromEntries(Object.entries(said.lessons).filter(([, one]) => good(one)).map(([id, one]) => [id, turned(stepped(grouped(one)))]));
    const carry = Array.isArray(said.carry) ? said.carry.filter((one) => Array.isArray(one) && one.length === 2 && one.every((each) => typeof each === 'string')) : [];
    return { order: said.order.filter((one) => typeof one === 'string' && lessons[one]), lessons, fresh: Array.isArray(said.fresh) ? said.fresh.filter((one) => typeof one === 'string') : [], ...carrying(carry) };
  } catch {
    return null;
  }
}
