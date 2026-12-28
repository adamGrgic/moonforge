// The index of the page: the projects, with the open lesson's sections under its line, the level the index is at, the section being
// read as the page is scrolled, which lessons are done, and going to a section by its line.

import { groupOf } from '../../moonglass/src/core/dock.ts';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import type { Bench } from './bench.ts';
import type { OutlineNode } from '../../moonglass/src/core/outline.ts';
import { lineOf, projectLine } from './dropping.ts';
import type { Level } from './page.ts';
import { LEVEL, levelOf, pagesOf, readingAt } from './page.ts';
import type { PageFocus } from './pageview.tsx';
import type { Places, Project, Workspace } from './places.ts';
import { DONE, doneIn, markDone } from './progress.ts';
import { frontLine, openedIn, progressOf } from './projectlines.ts';

/** The tree as it is drawn at one moment: its lines, and the level, the project and the workspace they are of. `level` is null for the full
 *  tree, which has none. */
export interface Drawn {
  level: Level | null;
  project: Project;
  workspace: Workspace;
  lines: readonly OutlineNode[];
}
type Listen = (heard: () => void) => () => void;
/** What the head of the tree, its search, its keys, its presses and its lines all go by, so that they cannot differ: it is read once, and
 *  again only after one of `hear` told of something, or `again` is called. Then whoever draws any of it is told, each after it was let go
 *  of, so that none of them is told of one moment and reads another. */
export function drawing(read: () => Drawn, hear: readonly Listen[]): { now: () => Drawn; again: () => void; listen: Listen } {
  let drawn: Drawn | null = null;
  const heard = new Set<() => void>();
  let deaf: (() => void)[] = [];
  const again = () => {
    drawn = null;
    for (const one of [...heard]) one();
  };
  return {
    now: () => (drawn ??= read()),
    again,
    listen: (one) => {
      if (!heard.size) deaf = hear.map((listen) => listen(again));
      heard.add(one);
      return () => {
        if (!heard.delete(one) || heard.size) return;
        for (const stop of deaf) stop();
        // Nobody says any more what changes: it is read anew by whoever asks next.
        drawn = null;
      };
    },
  };
}

/** Marks the lesson that is open as done where it is one to read, since its reader goes on from it (docs/decisions/0047). Any other lesson is
 *  done by a right answer, and is left as it is. Says whether it marked one. */
export function doneByReading(bench: Pick<Bench, 'toRead'>, kept: Parameters<typeof markDone>[0], lesson: string | null): boolean {
  if (!lesson || !bench.toRead) return false;
  markDone(kept, lesson);
  return true;
}

export interface IndexOn {
  app: MoonGlass;
  bench: Bench;
  places: Places;
  kept: Parameters<typeof markDone>[0];
  focus: PageFocus;
  paged: () => boolean;
  /** The tab of the page in front, where one is. */
  frontTab: () => string | null;
  /** The page of the lesson in front, where it is drawn. */
  pageNow: () => HTMLElement | null;
  /** Somewhere else gone to from the tree, which is still what is looked at. */
  staying: (go: () => void) => void;
  /** The lessons the page's tabs show (tabbing.ts). */
  shown: () => ReadonlyArray<{ part: string; lesson: string }>;
}

