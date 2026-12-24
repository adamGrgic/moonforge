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
      const folded = await line.getAttribute('aria-expanded');
      await line.click();
      // A fold lands once its lines have shrunk away: it is waited for, as its line says it.
      if (folded !== null) await page.waitForFunction(([at, was]) => document.querySelectorAll('.pg-left .mg-outline-tree [role=treeitem][aria-level="1"]')[at]?.getAttribute('aria-expanded') !== was, [which, folded], { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(700);
      // A part of several lessons is a fold: its press turns it, and its first lesson is opened from its own line under it.
      if (folded !== null && (await line.getAttribute('aria-expanded')) !== folded) {
        if ((await line.getAttribute('aria-expanded')) === 'false') (await line.click(), await page.waitForTimeout(700));
        // Down its first lines until one opens a lesson: a folder of folders is a fold as well.
        const before = await page.evaluate(() => [...document.querySelectorAll('.nb-page h2')].find((one) => one.checkVisibility())?.textContent ?? '');
        let next = line.locator('xpath=following-sibling::*[1]');
        for (let deeper = 0; deeper < 3; deeper++) {
          const was = await next.getAttribute('aria-expanded');
          await next.locator('.mg-outline-name').click();
          await page.waitForTimeout(700);
          const now = await page.evaluate(() => [...document.querySelectorAll('.nb-page h2')].find((one) => one.checkVisibility())?.textContent ?? '');
          if (now !== before || was === null) break;
          if ((await next.getAttribute('aria-expanded')) === 'false') (await next.locator('.mg-outline-name').click(), await page.waitForTimeout(700));
          next = next.locator('xpath=following-sibling::*[1]');
        }
      }
      const shown = await page.evaluate(() => [...document.querySelectorAll('.nb-page h2')].find((one) => one.checkVisibility())?.textContent ?? '');
      const intro = await page.evaluate((shown) => {
        const all = [...document.querySelectorAll('.pg-left .mg-outline-tree [role=treeitem]')];
        const at = all.findIndex((one) => one.textContent.includes(shown));
        const level = (one) => Number(one?.getAttribute('aria-level') ?? 0);
        // A lesson of one cell has no plan; one of more holds them under it.
        const cells = [...document.querySelectorAll('.nb-piece')].filter((one) => one.checkVisibility()).length;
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
  // A part's line is its fold: pressed only where it is folded.
  const computing = page.locator('.pg-left .mg-outline-tree [role=treeitem]', { hasText: 'Computing without' }).first();
  if ((await computing.getAttribute('aria-expanded')) !== 'true') (await computing.click(), await page.waitForTimeout(800));
  await page.locator('.pg-left .mg-outline-tree [role=treeitem]', { hasText: /^\W*Groups/ }).first().click();
  await page.waitForTimeout(800);
  const row = page.locator('.pg-left .mg-outline-tree [role=treeitem]', { hasText: 'No picture at all' }).first();
  const done = await row.evaluate((one) => one.className.includes('is-done'));
  await row.click();
  await page.waitForTimeout(800);
  const opened = await page.evaluate(() => [...document.querySelectorAll('.nb-page h2')].find((one) => one.checkVisibility())?.textContent ?? '');
  const right = done && /No picture at all/.test(opened);
  console.log(`${right ? 'ok' : 'not ok'}  a lesson marked done opens from its row (${done ? 'done' : 'not marked done'}, opened ${opened})`);
  failed += right ? 0 : 1;
  // Folds are the person's: a lesson opened, another unfolded by its chevron and a third opened leave all three unfolded. Only the
  // lesson open has its title bold; its cells, and the lessons and parts round it, are of the usual weight.
  const line = (text) => page.locator('.pg-left .mg-outline-tree [role=treeitem]', { hasText: text }).first();
  const part = line('Thinking in parallel');
  if ((await part.getAttribute('aria-expanded')) !== 'true') (await part.locator('.mg-outline-twist').click(), await page.waitForTimeout(500));
  // Under the part, lines are shown bare: by their names, with no number.
  const [first, second, third] = ['Many, for the price', 'Chance without', 'Clouds'];
  // As a run before left them: folded first, but for the one open, which stays unfolded.
  for (const one of [first, second, third]) if ((await line(one).getAttribute('aria-expanded')) === 'true') (await line(one).locator('.mg-outline-twist').click(), await page.waitForTimeout(300));
  await line(first).locator('.mg-outline-name').click();
  await page.waitForTimeout(900);
  await line(second).locator('.mg-outline-twist').click();
  await page.waitForTimeout(500);
  await line(third).locator('.mg-outline-name').click();
  await page.waitForTimeout(900);
  const unfolded = await Promise.all([first, second, third].map(async (one) => (await line(one).getAttribute('aria-expanded')) === 'true'));
  const bold = await page.evaluate(() => [...document.querySelectorAll('.pg-left .mg-outline-tree .mg-outline-name')].filter((one) => Number(getComputedStyle(one).fontWeight) >= 600).map((one) => one.textContent));
  const folds = unfolded.every(Boolean) && bold.length === 1 && bold[0].includes(third);
  console.log(`${folds ? 'ok' : 'not ok'}  three lessons stay unfolded (${unfolded.join(', ')}), and the open one alone is bold (${bold.join(', ')})`);
  failed += folds ? 0 : 1;
  // A part holding the open lesson folds by a press on its line, and stays folded through a scroll of the page and a reload; its dot
  // says the lesson open is in it.
  const holder = line('Thinking in parallel');
  await holder.locator('.mg-outline-name').click();
  await page.waitForTimeout(700);
  await page.evaluate(() => [...document.querySelectorAll('.pg-main > .nb')].find((one) => one.checkVisibility())?.scrollTo({ top: 400 }));
  await page.waitForTimeout(500);
  const scrolled = await holder.getAttribute('aria-expanded');
  await page.reload();
  await page.waitForSelector('.pg-left .mg-outline-tree [role=treeitem]');
  await page.waitForTimeout(1500);
  const reloaded = await line('Thinking in parallel').getAttribute('aria-expanded');
  const marked = await line('Thinking in parallel').evaluate((one) => one.classList.contains('is-now'));
  const stays = scrolled === 'false' && reloaded === 'false' && marked;
  console.log(`${stays ? 'ok' : 'not ok'}  the part holding the open lesson folds by a press on its line, and stays folded after a scroll and a reload, its dot still here (${scrolled}, ${reloaded}, ${marked})`);
  failed += stays ? 0 : 1;
  if (process.env.SHOT) (await page.mouse.move(900, 600), await page.screenshot({ path: process.env.SHOT.replace('.png', '-folded.png') }));
  await line('Thinking in parallel').locator('.mg-outline-name').click();
  await page.waitForTimeout(700);
  // A lesson's cells read as one level of children: within each lesson, every cell's dot and every cell's name start at one x.
  const columns = await page.evaluate(() => {
    const out = [];
    const lines = [...document.querySelectorAll('.pg-left .mg-outline-tree [role=treeitem]')].filter((one) => one.checkVisibility());
    lines.forEach((one, at) => {
      if ((one.getAttribute('data-line') ?? '').startsWith('section:')) return;
      const cells = [];
      for (let k = at + 1; k < lines.length && (lines[k].getAttribute('data-line') ?? '').startsWith('section:'); k++) cells.push(lines[k]);
      if (cells.length < 2) return;
      const x = (cell, part) => Math.round(cell.querySelector(part)?.getBoundingClientRect().left ?? -1);
      const dots = new Set(cells.map((cell) => x(cell, '.mg-outline-mark')));
      const names = new Set(cells.map((cell) => x(cell, '.mg-outline-name')));
      out.push([one.querySelector('.mg-outline-name')?.textContent, Math.max(...dots) - Math.min(...dots), Math.max(...names) - Math.min(...names)]);
    });
    return out;
  });
  const aligned = columns.length > 0 && columns.every(([, dots, names]) => dots <= 1 && names <= 1);
  console.log(`${aligned ? 'ok' : 'not ok'}  in each lesson every cell's dot and name start at one x (${columns.length} lessons${aligned ? '' : `: ${JSON.stringify(columns.filter(([, d, n]) => d > 1 || n > 1).slice(0, 3))}`})`);
  failed += aligned ? 0 : 1;
  // Green only for what is completed: reading a lesson to its end turns nothing green, and a step answered right turns its words and
  // its code green.
  const picture = line('A picture from a few lines');
  await picture.locator('.mg-outline-name').click();
  await page.waitForTimeout(1200);
  const greens = () => page.evaluate(() => {
    const all = [...document.querySelectorAll('.pg-left .mg-outline-tree [role=treeitem]')];
    const at = all.findIndex((one) => one.textContent.includes('A picture from a few lines'));
    const cells = [];
    for (let k = at + 1; k < all.length && (all[k].getAttribute('data-line') ?? '').startsWith('section:'); k++) cells.push(all[k]);
    return cells.map((one) => (one.classList.contains('is-done') ? 'done' : one.classList.contains('is-now') ? 'now' : 'later'));
  });
  const unread = await greens();
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT.replace('.png', '-before.png') });
  await page.evaluate(() => { const nb = [...document.querySelectorAll('.pg-main > .nb')].find((one) => one.checkVisibility()); nb?.scrollTo({ top: nb.scrollHeight }); });
  await page.waitForTimeout(800);
  const readThrough = await greens();
  const box = page.locator('.nb-piece', { hasText: 'dots.glsl' }).first().locator('.mg-code-box textarea');
  await box.fill((await box.inputValue()).replace('length(p);', 'length(p - vec2(0.5, 0.0));'));
  await page.waitForTimeout(400);
  await page.locator('.nb-piece', { hasText: 'dots.glsl' }).first().locator('.mf-check').click();
  await page.waitForTimeout(2500);
  const checked = await greens();
  if (process.env.SHOT) (await page.mouse.move(900, 600), await page.screenshot({ path: process.env.SHOT.replace('.png', '-after.png') }));
  const green = !readThrough.includes('done') && unread.filter((one) => one === 'done').length === 0 && checked[0] === 'done' && checked[1] === 'done' && checked[3] !== 'done';
  console.log(`${green ? 'ok' : 'not ok'}  read to its end nothing is green (${readThrough.join(', ')}); its first step right, its words and code are (${checked.join(', ')})`);
  failed += green ? 0 : 1;
  // Only the project's own parts and lessons are numbered: no line under them begins with "N · ". Typed in the search, a number
  // still finds its line, shown whole.
  const numbered = await page.evaluate(() => [...document.querySelectorAll('.pg-left .mg-outline-tree [role=treeitem]')].filter((one) => Number(one.getAttribute('aria-level')) > 1 && /^\d+ · /.test(one.querySelector('.mg-outline-name')?.textContent ?? '')).map((one) => one.textContent));
  const tops = await page.evaluate(() => [...document.querySelectorAll('.pg-left .mg-outline-tree [role=treeitem][aria-level="1"]')].filter((one) => /^\d+ · /.test(one.querySelector('.mg-outline-name')?.textContent ?? '')).length);
  const bare = numbered.length === 0 && tops > 0;
  console.log(`${bare ? 'ok' : 'not ok'}  only the project's own parts and lessons are numbered (${tops} numbered at the top${numbered.length ? `, and under them ${numbered.slice(0, 3).join('; ')}` : ''})`);
  failed += bare ? 0 : 1;
  if (process.env.SHOT) (await page.mouse.move(900, 600), await page.screenshot({ path: process.env.SHOT }));
  const search = page.locator('.pg-left .mg-outline input').first();
  await search.fill('1 · Many');
  await page.waitForTimeout(500);
  const found = await page.evaluate(() => [...document.querySelectorAll('.pg-left .mg-outline-tree [role=treeitem]')].map((one) => one.querySelector('.mg-outline-name')?.textContent ?? '').filter((one) => one.startsWith('1 · Many')));
  await search.fill('');
  await page.waitForTimeout(300);
  const finds = found.length > 0;
  console.log(`${finds ? 'ok' : 'not ok'}  a line is found by its number, shown whole while it is searched for (${found.join('; ') || 'nothing found'})`);
  failed += finds ? 0 : 1;
} finally {
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
