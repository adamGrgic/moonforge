// The lesson as one page, as a wiki's page is laid out: on the left the tree of projects with the open lesson's sections under its line,
// in the middle the notebook, and on the right what the piece in focus comes to (its registers, its picture, its output), all on one
// ground with no tab strips or rims between them. A choice in View; the layout of panels it came from stays one press away. Pure.

import type { Dock, Group } from '../../moonglass/src/core/dock.ts';
import { dock, group, groupOf, groups, open, split, swap, withStrip } from '../../moonglass/src/core/dock.ts';
import { homed } from './homes.ts';
import type { OutlineNode } from '../../moonglass/src/core/outline.ts';
import type { Piece, Ran } from './notebook.ts';
import { hasRunBar } from './notebook.ts';
import { ANSWER_AGAIN } from './steps.ts';
import type { Code } from './tree.ts';

/** Kept: `off` where the person chose the panels as they were, anything else the page. */
export const PAGE = 'moonforge.page';
export const isPage = (kept: string | null): boolean => kept !== 'off';

/** The page's own panel: the tree with the lesson's sections. The lesson's page, its notebook with the column beside it, is the
 *  notebook's panel, a tab among the page's tabs. */
export const PAGE_PANELS = [{ id: 'contents', title: 'Contents', home: 'contents' }] as const;

/** A group of the page: on the page's ground, and with no tab strip where it is `bare`. */
const flush = (id: string, tabs: string[]): Group => ({ ...group(id, tabs), ground: 'page' });

/** How the page lies to begin with: its tabs at the top of the window, the lesson's the first. Each tab has the tree at its left. */
export const pageDock = (): Dock => dock(flush('code', ['notebook']));

/** Where Ask stands on the page: a column of its own at the right of the tabs, with no tab strip, as it has a head of its own. */
export const pagePlaces = (): Dock => dock(split('whole', 'row', { secondPx: 380 }, flush('code', ['notebook']), { ...group('ask', ['ask']), strip: false }));

/** The group of the page's tabs: the one with the lesson or a blank tab in it, else the first that is not Ask. */
export const pagesOf = (state: Dock): Group | null => groups(state.root).find((one) => one.tabs.some((tab) => tab === 'notebook' || isBlank(tab))) ?? groups(state.root).find((one) => one.id !== 'ask') ?? null;

/** The page with a panel opened on it: Ask beside the tabs with no strip, any other a tab among the page's tabs. */
export function openOnPage(state: Dock, view: string): Dock {
  if (groupOf(state.root, view)) return state;
  if (view === 'ask') {
    const placed = homed(state, 'ask', 'ask', pagePlaces());
    const holder = groupOf(placed.root, 'ask');
    return holder ? withStrip(placed, holder.id, false) : open(placed, 'ask');
  }
  return open(state, view, pagesOf(state)?.id);
}

/** A tab of the page with nothing in it yet, by its number: a lesson opened while it is in front fills it. */
const BLANK = /^blank-(\d+)$/;
export const isBlank = (id: string | null | undefined): boolean => !!id && BLANK.test(id);
/** The next blank tab's id, after every one there is. */
export const nextBlank = (ids: readonly string[]): string => `blank-${Math.max(0, ...ids.map((one) => Number(BLANK.exec(one)?.[1] ?? 0))) + 1}`;
/** The blank tabs kept, read as they were written; none where nothing is. */
export const blanksIn = (kept: string | null): string[] => {
  try {
    const all = JSON.parse(kept ?? '[]') as unknown;
    return Array.isArray(all) ? all.filter((one): one is string => typeof one === 'string' && isBlank(one)) : [];
  } catch {
    return [];
  }
};

/** A tab of the page: the first, the notebook's own, or one opened since by its +. Each holds a lesson of its own, or none yet. */
export const isPageTab = (id: string | null | undefined): boolean => id === 'notebook' || isBlank(id);

/** What a tab of the page holds: a lesson, by its part and its id, its name for the tab's title, how far its page was scrolled and the
 *  cell in focus there, so that going back to the tab shows it as it was left. A tab with nothing in it yet has no entry. */
export interface Held {
  part: string;
  lesson: string;
  name: string;
  scroll: number;
  /** The cell by its mark (cells.ts), not its number, which is another's once a cell is put in above; a number where it was kept before. */
  cell: string | number | null;
}

