// The shift on show and the one before it (docs/factory.md, part 5). moonglass's own player plays it, one player for as long as the app is
// open: it puts a task among the frames that is never taken out, so a new shift is put into the player there is, and never makes another.
//
// At rest nothing is worked out: no step, no frame and no request, while the shift is paused, or the hall is hidden or behind another tab.
// Working the last shift out to its end is one calculation, done once for each change and only while the hall is seen, and counted apart. So
// is working out what the shift on show comes to.

import type { MoonGlass } from '../../../moonglass/src/core/app.ts';
import type { SimMeasures, SimModel, SimParams } from '../../../moonglass/src/core/simulation.ts';
import { begin, paramRefusal, paramsOf, stepped } from '../../../moonglass/src/core/simulation.ts';
import { SimPlayer } from '../../../moonglass/src/templates/simulation/model.ts';
import type { Store } from '../progress.ts';
import { revisionOf } from '../revision.ts';
import type { HallModel, Shift } from './model.ts';
import { hallModel, isHourly, SHIFT } from './model.ts';
import type { Result } from './results.ts';
import { resultProblems } from './results.ts';
import type { HallNow } from './stand.ts';
import { toMeasure } from './stand.ts';

/** Where the two are kept, as one value, so that no window reads half of a change. */
export const LAST = 'moonforge.hall.last';
/** The minutes of a shift played in a second, at the speed it begins with, and the speeds there are. */
export const PER_SECOND = 4;
export const SPEEDS: readonly number[] = [0.5, 1, 2, 4, 8];

/** What a shift is worked out from: all of it follows from this and its factory. */
export interface Made {
  seed: number;
  params: SimParams;
  lit: string[];
  results: Record<string, Result>;
  /** The factory and the roles it was of, by their revision. */
  of: string;
}
/** What is kept: the last shift in which every step built was measured, and the one before it. */
interface Kept {
  v: 1;
  shift: Made;
  last: Made | null;
}

/** What of a result the hall goes by: how order 1 was read is of the lesson, and changes no shift. */
const counts = (results: Readonly<Record<string, Result>>): unknown =>
  Object.keys(results).sort().map((step) => [step, Object.entries(results[step]!).filter(([field]) => field !== 'first').sort(([one], [other]) => (one < other ? -1 : 1))]);
const said = ({ lit, results, of }: Pick<Made, 'lit' | 'results' | 'of'>): string => JSON.stringify([of, [...lit].sort(), counts(results)]);
/** Whether two shifts are of the same factory, steps and results: then only the seed and what is set by hand can tell them apart. */
export const sameMade = (one: Pick<Made, 'lit' | 'results' | 'of'>, other: Pick<Made, 'lit' | 'results' | 'of'>): boolean => said(one) === said(other);

const isThing = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
function isMade(value: unknown): value is Made {
  if (!isThing(value) || !Number.isInteger(value['seed']) || typeof value['of'] !== 'string' || !isThing(value['params']) || !isThing(value['results'])) return false;
  return Array.isArray(value['lit']) && value['lit'].every((one) => typeof one === 'string') && Object.values(value['results']).every((one) => !resultProblems(one).length);
}
/** The two as they were kept; null where nothing is, or nothing that can be read. */
export function shiftsIn(kept: string | null): Kept | null {
  try {
    const all = JSON.parse(kept ?? '') as unknown;
    return isThing(all) && all['v'] === 1 && isMade(all['shift']) && (all['last'] === null || isMade(all['last'])) ? (all as unknown as Kept) : null;
  } catch {
    return null;
  }
}

/** The parameters of a model with what was set by hand of them, where it still fits: a factory of other products has no such product. What was
 *  set of the orders an hour goes on under this factory's own word for them. */
function fitted(model: HallModel, set: SimParams): SimParams {
  const was = (name: string) => (isHourly(name) ? (Object.keys(set).find(isHourly) ?? name) : name);
  const fits = model.meta.params.filter((one) => Object.hasOwn(set, was(one.name)) && !paramRefusal(one, set[was(one.name)]!));
  return paramsOf(model.meta, Object.fromEntries(fits.map((one) => [one.name, set[was(one.name)]!]))).params;
}

