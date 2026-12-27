import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as after } from 'node:timers/promises';
import type { Came } from '../program.ts';
import { GONE, GONE_TOO, STOPPED } from '../program.ts';
import type { PageLanguage, Within } from './page.ts';
import { frameOn, PageRunner } from './page.ts';

type Asked = { asks?: boolean; starts?: string; keep?: number; script?: string; files?: Record<string, Uint8Array>; make?: number; of?: number; run?: number; text?: string; end?: number };
/** A frame that is made up. It answers as the frame does, unless it is told to keep silent about something; what a program does is in its
 *  text: a program is lines of JSON, each one thing its worker says, and one with `over` ends. */
interface MadeUp {
  asked: Asked[];
  says: (said: unknown) => void;
  isClosed: boolean;
  /** The browser ended it: it says nothing more, and nobody is told. */
  isGone: boolean;
}
function frames({ silent = [] as string[], once = false } = {}) {
  const made: MadeUp[] = [];
  const opens = (hearsAll: (said: unknown) => void, loaded: () => void) => {
    const isSilent = (what: string) => silent.includes(what) && !(once && made.length > 1);
    const hears = (said: unknown) => void (one.isGone || hearsAll(said));
    const one: MadeUp = { asked: [], says: hears, isClosed: false, isGone: false };
    made.push(one);
    setTimeout(() => (isSilent('ready') || hears({ is: 'ready' }), loaded()));
    return {
      post: (said: unknown) => {
        const what = said as Asked;
        one.asked.push(what);
        if (what.asks) setTimeout(() => hears({ is: 'here' }));
        if (what.make !== undefined && !isSilent('make')) setTimeout(() => hears({ of: what.make, ready: true }));
        if (what.end !== undefined && !isSilent('end')) setTimeout(() => hears({ of: what.end, ended: true }));
        if (what.run !== undefined) for (const line of (what.text ?? '').split('\n').filter(Boolean)) hears({ ...(JSON.parse(line) as object), of: what.run });
      },
      close: () => void (one.isClosed = true),
    };
  };
  return { made, opens };
}
/** In seconds. Every limit is long, so that a busy computer comes to none of them. A test that is about one makes that one short. */
const LONG = 30;
const ROOMY: Partial<Within> = { opened: LONG, loaded: LONG, ready: LONG, ended: LONG, runs: LONG, asked: 0.02, silent: LONG };
const OVER = '{"over":{"exit":0,"ms":0,"broke":null}}';
const says = (text: string) => `${JSON.stringify({ output: text })}\n${OVER}`;
const LANGUAGE: PageLanguage = { by: 'something' };
const never = () => new AbortController().signal;
function rig(language = LANGUAGE, silence: Parameters<typeof frames>[0] = {}, within: Partial<Within> = {}) {
  const { made, opens } = frames(silence);
  const runner = new PageRunner(opens, { ...ROOMY, ...within });
  return { made, runner, run: runner.language(language) };
}
const of = (one: MadeUp | undefined, what: keyof Asked) => one!.asked.filter((each) => each[what] !== undefined).map((each) => each[what]);
/** Waits until a frame was told so many times to run a program, or of something else, however busy the computer is. */
const handed = async (made: MadeUp[], count = 1, what: keyof Asked = 'run') => {
  for (const end = performance.now() + LONG * 1000; !made[0] || of(made[0], what).length < count; await after(1)) assert.ok(performance.now() < end, `the frame was not told of it: ${what}`);
};

test('nothing is said to the frame before it says that it is ready', async () => {
  const { made, run } = rig();
  const going = run(says('hello\n'), never());
  await null;
  assert.equal(made.length, 1, 'it is opened as the first program is run');
  assert.deepEqual(made[0]!.asked, []);
  const came = await going;
  assert.deepEqual({ ...came, ms: 0 }, { stage: 'run', output: 'hello\n', errors: '', exit: 0, ms: 0, stopped: null, by: { name: 'something', where: 'page' } });
});

test('each run has a worker of its own, and the next is begun as soon as one is taken', async () => {
  const { made, run } = rig(LANGUAGE, {}, { runs: 0.1 });
  run.ready!();
  run.ready!();
  await handed(made, 1, 'make');
  assert.equal(of(made[0], 'make').length, 1, 'one is kept ready');
  const going = run('', never());
  await handed(made);
  const begun = of(made[0], 'make');
  assert.equal(begun.length, 2, 'the next is begun while the first still runs');
  assert.deepEqual(of(made[0], 'run'), [begun[0]]);
  await going;
  await run(says('two'), never());
  assert.deepEqual(of(made[0], 'run'), begun, 'and is what the next program runs in');
  assert.equal(new Set(of(made[0], 'make')).size, 3, 'no number is used twice');
});

