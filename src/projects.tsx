// The projects of the workspace that is open, as a tree: each project with its folders, and in them the components everything in
// the editor shows. It is the kit's outline; this says what its lines are and what is done as one is pressed, moved or asked of.

import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { OutlineNode, OutlineSource } from '../../moonglass/src/core/outline.ts';
import { Outline, useHeard } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import type { Places } from './places.ts';
import { treeIn } from './places.ts';
import type { Tree } from './tree.ts';

/** A line of the tree: a project (`p:…`), or a component of one (`c:project:component`). */
export const lineOf = (project: string, component?: string): string => (component === undefined ? `p:${project}` : `c:${project}:${component}`);
export const ofLine = (line: string): { project: string; component: string | null } => {
  const [, project = '', component = null] = line.split(':');
  return { project, component };
};

const OPEN = 'moonforge.unfolded';
const SIGNS: Readonly<Record<string, string>> = {
  folder: 'M2 4.5h4l1.5 1.5H14v7H2z',
  lesson: 'M3.5 3h9M3.5 6.5h9M3.5 10h6',
  assembly: 'M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5',
  shader: 'M8 2.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11M8 2.5v11',
  recipe: 'M2.5 4h6M11.5 4h2M2.5 8h2M7.5 8h6M2.5 12h7M12.5 12h1M10 2.5v3M6 6.5v3M11 10.5v3',
  simulation: 'M5 3.5l7 4.5l-7 4.5z',
  conversation: 'M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z',
  project: 'M2.5 2.5h11v11h-11zM2.5 6h11',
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
}

export function Projects({ app, places, bench, kept, onOpen }: ProjectsProps) {
  useHeard(places.listen);
  useHeard(bench.listen);
  const here = places.project.id;
  // Which branches are open is kept; a first look has the project one is in open, and the folder of what is open in it.
  const [unfolded, setUnfolded] = useState<readonly string[]>(() => {
    try {
      const was = JSON.parse(kept.read(OPEN) ?? '') as unknown;
      if (Array.isArray(was)) return was.filter((one): one is string => typeof one === 'string');
    } catch {
      /* none kept yet */
    }
    return [lineOf(here), lineOf(here, bench.tree.get(bench.chosen)?.in ?? '')];
  });
  const unfold = (next: readonly string[]) => {
    setUnfolded(next);
    kept.write(OPEN, JSON.stringify(next));
  };
  const turn = (line: string, on = !unfolded.includes(line)) => unfold(on ? [...new Set([...unfolded, line])] : unfolded.filter((one) => one !== line));

  // The project somebody goes to is open in the tree, however it was gone to. One that is only open now because the one before it was
  // deleted is left as it was.
  const was = useRef({ here, workspace: places.workspace.id });
  useEffect(() => {
    const before = was.current;
    const left = before.workspace === places.workspace.id && !places.workspace.projects.some((one) => one.id === before.here);
    if (before.here !== here && !left) turn(lineOf(here), true);
    was.current = { here, workspace: places.workspace.id };
  }, [here]);

  const source = useMemo((): OutlineSource => {
    const lines = (project: string, tree: Tree, from: string | null): OutlineNode[] =>
      tree.children(from).map((one) => ({ id: lineOf(project, one.id), name: one.name, kind: one.kind, ...(one.kind === 'folder' ? { children: lines(project, tree, one.id) } : {}) }));
    return {
      nodes: () =>
        places.workspace.projects.map(({ id, name, ...rest }) => ({ id: lineOf(id), name, kind: 'project', strong: id === places.project.id, children: lines(id, id === places.project.id ? bench.tree : treeIn(kept, { id, name, ...rest }), null) })),
      listen: (heard) => {
        const all = [places.listen(heard), bench.listen(heard)];
        return () => all.forEach((one) => one());
      },
      move: (line, parent, index) => {
        const [from, into] = [ofLine(line), parent === null ? null : ofLine(parent)];
        if (from.component === null) return 'Projects stand in the order they were made.';
        if (!into || into.project !== from.project) return 'A component stays in its own project.';
        if (from.project !== places.project.id) return 'Open that project first.';
        return bench.tree.move(from.component, into.component, index);
      },
    };
  }, []);

  return (
    <div class="mf-projects">
      <div class="mf-projects-head">
        <span>{places.workspace.name}</span>
        <button
          type="button"
          class="mg-control mg-button quiet"
          aria-haspopup="menu"
          onClick={(event) => {
            const { left, bottom } = event.currentTarget.getBoundingClientRect();
            app.menus.show('new', { x: left, y: bottom + 2 }, null, event.currentTarget.matches(':focus-visible'), { from: event.currentTarget });
          }}
        >
          New
        </button>
      </div>
      <Outline
        source={source}
        label="Projects"
        show={{ tools: false, pinned: false, recents: false }}
        fold="chevron"
        guides
        icon={sign}
        expanded={unfolded}
        onExpanded={unfold}
        current={bench.chosen === null ? lineOf(here) : lineOf(here, bench.chosen)}
        currentFill
        cursorMark="focus"
        lineMenu={(node) => (node.kind === 'project' ? 'project' : 'component')}
        onRefused={(why) => void app.toasts.add(why, { kind: 'error' })}
        onOpen={(node) => {
          const { project, component } = ofLine(node.id);
          if (component === null) {
            if (project === here) return turn(node.id);
            turn(node.id, true);
            places.go(places.workspace.id, project);
          } else if (node.kind === 'folder') turn(node.id);
          else onOpen(project, component);
        }}
      />
    </div>
  );
}
