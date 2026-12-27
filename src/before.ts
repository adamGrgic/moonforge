// What is kept from before: the lessons that ship no longer, as the index and the agent are told of them. One that was done, and whose
// place another took, goes out of the way, into one folded line at the end of where it stands. That is how it is drawn, and nothing in the
// tree is moved. What was done in it is said of the lesson that took its place. Pure: it reads the tree and the lessons done.

import { lineOf, ofLine } from './dropping.ts';
import { goneSaid } from './notices.ts';
import type { Cell, Section } from './page.ts';
import type { Part, Places } from './places.ts';
import { languageNamed } from './program.ts';
import type { Component, Tree } from './tree.ts';
import { isOwn, SETS } from './tree.ts';

/** What the folded line is called, and its kind among the lines of the tree. */
export const KEPT_BEFORE = 'Kept from before';
export const BEFORE = 'before';
/** The folded line of a part, or of a folder of lessons in it: no component, so nothing is done to it but to fold it. */
export const beforeLine = (part: string, folder: string | null): string => `${BEFORE}:${part}:${folder ?? ''}`;
export const isBeforeLine = (line: string | null): boolean => !!line?.startsWith(`${BEFORE}:`);

/** The lesson of a folder: its words, which its line in the index is. */
export const wordsIn = (tree: Tree, folder: Component): Component | null => tree.children(folder.id).find((one) => one.kind === 'lesson' && !isOwn(one)) ?? null;

/** Whether a lesson's folder is drawn in the folded line: it ships no longer, another took its place, it was done, and the person never
 *  put it where it stands themselves. */
export function isFolded(tree: Tree, part: string, one: Component, done: ReadonlySet<string>): boolean {
  if (!tree.replacedBy(one) || tree.hasMoved(one)) return false;
  const words = wordsIn(tree, one);
  return !!words && done.has(lineOf(part, words.id));
}
/** The folded line a lesson is drawn in; null where it has a line of its own. */
export function foldOf(tree: Tree, part: string, lesson: Component | null, done: ReadonlySet<string>): string | null {
  const folder = lesson && tree.get(lesson.in);
  return folder && isFolded(tree, part, folder, done) ? beforeLine(part, folder.in) : null;
}

/** The language each lesson says as a tag, by its line: an old one and the one that took its place, where both have a line. `trees` are
 *  the parts drawn, `open` whether a folded line is open. */
export function languagesOf(trees: readonly { part: string; tree: Tree }[], done: ReadonlySet<string>, open: (line: string) => boolean): Map<string, string> {
  const folders = trees.flatMap(({ part, tree }) => tree.all.filter((one) => one.kind === 'folder' && one.lab !== undefined).map((one) => ({ part, tree, one })));
  const now = new Map(folders.map((each) => [each.one.id, each]));
  const said = new Map<string, string>();
  for (const { part, tree, one } of folders) {
    const into = tree.intoOf(one);
    const led = into === null ? undefined : now.get(`f-${into}`);
    if (!led || (isFolded(tree, part, one, done) && !open(beforeLine(part, one.in)))) continue;
    for (const each of [{ part, tree, one }, led]) {
      const language = each.tree.languageOf(each.one);
      if (language) said.set(lineOf(each.part, each.one.id), language);
    }
  }
  return said;
}

/** What was done of a lesson in the one whose place it took: how it is said, and whether a step of it was. */
export interface DoneBefore {
  how: string;
  step: (file: string) => boolean;
}
/** That of a lesson of a part, by its words, whose done mark was carried to it; null for any other. `judged` are its steps' files. Where
 *  it has more steps than the old one had, only those the old one had, by their names, are said to be done: nobody did the others. */
export function doneBefore(tree: Tree, part: string, lesson: Component, judged: readonly string[], done: ReadonlySet<string>): DoneBefore | null {
  if (!done.has(lineOf(part, lesson.id))) return null;
  const id = tree.lessonOf(lesson);
  const from = tree.cameFrom(id);
  if (!from || ![...done].some((line) => ofLine(line).component === from.words)) return null;
  const { file, steps } = from;
  const [was] = steps ?? [];
  // A tree that never saw the old lesson cannot say how many steps it had: it was done whole.
  const step = (one: string) => !steps || judged.length <= steps.length || steps.includes(`${was}${one.slice(id!.length)}`);
  return { how: file ? `Done in the ${languageNamed(file).name} lesson` : 'Done in the lesson it took the place of', step };
}

