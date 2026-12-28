// An agent beside the person in an app: it is asked in a channel, reads what the person is looking at, and may do in the app
// what the app offers. Mythwright runs it and keeps what is said; this holds the one to the other, for any app.
//
// What it sees is a file in the project, `screen.md`, which the app writes as it changes: the agent works in that folder, so it
// looks by reading it. What it does is an event of the app's own topic, which it alone may say; the app does it or says why
// not, in that same file. All of it goes through the app's own server: the page never hears of what runs the agent. What it makes comes with its answer: code in a block, a page attached.

import type { DoingStep } from '../../../moonglass/src/core/doing.ts';
import type { Message, MessageSource } from '../../../moonglass/src/core/messages.ts';
import type { Stands } from '../../../moonglass/src/core/stands.ts';
import { STANDS_IN } from '../lessons.ts';
import type { Door } from './connecting.ts';
import { call, follow, PAGE, PANEL, Refused } from './link.ts';
import type { Arrived, Heard, Said } from './link.ts';
import type { How } from './standing.ts';
import { howOf, TAKEN_UP_WITHIN, UNREACHED } from './standing.ts';

/** Something the agent may do in the app. */
export interface Act {
  name: string;
  /** What it takes, as it is written after the name: `to=9`. */
  takes: string;
  says: string;
  /** It shows something on the person's screen, so it is done only in the project that is before them. */
  shows?: boolean;
  /** Does it in `here`, the project whose screen the agent was last shown: nothing, a sentence where it cannot be done, what it did
   *  that the agent did not ask for, or what the person is asked, with what came of it once they answer. */
  run: (given: Readonly<Record<string, unknown>>, here: Here) => Outcome;
}
/** Done, with something to say of it: a name put into the app's convention, say. */
export interface Done {
  done: string;
}
/** Put to the person first: what they are asked, and what came of it once they answered. */
export interface Asked {
  asked: string;
  then: Promise<string | void | Done>;
}
export type Outcome = string | void | Done | Asked;
/** The project an act is done in, and whether it is the one before the person now. */
export interface Here {
  project: string;
  open: boolean;
}

const saidOf = (name: string, came: string | void | Done): string =>
  typeof came === 'object' ? `Done: ${name}. ${came.done}` : came ? `Not done: ${came}` : `Done: ${name}.`;
const isAsked = (came: Outcome): came is Asked => typeof came === 'object' && 'asked' in came;

/** Does what the agent asked in the project it was last shown, and says what came of it in a line; where the person is asked first,
 *  what they answered follows in `later`. One that shows something is done only where they are. */
export function doAct(acts: readonly Act[], given: Readonly<Record<string, unknown>>, here: Here): { said: string; later?: Promise<string> } {
  const name = String(given.act);
  const act = acts.find((one) => one.name === given.act);
  if (!act) return { said: `Not done: There is nothing here called ${name}. There are ${acts.map((one) => one.name).join(', ')}.` };
  if (act.shows && !here.open) return { said: `Not done: They have gone on to another project since, and ${name} is done only in the one before them. Say it in words instead.` };
  let came: Outcome;
  try {
    came = act.run(given, here);
  } catch (error) {
    return { said: `Not done: ${(error as Error).message}` };
  }
  if (!isAsked(came)) return { said: saidOf(name, came) };
  return { said: `Asked: ${came.asked}`, later: came.then.then((answer) => saidOf(name, answer), (error: Error) => `Not done: ${error.message}`) };
}

export interface AskedApp {
  /** Its id, as its server was started with it. */
  id: string;
  /** The part of a project that is open: each has a conversation of its own. */
  project: () => string;
  /** Who the agent is here and how it is to help, in the app's words. */
  role: string;
  /** What the person sees now, in Markdown. */
  screen: () => string;
  /** Called when that may have changed. */
  listen: (changed: () => void) => () => void;
  acts: readonly Act[];
  /** Whether the person has the conversation before them: an answer that comes meanwhile is no news. */
  seen?: () => boolean;
  /** Told that something is said in the conversation of a part, by its id. */
  talks?: (project: string) => void;
  /** Told an answer that came while they looked elsewhere. */
  onAnswer?: (text: string) => void;
  /** What else it may make here, as lines of their own. */
  makes?: string;
  /** Whether the person asked for what changes their work to be put to them first; else it is done at once, and can be undone. */
  asks?: () => boolean;
  /** Whether the person is in this window, and not in another or elsewhere: as the browser says it, where the app does not. */
  inFront?: () => boolean;
}

