// What a person or their agent deleted and may have back: the last fifty things, files, lessons, folders, parts, projects and workspaces,
// written down for the whole app, so that each can be put back after a reload and a week later (docs/decisions/0042). A line holds what
// says which thing it was and where it stood. Its words are not in it: they stay where they are kept, as what was done of a lesson does.
// Only what is deleted by `remove` and `removePlace` here is in it: what the app takes out by itself, as a folder emptied by a move, goes
// by the tree and the places themselves. Pure but for the places and trees it is handed.

import type { Gone, Part, Places, Project, Workspace } from './places.ts';
import { isOne, isProject, placeIn } from './places.ts';
import type { Shared } from './shared.ts';
import { hearers } from './shared.ts';
import { lessonOf } from './steps.ts';
import type { Component, Out, Tree } from './tree.ts';
import { isComponent, isOwn, passedOver } from './tree.ts';
import { undoSaid } from './undoing.ts';

/** Where the list is kept. */
export const DELETED = 'moonforge.deleted';
/** The version it is written in. One written by a newer version is not read, and is left as it is. */
const VERSION = 1;
/** The most lines there are, and the most they take, in bytes. The oldest go first; the newest stays, however large. */
export const MOST = 50;
export const MOST_BYTES = 256 * 1024;

/** What is said where the list has nothing in it, and where a newer version wrote it. */
export const NOTHING = 'Nothing was deleted yet.';
export const NEWER = 'A newer version of Moonforge wrote this list, so it cannot be read here. Open that version to put something back. What you delete here can be undone from its notice.';

interface Went {
  id: string;
  /** When it was deleted, in milliseconds. */
  at: number;
  /** What it stood in then, by name, from the workspace down. */
  where: readonly string[];
  /** All that stood beside it, by their ids, in their order, and it among them, with what had been deleted there before and was not back. */
  beside: readonly string[];
}
/** Something of a part, with all that was in it, and what was taken of the lessons that ship and went with it. */
interface Thing extends Went {
  kind: 'thing';
  part: string;
  gone: readonly Component[];
  /** What stood right before it in the whole part, where that is nothing beside it: a tree is kept as one row, and it goes back there. */
  near?: string;
  took?: NonNullable<Out['took']>;
}
type Place = Went & ({ kind: 'part'; one: Part; of: string } | { kind: 'project'; one: Project; of: string } | { kind: 'workspace'; one: Workspace; of: null });
type Line = Thing | Place;
export type PlaceKind = Place['kind'];

/** One thing deleted, as it is listed. */
export interface Shown {
  id: string;
  name: string;
  /** What it is: "Lesson", "Folder with 10 things". */
  what: string;
  /** Where it stood: "AI Fundamentals / GPUs / 3 · What a GPU is", and nothing for a workspace. */
  where: string;
  at: number;
  /** Why it cannot be put back yet, and which to put back first; null where it can. */
  waits: string | null;
}
/** Where something is once it was put back: "loop.s", " in the part Loops of Assembly", and what else is to be said of it. */
export interface CameBack {
  name: string;
  to: string;
  note: string;
}
export const cameSaid = ({ name, to, note }: CameBack): string => `${name} is back${to}${note && `. ${note}`}`;

const isLine = (one: unknown): one is Line => {
  const line = (one ?? {}) as Line;
  const names = (all: unknown) => Array.isArray(all) && all.every((each) => typeof each === 'string');
  if (typeof line.id !== 'string' || typeof line.at !== 'number' || !names(line.where) || !names(line.beside)) return false;
  if (line.kind === 'thing') return typeof line.part === 'string' && Array.isArray(line.gone) && line.gone.length > 0 && line.gone.every(isComponent) && line.beside.includes(line.gone[0]!.id) && (line.near === undefined || typeof line.near === 'string') && (line.took === undefined || (names(line.took?.order) && typeof line.took.lessons === 'object' && line.took.lessons !== null));
  if (!isOne(line.one) || !line.beside.includes(line.one.id) || (line.kind !== 'workspace' && typeof line.of !== 'string')) return false;
  return line.kind === 'part' || (line.kind === 'project' ? isProject(line.one) : line.kind === 'workspace' && Array.isArray(line.one.projects) && line.one.projects.length > 0 && line.one.projects.every(isProject));
};
interface Kept {
  /** The newest first. */
  all: readonly Line[];
  /** The last that were put back, by their ids, so that a press on one of them, in a notice or in another window, does nothing. */
  back: readonly string[];
  /** It was written by a newer version. */
  newer: boolean;
}
function readKept(text: string | null): Kept {
  try {
    const said = JSON.parse(text ?? '') as { v: number; all: unknown[]; back: unknown[] };
    if (said.v > VERSION) return { all: [], back: [], newer: true };
    return { all: said.all.filter(isLine), back: said.back.filter((one): one is string => typeof one === 'string'), newer: false };
  } catch {
    /* nothing deleted yet, or nothing that can be read */
    return { all: [], back: [], newer: false };
  }
}

