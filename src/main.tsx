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
//   runner/    what runs a program in the page: a frame that reaches nothing, a worker for each run, and what stops one
//   panels.tsx what each panel draws            shader.ts  the live shader       skies.ts  what is behind it all
//   tabbed.ts  the page's tabs as plain values   tabbing.ts  those tabs at work, each with a lesson of its own
//   pagetabs.tsx what those tabs draw
//   pageindex.ts the index beside the page      placecommands.ts  workspaces, projects, parts and what is in them, by command
//   opening.ts how a panel opens on the page, and Ask's slide   pagechrome.ts  the band, the index's fold, the window's drag
//   lost.ts    what another window deletes of what is open here, said with the way back
// This file puts them together: the panels, every command with its key, the menus, and the look.

import { type ComponentChildren, type ComponentType, render } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { mountBackdrop } from '../../moonglass/src/backdrop/index.ts';
import { activate, dock, group, groupOf, groups, move, views as shownIn } from '../../moonglass/src/core/dock.ts';
import { firstShownStop, focusLater } from '../../moonglass/src/core/keyboard.ts';
import { isDesktop } from '../../moonglass/src/core/desktop.ts';
import { keptStore } from '../../moonglass/src/core/kept.ts';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { transportCommands } from '../../moonglass/src/core/transport.ts';
import type { Template } from '../../moonglass/src/templates/kit.tsx';
import { mountTemplate } from '../../moonglass/src/templates/kit.tsx';
import { ViewBody } from '../../moonglass/src/preact/viewbody.tsx';
import { askSure, Glyph, tooltip, useHeard, WorkspaceSwitcher } from '../../moonglass/src/preact/index.ts';
import { GRAPHIC, openApart, seeing } from './apart.ts';
import { Chat, Sees } from './ask/chat.tsx';
import { disconnect, DISCONNECT_KEYS, switchAgent, SWITCH_KEYS } from './ask/agentline.tsx';
import { startersFor } from './ask/starters.ts';
import { standingAt } from './notebook.ts';
import { AskButton } from './ask/button.tsx';
import { Helper } from './ask/helper.ts';
import { arrive, call } from './ask/link.ts';
import { lessonAt, uncheckedSaid, wordsIn } from './before.ts';
import { Bench, TO_READ } from './bench.ts';
import { Big, enterBig } from './big.tsx';
import { answering } from './fit.ts';
import { contracted, isContract } from './contract.ts';
import { EnginePicture, RecipeCode, Steps, ThisStep } from './engine/panels.tsx';
import { putIn } from './engine/recipe.ts';
import { Played, PLAYED_ITEMS, PLAYED_KEYS, playedCommands, playingNow } from './played.tsx';
import { classic, info } from './info.ts';
import { isBlank, isPage, PAGE, PAGE_PANELS, pageDock, pagesOf } from './page.ts';
import { pageTabs, type PageTabs } from './pagetabs.tsx';
import { keptTabs } from './tabbed.ts';
import { Deleted } from './deleted.ts';
import { landIn, landOn, letGo, repeatsOn, writtenAt } from './keyboard.ts';
import { sayLost } from './lost.ts';
import { placeCommands } from './placecommands.ts';
import { pageIndex } from './pageindex.ts';
import { pageChrome } from './pagechrome.ts';
import { pageOpening } from './opening.ts';
import { Context, PageFocus } from './pageview.tsx';
import { HOW, lessonOf } from './lessons.ts';
import { Notebook } from './notebookview.tsx';
import { noticesStandClear } from './noticeplace.ts';
import { savingSaid, UNDO_MS, wayBack } from './notices.ts';
import { drawer, IndexButton, NarrowBar, narrowing, seeLesson } from './narrow.tsx';
import { DraftSeen } from './draftview.tsx';
import { AssemblyCode, Lesson, LessonFile, OverTime, Registers, ShaderCode } from './panels.tsx';
import { Chosen } from './hall/chosen.ts';
import { hallHere } from './hall/here.tsx';
import { panelsWith } from './hall/stand.ts';
import type { Part } from './places.ts';
import { FIRST, keptIn, Places, shipped, treeIn } from './places.ts';
import { DONE, doneIn, isProgress } from './progress.ts';
import { lineOf } from './dropping.ts';
import { backSaid, checkable, waitsSaid } from './steps.ts';
import { makesOn, placeOf, projectsSaid } from './making.ts';
import { ASKS_FIRST, changesFreely, changesOn, takenBack } from './changing.ts';
import { drivesOn, noHint, showsHint, simulationSaid } from './driving.ts';
import { askChange } from './offerview.tsx';
import { lessonNamed } from './tidy.ts';
import type { Code, Component, Kind } from './tree.ts';
import { CODES, isCode, isOwn, labNamed, noteTalk, teach } from './tree.ts';
import { undoSaid } from './undoing.ts';
import { titleOf } from './names.ts';
import type { Leans } from './visualsview.tsx';
import { Projects } from './projects.tsx';
import { REGISTERS } from './riscv.ts';
import { card } from './card.ts';
import { compute } from './compute.ts';
import { packs } from './course/packs.ts';
import { answerOf, LANGUAGES, languageNamed } from './program.ts';
import { ToolPacks } from './toolpacks.ts';
import { Output, ProgramCode } from './programview.tsx';
import { Picture } from './shader.ts';
import { actsOn, aheadSaid, besideSaid, lessonInSight, screenOf, seenPages, sightOf, simulationNow } from './seen.ts';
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
import { carried } from './runner/carried.ts';
import { frameOn, PageRunner } from './runner/page.ts';
import { turned } from './runner/turned.ts';
import { byItsRoom } from './under.ts';

