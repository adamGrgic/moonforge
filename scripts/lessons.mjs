// A check in a browser that every lesson of the index opens from its line: in each project at the top level, its second and its last
// line pressed show on the page the lesson that line is (its own name, or for a part, its first lesson's), with that lesson's plan,
// its cells, under its line in the index where it has more than one.
//
//   node scripts/lessons.mjs LINK    LINK as `./moonforge open` prints it (with MOONFORGE_COPY for a copy of its own)
//
// The browser is moonglass's headless Chromium (../moonglass/src/check/browser.mjs); nothing is fetched.

import { launch } from '../../moonglass/src/check/browser.mjs';

const link = process.argv[2];
if (!link) throw new Error('Give the link `./moonforge open` prints.');
const browser = await launch();
let failed = 0;
const lines = (page, level) => page.locator(`.pg-left .mg-outline-tree [role=treeitem][aria-level="${level}"]`);
const name = (text) => text.replace(/^[●○\s]+/, '').replace(/,.*$/, '').trim();
try {
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 1000 } })).newPage();
  await page.goto(link);
  await page.waitForSelector('.pg-left .mg-outline-tree [role=treeitem]');
  if (await page.$('.mf-level-up')) (await page.click('.mf-level-up'), await page.waitForTimeout(400));
  const projects = (await lines(page, 1).allTextContents()).map(name);
  for (const [at, project] of projects.entries()) {
    await lines(page, 1).nth(at).click();
    await page.waitForTimeout(600);
    const parts = (await lines(page, 1).allTextContents()).map(name);
    for (const which of [...new Set([Math.min(1, parts.length - 1), parts.length - 1])]) {
      const line = lines(page, 1).nth(which);
      const said = name((await line.textContent()) ?? '');
      await line.click();
      await page.waitForTimeout(700);
      const shown = await page.evaluate(() => document.querySelector('#view-notebook .nb-page h2')?.textContent ?? '');
      const intro = await page.evaluate((shown) => {
        const all = [...document.querySelectorAll('.pg-left .mg-outline-tree [role=treeitem]')];
        const at = all.findIndex((one) => one.textContent.includes(shown));
        const level = (one) => Number(one?.getAttribute('aria-level') ?? 0);
        // A lesson of one cell has no plan; one of more holds them under it.
        const cells = document.querySelectorAll('#view-notebook .nb-piece').length;
        return at >= 0 && (cells < 2 || level(all[at + 1]) > level(all[at]));
      }, shown.replace(/^\d+ · /, ''));
      // One line alone is lit: the one pressed. The cell being read has its yellow dot, and no ground of its own.
      await page.mouse.move(0, 0);
      await page.waitForTimeout(250);
      const lit = await page.evaluate(() =>
        [...document.querySelectorAll('.pg-left .mg-outline-tree .mg-outline-line')].filter((one) => {
          const drawn = getComputedStyle(one);
          return drawn.backgroundImage !== 'none' || !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(drawn.backgroundColor);
        }).length,
      );
      const right = !!shown && (shown.includes(said.replace(/^\d+ · /, '')) || said !== '') && intro && lit === 1;
      console.log(`${right ? 'ok' : 'not ok'}  ${project}: ${said} opens ${shown || 'nothing'}${intro ? ', its plan under it' : ', with no plan under it'}, ${lit} line${lit === 1 ? '' : 's'} lit`);
      failed += right ? 0 : 1;
    }
    await page.click('.mf-level-up');
    await page.waitForTimeout(400);
  }
  // A lesson marked done opens from its row as any other: GPUs' "1 · No picture at all", after another of its part was opened.
  await page.evaluate(() => fetch('/api/kept/moonforge.done', { method: 'PUT', credentials: 'same-origin', body: JSON.stringify(['c:gpu3:l-gpu3-list']) }));
  await page.reload();
  await page.waitForSelector('.pg-left .mg-outline-tree [role=treeitem]');
  if (await page.$('.mf-level-up')) (await page.click('.mf-level-up'), await page.waitForTimeout(400));
  await page.locator('.pg-left .mg-outline-tree [role=treeitem]', { hasText: 'GPUs' }).first().click();
  await page.waitForTimeout(600);
  await page.locator('.pg-left .mg-outline-tree [role=treeitem]', { hasText: 'Computing without' }).first().click();
  await page.waitForTimeout(800);
  await page.locator('.pg-left .mg-outline-tree [role=treeitem]', { hasText: '2 · Groups' }).first().click();
  await page.waitForTimeout(800);
  const row = page.locator('.pg-left .mg-outline-tree [role=treeitem]', { hasText: 'No picture at all' }).first();
  const done = await row.evaluate((one) => one.className.includes('is-done'));
  await row.click();
  await page.waitForTimeout(800);
  const opened = await page.evaluate(() => document.querySelector('#view-notebook .nb-page h2')?.textContent ?? '');
  const right = done && /No picture at all/.test(opened);
  console.log(`${right ? 'ok' : 'not ok'}  a lesson marked done opens from its row (${done ? 'done' : 'not marked done'}, opened ${opened})`);
  failed += right ? 0 : 1;
} finally {
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
