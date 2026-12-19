// An agent beside the person in an app: it is asked in a channel, reads what the person is looking at, and may do in the app
// what the app offers. Mythwright runs it and keeps what is said; this holds the one to the other, for any app.
//
// What it sees is a file in the project, `screen.md`, which the app writes as it changes: the agent works in that folder, so it
// looks by reading it. What it does is an event of the app's own topic, which it alone may say; the app does it or says why
// not, in that same file. What it makes comes with its answer: code in a block, a page attached.

import type { DoingStep } from '../../../moonglass/src/core/doing.ts';
import type { Message, MessageSource } from '../../../moonglass/src/core/messages.ts';
import { arrive, call, follow } from './link.ts';
import type { Heard } from './link.ts';

/** Something the agent may do in the app. */
export interface Act {
  name: string;
  /** What it takes, as it is written after the name: `to=9`. */
  takes: string;
  says: string;
  /** Does it: nothing, or a sentence where it cannot be done. */
  run: (given: Readonly<Record<string, unknown>>) => string | void;
}

export interface AskedApp {
  /** Its project in Mythwright, its channel there, and the agent's name. */
  project: string;
  title: string;
  channel: string;
  agent: string;
  /** Who the agent is here and how it is to help, in the app's words. */
  role: string;
  /** What the person sees now, in Markdown. */
  screen: () => string;
  /** Called when that may have changed. */
  listen: (changed: () => void) => () => void;
  acts: readonly Act[];
}

export interface Program {
  name: string;
  title: string;
  here: boolean;
  installed: boolean;
}

export interface Made {
  id: string;
  name: string;
}

interface Said {
  id: string;
  author: string;
  author_name: string;
  body: string;
  created: number;
  attachments?: { id: string; name: string }[];
}

export type Standing = 'opening' | 'none' | 'out' | 'alone' | 'ready';

const topicOf = (app: AskedApp) => `${app.project}.act`;

/** What the agent is told of the app: the same for every app, but for its role and its acts. */
export function told(app: AskedApp): string {
  return `${app.role}

HOW YOU SEE
The file screen.md in your working directory says what the person is looking at right now. Read it before every answer, since it
changes as they work. Never ask them to describe or paste what it already says.

WHAT YOU MAY DO IN THE APP
Each is one command. It is done at once, in front of them, so do it only where it helps what they asked, and say that you did.
${app.acts.map((one) => `  mw emit ${topicOf(app)} act=${one.name}${one.takes ? ` ${one.takes}` : ''}\n      ${one.says}`).join('\n')}
Read screen.md again after it: it says where the app is now, or why it was not done.

WHAT YOU MAY MAKE
- Code: put it in a fenced block with its language, whole and ready to run. The person gets a button that puts it in the editor.
  Never change their code in any other way.
- A simulation or a picture: write one .html file that needs nothing else, and attach it to a message (mw post ${app.channel} "words"
  --attach file.html). It opens beside their work. Make it dark, with no title of its own, and with something to press or drag.

HOW YOU ANSWER
Short and plain, for somebody learning: what it is, then why, then one thing to try. Use a word only after you have said what it
means. Your last message is what they read, so do not tell what you did to find out.`;
}

export class Helper {
  standing: Standing = 'opening';
  programs: Program[] = [];
  /** The program it runs on, once there is one. */
  on: string | null = null;
  /** What went wrong last, said where the person asked for it. */
  trouble: string | null = null;
  busy = false;
  steps: DoingStep[] = [];
  private said: Message[] = [];
  private made = new Map<string, Made[]>();
  private me = '';
  private room = '';
  private outcome = '';
  private written = '';
  private writing: Promise<unknown> = Promise.resolve();
  private later: ReturnType<typeof setTimeout> | undefined;
  private readonly heard = new Set<() => void>();
  readonly app: AskedApp;

  constructor(app: AskedApp) {
    this.app = app;
  }

  listen = (heard: () => void): (() => void) => {
    this.heard.add(heard);
    return () => this.heard.delete(heard);
  };