// What is kept is the app's server's where there is one, the same for every page and window; else this browser's.
// What this browser or window kept under the id Moonforge had before is under its own first, before anything reads it.
carryHere(info.id);
const arrived = await arrive();
const kept = arrived.kept ?? sharedHere(keptStore());
// Courses that came as data are there before any project is opened, and with them what a package beside the app brought of a factory
// (docs/factory.md): where none did there is no hall anywhere in the app.
const { courses, stands, known, hall: brought } = arrived.how === 'in' ? await packs() : { courses: [], stands: {}, known: false, hall: null };
const factory = brought ? new Chosen(kept, brought) : null;
const panels = panelsWith(info.panels, factory?.roles ?? null) as Template['panels'];
/** The one panel this window is of, where it is no whole one. */
const SEE = seeing(panels);
teach(courses, known);
/** The languages the build brought a runner for, which the page then runs itself. Without one they run on the computer. */
const inBuild = arrived.how === 'in' ? await carried() : {};
/** The languages the build brought a translator for, which the page then runs itself. Without one they run on the computer. */
const translators = arrived.how === 'in' ? await turned() : {};
// What ships now is merged with what was taken of it and what the person made (updates.ts); a window of one panel follows another's.
const places = new Places(kept, courses, { known: known && SEE === null, follows: SEE !== null });
const bench = new Bench(keptIn(kept, places.part.id), places.part.begins, { follows: SEE !== null, ships: shipped(places.part) });
places.seen(places.part.id);
// What a lesson needs that Moonforge does not carry, fetched at a press (decision 0029): only where its own server is there to fetch it.
const toolPacks = arrived.how === 'in' ? new ToolPacks(call, (asked) => askSure(asked)) : null;
void toolPacks?.load().catch(() => {});

// A shader's time goes on, unless the person turned animations off. What else it draws with, such as how large a sun is, is a line of
// its own code, changed by writing it.
let timeGoes = true;
const timeHeard = new Set<() => void>();
const heardTime = (heard: () => void) => (timeHeard.add(heard), () => void timeHeard.delete(heard));
kept.listen?.((key) => {
  // What another window or the command line (`./moonforge do`) changed: the workspaces, and the tree of a part that is not open, which
  // the Projects tree draws; the open part's is heard by the bench.
  const tree = /^moonforge\.(?:p\.([a-z0-9]+)\.)?tree$/.exec(key);
  if (key === 'moonforge.workspaces') places.again();
  else if (tree && (tree[1] ?? FIRST) !== places.part.id) bench.tell();
  // A lesson finished in another window is drawn as done in this one too.
  else if (isProgress(key)) bench.tell();
});
let sky = skyOf(kept.read('moonforge.sky'));
/** Told once the backdrop is there: wears the sky chosen. */
let wear = () => {};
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

/** A page shown in a frame of no origin, as any page the agent makes, played in the player where it is a simulation of the contract: the
 *  address it is at. A simulation a text cell holds is shown so. */
const showPage = (html: string): Promise<string> => shownAs(html).then((page) => call<{ at: string }>('POST', '/show', page)).then((said) => said.at);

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