/** moonglass's player, which tells of itself at every frame it plays: here it does where there is something new to see, so that whatever
 *  hears it draws once for each step. */
export class HallPlayer extends SimPlayer<Shift> {
  private toldOf: readonly unknown[] = [];
  override tell(): void {
    const now = [this.run, this.playing(), this.speed()];
    if (now.every((one, at) => one === this.toldOf[at])) return;
    this.toldOf = now;
    super.tell();
  }
  constructor(...of: ConstructorParameters<typeof SimPlayer<Shift>>) {
    super(...of);
    // Where it is, as the transport bar says it: a step of this model is a minute, and is called that all through the hall.
    Object.assign(this.timeline, { label: (at: number) => `Minute ${Math.round(at)} of ${this.length}` });
  }
  /** Another shift in the place of this one, at its first minute and paused. */
  begin(params: SimParams, seed: number): void {
    this.run = begin(this.model, params, seed);
    this.play(false);
  }
}

/** What a shift comes to in its last minute. */
const endOf = (model: HallModel, params: SimParams, seed: number): SimMeasures => model.measures(stepped(model, begin(model, params, seed), SHIFT).state);

/** The last shift, worked out to its end. */
export interface Last {
  made: Made;
  model: HallModel;
  ended: SimMeasures;
}

export interface ShiftsOn {
  app: Pick<MoonGlass, 'frames'>;
  kept: Store;
  /** How the hall stands now; null where there is none. */
  now: () => HallNow | null;
}

export class Shifts {
  private readonly on: ShiftsOn;
  /** What the shift on show is made of, and the last beside it. */
  private shows: { made: Made; last: Made | null; now: HallNow } | null = null;
  private seen = false;
  private held = false;
  /** Whether what is on show is another than what the player has. */
  private another = false;
  private was: string | null = null;
  private readonly heard = new Set<() => void>();
  /** The player, once the hall was first seen. */
  player: HallPlayer | null = null;
  /** The model of the shift on show. */
  model: HallModel | null = null;
  last: Last | null = null;
  /** What the shift on show comes to at its end, whatever minute it is played to: what a lesson changed is seen before anything is played. */
  ended: SimMeasures | null = null;
  /** The steps of the shift that were worked out, how often a last shift was finished, and how often the one on show was worked out to its
   *  end: what the rule at rest is held by. */
  steps = 0;
  finished = 0;
  endings = 0;

  constructor(on: ShiftsOn) {
    this.on = on;
  }

  listen = (heard: () => void): (() => void) => (this.heard.add(heard), () => void this.heard.delete(heard));
  private tell(): void {
    for (const one of this.heard) one();
  }

  /** What the shift on show is made of; null before there is one. */
  get made(): Made | null {
    return this.shows?.made ?? null;
  }
  /** How the hall stood as the shift on show was made: its factory is the shift's own, where another was chosen since. */
  get now(): HallNow | null {
    return this.shows?.now ?? null;
  }
  /** Whether a step of it is to be measured again: until then it goes as if that were not built, and is never kept as the last. */
  get waits(): boolean {
    return !!this.shows && toMeasure(this.shows.now).length > 0;
  }

