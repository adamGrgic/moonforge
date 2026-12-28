// A simulation with its controls: what plays it under it, and what its page says can be changed beside it. The bar, the model behind it and
// the sliders are the kit's; what it is asked and says back is `playing.ts`, and what answers in the page is `clock.ts`. One written to the
// contract plays in the kit's own player in its frame, which has its transport and parameters: here it is only heard, its run and any
// refusal, and asked as the agent asks (`contract.ts`).

import { useEffect, useMemo, useState } from 'preact/hooks';
import { nextSpeed } from '../../moonglass/src/core/transport.ts';
import { Glyph, ImmediateView, PageFrame, tooltip, TransportBar, useHeard } from '../../moonglass/src/preact/index.ts';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { Big } from './big.tsx';
import { Playing } from './playing.ts';

/** The one that was opened last: what the keys and the menu play. */
let last: Playing | null = null;
/** The one the keys and the menu play now, for the agent's acts. */
export const playingNow = (): Playing | null => last;

/** Play, step, speed, again and the controls of whichever simulation is there, by name. */
export function playedCommands(app: MoonGlass, say: (words: string) => void): void {
  const add = (id: string, name: string, work: (one: Playing) => void) =>
    app.commands.add({ id: `sim.${id}`, name, run: () => (last ? work(last) : say('No simulation is open')) });
  add('play', 'Play or pause the simulation', ({ model }) => model.play(!model.playing()));
  add('step', 'Simulation: one step on', ({ model }) => model.step());
  add('back', 'Simulation: one step back', (one) => (one.run ? one.ask('back') : say('This simulation is a page, and cannot step back: one written to the contract can')));
  add('again', 'Simulation: start again', (one) => one.ask('restart'));
  add('faster', 'Simulation: faster', ({ model }) => model.setSpeed(nextSpeed(model.speeds, model.speed(), true)));
  add('slower', 'Simulation: slower', ({ model }) => model.setSpeed(nextSpeed(model.speeds, model.speed(), false)));
  add('page', 'Simulation: all of the room, or as its page was made', (one) => (one.hud.laid ? one.turnHud() : say(one.hud.able ? 'It is made to fill the room it has' : 'This one is a page, and is shown as it was made')));
  add('controls', 'Show or hide its controls', (one) => (one.panel ? one.turn() : say(one.run ? 'Its parameters are beside its stage, in its own panel' : 'This simulation names nothing that can be changed')));
}
export const PLAYED_KEYS = { 'alt+shift+p': 'sim.play', 'alt+shift+j': 'sim.step', 'alt+shift+z': 'sim.back', 'alt+shift+b': 'sim.again', 'alt+shift+f': 'sim.faster', 'alt+shift+g': 'sim.slower', 'alt+shift+v': 'sim.page', 'alt+shift+c': 'sim.controls' };
export const PLAYED_ITEMS = ['sim.play', 'sim.step', 'sim.back', 'sim.again', 'sim.faster', 'sim.slower', 'sim.controls', 'sim.page'];

/** How long after somebody was last about what plays it goes, so that nothing is over what is watched. */
const GOES_AFTER = 2600;

/** Whether nobody has been about for a while, and it plays: held, it is something to press that is looked for. */
function useQuiet(one: Playing): boolean {
  const [, again] = useState(0);
  const playing = one.model.playing();
  const left = one.near + GOES_AFTER - Date.now();
  useHeard((heard) => one.model.listen(heard));
  useEffect(() => {
    if (!playing || left <= 0) return;
    const at = setTimeout(() => again((n) => n + 1), left + 20);
    return () => clearTimeout(at);
  }, [one.near, playing, left > 0]);
  return playing && left <= 0;
}

export function Played({ app, id, name, src }: { app: MoonGlass; id: string; name: string; src: string }) {
  const one = useMemo(() => new Playing(), []);
  useHeard((heard) => one.listen(heard));
  const [telling, tells] = useState(false);
  const { on: over, about } = one.hud;
  const its = over ? one.hud.buttons : [];
  const quiet = useQuiet(one) && over;
  useEffect(() => {
    one.come();
    const hear = (event: MessageEvent) => one.hear(event);
    addEventListener('message', hear);
    last = one;
    // It may have loaded, and said how it stands, before this listened.
    one.hello();
    return () => {
      removeEventListener('message', hear);
      if (last === one) last = null;
    };
  }, []);
  const side = one.panel && one.open ? <ImmediateView panel={one.panel} /> : null;
  return (
    <Big
      page
      over={over ? { quiet, near: () => one.come(), room: (tall) => one.leave(tall) } : undefined}
      onFull={(full) => one.isFull(full)}
      words={telling && about ? about : null}
      side={side}
      said={
        (one.moves || one.presses.length > 0 || its.length > 0) && (
          <span class="played-bar">
            {its.map(({ name, off }, at) => (
              <button key={at} type="button" class="mg-control mg-button" disabled={off} onClick={() => one.pressIts(at)}>
                {name}
              </button>
            ))}
            {one.presses.map((name) => (
              <button key={name} type="button" class="mg-control mg-button" onClick={() => one.press(name)}>
                {name}
              </button>
            ))}
            <span class="played-run">
              <button type="button" class="mg-tbtn" aria-label="Start again" {...tooltip('Start again', 'Alt+Shift+B')} onClick={() => one.ask('restart')}>
                <Glyph name="sync" />
              </button>
              <TransportBar model={one.model} app={app} prefix="sim" label={`${name}: playback`} />
            </span>
          </span>
        )
      }
      more={
        <>
        {about && over && (
          <button type="button" class="mg-control mg-button quiet" aria-expanded={telling} onClick={() => tells(!telling)}>
            How
          </button>
        )}
        {one.panel && (
          <button type="button" class="mg-control mg-button quiet" aria-expanded={one.open} {...tooltip(one.open ? 'Hide its controls' : 'Show its controls', 'Alt+Shift+C')} onClick={() => one.turn()}>
            Controls
          </button>
        )}
        </>
      }
    >
      <PageFrame id={id} src={src} label={name} tallest={4000} fill frameRef={one.frame} onLoad={() => one.hello()} />
    </Big>
  );
}