/** The tabs' lessons kept, read as they were written: an entry that is not whole is left out. */
export function heldIn(kept: string | null): Record<string, Held> {
  try {
    const all = JSON.parse(kept ?? '{}') as unknown;
    if (!all || typeof all !== 'object' || Array.isArray(all)) return {};
    const out: Record<string, Held> = {};
    for (const [tab, one] of Object.entries(all as Record<string, Partial<Held>>)) {
      if (!isPageTab(tab) || !one || typeof one.part !== 'string' || typeof one.lesson !== 'string') continue;
      out[tab] = { part: one.part, lesson: one.lesson, name: typeof one.name === 'string' ? one.name : '', scroll: typeof one.scroll === 'number' ? one.scroll : 0, cell: typeof one.cell === 'string' || typeof one.cell === 'number' ? one.cell : null };
    }
    return out;
  } catch {
    return {};
  }
}

/** The tab other than `but` that holds a lesson already, where one does: a lesson is open in one tab at a time. */
export const holderOf = (held: Readonly<Record<string, Held>>, part: string, lesson: string, but: string | null = null): string | null =>
  Object.entries(held).find(([tab, one]) => tab !== but && one.part === part && one.lesson === lesson)?.[0] ?? null;

/** The page's tabs with `view` in the place of the blank one in front, where one is; as they were where none is. */
export function fillBlank(state: Dock, view: string): Dock {
  const front = groups(state.root).find((one) => isBlank(one.active));
  return front ? swap(state, front.active!, view) : state;
}

/** Whether a tab may be closed: any but the last of the page's tabs, which holds the lesson or a blank one. */
export function closable(state: Dock, view: string): boolean {
  const holder = groupOf(state.root, view);
  if (!holder) return true;
  const pages = holder.tabs.some((one) => one === 'notebook' || isBlank(one));
  return !pages || holder.tabs.length > 1;
}

/** What the column beside the lesson shows of a kind of piece, each a tab of it; the first is shown where nothing else was chosen. */
export type Beside = 'registers' | 'output' | 'picture' | 'canvas';
const BESIDE: Readonly<Record<Code, readonly Beside[]>> = { assembly: ['registers', 'output'], shader: ['picture'], recipe: ['canvas'], program: ['output'] };
export const NAMES: Readonly<Record<Beside, string>> = { registers: 'Registers and memory', output: 'Output', picture: 'Picture', canvas: 'Picture' };
export const besideOf = (kind: Code | null): readonly Beside[] => (kind ? BESIDE[kind] : []);
/** How the column lays out what a kind of piece comes to: as tabs, one in sight at a time, or stacked, each under its heading. */
export type Laid = 'tabs' | 'stacked';
const LAID: Readonly<Record<Code, Laid>> = { assembly: 'stacked', shader: 'tabs', recipe: 'tabs', program: 'tabs' };
export const laidOf = (kind: Code | null): Laid => (kind ? LAID[kind] : 'tabs');
/** The tab shown: the one chosen where the piece has it, else its first. */
export const shownOf = (kind: Code | null, chosen: Beside | null): Beside | null => {
  const all = besideOf(kind);
  return chosen && all.includes(chosen) ? chosen : (all[0] ?? null);
};
/** What Output says of a piece of assembly that was not stepped: to press ▶ only where its run bar is there to press. Where it
 *  cannot be run, Registers beside it says why, and that is not said twice. */
export const notStepped = (ran: Ran): string => (hasRunBar(ran) ? 'Press ▶ to run it.' : 'Nothing is run yet.');
/** The name on the button under a cell that runs as a whole, a shader's among them. */
export const RUN_BUTTON = 'Run';
/** What it says while a program that can be stopped runs: one that runs in the page. */
export const STOP_BUTTON = 'Stop';
/** What Picture says of a shader changed since it was drawn: the button under its cell is Run, and has no ▶. */
export const STALE_PICTURE = `Changed; press ${RUN_BUTTON} to draw it again.`;
/** A panel opened by its own key or command is, on the page, a tab of the column beside the lesson where it is one. */
export const besideFor = (panel: string): Beside | null => (panel === 'registers' || panel === 'time' ? 'registers' : panel === 'output' ? 'output' : panel === 'picture' ? 'picture' : panel === 'canvas' ? 'canvas' : null);

