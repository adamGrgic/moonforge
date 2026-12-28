// What an agent beside the person may do with what runs: play or pause the run of the code worked on and change its speed, run a
// program and stop it, check an answer, open a hint, and play, step and set a simulation. Each is done as the person's command does it, in
// the part that is before them, since it is their screen that shows it. Pure but for what it is handed.

import type { ImmediatePanel } from '../../moonglass/src/core/immediate.ts';
import { typesText } from '../../moonglass/src/core/keyboard.ts';
import type { SimParam } from '../../moonglass/src/core/simulation.ts';
import type { SimDo, SimRunState } from '../../moonglass/src/core/simbridge.ts';
import type { TransportModel } from '../../moonglass/src/core/transport.ts';
import { nextSpeed } from '../../moonglass/src/core/transport.ts';
import type { Act } from './ask/helper.ts';
import { uncheckedSaid } from './before.ts';
import type { Bench } from './bench.ts';
import { saidOf, TO_READ, verdictOf } from './bench.ts';
import type { Answer } from './labs.ts';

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

export interface Driving {
  bench: Bench;
  /** Check my answer: what this check found once it is done, of the code it began on; nothing where there is nothing to get right. */
  check: () => Promise<Answer | null | void>;
  /** Runs the cell in focus, as Run under it and Ctrl+Enter do: false where there is nothing to run. */
  run: () => boolean;
  /** The simulation that was opened last, where there is one. */
  simulation: () => Simulated | null;
  open: (panel: string) => void;
  /** Says to the person that a hint was opened for them, with the Undo that closes it again (`Bench.showHint`). */
  hinted?: (says: string, back: () => string | null, file: string) => void;
  /** Told once they undid what the agent was told it did (`was`): what is so `now` is what it is to read. */
  undone?: (was: string, now: string) => void;
  /** Whether the lesson that is open is in sight, and not behind something else (`lessonInSight`, seen.ts). */
  inSight?: () => boolean;
}

/** Why no hint can be shown of the file that is worked on, in a sentence; null where one can. None is opened unseen: not with something
 *  else in front of its lesson (`isInSight` false), nor with another lesson open than the one the file is of, whose page has none of it. */
export function noHint(bench: Bench, isInSight = true): string | null {
  const { code } = bench;
  if (bench.toRead) return 'This lesson is one to read: it has no hints.';
  if (!code) return 'There is no code open, so there is no hint to show.';
  const { open, of } = bench.hintsOf(code.id);
  if (!of) return `${code.name} has no hints.`;
  if (!isInSight) return 'The hints are of the lesson behind this. Go back to it first.';
  if (!bench.folder.files.some((one) => one.id === code.id)) return `${code.name} is of another lesson than the one that is open. Go back to that one first.`;
  return open.length < of ? null : `Every hint of ${code.name} is open.`;
}

export interface HintShown {
  page: Pick<Document, 'activeElement' | 'querySelector'>;
  frame: (then: () => void) => void;
}
const here = (): HintShown => ({ page: document, frame: (then) => void requestAnimationFrame(then) });

/** Brings the hint of a file that was opened last into sight, once it is drawn; the keyboard stays where it is. Where the agent opened it and
 *  they are writing on that very page, the page stays as well, so that what they write does not go from under them: the notice says that
 *  the hint is there. */
export function showsHint(file: string, by: 'person' | 'agent', { page, frame }: HintShown = here()): void {
  frame(() => {
    const hint = page.querySelector<HTMLElement>(`.mf-hints[data-file="${file}"] li:last-child`);
    const at = page.activeElement;
    if (by === 'agent' && at && typesText(at) && hint?.closest('.nb, .mf-lesson')?.contains(at)) return;
    hint?.scrollIntoView({ block: 'nearest' });
  });
}

/** A value as the agent said it, made what a control holds: a number in its range, a switch, or one of its words. */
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

/** What the agent is told of the simulation that plays: which it is and whether it is in sight (`now`, seen.ts), what it names that can be
 *  changed, and what can be pressed. */
