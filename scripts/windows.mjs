// A measure in a browser of many windows of Moonforge open at once: 1 to 8 of them, with the chat never opened and then with it opened
// in each. For each number it prints whether the last one opened, the connections held, how long until a change made in the first is
// saved and until each other shows it, and how long until /api/app is answered. Where something waited it closes windows, one at a
// time, until what waited to be saved is saved, and says whether anything written was lost. Then it closes the window that came first,
// changes the text in the next, and says whether the others still hear. Last it breaks the news of two windows, changes the text in one,
// and says whether the other ever shows it.
//
// It runs on a Moonforge from before the shared worker (decision 0043) and on one with it, and says which it found:
//   - A stream the worker holds is not among what a window asks, so the connections are counted by the system's own list of them
//     (/proc/net/tcp, on Linux), which has those of every program on this address. Where there is no such list that is said.
//   - Without the worker the news is broken by the browser's offline switch for one window. That may not reach the worker, so with it the
//     worker itself is ended, as a crash would end it. Where the browser does not end it, that is said, and nothing is told by it.
//   - A server that stops and starts again is not tried here: `./moonforge stop` and `open`, on the copy, while windows are open.
//
//   node scripts/windows.mjs LINK    LINK as `MOONFORGE_COPY=windows ./moonforge open` prints it, on a copy that is new
//                                    (`MOONFORGE_COPY=windows ./moonforge reset` first, where there is one)
//
// It writes, so it is for a copy alone (MOONFORGE_COPY), and refuses the port a person's own Moonforge is at. What it writes is words at
// the end of the first line of loop.s, in Assembly's first lesson, and it takes them out again at its end; the app itself keeps beside
// them where each window stood and the run there was before the change. The chat is never opened only on a copy no agent was used on:
// where one was, a window follows the chat as it opens, and that is said.
//
// It ends with 1 where something waited, was lost, was never shown or could not be told, and with 0 where all went as with one window.
//
// All windows of a round are in one context, so that they share its connections as the windows of one browser do. What is asked from
// here to see what is kept goes by none of those. No window is slowed for being behind another, as a browser on a desk may do.
//
// The browser is moonglass's headless Chromium (../moonglass/src/check/browser.mjs); nothing is fetched.

import { readFileSync } from 'node:fs';
import { launch } from '../../moonglass/src/check/browser.mjs';

const MOST = 8;
/** How long anything is waited for before it is said to wait, in thousandths of a second. */
const WITHIN = 10_000;
/** How long the server may say nothing on a stream (server/src/served.rs), and a little more: a broken one is noticed by then. */
const NOTICED = 25_000;
/** How long a broken stream is given to come back, and then the change to be shown. */
const BACK = 60_000;
const EVER = 30_000;
const TREE = '.pg-left .mg-outline-tree [role=treeitem]';
const AREA = '.nb-piece[data-kind="assembly"] .mg-code-box textarea';

const link = process.argv[2];
if (!link) throw new Error('Give the link `MOONFORGE_COPY=windows ./moonforge open` prints.');
const { origin, port } = new URL(link);
if (port === '7710') throw new Error('This writes in a lesson, so it is for a copy alone, and port 7710 is a person’s own Moonforge. Give the link `MOONFORGE_COPY=windows ./moonforge open` prints.');

const rest = (ms) => new Promise((done) => setTimeout(done, ms));
/** How long something took since `began`, or null where it did not come. */
const took = (began, coming) => coming.then(() => Date.now() - began, () => null);
/** How long until `test` holds, or null where it does not in time. */
async function until(test, ms) {
  const began = Date.now();
  while (!(await test())) {
    if (Date.now() - began > ms) return null;
    await rest(20);
  }
  return Date.now() - began;
}
const said = (ms, most = WITHIN) => (ms === null ? `not within ${most / 1000} s` : ms < 1000 ? `in ${ms} ms` : `in ${(ms / 1000).toFixed(1)} s`);
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** A window opened at an address, with what it asked and was not answered, and the streams it holds. `before` is done to it first. */
async function open(context, address, before = async () => {}) {
  const page = await context.newPage();
  page.setDefaultTimeout(WITHIN);
  const one = { page, asked: new Set(), held: new Set(), opened: null, lesson: false, chat: null, chatRead: false };
  page.on('requestfinished', (request) => (one.chatRead ||= /\/api\/ask(\?|$)/.test(request.url())));
  page.on('request', (request) => request.url().startsWith(origin) && one.asked.add(request));
  page.on('response', (response) => {
    const request = response.request();
    one.asked.delete(request);
    if (/\/api\/(kept|ask)\/events$/.test(request.url())) one.held.add(request);
  });
  for (const end of ['requestfinished', 'requestfailed']) page.on(end, (request) => (one.asked.delete(request), one.held.delete(request)));
  await before(page);
  const began = Date.now();
  // Not waited for: one that gets no connection goes on waiting for it, as a person's window does.
  page.goto(address, { timeout: 0, waitUntil: 'commit' }).catch(() => {});
  one.opened = await took(began, page.locator(TREE).first().waitFor({ timeout: WITHIN }));
  return one;
}
const streams = (one, of) => [...one.held].filter((request) => request.url().endsWith(`/api/${of}/events`)).length;