// However many windows hear an act, in one browser or in several, one does it (decision 0044). Each asks the server for it, which gives it
// to the first that asks. The one the act is for asks at once; the others wait, in thousandths of a second, and then ask for what may have
// been left by one that is gone. A panel in a window of its own asks after any whole window has.
export const OTHERS_WAIT = 2000;
export const PANEL_WAITS = 5000;
/** The same for a panel where the server knows of no whole window. */
export const PANEL_WAITS_ALONE = 500;
/** How long a window leaves the agent's screen to the one that does an act, so that what came of it is read there. */
export const LEFT_FOR = 10_000;
/** How often a window asks for an act where the server does not answer, a second apart. */
const MOST_ASKED = 10;

/** A window of the app: its page, and whether it is one panel alone. */
export interface OneWindow {
  page: string;
  isPanel: boolean;
}
const after = (ms: number) => new Promise<void>((then) => setTimeout(then, ms));

export interface Program {
  name: string;
  title: string;
  here: boolean;
  installed: boolean;
  /** Whether it started signed in when it was last asked: null where that is not known, as for one that cannot be asked without work. */
  ready?: boolean | null;
  /** Where it is there and not signed in, how to sign it in. */
  says?: string;
}

/** What Run one for me offers: those here that may be started, and those here that are not signed in, each with how to sign in. */
export function runnable(programs: Program[]): { ready: Program[]; signedOut: Program[] } {
  const here = programs.filter((one) => one.here);
  return { ready: here.filter((one) => one.ready !== false), signedOut: here.filter((one) => one.ready === false) };
}

export interface Made {
  id: string;
  name: string;
  /** A lesson, and not a page to open. */
  lesson: boolean;
}

/** Who answers: what it runs on, whether the person brought it themselves, and whether it is there now. */
export interface On {
  program: string;
  own: boolean;
  /** It listens, is at work somewhere, or has not been heard of for a while; and when it was last heard of. */
  state: 'listening' | 'working' | 'away';
  sign?: number | null;
  /** For one of their own: the words that wake it once it has stopped listening. */
  wake?: string;
  /** The model it said it runs on, and those it said it offers; none where it said nothing, as none is ever guessed. */
  model?: string;
  /** The id chosen for its slot, and the one its program last said it ran on. */
  chosen?: string;
  reported?: string;
  models?: { id: string; name: string; note?: string; default?: boolean }[];
  /** The id of the one its program's own default stands for, as the server worked it out. */
  default_is?: string;
}

/** What brings in an agent of the person's own: lines for one that runs commands; for an app that cannot, three things. */
export interface Invitation {
  lines: string;
  app: { join: string; config: string; say: string };
}

/** What went wrong: its number, and what there is to know of it behind that. */
export interface Trouble {
  code: number | null;
  says: string;
}
const troubled = (error: unknown): Trouble => ({ code: error instanceof Refused ? error.code : null, says: (error as Error).message });

/** It in a few words: whose it is, as its number says, and that number. */
export const inShort = ({ code, says }: Trouble): string =>
  code === null ? says : code < 3000 ? `Service disconnected: error ${code}` : code === 3002 ? `No answer from the agent: error ${code}` : `Refused: error ${code}`;

/** All a chat shows, as the server gives it. */
interface Looked {
  on: On | null;
  programs: Program[];
  messages: Said[];
  room: string;
}

export type Standing = 'opening' | 'none' | 'out' | 'alone' | 'ready';

/** What the agent is told of the app: the same for every app, but for its role and its acts. One of the person's own works in a
 *  folder of its own, so it looks and acts by whole commands. */
