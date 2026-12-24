// A check in a browser that switching on the page fades in the kit's manners: a lesson changed in place fades in at the full tier, and
// is shown at once with reduced motion.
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
    await context.close();
  }
} finally {
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
