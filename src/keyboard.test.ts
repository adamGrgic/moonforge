// Where the keyboard is once what had it is gone, which menu a line has, and where a key is of a line (what each does there is in
// placecommands.test.ts). No test here has a page: a few elements stand in for it, which take the keyboard and lose
// it as a browser's do. That the kit's own notice takes its button away so is seen in a page alone.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MoonGlass } from '../../moonglass/src/core/app.ts';
import { dock, group } from '../../moonglass/src/core/dock.ts';
import { beforeLine } from './before.ts';
import { lineOf, projectLine } from './dropping.ts';
import { chosenLines, landIn, landOn, type Landing, leaving, letGo, type Letting, lineContext, menuOf, ON_LINE, repeatsOn, tellChosen, usedTree, writtenAt } from './keyboard.ts';
import { newLine } from './newlessons.ts';
import { sectionLine } from './page.ts';

(globalThis as { CSS?: unknown }).CSS ??= { escape: (text: string) => text };

/** A page with some elements, by name, of which those `folded` take no keyboard, and its frames, gone through by hand. */
function page(drawn: readonly string[], folded: readonly string[] = []) {
  const body = { name: 'body' };
  const there = new Set(drawn);
  let has: object | null = body;
  const elements = new Map(['line', 'front', 'undo', 'code'].map((name) => [name, { name, focus: () => void (there.has(name) && !folded.includes(name) && (has = elements.get(name)!)) }] as const)) as Map<string, { name: string; focus: () => void }>;
  let [time, waiting] = [0, [] as (() => void)[]];
  const asked: string[] = [];
  const on = {
    page: { get activeElement() { return has; }, body, querySelector: (which: string) => (asked.push(which), there.has('line') ? elements.get('line')! : null) },
    frame: (then: () => void) => void waiting.push(then),
    now: () => time,
  } as unknown as Landing;
  return {
    on,
    asked,
    front: () => (there.has('front') ? elements.get('front')! : null) as unknown as HTMLElement | null,
    focus: (name: string) => elements.get(name)!.focus(),
    /** Taken away: the browser gives the keyboard it had to the page itself. */
    gone: (name: string) => (there.delete(name), has === elements.get(name) && (has = body)),
    /** So many frames, of 16 ms each. */
    frames: (count: number) => {
      for (let n = 0; n < count; n++) {
        const now = waiting;
        [waiting, time] = [[], time + 16];
        now.forEach((one) => one());
      }
      return waiting.length;
    },
    has: () => (has as { name: string }).name,
  };
}

test('once Undo is pressed and its notice is gone, the keyboard is on the line of the part, also where the notice leaves slowly', () => {
  for (const slow of [0, 20]) {
    const { on, front, focus, gone, frames, has, asked } = page(['line', 'front', 'undo']);
    focus('undo');
    landOn('p-1', front, on);
    frames(slow);
    assert.equal(has(), 'undo', 'while it is there it keeps it');
    gone('undo');
    assert.equal(has(), 'body');
    assert.equal(frames(1), 0, 'and nothing is waited for after');
    assert.equal(has(), 'line');
    assert.deepEqual(asked, [`.mf-projects [data-line="${lineOf('p-1')}"]`]);
  }
});

test('where the line of the part is gone or folded away, the keyboard is on what the page has in front', () => {
  for (const [drawn, folded] of [[['front'], []], [['line', 'front'], ['line']]] as const) {
    const { on, front, frames, has } = page(drawn, folded);
    landOn('p-1', front, on);
    frames(1);
    assert.equal(has(), 'front');
  }
});

