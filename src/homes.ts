// A panel closed and opened again stands where it stood. moonglass puts one back into its group, but a group goes with its last
// panel, and the panel then lands in whichever group is first. Here the group is put back too, on the side of what it stood
// beside in the layout where every panel has its place. Pure; it goes once moonglass does this itself (moonglass-270).

import type { Dock, DockNode, Split } from '../../moonglass/src/core/dock.ts';
import { group, groupOf, groups, split } from '../../moonglass/src/core/dock.ts';

const ids = (node: DockNode): string[] => groups(node).map((one) => one.id);

/** The splits round a group, the nearest first. */
function round(node: DockNode, id: string): Split[] {
  if (node.kind === 'group') return [];
  const within = ids(node.first).includes(id) ? node.first : ids(node.second).includes(id) ? node.second : null;
  return within ? [...round(within, id), node] : [];
}

/** The smallest part of the layout that holds all of these groups. */
function holding(node: DockNode, these: readonly string[]): DockNode {
  if (node.kind === 'group') return node;
  for (const side of [node.first, node.second]) if (these.every((one) => ids(side).includes(one))) return holding(side, these);
  return node;
}

const replaced = (node: DockNode, was: DockNode, next: DockNode): DockNode => (node === was ? next : node.kind === 'group' ? node : { ...node, first: replaced(node.first, was, next), second: replaced(node.second, was, next) });

/** The layout with a closed view open in its home group, that group put back where `places` has it if it has gone. As it was where nothing has to be put back. */
export function homed(now: Dock, view: string, home: string, places: Dock): Dock {
  const there = ids(now.root);
  const last = now.closed.find((one) => one.view === view)?.group;
  if (groupOf(now.root, view) || there.includes(home) || (last !== undefined && there.includes(last))) return now;
  for (const one of round(places.root, home)) {
    const first = ids(one.first).includes(home);
    const beside = ids(first ? one.second : one.first).filter((id) => there.includes(id));
    if (!beside.length) continue;
    const part = holding(now.root, beside);
    const own = group(home, [view]);
    const made = split(`home-${home}-${now.next}`, one.dir, one.sizing, first ? own : part, first ? part : own);
    return { ...now, root: replaced(now.root, part, made), closed: now.closed.filter((each) => each.view !== view), next: now.next + 1 };
  }
  return now;
}
