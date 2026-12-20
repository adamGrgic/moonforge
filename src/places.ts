// Workspaces, and the projects each is divided into. A project is a place of its own: its code, where in the labs it is and what
// was asked there are kept apart from every other's. Pure but for where it is kept.

import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { Shared } from './shared.ts';
import type { Pack } from './course/packs.ts';
import type { Begins } from './tree.ts';
import { Tree } from './tree.ts';

export interface Project {
  id: string;
  name: string;
  /** What it begins with; the labs where nothing is said. */
  begins?: Begins;
}
export interface Workspace {
  id: string;
  name: string;
  projects: readonly Project[];
  /** The project last open in it, which is gone back to. */
  last: string;
}

const KEY = 'moonforge.places';
/** The project there is from the first: what was made before there were projects is in it. */
export const FIRST = 'first';
/** Where parts of rocketfactory are tried. It came later than the first: whoever was here before is given it once. */
const ENGINE: Project = { id: 'rocketfactory', name: 'First steps', begins: 'rocketfactory' };
const ENGINES: Workspace = { id: 'rocketfactory', name: 'rocketfactory', projects: [ENGINE], last: ENGINE.id };
/** Said among what came, once that has a workspace of its own: before, the two stood in one, called Learning. */
const APART = 'apart';
/** What has come since, each put in once: a project with the workspace it is for. Whoever deleted that workspace is not given it again. */
const SINCE: readonly { workspace: { id: string; name: string }; project: Project }[] = [
  { workspace: { id: 'gpus', name: 'GPUs' }, project: { id: 'gpu1', name: '1 · What a GPU is', begins: 'gpu1' } },
  { workspace: { id: 'gpus', name: 'GPUs' }, project: { id: 'gpu2', name: '2 · Thinking in parallel', begins: 'gpu2' } },
];
/** What somebody has been given, with what they had before: the project's ids. */
const cameWith = (offered: typeof SINCE, before: readonly string[] = []): string[] => [...new Set([ENGINE.id, APART, ...before, ...offered.map(({ project }) => project.id)])];
const ofPacks = (packs: readonly Pack[]): typeof SINCE => packs.flatMap(({ id, name, parts }) => parts.map((part) => ({ workspace: { id, name }, project: { id: part.id, name: part.name, begins: part.id } })));
function since(all: readonly Workspace[], offered: typeof SINCE, came: readonly string[] = []): Workspace[] {
  let now = [...all];
  for (const { workspace, project } of offered) {
    if (came.includes(project.id)) continue;
    if (now.some((one) => one.id === workspace.id)) now = now.map((one) => (one.id === workspace.id ? { ...one, projects: [...one.projects, project] } : one));
    else if (!offered.some((one) => one.workspace.id === workspace.id && came.includes(one.project.id))) now.push({ ...workspace, projects: [project], last: project.id });
  }
  return now;
}
interface All {
  at: string;
  all: Workspace[];
  /** The projects that came with the app and were put in, so that none is put in twice. */
  came?: string[];
}
const beginsWith = (offered: typeof SINCE): All => ({ at: 'learning', all: since([{ id: 'learning', name: 'Assembly', projects: [{ id: FIRST, name: 'First steps' }], last: FIRST }, ENGINES], offered), came: cameWith(offered) });

/** An id nobody sees: letters and digits alone, since it names files and a channel. */
const fresh = (): string => Array.from(crypto.getRandomValues(new Uint8Array(10)), (one) => (one % 36).toString(36)).join('');

const isOne = (one: unknown): one is Project => typeof (one as Project)?.id === 'string' && /^[a-z0-9]{1,24}$/.test((one as Project).id) && typeof (one as Project).name === 'string';

/** The one that held both, as two: the first is what it is of, and rocketfactory goes to its own with all that was made in it. Once, and
 *  only as far as they still are as they came: what somebody has named or moved stays so. */
