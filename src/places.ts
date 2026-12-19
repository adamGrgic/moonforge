// Workspaces, and the projects each is divided into. A project is a place of its own: its code, where in the labs it is and what
// was asked there are kept apart from every other's. Pure but for where it is kept.

import type { Kept } from '../../moonglass/src/core/kept.ts';

export interface Project {
  id: string;
  name: string;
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
const BEGINS: { at: string; all: Workspace[] } = { at: 'learning', all: [{ id: 'learning', name: 'Learning', projects: [{ id: FIRST, name: 'First steps' }], last: FIRST }] };

/** An id nobody sees: letters and digits alone, since it names files and a channel. */
const fresh = (): string => Array.from(crypto.getRandomValues(new Uint8Array(10)), (one) => (one % 36).toString(36)).join('');

const isOne = (one: unknown): one is Project => typeof (one as Project)?.id === 'string' && /^[a-z0-9]{1,24}$/.test((one as Project).id) && typeof (one as Project).name === 'string';
function read(text: string | null): typeof BEGINS {
  try {
    const said = JSON.parse(text ?? '') as typeof BEGINS;
    const all = said.all.filter((one) => isOne(one) && Array.isArray(one.projects) && one.projects.length > 0 && one.projects.every(isOne));
    if (all.length) return { at: all.some((one) => one.id === said.at) ? said.at : all[0]!.id, all };
  } catch {
    /* nothing kept, or nothing that can be read: it begins as it does the first time */
  }
  return BEGINS;
}

export class Places {
  private now: typeof BEGINS;
  private readonly kept: Kept;
  private readonly heard = new Set<() => void>();

  constructor(kept: Kept) {
    this.kept = kept;
    this.now = read(kept.read(KEY));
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

  private become(next: typeof BEGINS): void {
    this.now = next;
    this.kept.write(KEY, JSON.stringify(next));
    for (const one of this.heard) one();
  }
  private changed(id: string, change: (one: Workspace) => Workspace, at = this.now.at): void {
    this.become({ at, all: this.now.all.map((one) => (one.id === id ? change(one) : one)) });
  }

  /** Goes to a workspace, where it was left, or to one of its projects. */
  go(workspace: string, project?: string): void {
    const to = this.now.all.find((one) => one.id === workspace);
    if (!to || (project !== undefined && !to.projects.some((one) => one.id === project))) return;
    this.changed(workspace, (one) => ({ ...one, last: project ?? one.last }), workspace);
  }

  addProject(name: string): void {
    const made = { id: fresh(), name: name.trim() };
    this.changed(this.now.at, (one) => ({ ...one, projects: [...one.projects, made], last: made.id }));
  }

  /** A workspace begins with one project, since there is always one open. */
  addWorkspace(name: string): void {
    const first = { id: fresh(), name: 'First project' };
    const made = { id: fresh(), name: name.trim(), projects: [first], last: first.id };
    this.become({ at: made.id, all: [...this.now.all, made] });
  }

  renameProject(name: string): void {
    const { id } = this.project;
    this.changed(this.now.at, (one) => ({ ...one, projects: one.projects.map((each) => (each.id === id ? { ...each, name: name.trim() } : each)) }));
  }
  renameWorkspace(name: string): void {
    this.changed(this.now.at, (one) => ({ ...one, name: name.trim() }));
  }

  /** Why a name cannot be given, in a sentence: another beside it has it. */
  refuses = (name: string, among: readonly { id: string; name: string }[], but = ''): string | null => (among.some((one) => one.id !== but && one.name.toLowerCase() === name.trim().toLowerCase()) ? `There is one called ${name.trim()} already.` : null);
}

/** What is kept, as one project sees it: the same names, each its own. */
export const keptIn = (kept: Kept, project: string): Kept => {
  const at = (key: string) => (project === FIRST ? key : key.replace(/^moonforge\./, `moonforge.p.${project}.`));
  return { read: (key) => kept.read(at(key)), write: (key, value) => kept.write(at(key), value), lasting: kept.lasting };
};