/** Assembly's first lesson, whose first code cell is loop.s, as scripts/room.mjs goes there. */
async function toLesson(one) {
  const { page } = one;
  await rest(1500);
  if (await page.$('.mf-level-up')) (await page.click('.mf-level-up'), await rest(400));
  await page.locator(TREE, { hasText: 'Assembly' }).first().click();
  await rest(800);
  await page.locator(`${TREE}[aria-level="1"]`).first().locator('.mg-outline-name').click();
  await page.locator(AREA).first().waitFor({ timeout: WITHIN });
  await rest(400);
  one.lesson = true;
}

/** The chat opened, and how long until its news is followed; with the worker, whose stream is not seen here, until it was read. */
async function openChat(one) {
  const isShared = (await workers()).length > 0;
  if (!(await one.page.$('.pg-ask'))) await one.page.click('.ask-button');
  one.chat = await until(() => streams(one, 'ask') > 0 || (isShared && one.chatRead), WITHIN);
}

/** Words no other run writes, so that what an earlier one left is not taken for this one's. */
const run = Date.now().toString(36);
const MARKS = / #windows-[a-z0-9]+-\d+\./g;
let marks = [];
let written = 0;
const shows = (one, mark, ms) =>
  one.page.waitForFunction(([area, mark]) => [...document.querySelectorAll(area)].some((box) => box.value.includes(mark)), [AREA, mark], { timeout: ms, polling: 20 });

/** The text changed in one window: how long until that is saved, and until each of the others shows it. */
async function change(one, others) {
  const mark = ` #windows-${run}-${++written}.`;
  marks.push(mark);
  await one.page.locator(AREA).first().evaluate((box) => {
    const end = box.value.indexOf('\n');
    box.focus();
    box.setSelectionRange(end, end);
  });
  const isIt = (request) => request.method() === 'PUT' && /\.code\.[^/]+$/.test(request.url()) && (request.postData() ?? '').includes(mark);
  const began = Date.now();
  const saved = took(began, one.page.waitForEvent('requestfinished', { predicate: isIt, timeout: WITHIN }));
  const shown = others.map((other) => took(began, shows(other, mark, WITHIN)));
  await one.page.keyboard.insertText(mark);
  return { mark, saved: await saved, shown: await Promise.all(shown) };
}

/** What is kept, asked from here and by none of the windows' connections; and what was written and is not in it. */
const kept = async (context) => (await context.request.get(`${origin}/api/kept`)).json();
const texts = (all) => Object.entries(all).filter(([key]) => /\.code\.[^/]+$/.test(key));
const unsaved = async (context) => {
  const all = texts(await kept(context));
  return marks.filter((mark) => !all.some(([, text]) => text.includes(mark)));
};
/** Every window closed, and the text put back as it was. */
async function putBack(context) {
  for (const page of context.pages()) await page.close();
  await rest(200);
  for (const [key, text] of texts(await kept(context))) {
    if (text.search(MARKS) < 0) continue;
    const answer = await context.request.put(`${origin}/api/kept/${key}`, { data: text.replace(MARKS, ''), headers: { 'x-page': 'windows', 'content-type': 'text/plain' } });
    if (!answer.ok()) console.log(`${key} was not put back as it was (${answer.status()}): its first line has words of this measure at its end.`);
  }
  marks = [];
}

/** How long until the app's server answers a window. */
const askApp = (one) =>
  one.page.evaluate(async (ms) => {
    const stop = new AbortController();
    const late = setTimeout(() => stop.abort(), ms);
    const began = performance.now();
    try {
      await (await fetch('/api/app', { signal: stop.signal, cache: 'no-store' })).json();
      return Math.round(performance.now() - began);
    } catch {
      return null;
    } finally {
      clearTimeout(late);
    }
  }, WITHIN);

const browser = await launch();
const session = await browser.newBrowserCDPSession();
/** The workers that windows share and that hold the news: none on a Moonforge from before them. */
const workers = async () => (await session.send('Target.getTargets')).targetInfos.filter((one) => one.type === 'shared_worker' && new URL(one.url).pathname === '/news.js');
/** The connections there are to the server now, by the system's list; null where it has none. A line of it has the address and port it is
 *  of, then the other end, then how it stands: 01 is one that is open. */
