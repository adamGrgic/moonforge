// What `./moonforge do` does, apart from asking the app's server: an act of the agent's, said on the command line, done on what is kept
// with the page's own modules, as the agent beside the person does it (docs/decisions/0021): at once, with nothing waiting for a
// press. `--dry` says what would change and writes nothing. Pure: it is handed what is kept, and answers what to write back.

import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { Act } from './ask/helper.ts';
import { doAct } from './ask/helper.ts';
import { beforeSaid, lessonAt } from './before.ts';
import type { Bench } from './bench.ts';
import { changesOn } from './changing.ts';
import type { Pack } from './course/packs.ts';
import { makesOn } from './making.ts';
import { newSaid } from './newlessons.ts';
import type { Part } from './places.ts';
import { Places, treeIn } from './places.ts';
import type { Rename } from './tidy.ts';
import type { Tree } from './tree.ts';
import { teach } from './tree.ts';

/** The acts the command line does: those that make, write, rename, move and delete what is kept. One that shows something, plays or
 *  runs is done by the page before the person, and is not here. */
export const DONE_HERE: readonly string[] = ['workspace', 'project', 'part', 'folder', 'lesson', 'file', 'write', 'copy', 'rename', 'move', 'remove', 'deleted', 'offer', 'tidy'];
/** What it says beside the acts, which changes nothing. */
const READS = ['acts', 'tree'];

/** What was said after the act's name, `key=value` each, a value of several words in quotes as the shell leaves it. */
export function givenOf(words: readonly string[]): Record<string, string> | string {
  const given: Record<string, string> = {};
  for (const one of words) {
    const at = one.indexOf('=');
    if (at < 1) return `"${one}" is not said as key=value: say it as name="Beginner lessons".`;
    given[one.slice(0, at)] = one.slice(at + 1);
  }
  return given;
}

/** What is kept, as it was read, with what was written since. */
export interface Held extends Kept {
  /** Each name whose words are not what was read, with its words now, in the order it was first written. */
  changed: () => [string, string][];
}
export function heldOf(read: Readonly<Record<string, string>>): Held {
  const now = new Map(Object.entries(read));
  const written = new Set<string>();
  return {
    read: (key) => now.get(key) ?? null,
    write: (key, value) => void (now.set(key, value), written.add(key)),
    lasting: true,
    changed: () => [...written].filter((key) => read[key] !== now.get(key)).map((key) => [key, now.get(key)!]),
  };
}

export interface Doing {
  places: Places;
  treeOf: (part: Part) => Tree;
  acts: Act[];
  /** The renames Tidy names made, as it made them. */
  tidied: Rename[];
}

/** The places and acts over what is kept, made as the page makes them: the courses taught first, so that a part that ships begins with
 *  its lessons, and what ships merged where the courses could be read. */
export function doingOn(kept: Kept, courses: readonly Pack[], known: boolean): Doing {
  teach(courses, known);
  const places = new Places(kept, courses, { known });
  const treeOf = (part: Part) => treeIn(kept, part);
  const tidied: Rename[] = [];
  // It is done at once, as the agent in the page does it by default: nothing here waits for a press.
  const no = () => Promise.resolve(false);
  const bench = { tree: null } as unknown as Bench;
  const all = [
    ...makesOn({ places, treeOf, made: () => {} }),
    ...changesOn({ places, treeOf, bench, free: () => true, ask: { sure: no, change: no }, undone: () => {}, made: () => {}, tidy: () => Promise.resolve(null), tidyDone: (renames) => void tidied.push(...renames) }),
  ];
  return { places, treeOf, acts: DONE_HERE.map((name) => all.find((one) => one.name === name)!), tidied };
}

/** The acts, each with what it takes and what it does, as the agent in the page is told them. */
export const actsSaid = (acts: readonly Act[]): string => acts.map((one) => `${one.name}${one.takes ? ` ${one.takes}` : ''}\n    ${one.says}`).join('\n');

/** Every workspace, project and part, with what is in each part, and the ids an act names them by. */
export function treeSaid({ places, treeOf }: Pick<Doing, 'places' | 'treeOf'>): string {
  const lines: string[] = [];
  const at = (deep: number) => '  '.repeat(deep);
  const inside = (tree: Tree, from: string | null, deep: number): void => {
    for (const one of tree.children(from)) {
      lines.push(`${at(deep)}${one.kind} ${one.name} (id=${one.id})${beforeSaid(tree, one, lessonAt(places, treeOf))}`);
      if (one.kind === 'folder') inside(tree, one.id, deep + 1);
    }
  };
  for (const space of places.workspaces) {
    lines.push(`workspace ${space.name} (workspace=${space.id})${space.id === places.workspace.id ? ', open' : ''}`);
    for (const project of space.projects) {
      lines.push(`${at(1)}project ${project.name} (project=${project.id})`);
      for (const part of project.parts) {
        lines.push(`${at(2)}part ${part.name} (part=${part.id})${part.id === places.part.id ? ', open' : ''}${newSaid(places, part)}`);
        inside(treeOf(part), null, 3);
      }
    }
  }
  return lines.join('\n');
}

/** What came of a command: what it says, what is to be written back, and whether it was refused. */
export interface Came {
  said: string[];
  writes: [string, string][];
  refused: boolean;
}

/** Does `act` with what was given on what is kept. `acts` and `tree` say what it does and what there is, and change nothing. An act is
 *  done as the agent in the page does it: a project or a part is made in the workspace that is open, and a part's things are changed
 *  in the part that is open where no part=ID is said. */
export async function doIn(read: Readonly<Record<string, string>>, courses: readonly Pack[], known: boolean, act: string, words: readonly string[], dry = false): Promise<Came> {
  const kept = heldOf(read);
  const doing = doingOn(kept, courses, known);
  const no = (why: string): Came => ({ said: [why], writes: [], refused: true });
  if (act === 'acts') return { said: [`Each is said as ./moonforge do NAME key=value …, with --dry before NAME to see what it would change first.\n\n${actsSaid(doing.acts)}\n\nacts and tree change nothing; tree says every id.`], writes: [], refused: false };
  if (act === 'tree') return { said: [treeSaid(doing)], writes: [], refused: false };
  if (!doing.acts.some((one) => one.name === act)) return no(`There is no act called ${act} here. There are ${[...DONE_HERE, ...READS].join(', ')}: ./moonforge do acts says what each takes.`);
  const given = givenOf(words);
  if (typeof given === 'string') return no(given);
  // What the page writes of itself as it opens, where it had not since what ships changed, is written back too, as the page would.
  const opened = JSON.stringify(kept.changed());
  const done = doAct(doing.acts, { ...given, act }, { project: doing.places.part.id, open: false });
  const said = await (done.later ?? Promise.resolve(done.said));
  if (said.startsWith('Not done: ')) return no(said.slice('Not done: '.length));
  const lines = act === 'tidy' && doing.tidied.length ? tidySaid(doing.tidied) : [said.replace(/^Done: [a-z]+\.\s*/, '') || `It is done: ${act}.`];
  if (JSON.stringify(kept.changed()) === opened) lines.push('Nothing that is kept changed.');
  return { said: dry ? ['--dry: nothing is written. This is what would change:', ...lines] : lines, writes: dry ? [] : kept.changed(), refused: false };
}

/** Each rename Tidy names made, where it stands, and how many there were. */
const tidySaid = (renames: readonly Rename[]): string[] => [
  ...renames.map((one) => `${one.where ? `${one.where}: ` : ''}"${one.was}" is "${one.now}" (only=${one.key})`),
  `${renames.length === 1 ? 'One name was' : `${renames.length} names were`} renamed.`,
];
