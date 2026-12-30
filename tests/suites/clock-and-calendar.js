// The Clock, the Calendar, and the clock in the corner.
'use strict';
module.exports = T => {
  const {
    chromium, fs, path, ROOT, OUT, ok, skip, freeBoard, openSettings, setTheme, setCornerClock, setClock, addWin,
    eventually, release, boardUp, TESTS_DIR, setLanguage, defaultLanguage, wordsOf, BASE
  } = T;

  // The helpers the Clock's Date view suites share. Each suite calls dateView once, so it keeps its own page errors.
  const dateView = browser => {
    const errors = [];
    // Each part runs on its own: one that stops early is reported, and the next still runs.
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const frameL = (p, ik) => p.frameLocator(`.win[data-ikey="${ik}"] iframe`);
    const F = (p, ik, fn, arg) => frameL(p, ik).locator('html').evaluate(fn, arg);
    const connected = (p, ik) => eventually(() => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, ik));
    // The window menu as a line: [Heading], ✓ checked, (off) disabled, — a line.
    const menuOf = (p, ik) => p.evaluate(ik => window.__board21.state.wins.get(ik).menuItems.map(i => i.separator ? '—' : i.heading ? `[${i.label}]` : (i.checked ? '✓ ' : '') + i.label + (i.disabled ? ' (off)' : '')).join(' | '), ik);
    const showOf = async (p, ik) => (await menuOf(p, ik)).split(/ \| (?:\[(?:Analog clock face|Clock face)\]|—|Words)/)[0];   // (the views: up to Words, the clock face items, or the line)
    // A window's ⌄ menu, and the item with this id in it, as a teacher taps it: in the menu, or in its Look › flyout (Level ›
    // for a Level). False when there's no such item, or it's off.
    const choose = async (p, ik, id) => {
      await p.click(`.win[data-ikey="${ik}"] .win-label`); await p.waitForTimeout(200);
      let it = p.locator(`#menu [data-id="${id}"]`);
      const row = p.locator(`#menu [data-act="sub"][data-sub="${/^lv:/.test(id) ? 'level' : 'look'}"]`);
      if (!await it.count() && await row.count()) { await row.click(); await p.waitForSelector('#menu-sub.open'); it = p.locator(`#menu-sub [data-id="${id}"]`); }
      if (!await it.count() || await it.isDisabled() || await it.getAttribute('aria-disabled') === 'true') { for (let i = 0; i < 2; i++) await p.keyboard.press('Escape'); await p.waitForTimeout(150); return false; }
      await it.click(); await p.waitForTimeout(350); return true;
    };
    // A flyout's rows as a line, as menuOf writes the menu.
    const subOf = (p, ik, id) => p.evaluate(([ik, id]) => { const r = window.__board21.state.wins.get(ik).menuItems.find(i => i.id === id);
      return r && r.sub ? r.sub.map(i => i.separator ? '—' : i.heading ? `[${i.label}]` : (i.checked ? '✓ ' : '') + i.label + (i.disabled ? ' (off)' : '')).join(' | ') : null; }, [ik, id]);
    const confOf = (p, ik) => p.evaluate(ik => window.__board21.state.conf.get(ik) || null, ik);
    const ratioOf = (p, ik) => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return w.rt.ratio === undefined ? w.widget.win.aspectRatio : w.rt.ratio; }, ik);
    const rectOf = (p, ik) => p.evaluate(ik => Object.assign({}, window.__board21.state.insts.get(ik).rect), ik);
    // The window's content w × h (its title bar on top).
    const size = async (p, ik, w, h) => { await p.evaluate(([ik, w, h]) => window.__board21.setRect(ik, { x: 40, y: 40, w, h: h + 40 }), [ik, w, h]); await p.waitForTimeout(500); };
    const put = (p, ik, kind, v) => p.evaluate(async ([ik, kind, v]) => {
      const w = window.__board21.state.wins.get(ik), B = w.iframe.contentWindow.Board21;
      if (kind === 'data') { await B.save(v); w.post('data', { data: v, reason: 'remote' }); } else { await B.saveConfig(v); w.post('config', { config: v, reason: 'remote' }); }
    }, [ik, kind, v]);
    // Chicago time: Friday, November 20, and Wednesday, September 30, 2026.
    const FRI = '2026-11-20T10:10:30-06:00', WED = '2026-09-30T10:10:30-05:00';
    // lang: Settings › Classroom › Default widget language, so the Clocks it opens start in it.
    const newBoard = async (at, opts = {}) => {
      const { lang, ...o } = opts;
      const ctx = await browser.newContext(Object.assign({ viewport: { width: 1500, height: 1000 }, timezoneId: 'America/Chicago', locale: 'en-US' }, o));
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      if (at) await page.clock.setFixedTime(at);
      await page.goto(BASE); await boardUp(page); await freeBoard(page);
      if (lang) await defaultLanguage(page, lang);
      return { ctx, page };
    };
    const openClock = async (page, w, h) => {
      const ik = await addWin(page, 'clock'); await connected(page, ik);
      if (w) await size(page, ik, w, h);
      return ik;
    };
    // The mixes, from a new Clock (Analog), as a teacher checks and unchecks them.
    const MIX = { ad: ['date'], dd: ['date', 'digital', 'analog'], all: ['digital', 'date'], y: ['date', 'analog'] };
    const NAME = { ad: 'Analog + Date', dd: 'Digital + Date', all: 'all three', y: 'Date alone' };
    const mix = async (p, ik, m) => { for (const id of MIX[m]) await choose(p, ik, id); };
    // The Clock as a teacher sees it. Text is measured as its own box (a Range), not its element's. The dial is its
    // square; the digital time its font box, or with the LCD or LED look the box of its digits. t: the time's size, its
    // font size or its digits' height. where: 'beside' the clocks, 'under' them, or 'under the digital time' beside or
    // under the dial.
    const look = (p, ik) => F(p, ik, () => {
      const q = s => document.querySelector(s);
      const vis = el => !!el && !el.closest('[hidden]') && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
      const bx = r => ({ x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height });
      const ink = el => { if (!vis(el)) return null; const g = document.createRange(); g.selectNodeContents(el); return bx(g.getBoundingClientRect()); };
      const fs = el => vis(el) ? parseFloat(getComputedStyle(el).fontSize) : null;
      const probe = (k, v) => { const i = document.createElement('i'); i.style[k] = v; document.body.appendChild(i); const c = getComputedStyle(i)[k]; i.remove(); return c; };
      const svg = q('#analog'), dial = vis(svg) ? bx(svg.getBoundingClientRect()) : null;
      const seg = q('.led-svg'), plain = q('#time');
      let time = null, t = null;
      if (vis(q('#dig')) && seg && vis(seg)) {
        const r = seg.getBoundingClientRect(), vb = seg.viewBox.baseVal, u = Math.min(r.width / vb.width, r.height / vb.height), w = vb.width * u, h = vb.height * u;
        time = bx(new DOMRect(r.left + (r.width - w) / 2, r.top + (r.height - h) / 2, w, h)); t = 100 * u;
      } else if (vis(plain)) { time = bx(plain.getBoundingClientRect()); t = fs(plain); }
      const stack = vis(q('#stack')), line = !stack && vis(q('#line'));
      const parts = stack ? ['#weekday', '#monthday', '#year'].map(s => ink(q(s))).filter(Boolean) : line ? [ink(q('#line'))] : [];
      const date = parts.length ? parts.reduce((a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), r: Math.max(a.r, b.r), b: Math.max(a.b, b.b) })) : null;
      const text = stack ? ['#weekday', '#monthday', '#year'].map(s => q(s).textContent).join(' / ') : line ? q('#line').textContent : null;
      const sizes = stack ? { big: fs(q('#weekday')), md: fs(q('#monthday')), yr: fs(q('#year')) } : line ? { big: fs(q('#line')), md: fs(q('#line')), yr: fs(q('#line .yr')) } : null;
      let yearBelow = null;
      if (stack) { const m = ink(q('#monthday')), y = ink(q('#year')); yearBelow = !!m && !!y && (y.y + y.b) / 2 > m.b - m.h * .2; }
      // fill: how much of #day's room, inside its padding, the stack or line takes, in width or in height.
      let fill = null;
      if (stack || line) {
        const d = q('#day'), b = d.getBoundingClientRect(), cs = getComputedStyle(d), r = q(stack ? '#stack' : '#line').getBoundingClientRect();
        const px = k => parseFloat(cs[k]) || 0;
        fill = Math.max(r.width / (b.width - px('paddingLeft') - px('paddingRight')), r.height / (b.height - px('paddingTop') - px('paddingBottom')));
      }
      let where = null;
      const clocks = [dial, time].filter(Boolean);
      if (date && clocks.length) {
        const r = Math.max(...clocks.map(c => c.r)), b = Math.max(...clocks.map(c => c.b));
        if (date.x >= r - 2) where = 'beside';
        else if (time && date.y >= time.b - 2 && (!dial || dial.b <= time.y + 2 || date.x >= dial.r - 2)) where = dial ? 'under the digital time' : 'under';
        else if (date.y >= b - 2) where = 'under';
        else where = 'among the clocks';
      }
      const ob = el => vis(el) ? bx(el.getBoundingClientRect()) : null;
      return { W: innerWidth, H: innerHeight, dial, time, t, date, parts, text, stack, line, sizes, yearBelow, fill, where,
        words: vis(q('#words')) ? ink(q('#words')) : null, wordsText: vis(q('#words')) ? q('#words').textContent : null, q: vis(q('#q')),
        badge: ob(q('#badge')), now: ob(q('#now')), arrows: Array.from(document.querySelectorAll('#dig .arrow')).filter(vis).map(ob),
        panel: q('#clock').classList.contains('panel'), clockBg: getComputedStyle(q('#clock')).backgroundColor,
        dayColor: vis(q('#day')) ? getComputedStyle(q('#day')).color : null, wordsColor: vis(q('#words')) ? getComputedStyle(q('#words')).color : null,
        seg: probe('color', 'var(--seg)'), ink: probe('color', 'var(--b21-text)'), panelBg: probe('backgroundColor', 'var(--panel)') };
    });
    // What the date clashes with, 2 px allowed for font boxes, and whether it leaves the window.
    const clashes = l => {
      const hit = (a, b) => !!a && !!b && a.x < b.r - 2 && b.x < a.r - 2 && a.y < b.b - 2 && b.y < a.b - 2;
      const out = [];
      if (!l.date) return ['no date'];
      for (const [name, b] of [['the dial', l.dial], ['the digital time', l.time], ['Time in words', l.words], ['Set', l.badge], ['Now', l.now], ...l.arrows.map(a => ['an arrow', a])])
        if (l.parts.some(d => hit(d, b))) out.push(name);
      if (l.date.x < -2 || l.date.y < -2 || l.date.r > l.W + 2 || l.date.b > l.H + 2) out.push('the window’s edge');
      return out;
    };
    const said = l => `${l.W} × ${l.H}: ${l.where}, ${l.stack ? 'stack' : l.line ? 'line' : 'none'}, ${l.sizes ? [l.sizes.big, l.sizes.md, l.sizes.yr].map(v => v && Math.round(v * 10) / 10).join('/') : '-'} px, time ${l.t && Math.round(l.t * 10) / 10}, dial ${l.dial && Math.round(l.dial.w)}`;
    return { errors, part, frameL, F, connected, menuOf, showOf, choose, subOf, confOf, ratioOf, rectOf, size, put, FRI, WED, newBoard, openClock, MIX, NAME, mix, look, clashes, said };
  };

  // The helpers the Calendar suites share: a board in America/Chicago on Monday, November 30, 2026, 10:00 (unless at),
  // a new Calendar window, its menu as a line, a choice from it or one of its flyouts, what it shows, and a press.
  // free: false keeps the board a new device starts with (16:9 at Size 80%) in place of Fill at 100%.
  const calKit = browser => {
    const errors = [];
    const AT = '2026-11-30T10:00:00-06:00';
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const frame = (p, ik) => p.frameLocator(`.win[data-ikey="${ik}"] iframe`);
    const F = (p, ik, fn, arg) => frame(p, ik).locator('html').evaluate(fn, arg);
    const connected = (p, ik) => eventually(() => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected && w.menuItems.length > 0; }, ik), 15000);
    const newBoard = async ({ at = AT, viewport = { width: 1366, height: 768 }, scale, install, kiosk, free = true, ...o } = {}) => {
      const ctx = await browser.newContext(Object.assign({ viewport, timezoneId: 'America/Chicago', locale: 'en-US' }, o));
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      if (install) await page.clock.install({ time: new Date(at) }); else if (at) await page.clock.setFixedTime(new Date(at));
      await page.goto(BASE + (kiosk ? '?kiosk=yes' : '')); await boardUp(page); if (free) await freeBoard(page);
      if (scale) { await page.evaluate(s => window.__board21.setBoardScale(s), scale); await page.waitForTimeout(300); }
      return { ctx, page };
    };
    const openCal = async page => { const ik = await addWin(page, 'calendar'); await connected(page, ik); await page.waitForTimeout(300); return ik; };
    // The window's content w × h (its title bar on top), or filling the board.
    const size = async (p, ik, w, h) => { await p.evaluate(([ik, w, h]) => window.__board21.setRect(ik, { x: 30, y: 30, w, h: h + 40 }), [ik, w, h]); await p.waitForTimeout(450); };
    const fill = async (p, ik, on = true) => { await p.evaluate(([ik, on]) => window.__board21.setMaximized(ik, on), [ik, on]); await p.waitForTimeout(600); };
    const inner = (p, ik) => F(p, ik, () => [innerWidth, innerHeight]);
    // The menu as a line: [Heading], ✓ checked, ‹value›, (off) greyed, — a line. A submenu's rows with subOf.
    const line = items => items.map(i => i.separator ? '—' : i.heading ? `[${i.label}]` : (i.checked === true ? '✓ ' : '') + i.label + (i.value ? ` ‹${i.value}›` : '') + (i.disabled ? ' (off)' : '')).join(' | ');
    const menuOf = (p, ik) => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return w ? w.menuItems : []; }, ik).then(line);
    const subOf = (p, ik, id) => p.evaluate(([ik, id]) => { const w = window.__board21.state.wins.get(ik), r = w && w.menuItems.find(i => i.id === id); return r && r.sub ? r.sub : null; }, [ik, id]).then(s => s && line(s));
    // A choice from the window's ⌄ menu, as a teacher taps it (in sub's flyout when given). False when it isn't there or is off.
    const choose = async (p, ik, id, sub) => {
      await p.click(`.win[data-ikey="${ik}"] .win-label`); await p.waitForSelector('#menu.open');
      if (sub) {
        const row = p.locator(`#menu [data-act="sub"][data-sub="${sub}"]`);
        if (!await row.count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); return false; }
        await row.click(); await p.waitForSelector('#menu-sub.open');
      }
      const it = p.locator(`${sub ? '#menu-sub' : '#menu'} [data-id="${id}"]`);
      if (!await it.count() || await it.isDisabled() || await it.getAttribute('aria-disabled') === 'true') { for (let i = 0; i < 2; i++) await p.keyboard.press('Escape'); await p.waitForTimeout(150); return false; }
      await it.click(); await p.waitForTimeout(450); return true;
    };
    const conf = (p, ik) => p.evaluate(ik => window.__board21.state.conf.get(ik) || null, ik);
    const data = (p, ik) => p.evaluate(ik => window.__board21.state.data.get(ik) || null, ik);
    const bar = (p, ik) => p.locator(`.win[data-ikey="${ik}"] .win-label .sub`).textContent();
    const foot = (p, ik) => F(p, ik, () => [...document.querySelectorAll('#foot .chip')].filter(c => c.getClientRects().length).map(c => c.textContent.replace(/\s+/g, ' ').trim()));
    const shown = (p, ik) => F(p, ik, () => document.body.dataset.view);
    const sheetTitle = (p, ik) => F(p, ik, () => { const h = document.querySelector('#layer .sheet .sh-title'); return h ? h.textContent : null; });
    // Content or config put in the window as if it came from another tab.
    const put = (p, ik, kind, v) => p.evaluate(async ([ik, kind, v]) => {
      const w = window.__board21.state.wins.get(ik), B = w.iframe.contentWindow.Board21;
      if (kind === 'data') { await B.save(v); w.post('data', { data: v, reason: 'remote' }); } else { await B.saveConfig(v); w.post('config', { config: v, reason: 'remote' }); }
      await new Promise(r => setTimeout(r, 400));
    }, [ik, kind, v]);
    // A mouse press on a day held ms, moved move px on the way when given.
    const press = async (p, ik, d, ms, move = 0) => {
      const b = await frame(p, ik).locator(`[data-d="${d}"]`).first().boundingBox();
      const x = b.x + b.width / 2, y = b.y + b.height / 2;
      await p.mouse.move(x, y); await p.mouse.down();
      if (move) for (let i = 1; i <= 6; i++) { await p.mouse.move(x + move * i / 6, y + move * i / 18); await p.waitForTimeout(15); }
      await p.waitForTimeout(ms); await p.mouse.up(); await p.waitForTimeout(300);
    };
    // What a teacher would see as broken: text past the window, cut off (clipped, or ending in …), overlapping other
    // text, or too small to read. Each text node is measured as its own box (a Range). root: only the text inside it.
    const fit = (p, ik, root) => F(p, ik, (html, root) => {
      const out = [], W = innerWidth, H = innerHeight, boxes = [];
      const vis = el => { for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false; } return el.getClientRects().length > 0; };
      const tw = document.createTreeWalker(document.querySelector(root || 'body'), NodeFilter.SHOW_TEXT);
      for (let n; (n = tw.nextNode());) {
        const s = n.textContent.replace(/\s+/g, ' ').trim(), el = n.parentElement;
        if (!s || !el || !vis(el)) continue;
        const g = document.createRange(); g.selectNodeContents(n);
        const rects = [...g.getClientRects()].filter(r => r.width > 0.5 && r.height > 0.5);
        if (!rects.length) continue;
        const b = g.getBoundingClientRect(), cs = getComputedStyle(el);
        if (b.left < -1 || b.top < -1 || b.right > W + 1 || b.bottom > H + 1) out.push(`past the window: “${s}”`);
        for (let a = el; a && a !== document.body; a = a.parentElement) {
          const ac = getComputedStyle(a);
          if (ac.overflowX === 'visible' && ac.overflowY === 'visible') continue;
          const r = a.getBoundingClientRect();
          if (b.left < r.left - 1 || b.right > r.right + 1 || b.top < r.top - 1 || b.bottom > r.bottom + 1) { out.push(`cut off: “${s}”`); break; }
        }
        if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.push(`ends in …: “${s}”`);
        if (parseFloat(cs.fontSize) < 9.5) out.push(`too small: “${s}” at ${cs.fontSize}`);
        boxes.push({ s, rects, el });
      }
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const A = boxes[i], B = boxes[j];
        if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
        if (A.rects.some(a => B.rects.some(b => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2))) out.push(`overlap: “${A.s}” and “${B.s}”`);
      }
      return out;
    }, root);
    return { errors, AT, part, frame, F, connected, newBoard, openCal, size, fill, inner, menuOf, subOf, choose, conf, data, bar, foot, shown, sheetTitle, put, press, fit,
      setLanguage, lockBoard: T.lockBoard, unlockBoard: T.unlockBoard, sendFiles: T.sendFiles, drawPic: T.drawPic, picFile: T.picFile, boardUp };
  };

  return [
  ['Calendar and date-only clock', async (browser) => {
    let ctx = await browser.newContext({ viewport: { width: 1400, height: 860 } });
    let page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await page.waitForTimeout(500); await freeBoard(page);
    ok(await page.evaluate(() => window.__board21.catalog().some(a => a.id === 'calendar')), 'Calendar is in the Widget Picker');
    await page.evaluate(() => { window.__board21.openWidget('calendar'); window.__board21.openWidget('clock'); });
    await page.waitForTimeout(1500);
    const cal = page.frameLocator('.win[data-ikey="calendar:1"] iframe');
    const info = await cal.locator('body').evaluate(() => {
      const t = new Date();
      return {
        title: document.getElementById('title').textContent,
        expect: t.toLocaleDateString(Board21.locale, { month: 'long', year: 'numeric' }),
        todays: Array.from(document.querySelectorAll('.day.today .num')).map(d => d.textContent),
        date: String(t.getDate()), firstDow: document.querySelector('.dow').title,
        // Every day of this month is in the grid, and its first cell is a Sunday.
        whole: (() => { const own = Array.from(document.querySelectorAll('.day:not(.other) .num'), d => +d.textContent), n = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); return own.length === n && own.every((d, i) => d === i + 1); })(),
        sunday: new Date(document.querySelector('.day').dataset.d + 'T12:00').getDay() === 0
      };
    });
    ok(info.title === info.expect && info.whole && info.sunday, `calendar opens on the current month (${info.title})`);
    ok(info.todays.length === 1 && info.todays[0] === info.date, `exactly one day is highlighted, and it is today (${info.todays.join(',')})`);
    ok(info.firstDow === 'Sunday', 'week starts on Sunday by default');
    await cal.locator('#next').click(); await page.waitForTimeout(150);
    // Next month's own days. On the month's last days, today also shows, faded, among next month's leading days.
    ok((await cal.locator('.day.today:not(.other)').count()) === 0 && await cal.locator('#today').isVisible(), 'next month: no today highlight, Today button shown');
    await cal.locator('#today').click(); await page.waitForTimeout(150);
    ok((await cal.locator('.day.today').count()) === 1, 'Today button returns to the current month');

    // (Since 2026.11.24-6 Date adds to Analog, so the Clock then unchecks Analog to show the date alone.)
    for (const id of ['date', 'analog']) { await page.click('.win[data-ikey="clock:1"] .win-label'); await page.click(`#menu [data-id="${id}"]`); await page.waitForTimeout(600); }
    const clock = page.frameLocator('.win[data-ikey="clock:1"] iframe');
    // The date as it shows: the stack's three lines (the weekday, the month and day, the year), or the one line.
    const day = await clock.locator('body').evaluate(() => {
      const vis = id => { const el = document.getElementById(id); return !!el && !el.closest('[hidden]') && el.getClientRects().length > 0; };
      const t = new Date(), f = o => Board21.format.date(t, o), cap = Board21.format.capital;
      return { stack: vis('stack') ? ['weekday', 'monthday', 'year'].map(id => document.getElementById(id).textContent) : null, line: vis('line') ? document.getElementById('line').textContent : null,
        want: [cap(f({ weekday: 'long' })), f({ month: 'long', day: 'numeric' }), f({ year: 'numeric' })], full: cap(f({ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })),
        clocks: vis('analog') || vis('dig') };
    });
    const shows = day.stack ? day.stack.join() === day.want.join() : day.line === day.full;
    ok(shows && !day.clocks, `the Clock's date alone shows today's weekday, month and day, and year, with no analog or digital (${day.stack ? day.stack.join(' / ') : day.line})`);
    const cd = await page.evaluate(() => Object.assign({}, window.__board21.state.wins.get('clock:1').disp));
    ok(Math.abs(cd.w / (cd.h - 40) - 2.2) < 0.03, 'the date alone uses a wide shape');
    await page.screenshot({ path: OUT + 'calendar-and-date.png' });
    await ctx.close();

    // In Русский and Español: the month and year with a capital and no "г." or "de", as the district's calendars write
    // them; weekdays with a capital; a day's name for the screen reader as the language writes it; the title bar in English.
    ctx = await browser.newContext({ viewport: { width: 1400, height: 860 } });
    page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-09-15T10:00:00'));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    await page.evaluate(() => window.__board21.openWidget('calendar')); await page.waitForTimeout(1200);
    const dates = () => page.frameLocator('.win[data-ikey="calendar:1"] iframe').locator('html').evaluate(() => ({ title: document.getElementById('title').textContent,
      dows: Array.from(document.querySelectorAll('.dow'), d => d.textContent).join(), sunday: document.querySelector('.dow').title, today: document.querySelector('.day.today').getAttribute('aria-label') }));
    const bar = () => page.locator('.win[data-ikey="calendar:1"] .win-label .sub').textContent();
    ok(await setLanguage(page, 'calendar:1', 'ru'), 'the Calendar switches to Русский from its menu');
    let dt = await dates();
    ok(dt.title === 'Сентябрь 2026' && dt.dows === 'Вс,Пн,Вт,Ср,Чт,Пт,Сб' && dt.sunday === 'Воскресенье' && dt.today === 'вторник, 15 сентября' && await bar() === 'Tue, Sep 15',
      `Русский: Сентябрь 2026, Вс to Сб, the 15th read as “вторник, 15 сентября”, and the title bar in English (${JSON.stringify(dt)}; ${await bar()})`);
    ok(await setLanguage(page, 'calendar:1', 'es'), 'and to Español');
    dt = await dates();
    ok(dt.title === 'Septiembre 2026' && dt.dows === 'Dom,Lun,Mar,Mié,Jue,Vie,Sáb', `Español: Septiembre 2026, Dom to Sáb (${JSON.stringify(dt)})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Calendar, Clock and accent review fixes', async (browser) => {
    const errors = [];
    // Saturday: today's highlight must win over the weekend shading.
    let ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    let page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-07T10:00:00'));
    await page.goto(BASE); await page.waitForTimeout(500); await freeBoard(page);
    await page.evaluate(() => window.__board21.openWidget('calendar')); await page.waitForTimeout(1200);
    const cal = page.frameLocator('.win[data-ikey="calendar:1"] iframe');
    const sat = await cal.locator('.day.today').evaluate(el => ({ bg: getComputedStyle(el).backgroundColor, accent: getComputedStyle(document.documentElement).getPropertyValue('--b21-accent').trim(), current: el.getAttribute('aria-current'), text: el.textContent }));
    ok(sat.text === '7' && sat.bg === 'rgb(37, 99, 235)', `today is clearly highlighted on a Saturday (${sat.bg})`);
    // The rows: the weekday names, then November 2026's 5 weeks.
    ok(sat.current === 'date' && await cal.locator('[role="row"]').count() === 6, 'calendar grid has rows and marks today for screen readers');
    // Narrow window on another month: the month name isn't cut off. (300 px wide: under 260 the window shows the Day page.)
    await page.evaluate(() => window.__board21.setRect('calendar:1', { x: 40, y: 40, w: 300, h: 300 })); await page.waitForTimeout(300);
    await cal.locator('#next').click(); await page.waitForTimeout(200);
    const title = await cal.locator('#title').evaluate(el => ({ fits: el.scrollWidth <= el.clientWidth + 1, text: el.textContent }));
    ok(title.fits, `month name fits in a narrow window (${title.text})`);
    await ctx.close();

    // Left open overnight at the end of a month: follows today into the new month.
    ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.clock.install({ time: new Date('2026-10-31T23:58:30') });
    await page.goto(BASE); await page.waitForTimeout(500); await freeBoard(page);
    await page.evaluate(() => window.__board21.openWidget('calendar'));
    await page.clock.runFor(2000); await page.waitForTimeout(800); await page.clock.runFor(2000);
    const cal2 = page.frameLocator('.win[data-ikey="calendar:1"] iframe');
    const before = await cal2.locator('#title').textContent();
    await page.clock.runFor(3 * 60 * 1000); await page.waitForTimeout(300);
    const after = await cal2.locator('#title').textContent();
    ok(/October/.test(before) && /November/.test(after) && await cal2.locator('.day.today').count() === 1, `calendar rolls into the new month at midnight (${before} → ${after})`);
    await ctx.close();

    // Long weekday names fit in the Clock's date alone, in a Русский window with its own order and the year. (The device
    // is Russian too, for the Calendar after it.)
    ctx = await browser.newContext({ viewport: { width: 1200, height: 800 }, locale: 'ru-RU' });
    page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-09-27T10:00:00')); // a Sunday: "Воскресенье"
    await page.goto(BASE); await page.waitForTimeout(500); await freeBoard(page);
    await defaultLanguage(page, 'ru');
    await page.evaluate(() => window.__board21.openWidget('clock')); await page.waitForTimeout(1000);
    for (const id of ['date', 'analog']) { await page.click('.win[data-ikey="clock:1"] .win-label'); await page.click(`#menu [data-id="${id}"]`); await page.waitForTimeout(800); }
    const ru = await page.frameLocator('.win[data-ikey="clock:1"] iframe').locator('html').evaluate(() => {
      const shown = ['weekday', 'monthday', 'year', 'line'].map(id => document.getElementById(id)).filter(el => !!el && !el.closest('[hidden]') && el.getClientRects().length > 0);
      const g = document.createRange(), boxes = shown.map(el => { g.selectNodeContents(el); return g.getBoundingClientRect(); });
      return { text: shown.map(el => el.textContent).join(' / '), fits: !!boxes.length && boxes.every(r => r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1),
        clocks: ['analog', 'dig'].some(id => { const el = document.getElementById(id); return !!el && !el.closest('[hidden]') && el.getClientRects().length > 0; }) };
    });
    ok(ru.fits && !ru.clocks && /Воскресенье/.test(ru.text) && /27 сентября/.test(ru.text) && /2026/.test(ru.text), `long weekday name fits the date alone, day before month, with the year (${ru.text})`);
    // A Calendar beside it is an English window, so its dates are US English on this Russian device too.
    await defaultLanguage(page, 'en');
    await page.evaluate(() => window.__board21.openWidget('calendar')); await page.waitForTimeout(1200);
    const en = await page.frameLocator('.win[data-ikey="calendar:1"] iframe').locator('html').evaluate(() => ({ title: document.getElementById('title').textContent, dow: document.querySelector('.dow').textContent }));
    const enBar = await page.locator('.win[data-ikey="calendar:1"] .win-label .sub').textContent();
    ok(en.title === 'September 2026' && en.dow === 'Sun' && enBar === 'Sun, Sep 27', `an English Calendar on a Russian device: September 2026, Sun, and Sun, Sep 27 in the title bar (${JSON.stringify(en)}; ${enBar})`);
    await ctx.close();

    // Digital clock with seconds: the whole time shows at 10, 11 and 12 o'clock, whatever the window's size.
    ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-09T09:05:13'));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    await page.evaluate(() => window.__board21.openWidget('clock'));
    const dig = page.frameLocator('.win[data-ikey="clock:1"] iframe');
    await dig.locator('#analog').waitFor();
    // (Digital alone: Digital, then Analog off. Seconds are off until Show seconds, in Look ›.)
    for (const id of ['digital', 'analog', 'seconds']) {
      await page.click('.win[data-ikey="clock:1"] .win-label');
      if (id === 'seconds') { await page.click('#menu [data-act="sub"][data-sub="look"]'); await page.click(`#menu-sub [data-id="${id}"]`); } else await page.click(`#menu [data-id="${id}"]`);
      await page.waitForTimeout(300);
    }
    const timeBox = () => dig.locator('#time').evaluate(el => { const r = el.getBoundingClientRect(); return { text: el.textContent, vw: innerWidth, fits: r.width > 0 && r.left >= 0 && r.right <= innerWidth }; });
    const cut = [];
    for (const [iso, text] of [['2026-11-09T10:05:13', '10:05:13AM'], ['2026-11-09T11:38:52', '11:38:52AM'], ['2026-11-09T12:59:59', '12:59:59PM']]) {
      await page.clock.setFixedTime(new Date(iso));
      if (!await eventually(async () => (await timeBox()).text === text, 3000)) cut.push(text + ' is not shown');
      for (const rect of [{ x: 20, y: 20, w: 200, h: 120 }, { x: 20, y: 20, w: 620, h: 300 }, { x: 20, y: 20, w: 420, h: 560 }, null]) {
        const was = (await timeBox()).vw;
        if (rect) await page.evaluate(r => window.__board21.setRect('clock:1', r), rect);
        else await dig.locator('html').evaluate(() => Board21.window.maximize());
        await eventually(async () => (await timeBox()).vw !== was, 2000);
        if (!await eventually(async () => (await timeBox()).fits, 1500)) cut.push(text + (rect ? ` in a ${rect.w}×${rect.h} window` : ' filling the board'));
      }
      await dig.locator('html').evaluate(() => Board21.window.restore());
    }
    ok(cut.length === 0, `the digital clock with seconds fits at 10, 11 and 12 o’clock, small, large and filling the board${cut.length ? ' (cut off: ' + cut.join('; ') + ')' : ''}`);
    await ctx.close();

    // Accent: crafted names are rejected; dark-theme buttons get dark text on the light accent.
    ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await page.waitForTimeout(500); await freeBoard(page);
    const file = await page.evaluate(async () => { const f = await window.__board21.buildExport('full'); f.accent = 'constructor'; return f; });
    await page.evaluate(f => window.__board21.applyImport(f, 'replace'), file); await page.waitForTimeout(800);
    ok(await page.evaluate(() => window.__board21.state.settings.accent) !== 'constructor', 'an import with a bogus accent name is ignored');
    await page.reload(); await page.waitForTimeout(800);
    ok(await page.locator('.picker-btn.left').isVisible(), 'and the board still loads');
    await setTheme(page, 'dark');
    await page.click('.picker-btn.left'); await page.click('[data-ctl="export"]'); await page.waitForTimeout(300);
    const btnColor = await page.locator('#modal .btn.primary').evaluate(el => getComputedStyle(el).color);
    ok(btnColor === 'rgb(11, 18, 32)', `dark theme: primary buttons use dark text on the light accent (${btnColor})`);
    await page.keyboard.press('Escape');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Calendar: the Node test of its date engine, .ics reader, links, and CCSD21 data (tests/calendar-engine.js)', async () => {
    const r = require('child_process').spawnSync(process.execPath, [path.join(TESTS_DIR, 'calendar-engine.js')], { encoding: 'utf8', timeout: 5 * 60e3, env: Object.assign({}, process.env, { TZ: 'America/Chicago' }) });
    const m = /(\d+) passed, (\d+) failed/.exec(r.stdout || '');
    if (!m || +m[2]) console.log(String(r.stdout || '').split('\n').filter(l => /^FAIL|^      /.test(l)).slice(0, 40).join('\n'));
    ok(r.status === 0 && m && +m[2] === 0 && +m[1] >= 16, `tests/calendar-engine.js: ${m ? `${m[1]} passed, ${m[2]} failed` : 'no result'}${!m ? ': ' + String(r.stderr || '').split('\n').slice(0, 4).join(' ') : ''}`);
  }],
  ['Calendar: the five views at three sizes, in four languages', async (browser) => {
    const K = calKit(browser), { errors, part, F, frame, newBoard, openCal, size, fill, inner, menuOf, choose, bar, shown, fit, put } = K;
    const log = [], bad = [];
    const VIEWS = ['month', 'week', 'day', 'year', 'written'];
    const WRITTEN = { es: 'Hoy es lunes 30 de noviembre de 2026.', ru: 'Сегодня понедельник, 30 ноября 2026 года.', uk: 'Сьогодні понеділок, 30 листопада 2026 року.' };
    const TITLE = { es: 'Noviembre 2026', ru: 'Ноябрь 2026', uk: 'Листопад 2026' };
    // root: a sheet's layer, measured alone (the month behind it isn't overlapping it).
    const measure = async (p, ik, where, root) => {
      const probs = await fit(p, ik, root), sv = await shown(p, ik), [w, h] = await inner(p, ik);
      log.push(`${where}: shows ${sv} at ${w} × ${h}: ${probs.length ? probs.join('; ') : 'fits'}`);
      if (probs.length) bad.push(`${where}: ${probs.slice(0, 3).join('; ')}`);
      return sv;
    };
    // A sheet's main button: at the right, beside Cancel on one row.
    const ends = (p, ik) => F(p, ik, () => {
      const a = document.querySelector('#layer .sheet > .acts'), pr = a && a.querySelector('.sbtn.primary'), c = a && a.querySelector('[id$="-cancel"]');
      if (!pr || !c) return 'no buttons';
      const A = a.getBoundingClientRect(), P = pr.getBoundingClientRect(), C = c.getBoundingClientRect(), right = A.right - parseFloat(getComputedStyle(a).paddingRight);
      return Math.abs(P.top - C.top) < 1 && C.right <= P.left && Math.abs(P.right - right) < 1.5 ? 'ok'
        : `${c.textContent} at ${Math.round(C.left)}, ${Math.round(C.top)}; ${pr.textContent} at ${Math.round(P.left)}, ${Math.round(P.top)}; the right edge at ${Math.round(right)}`;
    });
    // Week's today and weekday names, Month's weekday names and marks, and Year's months, as the window shows them.
    // A weekday name's form is the forms of its day it matches: long (Monday), short (Mon), or narrow (M). Week also tries
    // its long names at its own text size (School, Today), then puts them back. A Month mark: its lines, whether it was
    // cut between letters, and whether its whole name would fit its cell without its icon (tried, then put back).
    const SPIRIT = 'Wear red, white, and blue for Spirit Day';   // (40 letters, the longest name a mark keeps)
    const MARKS = [['2026-11-18', SPIRIT], ['2026-11-19', 'No school'], ['2026-11-12', 'Spelling test'], ['2026-11-05', 'Party 🎂🎈🎉🎁🎊🍰🎂🎈🎉🎁🎊🍰']];
    const looks = (p, ik) => F(p, ik, (html, MARKS) => {
      const v = document.body.dataset.view, FORMS = ['long', 'short', 'narrow'], css = (el, k) => getComputedStyle(el)[k];
      const ink = name => { const i = document.createElement('i'); i.style.color = `var(${name})`; document.body.appendChild(i); const c = getComputedStyle(i).color; i.remove(); return c; };
      const range = el => { const g = document.createRange(); g.selectNodeContents(el); return g; };
      const day = (d, f) => Board21.format.capital(Board21.format.date(new Date(d + 'T12:00'), { weekday: f }));
      const head = (el, d, col) => {
        const t = el.textContent, r = range(el).getBoundingClientRect(), c = col.getBoundingClientRect();
        return { t, form: FORMS.filter(f => day(d, f) === t)[0] || '?', cut: el.scrollWidth > el.clientWidth + 1 || r.left < c.left - 1 || r.right > c.right + 1 };
      };
      const x = { v, size: innerWidth + ' × ' + innerHeight, text: ink('--b21-text'), muted: ink('--b21-muted'), accent: ink('--b21-accent'), today: Board21.t('b21.today') };
      if (v === 'week') {
        const tiles = [...document.querySelectorAll('.tile')], now = document.querySelector('.tile.now'), rel = now && now.querySelector('.rel');
        x.pin = !!document.querySelector('.week svg:not(.i)');
        x.now = now && { border: css(now, 'borderTopColor'), rel: rel && !rel.hidden && rel.getClientRects().length ? rel.textContent : null };
        x.heads = tiles.map(t => head(t.querySelector('.wd'), t.dataset.d, t));
        x.own = parseFloat(css(document.querySelector('.week'), 'fontSize'));
        x.wd = tiles.map(t => { const w = t.querySelector('.wd'), n = t.querySelector('.dn'), r = range(w).getBoundingClientRect(), b = t.getBoundingClientRect();
          return { d: t.dataset.d, school: t.classList.contains('school') && !t.classList.contains('past'), color: css(w, 'color'), dn: css(n, 'color'), size: parseFloat(css(w, 'fontSize')), dnSize: parseFloat(css(n, 'fontSize')), weight: +css(w, 'fontWeight'), edge: Math.min(r.left - b.left, b.right - r.right) }; });
        const wds = tiles.map(t => t.querySelector('.wd')), was = wds.map(e => e.textContent);
        wds.forEach((e, i) => { e.style.fontSize = x.own + 'px'; e.textContent = day(tiles[i].dataset.d, 'long'); });
        x.longRoom = Math.min(...wds.map(e => e.clientWidth - parseFloat(css(e, 'paddingLeft')) - parseFloat(css(e, 'paddingRight')) - range(e).getBoundingClientRect().width));
        wds.forEach((e, i) => { e.style.fontSize = ''; e.textContent = was[i]; });
      }
      if (v === 'month') {
        const days = [...document.querySelectorAll('.day')];
        x.heads = [...document.querySelectorAll('.dow')].map((el, i) => head(el, days[i].dataset.d, el));
        x.marks = MARKS.map(([k, full]) => {
          const c = document.querySelector(`[data-d="${k}"]`), its = c && c.querySelector('.its');
          const it = its && [...its.querySelectorAll('.it')].find(i => full.startsWith(i.querySelector('.nm').textContent.replace(/…$/, ''))), nm = it && it.querySelector('.nm');
          if (!nm || its.getClientRects().length === 0) return { k, full, shown: false, label: c && c.getAttribute('aria-label') };
          const a = it.getBoundingClientRect(), b = c.getBoundingClientRect(), t = nm.textContent, shown = css(nm, 'display') !== 'none' && nm.getClientRects().length > 0;
          const lines = new Set([...range(nm).getClientRects()].filter(r => r.width > 0.5).map(r => Math.round(r.top))).size;
          const ends = new Set([...new Intl.Segmenter().segment(full)].map(s => s.index + s.segment.length)), start = t.replace(/…$/, '');
          const svg = it.querySelector('svg');
          nm.textContent = full; if (svg) svg.style.display = 'none';
          const whole = its.scrollHeight <= its.clientHeight + 1 && it.scrollWidth <= it.clientWidth + 1;
          nm.textContent = t; if (svg) svg.style.display = '';
          return { k, full, shown, t, lines, whole, letters: full.startsWith(start) && ends.has(start.length), room: `${Math.round(its.clientHeight)} px for ${css(it, 'lineHeight')} lines`, inside: a.top >= b.top - 1 && a.bottom <= b.bottom + 1 && a.left >= b.left - 1 && a.right <= b.right + 1, label: c.getAttribute('aria-label') };
        });
      }
      if (v === 'year') {
        const mos = [...document.querySelectorAll('.mo')], box = document.querySelector('.months');
        x.months = mos.map(mo => {
          const mh = mo.querySelector('.mh'), n = range(mh).getBoundingClientRect(), dw = [...mo.querySelectorAll('.dw')], a = dw[0].getBoundingClientRect(), z = dw[dw.length - 1].getBoundingClientRect(), r = mo.getBoundingClientRect();
          const up = mos.map(o => o.getBoundingClientRect()).filter(q => q.bottom <= r.top + 1 && q.left < r.right && r.left < q.right).map(q => q.bottom);
          return { name: mh.textContent, off: (n.left + n.right) / 2 - (a.left + z.right) / 2, above: up.length ? n.top - Math.max(...up) : null, below: range(dw[0]).getBoundingClientRect().top - n.bottom, font: parseFloat(css(mh, 'fontSize')) };
        });
        x.scrolls = box.scrollHeight > box.clientHeight + 1 || document.documentElement.scrollHeight > innerHeight + 1 || document.querySelector('.key').getBoundingClientRect().bottom > innerHeight + 1;
      }
      return x;
    }, MARKS);
    // The rules, checked at each size and language, and reported once each at the end.
    const R = { pin: [], heads: [], wd: [], year: [], wrap: [] }, saw = { pin: 0, heads: 0, wd: 0, year: 0, wrap: 0 };
    const rule = (k, where, problems) => { saw[k]++; if (problems.length) R[k].push(`${where}: ${problems.join(', ')}`); };
    const rules = async (p, ik, where, label, lang) => {
      const x = await looks(p, ik), big = label === 'filling the board';
      if (x.v === 'week') {
        rule('pin', where, [].concat(x.pin ? ['a clothespin'] : [], !x.now ? ['no today'] : [], x.now && (x.now.border !== x.accent || x.now.rel !== x.today) ? [`today ${JSON.stringify(x.now)}`] : []));
        rule('wd', where, x.wd.flatMap(w => [].concat(w.color !== w.dn ? [`${w.d} ${w.color}, its number ${w.dn}`] : [], w.school && (w.color !== x.text || w.color === x.muted) ? [`${w.d} not in the main ink (${w.color})`] : [],
          w.size > 11.5 && (w.size < Math.min(w.dnSize * 0.3, x.own) - 0.5 || w.size > w.dnSize * 0.55) ? [`${w.d} ${w.size} px beside its ${w.dnSize} px number and ${x.own} px words`] : [],
          w.size > x.own + 0.5 && w.edge < w.size * 0.3 ? [`${w.d} ${w.edge.toFixed(1)} px from its tile’s edge at ${w.size.toFixed(1)} px`] : [], w.weight < 800 ? [`${w.d} weight ${w.weight}`] : [])));
      }
      if (x.v === 'week' || x.v === 'month') {
        const forms = [...new Set(x.heads.map(h => h.form))], want = big && lang === 'en' ? ['long'] : label === 'default' && (lang === 'ru' || lang === 'uk') ? ['short', 'narrow'] : null;
        rule('heads', `${where}, ${x.v}`, [].concat(forms.length > 1 || forms[0] === '?' ? [`mixed: ${x.heads.map(h => h.t).join(' ')}`] : [], x.heads.some(h => h.cut) ? [`cut: ${x.heads.filter(h => h.cut).map(h => h.t).join(' ')}`] : [],
          want && forms.length === 1 && !want.includes(forms[0]) ? [`${forms[0]} (${x.heads.map(h => h.t).join(' ')}), not ${want.join(' or ')}`] : [],
          x.v === 'week' && forms[0] !== 'long' && x.longRoom >= 4 ? [`${x.heads.map(h => h.t).join(' ')}, though the full names fit at ${x.own} px with ${x.longRoom.toFixed(1)} px to spare`] : []));
      }
      if (x.v === 'year') {
        rule('year', `${where}, ${x.size}`, [].concat(x.months.filter(m => Math.abs(m.off) > 2).map(m => `${m.name} ${m.off.toFixed(1)} px off center`), x.months.filter(m => m.above !== null && m.above < m.font * 0.9).map(m => `${m.name} ${m.above.toFixed(1)} px below the month above`),
          x.months.filter(m => m.below < m.font * 0.2).map(m => `${m.name} ${m.below.toFixed(1)} px above its S M T`), x.scrolls ? ['scrolls'] : []));
      }
      if (x.v === 'month' && lang === 'en') {
        const [sd, ns] = x.marks;
        rule('wrap', where, [].concat(!sd.shown ? ['the long name is gone'] : [],
          x.marks.filter(m => m.shown && m.t !== m.full && !(m.t.endsWith('…') && m.letters && !m.whole)).map(m => `“${m.t}” though ${m.whole ? 'the whole name fits without its icon' : 'that cuts a letter'} (${m.room})`),
          label === 'default' && sd.lines < 2 ? [`“${sd.t}” on ${sd.lines} line (${sd.room})`] : [],
          x.marks.filter(m => m.shown && !m.inside).map(m => `“${m.t}” leaves its cell`), x.marks.filter(m => !(m.label || '').includes(m.full)).map(m => `${m.full} not read whole`),
          !ns.shown || ns.t !== 'No school' || !ns.inside ? [`No school as ${ns.shown ? `“${ns.t}”` : 'its icon'}`] : []));
      }
    };
    // 1366 × 768: the board a new device starts with, 16:9 at Size 80%. 1920 × 1080: Fill at Size 200%, a 960 × 540 board.
    for (const screen of [{ name: '1366 × 768 at Size 80%', viewport: { width: 1366, height: 768 }, filled: [2400, 1310] }, { name: '1920 × 1080 at Size 200%', viewport: { width: 1920, height: 1080 }, scale: 2, filled: [960, 500] }]) {
      await part(screen.name, async () => {
        const { ctx, page } = await newBoard({ viewport: screen.viewport, scale: screen.scale, free: !!screen.scale });
        await ctx.route('https://example.org/**', r => r.abort('accessdenied'));   // (a link its site doesn't allow: Import's blocked line)
        const ik = await openCal(page);
        if (!screen.scale) {
          const m = await menuOf(page, ik), [w, h] = await inner(page, ik);
          ok(m === 'Edit Calendar | — | [Show] | Day | Week | ✓ Month | Year | Written description | — | Weekdays only | ✓ CCSD21 dates | School dates | Import .ics file… | — | Count down to ‹Off› | Day of school | ✓ Dim previous days | Background ‹Month colors›' &&
            !/Week starts on/.test(m) && w === 420 && h === 440 && await shown(page, ik) === 'month',
          `a new window opens at 420 × 440 on the Month, CCSD21 dates and Dim previous days checked, Count down to Off, Background on Month colors, no Week starts on (${w} × ${h}; ${m})`);
        }
        await choose(page, ik, 'to:c:winterBreak:2026-12-21', 'count'); await choose(page, ik, 'day-of-school');
        // Marks: a long name, the short No school (past and dimmed), two words, and emoji. (No school on the 19th makes today
        // Day 63.)
        await put(page, ik, 'data', { v: 1, marks: [{ id: 'spirit', d: '2026-11-18', kind: 'event', label: SPIRIT }, { id: 'off19', d: '2026-11-19', kind: 'noschool' },
          { id: 'spell', d: '2026-11-12', kind: 'test', label: MARKS[2][1] }, { id: 'party', d: '2026-11-05', kind: 'birthday', label: MARKS[3][1] }], imports: [] });
        for (const lang of ['en', 'es', 'ru', 'uk']) {
          if (lang !== 'en') ok(await K.setLanguage(page, ik, lang), `${screen.name}: the Calendar switches to ${lang} from its menu`);
          for (const [label, w, h] of [['smallest', 220, 200], ['default', 420, 440], ['filling the board']]) {
            if (w) await size(page, ik, w, h); else await fill(page, ik);
            const where = w ? `${label} ${w} × ${h}` : label;
            for (const v of lang === 'en' ? VIEWS : ['month', 'week', 'day', 'written']) {
              await choose(page, ik, 'view:' + v);
              const sv = await measure(page, ik, `${screen.name}, ${where}, ${lang}, ${v}`);
              await rules(page, ik, `${screen.name}, ${where}, ${lang}`, label, lang);
              if (label === 'smallest' && (v === 'month' || v === 'week') && lang === 'en') {
                ok(sv === 'day' && (await menuOf(page, ik)).includes('✓ ' + v[0].toUpperCase() + v.slice(1)), `${screen.name}: at 220 × 200, ${v} shows the Day page and the menu still checks ${v} (${sv})`);
              }
              if (label === 'smallest' && v === 'year') {
                // (Its minimum is 840 × 600. On the 960 × 540 board at Size 200% the board stops it at 500 tall.)
                const [gw, gh] = await inner(page, ik), want = screen.scale ? [840, 500] : [840, 600];
                ok(sv === 'year' && gw === want[0] && gh === want[1], `${screen.name}: Year grows the 220 × 200 window to ${want.join(' × ')}, never past the board (${gw} × ${gh})`);
                await choose(page, ik, 'view:month');
                const back = await inner(page, ik);
                ok(back[0] === 220 && back[1] === 200, `and leaving Year gives back 220 × 200 (${back.join(' × ')})`);
              }
              if (label === 'default' && lang !== 'en' && !screen.scale) {
                if (v === 'month') {
                  const t = await F(page, ik, () => document.getElementById('title').textContent);
                  ok(t === TITLE[lang], `${lang}: the Month’s title is ${TITLE[lang]} (${t})`);
                }
                if (v === 'week') {
                  const t = await F(page, ik, () => [document.getElementById('title').textContent, new Intl.DateTimeFormat(Board21.locale, { month: 'short', day: 'numeric' }).formatRange(new Date(2026, 10, 29), new Date(2026, 11, 5))]);
                  ok(t[0] === t[1], `${lang}: the Week’s title is the range Intl gives (${t.join(' / ')})`);
                }
                if (v === 'written') {
                  const first = await F(page, ik, () => document.querySelector('.line').textContent.replace(/\s+/g, ' ').trim());
                  ok(first === WRITTEN[lang] && await bar(page, ik) === 'Winter break in 14 school days', `${lang}: “${first}”, and the title bar stays English (${await bar(page, ik)})`);
                }
              }
            }
            if (!w) {
              if (lang === 'en') { const [fw, fh] = await inner(page, ik); ok(Math.abs(fw - screen.filled[0]) <= 2 && Math.abs(fh - screen.filled[1]) <= 2, `${screen.name}: filling the board, the window is ${screen.filled.join(' × ')} (${fw} × ${fh})`); }
              await fill(page, ik, false);
            }
            // Two sheets at the default size: School year with a first day of its own, and Import with the blocked line.
            if (label === 'default' && lang !== 'en' && !screen.scale) {
              await choose(page, ik, 'view:month'); await choose(page, ik, 'edit');
              await frame(page, ik).locator('#school-year').click(); await page.waitForTimeout(300);
              await frame(page, ik).locator('#sy-first').fill('2026-08-24'); await page.waitForTimeout(200);
              await measure(page, ik, `${screen.name}, ${where}, ${lang}, School year`, '#layer');
              const sy = await ends(page, ik);
              await frame(page, ik).locator('#sy-cancel').click(); await frame(page, ik).locator('#done').click(); await page.waitForTimeout(300);
              await choose(page, ik, 'import');
              await frame(page, ik).locator('#ics-text').fill('https://example.org/library.ics'); await page.waitForTimeout(400);
              await frame(page, ik).locator('#ics-import').click(); await page.waitForTimeout(1000);
              await measure(page, ik, `${screen.name}, ${where}, ${lang}, Import’s blocked line`, '#layer');
              const ics = await ends(page, ik);
              await page.keyboard.press('Escape'); await page.waitForTimeout(300);
              ok(sy === 'ok' && ics === 'ok', `${lang}: in School year and in Import, the main button sits at the right, beside Cancel (${sy}; ${ics})`);
            }
          }
        }
        // Week at about Tyler's window in Русский, and at a taller one in English.
        if (!screen.scale) {
          for (const [lang, w, h] of [['ru', 1200, 690], ['en', 1000, 680]]) {
            if (!await K.setLanguage(page, ik, lang)) R.heads.push(`${screen.name}: no ${lang} in the menu`);
            await size(page, ik, w, h); await choose(page, ik, 'view:week');
            await rules(page, ik, `${screen.name}, ${w} × ${h}, ${lang}`, 'tall', lang);
          }
        }
        await ctx.close();
      });
    }
    // Weekdays only on a Saturday: Week opens on the next week, and ‹, ›, and Today step from there.
    await part('Weekdays only on a Saturday', async () => {
      const { ctx, page } = await newBoard({ at: '2026-12-05T10:00:00-06:00' });
      const ik = await openCal(page);
      await choose(page, ik, 'view:week'); await choose(page, ik, 'weekdays');
      const seen = [];
      const look = async () => seen.push(await F(page, ik, () => document.getElementById('title').textContent.replace(/\s+/g, ' ') + (document.getElementById('today').hidden ? '' : ' (Today)')));
      await look();
      for (const id of ['next', 'today', 'prev']) { await frame(page, ik).locator('#' + id).click(); await page.waitForTimeout(250); await look(); }
      ok(seen.join(' → ') === 'Dec 7 – 11 → Dec 14 – 18 (Today) → Dec 7 – 11 → Nov 30 – Dec 4 (Today)',
        `on Saturday, December 5, Week with Weekdays only opens on December 7 to 11 with Today hidden, › and ‹ step a week from there, and Today goes back to it (${seen.join(' → ')})`);
      await ctx.close();
    });
    fs.writeFileSync(OUT + 'calendar-fit.log', log.join('\n') + '\n');
    ok(bad.length === 0, `every view at every size, in four languages: no text cut off, nothing overlapping, nothing past the window (${log.length} measured; ${bad.slice(0, 6).join(' | ')})`);
    const said = k => `${saw[k]} measured${R[k].length ? '; ' + R[k].slice(0, 4).join(' | ') : ''}`;
    ok(saw.pin >= 16 && !R.pin.length, `Week: no clothespin, and today keeps its border and “Today” under it (${said('pin')})`);
    ok(saw.heads >= 32 && !R.heads.length, `Week’s and Month’s weekday names: one form in every column, never cut, the long one filling the board in English, the short or narrow one in a default Русский or Українська window, and Week’s long ones wherever they fit at its own text size (${said('heads')})`);
    ok(saw.wd >= 16 && !R.wd.length, `Week’s weekday names: bold, from its own text size or a third of the date’s size up to half of it, clear of the tile’s edges when bigger, in the main ink on school days, and dimmed just as the date is (${said('wd')})`);
    ok(saw.year >= 6 && !R.year.length, `Year: each month’s name centered over its grid, more room above and below it, and the whole year without scrolling (${said('year')})`);
    ok(saw.wrap >= 4 && !R.wrap.length, `Month: names wrap onto more lines, end in “…” only when even without their icon they don’t fit, never in the middle of an emoji, stay in their cells, and are read whole; No school shows whole (${said('wrap')})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  ['Calendar: a tap rings a day, a long press marks it, and Edit Calendar', async (browser) => {
    const K = calKit(browser), { errors, part, F, frame, newBoard, openCal, size, inner, menuOf, choose, conf, data, bar, foot, shown, press, sheetTitle } = K;
    const { ctx, page } = await newBoard();
    const ik = await openCal(page);
    const marks = async () => ((await data(page, ik)) || { marks: [] }).marks || [];
    await part('the tap ring', async () => {
      const conf0 = JSON.stringify(await conf(page, ik));   // (a new window saves its Month colors as it opens)
      await frame(page, ik).locator('#next').click(); await page.waitForTimeout(200);
      await press(page, ik, '2026-12-10', 80);
      const f = await foot(page, ik), rung = await F(page, ik, () => !!document.querySelector('[data-d="2026-12-10"].rung'));
      ok(rung && f.join(' | ') === 'Thursday, December 10 | In 8 school days' && await data(page, ik) === null && JSON.stringify(await conf(page, ik)) === conf0,
        `a tap rings December 10 and the foot says “Thursday, December 10” and “In 8 school days”, with nothing saved (${f.join(' | ')})`);
      await press(page, ik, '2026-12-10', 80);
      ok(!(await F(page, ik, () => !!document.querySelector('.rung'))), 'a second tap takes the ring away');
    });
    await part('the long press', async () => {
      await press(page, ik, '2026-12-10', 650);
      ok(await sheetTitle(page, ik) === 'Thursday, December 10', `a press held 500 ms opens December 10’s sheet (${await sheetTitle(page, ik)})`);
      await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      {
        // While the finger is down, the foot says what the press does, in the foot, whole, inside the window.
        const b = await frame(page, ik).locator('[data-d="2026-12-10"]').boundingBox();
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(280);
        const hint = await F(page, ik, () => { const c = document.querySelector('#foot .chip'), t = c && c.querySelector('.t'); if (!c) return null; const r = c.getBoundingClientRect();
          return { text: c.textContent.trim(), inside: r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= 0 && r.right <= innerWidth + 0.5 && r.height > 0, whole: !!t && t.scrollWidth <= t.clientWidth + 1,
            bars: [...document.querySelectorAll('.offbar')].every(b => b.getBoundingClientRect().bottom <= r.top) }; });
        const ringEl = await F(page, ik, () => { const r = document.querySelector('body > .press-ring'), c = document.querySelector('[data-d="2026-12-10"]'); if (!r || !c) return false;
          const a = r.getBoundingClientRect(), b = c.getBoundingClientRect(); return Math.abs(a.left + a.width / 2 - b.left - b.width / 2) < 2 && Math.abs(a.top + a.height / 2 - b.top - b.height / 2) < 2; });
        await page.mouse.up(); await page.waitForTimeout(300);
        ok(!!hint && hint.text === 'Hold to mark December 10' && hint.inside && hint.whole && hint.bars && ringEl,
          `while a press is held, the foot reads “Hold to mark December 10”, whole and inside the window, clear of the Winter break bars, and the ring sits around the day (${JSON.stringify(hint)}, ring centered ${ringEl})`);
        await press(page, ik, '2026-12-10', 80);   // (the lift rang it; take the ring away)
      }
      await press(page, ik, '2026-12-10', 300);
      ok(await sheetTitle(page, ik) === null && await F(page, ik, () => !!document.querySelector('[data-d="2026-12-10"].rung')), 'one lifted at 300 ms rings the day instead');
      const before = await page.evaluate(ik => window.__board21.state.insts.get(ik).rect.x, ik);
      await press(page, ik, '2026-12-09', 600, 30);
      const after = await page.evaluate(ik => window.__board21.state.insts.get(ik).rect.x, ik);
      ok(await sheetTitle(page, ik) === null && after !== before && !(await F(page, ik, () => !!document.querySelector('[data-d="2026-12-09"].rung'))), `a press that moves 30 px opens nothing, rings nothing, and moves the window (${before} → ${after})`);
      await frame(page, ik).locator('#today').click(); await page.waitForTimeout(200);
      await press(page, ik, '2026-12-03', 650);
      ok(await sheetTitle(page, ik) === 'Thursday, December 3', `a long press on December 3 in November’s last row opens December 3’s sheet (${await sheetTitle(page, ik)})`);
      await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      ok((await marks()).length === 0, 'a sheet closed untouched saves nothing');
    });
    await part('Edit Calendar and the mark sheet', async () => {
      await choose(page, ik, 'edit');
      ok(await F(page, ik, () => !document.getElementById('editbar').hidden) && await bar(page, ik) === 'Editing', `Edit Calendar shows its bar and “Editing” in the title bar (${await bar(page, ik)})`);
      await frame(page, ik).locator('[data-d="2026-12-04"]').click(); await page.waitForTimeout(300);
      await frame(page, ik).locator('#mk-name').fill('Zoo trip'); await frame(page, ik).locator('.kind[data-kind="trip"]').click(); await page.waitForTimeout(800);
      let m = await marks();
      ok(m.length === 1 && m[0].d === '2026-12-04' && m[0].kind === 'trip' && m[0].label === 'Zoo trip' && !m[0].to, `typing Zoo trip and choosing Field trip saves it (${JSON.stringify(m)})`);
      for (let i = 0; i < 4; i++) await frame(page, ik).locator('#days-plus').click();
      await page.waitForTimeout(400); m = await marks();
      ok(m.length === 1 && m[0].to === '2026-12-08', `Days to 5 saves to: 2026-12-08 (${JSON.stringify(m)})`);
      await frame(page, ik).locator('#mk-done').click(); await page.waitForTimeout(300);
      await frame(page, ik).locator('#next').click(); await page.waitForTimeout(200);
      await frame(page, ik).locator('[data-d="2026-12-10"]').click(); await page.waitForTimeout(300);
      await frame(page, ik).locator('.kind[data-kind="test"]').click(); await frame(page, ik).locator('#mk-done').click(); await page.waitForTimeout(400);
      m = await marks();
      const test = m.find(x => x.d === '2026-12-10'), testCell = await frame(page, ik).locator('[data-d="2026-12-10"]').textContent();
      ok(!!test && test.kind === 'test' && !('label' in test) && /Test/.test(testCell), `a Test with no name shows “Test” and saves no label (${testCell}; ${JSON.stringify(test)})`);
      await frame(page, ik).locator('[data-d="2026-12-15"]').click(); await page.waitForTimeout(300);
      await frame(page, ik).locator('.kind[data-kind="birthday"]').click(); await frame(page, ik).locator('#mk-name').fill('Maya'); await frame(page, ik).locator('#mk-done').click(); await page.waitForTimeout(500);
      for (let i = 0; i < 12; i++) await frame(page, ik).locator('#next').click();
      await page.waitForTimeout(300);
      ok(/Maya/.test(await frame(page, ik).locator('[data-d="2027-12-15"]').getAttribute('aria-label')), 'a Birthday “Maya” on December 15 shows on December 15, 2027 too');
      await frame(page, ik).locator('[data-d="2027-12-15"]').click(); await page.waitForTimeout(300);
      const maya = (await marks()).find(x => x.kind === 'birthday');
      await frame(page, ik).locator('.kind[data-kind="trip"]').click(); await page.waitForTimeout(400);
      const moved = (await marks()).find(x => x.id === maya.id);
      ok(!!moved && moved.kind === 'trip' && moved.d === '2027-12-15', `the birthday changed to Field trip from December 15, 2027 stays on that day (${JSON.stringify(moved)})`);
      await frame(page, ik).locator('#mk-delete').click(); await page.waitForTimeout(400);
      ok(!(await marks()).some(x => x.id === maya.id), 'Delete removes it');
      await frame(page, ik).locator('#done').click(); await page.waitForTimeout(300);
      ok(await F(page, ik, () => document.getElementById('editbar').hidden) && await bar(page, ik) !== 'Editing', 'Done ends editing');
      const line = await page.evaluate(ik => window.__board21.history.excerptOf(window.__board21.state.data.get(ik), 'calendar'), ik);
      ok(line === 'Zoo trip, Test', `the Board history line reads “Zoo trip, Test” (${line})`);
      ok(await K.setLanguage(page, ik, 'ru'), 'the window switches to Русский');
      await frame(page, ik).locator('#next').click(); await page.waitForTimeout(300);
      const ru = await frame(page, ik).locator('[data-d="2026-12-10"]').textContent();
      ok(/Контрольная/.test(ru) && !('label' in ((await marks()).find(x => x.d === '2026-12-10') || {})), `in Русский the unnamed Test shows “Контрольная” (${ru})`);
      await K.setLanguage(page, ik, 'en');
    });
    await part('School year', async () => {
      await choose(page, ik, 'edit');
      await frame(page, ik).locator('#school-year').click(); await page.waitForTimeout(300);
      await frame(page, ik).locator('#sy-first').fill('2026-08-20'); await frame(page, ik).locator('#sy-save').click(); await page.waitForTimeout(400);
      await frame(page, ik).locator('#done').click(); await page.waitForTimeout(200);
      await choose(page, ik, 'day-of-school');
      ok(((await conf(page, ik)) || {}).firstDay === '2026-08-20' && (await foot(page, ik)).includes('Day 63'), `a first day of August 20 saves firstDay, and Day of school shows Day 63 (${(await foot(page, ik)).join(' | ')})`);
      await choose(page, ik, 'edit'); await frame(page, ik).locator('#school-year').click(); await page.waitForTimeout(300);
      await frame(page, ik).locator('#sy-ccsd').click(); await page.waitForTimeout(400);
      ok(((await conf(page, ik)) || {}).firstDay === null && (await foot(page, ik)).includes('Day 64'), 'Use CCSD21 dates clears it');
      if (await frame(page, ik).locator('.sheet').count()) await page.keyboard.press('Escape');
      await frame(page, ik).locator('#done').click(); await page.waitForTimeout(200);
      await choose(page, ik, 'day-of-school');
    });
    await part('Edit Calendar from Year', async () => {
      await choose(page, ik, 'view:year');
      const big = await inner(page, ik);
      await choose(page, ik, 'edit');
      const small = await inner(page, ik), sv = await shown(page, ik);
      await frame(page, ik).locator('#done').click(); await page.waitForTimeout(500);
      const back = await inner(page, ik);
      ok(big.join() === '840,600' && sv === 'month' && small.join() === '420,440' && back.join() === '840,600' && await shown(page, ik) === 'year',
        `Edit Calendar from Year shows the Month and the window shrinks; Done brings Year and its size back (${big.join('×')} → ${sv} ${small.join('×')} → ${back.join('×')})`);
      await choose(page, ik, 'view:month');
    });
    await part('Lock', async () => {
      // (The keyboard back on the board first: the Lock notice closes with Escape there.)
      const lock = async () => { await page.evaluate(() => { if (document.activeElement) document.activeElement.blur(); }); await K.lockBoard(page, 'widgets'); };
      await lock();
      const m = await menuOf(page, ik);
      ok(/Edit Calendar \(off\)/.test(m) && /Import \.ics file… \(off\)/.test(m), `under Lock, Edit Calendar and Import .ics file… are greyed (${m})`);
      await press(page, ik, '2026-11-24', 650);
      ok(await sheetTitle(page, ik) === null && await F(page, ik, () => !!document.querySelector('[data-d="2026-11-24"].rung')), 'a 600 ms press only rings');
      await K.unlockBoard(page);
      await choose(page, ik, 'edit');
      await frame(page, ik).locator('[data-d="2026-11-24"]').click(); await page.waitForTimeout(300);
      await frame(page, ik).locator('#mk-name').fill('Spelling');
      await lock();
      await page.waitForTimeout(500);
      ok(await sheetTitle(page, ik) === null && (await marks()).some(x => x.d === '2026-11-24' && x.label === 'Spelling') && await F(page, ik, () => document.getElementById('editbar').hidden),
        'locking while a sheet is open closes it and ends Edit Calendar, with the name saved');
      await K.unlockBoard(page);
      await choose(page, ik, 'edit'); await frame(page, ik).locator('#school-year').click(); await page.waitForTimeout(300);
      await frame(page, ik).locator('#sy-first').fill('2026-08-24');
      await lock();
      await page.waitForTimeout(500);
      ok(await sheetTitle(page, ik) === null && ((await conf(page, ik)) || {}).firstDay === '2026-08-24', `and School year’s first day is saved too (${JSON.stringify(await conf(page, ik))})`);
      await K.unlockBoard(page);
    });
    await part('closing the window', async () => {
      await choose(page, ik, 'edit');
      await frame(page, ik).locator('[data-d="2026-11-25"]').click(); await page.waitForTimeout(300);
      await frame(page, ik).locator('#mk-name').fill('Book swap');
      await page.evaluate(ik => window.__board21.closeWin(ik), ik); await page.waitForTimeout(600);
      ok((await marks()).some(x => x.d === '2026-11-25' && x.label === 'Book swap'), 'a name typed just before the window closes is saved');
    });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Calendar: CCSD21 dates, Count down to, Day of school, and Dim previous days', async (browser) => {
    const K = calKit(browser), { errors, part, F, frame, newBoard, openCal, size, fill, choose, subOf, conf, bar, foot, put } = K;
    await part('November, the countdown, and Day of school', async () => {
      const { ctx, page } = await newBoard();
      const ik = await openCal(page);
      const barOf = () => F(page, ik, () => [...document.querySelectorAll('.offbar')].map(b => ({ name: (b.querySelector('.nm') || {}).textContent || '', cut: !!b.querySelector('.nm') && b.querySelector('.nm').scrollWidth > b.querySelector('.nm').clientWidth + 1 })));
      const def = await barOf();
      ok(def.length === 1 && (def[0].name === 'Fall break' || def[0].name === '') && !def[0].cut, `at the default size November 23 to 27 have one bar, named only if “Fall break” fits whole (${JSON.stringify(def)})`);
      ok(await F(page, ik, () => document.querySelector('[data-d="2026-11-03"]').classList.contains('off')), 'November 3 is hatched');
      await fill(page, ik);
      const big = await barOf();
      ok(big.length === 1 && big[0].name === 'Fall break' && !big[0].cut, `filling the board, the bar says Fall break (${JSON.stringify(big)})`);
      await fill(page, ik, false);
      await put(page, ik, 'data', { v: 1, marks: [{ id: 'zoo1', d: '2026-12-04', kind: 'trip', label: 'Zoo trip' }, { id: 'maya1', d: '2015-12-15', kind: 'birthday', label: 'Maya' }], imports: [] });
      const list = await subOf(page, ik, 'count');
      ok(/^Zoo trip ‹Dec 4› \| Maya’s birthday ‹Dec 15› \| Winter break ‹Dec 21› \|/.test(list) && /— \| Last day of school ‹May 28› \| Choose a day… \| ✓ Off \| — \| Count all days \| ✓ Count school days only$/.test(list),
        `Count down to › lists the marks and CCSD21 days ahead with their dates, the last day, Choose a day…, Off, and the counts (${list})`);
      await choose(page, ik, 'to:c:winterBreak:2026-12-21', 'count');
      const chip = (await foot(page, ik)).find(t => /Winter/.test(t)), span = await F(page, ik, () => ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'].every(d => document.querySelector(`[data-d="${d}"]`).classList.contains('span')));
      ok(chip === 'Winter break in 14 school days' && await bar(page, ik) === 'Winter break in 14 school days' && span, `Winter break: “${chip}” on the chip and in the title bar, and the days to it shaded`);
      await frame(page, ik).locator('#next').click(); await page.waitForTimeout(200);
      ok(await F(page, ik, () => document.querySelector('[data-d="2026-12-21"]').classList.contains('goal') && document.querySelector('[data-d="2026-12-18"]').classList.contains('span')), 'and December 21 is the target');
      await frame(page, ik).locator('#today').click(); await page.waitForTimeout(200);
      await choose(page, ik, 'count:all', 'count');
      ok((await foot(page, ik)).includes('Winter break in 21 days'), `Count all days: “Winter break in 21 days” (${(await foot(page, ik)).join(' | ')})`);
      await choose(page, ik, 'count:school', 'count');
      await choose(page, ik, 'to:m:maya1', 'count');
      ok(await bar(page, ik) === 'Maya’s birthday in 11 school days' && ((await conf(page, ik)) || {}).countTo.d === '2026-12-15', `a birthday: “${await bar(page, ik)}” in the title bar`);
      await choose(page, ik, 'day-of-school');
      const tags = await F(page, ik, () => ['2026-11-02', '2026-11-17'].map(d => (document.querySelector(`[data-d="${d}"] .tag`) || {}).textContent || ''));
      ok((await foot(page, ik)).includes('Day 64') && tags.join() === '50,60', `Day of school: Day 64, and November 2 and 17 tagged 50 and 60 (${tags})`);
      // A tagged day's number sits in the middle of its cell, in line with its column, unless the tag would touch it.
      const mid = () => F(page, ik, () => ['2026-11-02', '2026-11-17'].map(d => {
        const c = document.querySelector(`[data-d="${d}"]`), n = c.querySelector('.num').getBoundingClientRect(), t = c.querySelector('.tag').getBoundingClientRect(), r = c.getBoundingClientRect();
        const off = Math.abs(n.left + n.width / 2 - r.left - r.width / 2);
        return off <= 1 ? 'centered' : c.classList.contains('shift') && r.left + r.width / 2 + n.width / 2 + 1 > t.left ? 'moved for its tag' : `${Math.round(off)} px off center`;
      }));
      const small = await mid();
      await fill(page, ik); const filled = await mid(); await fill(page, ik, false);
      ok(small.every(x => x === 'centered' || x === 'moved for its tag') && filled.every(x => x === 'centered'), `November 2’s and 17’s numbers sit centered, moved aside only for a tag in the way (${small.join(', ')}; filling the board: ${filled.join(', ')})`);
      await frame(page, ik).locator('#foot .chip.dos').click(); await page.waitForTimeout(300);
      const tens = await F(page, ik, () => (document.getElementById('tens-text') || {}).textContent);
      ok(tens === '6 tens and 4 ones', `the Day chip counts it in tens and ones (${tens})`);
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      ok(await F(page, ik, () => document.querySelector('[data-d="2026-11-29"]').classList.contains('past') && !document.querySelector('[data-d="2026-11-30"]').classList.contains('past')), 'Dim previous days: November 29 is dimmed, November 30 isn’t');
      await choose(page, ik, 'dim');
      ok(await F(page, ik, () => !document.querySelector('.day.past')), 'and off, nothing is');
      await choose(page, ik, 'ccsd');
      ok(await F(page, ik, () => !document.querySelector('.offbar') && !document.querySelector('#foot .chip.dos') && !document.querySelector('.sheet')), 'turning CCSD21 dates off takes the bar and the Day chip away and opens nothing');
      await choose(page, ik, 'day-of-school'); await choose(page, ik, 'day-of-school');
      ok(await F(page, ik, () => !!document.getElementById('sy-first')), 'with CCSD21 dates off and no first day, turning Day of school on opens the School year sheet');
      await ctx.close();
    });
    await part('Day 100', async () => {
      const { ctx, page } = await newBoard({ at: '2027-02-04T10:00:00-06:00' });
      const ik = await openCal(page);
      await choose(page, ik, 'day-of-school');
      const c = await F(page, ik, () => { const c = document.querySelector('#foot .chip.dos'); return c ? { t: c.textContent.trim(), star: !!c.querySelector('svg') } : null; });
      ok(!!c && c.t === 'Day 100' && c.star, `on February 4, 2027: Day 100 with a star (${JSON.stringify(c)})`);
      await ctx.close();
    });
    await part('midnight', async () => {
      const { ctx, page } = await newBoard({ at: '2026-12-20T23:58:30-06:00', install: true });
      const ik = await openCal(page);
      await choose(page, ik, 'to:c:winterBreak:2026-12-21', 'count');
      const a = (await foot(page, ik)).join(' | ');
      await page.clock.runFor(3 * 60e3); await page.waitForTimeout(300);
      const b = (await foot(page, ik)).join(' | ');
      await page.clock.runFor(24 * 3600e3); await page.waitForTimeout(300);
      const c = (await foot(page, ik)).join(' | '), m = await K.menuOf(page, ik);
      ok(/Winter break is tomorrow/.test(a) && /Winter break is today/.test(b) && !/Winter/.test(c) && /Count down to ‹Off›/.test(m), `at midnight: “${a}” → “${b}” → “${c}”, and Count down to says Off`);
      await ctx.close();
    });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  ['Calendar: Import .ics file, pasted, chosen, dropped, and by link', async (browser) => {
    const K = calKit(browser), { errors, part, F, frame, newBoard, openCal, choose, data, put } = K;
    const ev = (d, s, t) => ['BEGIN:VEVENT', t ? `DTSTART;TZID=America/Chicago:${d.replace(/-/g, '')}T${t.replace(':', '')}00` : `DTSTART;VALUE=DATE:${d.replace(/-/g, '')}`, 'SUMMARY:' + s, 'END:VEVENT'];
    const ICS = (name, ...evs) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'X-WR-CALNAME:' + name, ...evs.flat(), 'END:VCALENDAR'].join('\r\n');
    const SMALL = ICS('Staff calendar', ev('2026-11-30', 'Staff meeting', '15:30'), ev('2026-12-03', 'Book fair'), ev('2026-12-09', 'Picture day'));
    const OTHER = ICS('Library', ev('2026-12-02', 'Library day'), ev('2026-12-16', 'Library day'));
    const MANY = ICS('Big', ...Array.from({ length: 1500 }, (_, i) => ev(new Date(Date.UTC(2026, 6, 1 + Math.floor(i * 365 / 1500))).toISOString().slice(0, 10), 'E' + i)));
    const pv = (p, ik) => F(p, ik, () => { const e = document.getElementById('ics-preview'); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; });
    const msg = (p, ik) => F(p, ik, () => { const e = document.getElementById('ics-msg'); return e && !e.hidden ? e.textContent.replace(/\s+/g, ' ').trim() : ''; });
    const imports = async (p, ik) => (((await data(p, ik)) || {}).imports || []);
    const paste = (p, ik, text) => K.sendFiles(p, ik, 'paste', [], { text });
    const route = async (ctx, cors) => {
      const feed = { body: OTHER, status: 200, hits: 0 };
      // (A site that doesn't allow the read: the browser's fetch throws, as it does on a missing Access-Control-Allow-Origin.)
      await ctx.route('https://example.org/**', r => { feed.hits++; return cors ? r.fulfill({ status: feed.status, contentType: 'text/calendar', headers: { 'Access-Control-Allow-Origin': '*' }, body: feed.body }) : r.abort('accessdenied'); });
      return feed;
    };
    const saves = (p, ik) => F(p, ik, () => { if (!window.__saves) { window.__saves = { n: 0 }; const s = Board21.save; Board21.save = function (d) { window.__saves.n++; return s.apply(Board21, arguments); }; } return window.__saves.n; });
    await part('a trip with times, and a private event', async () => {
      const { ctx, page } = await newBoard();
      const ik = await openCal(page), Z = 'TZID=America/Chicago';
      ok(await paste(page, ik, ICS('Mine', ['BEGIN:VEVENT', `DTSTART;${Z}:20261129T090000`, `DTEND;${Z}:20261201T150000`, 'SUMMARY:Camp', 'END:VEVENT'],
        ['BEGIN:VEVENT', `DTSTART;${Z}:20261130T140000`, 'CLASS:PRIVATE', 'SUMMARY:IEP meeting', 'END:VEVENT'])), '(a calendar pasted)');
      await page.waitForTimeout(700);
      const sheet = await pv(page, ik);
      await frame(page, ik).locator('#ics-import').click(); await page.waitForTimeout(400);
      const days = await F(page, ik, () => ['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02'].map(d => { const c = document.querySelector(`[data-d="${d}"]`); return c ? (/Camp/.test(c.textContent) ? 'camp' : '-') : 'none'; }).join());
      await choose(page, ik, 'view:day');
      const day = await F(page, ik, () => document.querySelector('.page').textContent.replace(/\s+/g, ' ')), kept = JSON.stringify((await data(page, ik)).imports);
      ok(/^(-|none),camp,camp,camp,-$/.test(days) && /Camp/.test(day) && !/9(:00)?\s?AM/.test(day), `a trip shows on each of its days, and its time on the first alone (${days}; ${day})`);
      ok(/2:00\s?PM Event/.test(day) && !/IEP/.test(sheet + day + kept), `a private event says Event, and its title is never shown or saved (${sheet}; ${day})`);
      await ctx.close();
    });
    await part('pasted, chosen, dropped, and removed', async () => {
      const { ctx, page } = await newBoard();
      const ik = await openCal(page);
      await put(page, ik, 'data', { v: 1, marks: [{ id: 'zoo1', d: '2026-12-04', kind: 'trip', label: 'Zoo trip' }], imports: [] });
      ok(await paste(page, ik, SMALL), 'a pasted calendar is the Calendar’s');
      await page.waitForTimeout(700);
      const p1 = await pv(page, ik);
      ok(/3 dates/.test(p1) && /Nov 30 to Dec 9/.test(p1), `the sheet previews “3 dates” and its range (${p1})`);
      await frame(page, ik).locator('#ics-import').click(); await page.waitForTimeout(400);
      let d = await data(page, ik);
      ok(d.imports.length === 1 && d.imports[0].id === 'file' && d.imports[0].name === 'Staff calendar' && d.marks.length === 1, `Import saves it under imports as 'file', marks alone (${JSON.stringify(d.imports.map(i => [i.id, i.name, i.events.length]))})`);
      const cellText = await F(page, ik, () => { const c = document.querySelector('[data-d="2026-12-03"] .im'); return c ? { text: c.textContent, op: getComputedStyle(c).opacity } : null; });
      ok(!!cellText && /Book fair/.test(cellText.text) && cellText.op === '1', `its dates show on the month, lighter by their style, not by opacity (${JSON.stringify(cellText)})`);
      await choose(page, ik, 'view:day');
      const day = await F(page, ik, () => document.querySelector('.page').textContent.replace(/\s+/g, ' '));
      ok(/3:30\s?PM Staff meeting/.test(day), `the Day page shows its time (${day})`);
      const times = [];
      for (const v of ['week', 'month']) { await choose(page, ik, 'view:' + v); times.push(await F(page, ik, () => /3:30/.test(document.getElementById('view').textContent + document.getElementById('foot').textContent))); }
      ok(times.join() === 'false,false', `and times show on the Day page only, not the Week or the Month (${times})`);
      await choose(page, ik, 'import');
      fs.writeFileSync(OUT + 'library.ics', OTHER);
      await frame(page, ik).locator('#ics-file').setInputFiles(OUT + 'library.ics'); await page.waitForTimeout(700);
      const p2 = await pv(page, ik);
      ok(/Replaces Staff calendar\./.test(p2), `choosing a second file says it replaces the first (${p2})`);
      await frame(page, ik).locator('#ics-import').click(); await page.waitForTimeout(400);
      d = await data(page, ik);
      ok(d.imports.length === 1 && d.imports[0].name === 'Library' && d.imports[0].events.length === 2, `and replaces it (${JSON.stringify(d.imports.map(i => i.name))})`);
      await choose(page, ik, 'import');
      // (Put in the field at once, as a paste does: typing 120 KB would take minutes.)
      await frame(page, ik).locator('#ics-text').evaluate((t, v) => { t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, MANY); await page.waitForTimeout(900);
      const p3 = await pv(page, ik);
      ok(/1,000 dates/.test(p3) && /Only 1,000 dates fit\./.test(p3), `a 1,500-event file previews “1,000 dates” and “Only 1,000 dates fit.” (${p3.slice(0, 160)})`);
      const reach = await F(page, ik, () => ['ics-cancel', 'ics-import'].map(id => { const b = document.getElementById(id), r = b && b.getBoundingClientRect(); if (!r || !r.height) return id + ' missing';
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight + 0.5 && top && b.contains(top) ? 'ok' : `${id} ${Math.round(r.top)}–${Math.round(r.bottom)} of ${innerHeight}`; }));
      ok(reach.every(x => x === 'ok'), `with a file imported and the tallest preview, Cancel and Import stay in the window, ready to tap, at its size for the sheet (${reach.join(', ')}; ${await F(page, ik, () => innerWidth + ' × ' + innerHeight)})`);
      await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      const took = await K.sendFiles(page, ik, 'drop', [K.picFile('staff.ics', Buffer.from(SMALL), 'text/calendar')]);
      await page.waitForTimeout(700);
      ok(took && /3 dates/.test(await pv(page, ik)), 'dropping an .ics file on the window opens the sheet with its preview');
      await frame(page, ik).locator('#sh-h').click();
      await paste(page, ik, OTHER); await page.waitForTimeout(700);
      ok(/2 dates/.test(await pv(page, ik)), `a calendar pasted while the sheet is open, the keyboard off its field, shows its preview (${await pv(page, ik)})`);
      await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      const txt = await K.sendFiles(page, ik, 'drop', [K.picFile('calendar.txt', Buffer.from(OTHER), 'text/plain')]);
      await page.waitForTimeout(700);
      const txtPv = await pv(page, ik);
      await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      await K.sendFiles(page, ik, 'drop', [K.picFile('notes.txt', Buffer.from('Bring a coat.'), 'text/plain')]);
      await page.waitForTimeout(700);
      ok(txt && /2 dates/.test(txtPv) && !(await frame(page, ik).locator('.sheet').count()), `a dropped text file that starts with BEGIN:VCALENDAR opens the sheet too, and other text files don’t (${txtPv})`);
      const png = await K.drawPic(page, 40, 30);
      await K.sendFiles(page, ik, 'drop', [K.picFile('a.png', png, 'image/png')]);
      ok(await eventually(() => page.evaluate(() => Array.from(window.__board21.state.insts.keys()).some(k => k.startsWith('youtube-player:')))), 'dropping a picture still opens a Player');
      await page.click(`.win[data-ikey="${ik}"] .win-label`); await page.keyboard.press('Escape');
      await frame(page, ik).locator('#title').click();
      await paste(page, ik, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
      ok(await eventually(() => page.evaluate(() => Array.from(window.__board21.state.insts.keys()).some(k => k.startsWith('youtube-player:')))) && !(await frame(page, ik).locator('.sheet').count()),
        'a YouTube link pasted with the Calendar focused opens a Video Player, and the Calendar’s sheet stays closed');
      await choose(page, ik, 'import');
      await frame(page, ik).locator('.imp[data-id="file"] .imp-remove').click(); await page.waitForTimeout(400);
      ok((await imports(page, ik)).length === 0, 'Remove removes it');
      await ctx.close();
    });
    await part('a link, updated', async () => {
      const { ctx, page } = await newBoard({ install: true });
      const feed = await route(ctx, true);
      const ik = await openCal(page);
      await choose(page, ik, 'import');
      await frame(page, ik).locator('#ics-text').fill('https://example.org/library.ics'); await page.clock.runFor(500); await page.waitForTimeout(300);
      await frame(page, ik).locator('#ics-import').click(); await page.clock.runFor(800); await page.waitForTimeout(500);
      if (await frame(page, ik).locator('#ics-import').count()) { await frame(page, ik).locator('#ics-import').click(); await page.clock.runFor(800); await page.waitForTimeout(500); }
      let im = await imports(page, ik);
      ok(im.length === 1 && im[0].src === 'link' && im[0].url === 'https://example.org/library.ics' && /^l[0-9a-f]{8}$/.test(im[0].id) && im[0].events.length === 2, `a link with Access-Control-Allow-Origin imports and is saved with its URL (${JSON.stringify(im.map(i => [i.id, i.url, i.events.length]))})`);
      const n0 = await saves(page, ik);
      // The clock runs to each read and stops there, so the read ends before its 20-second wait could.
      await page.clock.runFor(91e3); await page.waitForTimeout(1500);
      const h0 = feed.hits;
      await page.clock.runFor(6 * 3600e3 + 1e3); await page.waitForTimeout(1500);
      ok(feed.hits > h0 && await saves(page, ik) === n0, `6 hours later it is read again and, unchanged, writes nothing (${feed.hits - h0} reads)`);
      const readNow = () => F(page, ik, () => window.__cal.readNow());
      feed.body = ICS('Library', ev('2026-12-02', 'Library day'), ev('2026-12-16', 'Library day'), ev('2027-01-13', 'Library day'));
      await readNow(); await page.waitForTimeout(300);
      im = await imports(page, ik);
      ok(await saves(page, ik) === n0 + 1 && im[0].events.length === 3, `changed, it writes once (${await saves(page, ik) - n0})`);
      feed.status = 500;
      await readNow(); await page.waitForTimeout(300);
      ok(await saves(page, ik) === n0 + 1 && (await imports(page, ik))[0].events.length === 3, 'answering 500, it writes nothing and keeps its dates');
      feed.status = 200; feed.body = ICS('Library');
      await readNow(); await page.waitForTimeout(300);
      ok(await saves(page, ik) === n0 + 1 && (await imports(page, ik))[0].events.length === 3, 'an empty calendar writes nothing and keeps its dates');
      await ctx.close();
    });
    await part('a link its site doesn’t allow, kiosk, Google, a secret address, offline, and a 6th link', async () => {
      for (const kiosk of [false, true]) {
        const { ctx, page } = await newBoard({ kiosk });
        await route(ctx, false);
        const ik = await openCal(page);
        await choose(page, ik, 'import');
        const choose1 = await frame(page, ik).locator('#ics-choose').count();
        await frame(page, ik).locator('#ics-text').fill('https://example.org/library.ics'); await page.waitForTimeout(400);
        await frame(page, ik).locator('#ics-import').click(); await page.waitForTimeout(1500);
        const m = await msg(page, ik), dl = await frame(page, ik).locator('#ics-download:visible').count();
        if (!kiosk) ok(m === '21Board can’t read this link. Download the .ics file, then choose it here.' && dl === 1 && choose1 === 1, `a link without the header: the blocked line, with Download it (${m})`);
        else ok(m === '21Board can’t read this link. Paste the file’s text instead.' && dl === 0 && choose1 === 0, `in kiosk mode: the kiosk line, no Download it, and no Choose file… (${m})`);
        await ctx.close();
      }
      const GID = 'ccsd21.org_hmmvndirsrte943inu9gg2fua4@group.calendar.google.com', GICS = 'https://calendar.google.com/calendar/ical/' + encodeURIComponent(GID) + '/public/basic.ics';
      const FAKE_KEY = 'AIza' + 'x'.repeat(35);
      const google = async (ctx, keys) => {
        const g = { hits: [] };
        await ctx.route('**/keys.json', r => keys === 404 ? r.fulfill({ status: 404, body: 'Not found' }) : r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ googleCalendar: FAKE_KEY }) }));
        await ctx.route('https://www.googleapis.com/calendar/v3/**', r => {
          const u = r.request().url(); g.hits.push(u);
          const body = u.includes('pageToken=p2') ? { items: [{ status: 'confirmed', summary: 'No School - Labor Day', start: { dateTime: '2026-09-07T08:00:00-05:00' }, end: { dateTime: '2026-09-07T15:30:00-05:00' } }] }
            : { summary: 'CCSD21', nextPageToken: 'p2', items: [{ status: 'confirmed', summary: 'Winter Break', start: { date: '2026-12-21' }, end: { date: '2027-01-02' } }] };
          return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) });
        });
        await ctx.route('https://calendar.google.com/**', r => r.abort('accessdenied'));
        return g;
      };
      {
        const { ctx, page } = await newBoard({ install: true });
        const g = await google(ctx, 'key');
        const ik = await openCal(page);
        await choose(page, ik, 'import');
        await frame(page, ik).locator('#ics-text').fill(GICS); await page.clock.runFor(500); await page.waitForTimeout(400);
        await frame(page, ik).locator('#ics-import').click(); await page.clock.runFor(1500); await page.waitForTimeout(600);
        if (await frame(page, ik).locator('#ics-import').count()) { await frame(page, ik).locator('#ics-import').click(); await page.clock.runFor(1500); await page.waitForTimeout(600); }
        const im = await imports(page, ik);
        ok(im.length === 1 && im[0].url === GICS && im[0].name === 'CCSD21' && im[0].events.length === 2 && g.hits.length >= 2, `CCSD21’s Google link imports through the API under its public address (${JSON.stringify(im.map(i => [i.url, i.name, i.events.length]))}; ${g.hits.length} requests)`);
        await K.frame(page, ik).locator('#next').click(); await page.waitForTimeout(300);
        ok(/Winter Break/.test(await F(page, ik, () => document.querySelector('[data-d="2026-12-22"]').getAttribute('aria-label'))), 'and its dates show');
        await page.clock.runFor(91e3); await page.waitForTimeout(1500);
        const h = g.hits.length;
        await page.clock.runFor(6 * 3600e3 + 1e3); await page.waitForTimeout(1500);
        ok(g.hits.length > h, `and it is read again 6 hours later (${g.hits.length - h} requests)`);
        await ctx.close();
      }
      {
        const { ctx, page } = await newBoard();
        const g = await google(ctx, 404);
        const ik = await openCal(page);
        await choose(page, ik, 'import');
        await frame(page, ik).locator('#ics-text').fill(GICS); await page.waitForTimeout(400);
        await frame(page, ik).locator('#ics-import').click(); await page.waitForTimeout(1500);
        ok(await msg(page, ik) === '21Board can’t read this link. Download the .ics file, then choose it here.' && g.hits.length === 0, `with keys.json missing, the blocked line, and nothing asked of Google (${await msg(page, ik)}; ${g.hits.length})`);
        await frame(page, ik).locator('#ics-text').fill('http://calendar.google.com/calendar/ical/' + encodeURIComponent(GID) + '/private-0123456789abcdef0123456789abcdef/basic.ics'); await page.waitForTimeout(600);
        if (await frame(page, ik).locator('#ics-import').isEnabled()) await frame(page, ik).locator('#ics-import').click();
        await page.waitForTimeout(600);
        ok(await msg(page, ik) === 'That’s a private link. Download the .ics file, then choose it here.' && (await imports(page, ik)).length === 0, `a secret address: the private line, and nothing saved (${await msg(page, ik)})`);
        const opened = await F(page, ik, () => { const was = window.open, to = []; window.open = (...a) => { to.push(a); return null; }; document.getElementById('ics-download').click(); window.open = was; return to; });
        ok(opened.length === 1 && opened[0][0].startsWith('https://calendar.google.com/') && opened[0][2] === 'noopener,noreferrer', `Download it opens it over https in a new tab, and sends no referrer (${JSON.stringify(opened)})`);
        // A slow link, and a calendar pasted over it while it loads: only the pasted one counts.
        await ctx.route('https://example.org/slow.ics', async r => { await new Promise(res => setTimeout(res, 2000)); await r.fulfill({ status: 200, contentType: 'text/calendar', headers: { 'Access-Control-Allow-Origin': '*' }, body: ICS('Slow', ev('2026-12-01', 'Slow day'), ev('2026-12-08', 'Slow day'), ev('2026-12-15', 'Slow day')) }).catch(() => {}); });
        await frame(page, ik).locator('#ics-text').fill('https://example.org/slow.ics'); await page.waitForTimeout(400);
        await frame(page, ik).locator('#ics-import').click(); await page.waitForTimeout(300);
        await frame(page, ik).locator('#ics-text').evaluate((t, v) => { t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, OTHER);
        await page.waitForTimeout(2600);
        const late = await pv(page, ik);
        if (await frame(page, ik).locator('#ics-import').isEnabled()) await frame(page, ik).locator('#ics-import').click();
        await page.waitForTimeout(400);
        const got = (await imports(page, ik)).map(i => [i.id, i.name, i.events.map(e => e.label).join('/')].join(' '));
        ok(/2 dates/.test(late) && !/Slow/.test(late) && got.join() === 'file Library Library day/Library day', `a slow link’s late answer leaves a calendar pasted while it loaded alone, and Import saves only that (${late}; ${got.join(' | ')})`);
        await choose(page, ik, 'import');
        await ctx.setOffline(true);
        await frame(page, ik).locator('#ics-text').fill('https://example.org/x.ics'); await page.waitForTimeout(400);
        await frame(page, ik).locator('#ics-import').click(); await page.waitForTimeout(800);
        ok(await msg(page, ik) === 'You’re offline. Try again later.', `offline: “${await msg(page, ik)}”`);
        await ctx.setOffline(false);
        await page.keyboard.press('Escape');
        const five = Array.from({ length: 5 }, (_, i) => ({ id: 'l0000000' + i, src: 'link', url: `https://example.org/${i}.ics`, name: 'Link ' + i, events: [] }));
        await put(page, ik, 'data', { v: 1, marks: [], imports: five });
        await choose(page, ik, 'import');
        await frame(page, ik).locator('#ics-text').fill('https://example.org/six.ics'); await page.waitForTimeout(400);
        if (await frame(page, ik).locator('#ics-import').isEnabled()) await frame(page, ik).locator('#ics-import').click();
        await page.waitForTimeout(600);
        ok(await msg(page, ik) === '5 links is the most. Remove one first.', `a 6th link: “${await msg(page, ik)}”`);
        await ctx.close();
      }
    });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  ['Calendar: older releases and upgrades', async (browser) => {
    const K = calKit(browser), { errors, F, newBoard, openCal, conf, data, put } = K;
    const OLD = path.join(TESTS_DIR, 'fixtures', 'calendar-2026.11.29-4');
    const CONTENT = { v: 1, marks: [{ id: 'zoo1', d: '2026-12-04', kind: 'trip', label: 'Zoo trip' }], imports: [{ id: 'file', src: 'file', name: 'Staff', events: [{ d: '2026-12-03', label: 'Book fair' }] }] };
    const CONFIG = { v: 2, view: 'week', weekdays: true, ccsd: true, countTo: { ccsd: 'winterBreak', d: '2026-12-21' }, countAll: false, dayOfSchool: true, dim: true, firstDay: null, lastDay: null };
    // The Calendar of 2026.11.29-4 opens a window this release wrote. (No service worker: the offline copy would answer
    // with this release's page.)
    {
      const { ctx, page } = await newBoard({ serviceWorkers: 'block' });
      await ctx.route('**/widgets/calendar/index.html', r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fs.readFileSync(path.join(OLD, 'index.html')) }));
      await ctx.route('**/widgets/calendar/words.js', r => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(path.join(OLD, 'words.js')) }));
      const ik = await openCal(page);
      await put(page, ik, 'data', CONTENT); await put(page, ik, 'config', CONFIG);
      await page.reload(); await K.boardUp(page); await K.connected(page, ik); await page.waitForTimeout(600);
      const old = await F(page, ik, () => ({ first: document.querySelector('.dow').title, title: document.getElementById('title').textContent }));
      ok(old.first === 'Sunday' && old.title === 'November 2026' && JSON.stringify(await data(page, ik)) === JSON.stringify(CONTENT) && JSON.stringify(await conf(page, ik)) === JSON.stringify(CONFIG),
        `the 2026.11.29-4 Calendar shows the month, Sunday first, and leaves this release’s records as they are (${JSON.stringify(old)})`);
      await ctx.close();
    }
    // A window saved by it with { weekStart: 1 }, opened by this release.
    {
      const { ctx, page } = await newBoard();
      const ik = await openCal(page);
      await page.evaluate(async ik => { const B = window.__board21; await B.writer.put(`conf:${B.state.boardId}:${ik}`, 'conf', { weekStart: 1 }); }, ik);
      await page.reload(); await K.boardUp(page); await K.connected(page, ik); await page.waitForTimeout(600);
      const now = await F(page, ik, () => ({ first: document.querySelector('.dow').title, view: document.body.dataset.view }));
      const m = await K.menuOf(page, ik);
      ok(now.first === 'Sunday' && now.view === 'month' && /✓ CCSD21 dates/.test(m) && /✓ Dim previous days/.test(m) && JSON.stringify(await conf(page, ik)) === '{"weekStart":1}' && await data(page, ik) === null,
        `{ weekStart: 1 } from an older release opens Sunday first on the defaults, and nothing is written until a setting changes (${JSON.stringify(now)}; ${JSON.stringify(await conf(page, ik))})`);
      await ctx.close();
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  ['Calendar: month colors, the Year view’s tiles, and Change color…', async (browser) => {
    const K = calKit(browser), { errors, part, F, frame, newBoard, openCal, size, fill, inner, choose, menuOf, subOf, conf, put, fit } = K;
    const DEF = ['ice', 'valentine', 'clover', 'rain', 'lilac', 'sunshine', 'ocean', 'lime', 'apple', 'pumpkin', 'cranberry', 'pine'];
    // What the window shows, with each text's contrast against what's behind it: its own background over its parents',
    // as drawn (colors only, so a day off's stripes are left out). Month: the title, the weekdays, the month's own days
    // and marks (not past or other months' days), and today wherever it shows. Year: the tiles, the gaps between them,
    // the dates' size, the ring and whether it's the accent, and each tile's name, letters, and dates (not today or past
    // days). drawer: Change color…, as it shows.
    const look = (p, ik) => F(p, ik, () => {
      const P = s => { const n = (String(s).match(/-?[\d.]+/g) || []).map(Number); if (/^color\(/.test(s)) n.splice(0, 3, ...n.slice(0, 3).map(v => v * 255)); return n.length < 3 ? [0, 0, 0, 0] : [n[0], n[1], n[2], n.length > 3 ? n[3] : 1]; };
      const over = (a, b) => { const t = a[3] + b[3] * (1 - a[3]); return t ? [0, 1, 2].map(i => (a[i] * a[3] + b[i] * b[3] * (1 - a[3])) / t).concat(t) : b; };
      const under = el => { const ls = []; for (let a = el; a; a = a.parentElement) { const c = P(getComputedStyle(a).backgroundColor); if (c[3] > 0) { ls.push(c); if (c[3] >= 0.999) break; } } return ls.reverse().reduce((b, c) => over(c, b), [255, 255, 255, 1]); };
      const lum = c => c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
      const cr = el => { const b = under(el), f = over(P(getComputedStyle(el).color), b), [x, y] = [lum(f), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      const hex = c => '#' + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
      const vis = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[hidden]');
      const low = (els, name) => els.filter(vis).map(el => [Math.round(cr(el) * 100) / 100, `${name} “${el.textContent.trim()}”`]).sort((a, b) => a[0] - b[0])[0] || [99, name];
      const probe = document.createElement('i'); probe.style.background = 'var(--b21-bg)'; probe.style.color = 'var(--b21-accent)'; document.body.append(probe);
      const x = { v: document.body.dataset.view, plain: hex(P(getComputedStyle(probe).backgroundColor)), accent: hex(P(getComputedStyle(probe).color)), bg: hex(under(document.body)), W: innerWidth, H: innerHeight };
      probe.remove();
      const box = el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: r.height }; };
      if (x.v === 'month') {
        x.title = document.getElementById('title').textContent;
        const own = [...document.querySelectorAll('.day:not(.other):not(.past):not(.today)')], today = [...document.querySelectorAll('.day.today .num')].filter(vis);
        x.today = today.length ? (today[0].closest('.other') ? 'among other days' : 'in its month') : null;
        x.low = [low([document.getElementById('title')], 'the title'), low([...document.querySelectorAll('.dow')], 'the weekday'), low(own.map(d => d.querySelector('.num')), 'the date'),
          low(own.flatMap(d => [...d.querySelectorAll('.it, .it .nm')]), 'the mark'), low(today, 'today')].sort((a, b) => a[0] - b[0])[0];
        x.grid = box(document.querySelector('.grid'));
      }
      if (x.v === 'year') {
        const mos = [...document.querySelectorAll('.mo')], R = mos.map(m => m.getBoundingClientRect());
        let gx = Infinity, gy = Infinity, overlap = 0;
        R.forEach((a, i) => R.slice(i + 1).forEach(b => {
          const row = a.top < b.bottom - 1 && b.top < a.bottom - 1, col = a.left < b.right - 1 && b.left < a.right - 1;
          if (row && col) overlap++; else if (row) gx = Math.min(gx, Math.max(b.left - a.right, a.left - b.right)); else if (col) gy = Math.min(gy, Math.max(b.top - a.bottom, a.top - b.bottom));
        }));
        const ds = [...document.querySelectorAll('.mo .d')].filter(d => d.textContent.trim());
        Object.assign(x, { tiles: mos.map(m => hex(under(m))), gap: [Math.round(gx * 10) / 10, Math.round(gy * 10) / 10], overlap, date: Math.min(...ds.map(d => parseFloat(getComputedStyle(d).fontSize))),
          ring: mos.map((m, i) => getComputedStyle(m).boxShadow !== 'none' ? i : -1).filter(i => i >= 0), now: mos.findIndex(m => m.classList.contains('now')),
          ringAccent: mos.some(m => m.classList.contains('now') && hex(P((getComputedStyle(m).boxShadow.match(/(rgba?|color)\([^)]*\)/) || ['none'])[0])) === x.accent),
          low: low([...mos.map(m => m.querySelector('.mh')), ...document.querySelectorAll('.mo .dw'), ...ds.filter(d => !d.classList.contains('today') && !d.classList.contains('past'))], 'tile text') });
      }
      const dr = document.getElementById('drawer');
      if (vis(dr)) {
        const on = dr.querySelector('.sw[aria-pressed="true"]'), reset = document.getElementById('dr-reset');
        x.drawer = { title: dr.querySelector('.dr-title').textContent, pressed: on && on.getAttribute('aria-label'), swatches: dr.querySelectorAll('.sw').length, reset: vis(reset) ? reset.textContent : null, box: box(dr) };
      }
      return x;
    });
    const say = x => `${x.low ? x.low.join(' ') : ''}`;

    await part('a new Calendar, and Calendars already on a board', async () => {
      const { ctx, page } = await newBoard();
      const ik = await openCal(page);
      const c = await conf(page, ik), sub = await subOf(page, ik, 'bg'), x = await look(page, ik);
      ok(!!c && c.background === 'colors' && sub === 'Off | ✓ Month colors | — | Change color…' && x.bg !== x.plain,
        `a new Calendar opens with Month colors, saved, and Background › has Off, Month colors, and Change color… (${JSON.stringify(c && c.background)}; ${x.bg}; ${sub})`);
      // Already on a board: one with a setting saved before Month colors, and one with marks and no setting saved.
      const ik2 = await openCal(page), ik3 = await openCal(page);
      const OLD = { v: 2, view: 'month', weekdays: false, ccsd: true, countTo: null, countAll: false, dayOfSchool: true, dim: true, firstDay: null, lastDay: null };
      await page.evaluate(async ([a, b, OLD]) => {
        const B = window.__board21, id = B.state.boardId;
        await B.writer.put(`conf:${id}:${a}`, 'conf', OLD);
        await B.writer.del(`conf:${id}:${b}`); await B.writer.put(`data:${id}:${b}`, 'data', { v: 1, marks: [{ id: 'zoo1', d: '2026-12-04', kind: 'trip' }], imports: [] });
      }, [ik2, ik3, OLD]);
      await page.reload(); await K.boardUp(page); for (const k of [ik, ik2, ik3]) await K.connected(page, k); await page.waitForTimeout(800);
      const olds = [];
      for (const k of [ik2, ik3]) { const y = await look(page, k); olds.push({ plain: y.bg === y.plain, menu: (await menuOf(page, k)).split(' | ').pop(), conf: await conf(page, k) }); }
      const fresh = await look(page, ik);
      ok(olds.every(o => o.plain && o.menu === 'Background ‹Off›') && JSON.stringify(olds[0].conf) === JSON.stringify(OLD) && olds[1].conf === null && fresh.bg !== fresh.plain,
        `Calendars already on a board keep Background Off and write nothing, and the new one keeps Month colors after a reload (${JSON.stringify(olds)})`);
      await ctx.close();
    });

    await part('Month colors in Month view, light and dark', async () => {
      const { ctx, page } = await newBoard();
      const ik = await openCal(page);
      await size(page, ik, 560, 380);
      // A mark in every month of 2027, so each month's marks are measured on its color.
      const KINDS = ['trip', 'test', 'birthday', 'noschool', 'event'];
      await put(page, ik, 'data', { v: 1, marks: DEF.map((_, i) => ({ id: 'k' + i, d: `2027-${String(i + 1).padStart(2, '0')}-1${i % 3}`, kind: KINDS[i % 5], label: 'Mark ' + (i + 1) })), imports: [] });
      // November 2026 with today, November 30, then December with today among its first days, then each month of 2027.
      const year = async () => {
        if (await frame(page, ik).locator('#today').isVisible()) await frame(page, ik).locator('#today').click();
        const now = [await look(page, ik)];
        await frame(page, ik).locator('#next').click(); await page.waitForTimeout(150); now.push(await look(page, ik));
        await frame(page, ik).locator('#next').click(); await page.waitForTimeout(150);
        const out = [];
        for (let i = 0; i < 12; i++) { out.push(await look(page, ik)); if (i < 11) { await frame(page, ik).locator('#next').click(); await page.waitForTimeout(150); } }
        return { now, out };
      };
      for (const theme of ['light', 'dark']) {
        if (theme === 'dark') { await setTheme(page, 'dark'); await page.waitForTimeout(400); }
        const { now, out: ms } = await year(), worst = ms.concat(now).sort((a, b) => a.low[0] - b.low[0])[0];
        ok(new Set(ms.map(x => x.bg)).size === 12 && ms.every(x => x.bg !== x.plain) && now.map(x => x.today).join() === 'in its month,among other days' && worst.low[0] >= 4.5,
          `${theme}: each month of 2027 on its own color, and its title, weekdays, dates, and marks at 4.5:1 or more, and today too, in November and among December’s first days (the lowest: ${worst.title}, ${say(worst)}; ${now.map(x => x.today).join(', ')}; ${ms.map(x => x.bg).join(' ')})`);
        await choose(page, ik, 'bg:off', 'bg');
        const off = await look(page, ik);
        ok(off.bg === off.plain && off.low[0] >= 4.5, `${theme}: Background › Off shows the plain month as before (${off.bg}; ${say(off)})`);
        await choose(page, ik, 'bg:colors', 'bg');
      }
      await ctx.close();
    });

    await part('Year view on twelve tiles', async () => {
      const { ctx, page } = await newBoard();
      const ik = await openCal(page);
      await choose(page, ik, 'dim'); await choose(page, ik, 'view:year');
      await size(page, ik, 840, 600);
      const tiles = (x, colors) => [].concat(x.tiles.length !== 12 || x.overlap ? [`${x.tiles.length} tiles, ${x.overlap} overlapping`] : [], Math.min(...x.gap) < 8 ? [`gaps of ${x.gap.join(' and ')} px`] : [],
        colors ? (new Set(x.tiles).size !== 12 || x.tiles.includes(x.bg) ? ['not a color for each month'] : []) : (new Set(x.tiles).size !== 1 || x.tiles[0] === x.bg ? ['not one neutral tint'] : []),
        x.low[0] < 4.5 ? [say(x)] : [], x.date < 10 ? [`dates at ${x.date} px`] : [], x.now !== 10 || x.ring.join() !== '10' ? [`ringed: ${x.ring.join()}`] : [],
        x.ringAccent ? ['ringed in the accent, as First and last day'] : []);
      const a = await look(page, ik);
      await fill(page, ik); const b = await look(page, ik); await fill(page, ik, false);
      await choose(page, ik, 'bg:off', 'bg'); const c = await look(page, ik);
      await setTheme(page, 'dark'); await page.waitForTimeout(400);
      const d = await look(page, ik);
      await choose(page, ik, 'bg:colors', 'bg'); const e = await look(page, ik);
      const bad = [['840 × 600', a, true], ['filling the board', b, true], ['Off', c, false], ['dark, Off', d, false], ['dark', e, true]].map(([w, x, col]) => [w, tiles(x, col)]).filter(([, p]) => p.length);
      ok(!bad.length && b.date > a.date, `Year: twelve tiles with gaps between them, each month on its color (one neutral tint with Off), November ringed apart from First and last day, and dates readable at 840 × 600 (${a.date} px), bigger filling the board (${b.date} px), light and dark (${bad.map(([w, p]) => w + ': ' + p.join(', ')).join(' | ') || 'all fine'})`);
      await setTheme(page, 'light'); await page.waitForTimeout(300);
      const cut = [];
      for (const lang of ['es', 'ru', 'uk']) { await K.setLanguage(page, ik, lang); await page.waitForTimeout(500); cut.push(...(await fit(page, ik)).map(s => `${lang}: ${s}`)); }
      ok(!cut.length, `Year at 840 × 600 in Spanish, Russian, and Ukrainian: nothing cut off or overlapping (${cut.slice(0, 4).join(' | ')})`);
      await ctx.close();
    });

    await part('Change color…', async () => {
      const { ctx, page } = await newBoard();
      const ik = await openCal(page);
      const sw = name => frame(page, ik).locator(`#drawer .sw[aria-label="${name}"]`);
      const shut = await look(page, ik), [w0, h0] = await inner(page, ik);
      ok(await choose(page, ik, 'bg:change', 'bg'), 'Background › Change color… opens');
      const open = await look(page, ik), d = open.drawer || {};
      ok(d.title === 'November color' && d.pressed === 'Cranberry' && d.swatches === 12 && !d.reset && open.W === w0 && open.H > h0 && Math.abs(open.grid.h - shut.grid.h) <= 2 && d.box.top >= open.grid.bottom && d.box.bottom <= open.H + 1,
        `the twelve colors open below the calendar, November’s pressed, and the window grows so every day keeps its size (${JSON.stringify(d)}; ${w0} × ${h0} → ${open.W} × ${open.H}; the grid ${Math.round(shut.grid.h)} → ${Math.round(open.grid.h)} px)`);
      await sw('Pine').click(); await page.waitForTimeout(300);
      const nov = await look(page, ik), c1 = await conf(page, ik);
      await frame(page, ik).locator('#dr-next').click(); await page.waitForTimeout(300);
      const dec = await look(page, ik);
      const want = DEF.slice(); want[10] = 'pine';
      ok(nov.bg !== open.bg && JSON.stringify(c1.colors) === JSON.stringify(want) && nov.drawer.reset === 'Use Cranberry' && dec.title === 'December 2026' && dec.drawer.title === 'December color' && dec.drawer.pressed === 'Pine' && dec.bg === nov.bg,
        `Pine changes November at once and only November, saved by its id; › goes on to December, Pine as always (${JSON.stringify(c1.colors)}; ${nov.drawer.reset}; ${dec.title}, ${dec.drawer.title})`);
      // Filling the board, the calendar makes room above the colors. Back again, every day has its size again.
      await fill(page, ik);
      const big = await look(page, ik);
      await fill(page, ik, false);
      const back = await look(page, ik);
      ok(!!big.drawer && big.drawer.box.top >= big.grid.bottom && big.drawer.box.bottom <= big.H + 1 && back.H === dec.H && Math.abs(back.grid.h - dec.grid.h) <= 2,
        `filling the board, the colors sit below the calendar, and back from it, the window and its days keep their size (${JSON.stringify(big.drawer && big.drawer.box)}; the grid ends at ${big.grid && Math.round(big.grid.bottom)}; ${dec.H} → ${back.H} tall, the grid ${Math.round(dec.grid.h)} → ${Math.round(back.grid.h)} px)`);
      // Year view: a tap on March, then Lime.
      await choose(page, ik, 'view:year');
      const y0 = await look(page, ik);
      await frame(page, ik).locator('.mo').nth(2).click(); await page.waitForTimeout(300);
      const y1 = await look(page, ik);
      await sw('Lime').click(); await page.waitForTimeout(300);
      const y2 = await look(page, ik), c2 = await conf(page, ik);
      want[2] = 'lime';
      ok(y1.drawer && y1.drawer.title === 'March color' && y2.tiles[2] !== y0.tiles[2] && y2.tiles.every((t, i) => i === 2 || t === y0.tiles[i]) && JSON.stringify(c2.colors) === JSON.stringify(want),
        `in Year view, a tap on March picks it, and Lime changes March’s tile only (${y1.drawer && y1.drawer.title}; ${JSON.stringify(c2.colors)})`);
      await choose(page, ik, 'view:month');
      await frame(page, ik).locator('#dr-done').click(); await page.waitForTimeout(500);
      const done = await look(page, ik), [w1, h1] = await inner(page, ik);
      ok(!done.drawer && w1 === w0 && h1 === h0, `Done closes them and gives the window its size back (${w1} × ${h1})`);
      // In Русский (the window starts again on November, now Pine): every word from its table.
      await K.setLanguage(page, ik, 'ru'); await choose(page, ik, 'bg:change', 'bg');
      const ru = await look(page, ik), left = await T.leftovers(page, ik);
      ok(!!ru.drawer && ru.drawer.title === 'Цвет ноября' && ru.drawer.pressed === 'Сосна' && !left.length, `in Русский: “${ru.drawer && ru.drawer.title}”, Сосна, and no English left (${left.join(' | ')})`);
      // In Українська, with November's own color to bring back: nothing cut off at the usual size or the smallest.
      await frame(page, ik).locator('#dr-done').click(); await page.waitForTimeout(500);
      await K.setLanguage(page, ik, 'uk');
      const cut = [];
      for (const [w, h] of [[420, 440], [220, 200]]) {
        await size(page, ik, w, h); await choose(page, ik, 'bg:change', 'bg'); await page.waitForTimeout(400);
        const out = await F(page, ik, () => [...document.querySelectorAll('#drawer button')].filter(b => { const r = b.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).map(b => `past the window: ${b.id || b.dataset.color}`));
        const x = await look(page, ik);
        cut.push(...[...out, ...await fit(page, ik), ...(x.drawer && x.drawer.reset ? [] : ['no Повернути'])].map(s => `${w} × ${h}: ${s}`));
        await frame(page, ik).locator('#dr-done').click(); await page.waitForTimeout(500);
      }
      ok(!cut.length, `in Українська, Change color… with its Повернути button: nothing cut off at 420 × 440 or at 220 × 200 (${cut.slice(0, 6).join(' | ')})`);
      await ctx.close();
    });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  // Clock in the corner
  ['Clock in the corner (Auto by default: only in full screen, ⛶ and the window’s own, kiosk; On, Off, the minute, time and date, dark, corners, never in the way, older values, LAB)', async (browser) => {
    const errors = [];
    // The clock as drawn: shown (not hidden or covered), its text without spaces between the time and AM/PM, where it is.
    const cornerClock = page => page.evaluate(() => {
      const c = document.querySelector('.corner-clock');
      if (!c || c.hidden) return { shown: false, on: document.body.classList.contains('clock-on') };
      const r = c.getBoundingClientRect(), cs = getComputedStyle(c), t = c.querySelector('.t');
      return { shown: cs.display !== 'none' && cs.visibility !== 'hidden', on: document.body.classList.contains('clock-on'), text: c.textContent.replace(/\s+(?=[AP]M)/g, '').replace(/\s+/g, ' ').trim(), side: c.classList.contains('right') ? 'right' : 'left',
        r: { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }, bg: cs.backgroundColor, color: cs.color, pe: cs.pointerEvents,
        fontPx: t ? t.getBoundingClientRect().height : 0 };
    });
    const setClock = async (page, mode) => { await page.keyboard.press('Escape'); await setCornerClock(page, mode); };   // (through Settings, as a teacher would)
    // Settings → Advanced → Clock in the corner: the group it's in, the rows above it, its choices and the lines under its name.
    const clockRow = page => page.evaluate(() => {
      const b = document.querySelector('#settings [data-act="clock"]'), r = b && b.closest('.row'), g = r && r.closest('.drawer');
      if (!r) return null;
      const rows = g ? [...g.children].filter(e => e.matches('.row') && e.querySelector('.lbl')).map(e => e.querySelector('.lbl').textContent) : [];
      return { group: g ? g.id : '(none)', above: rows.slice(0, rows.indexOf('Clock in the corner')).join(', ') || '(first)', label: r.querySelector('.lbl').textContent, name: r.querySelector('[role="radiogroup"]').getAttribute('aria-label'),
        choices: [...r.querySelectorAll('[data-act="clock"]')].map(x => x.textContent + (x.classList.contains('on') ? ' (chosen)' : '')).join(', '),
        hints: [...r.querySelectorAll('.hint')].map(h => h.textContent).filter(Boolean) };
    });
    const AUTO_HINT = 'Auto: only in full screen.';
    // The Fullscreen API, as ⛶ uses it, and done once its fullscreenchange has come (Chrome can resolve the promise first:
    // here, going full screen again just after leaving it, by about 0.4 s).
    const fsChange = (page, on) => page.evaluate(on => new Promise(res => {
      if (!!document.fullscreenElement === on) return res(true);
      const done = () => res(!!document.fullscreenElement === on);
      document.addEventListener('fullscreenchange', done, { once: true }); setTimeout(done, 3000);
      (on ? document.documentElement.requestFullscreen() : document.exitFullscreen()).catch(e => res(e.name));
    }), on);
    const fsOn = page => fsChange(page, true), fsOff = page => fsChange(page, false);

    // ---- A new device, in a tab: Auto, so no clock. Settings → Advanced → Clock in the corner: On, Off, Auto.
    let ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    let page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.clock.install({ time: new Date('2026-11-12T09:41:00') });
    await page.goto(BASE); await boardUp(page); await page.waitForTimeout(300);
    let c = await cornerClock(page);
    ok(await page.evaluate(() => window.__board21.state.settings.clock) === 'auto' && !c.shown && !c.on && !await page.evaluate(() => !!document.querySelector('.corner-clock:not([hidden])')),
      'Auto by default: in a tab (not full screen) there’s no clock, and toasts have the whole bottom');
    await openSettings(page, ['advanced']);
    let row = await clockRow(page);
    ok(row && row.group === 'grp-advanced' && row.above === 'Widget Picker, Screen shade' && row.label === 'Clock in the corner' && row.choices === 'On, Off, Auto (chosen)',
      `Settings → Advanced → “Clock in the corner”, after Widget Picker and Screen shade: ${row && `${row.group}, after ${row.above}: ${row.choices}`}`);
    ok(row && row.name === 'Clock in the corner', `a screen reader hears which setting its On, Off and Auto belong to (${row && row.name})`);
    ok(row && row.hints.join(' | ') === AUTO_HINT, `under it, what Auto does, and nothing about room while it isn’t meant to show (${row && row.hints.join(' | ')})`);
    await page.keyboard.press('Escape');

    // ---- ⛶ (21Board's own Fullscreen, the Fullscreen API): Auto shows it at once, and hides it on leaving (⛶ again, or
    // Escape, which the browser handles as exitFullscreen()).
    const fsLabel = () => page.evaluate(() => { const b = document.querySelector('#panel [data-ctl="fullscreen"]'); return `${b.title} / ${b.getAttribute('aria-label')}`; });
    const fsLabels = [await fsLabel()];
    await page.click('.picker-btn.left'); await page.click('.panel.open [data-ctl="fullscreen"]'); await page.waitForTimeout(400);
    c = await cornerClock(page);
    const full = await page.evaluate(() => !!document.fullscreenElement);
    fsLabels.push(await fsLabel());
    ok(full && c.shown && c.on && c.text === 'Thu, Nov 12 9:41AM', `⛶ Full screen: Auto shows the time and date at once (${full ? 'full screen' : 'not full screen'}: ${c.text || 'no clock'})`);
    await openSettings(page, ['advanced']);
    row = await clockRow(page);
    ok(row && row.hints.join(' | ') === AUTO_HINT, `Settings in full screen: the clock fits, so only what Auto does is said (${row && row.hints.join(' | ')})`);
    await page.keyboard.press('Escape');
    await page.click('.picker-btn.left'); await page.click('.panel.open [data-ctl="fullscreen"]'); await page.waitForTimeout(400);
    c = await cornerClock(page);
    ok(!await page.evaluate(() => !!document.fullscreenElement) && !c.shown && !c.on, `⛶ again (Exit full screen): hidden again (${c.shown ? c.text : 'no clock'})`);
    fsLabels.push(await fsLabel());
    ok(fsLabels.join(', ') === 'Full screen / Full screen, Exit full screen / Exit full screen, Full screen / Full screen', `⛶ says “Full screen”, and “Exit full screen” while 21Board is (${fsLabels.join(', ')})`);
    await page.keyboard.press('Escape');
    ok(await fsOn(page) === true && (await cornerClock(page)).shown, 'the Fullscreen API from anywhere (a key, a widget): shown');
    ok(await fsOff(page) === true && !(await cornerClock(page)).shown, 'Escape (exitFullscreen()): hidden');

    // ---- On: always, as "Time and date" was.
    await setClock(page, 'on'); c = await cornerClock(page);
    const btn = await page.evaluate(() => { const r = document.querySelector('.picker-btn.right').getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, height: r.height }; });
    ok(c.shown && c.on && c.text === 'Thu, Nov 12 9:41AM', `On: the time and date, in a tab too (${c.text})`);
    ok(c.side === 'right' && c.r.right <= btn.left && btn.left - c.r.right < 12 && Math.abs(c.r.height - btn.height) < 1 && Math.abs(c.r.bottom - btn.bottom) < 1,
      'beside the right-hand ▦ button on its inner side, as tall as it');
    ok(c.pe === 'none' && c.fontPx >= 24, `taps go through it, and it is big enough to read across the room (${c.fontPx.toFixed(1)} px)`);
    // Exactly on the minute.
    await page.clock.pauseAt(new Date('2026-11-12T09:41:58'));
    await page.clock.runFor(1900);
    const before = (await cornerClock(page)).text;
    await page.clock.runFor(200);
    const after = (await cornerClock(page)).text;
    ok(before === 'Thu, Nov 12 9:41AM' && after === 'Thu, Nov 12 9:42AM', `it changes exactly on the minute (9:41:59.9 ${before}, 9:42:00.1 ${after})`);
    await page.clock.resume();
    await openSettings(page, ['advanced']);
    row = await clockRow(page);
    ok(row && row.choices === 'On (chosen), Off, Auto' && row.hints.join(' | ') === AUTO_HINT, `Settings: ${row && row.choices}`);
    await page.click('#settings [data-act="clock"][data-val="off"]'); await page.waitForTimeout(300);
    c = await cornerClock(page);
    ok(!c.shown && !c.on, 'Off: no clock');
    ok(await fsOn(page) === true && !(await cornerClock(page)).shown && await fsOff(page) === true, 'Off: none in full screen either');
    await openSettings(page, ['advanced']);
    await page.click('#settings [data-act="clock"][data-val="on"]'); await page.waitForTimeout(300);
    ok((await cornerClock(page)).text === 'Thu, Nov 12 9:42AM', 'On: back again');
    // Drawn like the toolbar in both themes.
    const light = (await cornerClock(page)).bg;
    await page.click('#settings [data-act="theme"][data-val="dark"]'); await page.waitForTimeout(300);
    c = await cornerClock(page);
    ok(light === 'rgba(255, 255, 255, 0.95)' && c.bg === 'rgba(30, 30, 30, 0.95)' && c.color === 'rgb(249, 250, 251)', `drawn like the ▦ button, light and dark (${light} → ${c.bg})`);
    await page.click('#settings [data-act="theme"][data-val="light"]'); await page.waitForTimeout(200);
    // Settings → Advanced → Widget Picker: Both corners, Left or Right (Settings moves to that side, Advanced still open).
    await openSettings(page, ['advanced']);
    const side = async () => { const k = await cornerClock(page), b = await page.evaluate(s => { const r = document.querySelector('.picker-btn.' + s).getBoundingClientRect(); return { left: r.left, right: r.right }; }, k.side);
      return k.side + (k.side === 'left' ? (k.r.left >= b.right && k.r.left - b.right < 12 ? ' beside ▦' : ' away from ▦') : (k.r.right <= b.left && b.left - k.r.right < 12 ? ' beside ▦' : ' away from ▦')); };
    const corners = [];
    for (const v of ['left', 'right', 'both']) { await page.click(`#settings [data-act="corners"][data-val="${v}"]`); await page.waitForTimeout(400); corners.push(`${v}: ${await side()}`); }
    ok(corners.join('; ') === 'left: left beside ▦; right: right beside ▦; both: right beside ▦', `it follows Settings → Advanced → Widget Picker (${corners.join('; ')})`);
    // Pages: on every page.
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__board21.pages.add && window.__board21.pages.add());
    await page.waitForTimeout(800);
    ok((await cornerClock(page)).shown, 'and on every page');
    await ctx.close();

    // The device's time zone changes while 21Board is open (a Chromebook setting its zone after start-up, IT's policy,
    // an iPad that travelled): the clock follows it from the next minute on, like the rest of 21Board.
    ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    const zone = await ctx.newCDPSession(page);
    await zone.send('Emulation.setTimezoneOverride', { timezoneId: 'America/Chicago' });
    await page.clock.install({ time: new Date('2026-11-12T15:41:30Z') });   // 9:41 AM in Chicago
    await page.goto(BASE); await boardUp(page); await setClock(page, 'on'); await page.waitForTimeout(300);
    const chicago = (await cornerClock(page)).text;
    await zone.send('Emulation.setTimezoneOverride', { timezoneId: '' });   // (one override at a time)
    await zone.send('Emulation.setTimezoneOverride', { timezoneId: 'America/New_York' });
    await page.clock.runFor(31000); await page.waitForTimeout(200);
    const newYork = (await cornerClock(page)).text;
    ok(chicago === 'Thu, Nov 12 9:41AM' && newYork === 'Thu, Nov 12 10:42AM', `a new time zone shows from the next minute (Chicago ${chicago}, then New York ${newYork})`);
    await ctx.close();

    // Never in the way (On). (At 9:41: what fits depends on the time's width, and "12:59 PM" is wider than "9:41 AM".)
    ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    page = await ctx.newPage(); page.on('pageerror', e => { if (!/boom from the widget/.test(e.message)) errors.push(e.message); });   // (the dev window's test widget throws on purpose)
    await page.clock.install({ time: new Date('2026-11-12T09:41:00') });
    await page.goto(BASE); await boardUp(page); await setClock(page, 'on'); await page.waitForTimeout(300);
    const clear = () => page.evaluate(() => {
      const c = document.querySelector('.corner-clock');
      if (!c || c.hidden || getComputedStyle(c).visibility === 'hidden') return { shown: false };
      const r = c.getBoundingClientRect(), hit = b => r.left < b.right && b.left < r.right && r.top < b.bottom && b.top < r.bottom;
      const names = { 'picker-btn': '▦', 'save-note': 'Not saved', 'folder-note': 'the folder note', toast: 'a toast', 'shape-hint': 'the shape tip' };
      const over = [...document.querySelectorAll('.picker-btn, .save-note, .folder-note, #toasts .toast, #shape-hint')].filter(e => !e.hidden && e.getBoundingClientRect().width && hit(e.getBoundingClientRect()))
        .map(e => names[e.id] || names[[...e.classList].find(k => names[k])]);
      return { shown: true, inside: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, over, text: c.textContent.replace(/\s+(?=[AP]M)/g, '').replace(/\s+/g, ' ').trim() };
    });
    // Everything that can sit in the bottom corners and the bottom middle at once: both notes and a long toast.
    const crowd = () => page.evaluate(() => {
      document.querySelectorAll('.save-note, .folder-note').forEach(b => { b.hidden = false; b.innerHTML = '<span class="status-dot warn"></span>' + (b.classList.contains('save-note') ? 'Not saved' : 'Reconnect folder'); b.style.bottom = b.classList.contains('folder-note') ? 'calc(132px + env(safe-area-inset-bottom))' : ''; });
      document.querySelectorAll('#toasts .toast').forEach(t => t.remove());
      const t = document.createElement('div'); t.className = 'toast';
      t.innerHTML = '<span>21Board can’t close itself. Your board is saved. To leave, restart the device or ask your school’s IT.</span><button>Undo</button>';
      document.getElementById('toasts').appendChild(t);
    });
    const report = [];
    for (const [w, h, size] of [[1366, 768, 0.8], [1024, 768, 0.8], [1920, 1080, 0.8], [768, 1024, 0.8], [683, 768, 0.8], [480, 800, 0.8], [1366, 768, 2], [1920, 1080, 2]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(size => { document.querySelectorAll('#toasts .toast').forEach(t => t.remove()); window.__board21.setBoardScale(size); }, size);
      await page.waitForTimeout(350);
      await crowd(); await page.waitForTimeout(100);
      const r = await clear();
      report.push(`${w}×${h} ${size * 100}%: ${r.shown ? (r.over.length ? 'over ' + r.over.join(', ') : r.inside ? 'clear' : 'off screen') : 'hidden'}`);
      ok(!r.shown || (r.inside && !r.over.length), report[report.length - 1] + (r.shown ? ` (“${r.text}”)` : ''));
    }
    ok(/^768×1024 80%: clear/.test(report[3]) && /^480×800 80%: hidden/.test(report[5]), 'it shows on an upright iPad, and hides in a window too narrow for it');
    await page.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove()));
    // Settings says what doesn't fit right now: only the time, or none of it.
    await page.setViewportSize({ width: 1366, height: 768 }); await page.evaluate(() => window.__board21.setBoardScale(2)); await page.waitForTimeout(300);
    await openSettings(page, ['advanced']);
    const fit = await page.locator('#set-clock-fit').textContent(), only = (await cornerClock(page)).text;
    ok(fit === 'Only the time fits in this window.' && /^\d{1,2}:\d\d[AP]M$/.test(only), `at 200% on 1366×768, On shows the time only (${only}), and Settings says so (${fit})`);
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 480, height: 800 }); await page.evaluate(() => window.__board21.setBoardScale(0.8)); await page.waitForTimeout(300);
    await openSettings(page, ['advanced']);
    const none = await page.locator('#set-clock-fit').textContent();
    ok(none === 'Not enough room in this window.' && !(await cornerClock(page)).shown, `in a window too narrow for it, Settings says so (${none})`);
    await page.keyboard.press('Escape');
    // The shape tip never sits under it.
    for (const [w, h, sc] of [[1100, 400, 1.5], [1600, 600, 2], [600, 800, 2], [800, 720, 1.5], [1000, 900, 2], [1000, 820, 0.8]]) {
      await page.setViewportSize({ width: w, height: h }); await page.evaluate(sc => window.__board21.setBoardScale(sc), sc); await page.waitForTimeout(300);
      const r = await clear(), tip = await page.evaluate(() => !document.getElementById('shape-hint').hidden);
      ok(!r.shown || (r.inside && !r.over.length), `${w}×${h} at ${sc * 100}%${tip ? ' with the shape tip' : ''}: the clock is ${r.shown ? (r.over.length ? 'over ' + r.over.join(', ') : 'clear of everything') : 'left out'}`);
    }
    // The Widget Picker: the clock hides while its corner's Picker is open, and stays while the other corner's is.
    await page.setViewportSize({ width: 1366, height: 768 }); await page.evaluate(() => window.__board21.setBoardScale(0.8)); await page.waitForTimeout(300);
    await page.click('.picker-btn.right'); await page.waitForTimeout(400);
    const underPanel = (await clear()).shown;
    await page.click('.picker-btn.right'); await page.waitForTimeout(300);
    const back = (await clear()).shown;
    await page.click('.picker-btn.left'); await page.waitForTimeout(400);
    const otherSide = (await clear()).shown;
    await page.click('.picker-btn.left'); await page.waitForTimeout(300);
    ok(!underPanel && back && otherSide, `hidden while the right-hand Widget Picker is open, back when it closes, and shown while the left one is open (${underPanel}, ${back}, ${otherSide})`);
    // (Where the clock has room, the other corner's Picker doesn't reach it today. Should it ever, the clock hides:
    // here the Picker is made wider than any screen it fits on would give it.)
    await page.evaluate(() => { document.getElementById('panel').style.minWidth = 'calc(100vw / var(--ui) - 200px)'; });
    await page.click('.picker-btn.left'); await page.waitForTimeout(600);
    const reach = await page.evaluate(() => { const c = document.querySelector('.corner-clock'), r = c.getBoundingClientRect(), p = document.getElementById('panel').getBoundingClientRect(); return { over: p.right > r.left, hidden: getComputedStyle(c).visibility === 'hidden' }; });
    await page.click('.picker-btn.left'); await page.waitForTimeout(300);
    await page.evaluate(() => { document.getElementById('panel').style.minWidth = ''; });
    ok(reach.over && reach.hidden && (await clear()).shown, 'a Widget Picker in the other corner that reaches it hides it too, until it closes');
    // A window under it can still be moved: taps go through the clock.
    await page.setViewportSize({ width: 1366, height: 768 }); await page.waitForTimeout(200);
    await freeBoard(page);
    await page.evaluate(() => window.__board21.openWidget('clock')); await page.waitForTimeout(1200);
    await page.evaluate(() => window.__board21.setRect('clock:1', { x: 960, y: 420, w: 380, h: 330 })); await page.waitForTimeout(400);
    const k = (await cornerClock(page)).r, cx = k.left + k.width / 2, cy = k.top + k.height / 2;
    const under = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && !!e.closest('.win[data-ikey="clock:1"]'); }, [cx, cy]);
    const w0 = await page.evaluate(() => Object.assign({}, window.__board21.state.wins.get('clock:1').disp));
    await page.mouse.move(cx, cy); await page.mouse.down();
    for (let i = 1; i <= 10; i++) { await page.mouse.move(cx - 30 * i, cy - 25 * i); await page.waitForTimeout(16); }
    await page.mouse.up(); await page.waitForTimeout(400);
    const w1 = await page.evaluate(() => Object.assign({}, window.__board21.state.wins.get('clock:1').disp));
    ok(under && w1.x < w0.x - 200 && w1.y < w0.y - 150, `a window under the clock gets the tap, and drags from there (moved ${Math.round(w1.x - w0.x)}, ${Math.round(w1.y - w0.y)})`);
    // Kiosk mode is always full screen (it has no ⛶): Auto shows the clock there.
    await setClock(page, 'auto');
    ok(!(await cornerClock(page)).shown, 'back to Auto: none in this tab');
    await page.goto(BASE + '?kiosk=yes'); await boardUp(page); await page.waitForTimeout(300);
    ok(await page.evaluate(() => window.__board21.state.settings.clock) === 'auto' && (await cornerClock(page)).shown, 'kiosk mode (always full screen): Auto shows the clock');
    await ctx.close();

    // ---- A window that fills the board is told how far ▦ and the clock reach into its bottom corners (`corners` in Board21's
    // window info, in its CSS px), so it can keep its own buttons clear of them; it follows the clock coming and going,
    // with Auto as full screen comes and goes. A window that doesn't fill it isn't told. Toasts keep clear of the clock
    // only while it shows (body.clock-on, --clock-room).
    ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    await page.evaluate(() => window.__board21.openWidget('notes'));
    const noteWin = page.frameLocator('.win[data-ikey="notes:1"] iframe');
    await noteWin.locator('body').waitFor(); await page.waitForTimeout(500);
    const told = () => noteWin.locator('html').evaluate(() => (Board21.context && Board21.context.window && Board21.context.window.corners) || null);
    const measured = () => page.evaluate(() => {   // on the board, in the window's CSS px
      const s = window.__board21.zoom.s, r = e => e.getBoundingClientRect(), clock = document.querySelector('.corner-clock:not([hidden])');
      const L = r(document.querySelector('.picker-btn.left')), R = r(document.querySelector('.picker-btn.right')), C = clock ? r(clock) : null;
      return { left: Math.ceil(L.right / s), right: Math.ceil((innerWidth - Math.min(R.left, C ? C.left : Infinity)) / s), height: Math.ceil((innerHeight - Math.min(L.top, R.top, C ? C.top : Infinity)) / s) };
    });
    const sameReach = (a, b) => !!a && !!b && ['left', 'right', 'height'].every(k => Math.abs(a[k] - b[k]) <= 1);
    const onlyButtons = async () => { const t = await told(); return sameReach(t, await measured()) && Math.abs(t.right - t.left) <= 1; };
    let withClock = null;
    const andClock = async () => { const t = await told(); if (!sameReach(t, await measured()) || t.right < t.left + 100) return false; withClock = t; return true; };
    // (A toast keeps clear of the clock by --clock-room; without it, only of the screen's edges.)
    const toastRoom = () => page.evaluate(() => { const t = document.getElementById('toasts'); return document.body.classList.contains('clock-on') ? getComputedStyle(t).maxWidth : 'no clock-on'; });
    ok(await told() === null, 'a window that doesn’t fill the board isn’t told about the corners');
    await page.evaluate(() => window.__board21.setMaximized('notes:1', true));
    ok(await eventually(onlyButtons) && await toastRoom() === 'no clock-on', `filling the board in a tab (Auto, no clock), it is told how far ▦ reaches in (${JSON.stringify(await told())})`);
    ok(await fsOn(page) === true && await eventually(andClock) && /px$/.test(await toastRoom()), `full screen (Auto): the clock comes, and the window is told it reaches in further (${JSON.stringify(withClock)}); toasts keep clear of it (max-width ${await toastRoom()})`);
    ok(await fsOff(page) === true && await eventually(onlyButtons) && await toastRoom() === 'no clock-on', `leaving full screen: the clock goes, and the window is told only ▦ again (${JSON.stringify(await told())}); toasts have the whole bottom again`);
    await setClock(page, 'on');
    ok(await eventually(andClock), `On: as far as the clock (${JSON.stringify(await told())})`);
    await setClock(page, 'off');
    ok(await eventually(async () => { const t = await told(); return await onlyButtons() && t.right < withClock.right - 100; }), `Off: only as far as ▦ (${JSON.stringify(await told())})`);
    await setClock(page, 'on');
    await page.setViewportSize({ width: 1366, height: 768 }); await page.evaluate(() => window.__board21.setBoardScale(1.5));
    ok(await eventually(async () => sameReach(await told(), await measured())), `and again when the screen or the board’s Size changes (${JSON.stringify(await told())} at 150% on 1366×768)`);
    await page.evaluate(() => window.__board21.setMaximized('notes:1', false));
    ok(await eventually(async () => await told() === null), 'and not once it no longer fills the board');
    await ctx.close();

    // ---- The browser's or app's window in full screen without the Fullscreen API: Chrome 153 says so with
    // (display-mode: fullscreen) (F11, the Chromebook's full screen key, an app opened full screen), Chrome 155 with
    // (display-state: fullscreen) too. Stubbed (CDP can't emulate either): window.__screen({ mode, state }) changes what
    // they say, with their change events; __screen(…, true) quietly, with none, so a resize is all the board gets.
    const SCREEN = cfg => {
      const st = Object.assign({ mode: 'browser', state: 'normal' }, cfg), lists = {}, mm = window.matchMedia.bind(window);
      const val = (k, v) => st[k] === v;
      window.matchMedia = q => {
        const m = /^\s*\(\s*display-(mode|state)\s*:\s*([a-z-]+)\s*\)\s*$/.exec(String(q));
        if (!m) return mm(q);
        if (lists[q]) return lists[q];
        const l = lists[q] = new EventTarget(), k = m[1], v = m[2];
        let was = val(k, v);
        Object.defineProperty(l, 'matches', { get: () => val(k, v) });
        l.media = q; l.onchange = null;
        l.addListener = f => l.addEventListener('change', f); l.removeListener = f => l.removeEventListener('change', f);
        l.check = () => { const now = val(k, v); if (now === was) return; was = now; const e = new Event('change'); e.matches = now; e.media = q; l.dispatchEvent(e); if (l.onchange) l.onchange(e); };
        return l;
      };
      window.__screen = (o, quiet) => { Object.assign(st, o); if (!quiet) Object.values(lists).forEach(l => l.check()); };
    };
    ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(SCREEN, {});
    page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    await page.evaluate(() => window.__board21.openWidget('notes'));
    const noteWin2 = page.frameLocator('.win[data-ikey="notes:1"] iframe');
    await noteWin2.locator('body').waitFor(); await page.waitForTimeout(500);
    const told2 = () => noteWin2.locator('html').evaluate(() => (Board21.context && Board21.context.window && Board21.context.window.corners) || null).catch(() => null);
    await page.evaluate(() => window.__board21.setMaximized('notes:1', true)); await page.waitForTimeout(400);
    const flips = [];
    // What the board shows after the window says it's in that state: the clock or not, clock-on, and how far the
    // maximized window is told the right-hand corner reaches (once it has been told what the board shows).
    const as = async (label, o, quiet) => {
      await page.evaluate(([o, quiet]) => window.__screen(o, quiet), [o, !!quiet]); await page.waitForTimeout(300);
      await eventually(async () => sameReach(await told2(), await measured()), 3000);
      const k = await cornerClock(page), t = await told2();
      flips.push(`${label}: ${k.shown ? 'clock' : 'none'}${k.on ? ' (clock-on)' : ''}, told right ${t ? t.right : '?'}`);
      return { shown: !!k.shown && k.on, right: t ? t.right : null };
    };
    const tab = await as('a tab', { mode: 'browser', state: 'normal' });
    const f11 = await as('F11 (display-mode: fullscreen)', { mode: 'fullscreen' });
    const tabAgain = await as('F11 again (display-mode: browser)', { mode: 'browser' });
    const ds = await as('display-state: fullscreen', { state: 'fullscreen' });
    const dsOff = await as('display-state: normal', { state: 'normal' });
    const maxed = await as('a maximized tab (display-state: maximized)', { state: 'maximized' });
    const appMax = await as('an installed app’s window, maximized', { mode: 'standalone', state: 'maximized' });
    const appFilled = await as('an installed app’s window filling the screen (normal)', { mode: 'standalone', state: 'normal' });
    const screenSized = await page.evaluate(() => innerWidth === screen.width && innerHeight === screen.height);
    const appFull = await as('an app opened full screen (Android)', { mode: 'fullscreen', state: 'fullscreen' });
    const appBack = await as('and back to its window', { mode: 'standalone', state: 'normal' });
    ok(!tab.shown && f11.shown && !tabAgain.shown && f11.right > tab.right + 100 && tabAgain.right === tab.right, `Auto: F11 or the full screen key (display-mode: fullscreen) shows it, leaving hides it, and a window filling the board is told (${flips.slice(0, 3).join('; ')})`);
    ok(ds.shown && !dsOff.shown && ds.right === f11.right && dsOff.right === tab.right, `Chrome 155’s (display-state: fullscreen) alone shows it too (${flips.slice(3, 5).join('; ')})`);
    ok(!maxed.shown && !appMax.shown && !appFilled.shown && screenSized, `not in a maximized tab, nor an installed app’s window, maximized or filling the screen, though it is as big as the screen (an iPad Home Screen app) (${flips.slice(5, 8).join('; ')})`);
    ok(appFull.shown && !appBack.shown, `an app opened full screen shows it (${flips.slice(8).join('; ')})`);
    // A browser that says nothing (no change events): the window's resize is enough. The window that fills the board gets
    // one message for it, with its new size, zoom and corners together (not first the corners at its old size and zoom).
    await page.setViewportSize({ width: 1366, height: 681 }); await page.waitForTimeout(400);   // (a tab on a 1366×768 Chromebook)
    await as('quietly full screen', { mode: 'fullscreen' }, true);
    const quiet = await cornerClock(page);
    const said = i => `${i.width}×${i.height} zoom ${i.zoom} corners ${i.corners ? [i.corners.left, i.corners.right, i.corners.height].join('/') : '-'}`;
    await noteWin2.locator('html').evaluate(() => { window.__got = []; Board21.on('resize', i => window.__got.push(i)); });
    const got = async () => (await noteWin2.locator('html').evaluate(() => window.__got.splice(0))).map(said).join(' then ') + ' (now ' + said(await page.evaluate(() => window.__board21.state.wins.get('notes:1').info())) + ')';
    await page.setViewportSize({ width: 1366, height: 768 }); await page.waitForTimeout(400);
    const resized = await cornerClock(page), gotIn = await got();
    await page.evaluate(() => window.__screen({ mode: 'browser' }, true)); await page.setViewportSize({ width: 1366, height: 681 }); await page.waitForTimeout(400);
    const resizedBack = await cornerClock(page), gotOut = await got();
    ok(!quiet.shown && resized.shown && !resizedBack.shown, `with no change event, the resize that comes with full screen shows it, and the one leaving it hides it (${[quiet, resized, resizedBack].map(k => k.shown ? 'clock' : 'none').join(', ')})`);
    const one = s => { const [msgs, now] = s.split(' (now '); return msgs === now.slice(0, -1); };
    ok(one(gotIn) && one(gotOut), `the window filling the board gets one message each time, its size, zoom and corners together (in: ${gotIn}; out: ${gotOut})`);
    await page.setViewportSize({ width: 1366, height: 768 }); await page.waitForTimeout(400);
    // On and Off don't care.
    await setClock(page, 'on'); const onTab = (await cornerClock(page)).shown;
    await setClock(page, 'off'); const offFull = (await as('Off, full screen', { mode: 'fullscreen' })).shown;
    await setClock(page, 'auto'); const autoFull = (await cornerClock(page)).shown;
    ok(onTab && !offFull && autoFull, `On shows it in a tab, Off never, and back to Auto in full screen it shows at once (${onTab}, ${offFull}, ${autoFull})`);
    await ctx.close();
    // Opened already full screen (an app that opens full screen, a window left in full screen): there at once. The widget
    // dev window (LAB), the same: never.
    ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(SCREEN, { mode: 'fullscreen', state: 'fullscreen' });
    page = await ctx.newPage(); page.on('pageerror', e => { if (!/boom from the widget/.test(e.message)) errors.push(e.message); });
    await page.goto(BASE); await boardUp(page); await page.waitForTimeout(300);
    ok((await cornerClock(page)).shown, 'opened already full screen: Auto shows it from the start');
    await page.goto(BASE + '__dev/widget.html'); await page.waitForTimeout(3000);
    const board = page.frames().find(f => f.parentFrame() === page.mainFrame());
    const lab = board && await board.evaluate(() => ({ up: !!window.__board21, full: matchMedia('(display-mode: fullscreen)').matches, clock: !!document.querySelector('.corner-clock:not([hidden])'),
      on: document.body.classList.contains('clock-on'), row: !!document.querySelector('#settings [data-act="clock"]') }));
    ok(!!lab && lab.up && lab.full && !lab.clock && !lab.on && !lab.row, `the widget dev window has no clock, though its window says full screen (${JSON.stringify(lab)})`);
    await ctx.close();

    // ---- Older and unknown values. Before this release the choices were Off, Time and Time and date (the default, which
    // most devices saved without anyone choosing it): "Time and date" reads as Auto, "Time" (someone chose a clock) as On,
    // and a value this release doesn't know (another release's, or a damaged record) as the default, Auto. On the board
    // and in Settings alike; nothing is rewritten.
    ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const putSettings = patch => page.evaluate(patch => new Promise(res => { const o = indexedDB.open('21Board'); o.onsuccess = () => { const t = o.result.transaction('records', 'readwrite'), st = t.objectStore('records'), g = st.get('settings');
      g.onsuccess = () => st.put({ key: 'settings', type: 'settings', rev: Date.now() + 1e6, updatedAt: Date.now(), by: 'test', value: Object.assign({}, g.result && g.result.value, patch) }); t.oncomplete = () => { o.result.close(); res(); }; }; }), patch);
    const agree = [];
    for (const v of ['date', 'time', 'off', 'analog', 7, null, 'constructor']) {
      await putSettings({ clock: v }); await page.reload(); await boardUp(page); await page.waitForTimeout(300);
      const inTab = (await cornerClock(page)).shown ? 'clock' : 'none';
      await fsOn(page); await page.waitForTimeout(200);
      const inFull = (await cornerClock(page)).shown ? 'clock' : 'none';
      await fsOff(page);
      await openSettings(page, ['advanced']);
      agree.push(`${JSON.stringify(v)}: ${inTab} / ${inFull} / ${await page.evaluate(() => (document.querySelector('#settings [data-act="clock"].on') || {}).textContent)} / kept ${JSON.stringify(await page.evaluate(() => window.__board21.state.settings.clock))}`);
      await page.keyboard.press('Escape');
    }
    ok(agree.join('; ') === '"date": none / clock / Auto / kept "date"; "time": clock / clock / On / kept "time"; "off": none / none / Off / kept "off"; "analog": none / clock / Auto / kept "analog"; 7: none / clock / Auto / kept 7; null: none / clock / Auto / kept null; "constructor": none / clock / Auto / kept "constructor"',
      `“Time and date” reads as Auto, “Time” as On, Off stays Off, anything else as Auto: the board (in a tab / in full screen) and Settings agree (${agree.join('; ')})`);
    await ctx.close();

    // The board's font arriving late (here each font file takes 0.7 s): the clock measures itself again once Inter is in,
    // so the room it says it takes (--clock-room, which toasts keep clear of) is how far it really reaches.
    ctx = await browser.newContext({ viewport: { width: 1100, height: 700 } });
    await ctx.route(/\.woff2$/, async r => { await new Promise(res => setTimeout(res, 700)); await r.continue(); });
    // The room the clock says it takes, and how far in from its edge it really reaches (with its gap); and the Inter
    // face's status when the clock first shows its time.
    await ctx.addInitScript(() => {
      window.__clockRoom = () => { const c = document.querySelector('.corner-clock');
        return { room: parseFloat(document.body.style.getPropertyValue('--clock-room')), real: !c || c.hidden ? 0 : Math.ceil((innerWidth - c.getBoundingClientRect().left) / window.__board21.zoom.ui + 8) }; };
      window.__firstDraw = null;
      new MutationObserver(() => {
        const c = document.querySelector('.corner-clock');
        if (!window.__firstDraw && c && !c.hidden && c.textContent.trim()) window.__firstDraw = Array.from(document.fonts).filter(f => f.family.replace(/"/g, '') === 'Inter').map(f => f.status).join() || 'no Inter face';
      }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
    });
    page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.clock.install({ time: new Date('2026-11-12T09:41:05') });   // (no new minute meanwhile: it measures again too)
    await page.goto(BASE); await boardUp(page);
    await putSettings({ clock: 'on' }); await page.reload(); await boardUp(page, { fonts: false });
    const loadedNow = () => page.evaluate(() => Array.from(document.fonts).some(f => f.family.replace(/"/g, '') === 'Inter' && f.status === 'loaded'));
    await eventually(loadedNow); await page.waitForTimeout(300);
    const first = await page.evaluate(() => window.__firstDraw), m = await page.evaluate(() => window.__clockRoom());
    ok(first === 'loading' && await loadedNow() && m.room === m.real && m.room > 0,
      `the clock first draws while Inter is still loading (${first}), and once it has loaded, --clock-room is how far the clock really reaches (${m.room}/${m.real})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  // The clock in Chrome's real windows, which the suite above stubs: Chrome 153 under Xvfb (no window manager: a window
  // can't be maximized there) and in Chrome's own headless mode with the windowing DevTrial flag (it maximizes, and has
  // display-state). A tab and an installed 21Board (installed and launched with CDP's PWA domain, as "Opens maximized" does).
  // F11 is Chrome's window in its own full screen: CDP's Browser.setWindowBounds with windowState 'fullscreen'.
  ['Clock in the corner: real Chrome windows (Auto: a tab and an installed app’s window, normal, maximized, Chrome’s own full screen as F11 gives it, the Fullscreen API; On in the app’s window)', async () => {
    const os = require('os'), { spawn } = require('child_process');
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const errors = [];
    // What the page sees and shows, read without a user gesture (page.evaluate passes one).
    const run = async (ctx, p, expression, gesture) => { const s = await ctx.newCDPSession(p); const r = await s.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: !!gesture }); await s.detach(); return r.exceptionDetails ? 'threw' : r.result.value; };
    const look = (ctx, p) => run(ctx, p, `(() => {
      const mm = q => matchMedia(q).matches, c = document.querySelector('.corner-clock'), b = document.querySelector('.picker-btn.right');
      const shown = !!c && !c.hidden && getComputedStyle(c).visibility !== 'hidden', r = shown ? c.getBoundingClientRect() : null, br = b && b.getBoundingClientRect();
      return { mode: ['browser', 'standalone', 'fullscreen'].find(m => mm('(display-mode: ' + m + ')')) || '', state: ['normal', 'maximized', 'fullscreen'].find(m => mm('(display-state: ' + m + ')')) || '-',
        fs: !!document.fullscreenElement, clock: shown, on: document.body.classList.contains('clock-on'), iw: innerWidth, ih: innerHeight,
        beside: !!r && !!br && r.right <= br.left && br.left - r.right < 12 && Math.abs(r.bottom - br.bottom) < 1 && br.right <= innerWidth && br.right >= innerWidth - 30 && br.bottom >= innerHeight - 30,
        up: !!(window.__board21 && window.__board21.store.loaded && !document.getElementById('startup')) };
    })()`);
    const up = async (ctx, p) => { for (let i = 0; i < 100; i++) { if ((await look(ctx, p).catch(() => ({}))).up) return; await sleep(100); } };
    const said = v => `${v.mode}${v.state !== '-' ? ', display-state ' + v.state : ''}${v.fs ? ', fullscreenElement' : ''}: ${v.clock ? 'clock' : 'none'}`;
    // What the page sees once the board has had its chance to follow a window change. The page reads the new display-mode
    // at once, but hears of it (resize, the display-mode change, fullscreenchange) only as it next draws, and the board
    // follows then. Chrome on a slow machine can take over a second to draw after the first full screen (GitHub saw
    // "fullscreen: none"). So, in the page: until it sees the change Chrome was asked for, then two frames, 10 s at most
    // for each. Then a look.
    const SEEN = { fullscreen: v => v.mode === 'fullscreen', maximized: v => v.state === 'maximized', normal: v => v.mode !== 'fullscreen' && (v.state === '-' || v.state === 'normal') };
    const settle = async (ctx, p, seen) => {
      await run(ctx, p, `new Promise(done => {
        const mm = q => matchMedia(q).matches, end = Date.now() + 10000;
        const now = () => ({ mode: ['browser', 'standalone', 'fullscreen'].find(m => mm('(display-mode: ' + m + ')')) || '', state: ['normal', 'maximized', 'fullscreen'].find(m => mm('(display-state: ' + m + ')')) || '-', fs: !!document.fullscreenElement });
        const frames = () => { const t = setTimeout(done, 10000); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); done(); })); };
        (function wait() { if ((${seen})(now())) frames(); else if (Date.now() > end) done(); else setTimeout(wait, 20); })();
      })`).catch(() => {});
      return look(ctx, p);
    };
    // (As in "Opens maximized: a real app window": a profile of its own, started by Playwright, the only kind given the PWA domain.)
    const start = async ({ display, headless }) => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b21-clock-'));
      const args = headless ? ['--enable-features=DesktopPWAsAdditionalWindowingControls', '--screen-info={1366x768}'] : [];
      let ctx;
      try {
        ctx = await chromium.launchPersistentContext(dir, { headless: !!headless, channel: headless ? 'chromium' : undefined, viewport: null, args, env: Object.assign({}, process.env, display ? { DISPLAY: display } : {}) });
      } catch (e) { skip(`Chrome${headless ? '’s headless mode (the full Chromium, npx playwright install chromium)' : ' (headful)'} didn’t start here: ${String(e.message).split('\n')[0]}`); return null; }
      const close = async () => { await ctx.close().catch(() => {}); fs.rmSync(dir, { recursive: true, force: true }); };
      ctx.on('page', p => p.on('pageerror', e => errors.push(e.message)));
      const bs = await ctx.browser().newBrowserCDPSession();
      const tab = ctx.pages()[0] || await ctx.newPage();
      tab.on('pageerror', e => errors.push(e.message));
      await tab.goto(BASE); await boardUp(tab); await sleep(500);
      const B = { ctx, bs, tab, close };
      const target = async p => (await (await ctx.newCDPSession(p)).send('Target.getTargetInfo')).targetInfo.targetId;
      // The window's state, as Chrome is asked to make it (as the teacher, F11 or the maximize button would), then what the page sees.
      B.state = async (p, windowState) => {
        const { windowId } = await bs.send('Browser.getWindowForTarget', { targetId: await target(p) });
        await bs.send('Browser.setWindowBounds', { windowId, bounds: { windowState } });
        return settle(ctx, p, SEEN[windowState]);
      };
      B.api = async (p, on) => { await run(ctx, p, on ? 'document.documentElement.requestFullscreen().then(() => 1, () => 0)' : 'document.exitFullscreen().then(() => 1, () => 0)', on); return settle(ctx, p, on ? v => v.fs : v => !v.fs); };
      B.app = async () => {
        try {
          await bs.send('PWA.install', { manifestId: BASE, installUrlOrBundleUrl: BASE });
          await bs.send('PWA.changeAppUserSettings', { manifestId: BASE, displayMode: 'standalone' });
        } catch (e) { skip(`CDP’s PWA domain isn’t available here (${e.message})`); return undefined; }   // (null: installed, but no window came)
        const before = ctx.pages();
        await bs.send('PWA.launch', { manifestId: BASE });
        for (let i = 0; i < 100 && !ctx.pages().some(p => !before.includes(p)); i++) await sleep(100);
        const app = ctx.pages().find(p => !before.includes(p));
        if (app) { await app.waitForLoadState('load'); await up(ctx, app); await sleep(1500); }   // (the window fills the screen at launch: time to get there)
        return app || null;
      };
      return B;
    };

    let X = null, display = null;
    const onPath = name => (process.env.PATH || '').split(path.delimiter).some(d => d && fs.existsSync(path.join(d, name)));
    if (!onPath('Xvfb')) skip('no Xvfb (the xvfb package, with xvfb-run) on this machine: no headful Chrome. The suite above covers the behaviour, stubbed.');
    else {
      X = spawn('Xvfb', ['-displayfd', '3', '-screen', '0', '1366x768x24', '-nolisten', 'tcp'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'] });
      display = await new Promise(res => { let s = ''; X.stdio[3].on('data', d => { s += d; if (/\n/.test(s)) res(':' + s.trim()); }); X.on('exit', () => res(null)); setTimeout(() => res(null), 10000); });
      if (!display) skip('Xvfb didn’t start');
    }
    try {
      // ---- Headful, under Xvfb.
      const B = display && await start({ display });
      if (B) {
        const t = [await look(B.ctx, B.tab)];
        t.push(await B.state(B.tab, 'fullscreen'), await B.state(B.tab, 'normal'), await B.api(B.tab, true), await B.api(B.tab, false));
        ok(!t[0].clock && t[1].clock && t[1].on && !t[2].clock && !t[2].on && t[3].clock && !t[4].clock,
          `a tab: none; Chrome’s own full screen (F11) shows it; back to normal, none; the Fullscreen API (⛶) shows it; leaving it, none (${t.map(said).join('; ')})`);
        const app = await B.app();
        if (app !== undefined) ok(!!app, 'PWA.launch opens 21Board in an app window of its own');
        if (app) {
          const a = [await look(B.ctx, app)];
          a.push(await B.state(app, 'fullscreen'), await B.state(app, 'normal'), await B.api(app, true), await B.api(app, false));
          ok(a[0].mode === 'standalone' && !a[0].clock && a[1].clock && !a[2].clock && a[3].clock && !a[4].clock,
            `an installed app’s window (filling the screen at launch): none; in Chrome’s full screen, the clock; back in its window, none; the Fullscreen API, the clock; left, none (${a.map(said).join('; ')})`);
          // On, chosen in the tab beside it (the same device): the app's window follows, the clock beside ▦ in its corner.
          await setCornerClock(B.tab, 'on');
          let v = null;
          ok(await eventually(async () => (v = await look(B.ctx, app)).clock && v.beside), `On (chosen in the tab): the app’s window shows it at once, beside ▦ in the window’s corner (${v && said(v)})`);
        }
        await B.close();
      }
    } finally {
      if (X) X.kill();
    }

    // ---- Chrome's headless mode with the flag: windows maximize, and display-state says so.
    const H = await start({ headless: true });
    if (H) {
      const t = [await look(H.ctx, H.tab), await H.state(H.tab, 'maximized'), await H.api(H.tab, true), await H.api(H.tab, false), await H.state(H.tab, 'fullscreen'), await H.state(H.tab, 'normal')];
      ok(t[1].state === 'maximized' && !t[0].clock && !t[1].clock && t[2].clock && !t[3].clock && t[4].clock && !t[5].clock,
        `a tab: none; maximized, none; the Fullscreen API while maximized, the clock; left, none; Chrome’s full screen, the clock; normal, none (${t.map(said).join('; ')})`);
      // A window that fills the board while Chrome's full screen comes and goes (the page resizes, and the clock comes and
      // goes with it): one message each time, with its new size, zoom and corners together.
      await H.tab.evaluate(() => window.__board21.openWidget('notes'));
      const note = H.tab.frameLocator('.win[data-ikey="notes:1"] iframe');
      await note.locator('body').waitFor(); await sleep(500);
      await H.tab.evaluate(() => window.__board21.setMaximized('notes:1', true)); await sleep(500);
      await note.locator('html').evaluate(() => { window.__got = []; Board21.on('resize', i => window.__got.push(i)); });
      // (Something moves on the page meanwhile, so Chrome tells the full screen and the new size in one frame. On a still
      // page it can tell the full screen a frame sooner, and the clock then comes before the size.)
      await H.tab.evaluate(() => { document.body.appendChild(document.createElement('i')).animate({ opacity: [1, 0.9] }, { duration: 500, iterations: Infinity }); });
      const info = i => `${i.width}×${i.height} zoom ${i.zoom} corners ${i.corners ? [i.corners.left, i.corners.right, i.corners.height].join('/') : '-'}`;
      const got = async () => { const m = (await note.locator('html').evaluate(() => window.__got.splice(0))).map(info).join(' then '), now = info(await H.tab.evaluate(() => window.__board21.state.wins.get('notes:1').info())); return { one: m === now, text: `${m} (now ${now})` }; };
      await H.state(H.tab, 'fullscreen'); await sleep(1000); const gIn = await got();   // (time for a second message: one is the check)
      await H.state(H.tab, 'normal'); await sleep(1000); const gOut = await got();   // (the same)
      ok(gIn.one && gOut.one, `a window filling the board: one message as Chrome’s full screen comes, and one as it goes, its size, zoom and corners together (in: ${gIn.text}; out: ${gOut.text})`);
      await H.tab.evaluate(() => window.__board21.closeWin('notes:1')); await sleep(300);
      const app = await H.app();
      if (app) {
        // (Chrome maximizes a full screen window only from normal.)
        const a = [await look(H.ctx, app), await H.state(app, 'maximized'), await H.state(app, 'fullscreen'), await H.state(app, 'normal'), await H.state(app, 'maximized')];
        ok(a[1].state === 'maximized' && !a[0].clock && !a[1].clock && a[2].clock && a[2].state === 'fullscreen' && !a[3].clock && a[4].state === 'maximized' && !a[4].clock,
          `an installed app’s window: none filling the screen, none maximized, the clock in full screen, none back in its window, maximized or not (${a.map(said).join('; ')})`);
      }
      await H.close();
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  // Release 2026.11.21-4: the Clock makeover. Simple, Old, and Teaching faces, the LED look, analog and digital
  // together, Set the time, Mark a time (following the Timers on the page), Quiz, Hour hand only, and Time in words.
  ['Clock: faces, the LED look, Set the time, Mark a time, Quiz, and Time in words', async (browser) => {
    const errors = [];
    // Each part runs on its own: one that stops early is reported, and the next still runs.
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const frameL = (p, ik) => p.frameLocator(`.win[data-ikey="${ik}"] iframe`);
    const F = (p, ik, fn, arg) => frameL(p, ik).locator('html').evaluate(fn, arg);
    const connected = (p, ik) => eventually(() => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, ik));
    // The window menu as a line: [Heading], ✓ checked, (off) disabled, — a line.
    const menuOf = (p, ik) => p.evaluate(ik => window.__board21.state.wins.get(ik).menuItems.map(i => i.separator ? '—' : i.heading ? `[${i.label}]` : (i.checked ? '✓ ' : '') + i.label + (i.disabled ? ' (off)' : '')).join(' | '), ik);
    // A flyout's rows as a line, as menuOf writes the menu.
    const subOf = (p, ik, id) => p.evaluate(([ik, id]) => { const r = window.__board21.state.wins.get(ik).menuItems.find(i => i.id === id);
      return r && r.sub ? r.sub.map(i => i.separator ? '—' : i.heading ? `[${i.label}]` : (i.checked ? '✓ ' : '') + i.label + (i.disabled ? ' (off)' : '')).join(' | ') : null; }, [ik, id]);
    // A window's ⌄ menu, and the item with this id in it, as a teacher taps it: in the menu, or in its Look › flyout (Level ›
    // for a Level). False when there's no such item, or it's off.
    const choose = async (p, ik, id) => {
      await p.click(`.win[data-ikey="${ik}"] .win-label`); await p.waitForTimeout(200);
      let it = p.locator(`#menu [data-id="${id}"]`);
      const row = p.locator(`#menu [data-act="sub"][data-sub="${/^lv:/.test(id) ? 'level' : 'look'}"]`);
      if (!await it.count() && await row.count()) { await row.click(); await p.waitForSelector('#menu-sub.open'); it = p.locator(`#menu-sub [data-id="${id}"]`); }
      if (!await it.count() || await it.isDisabled() || await it.getAttribute('aria-disabled') === 'true') { for (let i = 0; i < 2; i++) await p.keyboard.press('Escape'); await p.waitForTimeout(150); return false; }
      await it.click(); await p.waitForTimeout(350); return true;
    };
    const confOf = (p, ik) => p.evaluate(ik => window.__board21.state.conf.get(ik) || null, ik);
    const dataOf = (p, ik) => p.evaluate(ik => window.__board21.state.data.get(ik) || null, ik);
    const ratioOf = (p, ik) => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return w.rt.ratio === undefined ? w.widget.win.aspectRatio : w.rt.ratio; }, ik);
    const size = (p, ik, w, h) => p.evaluate(([ik, w, h]) => window.__board21.setRect(ik, { x: 40, y: 40, w, h: h + 40 }), [ik, w, h]);
    // Content or config saved in the window and shown there, as a change from another tab or device arrives.
    const put = (p, ik, kind, v) => p.evaluate(async ([ik, kind, v]) => {
      const w = window.__board21.state.wins.get(ik), B = w.iframe.contentWindow.Board21;
      if (kind === 'data') { await B.save(v); w.post('data', { data: v, reason: 'remote' }); } else { await B.saveConfig(v); w.post('config', { config: v, reason: 'remote' }); }
    }, [ik, kind, v]);
    // Chicago time on Friday, Nov 20, 2026: the page's clock, fixed (timers still run).
    const AT = (hhmm, ss = '00') => `2026-11-20T${hhmm}:${ss}-06:00`;
    const ms = hhmm => Date.parse(AT(hhmm));
    const newBoard = async (hhmm, opts = {}) => {
      const ctx = await browser.newContext(Object.assign({ viewport: { width: 1400, height: 900 }, timezoneId: 'America/Chicago', locale: 'en-US' }, opts));
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      if (hhmm) await page.clock.setFixedTime(AT(hhmm));
      await page.goto(BASE); await boardUp(page); await freeBoard(page);
      return { ctx, page };
    };
    const openClock = async (page, w, h) => {
      const ik = await addWin(page, 'clock'); await connected(page, ik);
      if (w) { await size(page, ik, w, h); await page.waitForTimeout(400); }
      return ik;
    };
    // The Clock as it looks.
    const look = (p, ik) => F(p, ik, () => {
      const q = s => document.querySelector(s);
      const vis = el => !!el && !el.closest('[hidden]') && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none';
      const rot = el => { const m = /rotate\(\s*([-\d.]+)/.exec((el && el.getAttribute('transform')) || ''); return m ? +m[1] : 0; };
      const box = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom }; };
      const svg = q('#analog'), hand = c => svg && svg.querySelector(c);
      return {
        face: svg ? ((svg.getAttribute('class') || '').match(/\bf-(\w+)/) || [])[1] || null : null,
        analog: vis(svg), digital: vis(q('#dig')),
        settable: !!svg && svg.classList.contains('settable'),
        h: rot(hand('.hand-h')), m: rot(hand('.hand-m')), minuteHand: vis(hand('.hand-m')), secondHand: vis(hand('.hand-s')),
        time: vis(q('#time')) ? q('#time').textContent : null, led: vis(q('.led-svg')),
        q: vis(q('#q')) ? q('#q').textContent : null,
        words: vis(q('#words')) ? q('#words').textContent : null,
        // The date: its stack's three lines (the weekday, the month and day, the year), or its one line.
        day: !vis(q('#day')) ? null : vis(q('#stack')) ? ['#weekday', '#monthday', '#year'].map(s => q(s).textContent).join(' / ') : q('#line').textContent,
        badge: vis(q('#badge')) ? q('#badge').textContent : null, now: vis(q('#now')) ? q('#now').textContent : null,
        label: svg && svg.getAttribute('aria-label'), valuetext: svg && svg.getAttribute('aria-valuetext'),
        valuenow: svg && svg.getAttribute('aria-valuenow'), valuemin: svg && svg.getAttribute('aria-valuemin'), valuemax: svg && svg.getAttribute('aria-valuemax'),
        W: innerWidth, H: innerHeight, ana: box(svg), dig: box(q('#dig')), nowBox: box(q('#now')), badgeBox: box(q('#badge')),
        arrows: Array.from(document.querySelectorAll('#dig .arrow')).filter(vis).map(b => Object.assign(box(b), { k: b.dataset.k }))
      };
    });
    // A point on the face, r of its 100 units out from the middle at deg degrees (0 is 12 o'clock), in page px.
    const faceAt = async (p, ik) => {
      const b = await frameL(p, ik).locator('#analog').boundingBox(), s = b.width / 200, cx = b.x + b.width / 2, cy = b.y + b.height / 2;
      return (deg, r) => [cx + r * s * Math.sin(deg * Math.PI / 180), cy - r * s * Math.cos(deg * Math.PI / 180)];
    };
    // A drag on the face from one angle to another, r units out, as a mouse does it.
    const dragFace = async (p, ik, from, to, r) => {
      const at = await faceAt(p, ik);
      await p.mouse.move(...at(from, r)); await p.mouse.down();
      const n = Math.max(2, Math.ceil(Math.abs(to - from) / 3));
      for (let i = 1; i <= n; i++) await p.mouse.move(...at(from + (to - from) * i / n, r));
      await p.mouse.up(); await p.waitForTimeout(700);
    };
    const tapFace = async (p, ik, deg, r) => { const at = await faceAt(p, ik); await p.mouse.click(...at(deg, r)); await p.waitForTimeout(400); };
    const pressFace = async (p, ik, deg, r) => { const at = await faceAt(p, ik); await p.mouse.move(...at(deg, r)); await p.mouse.down(); await p.waitForTimeout(250); await p.mouse.up(); await p.waitForTimeout(400); };
    const near = (a, b, d = 1) => Math.abs(((a - b) % 360 + 540) % 360 - 180) <= d;
    // Mark a time's wedge: each sector's start, end, and size in degrees, and its fill. full: the whole ring.
    const wedgeOf = (p, ik) => F(p, ik, () => {
      const svg = document.querySelector('#analog');
      if (!svg) return null;
      const ang = (x, y) => ((Math.atan2(x - 100, -(y - 100)) * 180 / Math.PI) % 360 + 360) % 360;
      const sector = el => {
        if (!el || getComputedStyle(el).display === 'none') return null;
        const n = (el.getAttribute('d') || '').match(/-?[\d.]+/g);
        if (!n || n.length < 11) return null;
        const v = n.map(Number), a = ang(v[2], v[3]), b = ang(v[9], v[10]);
        return { from: a, to: b, span: ((b - a) % 360 + 360) % 360, fill: getComputedStyle(el).fill };
      };
      const full = svg.querySelector('.mk-full'), w = sector(svg.querySelector('.mk-w')), warn = sector(svg.querySelector('.mk-warn'));
      const probe = document.createElement('i'); probe.style.color = 'var(--b21-warning)'; document.body.appendChild(probe);
      const amber = getComputedStyle(probe).color; probe.remove();
      return { w, warn, full: !!full && getComputedStyle(full).display !== 'none', shown: !!(w || warn) || (!!full && getComputedStyle(full).display !== 'none'),
        from: w ? w.from : warn ? warn.from : null, span: (w ? w.span : 0) + (warn ? warn.span : 0), amber };
    });
    const wedgeIs = (wd, from, span, d = 1) => !!wd && wd.shown && !wd.full && near(wd.from, from, d) && Math.abs(wd.span - span) <= d;
    const said = wd => JSON.stringify(wd && { from: wd.from && Math.round(wd.from * 10) / 10, span: Math.round(wd.span * 10) / 10, warn: wd.warn && Math.round(wd.warn.span * 10) / 10, full: wd.full });

    // ---- 1. The menu: every item, when it shows, and when it's off.
    await part('Menu', async () => {
      const { ctx, page } = await newBoard('14:50');
      const reg = await page.evaluate(() => { const a = window.__board21.catalog().find(w => w.id === 'clock'); return a && { clash: a.clash, description: a.description, win: a.win }; });
      ok(!!reg && reg.clash === 'later' && reg.description === 'Show the time, analog or digital, and the date.' && !reg.win.aspectRatio && reg.win.width === 300 && reg.win.height === 300,
        `the registry: clash 'later', as for the Timer's time; its description; 300 × 300 to start, with no shape lock, as the Clock sets its own for each mix (${JSON.stringify(reg)})`);
      const ik = await openClock(page);
      let m = await menuOf(page, ik), lk = await subOf(page, ik, 'look');
      ok(m === '[Style] | ✓ Analog | Digital | Date | Words | Look | — | [Teacher] | Choose the time | Follow timers' && lk === '[Analog clock face] | ✓ Simple | Old | Teaching | — | [Digital clock] | LCD look (off) | Show seconds | 24-hour time (off)',
        `a new Clock: Style (Analog, Digital, Date), Words, and Look ›, a line, then Teacher (Choose the time, Follow timers); Look › has the faces, then Digital clock with LCD look and 24-hour off without Digital (${m}; Look › ${lk})`);
      // The items with a picture, in the open menu, and whether each picture is its own.
      const picsOf = async () => {
        await page.click(`.win[data-ikey="${ik}"] .win-label`); await page.waitForTimeout(200);
        const got = await page.evaluate(() => { const rows = Array.from(document.querySelectorAll('#menu [data-act="widget"], #menu [data-act="sub"]')).filter(b => b.querySelector('.icon-slot svg'));
          const svgs = rows.map(b => b.querySelector('.icon-slot svg').innerHTML); return { ids: rows.map(b => b.dataset.id || b.dataset.sub).join(), own: new Set(svgs).size === svgs.length }; });
        await page.keyboard.press('Escape'); await page.waitForTimeout(150);
        return got;
      };
      let pics = await picsOf();
      ok(pics.ids === 'analog,digital,date,words,look,set' && pics.own, `Analog, Digital, Date, Words, Look, and Choose the time each have a picture of their own, and no other item does (${JSON.stringify(pics)})`);
      await choose(page, ik, 'face:old');
      lk = await subOf(page, ik, 'look');
      ok(lk.startsWith('[Analog clock face] | Simple | ✓ Old | Teaching | Upright numerals | IV for four | —') && !lk.includes('Hour hand only'), `Old: Upright numerals and IV for four right after the faces in Look › (${lk})`);
      await choose(page, ik, 'face:teaching');
      lk = await subOf(page, ik, 'look');
      ok(lk.startsWith('[Analog clock face] | Simple | Old | ✓ Teaching | Hour hand only | —') && !lk.includes('Upright numerals') && !lk.includes('IV for four'), `Teaching: Hour hand only right after the faces in Look › (${lk})`);
      await choose(page, ik, 'digital');
      m = await menuOf(page, ik); lk = await subOf(page, ik, 'look');
      ok(m === '[Style] | ✓ Analog | ✓ Digital | Date | Words | Look | — | [Practice] | Read the clock | Set the clock | — | [Teacher] | Choose the time | Follow timers' && lk.endsWith('[Digital clock] | LCD look | Show seconds | 24-hour time'),
        `Digital too: Practice (Read the clock, Set the clock) between Look › and Teacher, and LCD and 24-hour on in Look › (${m}; ${lk})`);
      pics = await picsOf();
      ok(pics.ids === 'analog,digital,date,words,look,quiz,setClock,set' && pics.own, `Read the clock and Set the clock have pictures of their own too (${JSON.stringify(pics)})`);
      await choose(page, ik, 'setClock');
      m = await menuOf(page, ik);
      ok(m.endsWith('| [Practice] | Read the clock | ✓ Set the clock | Level | ✓ Sound | — | [Teacher] | Choose the time | Follow timers (off)') && await subOf(page, ik, 'level') === '✓ Hours | Half hours | Quarter hours | 5 minutes | Any minute',
        `Set the clock: Level › (Hours to Any minute, no grades) and Sound under it, and Follow timers greyed (${m}; Level › ${await subOf(page, ik, 'level')})`);
      await choose(page, ik, 'setClock');
      // Words: Practice shows with Analog and Words too, with Set the clock but no Read the clock. In Set the clock without
      // Digital, Choose the time is greyed and keeps its check. Without Analog, or with Analog alone: no Practice.
      await choose(page, ik, 'words'); await choose(page, ik, 'digital');
      m = await menuOf(page, ik);
      ok(m === '[Style] | ✓ Analog | Digital | Date | ✓ Words | Look | — | [Practice] | Set the clock | — | [Teacher] | Choose the time | Follow timers', `Analog and Words: Practice with Set the clock, and no Read the clock (${m})`);
      await choose(page, ik, 'setClock');
      m = await menuOf(page, ik);
      ok(m.endsWith('| [Practice] | ✓ Set the clock | Level | ✓ Sound | — | [Teacher] | Choose the time (off) | Follow timers (off)'), `and in Set the clock: Level and Sound under it, and Choose the time greyed (${m})`);
      await choose(page, ik, 'digital'); await choose(page, ik, 'set'); await choose(page, ik, 'digital');
      m = await menuOf(page, ik);
      ok(m.endsWith('| [Practice] | ✓ Set the clock | Level | ✓ Sound | — | [Teacher] | ✓ Choose the time (off) | Follow timers (off)'), `Choose the time, then Digital off: greyed, and still checked (${m})`);
      await choose(page, ik, 'digital'); await choose(page, ik, 'set'); await choose(page, ik, 'setClock'); await choose(page, ik, 'analog');
      const dw = await menuOf(page, ik);
      await choose(page, ik, 'analog'); await choose(page, ik, 'digital'); await choose(page, ik, 'words');
      m = await menuOf(page, ik);
      ok(dw.startsWith('[Style] | Analog | ✓ Digital | Date | ✓ Words |') && !dw.includes('[Practice]') && m.startsWith('[Style] | ✓ Analog | Digital | Date | Words |') && !m.includes('[Practice]'),
        `Digital and Words without Analog, and Analog alone: no Practice (${dw}; ${m})`);
      await put(page, ik, 'config', Object.assign({}, await confOf(page, ik), { analog: true, digital: true, words: false, setClock: false })); await page.waitForTimeout(300);
      await choose(page, ik, 'analog');
      m = await menuOf(page, ik); lk = await subOf(page, ik, 'look');
      ok(m === '[Style] | Analog | ✓ Digital | Date | Words | Look | — | [Teacher] | Choose the time' && lk === '[Digital clock] | LCD look | Show seconds | 24-hour time',
        `Analog off: the clock faces, Practice, and Follow timers are gone (${m}; ${lk})`);
      ok(await choose(page, ik, 'digital') && (await menuOf(page, ik)).startsWith('[Style] | Analog | ✓ Digital |') && (await confOf(page, ik)).digital === true, 'unchecking the last one shown does nothing');
      await choose(page, ik, 'date');
      m = await menuOf(page, ik);
      ok(m.startsWith('[Style] | Analog | ✓ Digital | ✓ Date |'), `Date adds the date to Digital (${m})`);
      await choose(page, ik, 'digital');
      m = await menuOf(page, ik); lk = await subOf(page, ik, 'look');
      ok(m === '[Style] | Analog | Digital | ✓ Date | Words (off) | Look | — | [Teacher] | Choose the time (off)' && lk === '[Digital clock] | LCD look (off) | Show seconds (off) | 24-hour time (off)',
        `the date alone: no clock faces or Follow timers, and Words, LCD, seconds, and 24-hour are off (${m}; ${lk})`);
      await choose(page, ik, 'analog');
      lk = await subOf(page, ik, 'look');
      ok(lk.startsWith('[Analog clock face] | Simple | Old | ✓ Teaching | Hour hand only | —'), `Analog joins the date, and its clock faces come back to Look › (${lk})`);
      await choose(page, ik, 'set');
      m = await menuOf(page, ik);
      ok(m.endsWith('| [Teacher] | ✓ Choose the time | Snap to 5-minute steps | Follow timers'), `Choose the time: 5-minute steps shows under it, unchecked (${m})`);
      await choose(page, ik, 'set');
      ok(!(await menuOf(page, ik)).includes('5-minute steps'), 'and goes when Choose the time is unchecked');
      // Never more than 24, nor 16 in a flyout, in every combination: what the Clock sends, before the board's own limit.
      // The old names are gone.
      await F(page, ik, () => { const o = Board21.menu.set.bind(Board21.menu); window.__menus = []; Board21.menu.set = items => { window.__menus.push(items.length); return o(items); }; });
      let most = 0, where = '', over = [];
      const old = new Set();
      // (Each of the seven mixes of Analog, Digital, and Date.)
      for (const show of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1]].map(([a, d, y]) => ({ analog: !!a, digital: !!d, dateView: !!y })))
        for (const face of ['simple', 'old', 'teaching']) for (const set of [null, { at: 600 }]) for (const practice of ['', 'quiz', 'setClock']) {
          const c = Object.assign({ face, led: true, seconds: true, hour24: true, words: true, upright: true, iv: true, hourOnly: true, mark: true, quiz: practice === 'quiz', setClock: practice === 'setClock', snap5: true }, show);
          await put(page, ik, 'data', { set, markAt: null }); await put(page, ik, 'config', c); await page.waitForTimeout(120);
          const n = await F(page, ik, () => window.__menus[window.__menus.length - 1]), board = (await page.evaluate(ik => window.__board21.state.wins.get(ik).menuItems.map(i => [i.label, i.sub ? i.sub.map(x => x.label) : []]), ik));
          board.forEach(([l, sub]) => [l, ...sub].filter(x => /Quiz|Mark a time|Time written out as words/.test(x)).forEach(x => old.add(x)));
          if (n > most) { most = n; where = JSON.stringify(show) + ' ' + face + (set ? ' set' : '') + (practice ? ' ' + practice : ''); }
          if (!(n <= 24) || board.length !== n || board.some(([, sub]) => sub.length > 16)) over.push(`${JSON.stringify(show)} ${face}${set ? ' set' : ''}${practice ? ' ' + practice : ''}: ${n}`);
        }
      ok(!over.length, `never more than 24 items in any combination, nor 16 in Look › or Level › (the most: ${most}, ${where}${over.length ? '; over: ' + over.join(', ') : ''})`);
      ok(!old.size, `Quiz, Mark a time, and Time written out as words are gone from the menu and its flyouts${old.size ? ': ' + [...old].join(', ') : ''}`);
      await ctx.close();
    });

    // ---- 1b. The menu fits a 1366 × 768 laptop's board at Size 80% (the default) with full-size rows, whatever is on.
    await part('Menu: fits at Size 80%', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, timezoneId: 'America/Chicago', locale: 'en-US' });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.clock.setFixedTime(AT('14:50'));
      await page.goto(BASE); await boardUp(page);
      const ik = await openClock(page);
      await page.evaluate(ik => window.__board21.setRect(ik, { x: 900, y: 200, w: 760, h: 600 }), ik); await page.waitForTimeout(400);
      // The menu open: its classes (compact, tight, and cols shrink it or split it), and each box on the screen. With a
      // flyout open, its box too.
      const opened = async sub => {
        await page.click(`.win[data-ikey="${ik}"] .win-label`); await page.waitForTimeout(250);
        if (sub) { await page.click(`#menu [data-act="sub"][data-sub="${sub}"]`); await page.waitForSelector('#menu-sub.open'); await page.waitForTimeout(150); }
        const r = await page.evaluate(() => { const box = el => { const b = el.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
          const m = document.querySelector('#menu'), f = document.querySelector('#menu-sub.open');
          return { cls: m.className, menu: box(m), sub: f ? box(f) : null, rowH: Math.round(m.querySelector('[data-id="analog"]').getBoundingClientRect().height), vw: innerWidth, vh: innerHeight }; });
        for (let i = 0; i < 2; i++) await page.keyboard.press('Escape');
        await page.waitForTimeout(150);
        return r;
      };
      const inside = (b, r) => !!b && b[0] >= 0 && b[1] >= 0 && b[2] <= r.vw && b[3] <= r.vh;
      const out = [], seen = [];
      for (const [what, ids, sub] of [['both clocks, Set the clock, and Choose the time, Level › open', ['digital', 'setClock', 'set'], 'level'],
        ['the Old face and Choose the time, Look › open', ['setClock', 'face:old'], 'look'], ['every view and Words', ['date', 'words', 'set'], null]]) {
        for (const id of ids) await choose(page, ik, id);
        const r = await opened(sub);
        seen.push(`${what}: ${r.cls}, rows ${r.rowH} px`);
        if (/compact|tight|cols/.test(r.cls) || !inside(r.menu, r) || (sub && !inside(r.sub, r))) out.push(`${what}: ${JSON.stringify(r)}`);
      }
      ok(!out.length, `on a 1366 × 768 board at Size 80%, the Clock's menu keeps full-size rows in one column, and Look › and Level › stay on the screen (${out.length ? out.join('; ') : seen.join('; ')})`);
      await ctx.close();
    });

    // ---- 2. Saved settings: older ones, bad ones, and style still written.
    await part('Config', async () => {
      const { ctx, page } = await newBoard('14:50');
      const win = (i, config) => ({ widgetId: 'clock', instance: i + 1, open: true, z: i + 1, rect: { x: 20 + (i % 3) * 420, y: 20 + Math.floor(i / 3) * 330, w: 400, h: 300 }, data: null, config });
      const configs = [
        { style: 'analog', hour24: true, seconds: true, date: true },
        { style: 'digital', hour24: true, seconds: false, date: true },
        { style: 'date', hour24: false, seconds: true, date: false },
        null,
        { style: 'weird', face: 'fancy', analog: 'yes', led: 1, seconds: 'true', quiz: null, snap5: {}, mark: [], words: 'on', hour24: 'x', setClock: 'x', level: 'grade 1', sound: 'no' },
        { analog: false, digital: false, dateOnly: false, face: 'old', iv: true },
        { analog: 'yes', digital: true }
      ];
      await page.evaluate(o => window.__board21.applyImport(o, 'replace'), { format: '21board', formatVersion: 1, kind: 'full', board: { name: 'Clocks' }, instances: configs.map((c, i) => win(i, c)) });
      const iks = configs.map((c, i) => 'clock:' + (i + 1));
      ok(await eventually(async () => (await Promise.all(iks.map(ik => connected(page, ik)))).every(Boolean)), '(the seven Clocks are up)');
      await page.waitForTimeout(800);
      // (Each menu as a line, then its Look › flyout.)
      const [m0, m1, m2, m3, m4, m5, m6] = await Promise.all(iks.map(async ik => `${await menuOf(page, ik)} › ${await subOf(page, ik, 'look')}`));
      const [l0, l1, l2, l3, l4, l5, l6] = await Promise.all(iks.map(ik => look(page, ik)));
      ok(m0.startsWith('[Style] | ✓ Analog | Digital | Date |') && m0.includes('[Analog clock face] | ✓ Simple |') && m0.includes('✓ Show seconds') && l0.analog && !l0.digital && !l0.day && l0.secondHand, `an older 'analog': analog only, Simple, its seconds kept (${m0})`);
      ok(m1.startsWith('[Style] | Analog | ✓ Digital | ✓ Date |') && m1.includes('✓ 24-hour time') && l1.digital && !l1.analog && l1.time === '14:50' && !!l1.day, `an older 'digital' with the date: Digital and Date, 24-hour time (${m1}; ${l1.time}; ${l1.day})`);
      ok(m2.startsWith('[Style] | Analog | Digital | ✓ Date |') && !!l2.day && !l2.analog && !l2.digital, `an older 'date': the date alone (${m2})`);
      ok(m3 === '[Style] | ✓ Analog | Digital | Date | Words | Look | — | [Teacher] | Choose the time | Follow timers › [Analog clock face] | ✓ Simple | Old | Teaching | — | [Digital clock] | LCD look (off) | Show seconds | 24-hour time (off)' && l3.analog && !l3.secondHand && !l3.day,
        `none saved: analog only, the Simple face, everything else off (${m3})`);
      ok(m4 === m3 && l4.face === 'simple', `bad values fall back, each to its own default (${m4})`);
      ok(m5.startsWith('[Style] | ✓ Analog | Digital | Date |') && m5.includes('[Analog clock face] | Simple | ✓ Old | Teaching | Upright numerals | ✓ IV for four |') && l5.analog, `nothing shown: analog shows, and the rest is kept (${m5})`);
      ok(m6.startsWith('[Style] | ✓ Analog | ✓ Digital | Date |') && l6.analog && l6.digital, `a bad Analog takes its own default, on, beside a good Digital (${m6})`);
      // style is written with every change, for a device on an older 21Board.
      const ik = iks[3], keys = 'analog,digital,dateView,face,led,seconds,hour24,words,upright,iv,hourOnly,mark,quiz,snap5,setClock,level,sound,dateOnly,date,style';
      const styles = [];
      for (const id of ['digital', 'analog', 'date', 'digital', 'analog', 'date']) { await choose(page, ik, id); const c = await confOf(page, ik); styles.push(c && c.style); }
      ok(styles.join() === 'digital,digital,digital,date,analog,analog', `style is still written: 'digital' with digital, 'date' for the date alone, 'analog' otherwise (${styles.join()})`);
      const c = await confOf(page, ik);
      ok(!!c && Object.keys(c).sort().join() === keys.split(',').sort().join() && c.face === 'simple' && c.analog === true && c.digital === false, `the config has every key (${JSON.stringify(c)})`);
      await ctx.close();
    });

    // ---- 3. Faces.
    await part('Faces', async () => {
      const { ctx, page } = await newBoard('10:10');
      const ik = await openClock(page, 600, 600);
      // Simple: the dot in the middle is the hands' color, and red only with the red second hand.
      const hub = () => F(page, ik, () => {
        const f = s => { const e = document.querySelector('#analog ' + s); return e ? getComputedStyle(e).fill : null; };
        const sec = document.querySelector('#analog .hand-s');
        return { hub: f('.fs-hub'), sec: sec ? getComputedStyle(document.querySelector('#analog .fs-sec')).stroke : null, secShown: !!sec && getComputedStyle(sec).display !== 'none' };
      });
      const handOf = () => F(page, ik, () => getComputedStyle(document.querySelector('#analog .fs-hand')).stroke);
      let hb = await hub(), hand = await handOf();
      ok(!hb.secShown && hb.hub === hand && hb.hub !== hb.sec, `Simple without seconds: the dot in the middle matches the hands, not red (${JSON.stringify(hb)}; hands ${hand})`);
      await choose(page, ik, 'seconds');
      hb = await hub();
      ok(hb.secShown && hb.hub === hb.sec && hb.hub !== hand, `Show seconds: the dot is red, with the second hand (${JSON.stringify(hb)})`);
      await choose(page, ik, 'set');
      hb = await hub();
      ok(!hb.secShown && hb.hub === hand, `Set the time hides the second hand, and the dot matches the hands again (${JSON.stringify(hb)})`);
      await choose(page, ik, 'set'); await choose(page, ik, 'seconds');
      hb = await hub();
      ok(!hb.secShown && hb.hub === hand, `seconds off: the dot matches the hands (${JSON.stringify(hb)})`);
      await setTheme(page, 'dark');
      hb = await hub(); hand = await handOf();
      ok(!hb.secShown && hb.hub === hand && hb.hub !== hb.sec, `dark: the dot matches the light hands (${JSON.stringify(hb)}; hands ${hand})`);
      await setTheme(page, 'light');
      const nums = () => F(page, ik, () => Array.from(document.querySelectorAll('#analog .ro-num')).map(t => { const m = t.getCTM(); return [t.textContent, Math.round(((Math.atan2(m.b, m.a) * 180 / Math.PI) + 360) % 360)]; }));
      await choose(page, ik, 'face:old');
      let n = await nums();
      ok(n.map(x => x[0]).join() === 'XII,I,II,III,IIII,V,VI,VII,VIII,IX,X,XI', `the Old face writes four as IIII (${n.map(x => x[0]).join()})`);
      ok(n.length === 12 && n.every(([, a], i) => near(a, i * 30)), `its numerals turn with the dial: VI upside down (${n.map(x => x[1]).join()})`);
      await choose(page, ik, 'iv');
      n = await nums();
      ok(n[4] && n[4][0] === 'IV' && (await confOf(page, ik)).iv === true, `IV for four: IV (${n.map(x => x[0]).join()})`);
      await choose(page, ik, 'upright');
      n = await nums();
      ok(n.length === 12 && n.every(([, a]) => near(a, 0)) && (await confOf(page, ik)).upright === true, `Upright numerals: every numeral stands upright (${n.map(x => x[1]).join()})`);
      await choose(page, ik, 'face:teaching');
      const colors = () => F(page, ik, () => {
        const f = s => { const e = document.querySelector('#analog ' + s); return e ? getComputedStyle(e).fill : null; };
        const mn = Array.from(document.querySelectorAll('#analog .t-mn'));
        return { hn: f('.t-hn'), mn: f('.t-mn'), hh: f('.t-hh'), mh: f('.t-mh'), labels: mn.map(t => t.textContent).join(), top: (mn.slice().sort((a, b) => a.getAttribute('y') - b.getAttribute('y'))[0] || {}).textContent,
          hours: Array.from(document.querySelectorAll('#analog .t-hn')).map(t => t.textContent).join(), ap: (document.querySelector('#analog .t-ap') || {}).textContent };
      });
      let c = await colors();
      const ORANGE_L = 'rgb(194, 65, 12)', BLUE_L = 'rgb(0, 70, 140)', ORANGE_D = 'rgb(238, 111, 28)', BLUE_D = 'rgb(147, 210, 255)';
      ok(c.hn === ORANGE_L && c.hh === ORANGE_L && c.mn === BLUE_L && c.mh === BLUE_L, `Teaching, light: hours and the hour hand #C2410C, minutes and the minute hand #00468C (${JSON.stringify(c)})`);
      ok(c.labels === '00,05,10,15,20,25,30,35,40,45,50,55' && c.top === '00' && c.hours === '1,2,3,4,5,6,7,8,9,10,11,12' && c.ap === 'a.m.', `big hours 1 to 12, small minutes 05 to 55 with 00 at the top, and a.m. on the face (${c.labels}; top ${c.top}; ${c.ap})`);
      await setTheme(page, 'dark');
      c = await colors();
      ok(c.hn === ORANGE_D && c.hh === ORANGE_D && c.mn === BLUE_D && c.mh === BLUE_D, `dark: #EE6F1C and #93D2FF (${JSON.stringify(c)})`);
      await openSettings(page, ['bg']); await page.click('#settings [data-act="accent"][data-val="purple"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      c = await colors();
      ok(c.hn === ORANGE_D && c.mn === BLUE_D, `never the accent: the same with Purple (${c.hn}, ${c.mn})`);
      // No element or text names Judy, nor Learning Clock: in the window, in the widget, or in the docs.
      const html = await F(page, ik, () => document.documentElement.outerHTML);
      const files = ['widgets/clock/index.html', 'widgets/clock/words.js', 'widgets/registry.js', 'README.md', 'docs/DATA-FORMAT.md', 'docs/WIDGET-SDK.md', 'docs/teacher-guide/page-src.html'];
      const named = files.filter(f => /judy|learning clock/i.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
      ok(!/judy|learning clock/i.test(html) && !named.length, `nothing says Judy or Learning Clock${named.length ? ': ' + named.join(', ') : ''}`);
      await ctx.close();
    });

    // ---- 4. The LED look.
    await part('LED', async () => {
      const { ctx, page } = await newBoard('10:10');
      const ik = await openClock(page);
      await choose(page, ik, 'digital'); await choose(page, ik, 'analog'); await choose(page, ik, 'led');
      await page.waitForTimeout(500);
      const seg = () => F(page, ik, () => {
        const off = document.querySelector('.seg-p:not(.on)'), on = document.querySelector('.seg-p.on'), svg = document.querySelector('.led-svg');
        const d = e => e && getComputedStyle(e);
        const probe = document.createElement('i'); probe.style.color = 'var(--b21-accent)'; document.body.appendChild(probe);
        const accent = getComputedStyle(probe).color; probe.remove();
        return off && on && svg ? { offOp: +d(off).opacity, onOp: +d(on).opacity, offT: d(off).transitionDuration, onT: d(on).transitionDuration, prop: d(off).transitionProperty, filter: d(svg).filter,
          u: parseFloat(d(svg).getPropertyValue('--u')) || 1, accent,
          panel: getComputedStyle(document.getElementById('dig')).backgroundColor, bg: getComputedStyle(document.body).backgroundColor } : null;
      });
      // Each drop-shadow in a filter: its color, its offset, and its blur.
      const shadows = f => Array.from(String(f).matchAll(/drop-shadow\((rgba?\(([^)]*)\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px\)/g))
        .map(m => { const c = m[2].split(',').map(Number); return { rgb: c.slice(0, 3), a: c.length > 3 ? c[3] : 1, x: +m[3], y: +m[4], blur: +m[5] }; });
      const rgbIn = c => (String(c).match(/[\d.]+/g) || []).slice(0, 3).map(Number);
      const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 80;
      let s = await seg();
      const secs = t => parseFloat(t) * (/ms$/.test(t) ? 0.001 : 1);
      ok(!!s && secs(s.onT) >= 0.1 && secs(s.onT) <= 0.2 && secs(s.offT) >= 0.1 && secs(s.offT) <= 0.2 && /opacity|all/.test(s.prop), `each segment fades on and off in about 120 to 180 ms (${s && s.onT}, ${s && s.offT})`);
      ok(!!s && s.offOp > 0.02 && s.offOp <= 0.05 && s.onOp === 1, `LCD: unlit segments are faint but visible, 2 to 5% (${s && s.offOp})`);
      const sh = s ? shadows(s.filter) : [];
      ok(!!s && sh.length >= 1 && sh.every(d => d.a > 0 && d.a <= .3 && d.blur <= s.u + .01 && d.x > 0 && d.y > 0 && far(d.rgb, rgbIn(s.accent))) && s.panel !== s.bg,
        `light theme is an LCD on a tinted panel: lit segments cast a faint shadow, and nothing glows in the accent (${s && s.filter}; --u ${s && s.u}; ${s && s.panel})`);
      let m = await subOf(page, ik, 'look');   // (in Look ›)
      ok(m.includes('| ✓ LCD look |') && !m.includes('LED look'), `light theme: the menu says LCD look (${m})`);
      await setTheme(page, 'dark');
      s = await seg();
      ok(!!s && s.offOp > 0.02 && s.offOp <= 0.05 && s.onOp === 1, `LED: unlit segments are faint but visible, 2 to 5% (${s && s.offOp})`);
      ok(!!s && /drop-shadow/.test(s.filter) && /rgb/.test(s.filter) && !/^(drop-shadow\(rgba\(0, 0, 0, 0\)[^)]*\)\s*)+$/.test(s.filter), `dark theme is an LED with a soft glow (${s && s.filter})`);
      m = await subOf(page, ik, 'look');   // (in Look ›)
      ok(m.includes('| ✓ LED look |') && !m.includes('LCD look'), `dark theme: the menu says LED look, with the window still open (${m})`);
      await setTheme(page, 'light');
      m = await subOf(page, ik, 'look');   // (in Look ›)
      ok(m.includes('| ✓ LCD look |') && !m.includes('LED look'), `back to light: LCD look again (${m})`);
      // Auto, the menu open from the keyboard on LCD look in Look ›, and the system turns dark: the keyboard stays on it.
      await setTheme(page, 'system');
      await page.focus(`.win[data-ikey="${ik}"] .win-label`); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
      const kb = () => page.evaluate(() => { const a = document.activeElement, l = document.querySelector('#menu-sub [data-id="led"] .label');
        return { open: !!document.querySelector('#menu.open'), inMenu: !!a.closest('#menu, #menu-sub'), id: a.dataset.id || a.dataset.sub || a.dataset.act || a.tagName, label: l && l.textContent }; });
      for (let i = 0; i < 12 && (await kb()).id !== 'look'; i++) await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200);
      for (let i = 0; i < 12 && (await kb()).id !== 'led'; i++) await page.keyboard.press('ArrowDown');
      const k0 = await kb();
      await page.emulateMedia({ colorScheme: 'dark' }); await page.waitForTimeout(500);
      const k1 = await kb();
      await page.keyboard.press('ArrowDown'); const k2 = await kb();
      ok(k0.id === 'led' && k0.label === 'LCD look' && k1.open && k1.inMenu && k1.id === 'led' && k1.label === 'LED look' && k2.id === 'seconds',
        `the theme changes with the menu open: the label follows, and the keyboard stays on it, so ↓ goes on to Show seconds (${JSON.stringify([k0, k1, k2])})`);
      await page.keyboard.press('Escape'); await page.emulateMedia({ colorScheme: 'light' });
      await setTheme(page, 'dark');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.waitForTimeout(200);
      s = await seg();
      ok(!!s && secs(s.onT) === 0 && secs(s.offT) === 0, `reduced motion: no fades (${s && s.onT}, ${s && s.offT})`);
      await ctx.close();
    });

    // ---- 5. Analog and digital together: the window's shape decides.
    await part('Together', async () => {
      const { ctx, page } = await newBoard('10:10');
      const ik = await openClock(page);
      ok(await ratioOf(page, ik) === 1, 'analog alone: 1:1');
      await choose(page, ik, 'words');
      const rw = await ratioOf(page, ik);
      ok(rw > 0.8 && rw < 0.95, `with Time in words, room for the line below (${rw})`);
      await choose(page, ik, 'words');
      await choose(page, ik, 'digital');
      ok(await ratioOf(page, ik) === null, `both: no shape lock (${await ratioOf(page, ik)})`);
      const layoutAt = async (w, h) => { await size(page, ik, w, h); await page.waitForTimeout(500); return look(page, ik); };
      const side = l => !!l.ana && !!l.dig && l.ana.r <= l.dig.x + 1, stacked = l => !!l.ana && !!l.dig && l.ana.b <= l.dig.y + 1;
      const out = [];
      for (const [w, h, want] of [[420, 400, 'side'], [400, 420, 'stacked'], [700, 300, 'side'], [300, 700, 'stacked'], [401, 400, 'side'], [400, 401, 'stacked']]) {
        const l = await layoutAt(w, h);
        const got = side(l) ? 'side' : stacked(l) ? 'stacked' : 'neither';
        if (got !== want || l.W !== w || l.H !== h) out.push(`${w} × ${h}: ${got} in ${l.W} × ${l.H}`);
      }
      ok(!out.length, `side by side when wider than tall, analog on top otherwise, across square, and the window keeps any shape${out.length ? ': ' + out.join('; ') : ''}`);
      await choose(page, ik, 'analog');
      ok(await ratioOf(page, ik) === 2.2, `digital alone: 2.2:1 (${await ratioOf(page, ik)})`);
      await choose(page, ik, 'date');
      ok(await ratioOf(page, ik) === null, `digital and the date: no shape lock (${await ratioOf(page, ik)})`);
      await choose(page, ik, 'digital');
      ok(await ratioOf(page, ik) === 2.2, `the date alone: 2.2:1 (${await ratioOf(page, ik)})`);
      await ctx.close();
    });

    // ---- 6. Set the time.
    await part('Set the time', async () => {
      const { ctx, page } = await newBoard('14:50');
      const ik = await openClock(page, 600, 600);
      await choose(page, ik, 'face:teaching');
      await choose(page, ik, 'set');
      let l = await look(page, ik), d = await dataOf(page, ik);
      ok(JSON.stringify(d) === '{"set":{"at":890},"markAt":null}' && l.badge === 'Set' && l.now === 'Now' && l.settable, `Set the time: the Set badge, Now, and grab dots; the time is saved in the content (${JSON.stringify(d)})`);
      ok(l.label === 'Choose the time. Drag a hand or use the arrow keys.' && l.valuetext === '2:50 p.m.' && l.valuenow === '890' && l.valuemin === '0' && l.valuemax === '1439',
        `a screen reader hears “${l.label}” and “${l.valuetext}”, a slider from 0 to 1439 at 890 (${l.valuemin}, ${l.valuemax}, ${l.valuenow})`);
      const c0 = await confOf(page, ik);
      ok(!(c0 && c0.snap5) && (await menuOf(page, ik)).includes('| ✓ Choose the time | Snap to 5-minute steps'), '5-minute steps is off by default');
      // The minute hand past 12 carries the hour: 2:50 → 3:10.
      await dragFace(page, ik, 300, 420, 70);
      d = await dataOf(page, ik); l = await look(page, ik);
      ok(d && d.set && d.set.at === 910 && near(l.m, 60) && near(l.h, 95), `dragging the minute hand past 12 moves the hour on: 3:10 (${JSON.stringify(d)}; hands ${l.h}°, ${l.m}°)`);
      await dragFace(page, ik, 420, 300, 70);
      d = await dataOf(page, ik);
      ok(d && d.set && d.set.at === 890, `and back past 12, the hour back: 2:50 (${JSON.stringify(d)})`);
      await dragFace(page, ik, 300, 420, 70);
      // The hour hand turns the minute hand too: 3:10 → 3:40.
      await dragFace(page, ik, 95, 110, 35);
      d = await dataOf(page, ik); l = await look(page, ik);
      ok(d && d.set && d.set.at === 940 && near(l.m, 240) && near(l.h, 110), `dragging the hour hand moves the minute hand: 3:40 (${JSON.stringify(d)}; hands ${l.h}°, ${l.m}°)`);
      // A press without moving changes nothing.
      for (const [deg, r] of [[240, 70], [110, 35], [0, 50], [180, 90]]) await pressFace(page, ik, deg, r);
      d = await dataOf(page, ik); l = await look(page, ik);
      ok(d && d.set && d.set.at === 940 && near(l.m, 240), `a press on a hand or the face, without moving, changes nothing (${JSON.stringify(d)})`);
      // Single minutes, then steps of five.
      await dragFace(page, ik, 240, 282, 70);
      d = await dataOf(page, ik);
      ok(d && d.set && d.set.at === 947, `a drag lands on single minutes: 3:47 (${JSON.stringify(d)})`);
      await choose(page, ik, 'snap5');
      await dragFace(page, ik, 282, 324, 70);
      d = await dataOf(page, ik);
      ok(d && d.set && d.set.at % 5 === 0 && Math.abs(d.set.at - 954) <= 3 && (await confOf(page, ik)).snap5 === true, `with 5-minute steps, on a multiple of five (${JSON.stringify(d)})`);
      // The arrow keys on the face.
      await frameL(page, ik).locator('#analog').focus();
      await page.keyboard.press('ArrowUp'); await page.waitForTimeout(500);
      const k1 = (await dataOf(page, ik)).set.at;
      await page.keyboard.press('PageDown'); await page.waitForTimeout(600);
      const k2 = (await dataOf(page, ik)).set.at;
      ok(k1 === Math.floor(d.set.at / 5) * 5 + 5 && k2 === k1 - 60, `the arrow keys: ▲ a step, Page Down an hour back (${d.set.at} → ${k1} → ${k2})`);
      await choose(page, ik, 'snap5');
      // ▲ and ▼ carry, wrap, and flip a.m. and p.m., and the arrows never move.
      await choose(page, ik, 'digital');
      await size(page, ik, 760, 420); await page.waitForTimeout(500);
      const arrow = async k => { await frameL(page, ik).locator(`#dig .arrow[data-k="${k}"]`).click(); await page.waitForTimeout(600); const v = await look(page, ik); return [(await dataOf(page, ik)).set.at, v.time]; };
      await put(page, ik, 'data', { set: { at: 719 }, markAt: null }); await page.waitForTimeout(400);
      const steps = [await arrow('mu'), await arrow('hd')];
      await put(page, ik, 'data', { set: { at: 0 }, markAt: null }); await page.waitForTimeout(400);
      steps.push(await arrow('md'), await arrow('mu'), await arrow('hu'));
      ok(JSON.stringify(steps) === JSON.stringify([[720, '12:00p.m.'], [660, '11:00a.m.'], [1439, '11:59p.m.'], [0, '12:00a.m.'], [60, '1:00a.m.']]),
        `▲ and ▼: 11:59 a.m. ▲ 12:00 p.m., ▼ hour 11:00 a.m.; 12:00 a.m. ▼ 11:59 p.m., ▲ 12:00 a.m., ▲ hour 1:00 a.m. (${JSON.stringify(steps)})`);
      const at = async () => (await look(page, ik)).arrows.map(a => `${a.k}@${Math.round(a.x)},${Math.round(a.y)}`).join(' ');
      await put(page, ik, 'data', { set: { at: 590 }, markAt: null }); await page.waitForTimeout(500);
      const a0 = await at(); await arrow('hu'); const a1 = await at(); await arrow('hu'); await arrow('hu'); const a2 = await at();
      l = await look(page, ik);
      ok(a0.split(' ').length === 4 && a0 === a1 && a1 === a2 && l.arrows.every(a => a.w >= 44 && a.h >= 44), `the arrows never move: 9:50, 10:50, and 12:50 p.m. (${a0} | ${a1} | ${a2})`);
      const ar = k => l.arrows.find(a => a.k === k) || { y: NaN };
      ok(Math.abs(ar('hu').y - ar('mu').y) < 1 && Math.abs(ar('hd').y - ar('md').y) < 1, `the hour and minute arrows line up: ▲ with ▲, ▼ with ▼ (${a2})`);
      // Saved with the board: it's still set after a reload.
      const before = await dataOf(page, ik);
      await page.reload(); await boardUp(page); await connected(page, ik); await page.waitForTimeout(1200);
      l = await look(page, ik);
      ok(JSON.stringify(await dataOf(page, ik)) === JSON.stringify(before) && l.badge === 'Set' && l.time === '12:50p.m.' && near(l.m, 300), `the set time survives a reload (${JSON.stringify(before)}; ${l.time})`);
      // Now: back to the real time, still setting it.
      await frameL(page, ik).locator('#now').click(); await page.waitForTimeout(1200);
      l = await look(page, ik); d = await dataOf(page, ik);
      ok(JSON.stringify(d) === '{"set":{"at":null},"markAt":null}' && l.badge === 'Set' && l.now === 'Now' && l.settable && l.time === '2:50p.m.' && near(l.m, 300), `Now: the real time, and still setting it (${JSON.stringify(d)}; ${l.time}; ${l.badge})`);
      await page.clock.setFixedTime(AT('14:53'));
      ok(await eventually(async () => { const v = await look(page, ik); return v.time === '2:53p.m.' && near(v.m, 318); }, 3000), `and it keeps time: 2:53 (${(await look(page, ik)).time})`);
      ok((await menuOf(page, ik)).includes('| ✓ Choose the time | Snap to 5-minute steps') && (await look(page, ik)).arrows.length === 4, 'the menu still says Choose the time, and the arrows stay');
      // The next drag sets a time again.
      await dragFace(page, ik, 318, 378, 70);
      d = await dataOf(page, ik);
      ok(d && d.set && d.set.at === 903, `the next drag sets a time again: 3:03 (${JSON.stringify(d)})`);
      // Only Set the time ends it.
      await choose(page, ik, 'set');
      l = await look(page, ik); d = await dataOf(page, ik);
      ok(d && d.set === null && !l.badge && !l.now && !l.settable && l.arrows.length === 0 && l.time === '2:53p.m.' && !(await menuOf(page, ik)).includes('5-minute steps'),
        `unchecking Set the time ends it: the real time, no badge, no Now (${JSON.stringify(d)}; ${l.time})`);
      // At the window's default size, Now is finger-sized and the dial stays clear of it and of the badge.
      await choose(page, ik, 'digital');
      await page.evaluate(ik => window.__board21.setRect(ik, { x: 40, y: 40, w: 300, h: 340 }), ik); await page.waitForTimeout(400);
      await choose(page, ik, 'set'); await page.waitForTimeout(400);
      l = await look(page, ik);
      const clear = (b, f) => { const cx = f.x + f.w / 2, cy = f.y + f.h / 2, R = f.w / 2 * 0.965; return Math.hypot(Math.max(b.x - cx, 0, cx - b.r), Math.max(b.y - cy, 0, cy - b.b)) >= R; };
      ok(l.W === 300 && l.nowBox && l.nowBox.h >= 44 && l.nowBox.w >= 44 && clear(l.nowBox, l.ana) && clear(l.badgeBox, l.ana), `at 300 × 300, Now is at least 44 px and the dial is clear of it and of the badge (${JSON.stringify(l.nowBox)}; dial ${JSON.stringify(l.ana)})`);
      await ctx.close();
    });

    // ---- 7. Mark a time.
    await part('Mark a time', async () => {
      const { ctx, page } = await newBoard('10:00');
      const ik = await openClock(page, 600, 600);
      ok(await choose(page, ik, 'mark') && (await confOf(page, ik)).mark === true, 'Mark a time is saved with the Clock');
      await tapFace(page, ik, 90, 60);
      let d = await dataOf(page, ik), wd = await wedgeOf(page, ik);
      ok(d && d.markAt === ms('10:15') && wedgeIs(wd, 0, 90), `a tap at the 3 marks 10:15, and the wedge runs from the minute hand to it (${JSON.stringify(d)}; ${said(wd)})`);
      await page.clock.setFixedTime(AT('10:05')); await page.waitForTimeout(600);
      wd = await wedgeOf(page, ik);
      ok(wedgeIs(wd, 30, 60), `at 10:05 it has shrunk to 10 minutes (${said(wd)})`);
      await page.clock.setFixedTime(AT('10:16')); await page.waitForTimeout(600);
      wd = await wedgeOf(page, ik);
      ok(!!wd && !wd.shown, `after the mark it's gone (${said(wd)})`);
      const order = await F(page, ik, () => { const w = document.querySelector('#analog .mk-w'), n = document.querySelector('#analog .fs-num'), h = document.querySelector('#analog .hand-h'); return !!w && !!n && !!h && !!(w.compareDocumentPosition(n) & 4) && !!(w.compareDocumentPosition(h) & 4); });
      ok(order, 'the wedge is drawn under the numerals and the hands');
      // Following timers.
      await page.clock.setFixedTime(AT('10:20')); await page.waitForTimeout(300);
      await tapFace(page, ik, 270, 60);
      ok((await dataOf(page, ik)).markAt === ms('10:45'), 'the teacher marks 10:45');
      const T1 = await addWin(page, 'timer'); await connected(page, T1);
      await page.evaluate(T1 => window.__board21.setRect(T1, { x: 700, y: 40, w: 380, h: 300 }), T1);
      const setTimer = (ik, s) => page.evaluate(async ([ik, s]) => { const w = window.__board21.state.wins.get(ik); await w.iframe.contentWindow.Board21.save(s); w.post('data', { data: s, reason: 'remote' }); }, [ik, s]);
      await setTimer(T1, { duration: 600000, remaining: 600000, endsAt: ms('10:28') });
      ok(await eventually(async () => wedgeIs(await wedgeOf(page, ik), 120, 48)), `a Timer running to 10:28: the wedge ends at its end (${said(await wedgeOf(page, ik))})`);
      wd = await wedgeOf(page, ik);
      ok(!!wd.warn && Math.abs(wd.warn.span - 6) <= 1 && wd.warn.fill === wd.amber && !!wd.w && Math.abs(wd.w.span - 42) <= 1, `its last minute, its warning, is in the warning color (${said(wd)}; ${wd.warn && wd.warn.fill} vs ${wd.amber})`);
      const T2 = await addWin(page, 'timer'); await connected(page, T2);
      await page.evaluate(T2 => window.__board21.setRect(T2, { x: 700, y: 380, w: 380, h: 300 }), T2);
      await setTimer(T2, { duration: 300000, remaining: 300000, endsAt: ms('10:23') });
      ok(await eventually(async () => wedgeIs(await wedgeOf(page, ik), 120, 18)), `two Timers: it follows the one that ends soonest (${said(await wedgeOf(page, ik))})`);
      await page.evaluate(T2 => window.__board21.closeWin(T2, { quiet: true }), T2);
      await setTimer(T1, { duration: 600000, remaining: 300000, endsAt: null });
      ok(await eventually(async () => wedgeIs(await wedgeOf(page, ik), 120, 150)), `a paused Timer draws nothing: the teacher's mark is back (${said(await wedgeOf(page, ik))})`);
      await setTimer(T1, { duration: 600000, remaining: 600000, endsAt: ms('10:22') });
      ok(await eventually(async () => wedgeIs(await wedgeOf(page, ik), 120, 12)), 'running again: followed');
      await page.clock.setFixedTime(AT('10:23'));
      ok(await eventually(async () => wedgeIs(await wedgeOf(page, ik), 138, 132)), `when it ends, the teacher's mark shows again (${said(await wedgeOf(page, ik))})`);
      // Set mode with a set time: from it to the teacher's mark; timers aren't followed.
      await setTimer(T1, { duration: 600000, remaining: 600000, endsAt: ms('10:28') });
      ok(await eventually(async () => wedgeIs(await wedgeOf(page, ik), 138, 30)), '(the Timer runs to 10:28)');
      await choose(page, ik, 'set');
      await frameL(page, ik).locator('#analog').focus(); await page.keyboard.press('ArrowUp'); await page.waitForTimeout(500);
      wd = await wedgeOf(page, ik);
      ok((await dataOf(page, ik)).set.at === 624 && wedgeIs(wd, 144, 126), `a set time, 10:24: from it to the mark, not to the Timer (${said(wd)})`);
      await frameL(page, ik).locator('#now').click(); await page.waitForTimeout(1200);
      ok(await eventually(async () => wedgeIs(await wedgeOf(page, ik), 138, 30)), `after Now, the real time: the Timer again (${said(await wedgeOf(page, ik))})`);
      await choose(page, ik, 'set');
      // Longer than an hour: the whole ring.
      await setTimer(T1, { duration: 864e5 / 4, remaining: 864e5 / 4, endsAt: ms('12:00') });
      ok(await eventually(async () => { const w = await wedgeOf(page, ik); return !!w && w.full; }), `more than an hour away: the whole ring (${said(await wedgeOf(page, ik))})`);
      // No analog face, no wedge.
      await choose(page, ik, 'digital'); await choose(page, ik, 'analog');
      ok(!(await menuOf(page, ik)).includes('Follow timers') && (await confOf(page, ik)).mark === true, 'digital alone: Follow timers leaves the menu, and stays on for when Analog comes back');
      await ctx.close();
    });

    // ---- 7c. A mark tapped on a set time belongs to that set time.
    await part('Mark a time: on a set time', async () => {
      const { ctx, page } = await newBoard('09:00');
      const ik = await openClock(page, 600, 600);
      await choose(page, ik, 'mark'); await choose(page, ik, 'set');
      await put(page, ik, 'data', { set: { at: 890 }, markAt: null }); await page.waitForTimeout(500);
      await tapFace(page, ik, 60, 60);   // the 10, with the clock set to 2:50 p.m.
      let d = await dataOf(page, ik), wd = await wedgeOf(page, ik);
      ok(!!d && !!d.set && d.set.at === 890 && d.set.mark === 910 && d.markAt === null && wedgeIs(wd, 300, 120),
        `a tap on a set time marks the set time's 3:10, kept with it: the wedge runs 2:50 to 3:10 (${JSON.stringify(d)}; ${said(wd)})`);
      await frameL(page, ik).locator('#analog').focus(); await page.keyboard.press('ArrowUp'); await page.waitForTimeout(500);
      d = await dataOf(page, ik); wd = await wedgeOf(page, ik);
      ok(d.set.at === 891 && d.set.mark === 910 && wedgeIs(wd, 306, 114), `a new set time keeps the mark, and the wedge shrinks (${JSON.stringify(d)}; ${said(wd)})`);
      await choose(page, ik, 'set');
      d = await dataOf(page, ik); wd = await wedgeOf(page, ik);
      ok(!!d && d.set === null && d.markAt === null && !!wd && !wd.shown, `unchecking Set the time: the real 9:00 with no wedge (${JSON.stringify(d)}; ${said(wd)})`);
      // A mark from an earlier day has passed, and a set time doesn't bring it back.
      await choose(page, ik, 'set');
      await put(page, ik, 'data', { set: { at: 600 }, markAt: ms('10:15') - 864e5 }); await page.waitForTimeout(500);
      wd = await wedgeOf(page, ik);
      ok(!!wd && !wd.shown, `yesterday's 10:15 mark, with the clock set to 10:00: no wedge (${said(wd)})`);
      // A mark on the real time still to come shows on a set time, until the set time gets its own. Now drops that one.
      await put(page, ik, 'data', { set: { at: 600 }, markAt: ms('10:15') }); await page.waitForTimeout(500);
      wd = await wedgeOf(page, ik);
      ok(wedgeIs(wd, 0, 90), `today's 10:15 mark, still to come, with the clock set to 10:00: 15 minutes (${said(wd)})`);
      await tapFace(page, ik, 180, 60);
      d = await dataOf(page, ik); wd = await wedgeOf(page, ik);
      ok(d.set.mark === 630 && d.markAt === ms('10:15') && wedgeIs(wd, 0, 180), `a tap on the 6 marks the set time's 10:30 and leaves today's mark (${JSON.stringify(d)}; ${said(wd)})`);
      await frameL(page, ik).locator('#now').click(); await page.waitForTimeout(1200);
      d = await dataOf(page, ik); wd = await wedgeOf(page, ik);
      ok(JSON.stringify(d.set) === '{"at":null}' && d.markAt === ms('10:15') && !!wd && wd.full, `Now drops the set time's mark; today's, 75 minutes away, fills the ring (${JSON.stringify(d)}; ${said(wd)})`);
      await put(page, ik, 'data', { set: { at: 600, mark: 2000 }, markAt: null }); await page.waitForTimeout(400);
      wd = await wedgeOf(page, ik);
      ok(!!wd && !wd.shown, `a bad mark reads as none (${said(wd)})`);
      await ctx.close();
    });

    // ---- 7d. The line at the end of the wedge stays clear of the hour numbers, so it never looks like a hand.
    await part('Mark a time: the line at its end', async () => {
      const { ctx, page } = await newBoard('10:00');
      const ik = await openClock(page, 600, 600);
      await choose(page, ik, 'mark');
      await tapFace(page, ik, 90, 60);   // 10:15, so there's a wedge and a line
      const out = [];
      for (const face of ['simple', 'old', 'old upright', 'teaching']) {
        if (face === 'old upright') await choose(page, ik, 'upright');
        else if (face !== 'simple') await choose(page, ik, 'face:' + face);
        await page.waitForTimeout(300);
        // The line, swept round the dial in 1° steps, against each hour number's ink (measured on a canvas in the same
        // font, so the empty room in a line of text doesn't count).
        const hits = await F(page, ik, () => {
          const svg = document.querySelector('#analog'), e = svg.querySelector('.mk-edge');
          if (!e || getComputedStyle(e).display === 'none') return ['no line'];
          const a = k => +e.getAttribute(k), sw = parseFloat(getComputedStyle(e).strokeWidth) || 0;
          const r1 = Math.hypot(a('x1') - 100, a('y1') - 100) - sw / 2, r2 = Math.hypot(a('x2') - 100, a('y2') - 100) + sw / 2;
          const cv = document.createElement('canvas').getContext('2d');
          cv.textAlign = 'center'; cv.textBaseline = 'middle';
          const nums = Array.from(svg.querySelectorAll('.fs-num, .ro-num, .t-hn')).map(t => {
            const cs = getComputedStyle(t);
            cv.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
            cv.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
            const m = cv.measureText(t.textContent), x = +t.getAttribute('x'), y = +t.getAttribute('y');
            const tf = t.transform.baseVal.consolidate();
            return { t: t.textContent, x0: x - m.actualBoundingBoxLeft, x1: x + m.actualBoundingBoxRight, y0: y - m.actualBoundingBoxAscent, y1: y + m.actualBoundingBoxDescent, inv: tf ? tf.matrix.inverse() : null };
          });
          const out = new Set();
          for (let deg = 0; deg < 360; deg++) {
            const s = Math.sin(deg * Math.PI / 180), c = Math.cos(deg * Math.PI / 180);
            for (let r = r1; r <= r2; r += .5) for (const o of [-sw / 2, 0, sw / 2]) {
              const X = 100 + r * s + o * c, Y = 100 - r * c + o * s;
              for (const n of nums) {
                const q = n.inv ? new DOMPoint(X, Y).matrixTransform(n.inv) : { x: X, y: Y };
                if (q.x > n.x0 && q.x < n.x1 && q.y > n.y0 && q.y < n.y1) out.add(`${n.t} at ${deg}°`);
              }
            }
          }
          return Array.from(out);
        });
        if (hits.length) out.push(`${face}: ${hits.slice(0, 5).join(', ')}${hits.length > 5 ? ` and ${hits.length - 5} more` : ''}`);
      }
      ok(!out.length, `on every face, and with Upright numerals, the line at the wedge's end never touches an hour number${out.length ? ': ' + out.join('; ') : ''}`);
      await ctx.close();
    });

    // ---- 7e. Setting the time with the LED look, side by side: the panel stays clear of Now.
    await part('Set the time with the LED look', async () => {
      const { ctx, page } = await newBoard('14:50');
      const ik = await openClock(page);
      await choose(page, ik, 'digital'); await choose(page, ik, 'led'); await choose(page, ik, 'set');
      const out = [], seen = [];
      for (const [w, h, words] of [[700, 300, false], [360, 220, false], [360, 250, true], [1300, 760, false]]) {
        if (words !== !!(await confOf(page, ik)).words) await choose(page, ik, 'words');
        await size(page, ik, w, h); await page.waitForTimeout(700);
        const g = await F(page, ik, () => {
          const box = el => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; };
          return { W: innerWidth, H: innerHeight, dig: box(document.getElementById('dig')), now: box(document.getElementById('now')), svg: box(document.querySelector('.led-svg')),
            wide: document.getElementById('clock').classList.contains('wide'), arrows: Array.from(document.querySelectorAll('#dig .arrow')).filter(b => b.offsetWidth).length };
        });
        const onPanel = !(g.now.r <= g.dig.x || g.now.x >= g.dig.r || g.now.b <= g.dig.y || g.now.y >= g.dig.b);
        const off = Math.abs((g.svg.x + g.svg.r) / 2 - (g.dig.x + g.dig.r) / 2);
        seen.push(`${w} × ${h}${words ? ' with words' : ''}: panel ${g.dig.y} to ${g.dig.b}, Now to ${g.now.b}`);
        if (g.W !== w || g.H !== h || !g.wide || onPanel || off > 3 || g.dig.b > g.H || g.arrows !== 4)
          out.push(`${w} × ${h}${words ? ' with words' : ''} in ${g.W} × ${g.H}: ${onPanel ? 'Now sits on the panel; ' : ''}${off > 3 ? `the digits are ${Math.round(off)} px off centre; ` : ''}${g.arrows} arrows (panel ${JSON.stringify(g.dig)}, Now ${JSON.stringify(g.now)})`);
      }
      ok(!out.length, `side by side, the LED panel starts below Now, and its digits stay centred (${out.length ? out.join('; ') : seen.join('; ')})`);
      await ctx.close();
    });

    // ---- 8. Quiz.
    await part('Quiz', async () => {
      const { ctx, page } = await newBoard('14:50');
      const ik = await openClock(page, 700, 360);
      ok(!(await menuOf(page, ik)).includes('Read the clock'), 'analog alone: no Read the clock');
      await choose(page, ik, 'digital'); await size(page, ik, 700, 360); await page.waitForTimeout(400);
      ok(await choose(page, ik, 'quiz') && (await confOf(page, ik)).quiz === true, 'Quiz, with both shown');
      let l = await look(page, ik);
      ok(l.q === '?' && l.time === null && l.analog, `the digital clock shows ? (${l.q}, ${l.time})`);
      const tapDigital = async () => { await frameL(page, ik).locator('#readout').click(); await page.waitForTimeout(350); return look(page, ik); };
      l = await tapDigital();
      ok(l.q === null && l.time === '2:50PM', `a tap shows the time (${l.time})`);
      l = await tapDigital();
      ok(l.q === '?' && l.time === null, 'another tap flips it back to ?');
      // On a keyboard: one button in both states, so focus stays on it, and a screen reader hears each label.
      const keys = () => F(page, ik, () => {
        const r = document.getElementById('readout'), q = document.getElementById('q'), a = document.activeElement;
        return { focus: a && a.id, role: r.getAttribute('role'), tab: r.tabIndex, label: r.getAttribute('aria-label'),
          qQuiet: q.getAttribute('aria-hidden') === 'true' && !q.hasAttribute('tabindex') && !q.hasAttribute('role') };
      });
      await frameL(page, ik).locator('#readout').focus();
      let k = await keys();
      ok(k.focus === 'readout' && k.role === 'button' && k.tab === 0 && k.label === 'Show the time' && k.qQuiet, `the keyboard reaches it: a button, “${k.label}” (${JSON.stringify(k)})`);
      await page.keyboard.press('Enter'); await page.waitForTimeout(300);
      l = await look(page, ik); k = await keys();
      ok(l.time === '2:50PM' && k.focus === 'readout' && k.label === 'Hide the time', `Enter shows the time, focus stays, and it says “${k.label}” (${l.time}; ${JSON.stringify(k)})`);
      await page.keyboard.press('Enter'); await page.waitForTimeout(300);
      l = await look(page, ik); k = await keys();
      ok(l.q === '?' && l.time === null && k.focus === 'readout' && k.label === 'Show the time', `Enter again: ? again, “${k.label}” (${JSON.stringify(k)})`);
      await page.keyboard.press('Space'); await page.waitForTimeout(300);
      const sp = (await look(page, ik)).time;
      await page.keyboard.press('Space'); await page.waitForTimeout(300);
      ok(sp === '2:50PM' && (await look(page, ik)).q === '?', `Space flips it too (${sp})`);
      await choose(page, ik, 'words'); await page.waitForTimeout(300);
      l = await look(page, ik);
      ok(l.q === '?' && l.words === null, `Time in words is hidden while it shows ? (${l.words})`);
      l = await tapDigital();
      ok(l.time === '2:50PM' && l.words === 'two fifty p.m.', `and shows with the time (${l.words})`);
      // A new set time asks again, so the hands never give the answer away.
      await choose(page, ik, 'set'); await page.waitForTimeout(300);
      l = await look(page, ik);
      ok(l.time === '2:50PM', 'Set the time alone sets no new time: still shown');
      await frameL(page, ik).locator('#dig .arrow[data-k="mu"]').click(); await page.waitForTimeout(500);
      l = await look(page, ik);
      ok(l.q === '?' && l.words === null, `▲ sets a new time: ? again (${l.q})`);
      l = await tapDigital();
      ok(l.time === '2:51PM', `(shown: ${l.time})`);
      await dragFace(page, ik, 306, 330, 70);
      l = await look(page, ik);
      ok(l.q === '?', `dragging the hands: ? again (${l.q})`);
      // Never saved.
      await tapDigital();
      const d = await dataOf(page, ik), c = await confOf(page, ik);
      ok(d && Object.keys(d).sort().join() === 'markAt,set' && !('revealed' in c) && Object.keys(c).length === 20, `whether it shows ? is never saved (${JSON.stringify(d)})`);
      await page.reload(); await boardUp(page); await connected(page, ik); await page.waitForTimeout(1200);
      l = await look(page, ik);
      ok(l.q === '?', `after a reload: ? (${l.q})`);
      await choose(page, ik, 'analog');
      l = await look(page, ik); k = await keys();
      ok(l.q === null && !!l.time && !(await menuOf(page, ik)).includes('Read the clock') && !k.role && k.tab === -1 && !k.label, `digital alone: no Read the clock, the time shows, and it's no button (${l.time}; ${JSON.stringify(k)})`);
      await ctx.close();
    });

    // ---- 9. Hour hand only, and Time in words.
    await part('Hour hand only and Time in words', async () => {
      const { ctx, page } = await newBoard('10:15');
      const ik = await openClock(page, 500, 500);
      ok(!(await subOf(page, ik, 'look')).includes('Hour hand only'), 'Simple: no Hour hand only');
      await choose(page, ik, 'face:teaching');
      ok(await choose(page, ik, 'hourOnly') && (await confOf(page, ik)).hourOnly === true, 'Teaching: Hour hand only');
      let l = await look(page, ik);
      const minutes = await F(page, ik, () => Array.from(document.querySelectorAll('#analog .t-mn')).filter(t => getComputedStyle(t).display !== 'none').length);
      ok(!l.minuteHand && minutes === 12 && l.analog, `the minute hand is hidden; the minute numbers stay (${minutes})`);
      await choose(page, ik, 'face:simple');
      l = await look(page, ik);
      ok(l.minuteHand && !(await subOf(page, ik, 'look')).includes('Hour hand only'), 'another face: the minute hand is back');
      await choose(page, ik, 'words'); await page.waitForTimeout(300);
      l = await look(page, ik);
      ok(l.words === 'ten fifteen a.m.', `Time in words: “${l.words}” at 10:15`);
      await choose(page, ik, 'set');
      const wordsAt = async at => { await put(page, ik, 'data', { set: { at }, markAt: null }); await page.waitForTimeout(400); return (await look(page, ik)).words; };
      const want = [[615, 'ten fifteen a.m.'], [720, 'noon'], [0, 'midnight'], [1022, 'five oh two p.m.']];
      const got = [];
      for (const [at] of want) got.push(await wordsAt(at));
      ok(JSON.stringify(got) === JSON.stringify(want.map(w => w[1])), `10:15, noon, midnight, and 5:02 (${got.join(' | ')})`);
      await choose(page, ik, 'digital'); await choose(page, ik, 'analog');
      ok(await wordsAt(334) === 'five thirty-four a.m.', 'digital too');
      // With 24-hour time, the hour as its 24-hour number and no part of the day. Without Digital, 24-hour time is off.
      await choose(page, ik, 'hour24');
      const h24 = [await wordsAt(1047)];
      await choose(page, ik, 'analog'); await choose(page, ik, 'digital');
      h24.push(await wordsAt(1047));
      ok(JSON.stringify(h24) === JSON.stringify(['seventeen twenty-seven', 'five twenty-seven p.m.']), `24-hour time: 17:27, then Analog alone (${h24.join(' | ')})`);
      await choose(page, ik, 'digital'); await choose(page, ik, 'hour24'); await choose(page, ik, 'analog');
      await choose(page, ik, 'set');
      await choose(page, ik, 'date'); await choose(page, ik, 'digital');
      l = await look(page, ik);
      ok(!!l.day && !l.analog && !l.digital && l.words === null, `the date alone: no words (${l.day})`);
      await ctx.close();
    });

    // ---- 10. Board history: a set Clock says so, briefly.
    await part('Board history', async () => {
      const { ctx, page } = await newBoard('10:15');
      const lines = await page.evaluate(() => [{ set: { at: 890 }, markAt: null }, { set: { at: 0 }, markAt: null }, { set: { at: null }, markAt: null }, { set: null, markAt: 5 }, { set: { at: 2000 } }, { set: { at: 890, mark: 910 }, markAt: null }].map(d => window.__board21.history.excerptOf(d, 'clock')));
      ok(JSON.stringify(lines) === JSON.stringify(['Set to 2:50 p.m.', 'Set to 12:00 a.m.', '', '', '', 'Set to 2:50 p.m.']), `a set time's line: “Set to 2:50 p.m.”, with its mark too; nothing otherwise (${JSON.stringify(lines)})`);
      await ctx.close();
    });

    // ---- 11. In Русский, on a Friday at 11:58 p.m., the day's widest Time in words: the Teaching face with the words,
    // its part of the day clear of the hands, the words beside and above the date, and a digital time that keeps its
    // size all day. Every word from the table.
    await part('Russian', async () => {
      const { ctx, page } = await newBoard('23:58');
      const ik = await openClock(page, 300, 300);
      await choose(page, ik, 'face:teaching'); await choose(page, ik, 'words');
      ok(await setLanguage(page, ik, 'ru') && page.frames().some(f => f.name() === 'b21-board:clock:1;ru'), 'the Clock switches to Русский from its menu');
      const R = wordsOf('clock', 'ru');
      const seen = () => F(page, ik, () => {
        const w = document.getElementById('words'), sp = w.firstElementChild, wb = w.getBoundingClientRect(), sb = sp ? sp.getBoundingClientRect() : null;
        return { words: w.textContent, ap: document.querySelector('#analog .t-ap').textContent, label: document.getElementById('analog').getAttribute('aria-label'),
          inside: !!sb && sb.left >= wb.left - 0.5 && sb.right <= wb.right + 0.5 && sb.top >= wb.top - 0.5 && sb.bottom <= wb.bottom + 0.5 && sb.left >= 0 && sb.top >= 0 && sb.right <= innerWidth && sb.bottom <= innerHeight,
          px: sp ? parseFloat(getComputedStyle(sp).fontSize) : 0, lines: sp ? sb.height / parseFloat(getComputedStyle(sp).fontSize) : 0, top: [wb.top, wb.bottom, sb && sb.top, sb && sb.bottom],
          size: innerWidth + ' × ' + innerHeight, cut: Board21.__audit().cut, words2: Board21.__words() };
      });
      const phrase = R.t('words.ap', { time: R.t('words.time', { h: R.t('hour.h11'), m: R.t('min.m58') }), ap: R.t('words.evening') }), label = R.t('face.showing', { time: '11:58 ' + R.t('ap.evening') });
      for (const [w, h] of [[300, 300], [140, 140]]) {
        await size(page, ik, w, h); await page.waitForTimeout(500);
        const l = await seen();
        ok(l.words === phrase && l.inside && l.px >= 9 && l.ap === R.t('ap.evening') && l.label === label && !l.cut.length && !l.words2.missing.length && !l.words2.fallback.length,
          `${l.size}: “${phrase}” at ${l.px.toFixed(1)} px, inside its box and the window; ${R.t('ap.evening')} on the face, which reads “${label}”; nothing cut off (${JSON.stringify(l)})`);
      }
      // The part of the day on the Teaching face keeps clear of both hands: no point of a hand, widened by its half-width,
      // inside the word's box.
      await size(page, ik, 300, 300); await page.waitForTimeout(500);
      const clear = async (hhmm, want) => {
        await page.clock.setFixedTime(AT(hhmm)); await page.waitForTimeout(400);
        const [hh, mm] = hhmm.split(':').map(Number);
        const b = await F(page, ik, () => { const t = document.querySelector('#analog .t-ap'), r = t.getBBox(); return { x: r.x, y: r.y, w: r.width, h: r.height, text: t.textContent, px: parseFloat(getComputedStyle(t).fontSize) }; });
        const hits = [];
        for (const [name, deg, len, hw] of [['hour', (hh % 12 + mm / 60) * 30, 49, 3.7], ['minute', mm * 6, 82.5, 2]]) {
          for (let r = 9; r <= len; r++) {
            const x = 100 + r * Math.sin(deg * Math.PI / 180), y = 100 - r * Math.cos(deg * Math.PI / 180);
            if (x > b.x - hw && x < b.x + b.w + hw && y > b.y - hw && y < b.y + b.h + hw) { hits.push(name); break; }
          }
        }
        ok(b.text === R.t(want) && !hits.length, `${hhmm}: ${b.text} keeps clear of the hands (${JSON.stringify(b)}${hits.length ? '; meets the ' + hits.join(' and ') + ' hand' : ''})`);
      };
      await clear('22:30', 'ap.evening');
      await clear('19:06', 'ap.evening');
      // Beside the date, in a wide short window: the words take two lines, from the top of their box, inside it.
      await choose(page, ik, 'date');
      await size(page, ik, 323, 140);
      await page.clock.setFixedTime(AT('23:58')); await page.waitForTimeout(400);
      const d = await F(page, ik, () => ({ day: document.getElementById('day').getBoundingClientRect().left, dial: document.getElementById('analog').getBoundingClientRect().right }));
      const b = await seen();
      ok(d.day >= d.dial - 1 && b.lines > 1.5 && b.top[2] >= b.top[0] - 0.5 && b.top[3] <= b.top[1] + 0.5 && b.px >= 8,
        `323 × 140 with the date beside the dial: the words on two lines at ${b.px.toFixed(1)} px, inside their box, top and bottom (${JSON.stringify({ d, top: b.top, lines: b.lines })})`);
      // Digital and Date, in small windows: the words take two lines where one can't fit across, inside their box.
      await put(page, ik, 'config', Object.assign({}, await confOf(page, ik), { analog: false, digital: true, dateView: true, words: true }));
      for (const [w, h] of [[160, 180], [140, 140]]) {
        await size(page, ik, w, h); await page.waitForTimeout(500);
        const l = await seen();
        ok(l.words === phrase && l.inside && l.px >= 8, `Digital and Date, ${l.size}: “${phrase}” at ${l.px.toFixed(1)} px, inside its box and the window (${JSON.stringify({ top: l.top, lines: l.lines, px: l.px })})`);
      }
      // Digital alone: the time keeps its size as the part of the day changes, at noon and at 6:00 p.m.
      await put(page, ik, 'config', Object.assign({}, await confOf(page, ik), { analog: false, digital: true, dateView: false, words: false }));
      await size(page, ik, 440, 200);
      const time = async (hhmm, ss) => { await page.clock.setFixedTime(AT(hhmm, ss)); await page.waitForTimeout(600); return F(page, ik, () => { const t = document.getElementById('time'); return { w: t.getBoundingClientRect().width, px: parseFloat(getComputedStyle(t).fontSize), text: t.textContent }; }); };
      for (const [a, z] of [['11:59', '12:00'], ['17:59', '18:00']]) {
        const x = await time(a, '50'), y = await time(z, '10');
        ok(Math.abs(x.w - y.w) <= 0.5 && Math.abs(x.px - y.px) <= 0.5, `digital alone, ${x.text} to ${y.text}: the time keeps its size (${x.px.toFixed(1)} → ${y.px.toFixed(1)} px, ${x.w.toFixed(1)} → ${y.w.toFixed(1)} px wide)`);
      }
      await ctx.close();

      // The smallest window: in Russian or Spanish, the time, its part of the day, and the date read as big as English's
      // in English's smallest window. English keeps its smallest, and a Russian window keeps its saved size.
      const words = (p, ik) => F(p, ik, () => {
        const z = Board21.context.window.zoom, px = s => { const e = document.querySelector(s); return e && e.getClientRects().length && !e.closest('[hidden]') ? parseFloat(getComputedStyle(e).fontSize) * z : 0; };
        return { size: [innerWidth, innerHeight], time: px('#time'), ap: px('.pd-ap'), stack: px('#weekday') > 0, date: [px('#weekday'), px('#monthday'), px('#year')], line: px('#line') };
      });
      // Choose the time with Analog and Digital, asked for 360 × 220: on a Chromebook at 10:36 p.m., and at zoom 1 at 11:36 a.m.
      for (const [cb, at] of [[true, '22:36'], [false, '11:36']]) {
        const c = cb ? await browser.newContext({ viewport: { width: 1366, height: 768 }, timezoneId: 'America/Chicago', locale: 'en-US' }) : null;
        const b = cb ? { ctx: c, page: await c.newPage() } : await newBoard(at);
        if (cb) { b.page.on('pageerror', e => errors.push(e.message)); await b.page.clock.setFixedTime(AT(at)); await b.page.goto(BASE); await boardUp(b.page); }
        const where = cb ? 'Chromebook' : 'zoom 1', k = await openClock(b.page);
        const [hh, mm] = at.split(':').map(Number);
        await put(b.page, k, 'config', Object.assign({}, await confOf(b.page, k), { analog: true, digital: true, dateView: false, words: false, face: 'simple' }));
        await put(b.page, k, 'data', { set: { at: hh * 60 + mm }, markAt: null });
        await size(b.page, k, 360, 220); await b.page.waitForTimeout(600);
        const en = await words(b.page, k);
        ok(en.size.join() === '360,220' && en.time > 0, `${where}, English: Choose the time with Analog and Digital keeps its smallest, 360 × 220 (${JSON.stringify(en)})`);
        await setLanguage(b.page, k, 'ru');
        await size(b.page, k, 360, 220); await b.page.waitForTimeout(600);
        const ru = await words(b.page, k), rect = await b.page.evaluate(k => Object.assign({}, window.__board21.state.insts.get(k).rect), k);
        ok(ru.size[0] > 360 && ru.size[1] > 220 && ru.time >= en.time - 0.05 && ru.ap >= en.ap - 0.05 && rect.w === 360,
          `${where}, Русский at ${at}, asked for 360 × 220: the window grows to ${ru.size.join(' × ')}, its time ${ru.time.toFixed(1)} px and part of the day ${ru.ap.toFixed(1)} px on the screen, as English's ${en.time.toFixed(1)} and ${en.ap.toFixed(1)}, and its saved size stays (${JSON.stringify(rect)})`);
        await b.ctx.close();
      }
      // Digital and Date, asked for 140 × 140: English's date is a stack. Spanish at 11:36 a.m. and Russian at 10:36 p.m.
      {
        const b = await newBoard('11:36'), k = await openClock(b.page);
        await put(b.page, k, 'config', Object.assign({}, await confOf(b.page, k), { analog: false, digital: true, dateView: true, words: false }));
        await size(b.page, k, 140, 140); await b.page.waitForTimeout(600);
        const en = await words(b.page, k);
        ok(en.size.join() === '140,140' && en.stack, `English: Digital and Date keeps its smallest, 140 × 140, with the date as a stack (${JSON.stringify(en)})`);
        for (const [lang, at] of [['es', '11:36'], ['ru', '22:36']]) {
          await b.page.clock.setFixedTime(AT(at));
          await setLanguage(b.page, k, lang);
          await size(b.page, k, 140, 140); await b.page.waitForTimeout(600);
          const l = await words(b.page, k);
          ok(l.size[0] > 140 && l.size[1] > 140 && l.stack && l.date.every((v, i) => v >= en.date[i] - 0.05),
            `${lang} at ${at}, Digital and Date asked for 140 × 140: the window grows to ${l.size.join(' × ')}, and the date is a stack as big as English's (${l.date.map(v => v.toFixed(1)).join(', ')} px; English ${en.date.map(v => v.toFixed(1)).join(', ')})`);
        }
        await b.ctx.close();
      }
    });

    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  // Set the clock: the digital clock shows a time, and students drag the hands to match it, at a Level. It checks live,
  // and the hands stay where the students left them. With the dateView helpers at the top of this file.
  ['Clock: Set the clock (New time at each Level, a live match, hands that stay, Choose the time, Sound, and next to Read the clock and Follow timers)', async (browser) => {
    const { errors, part, frameL, F, connected, menuOf, choose, subOf, confOf, size, put, newBoard, openClock } = dateView(browser);
    const AT = '2026-11-20T14:50:00-06:00';   // a Friday at 2:50 p.m. in Chicago
    const LEVELS = [['hours', 60], ['half', 30], ['quarter', 15], ['five', 5], ['any', 1]];
    const dataOf = (p, ik) => p.evaluate(ik => window.__board21.state.data.get(ik) || null, ik);
    // Counts, in every frame, the sounds a page starts (AudioContexts) and the notes it plays.
    const AUDIO_SPY = () => {
      if (!window.AudioContext) return;
      window.__audio = 0; window.__notes = 0;
      const A = window.AudioContext, base = (window.BaseAudioContext || A).prototype, f = base.createOscillator;
      window.AudioContext = class extends A { constructor(o) { super(o); window.__audio++; } };
      base.createOscillator = function () { window.__notes++; return f.apply(this, arguments); };
    };
    // What the window shows: the time to match, whether it's green, the ✓ on the rim, New time and whether it's lit, the
    // hands' angles, whether the minute hand shows, the Teaching face's a.m. or p.m., Follow timers' wedge, what a screen
    // reader hears, and Choose the time's arrows, badge, and Now. Time in words, whether it's green, and the Simple face's
    // rim. Every ▲ and ▼ that shows anywhere (all), whether each is right above or below the time (around), whether
    // New time is under the words (under), and whether its lit pulse is running (pulse).
    const seen = (p, ik) => F(p, ik, () => {
      const q = s => document.querySelector(s);
      const vis = el => !!el && !el.closest('[hidden]') && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none';
      const rot = el => { const m = /rotate\(\s*([-\d.]+)/.exec((el && el.getAttribute('transform')) || ''); return m ? Math.round(+m[1] * 10) / 10 : 0; };
      const probe = v => { const i = document.createElement('i'); i.style.color = v; document.body.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
      const t = q('#time'), b = q('#newtime'), ok = q('#analog .ok-badge'), green = probe('var(--b21-success)'), w = q('#words'), rim = q('#analog .fs-face');
      const shown = Array.from(document.querySelectorAll('.arrow')).filter(vis).map(a => a.getBoundingClientRect()), tr = vis(t) && t.getBoundingClientRect();
      const text = vis(w) && w.firstChild ? (() => { const g = document.createRange(); g.selectNodeContents(w.firstChild); return g.getBoundingClientRect(); })() : null;
      return { time: vis(t) ? t.textContent : null, green: !!t && [t, ...t.querySelectorAll('span')].every(e => getComputedStyle(e).color === green),
        check: !!ok && +getComputedStyle(ok).opacity > .9, button: vis(b) ? b.textContent : null, lit: !!b && b.classList.contains('lit'),
        h: rot(q('#analog .hand-h')), m: rot(q('#analog .hand-m')), mh: vis(q('#analog .hand-m')), ap: vis(q('#analog .t-ap')) ? q('#analog .t-ap').textContent : null,
        wedge: ['.mk-w', '.mk-full', '.mk-warn'].some(c => vis(q('#analog ' + c))), said: q('#sr').textContent,
        label: q('#analog').getAttribute('aria-label'), valuetext: q('#analog').getAttribute('aria-valuetext'), q: vis(q('#q')),
        arrows: Array.from(document.querySelectorAll('#dig .arrow')).filter(vis).length, badge: vis(q('#badge')), now: vis(q('#now')),
        words: vis(w) ? w.textContent : null, wgreen: vis(w) && w.firstChild && getComputedStyle(w.firstChild).color === green,
        rim: !!rim && getComputedStyle(rim).stroke === green, all: shown.length,
        around: !!tr && shown.length > 0 && shown.every(a => a.left < tr.right && a.right > tr.left && (a.bottom <= tr.top + 1 || a.top >= tr.bottom - 1)),
        under: !!text && vis(b) && b.getBoundingClientRect().top >= text.bottom, pulse: !!b && b.getAnimations().some(a => a.animationName === 'lit' && a.playState === 'running') };
    });
    const mins = s => { const [h, m] = String(s).split(':').map(Number); return (h % 12) * 60 + m; };   // 4:30 → 270
    // The next new time, as the Level's step picks it: Math.random lands on that step.
    const nextIs = (p, ik, level, at) => F(p, ik, (html, [step, at]) => { const v = (at / step + .5) / (720 / step); Math.random = () => v; }, [LEVELS.find(l => l[0] === level)[1], at]);
    const newTime = async (p, ik) => { await frameL(p, ik).locator('#newtime').click(); await p.waitForTimeout(600); return seen(p, ik); };
    // A point on the face, r of its 100 units out at deg degrees (0 is 12 o'clock), and a drag along the rim, as a mouse does it.
    const faceAt = async (p, ik) => {
      const b = await frameL(p, ik).locator('#analog').boundingBox(), s = b.width / 200, cx = b.x + b.width / 2, cy = b.y + b.height / 2;
      return (deg, r) => [cx + r * s * Math.sin(deg * Math.PI / 180), cy - r * s * Math.cos(deg * Math.PI / 180)];
    };
    const dragFace = async (p, ik, from, to, r) => {
      const at = await faceAt(p, ik);
      await p.mouse.move(...at(from, r)); await p.mouse.down();
      const n = Math.max(2, Math.ceil(Math.abs(to - from) / 3));
      for (let i = 1; i <= n; i++) await p.mouse.move(...at(from + (to - from) * i / n, r));
      await p.mouse.up(); await p.waitForTimeout(800);
    };
    const start = async (o = {}) => {
      const b = await newBoard(AT, o), ik = await openClock(b.page, 520, 360);
      await choose(b.page, ik, 'digital');
      return Object.assign(b, { ik });
    };

    // ---- 1. A new time at each Level, on its step, and the hands stay where they are. They start where the clock showed.
    await part('New time at each Level', async () => {
      const { ctx, page, ik } = await start();
      const before = await seen(page, ik);
      await choose(page, ik, 'setClock');
      let s = await seen(page, ik), c = await confOf(page, ik);
      ok(c.setClock === true && c.level === 'hours' && c.sound === true && s.button === 'New time' && s.h === before.h && s.m === before.m && s.h === 85 && s.m === 300,
        `Set the clock comes on at Hours with Sound on; New time shows, and the hands start at 2:50, where the clock showed (${JSON.stringify({ c, s, before: [before.h, before.m] })})`);
      ok(s.label === `Set the clock to ${s.time}. Drag a hand or use the arrow keys.` && s.valuetext === '2:50', `a screen reader hears “${s.label}” and “${s.valuetext}”`);
      const off = [];
      for (const [level, step] of LEVELS) {
        if (level !== 'hours') await choose(page, ik, 'lv:' + level);
        const got = [mins((await seen(page, ik)).time)];
        for (let i = 0; i < 10; i++) {
          s = await newTime(page, ik);
          got.push(mins(s.time));
          if (s.h !== 85 || s.m !== 300) off.push(`${level}: the hands moved to ${s.h}°, ${s.m}°`);
        }
        const c = await confOf(page, ik);
        if (c.level !== level || got.some(g => g % step) || got.some((g, i) => i && g === got[i - 1]) || got.includes(170) || (level === 'any' && got.every(g => g % 5 === 0)))
          off.push(`${level}: ${got.join(', ')} (saved ${c.level})`);
      }
      s = await seen(page, ik);
      ok(!off.length, `New time at Hours, Half hours, Quarter hours, 5 minutes, and Any minute: each a time on its step, never the one before nor where the hands are, and the hands stay${off.length ? ': ' + off.join('; ') : ''}`);
      ok(s.said === `Set the clock to ${s.time}.`, `after New time a screen reader hears “${s.said}”`);
      // A change from another window, tab, or device: a new Level gives a new time at it. Anything else keeps the time.
      await nextIs(page, ik, 'any', 277); await newTime(page, ik);
      const c0 = await confOf(page, ik);
      await put(page, ik, 'config', Object.assign({}, c0, { sound: false })); await page.waitForTimeout(500);
      const kept = (await seen(page, ik)).time;
      await put(page, ik, 'config', Object.assign({}, c0, { sound: false, level: 'hours' })); await page.waitForTimeout(600);
      s = await seen(page, ik);
      ok(kept === '4:37' && mins(s.time) % 60 === 0 && s.said === `Set the clock to ${s.time}.`,
        `from another window, Sound keeps 4:37, and Hours gives a new time on the hour (${kept}, then ${s.time}, “${s.said}”)`);
      await ctx.close();
    });

    // ---- 2. A drag that settles on the time asked matches; a step off doesn't. Then Choose the time sets the time to match.
    await part('A match', async () => {
      const { ctx, page, ik } = await start();
      await choose(page, ik, 'setClock'); await choose(page, ik, 'lv:half');
      await nextIs(page, ik, 'half', 270);
      let s = await newTime(page, ik);
      ok(s.time === '4:30' && !s.green && !s.check && !s.lit, `4:30 to match, not yet (${JSON.stringify(s)})`);
      // 2:50 to 4:31½, the minute hand dragged round: on letting go the hands settle on 4:30, the nearest 5 minutes.
      await dragFace(page, ik, 300, 300 + 101.5 * 6, 70);
      s = await seen(page, ik);
      ok(s.m === 180 && s.h === 135 && s.green && s.check && s.lit && s.said === 'Yes! The clock shows 4:30.' && s.valuetext === '4:30',
        `the hands settle on 4:30: the time turns green, a ✓ shows, New time lights up, and a screen reader hears “${s.said}” (${JSON.stringify(s)})`);
      await dragFace(page, ik, 180, 210, 70);
      s = await seen(page, ik);
      ok(s.m === 210 && !s.green && !s.check && !s.lit && s.said === '' && s.valuetext === '4:35', `a step off, 4:35: no match (${JSON.stringify(s)})`);
      const d = await dataOf(page, ik);
      ok(d === null || JSON.stringify(d) === '{"set":null,"markAt":null}', `the time to match, the hands, and a match are never saved (${JSON.stringify(d)})`);
      // Choose the time: ▲ and ▼ set the time to match. The hands stay the students'.
      await choose(page, ik, 'set');
      s = await seen(page, ik);
      ok(s.arrows === 4 && !s.badge && !s.now && s.m === 210 && s.time === '4:30', `Choose the time: ▲ and ▼ around the time to match, no Set badge or Now, and the hands stay at 4:35 (${JSON.stringify(s)})`);
      await frameL(page, ik).locator('#dig .arrow[data-k="mu"]').click(); await page.waitForTimeout(700);
      s = await seen(page, ik);
      ok(s.time === '4:35' && s.green && s.check && s.lit && s.m === 210, `▲ on the minutes: 4:35, which the hands show, so it matches (${JSON.stringify(s)})`);
      await frameL(page, ik).locator('#dig .arrow[data-k="hu"]').click(); await page.waitForTimeout(700);
      s = await seen(page, ik);
      ok(s.time === '5:35' && !s.green && s.m === 210 && s.said === 'Set the clock to 5:35.', `▲ on the hours: 5:35, and a screen reader hears “${s.said}” (${JSON.stringify(s)})`);
      await ctx.close();
    });

    // ---- 3. Sound: off plays nothing; on, a match plays a chime.
    await part('Sound', async () => {
      const { ctx, page, ik } = await start();
      await F(page, ik, AUDIO_SPY);
      await choose(page, ik, 'setClock'); await choose(page, ik, 'sound'); await choose(page, ik, 'set');
      const sound = () => F(page, ik, () => [window.__audio, window.__notes]);
      // (The time to match two steps from the hands, 2:50, so two taps on ▼ make a match.)
      const match = async () => {
        await nextIs(page, ik, 'hours', 180); await newTime(page, ik);
        for (const k of ['md', 'md']) { await frameL(page, ik).locator(`#dig .arrow[data-k="${k}"]`).click(); await page.waitForTimeout(500); }
        return seen(page, ik);
      };
      let s = await match(), n = await sound();
      ok((await confOf(page, ik)).sound === false && s.check && n[0] === 0 && n[1] === 0, `Sound off: a match plays nothing (${JSON.stringify({ check: s.check, audio: n })})`);
      await choose(page, ik, 'sound');
      s = await match(); n = await sound();
      ok(s.check && n[1] >= 2, `Sound on: a match plays a chime (${JSON.stringify({ check: s.check, audio: n })})`);
      await ctx.close();
    });

    // ---- 4. Read the clock and Set the clock are never on together. Follow timers' wedge goes under Set the clock, and a
    // tap marks nothing. A reload keeps Set the clock and its Level.
    await part('Read the clock, Follow timers, and a reload', async () => {
      const { ctx, page, ik } = await start();
      // (A teacher's mark at half past, with Follow timers: the wedge shows.)
      await choose(page, ik, 'mark');
      await page.mouse.click(...(await faceAt(page, ik))(180, 60)); await page.waitForTimeout(400);
      const mark = (await dataOf(page, ik) || {}).markAt, wedge = (await seen(page, ik)).wedge;
      await choose(page, ik, 'setClock'); await choose(page, ik, 'lv:quarter');
      await page.mouse.click(...(await faceAt(page, ik))(90, 60)); await page.waitForTimeout(400);
      let c = await confOf(page, ik), s = await seen(page, ik);
      ok(mark > 0 && wedge && !s.wedge && (await dataOf(page, ik)).markAt === mark,
        `Set the clock: Follow timers' wedge goes, and a tap on the face marks nothing (${JSON.stringify({ mark, wedge, now: s.wedge, saved: await dataOf(page, ik) })})`);
      await choose(page, ik, 'quiz');
      c = await confOf(page, ik); s = await seen(page, ik);
      ok(c.quiz && !c.setClock && s.q && !s.button, `Read the clock turns Set the clock off: ? shows, and no New time (${JSON.stringify(c)})`);
      await choose(page, ik, 'setClock');
      c = await confOf(page, ik); s = await seen(page, ik);
      ok(!c.quiz && c.setClock && !s.q && s.button === 'New time', `and Set the clock turns Read the clock off (${JSON.stringify(c)})`);
      await page.reload(); await boardUp(page); await connected(page, ik); await page.waitForTimeout(1200);
      c = await confOf(page, ik); s = await seen(page, ik);
      ok(c.setClock && c.level === 'quarter' && s.button === 'New time', `after a reload: Set the clock at Quarter hours (${JSON.stringify({ c, s })})`);
      await ctx.close();
    });

    // ---- 5. The Teaching face: Hour hand only is greyed, so both hands show and students can match by eye. No a.m. or
    // p.m. on the face, as the time to match has none.
    await part('The Teaching face', async () => {
      const { ctx, page, ik } = await start();
      await choose(page, ik, 'face:teaching'); await choose(page, ik, 'hourOnly'); await choose(page, ik, 'setClock');
      const lk = await subOf(page, ik, 'look'), was = await seen(page, ik);
      ok(lk.includes('✓ Hour hand only (off)') && was.mh, `Hour hand only is greyed in Look ›, and the minute hand shows (${lk}; minute hand ${was.mh})`);
      // (The minute hand dragged back 3 hours, across 12: 2:50 to 11:50.)
      await dragFace(page, ik, 300, 300 - 180 * 6, 70);
      const s = await seen(page, ik);
      ok(was.ap === null && s.ap === null && s.valuetext === '11:50', `no a.m. or p.m. on the face, before or after the hands cross 12 (${was.ap}, then ${s.ap} at ${s.valuetext})`);
      await ctx.close();
    });

    // ---- 6. Nothing cut off or overlapping, with and without Choose the time's arrows: the smallest window, 520 × 360,
    // and filling the board.
    await part('Fits', async () => {
      const { ctx, page, ik } = await start();
      await choose(page, ik, 'setClock');
      const fits = () => F(page, ik, () => {
        const box = el => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
        const hit = (a, b) => a.x < b.r - 1 && b.x < a.r - 1 && a.y < b.b - 1 && b.y < a.b - 1, inWin = a => a.x >= -1 && a.y >= -1 && a.r <= innerWidth + 1 && a.b <= innerHeight + 1;
        // (The time's box is its digits' em box: digits have no part above or below it.)
        const t = box(document.getElementById('time')), b = box(document.getElementById('newtime')), d = box(document.getElementById('analog'));
        const arrows = Array.from(document.querySelectorAll('#dig .arrow')).filter(a => a.offsetWidth).map(box);
        const bad = [];
        if (!inWin(t) || !inWin(b) || arrows.some(a => !inWin(a))) bad.push('past the window');
        if (hit(t, b) || hit(t, d) || hit(b, d)) bad.push('the time, New time, and the dial overlap');
        if (arrows.some(a => hit(a, t) || hit(a, b) || hit(a, d)) || arrows.some((a, i) => arrows.some((c, j) => i < j && hit(a, c)))) bad.push('an arrow overlaps');
        if (b.h < 44 || arrows.some(a => a.w < 44)) bad.push('smaller than a finger');
        // The time, its arrows, and New time sit together: New time less than its own height below them.
        const gap = b.y - Math.max(t.b, ...arrows.map(a => a.b));
        if (gap > b.h) bad.push(`New time ${Math.round(gap)} px below the time`);
        return { size: innerWidth + ' × ' + innerHeight, bad: bad.concat(Board21.__audit().cut.map(c => 'cut off: ' + c)), time: Math.round(t.h), button: Math.round(b.h), gap: Math.round(gap), arrows: arrows.length };
      });
      const out = [], all = [];
      for (const pick of [false, true]) {
        if (pick) await choose(page, ik, 'set');
        for (const where of ['smallest', '520 × 360', 'filling the board']) {
          if (where === 'filling the board') { await page.evaluate(ik => window.__board21.setMaximized(ik, true), ik); await page.waitForTimeout(800); }
          else await size(page, ik, where === 'smallest' ? 200 : 520, where === 'smallest' ? 140 : 360);
          const f = await fits();
          all.push(`${where}${pick ? ' with ▲ and ▼' : ''}: ${f.size}, time ${f.time} px, New time ${f.button} px, ${f.gap} px below`);
          if (f.bad.length || f.arrows !== (pick ? 4 : 0)) out.push(`${where}${pick ? ' with ▲ and ▼' : ''}: ${JSON.stringify(f)}`);
          if (where === 'filling the board') { await page.evaluate(ik => window.__board21.setMaximized(ik, false), ik); await page.waitForTimeout(600); }
        }
      }
      ok(!out.length, `the time, New time, the dial, and the arrows fit without overlapping, stay at least 44 px, and sit together (${out.length ? out.join('; ') : all.join('; ')})`);
      await ctx.close();
    });

    // ---- 7. Analog and Words, no Digital: the time to match in words, with New time under it. A match turns the rim and
    // the words green, with a ✓, and lights New time. New time gives a new time, in words. A reload keeps it running.
    await part('Analog and Words', async () => {
      const { ctx, page } = await newBoard(AT), ik = await openClock(page);
      await choose(page, ik, 'words'); await nextIs(page, ik, 'hours', 240); await choose(page, ik, 'setClock');
      let s = await seen(page, ik);
      ok(s.words === 'four o’clock' && s.button === 'New time' && s.under && !s.time && !s.check && !s.lit && s.label === 'Set the clock to 4:00. Drag a hand or use the arrow keys.',
        `Set the clock: the time to match in words, four o’clock, with New time under it (${JSON.stringify(s)})`);
      if (!s.button) { await ctx.close(); return; }   // (not running: nothing more to check)
      await nextIs(page, ik, 'half', 270); await choose(page, ik, 'lv:half');
      await dragFace(page, ik, 300, 300 + 101.5 * 6, 70);
      s = await seen(page, ik);
      ok(s.words === 'four thirty' && s.m === 180 && s.h === 135 && s.rim && s.check && s.wgreen && s.lit && s.said === 'Yes! The clock shows 4:30.',
        `four thirty, and the hands dragged to it: the rim and the words turn green, a ✓ shows, and New time lights up (${JSON.stringify(s)})`);
      await nextIs(page, ik, 'half', 450);
      s = await newTime(page, ik);
      ok(s.words === 'seven thirty' && !s.wgreen && !s.check && !s.lit && s.said === 'Set the clock to 7:30.', `New time: a new time in words, seven thirty (${JSON.stringify(s)})`);
      await page.reload(); await boardUp(page); await connected(page, ik); await page.waitForTimeout(1200);
      const c = await confOf(page, ik); s = await seen(page, ik);
      ok(c.setClock && c.words && !c.digital && s.button === 'New time' && s.under && /^Set the clock to /.test(s.label || ''), `after a reload: still Set the clock, in words (${JSON.stringify({ c, s })})`);
      await ctx.close();
    });

    // ---- 8. With Digital and Words, Digital off keeps Set the clock going: the same time to match, hands, and match.
    // New time stays lit, with no second pulse. Words off too ends it. Words on starts it again, with a new time.
    await part('Digital off and on', async () => {
      const { ctx, page, ik } = await start();
      await choose(page, ik, 'words'); await choose(page, ik, 'setClock'); await choose(page, ik, 'lv:half');
      await nextIs(page, ik, 'half', 270); await newTime(page, ik);
      await dragFace(page, ik, 300, 300 + 101.5 * 6, 70);
      const a = await seen(page, ik);
      ok(a.time === '4:30' && a.words === 'four thirty' && a.green && a.wgreen && a.check && a.lit, `with Digital, a match turns the words green too (${JSON.stringify(a)})`);
      await F(page, ik, () => document.getElementById('newtime').getAnimations().forEach(a => a.finish()));   // (its pulse ends, as 3 s later)
      await choose(page, ik, 'digital');
      let s = await seen(page, ik);
      ok(!s.time && s.words === 'four thirty' && s.h === a.h && s.m === a.m && s.rim && s.check && s.wgreen && s.lit && !s.pulse && s.button === 'New time',
        `Digital off: the same time to match, the same hands, and still a match, with New time lit and no new pulse (${JSON.stringify(s)})`);
      await choose(page, ik, 'digital');
      s = await seen(page, ik);
      ok(s.time === '4:30' && s.words === 'four thirty' && s.h === a.h && s.m === a.m && s.green && s.check && s.lit && !s.pulse, `Digital on again: the same (${JSON.stringify(s)})`);
      await choose(page, ik, 'digital'); await choose(page, ik, 'words');
      s = await seen(page, ik);
      ok((await confOf(page, ik)).setClock === true && !s.button && !s.check && !s.words && !/^Set the clock/.test(s.label || ''), `then Words off: Set the clock ends, and New time goes (${JSON.stringify(s)})`);
      await nextIs(page, ik, 'half', 450); await choose(page, ik, 'words');
      s = await seen(page, ik);
      ok(s.button === 'New time' && s.words === 'seven thirty' && !s.check, `Words on: it starts again, with a new time (${JSON.stringify(s)})`);
      await ctx.close();
    });

    // ---- 9. Choose the time, then Digital off: no ▲ or ▼ anywhere, and the time to match stays. Digital on: they come back.
    await part('Choose the time without Digital', async () => {
      const { ctx, page, ik } = await start();
      await choose(page, ik, 'words'); await choose(page, ik, 'setClock'); await choose(page, ik, 'set');
      const a = await seen(page, ik);
      await choose(page, ik, 'digital');
      let s = await seen(page, ik);
      ok(a.all === 4 && a.around && s.all === 0 && s.words === a.words && s.button === 'New time', `Digital off: no ▲ or ▼, and the same time to match (${a.words}; ${JSON.stringify(s)})`);
      await choose(page, ik, 'digital');
      s = await seen(page, ik);
      ok(s.all === 4 && s.around && s.time === a.time, `Digital on: ▲ and ▼ around the same time (${a.time}; ${JSON.stringify(s)})`);
      await ctx.close();
    });

    // ---- 10. Analog and Words: the words and New time inside the window, clear of the dial, the date, and each other,
    // and the words at least 12 px. The smallest window and filling the board at 1366 × 768, where they stay clear of
    // the board's buttons in the bottom corners too. Ukrainian's smallest. Russian with the date, at its smallest and
    // wide. Each with its language's widest words, at Any minute.
    await part('Fits, in words', async () => {
      const fits = (page, ik) => F(page, ik, () => {
        const box = r => ({ x: r.left, y: r.top, r: r.right, b: r.bottom });
        const hit = (a, b) => a.x < b.r - 1 && b.x < a.r - 1 && a.y < b.b - 1 && b.y < a.b - 1, inWin = a => a.x >= -1 && a.y >= -1 && a.r <= innerWidth + 1 && a.b <= innerHeight + 1;
        const ink = el => { if (!el || el.closest('[hidden]') || !el.getClientRects().length) return null; const g = document.createRange(); g.selectNodeContents(el); return box(g.getBoundingClientRect()); };
        const w = document.getElementById('words'), g = document.createRange();
        if (w.firstChild) g.selectNodeContents(w.firstChild);
        const t = box(g.getBoundingClientRect()), b = box(document.getElementById('newtime').getBoundingClientRect()), d = box(document.getElementById('analog').getBoundingClientRect());
        const y = ink(document.getElementById('stack')) || ink(document.getElementById('line'));
        const i = Board21.context && Board21.context.window, c = i && i.maximized && i.corners, H = innerHeight, W = innerWidth;
        const low = c && c.height > 0 ? [[0, H - c.height, c.left, H], [W - c.right, H - c.height, W, H]].filter(k => k[2] > k[0]).map(k => ({ x: k[0], y: k[1], r: k[2], b: k[3] })) : [];
        const bad = [], fs = parseFloat(getComputedStyle(w).fontSize);
        if (!inWin(t) || !inWin(b) || b.r - b.x < 1) bad.push('past the window, or no New time');
        if (hit(t, b) || hit(t, d) || hit(b, d) || b.y < t.b) bad.push('the words, New time, and the dial overlap, or New time is over the words');
        if (y && [t, b, d].some(k => hit(k, y))) bad.push('the date overlaps');
        if (low.some(k => hit(k, t) || hit(k, b))) bad.push('under the board’s buttons');
        if (!(fs >= 12)) bad.push(`words ${fs} px`);
        return { size: W + ' × ' + H, bad: bad.concat(Board21.__audit().cut.map(c => 'cut off: ' + c)), words: w.textContent, fs: Math.round(fs), corners: low.length };
      });
      // The time to match: the language's widest words at Any minute.
      const widest = (page, ik) => F(page, ik, () => {
        const s = document.createElement('span');
        Object.assign(s.style, { position: 'fixed', whiteSpace: 'nowrap', fontSize: '20px', fontWeight: getComputedStyle(document.getElementById('words')).fontWeight });
        document.body.append(s);
        let best = 0, at = 0;
        for (let g = 0; g < 720; g++) { s.textContent = inWords(Math.floor(g / 60), g % 60, Board21.t, false, true); const w = s.getBoundingClientRect().width; if (w > best) { best = w; at = g; } }
        s.remove();
        return at;
      });
      const out = [], all = [];
      for (const [lang, date, wheres] of [['en', false, ['smallest', 'filling the board']], ['uk', false, ['smallest']], ['ru', true, ['smallest', '1000 × 300']]]) {
        const { ctx, page } = await newBoard(AT, { viewport: { width: 1366, height: 768 }, lang: lang === 'en' ? undefined : lang }), ik = await openClock(page);
        await choose(page, ik, 'words'); if (date) await choose(page, ik, 'date');
        await choose(page, ik, 'setClock'); await choose(page, ik, 'lv:any');
        if ((await seen(page, ik)).button) { await nextIs(page, ik, 'any', await widest(page, ik)); await newTime(page, ik); }
        for (const where of wheres) {
          if (where === 'filling the board') { await page.evaluate(ik => window.__board21.setMaximized(ik, true), ik); await page.waitForTimeout(800); }
          else if (where === 'smallest') await size(page, ik, 100, 100);
          else await size(page, ik, 1000, 300);
          const f = await fits(page, ik);
          all.push(`${lang}${date ? ' with the date' : ''}, ${where}: ${f.size}, “${f.words}” at ${f.fs} px`);
          if (f.bad.length || (where === 'filling the board' && !f.corners)) out.push(`${lang}, ${where}: ${JSON.stringify(f)}`);
        }
        await ctx.close();
      }
      ok(!out.length, `the words and New time fit, clear of the dial, each other, and the board’s buttons, and the words are at least 12 px (${out.length ? out.join('; ') : all.join('; ')})`);
    });

    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  // Release 2026.11.24-6: the Clock's Date view. Show has Analog, Digital, and Date, in any mix, and one always stays
  // on. The date goes beside the clocks, under them, or under the digital time beside the dial, as a stack (the weekday;
  // the month and day; the year) or one line, wherever the clocks stay biggest. With room to spare it grows. The time
  // always leads.
  // The suites below share dateView, at the top of this file.
  ['Clock: the Date view, the Show menu, places and sizes, looks, and saved settings', async (browser) => {
    const { errors, part, frameL, F, connected, menuOf, showOf, choose, subOf, confOf, ratioOf, size, put, FRI, WED, newBoard, openClock, NAME, mix, look, clashes, said } = dateView(browser);

    // ---- 1. Show: Analog, Digital, and Date, in any mix.
    await part('Show', async () => {
      const { ctx, page } = await newBoard(FRI);
      const ik = await openClock(page);
      const m0 = await menuOf(page, ik);
      ok(m0 === '[Style] | ✓ Analog | Digital | Date | Words | Look | — | [Teacher] | Choose the time | Follow timers',
        `a new Clock’s menu: Show has Analog, Digital, and Date, and Show date is gone (${m0})`);
      const shown = async () => { const l = await look(page, ik); return [l.dial ? 'Analog' : '', l.time ? 'Digital' : '', l.text ? 'Date' : ''].filter(Boolean).join(' + '); };
      // Each tap, the Show items after it, and what shows. A tap on the last view shown changes nothing.
      const steps = [[null, '✓ Analog | Digital | Date', 'Analog'], ['digital', '✓ Analog | ✓ Digital | Date', 'Analog + Digital'],
        ['date', '✓ Analog | ✓ Digital | ✓ Date', 'Analog + Digital + Date'], ['analog', 'Analog | ✓ Digital | ✓ Date', 'Digital + Date'],
        ['digital', 'Analog | Digital | ✓ Date', 'Date'], ['date', 'Analog | Digital | ✓ Date', 'Date', true],
        ['analog', '✓ Analog | Digital | ✓ Date', 'Analog + Date'], ['date', '✓ Analog | Digital | Date', 'Analog'], ['analog', '✓ Analog | Digital | Date', 'Analog', true],
        ['digital', '✓ Analog | ✓ Digital | Date', 'Analog + Digital'], ['analog', 'Analog | ✓ Digital | Date', 'Digital'], ['digital', 'Analog | ✓ Digital | Date', 'Digital', true]];
      const off = [], last = [], seen = new Set();
      for (const [id, want, what, stays] of steps) {
        const before = JSON.stringify(await confOf(page, ik));
        if (id) await choose(page, ik, id);
        const got = (await showOf(page, ik)).replace('[Style] | ', ''), sees = await shown();
        seen.add(sees);
        if (got !== want || sees !== what) off.push(`${id}: ${got} showing ${sees}, not ${want} showing ${what}`);
        if (stays && (got !== want || JSON.stringify(await confOf(page, ik)) !== before)) last.push(`${what} alone, ${id}: ${got}`);
      }
      ok(!off.length && seen.size === 7, `each of the seven mixes is reached from the menu, and shows just its views (${[...seen].join('; ')}${off.length ? '; off: ' + off.join('; ') : ''})`);
      ok(!last.length, `unchecking the last view shown does nothing, for Analog, Digital, and Date alone${last.length ? ': ' + last.join('; ') : ''}`);
      await choose(page, ik, 'date');
      const items = await page.evaluate(ik => window.__board21.state.wins.get(ik).menuItems.map(i => [i.id, i.label]), ik);
      ok(!items.some(([id, label]) => id === 'showdate' || /show date/i.test(label || '')) && (await showOf(page, ik)) === '[Style] | Analog | ✓ Digital | ✓ Date',
        `Show date is gone, with Digital and Date shown (${items.map(i => i[1]).filter(Boolean).join(', ')})`);
      await choose(page, ik, 'digital');
      let m = await menuOf(page, ik);
      ok(m === '[Style] | Analog | Digital | ✓ Date | Words (off) | Look | — | [Teacher] | Choose the time (off)',
        `the date alone: no Follow timers, and the rest is off (${m})`);
      // Setting the time with Analog and Date, then Analog off: Set the time stays on, without 5-minute steps.
      await choose(page, ik, 'analog'); await choose(page, ik, 'set');
      m = await menuOf(page, ik);
      ok(m.endsWith('| ✓ Choose the time | Snap to 5-minute steps | Follow timers'), `Analog and Date, setting the time: 5-minute steps shows (${m})`);
      await choose(page, ik, 'analog');
      m = await menuOf(page, ik);
      ok(m.endsWith('| [Teacher] | ✓ Choose the time') && !m.includes('5-minute steps'), `then the date alone: Set the time stays on to uncheck, and 5-minute steps goes (${m})`);
      await choose(page, ik, 'set');
      m = await menuOf(page, ik);
      ok(m.endsWith('| [Teacher] | Choose the time (off)'), `unchecked, Choose the time is off with the date alone (${m})`);
      await ctx.close();
    });

    // ---- 2. Places, styles, and sizes at the mockups' sizes. Kept for the next part, on another day.
    const PLACES = {
      ad: [[300, 300, 'under', 'line'], [420, 640, 'under', 'stack'], [720, 420, 'beside', 'stack'], [1100, 420, 'beside', 'stack']],
      dd: [[440, 200, 'under', 'line'], [720, 320, 'under', 'line'], [420, 560, 'under', 'stack'], [1100, 300, 'beside', 'stack']],
      all: [[360, 300, 'under the digital time', 'stack'], [1000, 480, 'under the digital time', 'stack'], [480, 860, 'under the digital time', 'stack'], [1300, 420, 'under the digital time', 'line']]
    };
    const GROW = ['dd 420 560', 'all 480 860', 'all 1000 480'];
    // More sizes, with no place to check: all three wide and short, where a fifth of the dial holds the date back, and the
    // date alone at its default and twice that.
    const MORE = { all: [[1600, 300], [1400, 260]], y: [[308, 140], [660, 300]] };
    // (Each mix gets a Clock of its own: a closed one would open again from the Widget Picker.)
    const layouts = async (at, opts) => {
      const { ctx, page } = await newBoard(at, Object.assign({ viewport: { width: 1700, height: 1000 } }, opts)), got = {};
      for (const m of ['ad', 'dd', 'all', 'y']) {
        const ik = await openClock(page);
        await mix(page, ik, m);
        for (const [w, h] of [...(PLACES[m] || []), ...(MORE[m] || [])]) { await size(page, ik, w, h); got[`${m} ${w} ${h}`] = await look(page, ik); }
      }
      await ctx.close();
      return got;
    };
    let fri = null;
    await part('Places and sizes', async () => {
      fri = await layouts(FRI);
      const place = [], grow = [], year = [], clash = [], leads = [], fill = [];
      for (const m of ['ad', 'dd', 'all', 'y']) for (const [w, h, where, style] of [...(PLACES[m] || []), ...(MORE[m] || [])]) {
        const k = `${m} ${w} ${h}`, l = fri[k], at = `${NAME[m]} ${w} × ${h}`;
        if (where && (l.W !== w || l.H !== h || l.where !== where || !(style === 'stack' ? l.stack : l.line))) place.push(`${at}: ${said(l)}, not ${where}, ${style}`);
        if (GROW.includes(k) && !(l.sizes && l.t && l.sizes.md >= .35 * l.t - 1 && l.sizes.md < l.t)) grow.push(`${at}: ${said(l)}`);
        if (!(l.sizes && l.sizes.yr >= 11.95 && /2026/.test(l.text) && (!l.stack || l.yearBelow))) year.push(`${at}: ${l.text}, ${said(l)}`);
        const c = clashes(l);
        if (c.length) clash.push(`${at}: ${c.join(', ')}`);
        // (Font sizes are set to 0.01 px.)
        if (!l.sizes || (l.t && !(l.sizes.big < l.t)) || (l.dial && !(l.sizes.big <= l.dial.w / 5 + .01))) leads.push(`${at}: ${said(l)}`);
        if (m === 'y' && !(l.W === w && l.H === h && l.fill >= .95)) fill.push(`${at}: ${l.W} × ${l.H}, ${Math.round(l.fill * 100)}%`);
      }
      ok(!place.length, `the date’s place and style at the mockups’ sizes: Analog + Date a line under at 300 × 300, a stack under at 420 × 640, beside at 720 × 420 and 1100 × 420; Digital + Date a line under at 440 × 200 and 720 × 320, a stack under at 420 × 560, beside at 1100 × 300; all three a stack under the digital time at 360 × 300, 1000 × 480, and 480 × 860, a line at 1300 × 420${place.length ? ': ' + place.join('; ') : ''}`);
      ok(!grow.length, `with room to spare the month and day grow to 35% of the time, and stay smaller: Digital + Date 420 × 560, all three 480 × 860 and 1000 × 480 (${GROW.map(k => fri[k] && fri[k].sizes ? `${Math.round(fri[k].sizes.md * 10) / 10} of ${Math.round(fri[k].t * 10) / 10}` : '-').join(', ')}${grow.length ? '; short: ' + grow.join('; ') : ''})`);
      ok(!year.length, `the year shows in every mix and size, 12 px or more, under the month and day in the stack${year.length ? ': ' + year.join('; ') : ''}`);
      ok(!clash.length, `the date never overlaps the dial, the digital time, or Time in words, and stays in the window${clash.length ? ': ' + clash.join('; ') : ''}`);
      ok(!leads.length, `the time leads: the date’s biggest text is smaller than the time and no more than a fifth of the dial, all three at 1600 × 300 and 1400 × 260 too (${['all 1600 300', 'all 1400 260'].map(k => fri[k] && fri[k].sizes && fri[k].dial ? `${Math.round(fri[k].sizes.big * 100) / 100} of ${Math.round(fri[k].dial.w / 5 * 100) / 100}` : '-').join(', ')})${leads.length ? ': ' + leads.join('; ') : ''}`);
      ok(!fill.length, `the date alone fills its window: at 308 × 140 and 660 × 300 its stack or line takes 95% of the room’s width or height (${MORE.y.map(([w, h]) => fri[`y ${w} ${h}`] && Math.round(fri[`y ${w} ${h}`].fill * 100) + '%').join(', ')})${fill.length ? ': ' + fill.join('; ') : ''}`);
    });

    // ---- 3. The same every day: Wednesday, September 30 lays out as Friday, November 20, in English and in Spanish.
    const sameDays = (one, two) => {
      const off = [], near = (x, y) => (x == null && y == null) || (x != null && y != null && Math.abs(x - y) <= 1);
      for (const [k, a] of Object.entries(one || {})) {
        const b = two[k];
        if (!a.text || !b || a.where !== b.where || a.stack !== b.stack || !near(a.t, b.t) || !near(a.dial && a.dial.w, b.dial && b.dial.w) || !near(a.sizes && a.sizes.big, b.sizes && b.sizes.big)) off.push(`${k}: ${said(a)} | ${b && said(b)}`);
      }
      return off;
    };
    await part('Same every day', async () => {
      const off = sameDays(fri, await layouts(WED));
      ok(!!fri && !off.length, `the place, the style, and the sizes of the clocks and the date are the same on Wednesday, September 30 as on Friday, November 20 (within 1 px)${off.length ? ': ' + off.join('; ') : ''}`);
      const es = { lang: 'es' }, off2 = sameDays(await layouts(FRI, es), await layouts(WED, es));
      ok(!off2.length, `in Spanish too: Viernes, 20 de noviembre, and Miércoles, 30 de septiembre${off2.length ? ': ' + off2.join('; ') : ''}`);
    });

    // ---- 4. The LED look in dark: the month and day grow to 30% of the digits' height.
    await part('LED grows less', async () => {
      const { ctx, page } = await newBoard(FRI);
      await setTheme(page, 'dark');
      const ik = await openClock(page);
      await mix(page, ik, 'dd'); await choose(page, ik, 'led'); await size(page, ik, 420, 560);
      const l = await look(page, ik);
      ok(!!l.sizes && !!l.t && l.sizes.md >= .30 * l.t - 1 && l.sizes.md < l.t && clashes(l).length === 0, `Digital + Date, LED look in dark, 420 × 560: the month and day are 30% of the digits’ height (${said(l)})`);
      await ctx.close();
    });

    // ---- 5. Setting the time at the smallest windows.
    await part('Set the time', async () => {
      const { ctx, page } = await newBoard(FRI);
      const out = [], seen = [];
      for (const [m, w, h] of [['all', 480, 300], ['ad', 360, 240], ['dd', 480, 260]]) {
        const ik = await openClock(page, 700, 500);
        await mix(page, ik, m); await choose(page, ik, 'set');
        await size(page, ik, 120, 100);
        const l = await look(page, ik), c = clashes(l);
        seen.push(`${NAME[m]} ${l.W} × ${l.H}`);
        if (Math.abs(l.W - w) > 1 || Math.abs(l.H - h) > 1 || !l.badge || !l.now || c.length) out.push(`${NAME[m]}: ${said(l)}${c.length ? ', overlaps ' + c.join(', ') : ''}${l.now ? '' : ', no Now'}`);
      }
      ok(!out.length, `setting the time, the windows go no smaller than 480 × 300 for all three, 360 × 240 for Analog + Date, and 480 × 260 for Digital + Date, and the date clears the clocks, Set, Now, and the arrows (${seen.join('; ')}${out.length ? '; off: ' + out.join('; ') : ''})`);
      await ctx.close();
    });

    // ---- 6. The LCD and LED looks.
    await part('LCD and LED', async () => {
      const { ctx, page } = await newBoard(FRI);
      const ik = await openClock(page);
      await mix(page, ik, 'dd'); await choose(page, ik, 'led'); await choose(page, ik, 'words'); await size(page, ik, 440, 260);
      let l = await look(page, ik);
      ok(l.panel && l.clockBg === l.panelBg && l.clockBg !== 'rgba(0, 0, 0, 0)' && l.dayColor === l.seg && l.wordsColor === l.seg && clashes(l).length === 0,
        `Digital + Date with the LCD look: the panel covers the window, and the date and Time in words take the segments’ color (${l.clockBg}; ${l.dayColor}, ${l.wordsColor}, segments ${l.seg})`);
      await setTheme(page, 'dark'); await page.waitForTimeout(300);
      l = await look(page, ik);
      ok(l.panel && l.clockBg === l.panelBg && l.dayColor === l.seg && (await subOf(page, ik, 'look')).includes('✓ LED look'), `dark: the LED look, the same (${l.clockBg}; ${l.dayColor}, segments ${l.seg})`);
      await choose(page, ik, 'words'); await choose(page, ik, 'analog'); await size(page, ik, 1000, 480);
      l = await look(page, ik);
      ok(!l.panel && l.clockBg === 'rgba(0, 0, 0, 0)' && l.dayColor === l.ink && l.where === 'under the digital time', `with Analog the date is plain text, under the LED panel (${l.dayColor}, text ${l.ink}; ${said(l)})`);
      await ctx.close();
    });

    // ---- 7. Quiz, a set time, and midnight.
    await part('Quiz and a set time', async () => {
      const { ctx, page } = await newBoard(FRI);
      const ik = await openClock(page);
      await mix(page, ik, 'all'); await choose(page, ik, 'words'); await size(page, ik, 1000, 480);
      await choose(page, ik, 'quiz');
      let l = await look(page, ik);
      ok(l.q && !l.time && !l.wordsText && /Friday/.test(l.text) && /November 20/.test(l.text), `Quiz hides the digital time and the words, never the date (${l.text})`);
      await frameL(page, ik).locator('#readout').click(); await page.waitForTimeout(350);
      l = await look(page, ik);
      ok(!l.q && !!l.time && !!l.wordsText && /Friday/.test(l.text), `a tap shows the time and the words; the date stays (${l.wordsText}; ${l.text})`);
      await choose(page, ik, 'quiz'); await choose(page, ik, 'set');
      await put(page, ik, 'data', { set: { at: 1430 }, markAt: null }); await page.waitForTimeout(500);
      l = await look(page, ik);
      const t = await F(page, ik, () => document.querySelector('#time') && document.querySelector('#time').textContent);
      ok(t === '11:50PM' && /Friday/.test(l.text) && /November 20/.test(l.text) && clashes(l).length === 0, `Set the time to 11:50 p.m.: the date is still today’s (${t}; ${l.text})`);
      await ctx.close();
    });
    await part('Midnight', async () => {
      const { ctx, page } = await newBoard('2026-11-20T23:59:50-06:00');
      const ik = await openClock(page);
      await mix(page, ik, 'ad'); await size(page, ik, 420, 640);
      const before = (await look(page, ik)).text;
      await page.clock.setFixedTime('2026-11-21T00:00:04-06:00');
      const turned = await eventually(async () => /Saturday/.test((await look(page, ik)).text || ''), 4000), after = (await look(page, ik)).text;
      ok(/Friday/.test(before) && /November 20/.test(before) && turned && /November 21/.test(after), `at midnight, with the window open, the date turns: ${before} → ${after}`);
      await ctx.close();
    });

    // ---- 8. Shape locks.
    await part('Shape locks', async () => {
      const { ctx, page } = await newBoard(FRI);
      let ik = await openClock(page);
      const inner = () => F(page, ik, () => [innerWidth, innerHeight].join(' × '));
      const r = [];
      r.push(['Analog alone', await ratioOf(page, ik), 1]);
      await choose(page, ik, 'date');
      r.push(['Analog + Date', await ratioOf(page, ik), null]);
      const kept1 = await inner();
      await choose(page, ik, 'date');
      r.push(['Date off, Analog alone again', await ratioOf(page, ik), 1]);
      await choose(page, ik, 'words');
      const wa = await ratioOf(page, ik);
      r.push(['Analog alone with Time in words', Math.round(wa * 1000) / 1000, Math.round(1 / 1.15 * 1000) / 1000]);
      await choose(page, ik, 'words'); await choose(page, ik, 'digital'); await choose(page, ik, 'analog');
      r.push(['Digital alone', await ratioOf(page, ik), 2.2]);
      await size(page, ik, 440, 200);
      await choose(page, ik, 'date');
      r.push(['Digital + Date', await ratioOf(page, ik), null]);
      const kept2 = await inner();
      await choose(page, ik, 'digital');
      r.push(['Date alone', await ratioOf(page, ik), 2.2]);
      await choose(page, ik, 'analog'); await choose(page, ik, 'digital');
      r.push(['all three', await ratioOf(page, ik), null]);
      const off = r.filter(([, got, want]) => got !== want);
      ok(!off.length, `shape locks: Analog alone 1:1, taller with Time in words, Digital alone and Date alone 2.2:1, any two or three none${off.length ? ': ' + off.map(x => `${x[0]} ${x[1]}, not ${x[2]}`).join('; ') : ''}`);
      ok(kept1 === '300 × 300' && kept2 === '440 × 200', `turning Date on keeps the window’s size: Analog ${kept1}, Digital ${kept2}`);
      ik = await openClock(page);
      await mix(page, ik, 'y');
      const def = await inner();
      ok(def === '308 × 140', `a new Clock’s date alone: 308 × 140, as Date only was (${def})`);
      await ctx.close();
    });

    // ---- 9. Saved settings: what each config shows, and what an older 21Board reads.
    await part('Config', async () => {
      const { ctx, page } = await newBoard(FRI);
      const CASES = [
        [{ analog: true, digital: false, dateView: true, dateOnly: false, date: false, style: 'analog' }, 'Analog + Date', 'dateView, used as is'],
        [{ analog: false, digital: true, dateView: false, dateOnly: false, date: true, style: 'digital' }, 'Digital', 'dateView off, whatever date says'],
        [{ analog: false, digital: false, dateOnly: true, date: false, style: 'date' }, 'Date', 'from 2026.11.21-4, Date only: the date alone'],
        [{ analog: false, digital: true, dateOnly: false, date: true, style: 'digital' }, 'Digital + Date', 'from 2026.11.21-4, Digital with Show date: Digital + Date'],
        [{ analog: true, digital: false, dateOnly: false, date: true, style: 'analog' }, 'Analog', 'from 2026.11.21-4, Show date without Digital: no date'],
        [{ style: 'date', hour24: false, seconds: true, date: false }, 'Date', 'older, style date: the date alone'],
        [{ style: 'digital', hour24: true, seconds: false, date: true }, 'Digital + Date', 'older, style digital with date: Digital + Date'],
        [{ analog: true, digital: true, dateView: 'yes', date: false }, 'Analog + Digital', 'a bad dateView takes its default'],
        [{ analog: false, digital: false, dateView: false }, 'Analog', 'nothing shown: Analog']
      ];
      // (Two rows of five, each window room enough for a 1:1 dial, so none covers another's title bar.)
      const win = (i, config) => ({ widgetId: 'clock', instance: i + 1, open: true, z: i + 1, rect: { x: 20 + (i % 5) * 295, y: 20 + Math.floor(i / 5) * 340, w: 280, h: 320 }, data: null, config });
      await page.evaluate(o => window.__board21.applyImport(o, 'replace'), { format: '21board', formatVersion: 1, kind: 'full', board: { name: 'Clocks' }, instances: CASES.map(([c], i) => win(i, c)) });
      const iks = CASES.map((c, i) => 'clock:' + (i + 1));
      ok(await eventually(async () => (await Promise.all(iks.map(ik => connected(page, ik)))).every(Boolean)), '(the Clocks are up)');
      await page.waitForTimeout(800);
      const off = [];
      for (const [i, [c, want, why]] of CASES.entries()) {
        const l = await look(page, iks[i]), got = [l.dial ? 'Analog' : '', l.time ? 'Digital' : '', l.text ? 'Date' : ''].filter(Boolean).join(' + ');
        const show = (await showOf(page, iks[i])).replace('[Style] | ', ''), checks = show.split(' | ').filter(s => s.startsWith('✓')).map(s => s.slice(2)).join(' + ');
        if (got !== want || checks !== want) off.push(`${why}: ${JSON.stringify(c)} shows ${got}, checks ${checks}`);
      }
      ok(!off.length, `each config shows what it says: dateView as is; dateOnly the date alone; date only with Digital; an older style; bad values their defaults; nothing shown, Analog${off.length ? ': ' + off.join('; ') : ''}`);
      // Written with every change, for an older 21Board: dateOnly for the date alone, date for Digital with the date, style.
      const KEYS = 'analog,date,dateOnly,dateView,digital,face,hour24,hourOnly,iv,led,level,mark,quiz,seconds,setClock,snap5,sound,style,upright,words';
      const wrote = [];
      for (const [i, id, want] of [[0, 'face:old', { analog: true, digital: false, dateView: true, dateOnly: false, date: false, style: 'analog' }],
        [3, 'seconds', { analog: false, digital: true, dateView: true, dateOnly: false, date: true, style: 'digital' }],
        [7, 'date', { analog: true, digital: true, dateView: true, dateOnly: false, date: true, style: 'digital' }]]) {
        await choose(page, iks[i], id);
        const c = await confOf(page, iks[i]);
        if (!c || Object.keys(c).sort().join() !== KEYS || Object.entries(want).some(([k, v]) => c[k] !== v)) wrote.push(JSON.stringify(c));
      }
      await choose(page, iks[2], 'analog'); await choose(page, iks[2], 'analog');
      const alone = await confOf(page, iks[2]);
      if (!alone || Object.keys(alone).sort().join() !== KEYS || alone.dateView !== true || alone.dateOnly !== true || alone.date !== false || alone.style !== 'date' || alone.analog || alone.digital) wrote.push(JSON.stringify(alone));
      ok(!wrote.length, `the config keeps dateView, and writes dateOnly, date, and style for an older 21Board: Analog + Date as analog, Digital + Date and all three as digital with date, the date alone as Date only${wrote.length ? ': ' + wrote.join('; ') : ''}`);
      await ctx.close();
    });

    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  ['Clock: the Date view, small windows, an upgrade, filling the board, and two tabs', async (browser) => {
    const { errors, part, frameL, F, connected, showOf, choose, rectOf, size, FRI, newBoard, openClock, NAME, mix, look, clashes, said } = dateView(browser);

    // ---- 9b. What the prototype's own checks looked at: Time in words, seconds and 24-hour time, tiny windows, the date
    // beside the time while setting it, the width kept, and a long weekday beside the dial.
    await part('Words, seconds, and tiny windows', async () => {
      const { ctx, page } = await newBoard(FRI);
      const ik = await openClock(page);
      await mix(page, ik, 'all'); await choose(page, ik, 'words');
      const off = [];
      for (const [w, h] of [[1000, 480], [480, 860], [360, 300], [1300, 420]]) {
        await size(page, ik, w, h);
        const l = await look(page, ik), c = clashes(l), wd = l.words;
        // (Not between: under the words, or to one side of them.)
        const between = !wd || !l.date || !(l.date.y >= wd.b - 2 || l.date.x >= wd.r - 2 || l.date.r <= wd.x + 2);
        if (between || c.length) off.push(`${said(l)}${between ? ', between the clocks and the words' : ''}${c.length ? ', overlaps ' + c.join(', ') : ''}`);
      }
      ok(!off.length, `all three with Time in words: the date is never between the clocks and the words, and overlaps nothing${off.length ? ': ' + off.join('; ') : ''}`);
      await choose(page, ik, 'words'); await choose(page, ik, 'seconds'); await choose(page, ik, 'hour24'); await size(page, ik, 1000, 480);
      let l = await look(page, ik);
      const t = await F(page, ik, () => document.querySelector('#time') && document.querySelector('#time').textContent);
      ok(t === '10:10:30' && clashes(l).length === 0, `Show seconds and 24-hour time: ${t}, and the date clears it (${said(l)})`);
      await choose(page, ik, 'seconds'); await choose(page, ik, 'hour24');
      const tiny = [];
      for (const [w, h] of [[200, 160], [160, 300], [600, 140]]) {
        await size(page, ik, w, h);
        l = await look(page, ik);
        if (!l.text || clashes(l).includes('the window’s edge')) tiny.push(said(l));
      }
      ok(!tiny.length, `tiny windows, 200 × 160, 160 × 300, and 600 × 140: the date stays in the window${tiny.length ? ': ' + tiny.join('; ') : ''}`);
      await ctx.close();
    });
    await part('Setting the time, the date beside', async () => {
      const { ctx, page } = await newBoard(FRI);
      let ik = await openClock(page);
      await mix(page, ik, 'dd'); await choose(page, ik, 'set');
      const off = [];
      for (const [w, h] of [[1000, 260], [1100, 270], [1280, 310], [1360, 310], [1100, 300]]) {
        await size(page, ik, w, h);
        for (const led of [false, true]) {
          const l = await look(page, ik), c = clashes(l), n = l.now;
          // Under Now, the date starts 4 px below it at least.
          const gap = n && l.date && l.date.x < n.r && l.date.r > n.x ? l.date.y - n.b : Infinity;
          if (c.length || gap < 4) off.push(`${led ? 'LCD look, ' : ''}${said(l)}: ${c.length ? 'overlaps ' + c.join(', ') : Math.round(gap) + ' px under Now'}`);
          await choose(page, ik, 'led');
        }
      }
      ok(!off.length, `Digital + Date, setting the time, from 1000 × 260 to 1360 × 310, with and without the LCD look: the date clears Now${off.length ? ': ' + off.join('; ') : ''}`);
      // Analog + Date while setting the time, then Analog off: the window keeps its width and takes the date's shape.
      ik = await openClock(page);
      await mix(page, ik, 'ad'); await size(page, ik, 360, 300); await choose(page, ik, 'set');
      const before = await look(page, ik);
      await choose(page, ik, 'analog');
      const after = await look(page, ik);
      ok(after.W === before.W && Math.abs(after.W / after.H - 2.2) < .03, `Analog + Date, setting the time, then Analog off: the width stays (${before.W} × ${before.H} → ${after.W} × ${after.H})`);
      await ctx.close();
    });
    await part('A long weekday beside the dial', async () => {
      const { ctx, page } = await newBoard('2026-09-27T10:00:00-05:00', { lang: 'ru' });   // a Sunday: "Воскресенье"
      const ik = await openClock(page);
      await mix(page, ik, 'ad');
      const off = [];
      for (const [w, h] of [[300, 300], [720, 420], [420, 640]]) {
        await size(page, ik, w, h);
        const l = await look(page, ik), c = clashes(l);
        if (!/Воскресенье/.test(l.text || '') || c.length) off.push(`${said(l)} ${l.text}${c.length ? ', overlaps ' + c.join(', ') : ''}`);
      }
      ok(!off.length, `Analog + Date in Russian, 300 × 300, 720 × 420, and 420 × 640: Воскресенье fits and overlaps nothing${off.length ? ': ' + off.join('; ') : ''}`);
      await ctx.close();
    });

    // ---- 10. An upgrade: a board saved by the Clock of 2026.11.23-4 (tests/fixtures), reopened with this one.
    await part('Upgrade', async () => {
      const OLD = fs.readFileSync(path.join(TESTS_DIR, 'fixtures', 'clock-2026.11.23-4.html'));
      const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 }, timezoneId: 'America/Chicago', locale: 'en-US', serviceWorkers: 'block' });
      const CLOCK = /\/widgets\/clock\/index\.html(\?.*)?$/, old = route => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: OLD });
      await ctx.route(CLOCK, old);
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.clock.setFixedTime(FRI);
      await page.goto(BASE); await boardUp(page); await freeBoard(page);
      const a = await openClock(page);
      for (const id of ['digital', 'analog', 'showdate']) await choose(page, a, id);
      await size(page, a, 440, 200);
      const b = await openClock(page);
      await choose(page, b, 'date');
      await page.evaluate(b => { const r = window.__board21.state.insts.get(b).rect; window.__board21.setRect(b, Object.assign({}, r, { x: 600, y: 40 })); }, b);
      await page.waitForTimeout(800);
      const was = [await showOf(page, a), await showOf(page, b)], before = [await rectOf(page, a), await rectOf(page, b)];
      await ctx.unroute(CLOCK, old);
      await page.reload(); await boardUp(page); await connected(page, a); await connected(page, b); await page.waitForTimeout(1200);
      const now = [await showOf(page, a), await showOf(page, b)], after = [await rectOf(page, a), await rectOf(page, b)];
      const la = await look(page, a), lb = await look(page, b);
      const same = (r, s) => ['x', 'y', 'w', 'h'].every(k => Math.abs(r[k] - s[k]) < 1);
      ok(/Date only/.test(was.join()) && now[0] === '[Style] | Analog | ✓ Digital | ✓ Date' && !!la.time && !la.dial && /Friday/.test(la.text || '') && clashes(la).length === 0 && same(before[0], after[0]),
        `a Digital window with Show date opens as Digital + Date, at the same size (${now[0]}; ${JSON.stringify(before[0])} → ${JSON.stringify(after[0])}; ${la.text})`);
      ok(now[1] === '[Style] | Analog | Digital | ✓ Date' && !lb.time && !lb.dial && /Friday/.test(lb.text || '') && same(before[1], after[1]),
        `a Date only window opens as the date alone, at the same size (${now[1]}; ${JSON.stringify(before[1])} → ${JSON.stringify(after[1])}; ${lb.text})`);
      await ctx.close();
    });

    // ---- 11. Filling the board with Clock in the corner on: the date keeps clear of the board's buttons in the window's
    // bottom corners (Board21.window corners), as the SDK asks.
    await part('Filling the board', async () => {
      const off = [], seen = [];
      for (const [vw, vh, cases] of [[1366, 768, [['dd', 'words'], ['all', 'words'], ['dd'], ['all'], ['ad'], ['y']]], [1024, 768, [['all', 'words'], ['dd', 'words']]]]) {
        const { ctx, page } = await newBoard(FRI, { viewport: { width: vw, height: vh } });
        await setCornerClock(page, 'on');
        for (const [m, extra] of cases) {
          const ik = await openClock(page, 700, 500);
          await mix(page, ik, m); if (extra) await choose(page, ik, extra);
          await page.evaluate(ik => window.__board21.setMaximized(ik, true), ik); await page.waitForTimeout(900);
          const c = await F(page, ik, () => Board21.context.window.corners || null), l = await look(page, ik);
          await page.evaluate(ik => window.__board21.deleteInstance(ik), ik); await page.waitForTimeout(300);
          const at = `${NAME[m]}${extra ? ' with Time in words' : ''} on ${vw} × ${vh}`;
          if (!c || !(c.height > 0 && c.right > 100)) { off.push(`${at}: no corner clock (${JSON.stringify(c)})`); continue; }
          const zones = [[0, l.H - c.height, c.left, l.H], [l.W - c.right, l.H - c.height, l.W, l.H]];
          const under = l.parts.some(p => zones.some(z => p.x < z[2] - 2 && p.r > z[0] + 2 && p.y < z[3] - 2 && p.b > z[1] + 2)), cl = clashes(l);
          seen.push(`${at}: ${l.where || 'alone'}, ${l.stack ? 'stack' : 'line'}`);
          if (under || cl.length) off.push(`${at}: ${said(l)}${under ? ', under the corner buttons' : ''}${cl.length ? ', overlaps ' + cl.join(', ') : ''}`);
        }
        await ctx.close();
      }
      ok(seen.length === 8 && !off.length, `filling the board with Clock in the corner on, the date stays clear of the board’s buttons in the corners (${seen.join('; ')})${off.length ? ': ' + off.join('; ') : ''}`);
    });

    // ---- 12. Date off and on again in a wide Analog + Date window on the 16:9 board, wider than the board is tall: the
    // window keeps the size it took with Date off. (On Fill a new shape isn't fitted to the board. See part 16.)
    await part('Date off and on, wide', async () => {
      const { ctx, page } = await newBoard(FRI, { viewport: { width: 1366, height: 768 } });
      await page.evaluate(() => window.__board21.setBoardShape('16:9')); await page.waitForTimeout(300);
      const ik = await openClock(page);
      await mix(page, ik, 'ad'); await size(page, ik, 1150, 400);
      const inner = () => F(page, ik, () => [innerWidth, innerHeight].join(' × '));
      const a = await inner();
      await choose(page, ik, 'date');
      const b = await inner(), rb = await rectOf(page, ik), B = await page.evaluate(() => window.__board21.boundsRect());
      await choose(page, ik, 'date');
      const c = await inner();
      ok(a === '1150 × 400' && b === c && rb.h <= B.h, `Analog + Date 1150 × 400 on the 16:9 board (${B.w} × ${B.h}), Date off, then on: the window keeps the size it had with Date off (${a} → ${b}, saved ${rb.w} × ${rb.h - 40} → ${c})`);
      await ctx.close();
    });

    // ---- 13. Dragging all three with the LCD look from 180 to 200 px wide, 1 px at a time: the date changes its place or
    // style at most once, the year stays 12 px or more, and the dial never shrinks as the window grows.
    await part('A narrow drag', async () => {
      const { ctx, page } = await newBoard(FRI);
      const ik = await openClock(page);
      await mix(page, ik, 'all'); await choose(page, ik, 'led');
      const steps = [];
      for (let w = 180; w <= 200; w++) { await size(page, ik, w, 360); const l = await look(page, ik); steps.push({ w, l, k: `${l.where}, ${l.stack ? 'stack' : 'line'}` }); }
      const changes = steps.filter((s, i) => i && s.k !== steps[i - 1].k).length;
      const small = steps.filter(s => !(s.l.sizes && s.l.sizes.yr >= 11.95)), shrinks = steps.filter((s, i) => i && s.l.dial && steps[i - 1].l.dial && s.l.dial.w < steps[i - 1].l.dial.w - .5);
      ok(changes <= 1 && !small.length && !shrinks.length, `all three, LCD look, 180 to 200 × 360: ${changes} change${changes === 1 ? '' : 's'} of the date’s place or style, the year 12 px or more, and the dial never smaller (${steps.map(s => `${s.w}: ${s.l.stack ? 'S' : 'L'} ${s.l.sizes && Math.round(s.l.sizes.yr * 10) / 10} d${s.l.dial && Math.round(s.l.dial.w)}`).join(' | ')})`);
      await ctx.close();
    });

    // ---- 14. A screen reader hears the date once, in the language's own order, as the stack or as the line.
    await part('Screen readers', async () => {
      const off = [], seen = [];
      // A Русский window hears its date in Russian order with a capital. An English window in a Japanese browser hears
      // American English: the board sets it, not the browser.
      for (const { want, ...o } of [{ lang: 'ru', want: 'Пятница, 20 ноября 2026 г.' }, { locale: 'ja-JP', want: 'Friday, November 20, 2026' }]) {
        const { ctx, page } = await newBoard(FRI, o), who = o.lang || o.locale;
        for (const [m, w, h] of [['y', 308, 140], ['dd', 440, 200]]) {
          const ik = await openClock(page); await mix(page, ik, m); await size(page, ik, w, h);
          const l = await look(page, ik), heard = (await frameL(page, ik).locator('#day').ariaSnapshot()).replace(/\s+/g, ' ');
          seen.push(`${who} ${l.stack ? 'stack' : 'line'}: ${heard}`);
          if (!heard.includes(want) || heard.split('2026').length !== 2) off.push(`${who} ${NAME[m]}: ${heard}`);
        }
        await ctx.close();
      }
      ok(!off.length && seen.some(s => / stack:/.test(s)) && seen.some(s => / line:/.test(s)), `a screen reader hears the date in its language’s own order, once (${seen.join('; ')})${off.length ? ': off: ' + off.join('; ') : ''}`);
    });

    // ---- 15. Small windows where a stack fits with its year at 12 px: the date is that stack, not a line under 12 px.
    // (All three at 150 × 300 keeps a small line. A stack there would give way to a much smaller dial as the window
    // grows. See part 18.)
    await part('Small windows', async () => {
      const { ctx, page } = await newBoard(FRI);
      const off = [], seen = [];
      for (const [m, extra, sizes] of [['dd', null, [[140, 140], [150, 180]]], ['dd', 'words', [[150, 180]]], ['dd', 'led', [[140, 140]]], ['all', null, [[170, 360]]]]) {
        const ik = await openClock(page);
        await mix(page, ik, m); if (extra) await choose(page, ik, extra);
        for (const [w, h] of sizes) {
          await size(page, ik, w, h);
          const l = await look(page, ik), c = clashes(l), at = `${NAME[m]}${extra === 'words' ? ' with Time in words' : extra === 'led' ? ' with the LCD look' : ''} ${w} × ${h}`;
          seen.push(`${at}: ${l.stack ? 'stack' : 'line'}, year ${l.sizes && Math.round(l.sizes.yr * 10) / 10} px`);
          if (!(l.W === w && l.H === h && l.stack && l.sizes.yr >= 11.95 && l.sizes.big < l.t) || c.length) off.push(`${at}: ${said(l)}${c.length ? ', overlaps ' + c.join(', ') : ''}`);
        }
        await page.evaluate(ik => window.__board21.deleteInstance(ik), ik); await page.waitForTimeout(200);
      }
      ok(!off.length, `small windows where a stack fits: the date is a stack with its year at 12 px, smaller than the time, and overlapping nothing (${seen.join('; ')})${off.length ? ': off: ' + off.join('; ') : ''}`);
      await ctx.close();
    });

    // ---- 16. Two tabs of one page on the Fill board, a big screen and a laptop. Date off in a wide Analog + Date window
    // in one tab: both tabs keep one size, the one that's saved. (On Fill each tab's board is its own screen.) The size
    // is the one main saves on Fill, 1700 × 1700, which neither screen bounds, so it can't depend on which tab's news
    // comes first. Then Date on and off again in the laptop's tab: the same.
    await part('Two tabs on Fill', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, timezoneId: 'America/Chicago', locale: 'en-US' });
      const tab = async () => { const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.clock.setFixedTime(FRI); return p; };
      const A = await tab();
      await A.goto(BASE); await boardUp(A); await freeBoard(A);
      const ik = await openClock(A); await mix(A, ik, 'ad');
      await A.evaluate(ik => window.__board21.setRect(ik, { x: 100, y: 100, w: 1700, h: 640 }), ik); await A.waitForTimeout(600);
      const B = await tab();
      await B.setViewportSize({ width: 1366, height: 768 });
      await B.goto(BASE); await boardUp(B); await connected(B, ik); await B.waitForTimeout(800);
      const R = r => `${Math.round(r.w)} × ${Math.round(r.h - 40)} at ${Math.round(r.x)}, ${Math.round(r.y)}`, same = (r, s) => ['x', 'y', 'w', 'h'].every(k => Math.abs(r[k] - s[k]) < 1);
      const want = { x: 100, y: 100, w: 1700, h: 1740 }, seen = [];
      let good = true;
      for (const [P, Q, name, taps] of [[A, B, 'the first', ['date']], [B, A, 'the laptop’s', ['date', 'date']]]) {
        await P.bringToFront(); await P.waitForTimeout(200);
        for (const id of taps) { await choose(P, ik, id); await P.waitForTimeout(1200); }
        await P.waitForTimeout(800);
        const p = await rectOf(P, ik), q = await rectOf(Q, ik);
        good = good && same(p, want) && same(q, want);
        seen.push(`Date ${taps.length > 1 ? 'on and off' : 'off'} in ${name} tab: ${R(p)}; ${R(q)}`);
      }
      await B.close(); await A.close();
      const C = await tab();
      await C.goto(BASE); await boardUp(C); await connected(C, ik); await C.waitForTimeout(600);
      const c = await rectOf(C, ik);
      ok(good && same(c, want),
        `Fill, two tabs at 1920 × 1080 and 1366 × 768, Analog + Date 1700 × 600: both tabs keep the 1700 × 1700 square main saves, whichever tab taps (${seen.join('; ')}; saved ${R(c)})`);
      await ctx.close();
    });

    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  ['Clock: the Date view, back at its shape and dragged 1 px at a time', async (browser) => {
    const { errors, part, connected, choose, rectOf, size, FRI, newBoard, openClock, MIX, NAME, mix } = dateView(browser);

    // ---- 17. A Clock comes back at the shape it had: closed and opened again from the Widget Picker, Reset then Undo,
    // Delete then Undo, put back from Board history, and Import (Replace). Two or three views keep any shape; Analog
    // alone keeps 1:1, and Digital alone 2.2:1.
    await part('Back at its shape', async () => {
      const { ctx, page } = await newBoard(FRI, { viewport: { width: 1700, height: 1000 } });
      await page.evaluate(() => window.__board21.history.cfg({ quiet: 36e5, every: 36e5, skipOpen: true }));   // (no automatic versions meanwhile)
      const MIXES = Object.assign({ a2: ['digital'], a: [], d: ['digital', 'analog'] }, MIX), NAMES = Object.assign({ a2: 'Analog + Digital', a: 'Analog', d: 'Digital' }, NAME);
      const CASES = [['ad', 600, 300, 20, 20], ['dd', 640, 260, 640, 20], ['all', 700, 300, 20, 380], ['a2', 600, 280, 740, 380], ['a', 300, 300, 1360, 20], ['d', 440, 200, 20, 740]];
      const wins = [];
      for (const [m, w, h, x, y] of CASES) {
        const ik = await openClock(page);
        for (const id of MIXES[m]) await choose(page, ik, id);
        await page.evaluate(([ik, r]) => window.__board21.setRect(ik, r), [ik, { x, y, w, h: h + 40 }]); await page.waitForTimeout(400);
        wins.push({ m, ik, want: await rectOf(page, ik) });
      }
      const off = [], seen = [];
      const check = async path => {
        await page.waitForTimeout(1200);
        for (const { m, ik, want } of wins) {
          const r = await rectOf(page, ik);
          if (!r || Math.abs(r.w - want.w) > 1 || Math.abs(r.h - want.h) > 1) off.push(`${path}, ${NAMES[m]}: ${Math.round(want.w)} × ${Math.round(want.h - 40)} came back ${r ? `${Math.round(r.w)} × ${Math.round(r.h - 40)}` : 'missing'}`);
        }
        seen.push(path);
      };
      const toastUndo = async text => { await page.locator('.toast', { hasText: text }).locator('button', { hasText: 'Undo' }).click(); await page.waitForTimeout(600); };
      // A window's ⌄ menu item, the window brought to the front first.
      const act = async (ik, a) => {
        await page.evaluate(ik => window.__board21.focusWin(ik), ik); await page.waitForTimeout(150);
        await page.click(`.win[data-ikey="${ik}"] .win-label`); await page.waitForTimeout(200); await page.click(`#menu [data-act="${a}"]`); await page.waitForTimeout(300);
      };
      for (const { ik } of wins) {
        await act(ik, 'close'); await page.waitForTimeout(200);
        await page.click('.picker-btn.left'); await page.waitForTimeout(200); await page.click('#panel.open [data-widget="clock"]'); await page.waitForTimeout(300);
        if (await page.locator('#panel.open').count()) await page.click('.picker-btn.left');
        await connected(page, ik);
      }
      await check('closed, then opened from the Widget Picker');
      for (const { ik } of wins) {
        await act(ik, 'reset'); await page.click('#menu [data-act="reset-yes"]'); await page.waitForTimeout(800); await toastUndo('was reset'); await connected(page, ik);
      }
      await check('Reset, then Undo');
      for (const { ik } of wins) {
        await openSettings(page, ['saved']);
        await page.click(`#settings [data-act="inst-delete"][data-val="${ik}"]`); await page.waitForTimeout(200);
        await page.click('#modal .btn.danger'); await page.waitForTimeout(500);
        await page.keyboard.press('Escape'); await page.waitForTimeout(300);
        await toastUndo('Deleted'); await connected(page, ik);
      }
      await check('Delete, then Undo');
      const vid = await page.evaluate(() => window.__board21.history.save('The Clocks'));
      for (const { ik } of wins) await page.evaluate(ik => { const r = window.__board21.state.insts.get(ik).rect; window.__board21.setRect(ik, Object.assign({}, r, { w: 400, h: 440 })); }, ik);
      await page.waitForTimeout(800);
      for (const { ik } of wins) { await page.evaluate(([id, ik]) => window.__board21.history.putBack(id, ik), [vid, ik]); await page.waitForTimeout(400); await connected(page, ik); }
      await check('put back from Board history');
      await page.evaluate(async () => { const b = window.__board21, exp = await b.buildExport(); await b.applyImport(exp, 'replace'); });
      for (const { ik } of wins) await connected(page, ik);
      await check('Export, then Import (Replace)');
      ok(seen.length === 5 && !off.length, `each Clock comes back at its shape: Analog + Date, Digital + Date, all three, and Analog + Digital as they were, Analog alone 1:1, and Digital alone 2.2:1 (${seen.join('; ')})${off.length ? ': ' + off.join('; ') : ''}`);
      await ctx.close();
    });

    // ---- 18. Drags 1 px at a time, wider from 140 to 460 px at 280 to 420 px tall, for every mix, with and without the
    // LCD look and Time in words, and taller from 140 to 460 px at 150 and 180 px wide, for every mix with the digital
    // time and the date alone. The dial and the time never shrink by more than 1 px, and once the date is readable its
    // place or style changes at most once on each side of the square. (At the square, analog and digital go from one
    // over the other to side by side, as in 2026.11.23-4.) The frame is sized directly and the Clock lays out at once, so
    // each step is the Clock's own layout without waiting for the board. (Not yet checked: Analog + Date dragged taller at
    // 150 to 200 px wide still goes from a small line to a stack with a smaller dial.)
    await part('Drags', async () => {
      const { ctx, page } = await newBoard(FRI, { viewport: { width: 1700, height: 1000 } });
      const off = [], seen = [];
      let steps = 0;
      for (const [m, extras] of [['ad', []], ['ad', ['words']], ['dd', []], ['dd', ['led']], ['dd', ['words']], ['dd', ['led', 'words']], ['all', []], ['all', ['led']], ['all', ['words']], ['all', ['led', 'words']], ['y', []]]) {
        const ik = await openClock(page);
        await mix(page, ik, m); for (const id of extras) await choose(page, ik, id);
        await size(page, ik, 1400, 900);
        const at = `${NAME[m]}${extras.map(e => e === 'led' ? ', LCD look' : ', Time in words').join('')}`;
        const runs = await page.evaluate(([ik, taller]) => {
          const fr = document.querySelector(`.win[data-ikey="${ik}"] iframe`), W = fr.contentWindow, q = s => fr.contentDocument.querySelector(s);
          const vis = el => !!el && !el.closest('[hidden]') && el.getClientRects().length > 0;
          const one = (w, h) => {
            fr.style.width = w + 'px'; fr.style.height = h + 'px';
            if (W.innerWidth !== w || W.innerHeight !== h) return { w, h, bad: `${W.innerWidth} × ${W.innerHeight}` };
            W.layout();
            const svg = q('#analog'), seg = q('.led-svg'), stack = vis(q('#stack')), line = !stack && vis(q('#line'));
            let t = null;
            if (seg && vis(seg)) { const r = seg.getBoundingClientRect(), vb = seg.viewBox.baseVal; t = 100 * Math.min(r.width / vb.width, r.height / vb.height); }
            else if (vis(q('#time'))) t = parseFloat(W.getComputedStyle(q('#time')).fontSize);
            const ana = vis(svg) ? svg.getBoundingClientRect() : null, dig = vis(q('#dig')) ? q('#dig').getBoundingClientRect() : null;
            const d = (stack || line) ? q(stack ? '#stack' : '#line').getBoundingClientRect() : null, clocks = [ana, dig].filter(Boolean);
            const where = !d ? '-' : !clocks.length ? 'alone' : d.left >= Math.max(...clocks.map(c => c.right)) - 2 ? 'beside' : d.top >= Math.max(...clocks.map(c => c.bottom)) - 2 ? 'under' : 'under the digital time';
            return { w, h, dial: ana ? ana.width : null, t, k: `${where}, ${stack ? 'stack' : 'line'}`, yr: stack ? parseFloat(W.getComputedStyle(q('#year')).fontSize) : line ? parseFloat(W.getComputedStyle(q('#line')).fontSize) : null };
          };
          const drags = [];
          for (const h of [280, 290, 300, 310, 320, 330, 340, 360, 380, 400, 420]) { const d = []; for (let w = 140; w <= 460; w++) d.push(one(w, h)); drags.push({ name: `wider at ${h} px tall`, d }); }
          if (taller) for (const w of [150, 180]) { const d = []; for (let h = 140; h <= 460; h++) d.push(one(w, h)); drags.push({ name: `taller at ${w} px wide`, d }); }
          fr.style.width = fr.style.height = '';
          return drags;
        }, [ik, m !== 'ad']);
        await page.evaluate(ik => window.__board21.deleteInstance(ik), ik); await page.waitForTimeout(200);
        let n = 0;
        for (const { name, d } of runs) {
          const bad = d.filter(s => s.bad), jumps = [];
          let changes = 0, last = null, side = null;
          d.forEach((s, i) => {
            steps++;
            const wide = s.w > s.h;
            if (wide !== side) { side = wide; last = null; changes = 0; }
            if (i && d[i - 1].w > d[i - 1].h === wide && !s.bad && !d[i - 1].bad) {
              const p = d[i - 1];
              if (s.dial != null && p.dial != null && s.dial < p.dial - 1) jumps.push(`${p.w} × ${p.h} → ${s.w} × ${s.h}: dial ${p.dial.toFixed(1)} → ${s.dial.toFixed(1)}`);
              if (s.t != null && p.t != null && s.t < p.t - 1) jumps.push(`${p.w} × ${p.h} → ${s.w} × ${s.h}: time ${p.t.toFixed(1)} → ${s.t.toFixed(1)}`);
            }
            if (!(s.yr >= 11.95)) return;   // (a date too small to be readable yet)
            if (last && s.k !== last && ++changes === 2) jumps.push(`${s.w} × ${s.h}: the date changes again, to ${s.k}`);
            last = s.k;
          });
          if (bad.length) jumps.push(`${bad.length} steps at the wrong size`);
          if (jumps.length) off.push(`${at}, ${name}: ${jumps.slice(0, 4).join('; ')}`);
          n++;
        }
        seen.push(`${at} (${n})`);
      }
      ok(!off.length && seen.length === 11 && steps === 38841 + 9 * 2 * 321, `dragging wider 1 px at a time at 280 to 420 px tall, and taller at 150 and 180 px wide, the dial and the time never shrink by more than 1 px, and the readable date changes its place or style at most once on each side of the square (${steps} steps: ${seen.join(', ')})${off.length ? ': ' + off.join(' | ') : ''}`);
      await ctx.close();
    });

    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  ['Clock: the Date view, filling the board as without the corners, and a growing board', async (browser) => {
    const { errors, part, F, choose, WED, newBoard, openClock, NAME, mix, look, clashes, said } = dateView(browser);

    // ---- 19. Filling the board: wherever the date is already clear of the board's buttons in the bottom corners, the
    // Clock is exactly as it is in a window of the same size that doesn't fill the board. Where it isn't, the date moves
    // up or shrinks to stay 8 px clear. On the longest date, Wednesday, September 30 (the room is measured for the
    // longest). Then the board grows 4 px at a time with a Clock filling it, and the time and the date never shrink.
    await part('Filling the board, as without the corners', async () => {
      const off = [], same = [], cut = [];
      const lookAt = async (page, ik) => {
        const l = await look(page, ik), c = await F(page, ik, () => Board21.context.window.corners || null);
        return Object.assign(l, { corners: c });
      };
      // The date's lines, each its own box, and how close they come to the corner zones.
      const gap = (l, c) => {
        const zones = [[0, l.H - c.height, c.left, l.H], [l.W - c.right, l.H - c.height, l.W, l.H]].filter(z => z[2] > z[0]);
        return Math.min(...l.parts.map(p => Math.min(...zones.map(z => Math.max(z[0] - p.r, p.x - z[2], z[1] - p.b, p.y - z[3])))));
      };
      // (Within 1 px. The digital time's width is measured from what it showed last, so two ways to one size can differ by
      // a fraction of a pixel.)
      const near = (a, b) => (a == null && b == null) || (a != null && b != null && Math.abs(a - b) <= 1);
      for (const [vw, vh, corner, cases] of [[1366, 768, null, [['dd', 'words'], ['dd'], ['all'], ['all', 'words'], ['ad'], ['y']]], [1366, 657, null, [['dd'], ['dd', 'words']]],
        [1024, 600, null, [['dd', 'words'], ['dd', 'words', 'set']]], [1536, 730, null, [['dd'], ['dd', 'words']]], [1280, 800, 'on', [['dd'], ['dd', 'led'], ['all'], ['y']]], [1024, 768, 'on', [['dd'], ['all', 'words'], ['ad']]],
        [1280, 720, 'on', [['dd', 'words'], ['all', 'words']]], [1536, 864, 'on', [['dd', 'words']]],
        // (Where the date sits right under the time, close to the corner clock: 5, 8, and 8.4 px clear without the corners.)
        [1366, 600, 'on', [['dd']]], [1366, 618, 'on', [['dd']]], [1366, 620, 'on', [['dd']]], [1366, 664, null, [['dd', 'led']]], [1920, 600, 'on', [['all']]]]) {
        const { ctx, page } = await newBoard(WED, { viewport: { width: vw, height: vh } });
        if (corner) await setCornerClock(page, corner);
        for (const [m, ...extras] of cases) {
          const ik = await openClock(page, 600, 400);
          await mix(page, ik, m); for (const id of extras) await choose(page, ik, id);
          await page.evaluate(([ik, w, h]) => window.__board21.setRect(ik, { x: 0, y: 0, w, h }), [ik, vw, vh]); await page.waitForTimeout(700);
          const a = await lookAt(page, ik);
          await page.evaluate(ik => window.__board21.setMaximized(ik, true), ik); await page.waitForTimeout(900);
          const b = await lookAt(page, ik);
          await page.evaluate(ik => window.__board21.deleteInstance(ik), ik); await page.waitForTimeout(300);
          const name = `${NAME[m]}${extras.map(e => ({ words: ', Time in words', led: ', LCD look', set: ', setting the time' })[e]).join('')} on ${vw} × ${vh}${corner ? ', Clock in the corner On' : ''}`;
          if (!b.corners) { off.push(`${name}: no corners (${JSON.stringify(b.corners)})`); continue; }
          // (The date alone keeps its 2.2:1 shape unless it fills the board, so it has no window of the same size.)
          const g0 = a.W === b.W && a.H === b.H ? gap(a, b.corners) : -Infinity, g1 = gap(b, b.corners);
          // (8 px clear, within the suite's rounding of font boxes)
          if (g0 >= 8.3) {
            same.push(`${name}: ${g0 >= 10 ? Math.round(g0) : g0.toFixed(1)} px clear`);
            const keys = l => [l.t, l.dial && l.dial.w, l.sizes && l.sizes.big, l.sizes && l.sizes.md, l.date && l.date.x, l.date && l.date.y, l.time && l.time.y];
            if (a.where !== b.where || a.stack !== b.stack || keys(a).some((v, i) => !near(v, keys(b)[i]))) off.push(`${name}: the date was ${Math.round(g0)} px clear, yet filling the board changes it: ${said(a)} → ${said(b)}`);
          } else {
            cut.push(`${name}: ${g0 > -Infinity ? Math.round(g0) + ' → ' : ''}${g1.toFixed(1)} px`);
            if (!(g1 >= 7.5) || clashes(b).length) off.push(`${name}: the date comes within ${g1.toFixed(1)} px of the board’s buttons${clashes(b).length ? ', overlaps ' + clashes(b).join(', ') : ''} (${said(b)})`);
            // It gives up only what it must: where the date keeps its place and style and the time or dial shrinks, the
            // date ends no more than 12 px from the buttons.
            const less = (a.t != null && b.t < a.t - .5) || (a.dial && b.dial && b.dial.w < a.dial.w - .5);
            if (a.W === b.W && a.H === b.H && a.where === b.where && a.stack === b.stack && less && g1 > 12) off.push(`${name}: the Clock gives up more than it must, the date ends ${g1.toFixed(1)} px from the board’s buttons (${said(a)} → ${said(b)})`);
          }
        }
        await ctx.close();
      }
      ok(!off.length && same.length >= 11 && cut.length >= 6, `filling the board, a date already 8 px clear of the board’s buttons changes nothing (${same.join('; ')}), and one that isn’t moves up or shrinks to stay 8 px clear, giving up only what it must (${cut.join('; ')})${off.length ? ': off: ' + off.join(' | ') : ''}`);
      const drops = [], ran = [];
      for (const corner of ['off', 'on']) {
        const { ctx, page } = await newBoard(WED, { viewport: { width: 1366, height: 700 } });
        await setCornerClock(page, corner);
        const ik = await openClock(page, 600, 400);
        await mix(page, ik, 'dd'); await choose(page, ik, 'words');
        await page.evaluate(ik => window.__board21.setMaximized(ik, true), ik); await page.waitForTimeout(900);
        let last = null;
        for (let vh = 700; vh <= 820; vh += 4) {
          await page.setViewportSize({ width: 1366, height: vh }); await page.waitForTimeout(450);
          const l = await look(page, ik), now = { at: `${l.W} × ${l.H}`, t: l.t, md: l.sizes && l.sizes.md };
          if (last && (now.t < last.t - 1 || !(now.md >= last.md - 1))) drops.push(`Clock in the corner ${corner === 'on' ? 'On' : 'Off'}, ${last.at} → ${now.at}: time ${last.t.toFixed(1)} → ${now.t.toFixed(1)}, date ${last.md && last.md.toFixed(1)} → ${now.md && now.md.toFixed(1)}`);
          last = now;
        }
        ran.push(`Clock in the corner ${corner === 'on' ? 'On' : 'Off'}: time ${last.t.toFixed(1)} at ${last.at}`);
        await ctx.close();
      }
      ok(!drops.length && ran.length === 2, `Digital + Date with Time in words filling a board that grows from 1366 × 700 to 1366 × 820, 4 px at a time: the time and the date never shrink (${ran.join('; ')})${drops.length ? ': ' + drops.join(' | ') : ''}`);
    });

    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  ['Clock: the Date view, maximizing and the corner clock', async (browser) => {
    const { errors, part, F, choose, FRI, newBoard, openClock, NAME, mix, look, said } = dateView(browser);

    // ---- 20. Maximizing from the ⌄ menu: nothing changes before the window starts to grow, and then the time only grows.
    // The board's buttons count only once the window has its full size. Restore is the same backwards: nothing changes
    // before the window starts to shrink, and then the time only shrinks. (With Clock in the corner On, the Clock gives
    // up room for the corner clock on these boards.)
    await part('Maximizing', async () => {
      const off = [], seen = [];
      for (const [vw, vh, m, extras, corner] of [[1366, 768, 'dd', ['words']], [1024, 768, 'all', ['words']], [1920, 1080, 'all', ['words']], [1366, 657, 'dd', ['words'], 'on'], [1180, 820, 'all', ['words'], 'on']]) {
        const { ctx, page } = await newBoard(FRI, { viewport: { width: vw, height: vh } });
        if (corner) await setCornerClock(page, corner);
        const ik = await openClock(page);
        await mix(page, ik, m); for (const id of extras) await choose(page, ik, id);
        await page.evaluate(([ik, r]) => window.__board21.setRect(ik, r), [ik, { x: Math.round((vw - 600) / 2), y: Math.round((vh - 440) / 2), w: 600, h: 440 }]);
        await page.mouse.move(5, 5); await page.waitForTimeout(500);
        const name = `${NAME[m]} with Time in words on ${vw} × ${vh}${corner ? ', Clock in the corner On' : ''}`;
        for (const act of ['maximize', 'restore']) {
          await F(page, ik, () => {
            // Each layout as it's made, after the Clock's own handlers for the window's resize and the board's news of it.
            window.__frames = []; window.__rec = true;
            const q = s => document.querySelector(s), vis = el => !!el && !el.closest('[hidden]') && el.getClientRects().length > 0;
            const f = () => {
              if (!window.__rec) return;
              const stack = vis(q('#stack')), line = !stack && vis(q('#line'));
              const d = stack || line ? q(stack ? '#stack' : '#line').getBoundingClientRect() : null, c = ['#analog', '#dig'].map(q).filter(vis).map(e => e.getBoundingClientRect());
              const where = !d || !c.length ? '-' : d.left >= Math.max(...c.map(r => r.right)) - 2 ? 'beside' : d.top >= Math.max(...c.map(r => r.bottom)) - 2 ? 'under' : 'under the digital time';
              window.__frames.push({ w: innerWidth, h: innerHeight, t: vis(q('#time')) ? parseFloat(getComputedStyle(q('#time')).fontSize) : null,
                date: stack ? parseFloat(getComputedStyle(q('#weekday')).fontSize) : line ? parseFloat(getComputedStyle(q('#line')).fontSize) : null, style: (stack ? 'stack' : line ? 'line' : '-') + ' ' + where });
            };
            f();
            if (!window.__hooked) { window.__hooked = true; addEventListener('resize', () => window.__f()); Board21.on('resize', () => window.__f()); }
            window.__f = f;
          });
          await page.click(`.win[data-ikey="${ik}"] .win-label`); await page.waitForTimeout(200); await page.click(`#menu [data-act="${act}"]`);
          await page.waitForTimeout(900);
          const frames = await F(page, ik, () => { window.__rec = false; return window.__frames; });
          // (The board's news can come before the window's own resize, so a record can show the last layout at the next size.)
          const [b0] = frames, end = frames[frames.length - 1], grow = [], max = act === 'maximize';
          let moved = false;
          for (let i = 1; i < frames.length; i++) {
            const p = frames[i - 1], s = frames[i];
            if (max && s.w >= end.w - 2 && s.h >= end.h - 2) break;   // (at its full size, where the board's buttons count)
            if (s.w === b0.w && s.h === b0.h) {
              if (s.style !== b0.style || Math.abs(s.date - b0.date) > 1 || Math.abs(s.t - b0.t) > 1) grow.push(`still ${s.w} × ${s.h}: time ${b0.t} → ${s.t}, date ${b0.style} ${b0.date} → ${s.style} ${s.date}`);
              continue;
            }
            const first = !moved; moved = true;
            if (!max && first) continue;   // (its first smaller size, where the board's buttons stop counting)
            if (s.t != null && p.t != null && (max ? s.t < p.t - 1 : s.t > p.t + 1)) grow.push(`${p.w} × ${p.h} → ${s.w} × ${s.h}: time ${p.t} → ${s.t}`);
          }
          seen.push(`${name}, ${max ? 'maximized' : 'restored'}: ${new Set(frames.map(f => f.w + '×' + f.h)).size} sizes`);
          if (grow.length || new Set(frames.map(f => f.w)).size < 3) off.push(`${name}, ${max ? 'maximized' : 'restored'}: ${grow.join('; ') || 'no frames while it moved'}`);
        }
        await ctx.close();
      }
      ok(!off.length && seen.length === 10, `maximizing, the time and the date don’t change before the window starts to grow, and then the time only grows. Restoring, the same backwards (${seen.join('; ')})${off.length ? ': ' + off.join(' | ') : ''}`);
    });

    // ---- 21. Already filling the board: Clock in the corner turned On in Settings, then Off, and Full screen on Auto. The
    // date lays out again each time, clear of the corner clock.
    await part('The corner clock comes and goes', async () => {
      const off = [], seen = [];
      const state = async (page, ik, what) => {
        await page.waitForTimeout(800);
        const l = await look(page, ik), c = await F(page, ik, () => Board21.context.window.corners || null);
        const marks = await page.evaluate(ik => {
          const f = document.querySelector(`.win[data-ikey="${ik}"] iframe`).getBoundingClientRect();
          return Array.from(document.querySelectorAll('.picker-btn, .corner-clock')).filter(e => !e.hidden && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
            .map(e => { const r = e.getBoundingClientRect(); return { x: r.left - f.left, y: r.top - f.top, r: r.right - f.left, b: r.bottom - f.top, clock: e.classList.contains('corner-clock') }; });
        }, ik);
        const hit = l.parts.filter(p => marks.some(z => p.x < z.r + 2 && p.r > z.x - 2 && p.y < z.b + 2 && p.b > z.y - 2));
        seen.push(`${what}: ${marks.some(z => z.clock) ? 'corner clock' : 'no corner clock'}, ${l.stack ? 'stack' : 'line'} ${l.sizes && l.sizes.big}px`);
        if (hit.length || !l.date) off.push(`${what}: the date is under the board’s buttons (${said(l)}; corners ${JSON.stringify(c)})`);
        return marks.some(z => z.clock);
      };
      for (const [vw, vh, m] of [[1024, 768, 'all'], [1366, 768, 'dd']]) {
        const { ctx, page } = await newBoard(FRI, { viewport: { width: vw, height: vh } });
        await setCornerClock(page, 'off');
        const ik = await openClock(page, 700, 500);
        await mix(page, ik, m); await choose(page, ik, 'words');
        await page.evaluate(ik => window.__board21.setMaximized(ik, true), ik);
        await state(page, ik, `${NAME[m]} on ${vw} × ${vh}, Off`);
        await setCornerClock(page, 'on');
        if (!await state(page, ik, 'then On')) off.push('no corner clock after On');
        await setCornerClock(page, 'off');
        await state(page, ik, 'then Off');
        await ctx.close();
      }
      const { ctx, page } = await newBoard(FRI, { viewport: { width: 1024, height: 768 } });
      const ik = await openClock(page, 700, 500);
      await mix(page, ik, 'all'); await choose(page, ik, 'words');
      await page.evaluate(ik => window.__board21.setMaximized(ik, true), ik);
      await state(page, ik, 'all three on 1024 × 768, Auto');
      await page.click('.picker-btn.left'); await page.waitForTimeout(300); await page.click('.panel.open [data-ctl="fullscreen"]'); await page.waitForTimeout(600);
      if (await page.locator('#panel.open').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
      if (!await state(page, ik, 'then Full screen')) off.push('no corner clock in full screen');
      await ctx.close();
      ok(!off.length, `filling the board, the date stays clear of the corner clock as it comes and goes (${seen.join('; ')})${off.length ? ': off: ' + off.join(' | ') : ''}`);
    });

    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ];
};
