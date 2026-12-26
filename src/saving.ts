// What is not saved yet of what a window wrote. It is sent until it is answered: again after a second, then after longer waits, and at
// once when there is an answer again. What will not be taken is not sent again as it is, and is said once. Both ways of saving, a text
// (shared.ts) and all else (ask/link.ts), go by this one, so that a window has one wait and says one line (notices.ts). Pure but for
// its timers.

/** How long until what was not answered is sent again, in thousandths of a second: this at first, twice as long each time, and at most that. */
export const FIRST_WAIT = 1000;
export const MOST_WAIT = 30_000;
/** How long something may be on its way before the page says that it is not saved. */
export const SAID_AFTER = 5000;

/** What was written will not be taken as it is, however often it is sent: why, in a sentence. Anything else that goes wrong is no answer. */
export class NotTaken extends Error {}

export interface SavingHeard {
  /** Whether something has not been saved for a while: true as it is first so, and false once all is saved. */
  late: (is: boolean) => void;
  /** What is kept under this name will not be taken, and why; null once it was taken after all, as something else was written there. */
  untaken: (key: string, why: string | null) => void;
}

export class Saving {
  private readonly all: () => void;
  /** What is on its way, by name, each with what says that it takes long. */
  private readonly going = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly untaken = new Set<string>();
  private readonly heard = new Set<SavingHeard>();
  private late = false;
  private wait = FIRST_WAIT;
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** `all` sends all there is to be sent. */
  constructor(all: () => void) {
    this.all = all;
  }

  listen = (one: SavingHeard): (() => void) => {
    this.heard.add(one);
    if (this.late) one.late(true);
    return () => void this.heard.delete(one);
  };

  /** Something was written under this name, and is to be sent. */
  begun(key: string): void {
    if (!this.going.has(key)) this.going.set(key, setTimeout(() => this.turn(true), SAID_AFTER));
  }
  /** What was sent of it was taken; `more` where something else was written there meanwhile. */
  taken(key: string, more: boolean): void {
    this.wait = FIRST_WAIT;
    if (more) this.over(key, true);
    else this.none(key);
  }
  /** Nothing of it is to be sent: it is as it is kept. */
  none(key: string): void {
    this.over(key, false);
    if (this.untaken.delete(key)) for (const one of this.heard) one.untaken(key, null);
  }
  /** What was sent of it will never be taken. It is said once for a name, however often what is written there is refused. */
  refused(key: string, why: string, more: boolean): void {
    this.wait = FIRST_WAIT;
    this.over(key, more);
    if (more || this.untaken.has(key)) return;
    this.untaken.add(key);
    for (const one of this.heard) one.untaken(key, why);
  }
  /** Nothing answered: all is sent again after a while. A change that is sent meanwhile, and is not answered either, makes no wait longer. */
  unanswered(): void {
    if (this.timer !== undefined) return;
    this.timer = setTimeout(() => {
      this.timer = undefined;
      this.wait = Math.min(this.wait * 2, MOST_WAIT);
      this.all();
    }, this.wait);
  }
  /** There is an answer again: all is sent at once. */
  now(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.wait = FIRST_WAIT;
    this.all();
  }

  private over(key: string, more: boolean): void {
    clearTimeout(this.going.get(key));
    this.going.delete(key);
    if (more) return this.begun(key);
    if (this.going.size) return;
    clearTimeout(this.timer);
    this.timer = undefined;
    this.turn(false);
  }
  private turn(late: boolean): void {
    if (late === this.late) return;
    this.late = late;
    for (const one of this.heard) one.late(late);
  }
}
