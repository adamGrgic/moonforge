// A check in a browser of the page's motion and room: a lesson changed in place fades in at the full tier and Ask slides in, and both
// are at once with reduced motion; Ctrl+\ folds the index away and back with the page still there; and lesson 1, at 1920 by 1080,
// scrolls no further than what is on it. Each motion is measured frame by frame as well: Ask opening and closing, a fold of the index opening and
// closing, Ctrl+\, the gear's menu and a lesson's fade each pass through values between where they begin and end, so none is its last
// state at once, and an opening is still under way 150 ms in.
//
//   node scripts/fades.mjs LINK    LINK as `./moonforge open` prints it (with MOONFORGE_COPY for a copy of its own)
//
// The browser is moonglass's headless Chromium (../moonglass/src/check/browser.mjs); nothing is fetched.

import { launch } from '../../moonglass/src/check/browser.mjs';

const link = process.argv[2];
if (!link) throw new Error('Give the link `./moonforge open` prints.');
const browser = await launch();
let failed = 0;
/** What `measure` reads, frame by frame from just before `act` is done until `ms` after: [ms since, value]. */
const frames = (page, act, measure, ms = 520) =>
  page.evaluate(
    async ({ act, measure, ms }) => {
      const read = new Function(`return (${measure})`);
      const out = [[0, read()]];
      const start = performance.now();
      new Function(act)();
      await new Promise((done) => {
        const tick = () => {
          const at = performance.now() - start;
          out.push([Math.round(at), read()]);
          if (at < ms) requestAnimationFrame(tick);
          else done();
        };
        requestAnimationFrame(tick);
      });
      return out;
    },
    { act, measure, ms },
  );
