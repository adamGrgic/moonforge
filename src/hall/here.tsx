// The hall in the app (docs/factory.md, parts 5, 6 and 7): its panel, the factory file's, and the two lines on the page of a lesson that
// builds a step of it. All of it is there where a package beside the app brought a factory; without one there is none, and the app is as it
// is. The hall is empty until somebody chooses what the factory makes, and a factory chosen, or written, is taken up at once.

import type { ComponentChildren, ComponentType } from 'preact';
import type { MoonGlass } from '../../../moonglass/src/core/app.ts';
import { focusLater } from '../../../moonglass/src/core/keyboard.ts';
import { useHeard } from '../../../moonglass/src/preact/index.ts';
import { Bench } from '../bench.ts';
import type { Part, Places } from '../places.ts';
import { keptIn, shipped } from '../places.ts';
import type { Shared } from '../shared.ts';
import type { Tree } from '../tree.ts';
import type { Chosen } from './chosen.ts';
import { CHOSEN, WRITING } from './chosen.ts';
import { FilePanel } from './filepanel.tsx';
import { Measuring } from './measuring.ts';
import { Picked } from './note.ts';
import { HallPanel } from './panel.tsx';
import { endSaid, placedSaid, stepName, underTitle } from './says.ts';
import { Shifts } from './shift.ts';
import { FILE_PANEL, HALL_PANEL, Standings } from './stand.ts';

/** What a lesson's page shows of the hall: a line under its title, and one under its last cell's right answer. */
export interface OnPage {
  Under: ComponentType<{ lesson: string }>;
  After: ComponentType<{ file: string }>;
}
export interface HallHere extends OnPage {
  Panel: ComponentType;
  /** The factory file, open as text. */
  File: ComponentType;
  /** Told as a workspace is gone to by its name: the one with the hall's lessons opens on the hall until a factory is chosen. */
  entered: () => void;
}

export interface HereOn {
  /** Which factory it is; null where no package brought one. */
  chosen: Chosen | null;
  app: MoonGlass;
  bench: Bench;
  places: Places;
  kept: Shared;
  treeOf: (part: Part) => Tree;
  /** Whether this window is of one panel alone, where no lesson can be opened. */
  see: boolean;
  /** Opens a lesson of a part on its page, read from its top. */
  open: (part: string, lesson: string) => void;
  /** Opens a panel in a window of its own. */
  apart: (panel: string) => void;
  /** Says what was done, with a way to undo it. */
  undo: (says: string, back: () => void) => void;
}

