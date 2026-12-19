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
