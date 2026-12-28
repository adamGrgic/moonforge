// Two or three windows on one server, of which one deletes what another has open. The server is played as shared.test.ts plays it; the
// windows are the app's own link.ts, places.ts, bench.ts, deleted.ts and lost.ts, put together as main.tsx does. There is no page: what the
// keyboard does as something is lost is in keyboard.test.ts, and that a browser does so is seen in a page alone.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Bench } from './bench.ts';
import { moveIn } from './changing.ts';
import { Deleted } from './deleted.ts';
import { type Held, type Left, letGo as lets, type Letting } from './keyboard.ts';
import { BACK, lostSaid, sayLost, takenSaid } from './lost.ts';
import type { Part } from './places.ts';
import { keptIn, Places, shipped, treeIn } from './places.ts';

const tick = () => new Promise((then) => setImmediate(then));
/** Until all that was sent is answered and told. */
const quiet = async () => {
  for (let n = 0; n < 300; n += 1) await tick();
};
/** Each window is a page of its own, by the id its module makes. */
const PAGES = (await Promise.all([1, 2, 3].map((n) => import(`./ask/link.ts?lost=${n}`)))) as (typeof import('./ask/link.ts'))[];

/** The app's server, as far as what is kept. */
function served() {
  const files = new Map<string, string>();
  const streams: { onmessage?: (said: { data: string }) => void }[] = [];
  let held: (() => void)[] | null = null;
  globalThis.EventSource = class {
    static OPEN = 1;
    readyState = 1;
    onmessage?: (said: { data: string }) => void;
    constructor() {
      streams.push(this);
    }
  } as unknown as typeof EventSource;
  globalThis.fetch = (async (path: string, { headers, body }: { headers: Record<string, string>; body: string }) => {
    // What one page sends is let through only later: the others' news is heard before it.
    if (held && headers['x-page'] === slow && (!only || path.endsWith(only))) await new Promise<void>((then) => held!.push(then));
    await tick();
    const key = path.slice('/api/kept/'.length);
    files.set(key, body);
    const data = JSON.stringify({ key, value: body, by: headers['x-page'] });
    void tick().then(() => streams.forEach((one) => one.onmessage?.({ data })));
    return { ok: true, status: 200, json: async () => ({ written: true }) };
  }) as unknown as typeof fetch;
  let slow = '';
  let only: string | null = null;
  /** A window as main.tsx has it: `see`, one of one panel. */
  const window = ({ see = false, listedWithin = 1 } = {}) => {
    const kept = PAGES[streams.length]!.keptThere(Object.fromEntries(files));
    const places = new Places(kept, [], { follows: see });
    const bench = new Bench(keptIn(kept, places.part.id), places.part.begins, { follows: see, ships: shipped(places.part) });
    kept.listen!((key) => void (key === 'moonforge.workspaces' && places.again()));
    let open = places.part.id;
    places.listen(() => {
      if (places.part.id === open) return;
      open = places.part.id;
      bench.enter(keptIn(kept, open), places.part.begins, shipped(places.part));
    });
    const treeOf = (part: Part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part));
    const deleted = new Deleted(places, treeOf);
    const shown = new Map<number, { text: string; ms: number; kind?: string; action?: { label: string; run: () => void } }>();
    const letGo: (readonly string[] | null)[] = [];
    let last = 0;
    const box = { writes: null as string | null, keys: null as ((gone: readonly string[] | null) => Held | null) | null };
    if (!see) {
      bench.writes = () => box.writes;
      sayLost({
        places,
        bench,
        deleted,
        notices: { add: (text, options) => (shown.set((last += 1), { text, ...options }), last), dismiss: (id) => shown.delete(id) },
        letGo: (gone) => (letGo.push(gone), typing?.(), box.keys ? box.keys(gone) : undefined),
        open: (part, at, left) => {
          if (part !== places.part.id) places.goTo(part);
          if (at !== null) bench.open(at);
          lefts.push(left);
        },
        listedWithin,
      });
    }
    let typing: (() => void) | undefined;
    const lefts: (Left | null)[] = [];
    return {
      kept, places, bench, deleted, treeOf, letGo, box, lefts,
      said: () => [...shown.values()].map((one) => one.text),
      notices: () => [...shown.values()],
      /** Presses the button of the only notice, which takes it away. */
      press: () => {
        assert.equal(shown.size, 1);
        const [id, one] = [...shown][0]!;
        assert.equal(one.action?.label, BACK);
        shown.delete(id);
        one.action!.run();
      },
      /** What is written as the box loses the keyboard: a word half composed, which the browser hands over then. */
      asItGoes: (does: () => void) => void (typing = does),
      at: () => [places.workspace.name, places.project.name, places.part.name, bench.code?.name ?? null],
    };
  };
  return {
    window,
    /** From now on what a window sends, or of that only what is kept by one name, is not there yet as the others are told of things. */
    holds: async (from: ReturnType<typeof window>, name: string | null = null) => {
      only = name;
      const was = globalThis.fetch;
      // Its page is known by what it sends next.
      globalThis.fetch = ((path: string, asked: { headers: Record<string, string>; body: string }) => ((slow = asked.headers['x-page']!), was(path, asked as RequestInit))) as typeof fetch;
      from.kept.write('moonforge.sky', 'one');
      await quiet();
      globalThis.fetch = was;
      held = [];
    },
    lets: () => {
      const all = held ?? [];
      held = null;
      for (const then of all) then();
    },
    kept: (key: string) => files.get(key),
  };
}

