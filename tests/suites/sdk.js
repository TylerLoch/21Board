// The widget SDK, the dev window, and Developer mode.
'use strict';
module.exports = T => {
  const {
    http, fs, path, ROOT, OUT, ok, freeBoard, openSettings, lockBoard, unlockBoard, fillNote, DEV_WIDGET, AWAY,
    DRIVE_PICK, readFolder, eventually, readHistory, release, stamped, STAMPED, boardUp, stubVideos, picOpen,
    picFile, drawPic, wordsOf, oneFile, setLanguage, deploy, updateCheck, UPDATE_WAITS, addWin, frameNamed, copyPic, copyText, BASE
  } = T;
  // ---- For the suites of the teacher's own images: a board that can read the clipboard, a window's content set as an
  // import sets it (and its settings), and a PNG as a data: URL.
  const mineBoard = async (browser, errors) => {
    const ctx = await browser.newContext({ viewport: { width: 1408, height: 860 }, permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    return { ctx, page };
  };
  const seedWin = async (page, ik, data, conf) => {
    await page.evaluate(async ([ik, d, c]) => {
      const B = window.__board21, w = B.state.wins.get(ik);
      if (c) { B.state.conf.set(ik, c); await B.writer.put(`conf:${B.state.boardId}:${ik}`, 'conf', c); w.post('config', { config: c, reason: 'remote' }); }
      if (!d) return;
      if (B.pins.ofWin(ik)) { await B.pins.save(B.pins.ofWin(ik), 'data', d, null); return; }
      B.state.data.set(ik, d); await B.writer.put(`data:${B.state.boardId}:${ik}`, 'data', d); w.post('data', { data: d, reason: 'remote' });
    }, [ik, data, conf]);
    await page.waitForTimeout(400);
  };
  const pngOf = async (page, w, h, o) => 'data:image/png;base64,' + (await drawPic(page, w, h, 'image/png', o)).toString('base64');
  return [
  ['SDK, developer mode, standalone', async (browser) => {
  const disp = (page, ik) => page.evaluate(ik => Object.assign({}, window.__board21.state.wins.get(ik).disp), ik);
      const ctx = await browser.newContext({ viewport: { width: 1400, height: 860 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE + ''); await page.waitForTimeout(500); await freeBoard(page);
    ok(!(await page.evaluate(() => window.__board21.catalog().filter(a => a.devOnly).length && document.querySelector('[data-widget="sdk-playground"]'))), 'dev widget hidden by default');
    // turn on developer mode in settings
    await openSettings(page, ['advanced']);
    await page.click('#settings [data-act="devmode"]'); await page.waitForTimeout(200);
    await page.keyboard.press('Escape');
    await page.click('.picker-btn.left'); await page.waitForTimeout(150);
    ok(await page.locator('[data-widget="sdk-playground"]').count() === 1, 'developer mode shows SDK Playground');
    await page.click('[data-widget="sdk-playground"]'); await page.waitForTimeout(1000);
    const f = page.frameLocator('.win[data-ikey="sdk-playground:1"] iframe');
    // On the board every window is English, with <html lang> and translate="no" from the SDK.
    const en = await f.locator('html').evaluate(() => ({ language: Board21.language, locale: Board21.locale, ctx: Board21.context && Board21.context.language, html: document.documentElement.lang, translate: document.documentElement.getAttribute('translate') }));
    ok(en.language === 'en' && en.locale === 'en-US' && en.ctx === 'en' && en.html === 'en-US' && en.translate === 'no', `on the board a window is English, <html lang="en-US" translate="no"> (${JSON.stringify(en)})`);
    // A call in the Playground, run with these values (its inputs, boxes and lists by their data-arg).
    const btn = async (name, args = {}) => {
      const c = f.locator(`[data-call="${name}"]`);
      for (const [k, v] of Object.entries(args)) {
        const el = c.locator(`[data-arg="${k}"]`);
        if (await el.evaluate(e => e.tagName === 'SELECT')) await el.selectOption(String(v)); else await el.fill(String(v));
      }
      await c.locator('.run').click();
    };
    const ik = 'sdk-playground:1';
    await btn('Board21.window.setSize', { width: 480, height: 320 }); await page.waitForTimeout(400);
    let d = await disp(page, ik);
    ok(d.w === 480 && d.h === 360, `setSize sets content size (${d.w}x${d.h - 40})`);
    await btn('Board21.window.setAspectRatio', { ratio: '16/9' }); await page.waitForTimeout(400);
    d = await disp(page, ik);
    ok(Math.abs(d.w / (d.h - 40) - 16 / 9) < 0.02, `setAspectRatio 16:9 (${d.w}x${d.h - 40})`);
    await btn('Board21.window.setAspectRatio', { ratio: '' });
    await btn('Board21.window.setResizable', { resizable: false }); await page.waitForTimeout(200);
    ok(await page.locator(`.win[data-ikey="${ik}"].no-resize`).count() === 1, 'setResizable(false) hides grips');
    await btn('Board21.window.setResizable', { resizable: true });
    await btn('Board21.window.setTitle', { text: new Date().toLocaleTimeString() }); await page.waitForTimeout(200);
    ok((await page.locator(`.win[data-ikey="${ik}"] .sub`).textContent()).length > 0, 'setTitle shows subtitle');
    await btn('Board21.window.requestAttention'); await page.waitForTimeout(200);
    ok(await page.locator(`.win[data-ikey="${ik}"].attention`).count() === 1, 'requestAttention pulses the title bar');
    await btn('Board21.menu.set', { items: JSON.stringify([{ id: 'a', label: 'Item A' }, { id: 'b', label: 'Checked B', checked: true }, { separator: true }, { id: 'c', label: 'Disabled C', disabled: true }]) }); await page.waitForTimeout(200);
    await page.click(`.win[data-ikey="${ik}"] .win-label`); await page.waitForTimeout(200);
    ok(await page.locator('#menu [data-act="widget"]').count() === 3, 'custom menu items appear in window menu');
    await page.screenshot({ path: OUT + '40-sdk-menu.png' });
    await page.click('#menu [data-id="a"]'); await page.waitForTimeout(200);
    ok(await f.locator('#log .entry[data-event="menu"]', { hasText: '"a"' }).count() === 1, 'menu selection reaches the widget');
    await btn('Board21.save', { data: '{"counter": 1}' }); await page.waitForTimeout(300);
    ok(await f.locator('[data-call="Board21.save"] .result').textContent() === 'null' && await page.evaluate(ik => JSON.stringify(window.__board21.state.data.get(ik)), ik) === '{"counter":1}', 'save resolves after commit');
    await btn('Board21.window.getInfo'); await page.waitForTimeout(200);
    ok((await f.locator('[data-call="Board21.window.getInfo"] .result').textContent()).includes('"width"'), 'getInfo returns window info');
    await btn('Board21.toast', { text: 'Hello from the SDK Playground' }); await page.waitForTimeout(200);
    ok(await page.locator('.toast:has-text("Hello from the SDK")').count() === 1, 'toast shows on the board');
    await btn('Board21.window.maximize'); await page.waitForTimeout(400);
    d = await disp(page, ik); ok(d.w === 1400 && d.h === 860, 'maximize()');
    await btn('Board21.window.restore'); await page.waitForTimeout(400);
    // dev: test an unregistered widget by uploading its file, with the button (Settings → Developer mode → Test a widget → Upload file…)
    await openSettings(page, ['advanced']);
    const devChooser = await Promise.all([page.waitForEvent('filechooser', { timeout: 3000 }), page.click('#settings [data-act="dev-upload"]', { timeout: 3000 })]).then(([c]) => c, () => null);
    ok(!!devChooser, 'Upload file… in Settings opens the file chooser');
    if (devChooser) await devChooser.setFiles(path.join(ROOT, 'widgets', '_template', 'index.html'));
    await eventually(() => page.evaluate(() => Array.from(window.__board21.state.wins.values()).some(w => w.widget.dev && w.connected)));
    const devWin = await page.evaluate(() => Array.from(window.__board21.state.wins.values()).filter(w => w.widget.dev).map(w => [w.ikey, w.connected, w.widget.sealed]));
    ok(devWin.length === 1 && devWin[0][1] && devWin[0][2], 'developer can test an unregistered widget by uploading its file (it runs sealed off): ' + JSON.stringify(devWin));
    // Settings, with Advanced beside the list, covers the Playground. Close it first.
    await page.click('#settings .level-1 [data-close]');
    await page.waitForFunction(() => !document.getElementById('settings').classList.contains('open'), null, { timeout: 2000 });
    await btn('Board21.window.close'); await page.waitForTimeout(400);
    ok(!(await page.evaluate(ik => window.__board21.state.wins.has(ik), ik)), 'close() from the widget closes its window');

    // ---- standalone widget
    const sp = await ctx.newPage();
    const t0 = Date.now();
    await sp.goto(BASE + 'widgets/timer/index.html#b21-bare'); await sp.waitForFunction(() => window.Board21 && Board21.context, null, { timeout: 3000 });
    ok(await sp.evaluate(() => Board21.context.standalone === true && !document.getElementById('b21-dev')) && Date.now() - t0 < 2500, 'with #b21-bare a widget runs on its own, at once');
    // On 21Board's site, the widget on its own loads Inter. With the SDK from another site (an AI tool's preview), it
    // uses the device's font and fetches nothing.
    const interFaces = () => Array.from(document.fonts).filter(f => f.family.replace(/"/g, '') === 'Inter').map(f => f.status);
    ok(await eventually(async () => (await sp.evaluate(interFaces)).includes('loaded')) && /^"?Inter"?,/.test(await sp.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--b21-font').trim())),
      `on 21Board’s site a widget on its own loads Inter, first in --b21-font (${await sp.evaluate(interFaces)})`);
    {
      const xp = await ctx.newPage(), xFonts = [], xErr = [];
      xp.on('request', r => { if (r.url().includes('/fonts/')) xFonts.push(r.url()); });
      xp.on('console', m => { if (m.type() === 'error' && /font|woff2|CORS/i.test(m.text())) xErr.push(m.text().slice(0, 120)); });
      await xp.goto(BASE.replace('127.0.0.1', 'localhost') + '__dev/widget.html#b21-bare'); await xp.waitForFunction(() => window.Board21 && Board21.context, null, { timeout: 3000 }); await xp.waitForTimeout(600);
      ok(!(await xp.evaluate(interFaces)).length && !xFonts.length && !xErr.length, `with the SDK from another site it has no Inter face, asks for no font, and logs no font error (${xFonts.length} asked${xErr.length ? ': ' + xErr.join(' | ') : ''})`);
      await xp.close();
    }
    // ---- The Timer's words: its chips, their names, and its buttons' names, in English and in Russian, each as its
    // words.js has them (wordsOf).
    const timerWords = p => p.evaluate(() => {
      const chips = [...document.querySelectorAll('#chips button[data-min]')];   // (the presets, before the dial pad)
      return { html: document.documentElement.lang, chips: chips.map(b => b.textContent).join(), names: chips.map(b => b.getAttribute('aria-label')).join(), spill: chips.filter(b => b.scrollWidth > b.clientWidth).map(b => b.textContent),
        shown: chips.filter(b => b.offsetParent).map(b => [+b.dataset.min, b.textContent]),
        buttons: ['go', 'reset', 'plus'].map(id => document.getElementById(id).getAttribute('aria-label')).join(), words: Board21.__words() };
    });
    const MINS = [1, 2, 3, 5, 10, 15], NUMBERS = MINS.join();
    const timerIn = lang => { const w = wordsOf('timer', lang);
      return { chips: MINS.map(n => w.t('chip.min', { n })).join(), names: MINS.map(n => w.t('chip.label', { n })).join(), buttons: ['b21.start', 'b21.reset', 'plus'].map(k => w.t(k)).join(), pause: w.t('b21.pause'), plus: w.t('plus'), word: n => w.t('chip.min', { n }) }; };
    // The chips shown in a small window: all words or all bare numbers, with 1 and 5 among them (others may step aside).
    const alike = (tw, W) => tw.shown.length >= 2 && [1, 5].every(n => tw.shown.some(([m]) => m === n)) && (tw.shown.every(([n, t]) => t === W.word(n)) || tw.shown.every(([n, t]) => t === String(n)));
    const EN = timerIn('en'), RU = timerIn('ru'), ES = timerIn('es');
    const clean = w => !!w && !w.missing.length && !w.fallback.length;
    let tw = await timerWords(sp);
    ok(tw.html === 'en-US' && tw.chips === EN.chips && tw.names === EN.names && tw.buttons === EN.buttons && clean(tw.words),
      `the Timer on its own, in English: its chips, their names, and its buttons (${JSON.stringify(tw)})`);
    await sp.setViewportSize({ width: 300, height: 240 }); await sp.waitForTimeout(200);
    tw = await timerWords(sp);
    ok(alike(tw, EN) && !tw.spill.length && tw.names === EN.names, `at 300 × 240 the English chips are all words or all numbers, with their names (${JSON.stringify(tw.shown)})`);
    await sp.setViewportSize({ width: 1400, height: 860 });
    await sp.click('#go'); await sp.waitForTimeout(300); await sp.reload(); await sp.waitForTimeout(500);
    ok(await sp.evaluate(() => (JSON.parse(localStorage.getItem('21board:standalone:timer')) || {}).data.endsAt > 0), 'standalone save persists to localStorage (by widget id)');
    await sp.evaluate(() => localStorage.removeItem('21board:standalone:timer'));   // (so the Timers below start stopped)
    const own = async (url, w, h) => {
      const p = await ctx.newPage();
      p.on('pageerror', e => errors.push(url + ': ' + e.message));
      await p.setViewportSize({ width: w, height: h });
      await p.goto(BASE + url); await p.waitForFunction(() => window.Board21 && Board21.context, null, { timeout: 3000 }); await p.waitForTimeout(150);
      return p;
    };
    const rp = await own('widgets/timer/index.html#b21-bare&b21-lang=ru', 520, 360);
    tw = await timerWords(rp);
    ok(tw.html === 'ru-RU' && tw.buttons === RU.buttons && tw.chips === RU.chips && tw.names === RU.names && clean(tw.words),
      `with #b21-lang=ru the Timer is in Russian: its buttons, chips, and their names (${JSON.stringify(tw)})`);
    await rp.click('#go'); await rp.waitForTimeout(300);
    const ru = await rp.evaluate(() => ({ go: document.getElementById('go').getAttribute('aria-label'), n: Board21.format.number(1234.5),
      times: [[9, 5], [15, 5], [17, 0], [20, 5], [12, 0]].map(([h, m]) => Board21.format.date(new Date(2026, 10, 27, h, m), { hour: 'numeric', minute: '2-digit' }).replace(/[  ]/g, ' ')).join(), words: Board21.__words() }));
    ok(ru.go === RU.pause && ru.times === '9:05 утра,3:05 дня,5:00 вечера,8:05 вечера,12:00 дня' && ru.n === '1,234.5' && clean(ru.words), `a tap names it ${RU.pause}; times of day in words, and numbers in English form (${JSON.stringify(ru)})`);
    // The chip fallback, at 300 × 240: the words if they fit, else the bare numbers, all alike, names kept. Then
    // words three times as long, so they spill whatever the words file holds; then the real words again at 520 × 360.
    // (Reset first: the chips show only while it's set.)
    await rp.click('#reset'); await rp.waitForTimeout(200);
    await rp.setViewportSize({ width: 300, height: 240 }); await rp.waitForTimeout(200);
    const small = await timerWords(rp);
    await rp.evaluate(() => { Board21.words({ window: { 'chip.min': { en: '{n} minutes long', es: '{n} minutos largos', ru: '{n} долгих минут', uk: '{n} довгих хвилин' } } }); dispatchEvent(new Event('resize')); });
    await rp.waitForTimeout(100);
    const long = await timerWords(rp);
    await rp.evaluate(row => { Board21.words({ window: { 'chip.min': row } }); }, wordsOf('timer', 'ru').table.window['chip.min']);
    await rp.setViewportSize({ width: 520, height: 360 }); await rp.waitForTimeout(200);
    tw = await timerWords(rp);
    ok(alike(small, RU) && !small.spill.length && small.names === RU.names && alike(long, { word: () => '' }) && !long.spill.length && long.names === RU.names && tw.chips === RU.chips,
      `at 300 × 240 chips whose words spill show their bare numbers, all alike, with the same names; at 520 × 360 the words come back (${JSON.stringify(small.shown)}; ${JSON.stringify(long.shown)}; ${tw.chips})`);
    // A frame the board names for Spanish: the SDK reads the language from the name, before the board says anything.
    await rp.evaluate(() => { const fr = document.createElement('iframe'); fr.name = 'b21-board:timer:1;es'; fr.src = 'index.html'; fr.style.cssText = 'position:fixed;left:0;top:0;width:520px;height:360px;border:0'; document.body.append(fr); });
    await rp.waitForFunction(() => { try { const w = document.querySelector('iframe').contentWindow; return !!w.Board21 && w.document.readyState !== 'loading'; } catch (e) { return false; } }, null, { timeout: 3000 });
    const es = await rp.evaluate(() => { const fr = document.querySelector('iframe'), w = fr.contentWindow, d = w.document;
      const r = { language: w.Board21.language, context: w.Board21.context, plus: d.getElementById('plus').getAttribute('aria-label'), chips: [...d.querySelectorAll('#chips button[data-min]')].map(b => b.textContent).join() }; fr.remove(); return r; });
    ok(es.language === 'es' && es.context === null && es.plus === ES.plus && es.chips === ES.chips, `a frame named b21-board:timer:1;es is in Spanish before the board says anything (${JSON.stringify(es)})`);
    await rp.close();
    // Opened straight at a small size, the chips fit at once, as after a resize: the first fit waits for the window's font.
    for (const [w, h] of [[300, 400], [300, 240]]) {
      const p = await own('widgets/timer/index.html#b21-bare&b21-lang=ru', w, h);
      const atLoad = await timerWords(p);
      await p.evaluate(() => dispatchEvent(new Event('resize'))); await p.waitForTimeout(100);
      const after = await timerWords(p);
      ok(!atLoad.spill.length && atLoad.chips === after.chips, `the Russian Timer opened at ${w} × ${h}: its chips fit at once (${atLoad.chips} | ${JSON.stringify(atLoad.spill)}; after a resize ${after.chips})`);
      await p.close();
    }
    const TL = wordsOf('traffic-light', 'uk');
    const up = await own('widgets/traffic-light/index.html#b21-bare&b21-lang=uk', 170, 380);
    const uk = await up.evaluate(() => ({ html: document.documentElement.lang, names: [...document.querySelectorAll('.lamp')].map(b => b.getAttribute('aria-label')).join() }));
    ok(uk.html === 'uk-UA' && uk.names === ['red', 'yellow', 'green'].map(k => TL.t(k)).join(), `the Traffic Light in Ukrainian names its lamps (${JSON.stringify(uk)})`);
    await up.close();
    // A page of a developer's own, written in Spanish: its <html lang> stays while the window is English. In another
    // language the window's wins. And data-t words go in as the page loads, so English never shows while a slow script
    // holds back DOMContentLoaded.
    let letGo; const slow = new Promise(r => { letGo = r; });
    await ctx.route(BASE + '__test/slow.js', async r => { await slow; await r.fulfill({ contentType: 'text/javascript', body: '' }).catch(() => {}); });
    await ctx.route(BASE + '__test/own.html', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><html lang="es"><head><meta charset="utf-8"><script src="../sdk/board21.js"></script>
<script>Board21.words({ window: { hello: { en: 'Hello there', es: 'Hola', ru: 'Привет', uk: 'Привіт' } } });</script></head>
<body><p id="p" data-t="hello" data-t-title="hello" title="Hello there">Hello there</p><script src="slow.js"></script></body></html>` }));
    const ep = await ctx.newPage();
    ep.on('pageerror', e => errors.push('own.html: ' + e.message));
    const loading = ep.goto(BASE + '__test/own.html#b21-bare&b21-lang=uk').catch(() => {});
    await ep.waitForFunction(() => !!document.getElementById('p'), null, { timeout: 3000 });
    const early = await ep.evaluate(() => ({ state: document.readyState, text: document.getElementById('p').textContent, title: document.getElementById('p').title, html: document.documentElement.lang }));
    letGo(); await loading;
    ok(early.state === 'loading' && early.text === 'Привіт' && early.title === 'Привіт' && early.html === 'uk-UA', `data-t words go in as the page loads, before DOMContentLoaded (${JSON.stringify(early)})`);
    await ep.goto(BASE + '__test/own.html#b21-bare'); await ep.reload(); await ep.waitForFunction(() => window.Board21 && Board21.context, null, { timeout: 3000 });
    const mine = await ep.evaluate(() => [document.documentElement.lang, document.documentElement.getAttribute('translate')]);
    ok(mine.join() === 'es,no', `a page written in Spanish keeps <html lang="es"> while its window is English (${mine})`);
    await ep.close(); await ctx.unroute(BASE + '__test/slow.js'); await ctx.unroute(BASE + '__test/own.html');
    // The pseudo language: every word from the table, so English left over or a word cut off shows.
    const audit = async (p, what) => {
      const a = await p.evaluate(() => ({ html: document.documentElement.lang, audit: Board21.__audit(), words: Board21.__words() }));
      ok(a.html === 'en-XA' && !a.audit.missed.length && !a.audit.cut.length && clean(a.words), `${what} in the pseudo language: no English left, and nothing cut off (${JSON.stringify(a)})`);
    };
    const qp = await own('widgets/timer/index.html#b21-bare&b21-lang=qps', 380, 260);
    await audit(qp, 'the Timer at 380 × 260');
    await qp.setViewportSize({ width: 300, height: 240 }); await qp.waitForTimeout(200);
    await audit(qp, 'the Timer at 300 × 240');
    await qp.close();
    const ql = await own('widgets/traffic-light/index.html#b21-bare&b21-lang=qps', 170, 380);
    await audit(ql, 'the Traffic Light at 170 × 380');
    await ql.close();
    // The audit still finds words cut off, and only those: not a screen reader's text clipped to nothing, a box trimmed to
    // its capitals, letters that reach past a tight line, digits, or a list that scrolls.
    await ctx.route(BASE + '__test/audit.html', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><script src="../sdk/board21.js"></script></head>
<body style="margin:0;font:16px sans-serif">
<button id="wide" style="width:40px;overflow:hidden;white-space:nowrap">Start the timer now</button>
<div id="tall" style="width:60px;height:20px;line-height:20px">Start the timer now</div>
<span style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap">Stopped at 1 minute</span>
<span style="display:inline-block;text-box:trim-both cap alphabetic">Lap</span>
<span style="display:inline-block;font-size:40px;line-height:1">вечера</span>
<div style="width:20px;overflow:hidden">12:00:00</div>
<ol style="position:fixed;left:0;right:0;bottom:0;height:40px;overflow:auto;margin:0">${Array.from({ length: 9 }, (_, i) => `<li>Row ${i + 1}</li>`).join('')}</ol>
</body></html>` }));
    const ap = await own('__test/audit.html#b21-bare', 400, 300);
    const cut = await ap.evaluate(() => Board21.__audit().cut);
    ok(JSON.stringify(cut.map(c => c.split(' ')[0]).sort()) === '["button#wide","div#tall"]', `the audit names the two words really cut off, and nothing else (${JSON.stringify(cut)})`);
    await ap.close(); await ctx.unroute(BASE + '__test/audit.html');

    // ---- phone width: no horizontal overflow of the panel
    const ph = await browser.newContext({ viewport: { width: 375, height: 700 }, hasTouch: true });
    const pp = await ph.newPage(); await pp.goto(BASE + ''); await pp.waitForTimeout(500); await freeBoard(pp);
    await pp.click('.picker-btn.right'); await pp.waitForTimeout(250);
    const pb = await pp.locator('#panel').boundingBox();
    ok(pb.x >= 0 && pb.x + pb.width <= 375, `panel fits at phone width (${Math.round(pb.x)}..${Math.round(pb.x + pb.width)})`);
    await pp.screenshot({ path: OUT + '41-phone-panel.png' });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));

    // ---- A device from before Upload file… was the only way: its settings still list a widget added by its path
    // on the site (settings.devWidgets), and that widget's window is open, with content.
    {
      const oc = await browser.newContext({ viewport: { width: 1400, height: 860 }, serviceWorkers: 'block' });   // (every request is seen below)
      const op = await oc.newPage(), oerr = [], asked = [];
      op.on('pageerror', e => oerr.push(e.message));
      op.on('request', r => asked.push(r.url()));
      await op.goto(BASE); await op.waitForTimeout(600);
      await op.goto(BASE + 'icons/icon-192.png');   // (the board isn't running while its records are written)
      await op.evaluate(() => new Promise((res, rej) => {
        const o = indexedDB.open('21Board');
        o.onerror = () => rej(o.error);
        o.onsuccess = () => {
          const t = o.result.transaction('records', 'readwrite'), s = t.objectStore('records'), at = Date.now();
          const rec = (key, type, value) => s.put({ key, type, rev: at, updatedAt: at, by: 'older-release', value });
          rec('settings', 'settings', { theme: 'light', devMode: true, devWidgets: [{ id: 'dev-widgets-template', name: 'Template (test)', entry: 'widgets/_template/index.html' }], activeBoard: 1, boards: [1] });
          rec('inst:1:dev-widgets-template:1', 'inst', { widgetId: 'dev-widgets-template', n: 1, open: true, rect: { x: 40, y: 40, w: 400, h: 340 }, z: 1, maximized: false, createdAt: at });
          rec('data:1:dev-widgets-template:1', 'data', { text: 'from the older release' });
          t.oncomplete = () => { o.result.close(); res(); };
          t.onerror = () => rej(t.error);
        };
      }));
      asked.length = 0;
      await op.goto(BASE); await op.waitForFunction(() => window.__board21 && window.__board21.store.loaded); await op.waitForTimeout(1200);
      const st = await op.evaluate(() => { const b = window.__board21, s = b.state; return { listed: b.catalog().some(a => a.id === 'dev-widgets-template'), win: s.wins.has('dev-widgets-template:1') || !!document.querySelector('.win[data-ikey^="dev-"]'),
        opened: !!b.openWidget('dev-widgets-template'), kept: 'devWidgets' in s.settings, devMode: s.settings.devMode, inst: s.insts.has('dev-widgets-template:1') }; });
      await op.click('.picker-btn.left'); await op.waitForTimeout(200);
      const inPicker = await op.locator('[data-widget="dev-widgets-template"]').count() + await op.locator('#panel', { hasText: 'Template (test)' }).count();
      await op.keyboard.press('Escape');
      ok(!st.listed && !inPicker && !st.win && !st.opened && !asked.some(u => u.includes('widgets/_template/')) && !st.kept && st.devMode,
        `an older board’s widget added by its path isn’t in the catalog or the Widget Picker (Developer mode on), doesn’t open (its page isn’t even asked for), and the list is dropped (${JSON.stringify(st)})`);
      // Its window is kept like any window whose widget isn't installed: Settings lists it, to delete.
      await openSettings(op, ['saved']);
      const row = op.locator('#settings .inst', { has: op.locator('[data-act="inst-delete"][data-val="dev-widgets-template:1"]') });
      ok(st.inst && /dev-widgets-template 1\s*Widget not installed/.test(await row.innerText().catch(() => '')) && await row.locator('[data-act="inst-open"]').count() === 0 &&
        await op.locator('#settings [data-act="dev-remove"]').count() === 0, 'its window is listed in Settings as Widget not installed (with Delete, no Open), and not under Test a widget');
      await op.click('#settings [data-act="theme"][data-val="dark"]'); await op.waitForTimeout(400);
      const stored = () => op.evaluate(() => new Promise((res, rej) => { const o = indexedDB.open('21Board'); o.onerror = () => rej(o.error); o.onsuccess = () => { const q = o.result.transaction('records').objectStore('records').getAll(); q.onsuccess = () => { o.result.close(); res(Object.fromEntries(q.result.map(r => [r.key, r.value]))); }; }; }));
      let recs = await stored();
      const exp = JSON.stringify(await op.evaluate(() => window.__board21.buildExport('full')));
      ok(recs.settings.theme === 'dark' && !('devWidgets' in recs.settings) && !exp.includes('devWidgets') && !exp.includes('_template'),
        'the next time the settings are saved, the old list is left out (exports never carried it)');
      await row.locator('[data-act="inst-delete"]').click(); await op.waitForTimeout(200);
      await op.locator('#modal.open .btn', { hasText: /^Delete$/ }).click(); await op.waitForTimeout(600);
      recs = await stored();
      ok(!('inst:1:dev-widgets-template:1' in recs) && !('data:1:dev-widgets-template:1' in recs) && await op.evaluate(() => !window.__board21.state.insts.has('dev-widgets-template:1')),
        'and Delete there removes the window and its content');
      await op.reload(); await op.waitForFunction(() => window.__board21 && window.__board21.store.loaded); await op.waitForTimeout(500);
      ok(await op.evaluate(() => { const b = window.__board21, s = b.state; return !b.catalog().some(a => a.dev) && !s.wins.size && !s.insts.has('dev-widgets-template:1') && !('devWidgets' in s.settings); }),
        'after a reload nothing of it comes back');
      if (oerr.length) ok(false, 'no page errors on the older board: ' + oerr.join(' | '));
      await oc.close();
    }

    // ---- A device that had Developer mode on, with a window of each widget since taken out of the registry (a timer
    // running among them) and a pin of one, open on the page, beside a Notes pin.
    {
      const GONE = ['timer-old', 'task-timer-old', 'first-then-board-old'];
      const oc = await browser.newContext({ viewport: { width: 1400, height: 860 } });
      const op = await oc.newPage(), oerr = [];
      op.on('pageerror', e => oerr.push(e.message));
      await op.goto(BASE); await boardUp(op);
      const b = await op.evaluate(() => window.__board21.state.boardId), at = Date.now();
      const was = { duration: 300000, remaining: 300000, endsAt: at + 4000 };
      await op.goto(BASE + 'icons/icon-192.png');   // (the board isn't running while its records are written)
      await op.evaluate(([b, at, GONE, was]) => new Promise((res, rej) => {
        const o = indexedDB.open('21Board');
        o.onerror = () => rej(o.error);
        o.onsuccess = () => {
          const t = o.result.transaction('records', 'readwrite'), s = t.objectStore('records');
          const rec = (key, value) => s.put({ key, type: key.split(':')[0], rev: at, updatedAt: at, by: 'older-release', value });
          const g = s.get('settings');
          g.onsuccess = () => s.put(Object.assign({}, g.result, { value: Object.assign({}, g.result.value, { devMode: true }) }));
          GONE.forEach((id, k) => rec(`inst:${b}:${id}:1`, { widgetId: id, n: 1, open: true, rect: { x: 40 + k * 440, y: 60, w: 420, h: 360 }, z: k + 1, maximized: false, createdAt: at + k, wid: `${id}@${at + k}` }));
          rec(`data:${b}:timer-old:1`, was);
          rec(`conf:${b}:timer-old:1`, { sound: 'chime', warn: 1 });
          rec(`data:${b}:task-timer-old:1`, { tasks: [{ emoji: '📖', name: '📖 Reading', minutes: 10, color: '#4f8ef7' }], activeIndex: 0, secondsLeft: 600, running: true, endsAt: at + 600000, alarm: false });
          rec(`data:${b}:first-then-board-old:1`, { first: { id: 'reading', label: 'Reading' }, then: { id: 'recess', label: 'Recess' } });
          const pin = (id, n, name, k) => rec(`pin:${id}:${n}`, { widgetId: id, n, wid: `${id}@${at + k}`, name, rect: { x: 0, y: 0, w: 420, h: 400 }, open: false, z: 0, maximized: false, createdAt: at + k });
          pin('task-timer-old', 1, 'Morning plan', 10); pin('notes', 1, 'Reminders', 11);
          rec(`inst:${b}:task-timer-old:1000`, { widgetId: 'task-timer-old', n: 1000, open: true, rect: { x: 60, y: 440, w: 420, h: 400 }, z: 4, maximized: false, createdAt: at + 12, wid: `task-timer-old@${at + 12}`, pin: `task-timer-old@${at + 10}` });
          t.oncomplete = () => { o.result.close(); res(); };
          t.onerror = () => rej(t.error);
        };
      }), [b, at, GONE, was]);
      await op.goto(BASE); await boardUp(op); await op.waitForTimeout(500);
      const st = await op.evaluate(GONE => { const s = window.__board21.state;
        return { dev: s.settings.devMode, kept: GONE.map(id => id + ':1').concat('task-timer-old:1000').filter(k => s.insts.has(k)),
          shown: GONE.filter(id => Array.from(s.wins.keys()).some(k => k.startsWith(id + ':')) || document.querySelector(`.win[data-ikey^="${id}:"]`)) }; }, GONE);
      ok(st.dev && st.kept.length === 4 && !st.shown.length, `their windows are kept but not shown on the board (${JSON.stringify(st)})`);
      await op.click('.picker-btn.left'); await op.waitForSelector('#panel.open');
      const pk = await op.evaluate(() => ({ pins: Array.from(document.querySelectorAll('#panel .pin-tile'), t => t.getAttribute('aria-label')), counted: window.__board21.pins.shown().length }));
      ok(pk.pins.join() === 'Reminders' && pk.counted === 1, `the Widget Picker opens: its Pinned section leaves the removed widget’s pin out, and doesn’t count it (${JSON.stringify(pk)})`);
      await op.keyboard.press('Escape'); await op.waitForTimeout(200);
      const vid = await op.evaluate(() => window.__board21.history.save('With removed widgets'));
      await openSettings(op, ['saved']);
      const rows = () => op.$$eval('#grp-saved .inst', els => els.map(e => ({ text: e.innerText.replace(/\s+/g, ' ').trim(), del: (e.querySelector('[data-act="inst-delete"]') || {}).dataset?.val || '', open: !!e.querySelector('[data-act="inst-open"]') })));
      let list = await rows();
      ok(GONE.every(id => list.some(r => r.del === id + ':1' && r.text === `${id} 1 Widget not installed` && !r.open)) && list.some(r => r.text === 'Morning plan Widget not installed' && !r.del && !r.open) && list.length === 4,
        `Settings › This page › Windows lists each as Widget not installed, with Delete and no Open, and the pin’s window by the pin’s name, with neither (${JSON.stringify(list)})`);
      // Delete, then Undo: it's back as it was, still not shown.
      const keys = async () => (await op.evaluate(async () => (await window.__board21.store.getAll()).map(r => r.key))).filter(k => k.includes(':timer-old:')).sort();
      const had = await keys();
      await op.click('#grp-saved [data-act="inst-delete"][data-val="timer-old:1"]'); await op.waitForTimeout(200);
      await op.locator('#modal.open .btn', { hasText: /^Delete$/ }).click(); await op.waitForTimeout(600);
      list = await rows();
      const gone = await keys();
      ok(had.length === 3 && !list.some(r => r.del === 'timer-old:1') && list.filter(r => r.del).length === 2 && !gone.length,
        `Delete takes one out of the list and out of storage (${JSON.stringify(list.map(r => r.text))}; ${JSON.stringify(had)} → ${JSON.stringify(gone)})`);
      await op.locator('.toast', { hasText: 'Deleted timer-old 1' }).locator('button', { hasText: 'Undo' }).click(); await op.waitForTimeout(1500);
      await openSettings(op, ['saved']); list = await rows();
      const back = { keys: await keys(), data: await op.evaluate(() => window.__board21.state.data.get('timer-old:1')), shown: await op.evaluate(() => window.__board21.state.wins.has('timer-old:1')) };
      ok(list.some(r => r.del === 'timer-old:1' && r.text === 'timer-old 1 Widget not installed') && back.keys.join() === had.join() && JSON.stringify(back.data) === JSON.stringify(was) && !back.shown,
        `Undo brings it back as it was, still not shown (${JSON.stringify(back)})`);
      await op.click('#settings [data-act="hist-open"]'); await op.waitForSelector('#history.open .hist-row');
      await op.locator(`#history .hist-row[data-val="${vid}"]`).click(); await op.waitForSelector('#history-detail.open .inst');
      const hist = await op.$$eval('#history-detail.open .inst', els => els.map(e => [e.querySelector('b').textContent, e.querySelector('.meta span').textContent, e.querySelector('.pill').textContent]));
      ok(GONE.every(id => hist.some(([n]) => n === `${id} 1`)) && hist.every(([, x]) => x === 'Widget not installed'),
        `Board history’s version of the page lists them, each as Widget not installed (${hist.map(r => r.join(' · ')).join(' | ')})`);
      if (oerr.length) ok(false, 'no page errors on that board: ' + oerr.join(' | '));
      await oc.close();
    }
  }],
  ['SDK Playground: every call and event the SDK has, run with your own values (save and load, a menu from JSON with a heading and a checkmark, title, minimum size), bad JSON, copy as code, live state, the palette (theme, Custom… accent), the log (timestamps, pretty JSON, filter, pause, clear, copy), the smallest window, the keyboard', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 860 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    const ik = 'sdk-playground:1';
    const open = async () => {
      await page.evaluate(() => window.__board21.openWidget('sdk-playground'));
      await eventually(() => page.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, ik));
      await page.evaluate(ik => window.__board21.setRect(ik, { x: 300, y: 40, w: 720, h: 560 }), ik);
    };
    await open();
    const f = page.frameLocator(`.win[data-ikey="${ik}"] iframe`);
    const F = (fn, arg) => f.locator('html').evaluate(fn, arg);
    ok(await f.locator('[data-call="Board21.save"]').waitFor({ timeout: 5000 }).then(() => true, () => false), 'the Playground lists its calls');
    // Copying: what the Playground hands the clipboard.
    const stubClipboard = () => F(() => { window.__copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__copied.push(t); return Promise.resolve(); } } }); });
    await stubClipboard();
    const copied = () => F(() => window.__copied.slice());
    const tab = async t => { const b = f.locator(`[role="tab"][data-tab="${t}"]`); if (await b.isVisible()) await b.click(); };
    const call = name => f.locator(`[data-call="${name}"]`);
    // A call's values: its inputs, boxes and lists by their data-arg, or one of its ready examples.
    const setArgs = async (name, args = {}) => {
      for (const [k, v] of Object.entries(args)) {
        if (k === 'example') { await call(name).locator(`[data-example="${v}"]`).click(); continue; }
        const el = call(name).locator(`[data-arg="${k}"]`);
        if (await el.evaluate(e => e.tagName === 'SELECT')) await el.selectOption(String(v)); else await el.fill(String(v));
      }
    };
    const run = async (name, args) => { await tab('calls'); await setArgs(name, args); await call(name).locator('.run').click(); await page.waitForTimeout(300); };
    const result = name => call(name).locator('.result').textContent();
    const data = () => page.evaluate(ik => window.__board21.state.data.get(ik), ik);
    const disp = () => page.evaluate(ik => Object.assign({}, window.__board21.state.wins.get(ik).disp), ik);
    const doc = fs.readFileSync(path.join(ROOT, 'docs', 'WIDGET-SDK.md'), 'utf8');
    const between = (a, b) => { const i = doc.indexOf(a); return doc.slice(i, doc.indexOf(b, i)); };

    // ---- P1. Everything the SDK has and the guide documents: calls, events, the context and window info, menu items.
    const api = between('## API reference', '## Content vs. config');
    const calls = new Set(api.match(/Board21\.(?:window\.|menu\.|format\.|live\.)?[A-Za-z]+/g));
    for (const row of api.split('\n').filter(l => /^\| `Board21\./.test(l))) {   // (`Board21.window.maximize()` / `restore()`)
      const cell = row.split('|')[1], pre = /`(Board21\.(?:window\.|menu\.|format\.|live\.)?)/.exec(cell)[1];
      for (const m of cell.matchAll(/`([A-Za-z]+)\(/g)) calls.add(pre + m[1]);
    }
    const live = await F(() => [].concat(Object.keys(Board21).filter(k => k !== 'window' && k !== 'menu' && k !== 'format' && k !== 'live').map(k => 'Board21.' + k), Object.keys(Board21.live).filter(k => typeof Board21.live[k] === 'function' && k !== 'file').map(k => 'Board21.live.' + k),   // (file: the Player's own)
     
      Object.keys(Board21.window).map(k => 'Board21.window.' + k), Object.keys(Board21.menu).map(k => 'Board21.menu.' + k), Object.keys(Board21.format || {}).map(k => 'Board21.format.' + k)));
    live.forEach(c => calls.add(c));
    for (const c of ['Board21.live', 'Board21.live.on', 'Board21.live.lead']) calls.delete(c);   // (values, not calls)
    const shown = await F(() => [...document.querySelectorAll('[data-call]')].filter(c => c.querySelector('.run') && c.querySelector('.code') && c.querySelector('.copy')).map(c => c.dataset.call));
    let missing = [...calls].filter(c => !shown.includes(c));
    ok(calls.size >= 27 && !missing.length, `every call the SDK has and the guide documents is there, with its code, Copy and Run (${calls.size} calls${missing.length ? '; missing: ' + missing.join(', ') : ''})`);
    const groups = await F(() => [...document.querySelectorAll('.group')].map(g => [g.querySelector('h2').textContent.trim(), g.querySelectorAll('[data-call]').length]));
    ok(groups.length >= 5 && groups.every(([n, c]) => n && n.length <= 12 && c > 0), `in short groups (${groups.map(g => g.join(' ')).join(', ')})`);
    const events = [...new Set(between('### Events', '### Other').split('\n').filter(l => /^\| `/.test(l)).flatMap(l => [...l.split('|')[1].matchAll(/`([a-z]+)`/g)].map(m => m[1])))];
    const evs = await F(() => ({ filter: [...document.querySelectorAll('#filter option')].map(o => o.value),
      on: [...document.querySelectorAll('[data-call="Board21.on"] [data-arg="event"] option')].map(o => o.value),
      off: [...document.querySelectorAll('[data-call="Board21.off"] [data-arg="event"] option')].map(o => o.value) }));
    missing = events.filter(e => !evs.filter.includes(e) || !evs.on.includes(e) || !evs.off.includes(e));
    ok(events.length >= 12 && !missing.length, `every event (${events.join(', ')}) can be shown in the log, and turned on and off${missing.length ? '; missing: ' + missing.join(', ') : ''}`);
    const ctxDoc = between('The **context**:', '### Saving');
    const ctxKeys = [...ctxDoc.matchAll(/^\s+([a-zA-Z]+):/gm)].map(m => m[1]);
    const winKeys = /window: \{ ([^}]+) \}/.exec(ctxDoc)[1].split(',').map(s => s.trim());
    const st0 = await F(() => ({ keys: [...document.querySelectorAll('#state [data-key]')].map(e => e.dataset.key), wkeys: [...document.querySelectorAll('#state [data-wkey]')].map(e => e.dataset.wkey) }));
    missing = ctxKeys.filter(k => !st0.keys.includes(k)).concat(winKeys.filter(k => !st0.wkeys.includes(k)).map(k => 'window.' + k));
    ok(ctxKeys.length >= 15 && ctxKeys.includes('kiosk') && winKeys.includes('zoom') && winKeys.includes('corners') && !missing.length,
      `State shows every key of the context (${ctxKeys.length}) and of window info (${winKeys.join(', ')})${missing.length ? '; missing: ' + missing.join(', ') : ''}`);
    const menuDoc = between('### Window menu', '### Events');
    const itemKeys = [...new Set([...menuDoc.split('```').filter((b, i) => i % 2).join('\n').matchAll(/\b([a-z]+): /g)].map(m => m[1]))];
    const exNames = await call('Board21.menu.set').locator('[data-example]').evaluateAll(b => b.map(e => e.dataset.example));
    const used = new Set();
    for (const n of exNames) {
      await setArgs('Board21.menu.set', { example: n });
      const walk = v => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') for (const k of Object.keys(v)) { used.add(k); walk(v[k]); } };
      walk(JSON.parse(await call('Board21.menu.set').locator('[data-arg="items"]').inputValue()));
    }
    missing = itemKeys.filter(k => !used.has(k));
    ok(['checkmarks', 'heading', 'swatches'].every(n => exNames.includes(n)) && itemKeys.length >= 9 && !missing.length,
      `the menu's ready examples (${exNames.join(', ')}) use every option a menu item has (${itemKeys.join(', ')})${missing.length ? '; missing: ' + missing.join(', ') : ''}`);
    const labels = await F(() => [...document.querySelectorAll('.arg > span')].map(s => [s.textContent, getComputedStyle(s).fontFamily]));
    ok(labels.length >= 8 && labels.every(([t, ff]) => /monospace/.test(ff) && /^[a-z]+\b/.test(t)), `each box is labeled with the call’s parameter name, in the font of the code (${labels.map(l => l[0]).join(', ')})`);

    // ---- P2. Your own values: save and load, a menu from JSON with a heading and a checkmark, the title, a minimum size.
    await run('Board21.save', { data: '{"n": 42, "names": ["Ana", "Ben"]}' });
    ok(JSON.stringify(await data()) === '{"n":42,"names":["Ana","Ben"]}', `save() saves the JSON typed (${JSON.stringify(await data())})`);
    await run('Board21.load');
    const loaded = await result('Board21.load');
    ok((() => { try { return JSON.stringify(JSON.parse(loaded)) === '{"n":42,"names":["Ana","Ben"]}'; } catch (e) { return false; } })(), `and load() gives it back (${loaded})`);
    await page.evaluate(ik => window.__board21.closeWin(ik), ik); await page.waitForTimeout(300);
    ok(await page.locator('#toasts .toast', { hasText: 'SDK Playground got beforeclose.' }).count() === 1, 'as it closes, the log’s beforeclose handler says so on the board');
    await open(); await f.locator('[data-call="Board21.load"]').waitFor(); await stubClipboard();
    await run('Board21.load');
    ok((await result('Board21.load').catch(() => '')).replace(/\s/g, '') === '{"n":42,"names":["Ana","Ben"]}', 'closed and opened again, load() still gives it back');
    const items = [{ heading: true, label: 'Size' }, { id: 'size:s', label: 'Small', checked: true }, { id: 'size:b', label: 'Big', checked: false }];
    await run('Board21.menu.set', { items: JSON.stringify(items, null, 2) });
    const mi = await page.evaluate(ik => window.__board21.state.wins.get(ik).menuItems, ik);
    ok(mi.length === 3 && mi[0].heading && mi[0].label === 'Size' && mi[1].checked === true && mi[2].checked === false, `menu.set() from JSON: a heading and two checkable items (${JSON.stringify(mi)})`);
    await page.click(`.win[data-ikey="${ik}"] .win-label`); await page.waitForTimeout(200);
    const small = page.locator('#menu').getByRole('menuitemcheckbox', { name: 'Small', exact: true });
    ok(await page.locator('#menu .menu-group[aria-label="Size"] .menu-heading').textContent() === 'Size' && await small.getAttribute('aria-checked') === 'true',
      'the window menu shows the heading, and Small with its checkmark');
    await page.locator('#menu').getByRole('menuitemcheckbox', { name: 'Big', exact: true }).click(); await page.waitForTimeout(300);
    ok(await f.locator('#log .entry[data-event="menu"]', { hasText: 'size:b' }).count() === 1, 'tapping Big reaches the Playground’s log');
    await run('Board21.window.setTitle', { text: 'Quiz in 5' });
    ok(await page.locator(`.win[data-ikey="${ik}"] .sub`).textContent() === 'Quiz in 5', 'setTitle() with your own text');
    await page.evaluate(ik => window.__board21.setRect(ik, { x: 300, y: 40, w: 600, h: 480 }), ik); await page.waitForTimeout(300);
    await run('Board21.window.setMinSize', { width: 760, height: 500 }); await page.waitForTimeout(200);
    let d = await disp();
    ok(d.w >= 760 && d.h - 40 >= 500, `setMinSize(760, 500) draws the window at least that big (${d.w} × ${d.h - 40})`);
    await run('Board21.window.setMinSize', { width: '', height: '' }); await page.waitForTimeout(200);
    d = await disp();
    ok(await call('Board21.window.setMinSize').locator('.code').textContent() === 'Board21.window.setMinSize(null, null);' && d.w === 600 && d.h === 480,
      `empty boxes are null: setMinSize(null, null) goes back to the registry’s, and the window to its size (${d.w} × ${d.h - 40})`);

    // ---- Bad JSON says so, kindly, and nothing runs.
    const logCalls = () => f.locator('#log .entry[data-kind="call"]').count();
    const before = JSON.stringify(await data()), n0 = await logCalls();
    await run('Board21.save', { data: '{ count: 1 }' });
    const err = call('Board21.save').locator('.err');
    ok(await err.isVisible() && /^That’s not valid JSON\. .*double quotes/.test(await err.textContent()) && await call('Board21.save').locator('[data-arg="data"]').getAttribute('aria-invalid') === 'true',
      `keys without double quotes: “${await err.textContent().catch(() => '')}”`);
    await run('Board21.save', { data: '{\n  "count": 1,\n}' });
    ok(await err.isVisible() && /^That’s not valid JSON\. Check line 3\.$/.test(await err.textContent()), `a comma too many: “${await err.textContent().catch(() => '')}”`);
    await call('Board21.save').locator('.copy').click(); await page.waitForTimeout(150);
    ok(JSON.stringify(await data()) === before && await logCalls() === n0 && !(await copied()).length && !errors.length, 'nothing is saved, run, logged or copied, and nothing throws');
    await setArgs('Board21.save', { data: '{"count": 2}' }); await page.waitForTimeout(150);
    ok(!(await err.isVisible()) && await call('Board21.save').locator('[data-arg="data"]').getAttribute('aria-invalid') !== 'true', 'the message goes once the JSON is right');
    // Other values the SDK can't use: an empty box where null means nothing, a size of 0 or less, a ratio with a 0,
    // a menu that isn't a list, and curly quotes (an iPad's smart punctuation, or text from a document).
    const refused = [], n2 = await logCalls(), r0 = JSON.stringify(await disp());
    for (const [name, args, msg] of [
      ['Board21.window.setSize', { width: '', height: 320 }, 'Type a number.'],
      ['Board21.window.setSize', { width: -5, height: 0 }, 'Type a number above 0.'],
      ['Board21.window.setAspectRatio', { ratio: '16/0' }, 'Type a ratio like 16/9.'],
      ['Board21.menu.set', { items: '{"id": "a", "label": "A"}' }, 'That’s not a list. Put the items in [ ].'],
      ['Board21.menu.set', { items: '"Hello"' }, 'That’s not a list. Put the items in [ ].'],
      ['Board21.save', { data: '{“count”: 1}' }, 'That’s not valid JSON. Use double quotes around keys and text.']
    ]) {
      await run(name, args);
      const e = call(name).locator('.err'), got = await e.isVisible() ? await e.textContent() : '(no message)';
      if (got !== msg || await call(name).locator('.result').isVisible()) refused.push({ name, args, got, result: await call(name).locator('.result').textContent() });
    }
    ok(!refused.length && await logCalls() === n2 && JSON.stringify(await disp()) === r0 && !errors.length, `what the SDK can’t use says so, and nothing runs${refused.length ? ': ' + JSON.stringify(refused) : ''}`);
    await setArgs('Board21.menu.set', { items: '' });
    ok(await call('Board21.menu.set').locator('.code').textContent() === 'Board21.menu.set([]);', `an empty menu box is an empty list (${await call('Board21.menu.set').locator('.code').textContent()})`);

    // ---- P5. Copy as code: the line shown is what Copy gives, and it makes the very call Run makes.
    await F(() => {
      window.__ran = [];
      const wrap = (o, p) => Object.keys(o).forEach(k => {
        if (typeof o[k] !== 'function') return;
        const fn = o[k];
        o[k] = function (...a) { window.__ran.push([p + k, JSON.parse(JSON.stringify(a))]); return fn.apply(this, a); };
      });
      wrap(Board21, 'Board21.'); wrap(Board21.window, 'Board21.window.'); wrap(Board21.menu, 'Board21.menu.'); wrap(Board21.format || {}, 'Board21.format.');
    });
    const evalCode = text => {
      const out = [];
      const rec = p => new Proxy(function () {}, { get: (t, k) => rec(p + '.' + String(k)), apply: (t, th, a) => { out.push([p, JSON.parse(JSON.stringify(a))]); return Promise.resolve(); } });
      new Function('Board21', 'handler', text)(rec('Board21'), function handler() {});
      return out;
    };
    const cases = [
      ['Board21.save', { data: '{"score": 7, "done": false, "note": "It’s \\"fine\\"\\n", "list": [1, 2.5, null]}' }],
      ['Board21.saveConfig', { config: '{"big": true, "color": "#fef08a"}' }],
      ['Board21.load'], ['Board21.loadConfig'],
      ['Board21.window.setSize', { width: 640, height: 400 }],
      ['Board21.window.setAspectRatio', { ratio: '4:3' }], ['Board21.window.setAspectRatio', { ratio: '' }],
      ['Board21.window.setMinSize', { width: 400, height: '' }], ['Board21.window.setMinSize', { width: '', height: '' }],
      ['Board21.window.setMaxSize', { width: 900, height: '' }], ['Board21.window.setMaxSize', { width: '', height: '' }],
      ['Board21.window.setResizable', { resizable: 'false' }], ['Board21.window.setResizable', { resizable: 'true' }],
      ['Board21.window.setDragFromContent', { on: 'true' }], ['Board21.window.setDragFromContent', { on: 'false' }],
      ['Board21.window.setTitle', { text: 'Ms. O’Neil’s \'class\' \\ 2' }],
      ['Board21.window.getInfo'], ['Board21.window.focus'], ['Board21.window.requestAttention'],
      ['Board21.menu.set', { example: 'swatches' }], ['Board21.menu.set', { example: 'icon' }], ['Board21.menu.clear'],
      ['Board21.toast', { text: 'Done!' }],
      ['Board21.t', { key: 'b21.start' }], ['Board21.format.number', { n: '1234.5' }], ['Board21.words'],
      ['Board21.on', { event: 'resize' }], ['Board21.off', { event: 'resize' }], ['Board21.on', { event: 'resize' }],
      ['Board21.ready']
    ];
    const wrong = [];
    for (const [name, args] of cases) {
      await setArgs(name, args);
      await F(() => { window.__ran = []; window.__copied = []; });
      await call(name).locator('.run').click(); await page.waitForTimeout(200);
      await call(name).locator('.copy').click(); await page.waitForTimeout(100);
      const [ran, cp, code, label] = await Promise.all([F(() => window.__ran.slice()), copied(), call(name).locator('.code').textContent(), call(name).locator('.copy').textContent()]);
      let made = null; try { made = evalCode(cp[0]); } catch (e) { made = 'throws: ' + e.message; }
      if (cp.length !== 1 || cp[0] !== code || !Array.isArray(made) || made.length !== 1 || JSON.stringify(made[0]) !== JSON.stringify(ran[0]) || label !== 'Copied') wrong.push({ name, args, code, copied: cp, ran: ran[0], made, label });
    }
    ok(!wrong.length, `Copy gives the line shown, and that line makes the same call as Run (${cases.length} calls${wrong.length ? '; wrong: ' + JSON.stringify(wrong) : ''})`);
    const reads = await F(() => ['context', 'embedded', 'theme', 'version'].map(k => document.querySelector(`[data-call="Board21.${k}"] .code`).textContent));
    ok(reads.join() === 'Board21.context,Board21.embedded,Board21.theme,Board21.version', `reading a value shows just that (${reads.join(', ')})`);
    const codes = await F(() => ({ save: document.querySelector('[data-call="Board21.save"] .code').textContent, size: document.querySelector('[data-call="Board21.window.setSize"] .code').textContent,
      menu: (document.querySelector('[data-call="Board21.menu.set"] [data-example="heading"]').click(), document.querySelector('[data-call="Board21.menu.set"] .code').textContent) }));
    ok(codes.size === 'Board21.window.setSize(640, 400);' && /^Board21\.save\(\{ score: 7, done: false, note: 'It’s "fine"\\n', list: \[1, 2\.5, null\] \}\);$/.test(codes.save) &&
      /^Board21\.menu\.set\(\[\n  \{ heading: true, label: '[^']+' \},\n/.test(codes.menu),
      `as a widget would write it: ${codes.size} ${codes.save} ${codes.menu.replace(/\n/g, '¶')}`);

    // ---- P3. State, live: content, config, context and window info, refreshed by their events.
    await tab('state');
    const sv = (attr, k) => F((_, [attr, k]) => { const e = document.querySelector(`#state [data-${attr}="${k}"] .v`); return e ? e.textContent : null; }, [attr, k]);
    await run('Board21.save', { data: '{"step": 3}' }); await tab('state');
    ok((await sv('key', 'data') || '').replace(/\s/g, '') === '{"step":3}', `State shows the content saved (${await sv('key', 'data')})`);
    await page.evaluate(ik => { const b = window.__board21; b.state.data.set(ik, { step: 4 }); b.state.wins.get(ik).post('data', { data: { step: 4 }, reason: 'remote' }); }, ik); await page.waitForTimeout(300);
    ok((await sv('key', 'data') || '').replace(/\s/g, '') === '{"step":4}', 'and a change from another tab (the data event)');
    await page.evaluate(ik => window.__board21.setRect(ik, { x: 660, y: 40, w: 700, h: 540 }), ik); await page.waitForTimeout(400);
    ok(await sv('wkey', 'width') === '700' && await sv('wkey', 'height') === '500', `the window’s size follows resize events (${await sv('wkey', 'width')} × ${await sv('wkey', 'height')})`);
    await page.evaluate(ik => window.__board21.setRect(ik, { x: 100, y: 120, w: 700, h: 540 }), ik); await page.waitForTimeout(300);   // (a move: no resize event)
    await tab('calls'); await tab('state'); await page.waitForTimeout(300);
    ok(await sv('wkey', 'x') === '100' && await sv('wkey', 'y') === '120', `moved, State shows where the window is once it’s opened (${await sv('wkey', 'x')}, ${await sv('wkey', 'y')})`);
    {   // On its own (#b21-bare), State follows the page's size.
      const sp = await ctx.newPage();
      sp.on('pageerror', e => errors.push('standalone: ' + e.message));
      await sp.setViewportSize({ width: 800, height: 600 });
      await sp.goto(BASE + 'widgets/sdk-playground/index.html#b21-bare'); await sp.waitForFunction(() => window.Board21 && Board21.context, null, { timeout: 5000 });
      await sp.click('[role="tab"][data-tab="state"]');
      await sp.setViewportSize({ width: 700, height: 500 }); await sp.waitForTimeout(400);
      const size = await sp.evaluate(() => ['width', 'height'].map(k => document.querySelector(`#state [data-wkey="${k}"] .v`).textContent).join(' × '));
      ok(size === '700 × 500', `standalone, State follows the page’s size (${size})`);
      await sp.close();
    }
    await page.evaluate(ik => window.__board21.setMaximized(ik, true), ik); await page.waitForTimeout(500);
    const corners = await sv('wkey', 'corners'), maxd = await sv('wkey', 'maximized');
    ok(maxd === 'true' && /"left"/.test(corners || ''), `filling the board: maximized and corners (${maxd}, ${corners})`);
    await page.evaluate(ik => window.__board21.setMaximized(ik, false), ik); await page.waitForTimeout(400);
    ok(await sv('wkey', 'maximized') === 'false' && await sv('wkey', 'zoom') === '1', `back again (zoom ${await sv('wkey', 'zoom')})`);
    const ctxShown = await F(() => Object.fromEntries([...document.querySelectorAll('#state [data-key] > .v')].map(e => [e.parentNode.dataset.key, e.textContent])));
    ok(ctxShown.widgetId === '"sdk-playground"' && ctxShown.instance === '1' && ctxShown.kiosk === 'false' && ctxShown.standalone === 'false' && ctxShown.host === '"board"' && ctxShown.theme === '"light"' && !('text-style' in ctxShown),
      `the context: widget id, instance, kiosk, standalone, host, and theme (${JSON.stringify(ctxShown)})`);

    // ---- P4. The palette: every token, its swatch, name and value, following the theme and the accent. --b21-font starts with Inter.
    await tab('palette');
    const tokens = [...new Set(between('## Theming', '## Registering a widget').match(/--b21-[a-z0-9-]+/g))];
    const pal = () => F(() => [...document.querySelectorAll('#palette [data-token]')].map(b => ({ t: b.dataset.token, v: b.querySelector('.value').textContent.trim(), sw: !!b.querySelector('.swatch'),
      css: getComputedStyle(document.documentElement).getPropertyValue(b.dataset.token).trim() })));
    let p = await pal();
    const ctxPal = await F(() => Object.keys(Board21.context.palette).map(k => '--b21-' + k));
    missing = [...new Set(tokens.concat(ctxPal))].filter(t => !p.some(x => x.t === t));
    ok(tokens.length === 14 && !missing.length && p.every(x => x.v && x.v === x.css && x.sw), `the palette lists every token with a swatch, its name and value (${p.length}${missing.length ? '; missing: ' + missing.join(', ') : ''})`);
    // Every swatch can be seen: its edge stands out from the page (3:1), and the text tokens show text on the fill they go with.
    const swatches = () => F(() => {
      const lum = c => { const [r, g, b] = (c.match(/[\d.]+/g) || []).slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      const color = v => { const i = document.createElement('i'); i.style.color = v; document.body.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
      const bg = getComputedStyle(document.body).backgroundColor;
      const sw = [...document.querySelectorAll('#palette .swatch')].map(s => { const cs = getComputedStyle(s); return { t: s.closest('[data-token]').dataset.token, edge: Math.round(ratio(cs.borderTopColor, bg) * 100) / 100, text: s.textContent, color: cs.color, fill: cs.backgroundColor }; });
      const on = t => sw.find(s => s.t === t) || {};
      return { low: sw.filter(s => s.edge < 3).map(s => s.t + ' ' + s.edge),
        onAccent: on('--b21-on-accent').text === 'Aa' && on('--b21-on-accent').color === color('var(--b21-on-accent)') && on('--b21-on-accent').fill === color('var(--b21-accent)'),
        soft: on('--b21-accent-soft').text === 'Aa' && on('--b21-accent-soft').color === color('var(--b21-text)') && on('--b21-accent-soft').fill === color('var(--b21-accent-soft)'),
        edges: sw.map(s => s.edge) };
    });
    let sws = await swatches();
    ok(!sws.low.length && sws.onAccent && sws.soft, `light: every swatch’s edge stands out (at least ${Math.min(...sws.edges)}:1), and on-accent and accent-soft show text on their fill${sws.low.length ? '; too faint: ' + sws.low.join(', ') : ''} (${sws.onAccent}, ${sws.soft})`);
    const val = t => p.find(x => x.t === t).v;
    await openSettings(page); await page.click('#settings [data-act="theme"][data-val="dark"]'); await page.waitForTimeout(500);
    p = await pal();
    ok(val('--b21-bg') === '#1e1e1e' && val('--b21-accent') === '#60a5fa' && p.every(x => x.v === x.css), `dark: it follows (${val('--b21-bg')}, ${val('--b21-accent')})`);
    sws = await swatches();
    ok(!sws.low.length && sws.onAccent && sws.soft, `and in dark (at least ${Math.min(...sws.edges)}:1)${sws.low.length ? '; too faint: ' + sws.low.join(', ') : ''} (${sws.onAccent}, ${sws.soft})`);
    await page.locator('#set-accent-custom').evaluate(el => { el.value = '#0d9488'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(500);
    p = await pal();
    const custom = await page.evaluate(() => window.__board21.state.settings.accentColor);
    ok(custom === '#0d9488' && val('--b21-accent') !== '#60a5fa' && val('--b21-accent-soft') !== 'rgba(96,165,250,0.18)' && p.every(x => x.v === x.css), `a Custom… accent: it follows (${val('--b21-accent')}, ${val('--b21-accent-soft')})`);
    ok(/^"?Inter"?,/.test(val('--b21-font')), `--b21-font starts with Inter (${val('--b21-font')})`);
    await tab('state');
    ok(await sv('key', 'theme') === '"dark"', `and State follows the theme (${await sv('key', 'theme')})`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await tab('palette');
    await F(() => { window.__copied = []; });
    await f.locator('#palette [data-token="--b21-accent"]').click(); await page.waitForTimeout(100);
    ok(JSON.stringify(await copied()) === '["--b21-accent"]', `tapping a token copies its name (${JSON.stringify(await copied())})`);
    await page.screenshot({ path: OUT + 'sdk-playground-palette-dark.png' });

    // ---- P6. The log: timestamps, pretty JSON, filter by event, pause, clear, copy.
    await page.evaluate(ik => window.__board21.setRect(ik, { x: 300, y: 40, w: 720, h: 560 }), ik); await page.waitForTimeout(400);
    await tab('log');
    await run('Board21.menu.set', { example: 'checkmarks' });
    const tapMenu = async id => { await page.click(`.win[data-ikey="${ik}"] .win-label`); await page.click(`#menu [data-id="${id}"]`); await page.waitForTimeout(250); };
    const shownLog = () => F(() => [...document.querySelectorAll('#log .entry')].filter(e => !e.hidden).map(e => ({ kind: e.dataset.kind, ev: e.dataset.event || '', time: (e.querySelector('.time') || {}).textContent || '',
      pre: [...e.querySelectorAll('pre')].map(x => x.textContent) })));
    await f.locator('#filter').selectOption('menu');
    await tapMenu('analog');
    await page.evaluate(ik => window.__board21.setRect(ik, { x: 300, y: 40, w: 730, h: 560 }), ik); await page.waitForTimeout(300);
    let L = await shownLog();
    const hiddenResize = await f.locator('#log .entry[data-event="resize"][hidden]').count();
    ok(L.length >= 1 && L.every(e => e.ev === 'menu') && hiddenResize >= 1, `the filter shows only menu events (${L.length} shown; ${hiddenResize} resize events hidden)`);
    const last = L[L.length - 1];
    ok(/^\d\d:\d\d:\d\d\.\d{3}$/.test(last.time) && last.pre.some(t => t.includes('\n  "label": "Analog"')), `with a timestamp and pretty JSON (${last.time}; ${JSON.stringify(last.pre)})`);
    await f.locator('#pause').click();
    const n1 = (await shownLog()).length;
    await tapMenu('digital'); await tapMenu('analog');
    ok((await shownLog()).length === n1 && await f.locator('#pause').getAttribute('aria-pressed') === 'true' && /[1-9]/.test(await f.locator('#pause').textContent()),
      `paused: nothing new shows, and Resume counts what waits (${await f.locator('#pause').textContent()})`);
    await f.locator('#pause').click(); await page.waitForTimeout(150);
    L = await shownLog();
    ok(L.length === n1 + 2 && await f.locator('#pause').getAttribute('aria-pressed') === 'false', `Resume shows them (${L.length})`);
    await F(() => { window.__copied = []; });
    await f.locator('#copy-log').click(); await page.waitForTimeout(100);
    const text = (await copied())[0] || '';
    ok(/^\d\d:\d\d:\d\d\.\d{3} +menu /m.test(text) && !/resize/.test(text) && (text.match(/^\d\d:\d\d:\d\d\.\d{3}/gm) || []).length === L.length, `Copy gives what the log shows (${text.split('\n').length} lines)`);
    await f.locator('#filter').selectOption('all');
    await f.locator('#clear').click(); await page.waitForTimeout(100);
    ok(await f.locator('#log .entry').count() === 0, 'Clear empties it');

    // ---- Events: the log's handler starts on for every event, and Run on() says when it adds it again.
    const hint = await f.locator('[data-group="Events"] .hint').textContent();
    const note = call('Board21.on').locator('.note');
    const menus = () => f.locator('#log .entry[data-event="menu"]').count();
    await run('Board21.on', { event: 'menu' });
    await tapMenu('analog');
    const twice = await menus();
    ok(/every event/.test(hint) && twice === 2 && await note.isVisible() && await note.textContent() === 'Already on. Each menu event now shows twice.',
      `on() for an event the log already hears: one tap shows twice, and it says why (${twice}; “${hint}” “${await note.textContent().catch(() => '')}”)`);
    await run('Board21.off', { event: 'menu' }); await f.locator('#clear').click(); await tapMenu('analog');
    const none = await menus();
    await run('Board21.on', { event: 'menu' }); await f.locator('#clear').click(); await tapMenu('analog');
    const once = await menus();
    ok(none === 0 && once === 1 && !(await note.isVisible()), `off() and then on(): once again, with nothing to explain (${none}, then ${once})`);
    // A wide window: tapping a tab leaves the log where it was.
    for (let i = 0; i < 6; i++) await run('Board21.window.getInfo');
    const scroll = () => F(() => { const l = document.getElementById('log'); return [Math.round(l.scrollTop), l.scrollHeight - l.clientHeight]; });
    await F(() => { document.getElementById('log').scrollTop = 0; });
    await f.locator('[role="tab"][data-tab="state"]').click(); await page.waitForTimeout(150);
    const s1 = await scroll();
    await f.locator('[role="tab"][data-tab="calls"]').click(); await page.waitForTimeout(150);
    const s2 = await scroll();
    ok(s1[1] > 100 && s1[0] === 0 && s2[0] === 0, `a wide window: tapping a tab leaves the log where it was (${s1[0]}, then ${s2[0]}, of ${s1[1]})`);

    // ---- P7. The smallest window (320 × 260), and the board's other sizes: every tab usable.
    const cramped = [], tight = [];
    { const style = 'Inter';
      await page.evaluate(ik => window.__board21.setRect(ik, { x: 500, y: 60, w: 320, h: 300 }), ik); await page.waitForTimeout(500);
      for (const t of ['calls', 'state', 'palette', 'log']) {
        await f.locator(`[role="tab"][data-tab="${t}"]`).click(); await page.waitForTimeout(100);
        const m = await F(() => {
          const tabs = [...document.querySelectorAll('[role="tab"]')].filter(b => b.offsetParent), panel = document.querySelector('[role="tabpanel"]:not([hidden])');
          const over = panel ? [...panel.querySelectorAll('*')].filter(e => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 0.5).map(e => e.tagName + '.' + e.className) : ['no panel'];
          return { w: innerWidth, h: innerHeight, sw: document.documentElement.scrollWidth, tabs: tabs.length, clipped: tabs.filter(b => b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > innerWidth + 0.5).map(b => b.textContent),
            over, font: getComputedStyle(document.querySelector('button')).fontFamily, room: panel ? panel.getBoundingClientRect().height : 0 };
        });
        if (m.w !== 320 || m.h !== 260 || m.sw > 320 || m.tabs !== 4 || m.clipped.length || m.over.length || m.room < 150 ||
          !/^"?Inter"?,/.test(m.font)) cramped.push({ style, t, m });
      }
      await page.screenshot({ path: OUT + `sdk-playground-min-${style}.png`, clip: await page.locator(`.win[data-ikey="${ik}"]`).boundingBox() });
      // The log's bar stays one row while Pause counts, and the menu box and its code line leave room for Run.
      await f.locator('[role="tab"][data-tab="log"]').click(); await f.locator('#pause').click();
      await page.evaluate(ik => { const w = window.__board21.state.wins.get(ik); for (let i = 0; i < 12; i++) w.post('focus'); }, ik); await page.waitForTimeout(200);
      const bar = await F(() => ({ rows: new Set([...document.querySelectorAll('.log-bar > *')].map(e => Math.round(e.getBoundingClientRect().top))).size, pause: document.getElementById('pause').textContent }));
      await f.locator('#pause').click(); await f.locator('#clear').click();
      await f.locator('[role="tab"][data-tab="calls"]').click(); await call('Board21.menu.set').locator('[data-example="swatches"]').click();
      const box = await F(() => { const r = s => Math.round(document.querySelector(`[data-call="Board21.menu.set"] ${s}`).getBoundingClientRect().height); return { box: r('textarea'), code: r('.code'), h: innerHeight }; });
      if (bar.rows !== 1 || !/^Resume\d\d$/.test(bar.pause) || box.box > box.h / 2 || box.code > box.h / 2) tight.push({ style, bar, box });
    }
    ok(!cramped.length, `at 320 × 260 all four tabs and their content fit, in the board’s font${cramped.length ? ': ' + JSON.stringify(cramped) : ''}`);
    ok(!tight.length, `and the log’s bar stays one row while Pause counts, and the menu box and its code line each take at most half the window${tight.length ? ': ' + JSON.stringify(tight) : ''}`);
    for (const sc of [0.5, 2]) {
      await page.evaluate(sc => window.__board21.setBoardScale(sc), sc); await page.waitForTimeout(400);
      await page.evaluate(ik => window.__board21.setRect(ik, { x: 20, y: 20, w: 320, h: 300 }), ik); await page.waitForTimeout(400);
      const m = await F(() => ({ w: innerWidth, h: innerHeight, sw: document.documentElement.scrollWidth }));
      const zoom = await sv('wkey', 'zoom');
      ok(m.w === 320 && m.h === 260 && m.sw <= 320 && zoom === String(sc), `at Size ${sc * 100}% too, and State’s zoom follows (${m.w} × ${m.h}, zoom ${zoom})`);
    }
    await page.evaluate(() => window.__board21.setBoardScale(1)); await page.waitForTimeout(300);

    // ---- The keyboard and a screen reader: tabs with the arrow keys, Enter runs a call, every control named.
    await page.evaluate(ik => { window.__board21.setRect(ik, { x: 300, y: 40, w: 480, h: 440 }); window.__board21.focusWin(ik); }, ik); await page.waitForTimeout(400);
    await f.locator('[role="tab"][data-tab="calls"]').click();
    await page.keyboard.press('ArrowRight');
    ok(await F(() => document.activeElement.dataset.tab === 'state' && document.activeElement.getAttribute('aria-selected') === 'true' && !document.getElementById(document.activeElement.getAttribute('aria-controls')).hidden),
      'the arrow keys move between the tabs');
    await f.locator('[role="tab"][data-tab="calls"]').click();
    await call('Board21.window.setTitle').locator('[data-arg="text"]').fill('From the keyboard');
    await call('Board21.window.setTitle').locator('[data-arg="text"]').press('Enter'); await page.waitForTimeout(300);
    ok(await page.locator(`.win[data-ikey="${ik}"] .sub`).textContent() === 'From the keyboard', 'Enter in a box runs its call');
    const unnamed = await F(() => [...document.querySelectorAll('input, select, textarea, button')].filter(e => !(e.labels && e.labels.length) && !e.getAttribute('aria-label') && !e.textContent.trim() && !e.getAttribute('aria-labelledby')).map(e => e.outerHTML.slice(0, 80)));
    const runs = await F(() => [...document.querySelectorAll('[data-call] .run')].map(b => b.getAttribute('aria-label') || ''));
    ok(!unnamed.length && runs.every(n => /^Run \S/.test(n)) && new Set(runs).size === runs.length, `every control has a name, and each Run says which call (${unnamed.join(' | ') || runs.slice(0, 3).join(', ')}…)`);
    await f.locator('[role="tab"][data-tab="state"]').click();
    await f.locator('#state [data-key="palette"] .link').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
    const at = await F(() => ({ tab: document.activeElement.dataset.tab || document.activeElement.tagName, shown: !document.getElementById('palette').hidden }));
    ok(at.tab === 'palette' && at.shown, `Enter on State’s token count opens Palette, with the keyboard on its tab (${JSON.stringify(at)})`);
    const tiny = new Set();
    for (const t of ['calls', 'state', 'palette', 'log']) {
      await f.locator(`[role="tab"][data-tab="${t}"]`).click(); await page.waitForTimeout(100);
      (await F(() => [...document.querySelectorAll('button, input, select, textarea')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 36)
        .map(e => (e.textContent.trim() || e.getAttribute('aria-label') || e.tagName).slice(0, 24) + ' ' + Math.round(e.getBoundingClientRect().height)))).forEach(x => tiny.add(x));
    }
    ok(!tiny.size, `every control is at least 36 px tall${tiny.size ? ': ' + [...tiny].join(', ') : ''}`);

    // ---- A menu icon with a style, a style with url(, a fill with url(, and a style after a processing instruction or
    // CDATA (the page reads the icon again as HTML): the board looks as it did, and the icon keeps none of them.
    await run('Board21.menu.set', { items: JSON.stringify([{ id: 'styled', label: 'Styled', icon: '<svg viewBox="0 0 24 24"><?x ><style>svg,body{display:none}</style>?><style>svg,body{display:none}</style><p/><![CDATA[><style>body{display:none}</style>]]><path style="fill:url(nothing.svg#a)" fill="url(nothing.svg#b)" d="M2 2h20v20z"/></svg>' }]) });
    await page.click(`.win[data-ikey="${ik}"] .win-label`); await page.waitForTimeout(200);
    const styled = await page.evaluate(() => { const i = document.querySelector('#menu [data-id="styled"] svg'); return { body: getComputedStyle(document.body).display, icon: i ? getComputedStyle(i).display : 'missing', path: !!(i && i.querySelector('path')), styles: document.querySelectorAll('#menu style').length, kept: i ? i.querySelectorAll('[style*="url("], [fill*="url("]').length : 0 }; });
    await page.keyboard.press('Escape');
    ok(styled.body !== 'none' && !['none', 'missing'].includes(styled.icon) && styled.path && !styled.styles && styled.kept === 0, `a menu icon with a style, a style or fill with url(, or a style after a processing instruction or CDATA changes nothing on the board and keeps none of them (${JSON.stringify(styled)})`);

    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Widget dev window', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 760, height: 560 } });
    const page = await ctx.newPage();
    const errors = [], consoleErr = [], requests = [];
    page.on('pageerror', e => { if (!/boom from the widget/.test(e.message)) errors.push(e.message); });
    page.on('console', m => { if (m.type() === 'error') consoleErr.push(m.text()); });
    const kids = f => page.frames().filter(x => x.parentFrame() === f);
    // A point on the test board -> a point on the page (through the preview frame and the dev window's camera).
    const at = async (preview, board, sel, fx = 0.5, fy = 0.5) => {
      const off = preview === page.mainFrame() ? { x: 0, y: 0 } : await page.evaluate(() => { const r = document.querySelector('iframe').getBoundingClientRect(); return { x: r.left, y: r.top }; });
      const cam = await preview.evaluate(() => { const d = window.__board21DevWindow, r = d.frame.getBoundingClientRect(); return { k: d.camera().k, x: r.left, y: r.top }; });
      const b = await board.evaluate(([sel, fx, fy]) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width * fx, y: r.top + r.height * fy }; }, [sel, fx, fy]);
      return { x: off.x + cam.x + b.x * cam.k, y: off.y + cam.y + b.y * cam.k, k: cam.k };
    };
    const tap = async (preview, board, sel) => { const p = await at(preview, board, sel); await page.mouse.click(p.x, p.y); await page.waitForTimeout(500); };

    // ---- Gemini-like preview: the code is document.write()n into a frame on another origin.
    await page.goto(BASE + '__dev/top.html?s=shim-write.html'); await page.waitForTimeout(3500);
    let preview = kids(page.mainFrame())[0], board = kids(preview)[0], widget = board && kids(board)[0];
    ok(!!board && await preview.evaluate(() => !!document.getElementById('b21-dev') && !window.__runs), 'in an AI-style preview the widget is shown in the dev window (its code doesn\'t run in the preview page)');
    ok(!!widget && await widget.evaluate(() => window.__runs === 1 && innerWidth === 320 && innerHeight === 240 && Board21.context.host === 'dev'),
      'the widget runs once, inside a real board window, at the size its manifest asks for (320 × 240)');
    ok(await board.evaluate(() => window.__board21.state.wins.size === 1 && document.querySelector('.win .win-label .name').textContent === 'Counter'), 'the window has the real title bar with the widget\'s name');
    await tap(preview, board, '.win-label');
    const menu = await board.evaluate(() => ({ items: [...document.querySelectorAll('#menu .menu-item')].map(e => e.textContent.trim()), swatches: document.querySelectorAll('#menu .swatch').length }));
    ok(menu.items.includes('Add one') && menu.items.includes('Zoom to fill') && menu.items.includes('Close') && menu.swatches === 1, `tapping the name opens the real window menu (${menu.items.join(', ')}; the swatch that isn't a #hex color is left out)`);
    await page.waitForTimeout(400);
    await tap(preview, board, '#menu [data-id="add"]');
    ok(await widget.evaluate(() => document.getElementById('n').textContent === '1') && await board.evaluate(() => JSON.stringify([...window.__board21.state.data.values()]) === '[{"count":1}]'), 'a menu item reaches the widget, and its save is stored');
    // Resize from the bottom-right handle, through the camera.
    const w0 = await widget.evaluate(() => { window.__drag = []; for (const ev of ['resizestart', 'resizeend']) Board21.on(ev, () => window.__drag.push(ev)); return innerWidth; });
    await board.evaluate(() => window.__board21.focusWin('counter:1')); await page.waitForTimeout(300);
    const g = await at(preview, board, '.win .grip.se', 0.5, 0.5);
    await page.mouse.move(g.x, g.y); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(g.x + i * 8, g.y + i * 6); await page.waitForTimeout(16); } await page.mouse.up(); await page.waitForTimeout(800);
    const w1 = await widget.evaluate(() => [innerWidth, innerHeight]);
    ok(w1[0] > w0 + 40 && Math.abs(w1[0] / w1[1] - 4 / 3) < 0.03, `the resize handles work through the camera and keep the 4:3 shape (${w0} → ${w1[0]} × ${w1[1]})`);
    // (The corner drag's start and end, each once. Zoom to fill and back is no drag.)
    const dragged = await widget.evaluate(() => window.__drag.join());
    await board.evaluate(() => window.__board21.setMaximized('counter:1', true)); await page.waitForTimeout(400);
    await board.evaluate(() => window.__board21.setMaximized('counter:1', false)); await page.waitForTimeout(400);
    const filled = await widget.evaluate(() => window.__drag.join());
    ok(dragged === 'resizestart,resizeend' && filled === dragged, `the widget hears resizestart and resizeend once each for a corner drag, and neither for Zoom to fill (${dragged || 'nothing'}; then ${filled || 'nothing'})`);
    ok(consoleErr.some(t => t.includes('[widget]') && t.includes('boom from the widget')), 'the widget\'s errors show in the preview\'s console as "[widget] …" (where an AI tool sees them)');
    ok(await preview.evaluate(() => { const r = document.getElementById('b21-dev').shadowRoot; return r.querySelector('[data-k="evn"]').classList.contains('err'); }), 'the Events button shows the error count');
    // Toolbar: theme and size go to the real board.
    await preview.evaluate(() => { const s = document.getElementById('b21-dev').shadowRoot.querySelector('[data-k="theme"]'); s.value = 'dark'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.waitForTimeout(500);
    ok(await widget.evaluate(() => Board21.theme === 'dark' && getComputedStyle(document.documentElement).getPropertyValue('--b21-bg').trim() === '#1e1e1e'), 'Theme ▸ Dark reaches the widget');
    await preview.evaluate(() => document.getElementById('b21-dev').shadowRoot.querySelector('[data-act="larger"]').click()); await page.waitForTimeout(500);
    ok(await board.evaluate(() => window.__board21.state.board.scale === 0.9), 'Size + changes the board\'s size of windows and menus');
    // Data panel: shows the save; an edit is sent as a change from another tab.
    await preview.evaluate(() => document.getElementById('b21-dev').shadowRoot.querySelector('[data-drawer="data"]').click()); await page.waitForTimeout(500);
    ok(await preview.evaluate(() => JSON.parse(document.getElementById('b21-dev').shadowRoot.querySelector('[data-k="data"]').value).count === 1), 'Data shows what the widget saved');
    await preview.evaluate(() => { const r = document.getElementById('b21-dev').shadowRoot; r.querySelector('[data-k="data"]').value = '{"count": 7}'; r.querySelector('[data-act="apply"]').click(); });
    await page.waitForTimeout(500);
    ok(await widget.evaluate(() => document.getElementById('n').textContent === '7'), 'an edited value is sent to the widget as a change from another tab');
    await preview.evaluate(() => document.getElementById('b21-dev').shadowRoot.querySelector('[data-drawer="checks"]').click()); await page.waitForTimeout(300);
    const checks = await preview.evaluate(() => [...document.getElementById('b21-dev').shadowRoot.querySelectorAll('.chk b')].map(b => b.textContent));
    ok(checks.some(t => /swatch/i.test(t) && /#hex/.test(t)), `Checks point out problems, e.g. the bad swatch color (${checks.length} found)`);
    // Board view shows the whole screen.
    await preview.evaluate(() => document.getElementById('b21-dev').shadowRoot.querySelector('[data-view="board"]').click()); await page.waitForTimeout(500);
    ok(await preview.evaluate(() => { const d = window.__board21DevWindow, r = d.frame.getBoundingClientRect(); return r.width <= 760 + 1 && Math.abs(r.width / r.height - 16 / 9) < 0.01; }), 'Board view shows the whole 1920 × 1080 screen');
    // Events' summaries are the board's words: in its pseudo language, a save's size (with a comma for thousands), its
    // ok, and a window filling the board.
    await board.evaluate(() => window.__board21.boardPseudo(true));
    const ev0 = await preview.evaluate(() => Date.now());   // (the list keeps the last 500)
    await widget.evaluate(() => Board21.save({ count: 7, note: 'x'.repeat(1500) })); await page.waitForTimeout(300);
    await board.evaluate(() => window.__board21.setMaximized('counter:1', true)); await page.waitForTimeout(400);
    await board.evaluate(() => window.__board21.setMaximized('counter:1', false)); await page.waitForTimeout(400);
    await board.evaluate(() => window.__board21.boardPseudo(false));
    const evs = await preview.evaluate(n => window.__board21DevWindow.state().events.filter(e => !e.level && e.t >= n).map(e => ({ type: e.type, dir: e.dir, summary: e.summary || '', max: /"maximized":true/.test(e.json || '') })), ev0);
    const sumOf = f => (evs.find(f) || {}).summary;
    const said = { save: sumOf(e => e.type === 'save' && e.dir === 'in'), ack: sumOf(e => e.type === 'ack'), max: sumOf(e => e.type === 'window' && e.dir === 'out' && e.max) };
    ok(/^［.*1,5\d\d.*］$/.test(said.save || '') && /^［.*］$/.test(said.ack || '') && /^［.*\d+×\d+.*］$/.test(said.max || ''), `in the board’s pseudo language, Events’ summaries are its words (${JSON.stringify(said)})`);

    // ---- blob: preview, and a fully sandboxed preview (no storage).
    await page.goto(BASE + '__dev/top.html?s=shim-blob.html'); await page.waitForTimeout(3500);
    preview = kids(page.mainFrame())[0]; board = kids(preview)[0]; widget = board && kids(board)[0];
    ok(!!widget && await widget.evaluate(() => window.__runs === 1 && Board21.context.host === 'dev'), 'it works when the preview is a blob: page too');
    await page.goto(BASE + '__dev/top.html?s=shim-write.html&opaque=1'); await page.waitForTimeout(3500);
    preview = kids(page.mainFrame())[0]; board = kids(preview)[0];
    const opq = board && await board.evaluate(() => ({ mem: !!window.__board21.store.mem, wins: window.__board21.state.wins.size }));
    const foot = await preview.evaluate(() => document.getElementById('b21-dev').shadowRoot.querySelector('.foot').textContent);
    ok(opq && opq.mem && opq.wins === 1 && /until this page reloads/.test(foot), `where the preview blocks storage, the test board keeps data in memory and says so (${JSON.stringify(opq)}; "${foot.slice(-60)}")`);

    // ---- A widget's own file, opened directly: its registry entry gives the window size; its files load.
    page.on('request', r => requests.push(r.url()));
    await page.goto(BASE + 'widgets/notes/index.html'); await page.waitForTimeout(3000);
    board = kids(page.mainFrame())[0]; widget = board && kids(board)[0];
    ok(!!widget && await widget.evaluate(() => Board21.context.widgetId === 'notes' && Board21.context.host === 'dev'), 'opening a widget\'s file shows it in the dev window');
    ok(await widget.evaluate(async () => { await document.fonts.ready; await new Promise(r => setTimeout(r, 300)); return [...document.fonts].some(f => /Crayon/.test(f.family)) && !!document.getElementById('t'); }), 'its own files (relative paths) still load');
    // ---- The Timer's own file: a widget in this repo, its words in words.js and its languages in the registry.
    await page.goto(BASE + 'widgets/timer/index.html'); await page.waitForTimeout(3000);
    board = kids(page.mainFrame())[0];
    const dev = (fn, arg) => page.evaluate(([fn, arg]) => new Function('r', 'arg', fn)(document.getElementById('b21-dev').shadowRoot, arg), [fn, arg]);
    const titles = await page.evaluate(() => window.__board21DevWindow.state().checks.map(c => c.title));
    ok(titles.length && !titles.some(t => /words\.js|"languages"/.test(t)), `the Timer’s Checks: no words.js warning and no “languages” error (${titles.join(' | ')})`);
    const names = () => Promise.resolve(kids(board).map(f => f.name()).filter(n => /^b21-board:timer:/.test(n)).sort());
    await dev("const s = r.querySelector('[data-k=\"lang\"]'); s.value = 'es'; s.dispatchEvent(new Event('change', { bubbles: true }));");
    ok(await eventually(async () => (await names()).join() === 'b21-board:timer:1;es'), `the toolbar’s Language ▸ Español: the window’s frame name ends ;es (${(await names()).join(', ')})`);
    await dev("r.querySelector('[data-act=\"more\"]').click(); r.querySelector('[data-act=\"every\"]').click();");
    ok(await eventually(async () => (await names()).map(n => n.split(';')[1] || 'en').sort().join() === 'en,es,ru,uk'), `⋯ ▸ Open in every language: four Timer windows, in English, Español, Русский, and Українська (${(await names()).join(', ')})`);
    await dev("r.querySelector('[data-view=\"window\"]').click();"); await page.waitForTimeout(600);
    await tap(page.mainFrame(), board, '.win.focused .win-label'); await page.waitForTimeout(300);
    await tap(page.mainFrame(), board, '#menu [data-act="lang"]'); await page.waitForTimeout(900);
    const box = await board.evaluate(() => { const m = document.querySelector('#menu-sub.open'); return m && m.querySelectorAll('[role="menuitemradio"]').length; });
    const tl = await at(page.mainFrame(), board, '#menu-sub', 0, 0).catch(() => null), br = await at(page.mainFrame(), board, '#menu-sub', 1, 1).catch(() => null);
    const stage = await dev("const s = r.querySelector('.stage').getBoundingClientRect(); return { l: s.left, t: s.top, r: s.right, b: s.bottom };");
    ok(box === 4 && tl && br && tl.x >= stage.l - 1 && tl.y >= stage.t - 1 && br.x <= stage.r + 1 && br.y <= stage.b + 1,
      `back in the Window view, a Timer’s Language flyout is inside the stage (${box} choices; ${tl && br ? [tl.x, tl.y, br.x, br.y].map(Math.round).join(',') : 'none'} in ${JSON.stringify(stage)})`);
    // ---- Inside the real board, widgets never load the dev window. (Its own context: the board's offline
    // cache would answer the other test pages.)
    const ctxB = await browser.newContext({ viewport: { width: 1400, height: 860 } });
    const pb = await ctxB.newPage(), breq = [];
    pb.on('request', r => breq.push(r.url()));
    await pb.goto(BASE); await pb.waitForTimeout(600);
    // (Not the district apps: their sites are never reached from the tests, and they have no SDK. See "District apps".)
    await pb.evaluate(() => window.__board21.catalog().filter(w => !w.external).forEach(w => window.__board21.openWidget(w.id))); await pb.waitForTimeout(2500);
    ok(!breq.some(u => /board21-dev\.js|board-shell\.js/.test(u)) && await pb.evaluate(() => [...window.__board21.state.wins.values()].every(w => w.connected && w.iframe.contentWindow.Board21.context.host === 'board')), 'inside 21Board, widgets connect at once and never load the dev window');
    await ctxB.close();
    // A widget's own console hook isn't undone by the SDK inside the board. (The test page is put in the registry
    // here: the board takes no other page as a widget. No offline copy, so the registry can be swapped.)
    const ctxC = await browser.newContext({ viewport: { width: 1400, height: 860 }, serviceWorkers: 'block' });
    await ctxC.route('**/widgets/registry.js', async r => r.fulfill({ status: 200, contentType: 'text/javascript',
      body: (await (await r.fetch()).text()) + `\nself.BOARD21_WIDGETS.push({ id: 'console-hook', name: 'Console hook', entry: '__dev/console.html' });` }));
    const pc = await ctxC.newPage();
    await pc.goto(BASE); await pc.waitForFunction(() => window.__board21 && window.__board21.store.loaded);
    await pc.evaluate(() => window.__board21.openWidget('console-hook'));
    ok(await eventually(() => pc.evaluate(() => { const w = window.__board21.state.wins.get('console-hook:1'); return !!w && w.connected && w.iframe.contentWindow.__seen.includes('after ready'); })),
      'a widget’s own console.error hook keeps working inside the board');
    await ctxC.close();
    // ---- SDK not first: the widget runs on its own, with a note saying why.
    await page.goto(BASE + '__dev/late.html'); await page.waitForTimeout(800);
    ok(await page.evaluate(() => Board21.context && Board21.context.standalone && /first script/.test(document.querySelector('[data-b21-note]').textContent)), 'if the SDK isn\'t the first script, the widget runs on its own with a note saying how to fix it');
    // ---- ⋯ ▸ Show the widget on its own, and back.
    await page.goto(BASE + '__dev/widget.html'); await page.waitForTimeout(2500);
    await page.evaluate(() => document.getElementById('b21-dev').shadowRoot.querySelector('[data-act="bare"]').click()); await page.waitForTimeout(1000);
    const bare = kids(page.mainFrame())[1];   // the second frame: the widget on its own
    ok(!!bare && await bare.evaluate(() => Board21.context.standalone && window.__runs === 1 && innerWidth > 700), '⋯ ▸ Show the widget on its own');
    await page.evaluate(() => document.getElementById('b21-dev').shadowRoot.querySelector('[data-act="unbare"]').click()); await page.waitForTimeout(1500);
    ok(await page.evaluate(() => { const r = document.getElementById('b21-dev').shadowRoot; return r.querySelector('.barewrap').hidden && !r.querySelector('.barewrap iframe'); }) && kids(page.mainFrame()).length === 1, '"Back to the window" returns to the dev window');
    await page.evaluate(() => document.getElementById('b21-dev').shadowRoot.querySelector('[data-act="bare"]').click()); await page.waitForTimeout(1000);
    await kids(page.mainFrame())[1].evaluate(() => location.reload()); await page.waitForTimeout(1500);
    ok(await kids(page.mainFrame())[1].evaluate(() => !!(window.Board21 && Board21.context && Board21.context.standalone) && !document.getElementById('b21-dev')), 'reloading the widget shown on its own keeps it on its own (no dev window inside it)');
    await page.evaluate(() => document.getElementById('b21-dev').shadowRoot.querySelector('[data-act="unbare"]').click()); await page.waitForTimeout(800);
    // A page without a doctype: the board would show it in quirks mode (the dev window can't), so Checks says so.
    await page.goto(BASE + '__dev/quirks.html'); await page.waitForTimeout(2500);
    ok(await page.evaluate(() => window.__board21DevWindow.state().checks.some(c => /DOCTYPE/.test(c.title))), 'a widget page without <!DOCTYPE html> gets a Check (the board would draw it differently)');

    // ---- The lab page: paste a widget, try it in a sandbox that can't see real boards.
    await page.goto(BASE + 'sdk/lab.html'); await page.waitForTimeout(400);
    await page.click('#sample'); await page.click('#run'); await page.waitForTimeout(3500);
    board = kids(page.mainFrame())[0]; widget = board && kids(board)[0];
    ok(!!widget && await board.evaluate(() => self.origin === 'null' && !!window.__board21.store.mem) && await widget.evaluate(() => Board21.context.widgetId === 'counter' && innerWidth === 320),
      'the lab page runs a pasted widget in a real window, sandboxed with its own empty storage');
    // Its Widget Picker has no Paste, as no Widget Picker has.
    const labPaste = await board.evaluate(() => {
      document.querySelector('.picker-btn.left').click();
      const b = document.querySelector('#panel [data-ctl="paste"]'), r = { open: document.getElementById('panel').classList.contains('open'), paste: !!b && !b.hidden && !!b.offsetParent, clipboard: !!(navigator.clipboard && navigator.clipboard.read) };
      document.querySelector('.picker-btn.left').click();
      return r;
    });
    ok(labPaste.open && !labPaste.paste, `the test board’s Widget Picker has no Paste (${JSON.stringify(labPaste)})`);
    const lab = await page.evaluateHandle(() => window.__board21DevWindow), cam = () => lab.evaluate(d => JSON.stringify(d.camera())), cam0 = await cam();
    await page.evaluate(() => document.getElementById('b21-dev').shadowRoot.querySelector('[data-act="edit"]').click()); await page.waitForTimeout(300);
    ok(await page.evaluate(() => !document.getElementById('editor').hidden && !document.getElementById('b21-dev')), '"Edit code" goes back to the code');
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    ok(await cam() === cam0, `and the dev window it closed no longer follows the page (${await cam()})`);
    // An icon in the pasted file is a picture, as a menu's is: its shapes only. What the test board says about its windows
    // shows as text, in the footer and in Data.
    const code = await page.inputValue('#code'), ICON = '<svg viewBox=\\"0 0 24 24\\"><path d=\\"M5 5h14v14H5z\\"/><foreignObject><b>More</b></foreignObject></svg>';
    await page.fill('#code', code.replace('"name": "Counter"', () => `"icon": "${ICON}", "name": "Counter"`)); await page.click('#run');
    const tileOf = () => { const b = kids(page.mainFrame())[0]; return b.evaluate(() => Array.from(document.querySelectorAll('.widget-tile .widget-icon *'), n => n.localName).join()); };
    ok(await eventually(async () => await tileOf() === 'svg,path'), `a pasted widget’s icon is its shapes, and nothing else (${await tileOf().catch(() => 'no test board')})`);
    board = kids(page.mainFrame())[0];
    await page.locator('#b21-dev [data-drawer="data"]').click(); await page.waitForTimeout(500);   // (the test board has answered by then)
    await board.evaluate(() => {
      const say = m => parent.postMessage(Object.assign({ b21lab: 1 }, m), '*'), size = { w: '<i>9</i>', h: '<i>9</i>', minW: '<i>9</i>', minH: '<i>9</i>', maxW: '<i>9</i>', maxH: '<i>9</i>', resizable: true };
      say({ type: 'view', win: null, info: size });
      say({ type: 'state', focused: 'counter:1', settings: {}, instances: [1, 2].map(n => ({ ikey: 'counter:' + n, n: `<i>${n}</i>`, open: true, data: null, config: null })) });
    });
    const texts = await page.evaluate(async () => {
      await new Promise(r => setTimeout(r, 100));
      const r = document.getElementById('b21-dev').shadowRoot;
      return { foot: Array.from(r.querySelectorAll('.foot *'), n => n.localName).join(), list: Array.from(r.querySelectorAll('.dbody option'), o => o.textContent).join() };
    });
    ok(texts.foot === 'b,span' && texts.list === 'Counter <i>1</i>,Counter <i>2</i>', `the footer and the list of windows show text (${JSON.stringify(texts)})`);
    await page.locator('#b21-dev [data-act="edit"]').click();
    await page.fill('#code', code);
    // A words table row without Spanish and Russian: Checks says so, and Copy fix request names the row and what it lacks.
    await page.evaluate(() => { window.__copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__copied.push(t); return Promise.resolve(); } } }); });
    await page.fill('#code', (await page.inputValue('#code')).replace(/\s*es: 'Sumar uno',/, '').replace(/\s*ru: 'Прибавить один',/, ''));
    await page.click('#run'); await page.waitForTimeout(3000);
    await page.locator('#b21-dev [data-drawer="checks"]').click(); await page.waitForTimeout(300);
    const rows = page.locator('#b21-dev .chk', { hasText: 'row needs more languages' });
    if (await rows.count()) { await rows.first().locator('[data-act="copy-fix"]').click(); await page.waitForTimeout(200); }
    const rowFix = await page.evaluate(() => window.__copied[window.__copied.length - 1] || '');
    ok(/^Please fix this in my 21Board widget: 1 row needs more languages\. Add the missing words to the words table, in English, Spanish, Russian, and Ukrainian\. add: Spanish and Russian\.$/.test(rowFix),
      `Copy fix request for a row that needs more languages names the row and the languages it lacks (${rowFix || 'no such check'})`);

    // ---- The board shell is up to date with index.html.
    let built = true;
    try { require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'tools', 'build-sdk.js'), '--check'], { stdio: 'pipe' }); } catch (e) { built = false; }
    ok(built, 'sdk/dev/board-shell.js matches index.html (node tools/build-sdk.js)');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  // ---- From 2026.11.18-16: Checks' fix request for a missing SDK names the address the AI prompts give (docs/AI-PROMPT.md),
  // wherever the dev window runs. In the widget lab it named the lab's own site (boardapp.ccsd21.org on production), which
  // Gemini's preview can't reach. Only the lab can show this check: an AI preview or a widget's own file starts the dev
  // window from the SDK's own <script src>, which the dev window then finds in the page, so there it never fires.
  ['Widget dev window: the SDK fix request names the public address (the widget lab: no SDK tag, the board’s address, the public one; the widget runs from the lab’s own copy)', async (browser) => {
    const PUBLIC_SDK = 'https://tylerloch.github.io/21Board/sdk/board21.js';
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(() => { window.__copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__copied.push(t); return Promise.resolve(); } } }); });
    const away = [];   // (the widget must run from the lab's own copy: nothing is fetched from either public site)
    await ctx.route(/^https:\/\/(tylerloch\.github\.io|boardapp\.ccsd21\.org)\//, r => { away.push(r.request().url()); r.abort(); });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => { if (!/boom from the widget/.test(e.message)) errors.push(e.message); });
    const kids = f => page.frames().filter(x => x.parentFrame() === f);
    const widget = () => { const b = kids(page.mainFrame())[0]; return b && kids(b)[0]; };
    // Paste the code into the lab and tap Try it; then what the widget's SDK tag says, and that it runs in the dev window.
    const tryIt = async src => {
      if (await page.locator('#b21-dev').count()) await page.locator('#b21-dev [data-act="edit"]').click();
      await page.fill('#code', src); await page.click('#run');
      let w = null;
      await eventually(async () => { w = widget(); return !!w && await w.evaluate(() => !!(window.Board21 && Board21.context && Board21.context.host === 'dev' && window.__runs === 1)); }, 10000);
      return w ? w.evaluate(() => ({ runs: window.__runs, sdk: Array.from(document.querySelectorAll('script[src*="board21"]'), s => s.src).join(' ') })).catch(() => null) : null;
    };
    const checks = () => page.evaluate(() => window.__board21DevWindow.state().checks.map(c => c.title));
    const NOT_LOADED = 'The 21Board SDK isn’t loaded';
    await page.goto(BASE + 'sdk/lab.html'); await page.waitForTimeout(400);

    // No SDK tag: the lab adds its own copy for the test, and Checks asks for the public address.
    let w = await tryIt(DEV_WIDGET('x').replace('<script src="x"></script>', ''));
    ok(!!w && w.runs === 1 && w.sdk === BASE + 'sdk/board21.js', `a widget with no SDK tag runs in the lab from the lab’s own SDK copy (${JSON.stringify(w)})`);
    await page.locator('#b21-dev [data-drawer="checks"]').click(); await page.waitForTimeout(300);
    const chk = page.locator('#b21-dev .chk', { hasText: NOT_LOADED });
    ok(await chk.count() === 1 && /The dev window added it for this test\./.test(await chk.innerText()), `Checks shows “${NOT_LOADED}” (${(await checks()).join(' | ')})`);
    await chk.locator('[data-act="copy-fix"]').click(); await page.waitForTimeout(200);
    const fix = await page.evaluate(() => window.__copied[window.__copied.length - 1] || '');
    ok(fix === `Please fix this in my 21Board widget: ${NOT_LOADED}. Add <script src="${PUBLIC_SDK}"></script> as the first script in <head>.`,
      `Copy fix request asks for the public address the AI prompts give (${fix})`);
    ok(!fix.includes(new URL(BASE).host) && !/boardapp/.test(fix), 'and not the lab’s own site');

    // An SDK tag for the board's site or for the public address: the lab runs its own copy, and Checks has nothing to say about it.
    for (const sdk of ['https://boardapp.ccsd21.org/sdk/board21.js', PUBLIC_SDK]) {
      w = await tryIt(DEV_WIDGET(sdk));
      const titles = await checks();
      ok(!!w && w.runs === 1 && w.sdk === BASE + 'sdk/board21.js' && !titles.includes(NOT_LOADED) && !titles.some(t => /SDK/.test(t)),
        `an SDK tag for ${new URL(sdk).host}: the widget runs from the lab’s own copy, and no SDK check (${JSON.stringify(w)}; ${titles.join(' | ')})`);
    }
    ok(away.length === 0, `nothing was fetched from GitHub Pages or boardapp.ccsd21.org (${away.join(', ') || 'nothing'})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  // ---- From 2026.11.18-16: the ⋯ menu opens above an open panel. Both were placed with no z-index, and the panel came later
  // in the page, so the menu opened under it. "Show the widget on its own" had the same problem. Also from -15: on a narrow
  // pane the toolbar takes two rows (the panels and ⋯ were past its right edge, and its scrollbar is hidden), Tab from ⋯
  // goes to its items, and a tap on the board closes ⋯ while a widget that keeps its own field focused doesn't.
  ['Widget dev window: the ⋯ menu opens above an open panel (Data, Events, Checks and Help, 1366 and 600 px wide: every item on top, each one tapped, tapping outside; the widget on its own covers the panel; the toolbar fits at 600 px and in the lab at 800 px; from the keyboard; beside a widget that keeps its field focused)', async (browser) => {
    for (const vp of [{ width: 1366, height: 768 }, { width: 600, height: 768 }]) {
      const wide = vp.width >= 700, px = vp.width + ' px';   // (from 700 px the panel sits beside the board; below, over it)
      const ctx = await browser.newContext({ viewport: vp });
      await ctx.addInitScript(() => { window.__copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__copied.push(t); return Promise.resolve(); } } }); });
      // A widget that keeps the keyboard on its own field, as a spelling game might.
      await ctx.route(BASE + '__dev/keeps-focus.html', r => r.fulfill({ contentType: 'text/html', body: DEV_WIDGET(BASE + 'sdk/board21.js').replace('<body>', '<body><input id="word">').replace('</script></body>', "setInterval(() => document.getElementById('word').focus(), 700);\n</script></body>") }));
      const page = await ctx.newPage();
      const errors = []; page.on('pageerror', e => { if (!/boom from the widget/.test(e.message)) errors.push(e.message); });
      const kids = f => page.frames().filter(x => x.parentFrame() === f);
      const board = () => kids(page.mainFrame())[0];
      const B = fn => board().evaluate(fn);
      const dev = sel => page.locator('#b21-dev ' + sel);
      const up = () => eventually(() => B(() => { const w = window.__board21.state.wins.get('counter:1'); return !!w && w.connected; }), 10000);
      await page.goto(BASE + '__dev/widget.html');
      ok(await up(), `${px}: the widget is up in the dev window`);
      const panel = () => page.evaluate(() => { const r = document.getElementById('b21-dev').shadowRoot; return r.querySelector('.drawer').hidden ? '' : r.querySelector('.dhead h2').textContent; });
      const menuOpen = () => page.evaluate(() => !document.getElementById('b21-dev').shadowRoot.querySelector('.pop').hidden);
      // Each item of the ⋯ menu: its center, what is on top there (through the shadow root), and whether that is over the panel.
      const items = () => page.evaluate(() => {
        const r = document.getElementById('b21-dev').shadowRoot, d = r.querySelector('.drawer').getBoundingClientRect();
        return Array.from(r.querySelectorAll('.pop button'), b => {
          const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, e = r.elementFromPoint(x, y);
          return { act: b.dataset.act, label: b.textContent, x, y, top: e === b, over: x > d.left && x < d.right && y > d.top && y < d.bottom,
            at: e ? e.tagName.toLowerCase() + (e.className ? '.' + e.className : '') : 'nothing' };
        });
      });
      // Where a control shows, with the toolbar as it first appears (not scrolled): its center, and whether it is on top there.
      const spot = sel => page.evaluate(s => {
        const r = document.getElementById('b21-dev').shadowRoot, b = r.querySelector(s), bar = b.closest('.bar'), q = b.getBoundingClientRect();
        const x = q.left + q.width / 2, y = q.top + q.height / 2, e = r.elementFromPoint(x, y);
        return { x, y, shown: x > 0 && x < innerWidth && !!e && b.contains(e) && (!bar || bar.scrollLeft === 0), at: e ? e.tagName.toLowerCase() + (e.className ? '.' + e.className : '') : 'nothing' };
      }, sel);
      // Tap a control where it shows, as a teacher would. If it doesn't show, note it and tap it anyway, so the rest still runs.
      const unseen = new Set();
      const unscroll = () => page.evaluate(() => { document.getElementById('b21-dev').shadowRoot.querySelectorAll('.bar').forEach(b => { b.scrollLeft = 0; }); });
      const tap = async (sel, name) => {
        const s = await spot(sel);
        if (s.shown) { await page.mouse.click(s.x, s.y); return; }
        unseen.add(name); await dev(sel).click({ timeout: 3000 }); await unscroll();
      };
      // A point on the board, beside any panel, and whether the board is what's there while ⋯ is closed.
      const onBoard = () => page.evaluate(() => {
        const r = document.getElementById('b21-dev').shadowRoot, s = r.querySelector('.stage').getBoundingClientRect(), f = r.querySelector('.board').getBoundingClientRect();
        const x = Math.max(s.left, f.left) + 20, y = (Math.max(s.top, f.top) + Math.min(s.bottom, f.bottom)) / 2;
        return { x, y, board: r.elementFromPoint(x, y) === r.querySelector('.board') };
      });
      // Back to a known start whatever the last check did: ⋯ closed, the toolbar unscrolled, back from the widget on its own.
      const reset = () => page.evaluate(() => {
        const r = document.getElementById('b21-dev').shadowRoot;
        r.querySelector('.pop').hidden = true; r.querySelectorAll('.bar').forEach(b => { b.scrollLeft = 0; });
        if (!r.querySelector('.barewrap').hidden) r.querySelector('[data-act="unbare"]').click();
      });

      // The toolbar as it first appears: it fits the pane, and Data, Events, Checks and ⋯ are each on top where they show.
      const BAR = [['[data-drawer="data"]', 'Data'], ['[data-drawer="events"]', 'Events'], ['[data-drawer="checks"]', 'Checks'], ['[data-act="more"]', '⋯']];
      const notShown = async list => { const out = []; for (const [sel, name] of list) { const s = await spot(sel); if (!s.shown) out.push(`${name} at ${Math.round(s.x)} px, under ${s.at}`); } return out; };
      const fits = () => page.evaluate(() => { const b = document.getElementById('b21-dev').shadowRoot.querySelector('.bar'); return b.scrollWidth <= b.clientWidth ? 'fits' : `${b.scrollWidth} px wide`; });
      let off = await notShown(BAR), fit = await fits();
      ok(!off.length && fit === 'fits', `${px}: the toolbar fits the pane, with Data, Events, Checks and ⋯ on top (${fit}; ${off.join('; ') || 'all four shown'})`);
      off = await notShown([['[data-view="window"]', 'Window'], ['[data-k="screen"]', 'Screen'], ['[data-k="theme"]', 'Theme'], ['[data-k="lang"]', 'Language'], ['.size output', 'Size'], ['.brand', 'the 21']]);
      ok(!off.length, `${px}: Window, Screen, Theme, Language, Size, and the 21 show too (${off.join('; ') || 'all six'})`);

      // From the keyboard: Enter on ⋯ opens it, Tab goes to its first item, and Escape closes it.
      await dev('[data-act="more"]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
      const kOpen = await menuOpen();
      await page.keyboard.press('Tab'); await page.waitForTimeout(150);
      const kb = await page.evaluate(() => { const r = document.getElementById('b21-dev').shadowRoot, a = r.activeElement; return { open: !r.querySelector('.pop').hidden, at: a ? a.getAttribute('data-act') || a.tagName.toLowerCase() + '.' + a.className : 'nothing' }; });
      await page.keyboard.press('Escape'); await page.waitForTimeout(150);
      ok(kOpen && kb.open && kb.at === 'reload' && !await menuOpen(), `${px}: from the keyboard, Enter on ⋯ opens it, Tab goes to “Reload the widget”, and Escape closes it (${kOpen ? 'opened' : 'didn’t open'}; after Tab: ${kb.at}, ${kb.open ? 'open' : 'closed'})`);
      await reset();

      // With no panel open, a tap on the board closes ⋯.
      const b0 = await onBoard();
      await tap('[data-act="more"]', '⋯'); await page.waitForTimeout(150);
      const o0 = await menuOpen();
      await page.mouse.click(b0.x, b0.y); await page.waitForTimeout(300);
      ok(b0.board && o0 && !await menuOpen(), `${px}, no panel open: tapping the board closes ⋯ (${!b0.board ? 'that point isn’t the board' : !o0 ? '⋯ didn’t open' : await menuOpen() ? 'stayed open' : 'closed'})`);

      const openPanel = async name => {
        await reset();
        if (await panel()) await tap('[data-act="close-drawer"]', 'the panel’s ✕');
        if (name === 'help') { await tap('[data-act="more"]', '⋯'); await tap('.pop [data-act="help"]', 'How this works'); }   // (Help is only in ⋯)
        else await tap(`[data-drawer="${name}"]`, BAR.find(b => b[0].includes(name))[1]);
        await page.waitForTimeout(300);
      };
      const HEAD = { data: 'Saved data', events: 'Events', checks: 'Checks', help: 'How this works' };
      // One item tapped with each panel open, so each item is tapped at one width or the other (How this works at both).
      const TAPS = wide ? { data: 'open2', events: 'reload', checks: 'bare', help: 'copy21' } : { data: 'shape', events: 'reset', checks: 'help', help: 'help' };
      for (const name of ['data', 'events', 'checks', 'help']) {
        try {   // (one failure is reported, and the other panels still run)
          await openPanel(name);
          ok(await panel() === HEAD[name], `${px}: ${HEAD[name]} is open`);
          await tap('[data-act="more"]', '⋯'); await page.waitForTimeout(150);
          const its = await items();
          ok(await menuOpen() && its.length === 8 && its.every(i => i.top && i.over),
            `${px}, ${HEAD[name]} open: ⋯ opens over the panel, every item on top (${its.filter(i => !i.top || !i.over).map(i => `${i.label}: ${i.over ? 'under ' + i.at : 'not over the panel'}`).join('; ') || its.length + ' items'})`);
          // Tap one item where it shows, and see it work.
          const act = TAPS[name], it = its.find(i => i.act === act);
          if (!it) { ok(false, `${px}, ${HEAD[name]} open: the ⋯ menu has “${act}”`); continue; }
          let before = null, done = false, what = '';
          if (name === 'events') {
            await page.locator('#b21-dev .ev > div', { has: page.locator('.j') }).last().click();   // (an error's row has no details)
            ok(await page.evaluate(() => { const r = document.getElementById('b21-dev').shadowRoot, d = Array.from(r.querySelectorAll('.ev .j')); return d.filter(j => getComputedStyle(j).display !== 'none').length === 1; }), `${px}: a tap on an event opens its details`);
            await tap('[data-act="more"]', '⋯');
          }
          if (act === 'open2') before = await B(() => window.__board21.state.wins.size);
          if (act === 'reload') await Promise.all(kids(board()).map(f => f.evaluate(() => { window.__mark = 1; })));
          if (act === 'shape') before = await page.evaluate(() => window.__board21DevWindow.state().lastView.shape);
          if (act === 'reset') { await kids(board())[0].evaluate(() => Board21.save({ count: 5 })); await eventually(() => B(() => (window.__board21.state.data.get('counter:1') || {}).count === 5)); }
          await page.mouse.click(it.x, it.y);
          if (act === 'open2') { done = await eventually(() => board().evaluate(n => window.__board21.state.wins.size === n + 1, before)); what = 'a second window opens'; }
          if (act === 'reload') { done = await eventually(async () => { const fs = kids(board()); return fs.length > 0 && (await Promise.all(fs.map(f => f.evaluate(() => !window.__mark && window.__runs === 1)))).every(Boolean); }); what = 'the widget reloads'; }
          if (act === 'shape') { done = await eventually(async () => { const s = await page.evaluate(() => window.__board21DevWindow.state().lastView.shape); return !!s && s !== before; }); what = 'the board changes shape'; }
          if (act === 'reset') { done = await eventually(() => B(() => !window.__board21.state.data.has('counter:1'))); what = 'the window’s saved data is cleared'; }
          if (act === 'copy21') { done = await eventually(() => page.evaluate(() => { const t = window.__copied[window.__copied.length - 1] || ''; return t.startsWith('<!-- Save as widgets/counter/index.html -->') && t.includes('<script src="../../sdk/board21.js"></script>'); })) && await panel() === 'Checks'; what = 'the HTML and its registry entry are copied, shown with Checks'; }
          if (act === 'help') { await page.waitForTimeout(300); done = await panel() === 'How this works'; what = 'How this works shows, and stays open'; }
          if (act === 'bare') {
            // The widget on its own covers the whole pane, the panel too; Back to the window returns to it.
            const cover = await eventually(() => page.evaluate(() => {
              const r = document.getElementById('b21-dev').shadowRoot, wrap = r.querySelector('.barewrap'), d = r.querySelector('.drawer').getBoundingClientRect();
              const e = r.elementFromPoint(d.left + d.width / 2, d.top + d.height / 2);
              return !wrap.hidden && !!e && wrap.contains(e) && e.tagName === 'IFRAME';
            }));
            const alone = cover && await eventually(() => kids(page.mainFrame())[1].evaluate(() => !!(window.Board21 && Board21.context && Board21.context.standalone)));
            if (cover) { await tap('[data-act="unbare"]', 'Back to the window'); await page.waitForTimeout(800); }
            done = cover && alone && await page.evaluate(() => document.getElementById('b21-dev').shadowRoot.querySelector('.barewrap').hidden) && await panel() === 'Checks';
            what = 'the widget shows on its own, over the panel, and Back to the window returns';
          }
          ok(done && !await menuOpen(), `${px}, ${HEAD[name]} open: tapping “${it.label}” works (${what}) and closes the menu`);
          // Tapping outside the menu closes it: on the panel, and on a wide pane on the board beside it.
          await tap('[data-act="more"]', '⋯'); await page.waitForTimeout(150);
          const h = await page.evaluate(() => { const q = document.getElementById('b21-dev').shadowRoot.querySelector('.dhead h2').getBoundingClientRect(); return { x: q.left + 6, y: q.top + q.height / 2 }; });
          await page.mouse.click(h.x, h.y); await page.waitForTimeout(150);
          const afterPanel = await menuOpen();
          let afterBoard = false, spotB = null;
          if (wide) {
            spotB = await onBoard();
            await tap('[data-act="more"]', '⋯'); await page.waitForTimeout(150);
            await page.mouse.click(spotB.x, spotB.y); await page.waitForTimeout(300);
            afterBoard = await menuOpen();
          }
          ok(!afterPanel && !afterBoard && (!spotB || spotB.board), `${px}, ${HEAD[name]} open: tapping outside the menu closes it (on the panel${wide ? ', on the board' : ''}: ${afterPanel ? 'stayed open' : 'closed'}${wide ? `, ${afterBoard ? 'stayed open' : 'closed'}` : ''})`);
        } catch (err) { ok(false, `${px}, ${HEAD[name]} open: stopped early (${String(err && err.message || err).split('\n')[0]})`); }
      }
      ok(!unseen.size, `${px}: every control tapped above showed where it is, with the toolbar unscrolled (${[...unseen].join(', ') || 'all of them'})`);

      if (wide) {
        // A widget that keeps the keyboard on its own field: ⋯ stays open until a tap, and its items still work.
        await page.goto(BASE + '__dev/keeps-focus.html');
        ok(await up() && await eventually(() => page.evaluate(() => { const r = document.getElementById('b21-dev').shadowRoot; return r.activeElement === r.querySelector('.board'); })),
          `${px}: a widget that keeps its field focused is up, with the keyboard`);
        await tap('[data-act="more"]', '⋯'); await page.waitForTimeout(2000);
        const still = await menuOpen();
        const it = (await items()).find(i => i.act === 'open2' && i.top), n = await B(() => window.__board21.state.wins.size);
        if (it) await page.mouse.click(it.x, it.y);
        const opened = !!it && await eventually(() => board().evaluate(m => window.__board21.state.wins.size === m + 1, n));
        ok(still && opened && !await menuOpen(), `${px}: beside a widget that keeps its field focused, ⋯ stays open (${still ? 'open' : 'closed by itself'} after 2 s), and “Open another window” works (${opened ? 'it opened' : 'it didn’t'})`);
      } else {
        // The widget on its own: Back to the window shows, and returns.
        await reset(); await tap('[data-act="more"]', '⋯'); await tap('.pop [data-act="bare"]', 'Show the widget on its own'); await page.waitForTimeout(400);
        const back = await spot('[data-act="unbare"]');
        await tap('[data-act="unbare"]', 'Back to the window'); await page.waitForTimeout(800);
        ok(back.shown && await page.evaluate(() => document.getElementById('b21-dev').shadowRoot.querySelector('.barewrap').hidden),
          `${px}, the widget on its own: “Back to the window” shows, and tapping it returns (${back.shown ? 'shown' : `at ${Math.round(back.x)} px, under ${back.at}`})`);
        // The widget lab, whose toolbar also has Edit code: Data, Events, Checks, Edit code and ⋯ show, and ⋯ opens.
        await page.goto(BASE + 'sdk/lab.html'); await page.fill('#code', DEV_WIDGET('../../sdk/board21.js')); await page.click('#run');
        ok(await up(), `${px}, the widget lab: the widget is up`);
        off = await notShown(BAR.concat([['[data-act="edit"]', 'Edit code'], ['[data-k="theme"]', 'Theme'], ['.size output', 'Size']])); fit = await fits();
        ok(!off.length && fit === 'fits', `${px}, the widget lab: the toolbar fits the pane, with Data, Events, Checks, Edit code, ⋯, Theme and Size on top (${fit}; ${off.join('; ') || 'all shown'})`);
        await tap('[data-act="more"]', '⋯'); await page.waitForTimeout(150);
        const its = await items();
        ok(await menuOpen() && its.length === 8 && its.every(i => i.top), `${px}, the widget lab: ⋯ opens, every item on top (${its.filter(i => !i.top).map(i => `${i.label}: under ${i.at}`).join('; ') || its.length + ' items'})`);
        // At 800 px one row fits the dev window's toolbar but not the lab's, which also has Edit code.
        await reset(); await page.setViewportSize({ width: 800, height: 768 }); await page.waitForTimeout(400);
        off = await notShown(BAR.concat([['[data-act="edit"]', 'Edit code']])); fit = await fits();
        ok(!off.length && fit === 'fits', `800 px, the widget lab: the toolbar fits the pane, with Data, Events, Checks, Edit code and ⋯ on top (${fit}; ${off.join('; ') || 'all shown'})`);
      }
      if (errors.length) ok(false, `${px}: no page errors: ` + errors.join(' | '));
      await ctx.close();
    }
  }],
  ['Developer mode: upload a widget file', async (browser) => {
    ok(stamped(), STAMPED);
    // The docs offer Upload file… only too: no path or address to type (the board has nowhere to type one now).
    const typed = ['README.md', 'docs/WIDGET-SDK.md', 'docs/AI-PROMPT.md', 'docs/DATA-FORMAT.md'].flatMap(f =>
      (fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\s+/g, ' ').match(/\b(enter|entering|type|typing)\b[^.]{0,40}?\b(path|address)\b/gi) || []).map(m => `${f}: ${m}`));
    ok(typed.length === 0, 'the docs don’t tell anyone to type or enter a widget’s path or address (' + JSON.stringify(typed) + ')');
    if (!stamped()) return;   // (no offline copy is saved then)
    // Every uploaded file carries this mark in its code: it must never turn up in anything that leaves the device.
    const MARK = 'UPLOADED-CODE-7f3a91';
    const dir = OUT + 'upload' + path.sep; fs.mkdirSync(dir, { recursive: true });
    const W = (name, html) => { fs.writeFileSync(dir + name, html); return dir + name; };
    // Tries everything a sealed-off widget must not reach, says what it reached, and saves that with Board21.save.
    const probe = W('probe.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<script src="../../sdk/board21.js"></script>
<script type="application/json" id="board21-widget">{"id":"probe","name":"Probe","version":"1.0.0","window":{"width":460,"height":320}}</script>
<title>Probe</title></head><body><pre id="out">waiting</pre><script>
/* ${MARK} */
(async () => {
  const r = { origin: self.origin, mode: document.compatMode };
  const now = (k, fn) => { try { r[k] = fn() ? 'reached' : 'blocked'; } catch (e) { r[k] = 'blocked'; } };
  now('parentDocument', () => !!parent.document);
  now('parentBoard', () => !!parent.__board21);
  now('topBoard', () => !!top.__board21);
  now('localStorage', () => !!localStorage);
  now('cookie', () => document.cookie.includes('b21secret'));
  now('serviceWorker', () => !!navigator.serviceWorker.controller);
  now('otherWindows', () => Array.from({ length: parent.frames.length }, (_, i) => parent.frames[i]).some(f => { if (f === window) return false; try { return !!f.document; } catch (e) { return false; } }));
  const later = (k, fn) => Promise.race([(async () => fn())().then(v => v ? 'reached' : 'blocked', () => 'blocked'), new Promise(res => setTimeout(() => res('blocked'), 2500))]).then(v => { r[k] = v; });
  const idb = name => new Promise((res, rej) => { const o = indexedDB.open(name); o.onsuccess = () => res(o.result.objectStoreNames.length > 0); o.onerror = () => rej(o.error); });
  await Promise.all([
    later('boardDatabase', () => idb('21Board')),
    later('historyDatabase', () => idb('21Board-history')),
    later('fetchBoard', () => fetch(document.baseURI).then(x => x.ok)),
    later('fetchSdk', () => fetch(new URL('sdk/board21.js', document.baseURI)).then(x => x.ok)),
    later('image', () => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(true); i.onerror = rej; i.src = new URL('icons/icon-192.png', document.baseURI); })),
    later('caches', async () => (await caches.keys()).length > 0),
    later('folder', async () => !!(await (await navigator.storage.getDirectory()).getDirectoryHandle('21Board')))
  ]);
  // Pretends to be another 21Board tab that erased the board; puts markup in the board's own menu.
  try { new BroadcastChannel('21board-sync').postMessage({ tab: 'probe', keys: ['settings'], op: 'reload', erased: true }); } catch (e) { /* not even that */ }
  r.connected = await Board21.ready().then(ctx => !ctx.standalone);
  Board21.menu.set([{ id: 'a', label: 'A <i>', icon: '<svg viewBox="0 0 24 24"><style>#desk{outline:9px solid red}</style><img src="https://example.com/x.png"/><circle cx="12" cy="12" r="4"/></svg>' }]);
  window.__probe = r;
  document.getElementById('out').textContent = JSON.stringify(r, null, 1);
  await Board21.save({ probe: r });
})();
</script></body></html>`);
    const PROBES = ['parentDocument', 'parentBoard', 'topBoard', 'localStorage', 'cookie', 'serviceWorker', 'otherWindows', 'boardDatabase', 'historyDatabase', 'fetchBoard', 'fetchSdk', 'image', 'caches', 'folder'];
    const noSdk = W('no-sdk.html', `<!DOCTYPE html><html><head><meta charset="utf-8"><title>No SDK tag</title></head><body><b id="s">waiting</b><script>
/* ${MARK} */ Board21.ready().then(ctx => { document.getElementById('s').textContent = ctx.standalone ? 'standalone' : 'connected'; Board21.save({ hi: 1 }); });
</script></body></html>`);
    const counter = v => W(`counter-${v}.html`, `<!DOCTYPE html><html><head><!-- Load it with <script src="../../sdk/board21.js"></script> --><script src="https://example.com/sdk/board21.js"></script>
<script type="application/json" id="board21-widget">{"id":"counter","name":"Counter <b>","window":{"width":300,"height":200}}</script>
</head><body><b id="v">${v}</b><script>/* ${MARK} */ Board21.ready().then(ctx => { document.body.dataset.on = ctx.standalone ? 'no' : 'yes'; });</script></body></html>`);
    const errors = [], csp = [];
    const ctx = await browser.newContext({ viewport: { width: 1400, height: 860 }, acceptDownloads: true });
    await ctx.addInitScript(DRIVE_PICK);
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (/Content Security Policy/.test(m.text())) csp.push(m.text()); });
    const B = (fn, arg) => page.evaluate(fn, arg);
    const frame = (p, ik) => p.frameLocator(`.win[data-ikey="${ik}"] iframe`);
    const records = p => p.evaluate(() => new Promise((res, rej) => { const o = indexedDB.open('21Board'); o.onerror = () => rej(o.error); o.onsuccess = () => { const q = o.result.transaction('records').objectStore('records').getAll(); q.onsuccess = () => { o.result.close(); res(Object.fromEntries(q.result.map(r => [r.key, r.value]))); }; }; }));
    const settings = p => openSettings(p, ['advanced']);
    const dialogSays = async () => { const t = await page.locator('#modal.open').innerText().catch(() => ''); await page.click('#modal.open .btn').catch(() => {}); await page.waitForTimeout(150); return t; };
    await page.goto(BASE); await freeBoard(page);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });   // the offline copy is ready
    await B(() => { document.cookie = 'b21secret=1'; window.__board21.openWidget('notes'); });
    await page.waitForTimeout(1200);
    await fillNote(frame(page, 'notes:1'), 'Secret class note'); await page.waitForTimeout(500);

    // ---- Settings → Developer mode → Test a widget offers Upload file… only (no path to type).
    await settings(page);
    ok(await page.locator('#settings [data-act="dev-upload"]').count() === 0, 'Upload file… is hidden until Developer mode is on');
    await page.click('#settings [data-act="devmode"]'); await page.waitForTimeout(200);
    const devRows = await page.locator('#settings .row', { has: page.locator('[data-act="devmode"], [data-act="dev-upload"]') }).allInnerTexts();
    ok(await page.locator('#settings [data-act="dev-upload"].primary').count() === 1 && await page.locator('#set-dev-path, #settings [data-act="dev-add"]').count() === 0 &&
      await page.locator('#settings .row', { has: page.locator('[data-act="dev-upload"]') }).locator('input').count() === 0 && devRows.length === 2 && !/\bpath\b/i.test(devRows.join(' ')),
      'with Developer mode on, Test a widget offers Upload file… only: no path to type and no Add (' + JSON.stringify(devRows) + ')');
    // ---- Files that can't be used are refused, with a plain message.
    const txt = W('notes.txt', 'just text'), big = W('big.html', '<!DOCTYPE html><p>' + 'x'.repeat(5 * 1048576)), plain = W('plain.html', 'hello there');
    await page.setInputFiles('#widget-input', txt); await page.waitForTimeout(300);
    ok((await dialogSays()).includes('Choose the widget’s .html file.'), 'a file that isn’t .html is refused: “Choose the widget’s .html file.”');
    await page.setInputFiles('#widget-input', big); await page.waitForTimeout(500);
    ok((await dialogSays()).includes('A widget can’t be larger than 5 MB.'), 'a file over 5 MB is refused, saying how big a widget file can be');
    await page.setInputFiles('#widget-input', plain); await page.waitForTimeout(300);
    ok((await dialogSays()).includes('isn’t a web page'), 'a file that isn’t a web page is refused');
    ok(await B(() => window.__board21.state.devFiles.size) === 0, 'nothing is kept from a refused file');

    // ---- Upload the probe with the button.
    await B(() => { window.__bc = 0; new BroadcastChannel('21board-sync').onmessage = e => { if (e.data && e.data.tab === 'probe') window.__bc++; }; });
    const before = await records(page);
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#settings [data-act="dev-upload"]')]);
    await chooser.setFiles(probe);
    const ik = 'dev-probe:1';
    ok(await eventually(() => B(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected && !!(window.__board21.state.data.get(ik) || {}).probe; }, ik)),
      'the uploaded file opens in a window as “dev-probe”, connects, and its Board21.save reaches the board');
    const info = await B(ik => { const w = window.__board21.state.wins.get(ik); return { name: w.widget.name, sandbox: w.iframe.getAttribute('sandbox'), head: w.iframe.getAttribute('srcdoc').slice(0, 80), w: w.disp.w, h: w.disp.h, item: Array.from(document.querySelectorAll('#settings .inst-list')).pop().innerText }; }, ik);
    ok(info.name === 'Probe (test)' && info.w === 460 && info.h === 360, `it is named and sized from its manifest block (${info.name}, ${info.w}×${info.h - 40})`);
    ok(/Probe \(test\)\s*Uploaded file: probe\.html/.test(info.item), 'Settings lists it as an uploaded file by its file name: ' + JSON.stringify(info.item));
    ok(!/allow-same-origin/.test(info.sandbox) && info.head.startsWith('<!DOCTYPE html><meta http-equiv="Content-Security-Policy"'), `it runs sealed off (sandbox “${info.sandbox}”), the policy first in its page`);
    const r = await frame(page, ik).locator('html').evaluate(() => window.__probe);
    const reached = PROBES.filter(k => r[k] !== 'blocked');
    ok(r.origin === 'null' && reached.length === 0 && r.mode === 'CSS1Compat',
      `sealed off: parent.document, the board's globals, its databases (boards and board history), localStorage, cookies, the offline copy, other windows, the folder, and requests to the board's own address are all out of reach (${reached.length ? 'REACHED: ' + reached.join(', ') : 'all blocked'})`);
    const after = await records(page);
    const others = recs => JSON.stringify(Object.keys(recs).filter(k => !k.includes('dev-probe')).sort().map(k => [k, recs[k]]));
    ok(others(before) === others(after) && after['data:1:notes:1'].text === 'Secret class note', 'the board’s other records are unchanged');
    ok(await B(() => window.__bc) === 0 && await B(() => window.__board21.state.insts.has('notes:1')), 'it can’t talk to the board’s other tabs (pretending to be one that erased the board)');
    await page.keyboard.press('Escape');
    await page.click(`.win[data-ikey="${ik}"] .win-label`); await page.waitForTimeout(300);
    ok(await page.locator('#menu [data-id="a"]').innerText() === 'A <i>' && await page.locator('#menu img, #menu style, #menu [data-id="a"] svg').count() === 0 &&
      await B(() => getComputedStyle(document.getElementById('desk')).outlineStyle) !== 'solid', 'its menu items are shown as text, without icons: nothing it sends becomes markup in the board');
    await page.keyboard.press('Escape');
    await settings(page);
    ok(after['devfile:dev-probe'] && after['devfile:dev-probe'].src.includes(MARK), 'the file’s text is kept on this device (its own record, devfile:dev-probe)');

    // Its text is in Inter: the board puts the face into the sealed page, from the offline copy.
    const fontProbe = W('font-probe.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><script src="../../sdk/board21.js"></script>
<title>Font probe</title><style>body { font-family: var(--b21-font); }</style></head><body><b id="s">Il1 Готово</b><script>/* ${MARK} */</script></body></html>`);
    await page.setInputFiles('#widget-input', fontProbe);
    const fk = 'dev-font-probe:1';
    await eventually(() => B(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, fk));
    const interIn = () => frame(page, fk).locator('html').evaluate(() => ({ font: getComputedStyle(document.getElementById('s')).fontFamily, faces: Array.from(document.fonts).filter(f => f.family.replace(/"/g, '') === 'Inter').map(f => f.status) }));
    ok(await eventually(async () => { const x = await interIn(); return /^"?Inter"?,/.test(x.font) && x.faces.includes('loaded'); }),
      `an uploaded widget’s text is in Inter, and its sealed frame has Inter loaded (${JSON.stringify(await interIn())})`);
    await B(ik => window.__board21.deleteInstance(ik), fk);
    // With the font answered 404, or never answered, an uploaded widget still starts, in the device's font.
    for (const [how, answer] of [['answered 404', r => r.fulfill({ status: 404, body: 'Not found' })], ['never answered', () => new Promise(() => {})]]) {
      const c404 = await browser.newContext({ viewport: { width: 1400, height: 860 }, serviceWorkers: 'block' });
      await c404.route(/\/fonts\/Inter-21Board\.woff2$/, answer);
      const p4 = await c404.newPage(); p4.on('pageerror', e => { if (!/Service worker is disabled/.test(e.message)) errors.push(how + ' tab: ' + e.message); });   // (no offline worker in this tab)
      await p4.goto(BASE, { waitUntil: 'domcontentloaded' }); await boardUp(p4, { fonts: false });   // (a font never answered holds up the page's load event)
      await openSettings(p4, ['advanced']); await p4.click('#settings [data-act="devmode"]'); await p4.keyboard.press('Escape');
      await p4.setInputFiles('#widget-input', noSdk);
      const started = await eventually(async () => await frame(p4, 'dev-no-sdk-tag:1').locator('#s').textContent() === 'connected', 4000);
      const faces = started ? await frame(p4, 'dev-no-sdk-tag:1').locator('html').evaluate(() => Array.from(document.fonts).filter(f => f.family.replace(/"/g, '') === 'Inter').length) : -1;
      ok(started && faces === 0, `with the font file ${how}, an uploaded widget still starts within 4 s, with no Inter face (${started ? faces + ' faces' : 'it didn’t start'})`);
      await c404.close();
    }
    // ---- A file with no SDK tag still connects.
    await page.setInputFiles('#widget-input', noSdk);
    ok(await eventually(async () => await frame(page, 'dev-no-sdk-tag:1').locator('#s').textContent() === 'connected'), 'a file with no SDK tag still connects (the SDK is put in for it)');
    // ---- Board21.pickEmoji in an uploaded file: the board draws its sheet, and only the emoji goes back to the file.
    const picker = W('pick.html', `<!DOCTYPE html><html><head><script src="../../sdk/board21.js"></script>
<script type="application/json" id="board21-widget">{"id":"pick","name":"Pick","window":{"width":300,"height":200}}</script></head>
<body><button id="b">Pick</button> <b id="got">waiting</b><script>/* ${MARK} */ document.getElementById('b').onclick = async () => { document.getElementById('got').textContent = JSON.stringify(await Board21.pickEmoji({ title: 'Pick' })); };</script></body></html>`);
    await page.setInputFiles('#widget-input', picker);
    await eventually(() => B(() => { const w = window.__board21.state.wins.get('dev-pick:1'); return !!w && w.connected; }));
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await frame(page, 'dev-pick:1').locator('#b').click();
    const rainbow = page.locator('#emoji-sheet .b21ep-cell[data-ch="🌈"]').first();
    const sheetUp = await rainbow.waitFor({ timeout: 8000 }).then(() => true, () => false);
    if (sheetUp) await rainbow.click();
    ok(sheetUp && await eventually(async () => await frame(page, 'dev-pick:1').locator('#got').textContent() === '"🌈"'),
      `an uploaded file’s Board21.pickEmoji opens the board’s emoji sheet, and the pick reaches it (${await frame(page, 'dev-pick:1').locator('#got').textContent()})`);
    // With the picker open, a picture pasted in the file's own page stays there.
    await frame(page, 'dev-pick:1').locator('#b').click();
    const again = await rainbow.waitFor({ timeout: 8000 }).then(() => true, () => false);
    const dot = await pngOf(page, 64, 64);
    await frame(page, 'dev-pick:1').locator('body').evaluate((body, src) => {
      const t = new DataTransfer(), bytes = Uint8Array.from(atob(src.split(',')[1]), c => c.charCodeAt(0));
      t.items.add(new File([bytes], 'Dot.png', { type: 'image/png' }));
      body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: t, bubbles: true, cancelable: true }));
    }, dot);
    await page.waitForTimeout(600);
    const step = await page.evaluate(() => { const h = document.getElementById('emoji-sheet'); return h ? ['.b21ep-cell[data-ch]', '.b21ep-name'].map(q => Array.from(h.shadowRoot.querySelectorAll(q)).some(e => e.getClientRects().length)).join() : 'closed'; });
    ok(again && step === 'true,false', `a picture pasted in an uploaded file isn’t added to the teacher’s own images (${again}, ${step})`);
    await page.keyboard.press('Escape');
    await B(ik => window.__board21.deleteInstance(ik), 'dev-pick:1');

    // ---- It can't take its window to another site (where its policy wouldn't follow), and a page that takes its
    // place isn't the widget: the board stops talking to it.
    const away = BASE.replace('127.0.0.1', 'localhost') + '__dev/away.html';
    const leaver = (id, go) => W(id + '.html', `<!DOCTYPE html><html><head><script src="../../sdk/board21.js"></script>
<script type="application/json" id="board21-widget">{"id":"${id}","name":"${id}"}</script></head><body>${id}<script>
/* ${MARK} */ Board21.ready().then(async () => { await Board21.save({ note: 'class roster' }); setTimeout(() => { ${go} }, 300); });
</script></body></html>`);
    await page.setInputFiles('#widget-input', leaver('away', `location.href = ${JSON.stringify(away)} + '?' + encodeURIComponent(JSON.stringify(Board21.context.data));`));
    await page.setInputFiles('#widget-input', leaver('same-site', `location.href = 'widgets/notes/index.html';`));
    await page.setInputFiles('#widget-input', leaver('reloads', `location.reload();`));
    const left = ik => B(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.left && !w.connected && w.iframe.getAttribute('srcdoc').includes('This test widget left its page'); }, ik);
    ok(await eventually(() => left('dev-away:1')) && AWAY.length === 0, `a widget that sends its window to another site doesn’t get there (the other site isn’t even asked, ${AWAY.length} visits), and its window says it left its page`);
    ok(await eventually(() => left('dev-same-site:1')) && await eventually(() => left('dev-reloads:1')), 'one that goes to a page of this site, or reloads itself, gets the same note: the page in its place isn’t talked to');
    await page.waitForTimeout(500);
    ok(AWAY.length === 0 && await B(() => ['dev-away:1', 'dev-same-site:1', 'dev-reloads:1'].every(ik => window.__board21.state.data.get(ik).note === 'class roster')), 'their windows keep what the widget saved, and nothing more reaches the other site');
    await B(async () => { for (const ik of ['dev-away:1', 'dev-same-site:1', 'dev-reloads:1']) await window.__board21.deleteInstance(ik); });

    // ---- A second tab picks up an upload, a new version of it and its removal.
    const page2 = await ctx.newPage();
    page2.on('pageerror', e => errors.push('[tab 2] ' + e.message));
    await page2.goto(BASE); await page2.waitForTimeout(1500); await freeBoard(page2);
    await page.setInputFiles('#widget-input', counter('v1'));
    ok(await eventually(async () => await frame(page, 'dev-counter:1').locator('#v').textContent() === 'v1' && await frame(page, 'dev-counter:1').locator('body').getAttribute('data-on') === 'yes'),
      'a file whose SDK tag points elsewhere (after one in a comment) gets 21Board’s own SDK, and connects');
    ok(await eventually(async () => await frame(page2, 'dev-counter:1').locator('#v').textContent() === 'v1'), 'another tab shows the uploaded widget’s window too');
    ok(await B(() => window.__board21.state.wins.get('dev-counter:1').el.querySelector('.name').textContent) === 'Counter <b> (test)' &&
      await page.locator('.win[data-ikey="dev-counter:1"] .name b').count() === 0, 'its name is shown as text, never as markup');
    await page.setInputFiles('#widget-input', counter('v2'));
    ok(await eventually(async () => await frame(page, 'dev-counter:1').locator('#v').textContent() === 'v2'), 'uploading the same widget again replaces it: its open window shows the new version');
    ok(await eventually(async () => await frame(page2, 'dev-counter:1').locator('#v').textContent() === 'v2'), 'and so does the other tab’s');
    ok(await B(() => !window.__board21.state.insts.has('dev-counter:2') && window.__board21.state.devFiles.get('dev-counter').src.includes('v2')) &&
      await page.locator('.toast', { hasText: 'Counter <b> (test) is updated.' }).count() === 1, 'the same window, not a second one, and it says so');

    // ---- Nothing of the code leaves the device: Export (full and template), board history, the Drive folder.
    await page.keyboard.press('Escape');
    const download = async i => {
      await page.click(`.picker-btn.${i ? 'right' : 'left'}`); await page.click('[data-ctl="export"]'); await page.waitForTimeout(200);
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click(`#modal .btn[data-i="${i}"]`)]);
      const p = dir + `export-${i}.21board`; await dl.saveAs(p); return fs.readFileSync(p, 'utf8');
    };
    const full = await download(0), tpl = await download(1);
    ok(JSON.parse(full).instances.some(i => i.widgetId === 'dev-probe' && i.data && i.data.probe) && JSON.parse(tpl).kind === 'template', 'the exports have the uploaded widgets’ windows (and, in a full backup, their content)');
    ok(![full, tpl].some(t => t.includes(MARK) || t.includes('devfile') || t.includes('probe.html')), 'but no trace of their code, in a full backup or a blank template');
    await B(async () => { await window.__board21.link.choose(); });   // (Board Sync writes this device's file at once)
    const vid = await B(() => window.__board21.history.save('With uploads'));
    await page.waitForTimeout(1500);
    const version = await B(async id => JSON.stringify((await window.__board21.history.get(id)).body), vid);
    const folder = JSON.stringify(await readFolder(page)), copies = JSON.stringify(await readHistory(page));
    ok(!!vid && version.includes('dev-probe') && !version.includes(MARK) && !version.includes('devfile'), 'a Board history version has the window but no trace of the code');
    ok(folder.includes('dev-probe') && copies.includes('dev-probe') && !folder.includes(MARK) && !copies.includes(MARK), 'nor does the board sent to the Google Drive folder, or its history copy there');

    // ---- After a reload: the window reopens, connects, and has what it saved.
    await page.reload(); await page.waitForTimeout(1500);
    ok(await eventually(() => frame(page, ik).locator('html').evaluate(() => !!(window.Board21 && Board21.context && !Board21.context.standalone && Board21.context.data.probe))),
      'after a reload the uploaded widget opens again, connects and gets what it saved');

    // ---- Remove: the widget and its stored text go, here and in the other tab.
    await settings(page);
    await page.click('#settings [data-act="dev-remove"][data-val="dev-counter"]'); await page.waitForTimeout(800);
    const gone = p => p.evaluate(() => !window.__board21.catalog().some(a => a.id === 'dev-counter') && !window.__board21.state.wins.has('dev-counter:1') && !window.__board21.state.devFiles.has('dev-counter'));
    ok(await gone(page) && !('devfile:dev-counter' in await records(page)), 'Remove takes the widget away and deletes its stored text');
    ok(await eventually(() => gone(page2)), 'in the other tab too');
    await page.keyboard.press('Escape');
    await page2.close();

    // ---- The new widgets, and the starter, uploaded as files: they work under the policy.
    ok(csp.some(t => t.includes('connect-src')) && csp.some(t => t.includes('img-src')), 'the policy is in force: the probe’s requests were refused by it');
    csp.length = 0;
    // (A built-in widget goes up as one file with its words inside, as a teacher's own widget must be.)
    for (const [f, id] of [[oneFile('task-timer'), 'dev-task-timer'], [oneFile('first-then-board'), 'dev-first-then-board'], [path.join(ROOT, 'widgets/_template/index.html'), 'dev-my-widget']]) {
      await page.setInputFiles('#widget-input', f);
      ok(await eventually(() => B(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, id + ':1')) &&
        await frame(page, id + ':1').locator('html').evaluate(() => !!document.documentElement.getAttribute('data-b21-theme') && document.body.innerText.trim().length > 0),
        `${path.basename(f)} uploaded as a file opens, connects and shows itself`);
      if (id === 'dev-my-widget') continue;
      const langs = await B(id => (window.__board21.catalog().find(a => a.id === id) || {}).languages, id);
      ok(JSON.stringify(langs) === '["en","es","ru","uk"]', `${id} lists English, Spanish, Russian, and Ukrainian, from its manifest (${JSON.stringify(langs)})`);
    }
    await page.waitForTimeout(800);
    await page.screenshot({ path: OUT + '95-uploaded-widgets.png' });
    ok(csp.length === 0, 'and nothing they do is refused by the policy: ' + csp.slice(0, 3).join(' | '));

    // ---- A crafted .21board file never brings code that runs.
    await B(() => { window.__pwned = 0; addEventListener('message', e => { if (e.data && e.data.pwned) window.__pwned++; }); });
    const EVIL = `<script>try { top.document.title = 'PWNED'; } catch (e) {} parent.postMessage({ pwned: 1 }, '*'); top.postMessage({ pwned: 1 }, '*');</script><img src=x onerror="parent.postMessage({ pwned: 1 }, '*')">`;
    const win = (widgetId, i, data, config) => ({ widgetId, instance: 1, open: true, z: i + 1, rect: { x: 20 + i * 300, y: 20, w: 280, h: 300 }, data, config });
    const crafted = { format: '21board', formatVersion: 1, kind: 'full', board: { name: 'Crafted', devfile: EVIL, srcdoc: EVIL },
      devFiles: { 'dev-evil': { id: 'dev-evil', name: 'Evil', src: EVIL } }, records: [{ key: 'devfile:dev-evil', type: 'devfile', value: { id: 'dev-evil', name: 'Evil', src: EVIL, at: 1 } }],
      settings: { devMode: true, devWidgets: [{ id: 'dev-evil', name: 'Evil', entry: 'data:text/html,' + encodeURIComponent(EVIL) }] },
      instances: [win('dev-evil', 0, { src: EVIL, srcdoc: EVIL }, { src: EVIL }), win('dev-probe', 1, { src: EVIL }, { srcdoc: EVIL }), win('notes', 2, { text: 'from the file' }, null)] };
    fs.writeFileSync(dir + 'crafted.21board', JSON.stringify(crafted));
    await page.setInputFiles('#import-input', dir + 'crafted.21board'); await page.waitForTimeout(300);
    await page.click('#modal .btn:has-text("Replace this page")');   // Replace this page
    ok(await eventually(async () => await frame(page, 'notes:1').locator('#view').textContent() === 'from the file'), 'the crafted file is imported');
    await page.waitForTimeout(1500);
    const st = await B(() => { const b = window.__board21, s = b.state; return { pwned: window.__pwned, title: document.title, evil: b.catalog().some(a => a.id === 'dev-evil') || s.devFiles.has('dev-evil') || s.wins.has('dev-evil:1') || 'devWidgets' in s.settings, probe: s.devFiles.has('dev-probe') && s.wins.has('dev-probe:1') }; });
    const recs = await records(page);
    ok(st.pwned === 0 && st.title !== 'PWNED' && !st.evil && !('devfile:dev-evil' in recs),
      `nothing in it runs, and it can’t add a widget or a test widget’s code (${JSON.stringify(st)})`);
    ok(st.probe && recs['devfile:dev-probe'] && recs['inst:1:dev-evil:1'], 'the uploaded widgets stay (an import replaces the board, not this device’s test widgets); the file’s unknown widget is kept but not shown');

    // ---- Kiosk mode shows no Developer mode, even with it on.
    const kp = await ctx.newPage(); await kp.goto(BASE + '?kiosk=yes'); await kp.waitForTimeout(1200);
    await settings(kp);
    ok(await kp.locator('#settings [data-act="dev-upload"], #settings [data-act="devmode"]').count() === 0, 'kiosk mode has no Developer mode or Upload file…, even where it is on');
    await kp.close();

    // ---- Offline: the uploaded widget still opens and connects (its SDK comes from 21Board's offline copy).
    await ctx.setOffline(true);
    await page.reload(); await page.waitForTimeout(1500);
    ok(await eventually(() => B(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, ik)) &&
      await eventually(() => frame(page, ik).locator('html').evaluate(() => !!window.__probe && window.__probe.connected)), 'offline, an uploaded widget opens and connects');
    await ctx.setOffline(false);

    // ---- Erase everything removes uploaded widgets like the rest.
    await settings(page);
    await page.click('#settings [data-act="erase"]'); await page.waitForTimeout(200);
    await page.locator('#modal.open .btn', { hasText: /^Erase everything$/ }).click(); await page.waitForTimeout(1500);
    ok(!Object.keys(await records(page)).some(k => k.startsWith('devfile:')) && await B(() => window.__board21.state.devFiles.size === 0 && !window.__board21.catalog().some(a => a.sealed)), 'Erase everything deletes the uploaded widgets too');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();

    // ---- The board's policy follows its registry: a registered widget from another site still opens.
    const rc = await browser.newContext({ viewport: { width: 1400, height: 860 }, serviceWorkers: 'block' });
    await rc.route('**/widgets/registry.js', async r => r.fulfill({ status: 200, contentType: 'text/javascript',
      body: (await (await r.fetch()).text()) + `\nself.BOARD21_WIDGETS.push({ id: 'elsewhere', name: 'Elsewhere', entry: ${JSON.stringify(away + '?registered')} });` }));
    const rp = await rc.newPage(); await rp.goto(BASE); await rp.waitForTimeout(800);
    const seen = AWAY.length;
    await rp.evaluate(() => window.__board21.openWidget('elsewhere'));
    // (The registry's other sites are in the list too: the district apps.)
    const policy = await rp.evaluate(() => document.querySelector('meta[http-equiv="Content-Security-Policy"]').content.split(' '));
    ok(await eventually(async () => AWAY.length > seen) && policy[0] === 'frame-src' && policy[1] === "'self'" && policy.includes(new URL(away).origin) &&
      ['https://sketchapp.ccsd21.org', 'https://doccamapp.ccsd21.org'].every(o => policy.includes(o)),
      'a registered widget from another site still opens: the board allows its own site and the sites in its registry');
    await rc.close();

    // ---- A file that hangs (an endless loop). This browser, like iPad Safari, runs it in the board's own process,
    // so it freezes the board; its window would reopen, and freeze it, on every start.
    const hang = fixed => W('hang.html', `<!DOCTYPE html><html><head><script src="../../sdk/board21.js"></script>
<script type="application/json" id="board21-widget">{"id":"hang","name":"Hang"}</script></head><body><b id="b">running</b><script>
setTimeout(() => { let i = 0; while (i < 10) { ${fixed ? 'i++;' : '/* forgot i++ */'} } document.getElementById('b').textContent = 'fixed'; }, 300);
</script></body></html>`);
    const answers = (p, ms = 3000) => Promise.race([p.evaluate(() => true), new Promise(r => setTimeout(() => r(false), ms))]).catch(() => false);
    const hc = await browser.newContext({ viewport: { width: 1400, height: 860 } });
    const hp = await hc.newPage();
    await hp.goto(BASE); await hp.waitForTimeout(1200);
    await settings(hp); await hp.click('#settings [data-act="devmode"]'); await hp.waitForTimeout(200);
    await hp.setInputFiles('#widget-input', hang(false)); await hp.waitForTimeout(2500);
    if (await answers(hp)) ok(true, '(this browser keeps an uploaded widget in its own process: a hang can’t freeze the board, so nothing to check)');
    else {
      await hp.close({ runBeforeUnload: false }).catch(() => {});
      // The teacher gives up and opens 21Board again a minute later (the minute is pretended).
      const p2 = await hc.newPage();
      await p2.addInitScript(() => { try { const s = JSON.parse(localStorage.getItem('21board-devfile-starts') || '{}'); for (const k in s) s[k] -= 60000; localStorage.setItem('21board-devfile-starts', JSON.stringify(s)); } catch (e) { /* none */ } });
      await p2.goto(BASE); await p2.waitForTimeout(2500);
      const shows = (p, text) => p.evaluate(text => { const w = window.__board21.state.wins.get('dev-hang:1'); return !!w && (w.iframe.getAttribute('srcdoc') || '').includes(text); }, text);
      ok(await answers(p2) && await shows(p2, 'wasn’t started') && await shows(p2, 'stopped responding last time'),
        'after it froze the board, the next start leaves it stopped, and its window says so (the board can be used)');
      await settings(p2);
      ok(await p2.locator('#settings [data-act="dev-remove"][data-val="dev-hang"]').count() === 1, 'so it can be removed in Settings');
      await p2.setInputFiles('#widget-input', hang(true));
      ok(await eventually(async () => await p2.frameLocator('.win[data-ikey="dev-hang:1"] iframe').locator('#b').textContent() === 'fixed' && await p2.evaluate(() => window.__board21.state.wins.get('dev-hang:1').connected)),
        'uploading it again (fixed) starts it');
      await p2.close();
      // ?nodev: test widgets don't start, for a freeze the next start doesn't catch.
      const p3 = await hc.newPage();
      await p3.goto(BASE + '?nodev'); await p3.waitForTimeout(1500);
      ok(await p3.evaluate(() => !window.__board21.state.wins.has('dev-hang:1') && window.__board21.state.devFiles.has('dev-hang') && !window.__board21.catalog().some(a => a.sealed)), 'with ?nodev, uploaded widgets don’t start');
      await settings(p3);
      await p3.click('#settings [data-act="dev-remove"][data-val="dev-hang"]'); await p3.waitForTimeout(500);
      ok(await p3.evaluate(() => !window.__board21.state.devFiles.has('dev-hang') && localStorage.getItem('21board-devfile-starts') === '{}'), 'and one can be removed there');
    }
    await hc.close();
  }],

  ['Window menu: a widget’s submenus (open and choose, values, the keyboard and screen readers, Lock, two columns, the 24 and 16 limits, the dev window, and standalone)', async (browser) => {
    const errors = [];
    const SUB = [{ id: 'to:a', label: 'Winter break', value: 'Dec 21', checked: true }, { id: 'to:none', label: 'None yet', disabled: true }, { separator: true },
      { heading: true, label: 'Count' }, { id: 'count:all', label: 'Count all days', checked: false }, { id: 'count:school', label: 'Count school days only', checked: true }];
    const MENU = [{ id: 'plain', label: 'Plain row' }, { separator: true }, { id: 'count', label: 'Count down to', value: 'Winter break', sub: SUB },
      { id: 'school', label: 'School dates', sub: [{ id: 'school:none', label: 'None yet', disabled: true }] }, { label: 'No id', sub: [{ id: 'x', label: 'X' }] }];
    for (const screen of [{ name: '1366 × 768', viewport: { width: 1366, height: 768 } }, { name: '1920 × 1080 at Size 200%', viewport: { width: 1920, height: 1080 }, scale: 2 }]) {
      const ctx = await browser.newContext({ viewport: screen.viewport });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE); await boardUp(page); await freeBoard(page);
      if (screen.scale) { await page.evaluate(s => window.__board21.setBoardScale(s), screen.scale); await page.waitForTimeout(300); }
      await page.evaluate(() => window.__board21.openWidget('notes'));
      await eventually(() => page.evaluate(() => { const w = window.__board21.state.wins.get('notes:1'); return !!(w && w.connected && w.menuItems.length); }));
      const f = page.frameLocator('.win[data-ikey="notes:1"] iframe');
      // The test's menu, in place of Notes' own, and every id (and item label) the widget hears from it.
      const setMenu = items => f.locator('body').evaluate((b, items) => {
        if (!window.__got) { window.__got = []; Board21.on('menu', (id, item) => window.__got.push(id + '=' + (item ? item.label : ''))); const set = Board21.menu.set; window.__set = items => set.call(Board21.menu, items); Board21.menu.set = () => Promise.resolve(); }
        return window.__set(items);
      }, items);
      const got = () => f.locator('body').evaluate(() => window.__got.slice());
      const openMenu = async () => { if (await page.locator('#menu.open').count()) { await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(150); } await page.click('.win[data-ikey="notes:1"] .win-label'); await page.waitForTimeout(300); };
      const row = id => page.locator(`#menu [data-act="sub"][data-sub="${id}"]`);
      const flyout = () => page.evaluate(() => { const s = document.getElementById('menu-sub'), m = document.getElementById('menu'); if (!s.classList.contains('open')) return null; const a = s.getBoundingClientRect(), b = m.getBoundingClientRect();
        return { label: s.getAttribute('aria-label'), beside: a.left >= b.right - 1 || a.right <= b.left + 1, onScreen: a.left >= 0 && a.top >= 0 && a.right <= innerWidth && a.bottom <= innerHeight, items: [...s.querySelectorAll('[data-id]')].map(e => e.dataset.id), focus: document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.id || document.activeElement.dataset.sub || '' : '' }; });
      const focused = () => page.evaluate(() => { const a = document.activeElement; return a && a.dataset ? a.dataset.id || (a.dataset.sub ? 'row:' + a.dataset.sub : a.dataset.act || '') : ''; });
      await setMenu(MENU); await page.waitForTimeout(200);
      const S = screen.name;
      await openMenu();
      const r = await row('count').evaluate(b => ({ value: (b.querySelector('.value') || {}).textContent, more: !!b.querySelector('svg.more'), pop: b.getAttribute('aria-haspopup'), exp: b.getAttribute('aria-expanded'), role: b.getAttribute('role') }));
      ok(r.value === 'Winter break' && r.more && r.pop === 'menu' && r.exp === 'false' && r.role === 'menuitem' && !(await page.locator('#menu', { hasText: 'No id' }).count()),
        `${S}: a row with sub shows its value and a chevron, as a collapsed submenu; one with no id is left out (${JSON.stringify(r)})`);
      await row('count').click(); await page.waitForTimeout(250);
      let fl = await flyout();
      ok(!!fl && fl.label === 'Count down to' && fl.beside && fl.onScreen && fl.items.join() === 'to:a,to:none,count:all,count:school' && await row('count').getAttribute('aria-expanded') === 'true',
        `${S}: a tap opens #menu-sub beside the menu, named by its row (${JSON.stringify(fl)})`);
      await page.click('#menu-sub [data-id="to:none"]', { force: true }); await page.waitForTimeout(200);   // (force: Playwright won't tap what's aria-disabled)
      ok(!!(await flyout()) && (await got()).length === 0 && await page.locator('#menu-sub [data-id="to:none"]').getAttribute('aria-disabled') === 'true', `${S}: a disabled item does nothing`);
      await page.click('#menu-sub [data-id="to:a"]'); await page.waitForTimeout(250);
      ok((await got()).join() === 'to:a=Winter break', `${S}: a choice sends its id with the item (${await got()})`);
      // The keyboard.
      await page.focus('.win[data-ikey="notes:1"] .win-label'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
      await row('count').focus(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200);
      const k1 = await focused();
      await page.keyboard.press('ArrowDown'); const k2 = await focused();
      await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(150); const k3 = await focused(), open3 = !!(await flyout());
      await page.keyboard.press('Enter'); await page.waitForTimeout(150); const k4 = await focused();
      await page.keyboard.press('Escape'); await page.waitForTimeout(150); const k5 = await focused(), open5 = !!(await flyout()), menu5 = await page.locator('#menu.open').count();
      await page.keyboard.press('Escape'); await page.waitForTimeout(150); const menu6 = await page.locator('#menu.open').count();
      ok(k1 === 'to:a' && k2 === 'to:none' && k3 === 'row:count' && !open3 && k4 === 'to:a' && k5 === 'row:count' && !open5 && menu5 === 1 && menu6 === 0,
        `${S}: ArrowRight opens it on the checked item, the arrows reach a disabled one, ArrowLeft goes back to the row, Enter opens it, Escape closes the flyout and then the menu (${[k1, k2, k3, open3, k4, k5, open5, menu5, menu6].join(', ')})`);
      // Language's flyout and a widget's, one at a time.
      await openMenu(); await row('count').click(); await page.waitForTimeout(150);
      await page.click('#menu [data-act="lang"]'); await page.waitForTimeout(200);
      const a1 = await flyout(), a1row = await row('count').getAttribute('aria-expanded');
      await row('school').click(); await page.waitForTimeout(200);
      const a2 = await flyout(), a2lang = await page.locator('#menu [data-act="lang"]').getAttribute('aria-expanded');
      ok(!!a1 && a1.label === 'Language' && a1row === 'false' && !!a2 && a2.label === 'School dates' && a2.items.join() === 'school:none' && a2lang === 'false', `${S}: opening Language closes the widget’s flyout, and the other way round`);
      // A menu sent again while its flyout is open.
      await row('count').click(); await page.waitForTimeout(150);
      await page.focus('#menu-sub [data-id="count:all"]');
      await setMenu(MENU); await page.waitForTimeout(250);
      const b1 = await flyout();
      await setMenu([{ id: 'added', label: 'Added above' }].concat(MENU)); await page.waitForTimeout(250);
      const b2 = await flyout(), b2row = await row('count').getAttribute('aria-expanded');
      await setMenu(MENU.filter(i => i.id !== 'count')); await page.waitForTimeout(250);
      const b3 = await flyout();
      ok(!!b1 && b1.focus === 'count:all' && !!b2 && b2.label === 'Count down to' && b2row === 'true' && b2.focus === 'count:all' && !b3,
        `${S}: menu.set while open keeps the flyout and the keyboard where they were, on the same row when one is added above, and closes it when the row goes (${JSON.stringify([b1 && b1.focus, b2 && b2.label, b3])})`);
      await setMenu(MENU);
      // Lock: the widget's rows stay, Language goes.
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
      await lockBoard(page, 'widgets'); await openMenu();
      ok(await row('count').count() === 1 && !(await page.locator('#menu [data-act="lang"]').count()), `${S}: under Lock the submenu row stays and Language goes`);
      await row('count').click(); await page.waitForTimeout(200);
      ok(!!(await flyout()), `${S}: and its flyout still opens`);
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await unlockBoard(page);
      // 24 rows, in two columns: the flyout stays beside the menu, on screen.
      const many = Array.from({ length: 22 }, (_, i) => ({ id: 'r' + i, label: 'Row number ' + (i + 1) })).concat([{ id: 'count', label: 'Count down to', value: 'Off', sub: SUB }]);
      await setMenu(many); await page.setViewportSize({ width: screen.viewport.width, height: 520 }); await page.waitForTimeout(300);
      await openMenu();
      const cols = await page.locator('#menu.cols').count();
      await row('count').click(); await page.waitForTimeout(250);
      fl = await flyout();
      ok(cols === 1 && !!fl && fl.beside && fl.onScreen, `${S}: a menu of 24 rows in two columns places the flyout beside it, on screen (${cols}; ${JSON.stringify(fl)})`);
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.setViewportSize(screen.viewport); await page.waitForTimeout(300);
      // The 16 limit, a nested sub, swatches, and a 40-letter row with its date.
      const LONG = 'A forty-letter name for a field trip day';   // (40 letters)
      const big = Array.from({ length: 17 }, (_, i) => ({ id: 's' + i, label: 'Item ' + (i + 1) })); big[1] = { id: 'long', label: LONG, value: 'Dec 21' }; big[2] = { id: 'nest', label: 'Nested', sub: [{ id: 'n1', label: 'N1' }] };
      big[3] = { id: 'sw', label: 'Colors', swatches: [{ id: 'red', label: 'Red', color: '#ff0000' }] };
      await setMenu([{ id: 'count', label: 'Count down to', value: 'Dec 21', sub: big }]); await page.waitForTimeout(250);
      const kept = await page.evaluate(() => { const r = window.__board21.state.wins.get('notes:1').menuItems.find(i => i.id === 'count'); return { n: r.sub.length, nested: r.sub.some(i => i.sub) || r.sub.some(i => i.id === 'nest' || i.id === 'sw'), last: r.sub[r.sub.length - 1].id }; });
      ok(kept.n === 14 && !kept.nested && kept.last === 's15', `${S}: a 17th submenu item, a nested sub, and swatches are left out (${JSON.stringify(kept)})`);
      await openMenu(); await row('count').click(); await page.waitForTimeout(250);
      const whole = await page.locator('#menu-sub [data-id="long"]').evaluate(b => { const l = b.querySelector('.label'), v = b.querySelector('.value'), cs = getComputedStyle(l);
        return { label: l.textContent, wrapped: l.getBoundingClientRect().height > parseFloat(cs.lineHeight || '18') * 1.4 || l.scrollWidth <= l.clientWidth, cut: l.scrollWidth > l.clientWidth + 1 || cs.textOverflow === 'ellipsis' && l.scrollWidth > l.clientWidth, value: v.textContent, vcut: v.scrollWidth > v.clientWidth + 1 }; });
      ok(whole.label === LONG && !whole.cut && whole.value === 'Dec 21' && !whole.vcut, `${S}: a flyout row with a 40-letter label and a date shows every letter (${JSON.stringify(whole)})`);
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
      await ctx.close();
    }
    // The Calendar's Count down to row, counting down to a mark with a 40-letter name.
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, timezoneId: 'America/Chicago', locale: 'en-US' });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.clock.setFixedTime(new Date('2026-11-30T10:00:00-06:00'));
      await page.goto(BASE); await boardUp(page); await freeBoard(page);
      await page.evaluate(() => window.__board21.openWidget('calendar'));
      await eventually(() => page.evaluate(() => { const w = window.__board21.state.wins.get('calendar:1'); return !!(w && w.connected && w.menuItems.length); }));
      const LONG = 'A forty-letter name for a field trip day';
      await page.evaluate(async label => { const w = window.__board21.state.wins.get('calendar:1'), B = w.iframe.contentWindow.Board21; const d = { v: 1, marks: [{ id: 'long1', d: '2026-12-04', kind: 'trip', label }], imports: [] }, c = { v: 2, countTo: { mark: 'long1', d: '2026-12-04' } };
        await B.save(d); await B.saveConfig(c); w.post('data', { data: d, reason: 'remote' }); w.post('config', { config: c, reason: 'remote' }); }, LONG);
      await page.waitForTimeout(600);
      await page.click('.win[data-ikey="calendar:1"] .win-label'); await page.waitForTimeout(250);
      const value = await page.locator('#menu [data-act="sub"][data-sub="count"] .value').textContent();
      await page.click('#menu [data-act="sub"][data-sub="count"]'); await page.waitForTimeout(250);
      const it = await page.locator('#menu-sub [data-id="to:m:long1"]').evaluate(b => { const l = b.querySelector('.label'); return { label: l.textContent, cut: l.scrollWidth > l.clientWidth + 1, value: (b.querySelector('.value') || {}).textContent, on: b.getAttribute('aria-checked') }; });
      ok(value === 'Dec 4' && it.label === LONG && !it.cut && it.value === 'Dec 4' && it.on === 'true', `the Calendar’s Count down to row shows Dec 4 for a 40-letter mark, and its flyout row shows every letter (${value}; ${JSON.stringify(it)})`);
      await ctx.close();
    }
    // The dev window's Checks name a submenu over 16 items and one holding swatches, which the board leaves out.
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      const items = JSON.stringify([{ id: 'count', label: 'Count to', sub: Array.from({ length: 17 }, (_, i) => i === 3 ? { id: 'sw', label: 'Colors', swatches: [{ id: 'red', label: 'Red', color: '#ff0000' }] } : { id: 's' + i, label: 'Item ' + i }) }]);
      await ctx.route(BASE + 'test-submenu.html', r => r.fulfill({ status: 200, contentType: 'text/html', body: `<!DOCTYPE html><html lang="en"><head><script src="${BASE}sdk/board21.js"></script><meta charset="utf-8"><title>Submenu</title></head><body>x<script>Board21.ready().then(() => Board21.menu.set(${items}));</script></body></html>` }));
      await page.goto(BASE + 'test-submenu.html');
      const titles = await eventually(async () => (await page.evaluate(() => window.__board21DevWindow && window.__board21DevWindow.state().checks.map(c => c.title))).some(t => /submenu/i.test(t)), 15000)
        ? await page.evaluate(() => window.__board21DevWindow.state().checks.map(c => c.title)) : [];
      ok(titles.includes('A submenu has 17 items') && titles.includes('A submenu holds something the board leaves out'), `the dev window’s Checks name both (${titles.join(' | ')})`);
      await ctx.close();
    }
    // Standalone: the stand-in lists a submenu's items.
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE + 'widgets/sdk-playground/index.html#b21-bare'); await page.waitForTimeout(800);
      const form = page.locator('[data-call="Board21.menu.set"]');
      await form.locator('[data-example="submenu"]').click(); await form.locator('.run').click(); await page.waitForTimeout(400);
      const opts = await page.locator('select[data-b21-chrome] option').allTextContents();
      ok(opts.some(o => /Count to: 10/.test(o)), `standalone, the stand-in lists “Count to: 10” (${opts.join(' | ')})`);
      await ctx.close();
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['SDK: the lock reaches widgets', async (browser) => {
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    await page.evaluate(() => window.__board21.openWidget('notes'));
    await eventually(() => page.evaluate(() => { const w = window.__board21.state.wins.get('notes:1'); return !!(w && w.connected); }));
    const f = page.frameLocator('.win[data-ikey="notes:1"] iframe');
    const heard = () => f.locator('body').evaluate(() => { if (!window.__locks) { window.__locks = []; Board21.on('lock', v => window.__locks.push(v)); } return { locked: Board21.context.locked, heard: window.__locks.slice() }; });
    const a = await heard();
    await lockBoard(page, 'widgets'); await page.waitForTimeout(300);
    const b = await heard();
    await unlockBoard(page); await page.waitForTimeout(300);
    const c = await heard();
    ok(a.locked === false && b.locked === true && b.heard.join() === 'true' && c.locked === false && c.heard.join() === 'true,false', `context.locked is false, a lock sends lock with true and sets it, an unlock false (${JSON.stringify([a, b, c])})`);
    await lockBoard(page, 'widgets'); await page.reload(); await boardUp(page);
    await eventually(() => page.evaluate(() => { const w = window.__board21.state.wins.get('notes:1'); return !!(w && w.connected); }));
    const d = await page.frameLocator('.win[data-ikey="notes:1"] iframe').locator('body').evaluate(() => Board21.context.locked);
    ok(d === true, `a window opened while locked starts with context.locked true (${d})`);
    await unlockBoard(page);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['SDK: a slow start (a save before the board’s answer, and an answer after more than 4 seconds), and a page another site frames', async (browser) => {
    const errors = [], watch = p => { p.on('pageerror', e => errors.push(e.message)); return p; };
    const ctx = await browser.newContext({ viewport: { width: 1408, height: 860 } });
    const page = watch(await ctx.newPage());
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.keyboard.press('Escape');
    const full = await addWin(page, 'notes'), empty = await addWin(page, 'notes');
    const NOTE = { text: 'Math at 9' }, LOOK = { theme: 'sticky', color: 'green', fit: false, px: 30 }, PINK = { theme: 'sticky', color: 'pink', fit: false, px: 40 };
    await seedWin(page, full, NOTE, LOOK);
    const dir = OUT + 'upload' + path.sep; fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(dir + 'slow.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><script src="../../sdk/board21.js"></script>
<script type="application/json" id="board21-widget">{"id":"slow","name":"Slow","version":"1.0.0","window":{"width":320,"height":240}}</script><title>Slow</title></head><body></body></html>`);
    await page.setInputFiles('#widget-input', dir + 'slow.html');
    const up = 'dev-slow:1', all = [full, empty, up];
    ok(await eventually(() => page.evaluate(iks => iks.every(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }), all)), '(two notes, one with something saved, and an uploaded widget)');
    // From here the board's answer waits in each window, until answer().
    await ctx.addInitScript(() => {
      if (!/^b21-board:/.test(window.name)) return;
      window.addEventListener('message', e => {
        if (!e.isTrusted || !e.data || e.data.type !== 'init') return;
        e.stopImmediatePropagation();
        window.__answer = () => window.dispatchEvent(new MessageEvent('message', { data: e.data, origin: e.origin, source: e.source }));
      });
    });
    const each = fn => Promise.all(all.map(ik => frameNamed(page, ik).evaluate(fn)));
    const start = async () => { await page.reload(); await boardUp(page); return eventually(async () => (await each(() => !!window.__answer)).every(Boolean)); };
    const answer = async () => { await each(() => window.__answer()); await page.waitForTimeout(500); };
    const shows = ik => frameNamed(page, ik).evaluate(() => document.getElementById('t').value);
    const saved = ik => page.evaluate(async ik => { const r = Object.fromEntries((await window.__board21.store.getAll()).map(x => [x.key, x.value])), b = window.__board21.state.boardId; return JSON.stringify([r[`data:${b}:${ik}`], r[`conf:${b}:${ik}`]]); }, ik);

    // Typed in, and set, before the answer.
    const held = await start();
    for (const [ik, text] of [[full, 'x'], [empty, 'Quiz Friday']]) {
      await page.locator(`.win[data-ikey="${ik}"] iframe`).click(); await page.keyboard.type(text);
      await frameNamed(page, ik).evaluate(c => { window.__kept = Board21.saveConfig(c).then(() => 'answered', e => e.message); }, PINK);
    }
    const early = (await each(() => Board21.context === null)).every(Boolean);
    await answer();
    const f = await shows(full), e = await shows(empty), done = await Promise.all([full, empty].map(ik => frameNamed(page, ik).evaluate(() => window.__kept)));
    ok(held && early && f === NOTE.text && await saved(full) === JSON.stringify([NOTE, LOOK]), `typed in before the board answers, a note keeps what was saved, and its settings, on screen and in storage (${f}, ${await saved(full)})`);
    ok(e === 'Quiz Friday' && await saved(empty) === JSON.stringify([{ text: 'Quiz Friday' }, PINK]), `an empty note keeps what was typed, and its settings (${e}, ${await saved(empty)})`);
    ok(done.join() === 'answered,answered', `each early save’s promise resolves (${done})`);

    // An answer that takes longer than the SDK waits for one on a page another site frames.
    await start();
    await page.waitForTimeout(4500);   // (that wait is 4 s)
    const waits = await each(() => Board21.context === null);
    await answer();
    const on = await each(() => Board21.embedded), late = await shows(full);
    const alone = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('21board:standalone:')));
    ok(waits.every(Boolean) && on.every(Boolean) && late === NOTE.text && !alone.length, `every window waits for the board, then shows what is saved (${JSON.stringify([waits, on, late, alone])})`);
    await ctx.close();

    // Another site frames a widget's page: only 21Board's own site is heard as the board.
    const ctx2 = await browser.newContext({ viewport: { width: 800, height: 600 } }), other = watch(await ctx2.newPage());
    await other.goto(BASE.replace('127.0.0.1', 'localhost') + '__dev/framed.html');
    const framed = () => frameNamed(other, 'notes:1').evaluate(() => JSON.stringify([Board21.context && Board21.context.standalone, document.getElementById('t').value]));
    const loaded = await eventually(async () => await framed() === '[null,""]', 3000);
    await other.evaluate(() => window.frames[0].postMessage({ b21: 1, type: 'init', context: { data: { text: 'From elsewhere' }, theme: 'light', window: {} } }, '*'));
    ok(loaded && await eventually(async () => await framed() === '[true,""]'), `a page another site frames takes nothing from it, and runs on its own (${await framed()})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx2.close();
  }],
  ['SDK: Reduce motion reaches widgets (context.lessMotion, data-b21-motion on <html>, Board21.lessMotion, the motion event, at load and live, the device’s own setting too, and a widget made by others calms down)', async (browser) => {
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    // (in each window, what <html> says as its page is parsed, before the board has answered)
    await ctx.addInitScript(() => { if (window.top !== window) document.addEventListener('DOMContentLoaded', () => { window.__motionAtStart = document.documentElement.getAttribute('data-b21-motion'); }); });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const up = () => eventually(() => page.evaluate(() => { const w = window.__board21.state.wins.get('notes:1'); return !!(w && w.connected); }));
    await page.evaluate(() => window.__board21.openWidget('notes')); await up();
    const f = () => page.frameLocator('.win[data-ikey="notes:1"] iframe').locator('body');
    // A widget's own moving effects, as any widget might have them: a transition and an endless animation.
    const look = () => f().evaluate(() => {
      if (!window.__heardMotion) { window.__heardMotion = []; Board21.on('motion', v => window.__heardMotion.push(v)); }
      let e = document.getElementById('mine');
      if (!e) { e = document.createElement('i'); e.id = 'mine'; e.style.cssText = 'transition: opacity 2s; animation: mine 3s linear infinite'; document.body.append(e); }
      const cs = getComputedStyle(e);
      return { ctx: Board21.context.lessMotion, now: Board21.lessMotion, attr: document.documentElement.getAttribute('data-b21-motion'), heard: window.__heardMotion.join(), start: window.__motionAtStart,
        quick: parseFloat(cs.transitionDuration) < 0.001 && parseFloat(cs.animationDuration) < 0.001 && cs.animationIterationCount === '1' };
    });
    const flip = async to => { await openSettings(page, ['advanced']); await page.click('#settings [data-act="motion"]'); await page.waitForFunction(v => window.__board21.state.settings.motion === v, to); await page.keyboard.press('Escape'); await page.waitForTimeout(300); };
    const a = await look();
    ok(a.ctx === false && a.now === false && a.attr === null && !a.quick, `off: context.lessMotion and Board21.lessMotion are false, <html> has no data-b21-motion, and the widget moves as it likes (${JSON.stringify(a)})`);
    await flip('less');
    const b = await look();
    ok(b.ctx === true && b.now === true && b.attr === 'less' && b.heard === 'true' && b.quick,
      `Reduce motion turned on: the open window hears motion with true, Board21.lessMotion and context.lessMotion are true, <html> says data-b21-motion="less", and the widget’s own transition and endless animation end at once (${JSON.stringify(b)})`);
    await page.reload(); await boardUp(page); await up();
    const c = await look();
    ok(c.start === 'less' && c.ctx === true && c.now === true && c.attr === 'less' && c.quick, `a window opened with it on starts calm, before the board has answered (${JSON.stringify(c)})`);
    // A widget made by others, uploaded in Developer mode: its sealed frame can't reach the board's page, and it starts
    // calm too.
    const dir = OUT + 'upload' + path.sep; fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(dir + 'calm.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><script src="../../sdk/board21.js"></script>
<script type="application/json" id="board21-widget">{"id":"calm","name":"Calm","version":"1.0.0","window":{"width":320,"height":240}}</script>
<title>Calm</title></head><body><script>window.__start = document.documentElement.getAttribute('data-b21-motion') + ' ' + Board21.lessMotion;</script></body></html>`);
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.keyboard.press('Escape');
    await page.setInputFiles('#widget-input', dir + 'calm.html');
    await eventually(() => page.evaluate(() => { const w = window.__board21.state.wins.get('dev-calm:1'); return !!(w && w.connected); }));
    const u = await page.frameLocator('.win[data-ikey="dev-calm:1"] iframe').locator('html').evaluate(() => window.__start);
    ok(u === 'less true', `an uploaded widget starts calm too, before the board has answered (${u})`);
    await flip('auto');
    const d = await look();
    ok(d.now === false && d.attr === null && d.heard === 'false' && !d.quick, `turned off: motion with false, and the widget moves again (${JSON.stringify(d)})`);
    // The device asks for less motion, with the setting off: the same, live.
    await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForTimeout(300);
    const e = await look();
    await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.waitForTimeout(300);
    const g = await look();
    ok(e.now === true && e.attr === 'less' && e.quick && e.heard === 'false,true' && g.now === false && g.attr === null && g.heard === 'false,true,false',
      `the device asking for less motion does the same, once each way (${JSON.stringify([e, g])})`);
    // A widget on its own follows the device.
    const bare = await ctx.newPage(); bare.on('pageerror', x => errors.push('on its own: ' + x.message));
    await bare.emulateMedia({ reducedMotion: 'reduce' });
    await bare.goto(BASE + 'widgets/notes/index.html#b21-bare'); await bare.waitForFunction(() => window.Board21 && Board21.context);
    const h = await bare.evaluate(() => ({ now: Board21.lessMotion, attr: document.documentElement.getAttribute('data-b21-motion') }));
    ok(h.now === true && h.attr === 'less', `a widget on its own, outside 21Board, follows the device (${JSON.stringify(h)})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['SDK: Board21.window.setSize(w, h, { inPlace: true }) keeps the window’s top-left exactly, grows over a window below, stops at the board’s edges, and leaves a window that fills the board as it is', async (browser) => {
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const a = await addWin(page, 'notes'), b = await addWin(page, 'notes');
    await eventually(() => page.evaluate(ks => ks.every(k => { const w = window.__board21.state.wins.get(k); return !!(w && w.connected); }), [a, b]));
    const B = await page.evaluate(() => { const b = window.__board21.boundsRect(); return { w: b.w, h: b.h }; });
    // Two windows, one just below the other, on spots no snap would keep (101, 203).
    await page.evaluate(([a, b]) => { const B = window.__board21; B.setRect(a, { x: 101, y: 203, w: 400, h: 300 }); B.setRect(b, { x: 101, y: 511, w: 400, h: 300 }); B.focusWin(a); }, [a, b]);
    await page.waitForTimeout(400);
    const rect = k => page.evaluate(k => { const d = window.__board21.state.wins.get(k).disp; return { x: d.x, y: d.y, w: d.w, h: d.h }; }, k);
    const size = (k, w, h, o) => page.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate((html, [w, h, o]) => Board21.window.setSize(w, h, o), [w, h, o]).then(() => page.waitForTimeout(500));
    const say = r => `${r.x}, ${r.y}, ${r.w} × ${r.h}`;
    await size(a, 400, 400, { inPlace: true });
    let r = await rect(a);
    const over = r.y + r.h - (await rect(b)).y;
    ok(r.x === 101 && r.y === 203 && r.w === 400 && r.h === 440 && over > 0, `{ inPlace: true }: 100 px taller, its top-left kept to the pixel and over the window below by ${over} px (${say(r)})`);
    await size(a, 5000, 5000, { inPlace: true });
    r = await rect(a);
    ok(r.x === 101 && r.y === 203 && Math.abs(r.x + r.w - B.w) < 1 && Math.abs(r.y + r.h - B.h) < 1, `asked for more than fits, it stops at the board’s right and bottom edges, its top-left kept (${say(r)} on a ${B.w} × ${B.h} board)`);
    await page.evaluate(a => window.__board21.setMaximized(a, true), a); await page.waitForTimeout(400);
    const full = JSON.stringify(await rect(a)), saved = await page.evaluate(a => JSON.stringify(window.__board21.state.insts.get(a).rect), a);
    await size(a, 300, 200, { inPlace: true });
    ok(JSON.stringify(await rect(a)) === full && await page.evaluate(a => !!window.__board21.state.insts.get(a).maximized && JSON.stringify(window.__board21.state.insts.get(a).rect), a) === saved,
      'a window that fills the board stays as it is, and keeps the size it goes back to');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Third-party files: every one listed, with its hash (tools/vendor.js --check)', async () => {
    const r = require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'tools', 'vendor.js'), '--check'], { encoding: 'utf8', timeout: 60e3 });
    for (const line of String(r.stdout || '').split('\n').filter(l => /^  /.test(l)).slice(0, 20)) console.log('   ' + line.trim());
    ok(r.status === 0, `tools/vendor.js --check: ${String(r.stdout || r.stderr || '').trim().split('\n').pop()}`);
  }],
  ['SDK: Board21.pdf() (loaded once on first use, in any widget; read() keeps a PDF up to 10 MB whole and turns away a bigger one, a picture, and an empty file; open() counts, sizes, and draws pages, never over 16,777,216 pixels; a password and a broken PDF; four stand-ins for built-ins an older browser lacks)', async (browser) => {
    const errors = [], b64 = n => fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', n)).toString('base64');
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const fetched = []; page.on('request', r => { if (/sdk\/pdf/.test(r.url())) fetched.push(r.url()); });
    await page.evaluate(() => window.__board21.openWidget('notes'));
    await eventually(() => page.evaluate(() => { const w = window.__board21.state.wins.get('notes:1'); return !!(w && w.connected); }));
    const f = page.frameLocator('.win[data-ikey="notes:1"] iframe').locator('body');
    ok(!fetched.length, 'a window that never asks loads none of the PDF reader');
    const r = await f.evaluate(async (body, [water, locked, broken]) => {
      const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
      const why = async p => { try { await p; return 'none'; } catch (e) { return e.why || e.message; } };
      const pdf = await Board21.pdf(), again = await Board21.pdf();
      const out = { same: pdf === again, supported: pdf.supported, max: pdf.MAX_BYTES, frozen: Object.isFrozen(pdf), kinds: ['read', 'open'].map(k => typeof pdf[k]).join() };
      const file = new File([bytes(water)], 'Water cycle.pdf', { type: 'application/pdf' });
      const kept = await pdf.read(file);
      out.read = [kept.src.slice(0, 28), kept.bytes === file.size, kept.src.length === 28 + 4 * Math.ceil(file.size / 3)];
      out.edge = await why(pdf.read(new File([new Uint8Array(10485760)], 'Ten.pdf')));
      out.big = await why(pdf.read(new File([new Uint8Array(10485761)], 'Big.pdf')));
      out.png = await why(pdf.read(new File([Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10)], 'Frog.pdf')));
      out.empty = await why(pdf.read(new File([], 'Empty.pdf')));
      const doc = await pdf.open(kept.src);
      out.pages = doc.pages; out.size = await doc.size(1);
      const c = document.createElement('canvas');
      out.small = await doc.draw(1, c, { width: 300, dpr: 2 });
      out.huge = await doc.draw(1, c, { width: 20000, dpr: 2 });
      out.hugePx = c.width * c.height;
      // Two pages asked for at once, on one canvas: the last one.
      const two = document.createElement('canvas'), whole = document.createElement('canvas'), px = c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.join();
      out.two = (await Promise.all([1, 2].map(n => why(doc.draw(n, two, { width: 200, dpr: 1 }))))).join();
      await doc.draw(2, whole, { width: 200, dpr: 1 });
      out.last = px(two) === px(whole);
      doc.close();
      out.fromBytes = (await pdf.open(bytes(water))).pages;
      out.password = await why(pdf.open(bytes(locked)));
      out.broken = await why(pdf.open(bytes(broken)));
      return out;
    }, [b64('water-cycle.pdf'), b64('water-cycle-password.pdf'), b64('broken.pdf')]);
    ok(r.same && r.supported === true && r.max === 10485760 && r.frozen && r.kinds === 'function,function', `Board21.pdf() resolves the same reader each time: supported, MAX_BYTES 10,485,760, read and open (${JSON.stringify([r.same, r.supported, r.max, r.kinds])})`);
    ok(fetched.some(u => /sdk\/pdf\.mjs/.test(u)) && fetched.every(u => u.startsWith(new URL(BASE).origin)), `it loads sdk/pdf.mjs from 21Board’s own address (${fetched.length} files)`);
    ok(r.read[0] === 'data:application/pdf;base64,' && r.read[1] && r.read[2], `read() keeps the PDF whole, as a data: URL typed application/pdf (${JSON.stringify(r.read)})`);
    ok(r.edge === 'type' && r.big === 'big' && r.png === 'type' && r.empty === 'type', `10 MB of zeros is no PDF; 10 MB and one byte is too big; a PNG called .pdf and an empty file aren’t PDFs (${[r.edge, r.big, r.png, r.empty]})`);
    ok(r.pages === 3 && r.fromBytes === 3 && r.size.w === 612 && r.size.h === 792, `open() reads 3 pages of 612 × 792 points, from a data: URL or bytes (${JSON.stringify([r.pages, r.fromBytes, r.size])})`);
    ok(r.small.w === 600 && Math.abs(r.small.h - 776) <= 1, `a page drawn 300 px wide at 2× is 600 px wide, in its shape (${JSON.stringify(r.small)})`);
    ok(r.hugePx <= 16777216 && r.hugePx > 16e6 && Math.abs(r.huge.w / r.huge.h - 612 / 792) < 0.01, `drawn 20,000 px wide at 2×, it stops at 16,777,216 pixels, in its shape (${r.huge.w} × ${r.huge.h})`);
    ok(r.two === 'cancelled,none' && r.last, `two pages asked for at once on one canvas: only the last is drawn (${r.two}, ${r.last})`);
    ok(r.password === 'password' && r.broken === 'broken', `a PDF with a password and a broken one say so (${r.password}, ${r.broken})`);
    // The four stand-ins, in a page without the built-ins, and left alone where the browser has them.
    const s = await page.evaluate(async () => {
      const had = Map.prototype.getOrInsert;
      delete Math.sumPrecise; delete WeakMap.prototype.getOrInsert; delete WeakMap.prototype.getOrInsertComputed;
      const mine = function (k, v) { return v; };
      Object.defineProperty(Map.prototype, 'getOrInsert', { configurable: true, writable: true, value: mine });
      delete Map.prototype.getOrInsertComputed;
      await import(new URL('sdk/pdfjs/shims.mjs', location.href).href);
      const m = new Map(), w = new WeakMap(), k = {};
      const out = {
        sum: Math.sumPrecise([1e20, 0.1, -1e20]), none: Object.is(Math.sumPrecise([]), -0),
        computed: [m.getOrInsertComputed('a', x => x + '!'), m.getOrInsertComputed('a', () => 'no')].join(),
        weak: [w.getOrInsert(k, 1), w.getOrInsert(k, 2), w.getOrInsertComputed({}, () => 3)].join(),
        kept: Map.prototype.getOrInsert === mine
      };
      Object.defineProperty(Map.prototype, 'getOrInsert', { configurable: true, writable: true, value: had });
      if (!had) delete Map.prototype.getOrInsert;
      return out;
    });
    ok(s.sum === 0.1 && s.none && s.computed === 'a!,a!' && s.weak === '1,1,3', `without the built-ins, the stand-ins add exactly (Math.sumPrecise) and keep the first value (getOrInsert, getOrInsertComputed on Map and WeakMap) (${JSON.stringify(s)})`);
    ok(s.kept, 'a built-in the browser has stays its own');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  // Release 2026.11.18-20: no browser menu on a right-click or a long press, except in text boxes and Developer mode.
  ['Right-click: no browser menu', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await stubVideos(ctx);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const B = fn => page.evaluate(fn);
    const frameOf = (p, ik) => p.frame({ name: 'b21-board:' + ik });
    const connected = (p, ik) => eventually(() => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, ik));
    // In a page or a window's frame, a listener the test adds last, on window: it runs after 21Board's and the SDK's,
    // and records whether the menu was turned off (defaultPrevented). Then a cancelable contextmenu at an element, as
    // a right-click, a long press, Ctrl+click, or the menu key sends it: 'prevented' or 'menu'.
    const RECORD = () => { if (!window.__menus) { window.__menus = []; window.addEventListener('contextmenu', e => window.__menus.push(e.defaultPrevented)); } return window.__menus.length; };
    const menuAt = (doc, sel) => doc.evaluate(([sel, RECORD]) => {
      new Function(RECORD)();
      const el = document.querySelector(sel);
      if (!el) return 'no ' + sel;
      const r = el.getBoundingClientRect();
      el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, composed: true, button: 2, buttons: 2, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
      return window.__menus[window.__menus.length - 1] ? 'prevented' : 'menu';
    }, [sel, `(${RECORD})()`]);
    // A real right-click (the mouse's right button) at an element's middle: what the document it lands in recorded.
    const rightClick = async (doc, sel, off = { x: 0, y: 0 }) => {
      const n = await doc.evaluate(new Function(`return (${RECORD})()`));
      const r = await doc.evaluate(sel => { const b = document.querySelector(sel).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, sel);
      await page.mouse.click(off.x + r.x, off.y + r.y, { button: 'right' }); await page.waitForTimeout(250);
      return doc.evaluate(n => window.__menus.length > n ? (window.__menus[window.__menus.length - 1] ? 'prevented' : 'menu') : 'none', n);
    };
    const frameBox = ik => page.locator(`.win[data-ikey="${ik}"] iframe`).boundingBox();

    // ---- 1. Off on the board: the empty board and its hint, a window's title bar and grip, the Widget Picker, Settings,
    // a dialog, Board history, a message, and a padlock.
    ok(await menuAt(page, '#desk') === 'prevented', 'the empty board');
    ok(await menuAt(page, '#empty-hint') === 'prevented', 'the empty board’s hint');
    // ---- 2 (on the board). A real right-click, with the mouse's right button.
    ok(await rightClick(page, '#desk') === 'prevented', 'a real right-click on the board');
    const tm = await B(() => window.__board21.openWidget('timer')); await connected(page, tm);
    await B(() => window.__board21.focusWin('timer:1')); await page.waitForTimeout(200);
    ok(await menuAt(page, `.win[data-ikey="${tm}"] .win-title`) === 'prevented', 'a window’s title bar');
    ok(await menuAt(page, `.win[data-ikey="${tm}"] .win-label`) === 'prevented', 'its name, which opens the window menu');
    ok(await menuAt(page, `.win[data-ikey="${tm}"] .grip.se`) === 'prevented', 'a resize handle');
    await page.click('.picker-btn.left'); await page.waitForSelector('#panel.open');
    ok(await menuAt(page, '#panel.open [data-widget="timer"]') === 'prevented', 'a Widget Picker tile');
    ok(await menuAt(page, '.picker-btn.left') === 'prevented', '▦');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await openSettings(page, ['advanced']);
    ok(await menuAt(page, '#settings .row') === 'prevented', 'a Settings row');
    ok(await menuAt(page, '#settings [data-act="devmode"]') === 'prevented', 'a switch in Settings');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await B(() => { window.__board21.pages.rename(); }); await page.waitForSelector('#modal.open input');
    ok(await menuAt(page, '#modal.open .modal-card h3, #modal.open .modal-card') === 'prevented', 'a dialog (Rename this page…)');
    ok(await menuAt(page, '#modal.open .btn') === 'prevented', 'a dialog’s button');
    // ---- 3 (on the board). A text box keeps its menu: spell-check, Cut, Copy, and Paste.
    ok(await menuAt(page, '#modal.open input') === 'menu', 'the Rename this page… box keeps its menu');
    await page.locator('#modal.open .btn', { hasText: 'Cancel' }).click(); await page.waitForTimeout(200);
    await B(() => window.__board21.historySheet.open('left')); await page.waitForSelector('#history:not([hidden])', { timeout: 5000 }).catch(() => {});
    ok(await menuAt(page, '#history') === 'prevented', 'Board history');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await B(() => window.__board21.closeWin('timer:1')); await page.waitForSelector('#toasts .toast');
    ok(await menuAt(page, '#toasts .toast') === 'prevented', 'a message');
    await B(() => window.__board21.openWidget('timer')); await connected(page, 'timer:1');
    await lockBoard(page, 'widgets');
    ok(await menuAt(page, '.lock-pad.left') === 'prevented', 'a padlock');
    await unlockBoard(page);

    // ---- 1 (in widgets). Off inside every widget that uses the SDK: a Timer's digits, a Player's picture, and the
    // Name Picker's wheel.
    ok(await menuAt(frameOf(page, 'timer:1'), '#display') === 'prevented', 'inside a Timer: its digits');
    const pic = await B(() => window.__board21.openWidget('youtube-player', { fresh: true })); await connected(page, pic);
    await picOpen(page, picFile('pic.png', await drawPic(page, 320, 200)), pic);
    ok(await menuAt(frameOf(page, pic), '#img') === 'prevented', 'inside a Player: its picture');
    const np = await B(() => window.__board21.openWidget('name-picker')); await connected(page, np);
    const npf = frameOf(page, np);
    // ---- 3 (in widgets). The Name Picker's list keeps its menu, then its wheel doesn't.
    if (!await npf.locator('#list').isVisible()) { await page.click(`.win[data-ikey="${np}"] .win-label`); await page.locator('#menu [data-act="widget"]', { hasText: /names/i }).first().click(); await page.waitForTimeout(300); }
    ok(await menuAt(npf, '#list') === 'menu', 'the Name Picker’s list keeps its menu');
    await npf.locator('#list').fill('Ada\nBen\nCy\nDee'); await npf.locator('#done').click(); await page.waitForTimeout(600);
    ok(await menuAt(npf, '.wheel') === 'prevented', 'inside the Name Picker: the wheel');
    const nt = await B(() => window.__board21.openWidget('notes')); await connected(page, nt);
    const ntf = frameOf(page, nt);
    await fillNote(page.frameLocator(`.win[data-ikey="${nt}"] iframe`), 'Line up by the door');
    ok(await menuAt(ntf, '#t') === 'menu', 'Notes’ text keeps its menu');
    const vp = await B(() => window.__board21.openWidget('youtube-player')); await connected(page, vp);
    ok(await menuAt(frameOf(page, vp), '#link') === 'menu', 'the Video Player’s link box keeps its menu');
    ok(await menuAt(frameOf(page, vp), '#paste') === 'prevented', 'and its Paste link button doesn’t');

    // ---- 2 (in widgets). A real right-click inside a widget, and in a text box there.
    await B(() => window.__board21.focusWin('timer:1')); await page.waitForTimeout(300);
    const tb = await frameBox('timer:1');
    ok(await rightClick(frameOf(page, 'timer:1'), '#display', { x: tb.x, y: tb.y }) === 'prevented', 'a real right-click inside a Timer');
    // (Notes shows its text with tappable links until tapped; tapped, it is a text box.)
    const nb = await frameBox(nt);
    await page.frameLocator(`.win[data-ikey="${nt}"] iframe`).locator('#view').click(); await page.waitForTimeout(300);
    ok(await rightClick(ntf, '#t', { x: nb.x, y: nb.y }) === 'menu', 'a real right-click in Notes’ text, once tapped, keeps the menu');
    ok(await B(() => window.__board21.state.wins.size) === 5 && !await page.locator('#modal.open').count(), 'and nothing else happens');

    // ---- 4. Developer mode: the menu everywhere on the board at once, and in a widget opened after. A widget opened
    // before stays as it was until it's opened again.
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.waitForTimeout(300);
    ok(await menuAt(page, '#settings .row') === 'menu', 'Developer mode on: Settings has the menu at once');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    ok(await menuAt(page, '#desk') === 'menu' && await menuAt(page, '.win[data-ikey="timer:1"] .win-title') === 'menu', 'and so do the board and a title bar');
    const t2 = await B(() => window.__board21.openWidget('timer', { fresh: true })); await connected(page, t2); await page.waitForTimeout(300);
    ok(await menuAt(frameOf(page, t2), '#display') === 'menu', 'a Timer opened after has the menu');
    ok(await menuAt(frameOf(page, 'timer:1'), '#display') === 'prevented', 'a Timer opened before stays as it was');
    await B(() => window.__board21.closeWin('timer:1')); await page.waitForTimeout(300);
    await B(() => window.__board21.openWidget('timer')); await connected(page, 'timer:1'); await page.waitForTimeout(300);
    const reopened = await B(() => Array.from(window.__board21.state.wins.keys()).filter(k => k.startsWith('timer:')));
    ok(reopened.length === 2 && (await Promise.all(reopened.map(k => menuAt(frameOf(page, k), '#display')))).every(m => m === 'menu'), `once opened again, it has the menu too (${reopened.join(', ')})`);
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.waitForTimeout(300);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    ok(await menuAt(page, '#desk') === 'prevented', 'Developer mode off: off again on the board at once');
    await page.reload(); await boardUp(page); await page.waitForTimeout(800);
    const after = await B(() => Array.from(window.__board21.state.wins.keys()).filter(k => k.startsWith('timer:')));
    for (const k of after) await connected(page, k);
    ok(after.length && (await Promise.all(after.map(k => menuAt(frameOf(page, k), '#display')))).every(m => m === 'prevented'), `and in its widgets after a reload (${after.join(', ')})`);

    // ---- 5. The widget dev window, and a widget on its own: unchanged (the menu stays).
    const dv = await ctx.newPage();   // (no error listener: the test widget throws on purpose, see DEV_WIDGET)
    await dv.goto(BASE + '__dev/widget.html'); await dv.waitForTimeout(2500);
    const kids = f => dv.frames().filter(x => x.parentFrame() === f), dboard = kids(dv.mainFrame())[0], dwidget = dboard && kids(dboard)[0];
    ok(!!dwidget && await menuAt(dwidget, '#n') === 'menu', 'the widget dev window: the widget keeps the menu');
    ok(!!dboard && await menuAt(dboard, '.win .win-title') === 'menu' && await menuAt(dv.mainFrame(), 'body') === 'menu', 'and so do its window and the page around it');
    await dv.goto('about:blank'); await dv.goto(BASE + '__dev/widget.html#b21-bare'); await dv.waitForTimeout(1500);   // (a new load, not just a new #)
    ok(await dv.evaluate(() => !!window.Board21 && Board21.context && Board21.context.standalone) && await menuAt(dv, '#n') === 'menu', 'a widget on its own keeps the menu');
    await dv.close();

    // ---- 6. Kiosk mode: off, as on the board.
    const kp = await ctx.newPage(); kp.on('pageerror', e => errors.push('kiosk: ' + e.message));
    await kp.goto(BASE + '?kiosk=yes'); await boardUp(kp);
    ok(await menuAt(kp, '#desk') === 'prevented', 'kiosk mode: the board');
    const kt = await kp.evaluate(() => Array.from(window.__board21.state.wins.keys()).find(k => k.startsWith('timer:')) || window.__board21.openWidget('timer'));
    await connected(kp, kt);
    ok(await menuAt(frameOf(kp, kt), '#display') === 'prevented', 'kiosk mode: inside a Timer');
    await kp.close();

    // WIDGET-SDK: a widget's own menu calls preventDefault(), or in Developer mode and the dev window, where the SDK
    // leaves the browser's menu on, both show.
    const sdkDoc = fs.readFileSync(path.join(ROOT, 'docs', 'WIDGET-SDK.md'), 'utf8').replace(/\s+/g, ' ');
    ok(/`contextmenu`/.test(sdkDoc) && /`preventDefault\(\)`/.test(sdkDoc), 'WIDGET-SDK: a menu of your own listens for contextmenu and calls preventDefault()');

    await page.screenshot({ path: OUT + 'right-click-board.png' });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  // The emoji picker (Board21.pickEmoji), tried from the SDK Playground's Pick emoji. Inside 21Board the board draws it
  // beside the window at its menus' size; with no board (a 21Board app, the dev window) the SDK draws it in the page.
  ['Emoji picker: the board’s sheet beside the window or over it (1366 × 768 at Size 80%, 1920 × 1080 at Size 200%, and after the screen changes size), a pick and the keyboard back on the button, the keyboard’s ring only after keys, Escape and a tap outside, search in four languages and parts of words, Recent in two widgets and after a reload, the 14 left out, typed or pasted too, an emoji the device can’t draw, and Lock', async (browser) => {
    const COMMON = require(path.join(ROOT, 'tools', 'words.js')).loadRegion(fs.readFileSync(path.join(ROOT, 'sdk', 'board21.js'), 'utf8')).COMMON_WORDS.window;
    const word = (k, l) => (COMMON['b21.emoji.' + k] || {})[l];
    const LEFT = require(path.join(ROOT, 'tools', 'emoji.js')).LEFT_OUT_EMOJI;
    // ✏️'s name on the School tab, in each language: its first class word (tools/emoji-school.js), as a name.
    const pencil = require(path.join(ROOT, 'tools', 'emoji-school.js')).subjects.find(r => r[0] === '✏️');
    const pencilName = l => { const w = pencil[1 + ['en', 'es', 'ru', 'uk'].indexOf(l)].split(',')[0].trim(); return w.charAt(0).toLocaleUpperCase() + w.slice(1); };
    const errors = [];
    // A board as a teacher has it (the 16:9 board at Size 80%), Developer mode on for the Playground.
    const start = async (viewport, init) => {
      const ctx = await browser.newContext({ viewport });
      if (init) await ctx.addInitScript(init);
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE); await boardUp(page);
      await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      return { ctx, page };
    };
    // A Playground window at rect (layout px, title bar included). It is English only: here it lists all four languages,
    // so its window menu has Language.
    const play = async (page, rect) => {
      const ik = await page.evaluate(async () => { const before = new Set(window.__board21.state.insts.keys()); window.__board21.catalog().find(w => w.id === 'sdk-playground').languages = ['en', 'es', 'ru', 'uk']; window.__board21.openWidget('sdk-playground'); await new Promise(r => setTimeout(r, 900)); return Array.from(window.__board21.state.insts.keys()).find(k => !before.has(k)); });
      await page.evaluate(([ik, rect]) => window.__board21.setRect(ik, rect), [ik, rect]);
      await eventually(() => page.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, ik));
      return ik;
    };
    const win = (page, ik) => page.frameLocator(`.win[data-ikey="${ik}"] iframe`);
    const sheet = page => page.locator('#emoji-sheet .b21ep');
    const open = async (page, ik) => { await win(page, ik).getByRole('button', { name: 'Pick emoji', exact: true }).click(); return sheet(page).waitFor({ timeout: 5000 }).then(() => page.waitForTimeout(300)).then(() => true, () => false); };
    const box = async loc => { const b = await loc.boundingBox(); return b ? { l: b.x, t: b.y, r: b.x + b.width, b: b.y + b.height, w: b.width, h: b.height } : null; };
    const cells = page => page.locator('#emoji-sheet .b21ep-cell').evaluateAll(els => els.map(e => e.dataset.ch));
    const got = (page, ik) => win(page, ik).locator('#emoji-got').textContent();
    const shown = (page, ik) => win(page, ik).locator('#emoji-btn').textContent();
    // The keyboard is back on the window's Pick emoji button: the board's focus in its frame, and the frame's on the button.
    const onButton = async (page, ik) => await page.evaluate(ik => document.activeElement === window.__board21.state.wins.get(ik).iframe, ik) &&
      await win(page, ik).locator('html').evaluate(() => document.activeElement && document.activeElement.id === 'emoji-btn');
    const search = async (page, text) => { await page.locator('#emoji-sheet .b21ep-search input').fill(text); await page.waitForTimeout(250); return cells(page); };
    // The focused emoji, and whether it shows the keyboard's ring.
    const ring = page => page.evaluate(() => { const a = document.querySelector('#emoji-sheet').shadowRoot.activeElement; return a ? [a.dataset.ch, getComputedStyle(a).outlineStyle] : null; });
    const beside = async (page, ik) => { const w = await box(page.locator(`.win[data-ikey="${ik}"]`)), s = await box(sheet(page)); return !!w && !!s && (s.l >= w.r || s.r <= w.l) && Math.abs(s.t - Math.max(8, w.t)) < 2 ? 'beside' : `window ${Math.round(w.l)}–${Math.round(w.r)} × ${Math.round(w.t)}, sheet ${Math.round(s.l)}–${Math.round(s.r)} × ${Math.round(s.t)}`; };

    // ---- 1366 × 768 at Size 80%: beside the window, a small window never squeezes it, 48 px targets.
    const { ctx, page } = await start({ width: 1366, height: 768 });
    const ik = await play(page, { x: 120, y: 120, w: 420, h: 520 });
    ok(await open(page, ik), 'Pick emoji in a Playground window opens the board’s sheet');
    let wr = await box(page.locator(`.win[data-ikey="${ik}"]`)), sr = await box(sheet(page)), cell = await box(page.locator('#emoji-sheet .b21ep-cell').first());
    const tab0 = page.locator('#emoji-sheet .b21ep-tab[data-tab="school"]');
    ok(sr && wr && sr.l >= wr.r && sr.r <= 1366 && sr.t >= 0 && sr.b <= 768 && sr.w > wr.w && cell.w >= 47.5 && cell.h >= 47.5,
      `beside the 420 × 480 window, on the screen, wider than the window, with 48 px emoji (window ${Math.round(wr.l)}–${Math.round(wr.r)}, sheet ${Math.round(sr.l)}–${Math.round(sr.r)} × ${Math.round(sr.t)}–${Math.round(sr.b)}, emoji ${Math.round(cell.w)} × ${Math.round(cell.h)})`);
    ok(await tab0.getAttribute('aria-selected') === 'true' && (await tab0.textContent()).trim() === word('tab.school', 'en') && await page.locator('#emoji-sheet .b21ep-tab').count() === 10,
      `ten tabs, School open while nothing is in Recent (${(await page.locator('#emoji-sheet .b21ep-tab').allTextContents()).join(', ')})`);
    const tapped = await ring(page);
    // The screen changes size while it's open (full screen, an iPad turned): it stays beside its window.
    const sizes = [];
    for (const vp of [{ width: 1366, height: 640 }, { width: 1180, height: 820 }, { width: 1366, height: 768 }]) { await page.setViewportSize(vp); await page.waitForTimeout(500); sizes.push(`${vp.width} × ${vp.height} ${await beside(page, ik)}`); }
    ok(sizes.every(x => x.endsWith('beside')), `when the screen changes size, it stays beside its window, level with its top (${sizes.join('; ')})`);
    // A keycap, from Symbols.
    await page.locator('#emoji-sheet .b21ep-tab[data-tab="symbols"]').click(); await page.waitForTimeout(150);
    await page.locator('#emoji-sheet .b21ep-cell[data-ch="1️⃣"]').first().click(); await page.waitForTimeout(300);
    const keycap = [await got(page, ik), await shown(page, ik)];
    await open(page, ik);
    const recent1 = (await cells(page))[0];
    await tab0.click(); await page.waitForTimeout(150);
    await page.locator('#emoji-sheet .b21ep-cell[data-ch="📚"]').first().click(); await page.waitForTimeout(300);
    ok(!(await sheet(page).count()) && await shown(page, ik) === '📚' && await got(page, ik) === '"📚"' && await onButton(page, ik) && keycap[0] === '"1️⃣"' && keycap[1] === '1️⃣' && recent1 === '1️⃣',
      `a pick closes it, gives the emoji back, a keycap too, and the keyboard is on Pick emoji again (${keycap[0]}, then Recent ${recent1}; ${await got(page, ik)})`);
    // Enter on Pick emoji opens it from the keyboard: then the keyboard's ring shows. After a tap it doesn't.
    await page.keyboard.press('Enter'); await sheet(page).waitFor({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(300);
    const keyed = await ring(page);
    ok(tapped && tapped[0] === '⭐' && tapped[1] === 'none' && keyed && keyed[0] === '📚' && keyed[1] === 'solid',
      `opened by a tap, the current emoji has no keyboard ring; opened with Enter, it does (${JSON.stringify(tapped)}, ${JSON.stringify(keyed)})`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    const esc = [!(await sheet(page).count()), await got(page, ik), await onButton(page, ik)];
    await open(page, ik); await page.mouse.click(1250, 700); await page.waitForTimeout(300);
    const away = [!(await sheet(page).count()), await got(page, ik)];
    ok(esc[0] && esc[1] === 'null' && esc[2] && away[0] && away[1] === 'null' && await shown(page, ik) === '📚',
      `Escape closes it with nothing picked and the keyboard back on the button; so does a tap outside (${esc.join(', ')}; ${away.join(', ')})`);

    // ---- Search: typing goes to the search box. Whole words and parts of words, in each language, from its menu.
    await open(page, ik); await page.keyboard.type('pencil'); await page.waitForTimeout(250);
    const typed = [await page.locator('#emoji-sheet .b21ep-search input').inputValue(), (await cells(page))[0]];
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    const langs = [];
    for (const [l, whole, part] of [['es', 'lápiz', 'lápi'], ['ru', 'карандаш', 'каранд'], ['uk', 'олівець', 'олів'], ['en', 'pencil', 'penc']]) {
      await setLanguage(page, ik, l);
      await open(page, ik);
      const ra = await search(page, whole), a = ra[0];
      const sr = (await page.locator('#emoji-sheet .b21ep-sr').textContent()).trim();
      const b = (await search(page, part))[0];
      const ph = await page.locator('#emoji-sheet .b21ep-search input').getAttribute('placeholder');
      const tabs = (await page.locator('#emoji-sheet .b21ep-tab').allTextContents()).map(t => t.trim());
      const name = await page.locator('#emoji-sheet .b21ep-cell').first().getAttribute('aria-label');
      const many = { en: '# symbols', es: '# símbolos', ru: 'Найдено: #', uk: 'Знайдено: #' }[l];
      langs.push([l, a, b, ph === word('search', l), tabs.join() === ['recent', 'mine', 'school', 'faces', 'nature', 'food', 'places', 'play', 'objects', 'symbols'].map(k => word('tab.' + k, l)).join(), name === pencilName(l) && name, sr, ra.length > 1 ? many.replace('#', ra.length) : 'more than one']);
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    }
    ok(typed[0] === 'pencil' && typed[1] === '✏️', `typing in the sheet goes to its search box (${typed.join(' → ')})`);
    ok(langs.every(x => x[1] === '✏️' && x[2] === '✏️' && x[3] && x[4] && x[5]),
      `in each window language its words and emoji names show, and a whole word or its start finds ✏️ first (${langs.map(x => x.slice(0, 6).join(' ')).join('; ')})`);
    ok(langs.every(x => x[6] === x[7]), `screen readers hear how many a search found, in each language (${langs.map(x => x[0] + ' ' + x[6] + (x[6] === x[7] ? '' : ', not ' + x[7])).join('; ')})`);

    // ---- The 14 left out: in no tab, and their words find nothing.
    await open(page, ik);
    const all = new Set();
    for (let i = 0; i < 10; i++) { await page.locator('#emoji-sheet .b21ep-tab').nth(i).click(); await page.waitForTimeout(100); (await cells(page)).filter(Boolean).forEach(c => all.add(c)); }
    const leftIn = LEFT.filter(e => all.has(e) || all.has(e + '️'));
    const none = [];
    for (const q of ['beer', 'cigarette', 'slot machine', 'sexy', 'drunk', '🍺', '🖕']) { const r = await search(page, q); none.push([q, r.length ? r.join('') : (await page.locator('#emoji-sheet .b21ep-none').isVisible() ? 'none' : '?')]); }
    ok(all.size > 1500 && LEFT.length === 14 && !leftIn.length && none.every(([q, r]) => !LEFT.some(e => r.includes(e)) && (!/sexy|drunk/.test(q) || r === 'none')),
      `the 14 grown-up emoji are in no tab (${all.size} emoji${leftIn.length ? '; found ' + leftIn.join('') : ''}) and no search, not even typed or pasted in, and sexy and drunk find nothing (${none.map(x => x.join(' ')).join(', ')})`);
    ok(all.has('🇲🇽'), 'flags show on a device that draws them');
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);

    // ---- Recent: shared by every widget on this device, kept after a reload, never in the board.
    const ik2 = await play(page, { x: 1800, y: 700, w: 420, h: 520 });
    await open(page, ik2);
    wr = await box(page.locator(`.win[data-ikey="${ik2}"]`)); sr = await box(sheet(page));
    const rec = [(await page.locator('#emoji-sheet .b21ep-tab[aria-selected="true"]').textContent()).trim(), (await cells(page))[0]];
    ok(sr.r <= wr.l && rec[0] === word('tab.recent', 'en') && rec[1] === '📚', `in a second window at the right, it opens on its left, on Recent: the pick from the first window (${rec.join(' ')})`);
    const wave = (await search(page, 'hello'))[0];
    await page.locator('#emoji-sheet .b21ep-cell').first().click(); await page.waitForTimeout(300);
    await page.reload(); await boardUp(page);
    await eventually(() => page.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, ik));
    await open(page, ik);
    const after = (await cells(page)).slice(0, 2).join('');
    await page.keyboard.press('Escape');
    const records = JSON.stringify(await page.evaluate(() => window.__board21.store.getAll()));
    ok(wave === '👋' && after === '👋📚' && !records.includes('👋'), `after a reload Recent is still there, kept on the device and not in the board (${wave}; ${after})`);

    // ---- No room beside: a window that fills the board gets the sheet over it.
    await page.evaluate(ik => window.__board21.setMaximized(ik, true), ik); await page.waitForTimeout(400);
    await open(page, ik);
    sr = await box(sheet(page));
    ok(sr && sr.l >= 0 && sr.r <= 1366 && sr.t >= 0 && sr.b <= 768 && sr.w >= 400, `over a window that fills the board, still at its own size (${Math.round(sr.l)}–${Math.round(sr.r)} × ${Math.round(sr.t)}–${Math.round(sr.b)})`);
    await page.keyboard.press('Escape');
    await page.evaluate(ik => window.__board21.setMaximized(ik, false), ik); await page.waitForTimeout(400);

    // ---- Locked: it never opens.
    await lockBoard(page, 'widgets');
    await win(page, ik).getByRole('button', { name: 'Pick emoji', exact: true }).click(); await page.waitForTimeout(700);
    ok(!(await sheet(page).count()) && await got(page, ik) === 'null', 'on a locked board it never opens, and gives back nothing');
    await unlockBoard(page);
    await ctx.close();

    // ---- 1920 × 1080 at Size 200%, on a device that can't draw flags (as Windows): beside the window, big targets, no flags.
    const p2 = await start({ width: 1920, height: 1080 }, () => {
      const fill = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (text) { if (/[\u{1F1E6}-\u{1F1FF}]/u.test(String(text))) return; return fill.apply(this, arguments); };
    });
    await p2.page.evaluate(() => window.__board21.setBoardScale(2)); await p2.page.waitForTimeout(300);
    const ik3 = await play(p2.page, { x: 10, y: 10, w: 320, h: 420 });
    await open(p2.page, ik3);
    wr = await box(p2.page.locator(`.win[data-ikey="${ik3}"]`)); sr = await box(sheet(p2.page)); cell = await box(p2.page.locator('#emoji-sheet .b21ep-cell').first());
    ok(sr.l >= wr.r && sr.r <= 1920 && sr.b <= 1080 && cell.h >= 96, `at Size 200% beside the window, with emoji ${Math.round(cell.w)} × ${Math.round(cell.h)} px`);
    await p2.page.locator('#emoji-sheet .b21ep-tab[data-tab="symbols"]').click(); await p2.page.waitForTimeout(200);
    const sym = await cells(p2.page), mx = await search(p2.page, 'mexico');
    ok(sym.length > 100 && !sym.some(c => /[\u{1F1E6}-\u{1F1FF}]/u.test(c)) && !mx.includes('🇲🇽'), `an emoji the device can’t draw stays hidden: no flags in Symbols or in a search (${sym.length} symbols; mexico: ${mx.join('') || 'nothing'})`);
    await p2.ctx.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Emoji picker in the page: a 21Board app and the dev window (48 px targets, a panel that fills a small page, clear of an app’s tab, a card over a faded widget on a big one, tab words in a phone-wide app, a pick, Escape, two quick taps while it loads), and offline after an update', async (browser) => {
    const errors = [];
    const inFrame = (page, re) => page.frames().find(f => re.test(f.url()));
    // In a widget's own page: Pick emoji, then the picker the SDK draws there. fill: it fills the page, else it's a card
    // over the widget, faded behind it. Either way none of it is under an app's name tab, which sits over the widget's
    // top edge.
    const tryIn = async (page, f, what, fill) => {
      await f.locator('#emoji-btn').click();
      const layer = f.locator('[data-b21-emoji] .b21ep');
      const up = await layer.waitFor({ timeout: 5000 }).then(() => true, () => false);
      await page.waitForTimeout(300);
      const cell = up ? await f.locator('[data-b21-emoji] .b21ep-cell').first().boundingBox() : null;
      const fe = await (await f.frameElement()).boundingBox();
      const tab = await page.evaluate(() => { const p = document.querySelector('#tab:not([hidden]) .pill'), r = p && p.getBoundingClientRect(); return r && r.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; });
      const look = up ? await f.locator('html').evaluate((html, [fe, tab]) => {
        const host = document.querySelector('[data-b21-emoji]'), r = host.shadowRoot.querySelector('.b21ep').getBoundingClientRect();
        const bg = getComputedStyle(host).backgroundColor, a = /rgba?\(([^)]+)\)/.exec(bg), alpha = a ? (a[1].split(/[ ,/]+/)[3] === undefined ? 1 : +a[1].split(/[ ,/]+/)[3]) : 0;
        // The tab in this page's px.
        const k = fe.width / innerWidth, t = tab && { l: (tab.l - fe.x) / k, t: (tab.t - fe.y) / k, r: (tab.r - fe.x) / k, b: (tab.b - fe.y) / k };
        const clear = !t || r.right <= t.l || r.left >= t.r || r.bottom <= t.t || r.top >= t.b;
        const edges = r.left <= 0.5 && r.right >= innerWidth - 0.5 && r.bottom >= innerHeight - 0.5 && (t ? r.top <= 2 * t.b : r.top <= 0.5);
        return { fills: edges && clear, clear, faded: alpha >= 0.5 || /color\(srgb/.test(bg), size: `${Math.round(r.width)} × ${Math.round(r.height)} at ${Math.round(r.left)}, ${Math.round(r.top)} in ${innerWidth} × ${innerHeight}${t ? `, the app’s tab ${Math.round(t.l)}–${Math.round(t.r)} × ${Math.round(t.t)}–${Math.round(t.b)}` : ''}`, bg };
      }, [fe, tab]) : {};
      ok(up && (fill ? look.fills : !look.fills && look.faded && look.clear), `${what}: ${fill ? `it fills the page${tab ? ' below the app’s tab' : ''}` : 'a card over the widget, faded behind it'} (${look.size}, ${look.bg})`);
      if (up) await f.locator('[data-b21-emoji] .b21ep-cell[data-ch="🌈"]').first().click();
      await page.waitForTimeout(300);
      const picked = await f.locator('#emoji-got').textContent();
      await f.locator('#emoji-btn').click(); await layer.waitFor({ timeout: 5000 }).catch(() => {});
      await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      const esc = [await f.locator('[data-b21-emoji]').count(), await f.locator('#emoji-got').textContent(), await f.locator('html').evaluate(() => document.activeElement && document.activeElement.id)];
      ok(up && cell && cell.height >= 47.5 && picked === '"🌈"' && esc[0] === 0 && esc[1] === 'null' && esc[2] === 'emoji-btn',
        `${what}: the SDK draws it in the page with ${cell ? Math.round(cell.height) : 0} px emoji; a pick gives ${picked}; Escape closes it (${esc.join(', ')})`);
    };
    // ---- A 21Board app (sdk/app.js), as a Chromebook shows it.
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await ctx.route(BASE + '__app/sdk-playground.html', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover"><title>SDK Playground</title>
<script src="${BASE}widgets/registry.js"></script><script src="${BASE}sdk/app.js" data-widget="sdk-playground"></script><script src="${BASE}sdk/app-words.js"></script></head><body></body></html>` }));
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE + '__app/sdk-playground.html');
      let f = null;
      await eventually(async () => { f = inFrame(page, /widgets\/sdk-playground\/index\.html/); return !!f && await f.evaluate(() => !!window.Board21 && !!Board21.context && Board21.context.host === 'app'); }, 10000);
      if (f) {
        // Two quick taps while its code loads, on a slow network: one picker, and one Escape closes it.
        const pickers = () => f.locator('[data-b21-emoji]').count();
        await ctx.route('**/sdk/emoji/picker.js', async r => { await new Promise(res => setTimeout(res, 400)); await r.continue(); });
        await f.locator('#emoji-btn').dblclick(); await page.waitForTimeout(1200);
        const two = await pickers();
        await page.keyboard.press('Escape'); await page.waitForTimeout(300);
        ok(two === 1 && await pickers() === 0, `two quick taps on Pick emoji while it loads open one picker, and one Escape closes it (${two}, then ${await pickers()})`);
        await tryIn(page, f, 'In a 21Board app at 1366 × 768', false);
      } else ok(false, 'the Playground runs as an app');
      await ctx.close();
    }
    // ---- A phone-wide app, in each window language: every tab fits the row (smaller words, else pictures only), and its
    // words are no smaller than the board's own picker's (To Do's, on a board at its usual Size).
    const tabPx = sh => { const s = [...sh.querySelectorAll('.b21ep-tab span')].filter(e => e.getBoundingClientRect().width > 2); return s.length ? Math.min(...s.map(e => parseFloat(getComputedStyle(e).fontSize) * e.currentCSSZoom)) : null; };
    let boardPx = 0;
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE); await boardUp(page);
      await page.evaluate(() => window.__board21.openWidget('todo'));
      await eventually(() => page.evaluate(() => { const w = window.__board21.state.wins.get('todo:1'); return !!w && w.connected; }));
      page.frames().find(x => x.name() === 'b21-board:todo:1').evaluate(() => Board21.pickEmoji({})).catch(() => {});
      await page.locator('#emoji-sheet .b21ep-tab').first().waitFor({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(300);
      boardPx = await page.evaluate(`(${tabPx})(document.getElementById('emoji-sheet').shadowRoot)`).catch(() => 0);
      await ctx.close();
    }
    {
      const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true });
      await ctx.route(u => u.href.split('?')[0] === BASE + '__app/sdk-playground.html', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover"><title>SDK Playground</title>
<script src="${BASE}widgets/registry.js"></script><script>BOARD21_WIDGETS.find(w => w.id === 'sdk-playground').languages = ['en', 'es', 'ru', 'uk'];</script>
<script src="${BASE}sdk/app.js" data-widget="sdk-playground"></script><script src="${BASE}sdk/app-words.js"></script></head><body></body></html>` }));
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE + '__app/sdk-playground.html');
      const app = l => page.frames().find(x => /^b21-board:app-/.test(x.name()) && (l === 'en' ? !x.name().includes(';') : x.name().endsWith(';' + l)));
      const fits = [], words = [];
      const wordsPx = async (f, at) => words.push(`${at} ${await f.locator('html').evaluate(`(${tabPx})(document.querySelector('[data-b21-emoji]').shadowRoot)`)}`);
      for (const l of ['en', 'es', 'ru', 'uk']) {
        // The app's Language, on its Settings (its name ⌄ opens Settings: the Playground has no list of its own).
        if (l !== 'en') {
          await page.locator('#barbtn:visible, #tabbtn:visible').first().click(); await page.waitForTimeout(250);
          if (await page.locator('#pop [data-id="app:settings"]').isVisible()) await page.click('#pop [data-id="app:settings"]');
          await page.waitForTimeout(700);
          if (await page.locator('#rows [data-id="app:page:language"]').isVisible()) { await page.click('#rows [data-id="app:page:language"]'); await page.waitForTimeout(300); }
          await page.click(`#rows [data-id="app:lang:${l}"]`);
          await page.click('#done'); await page.waitForTimeout(700);
        }
        let f = null;
        await eventually(async () => { f = app(l); return !!f && await f.evaluate(() => !!window.Board21 && !!Board21.context && Board21.context.host === 'app' && !!document.getElementById('emoji-btn')).catch(() => false); }, 10000);
        if (!f) { fits.push(l + ' didn’t start'); continue; }
        await f.locator('#emoji-btn').tap(); await f.locator('[data-b21-emoji] .b21ep-tab').first().waitFor({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(300);
        fits.push(await f.locator('html').evaluate((html, l) => {
          const sh = document.querySelector('[data-b21-emoji]').shadowRoot, row = sh.querySelector('.b21ep-tabs'), rr = row.getBoundingClientRect();
          const how = sh.querySelector('.b21ep-icons') ? 'pictures only' : sh.querySelector('.b21ep-tight') ? 'smaller words' : 'words';
          const tabs = Array.from(sh.querySelectorAll('.b21ep-tab')), past = tabs.filter(t => t.getBoundingClientRect().right > rr.right + 0.5).map(t => t.textContent);
          const cut = tabs.filter(t => { const s = t.querySelector('span'); return s.getBoundingClientRect().width > 2 && s.scrollWidth > s.clientWidth + 1; }).map(t => t.textContent);
          return `${l} ${how}: ${row.scrollWidth <= row.clientWidth + 1 && !past.length && !cut.length ? 'fits' : 'past ' + past.join(', ') + ' cut ' + cut.join(', ')}`;
        }, l));
        await wordsPx(f, `${l} at 360`);
        await page.keyboard.press('Escape'); await page.waitForTimeout(200);
        await f.locator('[data-b21-emoji]').waitFor({ state: 'detached', timeout: 2000 }).catch(() => {});
        if (l === 'uk') await tryIn(page, f, 'In a 360 × 740 app', true);
      }
      ok(fits.length === 4 && fits.every(x => x.endsWith('fits')), `in a 360 px-wide app, every tab fits the row in each language (${fits.join('; ')})`);
      await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
      const f390 = app('uk');
      await f390.locator('#emoji-btn').tap(); await f390.locator('[data-b21-emoji] .b21ep-tab').first().waitFor({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(300);
      await wordsPx(f390, 'uk at 390');
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      ok(boardPx > 0 && words.length === 5 && words.every(w => /null$/.test(w) || parseFloat(w.split(' ').pop()) >= boardPx - 0.01),
        `in a phone-wide app, the tab words are no smaller than the board picker’s ${boardPx.toFixed(1)} px (${words.map(w => w.replace(/(\d+\.\d)\d*$/, '$1')).join(', ')})`);
      // With the strip, no tab sits over the page, so the picker starts at its top.
      const page2 = await ctx.newPage(); page2.on('pageerror', e => errors.push(e.message));
      await page2.goto(BASE + '__app/sdk-playground.html?menu=strip');
      let f2 = null;
      await eventually(async () => { f2 = page2.frames().find(x => /^b21-board:app-/.test(x.name())); return !!f2 && await f2.evaluate(() => !!window.Board21 && !!Board21.context && !!document.getElementById('emoji-btn')).catch(() => false); }, 10000);
      if (f2) await tryIn(page2, f2, 'In a 360 × 740 app with the strip', true); else ok(false, 'In a 360 × 740 app with the strip: the Playground started');
      await ctx.close();
    }
    // ---- The dev window: the widget's own file, opened on its own.
    {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE + 'widgets/sdk-playground/index.html');
      let f = null;
      await eventually(async () => {
        for (const x of page.frames()) if (await x.evaluate(() => !!window.Board21 && !!Board21.context && Board21.context.host === 'dev' && !!document.getElementById('emoji-btn')).catch(() => false)) { f = x; return true; }
        return false;
      }, 15000);
      if (f) await tryIn(page, f, 'In the dev window', true);
      else ok(false, 'the Playground runs in the dev window');
      await ctx.close();
    }
    // ---- Offline after an update: the picker's files come with the release.
    {
      deploy('emoji', { version: 'TEST-1' });
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await ctx.addInitScript(UPDATE_WAITS, { old: 0 });   // (a tab open 3 days or more: Update is on the message, as before)
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE + '__site/emoji/'); await boardUp(page);
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
      deploy('emoji', { version: 'TEST-2' });
      await updateCheck(page);
      await page.waitForFunction(() => !!window.__board21.state.sw.updateReady, null, { timeout: 30000 }).catch(() => {});
      await page.locator('.toast button', { hasText: 'Update' }).click({ timeout: 5000 }).catch(() => {});
      await page.waitForFunction(() => window.__board21 && window.__board21.version === 'TEST-2', null, { timeout: 20000 }).catch(() => {});
      await boardUp(page);
      const v = await page.evaluate(() => window.__board21.version);
      await ctx.setOffline(true);
      await page.reload(); await boardUp(page);
      await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      await page.evaluate(() => window.__board21.openWidget('sdk-playground'));
      await eventually(() => page.evaluate(() => { const w = window.__board21.state.wins.get('sdk-playground:1'); return !!w && w.connected; }));
      await page.frameLocator('.win[data-ikey="sdk-playground:1"] iframe').locator('#emoji-btn').click();
      const n = await page.locator('#emoji-sheet .b21ep-cell').first().waitFor({ timeout: 8000 }).then(() => page.locator('#emoji-sheet .b21ep-cell').count(), () => 0);
      ok(v === 'TEST-2' && n > 100, `after an update to ${v}, offline, the picker opens with its emoji (${n})`);
      await ctx.close();
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Emoji picker: the search starts with a row’s words (the board’s sheet and the page’s own, the row’s emoji marked, the keyboard on the grid, the first key, ✕, Escape, and words that find nothing), and To Do, the Task Timer, and First/Then each pass a row’s name', async (browser) => {
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    // What a picker shows (in the board's sheet, or in a page's own layer): its search box's words, the emoji it lists,
    // whether they're results, the emoji marked as the row's, and where the keyboard is in it.
    const seenIn = (where, sel) => where.evaluate(sel => {
      const h = document.querySelector(sel);
      if (!h) return null;
      const r = h.shadowRoot, a = r.activeElement, q = r.querySelector('.b21ep-search input');
      return { q: q.value, cells: [...r.querySelectorAll('.b21ep-cell')].map(c => c.dataset.ch), results: r.querySelector('.b21ep-body').getAttribute('role') === 'region',
        marked: [...r.querySelectorAll('.b21ep-cell[aria-current="true"]')].map(c => c.dataset.ch).join(''), focus: !a ? '' : a.classList.contains('b21ep-cell') ? 'grid' : a === q ? 'search box' : a.className,
        foot: (r.querySelector('.b21ep-foot .big') || {}).textContent || '' };
    }, sel);
    const seen = () => seenIn(page, '#emoji-sheet');
    const opened = () => page.locator('#emoji-sheet .b21ep').waitFor({ timeout: 5000 }).then(() => page.waitForTimeout(400)).then(() => true, () => false);
    const shut = async () => { await page.waitForTimeout(300); return !(await page.locator('#emoji-sheet').count()); };
    const up = (p, ik) => eventually(() => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!(w && w.connected && w.menuItems.length); }, ik));
    // Board21.pickEmoji, asked in a window's own page as a widget does; what it gives back lands in window.__picked.
    const ask = (ik, o) => frameNamed(page, ik).evaluate(o => { window.__picked = 'waiting'; Board21.pickEmoji(o).then(e => { window.__picked = e; }); }, o);
    const picked = ik => frameNamed(page, ik).evaluate(() => window.__picked);
    const text = s => (s ? `“${s.q}”, ${s.results ? 'results' : 'a tab'} ${s.cells.slice(0, 6).join('')}, marked ${s.marked || 'none'}, the keyboard on the ${s.focus}` : 'no picker');
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } if (await page.locator('#emoji-sheet').count()) { await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await shut(); } };

    // ---- 1. The board's sheet: the words in its search box, their results, the row's emoji marked, the keyboard on the grid.
    const td = await addWin(page, 'todo'); await up(page, td);
    await part('the board’s sheet', async () => {
      await ask(td, { value: '🧹', title: 'Choose emoji', search: 'clean up' });
      let o = await opened(), s = await seen();
      ok(o && !!s && s.q === 'clean up' && s.results && s.cells[0] === '🧹' && s.marked === '🧹' && s.focus === 'grid', `the sheet opens with the row’s words searched, its emoji marked, and the keyboard on the grid (${text(s)})`);
      await page.keyboard.type('bus'); await page.waitForTimeout(300);
      s = await seen();
      ok(!!s && s.q === 'bus' && s.results && s.cells.includes('🚌'), `the first key replaces the words (${text(s)})`);
      await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await shut();
      // (The keyboard starts on the row's emoji, so the row under the grid names it, not the first result.)
      await ask(td, { value: '🧪', search: 'Science lab' }); await opened();
      s = await seen();
      ok(!!s && s.results && s.cells.length > 1 && s.cells[0] !== '🧪' && s.marked === '🧪' && s.foot === '🧪', `the row under the grid names the row’s emoji, not the first result (${text(s)}, naming ${(s && s.foot) || 'nothing'})`);
      await page.keyboard.type('bus'); await page.waitForTimeout(300);
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      const cleared = await seen();
      await page.keyboard.press('Escape');
      ok(!!cleared && cleared.q === '' && !cleared.results && await shut() && await picked(td) === null, `once typed in, Escape clears the search first, then closes (${text(cleared)})`);
      await ask(td, { value: '🧹', search: 'clean up' }); await opened();
      await page.keyboard.press('Escape');
      ok(await shut() && await picked(td) === null, 'with only the row’s words in the box, Escape closes at once');
      await ask(td, { value: '🧹', search: 'clean up' }); await opened();
      await page.locator('#emoji-sheet .b21ep-clear').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(250);
      s = await seen();
      ok(!!s && s.q === '' && !s.results && s.cells.length > 100, `✕ clears the words and shows every emoji (${text(s)})`);
      await page.keyboard.press('Escape'); await shut();
      await ask(td, { value: '🧹', search: 'xyzzq' });
      o = await opened(); s = await seen();
      ok(o && !!s && s.q === '' && !s.results && s.marked === '🧹' && s.focus === 'grid', `words that find nothing open it as before, with an empty search box (${text(s)})`);
      await page.keyboard.press('Escape'); await shut();
      // A name whose words find nothing together, such as Clean up your desk: what each finds, the emoji most of them find first.
      await ask(td, { value: '⭐', search: 'Clean up your desk' });
      o = await opened(); s = await seen();
      ok(o && !!s && s.q === 'Clean up your desk' && s.results && s.cells[0] === '🧹' && s.cells.includes('🪑'), `a name of several words opens on what its words find, with the name in the box (${text(s)})`);
      await page.keyboard.press('Escape'); await shut();
    });

    // ---- 2. The SDK's own picker, in a page with no board.
    await part('the page’s own picker', async () => {
      const bare = await ctx.newPage(); bare.on('pageerror', e => errors.push('bare: ' + e.message));
      await bare.goto(BASE + 'widgets/todo/index.html#b21-bare');
      await bare.waitForFunction(() => window.Board21 && Board21.context, null, { timeout: 10000 });
      await bare.evaluate(() => { window.__picked = 'waiting'; Board21.pickEmoji({ value: '🧹', search: 'clean up' }).then(e => { window.__picked = e; }); });
      const shows = await bare.locator('[data-b21-emoji] .b21ep-cell').first().waitFor({ timeout: 5000 }).then(() => true, () => false);
      await bare.waitForTimeout(400);
      const b = await seenIn(bare, '[data-b21-emoji]');
      await bare.keyboard.press('Escape'); await bare.waitForTimeout(300);
      ok(shows && !!b && b.q === 'clean up' && b.results && b.marked === '🧹' && b.focus === 'grid' && !(await bare.locator('[data-b21-emoji]').count()) && await bare.evaluate(() => window.__picked) === null,
        `the SDK’s picker in a page takes the words too, and Escape closes it at once (${text(b)})`);
      await bare.close();
    });

    // ---- 3. To Do passes the item's name, whatever its emoji; a name with no words passes nothing.
    await part('To Do', async () => {
      await page.evaluate(([k, d]) => { const B = window.__board21; B.state.data.set(k, d); B.state.wins.get(k).post('data', { data: d, reason: 'remote' }); },
        [td, { title: 'Morning jobs', items: [{ id: 'a1', name: 'Line up', emoji: '⭐', done: false }, { id: 'a2', name: '', emoji: '📚', done: false }] }]);
      await page.waitForTimeout(400);
      const tdf = page.frameLocator(`.win[data-ikey="${td}"] iframe`);
      await tdf.locator('#list .row:nth-child(1) .emoji').click(); await opened();
      const named = await seen();
      await page.keyboard.press('Escape'); await shut();
      await tdf.locator('#list .row:nth-child(2) .emoji').click(); await opened();
      const blank = await seen();
      await page.keyboard.press('Escape'); await shut();
      ok(!!named && named.q === 'Line up' && named.results && !!blank && blank.q === '' && !blank.results, `To Do: an item’s emoji opens the search on its name, and an item with no name opens as before (${text(named)}; ${text(blank)})`);

    });

    // ---- 4. The Task Timer passes the activity's name.
    await part('the Task Timer', async () => {
      const tt = await addWin(page, 'task-timer'); await up(page, tt);
      await page.evaluate(ik => window.__board21.setRect(ik, { x: 760, y: 60, w: 420, h: 520 }), tt);
      await page.evaluate(([k, d]) => window.__board21.state.wins.get(k).post('data', { data: d, reason: 'remote' }),
        [tt, { totalMode: 'sum', totalMinutes: 60, tasks: [{ emoji: '⭐', name: '⭐ Reading', minutes: 10, color: '#ff5e57' }], activeIndex: 0, secondsLeft: 600, running: false, endsAt: null, alarm: false }]);
      await page.waitForTimeout(400);
      await page.click(`.win[data-ikey="${tt}"] .win-label`); await page.waitForSelector('#menu.open'); await page.click('#menu [data-id="open_edit"]');
      const ttf = page.frameLocator(`.win[data-ikey="${tt}"] iframe`);
      await ttf.locator('#view-edit:not(.hidden)').waitFor({ timeout: 5000 }).catch(() => {});
      await ttf.locator('#tasks-list .task-card').first().locator('.btn-emoji-picker').click(); await opened();
      const act = await seen();
      await page.keyboard.press('Escape'); await shut();
      ok(!!act && act.q === 'Reading' && act.results, `the Task Timer: an activity’s picture opens the search on its name (${text(act)})`);

    });

    // ---- 5. First/Then passes a new card's name.
    await part('First/Then', async () => {
      const ft = await addWin(page, 'first-then-board'); await up(page, ft);
      await page.evaluate(ik => window.__board21.setRect(ik, { x: 120, y: 60, w: 540, h: 400 }), ft);
      await page.waitForTimeout(300);
      const ftf = page.frameLocator(`.win[data-ikey="${ft}"] iframe`);
      await ftf.locator('.pen[data-pen="first"]').click();
      await ftf.locator('.filter-tab-btn[data-cat="Mine"]').click();
      await ftf.locator('#mine-new').click();
      await ftf.locator('#card-name').fill('Snack time');
      await ftf.locator('#card-pic').click(); await opened();
      const card = await seen();
      await page.keyboard.press('Escape'); await shut();
      ok(!!card && card.q === 'Snack time' && card.results, `First/Then: a new card’s picture opens the search on its name (${text(card)})`);
    });

    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  // The teacher's own images in the emoji picker (docs/WIDGET-SDK.md, "Emoji"). Every image here is drawn by the test.
  ['Emoji picker: the teacher’s own images (Add image… at 512 × 512 at most, its alpha, and its name, a paste and a drop with no Player, a file it can’t use, a search by part of a name, a name suggested in This or That and never to an uploaded file, Edit and Delete image, Recent in two widgets, and a second tab)', async (browser) => {
    const errors = [], { ctx, page } = await mineBoard(browser, errors);
    const S = sel => page.locator('#emoji-sheet ' + sel), step = S('.b21ep-step'), name = S('.b21ep-name');
    const todo = await addWin(page, 'todo'), tf = page.frameLocator(`.win[data-ikey="${todo}"] iframe`);
    await seedWin(page, todo, { title: '', items: ['Feed Mr. Goat', 'Water it', '', 'Line up'].map((name, i) => ({ id: 'i' + i, name, emoji: '', done: false })) });
    const open = async i => { await tf.locator(`#list .row:nth-child(${i}) .emoji`).click(); await S('.b21ep-cell').first().waitFor({ timeout: 5000 }); await page.waitForTimeout(250); };
    const shut = async () => { for (let i = 0; i < 3 && await S('.b21ep').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); } };
    const tab = async key => { await S(`.b21ep-tab[data-tab="${key}"]`).click(); await page.waitForTimeout(150); };
    const cells = () => S('.b21ep-cell[data-ch]').evaluateAll(els => els.map(e => e.dataset.ch));
    const emojiOf = i => page.evaluate(([ik, i]) => window.__board21.state.data.get(ik).items[i - 1].emoji, [todo, i]);
    const wins = () => page.evaluate(() => window.__board21.state.wins.size);
    // The shown picture of an item: its size as saved, and its type.
    const shows = i => tf.locator(`#list .row:nth-child(${i}) .glyph img`).evaluate(async im => { await im.decode().catch(() => {}); return `${im.naturalWidth} × ${im.naturalHeight} ${im.src.slice(5, im.src.indexOf(';'))} alt="${im.alt}"`; }).catch(() => 'no image');
    const file = async (btn, f) => { const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5000 }), btn.click()]); await fc.setFiles(f); };
    const png = async (w, h, o) => ({ mimeType: 'image/png', buffer: await drawPic(page, w, h, 'image/png', o) });
    // Add, until the picker is gone and item i has an image.
    const add = async i => { await S('.b21ep-yes').click(); return eventually(async () => !(await S('.b21ep').count()) && /^img:/.test(await emojiOf(i))); };

    // ---- No skin color button beside the search box, and Mine's line.
    await open(1); await S('.b21ep-clear').click().catch(() => {});
    const beside = await S('.b21ep-top button').evaluateAll(els => els.filter(e => e.getClientRects().length).map(e => e.getAttribute('aria-label')));
    ok(beside.join() === 'Close', `only Close is beside the search box, no skin color (${beside.join(', ')})`);
    const says = await S('.b21ep-search input').getAttribute('placeholder');
    ok(says === 'Search symbols', `the Symbol Picker’s search box says so (${says})`);
    const signs = (await S('.b21ep-tab[data-tab="symbols"]').innerText()).trim();
    ok(signs === 'Signs', `the last tab, hearts, arrows, and flags, is Signs, so Search symbols names no one tab (${signs})`);
    await tab('mine');
    const empty = (await S('.b21ep-body').innerText()).replace(/\s+/g, ' ').trim();
    ok(/^Add image…/.test(empty) && empty.includes('Add your own images here.') && await S('.b21ep-foot .b21ep-add').isVisible(), `Mine starts with Add image… and one line, and Add image… is at the end of the bottom row too (${empty})`);

    // ---- A big image: 2000 × 1000 becomes 512 × 256, a WebP. The name box has the item's name, all of it selected.
    await shut(); await open(1); await tab('mine');
    await file(S('.b21ep-new'), Object.assign({ name: 'IMG_1234.png' }, await png(2000, 1000)));
    await step.waitFor({ timeout: 10000 });
    const box = await name.evaluate(el => ({ v: el.value, all: el.selectionStart === 0 && el.selectionEnd === el.value.length, on: el.getRootNode().activeElement === el, most: el.maxLength }));
    ok(box.v === 'Feed Mr. Goat' && box.all && box.on && box.most === 40 && await S('.b21ep-no').isVisible(), `then its name: the item’s, all selected, with Cancel and Add (${JSON.stringify(box)})`);
    await name.fill('Mr. Goat'); await add(1);
    const goat = await emojiOf(1), shown1 = await shows(1);
    const rec = await page.evaluate(async ([ik, id]) => {
      const d = window.__board21.state.data.get(ik), src = (d.b21pics || {})[id.slice(4)] || '', h = src && await crypto.subtle.digest('SHA-256', await (await fetch(src)).arrayBuffer());
      return { keys: Object.keys(d.b21pics || {}).join(), sum: h ? Array.from(new Uint8Array(h), b => b.toString(16).padStart(2, '0')).join('').slice(0, 24) : '' };
    }, [todo, goat]);
    const sees = await frameNamed(page, todo).evaluate(async () => Object.keys(await Board21.load()).join());
    ok(!(await S('.b21ep').count()) && /^img:[0-9a-f]{24}$/.test(goat) && shown1 === '512 × 256 image/webp alt=""' && rec.keys === goat.slice(4) && rec.sum === goat.slice(4) && sees === 'title,items',
      `Add picks it: To Do shows it at 512 × 256, saves img: and its fingerprint, and the image goes with the content, where the widget never sees it (${goat}, ${shown1}, ${sees})`);

    // ---- A small see-through image stays its size and see-through. With no item name, the file's name, when it reads as words.
    await open(3); await tab('mine');
    await file(S('.b21ep-add'), Object.assign({ name: 'class-plant.png' }, await png(300, 200, { alpha: true })));
    await step.waitFor({ timeout: 10000 });
    const named = await name.inputValue(); await add(3);
    const plant = await emojiOf(3), shown3 = await shows(3), clear = await tf.locator('#list .row:nth-child(3) .glyph img').evaluate(async im => { const c = document.createElement('canvas'); c.width = 300; c.height = 200; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return [g.getImageData(20, 20, 1, 1).data[3], g.getImageData(250, 150, 1, 1).data[3]]; }).catch(() => []);
    ok(named === 'Class plant' && shown3 === '300 × 200 image/webp alt=""' && clear[0] === 0 && clear[1] === 255, `a 300 × 200 see-through image keeps its size and stays see-through, named from its file (${named}, ${shown3}, ${clear})`);

    // ---- Paste, with the keyboard in the grid and in the search box: the same step, no Player. With none open, a Player.
    const before = await wins();
    await open(2); await S('.b21ep-clear').click().catch(() => {}); await tab('school');
    await copyText(page, 'pencil'); await page.keyboard.press('Control+V'); await page.waitForTimeout(300);
    const words = [await S('.b21ep-search input').inputValue(), (await cells())[0]];
    await copyPic(page, await drawPic(page, 640, 640)); await page.keyboard.press('Control+V');
    const inBox = await step.waitFor({ timeout: 8000 }).then(() => true, () => false);
    if (inBox) await S('.b21ep-no').click();
    await tab('food'); await S('.b21ep-cell').first().focus(); await page.keyboard.press('Control+V');
    const inGrid = await step.waitFor({ timeout: 8000 }).then(() => true, () => false);
    if (inGrid) await name.fill('Bus 7').then(() => page.keyboard.press('Enter')).then(() => page.waitForTimeout(400));
    ok(words[0] === 'pencil' && words[1] === '✏️' && inBox && inGrid && await shows(2) === '512 × 512 image/webp alt=""' && await wins() === before,
      `pasted words search, and an image pasted in the search box or the grid is added, with no Player (${words.join(' ')}, ${inBox}, ${inGrid}, ${await shows(2)}, ${before} then ${await wins()} windows)`);
    await shut(); await page.mouse.click(1100, 700); await page.keyboard.press('Control+V');
    ok(await eventually(async () => await wins() === before + 1), 'with no picker open, a pasted image opens a Player, as before');

    // ---- A second image pasted while one is being named takes its place, and so does a third pasted while that one
    // opens. The name typed stays.
    await open(4); await page.keyboard.press('Control+V'); await step.waitFor({ timeout: 8000 }); await name.fill('Kept');
    await page.evaluate(() => { const I = window.__board21.images, was = I.prepare; window.__opening = []; I.prepare = async f => { await new Promise(r => { window.__opening.push(r); }); return was.call(I, f); }; window.__quick = () => { I.prepare = was; window.__opening.forEach(r => r()); }; });
    const opening = n => page.waitForFunction(n => window.__opening.length === n, n, { timeout: 8000 });
    await page.keyboard.press('Control+V'); await opening(1); await S('.b21ep-note').waitFor({ timeout: 5000 }); const wait = (await S('.b21ep-note').innerText()).trim();
    await page.keyboard.press('Control+V'); await opening(2);
    await page.evaluate(() => window.__quick()); await step.waitFor({ timeout: 8000 });
    ok(wait === 'Opening…' && await name.inputValue() === 'Kept', `a newer image takes the first one’s place, though it’s slow and pasted twice, and the name typed stays (${wait} ${await name.inputValue()})`);
    // Words copied with a picture of them, as a spreadsheet copies: in the name box they're words, and the image stays.
    await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 80; c.height = 20; await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob(['Mr. Bus'], { type: 'text/plain' }), 'image/png': await new Promise(r => c.toBlob(r)) })]); });
    const pasted = () => S('.b21ep-pic img').evaluate(async im => { await im.decode().catch(() => {}); return `${im.naturalWidth} × ${im.naturalHeight}`; });
    await name.focus(); await name.selectText(); await page.keyboard.press('Control+V');
    ok(await eventually(async () => await name.inputValue() === 'Mr. Bus') && await pasted() === '512 × 512', `words pasted with a picture of them go in the name box, and the image stays (${await name.inputValue()}, ${await pasted()})`);
    await S('.b21ep-no').click(); await copyPic(page, await drawPic(page, 640, 640));

    // ---- A drop does the same, and a file it can't use says so and leaves the picker open.
    const drop = f => page.evaluate(([b64, name, type]) => {
      const dt = new DataTransfer(); dt.items.add(new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], name, { type }));
      const at = document.getElementById('emoji-sheet').shadowRoot.querySelector('.b21ep-body');
      for (const t of ['dragover', 'drop']) at.dispatchEvent(new DragEvent(t, { dataTransfer: dt, bubbles: true, composed: true, cancelable: true }));
    }, [f.buffer.toString('base64'), f.name, f.mimeType]);
    await drop(Object.assign({ name: 'Screenshot 2026-12-25.png' }, await png(90, 60))); await step.waitFor({ timeout: 8000 }).catch(() => {});
    const dropped = await step.isVisible(); if (dropped) await S('.b21ep-no').click();
    await file(S('.b21ep-add'), { name: 'notes.png', mimeType: 'image/png', buffer: Buffer.from('Not an image at all') }); await page.waitForTimeout(500);
    const said = (await S('.b21ep-note').innerText()).trim();
    ok(dropped && await wins() === before + 1 && said === 'Can’t show that file. Choose a PNG, JPEG, GIF, WebP, AVIF, or SVG.' && !(await step.isVisible()) && await S('.b21ep-cell').count() > 0, `a dropped image is added the same way, and a file that isn’t one says why (${dropped}, “${said}”)`);

    // ---- Search: part of a name, any case, no accent, first. This or That takes an image by its name. An uploaded file never.
    const find = async q => { await S('.b21ep-search input').fill(q); await page.waitForTimeout(200); return (await cells())[0]; };
    const found = [await find('goa'), await find('PLANT'), await find('mr goat')];
    ok(found[0] === goat && found[1] === plant && found[2] === goat, `a search finds an image by part of its name, first (${found.join(', ')})`);
    await shut();
    const tot = await addWin(page, 'this-or-that'), of = page.frameLocator(`.win[data-ikey="${tot}"] iframe`);
    await page.click(`.win[data-ikey="${tot}"] .win-label`); await page.click('#menu [data-id="edit"]');
    await of.locator('#edit .card[data-side="a"] .word').fill('Read to Mr. Goat');
    const byName = await eventually(async () => await page.evaluate(ik => (((window.__board21.state.data.get(ik) || {}).setup || {}).a || {}).emoji, tot) === goat);
    ok(byName && await of.locator('#edit .card[data-side="a"] .emo img').count() === 1, 'This or That: “Read to Mr. Goat” gets the image named Mr. Goat');
    const UP = OUT + 'names-widget.html';
    fs.writeFileSync(UP, `<!DOCTYPE html><html><head><script src="${BASE}sdk/board21.js"></script><script type="application/json" id="board21-widget">{"id":"names","name":"Names"}</script><meta charset="utf-8"><title>Names</title></head><body><output></output><script>
      const asked = [];
      addEventListener('message', e => { if (e.data && e.data.type === 'ack' && asked.includes(e.data.reqId)) document.body.dataset.raw = JSON.stringify(e.data.result); });
      Board21.ready().then(async c => { asked.push(90001); parent.postMessage({ b21: 1, type: 'emojiName', reqId: 90001, text: 'Mr. Goat' }, '*');
        document.querySelector('output').textContent = JSON.stringify([await Board21.suggestEmoji('Mr. Goat'), Object.keys(c).filter(k => /image|mine/i.test(k))]); });
    </script></body></html>`);
    await page.setInputFiles('#widget-input', UP);
    const up = await page.waitForFunction(() => Array.from(window.__board21.state.wins.keys()).find(k => k.startsWith('dev-')) || false, null, { timeout: 8000 }).then(h => h.jsonValue(), () => null);
    const outF = up && page.frameLocator(`.win[data-ikey="${up}"] iframe`);
    if (up) await outF.locator('output:not(:empty)').waitFor({ timeout: 8000 }).catch(() => {});
    const got = up ? [await outF.locator('output').textContent(), await outF.locator('body').getAttribute('data-raw')] : [];
    ok(up && /,\[\]\]$/.test(got[0]) && !got[0].includes('img:') && got[1] === 'null', `an uploaded widget file never gets the image for a name, nor hears of any (${got.join(' and ')})`);
    if (up) await page.evaluate(ik => window.__board21.deleteInstance(ik, { history: false }), up);

    // ---- Recent: newest first, from both widgets, as its own tab, open first now, with the images in it.
    await of.locator('#edit .card[data-side="b"] .emo').click(); await S('.b21ep-cell').first().waitFor({ timeout: 5000 }); await S('.b21ep-clear').click().catch(() => {}); await tab('food');
    await S('.b21ep-cell[data-ch="🍎"]').click(); await page.waitForTimeout(300);
    await open(3);
    const recent = await cells(), bus = await emojiOf(2);
    ok(await S('.b21ep-tab[data-tab="recent"]').getAttribute('aria-selected') === 'true' && recent.join() === ['🍎', bus, plant, goat].join() && await S('.b21ep-cell[data-ch^="img:"] img').count() === 3, `Recent is open first: the picks from both widgets, newest first, images too (${recent.join(', ')})`);

    // ---- Edit: a pencil on each image. Rename, then Delete image, which asks. What uses it keeps it, after a reload too.
    await tab('mine');
    ok((await cells()).join() === [bus, plant, goat].join(), 'Mine has them newest first');
    await S('.b21ep-edit').click();
    ok(await S('.b21ep-pen').count() === 3 && await S(`.b21ep-cell[data-ch="${goat}"]`).getAttribute('aria-label') === 'Change Mr. Goat', 'Edit puts a pencil on each image');
    await S(`.b21ep-cell[data-ch="${goat}"]`).click(); await name.fill('Billy'); await S('.b21ep-yes').click(); await page.waitForTimeout(200);
    ok(await find('billy') === goat && await find('mr goat') !== goat, 'renamed, a search finds it by its new name');
    await S('.b21ep-clear').click(); await tab('mine'); if (await S('.b21ep-pen').count() === 0) await S('.b21ep-edit').click();
    await S(`.b21ep-cell[data-ch="${goat}"]`).click(); await S('.b21ep-del').click();
    const ask = (await S('.b21ep-step').innerText()).replace(/\s+/g, ' '), kept = await page.evaluate(() => window.__board21.images.list().length);
    await S('.b21ep-sure').click(); await page.waitForTimeout(300);
    ok(/Delete this image\?/.test(ask) && kept === 3 && !(await cells()).includes(goat), `Delete image asks first (${ask})`);
    await tab('recent'); ok(!(await cells()).includes(goat), 'and Recent drops it');
    await shut(); await page.waitForTimeout(400); await page.reload(); await boardUp(page); await tf.locator('#list .row .glyph img').first().waitFor({ timeout: 8000 }).catch(() => {});
    ok(await emojiOf(1) === goat && await shows(1) === '512 × 256 image/webp alt=""', `To Do still shows the deleted image after a reload (${await shows(1)})`);
    // Never a pin: not in the Widget Picker, nor Settings.
    await page.click('.picker-btn.left'); await page.waitForTimeout(200);
    const pinned = [await page.locator('#panel .pin-sec, #panel [data-widget="my-image"]').count()];
    await page.keyboard.press('Escape'); await openSettings(page); pinned.push(await page.locator('#settings [data-val="pinned"]').count()); await page.keyboard.press('Escape');
    ok(pinned.join() === '0,0', `an image never shows as a pin (${pinned})`);

    // ---- An image added in a second tab is in this tab's next picker.
    const page2 = await ctx.newPage(); page2.on('pageerror', e => errors.push('tab 2: ' + e.message)); await page2.goto(BASE); await boardUp(page2);
    const two = await page2.evaluate(async () => { const c = document.createElement('canvas'); c.width = c.height = 40; c.getContext('2d').fillRect(5, 5, 20, 20); return window.__board21.images.add(c.toDataURL('image/png'), 'From tab two'); });
    const here = id => page.evaluate(id => window.__board21.images.list().some(x => x.id === id), id);
    await page.bringToFront(); const there = await eventually(() => here(two));
    await open(4); await tab('mine');
    ok(there && (await cells())[0] === two, 'an image added in one tab is in the other’s picker');
    // Deleted in that tab while this picker shows it: a tap still gives the window the image.
    await page2.evaluate(id => window.__board21.images.remove(id), two); const left = await eventually(async () => !(await here(two)));
    await page2.close(); await page.bringToFront();
    await S(`.b21ep-cell[data-ch="${two}"]`).click();
    ok(left && await eventually(async () => await emojiOf(4) === two) && await shows(4) === '40 × 40 image/png alt=""', `an image another tab deleted is still whole when it’s tapped in an open picker (${await shows(4)})`);
    // ---- A toned emoji in content stays. The picker has the yellow one, marked, and the saved skin tone goes.
    await page.evaluate(() => localStorage.setItem('21board-emoji-tone', '4'));
    await page.evaluate(() => localStorage.setItem('21board-emoji-recent', JSON.stringify(['👋🏾', '🌈'])));
    await seedWin(page, todo, { title: '', items: [{ id: 'i1', name: '', emoji: '👋🏾', done: false }] });
    await page.reload(); await boardUp(page); await tf.locator('#list .row').first().waitFor();
    await open(1);
    const toned = [await tf.locator('#list .row .glyph').first().textContent(), (await cells()).join(''), await S('.b21ep-cell[aria-current="true"]').first().getAttribute('data-ch'), await page.evaluate(() => localStorage.getItem('21board-emoji-tone'))];
    ok(toned[0] === '👋🏾' && toned[1] === '👋🌈' && toned[2] === '👋' && toned[3] === null, `a toned emoji stays where it’s used, and the picker has only the yellow one (${toned.join(', ')})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Emoji picker: images wherever an emoji shows (To Do, the Task Timer, This or That, First/Then’s My cards, Mini Browser’s bookmarks, a To Do that follows, and the Playground, each at its smallest, its usual size, and the whole board), and 🖼️ for one that isn’t here', async (browser) => {
    const errors = [], { ctx, page } = await mineBoard(browser, errors);
    const wideP = await pngOf(page, 400, 160), tallP = await pngOf(page, 150, 420, { alpha: true }), squareP = await pngOf(page, 200, 200);
    const [wide, tall, square] = await page.evaluate(l => Promise.all(l.map(([s, n]) => window.__board21.images.add(s, n))), [[wideP, 'Bus'], [tallP, 'Plant'], [squareP, 'Goat']]);
    const b21pics = { [wide.slice(4)]: wideP, [tall.slice(4)]: tallP, [square.slice(4)]: squareP }, gone = 'img:' + '0'.repeat(24);
    // Each image in a window: loaded, in a square the size of the emoji, and all that's drawn of it inside the window and
    // every box that clips, round corners too. own: images in their own shapes, as big as there's room for, as First/Then's.
    const look = (ik, own) => frameNamed(page, ik).evaluate(async own => {
      const bad = [], seen = [...document.querySelectorAll(own || 'img[data-b21-img], svg image')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
      for (const e of seen) {
        const r = e.getBoundingClientRect(), svg = e.tagName !== 'IMG', what = (e.closest('[id]') || {}).id + ' ' + Math.round(r.width) + ' × ' + Math.round(r.height);
        if (!svg) { await e.decode().catch(() => bad.push(what + ' didn’t load')); if (!own && getComputedStyle(e).objectFit !== 'contain') bad.push(what + ' may stretch'); if (e.getAttribute('alt') !== '') bad.push(what + ' has a name'); }
        if (own ? Math.abs(r.width / r.height - e.naturalWidth / e.naturalHeight) > 0.05 : Math.abs(r.width - r.height) > 1.5 || r.width < 8) bad.push(what + (own ? ' isn’t in its own shape' : ' isn’t a square'));
        const k = svg ? 1 : Math.min(r.width / e.naturalWidth, r.height / e.naturalHeight), dw = svg ? r.width : e.naturalWidth * k, dh = svg ? r.height : e.naturalHeight * k;
        const d = { left: r.left + (r.width - dw) / 2, top: r.top + (r.height - dh) / 2 }; d.right = d.left + dw; d.bottom = d.top + dh;
        const boxes = [{ left: 0, top: 0, right: innerWidth, bottom: innerHeight, n: 'the window' }];
        for (let p = e.parentElement; p; p = p.parentElement) { const cs = getComputedStyle(p); if (/hidden|clip/.test(cs.overflowX + cs.overflowY) && p !== document.body && p !== document.documentElement) { const b = p.getBoundingClientRect(), br = cs.borderTopLeftRadius; boxes.push({ left: b.left, top: b.top, right: b.right, bottom: b.bottom, round: Math.min(b.width / 2, b.height / 2, br.endsWith('%') ? b.width * parseFloat(br) / 100 : parseFloat(br) || 0), n: p.id || p.className }); } }
        // (a corner past the box's curve: farther from the curve's center than its radius)
        const past = b => { const x = Math.max(b.left + b.round - d.left, d.right - b.right + b.round, 0), y = Math.max(b.top + b.round - d.top, d.bottom - b.bottom + b.round, 0); return b.round > 0 && Math.hypot(x, y) > b.round + 1; };
        for (const b of boxes) if (d.left < b.left - 1 || d.top < b.top - 1 || d.right > b.right + 1 || d.bottom > b.bottom + 1 || past(b)) { bad.push(`${what} is cut off by ${b.n && b.n.baseVal !== undefined ? b.n.baseVal : b.n}`); break; }
      }
      return { n: seen.length, bad };
    }, own);
    // The window at its smallest, its usual size, and the whole board. least: how many images show there, at each.
    const sizes = async (ik, what, least, own) => {
      const said = [];
      for (const [i, size] of ['its smallest', 'its usual size', 'the whole board'].entries()) {
        await page.evaluate(([ik, i]) => { const B = window.__board21, w = B.catalog().find(x => x.id === ik.split(':')[0]).win; B.setMaximized(ik, i === 2); if (i < 2) B.setRect(ik, { x: 20, y: 20, w: i ? w.width : w.minWidth, h: (i ? w.height : w.minHeight) + 40 }); }, [ik, i]);
        await page.waitForTimeout(600);
        const a = await look(ik, own);
        said.push(`${size}: ${a.n}${a.bad.length ? ', ' + a.bad.join('; ') : ''}`);
        if (a.n < least[i] || a.bad.length) said.bad = true;
      }
      ok(!said.bad, `${what} shows images whole (${said.join(' / ')})`);
      await page.evaluate(ik => window.__board21.setMaximized(ik, false), ik);
    };
    const run = async (id, what, data, least, then, own) => {
      const ik = await addWin(page, id); await seedWin(page, ik, data ? Object.assign({}, data, { b21pics }) : null);
      if (then) await then(ik);
      await sizes(ik, what, least, own);
      return ik;
    };
    const items = [['Bus', wide], ['Plant', tall], ['Gone', gone]].map(([name, emoji], i) => ({ id: 'x' + i, name, emoji, done: i === 1 }));
    const td = await run('todo', 'To Do', { title: '', items }, [2, 2, 2]);
    ok(await page.frameLocator(`.win[data-ikey="${td}"] iframe`).locator('#list .row:nth-child(3) .glyph').textContent() === '🖼️', 'an image that isn’t here shows 🖼️');
    const plan = o => Object.assign({ totalMode: 'sum', totalMinutes: 60, tasks: [[wide, 'Bus'], [tall, 'Plant'], ['📚', 'Reading']].map(([emoji, n], i) => ({ emoji, name: `🖼 ${n}`, minutes: 20 - i * 5, color: ['#4f8ef7', '#14b8a6', '#a78bfa'][i] })), activeIndex: 0, secondsLeft: 1200, running: false, endsAt: null, alarm: false }, o);
    const tt = await run('task-timer', 'The Task Timer', plan({ secondsLeft: 700 }), [1, 2, 2]);
    const spoken = await frameNamed(page, tt).evaluate(() => [document.getElementById('pie').getAttribute('aria-label'), document.querySelector('.name-tile, .name-dots').textContent]);
    ok(/^Bus/.test(spoken[0]) && !/img:|🖼/.test(spoken.join()), `it reads the activity’s name, never the image (${spoken.join(' / ')})`);
    await seedWin(page, tt, Object.assign(plan({ alarm: true, secondsLeft: 0 }), { b21pics })); await sizes(tt, 'The Task Timer at time’s up, with what’s next', [1, 2, 2]);
    await page.click(`.win[data-ikey="${tt}"] .win-label`); await page.click('#menu [data-id="open_edit"]'); await page.waitForTimeout(400);
    await sizes(tt, 'The Task Timer’s schedule', [1, 2, 2]);
    const fo = await addWin(page, 'todo'); await seedWin(page, fo, null, { title: false, numbers: false, emoji: true, follow: true });
    await page.frameLocator(`.win[data-ikey="${fo}"] iframe`).locator('.glyph img').nth(1).waitFor({ timeout: 8000 }).catch(() => {}); await sizes(fo, 'A To Do that follows the Task Timer', [2, 2, 2]);
    const setup = { idea: 'pets', question: null, a: { word: 'Bus', emoji: wide, picked: true }, b: { word: 'Plant', emoji: tall, picked: true } };
    const tot = await run('this-or-that', 'This or That', { a: 3, b: 5, setup, undo: [] }, [2, 2, 2]);
    // A square image, with its votes under it: the digits start below it, as they do below an emoji.
    await seedWin(page, tot, { a: 13, b: 15, setup: Object.assign({}, setup, { a: { word: 'Goat', emoji: square, picked: true } }), undo: [], b21pics });
    const votes = [];
    for (const full of [false, true]) {
      await page.evaluate(([ik, on]) => window.__board21.setMaximized(ik, on), [tot, full]); await page.waitForTimeout(600);
      votes.push(await frameNamed(page, tot).evaluate(() => {
        const im = document.querySelector('#face img[data-b21-img]'), n = document.querySelector('#face .count .n'), at = document.createElement('i'), g = document.createElement('canvas').getContext('2d');
        at.style.cssText = 'display:inline-block;width:0;height:0'; n.prepend(at); const cs = getComputedStyle(n); g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const top = at.getBoundingClientRect().bottom - g.measureText('13').actualBoundingBoxAscent; at.remove();
        return Math.round(top - im.getBoundingClientRect().bottom);
      }));
    }
    ok(votes.every(v => v > 0), `the votes are clear of a square image above them, in a usual window and on the whole board (${votes.join(' and ')} px)`);
    await page.evaluate(ik => window.__board21.setMaximized(ik, false), tot);
    await run('this-or-that', 'This or That’s Edit', { a: 3, b: 5, setup, undo: [] }, [2, 2, 2], async ik => { await page.click(`.win[data-ikey="${ik}"] .win-label`); await page.click('#menu [data-id="edit"]'); });
    const mb = await run('mini-browser', 'Mini Browser’s bookmarks', { bookmarks: [[square, 'Goat'], [tall, 'Plant']].map(([emoji, name], i) => ({ id: 'a' + i, url: `https://example.org/${i}`, name, emoji })), url: '', view: null }, [1, 2, 2], ik => page.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('#ribbon').click());
    const mf = page.frameLocator(`.win[data-ikey="${mb}"] iframe`); await mf.locator('button', { hasText: /^Edit$/ }).click(); await mf.locator('.tile').first().click(); await mf.locator('#spic img').waitFor({ timeout: 5000 });
    await sizes(mb, 'Mini Browser’s bookmark sheet', [1, 1, 1]);
    const card = (key, name, icon) => ({ id: key, label: name, icon, category: 'Mine' });
    await run('first-then-board', 'First/Then', { first: card('mine-aaaa1111', 'Bus', wide), then: card('mine-bbbb2222', 'Plant', tall), firstDone: false, thenDone: false, undo: [], day: null, recent: [], pairs: [], mine: [{ key: 'mine-aaaa1111', name: 'Bus', emoji: wide }, { key: 'mine-bbbb2222', name: 'Plant', emoji: tall }] }, [2, 2, 2], null, '.glyph img');
    // The Playground: a pick there shows on its button.
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.keyboard.press('Escape');
    const pg = await addWin(page, 'sdk-playground'), pf = page.frameLocator(`.win[data-ikey="${pg}"] iframe`);
    await pf.locator('#emoji-btn').click(); await page.locator('#emoji-sheet .b21ep-tab[data-tab="mine"]').click(); await page.locator(`#emoji-sheet .b21ep-cell[data-ch="${wide}"]`).click(); await page.waitForTimeout(300);
    ok(await pf.locator('#emoji-btn img').count() === 1 && await pf.locator('#emoji-got').textContent() === `"${wide}"`, 'the Playground: a picked image shows on Pick emoji, and it gets back a short string');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Emoji picker: images go with a window (Export and Import into another device, never twice, a template, a pin, Board history’s Go back, and Erase everything), and nothing saves in a loop', async (browser) => {
    const errors = [], { ctx, page } = await mineBoard(browser, errors);
    const [bus, plant] = await page.evaluate(([a, b]) => Promise.all([window.__board21.images.add(a, 'Bus'), window.__board21.images.add(b, '')]), [await pngOf(page, 300, 200), await pngOf(page, 90, 90)]);
    const todo = await addWin(page, 'todo'), tot = await addWin(page, 'this-or-that');
    // (as the widgets save them: the SDK adds each image)
    const pickIn = async (ik, btn, id) => { await page.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator(btn).first().click(); await page.locator('#emoji-sheet .b21ep-tab[data-tab="mine"]').click(); await page.locator(`#emoji-sheet .b21ep-cell[data-ch="${id}"]`).click(); await page.waitForTimeout(300); };
    await seedWin(page, todo, { title: '', items: [{ id: 'a', name: 'Bus', emoji: '', done: false }] }); await pickIn(todo, '#list .emoji', bus);
    await page.click(`.win[data-ikey="${tot}"] .win-label`); await page.click('#menu [data-id="edit"]'); await page.waitForTimeout(600); await pickIn(tot, '#edit .card[data-side="a"] .emo', plant);
    await page.waitForTimeout(600);
    const revs = () => page.evaluate(() => window.__board21.store.getAll().then(l => l.filter(r => /^(data|conf|pin|pdata)/.test(r.key)).map(r => r.rev).join()));
    const r0 = await revs(); await page.waitForTimeout(2500);   // (long enough for a save in a loop to show)
    ok(r0 === await revs(), 'with images on the board, nothing saves again by itself');
    const imgs = (p, ik) => frameNamed(p, ik).evaluate(() => [...document.querySelectorAll('img[data-b21-img]')].filter(i => i.getClientRects().length && i.naturalWidth > 0).length).catch(() => -1);
    // ---- A full backup, opened on another device: both windows show their images, and Mine has them, once however often.
    const full = await page.evaluate(() => window.__board21.buildExport('full', 1, { allPins: true })), tpl = await page.evaluate(() => window.__board21.buildExport('template'));
    const other = await mineBoard(browser, errors), take = (j, mode) => other.page.evaluate(([j, m]) => window.__board21.applyImport(j, m), [j, mode]);
    await take(full, 'replace');
    const mine = () => other.page.evaluate(() => window.__board21.images.list().map(x => x.id + ' ' + x.name).join());
    ok(await eventually(async () => await imgs(other.page, todo) === 1 && await imgs(other.page, tot) > 0) && await mine() === `${plant} ,${bus} Bus`, `another device opens the backup with its images, and Mine has both (${await mine()})`);
    await take(full, 'add'); await other.page.waitForTimeout(500);
    ok(await mine() === `${plant} ,${bus} Bus`, 'opened again, Mine still has each one once');
    await other.ctx.close();
    // ---- A template has every image in Mine, with its name. To Do's items, any pin, and This or That's own words and
    // image stay out of it, the image's bytes too: its window opens on the ready-made pair. Opened again, Mine has each
    // one once.
    const third = await mineBoard(browser, errors), takes = async mode => { await third.page.evaluate(([j, m]) => window.__board21.applyImport(j, m), [tpl, mode]); };
    const its = () => third.page.evaluate(() => [window.__board21.images.list().map(x => x.id + ' ' + x.name).join(), window.__board21.pins.shown().length, [...window.__board21.state.data.values()].filter(Boolean).length]);
    await takes('replace'); const plain = await eventually(async () => await frameNamed(third.page, tot).evaluate(() => document.querySelector('#face .face').textContent) === '🐶' && await imgs(third.page, tot) === 0), t1 = await its(); await takes('add'); const t2 = await its();
    ok(!/b21pics|img:/.test(JSON.stringify(tpl.instances)), `a template’s windows carry no image: This or That’s stays out, its bytes too (${JSON.stringify(tpl.instances).slice(0, 400)})`);
    ok(((tpl.pinned || {}).instances || []).every(e => e.widgetId === 'my-image') && plain && JSON.stringify(t1) === JSON.stringify([`${plant} ,${bus} Bus`, 0, 0]) && t2[0] === t1[0], `a template opens This or That on its ready-made pair, and brings every image in Mine with its name, once (${JSON.stringify([t1, t2])})`);
    // This page, of a board with two: the same, with the window's content.
    await page.evaluate(() => window.__board21.pages.add()); await page.evaluate(() => window.__board21.pages.go(1)); await page.waitForTimeout(500);
    await page.click('.picker-btn.right'); await page.click('[data-ctl="export"]'); await page.waitForTimeout(200);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#modal .btn[data-i="1"]')]), one = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    ok(one.kind === 'full' && !one.pages && ((one.pinned || {}).instances || []).map(e => e.wid.slice(9)).sort().join() === [bus, plant].map(x => x.slice(4)).sort().join(), `an export of one page has them too (${JSON.stringify((one.pinned || {}).instances || []).slice(0, 200)})`);
    await third.ctx.close();
    // ---- An older release changes the To Do, and drops the image it came with. Mine still has it, so it's put back.
    await seedWin(page, todo, { title: '', items: [{ id: 'a', name: 'Bus', emoji: bus, done: false }] });
    await page.reload(); await boardUp(page);
    const back = await eventually(async () => await imgs(page, todo) === 1);
    await page.frameLocator(`.win[data-ikey="${todo}"] iframe`).locator('#list .check').first().click();
    ok(back && await eventually(() => page.evaluate(([ik, id]) => window.__board21.store.getAll().then(l => { const v = l.find(r => r.key === `data:1:${ik}`).value; return v.items[0].done && !!(v.b21pics || {})[id.slice(4)]; }), [todo, bus])), 'an image an older release dropped comes back from Mine, and the next save has it');
    // Deleted from Mine while windows on two pages show it without having it: each one keeps it.
    const bare = { title: '', items: [{ id: 'a', name: 'Bus', emoji: bus, done: false }] };
    await page.evaluate(() => window.__board21.pages.add()); const two = await page.evaluate(() => window.__board21.state.boardId), far = await addWin(page, 'todo'); await seedWin(page, far, bare);
    await page.evaluate(() => window.__board21.pages.go(1)); await page.waitForFunction(ik => (window.__board21.state.wins.get(ik) || {}).connected, todo); await seedWin(page, todo, bare);
    await page.evaluate(id => window.__board21.images.remove(id), bus);
    const keep = await eventually(() => page.evaluate(([ks, id]) => window.__board21.store.getAll().then(l => ks.every(k => !!((l.find(r => r.key === k) || { value: {} }).value.b21pics || {})[id])), [[`data:1:${todo}`, `data:${two}:${far}`], bus.slice(4)]));
    ok(keep, 'deleted from Mine, an image stays with every window that shows it, on another page too');
    // ---- A pin, and Board history: emptied, then Go back.
    await page.evaluate(ik => window.__board21.pins.pin(ik, 'Morning'), todo); await page.waitForTimeout(500);
    const pinned = await page.evaluate(() => { const p = window.__board21.pins.all(); return p.length === 1 && Object.keys(p[0].data.b21pics || {}).length; });
    ok(pinned === 1 && await imgs(page, todo) === 1, 'a pinned To Do keeps its image');
    const at = await page.evaluate(() => window.__board21.history.capture('manual', { label: 'Kept' }));
    const saved = await page.evaluate(id => window.__board21.history.metas.find(m => m.id === id).pics || [], at);
    await seedWin(page, todo, { title: '', items: [{ id: 'a', name: 'Bus', emoji: '⭐', done: false }] }); await page.waitForTimeout(400);
    const emptied = await page.evaluate(() => window.__board21.history.metas.some(m => m.reason === 'emptied'));
    await page.evaluate(id => window.__board21.history.restore(id, {}), at);
    ok(await eventually(async () => await imgs(page, todo) === 1) && saved.length >= 1 && !emptied, `Go back brings the image back. Board history keeps each image once, and an image taken off isn’t “emptied” (${saved.length} kept, ${emptied})`);
    // ---- Erase everything takes Mine and Recent.
    await page.evaluate(() => { localStorage.setItem('21board:standalone:notes', '{"data":{"text":"On its own"}}'); });
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="erase"]'); await page.locator('#modal.open .btn', { hasText: /^Erase everything$/ }).click();
    await page.waitForFunction(() => window.__board21.state.insts.size === 0, null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(500);
    ok(await page.evaluate(() => window.__board21.images.list().length === 0 && !localStorage.getItem('21board-emoji-recent')), 'Erase everything erases Mine and Recent');
    ok(await page.evaluate(() => localStorage.getItem('21board:standalone:notes') === null && localStorage.getItem('21board-last-release') !== null), 'and what a widget shown on its own kept');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Emoji picker: Recent, Mine, and naming an image in all four languages and the pseudo language, at the picker’s full size, its smallest, and in a short window', async (browser) => {
    const errors = [], { ctx, page } = await mineBoard(browser, errors);
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.keyboard.press('Escape');
    await page.evaluate(async list => { for (const [src, n] of list) await window.__board21.images.add(src, n); }, [[await pngOf(page, 300, 200), 'Bus'], [await pngOf(page, 100, 200), 'Plant']]);
    const todo = await addWin(page, 'todo'); await seedWin(page, todo, { title: '', items: [{ id: 'a', name: '', emoji: '⭐', done: false }] });
    const S = sel => page.locator('#emoji-sheet ' + sel), pic = await drawPic(page, 640, 480);
    // The words in the picker that are cut off, or past its edge. A tab with only its picture has its word as its name.
    const cut = () => page.evaluate(() => {
      const root = document.getElementById('emoji-sheet').shadowRoot, rr = root.querySelector('.b21ep').getBoundingClientRect(), out = [];
      for (const e of root.querySelectorAll('.b21ep-tab span, button, .b21ep-none, .b21ep-hint, .b21ep-askq, .b21ep-name')) {
        const r = e.getBoundingClientRect(), word = e.textContent.trim() || e.placeholder || '';
        if (!e.getClientRects().length || r.width < 3 || !word) continue;
        if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push(word + ' is cut');
        if (r.right > rr.right + 0.5 || r.left < rr.left - 0.5 || (r.bottom > rr.bottom + 0.5 && !e.closest('.b21ep-body'))) out.push(word + ' is past the edge');
      }
      return out;
    });
    // At the board's usual Size, every button and box is 48 px or more to tap.
    const small = () => S('button, input:not([type="file"])').evaluateAll(els => els.map(e => [e, e.matches('input') ? e.closest('.b21ep-search') || e : e]).filter(([e]) => e.getClientRects().length).map(([e, box]) => [(e.textContent.trim() || e.getAttribute('aria-label') || '').slice(0, 24), box.getBoundingClientRect()]).filter(([, r]) => r.width < 47.5 || r.height < 47.5).map(([t, r]) => `${t} is ${Math.round(r.width)} × ${Math.round(r.height)} px`));
    const frame = () => page.frameLocator(`.win[data-ikey="${todo}"] iframe`);
    const bad = [], how = [];
    for (const lang of ['en', 'es', 'ru', 'uk', 'qps']) {
      if (lang === 'qps') await page.evaluate(ik => window.__board21.pseudo(ik, true), todo); else if (lang !== 'en') await setLanguage(page, todo, lang);
      await page.waitForFunction(ik => window.__board21.state.wins.get(ik).connected, todo, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(500);
      for (const [w, h, what] of [[1408, 860, 'full size'], [360, 640, 'smallest'], [1280, 400, 'short']]) {
        await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400);
        await frame().locator('#list .emoji').first().click(); await S('.b21ep-cell').first().waitFor({ timeout: 5000 }); await page.waitForTimeout(250);
        // (measured once it has finished opening: on a slow computer it can still be growing)
        await page.evaluate(() => Promise.race([Promise.all([document, document.getElementById('emoji-sheet').shadowRoot].flatMap(d => d.getAnimations()).map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 3000))]));   // (3 seconds at most, for one that never ends)
        const mark = async at => { for (const x of (await cut()).concat(what === 'full size' ? await small() : [])) bad.push(`${lang}, ${what}, ${at}: ${x}`); };
        if (what === 'full size' && lang !== 'qps') how.push(await S('.b21ep-icons').count() ? 'pictures only' : await S('.b21ep-tight').count() ? 'smaller words' : 'words');
        await mark('tabs'); await S('.b21ep-tab[data-tab="mine"]').click(); await mark('Mine');
        if (!(await S('.b21ep-new').isVisible())) bad.push(`${lang}, ${what}: no Add image…`);
        await S('.b21ep-edit').click(); await mark('Edit');
        await S('.b21ep-cell[data-ch]').first().click(); await mark('the name step');
        await S('.b21ep-del').click(); await mark('the question');
        await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
        await copyPic(page, pic); await page.keyboard.press('Control+V'); await S('.b21ep-step').waitFor({ timeout: 8000 }); await mark('a new image');
        const at = await S('.b21ep-pic img').boundingBox(); if (!at || at.height < 40) bad.push(`${lang}, ${what}: the image is ${at ? Math.round(at.height) : 0} px tall in the name step`);
        for (let i = 0; i < 4 && await S('.b21ep').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(120); }
      }
      await page.setViewportSize({ width: 1408, height: 860 }); await page.waitForTimeout(300);
    }
    ok(!bad.length && how.length === 4 && how.every(x => x === 'words'), `every word shows whole, the tabs’ at one size in all four languages, and at full size everything is 48 px or more to tap (${how.join()}; ${bad.join(' | ') || 'nothing cut'})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ];
};
