// What is to be said of an agent while somebody waits for it: that it is at work, that it has not taken the question up yet, or that
// nothing is heard of it. One that a person runs themselves cannot say it is busy; what is known is whether it listens, when it last
// asked for anything, and what was said last. Pure.

/** `picking`: it listens and has the question any moment. `working`: at it. `resting`: it has answered, and does not listen just now.
 *  `kept`: nobody took the question. `silent`: it took it, and nothing has been heard since. `stopped`: it has gone. */
export type How = 'listening' | 'picking' | 'working' | 'resting' | 'kept' | 'silent' | 'stopped';

export interface Known {
  state: 'listening' | 'working' | 'away';
  /** When anything was last heard of it. */
  sign: number | null;
  /** When the last question was asked, where nothing has answered it. */
  asked: number | null;
  /** Whether it has said what it is doing, and not that it is done. */
  doing: boolean;
}

/** How long a question may lie before it is said that nobody has taken it up. */
export const TAKEN_UP_WITHIN = 60_000;

/** How long one that took a question may say nothing before that is said: it is at work, and has no way to say so. */
export const SILENT_AFTER = 10 * 60_000;
/** How long one that has answered may take before it listens again. */
const RESTS = 60_000;

export function howOf({ state, sign, asked, doing }: Known, now: number): How {
  const quiet = sign === null ? Infinity : now - sign;
  // Away is said of it seconds after it took a question: all that is known by it is that it asks for nothing meanwhile.
  const about = state === 'working' || quiet < SILENT_AFTER;
  if (doing && about) return 'working';
  if (asked === null) return state === 'listening' ? 'listening' : state === 'working' || quiet < RESTS ? 'resting' : 'stopped';
  if (state === 'listening') return 'picking';
  // It let go of the line after the question came: it has it.
  if (sign !== null && sign >= asked) return about ? 'working' : 'silent';
  return now - asked < TAKEN_UP_WITHIN ? 'picking' : 'kept';
}

/** How long something has gone on, or how long ago it was, as somebody would say it. */
export function lasted(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}

/** How long the app's server may be away, as it starts again, before it is said in the error ink: until then the panel says it is
 *  reconnecting, and asks again by itself. */
export const BACK_WITHIN = 15_000;
/** How often it asks again while the server is away. */
export const ASK_AGAIN_EVERY = 2_000;

/** What is shown of the app's server not answering, `since` when it was first not reached: quiet while it may be starting again,
 *  then the error with its number. Any other trouble is said at once. */
export function awayShown(code: number | null, since: number, now: number): 'quiet' | 'loud' {
  return code === UNREACHED && now - since < BACK_WITHIN ? 'quiet' : 'loud';
}
/** The number of the app's server not answering (docs/errors.md). */
export const UNREACHED = 1001;
