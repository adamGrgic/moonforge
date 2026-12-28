// The notebook on the page: a folder's lesson from top to bottom, each piece of code with what came of it under it. Everything is worked
// out again as it is written, so that what stands under a piece is always what the pieces above it come to now.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import type { CodeProblem } from '../../moonglass/src/core/code.ts';
import { CodeView, MarkdownEditor, Prose, tooltip, TransportBar, useChanged, useHeard } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import { Cells } from './cells.ts';
import { DraftLine } from './draftview.tsx';
import type { Done } from './engine/cook.ts';
import { Kitchen } from './engine/kitchen.ts';
import type { OnPage } from './hall/here.tsx';
import { sharedWorker } from './engine/shared.ts';
import type { Piece, Ran, Standing, Way } from './notebook.ts';
import { addable, bare, cellsOf, chainsOf, hasRunBar, keptOf, PAGE_WAY, putAfter, ranAll, readsFrom, retyped, ROOM, standingAt, without, written } from './notebook.ts';
import { UNDO_MS } from './notices.ts';
import type { Stepping } from './playhead.ts';
import { Steppings } from './playhead.ts';
import type { Print } from './prints.ts';
import { Prints, TALL, WIDE } from './prints.ts';
import type { Light } from './shader.ts';
import { languageNamed } from './program.ts';
import { went } from './programs.ts';
import { Outcome, RunOrStop } from './programview.tsx';
import { useHeld } from './ranview.tsx';
import type { ToolPacks } from './toolpacks.ts';
import { PackCell } from './toolpackview.tsx';
import type { Code } from './tree.ts';
import type { PageFocus } from './pageview.tsx';
import { Again, calledOf, Check, Run } from './pageview.tsx';
import type { Onward } from './pageview.tsx';
import { focusOf } from './page.ts';
import { Update } from './panels.tsx';
import type { Judged } from './steps.ts';
import { introOf, stepAfter } from './steps.ts';
import type { Leans, Visuals } from './visualsview.tsx';
import { useInk, visualProse } from './visualsview.tsx';
import type { Writing } from './writing.ts';
import { beganAs, putIn, standsAt } from './writing.ts';

const NAMES: Readonly<Record<Code, string>> = { assembly: 'Assembly', shader: 'Shader', recipe: 'Recipe', program: 'Program' };
const LANG: Readonly<Record<Code, string>> = { assembly: 'shell', shader: 'glsl', recipe: '', program: 'python' };

/** What came of a piece of a recipe: the picture after its last line. */
interface Cooked {
  done: Done | null;
  problems: CodeProblem[];
  wrong: string | null;
}

/** What a notebook has that outlasts one drawing of it: its kitchens, its prints, and where each piece of assembly is stepped to. */
class Works {
  /** What came of each piece, as it was drawn last, by its cell's key. */
  ran: ReadonlyMap<string, Ran | null> = new Map();
  private readonly heard = new Set<() => void>();
  private readonly start = sharedWorker(() => new Worker(new URL('engine/worker.js', document.baseURI), { type: 'module' }));
  private readonly kitchens: Kitchen[] = [];
  readonly prints: Prints;
  constructor(app: MoonGlass, light: () => Light) {
    this.prints = new Prints(app.frames, light, this.tell);
  }
  listen = (heard: () => void): (() => void) => (this.heard.add(heard), () => void this.heard.delete(heard));
  private tell = (): void => {
    for (const one of this.heard) one();
  };
  kitchen = (at: number): Kitchen => (this.kitchens[at] ??= new Kitchen(this.tell, this.listen, this.start));
  /** Where each piece of assembly is stepped to, held by its cell: a cell put in above it moves no step to another. */
  readonly steppings = new Steppings((cell) => {
    const ran = this.ran.get(cell);
    return ran?.states.length ? { source: ran.source, steps: ran.states.length - 1 } : null;
  }, this.tell, this.listen);
}

export interface NotebookProps {
  app: MoonGlass;
  bench: Bench;
  light: () => Light;
  /** Heard when what the picture is drawn with changes: whether time goes on. */
  lightHeard: (heard: () => void) => () => void;
  /** Opens a file by itself. */
  onOpen: (file: string) => void;
  /** On the page, goes to another lesson: the one that took the place of this one. */
  onLesson?: (lesson: string) => void;
  /** Opens the lesson's own text, its Markdown, as a file by itself. */
  onFile: () => void;
  /** On the page, told the piece in focus, which the column beside it follows. */
  focus?: PageFocus;
  /** Where one goes on to once an answer is right. */
  onward?: () => Onward | null;
  /** The packs a cell may need, offered at its top on the page. */
  packs?: ToolPacks | null;
  failed?: (error: Error) => void;
  /** How a page is shown in a frame of no origin, for a simulation written in a text cell; without it one is shown as its code. */
  show?: (html: string) => Promise<string>;
  /** On the page, the lines of a lesson that builds a step of the hall; null where there is no hall (hall/here.tsx). */
  hall?: OnPage | null;
  /** The lessons a text cell says it leans on, by their ids. */
  leans: Leans;
}