function connections() {
  try {
    const at = `:${Number(port).toString(16).toUpperCase().padStart(4, '0')}`;
    return readFileSync('/proc/net/tcp', 'utf8').split('\n').filter((line) => {
      const [, of, , how] = line.trim().split(/\s+/);
      return of?.endsWith(at) && how === '01';
    }).length;
  } catch {
    return null;
  }
}
/** Who the first window was let in as: the link lets in once, and the windows of the later rounds are the same person's. */
let state;
// Still, so that what is measured is not eight windows drawing.
const newContext = () => browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'reduce', storageState: state });

/** One to eight windows: from how many on something waits, null where nothing does; what was lost of what was written; and whether the
 *  others go on once the first is closed. */
async function round(chat) {
  const context = await newContext();
  try {
    console.log(`\n${chat ? 'With the chat opened in each window' : 'With the chat never opened'}`);
    const windows = [];
    let from = null;
    for (let count = 1; count <= MOST; count++) {
      const last = await open(context, state ? `${origin}/` : link);
      windows.push(last);
      if (last.opened !== null) {
        state ??= await context.storageState();
        // Where it is the last window that cannot be used, that is said, and the first is measured all the same.
        try {
          await toLesson(last);
          if (chat) await openChat(last);
        } catch (error) {
          if (count === 1) throw error;
          console.log(`  Window ${count} opened, and could not be used: ${error.message.split('\n')[0]}`);
        }
      } else if (count === 1) throw new Error('The first window did not open: is the link a new one? It lets in once, within two minutes.');
      await rest(500);
      const others = windows.slice(1).filter((one) => one.lesson);
      const { saved, shown } = await change(windows[0], others);
      const app = await askApp(windows[0]);
      const [ofKept, ofAsk] = ['kept', 'ask'].map((of) => windows.reduce((sum, one) => sum + streams(one, of), 0));
      const asked = windows.reduce((sum, one) => sum + one.asked.size, 0);
      const [there, isShared] = [connections(), (await workers()).length > 0];
      if (last.opened === null || !last.lesson || (chat && last.chat === null) || saved === null || app === null || shown.includes(null)) from ??= count;
      const parts = [
        `the last opened ${said(last.opened)}`,
        ...(chat && last.opened !== null ? [`its chat was followed ${said(last.chat)}`] : []),
        `${many(ofKept + ofAsk, 'connection')} held by the windows themselves (${ofKept} for what is kept, ${ofAsk} for the chat), ${isShared ? 'the rest by the worker they share' : 'and there is no shared worker'}; ${there === null ? 'how many there are in all is not known here' : `${there} in all`}; ${many(asked, 'request')} waiting`,
        `a change was saved ${said(saved)}`,
        others.length ? `shown in the others: ${shown.map((ms) => said(ms)).join(', ')}` : 'no other window to show it',
        `/api/app answered ${said(app)}`,
      ];
      console.log(`${many(count, 'window')}: ${parts.join('; ')}`);
      if (!chat && ofAsk && count === 1) console.log('  This window follows the chat though nobody opened it: an agent was used on this copy, or Ask was left open. For the chat never opened, take a copy that is new.');
    }
    if (from === null) console.log('Nothing waited, so no window was closed.');
    let waits = (await unsaved(context)).length;
    for (let closed = 1; from !== null; closed++) {
      const at = windows.findIndex((one, k) => k > 0 && (one.held.size || one.opened !== null));
      if (at < 0) break;
      const [gone] = windows.splice(at, 1);
      const shut = windows.filter((one) => one.opened === null);
      await gone.page.close();
      const began = Date.now();
      const [saved, ...came] = await Promise.all([
        until(async () => !(await unsaved(context)).length, WITHIN),
        ...shut.map(async (one) => (one.opened = await took(began, one.page.locator(TREE).first().waitFor({ timeout: WITHIN })))),
      ]);
      const parts = [
        waits ? `the ${many(waits, 'change')} that waited ${waits === 1 ? 'was' : 'were'} saved ${said(saved)}` : 'no change waited to be saved',
        shut.length ? `of the ${many(shut.length, 'window')} that had not opened, ${came.filter((ms) => ms !== null).length} opened` : 'every window had opened',
      ];
      console.log(`${many(closed, 'window')} closed: ${parts.join('; ')}`);
      waits = (await unsaved(context)).length;
      if (!waits) break;
    }
    const lost = (await unsaved(context)).length;
    console.log(lost ? `LOST: ${lost} of the ${many(marks.length, 'change')} written ${lost === 1 ? 'is' : 'are'} not in what is kept` : `Nothing written was lost: all ${many(marks.length, 'change')} are in what is kept`);
    const still = windows.slice(1).filter((one) => one.lesson);
    const seen = await Promise.all(still.map((one) => took(Date.now(), shows(one, marks.at(-1), WITHIN))));
    if (still.length) console.log(`Of the ${many(still.length, 'other window')} still open with the lesson, ${seen.filter((ms) => ms !== null).length} ${seen.filter((ms) => ms !== null).length === 1 ? 'shows' : 'show'} the last change`);
    // The window that came first is closed: the next one writes, and the others are to hear it.
    let goesOn = still.length > 1;
    if (goesOn) {
      await windows[0].page.close();
      const { saved, shown } = await change(still[0], still.slice(1));
      goesOn = saved !== null && !shown.includes(null);
      console.log(`The first window closed: a change in the next was saved ${said(saved)}; shown in the others: ${shown.map((ms) => said(ms)).join(', ')}`);
    } else console.log('The first window was not closed: too few others are open with the lesson to hear of one another');
    return { from, lost, goesOn };
  } finally {
    await putBack(context).catch((error) => console.log(`The text was not put back: ${error.message}`));
    await context.close();
  }
}

