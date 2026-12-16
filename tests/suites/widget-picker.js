// The Widget Picker.
'use strict';
module.exports = T => {
  const {
    fs, path, ROOT, OUT, ok, freeBoard, openSettings, setTheme, lockBoard, unlockBoard, addWin, heard, eventually, boardUp,
    picLook, picOpen, picFile, picMenu, drawPic, copyPic, BASE, hear, setLanguage, frameNamed, contrast, MIC_LISTED
  } = T;
  return [
  ['Widget Picker: icons in line whatever the name, two lines of room, a longer name cut with … (5 and 3 columns, 100–150%, both corners, badges and DEV, 200%, four rows of tiles, a ring in dark mode)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(MIC_LISTED);   // (a microphone, as in most classrooms: the Noise Meter's tile too)
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    // Badges on one-line and two-line names (Notes twice), Developer mode for SDK Playground's DEV tag, and a widget file
    // with a long name of its own (21Board adds “ (test)”), uploaded as in Developer mode.
    for (const id of ['clock', 'notes', 'notes', 'first-then-board', 'task-timer']) await page.evaluate(id => window.__board21.openWidget(id), id);
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]');
    const upload = async (id, name) => {
      fs.writeFileSync(OUT + `long-name-${id}.html`, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${id}</title>
<script type="application/json" id="board21-widget">{"id":"${id}","name":"${name}","window":{"width":400,"height":300}}</script></head><body>${id}</body></html>`);
      await page.setInputFiles('#widget-input', OUT + `long-name-${id}.html`);
      ok(await eventually(() => page.evaluate(k => window.__board21.state.insts.has(k), `dev-${id}:1`)), `a widget file named “${name}” is uploaded and opens`);
      await page.waitForTimeout(800);
    };
    const LONG = 'Fraction Bars and Number Line Explorer', FULL = LONG + ' (test)', LONGS = [FULL];
    await upload('fractions', LONG);
    const openPicker = async (side = 'left', cols) => {
      for (let i = 0; i < 3 && await page.locator('#settings.open, #panel.open').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
      if (await page.locator('#panel.open').count()) await page.click(`.picker-btn.${await page.locator('#panel.open.left').count() ? 'left' : 'right'}`);
      await page.click(`.picker-btn.${side}`); await page.mouse.move(1, 1);
      // (Three columns: what the picker draws where it has least room, set here directly.)
      if (cols) await page.evaluate(c => { const P = document.getElementById('panel'); P.style.setProperty('--cols', String(c)); P.classList.toggle('narrow', c < 5); }, cols);
      await page.evaluate(() => Promise.all(document.getElementById('panel').getAnimations().map(a => a.finished)));
    };
    // Each tile, in the panel's own px (it is drawn at --ui: Settings › Size of windows and menus).
    const tiles = () => page.evaluate(() => {
      const ui = window.__board21.zoom.ui;
      return [...document.querySelectorAll('#panel .widget-tile')].map(t => {
        const r = t.getBoundingClientRect(), i = t.querySelector('.widget-icon').getBoundingClientRect(), s = t.querySelector('.widget-icon + span'), n = s.getBoundingClientRect(), cs = getComputedStyle(s);
        const by = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { up: (i.top - b.top) / ui, past: (b.right - i.right) / ui, before: (i.left - b.left) / ui }; };
        // (Where its words wrap, inside the room its box keeps at the sides for a …)
        const pl = parseFloat(cs.paddingLeft) * ui, pr = parseFloat(cs.paddingRight) * ui;
        return { name: s.textContent, row: Math.round(r.top), icon: i.top, size: Math.max(Math.abs(i.width / ui - 54), Math.abs(i.height / ui - 54)), lines: Math.round(n.height / ui / parseFloat(cs.lineHeight)),
          inside: n.top >= r.top - 0.5 && n.bottom <= r.bottom + 0.5 && n.left + pl >= r.left - 0.5 && n.right - pr <= r.right + 0.5,
          cut: s.scrollHeight > s.clientHeight + 1 || s.scrollWidth > s.clientWidth + 1, clamp: cs.webkitLineClamp === '2' && cs.overflow === 'hidden', clip: cs.overflow !== 'visible',
          badge: by(t.querySelector('.badge')), dev: by(t.querySelector('.devtag')) };
      });
    });
    // Two shots differ by ink: a pixel more than 30 apart, as in inkSides below. (The panel's blurred backdrop can differ
    // by a shade between any two shots, as it does under the bottom-right tile.)
    const inkApart = (a, c) => page.evaluate(async shots => {
      const [A, C] = await Promise.all(shots.map(async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode();
        const v = document.createElement('canvas'); v.width = i.width; v.height = i.height; const g = v.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; }));
      for (let k = 0; k < A.length; k += 4) if (Math.abs(A[k] - C[k]) + Math.abs(A[k + 1] - C[k + 1]) + Math.abs(A[k + 2] - C[k + 2]) > 30) return true;
      return false;
    }, [a.toString('base64'), c.toString('base64')]);
    // Nothing of a name is cut off by its own box (a name cut with … aside): each looks the same drawn without its clip.
    const inkCut = async () => {
      const out = [];
      for (const s of await page.locator('#panel .widget-tile .widget-icon + span').all()) {
        if (await s.evaluate(s => s.scrollHeight > s.clientHeight + 1)) continue;
        const b = await s.boundingBox(), clip = { x: b.x - 4, y: b.y - 4, width: b.width + 8, height: b.height + 8 };
        // Clipped if letting it overflow changes what's drawn, twice: a single difference can be the screenshot's own.
        let cut = true;
        for (let i = 0; i < 2 && cut; i++) {
          const a = await page.screenshot({ clip });
          await s.evaluate(s => { s.style.overflow = 'visible'; });
          const c = await page.screenshot({ clip });
          await s.evaluate(s => { s.style.overflow = ''; });
          cut = await inkApart(a, c);
        }
        if (cut) out.push(await s.textContent());
      }
      return out;
    };
    // Where a name's ink starts and ends, drawn with its clip widened sideways: px past its box's left and right edges (the
    // clip's), so > 0 is ink the clip cuts off. (Chrome draws the … of a centred line it cuts up to half its width past
    // the line's end.) Its text against the same shot with the text taken away.
    const inkSides = async s => {
      await s.evaluate(s => s.scrollIntoView({ block: 'nearest' }));
      const b = await s.boundingBox(), clip = { x: b.x - 20, y: b.y, width: b.width + 40, height: b.height };
      await s.evaluate(s => { s.style.overflow = 'visible'; s.style.clipPath = 'inset(0 -20px)'; });
      const a = (await page.screenshot({ clip })).toString('base64');
      await s.evaluate(s => { s.style.color = 'transparent'; });
      const c = (await page.screenshot({ clip })).toString('base64');
      await s.evaluate(s => { s.style.overflow = s.style.clipPath = s.style.color = ''; });
      const x = await page.evaluate(async shots => {
        const [A, C] = await Promise.all(shots.map(async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode();
          const v = document.createElement('canvas'); v.width = i.width; v.height = i.height; const g = v.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); }));
        let l = A.width, r = 0;
        for (let k = 0; k < A.data.length; k += 4) {
          if (Math.abs(A.data[k] - C.data[k]) + Math.abs(A.data[k + 1] - C.data[k + 1]) + Math.abs(A.data[k + 2] - C.data[k + 2]) > 30) { const p = (k / 4) % A.width; l = Math.min(l, p); r = Math.max(r, p + 1); }
        }
        return { l: l / A.width, r: r / A.width };
      }, [a, c]);
      return { left: 20 - x.l * clip.width, right: x.r * clip.width - 20 - b.width };
    };
    const near = (a, b) => Math.abs(a - b) < 0.6;
    const check = async (where, { ink = false } = {}) => {
      const ts = await tiles(), rows = new Map();
      for (const t of ts) rows.set(t.row, (rows.get(t.row) || []).concat(t));
      const off = [...rows.values()].map(r => Math.max(...r.map(t => t.icon)) - Math.min(...r.map(t => t.icon)));
      const two = ts.filter(t => t.lines === 2).map(t => t.name);
      ok(off.every(d => d < 0.5) && ts.every(t => t.size < 0.5) && two.length > 0,
        `${where}: in every row the icons share one top, all full size, with names on one line and on two (${two.join(', ')}) (rows off by ${off.map(d => d.toFixed(1)).join(', ')} px; icons squeezed: ${ts.filter(t => t.size >= 0.5).map(t => t.name).join(', ') || 'none'})`);
      // Only a name cut to two lines is clipped to its box: a box exactly two lines tall would shave the tails of g and y.
      const bad = ts.filter(t => !t.inside || t.lines > 2 || (t.cut && !(t.clamp && t.lines === 2)) || (t.cut && !LONGS.includes(t.name)) || (!t.cut && t.clip));
      const longs = LONGS.map(n => ts.find(t => t.name === n)), sideways = await page.evaluate(() => { const g = document.querySelector('#panel .panel-widgets'); return g.scrollWidth - g.clientWidth; });
      ok(!bad.length && longs.every(l => l && l.cut && l.clamp && l.lines === 2) && sideways <= 0,
        `${where}: no name runs out of its tile, is cut or is clipped, save ${LONGS.map(n => `“${n}”`).join(' and ')}: two lines and an ellipsis; the tiles don't scroll sideways (${bad.map(t => `${t.name}: ${t.lines} lines${t.inside ? '' : ', out of its tile'}${t.cut ? ', cut' : ''}${t.clip && !t.cut ? ', clipped though it fits' : ''}`).join('; ') || longs.map((l, k) => l ? `${l.lines} lines${l.cut ? ', cut' : ''}${l.clamp ? ' with …' : ''}` : LONGS[k] + ' not there').join('; ')}${sideways > 0 ? `; ${sideways} px sideways` : ''})`);
      const ell = [];
      for (const s of await page.locator('#panel .widget-name').all()) if (await s.evaluate(s => s.scrollHeight > s.clientHeight + 1)) ell.push({ name: await s.textContent(), ...await inkSides(s) });
      const cutEll = ell.filter(e => e.left > 0.5 || e.right > 0.5);
      ok(ell.length === LONGS.length && !cutEll.length,
        `${where}: the … ending a name cut to two lines is drawn whole, inside its box (${ell.map(e => `${e.name}: ink ${e.right > 0.5 ? e.right.toFixed(1) + ' px past its right edge' : e.left > 0.5 ? e.left.toFixed(1) + ' px past its left edge' : `${(-e.left).toFixed(1)} and ${(-e.right).toFixed(1)} px inside`}`).join('; ') || 'none cut'})`);
      const marks = ts.filter(t => (t.badge && !(near(t.badge.up, 9) && near(t.badge.past, 9))) || (t.dev && !(near(t.dev.up, 7) && near(t.dev.before, 13))));
      ok(ts.filter(t => t.badge).length >= 5 && ts.filter(t => t.dev).length >= 2 && !marks.length,
        `${where}: each open-count badge sits 9 px above its icon and 9 px past its right edge, each DEV tag 7 px above and 13 px before it, as on a one-line tile before (${marks.map(t => `${t.name}: ${JSON.stringify(t.badge || t.dev, (k, v) => typeof v === 'number' ? +v.toFixed(1) : v)}`).join('; ') || 'all'})`);
      if (ink) { const cut = await inkCut(); ok(!cut.length, `${where}: no letter of a name is clipped by its box (${cut.join(', ') || 'none'})`); }
    };

    { const style = 'Inter';
      for (const cols of [5, 3]) {
        await openPicker('left', cols === 5 ? 0 : cols);
        ok(await page.evaluate(() => getComputedStyle(document.getElementById('panel')).getPropertyValue('--cols').trim()) === String(cols), `${style}: ${cols} columns`);
        await check(`${style}, ${cols} columns`, { ink: cols === 5 });
        await page.locator('#panel').screenshot({ path: OUT + `widget-picker-${style}-${cols}col.png` });
      }
      // Sizes between, where a box's edges fall between the screen's pixels.
      for (const sc of [1.25, 1.5]) {
        await page.evaluate(sc => window.__board21.setBoardScale(sc), sc); await page.waitForTimeout(300);
        await openPicker('left');
        await check(`${style}, ${sc * 100}%`);
      }
      await page.evaluate(() => window.__board21.setBoardScale(1)); await page.waitForTimeout(300);
    }
    await openPicker('right');
    await check('the right corner’s panel');
    await page.locator('#panel').screenshot({ path: OUT + 'widget-picker-right.png' });
    // 200% on 1366 × 768: the panel is drawn as big as the screen's height allows, and still fits on the screen. Where
    // five columns would need four rows, it has six (since the Zones Check-In, 2026.11.20-1): a teacher's 18 tiles (with
    // the Stopwatch and This or That, and without the Noise Meter, which is Developer mode's for now) are three rows, all
    // in view. Developer mode's 22 are four, and the tiles scroll.
    await page.evaluate(() => window.__board21.setBoardScale(2)); await page.waitForTimeout(300);
    await openPicker('left');
    await check('200%');
    const fitNow = () => page.evaluate(() => { const P = document.getElementById('panel'), g = P.querySelector('.panel-widgets'), r = P.getBoundingClientRect(), c = P.querySelector('.panel-controls').getBoundingClientRect();
      const ts = [...g.querySelectorAll('.widget-tile')];
      return { ui: window.__board21.zoom.ui, top: r.top, bottom: c.bottom, scrolls: g.scrollHeight > g.clientHeight + 1, n: ts.length, rows: new Set(ts.map(t => t.offsetTop)).size }; });
    let fit = await fitNow();
    ok(fit.ui > 1.7 && fit.top >= 0 && fit.bottom <= 768 && (fit.rows <= 3 || fit.scrolls), `at 200% (drawn at ${fit.ui.toFixed(2)}) the whole panel fits on the screen, with Developer mode’s ${fit.n} tiles in ${fit.rows} rows (top ${Math.round(fit.top)}, controls end at ${Math.round(fit.bottom)})`);
    await page.locator('#panel').screenshot({ path: OUT + 'widget-picker-200.png' });
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await openPicker('left');
    fit = await fitNow();
    ok(fit.ui > 1.7 && fit.top >= 0 && fit.bottom <= 768 && fit.n === await page.evaluate(() => window.__board21.catalog().filter(a => !a.devOnly && !a.dev).length) && fit.rows === 3 && !fit.scrolls, `at 200% a teacher’s ${fit.n} tiles, three rows of six, are all in view without scrolling (${fit.rows} rows; top ${Math.round(fit.top)}, controls end at ${Math.round(fit.bottom)})`);
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await page.evaluate(() => window.__board21.setBoardScale(1)); await page.waitForTimeout(300);

    // The full name stays within reach: it is the tile's accessible name (what a screen reader says), with what the widget
    // does as its description, and its tooltip starts with it.
    await openPicker('left');
    const cdp = await ctx.newCDPSession(page);
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
    const heard = [];
    for (const w of await page.evaluate(() => window.__board21.catalog().filter(a => document.querySelector(`#panel [data-widget="${a.id}"]`)).map(a => ({ id: a.id, name: a.name, description: a.description || '' })))) {
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `#panel [data-widget="${w.id}"]` });
      const n = (await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false })).nodes[0];
      const title = await page.getAttribute(`#panel [data-widget="${w.id}"]`, 'title');
      heard.push({ ...w, said: n.name && n.name.value, desc: (n.description && n.description.value) || '', tip: title.split('\n')[0] });
    }
    const wrong = heard.filter(h => h.said !== h.name || h.tip !== h.name || (h.description && h.desc !== h.description));
    ok(heard.length >= 15 && !wrong.length, `every tile's accessible name is its full name, its description what it does, and its tooltip starts with the name (${wrong.map(h => `${h.id}: heard “${h.said}”, described “${h.desc}”, tooltip “${h.tip}”`).join('; ') || heard.length + ' tiles'})`);
    const lt = heard.find(h => h.name === FULL);
    ok(lt && lt.said === FULL && lt.tip === FULL, `the long one too: a screen reader hears “${lt && lt.said}”, and its tooltip says “${lt && lt.tip}”`);

    // Sixteen tiles and more (a second long name: 17 with the Picture): four rows, 104 px apart as before, so the panel
    // fits where it did: at 200% on 1920 × 1080 and 150% on 1280 × 800, without scrolling.
    const LONG2 = 'Supercalifragilisticexpialidocious Spelling';
    await upload('spelling', LONG2); LONGS.push(LONG2 + ' (test)');
    for (const [w, h, sc] of [[1920, 1080, 2], [1280, 800, 1.5]]) {
      await page.setViewportSize({ width: w, height: h }); await page.evaluate(sc => window.__board21.setBoardScale(sc), sc); await page.waitForTimeout(400);
      await openPicker('left');
      const f = await page.evaluate(() => { const P = document.getElementById('panel'), g = P.querySelector('.panel-widgets'), r = P.getBoundingClientRect(), c = P.querySelector('.panel-controls').getBoundingClientRect();
        const ts = [...g.querySelectorAll('.widget-tile')];
        return { n: ts.length, rows: new Set(ts.map(t => Math.round(t.getBoundingClientRect().top))).size, top: r.top, bottom: c.bottom, sh: g.scrollHeight, ch: g.clientHeight }; });
      ok(f.n >= 16 && f.rows === 4 && f.sh <= f.ch + 1 && f.top >= 0 && f.bottom <= h,
        `${f.n} tiles at ${sc * 100}% on ${w} × ${h}: their 4 rows fit without scrolling, the controls on screen (${f.n} tiles, ${f.rows} rows, ${f.sh} of ${f.ch} px; top ${Math.round(f.top)}, controls end at ${Math.round(f.bottom)})`);
      await check(`four rows at ${sc * 100}% on ${w} × ${h}`);
      await page.locator('#panel').screenshot({ path: OUT + `widget-picker-16-${w}x${h}.png` });
    }
    // Each long name's … whole at 1366 × 768.
    await page.setViewportSize({ width: 1366, height: 768 }); await page.evaluate(() => window.__board21.setBoardScale(1)); await page.waitForTimeout(400);
    await openPicker('left');
    await check('four rows, 1366 × 768');
    await page.locator('#panel').screenshot({ path: OUT + 'widget-picker-16.png' });

    // Dark theme: each tile's icon keeps its shadows and gains a faint light ring. Light theme: no ring.
    const icons = () => page.evaluate(() => [...document.querySelectorAll('#panel .widget-tile .widget-icon')].map(i =>
      getComputedStyle(i).boxShadow.split(/,(?![^(]*\))/).map(s => s.trim())));
    const RING = /^rgba\(255, 255, 255, 0\.16\) 0px 0px 0px [\d.]*[1-9][\d.]*px$/, ring = s => RING.test(s);
    for (const sc of [1, 2]) {
      await page.evaluate(sc => window.__board21.setBoardScale(sc), sc); await page.waitForTimeout(300);
      await setTheme(page, 'light'); await openPicker('left'); const light = await icons();
      await setTheme(page, 'dark'); await openPicker('left'); const dark = await icons();
      const off = dark.map((d, k) => ({ d, l: light[k] || [] })).filter(({ d, l }) => d.filter(ring).length !== 1 || d.filter(s => !ring(s)).join() !== l.join() || l.some(ring));
      ok(dark.length >= 16 && dark.length === light.length && !off.length,
        `${sc * 100}%: each tile's icon has a faint light ring in the dark theme and none in the light theme (${off.length ? `${off.length} of ${dark.length} off: light ${JSON.stringify(off[0].l)}, dark ${JSON.stringify(off[0].d)}` : dark.length + ' tiles'})`);
      if (sc === 1) await page.locator('#panel').screenshot({ path: OUT + 'widget-picker-dark.png' });
    }
    await setTheme(page, 'light'); await page.evaluate(() => window.__board21.setBoardScale(1)); await page.waitForTimeout(300);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Widget Picker: its bottom row (Help first where Paste was, closed up to ▦: both corners at 1366 × 768 with one page, and with 12 at Size 50%, 80%, and 200%, every widget in view, six columns at 200%; an iPad, ‹ Page › beside the buttons, and on a row of its own where they need the room; Help opens the Teacher Guide in a new tab; windows locked, with no way to the guide; kiosk, with no Help; a Player showing a picture with no clipboard to read; the README)', async (browser) => {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').replace(/\s+/g, ' ');
    ok(/\| \*\*Paste\*\* \|/.test(readme), 'the README has a Paste row');

    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const openPicker = async side => {
      for (let i = 0; i < 3 && await page.locator('#settings.open, #panel.open').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
      await page.click(`.picker-btn.${side}`); await page.mouse.move(1, 1);
      await page.evaluate(() => Promise.all(document.getElementById('panel').getAnimations().map(a => a.finished)));
    };
    // The bottom row in the open panel: no Paste; Help the first button after ▦, where Paste was, titled Help, its icon
    // drawn as the others are, as close to ▦ as the buttons are to each other, the size of the others and on their row,
    // nothing over it; and the panel on screen, its row not scrolling and clear of the other corner's ▦.
    const where = side => page.evaluate(side => {
      const P = document.getElementById('panel'), grid = P.querySelector('.panel-widgets'), wr = grid.getBoundingClientRect(), tiles = [...grid.querySelectorAll('.widget-tile')];
      const row = P.querySelector('.panel-controls'), ctls = [...row.querySelectorAll('.ctl')].filter(x => x.offsetParent), b = ctls[0];
      if (!b || !ctls[1]) return { there: false };
      const r = b.getBoundingClientRect(), nx = ctls[1].getBoundingClientRect(), sp = row.querySelector('.picker-spacer').getBoundingClientRect();
      const pr = P.getBoundingClientRect(), gear = P.querySelector('[data-ctl="settings"]').getBoundingClientRect();
      const shown = [...row.querySelectorAll('button, .picker-spacer')].filter(x => x.offsetParent), others = shown.filter(x => x !== b).map(x => x.getBoundingClientRect());
      const other = document.querySelector(`.picker-btn.${side === 'left' ? 'right' : 'left'}`).getBoundingClientRect();
      const hit = (a, z) => a.left < z.right - 0.5 && z.left < a.right - 0.5 && a.top < z.bottom - 0.5 && z.top < a.bottom - 0.5;
      const gap = (a, z) => (side === 'left' ? z.left - a.right : a.left - z.right);   // (the right panel's row runs right to left)
      const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), ui = window.__board21.zoom.ui;
      const ink = x => { const s = x && getComputedStyle(x); return s ? [s.width, s.height, s.strokeWidth].join() : ''; };
      return { there: true, paste: [...row.querySelectorAll('[data-ctl="paste"]')].some(x => x.offsetParent), first: b.dataset.ctl, said: [b.title, b.getAttribute('aria-label')].join(' / '),
        icon: !!b.querySelector('svg') && ink(b.querySelector('svg')) === ink(P.querySelector('[data-ctl="settings"] svg')),
        row: Math.abs(r.top - gear.top) < 1 && Math.abs(r.height - gear.height) < 1 && Math.abs(r.width - gear.width) < 1, closed: Math.abs(gap(sp, r) - gap(r, nx)) < 1,
        apart: !others.some(o => hit(r, o)), tappable: !!at && b.contains(at), onScreen: pr.left >= -0.5 && pr.right <= innerWidth + 0.5 && pr.top >= -0.5 && pr.bottom <= innerHeight + 0.5,
        inPanel: r.left >= pr.left && r.right <= pr.right, noScroll: row.scrollWidth <= row.clientWidth + 1 && P.scrollWidth <= P.clientWidth + 1,
        clear: !shown.some(x => hit(x.getBoundingClientRect(), other)), big: r.width >= 44 * ui - 0.5 && r.height >= 44 * ui - 0.5, ui: Math.round(ui * 100) / 100,
        cols: +P.style.getPropertyValue('--cols'), narrow: P.classList.contains('narrow'), seen: tiles.filter(t => { const tr = t.getBoundingClientRect(); return tr.top >= wr.top - 0.5 && tr.bottom <= wr.bottom + 0.5; }).length,
        tiles: tiles.length, tilesScroll: grid.scrollHeight > grid.clientHeight + 1, page: (P.querySelector('.page-ind b') || {}).textContent };
    }, side);
    // The row placed well; and every widget in view, none scrolled out of sight (as on ba52951, before Paste). misplaced
    // says what's wrong, in a few words for the log.
    const PLACED = { icon: 'Help’s icon not drawn as the gear’s', row: 'Help off the row', closed: 'a gap before Help', apart: 'Help over a button', tappable: 'Help covered',
      onScreen: 'the panel off screen', inPanel: 'Help outside the panel', noScroll: 'the row scrolls', clear: 'a button over the other ▦', big: 'Help under 44 px' };
    const misplaced = w => !w.there ? ['no buttons'] : Object.keys(PLACED).filter(k => !w[k]).map(k => PLACED[k]).concat(w.paste ? ['Paste shown'] : [], w.first === 'help' ? [] : [`${w.first} first`],
      w.first !== 'help' || w.said === 'Help / Help' ? [] : [`Help titled “${w.said}”`]);
    const good = w => !misplaced(w).length;
    const allSeen = w => w.tiles >= 16 && w.seen === w.tiles && !w.tilesScroll;
    { const style = 'Inter';
      for (const side of ['left', 'right']) {
        await openPicker(side);
        const w = await where(side);
        ok(good(w) && allSeen(w), `${style}, the ${side} corner: no Paste; Help is the first button after ▦, titled Help, closed up to it, as big as the others and on their row, with nothing over it, the panel on screen and clear of the other ▦, every widget in view (${JSON.stringify(w)})`);
        await page.locator('#panel').screenshot({ path: OUT + `widget-picker-row-${style}-${side}.png` });
      }
    }
    // Help: a tap opens the Teacher Guide in a new tab, with no way back to the board (noopener), and the Widget Picker
    // closes. (Its request is aborted: nothing reaches the Internet.)
    const GUIDE = 'https://static.ccsd21.org/21board/teacherguide/';
    const asked = [];
    await ctx.route(u => u.hostname === 'static.ccsd21.org', r => { asked.push(r.request().url()); return r.abort('internetdisconnected').catch(() => {}); });
    const tabs = []; ctx.on('page', t => tabs.push(t));
    const helpBtn = await page.locator('#panel [data-ctl="help"]').count();
    if (helpBtn) {
      await openPicker('left');
      await page.click('#panel.open [data-ctl="help"]');
      await eventually(async () => tabs.length > 0 && asked.length > 0, 3000);
    }
    const tab = tabs[0], opener = tab ? await tab.evaluate(() => window.opener === null ? 'none' : 'the board').catch(e => 'unreadable: ' + e.message.split('\n')[0]) : '';
    ok(!!tab && asked[0] === GUIDE && opener === 'none' && page.url() === BASE && !await page.locator('#panel.open').count(),
      `Help opens ${GUIDE} in a new tab, with no way back to the board, and the Widget Picker closes (${JSON.stringify({ help: helpBtn, tabs: tabs.length, asked, opener, board: page.url() })})`);
    for (const t of tabs.splice(0)) await t.close();
    // The smallest Size, the default, and the largest, from both corners, with 12 pages (‹ Page 12 of 12 ›: the widest row).
    for (let i = 0; i < 11; i++) await page.evaluate(() => window.__board21.pages.create({ end: true, quiet: true }));
    await page.waitForTimeout(500);
    const SIZES = [0.5, 0.8, 2];
    { const style = 'Inter';
      const bad = [];
      for (const sc of SIZES) {
        await page.evaluate(sc => window.__board21.setBoardScale(sc), sc); await page.waitForTimeout(150);
        for (const side of ['left', 'right']) {
          await openPicker(side);
          const w = await where(side), cols = sc < 1.5 ? 5 : 6;
          // (Sixteen tiles since the Zones Check-In, 2026.11.20-1: from 150% four rows of five don't fit, three of six do.)
          const off = misplaced(w).concat(w.cols === cols ? [] : [`${w.cols} columns`], allSeen(w) ? [] : [`${w.seen} of ${w.tiles} widgets in view${w.tilesScroll ? ', the tiles scroll' : ''}`],
            w.page === '12 of 12' ? [] : [`‹ Page › says “${w.page}”`]);
          if (off.length) bad.push(`${Math.round(sc * 100)}%, ${side}: ${off.join(', ')}`);
        }
      }
      ok(!bad.length, `${style}, Page 12 of 12, at Size 50%, 80%, and 200% from both corners: the row placed well, five columns and six at 200%, and every widget in view (${bad.join('; ') || SIZES.length * 2 + ' cases'})`);
    }
    // Smaller screens: five columns from 600 px of room, as on ba52951, and six where four rows of five don't fit and
    // three of six do. ‹ Page › ends the row of buttons where that row clears the other corner's ▦, else it has a row of
    // its own. (On an iPad Air at 200%, six don't fit beside the other ▦: the fourth row of five is a scroll away. With
    // Help where Paste was, ‹ Page › has a row of its own there and on an iPad upright at 125%, as it had with Paste.)
    for (const [vw, vh, sc, cols, wide, all, what] of [[1180, 820, 2, 5, false, false, 'an iPad Air, Size 200%'],
      [1280, 1024, 2, 6, false, true, '1280 × 1024, Size 200%'], [768, 1024, 1.25, 5, false, true, 'an iPad upright, Size 125%']]) {
      await page.setViewportSize({ width: vw, height: vh }); await page.evaluate(sc => window.__board21.setBoardScale(sc), sc); await page.waitForTimeout(300);
      for (const side of ['left', 'right']) {
        await openPicker(side);
        const w = await where(side);
        ok(good(w) && w.cols === cols && w.narrow === !wide && (!all || allSeen(w)) && w.seen >= 10,
          `${what}, the ${side} corner: ${cols === 6 ? 'six' : 'five'} columns, ‹ Page › ${wide ? 'beside the buttons' : 'on a row of its own'}, the row placed well, ${all ? 'every widget in view' : `${w.seen} of ${w.tiles} widgets in view`} (${JSON.stringify(w)})`);
        if (side === 'left') await page.locator('#panel').screenshot({ path: OUT + `widget-picker-row-${vw}x${vh}-${sc * 100}.png` });
      }
    }
    await page.setViewportSize({ width: 1366, height: 768 }); await page.evaluate(() => window.__board21.setBoardScale(1)); await page.waitForTimeout(300);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);

    // Locked: the Widget Picker doesn't open; Ctrl+V opens no window, and the board says it's locked.
    const wins = id => page.evaluate(id => Array.from(window.__board21.state.insts.keys()).filter(k => k.startsWith(id + ':')), id);
    const toastSays = t => page.locator('.toast', { hasText: t }).count().then(c => c > 0);
    const noToasts = () => page.locator('.toast').evaluateAll(ts => ts.forEach(t => t.remove())).catch(() => {});
    const pic = await drawPic(page, 90, 60, 'image/png');
    await lockBoard(page, 'widgets'); await copyPic(page, pic); await noToasts();
    const n = (await wins('youtube-player')).length;
    await page.click('.picker-btn.left'); await page.waitForTimeout(300);
    ok(!await page.locator('#panel.open').count() && await toastSays('The board is locked.'), 'locked: ▦ opens no Widget Picker, and the board says it’s locked');
    // And no way to the guide: Help isn't shown, no screen reader finds it, and even a script's click on it opens nothing.
    asked.length = 0;
    const lockedHelp = await page.evaluate(() => { const b = document.querySelector('#panel [data-ctl="help"]'); if (b) b.click(); return { there: !!b, shown: !!b && !!b.offsetParent }; });
    await page.waitForTimeout(800);
    const heardHelp = await page.getByRole('button', { name: 'Help', exact: true }).count();
    ok(lockedHelp.there && !lockedHelp.shown && !heardHelp && !tabs.length && !asked.length, `locked: no way to the guide. Help isn’t shown, no screen reader finds it, and a click on it opens nothing (${JSON.stringify({ ...lockedHelp, heard: heardHelp, tabs: tabs.length, asked })})`);
    await page.evaluate(() => { window.__board21.lock.toldAt = 0; }); await noToasts();
    await page.keyboard.press('Control+V'); await page.waitForTimeout(800);
    ok((await wins('youtube-player')).length === n && await toastSays('The board is locked.'), 'and Ctrl+V opens no window: “The board is locked.”');
    await unlockBoard(page);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));

    // No clipboard to read (a browser without navigator.clipboard.read or readText): a Player showing a picture has no
    // Paste link.
    const ctx2 = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx2.addInitScript(() => { if (window.Clipboard) for (const k of ['read', 'readText']) Object.defineProperty(Clipboard.prototype, k, { value: undefined, configurable: true }); });
    const p2 = await ctx2.newPage();
    await p2.goto(BASE); await boardUp(p2);
    const pk = await addWin(p2, 'youtube-player');
    await picOpen(p2, picFile('Frog.png', pic, 'image/png'), pk);
    const pm = await picMenu(p2, pk);
    ok((await picLook(p2, pk)).pic && /^Select file… \| — \| ✓ Whole picture/.test(pm), `where the clipboard can’t be read, a Player showing a picture has no Paste link in its menu (${pm})`);
    await ctx2.close();

    // Kiosk mode: no Paste there either, and no Help (a kiosk can't open a tab).
    const k = await ctx.newPage(); k.on('pageerror', e => errors.push('[kiosk] ' + e.message));
    await k.goto(BASE + '?kiosk=yes'); await boardUp(k);
    await k.click('.picker-btn.left'); await k.waitForTimeout(300);
    const kc = await k.evaluate(() => Array.from(document.querySelectorAll('.panel-controls .ctl')).filter(b => !b.hidden).map(b => b.dataset.ctl));
    ok(kc[0] === 'export' && !kc.includes('paste') && !kc.includes('help'), `kiosk: no Paste, no Help, and Export first (${kc.join(', ')})`);
    await k.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Pinned widgets: Pin…, the Pinned rows, Edit, a tap, Rename…, Unpin, closing, Reset…, a language, a reload, numbers freed at the next start, the picker held still, no pin limit, names, two windows, another page, Lock, a copy’s tile, the narrowest picker, kiosk, a page from another build, the fade and “N more” without pins, and 30 pins: the widgets give way to two rows, then the pins scroll', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    let page = await ctx.newPage();
    const errors = []; const watch = (p, tab) => p.on('pageerror', e => errors.push(`[${tab}] ${e.message}`)); watch(page, 'board');
    await page.goto(BASE); await boardUp(page); await freeBoard(page); await page.evaluate(() => window.__board21.setBoardScale(0.8));
    const B = (f, a, p = page) => p.evaluate(f, a);
    const PIN_N = await B(() => window.__board21.PIN_N);
    const NP = 'name-picker:1';
    const frame = (ik, p = page) => p.frameLocator(`.win[data-ikey="${ik}"] iframe`);
    const status = (ik, p = page) => frame(ik, p).locator('#status').textContent({ timeout: 4000 }).catch(() => '');
    const shows = async (ik, n, p = page) => eventually(async () => (await status(ik, p)) === `${n} of ${n} left`, 6000);
    const pinNames = (wid, p = page) => B(wid => { const x = window.__board21.pins.byWid(wid); return x && x.data && x.data.names ? x.data.names.join(',') : ''; }, wid, p);
    const pinOf = (ik, p = page) => B(ik => { const x = window.__board21.pins.ofWin(ik); return x ? { wid: x.inst.wid, name: x.inst.name, rect: x.inst.rect, ik: x.ik } : null; }, ik, p);
    const keys = (p = page) => B(() => Array.from(window.__board21.state.insts.keys()).sort(), null, p);
    const stored = (p = page) => B(async () => (await window.__board21.store.getAll()).map(r => r.key), null, p);
    const openMenu = async (ik, p = page) => { await p.click(`.win[data-ikey="${ik}"] .win-label`); await p.waitForSelector('#menu.open'); await p.waitForTimeout(150); };
    const menuLabels = (p = page) => B(() => Array.from(document.querySelectorAll('#menu .menu-item')).map(b => (b.querySelector('.label .t') || b.querySelector('.label') || b).textContent.trim()), null, p);
    const closeAll = async (p = page) => { for (let i = 0; i < 3 && await p.locator('#menu.open, #panel.open, #settings.open, #modal.open').count(); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); } };
    const openPicker = async (side = 'left', p = page) => { await closeAll(p); await p.click(`.picker-btn.${side}`); await p.waitForSelector('#panel.open'); await p.evaluate(() => Promise.all(document.getElementById('panel').getAnimations().map(a => a.finished))); await p.waitForTimeout(150); };
    const pinTiles = (p = page) => B(() => Array.from(document.querySelectorAll('#panel [data-pin]')).map(t => ({ wid: t.dataset.pin, name: t.querySelector('.widget-name').textContent, widget: t.hasAttribute('data-widget'), badge: (t.querySelector('.badge') || {}).textContent || '', badgeLabel: t.querySelector('.badge') && t.querySelector('.badge').getAttribute('aria-label'),
      desc: t.getAttribute('aria-description'), no: t.querySelector('.widget-name').getAttribute('translate'), copy: (t.querySelector('.pin-copy') || {}).textContent || '' })), null, p);
    const tapPin = async (name, p = page) => { await p.locator('#panel [data-pin]', { hasText: name }).first().click(); await p.waitForTimeout(1200); };
    // The Pinned header's words and the band under them ('rgb(…)', whatever the color's form).
    const ink = (p = page) => B(() => { const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgb = c => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]}, ${d[1]}, ${d[2]})`; };
      const P = document.getElementById('panel'), c = s => rgb(getComputedStyle(P.querySelector(s)).color); return { band: rgb(getComputedStyle(P.querySelector('.pin-sec')).backgroundColor), title: c('.pin-title'), edit: c('[data-pin-edit]') }; }, null, p);
    const inkSays = k => `“Pinned” ${contrast(k.title, k.band).toFixed(2)}:1, Edit ${contrast(k.edit, k.band).toFixed(2)}:1`;
    const inkOk = k => contrast(k.title, k.band) >= 4.5 && contrast(k.edit, k.band) >= 4.5;
    const pinBox = async (name, p = page) => { await p.waitForSelector('#modal.open input'); await p.fill('#modal.open input', name); await p.click('#modal.open .btn.primary'); await p.waitForTimeout(600); };
    // A Name Picker with Ava, Ben, and Cy.
    await page.evaluate(() => window.__board21.openWidget('name-picker')); await page.waitForTimeout(1000);
    await B(async ik => { const W = window.__board21, v = { names: ['Ava', 'Ben', 'Cy'] }; W.state.data.set(ik, v); await W.writer.put(`data:${W.state.boardId}:${ik}`, 'data', v); W.state.wins.get(ik).reload(); }, NP);
    await shows(NP, 3);

    // 1. Pin… after Language, with the pin icon. The box, the toast, the title.
    await openMenu(NP);
    const rows1 = await menuLabels(), pinIcon = await B(() => { const b = document.querySelector('#menu [data-act="pin"] .icon-slot svg'); return !!b; });
    ok(rows1.indexOf('Pin…') === rows1.indexOf('Language') + 1 && pinIcon, `1. the window menu has Pin…, with the pin icon, right after Language (${rows1.join(' | ')})`);
    await closeAll();
    await openMenu(NP); await page.click('#menu [data-act="pin"]'); await page.waitForSelector('#modal.open input');
    const box = await B(() => { const f = document.querySelector('#modal.open input'); return { v: f.value, all: f.selectionStart === 0 && f.selectionEnd === f.value.length, max: f.maxLength, title: (document.getElementById('modal-title') || {}).textContent }; });
    ok(box.v === 'Picker' && box.all && box.max === 40, `1. the Pin box's field says “Picker”, all of it selected, up to 40 characters (${JSON.stringify(box)})`);
    ok(box.title === 'Pin this widget with its settings?', `1. the Pin box asks “Pin this widget with its settings?” (“${box.title}”)`);
    await hear(page);
    await pinBox('Period 3');
    const p3 = await pinOf(NP);
    const title = await B(ik => { const l = document.querySelector(`.win[data-ikey="${ik}"] .win-label`); return { icon: !!l.querySelector('.pin-icon svg'), name: l.querySelector('.name').textContent, no: l.querySelector('.name').getAttribute('translate'), num: l.querySelector('.num').textContent, aria: l.getAttribute('aria-label') }; }, NP);
    ok((await heard(page)).includes('“Period 3” is pinned to the Widget Picker.') && !!p3 && title.icon && title.name === 'Period 3' && title.no === 'no' && title.num === '' && title.aria === 'Period 3, pinned Picker, window menu',
      `1. Pin: “Period 3” is pinned to the Widget Picker.; the title shows the pin icon and “Period 3”, no number (${JSON.stringify(title)}; ${(await heard(page)).join(' | ')})`);
    const st1 = await stored();
    ok(await shows(NP, 3) && !st1.some(k => /^(data|conf):\d+:name-picker:1$/.test(k)) && st1.some(k => /^pdata:name-picker:\d+$/.test(k)), '1. the window still shows its names, and its own content moved into the pin (no data: or conf: record of its own)');
    const P3 = p3.wid;

    // 2. The Pinned header with Edit, the tile, its badge; the band; the even space.
    await openPicker();
    const t2 = await pinTiles(), sec = await B(() => {
      const P = document.getElementById('panel'), s = P.querySelector('.pin-sec'), e = P.querySelector('[data-pin-edit]'), tile = P.querySelector('[data-pin]'), line = s && s.getBoundingClientRect().bottom, ui = window.__board21.zoom.ui;
      const nm = tile && tile.querySelector('.widget-name'), first = P.querySelector('.tile-grid:not(.pin-rows) .widget-tile .widget-icon');
      const rg = document.createRange(); if (nm) rg.selectNodeContents(nm); const lines = nm ? Array.from(rg.getClientRects()) : [];
      const textBottom = lines.length ? Math.max(...lines.map(r => r.bottom)) : 0;
      const probe = document.body.appendChild(document.createElement('div')); probe.style.background = 'var(--titlebar)'; const tb = getComputedStyle(probe).backgroundColor; probe.remove();
      return { head: !!P.querySelector('.pin-head'), title: (P.querySelector('.pin-title') || {}).textContent, edit: e && e.textContent.trim(), editLabel: e && e.getAttribute('aria-label'), band: s && getComputedStyle(s).backgroundColor, tb,
        above: (line - textBottom) / ui, below: first ? (first.getBoundingClientRect().top - line) / ui : null, npBadge: !!P.querySelector('[data-widget="name-picker"] .badge') };
    });
    ok(sec.head && /Pinned/.test(sec.title || '') && sec.edit === 'Edit' && sec.editLabel === 'Edit pinned widgets', `2. the Pinned header with Edit (${JSON.stringify([sec.title, sec.edit, sec.editLabel])})`);
    ok(t2.length === 1 && t2[0].name === 'Period 3' && t2[0].wid === P3 && !t2[0].widget && t2[0].badge === '1' && t2[0].badgeLabel === '1 open' && t2[0].desc === 'Picker' && t2[0].no === 'no' && !sec.npBadge,
      `2. one tile, “Period 3”, with data-pin and no data-widget, its badge 1 (“1 open”), described as Picker, its name not translated; the Picker tile has no badge (${JSON.stringify(t2)})`);
    ok(sec.band === sec.tb && Math.abs(sec.above - 14) <= 2 && Math.abs(sec.below - 14) <= 2, `2. the band is the title bars' color, and the space from the name to the line and from the line to the first widget icon are each 14 px (${JSON.stringify([sec.band, sec.tb, sec.above, sec.below])})`);
    const k2 = await ink();
    ok(inkOk(k2), `2. “Pinned” and Edit read 4.5:1 or more on the band (light, Blue: ${inkSays(k2)})`);

    // 3. A bigger window; a tap: a second window of it, number from 1000, at the pin's size.
    await closeAll();
    const r0 = await B(ik => window.__board21.state.insts.get(ik).rect, NP);
    await B(([ik, r]) => window.__board21.setRect(ik, Object.assign({}, r, { x: 0, y: 0, w: Math.round(r.w * 1.5), h: Math.round(r.h * 1.5) })), [NP, r0]);   // (in a corner: room for the next at full size)
    await B(ik => window.__board21.pins.setSize(ik), NP); await page.waitForTimeout(400);
    await openPicker(); await tapPin('Period 3');
    const k3 = (await keys()).filter(k => k.startsWith('name-picker:')), second = `name-picker:${await B(() => window.__board21.PIN_N)}`;
    const sz = await B(([ik, wid]) => { const W = window.__board21, r = W.state.insts.get(ik).rect, s = W.zoom ? null : null, sc = W.state.board.scale || 0.8, p = W.pins.byWid(wid).inst.rect; return { w: r.w * sc, h: (r.h - 40) * sc + 40, pw: p.w, ph: p.h }; }, [second, P3]);
    ok(k3.includes(second) && (await pinOf(second) || {}).wid === P3 && await shows(second, 3) && Math.abs(sz.w - sz.pw) <= 2 && Math.abs(sz.h - sz.ph) <= 2,
      `3. a tap on Period 3: a second window of it, ${second}, showing the names, at the pin's size (${k3.join(', ')}; ${JSON.stringify(sz)})`);

    // 4. Close it: removed; Settings › Windows; the tip. A closed window of the pin, as an older release leaves it.
    await page.evaluate(() => { try { localStorage.removeItem('21board-tip-close'); } catch (e) {} });
    await hear(page);
    await B(ik => window.__board21.closeWin(ik), second); await page.waitForTimeout(600);
    await openSettings(page, ['saved']);
    const winRows = await B(() => Array.from(document.querySelectorAll('#settings #grp-saved .inst')).map(r => ({ t: r.querySelector('.meta').textContent, del: !!r.querySelector('[data-act="inst-delete"]') })));
    await closeAll();
    const p3Rows = winRows.filter(r => /Period 3/.test(r.t));   // (the closed 21Sketch from step 1 is listed too)
    ok(!(await keys()).includes(second) && p3Rows.length === 1 && /Pinned · Open/.test(p3Rows[0].t) && !p3Rows[0].del && (await heard(page)).some(t => t.startsWith('“Period 3” closed.')),
      `4. closed: the window is removed; Settings › Windows lists “Period 3 · Pinned · Open” with no Delete; the tip says “Period 3” closed. (${JSON.stringify(winRows)}; ${(await heard(page)).join(' | ')})`);
    await B(([wid, n]) => { const W = window.__board21, ik = 'name-picker:' + (n + 7), v = { widgetId: 'name-picker', n: n + 7, open: false, rect: { x: 700, y: 60, w: 300, h: 300 }, z: 1, maximized: false, createdAt: Date.now(), wid: 'name-picker@' + Date.now(), pin: wid };
      return W.writer.put(`inst:${W.state.boardId}:${ik}`, 'inst', v).then(() => W.rebuildAll()); }, [P3, PIN_N]); await page.waitForTimeout(600);
    await openPicker(); await page.click('#panel [data-widget="name-picker"]'); await page.waitForTimeout(900);
    const k4 = await keys();
    await openPicker(); await tapPin('Period 3');
    const reopened = await B(ik => !!(window.__board21.state.insts.get(ik) || {}).open, `name-picker:${PIN_N + 7}`);
    ok(k4.includes('name-picker:2') && reopened, `4. the Picker tile opens a new regular window, “Picker 2” (1 is still taken), and the Period 3 tile opens the closed one of it (${k4.join(', ')}; ${reopened})`);
    await B(ik => window.__board21.closeWin(ik, { quiet: true }), `name-picker:${PIN_N + 7}`); await page.waitForTimeout(400);

    // 5. Another page: Period 3 there, a name added, back on page 1.
    const page1 = await B(() => window.__board21.state.boardId);
    await B(async () => { await window.__board21.pages.create(); }); await page.waitForTimeout(800);
    await openPicker(); await tapPin('Period 3');
    const onP2 = (await keys()).find(k => k.startsWith('name-picker:'));
    const ok5a = await shows(onP2, 3);
    await page.click(`.win[data-ikey="${onP2}"] .win-label`); await page.click('#menu [data-id="edit"]');
    await frame(onP2).locator('#list').fill('Ava\nBen\nCy\nDee'); await frame(onP2).locator('#done').click(); await page.waitForTimeout(800);
    const page2 = await B(() => window.__board21.state.boardId);
    await B(b => window.__board21.pages.go(b), page1); await page.waitForTimeout(1000);
    ok(ok5a && await shows(NP, 4), '5. on another page Period 3 opens with the names; a name added there shows back on page 1');

    // 6. Language: the other window of it starts again in Spanish, and a new one opens in Spanish.
    await openPicker(); await tapPin('Period 3');
    const twin = (await keys()).filter(k => k.startsWith('name-picker:') && k !== NP && k !== 'name-picker:2').pop();
    await setLanguage(page, NP, 'es');
    const esTwin = await eventually(async () => { const f = frameNamed(page, twin); return !!f && /;es$/.test(f.name()); }, 10000);
    await openPicker(); await tapPin('Period 3');
    const third = (await keys()).filter(k => k.startsWith('name-picker:') && ![NP, 'name-picker:2', twin].includes(k)).pop();
    const esNew = await eventually(async () => { const f = frameNamed(page, third); return !!f && /;es$/.test(f.name()); }, 10000);
    ok(esTwin && esNew, `6. Español on one window of Period 3: the other on the page starts again in it, and a new one from the tile opens in it (${esTwin}, ${esNew})`);
    await B(ik => window.__board21.closeWin(ik, { quiet: true }), third); await page.waitForTimeout(300);
    await setLanguage(page, NP, 'en');

    // 7. Numbers: nothing moves while another tab is open; freed at the next start with one tab.
    const p2 = await ctx.newPage(); watch(p2, 'second tab'); await p2.goto(BASE); await boardUp(p2);
    await page.reload(); await boardUp(page);
    const still = (await pinOf(NP) || {}).wid === P3;
    await p2.close(); await page.reload(); await boardUp(page);
    const k7 = await keys(), moved = k7.filter(k => k.startsWith('name-picker:') && +k.split(':')[1] >= PIN_N);
    const p3title = moved.length && await B(ik => document.querySelector(`.win[data-ikey="${ik}"] .win-label .name`).textContent, moved[0]);
    await openPicker(); await page.click('#panel [data-widget="name-picker"]'); await page.waitForTimeout(900);
    const k7b = await keys();
    ok(still && !k7.includes(NP) && moved.length === 2 && p3title === 'Period 3' && k7.includes('name-picker:2') && k7b.includes(NP) && await shows(moved[0], 4),
      `7. with a second tab open nothing moves; at the next start alone, Period 3's windows take numbers from ${PIN_N}, still titled Period 3; Picker 2 stays 2, and the tile opens “Picker” (number 1) (${still}; ${k7.join(', ')}; ${k7b.join(', ')})`);
    await B(() => window.__board21.closeWin('name-picker:1', { quiet: true })); await page.waitForTimeout(400);
    const P3ik = moved[0];
    // Two tabs starting at once.
    await openMenu('name-picker:2'); await page.click('#menu [data-act="pin"]'); await pinBox('Race');
    const race = (await pinOf('name-picker:2')).wid;
    await page.close();
    const [a, b] = await Promise.all([0, 1].map(async i => { const p = await ctx.newPage(); watch(p, 'start ' + i); await p.goto(BASE); await boardUp(p); return p; }));
    await a.waitForTimeout(800);
    const wids = await B(async () => { const all = (await window.__board21.store.getAll()).filter(r => /^inst:/.test(r.key)).map(r => r.value.wid); return all.length === new Set(all).size; }, null, a);
    const raceIn = async p => (await B(w => Array.from(window.__board21.state.insts.entries()).filter(([, i]) => i.pin === w).map(([k]) => k), race, p));
    const ra = await raceIn(a), rb = await raceIn(b);
    ok(wids && ra.length === 1 && rb.length === 1 && ra[0] === rb[0], `7. two tabs starting at once: every window's wid once in the store, and Race's window once in each tab, under the same key (${ra} / ${rb})`);
    await b.close();
    const held = await ctx.newPage(); watch(held, 'held');
    await held.addInitScript(() => { try { if (sessionStorage.getItem('b21-held')) return; sessionStorage.setItem('b21-held', '1'); } catch (e) { /* first load only */ } window.__b21TidyHold = new Promise(r => { window.__b21TidyGo = r; }); });   // (its first start only, not a reload)
    await a.close();
    const later = await ctx.newPage(); watch(later, 'later');
    const go1 = held.goto(BASE);
    await held.waitForFunction(() => typeof window.__b21TidyGo === 'function', null, { timeout: 10000 }).catch(() => {});
    await held.waitForTimeout(500);
    const go2 = later.goto(BASE); await later.waitForTimeout(1500);
    const drawnEarly = await later.evaluate(() => !!(window.__board21 && window.__board21.store.loaded)).catch(() => false);
    await held.evaluate(() => window.__b21TidyGo && window.__b21TidyGo());
    await go1; await go2; await boardUp(held); await boardUp(later);
    const rh = await raceIn(held), rl = await raceIn(later);
    ok(!drawnEarly && rh.length === 1 && rl.length === 1 && rh[0] === rl[0] && +rh[0].split(':')[1] >= PIN_N, `7. a tab starting while another's start is held draws the board only after it, and both show Race once under its new key (${drawnEarly}; ${rh} / ${rl})`);
    await later.close(); page = held;
    await openMenu(rh[0]); await page.click('#menu [data-act="unpin"]'); await page.waitForTimeout(500);
    // An orphan: a window whose pin isn't here, numbered from 1000, takes one below at the next start.
    await B(n => { const W = window.__board21, ik = 'name-picker:' + (n + 1); return W.writer.put(`inst:${W.state.boardId}:${ik}`, 'inst', { widgetId: 'name-picker', n: n + 1, open: true, rect: { x: 600, y: 300, w: 300, h: 300 }, z: 3, maximized: false, createdAt: Date.now(), wid: 'name-picker@' + (Date.now() + 1), pin: 'name-picker@1' }); }, PIN_N);
    await page.reload(); await boardUp(page);
    const orphan = await B(() => Array.from(window.__board21.state.insts.entries()).filter(([, i]) => i.pin === 'name-picker@1').map(([k]) => +k.split(':')[1]));
    ok(orphan.length === 1 && orphan[0] < PIN_N, `7. an orphan from ${PIN_N} takes a number below it at the next start (${orphan})`);
    await B(n => window.__board21.deleteInstance('name-picker:' + n, { history: false }), orphan[0]); await page.waitForTimeout(300);

    // 8. Rename…; a name in use; Tab and Enter; 40 characters.
    await openMenu(P3ik); await page.click('#menu [data-act="pin-rename"]'); await pinBox('Period 4');
    await openPicker();
    const t8 = await pinTiles(); await closeAll();
    const n8 = await B(ik => document.querySelector(`.win[data-ikey="${ik}"] .win-label .name`).textContent, P3ik);
    ok(n8 === 'Period 4' && t8.some(t => t.name === 'Period 4'), `8. Rename… “Period 4”: the title and the tile change (${n8}; ${t8.map(t => t.name)})`);
    await openPicker(); await page.click('#panel [data-widget="name-picker"]'); await page.waitForTimeout(900);
    const plain = (await keys()).find(k => k.startsWith('name-picker:') && +k.split(':')[1] < PIN_N && !k.endsWith(':2'));
    await openMenu(plain); await page.click('#menu [data-act="pin"]'); await page.waitForSelector('#modal.open input');
    await page.fill('#modal.open input', 'period 4'); await page.waitForTimeout(200);
    const dup = await B(() => { const f = document.querySelector('#modal.open input'), b = document.querySelector('#modal.open .btn.primary'), n = document.getElementById('pin-note'); return { dis: b.disabled, note: n && !n.hidden ? n.textContent : '', live: n && n.getAttribute('aria-live'), by: f.getAttribute('aria-describedby') }; });
    const look8 = await B(() => { const n = document.getElementById('pin-note'), m = document.querySelector('#modal.open .modal-card p, #modal.open .modal-card label'), a = document.querySelector('#modal.open .modal-actions'), probe = document.body.appendChild(document.createElement('i')); probe.style.color = 'var(--danger)'; const red = getComputedStyle(probe).color; probe.remove();
      return { size: parseFloat(getComputedStyle(n).fontSize), body: parseFloat(getComputedStyle(m).fontSize), color: getComputedStyle(n).color, red, gap: a.getBoundingClientRect().top - n.getBoundingClientRect().bottom }; });
    await page.focus('#modal.open input'); await page.keyboard.press('Tab');
    const tabbed = await B(() => document.activeElement && document.activeElement.textContent.trim());
    await page.focus('#modal.open input'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    const stillOpen = await page.locator('#modal.open').count();
    await page.fill('#modal.open input', ''); await page.type('#modal.open input', 'x'.repeat(41));
    const len = await B(() => document.querySelector('#modal.open input').value.length);
    await page.click('#modal.open .btn:not(.primary)'); await page.waitForTimeout(200);
    ok(dup.dis && dup.note === 'A pin already has that name.' && dup.live === 'polite' && dup.by === 'pin-note' && tabbed !== 'Pin' && stillOpen === 1 && len === 40,
      `8. a name in use: Pin is disabled, the note says “A pin already has that name.” (aria-live polite, the field's description); Tab skips Pin; Enter does nothing; a 41st character can't be typed (${JSON.stringify(dup)}; ${tabbed}; ${stillOpen}; ${len})`);
    ok(look8.size < look8.body && look8.color === look8.red && look8.gap > 0, `8. the note is smaller than the box's words, red, and set apart from the buttons (${JSON.stringify(look8)})`);

    // 9. The picker held still while open.
    const p9 = await ctx.newPage(); watch(p9, 'second tab'); await p9.goto(BASE); await boardUp(p9);
    await openPicker();
    const t9 = await pinTiles(), before9 = JSON.stringify(t9.map(t => t.name));
    await B(async () => { const P = window.__board21.pins; await P.make([{ widgetId: 'notes', name: 'Extra' }]); });
    const p4 = await pinOf(P3ik);
    await B(wid => window.__board21.pins.rename(window.__board21.pins.byWid(wid), 'Period 5'), p4.wid);
    await page.waitForTimeout(600);
    const during = JSON.stringify((await pinTiles()).map(t => t.name));
    await p9.evaluate(wid => { const W = window.__board21, x = W.pins.byWid(wid); return x && W.pins.open(wid, { side: 'left' }); }, p4.wid); await page.waitForTimeout(1200);
    const badge9 = (await pinTiles()).find(t => t.wid === p4.wid);
    await closeAll(); await openPicker();
    const after9 = (await pinTiles()).map(t => t.name);
    ok(during === before9 && badge9 && +badge9.badge === +(t9.find(t => t.wid === p4.wid) || {}).badge + 1 && after9.includes('Extra') && after9.includes('Period 5'), `9. while the picker is open its pinned tiles stay as they were, the badge still updates; reopened, “Extra” and “Period 5” show (${before9} → ${during}; badge ${badge9 && badge9.badge}; ${after9})`);
    const extra = await B(() => window.__board21.pins.shown().find(p => p.inst.name === 'Extra').inst.wid);
    await B(wid => { const W = window.__board21, x = W.pins.byWid(wid); return Promise.all(['pin', 'pdata', 'pconf'].map(k => W.writer.del(`${k}:${x.ik}`))).then(() => W.rebuildAll()); }, extra); await page.waitForTimeout(600);
    await hear(page); await tapPin('Extra');
    ok(!await page.locator('#panel.open').count() && (await heard(page)).includes('“Extra” was unpinned.'), `9. a tap on a pin removed meanwhile closes the picker and says “Extra” was unpinned. (${(await heard(page)).join(' | ')})`);
    await B(wid => window.__board21.pins.rename(window.__board21.pins.byWid(wid), 'Period 4'), p4.wid); await page.waitForTimeout(300);
    await p9.close();

    // 10. Reset… on Period 4.
    await openMenu(P3ik); await page.click('#menu [data-act="reset"]'); await page.waitForTimeout(200);
    const ask = await B(() => document.querySelector('#menu .menu-confirm').textContent);
    await hear(page); await page.click('#menu [data-act="reset-yes"]'); await page.waitForTimeout(1500);
    const cleared = await pinNames(p4.wid);
    const undo = page.locator('.toast', { hasText: 'was reset.' }).locator('button', { hasText: 'Undo' });
    await undo.click(); await page.waitForTimeout(2000);
    ok(/^Reset “Period 4”\?/.test(ask) && /This clears everything you did in it\./.test(ask) && cleared === '' && (await heard(page)).some(t => t.startsWith('“Period 4” was reset.')) && await pinNames(p4.wid) === 'Ava,Ben,Cy,Dee',
      `10. Reset…: “Reset “Period 4”?”, “This clears everything you did in it.”; Reset clears it; Undo brings it back (${ask}; ${cleared}; ${await pinNames(p4.wid)})`);

    // 11. Unpin from one window: no question; the others close; Undo; what was typed after it stays.
    const allWins = wid => B(async wid => (await window.__board21.store.getAll()).filter(r => /^inst:/.test(r.key) && r.value && r.value.pin === wid).length, wid), n11 = await allWins(p4.wid);
    await hear(page);
    await openMenu(P3ik); await page.click('#menu [data-act="unpin"]'); await page.waitForTimeout(800);
    const said11 = (await heard(page)).find(t => t.startsWith('“Period 4” is unpinned.')) || '';
    const kept = await B(ik => { const i = window.__board21.state.insts.get(ik); return i && !i.pin && document.querySelector(`.win[data-ikey="${ik}"] .win-label .name`).textContent; }, P3ik);
    await openPicker(); const noSec = !await page.locator('#panel .pin-sec').count(); await closeAll();
    await openSettings(page); const noGroup = !await page.locator('#settings [data-act="group"][data-val="pinned"]').count(); await closeAll();
    const noEntry = !(await stored()).some(k => k.startsWith('unpinned:'));
    ok(/Its other windows closed\.$/.test(said11) && kept === 'Picker' && noSec && noGroup && noEntry && await allWins(p4.wid) === 0 && n11 > 2,
      `11. Unpin from a window: no question, “${said11}”; the window stays, titled Picker; the Pinned section and Settings' Pinned group are gone; nothing in Recently unpinned (${kept}; ${noSec}, ${noGroup}, ${noEntry})`);
    await page.click(`.win[data-ikey="${P3ik}"] .win-label`); await page.click('#menu [data-id="edit"]');
    await frame(P3ik).locator('#list').fill('Ava\nBen\nCy\nDee\nEli'); await frame(P3ik).locator('#done').click(); await page.waitForTimeout(800);
    await page.locator('.toast', { hasText: 'is unpinned.' }).locator('button', { hasText: 'Undo' }).click(); await page.waitForTimeout(1500);
    const back11 = await allWins(p4.wid);
    ok(back11 === n11 && /Eli/.test(await pinNames(p4.wid)), `11. Undo: the pin and its windows are back, on both pages, with the name typed after Unpin (${back11} of ${n11}; ${await pinNames(p4.wid)})`);

    // 12. Edit from the right: Settings opens on the right at Pinned, its column beside the list, with the keyboard on it.
    await openPicker('right'); await page.click('#panel [data-pin-edit]'); await page.waitForTimeout(600);
    const ed = await B(() => { const s = document.getElementById('settings'), g = s.querySelector('[data-act="group"][data-val="pinned"]'), d = document.getElementById('grp-pinned'); if (!g || !d) return null;
      const r = g.getBoundingClientRect(), b = s.querySelector('.sheet-body').getBoundingClientRect(), c = d.closest('[role="group"]');
      return { right: s.classList.contains('right'), open: g.getAttribute('aria-expanded'), inView: r.top >= b.top - 1 && r.bottom <= b.bottom + 1, panel: document.getElementById('panel').classList.contains('open'),
        beside: !d.hidden && !!c && Math.abs(c.getBoundingClientRect().right - b.left) <= 1, keys: c.contains(document.activeElement) }; });
    ok(ed && ed.right && ed.open === 'true' && ed.inView && !ed.panel && ed.beside && ed.keys, `12. Edit: the picker closes, and Settings opens on the right with Pinned’s row in view and its column beside the list, the keyboard on it (${JSON.stringify(ed)})`);
    await closeAll();

    // 13. A copy pin's tile.
    const cw = (await B(() => window.__board21.pins.make([{ widgetId: 'notes', name: 'Spelling', copyOf: { wid: 'notes@1', from: 'zzzzzzzzzzzz', name: 'the laptop', at: Date.now() } }])))[0];
    await openPicker();
    const ct = (await pinTiles()).find(t => t.wid === cw);
    ok(ct && /^Copy · /.test(ct.copy) && /^Notes, the laptop’s version from /.test(ct.desc || ''), `13. a copy pin's tile: its second line starts “Copy · ”, and it is described as that version (${JSON.stringify(ct)})`);
    await closeAll();
    await B(wid => { const W = window.__board21, x = W.pins.byWid(wid); return Promise.all(['pin', 'pdata', 'pconf'].map(k => W.writer.del(`${k}:${x.ik}`))).then(() => W.rebuildAll()); }, cw); await page.waitForTimeout(500);

    // 14. No limit: with 18 pins, Pin… on another window is a normal row, and it makes pin 19. Six columns.
    await B(() => window.__board21.pins.make(Array.from({ length: 16 }, (_, i) => ({ widgetId: ['timer', 'notes', 'dice', 'task-timer'][i % 4], name: 'Pin ' + (i + 2) })))); await page.waitForTimeout(500);
    await openPicker(); await page.click('#panel [data-widget="notes"]'); await page.waitForTimeout(900);
    const notes = (await keys()).filter(k => k.startsWith('notes:') && +k.split(':')[1] < PIN_N).pop();
    await openMenu(notes); await page.click('#menu [data-act="pin"]'); await pinBox('Pin 18');
    await openPicker(); await page.click('#panel [data-widget="dice"]'); await page.waitForTimeout(900);
    const dice = (await keys()).filter(k => k.startsWith('dice:') && +k.split(':')[1] < PIN_N).pop();
    const n18 = await B(() => window.__board21.pins.shown().length);
    await openMenu(dice);
    const row14 = await B(() => { const b = document.querySelector('#menu [data-act="pin"]'); return { there: !!b, dis: b && (b.disabled || b.getAttribute('aria-disabled') === 'true') }; });
    if (row14.there) { await page.click('#menu [data-act="pin"]'); await pinBox('Pin 19'); }
    await openPicker();
    const rows14 = await B(() => { const ts = Array.from(document.querySelectorAll('#panel .pin-rows [data-pin]')); return { n: ts.length, lefts: new Set(ts.map(t => Math.round(t.getBoundingClientRect().left))).size, cols: document.getElementById('panel').style.getPropertyValue('--cols') }; });
    await page.screenshot({ path: OUT + 'pinned-19-1366.png' });
    await closeAll();
    ok(n18 === 18 && row14.there && !row14.dis && !!await pinOf(dice) && rows14.n === 19 && rows14.cols === '6' && rows14.lefts === 6,
      `14. with 18 pins, Pin… on another window is a normal row, and it makes pin 19; the picker shows 19 pins in six columns (${n18}; ${JSON.stringify(row14)}; ${JSON.stringify(rows14)})`);

    // 15. Lock: no Pin… or Unpin rows; ▦ doesn't open.
    await lockBoard(page);
    await openMenu(dice); const locked = await menuLabels(); await closeAll();
    await page.click('.picker-btn.left'); await page.waitForTimeout(300);
    ok(!locked.includes('Pin…') && !locked.includes('Unpin') && !await page.locator('#panel.open').count(), `15. locked: no Pin… or Unpin rows, and ▦ doesn't open (${locked.join(' | ')})`);
    await unlockBoard(page);

    // 16. The second size, with the 19 pins: the pins and the widgets each scroll, with their own fade and pill.
    await page.setViewportSize({ width: 1920, height: 1080 }); await page.evaluate(() => window.__board21.setBoardScale(2)); await setTheme(page, 'dark');
    await openPicker();
    // A list and its pill: the pins (.pin-rows) or the widgets, in the panel's own px. all: the tiles area scrolls. side: how far the panel, or a list that scrolls, reaches past its edge.
    const LISTS = { pins: ['.pin-rows', '.pin-below.pins'], widgets: ['.pin-sec + .tile-grid', '.pin-below:not(.pins)'] };
    const fade = (which, p = page) => B(([ls, ps]) => { const P = document.getElementById('panel'), g = P.querySelector(ls), pill = P.querySelector(ps), m = getComputedStyle(g).webkitMaskImage || getComputedStyle(g).maskImage;
      const all = P.querySelector('.panel-widgets'), side = Math.max(...[P, ...[all, ...P.querySelectorAll('.tile-grid')].filter(e => getComputedStyle(e).overflowX !== 'visible')].map(e => e.scrollWidth - e.clientWidth), document.documentElement.scrollWidth - innerWidth);
      return { cols: P.style.getPropertyValue('--cols'), h: g.clientHeight, scrolls: g.scrollHeight > g.clientHeight + 1, all: all.scrollHeight > all.clientHeight + 1, side, top: g.scrollTop, mask: m, below: g.classList.contains('more-below'), above: g.classList.contains('more-above'), pill: pill && !pill.hidden ? pill.textContent.trim() : '', label: pill && pill.getAttribute('aria-label') }; }, LISTS[which], p);
    const k16 = await ink();
    await page.screenshot({ path: OUT + 'pinned-1920-200-dark.png' });
    for (const which of ['pins', 'widgets']) {
      const f16 = await fade(which), other = await fade(which === 'pins' ? 'widgets' : 'pins');
      const n16 = +((f16.pill.match(/^(\d+) more/) || [])[1] || 0);
      const tap = async () => { if ((await fade(which)).pill) await page.click('#panel ' + LISTS[which][1]); await page.waitForTimeout(700); };
      await tap();
      const f16b = await fade(which), still = (await fade(which === 'pins' ? 'widgets' : 'pins')).top === other.top;
      for (let i = 0; i < 8 && (await fade(which)).pill; i++) await tap();
      const f16c = await fade(which);
      ok(f16.cols === '6' && f16.scrolls && !f16.all && f16.below && /gradient/.test(f16.mask || '') && n16 >= 1 && f16.label === `Show ${n16} more` && f16b.top > 0 && still && f16c.above && !f16c.pill && f16c.side <= 0,
        `16. 1920 × 1080 at 200%, the ${which}: six across; they scroll on their own with the bottom fade and the “${f16.pill}” pill (${f16.label}); its tap scrolls them, and only them; at the end the top fade and no pill; nothing cut sideways (${JSON.stringify([f16, f16b.top, still, f16c])})`);
    }
    ok(inkOk(k16), `16. “Pinned” and Edit read 4.5:1 or more on the band (dark, Blue: ${inkSays(k16)})`);
    await closeAll();

    // 17. The narrowest picker: four columns (the panel's zoom keeps 520 px of room, so three never come at a real size).
    await page.setViewportSize({ width: 768, height: 1024 }); await setTheme(page, 'light');
    await openSettings(page);   // (a pale custom accent)
    await page.locator('#set-accent-custom').evaluate(el => { el.value = '#facc15'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.waitForTimeout(400); await closeAll();
    await openPicker();
    const k17 = await ink();
    const f17 = await B(() => { const P = document.getElementById('panel'), g = P.querySelector('.panel-widgets'), h = P.querySelector('.pin-head'), e = P.querySelector('[data-pin-edit]'), pill = P.querySelector('.pin-below');
      const rg = document.createRange(); rg.selectNodeContents(e); const tw = rg.getBoundingClientRect().width;
      const eb = e.getBoundingClientRect(), hb = h.getBoundingClientRect(); return { cols: P.style.getPropertyValue('--cols'), side: g.scrollWidth - g.clientWidth, head: eb.right <= hb.right + 0.5 && eb.left >= hb.left - 0.5 && tw <= eb.width, pill: pill && !pill.hidden }; });
    console.log(`  (the narrowest at 768 × 1024, Size 200%: --cols ${f17.cols})`);
    ok(+f17.cols <= 4 && f17.side <= 0 && f17.head && f17.pill, `17. the narrowest picker: no tile cut off sideways, the header and Edit whole, and the pill shows (${JSON.stringify(f17)})`);
    ok(inkOk(k17), `17. “Pinned” and Edit read 4.5:1 or more on the band (light, a pale yellow of the teacher's own: ${inkSays(k17)})`);
    await closeAll();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();

    // 18. Kiosk: the Pinned section and Edit; a tap opens it.
    {
      const kc = await browser.newContext({ viewport: { width: 1366, height: 768 } }), k = await kc.newPage(); watch(k, 'kiosk');
      await k.goto(BASE + '?kiosk=yes'); await boardUp(k); await freeBoard(k); await k.evaluate(() => window.__board21.setBoardScale(0.8));
      await k.evaluate(() => window.__board21.pins.make([{ widgetId: 'notes', name: 'Kiosk notes' }])); await k.waitForTimeout(400);
      await k.click('.picker-btn.left'); await k.waitForSelector('#panel.open'); await k.waitForTimeout(300);
      const kk = await k.evaluate(() => ({ sec: !!document.querySelector('#panel .pin-sec'), edit: !!document.querySelector('#panel [data-pin-edit]') }));
      await k.locator('#panel [data-pin]').first().click(); await k.waitForTimeout(900);
      const opened = await k.evaluate(() => Array.from(window.__board21.state.insts.values()).some(i => i.pin));
      ok(kk.sec && kk.edit && opened, `18. kiosk: the Pinned section and Edit show, and a tap opens the pin (${JSON.stringify(kk)}, ${opened})`);
      await kc.close();
    }
    // 19. A page from another build: no new CSS, no pill.
    {
      const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
      const a = html.indexOf('/* Pinned widgets'), btn = /\s*<button class="pin-below"[^>]*>[\s\S]*?<\/button>/.exec(html);
      if (a < 0 || !btn) throw new Error('index.html: the Pinned widgets CSS block or the pill button isn’t there');
      const end = html.indexOf('/*', a + 2), old = (html.slice(0, a) + html.slice(end)).replace(btn[0], '');
      const oc = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await oc.route(BASE, r => r.fulfill({ status: 200, contentType: 'text/html', body: old }));
      const o = await oc.newPage(); const errs = []; o.on('pageerror', e => errs.push(e.message));
      await o.goto(BASE); await boardUp(o); await freeBoard(o); await o.evaluate(() => window.__board21.setBoardScale(0.8));
      await o.evaluate(() => window.__board21.pins.make([{ widgetId: 'notes', name: 'Old page' }])); await o.waitForTimeout(400);
      await o.click('.picker-btn.left'); await o.waitForSelector('#panel.open'); await o.waitForTimeout(300);
      const op = await o.evaluate(() => { const g = document.querySelector('#panel .panel-widgets'), ts = Array.from(g.querySelectorAll('.widget-tile')), lefts = Array.from(new Set(ts.map(t => Math.round(t.getBoundingClientRect().left))));
        return { first: ts[0] && ts[0].hasAttribute('data-pin'), sec: !!document.querySelector('#panel .pin-sec'), cols: lefts.length, direct: ts[0] && ts[0].parentElement === g }; });
      await o.locator('#panel [data-pin]').first().click(); await o.waitForTimeout(900);
      const oo = await o.evaluate(() => Array.from(window.__board21.state.insts.values()).some(i => i.pin));
      ok(!errs.length && op.first && op.direct && !op.sec && op.cols === 5 && oo, `19. a page from another build: no error, the pinned tile first in the tiles, no Pinned section, five columns, and a tap opens it (${JSON.stringify(op)}; ${errs.join(' | ')})`);
      await oc.close();
    }
    // 20. Without pins: no fade or pill where it fits; where it scrolls, the fade and the pill.
    {
      const nc = await browser.newContext({ viewport: { width: 1366, height: 768 } }), n = await nc.newPage(); watch(n, 'no pins');
      await n.goto(BASE); await boardUp(n); await freeBoard(n); await n.evaluate(() => window.__board21.setBoardScale(0.8));
      const look = () => n.evaluate(() => { const P = document.getElementById('panel'), g = P.querySelector('.panel-widgets'), pill = P.querySelector('.pin-below');
        return { scrolls: g.scrollHeight > g.clientHeight + 1, below: g.classList.contains('more-below'), above: g.classList.contains('more-above'), top: g.scrollTop, pill: pill && !pill.hidden ? pill.textContent.trim() : '', label: pill && pill.getAttribute('aria-label') }; });
      await n.click('.picker-btn.left'); await n.waitForSelector('#panel.open'); await n.waitForTimeout(300);
      const a1 = await look(); await n.keyboard.press('Escape');
      await n.setViewportSize({ width: 1024, height: 768 }); await n.evaluate(() => window.__board21.setBoardScale(2)); await n.waitForTimeout(300);
      await n.click('.picker-btn.left'); await n.waitForSelector('#panel.open'); await n.waitForTimeout(300);
      const a2 = await look(), nn = +((a2.pill.match(/^(\d+) more/) || [])[1] || 0);
      console.log(`  (without pins the picker scrolls at 1024 × 768, Size 200%: ${a2.scrolls})`);
      await n.screenshot({ path: OUT + 'picker-nopins-scrolls.png' });
      for (let i = 0; i < 6 && (await look()).pill; i++) { await n.click('#panel .pin-below'); await n.waitForTimeout(700); }
      const a3 = await look();
      ok(!a1.scrolls && !a1.below && !a1.pill && a2.scrolls && a2.below && nn >= 1 && a2.label === `Show ${nn} more` && a3.top > 0 && a3.above && !a3.pill,
        `20. without pins: at 1366 × 768 no fade and no pill; at 1024 × 768, Size 200%, the bottom fade and “${a2.pill}”; taps scroll; at the end the top fade and no pill (${JSON.stringify([a1, a2, a3])})`);
      await nc.close();
    }
    // 21–25. Thirty pins. The panel takes the window's height. Where the pins and the widgets don't both fit, the widgets
    // give way first, down to two rows, then the pins scroll, down to one row; only then the widgets go down to one.
    {
      const mc = await browser.newContext({ viewport: { width: 1366, height: 768 } }), m = await mc.newPage(); watch(m, '30 pins');
      await m.goto(BASE); await boardUp(m); await freeBoard(m);
      await m.evaluate(() => window.__board21.pins.make(Array.from({ length: 30 }, (_, i) => ({ widgetId: ['timer', 'notes', 'dice', 'task-timer', 'name-picker'][i % 5], name: 'Pin ' + (i + 1) })))); await m.waitForTimeout(400);
      // The pins and the widgets (fade), the panel's top, and the pins' pill: on the band's line, centered (onLine), and
      // it, its 3px ring, and its tap area clear of the widgets' first icons, so a tap there opens the widget (clear).
      const look = async () => ({ pins: await fade('pins', m), widgets: await fade('widgets', m), ...await m.evaluate(() => {
        const P = document.getElementById('panel'), r = P.getBoundingClientRect(), line = P.querySelector('.pin-sec').getBoundingClientRect().bottom, ui = window.__board21.zoom.ui, pp = P.querySelector('.pin-below.pins'), pb = pp && !pp.hidden && pp.getBoundingClientRect();
        const icon = P.querySelector('.pin-sec + .tile-grid .widget-icon').getBoundingClientRect().top;
        const under = pb ? Array.from({ length: 9 }, (_, i) => document.elementFromPoint(pb.left - 10 * ui + i * (pb.width + 20 * ui) / 8, icon + 2 * ui)) : [];
        return { top: r.top, ui, onLine: !!pb && pb.top < line - ui && pb.bottom > line && Math.abs((pb.left + pb.right) / 2 - (r.left + r.right) / 2) <= 2,
          clear: !!pb && pb.bottom + 3 * ui <= icon + 0.5 && under.every(e => !e || !e.closest('.pin-below')) };
      }) });
      // Tab to the first tile a list doesn't show whole: the list scrolls to show it whole, and the tiles area stays put.
      const tabTo = async sel => {
        const i = await m.evaluate(sel => { const g = document.querySelector('#panel ' + sel), ts = Array.from(g.querySelectorAll('.widget-tile')), b = g.getBoundingClientRect().bottom;
          const i = ts.findIndex(t => t.getBoundingClientRect().bottom > b + 0.5);
          if (i >= 1) ts[i - 1].focus({ preventScroll: true });
          return i; }, sel);
        await m.keyboard.press('Tab'); await m.waitForTimeout(600);
        return m.evaluate(([sel, i]) => { const g = document.querySelector('#panel ' + sel), t = document.activeElement, gr = g.getBoundingClientRect(), tr = t.getBoundingClientRect();
          return { it: i >= 1 && Array.from(g.querySelectorAll('.widget-tile')).indexOf(t) === i, top: g.scrollTop, whole: tr.top >= gr.top - 0.5 && tr.bottom <= gr.bottom + 0.5, all: document.querySelector('#panel .panel-widgets').scrollTop }; }, [sel, i]);
      };
      // What a screen reader hears for a pill: its name, then its description.
      const cdp = await mc.newCDPSession(m);
      const heard = async sel => { const { root } = await cdp.send('DOM.getDocument', { depth: 0 }), { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#panel ' + sel });
        const n = (await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false })).nodes[0]; return [n.name && n.name.value, n.description && n.description.value].filter(Boolean).join(', '); };
      const at = async (w, h, sc) => { await m.setViewportSize({ width: w, height: h }); await m.evaluate(s => window.__board21.setBoardScale(s), sc); await m.waitForTimeout(300); await openPicker('left', m); return look(); };
      const l21 = await at(1366, 768, 1);
      ok(l21.top <= 4 * l21.ui + 1 && Math.abs(l21.widgets.h - 208) <= 1 && l21.widgets.scrolls && l21.pins.scrolls && l21.pins.h > 208 && !l21.pins.all && l21.pins.pill && l21.widgets.pill && l21.onLine && l21.clear,
        `21. 1366 × 768, Size 100%: the panel reaches the top; two rows of widgets scroll, and the pins scroll with more than two rows; the tiles area itself doesn't scroll; both pills show, the pins' on the band's line, clear of the widgets' icons under it (${JSON.stringify(l21)})`);
      const h21 = { pins: await heard(LISTS.pins[1]), widgets: await heard(LISTS.widgets[1]) };
      ok(h21.pins === `${l21.pins.label}, Pinned` && h21.widgets === `${l21.widgets.label}, Widgets`, `21. a screen reader hears which list each pill scrolls: “${h21.pins}” and “${h21.widgets}”`);
      // 22. A pin under the pins' fade: Tab to it, and the pins scroll to show it whole.
      const f22 = await tabTo(LISTS.pins[0]);
      await m.screenshot({ path: OUT + 'pinned-30-1366.png' });
      ok(f22.it && f22.top > 0 && f22.whole && !f22.all, `22. Tab to a pin under the pins' fade: the pins scroll to show it whole, and the tiles area stays put (${JSON.stringify(f22)})`);
      const l23 = await at(1920, 1080, 1);
      ok(!l23.pins.all && !l23.pins.scrolls && !l23.widgets.scrolls && !l23.pins.pill && !l23.widgets.pill, `23. 1920 × 1080, Size 100%: everything fits; no list scrolls, and no pill shows (${JSON.stringify(l23)})`);
      const l24 = await at(1366, 768, 0.8);
      ok(!l24.pins.scrolls && !l24.pins.pill && l24.widgets.scrolls && l24.widgets.h >= 208 && !l24.pins.all, `24. 1366 × 768, Size 80%: the pins don't scroll; only the widgets give way (${JSON.stringify(l24)})`);
      const l25 = await at(1024, 768, 2);
      await m.screenshot({ path: OUT + 'pinned-30-1024-200.png' });
      ok(l25.pins.h >= 103 && l25.widgets.h >= 103 && !l25.pins.all && l25.pins.side <= 0 && l25.onLine && l25.clear, `25. 1024 × 768, Size 200%: at least one row of pins and one of widgets; the tiles area itself doesn't scroll; nothing cut sideways; the pins' pill on the band's line, clear of the widgets' icons under it (${JSON.stringify(l25)})`);
      const p25 = await tabTo(LISTS.pins[0]), w25 = await tabTo(LISTS.widgets[0]);
      ok(p25.it && p25.whole && w25.it && w25.whole && !w25.all, `25. Tab to a pin and a widget their lists don't show whole: each list scrolls to show it whole (${JSON.stringify([p25, w25])})`);
      await m.emulateMedia({ reducedMotion: 'reduce' }); await openPicker('left', m);
      const r25 = await look();
      ok(r25.pins.h === l25.pins.h && r25.widgets.h === l25.widgets.h && !r25.pins.all && !!r25.pins.pill === r25.pins.scrolls, `25. with Reduce motion, the same rows, and the pins' pill only while the pins scroll (${JSON.stringify(r25)})`);
      await mc.close();
    }
    if (errors.length) ok(false, 'no page errors after: ' + errors.join(' | '));
  }],
  ];
};
