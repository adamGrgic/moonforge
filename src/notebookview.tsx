// The notebook on the page: a folder's lesson from top to bottom, each piece of code with what came of it under it. Everything is worked
// out again as it is written, so that what stands under a piece is always what the pieces above it come to now.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import type { CodeProblem } from '../../moonglass/src/core/code.ts';
import { CodeView, MarkdownEditor, Prose, TransportBar, useChanged, useHeard } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import type { Done } from './engine/cook.ts';
import { Kitchen } from './engine/kitchen.ts';
import { sharedWorker } from './engine/shared.ts';
import type { Piece, Ran, Standing, Way } from './notebook.ts';
import { addable, bare, cellsOf, chainsOf, keptOf, PAGE_WAY, putAfter, ranAll, readsFrom, retyped, ROOM, standingAt, without, written } from './notebook.ts';
import { Stepping } from './playhead.ts';
import type { Print } from './prints.ts';
import { Prints, TALL, WIDE } from './prints.ts';
import type { Light } from './shader.ts';
import { languageNamed } from './program.ts';
import { Outcome, went } from './programview.tsx';
import type { ToolPacks } from './toolpacks.ts';
import { PackCell } from './toolpackview.tsx';
import type { Code } from './tree.ts';
import type { PageFocus } from './pageview.tsx';
import { calledOf, Check, Run } from './pageview.tsx';
import type { Onward } from './pageview.tsx';
import { focusOf } from './page.ts';
import { Update } from './panels.tsx';
import type { Judged } from './steps.ts';
import { introOf, stepAfter } from './steps.ts';
import type { Visuals } from './visualsview.tsx';
import { useInk, visualProse } from './visualsview.tsx';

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
  /** What came of each piece, as it was drawn last. */
  ran: readonly (Ran | null)[] = [];
  private readonly steppings: Stepping[] = [];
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
  stepping = (at: number): Stepping =>
    (this.steppings[at] ??= new Stepping(() => {
      const ran = this.ran[at];
      return ran?.states.length ? { source: ran.source, steps: ran.states.length - 1 } : null;
    }, this.tell, this.listen));
  /** Whether a run is one of this notebook's, which is let go of as it goes. */
  owns = (run: unknown): boolean => this.steppings.some((one) => one.transport === run);
}

export interface NotebookProps {
  app: MoonGlass;
  bench: Bench;
  light: () => Light;
  /** Heard when what the picture is drawn with changes: whether time goes on. */
  lightHeard: (heard: () => void) => () => void;
  /** Opens a file by itself. */
  onOpen: (file: string) => void;
  /** On the page, told the piece in focus, which the column beside it follows. */
  focus?: PageFocus;
  /** Where one goes on to once an answer is right. */
  onward?: () => Onward | null;
  /** The packs a cell may need, offered at its top on the page. */
  packs?: ToolPacks | null;
  failed?: (error: Error) => void;
  /** How a page is shown in a frame of no origin, for a simulation written in a text cell; without it one is shown as its code. */
  show?: (html: string) => Promise<string>;
}