/** Words being written, and the lesson, or the folder or file with no lesson yet, beside which they are kept. */
interface Kept {
  id: string;
  one: Writing;
}

export function Notebook({ app, bench, light, lightHeard, onOpen, onLesson = onOpen, onFile, focus, onward, packs, failed, show, hall, leans }: NotebookProps) {
  const works = useMemo(() => new Works(app, light), []);
  useHeard(bench.listen);
  useHeard(works.listen);
  useHeard(lightHeard);
  useEffect(() => () => works.prints.dispose(), []);
  const { tree } = bench;
  const { folder, lesson, files } = bench.folder;
  const text = lesson ? bench.codeOf(lesson.id) : '';
  const all = files.map(({ id, kind, name }) => ({ id, kind: kind as Code, name, text: bench.codeOf(id) }));
  // Each cell goes on from those above it: one lesson-wide choice of it is to come back as a design of its own.
  const rest: Way = PAGE_WAY;
  // How a cell runs, going on from the one above or from nothing, is as its course says, never the learner's to turn: a file's cell
  // takes its way from the lesson as it came, so that a way turned here before is let go of quietly (cellsOf, which screen.md reads too).
  const came = lesson ? tree.came(lesson.id) : '';
  const key = JSON.stringify([text, all, rest, came]);
  const { pieces, ran, chains } = useMemo(() => {
    const pieces: Piece[] = cellsOf(text, came, all);
    return { pieces, ran: ranAll(pieces, rest), chains: chainsOf(pieces, rest) };
  }, [key]);
  useEffect(() => chains.forEach((chain, at) => works.kitchen(at).cook(chain.text, true)), [chains]);
  // What is held of a cell, that it is in focus, the step it is at and the words being written in it, is held by its key, not its number.
  const home = lesson?.id ?? folder?.id ?? files[0]?.id ?? '';
  const own = useMemo(() => new Cells(), []);
  const cells = (focus?.cells ?? own).look(home, pieces);
  works.ran = new Map(cells.map((cell, at) => [cell, ran[at] ?? null]));
  const steppingAt = (at: number): Stepping => works.steppings.of(cells[at]!);
  // The keys step the piece that has the keyboard, and the lab's run again once none has it.
  const keys = (at: number | null) => {
    if (at !== null) bench.keyed = steppingAt(at).transport;
    else if (works.steppings.owns(bench.keyed)) bench.keyed = null;
  };
  useEffect(() => () => keys(null), []);

  const cooked = new Map<number, Cooked>();
  chains.forEach((chain, at) => {
    const { steps, done, problems, none } = works.kitchen(at);
    for (const one of chain.pieces) {
      const to = one.from + one.lines;
      const last = steps.findLastIndex((step, k) => step.line <= to && k < done.length);
      const above = problems.some((each) => each.line <= one.from);
      cooked.set(one.at, {
        done: done[last] ?? null,
        problems: problems.filter((each) => each.line > one.from && each.line <= to).map((each) => ({ ...each, line: each.line - one.from })),
        wrong: none ? `rocketfactory’s engine is not here. ${none}` : above ? 'This goes on from the cell above, which has to be mended first.' : null,
      });
    }
  });
  const prints = pieces.flatMap((piece, at): Print[] => {
    if (piece.kind !== 'shader') return [];
    const from = readsFrom(pieces, at, rest);
    return [{ at, code: piece.text, reads: from === null ? null : pieces[from]!.kind === 'shader' ? { print: from } : (cooked.get(from)?.done?.picture ?? null) }];
  });
  useEffect(() => works.prints.set(prints), [key, ...prints.map((one) => one.reads && 'data' in one.reads && one.reads.data)]);
  useEffect(() => works.prints.again(), [JSON.stringify(light())]);

  /** The words opened by Edit or by Add, where nothing is typed yet: where they stand (`slotOf`), and what they begin from. */
  const [editing, setEditing] = useState<{ slot: string; one: Writing } | null>(null);
  /** The piece of code just put in, for the keyboard. */
  const [fresh, setFresh] = useState<number | null>(null);
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => setEditing(null), [lesson?.id, folder?.id]);
  useEffect(() => {
    if (fresh === null) return;
    page.current?.querySelectorAll<HTMLElement>('.nb-piece')[fresh]?.querySelector('textarea')?.focus();
    setFresh(null);
  }, [fresh, pieces]);
  /** The lesson's text becomes another, made from the one that is seen or from `from`; a folder that has no lesson yet is given one. */
  const change = (to: (text: string) => string, from = text) => {
    const into = lesson ?? tree.lessonFor(folder, files[0] ?? null);
    bench.write(into.id, to(from), from);
    if (!lesson) bench.open(files[0]?.id ?? into.id);
  };
  // What a cell's code is wrong in is marked once its writer pauses, about 600 ms after their last key, as a code editor marks it: till
  // then the marks stand as they were, so that a line half written is not called wrong while it is being written.
  const [, pause] = useState(0);
  const shownProblems = useRef(new Map<number, readonly CodeProblem[]>());
  const pausing = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const typing = (at: number) => {
    clearTimeout(pausing.current.get(at));
    pausing.current.set(at, setTimeout(() => (pausing.current.delete(at), pause((n) => n + 1)), 600));
  };
  const settled = (at: number, now: readonly CodeProblem[]): readonly CodeProblem[] => {
    if (pausing.current.has(at)) return shownProblems.current.get(at) ?? [];
    shownProblems.current.set(at, now);
    return now;
  };
  const write = (piece: Piece, body: string) => {
    if (!piece.file) return change((now) => written(now, piece, body));
    bench.write(piece.file, body);
    bench.onWritten(piece.file, body);
  };
  // Words are kept as they are typed (writing.ts), and stand where they are written until Done puts them in the lesson or Escape throws
  // them away: after another lesson, another tab or a reload they are there. Beside a folder with no lesson yet they are its own.
  const slotOf = (one: Writing): string | null => {
    const at = standsAt(one, pieces, all);
    return at === null ? null : one.add ? `+${cells[at] ?? ''}` : cells[at]!;
  };
  const writings = [...new Set([lesson?.id, folder?.id, ...files.map((one) => one.id)])].flatMap((id) => (id ? bench.writingsOf(id).map((one): Kept & { slot: string | null } => ({ id, one, slot: slotOf(one) })) : []));
  const begin = (slot: string, at: number, add: boolean) => setEditing({ slot, one: { from: text, at, add, words: add ? '' : pieces[at]!.text } });
  /** The writing at a place, closed; its cell keeps the keyboard. */
  const closed = (slot: string) => {
    setEditing((now) => (now?.slot === slot ? null : now));
    const at = cells.indexOf(slot);
    if (at >= 0) requestAnimationFrame(() => page.current?.querySelectorAll<HTMLElement>('.nb-piece')[at]?.querySelector<HTMLElement>('.nb-edit')?.focus());
  };
  /** Words being written at a place, where some are: those kept there last, or those just opened. `lost` where their cell is gone. */
  const writingAt = (slot: string, kept: Kept | null = writings.findLast((one) => one.slot === slot) ?? null, lost = false) => {
    const begun = editing?.slot === slot ? editing.one : null;
    if (!kept && !begun) return null;
    return (
      <Writer
        key={`writing:${slot}`}
        begun={begun}
        kept={kept}
        lost={lost}
        onType={(was, words) => {
          const from = was?.one ?? begun ?? kept!.one;
          const next = words === beganAs(from, all) ? null : { ...from, words };
          // Back as they began there is nothing to keep, and they are still open.
          if (!next) setEditing({ slot, one: { ...from, words } });
          const id = was?.id ?? home;
          bench.keepWriting(id, was?.one ?? null, next);
          return next && { id, one: next };
        }}
        onDone={(mine) => {
          closed(slot);
          if (!mine) return;
          // In the lesson first, and only then no draft: refused there, they are kept as any text that was refused is.
          const into = putIn(mine.one, text, pieces, all);
          if (into && into.to !== into.from) change(() => into.to, into.from);
          bench.keepWriting(mine.id, mine.one, null);
        }}
        onBack={(mine) => {
          closed(slot);
          if (!mine) return;
          const back = bench.keepWriting(mine.id, mine.one, null);
          app.toasts.add(mine.one.add || lost ? 'What you wrote was thrown away' : 'The words are as they were', { ms: UNDO_MS, action: { label: 'Undo', run: back } });
        }}
      />
    );
  };
  const put = (after: number, kind: 'words' | Code) => {
    if (kind === 'words') return begin(`+${cells[after] ?? ''}`, after, true);
    change((now) => putAfter(now, pieces, after, kind, ''));
    setFresh(after + 1);
  };
  const remove = (piece: Piece) => {
    if (!lesson) return;
    change((now) => without(now, piece));
    app.toasts.add('That cell was deleted', { ms: UNDO_MS, action: { label: 'Undo', run: () => void bench.takeBack(lesson.id, text, without(text, piece)) } });
  };
  const Add = ({ after }: { after: number }) => (
    <div class="nb-add" data-end={after === pieces.length - 1 || undefined}>
      <span aria-hidden="true">Add</span>
      <button type="button" class="mg-control mg-button quiet" aria-label="Add text here" onClick={() => put(after, 'words')}>
        Text
      </button>
      {/* A code block in the language the notebook already writes in; its language is chosen on the block itself. */}
      <button type="button" class="mg-control mg-button quiet" aria-label="Add a code block here" onClick={() => put(after, addable(pieces).find((one) => one !== 'words') ?? 'assembly')}>
        Code block
      </button>
    </div>
  );
  // What a text cell shows besides its words: the lesson's figures, its diagrams, tables and simulations (visualsview.tsx).
  const ink = useInk();
  const visuals: Visuals | undefined = show ? { app, show, ink, leans, figures: (lesson ? tree.labOf(lesson)?.figures : undefined) ?? {} } : undefined;
  /** Where a piece of assembly stands at the step it is stepped to; null before anyone steps, and as it is written. */
  const stood = (at: number): Standing | null => {
    const step = ran[at] ? steppingAt(at).at : null;
    return step === null ? null : standingAt(ran[at]!, step);
  };
  // The piece in focus, told after each drawing: the column beside the page follows it, and its steps as they are taken.
  useHeard(focus ? focus.listen : () => () => {});
  useEffect(() => void focus?.choose(null), [lesson?.id, folder?.id]);
  const focused = focus ? focusOf(pieces, focus.at) : null;
  // On the page Check my answer stands under each piece it judges: the lesson's file, and the file of each step after it.
  const judged: Judged[] = focus && lesson ? bench.judged : [];
  // A cell gone into is the file worked on, so that what is checked, run and shown beside it is that cell's. Before anyone goes into
  // one, what was opened stays as it is.
  const focusedFile = focus && focused !== null && focused === focus.at ? pieces[focused]?.file : null;
  useEffect(() => {
    if (focusedFile && bench.code?.id !== focusedFile && tree.get(focusedFile)) bench.open(focusedFile);
  }, [focusedFile]);
  const on = focus && bench.toRead ? (onward?.() ?? null) : null;
  /** Where a right answer of a step goes on to: the next step, down the page; after the last, on as the lesson goes. */
  const onwardFrom = (step: Judged) => (): Onward | null => {
    const next = stepAfter(judged, step.file);
    if (!next) return onward?.() ?? null;
    return {
      label: 'Next step',
      sign: '↓',
      go: () => {
        const drawn = page.current?.querySelectorAll<HTMLElement>('.nb-piece');
        const calm = document.documentElement.dataset.motion === 'calm' || matchMedia('(prefers-reduced-motion: reduce)').matches;
        drawn?.[introOf(pieces, step.at, next)]?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
        focus?.choose(next.at);
        drawn?.[next.at]?.querySelector<HTMLElement>('textarea')?.focus({ preventScroll: true });
      },
    };
  };
  useEffect(() => {
    if (!focus) return;
    const piece = focused === null ? null : pieces[focused]!;
    focus.saw(piece && focused !== null ? { lesson: lesson?.id ?? folder?.id ?? null, at: focused, cell: cells[focused]!, kind: piece.kind as Code, name: calledOf(piece, focused), file: piece.file, ran: ran[focused] ?? null, step: ran[focused] ? steppingAt(focused).at : null } : null);
  });

  /** Runs a piece and shows what it makes, with no score: a program run, assembly run to its end, a shader drawn again from its code
   *  now, a recipe cooked again. */
  const runPiece = (at: number) => {
    const piece = pieces[at];
    if (!piece || piece.kind === 'words') return;
    focus?.choose(at);
    if (piece.kind === 'program' && piece.file) return void bench.runFile({ id: piece.file, name: piece.name });
    if (piece.kind === 'assembly' && ran[at]?.states.length) return steppingAt(at).transport.timeline!.seek(ran[at]!.states.length - 1, true);
    if (piece.kind === 'shader') {
      if (piece.file) void bench.onRun(piece.file);
      return works.prints.again();
    }
    const chain = chains.findIndex((one) => one.pieces.some((each) => each.at === at));
    if (chain >= 0) works.kitchen(chain).cook(chains[chain]!.text, true);
  };
  /** What stops a cell's program, while it runs where it can be stopped. */
  const stopOf = ({ kind, file }: Piece) => (kind === 'program' && file && bench.programs.stops(file) ? () => void bench.programs.stop(file) : undefined);
  // What Run and Ctrl+Enter run is told the page's focus once this is drawn, never while it is drawn.
  useEffect(() => {
    if (focus) focus.run = () => (focused === null ? false : (runPiece(focused), true));
  });
  // Another lesson in the same place fades in where it is, as the kit has changed content do (decision 0175): at once with calm motion.
  const shownNow = lesson?.id ?? folder?.id ?? null;
  /** The step a piece stands at on the page, and the code it was run from: a line pointed at is shown while both are as they were. */
  const stepOf = (at: number): number | null => (ran[at] ? steppingAt(at).at : null);
  const sourceOf = (at: number): string => ran[at]?.source ?? pieces[at]?.text ?? '';
  const pointed = focus?.pointed;
  const pointedAt = (at: number) => (pointed && pointed.lesson === shownNow && pointed.at === at && pointed.source === sourceOf(at) && pointed.step === stepOf(at) ? pointed : null);
  const pointMarks = (at: number) => {
    const one = pointedAt(at);
    return one ? [{ line: one.line, says: one.says, tone: 2 as const }] : [];
  };
  // The agent beside the person is told the lesson as it is drawn here, and steps, points and focuses here, so that what it says of a
  // run is what is on the screen (seen.ts). Told after each drawing, as Run is, and taken back once no notebook is drawn.
  useEffect(() => {
    if (!focus) return;
    const marked = pieces.map((_, at) => pointedAt(at)).find(Boolean) ?? null;
    focus.page = {
      pieces,
      ran,
      focused,
      stepOf,
      marked: marked && { at: marked.at, line: marked.line, says: marked.says },
      focus: (at) => {
        focus.choose(at);
        const calm = document.documentElement.dataset.motion === 'calm' || matchMedia('(prefers-reduced-motion: reduce)').matches;
        page.current?.querySelectorAll<HTMLElement>('.nb-piece')[at]?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
      },
      seek: (at, to) => steppingAt(at).transport.timeline!.seek(to, true),
      point: (at, mark) => focus.point(mark && { lesson: shownNow, at, ...mark, source: sourceOf(at), step: stepOf(at) }),
    };
  });
  useEffect(
    () => () => {
      if (focus) focus.page = null;
    },
    [],
  );
  const waiting = focus ? bench.waiting : new Set<string>();
  const changed = useChanged(shownNow);
  return (
    <div class="nb mg-quiet-scroll">
      <div class="nb-page" ref={page} key={focus ? (shownNow ?? '') : undefined} data-changed={focus && changed ? '' : undefined} data-writes={home || undefined}>
        <div class="nb-head">
          <h2>{folder?.name ?? (lesson && focus ? tree.titleOf(lesson) : lesson?.name) ?? files[0]?.name ?? 'Nothing here yet'}</h2>
          {lesson && (
            <button type="button" class="mg-control mg-button quiet" {...tooltip('The lesson’s own text, its Markdown, in a tab')} onClick={onFile}>
              Open as a file
            </button>
          )}
        </div>
        {focus && hall && lesson && <hall.Under lesson={lesson.id} />}
        {/* On the page, what an update left to settle stands under the title: the Lesson panel's own line, which never opens here. */}
        {focus && lesson && <Update key={lesson.id} app={app} bench={bench} title={tree.titleOf(lesson)} onLesson={onLesson} />}
        {lesson && <DraftLine bench={bench} id={lesson.id} />}
        {writings.filter((one) => one.slot === null).map((one, k) => writingAt(`lost:${k}`, one, true))}
        {pieces.length > 0 && <Add after={-1} />}
        {writingAt('+')}
        {pieces.map((piece, at) => (
          <div
            key={cells[at]}
            class="nb-piece"
            data-kind={piece.kind}
            data-writes={piece.file ?? undefined}
            data-mf-lang={piece.kind === 'words' ? undefined : piece.kind}
            data-focus={focus && at === focused ? '' : undefined}
            onFocusIn={piece.kind === 'assembly' ? () => (keys(at), focus?.choose(at)) : piece.kind !== 'words' ? () => focus?.choose(at) : undefined}
            onPointerDown={piece.kind === 'words' ? undefined : () => focus?.choose(at)}
            onFocusOut={piece.kind === 'assembly' ? (event) => !event.currentTarget.contains(event.relatedTarget as Node | null) && keys(null) : undefined}
          >
            {piece.file && <DraftLine bench={bench} id={piece.file} />}
            {/* Also over a step that is folded: it was done, and why it is not now is said before it can be answered. */}
            {piece.file && <Again bench={bench} file={piece.file} />}
            {piece.kind === 'words' ? (
              (writingAt(cells[at]!) ?? <Words text={bench.inWords(piece.text, lesson)} visuals={visuals} onEdit={() => begin(cells[at]!, at, false)} />)
            ) : piece.file && waiting.has(piece.file) ? (
              // A step that goes on from the one above waits for it: one quiet line, its code neither shown nor reached, until the step
              // above is right, and then it begins as what was written there.
              <p class="nb-waits">Finish the step above first</p>
            ) : (
              <>
                {/* The words of whoever points at a line stand over the code, as in the panels: the code box says them to a reader alone. */}
                {pointedAt(at)?.says && (
                  <p class="mf-pointed" aria-hidden="true">
                    Line {pointedAt(at)!.line}: {pointedAt(at)!.says}
                  </p>
                )}
                <CodeView
                  // The box holds three empty lines past the code's last, its own room (the kit's `roomBelow`): pressed, gone into
                  // with ↓ or typed in as any line, and never kept. What is typed there is the code from then on, and the room moves on.
                  text={bare(piece.text)}
                  roomBelow={ROOM}
                  lang={piece.kind === 'program' ? languageNamed(piece.name).colours : LANG[piece.kind]}
                  label={piece.file ? piece.name : `${NAMES[piece.kind]}, piece ${at + 1}`}
                  editable
                  find={false}
                  tall="60vh"
                  onChange={(body) => (typing(at), write(piece, keptOf(body, piece.text)))}
                  marks={[...pointMarks(at), ...(piece.kind === 'assembly' ? marksOf(stood(at)) : [])]}
                  problems={settled(at, piece.kind === 'assembly' ? (ran[at]?.problems ?? []) : piece.kind === 'recipe' ? (cooked.get(at)?.problems ?? []) : piece.kind === 'program' ? (piece.file ? bench.programs.wrongIn(piece.file, bench.codeOf(piece.file)) : []) : works.prints.problems(piece.text))}
                  head={
                    <span class="nb-bar">
                      {piece.file ? (
                        <button type="button" class="mf-step" onClick={() => onOpen(piece.file!)}>
                          {piece.name}
                        </button>
                      ) : (
                        <select class="mg-control nb-language" aria-label="The block's language" value={piece.kind} onChange={(event) => change((now) => retyped(now, piece, (event.target as HTMLSelectElement).value as 'assembly' | 'shader' | 'recipe'))}>
                          {(['assembly', 'shader', 'recipe'] as const).map((one) => (
                            <option key={one} value={one}>
                              {NAMES[one]}
                            </option>
                          ))}
                        </select>
                      )}
                      {/* What a program's language needs that is not here, offered in one line under its label. */}
                      {focus && packs && piece.kind === 'program' && <PackCell packs={packs} language={languageNamed(piece.name).id} failed={failed ?? (() => {})} />}
                      {!piece.file && (
                        <button type="button" class="mg-control mg-button quiet nb-remove" onClick={() => remove(piece)}>
                          Delete
                        </button>
                      )}
                    </span>
                  }
                />
                {piece.kind === 'assembly' && piece.text.trim() && <Stepped app={app} at={at} ran={ran[at]!} stepping={steppingAt(at)} standing={stood(at)} played={!!focus} />}
                {piece.kind === 'program' && piece.file && <Programmed app={app} bench={bench} file={piece.file} name={piece.name} beside={!!focus} />}
                {piece.kind === 'recipe' && <Cook cooked={cooked.get(at)!} />}
                {/* Under a cell on the page: Run, then Check my answer where the cell is judged; Run alone where it is not; an assembly cell
                    runs from its own playhead, so it has Check my answer alone where it is judged. */}
                {judged.filter((step) => step.at === at && !waiting.has(step.file)).map((step) => (
                  <Check key={step.file} app={app} bench={bench} file={step.file} onward={onwardFrom(step)} onCheck={() => (bench.code?.id !== step.file && bench.open(step.file), focus?.choose(at))} onRun={piece.kind === 'assembly' ? undefined : () => runPiece(at)} onStop={stopOf(piece)} right={hall ? <hall.After file={step.file} /> : undefined} />
                ))}
                {focus && piece.kind !== 'assembly' && !judged.some((step) => step.at === at) && (
                  <div class="pg-check">
                    <div class="pg-check-row">
                      <Run onRun={() => runPiece(at)} onStop={stopOf(piece)} />
                    </div>
                  </div>
                )}
                {/* On the page the picture is in the column beside it, and drawn once. */}
                {piece.kind === 'shader' && piece.text.trim() && !focus && (works.prints.none ? <p class="nb-wrong">{works.prints.none}</p> : <canvas class="nb-picture" ref={usePlace(works.prints, at)} width={WIDE} height={TALL} role="img" aria-label={`The picture of piece ${at + 1}`} />)}
              </>
            )}
            <Add after={at} />
            {writingAt(`+${cells[at]}`)}
          </div>
        ))}
        {pieces.length === 0 && <Add after={-1} />}
        {/* A lesson to read has no answer to go on from: its one way on stands at its foot, and going by it marks the lesson done. */}
        {on && (
          <button type="button" class="mg-control mg-button primary pg-onward nb-onward" aria-keyshortcuts="Alt+N" {...tooltip(on.label, 'Alt+N')} onClick={on.go}>
            {on.label} →
          </button>
        )}
      </div>
    </div>
  );
}

