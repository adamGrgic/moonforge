// What an agent beside the person may change of what is in a part: the words of a file or a lesson, a new file or lesson, a copy, a
// kept artifact, a recipe's tunings, a name, something deleted, a project moved, a file put back as it came, an update settled,
// new lessons put in or left, and Tidy names. Each is checked as the person's own command is, and done in the part whose screen the
// agent was last shown. What it writes is shown to the person and goes in when they press; what deletes, renames or moves something, or
// takes their words away, is asked of them first. Pure but for the places, trees and hands it is handed.

import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { Act, Asked, Done, Here, Outcome } from './ask/helper.ts';
import type { Content } from './artifacts.ts';
import { artifactsOf, keptName, taken } from './artifacts.ts';
import type { Bench } from './bench.ts';
import { cameSaid, Deleted, NEWER, NOTHING } from './deleted.ts';
import { lineOf } from './dropping.ts';
import { saying } from './engine/recipe.ts';
import { lessonOf } from './lessons.ts';
import { asGiven, exactly, KEPT_IF_ASKED, numberOf, opens, tidied, titleOf } from './names.ts';
import { howMany, putNew } from './newlessons.ts';
import type { Part, Places } from './places.ts';
import { bothIn } from './revision.ts';
import { MARK } from './samecode.ts';
import { backSaid, waitsSaid } from './steps.ts';
import type { Named, Rename } from './tidy.ts';
import { applyTidy, lessonNamed, lessonsAt, namesBack, tidyNames } from './tidy.ts';
import type { Code, Component, Tree } from './tree.ts';
import { CODES, isCode } from './tree.ts';
import { undoSaid } from './undoing.ts';

/** Where the setting is kept that has the agent ask first: "first" where it does. Unset, the agent changes things without asking. */
export const ASKS_FIRST = 'moonforge.agent.asks';
/** Whether the agent changes things without asking first, as the person set it: yes unless they turned it off. */
export const changesFreely = (kept: Kept): boolean => kept.read(ASKS_FIRST) !== 'first';

/** What is chosen of a part to be moved together, in the order given: one that stands in another chosen goes with it, and is left out.
 *  Or why they cannot go, in a sentence. */
export function movable(tree: Tree, ids: readonly string[], to: Tree, into: string | null): Component[] | string {
  const all: Component[] = [];
  for (const id of ids) {
    const one = tree.get(id);
    if (!one) return `There is nothing with the id ${id} here.`;
    if (!all.includes(one)) all.push(one);
  }
  const inside = (one: Component) => all.some((each) => each !== one && tree.listed(each.id).includes(one));
  const chosen = all.filter((one) => !inside(one));
  if (to !== tree && chosen.some((one) => [one, ...tree.listed(one.id)].some((each) => each.kind === 'conversation'))) return 'A part has its one conversation, which stays with it.';
  if (to === tree) for (let up = tree.get(into); up; up = tree.get(up.in)) if (chosen.includes(up)) return 'A folder cannot be put in itself.';
  const names = new Set<string>();
  for (const one of chosen) {
    // A lesson and the one that took its place may have one name, and are told apart.
    const name = `${to.replacedBy(one) ? 'before ' : ''}${one.name.toLowerCase()}`;
    const why = to.refuses(one.name, into, one) ?? (names.has(name) ? `Two of them are called ${one.name}: rename one first.` : null);
    if (why) return why;
    names.add(name);
  }
  return chosen;
}

/** What puts back things that were moved, and answers the names of those it left where they are. */
type Back = () => string[];
/** What is said of those. */
const leftSaid = (names: readonly string[]): string => (names.length === 1 ? `${names[0]!} is left as it is: it was moved or deleted since.` : `${names.length} things are left as they are: they were moved or deleted since.`);

/** Things of a part, each with all that is in it, to a folder (null: the top) of that part or of another, in their order, from the
 *  `place`th there on, counted without them, or at the end: what puts them all back where they stood, or why they cannot go, in a
 *  sentence. Their words go with them; their runs stay where they were. Put back, one whose folder is gone goes to the top, and one whose
 *  name another has by now gets a free one; one that was moved on or deleted since is left so, and that is said (undoing.ts). */
export function moveIn(treeOf: (part: Part) => Tree, from: Part, ids: string | readonly string[], to: Part, into: string | null, place: number | null = null): (() => void) | string {
  const back = moveAll(treeOf, from, ids, to, into, place);
  if (typeof back === 'string') return back;
  return () => {
    const left = back();
    if (left.length) undoSaid.tell(leftSaid(left));
  };
}

/** What is said where the part things came from was deleted since: what went back into it would be nowhere. */
const goneSaid = (from: Part): string => `The part ${from.name} is not there any more, so what came from it stays where it is.`;

/** The same for whoever moves things in the app, among its places: put back once the part they stood in was deleted, alone or with its
 *  project or workspace, they stay where they were moved to, and that is said (undoing.ts). */
export function moveAmong(places: Places, ...[treeOf, from, ...more]: Parameters<typeof moveIn>): (() => void) | string {
  const back = moveIn(treeOf, from, ...more);
  return typeof back === 'string' ? back : () => (places.partOf(from.id) ? back() : undoSaid.tell(goneSaid(from)));
}

function moveAll(treeOf: (part: Part) => Tree, from: Part, ids: string | readonly string[], to: Part, into: string | null, place: number | null = null): Back | string {
  const here = treeOf(from);
  const there = to.id === from.id ? here : treeOf(to);
  const chosen = movable(here, typeof ids === 'string' ? [ids] : ids, there, into);
  if (typeof chosen === 'string') return chosen;
  // Each goes right before the one that follows them all, whose place is another once one from above it was moved.
  const next = place === null ? null : (there.children(into).filter((one) => !chosen.some((each) => each.id === one.id))[place - 1]?.id ?? null);
  const backs: Back[] = [];
  const back = () => backs.splice(0).reverse().flatMap((one) => one());
  for (const one of chosen) {
    const why = moveOne(treeOf, from, one.id, to, into, next);
    if (typeof why === 'string') return (back(), why);
    backs.push(why);
  }
  return back;
}