export function pageIndex(on: IndexOn) {
  const { app, bench, places, kept, focus, paged, frontTab, pageNow } = on;
  // The page's tree: the projects, with the open lesson's sections under its line, as a wiki's side tree runs into a page's headings.
  const sectionsNow = () => openedIn(places, bench);
  /** Where a section begins on the page that is drawn: its cell. */
  const anchorOf = (section: ReturnType<typeof sectionsNow>['all'][number]): HTMLElement | null => (pageNow()?.querySelectorAll<HTMLElement>('.nb-piece') ?? [])[section.piece] ?? null;
  // The index of one big page: the level the tree is at, and the section being read, which it marks as the page is scrolled.
  const told = new Set<() => void>();
  const tellIndex = () => told.forEach((one) => one());
  // The level is this window's own, as its part is (docs/decisions/0007): read once as it opens, and changed by what is done in it alone. It is
  // written for a window opened later, and for a reload, which begin where somebody last went.
  let level = levelOf(kept.read(LEVEL));
  const toLevel = (to: Level) => {
    level = to;
    kept.write(LEVEL, to);
    tellIndex();
  };
  let reading: number | null = null;
  const read =(at: number | null) => {
    if (at === reading) return;
    reading = at;
    tellIndex();
  };
  const readNow = () => {
    const page = pageNow()?.querySelector<HTMLElement>('.pg-main > .nb');
    if (!page || !page.checkVisibility()) return read(null);
    const line = page.getBoundingClientRect().top + 72;
    // At the foot of the page the last section is the one being read, however short it is.
    const { all } = sectionsNow();
    if (page.scrollHeight > page.clientHeight + 2 && page.scrollTop + page.clientHeight >= page.scrollHeight - 2) return read(all.length ? all.length - 1 : null);
    read(readingAt(all.map((one) => anchorOf(one)?.getBoundingClientRect().top ?? null), line));
  };
  // Read once a frame at most, however many scrolls and changes of the bench come in it.
  let scrolled = 0;
  const readSoon = () => (cancelAnimationFrame(scrolled), (scrolled = requestAnimationFrame(readNow)));
  document.addEventListener('scroll', (event) => (event.target as Element).matches?.('.pg-main > .nb') && readSoon(), true);
  bench.listen(readSoon);
  // The lesson's tab come back to the front changes nothing of the bench: the section being read is found again then too.
  app.listen(readSoon);
  /** The keyboard, where it was in the tree, is given to a line of the level gone to, once it is drawn. */
  const keepKeys = (line: () => string | null) => {
    if (!document.activeElement?.closest('.mf-projects')) return;
    requestAnimationFrame(() => {
      const at = line();
      (document.querySelector<HTMLElement>(at ? `.mf-projects [data-line="${CSS.escape(at)}"]` : '.mf-projects [data-line]') ?? document.querySelector<HTMLElement>('.mf-projects [data-line]'))?.focus();
    });
  };
  const index = {
    level: () => level,
    up: () => {
      keepKeys(() => projectLine(places.project.id));
      toLevel('all');
    },
    down: (project: string) => {
      keepKeys(() => null);
      if (project && project !== places.project.id) on.staying(() => places.go(project));
      toLevel('project');
    },
    reading: () => reading,
    front: () => frontLine(places, bench, pagesOf(app.dock)?.active ?? null),
    progress: () => progressOf(doneIn(kept.read(DONE)), sectionsNow().lesson, reading, on.shown()),
    listen: (heard: () => void) => (told.add(heard), () => void told.delete(heard)),
  };
  // No step of a lesson that is done waits, so that the page shows what the index says.
  bench.isDone = () => {
    const { lesson } = bench.folder;
    return !!lesson && doneIn(kept.read(DONE)).has(lineOf(places.part.id, lesson.id));
  };
  // A lesson is done once its answer is right, and stays so: its line in the index is marked with it.
  bench.listen(() => {
    // A lesson of several steps is done once each of them is right. The answer may be of a file that is open behind a lesson to read.
    const lesson = !bench.toRead && bench.answer?.right && bench.lessonRight ? sectionsNow().lesson : null;
    if (!lesson || doneIn(kept.read(DONE)).has(lesson)) return;
    markDone(kept, lesson);
    tellIndex();
  });
  /** Said as somebody goes on from the lesson that is open, by its button or by Next lesson. */
  const readOn = () => void (doneByReading(bench, kept, sectionsNow().lesson) && tellIndex());
  const toSection = (at: number) => {
    const section = sectionsNow().all[at];
    if (!section) return;
    if (paged() ? !frontTab() : groupOf(app.dock.root, 'notebook')?.active !== 'notebook') app.openView('notebook');
    requestAnimationFrame(() => {
      const anchor = anchorOf(section);
      if (!anchor) return;
      const calm = document.documentElement.dataset.motion === 'calm' || matchMedia('(prefers-reduced-motion: reduce)').matches;
      // A section the page cannot bring to its top is given the room it needs under the page's end, only then and only as much as
      // that: a lesson that fits the window has no scroll bar until a section is gone to.
      const page = anchor.closest<HTMLElement>('.nb');
      const sheet = page?.querySelector<HTMLElement>(':scope > .nb-page');
      if (page && sheet) {
        const from = anchor.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop - 16;
        const short = from - (page.scrollHeight - page.clientHeight - (parseFloat(sheet.style.paddingBottom) || 0));
        sheet.style.paddingBottom = short > 0 ? `${Math.ceil(short)}px` : '';
        page.scrollTo({ top: Math.max(0, from), behavior: calm ? 'auto' : 'smooth' });
      } else anchor.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
      // Where it went is lit for a moment, so a press that moves nothing far is still seen to land.
      anchor.classList.remove('mf-landed');
      void anchor.offsetWidth;
      anchor.classList.add('mf-landed');
      read(at);
      const piece = (pageNow()?.querySelectorAll<HTMLElement>('.nb-piece') ?? [])[section.piece];
      if (piece?.dataset.mfLang) focus.choose(section.piece);
    });
  };
  return { sectionsNow, index, tellIndex, toSection, toLevel, readOn };
}