const LAST = 'print("before")\nprint("after")\n';
/** A workspace of one's own with a project of two parts, the first with two files, a folder and a lesson in it. The first window writes in
 *  two.py, the second is in the same part, and the third has another part open. */
async function three(listedWithin?: number) {
  const server = served();
  const first = server.window({ listedWithin });
  await quiet();
  const space = first.places.addWorkspace('Space');
  const project = first.places.addProject('Mine');
  const part = first.places.part;
  first.places.renamePart('First');
  const beside = first.places.addPart('Second', project.id, false);
  const { tree } = first.bench;
  const one = tree.add('program', 'one.py', null, { text: 'print(1)\n' });
  const two = tree.add('program', 'two.py', null);
  const lesson = tree.addLesson({ title: 'Loops', text: 'What a loop is.', files: [{ kind: 'program', text: 'print(3)\n' }] });
  const folder = tree.get(lesson.in)!;
  const words = tree.children(folder.id).find((each) => each.kind === 'lesson')!;
  first.bench.open(two.id);
  first.bench.write(two.id, 'print("before")\n');
  await quiet();
  const second = server.window();
  const third = server.window();
  third.places.goTo(beside.id);
  third.bench.tree.add('program', 'other.py', null);
  await quiet();
  first.places.goTo(part.id);
  first.bench.open(two.id);
  await quiet();
  assert.deepEqual([first.at(), third.at()], [['Space', 'Mine', 'First', 'two.py'], ['Space', 'Mine', 'Second', 'other.py']]);
  return { server, first, second, third, space, project, part, beside, one, two, folder, lesson, words };
}
type On = Awaited<ReturnType<typeof three>>;
const gone = (came: unknown): (() => void) => (assert.equal(typeof came, 'function', String(came)), came as () => void);

/** What the second window deletes, what the first is told is gone, what it has open then, and what it had. */
const KINDS: readonly { what: string; name: string; before?: (on: On) => void; goes: (on: On) => unknown; open: (on: On) => string; elsewhere: (on: On) => boolean }[] = [
  { what: 'the file one writes in', name: 'two.py', goes: (on) => on.second.deleted.remove(on.part, on.two.id), open: (on) => on.two.id, elsewhere: (on) => on.first.bench.code!.id !== on.two.id },
  { what: 'the lesson one reads', name: 'Loops', before: (on) => on.first.bench.open(on.words.id), goes: (on) => on.second.deleted.remove(on.part, on.folder.id), open: (on) => on.words.id, elsewhere: (on) => !on.first.bench.tree.get(on.words.id) },
  { what: 'the part', name: 'First', goes: (on) => on.second.deleted.removePlace('part', on.part.id), open: (on) => on.two.id, elsewhere: (on) => on.first.places.part.id === on.beside.id },
  { what: 'the project', name: 'Mine', goes: (on) => on.second.deleted.removePlace('project', on.project.id), open: (on) => on.two.id, elsewhere: (on) => on.first.places.project.name === 'First project' },
  { what: 'the workspace', name: 'Space', goes: (on) => on.second.deleted.removePlace('workspace', on.space.id), open: (on) => on.two.id, elsewhere: (on) => on.first.places.workspace.name === 'AI Fundamentals' },
];

