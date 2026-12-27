// How the hall stands now (docs/factory.md, parts 4 and 5): which lessons of the workspace build a step of it, which of those are done,
// and what each was measured to do. It is worked out from what is kept, and nothing of it is kept a second time. Pure but for the store
// and the trees it is handed.

import { lineOf } from '../dropping.ts';
import type { Part, Workspace } from '../places.ts';
import { keptIn } from '../places.ts';
import { DONE, doneIn } from '../progress.ts';
import { revisionOf } from '../revision.ts';
import type { Shared } from '../shared.ts';
import type { Tree } from '../tree.ts';
import { isCode, isOwn, SETS } from '../tree.ts';
import type { Need } from './data.ts';
import type { HallFile, Roles } from './file.ts';
import type { LaidProject, RoleId } from './lay.ts';
import { ROLE_IDS } from './lay.ts';
import type { Bound, Measured } from './measured.ts';
import { boundTo, givenFor, measuredOf, roleStep, standingOf } from './measured.ts';
import type { Result } from './results.ts';

/** The panel the hall is, empty until a factory is chosen, and the one its file is open in as text. */
export const HALL_PANEL = { id: 'hall', title: 'Hall', kind: 'canvas', home: 'see' } as const;
export const FILE_PANEL = { id: 'factory', title: 'Factory file', kind: 'text', home: 'code' } as const;
export const HALL_PANELS = [HALL_PANEL, FILE_PANEL] as const;
/** The app's panels, with the hall's two among them where a package beside the app brought the roles of a factory, and nowhere else. */
export const panelsWith = <T extends { id: string }>(panels: readonly T[], roles: Roles | null): readonly (T | (typeof HALL_PANELS)[number])[] => (roles ? [...panels, ...HALL_PANELS] : panels);

/** A lesson that builds a step of the hall. */
export interface HallLesson {
  part: string;
  /** The lesson's words and its last cell, by their ids in the part's tree: the cell is what hands a result over. */
  lesson: string;
  file: string;
  name: string;
  /** The step, such as `inspect.judge`, and what the lesson works on. */
  step: string;
  need: Need;
  done: boolean;
  /** What it was measured to do, where that is still so. */
  measured: Measured | null;
  /** Whether it is done, and what it does is to be measured again. A step that only counts never is. */
  again: boolean;
}

export interface HallNow {
  file: HallFile;
  roles: Roles;
  /** The projects of the workspace, for the layout: which of them is an area. */
  projects: LaidProject[];
  /** In the order of the tree, one for each step. */
  lessons: HallLesson[];
  /** The steps whose lesson is done, and what each that acts does, where it is measured: what the hall's model is made of. */
  lit: string[];
  results: Record<string, Result>;
}
export const lessonFor = (now: HallNow, step: string): HallLesson | null => now.lessons.find((one) => one.step === step) ?? null;
/** The lessons whose step is to be measured again, in the order of the tree. */
export const toMeasure = (now: HallNow): HallLesson[] => now.lessons.filter((one) => one.again);
/** Where Continue goes: the first lesson not done, in the order of the tree. */
export const nextLesson = (now: HallNow): HallLesson | null => now.lessons.find((one) => !one.done) ?? null;

export interface StandOn {
  kept: Shared;
  factory: () => HallFile | null;
  roles: () => Roles | null;
  /** The workspaces there are, the one that is open first. */
  workspaces: () => readonly Workspace[];
  /** The tree of a part, as it is open or as it is kept. */
  treeOf: (part: Part) => Tree;
}

/** Whether a part has a lesson that builds something of the hall, told without reading its tree: most parts of the app have none. */
const builds = ({ id, begins }: Part): boolean => (SETS[begins ?? id] ?? []).some((lab) => [lab, ...(lab.steps ?? [])].some((one) => one.kind === 'program' && one.hall));

/** A lesson as it was found in its tree, and what a result of some code of it would be bound to. */
interface Found extends Pick<HallLesson, 'part' | 'lesson' | 'file' | 'name' | 'step' | 'need'> {
  /** The id its result is kept by, and the code its last cell came with. */
  id: string;
  came: string;
  bound: (code: string) => Bound;
}

const sameAll = (one: readonly unknown[], other: readonly unknown[]): boolean => one.length === other.length && one.every((each, at) => each === other[at]);