test('a message that names another run, or none, or has the wrong shape is let go', async () => {
  const { made, run } = rig();
  const stop = new AbortController();
  const [one, two] = [run('', stop.signal), run('', stop.signal)];
  await handed(made, 2);
  const [first, second] = of(made[0], 'run') as number[];
  const say = made[0]!.says;
  say({ of: first, output: 'first' });
  say({ of: second, output: 'second' });
  for (const wrong of [null, 'output', 7, [], {}, { output: 'x' }, { of: 999, output: 'x' }, { of: String(first), output: 'x' }, { of: first }, { of: first, output: { html: '<b>x</b>' } }, { of: first, errors: 7 }, { of: first, cut: 'yes' }, { of: first, over: true }, { of: first, over: { exit: 0 } }, { of: first, over: { exit: 'x', ms: 1, broke: null } }, { of: first, over: { exit: 0, ms: Infinity, broke: null } }]) say(wrong);
  say({ of: first, over: { exit: 3, ms: 0, broke: null } });
  say({ of: first, output: 'late' });
  say({ of: second, over: { exit: 0, ms: 0, broke: null } });
  assert.deepEqual([await one, await two].map(({ output, errors, exit, cut }) => ({ output, errors, exit, cut })), [{ output: 'first', errors: '', exit: 3, cut: undefined }, { output: 'second', errors: '', exit: 0, cut: undefined }]);
});

test('what a program prints is told as it is, errors apart, with that it was cut and what ended its worker', async () => {
  const { run } = rig();
  const came = await run('{"output":"<b>a</b>"}\n{"errors":"no"}\n{"cut":true}\n{"broke":"out of memory"}', never());
  assert.deepEqual([came.output, came.errors, came.cut, came.exit], ['<b>a</b>', 'no\nThis ended what ran it: out of memory\n', true, 1]);
});

test('a program is stopped when somebody stops it: what it printed is kept, and the next runs at once', async () => {
  const { made, run } = rig();
  const stop = new AbortController();
  const going = run('{"output":"before\\n"}', stop.signal);
  await handed(made);
  stop.abort();
  const came = await going;
  assert.deepEqual([came.stopped, came.output, came.exit], [STOPPED, 'before\n', null]);
  assert.deepEqual(of(made[0], 'end'), [of(made[0], 'run')[0]]);
  assert.equal((await run(says('next'), never())).output, 'next');
  assert.equal(made.length, 1, 'the frame that answers is kept');
});

test('a program that never ends is ended as its time is over, by the page’s own clock', async () => {
  const { made, run } = rig(LANGUAGE, {}, { runs: 0.1 });
  const at = performance.now();
  const came = await run('{"output":"on and on"}', never());
  assert.deepEqual([came.stopped, came.output, came.exit], ['It ran longer than 0.1 seconds.', 'on and on', null]);
  // Not too early, and as late as the computer is, but never longer than it was waited for.
  assert.ok(came.ms >= 95 && came.ms <= performance.now() - at, String(came.ms));
  assert.equal((await run(says('next'), never())).output, 'next');
  assert.equal(made.length, 1);
});

test('one that is stopped while what runs it still begins is not run at all, and its worker is ended', async () => {
  const { made, run } = rig();
  const stop = new AbortController();
  const going = run(says('never'), stop.signal);
  await null;
  stop.abort();
  assert.deepEqual([(await going).stopped, (await going).output], [STOPPED, '']);
  await handed(made, 1, 'end');
  assert.deepEqual(of(made[0], 'run'), []);
  assert.deepEqual(of(made[0], 'end'), [of(made[0], 'make')[0]]);
});

test('a frame that does not end a program is taken away whole, and the next program runs in a new one', async () => {
  const { made, run } = rig(LANGUAGE, { silent: ['end'], once: true }, { ended: 0.05 });
  const stop = new AbortController();
  const going = run('{"output":"kept"}', stop.signal);
  await handed(made);
  const [at] = [performance.now(), stop.abort()];
  const came = await going;
  const took = performance.now() - at;
  assert.ok(took >= 45 && took < (LONG * 1000) / 2, `it is given its time to end the program, and no more: ${took}`);
  assert.deepEqual([came.stopped, came.output, made[0]!.isClosed], [STOPPED, 'kept', true]);
  assert.equal(made.length, 2, 'a new one is opened at once, before it is asked for');
  made[0]!.says({ of: of(made[0], 'run')[0], output: 'a ghost' });
  assert.equal((await run(says('next'), never())).output, 'next');
  assert.equal(made[1]!.isClosed, false);
});

test('a program that ran beside one whose frame was taken away says so, and keeps what it printed', async () => {
  const { made, run } = rig(LANGUAGE, { silent: ['end'], once: true }, { ended: 0.05 });
  const stop = new AbortController();
  const both = [run('{"output":"one"}', stop.signal), run('{"output":"two"}', never())];
  await handed(made, 2);
  stop.abort();
  const [one, two] = await Promise.all(both);
  assert.equal(one!.stopped, STOPPED);
  assert.deepEqual([two!.output, two!.stopped], ['two', 'It ended with another program, which had to be taken away with the frame both ran in.']);
});

