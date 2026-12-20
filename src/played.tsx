// A simulation with its controls: what plays it under it, and what its page says can be changed beside it. The bar, the model behind it and
// the sliders are the kit's; what answers in the page is `clock.ts`.

import { useEffect, useMemo } from 'preact/hooks';
import { panel as controls } from '../../moonglass/src/core/immediate.ts';
import type { ImmediatePanel } from '../../moonglass/src/core/immediate.ts';
import { playedModel, simAsk, simHello, simStateHeard } from '../../moonglass/src/core/simplayed.ts';
import type { SimParam, SimValue } from '../../moonglass/src/core/simulation.ts';
import type { SimDo } from '../../moonglass/src/core/simbridge.ts';
import { nextSpeed } from '../../moonglass/src/core/transport.ts';
import { Glyph, ImmediateView, PageFrame, tooltip, TransportBar, useHeard } from '../../moonglass/src/preact/index.ts';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { Big } from './big.tsx';
import { partsHeard, WORD } from './clock.ts';

/** The page that plays, as it last said of itself. */
export class Playing {
  readonly frame: { current: HTMLIFrameElement | null } = { current: null };
  readonly model = playedModel((what, value) => this.ask(what, value));
  moves = false;
  params: SimParam[] = [];
  panel: ImmediatePanel | null = null;
  /** Whether its controls are shown, where it has any. */
  open = true;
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
  }
  turn(): void {
    this.open = !this.open;
    this.tell();
  }
  hear({ source, data }: MessageEvent): void {
    if (!this.frame.current || source !== this.frame.current.contentWindow) return;
    const state = simStateHeard(data, WORD);
    if (!state) return;
    this.model.heard(state);
    const { moves, params, values } = partsHeard(data);
    const as = JSON.stringify(params);
    const before = JSON.stringify([this.moves, this.as]);
    this.values = values;
    this.moves ||= moves;
    if (as !== this.as) {
      this.as = as;
      this.params = params;
      this.panel = params.length ? this.made(params) : null;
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

/** Play, step, speed, again and the controls of whichever simulation is there, by name. */
export function playedCommands(app: MoonGlass, say: (words: string) => void): void {
  const add = (id: string, name: string, work: (one: Playing) => void) =>
    app.commands.add({ id: `sim.${id}`, name, run: () => (last ? work(last) : say('No simulation is open')) });
  add('play', 'Play or pause the simulation', ({ model }) => model.play(!model.playing()));
  add('step', 'Simulation: one step on', ({ model }) => model.step());
  add('again', 'Simulation: start again', (one) => one.ask('restart'));
  add('faster', 'Simulation: faster', ({ model }) => model.setSpeed(nextSpeed(model.speeds, model.speed(), true)));
  add('slower', 'Simulation: slower', ({ model }) => model.setSpeed(nextSpeed(model.speeds, model.speed(), false)));
  add('controls', 'Show or hide its controls', (one) => (one.params.length ? one.turn() : say('This simulation names nothing that can be changed')));
}
export const PLAYED_KEYS = { 'alt+shift+p': 'sim.play', 'alt+shift+j': 'sim.step', 'alt+shift+b': 'sim.again', 'alt+shift+f': 'sim.faster', 'alt+shift+g': 'sim.slower', 'alt+shift+c': 'sim.controls' };
export const PLAYED_ITEMS = ['sim.play', 'sim.step', 'sim.again', 'sim.faster', 'sim.slower', 'sim.controls'];

export function Played({ app, id, name, src }: { app: MoonGlass; id: string; name: string; src: string }) {
  const one = useMemo(() => new Playing(), []);
  useHeard((heard) => one.listen(heard));
  useEffect(() => {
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
      side={side}
      said={
        one.moves && (
          <span class="played-bar">
            <button type="button" class="mg-tbtn" aria-label="Start again" {...tooltip('Start again', 'Alt+Shift+B')} onClick={() => one.ask('restart')}>
              <Glyph name="sync" />
            </button>
            <TransportBar model={one.model} app={app} prefix="sim" label={`${name}: playback`} />
          </span>
        )
      }
      more={
        one.panel && (
          <button type="button" class="mg-control mg-button quiet" aria-expanded={one.open} {...tooltip(one.open ? 'Hide its controls' : 'Show its controls', 'Alt+Shift+C')} onClick={() => one.turn()}>
            Controls
          </button>
        )
      }
    >
      <PageFrame id={id} src={src} label={name} tallest={4000} fill frameRef={one.frame} onLoad={() => one.hello()} />
    </Big>
  );
}
