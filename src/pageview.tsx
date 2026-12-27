// The lesson as one page, drawn (page.ts says how it lies): the piece in focus, which the notebook tells and the column beside it follows,
// and that column, flush on the page's ground, its tabs moonglass's ViewTabs.

import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { FigureTable, Prose, SmallHeading, tooltip, ViewTabs, useChanged, useHeard } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import { verdictOf } from './bench.ts';
import { Cells } from './cells.ts';
import type { Piece, Ran, Standing } from './notebook.ts';
import { standingAt } from './notebook.ts';
import type { Beside } from './page.ts';
import { besideOf, laidOf, NAMES, notStepped, RUN_BUTTON, shownOf, STALE_PICTURE, STOP_BUTTON } from './page.ts';
import { explained } from './riscv.ts';
import type { OnPage } from './seen.ts';
import { ANSWER_AGAIN } from './steps.ts';
import type { Code } from './tree.ts';

/** What the notebook says of the piece in focus. */
export interface InFocus {
  lesson: string | null;
  at: number;
  /** Its key (cells.ts), which it keeps as cells are put in above it. */
  cell: string;
  kind: Code;
  name: string;
  /** The file it is, where it is one. */
  file?: string | null;
  ran: Ran | null;
  /** Where it was stepped to, where it was; null before anybody steps. */
  step: number | null;
}

/** A line pointed at in a cell of a lesson, and the code and step of that cell it was pointed at in. */
export interface Pointed {
  lesson: string | null;
  at: number;
  line: number;
  says: string;
  source: string;
  step: number | null;
}

/** The piece in focus on the page, told by the notebook and heard by the column beside it and by the tree. */
export class PageFocus {
  now: InFocus | null = null;
  /** The cells of the lesson that is drawn, each by its key. */
  readonly cells = new Cells();
  /** The piece the keyboard last went into, by its cell's key; null for the lesson's first piece of code. */
  chosen: string | null = null;
  /** The key each cell had that was kept by its mark, for as long as the app is open. */
  private readonly marks = new Map<string, string>();
  /** Runs the piece in focus, as its ▶ does; told by the notebook, false where there is none. */
  run: () => boolean = () => false;
  /** The tab of the column chosen by a press, kept while pieces of the same kind come and go. */
  tab: Beside | null = null;
  /** The lesson as the notebook draws it on the page, for the agent beside the person (seen.ts); null while no notebook is drawn. */
  page: OnPage | null = null;
  /** A line the agent pointed at in a cell, with its words: shown while that cell's code and step are what they were then. */
  pointed: Pointed | null = null;
  private readonly heard = new Set<() => void>();
  private key = '';
  listen = (heard: () => void): (() => void) => (this.heard.add(heard), () => void this.heard.delete(heard));
  private tell(): void {
    for (const one of this.heard) one();
  }
  /** Where the piece chosen stands in the lesson now, by its number; null where none is, or it is gone. */
  get at(): number | null {
    return this.cells.at(this.chosen);
  }
  /** Puts a piece in focus by its number in the lesson as it is drawn. */
  choose(at: number | null): void {
    this.hold(at === null ? null : this.cells.key(at));
  }
  /** Puts one in focus by its key, wherever it stands by now. */
  hold(cell: string | null): void {
    if (cell === this.chosen) return;
    this.chosen = cell;
    this.tell();
  }
  /** The piece chosen as a tab keeps it, also until the app is opened again (cells.ts); null where none is. */
  get mark(): string | null {
    const at = this.at;
    const mark = at === null ? null : this.cells.mark(at);
    if (mark !== null) this.marks.set(mark, this.chosen!);
    return mark;
  }
  /** Puts the piece in focus again that a tab kept: the same cell, also where it was written in since. A number is from before a cell was
   *  kept by its mark. */
  back(mark: string | number): void {
    if (typeof mark === 'number') return this.choose(mark);
    const cell = this.marks.get(mark) ?? null;
    if (this.cells.at(cell) !== null) return this.hold(cell);
    this.choose(this.cells.marked(mark));
  }
  pick(tab: Beside): void {
    this.tab = tab;
    this.tell();
  }
  point(at: Pointed | null): void {
    this.pointed = at;
    this.tell();
  }
  /** What the notebook now has in focus: told on only where it changed. */
  saw(now: InFocus | null): void {
    const key = now ? JSON.stringify([now.lesson, now.at, now.kind, now.name, now.step, now.ran?.source, now.ran?.steps]) : '';
    this.now = now;
    if (key === this.key) return;
    this.key = key;
    this.tell();
  }
}

