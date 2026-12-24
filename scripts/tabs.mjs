// A check in a browser that each tab of the page holds a lesson of its own: a lesson opened in the first tab, then another in a tab
// opened by +, each shown again as its tab is gone to, the first tab's title unchanged; a lesson open in one tab opened from another
// goes to the tab that has it; and the tabs and their lessons are there again after a reload.
//
//   node scripts/tabs.mjs LINK    LINK as `./moonforge open` prints it (with MOONFORGE_COPY for a copy of its own)
//
// The browser is moonglass's headless Chromium (../moonglass/src/check/browser.mjs); nothing is fetched.

import { launch } from '../../moonglass/src/check/browser.mjs';

const link = process.argv[2];
if (!link) throw new Error('Give the link `./moonforge open` prints.');
const browser = await launch();
let failed = 0;
const say = (right, what) => (console.log(`${right ? 'ok' : 'not ok'}  ${what}`), (failed += right ? 0 : 1));
try {
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 1000 } })).newPage();
  await page.goto(link);
  await page.waitForSelector('.pg-left .mg-outline-tree [role=treeitem]');
  await page.waitForTimeout(1500);
  const lines = (level) => page.locator(`.pg-left .mg-outline-tree [role=treeitem][aria-level="${level}"]`);
  const shown = () => page.evaluate(() => [...document.querySelectorAll('.nb-page h2')].filter((one) => one.checkVisibility()).map((one) => one.textContent).join(' | '));
  const tabs = () => page.$$eval('.mg-group[data-group] .mg-tabbar .mg-tab', (all) => all.map((one) => [one.id.replace(/^tab-/, ''), one.textContent.trim(), one.getAttribute('aria-selected') === 'true']));
  const titleOf = async (id) => (await tabs()).find(([tab]) => tab === id)?.[1] ?? null;
  const press = async (line) => (await line.locator('.mg-outline-name').click(), await page.waitForTimeout(900));
  // Into a project with lessons, at the index's level of one project.
  if (await page.$('.mf-level-up')) (await page.click('.mf-level-up'), await page.waitForTimeout(400));
  await press(lines(1).first());
  const first = lines(1).nth(0);
  await press(first);
  const one = await shown();
  const firstTab = (await tabs()).find(([, , on]) => on)?.[0];
  const oneTitle = await titleOf(firstTab);
  say(!!one && !!oneTitle, `the first tab shows ${one}, titled ${oneTitle}`);
  // A new tab: the index at its top level, then a lesson of the same project chosen in it.
  await page.locator('.mg-tabs-new').first().click();
  await page.waitForTimeout(700);
  const blank = (await tabs()).find(([, , on]) => on)?.[0];
  say(blank !== firstTab && !(await shown()), `+ opens a blank tab (${blank}), with no lesson in it`);
  say(!!(await page.$('.pg-left .mg-outline-tree [role=treeitem][aria-level="1"]')) && !(await page.$('.mf-level-up')), 'a blank tab shows the index at its top level');
  await press(lines(1).first());
  await press(lines(1).nth(1));
  const two = await shown();
  const now = await tabs();
  say(!!two && two !== one && now.find(([tab]) => tab === blank)?.[2] === true, `the lesson chosen in it opens there: ${two}`);
  say((await titleOf(firstTab)) === oneTitle, `the first tab's title is unchanged: ${await titleOf(firstTab)}`);
  say((await titleOf(blank)) !== 'New tab', `the new tab is titled by its lesson: ${await titleOf(blank)}`);
  // Going to each tab shows its own lesson, scrolled where it was left.
  const scrolledTo = () => page.evaluate(() => Math.round([...document.querySelectorAll('.pg-main > .nb')].find((one) => one.checkVisibility())?.scrollTop ?? -1));
  await page.evaluate(() => [...document.querySelectorAll('.pg-main > .nb')].find((one) => one.checkVisibility())?.scrollTo({ top: 300 }));
  await page.waitForTimeout(500);
  const left = await scrolledTo();
  await page.locator(`#tab-${firstTab}`).click();
  await page.waitForTimeout(900);
  say((await shown()) === one, `going to the first tab shows ${await shown()}`);
  await page.locator(`#tab-${blank}`).click();
  await page.waitForTimeout(900);
  say((await shown()) === two, `going back to the second shows ${await shown()}`);
  say(Math.abs((await scrolledTo()) - left) < 4, `scrolled where it was left: ${await scrolledTo()} of ${left}`);
  // The first tab's lesson, opened from the second, goes to the first.
  await press(lines(1).nth(0));
  const after = await tabs();
  say(after.find(([tab]) => tab === firstTab)?.[2] === true && (await titleOf(blank)) === (now.find(([tab]) => tab === blank)?.[1] ?? ''), 'a lesson open in another tab is gone to there, and this tab keeps its own');
  // Across a reload.
  await page.reload();
  await page.waitForSelector('.pg-left .mg-outline-tree [role=treeitem]');
  await page.waitForTimeout(1800);
  const kept = await tabs();
  say(kept.length >= 2 && (await shown()) === one, `after a reload the tabs are there (${kept.map(([, title]) => title).join(', ')}) and the one in front shows ${await shown()}`);
  await page.locator(`#tab-${blank}`).click();
  await page.waitForTimeout(900);
  say((await shown()) === two, `and the second shows its own: ${await shown()}`);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
} finally {
  await browser.close();
}
console.log(failed ? `${failed} not ok` : 'every tab holds its own lesson');
process.exit(failed ? 1 : 0);