for (const { what, name, before, goes, open, elsewhere } of KINDS) {
  test(`${what}, deleted by another window, is said once and until it is closed, and Put it back opens it again with the last that was written`, async () => {
    const on = await three();
    const { first, second, third } = on;
    before?.(on);
    first.bench.write(on.two.id, LAST);
    // The third is in the part beside, or where that goes too, in another workspace.
    if (what === 'the project' || what === 'the workspace') third.places.goTo('loop');
    await quiet();
    gone(goes(on));
    await quiet();
    assert.ok(elsewhere(on), 'the window goes where it went before');
    assert.deepEqual(first.notices().map(({ text, ms, action }) => [text, ms, action?.label]), [[lostSaid(name), 0, BACK]]);
    assert.deepEqual(second.said(), [], 'the window that deleted it has its own notice, with Undo');
    assert.deepEqual([third.said(), third.letGo], [[], []], 'another has something else open');
    first.press();
    await quiet();
    assert.deepEqual([first.places.part.id, first.bench.chosen], [on.part.id, open(on)]);
    assert.deepEqual([first.bench.codeOf(on.two.id), on.server.kept(`moonforge.p.${on.part.id}.code.${on.two.id}`)], [LAST, LAST]);
    assert.deepEqual([first.said(), first.deleted.list()], [[], []]);
    assert.ok(second.places.partOf(on.part.id) && second.treeOf(on.part).get(on.two.id), 'and it is there in the other window too');
  });

  test(`${what}, put back by the window that deleted it, takes the notice away, and nothing is there twice`, async () => {
    const on = await three();
    const { first, second } = on;
    before?.(on);
    const undo = gone(goes(on));
    await quiet();
    const { action } = first.notices()[0]!;
    undo();
    await quiet();
    assert.deepEqual(first.said(), []);
    const all = () => JSON.stringify([first, second].map((one) => one.places.workspaces.map((space) => [space.id, space.projects.map((each) => [each.id, each.parts.map((part) => [part.id, one.treeOf(part).all.map(({ id }) => id)])])])));
    const was = all();
    // Pressed all the same, as in the moment before the news is here.
    action!.run();
    await quiet();
    assert.equal(all(), was);
    assert.deepEqual(first.said(), ['That is not in the list any more: it was put back since, or others were deleted after it.']);
  });

  test(`${what}, deleted by the window itself, has no other notice than its own`, async () => {
    const on = await three();
    before?.(on);
    gone(goes({ ...on, second: on.first }));
    await quiet();
    assert.deepEqual([on.first.said(), on.first.letGo], [[], []]);
  });
}

test('what was typed and not sent yet as the deletion is heard is there once it is put back, a word half composed and words not in the lesson too', async () => {
  for (const kind of ['the file', 'the part'] as const) {
    const on = await three();
    const { first, second, server, part, two, words } = on;
    await server.holds(first);
    first.bench.write(two.id, 'print("not sent")\n');
    const writing = { from: 'What a loop is.', at: 0, add: true, words: 'More of it, not done.' };
    first.bench.keepWriting(words.id, null, writing);
    first.asItGoes(() => first.bench.write(two.id, 'print("not sent")\nprint("composed")\n'));
    gone(kind === 'the file' ? second.deleted.remove(part, two.id) : second.deleted.removePlace('part', part.id));
    await quiet();
    assert.deepEqual(first.said(), [lostSaid(kind === 'the file' ? 'two.py' : 'First')]);
    assert.equal(server.kept(`moonforge.p.${part.id}.code.${two.id}`), 'print("before")\n', 'it was not there as the deletion was told');
    server.lets();
    await quiet();
    first.press();
    await quiet();
    assert.equal(first.bench.code!.id, two.id);
    for (const one of [first, second]) assert.equal(one.treeOf(part).words(two.id), 'print("not sent")\nprint("composed")\n', kind);
    assert.deepEqual(first.bench.writingsOf(words.id), [writing]);
  }
});