/** A page with boxes, each a file's or a lesson's by its id, or Ask's with none, and what comes in: the keys, the pointer and the keyboard. */
function boxes() {
  const body = { name: 'body' };
  let has: object = body;
  let time = 0;
  const heard = new Map<string, Set<(event: object) => void>>();
  const tell = (what: string, event: object) => [...(heard.get(what) ?? [])].forEach((one) => one(event));
  const box = (name: string, owner: string | null) => {
    const one: { name: string; tagName: string; isConnected: boolean; focus: () => void; blur: () => void; matches: () => boolean; getAttribute: () => null; closest: (which: string) => object | null; onBlur?: () => void } = {
      name,
      tagName: 'TEXTAREA',
      isConnected: true,
      matches: () => true,
      getAttribute: () => null,
      closest: (which) => (which === '[data-writes]' ? (owner === null ? null : { getAttribute: () => owner }) : one),
      focus: () => void (has === one || ((has = one), tell('focusin', { target: one }))),
      blur: () => void (has === one && (one.onBlur?.(), (has = body))),
    };
    return one;
  };
  const letting = {
    page: { get activeElement() { return has; }, body },
    hears: { addEventListener: (what: string, one: (event: object) => void) => void heard.set(what, (heard.get(what) ?? new Set()).add(one)), removeEventListener: (what: string, one: (event: object) => void) => void heard.get(what)?.delete(one) },
    now: () => time,
  } as unknown as Letting;
  return {
    box,
    letGo: (gone: readonly string[] | null) => letGo(gone, letting),
    has: () => (has as { name: string }).name,
    /** A key pressed: whether it does what it would. */
    key: (key: string, more: object = {}) => {
      let does = true;
      tell('keydown', { key, ctrlKey: false, altKey: false, metaKey: false, ...more, preventDefault: () => void (does = false), stopImmediatePropagation: () => {} });
      return does;
    },
    pointer: () => tell('pointerdown', {}),
    later: (ms: number) => void (time += ms),
    hears: () => [...heard.values()].reduce((sum, one) => sum + one.size, 0),
  };
}

test('where what is written in is gone, the keyboard is out of it, and the page that opens beside it does not get it, however long one types on', () => {
  const { box, letGo, has, key, later, hears } = boxes();
  const [gone, next] = [box('two.py', 'two'), box('one.py', 'one')];
  gone.focus();
  letGo(['two']);
  assert.equal(has(), 'body');
  for (let n = 0; n < 8; n += 1) {
    // The page opens what is beside it, and the kit gives the keyboard to the first thing there.
    next.focus();
    assert.equal(has(), 'body');
    for (const one of ['a', ' ', 'Enter', 'Backspace']) assert.equal(key(one), false, `${one} presses nothing`);
    assert.equal(key('Shift'), true);
    later(600);
  }
  later(500);
  next.focus();
  assert.equal(has(), 'one.py', 'after a second with no key it is as ever');
  assert.equal(hears(), 0);
});

test('the person puts the keyboard where they want it at once: by the pointer, by Tab, and by a key of the app', () => {
  for (const how of ['pointer', 'Tab', 'Escape', 'ctrl', 'alt']) {
    const { box, letGo, has, key, pointer, hears } = boxes();
    const [gone, next] = [box('two.py', 'two'), box('one.py', 'one')];
    gone.focus();
    letGo(null);
    if (how === 'pointer') pointer();
    else assert.equal(how === 'ctrl' ? key('k', { ctrlKey: true }) : how === 'alt' ? key('a', { altKey: true }) : key(how), true);
    next.focus();
    assert.equal(has(), 'one.py', how);
    assert.equal(hears(), 0, how);
  }
});

test('Ask’s box, and a box of another file that is there still, keep the keyboard and every key, and a word half composed is written before its box lets go', () => {
  for (const [owner, gone] of [[null, null], [null, ['two']], ['one', ['two']]] as const) {
    const { box, letGo, has, key } = boxes();
    const [mine, next] = [box('mine', owner), box('next', 'three')];
    mine.focus();
    letGo(gone);
    next.focus();
    assert.equal(has(), 'mine');
    for (const one of ['a', ' ', 'Enter']) assert.equal(key(one), true);
  }
  const { box, letGo, has } = boxes();
  const composed = box('two.py', 'two');
  let wrote = '';
  composed.onBlur = () => void (wrote = 'a word');
  composed.focus();
  letGo(null);
  assert.deepEqual([has(), wrote], ['body', 'a word']);
});

