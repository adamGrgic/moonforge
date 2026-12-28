# 0044: One window does what the agent asks, and the server says which

## Status

accepted

## Date

2026-12-28

## Context

An act the agent asks for from the chat is told to every window with the chat, and each window did it. With two windows a copy or a part was
there twice where the second heard it after the first one's work was told; where both heard it in the same moment a text was left over
that nothing shows. Where the person is asked first, each window asked.

One worker holds the news for all windows of a browser ([0043](0043-one-shared-worker-holds-the-news-for-all-windows.md)), and hands an act to each
of them all the same. Two browsers, or a computer and a phone, share neither a worker nor a lock.

## Decision

- **The server gives each act to one window**: the first that asks for it (`POST /api/ask/act`, with the act's id). It says the same again to
  that window, so an answer that was lost does no harm. An id it never told, or told more than 200 acts ago, it gives to nobody.
- **An act is told with the window it is for** (`page`): the whole window whose screen the agent was shown last. That one asks at once.
- **Every other whole window asks after 2 seconds.** So where the first is closed another does it, and where it is only slow it comes too late
  and does nothing. The window that did an act is the one the next is for.
- **A window of one panel (`?see=…`) is never the one an act is for.** It asks after 5 seconds, by when any whole window has asked. Where the
  server knows of no whole window it asks after half a second.
- **The agent's screen stays that of the window that does the act.** The others leave it alone for 10 seconds from when they hear an act, so what
  came of it can be read there.
- **A window takes the place of another's screen** as it opens, as the person asks in it or connects an agent there, as it did an act, and where it
  changes while the person is in it. Else its change is let go (`x-yields`): what changes in it by the news alone is not what the person sees.
- **Words are for every window**: messages, and what the agent says it is at.
- **From a server that names no window, each window does an act at once**, as before.

## Reasons

- The server is all that two browsers share.
- Nobody has to know whether a window lives. That one is gone, asleep or cut off comes to the same: another asks after a while, and it is done once.
- Windows wait for a time, and never for one another.

## Alternatives considered

- **A lock of the browser's that says which window lives.** It is quicker where a window was closed. But a window in another browser looks closed by
  it, so the server is needed all the same, and then there are two ways to be right.
- **The server tells the act to one window alone.** One worker holds the stream for several windows, so the server does not know which of them
  hears; and where that window is gone the act is lost.
- **The shared worker picks the window.** It reaches one browser, and many phones have none.
- **The server does the act itself**, as `./moonforge do` does. What moves, runs or asks something needs a window, and the rules of each act are
  written in the page.
- **An act that is given and not reported done is given again.** A window that is closed in the moment between would lose nothing. But one that is only
  slow to report would have it done twice.

## Consequences

- With one whole window an act takes one short request more. With one panel alone it takes half a second more.
- Where the window it is for is closed the act is done 2 seconds later, and the next one at once.
- **An act is lost where its window is closed between being given it and having sent what it changed**, or where no window is open. The first
  was measured with real windows: about 80 to 130 ms. Of 28 windows closed as an act came or up to 0.4 s after, 3 lost it with another window open.
- **Where its window is closed up to 0.35 s after an act**, the act is done and the agent is not told so. It could do it again.
- An act that shows something, done by another window than the one the agent was shown, is done there only where the same part is open.
- While the person is in one window and the agent works for another, the agent is shown the one they are in once 10 seconds have gone by with no act,
  and what it does then is done there.
- A window that was open before an update does acts the old way until it is loaded again.
- What the server knows of the windows is not kept. After it starts again, the first window that asks has the act until a screen is shown.
- The worker's way of talking is unchanged, and so is its number.

## Where it lives

`server/src/windows.rs` (whose screen is shown, and which window has an act), `server/src/agent.rs` (`screen`, `takes`, `follow`), `server/src/served.rs`,
`src/ask/helper.ts` (`inTurn`, `isGiven`, `standBack`, `write`), `src/ask/link.ts` (`PAGE`, `PANEL`), `src/standin.ts` (the server the tests play).
`src/ask/once.test.ts` and `server/tests/suite/windows.rs` hold it.
