// A program and what came of it: its code with Run over it, and what it printed, with its charts and pictures drawn.

import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { CellGrid, CodeView, FigureTable, Plot, TransportBar, useHeard } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import { Pointed } from './panels.tsx';
import type { Drawing, Frames, Steps } from './program.ts';
import { languageOf } from './colours.ts';
import { RUN_BUTTON, STOP_BUTTON } from './page.ts';
import { languageNamed, linesOf, seenOf, stepsOf } from './program.ts';
import type { Ran } from './programs.ts';
import { went } from './programs.ts';
import { OwnFirst, useHeld } from './ranview.tsx';
import type { ToolPacks } from './toolpacks.ts';
import { PackOffer } from './toolpackview.tsx';

/** Run, and while the program runs where it can be stopped, Stop in its place: the same button, so that the keyboard stays on it. */
export function RunOrStop({ bench, id, onRun }: { bench: Bench; id: string; onRun: () => void }) {
  const isStop = bench.programs.stops(id);
  return (
    <button type="button" class="mg-control mg-button" disabled={!isStop && bench.programs.of(id).busy} onClick={isStop ? () => void bench.programs.stop(id) : onRun}>
      {isStop ? STOP_BUTTON : RUN_BUTTON}
    </button>
  );
}
const failed = ({ came, refused, busy }: Ran): boolean => !busy && (refused !== null || (came !== null && (came.exit !== 0 || came.stopped !== null || came.stage === 'build')));

export function ProgramCode({ app, bench }: { app: MoonGlass; bench: Bench }) {
  useHeard(bench.listen);
  const { source, pointed, code, stepped } = bench;
  const held = useHeld(source?.id ?? '', !!source && bench.programs.of(source.id).busy);
  if (!source) return <p class="mf-none">This part has no program. Add a file under Projects, from ⋯.</p>;
  const ran = bench.programs.of(source.id);
  const { name, colours } = languageNamed(source.name);
  return (
    <div class="mf-code" data-mf-lang={languageOf(colours) ?? undefined} data-writes={source.id}>
      <div class="mf-run">
        <div class="mf-go">
          <RunOrStop bench={bench} id={source.id} onRun={() => app.run('program.run')} />
          <p class="mf-says" role="status" {...held} data-failed={failed(ran) ? '' : undefined}>
            {went(ran)}
          </p>
          <span class="mf-lang">{name}</span>
        </div>
        <Pointed bench={bench} in="program" />
      </div>
      <CodeView key={source.id} look="page" lang={colours} label={source.name} editable text={bench.codeOf(source.id)} onChange={(text) => bench.write(source.id, text)} problems={bench.programs.wrongIn(source.id, bench.codeOf(source.id))} marks={[...(pointed && code?.id === source.id ? [{ ...pointed, tone: 2 }] : []), ...(stepped ? [{ line: stepped.line, says: stepped.says || 'Done last' }] : [])]} />
    </div>
  );
}

const said = (n: number) => (Number.isInteger(n) ? String(n) : String(Number(n.toPrecision(3)))).replace('-', '−');

/** A row of numbers as bars, those that are marked in the accent: what a step of a program looked at. */
function Bars({ name, frame }: { name: string; frame: Frames['frames'][number] }) {
  const values = frame.rows[0]!;
  const [least, most] = [Math.min(0, ...values), Math.max(0, ...values)];
  const whole = most - least || 1;
  const named = values.length <= 24;
  return (
    <div class="mf-bars" role="img" aria-label={`${name}: ${values.map(said).join(', ')}`} data-close={values.length > 60 || undefined}>
      {values.map((value, at) => (
        <div key={at} data-marked={frame.marked.includes(at) || undefined}>
          <span class="mf-bar">
            <i style={{ bottom: `${((Math.min(value, 0) - least) / whole) * 100}%`, height: `${(Math.abs(value) / whole) * 100}%` }} />
          </span>
          {named && <span class="mf-bar-says">{said(value)}</span>}
        </div>
      ))}
    </div>
  );
}

function Grid({ name, frame }: { name: string; frame: Frames['frames'][number] }) {
  const { rows } = frame;
  const wide = Math.max(...rows.map((one) => one.length));
  return <CellGrid label={name} rows={rows.length} columns={wide} size={[4, 30]} cell={(row, column) => (rows[row]?.[column] === undefined ? null : { value: rows[row]![column]!, says: said(rows[row]![column]!) })} />;
}

/** Every value there is at a step, those that this step made or changed in their own colour. */
function Values({ one, at }: { one: Steps; at: number }) {
  const [now, before] = [one.frames[at]!, one.frames[at - 1]?.values ?? {}];
  const names = Object.keys(now.values);
  return (
    <figure class="mf-figure mf-values">
      <figcaption>
        Line {now.line}
        {now.says && `: ${now.says}`}
      </figcaption>
      {names.length > 0 && (
        <FigureTable
          label="The values after this step"
          rowsAs="middle"
          columns={[
            { key: 'name', name: 'Value', said: (value) => <code>{String(value)}</code> },
            { key: 'now', name: 'Now', numeric: true, said: (value, row) => <span class={row.fresh ? 'mf-value is-new' : 'mf-value'}>{String(value)}</span> },
          ]}
          rows={names.map((name) => ({ name, now: now.values[name]!, fresh: before[name] !== now.values[name] }))}
        />
      )}
    </figure>
  );
}

