// A check in a browser of the room under a code cell's last line: three empty lines of its own box. A press on the second of them and
// three letters typed there keep the caret on that line, grow the box once, and mark what is wrong only after a pause; ↓ from the last
// line goes into the room line by line, and a letter typed on its second line makes the code two lines longer. With SHOT=PREFIX, a
// frame strip of the typing is written to PREFIX-typing.png.
//
//   node scripts/room.mjs LINK    LINK as `./moonforge open` prints it (with MOONFORGE_COPY for a copy of its own)
//
// The browser is moonglass's headless Chromium (../moonglass/src/check/browser.mjs); nothing is fetched.

import { launch } from '../../moonglass/src/check/browser.mjs';

const link = process.argv[2];
if (!link) throw new Error('Give the link `./moonforge open` prints.');
const browser = await launch();
let failed = 0;
const say = (right, what) => (console.log(`${right ? 'ok' : 'not ok'}  ${what}`), (failed += right ? 0 : 1));
try {
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 1000 }, colorScheme: 'dark' })).newPage();
  await page.goto(link);
  await page.waitForSelector('.pg-left .mg-outline-tree [role=treeitem]');
  await page.waitForTimeout(1500);
  // Assembly's first lesson, whose first code cell is loop.s.
  if (await page.$('.mf-level-up')) (await page.click('.mf-level-up'), await page.waitForTimeout(400));
  await page.locator('.pg-left .mg-outline-tree [role=treeitem]', { hasText: 'Assembly' }).first().click();
  await page.waitForTimeout(800);
  await page.locator('.pg-left .mg-outline-tree [role=treeitem][aria-level="1"]').first().locator('.mg-outline-name').click();
  await page.waitForTimeout(1200);
  const area = page.locator('.nb-piece[data-kind="assembly"] .mg-code-box textarea').first();
  const state = () => area.evaluate((box) => ({ lines: box.value.split('\n').length, caret: box.value.slice(0, box.selectionStart).split('\n').length, height: Math.round(box.getBoundingClientRect().height), value: box.value }));
  const begun = await state();
  const code = begun.lines - 3;
  say(begun.value.endsWith('\n\n\n') && !begun.value.endsWith('\n\n\n\n'), `the box holds the code's ${code} lines and three empty ones after them`);
  // A press on the second line of the room.
  const box = await area.boundingBox();
  const row = box.height / begun.lines;
  await page.mouse.click(box.x + 60, box.y + (code + 1) * row + row / 2);
  await page.waitForTimeout(200);
  const pressed = await state();
  say(pressed.caret === code + 2, `a press on line ${code + 2} puts the caret there (${pressed.caret})`);
  // Three letters, each frame watched: the caret's line and the box's height.
  const watching = area.evaluate((box) => {
    const seen = [];
    const start = performance.now();
    return new Promise((done) => {
      const tick = () => {
        seen.push([box.value.slice(0, box.selectionStart).split('\n').length, Math.round(box.getBoundingClientRect().height)]);
        if (performance.now() - start < 700) requestAnimationFrame(tick);
        else done(seen);
      };
      requestAnimationFrame(tick);
    });
  });
  const shots = [];
  for (const letter of 'dfd') {
    await page.keyboard.type(letter);
    if (process.env.SHOT) shots.push((await page.screenshot({ clip: { x: box.x - 40, y: box.y + (code - 2) * row, width: 520, height: 7 * row + 40 } })).toString('base64'));
    await page.waitForTimeout(80);
  }
  const seen = await watching;
  const heights = seen.map(([, height]) => height).filter((one, at, all) => at === 0 || one !== all[at - 1]);
  const carets = new Set(seen.map(([caret]) => caret));
  say(heights.length <= 2 && carets.size === 1 && carets.has(code + 2), `typing there keeps the caret on line ${code + 2} (${[...carets].join(', ')}) and grows the box once (${heights.join(' → ')})`);
  // The line typed on, by its number: whether it is marked as wrong.
  const marked = () => page.evaluate((line) => [...document.querySelectorAll('.nb-piece[data-kind="assembly"]')][0].querySelectorAll('.mg-code-line[data-problem]').values().filter((one) => one.querySelector('.mg-code-num')?.textContent?.trim() === String(line)).toArray().length, code + 2);
  const early = await marked();
  await page.waitForTimeout(900);
  const late = await marked();
  say(early === 0 && late > 0, `what is wrong is marked only after a pause (${early} while typing, ${late} after)`);
  const typed = await state();
  say(typed.value.endsWith('\n\n\n') && typed.lines === code + 2 + 3, `the code is ${code + 2} lines, and the room three lines past it (${typed.lines} in the box)`);
  if (process.env.SHOT) {
    const sheet = await browser.newPage({ viewport: { width: 540 * shots.length, height: Math.ceil(7 * row + 70) } });
    await sheet.setContent(`<body style="margin:0;background:#000;display:flex;gap:8px;font:12px sans-serif;color:#aaa">${shots.map((one, at) => `<div><img src="data:image/png;base64,${one}" style="display:block"><div style="padding:4px">after “${'dfd'.slice(0, at + 1)}”</div></div>`).join('')}</body>`);
    await sheet.screenshot({ path: `${process.env.SHOT}-typing.png` });
    await sheet.close();
  }
  // Undone, and gone into from the last line by ↓.
  for (let k = 0; k < 6; k++) await page.keyboard.press('Control+z');
  await page.waitForTimeout(300);
  const back = await state();
  const last = back.lines - 3;
  await area.evaluate((box, last) => {
    const at = box.value.split('\n').slice(0, last).join('\n').length;
    box.focus();
    box.setSelectionRange(at, at);
  }, last);
  await page.keyboard.press('ArrowDown');
  const one = (await state()).caret;
  await page.keyboard.press('ArrowDown');
  const two = (await state()).caret;
  await page.keyboard.press('ArrowUp');
  const up = (await state()).caret;
  await page.keyboard.press('ArrowDown');
  await page.keyboard.type('x');
  await page.waitForTimeout(300);
  const after = await state();
  say(one === last + 1 && two === last + 2 && up === last + 1 && after.lines - 3 === last + 2, `↓ from line ${last} goes to ${one}, then ${two}, ↑ back to ${up}, and a letter on ${last + 2} makes the code ${after.lines - 3} lines`);
} finally {
  await browser.close();
}
console.log(failed ? `${failed} not ok` : 'the room under the code is the box’s own');
process.exit(failed ? 1 : 0);
