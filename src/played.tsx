// A simulation with its controls: what plays it under it, and what its page says can be changed beside it. The bar, the model behind it and
// the sliders are the kit's; what answers in the page is `clock.ts`. One written to the contract plays in the kit's own player in its frame,
// which has its transport and parameters: here it is only heard, its run and any refusal, and asked as the agent asks (`contract.ts`).

import { useEffect, useMemo, useState } from 'preact/hooks';
import { panel as controls } from '../../moonglass/src/core/immediate.ts';
import type { ImmediatePanel } from '../../moonglass/src/core/immediate.ts';
import { playedModel, simAsk, simHello, simStateHeard } from '../../moonglass/src/core/simplayed.ts';
import type { SimParam, SimValue } from '../../moonglass/src/core/simulation.ts';
import type { SimDo, SimRunState } from '../../moonglass/src/core/simbridge.ts';
import { nextSpeed } from '../../moonglass/src/core/transport.ts';
import { Glyph, ImmediateView, PageFrame, tooltip, TransportBar, useHeard } from '../../moonglass/src/preact/index.ts';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { Big } from './big.tsx';
import { partsHeard, WORD } from './clock.ts';
import { refusedHeard } from './contract.ts';
import type { Hud } from './hud.ts';
import { hudHeard } from './hud.ts';

/** The page that plays, as it last said of itself. */
export class Playing {
  readonly frame: { current: HTMLIFrameElement | null } = { current: null };
  readonly model = playedModel((what, value) => this.ask(what, value));
  moves = false;
  params: SimParam[] = [];
  panel: ImmediatePanel | null = null;
  presses: string[] = [];
  /** A run of a model of the contract, as its player said it last; null for a page. */
  run: SimRunState | null = null;
  /** Why a simulation of the contract was refused, as its player said it; empty where it plays. */
  refused: string[] = [];
  /** Whether its controls are shown, where it has any: as they were left, small and on the whole screen each its own. */
  shown = { small: false, full: true };
  full = false;
  /** Whether its picture has all the room there is, with the rest laid over it, and whether that is of our doing. */
  hud: Hud = { able: false, laid: false, on: false, about: '', buttons: [] };
  /** When somebody was last about, in it or over it. */
  near = 0;
  private room = 0;
  private values: Record<string, SimValue> = {};
  private as = '';
  private readonly heard = new Set<() => void>();

  listen(one: () => void): () => void {
    this.heard.add(one);
    return () => void this.heard.delete(one);
  }
  private tell(): void {
    this.heard.forEach((one) => one());
  }
  private send(said: unknown): void {
    this.frame.current?.contentWindow?.postMessage(said, '*');
  }
  ask(what: SimDo, value?: number): void {
    this.send(simAsk(WORD, what, value));
  }
  hello(): void {
    this.send(simHello(WORD));
    this.send({ [WORD]: 'hud', room: this.room });
  }
  get open(): boolean {
    return this.shown[this.full ? 'full' : 'small'];
  }
  turn(): void {
    this.shown[this.full ? 'full' : 'small'] = !this.open;
    this.tell();
  }
  isFull(full: boolean): void {
    if (this.full === full) return;
    this.full = full;
    this.tell();
  }
  press(name: string): void {
    this.send({ [WORD]: 'sim', do: 'press', name });
  }
  /** Sets what it names: by its player for a model of the contract, else by the controls, which tell the page. */
  set(name: string, to: SimValue): void {
    if (this.run) this.send({ [WORD]: 'sim', do: 'set', name, to });
    else this.panel?.state.set(name, to);
  }
  /** Presses one of the buttons its page came with. */
  pressIts(press: number): void {
    this.send({ [WORD]: 'hud', press });
  }
  /** As a picture with all the room, or as the page it was made as. */
  turnHud(): void {
    this.send({ [WORD]: 'hud', on: !this.hud.on });
  }
  /** How much of its foot what plays it lies over. */
  leave(room: number): void {
    this.room = Math.round(room);
    this.send({ [WORD]: 'hud', room: this.room });
  }
  come(): void {
    const was = this.near;
    this.near = Date.now();
    if (this.near - was > 400) this.tell();
  }
  hear({ source, data }: MessageEvent): void {
    if (!this.frame.current || source !== this.frame.current.contentWindow) return;
    if (data && typeof data === 'object' && (data as Record<string, unknown>)[WORD] === 'near') return this.come();
    const refused = refusedHeard(data);
    if (refused) {
      const same = JSON.stringify(refused) === JSON.stringify(this.refused);
      this.refused = refused;
      if (!same) this.tell();
      return;
    }
    const hud = hudHeard(data, WORD);
    if (hud) {
      const same = JSON.stringify(hud) === JSON.stringify(this.hud);
      this.hud = hud;
      if (!same) this.tell();
      return;
    }
    const state = simStateHeard(data, WORD);
    if (!state) return;
    this.model.heard(state);
    this.run = state.run ?? null;
    // A model of the contract says what it names in its run, and its player has the controls for it.
    const { moves, params, values, presses } = this.run ? { moves: false, params: this.run.params, values: this.run.values, presses: [] } : partsHeard(data);
    const as = JSON.stringify([params, presses]);
    const before = JSON.stringify([this.moves, this.as]);
    this.values = values;
    this.moves ||= moves;
    if (as !== this.as) {
      this.as = as;
      this.params = params;
      this.presses = presses;
      this.panel = params.length && !this.run ? this.made(params) : null;
    }
    if (this.panel) for (const { name } of params) this.panel.state.set(name, values[name]);
    if (JSON.stringify([this.moves, this.as]) !== before) this.tell();
  }
  private made(params: readonly SimParam[]): ImmediatePanel {
    const panel = controls('Controls', (ui) => {
      for (const one of params) {
        if (one.kind === 'flag') ui.toggle(one.name, one.default as boolean);
        else if (one.kind === 'choice') ui.choice(one.name, [...(one.options ?? [])], String(one.default));
        else {
          const [least = 0, most = 1, by = (most - least) / 100] = one.range ?? [];
          ui.slider(one.name, least, most, { step: by, init: one.default as number, reset: one.default as number });
        }
      }
    });
    for (const { name } of params) panel.state.init(name, this.values[name]);
    panel.state.listen(() => {
      for (const { name } of params) {
        const to = panel.state.get(name, this.values[name]);
        if (to === this.values[name]) continue;
        this.values[name] = to as SimValue;
        this.send({ [WORD]: 'sim', do: 'set', name, to });
      }
    });
    return panel;
  }
}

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