function Draw({ one, at }: { one: Drawing; at: number }) {
  if (one.kind === 'chart') {
    if (one.dots)
      return (
        <div class="mf-chart">
          <Plot title={one.name} kind="scatter" width="fill" height={240} legend="words" series={one.series.map(({ name }) => ({ name, values: [] }))} points={one.series.flatMap(({ points }, series) => points.map(([x, y]) => ({ x, y, series })))} xSaid={said} />
        </div>
      );
    return (
      <div class="mf-chart">
        <Plot title={one.name} width="fill" height={240} legend="words" labelsAt="thinned" {...linesOf(one)} />
      </div>
    );
  }
  if (one.kind === 'steps') return <Values one={one} at={Math.min(at, one.frames.length - 1)} />;
  const frame = one.frames[Math.min(at, one.frames.length - 1)]!;
  return (
    <figure class="mf-figure">
      <figcaption>{one.name}</figcaption>
      {one.kind === 'bars' ? <Bars name={one.name} frame={frame} /> : <Grid name={one.name} frame={frame} />}
    </figure>
  );
}

/** The most pictures, and the most checks, of one run that are drawn: a program that prints them without end would hold the page up. */
const [MOST_DRAWN, MOST_CASES] = [60, 500];

/** What was printed, or as much of its beginning as is drawn at once. */
function Printed({ text, isWrong = false }: { text: string; isWrong?: boolean }) {
  const { text: seen, of } = seenOf(text);
  if (!seen) return null;
  return (
    <>
      <pre class={isWrong ? 'mf-printed is-wrong' : 'mf-printed'}>{seen}</pre>
      {of !== null && <p class="cp-note">These are the first {seen.length.toLocaleString('en')} letters, of {of.toLocaleString('en')}.</p>}
    </>
  );
}

/** What came of a run of a file: the checks that failed, the pictures and the words. */
export function Outcome({ app, bench, file, ran }: { app: MoonGlass; bench: Bench; file: string; ran: Ran }) {
  const { came, read } = ran;
  if (!came || !read) return null;
  const steps = stepsOf(read.drawings);
  const wrong = came.errors.trim();
  // Under a picture or checks, a line printed reads as their caption: there the words have a part of their own, which says where to look.
  const shows = read.drawings.length > 0 || read.cases.length > 0;
  const printed = (
    <>
      <OwnFirst key={file} text={read.words} above={bench.printedAbove(file)} draw={(text) => <Printed text={text} />} />
      <Printed text={wrong} isWrong />
      {came.cut && <p class="cp-note">It printed more than is kept.</p>}
    </>
  );
  const more = [[read.drawings.length - MOST_DRAWN, 'pictures'], [read.cases.length - MOST_CASES, 'checks']].flatMap(([n, what]) => (Number(n) > 0 ? [`${Number(n).toLocaleString('en')} more ${what}`] : []));
  return (
    <>
      {steps > 0 && <TransportBar model={bench.programs.play.transport} app={app} label="The steps" />}
      {read.drawings.slice(0, MOST_DRAWN).map((one) => (
        <Draw key={`${one.kind} ${one.name}`} one={one} at={bench.programs.play.at} />
      ))}
      {read.cases.length > 0 && (
        <ul class="mf-cases">
          {read.cases.slice(0, MOST_CASES).map((one, at) => (
            <li key={at} data-ok={String(one.ok)}>
              {one.says}
            </li>
          ))}
        </ul>
      )}
      {more.length > 0 && <p class="cp-note">There are {more.join(' and ')}, which are not drawn.</p>}
      {shows ? (
        <section class="mf-log" aria-label="Printed">
          <h3>Printed</h3>
          {read.words || wrong || came.cut ? printed : <p class="cp-note">No text was printed.</p>}
        </section>
      ) : (
        printed
      )}
      {came.notes?.map((one) => (
        <p key={one} class="cp-note">
          {one}
        </p>
      ))}
    </>
  );
}

/** `packs`, where the app's server is there to fetch one: a lesson whose language needs a pack that is not installed offers it. */
export function Output({ app, bench, packs, offer = true }: { app: MoonGlass; bench: Bench; packs?: ToolPacks | null; offer?: boolean }) {
  useHeard(bench.listen);
  const { source } = bench;
  const held = useHeld(source?.id ?? '', !!source && bench.programs.of(source.id).busy);
  if (!source) return <p class="mf-none">This part has no program to run.</p>;
  const ran = bench.programs.of(source.id);
  const old = ran.came !== null && ran.code !== bench.codeOf(source.id);
  const nothing = ran.came?.exit === 0 && ran.read && !ran.read.words && !ran.read.drawings.length && !ran.read.cases.length;
  return (
    <div class="mf-see mf-output" aria-busy={ran.busy}>
      <p class="mf-says" role="status" {...held} data-failed={failed(ran) ? '' : undefined}>
        {went(ran, true)}
        {old && !ran.busy && !ran.refused && ' The code was changed since.'}
        {nothing && !ran.busy && !ran.refused && ' It printed nothing.'}
      </p>
      {/* On the page a pack is offered at the top of its cell, and Output holds only how it ran and what it printed. */}
      {packs && offer && <PackOffer packs={packs} language={languageNamed(source.name).id} failed={(error) => app.toasts.add(error.message, { kind: 'error' })} />}
      <Outcome app={app} bench={bench} file={source.id} ran={ran} />
    </div>
  );
}
