// A check in a browser of the page on a phone (narrow.tsx, narrow.css), upright and on its side: one column with no sideways scroll;
// the index a drawer from the band's button, closed again by choosing a lesson in it; the foot's Lesson, Output and Ask each showing its
// own view; a picture, an Assembly lab and a program's step that is typed in, run and checked; the gear's menu inside the screen; and
// every press at least a finger wide. At 360, 390 and 412, dark and light, the band's buttons stand and are pressed with Ask open as
// with it closed, and so are the tabs' row's. The view the foot names is the one seen: with Ask pressed twice, after Esc in it, with the page
// loaded again, and with a lesson or a tab chosen from Ask. At 390 by 844, dark and light, the tabs and the top of the title are read
// dot by dot: nothing lies over them that is not there with the foot hidden. Last, a tab chosen in the ⌄ list over Ask comes up where it
// was left, with reduced motion and with motion.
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

  // The top band with Ask open is as it is with Ask closed: each of its buttons in its place, and nothing over it that takes its press.
  // Ask stands in a drawer of the kit's that is as tall as the window, and takes the presses under the band.
  const BAND = { 'the index’s button': '.mf-index-button', 'the workspace': '.mf-where-top .mg-switcher', 'the gear': '.mf-gear' };
  const ASK = '.mg-group[data-group="ask"]';
  // The tabs' row lies under the band, which lets presses through to it, with Ask closed and open.
  const TAB = '.mg-group[data-group="code"] .mg-tab[aria-selected="true"]';
  const ROW = { 'the tab in front': TAB, 'its ×': `${TAB} .mg-tab-close`, 'the ⌄ of every tab': '.mg-group[data-group="code"] .mg-tabs-all-button', 'the +': '.mg-group[data-group="code"] .mg-tabs-new' };
  for (const look of ['dark', 'light']) {
    for (const wide of [360, 390, 412]) {
      // A link works once: the sign-in it gave the first window is given to this one.
      const phone = await browser.newContext({ viewport: { width: wide, height: 844 }, isMobile: true, hasTouch: true, colorScheme: look, reducedMotion: 'reduce', storageState: await context.storageState() });
      const held = await phone.newPage();
      await held.goto(link);
      await held.waitForSelector('.mf-foot');
      await held.waitForTimeout(2500);
      const go = async (view) => (await held.click(`.mf-foot-button:has-text("${view}")`), await held.waitForTimeout(900));
      /** Where a thing stands, and what a press in its middle reaches: itself or something in it, or the name of what lies over it. */
      const pressed = (selector) => held.evaluate((one) => {
        const found = document.querySelector(one);
        if (!found?.checkVisibility()) return { at: 'not shown', over: 'nothing' };
        const { x, y, width, height } = found.getBoundingClientRect();
        // What the tabs' row has scrolled out of itself is not shown either.
        const row = found.closest('.mg-tabs')?.getBoundingClientRect();
        if (row && (x + width / 2 < row.left || x + width / 2 > row.right)) return { at: 'not shown', over: 'nothing' };
        const reached = document.elementFromPoint(x + width / 2, y + height / 2);
        return { at: [x, y, width, height].map(Math.round).join(','), over: reached && found.contains(reached) ? null : (reached?.getAttribute('class') ?? 'nothing') };
      }, selector);
      await go('Lesson');
      say(!(await held.$(ASK)), `Ask is closed where the band is first read, at ${wide}, ${look}`);
      const closed = {};
      for (const [name, selector] of Object.entries(BAND)) closed[name] = await pressed(selector);
      const row = async (when) => {
        for (const [name, selector] of Object.entries(ROW)) {
          const { at, over } = await pressed(selector);
          // There is a tab in front always; the others are said where they are not shown, and are then nothing to press.
          if (at === 'not shown' && selector !== TAB) say(true, `${name} is not shown, with Ask ${when}, at ${wide}, ${look}`);
          else say(over === null, `${name} takes its own press, with Ask ${when}, at ${wide}, ${look}${over === null ? '' : ` (${at}: ${over} lies over it)`}`);
        }
      };
      await row('closed');
      await go('Ask');
      const ask = await pressed(ASK);
      say(ask.over === null, `Ask is open and takes a press in its middle, at ${wide}, ${look} (${ask.at}${ask.over === null ? '' : `; ${ask.over} takes it`})`);
      for (const [name, selector] of Object.entries(BAND)) {
        const open = await pressed(selector);
        say(open.at !== 'not shown' && open.at === closed[name].at, `with Ask open ${name} stands where it does with Ask closed, at ${wide}, ${look} (${open.at}; closed ${closed[name].at})`);
        say(open.over === null, `and takes its own press${open.over === null ? '' : `: ${open.over} lies over it`}`);
      }
      await row('open');
      if (shots) await held.screenshot({ path: `${shots}/12-band-ask-${wide}-${look}.png` });
      await go('Lesson');
      await phone.close();
    }
  }

  // The view the foot names is the one that is seen, however Ask is opened, left and come back to; and what is chosen in the index or in
  // the tabs' row is seen at once. With motion, as Ask then takes its time to go.
  {
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, storageState: await context.storageState() });
    const held = await phone.newPage();
    const opened = async () => (await held.waitForSelector('.mf-foot'), await held.waitForTimeout(2500));
    await held.goto(link);
    await opened();
    const go = async (view) => (await held.click(`.mf-foot-button:has-text("${view}")`), await held.waitForTimeout(900));
    /** Says whether the foot, the page's own mark and what is in the middle of the page are all the view that is due. */
    const isSeen = async (view, when) => {
      const now = await held.evaluate((ask) => {
        const middle = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
        return {
          marked: document.documentElement.dataset.mfView ?? 'none',
          foot: document.querySelector('.mf-foot-button[aria-pressed="true"]')?.textContent.trim().toLowerCase() ?? 'none',
          middle: middle?.closest(ask) ? 'ask' : middle?.closest('.pg-side') ? 'output' : middle?.closest('.pg-right') ? 'lesson' : (middle?.getAttribute('class') ?? 'nothing'),
          strip: [...document.querySelectorAll('.mg-part > [data-away]')].some((one) => one.checkVisibility()),
        };
      }, ASK);
      say(now.marked === view && now.foot === view && now.middle === view && !now.strip, `${when}, ${view} is in front (marked ${now.marked}, the foot says ${now.foot}, in the middle is ${now.middle}, ${now.strip ? 'with a strip' : 'no strip'} beside it)`);
    };
    await go('Lesson');
    await isSeen('lesson', 'with Lesson pressed');
    await go('Ask');
    await isSeen('ask', 'with Ask pressed');
    await go('Ask');
    await isSeen('ask', 'with Ask pressed a second time');
    await held.evaluate((ask) => [...document.querySelectorAll(`${ask} :is(textarea, button:not([disabled]), [tabindex="0"])`)].find((one) => one.checkVisibility())?.focus(), ASK);
    say(await held.evaluate((ask) => !!document.activeElement?.closest(ask), ASK), 'the keyboard is in Ask');
    await held.keyboard.press('Escape');
    await held.waitForTimeout(900);
    await isSeen('lesson', 'after Esc in Ask');
    await go('Ask');
    await held.reload();
    await opened();
    await isSeen('ask', 'with the page loaded again while Ask is open');
    await go('Lesson');
    await isSeen('lesson', 'with Lesson pressed after that');

    // Another lesson chosen in the index, over Ask: it is the one seen. A tab is named by its lesson; the index has its number too.
    const LINE = '.pg-left .mg-outline-tree [role=treeitem]';
    const plain = (name) => name.trim().replace(/^\d+ · /, '');
    const tabNamed = async () => plain(await held.locator(`${TAB} .mg-tab-title`).first().innerText());
    await go('Ask');
    const before = await tabNamed();
    await held.click('.mf-index-button');
    await held.waitForTimeout(500);
    if ((await held.locator(`${LINE}[aria-level="2"]`).count()) < 2) (await held.locator(`${LINE}[aria-level="1"] .mg-outline-name`).first().click(), await held.waitForTimeout(700));
    // The line of the lesson that is open says so too, in words that are not seen (", You are here"), on a line of their own.
    const names = (await held.locator(`${LINE}[aria-level="2"] .mg-outline-name`).allInnerTexts()).map((name) => plain(name.trim().split('\n')[0]));
    const other = names.findIndex((name) => name !== before);
    say(other >= 0, `the index has another lesson than ${before} to choose`);
    if (other >= 0) {
      await held.locator(`${LINE}[aria-level="2"] .mg-outline-name`).nth(other).click();
      await held.waitForTimeout(1200);
      const after = await tabNamed();
      say(after === names[other], `the lesson chosen in the index, ${names[other]}, is the one open (${after})`);
      await isSeen('lesson', 'with a lesson chosen in the index from Ask');
    }
    for (const from of ['Ask', 'Output']) {
      await go(from);
      await held.click(`${TAB} .mg-tab-title`);
      await held.waitForTimeout(900);
      await isSeen('lesson', `with the tab pressed from ${from}`);
    }
    if (shots) await held.screenshot({ path: `${shots}/13-chosen.png` });
    await phone.close();
  }

  // The top 56 px, over which a browser with no graphics card laid a white strip while the foot was wholly opaque: held to the same dots
  // with the foot hidden, where the sky is whole. The pictures are of the whole window, since one of the strip alone does not show it.
  // The sky is made to stand still by reduced motion. What is let pass is for its grain and what little it goes on as it is drawn anew:
  // 6 of 255 in a colour, and one dot in fifty. By the sky's own colours a white strip changes nearly every dot, in the light look by
  // some 20 and in the dark by far more.
  const [WIDE, TALL, STRIP, OFF] = [390, 844, 56, 6];
  const dots = WIDE * STRIP;
  const reader = await browser.newPage();
  /** How many dots of a strip of the window, from `top` down, are not alike in two pictures of it. */
  const unlike = (one, other, top) => reader.evaluate(async ({ pictures, top, wide, tall, off }) => {
    const [a, b] = await Promise.all(pictures.map(async (picture) => {
      const image = new Image();
      image.src = `data:image/png;base64,${picture}`;
      await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: wide, height: tall });
      const drawn = canvas.getContext('2d');
      drawn.drawImage(image, 0, -top);
      return drawn.getImageData(0, 0, wide, tall).data;
    }));
    let count = 0;
    for (let at = 0; at < a.length; at += 4) if ([0, 1, 2].some((colour) => Math.abs(a[at + colour] - b[at + colour]) > off)) count += 1;
    return count;
  }, { pictures: [one, other].map((each) => each.toString('base64')), top, wide: WIDE, tall: STRIP, off: OFF });
  for (const look of ['dark', 'light']) {
    // A link works once, so the sign-in it gave the first window is given to this one: without it the page has no lesson.
    const phone = await browser.newContext({ viewport: { width: WIDE, height: TALL }, isMobile: true, hasTouch: true, colorScheme: look, reducedMotion: 'reduce', storageState: await context.storageState() });
    const still = await phone.newPage();
    await still.goto(link);
    await still.waitForSelector('.mf-foot');
    await still.waitForTimeout(2500);
    say(await still.evaluate(() => [...document.querySelectorAll('.nb-page h2')].some((one) => one.checkVisibility())), `a lesson is open in the window the top is read in, ${look}`);
    // The window is made a little shorter and put back before each picture, so that all of it is drawn anew: a page that stands still is
    // otherwise drawn again only where it changed, and a strip from before could stay in the picture it is held to.
    const picture = async (foot, name) => {
      await still.evaluate((seen) => void (document.querySelector('.mf-foot').style.visibility = seen), foot);
      await still.setViewportSize({ width: WIDE, height: TALL - 4 });
      await still.waitForTimeout(300);
      await still.setViewportSize({ width: WIDE, height: TALL });
      await still.waitForTimeout(700);
      return still.screenshot(shots ? { path: `${shots}/${name}-${look}.png` } : {});
    };
    say((await still.evaluate(() => document.documentElement.hasAttribute('data-light'))) === (look === 'light'), `the page is in the ${look} look where the phone is`);
    // Until two in a row are alike, so that what is still coming in as the page opens is not taken for the strip.
    let before = await picture('', '10-top');
    let shown = await picture('', '10-top');
    let moved = await unlike(before, shown, 0);
    for (let k = 0; k < 6 && moved > 0; k++) ([before, shown] = [shown, await picture('', '10-top')], (moved = await unlike(before, shown, 0)));
    const hidden = await picture('hidden', '11-top-no-foot');
    const gone = await unlike(shown, hidden, TALL - STRIP);
    say(gone > 0, `the foot is out of the picture the top is held to, ${look} (${gone} dots of its place changed)`);
    const off = await unlike(shown, hidden, 0);
    say(off <= dots / 50, `nothing lies over the tabs and the top of the title at ${WIDE}, ${look}: ${off} of the top ${dots} dots are not as they are with the foot hidden (${Math.floor(dots / 50)} let pass; ${moved} changed by themselves)`);
    await phone.close();
  }
  await reader.close();

  // A tab chosen in the list of every tab (⌄), over Ask, comes up where it was left: with reduced motion, where Ask goes at once, and with
  // motion. Last of all, as the blank tabs it makes are kept.
  for (const [motion, words] of [['reduce', 'with reduced motion'], ['no-preference', 'with motion']]) {
    const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: motion, storageState: await context.storageState() });
    const held = await phone.newPage();
    await held.goto(link);
    await held.waitForSelector('.mf-foot');
    await held.waitForTimeout(2500);
    const go = async (view) => (await held.click(`.mf-foot-button:has-text("${view}")`), await held.waitForTimeout(900));
    const TABS = '.mg-group[data-group="code"] .mg-tab';
    const front = async () => (await held.locator(`${TAB} .mg-tab-title`).first().innerText()).trim();
    const scrolled = () => held.evaluate(() => Math.round(document.querySelector('.pg-main > .nb')?.scrollTop ?? -1));
    await go('Lesson');
    const title = await front();
    await held.evaluate(() => {
      const lesson = document.querySelector('.pg-main > .nb');
      lesson?.scrollTo({ top: 0.4 * (lesson.scrollHeight - lesson.clientHeight), behavior: 'instant' });
    });
    await held.waitForTimeout(700);
    const left = await scrolled();
    say(left > 100, `the lesson ${title} is scrolled, ${words} (${left} px)`);
    // Another tab is put in front, and as many made as it takes for the row to have its ⌄. The lesson's own is known by its place in the row.
    await held.evaluate((one) => void (window.leftTab = document.querySelector(one)), TAB);
    const every = held.locator(ROW['the ⌄ of every tab']).first();
    for (let k = 0; k < 7 && (k === 0 || !(await every.isVisible())); k++) (await held.click(ROW['the +']), await held.waitForTimeout(700));
    const place = await held.evaluate((all) => (window.leftTab.getAttribute('aria-selected') === 'true' ? -1 : [...document.querySelectorAll(all)].indexOf(window.leftTab)), TABS);
    const listed = await every.isVisible();
    say(place >= 0 && listed, `another tab is in front of it, and the row has its ⌄, ${words}`);
    if (place >= 0 && listed) {
      await go('Ask');
      await every.click();
      await held.waitForTimeout(500);
      // Pressed as a finger does, in the middle of what is seen of its line: a click made by a script is heard in another order.
      const at = await held.evaluate((nth) => {
        const line = document.querySelectorAll('.mg-tabs-menu [role="menuitemradio"]')[nth];
        if (!line) return null;
        line.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const { left, right, top, height } = line.getBoundingClientRect();
        return { x: (Math.max(0, left) + Math.min(innerWidth, right)) / 2, y: top + height / 2, says: line.innerText.trim() };
      }, place);
      say(!!at && at.says.includes(title), `the list has a line for ${title}, ${words} (${at?.says ?? 'none'})`);
      if (at) {
        await held.mouse.click(at.x, at.y);
        await held.waitForTimeout(1200);
        const [now, stands, ask] = [await front(), await scrolled(), !!(await held.$(ASK))];
        say(now === title && !ask, `chosen in the list over Ask it is in front, and Ask is gone, ${words} (${now})`);
        say(Math.abs(stands - left) <= 2, `and it is where it was left, ${words} (${stands} px; left at ${left})`);
      }
    }
    if (shots) await held.screenshot({ path: `${shots}/14-tab-place-${motion}.png` });
    await phone.close();
  }
} finally {
  await browser.close();
}
console.log(failed ? `${failed} not ok` : 'the page works on a phone');
process.exit(failed ? 1 : 0);
