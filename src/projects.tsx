// The projects of the workspace that is open, as a tree: in each its parts, in a part its folders, and in them the components
// everything in the editor shows. Which workspace is open is said at the top left, and nothing pressed here changes it. It is the kit's outline; this says what its lines are and what is done as one is pressed, moved or asked of.

import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { OutlineNode, OutlineSource } from '../../moonglass/src/core/outline.ts';
import { growIn, Outline, shrinkThen, tooltip, useHeard } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import type { Part, Places } from './places.ts';
import { keptIn, treeIn } from './places.ts';
import { BEFORE, cellsOf, doneBefore, foldOf, isBeforeLine } from './before.ts';
import { DONE, doneIn, RIGHT, rightIn } from './progress.ts';
import { judgedOf } from './steps.ts';
import { UNDO_MS } from './notices.ts';
import { dropIn, lineOf, ofLine, projectLine, projectOf } from './dropping.ts';
import { projectNodes } from './projectlines.ts';
import type { Level, Progress, Section, Stand } from './page.ts';
import { atLevel, bareBelow, cellStands, indexed, sectionFor, sectionOf, sectionsOf, withSections } from './page.ts';
import { piecesOf } from './notebook.ts';
import { isCode } from './tree.ts';
import type { Code } from './tree.ts';

export { lineOf, ofLine, projectLine, projectOf } from './dropping.ts';

const OPEN = 'moonforge.unfolded';
/** The lesson whose folders were last unfolded as it was opened. */
const OPENED = 'moonforge.unfolded.for';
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
  // A heading of the page, as a wiki's side tree draws one.
  section: 'M5 8h6',
  // What is kept from before: a box with its lid.
  before: 'M2.5 3.5h11v3h-11zM3.5 6.5v6.5h9v-6.5M6.5 9h3',
  // An example: a program's sign, smaller and open, drawn faint, since nothing in it is judged.
  example: 'M6.5 5.5l4 2.5l-4 2.5z',
};
// A text cell's line has no sign of its own: its branch runs on from the rail to its dot (the page's stylesheet takes the room away).
const sign = (node: OutlineNode): ComponentChildren => node.kind === 'section' ? <span class="mf-bare" /> : (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" opacity={node.kind === 'example' ? 0.55 : undefined}>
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
  /** Adds a project to the workspace, from the button beside the search (the command `project.new`). */
  onAdd?: () => void;
  /** On the page: the open lesson's sections, drawn under its line, and what a press on one does. */
  sections?: {
    of: () => { lesson: string | null; under: readonly string[]; all: readonly Section[] };
    onSection: (at: number) => void;
    /** The level the tree is at, as one page's index: every project, or the open one's own lines; going up and down a level. */
    level: () => Level;
    up: () => void;
    down: (project: string) => void;
    /** The section being read, by its number among the lesson's; told as it changes. */
    reading: () => number | null;
    /** The lessons done and the one open, for each line's mark. */
    progress: () => Progress;
    listen: (heard: () => void) => () => void;
  };
}

/** The Outline's label, by which the command `projects.search` finds its search box. */
export const LABEL = 'Projects';
/** The keys said in the search box and beside Add project; main.tsx binds them. */
export const SEARCH_KEYS = 'Alt+Shift+K';
export const ADD_KEYS = 'Alt+Shift+N';

/** Whether several lines may be chosen together and moved as one, by moonglass's Outline option `several` (0.271.0): it tells the app
 *  the lines chosen by `onChosen` and moves them by the source's `moveSeveral` with their ids in the order drawn. Off, one line is
 *  moved at a time, as before; nothing else here changes with it. */
export const SEVERAL = true;

/** The part the tree was last drawn with. Kept apart from the tree, which is made anew where the widgets round it come and go. */
let last: { here: string; project: string } | null = null;