/** A program is run when it is asked for, and not as it is written: what is under it is what came of it last. */
function Programmed({ app, bench, file, name, beside = false }: { app: MoonGlass; bench: Bench; file: string; name: string; beside?: boolean }) {
  const ran = bench.programs.of(file);
  return (
    <div class="nb-ran">
      {/* On the page a cell is run from ▶ by its name, and what it printed is in Output beside it alone; here only how it went. */}
      <div class="mf-go">
        {!beside && (
          <RunOrStop bench={bench} id={file} onRun={() => void bench.runFile({ id: file, name })} />
        )}
        <p class="mf-says" role="status" {...useHeld(file, ran.busy)}>
          {went(ran, !beside)}
        </p>
      </div>
      {!beside && <Outcome app={app} bench={bench} file={file} ran={ran} />}
    </div>
  );
}

/** One way to hand a canvas over for each piece, the same each time it is drawn. */
const placed = new WeakMap<Prints, Map<number, (canvas: HTMLCanvasElement | null) => void>>();
function usePlace(prints: Prints, at: number): (canvas: HTMLCanvasElement | null) => void {
  let all = placed.get(prints);
  if (!all) placed.set(prints, (all = new Map()));
  let one = all.get(at);
  if (!one) all.set(at, (one = prints.place(at)));
  return one;
}

