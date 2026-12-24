// Moonforge, a first look: write something, run it, see what happened, and understand why.
//
//   info.ts    its panels and how they lie       labs.ts    the labs: lesson, code, and what an answer is
//   bench.ts   what it holds and may do          riscv.ts   the simulated processor and its assembler
//   settings.tsx what a person chooses once   seen.ts    what an agent is told of it, and may do
//   places.ts  workspaces, and the projects each is divided into
//   ask/       an agent beside the person, for any app: the chat, what it sees, what it does
//   notebook.ts  a lesson and its files read as one page that runs   notebookview.tsx  that page   prints.ts  its pictures
//   artifacts.ts  what its files come to, and what is kept of it   artifactsview.tsx  that, drawn
//   tree.ts    a project as its tree of components, which all that is seen is one of
//   projects.tsx that tree, drawn
//   engine/    rocketfactory's engine: its recipes, the worker it runs in, and what is seen of it
//   panels.tsx what each panel draws             shader.ts  the live shader       skies.ts  what is behind it all
// This file puts them together: the panels, every command with its key, the menus, and the look.

import { type ComponentChildren, type ComponentType, render } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { mountBackdrop } from '../../moonglass/src/backdrop/index.ts';
import { activate, dock, fold as foldGroup, group, groupOf, groups, move, open as openIn, views as shownIn, withStrip } from '../../moonglass/src/core/dock.ts';
import { panel as controls } from '../../moonglass/src/core/immediate.ts';
import { firstShownStop, focusLater } from '../../moonglass/src/core/keyboard.ts';
import { isDesktop } from '../../moonglass/src/core/desktop.ts';
import { keptStore } from '../../moonglass/src/core/kept.ts';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { transportCommands } from '../../moonglass/src/core/transport.ts';
import type { Template } from '../../moonglass/src/templates/kit.tsx';
import { mountTemplate } from '../../moonglass/src/templates/kit.tsx';
import { ViewBody } from '../../moonglass/src/preact/viewbody.tsx';
import { askSure, askWords, focusOutlineSearch, Glyph, ImmediateView, motionNow, tooltip, useHeard, WorkspaceSwitcher } from '../../moonglass/src/preact/index.ts';
import { durationsOf } from '../../moonglass/src/core/presence.ts';
import { GRAPHIC, openApart, seeing } from './apart.ts';
import { Chat, Sees } from './ask/chat.tsx';
import { disconnect, DISCONNECT_KEYS, switchAgent, SWITCH_KEYS } from './ask/agentline.tsx';
import { startersFor } from './ask/starters.ts';
import { standingAt } from './notebook.ts';
import { AskButton } from './ask/button.tsx';
import { Helper } from './ask/helper.ts';
import { arrive, call } from './ask/link.ts';
import { Bench } from './bench.ts';
import { Big, enterBig } from './big.tsx';
import { answering } from './fit.ts';
import { contracted, isContract } from './contract.ts';
import { EnginePicture, RecipeCode, Steps, ThisStep } from './engine/panels.tsx';
import { putIn } from './engine/recipe.ts';
import { Played, PLAYED_ITEMS, PLAYED_KEYS, playedCommands, playingNow } from './played.tsx';
import { homed } from './homes.ts';
import { classic, info, places as homes } from './info.ts';
import { besideFor, blanksIn, closable, heldIn, holderOf, isBlank, isPage, isPageTab, LEVEL, levelOf, nextBlank, openOnPage, PAGE, PAGE_PANELS, pageDock, pagesOf, readingAt, sectionsOf } from './page.ts';
import type { Held } from './page.ts';
import { DONE, doneIn, markDone } from './progress.ts';
import { Context, PageFocus } from './pageview.tsx';
import { piecesOf } from './notebook.ts';
import { HOW, lessonOf } from './lessons.ts';
import { Notebook } from './notebookview.tsx';
import { AssemblyCode, Lesson, OverTime, Registers, ShaderCode } from './panels.tsx';
import type { Part } from './places.ts';
import { FIRST, keptIn, Places, shipped, treeIn } from './places.ts';
import { makesOn, placeOf, projectsSaid } from './making.ts';
import { ASKS_FIRST, changesFreely, changesOn, moveIn } from './changing.ts';
import { drivesOn, simulationSaid } from './driving.ts';
import { askChange } from './offerview.tsx';
import { applyTidy, lessonNamed, offerOnce, tidyNames } from './tidy.ts';
import { askTidy } from './tidyview.tsx';
import type { Code, Component, Kind } from './tree.ts';
import { CODES, isCode, isOwn, teach } from './tree.ts';
import { LABEL as PROJECTS, lineOf, ofLine, projectLine, projectOf, Projects } from './projects.tsx';
import { addProject } from './projectlines.ts';
import { REGISTERS } from './riscv.ts';
import { card } from './card.ts';
import { compute } from './compute.ts';
import { packs } from './course/packs.ts';
import { answerOf, LANGUAGES, languageNamed } from './program.ts';
import { ToolPacks } from './toolpacks.ts';
import { Output, ProgramCode } from './programview.tsx';
import { Picture } from './shader.ts';
import { actsOn, screenOf, seenPages } from './seen.ts';
import { sharedHere } from './shared.ts';
import { Artifacts } from './artifactsview.tsx';
import { Graphics } from './graphicsview.tsx';
import { keptMotion, Settings } from './settings.tsx';
import { SKIES, skyOf, skyScene } from './skies.ts';
import { explainCode } from './explain.ts';
import { ownName } from './meanings.ts';
import { paintCode } from './painted.ts';
import { nameWidgets, withWidgets } from './widgets.ts';
import { carryHere } from './renamed.ts';

// What is kept is the app's server's where there is one, the same for every page and window; else this browser's.
// What this browser or window kept under the id Moonforge had before is under its own first, before anything reads it.
carryHere(info.id);
const arrived = await arrive();
const kept = arrived.kept ?? sharedHere(keptStore());
/** The one panel this window is of, where it is no whole one. */
const SEE = seeing(info.panels);
// Courses that came as data are there before any project is opened.
const { courses, stands, known } = arrived.how === 'in' ? await packs() : { courses: [], stands: {}, known: false };
teach(courses, known);
// What ships now is merged with what was taken of it and what the person made (updates.ts); a window of one panel follows another's.
const places = new Places(kept, courses, { known: known && SEE === null });
const bench = new Bench(keptIn(kept, places.part.id), places.part.begins, { follows: SEE !== null, ships: shipped(places.part) });
places.seen(places.part.id);
// What a lesson needs that Moonforge does not carry, fetched at a press (decision 0029): only where its own server is there to fetch it.
const toolPacks = arrived.how === 'in' ? new ToolPacks(call, (asked) => askSure(asked)) : null;
void toolPacks?.load().catch(() => {});

const sliders = controls('Sliders', (ui) => {
  ui.slider('size', 0, 1, { init: 0.4, step: 0.01 });
  ui.slider('glow', 0, 1, { init: 0.6, step: 0.01 });
  ui.toggle('time goes on', true);
});
// Where the sliders stand is one thing for every window.
const SLID = 'moonforge.sliders';
const slide = (said: string | null, all: boolean) => {
  try {
    for (const [label, value] of Object.entries(JSON.parse(said ?? '{}') as Record<string, unknown>)) if (all || typeof value === 'number') sliders.state.set(label, value);
  } catch {
    /* none kept yet */
  }
};
slide(kept.read(SLID), SEE !== null);
sliders.state.listen(() => kept.write(SLID, JSON.stringify({ size: slid('size', 0.4), glow: slid('glow', 0.6), 'time goes on': slid('time goes on', true) })));
kept.listen?.((key, value) => {
  if (key === SLID) slide(value, true);
  // What another window or the command line (`./moonforge do`) changed: the workspaces, and the tree of a part that is not open, which
  // the Projects tree draws; the open part's is heard by the bench.
  const tree = /^moonforge\.(?:p\.([a-z0-9]+)\.)?tree$/.exec(key);
  if (key === 'moonforge.workspaces') places.again();
  else if (tree && (tree[1] ?? FIRST) !== places.part.id) bench.tell();
});
let sky = skyOf(kept.read('moonforge.sky'));
/** Told once the backdrop is there: wears the sky chosen. */
let wear = () => {};
const slid = <T,>(label: string, usual: T): T => sliders.state.get(label, usual);
/** The lesson as one page (page.ts), unless the person chose the panels as they were; and the piece in focus on it. */
const paged = () => SEE === null && isPage(kept.read(PAGE));
const focus = new PageFocus();
const markPage = () => (paged() ? (document.documentElement.dataset.page = '') : delete document.documentElement.dataset.page);
markPage();

/** A sign before words, or in their place. */
const Sign = ({ of }: { of: string }) => (
  <svg class="mf-sign" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <path d={of} />
  </svg>
);

/** Which workspace is open, first in the bar where the app's name would stand, and the menu of them all. */
function Where({ places }: { places: Places }) {
  useHeard(places.listen);
  const { workspace, project, part } = places;
  // It is called what it is called; which of its projects is open, and where in that, is in its tip and in the tree.
  return (
    <div class="mf-places" {...tooltip(`${workspace.name} / ${project.name} / ${part.name}`)}>
      <WorkspaceSwitcher id={workspace.id} name={workspace.name} menu="places" letters={1} />
    </div>
  );
}

/** What stands at the right of the menus. It puts the workspace in the kit's place for the app's name, so that it comes first by the keys too. */
function TopLine({ places, children }: { places: Places; children: ComponentChildren }) {
  useLayoutEffect(() => {
    const named = document.createElement('div');
    named.className = 'mf-named';
    document.querySelector('.tpl .mg-brand')!.append(named);
    render(<Where places={places} />, named);
    return () => {
      render(null, named);
      named.remove();
    };
  }, []);
  return <div class="mf-top">{children}</div>;
}

/** The page that plays the simulations written to the contract, fetched once from beside the app. */
let player: Promise<string> | null = null;

/**
 * The page a simulation is shown as: one written to the contract, in the player with the app's look (decision 0027); any other with its
 * time held from outside it.
 */
async function shownAs(text: string): Promise<string> {
  if (!isContract(text)) return answering(text);
  player ??= fetch('./player.html').then((page) => (page.ok ? page.text() : Promise.reject(new Error('The player of simulations is not there: build it again with ./moonforge build.'))));
  const html = document.documentElement;
  const { theme, tier } = html.dataset;
  return contracted(await player.catch((error) => ((player = null), Promise.reject(error))), text, { theme, tier, light: html.hasAttribute('data-light') });
}

/** The simulation that is open, in a frame of no origin: it runs, and reaches nothing of the app's. */
function Simulation({ app, bench }: { app: MoonGlass; bench: Bench }) {
  useHeard(bench.listen);
  const { simulation } = bench;
  const [at, setAt] = useState<{ id: string; at: string | null } | null>(null);
  useEffect(() => {
    if (!simulation) return;
    const { id } = simulation;
    void shownAs(bench.codeOf(id))
      .then((page) => call<{ at: string }>('POST', '/show', page))
      .then((said) => setAt({ id, at: said.at }), () => setAt({ id, at: null }));
  }, [simulation?.id]);
  if (!simulation) return <p class="mf-none">Ask for a simulation, and it opens here. It is kept under Projects.</p>;
  if (at?.id !== simulation.id) return <p class="mf-none">Opening…</p>;
  return at.at ? (
    // Its name is for whoever cannot see it. The kit would show it as a tip all over the page (moonglass-282), so it is told there is none.
    <div class="mf-page" ref={(box) => box?.querySelector('iframe')?.setAttribute('data-tip', '')}>
      <Played key={at.at} app={app} id={simulation.id} name={simulation.name} src={at.at} />
    </div>
  ) : <p class="mf-none">That page could not be opened.</p>;
}

/** The shader's picture, which is drawn only where it is in sight, and its sliders with it on the whole screen. */
function Drawn({ app, view }: { app: MoonGlass; view: Parameters<typeof ViewBody>[0]['view'] }) {
  const box = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const watch = new IntersectionObserver(([one]) => one && setShown(one.isIntersecting));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  return (
    <Big>
      <div class="mf-drawn" ref={box}>
        <ViewBody app={app} view={view} shown={shown} />
      </div>
    </Big>
  );
}