function apart({ at, all }: All): All {
  const named = (name: string) => all.some((one) => one.name.toLowerCase() === name.toLowerCase());
  const called = all.map((one) => (one.id === 'learning' && one.name === 'Learning' && !named('Assembly') ? { ...one, name: 'Assembly' } : one));
  const from = called.find((one) => one.projects.some((each) => each.id === ENGINE.id));
  if (!from || from.projects.length === 1 || named(ENGINES.name) || all.some((one) => one.id === ENGINES.id)) return { at, all: called };
  const engine = from.projects.find((one) => one.id === ENGINE.id)!;
  const rest = from.projects.filter((one) => one !== engine);
  const left = from.last === engine.id;
  return {
    at: at === from.id && left ? ENGINES.id : at,
    all: called.flatMap((one) => (one === from ? [{ ...one, projects: rest, last: left ? rest[0]!.id : one.last }, { ...ENGINES, projects: [{ ...engine, name: engine.name === ENGINES.name ? ENGINE.name : engine.name }] }] : [one])),
  };
}

function read(text: string | null, offered: typeof SINCE): All {
  try {
    const said = JSON.parse(text ?? '') as All;
    let all = said.all.filter((one) => isOne(one) && Array.isArray(one.projects) && one.projects.length > 0 && one.projects.every(isOne));
    if (!said.came?.includes(ENGINE.id)) all = all.map((one, at) => (at === 0 ? { ...one, projects: [...one.projects, { ...ENGINE, name: ENGINES.name }] } : one));
    if (!all.length) return beginsWith(offered);
    const now = { at: all.some((one) => one.id === said.at) ? said.at : all[0]!.id, all };
    const own = said.came?.includes(APART) ? now : apart(now);
    return { at: own.at, all: since(own.all, offered, said.came), came: cameWith(offered, said.came) };
  } catch {
    /* nothing kept, or nothing that can be read: it begins as it does the first time */
  }
  return beginsWith(offered);
}

export class Places {
  private now: All;
  private readonly kept: Kept;
  private readonly heard = new Set<() => void>();

  private readonly offered: typeof SINCE;

  /** `packs` are the courses that came as data: each a workspace, given once. */
  constructor(kept: Kept, packs: readonly Pack[] = []) {
    this.kept = kept;
    this.offered = [...SINCE, ...ofPacks(packs)];
    this.now = read(kept.read(KEY), this.offered);
  }

  listen = (heard: () => void): (() => void) => {
    this.heard.add(heard);
    return () => this.heard.delete(heard);
  };

  get workspaces(): readonly Workspace[] {
    return this.now.all;
  }
  get workspace(): Workspace {
    return this.now.all.find((one) => one.id === this.now.at)!;
  }
  get project(): Project {
    const { projects, last } = this.workspace;
    return projects.find((one) => one.id === last) ?? projects[0]!;
  }

  /** What another window made of it. */
  again(): void {
    this.now = read(this.kept.read(KEY), this.offered);
    for (const one of this.heard) one();
  }

  private become(next: All): void {
    this.now = next;
    this.kept.write(KEY, JSON.stringify(next));
    for (const one of this.heard) one();
  }
  private changed(id: string, change: (one: Workspace) => Workspace, at = this.now.at): void {
    this.become({ ...this.now, at, all: this.now.all.map((one) => (one.id === id ? change(one) : one)) });
  }

  /** Goes to a workspace, where it was left, or to one of its projects. */
  go(workspace: string, project?: string): void {
    const to = this.now.all.find((one) => one.id === workspace);
    if (!to || (project !== undefined && !to.projects.some((one) => one.id === project))) return;
    this.changed(workspace, (one) => ({ ...one, last: project ?? one.last }), workspace);
  }

  /** The workspace a project is in. */
  ownerOf(project: string): Workspace {
    return this.now.all.find((one) => one.projects.some((each) => each.id === project)) ?? this.workspace;
  }
  /** Goes to a project, whichever workspace it is in. */
  goTo(project: string): void {
    this.go(this.ownerOf(project).id, project);
  }

