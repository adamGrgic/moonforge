// The hall, drawn (docs/factory.md, part 5): a panel that plays the shift, with the last one beside it. The player, the stage, the transport,
// the parameters and the chart are moonglass's Simulation template's, put together here part by part: the template whole is an app of its
// own, with a title, a look and keys that would be Moonforge's.

import type { ComponentChildren, RefObject } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { MoonGlass } from '../../../moonglass/src/core/app.ts';
import type { SimMeasures } from '../../../moonglass/src/core/simulation.ts';
import type { SimStage } from '../../../moonglass/src/core/simstage.ts';
import type { TransportModel } from '../../../moonglass/src/core/transport.ts';
import { FigureTable, SmallHeading, TransportBar, useCutEdges, useHeard, ViewTabs } from '../../../moonglass/src/preact/index.ts';
import type { SimPlayer } from '../../../moonglass/src/templates/simulation/model.ts';
import { MeasuresView, ParametersView } from '../../../moonglass/src/templates/simulation/panels.tsx';
import { StageDrawn } from '../../../moonglass/src/templates/simulation/stage.tsx';
import type { Chosen } from './chosen.ts';
import { SIGN_PATHS, tileIn } from './draw.ts';
import { hallKey, KEYS_SAID } from './keys.ts';
import type { Box } from './lay.ts';
import { layHall } from './lay.ts';
import type { Measuring } from './measuring.ts';
import { SHIFT } from './model.ts';
import { meets, noteBy, seenFor } from './note.ts';
import type { Order1, Row } from './says.ts';
import { areaName, areaSaid, betterSaid, cameTo, charted, comesLater, ENDS, endSaid, LATER, machineSaid, newsOf, order1Said, ownersSaid, pressedSaid, rowsOf, shiftSaid, shipsName, signsSaid, stationSaid, stepName, whoseSaid, YOURS_SAID } from './says.ts';
import type { HallPlayer, Made, Shifts } from './shift.ts';
import { hallStage } from './stage.ts';
import type { HallLesson, HallNow } from './stand.ts';
import { nextLesson, toMeasure } from './stand.ts';

/** The machine whose steps are shown, and the step of it that was asked for; or the place on the line that was pressed. */
export class Picked {
  role: string | null = null;
  step: string | null = null;
  /** A station by its id, or an end of the line. */
  place: string | null = null;
  /** Whether the hall was opened for it, and is to have the keyboard once it is drawn. */
  wanted = false;
  private readonly heard = new Set<() => void>();
  listen = (heard: () => void): (() => void) => (this.heard.add(heard), () => void this.heard.delete(heard));
  pick(role: string | null, step: string | null = null): void {
    [this.role, this.step, this.place] = [role, step, null];
    for (const one of this.heard) one();
  }
  pickPlace(place: string | null): void {
    [this.role, this.step, this.place] = [null, null, place];
    for (const one of this.heard) one();
  }
}

export interface HallOn {
  app: MoonGlass;
  /** Which factory this is, and whether anybody chose it. */
  chosen: Chosen;
  shifts: Shifts;
  now: () => HallNow | null;
  measuring: Measuring;
  picked: Picked;
  /** What the app's own play keys drive while the hall has the keyboard; null once it has not. */
  keyed: (transport: TransportModel | null) => void;
  /** Opens a lesson; null in a window of the hall alone, where none can be. */
  open: ((lesson: HallLesson) => void) | null;
  /** Opens the factory file as text; null in a window of the hall alone. */
  file: (() => void) | null;
  /** Opens the hall in a window of its own; null in one. */
  apart: (() => void) | null;
}

/** The button over the box that is pressed. */
const PRESSED = '.hall-press[aria-pressed="true"]';

