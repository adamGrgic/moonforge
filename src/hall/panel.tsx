// The hall, drawn (docs/factory.md, part 5): a panel that plays the shift, with the last one beside it. The player, the stage, the transport,
// the parameters and the chart are moonglass's Simulation template's, put together here part by part: the template whole is an app of its
// own, with a title, a look and keys that would be Moonforge's.

import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { MoonGlass } from '../../../moonglass/src/core/app.ts';
import type { SimMeasures, SimValue } from '../../../moonglass/src/core/simulation.ts';
import type { SimStage } from '../../../moonglass/src/core/simstage.ts';
import type { TransportModel } from '../../../moonglass/src/core/transport.ts';
import { FigureTable, SmallHeading, TransportBar, ViewTabs, useHeard } from '../../../moonglass/src/preact/index.ts';
import type { SimPlayer } from '../../../moonglass/src/templates/simulation/model.ts';
import { MeasuresView, ParametersView } from '../../../moonglass/src/templates/simulation/panels.tsx';
import { StageDrawn } from '../../../moonglass/src/templates/simulation/stage.tsx';
import { SIGN_PATHS, tileIn } from './draw.ts';
import { hallKey, KEYS_SAID } from './keys.ts';
import type { Hall } from './lay.ts';
import { layHall } from './lay.ts';
import type { Measuring } from './measuring.ts';
import { SHIFT } from './model.ts';
import { areaName, areaSaid, charted, comesLater, LATER, machineSaid, newsOf, order1Said, ownersSaid, rowsOf, shiftSaid, signsSaid, stepName, YOURS_SAID } from './says.ts';
import type { HallPlayer, Made, Shifts } from './shift.ts';
import { hallStage } from './stage.ts';
import type { HallLesson, HallNow } from './stand.ts';
import { nextLesson, toMeasure } from './stand.ts';

/** The machine whose steps are shown, and the step of it that was asked for. */
export class Picked {
  role: string | null = null;
  step: string | null = null;
  /** Whether the hall was opened for it, and is to have the keyboard once it is drawn. */
  wanted = false;
  private readonly heard = new Set<() => void>();
  listen = (heard: () => void): (() => void) => (this.heard.add(heard), () => void this.heard.delete(heard));
  pick(role: string | null, step: string | null = null): void {
    [this.role, this.step] = [role, step];
    for (const one of this.heard) one();
  }
}

export interface HallOn {
  app: MoonGlass;
  shifts: Shifts;
  now: () => HallNow | null;
  measuring: Measuring;
  picked: Picked;
  /** What the app's own play keys drive while the hall has the keyboard; null once it has not. */
  keyed: (transport: TransportModel | null) => void;
  /** Opens a lesson; null in a window of the hall alone, where none can be. */
  open: ((lesson: HallLesson) => void) | null;
  /** Opens the hall in a window of its own; null in one. */
  apart: (() => void) | null;
}

const said = (value: SimValue | null): string => (value === null ? 'Not known' : typeof value === 'number' ? value.toLocaleString('en-US') : String(value));