/** A page whose boxes have text and a caret, and are drawn when the test says so; a button of a notice; and its frames, by hand. */
function drawnBoxes() {
  const body = { closest: () => null };
  let [has, time, waiting] = [body as object, 0, [] as (() => void)[]];
  const heard = new Map<string, Set<(event: object) => void>>();
  const tell = (what: string, event: object) => [...(heard.get(what) ?? [])].forEach((one) => one(event));
  const drawn: object[] = [];
  const element = (tagName: string, owner: string | null, value: string, folded = false) => {
    const one = {
      tagName, value, folded, isConnected: false, selectionStart: 0, selectionEnd: 0,
      matches: () => tagName === 'TEXTAREA', getAttribute: () => null,
      closest: (which: string) => (which === '[data-writes]' && owner !== null ? { getAttribute: () => owner } : null),
      setSelectionRange: (from: number, to: number) => void ([one.selectionStart, one.selectionEnd] = [from, to]),
      focus: () => void (one.isConnected && !one.folded && has !== one && ((has = one), tell('focusin', { target: one }))),
      blur: () => void (has === one && (has = body)),
    };
    return one;
  };
  type One = ReturnType<typeof element>;
  const on = {
    page: { get activeElement() { return has; }, body, querySelector: () => null, querySelectorAll: () => drawn },
    hears: { addEventListener: (what: string, one: (event: object) => void) => void heard.set(what, (heard.get(what) ?? new Set()).add(one)), removeEventListener: (what: string, one: (event: object) => void) => void heard.get(what)?.delete(one) },
    frame: (then: () => void) => void waiting.push(then),
    now: () => time,
  } as unknown as Landing & Letting;
  return {
    on, element,
    draw: (...all: One[]) => all.forEach((one) => ((one.isConnected = true), drawn.push(one))),
    gone: (one: One) => ((one.isConnected = false), drawn.splice(drawn.indexOf(one), 1), one.blur()),
    has: (one: One | null) => has === (one ?? body),
    pointer: () => tell('pointerdown', {}),
    /** A key pressed: what is written by it goes into the box that has the keyboard, at its caret. */
    key: (key: string, more: object = {}) => {
      let does = true;
      tell('keydown', { key, ...more, preventDefault: () => void (does = false), stopImmediatePropagation: () => {} });
      const at = has as One;
      if (!does || at.tagName !== 'TEXTAREA' || key.length !== 1) return does;
      at.value = at.value.slice(0, at.selectionStart) + key + at.value.slice(at.selectionEnd);
      at.setSelectionRange(at.selectionStart + 1, at.selectionStart + 1);
      return does;
    },
    frames: (count: number) => {
      for (let n = 0; n < count; n += 1) {
        const now = waiting;
        [waiting, time] = [[], time + 16];
        now.forEach((one) => one());
      }
      return waiting.length;
    },
    hears: () => [...heard.values()].reduce((sum, one) => sum + one.size, 0),
  };
}

