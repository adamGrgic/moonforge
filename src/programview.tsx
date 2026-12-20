// A program and what came of it: its code with Run over it, and what it printed, with its charts and pictures drawn.

import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { CellGrid, CodeView, Plot, TransportBar, useHeard } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import { Pointed } from './panels.tsx';
import type { Drawing, Frames } from './program.ts';
import { languageNamed, linesOf, stepsOf } from './program.ts';
import type { Ran } from './programs.ts';

const time = (ms: number): string => (ms < 1000 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`);

/** How the last run went, in a line. */
export function went({ came, refused, busy }: Ran): string {
  if (busy) return 'Running…';
  if (refused) return refused;
  if (!came) return 'Not run yet.';
  if (came.stage === 'build') return 'It could not be built.';
  if (came.stopped) return `Stopped after ${time(came.ms)}.`;
  return `${came.exit === 0 ? 'Ran' : 'It broke'} in ${time(came.ms)}${came.built_ms ? `, after ${time(came.built_ms)} of building` : ''}${came.gpu ? `, on ${came.gpu}` : came.stood ? `, ${came.stood}` : ''}.`;
}
const failed = ({ came, refused, busy }: Ran): boolean => !busy && (refused !== null || (came !== null && (came.exit !== 0 || came.stopped !== null || came.stage === 'build')));

export function ProgramCode({ app, bench }: { app: MoonGlass; bench: Bench }) {
  useHeard(bench.listen);
  const { source, pointed, code } = bench;
  if (!source) return <p class="mf-none">This project has no program. Add a file under Projects, with +.</p>;
  const ran = bench.programs.of(source.id);
  const { name, colours } = languageNamed(source.name);
  return (
    <div class="mf-code">
      <div class="mf-run">
        <div class="mf-go">
          <button type="button" class="mg-control mg-button" disabled={ran.busy} onClick={() => app.run('program.run')}>
            Run
          </button>
          <p class="mf-says" role="status" data-failed={failed(ran) ? '' : undefined}>
            {went(ran)}
          </p>
          <span class="mf-lang">{name}</span>
        </div>
        <Pointed bench={bench} in="program" />
      </div>
      <CodeView key={source.id} look="page" lang={colours} label={source.name} editable text={bench.codeOf(source.id)} onChange={(text) => bench.write(source.id, text)} marks={pointed && code?.id === source.id ? [{ ...pointed, tone: 2 }] : []} />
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
  const frame = one.frames[Math.min(at, one.frames.length - 1)]!;
  return (
    <figure class="mf-figure">
      <figcaption>{one.name}</figcaption>
      {one.kind === 'bars' ? <Bars name={one.name} frame={frame} /> : <Grid name={one.name} frame={frame} />}
    </figure>
  );
}

/** What came of a run: the checks that failed, the pictures and the words. */
export function Outcome({ app, bench, ran }: { app: MoonGlass; bench: Bench; ran: Ran }) {
  const { came, read } = ran;
  if (!came || !read) return null;
  const steps = stepsOf(read.drawings);
  return (
    <>
      {steps > 0 && <TransportBar model={bench.programs.play.transport} app={app} label="The steps" />}
      {read.drawings.map((one) => (
        <Draw key={`${one.kind} ${one.name}`} one={one} at={bench.programs.play.at} />
      ))}
      {read.cases.length > 0 && (
        <ul class="mf-cases">
          {read.cases.map((one, at) => (
            <li key={at} data-ok={String(one.ok)}>
              {one.says}
            </li>
          ))}
        </ul>
      )}
      {read.words && <pre class="mf-printed">{read.words}</pre>}
      {came.errors.trim() && <pre class="mf-printed is-wrong">{came.errors.trim()}</pre>}
      {came.cut && <p class="cp-note">It printed more than is kept.</p>}
    </>
  );
}

export function Output({ app, bench }: { app: MoonGlass; bench: Bench }) {
  useHeard(bench.listen);
  const { source } = bench;
  if (!source) return <p class="mf-none">This project has no program to run.</p>;
  const ran = bench.programs.of(source.id);
  const old = ran.came !== null && ran.code !== bench.codeOf(source.id);
  const nothing = ran.came?.exit === 0 && ran.read && !ran.read.words && !ran.read.drawings.length && !ran.read.cases.length;
  return (
    <div class="mf-see mf-output" aria-busy={ran.busy}>
      <p class="mf-says" role="status" data-failed={failed(ran) ? '' : undefined}>
        {went(ran)}
        {old && !ran.busy && !ran.refused && ' The code was changed since.'}
        {nothing && !ran.busy && ' It printed nothing.'}
      </p>
      <Outcome app={app} bench={bench} ran={ran} />
    </div>
  );
}