test('the keyboard is let go of before anything takes the place of what is gone: of that file alone, or of all in the part', async () => {
  const on = await three();
  const seen: unknown[] = [];
  on.first.asItGoes(() => seen.push([on.first.places.part.id === on.part.id, on.first.bench.code!.id === on.two.id]));
  gone(on.second.deleted.remove(on.part, on.two.id));
  await quiet();
  on.first.bench.open(on.one.id);
  on.first.asItGoes(() => seen.push([on.first.places.part.id === on.part.id, on.first.bench.code!.id === on.one.id]));
  gone(on.second.deleted.removePlace('part', on.part.id));
  await quiet();
  assert.deepEqual(on.first.letGo, [[on.two.id], null]);
  assert.deepEqual(seen, [[true, true], [true, true]]);
  assert.deepEqual(on.first.said(), [lostSaid('two.py'), lostSaid('First')]);
});

test('a file written in a panel beside the one that was opened last is said too, and is the one that is opened again', async () => {
  const on = await three();
  const { first, second } = on;
  first.bench.open(on.words.id);
  first.box.writes = on.one.id;
  gone(second.deleted.remove(on.part, on.one.id));
  await quiet();
  assert.deepEqual([first.said(), first.letGo], [[lostSaid('one.py')], [[on.one.id]]]);
  first.box.writes = null;
  first.press();
  assert.equal(first.bench.chosen, on.one.id);
});

test('nothing is said of what this window has not open, nor of what is moved to another part, nor in a window of one panel', async () => {
  const on = await three();
  const { first, second } = on;
  gone(second.deleted.remove(on.part, on.one.id));
  gone(second.deleted.remove(on.part, on.folder.id));
  gone(second.deleted.removePlace('part', on.beside.id));
  await quiet();
  assert.deepEqual([first.said(), first.letGo], [[], []]);
  const [other] = on.space.projects[0]!.parts;
  gone(moveIn(second.treeOf, on.part, on.two.id, other!, null));
  await quiet();
  await new Promise((then) => setTimeout(then, 20));
  assert.ok(first.treeOf(other!).get(on.two.id));
  assert.deepEqual(first.said(), [], 'moved, it is in the tree still');

  const server = served();
  const whole = server.window();
  await quiet();
  const made = whole.places.addPart('Made');
  await quiet();
  const panel = server.window({ see: true });
  assert.equal(panel.places.part.id, made.id);
  gone(whole.deleted.removePlace('part', made.id));
  await quiet();
  assert.equal(panel.places.part.id, whole.places.part.id);
  assert.deepEqual(panel.said(), []);
});

test('a file that only took the place of another, behind a lesson with no code, is not one that somebody has open', async () => {
  const on = await three();
  const { first, second } = on;
  const own = first.bench.tree.add('lesson', 'Notes', null, { text: 'Words.', book: true });
  first.bench.open(own.id);
  await quiet();
  assert.equal(first.bench.code!.id, on.two.id);
  gone(second.deleted.remove(on.part, on.two.id));
  await quiet();
  assert.deepEqual(first.said(), []);
  gone(second.deleted.remove(on.part, own.id));
  await quiet();
  assert.deepEqual(first.said(), [lostSaid('Notes')]);
});

test('where what it was in went too, the press says what to put back first and stays there to be pressed again', async () => {
  const on = await three();
  const { first, second } = on;
  gone(second.deleted.remove(on.part, on.two.id));
  gone(second.deleted.removePlace('part', on.part.id));
  await quiet();
  const [file, part] = first.notices();
  assert.deepEqual([file!.text, part!.text], [lostSaid('two.py'), lostSaid('First')]);
  file!.action!.run();
  const says = 'two.py is not back. The part First it was in was deleted too: put First back first.';
  assert.ok(first.notices().some((one) => one.text === says && one.ms === 0 && one.action?.label === BACK));
  part!.action!.run();
  await quiet();
  assert.equal(first.places.part.id, on.part.id);
  first.notices().find((one) => one.text === says)!.action!.run();
  await quiet();
  assert.equal(first.bench.code!.id, on.two.id);
});

