// The chat with the agent beside the person: the kit's messages, its box to write in and its line of what is being done, with
// what is needed before there is an agent. What an answer brings (code, a page) is offered under it.

import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { Presence } from '../../../moonglass/src/preact/presence.tsx';
import { askSure, Composer, Doing, MessageList, Prose, useHeard } from '../../../moonglass/src/preact/index.ts';
import type { Helper, Invitation, Made, Trouble } from './helper.ts';
import { blocksOf, inShort, runnable } from './helper.ts';
import { ASK_AGAIN_EVERY, awayShown, lasted, UNREACHED } from './standing.ts';

/** Where code of a language goes in the app: the button's words, and what pressing it does. */
export interface Place {
  langs: readonly string[];
  label: string;
  put: (code: string) => void;
}

export interface ChatProps {
  helper: Helper;
  places: readonly Place[];
  onMade: (made: Made) => void;
  /** What the agent sees, in a few words. */
  sees: () => string;
  /** Said where the page has no Mythwright behind it, and where nobody is signed in. */
  none: ComponentChildren;
  out: ComponentChildren;
}

export function Chat({ helper, places, onMade, sees, none, out }: ChatProps) {
  useHeard(helper.listen);
  useHeard(helper.app.listen);
  useEffect(helper.open, []);
  const [looking, setLooking] = useState(false);
  const { standing, programs, on, trouble, steps } = helper;
  const { how } = helper;
  // How it stands changes with time alone: it is looked at again while it does not listen.
  const [, again] = useState(0);
  const passes = Boolean(on?.own) && how !== 'listening';
  useEffect(() => {
    if (!passes) return;
    const timer = setInterval(() => document.hidden || again((n) => n + 1), 5000);
    return () => clearInterval(timer);
  }, [passes]);
  if (standing === 'opening') return <p class="ask-says">Opening…</p>;
  if (standing === 'none' || standing === 'out') return <div class="ask-says">{standing === 'none' ? none : out}</div>;
  const title = on && (programs.find((one) => one.name === on.program)?.title ?? on.program);
  const leave = async () => {
    const sure = await askSure({
      title: `Disconnect ${title}?`,
      says: on?.own ? 'It can no longer see this app or answer here. What was said stays. To have it back, connect it again.' : 'It is stopped, and answers nothing more here. What was said stays.',
      does: 'Disconnect',
      danger: true,
      cancel: 'Stay connected',
    });
    if (sure) await helper.leave();
  };
  return (
    <div class="ask">
      {/* Nobody to ask and nothing said yet: the ways to connect one have the whole of it. */}
      {(on || helper.source.messages().length > 0) && (
        <div class="ask-said">
          <MessageList
            source={helper.source}
            label="Questions and answers"
            me="you"
            empty={on ? 'Ask about anything you see. It already knows which lab you are in and where you are in it.' : ''}
            parts={(message) => {
              const code = message.kind === 'agent' ? blocksOf(message.text).flatMap(({ lang, code }) => places.filter((one) => one.langs.includes(lang)).map((place) => ({ place, code }))) : [];
              const made = helper.madeIn(message.id);
              return code.length || made.length ? (
                <div class="ask-brought">
                  {code.map(({ place, code }, at) => (
                    <button key={at} type="button" class="mg-control mg-button" onClick={() => place.put(code)}>
                      {place.label}
                    </button>
                  ))}
                  {made.map((one) => (
                    <button key={one.id} type="button" class="mg-control mg-button" onClick={() => onMade(one)}>
                      {one.lesson ? 'Add the lesson' : 'Open'} “{one.name}”
                    </button>
                  ))}
                </div>
              ) : null;
            }}
          />
        </div>
      )}
      {on ? (
        <div class="ask-write">
          {steps.length > 1 ? <Doing name={<strong>{title}</strong>} steps={steps} label={`What ${title} is doing`} sinceAfter={20_000} /> : <AtIt helper={helper} title={title ?? ''} />}
          {trouble && <Wrong helper={helper} trouble={trouble} />}
          <Composer look="flush" label="Ask" placeholder="Ask about what you see" rows={8} clearAtOnce recall={helper.source.messages().filter((one) => one.author === 'you').map((one) => one.text)} onSend={({ text }) => (text.trim() ? helper.send(text.trim()) : false)} />
          {on.own && on.wake && (how === 'kept' || how === 'silent' || how === 'stopped') && <Quiet helper={helper} title={title ?? ''} wake={on.wake} />}
          <p class="ask-sees">
            <button type="button" class="mg-control mg-button quiet" aria-expanded={looking} onClick={() => setLooking(!looking)}>
              {how === 'resting' ? `${title} has answered, and is not listening just now` : how === 'kept' || how === 'silent' || how === 'stopped' ? `${title} is not listening` : `${title} sees: ${sees()}`}
            </button>
            <button type="button" class="mg-control mg-button quiet" onClick={() => void leave()}>
              Disconnect
            </button>
          </p>
          {looking && (
            <div class="ask-screen">
              <Prose source={helper.screen()} compact />
            </div>
          )}
        </div>
      ) : (
        <Connect helper={helper} />
      )}
    </div>
  );
}

