// The board in Safari's engine, on an iPad's screen: it starts, saves, and comes back after a reload, every widget opens,
// a window moves by its title bar, and a picture stays. GitHub runs it each night, in WebKit:
//   ENGINE=webkit TEST_SUITES=tests/safari node tests/run.js
// Without ENGINE it runs in Chromium, to try a check. WebKit isn't a real iPad. It can't show the screen's edges, the
// Home Screen, or sound.
'use strict';
module.exports = T => {
  const { ok, eventually, boardUp, freeBoard, addWin, fillNote, picWin, picLook, picData, picFile, drawPic, stubVideos, stubWeather, setTheme, BASE } = T;
  const IPAD = { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
  const ipad = async browser => {
    const ctx = await browser.newContext(IPAD), page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await stubVideos(ctx); if (stubWeather) await stubWeather(ctx);
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    return { ctx, page, none: () => ok(!errors.length, `no page errors (${errors.slice(0, 3).join(' | ')})`) };
  };
  const box = (page, k) => page.evaluate(k => { const r = document.querySelector(`.win[data-ikey="${k}"]`).getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }, k);
  return [
  ['Safari: a note, a move, and a setting are there after a reload', async browser => {
    const { ctx, page, none } = await ipad(browser);
    const k = await addWin(page, 'notes'), note = () => page.frameLocator(`.win[data-ikey="${k}"] iframe`);
    await page.evaluate(k => window.__board21.setRect(k, { x: 100, y: 120, w: 420, h: 320 }), k); await page.waitForTimeout(400);
    await fillNote(note(), 'Friday: bring a book');
    const a = await box(page, k), t = await page.locator(`.win[data-ikey="${k}"] .win-title`).boundingBox();
    // (By the bar's far left, clear of the window's name, which opens its menu.)
    await page.mouse.move(t.x + 24, t.y + t.height / 2); await page.mouse.down();
    for (let i = 1; i <= 12; i++) { await page.mouse.move(t.x + 24 + 20 * i, t.y + t.height / 2 + 10 * i); await page.waitForTimeout(16); }
    await page.mouse.up(); await page.waitForTimeout(600);
    const b = await box(page, k);
    ok(Math.abs(b.x - a.x - 240) <= 16 && Math.abs(b.y - a.y - 120) <= 16, `a drag moves a window by its title bar (${b.x - a.x}, ${b.y - a.y})`);
    await setTheme(page, 'dark'); await page.waitForTimeout(1500);
    await page.reload(); await boardUp(page);
    const read = () => note().locator('#t').inputValue().catch(() => ''), back = await eventually(async () => await read() === 'Friday: bring a book', 8000);
    const there = await eventually(async () => { const c = await box(page, k); return Math.abs(c.x - b.x) <= 1 && Math.abs(c.y - b.y) <= 1; }, 5000), c = await box(page, k);
    ok(back && there, `the note and its place are there after a reload (${await read()}; ${c.x}, ${c.y}, from ${b.x}, ${b.y})`);
    ok(await page.evaluate(() => window.__board21.state.settings.theme === 'dark'), 'and so is Dark mode');
    none(); await ctx.close();
  }],
  ['Safari: every widget opens', async browser => {
    const { ctx, page, none } = await ipad(browser);
    const ids = await page.evaluate(() => self.BOARD21_WIDGETS.filter(w => !w.external).map(w => w.id)), bad = [];
    for (const id of ids) {
      const k = await addWin(page, id, { fonts: false });
      const up = k && await eventually(() => page.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!w && w.connected; }, k), 10000);
      const shows = up && await page.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('body').evaluate(b => { const r = b.getBoundingClientRect(); return r.width > 50 && r.height > 50 && !!b.querySelector('button, svg, canvas, img, textarea, input, [role]'); }).catch(() => false);
      if (!shows) bad.push(id);
      if (k) await page.evaluate(k => window.__board21.closeWin(k), k);
    }
    ok(ids.length > 15 && !bad.length, `each of the ${ids.length} widgets starts and shows something (${bad.join(', ') || 'all of them'})`);
    none(); await ctx.close();
  }],
  ['Safari: a picture in the Player stays after a reload', async browser => {
    const { ctx, page, none } = await ipad(browser);
    const k = await addWin(page, 'youtube-player');
    // Big enough that the Player makes it smaller, in a type this browser can write.
    await picWin(page, k).locator('#file').setInputFiles(picFile('big.png', await drawPic(page, 3600, 2400), 'image/png'));
    const shown = async () => { const l = await picLook(page, k); return l.pic && l.nw > 0; };
    const opens = await eventually(shown, 20000), in1 = await picLook(page, k), kept = await picData(page, k);
    ok(opens && !in1.err && !!kept && /^data:image\//.test(kept.src), `a big picture opens and is saved (${in1.nw} × ${in1.nh}; ${kept ? kept.src.slice(0, 16) : 'none'})`);
    await page.waitForTimeout(1500); await page.reload(); await boardUp(page);
    const again = await eventually(shown, 15000), in2 = await picLook(page, k);
    ok(again && in2.nw === in1.nw && in2.nh === in1.nh, `and it’s there after a reload (${in2.nw} × ${in2.nh})`);
    none(); await ctx.close();
  }]
  ];
};
