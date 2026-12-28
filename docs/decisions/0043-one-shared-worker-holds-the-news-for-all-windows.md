# 0043: One shared worker holds the news for all windows of a browser

## Status

accepted

## Date

2026-12-28

## Context

Each window held a connection of its own for the news of what is kept (`/api/kept/events`), and a second one once its chat was opened
(`/api/ask/events`). In a real browser, with six windows open, the sixth stayed blank and what was typed in the first was not saved. When one
was closed the sixth opened within 3 to 4 seconds, and the text was saved.

A browser allows about six connections to one address over HTTP/1.1, for all its windows together. That this is the cause is concluded from
the code, and not measured. With the chat open it is the third window that waits.

## Decision

- **One `SharedWorker` holds the news for all windows of a browser**: one connection for what is kept, and one for the chat from when a first
  window opens it. It opens the two streams and hands on what they say, in the order it came. It reads and writes nothing else, and the
  server is as it was.
- **In a window something with the parts of an `EventSource` stands in for it**, so what is read, sent and put together goes by the same rules
  as before.
- **A window is told that the news is open only once it is among those that are told.** Then it reads all, so nothing falls between.
- **When the news breaks and comes back every window is told, and each reads again.** A stream the browser gave up for good is opened anew
  when a window comes or is loaded again, and the other windows hear again with it.
- **That the worker ended is known by a lock** (`navigator.locks`) it holds for as long as it runs, and which each window waits for. Nothing
  is asked at intervals. A window begins the worker again and reads again. After the third time it holds its own connection.
- **A window holds its own connection, as before, where the worker cannot serve it**: the browser has no shared workers or no locks, forbids
  them, or cannot load the file; the worker is refused its news before it had any; or it does not answer within half a second. The other
  half of the second a page waits for its news is left for its own.
- **A window whose worker answers late goes over to it.** It closes its own stream first, and the worker opens its stream anew, so that
  nothing is told twice.
- **The worker's name has the number of its way of talking** (`moonforge.news.1`). A change of the words between the two is another number, so
  a window never talks with a worker of another version that it does not understand.
- **A window waits up to a second for the news of its own write of a choice too**, before it takes up what another wrote meanwhile, as it did
  for a text. The answer may come before the news, and the choice was then put back to the older one, with a stream of its own as well.

## Reasons

- No window is special, so closing any of them changes nothing for the others.
- It does not hang on how a browser treats a window nobody looks at.
- A browser without shared workers is where it was.

## Alternatives considered

- **One window holds the news for the others, by a lock**, and hands it on by a `BroadcastChannel`. Nearly every browser has both. But when
  that window is closed another takes over and all read again, and the news of all hangs on how the browser treats that one window in the
  background.
- **Both kinds of news over one connection for each window.** It halves the number: six windows still use all six. The server would change.
- **HTTP/2**, which has many requests on one connection. Browsers speak it only over https (from memory), and the app is at `http://127.0.0.1`.
- **WebSockets**, which browsers count apart from the six (from memory). The server speaks none, and would need a part of its own for them.
- **To ask at intervals in place of a stream.** Changes would come late, and it asks for ever, also at rest.

## Consequences

- However many windows are open, four of the six connections are left for what they ask. Without shared workers it is as before: six windows,
  or three with the chat.
- **Which browsers have shared workers**, by MDN's data and caniuse on 28 December 2026: Safari on a phone since version 16, and Firefox for
  Android. Chrome for Android had none for years and has them only lately, from 148 by the one and 151 by the other. Samsung Internet has
  none up to 29. So on many phones each window still holds its own. From memory: Chrome, Edge and Firefox on a computer have them, and
  `navigator.locks` is in all of these.
- **Played in a real browser on a computer:** no window of eight waits, with or without the chat, on one connection, or two with it. The desktop
  window on Windows, which is made of Edge's parts, should do the same, and was not tried.
- A window that is loaded again no longer brings a new connection where others are open: it joins the one there is. One that broke with
  nobody told, as after a network changed under it, stays until the browser notices, or all windows are closed.
- A window that goes over late has the others read again once. What the agent does in that moment may not be told to them, as in any break.
- A line comes to a window some thousandths of a second later than by a stream of its own.
- A new way of talking needs a new number in the name. `news.test.ts` fails where the worker says a word of a new kind.
- `news.js` has to stand beside the page. Without it every window holds its own connections, and nothing says so.

## Where it lives

`src/ask/newsworker.js` (the worker, which `moonforge` copies to `news.js` as it builds), `src/ask/news.ts` (the window's end), `src/ask/link.ts`
(`keptNow`, `keptThere`, `follow`), `src/standin.ts` (the server and the browser the tests play), `src/ask/news.test.ts`, `src/shared.test.ts`
and `src/saving.test.ts` (each test through the server both ways), `scripts/windows.mjs` (the measure in a real browser).
