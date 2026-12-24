// A check in a browser of the page's motion and room: a lesson changed in place fades in at the full tier and Ask slides in, and both
// are at once with reduced motion; Ctrl+\ folds the index away and back with the page still there; and lesson 1, at 1920 by 1080,
// fits with nothing to scroll.
//
//   node scripts/fades.mjs LINK    LINK as `./moonforge open` prints it (with MOONFORGE_COPY for a copy of its own)
//
// The browser is moonglass's headless Chromium (../moonglass/src/check/browser.mjs); nothing is fetched.

import { launch } from '../../moonglass/src/check/browser.mjs';

const link = process.argv[2];
if (!link) throw new Error('Give the link `./moonforge open` prints.');
const browser = await launch();
let failed = 0;
try {
  for (const calm of [false, true]) {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: calm ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    await page.goto(link);
    await page.waitForSelector('.pg-left .mg-outline-tree [role=treeitem]');
    // Into the first project where the list of them is shown, then to a lesson that is not open.
    if (!(await page.$('.mf-level-up'))) (await page.locator('.pg-left .mg-outline-tree [role=treeitem]').first().click(), await page.waitForTimeout(500));
    const lines = page.locator('.pg-left .mg-outline-tree [role=treeitem][aria-level="1"]');
    const other = (await lines.allTextContents()).findIndex((one, at) => at > 0 && !/Conversation/.test(one));
    await lines.nth(other).click();
    const fading = await page
      .waitForFunction(() => document.querySelector('.nb-page[data-changed]')?.getAnimations().length || null, null, { timeout: 1500 })
      .then((one) => one.jsonValue(), () => 0);
    const right = calm ? !fading : fading > 0;
    console.log(`${right ? 'ok' : 'not ok'}  ${calm ? 'with reduced motion another lesson is shown at once' : 'at the full tier another lesson fades in'} (${fading} animations)`);
    failed += right ? 0 : 1;
    // Ask comes in from the right, its column growing, at the full tier; at once with reduced motion.
    await page.click('.ask-button');
    const sliding = await page.evaluate(() => document.querySelector('.mg-group[data-group="ask"]')?.parentElement?.getAnimations().length ?? -1);
    const slides = calm ? sliding === 0 : sliding > 0;
    console.log(`${slides ? 'ok' : 'not ok'}  ${calm ? 'with reduced motion Ask is there at once' : 'at the full tier Ask slides in'} (${sliding} animations)`);
    failed += slides ? 0 : 1;
    await page.click('.ask-button');
    await page.waitForFunction(() => !document.querySelector('.mg-group[data-group="ask"]'), null, { timeout: 2000 }).catch(() => {});
    if (!calm) {
      // Ctrl+\ folds the index and the page stays; again, and the index is back.
      await page.locator('.nb-page h2').click();
      await page.keyboard.press('Control+Backslash');
      await page.waitForTimeout(500);
      const folded = await page.evaluate(() => [document.querySelector('.pg-left')?.getBoundingClientRect().width ?? -1, document.querySelector('.nb-page')?.checkVisibility() ?? false]);
      await page.keyboard.press('Control+Backslash');
      await page.waitForTimeout(500);
      const back = await page.evaluate(() => document.querySelector('.pg-left')?.getBoundingClientRect().width ?? -1);
      const right = folded[0] < 2 && folded[1] && back > 200;
      console.log(`${right ? 'ok' : 'not ok'}  Ctrl+\\ folds the index away with the page still there, and brings it back (${folded[0]}, ${folded[1]}, ${back})`);
      failed += right ? 0 : 1;
    }
    await context.close();
  }
  // Lesson 1 fits a 1920 by 1080 window with nothing to scroll.
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();
  await page.goto(link);
  await page.waitForSelector('.pg-left .mg-outline-tree [role=treeitem]');
  if (!(await page.$('.mf-level-up'))) (await page.locator('.pg-left .mg-outline-tree [role=treeitem]').first().click(), await page.waitForTimeout(500));
  await page.locator('.pg-left .mg-outline-tree [role=treeitem][aria-level="1"]').first().click();
  await page.waitForTimeout(800);
  const room = await page.evaluate(() => { const nb = document.querySelector('.pg-main > .nb'); return [nb.scrollHeight, nb.clientHeight, document.querySelector('.nb-page h2')?.textContent]; });
  const fits = room[0] <= room[1];
  console.log(`${fits ? 'ok' : 'not ok'}  ${room[2]} fits at 1920 by 1080 with nothing to scroll (${room[0]} of ${room[1]})`);
  failed += fits ? 0 : 1;
  await context.close();
} finally {
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