/** A section of a lesson, as its line in the tree: one of its cells, by its place in the lesson. */
export interface Section {
  name: string;
  piece: number;
  /** The kind of cell it is: its sign in the tree is its kind's, a text cell's a section's. */
  kind: 'words' | Code;
  /** The file it is, where it is a cell that is one: its own line in the tree goes, as the section stands for it. */
  file: string | null;
  /** Of a code cell: it is an example, run and not judged, and its line is quieter. */
  example?: true;
}

const NAMED: Readonly<Record<Code, string>> = { assembly: 'Assembly', shader: 'Shader', recipe: 'Recipe', program: 'Program' };
const plain = (text: string) => text.replace(/[*_`[\]]/g, '').replace(/\(([^)]*)\)/g, '').trim();
/** How many words of a sentence a text cell is listed by, before it is cut with "…". */
const SAID = 6;

/** What a text cell is listed by: its own first heading, else the first words of its first sentence, cut short with "…". */
export function cellName(text: string): string {
  const heading = text.split('\n').map((line) => /^#{1,4}\s+(.+?)\s*#*\s*$/.exec(line)?.[1]).find(Boolean);
  if (heading) return plain(heading);
  const first = text.split('\n').find((line) => line.trim() && !/^\s*(>|[-*]\s|\d+\.\s|```)/.test(line)) ?? text.split('\n').find((line) => line.trim()) ?? '';
  const sentence = plain(first.replace(/^>\s*/, '')).split(/(?<=[.!?:])\s/)[0]!.replace(/[.!?:]$/, '');
  const words = sentence.split(/\s+/).filter(Boolean);
  return words.length > SAID ? `${words.slice(0, SAID).join(' ')}…` : words.join(' ');
}

/** The plan of a lesson: its cells in their order, a code cell by its file's name, a text cell by its heading or first words. A lesson of
 *  one cell has no plan, unless that cell is a file, which is listed nowhere else. `isExample` says which files are examples, whose lines
 *  are quieter. */
export function sectionsOf(pieces: readonly Piece[], isExample: (file: string) => boolean = () => false): Section[] {
  if (pieces.length < 2 && !pieces[0]?.file) return [];
  return pieces.map((piece, at): Section => ({ name: piece.kind === 'words' ? cellName(piece.text) || 'Text' : piece.name || NAMED[piece.kind], piece: at, kind: piece.kind, file: piece.file, ...(piece.file && isExample(piece.file) ? { example: true as const } : {}) }));
}
/** The sign of a section's line in the tree: a text cell's, an example's, or its code's kind. */
const signOf = (one: Section): string => (one.kind === 'words' ? 'section' : one.example ? 'example' : one.kind);

const SECTION = 'section:';
/** A section's line: by its number among the open lesson's, or among another lesson's, whose line follows it after `@`. */
export const sectionLine = (at: number, of?: string): string => `${SECTION}${at}${of ? `@${of}` : ''}`;
/** The section a line of the tree is, by its number among its lesson's; null for any other line. */
export const sectionOf = (line: string): number | null => (line.startsWith(SECTION) ? Number.parseInt(line.slice(SECTION.length), 10) : null);
/** The lesson a section's line is of, where it is not the open one's: its line; null for the open lesson's and for any other line. */
export const sectionFor = (line: string): string | null => (line.startsWith(SECTION) && line.includes('@') ? line.slice(line.indexOf('@') + 1) : null);

/** Whether a line is of a file that is a cell of no lesson, a simulation or a kept output, as `projectNodes` says: the index gives it a
 *  line of its own. */
const isLoose = (one: OutlineNode): boolean => (one as { loose?: true }).loose === true;

/** The tree with the lesson's sections in the place of its line, among what stands beside it, and without the lines of the files they
 *  stand for (`fileLine` names a file's line); as it was where that line is not in it. A file's section keeps its kind's sign. Where
 *  something else beside it has a line in the index, the lesson keeps its own, with its sections under it. */
