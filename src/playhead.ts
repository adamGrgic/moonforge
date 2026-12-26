// Where in a run we are: on and back a step, played at a pace, sought. What is run, a processor's steps or an engine's, is the
// caller's; this says only how many there are and which one is looked at.

import type { TransportModel } from '../../moonglass/src/core/transport.ts';

export class Playhead {
  at = 0;
  /** Steps a second while it plays. */
  private pace = 2;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly count: () => number;
  private readonly moved: (sought: boolean) => void;
  private readonly hears: TransportModel['listen'];

  /** `moved` is told each change, and whether it is another step that is looked at. */
  constructor(count: () => number, moved: (sought: boolean) => void, hears: TransportModel['listen']) {
    this.count = count;
    this.moved = moved;
    this.hears = hears;
  }

  seek(at: number): void {
    this.at = Math.max(0, Math.min(this.count(), Math.round(at)));
    this.moved(true);
  }

  pause(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private tick = (): void => {
    this.timer = this.at + 1 < this.count() ? setTimeout(this.tick, 1000 / this.pace) : null;
    this.seek(this.at + 1);
  };

  readonly transport: TransportModel = {
    playing: () => this.timer !== null,
    play: (on) => {
      this.pause();
      if (on && this.count()) {
        if (this.at >= this.count()) this.at = 0;
        this.timer = setTimeout(this.tick, 1000 / this.pace);
      }
      this.moved(false);
    },
    step: () => {
      this.pause();
      this.seek(this.at + 1);
    },
    back: () => {
      this.pause();
      this.seek(this.at - 1);
    },
    speeds: [1, 4, 16],
    speed: () => this.pace / 2,
    setSpeed: (speed) => {
      this.pace = speed * 2;
      this.moved(false);
    },
    timeline: {
      from: () => 0,
      to: () => this.count(),
      at: () => this.at,
      step: 1,
      label: (at) => `Step ${Math.round(at)} of ${this.count()}`,
      seek: (at) => {
        this.pause();
        this.seek(at);
      },
    },
    listen: (heard) => this.hears(heard),
  };
}

/** One model over whichever run is worked on now, for what has to be given one: the commands and their keys. */
export function whichever(now: () => TransportModel): TransportModel {
  const line = () => now().timeline!;
  return {
    playing: () => now().playing(),
    play: (on) => now().play(on),
    step: () => now().step(),
    back: () => now().back!(),
    speeds: now().speeds,
    speed: () => now().speed(),
    setSpeed: (speed) => now().setSpeed(speed),
    timeline: { from: () => line().from(), to: () => line().to(), at: () => line().at(), step: 1, label: (at) => line().label!(at), seek: (at, done) => line().seek(at, done) },
    listen: (heard) => now().listen(heard),
  };
}

/** What a run that is worked out again as it is written is now: what it began from, and how many steps it has. */
export interface Changing {
  source: string;
  steps: number;
}

/** A playhead over a run that is worked out again as it is written. Before anyone steps it is at no step, and it is again once what
 *  was stepped through is another: what is seen then is the whole run. */
export class Stepping {
  private of: string | null = null;
  private readonly play: Playhead;
  private readonly run: () => Changing | null;
  readonly transport: TransportModel;

  constructor(run: () => Changing | null, told: () => void, hears: TransportModel['listen']) {
    this.run = run;
    this.play = new Playhead(() => this.run()?.steps ?? 0, (sought) => (this.moved(sought), told()), hears);
    const { play, step, back, timeline } = this.play.transport;
    const fresh = <A extends unknown[]>(does: (...said: A) => void) => (...said: A) => (this.fresh(), does(...said));
    this.transport = {
      ...this.play.transport,
      play: fresh(play),
      step: fresh(step),
      back: fresh(back!),
      timeline: { ...timeline!, at: () => this.at ?? 0, seek: fresh(timeline!.seek) },
    };
  }

  /** The step looked at; null where nobody has stepped through the run as it is now. */
  get at(): number | null {
    const now = this.run();
    return now && this.of === now.source ? Math.min(this.play.at, now.steps) : null;
  }

  /** Lets go of a run that is another now, so that what is pressed next begins at its start. */
  private fresh(): boolean {
    if (this.of === null || this.of === this.run()?.source) return false;
    this.play.pause();
    this.play.at = 0;
    this.of = null;
    return true;
  }

  /** A step that was still to come of a run that is another now changes nothing; any other is the run looked at step by step. */
  private moved(sought: boolean): void {
    if (this.fresh()) return;
    if (this.of === null && (sought || this.play.transport.playing())) this.of = this.run()?.source ?? null;
  }
}

/** The playheads of a lesson's pieces, each held by its cell's key (cells.ts) and never by its number: where one stands it stays,
 *  whatever is put in above it, while what it runs is the same. */
export class Steppings {
  private readonly all = new Map<string, Stepping>();
  private readonly run: (cell: string) => Changing | null;
  private readonly told: () => void;
  private readonly hears: TransportModel['listen'];

  constructor(run: (cell: string) => Changing | null, told: () => void, hears: TransportModel['listen']) {
    this.run = run;
    this.told = told;
    this.hears = hears;
  }

  of(cell: string): Stepping {
    let one = this.all.get(cell);
    if (!one) this.all.set(cell, (one = new Stepping(() => this.run(cell), this.told, this.hears)));
    return one;
  }
  /** Whether a run is one of these. */
  owns = (run: unknown): boolean => [...this.all.values()].some((one) => one.transport === run);
}