/** Words, read until Edit opens them to be written. A double press picks a word, as it does anywhere. */
function Words({ text, visuals, onEdit }: { text: string; visuals?: Visuals; onEdit: () => void }) {
  return (
    <div class="nb-words">
      <button type="button" class="mg-control mg-button quiet nb-edit" onClick={onEdit}>
        Edit
      </button>
      <Prose look="article" {...(visuals ? visualProse(visuals, text) : { source: text })} />
    </div>
  );
}

interface WriterProps {
  /** Words just opened, before anything is typed in them; null where they are there from before. */
  begun: Writing | null;
  /** The words as they are kept, from here or from another window. */
  kept: Kept | null;
  /** Their cell is no longer in the lesson. */
  lost: boolean;
  /** Keeps what is typed in the place of what was kept of it before, and answers what is kept now. */
  onType: (was: Kept | null, words: string) => Kept | null;
  onDone: (kept: Kept | null) => void;
  onBack: (kept: Kept | null) => void;
}
/** Words being written, each key kept: Done or Ctrl+Enter puts them in the lesson, and Escape puts them back as they were. Once something
 *  is typed here it is this window's own writing that is shown, whatever another window writes in the same place. */
function Writer({ begun, kept, lost, onType, onDone, onBack }: WriterProps) {
  const typed = useRef<{ kept: Kept | null; words: string } | null>(null);
  const [, again] = useState(0);
  const words = typed.current ? typed.current.words : (kept?.one.words ?? begun?.words ?? '');
  const [height] = useState(() => Math.max(140, Math.min(460, 60 + words.split('\n').length * 24)));
  const box = useRef<HTMLDivElement>(null);
  // Opened by a press they take the keyboard; there again after another lesson, they leave it where it is.
  useEffect(() => {
    if (begun) box.current?.querySelector('textarea')?.focus();
  }, []);
  const mine = () => (typed.current ? typed.current.kept : kept);
  const end = (how: (kept: Kept | null) => void) => {
    const was = mine();
    typed.current = null;
    how(was);
  };
  return (
    <div
      class="nb-words is-written"
      onKeyDown={(event) => {
        // An Escape that closed something of the editor's own, or a word half composed, puts nothing back.
        const escaped = !event.defaultPrevented && !event.isComposing;
        const how = event.key === 'Enter' && (event.ctrlKey || event.metaKey) ? onDone : escaped && event.key === 'Escape' ? onBack : null;
        if (how) (event.preventDefault(), event.stopPropagation(), end(how));
      }}
    >
      <div ref={box}>
        <MarkdownEditor
          label="These words"
          value={words}
          height={height}
          onChange={(to) => {
            typed.current = { kept: onType(mine(), to), words: to };
            again((n) => n + 1);
          }}
        />
      </div>
      <div class="nb-writes">
        <p role="status">{mine() && (lost ? 'The cell these words were written in is no longer here. They are not in the lesson yet: Done puts them in a cell of their own.' : 'These words are not in the lesson yet.')}</p>
        <button type="button" class="mg-control mg-button quiet" aria-keyshortcuts="Escape" {...tooltip(lost || (kept?.one ?? begun)?.add ? 'Throws these words away' : 'Puts the words back as they were', 'Esc')} onClick={() => end(onBack)}>
          {lost || (kept?.one ?? begun)?.add ? 'Throw away' : 'Put back'}
        </button>
        <button type="button" class="mg-control mg-button" aria-keyshortcuts="Control+Enter" {...tooltip('Puts these words in the lesson', 'Ctrl+Enter')} onClick={() => end(onDone)}>
          Done
        </button>
      </div>
    </div>
  );
}