export function hallHere({ chosen, app, bench, places, kept, treeOf, see, open, apart, undo }: HereOn): HallHere | null {
  if (!chosen) return null;
  /** The lessons work on the factory chosen, and on the one that ships until there is one. */
  const fits = () => void ([bench.factory, bench.roles] = [chosen.file, chosen.roles]);
  fits();
  const standings = new Standings({ kept, factory: () => bench.factory, roles: () => bench.roles, workspaces: () => [places.workspace, ...places.workspaces.filter((one) => one.id !== places.workspace.id)], treeOf });
  const now = () => standings.now();
  // Until a factory is chosen there is no shift, and nothing of one is kept.
  const shifts = new Shifts({ app, kept, now: () => (chosen.made ? now() : null) });
  const picked = new Picked();

  /** The bench a lesson is checked on: the one there is where its part is open, so that its cell says what came of it; else one of its own,
   *  which opens nothing before whoever is here. */
  let spare: Bench | null = null;
  const benchFor = (part: string): Bench => {
    if (part === places.part.id) return bench;
    const of = places.partOf(part);
    if (!of) throw new Error('Its part is not here any more.');
    if (spare) spare.enter(keptIn(kept, part), of.begins, shipped(of));
    else spare = new Bench(keptIn(kept, part), of.begins, { follows: true, ships: shipped(of) });
    [spare.factory, spare.roles] = [bench.factory, bench.roles];
    [spare.programs.runner, spare.programs.stands, spare.programs.here] = [bench.programs.runner, bench.programs.stands, bench.programs.here];
    return spare;
  };
  const measuring = new Measuring({ now, named: stepName, benchFor, hold: (on) => shifts.hold(on) });

  // Whatever a shift is made of may be another by now: looked at once for all that was told in one turn, and no more often.
  let due = false;
  const soon = () => {
    if (due) return;
    due = true;
    queueMicrotask(() => ((due = false), shifts.look()));
  };
  bench.listen(soon);
  places.listen(soon);
  kept.listen?.(soon);
  // Another factory, chosen here or in another window, is a new shift at once, and every result it does not fit is to be measured again.
  chosen.listen(() => {
    const was = bench.factory;
    fits();
    shifts.look();
    if (bench.factory !== was) bench.tell();
  });
  kept.listen?.((key) => void ((key === CHOSEN || key === WRITING) && chosen.tell()));
  /** Whoever goes on with no choice made has the factory that ships. */
  const takes = () => void (chosen.made || chosen.take());
  bench.onHall = takes;

  /** Opens the hall with a step's machine marked, and gives it the keyboard. */
  const show = (step: string) => {
    takes();
    picked.wanted = true;
    picked.show(step.split('.')[0]!, step);
    app.openView(HALL_PANEL.id);
    // A view that is opened gives the keyboard to the first thing in it a frame later: here it is the hall that is wanted.
    requestAnimationFrame(() => focusLater(() => document.querySelector<HTMLElement>('.hall-floor')));
  };
  /** `quiet` where it is beside the way: under a right answer it is the way on, and is seen to be a button. */
  const Line = ({ children, step, label, quiet = false, end = null }: { children: ComponentChildren; step: string; label: string; quiet?: boolean; end?: string | null }) => (
    <div class="hall-on-page">
      <p>{children}</p>
      <button type="button" class={`mg-control mg-button${quiet ? ' quiet' : ''}`} onClick={() => show(step)}>
        {label}
      </button>
      {end && <p class="hall-end">{end}</p>}
    </div>
  );
  const lessonWhere = (field: 'lesson' | 'file', id: string) => {
    const stands = now();
    const one = stands?.lessons.find((each) => each.part === places.part.id && each[field] === id);
    return stands && one ? { stands, one } : null;
  };

  return {
    Panel: () => (
      <HallPanel
        app={app}
        chosen={chosen}
        shifts={shifts}
        now={now}
        measuring={measuring}
        picked={picked}
        keyed={(transport) => {
          // Let go of only where it is the hall's: a cell gone into has it by then.
          if (transport) bench.keyed = transport;
          else if (bench.keyed === shifts.player) bench.keyed = null;
        }}
        open={see ? null : (lesson) => open(lesson.part, lesson.lesson)}
        file={see ? null : () => app.openView(FILE_PANEL.id)}
        apart={see ? null : () => apart(HALL_PANEL.id)}
      />
    ),
    File: () => <FilePanel chosen={chosen} hall={see ? null : () => app.openView(HALL_PANEL.id)} undo={undo} />,
    entered() {
      const { projects } = places.workspace;
      if (!chosen.made && now()?.lessons.some((one) => projects.some(({ parts }) => parts.some(({ id }) => id === one.part)))) app.openView(HALL_PANEL.id);
    },
    Under({ lesson }) {
      useHeard(shifts.listen);
      const found = lessonWhere('lesson', lesson);
      if (!found) return null;
      return (
        <Line step={found.one.step} label="Show in the hall" quiet>
          {underTitle(found.stands, found.one.step)}
        </Line>
      );
    },
    After({ file }) {
      useHeard(shifts.listen);
      const found = lessonWhere('file', file);
      const said = found && placedSaid(found.stands, found.one);
      if (!said) return null;
      return (
        <Line step={found.one.step} label="See the new shift" end={endSaid(found.stands)}>
          {said.says}
          {said.by && <span class="hall-by"> {said.by}</span>}
        </Line>
      );
    },
  };
}
