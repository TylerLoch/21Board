// The welcome on a brand-new board: "Welcome to 21Board!", the language widgets use, and three big tiles.
'use strict';
module.exports = T => {
  const {
    fs, path, ROOT, OUT, ok, openSettings, setTheme, lockBoard, unlockBoard, renamePage, defaultLanguage, DRIVE_PICK, CLOCK,
    STORAGE_FAULTS, storedRecords, boardUp, addNote, fillNote, shownBoard, notesText, seedFolder, deliver, syncDev, linkFolder,
    syncWaits, syncNow, exchange, ownJSON, eventually, setupStep, setupSaid, BASE
  } = T;

  // A brand-new device: its own context, the board up with its welcome. o: newContext's options (its screen is its
  // viewport), and url (after BASE). init: more init scripts, after STORAGE_FAULTS.
  const fresh = async (browser, errors, o = {}, init = []) => {
    const { url = '', ...opts } = o, vp = opts.viewport || { width: 1366, height: 768 };
    const c = await browser.newContext(Object.assign({ viewport: vp, screen: vp }, opts));
    await c.addInitScript(STORAGE_FAULTS);
    for (const s of init) await c.addInitScript(s);
    const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE + url); await boardUp(p, { welcome: true });
    return { c, p };
  };
  const seen = p => p.evaluate(() => { const W = window.__board21.welcome, el = document.getElementById('welcome'); return { on: !!(W && W.on), shown: !!el && !el.hidden && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' }; });
  const isUp = async p => { const s = await seen(p); return s.on && s.shown; };
  const isGone = async p => { const s = await seen(p); return !s.on && !s.shown; };
  const upSoon = p => p.waitForFunction(() => { const W = window.__board21 && window.__board21.welcome, el = document.getElementById('welcome'); return !!(W && W.on) && !!el && !el.hidden && getComputedStyle(el).visibility !== 'hidden'; }, null, { timeout: 2000 }).then(() => true, () => false);
  const stored = async p => ((await storedRecords(p)).settings || {}).welcome;
  // The welcome's content inside the screen, nothing in it cut, and clear of the ▦ buttons ('' when so).
  const clear = p => p.evaluate(() => {
    const wc = document.querySelector('#welcome .wc'), bad = [];
    if (!wc) return 'no welcome';
    const r = wc.getBoundingClientRect();
    if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) bad.push(`off the screen (${Math.round(r.left)}, ${Math.round(r.top)}, ${Math.round(r.right)}, ${Math.round(r.bottom)})`);
    for (const e of wc.querySelectorAll('h2, .wl-lbl, .wl-btn, .wl-btn b, .wl-btn small')) if (e.clientWidth && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) bad.push('cut: ' + e.textContent.trim());
    for (const o of wc.querySelectorAll('.wl-opt')) { const b = o.getBoundingClientRect(), t = o.querySelector('[lang]').getBoundingClientRect(); if (t.left < b.left - 0.5 || t.right > b.right + 0.5) bad.push('cut: ' + o.textContent.trim()); }   // (its tick sits over its corner on purpose)
    for (const b of document.querySelectorAll('.picker-btn')) { if (b.hidden || !b.getClientRects().length) continue; if (r.bottom > b.getBoundingClientRect().top - 0.5) bad.push('not above ▦'); }
    return bad.join('; ');
  });
  const settle = p => p.waitForTimeout(350);   // (its opening animation)
  // Each tile's name and description, as a screen reader says them, and its icon.
  const tiles = p => p.evaluate(() => {
    const txt = ids => (ids || '').split(/\s+/).filter(Boolean).map(i => (document.getElementById(i) || {}).textContent || '').join(' ').trim();
    return Array.from(document.querySelectorAll('#welcome .wl-btn')).map(b => `${txt(b.getAttribute('aria-labelledby'))} / ${txt(b.getAttribute('aria-describedby'))} / ${(b.querySelector('[data-icon]') || { dataset: {} }).dataset.icon}`);
  });
  const TILES = ['Open an old board / From a file you saved. / import', 'Sync your board / Use one board on all your devices. / send', 'Get started / Start with a blank board. / open'];
  const tile = (p, label) => p.locator('#welcome .wl-btn', { hasText: label });
  const keyOn = p => p.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return 'nothing'; if (a.classList.contains('picker-btn')) return (a.classList.contains('left') ? 'left' : 'right') + ' ▦'; if (a.classList.contains('lock-pad')) return 'a padlock';
    if (a.classList.contains('win-label')) return 'a window’s title'; const b = a.querySelector('b'); return (b ? b.textContent : a.textContent).trim(); });
  const toastOf = (p, text) => p.locator('#toasts .toast:not(.out)', { hasText: text });
  const erase = async p => {
    await openSettings(p, ['advanced']); await p.click('#settings [data-act="erase"]');
    await p.locator('#modal.open .btn', { hasText: /^Erase everything$/ }).click(); await p.waitForTimeout(2500);
  };
  const fromPicker = async (p, id) => { if (!await p.locator('#panel.open').count()) await p.click('.picker-btn.left'); await p.click(`#panel .widget-tile[data-widget="${id}"]`); await p.waitForTimeout(900); };
  const pickFile = async (p, file) => { const [fc] = await Promise.all([p.waitForEvent('filechooser'), tile(p, 'Open an old board').click()]); await fc.setFiles(file); };
  const tx = (p, fn) => p.evaluate(fn => window.__board21.store.tx('readwrite', s => { const q = s.get('settings'); q.onsuccess = () => { const r = q.result; new Function('v', fn)(r.value); s.put(r); }; }), fn);

  return [
  ['Welcome: a brand-new board (when it shows, its words, what keeps it, Get started, a reload, two tabs, Erase everything and Go back, what ends it, Lock, a device from before, the keyboard and screen readers, 1366 × 768 and 1920 × 1080 at Size 200%)', async (browser) => {
    const errors = [];
    const D = await fresh(browser, errors), p = D.p;
    // 1. It shows, with its words.
    if (!await upSoon(p)) { ok(false, 'a brand-new board opens with the welcome'); await D.c.close(); return; }
    await settle(p);
    const look = await p.evaluate(() => {
      const el = document.getElementById('welcome'), txt = ids => (ids || '').split(/\s+/).filter(Boolean).map(i => (document.getElementById(i) || {}).textContent || '').join(' ').trim();
      const g = el.querySelector('[role="radiogroup"]');
      return { region: el.getAttribute('role') === 'region' && txt(el.getAttribute('aria-labelledby')), modal: el.hasAttribute('aria-modal'), group: g && txt(g.getAttribute('aria-labelledby')),
        langs: Array.from(el.querySelectorAll('[role="radio"]')).map(b => `${b.textContent.trim()} ${(b.querySelector('[lang]') || {}).lang} ${b.getAttribute('aria-checked')}`),
        hint: !document.getElementById('empty-hint').hidden && getComputedStyle(document.getElementById('empty-hint')).visibility !== 'hidden', key: el.contains(document.activeElement) };
    });
    ok(look.region === 'Welcome to 21Board!' && !look.modal && look.group === 'Widgets use this language' && look.langs.join(' | ') === 'English en true | Español es false | Русский ru false | Українська uk false' &&
      (await tiles(p)).join(' | ') === TILES.join(' | ') && await stored(p) === 'open' && !look.hint && look.key,
      `“Welcome to 21Board!”, the four languages with English chosen, and three tiles, named and described; saved as open; “Your board is ready” hidden; the keyboard in it (${JSON.stringify(look)}; ${(await tiles(p)).join(' | ')})`);
    let c = await clear(p);
    ok(!c, `whole and clear of ▦ at 1366 × 768 (${c})`);
    const tabs = [];
    for (let i = 0; i < 8; i++) { await p.keyboard.press('Tab'); tabs.push(await keyOn(p)); }
    ok(tabs.join(', ') === 'English, Español, Русский, Українська, Open an old board, Sync your board, Get started, left ▦', `Tab goes through the languages, the tiles, then the left ▦ (${tabs.join(', ')})`);
    await p.screenshot({ path: OUT + 'welcome-1366.png' });

    // 2. What keeps it.
    await p.click('.picker-btn.left'); await p.waitForTimeout(300);
    const picker = await p.locator('#panel.open').count() === 1 && await isUp(p);
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await setTheme(p, 'dark');
    const dark = await isUp(p);
    await p.evaluate(() => window.__board21.setBoardScale(2)); await p.waitForTimeout(300);
    c = await clear(p); const big = await isUp(p);
    await p.evaluate(() => window.__board21.setBoardScale(0.8)); await p.waitForTimeout(200);
    ok(picker && dark && big && !c, `the Widget Picker, a theme, and Size 200% keep it, whole and clear of ▦ (${c})`);
    await p.locator('#welcome [data-lang="es"]').click();
    ok(await p.locator('#welcome [data-lang="es"]').getAttribute('aria-checked') === 'true' && await p.evaluate(() => window.__board21.state.settings.widgetLanguage) === 'es' && await keyOn(p) === 'Español' && await isUp(p),
      'Español: chosen, the default widget language is Spanish, the keyboard stays on it, and the welcome stays');
    await p.keyboard.press('Escape'); await p.mouse.click(40, 300); await p.waitForTimeout(300);
    ok(await isUp(p), 'Escape and a tap on the board keep it');

    // 3. A reload.
    await p.reload(); await boardUp(p, { welcome: true }); await settle(p);
    ok(await isUp(p) && await p.locator('#welcome [data-lang="es"]').getAttribute('aria-checked') === 'true', 'a reload shows it again, with Español chosen');

    // 4. Two tabs, then Get started.
    const p2 = await D.c.newPage(); p2.on('pageerror', e => errors.push('tab 2: ' + e.message)); await p2.goto(BASE); await boardUp(p2, { welcome: true });
    const both = await isUp(p2);
    await tile(p, 'Get started').focus();
    for (let i = 0; i < 4; i++) { await p.keyboard.down('Enter'); await p.waitForTimeout(150); }   // (held: the key repeats)
    await p.keyboard.up('Enter'); await p.waitForTimeout(300);
    ok(both && await isGone(p) && await p.locator('#panel.open.right').count() === 1 && await keyOn(p) === 'right ▦' && await stored(p) === 'done',
      `a second tab shows it too; Enter held on Get started ends it, opens the Widget Picker on the right and leaves it open, with the keyboard on its ▦, and it is saved (${await keyOn(p)})`);
    ok(await eventually(() => isGone(p2), 3000) && await p2.locator('#panel.open').count() === 0, 'the other tab’s welcome goes too, with no Widget Picker there');
    await p.reload(); await boardUp(p, { welcome: true });
    ok(await isGone(p), 'and a reload doesn’t bring it back');
    await p2.close();

    // 5. Erase everything brings it back; Go back ends it.
    await fromPicker(p, 'notes'); await fillNote(p.frameLocator('.win[data-ikey="notes:1"] iframe'), 'Plan'); await p.waitForTimeout(800);
    await erase(p);
    const back = toastOf(p, 'Everything erased.');
    ok(await p.locator('#settings.open').count() === 0 && await isUp(p) && await stored(p) === 'open' && await back.count() === 1 && await back.locator('button', { hasText: 'Go back' }).count() === 1,
      'Erase everything: Settings closes, the welcome is back, saved as open, and “Everything erased.” has Go back');
    await back.locator('button', { hasText: 'Go back' }).click();
    ok(await eventually(async () => (await notesText(p)).includes('Plan'), 8000) && await eventually(() => isGone(p), 3000) && await stored(p) === 'done', 'Go back puts the page back, and the welcome ends');

    // 6–9. What ends it: a page, a background photo, Lock, a window.
    await erase(p);
    await p.click('.picker-btn.left'); await p.click('#panel [data-ctl="next"]'); await p.waitForTimeout(1200);
    ok(await eventually(() => isGone(p), 2000), 'a new page (the Widget Picker’s +) ends it');
    await erase(p);
    await p.setInputFiles('#photo-input', path.join(ROOT, 'icons', 'goat.png'));
    ok(await eventually(() => isGone(p), 6000), 'a background photo ends it');
    await erase(p);
    const p3 = await D.c.newPage(); p3.on('pageerror', e => errors.push('tab 2: ' + e.message)); await p3.goto(BASE); await boardUp(p3, { welcome: true });   // (a second tab)
    await p.bringToFront();
    await lockBoard(p, 'all', 'right', true);
    const under = await seen(p), under2 = await eventually(async () => !(await seen(p3)).shown, 2000), kept = await stored(p);
    await p.locator('.lock-notice .ln-cancel').click(); await p.waitForTimeout(400);
    ok(under.on && !under.shown && under2 && kept === 'open' && await isUp(p) && await eventually(() => isUp(p3), 3000) && await stored(p) === 'open' && !await p.evaluate(() => window.__board21.lock.on()),
      `Lock’s notice hides it in both tabs, still open; Cancel on the notice unlocks, and it shows again in both (${kept}, ${await stored(p)})`);
    await lockBoard(p, 'all', 'right', true);
    const ms = await p.evaluate(() => window.__board21.lockNoticeMs);
    await p.waitForSelector('.lock-notice', { state: 'detached', timeout: ms + 1000 }).catch(() => {});
    ok(await eventually(() => isGone(p), 1000) && await eventually(() => isGone(p3), 3000) && await p.evaluate(() => window.__board21.lock.mode()) === 'all' && await stored(p) === 'done' && await keyOn(p) === 'a padlock',
      `once the notice goes, the locked board ends it in both tabs, and the keyboard stays on a padlock (${await keyOn(p)})`);
    await p3.close();
    await unlockBoard(p);
    await erase(p);
    await fromPicker(p, 'dice');
    ok(await eventually(() => isGone(p), 2000) && await p.locator('.win[data-ikey="dice:1"]').count() === 1, 'a window from the Widget Picker ends it');
    await D.c.close();

    // 10. A device from before never sees it; a used board left "open" (a reload just after a window opened) doesn't either.
    const E = await fresh(browser, errors);
    const was = await isUp(E.p);
    await tx(E.p, 'delete v.welcome'); await E.p.reload(); await boardUp(E.p, { welcome: true }); await E.p.waitForTimeout(300);
    ok(was && await isGone(E.p) && await E.p.locator('#empty-hint').isVisible(), 'a device from before (settings saved with no welcome) never shows it, and says “Your board is ready”');
    await E.c.close();
    const F = await fresh(browser, errors);
    await fromPicker(F.p, 'notes');
    const done1 = await isGone(F.p) && await stored(F.p) === 'done';
    await tx(F.p, 'v.welcome = "open"'); await F.p.reload(); await boardUp(F.p, { welcome: true }); await F.p.waitForTimeout(300);
    ok(done1 && await isGone(F.p) && await stored(F.p) === 'done', 'a board with a window, saved as open, starts without it, and saves it as done');
    await F.c.close();
    // A board whose only change is a pin (no window) isn't blank: no welcome after a reload.
    const P = await fresh(browser, errors);
    await P.p.evaluate(() => window.__board21.pins.make([{ widgetId: 'notes', name: 'Homework' }]));
    await tx(P.p, 'v.welcome = "open"'); await P.p.reload(); await boardUp(P.p, { welcome: true }); await P.p.waitForTimeout(300);
    ok(await isGone(P.p), 'a board whose only change is a pin, with no window, shows no welcome after a reload');
    await P.c.close();

    // 11. 1920 × 1080, dark, at Size 200%.
    const G = await fresh(browser, errors, { viewport: { width: 1920, height: 1080 }, colorScheme: 'dark' });
    await settle(G.p);
    await G.p.evaluate(() => window.__board21.setBoardScale(2)); await G.p.waitForTimeout(400);
    c = await clear(G.p);
    ok(await isUp(G.p) && !c, `1920 × 1080 at Size 200%, dark: whole and clear of ▦ (${c})`);
    await G.p.screenshot({ path: OUT + 'welcome-1920-200.png' });
    await G.c.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  ['Welcome: kiosk mode, browsers without Board Sync, an iPad upright, blocked storage, and the widget dev window', async (browser) => {
    const errors = [];
    // 1. Kiosk mode: Open an old board from a USB drive, and Get started.
    const K = await fresh(browser, errors, { url: '?kiosk=yes' });
    if (!await upSoon(K.p)) { ok(false, 'kiosk mode: a brand-new board opens with the welcome'); await K.c.close(); return; }
    await settle(K.p);
    let c = await clear(K.p);
    ok((await tiles(K.p)).join(' | ') === 'Open an old board / From a USB drive. / usb | Get started / Start with a blank board. / open' && !c, `kiosk mode: two tiles, Open with a USB stick and “From a USB drive.”, then Get started (${(await tiles(K.p)).join(' | ')}; ${c})`);
    await K.c.close();
    // 2. A browser without Board Sync, an iPad upright: two tiles, stacked.
    const I = await fresh(browser, errors, { viewport: { width: 768, height: 1024 }, hasTouch: true }, [() => { window.showDirectoryPicker = undefined; }]);
    await settle(I.p);
    const rows = await I.p.evaluate(() => Array.from(document.querySelectorAll('#welcome .wl-btn')).map(b => b.getBoundingClientRect()).map(r => [r.top, r.bottom]));
    c = await clear(I.p);
    ok((await tiles(I.p)).join(' | ') === 'Open an old board / From a file you saved. / import | Get started / Start with a blank board. / open' && rows.length === 2 && rows[1][0] >= rows[0][1] && !c,
      `without Board Sync, on an iPad upright: two tiles, one under the other (${(await tiles(I.p)).join(' | ')}; ${c})`);
    await I.c.close();
    // 3. Storage blocked: no welcome.
    const S = await fresh(browser, errors, {}, [() => { if (window.top === window) localStorage.setItem('test-faults', JSON.stringify({ open: 'blocked' })); }]);
    await S.p.waitForTimeout(500);
    ok(await toastOf(S.p, 'blocking storage').count() === 1 && await isGone(S.p), 'where the browser blocks storage, it says so, and there is no welcome');
    await S.c.close();
    // 4. The widget dev window's test board: no welcome.
    const L = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const lp = await L.newPage(); await lp.goto(BASE + 'sdk/lab.html'); await lp.waitForTimeout(400);
    await lp.click('#sample'); await lp.click('#run'); await lp.waitForTimeout(3000);
    const lab = lp.mainFrame().childFrames()[0];
    ok(!!lab && await lab.evaluate(() => !!document.querySelector('.picker-btn.left') && !Array.from(document.querySelectorAll('#welcome')).some(e => !e.hidden && e.getClientRects().length)), 'the widget dev window’s test board has no welcome');
    await L.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  ['Welcome: Open an old board (a file that isn’t a board, a one-page file, a backup of every page dropped, no questions and no Undo, only the language chosen wins)', async (browser) => {
    const errors = [];
    // The files, from another device: one page (dark, Spanish), a backup of two pages (dark, Ukrainian), and a file that isn't a board.
    const H = await browser.newContext({ viewport: { width: 1366, height: 768 } }), hp = await H.newPage();
    await hp.goto(BASE); await boardUp(hp);
    await addNote(hp, 'From my laptop'); await setTheme(hp, 'dark'); await defaultLanguage(hp, 'es');
    const one = await hp.evaluate(() => window.__board21.buildExport('full'));
    await renamePage(hp, 'Math'); await defaultLanguage(hp, 'uk');
    const first = await hp.evaluate(() => window.__board21.buildExport('full'));
    await renamePage(hp, 'Art');
    const second = await hp.evaluate(() => window.__board21.buildExport('full'));
    await H.close();
    const backup = Object.assign({}, first, { pages: [{ main: true }, { board: Object.assign({}, second.board, { uid: undefined }), instances: second.instances, viewport: second.viewport }] });
    const files = { one: OUT + 'welcome-one-page.21board', notes: OUT + 'notes.21board' };
    fs.writeFileSync(files.one, JSON.stringify(one)); fs.writeFileSync(files.notes, 'hello');

    const D = await fresh(browser, errors), p = D.p;
    if (!await upSoon(p)) { ok(false, 'a brand-new board opens with the welcome'); await D.c.close(); return; }
    // 1. A file that isn't a board.
    await pickFile(p, files.notes); await p.waitForSelector('#modal.open');
    const bad = { title: await p.locator('#modal-title').innerText(), btns: (await p.locator('#modal.open .btn').allInnerTexts()).join('|'), hid: (await seen(p)).shown };
    await p.locator('#modal.open .btn', { hasText: 'OK' }).click(); await p.waitForTimeout(300);
    ok(bad.title === 'Can’t open this file' && bad.btns === 'OK' && !bad.hid && await isUp(p), `a file that isn’t a board: “Can’t open this file” with OK, over the welcome, which comes back after (${JSON.stringify(bad)})`);
    // 2. A one-page file: straight in.
    await setTheme(p, 'light'); await p.locator('#welcome [data-lang="ru"]').click();
    await p.evaluate(() => { window.__asked = false; new MutationObserver(() => { if (document.querySelector('#modal.open')) window.__asked = true; }).observe(document.getElementById('modal'), { attributes: true }); });
    await pickFile(p, files.one);
    const said = toastOf(p, 'Board opened.');
    await said.waitFor({ timeout: 8000 }).catch(() => {});
    const st = await p.evaluate(() => { const B = window.__board21; return { asked: window.__asked, uid: B.state.board.uid, theme: B.state.settings.theme, lang: B.state.settings.widgetLanguage, before: B.history.metas.some(m => /^Before importing/.test(m.label || '')) }; });
    const pages = Object.values(await shownBoard(p));
    ok(!st.asked && await said.count() === 1 && (await said.innerText()).trim() === 'Board opened.' && await said.locator('button').count() === 0 && pages.length === 1 && (await notesText(p)).includes('From my laptop') &&
      st.uid === one.board.uid && st.theme === 'dark' && st.lang === 'ru' && !st.before && await isGone(p) && await stored(p) === 'done' && await keyOn(p) === 'a window’s title',
      `a one-page file opens straight in: no question, “Board opened.” with no Undo, its page with its id, its theme, the language chosen here, no version before it, the welcome ended, the keyboard on its window (${JSON.stringify(st)}; ${pages.length} page; ${await keyOn(p)})`);
    // 3. A backup of every page, dropped.
    await erase(p);
    await p.evaluate(text => { const dt = new DataTransfer(); dt.items.add(new File([text], 'Backup.21board', { type: 'application/json' })); window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true, clientX: 200, clientY: 300 })); }, JSON.stringify(backup));
    const said2 = toastOf(p, 'Board opened with 2 pages.');
    await said2.waitFor({ timeout: 8000 }).catch(() => {});
    const names = Object.values(await shownBoard(p)).map(x => x.name).sort().join();
    ok(await said2.count() === 1 && await said2.locator('button').count() === 0 && names === 'Art,Math' && await p.evaluate(() => window.__board21.state.settings.widgetLanguage) === 'uk' && await isGone(p),
      `a backup of every page, dropped: “Board opened with 2 pages.”, its pages in place of the blank one, and its language (${names})`);
    await D.c.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  ['Welcome: Sync your board (set-up in its place, × brings it back, a folder with a board after Size, shape, and color, the language chosen wins on every device, a new folder opens the Widget Picker, a board Drive is still bringing)', async (browser) => {
    const errors = [];
    // 1. A laptop with a board, linked.
    const L = await syncDev(browser, 'the laptop', errors);
    await addNote(L.p, 'From the laptop'); await linkFolder(L.p);
    const device = (o = {}) => fresh(browser, errors, o, [DRIVE_PICK, CLOCK]).then(async d => { await syncWaits(d.p); return d; });
    // 2. A brand-new smartboard: set-up in the welcome's place, and × brings it back.
    const B = await device({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2, hasTouch: true });
    if (!await upSoon(B.p)) { ok(false, 'a brand-new smartboard opens with the welcome'); await L.c.close(); await B.c.close(); return; }
    await tile(B.p, 'Sync your board').click();
    const opened = await setupStep(B.p, 'start', 3000).then(() => true, () => false), hid = !(await seen(B.p)).shown;
    await B.p.locator('#sync-setup .ss-x').click(); await B.p.waitForTimeout(300);
    ok(opened && hid && await isUp(B.p) && await keyOn(B.p) === 'Sync your board', `Sync your board opens set-up in the welcome’s place; × brings the welcome back, with the keyboard on Sync your board (${await keyOn(B.p)})`);
    // 3. Size, shape, a color, and a language, then Sync: the folder's board comes in whole.
    const COLOR = '#fde68a';
    await B.p.evaluate(c => { const b = window.__board21; b.setBoardScale(2); b.setBoardShape('free'); b.updateBoard({ background: { color: c, pattern: 'none' } }); }, COLOR);
    await B.p.locator('#welcome [data-lang="ru"]').click(); await B.p.waitForTimeout(300);
    const kept = await isUp(B.p);
    await deliver(L.p, B.p);
    await tile(B.p, 'Sync your board').click(); await setupStep(B.p, 'start');
    await B.p.locator('#sync-setup .ss-tile', { hasText: 'Already have a folder' }).click(); await B.p.locator('#sync-setup .btn', { hasText: 'Choose folder…' }).click();
    await setupStep(B.p, 'done');
    ok(kept && (await setupSaid(B.p)).includes('The 1-page board from the laptop is here.') && await isGone(B.p) && await stored(B.p) === 'synced',
      'Size, shape, color, and a language keep it; Sync your board takes the laptop’s board, and the welcome ends, saved as synced');
    await B.p.locator('#sync-setup .btn', { hasText: 'Done' }).click(); await B.p.waitForTimeout(600);
    const lp = Object.values(await shownBoard(L.p))[0];
    ok(await B.p.locator('#panel.open').count() === 0 && await eventually(async () => { const b = Object.values(await shownBoard(B.p)); return b.length === 1 && b[0].scale === lp.scale && b[0].shape === lp.shape && b[0].color === lp.color && (await notesText(B.p)).includes('From the laptop'); }, 10000),
      'Done: no Widget Picker; the smartboard shows one page, the laptop’s, with its Size, shape, and color');
    await syncNow(B.p);
    const own = await ownJSON(B.p);
    ok(!own || ![own].concat(own.pages || []).some(e => e && e.board && e.board.background && e.board.background.color === COLOR), 'and its own file names no page with its color');
    await exchange(L, B);
    const lang = p => p.evaluate(() => window.__board21.state.settings.widgetLanguage);
    ok(Object.keys(await shownBoard(L.p)).length === 1 && await lang(L.p) === 'ru' && await lang(B.p) === 'ru', `the laptop gets no blank page, and the language chosen on the welcome on both (${await lang(L.p)}, ${await lang(B.p)})`);
    await B.c.close();
    // 4. A new folder: the Widget Picker opens after Done.
    const N = await device();
    await N.p.evaluate(() => { window.__drive = { pick: 'Room 8' }; });
    await tile(N.p, 'Sync your board').click(); await setupStep(N.p, 'start');
    await N.p.locator('#sync-setup .ss-tile', { hasText: 'Make a 21Board folder' }).click(); await N.p.locator('#sync-setup .btn', { hasText: 'Choose folder…' }).click();
    await setupStep(N.p, 'done');
    const ready = (await setupSaid(N.p)).includes('Your “Room 8” folder is ready.');
    for (let i = 0; i < 4; i++) { await N.p.keyboard.down('Enter'); await N.p.waitForTimeout(150); }   // (held in the name, which has the keyboard)
    await N.p.keyboard.up('Enter'); await N.p.waitForTimeout(500);
    ok(ready && await N.p.locator('#panel.open.right').count() === 1 && await isGone(N.p) && await stored(N.p) === 'synced', 'a new folder: “Your “Room 8” folder is ready.”, then Enter held in the name opens the Widget Picker on the right, and leaves it open');
    await N.c.close();
    // 5. A board Google Drive is still bringing: nothing opens.
    const W = await device();
    await seedFolder(W.p, 'Room 10', { '21Board (desktop) [q7k2].21board': '{"format":"21board","sync":{"v":1,' });
    await W.p.evaluate(() => { window.__drive = { pick: 'Room 10' }; });
    await tile(W.p, 'Sync your board').click(); await setupStep(W.p, 'start');
    await W.p.locator('#sync-setup .ss-tile', { hasText: 'Already have a folder' }).click(); await W.p.locator('#sync-setup .btn', { hasText: 'Choose folder…' }).click();
    await setupStep(W.p, 'done');
    const wait = (await setupSaid(W.p)).includes('Google Drive is still bringing your board. It shows up here by itself.');
    await W.p.locator('#sync-setup .btn', { hasText: 'Done' }).click(); await W.p.waitForTimeout(500);
    ok(wait && await W.p.locator('#panel.open').count() === 0 && await isGone(W.p) && await W.p.locator('#empty-hint').isVisible(), 'a board still on its way: Done opens nothing, and the board says “Your board is ready”');
    await W.c.close(); await L.c.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }]
  ];
};