/** The shader's picture, which is drawn only where it is in sight. */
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
const tabsAtStart = keptTabs(kept);
const pagePanels = [...PAGE_PANELS.map((one) => ({ ...one, kind: 'text' as const })), ...tabsAtStart.blanks.map((id) => ({ id, title: 'New tab', kind: 'text' as const, home: 'code' }))];
const app: Template = {
  ...info,
  panels: [...panels, ...pagePanels] as Template['panels'],
  ...(SEE ? { dock: () => dock(group('only', [SEE])), chrome: { bar: true } } : { dock: () => (paged() ? pageDock() : classic()), main: 'notebook' }),
  parts(app, _options, { bind, say }) {
    undoSaid.add((says) => say(says));
    // The window's tabs as a browser's, all one width and cut out of a darker band (the kit's own sizing and look), unless the person chose.
    if (!('tab-sizing' in app.tokens.set())) app.tokens.apply({ 'tab-sizing': 'even' });
    if (!('tab-look' in app.tokens.set())) app.tokens.apply({ 'tab-look': 'browser' });
    const light = () => ({ moving: timeGoes });
    const picture = new Picture(
      bench.shader ? bench.codeOf(bench.shader.id) : '',
      light,
      // Whoever has it drawn, what came of it is told here: so the line over the picture is true after each.
      (problems, code) => {
        bench.shaderProblems = problems;
        bench.tried(code, problems);
        bench.tell();
      },
    );
    heardTime(() => picture.again());
    let waiting: ReturnType<typeof setTimeout> | undefined;
    const onCode = (code: string) => {
      if (!bench.shader) return;
      bench.write(bench.shader.id, code);
      clearTimeout(waiting);
      waiting = setTimeout(() => void picture.write(code), 120);
    };

    /** Undo of a change to a text of a part, whichever is open by then: that change goes, and what was written since stays. Where it cannot be
     *  told apart from that, the part is gone to, where it is said. */
    const takeBack = (part: Part, id: string, was: string, wrote: string) => {
      const still = places.partOf(part.id);
      if (!still || !treeOf(still).get(id)) return;
      if (still.id !== places.part.id) {
        if (takenBack(treeOf(still), id, was, wrote)) return bench.tell();
        places.goTo(still.id);
      }
      const { written, text } = bench.takeBack(id, was, wrote);
      if (written && id === bench.shader?.id) void picture.write(text);
    };
    // That a text was refused is said where the Lesson panel says its answer. Where that is not in front, as on the page, it is said here.
    let refusal = bench.refusal;
    bench.listen(() => {
      if (bench.refusal === refusal) return;
      refusal = bench.refusal;
      const [of, part] = [bench.refusalOf, places.part.id];
      if (refusal && groupOf(app.dock.root, 'lesson')?.active !== 'lesson') app.toasts.add(refusal, { kind: 'error', action: { label: 'See it', run: () => (places.goTo(part), bench.look(of)) } });
    });

    // What of this window's changes is not saved, or cannot be, is said in a line, with the name of the file or the lesson it is of.
    if (kept.saving)
      savingSaid(app.toasts, kept.saving, (key) => {
        const [, part = FIRST, id] = /^moonforge\.(?:p\.([a-z0-9]+)\.)?(?:code|draft)\.(.+)$/.exec(key) ?? [];
        const of = places.partOf(part);
        const tree = id && of ? treeOf(of) : null;
        const one = tree?.get(id!);
        return one ? (one.kind === 'lesson' ? tree!.titleOf(one) : one.name) : null;
      });

    const home = (id: string) => panels.find((one) => one.id === id)!;
    // A panel of a file says the file's name on its tab, by the same panel under another title.
    const drawn = new Map<string, ComponentType>();
    const titled = (id: string, title = home(id).title) => {
      if (app.views.get(id)?.title !== title) app.views.add({ id, title, home: home(id).home, body: { kind: 'custom', component: drawn.get(id) } });
    };
    // Each tab of the page holds a lesson of its own (pagetabs.tsx, made below once what it draws is): the bench has the lesson of the
    // tab in front open, and going to another tab opens that one's lesson as it was left.
    let tabbing!: PageTabs;
    const frontTab = (): string | null => tabbing.front();
    /** On the page every tab has the tree at its left, with the workspace over it: what is drawn of a panel among the page's tabs is
     *  put beside it. The tree is drawn in the tab in front alone, so that there is one of it. */
    function Paged({ id, draw: Draw }: { id: string; draw: ComponentType }) {
      useHeard((heard) => app.listen(heard));
      useHeard((heard) => tabbing.listen(heard));
      const pages = paged() ? pagesOf(app.dock) : null;
      if (!pages || !pages.tabs.includes(id)) return <Draw />;
      return (
        <div class="pg-frame">
          <div class="pg-left mg-quiet-scrolls">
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
    /** Opens a lesson of a part, by its words, read from its top. On the page the tab it opens in comes to the front first, with what it held:
     *  only then is another part gone to in it. */
    const openLesson = (part: string, lesson: string) => {
      if (paged()) app.openView('notebook');
      places.goTo(part);
      reveal(lesson);
      requestAnimationFrame(() => pageNow()?.querySelector('.pg-main > .nb')?.scrollTo({ top: 0 }));
    };
    /** The lessons that one leans on: where each is, is looked for as it is pressed. From another part than the one it was opened from, the way
     *  back is offered. */
    const leans: Leans = (id) => {
      const lab = labNamed(id);
      if (!lab) return null;
      const name = titleOf(lab.title);
      return {
        name,
        open: () => {
          const found = bench.lessonAt(`f-${id}`) ?? bench.lessonAt(`l-${id}`);
          const folder = found?.tree.get(`f-${id}`);
          const words = found && (folder ? wordsIn(found.tree, folder) : found.tree.get(`l-${id}`));
          if (!found || !words) return void app.toasts.add(`${name} is not among your projects any more.`, { kind: 'error' });
          const [part, from] = [places.part.id, bench.lesson];
          const was = from && bench.tree.titleOf(from);
          openLesson(found.part, words.id);
          if (!from || !was || found.part === part) return;
          const { text, label, tip } = wayBack(was, name, `${places.workspace.name}, ${places.project.name}`);
          const said = app.toasts.add(text, { ms: 0, action: { label, run: () => openLesson(part, from.id) } });
          // The kit's notices take no tip: it is put on this one once it is drawn, which is a frame or two later.
          const tipped = (tries: number) => {
            const notice = document.querySelector(`[data-toast="${said}"]`);
            if (notice) notice.setAttribute('data-tip', tip);
            else if (tries) requestAnimationFrame(() => tipped(tries - 1));
          };
          tipped(10);
        },
      };
    };
    panel('lesson', () => <Lesson app={app} bench={bench} leans={leans} onOpen={(id) => reveal(id, true)} onLesson={(id) => (toItsPart(), reveal(id, true))} />);
    panel('assembly', () => <AssemblyCode app={app} bench={bench} />);
    panel('shader', () => <ShaderCode bench={bench} onCode={onCode} />);
    panel('recipe', () => <RecipeCode app={app} bench={bench} />);
    panel('program', () => <ProgramCode app={app} bench={bench} />);
    panel('output', () => <Output app={app} bench={bench} packs={toolPacks} />);
    panel('canvas', () => <EnginePicture app={app} bench={bench} />);
    panel('steps', () => <Steps bench={bench} />);
    panel('tune', () => <ThisStep app={app} bench={bench} />);
    panel('artifacts', () => <Artifacts app={app} bench={bench} light={light} page={() => <Simulation app={app} bench={bench} />} />);
    /** The hall, once a factory is here (made below, with what it opens lessons by); null in an app with none. */
    let hall: ReturnType<typeof hallHere> = null;
    // On the page a tab with a lesson is its notebook with the column beside it, what the piece in focus comes to. It is drawn in the
    // tab in front alone, as the bench has that tab's lesson open: the others are drawn again as they come to the front.
    const lessonPage = () =>
      paged() ? (
        <div class="pg-page" ref={byItsRoom}>
          {/* The page scrolls in a column as wide as its words, so its bar stands beside them; a wheel turned in the room either
              side of it scrolls it too. */}
          <div
            class="pg-main mg-quiet-scroll"
            onWheel={(event) => {
              const page = event.currentTarget.querySelector<HTMLElement>(':scope > .nb');
              if (page && !page.contains(event.target as Node)) page.scrollBy({ top: event.deltaY, left: 0 });
            }}
          >
            <tabbing.Placed>
              <Notebook app={app} bench={bench} light={light} lightHeard={heardTime} onOpen={(id) => reveal(id, true)} onLesson={toLesson} onFile={() => app.openView('markdown')} focus={focus} onward={onward} packs={toolPacks} failed={(error) => app.toasts.add(error.message, { kind: 'error' })} show={showPage} hall={hall} leans={leans} />
            </tabbing.Placed>
          </div>
          <aside class="pg-side" aria-label="Beside the lesson">
            {(() => {
              const Beside = drawn.get('context')!;
              return <Beside />;
            })()}
          </aside>
        </div>
      ) : (
        <Notebook app={app} bench={bench} light={light} lightHeard={heardTime} onOpen={(id) => reveal(id, true)} onFile={() => app.openView('markdown')} show={showPage} leans={leans} />
      );
    panel('notebook', () => (paged() && frontTab() !== 'notebook' ? null : lessonPage()));
    /** The page of the lesson in front: the tab in front's on the page, the notebook's beside the panels. */
    const pageNow = () => document.getElementById(`view-${frontTab() ?? 'notebook'}`);
    panel('markdown', () => <LessonFile bench={bench} />);
    panel('registers', () => <Registers bench={bench} />);
    panel('graphics', () => <Graphics packs={toolPacks} failed={(error) => app.toasts.add(error.message, { kind: 'error' })} />);
    const tree = (sections?: Parameters<typeof Projects>[0]['sections']) => <Projects app={app} places={places} bench={bench} kept={kept} onAdd={() => app.run('project.new')} onOpen={(part, component) => (drawer(false), places.goTo(part), reveal(component), seeLesson(), sections && requestAnimationFrame(() => { const page = pageNow()?.querySelector<HTMLElement>('.pg-main > .nb'); page?.querySelector<HTMLElement>(':scope > .nb-page')?.style.removeProperty('padding-bottom'); page?.scrollTo({ top: 0 }); }))} onSee={(part, artifact) => (places.goTo(part), bench.see(artifact), app.openView('artifacts'), seeLesson())} onNew={(part, course) => void newLessons(part, course)} sections={sections} />;
    panel('projects', () => tree());
    /** Where a right answer goes on to: the next lesson of the part, as Next lesson does, else the next part; none at the very end. */
    const onward = () => {
      if (bench.lesson && bench.onTo(1)) return { label: 'Next lesson', go: () => app.run('lab.next') };
      const parts = places.project.parts;
      const part = parts[parts.findIndex((one) => one.id === places.part.id) + 1];
      return part ? { label: 'Next part', go: () => app.run('lab.next') } : null;
    };
    const { sectionsNow, index, tellIndex, toSection, toLevel, readOn } = pageIndex({ app, bench, places, kept, focus, paged, frontTab, pageNow, staying: (go) => staying(go), shown: () => tabbing.shown() });
    for (const id of ['contents', 'context'] as const) {
      drawn.set(id, id === 'contents' ? () => tree({ of: sectionsNow, onSection: (at) => seeLesson(() => toSection(at)), ...index }) : () => (
        <Context
          bench={bench}
          focus={focus}
          picture={() => (
            <Drawn app={app} view={surface} />
          )}
          canvas={() => <EnginePicture app={app} bench={bench} />}
          output={() => <Output app={app} bench={bench} packs={toolPacks} offer={false} />}
        />
      ));
    }
    for (const { id, title, home: at } of PAGE_PANELS) app.views.add({ id, title, home: at, body: { kind: 'custom', component: drawn.get(id) } });
    tabbing = pageTabs({ app, bench, places, focus, kept, tabs: tabsAtStart, paged, reveal: (id) => reveal(id), level: index.level, toLevel, titled, Paged, lessonPage });
    // A lesson open in another tab is marked in the index as well, as tabs come to hold lessons and let them go.
    tabbing.listen(tellIndex);
    app.commands.add({ id: 'layout.tab', name: 'New tab', run: tabbing.add });
    bind({ 'alt+l': 'layout.tab', 'alt+shift+q': 'layout.page' });
    panel('time', () => <OverTime bench={bench} />);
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
    /** What is in front of the lesson or in sight beside it, for what Ask is told and lists. */
    const sight = () => sightOf(app.dock, paged());
    /** Whether the lesson that is open is before the person, with its hints. */
    const isLessonSeen = () => lessonInSight(app.dock, paged(), tabbing.blank);
    /** The first thing to be pressed in what the page has in front. */
    const inFront = () => {
      const view = document.getElementById(`view-${pagesOf(app.dock)?.active ?? 'notebook'}`);
      return view && firstShownStop(view, 'button, a[href], textarea, [tabindex]');
    };
    const openNow = () => panels.filter((one) => shownIn(app.dock.root).includes(one.id)).map((one) => one.title);
    /** The tree of a part: the one that is open as it is drawn, any other as it is kept. */
    const treeOf = (part: Part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part));
    bench.lessonAt = lessonAt(places, treeOf);
    /** Whether a lesson of a part is among those done, by its words. */
    const isLessonDone = (part: Part, lesson: Component) => doneIn(kept.read(DONE)).has(lineOf(part.id, lesson.id));
    // The hall, where a package brought a factory: its panel and its file's, and the lines on the pages of the lessons that build it
    // (hall/here.tsx).
    hall = hallHere({
      chosen: factory,
      app,
      bench,
      places,
      kept,
      // While a part is gone to, the bench has the tree of the one before it for a moment still.
      treeOf: (part) => (part.id === open ? bench.tree : treeIn(kept, part)),
      see: !!SEE,
      open: openLesson,
      apart: (id) => apart(id, 'window'),
      undo: (says, back) => void app.toasts.add(says, { ms: UNDO_MS, action: { label: 'Undo', run: back } }),
    });
    if (hall) {
      panel('hall', hall.Panel);
      panel('factory', hall.File);
    }
    const helper = new Helper({
      id: info.id,
      project: () => places.part.id,
      role: 'You are the guide in Moonforge, an app where somebody who is new to it learns assembly, GPUs, AI and maths by writing code, running it and watching what happens. You sit beside them and look at the same screen.',
      screen: () => screenOf(bench, { open: openNow(), chosen, where: `Workspace ${places.workspace.name}, project ${places.project.name}, part ${places.part.name}.`, projects: projectsSaid(places, treeOf), also: simulationSaid(playingNow(), simulationNow(bench, sight())), page: paged() ? focus.page : null, ahead: aheadSaid(bench, sight().front, tabbing.blank), beside: besideSaid(bench, sight()) }) + `\n\n${changesFreely(kept) ? 'What you do here is done at once, and they can undo it.' : 'They asked for what changes their work to be put to them first: it waits for their press.'}`,
      makes: HOW,
      asks: () => !changesFreely(kept),
      // The conversation is kept by the server: the part itself says that there is one, for Undo of the part.
      talks: (part) => noteTalk(keptIn(kept, part)),
      seen: () => !document.hidden && groupOf(app.dock.root, 'ask')?.active === 'ask',
      onAnswer: (text) => {
        const words = text.replace(/```[\s\S]*?```/g, '').replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim();
        app.toasts.add(`${helper.title || 'The agent'} answered${words ? `: ${words.length > 90 ? `${words.slice(0, 89)}…` : words}` : ''}`, { action: { label: 'Read it', run: () => app.openView('ask') } });
      },
      listen: (changed) => {
        const all = [bench.listen(changed), app.listen(changed)];
        return () => all.forEach((one) => one());
      },
      // What the person does by a command, the agent does by an act (src/level.ts holds the two level).
      acts: [
        ...actsOn(bench, { open: (id) => app.openView(id), go: (id) => reveal(id), panels: panels.filter((one) => one.id !== 'ask'), page: () => (paged() ? focus.page : null) }),
        ...makesOn({ places, treeOf, made: () => bench.tell() }),
        ...changesOn({
          places,
          treeOf,
          bench,
          ask: { sure: ({ title, says, does }) => askSure({ title, says, does, danger: does === 'Delete' }), change: askChange },
          wrote: (part, id, was, wrote) => {
            const here = part.id === places.part.id;
            if (here && id === bench.shader?.id) void picture.write(bench.codeOf(id));
            const one = treeOf(part).get(id);
            if (one) app.toasts.add(`The agent’s change is in ${one.name}${here ? '' : `, in ${part.name}`}`, { ms: UNDO_MS, action: { label: 'Undo', run: () => takeBack(part, id, was, wrote) } });
          },
          undone: (name, back) => app.toasts.add(`${name} was deleted`, { ms: UNDO_MS, action: { label: 'Undo', run: () => staying(back) } }),
          cameBack: (says) => app.toasts.add(`The agent put something back: ${says}`, { ms: UNDO_MS }),
          moved: (name, to, back) => app.toasts.add(`The agent moved ${name} to ${to}`, { ms: UNDO_MS, action: { label: 'Undo', run: () => staying(back) } }),
          renamed: (was, now, back) => app.toasts.add(`The agent renamed ${was} to ${now}`, { ms: UNDO_MS, action: { label: 'Undo', run: () => staying(back) } }),
          tidyDone: (renames, back) => app.toasts.add(`The agent renamed ${renames.length === 1 ? 'one name' : `${renames.length} names`} by Tidy names`, { ms: UNDO_MS, action: { label: 'Undo', run: () => staying(back) } }),
          putIn: (says, back, part) => app.toasts.add(`The agent put ${says}`, { ms: UNDO_MS, action: { label: 'Undo', run: () => (staying(back), landOn(part, inFront)) } }),
          free: () => changesFreely(kept),
          done: isLessonDone,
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
          simulation: playingNow,
          open: (id) => app.openView(id),
          hinted: (says, back, file) => {
            showsHint(file, 'agent');
            app.toasts.add(says, { ms: UNDO_MS, action: { label: 'Undo', run: () => {
              const why = back();
              if (why) say(why);
            } } });
          },
          undone: (was, now) => helper.undone(was, now),
          inSight: isLessonSeen,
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
    const { staying, tidyNow, newLessons } = placeCommands({ app, bench, places, kept, say, bind, acts: () => helper.app.acts, offerTidy: !SEE, treeOf, reveal, repeats: repeatsOn(window), returning: (go) => tabbing.returning(go), entered: () => hall?.entered() });
    // What is open here and another window deletes is said, with the way back. A window of one panel goes where the others go, and says nothing.
    if (!SEE) {
      bench.writes = () => writtenAt(document.activeElement);
      sayLost({
        places,
        bench,
        deleted: new Deleted(places, treeOf),
        notices: app.toasts,
        letGo,
        // The part first, as one gone back to, so that its tab stands where it was left; then the file, which takes the keyboard where it
        // was written in. A lesson that was only read has no box to write in: its line in the tree has the keyboard, or what is in front.
        open: (part, at, left) => {
          staying(() => (part !== places.part.id && places.goTo(part), at !== null && bench.open(at)));
          const one = bench.tree.get(at);
          if (one) reveal(one.id);
          // The lesson's text as a file is in a tab of its own, which the lesson does not open.
          if (one && left?.view === 'markdown') app.openView('markdown');
          if (one && (left || isCode(one))) landIn(one.id, left, inFront);
          else landOn(part, inFront);
          // On a narrow screen Ask or Output may be in front of it.
          seeLesson();
        },
      });
    }
    // Code from an answer goes into the file of its kind that is open, or into a new one where there is none.
    const put = (kind: Code, ending?: string) => (code: string) => {
      const open = bench.shown[kind];
      const into = open && (!ending || open.name.endsWith(`.${ending}`)) ? open : bench.tree.add(kind, ending ? `program.${ending}` : '', open?.in ?? null);
      const { part } = places;
      const was = bench.codeOf(into.id);
      reveal(into.id);
      bench.write(into.id, code);
      if (bench.shader?.id === into.id) void picture.write(code);
      app.toasts.add(`The code is in ${into.name}`, { ms: UNDO_MS, action: { label: 'Undo', run: () => takeBack(part, into.id, was, code) } });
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
        sees={() => seenPages(bench, sight())}
        starters={() => {
          // What fits what is open: a blank tab in front, else the piece in focus and its line, else the lesson's words.
          const tab = frontTab();
          if (tab && tabbing.blank(tab)) return startersFor('blank', null);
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
      // Another tab in front is another thing seen.
      useHeard((heard) => app.listen(heard));
      if (!paged()) return <>{children}</>;
      return (
        <div class="pg-ask">
          {/* What it sees heads it; its name is the top row's Ask, which opens and closes it. */}
          {helper.on && (
            <header class="pg-ask-head" aria-label="What Ask sees">
              <Sees how={helper.how} title={helper.title} sees={seenPages(bench, sight())} onSees={(id) => reveal(id)} />
            </header>
          )}
          <div class="pg-ask-body mg-quiet-scrolls">{children}</div>
        </div>
      );
    }
    panel('made', () => <Simulation app={app} bench={bench} />);
    if (!SEE || SEE === 'ask') helper.arrived(arrived);
    // On the page nothing is drawn as it is typed: a shader written is marked changed, and drawn as it is run. Written back to what is
    // drawn it is not changed, and the picture is held to that text, over one that was tried or is being drawn since.
    bench.onWritten = (id, text) => {
      if (!paged()) return void (id === bench.shader?.id && picture.write(text));
      if (bench.shaderWritten(id)) void picture.write(bench.codeOf(id));
    };
    bench.onRun = (id) => {
      if (id !== bench.shader?.id) return;
      return picture.write(bench.codeOf(id));
    };

    /** The widget each kind of component is itself in. What a file comes to is opened by whoever wants to see it, and not with the file. */
    const SEEN: Readonly<Record<Kind, readonly string[]>> = { folder: [], lesson: ['lesson'], assembly: ['assembly'], shader: ['shader'], recipe: ['recipe'], program: ['program'], simulation: ['made'], artifact: ['artifacts'], conversation: ['ask'] };
    let pictured = bench.shader?.id;
    let reads: Parameters<Picture['reads']>[0] = null;
    /** Every widget that has something of a kind of file in it, and nothing where a project has none of that kind. */
    const OF: Readonly<Record<Code, readonly string[]>> = { assembly: ['registers', 'time', 'assembly'], shader: ['picture', 'shader'], recipe: ['steps', 'tune', 'canvas', 'recipe'], program: ['output', 'program'] };
    /** Whether a notebook is in front: then what is chosen in the project is seen in it, and not beside it. */
    const inNotebook = () => (paged() ? frontTab() !== null : groupOf(app.dock.root, 'notebook')?.active === 'notebook');
    const show = (one: Component | null, apart = false) => {
      if (!one) return;
      if (!apart && inNotebook() && (isCode(one) || one.kind === 'lesson')) return;
      // On the page a lesson is its notebook, and nothing else opens with it.
      if (!apart && paged() && (one.kind === 'lesson' || one.kind === 'folder')) return app.openView('notebook');
      // Nor does a file open in a panel of its own there, with a simulation in front: it would be in two tabs once it is run.
      if (!apart && isCode(one) && tabbing.showsFile(SEEN[one.kind][0]!)) return app.openView('notebook');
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
      if (paged() && bench.toRead) return false;
      if (bench.source) return (app.run('program.run'), true);
      if (bench.code?.kind === 'assembly' && bench.run.timeline) return (bench.run.timeline.seek(bench.steps, true), true);
      return false;
    }
    /** Opens something of the project; `apart`, by itself also where a notebook is in front. */
    function reveal(id: string, apart = false): void {
      bench.open(id);
      show(bench.tree.get(id), apart);
    }
    /** Goes to the part of the lesson that took the place of the one that is open, where that is another. */
    function toItsPart(): void {
      const part = bench.tookPlace?.part;
      if (part) places.goTo(part);
    }
    /** Goes to the lesson that took an old one's place, from the old one's page: it is read from its top. */
    function toLesson(id: string): void {
      toItsPart();
      reveal(id);
      requestAnimationFrame(() => pageNow()?.querySelector('.pg-main > .nb')?.scrollTo({ top: 0 }));
    }
    bench.listen(() => {
      titled('assembly', bench.assembly?.name);
      titled('shader', bench.shader?.name);
      titled('recipe', bench.recipe?.name);
      titled('program', bench.source?.name);
      const { folder, lesson: read, files } = bench.folder;
      // On the page each tab is titled by the lesson it holds (as each comes to hold it); beside the panels by what is open.
      if (!paged()) titled('notebook', folder?.name ?? read?.name ?? files[0]?.name);
      titled('markdown', read ? `${bench.tree.titleOf(read)}.md` : undefined);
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
      if (by > 0) readOn();
      // On the page, at the end of a part's lessons, on is the next part's first, and back the part before's.
      const parts = places.project.parts;
      const part = parts[parts.findIndex((one) => one.id === places.part.id) + by];
      if (paged() && (!bench.lesson || !bench.onTo(by)) && part) {
        places.goTo(part.id);
        return void requestAnimationFrame(() => pageNow()?.querySelector('.pg-main > .nb')?.scrollTo({ top: 0 }));
      }
      bench.go(by);
      show(bench.code);
      if (paged()) requestAnimationFrame(() => pageNow()?.querySelector('.pg-main > .nb')?.scrollTo({ top: 0 }));
    };
    // What a check found is answered, for the agent; nothing where there is nothing to get right.
    const check = async () => {
      const { lab, code } = bench;
      if (bench.toRead) return say(TO_READ);
      if (!lab && bench.gone) return say(uncheckedSaid(bench.tookPlace));
      if (!lab) return say('There is nothing to check: this file has no lesson beside it.');
      // Assembly is checked at once, so what the bench answers is its own.
      if (lab.kind === 'assembly') return (bench.checkProgram(), bench.answer);
      // A verdict is of the code it checked: the file and the text the check began on, which bench.said holds it to. A shader's is also
      // of the picture drawn where it is seen, which is another's once another cell is opened.
      const of = code && { file: code.id, text: bench.codeOf(code.id), open: lab.kind === 'shader' };
      if (lab.kind === 'program') {
        if (!checkable(lab)) return say('There is nothing to get right here: run it and look.');
        const came = await bench.runProgram(true);
        return came ? bench.said(answerOf(lab, came), of) : undefined;
      }
      if (bench.shaderProblems.length) return bench.said({ right: false, says: 'Mend what is marked in the code first.' }, of);
      show(code);
      // The picture is drawn where it is seen: it is looked at there.
      if (lab.kind === 'shader') app.openView('picture');
      // Checked, a shader is drawn from its code as it is, as a run would, and what is looked at is that drawing, not the one before it.
      if (lab.kind === 'shader' && code) await bench.onRun(code.id);
      const dots = lab.kind === 'shader' && lab.check ? await picture.dots() : null;
      if (lab.kind !== 'shader' || !lab.check) return say('There is nothing to get right here: try it and look.');
      if (!dots) return bench.said({ right: false, says: 'There is no picture yet to look at. Open the Picture panel and try again.' }, of);
      // A check that looks at other times than the first is given the picture at each, as it would be then.
      const at = new Map([[0, dots]]);
      for (const time of lab.times ?? []) if (!at.has(time)) at.set(time, (await picture.dots(time)) ?? dots);
      return bench.said(lab.check(dots, at), of);
    };
    const fresh = () => {
      const { code } = bench;
      if (!code || (paged() && bench.toRead)) return say('There is no code open.');
      const { part } = places;
      const back = bench.backOf(code.id, bench.tree, (lesson) => isLessonDone(part, lesson));
      if (!back) return say(waitsSaid(code.name));
      const was = bench.codeOf(code.id);
      if (code.kind === 'shader') onCode(back.text);
      else bench.write(code.id, back.text);
      app.toasts.add(`${code.name} is ${backSaid(back)}`, { ms: UNDO_MS, action: { label: 'Undo', run: () => takeBack(part, code.id, was, back.text) } });
    };

    app.commands.add({ id: 'lab.next', name: 'Next lesson', run: () => go(1) });
    app.commands.add({ id: 'lab.back', name: 'Lesson before', run: () => go(-1) });
    app.commands.add({ id: 'lab.check', name: 'Check my answer', run: () => void check().catch((error: Error) => app.toasts.add(error.message, { kind: 'error' })) });
    // The next hint of the program worked on, opened and brought into sight.
    app.commands.add({ id: 'lab.hint', name: 'Show a hint', run: () => {
      const why = noHint(bench, isLessonSeen());
      if (why) return say(why);
      const { id } = bench.code!;
      bench.showHint(id);
      showsHint(id, 'person');
    } });
    // A cell run and shown, with no score: the piece in focus on the page; beside the panels, the program, or the run to its end.
    app.commands.add({ id: 'cell.run', name: 'Run this cell', run: () => void (runCell() || say('There is nothing here to run.')) });
    bench.programs.stands = stands;
    // What the page runs itself: a card's own language by the page, and the browser's own, with those the build brought, in a frame that
    // reaches nothing (runner/page.ts).
    const inFrame = new PageRunner(frameOn(window, './runner.html'));
    const ofBuild = Object.fromEntries(Object.entries({ ...inBuild, ...translators }).map(([id, one]) => [id, inFrame.language(one)]));
    bench.programs.here = { ...ofBuild, wgsl: (code, stop) => compute(code, card, stop), javascript: inFrame.language({ by: 'the browser’s own JavaScript' }) };
    bench.programs.ready();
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
      if (paged() && bench.toRead) return say('This lesson is one to read: there is nothing in it to run.');
      if (!bench.source) return say('This part has no program to run.');
      app.openView('output');
      void bench.runProgram();
    } });
    app.commands.add({ id: 'program.stop', name: 'Stop the program', run: () => {
      const why = bench.stopProgram();
      if (why) say(why);
    } });
    bind({ 'alt+r': 'program.run', 'alt+x': 'program.stop', 'alt+shift+y': 'panel.program', 'alt+shift+u': 'panel.output' });
    app.commands.add({ id: 'lab.fresh', name: 'Put this file back as it came', run: fresh });
    app.commands.add({ id: 'ask.open', name: 'Ask an agent', run: () => app.openView('ask') });
    app.commands.add({ id: 'ask.shown', name: 'What the agent is shown', run: () => (app.openView('ask'), helper.showScreen(true)) });
    // The agent line's two (ask/agentline.tsx), each asked first.
    app.commands.add({ id: 'ask.switch', name: 'Switch agent…', run: () => void (helper.on ? (app.openView('ask'), requestAnimationFrame(() => switchAgent(helper))) : say('No agent is connected.')) });
    app.commands.add({ id: 'ask.disconnect', name: 'Disconnect the agent', run: () => void (helper.on ? disconnect(helper) : say('No agent is connected.')) });
    bind({ [SWITCH_KEYS]: 'ask.switch', [DISCONNECT_KEYS]: 'ask.disconnect' });
    bind({ 'alt+a': 'ask.open', 'alt+j': 'panel.projects', 'alt+shift+5': 'panel.recipe', 'alt+shift+6': 'panel.canvas', 'alt+shift+7': 'panel.steps', 'alt+shift+8': 'panel.tune' });
    transportCommands(app, bench.run, 'transport');
    playedCommands(app, say);
    bind(PLAYED_KEYS);
    app.commands.add({ id: 'transport.start', name: 'Back to the start', run: () => bench.run.timeline!.seek(0, true) });
    bind({ 'mod+enter': 'cell.run', 'mod+shift+enter': 'lab.check', 'alt+h': 'lab.hint', 'alt+n': 'lab.next', 'alt+b': 'lab.back', 'alt+shift+r': 'lab.fresh', 'alt+p': 'transport.play', 'alt+.': 'transport.step', 'alt+,': 'transport.back', 'alt+home': 'transport.start', 'alt+=': 'transport.faster', 'alt+-': 'transport.slower' });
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
    app.tabLines.add({ id: 'apart', items: (view) => (panels.some((one) => one.id === view) ? lines(view) : []) });
    // What there is to see of what is open, and then every panel that is.
    const graphic = () => (bench.code?.kind === 'recipe' ? 'canvas' : bench.chosen === bench.simulation?.id && bench.simulation ? 'made' : bench.shader ? 'picture' : bench.recipe ? 'canvas' : 'made');
    app.menus.add({
      id: 'apart',
      title: 'Open in another window',
      items: () => {
        const open = panels.filter((one) => one.id !== graphic() && shownIn(app.dock.root).includes(one.id) && !GRAPHIC.includes(one.id));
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

    pageChrome({ app, kept, bind, paged, see: !!SEE });

    const { openAsk, closeAsk, askGoing } = pageOpening({ app, bench, focus, paged, see: !!SEE, say, tabbing: () => tabbing, pageNow });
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

    // A + after the tabs of each group lists every panel there is: one that is closed opens here, one open elsewhere is shown.
    app.menus.add({
      id: 'panels',
      title: 'Widgets',
      items: (into) =>
        panels.map(({ id, title }) => ({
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
      if (paged() && pages && plus.closest<HTMLElement>('[data-group]')?.dataset.group === pages.id) return tabbing.add();
      const { left, top, width, height } = plus.getBoundingClientRect();
      app.menus.show('panels', { left, top, width, height }, plus.closest<HTMLElement>('[data-group]')?.dataset.group ?? null, plus.matches(':focus-visible'), { from: plus });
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
    // A picture that moves by itself stops with the animations, and goes on with them.
    const motion = keptMotion(app, kept, (moves) => ((timeGoes = moves), timeHeard.forEach((one) => one())));
    app.commands.add({ id: 'motion.turn', name: 'Turn animations on or off', run: () => {
      const off = document.documentElement.dataset.motion !== 'calm';
      motion(off ? 'off' : 'on');
      say(off ? 'Animations are off' : 'Animations are on');
    } });
    bind({ 'alt+shift+a': 'motion.turn' });
    app.dialogs.add({ id: 'settings', title: 'Settings', key: 'mod+,', width: 620 });
    app.dialogs.addSection('settings', { id: 'looks', title: 'Settings', body: () => <Settings app={app} bench={bench} sky={() => sky} onMotion={motion} onSky={choose} free={() => changesFreely(kept)} onFree={(on) => (kept.write(ASKS_FIRST, on ? '' : 'first'), bench.tell())} /> });
    if (!kept.lasting) say('What you write here is gone when the page is closed.');
    /** The menus, in the bar beside the panels and under the gear on the page: each a submenu of it, with what the kit adds to them. */
    const gearOf = (menus: { name: string; items: string[] }[]) => {
      /** A line of one of its submenus: a command, or the rule between two groups of them. */
      type Line = { kind: 'separator' } | { id: string; command: string };
      const looks = ['look.appearance.dark', 'look.appearance.light', 'look.appearance.system'];
      const all = [
        ...menus.map((one) => (one.name === 'View' ? { ...one, items: [...one.items, '-', ...looks] } : one)),
        { name: 'Widgets', items: [...panels.map((one) => `panel.${one.id}`), '-', 'layout.reset'] },
        { name: 'Help', items: ['help.shortcuts', 'palette.open'] },
      ];
      app.menus.add({
        id: 'gear',
        title: 'Menu',
        items: () =>
          all.map(({ name, items }) => ({
            id: `gear-${name.toLowerCase()}`,
            label: name,
            items: items.flatMap((id, at): Line[] => (id === '-' ? [{ kind: 'separator' }] : app.commands.get(id) ? [{ id: `gear-${at}-${id.replace(/\W/g, '-')}`, command: id }] : [])),
          })),
      });
      return withWidgets(menus, panels);
    };
    /** The foot of the page on a narrow screen (narrow.tsx), drawn again as Ask's column comes and goes. */
    function Foot() {
      useHeard((heard) => app.listen(heard));
      return <NarrowBar />;
    }
    narrowing({ app, paged, askOpen: () => !!groupOf(app.dock.root, 'ask') && !askGoing(), askGoing, openAsk, closeAsk });
    return {
      bar: () => SEE ? <div class="mf-top">{home(SEE).title}<DraftSeen app={app} bench={bench} /></div> : (
        <TopLine places={places}>
          {/* A draft that is looked at, over whatever is open. */}
          <DraftSeen app={app} bench={bench} />
          {/* On the page the workspace stands here, first of the row's buttons; beside the panels it is where the app's name is. */}
          <IndexButton />
          <div class="mf-where-top">
            <Where places={places} />
          </div>
          <AskButton helper={helper} onOpen={() => (paged() && groupOf(app.dock.root, 'ask') && !askGoing() ? closeAsk() : openAsk())}>
            <Sign of="M2.5 3.5h11v7.5h-6l-3 2.5v-2.5h-2z" />
            Ask
          </AskButton>
          <button type="button" class="mg-control mg-button quiet" aria-label="Open in another window" aria-haspopup="menu" {...tooltip('Open in another window')} onClick={(event) => {
            const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
            app.menus.show('apart', { left, top, width, height }, null, event.currentTarget.matches(':focus-visible'), { from: event.currentTarget });
          }}>
            <Sign of="M6.5 3.5h-4v10h10v-4M9 2.5h4.5v4.5M13.5 2.5l-6 6" />
          </button>
          {/* On the page the menus are under one gear, in place of the bar of them. */}
          <button type="button" class="mg-control mg-button quiet mf-gear" aria-label="Menu" aria-haspopup="menu" {...tooltip('Menu')} onClick={(event) => {
            const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
            app.menus.show('gear', { left, top, width, height }, null, event.currentTarget.matches(':focus-visible'), { from: event.currentTarget });
          }}>
            <Glyph name="gear" />
          </button>
          {paged() && <Foot />}
        </TopLine>
      ),
      menus: gearOf([
        { name: 'Project', items: ['new.lesson', 'new.notebook', 'new.assembly', 'new.shader', 'new.recipe', 'new.program', 'new.folder', '-', 'component.rename', 'component.copy', 'component.remove', '-', 'part.new', 'part.rename', 'part.remove', '-', 'project.new', 'project.rename', 'project.remove', '-', 'names.tidy', 'deleted.list'] },
        { name: 'Lesson', items: ['code.says', 'notebook.open', '-', 'lab.next', 'lab.back', '-', 'lab.check', 'lab.hint', 'lab.fresh'] },
        { name: 'Run', items: ['program.run', 'program.stop', 'pack.install', 'pack.remove', '-', 'transport.play', 'transport.step', 'transport.back', 'transport.start', '-', 'transport.faster', 'transport.slower', '-', ...PLAYED_ITEMS] },
        { name: 'View', items: ['layout.page', '-', 'see.full', 'see.window', 'see.browser', '-', 'dialog.settings', 'motion.turn', '-', 'sky.next', ...SKIES.map((one) => `sky.${one.id}`), '-', 'look.tier'] },
      ]),
    };
  },
};

if (SEE) document.documentElement.dataset.see = [SEE, ...(GRAPHIC.includes(SEE) ? ['graphic'] : []), ...(isDesktop() ? ['desktop'] : [])].join(' ');
const { app: running } = mountTemplate(app, document.getElementById('root')!, { keep: !SEE });
paintCode(document.body);
noticesStandClear();
nameWidgets(running, panels);
// The page's own panels are not widgets to show or hide: the tree is in every tab, and a blank tab is closed by its ×.
for (const { id } of pagePanels) {
  const shows = running.commands.get(`panel.${id}`);
  if (shows) running.commands.add({ ...shows, paletteOnly: true });
}
if (isDesktop()) document.documentElement.dataset.desktop = '';
document.title = SEE ? `${panels.find((one) => one.id === SEE)!.title}, Moonforge` : info.defaults.title!; // the kit writes the app's few words after it, and this one has none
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