test('after Put it back the keyboard is in the box that came back, with the caret where it was, whether the button was pressed by the pointer or by a key', () => {
  for (const how of ['pointer', 'Enter', 'Space']) {
    const { on, element, draw, gone, has, pointer, key, frames, hears } = drawnBoxes();
    const [two, one, button] = [element('TEXTAREA', 'two', 'print(2)\n'), element('TEXTAREA', 'one', 'print(1)\n'), element('BUTTON', null, '')];
    draw(two);
    two.setSelectionRange(5, 5);
    two.focus();
    const held = letGo(['two'], on)!;
    assert.deepEqual(held.left, { id: 'two', text: 'print(2)\n', start: 5, end: 5, view: null });
    gone(two);
    draw(one, button);
    // The button is pressed within the second in which nothing is given the keyboard.
    if (how === 'pointer') pointer();
    else assert.equal(key('Tab'), true);
    button.focus();
    if (how !== 'pointer') key(how === 'Space' ? ' ' : how);
    landIn('two', held.left, () => null, on);
    gone(button);
    // The page is drawn a few frames later, and the kit gives the keyboard to the first thing there meanwhile and after.
    one.focus();
    assert.ok(!has(one), 'another file does not have it meanwhile');
    frames(3);
    const back = element('TEXTAREA', 'two', 'print(2)\n');
    draw(back);
    frames(1);
    assert.ok(has(back), how);
    assert.deepEqual([back.selectionStart, back.selectionEnd], [5, 5]);
    one.focus();
    assert.ok(has(back), 'nor after');
    for (const letter of 'ed ') assert.equal(key(letter), true);
    frames(100);
    assert.deepEqual([back.value, one.value], ['printed (2)\n', 'print(1)\n']);
    assert.deepEqual([frames(1), hears()], [0, 0], 'and after a second nothing is waited for');
  }
});

test('it takes the keyboard also where the letters are still swallowed as the button is pressed, as by a reader of the screen', () => {
  const { on, element, draw, gone, has, key, frames } = drawnBoxes();
  const [two, back] = [element('TEXTAREA', 'two', 'a'), element('TEXTAREA', 'two', 'a')];
  draw(two);
  two.focus();
  const { left } = letGo(['two'], on)!;
  gone(two);
  assert.equal(key('x'), false);
  landIn('two', left, () => null, on);
  draw(back);
  frames(1);
  assert.ok(has(back));
  assert.equal(key('b'), true);
  assert.equal(back.value, 'ba');
});

test('of several boxes of one lesson it is the one with the text that was left, also with other empty lines at its end or drawn anew, and never one that is folded away', () => {
  const { on, element, draw, gone, has, key, frames } = drawnBoxes();
  const [cell, folded, words] = [element('TEXTAREA', 'loops', 'li t0, 5\n\n\n'), element('TEXTAREA', 'loops', 'More', true), element('TEXTAREA', 'loops', 'More\n')];
  draw(cell, folded, words);
  landIn('loops', { id: 'loops', text: 'More', start: 4, end: 4, view: null }, () => null, on);
  frames(1);
  assert.ok(has(words));
  key('!');
  frames(1);
  gone(words);
  const anew = element('TEXTAREA', 'loops', 'More!\n');
  draw(anew);
  frames(1);
  assert.ok(has(anew));
  assert.equal(anew.selectionStart, 5);
});

test('the person puts it elsewhere at once, another deletion ends it, and where no box comes it is on what the page has in front', () => {
  for (const how of ['pointer', 'Tab', 'deletion']) {
    const { on, element, draw, gone, has, pointer, key, frames } = drawnBoxes();
    const [two, one] = [element('TEXTAREA', 'two', 'a'), element('TEXTAREA', 'one', 'b')];
    draw(two, one);
    landIn('two', null, () => null, on);
    frames(1);
    assert.ok(has(two));
    if (how === 'deletion') {
      letGo(['two'], on);
      frames(3);
      assert.ok(has(null), 'it is not given back to what is gone');
      gone(two);
      continue;
    }
    if (how === 'pointer') pointer();
    else key('Tab');
    one.focus();
    frames(100);
    assert.ok(has(one), how);
  }
  const { on, element, draw, has, frames } = drawnBoxes();
  const front = element('BUTTON', null, '');
  draw(front);
  landIn('two', null, () => front as unknown as HTMLElement, on);
  frames(100);
  assert.ok(has(front));
});

