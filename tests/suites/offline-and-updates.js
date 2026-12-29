// Offline, updates, opening from disk, and storage that fails.
'use strict';
module.exports = T => {
  const {
    fs, path, ROOT, OUT, ok, freeBoard, openSettings, fillNote, DEV_WIDGET, eventually, STORAGE_FAULTS, NP_STYLES,
    storedRecords, release, stamped, STAMPED, SITES, deploy, marked, parts, updateCheck, UPDATE_WAITS, boardUp, endWelcome, TESTS_DIR, BASE,
    lockBoard, unlockBoard, setCornerClock, setTheme, contrast, addWin, sendFiles, picFile, FIXTURE, vfLook, vfData, VID, D1
  } = T;
  // The What’s New page, linked from both update messages. Its address is routed and aborted: no test reaches it.
  const WHATS_NEW = 'https://static.ccsd21.org/21board/whatsnew/';
  const toWhatsNew = async c => { const asked = []; await c.route(u => u.hostname === 'static.ccsd21.org', r => { asked.push(r.request().url()); return r.abort('internetdisconnected').catch(() => {}); }); return asked; };
  // A new tab's opener, as 'none' when the board can't reach it (noopener).
  const openerOf = t => t ? t.evaluate(() => window.opener === null ? 'none' : 'the board').catch(e => 'unreadable: ' + e.message.split('\n')[0]) : Promise.resolve('');
  // The update suites’ helpers.
  // In each tab: every message shown (window.__said); visibilityState as the test sets it (window.__sight); and in
  // sessionStorage, how many times the page loaded (test-loads) and what the start-up cover said (test-cover). With
  // test-noskip set, a waiting version's SKIP_WAITING is never sent: the switch at launch doesn't take. With test-look
  // set, test-look-seen lists what showed behind the cover that a dark board shouldn't: a light page, or the Widget
  // Picker buttons empty.
  const SIGHT = () => {
    if (window.top !== window) return;
    const kept = (k, f) => { try { sessionStorage.setItem(k, JSON.stringify(f(JSON.parse(sessionStorage.getItem(k) || 'null')))); } catch (e) { /* no storage */ } };
    kept('test-loads', n => (n || 0) + 1);
    window.__said = [];
    new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.classList && n.classList.contains('toast')) window.__said.push((n.querySelector('span') || n).textContent); }).observe(document, { childList: true, subtree: true });
    let seen = 'visible', said = '';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => seen });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => seen !== 'visible' });
    window.__sight = v => { seen = v; document.dispatchEvent(new Event('visibilitychange')); };
    let look = false;
    try { look = !!sessionStorage.getItem('test-look'); } catch (e) { /* no storage */ }
    setInterval(() => {
      const c = document.getElementById('startup'), t = c ? c.textContent : '';
      if (t && t !== said) { said = t; kept('test-cover', l => (l || []).concat(t)); }
      if (!look || !c) return;
      const wrong = [];
      if (!document.body.classList.contains('dark')) wrong.push('a light page');
      if ([...document.querySelectorAll('.picker-btn')].some(b => !b.firstElementChild && b.offsetWidth > 0 && getComputedStyle(b).visibility === 'visible')) wrong.push('empty Widget Picker buttons');
      if (wrong.length) kept('test-look-seen', l => [...new Set((l || []).concat(wrong))]);
    }, 50);
    try {
      if (sessionStorage.getItem('test-noskip')) {
        const post = ServiceWorker.prototype.postMessage;
        ServiceWorker.prototype.postMessage = function (m) { if (m && m.type === 'SKIP_WAITING') return; return post.apply(this, arguments); };
      }
    } catch (e) { /* no storage */ }
  };
  // A new version has downloaded and waits, and this tab knows.
  const arrived = p => eventually(() => p.evaluate(() => !!window.__board21 && !!window.__board21.state.sw.updateReady && navigator.serviceWorker.getRegistration().then(r => !!r && !!r.waiting && !r.installing)), 20000);
  // Out of sight for ms, then seen again. window.__same marks the page: gone once it starts again.
  const away = async (p, ms) => { await p.evaluate(() => { window.__same = 1; window.__sight('hidden'); }); await p.waitForTimeout(ms); await p.evaluate(() => window.__sight('visible')); };
  const frame = (p, ik) => p.frameLocator(`.win[data-ikey="${ik}"] iframe`);
  // The board not saved (window.__failPut), or saved again.
  let moved = 0;
  const unsaved = async p => { await p.evaluate(x => { window.__failPut = 'unnamed'; window.__board21.setRect('notes:1', { x, y: 90, w: 420, h: 320 }); }, 140 + 10 * ++moved); await p.waitForSelector('.save-note.left:visible'); };
  const saved = async p => { await p.evaluate(() => { window.__failPut = null; window.__board21.writer.retry(); }); await p.waitForFunction(() => !window.__board21.writer.failing, null, { timeout: 8000 }); };
  // The release a tab runs (window.__rel), every message it has shown, its windows and where they are, and the note's text.
  const rel = p => p.evaluate(() => window.__rel).catch(() => null);
  const said = p => p.evaluate(() => window.__said.slice()).catch(() => []);
  const layout = p => p.evaluate(() => { const B = window.__board21; return [...B.state.wins.keys()].sort().map(k => k + ' ' + JSON.stringify(B.state.insts.get(k).rect)).join(' | '); });
  const noteText = p => p.frameLocator('.win[data-ikey="notes:1"] iframe').locator('#t').inputValue();
  // The board in full screen (▦ › Full screen), with the Widget Picker closed again. true: it is.
  const isFull = p => p.evaluate(() => !!document.fullscreenElement).catch(() => false);
  const fullScreen = async p => { await p.click('.picker-btn.left'); await p.click('[data-ctl="fullscreen"]'); const full = await eventually(() => isFull(p), 3000); await p.click('.picker-btn.left'); await p.waitForTimeout(300); return full; };
  return [
  ['Offline', async (browser) => {
    // The offline copy holds the files each widget lists in widgets/registry.js (`files`), with the board's own (sw.js
    // SHELL_FILES). Every script, stylesheet and picture a widget's page loads from 21Board's site must be among them:
    // a Name Picker style left out, say, would quietly be Big name offline.
    {
      const reg = { self: {} };
      require('vm').runInNewContext(fs.readFileSync(path.join(ROOT, 'widgets', 'registry.js'), 'utf8'), reg);
      const shell = (/const SHELL_FILES = \[([\s\S]*?)\];/.exec(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')) || ['', ''])[1].match(/'[^']+'/g).map(x => x.slice(1, -1));
      const missing = [];
      let seen = 0;
      for (const w of reg.self.BOARD21_WIDGETS.filter(w => !w.external)) {
        const have = new Set(shell.concat(w.files && w.files.length ? w.files : [w.entry]));
        const html = fs.readFileSync(path.join(ROOT, w.entry), 'utf8');
        for (const m of html.matchAll(/<(?:script|img|link|source)\b[^>]*?\s(?:src|href)="([^"#?]+)/gi)) {
          if (/^([a-z]+:|\/\/)/i.test(m[1])) continue;   // (another site, data:, blob:)
          const f = path.posix.normalize(path.posix.join(path.posix.dirname(w.entry), m[1]));
          seen++;
          if (!have.has(f)) missing.push(`${w.id}: ${f}`);
        }
        // and every url(…) in its <style> blocks, such as a font (not data:, #… or %23…, another site, or a template's ${…})
        for (const st of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
          for (const m of st[1].matchAll(/url\(\s*(["']?)([^"')]+)\1\s*\)/g)) {
            if (/^([a-z]+:|\/\/|#|%23)/i.test(m[2]) || m[2].includes('${')) continue;
            const f = path.posix.normalize(path.posix.join(path.posix.dirname(w.entry), m[2].replace(/[?#].*$/, '')));
            seen++;
            if (!have.has(f)) missing.push(`${w.id}: ${f}`);
          }
        }
      }
      ok(seen > 5 && !missing.length, `every file a widget’s page loads from 21Board’s site is in the offline copy’s list (${missing.join(', ') || seen + ' files checked'})`);
    }
    // The board's own page loads only files in the offline copy too. iPhone and iPad take its Home Screen icon from
    // apple-touch-icon: square, and with no see-through corners, which they would fill with black.
    {
      const reg = { self: {} };
      require('vm').runInNewContext(fs.readFileSync(path.join(ROOT, 'widgets', 'registry.js'), 'utf8'), reg);
      const shell = new Set((/const SHELL_FILES = \[([\s\S]*?)\];/.exec(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')) || ['', ''])[1].match(/'[^']+'/g).map(x => x.slice(1, -1))
        .concat(...reg.self.BOARD21_WIDGETS.filter(w => !w.external).map(w => w.files && w.files.length ? w.files : [w.entry])));
      const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
      const loads = Array.from(html.matchAll(/<(?:script|img|link)\b[^>]*?\s(?:src|href)="([^"#?]+)/gi), m => m[1]).filter(f => !/^([a-z]+:|\/\/)/i.test(f));
      const touch = (/<link rel="apple-touch-icon" href="([^"]+)">/.exec(html) || [])[1];
      const png = touch && fs.existsSync(path.join(ROOT, touch)) ? fs.readFileSync(path.join(ROOT, touch)) : null;
      const size = png ? png.readUInt32BE(16) + ' × ' + png.readUInt32BE(20) : '', solid = !!png && [0, 2].includes(png[25]);   // (PNG color type 0 or 2: no alpha)
      ok(loads.length >= 3 && loads.every(f => shell.has(f)) && touch === 'icons/apple-touch-icon.png' && size === '180 × 180' && solid,
        `the board’s page loads only files in the offline copy, and its Home Screen icon for iPhone and iPad is 180 × 180 with no see-through corners (${loads.filter(f => !shell.has(f)).join(', ') || loads.length + ' files'}; ${touch}; ${size}; ${solid})`);
    }
    ok(stamped(), STAMPED);
    if (!stamped()) return;   // (no offline copy is saved then)
      const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE + ''); await freeBoard(page);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
    const cached = await page.evaluate(async () => { const k = await caches.keys(); const c = await caches.open(k[0]); return (await c.keys()).map(r => new URL(r.url).pathname); });
    console.log('cached files:', cached.length, cached.join(' '));
    await ctx.setOffline(true);
    await page.reload(); await page.waitForTimeout(800);
    ok(await page.locator('.picker-btn.left').isVisible(), 'board loads offline');
    // (Not the district apps: they come from their own sites, keep their own offline copies and have no SDK to
    // connect with. Their suite, "District apps", covers them.)
    const ids = await page.evaluate(() => window.__board21.catalog().filter(a => !a.devOnly && !a.external).map(a => a.id));
    for (const id of ids) await page.evaluate(id => window.__board21.openWidget(id), id);
    await page.waitForTimeout(2500);
    const conn = await page.evaluate(() => Array.from(window.__board21.state.wins.values()).map(w => [w.ikey, w.connected]));
    ok(conn.length === ids.length && conn.every(c => c[1]), 'every widget loads and connects offline: ' + JSON.stringify(conn));
    const styles = await page.frameLocator('.win[data-ikey="name-picker:1"] iframe').locator('html').evaluate(() => Object.keys(NamePicker.styles).sort().join());
    ok(styles === NP_STYLES.map(s => s[0]).sort().join(), `the Name Picker has all ${NP_STYLES.length} of its styles offline (${styles})`);
    await page.screenshot({ path: OUT + '30-offline-all-widgets.png' });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['When storage fails (start-up and saving)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });   // (so the page's files can be swapped below)
    await ctx.addInitScript(STORAGE_FAULTS);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));   // (a failed save() a widget doesn't catch is no error)
    const note = page.frameLocator('.win[data-ikey="notes:1"] iframe');
    const until = async (fn, ms = 6000) => { for (const t = Date.now(); Date.now() - t < ms; await page.waitForTimeout(100)) if (await fn().catch(() => false)) return true; return false; };
    const noteIs = text => until(async () => await note.locator('#t').inputValue() === text);
    const faults = v => page.evaluate(v => { if (v) localStorage.setItem('test-faults', JSON.stringify(v)); else localStorage.removeItem('test-faults'); }, v);
    const started = async (p = page) => { await p.waitForFunction(() => window.__board21 && window.__board21.store.loaded && !document.getElementById('startup')); await endWelcome(p); };
    const failed = () => page.waitForSelector('#startup .modal-card', { timeout: 20000 });
    const B = fn => page.evaluate(fn);
    const stored = async () => JSON.stringify(await storedRecords(page));
    const noteShown = () => page.locator('.save-note.left:visible').count();
    // (Settings' words: the list, then Windows, Advanced, and About, each opened in turn, from its column)
    const settingsText = async () => { const t = []; for (const g of ['saved', 'advanced', 'about']) { await openSettings(page, [g]); t.push(await page.locator(`#grp-${g}`).innerText()); }
      t.unshift(await page.locator('#settings .sheet-body').innerText()); await page.keyboard.press('Escape'); return t.join('\n'); };
    const toastGone = text => page.waitForFunction(text => !Array.from(document.querySelectorAll('#toasts .toast')).some(t => t.textContent.includes(text)), text, { timeout: 15000 });
    // The database disappears behind the open board (as when the browser throws its damaged storage away).
    const loseDatabase = () => page.evaluate(() => new Promise(res => { const r = indexedDB.deleteDatabase('21Board'); r.onsuccess = r.onerror = r.onblocked = () => res(); }));

    await page.goto(BASE); await started(); await freeBoard(page);
    ok(await B(() => !document.getElementById('empty-hint').hidden && !document.getElementById('boot-note')), 'a new board shows its empty page only once it has really been opened');
    await B(() => { window.__board21.openWidget('notes'); window.__board21.openWidget('timer'); });
    await fillNote(note, 'A week of lesson notes');
    await until(async () => (await storedRecords(page))['data:1:notes:1'].text === 'A week of lesson notes');
    await until(() => B(async () => !!(await window.__board21.history.save('my saved version'))));
    const before = await stored(), uid = JSON.parse(before)['board:1'].uid;

    // ---- start-up: the stored board can't be read
    await faults({ read: 1 }); await page.reload(); await started();
    ok(await B(() => window.__board21.state.wins.size === 2) && await noteIs('A week of lesson notes'), 'one failed read at start-up is tried again: the board opens as usual');
    await faults({ read: 'all' }); await page.reload(); await failed();
    ok(/couldn’t open your board/.test(await page.locator('#startup h3').innerText()) && await page.locator('#startup [data-go="retry"]').count() === 1,
      'when the board can’t be read, 21Board says so, with Try again');
    ok(await B(() => document.getElementById('empty-hint').hidden && window.__board21.state.wins.size === 0), 'and never shows an empty page');
    const seen = [];
    for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); seen.push(await B(() => { const a = document.activeElement; return a.closest('#startup') ? a.dataset.go : a === document.body ? '' : a.className; })); }
    ok(seen.every(x => ['', 'retry', 'on'].includes(x)) && await page.locator('#startup').getAttribute('aria-modal') === 'true', `Tab stays on that card, with nothing behind it in reach (${seen.join()})`);
    await B(() => { window.__board21.openWidget('notes'); window.__board21.setBoardShape('16:9'); window.__board21.setBoardScale(0.8); });
    await page.waitForTimeout(400);
    ok(await stored() === before, 'nothing is saved over the stored board (not a default board record, not a new board id)');
    await faults(null); await page.click('#startup [data-go="retry"]'); await started();
    ok(await noteIs('A week of lesson notes') && JSON.parse(await stored())['board:1'].uid === uid, 'Try again opens the board as it was');

    // ---- carrying on without the stored board
    await faults({ read: 'all' }); await page.reload(); await failed();
    await page.click('#startup [data-go="on"]'); await started();
    ok(await B(() => window.__board21.store.failed === 'unopened' && window.__board21.state.wins.size === 0) && await noteShown() === 1, '“Use 21Board without saving” gives an empty board with a lasting “Not saved” note');
    ok(await B(() => [...document.body.children].every(e => !e.inert)), 'and the whole board is in reach again');
    await B(() => { window.__board21.openWidget('notes'); });
    await fillNote(note, 'typed without saving');
    await until(() => B(() => JSON.stringify([...window.__board21.state.data.values()]).includes('typed without saving')));
    ok(await stored() === before, 'what is done there never touches the stored board');
    ok(await B(async () => (await window.__board21.buildExport('full')).instances.some(i => i.data && i.data.text === 'typed without saving')), 'and can still be exported');
    let st = await settingsText();
    ok(/This board isn’t being saved/.test(st) && /not saved/.test(st) && !/stays saved|B saved|stored only on this device/.test(st), 'Settings says the board isn’t being saved (and nowhere that it is)');
    ok(await until(() => B(() => window.__board21.history.enabled() && window.__board21.history.metas.some(m => m.manual))) && !/history isn’t available/.test(st),
      'Board history still works there: the saved board’s earlier versions can be reached');
    await B(async () => { const h = window.__board21.history; await h.restore(h.metas.find(m => m.manual).id); });
    ok(await noteIs('A week of lesson notes') && await noteShown() === 1 && await stored() === before, 'going back to one shows it on this unsaved board (and can be exported); the stored board is still untouched');
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="erase"]');
    ok(await page.locator('#modal.open', { hasText: 'Empty this board?' }).filter({ hasText: 'Your saved board isn’t touched' }).count() === 1 && await page.locator('#modal.open .btn', { hasText: 'history' }).count() === 0,
      'there, Erase only offers to empty the board on screen, and says the saved board isn’t touched');
    await page.locator('#modal.open .btn', { hasText: 'Empty this board' }).click();
    await page.waitForSelector('.toast:has-text("Board emptied. Your saved board wasn’t touched.")');
    ok(await B(() => window.__board21.state.wins.size === 0) && await stored() === before, 'and that is all it does');
    await page.keyboard.press('Escape');
    await faults(null); await page.reload(); await started();
    ok(await noteIs('A week of lesson notes') && await noteShown() === 0, 'after a reload the stored board is back, untouched');

    // ---- opening storage
    await faults({ open: 1 }); await page.reload(); await started();
    ok(await B(() => !window.__board21.store.failed && window.__board21.state.wins.size === 2) && await noteShown() === 0, 'a hiccup opening storage is tried again (not treated as a private window for the whole session)');
    await faults({ open: 9 }); await page.reload(); await failed();
    ok(await B(() => !window.__board21.store.failed) && /backing store/.test(await page.locator('#startup').innerText()) && await stored() === before, 'storage that won’t open gets the same message (with the reason for IT), and nothing is written');
    await faults({ open: 'hang' }); await page.reload();
    ok(await until(() => B(() => /Opening your board/.test(document.getElementById('startup').textContent) && document.getElementById('empty-hint').hidden)), 'while storage doesn’t answer, the page says it is opening the board');
    await failed();
    ok(/didn’t answer/.test(await page.locator('#startup').innerText()), 'storage that never answers ends in the message too (after 10 seconds)');
    await faults({ open: 'blocked' }); await page.reload(); await started();
    ok(await B(() => window.__board21.store.failed === 'blocked' && !!window.__board21.store.mem) && await page.locator('.toast', { hasText: 'blocking storage' }).count() === 1, 'storage blocked by the browser: the board works for this session, and says nothing will be saved');
    ok(await noteShown() === 1 && await B(() => !document.querySelector('.save-note').closest('#toasts')), 'with a “Not saved” note that stays (it isn’t a toast)');
    await B(() => { window.__board21.openWidget('notes'); });
    await fillNote(note, 'in a private window');
    await until(() => B(() => JSON.stringify([...window.__board21.state.data.values()]).includes('in a private window')));
    st = await settingsText();
    ok(/This board isn’t being saved/.test(st) && /Notes[\s\S]*not saved/.test(st) && !/stays saved|B saved|stored only on this device/.test(st) && /Empty this board/.test(st) && !/Erase everything/.test(st),
      'Settings doesn’t call that content saved, and offers to empty the board (there is nothing stored to erase)');
    await page.click('.save-note.left');
    ok(await page.locator('#modal.open', { hasText: 'Use a normal window, not a private one.' }).count() === 1 && await page.locator('#modal.open .btn', { hasText: 'Export a backup' }).count() === 1, 'tapping the note says why, and offers a backup');
    await page.locator('#modal.open .btn', { hasText: 'Close' }).click();
    ok(await B(async () => (await window.__board21.buildExport('full')).instances.some(i => i.data && i.data.text === 'in a private window')) && await stored() === before, 'the backup has the session’s content; the stored board is untouched');
    await page.goto(BASE + '?kiosk=yes'); await started();
    st = await settingsText();
    ok(/This board isn’t being saved/.test(st) && /Kiosk mode/.test(st) && !/is kept on this device|stored only on this device/.test(st), 'in kiosk mode too, Settings doesn’t say the board is kept on this device');
    await page.goto(BASE);

    // ---- start-up throws: a page from another version than board.js (here: from before Board history)
    await faults(null);
    await page.route(BASE, r => r.fulfill({ contentType: 'text/html', body: fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<div id="history" [\s\S]*?<div class="level-body"[^>]*><\/div>\s*<\/div>/, '') }));
    await page.reload(); await failed();
    ok(/couldn’t start/.test(await page.locator('#startup h3').innerText()) && await page.locator('#startup [data-go]').count() === 1, 'if start-up throws, 21Board says it couldn’t start, with Try again');
    await B(() => { window.__board21.openWidget('notes'); window.__board21.setBoardShape('16:9'); });
    await page.waitForTimeout(400);
    ok(await stored() === before, 'and saves nothing');
    await page.unroute(BASE); await page.click('#startup [data-go="retry"]'); await started();
    ok(await noteIs('A week of lesson notes'), 'with the right files again, Try again opens the board');
    // A damaged settings record (one like it used to stop start-up: "number 5 is not iterable"): the pages' settings
    // are damaged, and it has an older release's devWidgets.
    await page.evaluate(() => new Promise(res => { const o = indexedDB.open('21Board'); o.onsuccess = () => { const t = o.result.transaction('records', 'readwrite'); t.objectStore('records').put({ key: 'settings', type: 'settings', rev: Date.now() + 1e6, updatedAt: Date.now(), by: 'test', value: { theme: 'dark', devWidgets: 5, boards: 5, deletedBoards: 5, deletedAt: 5, lastBoard: 'x' } }); t.oncomplete = () => { o.result.close(); res(); }; }; }));
    await page.reload(); await started();
    ok(await noteIs('A week of lesson notes') && await B(() => document.body.classList.contains('dark') && !('devWidgets' in window.__board21.state.settings)), 'a damaged settings record doesn’t stop the board from opening (and an old devWidgets is dropped)');

    // ---- a save fails: kept, shown, tried again
    await B(() => { const h = window.__board21.history, thin = h.thin.bind(h); window.__room = { thin: 0 }; h.thin = () => { window.__room.thin++; return thin(); }; });
    const said = () => page.locator('.toast', { hasText: 'Couldn’t save your latest changes. 21Board keeps trying.' }).count();
    await B(() => { window.__failPut = 'unnamed'; });
    await fillNote(note, 'typed while saving failed');
    await page.waitForSelector('.save-note.left:visible');
    await fillNote(note, 'typed while saving failed, and more');
    await until(() => B(() => window.__board21.state.data.get('notes:1').text === 'typed while saving failed, and more'));
    await page.waitForTimeout(300);
    ok(await said() === 1 && await noteShown() === 1, 'a failed save shows a lasting “Not saved” note, and one message (not one for every change)');
    ok(JSON.parse(await stored())['data:1:notes:1'].text === 'A week of lesson notes' && await B(() => window.__room.thin === 0), 'the stored note is the old one; an error that doesn’t mean “full” leaves board history alone');
    await B(() => window.__board21.closeWin('timer:1', { quiet: true }));
    ok(await until(async () => await page.locator('.win[data-ikey="timer:1"]').count() === 0), 'the board carries on meanwhile (a window still closes)');
    st = await settingsText();
    ok(/latest changes aren’t saved yet/.test(st) && /Notes[\s\S]*not saved/.test(st) && !/stays saved/.test(st), 'Settings says the changes aren’t saved yet');
    ok(await B(async () => (await window.__board21.buildExport('full')).instances.find(i => i.widgetId === 'notes').data.text === 'typed while saving failed, and more'), 'an export made now has the unsaved changes');
    ok(await B(async () => { try { await window.__board21.applyImport(await window.__board21.buildExport('full'), 'replace'); return ''; } catch (e) { return e.message; } }).then(m => /can’t save/.test(m)) && await B(() => window.__board21.state.wins.size === 1),
      'importing is refused while changes can’t be saved (they would land on the imported board later)');
    // The backup must not depend on storage: here it can't be read either.
    await faults({ read: 'all' });
    await page.click('.save-note.left');
    ok(await page.locator('#modal.open', { hasText: 'may be out of space' }).count() === 1, 'the note’s message mentions space even when the error doesn’t say “full” (a full disk isn’t always reported as one)');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#modal.open .btn', { hasText: 'Export a backup' }).click()]);
    const backup = OUT + 'storage-broken.21board'; await dl.saveAs(backup);
    ok(JSON.parse(fs.readFileSync(backup, 'utf8')).instances.find(i => i.widgetId === 'notes').data.text === 'typed while saving failed, and more' && await page.locator('.toast', { hasText: 'Couldn’t export' }).count() === 0,
      'with storage neither writable nor readable, “Export a backup” still gives a file with the unsaved work');
    await faults(null);
    await toastGone('Couldn’t save your latest changes.');
    ok(await noteShown() === 1 && await said() === 0, 'the “Not saved” note is still there after the message has gone');
    await B(() => { window.__failPut = null; });
    await page.click('.save-note.left'); await page.locator('#modal.open .btn', { hasText: 'Try again now' }).click();
    await page.waitForSelector('.save-note.left', { state: 'hidden' });
    let now = JSON.parse(await stored());
    ok(now['data:1:notes:1'].text === 'typed while saving failed, and more' && now['inst:1:timer:1'].open === false && await page.locator('.toast', { hasText: 'saved again' }).count() === 1,
      'once saving works again, everything that was waiting is saved, and the note goes away');
    // "Full", however the browser says it: board history is asked to make room (see the Board history suites), then keep trying.
    await B(() => { window.__failPut = 'quota'; });
    await fillNote(note, 'typed on a full device');
    await page.waitForSelector('.save-note.left:visible');
    ok(await B(() => window.__room.thin === 1), 'out of space (QuotaExceededError): board history is asked to make room (once: it has nothing old to give up here)');
    await page.click('.save-note.left');
    ok(await page.locator('#modal.open', { hasText: 'This device is out of space' }).count() === 1, 'and the note says the device is out of space');
    await B(() => { window.__failPut = null; });
    await page.locator('#modal.open .btn', { hasText: 'Try again now' }).click();
    await page.waitForSelector('.save-note.left', { state: 'hidden' });
    await B(() => { window.__failPut = 'disk'; });
    await fillNote(note, 'typed on a full disk');
    await page.waitForSelector('.save-note.left:visible');
    ok(await B(() => window.__room.thin === 2), 'a full disk reported another way (“Failed to write blobs”) is treated the same');
    await B(() => { window.__failPut = null; });
    await page.waitForSelector('.save-note.left', { state: 'hidden', timeout: 8000 });   // (tried again by itself after 5 seconds)
    await page.reload(); await started();
    ok(await noteIs('typed on a full disk'), '21Board tries again by itself, and the text is there after a reload');

    // ---- one record that can't be written doesn't hold back the others
    await B(() => { window.__failPut = 'key:data:1:notes:1'; });
    await fillNote(note, 'a note too long for what is left on the device');
    await page.waitForSelector('.save-note.left:visible');
    await B(() => { window.__board21.setRect('notes:1', { x: 80, y: 90, w: 420, h: 320 }); window.__board21.openWidget('timer'); });
    ok(await until(async () => { const r = await storedRecords(page); return r['inst:1:notes:1'].rect.x === 80 && r['inst:1:timer:1'].open && r['data:1:notes:1'].text === 'typed on a full disk'; }),
      'while one record can’t be saved, later changes to others are still saved (a moved window, a reopened one)');
    st = await settingsText();
    ok(await noteShown() === 1 && /Notes\s*[^\n]*not saved/.test(st) && /Timer\s*Open/.test(st) && !/Timer\s*[^\n]*not saved/.test(st), 'the note stays, and Settings shows which window isn’t saved');
    ok(await note.locator('body').evaluate(async () => Board21.saveConfig(Object.assign({}, await Board21.loadConfig(), { checked: 1 })).then(() => true, () => false)) && (await storedRecords(page))['conf:1:notes:1'].checked === 1,
      'a widget whose save is stored is told so, even while another record is still waiting');
    await B(() => { window.__failPut = null; });
    await page.click('.save-note.left'); await page.locator('#modal.open .btn', { hasText: 'Try again now' }).click();
    await page.waitForSelector('.save-note.left', { state: 'hidden' });
    ok((await storedRecords(page))['data:1:notes:1'].text === 'a note too long for what is left on the device', 'and it is saved once it fits');
    // A stored record that can't be read any more, while its window is still open: the export has what the window holds.
    await faults({ readKey: 'data:1:notes:1' });
    ok(await B(async () => (await window.__board21.buildExport('full')).instances.find(i => i.widgetId === 'notes').data.text === 'a note too long for what is left on the device'), 'a record that can no longer be read is exported from what its window holds');
    await faults(null);

    // ---- the browser throws the stored board away under the open board (Chrome can, after the disk filled up)
    const whole = await stored();
    await loseDatabase();
    await fillNote(note, 'typed after the database was lost');
    ok(await until(async () => { const r = await B(() => !window.__board21.store.lost && !!window.__board21.store.db) && await storedRecords(page); return r && r['data:1:notes:1'].text === 'typed after the database was lost' && JSON.stringify(Object.keys(r)) === JSON.stringify(Object.keys(JSON.parse(whole))); }),
      'the stored board vanishes under the open board: with the next change, every record is written back (not just that change)');
    ok(await noteShown() === 0 && await B(() => window.__board21.state.wins.size === 2), 'the board stays as it was, with nothing left unsaved');
    await loseDatabase();
    await B(() => window.__board21.reloadAll());   // (as when the teacher comes back to the tab)
    ok(await until(async () => await B(() => !window.__board21.store.lost && !!window.__board21.store.db) && Object.keys(await storedRecords(page)).length === Object.keys(JSON.parse(whole)).length) && await B(() => window.__board21.state.wins.size === 2),
      'coming back to the tab then doesn’t empty the board to match: it is written back');
    await B(() => { window.__failPut = 'unnamed'; });
    await loseDatabase();
    await B(() => window.__board21.setRect('notes:1', { x: 100, y: 90, w: 420, h: 320 }));
    await page.waitForSelector('.save-note.left:visible');
    await page.click('.save-note.left');
    ok(await page.locator('#modal.open', { hasText: 'isn’t saved on this device right now' }).count() === 1 && await B(() => window.__board21.store.lost), 'if it can’t be written back yet, “Not saved” says the board isn’t saved, and it keeps trying');
    await B(() => window.__board21.rebuildAll());   // (as when another tab has added windows from a file)
    ok(await B(() => window.__board21.state.wins.size === 2 && window.__board21.state.board.uid) === uid, 'meanwhile the board isn’t read afresh from the empty storage either');
    await B(() => { window.__failPut = null; });
    await page.locator('#modal.open .btn', { hasText: 'Try again now' }).click();
    await page.waitForSelector('.save-note.left', { state: 'hidden' });
    await page.reload(); await started();
    ok(await noteIs('typed after the database was lost') && await B(() => window.__board21.state.wins.size === 2 && window.__board21.state.insts.get('notes:1').rect.x === 100) && JSON.parse(await stored())['board:1'].uid === uid,
      'the next start opens the whole board, not an empty page');
    // An import is the first thing to find the stored board gone (no version is saved first here): the board is
    // written back before it is replaced, so nothing of the old board is written into the imported one afterwards.
    const noTimer = await B(async () => { const e = await window.__board21.buildExport('full'); e.instances = e.instances.filter(i => i.widgetId !== 'timer'); return e; });
    await loseDatabase();
    await page.evaluate(async e => { const h = window.__board21.history; h.off = 'unavailable'; try { await window.__board21.applyImport(e, 'replace'); } finally { h.off = ''; } }, noTimer);
    ok(await until(async () => await B(() => !window.__board21.store.lost && window.__board21.state.wins.size === 1 && !window.__board21.state.insts.has('timer:1')) && !('inst:1:timer:1' in await storedRecords(page)) && JSON.parse(await stored())['board:1'].uid === uid, 3000),
      'an import that finds the stored board gone replaces it all the same (the old windows don’t come back into the imported board)');
    await B(() => window.__board21.openWidget('timer'));
    await until(async () => !!(await storedRecords(page))['inst:1:timer:1']);

    // ---- two tabs, one of them with changes it couldn't save
    const page2 = await ctx.newPage(); await page2.goto(BASE); await started(page2);
    const note2 = page2.frameLocator('.win[data-ikey="notes:1"] iframe');
    await B(() => { window.__failPut = 'unnamed'; });
    await fillNote(note, 'older, typed here and not saved');
    const moveTimer = () => B(() => { const r = window.__board21.state.insts.get('timer:1').rect; window.__board21.setRect('timer:1', Object.assign({}, r, { x: r.x + 30 })); return r.x + 30; });
    let timerX = await moveTimer();   // (another record, which the other tab doesn't touch)
    await page.waitForSelector('.save-note.left:visible');
    await fillNote(note2, 'newer, typed in the other tab');
    ok(await noteIs('newer, typed in the other tab'), 'the other tab saves a newer change to the same note: this tab shows it');
    await B(() => { window.__failPut = null; });
    await page.click('.save-note.left'); await page.locator('#modal.open .btn', { hasText: 'Try again now' }).click();
    await page.waitForSelector('.save-note.left', { state: 'hidden' });
    now = JSON.parse(await stored());
    ok(now['data:1:notes:1'].text === 'newer, typed in the other tab' && now['inst:1:timer:1'].rect.x === timerX && await note2.locator('#t').inputValue() === 'newer, typed in the other tab',
      'and when saving works again its older change isn’t written over the newer one (its other changes are saved)');
    // The same when this tab only catches up later (as when it comes back from the background).
    await B(() => { window.__failPut = 'unnamed'; window.__failRead = true; });
    await fillNote(note, 'older again, not saved');
    await page.waitForSelector('.save-note.left:visible');
    await fillNote(note2, 'newer again, from the other tab');
    await until(async () => (await storedRecords(page))['data:1:notes:1'].text === 'newer again, from the other tab');
    await B(() => { window.__failRead = false; return window.__board21.reloadAll(); });
    await B(() => { window.__failPut = null; });
    timerX = await moveTimer();
    await until(async () => (await storedRecords(page))['inst:1:timer:1'].rect.x === timerX);
    ok(await noteIs('newer again, from the other tab') && await noteShown() === 0 && (await storedRecords(page))['data:1:notes:1'].text === 'newer again, from the other tab', 'the same when this tab catches up on the other tab’s change later');
    // The stored board vanishes while this tab can't save: when it writes its board back later, it doesn't
    // write over what the other tab has saved meanwhile.
    const count = Object.keys(await storedRecords(page)).length;
    await B(() => { window.__failPut = 'unnamed'; });
    await loseDatabase();
    timerX = await moveTimer();
    await page.waitForSelector('.save-note.left:visible');
    await fillNote(note2, 'saved by the other tab after the loss');
    await until(async () => ((await storedRecords(page))['data:1:notes:1'] || {}).text === 'saved by the other tab after the loss');
    await B(() => { window.__failPut = null; });
    await page.click('.save-note.left'); await page.locator('#modal.open .btn', { hasText: 'Try again now' }).click();
    await page.waitForSelector('.save-note.left', { state: 'hidden' });
    now = JSON.parse(await stored());
    ok(Object.keys(now).length === count && now['inst:1:timer:1'].rect.x === timerX && now['data:1:notes:1'].text === 'saved by the other tab after the loss' && await noteIs('saved by the other tab after the loss'),
      'a board written back after it vanished fills in what is missing, and never replaces what another tab saved meanwhile');
    // An import that fails in the other tab replaced nothing: this tab keeps what it couldn't save yet.
    await B(() => { window.__failPut = 'unnamed'; });
    await fillNote(note, 'not saved yet when the other tab’s import failed');
    await page.waitForSelector('.save-note.left:visible');
    const refused = await page2.evaluate(async () => { window.__failPut = 'unnamed'; try { await window.__board21.applyImport(await window.__board21.buildExport('full'), 'replace'); return false; } catch (e) { return true; } finally { window.__failPut = null; } });
    await page.waitForTimeout(400);
    ok(refused && await noteIs('not saved yet when the other tab’s import failed') && await noteShown() === 1, 'an import that fails in another tab doesn’t make this tab drop its unsaved changes');
    await B(() => { window.__failPut = null; });
    await page.click('.save-note.left'); await page.locator('#modal.open .btn', { hasText: 'Try again now' }).click();
    await page.waitForSelector('.save-note.left', { state: 'hidden' });
    ok(JSON.parse(await stored())['data:1:notes:1'].text === 'not saved yet when the other tab’s import failed', 'they are saved once saving works again');
    // The other tab replaces the board.
    await B(() => { window.__failPut = 'unnamed'; });
    await fillNote(note, 'left over from the old board');
    await page.waitForSelector('.save-note.left:visible');
    await page2.evaluate(async () => { const e = await window.__board21.buildExport('full'); e.instances.find(i => i.widgetId === 'notes').data = { text: 'the imported board' }; await window.__board21.applyImport(e, 'replace'); });
    ok(await noteIs('the imported board') && await noteShown() === 0, 'another tab replaces the board: this tab shows the new one and drops its unsaved changes to the old one');
    await B(() => { window.__failPut = null; window.__board21.setRect('notes:1', { x: 60, y: 60, w: 420, h: 320 }); });
    await until(async () => JSON.parse(await stored())['inst:1:notes:1'].rect.x === 60);
    ok(JSON.parse(await stored())['data:1:notes:1'].text === 'the imported board', 'so they are never written over the new board later');
    // A read that fails later, not at start-up: this tab can't read the board another tab has just replaced.
    await B(() => { window.__failRead = true; });
    await page2.evaluate(async () => { const e = await window.__board21.buildExport('full'); e.instances.find(i => i.widgetId === 'notes').data = { text: 'imported again' }; await window.__board21.applyImport(e, 'replace'); });
    await failed();
    const replaced = await stored();
    await B(() => { window.__board21.openWidget('timer'); window.__board21.setBoardShape('16:9'); });
    await page.waitForTimeout(400);
    ok(/couldn’t open your board/.test(await page.locator('#startup h3').innerText()) && await stored() === replaced, 'a board that can’t be read after another tab replaced it gets the same message, and nothing is saved over it');
    await page.click('#startup [data-go="retry"]'); await started();
    ok(await noteIs('imported again'), 'Try again opens it');
    await page2.close();

    // ---- one record that can't be read (the background photo's file is gone)
    const px = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    await page.evaluate(async px => { const e = await window.__board21.buildExport('full'); e.media = { background: { data: px, w: 1, h: 1, bytes: 70, name: 'p.png', addedAt: 1 }, look: { on: true, fit: 'fill', focus: { x: 0.5, y: 0.5 }, fade: 0 } }; await window.__board21.applyImport(e, 'replace'); }, px);
    await until(() => B(() => document.body.classList.contains('has-photo')));
    await faults({ readKey: 'media:1:background' }); await page.reload(); await started();
    ok(await noteIs('imported again') && await page.locator('.toast', { hasText: 'Couldn’t show the background photo on this device. Board history may still have it.' }).count() === 1 && await B(() => !document.body.classList.contains('has-photo')),
      'one unreadable record (the photo) doesn’t hide the board: the rest opens, and a message says what is missing');
    ok(await B(async () => (await window.__board21.buildExport('full')).instances.length === 2) && !!(await storedRecords(page))['media:1:background'], 'the board can still be exported, and the unreadable record is left as it is');
    // Two records: one sentence names both, joined with “and”, and says “them”.
    await faults({ readKey: ['media:1:background', 'data:1:notes:1'] }); await page.reload(); await started();
    const unread = await page.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast span'), t => t.textContent).filter(t => /^Couldn’t show/.test(t)));
    ok(unread.length === 1 && /^Couldn’t show (Notes and the background photo|the background photo and Notes) on this device\. Board history may still have them\.$/.test(unread[0]),
      `two unreadable records: one message names both, with “and”, and says Board history may still have them (${unread.join(' | ')})`);

    // ---- the page and board.js from different versions (the offline copy refreshes its files one by one)
    await faults(null);
    const bootNote = () => B(() => { const n = document.getElementById('boot-note'), cs = n && getComputedStyle(n); return n ? `${cs.animationName} ${cs.visibility}` : 'removed'; });
    await page.route('**/board.js', r => r.abort());
    await page.reload();
    ok(await bootNote() === 'boot-note hidden' && await B(() => { const n = document.getElementById('boot-note'); n.getAnimations().forEach(a => a.finish()); return getComputedStyle(n).visibility === 'visible'; }),
      'if board.js never starts, the page says so after a few seconds');
    await page.unroute('**/board.js');
    const boardJs = fs.readFileSync(path.join(ROOT, 'board.js'), 'utf8');
    await page.route('**/board.js', r => r.fulfill({ contentType: 'text/javascript', body: boardJs.replace('if (late) late.remove();', '') }));
    await page.reload(); await started();
    ok(boardJs.includes('if (late) late.remove();') && await bootNote() === 'none hidden', 'a board.js from before that message (it doesn’t remove it) never gets it shown over a working board');
    await page.unroute('**/board.js');
    await page.route(BASE, r => r.fulfill({ contentType: 'text/html', body: fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/\.save-note/g, '.no-such-note') }));
    await page.reload(); await started();
    const shownBefore = await noteShown();
    await B(() => { window.__failPut = 'unnamed'; window.__board21.setRect('notes:1', { x: 140, y: 90, w: 420, h: 320 }); });
    await page.waitForSelector('.save-note.left:visible');
    const box = await page.locator('.save-note.left').boundingBox(), pick = await page.locator('.picker-btn.left').boundingBox();
    ok(shownBefore === 0 && box.x >= 0 && box.x < 60 && box.y > 500 && box.y + box.height <= pick.y && await page.locator('.save-note.left').evaluate(b => getComputedStyle(b).backgroundColor !== 'rgba(0, 0, 0, 0)'),
      'on a page from before the “Not saved” note (no styles for it), the note still shows above the Widget Picker button');
    await B(() => { window.__failPut = null; });
    await page.click('.save-note.left'); await page.locator('#modal.open .btn', { hasText: 'Try again now' }).click();
    await page.waitForSelector('.save-note.left', { state: 'hidden' });
    ok(JSON.parse(await stored())['inst:1:notes:1'].rect.x === 140, 'and goes away again once the change is saved');
    await page.unroute(BASE);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  // Updates install themselves (board.js section 15). A version that downloads waits without a word, and takes over
  // when 21Board next starts in its only tab, or when the board is seen again after an hour out of sight with nothing
  // going on. A tab open 3 days or more still says so. The hour is 3 seconds here (window.__board21.updateWaits), and
  // out of sight is the page's visibilityState, set by the test.
  ['Updating: at launch, after an hour away, and after 3 days', async (browser) => {
    ok(stamped(), STAMPED);
    const errors = [], url = BASE + '__site/launch/';
    let n = 1;
    const next = () => { n++; return deploy('launch', { version: `TEST-${n}`, change: marked('l' + n) }); };
    deploy('launch', { version: 'TEST-1', change: marked('l1') });
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(STORAGE_FAULTS);
    await ctx.addInitScript(SIGHT);
    await ctx.addInitScript(UPDATE_WAITS, { away: 3000 });
    await toWhatsNew(ctx);   // (no test reaches the What's New page)
    const tab = async () => {
      const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
      await p.goto(url); await p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 }); await boardUp(p);
      return p;
    };
    const connected = (p, k) => p.waitForFunction(k => { const w = window.__board21.state.wins.get(k); return w && w.connected; }, k, { timeout: 15000 }).then(() => true, () => false);
    // Every part of the tab on release v (parts: its Dice window too), with the board up.
    const on = async (p, v, ms = 15000) => { const want = `${v} ${v} ${v} ${v}`; return eventually(async () => await parts(p).catch(() => '') === want && await p.evaluate(() => !!window.__board21 && window.__board21.store.loaded && !document.getElementById('startup')).catch(() => false), ms); };
    // What the tab runs, for a check's message: its parts, or that it is still starting.
    const where = p => p.evaluate(() => !!window.__board21 && window.__board21.store.loaded && !document.getElementById('startup')).then(up => up ? parts(p).catch(() => 'starting') : 'starting', () => 'starting');
    const NEW = 'A new version of 21Board is ready.';
    const dots = p => p.locator('.picker-btn .dot, [data-ctl="settings"] .dot').count();
    // Does Settings open with Update now at the top? (Closed again after.)
    const offers = async p => {
      await p.click('.picker-btn.left'); await p.click('[data-ctl="settings"]'); await p.waitForSelector('#st-version', { state: 'attached' });
      const shown = await p.locator('#settings #st-update').isVisible() && await p.locator('#settings #st-update [data-act="update"]').count() === 1;
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      return shown;
    };
    // After an hour away: is it the same page, and which release? kept(s, v): nothing restarted, still on v.
    const stayed = async p => { await p.waitForTimeout(1500); return p.evaluate(() => ({ same: window.__same === 1, on: window.__rel })).catch(() => ({ same: false, on: 'starting' })); };
    const kept = (s, v) => s.same && s.on === v;
    const store = (p, k) => p.evaluate(k => JSON.parse(sessionStorage.getItem(k) || 'null'), k);

    // ---- 1. a version downloads while the board is open: no message, no dot; Settings offers Update now
    const a = await tab();
    await a.evaluate(() => { window.__board21.openWidget('notes'); window.__board21.openWidget('dice'); });
    await fillNote(frame(a, 'notes:1'), 'kept through the update');
    ok(await connected(a, 'dice:1') && await on(a, 'l1'), '(TEST-1, with Notes and Dice open)');
    const before = await layout(a);
    next();   // TEST-2
    await a.evaluate(() => { window.__same = 1; });
    await updateCheck(a);
    const got = await arrived(a), t0 = Date.now(), inSettings = await offers(a);
    await a.waitForTimeout(Math.max(0, 25000 - (Date.now() - t0)));
    ok(got && !(await said(a)).includes(NEW) && await dots(a) === 0 && inSettings && await a.evaluate(() => window.__same === 1) && await rel(a) === 'l1',
      `a version that downloads while the board is open says nothing for 25 seconds and puts no dot on ▦ or the gear; Settings offers Update now (${JSON.stringify({ got, said: await said(a), dots: await dots(a), inSettings, on: await rel(a) })})`);

    // ---- 2. the only tab reloads: it starts on the new version, says so once, and the board is as it was. A dark
    // board stays dark while the new version takes over, with no empty buttons.
    await setTheme(a, 'dark');
    await a.evaluate(() => sessionStorage.setItem('test-look', '1'));
    await a.reload();
    const up2 = await on(a, 'l2');
    await a.waitForTimeout(1500);   // (the note comes as the board comes up)
    ok(up2 && await a.evaluate(() => window.__board21.version) === 'TEST-2' && (await said(a)).filter(t => /^Updated to/.test(t)).join(' | ') === 'Updated to TEST-2.',
      `reloading the only tab starts it on the new version, which says “Updated to TEST-2.” once (${await where(a)}; ${(await said(a)).join(' | ') || 'nothing said'})`);
    const after = await layout(a), note2 = await noteText(a).catch(() => 'no note');
    ok(after === before && note2 === 'kept through the update', `the board and its windows are as they were (${after === before ? 'same windows' : after}; note: ${note2})`);
    const look2 = await store(a, 'test-look-seen');
    ok(!look2, `a dark board stays dark while the new version takes over, with no empty buttons (${look2 ? 'showed ' + look2.join(' and ') : 'dark'})`);
    await a.evaluate(() => { sessionStorage.removeItem('test-look'); sessionStorage.removeItem('test-look-seen'); });
    await setTheme(a, 'system');

    // ---- 3. two tabs: a reload stays on its version; once the other closes, a reload updates
    const b = await tab();
    next();   // TEST-3
    await updateCheck(a);
    ok(await arrived(a) && await arrived(b), '(TEST-3 downloaded, with two tabs open)');
    await a.reload(); await boardUp(a); await a.waitForTimeout(500);
    const stay3 = await on(a, 'l2', 2000), offers3 = await offers(a), b3 = await rel(b);
    ok(stay3 && offers3 && b3 === 'l2', `with another tab open, a reload stays on the version it has, and Settings still offers Update now (${JSON.stringify({ on: await where(a), updateNow: offers3, other: b3 })})`);
    await b.close();
    // An app's window counts as a tab: it would start again as the new version took over.
    const app = await ctx.newPage(); app.on('pageerror', e => errors.push('app: ' + e.message));
    await app.goto(url + 'widgets/timer/app/');
    await eventually(() => app.evaluate(() => navigator.locks.query().then(q => q.held.some(l => /^21Board app /.test(l.name)))), 15000);
    await a.reload(); await boardUp(a); await a.waitForTimeout(500);
    ok(await on(a, 'l2', 2000), `so does a reload with an app’s window open (${await where(a)})`);
    await app.close();
    await a.reload();
    ok(await on(a, 'l3'), `once the other tab and the app are closed, a reload starts on the new version (${await where(a)})`);

    // ---- 8. Settings › Update now, the same day the version arrives. Another tab whose board isn't saved is wrong
    // until it starts again: it says so at once, message and dots, though it isn't open 3 days.
    const c = await tab();
    next();   // TEST-4
    await updateCheck(a);
    ok(await arrived(a) && await arrived(c), '(TEST-4 downloaded, with two tabs open)');
    await unsaved(a);
    await c.click('.picker-btn.left'); await c.click('[data-ctl="settings"]');
    await c.locator('#settings [data-act="update"]').click();
    ok(await on(c, 'l4'), `Settings › Update now still updates at once, the same day the version arrives (${await where(c)})`);
    const said8 = await eventually(async () => (await said(a)).includes(NEW), 5000), dots8 = await dots(a);
    ok(said8 && dots8 === 3 && await rel(a) === 'l3', `meanwhile, in the tab whose board isn’t saved, the message and the dots at once, and it stays as it is (${JSON.stringify({ said: await said(a), dots: dots8, on: await rel(a) })})`);
    await saved(a);
    await c.close();
    await a.reload();
    ok(await on(a, 'l4'), '(saved again, it starts on TEST-4)');

    // ---- 4. an hour out of sight: under it, nothing; past it, seen again, 21Board starts again on the new version
    next();   // TEST-5
    await updateCheck(a);
    ok(await arrived(a), '(TEST-5 downloaded)');
    await away(a, 1000);
    const s4 = await stayed(a);
    ok(kept(s4, 'l4'), `out of sight for less than the hour, then seen again: nothing changes (${JSON.stringify(s4)})`);
    await away(a, 3500);
    ok(await on(a, 'l5'), `out of sight for the hour, then seen again: 21Board starts again on the new version by itself (${await where(a)})`);
    // The device asleep that long with the board showing: the once-a-minute check finds the clock jumped. (Here it
    // checks every half second, and the board's script is held up for longer than the hour.)
    await a.evaluate(() => sessionStorage.setItem('test-waits', JSON.stringify({ tick: 500 })));
    await a.reload(); await boardUp(a);
    next();   // TEST-6
    await updateCheck(a);
    ok(await arrived(a), '(TEST-6 downloaded)');
    await a.evaluate(() => { window.__same = 1; const t = Date.now(); while (Date.now() - t < 3600); });
    ok(await on(a, 'l6'), `the device asleep for the hour with the board showing: 21Board starts again on the new version when it wakes (${await where(a)})`);
    await a.evaluate(() => sessionStorage.removeItem('test-waits'));
    await a.reload(); await boardUp(a);

    // ---- 5 and 6. nothing restarts after an hour away while it would get in the way
    const home = await a.evaluate(() => window.__board21.state.boardId);
    await a.evaluate(() => window.__board21.pages.create({ end: true, name: 'Two' })); await a.waitForTimeout(600);
    const sw = await addWin(a, 'stopwatch');
    const yt = await addWin(a, 'youtube-player');   // (empty until its check, below)
    await a.evaluate(b => window.__board21.pages.go(b), home); await boardUp(a);
    next();   // TEST-7
    await updateCheck(a);
    ok(await arrived(a), '(TEST-7 downloaded)');
    // A dialog open.
    await a.evaluate(() => { window.__board21.pages.remove(); });
    await a.waitForSelector('#modal.open');
    await away(a, 3500);
    const s5 = await stayed(a);
    ok(kept(s5, 'l6'), `an hour away with a dialog open: nothing restarts (${JSON.stringify(s5)})`);
    await a.locator('#modal.open .btn', { hasText: 'Cancel' }).click();
    // The board in full screen (▦ › Full screen): starting again would leave it, and only a tap brings it back.
    const full = await fullScreen(a);
    await away(a, 3500);
    const sFull = await stayed(a);
    ok(full && kept(sFull, 'l6') && await a.evaluate(() => !!document.fullscreenElement), `an hour away in full screen: nothing restarts, and it stays in full screen (${JSON.stringify({ full, ...sFull })})`);
    await a.evaluate(() => document.exitFullscreen()).catch(() => {});
    await eventually(() => a.evaluate(() => !document.fullscreenElement), 3000);
    // The board not saved.
    await unsaved(a);
    await away(a, 3500);
    const sSave = await stayed(a);
    ok(kept(sSave, 'l6'), `an hour away with the board not saved: nothing restarts (${JSON.stringify(sSave)})`);
    await saved(a);
    // A Player with a video file from this device.
    const pl = await addWin(a, 'youtube-player');
    await sendFiles(a, pl, 'drop', [picFile('Volcano.webm', FIXTURE('video.webm'), 'video/webm')]);
    ok(await eventually(async () => (await vfLook(a, pl)).vid && ((await vfData(a, pl)) || {}).name === 'Volcano.webm', 8000), '(a Player plays a video file from this device)');
    await away(a, 3500);
    const s6 = await stayed(a);
    ok(kept(s6, 'l6'), `an hour away with a Player showing a video file from this device: nothing restarts (${JSON.stringify(s6)})`);
    await a.evaluate(k => window.__board21.closeWin(k), pl);
    // A Stopwatch running on another page.
    const swData = () => a.evaluate(k => window.__board21.state.data.get(k) || {}, sw);
    await a.evaluate(() => window.__board21.pages.go(window.__board21.pages.ids()[1])); await boardUp(a); await connected(a, sw);
    await frame(a, sw).locator('#start').click();
    ok(await eventually(async () => typeof (await swData()).startedAt === 'number'), '(a Stopwatch runs on page Two)');
    await a.evaluate(b => window.__board21.pages.go(b), home); await boardUp(a);
    await away(a, 3500);
    const sSw = await stayed(a);
    ok(kept(sSw, 'l6'), `an hour away with a Stopwatch running on another page: nothing restarts (${JSON.stringify(sSw)})`);
    await a.evaluate(() => window.__board21.pages.go(window.__board21.pages.ids()[1])); await boardUp(a); await connected(a, sw);
    await frame(a, sw).locator('#stop').click();
    ok(await eventually(async () => (await swData()).startedAt == null), '(the Stopwatch stopped)');
    await a.evaluate(b => window.__board21.pages.go(b), home); await boardUp(a);
    // A Task Timer running.
    const running = ik => a.evaluate(ik => window.__board21.timers.list().some(e => e.id === ik && e.endsAt !== null), ik);
    const tt = await addWin(a, 'task-timer');
    await a.evaluate(k => window.__board21.state.wins.get(k).post('data', { reason: 'remote', data: { totalMode: 'sum', totalMinutes: 60, tasks: [{ emoji: '📚', name: '📚 Reading', minutes: 20, color: '#ff5e57' }], activeIndex: 0, secondsLeft: 1200, running: false, endsAt: null, alarm: false } }), tt);
    await a.waitForTimeout(400);
    await frame(a, tt).locator('#btn-playpause').click();
    ok(await eventually(() => running(tt)), '(a Task Timer runs)');
    await away(a, 3500);
    const sTt = await stayed(a);
    ok(kept(sTt, 'l6'), `an hour away with a Task Timer running: nothing restarts (${JSON.stringify(sTt)})`);
    await frame(a, tt).locator('#btn-playpause').click();
    ok(await eventually(async () => !(await running(tt))), '(the Task Timer paused)');
    // A Timer running. Then, once it has stopped, the next hour away updates.
    const tm = await addWin(a, 'timer');
    await frame(a, tm).locator('#go').click();
    ok(await eventually(() => running(tm)), '(a Timer runs)');
    await away(a, 3500);
    const sTm = await stayed(a);
    ok(kept(sTm, 'l6'), `an hour away with a Timer running: nothing restarts (${JSON.stringify(sTm)})`);
    await frame(a, tm).locator('#go').click();
    ok(await eventually(async () => !(await running(tm))), '(the Timer paused)');
    // A Player showing a YouTube video on page Two. The hold reads its saved content, written here as the board writes
    // it, so no player loads. Then it shows a Google Doc instead.
    const ytKey = `data:${await a.evaluate(() => window.__board21.pages.ids()[1])}:${yt}`;
    const playerShows = v => a.evaluate(([k, v]) => window.__board21.writer.put(k, 'data', v), [ytKey, v]);
    await playerShows({ source: 'youtube', videoId: VID, videoUrl: 'https://youtu.be/' + VID });
    await away(a, 3500);
    const sYt = await stayed(a);
    ok(kept(sYt, 'l6'), `an hour away with a Player showing a YouTube video on another page: nothing restarts (${JSON.stringify(sYt)})`);
    await playerShows({ source: 'drive', kind: 'doc', videoId: D1, videoUrl: `https://docs.google.com/document/d/${D1}/edit` });
    await away(a, 3500);
    ok(await on(a, 'l7'), `once the Timer has stopped and the Player shows a Google Doc, the next hour away starts the same tab again on the new version (${await where(a)})`);

    // ---- 7. a tab open 3 days or more: the message as before, once. While the board is out of sight it waits, so
    // that it shows when someone can read it. (It looks as in the suites below, where every tab counts as open 3 days.
    // What's new? on it is checked there.)
    await a.evaluate(() => { Object.assign(window.__board21.updateWaits, { old: 0, away: 60000 }); window.__sight('hidden'); });   // (open 3 days; out of sight, though not for the hour)
    next();   // TEST-8
    await updateCheck(a);
    const got8 = await arrived(a);
    await a.waitForTimeout(500);
    const hidden8 = await said(a);
    await a.evaluate(() => window.__sight('visible'));
    const msg = a.locator('#toasts .toast:not(.out)', { hasText: NEW }).first();
    const look = await msg.evaluate(t => {
      const probe = document.body.appendChild(document.createElement('i'));
      probe.style.background = 'var(--primary)';
      const accent = getComputedStyle(probe).backgroundColor; probe.remove();
      return Array.from(t.querySelectorAll('a, button'), e => e.tagName === 'A' ? 'link ' + e.textContent : e.textContent + (getComputedStyle(e).backgroundColor === accent ? ' filled' : ' plain')).join(', ');
    }, null, { timeout: 5000 }).catch(() => 'no message');
    ok(got8 && !hidden8.includes(NEW) && look === 'link What’s new?, Update filled, Later plain' && await dots(a) === 3,
      `a tab open 3 days or more: nothing while out of sight; seen again, the message, with What’s new?, Update in the accent, and Later, and the dots (${JSON.stringify({ hidden: hidden8, seen: look, dots: await dots(a) })})`);
    await away(a, 300);
    const said7 = await said(a);
    ok(said7.filter(t => t === NEW).length === 1, `once: seen again later, it isn’t said again (${JSON.stringify(said7)})`);
    await msg.locator('button', { hasText: 'Update' }).click({ timeout: 5000 }).catch(() => {});
    ok(await on(a, 'l8'), `Update on it starts 21Board again on the new version (${await where(a)})`);

    // ---- 9. a switch at launch that doesn't take within 4 seconds: the board starts as it is, and doesn't try again
    next();   // TEST-9
    await updateCheck(a);
    ok(await arrived(a), '(TEST-9 downloaded)');
    await a.evaluate(() => { sessionStorage.setItem('test-noskip', '1'); sessionStorage.setItem('test-loads', '0'); sessionStorage.removeItem('test-cover'); });
    const t9 = Date.now();
    await a.reload(); await boardUp(a);
    const took9 = Date.now() - t9;
    await a.waitForTimeout(2000);
    const cover9 = await store(a, 'test-cover') || [];
    ok(await rel(a) === 'l8' && await store(a, 'test-loads') === 1 && cover9.includes('Updating 21Board…') && took9 >= 4000,
      `a switch at launch that doesn’t take: the cover says “Updating 21Board…”, then after 4 seconds the board starts on the version it has, with no more reloads (${JSON.stringify({ on: await rel(a), loads: await store(a, 'test-loads'), cover: cover9, took: took9 })})`);
    await a.evaluate(() => { sessionStorage.setItem('test-loads', '0'); sessionStorage.removeItem('test-cover'); });
    await a.reload(); await boardUp(a); await a.waitForTimeout(2000);
    const cover9b = await store(a, 'test-cover') || [];
    ok(await rel(a) === 'l8' && await store(a, 'test-loads') === 1 && !cover9b.includes('Updating 21Board…'), `and the next reload doesn’t try again: no loop (${JSON.stringify({ on: await rel(a), loads: await store(a, 'test-loads'), cover: cover9b })})`);
    await a.evaluate(() => sessionStorage.removeItem('test-noskip'));
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  // An urgent copy (sw.js URGENT_BELOW, which tools/release.js --urgent writes: tests/release-tool.js) installs itself at
  // the first quiet moment: the board in sight, 10 minutes with no touch, click, key, or wheel, and nothing in the way.
  // Full screen doesn't hold it. A window whose page the board can't hear does. A board already on the marked release
  // keeps the rules above. The 10 minutes are 6 seconds here, checked every quarter second (window.__board21.updateWaits).
  ['Updating: an urgent fix, after 10 minutes untouched', async (browser) => {
    ok(stamped(), STAMPED);
    const errors = [], url = BASE + '__site/urgent/', IDLE = 6000, FORM = '1FAIpQLSe1DMaYGBXDDk9PPZdcSWMuplI2WKM2vAMcC6m6_ExDpHG4DQ';
    const ship = (version, rel, below = '') => deploy('urgent', { version, change: Object.assign(marked(rel), { 'sw.js': t => t.replace(/const URGENT_BELOW = '[^']*'/, `const URGENT_BELOW = '${below}'`) }) });
    ship('2026.12.11-9', 'u1');
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(STORAGE_FAULTS);
    await ctx.addInitScript(SIGHT);
    await ctx.addInitScript(UPDATE_WAITS, { idle: IDLE, tick: 250 });
    await toWhatsNew(ctx);   // (no test reaches the What's New page)
    await ctx.route(u => u.hostname === 'sketchapp.ccsd21.org', r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><title>21Sketch stand-in</title>' }));   // (nor 21Sketch's site)
    const a = await ctx.newPage(); a.on('pageerror', e => errors.push(e.message));
    await a.goto(url); await a.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 }); await boardUp(a);
    const up = v => eventually(async () => await rel(a) === v && await a.evaluate(() => !!window.__board21 && window.__board21.store.loaded && !document.getElementById('startup')).catch(() => false), 20000);
    // The same page (window.__same), with the copy still waiting: nothing has started to install.
    const waits = () => a.evaluate(() => window.__same === 1 && navigator.serviceWorker.getRegistration().then(r => !!r && !!r.waiting)).catch(() => false);
    const running = ik => a.evaluate(ik => window.__board21.timers.list().some(e => e.id === ik && e.endsAt !== null), ik);

    // ---- On 2026.12.11-9, with Notes and a Timer, and a Player on page Two showing a YouTube video (its saved content,
    // written as the board writes it, so no player loads). 2026.12.11-16 arrives, marked urgent for every release before
    // it: a counter of 16 is after 9.
    const home = await a.evaluate(() => window.__board21.state.boardId);
    await a.evaluate(() => window.__board21.openWidget('notes'));
    await fillNote(frame(a, 'notes:1'), 'kept through the update');
    const tm = await addWin(a, 'timer');
    await a.evaluate(() => window.__board21.pages.create({ end: true, name: 'Two' })); await a.waitForTimeout(600);
    const player = `data:${await a.evaluate(() => window.__board21.pages.ids()[1])}:${await addWin(a, 'youtube-player')}`;
    const playerShows = v => a.evaluate(([k, v]) => window.__board21.writer.put(k, 'data', v), [player, v]);
    await playerShows({ source: 'youtube', videoId: VID, videoUrl: 'https://youtu.be/' + VID });
    await a.evaluate(b => window.__board21.pages.go(b), home); await boardUp(a);
    ship('2026.12.11-16', 'u2', '2026.12.11-16');
    await updateCheck(a);
    ok(await arrived(a), '(2026.12.11-16 downloaded, marked urgent)');
    await a.evaluate(() => { window.__same = 1; });
    await a.waitForTimeout(IDLE + 2000);
    ok(await waits(), 'an urgent copy waits, 10 minutes untouched or not, while a Player shows a video');
    await frame(a, tm).locator('#go').click();
    ok(await eventually(() => running(tm)), '(a Timer runs)');
    await playerShows({ source: 'drive', kind: 'doc', videoId: D1, videoUrl: `https://docs.google.com/document/d/${D1}/edit` });   // (on a page not shown)
    await a.waitForTimeout(IDLE + 2000);
    ok(await waits(), 'while a Timer runs');
    await frame(a, tm).locator('#go').click();
    ok(await eventually(async () => !(await running(tm))), '(the Timer paused)');
    await unsaved(a);
    await a.waitForTimeout(IDLE + 2000);
    ok(await waits(), 'and while the board isn’t saved');
    // A window whose page the board can't hear a tap or key in: 21Sketch's, or Google's in a Player on the page shown.
    // Each opens while something else holds the copy, since the 10 minutes are long over.
    await a.evaluate(() => window.__board21.openWidget('21sketch'));
    await saved(a);
    await a.waitForTimeout(2000);
    ok(await waits(), 'while 21Sketch is open');
    const form = await addWin(a, 'youtube-player', { fonts: false });
    await a.evaluate(([ik, v]) => window.__board21.state.wins.get(ik).saveContent('data', v), [form, { source: 'forms', published: true, videoId: FORM, videoUrl: `https://docs.google.com/forms/d/e/${FORM}/viewform` }]);
    await a.evaluate(() => window.__board21.closeWin('21sketch:1'));
    await a.waitForTimeout(2000);
    ok(await waits(), 'and while a Player shows a Google Form');
    // Then, with the board not saved again, the Form closed and full screen. Saved again, a tap in Notes 3 seconds on, a
    // key in it 3 seconds after that, and the wheel over it 3 seconds after that.
    await unsaved(a);
    await a.evaluate(ik => window.__board21.closeWin(ik), form);
    await fullScreen(a);
    await saved(a);
    const before = await layout(a);
    await a.waitForTimeout(3000);
    await frame(a, 'notes:1').locator('#view:visible, #t:visible').first().click();
    await a.waitForTimeout(3000);
    await frame(a, 'notes:1').locator('#t').press('End');
    await a.waitForTimeout(3000);
    const nb = await a.locator('.win[data-ikey="notes:1"] .win-body').boundingBox();
    await a.mouse.move(nb.x + nb.width / 2, nb.y + nb.height / 2); await a.mouse.wheel(0, 120);
    await a.waitForTimeout(4500);
    ok(await waits() && await isFull(a), 'nothing in the way: a tap, a key, and the wheel each start the 10 minutes again');
    ok(await up('u2'), `then, 10 minutes after the last touch, the urgent copy installs itself, though the board is in full screen (${await rel(a)})`);
    await eventually(async () => (await said(a)).some(t => /^Updated to/.test(t)), 5000);
    const said2 = (await said(a)).filter(t => /^Updated to/.test(t)).join(' | '), after = await layout(a), note = await noteText(a).catch(() => 'no note');
    ok(said2 === 'Updated to 2026.12.11-16.' && after === before && note === 'kept through the update' && !(await isFull(a)),
      `the board comes back as it was, out of full screen, and says “Updated to 2026.12.11-16.” once (${JSON.stringify({ said: said2, same: after === before, note, full: await isFull(a) })})`);

    // ---- On 2026.12.11-16: 2026.12.11-17 arrives with the mark a later normal stamp leaves, 2026.12.11-16. Here it is a
    // normal copy.
    ship('2026.12.11-17', 'u3', '2026.12.11-16');
    await updateCheck(a);
    ok(await arrived(a), '(2026.12.11-17 downloaded, its mark still 2026.12.11-16)');
    await a.evaluate(() => { window.__same = 1; });
    await a.waitForTimeout(IDLE + 2000);
    ok(await waits(), 'a board already on the marked release ignores the mark: 10 minutes untouched installs nothing');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Updating: the prompt, Update in every tab, the version in Settings', async (browser) => {
    ok(stamped(), STAMPED);

    deploy('up', { version: 'TEST-1', change: marked('v1') });
    const url = BASE + '__site/up/';
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(STORAGE_FAULTS);
    // (Every tab here counts as open 3 days or more, so the message shows as soon as a version downloads. A tab open
    // less long installs it by itself instead: suite "Updating: at launch, after an hour away, and after 3 days".)
    await ctx.addInitScript(UPDATE_WAITS, { old: 0 });
    const a = await ctx.newPage(), b = await ctx.newPage();
    const errors = []; for (const p of [a, b]) p.on('pageerror', e => errors.push(e.message));
    const both = fn => Promise.all([a, b].map(fn));
    const settings = async p => { await openSettings(p, ['about']); await p.waitForSelector('#st-version'); };
    const shown = async p => { await settings(p); const t = await p.locator('#settings .about').innerText(); await p.keyboard.press('Escape'); return t; };
    const prompt = p => p.locator('.toast', { hasText: 'A new version of 21Board is ready.' });
    const offered = () => both(p => p.waitForFunction(() => !!window.__board21.state.sw.updateReady && !!document.querySelector('.toast'), null, { timeout: 20000 }));
    // Every tab on that release, in all four parts, with the board up. Returns how long it took. (pages: the tabs, a and
    // b unless given.)
    const allOn = async (v, ms = 20000, pages = [a, b]) => {
      const t0 = Date.now(), want = `${v} ${v} ${v} ${v}`, each = fn => Promise.all(pages.map(fn));
      for (;;) {
        const now = await each(p => parts(p).catch(() => 'starting'));
        if (now.every(x => x === want) && (await each(p => p.evaluate(() => !!window.__board21 && window.__board21.store.loaded && !document.getElementById('startup')).catch(() => false))).every(Boolean)) return Date.now() - t0;
        if (Date.now() - t0 > ms) return `never (${now.join(' | ')})`;
        await pages[0].waitForTimeout(100);
      }
    };
    const noteText = p => p.frameLocator('.win[data-ikey="notes:1"] iframe').locator('#t').inputValue();

    await a.goto(url); await a.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
    await b.goto(url); await b.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
    await a.evaluate(() => { window.__board21.openWidget('notes'); window.__board21.openWidget('dice'); });
    await fillNote(a.frameLocator('.win[data-ikey="notes:1"] iframe'), 'kept through the update');
    await b.waitForSelector('.win[data-ikey="dice:1"] iframe');
    await allOn('v1');
    const build1 = SITES.up.build;
    ok(/^[0-9a-f]{8}$/.test(build1) && (await shown(a)).startsWith(`21Board TEST-1 (${build1}) · `) && !(await shown(a)).includes('Offline copy'),
      'Settings → About shows the release’s name and build, the same as the offline copy’s: ' + (await shown(a)).split('\n')[0]);
    ok(await a.evaluate(async () => (await window.__board21.buildExport('full')).generator) === `21Board TEST-1 (${build1})`, 'and an exported file says which release made it');

    // ---- a new release: the prompt, Later, Update
    deploy('up', { version: 'TEST-2', change: marked('v2') });
    await both(p => p.evaluate(() => { window.__same = 1; }));
    await updateCheck(a);
    await offered();
    ok((await both(p => prompt(p).locator('button').allTextContents())).every(t => t.join() === 'Update,Later'), 'a new release is offered in every open tab, with Update and Later');
    await prompt(a).locator('button', { hasText: 'Later' }).click();
    await a.waitForFunction(() => !document.querySelector('.toast'));
    await b.evaluate(() => window.__board21.closeWin('dice:1')); await b.waitForSelector('.win[data-ikey="dice:1"]', { state: 'detached' });
    await b.evaluate(() => window.__board21.openWidget('dice')); await b.waitForFunction(() => { const w = window.__board21.state.wins.get('dice:1'); return w && w.connected; });
    ok(typeof await allOn('v1', 5000) === 'number' && await a.evaluate(() => window.__same === 1) && await a.locator('.picker-btn.left .dot').count() === 1,
      'Later puts it off: nothing restarts, a dot stays on the Widget Picker button, and both tabs stay wholly on the old release (a widget opened now is the old one too)');
    await a.click('.picker-btn.left');
    const marks = await a.evaluate(() => { const g = document.querySelector('[data-ctl="settings"]'), w = document.querySelector('.picker-btn.left'); return [!!g.querySelector('.dot'), g.getAttribute('aria-label'), w.getAttribute('aria-label'), w.title].join(' | '); });
    await a.click('[data-ctl="settings"]'); await a.waitForSelector('#st-version', { state: 'attached' });
    const note = a.locator('#settings #st-update'), box = await note.boundingBox({ timeout: 2000 }).catch(() => null);
    ok(marks === 'true | Settings, new version ready | Widget Picker, new version ready | A new version is ready. Open Settings to update.' && !!box && box.y > 0 && box.y + box.height < 400 && (await note.innerText()).startsWith('A new version is ready') && await a.locator('#settings [data-act="update"]').count() === 1,
      'after Later, how to update stays in view: the ▦ button and the Settings gear carry a dot and say why, and Settings opens with “A new version is ready” and Update now at the top (' + marks + ')');
    await a.locator('#settings [data-act="update"]').click();
    const took = await allOn('v2');
    ok(took < 8000, `Settings → Update now takes effect in seconds, and every open tab restarts on the new release (${typeof took === 'number' ? (took / 1000).toFixed(1) + ' s' : took})`);
    const build2 = SITES.up.build;
    ok(build2 !== build1 && (await shown(a)).startsWith(`21Board TEST-2 (${build2}) · `) && (await shown(b)).startsWith(`21Board TEST-2 (${build2}) · `) && await a.evaluate(() => caches.keys().then(k => k.join())) === `21board-TEST-2-${build2}`,
      'both tabs then say the new release in Settings, and only its offline copy is kept');
    await settings(a);
    // (Each tab may also say “Updated to TEST-2.” once as it starts again: suite "Updated to:". Any other message counts.)
    ok((await both(noteText)).join() === 'kept through the update,kept through the update' && (await both(p => p.locator('.win').count())).join() === '2,2' && (await both(p => p.locator('.toast > span').allTextContents())).every(ts => ts.length <= 1 && ts.every(t => t === 'Updated to TEST-2.')) &&
      (await both(p => p.locator('.picker-btn .dot').count())).join() === '0,0' && await a.locator('#settings #st-update').isHidden() && (await both(p => p.evaluate(() => [...document.querySelectorAll('.picker-btn')].map(b => b.getAttribute('aria-label')).join()))).join() === 'Widget Picker,Widget Picker,Widget Picker,Widget Picker',
      'the windows and their content are as they were, and the prompt, the dots and the line in Settings are gone');
    await a.keyboard.press('Escape');

    // ---- the waiting release was put to sleep by the browser before Update is tapped (the usual case)
    deploy('up', { version: 'TEST-3', change: marked('v3') });
    await updateCheck(b);
    await offered();
    const cdp = await ctx.newCDPSession(a);
    await cdp.send('ServiceWorker.enable'); await cdp.send('ServiceWorker.stopAllWorkers');
    await prompt(b).locator('button', { hasText: 'Update' }).click();
    const took3 = await allOn('v3');
    ok(took3 < 8000, `Update on the prompt works the same after the browser put the waiting release to sleep, in both tabs (${typeof took3 === 'number' ? (took3 / 1000).toFixed(1) + ' s' : took3})`);

    // ---- a tab whose board isn't saved is not restarted under the teacher's hands
    deploy('up', { version: 'TEST-4', change: marked('v4') });
    await updateCheck(a);
    await offered();
    await b.evaluate(() => { window.__same = 1; window.__failPut = 'unnamed'; window.__board21.setRect('notes:1', { x: 140, y: 90, w: 420, h: 320 }); });
    await b.waitForSelector('.save-note.left:visible');
    await prompt(a).locator('button', { hasText: 'Update' }).click();
    await a.waitForFunction(() => window.__rel === 'v4', null, { timeout: 15000 }); await boardUp(a);
    const left = await b.waitForFunction(() => window.__board21.state.sw.updateReady === true, null, { timeout: 10000 }).then(() => true, () => false);
    ok(left && await b.evaluate(() => window.__same === 1 && window.__rel === 'v3') && await b.locator('.picker-btn.left .dot').count() === 1,
      'a tab with changes that couldn’t be saved isn’t restarted when another tab updates: it keeps its board, and Update stays on offer');
    if (left) {
      await settings(b); await b.locator('#settings [data-act="update"]').click();
      await b.waitForSelector('#modal.open');
      const warn = await b.locator('#modal.open').innerText();
      await b.locator('#modal.open .btn', { hasText: 'Later' }).click();
      ok(/Update 21Board now\?/.test(warn) && warn.includes('Your latest changes aren’t saved yet. If you update now they’ll be lost.') && await b.evaluate(() => window.__same === 1), 'Update there first says the changes would be lost; Later leaves the board as it is');
      await b.evaluate(() => { window.__failPut = null; });
      await b.locator('#settings [data-act="update"]').click();
      await b.waitForFunction(() => window.__rel === 'v4' && !window.__same, null, { timeout: 15000 }); await boardUp(b);
      ok(await b.evaluate(() => window.__board21.state.insts.get('notes:1').rect.x) === 140 && await allOn('v4') < 8000, 'once the changes can be saved, Update saves them and restarts the tab on the new release');
      // Update tapped in the tab that can't save, and confirmed: it goes ahead at once.
      deploy('up', { version: 'TEST-5', change: marked('v5') });
      await updateCheck(a);
      await offered();
      await b.evaluate(() => { window.__failPut = 'unnamed'; window.__board21.setRect('notes:1', { x: 200, y: 90, w: 420, h: 320 }); });
      await b.waitForSelector('.save-note.left:visible');
      await prompt(b).locator('button', { hasText: 'Update' }).click();
      await b.locator('#modal.open .btn', { hasText: 'Update' }).click();
      const took5 = await allOn('v5');
      ok(took5 < 3500, `Update confirmed there restarts that tab without more waiting, and the other one with it (${typeof took5 === 'number' ? (took5 / 1000).toFixed(1) + ' s' : took5})`);
    }
    // A tab still running release 2026.11.10-30 doesn't restart by itself when another tab updates; its own
    // Update button then asks the release that has already taken over.
    await a.evaluate(() => { window.__same = 1; navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' }); });
    ok(await a.waitForFunction(() => !window.__same && !!window.__board21 && window.__board21.store.loaded, null, { timeout: 8000 }).then(() => true, () => false), 'a tab left behind on the release before this one is restarted when its Update is tapped');

    // ---- the release in charge is busy with another tab at the moment Update is tapped. (It then can't hand
    // over at once, and Chromium has been seen to leave the tab's reload unanswered when it finally does. Last
    // in this suite: a tab in that state answers nothing more.)
    await boardUp(a);
    deploy('up', { version: 'TEST-6', change: marked('v6') });
    await updateCheck(a);
    await offered();
    // (Tab B sends the release in charge a message about every millisecond for 0.4 s, by a loop that isn't slowed down like a timer.)
    await b.evaluate(() => { const t0 = Date.now(), ch = new MessageChannel(); let last = 0; ch.port1.onmessage = () => { const t = performance.now(); if (t - last >= 1) { last = t; navigator.serviceWorker.controller.postMessage({ type: 'BUSY' }); } if (Date.now() - t0 < 400) ch.port2.postMessage(0); }; ch.port2.postMessage(0); });
    await a.waitForTimeout(30);
    await a.evaluate(() => Array.from(document.querySelectorAll('.toast button')).find(x => x.textContent === 'Update').click());
    const took6 = await Promise.race([allOn('v6', 25000), new Promise(res => setTimeout(() => res('never: a tab’s reload went unanswered'), 40000))]);
    ok(took6 < 15000, `Update still reaches every open tab when the release in charge was busy as it was tapped (${typeof took6 === 'number' ? (took6 / 1000).toFixed(1) + ' s' : took6})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();

    // ---- What’s new? on the new version message: the words, a link to the What’s New page, Update filled with the
    // accent, then Later. None in kiosk mode or on a locked board. A tap opens the page in a new tab and updates in the
    // same tap. A release of its own, in a context of its own, with a Dice window for parts().
    deploy('wn', { version: 'TEST-1', change: marked('w1') });
    const wurl = BASE + '__site/wn/', werrors = [];
    const wctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await wctx.addInitScript(STORAGE_FAULTS);
    await wctx.addInitScript(UPDATE_WAITS, { old: 0 });   // (tabs open 3 days or more, as above)
    const asked = await toWhatsNew(wctx);
    const boards = [], extra = () => wctx.pages().filter(p => !boards.includes(p));
    const board = async (q = '') => {
      const p = await wctx.newPage(); boards.push(p); p.on('pageerror', e => werrors.push(e.message));
      await p.goto(wurl + q); await p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 }); await boardUp(p);
      return p;
    };
    const ready = p => p.waitForFunction(() => !!window.__board21.state.sw.updateReady && !!document.querySelector('#toasts .toast'), null, { timeout: 20000 }).then(() => true, () => false);
    const msg = p => p.locator('#toasts .toast:not(.out)', { hasText: 'A new version of 21Board is ready.' }).first();
    // Its parts in order: the words; the link, with its address, target, and rel; each button, filled with the accent or not.
    const look = p => msg(p).evaluate(t => {
      const probe = document.body.appendChild(document.createElement('i'));
      probe.style.background = 'var(--primary)';
      const accent = getComputedStyle(probe).backgroundColor; probe.remove();
      return Array.from(t.querySelectorAll(':scope > span, a, button'), e => {
        const bg = getComputedStyle(e).backgroundColor;
        if (e.tagName === 'A') return ['link', e.textContent, e.getAttribute('href'), e.target, e.rel].join(' ');
        return e.tagName === 'BUTTON' ? e.textContent + (bg !== 'rgba(0, 0, 0, 0)' && bg === accent ? ' filled' : ' plain') : e.textContent;
      });
    }, null, { timeout: 5000 }).catch(() => []);
    const WORDS = 'A new version of 21Board is ready.', LINK = `link What’s new? ${WHATS_NEW} _blank noopener`;
    const w = await board();
    await w.evaluate(() => window.__board21.openWidget('dice'));
    const k = await board('?kiosk=yes');
    await k.waitForSelector('.win[data-ikey="dice:1"] iframe');
    deploy('wn', { version: 'TEST-2', change: marked('w2') });
    await updateCheck(w);
    await ready(w); await ready(k);
    const seen = await look(w);
    ok(seen.join(' | ') === [WORDS, LINK, 'Update filled', 'Later plain'].join(' | '), `the new version message: its words, What’s new? linking to the page in a new tab, Update filled with the accent, then Later (${seen.join(' | ')})`);
    const kiosk = await look(k);
    ok(seen.includes(LINK) && kiosk.join(' | ') === [WORDS, 'Update filled', 'Later plain'].join(' | '), `kiosk mode: no What’s new?, as a kiosk can’t open a tab; Update and Later stay (${kiosk.join(' | ')})`);
    // Fit: the words may wrap; the link and each button stay whole on one line, inside the message, with nothing over
    // another, and the message on screen, clear of the corner clocks.
    const fit = p => msg(p).evaluate(t => {
      const box = e => e.getBoundingClientRect(), tb = box(t), kids = Array.from(t.querySelectorAll(':scope > span, a, button')), bad = [];
      if (tb.left < 0 || tb.top < 0 || tb.right > innerWidth || tb.bottom > innerHeight) bad.push('the message off screen');
      kids.forEach((e, i) => {
        const r = box(e), name = e.textContent;
        if (r.left < tb.left - 0.5 || r.right > tb.right + 0.5 || r.top < tb.top - 0.5 || r.bottom > tb.bottom + 0.5) bad.push(name + ' outside');
        if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) bad.push(name + ' cut off');
        if (e.tagName !== 'SPAN') {
          const range = document.createRange(); range.selectNodeContents(e);
          if (new Set(Array.from(range.getClientRects(), q => Math.round(q.top))).size > 1) bad.push(name + ' wraps');
        }
        for (const f of kids.slice(i + 1)) { const q = box(f); if (r.left < q.right - 0.5 && q.left < r.right - 0.5 && r.top < q.bottom - 0.5 && q.top < r.bottom - 0.5) bad.push(name + ' over ' + f.textContent); }
      });
      for (const c of document.querySelectorAll('.corner-clock:not([hidden])')) { const q = box(c); if (q.width && tb.left < q.right && q.left < tb.right && tb.top < q.bottom && q.top < tb.bottom) bad.push('under a corner clock'); }
      return { n: kids.length, bad };
    }, null, { timeout: 5000 }).catch(() => ({ n: 0, bad: ['no message'] }));
    // (The largest Size with Clock in the corner on, where the message has the least room.)
    for (const sc of [0.5, 2]) {
      if (sc === 2) await setCornerClock(w, 'on');
      await w.evaluate(sc => window.__board21.setBoardScale(sc), sc); await w.waitForTimeout(300);
      const f = await fit(w);
      ok(f.n === 4 && !f.bad.length, `Size ${sc * 100}%${sc === 2 ? ' with Clock in the corner on' : ''}, 1366 × 768: the new version message’s four parts each show whole inside it (${f.n} parts; ${f.bad.join(', ') || 'all whole'})`);
    }
    await w.evaluate(() => window.__board21.setBoardScale(0.8));
    // A locked board: the link goes with the buttons, when the board locks while it shows and in a message made locked.
    await lockBoard(w);
    const locked = await look(w);
    ok(seen.includes(LINK) && locked.join(' | ') === WORDS, `the board locked while it shows: What’s new? goes with Update and Later, and the words stay (${locked.join(' | ')})`);
    const l = await board();
    await ready(l);
    const madeLocked = await look(l);
    ok(seen.includes(LINK) && madeLocked.join(' | ') === WORDS, `a tab opened on the locked board: its message shows the words only, with no What’s new? (${madeLocked.join(' | ')})`);
    await unlockBoard(l);
    await l.close(); boards.splice(boards.indexOf(l), 1);
    // A tap on What’s new?: one new tab asks for the page, with no way back to the board, and every tab starts again on
    // the new version.
    const n = await board();
    await ready(n);
    // Later under a mouse or touchpad: its words stay clear, on the dark message (light theme) and the light one (dark).
    const hoverLater = async p => {
      await msg(p).locator('button.quiet').hover({ timeout: 5000 }).catch(() => {});
      await p.waitForTimeout(250);   // (its color fades in)
      return msg(p).evaluate(t => {
        const b = t.querySelector('button.quiet'), nums = c => c.match(/[\d.]+/g).map(Number);
        const [r, g, bl, al = 1] = nums(getComputedStyle(b).backgroundColor), under = nums(getComputedStyle(t).backgroundColor);
        return [getComputedStyle(b).color, `rgb(${[r, g, bl].map((c, i) => Math.round(c * al + under[i] * (1 - al))).join(', ')})`];
      }, null, { timeout: 5000 }).catch(() => null);
    };
    const onDark = await hoverLater(n);
    await setTheme(n, 'dark');
    const clear = [onDark, await hoverLater(n)].map(c => c ? contrast(...c).toFixed(1) : '0');
    ok(clear.every(c => +c >= 4.5), `Later under the mouse keeps its words clear, on the dark message and the light one (${clear.join(' and ')} to 1)`);
    await msg(n).locator('a').click({ timeout: 5000 }).catch(() => {});
    const tookW = await allOn('w2', 20000, boards);
    await eventually(async () => extra().length > 0 && asked.length > 0, 3000);
    let opener = await openerOf(extra()[0]);
    ok(extra().length === 1 && asked[0] === WHATS_NEW && opener === 'none' && tookW < 8000,
      `What’s new? opens the page in one new tab, with no way back to the board, and in the same tap every tab starts again on the new version (${JSON.stringify({ tabs: extra().length, asked, opener, took: tookW })})`);
    for (const t of extra()) await t.close();
    asked.length = 0;
    // A tap as the message goes by itself (its time is up, and it fades): What’s new? still opens the page and updates,
    // as Update does. A second tap opens nothing more.
    deploy('wn', { version: 'TEST-3', change: marked('w3') });
    await updateCheck(n);
    await ready(n);
    const at = await msg(n).locator('a').boundingBox({ timeout: 5000 }).catch(() => null);
    await msg(n).evaluate(t => t.remove2(), null, { timeout: 5000 }).catch(() => {});
    await n.waitForTimeout(60);
    if (at) await n.mouse.dblclick(at.x + at.width / 2, at.y + at.height / 2);
    const tookF = await allOn('w3', 20000, boards);
    await eventually(async () => extra().length > 0 && asked.length > 0, 3000);
    ok(!!at && extra().length === 1 && asked[0] === WHATS_NEW && tookF < 8000,
      `a double tap on What’s new? as the message goes by itself opens the page in one new tab, and every tab starts again on the new version (${JSON.stringify({ tabs: extra().length, asked, took: tookF })})`);
    for (const t of extra()) await t.close();
    asked.length = 0;
    // The board not all saved: the page still opens, and “Update 21Board now?” asks first.
    deploy('wn', { version: 'TEST-4', change: marked('w4') });
    await updateCheck(n);
    await ready(n);
    await n.evaluate(() => { window.__same = 1; window.__failPut = 'unnamed'; window.__board21.setRect('dice:1', { x: 140, y: 90, w: 320, h: 260 }); });
    await n.waitForSelector('.save-note.left:visible');
    await msg(n).locator('a').click({ timeout: 5000 }).catch(() => {});
    const asks = await n.waitForSelector('#modal.open h3', { timeout: 8000 }).then(h => h.textContent(), () => 'no question');
    await eventually(async () => extra().length > 0, 3000);
    opener = await openerOf(extra()[0]);
    ok(extra().length === 1 && asked[0] === WHATS_NEW && opener === 'none' && asks === 'Update 21Board now?' && await n.evaluate(() => window.__same === 1),
      `the board not all saved: What’s new? still opens the page, and “Update 21Board now?” asks first (${JSON.stringify({ tabs: extra().length, asked, asks })})`);
    await n.locator('#modal.open .btn', { hasText: 'Later' }).click().catch(() => {});
    await n.evaluate(() => { window.__failPut = null; });
    if (werrors.length) ok(false, 'no page errors: ' + werrors.join(' | '));
    await wctx.close();
  }],
  ['Updating: never part old and part new', async (browser) => {
    const errors = [];
    const watch = p => { p.on('pageerror', e => errors.push(e.message)); return p; };
    const controlled = p => p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
    const offered = p => p.waitForFunction(() => !!window.__board21 && !!window.__board21.state.sw.updateReady, null, { timeout: 20000 });
    const idle = p => eventually(() => p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => !!r && !r.installing)), 20000);   // no download going on
    // Has the device look for a new release and waits until its download has asked for that file and ended.
    const tried = async (p, site, file) => {
      site.asked.length = 0;
      await updateCheck(p);
      // (On a busy computer, a check made while the download before it is still ending can bring no new one: once more
      // every 3 s, as the device would at its next look.)
      let again = Date.now() + 3000;
      for (const t0 = Date.now(); !site.asked.includes(file) && Date.now() - t0 < 10000;) { await p.waitForTimeout(50); if (Date.now() > again) { await updateCheck(p); again = Date.now() + 3000; } }
      await idle(p); await p.waitForTimeout(300);
      return site.asked.includes(file);
    };
    const withDice = async p => { await p.evaluate(() => window.__board21.openWidget('dice')); await p.waitForFunction(() => { const w = window.__board21.state.wins.get('dice:1'); return w && w.connected; }); };
    const on = async (p, v, ms = 15000) => { const want = `${v} ${v} ${v} ${v}`; let now; for (const t0 = Date.now(); Date.now() - t0 < ms; await p.waitForTimeout(100)) { now = await parts(p).catch(() => 'starting'); if (now === want) { await boardUp(p); return true; } } console.log('    ' + now); return false; };
    const label = p => p.evaluate(() => `${window.__board21.version} (${window.__board21.build})`);

    // ---- kiosk address: reloads stay on the old release; the next launch is the new one
    {
      deploy('kiosk', { version: 'TEST-1', change: marked('v1') });
      const url = BASE + '__site/kiosk/?kiosk=yes';
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      let page = watch(await ctx.newPage());
      await page.goto(url); await controlled(page); await withDice(page);
      // (A reload of the only tab installs a waiting release as it starts: suite "Updating: at launch, after an hour
      // away, and after 3 days". So a second kiosk tab is open while the reloads are made, which keeps them on the
      // release they have. Once it has closed, a reload starts the kiosk on the new release.)
      const other = watch(await ctx.newPage());
      await other.goto(url); await boardUp(other);
      deploy('kiosk', { version: 'TEST-2', change: marked('v2') });
      const seen = [];
      for (let i = 0; i < 3; i++) {
        await page.reload(); await boardUp(page);
        if (i) await offered(page).catch(() => {});   // (by the second reload the new release has been saved)
        await page.waitForFunction(() => { const w = window.__board21.state.wins.get('dice:1'); return w && w.connected; });
        seen.push(await parts(page));
      }
      ok(seen.join() === 'v1 v1 v1 v1,v1 v1 v1 v1,v1 v1 v1 v1' && await page.evaluate(() => !!window.__board21.state.sw.updateReady),
        'at the kiosk address (?kiosk=yes), reloading after a release keeps the page, board.js, widgets and SDK all on the old release, with Update on offer: ' + seen.join(', '));
      await other.close();
      await page.reload();
      ok(await on(page, 'v2') && await page.evaluate(() => document.body.classList.contains('kiosk')) && await label(page) === `TEST-2 (${SITES.kiosk.build})`,
        `with the other tab closed, a reload starts the kiosk wholly on the new release without anyone tapping Update (${await parts(page).catch(() => 'starting')})`);
      await page.close();
      page = watch(await ctx.newPage());
      await page.goto(url);
      ok(await on(page, 'v2') && await page.evaluate(() => document.body.classList.contains('kiosk')) && await label(page) === `TEST-2 (${SITES.kiosk.build})`,
        `the next time the kiosk starts, it is on the new release (${await parts(page).catch(() => 'starting')})`);
      await ctx.addInitScript(UPDATE_WAITS, { old: 0 });   // (from here, tabs open 3 days or more: Update is on the message, as before)

      // ---- files changed on the server with no new stamp (tools/release.js wasn't run)
      const before = SITES.kiosk.build;
      const site = deploy('kiosk', { change: marked('v3'), stamp: false });
      await page.reload(); await boardUp(page); await page.reload(); await boardUp(page);
      await page.waitForFunction(() => { const w = window.__board21.state.wins.get('dice:1'); return w && w.connected; });
      const looked = await tried(page, site, 'sw.js');
      ok(looked && await parts(page) === 'v2 v2 v2 v2' && await label(page) === `TEST-2 (${before})` && !(await page.evaluate(() => window.__board21.state.sw.updateReady)) && site.asked.every(f => f === 'sw.js' || f === 'widgets/registry.js'),
        'files changed on the server without a new stamp don’t reach a device in pieces: it stays wholly on the release it has (it asked the server only for: ' + Array.from(new Set(site.asked)).join(', ') + ')');
      const r = release.stamp(f => site.files[f] || fs.readFileSync(path.join(ROOT, f)));
      ok(r.out['sw.js'] !== String(site.files['sw.js']) && ['board.js', 'index.html', 'widgets/dice/index.html', 'sdk/board21.js'].every(f => r.changed.includes(f)),
        'and tools/release.js --check would have failed for that deploy, naming the changed files: ' + r.changed.filter(f => f !== './').join(', '));
      const fresh = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const f = watch(await fresh.newPage());
      await f.goto(BASE + '__site/kiosk/'); await boardUp(f); await withDice(f);
      await f.waitForFunction(() => window.__board21.state.sw.state === 'error', null, { timeout: 15000 }).catch(() => {});
      await f.click('.picker-btn.left'); await f.click('[data-ctl="settings"]');
      ok(await parts(f) === 'v3 v3 v3 v3' && await f.evaluate(async () => !navigator.serviceWorker.controller && (await caches.keys()).every(k => k.startsWith('21board-part-'))) && (await f.locator('#st-offline').innerText()).includes('Offline copy unavailable'),
        'a device new to that deploy runs it from the network, saves no offline copy of it, and says so in Settings');
      await fresh.close();

      // ---- a release that doesn't download whole (one of the files it changed; the rest come from the copy)
      const s4 = deploy('kiosk', { version: 'TEST-4', change: marked('v4') });
      s4.fault['widgets/dice/index.html'] = res => { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<html>Sign in to this network</html>'); return true; };
      const taken = async () => !await tried(page, s4, 'widgets/dice/index.html') ? 'never asked for' : await page.evaluate(() => window.__board21.state.sw.updateReady) ? 'offered' : 'not offered';
      const portal = await taken();
      s4.fault['widgets/dice/index.html'] = res => { res.destroy(); return true; };
      const dropped = await taken();
      await ctx.setOffline(true);
      await page.reload(); await boardUp(page);
      await page.evaluate(() => window.__board21.openWidget('notes'));
      await page.waitForFunction(() => { const w = window.__board21.state.wins.get('notes:1'); return w && w.connected; });
      const held = await parts(page), kept = await page.evaluate(() => caches.keys().then(k => k.filter(n => !n.startsWith('21board-part-'))));   // (not what waits for the next try)
      ok(portal === 'not offered' && dropped === 'not offered' && held === 'v2 v2 v2 v2' && kept.length === 1,
        `a release with one file that doesn’t arrive right (a sign-in page in its place, then a dropped connection) is not taken: no prompt, and offline the device still runs the whole old release (sign-in page: ${portal}; dropped: ${dropped}; ${held}; ${kept.join(', ')})`);
      await ctx.setOffline(false);
      delete s4.fault['widgets/dice/index.html'];
      await updateCheck(page); await offered(page);
      await page.locator('.toast button', { hasText: 'Update' }).click();
      ok(await on(page, 'v4') && await label(page) === `TEST-4 (${s4.build})`, 'once every file arrives, the release is offered and Update moves the device to it whole');

      // ---- a release with one more file, while the server still hands out the widget list from before
      const listBefore = fs.readFileSync(path.join(ROOT, 'widgets', 'registry.js'));
      const s5 = deploy('kiosk', { version: 'TEST-5', change: Object.assign(marked('v5'), { 'widgets/registry.js': t => t.replace("files: ['widgets/sdk-playground/index.html']", "files: ['widgets/sdk-playground/index.html', 'widgets/_template/index.html']") }) });
      let stale = true;
      s5.fault['widgets/registry.js'] = res => { if (!stale) return; stale = false; res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(listBefore); return true; };
      ok(String(s5.files['widgets/registry.js']).includes('_template') && await tried(page, s5, 'widgets/registry.js') && !stale && !(await page.evaluate(() => window.__board21.state.sw.updateReady)),
        'a release isn’t taken either while its list of files arrives out of date (it would have been saved with a file missing)');
      await updateCheck(page); await offered(page);
      await page.locator('.toast button', { hasText: 'Update' }).click();
      ok(await on(page, 'v5') && await page.evaluate(() => caches.match('widgets/_template/index.html').then(r => !!r)), 'and is taken, with every file, once the list is the right one');

      // ---- VERSION not changed, but the files were stamped again
      const build5 = s5.build;
      const s6 = deploy('kiosk', { version: 'TEST-5', change: marked('v6') });
      await updateCheck(page); await offered(page);
      await page.locator('.toast button', { hasText: 'Update' }).click();
      ok(await on(page, 'v6') && s6.build !== build5 && await label(page) === `TEST-5 (${s6.build})`, 'a release stamped without a new VERSION still arrives whole, and Settings tells it apart by its build');
      await ctx.close();
    }

    // ---- a first visit while a release is being put on the server
    {
      const s1 = deploy('race', { version: 'TEST-1', change: marked('v1') });
      let go; const hold = new Promise(res => { go = res; });
      s1.fault['sw.js'] = () => hold;
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = watch(await ctx.newPage());
      await page.goto(BASE + '__site/race/'); await boardUp(page); await withDice(page);
      deploy('race', { version: 'TEST-2', change: marked('v2') });
      delete SITES.race.fault['sw.js']; go();
      await offered(page);
      ok(await page.evaluate(async () => !navigator.serviceWorker.controller && (await caches.keys()).length === 1) && (await parts(page)).startsWith('v1 v1') && await page.locator('.toast', { hasText: 'A new version' }).count() === 1,
        'a tab that opened just before a release isn’t handed to the offline copy of the new one: it stays as it is and offers Update');
      await page.locator('.toast button', { hasText: 'Update' }).click();
      ok(await on(page, 'v2') && await page.evaluate(() => !!navigator.serviceWorker.controller), 'Update restarts it on the new release, from its offline copy');
      await ctx.close();
    }

    // ---- a still newer release finishes downloading just as the one before it takes over
    {
      const copies = p => p.evaluate(async () => { const out = []; for (const k of await caches.keys()) out.push(k.replace('21board-', '') + ':' + (await (await caches.open(k)).keys()).length); return out.join(' '); });
      const offline = p => p.locator('#st-offline').innerText();
      const start = async p => { await p.reload().catch(() => {}); await boardUp(p).catch(() => {}); };   // (it may not start: that is what is checked)
      const now = p => parts(p).catch(() => 'not started');
      deploy('three', { version: 'TEST-1', change: marked('v1') });
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await ctx.addInitScript(UPDATE_WAITS, { old: 0 });   // (tabs open 3 days or more: Update and Later are on the message, as before)
      const page = watch(await ctx.newPage());
      await page.goto(BASE + '__site/three/'); await controlled(page); await withDice(page);
      const s2 = deploy('three', { version: 'TEST-2', change: marked('v2') });
      const n = (String(s2.files['sw.js']).match(/^  '[^']+': '[0-9a-f]{16}',?$/gm) || []).length;   // the files of a copy
      await updateCheck(page); await offered(page);
      await page.locator('.toast button', { hasText: 'Later' }).click();
      // Release 3 is published; its last file is slow to arrive. Update is tapped (release 2 takes over), and
      // the file arrives a moment later, before release 2 has tidied up (Chromium does that about a second on).
      const s3 = deploy('three', { version: 'TEST-3', change: marked('v3') });
      let go; const hold = new Promise(res => { go = res; });
      s3.fault['widgets/dice/index.html'] = () => hold;
      s3.asked.length = 0;
      await updateCheck(page);
      for (const t0 = Date.now(); !s3.asked.includes('widgets/dice/index.html') && Date.now() - t0 < 10000;) await page.waitForTimeout(50);
      await page.click('.picker-btn.left'); await page.click('[data-ctl="settings"]');
      // (As if this tab had tried release 3 as it started already: it starts on release 2 now, with release 3
      // finishing its download, rather than taking release 3 at once. See launchUpdate.)
      await page.evaluate(b => sessionStorage.setItem('21board-launch', b), s3.build);
      await page.locator('#settings [data-act="update"]').click();
      await page.waitForTimeout(150);
      delete s3.fault['widgets/dice/index.html']; go();
      const on2 = await on(page, 'v2');
      await eventually(() => page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => !!r && !!r.waiting && !r.installing && r.active.state === 'activated')), 15000);   // (tidied up by then)
      const kept = await copies(page);
      ok(on2 && n > 20 && kept === `TEST-2-${s2.build}:${n} TEST-3-${s3.build}:${n}`,
        'a release that takes over removes the copies saved before its own, and never the copy of a still newer release that finished downloading meanwhile: ' + kept);
      await offered(page);
      await page.locator('.toast button', { hasText: 'Update' }).click();
      const on3 = await on(page, 'v3');
      await ctx.setOffline(true);
      await start(page);
      await page.waitForFunction(() => { const w = window.__board21.state.wins.get('dice:1'); return w && w.connected; }, null, { timeout: 8000 }).catch(() => {});
      ok(on3 && await now(page) === 'v3 v3 v3 v3' && await copies(page) === `TEST-3-${s3.build}:${n}`, 'that release then takes over whole, and starts with no connection: ' + await copies(page));
      await ctx.setOffline(false);

      // ---- a release whose saved copy has gone missing (release 2026.11.10-30 could delete it as above)
      await page.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); });
      let drop; const held = new Promise(res => { drop = res; });
      s3.fault['widgets/notes/index.html'] = async res => { await held; res.destroy(); return true; };
      s3.asked.length = 0;
      await start(page);
      for (const t0 = Date.now(); !s3.asked.includes('widgets/notes/index.html') && Date.now() - t0 < 10000;) await page.waitForTimeout(50);
      await page.click('.picker-btn.left'); await page.click('[data-ctl="settings"]');
      const during = await offline(page);
      drop();
      await page.waitForFunction(() => window.__board21.state.sw.state === 'error', null, { timeout: 10000 }).catch(() => {});
      const failed = await offline(page);
      ok(during.includes('Saving an offline copy') && failed.includes('Offline copy unavailable') && await now(page) === 'v3 v3 v3 v3',
        `a release whose saved copy has gone missing doesn’t say “Ready to work offline”: it runs from the network and saves its copy again (“${during}”), and says so if that fails (“${failed}”)`);
      delete s3.fault['widgets/notes/index.html'];
      await start(page);
      await page.waitForFunction(() => window.__board21.state.sw.state === 'ready', null, { timeout: 15000 }).catch(() => {});
      await openSettings(page, ['advanced']);
      const saved = await copies(page), says = await offline(page);
      // A widget under test in Developer mode (uploaded as a file) is not part of the copy: its file is kept on this device.
      await page.click('#settings [data-act="devmode"]');
      await page.setInputFiles('#widget-input', path.join(ROOT, 'widgets', '_template', 'index.html'));
      const both = () => window.__board21.state.wins.size === 2 && Array.from(window.__board21.state.wins.values()).every(w => w.connected);
      await page.waitForFunction(both, null, { timeout: 8000 }).catch(() => {});   // (uploading it opens it)
      await page.keyboard.press('Escape');
      const online = await page.evaluate(both);
      await ctx.setOffline(true);
      await start(page);
      await page.waitForFunction(() => { const w = window.__board21.state.wins.get('dice:1'); return w && w.connected; }, null, { timeout: 8000 }).catch(() => {});
      ok(saved === `TEST-3-${s3.build}:${n}` && says.includes('Ready to work offline') && await now(page) === 'v3 v3 v3 v3',
        'the next time it starts with a connection, the copy is saved again, and 21Board works offline as before: ' + saved);
      const tested = await page.waitForFunction(() => { const w = window.__board21.state.wins.get('dev-my-widget:1'); return w && w.connected && !w.left; }, null, { timeout: 8000 }).then(() => true, () => false);
      ok(online && tested, 'offline, a widget under test (Developer mode, uploaded as a file) opens and connects: its file is kept on this device, and the SDK put into it comes from the copy');
      // A page of the site that isn't in the copy, shown in a frame (as when a widget's window goes to one).
      const unlisted = await page.evaluate(() => new Promise(res => { const f = document.createElement('iframe'); f.onload = () => { try { res(f.contentDocument.body.innerText.replace(/\n/g, ' / ')); } catch (e) { res(String(e)); } }; f.src = 'widgets/not-in-the-copy/index.html'; document.body.appendChild(f); setTimeout(() => res('(not loaded)'), 8000); }));
      ok(unlisted === 'This widget needs a connection / Only built-in widgets are kept for offline use.',
        'offline, a page of the site that isn’t in the copy says in its window that it needs a connection, not that connecting once will save it: ' + unlisted);
      const faces = await page.evaluate(() => new Promise(res => { const f = document.createElement('iframe'); f.onload = async () => { try { await f.contentDocument.fonts.ready; res(Array.from(f.contentDocument.fonts).filter(x => x.family.replace(/"/g, '') === 'Inter').map(x => x.status).join()); } catch (e) { res(String(e)); } }; f.src = 'widgets/not-in-the-copy/again.html'; document.body.append(f); }));
      ok(/loaded/.test(faces), `and says it in Inter, from the copy (${faces || 'no Inter face'})`);
      await ctx.close();
    }

    // ---- a copy that doesn't answer: the browser can stop one at any time, as when the device sleeps
    {
      // Asked to, this release's copy leaves the next question without an answer. It answers the one after that its files
      // aren't all there, and never says how saving them again went.
      const quiet = t => t.replace("self.addEventListener('message', event => {\n", m => `let quiet = 0;\n${m}  const ask = event.data || {};\n  if (ask.type === 'TEST_QUIET') quiet = 2;\n` +
        "  if (quiet && ask.type === 'GET_VERSION') { if (--quiet === 0) event.ports[0].postMessage({ version: VERSION, build: BUILD, copy: false }); return; }\n");
      deploy('quiet', { version: 'TEST-1', change: Object.assign(marked('v1'), { 'sw.js': quiet }) });
      ok(String(SITES.quiet.files['sw.js']).includes('TEST_QUIET'), '(a release whose copy can be told not to answer)');
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await ctx.addInitScript(UPDATE_WAITS, { tick: 1000 });
      const page = watch(await ctx.newPage());
      await page.goto(BASE + '__site/quiet/'); await controlled(page);
      await page.evaluate(() => navigator.serviceWorker.controller.postMessage({ type: 'TEST_QUIET' }));
      await page.reload(); await boardUp(page);
      const said = await page.waitForFunction(() => { const s = window.__board21.state.sw; return s.state === 'ready' && { version: s.version }; }, null, { timeout: 20000 }).then(h => h.jsonValue(), () => null);
      ok(!!said && said.version === 'TEST-1', `Settings doesn’t say “Ready to work offline” before the copy has said so, and the copy is asked until it does (${JSON.stringify(said)})`);
      await ctx.close();
    }

    // ---- the offline copy saved by the release before builds (it replaced its files one at a time)
    {
      // (Without the icons that release had and the site no longer does: icon.svg, icon-maskable-512.png and
      // apple-touch-icon.png, removed in 2026.11.16-7. Its worker saves its copy only if every file arrives. And with
      // board-words.js and board-merge.js, as a worker lists every file of its own release: this one's page loads them.)
      const oldSw = fs.readFileSync(path.join(TESTS_DIR, 'fixtures', 'sw-2026.11.10-30.js'), 'utf8').replace("'2026.11.10-30'", "'OLD-1'")
        .replace(/\n  'icons\/(icon\.svg|icon-maskable-512\.png|apple-touch-icon\.png)',?/g, '').replace("\n  'board.js',\n", "\n  'board.js',\n  'board-words.js',\n  'board-merge.js',\n");
      ok(oldSw.includes("'OLD-1'") && oldSw.includes('refresh in the background') && !/icon\.svg|maskable|apple-touch/.test(oldSw) && oldSw.includes("'board-words.js',\n  'board-merge.js'"),
        '(the fixture is the service worker of release 2026.11.10-30)');
      // (That release had no district apps: its worker would try to save their pages, on another site, with its own
      // files, and never install. A device that has it keeps the list it installed with.)
      const noApps = t => t.replace(/\n  \/\/ The district's own apps[\s\S]*?(?=\n  \{\n    id: 'sdk-playground')/, '');
      ok(!/external: true/.test(noApps(fs.readFileSync(path.join(ROOT, 'widgets', 'registry.js'), 'utf8'))), '(and its list of widgets is from before the district apps)');
      deploy('old', { version: 'TEST-1', change: Object.assign(marked('v1'), { 'widgets/registry.js': noApps }), sw: oldSw });
      const url = BASE + '__site/old/?kiosk=yes';
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      // Each time the board comes up in this tab, which release its page and its script are from.
      await ctx.addInitScript(() => {
        if (window.top !== window) return;
        const t = setInterval(() => {
          if (!window.__board21 || !window.__board21.store.loaded || document.getElementById('startup')) return;
          clearInterval(t);
          const ups = JSON.parse(sessionStorage.getItem('test-ups') || '[]');
          ups.push(`${document.body.dataset.rel}+${window.__rel}`);
          sessionStorage.setItem('test-ups', JSON.stringify(ups));
        }, 20);
      });
      const page = watch(await ctx.newPage());
      await page.goto(url); await controlled(page); await withDice(page);
      ok(await page.evaluate(() => caches.keys().then(k => k.join())) === '21board-OLD-1' && await eventually(() => page.evaluate(() => window.__board21.state.sw.state === 'ready')), '(a device with that release’s offline copy, ready to work offline)');
      deploy('old', { version: 'TEST-2', change: marked('v2') });
      await page.reload(); await boardUp(page); await offered(page);
      // By now the old copy has fetched the new board.js for next time, but at this address not the new page.
      await page.reload();
      const whole = await on(page, 'v2');
      const ups = await page.evaluate(() => JSON.parse(sessionStorage.getItem('test-ups') || '[]'));
      ok(whole && ups.every(u => u === 'v1+v1' || u === 'v2+v2') && await page.evaluate(() => caches.keys().then(k => k.join())) === `21board-TEST-2-${SITES.old.build}`,
        'updating from the release before builds, at the kiosk address: the board never comes up on an old page with new code; it takes the complete new release and starts again (came up on: ' + ups.join(', ') + ')');
      ok(await page.locator('.win[data-ikey="dice:1"]').count() === 1 && await page.locator('#startup').count() === 0 && await page.evaluate(() => document.body.classList.contains('kiosk')), 'and the board is there afterwards, still in kiosk mode');
      await ctx.close();
    }

    // ---- no offline copy at all (it is blocked here): the browser's own cache hands out an old page with new code
    {
      deploy('plain', { version: 'TEST-1', change: marked('v1') });
      const url = BASE + '__site/plain/';
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
      const page = watch(await ctx.newPage());
      const html = String(SITES.plain.files['index.html']);
      let loads = 0, stale = 1;
      page.on('framenavigated', fr => { if (fr === page.mainFrame()) loads++; });
      await page.route(url, r => stale-- > 0 ? r.fulfill({ contentType: 'text/html', body: html.replace(/data-build="[^"]*"/, 'data-build="00000000"') }) : r.continue());
      await page.goto(url); await boardUp(page);
      ok(loads === 2 && await page.evaluate(() => document.documentElement.dataset.build === window.__board21.build), 'a page from another build than board.js isn’t started on: both are fetched afresh and 21Board starts again, once');
      loads = 0; stale = Infinity;
      await page.evaluate(() => sessionStorage.clear());
      await page.goto(url); await boardUp(page);
      await page.evaluate(() => window.__board21.openWidget('notes'));
      ok(loads === 2 && await page.evaluate(() => document.documentElement.dataset.build === '00000000') && await page.locator('.win').count() === 1, 'if they still differ after that, it doesn’t go round in circles: the board starts with what there is');
      await ctx.close();
    }

    // ---- the board's words (board-words.js) from another build, missing, or not loaded by an old page
    {
      deploy('words', { version: 'TEST-1', change: marked('v1') });
      const url = BASE + '__site/words/', wordsUrl = url + 'board-words.js';
      const words = String(SITES.words.files['board-words.js']), html = String(SITES.words.files['index.html']);
      const tab = async () => {
        const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
        const page = watch(await ctx.newPage());
        const t = { ctx, page, loads: 0 };
        page.on('framenavigated', fr => { if (fr === page.mainFrame()) t.loads++; });
        return t;
      };
      const same = p => p.evaluate(() => !!self.BOARD21_WORDS && self.BOARD21_WORDS_BUILD === window.__board21.build && document.documentElement.dataset.build === window.__board21.build);
      ok(words.includes(`self.BOARD21_WORDS_BUILD = '${SITES.words.build}';`), '(the release’s board-words.js carries its build)');
      // Words from another build: one fresh start, then the board with its words.
      {
        const seen = await tab(), { ctx, page } = seen;
        let stale = 1;
        await page.route(wordsUrl, r => stale-- > 0 ? r.fulfill({ contentType: 'text/javascript', body: words.replace(/BOARD21_WORDS_BUILD = '[^']*'/, "BOARD21_WORDS_BUILD = '00000000'") }) : r.continue());
        await page.goto(url); await boardUp(page);
        ok(seen.loads === 2 && await same(page) && await parts(page) === 'v1 v1', 'board-words.js from another build than board.js isn’t started on: all three are fetched afresh and 21Board starts again, once, with its words');
        await ctx.close();
      }
      // Words from another build even after that, with none of this build's rows, as from a cache on the way that keeps
      // the old file: once more from the build's own address, and the board shows its words, never a row's key.
      {
        const seen = await tab(), { ctx, page } = seen;
        const old = words.replace(/BOARD21_WORDS_BUILD = '[^']*'/, "BOARD21_WORDS_BUILD = '00000000'").replace(/\n  board: \{[\s\S]*?\n  \},\n/, '\n  board: {},\n');
        await page.route(u => u.href === wordsUrl, r => r.fulfill({ contentType: 'text/javascript', body: old }));
        await page.goto(url); await boardUp(page);
        const label = await page.locator('.picker-btn.left').getAttribute('aria-label'), missed = await page.evaluate(() => window.__board21.wordsReport());
        ok(old.includes('board: {},') && seen.loads === 2 && await same(page) && label === 'Widget Picker' && !missed.length,
          `if they still differ after that, it fetches the words once more from an address only this build asks for, and starts with them (${label}; ${missed.length} rows missing)`);
        await ctx.close();
      }
      // No words at all: one fresh start, then the Try again card.
      {
        const seen = await tab(), { ctx, page } = seen;
        await page.route(wordsUrl, r => r.fulfill({ status: 404, contentType: 'text/plain', body: 'Not found' }));
        await page.goto(url);
        await page.waitForSelector('#startup [data-go="retry"]', { timeout: 20000 }).catch(() => {});
        const card = await page.locator('#startup').innerText().catch(() => '');
        ok(seen.loads === 2 && (await page.locator('#startup h3').innerText().catch(() => '')) === '21Board couldn’t start' && await page.locator('#startup [data-go="retry"]').count() === 1 && card.includes('board-words.js didn’t load'),
          `if board-words.js doesn’t load, 21Board starts again once, then says it couldn’t start, with Try again (${card.replace(/\s+/g, ' ').slice(0, 160)})`);
        await ctx.close();
      }
      // A page from before board-words.js (no script tag for it): board.js loads the words itself.
      {
        const seen = await tab(), { ctx, page } = seen;
        const old = html.replace(/\n?<script src="board-words\.js"><\/script>/, '');
        await page.route(url, r => r.fulfill({ contentType: 'text/html', body: old }));
        await page.goto(url); await boardUp(page);
        ok(html !== old && !old.includes('board-words.js') && seen.loads === 1 && await same(page), 'a page with no script tag for board-words.js still starts once, with the words board.js loads itself');
        await ctx.close();
      }
    }
    // ---- Board Sync's merge (board-merge.js), the same, except that 21Board never starts with another build's.
    {
      deploy('merge', { version: 'TEST-1', change: marked('v1') });
      const url = BASE + '__site/merge/', mergeUrl = url + 'board-merge.js', code = String(SITES.merge.files['board-merge.js']), html = String(SITES.merge.files['index.html']);
      const stale = code.replace(/BOARD21_MERGE_BUILD = '[^']*'/, "BOARD21_MERGE_BUILD = '00000000'"), js = body => r => r.fulfill({ contentType: 'text/javascript', body });
      const open = async (route, wait = boardUp) => {
        const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' }), page = watch(await ctx.newPage()), seen = { ctx, page, loads: 0 };
        page.on('framenavigated', fr => { if (fr === page.mainFrame()) seen.loads++; });
        await route(page); await page.goto(url); await wait(page);
        return seen;
      };
      const same = p => p.evaluate(() => self.BOARD21_MERGE_BUILD === window.__board21.build && window.__board21.merge.LANGS.join() === 'en,es,ru,uk');
      ok(code.includes(`self.BOARD21_MERGE_BUILD = '${SITES.merge.build}';`) && stale !== code, '(the release’s board-merge.js carries its build)');
      let n = 1;
      const once = await open(p => p.route(mergeUrl, r => (n-- > 0 ? js(stale)(r) : r.continue())));
      ok(once.loads === 2 && await same(once.page), `board-merge.js from another build isn’t started on: 21Board starts again, once, with its own (${once.loads})`); await once.ctx.close();
      const kept = await open(p => p.route(u => u.href === mergeUrl, js(stale)));
      ok(kept.loads === 2 && await same(kept.page), 'if a cache keeps the old one, it comes from an address only this build asks for'); await kept.ctx.close();
      const failed = p => p.waitForSelector('#startup [data-go="retry"]', { timeout: 20000 }).catch(() => {}), card = p => p.locator('#startup').innerText().catch(() => '');
      for (const [what, route] of [['still another build’s there', p => p.route(u => u.pathname.endsWith('/board-merge.js'), js(stale))], ['missing', p => p.route(u => u.pathname.endsWith('/board-merge.js'), r => r.fulfill({ status: 404, contentType: 'text/plain', body: 'Not found' }))]]) {
        const s = await open(route, failed), says = await card(s.page);
        ok(says.includes('21Board couldn’t start') && says.includes('board-merge.js didn’t load'), `${what}: it says it couldn’t start, and never runs without its own (${says.replace(/\s+/g, ' ').slice(0, 120)})`); await s.ctx.close();
      }
      const old = html.replace(/\n?\s*<script src="board-merge\.js"><\/script>/, '');
      const bare = await open(p => p.route(url, r => r.fulfill({ contentType: 'text/html', body: old })));
      ok(html !== old && !old.includes('board-merge.js') && bare.loads === 1 && await same(bare.page), 'a page with no script tag for it still starts once, with the merge board.js loads itself'); await bare.ctx.close();
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  // An update downloads only the files that changed (sw.js, saveCopy). The rest come from the copy on the device, each
  // checked against its fingerprint first, as a download is.
  ['Updating: only the files that changed download', async (browser) => {
    const errors = [];
    const watch = p => { p.on('pageerror', e => errors.push(e.message)); return p; };
    const controlled = p => p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
    const offered = p => p.waitForFunction(() => !!window.__board21 && !!window.__board21.state.sw.updateReady, null, { timeout: 20000 });
    const connected = (p, key) => p.waitForFunction(k => { const w = window.__board21.state.wins.get(k); return w && w.connected; }, key, { timeout: 15000 }).then(() => true, () => false);
    const reached = async (p, want) => { let now; for (const t0 = Date.now(); Date.now() - t0 < 15000; await p.waitForTimeout(100)) { now = await parts(p).catch(() => 'starting'); if (now === want) { await boardUp(p); return true; } } console.log('    ' + now); return false; };
    // The files of a release's copy, as the server is asked for them ("./" and a folder are its index.html), with
    // the fingerprints tools/release.js wrote into its sw.js.
    const served = f => f === './' ? 'index.html' : f.endsWith('/') ? f + 'index.html' : f;
    const prints = site => new Map((String(site.files['sw.js']).match(/^  '[^']+': '[0-9a-f]{16}',?$/gm) || []).map(l => /'([^']+)': '([0-9a-f]{16})'/.exec(l).slice(1)).map(([f, h]) => [served(f), h]));
    const differ = (a, b) => [...b.keys()].filter(f => a.get(f) !== b.get(f)).sort().join(', ');
    // Has the device look for the new release, and lists the files of its copy that it asked the server for. (The
    // browser asks for sw.js and widgets/registry.js at every check, to see whether there is a new release.)
    const fetched = async (p, site) => {
      site.asked.length = 0;
      await updateCheck(p); await offered(p);
      const files = prints(site);
      return Array.from(new Set(site.asked)).filter(f => files.has(f) && f !== 'widgets/registry.js').sort().join(', ');
    };
    const copies = p => p.evaluate(async () => { const out = []; for (const k of await caches.keys()) out.push((await (await caches.open(k)).keys()).length); return out.join(' '); });
    const dice = v => ({ 'widgets/dice/index.html': marked(v)['widgets/dice/index.html'] });

    const s1 = deploy('lean', { version: 'TEST-1', change: marked('v1') });
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(UPDATE_WAITS, { old: 0 });   // (a tab open 3 days or more: Update is on the message, as before)
    const page = watch(await ctx.newPage());
    await page.goto(BASE + '__site/lean/'); await controlled(page); await boardUp(page);
    await page.evaluate(() => window.__board21.openWidget('dice')); await connected(page, 'dice:1');
    const one = prints(s1), n = (String(s1.files['sw.js']).match(/^  '[^']+': '[0-9a-f]{16}',?$/gm) || []).length;

    // ---- a release that changes one widget: only that file and the stamped ones come down
    const s2 = deploy('lean', { version: 'TEST-2', change: Object.assign(marked('v1'), dice('v2')) });
    const two = prints(s2), want2 = differ(one, two), got2 = await fetched(page, s2);
    ok(n > 50 && want2.includes('widgets/dice/index.html') && !want2.includes('widgets/notes/index.html') && got2 === want2,
      `an update downloads only the files that changed (${got2.split(', ').length} of ${n}: ${got2})`);
    await page.locator('.toast button', { hasText: 'Update' }).click();
    ok(await reached(page, 'v1 v1 v2 v1') && await copies(page) === String(n), `Update moves the device to it whole, with every file in its copy (${await copies(page)})`);

    // ---- a file in the copy that doesn't match its fingerprint is downloaded, never copied
    await page.evaluate(async () => {
      const k = (await caches.keys()).find(name => name.startsWith('21board-'));
      await (await caches.open(k)).put('widgets/notes/index.html', new Response('<p>damaged</p>', { headers: { 'Content-Type': 'text/html' } }));
    });
    const s3 = deploy('lean', { version: 'TEST-3', change: Object.assign(marked('v1'), dice('v3')) });
    const got3 = await fetched(page, s3), want3 = differ(two, prints(s3)) + ', widgets/notes/index.html';
    ok(got3 === want3.split(', ').sort().join(', '), `a file in the copy that isn’t the one released (damaged) is downloaded again (${got3})`);
    await page.locator('.toast button', { hasText: 'Update' }).click();
    const on3 = await reached(page, 'v1 v1 v3 v1');
    const notes = await page.evaluate(() => caches.match('widgets/notes/index.html').then(r => r.text()));
    await ctx.setOffline(true);
    await page.reload(); await boardUp(page);
    await page.evaluate(() => window.__board21.openWidget('notes'));
    ok(on3 && notes === fs.readFileSync(path.join(ROOT, 'widgets', 'notes', 'index.html'), 'utf8') && await connected(page, 'notes:1') && await connected(page, 'dice:1') && await copies(page) === String(n),
      'and offline the new release runs whole, the files it copied included');
    await ctx.setOffline(false);

    // ---- a download that stops halfway: its files wait in a copy of their own, and the next try asks only for the rest
    // The files that wait: { the copy's name: { file: its fingerprint } }.
    const waiting = p => p.evaluate(async () => {
      const out = {};
      for (const k of (await caches.keys()).filter(n => n.startsWith('21board-part-'))) {
        const c = await caches.open(k), one = out[k] = {};
        for (const req of await c.keys()) one[req.url.slice(new URL('./', location.href).href.length) || './'] =
          Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await (await c.match(req)).arrayBuffer())), b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
      }
      return out;
    });
    const listed = site => Object.fromEntries((String(site.files['sw.js']).match(/^  '[^']+': '[0-9a-f]{16}',?$/gm) || []).map(l => /'([^']+)': '([0-9a-f]{16})'/.exec(l).slice(1)));
    // Tries a release whose Chance widget arrives last, as a Wi-Fi sign-in page. The files that wait then, by name.
    const stopped = async (site, was) => {
      const a = listed(was), b = listed(site), due = Object.keys(b).filter(f => a[f] !== b[f] && f !== 'widgets/dice/index.html').sort();
      const there = async () => Object.keys((await waiting(page))[`21board-part-${site.build}`] || {}).sort().join() === due.join();
      let came = false, over = false;
      site.fault['widgets/dice/index.html'] = async res => { came = await eventually(there, 10000); res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<html>Sign in to this network</html>'); return true; };
      site.asked.length = 0;
      await updateCheck(page);
      for (const t0 = Date.now(); !site.asked.includes('widgets/dice/index.html') && Date.now() - t0 < 10000;) await page.waitForTimeout(50);
      over = await eventually(() => page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => !r.installing)), 20000);
      const left = await waiting(page), one = left[`21board-part-${site.build}`] || {};
      return { due, ok: came && over && Object.keys(left).length === 1 && Object.keys(one).sort().join() === due.join() && due.every(f => one[f] === b[f]) && !await page.evaluate(() => window.__board21.state.sw.updateReady), names: Object.keys(left).join() };
    };
    const s4 = deploy('lean', { version: 'TEST-4', change: marked('v4') }), half4 = await stopped(s4, s3);
    await ctx.setOffline(true);
    await page.reload(); await boardUp(page); await connected(page, 'dice:1');
    const now4 = await parts(page);
    ok(half4.ok && half4.due.length > 4 && now4 === 'v1 v1 v3 v1', `a release that stops downloading halfway isn’t offered. The ${half4.due.length} files that came wait in ${half4.names}, and nothing the board opens comes from there (${now4})`);
    await ctx.setOffline(false);
    // The next release stops halfway too. It takes over the files it shares with the one before, and the rest go.
    const s5 = deploy('lean', { version: 'TEST-5', change: Object.assign(marked('v4'), dice('v5')) }), half5 = await stopped(s5, s3);
    ok(half5.ok && half5.due.includes('sdk/board21.js') && !s5.asked.includes('sdk/board21.js'),
      `the release after it, stopped halfway too, has only its own files waiting, the ones it shares with the release before among them (${half5.names})`);
    delete s5.fault['widgets/dice/index.html'];
    const got5 = await fetched(page, s5);
    ok(got5 === 'widgets/dice/index.html', `the next try asks only for what’s missing (${got5})`);
    await page.locator('.toast button', { hasText: 'Update' }).click();
    ok(await reached(page, 'v4 v4 v5 v4') && await copies(page) === String(n), `Update moves the device to it whole, and nothing is left waiting (${await copies(page)})`);
    await ctx.close();

    // ---- first visits: what Settings says of the offline copy once one try is over
    {
      const site = deploy('first', { version: 'TEST-1' }), at = BASE + '__site/first/';
      const size = Object.keys(listed(site)).reduce((a, f) => a + (site.files[f] || fs.readFileSync(path.join(ROOT, served(f)))).length, 0);
      const visit = async room => {
        const c = await browser.newContext({ viewport: { width: 1366, height: 768 } }), p = watch(await c.newPage()), cdp = await c.newCDPSession(p);
        if (room) await cdp.send('Storage.overrideQuotaForOrigin', { origin: new URL(BASE).origin, quotaSize: Math.round(size * room) });
        await p.goto(at); await boardUp(p);
        await p.waitForFunction(() => ['ready', 'error'].includes(window.__board21.state.sw.state), null, { timeout: 30000 }).catch(() => {});
        await openSettings(p, ['advanced']);
        const says = await p.locator('#st-offline').innerText();
        await c.close();
        return says;
      };
      // A file the server is too busy to give, and one cut off halfway, once each: asked for again in the same try.
      const once = (f, how) => { let done = false; site.fault[f] = res => { if (done) return; done = true; how(res); return true; }; };
      once('widgets/dice/index.html', res => { res.writeHead(503); res.end(); });
      once('widgets/notes/index.html', res => { res.writeHead(200, { 'Content-Type': 'text/html', 'Content-Length': 9999 }); res.write('<!DOCTYPE'); setTimeout(() => res.destroy(), 50); });
      const again = await visit();
      ok(again.includes('Ready to work offline'), `two files that each fail to arrive once don’t cost the offline copy (${again})`);
      // Little room on the device. A copy never takes twice its size on the way in.
      const said = [await visit(1.3), await visit(0.6)];
      ok(said[0].includes('Ready to work offline') && said[1].includes('Offline copy unavailable'), `with room for a copy and a third, the device saves it. With room for half, it says so and the board still opens (${said.join('; ')})`);
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  // "Updated to …" (board.js section 15, updatedNote): the first time a tab runs a release this device hasn't run before,
  // the board says so once. The device keeps the last release it ran in localStorage["21board-last-release"].
  ['Updated to: the first time a new version opens (a first run says nothing; a board from before this note, nothing recorded: said; another release recorded: said once, not after a reload or in another tab; a later release recorded; a tab that starts hidden; storage that throws, the board’s storage blocked; kiosk; never in the widget dev window or lab; never pushes out another message; a real update, by Update and with every tab closed; the docs)', async (browser) => {
    const errors = [];
    const KEY = '21board-last-release', OLD = JSON.stringify({ version: '2026.11.1-1', build: '0000aaaa' });   // (an earlier release, never this one)
    // Every toast a page shows from its start (window.__said), and on cue (sessionStorage 'test-fake') messages already
    // showing as the board starts: 'nv' (“A new version of 21Board is ready.”) or '3' (three messages).
    const HEAR = () => {
      window.__said = []; window.__saidAt = [];
      let fake = null;
      try { fake = window.top === window && sessionStorage.getItem('test-fake'); if (fake) sessionStorage.removeItem('test-fake'); } catch (e) { /* no storage */ }
      new MutationObserver(ms => {
        for (const m of ms) for (const n of m.addedNodes) if (n.classList && n.classList.contains('toast')) { window.__said.push((n.querySelector('span') || n).textContent); window.__saidAt.push(performance.now()); }
        const host = fake && document.getElementById('toasts');
        if (!host) return;
        for (const t of fake === 'nv' ? ['A new version of 21Board is ready.'] : ['One', 'Two', 'Three']) { const d = document.createElement('div'); d.className = 'toast fake'; d.innerHTML = `<span>${t}</span>`; host.appendChild(d); }
        fake = null;
      }).observe(document, { childList: true, subtree: true });
    };
    // A device that last ran another release (recorded once, before its first start: not again at a reload or in another tab).
    const SEED = old => { if (window.top !== window || localStorage.getItem('test-seeded')) return; localStorage.setItem('test-seeded', '1'); localStorage.setItem('21board-last-release', old); };
    const device = async (seed, opts = {}) => {
      const c = await browser.newContext(Object.assign({ viewport: { width: 1366, height: 768 } }, opts));
      await c.addInitScript(HEAR);
      if (seed) await c.addInitScript(SEED, seed);
      return c;
    };
    const open = async (c, url = BASE) => { const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(url); await boardUp(p); return p; };
    const said = p => p.evaluate(() => (window.__said || []).filter(t => /^Updated to/.test(t)));
    const kept = p => p.evaluate(k => localStorage.getItem(k), KEY);
    const keptAs = async (p, v) => { try { const r = JSON.parse(await kept(p)); return !!r && r.version === v.version && r.build === v.build; } catch (e) { return false; } };
    const settle = p => p.waitForTimeout(1500);   // (the note comes as the board comes up)
    const kids = (p, f) => p.frames().filter(x => x.parentFrame() === f);

    // ---- a first run on a new device: nothing is said, and the release is recorded
    let ctx = await device();
    let page = await open(ctx);
    const v = await page.evaluate(() => ({ version: window.__board21.version, build: window.__board21.build }));
    const NOTE = `Updated to ${v.version}.`;
    await settle(page);
    ok(!(await said(page)).length && await keptAs(page, v), `a first run on a new device says nothing, and records the release (${await kept(page)})`);
    // ---- a device that ran 21Board before this note (2026.11.18-16 or earlier): a board, nothing recorded. Said once.
    await page.evaluate(() => window.__board21.openWidget('notes'));
    await page.waitForFunction(() => { const w = window.__board21.state.wins.get('notes:1'); return w && w.connected; }, null, { timeout: 8000 });
    await page.evaluate(k => localStorage.removeItem(k), KEY);
    await page.reload(); await boardUp(page); await settle(page);
    ok((await said(page)).join(' | ') === NOTE && await keptAs(page, v), `a device with a board from before this note, nothing recorded, says “${NOTE}” (${(await said(page)).join(' | ') || 'nothing'}; ${await kept(page)})`);
    await page.reload(); await boardUp(page); await settle(page);
    ok(!(await said(page)).length, `once: a reload says nothing (${(await said(page)).join(' | ') || 'nothing'})`);
    await ctx.close();

    // ---- a device that last ran another release: said once as the board opens; a reload and another tab say nothing
    ctx = await device(OLD);
    page = await open(ctx);
    await settle(page);
    const look = await page.locator('#toasts .toast', { hasText: 'Updated to' }).evaluateAll(ts => ts.map(t => ({ text: t.firstElementChild.textContent, buttons: t.querySelectorAll('button').length,
      link: Array.from(t.querySelectorAll('a'), a => [a.textContent, a.getAttribute('href'), a.target, a.rel].join(' ')).join() })));
    ok((await said(page)).join(' | ') === NOTE && look.length === 1 && look[0].text === NOTE && look[0].buttons === 0, `a device that last ran another release says “${NOTE}” once as the board opens, with no button (${(await said(page)).join(' | ') || 'nothing'})`);
    ok(look.length === 1 && look[0].link === `What’s new? ${WHATS_NEW} _blank noopener`, `What’s new? follows its words, a link to the page in a new tab (${look.length ? look[0].link : 'no message'})`);
    ok(await keptAs(page, v), `and records this release at once (${await kept(page)})`);
    // It stays 10 seconds, time to tap What’s new?, then goes by itself.
    const shownAt = await page.evaluate(() => window.__saidAt[window.__said.findIndex(t => /^Updated to/.test(t))]);
    const upFor = ms => page.waitForFunction(([at, ms]) => performance.now() - at >= ms, [shownAt, ms], { polling: 100, timeout: 15000 }).catch(() => {});
    await upFor(6000);
    const at6 = await page.locator('#toasts .toast:not(.out)', { hasText: 'Updated to' }).count();
    await upFor(12000);
    const at12 = await page.locator('#toasts .toast', { hasText: 'Updated to' }).count();
    ok(shownAt != null && at6 === 1 && at12 === 0, `it is still there after 6 seconds, and gone by 12 (${at6}, then ${at12})`);
    await page.reload(); await boardUp(page); await settle(page);
    ok(!(await said(page)).length, `a reload says nothing (${(await said(page)).join(' | ') || 'nothing'})`);
    const p2 = await open(ctx); await settle(p2);
    ok(!(await said(p2)).length, `nor does another tab opened after it (${(await said(p2)).join(' | ') || 'nothing'})`);
    await ctx.close();

    // ---- What’s new? on it: a tap opens the page in a new tab, with no way back to the board, and the message goes
    ctx = await device(OLD);
    const asked = await toWhatsNew(ctx);
    page = await open(ctx); await settle(page);
    const tabs = []; ctx.on('page', t => tabs.push(t));
    await page.locator('#toasts .toast', { hasText: 'Updated to' }).locator('a').click({ timeout: 5000 }).catch(() => {});
    await eventually(async () => tabs.length > 0 && asked.length > 0, 3000);
    const opener = await openerOf(tabs[0]);
    const gone = await eventually(async () => !(await page.locator('#toasts .toast', { hasText: 'Updated to' }).count()), 2000);
    ok(tabs.length === 1 && asked[0] === WHATS_NEW && opener === 'none' && gone, `a tap on What’s new? opens the page in a new tab, with no way back to the board, and the message goes (${JSON.stringify({ tabs: tabs.length, asked, opener, gone })})`);
    // A board locked overnight: the next version’s note shows its words only, with nothing to open.
    for (const t of tabs) await t.close();
    await lockBoard(page, 'all');
    await page.evaluate(([k, old]) => localStorage.setItem(k, old), [KEY, OLD]);
    await page.reload(); await boardUp(page); await settle(page);
    const lockedLinks = await page.locator('#toasts .toast', { hasText: 'Updated to' }).evaluateAll(ts => ts.map(t => t.querySelectorAll('a').length));
    ok(look.length === 1 && look[0].link === `What’s new? ${WHATS_NEW} _blank noopener` && (await said(page)).join(' | ') === NOTE && lockedLinks.join() === '0',
      `on a locked board it shows its words only, with no What’s new? (${(await said(page)).join(' | ') || 'nothing'}; ${lockedLinks.length ? lockedLinks[0] + ' links' : 'no message'})`);
    await ctx.close();

    // ---- a later release recorded (a device that ran a test build, then this one): said as well
    ctx = await device(JSON.stringify({ version: '2099.1.1-1', build: 'ffffffff' }));
    page = await open(ctx); await settle(page);
    ok((await said(page)).join(' | ') === NOTE && await keptAs(page, v), `after a later release, an earlier one says “${NOTE}” too (${(await said(page)).join(' | ') || 'nothing'})`);
    await ctx.close();

    // ---- a tab that starts hidden (restored in the background): nothing until it is first shown, then the note
    const HIDDEN = () => {
      if (window.top !== window) return;
      let vis = 'hidden';
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => vis });
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => vis !== 'visible' });
      window.__show = () => { vis = 'visible'; document.dispatchEvent(new Event('visibilitychange')); };
    };
    ctx = await device(OLD);
    await ctx.addInitScript(HIDDEN);
    page = await open(ctx); await settle(page);
    const hidden = { said: await said(page), kept: await kept(page) };
    await page.evaluate(() => window.__show()); await settle(page);
    ok(!hidden.said.length && hidden.kept === OLD && (await said(page)).join(' | ') === NOTE && await keptAs(page, v),
      `a tab that starts hidden waits, and says it when first shown (hidden: ${hidden.said.join(' | ') || 'nothing'}; shown: ${(await said(page)).join(' | ') || 'nothing'})`);
    await ctx.close();
    // A new device whose first tab starts hidden records at once: a second tab, shown first, has nothing to say either.
    ctx = await device();
    await ctx.addInitScript(HIDDEN);
    page = await open(ctx); await settle(page);
    const firstKept = await kept(page);
    const h2 = await open(ctx); await settle(h2);
    await h2.evaluate(() => window.__show()); await settle(h2);
    await page.evaluate(() => window.__show()); await settle(page);
    const hiddenSaid = (await said(h2)).concat(await said(page));
    ok(await keptAs(page, v) && firstKept === (await kept(page)) && !hiddenSaid.length,
      `a new device’s first tab records the release even while hidden, so no tab says it (${firstKept}; ${hiddenSaid.join(' | ') || 'nothing'})`);
    await ctx.close();

    // ---- storage that throws (site data blocked): nothing is said, and the board works
    ctx = await device();
    await ctx.addInitScript(() => { if (window.top === window) Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } }); });
    page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('[console] ' + m.text()); });   // (a start-up problem after the board is up is only logged)
    await page.goto(BASE); await boardUp(page);
    await page.evaluate(() => window.__board21.openWidget('notes'));
    const works = await page.waitForFunction(() => { const w = window.__board21.state.wins.get('notes:1'); return w && w.connected; }, null, { timeout: 8000 }).then(() => true, () => false);
    await settle(page);
    const threw = await page.evaluate(() => { try { return !localStorage; } catch (e) { return true; } });
    const started = await eventually(() => page.evaluate(() => window.__board21.history.started), 5000);   // (start-up went on past the note)
    ok(threw && works && started && !(await said(page)).length && !errors.length, `where storage throws, nothing is said and the board works (${started ? 'started' : 'start-up stopped'}; ${errors.join(' | ') || 'no errors'})`);
    await ctx.close();

    // ---- the board's storage blocked by the browser: only that is said; the note waits for a start where the board is saved
    ctx = await device(OLD);
    await ctx.addInitScript(() => { if (window.top === window) localStorage.setItem('test-faults', JSON.stringify({ open: 'blocked' })); });
    await ctx.addInitScript(STORAGE_FAULTS);
    page = await open(ctx); await settle(page);
    ok(await page.evaluate(() => window.__board21.store.failed === 'blocked') && await page.locator('.toast', { hasText: 'blocking storage' }).count() === 1 && !(await said(page)).length && await kept(page) === OLD,
      `where the browser blocks the board’s storage, only that is said, and nothing is recorded (${(await said(page)).join(' | ') || 'nothing'}; ${await kept(page)})`);
    await ctx.close();

    // ---- kiosk mode says it too
    ctx = await device(OLD);
    page = await open(ctx, BASE + '?kiosk=yes'); await settle(page);
    ok(await page.evaluate(() => document.body.classList.contains('kiosk')) && (await said(page)).join(' | ') === NOTE, `kiosk mode says it too (${(await said(page)).join(' | ') || 'nothing'})`);
    const kiosk = await page.locator('#toasts .toast', { hasText: 'Updated to' }).evaluateAll(ts => ts.map(t => t.querySelectorAll('a').length));
    ok(look.length === 1 && look[0].link === `What’s new? ${WHATS_NEW} _blank noopener` && kiosk.join() === '0', `with no What’s new?, as a kiosk can’t open a tab (${kiosk.length ? kiosk[0] + ' links' : 'no message'})`);
    await ctx.close();

    // ---- the widget dev window and the widget lab: their test board says nothing and records nothing; the board then does
    ctx = await device(OLD);
    const dv = await ctx.newPage();   // (no error listener: the test widget throws on purpose, see DEV_WIDGET)
    const inBoard = async () => {
      const board = kids(dv, dv.mainFrame())[0];
      return board ? board.evaluate(() => ({ lab: !!window.__board21 && window.__board21.store.loaded,
        said: Array.from(document.querySelectorAll('#toasts .toast span'), s => s.textContent).concat(window.__said || []).filter(t => /^Updated to/.test(t)) })) : null;
    };
    await dv.goto(BASE + '__dev/widget.html'); await dv.waitForTimeout(3000);
    const devSaid = await inBoard(), devKept = await kept(dv);
    await dv.goto(BASE + 'sdk/lab.html'); await dv.waitForTimeout(400);
    await dv.click('#sample'); await dv.click('#run'); await dv.waitForTimeout(3500);
    const labSaid = await inBoard(), labKept = await kept(dv);
    ok(!!devSaid && devSaid.lab && !devSaid.said.length && devKept === OLD, `the widget dev window’s board says nothing, and records nothing (${JSON.stringify(devSaid)}; ${devKept})`);
    ok(!!labSaid && labSaid.lab && !labSaid.said.length && labKept === OLD, `nor does the widget lab’s (${JSON.stringify(labSaid)}; ${labKept})`);
    await dv.close();
    page = await open(ctx); await settle(page);
    ok((await said(page)).join(' | ') === NOTE, `and 21Board itself says it next (${(await said(page)).join(' | ') || 'nothing'})`);
    await ctx.close();

    // ---- it never pushes out another message: with three showing, it waits for the next start; and it is the first to go
    ctx = await device();
    page = await open(ctx);
    await page.evaluate(() => { window.__board21.openWidget('notes'); window.__board21.openWidget('notes'); });
    await page.waitForFunction(() => window.__board21.state.wins.size === 2 && [...window.__board21.state.wins.values()].every(w => w.connected), null, { timeout: 8000 });
    await page.evaluate(([k, old]) => { localStorage.setItem(k, old); sessionStorage.setItem('test-fake', '3'); }, [KEY, OLD]);
    await page.reload(); await boardUp(page); await settle(page);
    const full = { said: await said(page), toasts: await page.locator('#toasts .toast').allTextContents(), kept: await kept(page) };
    ok(!full.said.length && full.toasts.join() === 'One,Two,Three' && full.kept === OLD, `with three messages showing as the board opens, it says nothing and pushes none out (${full.toasts.join(' | ')})`);
    await page.reload(); await boardUp(page); await settle(page);
    ok((await said(page)).join(' | ') === NOTE && await keptAs(page, v), `it is said the next time 21Board opens (${(await said(page)).join(' | ') || 'nothing'})`);
    // “A new version of 21Board is ready.” already showing (a still newer release waiting), then two windows closed at once
    await page.evaluate(([k, old]) => { localStorage.setItem(k, old); sessionStorage.setItem('test-fake', 'nv'); }, [KEY, OLD]);
    await page.reload(); await boardUp(page);
    await page.locator('#toasts .toast', { hasText: NOTE }).waitFor({ timeout: 5000 }).catch(() => {});
    const order = await page.locator('#toasts .toast > span').allTextContents();
    await page.evaluate(() => Promise.all([window.__board21.closeWin('notes:1'), window.__board21.closeWin('notes:2')]));
    await page.waitForTimeout(400);
    const after = await page.locator('#toasts .toast:not(.out) > span').allTextContents();
    ok(order.join(' | ') === `A new version of 21Board is ready. | ${NOTE}` && after.length === 3 && after[0] === 'A new version of 21Board is ready.' && after.filter(t => /closed\./.test(t)).length === 2 && !after.includes(NOTE),
      `with “A new version of 21Board is ready.” showing, it comes after it; when two more messages come, it goes, not that one (${order.join(' | ')} → ${after.join(' | ')})`);
    await ctx.close();

    // ---- a real update through the offline copy: TEST-1, then TEST-2 offered and Update tapped, then TEST-3 left with
    // Later and taking over when 21Board opens again after its only tab closed
    ok(stamped(), STAMPED);
    deploy('updnote', { version: 'TEST-1', change: marked('v1') });
    const url = BASE + '__site/updnote/';
    ctx = await device();
    await ctx.addInitScript(UPDATE_WAITS, { old: 0 });   // (tabs open 3 days or more: Update and Later are on the message, as before)
    page = await open(ctx, url);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
    await settle(page);
    ok(!(await said(page)).length && await keptAs(page, { version: 'TEST-1', build: SITES.updnote.build }), `(TEST-1, a first run: nothing said; ${await kept(page)})`);
    const ready = p => p.waitForFunction(() => !!window.__board21 && !!window.__board21.state.sw.updateReady, null, { timeout: 20000 });
    const prompt = p => p.locator('#toasts .toast', { hasText: 'A new version of 21Board is ready.' });
    const on = (p, r) => eventually(() => p.evaluate(r => window.__rel === r && !!window.__board21 && window.__board21.store.loaded && !document.getElementById('startup'), r), 20000);
    deploy('updnote', { version: 'TEST-2', change: marked('v2') });
    await updateCheck(page); await ready(page);
    await prompt(page).locator('button', { hasText: 'Update' }).click();
    const on2 = await on(page, 'v2'); await settle(page);
    ok(on2 && (await said(page)).join(' | ') === 'Updated to TEST-2.' && await keptAs(page, { version: 'TEST-2', build: SITES.updnote.build }),
      `Update tapped: the tab starts again on TEST-2 and says “Updated to TEST-2.” (${(await said(page)).join(' | ') || 'nothing'})`);
    await page.screenshot({ path: OUT + 'updated-to.png' });
    await page.reload(); await boardUp(page); await settle(page);
    ok(!(await said(page)).length, `once: a reload says nothing (${(await said(page)).join(' | ') || 'nothing'})`);
    deploy('updnote', { version: 'TEST-3', change: marked('v3') });
    await updateCheck(page); await ready(page);
    await prompt(page).locator('button', { hasText: 'Later' }).click();
    await page.evaluate(k => localStorage.removeItem(k), KEY);   // (as on a device from before this note: Tyler’s update to 2026.11.18-17)
    await page.close();
    page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(url);
    const on3 = await on(page, 'v3'); await settle(page);
    ok(on3 && (await said(page)).join(' | ') === 'Updated to TEST-3.' && await keptAs(page, { version: 'TEST-3', build: SITES.updnote.build }),
      `Later, then every tab closed, on a device from before this note: TEST-3 takes over as 21Board opens again, which says “Updated to TEST-3.” (${(await said(page)).join(' | ') || 'nothing'})`);
    await ctx.close();

    // ---- the docs
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').replace(/\s+/g, ' '), data = fs.readFileSync(path.join(ROOT, 'docs', 'DATA-FORMAT.md'), 'utf8').replace(/\s+/g, ' ');
    const row = (readme.match(/\| \*\*Updates\*\* \|[^|]*\|/) || [''])[0];
    ok(readme.includes('Updated to …') && data.includes('`localStorage["21board-last-release"]`'), 'the README names “Updated to …”, and the data format guide names its key');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Offline: keys.json never touches an update', async (browser) => {
    const errors = [];
    const watch = p => { p.on('pageerror', e => errors.push(e.message)); return p; };
    const controlled = p => p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
    const offered = p => p.waitForFunction(() => !!window.__board21 && !!window.__board21.state.sw.updateReady, null, { timeout: 20000 });
    const GICS = 'https://calendar.google.com/calendar/ical/' + encodeURIComponent('ccsd21.org_hmmvndirsrte943inu9gg2fua4@group.calendar.google.com') + '/public/basic.ics';
    // The precache list and FILES, as tools/release.js stamps them, never name keys.json.
    const r = release.stamp(f => fs.readFileSync(path.join(ROOT, f)));
    const files = (/const FILES = (\{[^}]*\})/.exec(r.out['sw.js']) || [])[1] || '';
    ok(!/keys\.json/.test(files) && !/keys\.json/.test(fs.readFileSync(path.join(ROOT, 'widgets', 'registry.js'), 'utf8').replace(/\/\/.*$/gm, '')) && !/keys\.json/.test(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').replace(/\/\/.*$/gm, '')),
      'the files the service worker saves (PRECACHE: the shell and every widget’s files) and FILES never name keys.json');
    for (const [name, fault] of [['keys-none', null], ['keys-404', res => { res.writeHead(404, { 'Content-Type': 'text/html' }); res.end('<html>Not found</html>'); return true; }],
      ['keys-broken', res => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{broken'); return true; }]]) {
      const site = deploy(name, { version: 'TEST-1' });
      if (fault) site.fault['keys.json'] = fault;
      const url = BASE + `__site/${name}/`;
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await ctx.route('https://www.googleapis.com/**', rt => rt.abort('accessdenied'));
      let page = watch(await ctx.newPage());
      await page.goto(url); await controlled(page); await boardUp(page);
      const fresh = await page.evaluate(() => window.__board21.version);
      deploy(name, { version: 'TEST-2' });
      await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
      const got = await offered(page).then(() => true, () => false);
      await page.close();
      page = watch(await ctx.newPage());
      await page.goto(url); await boardUp(page);
      const now = await page.evaluate(() => window.__board21.version);
      await page.evaluate(() => window.__board21.openWidget('calendar'));
      const up = await eventually(() => page.evaluate(() => { const w = window.__board21.state.wins.get('calendar:1'); return !!w && w.connected && w.menuItems.length > 0; }), 15000);
      const f = page.frameLocator('.win[data-ikey="calendar:1"] iframe');
      let line = '';
      if (up) {
        await page.click('.win[data-ikey="calendar:1"] .win-label'); await page.click('#menu [data-id="import"]'); await page.waitForTimeout(400);
        await f.locator('#ics-text').fill(GICS); await page.waitForTimeout(500);
        await f.locator('#ics-import').click(); await page.waitForTimeout(1500);
        line = await f.locator('#ics-msg').textContent().catch(() => '');
      }
      ok(fresh === 'TEST-1' && got && now === 'TEST-2' && up && line === '21Board can’t read this link. Download the .ics file, then choose it here.',
        `${name}: a fresh install and an update both take over, the Calendar opens, and a Google link shows the blocked line (${fresh} → ${got} → ${now}; ${line})`);
      await ctx.close();
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Opened from disk (file://)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 860 } });
    const url = 'file://' + path.join(ROOT, 'index.html').split(path.sep).join('/').replace(/^\/?/, '/');
    const a = await ctx.newPage();
    const errors = []; a.on('pageerror', e => errors.push(e.message));
    await a.goto(url); await a.waitForTimeout(600);
    await a.evaluate(() => { window.__board21.openWidget('notes'); window.__board21.openWidget('timer'); });
    await a.waitForTimeout(1500);
    ok((await a.evaluate(() => Array.from(window.__board21.state.wins.values()).every(w => w.connected))), 'widgets connect when index.html is opened from disk');
    const b = await ctx.newPage(); await b.goto(url); await b.waitForTimeout(1500);
    await fillNote(a.frameLocator('.win[data-ikey="notes:1"] iframe'), 'from disk');
    await a.waitForTimeout(800);
    ok(await b.frameLocator('.win[data-ikey="notes:1"] iframe').locator('textarea').inputValue() === 'from disk', 'tabs opened from disk stay in sync');
    await a.reload(); await a.waitForTimeout(1500);
    ok(await a.frameLocator('.win[data-ikey="notes:1"] iframe').locator('textarea').inputValue() === 'from disk', 'content persists when opened from disk');
    await openSettings(a, ['advanced']);
    ok((await a.locator('#st-persist').textContent()).includes('Unavailable') && !(await a.locator('#st-persist-hint').textContent()).includes('address bar'), 'data-protection status is accurate for a copy opened from a file');
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    await openSettings(a, ['about']);
    ok((await a.locator('#settings .about').innerText()).startsWith(`21Board ${/const VERSION = '([^']+)'/.exec(sw)[1]} (${/const BUILD = '([0-9a-f]{8})'/.exec(sw)[1]}) · `), 'Settings → About names the release and build there too, where there is no offline copy to ask');
    // About's pictures load from disk; a license's text can't be read there (the browser won't), so it says where it is.
    await openSettings(a, ['code-license']);
    let lic = '';
    await eventually(async () => { lic = (await a.locator('#grp-code-license').innerText()).trim(); return lic !== 'Loading…'; }, 5000);
    const pics = await a.evaluate(() => [...document.querySelectorAll('#grp-about img')].map(i => i.complete && i.naturalWidth > 0));
    ok(pics.length === 2 && pics.every(Boolean) && lic === 'Can’t show the license here. See the LICENSE file.', `and its two pictures, and for the license “${lic.slice(0, 60)}”`);
    // (A window opening draws Settings again, Code still open: Code shows that at once, and isn't read again.)
    const again = await a.evaluate(() => new Promise(res => {
      const old = document.getElementById('grp-code-license'), mo = new MutationObserver(() => { const d = document.getElementById('grp-code-license'); if (d && d !== old) { mo.disconnect(); res(d.innerText.trim()); } });
      mo.observe(document.getElementById('settings'), { childList: true, subtree: true });
      window.__board21.openWidget('dice');
      setTimeout(() => res('not drawn again'), 5000);   // (Settings is drawn again as the window opens)
    }));
    ok(again === 'Can’t show the license here. See the LICENSE file.', `drawn again, it shows that at once, with no “Loading…” (“${again}”)`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ];
};