export function withSections(nodes: readonly OutlineNode[], lesson: string | null, sections: readonly Section[], fileLine: (file: string) => string = (file) => file, others: ReadonlyMap<string, readonly Section[]> = new Map()): OutlineNode[] {
  // Every other lesson holds its plan under its line, its words' sections alone, to be unfolded or gone to.
  const planned = (all: readonly OutlineNode[]): OutlineNode[] =>
    all.map((one) => {
      const plan = one.id !== lesson ? others.get(one.id) : undefined;
      if (plan?.length) return { ...one, children: plan.map((each, k): OutlineNode => ({ id: sectionLine(k, one.id), name: each.name, kind: signOf(each) })) };
      return one.children ? { ...one, children: planned(one.children) } : one;
    });
  nodes = others.size ? planned(nodes) : nodes;
  if (!lesson || !sections.length) return [...nodes];
  const files = new Map(sections.flatMap((one) => (one.file ? [[fileLine(one.file), one.file] as const] : [])));
  const put = (all: readonly OutlineNode[]): OutlineNode[] => {
    const at = all.findIndex((one) => one.id === lesson);
    if (at < 0) return all.map((one) => (one.children ? { ...one, children: put(one.children) } : one));
    const kinds = new Map(all.filter((one) => files.has(one.id)).map((one) => [files.get(one.id)!, one.kind]));
    const under = sections.map((one, k): OutlineNode => ({ id: sectionLine(k), name: one.name, kind: one.example ? 'example' : (one.file && kinds.get(one.file)) || signOf(one) }));
    const [before, after] = [all.slice(0, at), all.slice(at + 1)].map((some) => some.filter((one) => !files.has(one.id))) as [OutlineNode[], OutlineNode[]];
    const alone = ![...before, ...after].some((one) => KEPT.has(one.kind ?? '') || isLoose(one));
    return [...before, ...(alone ? under : [{ ...all[at]!, children: under }]), ...after];
  };
  return put(nodes);
}

/** The piece in focus on the page: the one the keyboard last went into, else the lesson's first piece of code. */
export function focusOf(pieces: readonly Piece[], chosen: number | null): number | null {
  if (chosen !== null && pieces[chosen] && pieces[chosen].kind !== 'words') return chosen;
  const first = pieces.findIndex((one) => one.kind !== 'words');
  return first < 0 ? null : first;
}

/** The tree at one level, as an index of one big page: every project as a line of its own to go down into (`all`), or the lines of
 *  the open project alone, its parts with what is in them. */
export type Level = 'all' | 'project';
export const LEVEL = 'moonforge.level';
export const levelOf = (kept: string | null): Level => (kept === 'all' ? 'all' : 'project');
export function atLevel(nodes: readonly OutlineNode[], level: Level, project: string): OutlineNode[] {
  if (level === 'all') return nodes.map(({ children: _under, ...one }) => one);
  return [...(nodes.find((one) => one.id === project)?.children ?? [])];
}

/** The name a line of the index is shown by, at its depth under the project (0 for the project's own parts and lessons): those keep
 *  their number, and every line under them is shown bare, its leading `N · ` left out. Only that is left out, so a name that begins
 *  with a number of its own ("2048 games") is shown whole. The name kept is not changed: only what the index draws. */
export const shownName = (depth: number, name: string): string => (depth > 0 ? name.replace(/^\d+ · (?=\S)/, '') : name);

/** The index's lines at a project's level, each shown by `shownName` at its depth. */
export const bareBelow = (nodes: readonly OutlineNode[], depth = 0): OutlineNode[] =>
  nodes.map((one) => ({ ...one, name: shownName(depth, one.name), ...(one.children ? { children: bareBelow(one.children, depth + 1) } : {}) }));

/** The section being read: the last whose top is above the line the page is read at, or the first where none is yet. */
export function readingAt(tops: readonly (number | null)[], line: number): number | null {
  let at: number | null = null;
  tops.forEach((top, k) => {
    if (top === null) return;
    if (at === null || top <= line) at = k;
  });
  return at;
}


/** Where one stands in a project, for its index: the lessons done, the lesson open (its line), and the section being read in it. */
export interface Progress {
  done: ReadonlySet<string>;
  now: string | null;
  reading: number | null;
  /** The lessons the page's tabs show, by their lines: each is marked as here as the open one is. */
  held?: ReadonlySet<string>;
  /** Whether no tab shows the open lesson, as something else is in front: it is then not marked as here. */
  behind?: boolean;
  /** How each cell of a lesson stands (`cellStands`), by the lesson's line: null for a cell with no mark (an example). */
  cells?: (lesson: string) => readonly (Stand | null)[] | null;
  /** How a lesson's cells were done where that was in the lesson before it (before.ts), by the lesson's line. */
  how?: (lesson: string) => string | null;
}

