import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import type { Notices } from './notices.ts';
import { noticesBehind, settledNotice, UNDO_MS, wayBack } from './notices.ts';

type Shown = { text: string; ms: number; action: { label: string; run: () => void } };

/** The kit's notices as far as they are used here: `add` gives an id, `dismiss` takes one away, and pressing the action runs it and takes it away. */
function notices(): Notices & { shown: Map<number, Shown>; press: (id: number) => void } {
  const shown = new Map<number, Shown>();
  let last = 0;
  return {
    shown,
    add: (text, options) => (shown.set((last += 1), { text, ...options }), last),
    dismiss: (id) => shown.delete(id),
    press: (id) => (shown.get(id)!.action.run(), shown.delete(id)),
  };
}

test('the notice of a settled update is there until it is closed, and its Undo puts the update back', () => {
  const here = notices();
  let undone = 0;
  const id = settledNotice(here, 'The newer version of Loops is taken', () => (undone += 1));
  const one = here.shown.get(id)!;
  assert.equal(one.ms, 0, 'the kit keeps a notice of 0 ms until it is dismissed');
  assert.equal(one.text, 'The newer version of Loops is taken');
  assert.equal(one.action.label, 'Undo');
  here.press(id);
  assert.equal(undone, 1);
  assert.equal(here.shown.size, 0);
  const again = settledNotice(here, 'Loops is kept as you had it', () => {});
  assert.equal(here.dismiss(again), true, 'closed by the person, it goes');
  assert.equal(here.shown.size, 0);
});

test('while the list of what was deleted is open every notice stands behind it, and in front again once it is closed, by Close and by Esc', () => {
  const page: { dataset: DOMStringMap } = { dataset: {} };
  const front = noticesBehind(page);
  assert.deepEqual(Object.keys(page.dataset), ['noticesBehind']);
  front();
  assert.deepEqual(page.dataset, {});
  // The kit draws a dialog's shade at 80 and its notices at --mg-toast-z.
  const css = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
  assert.match(css, /\n:root\[data-notices-behind\] \{\n {2}--mg-toast-z: 79;\n\}/);
  // The dialog itself is drawn in a page alone: here, that its two ways out are the one that takes the mark away.
  const view = readFileSync(new URL('./deletedview.tsx', import.meta.url), 'utf8');
  assert.match(view, /const front = noticesBehind\(document\.documentElement\);/);
  assert.match(view, /const close = \(\) => \{\n {4}if \(!isOpen\) return;\n {4}isOpen = false;\n {4}front\(\);/);
  assert.match(view, /onClose=\{close\}/, 'Esc, as the kit says it');
  assert.match(view, /onClick=\{close\}>\s*Close/);
});

test('a Put back that is off looks as every other button that is off, and the line that says why stays clear', () => {
  const css = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
  assert.match(css, /\n\.mg-workbench \.mg-button:disabled,\n\.mf-deleted \.mg-button:disabled \{\n {2}opacity: 0\.35;\n\}/);
  assert.match(css, /\n\.mf-deleted-waits \{\n {2}color: var\(--mg-text\);\n {2}display: block;\n\}/);
});

test('settling a second update leaves one notice, the newer one, and its Undo is the newer one’s', () => {
  const here = notices();
  const undone: string[] = [];
  settledNotice(here, 'The newer version of Loops is taken', () => undone.push('Loops'));
  settledNotice(here, 'Arrays is kept as you had it', () => undone.push('Arrays'));
  assert.deepEqual([...here.shown.values()].map((one) => one.text), ['Arrays is kept as you had it']);
  here.press([...here.shown.keys()][0]!);
  assert.deepEqual(undone, ['Arrays']);
  settledNotice(here, 'The newer version of Maps is taken', () => {});
  assert.equal(here.shown.size, 1, 'an older notice already gone is passed by');
  const there = notices();
  settledNotice(there, 'Sets is kept as you had it', () => {});
  assert.equal(here.shown.size, 1, 'another window’s notices are left alone');
});

test('the way back from a lesson that is leaned on is two short lines and a short button, a long name cut and whole in the tip', () => {
  const near = wayBack('1 · Read one order', '3 · What a token is', 'AI Fundamentals, Talking to a model');
  assert.deepEqual(near, { text: 'You came here from 1 · Read one order', label: 'Go back', tip: 'You came here from 1 · Read one order. This lesson, 3 · What a token is, is in AI Fundamentals, Talking to a model.' });
  const long = '12 · What a model is asked before anybody trusts it with an order';
  const far = wayBack(long, 'Tokens', 'AI Fundamentals, Talking to a model');
  assert.equal(far.text, 'You came here from 12 · What a model is asked befo…');
  assert.ok(far.tip.includes(long), 'the whole name is in the tip');
  // A notice is 380 pixels wide, with its button and its cross in it: what is left holds some 35 letters a line.
  for (const { text } of [near, far]) assert.ok(text.length <= 52, text);
  const main = readFileSync(new URL('main.tsx', import.meta.url), 'utf8');
  assert.match(main, /wayBack\(was, name, [^\n]*\n[^\n]*toasts\.add\(text, \{ ms: 0, action: \{ label, /);
  assert.match(main, /setAttribute\('data-tip', tip\)/);
});

// Each call of the kit's notices in the app's source, from `toasts.add(` to the parenthesis that closes it.
function callsIn(text: string): string[] {
  const calls: string[] = [];
  for (let from = text.indexOf('toasts.add('); from !== -1; from = text.indexOf('toasts.add(', from + 1)) {
    let depth = 0;
    let at = from + 'toasts.add'.length;
    do depth += text[at] === '(' ? 1 : text[at] === ')' ? -1 : 0;
    while (depth > 0 && ++at < text.length);
    calls.push(text.slice(from, at + 1));
  }
  return calls;
}

const LEFT_OUT: string[] = [];

test('every notice with Undo asks for its time by the one number, 20 seconds, but a settled update’s, which stays until it is closed', () => {
  assert.equal(UNDO_MS, 20_000);
  const source = new URL('./', import.meta.url);
  const files = readdirSync(source, { recursive: true, encoding: 'utf8' }).filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) && !LEFT_OUT.some((left) => name.endsWith(left)));
  const undos = files.flatMap((name) => callsIn(readFileSync(new URL(name, source), 'utf8')).map((call) => ({ name, call }))).filter(({ call }) => /label:\s*'Undo'/.test(call));
  assert.ok(undos.length >= 10, `only ${undos.length} notices with Undo were found: the source is not read as it should be`);
  for (const { name, call } of undos) assert.match(call, /\bms:\s*UNDO_MS\b/, `${name}: ${call.slice(0, 120)}`);
  assert.match(readFileSync(new URL('panels.tsx', source), 'utf8'), /settledNotice\(app\.toasts,/, 'a settled update is said by settledNotice');
});
