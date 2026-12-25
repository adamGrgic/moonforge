// A check in a browser of the page on a phone (narrow.tsx, narrow.css), upright and on its side: one column with no sideways scroll;
// the index a drawer from the band's button, closed again by choosing a lesson in it; the foot's Lesson, Output and Ask each showing its
// own view; a picture, an Assembly lab and a program's step that is typed in, run and checked; the gear's menu inside the screen; and
// every press at least a finger wide.
//
//   node scripts/phone.mjs LINK    LINK as `./moonforge open` prints it (with MOONFORGE_COPY for a copy of its own)
//
// SHOTS=folder keeps a picture of each place it goes. The browser is moonglass's headless Chromium (../moonglass/src/check/browser.mjs);
// nothing is fetched.

import { launch } from '../../moonglass/src/check/browser.mjs';

const link = process.argv[2];
if (!link) throw new Error('Give the link `./moonforge open` prints.');
const shots = process.env.SHOTS;
const browser = await launch();
let failed = 0;
const say = (right, what) => (console.log(`${right ? 'ok' : 'not ok'}  ${what}`), (failed += right ? 0 : 1));
try {
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const shot = async (name) => shots && (await page.screenshot({ path: `${shots}/${name}.png` }));
  const rest = (ms = 700) => page.waitForTimeout(ms);
  await page.goto(link);
  await page.waitForSelector('.mf-foot');
  await rest(2500);

  const box = (selector) => page.evaluate((one) => {
    const found = [...document.querySelectorAll(one)].find((each) => each.checkVisibility());
    if (!found) return null;
    const { x, y, width, height } = found.getBoundingClientRect();
    return { x, y, width, height };
  }, selector);
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const view = () => page.evaluate(() => document.documentElement.dataset.mfView ?? null);
  const drawerOut = async () => {
    const at = await box('.pg-left');
    return !!at && at.x >= -1 && at.width > 100;
  };
  const line = (name) => page.locator('.pg-left .mg-outline-tree [role=treeitem]').filter({ has: page.locator(`.mg-outline-name:text-is("${name}")`) }).first();
  const press = async (name) => (await line(name).locator('.mg-outline-name').first().click(), await rest(900));
  // A part is unfolded by pressing its line, and folded by pressing it again: it is pressed only where it is folded.
  const unfold = async (name) => ((await line(name).getAttribute('aria-expanded')) === 'true' ? undefined : press(name));
  const toTop = async () => {
    while (await page.locator('.pg-left .mf-level-up').isVisible().catch(() => false)) (await page.locator('.pg-left .mf-level-up').click(), await rest(400));
  };
  const openDrawer = async () => (await drawerOut()) || (await page.click('.mf-index-button'), await rest(500));
  const shown = () => page.evaluate(() => [...document.querySelectorAll('.nb-page h2')].filter((one) => one.checkVisibility()).map((one) => one.textContent.trim()).join(' | '));

  // One column, a foot of three views, and every press of the band and the foot a finger wide.
  say(await page.evaluate(() => document.documentElement.hasAttribute('data-mf-narrow')), 'a phone upright is laid out as one column');
  say((await sideways()) <= 0, `the page does not scroll sideways (${await sideways()} px)`);
  const feet = await page.$$eval('.mf-foot-button', (all) => all.map((one) => [one.textContent.trim(), one.getBoundingClientRect().width, one.getBoundingClientRect().height]));
  say(feet.map(([name]) => name).join(',') === 'Lesson,Output,Ask', `the foot has Lesson, Output and Ask (${feet.map(([name]) => name).join(', ')})`);
  say(feet.every(([, w, h]) => w >= 44 && h >= 44), 'each of the foot’s buttons is at least 44 px each way');
  for (const one of ['.mf-index-button', '.mf-gear']) {
    const at = await box(one);
    say(!!at && at.width >= 44 && at.height >= 40, `${one} is a finger wide (${at ? `${Math.round(at.width)}×${Math.round(at.height)}` : 'not shown'})`);
  }
  say(!(await drawerOut()) && !(await box('.pg-side')), 'the index and the column beside the lesson are out of the way');
  await shot('1-lesson');

  // The index: out from the band's button, over the page; choosing a lesson in it opens the lesson and puts it back.
  await openDrawer();
  say(await drawerOut(), 'the band’s button puts the index out from the left');
  await toTop();
  await press('GPUs');
  await shot('2-index');
  await unfold('4 · Thinking in parallel');
  await press('Clouds');
  say(!(await drawerOut()), 'choosing a lesson in the index puts the index back');
  say((await shown()).includes('Clouds') || (await page.evaluate(() => document.querySelector('.nb-page')?.textContent?.includes('cloud'))), `the lesson chosen is the one shown (${(await shown()).slice(0, 60)})`);
  // Its picture: Output shows the column beside the lesson alone, as wide as the screen; the picture fits inside it.
  await page.locator('.nb .nb-code, .nb .mg-code').first().scrollIntoViewIfNeeded().catch(() => undefined);
  const run = page.locator('.nb button:text-is("Run")').first();
  if (await run.isVisible().catch(() => false)) (await run.click(), await rest(1500));
  await page.click('.mf-foot-button:has-text("Output")');
  await rest(800);
  const side = await box('.pg-side');
  say((await view()) === 'output' && !!side && side.width >= 400 && !(await box('.pg-main')), `Output shows what the piece comes to, the width of the screen (${side ? Math.round(side.width) : 0} px)`);
  const picture = await page.evaluate(() => {
    const one = [...document.querySelectorAll('.pg-side canvas, .pg-side img')].find((each) => each.checkVisibility());
    return one ? one.getBoundingClientRect().right : null;
  });
  say(picture === null || picture <= 413, `the picture fits the screen (its right edge at ${picture === null ? 'none drawn' : Math.round(picture)})`);
  say((await sideways()) <= 0, 'and nothing scrolls sideways');
  await shot('3-picture');
  await page.click('.mf-foot-button:has-text("Lesson")');
  await rest(600);
  say((await view()) === 'lesson' && !!(await box('.pg-main')), 'Lesson shows the notebook again');

  // An Assembly lab: its code in the column, and its registers under Output.
  await openDrawer();
  await toTop();
  await press('Assembly');
  await press('1 · Add up with a loop');
  await page.locator('.nb [data-file="loop.s"], .nb .nb-code').first().scrollIntoViewIfNeeded().catch(() => undefined);
  await rest(600);
  await shot('4-assembly');
  const code = await box('.nb .cm-editor, .nb .mg-code, .nb textarea');
  say(!!code && code.x >= 0 && code.x + code.width <= 413, `a cell of code fits the column (${code ? `${Math.round(code.x)}–${Math.round(code.x + code.width)}` : 'none'})`);
  await page.click('.mf-foot-button:has-text("Output")');
  await rest(700);
  say((await page.evaluate(() => document.querySelector('.pg-side')?.textContent ?? '')).toLowerCase().includes('register'), 'Output shows the lab’s registers');
  await shot('5-registers');
  await page.click('.mf-foot-button:has-text("Lesson")');
  await rest(500);

  // A program's step: typed into, run, and checked, with Run and Check my answer within reach under it.
  await openDrawer();
  await toTop();
  await press('Machine learning');
  const lessons = page.locator('.pg-left .mg-outline-tree [role=treeitem][aria-level="2"]');
  if ((await lessons.count()) === 0) await page.locator('.pg-left .mg-outline-tree [role=treeitem][aria-level="1"] .mg-outline-name').first().click();
  await rest(700);
  await page.locator('.pg-left .mg-outline-tree [role=treeitem][aria-level="2"] .mg-outline-name').first().click();
  await rest(1200);
  say(!(await drawerOut()), 'the drawer goes back for a lesson of a program too');
  const editor = page.locator('.nb .cm-content, .nb textarea').first();
  await editor.scrollIntoViewIfNeeded();
  await editor.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' ');
  await rest(300);
  const typing = await page.evaluate(() => {
    const at = document.activeElement?.getBoundingClientRect();
    return at ? { top: at.top, bottom: at.bottom } : null;
  });
  say(!!typing && typing.top >= 0 && typing.top < 915 - 56, 'what is typed into stands in sight above the foot');
  const check = page.locator('.nb button:text-is("Check my answer")').first();
  const under = await check.boundingBox();
  say(!!under && under.y < 915 * 3, `Check my answer is within reach under the cell (at ${under ? Math.round(under.y) : 'none'})`);
  await check.scrollIntoViewIfNeeded();
  await check.click();
  await rest(800);
  // The first program asks once whether programs may run on this computer; the dialog is answered as a person would.
  const asked = page.locator('.mg-dialog button:text-is("Run it")');
  if (await asked.isVisible().catch(() => false)) {
    const dialog = await box('.mg-dialog');
    say(!!dialog && dialog.x >= 0 && dialog.x + dialog.width <= 413, 'the dialog that asks first stands inside the screen');
    await asked.click();
  }
  const said = () => page.evaluate(() => {
    const one = [...document.querySelectorAll('.pg-check')].find((each) => each.checkVisibility() && each.querySelector('button'));
    if (!one) return '';
    const copy = one.cloneNode(true);
    copy.querySelectorAll('button').forEach((button) => button.remove());
    return copy.textContent.trim().slice(0, 90);
  });
  await page.waitForFunction(() => [...document.querySelectorAll('.pg-check')].some((one) => one.textContent.replace(/Run|Check my answer/g, '').trim().length > 0), null, { timeout: 60000 }).catch(() => undefined);
  const answer = await said();
  say(answer.length > 0, `Check my answer says what it found: ${answer}`);
  await shot('6-checked');

  // Ask: the whole screen between the band and the foot, and Lesson takes it away again.
  await page.click('.mf-foot-button:has-text("Ask")');
  await rest(900);
  const ask = await box('.mg-group[data-group="ask"]');
  say((await view()) === 'ask' && !!ask && ask.width >= 410 && ask.height >= 700, `Ask fills the screen (${ask ? `${Math.round(ask.width)}×${Math.round(ask.height)}` : 'not open'})`);
  say((await sideways()) <= 0, 'and nothing scrolls sideways with Ask open');
  await shot('7-ask');
  await page.click('.mf-foot-button:has-text("Lesson")');
  await rest(900);
  say(!(await box('.mg-group[data-group="ask"]')) && (await view()) === 'lesson', 'Lesson closes Ask and shows the notebook');

  // The gear's menu stands inside the screen.
  await page.click('.mf-gear');
  await rest(600);
  const menu = await box('.mg-menu');
  say(!!menu && menu.x >= 0 && menu.x + menu.width <= 413, `the gear’s menu stands inside the screen (${menu ? `${Math.round(menu.x)}–${Math.round(menu.x + menu.width)}` : 'not shown'})`);
  await shot('8-gear');
  await page.keyboard.press('Escape');

  // On its side, the phone is still one column.
  await page.setViewportSize({ width: 915, height: 412 });
  await rest(900);
  say(await page.evaluate(() => document.documentElement.hasAttribute('data-mf-narrow')), 'a phone on its side is laid out as one column too');
  say((await sideways()) <= 0, 'and does not scroll sideways');
  await shot('9-landscape');

  // A window as wide as a desktop's is as it was: no foot, the index and the column beside the lesson in their places.
  await page.setViewportSize({ width: 1400, height: 900 });
  await rest(900);
  say(await page.evaluate(() => !document.documentElement.hasAttribute('data-mf-narrow') && !document.querySelector('.mf-foot')), 'a window as wide as a desktop’s has no foot');
  say(!!(await box('.pg-left')) && !!(await box('.pg-side')), 'and has the index and the column beside the lesson in their places');
} finally {
  await browser.close();
}
console.log(failed ? `${failed} not ok` : 'the page works on a phone');
process.exit(failed ? 1 : 0);