/** What went wrong, as one line with its number. What there is to know of it opens under it. */
function Wrong({ helper, trouble }: { helper: Helper; trouble: Trouble }) {
  const [open, setOpen] = useState(false);
  // The server away is most often it starting again: asked again by itself, and said quietly until it has been gone a while.
  const [since] = useState(() => Date.now());
  const [, tick] = useState(0);
  const away = trouble.code === UNREACHED;
  useEffect(() => {
    if (!away) return;
    const timer = setInterval(() => {
      tick((n) => n + 1);
      if (!helper.busy) void helper.again().catch(() => {});
    }, ASK_AGAIN_EVERY);
    return () => clearInterval(timer);
  }, [away]);
  if (awayShown(trouble.code, since, Date.now()) === 'quiet') {
    return (
      <div class="ask-wrong">
        <p class="ask-says" role="status">Reconnecting to Moonforge…</p>
      </div>
    );
  }
  return (
    <div class="ask-wrong">
      <p class="ask-trouble" role="alert">
        {inShort(trouble)}
      </p>
      {trouble.code !== null && (
        <>
          <button type="button" class="mg-control mg-button quiet" aria-expanded={open} onClick={() => setOpen(!open)}>
            Why
          </button>
          {trouble.code < 3000 && (
            <button type="button" class="mg-control mg-button quiet" disabled={helper.busy} onClick={() => void helper.again()}>
              Try again
            </button>
          )}
        </>
      )}
      {open && <p class="ask-why">{trouble.says}</p>}
    </div>
  );
}