export function HallPanel(on: HallOn) {
  const { shifts, measuring, picked } = on;
  const box = useRef<HTMLDivElement>(null);
  useHeard(shifts.listen);
  useHeard(measuring.listen);
  useHeard(picked.listen);
  // In sight or not: hidden, in a tab behind, or in a window nobody looks at, it rests, and a shift that played is paused.
  useEffect(() => {
    let shown = false;
    const tell = () => shifts.see(shown && document.visibilityState === 'visible');
    const watch = new IntersectionObserver((all) => ((shown = all.at(-1)!.isIntersecting), tell()));
    watch.observe(box.current!);
    document.addEventListener('visibilitychange', tell);
    return () => {
      watch.disconnect();
      document.removeEventListener('visibilitychange', tell);
      shifts.see(false);
      on.keyed(null);
    };
  }, []);
  const now = on.now();
  const { player, made } = shifts;
  const within = (event: FocusEvent) => box.current!.contains(event.relatedTarget as Node | null);
  return (
    <div
      class="hall mg-quiet-scroll"
      ref={box}
      tabIndex={-1}
      onFocusIn={() => player && on.keyed(player)}
      onFocusOut={(event) => !within(event) && on.keyed(null)}
      onKeyDown={(event) => {
        if (!player || !hallKey(event as unknown as Parameters<typeof hallKey>[0], player)) return;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      {!now ? <p class="mf-none">No lesson here builds anything of a hall.</p> : player && made && shifts.model ? <Inside on={on} now={now} made={made} player={player} box={box} /> : null}
    </div>
  );
}

function Inside({ on, now, made, player, box }: { on: HallOn; now: HallNow; made: Made; player: HallPlayer; box: { readonly current: HTMLDivElement | null } }) {
  const { app, shifts, measuring, picked } = on;
  const { file, roles, projects } = now;
  const hall = useMemo(() => layHall(file, roles, projects), [file, roles, projects]);
  const next = nextLesson(now);
  const marked = next?.step ?? null;
  // As large as its pane has room for: across, and down to three fifths of it, since what it comes to stands under it. A pane that is only
  // low scrolls.
  const [tile, setTile] = useState<number | null>(null);
  const [sized, setSized] = useState(false);
  useEffect(() => {
    const pane = box.current!;
    const watch = new ResizeObserver(() => {
      if (!pane.clientWidth) return;
      const { paddingLeft, paddingRight } = getComputedStyle(pane);
      setTile(tileIn(pane.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight), Math.max(pane.clientHeight * 0.6, hall.high * 12), hall.high));
      setSized(true);
    });
    watch.observe(pane);
    return () => watch.disconnect();
  }, [hall.high]);
  const stage = useMemo(() => (tile === null ? null : (hallStage({ hall, now, made, tile, marked, speed: () => player.speed() }) as SimStage)), [hall, now, made.lit, made.results, tile, marked]);
  // Opened from a lesson's page, the hall takes the keyboard as soon as it is drawn: the floor, or the pane where that has no room for one.
  useEffect(() => {
    if (!picked.wanted || !sized) return;
    const to = box.current!.querySelector<HTMLElement>('.hall-floor') ?? box.current!;
    to.focus({ preventScroll: true });
    if (document.activeElement === to) picked.wanted = false;
  });
  const waiting = toMeasure(now);
  const { busy } = measuring;
  const { last } = shifts;
  const news = newsOf(now, made, last?.made ?? null);
  const signs = signsSaid(now, made);
  const seen = player as unknown as SimPlayer;
  return (
    <>
      <header class="hall-head">
        <div>
          <h2>{file.name}</h2>
          <Minute player={player} shifts={shifts} />
        </div>
        <div class="hall-does">
          {next && on.open && (
            <button type="button" class="mg-control mg-button primary" data-hall-continue onClick={() => on.open!(next)}>
              Continue: {stepName(now, next.step)}
            </button>
          )}
          {(waiting.length > 0 || busy) && (
            <button type="button" class="mg-control mg-button" disabled={!!busy} data-hall-measure onClick={() => void measuring.all()}>
              {busy ? `Measuring ${busy.name}, ${busy.at} of ${busy.of}…` : 'Measure again'}
            </button>
          )}
        </div>
      </header>
      {waiting.length > 0 && !busy && (
        <p class="hall-says">
          To be measured again: {waiting.map((one) => stepName(now, one.step)).join(', ')}. Until then the shift goes as if {waiting.length === 1 ? 'it was' : 'they were'} not built. Measure again runs {waiting.length === 1 ? 'its check' : 'their checks'} on this computer.
        </p>
      )}
      <div role="status">
        {measuring.said.map((one) => (
          <p key={one} class="hall-says is-wrong">
            {one}
          </p>
        ))}
      </div>

      {stage && tile !== null ? (
        <div class="hall-floor" role="group" aria-label={`The hall. ${KEYS_SAID}`} tabIndex={0} style={{ width: `${hall.wide * tile}px`, height: `${hall.high * tile}px` }}>
          <Stage app={app} player={seen} stage={stage} now={now} made={made} />
          {hall.areas.map(({ id, machine }) => (
            <button
              key={id}
              type="button"
              class="hall-press"
              aria-pressed={picked.role === id}
              aria-label={machineLabel(now, id)}
              style={{ left: `${machine.x * tile}px`, top: `${machine.y * tile}px`, width: `${machine.w * tile}px`, height: `${machine.h * tile}px` }}
              onClick={() => picked.pick(picked.role === id ? null : id)}
            />
          ))}
        </div>
      ) : (
        sized && <TooSmall on={on} now={now} hall={hall} />
      )}
      <div class="hall-transport">
        <TransportBar model={player} app={app} label="The shift" />
      </div>
      <MinuteSaid player={player} now={now} made={made} />
      {signs.length > 0 && (
        <ul class="hall-signs" aria-label="The signs beside a mark">
          {signs.map(({ sign, says }) => (
            <li key={sign}>
              <svg viewBox="-5 -5 10 10" width="14" height="14" aria-hidden="true">
                <path class="hall-tick" data-sign={sign} d={SIGN_PATHS[sign]} />
              </svg>
              {says}
            </li>
          ))}
        </ul>
      )}

      <div class="hall-under">
        <Part title="What is new in this shift">
          {news.length === 0 && <p class="hall-says">{last ? 'Nothing: it is made of the same as the last one, and only the seed or what is set by hand may be another.' : 'Nothing of yours is built here yet. Your first lesson builds the first step.'}</p>}
          {news.map((one) => (
            <div key={one.step} class="hall-news">
              <strong>{one.head}</strong>
              <p>{one.does}</p>
              {one.now && (
                <p>
                  <span>Now</span> {one.now}
                </p>
              )}
              {one.before && (
                <p>
                  <span>Before</span> {one.before}
                </p>
              )}
              {one.by && <p class="hall-by">{one.by}</p>}
            </div>
          ))}
        </Part>
        <Machine on={on} now={now} />
        <Part title="This shift and the last" wide>
          <Shown shifts={shifts} player={player} now={now} made={made} />
        </Part>
        <Part title="The hall’s own figures, not yours">
          <ul class="hall-own">
            {shifts.model!.own.map((one) => (
              <li key={one}>{one}</li>
            ))}
          </ul>
        </Part>
      </div>
    </>
  );
}

const Part = ({ title, wide, children }: { title: string; wide?: boolean; children: ComponentChildren }) => (
  <section class={wide ? 'hall-part is-wide' : 'hall-part'}>
    <SmallHeading level={3}>{title}</SmallHeading>
    {children}
  </section>
);

/** An area as whoever cannot see it is told of it: its name, and how each of its steps stands. */
const machineLabel = (now: HallNow, role: string): string =>
  comesLater(now, role) ? `${areaName(now, role)}: ${LATER.toLowerCase()}` : `${areaName(now, role)}: ${machineSaid(now, role).map((one) => `${one.name}, ${one.stands.toLowerCase()}`).join('; ')}`;

function Minute({ player, shifts }: { player: HallPlayer; shifts: Shifts }) {
  useHeard((heard) => player.listen(heard));
  // How many steps were worked out, and how often a last shift was finished, for whoever holds it to its rule at rest in a browser.
  return (
    <p class="hall-minute" data-steps={shifts.steps} data-finished={shifts.finished}>
      Minute {player.at()} of {SHIFT}, seed {player.run.seed}
    </p>
  );
}
function MinuteSaid({ player, now, made }: { player: HallPlayer; now: HallNow; made: Made }) {
  useHeard((heard) => player.listen(heard));
  return <p class="hall-says">{shiftSaid(now, made, player.run.state)}</p>;
}
/** The template's own drawing of a stage, with the minute in words for whoever cannot see it. */
function Stage({ app, player, stage, now, made }: { app: MoonGlass; player: SimPlayer; stage: SimStage; now: HallNow; made: Made }) {
  useHeard((heard) => player.listen(heard));
  return <StageDrawn app={app} player={player} stage={stage} label={shiftSaid(now, made, player.run.state as HallPlayer['run']['state'])} />;
}

/** In a pane the hall does not fit, all of it but the drawing is there still: its machines are a row of buttons. */
function TooSmall({ on, now, hall }: { on: HallOn; now: HallNow; hall: Hall }) {
  return (
    <div class="hall-small">
      <p class="hall-says">
        This pane is too small to draw the hall in: it takes {hall.wide * 12} pixels across. The shift plays all the same, and what it comes to stands below.
      </p>
      <div class="hall-does">
        {on.apart && (
          <button type="button" class="mg-control mg-button" onClick={on.apart}>
            Open in its own window
          </button>
        )}
        {hall.areas.map(({ id }) => (
          <button key={id} type="button" class="mg-control mg-button quiet" aria-pressed={on.picked.role === id} onClick={() => on.picked.pick(on.picked.role === id ? null : id)}>
            {areaName(now, id)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The steps of the machine that was pressed, each with its lesson, what it came to and what it does. */
function Machine({ on, now }: { on: HallOn; now: HallNow }) {
  const { role, step } = on.picked;
  if (role === null || !now.file.areas[role]) return <Part title="A machine’s steps"><p class="hall-says">Press a machine in the hall to see its steps.</p></Part>;
  const order1 = order1Said(now, role);
  const all = machineSaid(now, role);
  return (
    <Part title={areaName(now, role)}>
      <p class="hall-says">{areaSaid(now, role)}</p>
      <ol class="hall-steps">
        {all.map((one) => (
          <li key={one.step} data-how={one.how} aria-current={one.step === step || undefined}>
            <div>
              <i class="hall-dot" aria-hidden="true" />
              {one.lesson && on.open ? (
                <button type="button" class="mf-step" onClick={() => on.open!(one.lesson!)}>
                  {one.name}
                </button>
              ) : (
                <strong>{one.name}</strong>
              )}
              <span>{one.stands}</span>
            </div>
            <p>{one.is}</p>
            {one.lesson && <p>Its lesson: {one.lesson.name}</p>}
            {one.came && <p>{one.came}</p>}
            {one.by && <p class="hall-by">{one.by}</p>}
          </li>
        ))}
      </ol>
      {order1 && <p class="hall-says">{order1}</p>}
      {!on.open && <p class="hall-by">Lessons open in Moonforge’s own window, and not in this one.</p>}
    </Part>
  );
}

const TABS = [
  { id: 'both', name: 'Side by side' },
  { id: 'chart', name: 'Chart' },
  { id: 'set', name: 'Set by hand' },
];
/** This shift beside the last, its chart, and what is set by hand of it. */
function Shown({ shifts, player, now, made }: { shifts: Shifts; player: HallPlayer; now: HallNow; made: Made }) {
  const [tab, setTab] = useState('both');
  const seen = player as unknown as SimPlayer;
  const names = charted(shifts.model!);
  return (
    <>
      <ViewTabs label="This shift" look="tools" tabs={TABS} at={tab} onPick={setTab} />
      {tab === 'both' && <Both shifts={shifts} player={player} now={now} made={made} />}
      {tab === 'chart' && (
        <>
          <div class="hall-chart">
            <MeasuresView player={seen} charts={names} />
          </div>
          {ownersSaid(now, made, names).map((one) => (
            <p key={one} class="hall-by">
              {one}
            </p>
          ))}
        </>
      )}
      {tab === 'set' && (
        <>
          <ParametersView player={seen} />
          <p class="hall-by">These are figures of the hall that you set by hand, and nothing your code came to. The next shift keeps them.</p>
        </>
      )}
      <p class="hall-by">{YOURS_SAID}</p>
    </>
  );
}

function Both({ shifts, player, now, made }: { shifts: Shifts; player: HallPlayer; now: HallNow; made: Made }) {
  useHeard((heard) => player.listen(heard));
  const model = shifts.model!;
  const { last } = shifts;
  const at = (player.run.history.at(-1) ?? {}) as SimMeasures;
  const ended = player.at() >= SHIFT;
  const rows = rowsOf(now, made, model, at, last).map((one) => ({ ...one, now: said(one.now), last: one.last === undefined ? '' : said(one.last) }));
  return (
    <>
      <FigureTable
        label="This shift and the last"
        rowsAs="middle"
        keyOf={(row) => String(row.name)}
        columns={[
          { key: 'name', name: 'Measure' },
          { key: 'now', name: ended ? 'This shift, at its end' : `This shift, at minute ${player.at()}`, numeric: true },
          ...(last ? [{ key: 'last' as const, name: 'Last shift, at its end', numeric: true, quiet: () => true }] : []),
          { key: 'whose', name: 'Whose figure' },
        ]}
        rows={rows}
      />
      {!last && <p class="hall-by">There is no shift before this one to lay beside it.</p>}
      {last && !ended && (
        <p class="hall-says">
          The last shift is at its end, and this one is not.{' '}
          <button type="button" class="mg-control mg-button quiet" onClick={() => (player.play(false), player.seek(SHIFT))}>
            Take this one to its end
          </button>
        </p>
      )}
      {model.notKnown.map((one) => (
        <p key={one.name} class="hall-by">
          {one.name}: {one.says}
        </p>
      ))}
    </>
  );
}
