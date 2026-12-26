// The chat with the agent beside the person: the kit's messages, its box to write in and its line of what is being done, with
// what is needed before there is an agent. What an answer brings (code, a page) is offered under it.

import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Presence } from '../../../moonglass/src/preact/presence.tsx';
import { askSure, Composer, Doing, MessageList, Pill, Prose, useHeard } from '../../../moonglass/src/preact/index.ts';
import type { Helper, Invitation, Made, Trouble } from './helper.ts';
import { blocksOf, inShort, runnable } from './helper.ts';
import { AgentLine } from './agentline.tsx';
import type { Door } from './connecting.ts';
import { CUSTOM, custom, easy, shown, THEN, WAITING } from './connecting.ts';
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
  /** The pages the agent is shown now, by name and id. */
  sees: () => { name: string; id: string }[];
  /** Takes the person to one of them: its tab where it is open, else opened as the Projects tree opens it. */
  onSees: (id: string) => void;
  /** Said where the page has no Mythwright behind it, and where nobody is signed in. */
  none: ComponentChildren;
  out: ComponentChildren;
  /** What may be asked while nothing has been in this conversation (starters.ts), fitting what is open. */
  starters?: () => string[];
}

export function Chat({ helper, places, onMade, sees, onSees, none, out, starters }: ChatProps) {
  useHeard(helper.listen);
  useHeard(helper.app.listen);
  useEffect(helper.open, []);
  const { standing, on, trouble, steps } = helper;
  const { how } = helper;
  // A starter pressed is put in the box, with the keyboard there, to be changed before it is sent.
  // The box is never drawn anew for it, so nothing already typed there is lost: the starter goes in where it is empty, and after what
  // is there where it is not, as typed, so its undo keeps it.
  const box = useRef<HTMLDivElement>(null);
  const start = (text: string) => {
    const area = box.current?.querySelector<HTMLTextAreaElement>('textarea');
    if (!area) return;
    area.focus();
    area.setSelectionRange(area.value.length, area.value.length);
    const put = area.value.trim() ? `${area.value.endsWith(' ') || area.value.endsWith('\n') ? '' : ' '}${text}` : text;
    if (!document.execCommand('insertText', false, put)) {
      area.setRangeText(put, area.value.length, area.value.length, 'end');
      area.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };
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
  const { title, coming } = helper;
  // What may be asked, under the first line while nothing has been asked in this conversation; gone once something is.
  const offered = starters && helper.source.messages().length === 0 ? (

            <div
              class="mg-button-lines bare ask-starters"
              role="group"
              aria-label="Things to ask"
              onKeyDown={(event) => {
                if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
                const all = [...event.currentTarget.querySelectorAll<HTMLElement>('button')];
                const at = all.indexOf(document.activeElement as HTMLElement);
                event.preventDefault();
                all[(at + (event.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus();
              }}
            >
              {starters().map((one) => (
                <button key={one} type="button" class="mg-control mg-button mg-button-line bare" onClick={() => start(one)}>
                  {one}
                </button>
              ))}
            </div>
          
  ) : null;
  return (
    <div class="ask">
      {/* Nobody to ask and nothing said yet: the ways to connect one have the whole of it. */}
      {(on || helper.source.messages().length > 0) && (
        <div class="ask-said">
          <MessageList
            source={helper.source}
            label="Questions and answers"
            me="you"
            empty={
              on ? (
                <>
                  <p class="ask-first">Ask about anything you see. It already knows which lab you are in and where you are in it.</p>
                  {offered}
                </>
              ) : (
                ''
              )
            }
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
          {steps.length > 1 && !coming ? <Doing name={<strong>{title}</strong>} steps={steps} label={`What ${title} is doing`} sinceAfter={20_000} /> : <AtIt helper={helper} title={title} />}
          {trouble && <Wrong helper={helper} trouble={trouble} />}
          <AgentLine helper={helper} />
          <div ref={box} class="ask-box">
          <Composer look="flush" label="Ask" placeholder="Ask about what you see" rows={8} clearAtOnce recall={helper.source.messages().filter((one) => one.author === 'you').map((one) => one.text)} onSend={({ text }) => (text.trim() ? helper.send(text.trim()) : false)} />
          </div>
          {on.own && on.wake && (how === 'kept' || how === 'silent' || how === 'stopped') && <Quiet helper={helper} title={title} wake={on.wake} />}
          <p class="ask-sees">
            <Sees how={how} title={title} sees={sees()} onSees={onSees} />
          </p>
          {/* All it is shown, for checking what it is told: from the command palette, not from the line above. */}
          {helper.showing && (
            <div class="ask-screen">
              <Prose source={helper.screen()} compact />
              <button type="button" class="mg-control mg-button quiet" onClick={() => helper.showScreen(false)}>
                Close
              </button>
            </div>
          )}
        </div>
      ) : (
        <Connect helper={helper} />
      )}
    </div>
  );
}

/** What it is shown: a pill for each page, which goes to that page. While it does not listen, that is said instead. */
export function Sees({ how, title, sees, onSees }: { how: string; title: string; sees: { name: string; id: string }[]; onSees: (id: string) => void }) {
  if (how === 'resting') return <span>{title} has answered, and is not listening just now</span>;
  if (how === 'kept' || how === 'silent' || how === 'stopped') return <span>{title} is not listening</span>;
  return (
    <span class="ask-seen" aria-label={`What ${title} sees`}>
      {sees.map((one) => (
        <button key={one.id} type="button" class="ask-seen-page" title={`Go to ${one.name}`} onClick={() => onSees(one.id)}>
          <Pill>{one.name}</Pill>
        </button>
      ))}
    </span>
  );
}

/** Words with a command between backquotes, which is shown as code. */
const coded = (says: string): ComponentChildren => says.split('`').map((part, at) => (at % 2 ? <code key={at}>{part}</code> : part));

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
        {coded(inShort(trouble))}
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
  const [as, setAs] = useState<'lines' | 'app' | null>(null);
  const [words, setWords] = useState<Invitation | null>(null);
  const [door, setDoor] = useState<Door | null>(null);
  const [open, setOpen] = useState(false);
  const { programs, busy, trouble } = helper;
  const { ready: here, signedOut } = runnable(programs);
  const invited = async (): Promise<Invitation | null> => {
    const had = words ?? (await helper.invite());
    if (had) setWords(had);
    return had;
  };
  const paste = async () => {
    if (await invited()) setAs('lines');
  };
  const app = async () => {
    const had = door ?? (await helper.door());
    if (!had) return;
    setDoor(had);
    setAs('app');
  };
  // The manual way is asked for only when it is opened: its invitation works once, within the hour.
  const unfold = async () => {
    if (open) return setOpen(false);
    if (await invited()) setOpen(true);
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
        <p key={one.name}>{coded(one.says ?? '')}</p>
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
        <button type="button" class="mg-control mg-button" disabled={busy} aria-pressed={as === 'lines'} onClick={() => void paste()}>
          Instructions to paste
        </button>
        <button type="button" class="mg-control mg-button" disabled={busy} aria-pressed={as === 'app'} onClick={() => void app()}>
          An app over MCP
        </button>
      </div>
      {as === 'lines' && words && (
        <>
          <Copied title="Paste this to your agent" text={words.lines} />
          <p role="status">Waiting for it to join. The invitation works once, within the hour.</p>
        </>
      )}
      {as === 'app' &&
        door &&
        shown(open).map((part) =>
          part === 'easy' ? (
            <div key={part}>
              {easy(door).map((one) => (
                <Copied key={one.title} title={one.title} text={one.text} />
              ))}
              <p>{THEN(door.title)}</p>
              <p role="status">{WAITING}</p>
            </div>
          ) : part === 'custom-line' ? (
            <p key={part}>
              <button type="button" class="mg-control mg-button link" disabled={busy} aria-expanded={open} onClick={() => void unfold()}>
                {CUSTOM}
              </button>
            </p>
          ) : (
            words && (
              <div key={part}>
                <p>For an app that only takes a command:</p>
                {custom(words.app).map((one) => (
                  <Copied key={one.title} title={one.title} text={one.text} />
                ))}
                <p role="status">Waiting for it to join. The invitation works once, within the hour.</p>
              </div>
            )
          ),
        )}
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
