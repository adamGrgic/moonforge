// What an agent beside the person may do with what runs: play or pause the run of the code worked on and change its speed, run a
// program, check an answer, move a slider, and play, step and set a simulation. Each is done as the person's command does it, in
// the part that is before them, since it is their screen that shows it. Pure but for what it is handed.

import type { ImmediatePanel } from '../../moonglass/src/core/immediate.ts';
import type { SimParam } from '../../moonglass/src/core/simulation.ts';
import type { SimDo, SimRunState } from '../../moonglass/src/core/simbridge.ts';
import type { TransportModel } from '../../moonglass/src/core/transport.ts';
import { nextSpeed } from '../../moonglass/src/core/transport.ts';
import type { Act } from './ask/helper.ts';
import type { Bench } from './bench.ts';

/** A simulation that plays, as `played.tsx` holds it. */
export interface Simulated {
  model: TransportModel;
  params: readonly SimParam[];
  presses: readonly string[];
  panel: ImmediatePanel | null;
  hud: { able: boolean; laid: boolean };
  /** A run of a model of the contract (decision 0027), as its player said it last; null for a page. */
  run: SimRunState | null;
  /** Why a simulation of the contract was refused, in the kit's sentences; empty where it plays. */
  refused: readonly string[];
  ask: (what: SimDo, value?: number) => void;
  /** Sets what it names, as its control does. */
  set: (name: string, to: string | number | boolean) => void;
  press: (name: string) => void;
  turn: () => void;
  turnHud: () => void;
}

/** A slider of the Sliders panel: a number between two, or a switch. */
export type Slider = { name: string; least: number; most: number } | { name: string; flag: true };

export interface Driving {
  bench: Bench;
  /** Check my answer: what it found is in the bench's answer once it is done. */
  check: () => Promise<void>;
  /** Runs the cell in focus, as Run under it and Ctrl+Enter do: false where there is nothing to run. */
  run: () => boolean;
  sliders: readonly Slider[];
  slid: ImmediatePanel['state'];
  /** The simulation that was opened last, where there is one. */
  simulation: () => Simulated | null;
  open: (panel: string) => void;
}

/** A value as the agent said it, made what a slider or a control holds: a number in its range, a switch, or one of its words. */
function valueFor(given: unknown, kind: 'number' | 'flag' | 'choice', name: string, { least = -Infinity, most = Infinity, options = [] as readonly string[] } = {}): number | boolean | string {
  if (kind === 'flag') {
    if (given === true || given === 'true' || given === 'on') return true;
    if (given === false || given === 'false' || given === 'off') return false;
    throw new Error(`${name} is on or off: value=true or value=false, and not ${String(given)}.`);
  }
  if (kind === 'choice') {
    if (options.includes(String(given))) return String(given);
    throw new Error(`${name} is one of ${options.join(', ')}, and not ${String(given)}.`);
  }
  const n = Number(given);
  if (given === undefined || given === '' || !Number.isFinite(n) || n < least || n > most) throw new Error(`${name} is a number from ${least} to ${most}, and not ${String(given)}.`);
  return n;
}

/** How fast it goes: faster, slower, or one of its speeds by its number. */
function speedOf(model: TransportModel, to: unknown): number {
  if (to === 'faster' || to === 'slower') return nextSpeed(model.speeds, model.speed(), to === 'faster');
  const n = Number(to);
  if (model.speeds.includes(n)) return n;
  throw new Error(`The speed is faster, slower or one of ${model.speeds.join(', ')}, and not ${String(to)}.`);
}

/** What the agent is told of the simulation that plays: what it names that can be changed, and what can be pressed. */
export function simulationSaid(one: Simulated | null): string {
  if (!one) return '';
  if (one.refused.length)
    return `## The simulation that is open\n\nIt does not keep to the contract, and does not play: ${one.refused.join(' ')} Write it again to the contract, and attach it again.`;
  const now = (each: SimParam) => (one.run ? one.run.values[each.name] : one.panel?.state.get(each.name, each.default)) ?? each.default;
  const param = (each: SimParam) => `${each.name} (${each.kind === 'flag' ? 'on or off' : each.kind === 'choice' ? (each.options ?? []).join(' | ') : each.range ? `${each.range[0]} to ${each.range[1]}` : 'a number'}, now ${String(now(each))})`;
  const named = one.params.length ? `What it names, for act=sim set=NAME value=…: ${one.params.map(param).join('; ')}.` : 'It names nothing that can be changed.';
  const { run } = one;
  if (run) {
    const measures = Object.entries(run.measures).map(([name, value]) => `${name} ${value}`).join(', ');
    return [
      `## The simulation that plays\n\nIt is a model of the contract, ${one.model.playing() ? 'playing' : 'paused'} at step ${run.at} of ${run.length}, with seed ${run.seed}, at speed ${one.model.speed()}.`,
      ...(measures ? [`Its measures now: ${measures}.`] : []),
      named,
      'act=sim do=back steps it back exactly, at=N goes to step N, and seed=N begins it again with that seed: the same seed plays the same run.',
    ].join(' ');
  }
  return [
    `## The simulation that plays\n\nIt is ${one.model.playing() ? 'playing' : 'paused'}, at speed ${one.model.speed()}.`,
    named,
    ...(one.presses.length ? [`What it can be pressed for, by act=sim press=NAME: ${one.presses.join(', ')}.`] : []),
  ].join(' ');
}

/** A whole number of the agent's, 0 or more, or the sentence that says what it is to be. */
function whole(given: unknown, name: string, most = Infinity): number {
  const n = Number(given);
  if (given === '' || given === null || !Number.isInteger(n) || n < 0 || n > most) throw new Error(`${name} is a whole number from 0${most < Infinity ? ` to ${most}` : ''}, and not ${String(given)}.`);
  return n;
}