test('where the browser ended the frame a program ran in, that is said long before its time is over, with what it printed, and the next runs at once', async () => {
  const { made, run } = rig(LANGUAGE, {}, { silent: 0.1 });
  const going = run('{"output":"before\\n"}', never());
  await handed(made);
  const at = performance.now();
  made[0]!.isGone = true;
  const came = await going;
  assert.ok(performance.now() - at < (LONG * 1000) / 2);
  assert.deepEqual([came.stopped, came.output, came.exit, made[0]!.isClosed], [GONE, 'before\n', null, true]);
  assert.equal(made.length, 2, 'another is opened at once');
  assert.equal((await run(says('next'), never())).output, 'next');
  assert.equal(made.length, 2);
});

test('of several that ran in it, none is said to be the one that took the memory', async () => {
  const { made, run } = rig(LANGUAGE, {}, { silent: 0.1 });
  const both = [run('', never()), run('', never())];
  await handed(made, 2);
  made[0]!.isGone = true;
  assert.deepEqual((await Promise.all(both)).map((one) => one.stopped), [GONE_TOO, GONE_TOO]);
});

test('a program whose frame answers is left to run until its time is over, however long it says nothing', async () => {
  const { run: short } = rig(LANGUAGE, {}, { runs: 0.4, silent: 0.1 });
  assert.equal((await short('', never())).stopped, 'It ran longer than 0.4 seconds.');
  // How often it is asked in that time is the computer's doing: here it is asked for as long as it takes.
  const { made, run } = rig(LANGUAGE, {}, { silent: 0.1 });
  const stop = new AbortController();
  const going = run('', stop.signal);
  await handed(made, 12, 'asks');
  stop.abort();
  assert.equal((await going).stopped, STOPPED, 'it was asked more often than one that is silent is, and was left to run');
  const asked = made[0]!.asked.length;
  await after(80);
  assert.equal(made[0]!.asked.length, asked, 'and once nothing runs, no more');
});

test('one whose time is over as its frame falls silent is told of memory too, and one that somebody stops then is only stopped', async () => {
  const late = rig(LANGUAGE, {}, { runs: 0.1, ended: 0.05 });
  const going = late.run('', never());
  await handed(late.made);
  late.made[0]!.isGone = true;
  assert.equal((await going).stopped, 'It ran longer than 0.1 seconds, and what it ran in no longer answered: it may have taken more memory than the browser gives.');
  const byHand = rig(LANGUAGE, {}, { ended: 0.05 });
  const stop = new AbortController();
  const stopping = byHand.run('', stop.signal);
  await handed(byHand.made);
  byHand.made[0]!.isGone = true;
  stop.abort();
  assert.equal((await stopping).stopped, STOPPED);
});

test('a frame that the browser ended while nothing ran in it is not said of the next program, which runs in another', async () => {
  const { made, run } = rig(LANGUAGE, {}, { silent: 0.1 });
  await run(says('one'), never());
  // The worker kept for the next is ready: the frame says so as soon as it was told to make it.
  await handed(made, 2, 'make');
  await after(20);
  made[0]!.isGone = true;
  const came = await run(says('two'), never());
  assert.deepEqual([came.output, came.exit, came.stopped, made.length], ['two', 0, null, 2]);
  assert.deepEqual(of(made[0], 'text'), [says('one')], 'it was handed to the new one alone');
});

test('a frame that never says it is ready is said to be missing, in a sentence, and is tried again as the next program is run', async () => {
  const { made, run } = rig(LANGUAGE, { silent: ['ready'], once: true }, { loaded: 0.05 });
  await assert.rejects(run(says('x'), never()), /did not open\. Open Moonforge again, and .* \.\/moonforge build\.$/);
  assert.deepEqual([made.length, made[0]!.isClosed], [1, true]);
  assert.equal((await run(says('again'), never())).output, 'again');
});

test('a frame that is ready before the browser says its page is there is left where it is', async () => {
  const { made, run } = rig(LANGUAGE, {}, { loaded: 0.05 });
  run.ready!();
  await after(120);
  assert.deepEqual([made.length, made[0]!.isClosed], [1, false]);
});

test('a frame whose workers never begin is taken away too', async () => {
  const { made, run } = rig(LANGUAGE, { silent: ['make'], once: true }, { ready: 0.05 });
  await assert.rejects(run(says('x'), never()), /did not open/);
  assert.equal(made[0]!.isClosed, true);
  assert.equal((await run(says('again'), never())).output, 'again');
});