export function told(app: AskedApp, own: boolean): string {
  const mw = own ? 'mw --as my-agent' : 'mw';
  return `${app.role}

HOW YOU SEE
${own ? `${mw} file read ${app.id} screen.md says` : 'The file screen.md in your working directory says'} what the person is looking at right now. Read it before every answer, since it
changes as they work. Never ask them to describe or paste what it already says.

WHAT ONLY STANDS IN
${STANDS_IN}

WHAT YOU MAY DO IN THE APP
You may do in the app whatever the person can: make, write, rename, move and delete workspaces, projects, parts, folders, lessons
and files, and run, play and show what is in them. Nothing in it is closed to you. Each is one command, done in front of them, so
do it only where it helps what they asked, and say that you did.
${app.acts.map((one) => `  ${mw} emit ${app.id}.act act=${one.name}${one.takes ? ` ${one.takes}` : ''}\n      ${one.says}`).join('\n')}
A value with lines or quotes in it, such as code or a lesson, goes as JSON after --data, in single quotes:
  ${mw} emit ${app.id}.act --data '{"act":"write","id":"loop","code":"li t0, 3\\nret"}'
Read screen.md again after it: it says where the app is now, or why it was not done. Each is done in the project that screen.md
was of when you read it, also once they have gone on to another; one that only shows something is done where they are, or not at all.
${app.asks?.() ? `They asked for what changes their work to be put to them first: a change you write is shown to them, and goes in when
they press; deleting, renaming, moving and putting a file back as it came are asked first. screen.md says what they answered, under
"The last thing you did here".` : `What you do is done at once, and they can undo it: no act waits for them to press. screen.md says what came of it, under
"The last thing you did here".`}
Your key to the app's Mythwright reads this project's files there, screen.md and these words, and speaks in its channel. All you
change in the app itself, you change by these acts.

A LONG TASK
Whatever takes you more than half a minute, say it as you begin, and again at each new part of it, in a few words:
  ${mw} emit ${app.id}.act act=doing says="drawing the three lanes"
They see it at once, with how long it has gone on. Until then they see only that you are working. Your answer ends it.

WHAT YOU MAY MAKE
- Code: put it in a fenced block with its language, whole and ready to run. The person gets a button that puts it in the editor.
  Never change their code in any other way.
- A simulation of anything that steps (a process, an algorithm, physics, a queue): write it to the contract, as one .html file whose only
  script calls simContract, and attach it to a message (${mw} post <channel> "words" --attach file.html, the channel that screen.md
  names). It opens beside their work, played by the kit's player: play, pause, a step on and back, the seed, start again, speed, its
  parameters and its measures charted are all its own, so draw none of them. The model is plain values and pure: no clock, no
  Math.random (const [r, random] = drawn(s.random): a number from 0 to 1, and the next to keep in the state), and step makes a new state:
    <script>
    simContract({
      model: {
        meta: { params: [{ name: 'gravity', kind: 'number', default: 9.8, range: [1, 20] }], measures: [{ name: 'height', unit: 'm' }] },
        init: (params, seed) => ({ g: params.gravity, y: 10, v: 0, random: seed }),
        step: (s) => { const v = s.v - s.g / 30, y = s.y + v / 30; return y < 0 ? { ...s, y: 0, v: -v * 0.8 } : { ...s, y, v }; },
        measures: (s) => ({ height: s.y }),
      },
      stage: { kind: '2d', draw(c, s, view) { c.fillStyle = view.look.accent; c.beginPath(); c.arc(view.width / 2, view.height * (1 - s.y / 12), 12, 0, 7); c.fill(); } },
    }, { steps: 600, rate: 30 });
    </script>
  A param's kind is number (range [least, most] or [least, most, by]), choice (options) or flag; measures are numbers. draw reads
  the state and changes nothing, on a canvas the size of the stage (view.width, view.height); view.look has ground, ink, dim,
  accent and inks, the look's colours. The second argument may set title, params, seed, at, steps (its length, 400) and rate
  (steps a second, 20).
  Where it breaks the contract it does not play: screen.md says why, in a sentence.
- A picture, or something that does not go step by step: write one .html file that needs nothing else, and attach it the same way.
  Make it dark, with no title of its own, and with something to press or drag.
  Make it one canvas that fills its window, however wide or tall that is, in a narrow panel and on the whole screen, and lay all else over
  it as in a game: scores and what is happening small in the top corners, and no words to read before it can be played. Nothing scrolls,
  nothing has a widest width or a frame round it. Draw at that size and at devicePixelRatio, and again as either changes. Keep what
  matters clear of the bottom 60 pixels in the middle, where what plays it lies.
  Moonforge plays it: under it stand play, pause, one step, speed and start again, and they hold requestAnimationFrame, timers and the
  clock, so give it no such buttons of its own. It cannot step back. What somebody may want to change in it, or do in it, name, and they get a slider, a switch, a choice or a button:
    const set = simControls([{ name: 'heroes', kind: 'number', default: 5, range: [1, 20, 1] }, { name: 'towers', kind: 'flag', default: true },
      { name: 'map', kind: 'choice', options: ['lanes', 'open'], default: 'lanes' }, { name: 'Pulse', kind: 'press' }], (name, value) => { /* pressed, or what is built once is built anew */ });
  It is there before the page's first script. Read set.heroes and the others each time, as it runs: they change under it.${app.makes ? `\n${app.makes}` : ''}

HOW YOU ANSWER
${own ? `In the app, where they read: ${mw} post <channel> "your answer", the channel that screen.md names. ` : ''}Short and plain, for somebody learning: what it is, then why, then one thing to try. Use a word only after you have
said what it means. ${own ? 'Say nothing of how you found out.' : 'Your last message is what they read, so do not tell what you did to find out.'}`;
}