  private tell(): void {
    for (const one of this.heard) one();
  }

  /** Its messages, as the kit's list takes them. */
  readonly source: MessageSource = { messages: () => this.said, listen: this.listen };
  madeIn = (message: string): readonly Made[] => this.made.get(message) ?? [];
  get mine(): string {
    return this.me;
  }

  /** What the agent reads, whole: the app's own words, and what came of the last thing it asked for. */
  screen = (): string => `${this.app.screen().trim()}\n${this.outcome ? `\n## The last thing you did here\n\n${this.outcome}\n` : ''}`;

  async open(): Promise<void> {
    const here = await arrive();
    if (here !== 'in') return this.stand(here);
    try {
      const { project, channel, title } = this.app;
      this.me = (await call<{ actor: string }>('GET', '/me')).actor;
      // What is not there yet, the first time, is made.
      const [projects, channels] = await Promise.all([call<{ projects: { id: string }[] }>('GET', '/projects'), call<{ channels: { id: string; name: string }[] }>('GET', '/channels')]);
      if (!projects.projects.some((one) => one.id === project)) await call('POST', '/projects', { name: title, set_up: false });
      const room = channels.channels.find((one) => one.name === channel) ?? (await call<{ id: string }>('POST', '/channels', { name: channel, project, topic: `Questions asked in ${title}` }));
      this.room = room.id;
      await this.read();
      follow(['channel.message', 'agent.turn.queued', 'agent.turn.finished', 'agent.output', 'agent.planned', topicOf(this.app)], this.hear, () => void this.read().catch(() => {}));
      this.app.listen(() => this.look());
      this.look();
    } catch (error) {
      this.trouble = (error as Error).message;
      this.stand('alone');
    }
  }

  /** Reads what is there: who answers, the programs there are, and what was said. */
  private async read(): Promise<void> {
    const [agents, packages, said] = await Promise.all([
      call<{ agents: { name: string; adapter: string; active: boolean }[] }>('GET', '/agents'),
      call<{ packages: Listed[]; offered: Listed[] }>('GET', '/packages'),
      call<{ messages: Said[] }>('GET', `/channels/${this.room}/messages?limit=200`),
    ]);
    const slot = agents.agents.find((one) => one.name === this.app.agent && one.active);
    this.on = slot?.adapter ?? null;
    const installed = new Set(packages.packages.map((one) => one.name));
    const all = [...packages.packages, ...packages.offered.filter((one) => !installed.has(one.name))];
    this.programs = all.filter((one) => one.agent).map((one) => ({ name: one.name, title: one.title || one.name, here: one.available, installed: installed.has(one.name) }));
    this.said = [];
    for (const one of said.messages) this.add(one);
    this.stand(this.on ? 'ready' : 'alone');
  }

  private stand(now: Standing): void {
    this.standing = now;
    this.tell();
  }