const bytes = (one: unknown): number => new TextEncoder().encode(JSON.stringify(one)).length + 1;
/** The lines there is room for: the newest, whatever it takes, and then as many as fit. */
const fitting = (all: readonly Line[]): Line[] => {
  let room = MOST_BYTES;
  const over = all.slice(0, MOST).findIndex((one, at) => ((room -= bytes(one)), at > 0 && room < 0));
  return all.slice(0, over < 0 ? MOST : over);
};

const HEARD = new WeakMap<Shared, ReturnType<typeof hearers<[]>>>();
const heardOf = (kept: Shared) => HEARD.get(kept) ?? HEARD.set(kept, hearers<[]>()).get(kept)!;

const fresh = (): string => Array.from(crypto.getRandomValues(new Uint8Array(10)), (one) => (one % 36).toString(36)).join('');
const rootOf = (line: Line): Component | Part | Project | Workspace => (line.kind === 'thing' ? line.gone[0]! : line.one);
/** The projects that went with a place, and the parts. */
const projectsOf = (line: Place): readonly Project[] => (line.kind === 'workspace' ? line.one.projects : line.kind === 'project' ? [line.one] : []);
const partsOf = (line: Place): readonly Part[] => (line.kind === 'part' ? [line.one] : projectsOf(line).flatMap((one) => one.parts));
/** What it was in, by its id: two that stood in one place are told in their order beside each other. */
const homeOf = (line: Line): string => (line.kind === 'thing' ? `${line.part}:${line.gone[0]!.in ?? ''}` : `${line.kind}:${line.of ?? ''}`);

const FILES: Readonly<Partial<Record<Component['kind'], string>>> = { assembly: 'Assembly file', shader: 'Shader', recipe: 'Recipe', program: 'Program', simulation: 'Simulation', artifact: 'Kept output' };
const many = (what: string, count: number, of: string): string => (count ? `${what} with ${count === 1 ? `one ${of}` : `${count} ${of}s`}` : what);
function whatIs(line: Line): string {
  if (line.kind === 'part') return 'Part';
  if (line.kind === 'project') return many('Project', line.one.parts.length, 'part');
  if (line.kind === 'workspace') return many('Workspace', line.one.projects.length, 'project');
  const [root, ...inside] = line.gone;
  if (root!.kind === 'lesson') return root!.book ? 'Notebook' : isOwn(root) ? 'Lesson' : 'Words of a lesson';
  if (root!.kind !== 'folder') return FILES[root!.kind] ?? 'File';
  return inside.some((one) => one.kind === 'lesson' && one.in === root!.id && !isOwn(one)) ? 'Lesson' : many('Folder', inside.length, 'thing');
}

/** A line with what was taken of its lessons, of those that are given and that it has nothing of yet. */
function tookWith(line: Thing, took: NonNullable<Out['took']>): Thing {
  const went = [...new Set(line.gone.flatMap(({ lab }) => (lab === undefined ? [] : [lessonOf(lab)])))].filter((id) => took.lessons[id] && !line.took?.lessons[id]);
  if (!went.length) return line;
  // Of the order only what comes before them says where they stood.
  const order = [...new Set([...(line.took?.order ?? []), ...took.order.slice(0, Math.max(...went.map((id) => took.order.indexOf(id))) + 1)])];
  return { ...line, took: { order, lessons: { ...line.took?.lessons, ...Object.fromEntries(went.map((id) => [id, took.lessons[id]!])) } } };
}
/** A line as the tree puts it back: only those beside it say where it stood, and in it all are in their order. */
const outOf = ({ gone, beside, near, took }: Thing): Out => {
  const [root] = gone;
  const at = beside.indexOf(root!.id);
  const stood = (ids: readonly string[]) => ids.map((id) => ({ id, in: root!.in }));
  // Its folder, and what stood right before it, are not beside it: each is said to be in itself, where nothing is.
  const before = (id: string | null | undefined) => (id ? [{ id, in: id }] : []);
  return { gone, order: [...before(root!.in), ...stood(beside.slice(0, at)), ...before(near), ...gone, ...stood(beside.slice(at + 1))], took: took ?? null };
};