export class Helper {
  standing: Standing = 'opening';
  programs: Program[] = [];
  on: On | null = null;
  /** What went wrong last, said where the person asked for it. */
  trouble: Trouble | null = null;
  busy = false;
  /** The program that was pressed to answer in place of the one that does, until it is ready or could not be: it is the one shown. */
  coming: Program | null = null;
  steps: DoingStep[] = [];
  /** Since when it has been at what was asked last; null while nothing is asked of it. */
  began: number | null = null;
  /** Answers that came while the person looked elsewhere. */
  unread = 0;
  private due: ReturnType<typeof setTimeout> | undefined;
  private said: Message[] = [];
  private made = new Map<string, Made[]>();
  /** What came of the last act, said in the screen. */
  private outcome = '';
  /** The channel of the project that is open, which the agent is told of. */
  private room = 'ask';
  private written = '';
  private writing: Promise<unknown> = Promise.resolve();
  private later: ReturnType<typeof setTimeout> | undefined;
  /** Whether its screen is shown to the agent in place of another window's: as it opens, as it is asked in, and as it did an act. Else
   *  only the one the person is in takes another's place. */
  private takesOver = true;
  /** Until when it leaves the screen to the window that does an act. */
  private leaves = 0;
  /** The acts it heard, each asked for in its turn. */
  private turns: Promise<unknown> = Promise.resolve();
  private here: Arrived['how'] = 'none';
  private begun = false;
  /** Whether what went wrong is that it was not reached. */
  private lost = false;
  /** Settled once the switch that goes on is over: what is said meanwhile goes to whoever answers then. */
  private switching: Promise<unknown> = Promise.resolve();
  /** The looks taken, each numbered as it is asked for, and the last that is shown: one asked before it is older, and is let go. */
  private looks = 0;
  private shown = 0;
  private readonly heard = new Set<() => void>();
  readonly app: AskedApp;
  private readonly window: OneWindow;

  constructor(app: AskedApp, window: OneWindow = { page: PAGE, isPanel: PANEL }) {
    this.app = app;
    this.window = window;
  }

  listen = (heard: () => void): (() => void) => {
    this.heard.add(heard);
    return () => this.heard.delete(heard);
  };

  private tell(): void {
    for (const one of this.heard) one();
  }

  /** Its messages, as the kit's list takes them. */
  readonly source: MessageSource = {
    messages: () => this.said,
    listen: this.listen,
    // Said, so that a conversation with nothing in it yet is shown empty, and not as read forever.
    stands: () => this.reading,
    again: () => void this.read().catch(() => {}),
  };
  /** Whether what was said in the open part is being read, is here, or could not be read. */
  private reading: Stands = 'reading';
  madeIn = (message: string): readonly Made[] => this.made.get(message) ?? [];