test('what is typed until the notice is drawn goes on in the box that was left as it would have in it, however long one stops, and nothing of it after', () => {
  const { on, element, draw, key, frames } = drawnBoxes();
  const two = element('TEXTAREA', 'two', 'one 🌙 two');
  draw(two);
  two.setSelectionRange(0, 3);
  two.focus();
  const held = letGo(null, on)!;
  const said: string[] = [];
  held.onTyped = () => void said.push(held.left.text);
  for (const [one, more] of [['1'], ['Shift'], ['Delete'], ['Delete'], ['{', { ctrlKey: true, altKey: true, getModifierState: () => true }], ['Dead'], ['Enter'], ['Backspace']] as [string, object?][]) key(one, more);
  assert.deepEqual(said, ['1 🌙 two', '1🌙 two', '1 two', '1{ two', '1{\n two', '1{ two']);
  frames(200);
  assert.equal(key('+'), false, 'three seconds later too');
  held.seen();
  frames(1);
  key('-');
  frames(1);
  assert.equal(key('z'), false, 'it is swallowed still');
  assert.deepEqual([held.left.text, held.left.start, said.at(-1)], ['1{+- two', 4, '1{+- two']);
});

test('what is written in is said by the box that has the keyboard, and by nothing that takes no letters', () => {
  const { box } = boxes();
  const asElement = (one: object) => one as unknown as Element;
  assert.equal(writtenAt(asElement(box('two.py', 'two'))), 'two');
  assert.equal(writtenAt(asElement(box('ask', null))), null);
  assert.equal(writtenAt(null), null);
});

test('code that is being written keeps the keyboard, and after a second nothing is waited for', () => {
  const { on, front, focus, gone, frames, has } = page(['line', 'front', 'code']);
  focus('code');
  landOn('p-1', front, on);
  assert.equal(frames(100), 0);
  assert.equal(has(), 'code');
  gone('code');
  frames(10);
  assert.equal(has(), 'body');
});

test('where the tree is drawn twice, the search box is that of the one that is seen and has no line left, and never of the one folded away', () => {
  const body = { closest: () => null };
  let has: unknown = body;
  /** A tree with its lines and its search box: one folded away takes no keyboard. */
  const treeOf = (lines: string[], folded: boolean) => {
    const box = { value: 'loop', closest: () => null, setSelectionRange: () => {}, focus: () => void (folded || (has = box)) };
    const tree: { box: typeof box; rows: object[]; querySelector: () => typeof box } = { box, rows: [], querySelector: () => box };
    tree.rows = lines.map((line) => {
      const row = { getAttribute: (name: string) => (name === 'data-line' ? line : '1'), closest: (which: string) => (which === '.mf-projects' ? tree : row), focus: () => void (folded || (has = row)) };
      return row;
    });
    return tree;
  };
  // Folded away it is searched for the same, or for nothing, and has its other lines still.
  for (const other of [['c:p-1:loop'], ['c:p-1:loop', 'c:p-1:list']]) {
    for (const foldedFirst of [true, false]) {
      const [seen, away] = [treeOf(['c:p-1:loop'], false), treeOf(other, true)];
      const trees = foldedFirst ? [away, seen] : [seen, away];
      let waiting: (() => void)[] = [];
      let time = 0;
      const page = { get activeElement() { return has; }, body, querySelectorAll: (which: string) => (which === '.mf-projects' ? trees : trees.flatMap((one) => one.rows)) };
      has = seen.rows[0];
      const keys = leaving('c:p-1:loop', { page, frame: (then: () => void) => void waiting.push(then), now: () => time } as unknown as Landing);
      for (const one of trees) one.rows.shift();
      has = body;
      keys.gone();
      for (let n = 0; waiting.length && n < 100; n++) {
        const now = waiting;
        [waiting, time] = [[], time + 16];
        now.forEach((one) => one());
      }
      assert.ok(has === seen.box, `${other.length} lines, ${foldedFirst ? 'the folded one first' : 'the one seen first'}`);
    }
  }
});