/** Says how the hall stands, as often as it is asked: what has not changed since is not worked out again. */
export class Standings {
  private readonly on: StandOn;
  private found: { of: unknown[]; projects: LaidProject[]; lessons: Found[] } | null = null;
  private said: { of: unknown[]; now: HallNow } | null = null;

  constructor(on: StandOn) {
    this.on = on;
  }

  /** How it stands; null where there is no factory here, or no lesson that builds one. */
  now(): HallNow | null {
    const [file, roles] = [this.on.factory(), this.on.roles()];
    const workspace = file && roles ? this.on.workspaces().find((one) => one.projects.some((each) => each.parts.some(builds))) : undefined;
    if (!file || !roles || !workspace) return null;
    const { kept } = this.on;
    const parts = workspace.projects.flatMap((one) => one.parts).filter(builds);
    const trees = () => [file, roles, workspace, ...parts.flatMap(({ id, begins }) => [...['moonforge.tree', 'moonforge.taken'].map((key) => keptIn(kept, id).read(key)), SETS[begins ?? id]])];
    if (!this.found || !sameAll(this.found.of, trees())) {
      const read = this.read(file, roles, workspace);
      // A tree read for the first time notes what it took of what ships: what is kept is looked at after that.
      this.found = { of: trees(), ...read };
    }
    const { projects, lessons } = this.found;

    const done = kept.read(DONE);
    const wrote = lessons.map(({ part, file: cell, id, came }) => {
      const own = keptIn(kept, part);
      return { code: own.read(`moonforge.code.${cell}`) ?? came, measured: own.read(measuredOf(id)) };
    });
    const of = [this.found, done, ...wrote.flatMap((one) => [one.code, one.measured])];
    if (this.said && sameAll(this.said.of, of)) return this.said.now;
    const all = doneIn(done);
    const stood = lessons.map(({ bound, id: _, came: __, ...one }, at): HallLesson => {
      const isDone = all.has(lineOf(one.part, one.lesson));
      const acts = !!roleStep(roles, one.step)?.gives;
      const { code, measured: had } = wrote[at]!;
      const standing = acts && had ? standingOf(had, bound(code)) : null;
      const measured = standing?.is === 'good' && standing.measured.step === one.step ? standing.measured : null;
      return { ...one, done: isDone, measured, again: isDone && acts && !measured };
    });
    const lit = stood.filter((one) => one.done);
    const now: HallNow = {
      file,
      roles,
      projects,
      lessons: stood,
      lit: lit.map((one) => one.step),
      results: Object.fromEntries(lit.flatMap((one) => (one.measured ? [[one.step, one.measured.result]] : []))),
    };
    this.said = { of, now };
    return now;
  }

  /** The lessons of the workspace that build a step the roles have. Where two are of one step, as in a copy of a part, the first is the
   *  one that builds it, and the other is practice. */
  private read(file: HallFile, roles: Roles, workspace: Workspace): { projects: LaidProject[]; lessons: Found[] } {
    const lessons: Found[] = [];
    const projects = workspace.projects.map((project): LaidProject => {
      let role: RoleId | null = null;
      for (const part of project.parts.filter(builds)) {
        const tree = this.on.treeOf(part);
        for (const one of tree.listed().filter(isCode)) {
          const id = tree.lastCellOf(one);
          const lab = id === null ? null : tree.labOf(one);
          if (id === null || lab?.kind !== 'program' || !lab.hall || !roleStep(roles, lab.hall.step)) continue;
          role ??= ROLE_IDS.find((each) => lab.hall!.step.startsWith(`${each}.`)) ?? null;
          if (lessons.some((each) => each.step === lab.hall!.step)) continue;
          const words = tree.children(one.in).find((each) => each.kind === 'lesson' && !isOwn(each));
          const { hall } = lab;
          // What a lesson works on is made once: only its code changes as it is written.
          let last: Bound | null = null;
          const bound = (code: string): Bound => (last = last ? { ...last, code: revisionOf(code) } : boundTo(code, lab, givenFor(file, one.name, hall)));
          lessons.push({ id, came: tree.came(one.id), part: part.id, lesson: words?.id ?? one.id, file: one.id, name: words ? tree.titleOf(words) : lab.title, step: hall.step, need: hall, bound });
        }
      }
      return { id: project.id, name: project.name, role };
    });
    return { projects, lessons };
  }
}