const write = (kept: Shared, all: readonly Line[], back: readonly string[]): void => {
  kept.write(DELETED, JSON.stringify({ v: VERSION, all: fitting(all), back: back.slice(0, MOST) }));
  heardOf(kept).tell();
};
// What was taken of a lesson stays with its part until a newer version passes it over: only then is it written in the line, since it has
// the lesson's own texts in it, some seven kilobytes, and fifty of those are more than the list may take.
passedOver.add((kept, part, took) => {
  const { all, back, newer } = readKept(kept.read(DELETED));
  const now = all.map((line) => (line.kind === 'thing' && line.part === part ? tookWith(line, took) : line));
  if (!newer && now.some((line, at) => line !== all[at])) write(kept, now, back);
});

export class Deleted {
  private readonly places: Places;
  private readonly treeOf: (part: Part) => Tree;
  /** It holds nothing itself: what is kept is read each time, so that every window and every maker of one has the same list. */
  constructor(places: Places, treeOf: (part: Part) => Tree) {
    this.places = places;
    this.treeOf = treeOf;
  }

  private read = (): Kept => readKept(this.places.kept.read(DELETED));
  private write = (all: readonly Line[], back: readonly string[]): void => write(this.places.kept, all, back);
  /** Hears when the list, or what in it can be put back, is another: here or by another window. */
  listen = (heard: () => void): (() => void) => {
    const { kept } = this.places;
    const all = [heardOf(kept).add(heard), this.places.listen(heard), kept.listen?.((key) => void (key === DELETED && heard()))];
    return () => all.forEach((one) => one?.());
  };

  /** Everything that can be put back, the last deleted first. */
  list(): Shown[] {
    const { all } = this.read();
    return all.map((line) => ({ id: line.id, name: rootOf(line).name, what: whatIs(line), where: line.where.join(' / '), at: line.at, waits: this.waits(line, all) }));
  }
  /** Whether the list was written by a newer version, and so is not read. */
  get isNewer(): boolean {
    return this.read().newer;
  }

  /** The last deletion that a part went by, or with `thing` something of that part: its line, by its id, and the name of what was deleted,
   *  which may be all that it was in. Null where the list has none. */
  took(part: string, thing: string | null): { id: string; name: string } | null {
    const line = this.read().all.find((one) => (one.kind === 'thing' ? thing !== null && one.part === part && one.gone.some(({ id }) => id === thing) : thing === null && partsOf(one).some(({ id }) => id === part)));
    return line ? { id: line.id, name: rootOf(line).name } : null;
  }

  /** Deletes something of a part, with all that is in it: how to have it back as Undo does, or why it cannot go. */
  remove(part: Part, id: string): (() => void) | string {
    const tree = this.treeOf(part);
    const folders: string[] = [];
    for (let at = tree.get(tree.get(id)?.in ?? null); at; at = tree.get(at.in)) folders.unshift(at.name);
    const taken = tree.remove(id);
    if (typeof taken === 'string') return taken;
    const [root] = taken.gone;
    const near = taken.order.slice(0, taken.order.findIndex((one) => one.id === root!.id)).findLast((one) => tree.get(one.id));
    return this.wentTo({
      kind: 'thing',
      ...this.noted([...this.pathOf(this.places.ownerOf(part.id).id), part.name, ...folders]),
      part: part.id,
      gone: taken.gone,
      beside: taken.order.filter((one) => one.in === root!.in).map((one) => one.id),
      ...(near && near.in !== root!.in ? { near: near.id } : {}),
    });
  }
  /** Deletes a part, a project or a workspace, with all that is in it: how to have it back as Undo does, or why it cannot go. */
  removePlace(kind: PlaceKind, id: string): (() => void) | string {
    const { places } = this;
    const path = kind === 'part' ? this.pathOf(places.ownerOf(id).id) : kind === 'project' ? this.pathOf(id).slice(0, 1) : [];
    const back = kind === 'part' ? places.removePart(id) : kind === 'project' ? places.removeProject(id) : places.removeWorkspace(id);
    if (typeof back === 'string') return back;
    const { order: beside, open, ...gone } = places.gone.at(-1)!;
    return this.wentTo({ ...gone, ...this.noted(path), beside }, open);
  }
  private noted = (where: readonly string[]) => ({ id: fresh(), at: Date.now(), where });
  /** The names of the workspace a project is in and of the project. */
  private pathOf(project: string): string[] {
    const space = this.places.workspaces.find((one) => one.projects.some((each) => each.id === project));
    return space ? [space.name, space.projects.find((one) => one.id === project)!.name] : [];
  }
  /** Writes a line down, the newest: how to have it back. `open` where it was the open one, and is again once this is undone. */
  private wentTo(went: Line, open = false): () => void {
    const { all, back, newer } = this.read();
    // What went from there before, as before a reload, is told in its order too, so that they come back into it whichever comes first.
    const beside = [...went.beside];
    for (const one of all) if (homeOf(one) === homeOf(went) && !beside.includes(rootOf(one).id)) beside.splice(placeIn(beside, rootOf(one).id, one.beside), 0, rootOf(one).id);
    const line: Line = { ...went, beside };
    // What a newer version wrote down is its own, and is there for it: this one can be had back by Undo alone.
    if (!newer) this.write([line, ...all], back);
    return () => {
      const now = this.read();
      if (now.back.includes(line.id)) return;
      const why = this.waits(line, now.all);
      if (why) undoSaid.tell(`${rootOf(line).name} is not back. ${why}${now.all.some((one) => one.id === line.id) ? ' Both are under Deleted… in the Project menu.' : ''}`);
      // The list may know more of it by now, and may have let it go.
      else this.back(now.all.find((one) => one.id === line.id) ?? line, open);
    };
  }