/** That it is at work, and for how long: said from the moment it is asked until it answers, also where nothing more is known of it. */
function AtIt({ helper, title }: { helper: Helper; title: string }) {
  const { how, steps, began } = helper;
  const shown = how === 'working' || how === 'picking';
  const [, tick] = useState(0);
  useEffect(() => {
    if (!shown) return;
    const timer = setInterval(() => document.hidden || tick((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [shown]);
  const since = steps.at(-1)?.since ?? began;
  const words = how === 'picking' ? `Waiting for ${title} to take it up` : (steps.at(-1)?.text ?? `${title} is working on it`);
  return (
    <Presence show={shown} kind="fade">
      <div class="ask-at">
        <span class="ask-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span role="status">{words}</span>
        {since !== null && since !== undefined && <span class="ask-since">{lasted(Date.now() - since)}</span>}
      </div>
    </Presence>
  );
}

/** One of the person's own that has stopped listening: nothing here can wake it, so the two ways on are said and offered. */
function Quiet({ helper, title, wake }: { helper: Helper; title: string; wake: string }) {
  const [copied, setCopied] = useState(false);
  const { instead, busy, how, on } = helper;
  const heard = on?.sign ? ` last heard from ${lasted(Date.now() - on.sign)} ago` : '';
  return (
    <div class="ask-quiet" role="status">
      <p>
        {how === 'kept' ? (
          <>
            <strong>{title} has not taken this up.</strong> It is busy elsewhere, or has stopped listening{heard}. Your question is kept for it.
          </>
        ) : how === 'silent' ? (
          <>
            <strong>Nothing is heard from {title}.</strong> It took your question{heard ? `, and was${heard}` : ''}. It may still be at work, or have stopped.
          </>
        ) : (
          <>
            <strong>{title} is not listening{heard && `, and was${heard}`}.</strong> It may be at work still, or have stopped. One you opened yourself hears you only while it keeps waiting.
          </>
        )}
      </p>
      <div class="ask-row">
        {instead && (
          <button type="button" class="mg-control mg-button" disabled={busy} onClick={() => void helper.takeOver()}>
            Run {instead.title} for me
          </button>
        )}
        <button type="button" class="mg-control mg-button" onClick={() => void navigator.clipboard.writeText(wake).then(() => setCopied(true))}>
          {copied ? `Copied: paste it to ${title}` : 'Copy what wakes it'}
        </button>
      </div>
    </div>
  );
}

/** The ways to bring an agent in, as ArgoFab has them: one started for the person, or one of their own. */
function Connect({ helper }: { helper: Helper }) {
  const [invited, setInvited] = useState<{ as: 'lines' | 'app'; words: Invitation } | null>(null);
  const { programs, busy, trouble } = helper;
  const { ready: here, signedOut } = runnable(programs);
  const invite = async (as: 'lines' | 'app') => {
    const words = invited?.words ?? (await helper.invite());
    if (words) setInvited({ as, words });
  };
  return (
    <div class="ask-connect">
      <h3>Connect an agent</h3>
      <p>It sees what you are looking at, answers here, and can write code and simulations for you.</p>
      <h4>Run one for me</h4>
      {here.length ? (
        <>
          <p>Started on this machine for each question, so it always answers, and costs nothing between them. Signed in as you, and shown this app’s folder and nothing else of yours.</p>
          <div class="ask-row">
            {here.map((one) => (
              <button key={one.name} type="button" class="mg-control mg-button" disabled={busy} onClick={() => void helper.connect(one.name)}>
                {one.title}
              </button>
            ))}
          </div>
        </>
      ) : trouble?.code === UNREACHED ? (
        <p>Looking for agents’ programs on this machine…</p>
      ) : signedOut.length ? (
        <p>No agent’s program here is ready to run.</p>
      ) : (
        <p>No agent’s program was found on this machine.</p>
      )}
      {signedOut.map((one) => (
        <p key={one.name}>{(one.says ?? '').split('`').map((part, at) => (at % 2 ? <code key={at}>{part}</code> : part))}</p>
      ))}
      {(here.length > 0 || signedOut.length > 0) && (
        <p>
          Checks each agent once, without asking it anything.{' '}
          <button type="button" class="mg-control mg-button link" disabled={busy} onClick={() => void helper.check()}>
            Check again
          </button>
        </p>
      )}
      <h4>Connect your own</h4>
      <p>One you have open already, in a terminal or an app. It answers for as long as it keeps waiting for you, and waiting costs it some tokens all the while.</p>
      <div class="ask-row">
        <button type="button" class="mg-control mg-button" disabled={busy} aria-pressed={invited?.as === 'lines'} onClick={() => void invite('lines')}>
          Instructions to paste
        </button>
        <button type="button" class="mg-control mg-button" disabled={busy} aria-pressed={invited?.as === 'app'} onClick={() => void invite('app')}>
          An app over MCP
        </button>
      </div>
      {invited?.as === 'lines' && <Copied title="Paste this to your agent" text={invited.words.lines} />}
      {invited?.as === 'app' && (
        <>
          <Copied title="1. Run this once in a terminal" text={invited.words.app.join} />
          <Copied title="2. Put this in the app’s MCP settings" text={invited.words.app.config} />
          <Copied title="3. Say this to it" text={invited.words.app.say} />
        </>
      )}
      {invited && <p role="status">Waiting for it to join. The invitation works once, within the hour.</p>}
      {busy && <p role="status">One moment…</p>}
      {trouble && <Wrong helper={helper} trouble={trouble} />}
    </div>
  );
}

/** Words to paste somewhere else, each with its Copy. */
function Copied({ title, text }: { title: string; text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div class="ask-copy">
      <p>
        {title}
        <button type="button" class="mg-control mg-button quiet" onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(true))}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </p>
      <pre>{text}</pre>
    </div>
  );
}
