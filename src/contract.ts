// A simulation written to moonglass's contract (decision 0027): a page whose script hands a model and a stage to
// `simContract`, and nothing else. It is played by moonglass's Simulation template in the same frame of no origin as any
// page the agent makes, so play, pause, a step on and back, the seed, start again, speed and the parameters are the kit's,
// and a step back or the same seed is exact. What is here is pure: whether a page is one, the page it is played in, what is
// refused of it and why, in the kit's sentences, and what the frame says back of it.

import { stageProblems } from '../../moonglass/src/core/simstage.ts';
import type { SimCode } from '../../moonglass/src/core/simstage.ts';
import { drawn, modelProblems, paramsOf } from '../../moonglass/src/core/simulation.ts';
import type { SimModel } from '../../moonglass/src/core/simulation.ts';
import { WORD } from './clock.ts';

/** Whether a page is a simulation of the contract: its script calls `simContract`. */
export const isContract = (html: string): boolean => /\bsimContract\s*\(/.test(html);

/** What of the Simulation template's options a page may say, as `simContract`'s second argument. */
export const OPTIONS = ['title', 'params', 'seed', 'at', 'steps', 'rate', 'speeds', 'charts'] as const;

/** How the app looks, which the page is played in too. */
export interface Look {
  theme?: string;
  tier?: string;
  /** Whether it is drawn light, as the app's appearance has it. */
  light?: boolean;
}

/** What the page's scripts said, as the stub ahead of them heard it. */
export interface Heard {
  calls: unknown[][];
  errors: string[];
  look: Look;
  /** Whether its controls are drawn by the page round it, so that it has its stage and its transport alone (`GADGET`). */
  gadget?: boolean;
}

/** What says so, in a script of its own before the gadget's. */
export const GADGET = 'simContract.heard.gadget = true;';

/**
 * Run in the page, as its first script: it is sent there as it is written, so it uses nothing outside it. `simContract`
 * keeps what it is handed for the player, which runs after every script of the page; `drawn` is the kit's seeded random
 * number, the one a model draws from its state.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function stub(w: any, look: Look, drawn: unknown): void {
  const heard: Heard = { calls: [], errors: [], look };
  w.addEventListener('error', (event: { message?: string; error?: unknown }) => void heard.errors.push(String(event.message || event.error || 'it stopped')));
  const said = (...given: unknown[]) => void heard.calls.push(given);
  said.heard = heard;
  w.simContract = said;
  w.drawn = drawn;
}

/**
 * The page a simulation of the contract is played in: the player (`src/player/`, built as one page) with the stub and the
 * page's own scripts put ahead of the player's, which is a module and so runs after them all. Only the page's scripts are
 * kept: the player draws everything else.
 */
export function contracted(player: string, page: string, look: Look): string {
  // The closing tag is matched as `(?:script)`: the window's packer (desktop/pack.mjs) turns an escaped closing tag in a script back
  // into a plain one, which would end this expression.
  const scripts = [...page.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/(?:script)\s*>/gi)].filter(([, how]) => !/\bsrc\s*=/i.test(how!)).map(([, , words]) => words!);
  const first = `(${stub.toString()})(window,${JSON.stringify(look)},(${drawn.toString()}))`;
  const put = [first, ...scripts].map((one) => `<script>${one.replace(/<\/(script)/gi, '<\\/$1')}</script>`).join('');
  const at = player.indexOf('<script type="module">');
  if (at < 0) throw new Error('The player has no script of its own: build it again with ./moonforge build.');
  return player.slice(0, at) + put + player.slice(at);
}

const plain = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** What the page handed in, to be played, or why it is refused: each in a sentence, the model's in the kit's own. */
export function refusalOf(heard: Heard | undefined): { code: SimCode; options: Record<string, unknown>; problems: string[] } {
  const refused = (problems: string[]) => ({ code: {}, options: {}, problems });
  if (!heard) return refused(['The page was not played as a simulation of the contract.']);
  if (heard.errors.length) return refused(heard.errors.map((one) => `Its script failed: ${one}`));
  if (!heard.calls.length) return refused(['Its script never called simContract({ model, stage }).']);
  if (heard.calls.length > 1) return refused([`Its script called simContract ${heard.calls.length} times: it hands in one model, once.`]);
  const [code, options = {}] = heard.calls[0]!;
  if (!plain(code)) return refused(['simContract is handed { model, stage }: the model, and the stage that draws it.']);
  const problems: string[] = [];
  const extra = Object.keys(code).filter((one) => one !== 'model' && one !== 'stage');
  if (extra.length) problems.push(`simContract is handed model and stage, not ${extra.join(', ')}.`);
  problems.push(...modelProblems(code.model));
  if (code.stage !== undefined) problems.push(...stageProblems(code.stage));
  if (!plain(options)) problems.push(`simContract's options are an object of ${OPTIONS.join(', ')}.`);
  else {
    const unknown = Object.keys(options).filter((one) => !(OPTIONS as readonly string[]).includes(one));
    if (unknown.length) problems.push(`simContract's options are ${OPTIONS.join(', ')}, not ${unknown.join(', ')}.`);
    if (!problems.length && options.params !== undefined) {
      if (!plain(options.params)) problems.push('The params option is an object of values by name.');
      else problems.push(...paramsOf((code.model as SimModel).meta, options.params).problems);
    }
  }
  return problems.length ? refused(problems) : { code: { model: code.model as SimModel, ...(code.stage !== undefined ? { stage: code.stage as SimCode['stage'] } : {}) }, options: options as Record<string, unknown>, problems };
}

/** What the frame says of a simulation it refused. */
export const refusedMessage = (problems: readonly string[]): Record<string, unknown> => ({ [WORD]: 'refused', problems: [...problems] });

/** The sentences of a refusal the frame said, each looked at: it is a page somebody else wrote. Null for any other message. */
export function refusedHeard(data: unknown): string[] | null {
  if (!plain(data) || data[WORD] !== 'refused' || !Array.isArray(data.problems)) return null;
  return data.problems.filter((one): one is string => typeof one === 'string').slice(0, 12).map((one) => one.slice(0, 400));
}