const marksOf = (standing: Standing | null) => (standing?.line ? [{ line: standing.line, says: 'Runs next' }] : []);

/** A piece of assembly with the lab's bar under it: what the whole run came to until somebody steps, and then that step. */
function Stepped({ app, at, ran, stepping, standing, played = false }: { app: MoonGlass; at: number; ran: Ran; stepping: Stepping; standing: Standing | null; played?: boolean }) {
  return (
    <>
      {hasRunBar(ran) && (
        <div class="nb-run">
          <TransportBar model={stepping.transport} app={app} label={`The run of piece ${at + 1}`} />
        </div>
      )}
      {/* On the page nothing is said of a run until it is played: an edit puts it back before its first step. */}
      {standing ? <Stood standing={standing} /> : played ? null : <Came ran={ran} />}
    </>
  );
}

/** The registers and memory at a step, with what that step changed standing out. */
function Stood({ standing: { says, registers, memory } }: { standing: Standing }) {
  const one = (name: string, now: number, was: number | null) => (
    <span key={name} data-new={was === null ? undefined : ''}>
      <code>{name}</code> {was !== null && <s>{said(was)}</s>} <strong>{said(now)}</strong>
    </span>
  );
  return (
    <>
      <p class="mf-says nb-says" role="status">
        {says}
      </p>
      {registers.length + memory.length > 0 && (
        <p class="nb-came nb-stood">
          {registers.map((each) => one(each.name, each.now, each.was))}
          {memory.slice(0, 16).map((each) => one(String(each.address), each.now, each.was))}
          {memory.length > 16 && <span>and {memory.length - 16} more places in memory</span>}
        </p>
      )}
    </>
  );
}