/** Whether a motion went through values between its first and its last, and, where it opens, was still under way at 150 ms. */
const eased = (seen, opening) => {
  const first = seen[0][1];
  const last = seen.at(-1)[1];
  // Near either end is within a fiftieth of the way: a px for a width, a hundredth for an opacity.
  const near = Math.abs(last - first) / 50;
  const between = seen.filter(([, value]) => Math.abs(value - first) > near && Math.abs(value - last) > near).length;
  const later = seen.find(([at]) => at >= 150)?.[1];
  return last !== first && between >= 3 && (!opening || Math.abs(later - last) > near);
};
const said = (seen) => seen.filter((_, at) => at % 3 === 0).map(([at, value]) => `${at}:${Math.round(value * 100) / 100}`).join(' ');
try {
  for (const calm of [false, true]) {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: calm ? 'reduce' : 'no-preference', bypassCSP: true });
    const page = await context.newPage();
    await page.goto(link);
    await page.waitForSelector('.pg-left .mg-outline-tree [role=treeitem]');
    // Into the first project where the list of them is shown, then to a lesson that is not open.
    if (!(await page.$('.mf-level-up'))) (await page.locator('.pg-left .mg-outline-tree [role=treeitem]').first().click(), await page.waitForTimeout(500));
    const lines = page.locator('.pg-left .mg-outline-tree [role=treeitem][aria-level="1"]');
    // One that is not open already, whatever an earlier run left open.
    const open = await lines.evaluateAll((all) => all.map((one) => one.classList.contains('is-now')));
    const other = (await lines.allTextContents()).findIndex((one, at) => at > 0 && !open[at] && !/Conversation/.test(one));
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
      // Frame by frame: Ask opening and closing, the page beside it giving up its room on the same curve.
      const askWidth = `document.querySelector('.mg-group[data-group="ask"]')?.parentElement?.getBoundingClientRect().width ?? 0`;
      const pageWidth = `document.querySelector('.pg-main')?.getBoundingClientRect().width ?? 0`;
      const opening = await frames(page, `document.querySelector('.ask-button').click()`, askWidth);
      const opens = eased(opening, true);
      console.log(`${opens ? 'ok' : 'not ok'}  Ask opens eased, still under way at 150 ms (${said(opening)})`);
      failed += opens ? 0 : 1;
      await page.waitForTimeout(300);
      // Each way of closing it slides out, the page widening on the same curve, and the group goes only at the end; the same with the
      // desktop window's mark on the root, and while what is in Ask is drawn again as it goes.
      const ways = [
        ['its button', `document.querySelector('.ask-button').click()`],
        ['its key (Alt+9)', `window.app.run('panel.ask')`],
        ['Esc inside it', `document.querySelector('.pg-ask textarea, .pg-ask button, .pg-ask').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`],
        ['its button, in the desktop window', `document.documentElement.setAttribute('data-desktop', ''); document.querySelector('.ask-button').click()`],
        ['its button, drawn again as it goes', `document.querySelector('.ask-button').click(); const group = document.querySelector('.mg-group[data-group="ask"]'); group.className = group.className; window.app.setDock((was) => ({ ...was }))`],
      ];
      for (const [way, act] of ways) {
        if (!(await page.$('.mg-group[data-group="ask"]'))) (await page.click('.ask-button'), await page.waitForTimeout(500));
        const closing = await frames(page, act, pageWidth, 360);
        const there = await page.evaluate(() => !!document.querySelector('.mg-group[data-group="ask"]'));
        const closes = eased(closing, false) && !there;
        console.log(`${closes ? 'ok' : 'not ok'}  Ask closed by ${way} slides out, the page taking its room back as it goes (${said(closing)})`);
        failed += closes ? 0 : 1;
        await page.evaluate(() => document.documentElement.removeAttribute('data-desktop'));
      }
      await page.waitForFunction(() => !document.querySelector('.mg-group[data-group="ask"]'), null, { timeout: 2000 }).catch(() => {});
      // The dock draws the page anew as Ask comes and goes: it stays where it was scrolled, and does not fade in again.
      const target = await page.evaluate(() => {
        const nb = document.querySelector('.pg-main > .nb');
        const to = Math.min(300, nb.scrollHeight - nb.clientHeight);
        nb.scrollTo({ top: to });
        return to;
      });
      await page.waitForTimeout(300);
      const kept = [];
      for (let k = 0; k < 2; k++) {
        await page.click('.ask-button');
        await page.waitForTimeout(700);
        kept.push(await page.evaluate(() => [Math.round(document.querySelector('.pg-main > .nb')?.scrollTop ?? -1), document.getAnimations().filter((one) => one.animationName === 'mg-presence-fade-in' && one.playState === 'running').length]));
      }
      // A narrower page wraps its words again, so it may stand a few lines from where it was; never back at its top.
      const stays = target > 50 && kept.every(([top, fading]) => Math.abs(top - target) < 80 && fading === 0);
      console.log(`${stays ? 'ok' : 'not ok'}  the page stays where it was scrolled as Ask opens and closes, with nothing fading in again (at ${target}: ${JSON.stringify(kept)})`);
      failed += stays ? 0 : 1;
      // A fold of the index: the first line under a folded branch grows in, and shrinks away as it is folded again.
      // One folded, or, where an earlier run left every one unfolded, one that holds no lesson open folded first.
      const branch = await page.evaluate(async () => {
        const shown = (state) => [...document.querySelectorAll(`.pg-left .mg-outline-tree [role=treeitem][aria-expanded="${state}"]`)].filter((line) => line.checkVisibility());
        const folded = shown('false')[0];
        if (folded) return folded.getAttribute('data-line');
        const open = shown('true').find((line) => !line.classList.contains('is-now'));
        if (!open) return null;
        open.querySelector('.mg-outline-twist').click();
        await new Promise((done) => setTimeout(done, 600));
        return open.getAttribute('data-line');
      });
      if (branch) {
        const twist = `document.querySelector('.pg-left [data-line="${branch}"] .mg-outline-twist').click()`;
        // Where the line after the branch's own lines stands: moved down as they grow in, and up as they shrink away.
        const next = `(() => { const line = document.querySelector('.pg-left [data-line="${branch}"]'); let below = line; while (below && below.nextElementSibling && Number(below.nextElementSibling.getAttribute('aria-level')) > Number(line.getAttribute('aria-level'))) below = below.nextElementSibling; return below.nextElementSibling?.getBoundingClientRect().top ?? 0; })()`;
        const unfolding = await frames(page, twist, next);
        const unfolds = eased(unfolding, true);
        console.log(`${unfolds ? 'ok' : 'not ok'}  a fold of the index opens eased, its lines growing in (${said(unfolding)})`);
        failed += unfolds ? 0 : 1;
        await page.waitForTimeout(200);
        const folding = await frames(page, twist, next, 360);
        const folds = eased(folding, false);
        console.log(`${folds ? 'ok' : 'not ok'}  and closes eased, the line after it moving up rather than jumping (${said(folding)})`);
        failed += folds ? 0 : 1;
      } else (console.log('not ok  there is a folded branch in the index to unfold'), (failed += 1));
      // Ctrl+\ frame by frame.
      await page.locator('.nb-page h2').click();
      const left = `document.querySelector('.pg-left')?.getBoundingClientRect().width ?? 0`;
      const press = `document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: '\\\\', code: 'Backslash', ctrlKey: true, bubbles: true }))`;
      const away = await frames(page, press, left, 360);
      await page.waitForTimeout(200);
      const comes = await frames(page, press, left);
      const index = eased(away, false) && eased(comes, true);
      console.log(`${index ? 'ok' : 'not ok'}  Ctrl+\\ folds the index eased and brings it back eased (${said(away)} / ${said(comes)})`);
      failed += index ? 0 : 1;
      // The gear's menu comes in eased.
      const menu = await frames(page, `document.querySelector('.mf-gear').click()`, `document.querySelector('.mg-menu-layer') ? Number(getComputedStyle(document.querySelector('.mg-menu-layer')).opacity) : 0`);
      const menus = eased(menu, true);
      console.log(`${menus ? 'ok' : 'not ok'}  the gear's menu opens eased (${said(menu)})`);
      failed += menus ? 0 : 1;
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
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
  // Lesson 1 at 1920 by 1080.
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();
  await page.goto(link);
  await page.waitForSelector('.pg-left .mg-outline-tree [role=treeitem]');
  if (!(await page.$('.mf-level-up'))) (await page.locator('.pg-left .mg-outline-tree [role=treeitem]').first().click(), await page.waitForTimeout(500));
  await page.locator('.pg-left .mg-outline-tree [role=treeitem][aria-level="1"]').first().click();
  await page.waitForTimeout(800);
  // Since lessons have steps, lesson 1 is longer than a window: what is held is that the page has no room of its own under its last
  // row (the Add row under the last cell), so it scrolls only as far as what is on it, and a lesson that fits has nothing to scroll.
  const room = await page.evaluate(() => {
    const nb = document.querySelector('.pg-main > .nb');
    const last = [...nb.querySelectorAll('.nb-add')].at(-1) ?? nb.querySelector('.nb-page');
    const end = last.getBoundingClientRect().bottom - nb.getBoundingClientRect().top + nb.scrollTop;
    return [Math.round(nb.scrollHeight - end), nb.scrollHeight, nb.clientHeight, document.querySelector('.nb-page h2')?.textContent];
  });
  const fits = room[0] <= 96;
  console.log(`${fits ? 'ok' : 'not ok'}  ${room[3]} at 1920 by 1080 scrolls no further than what is on it (${room[0]} px under its last row, ${room[1]} of ${room[2]})`);
  failed += fits ? 0 : 1;
  await context.close();
} finally {
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
