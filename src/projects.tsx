// The projects of the workspace that is open, as a tree: in each its parts, in a part its folders, and in them the components
// everything in the editor shows. Which workspace is open is said at the top left, and nothing pressed here changes it. It is the kit's outline; this says what its lines are and what is done as one is pressed, moved or asked of.

import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { OutlineNode, OutlineSource } from '../../moonglass/src/core/outline.ts';
import { Outline, useHeard } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import type { Places } from './places.ts';
import { treeIn } from './places.ts';
import { outputsOf } from './artifacts.ts';
import type { Component, Tree } from './tree.ts';
import { isCode } from './tree.ts';
import { moveIn } from './changing.ts';

/**
 * A line of the tree: a project (`w:…`), a part of one (`p:…`), a component of that (`c:part:component`), or an output of it
 * (`c:part:component:what`). The letters are from when a project was called a workspace, and a part a project: which lines are
 * open is kept by them.
 */
export const lineOf = (part: string, component?: string): string => (component === undefined ? `p:${part}` : `c:${part}:${component}`);
export const projectLine = (project: string): string => `w:${project}`;
/** The project a line is, and null where it is something in one. */
export const projectOf = (line: string | null): string | null => (line?.startsWith('w:') ? line.slice(2) : null);
export const ofLine = (line: string): { part: string; component: string | null; output: string | null } => {
  const [, part = '', component = null, output = null] = line.split(':');
  return { part, component, output };
};

const OPEN = 'moonforge.unfolded';
/** Among the branches that are open: that they were kept since rocketfactory is a project of its own. */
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
  part: 'M2.5 2.5h11v11h-11zM2.5 6h11',
  project: 'M2.5 5.5h8v8h-8zM5.5 5.5v-3h8v8h-3',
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
  /** Opens a component, in the part it is of. */
  onOpen: (part: string, component: string) => void;
  /** Shows an output of a file, or one that was kept. */
  onSee: (part: string, artifact: string) => void;
  /** Told which lines are chosen together, in the order they are drawn, where several may be. */
  onChosen?: (lines: readonly string[]) => void;
}

/** Whether several lines may be chosen together and moved as one, by moonglass's Outline option `several` (0.271.0): it tells the app
 *  the lines chosen by `onChosen` and moves them by the source's `moveSeveral` with their ids in the order drawn. Off, one line is
 *  moved at a time, as before; nothing else here changes with it. */
export const SEVERAL = true;

/** What a line that ships says of itself: new since it was last taken, changed both by the person and by a newer version, or no longer
 *  shipped (updates.ts). */
const TAGS: Readonly<Record<string, [string, string]>> = { new: ['new', 'New since you last took it'], update: ['update', 'An update is here, and you changed it too'], gone: ['no longer shipped', 'No longer shipped; what you changed is kept'] };
const tagged = (mark: string | null): Partial<OutlineNode> => (mark && TAGS[mark] ? { tag: TAGS[mark]![0], note: TAGS[mark]![1] } : {});

/** The part the tree was last drawn with. Kept apart from the tree, which is made anew where the widgets round it come and go. */
let last: { here: string; project: string } | null = null;