  /** Something the hall is made of may be another: a result, a step lit or the factory. Then a new shift of the same seed takes the place
   *  of the one there is, and that one is the last. */
  look(): void {
    if (this.held) return;
    const now = this.on.now();
    if (!now || (now === this.shows?.now && this.on.kept.read(LAST) === this.was)) return;
    const of = revisionOf(JSON.stringify([now.file, now.roles]));
    const nothing: Made = { seed: 1, params: {}, lit: [], results: {}, of };
    const kept = shiftsIn(this.on.kept.read(LAST));
    // Before anything was built the hall was a hall all the same: the first step built is seen beside that.
    let shift = kept?.shift ?? nothing;
    let last = kept?.last ?? null;
    // What was set by hand while a step waited to be measured again is in no shift that is kept yet.
    const { seed, params } = this.waits ? this.shows!.made : shift;
    const made: Made = { seed, params, lit: now.lit, results: now.results, of };
    const waits = toMeasure(now).length > 0;
    if (!waits && (!kept || !sameMade(shift, made))) {
      if (!sameMade(shift, made)) last = shift;
      shift = made;
      this.keep({ v: 1, shift, last });
    }
    // One of another factory has names and a line of its own, which are not here to work it out by.
    const beside = waits ? shift : last;
    const show = waits ? made : shift;
    const had = this.shows;
    this.shows = { made: show, last: beside?.of === of ? beside : null, now };
    this.was = this.on.kept.read(LAST);
    if (!had || !sameMade(had.made, show) || had.made.seed !== show.seed || JSON.stringify(had.made.params) !== JSON.stringify(show.params)) this.another = true;
    if (this.seen) this.settle();
    this.tell();
  }

  /** The hall came into sight, or went out of it: hidden, behind another tab, or closed. Out of sight a shift that played is paused. */
  see(seen: boolean): void {
    if (seen === this.seen) return;
    this.seen = seen;
    if (seen) {
      this.look();
      this.settle();
      this.tell();
    } else if (this.player?.playing()) this.player.play(false);
  }

  /** While several steps are measured one after the other, nothing is made of any: one new shift begins after the last. */
  hold(on: boolean): void {
    this.held = on;
    if (!on) this.look();
  }

  /** Puts what is on show into the player, and works out the last shift, each where it is another. */
  private settle(): void {
    const { shows } = this;
    if (!shows) return;
    const { file, roles } = shows.now;
    if (this.another) {
      this.another = false;
      const model = hallModel(file, roles, shows.made.lit, shows.made.results);
      this.model = model;
      const params = fitted(model, shows.made.params);
      if (this.player) this.player.begin(params, shows.made.seed);
      else this.begun(params, shows.made.seed);
      this.ends(params, shows.made.seed);
    }
    const { last } = shows;
    if (last && this.last && JSON.stringify(last) === JSON.stringify(this.last.made)) return;
    this.last = null;
    if (!last) return;
    const model = hallModel(file, roles, last.lit, last.results);
    this.last = { made: last, model, ended: endOf(model, fitted(model, last.params), last.seed) };
    this.finished += 1;
  }

  /** Works the shift on show out to its end, beside the one that is played: once for each change of what it is made of. */
  private ends(params: SimParams, seed: number): void {
    this.ended = endOf(this.model!, params, seed);
    this.endings += 1;
  }

  /** The one player there is: its model is whichever is on show. */
  private begun(params: SimParams, seed: number): void {
    const its = () => this.model!;
    const model: SimModel<Shift> = {
      get meta() {
        return its().meta;
      },
      init: (set, from) => its().init(set, from),
      step: (state) => {
        this.steps += 1;
        return its().step(state);
      },
      measures: (state) => its().measures(state),
    };
    const player = new HallPlayer(this.on.app as MoonGlass, model, params, seed, SHIFT, PER_SECOND, SPEEDS);
    // The seed and what is set by hand are the person's: they are the next shift's too.
    player.listen(() => {
      const { shows } = this;
      const { params: set, seed: from } = player.run;
      if (!shows || this.another || (shows.made.seed === from && JSON.stringify(fitted(this.model!, shows.made.params)) === JSON.stringify(set))) return;
      shows.made = { ...shows.made, params: set, seed: from };
      const kept = shiftsIn(this.on.kept.read(LAST));
      if (kept && !this.waits) this.keep({ ...kept, shift: { ...kept.shift, params: set, seed: from } });
      this.was = this.on.kept.read(LAST);
      this.ends(set, from);
      this.tell();
    });
    this.player = player;
  }

  private keep(all: Kept): void {
    this.on.kept.write(LAST, JSON.stringify(all));
  }
}