/** Said where a page is asked for what only a model of the contract has. */
const PAGE_ONLY = 'This simulation is a page: it has no steps to go back to and no seed. One written to the contract (simContract) has both.';

export const drivesOn = ({ bench, check, run, sliders, slid, simulation, open }: Driving): Act[] => [
  {
    name: 'play',
    takes: 'on=true',
    shows: true,
    says: 'Plays the run of the code being worked on (the assembly, the recipe or the program\'s steps), or pauses it with on=false, as Play or pause does.',
    run: ({ on }) => {
      const play = on === undefined ? !bench.run.playing() : valueFor(on, 'flag', 'on');
      if (!bench.run.timeline?.to()) return 'There is nothing to play: the code that is open has no run yet.';
      bench.run.play(play as boolean);
    },
  },
  {
    name: 'speed',
    takes: 'to=faster',
    shows: true,
    says: 'Makes the run of the code being worked on faster or slower (to=faster, to=slower, or one of its speeds by its number).',
    run: ({ to }) => {
      const speed = speedOf(bench.run, to);
      bench.run.setSpeed(speed);
      return { done: `It goes at ${speed}.` };
    },
  },
  {
    name: 'run',
    takes: '',
    shows: true,
    says: 'Runs the cell in focus, as Run under it and Ctrl+Enter do: a program on their computer (its first run asks them first), a shader drawn again, a recipe cooked, assembly to its end. screen.md says what came of it.',
    run: () => {
      if (!run()) return 'There is nothing here to run.';
      if (bench.source) open('output');
    },
  },
  {
    name: 'check',
    takes: '',
    shows: true,
    says: 'Checks the answer of the lesson that is open, as Check my answer does. screen.md says what it found once it is done.',
    run: () => {
      if (!bench.lab) return 'There is nothing to check: the file that is open has no lesson beside it.';
      return {
        asked: 'It is being checked.',
        then: check().then(() => (bench.answer ? { done: `${bench.answer.right ? 'It is right' : 'Not yet'}: ${bench.answer.says}` } : { done: 'It has nothing to get right: they try it and look.' })),
      };
    },
  },
  {
    name: 'slide',
    takes: 'name=glow value=0.8',
    shows: true,
    says: `Moves a slider of the shader's Sliders: ${sliders.map((one) => ('flag' in one ? `${one.name} (on or off)` : `${one.name} (${one.least} to ${one.most})`)).join(', ')}.`,
    run: ({ name, value }) => {
      const one = sliders.find((each) => each.name === String(name));
      if (!one) return `There is no slider called ${String(name)}. There are ${sliders.map((each) => each.name).join(', ')}.`;
      slid.set(one.name, 'flag' in one ? valueFor(value, 'flag', one.name) : valueFor(value, 'number', one.name, one));
      open('sliders');
    },
  },
  {
    name: 'sim',
    takes: 'do=play',
    shows: true,
    says: 'Plays the simulation that is open as its bar does: do=play, pause, step, back (one step back), again (start again), faster, slower, page (all of the room, or as its page was made) or controls (shows or hides them). set=NAME value=… sets what it names, and press=NAME presses what it can be pressed for; screen.md lists both. One written to the contract also takes seed=N (begun again with that seed) and at=N (goes to step N).',
    run: ({ do: what, set, value, press, seed, at }) => {
      const one = simulation();
      if (!one) return 'No simulation is open.';
      if (one.refused.length) return `It does not play: ${one.refused.join(' ')}`;
      if (set !== undefined) {
        const param = one.params.find((each) => each.name === String(set));
        if (!param || (!one.panel && !one.run)) return `It names nothing called ${String(set)}. It names ${one.params.map((each) => each.name).join(', ') || 'nothing'}.`;
        one.set(param.name, valueFor(value, param.kind, param.name, { least: param.range?.[0], most: param.range?.[1], options: param.options }));
        return;
      }
      if (seed !== undefined) {
        if (!one.run) return PAGE_ONLY;
        one.ask('seed', whole(seed, 'The seed'));
        return;
      }
      if (at !== undefined) {
        if (!one.run) return PAGE_ONLY;
        one.ask('seek', whole(at, 'The step', one.run.length) / Math.max(1, one.run.length));
        return;
      }
      if (press !== undefined) {
        if (!one.presses.includes(String(press))) return `It has nothing to press called ${String(press)}. It has ${one.presses.join(', ') || 'none'}.`;
        return one.press(String(press));
      }
      const { model } = one;
      const does: Record<string, () => string | void> = {
        play: () => model.play(true),
        pause: () => model.play(false),
        step: () => model.step(),
        back: () => (one.run ? one.ask('back') : PAGE_ONLY),
        again: () => one.ask('restart'),
        faster: () => model.setSpeed(nextSpeed(model.speeds, model.speed(), true)),
        slower: () => model.setSpeed(nextSpeed(model.speeds, model.speed(), false)),
        page: () => (one.hud.laid ? one.turnHud() : one.hud.able ? 'It is made to fill the room it has.' : 'This one is a page, and is shown as it was made.'),
        controls: () => (one.run ? 'Its parameters are in its own Parameters panel, beside its stage: set=NAME value=… sets one.' : one.params.length ? one.turn() : 'This simulation names nothing that can be changed.'),
      };
      const done = does[String(what)];
      return done ? done() : `Say what it is to do: do=${Object.keys(does).join(', do=')}, or set=NAME value=…, press=NAME, seed=N or at=N.`;
    },
  },
];