// What the page holds beside the panels: its tree, and the blank tabs kept. A layout kept is held to the panels the app has, so these are
// among them before it is read.
const BLANKS = 'moonforge.blanks';
const pagePanels = [...PAGE_PANELS.map((one) => ({ ...one, kind: 'text' as const })), ...blanksIn(kept.read(BLANKS)).map((id) => ({ id, title: 'New tab', kind: 'text' as const, home: 'code' }))];
const app: Template = {
  ...info,
  panels: [...info.panels, ...pagePanels] as Template['panels'],
  ...(SEE ? { dock: () => dock(group('only', [SEE])), chrome: { bar: true } } : { dock: () => (paged() ? pageDock() : classic()), main: 'notebook' }),
  parts(app, _options, { bind, say }) {
    // The window's tabs all one width, as a browser's (moonglass's own sizing; their look is in app.css), unless the person chose.
    if (!('tab-sizing' in app.tokens.set())) app.tokens.apply({ 'tab-sizing': 'even' });
    const light = () => ({ size: slid('size', 0.4), glow: slid('glow', 0.6), moving: slid('time goes on', true) });
    const picture = new Picture(
      bench.shader ? bench.codeOf(bench.shader.id) : '',
      light,
      (problems) => {
        bench.shaderProblems = problems;
        bench.tell();
      },
    );
    sliders.state.listen(() => picture.again());
    let waiting: ReturnType<typeof setTimeout> | undefined;
    const onCode = (code: string) => {
      if (!bench.shader) return;
      bench.write(bench.shader.id, code);
      clearTimeout(waiting);
      waiting = setTimeout(() => void picture.write(code), 120);
    };

    const home = (id: string) => info.panels.find((one) => one.id === id)!;
    // A panel of a file says the file's name on its tab, by the same panel under another title.
    const drawn = new Map<string, ComponentType>();
    const titled = (id: string, title = home(id).title) => {
      if (app.views.get(id)?.title !== title) app.views.add({ id, title, home: home(id).home, body: { kind: 'custom', component: drawn.get(id) } });
    };
    // Each tab of the page holds a lesson of its own (page.ts, `Held`), kept by the tab's id: the bench has one lesson open, the one of
    // the tab in front, and going to another tab opens that one's lesson as it was left. A tab with no entry is blank.
    const TABS = 'moonforge.tabs';
    let held: Record<string, Held> = heldIn(kept.read(TABS));
    const tabsHeard = new Set<() => void>();
    const keepHeld = () => (kept.write(TABS, JSON.stringify(held)), tabsHeard.forEach((one) => one()));
    /** The tab of the page in front, where one is: none beside the panels, or with a widget in front among the page's tabs. */
    const frontTab = (): string | null => {
      const pages = paged() ? pagesOf(app.dock) : null;
      return pages?.active && isPageTab(pages.active) ? pages.active : null;
    };
    /** On the page every tab has the tree at its left, with the workspace over it: what is drawn of a panel among the page's tabs is
     *  put beside it. The tree is drawn in the tab in front alone, so that there is one of it. */
    function Paged({ id, draw: Draw }: { id: string; draw: ComponentType }) {
      useHeard((heard) => app.listen(heard));
      useHeard((heard) => (tabsHeard.add(heard), () => void tabsHeard.delete(heard)));
      const pages = paged() ? pagesOf(app.dock) : null;
      if (!pages || !pages.tabs.includes(id)) return <Draw />;
      return (
        <div class="pg-frame">
          <div class="pg-left">
            {pages.active === id && drawn.get('contents') ? (() => {
              const Tree = drawn.get('contents')!;
              return <Tree />;
            })() : null}
          </div>
          <div class="pg-right">
            <Draw />
          </div>
        </div>
      );
    }
    const panel = (id: string, draw: ComponentType) => {
      drawn.set(id, () => <Paged id={id} draw={draw} />);
      titled(id);
    };
    panel('lesson', () => <Lesson app={app} bench={bench} onOpen={(id) => reveal(id, true)} />);
    panel('assembly', () => <AssemblyCode app={app} bench={bench} />);
    panel('shader', () => <ShaderCode bench={bench} onCode={onCode} />);
    panel('recipe', () => <RecipeCode app={app} bench={bench} />);
    panel('program', () => <ProgramCode app={app} bench={bench} />);
    panel('output', () => <Output app={app} bench={bench} packs={toolPacks} />);
    panel('canvas', () => <EnginePicture app={app} bench={bench} />);
    panel('steps', () => <Steps bench={bench} />);
    panel('tune', () => <ThisStep app={app} bench={bench} />);
    panel('artifacts', () => <Artifacts app={app} bench={bench} light={light} page={() => <Simulation app={app} bench={bench} />} />);
    // On the page a tab with a lesson is its notebook with the column beside it, what the piece in focus comes to. It is drawn in the
    // tab in front alone, as the bench has that tab's lesson open: the others are drawn again as they come to the front.
    const lessonPage = () =>
      paged() ? (
        <div class="pg-page">
          {/* The page scrolls in a column as wide as its words, so its bar stands beside them; a wheel turned in the room either
              side of it scrolls it too. */}
          <div
            class="pg-main"
            onWheel={(event) => {
              const page = event.currentTarget.querySelector<HTMLElement>(':scope > .nb');
              if (page && !page.contains(event.target as Node)) page.scrollBy({ top: event.deltaY, left: 0 });
            }}
          >
            <Notebook app={app} bench={bench} sliders={sliders} light={light} onOpen={(id) => reveal(id, true)} focus={focus} onward={onward} packs={toolPacks} failed={(error) => app.toasts.add(error.message, { kind: 'error' })} />
          </div>
          <aside class="pg-side" aria-label="Beside the lesson">
            {(() => {
              const Beside = drawn.get('context')!;
              return <Beside />;
            })()}
          </aside>
        </div>
      ) : (
        <Notebook app={app} bench={bench} sliders={sliders} light={light} onOpen={(id) => reveal(id, true)} />
      );
    panel('notebook', () => (paged() && frontTab() !== 'notebook' ? null : lessonPage()));
    /** The page of the lesson in front: the tab in front's on the page, the notebook's beside the panels. */
    const pageNow = () => document.getElementById(`view-${frontTab() ?? 'notebook'}`);
    panel('registers', () => <Registers bench={bench} />);
    panel('graphics', () => <Graphics packs={toolPacks} failed={(error) => app.toasts.add(error.message, { kind: 'error' })} />);
    /** The lines chosen together, in the order they are drawn, where the tree lets several be chosen. */
    let chosenLines: readonly string[] = [];
    const tree = (sections?: Parameters<typeof Projects>[0]['sections']) => <Projects app={app} places={places} bench={bench} kept={kept} onAdd={() => app.run('project.new')} onChosen={(lines) => (chosenLines = lines)} onOpen={(part, component) => (places.goTo(part), reveal(component), sections && requestAnimationFrame(() => { const page = pageNow()?.querySelector<HTMLElement>('.pg-main > .nb'); page?.querySelector<HTMLElement>(':scope > .nb-page')?.style.removeProperty('padding-bottom'); page?.scrollTo({ top: 0 }); }))} onSee={(part, artifact) => (places.goTo(part), bench.see(artifact), app.openView('artifacts'))} sections={sections} />;
    panel('projects', () => tree());
    /** Where a right answer goes on to: the next lesson of the part, as Next lesson does, else the next part; none at the very end. */
    const onward = () => {
      const lessons = bench.lessons;
      const at = lessons.findIndex((one) => one.id === bench.lesson?.id);
      if (at >= 0 && at < lessons.length - 1) return { label: 'Next lesson', go: () => app.run('lab.next') };
      const parts = places.project.parts;
      const part = parts[parts.findIndex((one) => one.id === places.part.id) + 1];
      return part ? { label: 'Next part', go: () => app.run('lab.next') } : null;
    };
    // The page's tree: the projects, with the open lesson's sections under its line, as a wiki's side tree runs into a page's headings.
    const sectionsNow = () => {
      const { folder, lesson: open, files } = bench.folder;
      if (!open) return { lesson: null, under: [], all: [] };
      const all = sectionsOf(piecesOf(bench.codeOf(open.id), files.map(({ id, kind, name }) => ({ id, kind: kind as Code, name, text: bench.codeOf(id) }))), bench.tree.isExample);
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
        if (project && project !== places.project.id) staying(() => places.go(project));
        kept.write(LEVEL, 'project');
        tellIndex();
      },
      reading: () => reading,
      progress: () => ({ done: doneIn(kept.read(DONE)), now: sectionsNow().lesson, reading, held: new Set(Object.values(held).map((one) => lineOf(one.part, one.lesson))) }),
      listen: (heard: () => void) => (told.add(heard), () => void told.delete(heard)),
    };
    // A lesson open in another tab is marked in the index as well, as tabs come to hold lessons and let them go.
    tabsHeard.add(tellIndex);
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
    for (const id of ['contents', 'context'] as const) {
      drawn.set(id, id === 'contents' ? () => tree({ of: sectionsNow, onSection: toSection, ...index }) : () => (
        <Context
          app={app}
          bench={bench}
          focus={focus}
          picture={() => (
            <>
              {/* No sliders on the page: what a shader is given stays as it comes, and is changed in its code. */}
              <Drawn app={app} view={surface} />
            </>
          )}
          canvas={() => <EnginePicture app={app} bench={bench} />}
          output={() => <Output app={app} bench={bench} packs={toolPacks} offer={false} />}
        />
      ));
    }
    for (const { id, title, home: at } of PAGE_PANELS) app.views.add({ id, title, home: at, body: { kind: 'custom', component: drawn.get(id) } });
    // The page's blank tabs, each kept by its id until it is closed or filled: an empty page on the same ground.
    const blankPage = () => (
      <div class="pg-blank">
        <p>Open a lesson from the tree, and it opens in this tab.</p>
      </div>
    );
    // Each tab's drawing is made once and kept by its id: a new one each time would have Preact draw the whole notebook again, and the
    // caret, what is being typed, its undo and the steppers would go with it. A new title is given to the same drawing.
    const tabsDrawn = new Map<string, ComponentType>();
    const tabDrawing = (id: string): ComponentType => {
      let one = tabsDrawn.get(id);
      if (!one) {
        const draw = () => (held[id] ? (frontTab() === id ? lessonPage() : null) : blankPage());
        one = () => <Paged id={id} draw={draw} />;
        tabsDrawn.set(id, one);
      }
      return one;
    };
    const addBlank = (id: string, title = held[id]?.name || 'New tab') => app.views.add({ id, title, home: 'code', body: { kind: 'custom', component: tabDrawing(id) } });
    const keepBlanks = (all: readonly string[]) => kept.write(BLANKS, JSON.stringify(all));
    for (const id of blanksIn(kept.read(BLANKS))) addBlank(id);
    const newBlank = () => {
      const all = blanksIn(kept.read(BLANKS));
      const id = nextBlank([...all, ...shownIn(app.dock.root)]);
      addBlank(id);
      keepBlanks([...all, id]);
      app.setDock((was) => openIn(was, id, pagesOf(was)?.id));
    };
    app.commands.add({ id: 'layout.tab', name: 'New tab', run: newBlank });
    bind({ 'alt+l': 'layout.tab', 'alt+shift+q': 'layout.page' });
    /** The lesson the bench has open, by its part and its id: a lesson, or a folder seen as a notebook. */
    const lessonNow = (): { part: string; lesson: string } | null => {
      const { folder, lesson } = bench.folder;
      const id = lesson?.id ?? folder?.id ?? null;
      return id ? { part: places.part.id, lesson: id } : null;
    };
    const lessonName = () => {
      const { folder, lesson, files } = bench.folder;
      return folder?.name ?? (lesson ? bench.tree.titleOf(lesson) : null) ?? files[0]?.name ?? 'Lesson';
    };
    const holds = (tab: string, now = lessonNow()) => !!now && held[tab]?.part === now.part && held[tab]?.lesson === now.lesson;
    const scrollerOf = (tab: string) => document.getElementById(`view-${tab}`)?.querySelector<HTMLElement>('.pg-main > .nb') ?? null;
    /** Each tab's title is its lesson's name; a blank tab's says so. */
    const retitle = (tab: string) => {
      const name = held[tab]?.name || (tab === 'notebook' ? lessonName() : 'New tab');
      if (tab === 'notebook') titled('notebook', name);
      else if (app.views.get(tab)?.title !== name) addBlank(tab, name);
    };
    /** Where the tab in front was left: how far its page is scrolled and the cell in focus, while it still shows its own lesson. */
    const leave = (tab: string) => {
      const one = held[tab];
      if (!one || !holds(tab)) return;
      held = { ...held, [tab]: { ...one, scroll: scrollerOf(tab)?.scrollTop ?? one.scroll, cell: focus.chosen } };
      keepHeld();
    };
    // Until the tab in front has been shown as it starts, a lesson the bench opens of itself is not one chosen in a tab.
    let switching = !SEE;
    let front = frontTab();
    /** A tab come to the front shows its lesson as it was left; a blank one the index at its top level. */
    const arrive = (tab: string) => {
      const one = held[tab];
      if (!one) {
        if (index.level() !== 'all') (kept.write(LEVEL, 'all'), tellIndex());
        return retitle(tab);
      }
      if (!holds(tab)) {
        switching = true;
        if (places.part.id !== one.part) places.goTo(one.part);
        reveal(one.lesson);
        requestAnimationFrame(() => (switching = false));
      }
      if (index.level() !== 'project') (kept.write(LEVEL, 'project'), tellIndex());
      // After the page has been drawn, and after a lesson opened has gone to its top, it is put back where it was.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (frontTab() !== tab) return;
          scrollerOf(tab)?.scrollTo({ top: one.scroll });
          if (one.cell !== null) focus.choose(one.cell);
        }),
      );
    };
    app.listen(() => {
      const tab = frontTab();
      if (tab === front) return;
      if (front) leave(front);
      front = tab;
      if (tab) arrive(tab);
    });
    // A lesson opened in the tab in front is that tab's, unless another tab holds it already: then that tab is gone to, and this one
    // keeps its own. Going to another tab's lesson as it comes to the front is not opening one.
    bench.listen(() => {
      const tab = frontTab();
      const now = lessonNow();
      if (!tab || !now || switching) return;
      if (holds(tab, now)) {
        if (held[tab]!.name !== lessonName()) ((held = { ...held, [tab]: { ...held[tab]!, name: lessonName() } }), keepHeld(), retitle(tab));
        return;
      }
      const other = holderOf(held, now.part, now.lesson, tab);
      if (other && groupOf(app.dock.root, other)) return void requestAnimationFrame(() => app.setDock((was) => activate(was, other)));
      held = { ...held, [tab]: { ...now, name: lessonName(), scroll: 0, cell: null } };
      keepHeld();
      retitle(tab);
    });
    // Where the tab in front is scrolled to is kept as it is scrolled, so that a reload finds it there too.
    let keeping: ReturnType<typeof setTimeout> | undefined;
    document.addEventListener('scroll', (event) => {
      const tab = frontTab();
      if (!tab || !(event.target as Element).matches?.('.pg-main > .nb')) return;
      clearTimeout(keeping);
      keeping = setTimeout(() => leave(tab), 250);
    }, true);
    focus.listen(() => front && held[front] && holds(front) && held[front]!.cell !== focus.chosen && leave(front));
    // As it starts, the tab in front shows its own lesson; the first tab holds the lesson open where it holds none yet.
    if (!SEE)
      requestAnimationFrame(() => {
        if (!paged()) return void (switching = false);
        // The tabs are kept with the layout, in this browser; what another browser's tabs held is let go.
        const tabs = pagesOf(app.dock)?.tabs ?? [];
        const gone = Object.keys(held).filter((tab) => !tabs.includes(tab));
        if (gone.length) ((held = Object.fromEntries(Object.entries(held).filter(([tab]) => tabs.includes(tab)))), keepHeld());
        const now = lessonNow();
        if (!held.notebook && now && tabs.includes('notebook')) ((held = { ...held, notebook: { ...now, name: lessonName(), scroll: 0, cell: null } }), keepHeld());
        for (const tab of tabs) if (isPageTab(tab)) retitle(tab);
        front = frontTab();
        if (front) arrive(front);
        requestAnimationFrame(() => (switching = false));
      });
    panel('time', () => <OverTime bench={bench} />);
    app.views.add({ id: 'sliders', title: 'Sliders', home: home('sliders').home, body: { kind: 'immediate', panel: sliders } });
    const tier = () => (document.documentElement.dataset.tier as 'full' | 'reduced' | 'flat') ?? 'full';
    const noPicture = (why: string | null) => void (why && app.toasts.add(`The picture cannot be drawn here. ${why}`, { kind: 'error' }));
    const surface = { title: 'Picture', body: { kind: 'surface' as const, mount: picture.surface(app.frames, tier, noPicture) } };
    panel('picture', () => <Drawn app={app} view={surface} />);

    // What the person has selected, so that "what does this mean?" can be asked of it. It stays while they write the question.
    let chosen = '';
    document.addEventListener('selectionchange', () => {
      const at = document.activeElement;
      const typed = at instanceof HTMLTextAreaElement ? (at.closest('.mf-code') ? at.value.slice(at.selectionStart, at.selectionEnd) : null) : null;
      const picked = getSelection();
      const read = picked?.anchorNode?.parentElement?.closest('.mf-lesson, .mf-see') ? picked.toString() : null;
      const now = typed ?? read;
      if (now === null || now.trim() === chosen) return;
      chosen = now.trim().slice(0, 2000);
      bench.tell();
    });
    // The line of a recipe the caret is put in is the step that is looked at.
    let line = 0;
    let within: Element | null = null;
    document.addEventListener('selectionchange', () => {
      const at = document.activeElement;
      if (!(at instanceof HTMLTextAreaElement) || !bench.recipe || at.getAttribute('aria-label') !== bench.recipe.name) return void (line = 0);
      const now = at.value.slice(0, at.selectionStart).split('\n').length;
      if (now === line) return;
      // Where the keyboard is first put is nobody's choice of a line, nor is it in another file that came in its place.
      if (line && at === within) bench.kitchen.lookAt(now);
      [line, within] = [now, at];
    });
    // What a word of code means. Where the program is gone through, what its registers hold and where its labels are is said with it.
    const explained = explainCode((code, text) => {
      const runs = code.closest('#view-assembly') !== null;
      return {
        register: (name) => (runs ? { now: bench.now?.registers[(REGISTERS as readonly string[]).indexOf(ownName(name))], uses: bench.uses[name] } : {}),
        label: (name) => {
          const line = text.split('\n').findIndex((one) => one.replace(/(#|\/\/).*$/, '').split(':').slice(0, -1).some((each) => each.trim() === name)) + 1;
          const address = runs ? bench.program?.named.get(name) : undefined;
          return { ...(line ? { line } : {}), ...(address === undefined ? {} : { address }) };
        },
        command: (id) => bench.kitchen.command(id),
      };
    });
    bench.listen(() => explained.again());
    app.commands.add({ id: 'code.says', name: 'What is this word?', run: () => void (explained.atCaret() || say('Put the caret in a word of code first')) });
    bind({ 'alt+q': 'code.says' });
    // Everything the engine can do, by what it is done to, put in as the line after the step that is looked at.
    const GROUPS: readonly [RegExp, string][] = [[/^raster\.document/, 'The picture'], [/^raster\.layer/, 'Layers'], [/^raster\.adjust/, 'Light and colour'], [/^paint\./, 'Painting'], [/^raster\.select/, 'Selecting'], [/^raster\.history/, 'Going back'], [/./, 'Others']];
    app.menus.add({
      id: 'commands',
      title: 'What rocketfactory can do',
      items: () => {
        const { kitchen, recipe } = bench;
        const of = (id: string) => GROUPS.findIndex(([is]) => is.test(id));
        return GROUPS.flatMap(([, name], group) => {
          const all = kitchen.commands.filter((one) => of(one.id) === group);
          return all.length ? [{ kind: 'heading' as const, label: name }, ...all.map(({ id, title }) => ({ id: id.replace(/\W/g, '-'), label: title, run: () => {
            if (!recipe) return;
            const put = putIn(bench.codeOf(recipe.id), kitchen.step?.line ?? 0, id, kitchen.now ?? { width: 1024, height: 768 });
            kitchen.goTo(put.line);
            bench.write(recipe.id, put.text);
          } }))] : [];
        });
      },
    });
    const slidersSaid = () => `size ${slid('size', 0.4)}, glow ${slid('glow', 0.6)}`;
    const openNow = () => info.panels.filter((one) => shownIn(app.dock.root).includes(one.id)).map((one) => one.title);
    /** The tree of a part: the one that is open as it is drawn, any other as it is kept. */
    const treeOf = (part: Part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part));
    const helper = new Helper({
      id: info.id,
      project: () => places.part.id,
      role: 'You are the guide in Moonforge, an app where somebody who is new to it learns assembly, GPUs, AI and maths by writing code, running it and watching what happens. You sit beside them and look at the same screen.',
      screen: () => screenOf(bench, { open: openNow(), chosen, sliders: slidersSaid(), where: `Workspace ${places.workspace.name}, project ${places.project.name}, part ${places.part.name}.`, projects: projectsSaid(places, treeOf), also: simulationSaid(playingNow()) }) + `\n\n${changesFreely(kept) ? 'What you do here is done at once, and they can undo it.' : 'They asked for what changes their work to be put to them first: it waits for their press.'}`,
      makes: HOW,
      asks: () => !changesFreely(kept),
      seen: () => !document.hidden && groupOf(app.dock.root, 'ask')?.active === 'ask',
      onAnswer: (text) => {
        const words = text.replace(/```[\s\S]*?```/g, '').replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim();
        const { title, program } = { title: helper.programs.find((one) => one.name === helper.on?.program)?.title, program: helper.on?.program ?? 'The agent' };
        app.toasts.add(`${title ?? program} answered${words ? `: ${words.length > 90 ? `${words.slice(0, 89)}…` : words}` : ''}`, { action: { label: 'Read it', run: () => app.openView('ask') } });
      },
      listen: (changed) => {
        const all = [bench.listen(changed), sliders.state.listen(changed), app.listen(changed)];
        return () => all.forEach((one) => one());
      },
      // What the person does by a command, the agent does by an act (src/level.ts holds the two level).
      acts: [
        ...actsOn(bench, { open: (id) => app.openView(id), go: (id) => reveal(id), panels: info.panels.filter((one) => one.id !== 'ask') }),
        ...makesOn({ places, treeOf, made: () => bench.tell() }),
        ...changesOn({
          places,
          treeOf,
          bench,
          ask: { sure: ({ title, says, does }) => askSure({ title, says, does, danger: does === 'Delete' }), change: askChange },
          wrote: (part, id, was) => {
            if (part.id !== places.part.id) return;
            if (id === bench.shader?.id) void picture.write(bench.codeOf(id));
            const one = bench.tree.get(id);
            if (one) app.toasts.add(`The agent’s change is in ${one.name}`, { action: { label: 'Undo', run: () => (bench.write(id, was), id === bench.shader?.id && void picture.write(was)) } });
          },
          undone: (name, back) => app.toasts.add(`${name} was deleted`, { action: { label: 'Undo', run: () => staying(back) } }),
          moved: (name, to, back) => app.toasts.add(`The agent moved ${name} to ${to}`, { action: { label: 'Undo', run: () => staying(back) } }),
          renamed: (was, now, back) => app.toasts.add(`The agent renamed ${was} to ${now}`, { action: { label: 'Undo', run: () => staying(back) } }),
          tidyDone: (renames, back) => app.toasts.add(`The agent renamed ${renames.length === 1 ? 'one name' : `${renames.length} names`} by Tidy names`, { action: { label: 'Undo', run: () => staying(back) } }),
          free: () => changesFreely(kept),
          made: () => bench.tell(),
          tidy: (only) => tidyNow(only),
          picture: () => {
            const canvas = document.querySelector<HTMLCanvasElement>('#view-artifacts canvas');
            return canvas ? { type: 'picture', image: canvas.toDataURL('image/webp', 0.95), width: canvas.width, height: canvas.height } : null;
          },
        }),
        ...drivesOn({
          bench,
          check: () => check(),
          run: () => runCell(),
          sliders: [{ name: 'size', least: 0, most: 1 }, { name: 'glow', least: 0, most: 1 }, { name: 'time goes on', flag: true }],
          slid: sliders.state,
          simulation: playingNow,
          open: (id) => app.openView(id),
        }),
      ],
    });
    // Another part: its components and what was said in it take the place of what was there.
    let open = places.part.id;
    places.listen(() => {
      if (places.part.id !== open) {
        open = places.part.id;
        chosen = '';
        bench.enter(keptIn(kept, open), places.part.begins, shipped(places.part));
        places.seen(open);
        // What is seen of a kind of file this part has none of goes away with the part that had it.
        for (const kind of CODES) if (!bench.shown[kind]) for (const id of OF[kind]) app.closeTab(id);
        if (paged()) app.openView('notebook');
        else if (bench.code) show(bench.code);
        else app.openView('lesson');
        helper.entered();
      }
      bench.tell();
    });
    // Once the conversation is before the person again nothing in it is news; until then the window's own name says so too.
    const looked = () => helper.app.seen?.() && helper.noticed();
    app.listen(looked);
    document.addEventListener('visibilitychange', looked);
    const called = document.title;
    helper.listen(() => (document.title = helper.unread ? `(${helper.unread}) ${document.title.replace(/^\(\d+\) /, '')}` : document.title.replace(/^\(\d+\) /, '') || called));
    const named = async (title: string, does: string, value: string, among: readonly { id: string; name: string }[], but: string, then: (name: string) => void) => {
      const name = await askWords({ title, label: 'Name', value, does, refuse: (one) => places.refuses(one, among, but) });
      if (name) then(name);
    };
    /** Somewhere else, gone to from Projects: that is still what is looked at. */
    const staying = (go: () => void) => {
      const there = document.getElementById('view-projects')?.checkVisibility();
      go();
      if (there) app.openView('projects');
    };
    const undone = (name: string, back: (() => void) | string) => {
      if (typeof back === 'string') app.toasts.add(back, { kind: 'error' });
      else app.toasts.add(`${name} was deleted`, { action: { label: 'Undo', run: () => staying(back) } });
    };
    const gone = (count: number, what: string) => `${count === 1 ? `Its ${what} goes` : `Its ${count} ${what}s go`} with it. You can undo it right after.`;
    const sure = (name: string, says: string) => askSure({ title: `Delete ${name}?`, says, does: 'Delete', cancel: 'Keep it', danger: true });
    const doing = (go: () => (() => void) | string): (() => void) | string => {
      let back: (() => void) | string = '';
      staying(() => (back = go()));
      return back;
    };
    const partOf = (id: string) => places.ownerOf(id).parts.find((one) => one.id === id) ?? places.part;
    const renamePart = (id = places.part.id) => void named(`Rename ${partOf(id).name}`, 'Rename', partOf(id).name, places.ownerOf(id).parts, id, (name) => places.renamePart(name, id));
    const removePart = (id = places.part.id) => {
      const { name } = partOf(id);
      undone(name, doing(() => places.removePart(id)));
    };
    // The renames that would put the person's names into the convention, each chosen or left: nothing else renames what they typed.
    /** How many were renamed, or null where none was. */
    const tidyNow = async (only?: readonly string[]): Promise<number | null> => {
      const renames = tidyNames(places, treeOf).filter((one) => !only || only.includes(one.key));
      if (!renames.length) return (say('Every name here is written as Moonforge writes names'), null);
      const chosen = await askTidy(renames);
      if (!chosen) return null;
      const back = applyTidy(places, treeOf, chosen);
      bench.tell();
      app.toasts.add(`${chosen.length === 1 ? 'One name was' : `${chosen.length} names were`} renamed`, { action: { label: 'Undo', run: () => (back(), bench.tell()) } });
      return chosen.length;
    };
    app.commands.add({ id: 'names.tidy', name: 'Tidy names…', run: () => void tidyNow() });
    // Offered once, where there is something to offer.
    if (!SEE) {
      const renames = tidyNames(places, treeOf);
      if (offerOnce(kept, renames)) app.toasts.add(`${renames.length === 1 ? 'A name here is' : `${renames.length} names here are`} written another way than Moonforge writes names now`, { ms: 0, action: { label: 'Tidy names…', run: () => void tidyNow() } });
    }
    app.commands.add({ id: 'part.new', name: 'New part…', run: () => void named(`A new part of ${places.project.name}`, 'Create', '', places.project.parts, '', (name) => staying(() => places.addPart(name))) });
    app.commands.add({ id: 'part.rename', name: 'Rename this part…', paletteOnly: true, run: () => renamePart() });
    app.commands.add({ id: 'part.remove', name: 'Delete this part', paletteOnly: true, run: () => removePart() });
    const renameProject = ({ id, name: was } = places.project) => void named(`Rename ${was}`, 'Rename', was, places.projects, id, (name) => places.renameProject(name, id));
    /** With all its parts, so it is asked of first. It can be put back for as long as that is offered. */
    const removeProject = async ({ id, name, parts } = places.project) => {
      if (places.projects.length > 1 && !(await sure(name, gone(parts.length, 'part')))) return;
      undone(name, doing(() => places.removeProject(id)));
    };
    // Made by the agent's own act at the end of the tree, where the person sees it, and named at once: what they type is kept as typed.
    const lineOfProject = (id: string) => document.querySelector<HTMLElement>(`.mf-projects [data-line="${CSS.escape(projectLine(id))}"]`);
    const newProject = async () => {
      app.openView('projects');
      const made = await addProject({
        places,
        acts: helper.app.acts,
        here: { project: places.part.id, open: true },
        // Once its line is drawn, it is brought into sight under the question.
        name: async (one) => {
          await new Promise((drawn) => requestAnimationFrame(drawn));
          lineOfProject(one.id)?.scrollIntoView({ block: 'nearest' });
          return askWords({ title: `A new project in ${places.workspace.name}`, label: 'Name', value: one.name, does: 'Name it', refuse: (said) => places.refuses(said, places.projects, one.id) });
        },
      });
      if (typeof made === 'string') return void app.toasts.add(made, { kind: 'error' });
      lineOfProject(made.id)?.focus();
      const back = () => {
        const why = doing(() => places.removeProject(made.id));
        if (typeof why === 'string') app.toasts.add(why, { kind: 'error' });
      };
      app.toasts.add(`${made.name} was added`, { action: { label: 'Undo', run: back } });
    };
    app.commands.add({ id: 'project.new', name: 'New project…', run: () => void newProject() });
    app.commands.add({ id: 'projects.search', name: 'Search projects', run: () => void (app.openView('projects'), requestAnimationFrame(() => focusOutlineSearch(PROJECTS))) });
    app.commands.add({ id: 'project.rename', name: 'Rename this project…', run: () => renameProject() });
    app.commands.add({ id: 'project.remove', name: 'Delete this project…', run: () => void removeProject() });
    /** With all its parts, to the end of another workspace, by its name: there is Undo after. */
    const moveProject = (of = places.project, to?: string) => {
      const others = places.workspaces.filter((one) => !one.projects.some((each) => each.id === of.id));
      if (!others.length) return say('There is no other workspace to move it to. Make one first.');
      const go = (id: string) => {
        const back = doing(() => places.moveProject(of.id, id));
        if (typeof back === 'string') app.toasts.add(back, { kind: 'error' });
        else app.toasts.add(`${of.name} was moved to ${places.workspaces.find((one) => one.id === id)!.name}`, { action: { label: 'Undo', run: () => staying(back) } });
      };
      if (to) return go(to);
      const named = (name: string) => others.find((one) => one.name.toLowerCase() === name.trim().toLowerCase());
      void askWords({ title: `Move ${of.name} to another workspace`, label: 'Workspace', value: others[0]!.name, does: 'Move', says: `One of ${others.map((one) => one.name).join(', ')}.`, refuse: (name) => (named(name) ? null : `There is no other workspace called ${name.trim()}.`) }).then((name) => name && go(named(name)!.id));
    };
    app.commands.add({ id: 'project.move', name: 'Move this project to another workspace…', paletteOnly: true, run: () => moveProject() });
    app.commands.add({ id: 'workspace.new', name: 'New workspace…', run: () => void named('A new workspace', 'Create', '', places.workspaces, '', (name) => staying(() => places.addWorkspace(name))) });
    const renameWorkspace = ({ id, name: was } = places.workspace) => void named(`Rename ${was}`, 'Rename', was, places.workspaces, id, (name) => places.renameWorkspace(name, id));
    const removeWorkspace = async ({ id, name, projects } = places.workspace) => {
      if (places.workspaces.length > 1 && !(await sure(name, gone(projects.length, 'project')))) return;
      undone(name, doing(() => places.removeWorkspace(id)));
    };
    app.commands.add({ id: 'workspace.remove', name: 'Delete this workspace…', paletteOnly: true, run: () => void removeWorkspace() });
    app.commands.add({ id: 'workspace.rename', name: 'Rename this workspace…', run: () => renameWorkspace() });
    app.commands.add({ id: 'places.open', name: 'Workspaces', run: () => document.querySelector<HTMLElement>('.mf-places button')?.click() });
    bind({ 'alt+w': 'places.open', 'alt+shift+k': 'projects.search', 'alt+shift+n': 'project.new', 'alt+shift+m': 'project.rename', 'alt+shift+delete': 'project.remove', 'alt+shift+t': 'part.new', 'alt+shift+s': 'workspace.new', 'alt+shift+e': 'workspace.rename' });
    /** Where both the person and a newer version renamed a project or a part that ships: which of the two names it keeps. */
    const nameUpdate = (kind: 'part' | 'project', id: string) => {
      const now = places.renamed(kind, id);
      return now === null ? [] : [{ id: 'take-name', label: `Take theirs: ${now}`, run: () => places.settleName(kind, id, true) }, { id: 'keep-name', label: 'Keep my name', run: () => places.settleName(kind, id, false) }, { kind: 'separator' as const }];
    };
    // The projects of the one that is open are in the tree, and here are the workspaces alone.
    app.menus.add({
      id: 'places',
      title: 'Workspaces',
      items: () => [
        ...places.workspaces.map(({ id, name }) => ({ id: `w-${id}`, label: name, checked: id === places.workspace.id, run: () => staying(() => places.goWorkspace(id)) })),
        { kind: 'separator' },
        { id: 'new-workspace', command: 'workspace.new' },
        { id: 'rename-workspace', command: 'workspace.rename' },
        ...(places.workspaces.length > 1 ? [{ id: 'remove-workspace', label: 'Delete this workspace…', danger: true, run: () => void removeWorkspace() }] : []),
      ],
    });
    app.menus.add({
      id: 'project',
      title: 'A project',
      items: (line) => {
        const of = places.projects.find(({ id }) => id === projectOf(line)) ?? places.project;
        return [
          ...nameUpdate('project', of.id),
          { id: 'rename', label: 'Rename…', run: () => renameProject(of) },
          { id: 'add', label: 'Add', items: [adding(() => staying(() => places.go(of.id)), 'part.new', 'Part…'), { kind: 'separator' }, ...addIn(() => staying(() => places.go(of.id))), { kind: 'separator' }, adding(() => {}, 'project.new', 'Project…')] },
          ...(places.workspaces.length > 1 ? [{ id: 'move', label: 'Move to', items: places.workspaces.filter((one) => one.id !== places.workspace.id).map(({ id, name }) => ({ id: `to-${id}`, label: name, run: () => moveProject(of, id) })) }] : []),
          { kind: 'separator' },
          { id: 'remove', label: 'Delete…', danger: true, run: () => void removeProject(of) },
        ];
      },
    });
    // Something new of the project: it is named, put beside what is open or in the folder asked for, and opened.
    const WHAT: Partial<Record<Kind, [string, string]>> = { folder: ['A new folder', 'Folder'], assembly: ['A new assembly file', 'program.s'], shader: ['A new shader', 'picture.glsl'], recipe: ['A new recipe', 'recipe.rf'], program: ['A new program', 'program.py'] };
    const create = async (kind: Kind, into = bench.tree.get(bench.chosen)?.in ?? null) => {
      const [title, value] = WHAT[kind]!;
      const name = await askWords({ title, label: 'Name', value, does: 'Create', refuse: (one) => bench.tree.refuses(one, into) });
      if (!name) return;
      const made = bench.tree.add(kind, name, into);
      if (kind !== 'folder') reveal(made.id);
    };
    const lesson = async () => {
      const title = await askWords({ title: 'A new lesson', label: 'What is it about?', value: '', does: 'Create', refuse: (one) => bench.tree.refuses(one, null) });
      if (!title) return;
      const made = bench.tree.addLesson({ title, text: '', files: [{ kind: bench.code && isCode(bench.code) ? bench.code.kind : 'assembly', text: '' }] });
      reveal(made.id);
      app.openView('lesson');
    };
    const rename = async (one: Component | null) => {
      if (!one) return say('Choose something under Projects first.');
      const name = await askWords({ title: `Rename ${one.name}`, label: 'Name', value: one.name, does: 'Rename', refuse: (said) => bench.tree.refuses(said, one.in, one.id) });
      if (name) bench.tree.rename(one.id, name);
    };
    const copy = (one: Component | null) => {
      const made = one && bench.tree.copy(one.id);
      if (made) reveal(made.id);
      else say('Only code is copied.');
    };
    const remove = (one: Component | null) => {
      if (!one) return say('Choose something under Projects first.');
      const { tree } = bench;
      const taken = tree.remove(one.id);
      if (typeof taken === 'string') app.toasts.add(taken, { kind: 'error' });
      else app.toasts.add(`${one.name} was deleted`, { action: { label: 'Undo', run: () => tree.putBack(taken) } });
    };
    /** Where things of the open part may go: the top of it, a folder of it that is in none of them, and another part of its project,
     *  each with its name. */
    const placesFor = (ones: readonly Component[]) => {
      const inside = new Set(ones.flatMap((one) => [one.id, ...bench.tree.listed(one.id).map((each) => each.id)]));
      const folders = bench.tree.listed().filter((each) => each.kind === 'folder' && !inside.has(each.id) && !ones.every((one) => one.in === each.id));
      return [
        ...(ones.every((one) => one.in === null) ? [] : [{ id: 'top', name: `The top of ${places.part.name}`, part: places.part, into: null }]),
        ...folders.map((each) => ({ id: each.id, name: each.name, part: places.part, into: each.id })),
        ...places.project.parts.filter((each) => each.id !== places.part.id).map((each) => ({ id: `part-${each.id}`, name: each.name, part: each, into: null })),
      ];
    };
    /** Several are moved together in the order they are drawn, as one change that one Undo puts back. */
    const moveTo = (ones: readonly Component[], to: { name: string; part: Part; into: string | null }) => {
      const back = moveIn(treeOf, places.part, ones.map((one) => one.id), to.part, to.into);
      if (typeof back === 'string') return app.toasts.add(back, { kind: 'error' });
      bench.tell();
      app.toasts.add(`${ones.length === 1 ? ones[0]!.name : `${ones.length} things`} ${ones.length === 1 ? 'was' : 'were'} moved to ${to.name}`, { action: { label: 'Undo', run: () => (back(), bench.tell()) } });
    };
    /** What is moved: the things of the open part chosen together where `one` is among them, or `one` alone. */
    const movedWith = (one: Component): Component[] => {
      const all = chosenLines.map(ofLine).filter((each) => each.part === places.part.id && each.component && !each.output).map((each) => bench.tree.get(each.component)!).filter(Boolean);
      return all.length > 1 && all.some((each) => each.id === one.id) ? all : [one];
    };
    const moveThing = async (one: Component | null) => {
      if (!one) return say('Choose something under Projects first.');
      const ones = movedWith(one);
      const all = placesFor(ones);
      if (!all.length) return say('There is nowhere else in this project to move it to.');
      const named = (name: string) => all.find((each) => each.name.toLowerCase() === name.trim().toLowerCase());
      const name = await askWords({ title: `Move ${ones.length === 1 ? one.name : `${ones.length} things`}`, label: 'To', value: all[0]!.name, does: 'Move', says: `A folder, the top of the part or another part: ${all.map((each) => each.name).join(', ')}.`, refuse: (said) => (named(said) ? null : `There is nowhere called ${said.trim()} to move it to.`) });
      if (name) moveTo(ones, named(name)!);
    };
    const chosenNow = () => bench.tree.get(bench.chosen);
    app.commands.add({ id: 'new.assembly', name: 'New assembly file…', run: () => void create('assembly') });
    app.commands.add({ id: 'new.shader', name: 'New shader…', run: () => void create('shader') });
    app.commands.add({ id: 'new.recipe', name: 'New recipe…', run: () => void create('recipe') });
    app.commands.add({ id: 'new.program', name: 'New program…', run: () => void create('program') });
    app.commands.add({ id: 'new.lesson', name: 'New lesson…', run: () => void lesson() });
    app.commands.add({ id: 'new.notebook', name: 'New notebook…', run: () => void (async () => {
      const title = await askWords({ title: 'A new notebook', label: 'What is it about?', value: '', does: 'Create', refuse: (one) => bench.tree.refuses(one, null) });
      if (!title) return;
      const made = bench.tree.add('lesson', title, null, { text: '', book: true });
      bench.open(made.id);
      app.openView('notebook');
    })() });
    app.commands.add({ id: 'notebook.open', name: 'See this as a notebook', run: () => app.openView('notebook') });
    app.commands.add({ id: 'new.folder', name: 'New folder…', run: () => void create('folder') });
    app.commands.add({ id: 'component.rename', name: 'Rename what is open…', run: () => void rename(chosenNow()) });
    app.commands.add({ id: 'component.copy', name: 'Copy what is open', run: () => copy(chosenNow()) });
    app.commands.add({ id: 'component.remove', name: 'Delete what is open', run: () => remove(chosenNow()) });
    app.commands.add({ id: 'component.move', name: 'Move what is open…', paletteOnly: true, run: () => void moveThing(chosenNow()) });
    bind({ 'alt+shift+1': 'new.assembly', 'alt+shift+2': 'new.shader', 'alt+shift+3': 'new.folder', 'alt+shift+4': 'new.recipe', 'alt+shift+x': 'new.program', 'alt+shift+9': 'new.lesson', 'alt+shift+0': 'new.notebook', 'alt+m': 'notebook.open', 'alt+shift+h': 'panel.notebook', 'alt+shift+i': 'panel.artifacts', 'alt+shift+d': 'component.copy' });
    bind({ f2: 'component.rename', delete: 'component.remove' }, 'not-typing');
    const NEW = { assembly: 'Assembly file…', shader: 'Shader…', recipe: 'Recipe…', program: 'Program…', folder: 'Folder…' } as const;
    const KINDS = ['assembly', 'shader', 'recipe', 'program', 'folder'] as const;
    const newIn = (into?: string | null) => KINDS.map((kind) => ({ id: `new-${kind}`, label: NEW[kind], run: () => void create(kind, into) }));
    /** A line that adds something, where `first` has gone to: a project, or a part of one. */
    const adding = (first: () => void, command: string, label: string) => ({ id: command.replace('.', '-'), label, run: () => (first(), app.commands.get(command)!.run()) });
    const addIn = (first: () => void) => [adding(first, 'new.lesson', 'Lesson…'), adding(first, 'new.notebook', 'Notebook…'), ...KINDS.map((kind) => ({ id: `new-${kind}`, label: NEW[kind], run: () => (first(), void create(kind, null)) }))];
    // A line of another part is of that one: it is gone to first.
    const lineMenu = (line: string | null) => {
      const { part, component } = ofLine(line ?? '');
      return { component, there: (work: (one: Component | null) => void) => () => (places.goTo(part), work(bench.tree.get(component))) };
    };
    app.menus.add({
      id: 'component',
      title: 'A component',
      items: (line) => {
        const { component, there } = lineMenu(line);
        const one = ofLine(line ?? '').part === places.part.id ? bench.tree.get(component) : null;
        const folder = one?.kind === 'folder';
        return [
          ...(one && (folder || isCode(one) || one.kind === 'lesson') ? [{ id: 'notebook', label: 'See as a notebook', run: there((each) => {
            const first = each?.kind === 'folder' ? bench.tree.children(each.id).find((inside) => inside.kind === 'lesson' || isCode(inside)) : each;
            if (!first) return say('There is nothing in this folder yet.');
            bench.open(first.id);
            app.openView('notebook');
          }) }] : []),
          ...(folder ? [{ id: 'add', label: 'Add', items: newIn(component) }] : [{ id: 'open', label: 'Open', run: there((each) => each && reveal(each.id)) }]),
          { kind: 'separator' },
          { id: 'rename', label: 'Rename…', run: there((each) => void rename(each)) },
          ...(isCode(one) ? [{ id: 'copy', label: 'Copy', run: there(copy) }] : []),
          ...(one && placesFor(movedWith(one)).length ? [{ id: 'move', label: movedWith(one).length > 1 ? `Move ${movedWith(one).length} to` : 'Move to', items: placesFor(movedWith(one)).map((to) => ({ id: `to-${to.id}`, label: to.name, run: () => moveTo(movedWith(one), to) })) }] : []),
          ...(one?.kind === 'conversation' ? [] : [{ id: 'remove', label: 'Delete', danger: true, run: there(remove) }]),
        ];
      },
    });
    app.menus.add({
      id: 'part',
      title: 'A part',
      items: (line) => {
        const { there } = lineMenu(line);
        return [
          ...nameUpdate('part', ofLine(line ?? '').part),
          { id: 'rename', label: 'Rename…', run: () => renamePart(ofLine(line ?? '').part) },
          { id: 'add', label: 'Add', items: [...addIn(there(() => {})), { kind: 'separator' }, adding(there(() => {}), 'part.new', 'Part…')] },
          { kind: 'separator' },
          { id: 'remove', label: 'Delete', danger: true, run: () => removePart(ofLine(line ?? '').part) },
        ];
      },
    });
    // Code from an answer goes into the file of its kind that is open, or into a new one where there is none.
    const put = (kind: Code, ending?: string) => (code: string) => {
      const open = bench.shown[kind];
      const into = open && (!ending || open.name.endsWith(`.${ending}`)) ? open : bench.tree.add(kind, ending ? `program.${ending}` : '', open?.in ?? null);
      const was = bench.codeOf(into.id);
      const write = (text: string) => {
        bench.write(into.id, text);
        if (bench.shader?.id === into.id) void picture.write(text);
      };
      reveal(into.id);
      write(code);
      app.toasts.add(`The code is in ${into.name}`, { action: { label: 'Undo', run: () => write(was) } });
    };
    panel('ask', () => (
      <AskSection>
      <Chat
        helper={helper}
        places={[
          { langs: ['asm', 'assembly', 'riscv', 'risc-v', 's'], label: 'Put this in Assembly', put: put('assembly') },
          { langs: ['glsl', 'shader'], label: 'Put this in Shader', put: put('shader') },
          { langs: ['rf', 'recipe', 'rocketfactory'], label: 'Put this in the recipe', put: put('recipe') },
          ...Object.entries(LANGUAGES).map(([ending, { id }]) => ({ langs: [id, ending, ...(ending === 'cpp' ? ['c++'] : [])], label: 'Put this in a program', put: put('program', ending) })),
        ]}
        sees={() => seenPages(bench)}
        starters={() => {
          // What fits what is open: a blank tab in front, else the piece in focus and its line, else the lesson's words.
          const tab = frontTab();
          if (tab && !held[tab]) return startersFor('blank', null);
          const now = focus.now;
          const step = now?.ran ? standingAt(now.ran, now.step ?? 0)?.line ?? null : null;
          return startersFor(now?.kind ?? (bench.lesson ? 'words' : 'blank'), step);
        }}
        onSees={(id) => reveal(id)}
        onMade={(one) => {
          // It becomes part of the project as it is first opened, and is there from then on: pressed again, wherever it was put, it
          // is opened the same way, in the part it is in.
          const had = madeOf(one.id);
          if (had) return opened(had.part, had.one);
          if (one.lesson)
            return void call<{ text: string }>('GET', `/ask/read/${one.id}`).then(
              ({ text }) => {
                const lesson = lessonOf(text, one.name);
                // Where the agent named a part, it goes there and nowhere else; where it named none, to the part that is open.
                const place = lesson.at ? placeOf(places, treeOf, lesson.at) : { part: places.part, folder: null };
                if (typeof place === 'string') return void app.toasts.add(place, { kind: 'error' });
                const asked = places.part;
                places.goTo(place.part.id);
                // Its name is put into the convention, numbered by its place at the end of the lessons where it goes.
                const title = lessonNamed(bench.tree, place.folder, lesson.title);
                opened(place.part, bench.tree.addLesson({ ...lesson, title }, one.id, place.folder), asked);
                if (title !== lesson.title) app.toasts.add(`“${lesson.title}” is called “${title}” here, as names are written in Moonforge`);
              },
              (error: Error) => app.toasts.add(error.message, { kind: 'error' }),
            );
          void call<{ at: string }>('POST', `/ask/show/${one.id}`)
            .then(({ at }) => fetch(at))
            .then((page) => (page.ok ? page.text() : Promise.reject(new Error('That page could not be opened.'))))
            .then((text) => reveal(bench.tree.add('simulation', one.name, null, { from: one.id, text }).id))
            .catch((error: Error) => app.toasts.add(error.message, { kind: 'error' }));
        }}
        none={<p>This is the page alone, with no server behind it, so there is nobody to ask. Open Moonforge from the Start menu, or with <code>./moonforge open</code>.</p>}
        out={<p>This page is not signed in. Open Moonforge from the Start menu, or with <code>./moonforge open</code>.</p>}
      />
      </AskSection>
    ));
    /** Ask on the page: a section of its own over the work, its name at its head and what it sees under it. */
    function AskSection({ children }: { children: ComponentChildren }) {
      useHeard(helper.listen);
      useHeard(bench.listen);
      if (!paged()) return <>{children}</>;
      const title = helper.on && (helper.programs.find((one) => one.name === helper.on?.program)?.title ?? helper.on.program);
      return (
        <div class="pg-ask">
          {/* What it sees heads it; its name is the top row's Ask, which opens and closes it. */}
          {helper.on && (
            <header class="pg-ask-head" aria-label="What Ask sees">
              <Sees how={helper.how} title={title ?? ''} sees={seenPages(bench)} onSees={(id) => reveal(id)} />
            </header>
          )}
          <div class="pg-ask-body">{children}</div>
        </div>
      );
    }
    panel('made', () => <Simulation app={app} bench={bench} />);
    if (!SEE || SEE === 'ask') helper.arrived(arrived);
    // On the page nothing is drawn as it is typed: a shader written is marked changed, and drawn as it is run.
    bench.onWritten = (id, text) => {
      if (!paged()) return void (id === bench.shader?.id && picture.write(text));
      if (id !== bench.shader?.id || bench.stale.has(id)) return;
      bench.stale.add(id);
      bench.tell();
    };
    bench.onRun = (id) => {
      if (id !== bench.shader?.id) return;
      bench.stale.delete(id);
      const drawn = picture.write(bench.codeOf(id));
      bench.tell();
      return drawn;
    };

    /** The widget each kind of component is itself in. What a file comes to is opened by whoever wants to see it, and not with the file. */
    const SEEN: Readonly<Record<Kind, readonly string[]>> = { folder: [], lesson: ['lesson'], assembly: ['assembly'], shader: ['shader'], recipe: ['recipe'], program: ['program'], simulation: ['made'], artifact: ['artifacts'], conversation: ['ask'] };
    let pictured = bench.shader?.id;
    let reads: Parameters<Picture['reads']>[0] = null;
    /** Every widget that has something of a kind of file in it, and nothing where a project has none of that kind. */
    const OF: Readonly<Record<Code, readonly string[]>> = { assembly: ['registers', 'time', 'assembly'], shader: ['sliders', 'picture', 'shader'], recipe: ['steps', 'tune', 'canvas', 'recipe'], program: ['output', 'program'] };
    /** Whether a notebook is in front: then what is chosen in the project is seen in it, and not beside it. */
    const inNotebook = () => (paged() ? frontTab() !== null : groupOf(app.dock.root, 'notebook')?.active === 'notebook');
    const show = (one: Component | null, apart = false) => {
      if (!one) return;
      if (!apart && inNotebook() && (isCode(one) || one.kind === 'lesson')) return;
      // On the page a lesson is its notebook, and nothing else opens with it.
      if (!apart && paged() && (one.kind === 'lesson' || one.kind === 'folder')) return app.openView('notebook');
      // A notebook is opened as what it is, and its line in the tree says which that is.
      if (!apart && bench.tree.isBook(one)) return app.openView('notebook');
      // A lesson opens with the code beside it, and one with none, such as one in a language nothing here runs, alone.
      const own = one.kind === 'lesson' && !isOwn(one) && one.in !== null ? bench.tree.beside(one, CODES) : null;
      const shows = one.kind === 'lesson' ? [...(own ? SEEN[own.kind] : []), 'lesson'] : SEEN[one.kind];
      // What is open stays open: only the person closes a widget, or going to a project that has nothing for it.
      for (const id of shows) app.openView(id);
      // Opening a view gives the keyboard to the first thing in it a frame later; with code, it is the code that is wanted.
      if (isCode(one)) requestAnimationFrame(() => focusLater(() => firstShownStop(document.body, '.mf-code textarea')));
    };
    /** What was made of something the agent attached, in whichever part it is, the open one looked in first. */
    const madeOf = (from: string): { part: Part; one: Component } | null => {
      const parts = [places.part, ...places.workspaces.flatMap((each) => each.projects).flatMap((each) => each.parts).filter((each) => each.id !== places.part.id)];
      for (const part of parts) {
        const one = treeOf(part).all.find((each) => each.from === from);
        if (one) return { part, one };
      }
      return null;
    };
    /** Opens what was made of an attachment, in its part: a lesson in the Lesson with its first file, a page as itself. Where that is
     *  another part than the one it was asked in, whose conversation has the rest of what was made, the way back is offered. */
    const opened = (part: Part, one: Component, asked = places.part) => {
      places.goTo(part.id);
      const called = one.kind === 'folder' || one.kind === 'simulation' || isOwn(one) ? one.name : (bench.tree.get(one.in)?.name ?? one.name);
      if (asked.id !== part.id) app.toasts.add(`${called} is in ${places.ownerOf(part.id).name}, ${part.name}`, { action: { label: 'Back to the conversation', run: () => (places.goTo(asked.id), app.openView('ask')) } });
      const tree = bench.tree;
      const inside = one.kind === 'folder' ? tree.children(one.id) : [];
      const first = one.kind === 'folder' ? (inside.find(isCode) ?? inside.find((each) => each.kind === 'lesson') ?? null) : one;
      if (!first) return say('There is nothing in it any more.');
      reveal(first.id);
      if (first.kind === 'lesson' || inside.some((each) => each.kind === 'lesson')) app.openView(paged() ? 'notebook' : 'lesson');
    };
    /** Runs the cell in focus on the page; beside the panels, the program, or the run to its end. False where nothing runs. */
    function runCell(): boolean {
      if (paged() && focus.run()) return true;
      if (bench.source) return (app.run('program.run'), true);
      if (bench.code?.kind === 'assembly' && bench.run.timeline) return (bench.run.timeline.seek(bench.steps, true), true);
      return false;
    }
    /** Opens something of the project; `apart`, by itself also where a notebook is in front. */
    function reveal(id: string, apart = false): void {
      bench.open(id);
      show(bench.tree.get(id), apart);
    }
    bench.listen(() => {
      titled('assembly', bench.assembly?.name);
      titled('shader', bench.shader?.name);
      titled('recipe', bench.recipe?.name);
      titled('program', bench.source?.name);
      const { folder, lesson: read, files } = bench.folder;
      // On the page each tab is titled by the lesson it holds (as each comes to hold it); beside the panels by what is open.
      if (!paged()) titled('notebook', folder?.name ?? read?.name ?? files[0]?.name);
      titled('made', bench.simulation?.name);
      // The picture after the step that is looked at, for a shader to read.
      const seen = bench.kitchen.now?.picture ?? null;
      if (seen !== reads) picture.reads((reads = seen));
      if (bench.shader?.id === pictured) return;
      pictured = bench.shader?.id;
      if (bench.shader) void picture.write(bench.codeOf(bench.shader.id));
    });
    bench.tell();
    const go = (by: number) => {
      // On the page, at the end of a part's lessons, on is the next part's first, and back the part before's.
      const lessons = bench.lessons;
      const at = lessons.findIndex((one) => one.id === bench.lesson?.id);
      const parts = places.project.parts;
      const part = parts[parts.findIndex((one) => one.id === places.part.id) + by];
      if (paged() && (at < 0 || at + by < 0 || at + by >= lessons.length) && part) {
        places.goTo(part.id);
        return void requestAnimationFrame(() => pageNow()?.querySelector('.pg-main > .nb')?.scrollTo({ top: 0 }));
      }
      bench.go(by);
      show(bench.code);
      if (paged()) requestAnimationFrame(() => pageNow()?.querySelector('.pg-main > .nb')?.scrollTo({ top: 0 }));
    };
    const check = async () => {
      const { lab, code } = bench;
      if (!lab) return say('There is nothing to check: this file has no lesson beside it.');
      if (lab.kind === 'assembly') return bench.checkProgram();
      if (lab.kind === 'program') {
        if (!lab.tests && !lab.expect) return say('There is nothing to get right here: run it and look.');
        const came = await bench.runProgram(true);
        if (came && bench.lab === lab) bench.said(answerOf(lab, came));
        return;
      }
      if (bench.shaderProblems.length) return bench.said({ right: false, says: 'Mend what is marked in the code first.' });
      show(code);
      // The picture is drawn where it is seen: it is looked at there.
      if (lab.kind === 'shader') app.openView('picture');
      // Checked, a shader is drawn from its code as it is, as a run would, and what is looked at is that drawing, not the one before it.
      if (lab.kind === 'shader' && code) await bench.onRun(code.id);
      const dots = lab.kind === 'shader' && lab.check ? await picture.dots() : null;
      if (lab.kind !== 'shader' || !lab.check) return say('There is nothing to get right here: try it and look.');
      // What was drawn and looked at is of the code checked: where another cell was gone into meanwhile, it is said of none.
      if (bench.code !== code) return;
      bench.said(dots ? lab.check(dots) : { right: false, says: 'There is no picture yet to look at. Open the Picture panel and try again.' });
    };
    const fresh = () => {
      const { code } = bench;
      if (!code) return say('There is no code open.');
      const put = (text: string) => (code.kind === 'shader' ? onCode(text) : bench.write(code.id, text));
      const was = bench.codeOf(code.id);
      put(bench.tree.came(code.id));
      app.toasts.add(`${code.name} is as it came`, { action: { label: 'Undo', run: () => put(was) } });
    };

    app.commands.add({ id: 'lab.next', name: 'Next lesson', run: () => go(1) });
    app.commands.add({ id: 'lab.back', name: 'Lesson before', run: () => go(-1) });
    app.commands.add({ id: 'lab.check', name: 'Check my answer', run: () => void check().catch((error: Error) => app.toasts.add(error.message, { kind: 'error' })) });
    // A cell run and shown, with no score: the piece in focus on the page; beside the panels, the program, or the run to its end.
    app.commands.add({ id: 'cell.run', name: 'Run this cell', run: () => void (runCell() || say('There is nothing here to run.')) });
    bench.programs.stands = stands;
    bench.programs.here = { wgsl: (code) => compute(code, card) };
    let able: Promise<string[]> | null = null;
    bench.programs.runner = arrived.how === 'in' ? {
      // Looked at anew each time the app is opened, so that what is installed meanwhile is used.
      ready: async (language) => (await (able ??= call<{ ready: string[] }>('GET', '/run').then(({ ready }) => ready).catch((error) => ((able = null), Promise.reject(error as Error))))).includes(language),
      send: (said) => call('POST', '/run', said),
      ask: (what, says) => askSure({ title: what === 'first' ? 'Run programs on this computer?' : what === 'gpu' ? 'Let it use the graphics card?' : 'Run it with no wall?', says, does: 'Run it' }),
    } : null;
    // A pack installed or removed changes what can be run here: it is asked again before the next run.
    if (toolPacks) toolPacks.changed = () => void (able = null);
    const packHere = () => (bench.source && toolPacks ? toolPacks.forLanguage(languageNamed(bench.source.name).id) : null);
    const packFailed = (error: Error) => app.toasts.add(error.message, { kind: 'error' });
    app.commands.add({ id: 'pack.install', name: 'Install what this lesson runs on', run: () => {
      const pack = packHere();
      if (!pack) return say('This lesson needs nothing more to run.');
      if (pack.state !== 'offered') return say(pack.state === 'installed' ? `${pack.title} is installed already.` : pack.state === 'installing' ? 'It is being installed.' : (pack.why ?? 'It cannot be installed on this computer.'));
      app.openView('output');
      void toolPacks!.install(pack.id).catch(packFailed);
    } });
    app.commands.add({ id: 'pack.remove', name: 'Remove what this lesson runs on', run: () => {
      const pack = packHere();
      if (!pack || pack.state !== 'installed') return say('Nothing this lesson runs on is installed.');
      void toolPacks!.remove(pack.id).catch(packFailed);
    } });
    app.commands.add({ id: 'program.run', name: 'Run the program', run: () => {
      if (!bench.source) return say('This part has no program to run.');
      app.openView('output');
      void bench.runProgram();
    } });
    bind({ 'alt+r': 'program.run', 'alt+shift+y': 'panel.program', 'alt+shift+u': 'panel.output' });
    app.commands.add({ id: 'lab.fresh', name: 'Put this file back as it came', run: fresh });
    app.commands.add({ id: 'ask.open', name: 'Ask an agent', run: () => app.openView('ask') });
    app.commands.add({ id: 'ask.shown', name: 'What the agent is shown', run: () => (app.openView('ask'), helper.showScreen(true)) });
    // The agent line's two (ask/agentline.tsx), each asked first.
    app.commands.add({ id: 'ask.switch', name: 'Switch agent…', run: () => void (helper.on ? (app.openView('ask'), requestAnimationFrame(switchAgent)) : say('No agent is connected.')) });
    app.commands.add({ id: 'ask.disconnect', name: 'Disconnect the agent', run: () => void (helper.on ? disconnect(helper) : say('No agent is connected.')) });
    bind({ [SWITCH_KEYS]: 'ask.switch', [DISCONNECT_KEYS]: 'ask.disconnect' });
    bind({ 'alt+a': 'ask.open', 'alt+j': 'panel.projects', 'alt+shift+5': 'panel.recipe', 'alt+shift+6': 'panel.canvas', 'alt+shift+7': 'panel.steps', 'alt+shift+8': 'panel.tune' });
    transportCommands(app, bench.run, 'transport');
    playedCommands(app, say);
    bind(PLAYED_KEYS);
    app.commands.add({ id: 'transport.start', name: 'Back to the start', run: () => bench.run.timeline!.seek(0, true) });
    bind({ 'mod+enter': 'cell.run', 'mod+shift+enter': 'lab.check', 'alt+n': 'lab.next', 'alt+b': 'lab.back', 'alt+shift+r': 'lab.fresh', 'alt+p': 'transport.play', 'alt+.': 'transport.step', 'alt+,': 'transport.back', 'alt+home': 'transport.start', 'alt+=': 'transport.faster', 'alt+-': 'transport.slower' });
    const apart = (panel: string, way: 'window' | 'browser') => void openApart(panel, way).catch((error: Error) => app.toasts.add(error.message, { kind: 'error' }));
    const big = (panel: string) => {
      const seen = () => document.getElementById(`view-${panel}`);
      const there = seen()?.checkVisibility() ?? false;
      if (!there) app.openView(panel);
      // Only a press may put something on the whole screen, and this one is over by the time a closed widget is there.
      if (there) enterBig(seen());
      else say('It is open now: press it once more for the whole screen');
    };
    const lines = (panel: string) => [
      ...(GRAPHIC.includes(panel) ? [{ id: `${panel}-full`, label: 'Full screen', run: () => big(panel) }] : []),
      { id: `${panel}-window`, label: 'Open in its own window', run: () => apart(panel, 'window') },
      { id: `${panel}-browser`, label: 'Open in the browser', run: () => apart(panel, 'browser') },
    ];
    app.tabLines.add({ id: 'apart', items: (view) => (info.panels.some((one) => one.id === view) ? lines(view) : []) });
    // What there is to see of what is open, and then every panel that is.
    const graphic = () => (bench.code?.kind === 'recipe' ? 'canvas' : bench.chosen === bench.simulation?.id && bench.simulation ? 'made' : bench.shader ? 'picture' : bench.recipe ? 'canvas' : 'made');
    app.menus.add({
      id: 'apart',
      title: 'Open in another window',
      items: () => {
        const open = info.panels.filter((one) => one.id !== graphic() && shownIn(app.dock.root).includes(one.id) && !GRAPHIC.includes(one.id));
        return [graphic(), ...GRAPHIC.filter((one) => one !== graphic() && shownIn(app.dock.root).includes(one)), ...open.map((one) => one.id)].flatMap((id) => [{ kind: 'heading' as const, label: home(id).title }, ...lines(id)]);
      },
    });
    // The one that is before the person, where one is: a simulation stays in sight while something else is worked on.
    const inSight = () => [graphic(), ...GRAPHIC].find((one) => document.getElementById(`view-${one}`)?.checkVisibility()) ?? graphic();
    app.commands.add({ id: 'see.full', name: 'Full screen', run: () => big(inSight()) });
    app.commands.add({ id: 'see.window', name: 'Open the picture in its own window', run: () => apart(graphic(), 'window') });
    app.commands.add({ id: 'see.browser', name: 'Open the picture in the browser', run: () => apart(graphic(), 'browser') });
    bind({ 'alt+enter': 'see.full', 'alt+o': 'see.window', 'alt+shift+o': 'see.browser' });
    // The layout as it was left is left alone, but for a panel that has come since: it is put in its place once, in front.
    const here = keptStore();
    const laid = here.read('moonforge.layout');
    if (!SEE && laid !== '5') {
      here.write('moonforge.layout', '5');
      requestAnimationFrame(() => {
        // The page came once, in place of the panels as they lay: they are one choice away in View.
        if (paged()) return app.setDock(() => pageDock());
        if (laid === '3' || laid === '4') return;
        if (!groupOf(app.dock.root, 'projects')) app.openView('projects');
        // Beside the lesson, which stays in front; a layout with no lesson open has it where it is.
        const beside = groupOf(app.dock.root, 'lesson');
        if (beside) app.setDock((was) => activate(move(was, 'projects', beside.id, 'center', 1), 'lesson'));
      });
    }

    // Where each row's chosen tab is, for the band's cut (app.css): told while the gliding mark moves, and as rows change or scroll.
    let gliding = 0;
    const placeCuts = () => {
      for (const row of document.querySelectorAll<HTMLElement>('.mg-workbench .mg-tabbar .mg-tabs')) {
        const mark = row.querySelector<HTMLElement>(':scope > .mg-tab-mark');
        const at = mark?.getBoundingClientRect();
        const box = row.getBoundingClientRect();
        if (!at || !at.width) continue;
        row.style.setProperty('--mf-mark-x', `${at.left - box.left}px`);
        row.style.setProperty('--mf-mark-y', `${at.top - box.top}px`);
        row.style.setProperty('--mf-mark-w', `${at.width}px`);
        row.style.setProperty('--mf-mark-h', `${at.height}px`);
      }
    };
    const followCuts = () => {
      const until = performance.now() + 400;
      cancelAnimationFrame(gliding);
      const frame = () => (placeCuts(), performance.now() < until && (gliding = requestAnimationFrame(frame)));
      gliding = requestAnimationFrame(frame);
    };
    app.listen(followCuts);
    addEventListener('resize', followCuts);
    document.addEventListener('scroll', (event) => (event.target as Element).matches?.('.mg-tabs') && placeCuts(), true);
    followCuts();
    // On the page its tabs are the top of the window: the row's empty part moves the desktop window, as its bar did.
    const dragged = () => {
      const pages = paged() ? pagesOf(app.dock) : null;
      document.querySelectorAll('.mg-tabbar[data-drag-region]').forEach((one) => one.removeAttribute('data-drag-region'));
      if (pages) document.querySelector(`[data-group="${CSS.escape(pages.id)}"] > .mg-tabbar`)?.setAttribute('data-drag-region', '');
    };
    app.listen(() => requestAnimationFrame(dragged));
    requestAnimationFrame(dragged);
    // On the page Ctrl+\ folds the index away to the left and back, with a slide, and the page is never folded itself: the kit's own
    // fold is kept for the panels as they were. Which way the index stands is kept.
    const INDEX = 'moonforge.index';
    const markIndex = () => (paged() && kept.read(INDEX) === 'folded' ? (document.documentElement.dataset.index = 'folded') : delete document.documentElement.dataset.index);
    markIndex();
    app.commands.add({ id: 'layout.index', name: 'Fold or unfold the index', run: () => {
      if (!paged()) return app.run('panel.fold');
      kept.write(INDEX, kept.read(INDEX) === 'folded' ? 'open' : 'folded');
      markIndex();
    } });
    bind({ 'mod+\\': 'layout.index' });
    const folds = app.commands.get('panel.fold');
    if (folds) app.commands.add({ ...folds, run: () => (paged() ? app.run('layout.index') : folds.run()) });
    // A page folded by the kit's own fold before it was the index's comes back as it starts.
    if (!SEE)
      requestAnimationFrame(() => {
        if (!paged()) return;
        for (const one of groups(app.dock.root)) if (one.folded) app.setDock((was) => foldGroup(was, one.id, false));
      });
    // A layout kept is read back without what says a group has no tab strip: the page's tree and Ask are given theirs again.
    if (!SEE)
      requestAnimationFrame(() => {
        if (!paged()) return;
        for (const id of ['ask']) {
          const holder = groupOf(app.dock.root, id);
          if (holder && holder.tabs.length === 1 && holder.strip !== false) app.setDock((was) => withStrip(was, holder.id, false));
        }
      });

    /** While Ask slides out, closing it again does nothing more; it goes at the end of its slide. Opening it again then (its button,
     *  its keys) takes the slide back, and Ask stays. */
    let askGoing = false;
    let leaving: Animation | null = null;
    // However a closed panel is opened again (its key, the Window menu, the palette, the +), it stands where it stood.
    const opens = app.openView.bind(app);
    app.openView = (id) => {
      if (id === 'ask' && leaving) {
        leaving.cancel();
        leaving = null;
        askGoing = false;
        return;
      }
      if (paged()) {
        // On the page the tree is the lesson's, and what a piece comes to is a tab of the column beside it.
        const beside = besideFor(id);
        if (beside) return void (focus.pick(beside), app.openView('notebook'));
        // The tree is in every tab of the page.
        if (id === 'lesson' || id === 'projects' || id === 'contents') return;
        // The lesson is shown in the tab in front, which holds it; with a widget in front, in the tab last in front.
        if (id === 'notebook') {
          if (frontTab()) return;
          const pages = pagesOf(app.dock);
          const to = pages?.tabs.find((one) => one === front) ?? pages?.tabs.find(isPageTab);
          if (to) return void app.setDock((was) => activate(was, to));
        }
      }
      const place = [...info.panels, ...PAGE_PANELS].find((one) => one.id === id)?.home;
      const back = paged() && id === 'ask' && !groupOf(app.dock.root, 'ask') ? keepPage() : null;
      if (paged()) app.setDock((was) => openOnPage(was, id));
      else if (place) app.setDock((was) => homed(was, id, place, homes(bench.code?.kind === 'recipe')));
      opens(id);
      back?.();
    };
    /** Ask coming or going puts the page in a split of the dock or takes it out of one, and the dock draws the page anew there: where
     *  it was scrolled and the cell in focus are put back, and what of it began to fade in as it was drawn anew is ended at once,
     *  before it is painted, so that only Ask moves. Called before the dock changes; what it gives back, after. */
    function keepPage(): () => void {
      const top = pageNow()?.querySelector<HTMLElement>('.pg-main > .nb')?.scrollTop ?? 0;
      const cell = focus.chosen;
      return () =>
        requestAnimationFrame(() => {
          for (const one of document.getAnimations()) {
            const target = (one.effect as KeyframeEffect | null)?.target;
            if (one instanceof CSSAnimation && one.animationName === 'mg-presence-fade-in' && target instanceof Element && target.closest('.mg-workbench') && !target.closest('[data-group="ask"]')) one.finish();
          }
          pageNow()?.querySelector<HTMLElement>('.pg-main > .nb')?.scrollTo({ top });
          if (cell !== null) focus.choose(cell);
        });
    }
    app.commands.add({
      id: 'layout.page',
      name: 'Lesson as one page',
      checked: () => paged(),
      run: () => {
        const on = !paged();
        kept.write(PAGE, on ? 'on' : 'off');
        markPage();
        app.setDock(() => (on ? pageDock() : classic()));
        // The panels as they were open what is open now, as a part gone to opens them.
        if (!on && bench.code) requestAnimationFrame(() => show(bench.code));
        bench.tell();
        say(on ? 'The lesson is one page' : 'The panels are as they were');
      },
    });
    if (SEE) app.openView = () => {};
    const closes = app.closeTab.bind(app);
    if (SEE) app.closeTab = () => false;
    else
      app.closeTab = (id) => {
        // However Ask is closed on the page (its button, a key, the palette, the Widgets menu), it slides out first, and only then goes.
        if (paged() && id === 'ask' && !askGoing && groupOf(app.dock.root, 'ask')) return (closeAsk(), true);
        if (paged() && !closable(app.dock, id)) return (say('The last tab stays open'), false);
        const done = closes(id);
        if (done && isBlank(id)) keepBlanks(blanksIn(kept.read(BLANKS)).filter((one) => one !== id));
        if (done && held[id]) ((held = Object.fromEntries(Object.entries(held).filter(([tab]) => tab !== id))), keepHeld());
        return done;
      };
    app.toggleView = (id) => void (groupOf(app.dock.root, id) ? app.closeTab(id) : app.openView(id));

    // A + after the tabs of each group lists every panel there is: one that is closed opens here, one open elsewhere is shown.
    app.menus.add({
      id: 'panels',
      title: 'Widgets',
      items: (into) =>
        info.panels.map(({ id, title }) => ({
          id,
          label: title,
          checked: groupOf(app.dock.root, id) !== null,
          run: () => {
            const closed = !groupOf(app.dock.root, id);
            app.openView(id);
            if (closed && into) app.setDock((was) => move(was, id, into, 'center'));
          },
        })),
    });
    app.commands.add({ id: 'tabs.new', name: 'Open a widget', paletteOnly: true, run: () => {
      const plus = document.activeElement?.closest<HTMLElement>('.mg-tabs-new') ?? document.querySelector<HTMLElement>('.mg-tabs-new');
      if (!plus) return;
      const pages = groups(app.dock.root).find((one) => one.tabs.some((tab) => tab === 'notebook' || isBlank(tab)));
      if (paged() && pages && plus.closest<HTMLElement>('[data-group]')?.dataset.group === pages.id) return newBlank();
      const { left, bottom } = plus.getBoundingClientRect();
      app.menus.show('panels', { x: left, y: bottom + 2 }, plus.closest<HTMLElement>('[data-group]')?.dataset.group ?? null, plus.matches(':focus-visible'), { from: plus });
    } });
    const choose = (id: typeof sky) => {
      sky = id;
      kept.write('moonforge.sky', id);
      wear();
      bench.tell();
      say(SKIES.find((one) => one.id === id)!.name);
    };
    for (const { id, name } of SKIES) app.commands.add({ id: `sky.${id}`, name, run: () => choose(id), checked: () => sky === id, paletteOnly: true });
    app.commands.add({ id: 'sky.next', name: 'Next background', run: () => choose(SKIES[(SKIES.findIndex((one) => one.id === sky) + 1) % SKIES.length]!.id) });
    bind({ 'alt+k': 'sky.next' });
    // A picture that moves by itself stops with the animations; its own switch can set it going again.
    const motion = keptMotion(app, kept, (moves) => sliders.state.set('time goes on', moves));
    app.commands.add({ id: 'motion.turn', name: 'Turn animations on or off', run: () => {
      const off = document.documentElement.dataset.motion !== 'calm';
      motion(off ? 'off' : 'on');
      say(off ? 'Animations are off' : 'Animations are on');
    } });
    bind({ 'alt+shift+a': 'motion.turn' });
    app.dialogs.add({ id: 'settings', title: 'Settings', key: 'mod+,', width: 620 });
    app.dialogs.addSection('settings', { id: 'looks', title: 'Settings', body: () => <Settings app={app} bench={bench} sky={() => sky} onMotion={motion} onSky={choose} free={() => changesFreely(kept)} onFree={(on) => (kept.write(ASKS_FIRST, on ? '' : 'first'), bench.tell())} /> });
    /** Ask on the page fades out where it stands before its column goes, for as long as the kit has a thing leave: at once with calm motion. */
    // Ask slides in from the right as it opens, the page giving up its room with it, and out again as it closes (app.css), as long as
    // the kit has a thing come and leave; the keyboard goes into it, and back where it was as it goes.
    let askFrom: HTMLElement | null = null;
    const openAsk = () => {
      askFrom = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
      app.run('ask.open');
      requestAnimationFrame(() => document.querySelector<HTMLElement>('.pg-ask textarea')?.focus());
    };
    // Its column is closed by an animation of its own (the Web Animations API), not a class: what the dock draws again while it goes
    // (as an agent's answer comes in, or a button is pressed) keeps an animation, where a class put on its group would be drawn away
    // and Ask would vanish at once. The page beside it takes its room back on the same curve, and the group goes once it has.
    function closeAsk(): void {
      if (askGoing) return;
      const part = document.querySelector<HTMLElement>('.mg-group[data-group="ask"]')?.parentElement ?? null;
      const calm = motionNow().calm || motionNow().tier === 'flat';
      const root = getComputedStyle(document.documentElement);
      // Read as the kit reads its tokens: the browser may give `.18s` for 180 ms.
      const leaves = calm || !part ? 0 : durationsOf(null, root.getPropertyValue('--mg-motion-leave')).leave;
      const gone = () => {
        askGoing = true;
        const back = keepPage();
        app.closeTab('ask');
        back();
        askGoing = false;
        if (askFrom?.isConnected) askFrom.focus();
        askFrom = null;
      };
      if (!leaves || !part) return gone();
      askGoing = true;
      const width = part.getBoundingClientRect().width;
      const still = { flexGrow: 0, flexShrink: 0 };
      const going = part.animate([{ ...still, flexBasis: `${width}px` }, { ...still, flexBasis: '0px' }], { duration: leaves, easing: root.getPropertyValue('--mg-motion-ease-leave').trim() || 'ease-in', fill: 'forwards' });
      leaving = going;
      // Gone at the end of its slide, unless it was opened again meanwhile (`openAsk`), which cancels the slide.
      void going.finished.then(
        () => ((leaving = null), (askGoing = false), gone()),
        () => undefined,
      );
    }
    // Esc in Ask closes it, as a drawer is closed, where nothing open inside it (a picker, a menu) takes the key first.
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented || !paged()) return;
      if (!(event.target as Element | null)?.closest?.('.mg-group[data-group="ask"]')) return;
      if (document.querySelector('.mg-menu-layer, .mg-popup, .mg-dialog-head')) return;
      event.preventDefault();
      closeAsk();
    });
    if (!kept.lasting) say('What you write here is gone when the page is closed.');
    /** The menus, in the bar beside the panels and under the gear on the page: each a submenu of it, with what the kit adds to them. */
    const gearOf = (menus: { name: string; items: string[] }[]) => {
      const looks = ['look.appearance.dark', 'look.appearance.light', 'look.appearance.system'];
      const all = [
        ...menus.map((one) => (one.name === 'View' ? { ...one, items: [...one.items, '-', ...looks] } : one)),
        { name: 'Widgets', items: [...info.panels.map((one) => `panel.${one.id}`), '-', 'layout.reset'] },
        { name: 'Help', items: ['help.shortcuts', 'palette.open'] },
      ];
      app.menus.add({
        id: 'gear',
        title: 'Menu',
        items: () =>
          all.map(({ name, items }) => ({
            id: `gear-${name.toLowerCase()}`,
            label: name,
            items: items.flatMap((id, at) => (id === '-' ? [{ kind: 'separator' as const }] : app.commands.get(id) ? [{ id: `gear-${at}-${id.replace(/\W/g, '-')}`, command: id }] : [])),
          })),
      });
      return withWidgets(menus, info.panels);
    };
    return {
      bar: () => SEE ? <div class="mf-top">{home(SEE).title}</div> : (
        <TopLine places={places}>
          {/* On the page the workspace stands here, first of the row's buttons; beside the panels it is where the app's name is. */}
          <div class="mf-where-top">
            <Where places={places} />
          </div>
          <AskButton helper={helper} onOpen={() => (paged() && groupOf(app.dock.root, 'ask') && !askGoing ? closeAsk() : openAsk())}>
            <Sign of="M2.5 3.5h11v7.5h-6l-3 2.5v-2.5h-2z" />
            Ask
          </AskButton>
          <button type="button" class="mg-control mg-button quiet" aria-label="Open in another window" aria-haspopup="menu" {...tooltip('Open in another window')} onClick={(event) => {
            const { left, bottom } = event.currentTarget.getBoundingClientRect();
            app.menus.show('apart', { x: left, y: bottom + 2 }, null, event.currentTarget.matches(':focus-visible'), { from: event.currentTarget });
          }}>
            <Sign of="M6.5 3.5h-4v10h10v-4M9 2.5h4.5v4.5M13.5 2.5l-6 6" />
          </button>
          {/* On the page the menus are under one gear, in place of the bar of them. */}
          <button type="button" class="mg-control mg-button quiet mf-gear" aria-label="Menu" aria-haspopup="menu" {...tooltip('Menu')} onClick={(event) => {
            const { right, bottom } = event.currentTarget.getBoundingClientRect();
            app.menus.show('gear', { x: right - 240, y: bottom + 2 }, null, event.currentTarget.matches(':focus-visible'), { from: event.currentTarget });
          }}>
            <Glyph name="gear" />
          </button>
        </TopLine>
      ),
      menus: gearOf([
        { name: 'Project', items: ['new.lesson', 'new.notebook', 'new.assembly', 'new.shader', 'new.recipe', 'new.program', 'new.folder', '-', 'component.rename', 'component.copy', 'component.remove', '-', 'part.new', 'part.rename', 'part.remove', '-', 'project.new', 'project.rename', 'project.remove', '-', 'names.tidy'] },
        { name: 'Lesson', items: ['code.says', 'notebook.open', '-', 'lab.next', 'lab.back', '-', 'lab.check', 'lab.fresh'] },
        { name: 'Run', items: ['program.run', 'pack.install', 'pack.remove', '-', 'transport.play', 'transport.step', 'transport.back', 'transport.start', '-', 'transport.faster', 'transport.slower', '-', ...PLAYED_ITEMS] },
        { name: 'View', items: ['layout.page', '-', 'see.full', 'see.window', 'see.browser', '-', 'dialog.settings', 'motion.turn', '-', 'sky.next', ...SKIES.map((one) => `sky.${one.id}`), '-', 'look.tier'] },
      ]),
    };
  },
};

