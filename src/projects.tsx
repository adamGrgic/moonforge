// The workspaces as a tree: in each its projects, in a project its folders, and in them the components everything in
// the editor shows. It is the kit's outline; this says what its lines are and what is done as one is pressed, moved or asked of.

import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { OutlineNode, OutlineSource } from '../../moonglass/src/core/outline.ts';
import { Glyph, Outline, tooltip, useHeard } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import type { Places } from './places.ts';
import { treeIn } from './places.ts';
import { outputsOf } from './artifacts.ts';
import type { Component, Tree } from './tree.ts';
import { isCode } from './tree.ts';

/** A line of the tree: a workspace (`w:…`), a project (`p:…`), a component of one (`c:project:component`), or an output of that (`c:project:component:what`). */
export const lineOf = (project: string, component?: string): string => (component === undefined ? `p:${project}` : `c:${project}:${component}`);
export const workspaceLine = (workspace: string): string => `w:${workspace}`;
/** The workspace a line is, and null where it is something in one. */
export const workspaceOf = (line: string | null): string | null => (line?.startsWith('w:') ? line.slice(2) : null);
export const ofLine = (line: string): { project: string; component: string | null; output: string | null } => {
  const [, project = '', component = null, output = null] = line.split(':');
  return { project, component, output };
};

const OPEN = 'moonforge.unfolded';
/** Among the branches that are open: that they were kept since rocketfactory has a workspace of its own. */
const WITH_WORKSPACES = 'workspaces apart';
export const SIGNS: Readonly<Record<string, string>> = {
  folder: 'M2 4.5h4l1.5 1.5H14v7H2z',
  lesson: 'M3.5 3h9M3.5 6.5h9M3.5 10h6',
  // Bound at its edge, with words on its page.
  notebook: 'M4.5 2.5h9v11h-9zM2.5 5h3.5M2.5 8h3.5M2.5 11h3.5M8 6h3M8 9h3',
  assembly: 'M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5',
  shader: 'M8 2.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11M8 2.5v11',
  recipe: 'M2.5 4h6M11.5 4h2M2.5 8h2M7.5 8h6M2.5 12h7M12.5 12h1M10 2.5v3M6 6.5v3M11 10.5v3',
  // A prompt, and what is written after it.
  program: 'M2 3h12v10h-12zM4.5 6l2 2-2 2M8.5 10h3',
  simulation: 'M5 3.5l7 4.5l-7 4.5z',
  picture: 'M2.5 3h11v10h-11zM2.5 11l3.5-3.5 2.5 2.5 1.5-1.5 3.5 3.5M10.5 5.8h.1',
  table: 'M2.5 3h11v10h-11zM2.5 6.3h11M2.5 9.7h11M6.5 3v10',
  chart: 'M2.5 2.5v11h11M4.5 10.5l3-4 2.5 2 3-4.5',
  page: 'M5 3.5l7 4.5l-7 4.5z',
  conversation: 'M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z',
  project: 'M2.5 2.5h11v11h-11zM2.5 6h11',
  workspace: 'M2.5 5.5h8v8h-8zM5.5 5.5v-3h8v8h-3',
};
const sign = (node: OutlineNode): ComponentChildren => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <path d={SIGNS[node.kind ?? ''] ?? ''} />
  </svg>
);

export interface ProjectsProps {
  app: MoonGlass;
  places: Places;
  bench: Bench;
  kept: Kept;
  /** Opens a component, in the project it is of. */
  onOpen: (project: string, component: string) => void;
  /** Shows an output of a file, or one that was kept. */
  onSee: (project: string, artifact: string) => void;
}

/** The project the tree was last drawn with. Kept apart from the tree, which is made anew where the widgets round it come and go. */
let last: { here: string; workspace: string } | null = null;