export function HallPanel(on: HallOn) {
  const { chosen, shifts, measuring, picked } = on;
  const box = useRef<HTMLDivElement>(null);
  /** Whether the question is asked again, of whoever would make another factory. */
  const [again, setAgain] = useState(false);
  useHeard(chosen.listen);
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
  const asks = !chosen.made || again;
  const { made } = shifts;
  // Behind the question no shift is seen, and no key plays one.
  const player = asks ? null : shifts.player;
  // While what waits is measured no new shift begins: until then the hall is of the factory its shift is of.
  const stands = on.now();
  const now = stands && shifts.now && shifts.now.file !== stands.file ? shifts.now : stands;
  /** The question is answered: the hall is drawn, and has the keyboard, which the button pressed had, unless something else is opened. */
  const answered = (stays = true) => {
    if (stays) picked.wanted = true;
    setAgain(false);
  };
  const within = (event: FocusEvent) => box.current!.contains(event.relatedTarget as Node | null);
  /** Puts away what is said of the box that was pressed. What goes with it, or was said of it, may have the keyboard: then the box has it. */
  const away = () => {
    if (picked.role === null && picked.place === null) return false;
    if (document.activeElement?.closest('.hall-said, .hall-part.is-steps')) box.current!.querySelector<HTMLElement>(PRESSED)?.focus();
    picked.pick(null);
    return true;
  };
  return (
    <div
      class="hall mg-quiet-scroll"
      ref={box}
      tabIndex={-1}
      onFocusIn={() => player && on.keyed(player)}
      onFocusOut={(event) => !within(event) && on.keyed(null)}
      onKeyDown={(event) => {
        if (!player || !hallKey(event as unknown as Parameters<typeof hallKey>[0], player, away)) return;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      {!now ? (
        <p class="mf-none">No lesson here builds anything of a hall.</p>
      ) : asks ? (
        <Question on={on} answered={answered} />
      ) : player && made && shifts.model ? (
        <Inside on={on} now={now} made={made} player={player} box={box} another={() => (player.play(false), on.keyed(null), setAgain(true))} />
      ) : null}
    </div>
  );
}

/** What the empty hall asks, and asks again of whoever would make another. The factory that ships is one press; any other is written as a
 *  file. */
function Question({ on, answered }: { on: HallOn; answered: (stays?: boolean) => void }) {
  const { chosen } = on;
  const head = useRef<HTMLHeadingElement>(null);
  // Asked again, the button that asked is gone: the question has the keyboard, and Tab goes to its first answer.
  useEffect(() => {
    if (chosen.made) head.current?.focus({ preventScroll: true });
  }, []);
  const build = () => {
    answered();
    chosen.take();
  };
  return (
    <div class="hall-question">
      <h2 ref={head} tabIndex={-1}>
        What should this factory make?
      </h2>
      <p class="hall-says">{chosen.made ? 'What you build stays built: a lesson that is done stays done. Your own code is measured again on what the new factory makes.' : 'The lessons here build the AI that runs it, a step at a time. What your code does is seen in the hall.'}</p>
      <div class="hall-does">
        {(!chosen.made || !chosen.isShipped) && (
          <button type="button" class="mg-control mg-button primary" data-hall-build onClick={build}>
            Build {shipsName(chosen)}
          </button>
        )}
        {chosen.made && (
          <>
            {on.file && (
              <button type="button" class="mg-control mg-button" onClick={() => (answered(false), on.file!())}>
                Write it as a file
              </button>
            )}
            <button type="button" class="mg-control mg-button quiet" onClick={() => answered()}>
              Keep the one there is
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function Inside({ on, now, made, player, box, another }: { on: HallOn; now: HallNow; made: Made; player: HallPlayer; box: { readonly current: HTMLDivElement | null }; another: () => void }) {
  const { app, chosen, shifts, measuring, picked } = on;
  const { file, roles, projects } = now;
  const hall = useMemo(() => layHall(file, roles, projects), [file, roles, projects]);
  const next = nextLesson(now);
  const marked = next?.step ?? null;
  // As large as its pane has room for: across, and down to three fifths of it, since what is said of it stands round it. A pane that is only
  // low scrolls, and in one too narrow for the smallest the floor scrolls in a box of its own.
  const [tile, setTile] = useState<number | null>(null);
  const [scrolls, setScrolls] = useState(false);
  const room = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const pane = box.current!;
    const watch = new ResizeObserver(() => {
      if (!pane.clientWidth) return;
      const { paddingLeft, paddingRight } = getComputedStyle(pane);
      const width = pane.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
      const fits = tileIn(width, Math.max(pane.clientHeight * 0.6, hall.high * 12), hall.high);
      setTile(fits);
      setScrolls(hall.wide * fits > width);
    });
    watch.observe(pane);
    return () => watch.disconnect();
  }, [hall]);
  const stage = useMemo(() => (tile === null ? null : (hallStage({ hall, now, made, tile, marked, speed: () => player.speed() }) as SimStage)), [hall, now, made.lit, made.results, tile, marked]);
  // Opened from a lesson's page, the hall takes the keyboard as soon as it is drawn.
  useEffect(() => {
    const floor = box.current!.querySelector<HTMLElement>('.hall-floor');
    if (!picked.wanted || !floor) return;
    floor.focus({ preventScroll: true });
    if (document.activeElement === floor) picked.wanted = false;
  });
  // And the machine it was opened for is in sight where the floor scrolls. One that was pressed is where the person has it.
  useEffect(() => {
    const machine = picked.step === null ? null : hall.areas.find((one) => one.id === picked.role)?.machine;
    if (scrolls && tile !== null && machine) room.current!.scrollLeft = (machine.x + machine.w / 2) * tile - room.current!.clientWidth / 2;
  }, [hall, tile, scrolls, picked.role, picked.step]);
  const waiting = toMeasure(now);
  const { busy } = measuring;
  const { last } = shifts;
  const news = newsOf(now, made, last?.made ?? null);
  const signs = signsSaid(now, made);
  const order1 = order1Said(now);
  const unread = order1 !== null && !order1.lesson.done;
  const end = endSaid(now);
  const seen = player as unknown as SimPlayer;
  /** Where a box of the hall is on the floor, for the button that lies over it. */
  const over = (box: Box) => ({ left: `${box.x * tile!}px`, top: `${box.y * tile!}px`, width: `${box.w * tile!}px`, height: `${box.h * tile!}px` });
  const steps = useRef<HTMLElement>(null);
  /** Brings the steps of the machine that was pressed into sight, and gives them the keyboard. */
  const toSteps = () => {
    const [pane, part] = [box.current!, steps.current!];
    part.focus({ preventScroll: true });
    pane.scrollTop += part.getBoundingClientRect().top - pane.getBoundingClientRect().top - 12;
  };
  // What stands on the line and is no lesson's looks like a machine too, and says what it is.
  const places = [{ id: ENDS[0], box: hall.entrance }, ...hall.stations, { id: ENDS[1], box: hall.dock }];
  return (
    <>
      <header class="hall-head">
        <div>
          <h2>{file.name}</h2>
          <Minute player={player} shifts={shifts} />
        </div>
        <div class="hall-does">
          {/* While order 1 is unread Continue stands under it, where its lesson is the next. */}
          {next && on.open && !(unread && order1.lesson === next) && (
            <button type="button" class="mg-control mg-button primary" data-hall-continue onClick={() => on.open!(next)}>
              Continue: {stepName(now, next.step)}
            </button>
          )}
          {(waiting.length > 0 || busy) && (
            <button type="button" class="mg-control mg-button" disabled={!!busy} data-hall-measure onClick={() => void measuring.all()}>
              {busy ? `Measuring ${busy.name}, ${busy.at} of ${busy.of}…` : 'Measure again'}
            </button>
          )}
          {scrolls && on.apart && (
            <button type="button" class="mg-control mg-button quiet" onClick={on.apart}>
              Open in its own window
            </button>
          )}
        </div>
      </header>
      {now.lit.length === 0 && <p class="hall-says">{file.says}</p>}
      {end && <p class="hall-says">{end}</p>}
      {chosen.amiss.length > 0 && (
        <p class="hall-says is-wrong" role="status">
          The factory file you wrote no longer fits this version, so the one that ships stands in its place, {shipsName(chosen)}. Open it as a file to see what to mend. It is kept as you wrote it.
        </p>
      )}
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

      {/* Unread, it stands over the floor, where nobody has to look for it; read, it is the first thing under it. */}
      {unread && (
        <div class="hall-desk">
          <Desk on={on} now={now} one={order1} />
        </div>
      )}
      {/* Before the first shift that something was built for there is nothing to lay beside it, and order 1 has the room. */}
      {shifts.ended && (last || !unread) && <CameTo rows={cameTo(now, made, shifts.model!, shifts.ended, last)} />}
      {stage && tile !== null && (
        <Room box={room} over={<Said on={on} now={now} pane={box} floor={room} tile={tile} toSteps={toSteps} />}>
          <div class="hall-floor" role="group" aria-label={`The hall. ${KEYS_SAID}`} tabIndex={0} style={{ width: `${hall.wide * tile}px`, height: `${hall.high * tile}px` }}>
            <Stage app={app} player={seen} stage={stage} now={now} made={made} />
            {hall.areas.map(({ id, machine }) => (
              <button
                key={id}
                type="button"
                class="hall-press"
                aria-pressed={picked.role === id}
                aria-label={machineLabel(now, id)}
                style={over(machine)}
                onClick={() => picked.pick(picked.role === id ? null : id)}
              />
            ))}
            {places.map(({ id, box: at }) => (
              <button
                key={`on the line: ${id}`}
                type="button"
                class="hall-press"
                aria-pressed={picked.place === id}
                aria-label={stationSaid(now, id)?.name}
                style={over(at)}
                onClick={() => picked.pickPlace(picked.place === id ? null : id)}
              />
            ))}
          </div>
        </Room>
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
        {order1 && !unread && <Desk on={on} now={now} one={order1} />}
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
        <Machine on={on} now={now} at={steps} />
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
        {on.file && (
          <Part title="The factory file">
            <p class="hall-says">{chosen.isShipped ? 'This hall, and what its lessons work on, are made from one file. It is the one that came with the lessons.' : 'This hall, and what its lessons work on, are made from one file, which you wrote.'}</p>
            <div class="hall-does">
              <button type="button" class="mg-control mg-button" data-hall-file onClick={on.file}>
                Open as a file
              </button>
              <button type="button" class="mg-control mg-button quiet" onClick={another}>
                Make another factory
              </button>
            </div>
          </Part>
        )}
      </div>
    </>
  );
}

/** The box the floor scrolls in, a part of its own: moonglass finds the edges it is cut at from when the part that asks for it first
 *  appears, and the floor is there only once the size of its tiles is known. The box round it has the keyboard's line, which would fade
 *  with the floor, and so has what is said over it. */
function Room({ box, over, children }: { box: RefObject<HTMLDivElement | null>; over: ComponentChildren; children: ComponentChildren }) {
  useCutEdges(box);
  return (
    <div class="hall-view">
      <div class="hall-room" ref={box}>
        {children}
      </div>
      {over}
    </div>
  );
}

const boxOf = (one: Element): Box => {
  const { left, top, width, height } = one.getBoundingClientRect();
  return { x: left, y: top, w: width, h: height };
};
/** The same without its scrollbars. */
const roomOf = (one: Element): Box => ({ ...boxOf(one), w: one.clientWidth, h: one.clientHeight });

/** What the box that was pressed is, beside it: its name and its sentence, and for a machine the way to its steps. It lies over the floor and
 *  has no place of its own there, so nothing moves for it; where it goes is note.ts's to say. Its words are read out as they change, and
 *  nothing else that is said of a press is. */
function Said({ on, now, pane, floor, tile, toSteps }: { on: HallOn; now: HallNow; pane: { readonly current: HTMLDivElement | null }; floor: RefObject<HTMLDivElement | null>; tile: number; toSteps: () => void }) {
  const { role, place } = on.picked;
  const note = useRef<HTMLDivElement>(null);
  const said = pressedSaid(now, on.picked);
  useLayoutEffect(() => {
    const [its, room, around] = [note.current!, floor.current!, pane.current!];
    const pressed = said && room.querySelector(PRESSED);
    if (!pressed) return void (its.style.transform = '');
    /** What else in the hall is seen to have the keyboard. */
    const keyboard = (): Box | null => {
      const at = document.activeElement;
      return at && around.contains(at) && !at.contains(pressed) && !its.contains(at) && at.matches(':focus-visible') ? boxOf(at) : null;
    };
    const put = () => {
      const [box, view] = [boxOf(pressed), boxOf(its.parentElement!)];
      const { x, y } = noteBy(box, boxOf(its), ...seenFor(box, roomOf(room), roomOf(around)), keyboard());
      its.style.transform = `translate(${Math.round(x - view.x)}px, ${Math.round(y - view.y)}px)`;
    };
    // The keyboard may go to something the note lies over, which is then to be seen.
    const came = () => {
      const at = keyboard();
      if (at && meets(at, boxOf(its))) put();
    };
    put();
    const watch = new ResizeObserver(put);
    watch.observe(room);
    watch.observe(its);
    room.addEventListener('scroll', put, { passive: true });
    around.addEventListener('focusin', came);
    return () => {
      watch.disconnect();
      room.removeEventListener('scroll', put);
      around.removeEventListener('focusin', came);
    };
  }, [role, place, tile, said?.name, said?.says]);
  return (
    <div class={said ? 'hall-said is-here' : 'hall-said'} ref={note}>
      <div role="status">
        {said && (
          <>
            <strong>{said.name}</strong>
            <p>{said.says}</p>
          </>
        )}
      </div>
      {said?.steps && (
        <button type="button" class="mg-control mg-button" onClick={toSteps}>
          Show its steps
        </button>
      )}
    </div>
  );
}

/** Order 1, open on the desk: nobody has read it, until the lesson that reads it is done. */
function Desk({ on, now, one }: { on: HallOn; now: HallNow; one: Order1 }) {
  return (
    <Part title={one.head}>
      <blockquote class="hall-order">{one.words}</blockquote>
      {one.says.map((each) => (
        <p key={each} class="hall-says">
          {each}
        </p>
      ))}
      {!one.lesson.done && on.open && (
        <div class="hall-does">
          <button type="button" class="mg-control mg-button primary" data-hall-continue onClick={() => on.open!(one.lesson)}>
            Continue: {stepName(now, one.lesson.step)}
          </button>
        </div>
      )}
    </Part>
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

/** What the last shift and this one come to at their ends, over the floor, whatever minute is played: a table of moonglass's has a row for
 *  each measure, and would put the floor out of sight. */
function CameTo({ rows }: { rows: Row[] }) {
  const better = betterSaid(rows);
  return (
    <div class="hall-desk">
      <Part title="At the end of the shift">
        <dl class="hall-came">
          {rows.map((one) => (
            <div key={one.name}>
              <dt>{one.name}</dt>
              {one.last !== undefined && (
                <dd>
                  Last shift <strong>{one.lastSaid}</strong>
                </dd>
              )}
              <dd class="is-now">
                This shift <strong>{one.nowSaid}</strong>
              </dd>
            </div>
          ))}
        </dl>
        <div class="hall-came-by">
          {better && <p class="hall-by">{better}</p>}
          <div>
            {whoseSaid(rows).map((one) => (
              <p key={one} class="hall-by">
                {one}
              </p>
            ))}
          </div>
        </div>
      </Part>
    </div>
  );
}

/** The steps of the machine that was pressed, each with its lesson, what it came to and what it does. What the machine is, is read out where
 *  it was pressed, and not here again. */
function Machine({ on, now, at }: { on: HallOn; now: HallNow; at: RefObject<HTMLElement | null> }) {
  const { step } = on.picked;
  const role = on.picked.role !== null && now.file.areas[on.picked.role] ? on.picked.role : null;
  const all = role === null ? [] : machineSaid(now, role);
  const title = role !== null ? areaName(now, role) : 'A machine’s steps';
  return (
    <section class="hall-part is-steps" ref={at} tabIndex={-1} aria-label={title}>
      <SmallHeading level={3}>{title}</SmallHeading>
      <p class="hall-says">{role !== null ? areaSaid(now, role) : 'Press a machine in the hall, and its steps are here.'}</p>
      {all.length > 0 && (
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
      )}
      {all.length > 0 && !on.open && <p class="hall-by">Lessons open in Moonforge’s own window, and not in this one.</p>}
    </section>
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
  const { last } = shifts;
  const at = (player.run.history.at(-1) ?? {}) as SimMeasures;
  const ended = player.at() >= SHIFT;
  const rows = rowsOf(now, made, shifts.model!, at, last).map(({ name, nowSaid, lastSaid = '', whose }) => ({ name, now: nowSaid, last: lastSaid, whose }));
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
    </>
  );
}