if (SEE) document.documentElement.dataset.see = [SEE, ...(GRAPHIC.includes(SEE) ? ['graphic'] : []), ...(isDesktop() ? ['desktop'] : [])].join(' ');
const { app: running } = mountTemplate(app, document.getElementById('root')!, { keep: !SEE });
paintCode(document.body);
nameWidgets(running, info.panels);
// The page's own panels are not widgets to show or hide: the tree is in every tab, and a blank tab is closed by its ×.
for (const { id } of pagePanels) {
  const shows = running.commands.get(`panel.${id}`);
  if (shows) running.commands.add({ ...shows, paletteOnly: true });
}
if (isDesktop()) document.documentElement.dataset.desktop = '';
document.title = SEE ? `${info.panels.find((one) => one.id === SEE)!.title}, Moonforge` : info.defaults.title!; // the kit writes the app's few words after it, and this one has none
(window as unknown as { app: typeof running }).app = running; // for the look: it asks which commands no key reaches

// The sky, by day in the light look and by night in the dark one.
const html = document.documentElement;
/** Whatever may have words or lines of its own over the sky. */
const WORDS = '.mf-lesson > *, .mf-see tr, .mf-says, .mf-none, .mg-code-text, .mg-transport, .mg-plot, .mg-control, .mg-tab, .tpl .mg-menu, .mg-surface canvas';
const words = () => [...document.querySelectorAll(WORDS)].filter((one) => one.checkVisibility()).map((one) => {
  // A line of code is as wide as its panel; its words are not.
  const range = document.createRange();
  range.selectNodeContents(one);
  return one.matches('.mg-code-text') ? range.getBoundingClientRect() : one.getBoundingClientRect();
});
const scene = () => skyScene({ sky, day: html.hasAttribute('data-light'), words });
// A picture in a window of its own has nothing behind it.
const backdrop = SEE && GRAPHIC.includes(SEE) ? null : mountBackdrop({ scene: scene(), frames: running.frames, ask: { force: 'webgl2' }, inspect: false });
wear = () => void backdrop?.scene(scene());
new MutationObserver(wear).observe(html, { attributeFilter: ['data-light', 'data-theme'] });