  addProject(name: string): void {
    const made: Project = { id: fresh(), name: name.trim(), begins: 'empty' };
    this.changed(this.now.at, (one) => ({ ...one, projects: [...one.projects, made], last: made.id }));
  }

  /** A workspace begins with one project, since there is always one open. */
  addWorkspace(name: string): void {
    const first: Project = { id: fresh(), name: 'First project', begins: 'empty' };
    const made = { id: fresh(), name: name.trim(), projects: [first], last: first.id };
    this.become({ ...this.now, at: made.id, all: [...this.now.all, made] });
  }

  /** Takes out a project, the one that is open where none is said; what is in it is kept, so that it can be put back. How to, or why
   *  not. Where it was the open one, the one beside it is open then. */
  removeProject(id = this.project.id): (() => void) | string {
    const { now } = this;
    const workspace = this.ownerOf(id);
    const open = workspace.projects.find((one) => one.id === workspace.last) ?? workspace.projects[0]!;
    if (workspace.projects.length === 1) return 'A workspace has at least one project. Add another first.';
    const at = workspace.projects.findIndex((one) => one.id === id);
    if (at < 0) return 'That project is not here any more.';
    const rest = workspace.projects.filter((one) => one.id !== id);
    this.changed(workspace.id, (one) => ({ ...one, projects: rest, last: open.id === id ? rest[Math.max(0, at - 1)]!.id : open.id }));
    return () => this.changed(workspace.id, () => workspace, workspace.id === now.at ? workspace.id : this.now.at);
  }

  /** Takes out a workspace with its projects; what is in them is kept, so that it can be put back. How to, or why not. Where it was the
   *  open one, the one beside it is open then. */
  removeWorkspace(id = this.now.at): (() => void) | string {
    const { now } = this;
    if (now.all.length === 1) return 'There is always one workspace. Add another first.';
    const at = now.all.findIndex((one) => one.id === id);
    if (at < 0) return 'That workspace is not here any more.';
    const rest = now.all.filter((one) => one.id !== id);
    this.become({ ...now, at: now.at === id ? rest[Math.max(0, at - 1)]!.id : now.at, all: rest });
    // What was done since stays: it goes back among what there is, at its place.
    return () => {
      const all = [...this.now.all];
      if (all.some((one) => one.id === id)) return;
      all.splice(Math.min(at, all.length), 0, now.all[at]!);
      this.become({ ...this.now, at: now.at === id ? id : this.now.at, all });
    };
  }

  renameProject(name: string, id = this.project.id): void {
    this.changed(this.ownerOf(id).id, (one) => ({ ...one, projects: one.projects.map((each) => (each.id === id ? { ...each, name: name.trim() } : each)) }));
  }
  renameWorkspace(name: string, id = this.now.at): void {
    this.changed(id, (one) => ({ ...one, name: name.trim() }));
  }

  /** Why a name cannot be given, in a sentence: another beside it has it. */
  refuses = (name: string, among: readonly { id: string; name: string }[], but = ''): string | null => (among.some((one) => one.id !== but && one.name.toLowerCase() === name.trim().toLowerCase()) ? `There is one called ${name.trim()} already.` : null);
}

/** What is kept, as one project sees it: the same names, each its own. */
export const keptIn = (kept: Shared, project: string): Shared => {
  const own = `moonforge.p.${project}.`;
  const at = (key: string) => (project === FIRST ? key : key.replace(/^moonforge\./, own));
  return {
    read: (key) => kept.read(at(key)),
    write: (key, value) => kept.write(at(key), value),
    lasting: kept.lasting,
    listen: (heard) =>
      kept.listen?.((key, value) => {
        if (project === FIRST ? !key.startsWith('moonforge.p.') : key.startsWith(own)) heard(project === FIRST ? key : `moonforge.${key.slice(own.length)}`, value);
      }) ?? (() => {}),
  };
};

/** The tree of any project, also of one that is not open. */
export const treeIn = (kept: Kept, { id, begins }: Project): Tree => new Tree(keptIn(kept, id), begins);