  /** An agent on one of the programs here, brought in because the person pressed it. */
  async connect(name: string): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.trouble = null;
    this.tell();
    try {
      const { agent, project, channel } = this.app;
      if (!this.programs.find((one) => one.name === name)?.installed) await call('POST', '/packages', { name });
      await call('POST', '/agents', { name: agent, adapter: name, project, channel, scopes: ['channels', `emit:${topicOf(this.app)}`], permission_mode: 'edit', instructions: told(this.app) });
      this.on = name;
      this.written = '';
      this.standing = 'ready';
      this.look();
    } catch (error) {
      this.trouble = (error as Error).message;
    }
    this.busy = false;
    this.tell();
  }

  async leave(): Promise<void> {
    await call('DELETE', `/agents/${this.app.agent}`).catch((error) => (this.trouble = (error as Error).message));
    this.on = null;
    this.steps = [];
    this.stand('alone');
  }

  /** Says the person's words, once what they are looking at is written down. */
  send = async (text: string): Promise<boolean | string> => {
    try {
      clearTimeout(this.later);
      await this.write();
      await call('POST', `/channels/${this.room}/messages`, { body: text });
      return true;
    } catch (error) {
      return (error as Error).message;
    }
  };

  private look(): void {
    if (!this.on) return;
    clearTimeout(this.later);
    this.later = setTimeout(() => void this.write().catch(() => {}), 300);
  }

  private write(): Promise<unknown> {
    const content = this.screen();
    if (content === this.written || !this.on) return this.writing;
    this.written = content;
    // One after another, so that the last to be written is the last that stands.
    return (this.writing = this.writing.catch(() => {}).then(() => call('PUT', `/projects/${this.app.project}/file`, { path: 'screen.md', content })).catch((error) => {
      this.written = '';
      throw error;
    }));
  }

  private add(one: Said): void {
    if (this.said.some((each) => each.id === one.id)) return;
    const agent = one.author.startsWith('agent:');
    this.said = [...this.said, { id: one.id, author: one.author, name: agent ? one.author_name : 'You', at: one.created, text: one.body, ...(agent ? { kind: 'agent', faceKind: 'agent' as const } : {}) }];
    const pages = (one.attachments ?? []).filter((each) => /\.html?$/i.test(each.name));
    if (pages.length) this.made.set(one.id, pages.map(({ id, name }) => ({ id, name: name.replace(/\.html?$/i, '').replace(/[-_]+/g, ' ') })));
  }

  private hear = ({ topic, data, source }: Heard): void => {
    const mine = data.slot === this.app.agent;
    if (topic === 'channel.message' && data.channel === this.room) this.add({ ...(data as unknown as Said), created: Number(data.created ?? Date.now()) });
    else if (topic === topicOf(this.app) && source?.actor === `agent:${this.app.agent}`) this.act(data);
    else if (topic === 'agent.turn.queued' && mine) this.steps = [{ id: 'asked', text: 'Reading your question', state: 'doing', since: Date.now() }];
    else if (topic === 'agent.planned' && mine) this.steps = (data.tasks as { words: string; state: string }[]).map((one, at) => ({ id: `task-${at}`, text: one.words, state: one.state === 'pending' ? 'waiting' : one.state === 'done' ? 'done' : 'doing' }));
    else if (topic === 'agent.output' && mine && !this.steps.some((one) => one.id.startsWith('task-'))) this.step(String(data.text ?? ''));
    else if (topic === 'agent.turn.finished' && mine) {
      this.steps = [];
      this.trouble = data.ok === false ? String(data.error ?? 'It could not answer.') : null;
    } else return;
    this.tell();
  };

  /** A line of what it is doing, the last few kept. */
  private step(text: string): void {
    const line = text.split('\n').find((one) => one.trim())?.trim().slice(0, 140);
    if (!line) return;
    this.steps = [...this.steps.map((one) => ({ ...one, state: 'done' as const })), { id: `${Date.now()}-${this.steps.length}`, text: line, state: 'doing' as const, since: Date.now() }].slice(-8);
  }

  private act(data: Readonly<Record<string, unknown>>): void {
    const act = this.app.acts.find((one) => one.name === data.act);
    let wrong: string | void;
    try {
      wrong = act ? act.run(data) : `There is nothing here called ${String(data.act)}. There are ${this.app.acts.map((one) => one.name).join(', ')}.`;
    } catch (error) {
      wrong = (error as Error).message;
    }
    this.outcome = wrong ? `Not done: ${wrong}` : `Done: ${String(data.act)}.`;
    this.look();
  }
}

interface Listed {
  name: string;
  title?: string;
  agent: boolean;
  available: boolean;
}

const FENCE = /^```([\w-]*)[^\n]*\n([\s\S]*?)^```\s*$/gm;
/** The blocks of code in a message, each with its language. */
export const blocksOf = (text: string): { lang: string; code: string }[] => [...text.matchAll(FENCE)].map((one) => ({ lang: one[1]!.toLowerCase(), code: one[2]!.replace(/\n$/, '') }));
