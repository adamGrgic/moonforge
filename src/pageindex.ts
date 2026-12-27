// The index of the page: the projects, with the open lesson's sections under its line, the level the index is at, the section being
// read as the page is scrolled, which lessons are done, and going to a section by its line.

import { groupOf } from '../../moonglass/src/core/dock.ts';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import type { Bench } from './bench.ts';
import { piecesOf } from './notebook.ts';
import { LEVEL, levelOf, readingAt, sectionsOf } from './page.ts';
import type { PageFocus } from './pageview.tsx';
import type { Places } from './places.ts';
import { DONE, doneIn, markDone } from './progress.ts';
import { lineOf, projectLine } from './projects.tsx';
import type { Code } from './tree.ts';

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
  /** The lessons the page's tabs hold. */
  held: () => ReadonlyArray<{ part: string; lesson: string }>;
}

export function pageIndex(on: IndexOn) {
  const { app, bench, places, kept, focus, paged, frontTab, pageNow } = on;
  // The page's tree: the projects, with the open lesson's sections under its line, as a wiki's side tree runs into a page's headings.
  const sectionsNow = () => {
    const { folder, lesson: open, files } = bench.folder;
    if (!open) return { lesson: null, under: [], all: [] };
    const all = sectionsOf(piecesOf(bench.inWords(bench.codeOf(open.id), open, true), files.map(({ id, kind, name }) => ({ id, kind: kind as Code, name, text: bench.codeOf(id) }))), bench.tree.isExample);
    const here = places.part.id;
    // Every folder round it is open, however deep it lies: a course joined as one part holds its own parts as folders of lessons.
    const round: string[] = [];
    for (let at = folder ?? null; at; at = bench.tree.get(at.in) ?? null) round.push(lineOf(here, at.id));
    return { lesson: lineOf(here, open.id), under: [lineOf(here, open.id), lineOf(here), projectLine(places.project.id), ...round], all };
  };
  /** Where a section begins on the page that is drawn: its cell. */
  const anchorOf = (section: ReturnType<typeof sectionsNow>['all'][number]): HTMLElement | null => (pageNow()?.querySelectorAll<HTMLElement>('.nb-piece') ?? [])[section.piece] ?? null;
  // The index of one big page: the level the tree is at, and the section being read, which it marks as the page is scrolled.
  const told = new Set<() => void>();
  const tellIndex = () => told.forEach((one) => one());
  let reading: number | null = null;
  const read = (at: number | null) => {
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
  /** The keyboard, where it was in the tree, is given to a line of the level gone to, once it is drawn. */
  const keepKeys = (line: () => string | null) => {
    if (!document.activeElement?.closest('.mf-projects')) return;
    requestAnimationFrame(() => {
      const at = line();
      (document.querySelector<HTMLElement>(at ? `.mf-projects [data-line="${CSS.escape(at)}"]` : '.mf-projects [data-line]') ?? document.querySelector<HTMLElement>('.mf-projects [data-line]'))?.focus();
    });
  };
  const index = {
    level: () => levelOf(kept.read(LEVEL)),
    up: () => {
      keepKeys(() => projectLine(places.project.id));
      kept.write(LEVEL, 'all');
      tellIndex();
    },
    down: (project: string) => {
      keepKeys(() => null);
      if (project && project !== places.project.id) on.staying(() => places.go(project));
      kept.write(LEVEL, 'project');
      tellIndex();
    },
    reading: () => reading,
    progress: () => ({ done: doneIn(kept.read(DONE)), now: sectionsNow().lesson, reading, held: new Set(on.held().map((one) => lineOf(one.part, one.lesson))) }),
    listen: (heard: () => void) => (told.add(heard), () => void told.delete(heard)),
  };
  // No step of a lesson that is done waits, so that the page shows what the index says.
  bench.isDone = () => {
    const { lesson } = bench.folder;
    return !!lesson && doneIn(kept.read(DONE)).has(lineOf(places.part.id, lesson.id));
  };
  // A lesson is done once its answer is right, and stays so: its line in the index is marked with it.
  bench.listen(() => {
    // A lesson of several steps is done once each of them is right.
    const lesson = bench.answer?.right && bench.lessonRight ? sectionsNow().lesson : null;
    if (!lesson || doneIn(kept.read(DONE)).has(lesson)) return;
    markDone(kept, lesson);
    tellIndex();
  });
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
  return { sectionsNow, index, tellIndex, toSection };
}