  /** What the agent reads, whole: the app's own words, and what came of the last thing it asked for. */
  screen = (): string => `${this.app.screen().trim()}\n\nYou talk with them in the channel \`${this.room}\`.\n${this.outcome ? `\n## The last thing you did here\n\n${this.outcome}\n` : ''}`;

  /** Where the page stands. An agent that was here before is gone on with; else nothing is started until somebody asks. */
  arrived({ how, agent }: Arrived): void {
    this.here = how;
    if (how !== 'in') this.stand(how);
    else if (agent) this.open();
  }

  /** Another project is open: what was said in it, in place of what was there. */
  entered(): void {
    this.said = [];
    this.made.clear();
    [this.steps, this.began] = [[], null];
    this.unread = 0;
    this.outcome = '';
    this.written = '';
    this.reading = 'reading';
    this.tell();
    if (this.begun) void this.read().catch(() => {});
  }

  private at = (path: string): string => `/ask${path}?in=${this.app.project()}`;

  /** Begins, the first time somebody looks at the chat. */
  open = (): void => {
    if (this.here !== 'in' || this.begun) return;
    this.begun = true;
    void this.read().then(
      () => {
        follow(this.hear, () => void this.read().catch(() => {}));
        this.app.listen(() => this.look());
        // Its screen may have waited behind that of a window the person has left.
        globalThis.addEventListener?.('focus', () => this.look());
      },
      () => (this.begun = false),
    );
  };

  /** Reads what is there: who answers, the programs there are, and what was said. */
  private async read(): Promise<void> {
    const project = this.app.project();
    const look = ++this.looks;
    try {
      this.show(await call<Looked>('GET', this.at('')), project, look);
    } catch (error) {
      [this.lost, this.trouble] = [true, troubled(error)];
      if (project === this.app.project()) this.reading = { failed: troubled(error).says };
      this.stand(this.on ? 'ready' : 'alone');
      throw error;
    }
  }

  private show({ on, programs, messages, room }: Looked, project: string, look: number): void {
    // Gone on to another while this was asked: that one's is on its way. Or a later look than this is shown already.
    if (project !== this.app.project() || look < this.shown) return;
    this.shown = look;
    this.room = room;
    // What was said of not reaching it is over, now that it is reached.
    if (this.lost) [this.lost, this.trouble] = [false, null];
    this.on = on;
    this.programs = programs;
    this.said = [];
    for (const one of messages) this.add(one);
    const last = this.said.at(-1);
    if (on?.own) this.began = last?.author === 'you' ? last.at : null;
    this.reading = 'here';
    this.stand(on ? 'ready' : 'alone');
    this.look();
  }

  /** The name of the one that answers, or of the one on its way: its program's title, as the programs' list says it; none with nobody. */
  get title(): string {
    return this.coming?.title ?? (this.on ? (this.programs.find((one) => one.name === this.on?.program)?.title ?? this.on.program) : '');
  }

  /** How it stands with what was asked last. One that is started for the person says itself what it is at. */
  get how(): How {
    if (!this.on) return 'stopped';
    // Nothing is asked yet of the one on its way.
    if (this.coming) return 'listening';
    const last = this.said.at(-1);
    const asked = last?.author === 'you' ? last.at : null;
    if (!this.on.own) return this.began !== null ? 'working' : 'listening';
    return howOf({ state: this.on.state, sign: this.on.sign ?? null, asked, doing: this.steps.length > 0 }, Date.now());
  }
  /** The person has looked: nothing is news any more. */
  noticed(): void {
    if (!this.unread) return;
    this.unread = 0;
    this.tell();
  }
  /** Something was heard of one of their own just now. */
  private sign(): void {
    if (this.on?.own) this.on = { ...this.on, state: this.on.state === 'away' ? 'working' : this.on.state, sign: Date.now() };
  }
  /** Looks once more when a question has lain long enough for it to be said. */
  private lookLater(): void {
    clearTimeout(this.due);
    this.due = setTimeout(() => void this.read().catch(() => {}), TAKEN_UP_WITHIN + 500);
  }