/** A cell of a lesson as its index marks it: words, an example (run, never judged), a step a Check my answer judges (right or not
 *  yet, or `before` where it was done in the lesson this one took the place of, or `again` where it was right until its code changed), or
 *  other code. */
export type Cell = { kind: 'words' } | { kind: 'example' } | { kind: 'judged'; right: boolean; before?: true; again?: true } | { kind: 'code' };

/**
 * How each cell of a lesson stands in its index. Green (done) only for what is completed: a judged step once its answer was right; a
 * text cell once the step it leads to is (the first judged cell after it, before any other text), or, where it leads to none (a
 * closing cell, or one before only an example), once the whole lesson is done; other code once the lesson is done. An example is never
 * green, and has no mark (null). Yellow (here) is the cell being read, unless it is green; every other is not started. Scrolling past a
 * cell does not make it done. What was done in the lesson this one took the place of is green too, and says so (`before`). A step that was
 * right until its code changed is not done, and says that instead (`again`), also while it is the cell being read.
 */
export function cellStands(cells: readonly Cell[], lessonDone: boolean, reading: number | null): (Stand | null)[] {
  const stepDone = (step: Cell & { kind: 'judged' }): Stand | null => (step.right ? 'done' : step.before ? 'before' : null);
  const whole: Stand | null = !lessonDone ? null : cells.some((one) => one.kind === 'judged' && one.before) ? 'before' : 'done';
  const done = (at: number): Stand | null => {
    const cell = cells[at]!;
    if (cell.kind === 'judged') return stepDone(cell);
    if (cell.kind === 'code') return whole;
    for (let next = at + 1; next < cells.length && cells[next]!.kind !== 'words'; next += 1) {
      const step = cells[next]!;
      if (step.kind === 'judged') return stepDone(step);
    }
    return whole;
  };
  const again = (cell: Cell): Stand | null => (cell.kind === 'judged' && cell.again ? 'again' : null);
  return cells.map((cell, at) => (cell.kind === 'example' ? null : (done(at) ?? again(cell) ?? (at === reading ? 'now' : 'later'))));
}
const KEPT = new Set(['project', 'part', 'folder', 'lesson', 'notebook']);
export type Stand = 'done' | 'before' | 'again' | 'now' | 'later';
/** Each stand's mark and its words. One to be answered again has a dot half full, so that it is told from the others by its shape too. */
const MARKS: Readonly<Record<Stand, [string, string]>> = { done: ['●', 'Done'], before: ['●', 'Done'], again: ['◐', ANSWER_AGAIN], now: ['●', 'You are here'], later: ['○', 'Not started'] };
/** The open lesson's row, marked as here and as open (`is-open`): its title alone is drawn bold, every other line here of the usual weight. */
const openRow = (node: OutlineNode): OutlineNode => ({ ...node, state: ['now', 'open'] });
const marked = (node: OutlineNode, stand: Stand, how: string | null = null): OutlineNode => ({ ...node, state: stand === 'before' ? 'done' : stand, mark: MARKS[stand][0], note: (stand === 'before' && how) || MARKS[stand][1] });
/** A cell's line, marked as it stands; one with no mark (an example) drawn with its sign alone. */
const cellMarked = (node: OutlineNode, stand: Stand | null, how: string | null = null): OutlineNode => (stand ? marked(node, stand, how) : node);

/**
 * The index of lessons and their plan alone: no file or conversation, a lesson that is all its folder or part holds taken into that line,
 * and each line marked as done, here or not started. A section is done once it is read past; a folder or part is done when every lesson
 * in it is, and here when it holds a lesson that is shown. The open lesson is the line its sections stand under. A lesson that ships no longer
 * (`old`) keeps no folder or part from being done, and the line old ones are folded into has no mark of its own. A file that is a cell of
 * no lesson, a simulation and a kept output (`loose`) each have a line of their own with no mark, nor has a folder or part that holds such
 * things and no lesson.
 */
