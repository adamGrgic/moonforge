// A check in a browser that nothing of the page scrolls sideways, with Ask open: the index, the page, the column beside it and the
// window, each at 1280 and 1920 px wide. A code block may scroll by itself, as its lines are its own.
//
//   node scripts/sideways.mjs LINK    LINK as `./moonforge open` prints it (with MOONFORGE_COPY for a copy of its own)
//
// The browser is moonglass's headless Chromium (../moonglass/src/check/browser.mjs); nothing is fetched.

import { launch } from '../../moonglass/src/check/browser.mjs';

const link = process.argv[2];
if (!link) throw new Error('Give the link `./moonforge open` prints.');
const browser = await launch();
let failed = 0;
try {
  for (const width of [1280, 1920]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 } });
    const page = await context.newPage();
    await page.goto(link);
    await page.waitForSelector('.mg-workbench');
    if (!(await page.$('.pg-ask'))) await page.click('.ask-button');
    await page.waitForSelector('.pg-ask');
    await page.waitForSelector('.pg-left .mg-outline-tree');
    const wide = await page.evaluate(() => {
      const held = ['html', '.pg-left .mg-outline-tree', '.pg-main > .nb', '.pg-side .pg-body', '.pg-ask-body'];
      return held.flatMap((one) => [...document.querySelectorAll(one)].filter((each) => each.scrollWidth > each.clientWidth + 1).map((each) => `${one} ${each.scrollWidth} > ${each.clientWidth}`));
    });
    for (const one of wide) console.log(`not ok  ${width} px: ${one}`);
    if (!wide.length) console.log(`ok  ${width} px: nothing scrolls sideways with Ask open`);
    failed += wide.length;
    await context.close();
  }
} finally {
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