export function Notebook({ app, bench, light, lightHeard, onOpen, focus, onward, packs, failed, show }: NotebookProps) {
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
  works.ran = ran;
  // The keys step the piece that has the keyboard, and the lab's run again once none has it.
  const keys = (at: number | null) => {
    if (at !== null) bench.keyed = works.stepping(at).transport;
    else if (works.owns(bench.keyed)) bench.keyed = null;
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

  const [editing, setEditing] = useState<number | null>(null);
  /** Words being written that are not there yet, after which piece; and the piece of code just put in, for the keyboard. */
  const [adding, setAdding] = useState<number | null>(null);
  const [fresh, setFresh] = useState<number | null>(null);
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => (setEditing(null), setAdding(null)), [lesson?.id, folder?.id]);
  useEffect(() => {
    if (fresh === null) return;
    page.current?.querySelectorAll<HTMLElement>('.nb-piece')[fresh]?.querySelector('textarea')?.focus();
    setFresh(null);
  }, [fresh, pieces]);
  /** The words that are being written as they were found, with the text they stood in: another window may change it meanwhile. */
  const found = useRef<{ text: string; piece: Piece } | null>(null);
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
  const put = (after: number, kind: 'words' | Code) => {
    if (kind === 'words') return setAdding(after);
    change((now) => putAfter(now, pieces, after, kind, ''));
    setFresh(after + 1);
  };
  const remove = (piece: Piece) => {
    if (!lesson) return;
    change((now) => without(now, piece));
    app.toasts.add('That cell was deleted', { action: { label: 'Undo', run: () => void bench.takeBack(lesson.id, text, without(text, piece)) } });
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
  const visuals: Visuals | undefined = show ? { app, show, ink, figures: (lesson ? tree.labOf(lesson)?.figures : undefined) ?? {} } : undefined;
  const Writing = ({ after }: { after: number }) => adding === after ? <Words text="" writing onWriting={() => setAdding(null)} onWrite={(body) => body.trim() && change((now) => putAfter(now, pieces, after, 'words', body))} /> : null;
  /** Where a piece of assembly stands at the step it is stepped to; null before anyone steps, and as it is written. */
  const stood = (at: number): Standing | null => {
    const step = ran[at] ? works.stepping(at).at : null;
    return step === null ? null : standingAt(ran[at]!, step);
  };
  // The piece in focus, told after each drawing: the column beside the page follows it, and its steps as they are taken.
  useHeard(focus ? focus.listen : () => () => {});
  useEffect(() => void focus?.choose(null), [lesson?.id, folder?.id]);
  const focused = focus ? focusOf(pieces, focus.chosen) : null;
  // On the page Check my answer stands under each piece it judges: the lesson's file, and the file of each step after it.
  const judged: Judged[] = focus && lesson ? bench.judged : [];
  // A cell gone into is the file worked on, so that what is checked, run and shown beside it is that cell's. Before anyone goes into
  // one, what was opened stays as it is.
  const focusedFile = focus && focus.chosen !== null && focused === focus.chosen ? pieces[focused]?.file : null;
  useEffect(() => {
    if (focusedFile && bench.code?.id !== focusedFile && tree.get(focusedFile)) bench.open(focusedFile);
  }, [focusedFile]);
  /** Where a right answer of a step goes on to: the next step, down the page; after the last, on as the lesson goes. */
  const onwardFrom = (step: Judged) => (): Onward | null => {
    const next = stepAfter(judged, step.file);
    if (!next) return onward?.() ?? null;
    return {
      label: 'Next step',
      sign: '↓',
      go: () => {
        const cells = page.current?.querySelectorAll<HTMLElement>('.nb-piece');
        const calm = document.documentElement.dataset.motion === 'calm' || matchMedia('(prefers-reduced-motion: reduce)').matches;
        cells?.[introOf(pieces, step.at, next)]?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
        focus?.choose(next.at);
        cells?.[next.at]?.querySelector<HTMLElement>('textarea')?.focus({ preventScroll: true });
      },
    };
  };
  useEffect(() => {
    if (!focus) return;
    const piece = focused === null ? null : pieces[focused]!;
    focus.saw(piece && focused !== null ? { lesson: lesson?.id ?? folder?.id ?? null, at: focused, kind: piece.kind as Code, name: calledOf(piece, focused), file: piece.file, ran: ran[focused] ?? null, step: ran[focused] ? works.stepping(focused).at : null } : null);
  });

  /** Runs a piece and shows what it makes, with no score: a program run, assembly run to its end, a shader drawn again from its code
   *  now, a recipe cooked again. */
  const runPiece = (at: number) => {
    const piece = pieces[at];
    if (!piece || piece.kind === 'words') return;
    focus?.choose(at);
    if (piece.kind === 'program' && piece.file) return void bench.programs.run({ id: piece.file, name: piece.name }, bench.codeOf(piece.file));
    if (piece.kind === 'assembly' && ran[at]?.states.length) return works.stepping(at).transport.timeline!.seek(ran[at]!.states.length - 1, true);
    if (piece.kind === 'shader') {
      if (piece.file) void bench.onRun(piece.file);
      return works.prints.again();
    }
    const chain = chains.findIndex((one) => one.pieces.some((each) => each.at === at));
    if (chain >= 0) works.kitchen(chain).cook(chains[chain]!.text, true);
  };
  // What Run and Ctrl+Enter run is told the page's focus once this is drawn, never while it is drawn.
  useEffect(() => {
    if (focus) focus.run = () => (focused === null ? false : (runPiece(focused), true));
  });
  // Another lesson in the same place fades in where it is, as the kit has changed content do (decision 0175): at once with calm motion.
  const shownNow = lesson?.id ?? folder?.id ?? null;
  /** The step a piece stands at on the page, and the code it was run from: a line pointed at is shown while both are as they were. */
  const stepOf = (at: number): number | null => (ran[at] ? works.stepping(at).at : null);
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
      seek: (at, to) => works.stepping(at).transport.timeline!.seek(to, true),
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
      <div class="nb-page" ref={page} key={focus ? (shownNow ?? '') : undefined} data-changed={focus && changed ? '' : undefined}>
        <div class="nb-head">
          <h2>{folder?.name ?? (lesson && focus ? tree.titleOf(lesson) : lesson?.name) ?? files[0]?.name ?? 'Nothing here yet'}</h2>
        </div>
        {/* On the page, what an update left to settle stands under the title: the Lesson panel's own line, which never opens here. */}
        {focus && lesson && <Update key={lesson.id} app={app} bench={bench} title={tree.titleOf(lesson)} />}
        {pieces.length > 0 && <Add after={-1} />}
        {Writing({ after: -1 })}
        {pieces.map((piece, at) => (
          <div
            key={`${lesson?.id}:${piece.file ?? at}`}
            class="nb-piece"
            data-kind={piece.kind}
            data-mf-lang={piece.kind === 'words' ? undefined : piece.kind}
            data-focus={focus && at === focused ? '' : undefined}
            onFocusIn={piece.kind === 'assembly' ? () => (keys(at), focus?.choose(at)) : piece.kind !== 'words' ? () => focus?.choose(at) : undefined}
            onPointerDown={piece.kind === 'words' ? undefined : () => focus?.choose(at)}
            onFocusOut={piece.kind === 'assembly' ? (event) => !event.currentTarget.contains(event.relatedTarget as Node | null) && keys(null) : undefined}
          >
            {piece.kind === 'words' ? (
              <Words
                text={piece.text}
                visuals={visuals}
                writing={editing === at}
                onWriting={(on) => (on && (found.current = { text, piece }), setEditing(on ? at : null))}
                onWrite={(body) => {
                  const was = found.current ?? { text, piece };
                  change((now) => (body.trim() ? written(now, was.piece, body) : without(now, was.piece)), was.text);
                }}
              />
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
                  problems={settled(at, piece.kind === 'assembly' ? (ran[at]?.problems ?? []) : piece.kind === 'recipe' ? (cooked.get(at)?.problems ?? []) : piece.kind === 'program' ? [] : works.prints.problems(piece.text))}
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
                {piece.kind === 'assembly' && piece.text.trim() && <Stepped app={app} at={at} ran={ran[at]!} stepping={works.stepping(at)} standing={stood(at)} played={!!focus} />}
                {piece.kind === 'program' && piece.file && <Programmed app={app} bench={bench} file={piece.file} name={piece.name} beside={!!focus} />}
                {piece.kind === 'recipe' && <Cook cooked={cooked.get(at)!} />}
                {/* Under a cell on the page: Run, then Check my answer where the cell is judged; Run alone where it is not; an assembly cell
                    runs from its own playhead, so it has Check my answer alone where it is judged. */}
                {judged.filter((step) => step.at === at && !waiting.has(step.file)).map((step) => (
                  <Check key={step.file} app={app} bench={bench} file={step.file} onward={onwardFrom(step)} onCheck={() => (bench.code?.id !== step.file && bench.open(step.file), focus?.choose(at))} onRun={piece.kind === 'assembly' ? undefined : () => runPiece(at)} />
                ))}
                {focus && piece.kind !== 'assembly' && !judged.some((step) => step.at === at) && (
                  <div class="pg-check">
                    <div class="pg-check-row">
                      <Run onRun={() => runPiece(at)} />
                    </div>
                  </div>
                )}
                {/* On the page the picture is in the column beside it, and drawn once. */}
                {piece.kind === 'shader' && piece.text.trim() && !focus && (works.prints.none ? <p class="nb-wrong">{works.prints.none}</p> : <canvas class="nb-picture" ref={usePlace(works.prints, at)} width={WIDE} height={TALL} role="img" aria-label={`The picture of piece ${at + 1}`} />)}
              </>
            )}
            <Add after={at} />
            {Writing({ after: at })}
          </div>
        ))}
        {pieces.length === 0 && <Add after={-1} />}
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
          <button type="button" class="mg-control mg-button" disabled={ran.busy} onClick={() => void bench.programs.run({ id: file, name }, bench.codeOf(file))}>
            Run
          </button>
        )}
        <p class="mf-says" role="status">
          {went(ran)}
        </p>
      </div>
      {!beside && <Outcome app={app} bench={bench} ran={ran} />}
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