/** One thing of a part, with all that is in it, as `moveIn` moves each: right before the thing `next`, or at the end where that is null. */
function moveOne(treeOf: (part: Part) => Tree, from: Part, id: string, to: Part, into: string | null, next: string | null): Back | string {
  const here = treeOf(from);
  const one = here.get(id)!;
  const was = { in: one.in, at: here.children(one.in).indexOf(one), moved: here.hasMoved(one) };
  const place = (tree: Tree): number => {
    const among = tree.children(into).filter((each) => each.id !== id);
    return next === null ? among.length : among.findIndex((each) => each.id === next);
  };
  if (to.id === from.id) {
    const why = here.move(id, into, place(here));
    return why ?? (() => (treeOf(from).moveBack(id, was.in, was.at, was.moved) ? [] : [one.name]));
  }
  const there = treeOf(to);
  const why = there.bring(here.carried(id)!, into) ?? (() => {
    const taken = here.remove(id);
    return typeof taken === 'string' ? taken : marksGo(id, here, from, there, to);
  })();
  if (why) return why;
  if (next !== null) there.move(id, into, place(there));
  return () => {
    const [back, again] = [treeOf(from), treeOf(to)];
    const all = again.carried(id);
    if (!all || back.bring(all, was.in, true)) return [one.name];
    again.remove(id);
    marksGo(id, again, to, back, from);
    back.moveBack(id, was.in, was.at, was.moved);
    return [];
  };
}

/** What was done of one thing, and of all that is in it, goes with it from the part it stood in to the one it stands in now. */
const marksGo = (id: string, here: Tree, from: Part, there: Tree, to: Part): void =>
  there.takeMarks(here, [id, ...there.listed(id).map((one) => one.id)], (one) => lineOf(from.id, one), (one) => lineOf(to.id, one));

/** What each thing chosen of a part is called as a part of its own: a folder as it is, a file without its ending, each put into the
 *  convention. Where the parts of the project are numbered it is numbered by the place it would have among them; where they are not,
 *  the number it had among lessons goes, since a series is numbered all through or not at all. */
const partNames = (tree: Tree, chosen: readonly Component[], parts: readonly Part[], place: number): string[] => {
  const numbered = parts.some((one) => numberOf(one.name) !== null);
  const opening = opens(parts.map((one) => one.name));
  return chosen.map((one, n) => {
    const name = (one.kind === 'lesson' ? tree.titleOf(one) : isCode(one) ? one.name.replace(/\.[a-z0-9]+$/i, '') : one.name).trim();
    return numbered ? tidied(name, { at: place + n + (opening && place > 0 ? 0 : 1), numbered }) : tidied(titleOf(name));
  });
};

/** Things of a part made parts of a project, each at its place among the parts from `place` (from 0; null: at the end), in their order:
 *  a folder becomes a part named as it is, holding what it held at its top, and is taken away once emptied; a lesson or a file alone
 *  becomes a part holding it. All of it is one change: what puts it all back, or why it cannot be done, in a sentence. Put back, a part goes
 *  only where nothing was done in it since: what was made in it, said in its conversation or taken out of it, and a name it was given, keep
 *  it, and that is said (undoing.ts). */
export function partsFrom(places: Places, treeOf: (part: Part) => Tree, from: Part, ids: readonly string[], project: string, place: number | null = null): (() => void) | string {
  const here = treeOf(from);
  const owner = places.workspaces.flatMap((one) => one.projects).find((one) => one.id === project);
  if (!owner) return `There is no project with the id ${project}.`;
  const all: Component[] = [];
  for (const id of ids) {
    const one = here.get(id);
    if (!one) return `There is nothing with the id ${id} here.`;
    if (!all.includes(one)) all.push(one);
  }
  const chosen = all.filter((one) => !all.some((each) => each !== one && here.listed(each.id).includes(one)));
  if (!chosen.length) return 'Choose something of a part to make a part of.';
  if (chosen.some((one) => [one, ...here.listed(one.id)].some((each) => each.kind === 'conversation'))) return 'A part has its one conversation, which stays with it.';
  const at = place === null ? owner.parts.length : Math.max(0, Math.min(place, owner.parts.length));
  const names = partNames(here, chosen, owner.parts, at);
  for (const [n, name] of names.entries()) {
    if (places.refuses(name, owner.parts)) return `There is a part called ${name} in ${owner.name} already. Rename ${chosen[n]!.name} first, or drop it into that part.`;
    if (names.slice(0, n).some((one) => one.toLowerCase() === name.toLowerCase())) return `Two of them would be parts called ${name}: rename one first.`;
  }
  const backs: Back[] = [];
  /** The parts something was done in since, which stay, by their names now. */
  const stay: string[] = [];
  const back = () => backs.splice(0).reverse().flatMap((one) => one());
  for (const [n, one] of chosen.entries()) {
    const part = places.addPart(names[n]!, owner.id, false, at + n);
    let used = false;
    backs.push(() => {
      const now = places.partOf(part.id);
      if (now && (used || now.name !== part.name || treeOf(now).isUsed)) stay.unshift(now.name);
      // The others of its project may have been deleted since: the only one there is stays.
      else if (now) places.removePart(part.id);
      return [];
    });
    const inner = one.kind === 'folder' ? treeOf(from).children(one.id).map((each) => each.id) : [one.id];
    if (inner.length) {
      const moved = moveAll(treeOf, from, inner, part, null);
      if (typeof moved === 'string') return (back(), moved);
      backs.push(moved);
    }
    if (one.kind === 'folder') {
      const tree = treeOf(from);
      const taken = tree.remove(one.id);
      if (typeof taken === 'string') return (back(), taken);
      backs.push(() => (treeOf(from).putBack(taken), []));
    }
    // Asked before anything goes back, which is taken out of the part too.
    backs.push(() => ((used = treeOf(part).isMissing), []));
  }
  return () => {
    if (!places.partOf(from.id)) return undoSaid.tell(goneSaid(from));
    const left = back();
    const says = [
      ...(left.length ? [leftSaid(left)] : []),
      ...(stay.length ? [`The ${stay.length === 1 ? `part ${stay[0]!} stays` : `parts ${stay.join(', ')} stay`}: something was done in ${stay.length === 1 ? 'it' : 'them'} since.`] : []),
    ];
    if (says.length) undoSaid.tell(says.join(' '));
  };
}

/** Undo of a change to a text in a part that is not open: that change goes, and what was written since stays. False where what was written
 *  since is in the same place: nothing is taken out, and the bench says so and keeps the older text (`Bench.takeBack`) once that part is
 *  open. */