export function Projects({ app, places, bench, kept, onOpen, onSee, onChosen, onAdd, sections }: ProjectsProps) {
  useHeard(places.listen);
  useHeard(bench.listen);
  useHeard(sections ? sections.listen : () => () => {});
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
  // A branch folded has its lines shrink away first, and one unfolded has its lines grow in (the kit's fold motion), so nothing under
  // them jumps. The folds are this panel's, so it moves them itself, on the outline's tree.
  const box = useRef<HTMLDivElement>(null);
  const tree = (): Element | null => box.current?.querySelector('.mg-outline-tree') ?? null;
  const growing = useRef<string[]>([]);
  // The lesson that is open is always seen: where it is among those kept from before, their line is open for as long as it is, over the
  // person's own unfolding, which is kept as they left it.
  const holds = foldOf(bench.tree, here, bench.lesson, doneIn(kept.read(DONE)));
  const expanded = holds && !unfolded.includes(holds) ? [...unfolded, holds] : unfolded;
  const unfold = (asked: readonly string[]) => {
    const next = !holds ? asked : unfolded.includes(holds) ? [...new Set([...asked, holds])] : asked.filter((one) => one !== holds);
    const was = new Set(unfolded);
    const folding = [...was].filter((one) => !next.includes(one));
    // What this press changed is put on the branches open when it lands, not on those open when it was pressed: a second press made
    // while the first one's lines shrink keeps its own change.
    const added = next.filter((one) => !was.has(one));
    const commit = () => {
      growing.current = added;
      setUnfolded((now) => {
        const after = [...new Set([...now.filter((one) => !folding.includes(one)), ...added])];
        kept.write(OPEN, JSON.stringify(after));
        return after;
      });
    };
    shrinkThen(tree(), folding, commit);
  };
  useLayoutEffect(() => {
    if (!growing.current.length) return;
    growIn(tree(), growing.current);
    growing.current = [];
  });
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

  // On the page a lesson is unfolded as it is opened, and the folders round it, once: that is kept as the person's own unfolding, and
  // after it their folds rule, so an ancestor of the open lesson may be folded and stays folded, through a scroll and a reload. Which
  // lesson was last unfolded so is kept, so that a reload does not unfold it again. Going to another lesson folds nothing.
  const opening = sections?.of().under ?? [];
  const openedLesson = sections?.of().lesson ?? null;
  useEffect(() => {
    if (!openedLesson || kept.read(OPENED) === openedLesson) return;
    kept.write(OPENED, openedLesson);
    if (opening.some((one) => !unfolded.includes(one))) open(...opening);
  }, [openedLesson]);

  // While something is typed in its search, the index shows every name whole, numbers and all, so a line is found by its number and
  // what was found is marked where it is; otherwise only the project's own parts and lessons are numbered (`shownName`).
  const searching = useRef(false);
  const retold = useRef(new Set<() => void>());
  const typed = (event: Event) => {
    const box = event.target as HTMLInputElement | null;
    if (!box || box.tagName !== 'INPUT' || !box.closest('.mg-outline')) return;
    const now = box.value.trim() !== '';
    if (now === searching.current) return;
    searching.current = now;
    retold.current.forEach((one) => one());
  };

  // An old lesson says its language, and so does the one that took its place, only while both have a line: the lines are read again as
  // a line of those kept from before is opened or folded. A search finds what is in one that is folded, so then each says it.
  const openBefore = useRef<ReadonlySet<string>>(new Set());
  openBefore.current = new Set(expanded.filter(isBeforeLine));
  const openNow = [...openBefore.current].sort().join(' ');
  useEffect(() => retold.current.forEach((one) => one()), [openNow]);

  /** Each lesson as last read, by its line, with what it was read from. */
  const lessonsRead = useRef(new Map<string, { key: string; plan: Section[]; judged: Map<number, string> }>());
  /** The lines last drawn, for the row a lesson is drawn as, and for the place something is dropped at. */
  const drawnLines = useRef<readonly OutlineNode[]>([]);
  const source = useMemo((): OutlineSource => {
    // A drop into a folder or a part moves the things there; one between the parts of a project makes each a part of it. Where
    // something left its part, it is said, with Undo, which puts back all of it at once. One line and several are moved alike.
    const moved = (lines: readonly string[], above: string | null, index: number): string | undefined => {
      if (lines.some((one) => sectionOf(one) !== null)) return 'A section moves with its lesson.';
      // The index at the level of a project draws no line above its parts: what is dropped between them is dropped in the project.
      const parent = above ?? (sections?.level() === 'project' ? projectLine(places.project.id) : null);
      const treeOf = (part: Part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part));
      const came = dropIn(places, treeOf, lines, parent, index, drawnLines.current);
      if (typeof came === 'string') return came;
      bench.tell();
      if (came.says) app.toasts.add(came.says, { ms: UNDO_MS, action: { label: 'Undo', run: () => (came.back(), bench.tell()) } });
      return undefined;
    };
    // The part that is open is drawn as it is now, any other as it is kept.
    return {
      nodes: () => {
        const all = projectNodes(places, (part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part)), { done: doneIn(kept.read(DONE)), open: (line) => searching.current || openBefore.current.has(line) });
        const of = sections?.of();
        if (!sections || !of) return (drawnLines.current = all);
        // The plan of every other lesson of the open project, from its own words and files, as the open one's is read; and how each of
        // a lesson's cells stands (`cellStands`): its steps right or not as kept with its part, the rest by them and the lesson.
        const progress = sections.progress();
        const others = new Map<string, ReturnType<typeof sectionsOf>>();
        const stands = new Map<string, readonly (Stand | null)[]>();
        const hows = new Map<string, string>();
        for (const part of places.project.parts) {
          const tree = part.id === places.part.id ? bench.tree : treeIn(kept, part);
          const right = rightIn(keptIn(kept, part.id).read(RIGHT));
          for (const one of tree.listed().filter((each) => each.kind === 'lesson')) {
            const files = tree.children(one.in).filter(isCode).map((each) => ({ id: each.id, kind: each.kind as Code, name: each.name, text: tree.words(each.id) }));
            const line = lineOf(part.id, one.id);
            // A lesson is read again only where its words or its files changed: a draw (as the section being read moves) reuses it.
            const words = tree.words(one.id);
            const key = JSON.stringify([words, files]);
            let read = lessonsRead.current.get(line);
            if (read?.key !== key) {
              const pieces = piecesOf(words, files);
              const judged = new Map(judgedOf(pieces, (file) => { const it = tree.get(file); return it?.lab ? tree.labOf(it) : null; }, tree.labOf(one)).map((step) => [step.at, step.file]));
              read = { key, plan: sectionsOf(pieces, tree.isExample), judged };
              lessonsRead.current.set(line, read);
            }
            const { plan, judged } = read;
            others.set(line, plan);
            const before = doneBefore(tree, part.id, one, [...judged.values()], progress.done);
            if (before) hows.set(line, before.how);
            stands.set(line, cellStands(cellsOf(plan, judged, right, before), progress.done.has(line), line === of.lesson ? progress.reading : null));
          }
        }
        const level = sections.level();
        const lines = atLevel(indexed(withSections(all, of.lesson, of.all, (file) => lineOf(places.part.id, file), others), { ...progress, cells: (line) => stands.get(line) ?? null, how: (line) => hows.get(line) ?? null }), level, projectLine(places.project.id));
        drawnLines.current = level === 'project' && !searching.current ? bareBelow(lines) : lines;
        return drawnLines.current;
      },
      listen: (heard) => {
        retold.current.add(heard);
        const all = [places.listen(heard), bench.listen(heard), ...(sections ? [sections.listen(heard)] : []), () => void retold.current.delete(heard)];
        return () => all.forEach((one) => one());
      },
      move: (id: string, parent: string | null, index: number) => moved([id], parent, index),
      // Several lines chosen together come to the kit's `moveSeveral`, in the order they are drawn, its place counted as `move`'s is.
      moveSeveral: (ids: readonly string[], parent: string | null, index: number) => moved(ids, parent, index),
    };
  }, []);

  const level = sections?.level() ?? null;
  // The one line lit: the one pressed or reached by the keys; the section being read is told by its yellow dot alone, never by a ground.
  // What a press lights is bound to the lesson open once it has opened, so that a lesson gone to by a press keeps its pressed line lit, and
  // one gone to another way (Next lesson, the palette) lights its own row instead.
  const lit = useRef<{ line: string; lesson: string | null } | null>(null);
  const [, relit] = useState(0);
  const setLit = (line: string) => ((lit.current = { line, lesson: null }), relit((n) => n + 1));
  const openLesson = sections?.of().lesson ?? null;
  if (lit.current && lit.current.lesson === null) lit.current.lesson = openLesson;
  const shownLit = lit.current && lit.current.lesson === openLesson ? lit.current.line : null;
  /** The row a lesson is drawn as: its own line, or the folder or part line it is taken into (`opens`). */
  const lessonRow = (lesson: string | null): string | null => {
    if (!lesson) return null;
    const find = (all: readonly OutlineNode[]): string | null => {
      for (const one of all) {
        if (one.id === lesson || (one as { opens?: string }).opens === lesson) return one.id;
        const deeper = one.children ? find(one.children) : null;
        if (deeper) return deeper;
      }
      return null;
    };
    return find(drawnLines.current.length ? drawnLines.current : source.nodes());
  };
  const goUp = (event: KeyboardEvent) => {
    if (!sections || level !== 'project') return;
    const typing = (event.target as Element | null)?.closest('input, textarea, [contenteditable]');
    if ((event.key === 'Backspace' && !typing) || (event.key === 'ArrowUp' && event.altKey)) (event.preventDefault(), sections.up());
  };
  const litLine = sections ? (shownLit ?? lessonRow(openLesson) ?? lineOf(here)) : bench.chosen === null ? lineOf(here) : lineOf(here, bench.chosenOutput ?? bench.chosen);
  return (
    <div class="mf-projects" ref={box} onInput={typed} onKeyUp={typed} onKeyDown={goUp}>
      {/* On the page the index is headed by the level it is of, with a chevron up to the one above where there is one. */}
      {level && (
        <div class="mf-level">
          {level === 'project' ? (
            <button type="button" class="mf-level-up" aria-label={`Up to ${places.workspace.name}`} aria-keyshortcuts="Backspace Alt+ArrowUp" {...tooltip(`Up to ${places.workspace.name}`, 'Backspace')} onClick={() => sections!.up()}>
              <span class="mf-level-chevron" aria-hidden="true">‹</span>
              <span class="mf-level-name">{places.project.name}</span>
            </button>
          ) : (
            <span class="mf-level-name">{places.workspace.name}</span>
          )}
        </div>
      )}
      <Outline
        source={source}
        label={LABEL}
        show={{ tools: false, pinned: false, recents: false }}
        // Under the tab, which names the panel: a search that narrows the tree while it is typed in, and Add project beside it.
        // Searching changes nothing kept: the folders open stay as they were, and Esc or an empty box shows the tree as it was.
        head={{ search: { placeholder: level === 'project' ? `Search ${places.project.name}` : 'Search projects', keys: SEARCH_KEYS }, tools: onAdd ? [{ id: 'add-project', label: 'Add project', glyph: 'plus', keys: ADD_KEYS, run: onAdd }] : [] }}
        fold="chevron"
        guides
        icon={sign}
        expanded={expanded}
        onExpanded={unfold}
        current={litLine}
        // On the page the keyboard's line is the lit one, so that one line alone has a ground; moving it by the keys moves what is lit.
        {...(sections ? { cursor: litLine, onCursor: (id: string | null) => id && id !== litLine && setLit(id) } : {})}
        currentFill
        tagInk="accent"
        cursorMark="focus"
        lineMenu={(node) => (node.kind === 'section' || node.kind === BEFORE ? null : node.kind === 'project' || node.kind === 'part' ? node.kind : ofLine(node.id).output ? null : 'component')}
        onRefused={(why) => void app.toasts.add(why, { kind: 'error' })}
        {...((SEVERAL ? { several: true, onChosen: (ids: readonly string[]) => onChosen?.(ids) } : {}) as object)}
        onOpen={(node) => {
          const section = sectionOf(node.id);
          const of = sectionFor(node.id);
          // What is pressed is lit, in the lesson it opens or stands in.
          if (sections) setLit(node.id);
          if (node.kind === BEFORE) return turn(node.id);
          // A section of another lesson: that lesson is opened, and then gone to there.
          if (section !== null && of) {
            const { part, component } = ofLine(of);
            // The line a section is of is a lesson's, which names its component: one that names none has nothing to open.
            if (component === null) return;
            onOpen(part, component);
            return void requestAnimationFrame(() => requestAnimationFrame(() => sections?.onSection(section)));
          }
          if (section !== null) return sections?.onSection(section);
          // A folder or a part that is one lesson opens that lesson, at its top; its chevron alone unfolds its plan.
          const opens = (node as { opens?: string }).opens;
          if (sections && opens) {
            const { part, component } = ofLine(opens);
            return component ? onOpen(part, component) : undefined;
          }
          const { part, component, output } = ofLine(node.id);
          if (node.kind === 'project') return level === 'all' ? sections!.down(projectOf(node.id) ?? '') : turn(node.id);
          if (component === null) {
            // On the page a part's line is its fold, as a folder's is, wherever it is.
            if (part === here || sections) return turn(node.id);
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