test('what is gone with no line in the list, as by the Undo of what made it, is said too, with nothing to press', async () => {
  const on = await three();
  const { first, second } = on;
  gone(second.places.removePart(on.part.id));
  await quiet();
  await new Promise((then) => setTimeout(then, 20));
  assert.deepEqual(first.notices().map(({ text, ms, action }) => [text, ms, action]), [[takenSaid('First'), 0, undefined]]);
  second.places.putBack(second.places.gone.at(-1)!);
  await quiet();
  assert.deepEqual(first.said(), [], 'and it goes as the part is back');
});

/** The box a window writes in, with the keyboard in it and the caret at a place, and the keys that come in, heard by the app's own `letGo`.
 *  What the page draws is drawn frame by frame, by hand. */
function writesIn(on: ReturnType<ReturnType<typeof served>['window']>, id: string, text: string, caret: number) {
  const body = {};
  const box = {
    tagName: 'TEXTAREA', value: text, selectionStart: caret, selectionEnd: caret,
    matches: () => true, getAttribute: () => null,
    closest: (which: string) => (which === '[data-writes]' ? { getAttribute: () => id } : null),
    blur: () => void (has = body),
  };
  let has: object = box;
  const heard = new Set<(event: object) => void>();
  let waiting: (() => void)[] = [];
  const letting = {
    page: { get activeElement() { return has; }, body },
    hears: { addEventListener: (what: string, one: (event: object) => void) => void (what === 'keydown' && heard.add(one)), removeEventListener: (_: string, one: (event: object) => void) => void heard.delete(one) },
    frame: (then: () => void) => void waiting.push(then),
    now: () => 0,
  } as unknown as Letting;
  on.box.writes = id;
  on.box.keys = (gone) => ((on.box.writes = null), lets(gone, letting));
  return {
    /** Keys pressed one after another; none of them does anything on the page. */
    types: (...keys: string[]) => {
      for (const key of keys) {
        let does = true;
        for (const one of [...heard]) one({ key, preventDefault: () => void (does = false), stopImmediatePropagation: () => {} });
        assert.equal(does, false, key);
      }
    },
    draws: () => {
      for (let n = 0; n < 2; n += 1) {
        const now = waiting;
        waiting = [];
        now.forEach((then) => then());
      }
    },
  };
}

test('what is typed from the deletion on until its notice is drawn is there after Put it back, in its order and at the caret, and nowhere else', async () => {
  for (const { what, name, goes } of KINDS) {
    if (what === 'the lesson one reads') continue;
    const on = await three(60_000);
    const { first, second, server, part, one, two, beside } = on;
    const keys = writesIn(first, two.id, 'print("before")\n', 'print("bef'.length);
    await server.holds(second, 'moonforge.deleted');
    gone(goes(on));
    await quiet();
    assert.deepEqual([first.said(), first.letGo.length], [[], 1], 'it is gone, and the list of what was deleted is not here yet');
    keys.types('a', ' ', 'x', 'Backspace', 'Enter', 'b');
    await quiet();
    server.lets();
    await quiet();
    assert.deepEqual(first.said(), [lostSaid(name)]);
    keys.types('c');
    keys.draws();
    keys.types('n', 'o', ' ', 'Enter');
    const now = 'print("befa \nbcore")\n';
    await quiet();
    first.press();
    await quiet();
    assert.equal(first.bench.code!.id, two.id);
    for (const each of [first, second]) {
      assert.equal(each.treeOf(part).words(two.id), now, what);
      assert.equal(each.treeOf(part).words(one.id), 'print(1)\n', what);
    }
    const others = first.places.workspaces.flatMap((space) => space.projects.flatMap((each) => each.parts)).flatMap((each) => first.treeOf(each).all.filter(({ id }) => id !== two.id).map(({ id }) => first.treeOf(each).words(id)));
    assert.ok(first.places.partOf(beside.id) && others.length > 3 && !others.some((text) => /befa|bcore/.test(text)), what);
    assert.deepEqual(first.lefts, [{ id: two.id, text: now, start: 'print("befa \nbc'.length, end: 'print("befa \nbc'.length, view: null }], 'and the caret is after the last of it');
  }
});