export function takenBack(tree: Tree, id: string, was: string, wrote: string): boolean {
  const without = bothIn(wrote, was, tree.words(id));
  if (without !== null) tree.change(id, without);
  return without !== null;
}

/** What the person is asked: whether they are sure, and whether a change is to go in, which they see first. True for its button. */
export interface Asking {
  sure: (ask: { title: string; says: string; does: string }) => Promise<boolean>;
  change: (offer: { title: string; says: string; older: string; newer: string; does: string }) => Promise<boolean>;
}

export interface Changing {
  places: Places;
  /** The tree of a part: the one that is open as it is drawn, any other as it is kept. */
  treeOf: (part: Part) => Tree;
  bench: Bench;
  ask: Asking;
  /** Told once words went into a file or a lesson, with what was there before and what was written, for what follows from it and the way
   *  back, which takes out that change alone (`Bench.takeBack`). */
  wrote?: (part: Part, id: string, was: string, wrote: string) => void;
  /** Says that something was deleted, with the way to have it back. */
  undone: (name: string, back: () => void) => void;
  /** Says that something deleted is back, and where, in a sentence with no stop at its end. */
  cameBack?: (says: string) => void;
  /** Says that something was moved, a project to another workspace or a thing of a part elsewhere, with the way to have it back. */
  moved?: (name: string, to: string, back: () => void) => void;
  /** Says that something was renamed, with the way to have it back. */
  renamed?: (was: string, now: string, back: () => void) => void;
  /** Says that new lessons were put in a part, by its id, with the way to have them out again. */
  putIn?: (says: string, back: () => void, part: string) => void;
  /** Whether what the person is asked first in the page is done at once, as a setting says: on unless they turned it off, and not
   *  asked where nothing says. Undo is there either way. */
  free?: () => boolean;
  /** Whether a lesson of a part, by its words, is done, so that no step of it waits; none is where nothing says. */
  done?: (part: Part, lesson: Component) => boolean;
  /** Told once something is made or changed where nothing listens for it, so that it is drawn. */
  made: () => void;
  /** Tidy names put before the person, with only the renames of these keys where some are named: how many names they renamed, or null
   *  where they left them. */
  tidy: (only?: readonly string[]) => Promise<number | null>;
  /** Says that Tidy names was done at once, as Choose all and Rename do, with the way to have the names back. */
  tidyDone?: (renames: readonly Rename[], back: () => void) => void;
  /** The picture of the artifact that is seen, as it is drawn now, to be kept. */
  picture?: () => Content | null;
}

/** The longest a file or a lesson the agent writes may be. */
const LONGEST = 200_000;
/** The kinds of file it may make, as the person's New menu has them. */
const FIRST: Readonly<Record<Code, string>> = { assembly: 'program.s', shader: 'picture.glsl', recipe: 'recipe.rf', program: 'program.py' };

/** Words it gave: code, a lesson or a name, or why they will not do, in a sentence. A value that read as a number is its words. */
const wordsOf = (given: unknown, what: string): string | { why: string } => {
  if (typeof given !== 'string' && typeof given !== 'number' && typeof given !== 'boolean') return { why: `Say the ${what}: ${what}="…", or in --data.` };
  const words = String(given);
  return words.length > LONGEST ? { why: `The ${what} is at most ${LONGEST.toLocaleString('en-GB')} letters long.` } : words;
};
const yes = (given: unknown): boolean | null => (given === true || given === 'true' || given === 'yes' ? true : given === false || given === 'false' || given === 'no' ? false : null);

/** A name it gave, in the convention: one of a series is numbered by its place in it, where the series is numbered. */
const inSeries = (name: string, series: readonly string[], at: number, parts = false): string => {
  // An opening keeps no number, and the parts after it are numbered as if it were not there.
  if (parts && opens(series)) return at === 0 ? tidied(titleOf(name)) : inSeries(name, series.slice(1), at - 1);
  return tidied(name, { at: at + 1, numbered: series.some((one, k) => k !== at && numberOf(one) !== null) || numberOf(name) !== null });
};
const said = (given: string, name: string): Done | void => (given !== name ? { done: `"${given}" is called "${name}", as names are written here. ${KEPT_IF_ASKED}` } : undefined);