export function Projects({ app, places, bench, kept, onOpen, onSee }: ProjectsProps) {
  useHeard(places.listen);
  useHeard(bench.listen);
  const here = places.project.id;
  // Which branches are open is kept; a first look has the project one is in open, and the folder of what is open in it.
  const [unfolded, setUnfolded] = useState<readonly string[]>(() => {
    try {
      const was = JSON.parse(kept.read(OPEN) ?? '') as unknown;
      if (Array.isArray(was)) {
        const open = was.filter((one): one is string => typeof one === 'string');
        return open.includes(WITH_WORKSPACES) ? open : [...new Set([...open, WITH_WORKSPACES, ...places.workspaces.map((one) => workspaceLine(one.id))])];
      }
    } catch {
      /* none kept yet */
    }
    return [WITH_WORKSPACES, workspaceLine(places.workspace.id), lineOf(here), lineOf(here, bench.tree.get(bench.chosen)?.in ?? '')];
  });
  const unfold = (next: readonly string[]) => {
    setUnfolded(next);
    kept.write(OPEN, JSON.stringify(next));
  };
  const open = (...lines: string[]) => unfold([...new Set([...unfolded, ...lines])]);
  const turn = (line: string) => (unfolded.includes(line) ? unfold(unfolded.filter((one) => one !== line)) : open(line));

  // The project somebody goes to is open in the tree, however it was gone to. One that is only open now because the one before it was
  // deleted is left as it was.
  useEffect(() => {
    const before = last ?? { here, workspace: places.workspace.id };
    const left = before.workspace === places.workspace.id && !places.workspace.projects.some((one) => one.id === before.here);
    if (before.here !== here && !left) open(workspaceLine(places.workspace.id), lineOf(here));
    last = { here, workspace: places.workspace.id };
  }, [here]);

  const source = useMemo((): OutlineSource => {
    const line = (project: string, tree: Tree, one: Component): OutlineNode => ({ id: lineOf(project, one.id), name: one.name, kind: one.kind === 'artifact' ? (one.type ?? 'picture') : tree.isBook(one) ? 'notebook' : one.kind });
    // Under a file stand its outputs, as they are now, and what was kept of them.
    const lines = (project: string, tree: Tree, from: string | null): OutlineNode[] =>
      tree.shownIn(from).map((one) => {
        if (one.kind === 'folder') return { ...line(project, tree, one), children: lines(project, tree, one.id) };
        if (!isCode(one)) return line(project, tree, one);
        return { ...line(project, tree, one), children: [...outputsOf(one).map(({ id, name, type }) => ({ id: lineOf(project, id), name, kind: type, small: true })), ...tree.keptOf(one).map((each) => ({ ...line(project, tree, each), small: true }))] };
      });
    return {
      nodes: () =>
        places.workspaces.map((of) => ({ id: workspaceLine(of.id), name: of.name, kind: 'workspace', strong: of.id === places.workspace.id, children: of.projects.map(({ id, name, ...rest }) => ({ id: lineOf(id), name, kind: 'project', strong: id === places.project.id, children: lines(id, id === places.project.id ? bench.tree : treeIn(kept, { id, name, ...rest }), null) })) })),
      listen: (heard) => {
        const all = [places.listen(heard), bench.listen(heard)];
        return () => all.forEach((one) => one());
      },
      move: (line, parent, index) => {
        const [from, into] = [ofLine(line), parent === null ? null : ofLine(parent)];
        if (from.component === null) return 'Workspaces and projects stand in the order they were made.';
        if (!into || into.project !== from.project) return 'A component stays in its own project.';
        if (from.project !== places.project.id) return 'Open that project first.';
        if (from.output) return 'An output stays with its file. Keep it, and it is a thing of its own.';
        if (into.output || isCode(bench.tree.get(into.component))) return 'Only a folder holds other things.';
        // The place is counted among the lines that are seen, and some that stand there are listed under their files.
        const { tree } = bench;
        const seen = tree.shownIn(into.component).filter((one) => one.id !== from.component);
        const among = tree.children(into.component).filter((one) => one.id !== from.component);
        return tree.move(from.component, into.component, seen[index] ? among.indexOf(seen[index]) : among.length);
      },
    };
  }, []);

  /** Opens a menu under the button that was pressed. */
  const under = (event: { currentTarget: HTMLElement }, menu: string) => {
    const { left, bottom } = event.currentTarget.getBoundingClientRect();
    app.menus.show(menu, { x: left, y: bottom + 2 }, null, event.currentTarget.matches(':focus-visible'), { from: event.currentTarget });
  };
  return (
    <div class="mf-projects">
      <Outline
        source={source}
        label="Projects"
        show={{ tools: false, pinned: false, recents: false }}
        fold="chevron"
        guides
        icon={sign}
        expanded={unfolded}
        onExpanded={unfold}
        current={bench.chosen === null ? lineOf(here) : lineOf(here, bench.chosenOutput ?? bench.chosen)}
        currentFill
        cursorMark="focus"
        endOf={(node) =>
          workspaceOf(node.id) === places.workspace.id && (
            <button type="button" class="mg-control mg-button quiet mf-projects-new" aria-haspopup="menu" aria-label="New" {...tooltip('New')} onClick={(event) => under(event, 'new')} onKeyDown={(event) => event.stopPropagation()}>
              <Glyph name="plus" />
            </button>
          )
        }
        lineMenu={(node) => (node.kind === 'project' || node.kind === 'workspace' ? node.kind : ofLine(node.id).output ? null : 'component')}
        onRefused={(why) => void app.toasts.add(why, { kind: 'error' })}
        onOpen={(node) => {
          const { project, component, output } = ofLine(node.id);
          if (node.kind === 'workspace') return turn(node.id);
          if (component === null) {
            if (project === here) return turn(node.id);
            places.goTo(project);
            // It was gone to from here, so this is still what is looked at.
            app.openView('projects');
          } else if (output) onSee(project, `${component}:${output}`);
          else if (node.kind === 'folder') turn(node.id);
          else onOpen(project, component);
        }}
      />
    </div>
  );
}