const said = (n: number) => String(n).replace('-', '−');
const NAMED: Readonly<Record<Code, string>> = { assembly: 'Assembly', shader: 'Shader', recipe: 'Recipe', program: 'Program' };
/** What a piece is called where it is spoken of: its file's name, or its kind and place. */
export const calledOf = (piece: Piece, at: number): string => piece.name || `${NAMED[piece.kind as Code]}, piece ${at + 1}`;

/** The registers a piece writes and the memory its run changes, at the step it is stepped to, or after the whole run. */
function PieceRegisters({ bench, ran, standing }: { bench: Bench; ran: Ran; standing: Standing | null }) {
  if (ran.wrong) return <p class="mf-none">{ran.wrong}</p>;
  if (ran.problems.length) return <p class="mf-none">Mend the marked line, and it can be run.</p>;
  if (!standing) return <p class="mf-none">Nothing is run here.</p>;
  const rows = standing.registers.map(({ name, now, was }) => ({ name, for: bench.uses[name] ?? '', was, now }));
  const words = standing.memory.slice(0, 24).map(({ address, now, was }) => ({ address, now, was }));
  return (
    <div class="mf-see">
      <FigureTable
        label="Registers"
        rowsAs="middle"
        keyOf={(row) => String(row.name)}
        columns={[
          { key: 'name', name: 'Register', said: (value) => <code>{String(value)}</code> },
          { key: 'for', name: 'What it is for' },
          { key: 'was', name: 'Before', numeric: true, said: (value) => (value === null ? '' : said(value as number)), quiet: () => true },
          { key: 'now', name: 'Now', numeric: true, said: (value, row) => <span class={row.was === null ? 'mf-value' : 'mf-value is-new'}>{said(value as number)}</span> },
        ]}
        rows={rows}
      />
      {words.length > 0 && (
        <FigureTable
          label="Memory"
          rowsAs="middle"
          keyOf={(row) => String(row.address)}
          columns={[
            { key: 'address', name: 'Address', said: (value) => <code>{String(value)}</code> },
            { key: 'was', name: 'Before', numeric: true, said: (value) => (value === null ? '' : said(value as number)), quiet: () => true },
            { key: 'now', name: 'Holds', numeric: true, said: (value, row) => <span class={row.was === null ? 'mf-value' : 'mf-value is-new'}>{said(value as number)}</span> },
          ]}
          rows={words}
        />
      )}
    </div>
  );
}

/** What a piece of assembly did, step by step, up to where it is stepped to: each line a step, the last the one just taken. */
function Steps({ ran, upTo }: { ran: Ran; upTo: number }) {
  const { program, states } = ran;
  if (!program || states.length < 2) return <p class="mf-none">{ran.wrong ?? 'Nothing is run here yet.'}</p>;
  if (upTo === 0) return <p class="mf-none">Step forward, and each step it takes is written here.</p>;
  const shown = states.slice(Math.max(0, upTo - 40), upTo);
  const from = Math.max(0, upTo - 40);
  return (
    <ol class="pg-steps" start={from + 1}>
      {shown.map((one, k) => (
        <li key={from + k} data-last={from + k === upTo - 1 || undefined}>
          {explained(program, one)}
        </li>
      ))}
      {upTo === states.length - 1 && states.at(-1)!.stopped && <li class="pg-end">{states.at(-1)!.stopped}</li>}
    </ol>
  );
}

export interface ContextProps {
  bench: Bench;
  focus: PageFocus;
  /** The picture of the shader; what a recipe makes; what a program printed. Each drawn by the panel that draws it. */
  picture: () => ComponentChildren;
  canvas: () => ComponentChildren;
  output: () => ComponentChildren;
}