export function indexed(nodes: readonly OutlineNode[], { done, now, reading, held = new Set(), behind = false, cells, how }: Progress): OutlineNode[] {
  const here = (line: string | null): boolean => line !== null && (line === now ? !behind : held.has(line));
  // Every cell is a step of the plan, a code cell by its file's name as well as a text cell.
  const openCell = (one: OutlineNode, section: number): OutlineNode => {
    const stands = now ? cells?.(now) : null;
    return cellMarked(one, stands ? (stands[section] ?? null) : section === reading ? 'now' : 'later', now ? how?.(now) : null);
  };
  const walk = (list: readonly OutlineNode[]): { lines: OutlineNode[]; lessons: Stand[]; loose: boolean; offers: OutlineNode[] } => {
    const lines: OutlineNode[] = [];
    const lessons: Stand[] = [];
    const offers: OutlineNode[] = [];
    let loose = false;
    for (const one of list) {
      const section = sectionOf(one.id);
      if (section !== null && sectionFor(one.id) === null) {
        lines.push(openCell(one, section));
        continue;
      }
      if (isLoose(one)) {
        // Its outputs, and what was kept of it, are under its own page.
        lines.push({ ...one, children: undefined });
        loose = true;
        continue;
      }
      if (one.kind === 'before') {
        const old = walk(one.children ?? []);
        lines.push({ ...one, children: old.lines });
        lessons.push(...old.lessons);
        continue;
      }
      // New lessons offered at the end of a part: none of them is there yet, so the line has no mark and counts in none.
      if (one.kind === 'offer') {
        offers.push(one);
        continue;
      }
      if (!KEPT.has(one.kind ?? '')) continue;
      if (one.kind === 'lesson' || one.kind === 'notebook') {
        const stand: Stand = done.has(one.id) ? 'done' : here(one.id) ? 'now' : 'later';
        lessons.push(stand);
        // Its plan, each cell as it stands; with nothing said of its cells, all done where it is done, else not begun.
        const stands = cells?.(one.id);
        const plan = one.children?.filter((each) => sectionOf(each.id) !== null).map((each) => (sectionFor(each.id) === null ? openCell(each, sectionOf(each.id)!) : stands ? cellMarked(each, stands[sectionOf(each.id)!] ?? null, how?.(one.id)) : marked(each, stand === 'done' ? 'done' : 'later')));
        const line = marked({ ...one, children: plan?.length ? plan : undefined }, stand);
        lines.push(one.id === now && stand === 'now' ? openRow(line) : line);
        continue;
      }
      const under = walk(one.children ?? []);
      loose ||= under.loose;
      // A folder or part that is one lesson is that lesson: its own lesson's line goes, and it takes its place.
      const own = under.lines.filter((each) => each.kind === 'lesson' || each.kind === 'notebook');
      const opened = under.lines.some((each) => sectionOf(each.id) !== null);
      const single = (own.length === 1 && under.lines.length === 1) || (opened && own.length === 0 && !under.lines.some((each) => each.kind === 'folder' || each.kind === 'part'));
      // Taken into its folder or part, a lesson's plan goes with it, and a press on the line opens the lesson (`opens`).
      const children = [...(single && own.length === 1 ? (own[0]!.children ?? []) : under.lines), ...under.offers];
      const opens = single ? (own.length === 1 ? own[0]!.id : now) : undefined;
      const stand: Stand = single
        ? opened
          ? done.has(now ?? '') ? 'done' : here(now) ? 'now' : 'later'
          : (under.lessons[0] ?? 'later')
        : under.lessons.length && under.lessons.every((each) => each === 'done')
          ? 'done'
          : under.lessons.includes('now') || (opened && here(now))
            ? 'now'
            : 'later';
      const count = single ? [stand] : under.lessons;
      lessons.push(...((one as { old?: true }).old ? count.filter((each) => each === 'now') : count));
      const line = { ...one, children: children.length ? children : undefined, ...(opens ? { opens } : {}) };
      lines.push(one.kind === 'project' || (under.loose && !under.lessons.length && !opened) ? line : single && opens === now && stand === 'now' ? openRow(marked(line, stand)) : marked(line, stand));
    }
    return { lines, lessons, loose, offers };
  };
  return walk(nodes).lines;
}