  /** Asks each program here again whether it is signed in, because the person pressed it. */
  check = (): Promise<unknown> =>
    this.pressed(async () => {
      await call('POST', this.at('/check'));
      await this.read();
    });

  /** Reaches for it again, because the person pressed it. */
  again = (): Promise<unknown> => this.pressed(() => this.read());

  private stand(now: Standing): void {
    this.standing = now;
    this.tell();
  }

  /** Does something the person pressed, one at a time, and says what went wrong where it does. */
  private async pressed<T>(work: () => Promise<T>): Promise<T | null> {
    if (this.busy) return null;
    this.busy = true;
    this.trouble = null;
    this.tell();
    try {
      return await work();
    } catch (error) {
      this.trouble = troubled(error);
      return null;
    } finally {
      this.busy = false;
      this.tell();
    }
  }

  /** Has a program here answer from now on, in place of whichever does, and shows what the server then says. */
  private async bring(program: string): Promise<void> {
    const project = this.app.project();
    const looked = await call<Looked>('POST', this.at('/connect'), { program, told: told(this.app, false) });
    [this.steps, this.began, this.written, this.takesOver, this.trouble] = [[], null, '', true, null];
    // Whatever was asked for until now may say who answered before.
    if (project === this.app.project()) this.show(looked, project, ++this.looks);
    else await this.read();
  }

  /** An agent on one of the programs here, started because the person pressed it. */
  connect = (program: string): Promise<unknown> => this.pressed(() => this.bring(program));

  /** Another program in place of the one that answers. It is the one shown from the press on, as on its way; where it cannot be had,
   *  the one that answers is shown again, with why. What was said stays. */
  private async replaceBy(program: string): Promise<void> {
    this.coming = this.programs.find((one) => one.name === program) ?? { name: program, title: program, here: true, installed: true };
    const { title } = this.coming;
    this.tell();
    const work = this.bring(program);
    this.switching = work.catch(() => {});
    try {
      await work;
    } catch (error) {
      await this.read().catch(() => {});
      this.coming = null;
      // With no server to say it, that is what is wrong, and it is asked for again.
      if (troubled(error).code === UNREACHED) throw error;
      throw new Error(`${title} is not connected${this.on ? `, and ${this.title} still answers here` : ''}. ${troubled(error).says}`);
    } finally {
      this.coming = null;
    }
  }

  switchTo = (program: string): Promise<unknown> => this.pressed(() => this.replaceBy(program));

  /** The person has opened the list of agents to switch to: those not asked yet whether they are signed in are asked now, so that the
   *  one they choose is sooner ready. What comes of it is the server's to keep. */
  ahead = (): void => {
    if (!this.coming && this.on) void call('POST', '/ask/ahead').catch(() => {});
  };

  /** The model the agent started for the person runs on from its next question: by its id, or `default`, its program's own choice. */
  chooseModel = (model: string): Promise<unknown> =>
    this.pressed(async () => {
      await call('POST', '/ask/model', { model });
      await this.read();
    });

  /** What brings in one of the person's own. */
  invite = (): Promise<Invitation | null> => this.pressed(() => call<Invitation>('POST', this.at('/invite'), told(this.app, true)));

  /** Whether all the agent is shown is laid out under the chat, for checking what it is told. */
  showing = false;
  showScreen = (on: boolean): void => {
    this.showing = on;
    this.tell();
  };

  /** The address and secret an app over MCP connects with, the same until Disconnect: it is let in as it connects. */
  door = (): Promise<Door | null> => this.pressed(() => call<Door>('POST', this.at('/door'), told(this.app, true)));

  /** The program here that one of the person's own says it is, where it can be started for them instead. */
  get instead(): Program | null {
    const own = this.on?.own ? this.on.program.toLowerCase() : '';
    const first = (one: string) => one.toLowerCase().split(/\W+/)[0]!;
    return (own && this.programs.find((one) => one.here && (own.includes(first(one.title)) || own.includes(first(one.name))))) || null;
  }