/** The column beside the lesson: what the piece in focus comes to, as tabs on the page's ground, and Check my answer under it. */
export function Context({ bench, focus, picture, canvas, output }: ContextProps) {
  useHeard(focus.listen);
  useHeard(bench.listen);
  const now = focus.now;
  const kind = now?.kind ?? null;
  const tabs = besideOf(kind);
  const shown = shownOf(kind, focus.tab);
  const ran = now?.ran ?? null;
  const last = ran ? Math.max(0, ran.states.length - 1) : 0;
  const step = now?.step ?? null;
  // Nothing is shown of a run till it is played: before, and after an edit, its registers stand as they begin and nothing is output.
  const standing = ran ? standingAt(ran, step ?? 0) : null;
  const stale = now?.file ? bench.stale.has(now.file) : false;
  const partOf = (one: Beside): ComponentChildren => {
    if (one === 'registers') return ran ? <PieceRegisters bench={bench} ran={ran} standing={standing} /> : null;
    if (one === 'output') return kind === 'assembly' ? (ran ? step === null ? <p class="mf-none">{notStepped(ran)}</p> : <Steps ran={ran} upTo={step} /> : null) : output();
    if (one === 'picture')
      return (
        <>
          {stale && <p class="pg-stale">{STALE_PICTURE}</p>}
          {picture()}
        </>
      );
    return canvas();
  };
  const stacked = laidOf(kind) === 'stacked' && tabs.length > 1;
  let body: ComponentChildren;
  if (!now || !shown) body = <p class="mf-none">Nothing in this lesson runs. What a piece of code comes to is shown here, beside it.</p>;
  else if (stacked)
    body = tabs.map((one) => (
      <section key={one} class="pg-part" data-part={one}>
        <SmallHeading level={3}>{NAMES[one]}</SmallHeading>
        <div class="pg-part-body mg-quiet-scroll">{partOf(one)}</div>
      </section>
    ));
  else body = partOf(shown);
  // A new piece in focus: what it comes to fades in where the last one's stood.
  const which = now ? `${now.lesson}:${now.cell}` : null;
  const changed = useChanged(which);
  return (
    <div class="pg-beside" key={which ?? ''} data-changed={changed ? '' : undefined}>
      {now && (
        <div class="pg-of">
          <span class="pg-name">{now.name}</span>
          {ran && ran.states.length > 1 && <span class="pg-when">{step === null ? 'Not run yet' : step >= last ? `After all ${last} steps` : `Step ${step} of ${last}`}</span>}
        </div>
      )}
      {/* Tabs where there are two or more to choose between; one part alone is headed as the stacked ones are. */}
      {tabs.length > 1 && !stacked && <ViewTabs label="Beside the lesson" look="tools" tabs={tabs.map((id) => ({ id, name: NAMES[id] }))} at={shown ?? ''} onPick={(id) => focus.pick(id as Beside)} />}
      {tabs.length === 1 && <SmallHeading level={3}>{NAMES[tabs[0]!]}</SmallHeading>}
      <div class={stacked ? 'pg-body pg-stacked mg-quiet-scroll' : 'pg-body mg-quiet-scroll'} data-shows={stacked ? undefined : (shown ?? undefined)}>
        {body}
      </div>
    </div>
  );
}

/** Where one goes on to once an answer is right: the next step of the lesson, the next lesson of the part, else the next part; none
 *  where nothing follows. `sign` points where it goes: on (→, the default) or down the page (↓). */
export interface Onward {
  label: string;
  go: () => void;
  sign?: string;
}

/** Check my answer, under the piece it judges, and what it says back under it; right, the one step on, which takes the keyboard. Of a
 *  lesson's step it is that step's file that is judged (`file`): what it said of it stays under it while another step is worked on. */
/** Run, under a cell that runs: the kit's plain button, before Check my answer where the cell is judged, alone where it is not. While its
 *  program can be stopped it is Stop, the same button, so that whoever pressed it by the keyboard is on it still. */