export const changesOn = ({ places, treeOf, bench, ask, wrote, undone, cameBack, moved, renamed, putIn, free = () => false, done = () => false, made, tidy, tidyDone, picture }: Changing): Act[] => {
  const deleted = new Deleted(places, treeOf);
  /** The part it is done in: the one named, else the one whose screen the agent was last shown. */
  const partIn = (given: Readonly<Record<string, unknown>>, here: Here): { part: Part; tree: Tree } | string => {
    const id = String(given.part ?? here.project);
    const part = places.partOf(id);
    return part ? { part, tree: treeOf(part) } : `There is no part with the id ${id}.`;
  };
  /** Whatever is pressed later is done in the part as it is then: the one that is open is drawn, any other is kept. */
  const now = (part: Part): Tree | null => {
    const still = places.partOf(part.id);
    return still ? treeOf(still) : null;
  };
  /** Words put into a file or a lesson, made from the text `from`: where another is there by now, nothing is written. */
  const put = (part: Part, id: string, text: string, from: string): string | void => {
    const tree = now(part);
    const one = tree?.get(id);
    if (!tree || !one) return 'It was deleted before they pressed.';
    const refused = `${one.kind === 'lesson' ? tree.titleOf(one) : one.name} was changed since you read it, so nothing was written. Look at it again, and write from what it says now.`;
    if (tree === bench.tree) {
      if (!bench.write(id, text, from, 'agent').written) return refused;
    } else if (tree.words(id) !== from) return refused;
    else tree.change(id, text);
    wrote?.(part, id, from, text);
  };
  /** Shown to them as a change, which is done once they press `does`; done at once where the agent changes things without asking. */
  const offered = (what: string, change: { title: string; says: string; older: string; newer: string; does: string }, done: () => string | void | Done): Asked | string | void | Done =>
    free()
      ? (done() ?? { done: `${what} is in, and they can undo it.` })
      : {
          asked: `${what} is shown to them as a change, and goes in when they press ${change.does}.`,
          then: ask.change(change).then((pressed) => (pressed ? (done() ?? { done: `They pressed ${change.does}.` }) : 'They left it as it was.')),
        };
  /** Asked of them first, and done once they press `does`; done at once where the agent changes things without asking. */
  const asked = (what: string, question: { title: string; says: string; does: string }, done: () => string | void | Done): Asked | string | void | Done =>
    free()
      ? done()
      : {
          asked: `They are asked whether to ${what}, and it is done when they press ${question.does}.`,
          then: ask.sure(question).then((pressed) => (pressed ? (done() ?? { done: `They pressed ${question.does}.` }) : 'They chose not to.')),
        };
  const where = (part: Part) => `${places.ownerOf(part.id).name}, ${part.name}`;
  const inside = (tree: Tree, given: unknown, part: Part): string | null | { why: string } => {
    if (given === undefined) return null;
    const into = String(given);
    return tree.get(into)?.kind === 'folder' ? into : { why: `There is no folder with the id ${into} in ${part.name}.` };
  };
  /** The name a component is given: a file's as it is, a lesson's or a folder's in the convention, numbered among the lessons beside it. */
  const nameFor = (tree: Tree, one: Component, given: string): string => {
    if (isCode(one) || one.kind === 'simulation' || one.kind === 'artifact') return given.trim();
    const series = lessonsAt(tree, one.in);
    if (!series.includes(one)) return tidied(given.trim());
    return inSeries(given.trim(), series.map((each) => each.name), series.indexOf(one));
  };

  /** A project, to the end of another workspace. */
  const moveProject = (given: Readonly<Record<string, unknown>>): Outcome => {
    const project = places.workspaces.flatMap((one) => one.projects).find((one) => one.id === String(given.project));
    if (!project) return `There is no project with the id ${String(given.project)}.`;
    const into = places.workspaces.find((one) => one.id === String(given.workspace));
    if (!into) return `${given.workspace === undefined ? 'Say which workspace it goes to: workspace=ID.' : `There is no workspace with the id ${String(given.workspace)}.`} There are ${places.workspaces.map((one) => `${one.name} (workspace=${one.id})`).join(', ')}.`;
    const from = places.workspaces.find((one) => one.projects.includes(project))!;
    if (from === into) return `${project.name} is in ${into.name} already.`;
    if (from.projects.length === 1) return `A workspace has at least one project, and ${project.name} is the only one in ${from.name}. Add another there first.`;
    if (places.refuses(project.name, into.projects)) return `There is a project called ${project.name} in ${into.name} already. Rename one of the two first.`;
    return asked(`move ${project.name} from ${from.name} to ${into.name}`, { title: `Move ${project.name} to ${into.name}?`, says: 'The agent asks to move it, with all its parts. Nothing in it changes, and you can undo it right after.', does: 'Move' }, () => {
      const back = places.moveProject(project.id, into.id);
      if (typeof back === 'string') return back;
      made();
      moved?.(project.name, into.name, () => (back(), made()));
      return { done: `${project.name} is in ${into.name} now.` };
    });
  };

  /** Things of a part, each made a part of a project, at its place among the parts, as one change. */
  const moveToParts = (given: Readonly<Record<string, unknown>>, from: Part, ids: readonly string[]): Outcome => {
    const owner = given.project === undefined ? places.ownerOf(from.id) : places.workspaces.flatMap((one) => one.projects).find((one) => one.id === String(given.project));
    if (!owner) return `There is no project with the id ${String(given.project)}.`;
    const place = given.at === undefined ? null : Number(given.at);
    if (place !== null && !(Number.isInteger(place) && place >= 1)) return 'Say its place among the parts as at=1 for the first, at=2 for the second, and so on.';
    const tree = treeOf(from);
    const what = ids.length === 1 ? tree.get(ids[0]!)!.name : `${ids.length} things, ${ids.map((id) => tree.get(id)!.name).join(', ')},`;
    return asked(`make ${what} ${ids.length === 1 ? 'a part' : 'parts'} of ${owner.name}`, { title: `Make ${ids.length === 1 ? tree.get(ids[0]!)!.name : `${ids.length} things`} ${ids.length === 1 ? 'a part' : 'parts'} of ${owner.name}?`, says: 'The agent asks to make each a part of its own, with all that is in it. A folder that is emptied goes, and you can undo it all right after.', does: 'Move' }, () => {
      const before = new Set(owner.parts.map((one) => one.id));
      const back = partsFrom(places, treeOf, from, ids, owner.id, place === null ? null : place - 1);
      if (typeof back === 'string') return back;
      made();
      const now = places.workspaces.flatMap((one) => one.projects).find((one) => one.id === owner.id)?.parts.filter((one) => !before.has(one.id)) ?? [];
      moved?.(ids.length === 1 ? tree.get(ids[0]!)!.name : `${ids.length} things`, owner.name, () => (back(), made()));
      return { done: `${now.length === 1 ? 'It is the part' : 'They are the parts'} ${now.map((one) => `${one.name} (part=${one.id})`).join(', ')} of ${owner.name} now.` };
    });
  };

  return [
    {
      name: 'write',
      takes: 'id=loop code="…"',
      says: 'Offers new words for a file or a lesson, whole, by the id the tree gives it: the code of assembly, a shader, a recipe or a program, or the Markdown of a lesson (a notebook is its lesson, and its pieces are the blocks in it). It goes in as a change they can undo.',
      run: (given, here): Outcome => {
        const at = partIn(given, here);
        if (typeof at === 'string') return at;
        const { part, tree } = at;
        const one = tree.get(String(given.id));
        if (!one) return `There is nothing in ${part.name} with the id ${String(given.id)}.`;
        if (!isCode(one) && one.kind !== 'lesson') return `${one.name} is a ${one.kind}: only the code of a file or the words of a lesson are written.`;
        const text = wordsOf(given.code ?? given.text, one.kind === 'lesson' ? 'text' : 'code');
        if (typeof text !== 'string') return text.why;
        const older = tree.words(one.id);
        if (older === text) return `${one.name} says that already.`;
        const name = one.kind === 'lesson' ? tree.titleOf(one) : one.name;
        return offered(`The change to ${name}`, { title: `A change to ${name}`, says: `Offered by the agent, for ${where(part)}. It goes in as you see it here, and you can undo it after.`, older, newer: text, does: 'Put it in' }, () => put(part, one.id, text, older));
      },
    },
    {
      name: 'file',
      takes: 'kind=program name="sum.py" in=ID code="…"',
      says: `Makes a file, of a kind of ${CODES.join(', ')}, at the end of the part, or of a folder by in=ID. A program's name ends with its language (.py, .c, .rs). With code="…" it begins with that code; with none it is empty. A line that only stands in until they write their own ends in "${MARK}", as a comment, and never hands back what the function was given; a program that is whole has none. It is not opened.`,
      run: (given, here): Outcome => {
        const at = partIn(given, here);
        if (typeof at === 'string') return at;
        const { part, tree } = at;
        const kind = String(given.kind) as Code;
        if (!CODES.includes(kind)) return `A file is of one of these kinds: ${CODES.join(', ')}, and not ${String(given.kind)}.`;
        const into = inside(tree, given.in, part);
        if (into && typeof into === 'object') return into.why;
        const name = given.name === undefined ? FIRST[kind] : String(given.name).trim();
        const why = tree.refuses(name, into);
        if (why) return why;
        const make = (text: string): Done | string => {
          const there = now(part);
          if (!there) return 'Its part was deleted before they pressed.';
          if (into !== null && there.get(into)?.kind !== 'folder') return 'Its folder was deleted before they pressed.';
          const one = there.add(kind, name, into, { text });
          made();
          return { done: `It is ${one.name}, id ${one.id}.` };
        };
        if (given.code === undefined) return make('');
        const code = wordsOf(given.code, 'code');
        if (typeof code !== 'string') return code.why;
        return offered(`The new file ${name}`, { title: `A new file, ${name}`, says: `Offered by the agent, for ${where(part)}.`, older: '', newer: code, does: 'Create it' }, () => make(code));
      },
    },
    {
      name: 'lesson',
      takes: 'text="# What a loop is\\n…" in=ID',
      says: 'Offers a lesson, written as a lesson you attach is (its "# " title, its words, and the code it begins with in a block marked start), at the end of the part, or of a folder by in=ID; book=true makes it a notebook, whose blocks marked asm, glsl and rf run where they stand. Its name is put into the convention; with exact=true it is kept as its title says, where the person asked for that title in so many words.',
      run: (given, here): Outcome => {
        const text = wordsOf(given.text, 'text');
        if (typeof text !== 'string') return text.why;
        const lesson = lessonOf(text, typeof given.title === 'string' ? given.title : 'Lesson');
        // A line <!-- in part=ID folder=ID --> under its title says where it goes, as it does of one attached.
        const place = { part: given.part ?? lesson.at?.part, in: given.in ?? lesson.at?.folder ?? undefined };
        const at = partIn(place, here);
        if (typeof at === 'string') return at;
        const { part, tree } = at;
        const into = inside(tree, place.in, part);
        if (into && typeof into === 'object') return into.why;
        const book = yes(given.book) === true;
        const name = (there: Tree): string => (exactly(given.exact) ? asGiven(lesson.title) : lessonNamed(there, into, lesson.title));
        const title = name(tree);
        const why = tree.refuses(title, into);
        if (why) return why;
        return offered(`The lesson "${title}"`, { title: `A new ${book ? 'notebook' : 'lesson'}, ${title}`, says: `Offered by the agent, for ${where(part)}.`, older: '', newer: text, does: 'Add the lesson' }, () => {
          const there = now(part);
          if (!there) return 'Its part was deleted before they pressed.';
          const named = name(there);
          const one = book ? there.add('lesson', named, into, { text: lesson.text, book: true }) : there.addLesson({ ...lesson, title: named }, undefined, into);
          made();
          return { done: `${named !== lesson.title ? `"${lesson.title}" is called "${named}", as names are written here. ${KEPT_IF_ASKED} ` : ''}It is in ${part.name}, and act=go id=${one.id} opens it.` };
        });
      },
    },
    {
      name: 'copy',
      takes: 'id=loop',
      says: 'Copies a file, with what is in it now, beside it, as Copy in the Project menu does. It is not opened.',
      run: (given, here) => {
        const at = partIn(given, here);
        if (typeof at === 'string') return at;
        const one = at.tree.get(String(given.id));
        if (!one) return `There is nothing in ${at.part.name} with the id ${String(given.id)}.`;
        const copy = at.tree.copy(one.id);
        if (!copy) return 'Only code is copied.';
        made();
        return { done: `The copy is ${copy.name}, id ${copy.id}.` };
      },
    },
    {
      name: 'keep',
      takes: 'id=loop:time',
      shows: true,
      says: 'Keeps an output of a file as it is now, beside the file, as Keep in Artifacts does, by the id see takes. A picture is kept as it is drawn: show it first (act=see).',
      run: ({ id }) => {
        const one = artifactsOf(bench).find((each) => each.id === String(id));
        if (!one) return `There is no artifact ${String(id)}. There are ${artifactsOf(bench).map((each) => each.id).join(', ')}.`;
        if (!one.what || !one.of) return `${one.name} is kept already.`;
        const content = one.type === 'picture' ? (bench.artifact?.id === one.id ? (picture?.() ?? null) : null) : taken(bench, one.what);
        if (!content) return one.type === 'picture' ? `Its picture is not drawn now: show it first with act=see id=${one.id}, then keep it.` : 'There is nothing to keep yet.';
        const text = JSON.stringify(content);
        const kept = bench.tree.keep(one.of, one.type, keptName(bench, one), text);
        if (bench.codeOf(kept.id) !== text) {
          bench.tree.remove(kept.id);
          return 'There is no room left here to keep it.';
        }
        return { done: `It is kept as "${kept.name}", id ${kept.id}.` };
      },
    },
    {
      name: 'tune',
      takes: 'line=3 name=opacity value=0.5',
      shows: true,
      says: 'Offers one value of one line of the recipe that is open, as This step sets it, as a change they can undo. screen.md lists what each command takes.',
      run: ({ line, name, value }) => {
        const { recipe, kitchen } = bench;
        if (!recipe) return 'There is no recipe open.';
        const text = bench.codeOf(recipe.id);
        const lines = text.split('\n');
        const at = Number(line);
        if (!Number.isInteger(at) || at < 1 || at > lines.length) return `The line is a whole number from 1 to ${lines.length}, and not ${String(line)}.`;
        const command = kitchen.command(lines[at - 1]!.trim().split(/\s+/)[0]);
        if (!command) return `Line ${at} has no command to tune.`;
        const param = command.params.find((one) => one.name === String(name));
        if (!param) return `${command.id} takes ${command.params.map((one) => one.name).join(', ') || 'nothing'}, and not ${String(name)}.`;
        const to = String(value ?? '').trim().replace(/\s+/g, '');
        if (!to) return 'Say the value: value=….';
        if (param.type === 'scalar' && !(Number(to) >= (param.min ?? -Infinity) && Number(to) <= (param.max ?? Infinity))) return `${param.name} is a number from ${param.min} to ${param.max}, and not ${to}.`;
        const newer = saying(text, at, { [param.name]: to });
        if (newer === text) return `Line ${at} says that already.`;
        const part = places.part;
        return offered(`The change to line ${at} of ${recipe.name}`, { title: `A change to ${recipe.name}`, says: `Offered by the agent: ${param.name} of line ${at} becomes ${to}.`, older: text, newer, does: 'Put it in' }, () => put(part, recipe.id, newer, text));
      },
    },
    {
      name: 'rename',
      takes: 'id=ID name="Loops"',
      says: 'Renames something of the part by its id, or a part, a project or a workspace (part=ID, project=ID, workspace=ID, with no id), as Rename does, and can be undone. A name is put into the convention, a file\'s is not; with exact=true it is kept as given: say it where the person asked for that name in so many words.',
      run: (given, here): Outcome => {
        const to = typeof given.name === 'string' || typeof given.name === 'number' ? String(given.name).trim() : '';
        if (!to) return 'Say the name it is to have: name="…".';
        // A name the person asked for in so many words is theirs, and kept as they said it (docs/decisions/0037).
        const exact = exactly(given.exact);
        const put = (name: () => string): string => (exact ? asGiven(to) : name());
        const rename = (what: string, of: Named, was: string, name: string, why: string | null, done: (to: string) => void) => {
          if (why) return why;
          if (name === was) return `It is called ${was} already.`;
          return asked(`rename ${what} "${was}" to "${name}"`, { title: `Rename ${was} to ${name}?`, says: 'The agent asks to rename it. Nothing else of it changes.', does: 'Rename' }, () => {
            done(name);
            made();
            renamed?.(was, name, () => (namesBack(places, treeOf, [{ of, was, now: name }]), made()));
            return said(to, name) ?? (free() ? { done: `${was} is called ${name} now.` } : undefined);
          });
        };
        if (given.id !== undefined) {
          const at = partIn(given, here);
          if (typeof at === 'string') return at;
          const one = at.tree.get(String(given.id));
          if (!one) return `There is nothing in ${at.part.name} with the id ${String(given.id)}.`;
          if (one.kind === 'conversation') return 'A part\'s conversation keeps its name.';
          const name = put(() => nameFor(at.tree, one, to));
          return rename(`the ${one.kind}`, { kind: 'component', part: at.part.id, id: one.id }, one.name, name, at.tree.refuses(name, one.in, one.id), (to) => now(at.part)?.rename(one.id, to));
        }
        if (given.workspace !== undefined) {
          const one = places.workspaces.find((each) => each.id === String(given.workspace));
          if (!one) return `There is no workspace with the id ${String(given.workspace)}.`;
          const name = put(() => tidied(to));
          return rename('the workspace', { kind: 'workspace', id: one.id }, one.name, name, places.refuses(name, places.workspaces, one.id), (to) => places.renameWorkspace(to, one.id));
        }
        if (given.project !== undefined) {
          const one = places.projects.find((each) => each.id === String(given.project));
          if (!one) return `There is no project with the id ${String(given.project)} in this workspace.`;
          const name = put(() => tidied(to));
          return rename('the project', { kind: 'project', id: one.id }, one.name, name, places.refuses(name, places.projects, one.id), (to) => places.renameProject(to, one.id));
        }
        if (given.part !== undefined) {
          const part = places.partOf(String(given.part));
          if (!part) return `There is no part with the id ${String(given.part)}.`;
          const parts = places.ownerOf(part.id).parts;
          const name = put(() => inSeries(to, parts.map((one) => one.name), parts.findIndex((one) => one.id === part.id), true));
          return rename('the part', { kind: 'part', id: part.id }, part.name, name, places.refuses(name, parts, part.id), (to) => places.renamePart(to, part.id));
        }
        return 'Say what is renamed: id=ID, part=ID, project=ID or workspace=ID.';
      },
    },
    {
      name: 'remove',
      takes: 'id=ID',
      says: 'Deletes something of the part by its id, a folder with all in it, or a part, a project or a workspace (part=ID, project=ID, workspace=ID, with no id), as Delete does, and can be undone.',
      run: (given, here): Outcome => {
        const remove = (name: string, says: string, done: () => (() => void) | string) =>
          asked(`delete ${name}`, { title: `Delete ${name}?`, says: `The agent asks to delete it. ${says}You can undo it right after.`, does: 'Delete' }, () => {
            const back = done();
            if (typeof back === 'string') return back;
            made();
            undone(name, () => (back(), made()));
          });
        const gone = (count: number, what: string) => (count ? `${count === 1 ? `Its ${what} goes` : `Its ${count} ${what}s go`} with it. ` : '');
        if (given.id !== undefined) {
          const at = partIn(given, here);
          if (typeof at === 'string') return at;
          const one = at.tree.get(String(given.id));
          if (!one) return `There is nothing in ${at.part.name} with the id ${String(given.id)}.`;
          if (one.kind === 'conversation' || at.tree.listed(one.id).some((each) => each.kind === 'conversation')) return 'A part has its one conversation, which stays with it.';
          return remove(one.name, gone(at.tree.listed(one.id).length, 'thing'), () => {
            if (!now(at.part)) return 'Its part was deleted before they pressed.';
            return deleted.remove(at.part, one.id);
          });
        }
        if (given.workspace !== undefined) {
          const one = places.workspaces.find((each) => each.id === String(given.workspace));
          if (!one) return `There is no workspace with the id ${String(given.workspace)}.`;
          if (places.workspaces.length === 1) return 'There is always one workspace. Add another first.';
          return remove(one.name, gone(one.projects.length, 'project'), () => deleted.removePlace('workspace', one.id));
        }
        if (given.project !== undefined) {
          const one = places.projects.find((each) => each.id === String(given.project));
          if (!one) return `There is no project with the id ${String(given.project)} in this workspace.`;
          if (places.projects.length === 1) return 'A workspace has at least one project. Add another first.';
          return remove(one.name, gone(one.parts.length, 'part'), () => deleted.removePlace('project', one.id));
        }
        if (given.part !== undefined) {
          const part = places.partOf(String(given.part));
          if (!part) return `There is no part with the id ${String(given.part)}.`;
          if (places.ownerOf(part.id).parts.length === 1) return 'A project has at least one part. Add another first.';
          return remove(part.name, '', () => deleted.removePlace('part', part.id));
        }
        return 'Say what is deleted: id=ID, part=ID, project=ID or workspace=ID.';
      },
    },
    {
      name: 'deleted',
      takes: 'id=ID',
      says: 'Lists the last things that were deleted, by them or by you, each with its id here, as Deleted… in the Project menu does; with id=ID it puts that one back where it was, with its words and its done marks. It goes over nothing made since: where its name was taken it gets a free one, and where its place is gone it goes to the end of its part.',
      run: ({ id }): Outcome => {
        const all = deleted.list();
        if (id === undefined) return { done: all.length ? all.map((one) => `${one.name} (id=${one.id}): ${one.what}${one.where && `, in ${one.where}`}, deleted ${new Date(one.at).toISOString().slice(0, 16)}Z.${one.waits ? ` ${one.waits}` : ''}`).join('\n') : deleted.isNewer ? NEWER : NOTHING };
        const one = all.find((each) => each.id === String(id));
        if (!one) return `Nothing that was deleted has the id ${String(id)}: act=deleted with no id lists what can be put back.`;
        if (one.waits) return one.waits;
        return asked(`put ${one.name} back`, { title: `Put ${one.name} back?`, says: `The agent asks to put back what was deleted${one.where && ` from ${one.where}`}. Nothing made since is changed.`, does: 'Put it back' }, () => {
          const came = deleted.putBack(one.id);
          if (typeof came === 'string') return came;
          made();
          cameBack?.(cameSaid(came));
          return { done: `${cameSaid(came)}.` };
        });
      },
    },
    {
      name: 'fresh',
      takes: 'id=loop',
      says: 'Puts a file back as it came, as Put this file back as it came does, and can be undone. A step that goes on from the one above is put back as it began: with their own code from there, as it is now, and what the step came with after it.',
      run: (given, here): Outcome => {
        const at = partIn(given, here);
        if (typeof at === 'string') return at;
        const one = at.tree.get(String(given.id));
        if (!isCode(one)) return `There is no file in ${at.part.name} with the id ${String(given.id)}.`;
        const older = at.tree.words(one.id);
        const back = bench.backOf(one.id, at.tree, (lesson) => done(at.part, lesson));
        if (!back) return waitsSaid(one.name);
        const { text, above } = back;
        if (older === text) return `${one.name} is ${backSaid(back, 'their')} already.`;
        return offered(`Putting ${one.name} back ${backSaid(back, 'their')}${above ? ',' : ''}`, { title: `Put ${one.name} back as it ${above ? 'began' : 'came'}?`, says: `The agent asks to put it back ${backSaid(back)}. What you wrote in it goes, and you can undo it after.`, older, newer: text, does: 'Put it back' }, () => put(at.part, one.id, text, older));
      },
    },
    {
      name: 'update',
      takes: 'take=true',
      says: 'Settles an update of the lesson that is open where both they and a newer version changed it: take=false keeps theirs, take=true takes the newer one. With part=ID or project=ID, the same of its name.',
      run: (given, here): Outcome => {
        const take = yes(given.take);
        if (take === null) return 'Say take=true for the newer version, or take=false to keep theirs.';
        if (given.part !== undefined || given.project !== undefined) {
          const kind = given.part !== undefined ? 'part' : 'project';
          const id = String(given.part ?? given.project);
          const theirs = places.renamed(kind, id);
          if (theirs === null) return `There is no newer name of that ${kind} to settle.`;
          const settle = () => void (places.settleName(kind, id, take), made());
          if (!take) return settle();
          return asked(`take the newer name "${theirs}"`, { title: `Take the newer name, ${theirs}?`, says: 'The agent asks to take the name the newer version gives it, in place of the one you gave it.', does: 'Take theirs' }, settle);
        }
        if (!here.open) return 'They have gone on to another part since: an update of a lesson is settled in the one before them.';
        const { lesson } = bench;
        if (!lesson || !bench.update.length) return 'The lesson that is open has no update to settle.';
        const title = bench.tree.titleOf(lesson);
        const settle = () => {
          if (bench.lesson?.id !== lesson.id) return 'They opened another lesson before they pressed.';
          bench.settleUpdate(take);
        };
        if (!take) return settle();
        return asked(`take the newer version of ${title}`, { title: `Take the newer version of ${title}?`, says: 'The agent asks to take what the newer version says, in place of what you changed. What you had is kept as a run to go back to.', does: 'Take theirs' }, settle);
      },
    },
    {
      name: 'move',
      takes: 'id=ID into=ID',
      says: 'Moves something of the part by its id, or several in their order (id=A,B,C), each with all that is in it (a lesson\'s folder with its lesson and its files), as one change: into=ID puts it in a folder, into=top at the top of the part, to=ID in another part (at its top, or in its folder into=ID), and at=N makes it the Nth there. to=project makes each a part of the project the part is of (project=ID of another), as a drop between parts does: a folder becomes a part of its name holding what it held, and goes; a lesson or a file becomes a part holding it; at=N makes the first the Nth part. A project goes to another workspace with project=ID workspace=ID. A name it keeps stays as it is: Tidy names, after, numbers a series again. It can be undone.',
      run: (given, here): Outcome => {
        if (given.project !== undefined && given.id === undefined) return moveProject(given);
        if (given.id === undefined) return 'Say what is moved: id=ID of a thing of a part, or project=ID with workspace=ID.';
        const at = partIn(given, here);
        if (typeof at === 'string') return at;
        const ids = String(given.id).split(',').map((one) => one.trim()).filter(Boolean);
        const missing = ids.find((id) => !at.tree.get(id));
        if (missing) return `There is nothing in ${at.part.name} with the id ${missing}.`;
        if (given.into === undefined && given.to === undefined && given.project === undefined) return 'Say where it goes: into=ID of a folder, into=top, to=ID of another part, or to=project to make it a part of its own.';
        if (given.to === 'project' || given.project !== undefined) return moveToParts(given, at.part, ids);
        const toPart = given.to === undefined ? at.part : places.partOf(String(given.to));
        if (!toPart) return `There is no part with the id ${String(given.to)}.`;
        const there = toPart.id === at.part.id ? at.tree : treeOf(toPart);
        const into = given.into === undefined || String(given.into) === 'top' ? null : String(given.into);
        if (into !== null && there.get(into)?.kind !== 'folder') return `There is no folder with the id ${into} in ${toPart.name}.`;
        const place = given.at === undefined ? null : Number(given.at);
        if (place !== null && !(Number.isInteger(place) && place >= 1)) return 'Say its place there as at=1 for the first, at=2 for the second, and so on.';
        const where = into === null ? `the top of ${toPart.name}` : there.get(into)!.name;
        const chosen = movable(at.tree, ids, there, into);
        if (typeof chosen === 'string') return chosen;
        if (there === at.tree && place === null && chosen.every((one) => one.in === into)) return `${chosen.length === 1 ? `${chosen[0]!.name} is` : 'They are'} in ${where} already.`;
        const other = toPart.id !== at.part.id;
        const what = chosen.length === 1 ? chosen[0]!.name : `${chosen.length} things, ${chosen.map((one) => one.name).join(', ')},`;
        return asked(`move ${what} to ${where}${other ? `, in ${toPart.name}` : ''}`, { title: `Move ${chosen.length === 1 ? chosen[0]!.name : `${chosen.length} things`} to ${other ? toPart.name : where}?`, says: 'The agent asks to move it, with all that is in it. Nothing in it changes, and you can undo it right after.', does: 'Move' }, () => {
          const back = moveAmong(places, treeOf, at.part, chosen.map((one) => one.id), toPart, into, place);
          if (typeof back === 'string') return back;
          made();
          moved?.(chosen.length === 1 ? chosen[0]!.name : `${chosen.length} things`, where, () => (back(), made()));
          return { done: `${what} ${chosen.length === 1 ? 'is' : 'are'} in ${where}${other ? `, in ${toPart.name}, now: act=go id=${chosen[0]!.id} part=${toPart.id} opens it there` : ' now'}.` };
        });
      },
    },
    {
      name: 'offer',
      takes: 'part=ID take=true',
      says: 'Answers the new lessons of a course that are offered in a part of their own, which the projects say after its name: take=true puts them in, each after the lesson of its course before it, and take=false is Not now, after which they are not offered again. They are the person\'s to choose: do either only where the person asks for it. take=true also puts in those they left before; with id=ID (several apart by commas) those lessons alone.',
      run: (given, here): Outcome => {
        const at = partIn(given, here);
        if (typeof at === 'string') return at;
        const { part } = at;
        const take = yes(given.take);
        if (take === null) return 'Say take=true to put the new lessons in, or take=false for Not now.';
        const only = given.id === undefined ? undefined : String(given.id).split(',').map((one) => one.trim()).filter(Boolean);
        const offered = places.newLessons().filter((one) => one.part.id === part.id);
        const all = offered.flatMap((one) => (take ? [...one.lessons, ...one.left] : one.lessons));
        const unknown = only?.find((id) => !all.some((one) => one.id === id));
        if (unknown !== undefined) return `No new lesson ${unknown} is offered in ${part.name}. ${all.length ? `There are ${all.map((one) => `${one.title} (id=${one.id})`).join(', ')}.` : 'There is none.'}`;
        const chosen = all.filter((one) => !only || only.includes(one.id));
        if (!chosen.length) return `There are no new lessons to ${take ? 'put in' : 'leave in'} ${part.name}.`;
        const names = chosen.map((one) => one.title).join(', ');
        if (!take) {
          places.settleNew(chosen.map((one) => one.id), 'left');
          made();
          return { done: `They are not offered again: ${names}. They are still to be had under New lessons… in the menu of ${part.name}.` };
        }
        return asked(`put ${howMany(chosen.length)} in ${part.name}`, { title: `Put ${howMany(chosen.length)} in ${part.name}?`, says: `The agent asks to put in ${names}. Nothing that is there changes but the numbers after them, and you can undo it right after.`, does: 'Put them in' }, () => {
          const came = putNew(places, treeOf, part.id, chosen.map((one) => one.id));
          if (typeof came === 'string') return came;
          made();
          putIn?.(`${howMany(came.lessons.length)} in ${part.name}`, () => (came.back(), made()), part.id);
          return { done: `${came.lessons.map((one) => `${one.title} (id=f-${one.id})`).join(', ')} ${came.lessons.length === 1 ? 'is' : 'are'} in ${part.name} now, and they can undo it.` };
        });
      },
    },
    {
      name: 'tidy',
      takes: 'only=KEY',
      says: 'Puts Tidy names before them: each rename that would put their names into the convention, for them to choose or leave; with only=KEY (several apart by commas) those alone.',
      run: ({ only }): Outcome => {
        const all = tidyNames(places, treeOf);
        const keys = only === undefined ? undefined : String(only).split(',').map((one) => one.trim()).filter(Boolean);
        const unknown = (keys ?? []).filter((key) => !all.some((one) => one.key === key));
        if (unknown.length) return `Tidy names offers no rename ${unknown.join(', ')}. ${all.length ? `It offers ${all.map((one) => one.key).join(', ')}.` : 'It offers none.'}`;
        if (!all.length) return { done: 'Every name here is written as Moonforge writes names already.' };
        const renaming = all.filter((one) => !keys || keys.includes(one.key));
        if (free()) {
          const back = applyTidy(places, treeOf, renaming);
          made();
          tidyDone?.(renaming, () => (back(), made()));
          return { done: `${renaming.map((one) => `"${one.was}" is "${one.now}"`).join(', ')}. They can undo it.` };
        }
        return {
          asked: 'Tidy names is before them, each rename theirs to choose or leave.',
          then: tidy(keys).then((count) => (count === null ? 'They left their names as they are.' : { done: `They renamed ${count === 1 ? 'one name' : `${count} names`}.` })),
        };
      },
    },
  ];
};