  /** Puts one back by its id: where it is now, or why it is not back, in a sentence. */
  putBack(id: string): CameBack | string {
    const { all } = this.read();
    const line = all.find((one) => one.id === id);
    if (!line) return 'That is not in the list any more: it was put back since, or others were deleted after it.';
    return this.waits(line, all) ?? this.back(line);
  }

  /** Whether the part, project or workspace something was in is there. */
  private isIn(line: Line): boolean {
    const { workspaces } = this.places;
    if (line.kind === 'thing') return this.places.partOf(line.part) !== null;
    if (line.kind === 'part') return workspaces.some((one) => one.projects.some((each) => each.id === line.of));
    return line.kind === 'workspace' || workspaces.some((one) => one.id === line.of);
  }
  /** Why one cannot be put back yet: what it was in was deleted too, and that goes first, or what that was in. */
  private waits(line: Line, all: readonly Line[]): string | null {
    if (this.isIn(line)) return null;
    const [what, of] = line.kind === 'thing' ? (['part', line.part] as const) : line.kind === 'part' ? (['project', line.of] as const) : (['workspace', line.of] as const);
    const holds = (one: Line): boolean => {
      if (one.kind === 'thing') return false;
      return (what === 'part' ? partsOf(one) : what === 'project' ? projectsOf(one) : one.kind === 'workspace' ? [one.one] : []).some((each) => each.id === of);
    };
    const holder = all.find(holds);
    if (!holder) return `The ${what} it was in is gone, and is not in this list any more.`;
    return this.waits(holder, all) ?? `The ${holder.kind} ${rootOf(holder).name} it was in was deleted too: put ${rootOf(holder).name} back first.`;
  }
  /** Puts back what a line is of, where what it was in is there. What is there already is left as it is. */
  private back(line: Line, open = false): CameBack {
    const { places } = this;
    const root = rootOf(line);
    let came: CameBack;
    if (line.kind === 'thing') {
      const part = places.partOf(line.part)!;
      const tree = this.treeOf(part);
      const was = tree.get(root.id);
      if (!was) tree.putBack(outOf(line));
      const now = tree.get(root.id)!;
      const [folder, had] = [tree.get(now.in), line.gone[0]!.in];
      const home = `the part ${part.name} of ${places.ownerOf(part.id).name}`;
      came = { name: now.name, to: folder ? ` in ${folder.name}, in ${home}` : ` in ${home}`, note: was ? '' : had !== null && !folder ? 'The folder it was in is gone, so it is at the end of the part' : '' };
    } else {
      const { id: _, at: __, where: ___, beside: order, ...gone } = line;
      places.putBack({ ...gone, order, open } as Gone);
      const { workspaces } = places;
      const project = workspaces.flatMap((one) => one.projects).find((one) => one.id === (line.kind === 'part' ? line.of : root.id));
      if (line.kind === 'part') came = { name: project!.parts.find((one) => one.id === root.id)!.name, to: ` in the project ${project!.name}`, note: '' };
      else if (line.kind === 'project') came = { name: project!.name, to: ` in the workspace ${workspaces.find((one) => one.projects.includes(project!))!.name}`, note: '' };
      else came = { name: workspaces.find((one) => one.id === root.id)!.name, to: ' among the workspaces', note: '' };
    }
    if (came.name !== root.name) came.note = [came.note, `It was called ${root.name}, which is the name of another there now`].filter(Boolean).join('. ');
    // Only once it is there is its line taken away: whatever stops this half way, it can be had back.
    const { all, back, newer } = this.read();
    if (!newer) this.write(all.filter((one) => one.id !== line.id), [line.id, ...back]);
    return came;
  }
}