  /** Starts that program for the person in place of their own, and asks it what nobody has answered. */
  takeOver = (): Promise<unknown> => {
    const { instead } = this;
    const last = this.said.at(-1);
    return this.pressed(async () => {
      if (!instead) return;
      await this.replaceBy(instead.name);
      if (last?.author !== 'you') return;
      const why = await this.send(last.text);
      if (typeof why === 'string') throw new Error(why);
    });
  };

  leave = (): Promise<unknown> =>
    this.pressed(async () => {
      await call('POST', '/ask/leave');
      this.steps = [];
      await this.read();
    });

  /** Says the person's words, once what they are looking at is written down. */
  send = async (text: string): Promise<boolean | string> => {
    try {
      await this.switching;
      clearTimeout(this.later);
      this.takesOver = true;
      await this.write();
      this.app.talks?.(this.app.project());
      await call('POST', this.at('/say'), text);
      this.steps = [];
      this.began = Date.now();
      if (this.on?.own) this.lookLater();
      this.tell();
      return true;
    } catch (error) {
      this.trouble = troubled(error);
      if (this.trouble.code !== null && this.trouble.code < 3000) this.lost = true;
      this.tell();
      // It stands over the box with its number: the words are kept, and nothing is said of it twice.
      return false;
    }
  };

  private look(): void {
    if (!this.on) return;
    clearTimeout(this.later);
    this.later = setTimeout(() => void this.write().catch(() => {}), Math.max(300, this.leaves - Date.now()));
  }

  /** Writes its screen where it changed, and also where it did not as it takes the place of another window's. */
  private write(): Promise<unknown> {
    const content = this.screen();
    if ((content === this.written && !this.takesOver) || !this.on) return this.writing;
    const takes = this.takesOver || (this.app.inFront?.() ?? globalThis.document?.hasFocus() ?? false);
    [this.written, this.takesOver] = [content, false];
    const to = this.at('/screen');
    // One after another, so that the last to be written is the last that stands.
    return (this.writing = this.writing
      .catch(() => {})
      .then(() => call<{ shown?: boolean }>('PUT', to, content, { ...this.isFrom, ...(takes ? {} : { 'x-yields': '1' }) }))
      .then((said) => {
        // Another window's was shown since this one's: it stands, and this one's is written once the person is here again.
        if (said.shown === false) this.written = '';
      })
      .catch((error) => {
        [this.written, this.takesOver] = ['', this.takesOver || takes];
        throw error;
      }));
  }

  /** Says which window asks. */
  private get isFrom(): Record<string, string> {
    return { 'x-page': this.window.page, ...(this.window.isPanel ? { 'x-panel': '1' } : {}) };
  }

  private add(one: Said): void {
    if (this.said.some((each) => each.id === one.id)) return;
    this.said = [...this.said, { id: one.id, author: one.agent ? one.name : 'you', at: one.at, text: one.text, name: one.agent ? one.name : 'You', ...(one.agent ? { kind: 'agent', faceKind: 'agent' as const } : {}) }];
    if (one.pages.length) this.made.set(one.id, one.pages.map(({ id, name, lesson = false }) => ({ id, lesson, name: name.replace(/\.(html?|md)$/i, '').replace(/[-_]+/g, ' ') })));
  }

  private hear = (one: Heard): void => {
    if (one.kind === 'again') return void this.read().catch(() => {});
    // An act is done in the project whose screen it was last shown, also where that is no longer the one open.
    if (one.kind === 'act' && one.given.act !== 'doing') {
      this.sign();
      const project = one.in || this.app.project();
      // A server that does not say which window has it done by each that hears it.
      if (one.id === undefined) this.act(one.given, project);
      else this.inTurn(one.id, one.page ?? '', () => this.act(one.given, project));
      return this.tell();
    }
    if (one.in && one.in !== this.app.project()) return;
    if (one.kind === 'message') {
      this.add({ ...one.message, at: one.message.at ?? Date.now() });
      if (one.message.agent) {
        if (this.on?.own) [this.steps, this.began] = [[], null];
        this.sign();
        if (this.app.seen?.() === false) {
          this.unread += 1;
          this.app.onAnswer?.(one.message.text);
        }
      }
    } else if (one.kind === 'act') {
      this.sign();
      this.doing(one.given);
    } else if (one.kind === 'asked') [this.steps, this.began] = [[], Date.now()];
    else if (one.kind === 'planned') this.steps = one.tasks.map(({ words, state }, at) => ({ id: `task-${at}`, text: words, state: state === 'pending' ? 'waiting' : state === 'done' ? 'done' : 'doing' }));
    else if (one.kind === 'doing') {
      // Its own list of tasks says more than what its program prints.
      if (!this.steps.some((each) => each.id.startsWith('task-'))) this.step(one.text);
    } else {
      [this.steps, this.began] = [[], null];
      this.trouble = one.ok ? null : { code: one.code ?? null, says: one.says ?? 'It could not answer.' };
    }
    this.tell();
  };