export function simulationSaid(one: Simulated | null, now: { name: string; id: string; seen: boolean } | null = null): string {
  if (!one) return '';
  const head = (what: string) => `## The simulation that ${what}${now && !now.seen ? ', which they do not see now' : ''}${now ? `: ${now.name} (id ${now.id})` : ''}`;
  if (one.refused.length)
    return `${head('is open')}\n\nIt does not keep to the contract, and does not play: ${one.refused.join(' ')} Write it again to the contract, and attach it again.`;
  const valueOf = (each: SimParam) => (one.run ? one.run.values[each.name] : one.panel?.state.get(each.name, each.default)) ?? each.default;
  const param = (each: SimParam) => `${each.name} (${each.kind === 'flag' ? 'on or off' : each.kind === 'choice' ? (each.options ?? []).join(' | ') : each.range ? `${each.range[0]} to ${each.range[1]}` : 'a number'}, now ${String(valueOf(each))})`;
  const named = one.params.length ? `What it names, for act=sim set=NAME value=…: ${one.params.map(param).join('; ')}.` : 'It names nothing that can be changed.';
  const { run } = one;
  if (run) {
    const measures = Object.entries(run.measures).map(([name, value]) => `${name} ${value}`).join(', ');
    return [
      `${head('plays')}\n\nIt is a model of the contract, ${one.model.playing() ? 'playing' : 'paused'} at step ${run.at} of ${run.length}, with seed ${run.seed}, at speed ${one.model.speed()}.`,
      ...(measures ? [`Its measures now: ${measures}.`] : []),
      named,
      'act=sim do=back steps it back exactly, at=N goes to step N, and seed=N begins it again with that seed: the same seed plays the same run.',
    ].join(' ');
  }
  return [
    `${head('plays')}\n\nIt is ${one.model.playing() ? 'playing' : 'paused'}, at speed ${one.model.speed()}.`,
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

export const drivesOn = ({ bench, check, run, simulation, open, hinted, undone, inSight }: Driving): Act[] => [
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
    says: 'Runs the cell in focus, as Run under it and Ctrl+Enter do: a program in the page, where its language runs there, or on their computer (its first run asks them first), a shader drawn again, a recipe cooked, assembly to its end. screen.md says what came of it.',
    run: () => {
      if (!run()) return 'There is nothing here to run.';
      if (bench.source) open('output');
    },
  },
  {
    name: 'stop',
    takes: '',
    shows: true,
    says: 'Stops the program that runs in the page, as Stop in place of Run does. What it printed is kept. One that runs on their computer ends by itself after ten seconds.',
    run: () => bench.stopProgram() ?? undefined,
  },
  {
    name: 'check',
    takes: '',
    shows: true,
    says: 'Checks the answer of the lesson that is open, as Check my answer does. screen.md says what it found once it is done.',
    run: () => {
      if (bench.toRead) return TO_READ;
      if (!bench.lab && bench.gone) return uncheckedSaid(bench.tookPlace, true);
      if (!bench.lab) return 'There is nothing to check: the file that is open has no lesson beside it.';
      // Told what its own check found, and never the last answer there is: another cell may have been checked or gone into meanwhile.
      const told = (answer: Answer | null | void) =>
        !answer ? 'It has nothing to get right: they try it and look.' : !verdictOf(answer) ? answer.says : `${answer.right ? 'It is right' : 'Not yet'}: ${saidOf(answer)}`;
      return { asked: 'It is being checked.', then: bench.asAgent(check).then((answer) => ({ done: told(answer) })) };
    },
  },
  {
    name: 'hint',
    takes: '',
    shows: true,
    says: 'Opens the next hint of the program they work on, as Show a hint under Check my answer does; they can undo it. screen.md says how many are open of how many. Where they are stuck and a hint is left, offer it, and open it only once they say yes or ask for one.',
    run: () => {
      const why = noHint(bench, inSight?.());
      if (why) return why;
      const { id } = bench.code!;
      const { n, of, words, back } = bench.showHint(id)!;
      const done = `Hint ${n} of ${of} is open: ${words}`;
      // What it was told here is in what it reads until it does something else: once the hint is closed, that is what it is told.
      const undo = () => {
        const stays = back();
        if (stays === null) undone?.(done, `They closed hint ${n} of ${of} again with Undo: it is not open now.`);
        return stays;
      };
      hinted?.(`The agent opened hint ${n} of ${of}`, undo, id);
      return { done };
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