test('a language may bring its own worker, with the bytes it begins with, which are asked for once', async () => {
  let asks = 0;
  const files = { 'core.wasm': new Uint8Array([0, 97, 115, 109]) };
  const { made, run } = rig({ by: 'a language 3.1', begins: () => ((asks += 1), Promise.resolve({ script: 'its worker', files })) });
  await run(says('one'), never());
  assert.deepEqual((await run(says('two'), never())).by, { name: 'a language 3.1', where: 'page' });
  assert.equal(asks, 1);
  const kept = made[0]!.asked.filter((one) => one.keep !== undefined);
  assert.deepEqual(kept.map(({ script, files: given }) => [script, given]), [['its worker', files]]);
  assert.ok(made[0]!.asked.filter((one) => one.make !== undefined).every((one) => one.of === kept[0]!.keep));
  const brought = rig({ by: 'x', begins: () => Promise.resolve({ starts: 'begins.mjs', files }) });
  await brought.run(says('one'), never());
  const [one] = brought.made[0]!.asked.filter((each) => each.keep !== undefined);
  assert.deepEqual([one?.script, one?.starts, one?.files], [undefined, 'begins.mjs', files], 'or name the file that begins it');
});

test('a worker that cannot begin says why, and one that could not be fetched is asked for again', async () => {
  let isThere = false;
  const { made, run } = rig({ by: 'x', begins: () => (isThere ? Promise.resolve({ script: 'x' }) : Promise.reject(new Error('Its files are not here.'))) });
  await assert.rejects(run(says('x'), never()), /^Error: Its files are not here\.$/);
  isThere = true;
  assert.equal((await run(says('there'), never())).output, 'there');
  const none = rig(LANGUAGE, { silent: ['make'] });
  const going = none.run('', never());
  // Its own, and the one begun ahead for the next: that one would be waited for, too.
  await handed(none.made, 2, 'make');
  for (const each of of(none.made[0], 'make')) none.made[0]!.says({ of: each, none: 'no memory' });
  await assert.rejects(going, /could not start: no memory/);
  assert.equal(made.length, 1);
});

test('a language may turn the whole program into what its worker runs, or say at once what came of it', async () => {
  const wrong: Came = { stage: 'build', output: '', errors: 'line 1: what is this?', exit: 1, ms: 2, stopped: null };
  const { made, run } = rig({ by: 'its translator', runs: (text) => (text === 'wrong' ? wrong : Promise.resolve(says(text.toUpperCase()))) });
  assert.equal((await run('loud', never())).output, 'LOUD');
  const at = made[0]!.asked.length;
  assert.deepEqual(await run('wrong', never()), { ...wrong, by: { name: 'its translator', where: 'page' } });
  assert.equal(made[0]!.asked.filter((one) => one.run !== undefined).length, 1, `nothing was run for it: ${at}`);
});

/** A page of a browser's, as far as a frame is held in it. */
function pageMadeUp() {
  const heard = new Set<(event: unknown) => void>();
  const posted: unknown[] = [];
  const attributes: Record<string, string> = {};
  const frame = { hidden: false, src: '', isIn: false, contentWindow: { postMessage: (said: unknown, to: string) => void posted.push([said, to]) }, setAttribute: (name: string, value: string) => void (attributes[name] = value), addEventListener: () => {}, remove: () => void (frame.isIn = false) };
  const page = {
    addEventListener: (_: string, one: (event: unknown) => void) => void heard.add(one),
    removeEventListener: (_: string, one: (event: unknown) => void) => void heard.delete(one),
    document: { createElement: () => frame, body: { append: () => void (assert.equal(heard.size, 1, 'the page listens before the frame is opened'), (frame.isIn = true)) } },
  };
  return { page: page as unknown as Window, frame, attributes, posted, heard, comes: (event: unknown) => heard.forEach((one) => one(event)) };
}

test('the frame has no origin, and only what the frame itself says is heard', () => {
  const { page, frame, attributes, posted, heard, comes } = pageMadeUp();
  const said: unknown[] = [];
  const opened = frameOn(page, './runner.html')((one) => void said.push(one), () => {});
  assert.deepEqual([attributes, frame.src, frame.hidden, frame.isIn], [{ sandbox: 'allow-scripts' }, './runner.html', true, true]);
  comes({ source: {}, origin: 'null', data: 'another frame with no origin' });
  comes({ source: null, origin: 'null', data: 'from nowhere' });
  comes({ source: frame.contentWindow, origin: 'https://example.com', data: 'the frame gone elsewhere' });
  comes({ source: frame.contentWindow, origin: 'null', data: 'the frame' });
  assert.deepEqual(said, ['the frame']);
  opened.post({ end: 1 });
  assert.deepEqual(posted, [[{ end: 1 }, '*']]);
  opened.close();
  assert.deepEqual([frame.isIn, heard.size], [false, 0]);
});