/** A tree as it is drawn: its lines, and which of them it shows as chosen. */
function drawnTree(lines: readonly string[]) {
  const tree = { lines, chosen: [] as readonly string[], isConnected: true, closest: () => tree, querySelectorAll: () => tree.lines.map((line) => ({ getAttribute: (name: string) => (name === 'data-line' ? line : name === 'aria-selected' ? String(tree.chosen.includes(line)) : null) })) };
  /** It shows these as chosen and says so, or says something else, or with `says` null nothing. */
  const choose = (chosen: readonly string[], says: readonly string[] | null = chosen) => ((tree.chosen = chosen), says && tellChosen(tree as unknown as Element, says));
  return { tree, choose, at: tree as unknown as Element };
}

test('what is chosen is what the tree with the keyboard shows, whatever another tree says and whether or not it said so itself', () => {
  const [seen, away] = [drawnTree(['a', 'b', 'c']), drawnTree(['a', 'b', 'c'])];
  seen.choose(['a', 'b']);
  away.choose([]);
  assert.deepEqual([chosenLines(seen.at), chosenLines(away.at)], [['a', 'b'], []], 'the other one says that nothing is chosen');
  seen.choose(['c'], []);
  away.choose(['a', 'b']);
  assert.deepEqual(chosenLines(seen.at), ['c'], 'or that two are, where one is here');
  // Let go, and the same two chosen again, of which it says nothing: neither the one nor the other is missed.
  seen.choose(['a', 'b']);
  seen.choose(['a'], null);
  assert.deepEqual(chosenLines(seen.at), ['a']);
  seen.choose([]);
  seen.choose(['a', 'b'], null);
  assert.deepEqual(chosenLines(seen.at), ['a', 'b']);
});

test('a line that is chosen and not drawn, as while something is searched for, is chosen still', () => {
  const { tree, choose, at } = drawnTree(['a', 'b', 'c']);
  choose(['a', 'b']);
  tree.lines = ['b'];
  tree.chosen = ['b'];
  assert.deepEqual(chosenLines(at), ['a', 'b']);
  // Where the tree shows another than it said, what it said is of before.
  Object.assign(tree, { lines: ['c'], chosen: ['c'] });
  assert.deepEqual(chosenLines(at), ['c']);
});

test('for a menu, which takes the keyboard, it is what is chosen in the tree that was used last, for as long as that is drawn', () => {
  const [one, other] = [drawnTree(['a', 'b']), drawnTree(['a', 'b'])];
  one.choose(['a', 'b']);
  other.choose(['a']);
  usedTree(one.at);
  assert.deepEqual(chosenLines(), ['a', 'b']);
  usedTree(other.at);
  assert.deepEqual(chosenLines(), ['a']);
  usedTree(one.at);
  one.tree.isConnected = false;
  assert.deepEqual(chosenLines(), [], 'and none of a tree that is gone');
  // Every tree says it of itself, and none for another.
  const projects = readFileSync(new URL('./projects.tsx', import.meta.url), 'utf8');
  for (const says of [/onChosen: \(ids: readonly string\[\]\) => box\.current && tellChosen\(box\.current, ids\)/, /onFocusIn=\{use\} onPointerDownCapture=\{use\}/]) assert.match(projects, says);
});

test('new lessons put in, left, undone or put in by another window before leave the keyboard on their part', () => {
  const commands = readFileSync(new URL('./placecommands.ts', import.meta.url), 'utf8');
  const [, newLessons = ''] = /const newLessons = async ([\s\S]*?)\n  \};\n/.exec(commands) ?? [];
  assert.match(newLessons, /const land = \(\) => landOn\(part, inFront\);/);
  assert.match(newLessons, /if \(typeof came === 'string'\) return \(app\.toasts\.add\(came, \{ kind: 'error' \}\), land\(\)\);/);
  assert.match(newLessons, /label: 'Undo', run: \(\) => \(came\.back\(\), bench\.tell\(\), land\(\)\)/);
  assert.match(newLessons, /bench\.tell\(\);\n    land\(\);$/);
});

