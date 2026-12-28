// What is drawn cannot be loaded here, so what its files say is read: that the hall is nowhere until there is one, that its keys act only
// within it, and that nothing of it runs on by itself.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import type { MoonGlass } from '../../../moonglass/src/core/app.ts';
import { hallKey } from './keys.ts';
import { hallModel, SHIFT } from './model.ts';
import { HallPlayer, PER_SECOND, SPEEDS } from './shift.ts';
import { CAR, ROLES } from './small.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
/** The hall's own files, without their comments: words are free to speak of what the code may not do. */
const FILES = readdirSync(new URL('.', import.meta.url)).filter((one) => /\.tsx?$/.test(one) && !/\.test\.ts$|^(small|largest)\.ts$/.test(one));
const code = (path: string) => read(path).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');

test('with no package beside the app there is no hall: main makes no panel of it, and a lesson’s page has neither of its lines', () => {
  const main = code('../main.tsx');
  assert.match(main, /hall: brought \} = arrived\.how === 'in' \? await packs\(\) : \{[^}]*\}, known: false, hall: null \}/, 'a factory comes with the courses, and from nowhere else');
  assert.match(main, /const factory = brought \? new Chosen\(kept, brought\) : null;/);
  assert.match(main, /const panels = panelsWith\(info\.panels, factory\?\.roles \?\? null\)/);
  assert.match(main, /if \(hall\) \{\s*panel\('hall', hall\.Panel\);\s*panel\('factory', hall\.File\);\s*\}/);
  assert.doesNotMatch(main.replace('panelsWith(info.panels, ', ''), /info\.panels/, 'every list of the panels is the one with the hall in it, or without');
  assert.match(code('./here.tsx'), /if \(!chosen\) return null;/);
  assert.doesNotMatch(main, /bench\.(factory|roles)/, 'and only the hall gives the lessons a factory');
  const notebook = code('../notebookview.tsx');
  assert.match(notebook, /\{focus && hall && lesson && <hall\.Under /);
  assert.match(notebook, /right=\{hall \? <hall\.After file=\{step\.file\} \/> : undefined\}/);
  assert.match(code('../pageview.tsx'), /\{answer\?\.right && right\}\s*\{next && \(/, 'what is in place stands under a right answer, before the way on');
});

test('the template is put together by its parts, so the app keeps its title, its look and its keys', () => {
  for (const file of FILES) {
    assert.doesNotMatch(code(file), /mountTemplate|document\.title|commands\.add|\bbind\(|prefix="sim"/, file);
    assert.doesNotMatch(code(file), /addEventListener\('key/, `${file} hears no key outside the hall`);
  }
  assert.match(code('./panel.tsx'), /onKeyDown=\{\(event\) => \{\s*if \(!player \|\| !hallKey\(/);
});

test('nothing of the hall runs on by itself: it sets no timer, asks for nothing over the network, and has one player', () => {
  const all = FILES.map((file) => [file, code(file)] as const);
  for (const [file, text] of all) assert.doesNotMatch(text, /setInterval|setTimeout|\bfetch\(|keepGoing|\bonFrame|EventSource|WebSocket/, file);
  // The one frame asked for is for the keyboard, once a press opened the hall.
  assert.deepEqual(all.filter(([, text]) => /requestAnimationFrame/.test(text)).map(([file]) => file), ['here.tsx']);
  assert.equal(all.reduce((n, [, text]) => n + (text.match(/new HallPlayer\(/g)?.length ?? 0), 0), 1);
});

test('the empty hall asks one question and has one press that answers it, and says nothing of an agent; another factory is made as a file', () => {
  const panel = code('./panel.tsx');
  assert.match(panel, /const asks = !chosen\.made \|\| again;/);
  assert.match(panel, /What should this factory make\?/);
  assert.match(panel, /data-hall-build onClick=\{build\}>\s*Build \{shipsName\(chosen\)\}/);
  assert.doesNotMatch(panel, /[Aa]gent/);
  // Behind a press, never by itself: opening the workspace by its name shows the hall while nobody has chosen, and nothing else does.
  assert.match(code('./here.tsx'), /if \(!chosen\.made && now\(\)\?\.lessons\.some/);
  assert.match(code('../placecommands.ts'), /places\.goWorkspace\(id\)\), on\.entered\(\)/);
});

test('no mark, no line and no sign in the hall is called order 1: only the order on the desk is, and it says that it is of the lesson', () => {
  for (const file of FILES.filter((one) => one !== 'says.ts' && one !== 'panel.tsx' && one !== 'results.ts')) assert.doesNotMatch(code(file), /[Oo]rder 1\b/, file);
  assert.equal(code('./panel.tsx').match(/order1Said\(/g)?.length, 1);
});

test('a machine is a button with a name, an area not in this version among them, and the drawing says its minute in words', () => {
  const panel = code('./panel.tsx');
  assert.match(panel, /hall\.areas\.map\(\(\{ id, machine \}\) => \(\s*<button/);
  assert.match(panel, /aria-label=\{machineLabel\(now, id\)\}/);
  assert.match(panel, /<StageDrawn [^>]*label=\{shiftSaid\(/);
});

test('a station, and either end of the line, is a button with its name too', () => {
  const panel = code('./panel.tsx');
  assert.match(panel, /const places = \[\{ id: ENDS\[0\], box: hall\.entrance \}, \.\.\.hall\.stations, \{ id: ENDS\[1\], box: hall\.dock \}\];/);
  assert.match(panel, /places\.map\(\(\{ id, box: at \}\) => \(\s*<button[^>]*type="button"[^>]*aria-pressed=\{picked\.place === id\}\s*aria-expanded=\{picked\.place === id && picked\.noted\}\s*aria-label=\{stationSaid\(now, id\)\?\.name\}/);
});

/** A component of the panel, whole. */
const part = (name: string): string => code('./panel.tsx').match(new RegExp(`\\nfunction ${name}\\([\\s\\S]*?\\n\\}`))?.[0] ?? '';

test('what is pressed is said in one place that is read out, its name first, and that place is over the floor', () => {
  const said = part('Said');
  assert.match(said, /const said = on\.picked\.noted \? pressedSaid\(now, on\.picked\) : null;/, 'and only while its note is open');
  assert.match(said, /<div role="status">\s*\{said && \(\s*<>\s*<strong>\{said\.name\}<\/strong>\s*<p>\{said\.says\}<\/p>/);
  assert.equal(said.match(/role="status"/g)?.length, 1);
  assert.match(said, /<\/div>\s*\{said\?\.steps && \(\s*<button type="button"/, 'the way to the steps is no part of what is read out');
  assert.doesNotMatch(part('Machine'), /role="status"|aria-live/, 'the steps under the floor are not read out as well');
  assert.match(code('./panel.tsx'), /<Room box=\{room\} over=\{<Said /);
  assert.match(rule('.hall-said'), /position: absolute;/, 'nothing moves for it');
  assert.match(rule('.hall-view'), /position: relative;/);
});

test('Esc puts away what is said of a box that was pressed, and is let be where nothing is or where it is of what has the keyboard', () => {
  const player = {} as HallPlayer;
  let there = true;
  const away = () => (there ? !(there = false) : false);
  const inInput = { closest: (selector: string) => selector.includes('input') || null };
  assert.equal(hallKey({ key: 'Escape', target: inInput }, player, away), false);
  assert.equal(hallKey({ key: 'Escape', defaultPrevented: true }, player, away), false);
  assert.equal(there, true);
  assert.equal(hallKey({ key: 'Escape' }, player, away), true);
  assert.equal(hallKey({ key: 'Escape' }, player, away), false, 'then it is for whoever else hears it');
  // What goes with it may have the keyboard, and the box has it then.
  const panel = code('./panel.tsx');
  assert.match(panel, /if \(document\.activeElement\?\.closest\(goes\)\) box\.current!\.querySelector<HTMLElement>\(PRESSED\)\?\.focus\(\);/);
  assert.match(panel, /toBox\('\.hall-said, \.hall-part\.is-steps'\);\s*return picked\.away\(\);/);
});

test('a lesson marks a machine and presses nothing, a press is a person’s, and a note goes as the shift begins to play', () => {
  assert.match(code('./here.tsx'), /picked\.show\(step\.split\('\.'\)\[0\]!, step\);/);
  assert.doesNotMatch(code('./here.tsx'), /picked\.press\(/);
  const panel = code('./panel.tsx');
  assert.match(panel, /aria-pressed=\{picked\.role === id\}\s*aria-expanded=\{picked\.role === id && picked\.noted\}/, 'that it is marked is told apart from its note being open');
  assert.match(panel, /onClick=\{\(\) => picked\.press\('role', id\)\}/);
  assert.match(panel, /onClick=\{\(\) => picked\.press\('place', id\)\}/);
  assert.match(panel, /useEffect\(\(\) => \(player \? picked\.follow\(player, \(\) => toBox\('\.hall-said'\)\) : undefined\), \[player\]\);/);
});

test('with signs or without, what comes after the bar leaves the room of a tip, and the sentence of the minute stands after the signs', () => {
  assert.match(code('./panel.tsx'), /<TransportBar [^\n]*\s*<\/div>\s*(\{\}\s*)?\{signs\.length > 0 && \(\s*<ul class="hall-signs"[\s\S]*?<\/ul>\s*\)\}\s*<MinuteSaid /);
  assert.match(rule('.hall-transport + :is(.hall-signs, .hall-says)'), /margin-top: calc\(41px \* var\(--mg-size\)\);/, 'the signs, or the sentence where there are none, stand clear of the tips');
  assert.match(rule('.hall-signs'), /margin: 0;/, 'and the signs have no room over them of their own');
});

test('a box the keyboard reaches is brought in whole with the least scrolling, and under a mouse the floor stays where it is', () => {
  const panel = code('./panel.tsx');
  assert.match(panel, /const bring = \(one: Element\) => one\.scrollIntoView\(\{ block: 'nearest', inline: 'nearest' \}\);/);
  assert.match(panel, /if \(\(target as Element\)\.matches\('\.hall-press:focus-visible'\)\) bring\(target as Element\);/);
  assert.match(panel, /<div class="hall-floor"[^\n]* onFocusIn=\{reached\}>/);
  assert.equal(panel.match(/\bbring\(/g)?.length, 2, 'for the box that is reached, and for the one whose note is, and nowhere else');
});

test('a note out of sight with its box takes no press, and is let be for the keyboard', () => {
  assert.match(rule('.hall-said[data-out]'), /opacity: 0;\s*pointer-events: none;/);
  assert.match(part('Said'), /if \(its\.hasAttribute\('data-out'\) && its\.contains\(document\.activeElement\)\) return bring\(pressed\), put\(\);/);
});

test('that this is all for now is said in the hall, and under the right answer of the last lesson', () => {
  assert.match(code('./panel.tsx'), /const end = endSaid\(now\);[\s\S]*\{end && <p class="hall-says">\{end\}<\/p>\}/);
  assert.match(code('./here.tsx'), /label="See the new shift" end=\{endSaid\(found\.stands\)\}>/);
});

/** What the stylesheet says of a selector, its own rule alone. */
const rule = (selector: string): string => {
  const all = read('./hall.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const at = all.indexOf(`\n${selector} {`);
  assert.ok(at >= 0, `hall.css has a rule for ${selector}`);
  return all.slice(at, all.indexOf('}', at));
};

test('the floor is drawn in a pane of any width, and where it is wider than that it scrolls in a box of its own', () => {
  const panel = code('./panel.tsx');
  assert.doesNotMatch(panel, /too small|TooSmall/);
  assert.match(panel, /\{stage && tile !== null && \(\s*<Room box=\{room\} over=\{<Said [^\n]*\/>\}>\s*<div class="hall-floor"/, 'nothing else is asked for it');
  assert.match(rule('.hall-room'), /overflow-x: auto;/);
});

test('a floor that is cut fades at the edge it is cut at, found by moonglass from when its box is there, and what has the keyboard is seen whole', () => {
  const room = code('./panel.tsx').match(/\nfunction Room\([\s\S]*?\n\}/)?.[0] ?? '';
  assert.match(room, /useCutEdges\(box\);\s*return \(\s*<div class="hall-view">\s*<div class="hall-room" ref=\{box\}>/, 'the box is there as the part that asks first appears');
  assert.match(rule('.hall-room[data-fade-right]'), /mask-image: linear-gradient\(90deg, #000 calc\(100% - 28px\), transparent 100%\);/);
  assert.match(rule('.hall-room[data-fade-left]'), /mask-image: linear-gradient\(90deg, transparent 0, #000 28px\);/);
  assert.match(rule('.hall-room[data-fade-left][data-fade-right]'), /mask-image: linear-gradient\(90deg, transparent 0, #000 28px, #000 calc\(100% - 28px\), transparent 100%\);/);
  assert.doesNotMatch(rule('.hall-room'), /mask/, 'and one that is not cut does not fade');
  assert.match(rule('.hall-room'), /scroll-padding-inline: 32px;/, 'a machine that has the keyboard stands clear of the fade');
  assert.match(rule('.hall-view:has(> :is([data-fade-left], [data-fade-right]) > .hall-floor:focus-visible)'), /outline: 2px solid var\(--mg-focus-ink, var\(--mg-accent\)\);/, 'the line is round what is seen of the floor');
  assert.match(rule(".hall-press[aria-pressed='true']:focus-visible"), /outline: 2px solid var\(--mg-focus-ink, [^\n]*\s*outline-offset: 2px;\s*box-shadow: inset/, 'one that is pressed and has the keyboard is told from one that is only pressed');
});

test('what the last shift and this one came to stands straight before the floor, and not under it', () => {
  const panel = code('./panel.tsx');
  assert.match(panel, /<CameTo rows=\{cameTo\([^\n]*\)\} \/>\}\s*\{stage && tile !== null && \(\s*<Room /);
});

test('the chart has all the height of its box, whichever row the template would put it in', () => {
  assert.match(rule('.hall-chart'), /height: 300px;/);
  assert.match(rule('.hall-chart .sim-measures'), /display: flex;\s*flex-direction: column;[\s\S]*height: 100%;/);
  assert.match(rule('.hall-chart .sim-chart'), /flex: 1 1 0;/);
  assert.match(rule('.hall-chart .sim-figures'), /display: none;/);
});

test('the way from a right answer to its new shift is drawn as a button, and the line under the title is quiet', () => {
  const here = code('./here.tsx');
  assert.match(here, /<Line step=\{found\.one\.step\} label="See the new shift" end=/);
  assert.match(here, /label="Show in the hall" quiet>/);
  assert.match(here, /`mg-control mg-button\$\{quiet \? ' quiet' : ''\}`/);
});

test('a key is let be where it is written, presses what has the keyboard, or is held with another', () => {
  const app = { frames: { keepGoing: () => () => {}, invalidate: () => {} } } as unknown as MoonGlass;
  const model = hallModel(CAR, ROLES, [], {});
  const player = new HallPlayer(app, model, { 'work orders an hour': 60, 'fault rate': 0.1, product: 'Estate' }, 1, SHIFT, PER_SECOND, SPEEDS);
  /** Something that has the keyboard, by the selectors it fits. */
  const on = (...fits: string[]) => ({ closest: (selector: string) => fits.some((one) => selector.split(', ').includes(one)) || null });
  assert.equal(hallKey({ key: '.', target: on() }, player), true);
  assert.equal(player.at(), 1);
  for (const held of [on('textarea'), on('input'), on('[role="slider"]'), on('[role="tablist"]')]) assert.equal(hallKey({ key: '.', target: held }, player), false);
  assert.equal(hallKey({ key: ' ', target: on('button') }, player), false, 'Space presses the button');
  assert.equal(hallKey({ key: '.', target: on('button') }, player), true, 'a button takes no other key');
  for (const held of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { defaultPrevented: true }, { isComposing: true }]) assert.equal(hallKey({ key: '.', target: on(), ...held }, player), false);
  assert.equal(hallKey({ key: 'constructor', target: on() }, player), false);
  assert.equal(player.at(), 2);
});