export function Run({ onRun, onStop }: { onRun: () => void; onStop?: () => void }) {
  const [does, key] = onStop ? ['Stop this program', 'Alt+X'] : ['Run this cell', 'Ctrl+Enter'];
  return (
    <button type="button" class="mg-control mg-button mf-run" aria-keyshortcuts={key.replace('Ctrl', 'Control')} {...tooltip(does, key)} onClick={onStop ?? onRun}>
      {onStop ? STOP_BUTTON : RUN_BUTTON}
    </button>
  );
}

/** Over a step that was right until its code changed as it shipped: why it is to be answered again, until it is right again. Nothing over any
 *  other file. */
export function Again({ bench, file }: { bench: Bench; file: string }) {
  if (!bench.tree.toAnswerAgain.has(file)) return null;
  return (
    <p class="mf-again">
      <span aria-hidden="true">◐</span> {ANSWER_AGAIN}
    </p>
  );
}

/** The hints of a step, under its check: the quiet button that opens the next one, which says how many are left and is gone with none, and
 *  under it those that are open, in their order, drawn as the lesson's words are. Nothing where it has none. `onHint` is done before the
 *  command, as a cell is gone into. */
export function Hints({ app, bench, file, onHint }: { app: MoonGlass; bench: Bench; file: string; onHint?: () => void }) {
  const { open, of } = bench.hintsOf(file);
  const left = of - open.length;
  const button = useRef<HTMLButtonElement>(null);
  const all = useRef<HTMLDivElement>(null);
  // Whoever opened the last one by the button is on it as it goes: the keyboard goes on from the hints, and not from the top of the page.
  const isOn = button.current !== null && button.current === document.activeElement;
  useEffect(() => {
    if (isOn && !left) all.current?.focus();
  }, [left]);
  if (!of) return null;
  return (
    <div class="mf-hints" data-file={file}>
      {left > 0 && (
        <button ref={button} type="button" class="mg-control mg-button ghost mf-hint" aria-keyshortcuts="Alt+H" {...tooltip('Show the next hint', 'Alt+H')} onClick={() => (onHint?.(), app.run('lab.hint'))}>
          Show a hint ({left} left)
        </button>
      )}
      <div ref={all} tabIndex={-1} role="group" aria-label="Hints" aria-live="polite">
        {open.length > 0 && (
          <ol>
            {open.map((one, at) => (
              <li key={at}>
                <Prose source={one} look="article" />
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

/** `right` stands under a right answer, before the way on. */
export function Check({ app, bench, onward, file, onCheck, onRun, onStop, right }: { app: MoonGlass; bench: Bench; onward?: () => Onward | null; file?: string; onCheck?: () => void; onRun?: () => void; onStop?: () => void; right?: ComponentChildren }) {
  useHeard(bench.listen);
  const answer = file === undefined ? bench.answer : (bench.answers.get(file) ?? null);
  const next = answer?.right ? (onward?.() ?? null) : null;
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (next) button.current?.focus();
  }, [Boolean(next), answer]);
  return (
    <div class="pg-check">
      <div class="pg-check-row">
        {onRun && <Run onRun={onRun} onStop={onStop} />}
        <button type="button" class="mg-control mg-button mf-check" aria-keyshortcuts="Control+Shift+Enter" {...tooltip("Check my answer", "Ctrl+Shift+Enter")} onClick={() => (onCheck?.(), app.run('lab.check'))}>
          Check my answer
        </button>
      </div>
      <div class="mf-answer" role="status" data-right={answer ? String(answer.right) : undefined}>
        {answer && (
          <>
            {verdictOf(answer) && <strong>{verdictOf(answer)}</strong>} {answer.markdown ? <Prose source={answer.says} look="article" /> : answer.says}{answer.besides && <p class="mf-besides"> {answer.besides}</p>}
          </>
        )}
      </div>
      {answer?.right && right}
      {next && (
        <button ref={button} type="button" class="mg-control mg-button primary pg-onward" aria-keyshortcuts={next.sign ? undefined : 'Alt+N'} {...tooltip(next.label, next.sign ? null : 'Alt+N')} onClick={next.go}>
          {next.label} {next.sign ?? '→'}
        </button>
      )}
      {file !== undefined && <Hints app={app} bench={bench} file={file} onHint={onCheck} />}
    </div>
  );
}