test('Undo of new lessons that the agent put in leaves the keyboard on their part, or on what the page has in front', () => {
  const main = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
  assert.match(main, /putIn: \(says, back, part\) => [^\n]*label: 'Undo', run: \(\) => \(staying\(back\), landOn\(part, inFront\)\)/);
});

test('a key of a line is of every line of Projects, before the same key of the whole app, and of nothing anywhere else', () => {
  const app = new MoonGlass(dock(group('only', ['lesson'])));
  app.contexts.add({ id: 'not-typing', name: 'While nothing is typed', depth: 1, applies: (at) => (at as unknown as { typed?: boolean } | null)?.typed !== true });
  const context = lineContext(app);
  assert.equal(context, ON_LINE);
  const bindings = [['delete', 'line.remove', context], ['alt+shift+d', 'line.copy', context], ['alt+shift+d', 'component.copy', 'anywhere']].map(([keys, command, context]) => ({ keys, command, context, layer: 'builtin' }));
  for (const { command } of bindings) app.commands.add({ id: command!, name: command!, run: () => {} });
  app.keymaps.add({ id: 'names', bindings } as Parameters<typeof app.keymaps.add>[0]);
  const at = (line: string | null, typed = false) => ({ typed, closest: (which: string) => (which === '.mf-projects [data-line]' && line !== null ? { getAttribute: () => line } : null) }) as unknown as Element;
  const does = (where: Element) => ['delete', 'alt+shift+d'].map((key) => app.pressed(key, where)?.command ?? null);
  for (const line of [projectLine('w-1'), lineOf('p-1'), lineOf('p-1', 'f-loop'), sectionLine(1), beforeLine('p-1', null), newLine('p-1', 'numbers')]) assert.deepEqual(does(at(line)), ['line.remove', 'line.copy'], line);
  assert.deepEqual(does(at(null)), [null, 'component.copy']);
  assert.deepEqual(does(at(lineOf('p-1'), true)), [null, 'component.copy'], 'nor where something is typed');
});

test('a line has the menu of what it is, and a section, an output, old lessons and new ones have none', () => {
  assert.deepEqual([projectLine('w-1'), lineOf('p-1'), lineOf('p-1', 'f-loop')].map(menuOf), ['project', 'part', 'component']);
  assert.deepEqual([sectionLine(1), sectionLine(1, lineOf('p-1', 'l-loop')), `${lineOf('p-1', 'loop')}:registers`, beforeLine('p-1', null), beforeLine('p-1', 'f-1'), newLine('p-1', 'numbers'), '', null].map(menuOf), Array(8).fill(null));
  // The tree asks the same of a line as the keys do, so that no key does what the line's own menu has not.
  assert.match(readFileSync(new URL('./projects.tsx', import.meta.url), 'utf8'), /lineMenu=\{\(node\) => menuOf\(node\.id\)\}/);
});

test('a key repeats only while the press that says so is heard, and a press anew or a pointer after it does not', () => {
  // A page's event has a phase for as long as it is being heard; node's own has none between two that hear it.
  let first: ((event: unknown) => void) | null = null;
  const repeats = repeatsOn({ addEventListener: (kind: string, hears: unknown, how?: unknown) => (assert.deepEqual([kind, how], ['keydown', { capture: true }], 'heard before the kit, which hears it last'), void (first = hears as typeof first)) });
  assert.equal(repeats(), false, 'before any key');
  const heard: boolean[] = [];
  const press = (repeat: boolean) => {
    const event = { repeat, eventPhase: 1 };
    first!(event);
    event.eventPhase = 3;
    heard.push(repeats());
    event.eventPhase = 0;
  };
  for (const repeat of [false, true, true]) press(repeat);
  assert.equal(repeats(), false, 'and a command that is chosen by a pointer while the key is held is done');
  press(false);
  assert.deepEqual(heard, [false, true, true, false]);
  assert.match(readFileSync(new URL('./main.tsx', import.meta.url), 'utf8'), /repeats: repeatsOn\(window\)/);
});