const said = (n: number) => String(n).replace('-', '−');
function Came({ ran }: { ran: Ran }) {
  const { registers, memory, steps, wrong, problems } = ran;
  if (wrong) return <p class="nb-wrong">{wrong}</p>;
  if (problems.length) return null;
  if (!registers.length && !memory.length) return <p class="nb-came">{steps ? 'It ran, and wrote nothing.' : 'Nothing is run here.'}</p>;
  const change = (name: string, was: number, now: number) => (
    <span key={name}>
      <code>{name}</code> {was !== now && <s>{said(was)}</s>} <strong>{said(now)}</strong>
    </span>
  );
  return (
    <p class="nb-came">
      {registers.map((one) => change(one.name, one.was, one.now))}
      {memory.slice(0, 16).map((one) => change(String(one.address), one.was, one.now))}
      {memory.length > 16 && <span>and {memory.length - 16} more places in memory</span>}
    </p>
  );
}

function Cook({ cooked: { done, wrong, problems } }: { cooked: Cooked }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const picture = done?.picture ?? null;
  useEffect(() => {
    if (!picture || !canvas.current) return;
    [canvas.current.width, canvas.current.height] = [picture.width, picture.height];
    canvas.current.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(picture.data), picture.width, picture.height), 0, 0);
  }, [picture]);
  return (
    <>
      {wrong && <p class="nb-wrong">{wrong}</p>}
      {picture && <canvas class="nb-picture" ref={canvas} role="img" aria-label={done!.said} data-old={wrong || problems.length ? '' : undefined} />}
      {done && !wrong && <p class="nb-came">{done.said}</p>}
    </>
  );
}

