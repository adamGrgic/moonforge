// The page of a simulation that plays, as it last said of itself, and what is asked of it: no page is in it, so that a test can hold it.
// What draws it is `played.tsx`, for one opened by itself, and `gadgetview.tsx`, for a gadget in a lesson.

import { panel as controls } from '../../moonglass/src/core/immediate.ts';
import type { ImmediatePanel } from '../../moonglass/src/core/immediate.ts';
import { playedModel, simAsk, simHello, simStateHeard } from '../../moonglass/src/core/simplayed.ts';
import type { SimParam, SimValue } from '../../moonglass/src/core/simulation.ts';
import type { SimDo, SimRunState } from '../../moonglass/src/core/simbridge.ts';
import { partsHeard, WORD } from './clock.ts';
import { refusedHeard } from './contract.ts';
import type { Hud } from './hud.ts';
import { hudHeard } from './hud.ts';

/** How long what was sent into a gadget's frame is taken as so before the frame says it, in milliseconds. */
const SETTLES = 1000;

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
  /** Whether it is a gadget of a lesson (docs/decisions/0047): its controls are drawn here although it is of the contract, and a change
   *  leaves it playing. */
  private readonly isGadget: boolean;
  /** What was sent and the frame has not said yet, each until when: so a state from before it does not pull its slider back. */
  private readonly sent = new Map<string, { to: SimValue; till: number }>();
  /** Until when it is taken to play still, though the frame says it stands: a change stops it there, and it is asked to go on. */
  private goesOnTill = 0;

  constructor({ gadget = false }: { gadget?: boolean } = {}) {
    this.isGadget = gadget;
  }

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
  hear({ source, data }: Pick<MessageEvent, 'source' | 'data'>): void {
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
    // A model of the contract says what it names in its run, and its player has the controls for it, but a gadget's.
    const { moves, params, values, presses } = this.run ? { moves: false, params: this.run.params, values: this.settled(this.run.values), presses: [] } : partsHeard(data);
    if (this.model.playing() && !this.sent.size) this.goesOnTill = 0;
    const as = JSON.stringify([params, presses]);
    const before = JSON.stringify([this.moves, this.as]);
    this.values = values;
    this.moves ||= moves;
    if (as !== this.as) {
      this.as = as;
      this.params = params;
      this.presses = presses;
      this.panel = params.length && (!this.run || this.isGadget) ? this.made(params) : null;
    }
    if (this.panel) for (const { name } of params) this.panel.state.set(name, values[name]);
    if (JSON.stringify([this.moves, this.as]) !== before) this.tell();
  }
  /** The values a run says, with those that were just sent in place of what it had before them. */
  private settled(values: Record<string, SimValue>): Record<string, SimValue> {
    const now = { ...values };
    for (const [name, { to, till }] of this.sent) {
      if (values[name] === to || Date.now() >= till) this.sent.delete(name);
      else now[name] = to;
    }
    return now;
  }
  /** Sends a change of a control. A run of the contract stops at a change, so a gadget that was playing is asked to go on, and so is one
   *  whose run had come to its end: nobody paused that one. */
  private change(name: string, to: SimValue): void {
    const now = Date.now();
    const ended = this.run !== null && this.run.at >= this.run.length;
    const goesOn = this.isGadget && (this.model.playing() || ended || now < this.goesOnTill);
    if (this.isGadget) this.sent.set(name, { to, till: now + SETTLES });
    this.send({ [WORD]: 'sim', do: 'set', name, to });
    if (!goesOn) return;
    this.goesOnTill = now + SETTLES;
    this.ask('play');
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
        this.change(name, to as SimValue);
      }
    });
    return panel;
  }
}