export function Projects({ app, places, bench, kept, onOpen, onSee, onChosen }: ProjectsProps) {
  useHeard(places.listen);
  useHeard(bench.listen);
  const here = places.part.id;
  // Which branches are open is kept; a first look has the project and the part one is in open, and the folder of what is open in it.
  const [unfolded, setUnfolded] = useState<readonly string[]>(() => {
    try {
      const was = JSON.parse(kept.read(OPEN) ?? '') as unknown;
      if (Array.isArray(was)) {
        const open = was.filter((one): one is string => typeof one === 'string');
        return open.includes(WITH_WORKSPACES) ? open : [...new Set([...open, WITH_WORKSPACES, ...places.projects.map((one) => projectLine(one.id))])];
      }
    } catch {
      /* none kept yet */
    }
    return [WITH_WORKSPACES, projectLine(places.project.id), lineOf(here), lineOf(here, bench.tree.get(bench.chosen)?.in ?? '')];
  });
  const unfold = (next: readonly string[]) => {
    setUnfolded(next);
    kept.write(OPEN, JSON.stringify(next));
  };
  const open = (...lines: string[]) => unfold([...new Set([...unfolded, ...lines])]);
  const turn = (line: string) => (unfolded.includes(line) ? unfold(unfolded.filter((one) => one !== line)) : open(line));

  // The part somebody goes to is open in the tree, however it was gone to. One that is only open now because the one before it was
  // deleted is left as it was.
  useEffect(() => {
    const before = last ?? { here, project: places.project.id };
    const left = before.project === places.project.id ? !places.project.parts.some((one) => one.id === before.here) : !places.projects.some((one) => one.id === before.project);
    if (before.here !== here && !left) open(projectLine(places.project.id), lineOf(here));
    last = { here, project: places.project.id };
  }, [here]);

  const source = useMemo((): OutlineSource => {
    const line = (part: string, tree: Tree, one: Component): OutlineNode => ({ id: lineOf(part, one.id), name: one.name, kind: one.kind === 'artifact' ? (one.type ?? 'picture') : tree.isBook(one) ? 'notebook' : one.kind, ...tagged(tree.markOf(one)) });
    // Under a file stand its outputs, as they are now, and what was kept of them.
    const lines = (part: string, tree: Tree, from: string | null): OutlineNode[] =>
      tree.shownIn(from).map((one) => {
        if (one.kind === 'folder') return { ...line(part, tree, one), children: lines(part, tree, one.id) };
        if (!isCode(one)) return line(part, tree, one);
        return { ...line(part, tree, one), children: [...outputsOf(one).map(({ id, name, type }) => ({ id: lineOf(part, id), name, kind: type, small: true })), ...tree.keptOf(one).map((each) => ({ ...line(part, tree, each), small: true }))] };
      });
    return {
      nodes: () =>
        places.projects.map((of) => ({ id: projectLine(of.id), name: of.name, kind: 'project', strong: of.id === places.project.id, ...tagged(places.markOf('project', of.id)), children: of.parts.map(({ id, name, ...rest }) => ({ id: lineOf(id), name, kind: 'part', strong: id === places.part.id, ...tagged(places.markOf('part', id)), children: lines(id, id === places.part.id ? bench.tree : treeIn(kept, { id, name, ...rest }), null) })) })),
      listen: (heard) => {
        const all = [places.listen(heard), bench.listen(heard)];
        return () => all.forEach((one) => one());
      },
      // Several lines chosen together come to the kit's `moveSeveral`, in the order they are drawn, its place counted as `move`'s is.
      moveSeveral(ids: readonly string[], parent: string | null, index: number) {
        return this.move(ids, parent, index);
      },
      move: (lines: string | readonly string[], parent: string | null, index: number) => {
        const all = (typeof lines === 'string' ? [lines] : lines).map(ofLine);
        const into = parent === null ? null : ofLine(parent);
        const [from] = all;
        if (!from || all.some((one) => one.component === null)) return 'Projects and their parts stand in the order they were made.';
        if (!into || all.some((one) => into.part !== one.part)) return 'A component stays in its own part.';
        if (from.part !== places.part.id) return 'Open that part first.';
        if (all.some((one) => one.output)) return 'An output stays with its file. Keep it, and it is a thing of its own.';
        if (into.output || isCode(bench.tree.get(into.component))) return 'Only a folder holds other things.';
        // The place is counted among the lines that are seen, and some that stand there are listed under their files.
        const { tree } = bench;
        const ids = all.map((one) => one.component!);
        const seen = tree.shownIn(into.component).filter((one) => !ids.includes(one.id));
        const among = tree.children(into.component).filter((one) => !ids.includes(one.id));
        const back = moveIn(() => tree, places.part, ids, places.part, into.component, (seen[index] ? among.indexOf(seen[index]) : among.length) + 1);
        return typeof back === 'string' ? back : undefined;
      },
    };
  }, []);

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
        tagInk="accent"
        cursorMark="focus"
        lineMenu={(node) => (node.kind === 'project' || node.kind === 'part' ? node.kind : ofLine(node.id).output ? null : 'component')}
        onRefused={(why) => void app.toasts.add(why, { kind: 'error' })}
        {...((SEVERAL ? { several: true, onChosen: (ids: readonly string[]) => onChosen?.(ids) } : {}) as object)}
        onOpen={(node) => {
          const { part, component, output } = ofLine(node.id);
          if (node.kind === 'project') return turn(node.id);
          if (component === null) {
            if (part === here) return turn(node.id);
            places.goTo(part);
            // It was gone to from here, so this is still what is looked at.
            app.openView('projects');
          } else if (output) onSee(part, `${component}:${output}`);
          else if (node.kind === 'folder') turn(node.id);
          else onOpen(part, component);
        }}
      />
    </div>
  );
}