test('so it is with a code cell of the page and its empty lines, a lesson’s words in their editor or on the page, and a block of code in the lesson', async () => {
  const LESSON = 'What a loop is.\n\n```asm\nli t0, 5\n```\n\nAnd its end.\n';
  type Way = { what: string; id: (on: On) => string; before?: (on: On) => void; box: string; caret: number; came: string; words?: string };
  const ways: Way[] = [
    { what: 'a code cell', id: (on) => on.two.id, box: 'print("before")\n\n\n', caret: 15, came: 'print("before")!?\n' },
    { what: 'the lesson as a file', id: (on) => on.words.id, box: LESSON, caret: 4, came: LESSON.replace('What', 'What!?') },
    { what: 'a block of the lesson', id: (on) => on.words.id, box: 'li t0, 5\n\n\n', caret: 8, came: LESSON.replace('5', '5!?') },
    { what: 'words typed in before', id: (on) => on.words.id, before: (on) => void on.first.bench.keepWriting(on.words.id, null, { from: LESSON, at: 0, add: true, words: 'More' }), box: 'More', caret: 4, came: LESSON, words: 'More!?' },
    { what: 'words just opened', id: (on) => on.words.id, box: 'And its end.', caret: 12, came: LESSON, words: 'And its end.!?' },
  ];
  for (const { what, id, before, box, caret, came, words } of ways) {
    const on = await three(60_000);
    const { first, second, server, part } = on;
    first.bench.write(on.words.id, LESSON);
    before?.(on);
    const keys = writesIn(first, id(on), box, caret);
    await quiet();
    await server.holds(second, 'moonforge.deleted');
    gone(second.deleted.removePlace('part', part.id));
    await quiet();
    keys.types('!', '?');
    server.lets();
    await quiet();
    first.press();
    await quiet();
    assert.equal(first.treeOf(part).words(id(on)), came, what);
    assert.deepEqual(first.bench.writingsOf(on.words.id).map((one) => one.words), words === undefined ? [] : [words], what);
    assert.deepEqual([first.lefts[0]?.id, first.lefts[0]?.start], [id(on), caret + 2], what);
  }
});

test('where the other window puts it back before the notice is here, what was typed until then is in it, and nothing is said', async () => {
  const on = await three(60_000);
  const { first, second, server, part, two } = on;
  const keys = writesIn(first, two.id, 'print("before")\n', 0);
  await server.holds(second, 'moonforge.deleted');
  const undo = gone(second.deleted.remove(part, two.id));
  await quiet();
  keys.types('#');
  server.lets();
  undo();
  await quiet();
  keys.types('?');
  assert.deepEqual(first.said(), []);
  for (const each of [first, second]) assert.equal(each.treeOf(part).words(two.id), '#print("before")\n');
});

test('the page has it said in every whole window, and each box of a file, a lesson or a step says whose it is', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  assert.match(read('./main.tsx'), /if \(!SEE\) \{\n {6}bench\.writes = \(\) => writtenAt\(document\.activeElement\);\n {6}sayLost\(\{/);
  assert.match(read('./main.tsx'), /notices: app\.toasts,\n {8}letGo,/);
  assert.match(read('./main.tsx'), /if \(one && \(left \|\| isCode\(one\)\)\) landIn\(one\.id, left, inFront\);\n {10}else landOn\(part, inFront\);\n {10}\/\/ [^\n]*\n {10}seeLesson\(\);/, 'and what is put back takes the keyboard, and is in front on a phone');
  const marked: readonly [string, readonly string[]][] = [
    ['./panels.tsx', ['assembly.id', 'shader.id', 'lesson.id', 'lesson.id']],
    ['./programview.tsx', ['source.id']],
    ['./engine/panels.tsx', ['recipe.id', 'recipe.id']],
    ['./notebookview.tsx', ['home || undefined', 'piece.file ?? undefined']],
  ];
  for (const [path, all] of marked) assert.deepEqual([...read(path).matchAll(/data-writes=\{([^}]*)\}/g)].map((one) => one[1]).sort(), [...all].sort(), path);
});