/** With the worker: whether a window hears while it is switched offline, which is only said; then the worker ended, with a change made in
 *  one window at once after, and whether the other showed it. Null where it could not be told. */
async function ended(first, other, offline) {
  await offline(true);
  const apart = await change(other, [first]);
  await offline(false);
  console.log(`The first switched offline, which may not reach the worker: a change in the other was shown in it ${said(apart.shown[0])}`);
  const were = (await workers()).map((one) => one.targetId);
  for (const targetId of were) await session.send('Target.closeTarget', { targetId }).catch(() => {});
  const gone = await until(async () => !(await workers()).some((one) => were.includes(one.targetId)), WITHIN);
  if (gone === null) return (console.log('The browser did not end the worker when it was asked to: this says nothing of a worker that ends'), null);
  const { mark, saved } = await change(other, []);
  const shown = await took(Date.now(), shows(first, mark, EVER));
  console.log(`The worker ended: a change made in the other after it was saved ${said(saved)}, and shown in the first ${said(shown, EVER)}`);
  const again = await until(async () => (await workers()).length > 0, WITHIN);
  console.log(again === null ? 'No worker is there again: each window holds its own connections now' : `A worker was there again ${said(again)}`);
  return saved !== null && shown !== null;
}

/** The news of one window broken and let back, with a change made in another meanwhile: whether the first showed it, null where that
 *  could not be told. */
async function missed() {
  const context = await newContext();
  try {
    console.log('\nThe news of one of two windows broken, and let back');
    let offline;
    // The switch is there before the window asks anything, though off, so that the stream it opens is under it.
    const first = await open(context, `${origin}/`, async (page) => {
      const session = await context.newCDPSession(page);
      await session.send('Network.enable');
      offline = (is) => session.send('Network.emulateNetworkConditions', { offline: is, latency: 0, downloadThroughput: 1e9, uploadThroughput: 1e9 });
      await offline(false);
    });
    const other = await open(context, `${origin}/`);
    for (const one of [first, other]) await toLesson(one);
    const whole = await change(other, [first]);
    console.log(`Before: a change in the other was saved ${said(whole.saved)} and shown in the first ${said(whole.shown[0])}`);
    if ((await workers()).length) return await ended(first, other, offline);
    await offline(true);
    const broke = await until(() => !streams(first, 'kept'), NOTICED);
    if (broke === null) return (console.log(`The browser's offline switch did not break its news within ${NOTICED / 1000} s: this says nothing of what is missed`), null);
    const { mark, saved } = await change(other, []);
    console.log(`Its news broke ${said(broke)}; a change made in the other meanwhile was saved ${said(saved)}`);
    await offline(false);
    const back = await until(() => streams(first, 'kept') > 0, BACK);
    console.log(`Its news came back ${said(back, BACK)}`);
    if (saved === null || back === null) return null;
    const shown = await took(Date.now(), shows(first, mark, EVER));
    console.log(`After that the first showed the change ${said(shown, EVER)}`);
    if (shown !== null) return true;
    await first.page.reload();
    await toLesson(first);
    console.log(`Loaded again, it showed it ${said(await took(Date.now(), shows(first, mark, WITHIN)))}`);
    return false;
  } finally {
    await putBack(context).catch((error) => console.log(`The text was not put back: ${error.message}`));
    await context.close();
  }
}

try {
  const without = await round(false);
  const withChat = await round(true);
  const heard = await missed();
  const from = (count) => (count === null ? `not with ${MOST} or fewer` : `from ${many(count, 'window')} on`);
  console.log(`\nSomething waits: with the chat never opened, ${from(without.from)}; with it opened in each, ${from(withChat.from)}.`);
  process.exitCode = without.from !== null || withChat.from !== null || without.lost || withChat.lost || !without.goesOn || !withChat.goesOn || heard !== true ? 1 : 0;
} finally {
  await browser.close();
}
