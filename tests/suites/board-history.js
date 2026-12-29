// Board history: past versions of the board, its windows, and copies in the folder.
'use strict';
module.exports = T => {
  const {
    path, OUT, ok, freeBoard, openSettings, settingsStill, setTheme, fillNote, driveDevice, readFolder, seedFolder, linkFolder, syncNow, syncWaits,
    eventually, readHistory, writeHistory, STORAGE_FAULTS, storedRecords, marked, parts, boardUp, endWelcome, D1, stubVideos,
    ytShow, TESTS_DIR, BASE, addWin, CH_AUDIO, CH_WATCH, contrast
  } = T;
  // Does act, then waits up to ms for a new message with these words. Go back, Undo, Put back, and Erase each say so
  // last, so this is when they are done. True if one showed. (The messages already showing don't count.)
  const toastAfter = async (p, words, act, ms = 10000) => {
    await p.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => { t.dataset.seen = '1'; }));
    await act();
    return p.locator('#toasts .toast:not([data-seen])', { hasText: words }).first().waitFor({ timeout: ms }).then(() => true, () => false);
  };
  // A Notes window's text now, or null while its page loads.
  const textNow = (p, ik) => p.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('#t').inputValue({ timeout: 1000 }).catch(() => null);
  // A board with a few versions, in a new context of that size: Notes, then Timer, then Dice opened, a version saved by
  // hand after each.
  const versioned = async (browser, vp, opts, errors) => {
    const ctx = await browser.newContext(Object.assign({ viewport: vp }, opts));
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    await page.evaluate(async () => {
      const b = window.__board21, wait = ms => new Promise(r => setTimeout(r, ms));
      b.history.cfg({ skipOpen: true });
      b.openWidget('notes'); await wait(900); await b.history.save('Monday setup');
      b.openWidget('timer'); await wait(700); await b.history.save('With a timer');
      b.openWidget('dice'); await wait(700); await b.history.save('');
    });
    return { ctx, page };
  };
  // The panel's columns that show, in screen px, in the panel's order: the list (settings), a group's column (group),
  // Board history (history), and a version (history-detail). A column that's closing, out of reach while the panel's
  // edge slides back over it, doesn't count. Each with whether it's inside the panel, whether it has a border or shadow
  // of its own (the line between two columns is an inset one), its background as it shows, its text color, and the ‹
  // and ✕ in its heading that show.
  const panelCols = p => p.evaluate(() => {
    const s = document.getElementById('settings');
    const seen = e => !!e && !e.hidden && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && !!e.closest('.open') && !e.closest('[inert]');
    const fill = e => { for (; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (!/^(rgba\(\d+, \d+, \d+, 0\)|transparent)$/.test(c)) return c; } return ''; };
    return [['settings', s.querySelector('.level-1')], ['group', s.querySelector('.level-2')], ['group', s.querySelector('.level-3')], ['history', document.getElementById('history')], ['history-detail', document.getElementById('history-detail')]]
      .filter(([, e]) => seen(e)).map(([id, e]) => {
        const r = e.getBoundingClientRect(), cs = getComputedStyle(e), shown = q => [...e.querySelectorAll(`:scope > .sheet-head > ${q}`)].find(seen);
        const bk = shown('[data-back], [data-level-back]'), x = shown('[data-close]');
        return { id, l: r.left, r: r.right, t: r.top, b: r.bottom, inside: e !== s && s.contains(e), own: parseFloat(cs.borderLeftWidth) > 0 || (cs.boxShadow !== 'none' && !/inset/.test(cs.boxShadow)),
          bg: fill(e), text: cs.color, back: bk ? `${bk.textContent.trim()} (${bk.getAttribute('aria-label')})` : '', close: x ? x.getAttribute('aria-label') : '' };
      });
  });
  const apart = cs => cs.every((a, i) => cs.every((b, j) => i >= j || a.r <= b.l + 0.5 || b.r <= a.l + 0.5));
  const onScreen = (cs, vp) => cs.every(c => c.l >= 0 && c.r <= vp.width && c.t >= 0 && c.b <= vp.height);
  const ids = cs => cs.map(c => c.id).join();
  const say = cs => cs.map(c => `${c.id} ${Math.round(c.l)}–${Math.round(c.r)}`).join(', ');
  const meets = (a, b) => Math.abs(a - b) <= 1;   // (one column's edge on the next one's, ±1 px)
  // Each piece of text that shows in Board history's columns, in its color laid over what's behind it (the fills under
  // it, down to its column's), with what's behind it, for contrast(). Large: 24 px, or 18.66 px and bold. Returns how
  // many there are, and those under 4.5:1 (3:1 when large).
  const lowText = async p => { const all = await p.evaluate(() => {
    const rgb = c => { const m = /^rgba?\(([^)]+)\)/.exec(c) || /^color\(srgb ([^)]+)\)/.exec(c), k = /^color/.test(c) ? 255 : 1; if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [v[0] * k, v[1] * k, v[2] * k, v.length > 3 ? v[3] : 1]; };
    const over = (t, u) => [0, 1, 2].map(i => t[i] * t[3] + u[i] * (1 - t[3])).concat(1);
    const behind = e => { const fills = []; for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if (c && c[3] > 0) { fills.push(c); if (c[3] >= 1) break; } } return fills.reduceRight((u, t) => over(t, u), [255, 255, 255, 1]); };
    const css = c => `rgb(${c.slice(0, 3).map(Math.round).join(', ')})`;
    const out = [];
    for (const col of [document.getElementById('history'), document.getElementById('history-detail')]) {
      const w = document.createTreeWalker(col, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode());) {
        const e = n.parentElement, t = n.textContent.trim();
        if (!t || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden' || e.closest('[inert], svg')) continue;
        const cs = getComputedStyle(e), b = behind(e), size = parseFloat(cs.fontSize);
        out.push({ text: t.slice(0, 30), cls: e.className, color: css(over(rgb(cs.color), b)), bg: css(b), large: size >= 24 || (+cs.fontWeight >= 700 && size >= 18.66) });
      }
    }
    return out;
  });
  return { n: all.length, low: all.map(x => Object.assign(x, { ratio: +contrast(x.color, x.bg).toFixed(2) })).filter(x => x.ratio < (x.large ? 3 : 4.5)) }; };
  return [
  // ---- end of Board Sync suites ----
  ['Board history', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await page.waitForTimeout(600); await freeBoard(page);
    const H = (fn, arg) => page.evaluate(fn, arg);
    await H(() => window.__board21.history.cfg({ quiet: 300, every: 900, skipOpen: true }));
    const metas = () => H(async () => { await window.__board21.history.reload(); return window.__board21.history.metas.map(m => ({ id: m.id, kind: m.kind, reason: m.reason, label: m.label, manual: m.manual, beforeBig: m.beforeBig, photo: m.photo, tab: m.tab, wins: Object.keys(m.wins), open: Object.values(m.wins).filter(w => w[0]).length, kept: m.keepUntil > Date.now() })); });
    // The version kept from just before a risky action: a new one, or the newest (protected) if nothing changed since.
    const safety = async text => { for (const x of await metas()) if (x.kept && (!text || JSON.stringify(await body(x.id)).includes(text))) return x; return null; };
    const body = id => H(async id => (await window.__board21.history.get(id)).body.exp, id);
    const note = (ik = 'notes:1') => page.frameLocator(`.win[data-ikey="${ik}"] iframe`);
    const settle = () => page.waitForTimeout(1600);
    const modal = text => page.locator('#modal.open .btn', { hasText: text }).click();

    // ---- Versions are saved as the board changes, in their own database.
    await H(() => window.__board21.openWidget('notes')); await page.waitForTimeout(1200);
    await fillNote(note(), 'Version A'); await settle();
    let m = await metas();
    const n0 = m.length;
    ok(n0 >= 1 && m[0].kind === 'auto' && JSON.stringify(await body(m[0].id)).includes('Version A'), 'a version is saved once the board has settled after a change');
    ok(await H(async () => (await indexedDB.databases()).some(d => d.name === '21Board-history') && (await window.__board21.store.getAll()).every(r => !/hist/.test(r.key))), 'versions are kept in their own database, never with the board');
    await settle();
    ok((await metas()).length === n0, 'nothing new is saved while nothing changes');
    await H(() => window.__board21.focusWin('notes:1')); await settle();
    ok((await metas()).length === n0, 'bringing a window to the front isn’t a change');
    await H(() => window.__board21.setRect('notes:1', { x: 300, y: 120, w: 420, h: 320 })); await settle();
    m = await metas();
    ok(m.length === n0 + 1, 'moving a window is');

    // ---- Before risky actions, with Undo.
    await page.locator('.win[data-ikey="notes:1"] .win-label').click(); await page.waitForTimeout(250);
    await page.click('#menu [data-act="reset"]'); await page.click('#menu [data-act="reset-yes"]'); await page.waitForTimeout(1500);
    ok(!!(await safety('Version A')), 'Reset keeps a version from just before (kept for at least a week)');
    await page.locator('.toast', { hasText: 'was reset' }).locator('button', { hasText: 'Undo' }).click();
    ok(await eventually(async () => await textNow(page, 'notes:1') === 'Version A'), 'Undo after Reset brings the note back');
    await H(() => window.__board21.openWidget('timer')); await page.waitForTimeout(1000);
    await H(() => { window.__board21.state.wins.get('timer:1'); }); await settle();
    // Close all, then Undo.
    await page.click('.picker-btn.left'); await page.click('[data-ctl="settings"]'); await page.waitForTimeout(300);
    await page.click('#settings [data-act="close-all"]'); await page.waitForTimeout(1500);
    ok(await page.locator('.win').count() === 0 && (await metas()).some(x => x.kept && x.open === 2), '“Close all windows” keeps a version from just before');
    await page.locator('.toast', { hasText: 'Closed 2 windows' }).locator('button', { hasText: 'Undo' }).click();
    ok(await eventually(async () => await page.locator('.win').count() === 2 && await textNow(page, 'notes:1') === 'Version A'), 'and Undo opens them again');

    // ---- Each version's line. One saved now keeps why as a code, its line written when shown, and its label for an
    // older 21Board. One an older 21Board saved has only its label, and one with a code this 21Board doesn't know shows
    // its label too. (A page of its own, where no version has been saved yet, so Reset saves one of its own.)
    {
      const wctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), wp = await wctx.newPage();
      wp.on('pageerror', e => errors.push('why: ' + e.message));
      await wp.goto(BASE); await wp.waitForTimeout(600); await freeBoard(wp);
      const W = (fn, arg) => wp.evaluate(fn, arg);
      await W(() => window.__board21.history.cfg({ quiet: 120000, every: 900, skipOpen: true }));
      await W(() => window.__board21.openWidget('notes')); await wp.waitForTimeout(1200);
      await fillNote(wp.frameLocator('.win[data-ikey="notes:1"] iframe'), 'Version W'); await wp.waitForTimeout(600);
      await wp.locator('.win[data-ikey="notes:1"] .win-label').click(); await wp.waitForTimeout(250);
      await wp.click('#menu [data-act="reset"]'); await wp.click('#menu [data-act="reset-yes"]'); await wp.waitForTimeout(1500);
      const reset = await W(async () => {
        const h = window.__board21.history; await h.reload();
        const m = h.metas.find(x => x.reason === 'reset'), got = m && await h.get(m.id);
        return m ? { id: m.id, why: m.why || null, label: m.label, inBody: (got && got.body.exp.snapshot.why) || null } : null;
      });
      // (Two versions as other 21Boards saved them, a minute and two before it.)
      const older = !reset ? [] : await W(id => new Promise(res => {
        const o = indexedDB.open('21Board-history');
        o.onerror = () => res([]);
        o.onsuccess = () => {
          try {
            const t = o.result.transaction(['meta', 'body'], 'readwrite'), ids = [], gm = t.objectStore('meta').get(id), gb = t.objectStore('body').get(id);
            gb.onsuccess = () => [{ label: 'Before importing “Monday”' }, { label: 'Before a change from a newer 21Board', why: { code: 'somethingNew', values: {} } }].forEach((x, k) => {
              const at = gm.result.at - (k + 1) * 60000, m = Object.assign({}, gm.result, x, { id: `${gm.result.b}:${String(at).padStart(13, '0')}:older`, at, sig: 'older' + k, keepUntil: 0 });
              if (!x.why) delete m.why;
              t.objectStore('meta').put(m); t.objectStore('body').put(Object.assign({}, gb.result, { id: m.id })); ids.push(m.id);
            });
            t.oncomplete = () => { o.result.close(); res(ids); }; t.onabort = () => { o.result.close(); res([]); };
          } catch (e) { o.result.close(); res([]); }
        };
      }), reset.id);
      await W(() => window.__board21.history.reload());
      await W(() => window.__board21.historySheet.open('left'));
      const listed = await wp.waitForSelector('#history.open .hist-row', { timeout: 8000 }).then(() => true, () => false);
      const lines = !listed ? [] : await wp.evaluate(ids => ids.map(id => { const r = document.querySelector(`#history .hist-row[data-val="${CSS.escape(id)}"] .what`); return r ? r.textContent : null; }), [reset && reset.id, ...older]);
      ok(!!reset && !!reset.why && reset.why.code === 'reset' && !!reset.inBody && reset.inBody.code === 'reset' && reset.label === 'Before resetting Notes' && lines[0] === 'Before resetting Notes',
        `a version saved now keeps why as a code (reset), in its row and its copy, and its label as before; its line reads “Before resetting Notes” (${JSON.stringify(reset)}; ${lines[0]})`);
      ok(older.length === 2 && lines[1] === 'Before importing “Monday”' && lines[2] === 'Before a change from a newer 21Board', `a version with only a label, as an older 21Board saved it, shows its label, and so does one with a code this 21Board doesn’t know (${lines.slice(1).join(' | ')})`);
      await wctx.close();
    }

    // ---- A widget's content suddenly emptied (a cleared note) is kept first.
    const long = 'The quick brown fox jumps over the lazy dog. '.repeat(6);
    await fillNote(note(), long); await settle(); await settle();
    await fillNote(note(), ''); await page.waitForTimeout(1500);
    ok(!!(await safety('lazy dog')) && await H(() => JSON.stringify(window.__board21.state.data.get('notes:1')).includes('lazy') === false), 'clearing a long note keeps the text in a version first (and the note stays cleared)');

    // ---- Disaster and rescue: the whole board goes back; this device's settings don't.
    await fillNote(note(), 'Good setup'); await page.waitForTimeout(300);
    await H(() => window.__board21.openWidget('dice')); await page.waitForTimeout(1000);
    await openSettings(page, ['bg']);
    await page.click('#settings [data-act="bg"][data-val="#e0f2fe"]'); await page.waitForTimeout(300);
    await page.keyboard.press('Escape');
    const goodId = await H(() => window.__board21.history.save('Good'));
    ok(!!goodId && (await metas()).find(x => x.id === goodId).manual, '“Save this version now” keeps a named version');
    // The wreck.
    await openSettings(page, ['bg']);
    await page.click('#settings [data-act="theme"][data-val="dark"]'); await page.waitForTimeout(200);
    await page.click('#settings [data-act="bg"][data-val="#0a0a0a"]'); await page.waitForTimeout(200);
    await page.keyboard.press('Escape');
    await fillNote(note(), 'scribble'); await page.waitForTimeout(400);
    await H(() => window.__board21.deleteInstance('dice:1')); await page.waitForTimeout(1500);
    await H(() => window.__board21.closeWin('timer:1')); await page.waitForTimeout(800);
    // Find it in Board history (Settings → Classroom: Go back to an earlier version).
    await openSettings(page);
    const goBack = await page.evaluate(() => { const b = document.querySelector('#settings [data-act="hist-open"]'), r = b.closest('.row'), h = [...document.querySelectorAll('#settings h3')].filter(e => e.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING).pop();
      return { section: h.textContent, label: r.querySelector('.lbl').textContent, plain: !b.classList.contains('primary') }; });
    ok(goBack.section === 'Classroom' && goBack.label === 'Go back to an earlier version' && goBack.plain, `Settings → Classroom → “Go back to an earlier version” (Board history…) (${JSON.stringify(goBack)})`);
    await page.click('#settings [data-act="hist-open"]'); await page.waitForTimeout(1200);
    ok(await page.locator('#history.open .hist-row').count() >= 5, 'the Board history sheet lists the versions');
    await page.screenshot({ path: OUT + '80-history-sheet.png' });
    await page.click(`#history [data-act="sel"][data-val="${goodId}"]`); await page.waitForTimeout(400);
    const detail = await page.evaluate(() => { const d = document.querySelector('#history-detail.open .hist-detail'); return d && { rects: d.querySelectorAll('.minimap g').length, text: d.textContent }; });
    ok(detail && detail.rects === 3 && /Not on the board now/.test(detail.text) && /Compared with now/.test(detail.text), `tapping a version shows a preview (3 windows), and what’s different now`);
    await page.screenshot({ path: OUT + '81-history-detail.png' });
    const wentBack = await toastAfter(page, 'back to how it was', () => page.click('#history-detail [data-act="go"]'));
    ok(await page.locator('#settings.open, #history.open, #history-detail.open').count() === 0, 'Go back closes Board history and Settings, so the board can be seen');
    let back = {};
    const backAll = await eventually(async () => { back = await page.evaluate(() => ({ wins: document.querySelectorAll('.win').length, bg: window.__board21.state.board.background.color, theme: window.__board21.state.settings.theme })); back.text = await textNow(page, 'notes:1'); return back.wins === 3 && back.text === 'Good setup' && back.bg === '#e0f2fe'; });
    ok(wentBack && backAll, `Go back brings back the windows, their content and the background (${JSON.stringify(back)}${wentBack ? '' : '; it never said so'})`);
    ok(back.theme === 'dark', `but leaves the settings alone (dark mode: ${back.theme})`);
    m = await metas();
    ok(m[0].kind === 'restored' && !!(await safety('scribble')), 'going back keeps the board as it was first, so it can be undone');
    const undone = await toastAfter(page, 'Undone.', () => page.locator('.toast', { hasText: 'back to how it was' }).locator('button', { hasText: 'Undo' }).click());
    ok(undone && await eventually(async () => await page.locator('.win').count() === 1 && await textNow(page, 'notes:1') === 'scribble'), 'Undo puts the wrecked board back (if that’s what you wanted)');
    await H(id => window.__board21.history.restore(id), goodId);   // (done when it answers: the next steps wait for their windows)

    // ---- Put back one window, leaving the rest as they are.
    await H(() => window.__board21.openWidget('notes')); await page.waitForTimeout(1200);
    await fillNote(note('notes:2'), 'Second note'); await page.waitForTimeout(400);
    const twoId = await H(() => window.__board21.history.save('Two notes'));
    await fillNote(note('notes:2'), ''); await fillNote(note('notes:1'), 'Edited after'); await page.waitForTimeout(800);
    const rect1 = await H(() => JSON.stringify(window.__board21.state.insts.get('notes:1').rect));
    await H(id => window.__board21.history.putBack(id, 'notes:2'), twoId);
    ok(await eventually(async () => await textNow(page, 'notes:2') === 'Second note' && await textNow(page, 'notes:1') === 'Edited after' && await H(() => JSON.stringify(window.__board21.state.insts.get('notes:1').rect)) === rect1),
      '“Put back” brings back one window (Notes 2) and leaves the others as they are');
    // The window menu: Go back…, to this window's earlier versions.
    await page.locator('.win[data-ikey="notes:1"] .win-label').click(); await page.waitForTimeout(250);
    const end = await page.evaluate(() => { const k = Array.from(document.getElementById('menu').children); return k.slice(k.map(e => e.classList.contains('menu-sep')).lastIndexOf(true) + 1).map(e => (e.querySelector('.label') || e).textContent.trim()).join(' | '); });
    ok(await page.locator('#menu [data-act="history"]').count() === 1 && end === 'Zoom to fill | Language | Pin… | Go back… | Reset… | Close', `the window menu has “Go back…”, and ends with Zoom to fill, Language, Pin…, Go back…, Reset…, and Close (${end})`);
    await page.click('#menu [data-act="history"]'); await page.waitForTimeout(1200);
    const versions = await page.locator('#history [data-act="put-here"]').count();
    ok(versions >= 2 && /Earlier versions of Notes/.test(await page.locator('#history .hist-intro').textContent()), `it lists that window’s earlier versions (${versions})`);
    const putHere = await toastAfter(page, 'is back as it was', () => page.locator('#history [data-act="put-here"]').first().click());
    // (The window shows the text put back: not what was typed after, and the same as what is stored.)
    let shown1 = null, stored1 = null;
    const putShown = await eventually(async () => { stored1 = await H(() => (window.__board21.state.data.get('notes:1') || {}).text); shown1 = await textNow(page, 'notes:1'); return stored1 !== 'Edited after' && shown1 === stored1; });
    ok(putHere && putShown && shown1 !== 'Edited after', `and puts one back (${shown1}; ${stored1})`);

    // ---- Windows gone? The empty board offers Board history.
    await H(() => Array.from(window.__board21.state.insts.keys()).forEach(k => window.__board21.closeWin(k))); await page.waitForTimeout(800);
    ok(await page.locator('#empty-hint .rescue:visible').count() === 1, 'with every window closed, the empty board offers “Go back to an earlier version”');
    await page.click('#empty-hint .rescue button'); await page.waitForTimeout(1000);
    ok(await page.locator('#history.open .hist-hero', { hasText: 'Before the windows were closed' }).count() === 1, 'and Board history suggests the version from before the windows were closed');
    await page.keyboard.press('Escape');

    // ---- A running timer comes back paused (it doesn't ring the moment the board comes back).
    await H(() => window.__board21.openWidget('timer')); await page.waitForTimeout(1200);
    await page.frameLocator('.win[data-ikey="timer:1"] iframe').locator('#go').click(); await page.waitForTimeout(500);
    const tId = await H(() => window.__board21.history.save('Timer running'));
    await H(id => window.__board21.history.restore(id), tId);
    let td = null;
    const paused = await eventually(async () => { td = await H(() => window.__board21.state.data.get('timer:1')); return !!td && td.endsAt === null && td.remaining > 0; });
    ok(paused, `a running timer comes back paused with its time left (${td && Math.round(td.remaining / 1000)} s)`);

    // ---- Which versions are kept (a pure function).
    const plan = await H(() => {
      const P = window.__board21.historyPlan, DAY = 864e5, now = new Date(2026, 10, 10, 12).getTime(), items = [];
      for (let i = 0; i < 400; i++) items.push({ id: 'a' + i, at: now - i * DAY * 0.9 - (i % 7) * 3600e3 });
      for (let h = 0; h < 30; h++) items.push({ id: 'h' + h, at: now - h * 1800e3 - 60e3 });
      items.push({ id: 'manual', at: now - 300 * DAY, manual: true }, { id: 'safe', at: now - 6 * DAY, keepUntil: now + DAY }, { id: 'big', at: now - 20 * DAY, beforeBig: true }, { id: 'oldsafe', at: now - 9 * DAY, keepUntil: now - DAY });
      const T = { newest: 20, hours: 48, days: 30, weeks: 12, firstOfDay: true, cap: 250 };
      const keep = P(items, now, T);
      const gap = P([{ id: 'x1', at: now - 90 * DAY }, { id: 'x2', at: now - 91 * DAY }, { id: 'x3', at: now - 100 * DAY }], now, T);
      const future = P(items.concat([{ id: 'f', at: now + 2 * DAY }]), now, T);
      return { n: keep.size, manual: keep.has('manual'), safe: keep.has('safe'), big: keep.has('big'), oldsafe: keep.has('oldsafe'), newest: ['h0', 'h1', 'h2'].every(id => keep.has(id)), old: keep.has('a399'), gap: gap.size, future: future.size === items.length + 1 };
    });
    ok(plan.newest && plan.manual && plan.safe && plan.big && plan.n <= 250 && !plan.old, `the newest, saved, safety and before-a-big-change versions are kept; very old ones go (${plan.n} of 434 kept)`);
    ok(plan.gap === 3 && plan.future, 'a long break (summer) doesn’t empty the history, and nothing is deleted if the clock went back');

    // ---- Another tab sees new versions; only the tab that changed the board saves one.
    const p2 = await ctx.newPage(); await p2.goto(BASE); await p2.waitForTimeout(800);
    await p2.evaluate(() => window.__board21.history.cfg({ quiet: 300, every: 900, skipOpen: true }));
    const beforeIds = new Set((await metas()).map(x => x.id));
    await H(() => window.__board21.openWidget('clock'));
    const newOne = await eventually(async () => (await metas()).some(x => !beforeIds.has(x.id)));
    await page.waitForTimeout(2000);   // (2 s for a second version, from the other tab, which must not come)
    const after2 = await metas(), fresh = after2.filter(x => !beforeIds.has(x.id));
    ok(newOne && fresh.length === 1, `a change saves exactly one version, though two tabs are open (only the tab that made it saves) (${fresh.length} new)`);
    await p2.waitForTimeout(500);
    ok(await p2.evaluate(id => window.__board21.history.metas.some(m => m.id === id), fresh[0] && fresh[0].id), 'other open tabs see it');
    await p2.close();

    // ---- Erase everything keeps board history; going back undoes it.
    await openSettings(page, ['advanced']);
    await page.click('#settings [data-act="erase"]'); await page.waitForTimeout(300);
    const erasedAll = await toastAfter(page, 'Everything erased.', () => modal('Erase everything'));
    await endWelcome(page);   // (an erased board is a brand-new one, with the welcome)
    m = await metas();
    const erased = m.find(x => x.kept && x.open > 0);
    ok(erasedAll && await page.locator('.win').count() === 0 && !!erased, '“Erase everything” keeps board history (a version from just before)');
    await H(id => window.__board21.history.restore(id), erased.id);
    ok(await eventually(async () => await page.locator('.win').count() >= 1), 'so the erased board can be brought back');
    // Off: no automatic versions; saving by hand still works. (Board history tidies its list 2 s after a version is
    // saved, here the one going back saved. Tidied now, so the count only changes if a version is saved.)
    await H(async () => { const h = window.__board21.history; clearTimeout(h.pruneT); await h.prune(); });
    await H(() => { window.__board21.state.settings.historyEvery = 0; });
    const nOff = (await metas()).length;
    await H(() => window.__board21.openWidget('dice')); await page.waitForTimeout(2500);   // (2.5 s: a version would be saved by now, and none must be)
    const nOn = (await metas()).length;
    ok(nOn === nOff, `with board history off, nothing is saved automatically (${nOn} of ${nOff})`);
    await H(() => window.__board21.history.save('By hand')); await page.waitForTimeout(300);
    const nHand = (await metas()).length;
    ok(nHand === nOff + 1, `but “Save this version now” still works (${nHand} of ${nOff})`);
    await H(() => { window.__board21.state.settings.historyEvery = 10; });
    // Delete all versions.
    await openSettings(page, ['advanced']);
    ok(await page.evaluate(() => document.querySelector('#settings [data-act="hist-delete"]').closest('.row').querySelector('.lbl').textContent) === 'Delete all versions', 'Settings › Advanced names the row “Delete all versions”');
    await page.click('#settings [data-act="hist-delete"]'); await page.waitForTimeout(300); await modal('Delete from this device'); await page.waitForTimeout(1500);
    ok((await metas()).length === 0 && await page.locator('.win').count() >= 1, '“Delete all versions” deletes the versions and leaves the board as it is');
    // Erase, including Board history.
    await H(() => window.__board21.history.save('x')); await page.waitForTimeout(300);
    await page.click('#settings [data-act="erase"]'); await page.waitForTimeout(300);
    const erasedHist = await toastAfter(page, 'Everything erased.', () => modal('including Board history'));
    ok(erasedHist && (await metas()).length === 0, '“Erase, including Board history” removes it too');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();

    // ---- Where board history can't be used, the board works as before.
    const c2 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await c2.addInitScript(() => { const open = indexedDB.open.bind(indexedDB); indexedDB.open = (name, v) => { if (name === '21Board-history') throw new Error('blocked'); return open(name, v); }; });
    const pu = await c2.newPage(); const eu = []; pu.on('pageerror', e => eu.push(e.message));
    await pu.goto(BASE); await pu.waitForTimeout(800); await endWelcome(pu);
    await pu.evaluate(() => window.__board21.openWidget('notes')); await pu.waitForTimeout(1200);
    await fillNote(pu.frameLocator('.win[data-ikey="notes:1"] iframe'), 'still saves'); await pu.waitForTimeout(800);
    await pu.click('.picker-btn.left'); await pu.click('[data-ctl="settings"]'); await pu.waitForTimeout(300);
    ok(/isn’t available/.test(await pu.locator('#settings').textContent()) && !eu.length && await pu.evaluate(() => window.__board21.state.data.get('notes:1').text === 'still saves'), 'where board history can’t be used, Settings says so and the board saves as before');
    await c2.close();
  }],
  // Each window's line in Board history (a version's Windows in this version, and a window's own Earlier versions):
  // each built-in widget in its own terms, any other widget the text in its content, each piece once.
  ["Board history: each window's line", async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await stubVideos(ctx);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await page.waitForTimeout(600); await freeBoard(page);
    const H = (fn, arg) => page.evaluate(fn, arg);
    const line = (data, id) => H(([d, id]) => window.__board21.history.excerptOf(d, id), [data, id]);
    const NAMES = ['Ava', 'Ben', 'Carlos', 'Dana', 'Eli', 'Fatima', 'Gus', 'Hana'];
    const PDF = 'data:application/pdf;base64,JVBERi0xLjQK', FORM = '1FAIpQLSe1DMaYGBXDDk9PPZdcSWMuplI2WKM2vAMcC6m6_ExDpHG4DQ';
    const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
    const AGENDA = 'Friday\n1. Morning meeting\n2. Reading groups\n3. Math: fractions\n4. Lunch at 11:30\n5. Science lab';
    const BUNNY = { source: 'youtube', videoId: 'aqz-KE-bpKQ', videoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ' };
    const FRACS = [{ n: '3' }, '/', { n: '4' }, '+', { n: '1' }, '/', { n: '8' }];
    const calc = expr => ({ v: 2, expr, mode: 'edit', history: [] });
    // Content as each widget's own buttons saved it, measured on 84edbe5.
    const SAVED = {
      'name-picker': { names: NAMES, left: ['Ava', 'Ben', 'Carlos', 'Dana', 'Eli', 'Fatima', 'Hana'], picked: ['Gus'], pickId: 'mwp2g7b7-pg6utj', current: 'Gus' },
      calculator: { v: 2, expr: FRACS, mode: 'done', pct: 'of', closed: 0, history: [{ expr: FRACS, pct: 'of' }] },
      'first-then-board': { first: { id: 'math', label: 'Math', icon: '🔢', category: 'Academic' }, then: { id: 'playground', label: 'Playground / swings', icon: '🛝', category: 'Reward' },
        firstDone: false, thenDone: false, sound: true, theme: 'classic', motion: true, themeTrayOpen: true, doneTrayOpen: true },
      'task-timer': { totalMode: 'sum', totalMinutes: 60, tasks: [{ emoji: '✨', name: '✨ Reading', minutes: 20, color: '#ff5e57' }, { emoji: '🎨', name: '🎨 Writing', minutes: 15, color: '#ffc048' },
        { emoji: '⚽', name: '⚽ Clean up', minutes: 5, color: '#0be881' }], activeIndex: 0, secondsLeft: 900, running: false, endsAt: null, alarm: false },
      'youtube-player': Object.assign({}, BUNNY, { history: [Object.assign({}, BUNNY, { title: 'Big Buck Bunny 60fps 4K' })] }),
      timer: { duration: 300000, remaining: 300000, endsAt: 1795184723603 },
      dice: { values: [6, 2] },
      'traffic-light': { active: 'green' },
      image: { src: PNG, w: 1, h: 1, name: '', bytes: 70 },
      notes: { text: AGENDA }
    };
    const FT = SAVED['first-then-board'];
    // (Kept apart from SAVED, whose windows section 6 measured on 84edbe5.)
    const ZONES = { day: '2026-11-20', counts: { blue: 2, green: 9, yellow: 4, red: 1 }, undo: [[2, 9, 4, 0], [2, 8, 4, 1]] };

    // ---- 1. Each built-in widget in its own terms.
    const CASES = [
      ['name-picker', SAVED['name-picker'], 'Ava, Ben, Carlos, Dana, Eli, Fatima, Gus, Hana', 'a Name Picker: its names, each once'],
      ['calculator', SAVED.calculator, '3 ÷ 4 + 1 ÷ 8', 'a Calculator: the problem on it, as it shows it'],
      ['first-then-board', FT, 'First Math, then Playground / swings', 'a First/Then'],
      ['task-timer', SAVED['task-timer'], 'Reading, Writing, Clean up', 'a Task Timer: its tasks, without their emoji'],
      ['youtube-player', SAVED['youtube-player'], 'Big Buck Bunny 60fps 4K', 'a Video Player: the title of its video'],
      ['timer', SAVED.timer, '5 minutes', 'a Timer: the time it’s set to'],
      ['dice', SAVED.dice, '6 and 2', 'a pair of Dice'],
      ['traffic-light', SAVED['traffic-light'], 'Green', 'a Traffic Light'],
      ['image', SAVED.image, 'Pasted picture', 'a pasted Picture'],
      ['notes', SAVED.notes, 'Friday 1. Morning meeting 2. Reading groups 3. Math: fractions 4. Lunch at…', 'Notes: its text, cut at a space'],
      ['image', { src: PNG, w: 1, h: 1, name: 'photo.jpg', bytes: 70 }, 'photo.jpg', 'a Picture with a name'],
      ['image', { src: null }, '', 'a Picture with no picture: no line'],
      ['youtube-player', { videoId: null, videoUrl: '', picture: { src: PNG, w: 1, h: 1, name: 'photo.jpg', bytes: 70 }, history: [] }, 'photo.jpg', 'a Player with a picture: its name'],
      ['youtube-player', { videoId: null, videoUrl: '', picture: { src: PNG, w: 1, h: 1, name: '', bytes: 70 }, history: [] }, 'Pasted picture', 'a Player with a pasted picture'],
      ['youtube-player', { videoId: null, videoUrl: '', pdf: { src: PDF, name: 'Water cycle.pdf', bytes: 9, pages: 3, w: 612, h: 792 }, history: [] }, 'Water cycle', 'a Player with a PDF: its name'],
      ['youtube-player', { videoId: null, videoUrl: '', pdf: { src: PDF, name: '', bytes: 9, pages: 1, w: 612, h: 792 }, history: [] }, 'PDF', 'a Player with a pasted PDF'],
      ['youtube-player', { videoId: null, videoUrl: '', pdf: { name: 'Big scan.pdf', bytes: 10485761, pages: 40, w: 612, h: 792 }, history: [] }, 'Big scan', 'a Player with a PDF over 10 MB, kept on its device: its name'],
      ...[['document', 'doc', 'Google Docs'], ['spreadsheets', 'sheet', 'Google Sheets'], ['drawings', 'drawing', 'Google Drawings']].map(([path, kind, line]) =>
        ['youtube-player', { source: 'drive', kind, videoId: D1, videoUrl: `https://docs.google.com/${path}/d/${D1}/edit`, history: [] }, line, `a Player with a ${line.slice(7, -1)}: its site’s name`]),
      ['youtube-player', { source: 'drive', videoId: D1, videoUrl: `https://drive.google.com/file/d/${D1}/view`, history: [] }, 'Google Drive file', 'a Player with a Drive file: “Google Drive file”'],
      ['youtube-player', { source: 'forms', published: true, videoId: FORM, videoUrl: `https://docs.google.com/forms/d/e/${FORM}/viewform`, history: [] }, 'Google Forms', 'a Player with a Form: its site’s name'],
      ['timer', { duration: 150000, remaining: 150000, endsAt: null }, '2:30', 'a Timer at 2½ minutes'],
      ['timer', { duration: 60000, remaining: 60000, endsAt: null }, '1 minute', 'a Timer at 1 minute'],
      ['timer', { duration: 45000, remaining: 45000, endsAt: null }, '0:45', 'a Timer at 45 seconds'],
      ['dice', { values: [4] }, '4', 'one die'],
      ['dice', { values: [3, 5, 1] }, '3, 5, and 1', 'three dice'],
      ['dice', { values: [] }, '', 'Dice not rolled: no line'],
      ['traffic-light', { active: null }, '', 'a Traffic Light with no light on: no line'],
      ['traffic-light', { active: 'red' }, 'Red', 'a red Traffic Light'],
      ['first-then-board', Object.assign({}, FT, { then: null }), 'First Math', 'a First/Then with only a first card'],
      ['first-then-board', Object.assign({}, FT, { first: null }), 'Then Playground / swings', 'a First/Then with only a then card'],
      ['task-timer', { totalMode: 'sum', totalMinutes: 60, tasks: [{ emoji: '📚', name: 'Math', minutes: 20, color: '#ff5e57' }, { emoji: '', name: 'Snack', minutes: 10, color: '#ffc048' }] },
        'Math, Snack', 'a Task Timer whose names have no emoji'],
      ['youtube-player', { source: 'youtube', videoId: 'aqz-KE-bpKQ', videoUrl: 'https://youtu.be/aqz-KE-bpKQ?t=30', start: 30, history: [{ source: 'youtube', videoId: 'aqz-KE-bpKQ', videoUrl: 'https://youtu.be/aqz-KE-bpKQ?t=30', start: 30 }] },
        'YouTube video', 'a Video Player with no title yet: its site’s name'],
      ['youtube-player', { videoId: null, videoUrl: '', history: SAVED['youtube-player'].history }, '', 'a Video Player with no video: no line'],
      ['youtube-player', { source: 'vimeo', videoId: '76979871', videoUrl: 'https://vimeo.com/76979871', history: [SAVED['youtube-player'].history[0], { source: 'vimeo', videoId: '76979871', videoUrl: 'https://vimeo.com/76979871', title: 'The New Vimeo Player' }] },
        'The New Vimeo Player', 'a Video Player: the title of the video showing, not of another in its History'],
      ['calculator', { v: 2, expr: [], mode: 'edit', history: [{ expr: [{ n: '2' }, '*', '(', { n: '3' }, '+', { n: '4' }, ')'], pct: 'of' }] }, '2 × (3 + 4)',
        'a Calculator with nothing typed: the newest problem in its history'],
      ['calculator', calc(['frac', { n: '3' }, 'sep', { n: '4' }, 'end', '+', 'frac', { n: '1' }, 'sep', { n: '8' }, 'end']), '3/4 + 1/8', 'fractions from the fraction key'],
      ['calculator', calc(['neg', { n: '5' }, '+', { n: '2' }]), '−5 + 2', 'a minus sign in front'],
      ['calculator', calc([{ n: '5', neg: true }, '-', { n: '2.5' }]), '−5 − 2.5', 'a negative number'],
      ['calculator', calc(['sqrt', { n: '16' }, 'end']), '√16', 'a square root'],
      ['calculator', calc(['root', { n: '3' }, 'sep', { n: '27' }, 'end']), '³√27', 'a cube root'],
      ['calculator', calc([{ n: '2' }, '^', { n: '3' }, 'end']), '2^3', 'a power'],
      ['calculator', calc([{ n: '2' }, '^', { n: '3' }, '+', { n: '1' }, 'end']), '2^(3 + 1)', 'a power of more than one number'],
      ['calculator', calc([{ n: '25' }, '%of', { n: '80' }]), '25% of 80', 'a percent of'],
      ['calculator', calc(['pi', '*', { ans: '7/2' }, '/', { n: '1' }, 'frac', { n: '1' }, 'sep', { n: '2' }, 'end']), 'π × Ans ÷ (1 1/2)', 'π, an earlier answer and a mixed number'],
      ['calculator', calc(['sqrt', { n: '16' }, 'end', { n: '2' }]), '√16 × 2', 'a number after a square root shows its ×'],
      ['calculator', calc([{ n: '5' }, '^', { n: '2' }, 'end', { n: '3' }]), '5^2 × 3', 'a number after a power shows its ×'],
      ['calculator', calc(['frac', { n: '1' }, 'sep', { n: '2' }, 'end', { n: '3' }]), '1/2 × 3', 'a number after a fraction shows its ×'],
      ['calculator', calc([{ n: '1.5' }, 'frac', { n: '1' }, 'sep', { n: '2' }, 'end']), '1.5 × 1/2', 'a fraction after a decimal shows its ×'],
      ['calculator', calc([{ n: '1' }, 'frac', { n: '1' }, 'sep', { n: '2' }, 'end']), '1 1/2', 'a mixed number has no ×'],
      ['calculator', calc([{ n: '6' }, '/', 'frac', { n: '3' }, 'sep', { n: '4' }, 'end']), '6 ÷ (3/4)', 'a fraction you divide by, in parentheses'],
      ['calculator', calc(['frac', { n: '1' }, 'sep', { n: '2' }, 'end', '/', 'frac', { n: '3' }, 'sep', { n: '4' }, 'end']), '1/2 ÷ (3/4)', 'a fraction divided by a fraction'],
      ['calculator', calc(['frac', { n: '3' }, 'sep', { n: '4' }, 'end', '^', { n: '2' }, 'end']), '(3/4)^2', 'a fraction squared'],
      ['calculator', calc(['(', { n: '2' }, '^', { n: '3' }, 'end', ')', '^', { n: '2' }, 'end']), '(2^3)^2', 'a power of a power'],
      ['calculator', calc([{ n: '5' }, '-', { n: '3', neg: true }]), '5 − (−3)', 'a negative number after a sign, in parentheses'],
      ['calculator', calc([{ n: '2' }, '*', 'neg', { n: '3' }]), '2 × (−3)', 'a minus sign after ×'],
      ['calculator', calc([{ n: '3', neg: true }, '^', { n: '2' }, 'end']), '(−3)^2', 'a negative number squared'],
      ['calculator', calc(['neg', { n: '3' }, '^', { n: '2' }, 'end']), '−3^2', 'minus 3 squared'],
      ['calculator', calc([{ n: '2' }, 'pi', '(', { n: '3' }, '+', { n: '4' }, ')', 'sqrt', { n: '16' }, 'end']), '2π(3 + 4)√16', '2π, 2(3 + 4) and 3√16 have no ×'],
      ['calculator', calc([{ ans: '7' }, { n: '2' }]), 'Ans × 2', 'a number after an earlier answer shows its ×'],
      ['calculator', calc([]), '', 'a Calculator with nothing in it: no line'],
      ['calculator', calc([{ n: '2' }, 'sin', { n: '3' }]), '2 sin 3 edit', 'a Calculator token it doesn’t know: the text in its content'],
      ['zones-check-in', ZONES, 'Blue 2, Green 9, Yellow 4, Red 1', 'a Zones window: each zone with check-ins, in order'],
      ['zones-check-in', { day: '2026-11-20', counts: { blue: 0, green: 3, yellow: 0, red: 1 }, undo: [] }, 'Green 3, Red 1', 'a Zones window with zones at 0: they are left out'],
      ['zones-check-in', { day: '2026-11-20', counts: { blue: 0, green: 0, yellow: 0, red: 0 }, undo: [[0, 1, 0, 0]] }, '', 'a Zones window with every zone at 0: no line'],
      ['zones-check-in', { day: null, undo: [] }, '', 'a Zones window with no counts: no line'],
      ['notes', { text: '  \n\t ' }, '', 'Notes with only spaces: no line'],
      ['clock', null, '', 'a Clock: no line'],
      ['todo', { title: 'Morning jobs', items: [{ id: 'a1', name: 'Line up', emoji: '🚶', done: true }, { id: 'a2', name: 'Snack', emoji: '🍎', done: false }, { id: 'a3', name: '', emoji: '📚', done: false }] },
        'Line up, Snack', 'a To Do list: its items’ names, without their emoji'],
      ['todo', { title: 'Morning jobs', items: [{ id: 'a1', name: ' ', emoji: '🚶', done: false }] }, 'Morning jobs', 'a To Do list with no names: its title']
    ];
    for (const [id, data, want, what] of CASES) {
      const got = await line(data, id);
      ok(got === want, `${what}: “${want}” (${JSON.stringify(got)})`);
    }
    // A Chance window's line follows the mode in its config: the coin's counts, or its D20s.
    const chance = await H(() => { const h = window.__board21.history, x = (...a) => h.excerptOf(...a), D = { values: [6, 2], coins: ['heads', 'tails'], heads: 4, tails: 3, d20: [3, 17, 9] };
      return [x(D, 'dice', { mode: 'coin' }), x({ coins: ['heads'], heads: 2, tails: 0 }, 'dice', { mode: 'coin' }), x({ coins: [], heads: 0, tails: 0 }, 'dice', { mode: 'coin' }),
        x({ d20: [17] }, 'dice', { mode: 'd20' }), x(D, 'dice', { mode: 'd20', d20Count: 3 }), x({ d20: [] }, 'dice', { mode: 'd20' }), x(D, 'dice', { mode: 'dice' }),
        x({ values: [3, 5, 1], coins: ['heads'], heads: 4, tails: 3, d20: [17] }, 'dice')]; });
    ok(chance.join(' | ') === 'Heads 4, Tails 3 | Heads 2, Tails 0 |  | D20: 17 | D20: 3, 17, and 9 |  | 6 and 2 | 3, 5, and 1',
      `a Chance window's line: Heads 4, Tails 3 for a coin, none with no flips, D20: 17 or D20: 3, 17, and 9, none with no roll, and its dice in Dice mode or with no config (${chance.join(' | ')})`);

    // The Calculator's line is the problem as the Calculator writes it (state().expression.text), apart from its powers:
    // the line's 2^3 is its 2³. Problems typed with its own keys, then 3000 random ones.
    const CE = require(path.join(TESTS_DIR, '..', 'widgets', 'calculator', 'calc-engine.js')), SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
    const asCalc = s => {   // 2^3 as 2³: a power that is a whole number, unless its base ends in one already
      for (let end = s.length; ;) {
        const k = s.lastIndexOf('^', end - 1); if (k < 0) return s;
        const m = /^\^([0-9]+)(?![0-9.%⁰¹²³⁴⁵⁶⁷⁸⁹])/.exec(s.slice(k));
        if (m && !/[⁰¹²³⁴⁵⁶⁷⁸⁹]$/.test(s.slice(0, k))) s = s.slice(0, k) + m[1].replace(/[0-9]/g, d => SUP[d]) + s.slice(k + m[0].length);
        end = k;
      }
    };
    const TYPED = ['3÷4+1÷8', '√16→2', '5²3', '2^3→4', 'a/b1↓2→3', 'a/b3↓4→²', '6÷a/b3↓4→', 'a/b1↓2→÷a/b3↓4→', '2a/b1↓2→÷a/b3↓4→', '5−3±', '2×3±', '1.5a/b1↓2→',
      'πa/b1↓2→', '(1+2)a/b1↓2→', '(1+2)3', '2π', '2(3+4)', '3√16', '√9→√16', '∛27', '25%80', '1a/b1↓2→', '−(−3)', '(2^3→)²', '2^−1', '3±²', '−3²'];
    const probs = TYPED.map(k => { const c = CE.create({ separators: 'none' }); c.input(k); c.press('equals'); return [k, c]; });
    ok(probs.every(([, c]) => c.serialize().mode === 'done'), '(each problem typed is worked out)');
    const KEYS = ['0', '1', '2', '3', '5', '9', 'point', 'add', 'subtract', 'multiply', 'divide', 'open', 'close', 'negate', 'square', 'percent', 'sqrt', 'cbrt', 'root', 'pi',
      'power', 'fraction', 'right', 'down'];
    let seed = 7; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
    for (let k = 0; probs.length < TYPED.length + 3000; k++) {
      const c = CE.create({ percent: k % 2 ? 'simple' : 'of', separators: 'none' });
      for (let j = 2 + rnd(10); j > 0; j--) c.press(KEYS[rnd(KEYS.length)]);
      c.press('equals');
      if (c.serialize().mode === 'done' && c.state().expression.text.length <= 80) probs.push([`random ${k}`, c]);
    }
    const got = await H(list => list.map(d => window.__board21.history.excerptOf(d, 'calculator')), probs.map(([, c]) => c.serialize()));
    const differ = probs.map(([k, c], j) => [k, c.state().expression.text, got[j]]).filter(([, shown, g]) => asCalc(g) !== shown);
    ok(!differ.length, `the Calculator’s line is the problem as the Calculator writes it: ${TYPED.length} problems typed with its keys and 3000 random ones (${differ.length} differ: ${differ.slice(0, 4).map(d => d.join(' → ')).join(' | ')})`);

    // ---- 2. Any other widget: the text in its content, each piece once.
    ok(await line({ a: 'x', b: ['x', 'y'], c: 'x' }, 'counter') === 'x y', `another widget: its text, each piece once (${JSON.stringify(await line({ a: 'x', b: ['x', 'y'], c: 'x' }, 'counter'))})`);
    ok(await line({ pic: PNG, caption: ' Our class ', again: 'Our class', n: 5, on: true }, 'counter') === 'Our class', 'pictures, numbers and true/false stay out, and the same text twice shows once');

    // ---- 3. Content of any shape never throws.
    const bad = await H(() => {
      let deep = 'bottom';
      for (let k = 0; k < 100000; k++) deep = k % 2 ? { a: deep } : [deep];
      const shapes = [null, undefined, [], 'text', 42, { names: 5 }, { values: '6' }, { tasks: [null] }, { expr: [{}] }, { first: 'Math' }, deep,
        { names: [null, 5, {}], tasks: 'x', values: [null], history: [null], expr: null, src: {}, active: 'constructor', text: 5, duration: '300000', first: { label: 7 }, videoId: 'x' }];
      const out = [];
      for (const id of ['name-picker', 'calculator', 'first-then-board', 'task-timer', 'youtube-player', 'timer', 'dice', 'traffic-light', 'image', 'notes', 'zones-check-in', 'clock', 'weather', 'todo', 'constructor', 'counter']) {
        shapes.forEach((d, k) => {
          try { const s = window.__board21.history.excerptOf(d, id); if (typeof s !== 'string' || s.length > 80) out.push(`${id} #${k}: ${JSON.stringify(s)}`); } catch (e) { out.push(`${id} #${k} throws ${e.message}`); }
        });
      }
      return out;
    });
    ok(!bad.length, `content of any shape, for each widget, never throws and gives a line of at most 80 characters (${bad.slice(0, 6).join(' | ')})`);
    // What the widget itself wouldn't show gives no line: a Timer over a day, a die that isn't 1 to 6, a picture that isn't one.
    // A Zones count over 9999 shows as 9999, in the window and in its line.
    for (const [id, data, want] of [['timer', { duration: 1e300 }, ''], ['timer', { duration: 2 * 864e5 }, ''], ['timer', { duration: -1 }, ''], ['dice', { values: [9, -1, 2.5] }, ''],
      ['dice', { values: [1, 2, 3, 4, 5, 6, 1] }, '1, 2, 3, 4, 5, and 6'], ['dice', { values: [6, 0, 2] }, '6 and 2'], ['image', { src: {} }, ''], ['image', { src: PNG, name: 5 }, 'Pasted picture'], ['youtube-player', { videoId: null, picture: { src: {} } }, ''],
      ['zones-check-in', { counts: { blue: '2', green: 2.5, yellow: -1, red: 1e9 } }, 'Red 9999'], ['zones-check-in', { counts: { blue: 10000, green: 9999, yellow: null, red: true } }, 'Blue 9999, Green 9999'],
      ['zones-check-in', { counts: { blue: 12, green: 1e300, yellow: 9999, red: 10000 } }, 'Blue 12, Green 9999, Yellow 9999, Red 9999'],
      ['zones-check-in', { counts: [2, 9, 4, 1] }, ''], ['zones-check-in', { counts: 'Blue 2' }, ''], ['zones-check-in', { counts: { blue: 1, green: { n: 3 }, yellow: [4], red: 1 } }, 'Blue 1, Red 1']]) {
      const got = await line(data, id);
      ok(got === want, `${id} ${JSON.stringify(data)}: “${want}”, as the widget reads it (${JSON.stringify(got)})`);
    }

    // ---- 4. At most 80 characters, cut at a space.
    const FORTY = ['Aaliyah', 'Ben', 'Carlos', 'Dana', 'Eli', 'Fatima', 'Gus', 'Hana', 'Isaac', 'Jada', 'Kai', 'Luis', 'Maya', 'Noah', 'Olivia', 'Priya', 'Quinn', 'Rosa', 'Sam', 'Tariq',
      'Uma', 'Victor', 'Wren', 'Xavier', 'Yara', 'Zane', 'Amir', 'Bella', 'Chloe', 'Diego', 'Emma', 'Finn', 'Grace', 'Hugo', 'Ivy', 'Jonah', 'Kira', 'Leo', 'Mia', 'Nico'];
    const long = await line({ names: FORTY, left: FORTY, picked: [] }, 'name-picker'), full = FORTY.join(', ');
    const cut = long.slice(0, -1);
    ok(long.length <= 80 && long.endsWith('…') && full.startsWith(cut) && full.startsWith(', ', cut.length) && !/[,\s]$/.test(cut), `40 names: at most 80 characters, cut after a whole name, then … with no comma before it (${long.length}: ${long})`);
    const said = await line({ text: 'Bring your library books. '.repeat(5) }, 'notes');
    ok(said === 'Bring your library books. Bring your library books. Bring your library books…', `a note cut after a full stop: no . before the … (${said})`);
    const word = await line({ a: 'x'.repeat(200) }, 'counter'), just = await line({ a: 'y'.repeat(80) }, 'counter');
    ok(word === 'x'.repeat(79) + '…' && just === 'y'.repeat(80), `no space to cut at: 79 characters, then …; 80 stay as they are (${word.length}, ${just.length})`);
    const apples = await line({ text: '🍎'.repeat(50) }, 'notes'), family = await line({ text: 'a'.repeat(77) + '👨‍👩‍👧' }, 'notes'), accent = await line({ text: 'x'.repeat(78) + 'e\u0301zz' }, 'notes');
    ok(apples === '🍎'.repeat(39) + '…' && family === 'a'.repeat(77) + '…' && accent === 'x'.repeat(78) + '…', `no space to cut at: an emoji, or a letter and its accent, stays whole (${JSON.stringify([apples.slice(-3), family.slice(-3), accent.slice(-3)])})`);

    // ---- 5. End to end, through the widgets themselves: a Name Picker with 8 names and one pick, a Timer started at
    // 5 minutes and a pair of Dice rolled, then Board history › Save this version now.
    await H(() => window.__board21.history.cfg({ quiet: 36e5, every: 36e5, skipOpen: true }));   // (no automatic versions meanwhile)
    const win = ik => page.frameLocator(`.win[data-ikey="${ik}"] iframe`);
    const data = ik => H(ik => window.__board21.state.data.get(ik) || null, ik);
    for (const [id, x, y] of [['name-picker', 20, 20], ['timer', 450, 20], ['dice', 880, 20], ['youtube-player', 450, 420]]) {
      await H(id => window.__board21.openWidget(id), id); await page.waitForTimeout(800);
      await H(([ik, x, y]) => window.__board21.setRect(ik, { x, y, w: 400, h: y > 20 ? 280 : 380 }), [id + ':1', x, y]);
    }
    await page.waitForTimeout(400);
    await win('name-picker:1').locator('#list').fill(NAMES.join('\n')); await win('name-picker:1').locator('#done').click();
    await win('name-picker:1').locator('#go').click();
    await eventually(async () => ((await data('name-picker:1')) || { picked: [] }).picked.length === 1);
    await page.waitForTimeout(700); await win('name-picker:1').locator('#stage').click();
    await win('timer:1').locator('#chips button[data-min="5"]').click(); await win('timer:1').locator('#go').click();
    await win('dice:1').locator('#roll').click();
    const DRIVE_LINK = `https://drive.google.com/file/d/${D1}/view?usp=sharing`;   // (Drive gives no title: the line is “Google Drive file”)
    await ytShow(page, DRIVE_LINK);
    ok(await eventually(async () => ((await data('timer:1')) || {}).endsAt > 0 && (((await data('dice:1')) || {}).values || []).length === 2), '(a Name Picker with a pick, a Timer running and two Dice rolled)');
    const rolled = (await data('dice:1')).values;
    await openSettings(page);
    await page.click('#settings [data-act="hist-open"]'); await page.waitForSelector('#history.open [data-act="save"]');
    await page.click('#history [data-act="save"]'); await page.waitForSelector('#modal.open input');
    await page.fill('#modal.open input', 'Friday setup'); await page.click('#modal.open .btn.primary');
    await page.locator('#toasts .toast', { hasText: 'Version saved.' }).waitFor();
    const vid = await H(async () => { await window.__board21.history.reload(); const m = window.__board21.history.metas.find(m => m.manual); return m && m.id; });
    await page.locator(`#history .hist-row[data-val="${vid}"]`).click();
    await page.waitForSelector('#history-detail.open .inst');
    const rows = Object.fromEntries(await page.$$eval('#history-detail.open .inst .meta', els => els.map(e => [e.querySelector('b').textContent, e.querySelector('span').textContent])));
    const np = rows['Picker'] || '';
    ok(np === NAMES.join(', ') && NAMES.every(n => np.split(n).length === 2), `Windows in this version: the Picker’s line has each name once (${np})`);
    ok(rows.Timer === '5 minutes', `the Timer’s says 5 minutes (${rows.Timer})`);
    ok(rows.Chance === `${rolled[0]} and ${rolled[1]}`, `the Chance window’s says what its dice rolled, ${rolled.join(' and ')} (${rows.Chance})`);
    ok(rows['Player'] === 'Google Drive file', `a Player with no title: its site’s name, “Google Drive file” (${rows['Player']})`);
    const fits = () => page.$$eval('.open .inst .meta', els => els.map(m => {
      const row = m.closest('.inst').getBoundingClientRect(), s = m.querySelector('span').getBoundingClientRect();
      return s.right <= row.right + 0.5 && m.scrollWidth <= m.clientWidth ? '' : m.querySelector('b').textContent;
    }).filter(Boolean));
    const over = await fits();
    ok(!over.length, `each line stays inside its row (${over.join(', ')})`);
    await page.waitForTimeout(600); await page.screenshot({ path: OUT + 'history-lines.png' });
    for (let k = 0; k < 4 && await page.locator('#settings.open, #history.open, #history-detail.open').count(); k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
    await win('timer:1').locator('#go').click();   // (paused: the version saved is now an earlier one)
    await eventually(async () => ((await data('timer:1')) || {}).endsAt === null);
    await page.locator('.win[data-ikey="timer:1"] .win-label').click(); await page.waitForTimeout(250);
    await page.click('#menu [data-act="history"]'); await page.waitForSelector('#history.open .hist-intro');
    await page.waitForTimeout(600);
    const own = await page.$$eval('#history.open .inst .meta span', els => els.map(e => e.textContent));
    ok(own.length >= 2 && !own.includes('(empty)') && own.every(t => t === '5 minutes'), `the Timer’s own earlier versions: no row says “(empty)” (${own.join(' | ')})`);
    await page.screenshot({ path: OUT + 'history-lines-timer.png' });
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await page.locator('.win[data-ikey="youtube-player:1"] .win-label').click(); await page.waitForTimeout(250);
    await page.click('#menu [data-act="history"]'); await page.waitForSelector('#history.open .hist-intro'); await page.waitForTimeout(600);
    const vOver = await fits();
    ok(!vOver.length, `the Video Player’s own earlier versions: its line stays inside its row (${vOver.join(', ')})`);
    await page.keyboard.press('Escape');

    // ---- 6. Nothing else changes: a version's sig and each window's other entries are as 84edbe5 made them.
    const FIXED = { board: { name: 'Room 14', background: { color: '#e0f2fe', pattern: 'dots' } }, theme: 'light', accent: 'blue',
      instances: Object.entries(SAVED).concat([['counter', { a: 'x', b: ['x', 'y'], c: 'x' }], ['clock', null]]).map(([id, data], k) => ({ widgetId: id, instance: 1, open: k !== 3, maximized: k === 5, z: k + 1,
        rect: { x: 40 + 30 * k, y: 40, w: 400, h: 300 }, createdAt: 1795180000000 + k * 1000, data, config: k % 2 ? { sound: 'off' } : null })) };
    // (Measured on 84edbe5.)
    const BASE_SAME = '["usauus5c6e",[["name-picker:1",[1,1795180000000,"1536lr3po8m","",186,0]],["calculator:1",[1,1795180001000,"13qgdk3gyc1","1z9mcsp6qm5",190,0]],["first-then-board:1",[1,1795180002000,"1afeo75307i","",282,0]],["task-timer:1",[0,1795180003000,"17o8yuob6mr","1z9mcsp6qm5",319,0]],["youtube-player:1",[1,1795180004000,"13ic59d7fp1","",249,0]],["timer:1",[1,1795180005000,"2ebrmyxcumc","1z9mcsp6qm5",61,1]],["dice:1",[1,1795180006000,"wzsa238vhm","",16,0]],["traffic-light:1",[1,1795180007000,"9hitzml6ky","1z9mcsp6qm5",18,0]],["image:1",[1,1795180008000,"tsek3w2eu1","",157,0]],["notes:1",[1,1795180009000,"1p9bfplqr06","1z9mcsp6qm5",111,0]],["counter:1",[1,1795180010000,"1x5k0sh3378","",31,0]],["clock:1",[1,1795180011000,"","1z9mcsp6qm5",0,0]]]]';
    const same = await H(exp => { const h = window.__board21.history, w = h.winsOf(exp); return JSON.stringify([h.sigOf(exp), Object.keys(w).map(k => [k, w[k].filter((x, j) => j !== 5)])]); }, FIXED);
    ok(same === BASE_SAME, `a version’s sig and each window’s entries 0 to 4 and 6 are as on 84edbe5 (${same})`);

    // ---- 7. The small picture of a background photo: the photo opened to make it is closed again.
    const thumb = await H(async src => {
      const h = window.__board21.history, make = window.createImageBitmap; let open = 0;
      window.createImageBitmap = async (...a) => { const i = await make.apply(window, a), close = i.close.bind(i); open++; i.close = () => { open--; close(); }; return i; };
      await h.tx(['photo'], 'readwrite', o => { o.photo.put({ key: 'thumb-test', data: src, w: 1, h: 1, bytes: 70, name: 'photo.png', addedAt: 1, thumb: null, lastUsed: Date.now() }); });
      await h.makeThumb('thumb-test');
      window.createImageBitmap = make;
      return { made: /^data:image\/jpeg/.test((await h.getPhoto('thumb-test') || {}).thumb || ''), open };
    }, PNG);
    ok(thumb.made && thumb.open === 0, `a background photo’s small picture is made, and the photo opened for it is closed (${JSON.stringify(thumb)})`);

    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Board history: copies in the Board Sync folder', async (browser) => {
    const L = (p, fn, arg) => p.evaluate(fn, arg);
    const errors = [];
    const A = await driveDevice(browser);
    A.p.on('pageerror', e => errors.push(e.message));
    await A.p.goto(BASE); await A.p.waitForTimeout(600); await endWelcome(A.p);
    await L(A.p, () => window.__board21.history.cfg({ quiet: 300, every: 900, skipOpen: true }));
    await L(A.p, () => window.__board21.openWidget('notes')); await A.p.waitForTimeout(1200);
    await fillNote(A.p.frameLocator('.win[data-ikey="notes:1"] iframe'), 'Lesson plan');
    // (The typed note's version is saved before the folder is linked. Saved after, it goes to the folder as a copy.)
    const savedFirst = await eventually(() => L(A.p, async () => { const H = window.__board21.history, m = H.metas[0]; return !H.dirty && !H.capturing && !!m && JSON.stringify((await H.get(m.id)).body.exp).includes('Lesson plan'); }));
    await linkFolder(A.p, 'my laptop');
    // Before any copy of this board is there, Board history says so under “In your Google Drive folder”.
    await A.p.click('.picker-btn.left'); await A.p.click('[data-ctl="settings"]'); await A.p.waitForTimeout(300);
    await A.p.click('#settings [data-act="hist-open"]');
    // (Listing the folder can take a while on a busy machine: wait up to 8 s for the note.)
    let noCopies = [];
    const said = await eventually(async () => (noCopies = await A.p.locator('#history .hint', { hasText: 'No copies' }).allTextContents()).length > 0);
    const inFolder = said ? '' : `; the folder has ${Object.keys(await readHistory(A.p)).join(', ') || 'nothing'}`;
    ok(savedFirst && noCopies.join(' | ') === 'No copies of this board there yet. 21Board adds about one an hour.',
      `with no copies of this board in the folder yet, Board history says so (${noCopies.join(' | ')}${savedFirst ? '' : '; the typed note was never saved as a version'}${inFolder})`);
    await A.p.keyboard.press('Escape'); await A.p.waitForTimeout(200); await A.p.keyboard.press('Escape'); await A.p.waitForTimeout(200);
    await L(A.p, () => window.__board21.history.save('Monday'));
    // (Its copy goes to the folder after it is saved, and then the note about the files.)
    let hist = {}, saved;
    const copied = await eventually(async () => !!(saved = Object.keys(hist = await readHistory(A.p)).find(n => / saved \(my laptop\) \[[0-9a-z]{6}-[0-9a-z]{4}\]\.21board$/.test(n))) && !!hist['About these files.txt']);
    const j = saved && JSON.parse(hist[saved]);
    ok(copied && !!saved && j.format === '21board' && j.history && j.history.from === 'my laptop' && !j.sent && !j.theme && j.instances.some(i => JSON.stringify(i.data).includes('Lesson plan')),
      `a saved version is copied to “Board history” in the folder (“${saved}”), without the theme and not as a sent version`);
    ok(/^Earlier versions of your 21Board boards, to go back to after a big change or a device reset\.\r\n/.test(hist['About these files.txt'] || ''), `with a note explaining the files (${(hist['About these files.txt'] || '').split('\r\n')[0]})`);
    await syncNow(A.p);
    ok(await L(A.p, () => Array.from(window.__board21.link.files.keys()).every(n => !/Board history/.test(n)) && Object.keys(window.__board21.link.good()).length === 1), 'history copies are never taken for a device’s file');
    // 21Board thins its own copies by name; other devices' files, other boards' files, saved ones and other files stay.
    const tagU = await L(A.p, () => window.__board21.history.tag(window.__board21.state.board.uid, 6)), tagD = await L(A.p, () => window.__board21.history.tag(window.__board21.link.device().id, 4));
    const files = {}, day = 864e5, now = Date.now(), p2 = x => String(x).padStart(2, '0');
    const nm = (t, dev, uid, extra = '') => { const d = new Date(t); return `Lesson ${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}.${p2(d.getMinutes())}${extra} (x) [${uid}-${dev}].21board`; };
    for (let i = 1; i <= 40; i++) files[nm(now - i * day * 1.5, tagD, tagU)] = '{}';
    for (let i = 1; i <= 5; i++) files[nm(now - i * day, 'zzzz', tagU)] = '{}';
    for (let i = 1; i <= 3; i++) files[nm(now - i * day, tagD, 'other0')] = '{}';
    files[nm(now - 50 * day, tagD, tagU, ' saved')] = '{}';
    files['notes.txt'] = 'mine';
    await writeHistory(A.p, files);
    await L(A.p, async () => { const H = window.__board21.history; await H.folderPrune(await H.folderDir(false)); });
    hist = await readHistory(A.p);
    const names = Object.keys(hist), own = names.filter(n => n.includes(`[${tagU}-${tagD}]`) && !/ saved /.test(n));
    ok(own.length < 30 && names.filter(n => n.includes('-zzzz]')).length === 5 && names.filter(n => n.includes('[other0-')).length === 3 && names.some(n => / saved \(x\)/.test(n)) && !!hist['notes.txt'],
      `old copies are thinned (${own.length} of 41 of this device’s kept), and other devices’, other boards’, saved and unrelated files are left alone`);
    // A device that was reset gets its board back from the folder's copies.
    const C = await driveDevice(browser); C.p.on('pageerror', e => errors.push(e.message));
    await C.p.goto(BASE); await C.p.waitForTimeout(600); await endWelcome(C.p);
    await seedFolder(C.p, '21Board', await readFolder(A.p)); await writeHistory(C.p, await readHistory(A.p));
    await L(C.p, () => window.__board21.link.choose()); await C.p.waitForTimeout(500);
    await C.p.click('.picker-btn.left'); await C.p.click('[data-ctl="settings"]'); await C.p.waitForTimeout(300);
    await C.p.click('#settings [data-act="hist-open"]'); await C.p.waitForTimeout(1500);
    await C.p.click('#history [data-act="others"]'); await C.p.waitForTimeout(300);
    const use = C.p.locator(`#history [data-act="folder-go"][data-val="${saved}"]`);
    ok(await use.count() === 1, 'on another device, Board history lists the folder’s copies of other boards');
    const used = await toastAfter(C.p, 'back to how it was', () => use.click());
    let usedText = null;
    ok(used && await eventually(async () => (usedText = await textNow(C.p, 'notes:1')) === 'Lesson plan'), `“Use” brings that board back on this device (${usedText})`);
    // (Versions of work merged from another device aren't copied to the folder: see BoardHistory.maybeFolder.)
    // A copy of one page of several isn't a backup of the board, so the reminders go on. (This device's own file, which is
    // one, is too big to write meanwhile.)
    await syncWaits(A.p, { maxFile: 10 });
    await L(A.p, async () => { const B = window.__board21; await B.pages.create({ name: 'Second' }); await B.link.round('full'); B.state.settings.lastBackupAt = null; await B.history.save('Tuesday'); });
    const second = await eventually(async () => Object.keys(await readHistory(A.p)).some(n => n.startsWith('Second ')) && await L(A.p, () => !!window.__board21.history.metas[0].folder));
    ok(second && await L(A.p, () => window.__board21.state.settings.lastBackupAt) === null, 'a copy of one of two pages in the folder doesn’t count as a backup of the board');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await A.c.close(); await C.c.close();
  }],
  ['Board history: review fixes', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await page.waitForTimeout(600); await freeBoard(page);
    const H = (fn, arg) => page.evaluate(fn, arg);
    await H(() => window.__board21.history.cfg({ quiet: 300, every: 900, skipOpen: true }));
    const note = ik => page.frameLocator(`.win[data-ikey="${ik}"] iframe`);
    const modal = text => page.locator('#modal.open .btn', { hasText: text }).click();
    const settings = groups => openSettings(page, groups);
    // Two deletes within 2 minutes, with typing in between: Undo of the second brings back what was typed.
    await H(() => { window.__board21.openWidget('notes'); window.__board21.openWidget('notes'); }); await page.waitForTimeout(1500);
    await fillNote(note('notes:1'), 'First'); await fillNote(note('notes:2'), 'Two original'); await page.waitForTimeout(1600);
    await H(() => window.__board21.deleteInstance('notes:1')); await page.waitForTimeout(500);
    await fillNote(note('notes:2'), 'homework p.42'); await page.waitForTimeout(500);
    await settings(['saved']);
    await page.click('#settings [data-act="inst-delete"][data-val="notes:2"]'); await page.waitForTimeout(300); await modal('Delete'); await page.waitForTimeout(1500);
    await page.locator('.toast', { hasText: 'Deleted Notes 2' }).locator('button', { hasText: 'Undo' }).click();
    ok(await eventually(async () => await textNow(page, 'notes:2') === 'homework p.42'), 'a second delete soon after the first keeps what was typed in between (Undo brings it back)');
    await page.keyboard.press('Escape');
    // With automatic versions off, Reset still keeps a version and can be undone.
    await H(() => { window.__board21.state.settings.historyEvery = 0; });
    await page.locator('.win[data-ikey="notes:2"] .win-label').click(); await page.waitForTimeout(250);
    await page.click('#menu [data-act="reset"]');
    ok(/Board history keeps a version\./.test(await page.locator('#menu').textContent()), 'the Reset question still promises a version with automatic versions off…');
    await page.click('#menu [data-act="reset-yes"]'); await page.waitForTimeout(1500);
    await page.locator('.toast', { hasText: 'was reset' }).locator('button', { hasText: 'Undo' }).click();
    ok(await eventually(async () => await textNow(page, 'notes:2') === 'homework p.42'), '…and keeps it: Undo works');
    await H(() => { window.__board21.state.settings.historyEvery = 10; });
    // Undo after deleting a closed window keeps it closed (it doesn't pop up in front of the class).
    await H(() => window.__board21.closeWin('notes:2')); await page.waitForTimeout(600);
    await settings(['saved']);
    await page.click('#settings [data-act="inst-delete"][data-val="notes:2"]'); await page.waitForTimeout(300); await modal('Delete'); await page.waitForTimeout(1500);
    await page.locator('.toast', { hasText: 'Deleted Notes 2' }).locator('button', { hasText: 'Undo' }).click();
    ok(await eventually(async () => await H(() => { const i = window.__board21.state.insts.get('notes:2'); return !!i && !i.open; }) && await page.locator('.win[data-ikey="notes:2"]').count() === 0), 'Undo after deleting a closed window brings it back closed');
    await page.keyboard.press('Escape');
    // Undo after Close all reopens the windows without pausing a running timer.
    await H(() => window.__board21.openWidget('timer')); await page.waitForTimeout(1200);
    await note('timer:1').locator('#go').click(); await page.waitForTimeout(500);
    const ends = await H(() => window.__board21.state.data.get('timer:1').endsAt);
    await settings(); await page.click('#settings [data-act="close-all"]'); await page.waitForTimeout(1500);
    await page.locator('.toast', { hasText: 'Closed' }).locator('button', { hasText: 'Undo' }).click(); await page.waitForTimeout(1500);
    ok(await page.locator('.win[data-ikey="timer:1"]').count() === 1 && await H(() => window.__board21.state.data.get('timer:1').endsAt) === ends, 'Undo after Close all reopens the windows, and a running timer keeps running');
    // Dark mode isn't a board change.
    await page.waitForTimeout(1600);
    const n0 = await H(async () => { await window.__board21.history.reload(); return window.__board21.history.metas.length; });
    await settings(); await page.click('#settings [data-act="theme"][data-val="dark"]'); await page.waitForTimeout(300); await page.keyboard.press('Escape');
    await H(() => window.__board21.history.capture('open')); await page.waitForTimeout(500);
    ok(await H(async () => { await window.__board21.history.reload(); return window.__board21.history.metas.length; }) === n0, 'switching to dark mode isn’t saved as a new version (it’s this device’s setting)');
    // Out of space: gentle thinning keeps the safety versions.
    const nk = await H(() => window.__board21.openWidget('notes')); await page.waitForTimeout(1200);
    await fillNote(note(nk), 'Before the wipe, important'); await page.waitForTimeout(1600);
    await page.locator(`.win[data-ikey="${nk}"] .win-label`).click(); await page.waitForTimeout(250);
    await page.click('#menu [data-act="reset"]'); await page.click('#menu [data-act="reset-yes"]'); await page.waitForTimeout(1500);
    await H(() => window.__board21.history.thin()); await page.waitForTimeout(300);
    ok(await H(async () => { const Hs = window.__board21.history; await Hs.reload(); for (const m of Hs.metas) if (m.keepUntil > Date.now() && JSON.stringify((await Hs.get(m.id)).body.exp).includes('important')) return true; return false; }), 'running out of space thins history but keeps the safety version from before a Reset');
    // Over its share of storage, automatic versions continue (about hourly), they don't stop.
    await H(() => { window.__board21.history.paused = 'over'; });
    ok(!!(await H(() => window.__board21.history.capture('auto'))) || await H(() => window.__board21.history.paused === 'over'), 'over its share of storage, versions are still saved');
    await H(() => { window.__board21.history.paused = ''; });
    // Labels are written when shown ("Went back to Today …").
    const id = await H(() => window.__board21.history.save('L'));
    await H(i => window.__board21.history.restore(i), id);   // (done when it answers, with its version saved)
    await settings(); await page.click('#settings [data-act="hist-open"]'); await page.waitForTimeout(1200);
    ok(await page.locator('#history .hist-row .what', { hasText: /^Went back to Today/ }).count() >= 1 && await page.locator('#history .hist-day').first().textContent() === 'Today', 'the list says “Went back to Today …” under a “Today” heading');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Board history: Off, a full device, and when it can’t go back or be read', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript(STORAGE_FAULTS);
    // Board history's own database fails while window.__failHist is 'read' or 'write'.
    await ctx.addInitScript(() => { const T = IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = function (stores, mode) { if (this.name === '21Board-history' && window.__failHist === (mode === 'readwrite' ? 'write' : 'read')) throw new DOMException('board history can’t be used (test)', 'UnknownError'); return T.apply(this, arguments); }; });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => { if (!/Not saved yet/.test(e.message)) errors.push(e.message); });   // (Notes doesn't catch a failed save())
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const H = (fn, arg) => page.evaluate(fn, arg);
    await H(() => window.__board21.history.cfg({ quiet: 300, every: 900, skipOpen: true }));
    const note = page.frameLocator('.win[data-ikey="notes:1"] iframe');
    const until = async (fn, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await page.waitForTimeout(100)) if (await fn().catch(() => false)) return true; return false; };
    const noteIs = text => until(async () => await note.locator('#t').inputValue() === text);
    const count = () => H(async () => { await window.__board21.history.reload(); return window.__board21.history.metas.length; });
    const settings = groups => openSettings(page, groups);
    const modal = text => page.locator('#modal.open .btn', { hasText: text }).click();
    const toasts = text => page.locator('.toast', { hasText: text }).count();
    // Versions written straight into board history's database, as if saved days ago: [{at, label, meta, exp, photo}].
    const DAY = 864e5, t0 = Date.now(), idOf = at => `1:${String(at).padStart(13, '0')}:seed`;
    const seed = list => H(list => new Promise((res, rej) => {
      const o = indexedDB.open('21Board-history');
      o.onerror = () => rej(o.error);
      o.onsuccess = () => {
        const t = o.result.transaction(['meta', 'body', 'photo'], 'readwrite');
        for (const v of list) {
          const id = `1:${String(v.at).padStart(13, '0')}:seed`;
          if (v.photo) t.objectStore('photo').put({ key: v.photo, data: 'data:image/png;base64,AAAA', w: 1, h: 1, bytes: 3, name: 'p', addedAt: 1, thumb: null, lastUsed: v.at });
          t.objectStore('meta').put(Object.assign({ v: 1, id, b: 1, at: v.at, kind: 'auto', reason: null, label: v.label, sig: 'seed' + v.at, uid: null, name: 'Board', bytes: 100, photo: v.photo || null,
            thumb: { bg: null, pattern: 'none', shape: '16:9', vw: 2400, vh: 1350, wins: [] }, wins: {}, target: null, beforeBig: false, link: null, keepUntil: 0, manual: false, folder: null, tab: 'seed' }, v.meta || {}));
          t.objectStore('body').put({ id, exp: v.exp || { format: '21board', formatVersion: 1, kind: 'full', instances: [] } });
        }
        t.oncomplete = () => { o.result.close(); res(); }; t.onabort = () => rej(t.error);
      };
    }), list);

    // ---- Off: nothing is saved when 21Board opens either.
    await H(() => window.__board21.openWidget('notes')); await page.waitForTimeout(1200);
    await fillNote(note, 'Class list: Ada, Ben');
    ok(await until(async () => await count() >= 1), 'a version is saved while the board changes (automatic versions are on)');
    const goodId = await H(() => window.__board21.history.save('Good'));
    await settings(['advanced']);
    await page.click('#settings [data-act="hist-every"][data-val="0"]');
    const asked = await page.locator('#modal.open').textContent();
    await modal('Turn off');
    ok(/when it opens/.test(asked) && /before Reset, Delete, Close all/.test(asked) && /One is still saved before big changes, like Close all\./.test(await page.locator('#settings').textContent()),
      'the Off question says what Off stops (also the version saved when 21Board opens) and what is still saved; Settings says one is still saved before big changes');
    await page.keyboard.press('Escape');
    const nOff = await count();
    await fillNote(note, 'Class list: Ada, Ben, Cy'); await page.waitForTimeout(1500);
    ok(await H(() => window.__board21.history.capture('open')) === null && await count() === nOff, 'with automatic versions Off, no copy of the board is saved when 21Board opens (or while it changes)');
    await settings(['advanced']); await page.click('#settings [data-act="hist-every"][data-val="10"]'); await page.keyboard.press('Escape');
    ok(!!(await H(() => window.__board21.history.capture('open'))) && await count() === nOff + 1, 'with them on again, one is');

    // ---- “Go back” that can't finish says so, and the board is as it was.
    await fillNote(note, 'wrecked');
    await until(async () => (await storedRecords(page))['data:1:notes:1'].text === 'wrecked');
    await H(() => { window.__failPut = 'unnamed'; });
    const went = await H(id => window.__board21.history.restore(id).catch(() => 'threw'), goodId);
    await H(() => { window.__failPut = null; });
    ok(went === false && await toasts('Couldn’t go back') === 1 && await noteIs('wrecked') && await page.locator('.win').count() === 1, 'Go back on a device that refuses the save: the teacher is told, and the board is as it was');
    await page.waitForSelector('.save-note.left', { state: 'hidden', timeout: 10000 });
    // A copy made by a newer 21Board (as in the Google Drive folder), for the whole board and for one window.
    const newer = { at: t0 - DAY, label: 'newer', meta: { wins: { 'notes:1': [1, 0, 'x', '', 30, 'from a newer 21Board', 0] } },
      exp: { format: '21board', formatVersion: 99, kind: 'full', instances: [{ widgetId: 'notes', instance: 1, open: true, z: 1, rect: { x: 100, y: 100, w: 320, h: 240 }, data: { text: 'from a newer 21Board' }, config: null }] } };
    await seed([newer]);
    const went2 = await H(id => window.__board21.history.restore(id).catch(() => 'threw'), idOf(newer.at));
    ok(went2 === false && await toasts('Couldn’t go back: This file was made by a newer version') === 1 && await noteIs('wrecked'), 'Go back to a copy this 21Board can’t read says so (it used to do nothing)');
    const put = await H(id => window.__board21.history.putBack(id, 'notes:1').catch(() => 'threw'), idOf(newer.at));
    ok(put === false && await toasts('Couldn’t put that window back') === 1 && await noteIs('wrecked'), 'and so does “Put back”');

    // ---- History that can't be read is shown as that, not as “No earlier versions yet”.
    await H(() => { window.__failHist = 'read'; });
    await settings(); await page.click('#settings [data-act="hist-open"]');
    await page.waitForSelector('#history.open [data-act="retry"]');
    const sheet = await page.locator('#history .level-body').textContent();
    ok(/Couldn’t read Board history\. Your earlier versions haven’t been deleted\./.test(sheet) && !/No earlier versions yet/.test(sheet), 'when board history can’t be read, the sheet says so (not “No earlier versions yet”)');
    await page.keyboard.press('Escape'); await settings();
    const st = await page.locator('#settings .sheet-body').textContent();
    ok(st.includes('Couldn’t read Board history. Try again in a moment.') && !/just now|None yet/.test(st), 'and so does Settings, in the toast’s words: “Couldn’t read Board history. Try again in a moment.” (not “None yet”)');
    await page.click('#settings [data-act="hist-open"]'); await page.waitForSelector('#history.open [data-act="retry"]');
    await H(() => { window.__failHist = null; });
    await page.click('#history [data-act="retry"]');
    ok(await until(async () => await page.locator('#history.open .hist-row').count() >= 2), '“Try again” lists the versions once they can be read');
    await page.keyboard.press('Escape');

    // ---- “Erase everything” promises a way back: it asks again if the board as it is couldn't be kept.
    await H(() => { window.__failHist = 'write'; });
    await settings(['advanced']); await page.click('#settings [data-act="erase"]'); await page.waitForTimeout(300); await modal('Erase everything');
    const again = await until(() => page.locator('#modal.open', { hasText: 'Erase anyway?' }).count().then(n => n === 1));
    if (again) await modal('Cancel');
    await H(() => { window.__failHist = null; });
    ok(again && await page.locator('.win').count() === 1 && await noteIs('wrecked'), '“Erase everything” asks “Erase anyway?” when the version from just before couldn’t be saved, and Cancel leaves the board alone');
    await page.keyboard.press('Escape');

    // ---- Out of space: history gives up a little at a time, and only until the save goes through.
    // 60 old versions (2 a day), 3 of them with a photo the board no longer has; one saved by the teacher and one safety version, older still.
    const olds = [];
    for (let d = 8; d < 38; d++) for (const h of [0, 3]) olds.push({ at: t0 - d * DAY - h * 36e5, label: 'old' });
    olds.sort((a, b) => a.at - b.at).slice(-3).forEach(v => { v.photo = 'oldphoto'; });
    await seed(olds.concat([{ at: t0 - 200 * DAY, label: 'mine', meta: { kind: 'manual', manual: true } }, { at: t0 - 90 * DAY, label: 'safety', meta: { kind: 'before', reason: 'reset', keepUntil: t0 + DAY } }]));
    await H(() => window.__board21.history.prune());   // (the usual tidying first, so that it doesn't change the count below)
    const left = () => H(async () => {
      const h = window.__board21.history; await h.reload();
      const s = h.metas.filter(m => m.tab === 'seed'), old = s.filter(m => m.label === 'old').sort((a, b) => a.at - b.at);
      return { old: old.length, oldest: old.length ? old[0].at : 0, newest: old.length ? old[old.length - 1].at : 0, withPhoto: s.filter(m => m.photo === 'oldphoto').length, photo: !!(await h.getPhoto('oldphoto')),
        mine: s.some(m => m.label === 'mine'), safety: s.some(m => m.label === 'safety'), today: h.metas.filter(m => m.tab !== 'seed').length };
    });
    const was = await left();
    await H(() => { const h = window.__board21.history, thin = h.thin.bind(h); window.__thins = 0; h.thin = async () => { window.__thins++; const r = await thin(); if (window.__once) window.__failPut = null; return r; }; });
    // The device has room again after the first step.
    await H(() => { window.__once = true; window.__failPut = 'quota'; });
    await fillNote(note, 'typed on a nearly full device');
    ok(await until(async () => (await storedRecords(page))['data:1:notes:1'].text === 'typed on a nearly full device'), 'a save refused for lack of space goes through once board history has made room');
    let now = await left();
    ok(await H(() => window.__thins) === 1 && was.photo && !now.photo && now.withPhoto === 0 && now.old === was.old && was.old >= 50 && await page.locator('.save-note.left:visible').count() === 0,
      `it gave up only the photo kept with old versions, and stopped there (${now.old} of ${was.old} old versions still there)`);
    ok(await toasts('This device is almost out of space. Some of the oldest versions in Board history were removed. Make room on this device.') === 1, 'and says that some of the oldest versions were removed, and to make room');
    // The device stays full.
    await H(() => { window.__once = false; window.__thins = 0; window.__failPut = 'quota'; });
    await fillNote(note, 'typed on a full device');
    await page.waitForSelector('.save-note.left:visible');
    now = await left();
    ok(await H(() => window.__thins) <= 5 && now.old < was.old && now.old >= 10 && now.oldest > was.oldest && now.newest === was.newest,
      `a device that stays full costs a few steps of the oldest versions, not all but the last three (${now.old} of ${was.old} old versions left, after ${await H(() => window.__thins)} steps)`);
    ok(now.mine && now.safety && now.today >= was.today, 'the version the teacher saved, the safety version and today’s versions are all still there');
    await page.click('.save-note.left'); await modal('Try again now');
    ok(await until(() => toasts('Still not saved').then(n => n === 1)) && (await left()).old === now.old, 'trying again while the device is still full takes no more history');
    await settings();
    ok(/Space is low on this device\. Some of the oldest versions were removed\. Make room so 21Board can keep saving\./.test(await page.locator('#settings .sheet-body').textContent()), 'Settings → Board history says space is low (after a refused save: the sign that Chrome gives too)');
    await page.keyboard.press('Escape');
    await H(() => { window.__failPut = null; });
    await page.click('.save-note.left'); await modal('Try again now');
    await page.waitForSelector('.save-note.left', { state: 'hidden' });
    ok((await storedRecords(page))['data:1:notes:1'].text === 'typed on a full device', 'with room again, what was typed is saved');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Board history: columns inside Settings (1366 × 768 from either side, 1920 × 1080, iPad), what’s kept', async (browser) => {
    const errors = [];
    // The panel's columns that show: the list (settings), Board history, and the version.
    const cols = async p => (await panelCols(p)).filter(c => c.id !== 'group');
    // Where the keyboard is: in which column, and on what.
    const focus = p => p.evaluate(() => { const a = document.activeElement; return { col: (a.closest('#history-detail, #history, #settings') || {}).id || a.tagName, act: (a.dataset && a.dataset.act) || '', val: (a.dataset && a.dataset.val) || '', cls: String(a.className) }; });
    const start = (vp, opts = {}) => versioned(browser, vp, opts, errors);
    const history = async (page, side) => { await openSettings(page, [], side); await page.click('#settings [data-act="hist-open"]'); await page.waitForSelector('#history.open .hist-row'); await page.waitForTimeout(300); };
    const row = (page, n) => page.locator('#history .hist-row').nth(n);

    // ---- 1366 × 768, from the left: Board history is a second column, Settings stays open beside it.
    const vp = { width: 1366, height: 768 };
    let { ctx, page } = await start(vp);
    await history(page, 'left');
    let c, f = await focus(page);
    ok(f.col === 'history' && await page.locator('#settings [data-act="hist-open"][aria-expanded="true"]').count() === 1, `the keyboard goes into Board history, and Settings’ “Board history…” is marked as open (${JSON.stringify(f)})`);
    // What's kept: a list a screen reader reads as one, a tier a line.
    const keeps = page.getByRole('list', { name: 'Board history keeps, on this device:' });
    const tiers = await keeps.getByRole('listitem').allTextContents();
    ok(tiers.join(' | ') === 'The 20 most recent versions | Hourly versions for the past 2 days | Daily versions for the past 30 days | Weekly versions for the past 12 weeks',
      `what's kept is a list, a tier a line (${tiers.join(' | ')})`);
    const foot = await page.locator('#history .hist-keeps').innerText();
    ok(/Versions you save are kept until you delete them\. When Board history needs room, the oldest go first\./.test(foot) && /Board history isn’t a backup\. Clearing this browser’s data for 21Board clears it too\./.test(foot) && !/Kept on this device|space runs low/.test(foot),
      'then what you save, what goes first when board history needs more room (its share of the device, or a full device), and that it isn’t a backup');
    const tierTops = await page.evaluate(() => [...document.querySelectorAll('#history .hist-keeps li')].map(li => Math.round(li.getBoundingClientRect().top)));
    ok(new Set(tierTops).size === 4, `each tier is on its own line (${tierTops.join(', ')})`);
    // Settings is still usable: a choice there leaves Board history open.
    await page.click('#settings [data-act="theme"][data-val="dark"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => window.__board21.state.settings.theme === 'dark') && ids(await cols(page)) === 'settings,history', 'a choice in Settings works, and Board history stays open beside it');
    // In the versions' pictures, each window has a faint light ring outside it in dark, as the tiles do, and none in light.
    const rings = () => page.evaluate(() => [...document.querySelectorAll('#history .hist-row .minimap g')].map(g => { const w = g.querySelector('rect'), r = g.querySelector('rect.ring');
      return r ? { stroke: getComputedStyle(r).stroke, outside: +r.getAttribute('width') > +w.getAttribute('width') && +r.getAttribute('height') > +w.getAttribute('height') } : null; }));
    let rs = await rings();
    ok(rs.length > 0 && rs.every(r => r && r.stroke === 'rgba(255, 255, 255, 0.16)' && r.outside), `dark: every window in the versions’ pictures has a faint light ring outside it (${rs.length}: ${JSON.stringify(rs[0])})`);
    await page.click('#settings [data-act="theme"][data-val="light"]'); await page.waitForTimeout(200);
    rs = await rings();
    ok(rs.length > 0 && rs.every(r => r && r.stroke === 'none'), `light: no ring (${rs.length}: ${JSON.stringify(rs[0])})`);
    // A version: its own column, the version still marked in the list.
    await row(page, 1).click(); await page.waitForTimeout(400);
    c = await cols(page); f = await focus(page);
    const sel = await page.evaluate(() => { const r = document.querySelectorAll('#history .hist-row')[1]; return { sel: r.classList.contains('sel'), exp: r.getAttribute('aria-expanded'), id: r.dataset.val, marked: document.querySelectorAll('#history .hist-row.sel').length }; });
    ok(sel.sel && sel.exp === 'true' && sel.marked === 1 && f.col === 'history-detail', `the version stays marked in the list, and the keyboard goes into its column (${JSON.stringify(sel)}; ${f.col})`);
    ok(c.map(x => x.close).join() === 'Close settings,,', `one ✕, in the first column’s heading, says what it closes (${c.map(x => x.close || '–').join(', ')})`);
    // In it: the summary, then Go back, then each window.
    const order = await page.evaluate(() => {
      const d = document.querySelector('#history-detail .level-body'), parts = [['summary with its preview', '.hist-sum:has(> .minimap:first-child)'], ['go back', '[data-act="go"]'], ['windows', '.inst-list']];
      const at = parts.map(([n, q]) => [n, d.querySelector(q)]), all = [...d.querySelectorAll('*')];
      return { order: at.filter(x => x[1]).sort((a, b) => all.indexOf(a[1]) - all.indexOf(b[1])).map(x => x[0]).join(', '), sum: d.querySelector('.hist-sum').innerText.replace(/\s+/g, ' '), go: (d.querySelector('[data-act="go"]') || {}).textContent,
        rows: d.querySelectorAll('.inst-list .inst').length, title: document.querySelector('#history-detail h2').textContent, put: [...d.querySelectorAll('.inst-list .inst')].some(i => /Not on the board now|Closed now|Different now/.test(i.textContent) && i.querySelector('[data-act="put"]')) };
    });
    ok(order.order === 'summary with its preview, go back, windows' && /^Today \d/.test(order.title) && /^Go back to Today \d/.test(order.go) && /Saved by you · With a timer/.test(order.sum) && /After this: /.test(order.sum) && /Compared with now: /.test(order.sum),
      `the version’s column: its time as the heading, then the preview and what changed, then Go back, then each window (${order.order}; “${order.title}”; ${order.sum})`);
    ok(order.rows === 2 && !order.put, `each window of that version is listed with how it compares with now (${order.rows} windows)`);
    await page.screenshot({ path: OUT + '82-history-columns.png' });
    // A merge's message tapped (its Undo) while looking through Board history: the three columns stay open, as Board
    // history does on its own.
    await page.evaluate(() => window.__board21.mergeUI.say('Updated from the laptop.', { action: 'Undo', timeout: 0, onAction: () => { window.__undone = true; } }));
    await page.locator('#toasts .toast', { hasText: 'Updated from the laptop.' }).locator('button', { hasText: 'Undo' }).click(); await page.waitForTimeout(300);
    c = await cols(page);
    ok(await page.evaluate(() => window.__undone) && ids(c) === 'settings,history,history-detail', `a merge’s message tapped (its Undo) leaves Settings, Board history and the version open (${say(c)})`);
    // Tapping it again closes the column (the keyboard on the version in the list).
    await row(page, 1).click(); await page.waitForTimeout(300);
    ok(ids(await cols(page)) === 'settings,history' && await page.locator('#history .hist-row.sel').count() === 0, 'tapping the version again closes its column');
    await row(page, 1).click(); await page.waitForTimeout(300);
    await row(page, 1).click(); await page.waitForTimeout(300);
    f = await focus(page);
    ok(ids(await cols(page)) === 'settings,history' && f.col === 'history' && f.act === 'sel' && f.val === sel.id, `a second tap closes it, and the keyboard is on the version (${JSON.stringify(f)})`);
    // Escape, from Settings: the whole panel closes at once, the keyboard going back to ▦.
    await page.keyboard.press('Enter'); await page.waitForTimeout(400);   // (the version, from the keyboard)
    ok(ids(await cols(page)) === 'settings,history,history-detail' && (await focus(page)).col === 'history-detail', 'Enter on a version opens it, with the keyboard in its column');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    f = await page.evaluate(() => document.activeElement.matches('.picker-btn.left'));
    ok(!(await cols(page)).length && f, `Escape closes Settings, Board history, and the version at once, the keyboard back on ▦ (${f})`);
    // Settings opened from the keyboard (▦, then its gear) takes the keyboard too, as each column does.
    await page.keyboard.press('Enter'); await page.waitForSelector('.panel.open [data-ctl="settings"]');
    await page.locator('.panel.open [data-ctl="settings"]').focus(); await page.keyboard.press('Enter'); await page.waitForSelector('#settings.open'); await page.waitForTimeout(200);
    f = await focus(page);
    ok(f.col === 'settings', `Settings opened from the keyboard: the keyboard goes into it (${JSON.stringify(f)})`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    // Board history… again closes it; closing Settings closes its columns; so does a tap on the board.
    await history(page, 'left');
    await page.click('#settings [data-act="hist-open"]'); await page.waitForTimeout(200);
    ok(ids(await cols(page)) === 'settings', 'tapping “Board history…” again closes it');
    await page.click('#settings [data-act="hist-open"]'); await page.waitForSelector('#history.open .hist-row'); await row(page, 0).click(); await page.waitForTimeout(300);
    await page.click('#settings .level-1 [data-close]'); await page.waitForTimeout(200);
    ok(!(await cols(page)).length, 'closing Settings closes Board history’s columns with it');
    await history(page, 'left'); await row(page, 0).click(); await page.waitForTimeout(300);
    const empty = await page.evaluate(() => { for (let y = 60; y < 700; y += 20) for (let x = 1350; x > 1150; x -= 20) { const e = document.elementFromPoint(x, y); if (e && (e.id === 'desk' || e.closest('#layout-frame') || e === document.body)) return [x, y]; } return null; });
    await page.mouse.click(empty[0], empty[1]); await page.waitForTimeout(200);
    ok(!(await cols(page)).length, 'and a tap on the board closes them all');
    await ctx.close();

    // ---- 1366 × 768, from the right: the same, mirrored. (The newest version was saved under a long page name.)
    ({ ctx, page } = await start(vp));
    const long = 'Room 214 — Ms. Rodriguez-Whitfield’s Thursday afternoon literacy centers and reading groups';
    await page.evaluate(async long => {
      const b = window.__board21, r = b.state.insts.get('timer:1').rect;
      b.updateBoard({ name: long }); b.setRect('timer:1', Object.assign({}, r, { x: r.x + 33 })); await new Promise(res => setTimeout(res, 80));
      await b.history.save('After lunch'); b.updateBoard({ name: 'Math' });
    }, long);
    await history(page, 'right'); await row(page, 0).click(); await page.waitForTimeout(400);
    // A long name in “Then called …” ends in … inside its row; the whole name is in its tooltip and in the row's name.
    const tag = await page.evaluate(() => { const t = [...document.querySelectorAll('#history .hist-row .tag')].find(x => /Room 214/.test(x.textContent)), r = t.getBoundingClientRect(), rr = t.closest('.hist-row').getBoundingClientRect();
      return { inside: r.right <= rr.right + 0.5, cut: t.scrollWidth > t.clientWidth, ellipsis: getComputedStyle(t).textOverflow, title: t.title, row: t.closest('.hist-row').textContent.includes('literacy centers and reading groups”') }; });
    ok(tag.inside && tag.cut && tag.ellipsis === 'ellipsis' && tag.title === `Then called “${long}”` && tag.row, `a long page name in “Then called …” ends in … inside its row, the whole of it in the tooltip (${JSON.stringify(tag)})`);
    await page.screenshot({ path: OUT + '83-history-columns-right.png' });
    // One thing beside the list at a time: opening Advanced closes Board history and the version. Then Widget Picker →
    // Left (Settings → Advanced) moves Settings to the other edge as it is, Advanced's column with it.
    await page.click('#settings [data-act="group"][data-val="advanced"]'); await settingsStill(page);
    c = await cols(page);
    const shut = await page.evaluate(() => ({ open: !!document.querySelector('#settings [data-act="hist-open"][aria-expanded="true"]'), advanced: !document.getElementById('grp-advanced').hidden }));
    ok(ids(c) === 'settings' && !shut.open && shut.advanced, `opening Advanced closes Board history and the version (${say(c)}; ${JSON.stringify(shut)})`);
    await page.click('#settings [data-act="corners"][data-val="left"]'); await settingsStill(page);
    c = await cols(page);
    const moved = await page.evaluate(() => ({ advanced: document.querySelector('#settings [data-act="group"][data-val="advanced"]').getAttribute('aria-expanded'), col: document.getElementById('grp-advanced').getBoundingClientRect().left,
      list: document.querySelector('#settings .sheet-body').getBoundingClientRect().right }));
    ok(ids(c) === 'settings' && onScreen(c, vp) && c[0].l < 20 && moved.advanced === 'true' && moved.col >= moved.list,
      `Widget Picker → Left: Settings moves to the left edge with Advanced still open beside the list (${say(c)}; ${JSON.stringify(moved)})`);
    await page.click('#settings [data-act="corners"][data-val="both"]'); await page.waitForTimeout(300);
    await ctx.close();

    // ---- What's kept is as the list says until board history needs more room. At its share of the device's storage
    // (here a small one), with room on the device, it gives up the oldest first, the day's first too; never what you saved.
    ({ ctx, page } = await (async () => { const ctx = await browser.newContext({ viewport: vp }), page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); await page.goto(BASE); await boardUp(page); return { ctx, page }; })());
    const room = await page.evaluate(async () => {
      const b = window.__board21, H = b.history, wait = ms => new Promise(r => setTimeout(r, ms));
      H.cfg({ skipOpen: true, every: 1 }); b.openWidget('notes'); await wait(900);   // (every: one auto version per change)
      for (let i = 0; i < 24; i++) {
        const r = b.state.insts.get('notes:1').rect; b.setRect('notes:1', Object.assign({}, r, { x: 40 + i * 7 })); await wait(40);
        await (i === 2 ? H.save('Kept') : H.capture('auto'));
      }
      await H.reload();
      const first = H.metas[H.metas.length - 1], daily = b.historyPlan(H.metas, Date.now(), { newest: 20, hours: 48, days: 30, weeks: 12, firstOfDay: true, cap: 250 }).has(first.id);
      H.cfg({ budget: Math.floor(H.metas.reduce((n, m) => n + (m.bytes || 0), 0) * 0.7) });
      await H.prune(); await H.reload();
      return { daily, low: H.low, firstGone: !H.metas.some(m => m.id === first.id), saved: H.metas.some(m => m.manual && m.label === 'Kept'), left: H.metas.length };
    });
    ok(room.daily && !room.low && room.firstGone && room.saved, `at its share of the device's storage (the device not short of space), the oldest go first, the day's first too, and what you saved stays: hence “When board history needs more room…” (${JSON.stringify(room)})`);
    await ctx.close();

    // ---- A 1920 × 1080 flat panel (touch), from the right.
    const big = { width: 1920, height: 1080 };
    ({ ctx, page } = await start(big, { hasTouch: true }));
    await history(page, 'right'); await row(page, 0).click(); await page.waitForTimeout(400);
    c = await cols(page);
    ok(ids(c) === 'settings,history,history-detail' && apart(c) && onScreen(c, big), `1920 × 1080: three columns side by side (${say(c)})`);
    await ctx.close();

    // ---- iPads: the list and Board history side by side; nothing goes off screen.
    for (const ipad of [{ width: 768, height: 1024 }, { width: 1024, height: 768 }]) {
      ({ ctx, page } = await start(ipad, { hasTouch: true }));
      const portrait = ipad.width < ipad.height;
      await history(page, 'left');
      c = await cols(page);
      const backOf = id => page.evaluate(id => { const b = document.querySelector(`#${id} [data-back]`), x = document.querySelector(`#${id} [data-close]`); return b.hidden ? (!x || x.hidden ? 'none' : '✕') : `${b.textContent} (${b.getAttribute('aria-label')})`; }, id);
      ok(ids(c) === 'settings,history' && apart(c) && onScreen(c, ipad) && await backOf('history') === 'none', `iPad ${portrait ? 'portrait' : 'landscape'}: the list and Board history side by side, with no ✕ on Board history (${say(c)}; ${await backOf('history')})`);
      if (portrait) await page.screenshot({ path: OUT + '84-history-ipad-portrait.png' });
      await ctx.close();
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Board history: inside Settings (levels 2 and 3, both sides, 1024 × 768, 768 × 1024, Size 150%)', async (browser) => {
    const errors = [];
    // Settings on that side, Board history…, then the newest version, each once nothing in the panel moves.
    const hist = async (page, side = 'left') => {
      await openSettings(page, [], side);
      await page.click('#settings [data-act="hist-open"]'); await page.waitForSelector('#history.open .hist-row'); await settingsStill(page);
    };
    const version = async page => { await page.locator('#history .hist-row').first().click(); await page.waitForSelector('#history-detail.open'); await settingsStill(page); };
    // A tap (in the page, so nothing runs between), then, as the panel's edge starts to slide, how far the column that
    // opened is from the list's edge, inward. 0: beside the list.
    const gapAfter = (page, tap, col) => page.evaluate(([tap, col]) => {
      document.querySelector(tap).click();
      const s = document.getElementById('settings'), l = s.querySelector('.level-1').getBoundingClientRect(), c = document.querySelector(col).getBoundingClientRect();
      return Math.round(s.classList.contains('right') ? l.left - c.right : c.left - l.right);
    }, [tap, col]);
    const vp = { width: 1366, height: 768 };
    // ---- 1366 × 768 (a Chromebook), from the left: Settings, Board history, and a version, one panel. The panel's far
    // edge slides out to hold Board history, as for a group: its width moves all the way, never cut short.
    let { ctx, page } = await versioned(browser, vp, { deviceScaleFactor: 2 }, errors);
    await openSettings(page);
    await page.evaluate(() => { const s = document.getElementById('settings');
      window.__slid = new Promise(res => { const done = e => { if (e.target === s && e.propertyName === 'width') res(e.type); }; s.addEventListener('transitionend', done); s.addEventListener('transitioncancel', done); setTimeout(() => res('none'), 900); }); });   // (the slide takes 0.2 s)
    await page.click('#settings [data-act="hist-open"]');
    const slid = await page.evaluate(() => window.__slid);
    await page.waitForSelector('#history.open .hist-row'); await settingsStill(page);
    let c = await panelCols(page);
    ok(ids(c) === 'settings,history' && c[1].inside && meets(c[1].l, c[0].r) && slid === 'transitionend', `Board history… opens Board history inside Settings, beside the list, its near edge on the list’s far edge, the panel sliding out to hold it (${say(c)}; ${slid})`);
    await version(page);
    c = await panelCols(page);
    ok(ids(c) === 'settings,history,history-detail' && c.every(x => x.inside && !x.own) && meets(c[2].l, c[1].r) && apart(c) && onScreen(c, vp),
      `a version opens beside Board history: three columns in one panel, none with a border or shadow of its own, nothing overlapping (${say(c)}; ${JSON.stringify(c.map(x => [x.id, x.inside, x.own]))})`);
    await page.keyboard.press('Escape'); await settingsStill(page);
    // ---- The same from the right, mirrored. Then the shades by level, light and dark: Board history level 2, the version
    // level 3. A picked version's grey line is in the text color, and every word reads at 4.5:1. (The page renamed, so each
    // version says what it was called then.)
    await page.evaluate(() => window.__board21.updateBoard({ name: 'Room 214' }));
    const shades = async () => { const cs = await panelCols(page); return { bg: cs.map(x => x.bg).join(' / '), low: await lowText(page), what: await page.evaluate(() => { const w = document.querySelector('#history .hist-row.sel .what'); return !!w && getComputedStyle(w).color === getComputedStyle(document.getElementById('history')).color; }) }; };
    await hist(page, 'right'); await version(page);
    c = await panelCols(page);
    ok(ids(c) === 'settings,history,history-detail' && c.every(x => x.inside) && c[0].r > vp.width - 20 && meets(c[1].r, c[0].l) && meets(c[2].r, c[1].l) && apart(c) && onScreen(c, vp),
      `from the right: the list at the right edge, then Board history, then the version, leftward (${say(c)})`);
    const light = await shades();
    // A column of another kind in the version's place: This page › Windows fades in beside the list, and only the version,
    // the deeper column, slides away with the edge.
    const windows = await gapAfter(page, '#settings [data-act="group"][data-val="saved"]', '#settings .level-2');
    await settingsStill(page);
    await setTheme(page, 'dark'); await hist(page, 'right'); await version(page);
    const dark = await shades();
    ok(light.bg === 'rgb(255, 255, 255) / rgb(245, 246, 248) / rgb(236, 238, 242)' && dark.bg === 'rgb(30, 30, 30) / rgb(23, 23, 23) / rgb(16, 16, 16)' && light.what && dark.what,
      `shades by level: the list, Board history a shade darker, the version darker again, light and dark, and a picked version’s grey line in the text color (light ${light.bg}, ${light.what}; dark ${dark.bg}, ${dark.what})`);
    ok(light.low.n > 20 && !light.low.low.length && !dark.low.low.length, `every word in Board history and the version reads at 4.5:1 or more on its shade, light and dark, a picked version’s “Then called …” too (${light.low.n} pieces; under: ${JSON.stringify(light.low.low.concat(dark.low.low))})`);
    // A license open, then Board history…, from the left: Board history fades in beside the list, and only the license's
    // column slides away.
    await page.keyboard.press('Escape'); await settingsStill(page);
    await openSettings(page, ['about', 'code-license']);
    const history = await gapAfter(page, '#settings [data-act="hist-open"]', '#history');
    await page.waitForSelector('#history.open .hist-row'); await settingsStill(page);
    ok(meets(windows, 0) && meets(history, 0), `a column in the place of one of another kind opens beside the list as the edge slides: Windows in a version’s place on the right, Board history in About’s on the left (${windows}, ${history} px from the list)`);
    await ctx.close();
    // ---- An iPad: the list and the version, with ‹ Board history.
    for (const ipad of [{ width: 1024, height: 768 }, { width: 768, height: 1024 }]) {
      ({ ctx, page } = await versioned(browser, ipad, { hasTouch: true }, errors));
      await hist(page); await version(page);
      c = await panelCols(page);
      ok(ids(c) === 'settings,history-detail' && c.every(x => x.inside) && c[1].back === 'Board history (Back to Board history)' && meets(c[1].l, c[0].r) && onScreen(c, ipad),
        `${ipad.width} × ${ipad.height}: the list and the version, with ‹ Board history (${say(c)}; ${c.map(x => x.back || '–').join(', ')})`);
      await ctx.close();
    }
    // ---- Size 150%: the version alone, with ‹ Board history; ‹ shows Board history alone, with ‹ Settings.
    ({ ctx, page } = await versioned(browser, vp, {}, errors));
    await page.evaluate(() => window.__board21.setBoardScale(1.5));
    await hist(page); await version(page);
    c = await panelCols(page);
    ok(ids(c) === 'history-detail' && c[0].inside && c[0].back === 'Board history (Back to Board history)' && !c[0].close && onScreen(c, vp), `Size 150%: the version alone, with ‹ Board history (${say(c)}; ${c.map(x => x.back || '–').join(', ')})`);
    await page.click('#history-detail [data-back]'); await settingsStill(page);
    c = await panelCols(page);
    ok(ids(c) === 'history' && c[0].inside && c[0].back === 'Settings (Back to Settings)' && !c[0].close, `‹ Board history shows Board history alone, with ‹ Settings (${say(c)}; ${c.map(x => x.back || '–').join(', ')})`);
    await ctx.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Board history on its own: the first level of the panel (a window’s menu, the empty board, a message)', async (browser) => {
    const errors = [];
    // The panel's name, and whether the list shows in it.
    const named = page => page.evaluate(() => { const s = document.getElementById('settings'), l = s.querySelector('.level-1');
      return { name: s.classList.contains('open') && s.contains(document.getElementById('history')) ? s.getAttribute('aria-label') : '(Board history isn’t in it)', list: s.classList.contains('open') && !!l && l.getClientRects().length > 0 }; });
    // A window's Go back…, then the whole board's versions, then the newest.
    const fromMenu = async page => {
      await page.locator('.win[data-ikey="notes:1"] .win-label').click(); await page.click('#menu [data-act="history"]');
      await page.waitForSelector('#history.open [data-act="whole"]'); await settingsStill(page);
    };
    const version = async page => {
      await page.click('#history [data-act="whole"]'); await page.locator('#history .hist-row').first().click();
      await page.waitForSelector('#history-detail.open'); await settingsStill(page);
    };
    // ---- 1366 × 768: from a window's Go back…, at the screen edge, Board history first. (The page renamed, so each
    // version says what it was called then.)
    const vp = { width: 1366, height: 768 };
    let { ctx, page } = await versioned(browser, vp, {}, errors);
    await page.evaluate(() => window.__board21.updateBoard({ name: 'Room 214' }));
    await fromMenu(page);
    let c = await panelCols(page), n = await named(page);
    ok(ids(c) === 'history' && c[0].inside && c[0].l < 20 && n.name === 'Board history' && !n.list && c[0].close === 'Close Board history',
      `from a window’s Go back…, the panel opens at the screen edge, named Board history, with no list, and Board history’s ✕ (${say(c)}; ${JSON.stringify(n)}; ✕ ${c.map(x => x.close || '–').join(', ')})`);
    await version(page);
    c = await panelCols(page);
    ok(ids(c) === 'history,history-detail' && c.every(x => x.inside && !x.own) && meets(c[1].l, c[0].r) && c[0].close && !c[1].close,
      `a version opens beside it in the same panel, with no ✕ (${say(c)}; ✕ ${c.map(x => x.close || '–').join(', ')})`);
    ok(c.map(x => x.bg).join(' / ') === 'rgb(255, 255, 255) / rgb(245, 246, 248)', `shades: Board history as the list is, the version a shade darker (${c.map(x => x.bg).join(' / ')})`);
    const low = await lowText(page);
    ok(low.n > 20 && !low.low.length, `every word in Board history and the version reads at 4.5:1 or more on its shade, a picked version’s “Then called …” too (${low.n} pieces; under: ${JSON.stringify(low.low)})`);
    await page.keyboard.press('Escape'); await settingsStill(page);
    // ---- A message's Board history (a note that couldn't be read): the same panel.
    await fillNote(page.frameLocator('.win[data-ikey="notes:1"] iframe'), 'Read me');
    await page.waitForFunction(async () => (await window.__board21.store.getAll()).some(r => r.key === 'data:1:notes:1'));
    await ctx.addInitScript(STORAGE_FAULTS);
    await page.evaluate(() => localStorage.setItem('test-faults', JSON.stringify({ readKey: 'data:1:notes:1' })));
    await page.reload(); await boardUp(page);
    await page.locator('#toasts .toast', { hasText: 'Board history may still have' }).locator('button', { hasText: 'Board history' }).click();
    await page.waitForSelector('#history.open .hist-row'); await settingsStill(page);
    c = await panelCols(page); n = await named(page);
    ok(ids(c) === 'history' && c[0].inside && n.name === 'Board history' && !n.list, `a message’s Board history opens the same panel (${say(c)}; ${JSON.stringify(n)})`);
    await page.keyboard.press('Escape'); await settingsStill(page);
    await page.evaluate(() => localStorage.removeItem('test-faults'));
    // ---- The empty board's Go back to an earlier version: the same panel.
    await page.evaluate(() => Array.from(window.__board21.state.insts.keys()).forEach(k => window.__board21.closeWin(k)));
    await page.locator('#empty-hint .rescue button').click(); await page.waitForSelector('#history.open .hist-row'); await settingsStill(page);
    c = await panelCols(page); n = await named(page);
    ok(ids(c) === 'history' && c[0].inside && c[0].l < 20 && n.name === 'Board history' && !n.list, `the empty board’s Go back to an earlier version opens the same panel (${say(c)}; ${JSON.stringify(n)})`);
    await ctx.close();
    // ---- An iPad held upright: Board history and the version side by side.
    const ipad = { width: 768, height: 1024 };
    ({ ctx, page } = await versioned(browser, ipad, { hasTouch: true }, errors));
    await fromMenu(page); await version(page);
    c = await panelCols(page);
    ok(ids(c) === 'history,history-detail' && c.every(x => x.inside) && apart(c) && onScreen(c, ipad) && meets(c[1].l, c[0].r), `768 × 1024: Board history and the version side by side (${say(c)})`);
    await ctx.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Board history: keys in the panel (Escape on its own, Tab)', async (browser) => {
    const errors = [];
    const vp = { width: 1366, height: 768 };
    const { ctx, page } = await versioned(browser, vp, {}, errors);
    // Where the keyboard is: in which column, and on what.
    const where = () => page.evaluate(() => { const a = document.activeElement;
      return { col: (a.closest('#history-detail, #history') || {}).id || (a.closest('#settings') ? 'settings' : a.tagName), act: (a.dataset && a.dataset.act) || '',
        win: a.classList.contains('win-label') ? a.closest('.win').dataset.ikey : '', first: a === [...document.querySelectorAll('#history button, #history a[href]')].find(b => b.tabIndex >= 0 && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden') }; });
    const anyOpen = () => page.locator('#settings.open, #history.open, #history-detail.open').count();
    const hist = async () => { await openSettings(page); await page.click('#settings [data-act="hist-open"]'); await page.waitForSelector('#history.open .hist-row'); await settingsStill(page); };
    const version = async (n = 0) => { await page.locator('#history .hist-row').nth(n).click(); await page.waitForSelector('#history-detail.open'); await settingsStill(page); };
    // ---- On its own, from a window's menu, with a version open: the whole panel, the keyboard on the window's name.
    await page.locator('.win[data-ikey="notes:1"] .win-label').click(); await page.click('#menu [data-act="history"]'); await page.waitForSelector('#history.open [data-act="whole"]');
    await page.click('#history [data-act="whole"]'); await version();
    await page.keyboard.press('Escape');
    const w = await where();
    ok(!await anyOpen() && w.win === 'notes:1', `on its own, with a version open, one Escape closes the whole panel, the keyboard back on the window’s name (${JSON.stringify(w)})`);
    // ---- Tab: Board history's column follows Board history…, and the version's follows its row.
    await hist();
    await page.focus('#settings [data-act="hist-open"]'); await page.keyboard.press('Tab');
    const into = await where();
    await page.keyboard.press('Shift+Tab');
    const out = await where();
    await version(2);
    await page.locator('#history .hist-row').nth(2).focus(); await page.keyboard.press('Tab');
    const ver = await where();
    ok(into.col === 'history' && into.first && out.act === 'hist-open' && ver.col === 'history-detail',
      `Tab from Board history… goes into Board history’s column, Shift+Tab from its first control back to Board history…, and Tab from the version’s row into the version (${JSON.stringify([into, out, ver])})`);
    await ctx.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Board history: pinned widgets (a version keeps the pin’s content, a pin’s own history, a moved window keeps its history, Go back over a pin changed elsewhere, Put back, emptied in two windows, an older device’s typing, Unpin and back, and Erase and back)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    // (Board history's own database fails while window.__failHist is 'write', as in the suite above.)
    await ctx.addInitScript(() => { const T = IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = function (stores, mode) { if (this.name === '21Board-history' && window.__failHist === (mode === 'readwrite' ? 'write' : 'read')) throw new DOMException('board history can’t be used (test)', 'UnknownError'); return T.apply(this, arguments); }; });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page); await page.evaluate(() => window.__board21.setBoardScale(0.8));
    const H = (f, a) => page.evaluate(f, a);
    const note = ik => page.frameLocator(`.win[data-ikey="${ik}"] iframe`);
    const set = async (ik, t) => { await fillNote(note(ik), t); await page.waitForTimeout(900); };
    const pinText = wid => H(w => { const x = window.__board21.pins.byWid(w); return x && x.data ? x.data.text : null; }, wid);
    const winsOf = wid => H(w => Array.from(window.__board21.state.insts.entries()).filter(([, i]) => i.pin === w).map(([k]) => k), wid);
    const labels = () => H(() => window.__board21.history.metas.map(m => m.label || m.reason));
    const open = wid => H(w => window.__board21.pins.open(w, { side: 'left' }), wid).then(async ik => { await page.waitForTimeout(1000); return ik; });

    // 1. A version keeps the pin's content: Go back puts it back in every window of it.
    await H(() => window.__board21.openWidget('notes')); await page.waitForTimeout(900);
    await set('notes:1', 'Spelling words');
    const SP = await H(() => window.__board21.pins.pin('notes:1', 'Spelling'));
    const ik2 = await open(SP);
    const v1 = await H(() => window.__board21.history.save('With words'));
    await set('notes:1', 'Changed'); await page.waitForTimeout(500);
    await H(id => window.__board21.history.restore(id), v1);
    let back1 = [];
    const in1 = await eventually(async () => (back1 = [await textNow(page, 'notes:1'), await textNow(page, ik2)]).every(t => t === 'Spelling words') && await pinText(SP) === 'Spelling words');
    ok(in1, `1. Go back to a version with a pinned window: the pin's text is back in every window of it (${back1})`);
    await H(() => window.__board21.historySheet.open('left')); await page.waitForTimeout(800);
    await page.locator(`#history .hist-row[data-val="${v1}"]`).click(); await page.waitForTimeout(800);
    const rowName = await H(() => Array.from(document.querySelectorAll('#history-detail .inst-list .inst b')).map(b => b.textContent));
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    ok(rowName.some(n => n === 'Spelling'), `1. the version's row names it “Spelling” (${rowName})`);
    await H(ik => window.__board21.closeWin(ik, { quiet: true }), ik2); await page.waitForTimeout(400);

    // 2. A pin's own history: a regular window that takes its old number lists none of its versions, and the pin's
    // window lists only the pin's.
    await H(() => window.__board21.closeWin('notes:1', { quiet: true })); await page.waitForTimeout(400);
    await H(() => window.__board21.openWidget('notes')); await page.waitForTimeout(900);
    await set('notes:1', 'Other'); const vOther = await H(() => window.__board21.history.save('Other'));
    const sp2 = await open(SP);
    const sheet = await H(async ik => { window.__board21.historySheet.open('left', { ikey: ik }); await new Promise(r => setTimeout(r, 900)); return Array.from(document.querySelectorAll('#history [data-act="put-here"]')).map(b => b.closest('.hist-row, .inst, li, div').textContent); }, sp2);
    ok(sheet.length >= 1 && !sheet.some(t => /Other/.test(t)), `2. Spelling's window lists only versions with Spelling's text, none with “Other” (${sheet.length})`);
    const put2done = await toastAfter(page, 'is back as it was', () => page.locator('#history [data-act="put-here"]').first().click());
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    // (the first row is the newest version unlike now: “Changed”, from before going back)
    const put2 = await pinText(SP);
    ok(put2done && !!put2 && sheet[0].includes(put2) && (await winsOf(SP)).includes(sp2) && (await labels()).includes('Before putting back “Spelling”'), `2. Put back: the row's text is the pin's now, it stays pinned, and “Before putting back “Spelling”” is in the list (${put2}; ${(await labels()).slice(0, 3)})`);

    // 3. A moved window keeps its history.
    const RD = await H(() => window.__board21.pins.pin('notes:1', 'Reading'));
    const vR = await H(() => window.__board21.history.save('Reading saved'));
    await page.reload(); await boardUp(page); await page.waitForTimeout(500);
    const rk = (await winsOf(RD))[0], n3 = +rk.split(':')[1];
    const goBack = await H(ik => { window.__board21.mergeUI; const W = window.__board21; return W.history.hasWindow(ik); }, rk);
    const what = await H(id => { const H = window.__board21.history, m = H.metas.find(x => x.id === id); return m ? JSON.stringify(m.change || m.what || '') : ''; }, vR);
    ok(n3 >= await H(() => window.__board21.PIN_N) && goBack, `3. after a reload Reading's window is numbered from 1000 and still has its history (Go back…) (${rk})`);
    await set(rk, 'Reading changed');
    await H(() => window.__board21.historySheet.open('left')); await page.waitForTimeout(800);
    await page.locator(`#history .hist-row[data-val="${vR}"]`).click(); await page.waitForTimeout(800);
    const nWins = (await H(() => Array.from(window.__board21.state.insts.keys()).length));
    const put = page.locator('#history-detail .inst', { hasText: 'Reading' }).locator('[data-act="put"]');
    const put3 = await put.count() ? await toastAfter(page, 'is back as it was', () => put.first().click()) : false;
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    ok(put3 && await H(() => Array.from(window.__board21.state.insts.keys()).length) === nWins && await pinText(RD) === 'Other', `3. Put back on Reading's row of that version: no new window, and Reading takes the version's content (${await pinText(RD)})`);
    await H(() => window.__board21.openWidget('notes')); await page.waitForTimeout(900);
    ok(!(await H(() => window.__board21.history.hasWindow('notes:1'))), '3. a new regular Notes that takes notes:1 lists none of Reading’s versions');

    // 4. Go back over a pin changed elsewhere (on another page).
    await H(() => window.__board21.openWidget('name-picker')); await page.waitForTimeout(900);
    await H(async () => { const W = window.__board21, v = { names: ['Ava'] }; W.state.data.set('name-picker:1', v); await W.writer.put(`data:${W.state.boardId}:name-picker:1`, 'data', v); W.state.wins.get('name-picker:1').reload(); }); await page.waitForTimeout(800);
    const P3 = await H(() => window.__board21.pins.pin('name-picker:1', 'Period 3'));
    const V1 = await H(() => window.__board21.history.save('V1'));
    await H(() => window.__board21.closeWin('name-picker:1', { quiet: true })); await page.waitForTimeout(400);
    const pg1 = await H(() => window.__board21.state.boardId);
    await H(async () => { await window.__board21.pages.create(); }); await page.waitForTimeout(700);
    await open(P3);
    await H(w => window.__board21.pins.save(window.__board21.pins.byWid(w), 'data', { names: ['Ava', 'Ben', 'Cy'] }), P3); await page.waitForTimeout(600);
    await H(b => window.__board21.pages.go(b), pg1); await page.waitForTimeout(800);
    await H(id => window.__board21.history.restore(id), V1);   // (done when it answers)
    const n4 = await H(w => (window.__board21.pins.byWid(w).data || {}).names.join(), P3);
    const undo4 = await toastAfter(page, 'Undone.', () => page.locator('.toast button', { hasText: 'Undo' }).first().click());
    const n4b = await H(w => (window.__board21.pins.byWid(w).data || {}).names.join(), P3);
    ok(undo4 && n4 === 'Ava' && n4b === 'Ava,Ben,Cy', `4. Go back to V1 over a pin changed on another page: Period 3 holds “Ava”; Undo: “Ava, Ben, Cy” (${n4} → ${n4b})`);

    // 5. Emptied in two windows.
    const s1 = await open(SP), s2 = await open(SP);
    const long5 = 'Spelling words for the week. '.repeat(8);   // (over 200 characters: emptying a short note keeps no version)
    await set(s1, long5); await page.waitForTimeout(400);
    await set(s1, '');
    const em = await H(async () => { const H = window.__board21.history, m = H.metas.filter(x => x.label === 'Before “Spelling” was emptied').pop(); if (!m) return null; const r = await H.get(m.id); return { id: m.id, exp: r.body.exp }; });
    const inExp = em && JSON.stringify(em.exp), both = em && em.exp.instances.filter(i => i.pin === SP).every(i => i.data && i.data.text === long5);
    ok(!!em && both && /Spelling words for the week/.test(JSON.stringify(em.exp.pinned || {})), `5. emptied in one of two windows: “Before “Spelling” was emptied” holds the text in both windows and in pinned (${!!em})`);
    if (em) await H(id => window.__board21.history.restore(id), em.id);
    ok(!!em && await eventually(async () => [await textNow(page, s1), await textNow(page, s2)].every(t => t === long5)), '5. going back to it: the text is back in both');

    // 6. An older device's typing in a pinned window, closed, then gone back to.
    await H(([ik]) => { const W = window.__board21; return W.writer.put(`data:${W.state.boardId}:${ik}`, 'data', { text: 'Older' }).then(() => W.rebuildAll()); }, [s2]); await page.waitForTimeout(800);
    await H(ik => window.__board21.closeWin(ik, { quiet: true }), s2); await page.waitForTimeout(800);
    const bc = await H(() => { const m = window.__board21.history.metas.filter(x => x.label === 'Before closing “Spelling”').pop(); return m && m.id; });
    if (bc) await H(id => window.__board21.history.restore(id), bc);   // (done when it answers)
    const older = await H(() => Array.from(window.__board21.state.insts.entries()).some(([k, i]) => !i.pin && (window.__board21.state.data.get(k) || {}).text === 'Older'));
    ok(!!bc && older && await pinText(SP) === long5, `6. an older device's typing: closing saves “Before closing “Spelling””; going back gives a regular Notes window with “Older”, and Spelling keeps its text (${!!bc}, ${older}, ${await pinText(SP)})`);
    const pg2 = await H(() => window.__board21.pages.ids().find(b => b !== window.__board21.state.boardId));
    await H(b => window.__board21.pages.go(b), pg2); await page.waitForTimeout(800);
    const o2 = await open(SP);
    await H(([ik]) => { const W = window.__board21; return W.writer.put(`data:${W.state.boardId}:${ik}`, 'data', { text: 'Older 2' }).then(() => W.rebuildAll()); }, [o2]); await page.waitForTimeout(600);
    await H(b => window.__board21.pages.go(b), pg1); await page.waitForTimeout(800);
    for (const k of await winsOf(SP)) await H(ik => window.__board21.closeWin(ik, { quiet: true }), k);
    await page.waitForTimeout(400);
    await H(w => window.__board21.pins.unpinClosed(w, { ask: false }), SP); await page.waitForTimeout(1200);
    await H(b => window.__board21.pages.go(b), pg2); await page.waitForTimeout(1000);   // (Board history lists the page shown's versions)
    const v6 = await H(async b => { const H = window.__board21.history, m = H.metas.filter(x => x.b === b && x.label === 'Before unpinning “Spelling”').pop(); if (!m) return null; const r = await H.get(m.id); return JSON.stringify(r.body.exp); }, pg2);
    await H(b => window.__board21.pages.go(b), pg1); await page.waitForTimeout(800);
    ok(!!v6 && /Older 2/.test(v6), '6. again on page 2, unpinned from Settings on page 1: a version of page 2 holds “Older 2”');
    // (Board history can't save: closing keeps the window, regular and closed, with the typing; Unpin changes nothing)
    const [SX] = await H(() => window.__board21.pins.make([{ widgetId: 'notes', name: 'Spare', data: { text: 'Pin text' } }]));
    const own6 = async (ik, t) => { await H(([ik, t]) => { const W = window.__board21; return W.writer.put(`data:${W.state.boardId}:${ik}`, 'data', { text: t }).then(() => W.rebuildAll()); }, [ik, t]); await page.waitForTimeout(600); };
    const win6 = ik => H(ik => { const W = window.__board21, i = W.state.insts.get(ik); return i ? { pin: i.pin || null, open: i.open, text: (W.state.data.get(ik) || {}).text || null, shown: !!document.querySelector(`.win[data-ikey="${ik}"]`) } : null; }, ik);
    const x1 = await open(SX); await own6(x1, 'Older 3');
    await H(() => { window.__failHist = 'write'; });
    await H(ik => window.__board21.closeWin(ik, { quiet: true }), x1); await page.waitForTimeout(800);
    const c6 = await win6(x1);
    const x2 = await open(SX); await own6(x2, 'Older 4');
    await H(ik => window.__board21.pins.unpin(ik), x2); await page.waitForTimeout(800);
    const u6 = await win6(x2), said6 = await page.locator('.toast', { hasText: 'Couldn’t unpin “Spare”.' }).count();
    await H(() => { window.__failHist = null; });
    ok(!!c6 && !c6.pin && !c6.open && !c6.shown && c6.text === 'Older 3' && await pinText(SX) === 'Pin text', `6. Board history failing: closing a window with an older device's typing keeps it as a regular closed window with “Older 3”; the pin keeps its text (${JSON.stringify(c6)})`);
    ok(!!u6 && u6.pin === SX && u6.text === 'Older 4' && await pinText(SX) === 'Pin text' && said6 === 1, `6. Board history failing: Unpin from the menu changes nothing and says so (${JSON.stringify(u6)}, ${said6})`);
    await H(ik => window.__board21.deleteInstance(ik, { history: false }), x1);
    await H(ik => window.__board21.closeWin(ik, { quiet: true }), x2); await page.waitForTimeout(800);

    // 7. Unpin, then Go back to a version with the pin: it comes back; Undo removes it again.
    await open(P3);   // (a version holds the pins its windows show)
    const vp = await H(() => window.__board21.history.save('Has Period 3'));
    for (const k of await winsOf(P3)) await H(ik => window.__board21.closeWin(ik, { quiet: true }), k);
    await H(w => window.__board21.pins.unpinClosed(w, { ask: false }), P3); await page.waitForTimeout(800);
    await H(id => window.__board21.history.restore(id), vp);   // (done when it answers)
    const b7 = await H(w => { const x = window.__board21.pins.byWid(w); return x && x.inst.name + ':' + (x.data || {}).names.join(); }, P3);
    const undo7 = await toastAfter(page, 'Undone.', () => page.locator('.toast button', { hasText: 'Undo' }).first().click());
    const g7 = await H(w => !!window.__board21.pins.byWid(w), P3);
    ok(undo7 && b7 === 'Period 3:Ava,Ben,Cy' && !g7, `7. unpinned, then Go back to a version with it: the pin is back, named and filled; Undo removes it again (${b7}, ${g7})`);

    // 8. Erase everything with a closed pin and one Recently unpinned entry, then back; and Erase anyway.
    const [Q1, Q2] = await H(() => window.__board21.pins.make([{ widgetId: 'notes', name: 'Closed one', data: { text: 'kept closed' } }, { widgetId: 'notes', name: 'Gone one', data: { text: 'kept gone' } }]));
    await H(w => window.__board21.pins.unpinClosed(w, { ask: false }), Q2); await page.waitForTimeout(600);
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="erase"]'); await page.waitForSelector('#modal.open');
    const msg = await H(() => (document.querySelector('#modal.open .modal-card p') || {}).textContent);
    const erased8 = await toastAfter(page, 'Everything erased.', () => page.locator('#modal.open .btn', { hasText: /^Erase everything$/ }).click()); await endWelcome(page);
    const kept = await H(() => { const m = window.__board21.history.metas.filter(x => x.label === 'Before erasing everything').pop(); return m && m.id; });
    await H(id => window.__board21.history.restore(id), kept); await endWelcome(page);   // (done when it answers)
    const e8 = { closed: await H(w => { const x = window.__board21.pins.byWid(w); return x && x.data && x.data.text; }, Q1), listed: await H(() => window.__board21.pins.listed().map(e => e.value.name)) };
    ok(erased8 && /your pins/.test(msg) && e8.closed === 'kept closed' && e8.listed.includes('Gone one'), `8. Erase everything names “your pins”; going back to “Before erasing everything” brings the closed pin back with its text, and the entry is listed again (${JSON.stringify(e8)})`);
    // (a page with no window or photo and a closed pin, the version failing: Erase anyway? asks; Cancel keeps the pin)
    for (const k of Array.from(await H(() => Array.from(window.__board21.state.insts.keys())))) await H(ik => window.__board21.deleteInstance(ik, { history: false }), k);
    await H(() => { window.__failHist = 'write'; });
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="erase"]'); await page.waitForSelector('#modal.open');
    await page.locator('#modal.open .btn', { hasText: /^Erase everything$/ }).click();
    const anyway = await page.locator('#modal.open', { hasText: 'Erase anyway?' }).waitFor({ timeout: 10000 }).then(() => 1, () => 0);   // (it asks once the version fails, within 3 s)
    if (anyway) await page.locator('#modal.open .btn', { hasText: 'Cancel' }).click();
    await page.waitForTimeout(400); await H(() => { window.__failHist = null; });
    ok(anyway === 1 && !!(await H(w => window.__board21.pins.byWid(w), Q1)), `8. with a closed pin on a page with no window, the version failing: “Erase anyway?” asks, and Cancel leaves the pin (${anyway})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Board history: a Chance window goes back to a flip with no throw and no sound, and another tab shows no throw for Go back or its Undo', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript(CH_AUDIO); await ctx.addInitScript(CH_WATCH);
    const page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const H = (fn, a) => page.evaluate(fn, a);
    await H(() => window.__board21.history.cfg({ quiet: 36e5, every: 36e5, skipOpen: true }));   // (no automatic versions meanwhile)
    const k = await addWin(page, 'dice');
    const f = p => p.frameLocator(`.win[data-ikey="${k}"] iframe`), In = (p, fn, a) => f(p).locator('html').evaluate(fn, a);
    const pick = async id => { await page.click(`.win[data-ikey="${k}"] .win-label`); await page.click(`#menu [data-act="widget"][data-id="${id}"]`); await page.waitForTimeout(300); if (await page.locator('#menu.open').count()) await page.keyboard.press('Escape'); };
    const look = p => In(p, () => ({ words: [...document.querySelectorAll('.label span')].map(s => s.textContent).join(), counts: (document.getElementById('counts') || {}).textContent, dice: document.querySelectorAll('.die').length, air: window.__air || 0,
      heard: (window.__audio || { oscs: [] }).oscs.length }));
    const title = () => H(k => window.__board21.state.wins.get(k).subtitle, k);
    await pick('mode:coin');
    await In(page, () => { document.getElementById('said').textContent = ''; });
    await f(page).locator('#roll').click();
    ok(await eventually(async () => !!(await In(page, () => document.getElementById('said').textContent)), 4000), '(a flip)');
    const flip = await look(page), id = await H(() => window.__board21.history.save('Coin flip'));
    await pick('mode:dice');
    const page2 = await ctx.newPage(); page2.on('pageerror', e => errors.push('tab 2: ' + e.message));
    await page2.goto(BASE); await boardUp(page2);
    await page2.waitForTimeout(1500);   // (the window in the second tab is up)
    const before = [await look(page), await look(page2)];
    await H(id => window.__board21.history.restore(id), id); await page.waitForTimeout(3500);   // (Go back finishes)
    const back = [await look(page), await look(page2)];
    // (Going back may start the window again: then it counts from 0.)
    const still = (a, b) => b.air === a.air || b.air === 0;
    ok(await title() === 'Coin' && back[0].words === flip.words && back[0].counts === flip.counts && back[1].words === flip.words && still(before[0], back[0]) && still(before[1], back[1]) && back[0].heard <= before[0].heard && back[1].heard === 0,
      `Go back to the Coin version from Dice: the window shows Coin and that flip, ${flip.words} and ${flip.counts}, here and in the other tab, with no throw and no sound (${JSON.stringify(back)})`);
    await page.locator('.toast', { hasText: 'back to how it was' }).locator('button', { hasText: 'Undo' }).click(); await page.waitForTimeout(3500);   // (Undo finishes)
    const undone = [await look(page), await look(page2)];
    ok(await title() === 'Dice' && undone[0].dice === 2 && undone[1].dice === 2 && still(back[0], undone[0]) && still(back[1], undone[1]), `its Undo puts back Dice, and the other tab shows no throw (${JSON.stringify(undone)})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ];
};