/** Words, read until they are to be written: by Edit, or a double press on them. They are kept as they are left. */
function Words({ text, visuals, writing, onWriting, onWrite }: { text: string; visuals?: Visuals; writing: boolean; onWriting: (on: boolean) => void; onWrite: (text: string) => void }) {
  const draft = useRef<string | null>(null);
  const done = () => {
    const now = draft.current;
    draft.current = null;
    onWriting(false);
    if (now !== null && now !== text) onWrite(now);
  };
  if (!writing)
    return (
      <div class="nb-words" onDblClick={() => onWriting(true)}>
        <button type="button" class="mg-control mg-button quiet nb-edit" onClick={() => onWriting(true)}>
          Edit
        </button>
        <Prose look="article" {...(visuals ? visualProse(visuals, text) : { source: text })} />
      </div>
    );
  return (
    <div
      class="nb-words is-written"
      onKeyDown={(event) => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) (event.preventDefault(), event.stopPropagation(), done());
      }}
    >
      <Written text={text} draft={draft} height={Math.max(140, Math.min(460, 60 + text.split('\n').length * 24))} />
      <button type="button" class="mg-control mg-button" onClick={done}>
        Done
      </button>
    </div>
  );
}
function Written({ text, draft, height }: { text: string; draft: { current: string | null }; height: number }) {
  const [now, setNow] = useState(draft.current ?? text);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.querySelector('textarea')?.focus(), []);
  return (
    <div ref={box}>
      <MarkdownEditor label="These words" value={now} height={height} onChange={(to) => (setNow(to), (draft.current = to))} />
    </div>
  );
}

const marksOf = (standing: Standing | null) => (standing?.line ? [{ line: standing.line, says: 'Runs next' }] : []);

/** A piece of assembly with the lab's bar under it: what the whole run came to until somebody steps, and then that step. */
function Stepped({ app, at, ran, stepping, standing, played = false }: { app: MoonGlass; at: number; ran: Ran; stepping: Stepping; standing: Standing | null; played?: boolean }) {
  return (
    <>
      {ran.states.length > 1 && (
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