  /** A line of what it is doing, the last few kept. */
  private step(text: string): void {
    const line = text.split('\n').find((one) => one.trim())?.trim().slice(0, 140);
    if (!line) return;
    this.steps = [...this.steps.map((one) => ({ ...one, state: 'done' as const })), { id: `${Date.now()}-${this.steps.length}`, text: line, state: 'doing' as const, since: Date.now() }].slice(-8);
  }

  /** What it is at, said by itself: it changes nothing in the app, and with no words it is done. */
  private doing(data: Readonly<Record<string, unknown>>): void {
    const says = typeof data.says === 'string' ? data.says : '';
    if (says.trim()) this.step(says);
    else this.steps = [];
  }

  /** Asks for an act that is `page`'s to do, after those heard before it, and does it where it is given to this window. */
  private inTurn(id: string, page: string, does: () => void): void {
    const { isPanel, page: own } = this.window;
    const isFirst = !isPanel && (page === own || !page);
    const from = Date.now() + (isFirst ? 0 : !isPanel ? OTHERS_WAIT : page ? PANEL_WAITS : PANEL_WAITS_ALONE);
    if (!isFirst) this.standBack();
    this.turns = this.turns
      .then(async () => {
        const left = from - Date.now();
        if (left > 0) await after(left);
        if (await this.isGiven(id)) return does();
        // What this window did itself is not the last that was done.
        this.outcome = '';
        if (isFirst) this.standBack();
        this.tell();
      })
      .catch(() => {});
  }

  /** Whether the server gives an act to this window. An answer that was lost is asked for again, and is the same. */
  private async isGiven(id: string): Promise<boolean> {
    for (let asked = 1; ; asked += 1) {
      try {
        return (await call<{ yours: boolean }>('POST', '/ask/act', id, this.isFrom)).yours;
      } catch (error) {
        if (!(error instanceof Refused) || error.status !== 0 || asked === MOST_ASKED) return false;
      }
      await after(1000);
    }
  }

  /** Another window does an act: the agent reads there what came of it, and what changes here by it is shown later. */
  private standBack(): void {
    this.leaves = Date.now() + LEFT_FOR;
    this.look();
  }

  private act(data: Readonly<Record<string, unknown>>, project: string): void {
    const { said, later } = doAct(this.app.acts, data, { project, open: project === this.app.project() });
    this.told(project, said);
    void later?.then((words) => this.told(project, words));
  }
  /** What came of it, in the one screen the agent reads: of the project it was done in, where that is no longer the one open. */
  private told(project: string, words: string): void {
    this.outcome = project === this.app.project() ? words : `In the project you were shown before this one: ${words}`;
    [this.takesOver, this.leaves] = [true, 0];
    this.look();
    this.tell();
  }
  /** The person undid what it did, which it was told in the words `was`: where those are still what came of its last act, it reads `now` in
   *  their place. What was said in the conversation stays there. */
  undone(was: string, now: string): void {
    if (!this.outcome.includes(was)) return;
    this.outcome = now;
    this.look();
    this.tell();
  }
}

const FENCE = /^```([\w-]*)[^\n]*\n([\s\S]*?)^```\s*$/gm;
/** The blocks of code in a message, each with its language. */
export const blocksOf = (text: string): { lang: string; code: string }[] => [...text.matchAll(FENCE)].map((one) => ({ lang: one[1]!.toLowerCase(), code: one[2]!.replace(/\n$/, '') }));