/** The cells of a lesson as its index marks them: each step by whether its answer was right, was so until its code changed (`again`), or was
 *  in the lesson before it. One that was right here since and whose code changed then is to be answered again, also where that one was done. */
export const cellsOf = (plan: readonly Section[], judged: ReadonlyMap<number, string>, right: ReadonlySet<string>, before: DoneBefore | null, again: ReadonlySet<string> = new Set()): Cell[] =>
  plan.map((cell): Cell => {
    if (cell.kind === 'words') return { kind: 'words' };
    if (cell.example) return { kind: 'example' };
    const file = judged.get(cell.piece);
    if (file === undefined) return { kind: 'code' };
    if (right.has(file)) return { kind: 'judged', right: true };
    return { kind: 'judged', right: false, ...(again.has(file) ? { again: true as const } : before?.step(file) ? { before: true as const } : {}) };
  });

/** The part a lesson's folder stands in, by the folder's id, with that part's tree; null where it is in none. */
export type LessonAt = (folder: string) => { part: string; tree: Tree } | null;
/** The same, looked for in every part there is, the one that ships it first. */
export const lessonAt = (places: Places, treeOf: (part: Part) => Tree): LessonAt => (folder) => {
  const all = places.workspaces.flatMap((one) => one.projects).flatMap((one) => one.parts);
  const ships = all.filter((one) => SETS[one.begins ?? 'labs']?.some(({ id }) => `f-${id}` === folder));
  for (const part of new Set([...ships, ...all])) {
    const tree = treeOf(part);
    if (tree.get(folder)) return { part: part.id, tree };
  }
  return null;
};

/** The lesson that took an old one's place: its folder, its tree and, where that is another than the old one stands in, its part. */
export interface TookPlace {
  lesson: Component;
  language: string | null;
  tree: Tree;
  part: string | null;
}
/** That of an old lesson, or of its folder, wherever the two stand; null where none took its place, or where that is not there. */
export function tookPlaceOf(tree: Tree, one: Component, at: LessonAt): TookPlace | null {
  const into = tree.intoOf(one);
  if (into === null) return null;
  const found = tree.get(`f-${into}`) ? { part: null, tree } : at(`f-${into}`);
  const lesson = found?.tree.get(`f-${into}`);
  return found && lesson ? { ...found, lesson, language: found.tree.languageOf(lesson) } : null;
}

/** How the agent is told the id of that lesson, and its part where that is another. */
const idOf = ({ lesson, part }: TookPlace): string => `id ${lesson.id}${part === null ? '' : ` in the part ${part}`}`;
/** What the agent is told of a line that is a lesson no longer shipped, after its name; nothing for any other. It is what the notice at
 *  the lesson's head says. A lesson is told by its folder's line, and by its own only where it is not in that. */
export function beforeSaid(tree: Tree, one: Component, at: LessonAt = () => null): string {
  if (one.kind !== 'folder' && (one.kind !== 'lesson' || tree.get(one.in)?.lab === one.lab)) return '';
  if (!tree.isGone(one) && tree.intoOf(one) === null) return '';
  const now = tookPlaceOf(tree, one, at);
  return `, kept from before: ${now ? `its ${now.language ?? 'newer'} lesson, ${idOf(now)}, took its place` : 'it is no longer shipped'}, and its check went with it`;
}
/** What is said where the answer of a lesson no longer shipped is to be checked: what the notice at its head says. The agent is told the
 *  id of the lesson that took its place with it. */
export function uncheckedSaid(took: TookPlace | null, agent = false): string {
  const said = goneSaid(took && { title: took.lesson.name, language: took.language ?? 'newer' });
  return said.took ? `${said.first} ${said.took.before}${said.took.title}${agent ? `, ${idOf(took!)}` : ''}${said.took.after}` : said.first;
}
