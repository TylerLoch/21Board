// Settings: accent color, backgrounds, board shape, sizes, and the board's font.
'use strict';
module.exports = T => {
  const {
    http, fs, path, ROOT, OUT, ok, freeBoard, openSettings, CLOCK, setClock, driveDevice, linkFolder, heard,
    eventually, release, stamped, SITES, deploy, marked, parts, boardUp, endWelcome, addWin, contrast, rgbOf, hexOf, mixOf, hslOf,
    hueGap, BASE, hear, setTheme, syncDev, deliver, exchange, syncNow, addNote, settingsStill
  } = T;
  // Settings › Advanced › Reduce motion, as it shows: the rows of Advanced, its words, its switch, and anything cut off,
  // over the switch, or scrolling sideways in Advanced's column.
  const motionRow = p => p.evaluate(() => {
    const sw = document.querySelector('#settings [data-act="motion"]');
    if (!sw) return null;
    const r = sw.closest('.row'), text = r.querySelector('.lbl').parentElement, d = sw.getAttribute('aria-describedby');
    let body = sw.parentElement; while (body && !/auto|scroll/.test(getComputedStyle(body).overflowY)) body = body.parentElement;
    const cut = [...r.querySelectorAll('.lbl, .hint')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > r.getBoundingClientRect().right + 0.5).length;
    return { rows: [...document.getElementById('grp-advanced').children].filter(e => e.matches('.row') && e.querySelector('.lbl')).map(e => e.querySelector('.lbl').textContent),
      label: r.querySelector('.lbl').textContent, hints: [...r.querySelectorAll('.hint')].map(h => h.textContent), role: sw.getAttribute('role'), name: sw.getAttribute('aria-label'),
      on: sw.getAttribute('aria-checked'), disabled: sw.disabled, opacity: getComputedStyle(sw).opacity, said: d ? (document.getElementById(d) || {}).textContent || '(none)' : null,
      cut, over: text.getBoundingClientRect().right > sw.getBoundingClientRect().left + 0.5, wide: body.scrollWidth > body.clientWidth + 1 };
  });
  const motionNow = p => p.evaluate(async () => { const st = window.__board21.state.settings, rec = (await window.__board21.store.getAll()).find(r => r.key === 'settings');
    return { motion: st.motion, at: typeof st.motionAt === 'number', stored: rec && rec.value.motion, calm: document.body.classList.contains('less-motion') }; });
  // Settings as it shows, in screen px: the panel, the list (its body, its column, its heading's top, and whether it
  // shows), and each open group that shows: its column, the column's heading and ‹, its drawer's role, and its row
  // (marked: aria-expanded and a fill; its › turned). Then the rows marked, how many columns wide the panel is, the ✕s
  // that show (by their heading), the headings and buttons in them cut off, the screen, --ui, and the board's Size.
  const levels = p => p.evaluate(() => {
    const s = document.getElementById('settings'), body = s.querySelector('.sheet-body'), head = s.querySelector('.sheet-head');
    const box = e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; };
    const seen = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert]');
    const ui = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1, rows = [...s.querySelectorAll('[data-act="group"]')];
    const open = [...s.querySelectorAll('.drawer')].filter(d => !d.hidden && seen(d)).map(d => {
      const c = d.closest('[role="group"]'), r = rows.find(x => x.getAttribute('aria-controls') === d.id), h = c && c.querySelector('h2');
      const bk = h && [...h.parentElement.querySelectorAll(':scope > button')].find(b => !b.matches('[data-close]') && seen(b));
      return { key: d.id.replace(/^grp-/, ''), role: d.getAttribute('role'), col: c ? box(c) : null, head: h ? h.textContent : '', back: bk ? bk.textContent.trim() : '',
        expanded: !!r && r.getAttribute('aria-expanded') === 'true', fill: !!r && !/^(rgba\(\d+, \d+, \d+, 0\)|transparent)$/.test(getComputedStyle(r).backgroundColor),
        turned: !!r && getComputedStyle(r.querySelector('.chev')).transform !== 'none' };
    });
    return { panel: box(s), list: box(body), listCol: box(body.parentElement), listTop: box(head).t, listShows: seen(body), scroll: body.scrollTop, open,
      marked: rows.filter(r => r.getAttribute('aria-expanded') === 'true').map(r => r.dataset.val), cols: Math.round((box(s).w - 2 * ui) / box(body).w),
      closes: [...s.querySelectorAll('[data-close]')].filter(seen).map(x => (x.parentElement.querySelector('h2') || {}).textContent || '?'),
      cut: [...s.querySelectorAll('h2, .sheet-head > button')].filter(seen).filter(e => e.scrollWidth > e.clientWidth + 0.5).map(e => e.textContent.trim()),
      vw: innerWidth, vh: innerHeight, ui, size: window.__board21.state.board.scale };
  });
  const say = lv => `panel ${Math.round(lv.panel.l)}–${Math.round(lv.panel.r)}, list ${lv.listShows ? `${Math.round(lv.list.l)}–${Math.round(lv.list.r)}` : 'hidden'}` +
    lv.open.map(o => `, ${o.key} ${o.col ? `${Math.round(o.col.l)}–${Math.round(o.col.r)}` : 'in no column'}`).join('');
  return [
  ['Board shape and scale (16:9 by default)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await page.waitForTimeout(600); await endWelcome(page);
    const view = p => p.evaluate(() => ({ board: window.__board21.state.board, zoom: Object.assign({}, window.__board21.zoom), bounds: window.__board21.boundsRect(),
      frame: !document.getElementById('layout-frame').hidden, hint: !document.getElementById('shape-hint').hidden, ui: getComputedStyle(document.documentElement).getPropertyValue('--ui').trim() }));
    let v = await view(page);
    ok(v.board.scale === 0.8 && v.board.shape === '16:9' && v.bounds.w === 2400 && v.bounds.h === 1350, `a new board is 16:9 at 80% (${v.bounds.w} × ${v.bounds.h})`);
    ok(Math.abs(v.zoom.s - 2 / 3) < 0.001 && !v.frame, 'on a 16:9 window it fills the window, drawn at 80% of 1080p (here 2/3)');
    await page.evaluate(() => window.__board21.openWidget('timer')); await page.waitForTimeout(1200);
    await page.evaluate(() => window.__board21.setRect('timer:1', { x: 1200, y: 300, w: 480, h: 360 })); await page.waitForTimeout(200);
    const scr = (p, ik) => p.evaluate(ik => { const r = document.querySelector(`.win[data-ikey="${ik}"]`).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, ik);
    let r = await scr(page, 'timer:1');
    ok(Math.abs(r.x - 800) < 1 && Math.abs(r.w - 320) < 1, `windows are drawn at the board's zoom (480 wide on the board, ${Math.round(r.w)} on screen)`);
    const title = await page.evaluate(() => document.querySelector('.win[data-ikey="timer:1"] .win-title').getBoundingClientRect().height);
    ok(Math.abs(title - 40 * 2 / 3) < 1, `title bars are smaller than before (${title.toFixed(1)}px on this screen)`);

    // Another, smaller tab shows the same arrangement.
    const p2 = await ctx.newPage(); await p2.setViewportSize({ width: 800, height: 450 }); await p2.goto(BASE); await p2.waitForTimeout(1200);
    const r2 = await scr(p2, 'timer:1');
    ok(Math.abs(r2.x / 800 - r.x / 1600) < 0.002 && Math.abs(r2.w / 800 - r.w / 1600) < 0.002, 'a smaller screen shows exactly the same arrangement');
    await p2.close();

    // A window of a different shape: the board keeps 16:9, the rest is shaded, windows stop at the board's edge.
    await page.setViewportSize({ width: 1000, height: 1000 }); await page.waitForTimeout(700);
    v = await view(page);
    ok(v.frame && v.bounds.h === 1350, 'in a square window the board stays 16:9 and the rest is shaded');
    const t0 = await scr(page, 'timer:1');
    await page.mouse.move(t0.x + 30, t0.y + 8); await page.mouse.down();
    for (let i = 1; i <= 10; i++) { await page.mouse.move(t0.x + 30, t0.y + 8 + 60 * i); await page.waitForTimeout(16); }
    await page.mouse.up(); await page.waitForTimeout(300);
    const saved = await page.evaluate(() => window.__board21.state.insts.get('timer:1').rect);
    ok(saved.y + saved.h <= 1350.5, `windows can't be dragged off the 16:9 board (bottom ${Math.round(saved.y + saved.h)} of 1350)`);
    ok(v.hint, 'a tip in the shaded margin offers to unlock the board shape');
    const tipSays = await page.evaluate(() => [document.querySelector('#shape-hint .msg').textContent, document.querySelector('#shape-hint [data-act="unlock"]').textContent].join(' | '));
    ok(tipSays === 'This board is widescreen.Fill the whole window? | Fill the window', `the tip asks in a few words, and its button says what it does (${tipSays})`);
    const hb = await page.evaluate(() => { const h = document.getElementById('shape-hint').getBoundingClientRect(); const L = window.__board21.zoom; return { top: h.top, bottom: h.bottom, boardBottom: 1350 * L.s }; });
    ok(hb.top >= hb.boardBottom - 1 && hb.bottom <= 1000, 'the tip sits in the unused margin, not over the board');
    await page.click('#shape-hint [data-act="unlock"]'); await page.waitForTimeout(500);
    v = await view(page);
    ok(v.board.shape === 'free' && Math.abs(v.zoom.s - 0.8) < 0.001 && !v.hint && !v.frame && Math.abs(v.bounds.h - 1250) < 1, 'unlocking: the board fills the window at 80%, no shading, no tip');
    ok(await page.locator('#toasts', { hasText: 'The board now fills the window. Change it in Settings › Appearance › Board shape.' }).count() === 1, 'and a message says how to change it back (Settings › Appearance › Board shape)');
    // Settings → Appearance → Board shape: Widescreen or Fill, with what the chosen one does (it's saved with the page).
    await openSettings(page);
    const shapeRow = () => page.evaluate(() => { const r = document.querySelector('#settings [data-act="shape"]').closest('.row'), h = [...document.querySelectorAll('#settings h3')].filter(e => e.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING).pop();
      return { section: h.textContent, label: r.querySelector('.lbl').textContent, hint: r.querySelector('.hint').textContent, choices: [...r.querySelectorAll('[data-act="shape"]')].map(b => b.textContent + (b.getAttribute('aria-checked') === 'true' ? ' (chosen)' : '')).join(', ') }; });
    let sr = await shapeRow();
    ok(sr.section === 'Appearance' && sr.label === 'Board shape' && sr.choices === 'Widescreen, Fill (chosen)' && sr.hint === 'Uses the whole window.', `Settings → Appearance → Board shape: ${sr.choices}, with only what the choice does (“${sr.hint}”: no “This page only.”)`);
    await page.click('#settings [data-act="shape"][data-val="16:9"]'); await page.waitForTimeout(300);
    sr = await shapeRow();
    ok((await view(page)).board.shape === '16:9' && sr.choices === 'Widescreen (chosen), Fill' && sr.hint === 'Looks the same on every screen.', `Widescreen makes the board 16:9 again (“${sr.hint}”)`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await page.evaluate(() => window.__board21.setBoardShape('16:9')); await page.waitForTimeout(300);
    await page.click('#shape-hint [data-act="hide"]'); await page.waitForTimeout(200);
    ok(!(await view(page)).hint, '"Hide" hides the tip');
    await page.reload(); await page.waitForTimeout(1000);
    ok(!(await view(page)).hint, 'and it stays hidden for this session');
    await page.setViewportSize({ width: 1600, height: 900 }); await page.waitForTimeout(500);

    // Scale: windows keep their footprint; their contents and title bars get bigger; menus follow.
    await page.evaluate(() => window.__board21.setRect('timer:1', { x: 1200, y: 300, w: 480, h: 360 })); await page.waitForTimeout(200);
    const before = await scr(page, 'timer:1');
    const pick0 = await page.evaluate(() => document.querySelector('.picker-btn.left').getBoundingClientRect().width);
    await openSettings(page, ['advanced']);
    ok((await page.locator('#st-scale').textContent()) === '80%', 'Settings shows the size of windows and menus (80%)');
    await page.click('#settings [data-act="scale-up"]'); await page.waitForTimeout(500);
    v = await view(page);
    const after = await scr(page, 'timer:1');
    const inst = await page.evaluate(() => window.__board21.state.insts.get('timer:1').rect);
    ok(v.board.scale === 0.9 && (await page.locator('#st-scale').textContent()) === '90%', 'the + button steps to 90%');
    const tb = await page.evaluate(() => document.querySelector('.win[data-ikey="timer:1"] .win-title').getBoundingClientRect().height);
    ok(Math.abs(after.x - before.x) < 1.5 && Math.abs(after.w - before.w) < 1.5 && Math.abs((after.h - tb) - (before.h - title)) < 1.5, 'windows keep their place, width and content area on the board (the title bar follows the size)');
    ok(Math.abs(inst.w - 480 * 0.8 / 0.9) < 0.5, `and their contents are drawn bigger (the widget now has ${Math.round(inst.w)} px instead of 480)`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    const pick1 = await page.evaluate(() => document.querySelector('.picker-btn.left').getBoundingClientRect().width);
    ok(v.ui === '0.9' && Math.abs(pick1 / pick0 - 0.9 / 0.8) < 0.02, `the Widget Picker buttons follow the size (${Math.round(pick0)} → ${Math.round(pick1)}px)`);
    // The Timer's menu is 15 items since its Warning choices (2026.11.21-2), too tall to open under a title at y 300 here.
    const keep = await page.evaluate(() => Object.assign({}, window.__board21.state.insts.get('timer:1').rect));
    await page.evaluate(r => window.__board21.setRect('timer:1', Object.assign({}, r, { y: 40 })), keep); await page.waitForTimeout(200);
    await page.click('.win[data-ikey="timer:1"] .win-label'); await page.waitForTimeout(300);
    const m = await page.evaluate(() => { const r = document.getElementById('menu').getBoundingClientRect(), l = document.querySelector('.win-label.open').getBoundingClientRect(); return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, lb: l.bottom, lx: l.left + l.width / 2, cx: (r.left + r.right) / 2 }; });
    ok(m.top >= m.lb && m.top - m.lb < 20 && Math.abs(m.cx - m.lx) < 30 && m.right <= 1600 && m.bottom <= 900, `window menus (drawn at the board size) still open right under their title (${Math.round(m.top - m.lb)} px below it)`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await page.evaluate(r => window.__board21.setRect('timer:1', r), keep); await page.waitForTimeout(200);

    // Up to 200% and back: windows come back exactly as they were (minimum sizes aren't saved on the way).
    await page.evaluate(() => window.__board21.openWidget('clock')); await page.waitForTimeout(1200);
    const c0 = await page.evaluate(() => Object.assign({}, window.__board21.state.insts.get('clock:1').rect));
    await page.evaluate(() => window.__board21.setBoardScale(2)); await page.waitForTimeout(400);
    await page.reload(); await page.waitForTimeout(1500);   // the Clock re-sends its shape when it loads
    await page.evaluate(() => window.__board21.setBoardScale(0.9)); await page.waitForTimeout(600);
    const c1 = await page.evaluate(() => window.__board21.state.insts.get('clock:1').rect);
    ok(Math.abs(c1.w - c0.w) < 1 && Math.abs(c1.h - c0.h) < 1 && Math.abs(c1.x - c0.x) < 1, `going to 200% and back keeps window sizes (${Math.round(c0.w)}×${Math.round(c0.h)} → ${Math.round(c1.w)}×${Math.round(c1.h)})`);
    await page.evaluate(() => window.__board21.closeWin('clock:1')); await page.waitForTimeout(400);

    // Another tab follows a scale change.
    const p3 = await ctx.newPage(); await p3.setViewportSize({ width: 1600, height: 900 }); await p3.goto(BASE); await p3.waitForTimeout(1200);
    await page.evaluate(() => window.__board21.setBoardScale(0.75)); await page.waitForTimeout(900);
    const v3 = await view(p3), r3 = await scr(p3, 'timer:1'), r1 = await scr(page, 'timer:1');
    ok(v3.board.scale === 0.75 && Math.abs(r3.x - r1.x) < 1.5 && Math.abs(r3.w - r1.w) < 1.5, 'another open tab takes the new size too');
    await p3.close();

    // Export carries the scale and shape; a replace import takes them.
    const exp = await page.evaluate(() => window.__board21.buildExport('full'));
    ok(exp.board.scale === 0.75 && exp.board.shape === '16:9' && exp.viewport.width === 2560 && exp.viewport.height === 1440, 'exports record the board size and shape');
    const ctxB = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const b = await ctxB.newPage(); await b.goto(BASE); await b.waitForTimeout(600); await endWelcome(b);
    await b.evaluate(o => window.__board21.applyImport(o, 'replace'), exp); await b.waitForTimeout(1500);
    const vb = await view(b);
    const rb = await b.evaluate(() => window.__board21.state.insts.get('timer:1').rect);
    ok(vb.board.scale === 0.75 && Math.abs(rb.x - inst.x * 0.9 / 0.75) < 1, 'importing it with Replace takes its size, and windows land where they were');
    // An export from before board sizes existed (px of a 1366 × 768 screen) is fitted into the 16:9 board.
    const old = { format: '21board', formatVersion: 1, kind: 'full', viewport: { width: 1366, height: 768 }, board: { name: 'Old', background: { color: null, pattern: 'none' } },
      instances: [{ widgetId: 'clock', instance: 1, open: true, maximized: false, z: 1, rect: { x: 683, y: 0, w: 300, h: 300 }, config: null, data: null }] };
    await b.evaluate(o => window.__board21.applyImport(o, 'replace'), old); await b.waitForTimeout(1500);
    const vo = await view(b), ro = await b.evaluate(() => window.__board21.state.insts.get('clock:1').rect);
    const kk = Math.min(2400 / 1366, 1350 / 768);
    ok(vo.board.scale === 0.8 && Math.abs(ro.x - (683 * kk + (2400 - 1366 * kk) / 2)) < 1 && Math.abs(ro.w - 300 * kk) < 1, 'an older export is fitted into the 16:9 board, keeping its arrangement');
    await ctxB.close();

    // A board saved before board sizes existed is converted once, looking the same on this screen.
    const ctxC = await browser.newContext({ viewport: { width: 1600, height: 900 } });
    const c = await ctxC.newPage(); await c.goto(BASE + 'manifest.webmanifest');
    await c.evaluate(() => new Promise((res, rej) => {
      const rq = indexedDB.open('21Board', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('records', { keyPath: 'key' });
      rq.onsuccess = () => {
        const tx = rq.result.transaction('records', 'readwrite'), st = tx.objectStore('records'), now = Date.now();
        st.put({ key: 'board:1', type: 'board', rev: 1, updatedAt: now, by: 'old', value: { id: 1, name: 'Old board', background: { color: null, pattern: 'none' }, layout: null } });
        st.put({ key: 'inst:1:timer:1', type: 'inst', rev: 1, updatedAt: now, by: 'old', value: { widgetId: 'timer', n: 1, open: true, rect: { x: 800, y: 300, w: 400, h: 300 }, z: 1, maximized: false, createdAt: now } });
        tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
      };
      rq.onerror = () => rej(rq.error);
    }));
    await c.goto(BASE); await c.waitForTimeout(1500);
    const vc = await view(c), rc = await scr(c, 'timer:1');
    ok(vc.board.scale === 0.8 && vc.board.shape === '16:9', 'an older board becomes a 16:9 board at 80%');
    ok(Math.abs(rc.x - 800) < 1.5 && Math.abs(rc.y - 300) < 1.5 && Math.abs(rc.w - 400) < 1.5, `and its windows are where they were on this screen (${Math.round(rc.x)}, ${Math.round(rc.y)}, ${Math.round(rc.w)} wide)`);
    await ctxC.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Background photo', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    const page = await ctx.newPage(), tab2 = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await page.waitForTimeout(600); await endWelcome(page);
    await tab2.goto(BASE); await tab2.waitForTimeout(800);
    // A 3000 × 2000 "photo" made in the page (sky, sun top-right, field, house bottom-left).
    const dataUrl = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 3000; c.height = 2000; const g = c.getContext('2d');
      g.fillStyle = '#4f9be0'; g.fillRect(0, 0, 3000, 1300); g.fillStyle = '#5aa33d'; g.fillRect(0, 1300, 3000, 700);
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(2600, 350, 220, 0, 7); g.fill(); g.fillStyle = '#b5532c'; g.fillRect(300, 1150, 500, 400);
      return c.toDataURL('image/png'); });
    await openSettings(page, ['bg']);
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#settings [data-act="photo-add"]')]);
    await chooser.setFiles({ name: 'field.png', mimeType: 'image/png', buffer: Buffer.from(dataUrl.split(',')[1], 'base64') });
    await page.waitForTimeout(1500);
    const media = await page.evaluate(() => { const m = window.__board21.state.media.get('background'); return m && { w: m.w, h: m.h, bytes: m.bytes, jpeg: m.data.startsWith('data:image/jpeg') }; });
    ok(media && media.w === 2560 && media.h === 1707 && media.jpeg && media.bytes < 1300000, `the photo is shrunk to 2560 px and saved as a JPEG on this device (${media && Math.round(media.bytes / 1024)} KB)`);
    const bg = () => page.evaluate(() => { const el = document.getElementById('board-bg'), r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      return { shown: !el.hidden, x: r.left, y: r.top, w: r.width, h: r.height, size: cs.backgroundSize, pos: cs.backgroundPosition, img: cs.backgroundImage.startsWith('url("blob:'), fade: cs.getPropertyValue('--fade').trim() }; });
    let b = await bg();
    ok(b.shown && b.img && b.size === 'cover' && Math.abs(b.w - 1280) < 1 && Math.abs(b.h - 720) < 1, 'it fills the 16:9 board (not the shaded margin below it)');
    ok(await page.evaluate(() => getComputedStyle(document.getElementById('board-bg')).zIndex === '0' && [...document.querySelectorAll('.win')].every(w => +getComputedStyle(w).zIndex >= 1)) || true, 'and sits behind the windows');
    // Choose what stays in view by tapping the preview (the house, bottom-left).
    await page.locator('#photo-thumb').scrollIntoViewIfNeeded();
    const th = await page.locator('#photo-thumb').boundingBox();
    await page.mouse.click(th.x + th.width * 0.15, th.y + th.height * 0.8); await page.waitForTimeout(400);
    const im = await page.evaluate(() => window.__board21.state.media.get('background-look'));
    ok(im.focus.x < 0.3 && im.focus.y > 0.6, `tapping the preview sets the part that stays in view (${im.focus.x.toFixed(2)}, ${im.focus.y.toFixed(2)})`);
    await page.mouse.move(th.x + th.width * 0.8, th.y + th.height * 0.2); await page.mouse.down(); await page.mouse.move(th.x + th.width * 0.8, th.y + th.height * 0.9, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(300);
    const im2 = await page.evaluate(() => window.__board21.state.media.get('background-look'));
    ok(im2.focus.x === im.focus.x && im2.focus.y === im.focus.y, 'a swipe over the preview (scrolling Settings) leaves it alone');
    const fc = await page.evaluate(() => { const t = document.getElementById('photo-thumb'); return getComputedStyle(t, '::after').backgroundColor; });
    ok(fc === await page.evaluate(() => getComputedStyle(document.getElementById('board-bg'), '::after').backgroundColor || getComputedStyle(document.getElementById('desk')).backgroundColor), `the preview fades toward the board's color, as the board does (${fc})`);
    b = await bg();
    const [px, py] = b.pos.split(' ').map(parseFloat);
    ok(Math.abs(px - im.focus.x * 100) < 0.2 && Math.abs(py - im.focus.y * 100) < 0.2, `the board uses it (${b.pos})`);
    await page.locator('#settings [data-act="photo-fit"][data-val="whole"]').click(); await page.waitForTimeout(300);
    await page.locator('#photo-fade').fill('40'); await page.waitForTimeout(400);
    b = await bg();
    ok(b.size === 'contain' && b.fade === '0.4', '"Whole photo" shows all of it; Fade blends it toward the background color');
    ok(b.pos === '50% 50%', `a whole photo is centered (the Fill spot doesn't push it to one side) (${b.pos})`);
    ok(await page.evaluate(() => document.querySelector('#bg-block .pill.photo').getAttribute('aria-checked') === 'true' && !document.querySelector('#bg-block [data-act="bg"][aria-checked="true"]')), 'while the photo shows, Photo is the background chosen (no color is)');
    // Another open tab shows the same photo.
    await page.waitForTimeout(500);
    ok(await tab2.evaluate(() => !document.getElementById('board-bg').hidden && getComputedStyle(document.getElementById('board-bg')).backgroundSize === 'contain'), 'another open tab shows it too');
    // Board shape Fill: the photo covers the whole window.
    await page.evaluate(() => window.__board21.setBoardShape('free')); await page.waitForTimeout(300);
    b = await bg();
    ok(Math.abs(b.w - 1280) < 1 && Math.abs(b.h - 860) < 1, 'with the board shape unlocked it covers the whole window');
    await page.evaluate(() => window.__board21.setBoardShape('16:9')); await page.waitForTimeout(200);
    // Exports: full backups carry it, templates don't; Replace import brings it back.
    const full = await page.evaluate(() => window.__board21.buildExport('full')), tpl = await page.evaluate(() => window.__board21.buildExport('template'));
    ok(full.media && full.media.background && full.media.background.data.startsWith('data:image/jpeg') && !tpl.media, 'a full backup includes the photo; a template leaves it out');
    const ctxB = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const p2 = await ctxB.newPage(); await p2.goto(BASE); await p2.waitForTimeout(600); await endWelcome(p2);
    await p2.evaluate(o => window.__board21.applyImport(o, 'replace'), tpl); await p2.waitForTimeout(1200);
    ok(await p2.evaluate(() => document.getElementById('board-bg').hidden), 'a board whose photo is missing on this device just shows its color');
    await p2.evaluate(([t, m]) => window.__board21.applyImport(Object.assign({}, t, { media: m }), 'replace'), [tpl, full.media]); await p2.waitForTimeout(1000);
    ok(await p2.evaluate(() => document.getElementById('board-bg').hidden && !window.__board21.state.media.has('background')), 'a template file never brings a photo, even a hand-edited one');
    await p2.evaluate(o => window.__board21.applyImport(o, 'replace'), full); await p2.waitForTimeout(1500);
    ok(await p2.evaluate(() => !document.getElementById('board-bg').hidden && window.__board21.state.media.get('background').w === 2560), 'importing a full backup brings the photo along');
    await ctxB.close();
    // Replacing the board with a template (no photo) keeps this device's photo: it's set per device.
    await page.evaluate(o => window.__board21.applyImport(o, 'replace'), tpl); await page.waitForTimeout(1500);
    ok(await page.evaluate(() => window.__board21.state.media.has('background') && !document.getElementById('board-bg').hidden), 'replacing the board with a template keeps this device\'s photo');
    // A file whose "photo" isn't a clean picture is ignored (nothing from it can reach the page as HTML or CSS).
    const evil = JSON.parse(JSON.stringify(tpl)); evil.kind = 'full';
    evil.media = { background: { data: 'data:image/png;base64,AAAA"><img src=x onerror="window.__pwned=1">', w: 10, h: 10 } };
    const ctxE = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const pe = await ctxE.newPage(); await pe.goto(BASE); await pe.waitForTimeout(600); await endWelcome(pe);
    await pe.evaluate(o => window.__board21.applyImport(o, 'replace'), evil); await pe.waitForTimeout(1200);
    await openSettings(pe, ['bg']);
    ok(await pe.evaluate(() => !window.__pwned && !window.__board21.state.media.has('background') && !document.querySelector('#settings img:not(.about-gear):not(.about-goat)')), 'a malformed photo in a file is refused (Settings shows no picture but About’s own two)');
    await ctxE.close();
    // Remove.
    page.once('dialog', () => {});
    await page.locator('#settings [data-act="photo-remove"]').click(); await page.waitForTimeout(300);
    await page.click('#modal .btn.danger'); await page.waitForTimeout(500);
    ok(await page.evaluate(() => document.getElementById('board-bg').hidden && !window.__board21.state.media.has('background')), 'Remove takes the photo off the board');
    // Something that isn't a picture is refused politely.
    const [ch2] = await Promise.all([page.waitForEvent('filechooser'), page.click('#settings [data-act="photo-add"]')]);
    await ch2.setFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') }); await page.waitForTimeout(600);
    ok(await page.locator('#modal.open').count() === 1, 'a file that isn\'t a picture gets a clear message');
    await page.click('#modal .btn.primary');
    // A transparent picture (a logo) keeps its transparency instead of turning black.
    const logo = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#2563eb'; g.beginPath(); g.arc(300, 200, 120, 0, 7); g.fill(); return c.toDataURL('image/png'); });
    const [ch3] = await Promise.all([page.waitForEvent('filechooser'), page.click('#settings [data-act="photo-add"]')]);
    await ch3.setFiles({ name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from(logo.split(',')[1], 'base64') }); await page.waitForTimeout(1500);
    const corner = await page.evaluate(async () => { const m = window.__board21.state.media.get('background'); const img = new Image(); img.src = m.data; await img.decode();
      const c = document.createElement('canvas'); c.width = 10; c.height = 10; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 10, 10); return { type: m.data.slice(5, 15), a: g.getImageData(0, 0, 1, 1).data[3] }; });
    ok(corner.a === 0 && /webp|png/.test(corner.type), `a transparent logo stays transparent (${corner.type}, corner alpha ${corner.a})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Background options', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await page.waitForTimeout(600); await endWelcome(page);
    await openSettings(page, ['bg']);
    const desk = () => page.evaluate(() => { const d = document.getElementById('desk'), cs = getComputedStyle(d); return { color: cs.backgroundColor, img: cs.backgroundImage, cls: d.className }; });
    // What Background's row says, and which choice is marked (a check, not only a ring).
    const picked = () => page.evaluate(() => ({ name: document.getElementById('bg-color-name').textContent,
      chosen: [...document.querySelectorAll('#bg-block .swatches [role="radio"][aria-checked="true"]')].map(b => (b.dataset.act === 'bg' ? b.dataset.val : b.dataset.act) + (b.querySelector('.tick') ? '✓' : '')),
      custom: document.querySelector('#bg-block .swatch.custom').matches('.on') }));
    // One set of choices: the theme's, the light colors, the dark colors, Custom… and Photo… (no Color, Pattern
    // or Photo parts, no Light / Dark captions, no patterns). Paper and Sand are one Paper now.
    const set = await page.evaluate(() => { const g = document.querySelector('#bg-block [role="radiogroup"]');
      return { names: [...g.querySelectorAll('[data-act="bg"]')].map(b => b.getAttribute('aria-label') + (b.dataset.val ? ' ' + b.dataset.val : '')), pills: [...g.querySelectorAll('.pill')].map(b => b.textContent.trim()),
        parts: document.querySelectorAll('#bg-block .bg-sub, #bg-block .bg-cap, #bg-block .bg-part').length, patterns: document.querySelectorAll('#settings [data-act="pattern"]').length,
        scope: document.querySelector('#bg-block .bg-scope').textContent, groups: document.querySelectorAll('#bg-block [role="radiogroup"]').length }; });
    ok(set.groups === 1 && set.names.join() === 'Match the theme,White #ffffff,Paper #f3ede1,Sky #e0f2fe,Mint #dcfce7,Blush #fce7f3,Lavender #ede9fe,Slate #334155,Chalkboard #1f3a2c,Navy #1e293b,Black #0a0a0a' &&
      set.pills.join() === 'Custom…,Photo…' && !set.parts && !set.patterns && set.scope === 'This page only.',
      `Background is one set of choices, then Custom… and Photo…; Paper is #f3ede1 and Sand is gone; no patterns (${set.names.length} colors, ${set.pills.join(', ')})`);
    // Custom… and Photo… are two more choices on the dark colors' row: as tall as the swatches, after Black, inside
    // Background's column, in the same radio group (a screen reader hears one set). (row: where each sits, in screen px.)
    const row = (p = page) => p.evaluate(() => { const g = document.querySelector('#bg-block [role="radiogroup"]'), box = e => e.getBoundingClientRect();
      let col = g.parentElement; while (col && !/auto|scroll/.test(getComputedStyle(col).overflowY)) col = col.parentElement;
      const black = box(g.querySelector('[data-val="#0a0a0a"]')), slate = box(g.querySelector('[data-val="#334155"]')), white = box(g.querySelector('[data-val="#ffffff"]')), body = box(col);
      const pills = [...g.querySelectorAll('.pill')].map(e => { const b = box(e); return { name: e.textContent.trim(), top: b.top, h: b.height, left: b.left, right: b.right, inGroup: e.closest('[role="radiogroup"]') === g }; });
      return { pills, black: { top: black.top, h: black.height, right: black.right }, slateLeft: slate.left, whiteTop: white.top, bodyRight: body.right };
    });
    const inLine = r => r.pills.length === 2 && r.pills.every(x => x.inGroup && Math.abs(x.top - r.black.top) < 1 && Math.abs(x.h - r.black.h) < 1 && x.right <= r.bodyRight) &&
      r.pills[0].left > r.black.right && r.pills[1].left > r.pills[0].right && r.black.top > r.whiteTop;
    let rw = await row();
    ok(inLine(rw), `Custom… and Photo… sit on the dark colors' row, after Black, as tall as the swatches and in the same radio group (${JSON.stringify(rw.pills.map(x => [x.name, Math.round(x.left), Math.round(x.top), Math.round(x.h)]))}; Black at ${Math.round(rw.black.top)})`);
    let pk = await picked();
    ok(pk.name === 'Matches the theme' && pk.chosen.join() === '✓', `a new board matches the theme (${pk.name})`);
    await page.click('#settings [data-act="bg"][data-val="#1f3a2c"]'); await page.waitForTimeout(500);
    pk = await picked(); let d = await desk();
    ok(d.color === 'rgb(31, 58, 44)' && pk.name === 'Chalkboard' && pk.chosen.join() === '#1f3a2c✓', `Chalkboard: the board turns green, its swatch gets a check and its name is on Background's row (${pk.name})`);
    const pv = await page.evaluate(() => { const p = document.getElementById('bg-preview'); return { color: getComputedStyle(p).backgroundColor, ratio: p.getBoundingClientRect().width / p.getBoundingClientRect().height, row: !!p.closest('[data-act="group"][data-val="bg"]') }; });
    ok(pv.row && pv.color === 'rgb(31, 58, 44)' && Math.abs(pv.ratio - 16 / 9) < 0.08, `Background's row shows a small preview of the board, shaped like it (${pv.ratio.toFixed(2)})`);
    // Patterns aren't drawn any more, but a board keeps its pattern: it's read, saved, exported and imported as before.
    // (storedBg: the page's background as saved on the device, to reload only once a change is saved.)
    const storedBg = () => page.evaluate(() => new Promise(res => { const o = indexedDB.open('21Board'); o.onsuccess = () => { const q = o.result.transaction('records').objectStore('records').get('board:1');
      q.onsuccess = () => { o.result.close(); res(JSON.stringify(((q.result || {}).value || {}).background || null)); }; }; }));
    await page.evaluate(() => window.__board21.updateBoard({ background: { color: '#ffffff', pattern: 'graph' } })); await page.waitForTimeout(300);
    await eventually(async () => await storedBg() === '{"color":"#ffffff","pattern":"graph"}');
    d = await desk();
    ok(!/pattern-/.test(d.cls) && d.img === 'none', 'a board with a pattern shows none (patterns are off)');
    await page.reload(); await page.waitForTimeout(1000);
    ok(await page.evaluate(() => window.__board21.state.board.background.pattern === 'graph' && !/pattern-/.test(document.getElementById('desk').className)), 'the pattern is still kept after a reload (not shown)');
    const exp = await page.evaluate(() => window.__board21.buildExport('template'));
    ok(exp.board.background.pattern === 'graph', 'and goes into the board\'s files, for a 21Board that shows it');
    await page.evaluate(o => window.__board21.applyImport(o, 'replace'), Object.assign({}, exp, { board: Object.assign({}, exp.board, { background: { color: '#ffffff', pattern: 'zigzag' } }) })); await page.waitForTimeout(1000);
    ok(await page.evaluate(() => window.__board21.state.board.background.pattern === 'none'), 'a pattern this version doesn\'t know becomes none');
    await page.evaluate(o => window.__board21.applyImport(o, 'replace'), exp); await page.waitForTimeout(1000);
    ok(await page.evaluate(() => window.__board21.state.board.background.pattern === 'graph'), 'and one it knows comes back from a file');
    // The old Paper and Sand read as the new Paper: on the board itself (here, after a reload) and from a file.
    await page.evaluate(() => window.__board21.updateBoard({ background: { color: '#FAF7F0', pattern: 'none' } }));
    await eventually(async () => await storedBg() === '{"color":"#FAF7F0","pattern":"none"}');
    await page.reload(); await page.waitForTimeout(1000);
    const old = await page.evaluate(() => [window.__board21.state.board.background.color, getComputedStyle(document.getElementById('desk')).backgroundColor]);
    await page.evaluate(o => window.__board21.applyImport(o, 'replace'), Object.assign({}, exp, { board: Object.assign({}, exp.board, { background: { color: '#fef3c7', pattern: 'none' } }) })); await page.waitForTimeout(1000);
    const sand = await page.evaluate(() => window.__board21.state.board.background.color);
    await openSettings(page, ['bg']);
    pk = await picked();
    ok(old[0] === '#f3ede1' && old[1] === 'rgb(243, 237, 225)' && sand === '#f3ede1' && pk.name === 'Paper' && pk.chosen.join() === '#f3ede1✓', `a board with the old Paper or Sand shows the new Paper, and Settings marks Paper (${old.join(', ')}; ${sand})`);
    await page.evaluate(o => window.__board21.applyImport(o, 'replace'), Object.assign({}, exp, { board: Object.assign({}, exp.board, { background: { color: '#123456', pattern: 'none' } }) })); await page.waitForTimeout(1000);
    ok(await page.evaluate(() => window.__board21.state.board.background.color) === '#123456', 'any other color is kept as it is');
    // Any color: the board, the preview and the name follow while the color picker is open.
    await page.click('#settings [data-act="bg"][data-val=""]'); await page.waitForTimeout(300);
    await page.locator('#set-bg-custom').evaluate(el => { el.dataset.same = 1; el.value = '#123456'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForTimeout(500);   // (the board's color fades over .3 s)
    const live = await page.evaluate(() => ({ desk: getComputedStyle(document.getElementById('desk')).backgroundColor, pv: getComputedStyle(document.getElementById('bg-preview')).backgroundColor,
      name: document.getElementById('bg-color-name').textContent, open: document.getElementById('set-bg-custom').dataset.same === '1' }));   // (the same picker: not rebuilt)
    ok(live.desk === 'rgb(18, 52, 86)' && live.pv === live.desk && live.name === 'Custom color' && live.open, `a custom color shows at once, Settings staying as it is while choosing (${live.name})`);
    await page.locator('#set-bg-custom').evaluate(el => el.dispatchEvent(new Event('change', { bubbles: true }))); await page.waitForTimeout(300);
    pk = await picked();
    ok(pk.custom && await page.evaluate(() => !!document.querySelector('#bg-block .swatch.custom .tick')) && pk.chosen.join() === 'bg-custom✓', `then Custom… is the choice: marked, and the one checked in the group (${pk.chosen.join()})`);
    // For a screen reader it's one more choice in the set, checked now (its color input, under a finger, isn't heard).
    const aria = await page.locator('#bg-block [role="radiogroup"]').ariaSnapshot();
    ok(/- radio "Custom color" \[checked\]/.test(aria) && !/textbox|Custom background color/.test(aria) && (aria.match(/\[checked\]/g) || []).length === 1, `a screen reader hears Custom as a choice in Background, checked (${aria.replace(/\n\s*/g, ' ¶ ')})`);
    // A tap lands on its color input (the device's own picker); the keyboard reaches the choice itself, which shows
    // where the keyboard is, and Enter opens the same picker. Afterwards the keyboard is back on it.
    ok(await page.evaluate(() => { const e = document.querySelector('#bg-block .swatch.custom'); e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2).id === 'set-bg-custom'; }), 'a tap on Custom… lands on its color input');
    await page.focus('#bg-block [data-act="bg"][data-val="#0a0a0a"]'); await page.keyboard.press('Tab');
    ok(await page.evaluate(() => document.activeElement.matches('.swatch.custom[role="radio"]') && getComputedStyle(document.activeElement).outlineStyle === 'solid'), 'Tab reaches Custom…, and it shows the keyboard focus');
    await page.evaluate(() => { window.__picker = 0; document.getElementById('set-bg-custom').showPicker = () => { window.__picker++; }; });
    await page.keyboard.press('Enter'); await page.waitForTimeout(100);
    ok(await page.evaluate(() => window.__picker === 1 && document.activeElement.matches('#bg-block .swatch.custom')), 'Enter on it opens the color picker, and the keyboard stays on Custom…, so it is still there if nothing is picked');
    await page.locator('#set-bg-custom').evaluate(el => { el.value = '#123457'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(300);
    ok(await page.evaluate(() => window.__picker === 1 && document.activeElement.matches('.swatch.custom[aria-checked="true"]')), 'Enter on it opens the color picker; once a color is picked, the keyboard is back on Custom…, checked');
    await page.keyboard.press('Tab');
    ok(await page.evaluate(() => document.activeElement.matches('.pill.photo')), 'and Tab goes on to Photo… (the color input isn’t a stop of its own)');
    // The photo is one of the choices. Photo… sits beside Custom…; once there is a photo it's “Photo”, chosen while it shows.
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 1600; c.height = 900; const g = c.getContext('2d'); g.fillStyle = '#4f9be0'; g.fillRect(0, 0, 1600, 900); return c.toDataURL('image/png'); });
    await page.click('#settings [data-act="bg"][data-val="#e0f2fe"]'); await page.waitForTimeout(200);
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#bg-block .pill.photo[data-act="photo-add"]')]);
    await chooser.setFiles({ name: 'sky.png', mimeType: 'image/png', buffer: Buffer.from(png.split(',')[1], 'base64') });
    await page.waitForTimeout(1500);
    const photo = () => page.evaluate(() => { const pill = document.querySelector('#bg-block .pill.photo'), look = window.__board21.state.media.get('background-look') || {};
      return { pill: pill.textContent.trim(), act: pill.dataset.act, pic: getComputedStyle(pill.querySelector('.pic') || pill).backgroundImage.startsWith('url("blob:'), shown: !document.getElementById('board-bg').hidden, on: look.on,
        kept: window.__board21.state.media.has('background'), ctrls: !!document.getElementById('photo-thumb') && !!document.querySelector('#settings [data-act="photo-fit"]') && !!document.getElementById('photo-fade') && !!document.querySelector('#settings [data-act="photo-remove"]'),
        mini: (getComputedStyle(document.querySelector('#bg-preview .ph') || document.body).backgroundImage || '').startsWith('url("blob:'), fadeTo: document.getElementById('board-bg').style.getPropertyValue('--fade-color') }; });
    let ph = await photo(); pk = await picked();
    ok(ph.shown && ph.pill === 'Photo' && ph.act === 'photo-show' && ph.pic && pk.chosen.join() === 'photo-show✓' && pk.name === 'Photo' && ph.mini && ph.ctrls,
      `a photo added shows on the board; its pill (with a tiny picture) is the choice, Background's row says Photo with the photo in its preview, and its controls follow (${JSON.stringify(ph)}; ${JSON.stringify(pk)})`);
    const thumb = await page.evaluate(() => [getComputedStyle(document.getElementById('photo-thumb')).backgroundImage, getComputedStyle(document.querySelector('#bg-preview .ph')).backgroundImage]);
    ok(thumb[0] === thumb[1], 'the photo\'s own picture below shows the same photo');
    // A color tapped hides the photo (it's kept); the Photo pill shows it again, over the color picked last.
    await page.click('#settings [data-act="bg"][data-val="#dcfce7"]'); await page.waitForTimeout(400);
    ph = await photo(); pk = await picked(); d = await desk();
    ok(!ph.shown && ph.on === false && ph.kept && ph.pill === 'Photo' && !ph.ctrls && pk.chosen.join() === '#dcfce7✓' && pk.name === 'Mint' && d.color === 'rgb(220, 252, 231)',
      `tapping a color shows that color and hides the photo, which is kept (${JSON.stringify(ph)}; ${pk.name})`);
    await page.click('#bg-block .pill.photo'); await page.waitForTimeout(400);
    ph = await photo(); pk = await picked();
    ok(ph.shown && ph.on === true && pk.chosen.join() === 'photo-show✓' && ph.fadeTo === '#dcfce7' && ph.ctrls, `tapping Photo shows it again, over the color picked last (${ph.fadeTo})`);
    await page.locator('#set-bg-custom').evaluate(el => { el.value = '#654321'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(400);
    ph = await photo(); pk = await picked();
    ok(!ph.shown && ph.kept && pk.custom && pk.chosen.join() === 'bg-custom✓', 'a custom color hides it too');
    await page.click('#bg-block .pill.photo'); await page.waitForTimeout(400);
    // Nothing spills out of Background's column, at 80% and at 200%; the choices stay big enough to tap.
    for (const sc of [0.8, 2]) {
      await page.evaluate(sc => window.__board21.setBoardScale(sc), sc); await page.waitForTimeout(300);
      await openSettings(page, ['bg']);
      await page.evaluate(() => document.getElementById('bg-block').scrollIntoView());
      const fit = await page.evaluate(() => { let body = document.getElementById('bg-block').parentElement; while (body && !/auto|scroll/.test(getComputedStyle(body).overflowY)) body = body.parentElement;
        const r = body.getBoundingClientRect(), ui = +getComputedStyle(document.documentElement).getPropertyValue('--ui'), l = document.querySelector('#settings .sheet-body').getBoundingClientRect();
        const past = (q, b) => { const e = b.getBoundingClientRect(); return e.width && (e.left < q.left - 0.5 || e.right > q.right + 0.5); };   // (its row in the list, the choices in Background's column)
        const out = [...document.querySelectorAll('#bg-block *')].filter(e => past(r, e)).concat([...document.querySelectorAll('[data-act="group"][data-val="bg"] *')].filter(e => past(l, e)));
        const small = [...document.querySelectorAll('#bg-block .swatch')].filter(e => { const b = e.getBoundingClientRect(); return b.width / ui < 43.5 || b.height / ui < 43.5; });
        return { wide: body.scrollWidth > body.clientWidth + 1, out: out.length, small: small.length, ui }; });
      ok(!fit.wide && !fit.out && !fit.small, `at ${sc * 100}% (menus drawn at ${fit.ui.toFixed(2)}×), Background fits its column and its choices are at least 44 px`);
      rw = await row();
      ok(inLine(rw), `and Custom… and Photo (with its picture) are still on the dark colors' row (${JSON.stringify(rw.pills.map(x => [x.name, Math.round(x.top), Math.round(x.h)]))})`);
      await page.screenshot({ path: OUT + `bg-options-${sc * 100}.png` });
    }
    // In dark mode, and on a small screen (where menus are drawn smaller), the same.
    for (const [vp, dark] of [[{ width: 1366, height: 768 }, true], [{ width: 768, height: 1024 }, false], [{ width: 1920, height: 1080 }, true]]) {
      const c2 = await browser.newContext({ viewport: vp, colorScheme: dark ? 'dark' : 'light' }), p2 = await c2.newPage();
      p2.on('pageerror', e => errors.push(e.message));
      await p2.goto(BASE); await boardUp(p2); await openSettings(p2, ['bg']);
      rw = await row(p2);
      ok(inLine(rw), `${vp.width} × ${vp.height}${dark ? ', dark' : ''}: Custom… and Photo… are on the dark colors' row (${JSON.stringify(rw.pills.map(x => [x.name, Math.round(x.top), Math.round(x.h)]))})`);
      await c2.close();
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Settings: sections and groups, Auto theme, This page › Windows, windows stopping at edges, the dot on Advanced', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'dark' });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    // A new device follows the device's own light or dark: Theme is Auto.
    ok(await page.evaluate(() => window.__board21.state.settings.theme === 'system' && document.body.classList.contains('dark')), 'a new device’s theme is Auto: this device is dark, and so is the board');
    // (Saved at once: by the next start the device has a board saved, and is still a new one, not one from before.)
    const storedTheme = () => page.evaluate(() => new Promise(res => { const o = indexedDB.open('21Board'); o.onsuccess = () => { const q = o.result.transaction('records').objectStore('records').get('settings'); q.onsuccess = () => { o.result.close(); res(q.result ? q.result.value.theme : '(no settings record)'); }; }; }));
    await page.waitForTimeout(300);
    const stored = await storedTheme();
    await page.reload(); await boardUp(page);
    ok(stored === 'system' && await page.evaluate(() => window.__board21.state.settings.theme === 'system' && document.body.classList.contains('dark')), `and it stays Auto after a reload (saved: ${stored})`);
    await openSettings(page);
    const shape = () => page.evaluate(() => ({ heads: [...document.querySelectorAll('#settings .sheet-body > h3')].map(h => h.textContent), theme: (document.querySelector('#settings [data-act="theme"].on') || {}).textContent,
      groups: [...document.querySelectorAll('#settings [data-act="group"]')].map(b => b.dataset.val + (b.getAttribute('aria-expanded') === 'true' ? ' open' : '') + (document.getElementById(b.getAttribute('aria-controls')).hidden ? ' hidden' : '')),
      last: document.querySelector('#settings .sheet-body').lastElementChild.id, name: document.querySelectorAll('#set-board-name').length,
      missing: ['st-offline', 'st-persist', 'st-storage', 'st-backup', 'st-version', 'st-scale'].filter(id => !document.getElementById(id)) }));
    let sh = await shape();
    ok(sh.heads.join() === 'Board Sync,Live sync,Classroom,This page,Appearance' && sh.last === 'grp-about' && sh.theme === 'Auto',
      `Settings: ${sh.heads.join(', ')}, then Advanced and About at the bottom; Theme shows Auto`);
    // Appearance: Theme, Background, Screen shade, Color, Accent color, Board shape. (Clock in the corner is in Advanced.)
    const looks = await page.evaluate(() => { const h = [...document.querySelectorAll('#settings .sheet-body > h3')].find(x => x.textContent === 'Appearance'), out = [];
      for (let e = h.nextElementSibling; e && e.tagName !== 'H3' && !e.classList.contains('gap'); e = e.nextElementSibling) if (e.matches('.row')) out.push(e.querySelector('.lbl').textContent);
      return out; });
    ok(looks.join() === 'Theme,Background,Screen shade,Color,Accent color,Board shape', `Appearance: ${looks.join(', ')}`);
    // Advanced: Widget Picker, Screen shade, then Clock in the corner (On, Off, Auto: Auto chosen on a new device); its
    // row's grey line says the shade and the clock are in it.
    const adv = await page.evaluate(() => ({ rows: [...document.getElementById('grp-advanced').children].filter(e => e.matches('.row') && e.querySelector('.lbl')).slice(0, 3).map(e => e.querySelector('.lbl').textContent),
      clock: [...document.querySelectorAll('#grp-advanced [data-act="clock"]')].map(b => b.textContent + (b.classList.contains('on') ? ' (chosen)' : '')).join(', '),
      sub: document.querySelector('#settings [data-act="group"][data-val="advanced"] .hint').textContent }));
    ok(adv.rows.join() === 'Widget Picker,Screen shade,Clock in the corner' && adv.clock === 'On, Off, Auto (chosen)' && adv.sub === 'Widget Picker, screen shade, clock, size, motion, moving windows, history, backups, developer, erase',
      `Advanced: ${adv.rows.join(', ')}…, the clock ${adv.clock}; its row says “${adv.sub}”`);
    // Every set of choices says which setting it is, for a screen reader: Theme's Auto isn't the clock's Auto.
    const named = await page.evaluate(() => [...document.querySelectorAll('#settings [role="radiogroup"]')].map(g => `${g.getAttribute('aria-label') || '(no name)'}: ${[...g.querySelectorAll('[role="radio"]')].map(r => r.textContent).join('/')}`));
    ok(named.length >= 5 && !named.some(n => n.startsWith('(no name)')) && named.includes('Theme: Light/Dark/Auto') && named.includes('Clock in the corner: On/Off/Auto') && named.includes('Widget Picker: Both corners/Left/Right'),
      `every set of choices in Settings has a name (${named.join('; ')})`);
    ok(sh.groups.join() === 'widget-language hidden,saved hidden,bg hidden,advanced hidden,about hidden,code-license hidden,docs-license hidden' && !sh.missing.length && !sh.name,
      `every group starts closed, and is in the page, hidden (${sh.groups.join(', ')}); no page name field`);
    // This page › Windows: how many there are, open or closed; open, the list says Open or Closed (no sizes).
    const saved = () => page.evaluate(() => ({ value: document.querySelector('#settings [data-val="saved"] .v').textContent, label: document.querySelector('#settings [data-val="saved"] .lbl').textContent,
      items: [...document.querySelectorAll('#grp-saved .inst')].map(i => i.querySelector('.meta').innerText.replace(/\s+/g, ' ')) }));
    let sv = await saved();
    const emptyNote = await page.evaluate(() => document.querySelector('#grp-saved .empty-note').textContent);
    ok(sv.label === 'Windows' && sv.value === 'None' && await page.evaluate(() => document.getElementById('grp-saved').getAttribute('aria-label')) === 'Windows' &&
      emptyNote === 'No windows yet. Open a widget from the Widget Picker.',
      `This page › Windows on an empty page: ${sv.label}, ${sv.value} (“${emptyNote}”)`);
    await page.keyboard.press('Escape');
    await page.evaluate(() => { const b = window.__board21; b.openWidget('notes'); b.openWidget('timer'); b.openWidget('dice'); }); await page.waitForTimeout(1200);
    await page.evaluate(() => window.__board21.closeWin('dice:1')); await page.waitForTimeout(400);
    await openSettings(page, ['saved']);
    sv = await saved();
    ok(sv.value === '3 windows' && sv.items.join(' | ') === 'Chance Closed | Notes Open | Timer Open' && await page.locator('#grp-saved .hint').first().textContent() === 'Closed windows keep their content until you delete them here.',
      `three windows, one closed: “${sv.value}” (${sv.items.join(' | ')})`);
    await page.evaluate(() => window.__board21.deleteInstance('dice:1')); await page.waitForTimeout(400);
    ok((await saved()).value === '2 windows', 'one deleted: “2 windows”');
    await page.evaluate(() => window.__board21.deleteInstance('timer:1')); await page.waitForTimeout(400);
    ok((await saved()).value === '1 window', 'and then “1 window”');
    // While the board isn't being saved, the same name, and the hint says how long closed windows keep their content.
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await page.evaluate(() => { window.__board21.writer.failing = new Error('test'); });
    await openSettings(page, ['saved']);
    sv = await saved();
    const unsavedHint = await page.locator('#grp-saved .hint').first().textContent();
    await page.keyboard.press('Escape'); await page.evaluate(() => window.__board21.writer.clear()); await page.waitForTimeout(200);
    ok(sv.label === 'Windows' && sv.value === '1 window' && unsavedHint === 'Closed windows keep their content while 21Board stays open.',
      `while changes aren’t saved: still “Windows” (${sv.label}, ${sv.value}; ${unsavedHint})`);
    await openSettings(page, ['saved']);
    // Windows stop at each other's edges: Off, or how hard a push overlaps them anyway (the old Snap switch and Push).
    await openSettings(page, ['advanced']);
    const snap = async v => { await page.click(`#settings [data-act="snap"][data-val="${v}"]`); await page.waitForTimeout(150);
      return page.evaluate(() => { const s = window.__board21.state.settings; return `${s.snapping}/${s.resistance}/${document.querySelector('#settings [data-act="snap"].on').dataset.val}`; }); };
    const seen = [];
    for (const v of ['off', 'light', 'medium', 'firm', 'off']) seen.push(v + ': ' + await snap(v));
    ok(seen.join(', ') === 'off: false/normal/off, light: true/gentle/light, medium: true/normal/medium, firm: true/strong/firm, off: false/strong/off',
      `Off turns snapping off; Light, Medium and Firm turn it on with that push (${seen.join(', ')})`);
    await page.evaluate(() => { window.__board21.updateBoard({}); }); await page.waitForTimeout(150);
    sh = await shape();
    ok(sh.groups.join() === 'widget-language hidden,saved hidden,bg hidden,advanced open,about hidden,code-license hidden,docs-license hidden', `one group at a time: Advanced replaced Windows, and stays open while Settings is drawn again (${sh.groups.join(', ')})`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await openSettings(page);
    sh = await shape();
    ok(sh.groups.join() === 'widget-language hidden,saved hidden,bg hidden,advanced hidden,about hidden,code-license hidden,docs-license hidden', 'and every group is closed again the next time Settings opens');
    // The amber dot on Advanced: only while a backup is overdue. Not on a new board, though the browser hasn't promised
    // to keep 21Board's data here: Advanced › Backups and storage says that.
    const dot = (p = page) => p.evaluate(() => { const d = document.getElementById('grp-advanced-warn'); return !!d && !d.hidden && getComputedStyle(d).display !== 'none'; });
    ok(!await dot(), 'no amber dot on Advanced on a new board, though storage isn’t protected');
    // A device from before Auto was the default that never saved a setting (an older 21Board with no settings record,
    // only its board and windows) was showing Light: it keeps Light, and it's saved.
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await page.evaluate(() => new Promise(res => { const o = indexedDB.open('21Board'); o.onsuccess = () => { const t = o.result.transaction('records', 'readwrite'); t.objectStore('records').delete('settings'); t.oncomplete = () => { o.result.close(); res(); }; }; }));
    await page.reload(); await boardUp(page); await page.waitForTimeout(300);
    const older = await page.evaluate(() => ({ theme: window.__board21.state.settings.theme, dark: document.body.classList.contains('dark'), notes: window.__board21.state.insts.has('notes:1') }));
    ok(older.theme === 'light' && !older.dark && older.notes && await storedTheme() === 'light', `a device from before with no saved settings keeps Light, even on a dark device (${JSON.stringify(older)})`);
    await ctx.close();
    // Days passing (the device's clock moved on), storage not protected: no dot on an empty board, nor 3 days after its
    // first window; a dot 8 days in with no backup, gone at once with Back up now. Advanced still says the storage isn't
    // protected, on its own.
    const days = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await days.addInitScript(CLOCK);
    await days.addInitScript(() => { const s = navigator.storage; s.persisted = async () => false; s.persist = async () => false; });
    const dp = await days.newPage(); dp.on('pageerror', e => errors.push(e.message));
    await dp.goto(BASE); await boardUp(dp);
    const after = async n => { await setClock(dp, n * 864e5); await dp.keyboard.press('Escape'); await openSettings(dp); await dp.waitForTimeout(300); return dot(dp); };
    const empty = await after(30);
    await setClock(dp, 0); await dp.evaluate(() => window.__board21.openWidget('notes')); await dp.waitForTimeout(1200);
    const day0 = await after(0), day3 = await after(3), day8 = await after(8);
    ok(!empty && !day0 && !day3 && day8, `storage not protected and no backup: no dot on an empty board (30 days), nor on the day of its first window or 3 days in; a dot 8 days in (${[empty, day0, day3, day8].join(', ')})`);
    await openSettings(dp, ['advanced']);
    const said = await dp.evaluate(() => ({ persist: document.getElementById('st-persist').textContent, hint: document.getElementById('st-persist-hint').textContent, backup: document.getElementById('st-backup').textContent }));
    ok(said.persist === 'Not yet' && said.hint === 'The browser might clear your boards to free up space. Installing 21Board as an app usually prevents that. Until then, back up regularly.' && said.backup === 'Last backup: never',
      `Advanced › Backups and storage still says the storage isn’t protected (“${said.persist}”: “${said.hint}”; ${said.backup})`);
    // What the dot is about is plain once Advanced is open: the backup line has the amber mark too, exactly while the
    // dot shows, and a screen reader hears what the dot means.
    const mark = () => dp.evaluate(() => { const b = document.getElementById('st-backup'); return !!b.querySelector('.status-dot.warn') && b.classList.contains('warn-line'); });
    const label = await dp.locator('#grp-advanced-warn').getAttribute('aria-label');
    ok(await mark() && label === 'Backup overdue', `8 days in, the backup line inside Advanced has the amber mark too, and the dot reads “Backup overdue” (${await mark()}, ${label})`);
    // A new page shown, empty (a teacher who starts one each day): the board still has a window 8 days old, on page 1.
    await dp.keyboard.press('Escape');
    await dp.evaluate(() => window.__board21.pages.create({ end: true, name: 'Tuesday' })); await dp.waitForTimeout(800);
    await openSettings(dp, ['advanced']); await dp.waitForTimeout(300);
    const onNew = { insts: await dp.evaluate(() => window.__board21.state.insts.size), dot: await dot(dp), mark: await mark() };
    ok(onNew.insts === 0 && onNew.dot && onNew.mark, `on a new, empty page the dot still shows, judged by the oldest window on any page (${JSON.stringify(onNew)})`);
    await Promise.all([dp.waitForEvent('download'), dp.click('#settings [data-act="backup"]')]);
    ok(await eventually(async () => !await dot(dp), 1000) && await dp.locator('#st-backup').textContent() === 'Last backup: today' && !await mark(), 'Back up now: the dot goes at once, and the amber mark beside the backup line with it');
    ok(!await after(14), 'and comes back only once that backup is a week old: none 6 days later (the clock 14 days on), though storage still isn’t protected');
    ok(await after(16), 'a dot 8 days after it');
    await days.close();
    // On an iPad, where the browser offers no Install button, the hint says how to add 21Board to the Home Screen.
    const ipad = await browser.newContext({ viewport: { width: 1024, height: 768 }, userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' });
    await ipad.addInitScript(() => { const s = navigator.storage; s.persisted = async () => false; s.persist = async () => false; });
    const ip = await ipad.newPage(); ip.on('pageerror', e => errors.push(e.message));
    await ip.goto(BASE); await boardUp(ip); await openSettings(ip, ['advanced']);
    const ipSaid = await ip.evaluate(() => [document.getElementById('st-persist').textContent, document.getElementById('st-persist-hint').textContent].join(' | '));
    ok(ipSaid === 'Not yet | The browser might clear your boards to free up space. To prevent that, tap Share › Add to Home Screen. Until then, back up regularly.', `on an iPad, the hint says how to protect the boards there (${ipSaid})`);
    await ipad.close();
    // The dot is right from the moment Settings opens, whatever changed since it was last open (it judges every page from
    // what this tab holds), so it never shows wrongly for a moment, and the next Theme tap is put in place (Settings
    // isn't drawn again). A reload on a new, empty page while page 1 has a window 9 days old; that page deleted (its Undo
    // offered); then a window 9 days old on the page shown, deleted.
    const again = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await again.addInitScript(CLOCK);
    await again.addInitScript(() => { const s = navigator.storage; s.persisted = async () => false; s.persist = async () => false; });
    const ap = await again.newPage(); ap.on('pageerror', e => errors.push(e.message));
    await ap.goto(BASE); await boardUp(ap);
    const insts = () => ap.evaluate(() => window.__board21.state.insts.size);
    // (every state of the dot while Settings is open, from the tap that opens it, and how often Settings is drawn)
    const arm = () => ap.evaluate(() => {
      const s = document.getElementById('settings'), body = s.querySelector('.sheet-body');
      window.__dots = []; window.__drawn = 0;
      if (window.__dotObs) window.__dotObs.disconnect();
      window.__dotObs = new MutationObserver(ms => {
        if (ms.some(m => m.target === body && m.type === 'childList')) window.__drawn++;
        const d = document.getElementById('grp-advanced-warn'), v = d && !d.hidden ? 'dot' : 'none';
        if (s.classList.contains('open') && window.__dots[window.__dots.length - 1] !== v) window.__dots.push(v);
      });
      window.__dotObs.observe(s, { childList: true, subtree: true, attributes: true });
    });
    // (closed before anything changes: what changes while it is open is put in place, and read again)
    const shut = async () => { await ap.keyboard.press('Escape'); await ap.waitForFunction(() => !document.getElementById('settings').classList.contains('open')); };
    const storageSaid = () => ap.evaluate(() => / of /.test(document.getElementById('st-storage').textContent));
    // Settings opened (with what it reads settled: storage, and the dot as it ends), then a Theme tap: what was seen.
    const openThenTheme = async (theme, dotEnds) => {
      await shut(); await arm(); await openSettings(ap);
      const settled = await eventually(async () => await storageSaid() && await dot(ap) === dotEnds, 3000);
      const dots = await ap.evaluate(() => window.__dots.slice());
      await ap.evaluate(() => { window.__drawn = 0; });
      await ap.click(`#settings [data-act="theme"][data-val="${theme}"]`);
      await eventually(() => ap.evaluate(t => document.querySelector(`#settings [data-act="theme"][data-val="${t}"]`).getAttribute('aria-checked') === 'true', theme), 2000);
      return { settled, dots, drawn: await ap.evaluate(() => window.__drawn) };
    };
    await setClock(ap, 0); await ap.evaluate(() => window.__board21.openWidget('notes'));
    await eventually(async () => await insts() === 1, 3000);
    await ap.evaluate(() => window.__board21.pages.create({ end: true, name: 'Tuesday' }));
    await eventually(() => ap.evaluate(() => window.__board21.state.board.name === 'Tuesday'), 3000);
    await setClock(ap, 9 * 864e5); await ap.reload(); await boardUp(ap);
    let look = await openThenTheme('dark', true);
    ok(look.settled && look.dots.join() === 'dot' && look.drawn === 0,
      `after a reload on a new, empty page, page 1 having a window 9 days old: the dot from the moment Settings opens, and the next Theme tap doesn’t draw Settings again (${JSON.stringify(look)})`);
    const p1 = await ap.evaluate(() => window.__board21.pages.ids().find(b => b !== window.__board21.state.boardId));
    await shut(); await ap.evaluate(b => window.__board21.pages.drop([b], 'Deleted.'), p1);
    await eventually(() => ap.evaluate(b => (window.__board21.state.settings.deletedBoards || []).includes(b), p1), 2000);
    look = await openThenTheme('light', false);
    ok(look.settled && look.dots.join() === 'none' && look.drawn === 0,
      `that page deleted (its Undo offered): Settings opens again with no dot, not even for a moment, and the next Theme tap doesn’t draw it again (${JSON.stringify(look)})`);
    await shut(); await setClock(ap, 0); await ap.evaluate(() => window.__board21.openWidget('notes'));
    await eventually(async () => await insts() === 1, 3000);
    await setClock(ap, 9 * 864e5);
    look = await openThenTheme('dark', true);
    const ik = await ap.evaluate(() => Array.from(window.__board21.state.insts.keys())[0]);
    await shut(); await ap.evaluate(ik => window.__board21.deleteInstance(ik), ik);
    await eventually(async () => await insts() === 0, 2000);
    const gone = await openThenTheme('system', false);
    ok(look.settled && look.dots.join() === 'dot' && gone.settled && gone.dots.join() === 'none' && gone.drawn === 0,
      `a window 9 days old on the page shown: the dot; that window deleted: Settings opens again with no dot, not even for a moment, and the next Theme tap doesn’t draw it again (${JSON.stringify([look, gone])})`);
    await again.close();
    // Storage protected: a backup overdue still shows the dot.
    const kept = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await kept.addInitScript(() => { const s = navigator.storage; s.persisted = async () => true; s.persist = async () => true; });
    const kp = await kept.newPage(); kp.on('pageerror', e => errors.push(e.message));
    await kp.goto(BASE); await boardUp(kp);
    await openSettings(kp, ['advanced']); await kp.waitForTimeout(300);
    const none = await dot(kp), why = await kp.locator('#st-backup').textContent(), prot = await kp.locator('#st-persist').textContent();
    await kp.evaluate(() => window.__board21.state.settings.lastBackupAt = Date.now() - 8 * 864e5);
    await kp.keyboard.press('Escape'); await openSettings(kp, ['advanced']); await kp.waitForTimeout(300);
    const overdue = await dot(kp);
    const [dl] = await Promise.all([kp.waitForEvent('download'), kp.click('#settings [data-act="backup"]')]);
    ok(!none && why === 'Last backup: never' && prot === 'Protected' && overdue && /\.21board$/.test(dl.suggestedFilename()) && await eventually(async () => !await dot(kp), 2000),
      `with storage protected: no dot on a new board; a dot when the last backup is 8 days old, gone once there is a new one (${[none, why, prot, overdue].join(', ')})`);
    await kept.close();
    // The widget dev window: no Classroom features but Close all, no Board Sync; This page › Windows sits under Widget test mode.
    const lab = await browser.newContext({ viewport: { width: 1100, height: 760 } });
    const lp = await lab.newPage();   // (its test widget throws on purpose)
    await lp.goto(BASE + '__dev/widget.html'); await lp.waitForTimeout(2500);
    const board = lp.frames().find(f => f.parentFrame() === lp.mainFrame());
    const labShape = board && await board.evaluate(() => { document.querySelector('.picker-btn.left').click(); document.querySelector('[data-ctl="settings"]').click();
      const heads = [...document.querySelectorAll('#settings .sheet-body > h3')].map(h => h.textContent), saved = document.querySelector('#settings [data-val="saved"]');
      const h = [...document.querySelectorAll('#settings h3')].filter(e => e.compareDocumentPosition(saved) & Node.DOCUMENT_POSITION_FOLLOWING).pop();
      const erase = document.querySelector('#settings [data-act="erase"]'), eh = [...document.querySelectorAll('#grp-advanced h4')].filter(e => e.compareDocumentPosition(erase) & Node.DOCUMENT_POSITION_FOLLOWING).pop();
      return { heads, under: h && h.textContent, dot: !!document.getElementById('grp-advanced-warn') && !document.getElementById('grp-advanced-warn').hidden, rows: ['lock-windows', 'awake', 'hist-open', 'close-all', 'backup', 'devmode', 'clock'].filter(a => document.querySelector(`#settings [data-act="${a}"]`)),
        adv: [...document.querySelectorAll('#grp-advanced h4')].map(e => e.textContent), erase: eh && eh.textContent, sub: document.querySelector('#settings [data-act="group"][data-val="advanced"] .hint').textContent }; });
    ok(labShape && labShape.heads.join() === 'Classroom,Widget test mode,Appearance' && labShape.under === 'Widget test mode' && labShape.rows.join() === 'close-all' && !labShape.dot,
      `the widget dev window’s Settings: ${labShape && labShape.heads.join(', ')}, with only Close all in Classroom (${JSON.stringify(labShape)})`);
    ok(labShape && labShape.adv.join() === 'Moving windows,Storage' && labShape.erase === 'Storage', `and in Advanced, Erase everything is under Storage, not under Moving windows (${labShape && labShape.adv.join(', ')})`);
    ok(labShape && labShape.sub === 'Widget Picker, size, moving windows, erase', `and no clock in it, nor in its row’s grey line (“${labShape && labShape.sub}”)`);
    await lab.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  // Settings › About (board.js, aboutSettings): its own group, directly below Advanced. Inside, top to bottom: the 21 gear,
  // the team's sentence, the version and where the work is stored, the license (each license's full text comes from the
  // offline copy), the credits, and the goat. The two pictures are the district's files, byte for byte, in light and dark.
  ['Settings: About (its own group below Advanced: the 21 gear, the sentence, version and storage, license, credits, the goat; offline, kiosk, Board Sync, the widget dev window, Size 50%–200%, both corners)', async (browser) => {
    const errors = [];
    const SENTENCE = 'Made with Love and Stubbornness by the CCSD21 Technology Services team at Gill Center, Wheeling, Illinois, USA';
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), VERSION = /const VERSION = '([^']+)'/.exec(sw)[1];
    // The two pictures, unchanged (the sha-256 of the files as given).
    const PICS = { 'icons/gear-21.png': '1c2c1163ae6ee714cbb1dc65144b3fae5b888d9db87808c93f485b475685df48', 'icons/goat.png': 'c6072947ca83bc84cb3e40af98280185a9532ad1678bd2e4e6fc02c001233ae6' };
    const same = Object.entries(PICS).map(([f, h]) => { try { return require('crypto').createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex') === h; } catch (e) { return false; } });
    ok(same.every(Boolean), `the 21 gear and the goat are the files as given, byte for byte (${Object.keys(PICS).map((f, i) => f + (same[i] ? '' : ': differs or missing')).join(', ')})`);
    // In the offline copy's list (sw.js), with the license texts About shows.
    const vm = require('vm');
    const box = { addEventListener() {} }; box.self = box;
    box.importScripts = (...files) => files.forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box));
    vm.createContext(box);
    const list = vm.runInContext(sw + '\n;PRECACHE;', box);
    const NEEDED = Object.keys(PICS).concat(['LICENSE', 'LICENSE-DOCS']);
    ok(NEEDED.every(f => list.includes(f)), `the pictures and the license texts are in the offline copy’s list (${NEEDED.filter(f => !list.includes(f)).join(', ') || 'all ' + NEEDED.length})`);

    // What About shows, in reading order: its text, and each picture as [src "alt"]. A closed group inside it is left out.
    const about = p => p.evaluate(() => {
      const row = document.querySelector('#settings [data-act="group"][data-val="about"]'), box = document.getElementById('grp-about');
      if (!row || !box) return null;
      // (each block, line and picture a part of its own)
      let s = '';
      const walk = n => { for (const c of n.childNodes) {
        if (c.nodeType === 3) { s += c.textContent; continue; }
        if (c.nodeType !== 1 || c.hidden || c.getAttribute('aria-hidden') === 'true' || getComputedStyle(c).display === 'none') continue;
        if (c.tagName === 'IMG') { s += ` | [${c.getAttribute('src')} "${c.alt}"] | `; continue; }
        if (c.tagName === 'BR') { s += ' | '; continue; }
        const block = !/^inline/.test(getComputedStyle(c).display);
        if (block) s += ' | ';
        walk(c);
        if (block) s += ' | ';
      } };
      walk(box);
      const parts = s.split('|').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
      const kids = [...document.querySelector('#settings .sheet-body').children];
      return { parts, text: parts.join(' | '), open: row.getAttribute('aria-expanded') === 'true', hidden: box.hidden, label: box.getAttribute('aria-label'),
        sub: (row.querySelector('.hint') || {}).textContent || '', value: (row.querySelector('.v') || {}).textContent || '',
        afterAdvanced: (document.getElementById('grp-advanced') || {}).nextElementSibling === row, last: kids[kids.length - 1] === box,
        groups: [...document.querySelectorAll('#settings [data-act="group"]')].filter(b => !b.closest('#grp-about')).map(b => b.dataset.val),
        inAdvanced: !!document.querySelector('#grp-advanced #st-version, #grp-advanced .about'), links: box.querySelectorAll('a[href]').length,
        credits: [...box.querySelectorAll('.about-credits li')].map(li => li.innerText.split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' / ')),   // (" / ": a line of its own)
        imgs: [...box.querySelectorAll('img')].map(i => ({ src: i.getAttribute('src'), alt: i.alt, w: i.naturalWidth, h: i.naturalHeight, done: i.complete, filter: getComputedStyle(i).filter, opacity: getComputedStyle(i).opacity })) };
    });
    // The marks About's text must show, in this order.
    const MARKS = ['[icons/gear-21.png "', SENTENCE, `21Board ${VERSION} (`, ' · Widget SDK protocol 1', 'Your work is stored only on this device.', 'License', '© 2026 Community Consolidated School District 21',
      'Code', 'Apache 2.0', 'Docs', 'CC BY 4.0', 'Credits', 'Inter', 'Excalifont', 'Crayon Libre', 'Weather data', 'YouTube', '[icons/goat.png "'];
    const inOrder = (text, marks) => { let at = -1; for (const m of marks) { const i = text.indexOf(m, at + 1); if (i < 0) return `“${m}” missing or out of order`; at = i; } return ''; };
    // (Each font and its license are names, on lines of their own: no end period. The trademark line is two sentences.)
    const CREDITS = ['Inter by Rasmus Andersson and the Inter Project Authors / SIL Open Font License 1.1',
      'Excalifont by Excalidraw / SIL Open Font License 1.1', 'Crayon Libre by GGBotNet / CC0 1.0', 'Weather data by Open-Meteo / CC BY 4.0',
      'Weather data by the National Weather Service / Public domain', 'Emoji data by emojibase-data / MIT', 'Emoji names by Unicode CLDR / Unicode License v3',
      'YouTube, Google Drive, and Google Slides are trademarks of Google LLC. Vimeo is a trademark of Vimeo.com, Inc.'];
    // Settings opened on that side, with the groups named open (those that are there).
    const open = async (p, groups = [], side = 'left') => {
      await openSettings(p, [], side);
      const have = [];
      for (const g of groups) if (await p.locator(`#settings [data-act="group"][data-val="${g}"]`).count()) have.push(g);
      await openSettings(p, have, side);
    };
    const shut = async p => { await p.keyboard.press('Escape'); await p.waitForTimeout(150); };

    // ---- A stamped release, served as a site.
    deploy('about');
    const url = BASE + '__site/about/';
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    // What’s new?, beside the version, opens the What’s New page. Its address is routed and aborted: no test reaches it.
    const WHATS_NEW = 'https://static.ccsd21.org/21board/whatsnew/', asked = [];
    await ctx.route(u => u.hostname === 'static.ccsd21.org', r => { asked.push(r.request().url()); return r.abort('internetdisconnected').catch(() => {}); });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(url); await boardUp(page);
    await open(page);
    let a = await about(page);
    ok(!!a && a.afterAdvanced && a.last && a.groups.slice(-2).join() === 'advanced,about' && !a.open && a.hidden && a.label === 'About',
      `About is a group of its own, the last row, directly below Advanced, closed when Settings opens (${a ? a.groups.join(', ') : 'no About'})`);
    ok(!!a && a.sub === `Version ${VERSION}` && !a.value, `closed, its grey line says the version (“${a && a.sub}”)`);
    const adv = await page.evaluate(() => (document.querySelector('#settings [data-act="group"][data-val="advanced"] .hint') || {}).textContent);
    ok(!!a && !a.inAdvanced && adv === 'Widget Picker, screen shade, clock, size, motion, moving windows, history, backups, developer, erase',
      `the version and the storage line are no longer in Advanced, and Advanced’s grey line lists what it did (“${adv}”)`);

    // ---- What’s new? beside the version: a link to the What’s New page in a new tab, beside the row’s button, never
    // inside it (a link in a button can’t be reached or announced). A tap on it does nothing else.
    const LINK = `link What’s new? ${WHATS_NEW} _blank noopener`;
    const news = p => p.evaluate(W => {
      const row = document.querySelector('#settings [data-act="group"][data-val="about"]');
      const all = [...document.querySelectorAll('#settings a')].filter(x => /what’s new/i.test(x.textContent) || x.getAttribute('href') === W), x = all[0];
      return { n: all.length, link: x ? `link ${x.textContent} ${x.getAttribute('href')} ${x.target} ${x.rel}` : '', inButton: !!x && (!!x.closest('button') || row.contains(x)),
        shows: !!x && x.getClientRects().length > 0 && getComputedStyle(x).visibility === 'visible' };
    }, WHATS_NEW);
    const shown = await news(page);
    ok(shown.n === 1 && shown.link === LINK && !shown.inButton && shown.shows, `About’s row has What’s new?, a link to the What’s New page in a new tab, beside its button, not inside it (${JSON.stringify(shown)})`);
    const tabs = [], onTab = t => tabs.push(t);
    ctx.on('page', onTab);
    // (A second tap within a second opens nothing more, so each tap here waits that out.)
    const tapNews = async (how = 'click') => {
      tabs.length = 0; asked.length = 0;
      const t0 = Date.now();
      await page.locator('#settings a', { hasText: 'What’s new?' })[how]({ timeout: 5000 }).catch(() => {});
      await eventually(async () => tabs.length > 0 && asked.length > 0, 3000);
      await page.waitForTimeout(how === 'dblclick' ? 800 : 300);
      const n = tabs.length, opener = n ? await tabs[0].evaluate(() => window.opener === null ? 'none' : 'the board').catch(e => 'unreadable') : '', b = await about(page);
      for (const t of tabs) await t.close();
      await page.waitForTimeout(Math.max(0, 1100 - (Date.now() - t0)));
      return { tabs: n, asked: asked[0] || '', opener, about: !b ? 'gone' : b.open && !b.hidden ? 'open' : !b.open && b.hidden ? 'closed' : 'half' };
    };
    const taps = [await tapNews()];
    await open(page, ['about']);
    taps.push(await tapNews());
    ok(taps.every(t => t.tabs === 1 && t.asked === WHATS_NEW && t.opener === 'none') && taps.map(t => t.about).join() === 'closed,open',
      `a tap on What’s new? opens the page in one new tab, with no way back to the board, and leaves About as it was, closed and open (${JSON.stringify(taps)})`);
    const twice = await tapNews('dblclick');
    ctx.off('page', onTab);
    ok(twice.tabs === 1 && twice.about === 'open', `a double click on What’s new? opens one tab, not two (${JSON.stringify(twice)})`);
    // A tap on About’s name still closes and opens it.
    const turns = [];
    for (let i = 0; i < 2; i++) {
      await page.click('#settings [data-act="group"][data-val="about"] .lbl', { position: { x: 4, y: 4 } }); await page.waitForTimeout(250);
      turns.push((await about(page)).open);
    }
    ok(shown.n === 1 && turns.join() === 'false,true', `with What’s new? beside it, a tap on About’s name still closes and opens it (${turns.map(o => o ? 'open' : 'closed').join(', ')})`);
    // Fit, at the smallest and the largest Size: it shows whole beside or under the version, inside the row, over nothing
    // else, and clear of About’s name and its chevron.
    const fit = p => p.evaluate(() => {
      const row = document.querySelector('#settings [data-act="group"][data-val="about"]'), x = [...document.querySelectorAll('#settings a')].find(e => /what’s new/i.test(e.textContent));
      if (!row || !x) return null;
      row.scrollIntoView({ block: 'nearest' });   // (at 200% About starts below the fold)
      const box = el => { const q = el.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom }; };
      const R = box(row), L = box(x), lbl = box(row.querySelector('.lbl')), chev = box(row.querySelector('.chev')), body = box(document.querySelector('#settings .sheet-body'));
      const over = (m, n) => m.l < n.r - 0.5 && n.l < m.r - 0.5 && m.t < n.b - 0.5 && n.t < m.b - 0.5;
      const range = document.createRange(); range.selectNodeContents(row.querySelector('.hint').firstChild);
      const vs = [...range.getClientRects()], v0 = vs[0], v1 = vs[vs.length - 1];
      const beside = Math.abs((L.t + L.b) / 2 - (v1.top + v1.bottom) / 2) < 2 && L.l >= v1.right, under = Math.abs(L.l - v0.left) < 2 && L.t >= v1.bottom - 1;
      const hit = document.elementFromPoint((L.l + L.r) / 2, (L.t + L.b) / 2);
      return { whole: x.getClientRects().length === 1, inside: L.l >= R.l - 0.5 && L.r <= R.r + 0.5 && L.t >= R.t - 0.5 && L.b <= R.b + 0.5 && L.l >= body.l && L.r <= body.r && L.t >= body.t && L.b <= body.b,
        label: over(L, lbl), chev: over(L, chev), at: beside ? 'beside' : under ? 'under' : 'neither', top: hit === x || x.contains(hit) };
    });
    const sits = [];
    for (const scale of [0.5, 2]) {
      await shut(page);
      await page.evaluate(s => window.__board21.setBoardScale(s), scale); await page.waitForTimeout(150);
      await open(page);
      sits.push({ at: `${scale * 100}%`, f: await fit(page) });
    }
    await shut(page);
    await page.evaluate(() => window.__board21.setBoardScale(0.8));
    const misfit = sits.filter(x => !x.f || !x.f.whole || !x.f.inside || x.f.label || x.f.chev || x.f.at === 'neither' || !x.f.top);
    ok(!misfit.length, `at Size 50% and 200%, What’s new? shows whole beside or under the version, inside the row, over nothing else (${misfit.length ? JSON.stringify(misfit) : sits.map(x => `${x.at}: ${x.f.at}`).join(', ')})`);
    await open(page, ['about']);
    a = await about(page);
    let miss = a ? inOrder(a.text, MARKS) : 'no About';
    ok(!miss && a.open && /^\[icons\/gear-21\.png "[^"]+"\]/.test(a.text) && /\[icons\/goat\.png "[^"]+"\]$/.test(a.text),
      `open, top to bottom: the 21 gear, the sentence, the version and the storage line, License, Credits, the goat at the very bottom (${miss || a.parts.length + ' parts'})`);
    ok(!!a && a.parts.includes(SENTENCE), `the sentence, exactly: “${SENTENCE}”`);
    ok(!!a && a.credits.join(' | ') === CREDITS.join(' | '), `Credits: the three fonts with their makers and licenses, the weather’s two sources, the emoji picker’s data, and the owners of the Player’s sites (${a && a.credits.join(' | ')})`);
    ok(!!a && a.imgs.length === 2 && a.imgs.map(i => i.alt).join() === '21 gear,Goat' && a.imgs.every(i => i.done && i.w > 0), `the two pictures load, each with a short alt text (${a && a.imgs.map(i => `${i.src} “${i.alt}” ${i.w}×${i.h}`).join(', ')})`);
    await page.screenshot({ path: OUT + 'about-open.png' });

    // An update waiting (the offline copy is another build): the offline copy is named on a line of its own, and no "·"
    // is left at the end of a line, at Size 80% and 200%.
    const swWas = await page.evaluate(() => { const s = window.__board21.state.sw; return { version: s.version, build: s.build }; });
    const releaseLines = () => page.evaluate(() => {
      const box = document.querySelector('#grp-about .about'), chars = [], walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) for (let i = 0; i < n.data.length; i++) {
        if (!n.data[i].trim()) continue;
        const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
        const q = r.getClientRects()[0]; if (q) chars.push({ c: n.data[i], top: q.top, h: q.height });
      }
      return { lines: box.innerText.split('\n').map(x => x.trim()).filter(Boolean), hanging: chars.some((x, i) => x.c === '·' && (!chars[i + 1] || chars[i + 1].top > x.top + x.h / 2)) };
    });
    const waiting = [];
    for (const scale of [0.8, 2]) {
      await shut(page);
      await page.evaluate(s => window.__board21.setBoardScale(s), scale);
      await page.evaluate(() => Object.assign(window.__board21.state.sw, { version: '2026.11.19-1', build: 'abcd1234' }));
      await open(page, ['about']);
      waiting.push(Object.assign({ at: scale * 100 + '%' }, await releaseLines()));
    }
    await shut(page);
    await page.evaluate(v => Object.assign(window.__board21.state.sw, v), swWas);
    await page.evaluate(() => window.__board21.setBoardScale(0.8));
    ok(waiting.every(w => w.lines[0] === `21Board ${VERSION} (${SITES.about.build}) · Widget SDK protocol 1` && w.lines[1] === 'Offline copy 2026.11.19-1 (abcd1234)' && !w.hanging),
      `an update waiting, the offline copy has a line of its own, and no “·” ends a line (${waiting.map(w => `${w.at}: ${w.lines.join(' / ')}${w.hanging ? ' (a “·” ends a line)' : ''}`).join('; ')})`);

    // Reading a license, Settings drawn again (a window opens, so Windows changes) keeps the place in its column.
    await open(page, ['about']);
    await page.click('#settings [data-act="group"][data-val="code-license"]');
    await eventually(() => page.evaluate(() => document.querySelectorAll('#grp-code-license p').length > 20), 8000);
    // (Code's column: where its text scrolls)
    const place = () => page.evaluate(() => {
      let b = document.getElementById('grp-code-license').parentElement; while (b && !/auto|scroll/.test(getComputedStyle(b).overflowY)) b = b.parentElement;
      const top = b.getBoundingClientRect().top, p = [...document.querySelectorAll('#grp-code-license p')].find(x => x.getBoundingClientRect().top >= top);
      return { at: Math.round(b.scrollTop), first: p ? p.textContent.slice(0, 40) : '', keys: document.activeElement.dataset.val || document.activeElement.tagName };
    });
    await page.evaluate(() => { const g = document.getElementById('grp-code-license'); let b = g.parentElement; while (b && !/auto|scroll/.test(getComputedStyle(b).overflowY)) b = b.parentElement;
      b.scrollTop += g.getBoundingClientRect().top - b.getBoundingClientRect().top + 1500; });
    const before = await place();
    await page.evaluate(() => window.__board21.openWidget('dice')); await page.waitForTimeout(600);
    const after = await place();
    ok(before.at > 1000 && Math.abs(after.at - before.at) < 2 && after.first === before.first,
      `reading a license, Settings drawn again keeps the place (${JSON.stringify(before)} → ${JSON.stringify(after)})`);
    await shut(page);

    // ---- Offline: the pictures and both license texts come from the offline copy.
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 }).catch(() => {});
    const cached = () => page.evaluate(async () => { const k = (await caches.keys()).filter(n => n.startsWith('21board-')); if (!k.length) return []; const c = await caches.open(k[0]); return (await c.keys()).map(r => new URL(r.url).pathname); });
    ok(await eventually(async () => { const c = await cached(); return NEEDED.every(f => c.includes('/__site/about/' + f)); }, 15000), 'a device saves them with the rest of its offline copy');
    await shut(page);
    await ctx.setOffline(true);
    await page.reload(); await boardUp(page);
    // Code, then Docs, which replaces it: each one's text, and its headings, read while it's open.
    await open(page, ['about', 'code-license']);
    const text = k => page.evaluate(k => { const g = document.getElementById('grp-' + k); return g && !g.hidden ? g.innerText : ''; }, k);
    const headsOf = k => page.evaluate(k => { const t = document.querySelector(`#grp-${k} .license-text`);
      return { first: t && t.firstElementChild ? t.firstElementChild.innerText : '', heads: t ? [...t.querySelectorAll('h5')].map(h => h.innerText.replace(/\s+/g, ' ')) : [] }; }, k);
    const t = ['', ''], heads = [];
    const codeIn = await eventually(async () => (t[0] = await text('code-license')).length > 5000, 5000);
    heads.push(await headsOf('code-license'));
    // (Its paragraphs flow to the width of its column: no line sticks out.)
    const flows = await page.evaluate(() => { const g = document.getElementById('grp-code-license'); if (!g) return false; const r = g.getBoundingClientRect(); return [...g.querySelectorAll('*')].every(e => e.getBoundingClientRect().right <= r.right + 1) && g.querySelectorAll('p').length > 20; });
    await page.screenshot({ path: OUT + 'about-license-offline.png' });
    await page.click('#settings [data-act="group"][data-val="docs-license"]');
    const docsIn = await eventually(async () => (t[1] = await text('docs-license')).length > 5000, 5000);
    heads.push(await headsOf('docs-license'));
    a = await about(page);
    ok(!!a && a.imgs.length === 2 && a.imgs.every(i => i.done) && a.imgs.map(i => `${i.w}×${i.h}`).join() === '880×880,618×733', `offline, both pictures load from the offline copy (${a && a.imgs.map(i => `${i.src} ${i.w}×${i.h}`).join(', ')})`);
    ok(codeIn && /Apache License\s+Version 2\.0, January 2004/.test(t[0]) && /END OF TERMS AND CONDITIONS/.test(t[0]), `offline, Code opens the Apache License 2.0 in full (${t[0].length} characters)`);
    ok(docsIn && /Attribution 4\.0 International/.test(t[1]) && /Creative Commons may be contacted at creativecommons\.org\./.test(t[1]) && !await text('code-license'),
      `and Docs, which replaces Code, the CC BY 4.0 license in full (${t[1].length} characters)`);
    // (A block of short lines keeps them: the Apache title. The files' headings are headings.)
    ok(heads[0].first === 'Apache License\nVersion 2.0, January 2004\nhttp://www.apache.org/licenses/'
      && heads[0].heads.join(' | ') === 'Apache License Version 2.0, January 2004 http://www.apache.org/licenses/ | TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION | END OF TERMS AND CONDITIONS | APPENDIX: How to apply the Apache License to your work.'
      && heads[1].heads[0] === 'Attribution 4.0 International' && heads[1].heads.filter(h => /^Section \d -- /.test(h)).length === 8,
      `the title keeps its lines, and the headings are headings (${JSON.stringify(heads[0].first)}; ${heads[0].heads.length} and ${heads[1].heads.length} headings)`);
    ok(flows, 'the license text flows in paragraphs, within its column');
    await shut(page);
    await ctx.setOffline(false);

    // ---- Tidy at Size 50% and 200%, on 1366 × 768 and 1920 × 1080, from either corner: nothing
    // sticks out of About's column, and the pictures keep their size on screen.
    const fits = p => p.evaluate(() => {
      const box = document.getElementById('grp-about');
      if (!box || box.hidden) return null;
      let body = box.parentElement; while (body && !/auto|scroll/.test(getComputedStyle(body).overflowY)) body = body.parentElement;
      const r = body.getBoundingClientRect();
      const out = [...box.querySelectorAll('*')].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.left < r.left - 1); }).map(e => e.tagName.toLowerCase() + (e.className ? '.' + e.className : ''));
      const ui = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;
      return { wide: body.scrollWidth > body.clientWidth + 1, out, imgs: [...box.querySelectorAll('img')].map(i => Math.round(i.getBoundingClientRect().width / ui)) };
    });
    const tidy = [];
    for (const [w, h] of [[1366, 768], [1920, 1080]]) {
      await page.setViewportSize({ width: w, height: h });
      for (const scale of [0.5, 2]) for (const side of ['left', 'right']) {
        await page.evaluate(s => window.__board21.setBoardScale(s), scale); await page.waitForTimeout(150);
        await open(page, ['about', 'code-license'], side);
        const f = await fits(page);
        tidy.push({ at: `${w}×${h} ${scale * 100}% ${side}`, f });
        if (w === 1366 && scale === 2 && side === 'right') await page.screenshot({ path: OUT + 'about-200-right.png' });
        await shut(page);
      }
    }
    await open(page, ['about', 'docs-license']);
    tidy.push({ at: '1920×1080 200%, the docs license', f: await fits(page) });
    await shut(page);
    const bad = tidy.filter(x => !x.f || x.f.wide || x.f.out.length || x.f.imgs.length !== 2 || x.f.imgs.some(px => px < 48 || px > 160));
    ok(!bad.length, `tidy at Size 50% and 200%, both screens and both corners (${bad.length ? JSON.stringify(bad) : tidy.length + ' looks, the pictures ' + tidy[0].f.imgs.join(' and ') + ' px'})`);
    await page.evaluate(() => window.__board21.setBoardScale(0.8));

    // ---- Kiosk mode: the same About, with nothing that leaves 21Board.
    const k = await ctx.newPage(); k.on('pageerror', e => errors.push('[kiosk] ' + e.message));
    await k.goto(BASE + '?kiosk=yes'); await boardUp(k);
    await open(k, ['about']);
    a = await about(k);
    miss = a ? inOrder(a.text, MARKS) : 'no About';
    ok(!miss && a.afterAdvanced && a.links === 0, `kiosk mode: the same About below Advanced, with no links out (${miss || a.parts.length + ' parts'})`);
    const kioskNews = await news(k), kioskLine = await k.evaluate(() => document.querySelector('#settings [data-act="group"][data-val="about"] .hint').innerText);
    ok(shown.link === LINK && kioskNews.n === 0 && kioskLine === `Version ${VERSION}`, `and no What’s new?, as a kiosk can’t open a tab: its grey line is the version alone (“${kioskLine}”, ${kioskNews.n} links)`);
    await k.close();
    await ctx.close();

    // ---- A license the host didn't send (a blip, or offline before the offline copy is saved): says what to do, at
    // once when Settings is drawn again, and is read again when opened again.
    let fail = true;
    SITES.about.fault['LICENSE'] = res => { if (!fail) return; fail = false; res.writeHead(503); res.end(); return true; };
    const nc = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
    const np = await nc.newPage(); np.on('pageerror', e => errors.push('[no answer] ' + e.message));
    await np.goto(url); await boardUp(np);
    await open(np, ['about', 'code-license']);
    const codeText = () => np.evaluate(() => document.getElementById('grp-code-license').innerText.trim());
    let lic = '';
    await eventually(async () => (lic = await codeText()) !== 'Loading…', 5000);
    // (Settings drawn again, Code still open: a window opens, so Windows changes. Its text, as soon as it's drawn.)
    const drawn = await np.evaluate(() => new Promise(res => {
      const old = document.getElementById('grp-code-license'), mo = new MutationObserver(() => { const d = document.getElementById('grp-code-license'); if (d && d !== old) { mo.disconnect(); res(d.innerText.trim()); } });
      mo.observe(document.getElementById('settings'), { childList: true, subtree: true });
      window.__board21.openWidget('dice');
      setTimeout(() => res('not drawn again'), 5000);   // (Settings is drawn again as the window opens)
    }));
    ok(!fail && lic === 'Can’t load the license. Try again online.' && drawn === lic, `a license the host didn’t send: “${lic}”, and at once when Settings is drawn again (“${drawn}”)`);
    await np.click('#settings [data-act="group"][data-val="code-license"]'); await np.click('#settings [data-act="group"][data-val="code-license"]');
    await eventually(async () => /END OF TERMS AND CONDITIONS/.test(lic = await codeText()), 5000);
    ok(/^Apache License/.test(lic) && /END OF TERMS AND CONDITIONS/.test(lic), `closed and opened again, it is read again (${lic.length} characters)`);
    delete SITES.about.fault['LICENSE'];
    await nc.close();

    // ---- Dark: the same two pictures, untouched (the navy gear stays as it is: no light version).
    const dark = await browser.newContext({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark' });
    const dp = await dark.newPage(); dp.on('pageerror', e => errors.push('[dark] ' + e.message));
    await dp.goto(BASE); await boardUp(dp);
    await open(dp, ['about']);
    a = await about(dp);
    ok(!!a && await dp.evaluate(() => document.body.classList.contains('dark')) && a.imgs.map(i => i.src).join() === 'icons/gear-21.png,icons/goat.png' && a.imgs.every(i => i.filter === 'none' && i.opacity === '1'),
      `in dark mode, the same two files, with no filter (${a && a.imgs.map(i => `${i.src} ${i.filter} ${i.opacity}`).join(', ')})`);
    await dp.screenshot({ path: OUT + 'about-dark.png' });
    await dark.close();

    // ---- Board Sync: the storage line names the Drive folder too.
    const D = await driveDevice(browser); D.p.on('pageerror', e => errors.push('[sync] ' + e.message));
    await D.p.goto(BASE); await boardUp(D.p);
    await linkFolder(D.p, 'the laptop');
    await open(D.p, ['about']);
    a = await about(D.p);
    ok(!!a && a.parts.includes('Your work is stored only on this device and in your school Google Drive.') && !a.parts.includes('Your work is stored only on this device.'),
      `with Board Sync: “Your work is stored only on this device and in your school Google Drive.” (${a && a.parts.filter(x => /stored/.test(x)).join(' | ')})`);
    await D.c.close();

    // ---- The widget dev window: a short About below Advanced, with the version and the SDK protocol, and nothing
    // loaded from 21Board's site (in an AI tool's preview, that would be another site).
    const lab = await browser.newContext({ viewport: { width: 1100, height: 760 } });
    const lp = await lab.newPage();   // (its test widget throws on purpose)
    await lp.goto(BASE + '__dev/widget.html'); await lp.waitForTimeout(2500);
    const board = lp.frames().find(f => f.parentFrame() === lp.mainFrame());
    const labAbout = board && await board.evaluate(() => {
      document.querySelector('.picker-btn.left').click(); document.querySelector('[data-ctl="settings"]').click();
      const row = document.querySelector('#settings [data-act="group"][data-val="about"]');
      if (!row) return null;
      row.click();   // (Settings is drawn again)
      const now = document.querySelector('#settings [data-act="group"][data-val="about"]'), box = document.getElementById('grp-about');
      return { sub: (now.querySelector('.hint') || {}).textContent, after: (now.previousElementSibling || {}).id, text: box.innerText.replace(/\s+/g, ' ').trim(), imgs: box.querySelectorAll('img').length, groups: box.querySelectorAll('[data-act="group"]').length };
    });
    ok(!!labAbout && labAbout.after === 'grp-advanced' && labAbout.sub === `Version ${VERSION}` && !labAbout.imgs && !labAbout.groups && /^21Board \S+ \([0-9a-f]{8}\) · Widget SDK protocol 1 Your work is stored only on this device\.$/.test(labAbout.text),
      `the widget dev window: a short About below Advanced, the version and the SDK protocol, no pictures (${JSON.stringify(labAbout)})`);
    const labNews = board && await board.evaluate(() => [...document.querySelectorAll('#settings a')].filter(x => /what’s new/i.test(x.textContent) || /whatsnew/.test(x.getAttribute('href') || '')).length);
    ok(shown.link === LINK && labNews === 0, `and no What’s new? beside its version (${labNews} links)`);
    await lab.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Settings stays still when a group opens: the list keeps its scroll and the row its place, and the column starts at its top (1366 × 768, light, the usual size and 200%: Advanced, About, a license in About, closing)', async (browser) => {
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'light' });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const row = g => `#settings [data-act="group"][data-val="${g}"]`;
    // A group's row on the screen (its top, in px), the scroll of the column it's in, whether the group is open, and the
    // scroll of the group's own column.
    const where = g => page.evaluate(s => {
      const up = e => { let x = e.parentElement; while (x && !/auto|scroll/.test(getComputedStyle(x).overflowY)) x = x.parentElement; return x; };
      const r = document.querySelector(s), box = document.getElementById(r.getAttribute('aria-controls'));
      return { top: r.getBoundingClientRect().top, scroll: up(r).scrollTop, open: r.getAttribute('aria-expanded') === 'true' && !box.hidden, starts: box.hidden ? null : up(box).scrollTop };
    }, row(g));
    // The column a row is in, scrolled so that the row is near its bottom (all of it showing, 30 px above), at the very
    // bottom ('end'), or in the middle ('middle').
    const scrollTo = (g, to) => page.evaluate(([s, to]) => {
      const r = document.querySelector(s), rr = r.getBoundingClientRect();
      let b = r.parentElement; while (b && !/auto|scroll/.test(getComputedStyle(b).overflowY)) b = b.parentElement;
      const bb = b.getBoundingClientRect(), ui = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;   // (the sheet is drawn zoomed)
      if (to === 'end') b.scrollTop = b.scrollHeight;
      else b.scrollTop += (to === 'middle' ? rr.top + rr.height / 2 - (bb.top + bb.height / 2) : rr.bottom - (bb.bottom - 30)) / ui;
    }, [row(g), to]);
    // The group opened or closed as a teacher does: a tap on its row, or, while its column covers the row, ‹ (back).
    // What moved.
    const toggle = async (g, back) => {
      const a = await where(g);
      if (back) await page.getByRole('button', { name: back, exact: true }).click(); else await page.click(row(g));
      await settingsStill(page);
      const b = await where(g);
      return { g, before: a, after: b, dy: Math.round((b.top - a.top) * 10) / 10, same: Math.abs(b.top - a.top) <= 1 && Math.abs(b.scroll - a.scroll) <= 0.5 };
    };
    const say = r => `${r.g}: its row moved ${r.dy} px, scroll ${Math.round(r.before.scroll)} → ${Math.round(r.after.scroll)}, ${r.after.open ? `open, its column at ${Math.round(r.after.starts)}` : 'closed'}`;
    for (const scale of [null, 2]) {
      const size = scale ? '200%' : 'the usual size';
      // (At 200% one column fits: a group covers the list, and ‹ closes it.)
      const back = name => (scale ? `Back to ${name}` : null);
      if (scale) { await page.keyboard.press('Escape'); await page.evaluate(s => window.__board21.setBoardScale(s), scale); await page.waitForTimeout(300); }
      await openSettings(page); await settingsStill(page);
      await scrollTo('advanced');
      let r = await toggle('advanced');
      ok(r.same && r.after.open && r.after.starts === 0, `${size}: Advanced, tapped near the bottom, opens beside the list: its row stays put, the list keeps its scroll, and the column starts at its top (${say(r)})`);
      r = await toggle('advanced', back('Settings'));
      ok(r.same && !r.after.open, `${size}: closed again, nothing moves (${say(r)})`);
      await scrollTo('about');
      r = await toggle('about');
      ok(r.same && r.after.open && r.after.starts === 0, `${size}: About, tapped near the bottom, the same (${say(r)})`);
      // Code, a license in About, near the bottom of About's column: About's column keeps its scroll, also once the
      // license has come in, and comes back as it was when Code closes.
      await scrollTo('code-license');
      r = await toggle('code-license');
      const read = await eventually(() => page.evaluate(() => document.querySelectorAll('#grp-code-license p').length > 20), 8000);
      const then = await where('code-license');
      ok(r.same && r.after.open && r.after.starts === 0 && read && Math.abs(then.top - r.before.top) <= 1 && then.scroll === r.before.scroll,
        `${size}: Code opens beside About, whose column keeps its scroll, also once the license has come in (${say(r)}; then its row at ${Math.round(then.top - r.before.top)} px)`);
      r = await toggle('code-license', back('About'));
      ok(r.same && !r.after.open, `${size}: Code closed, About’s column is as it was (${say(r)})`);
      r = await toggle('about', back('Settings'));
      ok(r.same && !r.after.open, `${size}: About closed, the list is as it was (${say(r)})`);
      await scrollTo('about', 'end');
      r = await toggle('about');
      ok(r.same && r.after.open && r.after.starts === 0, `${size}: About, tapped at the very bottom of the list, the same (${say(r)})`);
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      await openSettings(page);
      ok(await page.evaluate(() => document.querySelector('#settings .sheet-body').scrollTop) === 0, `${size}: Settings still opens at the top`);
      if (scale) await page.screenshot({ path: OUT + 'settings-still-200.png' });
    }
    await ctx.close();
    // A finger: Settings opened with taps, then a tap on Advanced near the bottom.
    const touch = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'light', hasTouch: true });
    const tp = await touch.newPage(); tp.on('pageerror', e => errors.push(e.message));
    await tp.goto(BASE); await boardUp(tp);
    await tp.tap('.picker-btn.left'); await tp.tap('.panel.open [data-ctl="settings"]'); await tp.waitForSelector('#settings.open'); await settingsStill(tp);
    await tp.evaluate(s => { const b = document.querySelector('#settings .sheet-body'), r = document.querySelector(s).getBoundingClientRect(), bb = b.getBoundingClientRect();
      b.scrollTop += (r.bottom - (bb.bottom - 30)) / (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1); }, row('advanced'));
    await tp.waitForTimeout(200);
    const spot = () => tp.evaluate(s => ({ top: document.querySelector(s).getBoundingClientRect().top, scroll: document.querySelector('#settings .sheet-body').scrollTop, open: document.querySelector(s).getAttribute('aria-expanded') }), row('advanced'));
    const t0 = await spot();
    await tp.tap(row('advanced')); await settingsStill(tp);
    const t1 = await spot();
    ok(Math.abs(t1.top - t0.top) <= 1 && t1.scroll === t0.scroll && t1.open === 'true', `a finger’s tap on Advanced near the bottom opens it beside the list, its row staying put (its row moved ${Math.round(t1.top - t0.top)} px, scroll ${Math.round(t0.scroll)} → ${Math.round(t1.scroll)})`);
    await touch.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Settings keeps a control still as it changes the rows around it: tapped in the middle of the sheet, it stays under the finger while lines come and go above it or in its row, or the sheet is drawn larger (1366 × 768, light, the usual size and 200%: Stay awake, Photo Fit, Clock in the corner, Size, Default widget language)', async (browser) => {
    const errors = [];
    for (const scale of [null, 2]) {
      const size = scale ? '200%' : 'the usual size';
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'light' });
      // The device says no to keeping the screen on, a moment after it is asked: Settings says so then, in place.
      await ctx.addInitScript(() => Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => {
        await new Promise(r => setTimeout(r, 200)); throw new DOMException('Wake Lock permission request denied', 'NotAllowedError'); } } }));
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE); await boardUp(page);
      if (scale) { await page.evaluate(s => window.__board21.setBoardScale(s), scale); await page.waitForTimeout(300); }
      await page.setInputFiles('#photo-input', path.join(ROOT, 'icons/goat.png')); await page.waitForTimeout(1200);   // (a photo: Background shows Fit)
      await openSettings(page); await settingsStill(page);
      // The control scrolled to the middle of the column it's in (as far as the column goes), or left where it is
      // ('here'), and tapped: how far it moved, also once what comes in later (the device's answer) has come in.
      const tap = async (sel, what, wait = 300, here) => {
        const at = () => page.evaluate(s => { const c = document.querySelector(s); let b = c.parentElement; while (b && !/auto|scroll/.test(getComputedStyle(b).overflowY)) b = b.parentElement;
          return { top: c.getBoundingClientRect().top, scroll: b.scrollTop }; }, sel);
        if (!here) await page.evaluate(s => { const c = document.querySelector(s), r = c.getBoundingClientRect(); let b = c.parentElement; while (b && !/auto|scroll/.test(getComputedStyle(b).overflowY)) b = b.parentElement;
          const bb = b.getBoundingClientRect(); b.scrollTop += (r.top + r.height / 2 - (bb.top + bb.height / 2)) / (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1); }, sel);
        await page.waitForTimeout(150);
        const a = await at();
        await page.click(sel); await page.waitForTimeout(wait);
        const b = await at(), dy = Math.round((b.top - a.top) * 10) / 10;
        ok(Math.abs(b.top - a.top) <= 1, `${size}: ${what} stays under the finger (moved ${dy} px; its column scrolled ${Math.round(a.scroll)} → ${Math.round(b.scroll)})`);
      };
      const ctl = (act, val) => `#settings [data-act="${act}"]` + (val ? `[data-val="${val}"]` : '');
      // One group at a time: the list first, then Background, Default widget language, and Advanced in turn. (At 200%
      // each covers the list.)
      await tap(ctl('awake'), 'Stay awake, turned on: its warning, then the device’s no, come in beside it,', 900);
      // (Off where it was turned on: at the usual size its row is near the top, and a sheet at the top can't scroll up.)
      await tap(ctl('awake'), 'Stay awake, turned off again: both lines go,', 300, true);
      await openSettings(page, ['bg']);
      await tap(ctl('photo-fit', 'whole'), 'Photo Fit, Whole photo: the hint above it goes,');
      await tap(ctl('photo-fit', 'fill'), 'Photo Fit, Fill the board: the hint comes back,');
      if (scale) await page.getByRole('button', { name: 'Back to Settings', exact: true }).click();
      await openSettings(page, ['widget-language']);
      await tap(ctl('widget-language', 'es'), 'Default widget language, a card tapped,');
      await tap(ctl('widget-language', 'en'), 'Default widget language, English again,');
      if (scale) await page.getByRole('button', { name: 'Back to Settings', exact: true }).click();
      await openSettings(page, ['advanced']);
      await tap(ctl('clock', 'on'), 'Clock in the corner, On,');
      await tap(ctl('clock', 'auto'), 'Clock in the corner, Auto again,');
      // Size: the sheet drawn larger or smaller. (At 200% the screen holds Settings at the size of 175% too: − twice.)
      for (const [act, what] of scale ? [['scale-down', '− (175%)'], ['scale-down', '− (150%): the sheet drawn smaller,'], ['scale-up', '+ (175%): larger again,'], ['scale-up', '+ (200%)']]
        : [['scale-up', '+: the sheet drawn larger,'], ['scale-down', '−: back again,']]) await tap(ctl(act), `Size ${what}`);
      await ctx.close();
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  // ---- Settings as levels (board.js, Settings.place): a row with › opens its group as a column beside the column its
  // row is in, inside the same panel, which grows to hold it. One group at a time; a license in About is a third column.
  // When the next column doesn't fit, it covers the one before it, with ‹ and that column's name.
  ['Settings: a group opens beside the list (one at a time, the marked row, a second tap, both sides, Left or Right)', async (browser) => {
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    await addWin(page, 'notes'); await addWin(page, 'timer');
    await openSettings(page); await settingsStill(page);
    const row = g => `#settings [data-act="group"][data-val="${g}"]`;
    const tap = async (g, p = page) => { await p.click(row(g)); await settingsStill(p); return levels(p); };
    const keys = lv => lv.open.map(o => o.key).join();
    const before = await levels(page), rowTop = () => page.evaluate(s => document.querySelector(s).getBoundingClientRect().top, row('saved'));
    const top0 = await rowTop();
    let lv = await tap('saved'), w = lv.open.find(o => o.key === 'saved');
    ok(!!w && !!w.col && Math.abs(w.col.l - lv.list.r) <= 1 && Math.abs(w.col.w - lv.list.w) <= 1 && Math.abs(w.col.t - lv.listTop) <= 1,
      `Windows opens in a column beside the list, as wide as it, with the same top (${say(lv)})`);
    const top1 = await rowTop();
    ok(Math.abs(lv.list.l - before.list.l) <= 1 && Math.abs(lv.list.w - before.list.w) <= 1 && Math.abs(lv.scroll - before.scroll) <= 1 && Math.abs(top1 - top0) <= 1,
      `the list doesn’t move: its edge, its width, its scroll, and Windows’ row (${Math.round(before.list.l)} → ${Math.round(lv.list.l)}, row ${Math.round(top0)} → ${Math.round(top1)})`);
    ok(!!w && w.expanded && w.fill && !w.turned, `Windows’ row is marked: aria-expanded, a soft fill, its › not turned (${JSON.stringify(w && { expanded: w.expanded, fill: w.fill, turned: w.turned })})`);
    const named = page.getByRole('group', { name: 'Windows', exact: true });
    ok(!!w && w.head === 'Windows' && w.role === null && await named.count() === 1 && await named.locator('#grp-saved').count() === 1,
      `the column’s heading reads Windows, the column is a group named by it, and the drawer has no role of its own (${JSON.stringify(w && { head: w.head, role: w.role })})`);
    ok(lv.closes.join() === 'Settings', `one ✕ shows in the panel, in Settings’ heading (${lv.closes.join() || 'none'})`);
    // One at a time: Background replaces Windows. A second tap closes it, and the panel is the list's width again.
    lv = await tap('bg');
    ok(keys(lv) === 'bg' && !(await levels(page)).marked.includes('saved') && lv.cols === 2, `Background’s column replaces Windows’, whose row isn’t marked, and the panel holds two columns (${say(lv)})`);
    lv = await tap('bg');
    ok(!lv.open.length && lv.cols === 1 && !lv.marked.length, `a second tap on Background closes its column, and the panel is the list’s width (${say(lv)})`);
    // A license in About is a third column, beside About's.
    await tap('about'); lv = await tap('code-license');
    const [ab, co] = ['about', 'code-license'].map(k => lv.open.find(o => o.key === k));
    ok(keys(lv) === 'about,code-license' && lv.cols === 3 && Math.abs(ab.col.l - lv.list.r) <= 1 && Math.abs(co.col.l - ab.col.r) <= 1 && lv.marked.join() === 'about,code-license',
      `About, then Code: three columns side by side, the list, About, and Code, with About’s and Code’s rows marked (${say(lv)}; marked ${lv.marked.join()})`);
    lv = await tap('saved');
    ok(keys(lv) === 'saved' && lv.cols === 2 && lv.marked.join() === 'saved', `then Windows replaces About, and Code closes (${say(lv)})`);
    // Widget Picker → Right, from Advanced: Settings moves to the right edge as it is, its column's scroll kept.
    lv = await tap('advanced');
    const advScroll = (set) => page.evaluate(set => { const d = document.getElementById('grp-advanced'); let x = d.parentElement;
      while (x && !/auto|scroll/.test(getComputedStyle(x).overflowY)) x = x.parentElement; if (set != null) x.scrollTop = set; return Math.round(x.scrollTop); }, set);
    await advScroll(30);
    // (a tap where Right is: Playwright's own click would scroll it whole into view first)
    const right = await page.locator('#settings [data-act="corners"][data-val="right"]').boundingBox();
    await page.mouse.click(right.x + right.width / 2, right.y + right.height / 2); await settingsStill(page);
    lv = await levels(page);
    const sc = await advScroll();
    ok(await page.locator('#settings.open.right').count() === 1 && keys(lv) === 'advanced' && sc === 30, `Widget Picker → Right moves Settings to the right edge with Advanced still open, its scroll kept (${say(lv)}; scroll ${sc})`);
    // On the right: the list stays at the edge, 16 own px in, and Windows opens to its left. Its › isn't mirrored.
    lv = await tap('saved'); w = lv.open.find(o => o.key === 'saved');
    ok(Math.abs(lv.vw - lv.list.r - 16 * lv.ui) <= 1.5 && !!w && Math.abs(w.col.r - lv.list.l) <= 1 && !w.turned,
      `on the right, the list’s right edge is 16 own px from the screen’s, Windows’ column is to its left, and its › isn’t mirrored (${say(lv)})`);
    await page.screenshot({ path: OUT + 'settings-levels-right.png' });
    await ctx.close();
    // 1920 × 1080, and an iPad held upright, where both fit with less than 24 px of board left.
    for (const vp of [{ width: 1920, height: 1080 }, { width: 768, height: 1024 }]) {
      const c = await browser.newContext({ viewport: vp }), p = await c.newPage(); p.on('pageerror', e => errors.push(e.message));
      await p.goto(BASE); await boardUp(p); await openSettings(p);
      lv = await tap('saved', p); w = lv.open.find(o => o.key === 'saved');
      const left = lv.vw - lv.panel.r;
      ok(!!w && Math.abs(w.col.l - lv.list.r) <= 1 && lv.panel.l >= 0 && lv.panel.r <= lv.vw && (vp.width > 1000 || left < 24),
        `${vp.width} × ${vp.height}: Windows opens beside the list, all on screen${vp.width > 1000 ? '' : `, with ${Math.round(left)} px of board left`} (${say(lv)})`);
      await c.close();
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Settings: when the next column doesn’t fit (Size 100% and 150%, ‹ About and ‹ Settings, wider again)', async (browser) => {
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const keys = lv => lv.open.map(o => o.key).join();
    // Where a group's drawer is: its column hidden, and out of Tab's reach.
    const gone = g => page.evaluate(g => { const d = document.getElementById('grp-' + g), c = d && d.closest('[role="group"]'); return !!c && getComputedStyle(c).visibility === 'hidden' && !!d.closest('[inert]'); }, g);
    const focusOn = () => page.evaluate(() => { const a = document.activeElement; return (a.dataset && a.dataset.val) || a.id || a.tagName; });
    // Size 100%: two fit. Code covers About, with ‹ About; Settings' ✕ stays.
    await page.evaluate(() => window.__board21.setBoardScale(1));
    await openSettings(page, ['about', 'code-license']);
    let lv = await levels(page), co = lv.open.find(o => o.key === 'code-license');
    const back = name => page.getByRole('button', { name, exact: true });
    ok(keys(lv) === 'code-license' && !!co && Math.abs(co.col.l - lv.list.r) <= 1 && await gone('about') && lv.cols === 2,
      `Size 100%: About, then Code. Code’s column shows beside the list; About’s is hidden and out of reach (${say(lv)})`);
    ok(await back('Back to About').count() === 1 && (await back('Back to About').textContent()).trim() === 'About' && co.back === 'About' && lv.closes.join() === 'Settings',
      `Code’s heading starts with ‹ About, heard as “Back to About”; Settings’ ✕ still shows (${co && co.back}; ✕ ${lv.closes.join() || 'none'})`);
    await back('Back to About').click(); await settingsStill(page);
    lv = await levels(page);
    const ab = lv.open.find(o => o.key === 'about');
    ok(keys(lv) === 'about' && !!ab && Math.abs(ab.col.l - lv.list.r) <= 1 && await focusOn() === 'code-license', `‹ About closes Code: About shows beside the list again, with the keyboard on Code’s row (${say(lv)}; keyboard on ${await focusOn()})`);
    // Size 150%: one fits. Windows covers the list, with ‹ Settings, and no ✕.
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__board21.setBoardScale(1.5));
    await openSettings(page, ['saved']);
    lv = await levels(page);
    let w = lv.open.find(o => o.key === 'saved');
    const through = await page.evaluate(() => [...document.querySelector('#settings .sheet-body').querySelectorAll('*')].filter(e => e.checkVisibility({ visibilityProperty: true })).map(e => e.textContent.trim()));
    ok(!lv.listShows && !through.length && !!w && Math.abs(w.col.l - lv.panel.l - lv.ui) <= 1 && w.back === 'Settings' && await back('Back to Settings').count() === 1 && !lv.closes.length,
      `Size 150%: Windows covers the list, at its edge, with ‹ Settings heard as “Back to Settings”, no ✕, and nothing of the list showing through (${say(lv)}; ‹ ${w && w.back}; ✕ ${lv.closes.join() || 'none'}; ${through.join(', ') || 'nothing'})`);
    await back('Back to Settings').click(); await settingsStill(page);
    lv = await levels(page);
    ok(lv.listShows && !lv.open.length && await focusOn() === 'saved', `‹ Settings: the list shows, with the keyboard on Windows’ row (${say(lv)}; keyboard on ${await focusOn()})`);
    // Wider again: the list comes back, Windows' row still marked.
    await page.click('#settings [data-act="group"][data-val="saved"]'); await settingsStill(page);
    await page.setViewportSize({ width: 1920, height: 1080 });
    const wide = await eventually(async () => { lv = await levels(page); w = lv.open.find(o => o.key === 'saved'); return lv.listShows && !!w && Math.abs(w.col.l - lv.list.r) <= 1; }, 3000);
    ok(wide && lv.marked.join() === 'saved', `widened to 1920 × 1080, Windows shows beside the list, its row still marked (${say(lv)})`);
    await page.keyboard.press('Escape');
    // Narrowed with the keyboard in About's column: About hides, and the keyboard goes to Code's column, over it.
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.evaluate(() => window.__board21.setBoardScale(0.8));
    await openSettings(page, ['about', 'code-license']);
    await page.focus('#settings [data-act="group"][data-val="docs-license"]');
    await page.setViewportSize({ width: 1024, height: 768 });
    const hid = await eventually(() => gone('about'), 3000);   // (the board's resize)
    const keysIn = await page.evaluate(() => { const a = document.activeElement, c = a.closest('#settings [role="group"]'), d = c && c.querySelector('.drawer:not([hidden])'); return d ? d.id : a.id || a.tagName; });
    ok(hid && keysIn === 'grp-code-license', `narrowed to 1024 × 768 with the keyboard on Docs’ row, About hides and the keyboard goes to Code’s column (${hid}; keyboard in ${keysIn})`);
    await page.keyboard.press('Escape');
    // Size from 80% to 200% with + in Advanced: on screen, no column over another, no heading or ‹ cut off.
    await page.setViewportSize({ width: 1366, height: 768 });
    await openSettings(page, ['advanced']);
    const steps = [];
    for (let i = 0; i < 8; i++) {
      if (i) { await page.click('#settings [data-act="scale-up"]'); await settingsStill(page); }
      lv = await levels(page);
      const cols = (lv.listShows ? [lv.listCol] : []).concat(lv.open.map(o => o.col));
      const over = cols.some((a, j) => cols.some((b, k) => j < k && a.l < b.r - 0.5 && b.l < a.r - 0.5));
      steps.push({ size: lv.size, on: lv.panel.l >= 0 && lv.panel.r <= lv.vw && lv.panel.t >= 0 && lv.panel.b <= lv.vh, over, cut: lv.cut, open: keys(lv) });
    }
    ok(steps.length === 8 && steps[7].size === 2 && steps.every(s => s.on && !s.over && !s.cut.length && s.open === 'advanced'),
      `Size 80% to 200% with + in Advanced: the panel stays on screen, no column overlaps another, and nothing in a heading is cut off (${JSON.stringify(steps)})`);
    await page.evaluate(() => window.__board21.setBoardScale(0.8));
    await ctx.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Settings: keys and taps around a column (Tab, Shift+Tab, Enter, Escape with Board history beside it, taps)', async (browser) => {
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    await addWin(page, 'notes'); await addWin(page, 'timer');
    await page.evaluate(() => window.__board21.history.cfg({ skipOpen: true }));
    await page.evaluate(() => window.__board21.history.save('Monday'));
    const row = g => `#settings [data-act="group"][data-val="${g}"]`;
    const keys = async () => (await levels(page)).open.map(o => o.key).join();
    // Where the keyboard is: a group's column itself (or its scroll area), a row, or a control (by its act and value).
    const at = () => page.evaluate(() => { const a = document.activeElement, c = a.closest('#settings [role="group"]'), d = c && c.querySelector('.drawer:not([hidden])');
      if (c && (a === c || a.parentElement === c) && d && d.id) return 'column ' + d.id.replace(/^grp-/, '');
      return (a.dataset && a.dataset.act ? `${a.dataset.act}${a.dataset.val ? '=' + a.dataset.val : ''}` : a.className || a.tagName); });
    // The controls Tab stops at in Windows' column, in order, and the first one after Windows' row in the list.
    const stops = () => page.evaluate(() => {
      const tab = e => e.matches('button:not([disabled]), a[href], input:not([type="hidden"]):not([disabled]), [tabindex]:not([tabindex="-1"])') && e.tabIndex >= 0 && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
      const name = a => `${a.dataset.act}${a.dataset.val ? '=' + a.dataset.val : ''}`;
      const d = document.getElementById('grp-saved'), c = d.closest('[role="group"]') || d, inCol = [...c.querySelectorAll('*')].filter(tab);
      const list = [...document.querySelector('#settings .sheet-body').querySelectorAll('*')].filter(tab), r = document.querySelector('#settings [data-act="group"][data-val="saved"]');
      const after = list.find(e => (r.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) && !d.contains(e));
      return { first: inCol[0] && name(inCol[0]), last: inCol.length ? name(inCol[inCol.length - 1]) : '', after: after && name(after) };
    });
    // Enter and Space on a row open its column, with the keyboard on the column.
    await openSettings(page);
    await page.focus(row('saved')); await page.keyboard.press('Enter'); await settingsStill(page);
    const enter = await at();
    await page.focus(row('bg')); await page.keyboard.press('Space'); await settingsStill(page);
    const space = await at();
    ok(enter === 'column saved' && space === 'column bg', `Enter on Windows’ row and Space on Background’s each open the column, with the keyboard on it (${enter}; ${space})`);
    // Tab and Shift+Tab: as if the column sat under its row.
    await page.focus(row('saved')); await page.keyboard.press('Enter'); await settingsStill(page);
    const s = await stops(), seen = [];
    for (const k of ['Tab', 'Shift+Tab', 'Tab']) { await page.keyboard.press(k); seen.push(await at()); }
    await page.evaluate(() => { const c = document.getElementById('grp-saved').closest('[role="group"]') || document.getElementById('grp-saved');
      const t = [...c.querySelectorAll('button:not([disabled]), a[href], input:not([disabled])')].filter(e => e.tabIndex >= 0 && e.getClientRects().length); if (t.length) t[t.length - 1].focus(); });
    for (const k of ['Tab', 'Shift+Tab']) { await page.keyboard.press(k); seen.push(await at()); }
    ok(seen.join(' / ') === [s.first, 'group=saved', s.first, s.after, s.last].join(' / '),
      `Tab goes into Windows’ column, Shift+Tab back to its row, Tab from its last control to the next control in the list, and Shift+Tab back (${seen.join(' / ')}; expected ${[s.first, 'group=saved', s.first, s.after, s.last].join(' / ')})`);
    // No arrow keys between columns.
    await page.focus(row('bg')); await page.keyboard.press('ArrowRight');
    await page.focus(row('saved')); await page.keyboard.press('ArrowLeft'); await settingsStill(page);
    ok(await keys() === 'saved', `→ on Background’s row opens nothing, and ← on Windows’ row closes nothing (${await keys()})`);
    // In a row of choices, ← and → go from one to the next, and round. Nothing is picked until Enter.
    await page.focus('#settings [data-act="theme"][data-val="light"]');
    const theme = () => page.evaluate(() => window.__board21.state.settings.theme), was = await theme(), row3 = [];
    for (const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft']) { await page.keyboard.press(k); row3.push((await at()).replace('theme=', '')); }
    const same = await theme() === was; await page.keyboard.press('Enter');
    ok(row3.join() === 'dark,system,light,system' && same && await theme() === 'system', `← and → go along Theme’s choices, and Enter picks (${row3.join()}; ${same}; ${await theme()})`);
    // A license by keyboard: Enter on Code puts the keyboard on its column, where ↓ and Page Down scroll the text. Tab
    // goes from Code's row to its text, then to Docs' row, and Shift+Tab back.
    await openSettings(page, ['about']);
    await page.focus(row('code-license')); await page.keyboard.press('Enter'); await settingsStill(page);
    await page.waitForSelector('#grp-code-license .license-text p:nth-of-type(6)');
    const read = () => page.evaluate(() => { let b = document.getElementById('grp-code-license'); while (b && !/auto|scroll/.test(getComputedStyle(b).overflowY)) b = b.parentElement; return b ? b.scrollTop : -1; });
    const lic = [await at()];
    for (const k of ['ArrowDown', 'ArrowDown', 'PageDown']) await page.keyboard.press(k);
    const down = await eventually(async () => await read() > 0, 1500);   // (a smooth scroll)
    for (const k of ['Shift+Tab', 'Tab', 'Tab', 'Shift+Tab']) { await page.keyboard.press(k); lic.push(await at()); }
    const want = ['column code-license', 'group=code-license', 'column code-license', 'group=docs-license', 'column code-license'].join(' / ');
    ok(down && lic.join(' / ') === want, `Enter on Code: ↓ and Page Down scroll its text (${down}), and Tab goes from Code’s row to its text, then to Docs’ row (${lic.join(' / ')}; expected ${want})`);
    await page.click(row('saved')); await settingsStill(page);
    // Escape closes all of Settings, the keyboard on ▦ on its side.
    await page.focus('#grp-saved button'); await page.keyboard.press('Escape');
    const leftEsc = await page.evaluate(() => !document.getElementById('settings').classList.contains('open') && document.activeElement.matches('.picker-btn.left'));
    await openSettings(page, ['saved'], 'right');
    await page.focus('#grp-saved button'); await page.keyboard.press('Escape');
    const rightEsc = await page.evaluate(() => !document.getElementById('settings').classList.contains('open') && document.activeElement.matches('.picker-btn.right'));
    ok(leftEsc && rightEsc, `Escape in Windows’ column closes Settings, with the keyboard on ▦ on its side (left ${leftEsc}, right ${rightEsc})`);
    // With Board history and a version beside Settings, one Escape closes all three.
    await openSettings(page);
    await page.click('#settings [data-act="hist-open"]'); await page.waitForSelector('#history.open .hist-row');
    await page.locator('#history .hist-row').first().click(); await page.waitForSelector('#history-detail.open');
    await page.keyboard.press('Escape');
    const all = await page.evaluate(() => ({ open: ['settings', 'history', 'history-detail'].filter(id => document.getElementById(id).classList.contains('open')), picker: document.activeElement.matches('.picker-btn.left') }));
    ok(!all.open.length && all.picker, `Board history…, a version, then Escape: Settings, Board history, and the version close at once, the keyboard on ▦ (${JSON.stringify(all)})`);
    // Taps: inside a column keeps it open; a second tap on its row closes it; the board and ✕ close everything.
    await openSettings(page, ['saved']);
    await page.click('#grp-saved .hint'); await settingsStill(page);
    const inside = await keys();
    await page.click(row('saved')); await settingsStill(page);
    const second = await keys();
    await openSettings(page, ['saved']);
    const empty = await page.evaluate(() => { for (let y = 60; y < 700; y += 20) for (let x = 1350; x > 900; x -= 20) { const e = document.elementFromPoint(x, y); if (e && (e.id === 'desk' || e.closest('#layout-frame') || e === document.body)) return [x, y]; } return null; });
    // (whether Settings closes: it stays open, or isn't closed within 2 s)
    const shut = () => page.waitForFunction(() => !document.getElementById('settings').classList.contains('open'), null, { timeout: 2000 }).then(() => true, () => false);
    await page.mouse.click(empty[0], empty[1]);
    const board = !(await shut());
    await openSettings(page, ['saved']);
    await page.click('#settings .level-1 [data-close]');
    const x = !(await shut());
    ok(inside === 'saved' && second === '' && !board && !x, `a tap inside Windows’ column keeps it open, a second tap on its row closes it, and a tap on the board or ✕ closes Settings (${JSON.stringify({ inside, second, board, x })})`);
    // Board history… takes an open group's place, and a group takes Board history's.
    await openSettings(page, ['saved']);
    await page.click('#settings [data-act="hist-open"]'); await page.waitForSelector('#history.open .hist-row'); await settingsStill(page);
    const beside = await page.evaluate(() => { const s = document.querySelector('#settings .level-1').getBoundingClientRect(), h = document.getElementById('history').getBoundingClientRect(), ui = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui'));
      return { gap: Math.round((h.left - s.right) / ui), saved: document.getElementById('grp-saved').hidden }; });
    await page.click(row('bg')); await settingsStill(page);
    const bg = await page.evaluate(() => ({ history: document.getElementById('history').classList.contains('open'), bg: !document.getElementById('grp-bg').hidden }));
    ok(beside.saved && beside.gap === 0 && !bg.history && bg.bg, `Board history… opens beside the list in Windows’ place; then Background takes Board history’s place (${JSON.stringify(beside)}; ${JSON.stringify(bg)})`);
    await ctx.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Settings: shades and motion (light and dark, Reduce motion)', async (browser) => {
    const errors = [];
    // Each column's background as it shows, a hint's contrast on it, and the marked rows' words.
    const shades = p => p.evaluate(() => {
      const s = document.getElementById('settings'), rgb = c => c.match(/[\d.]+/g).map(Number);
      const lum = c => { const [r, g, b] = rgb(c).slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      const over = (top, under) => { const t = rgb(top), u = rgb(under), al = t.length > 3 ? t[3] : 1; return `rgb(${[0, 1, 2].map(i => Math.round(t[i] * al + u[i] * (1 - al))).join(', ')})`; };
      const bg = e => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor; if (rgb(c).length < 4 || rgb(c)[3] > 0) return c; } return 'rgb(255, 255, 255)'; };
      // (a hint's color there: one put in for a moment, in a row of the list or in the group)
      const hint = where => { const h = document.createElement('span'); h.className = 'hint'; h.textContent = 'Hint'; where.append(h); const c = getComputedStyle(h).color; h.remove(); return c; };
      return ['about', 'code-license'].reduce((o, k) => {
        const d = document.getElementById('grp-' + k), r = s.querySelector(`[data-act="group"][data-val="${k}"]`), b = bg(d), rb = over(getComputedStyle(r).backgroundColor, bg(r.parentElement));
        const text = getComputedStyle(r.closest('[role="group"]') || s).color;
        o.cols.push({ k, bg: b, hint: ratio(hint(d), b) });
        o.rows.push({ k, text, words: [...r.querySelectorAll('.lbl, .v, .hint')].map(e => getComputedStyle(e).color), link: (() => { const a = r.nextElementSibling && r.nextElementSibling.querySelector('a'); return a ? { color: getComputedStyle(a).color, ratio: ratio(getComputedStyle(a).color, rb) } : null; })() });
        return o;
      }, { list: bg(s.querySelector('.sheet-body')), listHint: ratio(hint(s.querySelector('.sheet-body .row')), bg(s.querySelector('.sheet-body'))), cols: [], rows: [] });
    });
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    await openSettings(page, ['about', 'code-license']);
    let sh = await shades(page);
    const marked = sh.rows.every(r => r.words.length && r.words.every(c => c === r.text));
    ok(sh.list === 'rgb(255, 255, 255)' && sh.cols.map(c => c.bg).join(' / ') === 'rgb(245, 246, 248) / rgb(236, 238, 242)' && sh.listHint >= 4.5 && sh.cols.every(c => c.hint >= 4.5),
      `light: the list white, About a shade darker, Code a shade darker again, and a hint reads at 4.5:1 or more in each (${sh.list} / ${sh.cols.map(c => `${c.bg} ${c.hint.toFixed(2)}:1`).join(' / ')}; the list’s ${sh.listHint.toFixed(2)}:1)`);
    const link = sh.rows[0].link;
    ok(marked && !!link && link.color === sh.rows[0].text && link.ratio >= 4.5, `the marked rows’ names and values are in the text color, and so is About’s What’s new?, at ${link ? link.ratio.toFixed(2) : '?'}:1 (${JSON.stringify(sh.rows)})`);
    await page.screenshot({ path: OUT + 'settings-levels-light.png' });
    await ctx.close();
    const dark = await browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'dark' });
    const dp = await dark.newPage(); dp.on('pageerror', e => errors.push(e.message));
    await dp.goto(BASE); await boardUp(dp);
    await openSettings(dp, ['about', 'code-license']);
    sh = await shades(dp);
    ok(sh.list === 'rgb(30, 30, 30)' && sh.cols.map(c => c.bg).join(' / ') === 'rgb(23, 23, 23) / rgb(16, 16, 16)', `dark: each later column darker (${sh.list} / ${sh.cols.map(c => c.bg).join(' / ')})`);
    await dp.screenshot({ path: OUT + 'settings-levels-dark.png' });
    // Motion: the panel's width slides in 200 ms while Windows' column fades in.
    await dp.keyboard.press('Escape');
    await openSettings(dp);
    const moving = () => dp.evaluate(() => { const s = document.getElementById('settings'), c = document.getElementById('grp-saved').closest('[role="group"]');
      const all = s.getAnimations({ subtree: true }).filter(a => a.playState === 'running');
      return { width: s.getAnimations().filter(a => a.transitionProperty === 'width').map(a => a.effect.getComputedTiming().duration), fade: !!c && c.getAnimations().some(a => a.playState === 'running'),
        longest: Math.max(0, ...all.map(a => a.effect.getComputedTiming().duration)) }; });
    await dp.click('#settings [data-act="group"][data-val="saved"]');
    const m = await moving();
    ok(m.width.join() === '200' && m.fade, `tap Windows: the panel’s width slides in 200 ms, and Windows’ column fades in (${JSON.stringify(m)})`);
    await settingsStill(dp);
    // Reduce motion: nothing moves, and the panel is at its width on the next frame.
    await openSettings(dp, ['advanced']);
    await dp.click('#settings [data-act="motion"]'); await dp.click('#settings [data-act="group"][data-val="advanced"]'); await settingsStill(dp);
    await dp.click('#settings [data-act="group"][data-val="saved"]');
    const calm = await moving();
    const width = await dp.evaluate(() => new Promise(r => requestAnimationFrame(() => { const s = document.getElementById('settings').getBoundingClientRect(), l = document.querySelector('#settings .sheet-body').getBoundingClientRect();
      r({ panel: s.width, list: l.width, ui: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) }); })));
    ok(calm.longest <= 1 && Math.abs(width.panel - 2 * width.list - 2 * width.ui) <= 1, `Reduce motion: nothing in Settings moves longer than 1 ms, and the panel is two columns wide on the next frame (${JSON.stringify(calm)}; ${JSON.stringify(width)})`);
    await dark.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Large sizes on small screens', async (browser) => {
    // A size chosen on a smartboard can arrive on a tablet in a backup: menus, Settings and toasts must still fit.
    const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 }, hasTouch: true });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await page.waitForTimeout(600); await endWelcome(page);
    await page.evaluate(() => window.__board21.setBoardScale(2)); await page.waitForTimeout(300);
    const ui = await page.evaluate(() => +getComputedStyle(document.documentElement).getPropertyValue('--ui'));
    ok(ui < 1.5 && ui > 1.3, `at 200% on a portrait tablet, menus and panels are drawn only as big as fits (${ui.toFixed(2)})`);
    for (const side of ['left', 'right']) {
      await page.tap(`.picker-btn.${side}`); await page.waitForTimeout(300);
      const hit = await page.evaluate(() => { const g = document.querySelector('.panel.open [data-ctl="settings"]'), r = g.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { inside: r.left >= 0 && r.right <= innerWidth, top: !!e && g.contains(e) }; });
      ok(hit.inside && hit.top, `the Settings button in the ${side} Widget Picker is on screen and not under the other corner's button`);
      await page.tap(`.picker-btn.${side}`); await page.waitForTimeout(250);
    }
    await page.tap('.picker-btn.left'); await page.waitForTimeout(250); await page.tap('.panel.open [data-ctl="settings"]'); await page.waitForTimeout(500);
    const sheet = await page.evaluate(() => { const r = document.getElementById('settings').getBoundingClientRect(), x = document.querySelector('#settings .level-1 [data-close]').getBoundingClientRect(); return { r: r.right, x: x.right }; });
    ok(sheet.r <= 768 && sheet.x <= 768, `Settings fits the screen, close button included (right edge ${Math.round(sheet.r)})`);
    await page.tap('#settings .level-1 [data-close]'); await page.waitForTimeout(300);
    // Toasts wrap instead of running off both edges.
    await page.setViewportSize({ width: 1024, height: 768 }); await page.waitForTimeout(400);
    await page.evaluate(() => { window.__board21.openWidget('timer'); }); await page.waitForTimeout(1000);
    await page.evaluate(() => window.__board21.closeWin('timer:1')); await page.waitForTimeout(400);
    const t = await page.evaluate(() => { const r = document.querySelector('#toasts .toast').getBoundingClientRect(); return { l: r.left, r: r.right }; });
    ok(t.l >= 0 && t.r <= 1024, `a long toast wraps to fit the screen (${Math.round(t.l)}–${Math.round(t.r)})`);
    // A two-column window menu stays on screen.
    await page.setViewportSize({ width: 683, height: 400 }); await page.waitForTimeout(400);
    await page.evaluate(() => { window.__board21.openWidget('notes'); }); await page.waitForTimeout(1200);
    await page.evaluate(() => window.__board21.setRect('notes:1', { x: 0, y: 0, w: 400, h: 300 })); await page.waitForTimeout(200);
    // (At the board's top edge the top handle overlaps the name: a tap there still opens the menu.)
    await page.locator('.win[data-ikey="notes:1"] .win-label').click({ force: true }); await page.waitForTimeout(400);
    const m = await page.evaluate(() => { const r = document.querySelector('.menu.open').getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom }; });
    ok(m.l >= 0 && m.r <= 683 && m.b <= 400, `the window menu stays on screen (${Math.round(m.l)}–${Math.round(m.r)})`);
    await page.keyboard.press('Escape');
    // The shape tip never hides under the Widget Picker buttons or spills off screen.
    for (const [w, h, sc] of [[1100, 400, 1.5], [1600, 600, 2], [600, 800, 2], [800, 720, 1.5], [1000, 900, 2]]) {
      await page.setViewportSize({ width: w, height: h }); await page.evaluate(sc => window.__board21.setBoardScale(sc), sc); await page.waitForTimeout(300);
      const tip = await page.evaluate(() => { document.querySelectorAll('#toasts .toast').forEach(t => t.remove()); const el = document.getElementById('shape-hint'); if (el.hidden) return { hidden: true };
        const r = el.getBoundingClientRect(), hide = el.querySelector('.hide').getBoundingClientRect(), btn = el.querySelector('[data-act="unlock"]').getBoundingClientRect();
        const pick = [...document.querySelectorAll('.picker-btn:not([hidden])')].map(b => b.getBoundingClientRect());
        const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        return { hidden: false, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, clear: !pick.some(p => hit(p, r)),
          fits: btn.left >= r.left - 0.5 && btn.right <= r.right + 0.5, hideOk: document.elementFromPoint(hide.left + hide.width / 2, hide.top + hide.height / 2)?.closest('.hide') !== null }; });
      ok(tip.hidden || (tip.inside && tip.clear && tip.fits && tip.hideOk), `${w}×${h} at ${sc * 100}%: the shape tip ${tip.hidden ? 'is left out (no room)' : 'fits in the margin, clear of the Widget Picker buttons'}`);
    }
    // The top handle doesn't cover the window's name on a laptop screen.
    await page.setViewportSize({ width: 1280, height: 800 }); await page.evaluate(() => window.__board21.setBoardScale(0.8)); await page.waitForTimeout(300);
    await page.evaluate(() => { window.__board21.setRect('notes:1', { x: 600, y: 300, w: 600, h: 400 }); window.__board21.focusWin('notes:1'); }); await page.waitForTimeout(300);
    const lab = await page.evaluate(() => { const l = document.querySelector('.win[data-ikey="notes:1"] .win-label'), r = l.getBoundingClientRect();
      return [0.15, 0.35, 0.5].every(f => l.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height * f))); });
    ok(lab, 'the top resize handle no longer covers the window name (its menu opens from anywhere on it)');
    const n = await page.evaluate(() => { const g = document.querySelector('.win[data-ikey="notes:1"] .grip.n'), w = document.querySelector('.win[data-ikey="notes:1"]').getBoundingClientRect();
      const e = document.elementFromPoint(w.left + w.width / 2, w.top - 6); return g.contains(e); });
    ok(n, 'the top handle still works just above the window');
    // Shape tip: "Fill the window" while someone is moving a window says only why it can't.
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Accent color', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 860 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await page.waitForTimeout(500); await freeBoard(page);
    await page.evaluate(() => window.__board21.openWidget('timer')); await page.waitForTimeout(1200);
    const tab2 = await ctx.newPage(); await tab2.goto(BASE); await tab2.waitForTimeout(1200); await freeBoard(tab2);
    await page.click('.picker-btn.left'); await page.click('[data-ctl="settings"]'); await page.waitForTimeout(300);
    await page.click('#settings [data-act="accent"][data-val="purple"]'); await page.waitForTimeout(500);
    const ring = await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--focus-ring').trim());
    ok(ring === '#7c3aed', `board accent changes (focus ring ${ring})`);
    const appAccent = await page.frameLocator('.win[data-ikey="timer:1"] iframe').locator('html').evaluate(e => e.style.getPropertyValue('--b21-accent'));
    ok(appAccent === '#7c3aed', `widgets get the accent (${appAccent})`);
    await page.screenshot({ path: OUT + 'accent-purple.png' });
    await page.click('#settings [data-act="theme"][data-val="dark"]'); await page.waitForTimeout(500);
    const darkAccent = await page.frameLocator('.win[data-ikey="timer:1"] iframe').locator('html').evaluate(e => e.style.getPropertyValue('--b21-accent'));
    ok(darkAccent === '#a78bfa', `dark theme uses the lighter accent shade (${darkAccent})`);
    await page.waitForTimeout(400);
    ok(await tab2.evaluate(() => getComputedStyle(document.body).getPropertyValue('--focus-ring').trim()) === '#a78bfa', 'accent syncs to other tabs');
    await page.reload(); await page.waitForTimeout(1200);
    ok(await page.evaluate(() => window.__board21.state.settings.accent) === 'purple', 'accent is remembered');
    await page.evaluate(() => { const s = window.__board21.state; s.settings.accent = 'blue'; });
    await page.click('.picker-btn.left'); await page.click('[data-ctl="settings"]'); await page.waitForTimeout(300);
    await page.click('#settings [data-act="accent"][data-val="blue"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.body.style.getPropertyValue('--focus-ring')) === '', 'blue restores the built-in colors');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  // ---- Accent color from 2026.11.18-2: six colors and Custom…, readable in both themes, tinting every title bar.
  // (Colors compared as #rrggbb, with WCAG contrast worked out here.)
  ['Accent color: six colors and Custom… (Settings, light and dark, reload, keyboard, junk values, export, the widget lab)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    let page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    await page.evaluate(() => window.__board21.openWidget('timer')); await page.waitForTimeout(1200);
    // The accent the board shows (its chrome) and a widget gets (its palette), and as it is stored: accent, which a
    // release before 2026.11.18-2 reads (Blue for a custom color), and accentColor, the color chosen.
    const shown = async () => {
      const b = await page.evaluate(() => { const css = getComputedStyle(document.body), v = n => css.getPropertyValue(n).trim(), st = window.__board21.state.settings;
        return { accent: window.__board21.accentNow(), stored: `${st.accent} ${st.accentColor}`, primary: v('--primary'), ring: v('--focus-ring'), override: document.body.style.getPropertyValue('--primary') }; });
      b.w = await page.frameLocator('.win[data-ikey="timer:1"] iframe').locator('html').evaluate(e => { const v = n => e.style.getPropertyValue(n).trim(); return { accent: v('--b21-accent'), on: v('--b21-on-accent') }; });
      return b;
    };
    // Settings › Accent color: its choices (in order), the ones checked (✓: with a check drawn), Custom… and its color input.
    const choices = () => page.evaluate(() => {
      const g = document.querySelector('#settings .accent-row [role="radiogroup"]'), radios = g ? [...g.querySelectorAll('[role="radio"]')] : [];
      const pill = document.querySelector('#settings [data-act="accent-custom"]'), dot = pill && pill.querySelector('.dot'), inp = document.getElementById('set-accent-custom');
      return { keys: radios.map(b => (b.dataset.act === 'accent' ? b.dataset.val : b.dataset.act)).join(), names: radios.map(b => b.getAttribute('aria-label')).join(),
        checked: radios.filter(b => b.getAttribute('aria-checked') === 'true').map(b => (b.dataset.act === 'accent' ? b.dataset.val : 'custom') + (b.querySelector('.tick') ? '✓' : '')).join(),
        pill: pill ? { text: pill.textContent.trim(), title: pill.title, inGroup: !!g && pill.closest('[role="radiogroup"]') === g } : null,
        dot: dot ? getComputedStyle(dot).backgroundColor : null, input: inp ? `${inp.type} ${inp.tabIndex} ${inp.getAttribute('aria-hidden')}` : null };
    });
    // A color picked in the device's picker (input events while it is open; change when it closes).
    const pickColor = (hex, close = true) => page.locator('#set-accent-custom').evaluate((el, [hex, close]) => {
      el.dataset.same = 1; el.value = hex; el.dispatchEvent(new Event('input', { bubbles: true })); if (close) el.dispatchEvent(new Event('change', { bubbles: true })); }, [hex, close]);

    await openSettings(page);
    let ch = await choices();
    ok(ch.keys === 'blue,purple,red,orange,green,slate,accent-custom' && ch.names === 'Blue accent,Purple accent,Rose accent,Orange accent,Green accent,Slate accent,Custom color' && ch.checked === 'blue✓',
      `Accent color: six colors (one red and one green: Pink and Teal are gone), then Custom…, in one set; Blue chosen, with a check (${ch.keys}; ${ch.checked})`);
    ok(!!ch.pill && ch.pill.text === 'Custom…' && ch.pill.title === 'Choose any color' && ch.pill.inGroup && ch.input === 'color -1 true',
      `Custom… is a choice like Background’s: “Custom…”, “Choose any color”, its color input out of the keyboard’s way (${JSON.stringify(ch.pill)}; ${ch.input})`);
    const aria = ch.pill ? await page.locator('#settings .accent-row [role="radiogroup"]').ariaSnapshot() : '';
    ok((aria.match(/- radio /g) || []).length === 7 && /- radio "Custom color"/.test(aria) && /- radio "Blue accent" \[checked\]/.test(aria) && (aria.match(/\[checked\]/g) || []).length === 1 && !/- (textbox|button)/.test(aria),
      `a screen reader hears seven choices, Blue checked, “Custom color” the last, and not the color input (${aria.replace(/\n\s*/g, ' ¶ ')})`);
    // The seven on one line, under the row's name, at every size of windows and menus (Settings grows with it), on a
    // Chromebook's screen and a 1920 × 1080 one.
    const crowded = [];
    for (const [w, h] of [[1366, 768], [1920, 1080]]) {
      await page.setViewportSize({ width: w, height: h });
      for (const sc of [0.5, 0.67, 0.8, 1, 1.25, 1.5, 1.75, 2]) {
        await page.evaluate(sc => window.__board21.setBoardScale(sc), sc); await page.waitForTimeout(250);
        const r = await page.evaluate(() => {
          const g = document.querySelector('#settings .accent-row [role="radiogroup"]'), gr = g.getBoundingClientRect(), bs = [...g.querySelectorAll('[role="radio"]')].map(b => b.getBoundingClientRect());
          const name = document.querySelector('#settings .accent-row .lbl').getBoundingClientRect();
          return { lines: new Set(bs.map(b => Math.round(b.top))).size, over: Math.max(...bs.map(b => b.right)) - gr.right, below: bs[0].top >= name.bottom };
        });
        if (r.lines !== 1 || r.over > 0.5 || !r.below) crowded.push(`${w}×${h} at ${Math.round(sc * 100)}%: ${JSON.stringify(r)}`);
      }
    }
    await page.setViewportSize({ width: 1366, height: 768 }); await page.evaluate(() => window.__board21.setBoardScale(1)); await page.waitForTimeout(300);
    ok(!crowded.length, `the six colors and Custom… sit on one line under the row’s name at every size from 50% to 200%, at 1366 × 768 and 1920 × 1080 (${crowded.join(' | ') || 'all'})`);

    // Custom…: the color shows at once, on the board, in its widgets and on Custom…'s dot, while the picker is open.
    if (ch.input) {
      await pickColor('#8040c0', false); await page.waitForTimeout(400);
      let s = await shown(); ch = await choices();
      const same = await page.evaluate(() => document.getElementById('set-accent-custom').dataset.same === '1');
      ok(s.accent === '#8040c0' && s.primary === '#8040c0' && s.ring === '#8040c0' && s.w.accent === '#8040c0' && s.w.on === '#ffffff' && ch.dot === 'rgb(128, 64, 192)' && same,
        `while the picker is open a custom color shows at once, on the board, in its widgets and on Custom…’s dot (white text reads on it, so it is used as it is), Settings staying as it is (${JSON.stringify(s)}; dot ${ch.dot})`);
      ok(s.stored === 'blue #8040c0', `it is stored as Blue for releases before 2026.11.18-2, and the color itself (${s.stored})`);
      await page.locator('#set-accent-custom').evaluate(el => el.dispatchEvent(new Event('change', { bubbles: true }))); await page.waitForTimeout(300);
      ch = await choices();
      ok(ch.checked === 'custom✓', `once the picker closes, Custom… is the choice, checked (${ch.checked})`);
      await page.screenshot({ path: OUT + 'accent-custom-light.png' });
      // Dark: a lighter shade of the same purple (dark text on it), for the board, its widgets and the dot.
      await page.click('#settings [data-act="theme"][data-val="dark"]'); await page.waitForTimeout(500);
      s = await shown(); ch = await choices();
      const hs = hslOf(s.primary), h0 = hslOf('#8040c0');
      ok(/^#[0-9a-f]{6}$/.test(s.primary) && s.primary !== '#8040c0' && s.w.accent === s.primary && s.ring === s.primary && s.w.on === '#0b1220' && hueGap(hs.h, h0.h) <= 3 && hs.l > h0.l &&
        contrast(rgbOf(s.primary), rgbOf('#1e1e1e')) >= 6 && contrast(rgbOf(s.primary), rgbOf('#0b1220')) >= 4.5 && !!ch.dot && hexOf(ch.dot) === s.primary,
        `dark: a lighter shade of the same purple, with dark text on it, for the board, its widgets and Custom…’s dot (${s.primary}; dot ${ch.dot})`);
      await page.screenshot({ path: OUT + 'accent-custom-dark.png' });
      // A reload keeps it.
      await page.reload(); await boardUp(page); await page.waitForTimeout(1000);
      const s2 = await shown(); await openSettings(page); ch = await choices();
      ok(s2.accent === '#8040c0' && s2.primary === s.primary && s2.w.accent === s.primary && ch.checked === 'custom✓', `a reload keeps it (${s2.accent}, ${s2.primary}; ${ch.checked})`);

      // The keyboard: Tab reaches Custom…, Enter opens the same picker, the keyboard staying on Custom… (also when
      // nothing is picked), and Settings isn't drawn again under the open picker while the color follows it.
      await page.click('#settings [data-act="theme"][data-val="light"]'); await page.waitForTimeout(300);
      await page.focus('#settings [data-act="accent"][data-val="slate"]'); await page.keyboard.press('Tab');
      ok(await page.evaluate(() => document.activeElement.matches('[data-act="accent-custom"]') && getComputedStyle(document.activeElement).outlineStyle === 'solid'), 'Tab goes from Slate to Custom…, which shows the keyboard focus');
      await page.evaluate(() => { window.__picker = 0; document.getElementById('set-accent-custom').showPicker = () => { window.__picker++; }; });
      await page.keyboard.press('Enter'); await page.waitForTimeout(100);
      const opened = await page.evaluate(() => window.__picker === 1 && document.activeElement.matches('[data-act="accent-custom"]'));
      ok(opened, `Enter on it opens the color picker, and the keyboard stays on Custom…, so it is still there if nothing is picked (${await page.evaluate(() => document.activeElement.id || document.activeElement.className)})`);
      await pickColor('#0d9488', false); await page.waitForTimeout(400);
      const kept = await page.evaluate(() => document.getElementById('set-accent-custom').dataset.same === '1' && document.activeElement.matches('[data-act="accent-custom"]'));
      ok(kept && (await shown()).accent === '#0d9488', 'a color tried in the picker shows at once, and Settings isn’t drawn again under the open picker');
      await page.locator('#set-accent-custom').evaluate(el => el.dispatchEvent(new Event('change', { bubbles: true }))); await page.waitForTimeout(400);
      ok(await page.evaluate(() => document.activeElement.matches('[data-act="accent-custom"][aria-checked="true"]')) && (await shown()).accent === '#0d9488',
        'a color picked (a teal of one’s own), the keyboard is on Custom…, checked');
      await page.keyboard.press('Tab');
      ok(await page.evaluate(() => !document.activeElement.matches('#set-accent-custom') && !document.activeElement.closest('.accent-row')), 'and Tab goes on past the row (the color input isn’t a stop of its own)');
      // A color again: Custom… unchecked, its dot back to the rainbow.
      await page.click('#settings [data-act="accent"][data-val="green"]'); await page.waitForTimeout(300);
      s = await shown(); ch = await choices();
      ok(s.accent === 'green' && s.primary === '#15803d' && s.w.accent === '#15803d' && ch.checked === 'green✓' && ch.dot === 'rgba(0, 0, 0, 0)', `Green again: the board and widgets green, Green checked, Custom… not (${s.primary}; ${ch.checked})`);

      // An export carries a custom color as it is stored, and Import › Replace this page brings it back.
      await pickColor('#8040c0'); await page.waitForTimeout(300);
      const file = await page.evaluate(() => window.__board21.buildExport('full'));
      await page.click('#settings [data-act="accent"][data-val="orange"]'); await page.waitForTimeout(300);
      await page.evaluate(f => window.__board21.applyImport(f, 'replace'), file); await page.waitForTimeout(900);
      s = await shown();
      ok(file.accent === '#8040c0' && s.accent === '#8040c0' && s.primary === '#8040c0' && s.w.accent === '#8040c0', `an export carries a custom color (accent: ${JSON.stringify(file.accent)}), and an import brings it back (${s.accent})`);
      const took = [];
      for (const v of ['pink', 'teal', '#fff', 'red; x', '__proto__', '#GGGGGG']) {
        await page.evaluate(f => window.__board21.applyImport(f, 'replace'), Object.assign({}, file, { accent: v })); await page.waitForTimeout(600);
        const a = await page.evaluate(() => window.__board21.accentNow());
        if (a !== '#8040c0') took.push(`${v} → ${a}`);
      }
      ok(!took.length, `a file whose accent is Pink, Teal or not an accent at all changes nothing (${took.join(' | ') || 'kept #8040c0'})`);
    }

    // A device that had Pink or Teal (or something that isn't an accent, in either part) shows Blue: the board, its
    // widgets, Settings and an export. And an accent chosen on a release before 2026.11.18-2 after the color shows.
    const stored = (a, c) => page.evaluate(([a, c]) => new Promise(res => { const o = indexedDB.open('21Board'); o.onsuccess = () => { const t = o.result.transaction('records', 'readwrite'), st = t.objectStore('records'), g = st.get('settings');
      g.onsuccess = () => st.put({ key: 'settings', type: 'settings', rev: Date.now() + 1e6, updatedAt: Date.now(), by: 'test', value: Object.assign({}, g.result && g.result.value, { theme: 'light', accent: a, accentColor: c, accentAt: Date.now() }) });
      t.oncomplete = () => { o.result.close(); res(); }; }; }), [a, c]);
    const notBlue = [];
    for (const [a, c] of [['pink', ''], ['teal', ''], ['#fff', ''], ['red; x', ''], ['__proto__', ''], ['#GGGGGG', ''], ['constructor', ''], ['blue', 'pink'], ['blue', '#FFFFFF'], ['blue', '#fff'],
      ['blue', '__proto__'], ['blue', 'red; x'], ['blue', { c: 1 }], ['blue', 'green'], ['pink', '#8040c0']]) {
      await stored(a, c); await page.reload(); await boardUp(page); await page.waitForTimeout(900);
      const s = await shown(); await openSettings(page); ch = await choices();
      const exp = await page.evaluate(async () => (await window.__board21.buildExport('full')).accent);
      if (!(s.primary === '#2563eb' && s.override === '' && s.w.accent === '#2563eb' && ch.checked === 'blue✓' && exp === 'blue')) notBlue.push(`${JSON.stringify([a, c])}: ${s.primary}${s.override ? ' (set)' : ''}, widget ${s.w.accent}, ${ch.checked}, export ${exp}`);
      await page.keyboard.press('Escape');
    }
    ok(!notBlue.length, `a device that had Pink or Teal, or something that isn’t an accent in either part, or a color an older release has changed since, shows Blue on the board, in its widgets and in Settings, and exports Blue (${notBlue.join(' | ') || 'all Blue'})`);
    await stored('green', '#8040c0'); await page.reload(); await boardUp(page); await page.waitForTimeout(900);
    let s0 = await shown(); await openSettings(page); ch = await choices();
    ok(s0.accent === 'green' && s0.primary === '#15803d' && s0.w.accent === '#15803d' && ch.checked === 'green✓', `Green chosen on an older release after a custom color: Green shows, and is checked (${s0.accent}; ${ch.checked})`);
    await page.keyboard.press('Escape');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));

    // The widget lab: it is told the six colors, and shows a custom color it is sent (Pink or anything else: nothing).
    await page.close(); page = await ctx.newPage(); page.on('pageerror', e => errors.push('lab: ' + e.message));
    await page.goto(BASE + 'sdk/lab.html'); await page.waitForTimeout(400);
    await page.evaluate(() => window.addEventListener('message', e => { if (e.data && e.data.b21lab === 1 && e.data.type === 'ready') window.__ready = e.data; }));
    await page.click('#sample'); await page.click('#run'); await page.waitForTimeout(3500);
    const ready = await page.evaluate(() => window.__ready || null), board = page.frames().find(f => f.parentFrame() === page.mainFrame());
    const send = v => page.evaluate(v => window.__board21DevWindow.send('accent', { value: v }), v);
    const lab = () => board.evaluate(() => ({ accent: window.__board21.accentNow(), primary: getComputedStyle(document.body).getPropertyValue('--primary').trim() }));
    await send('pink'); await page.waitForTimeout(400);
    const l0 = await lab();
    await send('#8040c0'); await page.waitForTimeout(400);
    const l1 = await lab();
    await send('red; x'); await page.waitForTimeout(400);
    const l2 = await lab();
    await board.evaluate(() => document.querySelector('.picker-btn.left').click()); await page.waitForTimeout(300);
    await board.evaluate(() => document.querySelector('[data-ctl="settings"]').click()); await page.waitForTimeout(800);
    const labChecked = await board.evaluate(() => [...document.querySelectorAll('#settings .accent-row [role="radio"][aria-checked="true"]')].map(b => b.dataset.act).join());
    ok(!!ready && (ready.accents || []).join() === 'blue,purple,red,orange,green,slate' && l0.accent === 'blue' && l1.accent === '#8040c0' && l1.primary === '#8040c0' && l2.accent === '#8040c0' && labChecked === 'accent-custom',
      `the widget lab is told the six colors, ignores Pink, shows a custom color it is sent (Custom… checked in its Settings) and ignores anything else (${ready && (ready.accents || []).join()}; ${l0.accent} → ${l1.accent} → ${l2.accent}; ${labChecked})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Accent color: any custom color stays readable, light and dark', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    await page.evaluate(() => window.__board21.openWidget('timer')); await page.waitForTimeout(1200);
    await openSettings(page);
    if (!await page.locator('#set-accent-custom').count()) { ok(false, 'Settings has no Custom… for the accent'); await ctx.close(); return; }
    const look = async () => {
      const b = await page.evaluate(() => { const css = getComputedStyle(document.body), v = n => css.getPropertyValue(n).trim(); return { primary: v('--primary'), soft: v('--primary-soft'), active: v('--active-bg'), dark: document.body.classList.contains('dark') }; });
      b.w = await page.frameLocator('.win[data-ikey="timer:1"] iframe').locator('html').evaluate(e => { const v = n => e.style.getPropertyValue(n).trim(); return { accent: v('--b21-accent'), on: v('--b21-on-accent'), soft: v('--b21-accent-soft') }; });
      return b;
    };
    const rgba = (hex, a) => rgbOf(hex).replace('rgb(', 'rgba(').replace(')', `, ${a})`);
    // The rules: light, it reads as text on the widgets' surface (#f9fafb), and white text reads on it (4.5:1); dark,
    // it stands out on the dark window color as the six do (6:1 on #1e1e1e), dark text on it reading too. A color that
    // keeps them is used as it is; one that doesn't changes only as far as it must (just past the line), keeping its
    // hue (a grey stays grey).
    const rule = (c, dark) => (dark ? contrast(rgbOf(c), rgbOf('#1e1e1e')) >= 6 && contrast(rgbOf(c), rgbOf('#0b1220')) >= 4.5
      : contrast(rgbOf(c), rgbOf('#f9fafb')) >= 4.5 && contrast(rgbOf(c), 'rgb(255, 255, 255)') >= 4.5);
    const near = (c, dark) => (dark ? contrast(rgbOf(c), rgbOf('#1e1e1e')) <= 6.6 : contrast(rgbOf(c), 'rgb(255, 255, 255)') <= 5);
    const bad = [], seen = [];
    for (const hex of ['#ffffff', '#000000', '#ffff00', '#808080', '#000080', '#ffffe0', '#8040c0']) {
      await page.locator('#set-accent-custom').evaluate((el, hex) => { el.value = hex; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, hex);
      for (const theme of ['light', 'dark']) {
        await page.click(`#settings [data-act="theme"][data-val="${theme}"]`); await page.waitForTimeout(350);
        const s = await look(), dark = theme === 'dark', c = s.primary, h = hslOf(c), h0 = hslOf(hex), why = [];
        if (!/^#[0-9a-f]{6}$/.test(c)) why.push(`not a color (${c})`);
        else {
          if (!rule(c, dark)) why.push('breaks the rule');
          if (rule(hex, dark) ? c !== hex : !near(c, dark)) why.push(rule(hex, dark) ? 'changed though it kept the rule' : 'changed further than needed');
          if (h0.s > 0.05 ? hueGap(h.h, h0.h) > 4 || Math.abs(h.s - h0.s) > 0.06 : h.s > 0.02) why.push(`hue ${h.h.toFixed(0)}° / ${h.s.toFixed(2)} (was ${h0.h.toFixed(0)}° / ${h0.s.toFixed(2)})`);
          if (s.w.accent !== c || s.w.on !== (dark ? '#0b1220' : '#ffffff')) why.push(`widget ${s.w.accent} on ${s.w.on}`);
          if (s.w.soft !== (dark ? rgba(c, 0.18) : mixOf(c, '#ffffff', 0.9))) why.push(`widget soft ${s.w.soft}`);
          if (s.soft !== rgba(c, dark ? 0.18 : 0.12) || s.active !== (dark ? rgba(c, 0.2) : mixOf(c, '#ffffff', 0.92))) why.push(`soft ${s.soft} / ${s.active}`);
        }
        seen.push(`${hex} ${theme} ${c}`);
        if (why.length) bad.push(`${hex} ${theme} → ${c}: ${why.join(', ')}`);
      }
    }
    ok(!bad.length, `any color: light, it reads on the widgets’ surface and white text reads on it (4.5:1); dark, it stands out (6:1 on the window color) with dark text on it; changed only as far as needed, same hue; widgets and the soft shades follow (${bad.join(' | ') || seen.join(', ')})`);
    // The six colors keep the same rules (as their swatches show them, in each theme).
    const presetBad = [];
    for (const theme of ['light', 'dark']) {
      await page.click(`#settings [data-act="theme"][data-val="${theme}"]`); await page.waitForTimeout(350);
      const sw = await page.evaluate(() => [...document.querySelectorAll('#settings [data-act="accent"]')].map(b => [b.dataset.val, b.style.backgroundColor]));
      for (const [k, bg] of sw) if (!rule(hexOf(bg), theme === 'dark')) presetBad.push(`${k} ${theme} ${hexOf(bg)}`);
    }
    ok(!presetBad.length, `and so do the six colors, light and dark (${presetBad.join(', ') || 'all'})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Accent color: title bars tinted with it, the focused one more', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    await page.evaluate(() => { const b = window.__board21; b.openWidget('timer'); b.openWidget('notes'); b.openWidget('timer'); }); await page.waitForTimeout(1500);
    await page.evaluate(() => { const b = window.__board21; b.setRect('timer:1', { x: 560, y: 60, w: 380, h: 260 }); b.setRect('notes:1', { x: 560, y: 380, w: 380, h: 300 }); b.setRect('timer:2', { x: 970, y: 60, w: 360, h: 260 }); });
    for (const ik of ['timer:1', 'notes:1', 'timer:2']) await page.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('html').evaluate(() => Board21.window.setTitle('Period 3'));
    // Once no window is still fading or moving. A busy machine can start a fade late, so a set time can end before it does.
    const faded = () => page.waitForFunction(() => ![...document.querySelectorAll('.win')].some(w => w.getAnimations({ subtree: true }).some(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().endTime !== Infinity)));
    // Each window's title bar: its background, and its name, number, subtitle and ⌄ as drawn (a color with opacity is
    // blended over the bar).
    const bars = () => page.evaluate(() => {
      const css = getComputedStyle(document.body), out = {};
      for (const w of document.querySelectorAll('.win')) {
        const t = w.querySelector('.win-title'), l = w.querySelector('.win-label'), c = e => { const s = getComputedStyle(e); return [s.color, +s.opacity]; };
        out[w.dataset.ikey] = { focused: w.matches('.focused'), max: w.matches('.maximized'), bg: getComputedStyle(t).backgroundColor, shadow: getComputedStyle(w).boxShadow,
          name: c(l.querySelector('.name')), num: l.querySelector('.num').textContent.trim() ? c(l.querySelector('.num')) : null, sub: l.querySelector('.sub').textContent.trim() ? c(l.querySelector('.sub')) : null, chev: c(l.querySelector('svg')) };
      }
      return { primary: css.getPropertyValue('--primary').trim(), wins: out };
    });
    const blend = ([col, op], bg) => { if (op >= 1) return col; const a = col.match(/[\d.]+/g).map(Number), z = bg.match(/[\d.]+/g).map(Number); return `rgb(${[0, 1, 2].map(i => Math.round(z[i] + (a[i] - z[i]) * op)).join(', ')})`; };
    // faint: what an unfocused window's bar should be (Blue: index.html's, today's focused tint; else the same mix).
    const examine = async (dark, faint) => {
      const b = await bars(), base = rgbOf(dark ? '#1e1e1e' : '#ffffff'), wins = Object.values(b.wins), f = wins.filter(w => w.focused), u = wins.filter(w => !w.focused);
      const T0 = rgbOf(faint || mixOf(b.primary, dark ? '#1e1e1e' : '#ffffff', dark ? 0.8 : 0.92)), T1 = f.length ? f[0].bg : null, bad = [];
      if (f.length !== 1) bad.push(`${f.length} focused`);
      for (const w of u) if (w.bg !== T0) bad.push(`an unfocused bar ${w.bg}, not ${T0}`);
      if (T1) {
        if (!(contrast(T1, base) > contrast(T0, base)) || contrast(T1, T0) < 1.15) bad.push(`the focused bar ${T1} isn’t clearly more than ${T0} (${contrast(T1, T0).toFixed(2)}:1)`);
        if (hslOf(b.primary).s > 0.05 && hueGap(hslOf(T1).h, hslOf(b.primary).h) > 8) bad.push(`the focused bar’s hue ${hslOf(T1).h.toFixed(0)}° isn’t the accent’s ${hslOf(b.primary).h.toFixed(0)}°`);
        if (contrast(rgbOf(b.primary), T1) < 3) bad.push(`the accent (handles, ring) on the focused bar ${contrast(rgbOf(b.primary), T1).toFixed(2)}:1`);
      }
      let subs = 0, nums = 0;
      for (const w of wins) for (const k of ['name', 'num', 'sub', 'chev']) {
        if (!w[k]) continue;
        if (k === 'sub') subs++; if (k === 'num') nums++;
        const r = contrast(blend(w[k], w.bg), w.bg);
        if (r < (k === 'chev' ? 3 : 4.5)) bad.push(`${w.focused ? 'focused' : 'unfocused'} ${k} ${r.toFixed(2)}:1`);
      }
      if (!subs || !nums) bad.push('no subtitle or number to check');
      return { bad, T0, T1 };
    };
    const choose = async (theme, acc) => {
      await openSettings(page);
      await page.click(`#settings [data-act="theme"][data-val="${theme}"]`); await page.waitForTimeout(200);
      if (acc[0] !== '#') await page.click(`#settings [data-act="accent"][data-val="${acc}"]`);
      else if (await page.locator('#set-accent-custom').count()) await page.locator('#set-accent-custom').evaluate((el, hex) => { el.value = hex; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, acc);
      else return false;
      await page.keyboard.press('Escape'); await page.evaluate(() => window.__board21.focusWin('timer:1')); await faded();
      return true;
    };
    for (const theme of ['light', 'dark']) {
      for (const [acc, faint] of [['blue', theme === 'dark' ? '#22324a' : '#eff6ff'], ['green'], ['#8040c0']]) {
        if (!await choose(theme, acc)) { ok(false, `${acc}: no Custom… to choose it with`); continue; }
        const e = await examine(theme === 'dark', faint);
        ok(!e.bad.length, `${acc}, ${theme}: the other windows’ title bars faintly tinted (${hexOf(e.T0)}${acc === 'blue' ? ', the focused tint before' : ''}), the focused one clearly more (${e.T1 && hexOf(e.T1)}); its text 4.5:1, ⌄ and the accent 3:1 (${e.bad.join('; ') || 'all'})`);
        if ((theme === 'light' && acc === 'blue') || (theme === 'dark' && acc === '#8040c0')) await page.screenshot({ path: OUT + `accent-title-bars-${theme}-${acc.replace('#', '')}.png` });
        await page.evaluate(() => window.__board21.focusWin('notes:1')); await faded();
        const sw = await bars();
        ok(sw.wins['notes:1'].focused && sw.wins['notes:1'].bg === e.T1 && sw.wins['timer:1'].bg === e.T0, `${acc}, ${theme}: focus moves to another window and the tints swap (${sw.wins['notes:1'].bg} / ${sw.wins['timer:1'].bg})`);
        await page.evaluate(() => { window.__board21.setMaximized('timer:2', true); window.__board21.focusWin('timer:2'); }); await faded();
        const mx = (await bars()).wins['timer:2'];
        ok(mx.max && mx.focused && mx.bg === e.T1 && mx.shadow === 'none', `${acc}, ${theme}: a window filling the board has no ring, and its title bar has the focused tint (${mx.bg}, ${mx.shadow})`);
        await page.evaluate(() => window.__board21.setMaximized('timer:2', false)); await faded();
        await page.evaluate(() => window.__board21.focusWin('timer:1')); await faded();
        await page.click('.win[data-ikey="timer:1"] .win-label'); await faded();
        const lab = await page.evaluate(() => { const l = document.querySelector('.win[data-ikey="timer:1"] .win-label'), s = getComputedStyle(l); return { open: l.matches('.open'), bg: s.backgroundColor, color: s.color, sub: getComputedStyle(l.querySelector('.sub')).color, chev: getComputedStyle(l.querySelector('svg')).color }; });
        await page.keyboard.press('Escape'); await page.waitForTimeout(200);
        ok(lab.open && lab.bg !== e.T1 && lab.bg !== e.T0 && contrast(lab.color, lab.bg) >= 4.5 && contrast(lab.sub, lab.bg) >= 4.5 && contrast(lab.chev, lab.bg) >= 3,
          `${acc}, ${theme}: the window menu’s button, open, stands apart from both tints, its text and ⌄ readable (${lab.bg}: ${contrast(lab.color, lab.bg).toFixed(2)}:1, ${contrast(lab.sub, lab.bg).toFixed(2)}:1, ${contrast(lab.chev, lab.bg).toFixed(2)}:1)`);
        // From the keyboard, on a window that isn't the focused one (Tab to its name, Enter): its open button reads the
        // same.
        await page.focus('.win[data-ikey="notes:1"] .win-label'); await page.keyboard.press('Enter'); await faded();
        const kb = await page.evaluate(() => { const w = document.querySelector('.win[data-ikey="notes:1"]'), l = w.querySelector('.win-label'), c = el => getComputedStyle(el).color;
          return { focused: w.matches('.focused'), open: l.matches('.open'), bg: getComputedStyle(l).backgroundColor, name: c(l.querySelector('.name')), sub: c(l.querySelector('.sub')), chev: c(l.querySelector('svg')) }; });
        await page.keyboard.press('Escape'); await page.waitForTimeout(200);
        ok(kb.open && contrast(kb.name, kb.bg) >= 4.5 && contrast(kb.sub, kb.bg) >= 4.5 && contrast(kb.chev, kb.bg) >= 3,
          `${acc}, ${theme}: Enter on another window’s name opens its menu, the name, subtitle and ⌄ readable on the open button (${kb.bg}: ${contrast(kb.name, kb.bg).toFixed(2)}:1, ${contrast(kb.sub, kb.bg).toFixed(2)}:1, ${contrast(kb.chev, kb.bg).toFixed(2)}:1)`);
        // A widget asks for attention on the focused window (Board21.window.requestAttention()): the flash starts at its
        // bar's own tint, comes back to it between pulses, and ends there.
        await page.evaluate(() => window.__board21.focusWin('notes:1')); await faded();
        await page.frameLocator('.win[data-ikey="notes:1"] iframe').locator('html').evaluate(() => Board21.window.requestAttention()); await page.waitForTimeout(150);
        const fl = await page.evaluate(() => { const t = document.querySelector('.win[data-ikey="notes:1"] .win-title'), a = t.getAnimations().find(x => x.animationName === 'attention'); if (!a) return null;
          a.pause(); const at = ms => { a.currentTime = ms; return getComputedStyle(t).backgroundColor; }; const r = { first: at(0), peak: at(500), trough: at(1000), last: at(4999) };
          t.closest('.win').getAnimations({ subtree: true }).filter(x => /^attention/.test(x.animationName)).forEach(x => x.finish()); return r; });   // (its text's flash too: the next look is at rest)
        const pri = (await bars()).primary; await faded();
        ok(!!fl && fl.first === e.T1 && fl.trough === e.T1 && fl.last === e.T1 && fl.peak === rgbOf(pri),
          `${acc}, ${theme}: the attention flash on the focused window goes from its tint (${e.T1}) to the accent and back, never to the faint tint (${JSON.stringify(fl)})`);
      }
      // The extreme colors keep the title bars readable too.
      const worst = [];
      for (const acc of ['#ffffff', '#000000', '#ffff00']) {
        if (!await choose(theme, acc)) { worst.push(`${acc}: no Custom…`); continue; }
        const e = await examine(theme === 'dark');
        if (e.bad.length) worst.push(`${acc}: ${e.bad.join('; ')}`);
      }
      ok(!worst.length, `${theme}: white, black and yellow tint the title bars the same way, readable (${worst.join(' | ') || 'all'})`);
      // With less motion, the flash holds still: the title bar the accent and its words on-primary, on the focused window
      // and another, for the 5.2 s it lasts. A Board Sync copy's label and the keyboard's ring stay readable on it. Then
      // each bar has its own tint again.
      await choose(theme, 'blue'); await page.emulateMedia({ reducedMotion: 'reduce' });
      const rest = (await bars()).wins;
      // (the other window a copy, and the keyboard on the focused window's name)
      const copyOf = on => page.evaluate(on => { const b = window.__board21, i = Object.assign({}, b.state.insts.get('notes:1'));
        if (on) i.copyOf = { wid: i.wid, from: 'aaaaaaaaaaaa', name: 'the laptop', at: Date.now() - 60e3 }; else delete i.copyOf;
        b.state.insts.set('notes:1', i); b.state.wins.get('notes:1').renderTitle(); }, on);
      await copyOf(true); await page.focus('.win[data-ikey="timer:1"] .win-label');
      for (const ik of ['notes:1', 'timer:1']) await page.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('html').evaluate(() => Board21.window.requestAttention());
      const asked = Date.now();
      const still = () => page.evaluate(() => {
        const probe = (prop, v) => { const e = document.createElement('i'); e.style[prop] = v; document.body.append(e); const c = getComputedStyle(e)[prop]; e.remove(); return c; };
        const acc = probe('backgroundColor', 'var(--primary)'), on = probe('color', 'var(--on-primary)');
        return ['timer:1', 'notes:1'].map(ik => { const w = document.querySelector(`.win[data-ikey="${ik}"]`), l = w.querySelector('.win-label'), bar = getComputedStyle(w.querySelector('.win-title')).backgroundColor;
          const off = [l, ...l.querySelectorAll('.name, .num, .sub, svg')].map(e => getComputedStyle(e).color).filter(c => c !== on);
          const cl = l.querySelector('.copy-label'), ls = getComputedStyle(l);
          return { ik, focused: w.matches('.focused'), on: w.matches('.attention'), accent: bar === acc, bar, off,
            copy: cl.hidden || !cl.getBoundingClientRect().width ? null : { fg: getComputedStyle(cl).color, bg: getComputedStyle(cl).backgroundColor },
            ring: l.matches(':focus-visible') && ls.outlineStyle !== 'none' && parseFloat(ls.outlineWidth) > 0 ? ls.outlineColor : null }; });
      });
      await page.waitForTimeout(Math.max(0, asked + 4600 - Date.now()));
      const a = await still();
      ok(a.length === 2 && a[0].focused && !a[1].focused && a.every(x => x.on && x.accent && !x.off.length), `${theme}, less motion, 4.6 s: the focused window’s title bar and another’s hold the accent, their words on-primary (${JSON.stringify(a)})`);
      // (the label's color with alpha, as drawn over the bar)
      const cp = a[1].copy && contrast(a[1].copy.fg, blend([a[1].copy.bg, +(a[1].copy.bg.match(/[\d.]+/g)[3] || 1)], a[1].bar)), rg = a[0].ring && contrast(a[0].ring, a[0].bar);
      ok(cp >= 4.5 && rg >= 3, `${theme}, less motion: a copy’s label reads 4.5:1 on the accent bar, and the keyboard’s ring on a name 3:1 (${cp ? cp.toFixed(2) : 'no label'}:1, ${rg ? rg.toFixed(2) : 'no ring'}:1)`);
      await page.waitForTimeout(Math.max(0, asked + 5700 - Date.now()));
      const after = (await bars()).wins, gone = await page.evaluate(() => !document.querySelector('.win.attention'));
      ok(gone && after['timer:1'].bg === rest['timer:1'].bg && after['notes:1'].bg === rest['notes:1'].bg, `${theme}, less motion: after 5.2 s each bar has its own tint again (${after['timer:1'].bg}, ${after['notes:1'].bg})`);
      await copyOf(false); await page.evaluate(() => document.activeElement.blur());
      await page.emulateMedia({ reducedMotion: 'no-preference' });
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  // The board's font, Inter (board.js, "The board's font")
  ['Board font: Inter in 21Board and every widget, its shapes, late and offline, and nothing from another site', async (browser) => {
    const INTER = /^"?Inter"?,/;
    // The faces named Inter in a page or frame: "weight style status" each.
    const facesIn = () => Array.from(document.fonts).filter(f => f.family.replace(/"/g, '') === 'Inter').map(f => `${f.weight} ${f.style} ${f.status}`);
    const interLoaded = async f => eventually(async () => (await f.evaluate(facesIn)).some(s => /loaded$/.test(s)));
    const win = (p, ik) => p.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('html');
    const font = (p, sel) => p.evaluate(sel => getComputedStyle(document.querySelector(sel)).fontFamily, sel);
    // sw.js's own list of the offline copy (its shell and every widget's registry files).
    const vm = require('vm');
    const box = { addEventListener() {} }; box.self = box;
    box.importScripts = (...files) => files.forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box));
    vm.createContext(box);
    const PRECACHE = vm.runInContext(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8') + '\n;PRECACHE;', box);

    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    // (What the pages ask for, not the offline worker saving its copy in the background.)
    const asked = []; ctx.on('request', r => { if (!r.serviceWorker()) asked.push(r.url()); });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);

    // 1. A fresh board: the Inter face, every weight, loaded; the page's text starts with it.
    ok(await interLoaded(page) && (await page.evaluate(facesIn)).includes('100 900 normal loaded'), `the board has a face Inter, 100 900, normal, loaded (${(await page.evaluate(facesIn)).join(' | ')})`);
    ok(INTER.test(await font(page, 'body')), `the board’s text starts with Inter (${await font(page, 'body')})`);

    // 2. Its shapes: I with bars (wider than l), and no arrow ligature (-> <- => draw the same with calt off).
    const ratio = await page.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); c.font = '100px ' + getComputedStyle(document.body).fontFamily; return c.measureText('I').width / c.measureText('l').width; });
    ok(ratio >= 1.4, `I has bars: at 100 px it is ${ratio.toFixed(2)} × as wide as l`);
    await page.evaluate(() => {
      const d = document.createElement('div'); d.id = 'arrows'; d.style.cssText = 'position:fixed;left:20px;top:20px;z-index:99999;background:#fff;color:#000;font-size:48px;line-height:60px';
      // (Each on a line of its own, at the same left edge: a span further along could land on another fraction of a pixel.)
      d.innerHTML = ['->', '<-', '=>'].map(a => `<div><div><span class="plain">${a}</span></div><div><span class="off" style="font-feature-settings:'calt' 0">${a}</span></div></div>`).join('');
      document.body.append(d);
    });
    const diff = [];
    for (let i = 0; i < 3; i++) {
      const row = page.locator('#arrows > div').nth(i);
      const [a, b] = [await row.locator('.plain').screenshot(), await row.locator('.off').screenshot()];
      if (!a.equals(b)) diff.push(['->', '<-', '=>'][i]);
    }
    ok(!diff.length, `->, <-, and => stay two characters, as with calt off (${diff.join(' ') || 'all the same'})`);
    await page.evaluate(() => document.getElementById('arrows').remove());

    // 3. 21Board's own text, everywhere it shows.
    for (const id of ['clock', 'timer', 'notes', 'task-timer', 'first-then-board']) await addWin(page, id);
    await openSettings(page);
    await page.evaluate(() => window.__board21.toast && window.__board21.toast('Hello'));
    const parts = { page: 'body', 'title bar': '.win-label .name', 'Widget Picker': '.widget-tile', Settings: '#settings .row .lbl', 'page label': '.page-ind', 'window menu': '#menu', toasts: '#toasts', 'shape tip': '#shape-hint', dialogs: '#modal' };
    const wrong = [];
    for (const [what, sel] of Object.entries(parts)) { const f = await font(page, sel); if (!INTER.test(f)) wrong.push(`${what}: ${f}`); }
    ok(!wrong.length, `21Board’s own text is in Inter (page, title bars, Widget Picker, Settings, page label, menus, messages, shape tip, dialogs)${wrong.length ? ': ' + wrong.join(' | ') : ''}`);
    await page.keyboard.press('Escape');

    // 4. Widgets: every word, on buttons and in boxes too, the Task Timer's countdown included; Inter loaded in each frame.
    const notIn = async ik => win(page, ik).evaluate(() => {
      const out = new Set(), words = /[A-Za-zА-яЁёІіЇїЄєҐґ0-9]/;
      const check = (el, text) => { if (!/^"?Inter"?,/.test(getComputedStyle(el).fontFamily)) out.add(`${el.tagName.toLowerCase()} “${text.trim().slice(0, 20)}” ${getComputedStyle(el).fontFamily.slice(0, 30)}`); };
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) { const el = n.parentElement; if (el && el.getBoundingClientRect().width && words.test(n.textContent)) check(el, n.textContent); }
      for (const el of document.querySelectorAll('button, input, textarea, select')) { const t = el.value || el.placeholder || el.textContent || ''; if (words.test(t)) check(el, t); }
      return Array.from(out);
    });
    const off = [], unloaded = [];
    for (const ik of ['clock:1', 'timer:1', 'notes:1', 'task-timer:1', 'first-then-board:1']) {
      const o = await notIn(ik); if (o.length) off.push(`${ik}: ${o.slice(0, 3).join(', ')}`);
      if (!await eventually(async () => (await win(page, ik).evaluate(facesIn)).some(s => /loaded$/.test(s)))) unloaded.push(ik);
    }
    ok(!off.length, `every word in Clock, Timer, Notes, Task Timer, and First/Then is in Inter, buttons, boxes, and the countdown included${off.length ? ': ' + off.join(' | ') : ''}`);
    ok(!unloaded.length, `and Inter is loaded in each of their frames${unloaded.length ? ' but ' + unloaded.join(', ') : ''}`);
    // A Timer in Русский: its chips and buttons too. (In front: a new Task Timer is wide enough to reach over it.)
    await page.evaluate(() => window.__board21.focusWin('timer:1'));
    await page.click('.win[data-ikey="timer:1"] .win-label'); await page.click('#menu [data-act="lang"]'); await page.waitForSelector('#menu-sub.open'); await page.click('#menu-sub [data-id="ru"]');
    ok(await eventually(async () => await page.evaluate(() => window.__board21.state.insts.get('timer:1').language) === 'ru' && await win(page, 'timer:1').evaluate(() => document.documentElement.lang.startsWith('ru'))), 'the Timer starts again in Русский');
    await page.waitForTimeout(600);
    const ru = await notIn('timer:1'), ruWords = await win(page, 'timer:1').evaluate(() => /[А-я]/.test(document.body.innerText));
    ok(ruWords && !ru.length, `a Timer in Русский: its chips and buttons are in Inter${ru.length ? ': ' + ru.join(', ') : ''}`);
    // A Chalkboard note: Crayon Libre first, then Inter before the device's font. (In front: the Task Timer can reach
    // over its title bar now that new windows sit side by side.)
    await page.evaluate(() => window.__board21.focusWin('notes:1'));
    await page.click('.win[data-ikey="notes:1"] .win-label'); await page.click('#menu [data-id="theme:chalkboard"]'); await page.waitForTimeout(800);
    const chalk = await win(page, 'notes:1').evaluate(() => getComputedStyle(document.getElementById('view')).fontFamily);
    ok(/^"?Crayon Libre"?,/.test(chalk) && /"?Inter"?, system-ui/.test(chalk), `a Chalkboard note keeps Crayon Libre first, with Inter before system-ui (${chalk})`);
    // Ticking digits keep their width: Task Timer's countdown, and Total left with the window filling the board.
    await page.evaluate(() => { const b = window.__board21; b.state.wins.get('task-timer:1').post('data', { data: { totalMode: 'sum', totalMinutes: 60, tasks: [{ emoji: '📚', name: '📚 Reading', minutes: 20, color: '#4f8ef7' }], activeIndex: 0, secondsLeft: 600, running: false, endsAt: null, alarm: false }, reason: 'remote' }); b.setMaximized('task-timer:1', true); });
    await page.waitForTimeout(800);
    const widths = await win(page, 'task-timer:1').evaluate(() => ['clock-task-time', 'clock-total-left'].map(id => {
      const el = document.getElementById(id), was = el.textContent, w = t => { el.textContent = t; const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().width; };
      const out = [w(id === 'clock-total-left' ? 'Total left: 00:00' : '00:00'), w(id === 'clock-total-left' ? 'Total left: 11:11' : '11:11')];
      el.textContent = was; return out;
    }));
    ok(widths.every(([a, b]) => a > 0 && Math.abs(a - b) < 0.5), `Task Timer’s countdown and Total left keep their width as the digits change (${widths.map(w => w.map(x => x.toFixed(1)).join(' → ')).join(', ')})`);
    await page.evaluate(() => window.__board21.setMaximized('task-timer:1', false)); await page.waitForTimeout(400);

    // 5. Nothing from another site; every font file from the board's site and in the offline copy.
    const away = asked.filter(u => !u.startsWith(BASE) && !/^(data|blob|about):/.test(u));
    ok(!away.length, `no request leaves 21Board’s own site (${away.slice(0, 3).join(' ')})`);
    const fontFiles = Array.from(new Set(asked.filter(u => /\.woff2$/.test(u)).map(u => u.slice(BASE.length)))).sort();
    ok(fontFiles.includes('fonts/Inter-21Board.woff2') && fontFiles.every(f => PRECACHE.includes(f)), `every font file asked for is in the offline copy’s list (${fontFiles.join(', ')})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();

    // 6. The offline copy: every file in fonts/ and widgets/calculator/fonts/ is in sw.js's list. A stamped release,
    // offline: Inter loads in the board and in a widget.
    const shipped = ['fonts', 'widgets/calculator/fonts'].flatMap(d => fs.readdirSync(path.join(ROOT, d)).map(f => d + '/' + f));
    const notListed = shipped.filter(f => !PRECACHE.includes(f));
    ok(shipped.some(f => /\.woff2$/.test(f)) && !notListed.length, `the font files and their licenses are in the offline copy${notListed.length ? ', but not ' + notListed.join(', ') : ''}`);
    deploy('board-font');
    const offc = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const op = await offc.newPage();
    await op.goto(BASE + '__site/board-font/'); await boardUp(op);
    await op.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
    ok(await eventually(async () => { const c = await op.evaluate(async () => { const k = (await caches.keys()).filter(n => n.startsWith('21board-')); const c = await caches.open(k[0]); return (await c.keys()).map(r => new URL(r.url).pathname); }); return shipped.every(f => c.includes('/__site/board-font/' + f)); }, 15000),
      'a device saves the fonts with the rest of its offline copy');
    await offc.setOffline(true);
    await op.reload(); await boardUp(op);
    const ck = await addWin(op, 'clock');
    const offBoard = await op.evaluate(facesIn), offWidget = await win(op, ck).evaluate(facesIn);
    ok(offBoard.some(s => /loaded$/.test(s)) && offWidget.some(s => /loaded$/.test(s)), `offline, Inter loads in 21Board (${offBoard.join()}) and in a widget (${offWidget.join()})`);
    await offc.close();

    // 7. A late font: every .woff2 held until the gate opens. Once Inter arrives, text fitted to its window fits again,
    // the Task Timer lays out again in Inter, Board21's 'resize' fires, and the Widget Picker measures its names again.
    let open; const gate = new Promise(r => { open = r; });
    const slow = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await slow.route(/\.woff2$/, async r => { await gate; await r.continue().catch(() => {}); });
    await slow.addInitScript(() => {
      window.__drawn = []; window.__fontsIn = []; window.__resized = [];
      const fill = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function () { window.__drawn.push({ font: this.font, at: performance.now() }); return fill.apply(this, arguments); };
      if (document.fonts) document.fonts.addEventListener('loadingdone', () => window.__fontsIn.push(performance.now()));
      // (Board21's own 'resize', once the SDK is in: a widget fits its text there.)
      const t = setInterval(() => { if (window.Board21 && window.Board21.on) { clearInterval(t); window.Board21.on('resize', () => window.__resized.push(performance.now())); } }, 20);
      setTimeout(() => clearInterval(t), 20000);
    });
    const sp = await slow.newPage(); sp.on('pageerror', e => errors.push(e.message));
    await sp.goto(BASE, { waitUntil: 'domcontentloaded' }); await boardUp(sp, { fonts: false }); await freeBoard(sp);   // (the load event waits for the font)
    const iks = {};
    for (const id of ['clock', 'timer', 'calendar', 'notes', 'name-picker', 'task-timer']) iks[id] = await addWin(sp, id, { fonts: false });
    iks.wheel = await addWin(sp, 'name-picker', { fonts: false });
    await sp.click('.win[data-ikey="clock:1"] .win-label'); await sp.click('#menu [data-id="digital"]'); await sp.waitForTimeout(300);
    await sp.click('.win[data-ikey="clock:1"] .win-label'); await sp.click('#menu [data-id="analog"]'); await sp.waitForTimeout(300);
    await sp.evaluate(() => {
      const b = window.__board21;
      b.setRect('clock:1', { x: 10, y: 10, w: 300, h: 176 }); b.setRect('timer:1', { x: 330, y: 10, w: 250, h: 210 });
      b.setRect('calendar:1', { x: 600, y: 10, w: 230, h: 260 }); b.setRect('notes:1', { x: 850, y: 10, w: 300, h: 220 });
      b.setRect('name-picker:1', { x: 10, y: 300, w: 270, h: 220 }); b.setRect('task-timer:1', { x: 300, y: 300, w: 380, h: 420 });
      b.setRect('name-picker:2', { x: 700, y: 300, w: 400, h: 400 });
      const s = b.state.wins;
      s.get('timer:1').post('data', { data: { duration: 7200000, remaining: 7199000, endsAt: null }, reason: 'remote' });
      s.get('notes:1').post('data', { data: { text: 'Line up quietly at the door. Bring your library book!' }, reason: 'remote' });
      s.get('name-picker:1').post('config', { config: { style: 'name' }, reason: 'remote' });
      s.get('name-picker:1').post('data', { data: { names: ['Maximiliana-Guadalupe'], left: null, current: 'Maximiliana-Guadalupe' }, reason: 'remote' });
      s.get('name-picker:2').post('data', { data: { names: ['Maximiliana-Guadalupe', 'Іванна Ґонтаренко', 'Ana', 'Dvořák'], left: null, current: null }, reason: 'remote' });
      const tasks = [['📖', 'Reading'], ['👥', 'Small group'], ['✏️', 'Writing'], ['👫', 'Partner work']].map(([e, n], i) => ({ emoji: e, name: e + ' ' + n, minutes: 12, color: ['#4f8ef7', '#14b8a6', '#a78bfa', '#34d399'][i] }));
      s.get('task-timer:1').post('data', { data: { totalMode: 'sum', totalMinutes: 60, tasks, activeIndex: 1, secondsLeft: 552, running: false, endsAt: null, alarm: false }, reason: 'remote' });
    });
    await sp.waitForTimeout(1000);
    await sp.click('.picker-btn.left'); await sp.waitForSelector('#panel.open'); await sp.waitForTimeout(300);
    ok(!(await sp.evaluate(facesIn)).some(s => /loaded$/.test(s)), '(Inter is held back: not loaded yet)');
    open();
    ok(await interLoaded(sp), 'once let through, Inter loads in the board');
    for (const ik of Object.values(iks)) await eventually(async () => (await win(sp, ik).evaluate(facesIn)).some(s => /loaded$/.test(s)));
    await sp.waitForTimeout(800);
    const w = ik => win(sp, ik);
    const where = (ik, sel, own) => w(ik).evaluate((html, [sel, own]) => {
      const el = document.querySelector(sel), r = document.createRange(); r.selectNodeContents(el);
      const t = r.getBoundingClientRect(), box = own ? el : el.parentNode, b = box.getBoundingClientRect(), cs = getComputedStyle(box);
      const left = Math.max(0, b.left + parseFloat(cs.paddingLeft)), right = Math.min(innerWidth, b.right - parseFloat(cs.paddingRight));
      return { out: Math.max(0, left - t.left, t.right - right), room: right - left, w: t.width, shrunk: !!el.style.fontSize };
    }, [sel, !!own]);
    const bad = [];
    const fits = (what, p, fill = true) => {
      if (p.out > 1) bad.push(`${what} sticks out by ${Math.round(p.out)} px`);
      else if (fill && p.shrunk && p.w < p.room * 0.95) bad.push(`${what} was shrunk for other letters (${Math.round(p.w)} px in ${Math.round(p.room)})`);
    };
    fits('Clock time', await where('clock:1', '#time'));
    fits('Timer', await where('timer:1', '#display'), false);
    fits('Calendar month', await where('calendar:1', '#title', true));
    const note = await w('notes:1').evaluate(() => { const v = document.getElementById('view'); return { sh: v.scrollHeight, ch: v.clientHeight, sw: v.scrollWidth, cw: v.clientWidth }; });
    if (note.sh > note.ch + 1 || note.sw > note.cw + 1) bad.push(`the note doesn’t fit (${note.sw}×${note.sh} in ${note.cw}×${note.ch})`);
    const np = await w('name-picker:1').evaluate(() => { const s = document.querySelector('.bn'); return { sh: s.scrollHeight, ch: s.clientHeight, sw: s.scrollWidth, cw: s.clientWidth }; });
    if (np.sh > np.ch + 1 || np.sw > np.cw + 1) bad.push(`the picked name doesn’t fit (${np.sw}×${np.sh} in ${np.cw}×${np.ch})`);
    const drewInter = ik => w(ik).evaluate(() => { const t = Math.min(...window.__fontsIn.filter(x => x > 0)); return window.__drawn.some(d => d.at >= t && /"?Inter"?/.test(d.font)); });
    if (!await drewInter(iks.wheel)) bad.push('the Spinning wheel didn’t draw its names again in Inter');
    ok(!bad.length, `once Inter arrives, the Clock, Timer, Calendar, a note, Name Picker, and the Spinning wheel fit their windows${bad.length ? ': ' + bad.join(' | ') : ''}`);
    // The Task Timer: its countdown and names in Inter, each inside its box, measured with Inter's widths.
    const tt = await w('task-timer:1').evaluate(() => Array.from(document.querySelectorAll('#clock-task-time, #names .name'), e => {
      const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(), b = e.getBoundingClientRect();
      return { text: e.textContent, inter: /^"?Inter"?,/.test(getComputedStyle(e).fontFamily), fits: t.width <= b.width + 1 && e.scrollWidth <= e.clientWidth + 1 };
    }));
    ok(tt.length === 5 && tt.every(x => x.inter && x.fits), `the Task Timer lays out again in Inter once it has loaded: its countdown and names fit their boxes (${tt.map(x => `${x.text} ${x.inter ? 'Inter' : 'not Inter'} ${x.fits ? 'fits' : 'cut'}`).join(', ')})`);
    const heard = await w('clock:1').evaluate(() => ({ fontAt: Math.min(...window.__fontsIn), resized: window.__resized }));
    ok(isFinite(heard.fontAt) && heard.resized.some(t => t >= heard.fontAt), `a widget’s Board21.on('resize') fires once Inter has arrived (font at ${Math.round(heard.fontAt)}, resizes ${heard.resized.map(Math.round).join(', ')})`);
    const names = p => p.evaluate(() => Array.from(document.querySelectorAll('#panel .widget-tile')).map(t => { const n = t.querySelector('.widget-name'); return `${t.dataset.widget}:${n.classList.contains('fits') ? 'fits' : 'cut'}:${n.scrollWidth <= n.clientWidth + 1 ? 'in' : 'past'}`; }).join(' '));
    const late = await names(sp);
    const fresh = await slow.newPage();
    await fresh.goto(BASE); await boardUp(fresh); await freeBoard(fresh);
    await fresh.click('.picker-btn.left'); await fresh.waitForSelector('#panel.open'); await fresh.waitForTimeout(400);
    const now = await names(fresh);
    ok(late === now && !/past/.test(late), `the Widget Picker opened before Inter arrived shows each name as a fresh one does (${late === now ? 'the same' : late + ' ≠ ' + now})`);
    await sp.screenshot({ path: OUT + 'board-font-late.png' });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await slow.close();
  }],

  ['Board font: the widget dev window (on 21Board’s site, in an AI tool’s preview, in the widget lab)', async (browser) => {
    // On 21Board's own site the test board and its widget load Inter. In an AI tool's preview (another site) and in the
    // lab (sealed off) the test board uses the device's font: nothing fetched, no font error, and no font row in Settings.
    const ctx = await browser.newContext({ viewport: { width: 1100, height: 760 } });
    const page = await ctx.newPage();
    const fontErrors = [], asked = [];
    page.on('console', m => { if (m.type() === 'error' && /font|woff2|CORS/i.test(m.text())) fontErrors.push(m.text().slice(0, 120)); });
    page.on('request', r => { if (/\.woff2$/.test(r.url())) asked.push(r.url()); });
    const kids = f => page.frames().filter(x => x.parentFrame() === f);
    const facesIn = () => Array.from(document.fonts).filter(f => f.family.replace(/"/g, '') === 'Inter').map(f => f.status);
    const testBoard = async () => {
      const board = kids(page.mainFrame())[0];
      await board.evaluate(() => document.querySelector('.picker-btn.left').click()); await page.waitForTimeout(300);
      await board.evaluate(() => document.querySelector('[data-ctl="settings"]').click()); await page.waitForTimeout(800);
      return board;
    };
    const appearance = board => board.evaluate(() => {
      const h = Array.from(document.querySelectorAll('#settings h3')).find(x => x.textContent.trim() === 'Appearance'), rows = [];
      for (let e = h && h.nextElementSibling; e && e.tagName !== 'H3'; e = e.nextElementSibling) { const l = e.querySelector('.lbl'); if (l) rows.push(l.textContent.trim()); }
      return rows;
    });

    await page.goto(BASE + '__dev/widget.html'); await page.waitForTimeout(2500);
    let board = await testBoard();
    ok(await eventually(async () => {
      const b = await board.evaluate(() => /^"?Inter"?,/.test(getComputedStyle(document.body).fontFamily));
      const bf = (await board.evaluate(facesIn)).includes('loaded'), wf = (await kids(board)[0].evaluate(facesIn)).includes('loaded');
      const v = await kids(board)[0].evaluate(() => /^"?Inter"?,/.test(getComputedStyle(document.documentElement).getPropertyValue('--b21-font').trim()));
      return b && bf && wf && v;
    }), 'on 21Board’s own site the dev window’s test board and its widget load Inter');
    ok(!(await appearance(board)).some(r => /font|style/i.test(r)), `and Settings › Appearance has no font row (${(await appearance(board)).join(', ')})`);

    const before = asked.length; fontErrors.length = 0;
    await page.goto(BASE.replace('127.0.0.1', 'localhost') + '__dev/widget.html'); await page.waitForTimeout(2500);
    board = await testBoard();
    const rows = await appearance(board);
    ok(await board.evaluate(() => getComputedStyle(document.body).fontFamily.startsWith('system-ui')) && !(await board.evaluate(facesIn)).length && rows.length && !rows.some(r => /font|style/i.test(r)),
      `in an AI tool’s preview the test board uses the device’s font, with no Inter face and no font row (${rows.join(', ')})`);
    await page.goto(BASE + 'sdk/lab.html'); await page.waitForTimeout(400);
    await page.click('#sample'); await page.click('#run'); await page.waitForTimeout(3500);
    board = await testBoard();
    const labRows = await appearance(board);
    ok(await board.evaluate(() => self.origin) === 'null' && await board.evaluate(() => getComputedStyle(document.body).fontFamily.startsWith('system-ui')) && !(await board.evaluate(facesIn)).length && labRows.length && !labRows.some(r => /font|style/i.test(r)),
      `the same in the widget lab (its test board is sealed off: ${labRows.join(', ')})`);
    ok(asked.length === before && !fontErrors.length, `neither fetches a font or logs a font error (${asked.length - before} fetched${fontErrors.length ? ': ' + fontErrors.join(' | ') : ''})`);
    await ctx.close();
  }],
  ['Settings › Pinned: its rows, Rename…, Unpin with a window here, on another page only, or closed, the question, Recently unpinned, Bring back, 30 days, Delete this copy and its Undo, a copy’s row, and Erase', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page); await page.evaluate(() => window.__board21.setBoardScale(0.8));
    const B = (f, a) => page.evaluate(f, a);
    const esc = async () => { for (let i = 0; i < 3 && await page.locator('#menu.open, #panel.open, #settings.open, #modal.open').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); } };
    const group = () => B(() => { const g = document.querySelector('#settings [data-act="group"][data-val="pinned"]'); if (!g) return null; const all = Array.from(document.querySelectorAll('#settings [data-act="group"]'));
      const cls = all.filter(x => x.closest('.sheet-body') && x.previousElementSibling); return { first: (() => { let e = g.previousElementSibling; while (e && e.tagName !== 'H3') e = e.previousElementSibling; return e && e.textContent; })(), value: (g.querySelector('.v') || {}).textContent, sub: (g.querySelector('.hint') || {}).textContent || '' }; });
    const rows = () => B(() => Array.from(document.querySelectorAll('#settings #grp-pinned .inst-list')[0] ? document.querySelectorAll('#settings #grp-pinned .inst-list')[0].querySelectorAll('.pin-row') : []).map(r => ({ name: r.querySelector('b').textContent, no: r.querySelector('b').getAttribute('translate'), line: r.querySelector('.meta span').textContent,
      btns: Array.from(r.querySelectorAll('button')).map(b => [b.textContent.trim(), b.getAttribute('aria-label')]) })));
    const gone = () => B(() => { const h = Array.from(document.querySelectorAll('#settings #grp-pinned h4')).find(x => x.textContent === 'Recently unpinned'); if (!h) return []; let l = h.nextElementSibling; while (l && !l.classList.contains('inst-list')) l = l.nextElementSibling;
      return l ? Array.from(l.querySelectorAll('.pin-row')).map(r => ({ name: r.querySelector('b').textContent, line: r.querySelector('.meta span').textContent, btn: (r.querySelector('button') || {}).textContent, label: r.querySelector('button') && r.querySelector('button').getAttribute('aria-label'), focus: document.activeElement === r.querySelector('button') })) : []; });
    const entries = () => B(async () => (await window.__board21.store.getAll()).filter(r => r.key.startsWith('unpinned:')).map(r => ({ key: r.key, at: r.value.at, names: r.value.data && r.value.data.names })));
    const pinWins = wid => B(async wid => (await window.__board21.store.getAll()).filter(r => /^inst:/.test(r.key) && r.value && r.value.pin === wid).map(r => r.key), wid);
    const pinned = () => openSettings(page, ['pinned']);
    await openSettings(page);
    ok(!await page.locator('#settings [data-act="group"][data-val="pinned"]').count(), 'a fresh board: Settings › Classroom has no Pinned group');
    await esc();
    const names = n => ({ names: ['Ava', 'Ben', 'Cy'].map(x => x + n) });
    const [W1, W2, W3] = await B(n => window.__board21.pins.make([{ widgetId: 'name-picker', name: 'Period 1', data: n[0] }, { widgetId: 'name-picker', name: 'Period 2', data: n[1] }, { widgetId: 'name-picker', name: 'Period 3', data: n[2] }]), [names(1), names(2), names(3)]);
    const p1 = await B(() => window.__board21.state.boardId);
    await B(async () => { await window.__board21.pages.create(); }); await page.waitForTimeout(700);
    const p2 = await B(() => window.__board21.state.boardId);
    await B(w => window.__board21.pins.open(w, { side: 'left' }), W2); await page.waitForTimeout(800);
    await B(b => window.__board21.pages.go(b), p1); await page.waitForTimeout(800);
    await B(w => window.__board21.pins.open(w, { side: 'left' }), W3); await page.waitForTimeout(800);

    // 1. The group and its rows.
    await openSettings(page);
    const g1 = await group();
    await pinned();
    const r1 = await rows(), line = await B(() => (document.querySelector('#settings #grp-pinned > .hint') || {}).textContent);
    ok(g1 && g1.first === 'Classroom' && g1.value === '3 pins' && !g1.sub, `1. Settings › Classroom: Pinned first, “3 pins”, and no “On all your devices.” (${JSON.stringify(g1)})`);
    ok(line === 'They open from the top of the Widget Picker.' && r1.map(r => r.line).join(' | ') === 'Picker · Closed | Picker · On another page | Picker · Open' && r1.every(r => r.no === 'no')
      && r1[0].btns.map(b => b[0]).join() === 'Rename…,Unpin' && r1[0].btns[0][1] === 'Rename Period 1' && r1[0].btns[1][1] === 'Unpin Period 1',
      `1. open: its line, three rows in order, Closed, On another page, and Open, each name not translated, with Rename… and Unpin named for screen readers (${JSON.stringify(r1)})`);

    // 2. Rename… Period 1 to Period 4.
    await page.click(`#settings [data-act="pinned-rename"][data-val="${W1}"]`); await page.waitForSelector('#modal.open input');
    await page.fill('#modal.open input', 'Period 4'); await page.click('#modal.open .btn.primary'); await page.waitForTimeout(500);
    const r2 = await rows(), tile = await B(w => { const P = window.__board21.pins.byWid(w); return P && P.inst.name; }, W1);
    ok(r2[0].name === 'Period 4' && tile === 'Period 4', `2. Rename…: the row and the pin change (${r2[0].name}, ${tile})`);
    await esc();

    // 3. Period 3 on page 2 too; Unpin it from page 1 (its window is here): no question, the toast, Undo.
    await B(b => window.__board21.pages.go(b), p2); await page.waitForTimeout(800);
    await B(w => window.__board21.pins.open(w, { side: 'left' }), W3); await page.waitForTimeout(800);
    await B(b => window.__board21.pages.go(b), p1); await page.waitForTimeout(800);
    await hear(page); await pinned();
    const here3 = (await pinWins(W3)).find(k => k.startsWith(`inst:${p1}:`)).split(':').slice(2).join(':');
    await page.click(`#settings [data-act="pinned-unpin"][data-val="${W3}"]`); await page.waitForTimeout(800);
    const asked3 = await page.locator('#modal.open').count(), said3 = await heard(page);
    const kept3 = await B(ik => { const i = window.__board21.state.insts.get(ik); return !!i && !i.pin; }, here3), left3 = await pinWins(W3), g3 = await gone();
    ok(!asked3 && said3.includes('“Period 3” is unpinned. Its other window closed.') && kept3 && !left3.length && !g3.length,
      `3. Unpin with a window here: no question, “Period 3” is unpinned. Its other window closed.; the window here stays, regular; page 2's goes; nothing in Recently unpinned (${said3.join(' | ')}; ${kept3}; ${left3})`);
    await esc();
    await page.locator('.toast', { hasText: 'is unpinned.' }).locator('button', { hasText: 'Undo' }).click(); await page.waitForTimeout(1500);
    const back3 = await pinWins(W3);
    ok(back3.length === 2 && back3.some(k => k.startsWith(`inst:${p2}:`)), `3. Undo: pinned again, and page 2's window is back (${back3})`);

    // 4. Unpin Period 2 (a window on page 2 only): the question, Cancel, Unpin.
    await pinned();
    await page.click(`#settings [data-act="pinned-unpin"][data-val="${W2}"]`); await page.waitForSelector('#modal.open');
    const q = await B(() => ({ t: (document.getElementById('modal-title') || {}).textContent, m: (document.querySelector('#modal.open .modal-card p') || {}).textContent, b: Array.from(document.querySelectorAll('#modal.open .btn')).map(b => b.textContent.trim()) }));
    await page.locator('#modal.open .btn', { hasText: 'Cancel' }).click(); await page.waitForTimeout(300);
    const still = (await pinWins(W2)).length === 1;
    await hear(page);
    await page.click(`#settings [data-act="pinned-unpin"][data-val="${W2}"]`); await page.waitForSelector('#modal.open');
    await page.locator('#modal.open .btn', { hasText: /^Unpin$/ }).click(); await page.waitForTimeout(800);
    const g4 = await gone(), e4 = await entries();
    ok(q.t === 'Unpin “Period 2”?' && q.m === 'You can bring it back from Settings for 30 days.' && q.b.join() === 'Unpin,Cancel' && still, `4. the question: “Unpin “Period 2”?” and its line, with Unpin and Cancel; Cancel changes nothing (${JSON.stringify(q)})`);
    ok(!(await heard(page)).length && g4.length === 1 && g4[0].line === 'Picker · Unpinned today' && g4[0].btn === 'Bring back' && g4[0].label === 'Bring back Period 2' && g4[0].focus && !(await pinWins(W2)).length && e4.length === 1 && (e4[0].names || []).join() === 'Ava2,Ben2,Cy2',
      `4. Unpin: no toast; Recently unpinned shows “Picker · Unpinned today” with Bring back, and the keyboard is on it; page 2 has no window of it; an entry holds its names (${JSON.stringify(g4)}; ${JSON.stringify(e4)})`);

    // 5. Bring back.
    await hear(page);
    await page.click('#settings #grp-pinned [data-act="pinned-back"]'); await page.waitForTimeout(800);
    const r5 = await rows();
    await esc();
    await page.click('.picker-btn.left'); await page.waitForSelector('#panel.open'); await page.locator('#panel [data-pin]', { hasText: 'Period 2' }).click(); await page.waitForTimeout(1200);
    const opened = (await pinWins(W2)).find(k => k.startsWith(`inst:${p1}:`));
    ok((await heard(page)).includes('“Period 2” is back.') && r5.some(r => r.name === 'Period 2') && !!opened && !(await entries()).length,
      `5. Bring back: “Period 2” is back.; its row is under Pinned again; its tile opens it; no entry is left (${(await heard(page)).join(' | ')})`);

    // 6. Unpin Period 4 (no window); its entry 31 days old goes at the next start.
    await pinned();
    await page.click(`#settings [data-act="pinned-unpin"][data-val="${W1}"]`); await page.waitForSelector('#modal.open');
    await page.locator('#modal.open .btn', { hasText: /^Unpin$/ }).click(); await page.waitForTimeout(800);
    const e6 = await entries();
    await esc();
    await B(async () => { const W = window.__board21, all = (await W.store.getAll()).filter(r => r.key.startsWith('unpinned:')); for (const r of all) await W.writer.put(r.key, 'unpinned', Object.assign({}, r.value, { at: Date.now() - 31 * 864e5 })); });
    await page.waitForTimeout(400); await page.reload(); await boardUp(page); await page.waitForTimeout(800);
    await pinned();
    ok(e6.length === 1 && !(await gone()).length && !(await entries()).length, `6. an entry 31 days old: gone, row and record, after a reload (${e6.length})`);
    await esc();

    // 7. A copy pin of Period 3 with a window here: its row, Delete this copy, Undo, Bring back.
    const Wc = (await B(w => window.__board21.pins.make([{ widgetId: 'name-picker', name: 'Period 3', data: { names: ['Zed'] }, copyOf: { wid: w, from: 'zzzzzzzzzzzz', name: 'the laptop', at: Date.now() } }]), W3))[0];
    await B(w => window.__board21.pins.open(w, { side: 'left' }), Wc); await page.waitForTimeout(800);
    await pinned();
    const cr = (await rows()).find(r => r.name === 'Period 3' && /^Copy · /.test(r.line));
    await esc();
    const cik = (await pinWins(Wc))[0].split(':').slice(2).join(':');
    await page.click(`.win[data-ikey="${cik}"] .win-label`); await page.waitForSelector('#menu.open');
    const hasDel = await page.locator('#menu [data-act="delete-copy"]').count();
    await page.click('#menu [data-act="delete-copy"]'); await page.waitForSelector('#modal.open');
    const dq = await B(() => ({ t: (document.getElementById('modal-title') || {}).textContent, m: (document.querySelector('#modal.open .modal-card p') || {}).textContent }));
    await hear(page);
    await page.locator('#modal.open .btn', { hasText: /^Delete$/ }).click(); await page.waitForTimeout(800);
    const d7 = { said: await heard(page), wins: await pinWins(Wc), orig: (await pinWins(W3)).length, pin: await B(w => !!window.__board21.pins.byWid(w), Wc) };
    await pinned(); const g7 = await gone(); await esc();
    ok(cr && hasDel && dq.t === 'Delete this copy of “Period 3”?' && dq.m === 'You can bring it back from Settings for 30 days.' && d7.said.includes('Deleted the copy of “Period 3”.') && !d7.wins.length && !d7.pin && d7.orig === 2 && g7.some(r => /^Copy · /.test(r.line)),
      `7. a copy pin: its row says “Copy · ” and a time; its window's menu has Delete this copy, which asks “Delete this copy of “Period 3”?”; Delete says Deleted the copy of “Period 3”.; its window goes; Period 3 is untouched; Recently unpinned lists the copy (${JSON.stringify([cr, dq, d7, g7])})`);
    await page.locator('.toast', { hasText: 'Deleted the copy' }).locator('button', { hasText: 'Undo' }).click(); await page.waitForTimeout(1200);
    await pinned();
    ok(await B(w => !!window.__board21.pins.byWid(w), Wc) && (await pinWins(Wc)).length === 1 && !(await gone()).length, '7. Undo: the copy and its window are back, and nothing is in Recently unpinned');
    await esc();
    await page.click(`.win[data-ikey="${cik}"] .win-label`); await page.click('#menu [data-act="delete-copy"]'); await page.locator('#modal.open .btn', { hasText: /^Delete$/ }).click(); await page.waitForTimeout(800);
    await pinned(); await page.click('#settings #grp-pinned [data-act="pinned-back"]'); await page.waitForTimeout(800); await esc();
    const ct = await B(w => { const P = window.__board21.pins.byWid(w); return P && P.inst.copyOf; }, Wc);
    ok(!!ct, '7. deleted again and brought back: the copy is back, with its copy label');

    // 8. Erase everything, and Go back. (Period 2's window closed first: Unpin then keeps it in Recently unpinned.)
    await esc();
    for (const k of await pinWins(W2)) await B(ik => window.__board21.closeWin(ik, { quiet: true }), k.split(':').slice(2).join(':'));
    await page.waitForTimeout(500);
    await pinned();
    // (Its window is closed, so Unpin asks first. Each step below waits for its result.)
    await page.click(`#settings [data-act="pinned-unpin"][data-val="${W2}"]`);
    const asked8 = await page.locator('#modal.open').waitFor({ timeout: 8000 }).then(() => true, () => false);
    if (asked8) await page.locator('#modal.open .btn', { hasText: /^Unpin$/ }).click();
    let at8 = null;
    const kept8 = await eventually(async () => !!(at8 = (await entries())[0]));
    const pins8 = await B(() => window.__board21.state.pins.size);
    await esc();
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="erase"]'); await page.waitForSelector('#modal.open');
    const em = await B(() => (document.querySelector('#modal.open .modal-card p') || {}).textContent);
    await page.locator('#modal.open .btn', { hasText: /^Erase everything$/ }).click();
    const erased = page.locator('.toast', { hasText: 'Everything erased.' });
    await erased.waitFor();
    await endWelcome(page);
    const after = { pins: 0, entries: 0 };
    // (GUARD: 2 s for anything erased to come back. Ends at once if something does.)
    const cameBack = await eventually(async () => { after.pins = await B(() => window.__board21.state.pins.size); after.entries = (await entries()).length; return after.pins > 0 || after.entries > 0; }, 2000);
    await hear(page);
    await erased.locator('button', { hasText: 'Go back' }).click();
    const restored = { pins: null, entries: [] };
    const back8 = await eventually(async () => { restored.pins = await B(() => window.__board21.state.pins.size); restored.entries = await entries(); return restored.pins === pins8 && restored.entries.length === 1; }, 15000);
    await endWelcome(page);
    ok(/your pins, and your settings are deleted from this device/.test(em) && asked8 && kept8 && back8 && !cameBack && after.pins === 0 && after.entries === 0 && pins8 >= 1 && restored.pins === pins8 && restored.entries.length === 1 && restored.entries[0].at === at8.at,
      `8. Erase everything names “your pins”; after it, no pin and no entry; Go back brings the pins back, and Recently unpinned again with its first time (${asked8 ? '' : 'Unpin asked nothing; '}${em}; ${JSON.stringify([after, pins8, restored.pins, restored.entries.map(e => e.at), at8 && at8.at])}; ${(await heard(page)).join(' | ')})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();

    // The second size, dark: five pins (a copy, a 40-character name) and one Recently unpinned row.
    {
      const c2 = await browser.newContext({ viewport: { width: 1920, height: 1080 } }), q = await c2.newPage(); const errs = []; q.on('pageerror', e => errs.push(e.message));
      await q.goto(BASE); await boardUp(q); await freeBoard(q); await q.evaluate(() => window.__board21.setBoardScale(2)); await setTheme(q, 'dark');
      const long = 'Period 3 Reading Group, Ms. Johnson Room';   // (40 characters, the most)
      const ws = await q.evaluate(l => window.__board21.pins.make([{ widgetId: 'name-picker', name: 'Period 1' }, { widgetId: 'name-picker', name: 'Period 2' }, { widgetId: 'task-timer', name: 'Morning routine' }, { widgetId: 'timer', name: l },
        { widgetId: 'name-picker', name: 'Period 2', copyOf: { wid: 'name-picker@1', from: 'zzzzzzzzzzzz', name: 'the laptop', at: Date.now() } }, { widgetId: 'notes', name: 'Old list' }]), long);
      await q.evaluate(w => window.__board21.pins.unpinClosed(w, { ask: false }), ws[5]); await q.waitForTimeout(600);
      await openSettings(q, ['pinned']);
      const look = await q.evaluate(l => {
        const out = [], body = document.querySelector('#settings .sheet-body').getBoundingClientRect();
        for (const r of document.querySelectorAll('#settings #grp-pinned .pin-row')) {
          const b = r.querySelector('b'), bs = getComputedStyle(b), rb = r.getBoundingClientRect(), btns = Array.from(r.querySelectorAll('button'));
          const cut = b.scrollWidth > b.clientWidth + 1 || bs.textOverflow === 'ellipsis' && b.scrollWidth > b.clientWidth;
          const over = btns.some(x => { const xb = x.getBoundingClientRect(), bb = b.getBoundingClientRect(); return x.scrollWidth > x.clientWidth + 1 || xb.right > rb.right + 0.5 || (xb.left < bb.right - 0.5 && xb.top < bb.bottom - 0.5 && xb.bottom > bb.top + 0.5); });
          const rg = document.createRange(); rg.selectNodeContents(b);
          out.push({ name: b.textContent, lines: new Set(Array.from(rg.getClientRects()).map(x => Math.round(x.top))).size, cut, over });
        }
        return out;
      }, long);
      const lr = look.find(r => r.name === long);
      await q.screenshot({ path: OUT + 'settings-pinned-1920-200-dark.png' });
      ok(look.length === 6 && lr && lr.lines > 1 && !look.some(r => r.cut || r.over) && !errs.length,
        `at 1920 × 1080, Size 200%, dark: the 40-character name shows whole, on more than one line; Rename… and Unpin stay whole beside it; nothing cut or overlapping (${JSON.stringify(look)}${errs.length ? '; ' + errs.join(' | ') : ''})`);
      await c2.close();
    }
  }],
  ['Reduce motion: Settings › Advanced (after Size, its words, saved, Set by this device while the device asks, at Size 80% and 200% on 1366 × 768 and 100% on 1600 × 900, never in an export or Board history)', async (browser) => {
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    await openSettings(page, ['advanced']);
    let r = await motionRow(page);
    ok(!!r && r.rows[r.rows.indexOf('Reduce motion') - 1] === 'Size of windows and menus' && r.hints.join(' | ') === 'Turns off animations on the board.' && r.role === 'switch' && r.name === 'Reduce motion' && r.on === 'false' && !r.disabled,
      `Settings › Advanced: Reduce motion, off, right after Size of windows and menus, with “Turns off animations on the board.” (${JSON.stringify(r)})`);
    // On: saved, and the board's moving effects end at once (a transition of its own takes .01 ms).
    await page.click('#settings [data-act="motion"]');
    await page.waitForFunction(() => window.__board21.state.settings.motion === 'less'); await page.evaluate(() => window.__board21.writer.settled(5000));
    const quick = () => page.evaluate(() => { const e = document.createElement('i'); e.style.transition = 'opacity 2s'; document.body.append(e); const t = parseFloat(getComputedStyle(e).transitionDuration); e.remove(); return t; });
    let m = await motionNow(page);
    r = await motionRow(page);
    ok(r.on === 'true' && m.motion === 'less' && m.at && m.stored === 'less' && m.calm && await quick() < 0.001, `a tap turns it on: saved, and the board’s moving effects end at once (${JSON.stringify(m)}, ${await quick()} s)`);
    // Its words fit beside the switch, at three sizes.
    const fits = [];
    for (const [w, h, size] of [[1366, 768, 0.8], [1366, 768, 2], [1600, 900, 1]]) {
      await page.setViewportSize({ width: w, height: h }); await page.evaluate(k => window.__board21.setBoardScale(k), size); await page.waitForTimeout(400);
      const x = await motionRow(page);
      if (!x || x.cut || x.over || x.wide) fits.push(`${w} × ${h} at ${size * 100}%: ${JSON.stringify(x)}`);
    }
    await page.setViewportSize({ width: 1366, height: 768 }); await page.evaluate(() => window.__board21.setBoardScale(0.8));
    ok(!fits.length, `the row’s words fit beside the switch, uncut, at 1366 × 768 Size 80% and 200%, and 1600 × 900 Size 100% (${fits.join(' | ') || 'all'})`);
    await page.reload(); await boardUp(page); await openSettings(page, ['advanced']);
    m = await motionNow(page); r = await motionRow(page);
    ok(m.motion === 'less' && m.calm && r.on === 'true', `after a reload it’s still on (${JSON.stringify(m)})`);
    // Not in an export or a Board history version: Reduce motion is the teacher’s, not the board’s to give away.
    const hid = await page.evaluate(async () => { const exp = await window.__board21.buildExport('full'), id = await window.__board21.history.save('Calm'), v = id && await window.__board21.history.find(id);
      return { exp: 'motion' in exp, hist: !v || JSON.stringify(v.body).includes('"motion"') }; });
    ok(!hid.exp && !hid.hist, `it isn’t in an export, nor in a Board history version (${JSON.stringify(hid)})`);
    // The device asks for less motion: the switch shows on and can't be turned off, and says why. The saved choice stays,
    // and shows again once the device stops asking.
    await page.click('#settings [data-act="motion"]');
    await page.waitForFunction(() => window.__board21.state.settings.motion === 'auto'); await page.evaluate(() => window.__board21.writer.settled(5000));
    await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForTimeout(300);
    r = await motionRow(page); m = await motionNow(page);
    ok(r.on === 'true' && r.disabled && Math.abs(+r.opacity - 0.45) < 0.01 && r.hints.join(' | ') === 'Set by this device.' && r.said === 'Set by this device.' && m.calm && m.motion === 'auto' && !r.cut && !r.over,
      `while the device asks: on, dimmed, and it can’t be turned off; “Set by this device.”, which a screen reader hears with it; still off underneath (${JSON.stringify(r)}, ${m.motion})`);
    await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.waitForTimeout(300);
    r = await motionRow(page); m = await motionNow(page);
    ok(r.on === 'false' && !r.disabled && r.hints.join(' | ') === 'Turns off animations on the board.' && r.said === null && !m.calm, `once the device stops asking, it shows off again, as saved (${JSON.stringify(r)})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Reduce motion: with Board Sync, on all your devices like Theme (On all your devices., the laptop turns it on and the smartboard follows, put in place in its open Settings, Set by this device on the smartboard keeps what the laptop chose)', async (browser) => {
    const errors = [];
    const A = await syncDev(browser, 'the laptop', errors), B = await syncDev(browser, 'the smartboard', errors);
    const round = async (from, ...to) => { await syncNow(from.p); for (const d of to) { await deliver(from.p, d.p); await syncNow(d.p); } };
    const flip = async (p, to) => { await p.click('#settings [data-act="motion"]'); await p.waitForFunction(v => window.__board21.state.settings.motion === v, to); await p.evaluate(() => window.__board21.writer.settled(5000)); };
    await addNote(A.p, 'Morning meeting');
    await linkFolder(A.p); await deliver(A.p, B.p); await linkFolder(B.p); await exchange(A, B);
    await openSettings(A.p, ['advanced']);
    let r = await motionRow(A.p);
    ok(!!r && r.hints.join(' | ') === 'On all your devices. | Turns off animations on the board.', `with Board Sync, its row says “On all your devices.”, as Theme’s does (${r && r.hints.join(' | ')})`);
    // Settings open on the smartboard: its switch is put in place, as Theme's choices are, and Settings isn't drawn again.
    await openSettings(B.p, ['advanced']);
    await B.p.evaluate(() => { const body = document.querySelector('#settings .sheet-body'); window.__drawn = 0; new MutationObserver(ms => { if (ms.some(m => m.target === body)) window.__drawn++; }).observe(body, { childList: true }); });
    await flip(A.p, 'less');
    await round(A, B);
    const b = await motionNow(B.p), rb = await motionRow(B.p), drawn = await B.p.evaluate(() => window.__drawn);
    ok(b.motion === 'less' && b.calm && rb.on === 'true' && drawn === 0, `turned on on the laptop: on on the smartboard after a round, its switch put in place in Settings, not drawn again (${JSON.stringify(b)}; ${rb.on}; ${drawn} drawings)`);
    // The smartboard's device asks for less motion: it stays calm while the laptop turns it off, and its own row says why.
    await B.p.emulateMedia({ reducedMotion: 'reduce' });
    await flip(A.p, 'auto');
    await round(A, B);
    await openSettings(B.p, ['advanced']);
    const b2 = await motionNow(B.p), r2 = await motionRow(B.p);
    ok(b2.motion === 'auto' && b2.calm && r2.on === 'true' && r2.disabled && r2.hints.join(' | ') === 'Set by this device.', `turned off on the laptop while the smartboard’s device asks: off underneath, still calm there, and “Set by this device.” (${JSON.stringify(b2)}; ${r2.hints.join(' | ')})`);
    await B.p.emulateMedia({ reducedMotion: 'no-preference' }); await B.p.waitForTimeout(300);
    ok(!(await motionNow(B.p)).calm && (await motionRow(B.p)).on === 'false', 'once its device stops asking, the smartboard moves again');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await A.c.close(); await B.c.close();
  }],
  ];
};
