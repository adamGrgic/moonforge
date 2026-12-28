// What an agent beside the person may make: a workspace, and in the one that is open a project, a part of one, a folder of a part,
// each empty and by name, and what it is told of them. It only adds: nothing it does renames, moves or removes what is there, and nothing it
// makes is opened or unfolded. A name of the agent's own making is put into the convention (src/names.ts) before it is written, and the
// agent is told where it was changed; one the person asked for in so many words (exact=true) is kept as given (docs/decisions/0037).
// Pure but for the places and trees it is handed.

import type { Act, Done } from './ask/helper.ts';
import { beforeSaid, lessonAt } from './before.ts';
import { asGiven, exactly, KEPT_IF_ASKED, nextIn, tidied } from './names.ts';
import { newSaid } from './newlessons.ts';
import type { Part, Places } from './places.ts';
import type { Tree } from './tree.ts';

export interface Making {
  places: Places;
  /** The tree of a part: the one that is open as it is drawn, any other as it is kept. */
  treeOf: (part: Part) => Tree;
  /** Told once something is made where nothing listens for it, so that it is drawn. */
  made: () => void;
}

/** The longest name it may give. */
const LONGEST = 60;
/** A name it was given, put into the convention by `put`, or why it cannot be one, in a sentence. */
const named = (given: unknown, what: string, put: (name: string) => string = tidied): string | { why: string } => {
  const name = typeof given === 'string' || typeof given === 'number' ? put(String(given).trim()) : '';
  if (!name) return { why: `The ${what} needs a name: name="…".` };
  if (name.length > LONGEST) return { why: `A name is at most ${LONGEST} letters long.` };
  return name;
};
/** What is said of the names it gave that were changed, where any was. */
const renamed = (pairs: readonly [unknown, string][]): Done | void => {
  const changed = pairs.filter(([given, name]) => String(given).trim() !== name);
  if (!changed.length) return;
  return { done: `${changed.map(([given, name]) => `"${String(given).trim()}" is called "${name}"`).join(', and ')}, as names are written here: plain words in sentence case, numbered "1 · Title", with nothing of what state it is in. ${KEPT_IF_ASKED}` };
};
/** How a name is put: as it was given where the act says exact=true, else by `put`. */
const putting = (exact: unknown, put: (name: string) => string = tidied): ((name: string) => string) => (exactly(exact) ? asGiven : put);
/** What each act that names says of exact=true. */
const EXACT = ' With exact=true its name is kept as given: say it where the person asked for that name in so many words.';

/** The projects of the workspace that is open, each with its parts and the folders of each, with the ids they are named by. */
export function projectsSaid(places: Places, treeOf: Making['treeOf']): string {
  const { workspace, part: open } = places;
  const folders = (tree: Tree, from: string | null, deep: number): string[] =>
    tree.children(from).filter((one) => one.kind === 'folder').flatMap((one) => [`${'  '.repeat(deep)}- folder ${one.name} (id ${one.id})${beforeSaid(tree, one, lessonAt(places, treeOf))}`, ...folders(tree, one.id, deep + 1)]);
  const lines = workspace.projects.flatMap((project) => [
    `- ${project.name} (project id ${project.id})`,
    ...project.parts.flatMap((part) => [`  - ${part.name} (part id ${part.id})${part.id === open.id ? ', open: its tree is below' : ''}${newSaid(places, part)}`, ...(part.id === open.id ? [] : folders(treeOf(part), null, 2))]),
  ]);
  return `## The projects of the workspace ${workspace.name}\n\n${lines.join('\n')}`;
}

/** The acts that make things, beside those of seen.ts. */
export const makesOn = ({ places, treeOf, made }: Making): Act[] => [
  {
    name: 'workspace',
    takes: 'name="Compilers"',
    says: `Makes a workspace, with one empty project in it, at the end of the workspaces. It is not opened.${EXACT}`,
    run: ({ name, exact }) => {
      const workspace = named(name, 'workspace', putting(exact));
      if (typeof workspace !== 'string') return workspace.why;
      const why = places.refuses(workspace, places.workspaces);
      if (why) return why;
      places.addWorkspace(workspace, false);
      return renamed([[name, workspace]]);
    },
  },
  {
    name: 'project',
    takes: 'name="Lean" part="1 · Numbers"',
    says: `Makes a project, empty, at the end of the workspace that is open, with one part called part (Part 1 where none is named). It is not opened.${EXACT}`,
    run: ({ name, part, exact }) => {
      const project = named(name, 'project', putting(exact));
      if (typeof project !== 'string') return project.why;
      const first = part === undefined ? 'Part 1' : named(part, 'part', putting(exact, (one) => nextIn(one, [])));
      if (typeof first !== 'string') return first.why;
      const why = places.refuses(project, places.projects);
      if (why) return why;
      places.addProject(project, { go: false, part: first });
      return renamed([[name, project], ...(part === undefined ? [] : [[part, first] as [unknown, string]])]);
    },
  },
  {
    name: 'part',
    takes: 'project=ID name="2 · Proofs"',
    says: `Adds a part, empty, at the end of a project of the workspace that is open, by the project id screen.md gives. It is not opened.${EXACT}`,
    run: ({ project, name, exact }) => {
      const to = places.projects.find((one) => one.id === String(project));
      if (!to) return `There is no project with the id ${String(project)} in this workspace.`;
      // A part is one of a series: numbered where the others are, by its place at their end.
      const part = named(name, 'part', putting(exact, (one) => nextIn(one, to.parts.map((each) => each.name), true)));
      if (typeof part !== 'string') return part.why;
      const why = places.refuses(part, to.parts);
      if (why) return why;
      places.addPart(part, to.id, false);
      return renamed([[name, part]]);
    },
  },
  {
    name: 'folder',
    takes: 'part=ID name="Exercises"',
    says: `Adds a folder, empty, at the top of a part by its id; with in=ID, in a folder of that part. It is not opened or unfolded.${EXACT}`,
    run: ({ part, name, in: inside, exact }) => {
      const to = places.projects.flatMap((one) => one.parts).find((one) => one.id === String(part));
      if (!to) return `There is no part with the id ${String(part)} in this workspace.`;
      const folder = named(name, 'folder', putting(exact));
      if (typeof folder !== 'string') return folder.why;
      const tree = treeOf(to);
      const into = inside === undefined ? null : String(inside);
      if (into !== null && tree.get(into)?.kind !== 'folder') return `There is no folder with the id ${into} in ${to.name}.`;
      const why = tree.refuses(folder, into);
      if (why) return why;
      tree.add('folder', folder, into);
      made();
      return renamed([[name, folder]]);
    },
  },
];

/** Where a lesson that names its place goes: the part and the folder in it, or why it cannot go there, in a sentence. */
export function placeOf(places: Places, treeOf: Making['treeOf'], at: { part: string; folder: string | null }): { part: Part; folder: string | null } | string {
  const part = places.partOf(at.part);
  if (!part) return 'The part this lesson is for is not here any more.';
  if (at.folder !== null && treeOf(part).get(at.folder)?.kind !== 'folder') return `The folder this lesson is for is not in ${part.name} any more.`;
  return { part, folder: at.folder };
}
